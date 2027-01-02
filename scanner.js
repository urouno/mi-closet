'use strict';
/* ============================================================
   MI CLÓSET — ESCÁNER LOCAL (SIN IA / SIN API) Y FOTOS LOCALES
   - Almacenamiento local de recortes en IndexedDB (micloset-fotos)
   - Balance de blancos clásico en Lab/RGB
   - Clasificador clásico de estampados (rayas, cuadros, puntos, geométrico)
   - Recorte de fondo flat-lay por flood-fill perceptual + suavizado
   - Cámara en vivo (getUserMedia) y pegado de recorte del portapapeles
   ============================================================ */

window.FOTOS_LOCAL = window.FOTOS_LOCAL || {};

const DB_FOTOS_NAME = 'micloset-fotos';
const DB_FOTOS_STORE = 'fotos';
let _dbFotosPromise = null;

function abrirDbFotos() {
  if (_dbFotosPromise) return _dbFotosPromise;
  _dbFotosPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { resolve(null); return; }
    try {
      const req = indexedDB.open(DB_FOTOS_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_FOTOS_STORE)) {
          db.createObjectStore(DB_FOTOS_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return _dbFotosPromise;
}

async function cargarFotosLocales() {
  const db = await abrirDbFotos();
  if (!db) return 0;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(DB_FOTOS_STORE, 'readonly');
      const req = tx.objectStore(DB_FOTOS_STORE).getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        let n = 0;
        rows.forEach(r => {
          if (r && r.id && typeof r.dataUrl === 'string' && r.dataUrl.startsWith('data:image/')) {
            window.FOTOS_LOCAL[r.id] = r.dataUrl;
            n++;
          }
        });
        resolve(n);
      };
      req.onerror = () => resolve(0);
    } catch (_) {
      resolve(0);
    }
  });
}

async function guardarFotoLocal(id, dataUrl) {
  if (!id || !dataUrl) return false;
  window.FOTOS_LOCAL[id] = dataUrl;
  if (typeof ponerUsaFotoReal === 'function') ponerUsaFotoReal(id, true);
  const db = await abrirDbFotos();
  if (!db) return true;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(DB_FOTOS_STORE, 'readwrite');
      tx.objectStore(DB_FOTOS_STORE).put({ id, dataUrl, ts: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

async function borrarFotoLocal(id) {
  if (!id) return false;
  delete window.FOTOS_LOCAL[id];
  if (typeof usarFotosMap === 'object' && usarFotosMap && id in usarFotosMap) {
    delete usarFotosMap[id];
    if (typeof ls !== 'undefined' && typeof K !== 'undefined') ls.set(K.usarFotos, usarFotosMap);
  }
  const db = await abrirDbFotos();
  if (!db) return true;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(DB_FOTOS_STORE, 'readwrite');
      tx.objectStore(DB_FOTOS_STORE).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

/* ============================================================
   UTILIDADES DE COLOR (CIELAB RÁPIDO SIN HEX)
   ============================================================ */
function _rgbToHex(r, g, b) {
  return '#' + [r, g, b]
    .map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function _rgbToLab(r, g, b) {
  const lin = v => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const rl = lin(r), gl = lin(g), bl = lin(b);
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const fx = f((rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047);
  const fy = f(rl * 0.2126 + gl * 0.7152 + bl * 0.0722);
  const fz = f((rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function _labDist(a, b) {
  const dL = a[0] - b[0], da = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt(dL * dL + da * da + db * db);
}

function _clamp(v, mn, mx) {
  return v < mn ? mn : (v > mx ? mx : v);
}

/* Balance de blancos clásico a partir del color de fondo si es claro y casi neutro */
function calcularBalanceBlancos(bgRgb) {
  if (!bgRgb || bgRgb.length < 3) return null;
  const [r, g, b] = bgRgb;
  const [L, a, bb] = _rgbToLab(r, g, b);
  const chroma = Math.hypot(a, bb);
  if (L <= 55 || chroma >= 18) return null;
  const avg = (r + g + b) / 3;
  if (avg < 30) return null;
  const gain = c => _clamp(avg / Math.max(20, c), 0.84, 1.18);
  // Mezcla al 65% para corregir dominantes cálidas/frías sin sobrecorregir
  const mix = gVal => 1 + (gVal - 1) * 0.65;
  return [mix(gain(r)), mix(gain(g)), mix(gain(b))];
}

function _aplicarGains(rgb, gains) {
  if (!gains) return rgb;
  return [
    _clamp(rgb[0] * gains[0], 0, 255),
    _clamp(rgb[1] * gains[1], 0, 255),
    _clamp(rgb[2] * gains[2], 0, 255)
  ];
}

/* ============================================================
   CLASIFICADOR CLÁSICO DE ESTAMPADOS (64×64, CERO IA)
   Compara varianza de medias por fila vs columna, cruces por cero
   y compacidad de los componentes del color secundario.
   ============================================================ */
function clasificarPatron(grid, w, h, shareB) {
  // grid: Float32Array(w*h) en [0..1] donde 1 = color secundario (menor), 0 = color base (mayor), -1 = transparente
  const rowMean = new Float32Array(h);
  const rowCnt = new Int32Array(h);
  const colMean = new Float32Array(w);
  const colCnt = new Int32Array(w);
  let sumAll = 0, cntAll = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = grid[y * w + x];
      if (v < 0) continue;
      rowMean[y] += v; rowCnt[y]++;
      colMean[x] += v; colCnt[x]++;
      sumAll += v; cntAll++;
    }
  }
  if (cntAll < 40) return { patron: '', orientacion: '' };
  const globalMean = sumAll / cntAll;

  let varY = 0, nY = 0, varX = 0, nX = 0;
  const rVals = [];
  const cVals = [];
  for (let y = 0; y < h; y++) {
    if (rowCnt[y] < Math.max(4, w * 0.25)) continue;
    const m = rowMean[y] / rowCnt[y];
    varY += (m - globalMean) ** 2; nY++;
    rVals.push(m - globalMean);
  }
  for (let x = 0; x < w; x++) {
    if (colCnt[x] < Math.max(4, h * 0.25)) continue;
    const m = colMean[x] / colCnt[x];
    varX += (m - globalMean) ** 2; nX++;
    cVals.push(m - globalMean);
  }
  if (nY) varY /= nY;
  if (nX) varX /= nX;

  // Cruces por cero en perfiles 1D (con histéresis para ignorar ruido mínimo)
  const countCrossings = arr => {
    let cross = 0, prev = 0;
    const thr = 0.045;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i] > thr ? 1 : (arr[i] < -thr ? -1 : 0);
      if (s !== 0) {
        if (prev !== 0 && s !== prev) cross++;
        prev = s;
      }
    }
    return cross;
  };
  const crossY = countCrossings(rVals); // cambios al bajar -> rayas horizontales
  const crossX = countCrossings(cVals); // cambios al ir derecha -> rayas verticales

  // Transiciones locales 2D
  let transH = 0, transV = 0, pairsH = 0, pairsV = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = grid[y * w + x];
      if (v < 0) continue;
      if (x + 1 < w && grid[y * w + x + 1] >= 0) {
        pairsH++;
        if (v !== grid[y * w + x + 1]) transH++;
      }
      if (y + 1 < h && grid[(y + 1) * w + x] >= 0) {
        pairsV++;
        if (v !== grid[(y + 1) * w + x]) transV++;
      }
    }
  }
  const rateH = pairsH ? transH / pairsH : 0;
  const rateV = pairsV ? transV / pairsV : 0;

  // Componentes conexos del color menor para medir si son lunares/puntos compactos
  const seen = new Uint8Array(w * h);
  const compAreas = [];
  const compAspects = [];
  const compFills = [];
  const queue = new Int32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (seen[i] || grid[i] !== 1) continue;
      let head = 0, tail = 0;
      queue[tail++] = i; seen[i] = 1;
      let minX = x, maxX = x, minY = y, maxY = y;
      while (head < tail) {
        const ci = queue[head++];
        const cx = ci % w, cy = (ci / w) | 0;
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
        if (cx > 0 && !seen[ci - 1] && grid[ci - 1] === 1) { seen[ci - 1] = 1; queue[tail++] = ci - 1; }
        if (cx + 1 < w && !seen[ci + 1] && grid[ci + 1] === 1) { seen[ci + 1] = 1; queue[tail++] = ci + 1; }
        if (cy > 0 && !seen[ci - w] && grid[ci - w] === 1) { seen[ci - w] = 1; queue[tail++] = ci - w; }
        if (cy + 1 < h && !seen[ci + w] && grid[ci + w] === 1) { seen[ci + w] = 1; queue[tail++] = ci + w; }
      }
      if (tail >= 3) {
        const bw = maxX - minX + 1, bh = maxY - minY + 1;
        compAreas.push(tail);
        compAspects.push(Math.max(bw, bh) / Math.max(1, Math.min(bw, bh)));
        compFills.push(tail / (bw * bh));
      }
    }
  }

  // 1) Puntos / lunares primero: si hay múltiples manchas pequeñas, compactas y bien separadas
  // (evita confundir hileras escalonadas de lunares con rayas horizontales por varianza de fila)
  const smallCompact = compAreas.filter((a, idx) => a >= 3 && a <= (w * h) * 0.045 && compAspects[idx] < 1.85 && compFills[idx] > 0.48);
  if (smallCompact.length >= 4 && shareB <= 0.36 && smallCompact.length >= compAreas.length * 0.55) {
    return { patron: 'puntos', orientacion: '' };
  }

  // 2) Rayas horizontales / verticales: perfil varía mucho más en un eje que en el otro
  const ratioYX = (varY + 1e-4) / (varX + 1e-4);
  const ratioXY = (varX + 1e-4) / (varY + 1e-4);
  if (crossY >= 3 && varY > 0.015 && ratioYX >= 2.2) {
    return { patron: 'rayas', orientacion: 'h' };
  }
  if (crossX >= 3 && varX > 0.015 && ratioXY >= 2.2) {
    return { patron: 'rayas', orientacion: 'v' };
  }

  // 3) Cuadros (plaid / vichy): alta periodicidad en AMBOS ejes con buena varianza en ambos
  if (crossX >= 3 && crossY >= 3 && varX > 0.010 && varY > 0.010 && Math.max(ratioXY, ratioYX) < 2.2) {
    return { patron: 'cuadros', orientacion: '' };
  }

  // 4) Respaldo por transición direccional (por si el recorte solo mostró ~2 repeticiones)
  if (rateV > rateH * 1.9 && varY > 0.008 && crossY >= 2) {
    return { patron: 'rayas', orientacion: 'h' };
  }
  if (rateH > rateV * 1.9 && varX > 0.008 && crossX >= 2) {
    return { patron: 'rayas', orientacion: 'v' };
  }
  if (crossX >= 2 && crossY >= 2 && varX > 0.008 && varY > 0.008) {
    return { patron: 'cuadros', orientacion: '' };
  }
  if (smallCompact.length >= 3 && shareB < 0.28) {
    return { patron: 'puntos', orientacion: '' };
  }

  return { patron: 'geometrico', orientacion: '' };
}

/* ============================================================
   ANALIZADOR AVANZADO DE FOTO (COLOR + ESTAMPADO + BALANCE)
   ============================================================ */
function analizarFotoAvanzado(cv, opts) {
  if (!cv || !cv.width || !cv.height) return null;
  const o = opts || {};
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const gains = o.gains || (o.bgRgb ? calcularBalanceBlancos(o.bgRgb) : null);
  const balanceado = !!gains;
  const usarCentro = !!o.usarCentro || o.x == null || o.y == null;

  let sx, sy, sw, sh, rx, ry, rw, rh;
  if (usarCentro) {
    // Zona central de la prenda (ignorando bordes vacíos)
    rx = Math.floor(cv.width * 0.14);
    ry = Math.floor(cv.height * 0.14);
    rw = Math.max(8, Math.floor(cv.width * 0.72));
    rh = Math.max(8, Math.floor(cv.height * 0.72));
    sx = Math.floor(cv.width * 0.42);
    sy = Math.floor(cv.height * 0.42);
    sw = Math.max(6, Math.floor(cv.width * 0.16));
    sh = Math.max(6, Math.floor(cv.height * 0.16));
  } else {
    const x = _clamp(Math.round(o.x), 0, cv.width - 1);
    const y = _clamp(Math.round(o.y), 0, cv.height - 1);
    sx = Math.max(0, x - 5); sy = Math.max(0, y - 5);
    sw = Math.min(11, cv.width - sx); sh = Math.min(11, cv.height - sy);
    const r = Math.max(24, Math.min(72, Math.floor(Math.min(cv.width, cv.height) / 3.2)));
    rx = Math.max(0, x - r); ry = Math.max(0, y - r);
    rw = Math.min(r * 2, cv.width - rx); rh = Math.min(r * 2, cv.height - ry);
  }

  // Color puntual promedio (recorte de valores extremos de sombra/brillo)
  const p0 = ctx.getImageData(sx, sy, sw, sh).data;
  const tapPts = [];
  for (let i = 0; i < p0.length; i += 4) {
    if (p0[i + 3] < 160) continue;
    const rgb = _aplicarGains([p0[i], p0[i + 1], p0[i + 2]], gains);
    tapPts.push(rgb);
  }
  if (!tapPts.length && usarCentro) {
    // Reintentar con todo el lienzo si el centro fuera hueco (ej. lentes o chamarra abierta)
    const pa = ctx.getImageData(0, 0, cv.width, cv.height).data;
    const step = Math.max(1, Math.floor(Math.max(cv.width, cv.height) / 64));
    for (let y = 0; y < cv.height; y += step) {
      for (let x = 0; x < cv.width; x += step) {
        const idx = (y * cv.width + x) * 4;
        if (pa[idx + 3] < 180) continue;
        tapPts.push(_aplicarGains([pa[idx], pa[idx + 1], pa[idx + 2]], gains));
      }
    }
    rx = 0; ry = 0; rw = cv.width; rh = cv.height;
  }
  if (!tapPts.length) return null;

  const avgRgb = arr => {
    let r = 0, g = 0, b = 0;
    for (let i = 0; i < arr.length; i++) { r += arr[i][0]; g += arr[i][1]; b += arr[i][2]; }
    return [r / arr.length, g / arr.length, b / arr.length];
  };
  const lumOf = p => 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];

  // Quitar 10% más oscuro y 10% más brillante del tap
  let tapUse = tapPts;
  if (tapPts.length >= 20) {
    const sorted = tapPts.slice().sort((a, b) => lumOf(a) - lumOf(b));
    const cut = Math.floor(sorted.length * 0.10);
    tapUse = sorted.slice(cut, sorted.length - cut);
  }
  const tapMean = avgRgb(tapUse);
  const hexTap = _rgbToHex(tapMean[0], tapMean[1], tapMean[2]);

  // Muestreo en rejilla 64×64 (para k-means y clasificación espacial de estampados)
  const GW = Math.min(64, rw), GH = Math.min(64, rh);
  const pxData = ctx.getImageData(rx, ry, rw, rh).data;
  const pts = [];
  const rawGrid = new Int32Array(GW * GH);
  rawGrid.fill(-1);

  for (let gy = 0; gy < GH; gy++) {
    const py = Math.min(rh - 1, Math.floor((gy + 0.5) * rh / GH));
    for (let gx = 0; gx < GW; gx++) {
      const px2 = Math.min(rw - 1, Math.floor((gx + 0.5) * rw / GW));
      const idx = (py * rw + px2) * 4;
      if (pxData[idx + 3] < 200) continue;
      const rgb = _aplicarGains([pxData[idx], pxData[idx + 1], pxData[idx + 2]], gains);
      rawGrid[gy * GW + gx] = pts.length;
      pts.push(rgb);
    }
  }

  if (pts.length < 36) {
    return { hex: hexTap, hex2: '', esEstampado: false, patron: '', orientacion: '', dist: 0, balanceado };
  }

  // Usar percentiles 8% y 92% en luminancia como semillas de k-means (ignora reflejos y sombras extremas)
  const sortedL = pts.slice().sort((a, b) => lumOf(a) - lumOf(b));
  const loIdx = Math.floor(sortedL.length * 0.08);
  const hiIdx = Math.min(sortedL.length - 1, Math.floor(sortedL.length * 0.92));
  let c1 = sortedL[loIdx].slice();
  let c2 = sortedL[hiIdx].slice();
  let cnt1 = 0, cnt2 = 0;
  const assign = new Uint8Array(pts.length);

  for (let it = 0; it < 7; it++) {
    const s1 = [0, 0, 0], s2 = [0, 0, 0];
    cnt1 = 0; cnt2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const d1 = (p[0] - c1[0]) ** 2 + (p[1] - c1[1]) ** 2 + (p[2] - c1[2]) ** 2;
      const d2 = (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2;
      if (d1 <= d2) {
        s1[0] += p[0]; s1[1] += p[1]; s1[2] += p[2]; cnt1++; assign[i] = 0;
      } else {
        s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; cnt2++; assign[i] = 1;
      }
    }
    if (cnt1) c1 = [s1[0] / cnt1, s1[1] / cnt1, s1[2] / cnt1];
    if (cnt2) c2 = [s2[0] / cnt2, s2[1] / cnt2, s2[2] / cnt2];
  }

  const c1EsMayor = cnt1 >= cnt2;
  const mayor = c1EsMayor ? { c: c1, n: cnt1, id: 0 } : { c: c2, n: cnt2, id: 1 };
  const menor = c1EsMayor ? { c: c2, n: cnt2, id: 1 } : { c: c1, n: cnt1, id: 0 };
  const hexA = _rgbToHex(mayor.c[0], mayor.c[1], mayor.c[2]);
  const hexB = _rgbToHex(menor.c[0], menor.c[1], menor.c[2]);
  const shareB = menor.n / pts.length;
  const labA = _rgbToLab(mayor.c[0], mayor.c[1], mayor.c[2]);
  const labB = _rgbToLab(menor.c[0], menor.c[1], menor.c[2]);
  const dist = _labDist(labA, labB);

  // Construir rejilla binaria para clasificar estampado (1 = color secundario, 0 = color principal)
  if (shareB >= 0.08 && dist >= 16) {
    // Filtro extra anti-arruga: si es puro cambio de luminancia sin cambio cromático ni periodicidad, exigir mayor distancia
    const dChroma = Math.hypot(labA[1] - labB[1], labA[2] - labB[2]);
    const binGrid = new Float32Array(GW * GH);
    for (let i = 0; i < GW * GH; i++) {
      const pi = rawGrid[i];
      binGrid[i] = pi < 0 ? -1 : (assign[pi] === menor.id ? 1 : 0);
    }
    const cls = clasificarPatron(binGrid, GW, GH, shareB);
    const esEstampado = dist >= 20 || dChroma >= 8 || cls.patron === 'rayas' || cls.patron === 'cuadros' || cls.patron === 'puntos';
    if (esEstampado) {
      return {
        hex: hexA,
        hex2: hexB,
        esEstampado: true,
        patron: cls.patron || 'rayas',
        orientacion: cls.orientacion || '',
        dist,
        shareB,
        balanceado
      };
    }
  }

  return {
    hex: usarCentro ? hexA : hexTap,
    hex2: '',
    esEstampado: false,
    patron: '',
    orientacion: '',
    dist,
    shareB,
    balanceado
  };
}

/* Reemplaza de forma retrocompatible analizarZonaFoto de engine.js */
function analizarZonaFoto(cv, x, y, opts) {
  return analizarFotoAvanzado(cv, Object.assign({ x, y }, opts || {}));
}

/* ============================================================
   RECORTE DE FONDO CLÁSICO FLAT-LAY (SIN IA / SIN API)
   1. Si la imagen ya trae transparencia (ej. iOS/Android recorte),
      solo recorta márgenes vacíos y conserva el PNG/WebP limpio.
   2. Si no, evalúa uniformidad de bordes, aplica BFS perceptual
      desde los 4 bordes tolerando sombras neutras suaves, filtra
      componentes (conserva pares de zapatos >= 5% del mayor),
      suaviza 2px el borde y recorta con margen de 4%.
   ============================================================ */
function _canvasDataUrl(cv) {
  try {
    const u = cv.toDataURL('image/webp', 0.84);
    if (u && u.startsWith('data:image/webp')) return u;
  } catch (_) {}
  return cv.toDataURL('image/png');
}

function _tightCropCanvas(cv, padRatio) {
  const w = cv.width, h = cv.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4;
    for (let x = 0; x < w; x++) {
      if (data[row + x * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return cv;
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const pad = Math.round(Math.max(bw, bh) * (padRatio == null ? 0.04 : padRatio));
  const cx = Math.max(0, minX - pad), cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, bw + pad * 2), ch = Math.min(h - cy, bh + pad * 2);
  const out = document.createElement('canvas');
  out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(cv, cx, cy, cw, ch, 0, 0, cw, ch);
  return out;
}

function recortarFondoClasico(srcCanvas, tolerancia) {
  if (!srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;
  const tol = _clamp(Number(tolerancia) || 24, 10, 50);

  // Reducir copia de trabajo a máximo 520px en el lado mayor
  const k = Math.min(1, 520 / Math.max(srcCanvas.width, srcCanvas.height));
  const w = Math.max(16, Math.round(srcCanvas.width * k));
  const h = Math.max(16, Math.round(srcCanvas.height * k));
  const work = document.createElement('canvas');
  work.width = w; work.height = h;
  const wctx = work.getContext('2d', { willReadFrequently: true });
  wctx.drawImage(srcCanvas, 0, 0, w, h);

  const imgData = wctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 1. Detectar si ya viene recortada (ej. Copiar sujeto en iOS/Android)
  const rim = Math.min(6, Math.floor(Math.min(w, h) / 6));
  let borderTot = 0, borderTrans = 0;
  const borderSamples = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x < rim || x >= w - rim || y < rim || y >= h - rim) {
        borderTot++;
        const i = (y * w + x) * 4;
        if (d[i + 3] < 128) borderTrans++;
        else if ((x + y) % 2 === 0) borderSamples.push([d[i], d[i + 1], d[i + 2]]);
      }
    }
  }
  if (borderTot > 0 && borderTrans / borderTot > 0.12) {
    const cropped = _tightCropCanvas(work, 0.04);
    const cd = cropped.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cropped.width, cropped.height).data;
    let op = 0;
    for (let i = 3; i < cd.length; i += 4) if (cd[i] > 120) op++;
    return {
      canvas: cropped,
      dataUrl: _canvasDataUrl(cropped),
      yaRecortada: true,
      uniforme: true,
      bgRgb: null,
      cobertura: op / Math.max(1, cropped.width * cropped.height)
    };
  }

  // 2. Mediana del color de fondo en los 4 bordes + dispersión Lab (p80)
  const med = arr => { arr.sort((a, b) => a - b); return arr[arr.length >> 1] || 0; };
  const rs = borderSamples.map(p => p[0]);
  const gs = borderSamples.map(p => p[1]);
  const bs = borderSamples.map(p => p[2]);
  const bgRgb = [med(rs), med(gs), med(bs)];
  const bgLab = _rgbToLab(bgRgb[0], bgRgb[1], bgRgb[2]);

  const spreads = borderSamples.map(p => _labDist(_rgbToLab(p[0], p[1], p[2]), bgLab)).sort((a, b) => a - b);
  const sigma = spreads[Math.floor(spreads.length * 0.80)] || 0;
  const uniforme = sigma < 20;

  // Precomputar Lab de toda la imagen (rápido: <= 520×520)
  const total = w * h;
  const labL = new Float32Array(total);
  const labA = new Float32Array(total);
  const labB = new Float32Array(total);
  const distBg = new Float32Array(total);
  const bgChroma = Math.hypot(bgLab[1], bgLab[2]);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const L = _rgbToLab(d[p], d[p + 1], d[p + 2]);
    labL[i] = L[0]; labA[i] = L[1]; labB[i] = L[2];
    const dL = L[0] - bgLab[0], da = L[1] - bgLab[1], db = L[2] - bgLab[2];
    distBg[i] = Math.sqrt(dL * dL + da * da + db * db);
  }

  // 3. BFS desde los 4 bordes con distancia perceptual + chequeo de gradiente + sombras neutras
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  const hardThr = tol * 0.72;
  const softThr = tol * 1.18;
  const shadowMaxL = Math.max(0, bgLab[0] - 26);
  const trySeed = i => {
    if (!bgMask[i] && distBg[i] <= softThr) {
      bgMask[i] = 1; queue[tail++] = i;
    }
  };
  for (let x = 0; x < w; x++) { trySeed(x); trySeed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { trySeed(y * w); trySeed(y * w + (w - 1)); }

  const canFlood = (cur, ni) => {
    const nd = distBg[ni];
    if (nd <= hardThr) return true;
    const dL = labL[ni] - labL[cur];
    const da = labA[ni] - labA[cur];
    const db = labB[ni] - labB[cur];
    const stepD = Math.sqrt(dL * dL + da * da + db * db);
    if (nd <= softThr && stepD <= Math.max(6, tol * 0.36)) return true;
    // Absorción suave de sombras proyectadas sobre fondo claro neutro (mismo tono/croma, más oscuro)
    if (bgLab[0] > 62 && bgChroma < 18) {
      const cromaDif = Math.hypot(labA[ni] - bgLab[1], labB[ni] - bgLab[2]);
      if (labL[ni] < bgLab[0] && labL[ni] >= shadowMaxL && cromaDif <= Math.min(10, tol * 0.35) && stepD <= 7.5) {
        return true;
      }
    }
    return false;
  };

  while (head < tail) {
    const ci = queue[head++];
    const cx = ci % w, cy = (ci / w) | 0;
    if (cx > 0 && !bgMask[ci - 1] && canFlood(ci, ci - 1)) { bgMask[ci - 1] = 1; queue[tail++] = ci - 1; }
    if (cx + 1 < w && !bgMask[ci + 1] && canFlood(ci, ci + 1)) { bgMask[ci + 1] = 1; queue[tail++] = ci + 1; }
    if (cy > 0 && !bgMask[ci - w] && canFlood(ci, ci - w)) { bgMask[ci - w] = 1; queue[tail++] = ci - w; }
    if (cy + 1 < h && !bgMask[ci + w] && canFlood(ci, ci + w)) { bgMask[ci + w] = 1; queue[tail++] = ci + w; }
  }

  // 4. Limpieza de componentes conexos: conserva el mayor Y secundarios >= 5% del mayor (pares de zapatos!)
  const seen = new Uint8Array(total);
  const compId = new Int32Array(total);
  const compSize = [];
  let cid = 0;
  for (let i = 0; i < total; i++) {
    if (bgMask[i] || seen[i]) continue;
    cid++;
    let qh = 0, qt = 0;
    queue[qt++] = i; seen[i] = 1; compId[i] = cid;
    while (qh < qt) {
      const ci = queue[qh++];
      const cx = ci % w, cy = (ci / w) | 0;
      if (cx > 0 && !bgMask[ci - 1] && !seen[ci - 1]) { seen[ci - 1] = 1; compId[ci - 1] = cid; queue[qt++] = ci - 1; }
      if (cx + 1 < w && !bgMask[ci + 1] && !seen[ci + 1]) { seen[ci + 1] = 1; compId[ci + 1] = cid; queue[qt++] = ci + 1; }
      if (cy > 0 && !bgMask[ci - w] && !seen[ci - w]) { seen[ci - w] = 1; compId[ci - w] = cid; queue[qt++] = ci - w; }
      if (cy + 1 < h && !bgMask[ci + w] && !seen[ci + w]) { seen[ci + w] = 1; compId[ci + w] = cid; queue[qt++] = ci + w; }
    }
    compSize[cid] = qt;
  }
  let maxSize = 0;
  for (let k = 1; k <= cid; k++) if (compSize[k] > maxSize) maxSize = compSize[k];
  const minKeep = Math.max(40, Math.floor(maxSize * 0.05));
  let fgCount = 0;
  for (let i = 0; i < total; i++) {
    if (!bgMask[i] && compSize[compId[i]] >= minKeep) fgCount++;
    else bgMask[i] = 1;
  }

  // 5. Suavizado anti-aliasing de 2px en el contorno (sin halos!)
  const edgeA = new Uint8Array(total);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (bgMask[i]) { edgeA[i] = 0; continue; }
      let minDist = 3;
      for (let dy = -2; dy <= 2; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          if (bgMask[ny * w + nx]) {
            const md = Math.abs(dx) + Math.abs(dy);
            if (md < minDist) minDist = md;
          }
        }
      }
      if (minDist === 1) edgeA[i] = Math.round(255 * _clamp((distBg[i] - hardThr * 0.5) / Math.max(8, tol * 0.8), 0.35, 0.82));
      else if (minDist === 2) edgeA[i] = 228;
      else edgeA[i] = 255;
    }
  }

  for (let i = 0; i < total; i++) {
    d[i * 4 + 3] = edgeA[i];
  }
  wctx.putImageData(imgData, 0, 0);

  const cropped = _tightCropCanvas(work, 0.04);
  return {
    canvas: cropped,
    dataUrl: _canvasDataUrl(cropped),
    yaRecortada: false,
    uniforme,
    bgRgb,
    sigma,
    cobertura: fgCount / Math.max(1, total)
  };
}

/* ============================================================
   CONTROLADOR INTERACTIVO DEL ESCÁNER ('wiz' | 'pr' | 'det')
   ============================================================ */
const SCAN_EST = {};
let _camStream = null;
let _camCtxName = '';

function getScan(ctx) {
  if (!SCAN_EST[ctx]) {
    SCAN_EST[ctx] = {
      srcCanvas: null,
      srcW: 0,
      srcH: 0,
      srcDataUrl: '',
      cutoutUrl: '',
      cutoutCanvas: null,
      yaRecortada: false,
      uniforme: true,
      bgRgb: null,
      tolerancia: 24,
      balancear: true,
      usarFoto: true,
      resultado: null,
      tap: null,
      camAbierta: false,
      camErr: '',
      prendaId: ''
    };
  }
  return SCAN_EST[ctx];
}

function cerrarCamaraEscaner() {
  if (_camStream) {
    try { _camStream.getTracks().forEach(t => t.stop()); } catch (_) {}
    _camStream = null;
  }
  if (_camCtxName && SCAN_EST[_camCtxName]) {
    SCAN_EST[_camCtxName].camAbierta = false;
  }
  _camCtxName = '';
}

function limpiarEscaner(ctx) {
  if (_camCtxName === ctx) cerrarCamaraEscaner();
  delete SCAN_EST[ctx];
}

function _reaplicarEstadoEnCtx(ctx, s) {
  const res = s.resultado;
  if (!res) return;
  if (ctx === 'pr') {
    probarHex = res.hex;
  } else if (ctx === 'wiz' && typeof wiz !== 'undefined' && wiz) {
    wiz.hex = res.hex;
    wiz.colorNombre = typeof nombreColorCercano === 'function' ? nombreColorCercano(res.hex) : '';
    if (res.esEstampado && hexOk(res.hex2)) {
      wiz.hex2 = res.hex2;
      if (wiz.cat !== 'accesorios' && res.patron) wiz.estampado = res.patron;
    } else if (!res.esEstampado) {
      // No borrar estampado si el usuario solo tocó un color; dejar tal cual salvo auto-análisis inicial
    }
    wiz.fotoDataUrl = s.usarFoto && s.cutoutUrl ? s.cutoutUrl : '';
  }
}

function _procesarFuenteEscaner(ctx, sourceImgOrCanvas, esYaRecorte) {
  const s = getScan(ctx);
  const iw = sourceImgOrCanvas.naturalWidth || sourceImgOrCanvas.width;
  const ih = sourceImgOrCanvas.naturalHeight || sourceImgOrCanvas.height;
  if (!iw || !ih) { if (typeof toast === 'function') toast('No se pudo leer la imagen.'); return; }

  const k = Math.min(1, 900 / Math.max(iw, ih));
  const cv = document.createElement('canvas');
  cv.width = Math.max(16, Math.round(iw * k));
  cv.height = Math.max(16, Math.round(ih * k));
  cv.getContext('2d', { willReadFrequently: true }).drawImage(sourceImgOrCanvas, 0, 0, cv.width, cv.height);

  s.srcCanvas = cv;
  s.srcW = cv.width;
  s.srcH = cv.height;
  s.srcDataUrl = _canvasDataUrl(cv);
  s.tap = null;

  const rec = recortarFondoClasico(cv, s.tolerancia);
  if (rec) {
    s.cutoutCanvas = rec.canvas;
    s.cutoutUrl = rec.dataUrl;
    s.yaRecortada = !!rec.yaRecortada || !!esYaRecorte;
    s.uniforme = rec.uniforme;
    s.bgRgb = rec.bgRgb;
    s.usarFoto = s.yaRecortada || (rec.uniforme && rec.cobertura >= 0.04 && rec.cobertura <= 0.90);
    s.resultado = analizarFotoAvanzado(rec.canvas, {
      usarCentro: true,
      bgRgb: s.balancear ? rec.bgRgb : null
    });
  } else {
    s.resultado = analizarFotoAvanzado(cv, { usarCentro: true });
  }

  _reaplicarEstadoEnCtx(ctx, s);
  if (typeof render === 'function') render();
  if (typeof toast === 'function') {
    const r = s.resultado;
    if (r) {
      const pTxt = r.esEstampado && typeof nomEstampado === 'function' ? ` · ${nomEstampado(r.patron) || r.patron}` : '';
      const msg = s.yaRecortada
        ? `Recorte listo: ${r.hex}${pTxt}`
        : s.uniforme
          ? `Prenda recortada: ${r.hex}${pTxt}`
          : `Color leído: ${r.hex}${pTxt} (fondo complejo, ajusta la tolerancia o toca la tela)`;
      toast(msg, 3600);
    }
  }
}

function cargarArchivoEscaner(file, ctx) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onerror = () => {
    URL.revokeObjectURL(url);
    if (typeof toast === 'function') toast('No se pudo abrir esa foto. Prueba con otra.');
  };
  img.onload = () => {
    URL.revokeObjectURL(url);
    _procesarFuenteEscaner(ctx, img, false);
  };
  img.src = url;
}

function actualizarToleranciaEscaner(ctx, val) {
  const s = getScan(ctx);
  s.tolerancia = _clamp(Number(val) || 24, 10, 50);
  if (!s.srcCanvas || s.yaRecortada) return;
  const rec = recortarFondoClasico(s.srcCanvas, s.tolerancia);
  if (!rec) return;
  s.cutoutCanvas = rec.canvas;
  s.cutoutUrl = rec.dataUrl;
  s.uniforme = rec.uniforme;
  s.bgRgb = rec.bgRgb;
  if (ctx === 'wiz' && typeof wiz !== 'undefined' && wiz && s.usarFoto) {
    wiz.fotoDataUrl = s.cutoutUrl;
  }
  const prevImg = document.getElementById(ctx + '-scan-cutout');
  if (prevImg) prevImg.src = s.cutoutUrl;
  const lbl = document.getElementById(ctx + '-scan-tol-val');
  if (lbl) lbl.textContent = String(s.tolerancia);
}

function alternarBalanceEscaner(ctx) {
  const s = getScan(ctx);
  s.balancear = !s.balancear;
  if (s.srcCanvas) {
    const gains = s.balancear ? calcularBalanceBlancos(s.bgRgb) : null;
    if (s.tap) {
      s.resultado = analizarFotoAvanzado(s.srcCanvas, { x: s.tap.x, y: s.tap.y, gains });
    } else if (s.cutoutCanvas) {
      s.resultado = analizarFotoAvanzado(s.cutoutCanvas, { usarCentro: true, gains });
    }
    _reaplicarEstadoEnCtx(ctx, s);
  }
  if (typeof render === 'function') render();
}

function alternarUsarFotoEscaner(ctx) {
  const s = getScan(ctx);
  s.usarFoto = !s.usarFoto;
  if (ctx === 'wiz' && typeof wiz !== 'undefined' && wiz) {
    wiz.fotoDataUrl = s.usarFoto && s.cutoutUrl ? s.cutoutUrl : '';
  }
  if (typeof render === 'function') render();
}

function muestrearPuntoEscaner(ctx, clientX, clientY, el) {
  const s = getScan(ctx);
  if (!s.srcCanvas || !el) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const x = _clamp(Math.round((clientX - r.left) * s.srcW / r.width), 0, s.srcW - 1);
  const y = _clamp(Math.round((clientY - r.top) * s.srcH / r.height), 0, s.srcH - 1);
  s.tap = { x, y, px: ((x / s.srcW) * 100).toFixed(1), py: ((y / s.srcH) * 100).toFixed(1) };
  const gains = s.balancear ? calcularBalanceBlancos(s.bgRgb) : null;
  const res = analizarFotoAvanzado(s.srcCanvas, { x, y, gains });
  if (!res) return;
  s.resultado = res;
  if (ctx === 'pr') probarHex = res.hex;
  else if (ctx === 'wiz' && typeof wiz !== 'undefined' && wiz) {
    wiz.hex = res.hex;
    wiz.colorNombre = nombreColorCercano(res.hex);
    if (res.esEstampado && hexOk(res.hex2)) {
      wiz.hex2 = res.hex2;
      if (wiz.cat !== 'accesorios') wiz.estampado = res.patron || 'rayas';
    }
  }
  if (typeof render === 'function') render();
  if (typeof toast === 'function') {
    const pTxt = res.esEstampado && typeof nomEstampado === 'function' ? ` · ${nomEstampado(res.patron) || res.patron}` : '';
    toast(`Color leído: ${res.hex}${pTxt}`, 3200);
  }
}

async function abrirCamaraEscaner(ctx) {
  const s = getScan(ctx);
  cerrarCamaraEscaner();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    s.camErr = 'Tu navegador no permite cámara en vivo. Usa Foto / Galería.';
    if (typeof toast === 'function') toast(s.camErr, 3600);
    const inp = document.getElementById(ctx + '-foto');
    if (inp) inp.click();
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
      audio: false
    });
    _camStream = stream;
    _camCtxName = ctx;
    s.camAbierta = true;
    s.camErr = '';
    if (typeof render === 'function') render();
    requestAnimationFrame(() => {
      const vid = document.getElementById(ctx + '-cam-video');
      if (vid && _camStream) {
        vid.srcObject = _camStream;
        vid.play().catch(() => {});
      }
    });
  } catch (_) {
    s.camErr = 'Sin permiso de cámara. Abre una foto desde tu galería.';
    if (typeof toast === 'function') toast(s.camErr, 3600);
    const inp = document.getElementById(ctx + '-foto');
    if (inp) inp.click();
  }
}

function capturarCamaraEscaner(ctx) {
  const vid = document.getElementById(ctx + '-cam-video');
  if (!vid || !vid.videoWidth || !vid.videoHeight) {
    if (typeof toast === 'function') toast('Espera un instante a que cargue la cámara.');
    return;
  }
  const cv = document.createElement('canvas');
  cv.width = vid.videoWidth;
  cv.height = vid.videoHeight;
  cv.getContext('2d').drawImage(vid, 0, 0, cv.width, cv.height);
  cerrarCamaraEscaner();
  _procesarFuenteEscaner(ctx, cv, false);
}

async function pegarFotoEscaner(ctx) {
  if (!navigator.clipboard || !navigator.clipboard.read) {
    if (typeof toast === 'function') toast('En este navegador usa Ctrl+V / Cmd+V o elige Foto / Galería.', 4000);
    return;
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const type = item.types.find(t => t.startsWith('image/'));
      if (type) {
        const blob = await item.getType(type);
        cargarArchivoEscaner(blob, ctx);
        return;
      }
    }
    if (typeof toast === 'function') toast('No hay una imagen copiada en el portapapeles.', 3500);
  } catch (_) {
    if (typeof toast === 'function') toast('Permiso de portapapeles denegado. Usa pegar directo (Ctrl+V) o Foto / Galería.', 4000);
  }
}

function ctxEscanerActivo() {
  if (typeof subVista === 'undefined') return '';
  if (subVista === 'inv-nueva' && typeof wiz !== 'undefined' && wiz && wiz.paso === 3) return 'wiz';
  if (subVista === 'perf-probar') return 'pr';
  if (subVista === 'inv-prenda' && SCAN_EST.det && SCAN_EST.det.abierto) return 'det';
  return '';
}

function manejarPasteEscaner(e) {
  const ctx = ctxEscanerActivo();
  if (!ctx || !e.clipboardData || !e.clipboardData.items) return;
  for (const item of e.clipboardData.items) {
    if (item.type && item.type.startsWith('image/')) {
      const blob = item.getAsFile();
      if (blob) {
        e.preventDefault();
        cargarArchivoEscaner(blob, ctx);
      }
      return;
    }
  }
}

/* Mantener compatible con llamadas directas leerFoto(file, d) */
function leerFoto(file, d) {
  cargarArchivoEscaner(file, d || 'wiz');
}

/* Renderizador reutilizable para UI de escáner (sin IA / sin API) */
function bloqueEscaner(ctx, opts) {
  const o = opts || {};
  const s = getScan(ctx);
  const res = s.resultado;
  const hayFoto = !!s.srcDataUrl;
  const patNom = res && res.esEstampado ? (nomEstampado(res.patron) || res.patron) : 'Liso';
  const showSaveToggle = !!o.conToggleFoto && hayFoto && !!s.cutoutUrl;
  const showCam = s.camAbierta && _camCtxName === ctx;

  return `<div class="escaner-box" data-scan-ctx="${esc(ctx)}">
    <input type="file" id="${esc(ctx)}-foto" class="vh" accept="image/*" tabindex="-1" aria-hidden="true">
    <div class="escaner-acciones">
      <button type="button" class="btn soft" data-a="scan-archivo" data-ctx="${esc(ctx)}">${ICO.camera}<span>Foto</span></button>
      <button type="button" class="btn soft" data-a="scan-camara" data-ctx="${esc(ctx)}">${ICO.dropper}<span>Cámara</span></button>
      <button type="button" class="btn soft" data-a="scan-pegar" data-ctx="${esc(ctx)}">${ICO.layers}<span>Pegar</span></button>
    </div>
    <p class="nota escaner-tip">100% local sin IA: pon la prenda extendida sobre fondo liso, o mantén presionada la foto en tu galería y elige <b>Copiar → Pegar recorte</b>.</p>
    ${showCam ? `<div class="cam-box">
      <video id="${esc(ctx)}-cam-video" playsinline muted autoplay></video>
      <div class="cam-guia" aria-hidden="true"></div>
      <div class="cam-btns">
        <button type="button" class="btn sec" data-a="scan-cam-cerrar" data-ctx="${esc(ctx)}">Cancelar</button>
        <button type="button" class="btn prim" data-a="scan-cam-capturar" data-ctx="${esc(ctx)}">Capturar</button>
      </div>
    </div>` : ''}
    ${hayFoto ? `<div class="escaner-panel">
      <div class="escaner-grid">
        <div class="escaner-col">
          <span class="escaner-lbl">Toca la tela</span>
          <div class="escaner-img-wrap" data-a="scan-tap" data-ctx="${esc(ctx)}">
            <img src="${s.srcDataUrl}" alt="Foto cargada de la prenda" draggable="false">
            ${s.tap ? `<i class="scan-pin" style="left:${s.tap.px}%;top:${s.tap.py}%"></i>` : ''}
          </div>
        </div>
        ${s.cutoutUrl ? `<div class="escaner-col">
          <span class="escaner-lbl">${s.yaRecortada ? 'Recorte listo' : (s.uniforme ? 'Recorte local' : 'Fondo variado')}</span>
          <div class="escaner-cutout-wrap">
            <img id="${esc(ctx)}-scan-cutout" src="${s.cutoutUrl}" alt="Vista previa del recorte" draggable="false">
          </div>
        </div>` : ''}
      </div>
      ${res ? `<div class="scan-lectura">
        <span class="dots-row"><i class="dot-c" style="background:${res.hex}"></i>${res.esEstampado && hexOk(res.hex2) ? `<i class="dot-c" style="background:${res.hex2}"></i>` : ''}</span>
        <span class="scan-tx"><b>${esc(patNom)}</b> · ${esc(res.hex)}${res.esEstampado && res.orientacion === 'h' ? ' (horiz.)' : res.esEstampado && res.orientacion === 'v' ? ' (vert.)' : ''}${res.balanceado && s.balancear ? ' · Luz ajustada' : ''}</span>
        ${s.bgRgb ? `<button type="button" class="chip ${s.balancear ? 'on' : ''}" data-a="scan-balance" data-ctx="${esc(ctx)}" aria-pressed="${s.balancear}">Calibrar luz</button>` : ''}
      </div>` : ''}
      ${!s.yaRecortada && s.cutoutUrl ? `<label class="scan-tol">
        <span>Tolerancia de fondo</span>
        <input type="range" min="10" max="50" step="1" value="${s.tolerancia}" data-scan-tol="${esc(ctx)}">
        <b id="${esc(ctx)}-scan-tol-val">${s.tolerancia}</b>
      </label>` : ''}
      ${showSaveToggle ? `<div class="fila scan-sw">
        <span class="tx"><span class="nm">Usar esta foto real en la prenda</span><span class="sub">Se guarda solo en este dispositivo</span></span>
        ${sw('scan-usar-foto', s.usarFoto, `data-ctx="${esc(ctx)}"`, 'Usar esta foto real en la prenda')}
      </div>` : ''}
    </div>` : ''}
  </div>`;
}

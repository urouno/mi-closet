'use strict';
/* ============================================================
   MI CLÓSET — MOTOR DE DATOS, COLORIMETRÍA E ILUSTRACIÓN MASCULINA
   Mantiene compatibilidad total con Google Sheets / Apps Script
   (hojas Categorias, Prendas, Combinaciones, Reglas, Evitar,
   Perfil, Favoritos) y claves de localStorage existentes.
   ============================================================ */

const K = {
  url: 'micloset.url',
  datos: 'micloset.datos',
  cola: 'micloset.cola',
  tema: 'micloset.tema',
  vuelo: 'micloset.vuelo',
  autosync: 'micloset.autosync',
  cortes: 'micloset.cortes',
  variantes: 'micloset.variantes',
  estilos: 'micloset.estilos',
  recientes: 'micloset.recientes',
  puestos: 'micloset.puestos',
  plan: 'micloset.manana',
  espera: 'micloset.espera',
  estiloPrendas: 'micloset.estiloPrendas',
  usarFotos: 'micloset.usarFotos'
};

const ls = {
  get(k) {
    try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); }
    catch (_) { return null; }
  },
  set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (_) { return false; }
  }
};

/* Utilidades base */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const hexOk = h => /^#[0-9a-f]{6}$/i.test(String(h || ''));
const mismoHex = (a, b) => String(a || '').toUpperCase() === String(b || '').toUpperCase();
const fmtN = n => Number(n || 0).toLocaleString('es-MX');
const plural = (n, uno, varios) => `${fmtN(n)} ${n === 1 ? uno : varios}`;
const si = v => v === true || v === 'true' || v === 'TRUE';
const NO = v => v === false || v === 'false' || v === 'FALSE';
const PREF_ENCENDIDAS = ['trabajo_con_cambio', 'azar_solo_mi_contraste'];
const prefSi = k => (pref[k] == null || pref[k] === '') ? PREF_ENCENDIDAS.indexOf(k) >= 0 : si(pref[k]);
const sinAcentos = t => String(t == null ? '' : t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const corto = n => String(n || '').split(' / ')[0].replace(/\s*\(.*?\)\s*/g, '').trim();

const fechaISO = d => {
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
};
function hoy() { return fechaISO(new Date()); }
function manana() { const d = new Date(); d.setDate(d.getDate() + 1); return fechaISO(d); }
function diasDesde(f) {
  const p = String(f || '').slice(0, 10).split('-').map(Number);
  if (p.length < 3 || !p[0]) return Infinity;
  return Math.round((new Date(new Date().toDateString()) - new Date(p[0], p[1] - 1, p[2])) / 864e5);
}
function fechaCorta(f) {
  const p = String(f || '').slice(0, 10).split('-').map(Number);
  if (p.length < 3 || !p[0] || p[1] < 1 || p[1] > 12 || p[2] < 1 || p[2] > 31) return '';
  return p[2] + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][p[1] - 1];
}
function cuandoFue(f) {
  const d = diasDesde(f);
  if (!isFinite(d)) return '';
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 14 ? 'hace ' + d + ' días' : 'el ' + fechaCorta(f);
}

/* Tema y color de acento: cada acento trae su versión para fondo oscuro */
const ACENTOS_CURADOS = [
  { hex: '#8E1230', claro: '#F9AEBB', nombre: 'Vino' },
  { hex: '#A34624', claro: '#F2AE8C', nombre: 'Terracota' },
  { hex: '#44664C', claro: '#A9C9AE', nombre: 'Salvia' },
  { hex: '#1B6379', claro: '#83C4D6', nombre: 'Petróleo' },
  { hex: '#66479A', claro: '#CDB4EC', nombre: 'Lavanda' }
];
const ACENTO_DEFAULT = '#8E1230';
/* Los colores que la app traía de fábrica en versiones anteriores pasan al vino; los que elegiste tú se respetan */
const acentoActual = () => hexOk(pref.color_app) && !/^#(1a1a1a|191817|007aff|1f564d)$/i.test(pref.color_app) ? pref.color_app.toUpperCase() : ACENTO_DEFAULT;

let temaApp = ls.get(K.tema);
if (['auto', 'light', 'dark'].indexOf(temaApp) < 0) temaApp = 'auto';

function aplicarTema(t, prueba) {
  if (t) { temaApp = t; if (!prueba) ls.set(K.tema, t); }
  const r = document.documentElement;
  if (temaApp === 'light' || temaApp === 'dark') r.setAttribute('data-theme', temaApp);
  else r.removeAttribute('data-theme');
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
    m.content = (temaApp === 'auto' ? /dark/.test(m.media) : temaApp === 'dark') ? '#260B11' : '#FEFBF6';
  });
}
aplicarTema();

/* Metadatos locales complementarios (cortes y variantes de looks) */
let cortesLocales = ls.get(K.cortes) || {};
let variantesLocales = ls.get(K.variantes) || {};
const guardarCorteLocal = (id, corte) => { cortesLocales[id] = corte; ls.set(K.cortes, cortesLocales); };
const corteGuardado = p => (p && (p.corte || cortesLocales[p.id] || (/\bcorte ([a-záéíóú]+(?: larga| corta)?)/i.exec(p.nota || '') || [])[1])) || '';
const guardarVarianteOrigen = (favId, origId) => { variantesLocales[favId] = origId; ls.set(K.variantes, variantesLocales); };
const origenDeVariante = favId => variantesLocales[favId] || '';

/* Estilo visual de prendas ('real' = plantillas fotográficas neutras teñidas, 'svg' = ilustración) */
let estiloPrendas = ls.get(K.estiloPrendas) === 'svg' ? 'svg' : 'real';
function ponerEstiloPrendas(v, prueba) {
  estiloPrendas = v === 'svg' ? 'svg' : 'real';
  if (!prueba) ls.set(K.estiloPrendas, estiloPrendas);
}
window.FOTOS_LOCAL = window.FOTOS_LOCAL || {};
let usarFotosMap = ls.get(K.usarFotos) || {};
function usaFotoReal(id) { return !!(id && window.FOTOS_LOCAL[id] && usarFotosMap[id] !== false); }
function ponerUsaFotoReal(id, on) { usarFotosMap[id] = !!on; ls.set(K.usarFotos, usarFotosMap); }

/* Estampados masculinos (retrocompatible con los valores existentes) */
const ESTAMPADOS = [
  ['', 'Liso'],
  ['rayas', 'Rayas'],
  ['cuadros', 'Cuadros'],
  ['puntos', 'Puntos'],
  ['flores', 'Flores'],
  ['geometrico', 'Geométrico'],
  ['animal', 'Textura']
];
const estKey = e => {
  const s = sinAcentos(e);
  if (!s || s === 'liso') return '';
  if (s.startsWith('raya')) return 'rayas';
  if (s.startsWith('cuadr')) return 'cuadros';
  if (s.startsWith('punt') || s.startsWith('lunar')) return 'puntos';
  if (s.startsWith('flor')) return 'flores';
  if (s.startsWith('geom') || s.startsWith('rombo')) return 'geometrico';
  if (s.startsWith('animal') || s.startsWith('leopard') || s.startsWith('textura')) return 'animal';
  return '';
};
const nomEstampado = e => {
  const k = estKey(e);
  const f = ESTAMPADOS.find(x => x[0] === k);
  return f && k ? f[1] : '';
};

/* ============================================================
   COLORIMETRÍA (CIELAB / LCh / Contraste / Estilos)
   ============================================================ */
const memoLab = {};
let memoLabN = 0;
function lab(hex) {
  if (!hexOk(hex)) return [50, 0, 0];
  if (memoLab[hex]) return memoLab[hex];
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const fx = f((r * .4124 + g * .3576 + b * .1805) / .95047);
  const fy = f(r * .2126 + g * .7152 + b * .0722);
  const fz = f((r * .0193 + g * .1192 + b * .9505) / 1.08883);
  const res = [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  if (memoLabN < 600) { memoLab[hex] = res; memoLabN++; }
  return res;
}
const luz = hex => lab(hex)[0];
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
function lch(hex) {
  const [L, a, b] = lab(hex);
  let h = Math.atan2(b, a) * 180 / Math.PI;
  if (h < 0) h += 360;
  return { L, C: Math.hypot(a, b), h };
}
function mezclar(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

const NIV_CONTRASTE = ['Bajo', 'Medio', 'Medio-alto', 'Alto'];
const metaContraste = () => {
  const i = NIV_CONTRASTE.indexOf(String(pref.contraste || ''));
  return i < 0 ? 2 : i;
};

function aplicarColor(prueba) {
  const h = prueba || acentoActual(), cur = ACENTOS_CURADOS.find(a => mismoHex(a.hex, h));
  const Y = x => Math.pow((luz(x) + 16) / 116, 3);
  const legible = x => (Y(x) + .05) / (Y('#341019') + .05) >= 4.5;
  let t = .34, cl = cur ? cur.claro : mezclar(h, '#FFFFFF', t);
  while (!legible(cl) && t < 1) { t += .04; cl = mezclar(h, '#FFFFFF', Math.min(t, 1)); }
  /* Un acento propio muy claro se oscurece para que los botones y textos se lean sobre crema */
  let os = h, k = 0;
  while (luz(os) > 48 && k < 1) { k += .06; os = mezclar(h, '#1A0508', Math.min(k, 1)); }
  const st = document.documentElement.style;
  st.setProperty('--accent', os);
  st.setProperty('--accent-claro', cl);
}

/* Relleno visual (color liso o patrón SVG) */
const memoFill = {};
function fill(c, orientacion) {
  if (!c || !hexOk(c.hex)) return '';
  const e = estKey(c.estampado);
  if (!e) return `background:${c.hex}`;
  const c2 = hexOk(c.hex2) ? c.hex2 : (luz(c.hex) < 55 ? '#F2EAE0' : '#3A2820');
  const vert = orientacion === 'v';
  const k = `${c.hex}|${c2}|${e}|${vert ? 'v' : 'h'}`;
  if (memoFill[k]) return memoFill[k];
  const lienzo = (n, d) => `<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 ${n} ${n}">${d}</svg>`;
  const flor = (x, y) => [[0, -2.6], [2.5, -.8], [1.5, 2.1], [-1.5, 2.1], [-2.5, -.8]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="1.75" fill="${c2}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="1.1" fill="${c.hex}"/>`;
  const [tam, d] = {
    rayas: vert ? [12, `<rect x="4" width="2" height="12" fill="${c2}"/>`] : [19, `<rect y="13" width="19" height="2.6" fill="${c2}"/>`],
    cuadros: [18, `<path d="M0 0h9v18H0zM0 0h18v9H0z" fill="${c2}" fill-opacity=".48"/>`],
    puntos: [16, `<circle cx="4" cy="4" r="2" fill="${c2}"/><circle cx="12" cy="12" r="2" fill="${c2}"/>`],
    flores: [26, flor(7, 7) + flor(20, 20)],
    geometrico: [18, `<path d="M9 0L18 9L9 18L0 9Z" fill="${c2}" fill-opacity=".9"/>`],
    animal: [16, `<path d="M0 8L8 0L16 8L8 16Z" fill="none" stroke="${mezclar(c.hex, c2, .45)}" stroke-width="1.2"/><path d="M4 4l8 8M12 4l-8 8" stroke="${c2}" stroke-opacity=".55"/>`]
  }[e];
  const uri = encodeURIComponent(lienzo(tam, d)).replace(/'/g, '%27');
  /* El patrón crece con la prenda (--u): se ve igual en una miniatura que en grande */
  return (memoFill[k] = `background-color:${c.hex};background-image:url('data:image/svg+xml,${uri}');background-size:calc(var(--u, 1px)*${tam}) calc(var(--u, 1px)*${tam})`);
}
const half = c => c && !estKey(c.estampado) && hexOk(c.hex2) ? `<i style="background:${c.hex2}"></i>` : '';

/* Estilos de combinación (teoría del color) */
const ESTILOS = [
  { id: 'neutra', nombre: 'Neutro', tituloFormula: 'Base neutra equilibrada',
    que: 'Solo colores neutros: marino, crudo, beige, camel, gris, carbón y cafés.',
    como: ['Combina claro con oscuro para mantener definición junto al rostro.', 'Alterna texturas (algodón, lino, mezclilla, piel) para dar profundidad.', 'La fórmula más versátil para oficina y uso diario.'],
    ej: ['#24344D', '#EAE2D3', '#5A3B2A'] },
  { id: 'acento', nombre: 'Con un acento', tituloFormula: 'Dos neutros y un acento',
    que: 'Dos prendas neutras y un solo color protagonista cerca del rostro.',
    como: ['Lleva tu color protagonista en la prenda superior o en la sobrecamisa.', 'Mantén pantalón y calzado en tonos neutros de tu gama.', 'Ideal para resaltar un color estrella sin recargar el look.'],
    ej: ['#D6C4A4', '#5A3B2A', '#742031'] },
  { id: 'mono', nombre: 'Monocromático', tituloFormula: 'Tono sobre tono',
    que: 'Un mismo color en distintas claridades para una silueta limpia y alargada.',
    como: ['Combina un tono claro, uno medio y uno profundo de la misma familia.', 'Cambia texturas para que las prendas no se fundan entre sí.', 'Proyecta orden y elegancia inmediata.'],
    ej: ['#2D4A37', '#556B3A', '#8F9E74'] },
  { id: 'analoga', nombre: 'Análogo', tituloFormula: 'Tonos vecinos armoniosos',
    que: 'Colores cercanos en el círculo cromático, como verde olivo con azul petróleo o vino con terracota.',
    como: ['Deja que un tono domine y el vecino lo acompañe.', 'Funciona mejor con colores de intensidad parecida.', 'Apoya la base con calzado neutro.'],
    ej: ['#4D613C', '#295E56', '#1F4B57'] },
  { id: 'complementaria', nombre: 'Complementario', tituloFormula: 'Contraste complementario',
    que: 'Colores opuestos en el círculo cromático en versiones profundas: verde con vino, petróleo con terracota.',
    como: ['Uno domina y el opuesto actúa como punto focal.', 'Usa versiones profundas o apagadas de tu paleta.', 'Separa ambos tonos con un neutro limpio.'],
    ej: ['#1F4B57', '#9C5232', '#D6C4A4'] }
];
const ESTILO = {};
ESTILOS.forEach(e => { ESTILO[e.id] = e; });

function grupoColor(p, k) {
  const { L, C, h } = lch(p.hex), calido = h >= 35 && h <= 100;
  if (C < 12) return 'puro';
  /* Oscuros: solo el marino y el café cuentan como neutros; vino, ciruela o verde profundo siguen siendo color.
     En piel (zapatos y cinturón) lo muy oscuro siempre es neutro */
  if (L < 28 && C < 30 && (calido || (h >= 235 && h <= 300) || k === 'zapatos' || k === 'cinturon')) return 'puro';
  if (calido && C < 34) return 'tierra';
  if ((k === 'zapatos' || k === 'cinturon') && calido && C < 50) return 'tierra';
  return 'color';
}
const difH = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function arco(hs) {
  if (hs.length < 2) return 0;
  const s = hs.slice().sort((a, b) => a - b);
  let hueco = 0;
  s.forEach((h, i) => {
    const g = i === s.length - 1 ? s[0] + 360 - h : s[i + 1] - h;
    if (g > hueco) hueco = g;
  });
  return 360 - hueco;
}
function esTriada(hs) {
  if (hs.length !== 3) return false;
  const s = hs.slice().sort((a, b) => a - b);
  return s.every((h, i) => { const g = i === 2 ? s[0] + 360 - h : s[i + 1] - h; return g >= 85 && g <= 155; });
}

let memoEstilo = {};
function estiloDe(o, m) {
  if (!o) return '';
  const key = m + '|' + clave(o);
  if (memoEstilo[key]) return memoEstilo[key];
  const cara = m === 'trabajo' ? 'trabajo' : 'superior', piezas = [];
  [cara, 'capa', 'pantalon', 'zapatos'].forEach(k => {
    const p = o[k] && o[k] !== SIN_CAPA ? IDX[k][o[k]] : null;
    if (p && hexOk(p.hex)) piezas.push({ k, c: lch(p.hex), g: grupoColor(p, k) });
  });
  /* El estilo lo da la ropa; el calzado solo cuenta si es de color (la piel café o negra es neutra) */
  const color = piezas.filter(x => x.g === 'color'), ropa = piezas.filter(x => x.k !== 'zapatos');
  const hs = color.map(x => x.c.h), arcoC = arco(hs), entre = (l, a, b) => l.every(h => h >= a && h <= b);
  const tonal = ropa.every(x => x.c.C >= 12) && arco(ropa.map(x => x.c.h).concat(hs)) <= 25;
  let e;
  if (!color.length) e = 'neutra';
  else if (tonal && ropa.length > 1) e = 'mono';
  else if (color.length === 1) e = 'acento';
  else if (arcoC <= (entre(hs, 100, 170) ? 36 : 25)) e = 'mono';
  else if (arcoC <= (entre(hs, 100, 270) ? 100 : 75)) e = 'analoga';
  else e = 'complementaria';
  return (memoEstilo[key] = e);
}
const porEstilo = (lista, m, e) => e ? lista.filter(o => estiloDe(o, m) === e) : lista;
function contarEstilos(lista, m) {
  const n = {};
  lista.forEach(o => { const e = estiloDe(o, m); n[e] = (n[e] || 0) + 1; });
  return n;
}

/* ============================================================
   API GOOGLE SHEETS + COLA SIN CONEXIÓN
   ============================================================ */
let API = ls.get(K.url);
let isDemoMode = false;
let D = null;
let cola = ls.get(K.cola);
if (!Array.isArray(cola)) cola = [];
let autoSync = ls.get(K.autosync);
if (autoSync === null) autoSync = true;
let enVuelo = 0, enviando = false, cargando = false, promesaVaciar = null, genDatos = 0, relojOcupada;

async function pedir(url, opciones) {
  const ctl = new AbortController(), reloj = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, Object.assign({ redirect: 'follow', signal: ctl.signal }, opciones));
    const texto = await r.text();
    try { return JSON.parse(texto); } catch (_) { throw new Error('NO_JSON'); }
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('TIEMPO');
    if (e.message === 'NO_JSON') throw e;
    throw new Error('RED');
  } finally { clearTimeout(reloj); }
}
const apiLeer = (url, accion) => pedir(url + (url.indexOf('?') < 0 ? '?' : '&') + 'action=' + accion + '&t=' + Date.now(), { method: 'GET' });
const apiEscribir = cuerpo => pedir(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) });

const ERRORES = {
  NO_JSON: 'La URL respondió, pero no como la API de Mi clóset. Revisa que termine en /exec y tenga acceso «Cualquier usuario».',
  RED: 'No se pudo conectar. Revisa tu conexión a internet.',
  TIEMPO: 'Google tardó demasiado en responder. Intenta de nuevo.',
  DATOS: 'Los datos de tu hoja llegaron incompletos. Se conservó la copia anterior.'
};
const textoError = e => (navigator.onLine === false && e && (e.message === 'RED' || e.message === 'TIEMPO'))
  ? 'Sin conexión. Tus cambios se guardan en el dispositivo y se envían al volver la señal.'
  : ERRORES[e && e.message] || ('Google Sheets respondió: ' + ((e && e.message) || 'error desconocido'));
const datosValidos = d => !!d && d.ok === true && ['categorias', 'prendas', 'combinaciones', 'reglas', 'perfil'].every(k => Array.isArray(d[k]));
const guardar = () => { if (!isDemoMode) ls.set(K.datos, D); };
const normalizar = d => { if (!Array.isArray(d.evitar)) d.evitar = []; if (!Array.isArray(d.favoritos)) d.favoritos = []; return d; };

function usarDatos(d) {
  normalizar(d);
  d.cuando = Date.now();
  const antes = D;
  D = d;
  try { construir(); }
  catch (e) {
    console.error(e);
    D = antes;
    if (antes) { try { construir(); } catch (e2) { console.error(e2); } }
    throw new Error('DATOS');
  }
  guardar();
  if (typeof sincronizarAzar === 'function') sincronizarAzar();
  if (typeof revalidar === 'function') revalidar();
  if (typeof conservarOutfitHoy === 'function') conservarOutfitHoy();
}

function etiquetaCola(op) {
  if (!op) return { titulo: 'Cambio pendiente', tipo: 'Actualización', cat: '' };
  if (op.action === 'prenda.add') return { titulo: op.prenda ? op.prenda.nombre : 'Nueva prenda', tipo: 'Prenda nueva', id: op.prenda && op.prenda.id, prenda: op.prenda };
  if (op.action === 'prenda.update') {
    const p = PID[op.id];
    return { titulo: p ? p.nombre : 'Prenda', tipo: 'Prenda editada', id: op.id, prenda: p };
  }
  if (op.action === 'prenda.delete') return { titulo: 'Prenda eliminada', tipo: 'Eliminación' };
  if (op.action === 'favorito.add') return { titulo: (op.favorito && op.favorito.nombre) || 'Look favorito', tipo: 'Look guardado', fav: op.favorito };
  if (op.action === 'favorito.update') {
    const f = D && D.favoritos.find(x => String(x.id) === String(op.id));
    return { titulo: (f && f.nombre) || 'Look favorito', tipo: 'Look actualizado', fav: f };
  }
  if (op.action === 'favorito.delete') return { titulo: 'Look eliminado', tipo: 'Favorito quitado' };
  if (op.action === 'perfil.set') return { titulo: 'Preferencia: ' + op.clave, tipo: 'Perfil actualizado' };
  if (op.action === 'categoria.update') return { titulo: 'Categoría: ' + op.clave, tipo: 'Inventario' };
  return { titulo: op.action, tipo: 'Cambio pendiente' };
}

function encolar(op) {
  genDatos++;
  const ult = cola.length > enVuelo ? cola[cola.length - 1] : null;
  if (ult && (op.action === 'prenda.update' || op.action === 'favorito.update') && ult.action === op.action && ult.id === op.id) {
    Object.assign(ult.cambios, op.cambios);
  } else if (ult && op.action === 'perfil.set' && ult.action === op.action && ult.clave === op.clave) {
    ult.valor = op.valor;
  } else {
    cola.push(op);
  }
  if (!isDemoMode) ls.set(K.cola, cola);
  guardar();
  if (autoSync && API && !isDemoMode) vaciar();
  else if (typeof pintarSync === 'function') pintarSync();
}

function vaciar() {
  if (promesaVaciar) return promesaVaciar;
  if (!cola.length || !API || isDemoMode) {
    if (typeof pintarSync === 'function') pintarSync();
    return Promise.resolve(!cola.length);
  }
  promesaVaciar = (async () => {
    enviando = true;
    let ok = true;
    try {
      while (cola.length && API) {
        if (ls.get(K.vuelo) && !(await quitarRepetidos())) { ok = false; break; }
        if (!cola.length) break;
        enVuelo = cola.length;
        if (typeof pintarSync === 'function') pintarSync();
        const lote = cola.slice(0, enVuelo);
        let r = null;
        ls.set(K.vuelo, true);
        try { r = await apiEscribir(lote.length === 1 ? lote[0] : { action: 'batch', ops: lote }); }
        catch (_) { r = null; }
        if (!r) { ok = false; break; }
        ls.set(K.vuelo, false);
        if (r.ok !== true && /ocupada|lock timeout|bloqueo/i.test(r.error || '')) {
          ok = false;
          clearTimeout(relojOcupada);
          relojOcupada = setTimeout(vaciar, 10000);
          break;
        }
        cola = cola.slice(lote.length);
        ls.set(K.cola, cola);
        const rechazos = r.ok !== true ? [{ error: r.error || 'error desconocido', n: lote.length }]
          : (r.resultados || []).filter(x => x && x.ok === false).map(x => ({ error: x.error || 'error desconocido', n: 1 }));
        if (rechazos.length && typeof toast === 'function') {
          const n = rechazos.reduce((a, x) => a + x.n, 0);
          toast(`Google Sheets rechazó ${plural(n, 'cambio', 'cambios')} (${rechazos[0].error}).`, 6000);
        }
      }
    } finally {
      enviando = false; enVuelo = 0; promesaVaciar = null;
    }
    if (typeof pintarSync === 'function') pintarSync();
    return ok;
  })();
  return promesaVaciar;
}

async function quitarRepetidos() {
  if (!cola.some(o => o.action === 'favorito.add' || o.action === 'favorito.delete')) return true;
  let d = null;
  try { d = await apiLeer(API, 'load'); } catch (_) { return false; }
  if (!datosValidos(d)) return false;
  const hayId = new Set((d.favoritos || []).map(f => String(f.id)));
  cola = cola.filter(o => {
    if (o.action === 'favorito.add') { const id = String(o.favorito.id); if (hayId.has(id)) return false; hayId.add(id); }
    if (o.action === 'favorito.delete' && !hayId.delete(String(o.id))) return false;
    return true;
  });
  ls.set(K.cola, cola);
  return true;
}

async function actualizar(silencioso) {
  if (isDemoMode) {
    cola = [];
    D.cuando = Date.now();
    if (!silencioso && typeof toast === 'function') toast('Cambios sincronizados (modo ejemplo)');
    if (typeof render === 'function') render();
    return;
  }
  if (cargando || !API) return;
  cargando = true;
  if (typeof pintarSync === 'function') pintarSync();
  try {
    await vaciar();
    if (cola.length) {
      if (!silencioso && typeof toast === 'function') toast(plural(cola.length, 'cambio no se pudo enviar', 'cambios no se pudieron enviar') + '. Siguen en el dispositivo.', 5000);
      return;
    }
    const g0 = genDatos;
    let d = await apiLeer(API, 'load');
    if (!datosValidos(d)) throw new Error((d && d.error) || 'NO_JSON');
    if (genDatos !== g0) {
      await vaciar();
      if (cola.length) return;
      d = await apiLeer(API, 'load');
      if (!datosValidos(d)) throw new Error((d && d.error) || 'NO_JSON');
    }
    if (silencioso && (!$('hoja').hidden || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName))) return;
    usarDatos(d);
    cargando = false;
    if (typeof render === 'function') render();
    if (!silencioso && typeof toast === 'function') toast('Sincronizado con tu hoja');
  } catch (e) {
    if (!silencioso && typeof toast === 'function') toast(textoError(e), 5000);
  } finally {
    cargando = false;
    if (typeof pintarSync === 'function') pintarSync();
  }
}

/* ============================================================
   MOTOR DE COMBINACIONES
   ============================================================ */
const SIN_CAPA = 'sin-capa';
const CAMPOS = ['trabajo', 'superior', 'pantalon', 'zapatos', 'cinturon', 'capa', 'accesorios'];
const BASE_KEYS = ['pantalon', 'zapatos', 'cinturon', 'capa', 'accesorios'];
let EXTRA = { personal: [], trabajo: [], combinados: [] }, armoniaCapa = () => 0, accPara = () => [], ZAP = {};
let pref = {}, CAT = {}, FUENTE = {}, IDX = {}, PID = {}, R = {};
let TODOS = { personal: [], trabajo: [], combinados: [] }, PERSONAL = [], TRABAJO = [], COMBINADOS = [], avisos = [];

const baseKey = o => BASE_KEYS.map(k => o[k]).join('|');
const clave = o => CAMPOS.map(k => o[k] || '').join('|');
const igual = (a, b, k) => (a[k] || null) === (b[k] || null);
const caraDe = m => m === 'trabajo' ? 'trabajo' : 'superior';
const conCapa = o => !!o && o.capa !== SIN_CAPA;
function unicos(lista) {
  const visto = new Set(), out = [];
  for (const o of lista) { const k = clave(o); if (!visto.has(k)) { visto.add(k); out.push(o); } }
  return out;
}
const esEstampada = (k, id) => !!(id && id !== SIN_CAPA && IDX[k] && IDX[k][id] && estKey(IDX[k][id].estampado));
const unSoloEstampado = o => CAMPOS.reduce((n, k) => n + (esEstampada(k, o[k]) ? 1 : 0), 0) <= 1;

function contraste(o, cat) {
  const t = IDX[cat] && IDX[cat][o[cat]], p = IDX.pantalon && IDX.pantalon[o.pantalon];
  const k = o.capa && o.capa !== SIN_CAPA && IDX.capa ? IDX.capa[o.capa] : null;
  if (!t || !p || !hexOk(t.hex) || !hexOk(p.hex)) return null;
  let d = Math.abs(luz(t.hex) - luz(p.hex));
  if (k && hexOk(k.hex)) d = Math.max(d, Math.abs(luz(t.hex) - luz(k.hex)));
  const i = d < 18 ? 0 : d < 38 ? 1 : d < 58 ? 2 : 3;
  return { d, i, nombre: NIV_CONTRASTE[i], dist: Math.abs(i - metaContraste()) };
}

function construir() {
  avisos = [];
  pref = {};
  D.perfil.forEach(r => { pref[r.clave] = r.valor; });
  CAT = {};
  D.categorias.forEach(c => { c.usa_inventario = c.usa_inventario !== false && c.usa_inventario !== 'FALSE'; CAT[c.clave] = c; });
  FUENTE = {}; IDX = {}; PID = {};
  CAMPOS.forEach(k => { FUENTE[k] = []; IDX[k] = {}; });
  D.prendas.forEach((p, i) => {
    p.ord = i;
    p.tengo = si(p.tengo);
    p.disponible = !(p.disponible === false || p.disponible === 'FALSE');
    if (!FUENTE[p.categoria]) { avisos.push(`Prendas: «${p.id}» tiene una categoría desconocida (${p.categoria}).`); return; }
    if (PID[p.id]) return;
    FUENTE[p.categoria].push(p);
    IDX[p.categoria][p.id] = p;
    PID[p.id] = p;
  });
  const sinCapa = { id: SIN_CAPA, categoria: 'capa', nombre: 'Sin capa', hex: '', nota: 'Sin chamarra, suéter ni sobrecamisa.', ord: 1e6, fija: true };
  FUENTE.capa.push(sinCapa);
  IDX.capa[SIN_CAPA] = sinCapa;

  R = { cinturon: {}, acc: {}, uniPant: {}, uniCapa: {}, invisibles: {} };
  const TIPOS = {
    cinturon_por_zapato: ['cinturon', 'zapatos', 'cinturon'],
    accesorios_por_cinturon: ['acc', 'cinturon', 'accesorios'],
    uniforme_pantalon: ['uniPant', 'trabajo', 'pantalon'],
    uniforme_capa: ['uniCapa', 'trabajo', 'capa']
  };
  D.reglas.forEach((r, i) => {
    if (r.tipo === 'calcetines_invisibles') { R.invisibles[r.si] = true; return; }
    const t = TIPOS[r.tipo];
    if (!t) return;
    if ((r.si !== '*' && !IDX[t[1]][r.si]) || !IDX[t[2]][r.entonces]) return;
    (R[t[0]][r.si] ||= []).push(r.entonces);
  });
  accPara = b => R.acc[b] || R.acc['*'] || [];

  const combos = D.combinaciones.map(c => {
    if (c.activa === false || c.activa === 'FALSE') return null;
    const zap = [c.zapato_1, c.zapato_2].filter(Boolean);
    const mal = [['superior', c.superior], ['pantalon', c.pantalon], ['capa', c.capa]].concat(zap.map(z => ['zapatos', z])).filter(([k, id]) => id && !IDX[k][id]);
    if (!c.superior || !c.pantalon || !zap.length || mal.length) return null;
    return { superior: c.superior, pantalon: c.pantalon, zapatos: zap, capa: c.capa || null };
  }).filter(Boolean);

  memoEstilo = {};
  const capas = FUENTE.capa.filter(p => !p.fija).map(p => p.id), memoX = {}, conSup = new Set(), conPant = new Set();
  combos.forEach(c => { if (c.capa) { conSup.add(c.superior + '|' + c.capa); conPant.add(c.pantalon + '|' + c.capa); } });
  armoniaCapa = (m, cara, o, k) => {
    const key = [m, o[cara], o.pantalon, o.zapatos, k].join('|');
    if (key in memoX) return memoX[key];
    const a = IDX[cara][o[cara]], pa = IDX.pantalon[o.pantalon], b = IDX.capa[k], x = Object.assign({}, o, { capa: k });
    if (![a, pa, b].every(p => p && hexOk(p.hex)) || dE(a.hex, b.hex) < 15 || dE(pa.hex, b.hex) < 10) return (memoX[key] = 0);
    const c = contraste(x, cara);
    return (memoX[key] = 1 + (c ? (3 - c.dist) * 2 : 0) + (conSup.has(o.superior + '|' + k) ? 3 : 0) + (conPant.has(o.pantalon + '|' + k) ? 2 : 0) + (Number(b.nivel) || 0) * .3);
  };
  const conExtras = (lista, m) => {
    const cara = caraDe(m), hayYa = new Set(lista.map(clave));
    return lista.concat(lista.filter(o => o.capa === SIN_CAPA).flatMap(o => capas.map(k => Object.assign({}, o, { capa: k })).filter(x => !hayYa.has(clave(x)) && unSoloEstampado(x)).map(x => { x.x = armoniaCapa(m, cara, o, x.capa); return x; }).filter(x => x.x)));
  };
  const personal0 = unicos(combos.flatMap(c => c.zapatos.flatMap(z => (R.cinturon[z] || []).flatMap(b => accPara(b).flatMap(a =>
    (c.capa ? [c.capa, SIN_CAPA] : [SIN_CAPA]).map(k => ({ trabajo: null, superior: c.superior, pantalon: c.pantalon, zapatos: z, cinturon: b, capa: k, accesorios: a }))))))).filter(unSoloEstampado);

  ZAP = {}; const CAPA = {};
  combos.forEach(c => { (ZAP[c.pantalon] ||= new Set()); c.zapatos.forEach(z => ZAP[c.pantalon].add(z)); (CAPA[c.pantalon] ||= new Set()); if (c.capa) CAPA[c.pantalon].add(c.capa); });
  const trabajo0 = unicos(FUENTE.trabajo.flatMap(u => (R.uniPant[u.id] || []).flatMap(p => [...(ZAP[p] || [])].flatMap(z => (R.cinturon[z] || []).flatMap(b => accPara(b).flatMap(a =>
    [...(R.uniCapa[u.id] || []).filter(k => CAPA[p] && CAPA[p].has(k)), SIN_CAPA].map(k => ({ trabajo: u.id, superior: null, pantalon: p, zapatos: z, cinturon: b, capa: k, accesorios: a })))))))).filter(unSoloEstampado);

  const personal = conExtras(personal0, 'normal'), trabajo = conExtras(trabajo0, 'trabajo');
  const porBase = {};
  personal.forEach(o => (porBase[baseKey(o)] ||= []).push(o));
  const combinados = trabajo.flatMap(t => (porBase[baseKey(t)] || []).map(s => Object.assign({}, t, { superior: s.superior, x: t.x && s.x ? Math.min(t.x, s.x) : t.x || s.x || 0 }))).filter(unSoloEstampado);

  TODOS = { personal, trabajo, combinados };
  memoEstilo = {};
  aplicarInventario();
  aplicarColor();
}

const controla = k => !!CAT[k] && CAT[k].usa_inventario !== false;
const laTengo = (k, id) => !id || id === SIN_CAPA || !controla(k) || !!(IDX[k] && IDX[k][id] && IDX[k][id].tengo && IDX[k][id].disponible);
/* Reglas del uniforme: con qué pantalón y qué capa va cada playera de trabajo (si no tienes ninguna de la lista, vale cualquiera) */
const vaUniforme = (u, k, id) => {
  const l = u && id !== SIN_CAPA && (k === 'pantalon' ? R.uniPant : R.uniCapa)[u];
  return !l || l.includes(id) || !l.some(x => laTengo(k, x));
};
const hay = (k, id) => !si(pref.solo_inventario) || laTengo(k, id);
const estricto = o => CAMPOS.every(k => laTengo(k, o[k]));
const enJuego = l => l.filter(o => !o.x || o.viva);
let memoCuenta = null;

function aplicarInventario() {
  const ok = o => CAMPOS.every(k => hay(k, o[k]));
  const par = o => [o.trabajo, o.superior, o.pantalon].join('|');
  const vivas = lista => {
    const l = lista.filter(ok), con = new Set(l.filter(o => !o.x && o.capa !== SIN_CAPA).map(par)), mejor = {};
    lista.forEach(o => { if (o.x) o.viva = false; });
    l.forEach(o => { if (!o.x || con.has(par(o)) || !vaUniforme(o.trabajo, 'capa', o.capa)) return; const g = par(o) + '|' + o.zapatos; if (!mejor[g] || o.x > mejor[g].x) mejor[g] = o; });
    return l.filter(o => !o.x || (o.viva = !!mejor[par(o) + '|' + o.zapatos] && mejor[par(o) + '|' + o.zapatos].capa === o.capa));
  };
  PERSONAL = vivas(TODOS.personal);
  TRABAJO = vivas(TODOS.trabajo);
  COMBINADOS = vivas(TODOS.combinados);
  completarConMiRopa();
  memoCuenta = null;
}

function completarConMiRopa() {
  EXTRA = { personal: [], trabajo: [], combinados: [] };
  const mias = k => FUENTE[k].filter(p => !p.fija && laTengo(k, p.id)), ids = l => l.map(p => p.id);
  const pants = ids(mias('pantalon')), zaps = ids(mias('zapatos')), cints = ids(mias('cinturon')), accs = ids(mias('accesorios')), capas = ids(mias('capa'));
  if (!pants.length || !zaps.length || !cints.length || !accs.length) return;
  const color = id => PID[id].hex, lejos = (a, b) => hexOk(color(a)) && hexOk(color(b)) ? dE(color(a), color(b)) : 50;
  const cercana = (l, id) => l.slice().sort((a, b) => lejos(a, id) - lejos(b, id))[0];
  const de = (l, mia) => (l || []).filter(x => mia.includes(x));
  const cintSueltos = cints.filter(b => !zaps.some(z => de(R.cinturon[z], cints).includes(b)));
  const cintDe = z => { const l = de(R.cinturon[z], cints); return [...new Set((l.length ? l : [cercana(cints, z)]).concat(cintSueltos.filter(b => cercana(zaps, b) === z)))]; };
  const accSueltos = accs.filter(a => !cints.some(b => de(accPara(b), accs).includes(a)));
  const accDe = b => { const l = de(accPara(b), accs); return l.length ? l.concat(accSueltos) : accs; };
  const zapSueltos = zaps.filter(z => !pants.some(p => ZAP[p] && ZAP[p].has(z)));
  const zapDe = p => { const l = zaps.filter(z => ZAP[p] && ZAP[p].has(z)); return l.length ? l.concat(zapSueltos) : zaps; };
  const bases = zaps.flatMap(z => {
    const ps = pants.filter(p => zapDe(p).includes(z)), pares = cintDe(z).flatMap(b => accDe(b).map(a => [b, a])), vueltas = ps.length ? Math.ceil(pares.length / ps.length) : 0;
    return ps.flatMap((p, i) => Array.from({ length: vueltas }, (_, j) => pares[(i + j * ps.length) % pares.length]).map(([b, a]) => ({ pantalon: p, zapatos: z, cinturon: b, accesorios: a, capa: SIN_CAPA })));
  });
  const armar = (m, lista) => {
    const cara = caraDe(m), tops = ids(mias(cara)), vistos = new Set(lista.map(clave)), nuevos = [];
    const poner = o => { const c = clave(o); if (!vistos.has(c)) { vistos.add(c); nuevos.push(o); } };
    const o_ = (t, b) => Object.assign({ trabajo: null, superior: null }, b, { [cara]: t, e: 1 });
    const va = o => unSoloEstampado(o) && vaUniforme(o.trabajo, 'pantalon', o.pantalon) && lejos(o[cara], o.pantalon) >= 10;
    const rescatar = cands => cands.map(o => { const c = contraste(o, cara); return { o, n: (unSoloEstampado(o) ? 0 : 100) + (c ? c.dist : 2) }; }).sort((a, b) => a.n - b.n).slice(0, 3).forEach(x => poner(x.o));
    tops.forEach(t => bases.forEach(b => { const o = o_(t, b); if (va(o)) poner(o); }));
    const falta = id => !lista.concat(nuevos).some(o => CAMPOS.some(k => o[k] === id));
    tops.filter(falta).forEach(t => rescatar(bases.map(b => o_(t, b))));
    ['pantalon', 'zapatos', 'cinturon', 'accesorios'].forEach(k => ids(mias(k)).filter(falta).forEach(id => rescatar(tops.flatMap(t => bases.filter(b => b[k] === id).map(b => o_(t, b))))));
    const conSu = (o, k) => Object.assign({}, o, { capa: k, e: 1, x: 0 });
    nuevos.slice().forEach(o => {
      let mejor = null, pts = 0;
      capas.forEach(k => { const n = armoniaCapa(m, cara, o, k); if (n > pts && vaUniforme(o.trabajo, 'capa', k) && unSoloEstampado(conSu(o, k))) { pts = n; mejor = k; } });
      if (mejor) poner(conSu(o, mejor));
    });
    const lisos = lista.concat(nuevos).filter(o => o.capa === SIN_CAPA);
    capas.filter(falta).forEach(k => { const van = lisos.filter(o => vaUniforme(o.trabajo, 'capa', k) && armoniaCapa(m, cara, o, k) > 0); rescatar((van.length ? van : lisos).map(o => conSu(o, k))); });
    return nuevos;
  };
  EXTRA.personal = armar('normal', PERSONAL);
  EXTRA.trabajo = armar('trabajo', TRABAJO);
  PERSONAL = PERSONAL.concat(EXTRA.personal);
  TRABAJO = TRABAJO.concat(EXTRA.trabajo);
  const suelo = o => [o.pantalon, o.zapatos, o.cinturon, o.accesorios].join('|'), porSuelo = {}, vistos = new Set(COMBINADOS.map(clave));
  PERSONAL.forEach(s => { if (s.capa === SIN_CAPA && estricto(s)) (porSuelo[suelo(s)] ||= []).push(s); });
  const suyos = TRABAJO.filter(estricto), total = suyos.reduce((n, t) => n + (porSuelo[suelo(t)] || []).length, 0), paso = Math.max(1, Math.ceil(total / 8000));
  let vuelta = 0;
  suyos.forEach(t => {
    (porSuelo[suelo(t)] || []).forEach(s => {
      if (vuelta++ % paso) return;
      if (t.capa !== SIN_CAPA && !(armoniaCapa('normal', 'superior', s, t.capa) > 0)) return;
      const o = Object.assign({}, t, { superior: s.superior, e: 1, x: 0 }), c = clave(o);
      if (!vistos.has(c) && unSoloEstampado(o)) { vistos.add(c); EXTRA.combinados.push(o); }
    });
  });
  COMBINADOS = COMBINADOS.concat(EXTRA.combinados);
}

function posible(m, o) {
  if (!o) return null;
  const x = {};
  CAMPOS.forEach(k => { x[k] = o[k] || null; });
  if (m === 'normal') x.trabajo = null;
  const ok = CAMPOS.every(k => x[k] ? IDX[k][x[k]] && hay(k, x[k]) : k === 'trabajo' ? m === 'normal' : k === 'superior' && m === 'trabajo');
  return ok ? x : null;
}
const deClave = c => { const v = String(c || '').split('|'), o = {}; CAMPOS.forEach((k, i) => { o[k] = v[i] || null; }); return o; };
function conPieza(o, k, id, fijas) {
  const x = {};
  CAMPOS.forEach(f => { x[f] = o[f] || null; });
  x[k] = id || null;
  const seguir = (f, regla) => { const l = (regla || []).filter(i => hay(f, i)); if (l.length && (!fijas || fijas.indexOf(f) < 0) && l.indexOf(x[f]) < 0) x[f] = l[0]; };
  if (k === 'zapatos') seguir('cinturon', R.cinturon[id]);
  if ((k === 'zapatos' && x.cinturon !== o.cinturon) || k === 'cinturon') seguir('accesorios', accPara(x.cinturon));
  return x;
}
function conFijas(pool, ref, fijas) {
  if (!ref || !fijas.length) return pool;
  const f = pool.filter(o => fijas.every(k => igual(o, ref, k)));
  if (f.length) return f;
  const l = unicos(pool.map(o => fijas.reduce((x, k) => conPieza(x, k, ref[k], fijas), o)));
  const uno = l.filter(unSoloEstampado);
  return uno.length ? uno : l;
}
function reparar(m, o) {
  const x = Object.assign({}, o);
  if (m === 'normal') x.trabajo = null;
  const falla = k => x[k] ? !IDX[k][x[k]] || !hay(k, x[k]) : k === 'trabajo' ? m === 'trabajo' : k !== 'superior' || m === 'normal';
  for (const k of ['superior', 'trabajo', 'pantalon', 'zapatos', 'cinturon', 'accesorios', 'capa']) {
    if (!falla(k)) continue;
    if (k === 'trabajo' && m === 'normal') continue;
    if (k === 'superior' && m === 'trabajo') { x.superior = null; continue; }
    const regla = k === 'cinturon' ? R.cinturon[x.zapatos] : k === 'accesorios' ? accPara(x.cinturon) : null;
    let l = FUENTE[k].filter(p => hay(k, p.id)), r = regla ? l.filter(p => regla.indexOf(p.id) >= 0) : [];
    if (r.length) l = r;
    if (!l.length) return null;
    const nota = p => { const y = Object.assign({}, x, { [k]: p.id }), c = contraste(y, caraDe(m)); return (unSoloEstampado(y) ? 0 : 10) + (c ? c.dist : 2); };
    x[k] = l.map(p => ({ p, n: nota(p) })).sort((a, b) => a.n - b.n)[0].p.id;
  }
  return posible(m, x);
}
const capasMias = () => FUENTE.capa.filter(p => !p.fija && hay('capa', p.id)).map(p => p.id);
/* Capas que contrastan con la ropa, respetan el uniforme y no sacan al look de tu contraste */
function capasQueVan(m, o) {
  const cara = caraDe(m), dist = x => { const c = contraste(x, cara); return c ? c.dist : 0; }, tope = dist(o);
  return capasMias().filter(k => {
    const x = Object.assign({}, o, { capa: k });
    return armoniaCapa(m, cara, o, k) > 0 && vaUniforme(o.trabajo, 'capa', k) && unSoloEstampado(x) && (NO(pref.azar_solo_mi_contraste) || dist(x) <= tope);
  });
}
function ponerCapa(m, o) {
  if (conCapa(o)) return o;
  const cara = caraDe(m), l = capasQueVan(m, o).sort((a, b) => armoniaCapa(m, cara, o, b) - armoniaCapa(m, cara, o, a));
  return l.length ? Object.assign({}, o, { capa: l[0] }) : o;
}
function variarCapa(m, o, fijas, estilo, evitar, quiere) {
  if (!o || !quiere || estilo || fijas.indexOf('capa') >= 0) return o;
  const l = capasQueVan(m, o), otras = l.filter(k => evitar.indexOf(k) < 0), de = otras.length ? otras : l;
  return de.length ? conPieza(o, 'capa', de[Math.floor(Math.random() * de.length)], fijas) : o;
}
function sinDejarFuera(f, pool, costo) {
  const ya = new Set(); f.forEach(o => CAMPOS.forEach(k => ya.add(o[k])));
  const mejor = {};
  pool.forEach(o => {
    let c;
    CAMPOS.forEach(k => {
      const id = o[k]; if (!id || id === SIN_CAPA || ya.has(id)) return;
      if (c == null) c = costo(o);
      if (!mejor[id] || c < mejor[id].c) mejor[id] = { c, l: [o] };
      else if (c === mejor[id].c) mejor[id].l.push(o);
    });
  });
  /* Un solo look por prenda (al azar entre los mejores): así todas salen, sin tapar a los que sí cumplen el filtro */
  return f.concat([...new Set(Object.values(mejor).map(x => x.l[Math.floor(Math.random() * x.l.length)]))]);
}
function peso(o, m) {
  let w = o.e ? .5 : 1;
  if (si(pref.azar_nivel)) {
    const n = o.superior && IDX.superior[o.superior] ? Number(IDX.superior[o.superior].nivel) || 0 : 0;
    w *= n >= 5 ? 3 : n === 4 ? 2 : n === 3 ? 1.2 : n > 0 ? .8 : 1;
    const k = o.capa !== SIN_CAPA ? IDX.capa[o.capa] : null;
    if (k && Number(k.nivel) >= 5) w *= 1.25;
  }
  if (si(pref.azar_contraste)) {
    const c = contraste(o, caraDe(m));
    if (c) w *= [1.6, 1.25, .85, .6][c.dist];
  }
  return w;
}
function alContraste(pool, m, conEstilo) {
  if (NO(pref.azar_solo_mi_contraste) || !pool.length) return { pool, nota: '' };
  const cat = caraDe(m), meta = metaContraste();
  const nota_ = c => c ? c.dist * 2 + (c.i < meta ? 1 : 0) : 99;
  const notas = pool.map(o => nota_(contraste(o, cat))), mejor = Math.min(...notas);
  if (mejor === 99) return { pool, nota: '' };
  const f = pool.filter((_, j) => notas[j] === mejor);
  const nota = mejor === 0 ? '' : 'Mostrando las opciones más cercanas a tu contraste (' + NIV_CONTRASTE[meta].toLowerCase() + ').';
  /* Si pediste un estilo y hay suficientes looks, no se agregan otros fuera de tu contraste */
  return { pool: conEstilo && f.length >= 8 ? f : sinDejarFuera(f, pool, o => nota_(contraste(o, cat))), nota };
}
function elegirConPeso(lista, m) {
  const pesos = lista.map(o => peso(o, m));
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
  for (let j = 0; j < lista.length; j++) { r -= pesos[j]; if (r <= 0) return lista[j]; }
  return lista[lista.length - 1];
}
function cuentas() {
  if (memoCuenta) return memoCuenta;
  const hace = {}, abre = {}, uso = {};
  for (const o of enJuego(TODOS.personal.concat(TODOS.trabajo)).concat(EXTRA.personal, EXTRA.trabajo)) {
    const ids = [], falta = [];
    for (const k of CAMPOS) {
      const id = o[k]; if (!id || id === SIN_CAPA) continue;
      ids.push(id); uso[id] = (uso[id] || 0) + 1;
      if (!laTengo(k, id)) falta.push(id);
    }
    if (!falta.length) ids.forEach(id => { hace[id] = (hace[id] || 0) + 1; });
    else if (falta.length === 1) abre[falta[0]] = (abre[falta[0]] || 0) + 1;
  }
  return (memoCuenta = { hace, abre, uso });
}
function alternativas(m, o, k, fijas) {
  const nota = x => { const c = contraste(x, caraDe(m)); return (unSoloEstampado(x) ? 0 : 10) + (c ? c.dist : 0); };
  return FUENTE[k].filter(p => hay(k, p.id)).map(p => {
    const x = p.id === o[k] ? o : conPieza(o, k, p.id, fijas);
    return { p, x, n: nota(x), cambia: CAMPOS.filter(f => f !== k && !igual(x, o, f)) };
  }).sort((a, b) => !!a.p.fija - !!b.p.fija || a.n - b.n);
}
function looksConPrenda(p, limite) {
  const k = p.categoria;
  const lista = (k === 'trabajo' ? TRABAJO.concat(COMBINADOS) : PERSONAL.concat(COMBINADOS)).filter(o => o[k] === p.id);
  const vistos = new Set(), out = [];
  for (const o of lista) {
    const v = [o.superior, o.trabajo, o.pantalon, o.capa].join('|');
    if (vistos.has(v)) continue;
    vistos.add(v);
    out.push({ m: k === 'trabajo' ? 'trabajo' : 'normal', o });
    if (out.length >= (limite || 4)) break;
  }
  return out;
}

/* Evaluación de color y generación automática de combos */
function evaluarColor(hex) {
  const todas = (FUENTE.superior || []).filter(c => hexOk(c.hex));
  const conNivel = todas.filter(c => Number(c.nivel) > 0);
  const sup = conNivel.length ? conNivel : todas;
  const lista = sup.map(c => ({ c, d: dE(hex, c.hex), evitar: false }))
    .concat((D.evitar || []).filter(e => hexOk(e.hex)).map(c => ({ c, d: dE(hex, c.hex), evitar: true })))
    .sort((a, b) => a.d - b.d);
  const parecido = D.prendas.filter(p => PID[p.id] === p && p.tengo && hexOk(p.hex))
    .map(p => ({ p, d: dE(hex, p.hex) })).filter(x => x.d < 16).sort((a, b) => a.d - b.d);
  return { lista, parecido };
}
function sugerirCombinacionesColor(hex) {
  const cands = D.prendas.filter(p => !p.fija && hexOk(p.hex) && dE(hex, p.hex) > 18);
  const vistos = new Set(), out = [];
  const L0 = luz(hex);
  const orden = cands.slice().sort((a, b) => {
    const ga = grupoColor(a, a.categoria) === 'color' ? 1 : 0;
    const gb = grupoColor(b, b.categoria) === 'color' ? 1 : 0;
    const da = Math.abs(Math.abs(luz(a.hex) - L0) - 38);
    const db = Math.abs(Math.abs(luz(b.hex) - L0) - 38);
    return (ga - gb) || (da - db);
  });
  for (const p of orden) {
    if (out.some(x => dE(x.hex, p.hex) < 16)) continue;
    const nom = p.familia || corto(p.nombre);
    if (vistos.has(nom.toLowerCase())) continue;
    vistos.add(nom.toLowerCase());
    out.push({ nombre: nom, hex: p.hex, prenda: p });
    if (out.length >= 3) break;
  }
  return out;
}
function validarPaleta(hex, cat, est, hex2) {
  if (!hexOk(hex)) return { ok: false, motivo: 'Elige o lee un color primero.', ref: null };
  const cara = ['superior', 'capa', 'trabajo'].indexOf(cat) >= 0;
  const deCat = (FUENTE[cat] || []).filter(p => !p.fija && hexOk(p.hex)).map(p => ({ p, d: dE(hex, p.hex) })).sort((a, b) => a.d - b.d);
  const ref = deCat[0] ? deCat[0].p : null;
  const estN = estKey(est);
  const buscarDup = () => (FUENTE[cat] || []).filter(p => !p.fija && hexOk(p.hex) && estKey(p.estampado) === estN)
    .map(p => ({ p, d: dE(hex, p.hex) }))
    .filter(x => x.d < 9 && (!estN || !hexOk(hex2) || !hexOk(x.p.hex2) || dE(hex2, x.p.hex2) < 14))
    .sort((a, b) => a.d - b.d)[0];
  const { lista } = evaluarColor(hex);
  const mejorVal = lista.find(x => !x.evitar);
  const ev = (D.evitar || []).filter(e => hexOk(e.hex)).map(e => ({ e, d: dE(hex, e.hex) })).sort((a, b) => a.d - b.d)[0];
  if (cara) {
    if (ev && ev.d < 15 && (!mejorVal || ev.d <= mejorVal.d)) {
      return { ok: false, ref, familia: ref ? ref.familia : '', nivel: '', motivo: `Se parece a «${ev.e.nombre}», un tono a evitar cerca del rostro.` };
    }
    const dPal = mejorVal ? mejorVal.d : 99;
    if (dPal > 24) {
      return { ok: false, ref, familia: ref ? ref.familia : '', nivel: '', motivo: 'Este color queda lejos de tu paleta.' };
    }
    const niv = mejorVal ? (Number(mejorVal.c.nivel) || 4) : 4;
    const fam = (ref && ref.familia) || (mejorVal && mejorVal.c.familia) || '';
    const dup = buscarDup();
    if (dup) return { ok: true, dup: dup.p, ref, familia: fam, nivel: niv, motivo: `Ya tienes un tono muy parecido («${dup.p.nombre}»).` };
    return { ok: true, ref, familia: fam, nivel: niv, motivo: `En tu paleta (${pref.estacion || 'tu estación'}).` };
  }
  const dCat = deCat[0] ? deCat[0].d : 99;
  if (dCat <= 26) {
    const dup = buscarDup();
    if (dup) return { ok: true, dup: dup.p, ref, familia: ref ? ref.familia : '', nivel: '', motivo: `Ya tienes un tono muy parecido («${dup.p.nombre}»).` };
    return { ok: true, ref, familia: ref ? ref.familia : '', nivel: '', motivo: `Armoniza con tu guardarropa.` };
  }
  return { ok: false, ref, familia: ref ? ref.familia : '', nivel: '', motivo: 'Queda fuera de los neutros habituales de tu paleta.' };
}
function generarCombosPara(prenda, ref) {
  const combinaciones = [], reglas = [];
  if (!ref) return { combinaciones, reglas };
  const k = prenda.categoria, estNueva = !!estKey(prenda.estampado);
  const tieneEst = (cat, id) => !!(id && id !== SIN_CAPA && IDX[cat] && IDX[cat][id] && estKey(IDX[cat][id].estampado));
  const vistoC = new Set();
  if (['superior', 'pantalon', 'capa', 'zapatos'].indexOf(k) >= 0) {
    D.combinaciones.forEach(c => {
      if (c.activa === false || c.activa === 'FALSE') return;
      let match = false;
      const n = Object.assign({}, c, { activa: true });
      if (k === 'superior' && c.superior === ref.id) { n.superior = prenda.id; match = true; }
      else if (k === 'pantalon' && c.pantalon === ref.id) { n.pantalon = prenda.id; match = true; }
      else if (k === 'capa' && c.capa === ref.id) { n.capa = prenda.id; match = true; }
      else if (k === 'zapatos' && (c.zapato_1 === ref.id || c.zapato_2 === ref.id)) {
        if (c.zapato_1 === ref.id) n.zapato_1 = prenda.id;
        if (c.zapato_2 === ref.id) n.zapato_2 = prenda.id;
        match = true;
      }
      if (!match) return;
      if (estNueva) {
        const otras = [['superior', n.superior], ['pantalon', n.pantalon], ['capa', n.capa], ['zapatos', n.zapato_1], ['zapatos', n.zapato_2]]
          .filter(([ck, id]) => id && id !== prenda.id && tieneEst(ck, id));
        if (otras.length) return;
      }
      const key = [n.superior, n.pantalon, n.zapato_1, n.zapato_2, n.capa].join('|');
      if (!vistoC.has(key)) { vistoC.add(key); combinaciones.push(n); }
    });
  }
  const vistoR = new Set();
  if (['zapatos', 'cinturon', 'accesorios', 'pantalon', 'capa'].indexOf(k) >= 0) {
    D.reglas.forEach(r => {
      let n = null;
      if (k === 'zapatos' && (r.tipo === 'cinturon_por_zapato' || r.tipo === 'calcetines_invisibles') && r.si === ref.id) n = Object.assign({}, r, { si: prenda.id });
      else if (k === 'cinturon' && r.tipo === 'cinturon_por_zapato' && r.entonces === ref.id) n = Object.assign({}, r, { entonces: prenda.id });
      else if (k === 'cinturon' && r.tipo === 'accesorios_por_cinturon' && r.si === ref.id) n = Object.assign({}, r, { si: prenda.id });
      else if (k === 'accesorios' && r.tipo === 'accesorios_por_cinturon' && r.entonces === ref.id) n = Object.assign({}, r, { entonces: prenda.id });
      else if (((k === 'pantalon' && r.tipo === 'uniforme_pantalon') || (k === 'capa' && r.tipo === 'uniforme_capa')) && r.entonces === ref.id) n = Object.assign({}, r, { entonces: prenda.id });
      if (!n) return;
      const key = [n.tipo, n.si, n.entonces].join('|');
      if (!vistoR.has(key)) { vistoR.add(key); reglas.push(n); }
    });
  }
  return { combinaciones, reglas };
}

/* Lector de color en foto */
function analizarZonaFoto(cv, x, y) {
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const toHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
  const sx = Math.max(0, x - 4), sy = Math.max(0, y - 4), sw = Math.min(9, cv.width - sx), sh = Math.min(9, cv.height - sy);
  const p0 = ctx.getImageData(sx, sy, sw, sh).data;
  let t0 = [0, 0, 0], n0 = 0;
  for (let i = 0; i < p0.length; i += 4) { if (p0[i + 3] === 0) continue; t0[0] += p0[i]; t0[1] += p0[i + 1]; t0[2] += p0[i + 2]; n0++; }
  if (!n0) return null;
  const hexTap = toHex([t0[0] / n0, t0[1] / n0, t0[2] / n0]);
  const r = Math.min(38, Math.floor(Math.min(cv.width, cv.height) / 4));
  const rx = Math.max(0, x - r), ry = Math.max(0, y - r), rw = Math.min(r * 2, cv.width - rx), rh = Math.min(r * 2, cv.height - ry);
  const px = ctx.getImageData(rx, ry, rw, rh).data, pts = [];
  for (let py = 0; py < rh; py += 3) {
    for (let px2 = 0; px2 < rw; px2 += 3) {
      const idx = (py * rw + px2) * 4;
      if (px[idx + 3] < 200) continue;
      pts.push([px[idx], px[idx + 1], px[idx + 2]]);
    }
  }
  if (pts.length < 20) return { hex: hexTap, hex2: '', esEstampado: false };
  let minP = pts[0], maxP = pts[0], minL = 1e9, maxL = -1;
  for (const p of pts) { const l = p[0] * .299 + p[1] * .587 + p[2] * .114; if (l < minL) { minL = l; minP = p; } if (l > maxL) { maxL = l; maxP = p; } }
  let c1 = minP.slice(), c2 = maxP.slice(), cnt1 = 0, cnt2 = 0;
  for (let it = 0; it < 6; it++) {
    const s1 = [0, 0, 0], s2 = [0, 0, 0]; cnt1 = 0; cnt2 = 0;
    for (const p of pts) {
      const d1 = (p[0] - c1[0]) ** 2 + (p[1] - c1[1]) ** 2 + (p[2] - c1[2]) ** 2;
      const d2 = (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2;
      if (d1 <= d2) { s1[0] += p[0]; s1[1] += p[1]; s1[2] += p[2]; cnt1++; }
      else { s2[0] += p[0]; s2[1] += p[1]; s2[2] += p[2]; cnt2++; }
    }
    if (cnt1) c1 = [s1[0] / cnt1, s1[1] / cnt1, s1[2] / cnt1];
    if (cnt2) c2 = [s2[0] / cnt2, s2[1] / cnt2, s2[2] / cnt2];
  }
  const mayor = cnt1 >= cnt2 ? { c: c1, n: cnt1 } : { c: c2, n: cnt2 };
  const menor = cnt1 >= cnt2 ? { c: c2, n: cnt2 } : { c: c1, n: cnt1 };
  const hexA = toHex(mayor.c), hexB = toHex(menor.c), shareB = menor.n / pts.length;
  const dist = dE(hexA, hexB);
  if (shareB >= .08 && dist >= 18) return { hex: hexA, hex2: hexB, esEstampado: true, dist };
  return { hex: hexTap, hex2: '', esEstampado: false, dist };
}

/* ============================================================
   ILUSTRADOR VECTORIAL MASCULINO (FLAT-LAY TAILORED)
   Siluetas masculinas refinadas con cortes (slim, recto, holgado,
   manga larga) y accesorios masculinos (lentes + reloj).
   ============================================================ */
const SILUETA = {
  /* Playera / Polo / Camisa manga corta — corte recto masculino */
  top: [160, 126,
    'M56 5C63 18 97 18 104 5L127 13C139 18 145 27 148 39L157 70L134 78L125 54L125 122Q125 125 121 125H39Q35 125 35 122L35 54L26 78L3 70L12 39C15 27 21 18 33 13Z',
    'M35 54L38 39M125 54L122 39'],
  /* Playera / Polo corte slim masculino (hombros firmes, torso ligeramente entallado) */
  top_slim: [160, 126,
    'M57 5C64 17 96 17 103 5L125 13C136 18 142 26 144 37L151 64L131 71L123 51L119 122Q119 125 115 125H45Q41 125 41 122L37 51L29 71L9 64L16 37C18 26 24 18 35 13Z',
    'M37 51L40 38M123 51L120 38'],
  /* Playera corte holgado / boxy masculino */
  top_holgado: [160, 126,
    'M55 5C62 18 98 18 105 5L131 14C143 19 149 29 152 41L159 77L134 84L128 58L130 122Q130 125 125 125H35Q30 125 30 122L32 58L26 84L1 77L8 41C11 29 17 19 29 14Z',
    'M32 58L35 42M128 58L125 42'],
  /* Manga larga masculina (camisa, suéter, sudadera, henley) */
  larga: [160, 126,
    'M56 5C63 18 97 18 104 5L127 13C139 18 144 27 146 39L154 107Q154 110 151 111L141 113Q138 113 137 110L125 58L125 122Q125 125 121 125H39Q35 125 35 122L35 58L23 110Q22 113 19 113L9 111Q6 110 6 107L14 39C16 27 21 18 33 13Z',
    'M35 58L38 41M125 58L122 41M8 101L23 105M152 101L137 105'],
  larga_slim: [160, 126,
    'M57 5C64 17 96 17 103 5L125 13C136 18 141 27 143 39L149 107Q149 110 146 111L138 113Q135 113 134 110L123 56L119 122Q119 125 115 125H45Q41 125 41 122L37 56L26 110Q25 113 22 113L14 111Q11 110 11 107L17 39C19 27 24 18 35 13Z',
    'M37 56L40 40M123 56L120 40M12 101L26 105M148 101L134 105'],
  larga_holgado: [160, 126,
    'M55 5C62 18 98 18 105 5L131 14C143 19 149 29 151 42L159 108Q159 111 156 112L143 115Q140 115 139 112L128 62L131 122Q131 125 126 125H34Q29 125 29 122L32 62L21 112Q20 115 17 115L4 112Q1 111 1 108L9 42C11 29 17 19 29 14Z',
    'M32 62L35 43M128 62L125 43M2 101L23 106M158 101L137 106'],
  /* Capa abierta masculina (chamarra, sobrecamisa, saco, cárdigan) */
  capa: [168, 134,
    'M58 3L35 10C22 15 15 26 13 40L2 74L2 113L25 117L38 63L36 130Q36 133 40 133H65Q68 133 68 129L69 61C68 39 63 20 58 3ZM110 3L133 10C146 15 153 26 155 40L166 74L166 113L143 117L130 63L132 130Q132 133 128 133H103Q100 133 100 129L99 61C100 39 105 20 110 3Z',
    'M37 66L39 46M131 66L129 46M44 96H59M109 96H124M3 107L26 111M165 107L142 111'],
  capa_slim: [168, 134,
    'M60 3L39 10C27 15 20 26 18 40L9 74L9 113L28 117L42 60L44 95L41 130Q41 133 45 133H66Q69 133 69 129L70 61C69 39 65 20 60 3ZM108 3L129 10C141 15 148 26 150 40L159 74L159 113L140 117L126 60L124 95L127 130Q127 133 123 133H102Q99 133 99 129L98 61C99 39 103 20 108 3Z',
    'M41 64L44 46M127 64L124 46M10 107L29 111M158 107L139 111'],
  capa_holgado: [168, 134,
    'M56 3L31 10C17 15 10 27 8 41L0 74L0 116L27 121L33 68L29 130Q29 133 33 133H66Q69 133 69 129L69 61C67 39 62 20 56 3ZM112 3L137 10C151 15 158 27 160 41L168 74L168 116L141 121L135 68L139 130Q139 133 135 133H102Q99 133 99 129L99 61C101 39 106 20 112 3Z',
    'M32 70L35 47M136 70L133 47M1 109L28 114M167 109L140 114'],
  /* Hombro marcado y recto */
  capa_estructurado: [168, 134,
    'M58 3L22 8Q13 9 12 20L10 44L3 76L3 113L25 117L38 63L36 130Q36 133 40 133H65Q68 133 68 129L69 61C68 39 63 20 58 3ZM110 3L146 8Q155 9 156 20L158 44L165 76L165 113L143 117L130 63L132 130Q132 133 128 133H103Q100 133 100 129L99 61C100 39 105 20 110 3Z',
    'M37 66L34 30L23 9M131 66L134 30L145 9M4 107L26 111M164 107L142 111'],
  /* Pantalón recto masculino (chino / jeans / vestir) */
  pant: [160, 152,
    'M39 2H121L125 40L128 150H91L82 52Q80 46 78 52L69 150H32L35 40Z',
    'M38 13H122M80 13V45M45 13Q44 26 36 31M115 13Q116 26 124 31'],
  /* Pantalón slim masculino */
  pant_slim: [160, 152,
    'M41 2H119L122 40L121 150H91L82 52Q80 46 78 52L69 150H39L38 40Z',
    'M40 13H120M80 13V45M46 13Q45 25 39 30M114 13Q115 25 121 30'],
  /* Pantalón holgado / relaxed masculino */
  pant_holgado: [160, 152,
    'M36 2H124L130 42L134 150H92L82 54Q80 48 78 54L68 150H26L30 42Z',
    'M35 13H125M80 13V46M43 13Q42 26 33 32M117 13Q118 26 127 32'],
  /* Pantalón tobillero: slim y más corto */
  pant_tobillero: [160, 152,
    'M41 2H119L122 40L120 130H92L82 52Q80 46 78 52L68 130H40L38 40Z',
    'M40 13H120M80 13V45M46 13Q45 25 39 30M114 13Q115 25 121 30'],
  /* Calzado masculino (par visto de frente/perfil limpio) */
  zapatos: [160, 38,
    'M47 4H67Q71 4 71 9V29Q71 34 65 34H23Q13 34 15 26Q17 18 33 15Q43 12 47 4ZM113 4H93Q89 4 89 9V29Q89 34 95 34H137Q147 34 145 26Q143 18 127 15Q117 12 113 4Z',
    'M15 29H71M89 29H145'],
  /* Botín / bota Chelsea masculina (caña más alta) */
  bota: [160, 44,
    'M45 2H69Q72 2 72 7V35Q72 40 66 40H23Q13 40 15 32Q17 24 33 21Q42 18 45 2ZM115 2H91Q88 2 88 7V35Q88 40 94 40H137Q147 40 145 32Q143 24 127 21Q118 18 115 2Z',
    'M15 35H72M88 35H145M53 6V21M62 6V21M107 6V21M98 6V21'],
  /* Cinturón */
  cinto: [90, 11, 'M1 1H89V10H1Z', '']
};

const SOMBRA = {
  top: 'M125 54L125 122Q125 125 121 125H107C114 103 117 77 115 46L122 39ZM157 70L134 78L131 69L154 61Z',
  top_slim: 'M123 51L119 122Q119 125 115 125H104C110 103 113 77 112 46L120 38Z',
  top_holgado: 'M128 58L130 122Q130 125 125 125H110C117 103 119 77 118 48L125 42Z',
  larga_slim: 'M123 56L119 122Q119 125 115 125H104C110 103 113 77 112 46L120 40ZM143 39L149 107Q149 110 146 111L142 112C143 91 140 62 134 40Z',
  larga_holgado: 'M128 62L131 122Q131 125 126 125H110C117 103 119 77 118 48L125 43ZM151 42L159 108Q159 111 156 112L149 113C150 92 147 64 140 42Z',
  capa_slim: 'M126 60L124 95L127 130Q127 133 123 133H113C117 110 117 83 115 53L125 45Z',
  capa_holgado: 'M135 68L139 130Q139 133 135 133H121C126 110 125 83 121 57L133 47Z',
  capa_estructurado: 'M130 63L132 130Q132 133 128 133H117C121 110 121 83 118 55L129 46Z',
  pant_tobillero: 'M119 2L122 40L120 130H109C111 100 110 52 105 2Z',
  larga: 'M125 58L125 122Q125 125 121 125H107C114 103 117 77 115 46L122 41ZM146 39L154 107Q154 110 151 111L146 112C147 91 143 62 136 40Z',
  capa: 'M130 63L132 130Q132 133 128 133H117C121 110 121 83 118 55L129 46Z',
  pant: 'M121 2L125 40L128 150H113C115 108 113 52 107 2ZM78 52L69 150H61C68 116 71 82 72 48Z',
  pant_slim: 'M119 2L122 40L121 150H109C111 108 110 52 105 2Z',
  pant_holgado: 'M124 2L130 42L134 150H117C119 108 116 52 110 2Z'
};

const espejar = (d, w) => d + d.replace(/([MLHVQC ])(-?[\d.]+) (-?[\d.]+)/g, (_, c, x, y) => `${c}${+(w - x).toFixed(1)} ${y}`);
const BOTONES = (x, ys) => ys.map(y => `<circle class="boton" cx="${x}" cy="${y}" r="1.8"/>`).join('');
const DET = d => `<path class="det" d="${d}"/>`;

function corteDe(n, p) {
  const t = sinAcentos((p && p.nombre) + ' ' + corteGuardado(p));
  const es = re => re.test(t);
  if (n === 'top') {
    const corta = es(/manga corta/);
    const larga = es(/manga larga/);
    const slim = es(/\bslim\b|ajustad|entallad/);
    const holg = es(/holgad|oversiz|relaxed|boxy/);
    const baseTop = slim ? 'top_slim' : holg ? 'top_holgado' : 'top';
    const mangaL = slim ? 'larga_slim' : holg ? 'larga_holgado' : 'larga';
    const cuello = espejar('M56 5L62 24L80 15', 160);
    if (es(/\bcamisas?\b|guayabera|oxford/)) {
      return { n: corta ? baseTop : mangaL, orient: 'v', x: DET(cuello + 'M80 15V125M95 40H113V57H95Z') + BOTONES(84, [31, 51, 71, 91, 111]) };
    }
    if (es(/\bpolos?\b/)) {
      return { n: larga ? mangaL : baseTop, x: DET(cuello + 'M76 17V44H84V17') + BOTONES(80, [26, 36]) };
    }
    if (es(/sueter|sweater|sudadera|jersey|pullover|cuello alto|tortuga/)) {
      const [i, d] = slim ? [41, 119] : holg ? [30, 130] : [35, 125];
      return { n: corta ? baseTop : mangaL, x: DET(`M52 7C60 25 100 25 108 7M${i} 115H${d}M50 116V124M65 116V124M80 116V124M95 116V124M110 116V124`) };
    }
    if (es(/henley/)) {
      return { n: corta ? baseTop : mangaL, x: DET('M52 7C60 24 100 24 108 7M76 19V47H84V19') + BOTONES(80, [27, 38]) };
    }
    return { n: larga ? mangaL : baseTop, x: DET('M52 7C60 23 100 23 108 7') };
  }
  if (n === 'capa') {
    n = es(/\bslim\b|ajustad|entallad/) ? 'capa_slim' : es(/holgad|oversiz|relaxed|boxy/) ? 'capa_holgado' : es(/\bestructurad/) ? 'capa_estructurado' : 'capa';
    if (es(/saco|blazer|americana/)) return { n, x: DET(espejar('M58 3L46 25L56 32L51 38L69 61', 168)) + BOTONES(63, [82, 98]) };
    if (es(/cardigan/)) return { n, x: DET('M62 63L61 133M36 123H68M100 123H132') + BOTONES(64, [75, 93, 111]) };
    if (es(/sobrecamisa|camisa/)) return { n, x: DET(espejar('M58 3L49 21L64 32', 168) + 'M43 49H59V66H43ZM109 49H125V66H109ZM43 55H59M109 55H125') + BOTONES(64, [74, 92, 110]) };
    return { n, x: DET(espejar('M58 3L49 18L63 28', 168) + 'M42 84H60V108H42ZM108 84H126V108H108Z') };
  }
  if (n === 'pant') {
    const slim = es(/\bslim\b|ajustad|skinny/);
    const holg = es(/holgad|relaxed|ancho|wide/);
    const corto = es(/tobiller/);
    const baseP = corto ? 'pant_tobillero' : slim ? 'pant_slim' : holg ? 'pant_holgado' : 'pant';
    if (es(/jean|mezclilla|denim/)) return { n: baseP, x: '<path class="hilo" d="M44 16Q44 28 36 33M116 16Q116 28 124 33M85 14V38Q84 44 80 45' + (corto ? 'M40 125H69M91 125H120' : slim ? 'M39 145H69M91 145H121' : 'M33 145H69M91 145H127') + '"/>' };
    if (es(/vestir|formal|pinza/)) return { n: baseP, x: DET(corto ? 'M55 18L53 128M105 18L107 128' : 'M55 18L51 148M105 18L109 148') };
    if (es(/cargo/)) return { n: baseP, x: DET('M34 72H50V94H33ZM126 72H110V94H127Z') };
    return { n: baseP, x: DET(corto ? 'M40 125H69M91 125H120' : slim ? 'M39 144H69M91 144H121' : 'M33 144H69M91 144H127') };
  }
  if (n === 'zapatos') {
    if (es(/bota|botin|chelsea|chukka/)) {
      const suelaB = '<path class="suela" d="M15 34.5Q14 40 23 40H66Q72 40 72 35V34.5ZM145 34.5Q146 40 137 40H94Q88 40 88 35V34.5Z"/>';
      return { n: 'bota', x: suelaB };
    }
    const suela = c => `<path class="suela ${c}" d="M15 28.5Q14 34 23 34H65Q71 34 71 29V28.5ZM145 28.5Q146 34 137 34H95Q89 34 89 29V28.5Z"/>`;
    if (es(/tenis|sneaker|converse|vans|deportiv/)) return { n: 'zapatos', x: suela('blanca') + DET(espejar('M43 10L50 14M39 13L46 18M34 15L41 21', 160)) };
    if (es(/mocasin|loafer|nautico/)) return { n: 'zapatos', x: suela('') + DET(espejar('M30 17Q42 26 56 11', 160)) + `<path style="stroke:#E0A83E;stroke-width:2.6" d="${espejar('M35 17.5Q43 21.5 52 14', 160)}"/>` };
    return { n: 'zapatos', x: suela('') + DET(espejar('M41 12L48 17', 160)) };
  }
  return { n, x: '' };
}

const DE_CAT = { superior: 'top', trabajo: 'top', capa: 'capa', pantalon: 'pant', zapatos: 'zapatos' };

(function inyectarMascaras() {
  const st = document.createElement('style');
  st.textContent = Object.entries(SILUETA).map(([n, [w, h, d]]) =>
    `.dib.d-${n}{width:calc(var(--u)*${w});height:calc(var(--u)*${h});--m:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path d='${d}'/></svg>`)}")}`
  ).join('\n');
  document.head.appendChild(st);
})();

const PLANTILLA_DIM = {
  top: [160, 126],
  capa: [168, 134],
  pant: [160, 152],
  zapatos: [160, 46],
  botin: [160, 54],
  cinto: [90, 14],
  lentes: [44, 18],
  reloj: [24, 44]
};

function plantillaDe(tipo, p) {
  const t = sinAcentos(((p && p.nombre) || '') + ' ' + corteGuardado(p));
  const es = re => re.test(t);
  const slim = es(/\bslim\b|ajustad|entallad|skinny/);
  const holg = es(/holgad|oversiz|relaxed|boxy|ancho|wide/);
  const cortoP = es(/tobiller/);
  const fitCls = [slim ? 'fit-slim' : holg ? 'fit-holg' : '', cortoP && tipo === 'pant' ? 'fit-corto' : ''].filter(Boolean).join(' ');

  if (tipo === 'top') {
    const corta = es(/manga corta/);
    const larga = es(/manga larga/);
    if (es(/\bcamisas?\b|guayabera|oxford/)) return { tpl: corta ? 'camisa_corta' : 'camisa', w: 160, h: 126, orient: 'v', fitCls, det: '' };
    if (es(/\bpolos?\b/)) return { tpl: larga ? 'manga_larga' : 'polo', w: 160, h: 126, orient: 'h', fitCls, det: '' };
    if (es(/sueter|sweater|sudadera|jersey|pullover|cuello alto|tortuga/)) return { tpl: 'sueter', w: 160, h: 126, orient: 'h', fitCls, det: '' };
    if (es(/henley/) || larga) return { tpl: 'manga_larga', w: 160, h: 126, orient: 'h', fitCls, det: '' };
    return { tpl: 'playera', w: 160, h: 126, orient: 'h', fitCls, det: '' };
  }
  if (tipo === 'capa') {
    if (es(/saco|blazer|americana/)) return { tpl: 'saco', w: 168, h: 134, orient: 'h', fitCls, det: '' };
    if (es(/cardigan/)) return { tpl: 'cardigan', w: 168, h: 134, orient: 'h', fitCls, det: '' };
    return { tpl: 'chamarra', w: 168, h: 134, orient: 'h', fitCls, det: '' };
  }
  if (tipo === 'pant') {
    if (es(/jean|mezclilla|denim/)) return { tpl: 'jeans', w: 160, h: 152, orient: 'h', fitCls, det: '' };
    if (es(/cargo/)) return { tpl: 'cargo', w: 160, h: 152, orient: 'h', fitCls, det: '' };
    return { tpl: 'chino', w: 160, h: 152, orient: 'h', fitCls, det: '' };
  }
  if (tipo === 'zapatos') {
    if (es(/bota|botin|chelsea|chukka/)) return { tpl: 'botin', w: 160, h: 54, orient: 'h', fitCls: '', det: '' };
    if (es(/tenis|sneaker|converse|vans|deportiv/)) return { tpl: 'tenis', w: 160, h: 46, orient: 'h', fitCls: '', det: 'prendas/tenis_suela.webp' };
    return { tpl: 'mocasin', w: 160, h: 46, orient: 'h', fitCls: '', det: '' };
  }
  return { tpl: 'cinturon', w: 90, h: 14, orient: 'h', fitCls: '', det: '' };
}

function dibTintReal(src, colorStyle, halfHtml, toneCls, extraHtml) {
  return `<i class="tela" style="${colorStyle};--img:url('${src}')">${halfHtml || ''}</i>` +
    `<img class="luz-som" src="${src}" alt="" draggable="false">` +
    `<img class="luz-bri" src="${src}" alt="" draggable="false">` +
    (extraHtml || '');
}

function dib(tipo, p, clase, extra, meta) {
  const ok = p && hexOk(p.hex);
  const { n, x, orient } = corteDe(tipo, p);
  const [w, h, d, det] = SILUETA[n];
  const l = ok ? luz(p.hex) : 50;
  const tono = !ok ? 'hueca' : l > 78 ? 'clara' : l < 34 ? 'oscura' : '';

  if (estiloPrendas === 'real' && ok) {
    const pl = plantillaDe(tipo, p);
    const hitSvg = `<svg class="hit" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/></svg>`;
    const sizeStyle = `width:calc(var(--u)*${pl.w});height:calc(var(--u)*${pl.h})`;
    if (p.id && usaFotoReal(p.id) && !p._soloPlantilla) {
      return `<span class="dib real foto d-${n} ${clase || ''}" style="${sizeStyle}"><img class="foto-real" src="${window.FOTOS_LOCAL[p.id]}" alt="" draggable="false">${hitSvg}</span>`;
    }
    const src = `prendas/${pl.tpl}.webp`;
    let over = pl.det ? `<img class="det-img" src="${pl.det}" alt="" draggable="false">` : '';
    if (tipo === 'cinto') {
      const mHex = metalDe(meta && meta.acc);
      const ml = luz(mHex);
      const mTono = ml > 78 ? 'clara' : ml < 34 ? 'oscura' : '';
      over += `<span class="dib real hebilla-real ${mTono}" style="position:absolute;inset:0;pointer-events:none">${dibTintReal('prendas/cinturon_hebilla.webp', `background:${mHex}`, '', mTono)}</span>`;
    }
    return `<span class="dib real d-${n} ${pl.fitCls} ${clase || ''} ${tono}" style="${sizeStyle}">${dibTintReal(src, fill(p, pl.orient || orient), half(p), tono, over)}${hitSvg}</span>`;
  }

  return `<span class="dib d-${n} ${clase || ''} ${tono}">${ok ? `<i class="tela" style="${fill(p, orient)}">${half(p)}</i>` : ''}<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${SOMBRA[n] ? `<path class="som" d="${SOMBRA[n]}"/>` : ''}<path class="det" d="${det}"/>${x}<path d="${d}"/>${extra || ''}</svg></span>`;
}

const metalDe = a => a && hexOk(a.hex) ? a.hex : '#8F8A82';
const dibLentes = a => {
  const m = metalDe(a), r = a && hexOk(a.hex2) ? a.hex2 : '#3B2F27';
  if (estiloPrendas === 'real') {
    const rl = luz(r), rt = rl > 78 ? 'clara' : rl < 34 ? 'oscura' : '';
    return `<span class="acc-real dib real ${rt}" style="width:calc(var(--u)*44);height:calc(var(--u)*18)" aria-hidden="true">${dibTintReal('prendas/lentes.webp', `background:${r}`, '', rt, `<img class="det-img" src="prendas/lentes_cristal.webp" alt="" draggable="false">`)}</span>`;
  }
  return `<svg style="width:calc(var(--u)*44);height:calc(var(--u)*18)" viewBox="0 0 58 24" aria-hidden="true">
    <rect x="3" y="4" width="21" height="15" rx="6" fill="${r}" fill-opacity=".22" stroke="${r}" stroke-width="2.6"/>
    <rect x="34" y="4" width="21" height="15" rx="6" fill="${r}" fill-opacity=".22" stroke="${r}" stroke-width="2.6"/>
    <path d="M24 10q5-3.5 10 0M1 9h2M55 9h2" fill="none" stroke="${m}" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
};
const dibReloj = a => {
  const m = metalDe(a), correa = a && hexOk(a.hex2) ? a.hex2 : '#5B402D';
  if (estiloPrendas === 'real') {
    const cl = luz(correa), ct = cl > 78 ? 'clara' : cl < 34 ? 'oscura' : '';
    const ml = luz(m), mt = ml > 78 ? 'clara' : ml < 34 ? 'oscura' : '';
    return `<span class="acc-real reloj-real" style="width:calc(var(--u)*24);height:calc(var(--u)*44)" aria-hidden="true">` +
      `<span class="dib real ${ct}" style="position:absolute;inset:0">${dibTintReal('prendas/reloj_correa.webp', `background:${correa}`, '', ct)}</span>` +
      `<span class="dib real ${mt}" style="position:absolute;inset:0">${dibTintReal('prendas/reloj_caja.webp', `background:${m}`, '', mt)}</span>` +
      `<img class="det-img" src="prendas/reloj_esfera.webp" alt="" draggable="false">` +
      `</span>`;
  }
  return `<svg style="width:calc(var(--u)*24);height:calc(var(--u)*44)" viewBox="0 0 26 48" aria-hidden="true">
    <rect x="8.5" y="1" width="9" height="46" rx="3" fill="${correa}" stroke="var(--swline)" stroke-width="1"/>
    <circle cx="13" cy="24" r="10.5" fill="${m}" stroke="var(--swline)" stroke-width="1.2"/>
    <circle cx="13" cy="24" r="7.5" fill="#FBF9F5"/>
    <path d="M13 19.5V24l3 2" fill="none" stroke="#2A2622" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="23.2" y="22.2" width="2" height="3.6" rx=".8" fill="${m}"/>
  </svg>`;
};
const dibCinto = (b, a, clase) => dib('cinto', b, clase, `<rect x="38" y="0" width="14" height="11" rx="2.2" style="fill:${metalDe(a)};stroke:var(--swline)"/>`, { acc: a });

const dibujoDe = p => {
  if (!p || !hexOk(p.hex)) return `<span class="sw40" style="background:var(--stage)"></span>`;
  if (p.id && usaFotoReal(p.id) && !p._soloPlantilla && estiloPrendas === 'real' && (p.categoria === 'accesorios' || p.categoria === 'cinturon')) {
    const dim = p.categoria === 'cinturon' ? 'width:calc(var(--u)*90);height:calc(var(--u)*24)' : 'width:calc(var(--u)*74);height:calc(var(--u)*48)';
    return `<span class="dib real foto" style="${dim}"><img class="foto-real" src="${window.FOTOS_LOCAL[p.id]}" alt="" draggable="false"></span>`;
  }
  if (DE_CAT[p.categoria]) return dib(DE_CAT[p.categoria], p);
  if (p.categoria === 'cinturon') return dibCinto(p, { hex: '#B9A27A' });
  if (p.categoria === 'accesorios') return `<span style="display:inline-flex;align-items:center;gap:6px">${dibLentes(p)}${dibReloj(p)}</span>`;
  return `<span class="sw40" style="${fill(p)}"></span>`;
};

/* opts: falta (campo ausente), sinAcc, toca ('hoy' = cada prenda se toca para cambiarla), kArriba ('superior' | 'trabajo') */
function figura(top, capa, belt, pant, shoes, acc, opts) {
  const o = opts || {}, arriba = o.kArriba || 'superior';
  const cls = k => o.falta === k ? 'ausente' : '';
  const capaReal = capa && hexOk(capa.hex);
  const pon = (k, p, html) => o.toca ? html.replace('<span class="dib', `<span role="button" tabindex="0" data-a="pieza" data-ctx="${o.toca}" data-k="${k}" aria-label="Cambiar ${esc(corto(p && p.nombre) || k)}" class="dib`) : html;
  return `<div class="fig ${o.toca ? 'toca' : ''}" ${o.toca ? '' : 'aria-hidden="true"'}>
    ${pon(arriba, top, dib('top', top, `f-top ${capaReal ? 'bajo-capa' : ''} ${cls(arriba)}`))}
    ${capaReal ? pon('capa', capa, dib('capa', capa, 'f-capa ' + cls('capa'))) : ''}
    ${pon('pantalon', pant, dib('pant', pant, 'f-pant ' + cls('pantalon')))}
    ${belt && hexOk(belt.hex) ? pon('cinturon', belt, dibCinto(belt, acc, 'f-belt ' + cls('cinturon'))) : ''}
    ${pon('zapatos', shoes, dib('zapatos', shoes, 'f-shoe ' + cls('zapatos')))}
    ${acc && !o.sinAcc ? `<${o.toca ? `button type="button" data-a="pieza" data-ctx="${o.toca}" data-k="accesorios" aria-label="Cambiar accesorios"` : 'span'} class="f-acc ${cls('accesorios')}">${dibLentes(acc)}${dibReloj(acc)}</${o.toca ? 'button' : 'span'}>` : ''}
  </div>`;
}

/* ============================================================
   DATOS DE EJEMPLO MASCULINOS (Otoño profundo — ?demo=1 o botón demo)
   ============================================================ */
function crearDemoMenswear() {
  return {
    ok: true,
    categorias: [
      { clave: 'superior', nombre: 'Parte superior', singular: 'prenda superior', plural: 'prendas superiores', usa_inventario: true },
      { clave: 'capa', nombre: 'Capas', singular: 'capa', plural: 'capas', usa_inventario: true },
      { clave: 'pantalon', nombre: 'Pantalones', singular: 'pantalón', plural: 'pantalones', usa_inventario: true },
      { clave: 'zapatos', nombre: 'Calzado', singular: 'par de calzado', plural: 'calzado', usa_inventario: true },
      { clave: 'cinturon', nombre: 'Cinturones', singular: 'cinturón', plural: 'cinturones', usa_inventario: true },
      { clave: 'accesorios', nombre: 'Accesorios', singular: 'accesorio', plural: 'accesorios', usa_inventario: true },
      { clave: 'trabajo', nombre: 'Trabajo', singular: 'playera de trabajo', plural: 'playeras de trabajo', usa_inventario: true }
    ],
    prendas: [
      /* Parte superior */
      { id: 'sup-playera-vino-rayas', categoria: 'superior', nombre: 'Playera de rayas vino', hex: '#781C32', hex2: '#F2EAD9', estampado: 'rayas', familia: 'Vino', nivel: 5, tengo: true, disponible: true, corte: 'Recto', nota: 'Algodón grueso, corte recto.' },
      { id: 'sup-playera-marfil', categoria: 'superior', nombre: 'Playera marfil', hex: '#EFE7D6', hex2: '', estampado: '', familia: 'Marfil', nivel: 4, tengo: true, disponible: true, corte: 'Recto', nota: 'Básica de algodón peinado.' },
      { id: 'sup-sueter-olivo', categoria: 'superior', nombre: 'Suéter olivo', hex: '#5C6F4C', hex2: '', estampado: '', familia: 'Verde', nivel: 5, tengo: true, disponible: true, corte: 'Recto', nota: 'Tejido fino cuello redondo.' },
      { id: 'sup-camisa-azul', categoria: 'superior', nombre: 'Camisa Oxford azul', hex: '#7EA2C6', hex2: '', estampado: '', familia: 'Azul', nivel: 4, tengo: true, disponible: true, corte: 'Slim', nota: 'Para oficina o fin de semana.' },
      { id: 'sup-polo-petroleo', categoria: 'superior', nombre: 'Polo azul petróleo', hex: '#1F5560', hex2: '', estampado: '', familia: 'Azul', nivel: 5, tengo: true, disponible: true, corte: 'Slim', nota: 'Color estrella cerca del rostro.' },
      { id: 'sup-henley-terracota', categoria: 'superior', nombre: 'Henley terracota', hex: '#9D4B32', hex2: '', estampado: '', familia: 'Café', nivel: 5, tengo: true, disponible: false, corte: 'Recto', nota: 'En lavado esta semana.' },
      { id: 'sup-camisa-cuadros', categoria: 'superior', nombre: 'Camisa de cuadros café', hex: '#634332', hex2: '#E8DEC9', estampado: 'cuadros', familia: 'Café', nivel: 4, tengo: false, disponible: true, corte: 'Holgado', nota: 'Franela ligera por comprar.' },

      /* Capas */
      { id: 'cap-chamarra-camel', categoria: 'capa', nombre: 'Chamarra camel', hex: '#B9874E', hex2: '', estampado: '', familia: 'Beige', nivel: 5, tengo: true, disponible: true, corte: 'Clásico', nota: 'Gamuza ligera.' },
      { id: 'cap-saco-marino', categoria: 'capa', nombre: 'Saco azul marino', hex: '#233349', hex2: '', estampado: '', familia: 'Azul', nivel: 5, tengo: true, disponible: true, corte: 'Entallado', nota: 'Blazer desestructurado.' },
      { id: 'cap-sobrecamisa-cafe', categoria: 'capa', nombre: 'Sobrecamisa café expreso', hex: '#4B3224', hex2: '', estampado: '', familia: 'Café', nivel: 4, tengo: true, disponible: true, corte: 'Holgado', nota: 'Sarga de algodón.' },
      { id: 'cap-cardigan-vino', categoria: 'capa', nombre: 'Cárdigan vino', hex: '#6A1F2E', hex2: '', estampado: '', familia: 'Vino', nivel: 5, tengo: true, disponible: true, corte: 'Clásico', nota: 'Punto medio.' },

      /* Pantalones */
      { id: 'pan-chino-beige', categoria: 'pantalon', nombre: 'Chino beige', hex: '#D6C4A3', hex2: '', estampado: '', familia: 'Beige', nivel: '', tengo: true, disponible: true, corte: 'Recto', nota: 'Versátil para diario y oficina.' },
      { id: 'pan-jeans-mezclilla', categoria: 'pantalon', nombre: 'Jeans mezclilla media', hex: '#5D7FA3', hex2: '', estampado: '', familia: 'Azul', nivel: '', tengo: true, disponible: true, corte: 'Recto', nota: 'Corte recto clásico.' },
      { id: 'pan-vestir-carbon', categoria: 'pantalon', nombre: 'Pantalón carbón', hex: '#333436', hex2: '', estampado: '', familia: 'Negro', nivel: '', tengo: true, disponible: true, corte: 'Slim', nota: 'Lana fría para juntas.' },
      { id: 'pan-chino-cafe', categoria: 'pantalon', nombre: 'Chino café tabaco', hex: '#6D4730', hex2: '', estampado: '', familia: 'Café', nivel: '', tengo: true, disponible: false, corte: 'Recto', nota: 'En lavandería.' },

      /* Calzado masculino */
      { id: 'zap-mocasin-cafe', categoria: 'zapatos', nombre: 'Mocasines café piel', hex: '#7B4E2D', hex2: '', estampado: '', familia: 'Café', nivel: '', tengo: true, disponible: true, nota: 'Piel engrasada.' },
      { id: 'zap-tenis-marfil', categoria: 'zapatos', nombre: 'Tenis crema minimalistas', hex: '#ECE6D8', hex2: '', estampado: '', familia: 'Marfil', nivel: '', tengo: true, disponible: true, nota: 'Piel blanca cálida.' },
      { id: 'zap-botin-negro', categoria: 'zapatos', nombre: 'Botines Chelsea negros', hex: '#282726', hex2: '', estampado: '', familia: 'Negro', nivel: '', tengo: true, disponible: true, nota: 'Ideales con carbón o mezclilla.' },

      /* Cinturones */
      { id: 'cin-cafe', categoria: 'cinturon', nombre: 'Cinturón piel café', hex: '#6C4226', hex2: '', estampado: '', familia: 'Café', nivel: '', tengo: true, disponible: true },
      { id: 'cin-negro', categoria: 'cinturon', nombre: 'Cinturón piel negro', hex: '#262524', hex2: '', estampado: '', familia: 'Negro', nivel: '', tengo: true, disponible: true },

      /* Accesorios masculinos */
      { id: 'acc-carey-oro', categoria: 'accesorios', nombre: 'Lentes carey y reloj dorado', hex: '#C7A252', hex2: '#5C3A21', estampado: '', familia: 'Café', nivel: '', tengo: true, disponible: true, metal: 'Dorado mate', armazon: 'Carey cálido' },
      { id: 'acc-negro-plata', categoria: 'accesorios', nombre: 'Lentes negros y reloj acero', hex: '#A5AAB0', hex2: '#2B2B2B', estampado: '', familia: 'Gris', nivel: '', tengo: true, disponible: true, metal: 'Acero cepillado', armazon: 'Negro mate' },

      /* Trabajo */
      { id: 'tra-polo-marino', categoria: 'trabajo', nombre: 'Polo uniforme marino', hex: '#1F3047', hex2: '', estampado: '', familia: 'Azul', nivel: 4, tengo: true, disponible: true, corte: 'Recto' },
      { id: 'tra-playera-gris', categoria: 'trabajo', nombre: 'Playera trabajo grafito', hex: '#4B4E52', hex2: '', estampado: '', familia: 'Gris', nivel: 3, tengo: true, disponible: true, corte: 'Recto' }
    ],
    combinaciones: [
      { superior: 'sup-playera-vino-rayas', pantalon: 'pan-chino-beige', zapato_1: 'zap-mocasin-cafe', zapato_2: 'zap-tenis-marfil', capa: 'cap-chamarra-camel', activa: true },
      { superior: 'sup-playera-vino-rayas', pantalon: 'pan-jeans-mezclilla', zapato_1: 'zap-tenis-marfil', zapato_2: 'zap-mocasin-cafe', capa: '', activa: true },
      { superior: 'sup-sueter-olivo', pantalon: 'pan-jeans-mezclilla', zapato_1: 'zap-tenis-marfil', zapato_2: 'zap-mocasin-cafe', capa: 'cap-sobrecamisa-cafe', activa: true },
      { superior: 'sup-playera-marfil', pantalon: 'pan-chino-beige', zapato_1: 'zap-mocasin-cafe', zapato_2: 'zap-tenis-marfil', capa: 'cap-saco-marino', activa: true },
      { superior: 'sup-playera-marfil', pantalon: 'pan-vestir-carbon', zapato_1: 'zap-botin-negro', zapato_2: 'zap-tenis-marfil', capa: 'cap-cardigan-vino', activa: true },
      { superior: 'sup-polo-petroleo', pantalon: 'pan-chino-beige', zapato_1: 'zap-mocasin-cafe', zapato_2: 'zap-tenis-marfil', capa: 'cap-chamarra-camel', activa: true },
      { superior: 'sup-camisa-azul', pantalon: 'pan-vestir-carbon', zapato_1: 'zap-botin-negro', zapato_2: 'zap-mocasin-cafe', capa: 'cap-saco-marino', activa: true },
      { superior: 'sup-camisa-azul', pantalon: 'pan-chino-beige', zapato_1: 'zap-mocasin-cafe', zapato_2: 'zap-tenis-marfil', capa: 'cap-cardigan-vino', activa: true },
      { superior: 'sup-playera-vino-rayas', pantalon: 'pan-chino-cafe', zapato_1: 'zap-mocasin-cafe', zapato_2: '', capa: '', activa: true }
    ],
    reglas: [
      { tipo: 'cinturon_por_zapato', si: 'zap-mocasin-cafe', entonces: 'cin-cafe' },
      { tipo: 'cinturon_por_zapato', si: 'zap-tenis-marfil', entonces: 'cin-cafe' },
      { tipo: 'cinturon_por_zapato', si: 'zap-botin-negro', entonces: 'cin-negro' },
      { tipo: 'accesorios_por_cinturon', si: 'cin-cafe', entonces: 'acc-carey-oro' },
      { tipo: 'accesorios_por_cinturon', si: 'cin-negro', entonces: 'acc-negro-plata' },
      { tipo: 'calcetines_invisibles', si: 'zap-tenis-marfil', entonces: 'si' },
      { tipo: 'calcetines_invisibles', si: 'zap-mocasin-cafe', entonces: 'si' },
      { tipo: 'uniforme_pantalon', si: 'tra-polo-marino', entonces: 'pan-chino-beige' },
      { tipo: 'uniforme_pantalon', si: 'tra-polo-marino', entonces: 'pan-jeans-mezclilla' },
      { tipo: 'uniforme_pantalon', si: 'tra-playera-gris', entonces: 'pan-vestir-carbon' },
      { tipo: 'uniforme_capa', si: 'tra-polo-marino', entonces: 'cap-chamarra-camel' },
      { tipo: 'uniforme_capa', si: 'tra-playera-gris', entonces: 'cap-saco-marino' }
    ],
    evitar: [
      { nombre: 'Rosa neón', hex: '#FF3FA4', motivo: 'Demasiado frío y saturado; apaga la calidez de tu piel.' },
      { nombre: 'Azul hielo', hex: '#B4DCFA', motivo: 'Subtono gélido que resta contraste natural cerca del rostro.' },
      { nombre: 'Lila frío', hex: '#C8A6E8', motivo: 'Choca con los matices cálidos de Otoño profundo.' },
      { nombre: 'Gris plata claro', hex: '#D2D6DC', motivo: 'Prefiere marfil cálido, arena o carbón en su lugar.' }
    ],
    perfil: [
      { clave: 'estacion', valor: 'Otoño profundo', grupo: 'Análisis', etiqueta: 'Estación', tipo: 'texto' },
      { clave: 'resumen', valor: 'Tonos cálidos, ricos y terrosos con contraste medio-alto.', grupo: 'Análisis', etiqueta: 'Resumen', tipo: 'texto' },
      { clave: 'contraste', valor: 'Medio-alto', grupo: 'Análisis', etiqueta: 'Contraste personal', tipo: 'lista', opciones: 'Bajo|Medio|Medio-alto|Alto' },
      { clave: 'subtono', valor: 'Cálido neutro', grupo: 'Análisis', etiqueta: 'Subtono', tipo: 'texto' },
      { clave: 'solo_inventario', valor: true, grupo: 'Preferencias', etiqueta: 'Solo mis prendas disponibles', tipo: 'si_no' },
      { clave: 'trabajo_con_cambio', valor: true, grupo: 'Preferencias', etiqueta: 'Trabajo con playera de cambio', tipo: 'si_no' },
      { clave: 'azar_capa', valor: 'Con capa', grupo: 'Preferencias', etiqueta: 'Capas por defecto', tipo: 'lista', opciones: 'Con capa|Sin capa' },
      { clave: 'azar_nivel', valor: true, grupo: 'Preferencias', etiqueta: 'Priorizar colores estrella', tipo: 'si_no' },
      { clave: 'azar_contraste', valor: true, grupo: 'Preferencias', etiqueta: 'Priorizar mi contraste', tipo: 'si_no' },
      { clave: 'azar_solo_mi_contraste', valor: true, grupo: 'Preferencias', etiqueta: 'Solo mi contraste en OOTD', tipo: 'si_no' },
      { clave: 'modo_inicial', valor: 'Normal', grupo: 'Preferencias', etiqueta: 'Modo al abrir', tipo: 'lista', opciones: 'Normal|Trabajo' },
      { clave: 'color_app', valor: '#8E1230', grupo: 'Preferencias', etiqueta: 'Color de acento', tipo: 'color' }
    ],
    favoritos: [
      { id: 'fav-1', fecha: hoy(), nombre: 'Vino y beige', modo: 'normal', nota: 'Para salir el sábado por café.', superior: 'sup-playera-vino-rayas', pantalon: 'pan-chino-beige', zapatos: 'zap-mocasin-cafe', cinturon: 'cin-cafe', capa: 'cap-cardigan-vino', accesorios: 'acc-carey-oro', usos: 3, ultimo_uso: hoy() },
      { id: 'fav-2', fecha: hoy(), nombre: 'Domingo relajado', modo: 'normal', nota: 'Cómodo y fresco.', superior: 'sup-sueter-olivo', pantalon: 'pan-jeans-mezclilla', zapatos: 'zap-tenis-marfil', cinturon: 'cin-cafe', capa: SIN_CAPA, accesorios: 'acc-carey-oro', usos: 2, ultimo_uso: '' },
      { id: 'fav-3', fecha: hoy(), nombre: 'Oficina relajada', modo: 'normal', nota: 'Junta con clientes.', superior: 'sup-playera-marfil', pantalon: 'pan-chino-beige', zapatos: 'zap-mocasin-cafe', cinturon: 'cin-cafe', capa: 'cap-saco-marino', accesorios: 'acc-carey-oro', usos: 4, ultimo_uso: '' },
      { id: 'fav-4', fecha: hoy(), nombre: 'Rayas y tabaco', modo: 'normal', nota: 'Cena casual de viernes.', superior: 'sup-playera-vino-rayas', pantalon: 'pan-chino-cafe', zapatos: 'zap-mocasin-cafe', cinturon: 'cin-cafe', capa: SIN_CAPA, accesorios: 'acc-carey-oro', usos: 1, ultimo_uso: '' }
    ]
  };
}

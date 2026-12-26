/**
 * Mi clóset · API de Google Apps Script
 *
 * Cómo instalar o actualizar en tu hoja de cálculo (PER_App_MiCloset):
 * 1. Abre la hoja → Extensiones → Apps Script.
 * 2. Borra el contenido de Código.gs y pega todo este archivo.
 * 3. Guarda (Ctrl+S / Cmd+S).
 * 4. Si ya tienes una implementación: Implementar → Gestionar implementaciones
 *    → editar (lápiz) → Versión: Nueva versión → Implementar.
 *    Si es la primera vez: Implementar → Nueva implementación → Aplicación web
 *    (Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario).
 */

const HOJAS = {
  categorias: 'Categorias',
  prendas: 'Prendas',
  combinaciones: 'Combinaciones',
  reglas: 'Reglas',
  evitar: 'Evitar',
  perfil: 'Perfil',
  favoritos: 'Favoritos'
};

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizarValor_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone() || 'UTC', 'yyyy-MM-dd');
  }
  return v;
}

function leerTabla_(ss, nombre) {
  const sh = ss.getSheetByName(nombre);
  if (!sh) return [];
  const datos = sh.getDataRange().getValues();
  if (datos.length < 2) return [];
  const cols = datos[0].map(c => String(c || '').trim());
  const out = [];
  for (let i = 1; i < datos.length; i++) {
    const fila = datos[i];
    if (fila.every(v => v === '' || v === null)) continue;
    const obj = {};
    for (let j = 0; j < cols.length; j++) {
      if (!cols[j]) continue;
      obj[cols[j]] = normalizarValor_(fila[j]);
    }
    out.push(obj);
  }
  return out;
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'load';
    if (action !== 'load') return json_({ ok: false, error: 'Acción GET no soportada: ' + action });
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    return json_({
      ok: true,
      categorias: leerTabla_(ss, HOJAS.categorias),
      prendas: leerTabla_(ss, HOJAS.prendas),
      combinaciones: leerTabla_(ss, HOJAS.combinaciones),
      reglas: leerTabla_(ss, HOJAS.reglas),
      evitar: leerTabla_(ss, HOJAS.evitar),
      perfil: leerTabla_(ss, HOJAS.perfil),
      favoritos: leerTabla_(ss, HOJAS.favoritos)
    });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const cuerpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (cuerpo.action === 'batch' && Array.isArray(cuerpo.ops)) {
      const resultados = cuerpo.ops.map(op => ejecutarOp_(ss, op));
      return json_({ ok: true, resultados: resultados });
    }
    return json_(ejecutarOp_(ss, cuerpo));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function ejecutarOp_(ss, op) {
  if (!op || !op.action) return { ok: false, error: 'Operación sin acción' };
  switch (op.action) {
    case 'prenda.add':
      return agregarPrenda_(ss, op);
    case 'prenda.update':
      return actualizarPorClave_(ss, HOJAS.prendas, 'id', op.id, op.cambios || {});
    case 'prenda.delete':
      return borrarPrenda_(ss, op.id);
    case 'categoria.update':
      return actualizarPorClave_(ss, HOJAS.categorias, 'clave', op.clave, op.cambios || {});
    case 'perfil.set':
      return guardarPerfil_(ss, op.clave, op.valor);
    case 'favorito.add':
      return agregarFavorito_(ss, op.favorito || {});
    case 'favorito.update':
      return actualizarPorClave_(ss, HOJAS.favoritos, 'id', op.id, op.cambios || {});
    case 'favorito.delete':
      return borrarPorClave_(ss, HOJAS.favoritos, 'id', op.id);
    default:
      return { ok: false, error: 'Acción no reconocida: ' + op.action };
  }
}

function borrarFilasSi_(sh, pred) {
  if (!sh) return;
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return;
  const { idx } = mapaColumnas_(sh);
  const datos = sh.getRange(2, 1, lastRow - 1, sh.getLastColumn()).getValues();
  for (let i = datos.length - 1; i >= 0; i--) {
    if (pred(datos[i], idx)) sh.deleteRow(i + 2);
  }
}

function borrarPrenda_(ss, id) {
  if (!id) return { ok: false, error: 'Falta id de la prenda' };
  const s = String(id);
  borrarPorClave_(ss, HOJAS.prendas, 'id', s);
  borrarFilasSi_(ss.getSheetByName(HOJAS.combinaciones), (f, idx) =>
    ['superior', 'pantalon', 'capa', 'zapato_1', 'zapato_2'].some(c => idx[c] != null && String(f[idx[c]]) === s));
  borrarFilasSi_(ss.getSheetByName(HOJAS.reglas), (f, idx) =>
    ['si', 'entonces'].some(c => idx[c] != null && String(f[idx[c]]) === s));
  return { ok: true };
}

function mapaColumnas_(sh) {
  const lastCol = sh.getLastColumn();
  if (!lastCol) return { cols: [], idx: {} };
  const cols = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(c => String(c || '').trim());
  const idx = {};
  cols.forEach((c, i) => { if (c) idx[c] = i; });
  return { cols: cols, idx: idx };
}

function escribirFilaLibre_(sh, colClaveIdx, fila) {
  const lastRow = sh.getLastRow();
  if (lastRow >= 2 && colClaveIdx != null) {
    const claves = sh.getRange(2, colClaveIdx + 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < claves.length; i++) {
      if (claves[i][0] === '' || claves[i][0] === null) {
        sh.getRange(i + 2, 1, 1, fila.length).setValues([fila]);
        return;
      }
    }
  }
  sh.appendRow(fila);
}

function agregarPrenda_(ss, op) {
  const p = op.prenda || {};
  if (!p.id || !p.categoria || !p.nombre) return { ok: false, error: 'Faltan datos de la prenda' };
  const shP = ss.getSheetByName(HOJAS.prendas);
  if (!shP) return { ok: false, error: 'No existe la hoja Prendas' };
  const { cols, idx } = mapaColumnas_(shP);
  if (idx.id != null && shP.getLastRow() >= 2) {
    const ids = shP.getRange(2, idx.id + 1, shP.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(p.id)) return { ok: true };
    }
  }
  const fila = cols.map(c => p[c] != null ? p[c] : '');
  escribirFilaLibre_(shP, idx.id, fila);

  if (Array.isArray(op.combinaciones) && op.combinaciones.length) {
    const shC = ss.getSheetByName(HOJAS.combinaciones);
    if (shC) {
      const mC = mapaColumnas_(shC);
      const filasC = op.combinaciones.map(c => mC.cols.map(col => c[col] != null ? c[col] : ''));
      if (filasC.length) {
        shC.getRange(shC.getLastRow() + 1, 1, filasC.length, mC.cols.length).setValues(filasC);
      }
    }
  }

  if (Array.isArray(op.reglas) && op.reglas.length) {
    const shR = ss.getSheetByName(HOJAS.reglas);
    if (shR) {
      const mR = mapaColumnas_(shR);
      const filasR = op.reglas.map(r => mR.cols.map(col => r[col] != null ? r[col] : ''));
      if (filasR.length) {
        shR.getRange(shR.getLastRow() + 1, 1, filasR.length, mR.cols.length).setValues(filasR);
      }
    }
  }

  return { ok: true };
}

function actualizarPorClave_(ss, nombreHoja, colClave, valorClave, cambios) {
  const sh = ss.getSheetByName(nombreHoja);
  if (!sh) return { ok: false, error: 'No existe la hoja ' + nombreHoja };
  const { idx } = mapaColumnas_(sh);
  const cKey = idx[colClave];
  if (cKey == null) return { ok: false, error: 'Falta columna ' + colClave + ' en ' + nombreHoja };
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return { ok: false, error: 'No se encontró ' + valorClave };
  const claves = sh.getRange(2, cKey + 1, lastRow - 1, 1).getValues();
  let fila = -1;
  for (let i = 0; i < claves.length; i++) {
    if (String(claves[i][0]) === String(valorClave)) { fila = i + 2; break; }
  }
  if (fila < 0) return { ok: false, error: 'No se encontró ' + valorClave + ' en ' + nombreHoja };
  Object.keys(cambios).forEach(k => {
    if (idx[k] != null) sh.getRange(fila, idx[k] + 1).setValue(cambios[k]);
  });
  return { ok: true };
}

function guardarPerfil_(ss, clave, valor) {
  const sh = ss.getSheetByName(HOJAS.perfil);
  if (!sh) return { ok: false, error: 'No existe la hoja Perfil' };
  const res = actualizarPorClave_(ss, HOJAS.perfil, 'clave', clave, { valor: valor });
  if (res.ok) return res;
  const { cols } = mapaColumnas_(sh);
  const nueva = cols.map(c => c === 'clave' ? clave : c === 'valor' ? valor : c === 'grupo' ? 'Preferencias' : c === 'etiqueta' ? clave : c === 'tipo' ? 'texto' : '');
  sh.appendRow(nueva);
  return { ok: true };
}

function agregarFavorito_(ss, fav) {
  const sh = ss.getSheetByName(HOJAS.favoritos);
  if (!sh) return { ok: false, error: 'No existe la hoja Favoritos' };
  const { cols, idx } = mapaColumnas_(sh);
  if (fav.id && idx.id != null && sh.getLastRow() >= 2) {
    const ids = sh.getRange(2, idx.id + 1, sh.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(fav.id)) return { ok: true };
    }
  }
  const fila = cols.map(c => fav[c] != null ? fav[c] : '');
  sh.appendRow(fila);
  return { ok: true };
}

function borrarPorClave_(ss, nombreHoja, colClave, valorClave) {
  const sh = ss.getSheetByName(nombreHoja);
  if (!sh) return { ok: false, error: 'No existe la hoja ' + nombreHoja };
  const { idx } = mapaColumnas_(sh);
  const cKey = idx[colClave];
  if (cKey == null) return { ok: false, error: 'Falta columna ' + colClave };
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return { ok: true };
  const claves = sh.getRange(2, cKey + 1, lastRow - 1, 1).getValues();
  for (let i = claves.length - 1; i >= 0; i--) {
    if (String(claves[i][0]) === String(valorClave)) {
      sh.deleteRow(i + 2);
      return { ok: true };
    }
  }
  return { ok: true };
}

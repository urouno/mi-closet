'use strict';
/* ============================================================
   MI CLÓSET — PANTALLAS OOTD, ARMAR, COMPARAR, FAVORITOS + REPARAR
   + GESTIÓN DE ESTADO, HOJAS MODALES, ACCIONES Y ARRANQUE
   ============================================================ */

/* Estado principal de la interfaz */
let tab = 'hoy';
let subVista = '';       // '', 'armar', 'comparar', 'fav-detalle', 'fav-reparar', 'inv-cat', 'inv-filtros', 'inv-prenda', 'inv-nueva', 'perf-paleta', 'perf-probar', 'perf-combos', 'perf-apariencia', 'perf-sync', 'perf-ajustes'
let modo = 'normal';     // 'normal' | 'trabajo'
let hoyDia = 'hoy';      // 'hoy' | 'manana'

let az = {
  modo: 'normal',
  playera: '',
  cambio: true,
  capa: 'Con capa',      // 'Con capa' | 'Sin capa' | 'Cualquiera'
  actual: null,
  recientes: [],
  total: 0,
  nota: '',
  listo: false,
  fijas: [],
  carrusel: [],
  idx: 0
};
let azVista = 'trabajo'; // 'trabajo' | 'cambio'

let arm = { o: null, fijas: [], destino: '' };
let armarVista = 'trabajo';

let cmp = { a: null, b: null, sel: 'a', modo: 'normal', fijas: [], desde: '', destino: '' };

let estiloHoy = '', estiloArmar = '';
(function cargarEstilos() {
  const g = ls.get(K.estilos) || {};
  estiloArmar = ESTILO[g.armar] ? g.armar : '';
  estiloHoy = ESTILO[g.hoy] ? g.hoy : '';
})();
const guardarEstilos = () => ls.set(K.estilos, { armar: estiloArmar, hoy: estiloHoy });

(function cargarRecientes() {
  const r = ls.get(K.recientes);
  if (Array.isArray(r)) az.recientes = r.filter(x => typeof x === 'string').slice(-12);
})();
const claveVisual = o => [o.trabajo, o.superior, o.pantalon, o.zapatos, o.capa].join('|');
function recordar(o) {
  if (!o) return;
  az.recientes = az.recientes.filter(x => x !== claveVisual(o));
  az.recientes.push(claveVisual(o));
  if (az.recientes.length > 12) az.recientes.shift();
  ls.set(K.recientes, az.recientes);
}

/* Estado de Favoritos */
let favBuscar = '';
let favBuscando = false;
let favFiltro = 'todos'; // 'todos' | 'listos' | 'reparar'
let favModo = '';        // '' | 'normal' | 'trabajo'
let favOrden = 'recientes'; // 'recientes' | 'usados'
let favActivoId = null;
let favRecienVariante = false;
let repEstado = { favId: null, k: null, selId: null, base: null, nombre: '' };

/* Estado de Inventario y Wizard */
let invBuscar = '';
let invCatAbierta = '';
let invPrendaId = null;
let invBannerGuardada = false;
let invFiltros = { cat: '', familia: '', estados: [], estampado: '' };
let invDesde = '';       // a dónde regresa la flecha de una prenda
let wiz = null;

/* Estado de Perfil */
let perfSel = null;
let probarHex = '#781C32';
let perfDesde = '';      // Apariencia y Sincronización regresan a Perfil o a Ajustes
let aparDraft = null;    // { tema, accent, antes } mientras pruebas la apariencia

/* Helpers de dominio */
const subir = () => window.scrollTo(0, 0);
/* Al abrir un detalle se recuerda dónde ibas; la flecha de regreso te deja en el mismo lugar */
const lugares = {};
const rieles = () => [...document.querySelectorAll('#pantalla .rack-scroll')];
const guardarLugar = () => { lugares[tab + '|' + subVista] = { y: window.scrollY, x: rieles().map(e => e.scrollLeft) }; };
function volverALugar() {
  const l = lugares[tab + '|' + subVista];
  delete lugares[tab + '|' + subVista];
  window.scrollTo(0, l ? l.y : 0);
  if (l) rieles().forEach((e, i) => { e.scrollLeft = l.x[i] || 0; });
}
const nomCat = k => CAT[k] ? CAT[k].nombre : ({ superior: 'Parte superior', capa: 'Capas', pantalon: 'Pantalones', zapatos: 'Calzado', cinturon: 'Cinturones', accesorios: 'Accesorios', trabajo: 'Trabajo' }[k] || k);
const etiquetaDe = (m, k) => k === 'trabajo' ? 'Playera de trabajo' : k === 'superior' && m === 'trabajo' ? 'Playera de cambio' : nomCat(k);
const NOM_CAMPO = { trabajo: 'playera de trabajo', superior: 'parte superior', pantalon: 'pantalón', zapatos: 'calzado', cinturon: 'cinturón', capa: 'capa', accesorios: 'accesorios' };
const nomCampo = (m, k) => k === 'superior' && m === 'trabajo' ? 'playera de cambio' : NOM_CAMPO[k] || k;
const poolDe = (m, o) => m === 'normal' ? PERSONAL : (o && o.superior ? COMBINADOS : TRABAJO);
const outfitDeFav = f => { const o = {}; CAMPOS.forEach(k => { o[k] = f[k] || null; }); return o; };
const modoDeFav = f => f.modo === 'trabajo' ? 'trabajo' : 'normal';
const favDe = (m, o) => (D && D.favoritos || []).find(f => modoDeFav(f) === m && clave(outfitDeFav(f)) === clave(o));
const usos = f => Number(f.usos) || 0;
const reglaDe = v => v === 'Sin capa' ? 'Sin capa' : v === 'Cualquiera' || v === 'Indistinto' ? 'Cualquiera' : 'Con capa';

function nombreAuto(m, o) {
  const arriba = m === 'trabajo' ? IDX.trabajo[o.trabajo] : IDX.superior[o.superior];
  const pa = IDX.pantalon[o.pantalon];
  if (!arriba || !pa) return m === 'trabajo' ? 'Look de trabajo' : 'Look diario';
  return (m === 'trabajo' ? 'Trabajo ' + corto(arriba.nombre).toLowerCase() : corto(arriba.nombre)) + ' y ' + corto(pa.nombre).toLowerCase();
}

function coloresDeOutfit(m, o) {
  const cara = caraDe(m);
  const ks = [cara, o.capa && o.capa !== SIN_CAPA ? 'capa' : null, 'pantalon', 'zapatos'].filter(Boolean);
  const out = [];
  ks.forEach(k => {
    const p = o[k] && IDX[k] && IDX[k][o[k]];
    if (p && hexOk(p.hex) && !out.includes(p.hex)) out.push(p.hex);
  });
  return out.slice(0, 3);
}

/* Historial de outfits usados hoy y apartados para mañana */
const puestos = () => { const p = ls.get(K.puestos); return Array.isArray(p) ? p.filter(x => x && x.f && x.c) : []; };
const guardarPuestos = ps => ls.set(K.puestos, ps.slice(-60));
const puestoHoy = (m, o) => o && puestos().find(x => x.f === hoy() && x.m === m && x.c === clave(o));
const puestosSemana = () => puestos().filter(x => diasDesde(x.f) < 7).map(x => x.v);

function favPuesto(e, sumar) {
  if (!e.fav || !D) return;
  const f = D.favoritos.find(x => String(x.id) === String(e.fav));
  if (!f) return;
  if (!sumar && String(f.ultimo_uso || '').slice(0, 10) !== e.f) return;
  const cambios = sumar ? { usos: e.usosAntes + 1, ultimo_uso: e.f } : { usos: e.usosAntes, ultimo_uso: e.ultimoAntes };
  Object.assign(f, cambios);
  encolar({ action: 'favorito.update', id: f.id, cambios });
}

function ponerseHoy(m, o) {
  const d = hoy();
  let ps = puestos();
  const previo = ps.find(x => x.f === d);
  if (previo && previo.m === m && previo.c === clave(o)) {
    const f = favDe(m, o); /* se hizo favorito después de marcarlo: falta sumarle el uso de hoy */
    if (f && String(f.ultimo_uso || '').slice(0, 10) !== d) { previo.fav = f.id; previo.usosAntes = usos(f); previo.ultimoAntes = f.ultimo_uso || ''; favPuesto(previo, true); guardarPuestos(ps); }
    return null;
  }
  if (previo) { favPuesto(previo, false); ps = ps.filter(x => x !== previo); }
  const e = { f: d, m, c: clave(o), v: claveVisual(o) }, fav = favDe(m, o);
  if (fav) { e.fav = fav.id; e.usosAntes = usos(fav); e.ultimoAntes = fav.ultimo_uso || ''; favPuesto(e, true); }
  ps.push(e);
  guardarPuestos(ps);
  return { e, previo };
}

function deshacerPuesto(r) {
  if (!r) return;
  let ps = puestos().filter(x => !(x.f === r.e.f && x.m === r.e.m && x.c === r.e.c));
  favPuesto(r.e, false);
  if (r.previo) { ps.push(r.previo); favPuesto(r.previo, true); }
  guardarPuestos(ps);
}

const planes = () => { const p = ls.get(K.plan); return Array.isArray(p) ? p.filter(x => x && x.c && x.f >= hoy()) : []; };
const planDe = f => planes().find(x => x.f === f);
const esPlan = (e, m, o) => !!e && !!o && e.m === m && e.c === clave(o);
const outfitDePlan = e => e && posible(e.m, deClave(e.c));
function guardarPlan(e) {
  const f = manana(), antes = planDe(f), resto = planes().filter(x => x.f !== f);
  ls.set(K.plan, e ? resto.concat(e) : resto);
  return antes || null;
}

/* ============================================================
   LÓGICA DE OOTD Y ARMAR
   ============================================================ */
function sincronizarAzar() {
  az.cambio = prefSi('trabajo_con_cambio');
  az.capa = reglaDe(pref.azar_capa);
}
function revalidar() { if (arm.o) arm.o = posible(modo, arm.o) || reparar(modo, arm.o); }
function conservarOutfitHoy() {
  const o = az.actual;
  az.listo = false;
  if (!o) return;
  const ig = posible(az.modo, o);
  if (ig) { az.actual = ig; az.listo = true; }
  /* Las flechas no regresan a un look con ropa que ya mandaste a lavar */
  az.carrusel = az.carrusel.map(x => posible(az.modo, x)).filter(Boolean);
  if (ig && !az.carrusel.some(x => clave(x) === clave(ig))) az.carrusel.unshift(ig);
  az.idx = Math.max(0, az.carrusel.findIndex(x => ig && clave(x) === clave(ig)));
}

function fijasHoy(k) {
  const f = az.fijas.filter(x => x !== k);
  if (az.modo === 'trabajo' && az.playera && k !== 'trabajo' && f.indexOf('trabajo') < 0) f.push('trabajo');
  return f;
}

function poolHoy() {
  const m = az.modo;
  let nota = '';
  let pool = m === 'normal' ? PERSONAL : (az.cambio && COMBINADOS.length ? COMBINADOS : TRABAJO);
  if (m === 'trabajo' && az.playera) pool = pool.filter(o => o.trabajo === az.playera);
  if (az.actual && az.fijas.length) pool = conFijas(pool, az.actual, az.fijas);
  if (az.capa === 'Con capa' || az.capa === 'Sin capa') {
    const f = pool.filter(o => conCapa(o) === (az.capa === 'Con capa'));
    if (f.length) pool = az.capa === 'Con capa' ? [...new Set(sinDejarFuera(f, pool, () => 0).map(o => ponerCapa(m, o)))].filter(conCapa) : f;
  }
  if (estiloHoy) {
    const f = porEstilo(pool, m, estiloHoy);
    if (f.length) pool = f;
    else if (pool.length) nota = 'No hay looks con estilo ' + ESTILO[estiloHoy].nombre.toLowerCase() + ' para estos filtros; mostramos otra opción.';
  }
  const k = alContraste(pool, m, !!estiloHoy);
  return { pool: k.pool, nota: nota || k.nota };
}

function generarCarruselHoy(actual) {
  const { pool } = poolHoy();
  const lista = [];
  if (actual) lista.push(actual);
  const vistos = new Set(lista.map(claveVisual));
  let intentos = 0;
  while (lista.length < 4 && intentos < 30 && pool.length) {
    intentos++;
    const cand = variarCapa(az.modo, elegirConPeso(pool, az.modo), az.fijas, estiloHoy, lista.map(x => x.capa), az.capa === 'Con capa');
    const cv = claveVisual(cand);
    if (!vistos.has(cv)) { vistos.add(cv); lista.push(cand); }
  }
  az.carrusel = lista;
  az.idx = 0;
}

function sortear() {
  const m = az.modo, ant = az.actual, { pool, nota } = poolHoy();
  az.total = pool.length;
  az.nota = nota;
  if (!pool.length) { az.actual = null; az.carrusel = []; return; }
  const evitar = new Set(az.recientes.concat(puestosSemana()));
  let frescos = pool.filter(o => !evitar.has(claveVisual(o)));
  if (!frescos.length && ant) frescos = pool.filter(o => claveVisual(o) !== claveVisual(ant));
  az.actual = variarCapa(m, elegirConPeso(frescos.length ? frescos : pool, m), az.fijas, estiloHoy, ant ? [ant.capa] : [], az.capa === 'Con capa');
  recordar(az.actual);
  generarCarruselHoy(az.actual);
}

function retomarPuesto() {
  const e = puestos().find(x => x.f === hoy());
  if (!e) return false;
  const o = posible(e.m, deClave(e.c));
  if (!o) return false;
  az.modo = e.m; az.actual = o; az.nota = '';
  generarCarruselHoy(o);
  return true;
}

function retomarPlan() {
  const e = planDe(hoy()), o = e && outfitDePlan(e);
  if (!o) return false;
  az.modo = e.m; az.actual = o; az.nota = 'El look que apartaste para hoy.';
  generarCarruselHoy(o);
  return true;
}

function llevarAHoy(m, o, fijas) {
  az.modo = m;
  az.actual = o;
  az.fijas = (fijas || []).filter(k => o[k]);
  az.nota = '';
  az.listo = true;
  azVista = 'trabajo';
  hoyDia = 'hoy';
  generarCarruselHoy(o);
}

/* Armar: lógica de carruseles y fijado */
const claveArriba = () => modo === 'trabajo' && armarVista === 'trabajo' ? 'trabajo' : 'superior';
function opcionesRiel(k) {
  const lista = FUENTE[k].filter(p => !p.fija && hay(k, p.id));
  if (k === 'superior') lista.sort((a, b) => ((Number(b.nivel) || 0) - (Number(a.nivel) || 0)) || (a.ord - b.ord));
  return lista;
}
function asegurarArmar() {
  if (arm.o) {
    const x = posible(modo, arm.o) || reparar(modo, arm.o);
    if (x) { arm.o = x; return; }
  }
  const todo = modo === 'normal' ? PERSONAL : COMBINADOS.concat(TRABAJO);
  if (!todo.length) { arm.o = null; return; }
  if (az.modo === modo && az.actual && posible(modo, az.actual)) {
    arm.o = Object.assign({}, az.actual);
  } else {
    arm.o = elegirConPeso(todo, modo);
  }
}
function abrirEnArmar(m, o, fijasInit) {
  modo = m;
  armarVista = 'trabajo';
  arm.destino = '';
  arm.fijas = Array.isArray(fijasInit) ? fijasInit.slice() : [];
  arm.o = o ? (posible(m, o) || reparar(m, o) || Object.assign({}, o)) : null;
  tab = 'hoy';
  subVista = 'armar';
  cerrarHoja();
  render();
  subir();
}

function partirDePrenda(id, destino) {
  const p = PID[id];
  if (!p) return;
  const k = p.categoria;
  const m = k === 'trabajo' ? 'trabajo' : 'normal';
  const base = (m === 'normal' ? PERSONAL : COMBINADOS.concat(TRABAJO)).filter(o => o[k] === id);
  let eleg = base.length ? elegirConPeso(base, m) : null;
  if (!eleg) {
    const fallback = (m === 'normal' ? PERSONAL : TRABAJO)[0];
    if (fallback) eleg = conPieza(fallback, k, id, [k]);
  }
  if (!eleg) { toast('Activa más prendas en Inventario para armar un look con esta prenda.'); return; }
  if (destino === 'armar') {
    abrirEnArmar(m, eleg, [k]);
  } else {
    az.modo = m;
    az.actual = eleg;
    az.fijas = [k];
    az.listo = true;
    hoyDia = 'hoy';
    generarCarruselHoy(eleg);
    tab = 'hoy';
    subVista = '';
    render();
    subir();
  }
}

/* Comparar: genera Look B distinto al Look A respetando fijas */
function generarLookB(m, lookA, fijas, evitarB) {
  let pool = (m === 'normal' ? PERSONAL : (az.cambio && COMBINADOS.length ? COMBINADOS : TRABAJO));
  if (fijas && fijas.length) pool = conFijas(pool, lookA, fijas);
  const cvA = claveVisual(lookA), cvEv = evitarB ? claveVisual(evitarB) : '';
  let cands = pool.filter(x => claveVisual(x) !== cvA && claveVisual(x) !== cvEv);
  if (!cands.length) cands = pool.filter(x => claveVisual(x) !== cvA);
  if (cands.length) return elegirConPeso(cands, m);
  /* Fallback: variar pantalón o calzado a mano */
  const kSwap = fijas.includes('pantalon') ? (fijas.includes('zapatos') ? 'capa' : 'zapatos') : 'pantalon';
  const alts = FUENTE[kSwap].filter(p => !p.fija && hay(kSwap, p.id) && p.id !== lookA[kSwap]);
  if (alts.length) return conPieza(lookA, kSwap, alts[Math.floor(Math.random() * alts.length)].id, fijas);
  return lookA;
}

function abrirComparar(m, lookA, fijas) {
  if (!lookA) return;
  const f = (fijas || []).slice();
  const b = generarLookB(m, lookA, f, null);
  cmp = { a: Object.assign({}, lookA), b, sel: 'a', modo: m, fijas: f, desde: subVista === 'armar' ? 'armar' : '', destino: subVista === 'armar' ? arm.destino : '' };
  tab = 'hoy';
  subVista = 'comparar';
  render();
  subir();
}

/* Cambios persistentes de prendas y preferencias */
function cambiarPrenda(p, cambios) {
  Object.assign(p, cambios);
  memoEstilo = {};
  encolar({ action: 'prenda.update', id: p.id, cambios: Object.assign({}, cambios) });
  if ('estampado' in cambios || 'hex' in cambios) construir();
  else aplicarInventario();
  if (az.listo) conservarOutfitHoy();
  revalidar();
}

function ponerPref(k, valor) {
  const fila = D.perfil.find(x => x.clave === k);
  if (fila) fila.valor = valor;
  else D.perfil.push({ clave: k, valor, grupo: 'Preferencias', etiqueta: k, tipo: 'texto' });
  pref[k] = valor;
  encolar({ action: 'perfil.set', clave: k, valor });
  if (k === 'solo_inventario') { aplicarInventario(); if (az.listo) conservarOutfitHoy(); revalidar(); }
  if (k === 'color_app') aplicarColor();
  if (k === 'azar_capa') { az.capa = reglaDe(valor); }
  if (k === 'trabajo_con_cambio') { az.cambio = si(valor); }
}

/* ============================================================
   PIEZAS COMUNES DE LAS PANTALLAS
   ============================================================ */
/* Encabezado: flecha opcional + título serif + acciones a la derecha */
function cabeza(titulo, o) {
  const x = o || {};
  return `<header class="topbar ${x.clase || ''}">
    ${x.a ? `<button type="button" class="back-btn" data-a="${x.a}" data-v="${x.v || ''}" aria-label="Volver">${ICO.chevLeft}</button>` : ''}
    <h1 class="page-title">${esc(titulo)}</h1>
    ${x.der || ''}
  </header>`;
}
const pieza = (o, k) => o && o[k] ? IDX[k][o[k]] : null;
function figDe(m, o, opts, arriba) {
  const g = k => pieza(o, k);
  return figura(g(arriba || caraDe(m)), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), Object.assign({ kArriba: arriba || caraDe(m) }, opts));
}
const puntos = cols => `<span class="dots-row">${cols.map(h => `<i class="dot-c" style="background:${h}"></i>`).join('')}</span>`;
const segmento = (accion, ops, actual, etq) => `<div class="seg" role="group" aria-label="${esc(etq)}">${ops.map(([v, t]) =>
  `<button type="button" data-a="${accion}" data-v="${esc(v)}" aria-pressed="${v === actual}">${esc(t)}</button>`).join('')}</div>`;
const filaEditable = (etq, valor, vacio, id) => `<button type="button" class="fila dato" data-a="fav-editar-notas" data-id="${esc(id)}">
  <span class="tx"><span class="etq">${etq}</span><span class="nm ${valor ? '' : 'tenue'}">${esc(valor || vacio)}</span></span>${ICO.pencil}</button>`;

/* ============================================================
   PANTALLA 1: OOTD (Y LOOK RESERVADO PARA MAÑANA)
   ============================================================ */
/* Filtros distintos a los de siempre. Las prendas fijas se ven en su candado; aquí solo salen las que no lo tienen a la vista */
function filtrosActivos() {
  const l = [], o = az.actual, m = az.modo;
  if (estiloHoy) l.push(['estilo', ESTILO[estiloHoy].nombre]);
  if (az.capa !== reglaDe(pref.azar_capa)) l.push(['capa', az.capa === 'Cualquiera' ? 'Con o sin capa' : az.capa]);
  if (!si(pref.solo_inventario)) l.push(['solo', 'Incluye no disponibles']);
  const cara = m === 'trabajo' && o && o.superior && azVista === 'cambio' ? 'superior' : caraDe(m);
  const conCandado = [cara, 'pantalon', 'zapatos'].concat(conCapa(o) ? 'capa' : []);
  az.fijas.filter(k => o && o[k] && !conCandado.includes(k)).forEach(k => {
    const t = k === 'capa' ? 'sin capa' : nomCampo(m, k);
    l.push([k, 'Fijo: ' + t]);
  });
  return l;
}
function colorEstilo(p) {
  if (!p || !hexOk(p.hex)) return '';
  if (!estKey(p.estampado) && hexOk(p.hex2)) return `background:linear-gradient(135deg,${p.hex} 50%,${p.hex2} 50%)`;
  return fill(p);
}
function piezasDeOotd(m, o, arribaK) {
  const ks = [arribaK, 'capa', 'pantalon', 'zapatos', 'cinturon', 'accesorios']
    .filter(k => { const p = pieza(o, k); return !!p && p.id !== SIN_CAPA; });
  if (!ks.length) return '';
  return `<section class="ootd-piezas" aria-label="Colores y prendas del look">${ks.map(k => {
    const p = pieza(o, k);
    const raw = nomCampo(m, k);
    const etq = raw.charAt(0).toUpperCase() + raw.slice(1);
    const baseNom = corto(p.nombre);
    const nom = (k === 'cinturon' ? sinCategoria(baseNom) : baseNom) || etq;
    const fija = az.fijas.includes(k);
    return `<button type="button" class="ootd-pieza" data-a="pieza" data-ctx="hoy" data-k="${k}" aria-label="${esc(`${etq}: ${nom}${fija ? ', fija' : ''}. Tocar para cambiar`)}">
      <i class="dot-c" style="${colorEstilo(p)}" aria-hidden="true"></i>
      <span class="tx">
        <span class="etq">${esc(etq)}${fija ? ICO.lock : ''}</span>
        <span class="nm">${esc(nom)}</span>
      </span>
    </button>`;
  }).join('')}</section>`;
}
function vHoy() {
  if (subVista === 'armar') return vArmar();
  if (subVista === 'comparar') return vComparar();

  if (az.dia && az.dia !== hoy()) {
    az.listo = false;
    az.fijas = [];
    az.modo = pref.modo_inicial === 'Trabajo' ? 'trabajo' : 'normal';
  }
  az.dia = hoy();
  if (!az.listo) {
    if (!retomarPuesto() && !retomarPlan()) sortear();
    az.listo = true;
  }

  const planM = planDe(manana());
  const outfitPlanM = planM && outfitDePlan(planM);
  if (hoyDia === 'manana' && !outfitPlanM) hoyDia = 'hoy';

  if (hoyDia === 'manana') {
    const m = planM.m, o = outfitPlanM, fav = favDe(m, o);
    return cabeza('Mi look', { der: `<button type="button" class="ico ${fav ? 'activo' : ''}" data-a="hoy-fav-manana" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${fav ? ICO.heartFill : ICO.heart}</button>` }) + `
      ${segmento('hoy-dia', [['hoy', 'OOTD'], ['manana', 'Mañana']], 'manana', 'Día')}
      <p class="aviso-linea">${ICO.calendarCheck}<span>Apartado para mañana</span></p>
      <section class="stage">${figDe(m, o)}</section>
      <div class="pair">
        <button type="button" data-a="manana-editar">${ICO.pencil}<span>Editar</span></button>
        <button type="button" data-a="manana-cambiar">${ICO.refresh}<span>Cambiar</span></button>
      </div>
      <button type="button" class="btn ${fav ? 'hecho' : 'prim'}" data-a="hoy-fav-manana">${fav ? ICO.check + 'Guardado en favoritos' : 'Guardar en favoritos'}</button>
      <button type="button" class="btn-link" data-a="quitar-plan">Quitar reserva</button>`;
  }

  const m = az.modo, o = az.actual;
  const activos = filtrosActivos();
  const fav = o && favDe(m, o), esMan = o && esPlan(planM, m, o);
  const arriba = `
    <header class="topbar ootd-top">
      <h1 class="page-title">OOTD</h1>
      <div class="ootd-modo">${segmento('hoy-modo', [['normal', 'Diario'], ['trabajo', 'Trabajo']], m, 'Modo del look')}</div>
      ${outfitPlanM ? `<button type="button" class="ico activo ootd-manana" data-a="hoy-dia" data-v="manana" aria-label="Ver look apartado para mañana">${ICO.calendarCheck}</button>` : ''}
    </header>
    <div class="ootd-bar">
      <button type="button" class="${activos.length ? 'on' : ''}" data-a="hoy-filtros" aria-label="${activos.length ? `Filtros (${activos.length} activos)` : 'Filtros'}">${ICO.sliders}<span>Filtros</span>${activos.length ? `<b class="badge-n">${activos.length}</b>` : ''}</button>
      ${o ? `<button type="button" data-a="abrir-armar">${ICO.hanger}<span>Armar</span></button>
      <button type="button" class="${esMan ? 'on' : ''}" data-a="hoy-apartar-manana" aria-label="${esMan ? 'Para mañana: ya está apartado, ver' : 'Para mañana'}">${esMan ? ICO.calendarCheck : ICO.calendar}<span>Para mañana</span></button>` : ''}
    </div>
    ${activos.length ? `<div class="ootd-chips">${activos.map(([v, t]) => `<button type="button" class="chip" data-a="hoy-quitar" data-v="${v}" aria-label="Quitar filtro: ${esc(t)}"><span>${esc(t)}</span>${ICO.x}</button>`).join('')}</div>` : ''}`;

  if (!o) {
    return arriba + `<div class="vacio">${ICO.hanger}
        <p class="sub-title">Sin combinaciones disponibles</p>
        <p class="txt2">Ajusta tus filtros o marca más prendas como disponibles en tu inventario.</p>
        <button type="button" class="btn prim" data-a="tab" data-v="inventario">Ir al inventario</button>
      </div>`;
  }

  const dual = m === 'trabajo' && !!o.superior;
  const arribaK = dual && azVista === 'cambio' ? 'superior' : caraDe(m);
  const c = contraste(o, arribaK), est = ESTILO[estiloDe(o, arribaK === 'superior' ? 'normal' : m)];
  const tieneCapa = conCapa(o) && !!o.capa;
  const candado = (k, y, borde) => {
    if (!o[k]) return '';
    const on = az.fijas.includes(k);
    return `<button type="button" class="lock" style="--y:${y};--b:${borde}" data-a="hoy-fijar" data-k="${k}" aria-pressed="${on}" aria-label="${on ? 'Soltar' : 'Fijar'} ${esc(nomCampo(m, k))}">${on ? ICO.lock : ICO.unlock}</button>`;
  };
  const listo = favEnEspera();
  /* Sin capa puesta no hay prenda que tocar: este botón la agrega */
  const masCapa = !tieneCapa && FUENTE.capa.some(p => !p.fija && hay('capa', p.id));

  return `<div class="ootd-vista">${arriba}
    ${listo ? `<button type="button" class="banner acc" data-a="fav-ver-listo" data-id="${esc(listo.id)}">${ICO.checkCircle}<span>«${esc(listo.nombre || 'Tu look')}» ya está listo</span>${ICO.chevRight}</button>` : ''}
    <section class="stage hoy" id="hoy-stage" aria-label="Look sugerido">
      <button type="button" class="ico corazon ${fav ? 'activo' : ''}" data-a="hoy-fav-abrir" aria-pressed="${!!fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${fav ? ICO.heartFill : ICO.heart}</button>
      ${masCapa ? `<button type="button" class="mas-capa" data-a="pieza" data-ctx="hoy" data-k="capa" aria-label="Agregar una capa">${ICO.plus}<span>Capa</span></button>` : ''}
      <button type="button" class="paso izq" data-a="hoy-paso" data-v="-1" aria-label="Look anterior">${ICO.chevLeft}</button>
      <div class="con-candados">
        ${figDe(m, o, { toca: 'hoy' }, arribaK)}
        ${tieneCapa ? candado('capa', 26, 158) : ''}
        ${candado(arribaK, tieneCapa ? 92 : 58, tieneCapa ? 162 : 152)}
        ${candado('pantalon', 206, 132)}
        ${candado('zapatos', 306, 150)}
      </div>
      <button type="button" class="paso der" data-a="hoy-paso" data-v="1" aria-label="Siguiente look">${ICO.chevRight}</button>
    </section>
    ${dual ? `<div class="momento">${segmento('az-vista', [['trabajo', 'Trabajo'], ['cambio', 'Después']], azVista, 'Momento del día')}</div>` : ''}
    <p class="lectura">${[est && esc(est.nombre), c && 'Contraste ' + c.nombre.toLowerCase()].filter(Boolean).join(' · ')}</p>
    ${az.nota ? `<p class="lectura tenue">${esc(az.nota)}</p>` : ''}
    ${piezasDeOotd(m, o, arribaK)}
    <button type="button" class="btn prim" data-a="az-aleatorio">${ICO.shuffle}Aleatorio</button>
  </div>`;
}

/* ============================================================
   FILTROS DEL LOOK: se eligen en un borrador y solo cambian el
   look al tocar «Aplicar filtros»
   ============================================================ */
let flt = null;
function abrirFiltrosLook() {
  flt = { capa: az.capa, estilo: estiloHoy, solo: si(pref.solo_inventario),
    fijas: az.actual ? az.fijas.filter(k => az.actual[k]).map(k => ({ k, id: az.actual[k] })) : [] };
  hojaFiltrosLook();
}
function hojaFiltrosLook() {
  const f = flt.fijas[0], p = f && IDX[f.k][f.id];
  abrirHoja('Filtros del look', `
    <button type="button" class="prenda-band" data-a="flt-elegir-fija">
      <span class="pb-art">${p ? dibujoDe(p) : ICO.hanger}</span>
      <i class="vr"></i>${p ? ICO.lock : ICO.unlock}
      <span class="tx"><span class="nm">${p ? esc(p.id === SIN_CAPA ? 'Sin capa' : corto(p.nombre)) : 'Sin prenda fija'}</span>
      <span class="sub">${p ? (flt.fijas.length > 1 ? 'y ' + plural(flt.fijas.length - 1, 'prenda fija más', 'prendas fijas más') : 'Prenda fija') : 'Toca para fijar una'}</span></span>
      ${ICO.chevRight}
    </button>
    <h3 class="sec-title">Capa</h3>
    ${segmento('flt-capa', [['Sin capa', 'Sin capa'], ['Con capa', 'Con capa'], ['Cualquiera', 'Cualquiera']], flt.capa, 'Capa')}
    <div class="fila suelta"><span class="tx"><span class="nm">Solo disponibles</span></span>${sw('flt-solo-disp', flt.solo, '', 'Solo disponibles')}</div>
    <h3 class="sec-title">Estilo</h3>
    ${listaEstilos()}`,
    `<button type="button" class="btn prim" data-a="flt-aplicar">Aplicar filtros</button>`,
    `<button type="button" class="text-btn" data-a="flt-look-limpiar">Limpiar</button>`);
}
function listaEstilos() {
  const cuenta = contarEstilos(az.modo === 'normal' ? PERSONAL : (az.cambio && COMBINADOS.length ? COMBINADOS : TRABAJO), az.modo);
  const fila = (id, nombre, sub, ej, no) => `<button type="button" class="fila" data-a="flt-estilo" data-v="${id}" aria-pressed="${flt.estilo === id}" ${no ? 'disabled' : ''}>
      ${ej}<span class="tx"><span class="nm">${esc(nombre)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span>${flt.estilo === id ? ICO.check : ''}</button>`;
  return `<div class="lista">${fila('', 'Cualquiera', '', '')}${ESTILOS.map(e =>
    fila(e.id, e.nombre, cuenta[e.id] ? e.que : 'Sin looks con tus prendas disponibles', puntos(e.ej), !cuenta[e.id])).join('')}</div>`;
}
/* Mosaico con dibujo, nombre y paloma */
function opcion(accion, v, nombre, arte, on, extra, clase) {
  return `<button type="button" class="opt ${clase || ''}" data-a="${accion}" data-v="${esc(v)}" ${extra || ''} aria-pressed="${!!on}">
    ${on ? `<span class="chk">${ICO.check}</span>` : ''}<span class="art">${arte}</span><span class="nm">${esc(nombre)}</span></button>`;
}

function hojaElegirPrendaFija() {
  const cats = az.modo === 'trabajo' ? ['trabajo', 'capa', 'pantalon', 'zapatos'] : ['superior', 'capa', 'pantalon', 'zapatos'];
  const mias = D.prendas.filter(p => PID[p.id] === p && cats.includes(p.categoria) && (!flt.solo || laTengo(p.categoria, p.id)));
  abrirHoja('Elegir prenda fija', `
    <button type="button" class="prenda-band" data-a="flt-set-fija" data-id=""><span class="pb-art">${ICO.unlock}</span><i class="vr"></i><span class="tx"><span class="nm">Sin prenda fija</span><span class="sub">Combinar libremente</span></span></button>
    ${cats.map(k => { const l = mias.filter(p => p.categoria === k); return l.length ? `<h3 class="sec-title">${esc(nomCat(k))}</h3><div class="grid3">${l.map(p =>
      opcion('flt-set-fija', '', corto(p.nombre), dibujoDe(p), flt.fijas.some(f => f.id === p.id), `data-id="${esc(p.id)}"`)).join('')}</div>` : ''; }).join('')}`,
    `<button type="button" class="btn sec" data-a="flt-volver">Volver a filtros</button>`);
}

/* ============================================================
   ARMAR
   ============================================================ */
/* «Cinturón piel café» se lee «Piel café» cuando arriba ya dice Cinturón */
const sinCategoria = n => { const t = n.replace(/^cintur[oó]n(?: de)?\s+/i, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
function vArmar() {
  asegurarArmar();
  const o = arm.o, fav = o && favDe(modo, o);
  const top = cabeza('Armar', { a: 'ir-sub', der: o ? `
    <button type="button" class="ico" data-a="arm-azar" aria-label="Sorpréndeme con otra combinación">${ICO.shuffle}</button>
    <button type="button" class="ico ${fav ? 'activo' : ''}" data-a="armar-fav" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${fav ? ICO.heartFill : ICO.heart}</button>` : '' });

  if (!o) {
    return top + `<div class="vacio">${ICO.hanger}<p class="sub-title">No hay prendas suficientes</p><p class="txt2">Marca al menos una prenda superior, un pantalón y un calzado como disponibles.</p><button type="button" class="btn prim" data-a="tab" data-v="inventario">Ir al inventario</button></div>`;
  }

  const arribaK = claveArriba(), c = contraste(o, arribaK);
  const riel = (k, cls) => {
    const ops = opcionesRiel(k), n = ops.length, idx = ops.findIndex(p => p.id === o[k]);
    const cur = pieza(o, k), i = Math.max(0, idx);
    const prev = n > 1 ? ops[(i - 1 + n) % n] : null, next = n > 2 || (n === 2 && idx < 0) ? ops[(i + 1) % n] : null;
    const fija = arm.fijas.includes(k), nombre = esc(nomCampo(modo, k));
    const lado = (p, cl) => p ? `<button type="button" class="r-lado ${cl}" data-a="arm-pick" data-k="${k}" data-id="${esc(p.id)}" aria-label="${esc(p.nombre)}">${dibujoDe(p)}</button>` : '';
    return `<div class="riel ${cls}" data-riel="${k}">
      ${lado(prev, 'izq')}${lado(next, 'der')}
      ${n > 1 ? `<button type="button" class="r-flecha izq" data-a="arm-step" data-k="${k}" data-v="-1" aria-label="Anterior: ${nombre}">${ICO.chevLeft}</button>` : ''}
      <div class="r-centro">
        <button type="button" data-a="pieza" data-ctx="armar" data-k="${k}" aria-label="Elegir ${nombre}${cur ? ': ' + esc(corto(cur.nombre)) : ''}">${cur ? dibujoDe(cur) : `<span class="tenue">Elegir ${nombre}</span>`}</button>
        ${cur ? `<button type="button" class="r-candado" data-a="arm-fijar" data-k="${k}" aria-pressed="${fija}" aria-label="${fija ? 'Soltar' : 'Fijar'} ${nombre}">${fija ? ICO.lock : ICO.unlock}</button>` : ''}
      </div>
      ${n > 1 ? `<button type="button" class="r-flecha der" data-a="arm-step" data-k="${k}" data-v="1" aria-label="Siguiente: ${nombre}">${ICO.chevRight}</button>` : ''}
    </div>`;
  };
  const paraManana = arm.destino === 'manana';

  return top + `
    ${modo === 'trabajo' ? `<div class="momento">${segmento('armar-vista', [['trabajo', 'Trabajo'], ['cambio', 'Después']], armarVista, 'Momento del día')}</div>` : ''}
    <section class="rieles" aria-label="Probador">${riel(arribaK, 'r-top')}${riel('pantalon', 'r-pant')}${riel('zapatos', 'r-shoe')}</section>
    <div class="extras">
      ${[['capa', 'Capa'], ['cinturon', 'Cinturón'], ['accesorios', 'Accesorios']].map(([k, lbl]) => {
        const p = pieza(o, k);
        return `<button type="button" data-a="pieza" data-ctx="armar" data-k="${k}"><i class="dot-c" style="${p && hexOk(p.hex) ? fill(p) : ''}"></i><span class="tx"><span class="etq">${lbl}</span><span class="nm">${p ? esc(p.id === SIN_CAPA ? 'Sin capa' : k === 'cinturon' ? sinCategoria(corto(p.nombre)) : corto(p.nombre)) : 'Elegir'}</span></span></button>`;
      }).join('')}
    </div>
    <div class="armonia">${puntos(coloresDeOutfit(modo, o))}<i class="vr"></i>
      <span class="tx"><b>${c ? 'Contraste ' + c.nombre.toLowerCase() : 'Sin lectura de contraste'}</b>
      ${c ? `<span>${c.dist <= 1 ? ICO.check + 'Ideal para tu perfil' : 'Tu perfil: contraste ' + NIV_CONTRASTE[metaContraste()].toLowerCase()}</span>` : ''}</span>
    </div>
    ${paraManana
      ? `<button type="button" class="btn prim" data-a="arm-manana">${ICO.calendarCheck}Guardar para mañana</button>`
      : `<button type="button" class="btn ${fav ? 'hecho' : 'prim'}" data-a="armar-guardar">${fav ? ICO.check + 'Guardado en favoritos' : 'Guardar look'}</button>`}
    <div class="pair sin-linea">
      <button type="button" data-a="arm-comparar">${ICO.compare}<span>Comparar</span></button>
      <button type="button" data-a="arm-usar">${ICO.star}<span>Usar en OOTD</span></button>
    </div>`;
}

/* ============================================================
   COMPARAR LOOK A Y LOOK B
   ============================================================ */
function vComparar() {
  if (!cmp.a || !cmp.b) { subVista = ''; return vHoy(); }
  const m = cmp.modo, fijas = cmp.fijas.map(k => pieza(cmp.a, k)).filter(Boolean);
  const lado = (v, o) => {
    const on = cmp.sel === v, c = contraste(o, caraDe(m));
    return `<button type="button" class="cmp-lado" data-a="cmp-sel" data-v="${v}" aria-pressed="${on}">
      ${figDe(m, o)}${puntos(coloresDeOutfit(m, o))}
      <span class="radio"><i></i>Look ${v.toUpperCase()}</span>
      <span class="cmp-c">${c ? 'Contraste ' + c.nombre.toLowerCase() : ''}</span></button>`;
  };
  return cabeza('Comparar', { a: 'cmp-volver' }) + `
    ${fijas.length ? `<p class="aviso-linea neutro">${ICO.lock}<span>${fijas.length === 1 ? esc(fijas[0].id === SIN_CAPA ? 'Sin capa' : corto(fijas[0].nombre)) + ' · prenda fija' : plural(fijas.length, 'prenda fija', 'prendas fijas')}</span></p>` : ''}
    <div class="cmp-grid">${lado('a', cmp.a)}${lado('b', cmp.b)}</div>
    <button type="button" class="btn prim" data-a="cmp-elegir">Elegir look ${cmp.sel.toUpperCase()}</button>
    <button type="button" class="btn soft" data-a="cmp-otra">${ICO.shuffle}Ver otra opción</button>`;
}

/* ============================================================
   PANTALLA 2: FAVORITOS, DETALLE, REPARAR Y CREAR VARIANTE
   ============================================================ */
function faltasDe(o) {
  const out = [];
  for (const k of CAMPOS) {
    const id = o[k];
    if (!id || id === SIN_CAPA) continue;
    if (!IDX[k][id]) out.push({ k, texto: 'Prenda eliminada', tipo: 'borrada' });
    else if (si(pref.solo_inventario) && !laTengo(k, id)) {
      const p = IDX[k][id];
      out.push({ k, p, texto: p.tengo ? 'En lavado' : 'Por comprar', tipo: p.tengo ? 'lavado' : 'comprar' });
    }
  }
  return out;
}
const faltaCampoDe = o => faltasDe(o)[0] || null;
const icoFalta = f => f.tipo === 'lavado' ? ICO.washer : f.tipo === 'comprar' ? ICO.bag : ICO.alert;

/* Looks que pidieron «Usar cuando esté listo» (se recuerda en este teléfono) */
const esperas = () => { const l = ls.get(K.espera); return Array.isArray(l) ? l.map(String) : []; };
const enEspera = id => esperas().includes(String(id));
const ponerEspera = (id, on) => ls.set(K.espera, esperas().filter(x => x !== String(id)).concat(on ? [String(id)] : []));
const favEnEspera = () => { const e = esperas(); return e.length ? (D.favoritos || []).find(f => e.includes(String(f.id)) && !faltasDe(outfitDeFav(f)).length) : null; };

function listaFavoritos() {
  const q = sinAcentos(favBuscar);
  const lista = (D.favoritos || []).slice().reverse().filter(f => {
    const o = outfitDeFav(f), rota = faltasDe(o).length > 0;
    if (favFiltro === 'listos' && rota) return false;
    if (favFiltro === 'reparar' && !rota) return false;
    if (favModo && modoDeFav(f) !== favModo) return false;
    if (!q) return true;
    return sinAcentos([f.nombre, f.nota].concat(CAMPOS.map(k => (pieza(o, k) || {}).nombre)).join(' ')).includes(q);
  });
  if (favOrden === 'usados') lista.sort((a, b) => usos(b) - usos(a));
  const hayFavs = !!(D.favoritos || []).length;
  if (!lista.length) return `<div class="vacio">${ICO.heart}<p class="sub-title">${hayFavs ? (favFiltro === 'reparar' && !q ? 'Nada por reparar' : 'Sin resultados') : 'Aún no tienes favoritos'}</p>
    <p class="txt2">${hayFavs ? (favFiltro === 'reparar' && !q ? 'Todos tus looks están listos para usarse.' : 'Prueba con otra búsqueda o cambia el filtro.') : 'Guarda tus combinaciones con el corazón en OOTD o en Armar.'}</p>
    ${hayFavs ? '' : '<button type="button" class="btn prim" data-a="tab" data-v="hoy">Ir a OOTD</button>'}</div>`;
  return `<div class="fav-grid">${lista.map(f => {
    const o = outfitDeFav(f), faltas = faltasDe(o), x = faltas[0];
    const estado = !x ? `<span class="est ok">${ICO.okFill}Listo</span>`
      : faltas.length === 1 && x.tipo === 'lavado' ? `<span class="est warn">${ICO.washer}<em>En lavado</em></span>`
      : `<span class="est warn">${ICO.alert}<em>${faltas.length === 1 ? 'Falta 1 prenda' : 'Faltan ' + faltas.length + ' prendas'}</em></span>`;
    return `<article class="fav-card">
      <button type="button" class="fav-abrir" data-a="fav-abrir" data-id="${esc(f.id)}">
        ${figDe(modoDeFav(f), o, { falta: x && x.k })}<span class="fav-name">${esc(f.nombre || 'Look guardado')}</span>${estado}</button>
      <button type="button" class="ico activo fav-heart" data-a="fav-quitar-grid" data-id="${esc(f.id)}" aria-label="Quitar ${esc(f.nombre || 'look')} de favoritos">${ICO.heartFill}</button>
    </article>`;
  }).join('')}</div>`;
}

function vFavoritos() {
  if (subVista === 'fav-detalle') return vFavDetalle();
  if (subVista === 'fav-reparar') return vFavReparar();
  if (subVista === 'fav-variante') return vFavVariante();
  return cabeza('Favoritos', { der: `
      <button type="button" class="ico ${favBuscando ? 'activo' : ''}" data-a="fav-buscar-abrir" aria-expanded="${favBuscando}" aria-label="Buscar looks">${ICO.search}</button>
      <button type="button" class="ico ${favModo || favOrden !== 'recientes' ? 'activo' : ''}" data-a="fav-menu" aria-label="Ordenar y filtrar">${ICO.sliders}</button>` }) + `
    ${favBuscando ? `<div class="search-bar mb">${ICO.search}<input type="search" id="fav-buscar" value="${esc(favBuscar)}" placeholder="Buscar look" autocomplete="off" aria-label="Buscar look"></div>` : ''}
    ${segmento('fav-filtro', [['todos', 'Todos'], ['listos', 'Listos'], ['reparar', 'Por reparar']], favFiltro, 'Estado de los looks')}
    <div id="fav-lista">${listaFavoritos()}</div>`;
}

const favPorId = id => (D.favoritos || []).find(x => String(x.id) === String(id));

function vFavDetalle() {
  const f = favPorId(favActivoId);
  if (!f) { subVista = ''; return vFavoritos(); }
  const m = modoDeFav(f), o = outfitDeFav(f), faltas = faltasDe(o), falta = faltas[0];
  const esMan = esPlan(planDe(manana()), m, o);
  const orig = favPorId(origenDeVariante(f.id));
  const Y = { trabajo: 60, superior: 60, capa: 40, pantalon: 185, cinturon: 138, zapatos: 302, accesorios: 170 };

  return cabeza(orig ? f.nombre || 'Mi look' : 'Mi look', { a: 'ir-sub', der: `<button type="button" class="ico activo" data-a="fav-borrar" data-id="${esc(f.id)}" aria-label="Quitar de favoritos">${ICO.heartFill}</button>` }) + `
    ${favRecienVariante ? `<div class="banner acc centro">${ICO.okFill}<span>Variante guardada</span></div>` : ''}
    <section class="stage detalle"><div class="con-candados">
      ${figDe(m, o, { falta: falta && falta.k })}
      ${falta ? `<span class="llamada" style="--y:${Y[falta.k]};--b:${falta.k === 'pantalon' ? 118 : 140}">${icoFalta(falta)}${esc(falta.texto)}</span>` : ''}
    </div></section>
    <div class="lista">
      ${orig ? `<button type="button" class="fila" data-a="fav-abrir" data-id="${esc(orig.id)}"><span class="mini">${figDe(modoDeFav(orig), outfitDeFav(orig), { sinAcc: true })}</span><i class="vr"></i>
        <span class="tx"><span class="nm fuerte">Look original</span><span class="sub">${esc(orig.nombre || 'Look guardado')}</span></span>${ICO.chevRight}</button>` : filaEditable('Nombre', f.nombre, 'Ponle un nombre', f.id)}
      ${filaEditable('Notas', f.nota, 'Agregar una nota', f.id)}
    </div>
    ${falta ? `
      <button type="button" class="btn prim" data-a="fav-iniciar-reparar" data-id="${esc(f.id)}">${ICO.wand}Reparar look</button>
      <button type="button" class="btn soft" data-a="fav-esperar" data-id="${esc(f.id)}" aria-pressed="${enEspera(f.id)}">${enEspera(f.id) ? ICO.check + 'Te avisaré en OOTD' : 'Usar cuando esté listo'}</button>`
    : `
      ${puestoHoy(m, o) ? `<button type="button" class="btn hecho" data-a="fav-quitar-hoy" data-id="${esc(f.id)}" aria-label="Puesto hoy. Tocar para desmarcar">${ICO.check}Puesto hoy</button>`
        : `<button type="button" class="btn prim" data-a="fav-usado" data-id="${esc(f.id)}">${ICO.check}Usar hoy</button>`}
      <button type="button" class="btn soft" data-a="fav-manana" data-id="${esc(f.id)}" aria-pressed="${esMan}">${esMan ? ICO.calendarCheck + 'Apartado para mañana' : ICO.calendar + 'Apartar para mañana'}</button>`}`;
}

/* Estado del arreglo: base (look de partida), k (prenda a cambiar) y selId (reemplazo) */
function datosReparar() {
  const f = favPorId(repEstado.favId);
  if (!f || !repEstado.k) return null;
  const m = modoDeFav(f), o = repEstado.base || outfitDeFav(f), k = repEstado.k;
  const cands = alternativas(m, o, k, CAMPOS.filter(x => x !== k && x !== 'cinturon' && x !== 'accesorios'))
    .filter(x => x.p.id !== o[k] && laTengo(k, x.p.id) && (!x.p.fija || k === 'capa'));
  if (!cands.some(c => c.p.id === repEstado.selId)) repEstado.selId = cands[0] ? cands[0].p.id : null;
  const nuevo = repEstado.selId ? conPieza(o, k, repEstado.selId, []) : o;
  return { f, m, o, k, cands, nuevo, sigue: faltasDe(nuevo).find(x => x.k !== k) };
}

function bloqueReemplazo(d) {
  const orig = outfitDeFav(d.f), rota = pieza(orig, d.k), falta = faltasDe(orig).find(x => x.k === d.k);
  return `<div class="prenda-band">
      <span class="pb-art">${rota ? dibujoDe(rota) : ICO.alert}</span><i class="vr"></i><span class="warn-tx">${falta ? icoFalta(falta) : ICO.alert}</span>
      <span class="tx"><span class="nm">${esc(rota ? corto(rota.nombre) : nomCat(d.k))}</span><span class="sub">${falta ? esc(falta.texto) : 'No disponible'}</span></span></div>
    <h2 class="sec-title">Elige un reemplazo</h2>
    ${d.cands.length ? `<div class="reemplazos">${d.cands.map(({ p }) => { const on = p.id === repEstado.selId;
        return `<button type="button" class="reemplazo" data-a="rep-elegir" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${esc(corto(p.nombre))}">${on ? `<span class="chk">${ICO.check}</span>` : ''}${p.id === SIN_CAPA ? '<span class="nm">Sin capa</span>' : dibujoDe(p)}</button>`; }).join('')}</div>`
      : `<p class="txt2">No tienes otra prenda disponible en ${esc(nomCat(d.k).toLowerCase())}.</p>`}`;
}

function vFavReparar() {
  const d = datosReparar();
  if (!d) { subVista = 'fav-detalle'; return vFavDetalle(); }
  const c = contraste(d.nuevo, caraDe(d.m));
  return cabeza('Reparar look', { a: 'fav-volver-detalle' }) + bloqueReemplazo(d) + `
    <div class="rep-vista">${figDe(d.m, d.nuevo, { falta: d.sigue && d.sigue.k })}<i class="vr"></i>
      <div class="rep-dato">${puntos(coloresDeOutfit(d.m, d.nuevo))}${c ? `<span>${c.dist <= 1 ? ICO.check : ''}Contraste ${c.nombre.toLowerCase()}</span>` : ''}</div></div>
    ${d.sigue
      ? `<button type="button" class="btn prim" data-a="rep-siguiente" ${repEstado.selId ? '' : 'disabled'}>Seguir con ${esc(nomCampo(d.m, d.sigue.k))}</button>`
      : `<button type="button" class="btn prim" data-a="rep-usar-hoy" ${repEstado.selId ? '' : 'disabled'}>Usar hoy</button>
         <button type="button" class="btn soft" data-a="rep-crear-variante" ${repEstado.selId ? '' : 'disabled'}>Guardar variante</button>`}`;
}

const nombreVariante = d => {
  const p = pieza(d.nuevo, d.k);
  return (d.f.nombre || 'Look').split(' y ')[0] + ' y ' + (p && p.id !== SIN_CAPA ? corto(p.nombre).toLowerCase() : 'sin capa');
};
function vFavVariante() {
  const d = datosReparar();
  if (!d) { subVista = 'fav-detalle'; return vFavDetalle(); }
  return cabeza('Crear variante', { a: 'rep-volver' }) + bloqueReemplazo(d) + `
    <div class="rep-vista sola">${figDe(d.m, d.nuevo)}</div>
    <label class="linea-campo"><input type="text" id="var-nombre" value="${esc(repEstado.nombre || nombreVariante(d))}" maxlength="60" aria-label="Nombre de la variante">${ICO.pencil}</label>
    <button type="button" class="btn prim" data-a="rep-guardar-variante" ${repEstado.selId ? '' : 'disabled'}>Guardar variante</button>`;
}

/* Guardar look en favoritos */
function hojaGuardarLook(m, o) {
  abrirHoja('Guardar look', `
    <div class="modal-fig">${figDe(m, o)}</div>
    <label class="linea-campo"><span class="etq">Nombre</span><input type="text" id="gl-nombre" value="${esc(nombreAuto(m, o))}" maxlength="60">${ICO.pencil}</label>
    <label class="linea-campo"><span class="etq">Notas</span><input type="text" id="gl-nota" placeholder="Para salir el sábado">${ICO.pencil}</label>`,
    `<button type="button" class="btn prim" data-a="confirmar-guardar-look" data-m="${m}" data-c="${esc(clave(o))}">${ICO.heart}Guardar en favoritos</button>`);
}

/* Hoja: Cambiar una prenda individual desde OOTD o Armar */
function hojaPieza(ctx, k) {
  const m = ctx === 'armar' ? modo : az.modo;
  const o = ctx === 'armar' ? arm.o : az.actual;
  if (!o) return;
  const fijas = ctx === 'armar' ? arm.fijas.filter(x => x !== k) : fijasHoy(k);
  const alts = alternativas(m, o, k, fijas);
  const fija = (ctx === 'armar' ? arm.fijas : az.fijas).includes(k);
  const cur = pieza(o, k);
  abrirHoja(etiquetaDe(m, k), `
    ${alts.length ? `<div class="grid3">${alts.map(({ p }) =>
      opcion('elegir-alt', '', p.id === SIN_CAPA ? 'Sin capa' : corto(p.nombre), p.id === SIN_CAPA ? ICO.ban : dibujoDe(p), (o[k] || '') === p.id, `data-ctx="${ctx}" data-k="${k}" data-id="${esc(p.id)}"`)).join('')}</div>`
      : `<p class="txt2">No tienes prendas disponibles en ${esc(nomCat(k).toLowerCase())}.</p>`}
    ${cur && !cur.fija ? `<div class="lista mt2">
      <div class="fila">
        <span class="tx"><span class="nm">Fijar ${esc(corto(cur.nombre).toLowerCase())}</span><span class="sub">Se mantiene al cambiar las demás</span></span>
        ${sw('fijar-pieza', fija, `data-ctx="${ctx}" data-k="${k}"`, 'Fijar esta prenda')}
      </div>
      ${ctx === 'hoy' && controla(k) && si(pref.solo_inventario) ? `<button type="button" class="fila" data-a="pausar-pieza" data-k="${k}">
        ${ICO.washer}<span class="tx"><span class="nm">Mandar a lavado</span><span class="sub">Se marca en lavado y sale otro look</span></span>${ICO.chevRight}</button>` : ''}
    </div>` : ''}`);
}

/* ============================================================
   HOJA INFERIOR, TOAST Y RENDER PRINCIPAL
   ============================================================ */
let scrollGuardado = 0, fnConfirmar = null, relojToast = 0, ultimoFoco = null;

function abrirHoja(titulo, cuerpo, pie, accion) {
  const h = $('hoja'), ya = !h.hidden, mismo = ya && $('hoja-titulo') && $('hoja-titulo').textContent === titulo, alto = h.scrollTop;
  if (!ya) ultimoFoco = document.activeElement;
  $('hoja-in').innerHTML = `
    <div class="tope" id="tope">
      <div class="asa"></div>
      <div class="cab">
        <h2 id="hoja-titulo">${esc(titulo)}</h2>
        ${accion || ''}
        <button type="button" class="cerrar" data-a="cerrar" aria-label="Cerrar">${ICO.x}</button>
      </div>
    </div>
    <div class="cuerpo">${cuerpo}</div>
    ${pie ? `<div class="pie">${pie}</div>` : ''}`;
  h.classList.toggle('sube', !ya);
  $('velo').hidden = false;
  h.hidden = false;
  h.scrollTop = mismo ? alto : 0;
  if (!ya) h.focus({ preventScroll: true });
  if (!document.body.classList.contains('bloq')) {
    scrollGuardado = window.scrollY;
    document.body.style.top = (-scrollGuardado) + 'px';
    document.body.classList.add('bloq');
  }
}

function cerrarHoja() {
  const h = $('hoja');
  if (h.hidden) return;
  $('velo').hidden = true;
  $('velo').style.opacity = '';
  h.hidden = true;
  h.style.transform = '';
  fnConfirmar = null;
  if (typeof cerrarCamaraEscaner === 'function') cerrarCamaraEscaner();
  if (document.body.classList.contains('bloq')) {
    document.body.classList.remove('bloq');
    document.body.style.top = '';
    window.scrollTo(0, scrollGuardado);
  }
  devolverFoco(ultimoFoco);
  ultimoFoco = null;
}
/* La pantalla se redibuja completa: el botón equivalente se busca por sus datos */
function devolverFoco(el) {
  if (!el || el === document.body) return;
  if (el.isConnected) { el.focus({ preventScroll: true }); return; }
  if (!el.dataset || !el.dataset.a) return;
  const igualA = [...document.querySelectorAll(`#app [data-a="${el.dataset.a}"]`)].find(x => ['v', 'k', 'id'].every(d => x.dataset[d] === el.dataset[d]));
  if (igualA) igualA.focus({ preventScroll: true });
}

function hojaConfirmar(titulo, mensaje, textoOk, fn) {
  fnConfirmar = fn;
  abrirHoja(titulo, `<p class="txt2">${esc(mensaje)}</p>`,
    `<div class="dos">
      <button class="btn sec" type="button" data-a="cerrar">Cancelar</button>
      <button class="btn prim" type="button" data-a="confirmar-ok">${esc(textoOk || 'Confirmar')}</button>
    </div>`);
}

function toast(msg, ms, accion) {
  const t = $('toast');
  t.innerHTML = '';
  const s = document.createElement('span');
  s.textContent = msg;
  t.appendChild(s);
  if (accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = accion.texto;
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      t.classList.remove('ver');
      clearTimeout(relojToast);
      try { accion.fn(); } catch (err) { console.error(err); }
    });
    t.appendChild(b);
  }
  t.classList.add('ver');
  clearTimeout(relojToast);
  relojToast = setTimeout(() => t.classList.remove('ver'), ms || 2600);
}

/* Tocar el aviso lo quita, para que no estorbe a lo que tiene detrás */
$('toast').addEventListener('click', () => { clearTimeout(relojToast); $('toast').classList.remove('ver'); });

function pintarSync() {
  if (tab === 'perfil' && (subVista === 'perf-sync' || subVista === 'perf-ajustes') && !$('app').hidden) render();
}

let diaPintado = '';
function render() {
  if (!D) return;
  /* Salir de Apariencia sin aplicar deja todo como estaba */
  if (aparDraft && !(tab === 'perfil' && subVista === 'perf-apariencia')) {
    const a = aparDraft.antes; aparDraft = null; aplicarTema(a.tema); if (a.estilo) ponerEstiloPrendas(a.estilo, true); aplicarColor();
  }
  const foco = document.activeElement;
  diaPintado = hoy();
  try {
    document.querySelectorAll('#tabs button').forEach(b => {
      if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.body.classList.toggle('en-ootd', tab === 'hoy' && !subVista);
    document.body.classList.toggle('sin-tabs', tab === 'inventario' && subVista === 'inv-nueva');
    $('pantalla').innerHTML = ({ hoy: vHoy, favoritos: vFavoritos, inventario: vInventario, perfil: vPerfil })[tab]();
    const pie = stickyCtaActual();
    $('sticky-cta').hidden = !pie;
    $('sticky-cta-in').innerHTML = pie;
    document.body.classList.toggle('con-pie', !!pie);
  } catch (e) {
    console.error(e);
    $('sticky-cta').hidden = true;
    $('pantalla').innerHTML = `<div class="vacio"><p class="sub-title">No se pudo mostrar esta vista</p><p class="txt2">Intenta actualizar tus datos.</p><button class="btn prim" type="button" data-a="actualizar">Sincronizar ahora</button></div>`;
  }
  if (foco && !foco.isConnected && $('hoja').hidden) devolverFoco(foco);
}

const irATab = t => {
  if (typeof cerrarCamaraEscaner === 'function') cerrarCamaraEscaner();
  tab = t;
  subVista = '';
  favRecienVariante = false;
  invBannerGuardada = false;
  $('toast').classList.remove('ver');
  render();
  subir();
};

/* ============================================================
   CONTROLADOR DE ACCIONES (EVENT DELEGATION)
   ============================================================ */
const ACC = {
  tab(el) { irATab(el.dataset.v); },
  'ir-sub'(el) {
    if (typeof cerrarCamaraEscaner === 'function') cerrarCamaraEscaner();
    const regresa = el.classList.contains('back-btn');
    if (!regresa) guardarLugar();
    subVista = el.dataset.v || ''; favRecienVariante = false; render();
    if (regresa) volverALugar(); else subir();
  },
  cerrar() { cerrarHoja(); },
  'confirmar-ok'() { const fn = fnConfirmar; cerrarHoja(); if (fn) fn(); },
  actualizar() { actualizar(); },

  /* --- OOTD --- */
  'hoy-modo'(el) {
    const m = el.dataset.v === 'trabajo' ? 'trabajo' : 'normal';
    if (m === az.modo) return;
    az.modo = m; az.actual = null; az.fijas = []; az.nota = ''; azVista = 'trabajo';
    const e = puestos().find(x => x.f === hoy() && x.m === m), o = e && posible(m, deClave(e.c));
    if (o) { az.actual = o; generarCarruselHoy(o); } else sortear();
    az.listo = true;
    render();
  },
  'hoy-dia'(el) { hoyDia = el.dataset.v === 'manana' ? 'manana' : 'hoy'; render(); },
  'az-vista'(el) { azVista = el.dataset.v === 'cambio' ? 'cambio' : 'trabajo'; render(); },
  'hoy-paso'(el) {
    const d = Number(el.dataset.v);
    if (!az.carrusel.length) return;
    const antes = az.actual && clave(az.actual);
    az.nota = '';
    if (d > 0 && az.idx === az.carrusel.length - 1) {
      sortear();
    } else {
      az.idx = (az.idx + d + az.carrusel.length) % az.carrusel.length;
      az.actual = az.carrusel[az.idx];
    }
    if (az.actual && clave(az.actual) === antes) toast('No hay más looks con estos filtros');
    render();
  },
  'hoy-fijar'(el) {
    const k = el.dataset.k, i = az.fijas.indexOf(k);
    if (i >= 0) az.fijas.splice(i, 1); else az.fijas.push(k);
    generarCarruselHoy(az.actual);
    render();
  },
  'hoy-quitar'(el) {
    const k = el.dataset.v;
    if (k === 'estilo') { estiloHoy = ''; guardarEstilos(); }
    else if (k === 'capa') az.capa = reglaDe(pref.azar_capa);
    else if (k === 'solo') ponerPref('solo_inventario', true);
    else az.fijas = az.fijas.filter(x => x !== k);
    az.nota = '';
    /* Quitar un estilo o una prenda fija no invalida el look que ya ves: solo abre las opciones siguientes */
    const cumple = az.actual && (k !== 'capa' || az.capa === 'Cualquiera' || conCapa(az.actual) === (az.capa === 'Con capa'));
    if (cumple) generarCarruselHoy(az.actual); else sortear();
    az.listo = true;
    render();
    const b = document.querySelector('[data-a="hoy-filtros"]');
    if (b) b.focus({ preventScroll: true });
  },
  'hoy-filtros'() { abrirFiltrosLook(); },
  'flt-look-limpiar'() {
    Object.assign(flt, { fijas: [], estilo: '', capa: reglaDe(pref.azar_capa), solo: true });
    hojaFiltrosLook();
  },
  'flt-elegir-fija'() { hojaElegirPrendaFija(); },
  'flt-volver'() { hojaFiltrosLook(); },
  'flt-set-fija'(el) {
    const p = PID[el.dataset.id];
    flt.fijas = p ? [{ k: p.categoria, id: p.id }] : [];
    hojaFiltrosLook();
  },
  'flt-capa'(el) { flt.capa = el.dataset.v; hojaFiltrosLook(); },
  'flt-estilo'(el) { flt.estilo = el.dataset.v; hojaFiltrosLook(); },
  'flt-solo-disp'() { flt.solo = !flt.solo; hojaFiltrosLook(); },
  'flt-aplicar'() {
    if (si(pref.solo_inventario) !== flt.solo) ponerPref('solo_inventario', flt.solo);
    az.capa = flt.capa;
    estiloHoy = flt.estilo;
    guardarEstilos();
    az.fijas = [];
    if (flt.fijas.length) {
      if (!az.actual) sortear();
      if (az.actual) {
        flt.fijas.forEach(f => { if (hay(f.k, f.id)) { az.actual = conPieza(az.actual, f.k, f.id, az.fijas); az.fijas.push(f.k); } });
      }
    }
    cerrarHoja();
    sortear();
    az.listo = true;
    render();
  },

  'hoy-fav-abrir'() {
    if (!az.actual) return;
    const ya = favDe(az.modo, az.actual);
    if (ya) { quitarFav(ya); render(); return; }
    hojaGuardarLook(az.modo, az.actual);
  },
  'hoy-fav-manana'() {
    const e = planDe(manana()), o = e && outfitDePlan(e);
    if (!o) return;
    const ya = favDe(e.m, o);
    if (ya) { quitarFav(ya); render(); return; }
    hojaGuardarLook(e.m, o);
  },
  'confirmar-guardar-look'(el) {
    const m = el.dataset.m === 'trabajo' ? 'trabajo' : 'normal';
    const o = deClave(el.dataset.c);
    const nombre = ($('gl-nombre') && $('gl-nombre').value.trim()) || nombreAuto(m, o);
    const nota = ($('gl-nota') && $('gl-nota').value.trim()) || '';
    if (!favDe(m, o)) nuevoFavorito(m, o, nombre, nota);
    cerrarHoja();
    render();
    toast('Guardado en favoritos');
  },
  'az-aleatorio'() {
    const antes = az.actual && claveVisual(az.actual);
    sortear();
    render();
    if (az.actual && claveVisual(az.actual) === antes) toast('No hay más looks con estos filtros');
  },
  'hoy-apartar-manana'() {
    if (!az.actual) return;
    const planM = planDe(manana());
    if (esPlan(planM, az.modo, az.actual)) { hoyDia = 'manana'; render(); return; }
    const antes = guardarPlan({ f: manana(), m: az.modo, c: clave(az.actual) });
    hoyDia = 'manana';
    render();
    toast('Apartado para mañana', 4500, { texto: 'Deshacer', fn() { guardarPlan(antes); hoyDia = 'hoy'; render(); } });
  },
  'quitar-plan'() {
    const antes = guardarPlan(null);
    hoyDia = 'hoy';
    render();
    toast('Reserva eliminada', 4500, { texto: 'Deshacer', fn() { guardarPlan(antes); hoyDia = 'manana'; render(); } });
  },
  'manana-editar'() {
    const e = planDe(manana()), o = e && outfitDePlan(e);
    if (o) { abrirEnArmar(e.m, o); arm.destino = 'manana'; render(); }
  },
  'manana-cambiar'() {
    const e = planDe(manana());
    if (!e) return;
    const todo = e.m === 'normal' ? PERSONAL : (az.cambio && COMBINADOS.length ? COMBINADOS : TRABAJO);
    const v = claveVisual(deClave(e.c)), pool = alContraste(todo, e.m).pool.filter(o => claveVisual(o) !== v);
    if (!pool.length) { toast('No hay otro look disponible para mañana'); return; }
    guardarPlan({ f: manana(), m: e.m, c: clave(elegirConPeso(pool, e.m)) });
    render();
    toast('Look de mañana cambiado', 4500, { texto: 'Deshacer', fn() { guardarPlan(e); render(); } });
  },

  /* --- ARMAR Y COMPARAR --- */
  'abrir-armar'() { abrirEnArmar(az.modo, az.actual, az.fijas); },
  'armar-vista'(el) { armarVista = el.dataset.v === 'cambio' ? 'cambio' : 'trabajo'; render(); },
  'arm-step'(el) {
    const k = el.dataset.k, d = Number(el.dataset.v), ops = opcionesRiel(k);
    if (!ops.length || !arm.o) return;
    const idx = Math.max(0, ops.findIndex(p => p.id === arm.o[k]));
    const next = ops[(idx + d + ops.length) % ops.length];
    arm.o = conPieza(arm.o, k, next.id, arm.fijas);
    render();
  },
  'arm-pick'(el) {
    if (!arm.o) return;
    arm.o = conPieza(arm.o, el.dataset.k, el.dataset.id, arm.fijas);
    render();
  },
  'arm-fijar'(el) {
    const k = el.dataset.k, i = arm.fijas.indexOf(k);
    if (i >= 0) arm.fijas.splice(i, 1); else arm.fijas.push(k);
    render();
  },
  'arm-azar'() {
    const pool = conFijas(modo === 'normal' ? PERSONAL : COMBINADOS.concat(TRABAJO), arm.o, arm.fijas);
    if (!pool.length) { toast('No hay otra combinación con las prendas fijas.'); return; }
    const v = claveVisual(arm.o), otros = pool.filter(o => claveVisual(o) !== v);
    if (!otros.length) { toast('No hay otra combinación con las prendas fijas.'); return; }
    arm.o = elegirConPeso(otros, modo);
    render();
  },
  'armar-fav'() {
    if (!arm.o) return;
    const ya = favDe(modo, arm.o);
    if (ya) { quitarFav(ya); render(); return; }
    hojaGuardarLook(modo, arm.o);
  },
  'armar-guardar'() { if (arm.o && !favDe(modo, arm.o)) hojaGuardarLook(modo, arm.o); },
  'arm-usar'() {
    if (!arm.o) return;
    llevarAHoy(modo, arm.o, arm.fijas);
    irATab('hoy');
  },
  'arm-manana'() {
    if (!arm.o) return;
    guardarPlan({ f: manana(), m: modo, c: clave(arm.o) });
    hoyDia = 'manana';
    irATab('hoy');
    toast('Look de mañana guardado');
  },
  'cmp-volver'() { subVista = cmp.desde; render(); subir(); },
  'arm-comparar'() { abrirComparar(modo, arm.o, arm.fijas); },
  'cmp-sel'(el) { cmp.sel = el.dataset.v === 'a' ? 'a' : 'b'; render(); },
  'cmp-otra'() {
    /* El look elegido se queda y cambia el otro */
    const otro = cmp.sel === 'a' ? 'b' : 'a';
    const n = generarLookB(cmp.modo, cmp[cmp.sel], cmp.fijas, cmp[otro]);
    if (claveVisual(n) === claveVisual(cmp[otro]) || claveVisual(n) === claveVisual(cmp[cmp.sel])) { toast('No hay más opciones con las prendas fijas'); return; }
    cmp[otro] = n;
    render();
  },
  'cmp-elegir'() {
    const o = cmp.sel === 'a' ? cmp.a : cmp.b;
    if (cmp.destino === 'manana') { /* venías de editar el look de mañana: ahí se guarda */
      const antes = guardarPlan({ f: manana(), m: cmp.modo, c: clave(o) });
      hoyDia = 'manana';
      irATab('hoy');
      toast('Look de mañana guardado', 4500, { texto: 'Deshacer', fn() { guardarPlan(antes); render(); } });
      return;
    }
    llevarAHoy(cmp.modo, o, cmp.fijas);
    subVista = '';
    render();
    subir();
    toast('Look elegido en OOTD');
  },

  /* --- CAMBIAR PIEZA --- */
  pieza(el) { hojaPieza(el.dataset.ctx, el.dataset.k); },
  'elegir-alt'(el) {
    const ctx = el.dataset.ctx, k = el.dataset.k, id = el.dataset.id;
    if (ctx === 'armar') {
      arm.o = conPieza(arm.o, k, id, arm.fijas);
    } else {
      az.actual = conPieza(az.actual, k, id, fijasHoy(k));
      if (az.carrusel[az.idx]) az.carrusel[az.idx] = az.actual;
      /* Poner una capa con «Sin capa» activo (o al revés) quita ese filtro, para que no se contradigan */
      const regla = reglaDe(pref.azar_capa);
      if (k === 'capa' && az.capa !== regla && az.capa !== 'Cualquiera' && conCapa(az.actual) !== (az.capa === 'Con capa')) {
        toast('Se quitó el filtro «' + az.capa + '»');
        az.capa = regla;
      }
    }
    cerrarHoja();
    render();
  },
  'fijar-pieza'(el) {
    const list = el.dataset.ctx === 'armar' ? arm.fijas : az.fijas;
    const k = el.dataset.k, i = list.indexOf(k);
    if (i >= 0) list.splice(i, 1); else list.push(k);
    el.setAttribute('aria-checked', String(i < 0));
    if (el.dataset.ctx === 'hoy') generarCarruselHoy(az.actual);
    render();
  },
  'pausar-pieza'(el) {
    const k = el.dataset.k, p = az.actual && az.actual[k] ? IDX[k][az.actual[k]] : null;
    if (!p) return;
    cambiarPrenda(p, { disponible: false });
    az.fijas = az.fijas.filter(x => x !== k);
    cerrarHoja();
    sortear();
    render();
    toast(corto(p.nombre) + ' marcada en lavado', 4500, { texto: 'Deshacer', fn() { cambiarPrenda(p, { disponible: true }); render(); } });
  },

  /* --- FAVORITOS Y REPARAR --- */
  'fav-buscar-abrir'() {
    favBuscando = !favBuscando;
    favBuscar = '';
    render();
    if (favBuscando) $('fav-buscar').focus();
  },
  'fav-menu'() {
    const lista = (a, ops, actual) => `<div class="lista">${ops.map(([v, t]) =>
      `<button type="button" class="fila" data-a="${a}" data-v="${v}" aria-pressed="${v === actual}"><span class="tx"><span class="nm">${t}</span></span>${v === actual ? ICO.check : ''}</button>`).join('')}</div>`;
    abrirHoja('Ordenar y filtrar', `<h3 class="sec-title">Mostrar</h3>${lista('fav-modo', [['', 'Todos'], ['normal', 'Diario'], ['trabajo', 'Trabajo']], favModo)}
      <h3 class="sec-title">Ordenar por</h3>${lista('fav-orden', [['recientes', 'Más recientes'], ['usados', 'Más usados']], favOrden)}`);
  },
  'fav-filtro'(el) { favFiltro = el.dataset.v; render(); },
  'fav-modo'(el) { favModo = el.dataset.v; cerrarHoja(); render(); },
  'fav-orden'(el) { favOrden = el.dataset.v; cerrarHoja(); render(); },
  'fav-esperar'(el) { ponerEspera(el.dataset.id, !enEspera(el.dataset.id)); render(); },
  'fav-ver-listo'(el) { ponerEspera(el.dataset.id, false); favActivoId = el.dataset.id; favRecienVariante = false; tab = 'favoritos'; subVista = 'fav-detalle'; render(); subir(); },
  'fav-quitar-hoy'(el) {
    const f = favPorId(el.dataset.id), e = f && puestoHoy(modoDeFav(f), outfitDeFav(f));
    if (e) { deshacerPuesto({ e }); render(); toast('Desmarcado'); }
  },
  'fav-abrir'(el) { guardarLugar(); favActivoId = el.dataset.id; favRecienVariante = false; subVista = 'fav-detalle'; render(); subir(); },
  'fav-quitar-grid'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (f) { quitarFav(f); render(); }
  },
  'fav-borrar'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (f) { quitarFav(f); subVista = ''; render(); volverALugar(); }
  },
  'fav-editar-notas'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (!f) return;
    abrirHoja('Editar look', `
      <label class="campo"><span>Nombre</span><input type="text" id="ef-nombre" value="${esc(f.nombre || '')}"></label>
      <label class="campo"><span>Notas</span><textarea id="ef-nota">${esc(f.nota || '')}</textarea></label>`,
      `<button type="button" class="btn prim" data-a="fav-guardar-notas" data-id="${esc(f.id)}">Guardar</button>`);
  },
  'fav-guardar-notas'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (!f) return;
    const cambios = {}, nombre = $('ef-nombre').value.trim(), nota = $('ef-nota').value.trim();
    if (nombre) cambios.nombre = nombre;
    cambios.nota = nota;
    Object.assign(f, cambios);
    encolar({ action: 'favorito.update', id: f.id, cambios });
    cerrarHoja();
    render();
    toast('Cambios guardados');
  },
  'fav-usado'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (!f) return;
    const m = modoDeFav(f), o = outfitDeFav(f);
    const r = ponerseHoy(m, o);
    llevarAHoy(m, o);
    render();
    if (r) toast('Look marcado para hoy', 4000, { texto: 'Deshacer', fn() { deshacerPuesto(r); render(); } });
  },
  'fav-manana'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (!f) return;
    const m = modoDeFav(f), o = outfitDeFav(f);
    if (esPlan(planDe(manana()), m, o)) { guardarPlan(null); render(); toast('Quitado de mañana'); return; }
    guardarPlan({ f: manana(), m, c: clave(o) });
    render();
    toast('Apartado para mañana');
  },
  'fav-iniciar-reparar'(el) {
    const f = favPorId(el.dataset.id), fc = f && faltaCampoDe(outfitDeFav(f));
    if (!fc) return;
    repEstado = { favId: f.id, k: fc.k, selId: null, base: null, nombre: '' };
    subVista = 'fav-reparar';
    render();
    subir();
  },
  'fav-volver-detalle'() { subVista = 'fav-detalle'; render(); subir(); },
  'rep-elegir'(el) { repEstado.selId = el.dataset.id; repEstado.nombre = ''; render(); },
  'rep-siguiente'() {
    const d = datosReparar();
    if (!d || !d.sigue) return;
    repEstado = { favId: d.f.id, k: d.sigue.k, selId: null, base: d.nuevo, nombre: '' };
    render();
    subir();
  },
  'rep-usar-hoy'() {
    const d = datosReparar();
    if (!d || !repEstado.selId) return;
    const r = ponerseHoy(d.m, d.nuevo);
    llevarAHoy(d.m, d.nuevo);
    irATab('hoy');
    if (r) toast('Look reparado y marcado para hoy', 4500, { texto: 'Deshacer', fn() { deshacerPuesto(r); render(); } });
  },
  'rep-crear-variante'() { repEstado.nombre = ''; subVista = 'fav-variante'; render(); subir(); },
  'rep-volver'() { subVista = 'fav-reparar'; render(); subir(); },
  'rep-guardar-variante'() {
    const d = datosReparar();
    if (!d || !repEstado.selId) return;
    const ya = favDe(d.m, d.nuevo);
    if (ya) { favActivoId = ya.id; favRecienVariante = false; subVista = 'fav-detalle'; render(); subir(); toast('Ya tenías ese look en favoritos'); return; }
    const nuevo = nuevoFavorito(d.m, d.nuevo, $('var-nombre').value.trim() || nombreVariante(d), d.f.nota || '');
    guardarVarianteOrigen(nuevo.id, d.f.id);
    favActivoId = nuevo.id;
    favRecienVariante = true;
    subVista = 'fav-detalle';
    render();
    subir();
  }
};

function nuevoFavorito(m, o, nombre, nota) {
  const f = { id: 'fav-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: hoy(), nombre, modo: m, nota, usos: 0, ultimo_uso: '' };
  CAMPOS.forEach(k => { f[k] = o[k] || ''; });
  D.favoritos.push(f);
  encolar({ action: 'favorito.add', favorito: f });
  return f;
}

function quitarFav(f) {
  const i = D.favoritos.indexOf(f);
  if (i < 0) return;
  D.favoritos.splice(i, 1);
  encolar({ action: 'favorito.delete', id: f.id });
  toast('Quitado de favoritos', 4500, {
    texto: 'Deshacer',
    fn() {
      if (D.favoritos.indexOf(f) < 0) {
        D.favoritos.splice(Math.min(i, D.favoritos.length), 0, f);
        encolar({ action: 'favorito.add', favorito: f });
      }
      render();
    }
  });
}

/* Fusionar acciones de Inventario, Wizard y Perfil (definidas en views-wardrobe.js) */
if (typeof ACC_WARDROBE === 'object') Object.assign(ACC, ACC_WARDROBE);

/* Listeners globales */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { irATab(t.dataset.tab); return; }
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = ACC[el.dataset.a];
  if (!fn) return;
  try { fn(el, e); }
  catch (err) { console.error(err); toast('No se pudo completar esa acción.'); }
});

/* Al escribir o mover el selector de color solo se actualiza lo necesario:
   redibujar toda la pantalla cerraría el teclado o el selector del iPhone */
function redibujarCon(id) {
  const y = window.scrollY, v = $(id), pos = v && v.type !== 'color' ? v.selectionStart : null;
  render();
  window.scrollTo(0, y);
  const n = $(id);
  if (n && pos != null) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (_) {} }
}
const PAR_COLOR = { 'ed-color': 'ed-hex', 'ed-hex': 'ed-color', 'ed-color2': 'ed-hex2', 'ed-hex2': 'ed-color2' };
document.addEventListener('input', e => {
  const el = e.target, v = el.value;
  if (el.dataset && el.dataset.scanTol) {
    if (typeof actualizarToleranciaEscaner === 'function') actualizarToleranciaEscaner(el.dataset.scanTol, v);
    return;
  }
  if (el.id === 'fav-buscar') { favBuscar = v; $('fav-lista').innerHTML = listaFavoritos(); return; }
  if (el.id === 'inv-buscar') { invBuscar = v; $('inv-lista').innerHTML = listaInventario(); return; }
  if (el.id === 'wiz-buscar-tipo' && wiz) { wiz.buscarTipo = v; $('wiz-tipos').innerHTML = tiposWizard(); return; }
  if (el.id === 'wiz-nombre-in' && wiz) { wiz.nombre = v; return; }
  if (el.id === 'var-nombre') { repEstado.nombre = v; return; }
  if (el.id === 'pr-hex-in' && hexOk(v.trim())) { probarHex = v.trim().toUpperCase(); redibujarCon(el.id); return; }
  if (el.id === 'wiz-hex-in' && wiz && hexOk(v.trim())) { wiz.hex = v.trim().toUpperCase(); wiz.colorNombre = ''; redibujarCon(el.id); return; }
  const par = PAR_COLOR[el.id] && $(PAR_COLOR[el.id]);
  if (par && hexOk(v.trim())) par.value = el.type === 'color' ? v.toUpperCase() : v.trim().toLowerCase();
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'pr-foto' || el.id === 'wiz-foto' || el.id === 'det-foto') { leerFoto(el.files && el.files[0], el.id.split('-')[0]); el.value = ''; return; }
  if (el.id === 'pr-color-in') { probarHex = el.value.toUpperCase(); render(); return; }
  if (el.id === 'wiz-color-in' && wiz) { wiz.hex = el.value.toUpperCase(); wiz.colorNombre = ''; render(); return; }
  if (el.id === 'wiz-color2-in' && wiz) { wiz.hex2 = el.value.toUpperCase(); cerrarHoja(); render(); return; }
  if (el.id === 'inv-cat-sel') { invFiltros.cat = el.value; render(); return; }
  if (el.id === 'inv-est-sel') { invFiltros.estampado = el.value; render(); return; }
  if (el.id === 'ed-estampado') { const w = $('ed-hex2-wrap'); if (w) w.hidden = !el.value; return; }
  const cEl = el.closest('[data-c]');
  if (cEl && cEl.dataset.c === 'perfil') { ponerPref(cEl.dataset.k, cEl.value); render(); }
});
document.addEventListener('paste', e => {
  if (typeof manejarPasteEscaner === 'function') manejarPasteEscaner(e);
});

document.addEventListener('keydown', e => {
  const h = $('hoja');
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (h.hidden) return;
  if (e.key === 'Escape') { e.preventDefault(); cerrarHoja(); return; }
  if (e.key !== 'Tab') return;
  const f = [...h.querySelectorAll('button,input,select,textarea')].filter(x => !x.disabled && x.offsetParent);
  if (!f.length) return;
  const a = document.activeElement;
  if (e.shiftKey && (a === f[0] || a === h)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

/* Deslizar de lado: otro look en OOTD u otra prenda en Armar. Las flechas hacen lo mismo. */
(function deslizar() {
  let el = null, x0 = 0, y0 = 0, dx = 0, lateral = false;
  const mover = () => el && el.querySelector('.con-candados, .r-centro');
  const soltar = () => { const m = mover(); if (m) { m.style.transition = 'transform .18s ease'; m.style.transform = ''; } el = null; lateral = false; dx = 0; };
  $('pantalla').addEventListener('touchstart', e => {
    const t = e.target.closest('#hoy-stage, .riel');
    if (!t || e.touches.length !== 1 || e.touches[0].clientX < 24) return;
    el = t; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lateral = false;
  }, { passive: true });
  $('pantalla').addEventListener('touchmove', e => {
    if (!el) return;
    if (e.touches.length !== 1) { soltar(); return; }
    dx = e.touches[0].clientX - x0;
    const dy = e.touches[0].clientY - y0;
    if (!lateral) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { el = null; return; }
      if (Math.abs(dx) < 10) return;
      lateral = true;
    }
    const m = mover(); if (m) { m.style.transition = 'none'; m.style.transform = `translateX(${dx * .8}px)`; }
  }, { passive: true });
  $('pantalla').addEventListener('touchend', () => {
    if (!el) return;
    const d = lateral && Math.abs(dx) > 56 ? (dx < 0 ? 1 : -1) : 0, b = d && el.querySelector(`[data-a="${el.dataset.riel ? 'arm-step' : 'hoy-paso'}"][data-v="${d}"]`);
    soltar();
    if (b) b.click();
  });
  $('pantalla').addEventListener('touchcancel', soltar);
})();

/* Bajar la hoja con el dedo también la cierra */
(function arrastreHoja() {
  const h = $('hoja'); let y0 = null, dy = 0, t0 = 0;
  const soltar = () => { if (dy > 0) { h.style.transition = 'transform .2s ease'; setTimeout(() => { h.style.transition = ''; }, 220); } h.style.transform = ''; $('velo').style.opacity = ''; y0 = null; dy = 0; };
  h.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || !e.target.closest('.tope') || e.target.closest('button')) return;
    y0 = e.touches[0].clientY; t0 = e.timeStamp; dy = 0;
  }, { passive: true });
  h.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    e.preventDefault();
    h.style.transform = `translateY(${dy}px)`;
    $('velo').style.opacity = Math.max(.25, 1 - dy / h.offsetHeight).toFixed(2);
  }, { passive: false });
  h.addEventListener('touchend', e => { if (y0 == null) return; if (dy > 110 || (dy > 45 && dy / Math.max(1, e.timeStamp - t0) > .6)) { y0 = null; dy = 0; cerrarHoja(); } else soltar(); });
  h.addEventListener('touchcancel', soltar);
})();

$('velo').addEventListener('click', cerrarHoja);

/* Setup / conexión inicial */
function mostrarApp() { $('setup').hidden = true; $('app').hidden = false; render(); }
function mostrarSetup(puedeCancelar) {
  cerrarHoja();
  $('app').hidden = true;
  $('setup').hidden = false;
  $('setup-url').value = API || '';
  $('setup-err').textContent = '';
  $('setup-cancel').hidden = !puedeCancelar;
  subir();
}
function preferenciasIniciales() {
  modo = pref.modo_inicial === 'Trabajo' ? 'trabajo' : 'normal';
  az.modo = modo;
  sincronizarAzar();
}

async function conectar(forzar) {
  const url = $('setup-url').value.trim(), err = $('setup-err'), b = $('setup-ok');
  if (!/^https?:\/\/\S+$/.test(url)) { err.textContent = 'Pega la URL completa (empieza con https://script.google.com/).'; return; }
  if (/docs\.google\.com|\/edit(\?|#|$)/.test(url)) { err.textContent = 'Necesitas la URL de la aplicación web que termina en /exec.'; return; }
  if (/\/dev(\?|$)/.test(url)) { err.textContent = 'La URL de prueba (/dev) solo funciona con tu sesión de Google. Usa la que termina en /exec.'; return; }
  if (forzar !== true && API && url !== API && cola.length && !isDemoMode) {
    hojaConfirmar('Cambiar de hoja', `Tienes ${plural(cola.length, 'cambio sin enviar', 'cambios sin enviar')} a la hoja anterior. Si cambias de URL se descartan.`, 'Cambiar', () => conectar(true));
    return;
  }
  b.disabled = true; b.textContent = 'Conectando…'; err.textContent = '';
  try {
    const d = await apiLeer(url, 'load');
    if (!datosValidos(d)) throw new Error((d && d.error) || 'NO_JSON');
    if (isDemoMode) { isDemoMode = false; const c = ls.get(K.cola); cola = Array.isArray(c) ? c : []; }
    if (url !== API) { cola = []; ls.set(K.cola, cola); }
    API = url; ls.set(K.url, API);
    usarDatos(d);
    preferenciasIniciales();
    mostrarApp();
    toast('Conectado a tu hoja');
  } catch (e) {
    err.textContent = textoError(e);
  } finally {
    b.disabled = false; b.textContent = 'Conectar';
  }
}

function activarDemo() {
  isDemoMode = true;
  cola = [];
  usarDatos(crearDemoMenswear());
  preferenciasIniciales();
  mostrarApp();
}

$('setup-ok').addEventListener('click', () => conectar());
$('setup-url').addEventListener('keydown', e => { if (e.key === 'Enter') conectar(); });
$('setup-cancel').addEventListener('click', mostrarApp);
$('setup-demo').addEventListener('click', activarDemo);
const reintentar = () => { if (D && autoSync && cola.length && navigator.onLine !== false) vaciar(); };
window.addEventListener('online', reintentar);
setInterval(() => { if (!document.hidden) reintentar(); }, 30000);
/* Si la copia del teléfono tiene más de 30 minutos, trae la hoja al abrir o volver a la app */
function autoActualizar() {
  if (!autoSync || isDemoMode || !API || !D || cargando || navigator.onLine === false || document.hidden) return;
  if (D.cuando && Date.now() - D.cuando < 30 * 60 * 1000) return;
  actualizar(true);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !D || $('app').hidden) return;
  if (diaPintado !== hoy() && $('hoja').hidden) render(); /* cambió el día */
  reintentar();
  autoActualizar();
});

/* Arranque */
(function arrancar() {
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1') { activarDemo(); return; }
  if (!API) { mostrarSetup(false); return; }
  const copia = ls.get(K.datos);
  if (datosValidos(copia)) {
    try {
      D = normalizar(copia);
      construir();
      preferenciasIniciales();
      mostrarApp();
      reintentar();
      autoActualizar();
      return;
    } catch (e) { console.error(e); D = null; }
  }
  $('setup').hidden = true;
  $('app').hidden = false;
  $('pantalla').innerHTML = '<div class="vacio" style="margin-top:20vh"><p class="sub-title">Cargando tu guardarropa…</p></div>';
  apiLeer(API, 'load').then(d => {
    if (!datosValidos(d)) throw new Error((d && d.error) || 'NO_JSON');
    usarDatos(d);
    preferenciasIniciales();
    render();
  }).catch(e => {
    mostrarSetup(false);
    $('setup-err').textContent = textoError(e);
  });
})();

if (typeof cargarFotosLocales === 'function') {
  cargarFotosLocales().then(n => { if (n && !$('app').hidden) render(); });
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

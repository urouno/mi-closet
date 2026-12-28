'use strict';
/* ============================================================
   MI CLÓSET — PANTALLAS HOY, ARMAR, COMPARAR, FAVORITOS + REPARAR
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

let arm = { o: null, fijas: [], hist: [], base: null };
let armarVista = 'trabajo';

let cmp = { a: null, b: null, sel: 'b', modo: 'normal', fijas: [] };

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
let favFiltro = 'todos'; // 'todos' | 'disp' | 'normal' | 'trabajo'
let favOrden = 'recientes'; // 'recientes' | 'usados'
let favActivoId = null;
let favRecienVariante = false;
let repEstado = { favId: null, k: null, selId: null };

/* Estado de Inventario y Wizard */
let invBuscar = '';
let invCatAbierta = '';
let invPrendaId = null;
let invBannerGuardada = false;
let invFiltros = { cat: '', familia: '', estado: '', estampado: '' };
let wiz = null;

/* Estado de Perfil */
let perfSel = null;
let probarHex = '#781C32';
let probarHex2 = '';
let probarEst = '';
let combosTab = 'combinar'; // 'combinar' | 'evitar'
let aparDraft = { tema: temaApp, accent: ACENTO_DEFAULT };

/* Helpers de dominio */
const subir = () => window.scrollTo(0, 0);
const nomCat = k => CAT[k] ? CAT[k].nombre : ({ superior: 'Parte superior', capa: 'Capas', pantalon: 'Pantalones', zapatos: 'Calzado', cinturon: 'Cinturones', accesorios: 'Accesorios', trabajo: 'Trabajo' }[k] || k);
const etiquetaDe = (m, k) => k === 'trabajo' ? 'Playera de trabajo' : k === 'superior' && m === 'trabajo' ? 'Playera de cambio' : nomCat(k);
const NOM_CAMPO = { trabajo: 'playera de trabajo', superior: 'parte superior', pantalon: 'pantalón', zapatos: 'calzado', cinturon: 'cinturón', capa: 'capa', accesorios: 'accesorios' };
const nomCampo = (m, k) => k === 'superior' && m === 'trabajo' ? 'playera de cambio' : NOM_CAMPO[k] || k;
const poolDe = (m, o) => m === 'normal' ? PERSONAL : (o && o.superior ? COMBINADOS : TRABAJO);
const outfitDeFav = f => { const o = {}; CAMPOS.forEach(k => { o[k] = f[k] || null; }); return o; };
const modoDeFav = f => f.modo === 'trabajo' ? 'trabajo' : 'normal';
const favDe = (m, o) => (D && D.favoritos || []).find(f => modoDeFav(f) === m && clave(outfitDeFav(f)) === clave(o));
const usos = f => Number(f.usos) || 0;
const reglaDe = v => v === 'Sin capa' ? 'Sin capa' : v === 'Cualquiera' ? 'Cualquiera' : 'Con capa';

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
  if (previo && previo.m === m && previo.c === clave(o)) return null;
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
   LÓGICA DE HOY Y ARMAR
   ============================================================ */
function sincronizarAzar() {
  az.cambio = prefSi('trabajo_con_cambio');
  az.capa = reglaDe(pref.azar_capa);
}
function revalidar() { arm.hist = []; arm.base = null; }
function conservarOutfitHoy() {
  const o = az.actual;
  az.listo = false;
  if (!o) return;
  const ig = posible(az.modo, o);
  if (ig) { az.actual = ig; az.listo = true; }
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
    if (f.length) pool = az.capa === 'Con capa' ? sinDejarFuera(f, pool, () => 0) : f;
  }
  if (estiloHoy) {
    const f = porEstilo(pool, m, estiloHoy);
    if (f.length) pool = f;
    else if (pool.length) nota = 'No hay looks con estilo ' + ESTILO[estiloHoy].nombre.toLowerCase() + ' para estos filtros; mostramos otra opción.';
  }
  const k = alContraste(pool, m);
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

function llevarAHoy(m, o) {
  az.modo = m;
  az.actual = o;
  az.fijas = [];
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
  revalidar();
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
  cmp = { a: Object.assign({}, lookA), b, sel: 'b', modo: m, fijas: f };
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
   PANTALLA 1: HOY (Y VISTA RESERVADA DE MAÑANA)
   ============================================================ */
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

  /* Vista "Mañana" (Mockup 4, pantalla 4) */
  if (hoyDia === 'manana' && outfitPlanM) {
    const m = planM.m, o = outfitPlanM;
    const g = k => o[k] ? IDX[k][o[k]] : null;
    const fav = favDe(m, o);
    const arribaK = m === 'trabajo' ? 'trabajo' : 'superior';
    return `
      <header class="topbar">
        <h1 class="page-title">Hoy</h1>
        <button type="button" class="icon-btn ${fav ? 'activo' : ''}" data-a="hoy-fav-manana" aria-label="${fav ? 'En favoritos' : 'Guardar en favoritos'}">${fav ? ICO.heartFill : ICO.heart}</button>
      </header>
      <div class="seg" role="group" aria-label="Día">
        <button type="button" data-a="hoy-dia" data-v="hoy" aria-pressed="false">Hoy</button>
        <button type="button" data-a="hoy-dia" data-v="manana" aria-pressed="true">Mañana</button>
      </div>
      <div class="banner acc">${ICO.calendar}<span>Apartado para mañana</span></div>
      <section class="hoy-stage">
        ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'))}
      </section>
      <div class="inline-pair">
        <button type="button" class="inline-action" data-a="manana-editar">${ICO.pencil}<span>Editar</span></button>
        <button type="button" class="inline-action" data-a="manana-cambiar">${ICO.refresh}<span>Cambiar</span></button>
      </div>
      <div class="mt2">
        <button type="button" class="btn ${fav ? 'hecho' : 'prim'}" data-a="hoy-fav-manana">${fav ? ICO.check + 'Guardado en favoritos' : 'Guardar en favoritos'}</button>
        <button type="button" class="btn-link-center mt1" data-a="quitar-plan">Quitar reserva</button>
      </div>`;
  }

  /* Vista principal "Hoy" (Mockup 1, pantalla 1) */
  const m = az.modo, o = az.actual;
  const tieneFiltros = !!(az.fijas.length || estiloHoy || az.capa !== reglaDe(pref.azar_capa) || !si(pref.solo_inventario));
  const topSeg = outfitPlanM
    ? `<div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center">
         <div class="seg" role="group" aria-label="Modo del look">
           <button type="button" data-a="hoy-modo" data-v="normal" aria-pressed="${m === 'normal'}">Diario</button>
           <button type="button" data-a="hoy-modo" data-v="trabajo" aria-pressed="${m === 'trabajo'}">Trabajo</button>
         </div>
         <button type="button" class="chip acc" data-a="hoy-dia" data-v="manana" style="min-height:42px;padding:0 12px;border-radius:13px">${ICO.calendar}<span>Mañana</span></button>
       </div>`
    : `<div class="seg" role="group" aria-label="Modo del look">
         <button type="button" data-a="hoy-modo" data-v="normal" aria-pressed="${m === 'normal'}">Diario</button>
         <button type="button" data-a="hoy-modo" data-v="trabajo" aria-pressed="${m === 'trabajo'}">Trabajo</button>
       </div>`;

  if (!o) {
    return `
      <header class="topbar">
        <h1 class="page-title">Hoy</h1>
        <button type="button" class="icon-btn ${tieneFiltros ? 'activo' : ''}" data-a="hoy-filtros" aria-label="Filtros del look">${ICO.sliders}</button>
      </header>
      ${topSeg}
      <div class="vacio">
        ${ICO.hanger}
        <p class="sub-title">Sin combinaciones disponibles</p>
        <p class="txt2">Ajusta tus filtros o marca más prendas como disponibles en tu inventario.</p>
        <button type="button" class="btn prim" data-a="tab" data-v="inventario">Ir al inventario</button>
      </div>`;
  }

  const g = k => o[k] ? IDX[k][o[k]] : null;
  const dual = m === 'trabajo' && !!o.superior;
  const arribaK = dual && azVista === 'cambio' ? 'superior' : caraDe(m);
  const fav = favDe(m, o);
  const puesto = puestoHoy(m, o);
  const esMan = esPlan(planM, m, o);
  const c = contraste(o, arribaK);
  const est = ESTILO[estiloDe(o, m)];
  const lockTop = az.fijas.includes(arribaK);
  const lockPant = az.fijas.includes('pantalon');

  const piezasKeys = [arribaK, 'capa', 'pantalon', 'zapatos', 'cinturon', 'accesorios'];
  const dotsHtml = az.carrusel.length > 1
    ? `<div class="hoy-pager">
         <button type="button" class="pager-arrow" data-a="hoy-paso" data-v="-1" aria-label="Look anterior">${ICO.chevLeft}</button>
         <div class="pager-dots">${az.carrusel.map((_, i) => `<button type="button" data-a="hoy-ir" data-v="${i}" aria-current="${i === az.idx}" aria-label="Opción ${i + 1}"></button>`).join('')}</div>
         <button type="button" class="pager-arrow" data-a="hoy-paso" data-v="1" aria-label="Siguiente look">${ICO.chevRight}</button>
       </div>` : '';

  return `
    <header class="topbar">
      <h1 class="page-title">Hoy</h1>
      <button type="button" class="icon-btn ${tieneFiltros ? 'activo' : ''}" data-a="hoy-filtros" aria-label="Filtros del look">
        ${ICO.sliders}${tieneFiltros ? '<i class="dot-ind"></i>' : ''}
      </button>
    </header>
    ${topSeg}
    ${dual ? `<div class="moment-bar"><div class="seg compact" role="group" aria-label="Momento del día">
      <button type="button" data-a="az-vista" data-v="trabajo" aria-pressed="${azVista !== 'cambio'}">Trabajo</button>
      <button type="button" data-a="az-vista" data-v="cambio" aria-pressed="${azVista === 'cambio'}">Después</button>
    </div></div>` : ''}
    <section class="hoy-stage" aria-label="Look sugerido">
      <button type="button" class="heart-fab" data-a="hoy-fav-abrir" aria-pressed="${!!fav}" aria-label="${fav ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${ICO.heart}</button>
      <button type="button" class="lock-fab lock-top" data-a="hoy-fijar" data-k="${arribaK}" aria-pressed="${lockTop}" aria-label="${lockTop ? 'Soltar parte superior' : 'Fijar parte superior'}">${lockTop ? ICO.lock : ICO.unlock}</button>
      <button type="button" class="lock-fab lock-pant" data-a="hoy-fijar" data-k="pantalon" aria-pressed="${lockPant}" aria-label="${lockPant ? 'Soltar pantalón' : 'Fijar pantalón'}">${lockPant ? ICO.lock : ICO.unlock}</button>
      <div class="fig-tap" data-a="pieza" data-ctx="hoy" data-k="${arribaK}">
        ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'))}
      </div>
      ${dotsHtml}
    </section>

    <div class="hoy-pieces-strip" aria-label="Prendas del look">
      ${piezasKeys.map(k => {
        const p = g(k);
        if (!p) return '';
        const locked = az.fijas.includes(k);
        const dot = hexOk(p.hex) ? `<i class="dot-c" style="${fill(p)}"></i>` : '';
        return `<button type="button" class="piece-pill ${locked ? 'locked' : ''}" data-a="pieza" data-ctx="hoy" data-k="${k}">
          ${dot}<span>${esc(p.id === SIN_CAPA ? 'Sin capa' : corto(p.nombre))}</span>
        </button>`;
      }).join('')}
    </div>

    <div class="hoy-meta-row">
      ${est ? `<span class="chip">${esc(est.nombre)}</span>` : ''}
      ${c ? `<span class="chip ${c.dist === 0 ? 'ok' : ''}">Contraste ${c.nombre.toLowerCase()}</span>` : ''}
      ${az.nota ? `<span class="nota" style="width:100%;text-align:center">${esc(az.nota)}</span>` : ''}
    </div>

    <div class="inline-pair">
      <button type="button" class="inline-action" data-a="abrir-armar">${ICO.hanger}<span>Armar</span></button>
      <button type="button" class="inline-action" data-a="abrir-comparar">${ICO.compare}<span>Comparar</span></button>
    </div>

    <div class="mt1">
      ${puesto
        ? `<button type="button" class="btn hecho" data-a="az-quitar-puesto">${ICO.check}Puesto hoy</button>`
        : `<button type="button" class="btn prim" data-a="az-puesto">Usar hoy</button>`}
      <button type="button" class="btn-link-center mt1" data-a="hoy-apartar-manana">
        ${ICO.calendar}<span>${esMan ? 'Apartado para mañana (ver)' : 'Apartar para mañana'}</span>
      </button>
    </div>`;
}

/* ============================================================
   FILTROS DEL LOOK (Hoja inferior — Mockup 4, pantalla 1)
   ============================================================ */
function hojaFiltrosLook() {
  const m = az.modo, o = az.actual;
  const fijaK = az.fijas[0] || '';
  const fijaP = fijaK && o && o[fijaK] ? IDX[fijaK][o[fijaK]] : null;
  const estilosMostrar = [
    { id: '', nombre: 'Cualquiera', sub: 'Todas las fórmulas', hex: '#1F564D', cat: 'superior', nom: 'Playera' },
    { id: 'neutra', nombre: 'Clásico / Neutro', sub: 'Tonos neutros', hex: '#233349', cat: 'capa', nom: 'Saco marino' },
    { id: 'acento', nombre: 'Casual con acento', sub: '2 neutros + color', hex: '#781C32', cat: 'superior', nom: 'Playera' },
    { id: 'mono', nombre: 'Monocromático', sub: 'Tono sobre tono', hex: '#5C6F4C', cat: 'superior', nom: 'Suéter' },
    { id: 'analoga', nombre: 'Análogo', sub: 'Tonos vecinos', hex: '#1F5560', cat: 'superior', nom: 'Polo' },
    { id: 'complementaria', nombre: 'Contraste vivo', sub: 'Complementario', hex: '#B9874E', cat: 'capa', nom: 'Chamarra' }
  ];
  abrirHoja('Filtros del look', `
    <div style="display:flex;justify-content:flex-end;margin-top:-6px">
      <button type="button" class="text-btn" data-a="flt-look-limpiar">Limpiar</button>
    </div>
    <span class="sec-title">Prenda fija</span>
    <div class="lista mt1">
      <button type="button" class="fila" data-a="flt-elegir-fija">
        ${fijaP ? `<span style="width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;--u:.26px">${dibujoDe(fijaP)}</span>` : `<span class="fi neut">${ICO.lock}</span>`}
        <span class="tx">
          <span class="nm">${fijaP ? esc(corto(fijaP.nombre)) : 'Ninguna prenda fija'}</span>
          <span class="sub">${fijaP ? 'Bloqueada al generar looks' : 'Toca para fijar una prenda de tu clóset'}</span>
        </span>
        <span class="flecha">›</span>
      </button>
    </div>

    <span class="sec-title mt2" style="display:block">Modo</span>
    <div class="seg mt1" role="group" aria-label="Modo de look">
      <button type="button" data-a="flt-modo" data-v="normal" aria-pressed="${m === 'normal'}">Diario</button>
      <button type="button" data-a="flt-modo" data-v="trabajo" aria-pressed="${m === 'trabajo'}">Trabajo</button>
    </div>

    <span class="sec-title mt2" style="display:block">Capas</span>
    <div class="seg mt1" role="group" aria-label="Capas">
      <button type="button" data-a="flt-capa" data-v="Sin capa" aria-pressed="${az.capa === 'Sin capa'}">Sin capa</button>
      <button type="button" data-a="flt-capa" data-v="Con capa" aria-pressed="${az.capa === 'Con capa'}">Con capa</button>
      <button type="button" data-a="flt-capa" data-v="Cualquiera" aria-pressed="${az.capa === 'Cualquiera'}">Cualquiera</button>
    </div>

    <span class="sec-title mt2" style="display:block">Estilo de color</span>
    <div class="wiz-grid2">
      ${estilosMostrar.map(e => {
        const on = estiloHoy === e.id;
        const sample = { categoria: e.cat, nombre: e.nom, hex: e.hex };
        return `<button type="button" class="wiz-opt compact" data-a="flt-estilo" data-v="${e.id}" aria-pressed="${on}">
          ${on ? `<span class="w-chk">${ICO.check}</span>` : ''}
          <span class="w-art">${dibujoDe(sample)}</span>
          <span class="w-nm">${esc(e.nombre)}</span>
        </button>`;
      }).join('')}
    </div>

    <div class="lista mt2">
      <div class="fila">
        <span class="tx"><span class="nm">Solo disponibles</span><span class="sub">Excluye prendas en lavado o por comprar</span></span>
        ${sw('flt-solo-disp', si(pref.solo_inventario), '', 'Solo disponibles')}
      </div>
    </div>`,
    `<button type="button" class="btn prim" data-a="flt-aplicar">Aplicar filtros</button>`);
}

function hojaElegirPrendaFija() {
  const mias = D.prendas.filter(p => !p.fija && hay(p.categoria, p.id) && ['superior', 'pantalon', 'capa', 'zapatos', 'trabajo'].includes(p.categoria));
  abrirHoja('Elegir prenda fija', `
    <div class="lista mb2">
      <button type="button" class="fila" data-a="flt-set-fija" data-id="">
        <span class="fi neut">${ICO.unlock}</span>
        <span class="tx"><span class="nm">Sin prenda fija</span><span class="sub">Combinar libremente</span></span>
      </button>
    </div>
    <ul class="ops mt2">
      ${mias.map(p => `<li><button type="button" class="op" data-a="flt-set-fija" data-id="${esc(p.id)}" aria-pressed="${az.fijas.includes(p.categoria) && az.actual && az.actual[p.categoria] === p.id}">
        <span class="dibujo">${dibujoDe(p)}</span>
        <span class="nm">${esc(corto(p.nombre))}</span>
        <span class="sub">${esc(nomCat(p.categoria))}</span>
      </button></li>`).join('')}
    </ul>`);
}

/* ============================================================
   ARMAR (CARRUSEL INTERACTIVO MASCULINO — Mockup 4, pantalla 2)
   ============================================================ */
function vArmar() {
  asegurarArmar();
  const o = arm.o;
  const fav = o && favDe(modo, o);
  const topBar = `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Hoy</span></button>
      </div>
      <div class="topbar-center">Armar</div>
      <button type="button" class="icon-btn ${fav ? 'activo' : ''}" data-a="armar-fav" aria-label="Guardar en favoritos">${fav ? ICO.heartFill : ICO.heart}</button>
    </header>`;

  if (!o) {
    return topBar + `<div class="vacio">${ICO.hanger}<p class="sub-title">No hay prendas suficientes</p><p class="txt2">Marca al menos una prenda superior, un pantalón y un calzado en Inventario.</p></div>`;
  }

  const arribaK = claveArriba();
  const g = k => o[k] ? IDX[k][o[k]] : null;
  const c = contraste(o, arribaK);
  const cols = coloresDeOutfit(modo, o);

  const filaCarrusel = (k, extraCls) => {
    const ops = opcionesRiel(k);
    const actualId = o[k];
    const idx = Math.max(0, ops.findIndex(p => p.id === actualId));
    const cur = ops[idx] || g(k);
    const prev = ops.length > 1 ? ops[(idx - 1 + ops.length) % ops.length] : null;
    const next = ops.length > 1 ? ops[(idx + 1) % ops.length] : null;
    const fija = arm.fijas.includes(k);
    const nTipo = DE_CAT[k];
    const dots = ops.length > 1 ? ops.slice(0, 6).map((_, i) => `<i style="display:inline-block;width:${i === idx % 6 ? 14 : 6}px;height:6px;border-radius:99px;background:${i === idx % 6 ? 'var(--acc)' : 'var(--line2)'}"></i>`).join('') : '';

    return `<div class="carousel-row ${extraCls || ''}">
      ${ops.length > 1 ? `<button type="button" class="c-arrow izq" data-a="arm-step" data-k="${k}" data-v="-1" aria-label="Anterior ${esc(nomCampo(modo, k))}">${ICO.chevLeft}</button>` : ''}
      <div class="carousel-track">
        ${prev ? `<button type="button" class="c-side" data-a="arm-pick" data-k="${k}" data-id="${esc(prev.id)}" aria-label="${esc(prev.nombre)}">${dib(nTipo, prev)}</button>` : ''}
        <div class="c-main">
          <button type="button" data-a="pieza" data-ctx="armar" data-k="${k}" aria-label="Elegir ${esc(nomCampo(modo, k))}">${dib(nTipo, cur)}</button>
          <button type="button" class="c-lock" data-a="arm-fijar" data-k="${k}" aria-pressed="${fija}" aria-label="${fija ? 'Soltar' : 'Fijar'}">${fija ? ICO.lock : ICO.unlock}</button>
        </div>
        ${next ? `<button type="button" class="c-side" data-a="arm-pick" data-k="${k}" data-id="${esc(next.id)}" aria-label="${esc(next.nombre)}">${dib(nTipo, next)}</button>` : ''}
      </div>
      ${ops.length > 1 ? `<button type="button" class="c-arrow der" data-a="arm-step" data-k="${k}" data-v="1" aria-label="Siguiente ${esc(nomCampo(modo, k))}">${ICO.chevRight}</button>` : ''}
      <div class="c-foot">
        <span class="c-label">${cur ? esc(corto(cur.nombre)) : ''}</span>
        ${dots ? `<span style="display:inline-flex;gap:4px;align-items:center">${dots}</span>` : ''}
      </div>
    </div>`;
  };

  return topBar + `
    ${modo === 'trabajo' ? `<div class="moment-bar" style="margin-bottom:8px"><div class="seg compact" role="group" aria-label="Momento">
      <button type="button" data-a="armar-vista" data-v="trabajo" aria-pressed="${armarVista === 'trabajo'}">Trabajo</button>
      <button type="button" data-a="armar-vista" data-v="cambio" aria-pressed="${armarVista === 'cambio'}">Después</button>
    </div></div>` : ''}
    <section class="armar-studio" aria-label="Probador interactivo">
      ${filaCarrusel(arribaK, 'top-row')}
      ${filaCarrusel('pantalon', 'pant-row')}
      ${filaCarrusel('zapatos', 'shoe-row')}
    </section>

    <div class="armar-extras">
      ${[['capa', 'Capa'], ['cinturon', 'Cinturón'], ['accesorios', 'Accesorios']].map(([k, lbl]) => {
        const p = g(k);
        const dotStyle = p && hexOk(p.hex) ? fill(p) : 'background:var(--stage)';
        return `<button type="button" class="extra-cell" data-a="pieza" data-ctx="armar" data-k="${k}">
          <i class="dot-c" style="${dotStyle}"></i>
          <span class="tx"><span class="etq">${lbl}</span><span class="nm">${p ? esc(p.id === SIN_CAPA ? 'Sin capa' : corto(p.nombre)) : '—'}</span></span>
        </button>`;
      }).join('')}
    </div>

    <div class="harmony-bar">
      <span class="dots-row">${cols.map(h => `<i class="dot-c" style="background:${h}"></i>`).join('')}</span>
      <span style="color:var(--ink2)">${c ? 'Contraste ' + c.nombre.toLowerCase() : 'Armonía lista'}</span>
      <span class="${c && c.dist <= 1 ? 'ok-tx' : 'warn-tx'}" style="display:inline-flex;align-items:center;gap:4px">
        ${c && c.dist <= 1 ? ICO.checkSm + 'Ideal para ti' : 'Alternativo'}
      </span>
    </div>

    <div style="display:grid;grid-template-columns:auto 1fr;gap:8px;margin-top:12px">
      <button type="button" class="btn sec chico" data-a="arm-azar" aria-label="Sorpréndeme">${ICO.refresh}<span>Azar</span></button>
      <button type="button" class="btn prim" data-a="arm-comparar">Comparar</button>
    </div>`;
}

/* ============================================================
   COMPARAR LOOK A vs LOOK B (Mockup 4, pantalla 3)
   ============================================================ */
function vComparar() {
  if (!cmp.a || !cmp.b) { subVista = ''; return vHoy(); }
  const m = cmp.modo;
  const arribaK = caraDe(m);
  const eleg = cmp.sel === 'a' ? cmp.a : cmp.b;
  const c = contraste(eleg, arribaK);
  const est = ESTILO[estiloDe(eleg, m)];
  const fijaK = cmp.fijas[0];
  const fijaP = fijaK && cmp.a[fijaK] ? IDX[fijaK][cmp.a[fijaK]] : null;

  const renderLado = (lado, o, label) => {
    const g = k => o[k] ? IDX[k][o[k]] : null;
    const cols = coloresDeOutfit(m, o);
    const on = cmp.sel === lado;
    return `<button type="button" class="cmp-card" data-a="cmp-sel" data-v="${lado}" aria-pressed="${on}">
      ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), { sinAcc: true })}
      <div class="cmp-radio-row">
        <span class="dots-row">${cols.map(h => `<i class="dot-c" style="background:${h}"></i>`).join('')}</span>
        <span class="radio-label"><i class="radio-ring"></i>${label}</span>
      </div>
    </button>`;
  };

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Volver</span></button>
      </div>
      <div class="topbar-center">Comparar</div>
      <span style="width:40px"></span>
    </header>
    ${fijaP ? `<div class="banner neut" style="justify-content:flex-start">${ICO.lock}<span>${esc(corto(fijaP.nombre))} fija</span></div>` : ''}
    <div class="cmp-grid">
      ${renderLado('a', cmp.a, 'Look A')}
      ${renderLado('b', cmp.b, 'Look B')}
    </div>
    <div class="banner neut mt2">
      <span>${c ? 'Contraste ' + c.nombre.toLowerCase() : ''}${est ? ' · ' + esc(est.nombre) : ''}</span>
    </div>
    <div class="mt2">
      <button type="button" class="btn prim" data-a="cmp-elegir">Elegir ${cmp.sel === 'a' ? 'look A' : 'look B'}</button>
      <button type="button" class="btn-link-center mt1" data-a="cmp-otra">Ver otra opción</button>
    </div>`;
}

/* ============================================================
   PANTALLA 2: FAVORITOS + DETALLE + REPARAR LOOK
   ============================================================ */
function faltaCampoDe(o) {
  for (const k of CAMPOS) {
    const id = o[k];
    if (!id || id === SIN_CAPA) continue;
    if (!IDX[k] || !IDX[k][id]) return { k, texto: 'Prenda eliminada', borrada: true, tipo: 'borrada' };
    if (si(pref.solo_inventario) && !laTengo(k, id)) {
      const p = IDX[k][id];
      return { k, p, texto: p.tengo ? 'En lavado' : 'Por comprar', tipo: p.tengo ? 'lavado' : 'comprar' };
    }
  }
  return null;
}

function vFavoritos() {
  if (subVista === 'fav-detalle') return vFavDetalle();
  if (subVista === 'fav-reparar') return vFavReparar();

  const todos = (D.favoritos || []).slice().reverse();
  let lista = todos.filter(f => {
    const m = modoDeFav(f), o = outfitDeFav(f);
    if (favFiltro === 'disp' && faltaCampoDe(o)) return false;
    if (favFiltro === 'normal' && m !== 'normal') return false;
    if (favFiltro === 'trabajo' && m !== 'trabajo') return false;
    if (favBuscar.trim()) {
      const q = sinAcentos(favBuscar);
      const nombres = CAMPOS.map(k => o[k] && IDX[k][o[k]] ? IDX[k][o[k]].nombre : '').join(' ');
      return sinAcentos((f.nombre || '') + ' ' + (f.nota || '') + ' ' + nombres).includes(q);
    }
    return true;
  });
  if (favOrden === 'usados') lista.sort((a, b) => usos(b) - usos(a));

  return `
    <header class="topbar">
      <h1 class="page-title">Favoritos</h1>
      <button type="button" class="icon-btn ${favFiltro !== 'todos' || favOrden !== 'recientes' ? 'activo' : ''}" data-a="fav-menu" aria-label="Opciones de favoritos">${ICO.dots}</button>
    </header>
    <div class="search-bar">
      <span class="s-ico">${ICO.search}</span>
      <input type="search" id="fav-buscar" value="${esc(favBuscar)}" placeholder="Buscar looks" autocomplete="off" aria-label="Buscar looks">
      ${favBuscar ? `<button type="button" class="s-btn" data-a="fav-buscar-limpiar" aria-label="Limpiar búsqueda">${ICO.x}</button>` : ''}
    </div>
    ${favFiltro !== 'todos' ? `<div class="mt1"><button type="button" class="chip acc" data-a="fav-filtro" data-v="todos">Filtro: ${favFiltro === 'disp' ? 'Disponibles' : favFiltro === 'trabajo' ? 'Trabajo' : 'Diario'} ✕</button></div>` : ''}
    ${!lista.length
      ? `<div class="vacio">${ICO.heart}<p class="sub-title">${todos.length ? 'Sin resultados' : 'Aún no tienes favoritos'}</p><p class="txt2">${todos.length ? 'Prueba con otro término o quita el filtro.' : 'Guarda tus mejores combinaciones tocando el corazón en Hoy o Armar.'}</p>${!todos.length ? '<button type="button" class="btn prim" data-a="tab" data-v="hoy">Explorar looks</button>' : ''}</div>`
      : `<div class="fav-grid">${lista.map(f => {
          const m = modoDeFav(f), o = outfitDeFav(f), falta = faltaCampoDe(o);
          const g = k => o[k] ? IDX[k][o[k]] : null;
          const arribaK = caraDe(m);
          return `<article class="fav-card">
            <button type="button" class="fav-thumb" data-a="fav-abrir" data-id="${esc(f.id)}">
              ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), { falta: falta ? falta.k : '' })}
            </button>
            <button type="button" class="fav-heart" data-a="fav-quitar-grid" data-id="${esc(f.id)}" aria-label="Quitar de favoritos">${ICO.heartFill}</button>
            <button type="button" style="text-align:left" data-a="fav-abrir" data-id="${esc(f.id)}">
              <span class="fav-name">${esc(f.nombre || 'Look guardado')}</span>
              ${falta
                ? `<span class="fav-meta warn">${falta.tipo === 'lavado' ? ICO.washer : ICO.bag}<span>${esc(falta.texto)}</span></span>`
                : `<span class="fav-meta">${m === 'trabajo' ? 'Trabajo · ' : ''}${usos(f) ? 'Usado ' + plural(usos(f), 'vez', 'veces') : 'Disponible'}</span>`}
            </button>
          </article>`;
        }).join('')}</div>`}`;
}

function vFavDetalle() {
  const f = D.favoritos.find(x => String(x.id) === String(favActivoId));
  if (!f) { subVista = ''; return vFavoritos(); }
  const m = modoDeFav(f), o = outfitDeFav(f), falta = faltaCampoDe(o);
  const g = k => o[k] ? IDX[k][o[k]] : null;
  const arribaK = caraDe(m);
  const yaHoy = !!puestoHoy(m, o);
  const esMan = esPlan(planDe(manana()), m, o);
  const origId = origenDeVariante(f.id);
  const origFav = origId ? D.favoritos.find(x => String(x.id) === String(origId)) : null;

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Favoritos</span></button>
      </div>
      <button type="button" class="icon-btn activo" data-a="fav-borrar" data-id="${esc(f.id)}" aria-label="Quitar de favoritos">${ICO.heartFill}</button>
    </header>
    <h1 class="page-title">${esc(f.nombre || 'Look guardado')}</h1>
    ${favRecienVariante ? `<div class="banner acc">${ICO.checkCircle}<span>Variante guardada</span></div>` : ''}

    <section class="hoy-stage" style="min-height:310px">
      ${falta && falta.tipo === 'lavado' ? `<span class="wash-badge-fab" style="top:54%;left:18%" aria-hidden="true">${ICO.washer}</span>` : ''}
      ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), { falta: falta ? falta.k : '' })}
    </section>

    ${falta ? `<div class="banner warn">${falta.tipo === 'lavado' ? ICO.washer : ICO.bag}<span>${esc(nomCat(falta.k))}: ${esc(falta.texto.toLowerCase())}</span></div>` : ''}

    ${origFav ? (() => {
      const oo = outfitDeFav(origFav), om = modoDeFav(origFav), og = k => oo[k] ? IDX[k][oo[k]] : null;
      return `<div class="lista mt2"><button type="button" class="fila" data-a="fav-abrir" data-id="${esc(origFav.id)}">
        <span class="orig-mini">${figura(og(caraDe(om)), og('capa'), og('cinturon'), og('pantalon'), og('zapatos'), og('accesorios'), { sinAcc: true })}</span>
        <span class="tx"><span class="nm">Look original</span><span class="sub">${esc(origFav.nombre)}</span></span>
        <span class="flecha">›</span>
      </button></div>`;
    })() : ''}

    <div class="lista mt2">
      <button type="button" class="fila" data-a="fav-editar-notas" data-id="${esc(f.id)}">
        <span class="tx">
          <span class="sub" style="margin:0">Notas</span>
          <span class="nm" style="font-weight:500">${f.nota ? esc(f.nota) : 'Agregar una nota para este look…'}</span>
        </span>
        <span style="color:var(--acc)">${ICO.pencil}</span>
      </button>
    </div>

    <div class="mt3">
      ${falta
        ? `<button type="button" class="btn prim" data-a="fav-iniciar-reparar" data-id="${esc(f.id)}">${ICO.wand}<span>Reparar look</span></button>`
        : `${yaHoy
            ? `<button type="button" class="btn hecho" disabled>${ICO.check}Usado hoy</button>`
            : `<button type="button" class="btn prim" data-a="fav-usado" data-id="${esc(f.id)}">${ICO.check}Usar hoy</button>`}
           <button type="button" class="btn-link-center mt1" data-a="fav-manana" data-id="${esc(f.id)}">${ICO.calendar}<span>${esMan ? 'Apartado para mañana ✓' : 'Apartar para mañana'}</span></button>`}
    </div>`;
}

/* Reparar look (Mockup 5, pantalla 3) */
function vFavReparar() {
  const f = D.favoritos.find(x => String(x.id) === String(repEstado.favId));
  if (!f) { subVista = ''; return vFavoritos(); }
  const m = modoDeFav(f), o = outfitDeFav(f), falta = faltaCampoDe(o);
  const k = repEstado.k || (falta && falta.k);
  if (!k) { subVista = 'fav-detalle'; return vFavDetalle(); }

  const rota = o[k] ? IDX[k][o[k]] : null;
  const cands = alternativas(m, o, k, CAMPOS.filter(x => x !== k && x !== 'cinturon' && x !== 'accesorios'))
    .filter(x => x.p.id !== o[k] && (!x.p.fija || k === 'capa'))
    .slice(0, 6);
  if (!repEstado.selId || !cands.some(c => c.p.id === repEstado.selId)) {
    repEstado.selId = cands[0] ? cands[0].p.id : null;
  }
  const reparado = repEstado.selId ? conPieza(o, k, repEstado.selId, []) : o;
  const g = campo => reparado[campo] ? IDX[campo][reparado[campo]] : null;
  const arribaK = caraDe(m);

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="fav-volver-detalle">${ICO.chevLeft}<span>Volver</span></button>
      </div>
      <div class="topbar-center">Reparar look</div>
      <span style="width:40px"></span>
    </header>

    <div class="rep-broken mt1">
      <div class="rep-mini">${rota ? dibujoDe(rota) : ''}</div>
      <span class="fi warn" style="width:32px;height:32px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--warn-bg);color:var(--warn)">${falta && falta.tipo === 'lavado' ? ICO.washer : ICO.bag}</span>
      <div class="tx">
        <span class="nm" style="display:block;font-weight:700">${rota ? esc(rota.nombre) : esc(nomCat(k))}</span>
        <span class="sub" style="display:block;font-size:13px;color:var(--ink3)">${falta ? esc(falta.texto) : 'No disponible'}</span>
      </div>
    </div>

    <h2 class="sec-title mt3">Elige otra prenda</h2>
    ${cands.length
      ? `<div class="rep-grid">${cands.map(({ p }) => {
          const on = repEstado.selId === p.id;
          return `<button type="button" class="rep-opt" data-a="rep-elegir" data-id="${esc(p.id)}" aria-pressed="${on}">
            ${on ? `<span class="check-badge">${ICO.check}</span>` : ''}
            <span class="rep-d">${dibujoDe(p)}</span>
            <span class="rep-nm">${esc(corto(p.nombre))}</span>
          </button>`;
        }).join('')}</div>`
      : `<p class="txt2 mt2">No tienes otra prenda disponible en ${esc(nomCat(k).toLowerCase())}.</p>`}

    <div class="rep-preview mt2">
      ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'))}
    </div>

    <div class="mt2">
      <button type="button" class="btn prim" data-a="rep-usar-hoy" ${repEstado.selId ? '' : 'disabled'}>Usar hoy</button>
      <button type="button" class="btn-link-center mt1" data-a="rep-guardar-variante" ${repEstado.selId ? '' : 'disabled'}>Guardar variante</button>
    </div>`;
}

/* Hoja: Guardar look en favoritos (Mockup 5, pantalla 1) */
function hojaGuardarLook(m, o) {
  const g = k => o[k] ? IDX[k][o[k]] : null;
  const arribaK = caraDe(m);
  const sugNombre = nombreAuto(m, o);
  abrirHoja('Guardar look', `
    <div class="modal-fig" style="display:flex;justify-content:center;padding:8px 0 4px">
      ${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'))}
    </div>
    <label class="campo">
      <span>Nombre</span>
      <input type="text" id="gl-nombre" value="${esc(sugNombre)}" placeholder="Ej. Café y vino">
    </label>
    <label class="campo">
      <span>Notas</span>
      <textarea id="gl-nota" placeholder="Ej. Para salir el sábado o junta casual."></textarea>
    </label>`,
    `<button type="button" class="btn prim" data-a="confirmar-guardar-look" data-m="${m}" data-c="${esc(clave(o))}">${ICO.heart}<span>Guardar en favoritos</span></button>`);
}

/* Hoja: Cambiar una prenda individual desde Hoy o Armar */
function hojaPieza(ctx, k) {
  const m = ctx === 'armar' ? modo : az.modo;
  const o = ctx === 'armar' ? arm.o : az.actual;
  if (!o) return;
  const fijas = ctx === 'armar' ? arm.fijas.filter(x => x !== k) : fijasHoy(k);
  const alts = alternativas(m, o, k, fijas);
  const fija = (ctx === 'armar' ? arm.fijas : az.fijas).includes(k);
  const cur = o[k] ? IDX[k][o[k]] : null;
  abrirHoja(etiquetaDe(m, k), `
    <ul class="ops">
      ${alts.map(({ p }) => {
        const on = (o[k] || '') === p.id;
        return `<li><button type="button" class="op" data-a="elegir-alt" data-ctx="${ctx}" data-k="${k}" data-id="${esc(p.id)}" aria-pressed="${on}">
          <span class="dibujo">${dibujoDe(p)}</span>
          <span class="nm">${esc(corto(p.nombre))}</span>
          <span class="sub">${on ? 'Actual' : ''}</span>
        </button></li>`;
      }).join('')}
    </ul>
    ${cur && !cur.fija ? `<div class="lista mt2">
      <div class="fila">
        <span class="tx"><span class="nm">Fijar ${esc(corto(cur.nombre).toLowerCase())}</span><span class="sub">Se mantiene al cambiar las demás prendas</span></span>
        ${sw('fijar-pieza', fija, `data-ctx="${ctx}" data-k="${k}"`, 'Fijar esta prenda')}
      </div>
      ${ctx === 'hoy' && controla(k) && si(pref.solo_inventario) ? `<button type="button" class="fila" data-a="pausar-pieza" data-k="${k}">
        <span class="fi warn">${ICO.washer}</span>
        <span class="tx"><span class="nm">Mandar a lavado</span><span class="sub">Pasa a en lavado y genera otro look</span></span>
        <span class="flecha">›</span>
      </button>` : ''}
    </div>` : ''}`);
}

/* ============================================================
   HOJA INFERIOR, TOAST Y RENDER PRINCIPAL
   ============================================================ */
let scrollGuardado = 0, fnConfirmar = null, relojToast = 0;

function abrirHoja(titulo, cuerpo, pie) {
  const h = $('hoja'), ya = !h.hidden;
  $('hoja-in').innerHTML = `
    <div class="tope" id="tope">
      <div class="asa"></div>
      <div class="cab">
        <h2 id="hoja-titulo">${esc(titulo)}</h2>
        <button type="button" class="icon-btn" data-a="cerrar" aria-label="Cerrar">${ICO.x}</button>
      </div>
    </div>
    <div class="cuerpo">${cuerpo}</div>
    ${pie ? `<div class="pie">${pie}</div>` : ''}`;
  h.classList.toggle('sube', !ya);
  $('velo').hidden = false;
  h.hidden = false;
  h.scrollTop = 0;
  if (!document.body.classList.contains('bloq')) {
    scrollGuardado = window.scrollY;
    document.body.style.top = (-scrollGuardado) + 'px';
    document.body.classList.add('bloq');
  }
}

function cerrarHoja() {
  $('velo').hidden = true;
  $('hoja').hidden = true;
  fnConfirmar = null;
  if (document.body.classList.contains('bloq')) {
    document.body.classList.remove('bloq');
    document.body.style.top = '';
    window.scrollTo(0, scrollGuardado);
  }
}

function hojaConfirmar(titulo, mensaje, textoOk, fn) {
  fnConfirmar = fn;
  abrirHoja(titulo, `<p class="txt2">${esc(mensaje)}</p>`,
    `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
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

function pintarSync() {
  if (tab === 'perfil' && subVista === 'perf-sync') render();
}

function render() {
  if (!D) return;
  try {
    document.querySelectorAll('#tabs button').forEach(b => {
      if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    const ocultarTabs = subVista === 'inv-nueva' || subVista === 'inv-filtros' || subVista === 'perf-probar' || subVista === 'perf-apariencia' || subVista === 'perf-sync';
    document.body.classList.toggle('sin-tabs', ocultarTabs);

    const pantalla = $('pantalla');
    const html = ({
      hoy: vHoy,
      favoritos: vFavoritos,
      inventario: vInventario,
      perfil: vPerfil
    })[tab]();
    pantalla.innerHTML = html;

    const cta = $('sticky-cta'), ctaIn = $('sticky-cta-in');
    const stickyHtml = typeof stickyCtaActual === 'function' ? stickyCtaActual() : '';
    cta.hidden = !stickyHtml;
    ctaIn.innerHTML = stickyHtml || '';
  } catch (e) {
    console.error(e);
    $('pantalla').innerHTML = `<div class="vacio"><p class="sub-title">No se pudo mostrar esta vista</p><p class="txt2">Intenta actualizar tus datos.</p><button class="btn prim" type="button" data-a="actualizar">Sincronizar ahora</button></div>`;
  }
}

const irATab = t => {
  tab = t;
  subVista = '';
  favRecienVariante = false;
  $('toast').classList.remove('ver');
  render();
  subir();
};

/* ============================================================
   CONTROLADOR DE ACCIONES (EVENT DELEGATION)
   ============================================================ */
const ACC = {
  tab(el) { irATab(el.dataset.v); },
  'ir-sub'(el) { subVista = el.dataset.v || ''; favRecienVariante = false; render(); subir(); },
  cerrar() { cerrarHoja(); },
  'confirmar-ok'() { const fn = fnConfirmar; cerrarHoja(); if (fn) fn(); },
  actualizar() { actualizar(); },

  /* --- HOY --- */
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
    if (!az.carrusel.length) return;
    const d = Number(el.dataset.v);
    if (d > 0 && az.idx === az.carrusel.length - 1) {
      sortear();
    } else {
      az.idx = (az.idx + d + az.carrusel.length) % az.carrusel.length;
      az.actual = az.carrusel[az.idx];
    }
    render();
  },
  'hoy-ir'(el) {
    const i = Number(el.dataset.v);
    if (az.carrusel[i]) { az.idx = i; az.actual = az.carrusel[i]; render(); }
  },
  'hoy-fijar'(el) {
    const k = el.dataset.k, i = az.fijas.indexOf(k);
    if (i >= 0) az.fijas.splice(i, 1); else az.fijas.push(k);
    generarCarruselHoy(az.actual);
    render();
  },
  'hoy-filtros'() { hojaFiltrosLook(); },
  'flt-look-limpiar'() {
    az.fijas = []; estiloHoy = ''; az.capa = reglaDe(pref.azar_capa); guardarEstilos();
    if (!si(pref.solo_inventario)) ponerPref('solo_inventario', true);
    hojaFiltrosLook();
  },
  'flt-elegir-fija'() { hojaElegirPrendaFija(); },
  'flt-set-fija'(el) {
    const id = el.dataset.id;
    if (!id) { az.fijas = []; hojaFiltrosLook(); return; }
    const p = PID[id];
    if (p) {
      az.fijas = [p.categoria];
      if (az.actual) az.actual = conPieza(az.actual, p.categoria, p.id, az.fijas);
    }
    hojaFiltrosLook();
  },
  'flt-modo'(el) { az.modo = el.dataset.v === 'trabajo' ? 'trabajo' : 'normal'; hojaFiltrosLook(); },
  'flt-capa'(el) { az.capa = el.dataset.v; hojaFiltrosLook(); },
  'flt-estilo'(el) { estiloHoy = el.dataset.v; guardarEstilos(); hojaFiltrosLook(); },
  'flt-solo-disp'() { ponerPref('solo_inventario', !si(pref.solo_inventario)); hojaFiltrosLook(); },
  'flt-aplicar'() { cerrarHoja(); sortear(); az.listo = true; render(); },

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
    const f = { id: 'fav-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: hoy(), nombre, modo: m, nota, usos: 0, ultimo_uso: '' };
    CAMPOS.forEach(k => { f[k] = o[k] || ''; });
    D.favoritos.push(f);
    encolar({ action: 'favorito.add', favorito: f });
    cerrarHoja();
    render();
    toast('Guardado en favoritos');
  },
  'az-puesto'() {
    if (!az.actual) return;
    const r = ponerseHoy(az.modo, az.actual);
    render();
    toast('Look marcado para hoy', 4000, { texto: 'Deshacer', fn() { deshacerPuesto(r); render(); } });
  },
  'az-quitar-puesto'() {
    const e = puestoHoy(az.modo, az.actual);
    if (!e) return;
    deshacerPuesto({ e });
    render();
    toast('Desmarcado');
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
    if (o) abrirEnArmar(e.m, o);
  },
  'manana-cambiar'() {
    const e = planDe(manana());
    const m = e ? e.m : az.modo;
    const pool = m === 'normal' ? PERSONAL : TRABAJO;
    if (!pool.length) return;
    const nuevo = elegirConPeso(pool, m);
    guardarPlan({ f: manana(), m, c: clave(nuevo) });
    render();
    toast('Look de mañana actualizado');
  },

  /* --- ARMAR Y COMPARAR --- */
  'abrir-armar'() { abrirEnArmar(az.modo, az.actual, az.fijas); },
  'abrir-comparar'() { abrirComparar(az.modo, az.actual, az.fijas); },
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
    arm.o = elegirConPeso(pool, modo);
    render();
  },
  'armar-fav'() {
    if (!arm.o) return;
    const ya = favDe(modo, arm.o);
    if (ya) { quitarFav(ya); render(); return; }
    hojaGuardarLook(modo, arm.o);
  },
  'arm-comparar'() { abrirComparar(modo, arm.o, arm.fijas); },
  'cmp-sel'(el) { cmp.sel = el.dataset.v === 'a' ? 'a' : 'b'; render(); },
  'cmp-otra'() {
    cmp.b = generarLookB(cmp.modo, cmp.a, cmp.fijas, cmp.b);
    cmp.sel = 'b';
    render();
  },
  'cmp-elegir'() {
    const o = cmp.sel === 'a' ? cmp.a : cmp.b;
    llevarAHoy(cmp.modo, o);
    subVista = '';
    render();
    subir();
    toast('Look seleccionado para hoy');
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
    }
    cerrarHoja();
    render();
  },
  'fijar-pieza'(el) {
    const list = el.dataset.ctx === 'armar' ? arm.fijas : az.fijas;
    const k = el.dataset.k, i = list.indexOf(k);
    if (i >= 0) list.splice(i, 1); else list.push(k);
    el.setAttribute('aria-checked', String(i < 0));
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
  'fav-buscar-limpiar'() { favBuscar = ''; render(); },
  'fav-menu'() {
    abrirHoja('Ordenar y filtrar', `
      <span class="etq">Filtrar</span>
      <div class="lista mt1">
        ${[['todos', 'Todos los looks'], ['disp', 'Solo disponibles'], ['normal', 'Diario'], ['trabajo', 'Trabajo']].map(([v, t]) =>
          `<button type="button" class="fila" data-a="fav-filtro" data-v="${v}"><span class="tx"><span class="nm">${t}</span></span>${favFiltro === v ? `<span style="color:var(--acc)">${ICO.check}</span>` : ''}</button>`).join('')}
      </div>
      <span class="etq mt2">Ordenar por</span>
      <div class="lista mt1">
        ${[['recientes', 'Más recientes'], ['usados', 'Más usados']].map(([v, t]) =>
          `<button type="button" class="fila" data-a="fav-orden" data-v="${v}"><span class="tx"><span class="nm">${t}</span></span>${favOrden === v ? `<span style="color:var(--acc)">${ICO.check}</span>` : ''}</button>`).join('')}
      </div>`);
  },
  'fav-filtro'(el) { favFiltro = el.dataset.v; cerrarHoja(); render(); },
  'fav-orden'(el) { favOrden = el.dataset.v; cerrarHoja(); render(); },
  'fav-abrir'(el) { favActivoId = el.dataset.id; favRecienVariante = false; subVista = 'fav-detalle'; render(); subir(); },
  'fav-quitar-grid'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (f) { quitarFav(f); render(); }
  },
  'fav-borrar'(el) {
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (f) { quitarFav(f); subVista = ''; render(); }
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
    ponerseHoy(m, o);
    llevarAHoy(m, o);
    render();
    toast('Look marcado para hoy');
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
    const f = D.favoritos.find(x => String(x.id) === String(el.dataset.id));
    if (!f) return;
    const fc = faltaCampoDe(outfitDeFav(f));
    repEstado = { favId: f.id, k: fc ? fc.k : null, selId: null };
    subVista = 'fav-reparar';
    render();
    subir();
  },
  'fav-volver-detalle'() { subVista = 'fav-detalle'; render(); subir(); },
  'rep-elegir'(el) { repEstado.selId = el.dataset.id; render(); },
  'rep-usar-hoy'() {
    const f = D.favoritos.find(x => String(x.id) === String(repEstado.favId));
    if (!f || !repEstado.selId) return;
    const m = modoDeFav(f), reparado = conPieza(outfitDeFav(f), repEstado.k, repEstado.selId, []);
    ponerseHoy(m, reparado);
    llevarAHoy(m, reparado);
    tab = 'hoy';
    subVista = '';
    render();
    subir();
    toast('Look reparado marcado para hoy');
  },
  'rep-guardar-variante'() {
    const f = D.favoritos.find(x => String(x.id) === String(repEstado.favId));
    if (!f || !repEstado.selId) return;
    const m = modoDeFav(f), reparado = conPieza(outfitDeFav(f), repEstado.k, repEstado.selId, []);
    const nuevaP = PID[repEstado.selId];
    const baseName = (f.nombre || 'Look').split(' y ')[0];
    const nombreVar = baseName + ' y ' + (nuevaP ? corto(nuevaP.nombre).toLowerCase() : 'variante');
    const nuevoFav = { id: 'fav-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), fecha: hoy(), nombre: nombreVar, modo: m, nota: f.nota || '', usos: 0, ultimo_uso: '' };
    CAMPOS.forEach(k => { nuevoFav[k] = reparado[k] || ''; });
    D.favoritos.push(nuevoFav);
    guardarVarianteOrigen(nuevoFav.id, f.id);
    encolar({ action: 'favorito.add', favorito: nuevoFav });
    favActivoId = nuevoFav.id;
    favRecienVariante = true;
    subVista = 'fav-detalle';
    render();
    subir();
  }
};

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
  try { fn(el); }
  catch (err) { console.error(err); toast('No se pudo completar esa acción.'); }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'fav-buscar') { favBuscar = el.value; render(); const inp = $('fav-buscar'); if (inp) { inp.focus(); inp.setSelectionRange(favBuscar.length, favBuscar.length); } return; }
  if (el.id === 'inv-buscar') { invBuscar = el.value; render(); const inp = $('inv-buscar'); if (inp) { inp.focus(); inp.setSelectionRange(invBuscar.length, invBuscar.length); } return; }
  if (el.id === 'wiz-buscar-tipo' && wiz) { wiz.buscarTipo = el.value; render(); const inp = $('wiz-buscar-tipo'); if (inp) { inp.focus(); inp.setSelectionRange(wiz.buscarTipo.length, wiz.buscarTipo.length); } return; }
  if (el.id === 'wiz-nombre-in' && wiz) { wiz.nombre = el.value; return; }
  if (el.id === 'pr-hex-in' && hexOk(el.value.trim())) { probarHex = el.value.trim().toUpperCase(); render(); return; }
  if (el.id === 'pr-color-in') { probarHex = el.value.toUpperCase(); render(); return; }
  if (el.id === 'wiz-color-in' && wiz) { wiz.hex = el.value.toUpperCase(); wiz.colorNombre = ''; render(); return; }
  if (el.id === 'wiz-hex-in' && wiz && hexOk(el.value.trim())) { wiz.hex = el.value.trim().toUpperCase(); wiz.colorNombre = ''; render(); return; }
  if (el.id === 'wiz-color2-in' && wiz) { wiz.hex2 = el.value.toUpperCase(); render(); return; }
  if (el.id === 'ed-color' && $('ed-hex')) { $('ed-hex').value = el.value.toUpperCase(); return; }
  if (el.id === 'ed-hex' && hexOk(el.value.trim()) && $('ed-color')) { $('ed-color').value = el.value.trim().toLowerCase(); return; }
  if (el.id === 'ed-color2' && $('ed-hex2')) { $('ed-hex2').value = el.value.toUpperCase(); return; }
  if (el.id === 'ed-hex2' && hexOk(el.value.trim()) && $('ed-color2')) { $('ed-color2').value = el.value.trim().toLowerCase(); return; }
});

document.addEventListener('change', e => {
  if (e.target.id === 'pr-foto' && typeof cargarFotoProbador === 'function') { cargarFotoProbador(e.target.files && e.target.files[0]); e.target.value = ''; return; }
  if (e.target.id === 'wiz-foto' && typeof cargarFotoWizard === 'function') { cargarFotoWizard(e.target.files && e.target.files[0]); e.target.value = ''; return; }
  if (e.target.id === 'ed-estampado') { const w = $('ed-hex2-wrap'); if (w) w.hidden = !e.target.value; return; }
  const cEl = e.target.closest('[data-c]');
  if (cEl && cEl.dataset.c === 'perfil') { ponerPref(cEl.dataset.k, cEl.value); render(); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('hoja').hidden) { e.preventDefault(); cerrarHoja(); }
});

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

async function conectar() {
  const url = $('setup-url').value.trim(), err = $('setup-err'), b = $('setup-ok');
  if (!/^https?:\/\/\S+$/.test(url)) { err.textContent = 'Pega la URL completa (empieza con https://script.google.com/).'; return; }
  if (/docs\.google\.com|\/edit(\?|#|$)/.test(url)) { err.textContent = 'Necesitas la URL de la aplicación web que termina en /exec.'; return; }
  b.disabled = true; b.textContent = 'Conectando…'; err.textContent = '';
  try {
    const d = await apiLeer(url, 'load');
    if (!datosValidos(d)) throw new Error((d && d.error) || 'NO_JSON');
    isDemoMode = false;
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

$('setup-ok').addEventListener('click', conectar);
$('setup-url').addEventListener('keydown', e => { if (e.key === 'Enter') conectar(); });
$('setup-cancel').addEventListener('click', mostrarApp);
$('setup-demo').addEventListener('click', activarDemo);
window.addEventListener('online', () => { if (autoSync) vaciar(); });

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
      if (autoSync) vaciar();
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

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

'use strict';
/* ============================================================
   MI CLÓSET — INVENTARIO, WIZARD NUEVA PRENDA (4 PASOS + REVISAR),
   FILTROS Y PERFIL (ABANICO, PROBAR COLOR, COMBINACIONES, APARIENCIA, SYNC)
   ============================================================ */

const _svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra || ''}>${d}</svg>`;

const ICO = {
  chevLeft: _svg('<path d="M15 6l-6 6 6 6"/>'),
  chevDown: _svg('<path d="M6 9.5l6 6 6-6"/>'),
  shuffle: _svg('<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.8 0 3-1.3 4-3M13.5 10c1-1.7 2.2-3 4-3H21"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  star: _svg('<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>'),
  alert: _svg('<path d="M12 4L2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17v.1"/>'),
  okFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.4l3 3 6-6.4" fill="none" stroke="var(--bg)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cloud: _svg('<path d="M7 18.5h10a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.5 8.4 4.9 4.9 0 0 0 7 18.5z"/>'),
  calendarCheck: _svg('<rect x="4" y="5.5" width="16" height="14.5" rx="2.4"/><path d="M8 3.5v3M16 3.5v3M4 10h16M9 15l2.1 2 3.9-4"/>'),
  chevRight: _svg('<path d="M9 6l6 6-6 6"/>'),
  x: _svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: _svg('<path d="M12 5v14M5 12h14"/>'),
  check: _svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' style="stroke-width:2.2"'),
  checkSm: _svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' style="width:15px;height:15px" stroke-width="2.4"'),
  checkCircle: _svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 12.3l2.4 2.4 4.8-5.2"/>'),
  sliders: _svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
  funnel: _svg('<path d="M4 5h16l-6.2 7.2v5.3l-3.6 1.8v-7.1z"/>'),
  search: _svg('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l4.5 4.5"/>'),
  dots: _svg('<circle cx="6" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18" cy="12" r="1.4" fill="currentColor"/>'),
  heart: _svg('<path d="M12 20s-7.2-4.5-7.2-9.8A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.2 2.5C19.2 15.5 12 20 12 20z"/>'),
  heartFill: _svg('<path d="M12 20s-7.2-4.5-7.2-9.8A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.2 2.5C19.2 15.5 12 20 12 20z" fill="currentColor"/>'),
  lock: _svg('<rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/>'),
  unlock: _svg('<rect x="5" y="11" width="14" height="9" rx="2.4"/><path d="M8.2 11V7.8a3.8 3.8 0 0 1 7.2-1.6"/>'),
  hanger: _svg('<path d="M10.4 6.5a1.8 1.8 0 1 1 2.9 1.4c-.6.5-1.3.9-1.3 1.9V11M12 11L3.8 16.8a1.5 1.5 0 0 0 .9 2.7h14.6a1.5 1.5 0 0 0 .9-2.7z"/>'),
  compare: _svg('<rect x="4" y="5" width="7" height="14" rx="2"/><rect x="13" y="5" width="7" height="14" rx="2"/>'),
  calendar: _svg('<rect x="4" y="5.5" width="16" height="14.5" rx="2.4"/><path d="M8 3.5v3M16 3.5v3M4 10h16"/>'),
  pencil: _svg('<path d="M15.5 4.8a1.9 1.9 0 0 1 2.7 0l1 1a1.9 1.9 0 0 1 0 2.7L8.6 19.1 4.5 19.5l.4-4.1z"/>'),
  refresh: _svg('<path d="M19.4 9A8 8 0 0 0 5.2 6.7M4.6 15a8 8 0 0 0 14.2 2.3"/><path d="M19.6 4.2V9h-4.8M4.4 19.8V15h4.8"/>'),
  washer: _svg('<rect x="4.5" y="3" width="15" height="18" rx="2.4"/><circle cx="12" cy="13.2" r="4.1"/><path d="M8 6.5h.01M11 6.5h5M8.6 13.4q1.7-1.3 3.4 0t3.4 0"/>'),
  bag: _svg('<path d="M6 8h12l1 12H5z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/>'),
  wand: _svg('<path d="M4 20L15 9M13 7l4 4M15 4v2M19 8h2M18 4l-1 1M19 12l1 1"/>'),
  gear: _svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
  dropper: _svg('<path d="M13 7.5l3.5 3.5M12 6.5l5.5 5.5M14.6 9.1L17 6.7a2 2 0 0 1 .3-2.9 2 2 0 0 1 2.9 2.9l-2.4 2.4M13.6 8.1l-8 8-1.1 4.4 4.4-1.1 8-8"/>'),
  layers: _svg('<path d="M12 4l8 4.5-8 4.5-8-4.5z"/><path d="M4 13l8 4.5 8-4.5"/><path d="M4 17.2l8 4.3 8-4.3"/>'),
  ban: _svg('<circle cx="12" cy="12" r="8.5"/><path d="M6.2 6.2l11.6 11.6"/>'),
  sun: _svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M5.5 18.5l1.6-1.6M16.9 7.1l1.6-1.6"/>'),
  cloudSyncBig: '<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 61h58a16 16 0 0 0 1-32 7 7 0 0 0-4-.2A25 25 0 0 0 26 24a19 19 0 0 0-6 37z"/><g class="giro"><path d="M35 34a14 14 0 0 1 26-3M63 41a14 14 0 0 1-26 4"/><path d="M62 23v8.5h-8.5M36 53v-8.5h8.5"/></g></svg>',
  clock: _svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  camera: _svg('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.4-2h4.2l1.4 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/>')
};

function sw(a, on, attrs, etiqueta) {
  return `<button type="button" class="switch" role="switch" aria-checked="${!!on}" data-a="${a}" ${attrs || ''} aria-label="${esc(etiqueta || '')}"><i></i></button>`;
}

const COLGADAS = ['superior', 'trabajo', 'capa', 'pantalon'];
const ganchoSvg = k => k === 'pantalon'
  ? '<svg class="gancho pinza" viewBox="0 0 80 26" aria-hidden="true"><path class="metal" d="M36 7a4 4 0 1 1 4 4v6"/><path class="madera" d="M8 19H72"/><path class="metal" d="M17 18v7M63 18v7"/></svg>'
  : '<svg class="gancho" viewBox="0 0 80 32" aria-hidden="true"><path class="metal" d="M36 7a4 4 0 1 1 4 4v5"/><path class="madera" d="M22 27Q36 24 40 17Q44 24 58 27"/></svg>';

/* ============================================================
   CATÁLOGO MASCULINO PARA EL WIZARD "NUEVA PRENDA" (4 PASOS)
   ============================================================ */
const TIPOS_MASCULINOS = [
  { grupo: 'Parte superior', items: [
    { id: 'playera', nombre: 'Playera', cat: 'superior', sample: { categoria: 'superior', nombre: 'Playera', hex: '#EFE7D6' } },
    { id: 'camisa', nombre: 'Camisa', cat: 'superior', sample: { categoria: 'superior', nombre: 'Camisa', hex: '#7EA2C6' } },
    { id: 'polo', nombre: 'Polo', cat: 'superior', sample: { categoria: 'superior', nombre: 'Polo', hex: '#1F5560' } },
    { id: 'sueter', nombre: 'Suéter', cat: 'superior', sample: { categoria: 'superior', nombre: 'Suéter', hex: '#5C6F4C' } },
    { id: 'henley', nombre: 'Henley', cat: 'superior', sample: { categoria: 'superior', nombre: 'Henley', hex: '#9D4B32' } },
    { id: 'sudadera', nombre: 'Sudadera', cat: 'superior', sample: { categoria: 'superior', nombre: 'Sudadera', hex: '#54585D' } }
  ]},
  { grupo: 'Capas', items: [
    { id: 'chamarra', nombre: 'Chamarra', cat: 'capa', sample: { categoria: 'capa', nombre: 'Chamarra', hex: '#B9874E' } },
    { id: 'sobrecamisa', nombre: 'Sobrecamisa', cat: 'capa', sample: { categoria: 'capa', nombre: 'Sobrecamisa', hex: '#5B402D' } },
    { id: 'saco', nombre: 'Saco / Blazer', cat: 'capa', sample: { categoria: 'capa', nombre: 'Saco', hex: '#233349' } },
    { id: 'cardigan', nombre: 'Cárdigan', cat: 'capa', sample: { categoria: 'capa', nombre: 'Cárdigan', hex: '#6A1F2E' } }
  ]},
  { grupo: 'Pantalones', items: [
    { id: 'chino', nombre: 'Chino', cat: 'pantalon', sample: { categoria: 'pantalon', nombre: 'Chino', hex: '#D6C4A3' } },
    { id: 'jeans', nombre: 'Mezclilla', cat: 'pantalon', sample: { categoria: 'pantalon', nombre: 'Jeans', hex: '#5D7FA3' } },
    { id: 'vestir', nombre: 'Vestir', cat: 'pantalon', sample: { categoria: 'pantalon', nombre: 'Pantalón vestir', hex: '#333436' } },
    { id: 'cargo', nombre: 'Cargo', cat: 'pantalon', sample: { categoria: 'pantalon', nombre: 'Pantalón cargo', hex: '#5C674F' } }
  ]},
  { grupo: 'Calzado', items: [
    { id: 'tenis', nombre: 'Tenis', cat: 'zapatos', sample: { categoria: 'zapatos', nombre: 'Tenis', hex: '#ECE6D8' } },
    { id: 'mocasin', nombre: 'Mocasín', cat: 'zapatos', sample: { categoria: 'zapatos', nombre: 'Mocasín', hex: '#7B4E2D' } },
    { id: 'botin', nombre: 'Botín / Bota', cat: 'zapatos', sample: { categoria: 'zapatos', nombre: 'Botín', hex: '#282726' } },
    { id: 'formal', nombre: 'Zapato formal', cat: 'zapatos', sample: { categoria: 'zapatos', nombre: 'Zapato formal', hex: '#4A2F20' } }
  ]},
  { grupo: 'Cinturones y accesorios', items: [
    { id: 'cinturon', nombre: 'Cinturón', cat: 'cinturon', sample: { categoria: 'cinturon', nombre: 'Cinturón', hex: '#6C4226' } },
    { id: 'accesorios', nombre: 'Lentes y reloj', cat: 'accesorios', sample: { categoria: 'accesorios', nombre: 'Accesorios', hex: '#C7A252', hex2: '#4E3524' } }
  ]}
];

function cortesParaTipo(tipoId, cat) {
  if (cat === 'superior' || cat === 'trabajo') {
    if (tipoId === 'camisa' || tipoId === 'sueter' || tipoId === 'sudadera' || tipoId === 'henley') {
      return [
        { id: 'Slim', nombre: 'Slim', mod: 'slim' },
        { id: 'Recto', nombre: 'Recto', mod: '' },
        { id: 'Holgado', nombre: 'Holgado', mod: 'holgado' },
        { id: 'Manga corta', nombre: 'Manga corta', mod: 'manga corta' }
      ];
    }
    return [
      { id: 'Slim', nombre: 'Slim', mod: 'slim' },
      { id: 'Recto', nombre: 'Recto', mod: '' },
      { id: 'Holgado', nombre: 'Holgado', mod: 'holgado' },
      { id: 'Manga larga', nombre: 'Manga larga', mod: 'manga larga' }
    ];
  }
  if (cat === 'capa') {
    return [
      { id: 'Entallado', nombre: 'Entallado', mod: 'slim' },
      { id: 'Clásico', nombre: 'Clásico', mod: '' },
      { id: 'Holgado', nombre: 'Holgado', mod: 'holgado' },
      { id: 'Estructurado', nombre: 'Estructurado', mod: 'estructurado' }
    ];
  }
  if (cat === 'pantalon') {
    return [
      { id: 'Slim', nombre: 'Slim', mod: 'slim' },
      { id: 'Recto', nombre: 'Recto', mod: '' },
      { id: 'Holgado', nombre: 'Holgado', mod: 'holgado' },
      { id: 'Tobillero', nombre: 'Tobillero', mod: 'tobillero' }
    ];
  }
  return [
    { id: 'Clásico', nombre: 'Clásico', mod: '' },
    { id: 'Casual', nombre: 'Casual', mod: '' },
    { id: 'Formal', nombre: 'Formal', mod: '' },
    { id: 'Deportivo', nombre: 'Deportivo', mod: '' }
  ];
}

/* Calzado, cinturones y accesorios no tienen corte: es un estilo y se elige de una lista */
const sinCorte = cat => ['zapatos', 'cinturon', 'accesorios'].includes(cat);
const nomCorte = cat => sinCorte(cat) ? 'Estilo' : 'Corte';

const COLORES_BASE_WIZ = [
  { hex: '#781C32', nombre: 'Vino' },
  { hex: '#A9583E', nombre: 'Terracota' },
  { hex: '#B9874E', nombre: 'Camel' },
  { hex: '#F2E6D3', nombre: 'Marfil' },
  { hex: '#D1AE88', nombre: 'Beige' },
  { hex: '#6D4730', nombre: 'Café' },
  { hex: '#6F7045', nombre: 'Olivo' },
  { hex: '#5D7FA3', nombre: 'Mezclilla' },
  { hex: '#2E3E57', nombre: 'Marino' },
  { hex: '#1F5560', nombre: 'Petróleo' },
  { hex: '#9C9C9A', nombre: 'Gris' },
  { hex: '#282726', nombre: 'Carbón' }
];

const COLORES_SEC_WIZ = [
  { hex: '#F2E6D3', nombre: 'Marfil' },
  { hex: '#D1AE88', nombre: 'Beige' },
  { hex: '#233349', nombre: 'Marino' },
  { hex: '#5B402D', nombre: 'Café' },
  { hex: '#282726', nombre: 'Carbón' },
  { hex: '#FFFFFF', nombre: 'Blanco' }
];

function nombreColorCercano(hex) {
  if (!hexOk(hex)) return 'Sin color';
  let best = COLORES_BASE_WIZ[0], bestD = 999;
  COLORES_BASE_WIZ.concat({ hex: '#FFFFFF', nombre: 'Blanco' }).forEach(c => { const d = dE(hex, c.hex); if (d < bestD) { bestD = d; best = c; } });
  if (D && D.prendas) {
    D.prendas.forEach(p => {
      if (p.familia && hexOk(p.hex)) {
        const d = dE(hex, p.hex);
        if (d < bestD - 4) { bestD = d; best = { nombre: p.familia, hex: p.hex }; }
      }
    });
  }
  return best.nombre;
}

function crearWizardInicial(hexInit, catInit) {
  const cat = catInit === 'trabajo' ? 'superior' : catInit;
  const grupo = Math.max(0, TIPOS_MASCULINOS.findIndex(g => g.items.some(t => t.cat === cat)));
  const tipo = TIPOS_MASCULINOS[grupo].items.find(t => !cat || t.cat === cat);
  const cortes = cortesParaTipo(tipo.id, tipo.cat), hex = hexOk(hexInit) ? hexInit.toUpperCase() : '#781C32';
  return {
    paso: 1, revisado: false, buscarTipo: '', grupo,
    tipoId: tipo.id, tipoNombre: tipo.nombre, cat: catInit === 'trabajo' ? 'trabajo' : tipo.cat, base: catInit === 'trabajo' ? 'trabajo' : '',
    corte: (cortes.find(c => !c.mod) || cortes[0]).id,
    hex, colorNombre: nombreColorCercano(hex), estampado: '', hex2: '#F2E6D3',
    estado: 'limpia', nombre: '', fotoDataUrl: ''
  };
}

function prendaTempWizard() {
  if (!wiz) return null;
  const est = wiz.estampado;
  const nom = wiz.nombre.trim() || `${wiz.tipoNombre.split(' / ')[0]}${est ? (' de ' + (est === 'geometrico' ? 'rombos' : nomEstampado(est).toLowerCase())) : ''} ${(wiz.colorNombre || nombreColorCercano(wiz.hex)).toLowerCase()}`;
  return {
    id: 'tmp-wiz',
    categoria: wiz.cat,
    nombre: `${wiz.tipoNombre} ${wiz.corte} ${nom}`,
    displayNombre: nom,
    hex: wiz.hex,
    hex2: (est || wiz.cat === 'accesorios') ? wiz.hex2 : '',
    estampado: wiz.cat === 'accesorios' ? '' : est,
    corte: wiz.corte
  };
}

/* ============================================================
   PANTALLA 3: INVENTARIO + FILTROS + DETALLE + WIZARD
   ============================================================ */
function estadoDePrenda(p) {
  if (!p.tengo) return 'comprar';
  return p.disponible ? 'limpia' : 'lavado';
}

function prendasFiltradas() {
  return (D.prendas || []).filter(p => {
    if (p.fija || PID[p.id] !== p) return false;
    if (invFiltros.cat && p.categoria !== invFiltros.cat) return false;
    if (invFiltros.familia && sinAcentos(p.familia) !== sinAcentos(invFiltros.familia)) return false;
    if (invFiltros.estados.length && !invFiltros.estados.includes(estadoDePrenda(p))) return false;
    if (invFiltros.estampado) {
      if (invFiltros.estampado === 'liso' && estKey(p.estampado)) return false;
      if (invFiltros.estampado !== 'liso' && estKey(p.estampado) !== invFiltros.estampado) return false;
    }
    if (invBuscar.trim()) {
      const q = sinAcentos(invBuscar);
      const blob = [p.nombre, p.familia, p.nota, nomEstampado(p.estampado), nomCat(p.categoria), p.hex].join(' ');
      if (!sinAcentos(blob).includes(q)) return false;
    }
    return true;
  });
}

function hayFiltrosInv() {
  return !!(invFiltros.cat || invFiltros.familia || invFiltros.estados.length || invFiltros.estampado);
}

function renderItemRack(p, colgada, conNombre) {
  const est = estadoDePrenda(p);
  const badge = est === 'limpia' ? '' : `<span class="r-badge">${est === 'lavado' ? ICO.washer : ICO.bag}</span>`;
  const aria = corto(p.nombre) + (est === 'lavado' ? ', en lavado' : est === 'comprar' ? ', por comprar' : '');
  return `<button type="button" class="rack-item ${est === 'lavado' ? 'pausa' : est === 'comprar' ? 'falta' : ''}" data-a="inv-abrir-prenda" data-id="${esc(p.id)}" aria-label="${esc(aria)}">
    ${badge}<span class="r-art">${colgada ? ganchoSvg(p.categoria) : ''}${dibujoDe(p)}</span>
    ${conNombre ? `<span class="r-name">${esc(corto(p.nombre))}</span>` : ''}</button>`;
}

const ORDEN_CATS = ['superior', 'capa', 'pantalon', 'zapatos', 'cinturon', 'accesorios', 'trabajo'];
const NOM_ESTADO = { limpia: 'Disponible', lavado: 'En lavado', comprar: 'Por comprar' };

function listaInventario() {
  const lista = prendasFiltradas(), cats = ORDEN_CATS.filter(k => lista.some(p => p.categoria === k));
  if (!cats.length) {
    const hayAlgo = invBuscar.trim() || hayFiltrosInv();
    return `<div class="vacio">${ICO.hanger}<p class="sub-title">${hayAlgo ? 'No encontramos prendas' : 'Tu inventario está vacío'}</p><p class="txt2">${hayAlgo ? 'Prueba con otra búsqueda o quita los filtros.' : 'Agrega tu primera prenda para empezar a combinar.'}</p>
      ${hayAlgo ? '<button type="button" class="btn sec" data-a="inv-ver-todo">Ver todas mis prendas</button>' : '<button type="button" class="btn prim" data-a="inv-abrir-wizard">Agregar prenda</button>'}</div>`;
  }
  return cats.map(k => {
    const items = lista.filter(p => p.categoria === k), colgada = COLGADAS.includes(k);
    return `<section class="rack-section">
      <button type="button" class="rack-head" data-a="inv-abrir-cat" data-v="${k}"><span><b>${esc(nomCat(k))}</b> · ${items.length}</span>${ICO.chevRight}</button>
      <div class="rack ${colgada ? 'tubo' : 'repisa'} c-${k}"><div class="rack-scroll">${items.map(p => renderItemRack(p, colgada)).join('')}</div></div>
    </section>`;
  }).join('');
}

function vInventario() {
  if (subVista === 'inv-nueva') return vWizardNuevaPrenda();
  if (subVista === 'inv-filtros') return vFiltrosInventario();
  if (subVista === 'inv-prenda') return vDetallePrenda();
  if (subVista === 'inv-cat') return vCategoriaInventario();

  const chip = (k, t, v) => `<button type="button" class="chip" data-a="inv-flt-quitar" data-k="${k}" data-v="${v || ''}" aria-label="Quitar filtro ${esc(t)}">${esc(t)}${ICO.x}</button>`;
  const chips = [
    invFiltros.cat && chip('cat', nomCat(invFiltros.cat)),
    invFiltros.familia && chip('familia', invFiltros.familia)
  ].concat(invFiltros.estados.map(e => chip('estados', NOM_ESTADO[e], e)),
    invFiltros.estampado && chip('estampado', invFiltros.estampado === 'liso' ? 'Liso' : nomEstampado(invFiltros.estampado))).filter(Boolean);

  return cabeza('Inventario', { der: `<button type="button" class="ico mas" data-a="inv-abrir-wizard" aria-label="Agregar prenda">${ICO.plus}</button>` }) + `
    <div class="buscar-fila">
      <div class="search-bar">${ICO.search}<input type="search" id="inv-buscar" value="${esc(invBuscar)}" placeholder="Buscar prenda" autocomplete="off" aria-label="Buscar prenda"></div>
      <button type="button" class="caja-ico ${chips.length ? 'on' : ''}" data-a="inv-abrir-filtros" aria-label="Filtros">${ICO.sliders}</button>
    </div>
    ${chips.length ? `<div class="chips">${chips.join('')}</div>` : ''}
    ${invBannerGuardada ? `<div class="banner acc centro">${ICO.check}<span>Prenda guardada</span></div>` : ''}
    <div id="inv-lista">${listaInventario()}</div>`;
}

function vCategoriaInventario() {
  const k = invCatAbierta || 'superior', items = prendasFiltradas().filter(p => p.categoria === k);
  return cabeza(nomCat(k), { a: 'ir-sub', der: `<button type="button" class="ico mas" data-a="inv-abrir-wizard" data-cat="${k}" aria-label="Agregar prenda">${ICO.plus}</button>` }) + `
    <p class="nota">${plural(items.length, 'prenda', 'prendas')}</p>
    ${items.length ? `<div class="rack-grid c-${k}">${items.map(p => renderItemRack(p, COLGADAS.includes(k), true)).join('')}</div>`
      : `<div class="vacio">${ICO.hanger}<p class="sub-title">Nada por aquí</p><p class="txt2">No hay prendas de esta categoría con tus filtros.</p></div>`}`;
}

/* Filtros de Inventario */
function vFiltrosInventario() {
  const fams = {};
  (D.prendas || []).forEach(p => { if (PID[p.id] === p && p.familia && hexOk(p.hex) && !fams[p.familia]) fams[p.familia] = p.hex; });
  const ests = [['liso', 'Liso']].concat(ESTAMPADOS.filter(x => x[0]));
  const select = (id, etq, todas, ops, val) => `<h2 class="sec-title">${etq}</h2>
    <label class="select"><select id="${id}" aria-label="${etq}"><option value="">${todas}</option>${ops.map(([v, t]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${ICO.chevDown}</label>`;
  return cabeza('Filtros', { a: 'ir-sub', der: '<button type="button" class="text-btn" data-a="inv-flt-limpiar">Limpiar</button>' }) + `
    ${select('inv-cat-sel', 'Categoría', 'Todas las prendas', ORDEN_CATS.filter(k => CAT[k]).map(k => [k, nomCat(k)]), invFiltros.cat)}
    <hr>
    <h2 class="sec-title">Familia de color</h2>
    <div class="fam-grid">${Object.entries(fams).map(([nom, hex]) => {
      const on = sinAcentos(invFiltros.familia) === sinAcentos(nom);
      return `<button type="button" data-a="inv-flt-familia" data-v="${esc(nom)}" aria-pressed="${on}"><i style="background:${hex};color:${luz(hex) > 65 ? '#2E0F14' : '#FFFFFF'}">${on ? ICO.check : ''}</i><span>${esc(nom)}</span></button>`;
    }).join('')}</div>
    <hr>
    <h2 class="sec-title">Estado</h2>
    <div class="lista">${[['limpia', ICO.hanger], ['lavado', ICO.washer], ['comprar', ICO.bag]].map(([v, ico]) =>
      `<button type="button" class="fila" role="checkbox" data-a="inv-flt-estado" data-v="${v}" aria-checked="${invFiltros.estados.includes(v)}">${ico}<span class="tx"><span class="nm">${NOM_ESTADO[v]}</span></span><i class="casilla">${ICO.check}</i></button>`).join('')}</div>
    ${select('inv-est-sel', 'Estampado', 'Todos los estampados', ests, invFiltros.estampado)}`;
}

/* Detalle de prenda */
function vDetallePrenda() {
  const p = PID[invPrendaId];
  if (!p) { subVista = ''; return vInventario(); }
  const est = estadoDePrenda(p), looks = looksConPrenda(p, 2), k = p.categoria;
  const nota = String(p.nota || '').trim().replace(/^corte /i, x => sinCorte(k) ? 'Estilo ' : x), corte = corteGuardado(p);
  const col = [p.familia || nombreColorCercano(p.hex), hexOk(p.hex2) ? nombreColorCercano(p.hex2).toLowerCase() : ''].filter(Boolean).join(' y ');
  const sub = [corte && !/^(corte|estilo) /i.test(nota) ? nomCorte(k) + ' ' + corte.toLowerCase() : '', nomEstampado(p.estampado), nota].filter(Boolean).join(' · ');
  const tieneFotoReal = !!(window.FOTOS_LOCAL && window.FOTOS_LOCAL[p.id]);
  const muestraFoto = tieneFotoReal && usaFotoReal(p.id);
  const scanDet = typeof SCAN_EST !== 'undefined' && SCAN_EST.det && SCAN_EST.det.abierto && SCAN_EST.det.prendaId === p.id ? SCAN_EST.det : null;
  return `
    <div class="barra-sup"><button type="button" class="back-btn" data-a="inv-volver" aria-label="Volver">${ICO.chevLeft}</button>
      <button type="button" class="text-btn tinta" data-a="inv-editar-prenda" data-id="${esc(p.id)}">Editar</button></div>
    <h1 class="page-title">${esc(p.nombre)}</h1>
    <div class="hero-prenda c-${k}">${dibujoDe(p)}</div>
    <div class="foto-det-bar">
      ${tieneFotoReal
        ? `${segmento('inv-modo-foto', [['real', 'Foto real'], ['plantilla', 'Plantilla']], muestraFoto ? 'real' : 'plantilla', 'Vista de la prenda')}
           <div class="foto-det-btns">
             <button type="button" class="btn-link" data-a="det-escaner-abrir" data-id="${esc(p.id)}">Cambiar foto</button>
             <button type="button" class="btn-link ojo" data-a="det-foto-quitar" data-id="${esc(p.id)}">Quitar foto</button>
           </div>`
        : `<button type="button" class="btn soft" data-a="det-escaner-abrir" data-id="${esc(p.id)}">${ICO.camera}Escanear prenda / foto real</button>`}
    </div>
    ${scanDet ? `<div class="escaner-det-wrap">
      ${typeof bloqueEscaner === 'function' ? bloqueEscaner('det', { conToggleFoto: false }) : ''}
      ${scanDet.cutoutUrl ? `<button type="button" class="btn prim" data-a="det-foto-guardar" data-id="${esc(p.id)}">Guardar foto en esta prenda</button>` : ''}
      ${scanDet.resultado ? `<button type="button" class="btn sec mt2" data-a="det-foto-aplicar" data-id="${esc(p.id)}">Guardar foto y actualizar color</button>` : ''}
      <button type="button" class="btn-link mt2" data-a="det-escaner-cerrar">Cerrar escáner</button>
    </div>` : ''}
    <div class="ficha-color">
      <span class="dots-row grande">${[p.hex, p.hex2].filter(hexOk).map(h => `<i class="dot-c" style="background:${h}"></i>`).join('')}</span><i class="vr"></i>
      <span class="tx"><span class="nm">${esc(col)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</span></div>
    <div class="seg" role="group" aria-label="Estado de la prenda">${Object.entries(NOM_ESTADO).map(([v, t]) =>
      `<button type="button" data-a="inv-estado" data-id="${esc(p.id)}" data-v="${v}" aria-pressed="${est === v}">${t}</button>`).join('')}</div>
    <h2 class="sec-title con-linea">Ideas para combinar</h2>
    ${looks.length ? `<div class="ideas">${looks.map(({ m, o }, i) =>
      `<button type="button" data-a="inv-ver-look" data-m="${m}" data-c="${esc(clave(o))}" aria-label="Ver idea ${i + 1} en OOTD">${figDe(m, o, { sinAcc: true })}</button>`).join('')}</div>`
      : '<p class="txt2">Márcala como disponible para ver con qué va.</p>'}
    ${['cinturon', 'accesorios'].includes(k) ? '' : `<button type="button" class="btn prim" data-a="prenda-armar" data-id="${esc(p.id)}">Armar un look</button>`}`;
}

/* Nueva prenda: 4 pasos y revisión */
function tiposWizard() {
  const q = sinAcentos(wiz.buscarTipo), html = TIPOS_MASCULINOS.map((g, i) => {
    const items = g.items.filter(it => !q || sinAcentos(it.nombre + ' ' + g.grupo).includes(q));
    if (!items.length) return '';
    const abierto = !!q || wiz.grupo === i;
    return `<section class="grupo"><button type="button" class="grupo-cab" data-a="wiz-grupo" data-v="${i}" aria-expanded="${abierto}"><span>${esc(g.grupo)}</span>${ICO.chevDown}</button>
      ${abierto ? `<div class="grid2">${items.map(it => opcion('wiz-tipo', '', it.nombre, dibujoDe(it.sample), wiz.tipoId === it.id, `data-id="${it.id}" data-cat="${it.cat}" data-nom="${esc(it.nombre)}"`)).join('')}</div>` : ''}</section>`;
  }).join('');
  return html || '<p class="txt2">No hay un tipo con ese nombre.</p>';
}
const filaRevisar = (t, val, a, v) => `<button type="button" class="fila rev" data-a="${a}" data-v="${v || ''}"><span class="nm">${t}</span><span class="val">${val}</span>${ICO.chevRight}</button>`;
const hexCampo = (id, hex, nombre) => `<div class="color-fila"><i class="dot-c" style="background:${hex}"></i><span class="nm">${esc(nombre)}</span>
  <input type="text" id="${id}-hex-in" value="${esc(hex)}" maxlength="7" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Código HEX">
  <label class="lapiz" aria-label="Elegir tono exacto">${ICO.pencil}<input type="color" id="${id}-color-in" value="${hex.toLowerCase()}"></label></div>`;
const lienzoFoto = id => `<input type="file" id="${id}-foto" class="vh" accept="image/*" tabindex="-1" aria-hidden="true">
  <div class="lienzo" id="${id}-lienzo" hidden><canvas id="${id}-canvas"></canvas></div>`;

function vWizardNuevaPrenda() {
  if (!wiz) wiz = crearWizardInicial();
  const paso = wiz.paso, tmp = prendaTempWizard(), val = validarPaleta(wiz.hex, wiz.cat, wiz.estampado, wiz.hex2);
  const lectura = `<p class="lectura-paleta ${val.ok && !val.dup ? 'ok-tx' : 'warn-tx'}">${val.ok && !val.dup ? ICO.checkCircle : ICO.alert}<span>${esc(val.motivo)}</span></p>`;
  const dosColores = wiz.estampado || wiz.cat === 'accesorios';

  if (paso === 5) {
    const heroHtml = wiz.fotoDataUrl && estiloPrendas === 'real'
      ? `<span class="dib real foto" style="width:calc(var(--u)*160);height:calc(var(--u)*146)"><img class="foto-real" src="${wiz.fotoDataUrl}" alt="" draggable="false"></span>`
      : dibujoDe(tmp);
    return `<div class="barra-sup"><button type="button" class="back-btn" data-a="wiz-atras" aria-label="Volver">${ICO.chevLeft}</button></div>
      <h1 class="page-title">Revisar prenda</h1>
      <div class="hero-prenda c-${wiz.cat}">${heroHtml}</div>
      <div class="lista">
        <label class="fila rev"><span class="nm">Nombre</span><input type="text" id="wiz-nombre-in" value="${esc(wiz.nombre || tmp.displayNombre)}" maxlength="60">${ICO.pencil}</label>
        ${filaRevisar('Tipo', esc(wiz.tipoNombre), 'wiz-paso', 1)}
        ${filaRevisar(nomCorte(wiz.cat), esc(wiz.corte), 'wiz-paso', 2)}
        ${filaRevisar('Colores', `<span class="dots-row grande"><i class="dot-c" style="background:${wiz.hex}"></i>${dosColores ? `<i class="dot-c" style="background:${wiz.hex2}"></i>` : ''}</span>`, 'wiz-paso', 3)}
        ${wiz.cat !== 'accesorios' ? filaRevisar('Estampado', esc(nomEstampado(wiz.estampado) || 'Liso'), 'wiz-paso', 4) : ''}
        ${filaRevisar('Estado', NOM_ESTADO[wiz.estado], 'wiz-elegir-estado')}
      </div>${lectura}`;
  }

  const cab = `<div class="wiz-cab">${paso === 1 && !wiz.revisado ? '<button type="button" class="text-btn" data-a="wiz-cancelar">Cancelar</button>' : `<button type="button" class="back-btn" data-a="wiz-atras" aria-label="Volver">${ICO.chevLeft}</button>`}
      <b>Nueva prenda</b><span>${paso} de 4</span></div>
    <div class="wiz-progress" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= paso ? 'on' : ''}"></i>`).join('')}</div>`;

  if (paso === 1) {
    return cab + `<h1 class="page-title">Tipo de prenda</h1>
      <div class="search-bar">${ICO.search}<input type="search" id="wiz-buscar-tipo" value="${esc(wiz.buscarTipo)}" placeholder="Buscar tipo" autocomplete="off" aria-label="Buscar tipo"></div>
      <div id="wiz-tipos">${tiposWizard()}</div>`;
  }
  if (paso === 2) {
    const neutro = corte => dibujoDe({ categoria: wiz.cat, nombre: wiz.tipoNombre, hex: '#F0DDC3', hex2: wiz.cat === 'accesorios' ? '#8A6A4B' : '', corte, _soloPlantilla: true });
    const cortes = cortesParaTipo(wiz.tipoId, wiz.cat), act = cortes.find(c => c.id === wiz.corte) || cortes[0];
    return cab + `<h1 class="page-title">${nomCorte(wiz.cat)}</h1><div class="hero-prenda c-${wiz.cat}">${neutro(act.mod)}</div><hr>
      ${sinCorte(wiz.cat)
        ? `<div class="lista">${cortes.map(ct => `<button type="button" class="fila" data-a="wiz-corte" data-v="${ct.id}" aria-pressed="${wiz.corte === ct.id}"><span class="tx"><span class="nm">${ct.nombre}</span></span>${wiz.corte === ct.id ? ICO.check : ''}</button>`).join('')}</div>`
        : `<div class="grid2 bajo">${cortes.map(ct => opcion('wiz-corte', ct.id, ct.nombre, neutro(ct.mod), wiz.corte === ct.id)).join('')}</div>`}`;
  }
  if (paso === 3) {
    return cab + `<h1 class="page-title">Color</h1><div class="hero-prenda c-${wiz.cat}">${dibujoDe(Object.assign({}, tmp, { estampado: '', hex2: wiz.cat === 'accesorios' ? wiz.hex2 : '' }))}</div><hr>
      <h2 class="sec-title">Color principal</h2>
      <div class="swatches">${COLORES_BASE_WIZ.map(c => { const on = mismoHex(wiz.hex, c.hex);
        return `<button type="button" data-a="wiz-color" data-hex="${c.hex}" data-nom="${esc(c.nombre)}" style="background:${c.hex};color:${luz(c.hex) > 66 ? '#2E0F14' : '#FFFFFF'}" aria-pressed="${on}" aria-label="${esc(c.nombre)}">${on ? ICO.check : ''}</button>`; }).join('')}</div>
      ${hexCampo('wiz', wiz.hex, wiz.colorNombre || nombreColorCercano(wiz.hex))}
      ${wiz.cat === 'accesorios' ? filaColor2('Segundo color') : ''}
      ${typeof bloqueEscaner === 'function' ? bloqueEscaner('wiz', { conToggleFoto: true }) : `<button type="button" class="btn soft" data-a="wiz-foto-abrir">${ICO.dropper}Tomar color de una foto</button>${lienzoFoto('wiz')}`}${lectura}`;
  }
  const usaTextura = wiz.estampado === 'animal' || D.prendas.some(p => estKey(p.estampado) === 'animal');
  return cab + `<h1 class="page-title">Estampado</h1><div class="hero-prenda c-${wiz.cat}">${dibujoDe(tmp)}</div><hr>
    <div class="grid3">${ESTAMPADOS.filter(([id]) => id !== 'animal' || usaTextura).map(([id, nom]) =>
      opcion('wiz-est', id, nom, `<span class="pat" style="${fill({ hex: wiz.hex, hex2: wiz.hex2, estampado: id })}"></span>`, wiz.estampado === id)).join('')}</div>
    ${wiz.estampado ? `<hr>${filaColor2('Color de ' + nomEstampado(wiz.estampado).toLowerCase())}` : ''}`;
}
const filaColor2 = t => `<div class="color2"><b>${esc(t)}</b><button type="button" data-a="wiz-elegir-color2"><i class="dot-c" style="background:${wiz.hex2}"></i><span>${esc(nombreColorCercano(wiz.hex2))}</span>${ICO.chevRight}</button></div>`;

/* ============================================================
   PANTALLA 4: PERFIL, PROBAR COLOR, COMBINACIONES, APARIENCIA, SYNC
   ============================================================ */
/* Abanico con los colores de tu ropa: claros, cálidos, vinos, azules, verdes y oscuros */
function coloresAbanico() {
  const vistos = [];
  (FUENTE.superior || []).concat(FUENTE.capa || [], FUENTE.pantalon || []).forEach(p => { if (hexOk(p.hex) && !vistos.some(h => dE(h, p.hex) < 9)) vistos.push(p.hex); });
  const orden = hex => {
    const { L, C, h } = lch(hex);
    if (L > 62 && C < 32) return -200 + (100 - L);
    if (C < 13 || (L < 34 && h > 35 && h < 100)) return 1000 - L;
    return (95 - h + 360) % 360;
  };
  return vistos.slice(0, 16).sort((a, b) => orden(a) - orden(b));
}
function svgAbanico(colores) {
  const n = colores.length, R0 = 190, a0 = -174, paso = 174 / Math.max(1, n - 1 || 1), ancho = Math.min(46, Math.max(17, 3.6 * R0 / Math.max(n, 5)));
  const hoja = `M0 0L${-ancho * .52} ${-R0 + 16}Q${-ancho * .5} ${-R0} ${-ancho * .5 + 13} ${-R0 - 2}Q0 ${-R0 - 5} ${ancho * .5 - 13} ${-R0 - 2}Q${ancho * .5} ${-R0} ${ancho * .52} ${-R0 + 16}Z`;
  return `<svg viewBox="-204 -200 408 228" aria-hidden="true"><defs><radialGradient id="remache" cx=".38" cy=".32"><stop stop-color="#FFF0B8"/><stop offset=".45" stop-color="#D9A93F"/><stop offset="1" stop-color="#8C6114"/></radialGradient></defs>
    ${colores.map((h, i) => `<path d="${hoja}" fill="${h}" stroke="rgba(30,8,12,.16)" stroke-width="1" transform="rotate(${(n === 1 ? 0 : a0 + i * paso + 87).toFixed(1)})"/>`).join('')}
    <circle r="12" fill="url(#remache)" stroke="#8C6114" stroke-opacity=".5"/></svg>`;
}
const estacion = () => pref.estacion || 'Mi estación';
const reglaBase = () => {
  const o = PERSONAL.find(x => x.capa === SIN_CAPA && estiloDe(x, 'normal') === 'acento') || PERSONAL.find(x => estiloDe(x, 'normal') === 'acento') || PERSONAL[0] || null;
  const cs = !o ? [] : ['pantalon', 'zapatos', 'superior'].map(k => pieza(o, k)).filter(p => p && hexOk(p.hex));
  return { o, cs };
};

function vPerfil() {
  if (subVista === 'perf-paleta') return vPaletaCompleta();
  if (subVista === 'perf-probar') return vProbarColor();
  if (subVista === 'perf-combos') return vCombinaciones();
  if (subVista === 'perf-apariencia') return vApariencia();
  if (subVista === 'perf-sync') return vSincronizacion();
  if (subVista === 'perf-ajustes') return vAjustesPerfil();

  const evitar = (D.evitar || []).filter(e => hexOk(e.hex)), { cs } = reglaBase(), col = coloresAbanico();
  return cabeza('Perfil', { clase: 'linea', der: `<button type="button" class="ico" data-a="ir-sub" data-v="perf-ajustes" aria-label="Ajustes">${ICO.gear}</button>` }) + `
    <p class="ceja">Mi estación</p>
    <button type="button" class="estacion" data-a="perf-editar-analisis" aria-label="${esc(estacion())}. Editar"><span>${esc(estacion())}</span>${ICO.pencil}</button>
    ${col.length ? `<button type="button" class="abanico" data-a="ir-sub" data-v="perf-paleta" aria-label="Ver mi paleta completa">${svgAbanico(col)}</button>` : ''}
    <p class="lectura">${[pref.subtono && esc(pref.subtono), 'Contraste ' + NIV_CONTRASTE[metaContraste()].toLowerCase()].filter(Boolean).join(' · ')}</p>
    <button type="button" class="btn prim" data-a="ir-sub" data-v="perf-probar">${ICO.dropper}Probar un color</button>
    <button type="button" class="regla" data-a="perf-abrir-combos"><b>Reglas de combinación</b><span class="regla-in"><span class="dots-row xl">${cs.map(p => `<i class="dot-c" style="background:${p.hex}"></i>`).join('')}</span><i class="vr"></i><span>Dos neutros y un acento</span></span></button>
    ${evitar.length ? `<button type="button" class="regla" data-a="perf-abrir-combos" data-v="evitar"><b>Colores a evitar</b><span class="regla-in"><span class="dots-row xl">${evitar.slice(0, 3).map(e => `<i class="dot-c" style="background:${e.hex}"></i>`).join('')}</span><i class="vr"></i><span>${esc(evitar.slice(0, 2).map((e, i) => i ? e.nombre.toLowerCase() : e.nombre).join(', '))}${evitar.length > 2 ? ' y ' + plural(evitar.length - 2, 'más', 'más') : ''}</span></span></button>` : ''}`;
}

/* Prendas parecidas al color que estás probando */
const prendasDelColor = () => evaluarColor(probarHex).parecido.map(x => x.p).filter(p => !p.fija);
function vProbarColor() {
  const { lista } = evaluarColor(probarHex), top = lista[0], mejor = lista.find(x => !x.evitar);
  const enPaleta = top && !top.evitar && top.d < 22, comb = sugerirCombinacionesColor(probarHex), mias = prendasDelColor();
  return cabeza('Probar color', { a: 'ir-sub' }) + `
    <div class="probar-hero">${dibujoDe({ categoria: 'superior', nombre: 'Suéter', hex: probarHex })}
      <button type="button" class="gotero" data-a="pr-foto-abrir" aria-label="Tomar color de una foto">${ICO.dropper}</button></div>
    ${hexCampo('pr', probarHex, nombreColorCercano(probarHex))}
    ${typeof bloqueEscaner === 'function' ? bloqueEscaner('pr', { conToggleFoto: false }) : lienzoFoto('pr')}
    <div class="veredicto ${enPaleta ? '' : 'no'}">${enPaleta ? ICO.check : ICO.alert}<span><b>${enPaleta ? 'En tu paleta' : top && top.evitar ? 'Mejor lejos del rostro' : 'Fuera de tu paleta'}</b>
      <span>${esc(enPaleta ? estacion() : top && top.evitar ? 'Se parece a ' + top.c.nombre.toLowerCase() : mejor ? 'Lo más cercano: ' + corto(mejor.c.nombre).toLowerCase() : estacion())}</span></span></div>
    ${comb.length ? `<h2 class="sec-title">Combínalo con</h2><div class="circulos">${comb.map(c => `<span><i style="background:${c.hex}"></i>${esc(c.nombre)}</span>`).join('')}</div>` : ''}
    ${mias.length ? `<button type="button" class="btn prim" data-a="pr-ver-prendas">${ICO.hanger}Ver ${mias.length === 1 ? 'mi prenda' : 'prendas'}</button><button type="button" class="btn-link" data-a="pr-agregar-prenda">Agregar prenda con este color</button>`
      : `<button type="button" class="btn prim" data-a="pr-agregar-prenda">${ICO.plus}Agregar prenda con este color</button>`}`;
}
function hojaPrendasColor() {
  abrirHoja('Prendas de este color', `<div class="grid3">${prendasDelColor().map(p => opcion('inv-abrir-prenda-desde-perfil', '', corto(p.nombre), dibujoDe(p), false, `data-id="${esc(p.id)}"`)).join('')}</div>`);
}

function vCombinaciones() {
  const evitar = (D.evitar || []).filter(e => hexOk(e.hex)), { o, cs } = reglaBase(), c = o && contraste(o, 'superior'), n = contarEstilos(PERSONAL, 'normal');
  return cabeza('Combinaciones', { a: 'ir-sub' }) + `
    <p class="franja">${esc(estacion())}</p>
    <h2 class="sec-title">Dos neutros y un acento</h2>
    ${o ? `<div class="circulos">${cs.map(p => `<span><i style="background:${p.hex}"></i>${esc(p.familia || nombreColorCercano(p.hex))}</span>`).join('')}</div>
      <button type="button" class="combo-fig" data-a="combos-ver" data-c="${esc(clave(o))}" aria-label="Ver este look en OOTD">${figDe('normal', o)}</button>
      ${c ? `<p class="franja">${c.dist <= 1 ? ICO.check : ''}Contraste ${c.nombre.toLowerCase()}</p>` : ''}` : '<p class="txt2">Marca prendas como disponibles para ver un ejemplo con tu ropa.</p>'}
    ${evitar.length ? `<h2 class="sec-title con-linea" id="evitar">Colores a evitar</h2><div class="circulos chicos">${evitar.map(e =>
      `<button type="button" data-a="evitar-motivo" data-v="${esc(e.motivo || e.nota || 'Conviene llevarlo lejos del rostro.')}"><i style="background:${e.hex}"></i>${esc(e.nombre)}</button>`).join('')}</div>` : ''}
    <h2 class="sec-title con-linea">Otras fórmulas con tu ropa</h2>
    <div class="lista">${ESTILOS.map(e => `<button type="button" class="fila" data-a="combos-probar" data-v="${e.id}" ${n[e.id] ? '' : 'disabled'}>${puntos(e.ej)}<span class="tx"><span class="nm">${esc(e.nombre)}</span><span class="sub">${n[e.id] ? plural(n[e.id], 'look', 'looks') : 'Sin looks disponibles'}</span></span>${ICO.chevRight}</button>`).join('')}</div>`;
}

/* Vistas previas y acentos: se comparten entre Apariencia (con «Aplicar») y Ajustes (al instante) */
function bloqueTemas(accion, tema) {
  const { o } = reglaBase();
  return `<div class="temas">${[['light', 'Claro'], ['dark', 'Oscuro']].map(([v, t]) => `<button type="button" data-a="${accion}" data-v="${v}" aria-pressed="${tema === v}">
    <span class="tema-${v}">${o ? figDe('normal', o, { sinAcc: true }) : ICO.hanger}</span><span class="radio con-check"><i>${ICO.check}</i>${t}</span></button>`).join('')}</div>`;
}
const bloqueAcentos = (accion, hex) => `<div class="acentos">${ACENTOS_CURADOS.map(a => { const on = mismoHex(hex, a.hex);
  return `<button type="button" data-a="${accion}" data-v="${a.hex}" style="--c:${a.hex};--cm:${a.claro}" aria-pressed="${on}" aria-label="${a.nombre}">${on ? ICO.check : ''}</button>`; }).join('')}</div>`;

function vApariencia() {
  if (!aparDraft) aparDraft = { tema: temaApp, accent: acentoActual(), estilo: estiloPrendas, antes: { tema: temaApp, estilo: estiloPrendas } };
  return cabeza('Apariencia', { a: 'ir-sub', v: perfDesde }) + bloqueTemas('apar-tema', aparDraft.tema) + `
    <div class="fila suelta doble"><span class="tx"><span class="nm">Automático</span></span>${sw('apar-auto', aparDraft.tema === 'auto', '', 'Seguir el tema del teléfono')}</div>
    <h2 class="sec-title">Estilo de prendas</h2>${segmento('apar-estilo-prendas', [['real', 'Realista'], ['svg', 'Ilustración']], aparDraft.estilo || estiloPrendas, 'Estilo de prendas')}
    <h2 class="sec-title">Color de acento</h2>${bloqueAcentos('apar-acento', aparDraft.accent)}`;
}

function horaSync() {
  if (isDemoMode) return 'Modo ejemplo: nada se envía a tu hoja';
  if (!D.cuando) return 'Aún sin sincronizar';
  const d = new Date(D.cuando), h = d.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
  return 'Última sincronización · ' + (fechaISO(d) === hoy() ? '' : fechaCorta(fechaISO(d)) + ', ') + h;
}
const pendientes = lim => cola.slice(0, lim || cola.length).map(op => {
  const x = etiquetaCola(op);
  const arte = x.prenda ? dibujoDe(x.prenda) : x.fav && x.fav.pantalon ? figDe(modoDeFav(x.fav), outfitDeFav(x.fav), { sinAcc: true }) : ICO.layers;
  return `<div class="fila pend"><span class="mini">${arte}</span><i class="vr"></i><span class="tx"><span class="nm">${esc(x.titulo)}</span><span class="sub">${esc(x.tipo)}</span></span>${ICO.clock}</div>`;
}).join('');
const btnSync = () => `<button type="button" class="btn prim" data-a="actualizar" ${cargando || enviando ? 'disabled' : ''}>${ICO.refresh}${cargando || enviando ? 'Sincronizando…' : 'Sincronizar ahora'}</button>`;

function vSincronizacion() {
  const n = cola.length;
  return cabeza('Sincronización', { a: 'ir-sub', v: perfDesde }) + `
    <div class="sync-hero ${cargando || enviando ? 'gira' : ''}">${ICO.cloudSyncBig}<h2>${n ? plural(n, 'cambio pendiente', 'cambios pendientes') : 'Todo sincronizado'}</h2><p>${esc(horaSync())}</p></div>
    <div class="fila suelta doble"><span class="tx"><span class="nm">Sincronización automática</span></span>${sw('sync-auto', autoSync, '', 'Sincronización automática')}</div>
    ${n ? `<h2 class="sec-title">Pendientes</h2><div class="lista">${pendientes()}</div><button type="button" class="btn-link ojo" data-a="sync-descartar">Descartar pendientes</button>` : ''}
    <button type="button" class="btn-link" data-a="cambiar-url">Cambiar la URL de mi hoja</button>`;
}

function vPaletaCompleta() {
  const sup = FUENTE.superior || [], sel = PID[perfSel] || sup[0];
  const grupo = (t, items) => items.length ? `<h2 class="sec-title">${t}</h2><div class="muestrario">${items.map(c =>
    `<button type="button" data-a="perf-sel-color" data-id="${esc(c.id)}" aria-pressed="${sel === c}"><b style="${fill(c)}"></b><span>${esc(corto(c.nombre))}</span></button>`).join('')}</div>` : '';
  return cabeza('Mi paleta', { a: 'ir-sub' }) + `
    ${sel ? `<div class="prenda-band"><span class="pb-art">${dibujoDe(sel)}</span><i class="vr"></i><span class="tx"><span class="nm">${esc(corto(sel.nombre))}</span><span class="sub">${esc([sel.familia, sel.hex].filter(Boolean).join(' · '))}</span></span>
      ${hay('superior', sel.id) ? `<button type="button" class="text-btn" data-a="prenda-hoy" data-id="${esc(sel.id)}">Ver en OOTD</button>` : `<span class="nota">${NOM_ESTADO[estadoDePrenda(sel)]}</span>`}</div>` : '<p class="txt2">Agrega prendas superiores para ver tu paleta.</p>'}
    ${grupo('Colores estrella', sup.filter(c => Number(c.nivel) === 5))}
    ${grupo('Muy favorables', sup.filter(c => Number(c.nivel) === 4))}
    ${grupo('Con moderación', sup.filter(c => Number(c.nivel) > 0 && Number(c.nivel) <= 3))}
    ${grupo('Sin clasificar', sup.filter(c => !(Number(c.nivel) > 0)))}`;
}

function vAjustesPerfil() {
  const n = cola.length;
  const enlace = (t, a) => `<button type="button" class="sec-enlace" data-a="${a}">${t}${ICO.chevRight}</button>`;
  const fila = (t, sub, der) => `<div class="fila"><span class="tx"><span class="nm">${esc(t)}</span>${sub ? `<span class="sub">${sub}</span>` : ''}</span>${der}</div>`;
  return cabeza('Ajustes', { a: 'ir-sub' }) + `
    ${enlace('Apariencia', 'perf-abrir-apariencia')}${bloqueTemas('aj-tema', temaApp)}
    <div class="fila"><span class="tx"><span class="nm">Automático</span><span class="sub">Sigue el tema del teléfono</span></span>${sw('aj-auto', temaApp === 'auto', '', 'Seguir el tema del teléfono')}</div>
    <h2 class="sec-title con-linea">Estilo de prendas</h2>${segmento('aj-estilo-prendas', [['real', 'Realista'], ['svg', 'Ilustración']], estiloPrendas, 'Estilo de prendas')}
    <h2 class="sec-title con-linea">Color de acento</h2>${bloqueAcentos('aj-acento', acentoActual())}
    <div class="con-linea">${enlace(ICO.cloud + 'Sincronización', 'perf-abrir-sync')}</div>
    <div class="fila suelta"><span class="tx"><span class="nm">Automática</span><span class="sub">${n ? plural(n, 'cambio pendiente', 'cambios pendientes') : 'Todo sincronizado'}</span></span>${sw('sync-auto', autoSync, '', 'Sincronización automática')}</div>
    ${n ? `<div class="lista cajas">${pendientes(2)}</div>` : ''}${btnSync()}
    <h2 class="sec-title con-linea">Mis looks</h2>
    <div class="lista">
      ${fila('Solo prendas disponibles', '', sw('pref-sw', prefSi('solo_inventario'), 'data-k="solo_inventario"', 'Solo prendas disponibles'))}
      ${fila('Trabajo con playera de cambio', 'La misma base para la oficina y después', sw('pref-sw', prefSi('trabajo_con_cambio'), 'data-k="trabajo_con_cambio"', 'Trabajo con playera de cambio'))}
      ${fila('Solo mi contraste', 'Looks más cercanos a tu contraste', sw('pref-sw', prefSi('azar_solo_mi_contraste'), 'data-k="azar_solo_mi_contraste"', 'Solo mi contraste'))}
      <label class="fila"><span class="tx"><span class="nm">Mi contraste</span></span><select data-c="perfil" data-k="contraste">${NIV_CONTRASTE.map((v, i) => `<option value="${v}" ${metaContraste() === i ? 'selected' : ''}>${v}</option>`).join('')}</select>${ICO.chevDown}</label>
    </div>
    <h2 class="sec-title con-linea">Categorías que controlo</h2>
    <p class="nota">Las apagadas siempre cuentan como disponibles.</p>
    <div class="lista">${(D.categorias || []).filter(c => FUENTE[c.clave]).map(c => fila(c.nombre, '', sw('cat-inv', c.usa_inventario !== false, `data-k="${esc(c.clave)}"`, c.nombre))).join('')}</div>`;
}

/* Botón principal que se queda fijo abajo */
function stickyCtaActual() {
  const b = (a, t, v, x) => `<button type="button" class="btn prim" data-a="${a}" data-v="${v || ''}" ${x || ''}>${t}</button>`;
  if (tab === 'inventario' && subVista === 'inv-filtros') { const n = prendasFiltradas().length; return b('ir-sub', n ? 'Ver ' + plural(n, 'prenda', 'prendas') : 'Sin prendas con estos filtros', '', n ? '' : 'disabled'); }
  if (tab === 'inventario' && subVista === 'inv-nueva' && wiz) {
    if (wiz.paso === 5) return b('wiz-guardar', 'Guardar prenda');
    return b('wiz-seguir', wiz.revisado || wiz.paso === 4 || (wiz.paso === 3 && wiz.cat === 'accesorios') ? 'Revisar prenda' : 'Continuar');
  }
  if (tab === 'perfil' && subVista === 'perf-apariencia') return b('apar-aplicar', 'Aplicar cambios');
  if (tab === 'perfil' && subVista === 'perf-sync') return btnSync();
  return '';
}

/* La lectura de fotos y el escáner local viven en scanner.js */

/* ============================================================
   ACCIONES DE INVENTARIO, WIZARD Y PERFIL
   ============================================================ */
const filtrosVacios = () => ({ cat: '', familia: '', estados: [], estampado: '' });
const ACC_WARDROBE = {
  'inv-ver-todo'() { invBuscar = ''; invFiltros = filtrosVacios(); render(); },
  'inv-abrir-cat'(el) { guardarLugar(); invCatAbierta = el.dataset.v; invBannerGuardada = false; subVista = 'inv-cat'; render(); subir(); },
  'inv-abrir-filtros'() { guardarLugar(); invBannerGuardada = false; subVista = 'inv-filtros'; render(); subir(); },
  'inv-flt-quitar'(el) {
    if (el.dataset.k === 'estados') invFiltros.estados = invFiltros.estados.filter(x => x !== el.dataset.v);
    else invFiltros[el.dataset.k] = '';
    render();
  },
  'inv-flt-limpiar'() { invFiltros = filtrosVacios(); render(); },
  'inv-flt-familia'(el) { invFiltros.familia = invFiltros.familia === el.dataset.v ? '' : el.dataset.v; render(); },
  'inv-flt-estado'(el) {
    const v = el.dataset.v, l = invFiltros.estados;
    invFiltros.estados = l.includes(v) ? l.filter(x => x !== v) : l.concat(v);
    render();
  },

  'inv-abrir-prenda'(el) { guardarLugar(); invPrendaId = el.dataset.id; invBannerGuardada = false; invDesde = subVista === 'inv-cat' ? 'inv-cat' : ''; subVista = 'inv-prenda'; render(); subir(); },
  'inv-abrir-prenda-desde-perfil'(el) { cerrarHoja(); guardarLugar(); tab = 'inventario'; invPrendaId = el.dataset.id; invDesde = 'perfil'; subVista = 'inv-prenda'; render(); subir(); },
  'inv-volver'() {
    if (invDesde === 'perfil') { tab = 'perfil'; subVista = 'perf-probar'; } else subVista = invDesde;
    invDesde = '';
    render();
    volverALugar();
  },
  'inv-estado'(el) {
    const p = PID[el.dataset.id], v = el.dataset.v;
    if (!p) return;
    const cambios = v === 'comprar' ? { tengo: false } : { tengo: true, disponible: v === 'limpia' };
    cambiarPrenda(p, cambios);
    render();
    toast(v === 'limpia' ? 'Marcada como disponible' : v === 'lavado' ? 'Marcada en lavado' : 'Marcada por comprar');
  },
  'inv-ver-look'(el) {
    llevarAHoy(el.dataset.m === 'trabajo' ? 'trabajo' : 'normal', deClave(el.dataset.c));
    tab = 'hoy';
    subVista = '';
    render();
    subir();
  },
  'prenda-armar'(el) { partirDePrenda(el.dataset.id, 'armar'); },
  'prenda-hoy'(el) { partirDePrenda(el.dataset.id, 'hoy'); },

  'inv-editar-prenda'(el) {
    const p = PID[el.dataset.id]; if (!p) return;
    const est = estKey(p.estampado);
    abrirHoja('Editar prenda', `
      <label class="campo"><span>Nombre</span><input type="text" id="ed-nombre" value="${esc(p.nombre)}"></label>
      <div class="campo"><span>Color principal</span><div class="color-in">
        <input type="color" id="ed-color" value="${hexOk(p.hex) ? p.hex.toLowerCase() : '#781C32'}">
        <input type="text" id="ed-hex" value="${esc(p.hex || '')}" maxlength="7">
      </div></div>
      <label class="campo"><span>Estampado</span><select id="ed-estampado">${ESTAMPADOS.map(([v, t]) => `<option value="${v}" ${est === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="campo" id="ed-hex2-wrap" ${est || p.categoria === 'accesorios' ? '' : 'hidden'}><span>Segundo color</span><div class="color-in">
        <input type="color" id="ed-color2" value="${hexOk(p.hex2) ? p.hex2.toLowerCase() : '#EFE7D6'}">
        <input type="text" id="ed-hex2" value="${esc(p.hex2 || '')}" maxlength="7">
      </div></div>
      <label class="campo"><span>Nota</span><textarea id="ed-nota">${esc(p.nota || '')}</textarea></label>
      <button type="button" class="btn-link ojo mt2" data-a="inv-borrar-prenda" data-id="${esc(p.id)}">Eliminar prenda del clóset</button>`,
      `<button type="button" class="btn prim" data-a="inv-guardar-edicion" data-id="${esc(p.id)}">Guardar cambios</button>`);
  },
  'inv-guardar-edicion'(el) {
    const p = PID[el.dataset.id]; if (!p) return;
    const nombre = $('ed-nombre').value.trim();
    const hex = $('ed-hex').value.trim().toUpperCase();
    const est = $('ed-estampado').value;
    const hex2 = (est || p.categoria === 'accesorios') ? $('ed-hex2').value.trim().toUpperCase() : '';
    const nota = $('ed-nota').value.trim();
    if (!nombre) { toast('Escribe un nombre'); return; }
    if (!hexOk(hex)) { toast('Escribe un color como #781C32'); return; }
    if (hex2 && !hexOk(hex2)) { toast('Revisa el segundo color, por ejemplo #F2E6D3'); return; }
    cambiarPrenda(p, { nombre, hex, estampado: est, hex2: hexOk(hex2) ? hex2 : '', nota });
    cerrarHoja();
    render();
    toast('Prenda actualizada');
  },
  'inv-borrar-prenda'(el) {
    const p = PID[el.dataset.id]; if (!p) return;
    hojaConfirmar('Eliminar prenda', `¿Eliminar «${p.nombre}» y sus combinaciones?`, 'Eliminar', () => {
      D.prendas = D.prendas.filter(x => x.id !== p.id);
      D.combinaciones = D.combinaciones.filter(c => c.superior !== p.id && c.pantalon !== p.id && c.capa !== p.id && c.zapato_1 !== p.id && c.zapato_2 !== p.id);
      D.reglas = D.reglas.filter(r => r.si !== p.id && r.entonces !== p.id);
      if (typeof borrarFotoLocal === 'function') borrarFotoLocal(p.id);
      encolar({ action: 'prenda.delete', id: p.id });
      construir(); guardar(); if (az.listo) conservarOutfitHoy(); revalidar(); subVista = ''; render();
      toast('Prenda eliminada');
    });
  },

  /* --- WIZARD NUEVA PRENDA --- */
  'inv-abrir-wizard'(el) {
    if (typeof limpiarEscaner === 'function') limpiarEscaner('wiz');
    wiz = crearWizardInicial('', el.dataset.cat || '');
    invBannerGuardada = false;
    tab = 'inventario';
    subVista = 'inv-nueva';
    render();
    subir();
  },
  'wiz-cancelar'() { if (typeof limpiarEscaner === 'function') limpiarEscaner('wiz'); wiz = null; subVista = ''; render(); subir(); },
  'wiz-grupo'(el) { if (!wiz) return; const i = Number(el.dataset.v); wiz.grupo = wiz.grupo === i ? -1 : i; render(); },
  /* Desde Revisar: se corrige un paso y se regresa a la revisión */
  'wiz-paso'(el) { if (wiz) { wiz.revisado = true; wiz.paso = Number(el.dataset.v); render(); subir(); } },
  'wiz-seguir'() {
    if (!wiz) return;
    wiz.paso = wiz.revisado || (wiz.paso === 3 && wiz.cat === 'accesorios') ? 5 : wiz.paso + 1;
    wiz.revisado = false;
    render();
    subir();
  },
  'wiz-atras'() {
    if (!wiz) return;
    if (wiz.revisado) { wiz.revisado = false; wiz.paso = 5; }
    else wiz.paso = wiz.paso === 5 && wiz.cat === 'accesorios' ? 3 : Math.max(1, wiz.paso - 1);
    render();
    subir();
  },
  'wiz-tipo'(el) {
    if (!wiz) return;
    wiz.tipoId = el.dataset.id;
    wiz.cat = wiz.base && el.dataset.cat === 'superior' ? wiz.base : el.dataset.cat;
    wiz.tipoNombre = el.dataset.nom;
    const cortes = cortesParaTipo(wiz.tipoId, wiz.cat);
    if (!cortes.some(c => c.id === wiz.corte)) wiz.corte = (cortes.find(c => !c.mod) || cortes[0]).id;
    if (wiz.cat === 'accesorios') wiz.estampado = '';
    render();
  },
  'wiz-corte'(el) { if (wiz) { wiz.corte = el.dataset.v; render(); } },
  'wiz-color'(el) { if (wiz) { wiz.hex = el.dataset.hex; wiz.colorNombre = el.dataset.nom; render(); } },
  'wiz-elegir-color2'() {
    abrirHoja('Segundo color', `<div class="grid3">${COLORES_SEC_WIZ.concat({ hex: '#781C32', nombre: 'Vino' }, { hex: '#6F7045', nombre: 'Olivo' }, { hex: '#C9A24B', nombre: 'Dorado' }).map(c =>
      opcion('wiz-color2', '', c.nombre, `<i class="dot-c gde" style="background:${c.hex}"></i>`, mismoHex(wiz.hex2, c.hex), `data-hex="${c.hex}"`)).join('')}</div>
      <label class="btn sec mt2">${ICO.pencil}Otro tono<input type="color" class="vh" id="wiz-color2-in" value="${wiz.hex2.toLowerCase()}"></label>`);
  },
  'wiz-color2'(el) { if (wiz) { wiz.hex2 = el.dataset.hex; cerrarHoja(); render(); } },
  'wiz-est'(el) { if (wiz) { wiz.estampado = el.dataset.v; render(); } },
  'wiz-foto-abrir'() { const inp = $('wiz-foto'); if (inp) inp.click(); },
  'wiz-elegir-estado'() {
    abrirHoja('Estado', `<div class="lista">${Object.entries(NOM_ESTADO).map(([v, t]) => `<button type="button" class="fila" data-a="wiz-estado" data-v="${v}" aria-pressed="${wiz.estado === v}"><span class="tx"><span class="nm">${t}</span></span>${wiz.estado === v ? ICO.check : ''}</button>`).join('')}</div>`);
  },
  'wiz-estado'(el) { if (wiz) { wiz.estado = el.dataset.v; cerrarHoja(); render(); } },
  'wiz-guardar'() {
    if (!wiz) return;
    const tmp = prendaTempWizard();
    const nombre = (($('wiz-nombre-in') && $('wiz-nombre-in').value.trim()) || wiz.nombre || tmp.displayNombre).trim();
    const prefCat = { superior: 'sup', pantalon: 'pan', capa: 'cap', zapatos: 'zap', cinturon: 'cin', accesorios: 'acc', trabajo: 'tra' }[wiz.cat] || 'pr';
    const slug = sinAcentos(nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 26) || 'nueva';
    let id = `${prefCat}-${slug}`;
    if (PID[id]) id = `${id}-${Date.now().toString(36).slice(-4)}`;
    const val = validarPaleta(wiz.hex, wiz.cat, wiz.estampado, wiz.hex2);
    const prenda = {
      id,
      categoria: wiz.cat,
      nombre,
      hex: wiz.hex,
      hex2: (wiz.estampado || wiz.cat === 'accesorios') ? wiz.hex2 : '',
      familia: val.familia || wiz.colorNombre || nombreColorCercano(wiz.hex),
      nivel: val.nivel || 4,
      tengo: wiz.estado !== 'comprar',
      disponible: wiz.estado === 'limpia',
      nota: wiz.corte ? 'Corte ' + wiz.corte.toLowerCase() : '',
      metal: '',
      armazon: '',
      estampado: wiz.cat === 'accesorios' ? '' : wiz.estampado,
      corte: wiz.corte
    };
    const fotoParaGuardar = wiz.fotoDataUrl || '';
    guardarCorteLocal(id, wiz.corte);
    if (fotoParaGuardar && typeof guardarFotoLocal === 'function') guardarFotoLocal(id, fotoParaGuardar);
    if (typeof limpiarEscaner === 'function') limpiarEscaner('wiz');
    const { combinaciones, reglas } = generarCombosPara(prenda, val.ref);
    D.prendas.push(prenda);
    combinaciones.forEach(c => D.combinaciones.push(c));
    reglas.forEach(r => D.reglas.push(r));
    encolar({ action: 'prenda.add', prenda, combinaciones, reglas });
    construir();
    guardar();
    if (az.listo) conservarOutfitHoy();
    invFiltros = filtrosVacios();
    invBuscar = '';
    wiz = null;
    invBannerGuardada = true;
    subVista = '';
    render();
    subir();
  },

  /* --- PERFIL --- */
  'perf-sel-color'(el) { perfSel = el.dataset.id; render(); },
  'pr-foto-abrir'() { const inp = $('pr-foto'); if (inp) inp.click(); },
  'pr-agregar-prenda'() {
    if (typeof limpiarEscaner === 'function') limpiarEscaner('wiz');
    wiz = crearWizardInicial(probarHex, 'superior');
    tab = 'inventario';
    subVista = 'inv-nueva';
    render();
    subir();
  },
  'pr-ver-prendas'() {
    const l = prendasDelColor();
    if (l.length === 1) { ACC['inv-abrir-prenda-desde-perfil']({ dataset: { id: l[0].id } }); return; }
    hojaPrendasColor();
  },
  'perf-abrir-combos'(el) {
    const v = el.dataset.v;
    guardarLugar();
    subVista = 'perf-combos';
    render();
    subir();
    if (v === 'evitar' && $('evitar')) $('evitar').scrollIntoView({ block: 'center' });
  },
  'evitar-motivo'(el) { toast(el.dataset.v, 4500); },
  'combos-ver'(el) { llevarAHoy('normal', deClave(el.dataset.c)); irATab('hoy'); },
  'combos-probar'(el) {
    estiloHoy = el.dataset.v;
    guardarEstilos();
    az.modo = 'normal';
    az.actual = null;
    az.fijas = [];
    hoyDia = 'hoy';
    sortear();
    az.listo = true;
    irATab('hoy');
  },
  'perf-abrir-apariencia'() { guardarLugar(); perfDesde = subVista; subVista = 'perf-apariencia'; render(); subir(); },
  'perf-abrir-sync'() { guardarLugar(); perfDesde = subVista; subVista = 'perf-sync'; render(); subir(); },
  /* En Apariencia todo es una prueba hasta tocar «Aplicar cambios» */
  'apar-tema'(el) { aparDraft.tema = el.dataset.v; aplicarTema(aparDraft.tema, true); render(); },
  'apar-auto'() {
    const oscuro = matchMedia('(prefers-color-scheme: dark)').matches;
    aparDraft.tema = aparDraft.tema === 'auto' ? (oscuro ? 'dark' : 'light') : 'auto';
    aplicarTema(aparDraft.tema, true);
    render();
  },
  'apar-acento'(el) { aparDraft.accent = el.dataset.v; aplicarColor(aparDraft.accent); render(); },
  'apar-estilo-prendas'(el) { aparDraft.estilo = el.dataset.v === 'svg' ? 'svg' : 'real'; ponerEstiloPrendas(aparDraft.estilo, true); render(); },
  'apar-aplicar'() {
    const d = aparDraft;
    aparDraft = null;
    aplicarTema(d.tema);
    if (d.estilo) ponerEstiloPrendas(d.estilo);
    if (!mismoHex(d.accent, acentoActual())) ponerPref('color_app', d.accent);
    aplicarColor();
    subVista = perfDesde;
    render();
    subir();
    toast('Apariencia actualizada');
  },
  'aj-tema'(el) { aplicarTema(el.dataset.v); render(); },
  'aj-auto'() {
    aplicarTema(temaApp === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : 'auto');
    render();
  },
  'aj-estilo-prendas'(el) { ponerEstiloPrendas(el.dataset.v); render(); toast(estiloPrendas === 'real' ? 'Vista realista activa' : 'Vista ilustración activa', 2500); },
  'aj-acento'(el) { ponerPref('color_app', el.dataset.v); render(); },

  /* --- ESCÁNER Y FOTOS LOCALES --- */
  'inv-modo-foto'(el) {
    const p = PID[invPrendaId];
    if (!p) return;
    ponerUsaFotoReal(p.id, el.dataset.v === 'real');
    render();
  },
  'det-escaner-abrir'(el) {
    if (typeof getScan !== 'function') return;
    const s = getScan('det');
    s.abierto = true;
    s.prendaId = el.dataset.id || invPrendaId;
    render();
  },
  'det-escaner-cerrar'() { if (typeof limpiarEscaner === 'function') limpiarEscaner('det'); render(); },
  'det-foto-guardar'(el) {
    const id = el.dataset.id || invPrendaId;
    const s = typeof getScan === 'function' ? getScan('det') : null;
    if (!id || !s || !s.cutoutUrl) return;
    guardarFotoLocal(id, s.cutoutUrl);
    limpiarEscaner('det');
    render();
    toast('Foto real guardada en este dispositivo', 3200);
  },
  'det-foto-aplicar'(el) {
    const id = el.dataset.id || invPrendaId;
    const p = PID[id];
    const s = typeof getScan === 'function' ? getScan('det') : null;
    if (!p || !s) return;
    if (s.cutoutUrl) guardarFotoLocal(id, s.cutoutUrl);
    const res = s.resultado;
    if (res && hexOk(res.hex)) {
      const cambios = { hex: res.hex };
      if (res.esEstampado && hexOk(res.hex2) && p.categoria !== 'accesorios') {
        cambios.hex2 = res.hex2;
        if (res.patron) cambios.estampado = res.patron;
      }
      cambiarPrenda(p, cambios);
    }
    limpiarEscaner('det');
    render();
    toast('Foto y color actualizados', 3200);
  },
  'det-foto-quitar'(el) {
    const id = el.dataset.id || invPrendaId;
    if (!id) return;
    hojaConfirmar('Quitar foto real', 'La prenda volverá a mostrarse con su plantilla realista.', 'Quitar', () => {
      borrarFotoLocal(id);
      render();
      toast('Foto real eliminada');
    });
  },
  'scan-archivo'(el) { const inp = $(`${el.dataset.ctx || 'wiz'}-foto`); if (inp) inp.click(); },
  'scan-camara'(el) { if (typeof abrirCamaraEscaner === 'function') abrirCamaraEscaner(el.dataset.ctx || 'wiz'); },
  'scan-cam-cerrar'() { if (typeof cerrarCamaraEscaner === 'function') cerrarCamaraEscaner(); render(); },
  'scan-cam-capturar'(el) { if (typeof capturarCamaraEscaner === 'function') capturarCamaraEscaner(el.dataset.ctx || 'wiz'); },
  'scan-pegar'(el) { if (typeof pegarFotoEscaner === 'function') pegarFotoEscaner(el.dataset.ctx || 'wiz'); },
  'scan-balance'(el) { if (typeof alternarBalanceEscaner === 'function') alternarBalanceEscaner(el.dataset.ctx || 'wiz'); },
  'scan-usar-foto'(el) { if (typeof alternarUsarFotoEscaner === 'function') alternarUsarFotoEscaner(el.dataset.ctx || 'wiz'); },
  'scan-tap'(el, ev) {
    if (!ev || typeof muestrearPuntoEscaner !== 'function') return;
    const img = el.querySelector('img') || el;
    muestrearPuntoEscaner(el.dataset.ctx || 'wiz', ev.clientX, ev.clientY, img);
  },
  'sync-auto'() {
    autoSync = !autoSync;
    ls.set(K.autosync, autoSync);
    if (autoSync && cola.length) vaciar();
    render();
  },
  'sync-descartar'() {
    hojaConfirmar('Descartar cambios', `¿Descartar ${plural(cola.length, 'cambio pendiente', 'cambios pendientes')}?`, 'Descartar', () => {
      cola = [];
      if (!isDemoMode) ls.set(K.cola, cola);
      if (!isDemoMode && API) actualizar(); /* trae de vuelta lo que hay en la hoja */
      render();
      toast('Pendientes descartados');
    });
  },
  'pref-sw'(el) { const k = el.dataset.k; ponerPref(k, !prefSi(k)); render(); },
  'cat-inv'(el) {
    const c = CAT[el.dataset.k]; if (!c) return;
    c.usa_inventario = !c.usa_inventario;
    encolar({ action: 'categoria.update', clave: c.clave, cambios: { usa_inventario: c.usa_inventario } });
    aplicarInventario();
    if (az.listo) conservarOutfitHoy();
    revalidar();
    render();
  },
  'perf-editar-analisis'() {
    abrirHoja('Análisis de color', `
      <label class="campo"><span>Estación</span><input type="text" id="pa-est" value="${esc(pref.estacion || '')}"></label>
      <label class="campo"><span>Subtono</span><input type="text" id="pa-sub" value="${esc(pref.subtono || '')}"></label>
      <label class="campo"><span>Resumen</span><textarea id="pa-res">${esc(pref.resumen || '')}</textarea></label>`,
      `<button type="button" class="btn prim" data-a="perf-guardar-analisis">Guardar</button>`);
  },
  'perf-guardar-analisis'() {
    [['estacion', 'pa-est'], ['subtono', 'pa-sub'], ['resumen', 'pa-res']].forEach(([k, id]) => {
      const v = $(id).value.trim();
      if (v !== String(pref[k] || '')) ponerPref(k, v);
    });
    cerrarHoja();
    render();
    toast('Análisis guardado');
  },
  'cambiar-url'() { mostrarSetup(true); }
};

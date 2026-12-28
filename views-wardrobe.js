'use strict';
/* ============================================================
   MI CLÓSET — INVENTARIO, WIZARD NUEVA PRENDA (4 PASOS + REVISAR),
   FILTROS Y PERFIL (ABANICO, PROBAR COLOR, COMBINACIONES, APARIENCIA, SYNC)
   ============================================================ */

const _svg = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra || ''}>${d}</svg>`;

const ICO = {
  chevLeft: _svg('<path d="M15 6l-6 6 6 6"/>'),
  chevRight: _svg('<path d="M9 6l6 6-6 6"/>'),
  x: _svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  plus: _svg('<path d="M12 5v14M5 12h14"/>'),
  check: _svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', ' stroke-width="2.4"'),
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
  pencil: _svg('<path d="M14.5 5.5l4 4L9 19H5v-4z"/>'),
  refresh: _svg('<path d="M19.4 9A8 8 0 0 0 5.2 6.7M4.6 15a8 8 0 0 0 14.2 2.3"/><path d="M19.6 4.2V9h-4.8M4.4 19.8V15h4.8"/>'),
  washer: _svg('<rect x="4.5" y="3" width="15" height="18" rx="2.4"/><circle cx="12" cy="13.2" r="4.1"/><path d="M8 6.5h.01M11 6.5h5M8.6 13.4q1.7-1.3 3.4 0t3.4 0"/>'),
  bag: _svg('<path d="M6 8h12l1 12H5z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/>'),
  wand: _svg('<path d="M4 20L15 9M13 7l4 4M15 4v2M19 8h2M18 4l-1 1M19 12l1 1"/>'),
  gear: _svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'),
  dropper: _svg('<path d="M14.5 5.5l4 4M3.5 20.5l4.2-1 9.8-9.8-3.2-3.2-9.8 9.8-1 4.2z"/><path d="M13.5 6.5l4 4"/>'),
  layers: _svg('<path d="M12 4l8 4.5-8 4.5-8-4.5z"/><path d="M4 13l8 4.5 8-4.5"/><path d="M4 17.2l8 4.3 8-4.3"/>'),
  ban: _svg('<circle cx="12" cy="12" r="8.5"/><path d="M6.2 6.2l11.6 11.6"/>'),
  sun: _svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M5.5 18.5l1.6-1.6M16.9 7.1l1.6-1.6"/>'),
  cloudCheck: _svg('<path d="M7.5 18h9.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.8 3.8 3.8 0 0 0 7.5 18z"/><path d="M9.5 13.5l2 2 3.8-4"/>'),
  cloudSyncBig: _svg('<path d="M7 18.5h10a4.5 4.5 0 0 0 .9-8.9A6 6 0 0 0 6.5 8.4 4.2 4.2 0 0 0 7 18.5z"/><path d="M14.8 12.2a3 3 0 0 0-5.4-1M9.2 14.3a3 3 0 0 0 5.4 1"/><path d="M14.8 10.2v2h-2M9.2 16.3v-2h2"/>', ' style="width:74px;height:74px" stroke-width="1.5"'),
  clock: _svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  camera: _svg('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.4-2h4.2l1.4 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/>')
};

function sw(a, on, attrs, etiqueta) {
  return `<button type="button" class="switch" role="switch" aria-checked="${!!on}" data-a="${a}" ${attrs || ''} aria-label="${esc(etiqueta || '')}"><i></i></button>`;
}

const COLGADAS = ['superior', 'trabajo', 'capa', 'pantalon'];
const ganchoSvg = k => k === 'pantalon'
  ? '<svg class="gancho pinza" viewBox="0 0 44 18" aria-hidden="true"><path d="M19 5.5a3 3 0 1 1 3 3v4.5M5 13h34M9 13v4M35 13v4"/></svg>'
  : '<svg class="gancho" viewBox="0 0 44 22" aria-hidden="true"><path d="M19 5.5a3 3 0 1 1 3 3v4.5M22 13L7 21M22 13L37 21"/></svg>';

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
    if (tipoId === 'camisa' || tipoId === 'sueter' || tipoId === 'sudadera') {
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
      { id: 'Estructurado', nombre: 'Estructurado', mod: '' }
    ];
  }
  if (cat === 'pantalon') {
    return [
      { id: 'Slim', nombre: 'Slim', mod: 'slim' },
      { id: 'Recto', nombre: 'Recto', mod: '' },
      { id: 'Holgado', nombre: 'Holgado', mod: 'holgado' },
      { id: 'Tobillero', nombre: 'Tobillero', mod: 'slim' }
    ];
  }
  return [
    { id: 'Clásico', nombre: 'Clásico', mod: '' },
    { id: 'Casual', nombre: 'Casual', mod: '' },
    { id: 'Formal', nombre: 'Formal', mod: '' },
    { id: 'Deportivo', nombre: 'Deportivo', mod: '' }
  ];
}

const COLORES_BASE_WIZ = [
  { hex: '#781C32', nombre: 'Vino' },
  { hex: '#9D4B32', nombre: 'Terracota' },
  { hex: '#B9874E', nombre: 'Camel' },
  { hex: '#D6C4A3', nombre: 'Beige' },
  { hex: '#EFE7D6', nombre: 'Marfil' },
  { hex: '#5C6F4C', nombre: 'Olivo' },
  { hex: '#1F5560', nombre: 'Petróleo' },
  { hex: '#233349', nombre: 'Marino' },
  { hex: '#5D7FA3', nombre: 'Mezclilla' },
  { hex: '#634332', nombre: 'Café' },
  { hex: '#5E6064', nombre: 'Gris' },
  { hex: '#282726', nombre: 'Carbón' }
];

const COLORES_SEC_WIZ = [
  { hex: '#EFE7D6', nombre: 'Marfil' },
  { hex: '#D6C4A3', nombre: 'Beige' },
  { hex: '#233349', nombre: 'Marino' },
  { hex: '#5B402D', nombre: 'Café' },
  { hex: '#282726', nombre: 'Carbón' },
  { hex: '#FFFFFF', nombre: 'Blanco' }
];

function nombreColorCercano(hex) {
  if (!hexOk(hex)) return 'Sin color';
  let best = COLORES_BASE_WIZ[0], bestD = 999;
  COLORES_BASE_WIZ.forEach(c => { const d = dE(hex, c.hex); if (d < bestD) { bestD = d; best = c; } });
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

function crearWizardInicial(hexInit, catInit, hex2Init, estInit) {
  const todosTipos = TIPOS_MASCULINOS.flatMap(g => g.items);
  const defTipo = (catInit && todosTipos.find(t => t.cat === catInit)) || todosTipos[0];
  const hex = hexOk(hexInit) ? hexInit.toUpperCase() : '#781C32';
  return {
    paso: 1,
    buscarTipo: '',
    tipoId: defTipo.id,
    tipoNombre: defTipo.nombre,
    cat: defTipo.cat,
    corte: 'Recto',
    hex,
    colorNombre: nombreColorCercano(hex),
    estampado: estKey(estInit) || '',
    hex2: hexOk(hex2Init) ? hex2Init.toUpperCase() : '#EFE7D6',
    estado: 'limpia', // 'limpia' | 'lavado' | 'comprar'
    nombre: '',
    nota: '',
    fotoUrl: ''
  };
}

function prendaTempWizard() {
  if (!wiz) return null;
  const est = wiz.estampado;
  const nom = wiz.nombre.trim() || `${wiz.tipoNombre}${est ? ' de ' + nomEstampado(est).toLowerCase() : ''} ${(wiz.colorNombre || nombreColorCercano(wiz.hex)).toLowerCase()}`;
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
    if (invFiltros.estado && estadoDePrenda(p) !== invFiltros.estado) return false;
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
  return !!(invFiltros.cat || invFiltros.familia || invFiltros.estado || invFiltros.estampado);
}

function renderItemRack(p, esColgada) {
  const est = estadoDePrenda(p);
  const badge = est === 'lavado'
    ? `<span class="r-badge wash" title="En lavado">${ICO.washer}</span>`
    : est === 'comprar'
      ? `<span class="r-badge buy" title="Por comprar">${ICO.bag}</span>`
      : '';
  return `<button type="button" class="rack-item ${est === 'lavado' ? 'pausa' : est === 'comprar' ? 'falta' : ''}" data-a="inv-abrir-prenda" data-id="${esc(p.id)}">
    ${badge}
    <span class="r-art">${esColgada ? ganchoSvg(p.categoria) : ''}${dibujoDe(p)}</span>
    <span class="r-name">${esc(corto(p.nombre))}</span>
  </button>`;
}

function vInventario() {
  if (subVista === 'inv-nueva') return vWizardNuevaPrenda();
  if (subVista === 'inv-filtros') return vFiltrosInventario();
  if (subVista === 'inv-prenda') return vDetallePrenda();
  if (subVista === 'inv-cat') return vCategoriaInventario();

  const lista = prendasFiltradas();
  const activos = hayFiltrosInv();
  const ordenCats = ['superior', 'capa', 'pantalon', 'zapatos', 'cinturon', 'accesorios', 'trabajo'];
  const catsPresentes = ordenCats.filter(k => lista.some(p => p.categoria === k));

  const chipsFiltros = activos ? `<div class="mt1" style="display:flex;flex-wrap:wrap;gap:6px">
    ${invFiltros.cat ? `<button type="button" class="chip acc" data-a="inv-flt-quitar" data-k="cat">${esc(nomCat(invFiltros.cat))} ✕</button>` : ''}
    ${invFiltros.familia ? `<button type="button" class="chip acc" data-a="inv-flt-quitar" data-k="familia">${esc(invFiltros.familia)} ✕</button>` : ''}
    ${invFiltros.estado ? `<button type="button" class="chip acc" data-a="inv-flt-quitar" data-k="estado">${invFiltros.estado === 'limpia' ? 'Disponible' : invFiltros.estado === 'lavado' ? 'En lavado' : 'Por comprar'} ✕</button>` : ''}
    ${invFiltros.estampado ? `<button type="button" class="chip acc" data-a="inv-flt-quitar" data-k="estampado">${invFiltros.estampado === 'liso' ? 'Liso' : esc(nomEstampado(invFiltros.estampado))} ✕</button>` : ''}
  </div>` : '';

  return `
    <header class="topbar">
      <h1 class="page-title">Inventario</h1>
      <button type="button" class="icon-btn prim" data-a="inv-abrir-wizard" aria-label="Agregar nueva prenda">${ICO.plus}</button>
    </header>
    <div class="search-bar">
      <span class="s-ico">${ICO.search}</span>
      <input type="search" id="inv-buscar" value="${esc(invBuscar)}" placeholder="Buscar prendas" autocomplete="off" aria-label="Buscar prendas">
      ${invBuscar ? `<button type="button" class="s-btn" data-a="inv-buscar-limpiar" aria-label="Limpiar">${ICO.x}</button>` : ''}
      <button type="button" class="s-btn ${activos ? 'on' : ''}" data-a="inv-abrir-filtros" aria-label="Filtros">
        ${ICO.funnel}${activos ? '<i class="s-badge"></i>' : ''}
      </button>
    </div>
    ${chipsFiltros}
    ${invBannerGuardada ? `<div class="banner acc">${ICO.checkCircle}<span>Prenda guardada en tu inventario</span></div>` : ''}
    ${!catsPresentes.length
      ? `<div class="vacio">${ICO.hanger}<p class="sub-title">No encontramos prendas</p><p class="txt2">Prueba cambiando los filtros o agrega una prenda nueva a tu guardarropa.</p><button type="button" class="btn prim" data-a="inv-abrir-wizard">Agregar prenda</button></div>`
      : catsPresentes.map(k => {
          const items = lista.filter(p => p.categoria === k);
          const esColgada = COLGADAS.includes(k);
          return `<section class="rack-section">
            <button type="button" class="rack-head" data-a="inv-abrir-cat" data-v="${k}">
              <span><span class="sec-title">${esc(nomCat(k))}</span><span class="rack-count">${items.length}</span></span>
              <span class="flecha">›</span>
            </button>
            <div class="rack-wrap ${esColgada ? 'bar' : 'shelf'}">
              <div class="rack-scroll">${items.map(p => renderItemRack(p, esColgada)).join('')}</div>
            </div>
          </section>`;
        }).join('')}`;
}

function vCategoriaInventario() {
  const k = invCatAbierta || 'superior';
  const items = prendasFiltradas().filter(p => p.categoria === k);
  const esColgada = COLGADAS.includes(k);
  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Inventario</span></button>
      </div>
      <div class="topbar-center">${esc(nomCat(k))}</div>
      <button type="button" class="icon-btn prim" data-a="inv-abrir-wizard" data-cat="${k}" aria-label="Agregar">${ICO.plus}</button>
    </header>
    <p class="nota">${plural(items.length, 'prenda', 'prendas')} en esta categoría</p>
    <div class="rack-grid">${items.map(p => renderItemRack(p, esColgada)).join('')}</div>`;
}

/* Filtros de Inventario (Mockup 3, pantalla 3) */
function vFiltrosInventario() {
  const famsMap = {};
  (D.prendas || []).forEach(p => { if (p.familia && hexOk(p.hex) && !famsMap[p.familia]) famsMap[p.familia] = p.hex; });
  const familias = Object.keys(famsMap).length >= 4
    ? Object.entries(famsMap).slice(0, 8)
    : [['Marfil', '#EFE7D6'], ['Beige', '#D6C4A3'], ['Café', '#6D4730'], ['Vino', '#781C32'], ['Verde', '#5C6F4C'], ['Azul', '#233349'], ['Gris', '#7E8287'], ['Negro', '#282726']];

  const estOps = [
    ['limpia', 'Disponible', ICO.checkCircle, 'ok'],
    ['lavado', 'En lavado', ICO.washer, 'warn'],
    ['comprar', 'Por comprar', ICO.bag, 'neut']
  ];

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}</button>
      </div>
      <div class="topbar-center">Filtros</div>
      <button type="button" class="text-btn" data-a="inv-flt-limpiar">Limpiar</button>
    </header>

    <div class="lista mt1">
      <button type="button" class="fila" data-a="inv-flt-elegir-cat">
        <span class="tx"><span class="nm">Categoría</span></span>
        <span class="val">${invFiltros.cat ? esc(nomCat(invFiltros.cat)) : 'Todas'}<span class="flecha">›</span></span>
      </button>
    </div>

    <h2 class="sec-title mt3">Familia de color</h2>
    <div class="fam-grid mt1">
      ${familias.map(([nom, hex]) => {
        const on = sinAcentos(invFiltros.familia) === sinAcentos(nom);
        const inkChk = luz(hex) > 65 ? '#1C1A17' : '#FFFFFF';
        return `<button type="button" class="fam-btn" data-a="inv-flt-familia" data-v="${esc(nom)}" aria-pressed="${on}">
          <span class="fam-dot" style="background:${hex};color:${inkChk}">${on ? ICO.check : ''}</span>
          <span>${esc(nom)}</span>
        </button>`;
      }).join('')}
    </div>

    <h2 class="sec-title mt3">Estado</h2>
    <div class="lista mt1">
      ${estOps.map(([val, lbl, ico, cls]) => {
        const on = invFiltros.estado === val;
        return `<button type="button" class="fila" data-a="inv-flt-estado" data-v="${val}">
          <span class="fi ${cls}">${ico}</span>
          <span class="tx"><span class="nm">${lbl}</span></span>
          ${on ? `<span style="color:var(--acc)">${ICO.check}</span>` : ''}
        </button>`;
      }).join('')}
    </div>

    <div class="lista mt2">
      <button type="button" class="fila" data-a="inv-flt-elegir-est">
        <span class="tx"><span class="nm">Estampado</span></span>
        <span class="val">${invFiltros.estampado ? (invFiltros.estampado === 'liso' ? 'Liso' : esc(nomEstampado(invFiltros.estampado))) : 'Todos'}<span class="flecha">›</span></span>
      </button>
    </div>`;
}

/* Detalle de Prenda (Mockup 3, pantalla 4) */
function vDetallePrenda() {
  const p = PID[invPrendaId];
  if (!p) { subVista = ''; return vInventario(); }
  const est = estadoDePrenda(p);
  const looks = looksConPrenda(p, 4);
  const colDesc = [p.familia || nombreColorCercano(p.hex), p.hex2 && hexOk(p.hex2) ? nombreColorCercano(p.hex2).toLowerCase() : ''].filter(Boolean).join(' y ');

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Inventario</span></button>
      </div>
      <button type="button" class="text-btn" data-a="inv-editar-prenda" data-id="${esc(p.id)}">Editar</button>
    </header>
    <h1 class="page-title">${esc(p.nombre)}</h1>

    <section class="pr-hero">
      <div class="pr-art">${dibujoDe(p)}</div>
      <div class="pr-colors">
        <span class="dots-row">
          ${hexOk(p.hex) ? `<i class="dot-c" style="background:${p.hex}"></i>` : ''}
          ${hexOk(p.hex2) ? `<i class="dot-c" style="background:${p.hex2}"></i>` : ''}
        </span>
        <span>${esc(colDesc)}${nomEstampado(p.estampado) ? ' · ' + esc(nomEstampado(p.estampado)) : ''}</span>
      </div>
    </section>

    <div class="seg" role="group" aria-label="Estado de la prenda">
      <button type="button" data-a="inv-estado" data-id="${esc(p.id)}" data-v="limpia" aria-pressed="${est === 'limpia'}">Disponible</button>
      <button type="button" data-a="inv-estado" data-id="${esc(p.id)}" data-v="lavado" aria-pressed="${est === 'lavado'}">En lavado</button>
      <button type="button" data-a="inv-estado" data-id="${esc(p.id)}" data-v="comprar" aria-pressed="${est === 'comprar'}">Por comprar</button>
    </div>

    ${p.nota ? `<p class="txt2 mt2">${esc(p.nota)}</p>` : ''}

    <h2 class="sec-title mt3">Looks con esta prenda</h2>
    ${looks.length
      ? `<div class="looks-mini-grid">${looks.map(({ m, o }, i) => {
          const g = k => o[k] ? IDX[k][o[k]] : null;
          return `<button type="button" class="look-mini-card" data-a="inv-ver-look" data-m="${m}" data-c="${esc(clave(o))}" aria-label="Ver look ${i + 1}">
            ${figura(g(caraDe(m)), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), { sinAcc: true })}
          </button>`;
        }).join('')}</div>`
      : `<p class="nota mt1">Marca esta prenda como disponible para ver combinaciones sugeridas.</p>`}

    <div class="mt3">
      <button type="button" class="btn prim" data-a="prenda-armar" data-id="${esc(p.id)}">Armar un look</button>
    </div>`;
}

/* Wizard Nueva Prenda: 4 pasos + Revisar prenda (Mockups 2 y 3) */
function vWizardNuevaPrenda() {
  if (!wiz) wiz = crearWizardInicial();
  const paso = wiz.paso;
  const tmp = prendaTempWizard();

  /* Paso 5: Revisar prenda (Mockup 3, pantalla 1) */
  if (paso === 5) {
    const val = validarPaleta(wiz.hex, wiz.cat, wiz.estampado, wiz.hex2);
    const estTxt = wiz.estado === 'limpia' ? 'Disponible' : wiz.estado === 'lavado' ? 'En lavado' : 'Por comprar';
    return `
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="back-btn" data-a="wiz-paso" data-v="4">${ICO.chevLeft}</button>
        </div>
        <div class="topbar-center">Revisar prenda</div>
        <span style="width:40px"></span>
      </header>
      <div class="wiz-preview">${dibujoDe(tmp)}</div>
      ${!val.ok ? `<div class="banner warn">${ICO.ban}<span>${esc(val.motivo)}</span></div>` : `<div class="banner ok">${ICO.checkCircle}<span>${esc(val.motivo)}</span></div>`}
      <div class="lista mt2">
        <div class="fila">
          <span class="nm" style="min-width:84px">Nombre</span>
          <input type="text" id="wiz-nombre-in" value="${esc(wiz.nombre || tmp.displayNombre)}" style="flex:1;border:0;background:transparent;text-align:right;font-weight:600;outline:none" aria-label="Nombre de la prenda">
          <span style="color:var(--ink3)">${ICO.pencil}</span>
        </div>
        <button type="button" class="fila" data-a="wiz-paso" data-v="1">
          <span class="tx"><span class="nm">Tipo</span></span>
          <span class="val">${esc(wiz.tipoNombre)}<span class="flecha">›</span></span>
        </button>
        <button type="button" class="fila" data-a="wiz-paso" data-v="2">
          <span class="tx"><span class="nm">Corte</span></span>
          <span class="val">${esc(wiz.corte)}<span class="flecha">›</span></span>
        </button>
        <button type="button" class="fila" data-a="wiz-paso" data-v="3">
          <span class="tx"><span class="nm">Colores</span></span>
          <span class="val"><span class="dots-row"><i class="dot-c" style="background:${wiz.hex}"></i>${wiz.estampado || wiz.cat === 'accesorios' ? `<i class="dot-c" style="background:${wiz.hex2}"></i>` : ''}</span><span class="flecha">›</span></span>
        </button>
        ${wiz.cat !== 'accesorios' ? `<button type="button" class="fila" data-a="wiz-paso" data-v="4">
          <span class="tx"><span class="nm">Estampado</span></span>
          <span class="val">${wiz.estampado ? esc(nomEstampado(wiz.estampado)) : 'Liso'}<span class="flecha">›</span></span>
        </button>` : ''}
      </div>
      <div class="lista mt2">
        <button type="button" class="fila" data-a="wiz-ciclar-estado">
          <span class="tx"><span class="nm">Estado</span></span>
          <span class="val" style="color:var(--acc);font-weight:650">${estTxt}<span class="flecha">›</span></span>
        </button>
      </div>`;
  }

  const headerWiz = `
    <header class="topbar">
      <div class="topbar-left">
        ${paso === 1
          ? `<button type="button" class="text-btn" data-a="wiz-cancelar">Cancelar</button>`
          : `<button type="button" class="back-btn" data-a="wiz-paso" data-v="${paso - 1}">${ICO.chevLeft}</button>`}
      </div>
      <div class="topbar-center">Nueva prenda</div>
      <span class="nota" style="font-weight:600">${paso} de 4</span>
    </header>
    <div class="wiz-progress" aria-label="Paso ${paso} de 4">
      ${[1, 2, 3, 4].map(i => `<i class="${i <= paso ? 'on' : ''}"></i>`).join('')}
    </div>`;

  /* Paso 1: Tipo de prenda (Masculino) */
  if (paso === 1) {
    const q = sinAcentos(wiz.buscarTipo || '');
    return headerWiz + `
      <h1 class="page-title">Tipo de prenda</h1>
      <div class="search-bar">
        <span class="s-ico">${ICO.search}</span>
        <input type="search" id="wiz-buscar-tipo" value="${esc(wiz.buscarTipo)}" placeholder="Buscar tipo (ej. camisa, chino, tenis)" autocomplete="off">
      </div>
      ${TIPOS_MASCULINOS.map(g => {
        const items = g.items.filter(it => !q || sinAcentos(it.nombre + ' ' + g.grupo).includes(q));
        if (!items.length) return '';
        return `<h2 class="sec-title mt3">${esc(g.grupo)}</h2>
          <div class="wiz-grid2">
            ${items.map(it => {
              const on = wiz.tipoId === it.id;
              return `<button type="button" class="wiz-opt" data-a="wiz-tipo" data-id="${it.id}" data-cat="${it.cat}" data-nom="${esc(it.nombre)}" aria-pressed="${on}">
                ${on ? `<span class="w-chk">${ICO.check}</span>` : ''}
                <span class="w-art">${dibujoDe(it.sample)}</span>
                <span class="w-nm">${esc(it.nombre)}</span>
              </button>`;
            }).join('')}
          </div>`;
      }).join('')}`;
  }

  /* Paso 2: Corte */
  if (paso === 2) {
    const cortes = cortesParaTipo(wiz.tipoId, wiz.cat);
    const neutral = { categoria: wiz.cat, nombre: `${wiz.tipoNombre} ${wiz.corte}`, hex: '#D8D5CE', corte: wiz.corte };
    return headerWiz + `
      <h1 class="page-title">Corte</h1>
      <div class="wiz-preview">${dibujoDe(neutral)}</div>
      <div class="wiz-grid2">
        ${cortes.map(ct => {
          const on = wiz.corte === ct.id;
          const samp = { categoria: wiz.cat, nombre: `${wiz.tipoNombre} ${ct.mod}`, hex: '#D8D5CE', corte: ct.mod };
          return `<button type="button" class="wiz-opt compact" data-a="wiz-corte" data-v="${esc(ct.id)}" aria-pressed="${on}">
            ${on ? `<span class="w-chk">${ICO.check}</span>` : ''}
            <span class="w-art">${dibujoDe(samp)}</span>
            <span class="w-nm">${esc(ct.nombre)}</span>
          </button>`;
        }).join('')}
      </div>`;
  }

  /* Paso 3: Color */
  if (paso === 3) {
    const val = validarPaleta(wiz.hex, wiz.cat, '', '');
    const muestraCol = Object.assign({}, tmp, { estampado: '' });
    return headerWiz + `
      <h1 class="page-title">Color</h1>
      <div class="wiz-preview">${dibujoDe(muestraCol)}</div>
      <h2 class="sec-title">Color principal</h2>
      <div class="swatch-grid">
        ${COLORES_BASE_WIZ.map(c => {
          const on = mismoHex(wiz.hex, c.hex);
          const inkChk = luz(c.hex) > 66 ? '#1C1A17' : '#FFFFFF';
          return `<button type="button" class="swatch-btn" data-a="wiz-color" data-hex="${c.hex}" data-nom="${esc(c.nombre)}" style="background:${c.hex};color:${inkChk}" aria-pressed="${on}" aria-label="${esc(c.nombre)}">${on ? ICO.check : ''}</button>`;
        }).join('')}
      </div>
      <div class="color-pill-bar">
        <i class="dot-c" style="width:24px;height:24px;background:${wiz.hex}"></i>
        <span style="font-weight:700">${esc(wiz.colorNombre || nombreColorCercano(wiz.hex))}</span>
        <input type="text" id="wiz-hex-in" value="${esc(wiz.hex)}" maxlength="7" class="hex-tx" style="width:76px;border:0;background:transparent;text-align:right;outline:none" aria-label="Código HEX">
        <label style="cursor:pointer;display:inline-flex;color:var(--ink2)" title="Elegir tono exacto">
          ${ICO.pencil}
          <input type="color" id="wiz-color-in" value="${wiz.hex.toLowerCase()}" class="vh">
        </label>
      </div>
      <button type="button" class="btn-link-center mt1" data-a="wiz-foto-abrir">${ICO.dropper}<span>Tomar color de una foto</span></button>
      <input type="file" id="wiz-foto" class="vh" accept="image/*">
      <div class="lienzo" id="wiz-lienzo" hidden><canvas id="wiz-canvas"></canvas><i class="mira" id="wiz-mira" hidden></i></div>
      <div class="banner ${val.ok ? 'ok' : 'warn'} mt1">${val.ok ? ICO.checkCircle : ICO.ban}<span>${esc(val.motivo)}</span></div>`;
  }

  /* Paso 4: Estampado */
  return headerWiz + `
    <h1 class="page-title">Estampado</h1>
    <div class="wiz-preview">${dibujoDe(tmp)}</div>
    <div class="wiz-grid3">
      ${ESTAMPADOS.map(([id, nom]) => {
        const on = wiz.estampado === id;
        const tileStyle = fill({ hex: wiz.hex, hex2: wiz.hex2, estampado: id });
        return `<button type="button" class="wiz-opt compact" data-a="wiz-est" data-v="${id}" aria-pressed="${on}">
          ${on ? `<span class="w-chk">${ICO.check}</span>` : ''}
          <span class="pat-tile" style="${tileStyle}"></span>
          <span class="w-nm">${esc(nom)}</span>
        </button>`;
      }).join('')}
    </div>
    ${wiz.estampado ? `<div class="color-pill-bar mt2">
      <span style="font-weight:600;flex:1">Color de ${esc(nomEstampado(wiz.estampado).toLowerCase())}</span>
      <span style="display:inline-flex;gap:6px;align-items:center">
        ${COLORES_SEC_WIZ.map(c => `<button type="button" class="dot-c" data-a="wiz-color2" data-hex="${c.hex}" style="width:24px;height:24px;background:${c.hex};${mismoHex(wiz.hex2, c.hex) ? 'outline:2px solid var(--acc);outline-offset:2px' : ''}" aria-label="${esc(c.nombre)}"></button>`).join('')}
        <label style="cursor:pointer;display:inline-flex;color:var(--ink2)" title="Otro tono">
          ${ICO.pencil}
          <input type="color" id="wiz-color2-in" value="${wiz.hex2.toLowerCase()}" class="vh">
        </label>
      </span>
    </div>` : ''}`;
}

/* ============================================================
   PANTALLA 4: PERFIL, ABANICO, PROBAR COLOR, COMBINACIONES, APARIENCIA, SYNC
   ============================================================ */
function svgAbanico(colores) {
  const lista = colores.length ? colores.slice(0, 12) : ['#EFE7D6', '#DFC67E', '#C98A4B', '#AE583B', '#883534', '#5A1B2A', '#1F4B57', '#2B5B4A', '#4D6B44', '#869A64', '#7C624A', '#442C1F'];
  const n = lista.length;
  const cx = 140, cy = 140, rOut = 126, rIn = 18;
  const startDeg = -180, endDeg = 0;
  const step = (endDeg - startDeg) / n;
  const rad = d => d * Math.PI / 180;
  const wedges = lista.map((hex, i) => {
    const a1 = rad(startDeg + i * step);
    const a2 = rad(startDeg + (i + 1) * step + .6);
    const x1 = (cx + rOut * Math.cos(a1)).toFixed(1), y1 = (cy + rOut * Math.sin(a1)).toFixed(1);
    const x2 = (cx + rOut * Math.cos(a2)).toFixed(1), y2 = (cy + rOut * Math.sin(a2)).toFixed(1);
    const ix2 = (cx + rIn * Math.cos(a2)).toFixed(1), iy2 = (cy + rIn * Math.sin(a2)).toFixed(1);
    const ix1 = (cx + rIn * Math.cos(a1)).toFixed(1), iy1 = (cy + rIn * Math.sin(a1)).toFixed(1);
    return `<path d="M${ix1} ${iy1} L${x1} ${y1} A${rOut} ${rOut} 0 0 1 ${x2} ${y2} L${ix2} ${iy2} Z" fill="${hex}" stroke="var(--bg)" stroke-width="1.2"/>`;
  }).join('');
  return `<svg viewBox="0 0 280 156" aria-hidden="true">
    ${wedges}
    <circle cx="${cx}" cy="${cy}" r="13" fill="var(--surface)" stroke="var(--line2)" stroke-width="1.5"/>
  </svg>`;
}

function vPerfil() {
  if (subVista === 'perf-paleta') return vPaletaCompleta();
  if (subVista === 'perf-probar') return vProbarColor();
  if (subVista === 'perf-combos') return vCombinaciones();
  if (subVista === 'perf-apariencia') return vApariencia();
  if (subVista === 'perf-sync') return vSincronizacion();
  if (subVista === 'perf-ajustes') return vAjustesPerfil();

  const sup = (FUENTE.superior || []).filter(p => hexOk(p.hex));
  const abanicoColores = sup.slice().sort((a, b) => luz(b.hex) - luz(a.hex)).map(p => p.hex);
  const contrasteTxt = 'Contraste ' + NIV_CONTRASTE[metaContraste()].toLowerCase();

  return `
    <header class="topbar">
      <h1 class="page-title">Perfil</h1>
      <button type="button" class="icon-btn" data-a="ir-sub" data-v="perf-ajustes" aria-label="Ajustes">${ICO.gear}</button>
    </header>

    <section class="profile-hero">
      <button type="button" class="fan-btn" data-a="ir-sub" data-v="perf-paleta" aria-label="Explorar mi paleta completa">
        ${svgAbanico(abanicoColores)}
      </button>
      <p class="fan-season">${esc(pref.estacion || 'Otoño profundo')}</p>
      <p class="fan-sub">${esc(contrasteTxt)}</p>
      <button type="button" class="text-btn mt1" data-a="perf-abrir-probar">${ICO.dropper}<span>Probar color</span></button>
    </section>

    <div class="lista mt1">
      <button type="button" class="fila" data-a="perf-abrir-combos" data-v="combinar">
        <span class="fi">${ICO.layers}</span>
        <span class="tx"><span class="nm">Combinaciones</span></span>
        <span class="flecha">›</span>
      </button>
      <button type="button" class="fila" data-a="perf-abrir-combos" data-v="evitar">
        <span class="fi ojo">${ICO.ban}</span>
        <span class="tx"><span class="nm">Colores a evitar</span></span>
        <span class="flecha">›</span>
      </button>
      <button type="button" class="fila" data-a="perf-abrir-apariencia">
        <span class="fi">${ICO.sun}</span>
        <span class="tx"><span class="nm">Apariencia</span></span>
        <span class="flecha">›</span>
      </button>
      <button type="button" class="fila" data-a="ir-sub" data-v="perf-sync">
        <span class="fi ${cola.length ? 'warn' : 'ok'}">${ICO.cloudCheck}</span>
        <span class="tx"><span class="nm">Sincronización</span>${cola.length ? `<span class="sub warn-tx">${plural(cola.length, 'cambio pendiente', 'cambios pendientes')}</span>` : ''}</span>
        <span class="flecha">›</span>
      </button>
    </div>`;
}

/* Probar color (Mockup 6, pantalla 1) */
function vProbarColor() {
  const { lista, parecido } = evaluarColor(probarHex);
  const top = lista[0];
  const enPaleta = top && !top.evitar && top.d < 22;
  const combinalo = sugerirCombinacionesColor(probarHex);
  const cercana = parecido[0] ? parecido[0].p : null;
  const colNombre = nombreColorCercano(probarHex);

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Probar color</div>
      <span style="width:40px"></span>
    </header>

    <div class="test-swatch-hero" style="background:${probarHex}"></div>

    <div class="color-pill-bar">
      <span style="font-weight:700">${esc(colNombre)}</span>
      <input type="text" id="pr-hex-in" value="${esc(probarHex)}" maxlength="7" class="hex-tx" style="width:82px;border:0;background:transparent;text-align:right;outline:none" aria-label="Código HEX">
      <label style="cursor:pointer;display:inline-flex;color:var(--ink2)" title="Elegir tono">
        ${ICO.pencil}
        <input type="color" id="pr-color-in" value="${probarHex.toLowerCase()}" class="vh">
      </label>
    </div>

    <div style="display:flex;justify-content:center;gap:14px;margin-top:6px">
      <label class="text-btn" style="cursor:pointer">${ICO.dropper}<span>Elegir otro color</span><input type="color" id="pr-color-in" value="${probarHex.toLowerCase()}" class="vh"></label>
      <button type="button" class="text-btn" data-a="pr-foto-abrir">${ICO.camera}<span>Desde foto</span></button>
    </div>
    <input type="file" id="pr-foto" class="vh" accept="image/*">
    <div class="lienzo" id="pr-lienzo" hidden><canvas id="pr-canvas"></canvas><i class="mira" id="pr-mira" hidden></i></div>

    <div class="banner ${enPaleta ? 'ok' : 'ojo'} mt2">
      ${enPaleta ? ICO.checkCircle : ICO.ban}
      <div>
        <div style="font-weight:700">${enPaleta ? 'En tu paleta' : (top && top.evitar ? 'Conviene evitar cerca del rostro' : 'Fuera de tu paleta')}</div>
        <div style="font-size:12.5px;opacity:.88;font-weight:500">${esc(pref.estacion || 'Otoño profundo')}${top ? ' · parecido a ' + esc(corto(top.c.nombre)) : ''}</div>
      </div>
    </div>

    ${combinalo.length ? `<h2 class="sec-title mt3">Combínalo con</h2>
      <div class="combo-circles mt1">
        ${combinalo.map(c => `<div class="combo-circle-item"><b style="background:${c.hex}"></b><span>${esc(c.nombre)}</span></div>`).join('')}
      </div>` : ''}

    ${cercana ? `<div class="lista mt2">
      <button type="button" class="fila" data-a="inv-abrir-prenda-desde-perfil" data-id="${esc(cercana.id)}">
        <span style="width:42px;height:42px;display:inline-flex;align-items:center;justify-content:center;--u:.26px">${dibujoDe(cercana)}</span>
        <span class="tx"><span class="nm">${esc(cercana.nombre)}</span><span class="sub">Ya tienes este tono en tu clóset</span></span>
        <span class="flecha">›</span>
      </button>
    </div>` : ''}

    <div class="mt3">
      <button type="button" class="btn prim" data-a="pr-agregar-prenda">Agregar prenda con este color</button>
    </div>`;
}

/* Combinaciones & Colores a evitar (Mockup 6, pantalla 2) */
function vCombinaciones() {
  const evitar = D.evitar || [];
  const lookEj = PERSONAL[0] || TRABAJO[0];
  const g = k => lookEj && lookEj[k] ? IDX[k][lookEj[k]] : null;
  const arribaK = lookEj && lookEj.superior ? 'superior' : 'trabajo';
  const c = lookEj ? contraste(lookEj, arribaK) : null;

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Combinaciones</div>
      <span style="width:40px"></span>
    </header>

    <div class="seg" role="group" aria-label="Tipo de guía">
      <button type="button" data-a="combos-tab" data-v="combinar" aria-pressed="${combosTab === 'combinar'}">Combinar</button>
      <button type="button" data-a="combos-tab" data-v="evitar" aria-pressed="${combosTab === 'evitar'}">Evitar</button>
    </div>

    ${combosTab === 'evitar'
      ? `<p class="txt2 mt2">Estos tonos restan frescura cerca del rostro según tu estación (${esc(pref.estacion || 'Otoño profundo')}).</p>
         <div class="lista mt2">
           ${evitar.map(e => `<div class="fila">
             <i class="dot-c" style="width:36px;height:36px;background:${e.hex}"></i>
             <span class="tx"><span class="nm">${esc(e.nombre)}</span>${e.motivo || e.nota ? `<span class="sub">${esc(e.motivo || e.nota)}</span>` : ''}</span>
           </div>`).join('') || '<div class="fila"><span class="tx"><span class="nm">Sin colores registrados</span></span></div>'}
         </div>`
      : `<h2 class="sub-title mt3">Dos neutros y un acento</h2>
         <div class="combo-circles mt1">
           <div class="combo-circle-item"><b style="background:#D6C4A3"></b><span>Beige</span></div>
           <div class="combo-circle-item"><b style="background:#6D4730"></b><span>Café</span></div>
           <div class="combo-circle-item"><b style="background:#781C32"></b><span>Vino</span></div>
         </div>
         ${lookEj ? `<div style="display:flex;flex-direction:column;align-items:center;padding:16px 0 8px">
           <div class="combo-fig">${figura(g(arribaK), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'))}</div>
           ${c ? `<span class="chip ok mt1">${ICO.checkSm}Contraste ${c.nombre.toLowerCase()}</span>` : ''}
         </div>` : ''}

         <h2 class="sec-title mt2">Otras fórmulas de tu clóset</h2>
         <div class="lista mt1">
           ${ESTILOS.map(e => {
             const n = (contarEstilos(PERSONAL, 'normal')[e.id] || 0);
             return `<button type="button" class="fila" data-a="combos-probar" data-v="${e.id}">
               <span class="dots-row">${e.ej.map(h => `<i class="dot-c" style="width:16px;height:16px;background:${h}"></i>`).join('')}</span>
               <span class="tx"><span class="nm">${esc(e.tituloFormula)}</span><span class="sub">${esc(e.que)}</span></span>
               <span class="val">${n}<span class="flecha">›</span></span>
             </button>`;
           }).join('')}
         </div>

         ${evitar.length ? `<div class="card mt3">
           <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
             <span class="sec-title">Colores a evitar</span>
             <button type="button" class="text-btn" data-a="combos-tab" data-v="evitar" style="min-height:28px">Ver todos</button>
           </div>
           <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center">
             ${evitar.slice(0, 3).map(e => `<div class="combo-circle-item"><b style="width:42px;height:42px;background:${e.hex}"></b><span style="font-size:12px">${esc(e.nombre)}</span></div>`).join('')}
           </div>
         </div>` : ''}`}`;
}

/* Apariencia (Mockup 6, pantalla 3 — tema claro/oscuro + acentos editoriales no-Apple) */
function vApariencia() {
  const o = PERSONAL[0] || TRABAJO[0];
  const g = k => o && o[k] ? IDX[k][o[k]] : null;
  const miniFig = o ? figura(g(o.superior ? 'superior' : 'trabajo'), g('capa'), g('cinturon'), g('pantalon'), g('zapatos'), g('accesorios'), { sinAcc: true }) : '';
  const isAuto = aparDraft.tema === 'auto';
  const curLight = aparDraft.tema === 'light';
  const curDark = aparDraft.tema === 'dark';

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Apariencia</div>
      <span style="width:40px"></span>
    </header>

    <h2 class="sec-title mt2">Tema</h2>
    <div class="theme-previews">
      <button type="button" class="theme-opt" data-a="apar-tema" data-v="light" aria-pressed="${curLight}">
        <div class="theme-phone is-light">
          <div class="tp-bar"></div>
          <div class="tp-fig">${miniFig}</div>
          <div class="tp-cta" style="background:${aparDraft.accent}"></div>
        </div>
        <span class="radio-label"><i class="radio-ring" style="${curLight ? 'border-color:var(--acc)' : ''}"></i>Claro</span>
      </button>
      <button type="button" class="theme-opt" data-a="apar-tema" data-v="dark" aria-pressed="${curDark}">
        <div class="theme-phone is-dark">
          <div class="tp-bar"></div>
          <div class="tp-fig">${miniFig}</div>
          <div class="tp-cta" style="background:${aparDraft.accent}"></div>
        </div>
        <span class="radio-label"><i class="radio-ring" style="${curDark ? 'border-color:var(--acc)' : ''}"></i>Oscuro</span>
      </button>
    </div>

    <div class="lista mt3">
      <div class="fila">
        <span class="tx"><span class="nm">Automático</span><span class="sub">Sigue la configuración del sistema</span></span>
        ${sw('apar-auto', isAuto, '', 'Tema automático')}
      </div>
    </div>

    <h2 class="sec-title mt3">Color de acento</h2>
    <div class="accent-row mt1">
      ${ACENTOS_CURADOS.map(a => {
        const on = mismoHex(aparDraft.accent, a.hex);
        return `<button type="button" class="accent-dot" data-a="apar-acento" data-v="${a.hex}" style="background:${a.hex}" aria-pressed="${on}" aria-label="${esc(a.nombre)}">${on ? ICO.check : ''}</button>`;
      }).join('')}
    </div>`;
}

/* Sincronización (Mockup 6, pantalla 4) */
function vSincronizacion() {
  const n = cola.length;
  const horaTxt = D && D.cuando
    ? 'Última vez, ' + new Date(D.cuando).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
    : 'Aún sin sincronizar';

  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Sincronización</div>
      <span style="width:40px"></span>
    </header>

    <div class="sync-hero">
      <div class="sync-cloud ${cargando || enviando ? 'spin' : ''}">${ICO.cloudSyncBig}</div>
      <h1 class="sub-title" style="font-size:22px">${n ? plural(n, 'cambio pendiente', 'cambios pendientes') : 'Todo sincronizado'}</h1>
      <p class="nota mt1">${esc(horaTxt)}${isDemoMode ? ' · Modo ejemplo' : ''}</p>
    </div>

    <div class="lista mt2">
      <div class="fila">
        <span class="tx"><span class="nm">Sincronización automática</span><span class="sub">Envía tus cambios al instante a Google Sheets</span></span>
        ${sw('sync-auto', autoSync, '', 'Sincronización automática')}
      </div>
    </div>

    ${n ? `<h2 class="sec-title mt3">Pendientes</h2>
      <div class="lista mt1">
        ${cola.map(op => {
          const info = etiquetaCola(op);
          const thumb = info.prenda
            ? `<span style="width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;--u:.24px">${dibujoDe(info.prenda)}</span>`
            : `<span class="fi neut">${ICO.layers}</span>`;
          return `<div class="fila">
            ${thumb}
            <span class="tx"><span class="nm">${esc(info.titulo)}</span><span class="sub">${esc(info.tipo)}</span></span>
            <span style="color:var(--ink3)">${ICO.clock}</span>
          </div>`;
        }).join('')}
      </div>
      <button type="button" class="btn-link-center peligro mt1" data-a="sync-descartar">Descartar cambios pendientes</button>` : ''}

    <div class="mt2" style="text-align:center">
      <button type="button" class="text-btn muted" data-a="cambiar-url">Configurar URL de Google Sheets</button>
    </div>`;
}

/* Paleta completa interactiva */
function vPaletaCompleta() {
  const sup = FUENTE.superior || [];
  const sel = (perfSel && PID[perfSel]) || sup[0];
  const grupo = (titulo, items) => items.length ? `<h2 class="sec-title mt3">${titulo}</h2>
    <div class="muestrario">${items.map(c => `<button type="button" class="pal ${sel && sel.id === c.id ? 'sel' : ''}" data-a="perf-sel-color" data-id="${esc(c.id)}">
      <b style="${fill(c)}"></b><span>${esc(corto(c.nombre))}</span>
    </button>`).join('')}</div>` : '';
  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Mi paleta</div>
      <span style="width:40px"></span>
    </header>
    ${sel ? `<div class="card mt1" style="display:flex;align-items:center;gap:12px">
      <span style="width:48px;height:48px;display:inline-flex;align-items:center;justify-content:center;--u:.30px">${dibujoDe(sel)}</span>
      <div style="flex:1;min-width:0">
        <div style="font-weight:700">${esc(sel.nombre)}</div>
        <div class="nota">${esc(sel.hex || '')}${sel.familia ? ' · ' + esc(sel.familia) : ''}</div>
      </div>
      <button type="button" class="btn sec chico" data-a="prenda-hoy" data-id="${esc(sel.id)}">Usar</button>
    </div>` : ''}
    ${grupo('Colores estrella', sup.filter(c => Number(c.nivel) === 5))}
    ${grupo('Muy favorables', sup.filter(c => Number(c.nivel) === 4))}
    ${grupo('Con moderación', sup.filter(c => Number(c.nivel) > 0 && Number(c.nivel) <= 3))}`;
}

/* Ajustes del perfil (engranaje) */
function vAjustesPerfil() {
  return `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="back-btn" data-a="ir-sub" data-v="">${ICO.chevLeft}<span>Perfil</span></button>
      </div>
      <div class="topbar-center">Ajustes</div>
      <span style="width:40px"></span>
    </header>
    <h2 class="sec-title mt2">Preferencias de outfits</h2>
    <div class="lista mt1">
      <div class="fila">
        <span class="tx"><span class="nm">Solo mis prendas disponibles</span><span class="sub">Apágalo para inspirarte con toda tu paleta</span></span>
        ${sw('pref-sw', si(pref.solo_inventario), 'data-k="solo_inventario"', 'Solo disponibles')}
      </div>
      <div class="fila">
        <span class="tx"><span class="nm">Trabajo con playera de cambio</span><span class="sub">Misma base para oficina y después</span></span>
        ${sw('pref-sw', prefSi('trabajo_con_cambio'), 'data-k="trabajo_con_cambio"', 'Trabajo con cambio')}
      </div>
      <div class="fila">
        <span class="tx"><span class="nm">Contraste personal</span></span>
        <select data-c="perfil" data-k="contraste" style="border:1px solid var(--line2);border-radius:10px;padding:6px 10px;background:var(--surface)">
          ${NIV_CONTRASTE.map(v => `<option value="${v}" ${String(pref.contraste || 'Medio-alto') === v ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
      </div>
      <div class="fila">
        <span class="tx"><span class="nm">Estación de color</span><span class="sub">${esc(pref.estacion || 'Otoño profundo')}</span></span>
        <button type="button" class="text-btn" data-a="perf-editar-analisis">Editar</button>
      </div>
    </div>

    <h2 class="sec-title mt3">Categorías en inventario</h2>
    <div class="lista mt1">
      ${(D.categorias || []).filter(c => FUENTE[c.clave]).map(c => `<div class="fila">
        <span class="tx"><span class="nm">${esc(c.nombre)}</span></span>
        ${sw('cat-inv', c.usa_inventario !== false, `data-k="${esc(c.clave)}"`, c.nombre)}
      </div>`).join('')}
    </div>

    <div class="mt3">
      <button type="button" class="btn sec" data-a="cambiar-url">Cambiar URL de Google Sheets</button>
    </div>`;
}

/* Sticky CTA inferior para pantallas sin barra de pestañas */
function stickyCtaActual() {
  if (tab === 'inventario' && subVista === 'inv-filtros') {
    const n = prendasFiltradas().length;
    return `<button type="button" class="btn prim" data-a="ir-sub" data-v="">Ver ${plural(n, 'prenda', 'prendas')}</button>`;
  }
  if (tab === 'inventario' && subVista === 'inv-nueva' && wiz) {
    if (wiz.paso < 4) return `<button type="button" class="btn prim" data-a="wiz-paso" data-v="${wiz.paso + 1}">Continuar</button>`;
    if (wiz.paso === 4) return `<button type="button" class="btn prim" data-a="wiz-paso" data-v="5">Revisar prenda</button>`;
    return `<button type="button" class="btn prim" data-a="wiz-guardar">Guardar prenda</button>`;
  }
  if (tab === 'perfil' && subVista === 'perf-apariencia') {
    return `<button type="button" class="btn prim" data-a="apar-aplicar">Aplicar</button>`;
  }
  if (tab === 'perfil' && subVista === 'perf-sync') {
    return `<button type="button" class="btn prim" data-a="actualizar" ${cargando ? 'disabled' : ''}>${cargando ? 'Sincronizando…' : 'Sincronizar ahora'}</button>`;
  }
  return '';
}

/* Lectura de fotos para Probador y Wizard */
function cargarFotoProbador(file) {
  if (!file) return;
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const cv = $('pr-canvas'); if (!cv) return;
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
    $('pr-lienzo').hidden = false;
    cv.onclick = e => {
      const r = cv.getBoundingClientRect();
      const x = Math.max(0, Math.min(cv.width - 1, Math.round((e.clientX - r.left) * cv.width / r.width)));
      const y = Math.max(0, Math.min(cv.height - 1, Math.round((e.clientY - r.top) * cv.height / r.height)));
      const res = analizarZonaFoto(cv, x, y);
      if (!res) return;
      probarHex = res.hex;
      render();
      toast('Color leído: ' + res.hex);
    };
    toast('Toca la tela en la foto para leer el color');
  };
  img.src = url;
}

function cargarFotoWizard(file) {
  if (!file || !wiz) return;
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    const cv = $('wiz-canvas'); if (!cv) return;
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
    $('wiz-lienzo').hidden = false;
    cv.onclick = e => {
      const r = cv.getBoundingClientRect();
      const x = Math.max(0, Math.min(cv.width - 1, Math.round((e.clientX - r.left) * cv.width / r.width)));
      const y = Math.max(0, Math.min(cv.height - 1, Math.round((e.clientY - r.top) * cv.height / r.height)));
      const res = analizarZonaFoto(cv, x, y);
      if (!res) return;
      wiz.hex = res.hex;
      wiz.colorNombre = nombreColorCercano(res.hex);
      if (res.esEstampado && hexOk(res.hex2)) { wiz.estampado = 'rayas'; wiz.hex2 = res.hex2; }
      render();
      toast('Color leído: ' + res.hex);
    };
    toast('Toca la prenda en la foto');
  };
  img.src = url;
}

/* ============================================================
   ACCIONES DE INVENTARIO, WIZARD Y PERFIL
   ============================================================ */
const ACC_WARDROBE = {
  'inv-buscar-limpiar'() { invBuscar = ''; render(); },
  'inv-abrir-cat'(el) { invCatAbierta = el.dataset.v; invBannerGuardada = false; subVista = 'inv-cat'; render(); subir(); },
  'inv-abrir-filtros'() { invBannerGuardada = false; subVista = 'inv-filtros'; render(); subir(); },
  'inv-flt-quitar'(el) { invFiltros[el.dataset.k] = ''; render(); },
  'inv-flt-limpiar'() { invFiltros = { cat: '', familia: '', estado: '', estampado: '' }; render(); },
  'inv-flt-familia'(el) { invFiltros.familia = invFiltros.familia === el.dataset.v ? '' : el.dataset.v; render(); },
  'inv-flt-estado'(el) { invFiltros.estado = invFiltros.estado === el.dataset.v ? '' : el.dataset.v; render(); },
  'inv-flt-elegir-cat'() {
    const ops = [['', 'Todas las categorías']].concat((D.categorias || []).filter(c => FUENTE[c.clave]).map(c => [c.clave, c.nombre]));
    abrirHoja('Categoría', `<div class="lista">${ops.map(([v, t]) =>
      `<button type="button" class="fila" data-a="inv-flt-set-cat" data-v="${v}"><span class="tx"><span class="nm">${esc(t)}</span></span>${invFiltros.cat === v ? `<span style="color:var(--acc)">${ICO.check}</span>` : ''}</button>`).join('')}</div>`);
  },
  'inv-flt-set-cat'(el) { invFiltros.cat = el.dataset.v; cerrarHoja(); render(); },
  'inv-flt-elegir-est'() {
    const ops = [['', 'Todos'], ['liso', 'Liso']].concat(ESTAMPADOS.filter(x => x[0]));
    abrirHoja('Estampado', `<div class="lista">${ops.map(([v, t]) =>
      `<button type="button" class="fila" data-a="inv-flt-set-est" data-v="${v}"><span class="tx"><span class="nm">${esc(t)}</span></span>${invFiltros.estampado === v ? `<span style="color:var(--acc)">${ICO.check}</span>` : ''}</button>`).join('')}</div>`);
  },
  'inv-flt-set-est'(el) { invFiltros.estampado = el.dataset.v; cerrarHoja(); render(); },

  'inv-abrir-prenda'(el) { invPrendaId = el.dataset.id; invBannerGuardada = false; subVista = 'inv-prenda'; render(); subir(); },
  'inv-abrir-prenda-desde-perfil'(el) { tab = 'inventario'; invPrendaId = el.dataset.id; subVista = 'inv-prenda'; render(); subir(); },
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
      <button type="button" class="btn-link-center peligro mt2" data-a="inv-borrar-prenda" data-id="${esc(p.id)}">Eliminar prenda del clóset</button>`,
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
    if (!hexOk(hex)) { toast('Color HEX inválido'); return; }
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
      encolar({ action: 'prenda.delete', id: p.id });
      construir(); guardar(); subVista = ''; render();
      toast('Prenda eliminada');
    });
  },

  /* --- WIZARD NUEVA PRENDA --- */
  'inv-abrir-wizard'(el) {
    wiz = crearWizardInicial(el.dataset.hex || '', el.dataset.cat || '', '', '');
    invBannerGuardada = false;
    tab = 'inventario';
    subVista = 'inv-nueva';
    render();
    subir();
  },
  'wiz-cancelar'() { wiz = null; subVista = ''; render(); subir(); },
  'wiz-paso'(el) {
    if (!wiz) return;
    const next = Number(el.dataset.v);
    if (next === 4 && wiz.cat === 'accesorios') { wiz.paso = 5; }
    else { wiz.paso = next; }
    render();
    subir();
  },
  'wiz-tipo'(el) {
    if (!wiz) return;
    wiz.tipoId = el.dataset.id;
    wiz.cat = el.dataset.cat;
    wiz.tipoNombre = el.dataset.nom;
    const cortes = cortesParaTipo(wiz.tipoId, wiz.cat);
    if (!cortes.some(c => c.id === wiz.corte)) wiz.corte = cortes[0].id;
    render();
  },
  'wiz-corte'(el) { if (wiz) { wiz.corte = el.dataset.v; render(); } },
  'wiz-color'(el) { if (wiz) { wiz.hex = el.dataset.hex; wiz.colorNombre = el.dataset.nom; render(); } },
  'wiz-color2'(el) { if (wiz) { wiz.hex2 = el.dataset.hex; render(); } },
  'wiz-est'(el) { if (wiz) { wiz.estampado = el.dataset.v; render(); } },
  'wiz-foto-abrir'() { const inp = $('wiz-foto'); if (inp) inp.click(); },
  'wiz-ciclar-estado'() {
    if (!wiz) return;
    const orden = ['limpia', 'lavado', 'comprar'];
    wiz.estado = orden[(orden.indexOf(wiz.estado) + 1) % orden.length];
    render();
  },
  'wiz-guardar'() {
    if (!wiz) return;
    const tmp = prendaTempWizard();
    const nombre = (($('wiz-nombre-in') && $('wiz-nombre-in').value.trim()) || wiz.nombre || tmp.displayNombre).trim();
    const prefCat = { superior: 'sup', pantalon: 'pan', capa: 'cap', zapatos: 'zap', cinturon: 'cin', accesorios: 'acc' }[wiz.cat] || 'pr';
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
    guardarCorteLocal(id, wiz.corte);
    const { combinaciones, reglas } = generarCombosPara(prenda, val.ref);
    D.prendas.push(prenda);
    combinaciones.forEach(c => D.combinaciones.push(c));
    reglas.forEach(r => D.reglas.push(r));
    encolar({ action: 'prenda.add', prenda, combinaciones, reglas });
    construir();
    guardar();
    wiz = null;
    invBannerGuardada = true;
    subVista = '';
    render();
    subir();
  },

  /* --- PERFIL --- */
  'perf-sel-color'(el) { perfSel = el.dataset.id; render(); },
  'perf-abrir-probar'() { subVista = 'perf-probar'; render(); subir(); },
  'pr-foto-abrir'() { const inp = $('pr-foto'); if (inp) inp.click(); },
  'pr-agregar-prenda'() {
    wiz = crearWizardInicial(probarHex, 'superior', '', '');
    wiz.paso = 1;
    tab = 'inventario';
    subVista = 'inv-nueva';
    render();
    subir();
  },
  'perf-abrir-combos'(el) { combosTab = el.dataset.v === 'evitar' ? 'evitar' : 'combinar'; subVista = 'perf-combos'; render(); subir(); },
  'combos-tab'(el) { combosTab = el.dataset.v === 'evitar' ? 'evitar' : 'combinar'; render(); },
  'combos-probar'(el) {
    estiloHoy = el.dataset.v;
    guardarEstilos();
    sortear();
    az.listo = true;
    tab = 'hoy';
    subVista = '';
    render();
    subir();
    toast('Mostrando fórmula ' + (ESTILO[estiloHoy] ? ESTILO[estiloHoy].nombre.toLowerCase() : ''));
  },
  'perf-abrir-apariencia'() {
    aparDraft = { tema: temaApp, accent: hexOk(pref.color_app) && !/^#(1a1a1a|191817|007aff)$/i.test(pref.color_app) ? pref.color_app : ACENTO_DEFAULT };
    subVista = 'perf-apariencia';
    render();
    subir();
  },
  'apar-tema'(el) { aparDraft.tema = el.dataset.v; aplicarTema(aparDraft.tema); render(); },
  'apar-auto'() { aparDraft.tema = aparDraft.tema === 'auto' ? 'light' : 'auto'; aplicarTema(aparDraft.tema); render(); },
  'apar-acento'(el) {
    aparDraft.accent = el.dataset.v;
    pref.color_app = aparDraft.accent;
    aplicarColor();
    render();
  },
  'apar-aplicar'() {
    aplicarTema(aparDraft.tema);
    ponerPref('color_app', aparDraft.accent);
    subVista = '';
    render();
    subir();
    toast('Apariencia actualizada');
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
    render();
  },
  'perf-editar-analisis'() {
    abrirHoja('Análisis de color', `
      <label class="campo"><span>Estación</span><input type="text" id="pa-est" value="${esc(pref.estacion || '')}"></label>
      <label class="campo"><span>Resumen</span><textarea id="pa-res">${esc(pref.resumen || '')}</textarea></label>`,
      `<button type="button" class="btn prim" data-a="perf-guardar-analisis">Guardar</button>`);
  },
  'perf-guardar-analisis'() {
    ponerPref('estacion', $('pa-est').value.trim());
    ponerPref('resumen', $('pa-res').value.trim());
    cerrarHoja();
    render();
    toast('Análisis guardado');
  },
  'cambiar-url'() { mostrarSetup(true); }
};

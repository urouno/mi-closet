/* Mi clóset: copia sin conexión (estrategia primero la red). */
const CACHE = 'micloset-v54';
const BASICOS = [
  './', 'index.html', 'styles.css', 'engine.js', 'scanner.js', 'views-wardrobe.js', 'app.js',
  'fuentes/dm-serif.woff2', 'fuentes/dm-serif-italica.woff2',
  'manifest.json', 'icono.png', 'icono-192.png', 'icono-512.png',
  'prendas/playera.webp', 'prendas/manga_larga.webp', 'prendas/polo.webp',
  'prendas/camisa.webp', 'prendas/camisa_corta.webp', 'prendas/sueter.webp',
  'prendas/chamarra.webp', 'prendas/saco.webp', 'prendas/cardigan.webp',
  'prendas/chino.webp', 'prendas/jeans.webp', 'prendas/cargo.webp',
  'prendas/tenis.webp', 'prendas/tenis_suela.webp', 'prendas/mocasin.webp', 'prendas/botin.webp',
  'prendas/cinturon.webp', 'prendas/cinturon_hebilla.webp',
  'prendas/lentes.webp', 'prendas/lentes_cristal.webp',
  'prendas/reloj_correa.webp', 'prendas/reloj_caja.webp', 'prendas/reloj_esfera.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => /^(micloset|mi-closet)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const guardada = () => caches.open(CACHE).then(c => c.match(r).then(m => m || (r.mode === 'navigate' ? c.match('index.html') : undefined)));
  e.respondWith(new Promise(resolve => {
    let listo = false;
    const fin = res => { if (!listo) { listo = true; clearTimeout(reloj); resolve(res); } };
    const red = fetch(r).then(res => {
      if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)).catch(() => {}); fin(res); return res; }
      return guardada().then(m => { fin(m || res); return m || res; });
    }).catch(() => guardada().then(m => fin(m || Response.error())));
    const reloj = setTimeout(() => {
      guardada().then(m => { if (m) fin(m); else return red; });
    }, 4000);
  }));
});

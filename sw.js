/* Mi clóset: copia sin conexión.
   Estrategia «primero la red»: si hay señal, siempre trae la versión más nueva
   de GitHub Pages (y la guarda); si no hay señal, abre la última copia guardada.
   Así los cambios que subes se ven al abrir la app, sin quedarse con una versión vieja.
   Los datos de Google Sheets no pasan por aquí: los guarda la propia app. */
const CACHE = 'micloset-v24';
const BASICOS = ['./', 'index.html', 'manifest.json', 'icono.png', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', e => {
  /* O se guarda todo o no se instala: así nunca queda una copia a medias y sigue sirviendo la anterior */
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    /* Las otras apps de urouno.github.io comparten este espacio: solo se borran las copias viejas de Mi clóset */
    .then(ks => Promise.all(ks.filter(k => /^(micloset|mi-closet)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  /* Si la red tarda más de 4 segundos (señal mala), se usa la copia guardada */
  const guardada = () => caches.open(CACHE).then(c => c.match(r).then(m => m || (r.mode === 'navigate' ? c.match('index.html') : undefined)));
  e.respondWith(new Promise(resolve => {
    let listo = false;
    const fin = res => { if (!listo) { listo = true; clearTimeout(reloj); resolve(res); } };
    const red = fetch(r).then(res => {
      if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)).catch(() => {}); }
      fin(res);
      return res;
    }).catch(() => guardada().then(m => fin(m || Response.error())));
    const reloj = setTimeout(() => {
      guardada().then(m => { if (m) fin(m); else return red; });
    }, 4000);
  }));
});

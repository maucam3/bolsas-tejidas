// Service worker: guarda la tienda para que abra sin internet.
const CACHE = 'lc-v8';
const SHELL = ['./', 'index.html', 'styles.css', 'colores.js', 'escena.js', 'app.js', 'estudio.js', 'portada.js', 'proceso.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/mark-96.png', 'img/logo.jpg',
  'img/vino-tejido-corte.webp', 'img/vino-tejido-mapa.jpg',
  ...['vino-1', 'negra-1', 'rayas-1', 'cordon-1'].flatMap(v => [`img/${v}-corte.webp`, `img/${v}-mapa.jpg`, `img/${v}-mini.webp`])];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Red primero (para ver siempre la última versión) y, sin conexión, lo guardado.
// 'no-cache' obliga a preguntar al servidor: si nada cambió, responde rápido sin bajar todo.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});

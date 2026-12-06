// Solara Despertar 2126 · service worker
const V = 'sd2126-55fb42b2ff';
const SHELL = ["/", "/index.html", "/css/app.css?v=55fb42b2ff", "/js/app.js?v=55fb42b2ff", "/js/i18n.js", "/js/rain.js", "/js/holo.js", "/js/voice.js", "/js/kb-core.js", "/js/games.js", "/fonts/orbitron.woff2", "/fonts/exo2.woff2", "/img/solara-face.webp", "/img/icon-192.png", "/manifest.webmanifest", "/data/kb-pt.json", "/data/kb-en.json", "/data/kb-es.json", "/data/levels.json", "/data/falas.json", "/data/jogos.json", "/data/frases.json"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sd2126-') && k !== V && k !== 'sd2126-voz').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (/^\/livro\/(audio|pdf|epub)\//.test(u.pathname)) return; // audiolivro, PDF e EPUB: sempre da rede (sem precache)
  if (u.pathname.startsWith('/voz/')) {
    e.respondWith(caches.open('sd2126-voz').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(n => { caches.open(V).then(c => c.put('/', n.clone())); return n; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const cl = n.clone(); caches.open(V).then(c => c.put(e.request, cl)); } return n; })));
});

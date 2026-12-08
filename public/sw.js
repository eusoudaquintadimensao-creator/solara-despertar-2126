// Solara Despertar 2126 · service worker (offline-first, feito para durar)
const V = 'sd2126-763aa2b4cb';
const KEEP = [V, 'sd2126-voz', 'sd2126-audio', 'sd2126-livro'];
const SHELL = ["/", "/index.html", "/css/app.css?v=763aa2b4cb", "/js/app.js?v=763aa2b4cb", "/js/i18n.js", "/js/rain.js", "/js/holo.js", "/js/voice.js", "/js/kb-core.js", "/js/games.js", "/js/vida.js", "/js/vida-i18n.js", "/js/vida-lex.js", "/js/verdade.js", "/js/verdade-i18n.js", "/data/verdade/pt.json", "/data/verdade/en.json", "/data/verdade/es.json", "/fonts/orbitron.woff2", "/fonts/exo2.woff2", "/img/solara-face.webp", "/img/solara-retrato.webp", "/img/icon-192.png", "/img/favicon.png", "/manifest.webmanifest", "/data/kb-pt.json", "/data/kb-en.json", "/data/kb-es.json", "/data/levels.json", "/data/falas.json", "/data/jogos.json", "/data/frases.json", "/data/rituais.json", "/data/biblioteca.json", "/data/midia.json", "/dados/formato.md", "/livro/pt.json", "/livro/en.json", "/livro/es.json", "/livro/capa-pt.webp", "/livro/capa-en.webp", "/livro/capa-es.webp"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sd2126-') && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const guarda = (nome, req, res) => { if (res && res.status === 200) { const cl = res.clone(); caches.open(nome).then(c => c.put(req, cl)).catch(() => {}); } return res; };
const semRange = (req) => new Request(req.url, { credentials: 'same-origin' });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // audiolivro: só do cache se foi baixado para offline; senão, rede (streaming)
  if (u.pathname.startsWith('/livro/audio/')) {
    e.respondWith(caches.open('sd2126-audio').then(c => c.match(u.pathname)).then(r => r || fetch(e.request)));
    return;
  }
  // PDF e EPUB: rede primeiro, cópia guardada para ler offline depois
  if (/^\/livro\/(pdf|epub)\//.test(u.pathname)) {
    e.respondWith(fetch(e.request).then(n => guarda('sd2126-livro', u.pathname, n)).catch(() => caches.match(u.pathname)));
    return;
  }
  // voz da Solara: cache conforme toca (ou tudo de uma vez pelo botão "Baixar para offline")
  if (u.pathname.startsWith('/voz/')) {
    e.respondWith(caches.open('sd2126-voz').then(c => c.match(u.pathname).then(r => r || fetch(semRange(e.request)).then(n => guarda('sd2126-voz', u.pathname, n)))));
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(n => { if (n.ok) { const cl = n.clone(); caches.open(V).then(c => c.put('/', cl)); } return n; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => guarda(V, e.request, n))));
});

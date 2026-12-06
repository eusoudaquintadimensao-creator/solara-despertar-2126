#!/usr/bin/env python3
"""Gera public/data, index.html, sw.js, manifest e _headers a partir das fontes."""
import json, hashlib, time, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
P = R / 'public'
(P / 'data').mkdir(exist_ok=True)

kb = {l: [] for l in ('pt', 'en', 'es')}
ids = set()
for f in sorted((R / 'kb-src').glob('*.json')):
    for e in json.loads(f.read_text()):
        assert e['id'] not in ids, e['id']; ids.add(e['id'])
        for l in kb:
            t, a = e[l]
            o = {'id': e['id'], 'c': e['c'], 't': t, 'a': a, 'k': e.get('k', [])}
            if e.get('s'): o['s'] = e['s']
            kb[l].append(o)
for l, arr in kb.items():
    (P / 'data' / f'kb-{l}.json').write_text(json.dumps(arr, ensure_ascii=False, separators=(',', ':')))
for n in ('levels', 'falas', 'jogos'):
    (P / 'data' / f'{n}.json').write_text(json.dumps(json.loads((R / 'content' / f'{n}.json').read_text()), ensure_ascii=False, separators=(',', ':')))

# frases dos filmes (curtas, atribuídas) + livro
fr = json.loads((R / 'content' / 'frases.json').read_text())
for q in fr:
    assert all(k in ids for k in q['kb']), q['id']
(P / 'data' / 'frases.json').write_text(json.dumps(fr, ensure_ascii=False, separators=(',', ':')))
sys.path.insert(0, str(R / 'tools'))
from livro_parse import ler
(P / 'livro').mkdir(exist_ok=True)
for l in ('pt', 'en', 'es'):
    lv = ler(l)
    (P / 'livro' / f'{l}.json').write_text(json.dumps(lv, ensure_ascii=False, separators=(',', ':')))

h = hashlib.sha1()
for f in sorted(P.rglob('*')):
    if f.is_file() and '/voz/' not in str(f) and '/livro/audio/' not in str(f) and '/livro/pdf/' not in str(f) and '/livro/epub/' not in str(f) and f.name not in ('sw.js', 'index.html'):
        h.update(f.read_bytes())
V = h.hexdigest()[:10]
(P / 'index.html').write_text((R / 'src' / 'index.template.html').read_text().replace('__V__', V))

shell = ['/', '/index.html', f'/css/app.css?v={V}', f'/js/app.js?v={V}', '/js/i18n.js', '/js/rain.js', '/js/holo.js', '/js/voice.js', '/js/kb-core.js', '/js/games.js',
         '/fonts/orbitron.woff2', '/fonts/exo2.woff2', '/img/solara-face.webp', '/img/icon-192.png', '/manifest.webmanifest',
         '/data/kb-pt.json', '/data/kb-en.json', '/data/kb-es.json', '/data/levels.json', '/data/falas.json', '/data/jogos.json', '/data/frases.json']
(P / 'sw.js').write_text(f"""// Solara Despertar 2126 · service worker
const V = 'sd2126-{V}';
const SHELL = {json.dumps(shell)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sd2126-') && k !== V && k !== 'sd2126-voz').map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (/^\\/livro\\/(audio|pdf|epub)\\//.test(u.pathname)) return; // audiolivro, PDF e EPUB: sempre da rede (sem precache)
  if (u.pathname.startsWith('/voz/')) {{
    e.respondWith(caches.open('sd2126-voz').then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => {{ if (n.ok) c.put(e.request, n.clone()); return n; }}))));
    return;
  }}
  if (e.request.mode === 'navigate') {{
    e.respondWith(fetch(e.request).then(n => {{ caches.open(V).then(c => c.put('/', n.clone())); return n; }}).catch(() => caches.match('/')));
    return;
  }}
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {{ if (n.ok) {{ const cl = n.clone(); caches.open(V).then(c => c.put(e.request, cl)); }} return n; }})));
}});
""")

(P / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Solara Despertar 2126', 'short_name': 'Solara 2126', 'description': 'O Despertar da Matrix · Projeto Maestria Adelino evoluído',
    'start_url': '/', 'scope': '/', 'display': 'standalone', 'orientation': 'portrait', 'background_color': '#010806', 'theme_color': '#010806', 'lang': 'pt-BR',
    'icons': [{'src': '/img/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/img/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
              {'src': '/img/icon-maskable-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'maskable'}, {'src': '/img/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]
}, ensure_ascii=False, indent=1))

csp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-ancestors 'self' https://*.workers.dev https://*.grok.me; base-uri 'self'; form-action 'self'"
(P / '_headers').write_text(f"""/*
  Content-Security-Policy: {csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/voz/*
  Cache-Control: public, max-age=2592000
/img/*
  Cache-Control: public, max-age=604800
/livro/audio/*
  Cache-Control: public, max-age=604800
/livro/pdf/*
  Cache-Control: public, max-age=86400
/livro/epub/*
  Cache-Control: public, max-age=86400
/sw.js
  Cache-Control: no-cache
""")
print('build', V, {l: len(a) for l, a in kb.items()}, 'frases', len(fr))

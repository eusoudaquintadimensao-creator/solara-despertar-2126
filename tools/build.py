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

# ---- Vida: rituais (30+ dias), biblioteca por nível, manifesto de mídia para o modo offline ----
RV = json.loads((R / 'content' / 'ritual-voz.json').read_text())
TEMPO = json.loads((R / 'content' / 'ritual-tempo.json').read_text())
DIAS = json.loads((R / 'content' / 'rituais-dias.json').read_text())
for d in DIAS:
    for tp in 'mn':
        assert all(len(d[tp][l]) == 3 for l in ('pt', 'en', 'es'))
(P / 'data' / 'rituais.json').write_text(json.dumps({'ciclo': RV['ciclo'], 'ciclos': RV['ciclos'], 'voz': {'manha': RV['manha'], 'noite': RV['noite']}, 'tempo': TEMPO, 'dias': DIAS}, ensure_ascii=False, separators=(',', ':')))
SEQ = [1, 2, 3, 4, 5, 7, 10, 14]
bib = []
for f in sorted((R / 'content' / 'biblioteca').glob('*.json'), key=lambda x: int(x.stem)):
    for i, l in enumerate(json.loads(f.read_text()), 1):
        assert all(k in l[lg] for lg in ('pt', 'en', 'es') for k in ('t', 's', 'b', 'p', 'q')), l['id']
        l['ordem'] = i; l['seq'] = SEQ[l['nivel'] - 1]; bib.append(l)
(P / 'data' / 'biblioteca.json').write_text(json.dumps(bib, ensure_ascii=False, separators=(',', ':')))
# ---- Animais de Poder (30 arquétipos) e guia "O que é um Arquétipo" ----
import glob as _g
ARQ = sum([json.loads(Path(f).read_text()) for f in sorted(_g.glob(str(R / 'content' / 'arquetipos' / '*.json')))], [])
assert len(ARQ) == 30 and len({a['id'] for a in ARQ}) == 30
assert sum(1 for a in ARQ if a.get('mitico')) <= 2
for a in ARQ:
    assert (P / 'arquetipos' / 'img' / f"{a['id']}.webp").exists() and (P / 'arquetipos' / 'img' / f"{a['id']}-p.webp").exists(), a['id']
    for lg in ('pt', 'en', 'es'):
        d = a[lg]; assert all(k in d for k in ('n', 'a', 'e', 'es', 'q', 's', 'g', 'p', 'r')) and len(d['q']) >= 5 and len(d['s']) >= 5, (a['id'], lg)
(P / 'data' / 'arquetipos.json').write_text(json.dumps({'falas': json.loads((R / 'content' / 'arquetipos-falas.json').read_text()), 'animais': ARQ}, ensure_ascii=False, separators=(',', ':')))
for lg in ('pt', 'en', 'es'):
    (P / 'data' / f'arquetipos-guia-{lg}.json').write_text(json.dumps(json.loads((R / 'content' / f'arquetipos-guia-{lg}.json').read_text()), ensure_ascii=False, separators=(',', ':')))
(R / 'src' / 'arquetipos-ids.js').write_text('// gerado por tools/build.py: ids válidos do Arquivo dos Animais de Poder (a ordem nunca muda; novos animais só no fim)\nexport const ANIMAIS = ' + json.dumps([a['id'] for a in ARQ]) + ';\n')

midia = {'voz': {}, 'livro': {}}
for lg in ('pt', 'en', 'es'):
    fs = sorted((P / 'voz' / lg).glob('*.mp3')); midia['voz'][lg] = {'f': [x.name for x in fs], 'b': sum(x.stat().st_size for x in fs)}
    fs = sorted((P / 'livro' / 'audio' / lg).glob('*.mp3')); midia['livro'][lg] = {'f': [x.name for x in fs], 'b': sum(x.stat().st_size for x in fs)}
(P / 'data' / 'midia.json').write_text(json.dumps(midia, separators=(',', ':')))

h = hashlib.sha1()
for f in sorted(P.rglob('*')):
    if f.is_file() and '/voz/' not in str(f) and '/livro/audio/' not in str(f) and '/livro/pdf/' not in str(f) and '/livro/epub/' not in str(f) and '/arquetipos/pdf/' not in str(f) and f.name not in ('sw.js', 'index.html'):
        h.update(f.read_bytes())
V = h.hexdigest()[:10]
(P / 'index.html').write_text((R / 'src' / 'index.template.html').read_text().replace('__V__', V))

shell = ['/', '/index.html', f'/css/app.css?v={V}', f'/js/app.js?v={V}', '/js/i18n.js', '/js/rain.js', '/js/holo.js', '/js/voice.js', '/js/kb-core.js', '/js/games.js',
         '/js/vida.js', '/js/vida-i18n.js', '/js/vida-lex.js', '/js/verdade.js', '/js/verdade-i18n.js',
         '/data/verdade/pt.json', '/data/verdade/en.json', '/data/verdade/es.json',
         '/js/arquetipos.js', '/js/arquetipos-i18n.js', '/js/arquetipos-arte.js', '/data/arquetipos.json', '/data/arquetipos-guia-pt.json', '/data/arquetipos-guia-en.json', '/data/arquetipos-guia-es.json', '/dados/arquetipos-registro.md',
         '/fonts/orbitron.woff2', '/fonts/exo2.woff2', '/img/solara-face.webp', '/img/solara-retrato.webp', '/img/icon-192.png', '/img/favicon.png', '/manifest.webmanifest',
         '/data/kb-pt.json', '/data/kb-en.json', '/data/kb-es.json', '/data/levels.json', '/data/falas.json', '/data/jogos.json', '/data/frases.json',
         '/data/rituais.json', '/data/biblioteca.json', '/data/midia.json', '/dados/formato.md',
         '/livro/pt.json', '/livro/en.json', '/livro/es.json', '/livro/capa-pt.webp', '/livro/capa-en.webp', '/livro/capa-es.webp',
         ] + [f"/arquetipos/img/{a['id']}-p.webp" for a in ARQ]
(P / 'sw.js').write_text(f"""// Solara Despertar 2126 · service worker (offline-first, feito para durar)
const V = 'sd2126-{V}';
const KEEP = [V, 'sd2126-voz', 'sd2126-audio', 'sd2126-livro'];
const SHELL = {json.dumps(shell)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sd2126-') && !KEEP.includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
const guarda = (nome, req, res) => {{ if (res && res.status === 200) {{ const cl = res.clone(); caches.open(nome).then(c => c.put(req, cl)).catch(() => {{}}); }} return res; }};
const semRange = (req) => new Request(req.url, {{ credentials: 'same-origin' }});
self.addEventListener('fetch', e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // audiolivro: só do cache se foi baixado para offline; senão, rede (streaming)
  if (u.pathname.startsWith('/livro/audio/')) {{
    e.respondWith(caches.open('sd2126-audio').then(c => c.match(u.pathname)).then(r => r || fetch(e.request)));
    return;
  }}
  // PDF e EPUB: rede primeiro, cópia guardada para ler offline depois
  if (/^\\/(livro\\/(pdf|epub)|arquetipos\\/pdf)\\//.test(u.pathname)) {{
    e.respondWith(fetch(e.request).then(n => guarda('sd2126-livro', u.pathname, n)).catch(() => caches.match(u.pathname)));
    return;
  }}
  // voz da Solara: cache conforme toca (ou tudo de uma vez pelo botão "Baixar para offline")
  if (u.pathname.startsWith('/voz/')) {{
    e.respondWith(caches.open('sd2126-voz').then(c => c.match(u.pathname).then(r => r || fetch(semRange(e.request)).then(n => guarda('sd2126-voz', u.pathname, n)))));
    return;
  }}
  if (e.request.mode === 'navigate') {{
    e.respondWith(fetch(e.request).then(n => {{ if (n.ok) {{ const cl = n.clone(); caches.open(V).then(c => c.put('/', cl)); }} return n; }}).catch(() => caches.match('/')));
    return;
  }}
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => guarda(V, e.request, n))));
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
  Permissions-Policy: camera=(), microphone=(self), geolocation=()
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
/arquetipos/img/*
  Cache-Control: public, max-age=604800
/arquetipos/pdf/*
  Cache-Control: public, max-age=86400
/sw.js
  Cache-Control: no-cache
""")
print('build', V, {l: len(a) for l, a in kb.items()}, 'frases', len(fr), 'rituais', len(DIAS), 'licoes', len(bib), 'animais', len(ARQ))

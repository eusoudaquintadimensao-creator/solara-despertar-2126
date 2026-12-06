#!/usr/bin/env python3
"""Gera EPUB 3 do livro: python tools/livro/epub.py <dir-capas-jpg> <dir-saida>"""
import sys, os, re, zipfile, uuid, html, datetime
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from livro_parse import ler
capas, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
NOMES = {'pt': 'a-matrix-da-vida-real-pt', 'en': 'the-matrix-of-real-life-en', 'es': 'la-matrix-de-la-vida-real-es'}
TX = {'pt': ('Sumário', 'Capítulo', 'Prática', 'pt-BR'), 'en': ('Contents', 'Chapter', 'Practice', 'en'), 'es': ('Índice', 'Capítulo', 'Práctica', 'es')}
CSS = """body{font-family:serif;line-height:1.6;margin:0 5%}h1{font-family:sans-serif;text-transform:uppercase;color:#0a6f7a;font-size:1.4em;margin:1.5em 0 .2em}
.n{font-family:sans-serif;letter-spacing:.3em;font-size:.75em;color:#0a8f9c;text-transform:uppercase;margin-top:2em}
h2{font-family:sans-serif;font-size:1.05em;color:#0a6f7a;margin:1.4em 0 .5em}p{margin:0 0 .6em;text-indent:1.2em;text-align:justify}p.f{text-indent:0}
.pr{border:1px solid #13b5a3;border-left:4px solid #00c97a;background:#effbf7;padding:.6em .9em;margin:1.2em 0;border-radius:6px}.pr p{text-indent:0;margin:0}
.pr b{display:block;font-family:sans-serif;font-size:.75em;letter-spacing:.25em;color:#00936a;text-transform:uppercase}
.tit{text-align:center;margin-top:30%}.tit h1{font-size:1.8em}.tit .s{color:#b37a12;font-family:sans-serif;letter-spacing:.1em;text-transform:uppercase}
.cover{margin:0;padding:0;text-align:center}.cover img{max-width:100%;max-height:100%}"""
E = lambda s: html.escape(s, quote=True)
def xhtml(lang, title, body):
    return f'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="{lang}" xml:lang="{lang}"><head><meta charset="utf-8"/><title>{E(title)}</title><link rel="stylesheet" href="style.css"/></head><body>{body}</body></html>'
for l in ('pt', 'en', 'es'):
    lv = ler(l); m = lv['meta']; sum_, capw, prw, lg = TX[l]
    uid = 'urn:uuid:' + str(uuid.uuid5(uuid.NAMESPACE_URL, 'solara-livro-' + l))
    dest = os.path.join(out, NOMES[l] + '.epub')
    z = zipfile.ZipFile(dest, 'w')
    z.writestr(zipfile.ZipInfo('mimetype'), 'application/epub+zip', compress_type=zipfile.ZIP_STORED)
    zc = lambda n, d: z.writestr(n, d, compress_type=zipfile.ZIP_DEFLATED)
    zc('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
    zc('OEBPS/style.css', CSS)
    zc('OEBPS/capa.jpg', open(os.path.join(capas, f'capa-epub-{l}.jpg'), 'rb').read())
    zc('OEBPS/capa.xhtml', xhtml(lg, m['titulo'], f'<div class="cover"><img src="capa.jpg" alt="{E(m["titulo"])}"/></div>'))
    zc('OEBPS/titulo.xhtml', xhtml(lg, m['titulo'], f'<div class="tit"><h1>{E(m["titulo"])}</h1><p class="s">{E(m["subtitulo"])}</p><p>{E(m["linha"])}</p><p>{E(m["autor"])}</p></div>'))
    itens, spine, nav = [], [], []
    for c in lv['caps']:
        body = [f'<p class="n">{capw} {c["n"]}</p><h1>{E(c["t"])}</h1>']; first = True
        for tp, tx in c['blocos']:
            if tp == 'h': body.append(f'<h2>{E(tx)}</h2>')
            elif tp == 'pr':
                mm = re.match(r'^([^:]{3,22}):\s*', tx)
                body.append(f'<div class="pr"><b>{E(mm.group(1) if mm else prw)}</b><p>{E(tx[mm.end():] if mm else tx)}</p></div>')
            else: body.append(f'<p{" class=\"f\"" if first else ""}>{E(tx)}</p>'); first = False
        fn = f'cap{c["n"]:02d}.xhtml'
        zc('OEBPS/' + fn, xhtml(lg, c['t'], ''.join(body)))
        itens.append(f'<item id="c{c["n"]}" href="{fn}" media-type="application/xhtml+xml"/>'); spine.append(f'<itemref idref="c{c["n"]}"/>')
        nav.append(f'<li><a href="{fn}">{c["n"]}. {E(c["t"])}</a></li>')
    zc('OEBPS/nav.xhtml', xhtml(lg, sum_, f'<nav epub:type="toc" id="toc"><h1>{sum_}</h1><ol>{"".join(nav)}</ol></nav>'))
    now = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    zc('OEBPS/content.opf', f'''<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="{lg}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">{uid}</dc:identifier><dc:title>{E(m["titulo"])}: {E(m["subtitulo"])}</dc:title>
<dc:creator>{E(m["autor"])}</dc:creator><dc:language>{lg}</dc:language><dc:publisher>Projeto Maestria Adelino</dc:publisher><meta property="dcterms:modified">{now}</meta><meta name="cover" content="capa-img"/></metadata>
<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>
<item id="capa-img" href="capa.jpg" media-type="image/jpeg" properties="cover-image"/><item id="capa" href="capa.xhtml" media-type="application/xhtml+xml"/><item id="titulo" href="titulo.xhtml" media-type="application/xhtml+xml"/>{"".join(itens)}</manifest>
<spine><itemref idref="capa"/><itemref idref="titulo"/><itemref idref="nav"/>{"".join(spine)}</spine></package>''')
    z.close(); print('epub', l, dest, os.path.getsize(dest))

"""Lê content/livro/<lang>.md -> {'meta':{...}, 'caps':[{'n','t','blocos':[(tipo,texto)]}]}"""
import re, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ler(lang):
    s = open(os.path.join(R, 'content', 'livro', f'{lang}.md'), encoding='utf-8').read()
    meta = {}
    m = re.match(r'---\n(.*?)\n---\n', s, re.S)
    if m:
        for l in m.group(1).splitlines():
            k, v = l.split(':', 1); meta[k.strip()] = v.strip()
        s = s[m.end():]
    caps = []
    for bloco in re.split(r'\n\s*\n', s):
        b = bloco.strip()
        if not b: continue
        if b.startswith('# '): caps.append({'n': len(caps) + 1, 't': b[2:].strip(), 'blocos': []})
        elif b.startswith('## '): caps[-1]['blocos'].append(('h', b[3:].strip()))
        elif b.startswith('> '): caps[-1]['blocos'].append(('pr', b[2:].strip()))
        else: caps[-1]['blocos'].append(('p', b))
    return {'meta': meta, 'caps': caps}

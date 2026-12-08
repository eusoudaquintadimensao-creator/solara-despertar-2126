#!/usr/bin/env python3
"""Voz da Solara para os Animais de Poder e o guia "O que é um Arquétipo" (Kokoro-82M).
Gera public/voz/<lang>/arq-intro.mp3, arq-guia.mp3 e arq-<animal>.mp3 (revelação). Só gera o que falta (--tudo regera).
Uso: /workspace/kokoro-venv/bin/python tools/arquetipos_voz.py [--tudo] [NUM_PROCESSOS]"""
import json, os, sys, glob, multiprocessing as mp
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'tools'))
import rituais_voz as RV

def job(j):
    lg, nome, texto = j
    if RV.K is None: RV.init()
    fn = os.path.join(RV.OUT, lg, nome + '.mp3')
    RV.mp3(RV.fala(texto, lg), fn, '32k')
    return fn, os.path.getsize(fn)

def textos():
    F = json.load(open(os.path.join(R, 'content', 'arquetipos-falas.json')))
    A = sum([json.load(open(f)) for f in sorted(glob.glob(os.path.join(R, 'content', 'arquetipos', '*.json')))], [])
    J = []
    for lg in ('pt', 'en', 'es'):
        G = json.load(open(os.path.join(R, 'content', f'arquetipos-guia-{lg}.json')))
        J.append((lg, 'arq-intro', F[lg]['intro']))
        J.append((lg, 'arq-guia', G['intro']))
        for a in A:
            d = a[lg]
            J.append((lg, 'arq-' + a['id'], F[lg]['revela'].format(a=d['a'], n=d['n'], e=d['e'], g=d['g'])))
    return J

if __name__ == '__main__':
    tudo = '--tudo' in sys.argv
    n = int(([a for a in sys.argv[1:] if a.isdigit()] or ['3'])[0])
    J = textos()
    if not tudo: J = [j for j in J if not os.path.exists(os.path.join(RV.OUT, j[0], j[1] + '.mp3'))]
    with mp.Pool(n, initializer=RV.init) as p:
        for k, r in enumerate(p.imap_unordered(job, J), 1): print(k, len(J), *r, flush=True)
    print('FIM', flush=True)

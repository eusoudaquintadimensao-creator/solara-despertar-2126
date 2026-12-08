#!/usr/bin/env python3
"""Voz da Solara para a aba "Em Busca da Verdade Universal" (Kokoro-82M).
Lê public/data/verdade/{pt,en,es}.json e gera public/voz/<lang>/:
  vd-portal.mp3            (receptor sintonizado, ao passar pelo Portal de Acesso)
  <estudo.voz.intro>.mp3   (abertura da transmissão)
  <estudo.voz.interp>.mp3  (interpretação / transmissão filosófica)
Só gera o que falta (use --tudo para regerar).
Uso: /workspace/kokoro-venv/bin/python tools/verdade_voz.py [--tudo] [NUM_PROCESSOS]"""
import json, os, re, sys, multiprocessing as mp
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'tools'))
import rituais_voz as RV

def limpa(t): return re.sub(r'<[^>]+>', '', t).replace('\u201c', '').replace('\u201d', '')

def job(j):
    lg, nome, texto = j
    if RV.K is None: RV.init()
    fn = os.path.join(RV.OUT, lg, nome + '.mp3')
    RV.mp3(RV.fala(limpa(texto), lg), fn, '32k')
    return fn, os.path.getsize(fn)

if __name__ == '__main__':
    tudo = '--tudo' in sys.argv
    n = int(([a for a in sys.argv[1:] if a.isdigit()] or ['3'])[0])
    J = []
    for lg in ('pt', 'en', 'es'):
        d = json.load(open(os.path.join(R, 'public', 'data', 'verdade', f'{lg}.json')))
        J.append((lg, 'vd-portal', d['portal']['voz']))
        for e in d['estudos']:
            J.append((lg, e['voz']['intro'], e['intro']))
            J.append((lg, e['voz']['interp'], e['interp']['t'] + '. ' + ' '.join(e['interp']['p'])))
    if not tudo: J = [j for j in J if not os.path.exists(os.path.join(RV.OUT, j[0], j[1] + '.mp3'))]
    with mp.Pool(n, initializer=RV.init) as p:
        for k, r in enumerate(p.imap_unordered(job, J), 1): print(k, len(J), *r, flush=True)
    print('FIM', flush=True)

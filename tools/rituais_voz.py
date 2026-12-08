#!/usr/bin/env python3
"""Voz da Solara para os Rituais de 3 minutos (Kokoro-82M).
Gera public/voz/<lang>/rit-{m,n}-{abre,fecha}.mp3 (abertura com respiração guiada sincronizada) e rd-XX-{m,n}.mp3 (texto de cada dia).
Escreve a linha do tempo da respiração em content/ritual-tempo.json (lida por tools/build.py).
Uso: /workspace/kokoro-venv/bin/python tools/rituais_voz.py [NUM_PROCESSOS]"""
import json, os, re, sys, subprocess, tempfile, multiprocessing as mp
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'tools'))
M = '/workspace/vozes-gratuitas/kokoro-models/'
VOZ = {'pt': ('pf_dora', 'pt-br'), 'en': ('af_heart', 'en-us'), 'es': ('ef_dora', 'es')}
OUT = os.path.join(R, 'public', 'voz')
SR = 24000
K = None

def init():
    global K
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    so = ort.SessionOptions(); so.intra_op_num_threads = 2; so.inter_op_num_threads = 1
    s = ort.InferenceSession(M + 'kokoro-v1.0.int8.onnx', so, providers=['CPUExecutionProvider'])
    K = Kokoro.from_session(s, M + 'voices-v1.0.bin')

def fala(texto, lg, speed=0.95):
    import numpy as np
    v, l = VOZ[lg]; partes = []
    for frase in [x for x in re.split(r'(?<=[.!?:;])\s+', texto) if x.strip()]:
        a, _ = K.create(frase, voice=v, speed=speed, lang=l)
        partes += [np.asarray(a, dtype=np.float32), np.zeros(int(SR * 0.3), dtype=np.float32)]
    return np.concatenate(partes)

def mp3(a, fn, br='24k'):
    import soundfile as sf
    with tempfile.NamedTemporaryFile(suffix='.wav', dir='/var/tmp') as w:
        sf.write(w.name, a, SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '22050', '-b:a', br, fn], check=True)

def abre(lg, tipo, V):
    import numpy as np
    D = V[tipo][lg]; ci = V['ciclo']; cyc = sum(ci); n = V['ciclos']
    intro = fala(D['intro'], lg); cues = [fala(c, lg, 0.9) for c in D['cues']]; meio = fala(D['meio'], lg); fim = fala(D['fim'], lg)
    t0 = len(intro) / SR + 1.0
    total = t0 + n * cyc + 0.6 + len(fim) / SR + 0.5
    buf = np.zeros(int(total * SR) + SR, dtype=np.float32)
    def put(a, t):
        i = int(t * SR); buf[i:i + len(a)] += a[:len(buf) - i]
    put(intro, 0)
    for c in range(n):
        base = t0 + c * cyc
        if c == 2: put(meio, base + 0.3); continue
        if c == 3: continue
        put(cues[0], base); put(cues[1], base + ci[0]); put(cues[2], base + ci[0] + ci[1])
    put(fim, t0 + n * cyc + 0.6)
    fn = os.path.join(OUT, lg, f'rit-{tipo[0]}-abre.mp3'); mp3(buf[:int(total * SR)], fn, '32k')
    return {'resp': round(t0, 2), 'fimResp': round(t0 + n * cyc, 2), 'dur': round(total, 2)}

def job(j):
    V = json.load(open(os.path.join(R, 'content', 'ritual-voz.json')))
    kind, lg, tipo, extra = j
    if kind == 'abre': return (j, abre(lg, tipo, V))
    if kind == 'fecha':
        fn = os.path.join(OUT, lg, f'rit-{tipo[0]}-fecha.mp3'); mp3(fala(V[tipo][lg]['fecha'], lg), fn); return (j, None)
    i, txt = extra
    fn = os.path.join(OUT, lg, f'rd-{i:02d}-{tipo}.mp3')
    if os.path.exists(fn) and os.path.getsize(fn) > 1000: return (j, 'skip')
    mp3(fala(txt, lg), fn); return (j, None)

if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    dias = json.load(open(os.path.join(R, 'content', 'rituais-dias.json')))
    J = []
    for lg in VOZ:
        for tipo in ('manha', 'noite'): J += [('abre', lg, tipo, None), ('fecha', lg, tipo, None)]
    LAB = {'pt': ('Intenção.', 'Prática.', 'Pergunta.', 'Reflexão.'), 'en': ('Intention.', 'Practice.', 'Question.', 'Reflection.'), 'es': ('Intención.', 'Práctica.', 'Pregunta.', 'Reflexión.')}
    for i, d in enumerate(dias, 1):
        for tipo in 'mn':
            for lg in VOZ:
                a, b, c = d[tipo][lg]; L = LAB[lg]
                J.append(('dia', lg, tipo, (i, f'{L[0] if tipo == "m" else L[3]} {a} {L[1]} {b} {L[2]} {c}')))
    tempo = {}
    with mp.Pool(n, initializer=init) as p:
        for k, (j, r) in enumerate(p.imap_unordered(job, J), 1):
            if j[0] == 'abre': tempo.setdefault(j[2], {})[j[1]] = r
            print(k, len(J), j[0], j[1], j[2], j[3][0] if j[3] else '', r, flush=True)
    if tempo:
        json.dump(tempo, open(os.path.join(R, 'content', 'ritual-tempo.json'), 'w'), indent=1)
    print('FIM', flush=True)

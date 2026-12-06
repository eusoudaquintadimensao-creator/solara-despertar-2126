#!/usr/bin/env python3
"""Gera a voz da Solara (Kokoro-82M, Apache-2.0) para intro, níveis, falas de UI e respostas do banco.
pf_dora (pt-BR), af_heart (en-US), ef_dora (es). Saída: public/voz/<lang>/<id>.mp3 (mono 22,05 kHz 24 kbps)
Uso: /workspace/kokoro-venv/bin/python tools/vozes.py [NUM_PROCESSOS]
"""
import json, os, re, sys, glob, subprocess, tempfile, multiprocessing as mp
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = '/workspace/vozes-gratuitas/kokoro-models/'
VOZ = {'pt': ('pf_dora', 'pt-br'), 'en': ('af_heart', 'en-us'), 'es': ('ef_dora', 'es')}
OUT = os.path.join(R, 'public', 'voz')

SUBS = {
 'pt': [('e^(iπ) + 1 = 0', 'e elevado a i pi, mais um, igual a zero'), ('1,01³⁶⁵', 'um vírgula zero um elevado a trezentos e sessenta e cinco'), ('0,99³⁶⁵', 'zero vírgula noventa e nove elevado a trezentos e sessenta e cinco'), ('φ', 'fi'), ('≈', 'aproximadamente'), ('5D', 'cinco D'), ('(e, i, π, 1 e 0)', ''), ('e^(iπ)', 'e elevado a i pi'), ('→', ''), ('2126', 'dois mil cento e vinte e seis'), ('Wachowski', 'Uachóuski'), ('Smith', 'Smiti')],
 'en': [('e^(iπ) + 1 = 0', 'e to the i pi, plus one, equals zero'), ('1.01³⁶⁵', 'one point zero one to the power of three sixty-five'), ('0.99³⁶⁵', 'zero point nine nine to the power of three sixty-five'), ('φ', 'phi'), ('≈', 'about'), ('5D', 'five D'), ('(e, i, π, 1 and 0)', ''), ('→', ''), ('2126', 'twenty one twenty-six')],
 'es': [('e^(iπ) + 1 = 0', 'e elevado a i pi, más uno, igual a cero'), ('1,01³⁶⁵', 'uno coma cero uno elevado a trescientos sesenta y cinco'), ('0,99³⁶⁵', 'cero coma noventa y nueve elevado a trescientos sesenta y cinco'), ('φ', 'fi'), ('≈', 'aproximadamente'), ('5D', 'cinco D'), ('(e, i, π, 1 y 0)', ''), ('→', ''), ('2126', 'dos mil ciento veintiséis'), ('Smith', 'Smiz')],
}
def falar(t, lg):
    for a, b in SUBS[lg]: t = t.replace(a, b)
    t = t.replace('"', '').replace('“', '').replace('”', '').replace('(', ', ').replace(')', ', ')
    t = re.sub(r'\s+,', ',', t); t = re.sub(r',\s*,', ',', t)
    return re.sub(r'\s+', ' ', t).strip()

def trabalhos():
    J = []
    falas = json.load(open(os.path.join(R, 'content', 'falas.json')))
    for k, v in falas.items():
        for lg in VOZ: J.append((lg, 'ui-' + k, v[lg]))
    for n in json.load(open(os.path.join(R, 'content', 'levels.json'))):
        for lg in VOZ:
            L = n[lg]; J.append((lg, f'nivel-{n["id"]}', f'{L["t"]}. {L["b"]} {L["r"]}'))
    fr = os.path.join(R, 'content', 'frases.json')
    if os.path.exists(fr):
        for q in json.load(open(fr)):
            for lg in VOZ: J.append((lg, q['id'], q[lg]['q'] + ' ' + q[lg]['c']))
    for f in sorted(glob.glob(os.path.join(R, 'kb-src', '*.json'))):
        for e in json.load(open(f)):
            for lg in VOZ: J.append((lg, e['id'], e[lg][1]))
    return J

K = None
def init():
    global K
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    so = ort.SessionOptions(); so.intra_op_num_threads = 2; so.inter_op_num_threads = 1
    s = ort.InferenceSession(M + 'kokoro-v1.0.int8.onnx', so, providers=['CPUExecutionProvider'])
    K = Kokoro.from_session(s, M + 'voices-v1.0.bin')

def um(job):
    import numpy as np, soundfile as sf
    lg, ident, texto = job
    fn = os.path.join(OUT, lg, ident + '.mp3')
    if os.path.exists(fn) and os.path.getsize(fn) > 1000: return (ident, lg, 'skip', 0)
    v, l = VOZ[lg]; t = falar(texto, lg)
    partes = []; sr = 24000
    for frase in [x for x in re.split(r'(?<=[.!?:;])\s+', t) if x.strip()]:
        a, sr = K.create(frase, voice=v, speed=1.0, lang=l)
        a = np.asarray(a, dtype=np.float32)
        partes += [a, np.zeros(int(sr * 0.22), dtype=np.float32)]
    a = np.concatenate(partes)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        sf.write(w.name, a, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '22050', '-b:a', '24k', fn], check=True)
    return (ident, lg, 'ok', round(len(a) / sr, 1))

if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    for lg in VOZ: os.makedirs(os.path.join(OUT, lg), exist_ok=True)
    J = trabalhos(); print('trabalhos', len(J), flush=True)
    with mp.Pool(n, initializer=init) as p:
        for i, r in enumerate(p.imap_unordered(um, J), 1):
            print(i, *r, flush=True)
    print('FIM', flush=True)

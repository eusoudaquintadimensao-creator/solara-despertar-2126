#!/usr/bin/env python3
"""Audiolivro: narra cada capítulo com Kokoro (pf_dora / af_heart / ef_dora).
Saída: public/livro/audio/<lang>/cap-NN.mp3 (mono 24 kHz, 48 kbps). WAV temporário em /var/tmp.
Uso: /workspace/kokoro-venv/bin/python tools/audiolivro.py [PROCESSOS] [ULTIMO_CAP]"""
import os, re, sys, json, subprocess, multiprocessing as mp
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from livro_parse import ler, R
M = '/workspace/vozes-gratuitas/kokoro-models/'
VOZ = {'pt': ('pf_dora', 'pt-br'), 'en': ('af_heart', 'en-us'), 'es': ('ef_dora', 'es')}
CAP = {'pt': 'Capítulo', 'en': 'Chapter', 'es': 'Capítulo'}
TMP = '/var/tmp/solara-audiolivro'; os.makedirs(TMP, exist_ok=True)
SUBS = {'pt': [('2126', 'dois mil cento e vinte e seis'), ('Smith', 'Smiti'), ('Wachowski', 'Uachóuski')], 'en': [('2126', 'twenty one twenty-six')], 'es': [('2126', 'dos mil ciento veintiséis'), ('Smith', 'Smiz')]}
def limpa(t, lg):
    for a, b in SUBS[lg]: t = t.replace(a, b)
    t = re.sub(r'[*_"“”«»]', '', t).replace('—', ', ').replace('(', ', ').replace(')', ', ')
    return re.sub(r'\s+', ' ', t).strip()
K = None
def init():
    global K
    import onnxruntime as ort
    from kokoro_onnx import Kokoro
    so = ort.SessionOptions(); so.intra_op_num_threads = 2; so.inter_op_num_threads = 1
    K = Kokoro.from_session(ort.InferenceSession(M + 'kokoro-v1.0.int8.onnx', so, providers=['CPUExecutionProvider']), M + 'voices-v1.0.bin')
def um(job):
    import numpy as np, soundfile as sf
    lg, cap = job
    out = os.path.join(R, 'public', 'livro', 'audio', lg, f'cap-{cap["n"]:02d}.mp3')
    if os.path.exists(out) and os.path.getsize(out) > 10000: return (lg, cap['n'], 'skip', 0)
    v, l = VOZ[lg]; sr = 24000; partes = []
    def diz(texto, pausa):
        nonlocal sr
        for f in [x for x in re.split(r'(?<=[.!?:;])\s+', limpa(texto, lg)) if x.strip()]:
            a, sr = K.create(f, voice=v, speed=0.97, lang=l)
            partes.extend([np.asarray(a, dtype=np.float32), np.zeros(int(sr * 0.28), np.float32)])
        partes.append(np.zeros(int(sr * pausa), np.float32))
    diz(f'{CAP[lg]} {cap["n"]}. {cap["t"]}.', 1.0)
    for tipo, tx in cap['blocos']: diz(tx if tx.endswith(('.', '?', '!', ':')) else tx + '.', 0.8 if tipo == 'h' else 0.5)
    a = np.concatenate(partes); wav = os.path.join(TMP, f'{lg}-{cap["n"]:02d}.wav')
    sf.write(wav, a, sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.5', '-ac', '1', '-ar', '24000', '-b:a', '48k',
                    '-metadata', f'title={CAP[lg]} {cap["n"]}: {cap["t"]}', '-metadata', 'artist=Solara', '-metadata', f'album={ler(lg)["meta"]["titulo"]}', out], check=True)
    os.remove(wav)
    return (lg, cap['n'], 'ok', round(len(a) / sr / 60, 1))
if __name__ == '__main__':
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    ult = int(sys.argv[2]) if len(sys.argv) > 2 else 99
    J = []
    for lg in VOZ:
        os.makedirs(os.path.join(R, 'public', 'livro', 'audio', lg), exist_ok=True)
        J += [(lg, c) for c in ler(lg)['caps'] if c['n'] <= ult]
    print('caps', len(J), flush=True)
    with mp.Pool(n, initializer=init) as p:
        for r in p.imap_unordered(um, J): print(*r, flush=True)
    print('FIM', flush=True)

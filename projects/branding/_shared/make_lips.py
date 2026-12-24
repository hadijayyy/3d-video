"""Voice loudness → mouth opening at 24 fps.   python make_lips.py ../_voice/wav lines.json out/lips.js"""
import sys, json, os, numpy as np, soundfile as sf
out = {}
for l in json.load(open(sys.argv[2])):
    p = os.path.join(sys.argv[1], l['id'] + '.wav')
    if not os.path.exists(p): continue
    y, sr = sf.read(p); y = y if y.ndim == 1 else y.mean(1); h = sr / 24; e = np.array([np.sqrt(np.mean(y[int(i * h):int((i + 1) * h)] ** 2) + 1e-12) for i in range(int(np.ceil(len(y) / h)))])
    e = np.clip(e / np.percentile(e, 92), 0, 1.15) ** .8; e = np.where(e < .16, 0, e); s = np.convolve(np.pad(e, 1, 'edge'), [.15, .7, .15], 'valid'); out[l['id']] = [round(float(v), 2) for v in s] + [0]
open(sys.argv[3], 'w').write('// mouth opening per 1/24 s, from the voice loudness (make_lips.py)\nexport const LIPS = ' + json.dumps(out) + ';\n'); print(len(out), 'lines')

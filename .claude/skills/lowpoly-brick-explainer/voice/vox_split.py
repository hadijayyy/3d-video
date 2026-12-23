"""Cut one recorded passage into subtitle lines at its pauses (one passage sounds more natural and steadier than many short lines).
usage: python vox_split.py passage.wav lines.json out_dir --ids d1a,d1b,d2a      (ids in spoken order; text/asr come from lines.json)
Matches the lines to Whisper's word times, then moves each cut to the quietest spot in the gap. Writes <id>.wav and updates dur.json."""
import argparse, difflib, json, os, re
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel
ap = argparse.ArgumentParser(); ap.add_argument('wav'); ap.add_argument('lines'); ap.add_argument('out'); ap.add_argument('--ids', required=True); A = ap.parse_args()
L = {l['id']: l for l in json.load(open(A.lines))}; ids = A.ids.split(','); os.makedirs(A.out, exist_ok=True)
y, sr = sf.read(A.wav); y = y if y.ndim == 1 else y.mean(1); y16 = librosa.resample(y, orig_sr=sr, target_sr=16000)
W = [w for s in WhisperModel('small', device='cpu', compute_type='int8').transcribe(y16.astype(np.float32), language='id', word_timestamps=True, condition_on_previous_text=False)[0] for w in s.words]
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower()); want = [norm(L[i].get('asr', L[i]['text'])) for i in ids]; heard = [norm(w.word) for w in W]
# dynamic programme: give each line a run of words so that the summed text similarity is highest
n, k = len(heard), len(ids); best = {(0, 0): (0, None)}
for j in range(1, k + 1):
    for b in range(j, n + 1):
        c = [(best[(a, j - 1)][0] + difflib.SequenceMatcher(None, want[j - 1], ''.join(heard[a:b])).ratio() * len(want[j - 1]), a) for a in range(j - 1, b) if (a, j - 1) in best]
        if c: best[(b, j)] = max(c)
cuts, b = [], n
for j in range(k, 0, -1): a = best[(b, j)][1]; cuts.append((a, b)); b = a
cuts.reverse(); h = int(.01 * sr); e = np.array([np.sqrt(np.mean(y[i:i + h] ** 2)) for i in range(0, len(y) - h, h)])
def quiet(t0, t1): i0, i1 = int(max(0, t0 - .12) * 100), int((t1 + .12) * 100) + 1; s = np.convolve(e, np.ones(5) / 5, 'same')[i0:i1]; return (i0 + int(np.argmin(s))) / 100
edge = [0.0] + [quiet(W[cuts[j][1] - 1].end, W[cuts[j + 1][0]].start) for j in range(k - 1)] + [len(y) / sr]
P = os.path.join(A.out, 'dur.json'); D = json.load(open(P)) if os.path.exists(P) else {}
for j, i in enumerate(ids):
    x = y[int(edge[j] * sr):int(edge[j + 1] * sr)].copy(); r = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); w = np.where(r > r.max() * 10 ** (-38 / 20))[0]
    x = x[max(0, w[0] - int(.03 * sr)):min(len(x), w[-1] + int(.09 * sr))]; m = int(.006 * sr); x[:m] *= np.linspace(0, 1, m); x[-3 * m:] *= np.linspace(1, 0, 3 * m)
    sf.write(f'{A.out}/{i}.wav', x * .1 / np.sqrt(np.mean(x[np.abs(x) > .01] ** 2) + 1e-12), sr); D[i] = round(len(x) / sr, 3); print(i, f'{edge[j]:.2f}–{edge[j + 1]:.2f}', D[i], 's |', ' '.join(q.word.strip() for q in W[cuts[j][0]:cuts[j][1]]))
json.dump(D, open(P, 'w'), indent=1)

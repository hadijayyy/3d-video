"""Indonesian voice-over with VoxCPM2 in the house voice ("suara 1"): several takes per line, best one picked with Whisper.
usage: $VOX/venv/bin/python vox_tts.py lines.json out_dir [--only id,id] [--takes 3] [--voice other.wav] [--steps 14]
lines.json: [{"id", "text" (subtitle), "say"? (spelling to pronounce; a list gives variants), "style"? (English, e.g. "casual, amused"),
"takes"?, "pick"? (force take n), "asr"? (what Whisper should hear), "voice"? (another reference wav for another character)}]
Writes out_dir/<id>.wav (48 kHz, trimmed, same loudness), out_dir/takes/<id>_<n>.wav, dur.json and takes.json (scores, for choosing by ear)."""
import argparse, difflib, gc, json, os, re, time
import numpy as np, soundfile as sf, torch
if not hasattr(torch.jit, 'script'): torch.jit.script = lambda f=None, *a, **k: f   # gone in recent torch; only an optimisation in VoxCPM
HERE = os.path.dirname(os.path.abspath(__file__)); VOX = os.environ.get('VOX', os.path.expanduser('~/voxcpm2'))
ap = argparse.ArgumentParser(); ap.add_argument('lines'); ap.add_argument('out'); ap.add_argument('--only'); ap.add_argument('--takes', type=int, default=3); ap.add_argument('--steps', type=int, default=14)
ap.add_argument('--voice', default=os.path.join(HERE, 'suara-1.wav')); ap.add_argument('--pick-only', action='store_true', help='re-score the existing takes, generate nothing'); A = ap.parse_args()
L = json.load(open(A.lines)); only = set(A.only.split(',')) if A.only else None; T = os.path.join(A.out, 'takes'); os.makedirs(T, exist_ok=True)
todo = [l for l in L if not only or l['id'] in only]; tk = lambda l: l.get('takes', A.takes)
def trim(x, sr):
    e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); w = np.where(e > e.max() * 10 ** (-38 / 20))[0]; a, b = max(0, w[0] - int(.02 * sr)), min(len(x), w[-1] + int(.08 * sr)); y = x[a:b].copy()
    n = int(.006 * sr); y[:n] *= np.linspace(0, 1, n); y[-3 * n:] *= np.linspace(1, 0, 3 * n); return y * .1 / np.sqrt(np.mean(y[np.abs(y) > .01] ** 2) + 1e-12)
if not A.pick_only:
    torch.set_num_threads(os.cpu_count()); from voxcpm import VoxCPM   # about 7 GB of memory: never run two of these on a 16 GB machine
    m = VoxCPM.from_pretrained(os.path.join(VOX, 'model'), load_denoiser=False, optimize=False); sr = m.tts_model.sample_rate
    for l in todo:
        say = l.get('say', l['text']); say = say if isinstance(say, list) else [say]
        for n in range(tk(l)):
            torch.manual_seed(1000 * n + sum(map(ord, l['id']))); t = time.time(); s = say[n % len(say)]
            w = m.generate(text=(f"({l['style']})" if l.get('style') else '') + s, reference_wav_path=l.get('voice', A.voice), cfg_value=2.0, inference_timesteps=A.steps)
            sf.write(f"{T}/{l['id']}_{n}.wav", trim(np.asarray(w, dtype=np.float64), sr), sr); print(l['id'], n, round(len(w) / sr, 1), 's in', round(time.time() - t), 's', flush=True)
    del m; gc.collect()
from faster_whisper import WhisperModel; import librosa
W = WhisperModel('small', device='cpu', compute_type='int8'); norm = lambda s: ' '.join(re.sub(r'[^a-z0-9 ]', ' ', re.sub(r'\b(ng+ak|enggak|ga)\b', 'gak', s.lower().replace('kalo', 'kalau').replace('fiks', 'fix'))).split())
P = os.path.join(A.out, 'takes.json'); R = json.load(open(P)) if os.path.exists(P) else {}; D = {}
for l in todo:
    want = norm(l.get('asr', l['text'])); C = []
    for n in range(tk(l)):
        y, _ = librosa.load(f"{T}/{l['id']}_{n}.wav", sr=16000); h = ' '.join(s.text.strip() for s in W.transcribe(y, language='id', beam_size=3, condition_on_previous_text=False)[0]); f = librosa.yin(y, fmin=60, fmax=500, sr=16000); e = librosa.feature.rms(y=y)[0]; k = min(len(f), len(e)); f = f[:k][e[:k] > np.median(e)]
        C.append(dict(take=n, dur=round(len(y) / 16000, 2), pitch=[int(q) for q in np.percentile(f, [10, 50, 90])], match=round(difflib.SequenceMatcher(None, want.replace(' ', ''), norm(h).replace(' ', '')).ratio(), 2), heard=h))
    md = np.median([c['dur'] for c in C]); best = max(C, key=lambda c: c['match'] - .15 * abs(c['dur'] / md - 1)) if 'pick' not in l else C[l['pick']]
    R[l['id']] = dict(picked=best['take'], takes=C); x, sr = sf.read(f"{T}/{l['id']}_{best['take']}.wav"); sf.write(f"{A.out}/{l['id']}.wav", x, sr)
    print(l['id'], '→', best['take'], '|', ' ‖ '.join(f"{c['take']}:{c['match']} {c['dur']}s {c['pitch'][1]}Hz “{c['heard']}”" for c in C), flush=True)
json.dump(R, open(P, 'w'), ensure_ascii=False, indent=1); json.dump({l['id']: round(sf.info(f"{A.out}/{l['id']}.wav").duration, 3) for l in L if os.path.exists(f"{A.out}/{l['id']}.wav")}, open(os.path.join(A.out, 'dur.json'), 'w'), indent=1)

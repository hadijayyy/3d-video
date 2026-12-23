#!/usr/bin/env python3
"""VoxCPM2 voiceover: one 48 kHz clip per beat -> voice/<beat-id>.wav

  python vox.py [--only id,id] [--seed 1] [--part 0/2] [--threads 2] [--style "..."] [--out voice] [--pitch 105,145 --tries 5]

--pitch repeats a clip with the next seed until its median pitch (Hz) is in range: "!" can make the clone jump to another voice.

Needs its own venv: `pip install voxcpm "torch==2.8.0" "torchaudio==2.8.0"` (newer torch dropped torch.jit.script).
The speaker is cloned from the repo's CC0 male Indonesian narrator, so every beat has the same voice.
About 12 s of CPU time per second of speech.
"""
import argparse, json, os, re, time
from pathlib import Path
os.environ.setdefault("TQDM_DISABLE", "1")
import numpy as np, torch, soundfile as sf

P = Path(__file__).resolve().parent
REF = P.parents[1] / ".claude/skills/3d-build-explainer/voices/narrator-cowok-id.wav"
a = argparse.ArgumentParser(); a.add_argument("--only"); a.add_argument("--seed", type=int, default=1); a.add_argument("--part", default="0/1")
a.add_argument("--pitch"); a.add_argument("--tries", type=int, default=5); a.add_argument("--threads", type=int, default=4); a.add_argument("--out", default="voice")
a.add_argument("--style", default="semangat, percaya diri, gaya bercerita konten kreator"); a = a.parse_args()
torch.set_num_threads(a.threads)
from voxcpm import VoxCPM
m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
def pitch(w, sr):
    n = int(sr*.064); out = []
    for i in range(0, len(w) - n, int(sr*.02)):
        x = w[i:i+n]
        if np.sqrt((x**2).mean()) < .03: continue
        r = np.fft.irfft(abs(np.fft.rfft(x - x.mean(), 2*n))**2); lo = int(sr/400); q = r[lo:int(sr/70)]/r[0]; k = q.argmax()
        if q[k] > .5: out.append(sr/(k + lo))
    return float(np.median(out)) if out else 0
lo, hi = map(float, a.pitch.split(",")) if a.pitch else (0, 1e9)
beats = json.loads((P / "story.json").read_text())["beats"]
if a.only: beats = [b for b in beats if b["id"] in a.only.split(",")]
i, n = map(int, a.part.split("/")); (P / a.out).mkdir(exist_ok=True)
for b in beats[i::n]:
    text = re.sub(r"[*\[\]]", "", b.get("say") or b["text"]).replace("...", ",")
    best = None
    if a.pitch: text = text.replace("!", ".")
    for k in range(a.tries if a.pitch else 1):
        torch.manual_seed(a.seed + k); t = time.time()
        w = m.generate(text=(f"({a.style})" if a.style else "") + text, reference_wav_path=str(REF), cfg_value=2.0, inference_timesteps=10)
        sr = m.tts_model.sample_rate; f = pitch(np.asarray(w), sr); off = max(lo - f, f - hi, 0)
        print(f"{b['id']}: seed {a.seed + k}, {len(w)/sr:.1f}s, {f:.0f} Hz, in {time.time()-t:.0f}s", flush=True)
        if best is None or off < best[0]: best = (off, w); sf.write(P / a.out / f"{b['id']}.wav", w, sr)
        if off == 0: break

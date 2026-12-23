#!/usr/bin/env python3
"""VoxCPM2 voiceover: one 48 kHz clip per beat -> voice/<beat-id>.wav

  python vox.py [--only id,id] [--seed 1] [--part 0/2] [--threads 2] [--style "..."] [--out voice]

Needs its own venv: `pip install voxcpm "torch==2.8.0" "torchaudio==2.8.0"` (newer torch dropped torch.jit.script).
The speaker is cloned from the repo's CC0 male Indonesian narrator, so every beat has the same voice.
About 12 s of CPU time per second of speech.
"""
import argparse, json, os, re, time
from pathlib import Path
os.environ.setdefault("TQDM_DISABLE", "1")
import torch, soundfile as sf

P = Path(__file__).resolve().parent
REF = P.parents[1] / ".claude/skills/3d-build-explainer/voices/narrator-cowok-id.wav"
a = argparse.ArgumentParser(); a.add_argument("--only"); a.add_argument("--seed", type=int, default=1); a.add_argument("--part", default="0/1")
a.add_argument("--threads", type=int, default=4); a.add_argument("--out", default="voice")
a.add_argument("--style", default="semangat, percaya diri, gaya bercerita konten kreator"); a = a.parse_args()
torch.set_num_threads(a.threads)
from voxcpm import VoxCPM
m = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False, optimize=False)
beats = json.loads((P / "story.json").read_text())["beats"]
if a.only: beats = [b for b in beats if b["id"] in a.only.split(",")]
i, n = map(int, a.part.split("/")); (P / a.out).mkdir(exist_ok=True)
for b in beats[i::n]:
    text = re.sub(r"[*\[\]]", "", b.get("say") or b["text"]).replace("...", ",")
    torch.manual_seed(a.seed); t = time.time()
    w = m.generate(text=(f"({a.style})" if a.style else "") + text, reference_wav_path=str(REF), cfg_value=2.0, inference_timesteps=10)
    sr = m.tts_model.sample_rate; sf.write(P / a.out / f"{b['id']}.wav", w, sr); print(f"{b['id']}: {len(w)/sr:.1f}s in {time.time()-t:.0f}s", flush=True)

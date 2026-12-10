#!/usr/bin/env python3
"""Male Indonesian narrator via Pocket TTS Indonesian (CC-BY-4.0) cloned from a CC0 Common Voice prompt.
Writes voice/<beat-id>.wav (slowed with atempo) for voice.py's "files" engine.
  python3 gen_voice.py <voice_prompt.wav> [--tempo 0.88] [--only id1,id2]
"""
import json, re, subprocess, sys, argparse, tempfile, difflib
from pathlib import Path
P = Path(__file__).resolve().parent
CFG = "hf://anak10thn/pocket-tts-indonesian/indonesian_6l.yaml@17257664e384561c957b02ac92edd1a24807f0e5"
ap = argparse.ArgumentParser(); ap.add_argument("prompt"); ap.add_argument("--tempo", type=float, default=1.0); ap.add_argument("--only", default=""); ap.add_argument("--tries", type=int, default=3)
a = ap.parse_args()
story = json.loads((P / "story.json").read_text())
(P / "voice").mkdir(exist_ok=True)
only = set(filter(None, a.only.split(",")))
import whisper, warnings; warnings.filterwarnings("ignore")
ASR = whisper.load_model("small")
norm = lambda x: re.sub(r"[^a-z0-9 ]", " ", x.lower().replace("-", " ")).split()
score = lambda h, ref: difflib.SequenceMatcher(None, norm(h), norm(ref)).ratio()
for b in story["beats"]:
    if only and b["id"] not in only: continue
    s = b.get("say") or b["text"]
    s = re.sub(r"[*\"\[\]]", "", s)
    s = s.replace("...", ",").replace("!", ".").replace("?", "?")
    s = re.sub(r"\s+", " ", s).strip(" ,")
    best = None
    for k in range(a.tries):
        raw = Path(tempfile.mkdtemp()) / "raw.wav"
        subprocess.run(["pocket-tts", "generate", "-q", "--config", CFG, "--voice", a.prompt, "--text", s,
                        "--eos-threshold", "-6.0", "--output-path", str(raw)], check=True, capture_output=True)
        heard = ASR.transcribe(str(raw), language="id")["text"]
        sc = max(score(heard, s), score(heard, b["text"]))
        if not best or sc > best[0]: best = (sc, raw, heard)
        if sc > 0.93: break
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(best[1]), "-af", f"atempo={a.tempo},highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ac", "1", "-ar", "24000", str(P / "voice" / f"{b['id']}.wav")], check=True)
    print(f"{b['id']} [{best[0]:.2f}] {best[2].strip()}", flush=True)

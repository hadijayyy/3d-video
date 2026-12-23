#!/usr/bin/env python3
"""Run after align.py. Shortens long pauses in build/voice.wav and fixes words that Whisper starts inside the pause before them.

  python3 tighten.py [--max .48]     # rewrites voice.wav, timings.json, words.json (untouched copies in build/raw/)
"""
import json, shutil, sys, wave
from pathlib import Path
import numpy as np

B = Path(__file__).resolve().parent / "build"; RAW = B / "raw"; CAP = float(sys.argv[2]) if "--max" in sys.argv else .48
RAW.mkdir(exist_ok=True); NAMES = ["voice.wav", "timings.json", "words.json"]
if not (RAW / "voice.wav").exists() or any((B / n).stat().st_mtime > (RAW / n).stat().st_mtime + 1 for n in NAMES if not (B / "tight").exists() or (B / n).stat().st_mtime > (B / "tight").stat().st_mtime + 1):
    for n in NAMES: shutil.copy2(B / n, RAW / n)
with wave.open(str(RAW / "voice.wav")) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float)
tim = json.loads((RAW / "timings.json").read_text()); words = json.loads((RAW / "words.json").read_text())
h = sr // 100; rms = np.array([np.sqrt((x[i:i+2*h] ** 2).mean()) for i in range(0, len(x) - 2*h, h)]) / 32768

gaps = []                                                       # silences inside beats, in seconds
for b in tim["beats"]:
    s, e = int(b["start"] * 100), int(b["audioEnd"] * 100); v = rms[s:e] > max(.008, .05 * np.percentile(rms[s:e], 95)); k = 0
    while k < len(v):
        if v[k]: k += 1; continue
        j = k
        while j < len(v) and not v[j]: j += 1
        if j - k >= 25 and k > 0 and j < len(v): gaps.append(((s + k) / 100, (s + j) / 100))
        k = j
for a, b in gaps:                                                # a word never spans a pause: it starts after it, the one before ends at it
    for i, q in enumerate(words):
        if q["s"] < b - .02 and q["e"] > b + .02 and q["s"] > a - .66:
            q["s"] = b
            if i and words[i-1]["beat"] == q["beat"]: words[i-1]["e"] = min(max(words[i-1]["e"], a), b)
cuts = [(a + CAP / 2, b - CAP / 2) for a, b in gaps if b - a > CAP]
def m(t): return round(t - sum(min(max(t - a, 0), b - a) for a, b in cuts), 3)
out, p, f = [], 0, int(.008 * sr)
for a, b in cuts + [(len(x) / sr, None)]:
    seg = x[p:int(a * sr)].copy()
    if p: seg[:f] *= np.linspace(0, 1, f)
    if b: seg[-f:] *= np.linspace(1, 0, f); p = int(b * sr)
    out.append(seg)
y = np.concatenate(out)
with wave.open(str(B / "voice.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(y.round().astype(np.int16).tobytes())
for q in words: q["s"], q["e"] = m(q["s"]), m(q["e"])
for b in tim["beats"]:
    for k in ("start", "audioEnd", "end"): b[k] = m(b[k])
old = tim["duration"]; tim["duration"] = m(old)
(B / "words.json").write_text(json.dumps(words, ensure_ascii=False)); (B / "timings.json").write_text(json.dumps(tim)); (B / "tight").touch()
print(f"{len(cuts)} pauses shortened: {old:.1f}s -> {tim['duration']:.1f}s")

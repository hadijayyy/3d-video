#!/usr/bin/env python3
"""Sound design for cr7-war-diskon, all synthesized (no licensed audio):
boxing-trailer hits, driving drum loop that cuts out on "VOUCHER HABIS", stadium crowd,
referee whistles, fighting-game hits, cash-register dings, VAR beeps, victory stabs.

  python3 audio.py            # -> build/bed.wav, then mixes out/final.mp4 with build/voice.wav + build/video.mp4
"""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
P = Path(__file__).resolve().parent
tim = json.loads((P / "build/timings.json").read_text())
words = json.loads((P / "build/words.json").read_text())
B = {b["id"]: b for b in tim["beats"]}
IDX = {b["id"]: i for i, b in enumerate(tim["beats"])}
DUR = tim["duration"] + 0.5
N = int(SR * DUR)
rng = np.random.default_rng(3)


def W(beat, needle, nth=0):
    hits = [w for w in words if w["beat"] == IDX[beat] and re.sub(r"[^\w]", "", w["w"].lower()).startswith(needle)]
    return hits[nth]["s"] if len(hits) > nth else B[beat]["start"]


def T(n):
    return np.arange(n) / SR


def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def env_ad(n, a=0.005, d=0.3):
    t = T(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def put(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g


# ---------------- instruments ----------------
def kick(d=0.35):
    t = T(int(SR * d)); f = 45 + 120 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def boom(d=2.2):
    t = T(int(SR * d)); f = 32 + 60 * np.exp(-t * 6)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
    nz = band(rng.standard_normal(len(t)), 30, 400) * np.exp(-t * 3) * 0.6
    return np.tanh((x + nz) * 1.6)


def snare(d=0.25):
    t = T(int(SR * d))
    return band(rng.standard_normal(len(t)), 900, 7000) * np.exp(-t * 18) * 0.9 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * 0.5


def hat(d=0.06):
    t = T(int(SR * d)); return band(rng.standard_normal(len(t)), 6000, 14000) * np.exp(-t * 70) * 0.5


def saw(f, d, n_h=12):
    t = T(int(SR * d)); x = np.zeros_like(t)
    for h in range(1, n_h + 1): x += np.sin(2 * np.pi * f * h * t) / h
    return x * 0.5


def stab(freqs, d=0.7, bright=1.0):
    t = T(int(SR * d)); x = sum(saw(f, d) for f in freqs) / len(freqs)
    return np.tanh(x * 1.5) * (np.minimum(1, t / 0.01) * np.exp(-t * (3.5 / bright)))


def whistle(d=0.5):
    t = T(int(SR * d)); f = 2900 + 120 * np.sin(2 * np.pi * 32 * t)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * band(rng.standard_normal(len(t)), 2500, 3500)
    return x * np.minimum(1, t / 0.02) * np.minimum(1, (d - t) / 0.04) * 0.5


def tick():
    t = T(int(SR * 0.04)); return np.sin(2 * np.pi * 2200 * t) * np.exp(-t * 120) * 0.6


def ding():
    t = T(int(SR * 0.9))
    return (np.sin(2 * np.pi * 2093 * t) + 0.6 * np.sin(2 * np.pi * 3136 * t) + 0.3 * np.sin(2 * np.pi * 4186 * t)) * np.exp(-t * 5) * 0.35


def punch():
    t = T(int(SR * 0.22)); f = 70 + 160 * np.exp(-t * 40)
    return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) + band(rng.standard_normal(len(t)), 400, 5000) * np.exp(-t * 45) * 0.8) * 2) * 0.7


def beep(f=1400, d=0.16):
    t = T(int(SR * d)); return np.sign(np.sin(2 * np.pi * f * t)) * 0.25 * np.minimum(1, (d - t) / 0.01)


def riser(d):
    t = T(int(SR * d)); f = 200 * (8 ** (t / d))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + band(rng.standard_normal(len(t)), 2000, 9000) * 0.25
    return x * (t / d) ** 2


def whoosh(d=0.4):
    t = T(int(SR * d)); return band(rng.standard_normal(len(t)), 300, 3000) * np.sin(np.pi * t / d) ** 2 * 0.5


def record_stop(d=0.5):
    t = T(int(SR * d)); f = 110 * (1 - t / d) ** 2 + 5
    return np.tanh(saw(1, d) * 0 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 2) * (1 - t / d) * 0.6


# ---------------- arrangement ----------------
mus = np.zeros(N); sfx = np.zeros(N); crowd = np.zeros(N)
bpm = 128; beat = 60 / bpm
tIndo = W("hook2", "indonesia"); tPeep = B["peep"]["start"]; tRun = B["sprint"]["start"]
tShot = W("beli", "beli"); tHabis = W("habis", "voucher"); tVar = B["emakco"]["end"] - 2.4
tAk = B["akhir"]["start"]; tSiu = W("akhir", "emak"); tEnd = B["jari"]["end"]

# hook: trailer booms
put(mus, boom(), 0.05, 0.9); put(mus, boom(), W("hook1", "ketakutan"), 0.6)
put(mus, boom(), W("hook2", "lawan") - 0.05, 0.8)
put(mus, boom(2.6), tIndo - 0.1, 1.0); put(mus, stab([110, 164.8, 220, 261.6], 1.4, 1.6), tIndo - 0.1, 0.35)
# jam -> peep: clock ticks + riser
t = B["jam"]["start"]
while t < tPeep: put(sfx, tick(), t, 0.5); t += 0.5
put(mus, riser(tPeep - B["peep"]["start"] + 1.6), tPeep - 1.6, 0.6)
# pre-match pulse under stats/emak (soft kick each beat)
t = B["jam"]["start"]
while t < tPeep - 0.05: put(mus, kick(), t, 0.35); t += beat * 2
# whistle
put(sfx, whistle(0.25), tPeep + 0.02, 1.0); put(sfx, whistle(0.7), tPeep + 0.35, 1.0)
# driving loop: sprint -> voucher habis
bass_notes = [55, 55, 65.4, 49]
t = tRun; i = 0
while t < tHabis - 0.02:
    put(mus, kick(), t, 0.8) if i % 2 == 0 else put(mus, snare(), t, 0.55)
    put(mus, hat(), t, 0.35); put(mus, hat(), t + beat / 2, 0.25)
    f = bass_notes[(i // 4) % 4]; put(mus, np.tanh(saw(f, beat * 0.9) * 2) * env_ad(int(SR * beat * 0.9), 0.005, 0.25), t, 0.35)
    if i % 8 == 0: put(mus, stab([f * 4, f * 4 * 1.2, f * 6], 0.5), t, 0.18)
    t += beat; i += 1
put(mus, record_stop(), tHabis - 0.02, 0.8)
# shock drone under habis
d = B["emakco"]["start"] - tHabis
put(mus, np.sin(2 * np.pi * 41 * T(int(SR * d))) * np.minimum(1, T(int(SR * d)) / 0.3) * 0.35, tHabis + 0.4, 1.0)
put(sfx, boom(1.6), tHabis, 0.8)
# fighting-game hits on the counter attack
for k in range(5): put(sfx, punch(), B["balas"]["start"] + 0.2 + k * 0.42, 0.9)
put(sfx, stab([220, 277, 330], 0.4), W("balas", "serangan"), 0.25)
# emak checkout: fast ticks + dings on each product
t = B["emakco"]["start"]
while t < W("emakco", "detik") + 0.3: put(sfx, tick(), t, 0.25); t += 0.125
for w, n in [("blender", 0), ("skincare", 0), ("rice", 0)]:
    put(sfx, ding(), W("emakco", w, n) + 0.5, 0.9)
put(sfx, ding(), W("emakco", "skincare") + 0.75, 0.7)
put(sfx, whoosh(), W("emakco", "detik"), 0.8)
# VAR beeps
for k in range(3): put(sfx, beep(), tVar + k * 0.28, 1.0)
put(sfx, beep(520, 0.5), tVar + 1.3, 1.0)
# full time: long final whistle x3, then victory loop
for k, d in enumerate([0.35, 0.35, 1.1]): put(sfx, whistle(d), tAk + 0.05 + k * 0.5, 1.0)
t = tAk + 1.6; i = 0
chords = [[220, 277.2, 329.6], [246.9, 311.1, 370], [196, 246.9, 293.7], [220, 277.2, 329.6]]
while t < tEnd + 0.4:
    put(mus, kick(), t, 0.6) if i % 2 == 0 else put(mus, snare(), t, 0.4)
    put(mus, hat(), t + beat / 2, 0.22)
    if i % 2 == 0: put(mus, stab(chords[(i // 4) % 4], 0.45), t, 0.14)
    t += beat; i += 1
put(sfx, boom(1.8), tSiu + 0.85, 0.9)  # SIUUU landing
put(sfx, boom(2.4), W("jari", "satu"), 0.7)  # giant finger
put(mus, stab([220, 277.2, 329.6, 440], 1.6, 1.8), W("jari", "diskon") + 0.3, 0.3)
# whooshes on hard cuts
for tt in [W("hook2", "lawan") - 0.15, B["jam"]["start"] - 0.15, B["stats"]["start"] - 0.1, B["emak"]["start"] - 0.1, B["peep"]["start"] - 0.1,
           B["balas"]["start"] - 0.15, B["bayar"]["start"] - 0.15, B["emakco"]["start"] - 0.15, tVar - 0.4, B["ternyata"]["start"] - 0.15]:
    put(sfx, whoosh(), tt, 0.7)

# crowd: bandpassed noise with slow swells; louder in stadium moments, roar on the shot, dead on "voucher habis"
base = band(rng.standard_normal(N), 250, 2600)
lvl = np.full(N, 0.10)
tt = T(N)
lvl += 0.04 * np.sin(2 * np.pi * 0.23 * tt) + 0.03 * np.sin(2 * np.pi * 0.61 * tt + 1)
def ramp(t0, t1, v):
    a, b = int(t0 * SR), int(t1 * SR); lvl[a:b] = np.maximum(lvl[a:b], v)
ramp(tRun, tShot, 0.28); ramp(tShot, tShot + 2.2, 0.55); ramp(B["peep"]["start"], tRun, 0.2)
lvl[int(tHabis * SR):int(B["akhir"]["start"] * SR)] *= 0.25  # stunned silence (+ the living room)
lvl[int((W("hook2", "lawan") - 0.05) * SR):int(B["jam"]["start"] * SR)] *= 0.3
lvl[int(B["emak"]["start"] * SR):int(B["peep"]["start"] * SR)] *= 0.3
lvl[int(B["balas"]["start"] * SR):int(B["bayar"]["start"] * SR)] *= 0.3
ramp(tAk, tAk + 3, 0.4)
k = int(0.15 * SR); lvl = np.convolve(lvl, np.ones(k) / k, mode="same")
crowd = base / np.abs(base).max() * lvl * 1.6

bed = mus * 0.55 + sfx * 0.6 + crowd
bed = np.tanh(bed * 1.2) * 0.8
with wave.open(str(P / "build/bed.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(bed, -1, 1) * 32767).astype(np.int16).tobytes())
print("bed.wav", round(DUR, 1), "s")

# mix: voice on top, bed lightly ducked under the voice, -14 LUFS
out = P / "out/final.mp4"; out.parent.mkdir(exist_ok=True)
fc = (f"[1:a]aresample={SR},volume=1.0,asplit=2[v][vk];[2:a]aresample={SR},volume=-7dB[b];"
      f"[b][vk]sidechaincompress=threshold=0.05:ratio=3:attack=15:release=300[bd];"
      f"[v][bd]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(P / "build/video.mp4"), "-i", str(P / "build/voice.wav"), "-i", str(P / "build/bed.wav"),
                    "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
                    "-shortest", "-movflags", "+faststart", str(out)], capture_output=True, text=True)
if r.returncode:
    sys.exit(r.stderr)
print("final:", out)

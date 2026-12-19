#!/usr/bin/env python3
"""Sound design for arrakis-pdam, all synthesized (no licensed audio), following the script's cues:
record scratch -> tense desert drums -> comedy beat -> call-center hold music -> dramatic sting (hard cut)
-> scooter + sticker slap -> invader landing -> sirens -> deliberately over-the-top orchestra -> one piano note.

  python3 audio.py            # -> build/bed.wav, then mixes out/final.mp4 (video + voice + bed, -14 LUFS)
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
DUR = tim["duration"] + 0.3
N = int(SR * DUR)
rng = np.random.default_rng(7)


def W(beat, needle, nth=0):
    hits = [w for w in words if w["beat"] == IDX[beat] and re.sub(r"[^\w]", "", w["w"].lower()).startswith(needle)]
    return hits[nth]["s"] if len(hits) > nth else B[beat]["start"]


def at(beat, f):
    b = B[beat]; return b["start"] + f * (b["end"] - b["start"])


T = lambda n: np.arange(n) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))
def put(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= len(buf): return
    if i < 0: x = x[-i:]; i = 0
    n = min(len(x), len(buf) - i); buf[i:i + n] += x[:n] * g
def env(n, a=0.005, d=0.3):
    t = T(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def noise(d): return rng.standard_normal(int(SR * d))
def saw(f, d, nh=14):
    t = T(int(SR * d)); x = np.zeros_like(t)
    for h in range(1, nh + 1):
        if f * h > 16000: break
        x += np.sin(2 * np.pi * f * h * t) / h
    return x * 0.5
def sine(f, d): return np.sin(2 * np.pi * f * T(int(SR * d)))
def note(n): return 440 * 2 ** ((n - 69) / 12)

# ---------------- instruments
def scratch():
    d = 0.55; t = T(int(SR * d))
    sp = np.concatenate([np.linspace(1.6, -1.2, len(t) // 2), np.linspace(-1.2, 1.4, len(t) - len(t) // 2)])
    ph = np.cumsum(sp) / SR * 900
    x = np.sin(2 * np.pi * ph * 3) * 0.5 + band(noise(d), 800, 6000) * np.abs(sp) * 0.5
    return np.tanh(x * 2) * 0.6 * np.minimum(1, (d - t) / 0.02)
def boom(d=2.0, f0=34):
    t = T(int(SR * d)); f = f0 + 60 * np.exp(-t * 6)
    return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.9) + band(noise(d), 30, 300) * np.exp(-t * 3) * 0.5) * 1.6)
def frame_drum(f=70, d=0.5):
    t = T(int(SR * d)); fr = f + 40 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 7) + band(noise(d), 200, 2500) * np.exp(-t * 40) * 0.25
def tick():
    t = T(int(SR * 0.05)); return (np.sin(2 * np.pi * 2600 * t) * 0.6 + band(noise(0.05), 3000, 9000) * 0.4) * np.exp(-t * 110)
def click():  # meter "ceklek"
    a = tick(); b = np.zeros(int(SR * 0.11)); b[:len(a)] += a; b[int(SR * 0.045):int(SR * 0.045) + len(a)] += a * 0.7; return b * 0.8
def plink():
    t = T(int(SR * 0.35)); f = 1300 + 900 * np.exp(-t * 40)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * 0.5
def gurgle(d=1.2):
    t = T(int(SR * d)); x = np.zeros_like(t)
    for k in range(16):
        t0 = rng.uniform(0, d - 0.1); n = int(SR * 0.08); i = int(t0 * SR); tt = T(n); f = rng.uniform(250, 600) * (1 + tt * 8)
        x[i:i + n] += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 30) * 0.4
    return x
def hiss(d, lo=1500, hi=9000): return band(noise(d), lo, hi) * np.sin(np.pi * T(int(SR * d)) / d) ** 0.3
def rip():
    d = 0.32; t = T(int(SR * d)); return band(noise(d), 1500, 8000) * (np.abs(np.sin(2 * np.pi * 60 * t)) ** 2) * np.exp(-t * 6) * 0.7
def thud(): return boom(0.35, 60) * 0.7
def whoosh(d=0.45): return band(noise(d), 300, 3000) * np.sin(np.pi * T(int(SR * d)) / d) ** 2 * 0.5
def pluck(f, d=0.3):
    t = T(int(SR * d)); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 12)
def tuba(f, d=0.28):
    t = T(int(SR * d)); return np.tanh(saw(f, d, 6) * 2.5) * env(len(t), 0.01, 0.18) * 0.6
def printer(d):
    t = T(int(SR * d)); g = (np.sin(2 * np.pi * 38 * t) > 0.2).astype(float)
    return np.sign(np.sin(2 * np.pi * 900 * t + 3 * np.sin(2 * np.pi * 37 * t))) * g * 0.12 + band(noise(d), 2000, 6000) * g * 0.15
def ding():
    t = T(int(SR * 1.0)); return (np.sin(2 * np.pi * 2093 * t) + 0.5 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 4) * 0.35
def hold_music(d):
    """cheesy hold-music arpeggio: square-ish lead + soft pad"""
    x = np.zeros(int(SR * d)); bpm = 118; st = 60 / bpm / 2
    seq = [72, 76, 79, 76, 74, 77, 81, 77, 71, 74, 79, 74, 72, 76, 79, 84]
    pads = [[60, 64, 67], [62, 65, 69], [59, 62, 67], [60, 64, 67]]
    k = 0; t = 0.0
    while t < d:
        f = note(seq[k % len(seq)]); n = int(SR * st * 0.9); tt = T(n)
        tone = (np.sin(2 * np.pi * f * tt) + 0.3 * np.sign(np.sin(2 * np.pi * f * tt))) * env(n, 0.005, 0.18) * 0.18
        put(x, tone, t)
        if k % 8 == 0:
            pd = sum(sine(note(m), st * 8) for m in pads[(k // 8) % 4]) / 3
            put(x, pd * env(len(pd), 0.08, 2.0) * 0.12, t)
        t += st; k += 1
    # telephone band
    return band(x, 300, 3400) * 1.3
def sting():
    """dramatic orchestral sting: brass cluster + timpani + choir-ish pad (long, will be hard-cut)"""
    d = 4.0; x = np.zeros(int(SR * d))
    for m in [38, 45, 50, 53, 57, 62]:
        s = np.tanh(saw(note(m), d, 10) * 2) * env(int(SR * d), 0.03, 1.8)
        x += band(s, 40, 3500) * 0.16
    x += boom(3.0, 40)[:len(x)] if len(x) <= int(SR * 3) else np.pad(boom(3.0, 40), (0, len(x) - int(SR * 3)))
    return x * 0.8
def engine(d, f0=28):
    t = T(int(SR * d)); f = f0 + 6 * np.sin(2 * np.pi * 0.7 * t)
    ph = np.cumsum(f) / SR
    puls = (np.sin(2 * np.pi * ph) > 0.6).astype(float)
    return band(noise(d), 80, 900) * puls * 0.5 + np.sin(2 * np.pi * ph * 2) * puls * 0.25
def slap():
    d = 0.18; t = T(int(SR * d)); return band(noise(d), 600, 7000) * np.exp(-t * 45) * 1.2 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 30) * 0.5
def roar(d, rise=True):
    t = T(int(SR * d)); e = (t / d) if rise else (1 - t / d)
    return band(noise(d), 40, 1200) * (0.3 + 0.7 * e) * 0.6 + np.sin(2 * np.pi * (55 + 30 * e) * t) * 0.15
def siren(d):
    t = T(int(SR * d)); f = np.where((t * 2.2) % 1 < 0.5, 880, 660)
    return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.15 * np.minimum(1, t / 0.05)
def step():
    d = 0.12; t = T(int(SR * d)); return band(noise(d), 100, 1500) * np.exp(-t * 40) * 0.6
def chord(ms, d, bright=1.0):
    n = int(SR * d); x = np.zeros(n)
    for m in ms:
        for det in (-0.004, 0.004):
            x += np.tanh(saw(note(m) * (1 + det), d, 12) * 1.6)
    return band(x / (len(ms) * 2), 50, 2500 * bright) * env(n, 0.06, d * 0.8)
def piano(f, d=4.5):
    t = T(int(SR * d)); x = np.zeros_like(t)
    for h in range(1, 10):
        fh = f * h * (1 + 0.0004 * h * h)
        x += np.sin(2 * np.pi * fh * t) / h ** 1.2 * np.exp(-t * (0.9 + h * 0.5))
    return x * np.minimum(1, t / 0.004) * 0.4
def cheer(d):
    x = band(noise(d), 400, 3500); t = T(len(x))
    return x * (0.5 + 0.5 * np.sin(2 * np.pi * 0.8 * t) ** 2) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.6) * 0.25

# ---------------- arrangement
mus = np.zeros(N); sfx = np.zeros(N); amb = np.zeros(N)

# wind ambience everywhere (quieter inside tent/office), swelling slowly
wind = band(noise(DUR), 120, 1800)
tt = T(N); wl = 0.16 + 0.06 * np.sin(2 * np.pi * 0.11 * tt) + 0.04 * np.sin(2 * np.pi * 0.27 * tt + 1)
amb += wind[:N] / np.abs(wind).max() * wl

# hook
put(sfx, scratch(), 0.02, 1.0)
amb[: int(0.6 * SR)] *= 0.0
put(mus, boom(2.2), W("hook", "pdam"), 0.8)
put(mus, chord([50, 57, 62], 1.6, 0.8), W("hook", "pdam"), 0.25)

# tense desert drums from serang to end of pasir (92 bpm, low drone)
t0, t1 = B["serang"]["start"], B["stillsuit"]["start"]
bt = 60 / 92; t = t0; i = 0
pat = [1, 0, 0.5, 0, 1, 0.4, 0.6, 0.3]
while t < t1 - 0.05:
    g = pat[i % 8]
    if g: put(mus, frame_drum(62 if g == 1 else 95, 0.5), t, 0.55 * g)
    t += bt / 2; i += 1
dr = (sine(36.7, t1 - t0) + 0.4 * sine(73.4, t1 - t0)) * 0.12
put(mus, dr * np.minimum(1, T(len(dr)) / 1.0) * np.minimum(1, (t1 - t0 - T(len(dr))) / 0.3), t0)
# 02.00: clock ticks + single drip
t = B["jam2"]["start"]
while t < B["jam2"]["end"]: put(sfx, tick(), t, 0.5); t += 0.5
put(sfx, plink(), W("jam2", "pagi") + 0.35, 1.0)
# day 1: dry sputter ; day 2: muddy gurgle ; day 3: sand hiss
put(sfx, band(noise(0.5), 200, 2000) * env(int(SR * 0.5), 0.01, 0.12) * 0.6, at("hari12", 0.1))
put(sfx, gurgle(1.3), W("hari12", "kedua"), 0.9)
ts = W("pasir", "ngalir"); put(sfx, hiss(B["pasir"]["end"] - ts, 900, 7000), ts, 0.35)

# stillsuit: meter clicks synced with the sweat drops (scene: t0 = 15% into beat, 2.2 drops/s)
s0 = at("stillsuit", 0.15); k = 1
while s0 + k / 2.2 < B["segel"]["start"]:
    put(sfx, click(), s0 + k / 2.2, 0.9); put(sfx, plink() * 0.4, s0 + k / 2.2 - 0.03, 0.5); k += 1
# segel: tape rips + stamp
tsg = W("segel", "disegel")
for j in range(6): put(sfx, rip(), tsg + j * 0.07, 0.8)
put(sfx, thud(), W("segel", "izin") - 0.1, 1.0)

# comedy beat: izin -> end of cuti (bouncy tuba + pizz)
c0, c1 = B["izin"]["start"], B["tagihan"]["start"]
bt = 60 / 112; t = c0; i = 0
bass = [43, 50, 43, 50, 45, 52, 47, 50]
while t < c1 - 0.1:
    put(mus, tuba(note(bass[i % 8])), t, 0.5)
    if i % 2 == 1: put(mus, pluck(note(67 + (i * 5) % 7)), t, 0.18); put(mus, pluck(note(71 + (i * 3) % 5)), t + bt / 2, 0.14)
    t += bt; i += 1
for w in ["izin", "rekomendasi", "persetujuan"]:
    put(sfx, hiss(0.25, 2000, 8000), W("izin", w), 0.35)  # paper rustle
put(sfx, whoosh(0.5), at("cuti", 0.72), 0.8); put(sfx, thud(), at("cuti", 0.97), 0.8)
# sad "wah wah" on "planet lain"
tp = W("cuti", "planet")
for j, m in enumerate([55, 54, 53]): put(mus, tuba(note(m), 0.35) * 1.2, tp + j * 0.32, 0.5)

# tagihan: dot-matrix printer + cash ding on "tiga"
pr0, pr1 = at("tagihan", 0.04), at("tagihan", 0.85)
put(sfx, printer(pr1 - pr0), pr0, 0.9)
put(sfx, ding(), W("tagihan", "tiga"), 0.9)
put(mus, boom(1.2, 50), W("tagihan", "sebelas"), 0.4)

# call center hold music until "mohon"
h0 = B["telepon"]["start"]; h1 = W("jawab", "mohon") - 0.05
put(sfx, sine(425, 0.4) * 0.2, h0, 1.0)  # dial tone blip
hm = hold_music(h1 - h0); put(mus, hm, h0 + 0.1, 0.8)
put(sfx, sine(1000, 0.12) * 0.3, h1, 1.0)

# sandworm: rumble builds, burst, slow-motion sting that gets HARD-CUT on the PDAM officer
w0 = B["cacing"]["start"]; w1 = B["stiker"]["start"]
rm = band(noise(w1 - w0), 20, 160); rmt = T(len(rm))
put(sfx, rm * np.minimum(1, rmt / 1.2) * 1.4, w0)
put(sfx, boom(2.6, 30), at("cacing", 0.3), 1.0)
put(sfx, hiss(2.0, 300, 4000) * 0.7, at("cacing", 0.3), 0.6)
sg = sting(); start = at("cacing", 0.5); n = int((w1 - start) * SR)
put(mus, sg[:n] * np.minimum(1, (n - np.arange(len(sg[:n]))) / 60), start, 1.0)  # chopped right at the cut
amb[int(w1 * SR): int((w1 + 0.4) * SR)] *= 0.2
# scooter putt-putt, kill, sticker slap
put(sfx, engine(at("stiker", 0.3) - w1), w1 + 0.05, 0.9)
put(sfx, slap(), at("stiker", 0.65), 1.2)
put(sfx, ding() * 0.6, at("stiker", 0.66), 0.5)

# invaders land: roar, thud, ramp hiss, marching, scooter, paper unroll
k0 = B["kuasai"]["start"]
put(sfx, roar(at("kuasai", 0.34) - k0), k0, 1.0)
put(sfx, boom(1.6, 40), at("kuasai", 0.33), 1.0)
put(sfx, hiss(0.9, 2500, 9000), at("kuasai", 0.34), 0.4)
t = at("kuasai", 0.42)
while t < at("kuasai", 0.62): put(sfx, step(), t, 0.8); t += 0.27
put(sfx, engine(at("kuasai", 0.64) - at("kuasai", 0.5)), at("kuasai", 0.5), 0.6)
put(sfx, whoosh(0.8), at("kuasai", 0.8), 0.7)
put(mus, chord([38, 45, 50, 53], 2.5, 0.6), at("kuasai", 0.3), 0.25)
put(mus, boom(2.0, 36), W("kuasai", "sepuluh"), 0.7)
# denda: long unroll, dun-dun-dun, siren
put(sfx, whoosh(2.0) * 0.8, B["denda"]["start"], 0.8)
td = W("denda", "denda")
for j, m in enumerate([38, 37, 36]): put(mus, chord([m, m + 7], 0.5, 0.6) * 1.5, td + j * 0.35, 0.5)
put(sfx, siren(B["denda"]["end"] - W("denda", "evakuasi") + 1.6), W("denda", "evakuasi"), 0.9)

# epic, deliberately over-the-top orchestra for the "victory"
m0 = B["mundur"]["start"]; m1 = B["penutup"]["start"] + 0.6
prog_ = [[50, 57, 62, 66], [45, 57, 61, 64], [47, 59, 62, 66], [43, 55, 59, 62]]
bt = (m1 - m0) / 4
for j, ch in enumerate(prog_):
    put(mus, chord(ch, bt + 0.4, 1.3), m0 + j * bt, 0.55)
    put(mus, chord([c + 12 for c in ch[1:]], bt + 0.4, 1.6), m0 + j * bt, 0.25)
    put(mus, boom(1.2, 45), m0 + j * bt, 0.6)
    for r in range(6): put(mus, frame_drum(80, 0.25), m0 + j * bt + bt * 0.6 + r * 0.06, 0.25)
put(sfx, roar(3.5, True), at("mundur", 0.5), 0.8)
put(sfx, cheer(B["mundur"]["end"] - at("mundur", 0.3)), at("mundur", 0.3), 0.8)

# closing: one piano note, tiny sizzle where the drop evaporates, then everything fades
pe = B["penutup"]["start"]
put(sfx, hiss(0.5, 3000, 10000) * 0.4, at("penutup", 0.5), 0.6)
put(mus, piano(note(69), 6.0), at("penutup", 0.52), 0.9)
put(mus, piano(note(57), 6.0) * 0.4, at("penutup", 0.52), 0.6)

# whooshes on set changes
for b in ["serang", "stillsuit", "izin", "telepon", "cacing", "kuasai", "penutup"]:
    put(sfx, whoosh(), B[b]["start"] - 0.2, 0.6)

# ducking of ambience inside the tent / office
for a, b_ in [("jam2", "stillsuit"), ("izin", "cacing")]:
    amb[int(B[a]["start"] * SR): int(B[b_]["start"] * SR)] *= 0.45

bed = mus * 0.6 + sfx * 0.65 + amb
fo = int(1.8 * SR); bed[-fo:] *= np.linspace(1, 0, fo)
bed = np.tanh(bed * 1.1) * 0.85
with wave.open(str(P / "build/bed.wav"), "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(bed, -1, 1) * 32767).astype(np.int16).tobytes())
print("bed.wav", round(DUR, 1), "s")
if "--bed-only" in sys.argv: sys.exit(0)

out = P / "out/final.mp4"; out.parent.mkdir(exist_ok=True)
fc = (f"[1:a]aresample={SR},volume=1.0,asplit=2[v][vk];[2:a]aresample={SR},volume=-6dB[b];"
      f"[b][vk]sidechaincompress=threshold=0.05:ratio=3:attack=15:release=300[bd];"
      f"[v][bd]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(P / "build/video.mp4"), "-i", str(P / "build/voice.wav"), "-i", str(P / "build/bed.wav"),
                    "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
                    "-shortest", "-movflags", "+faststart", str(out)], capture_output=True, text=True)
if r.returncode: sys.exit(r.stderr)
print("final:", out)

#!/usr/bin/env python3
"""Soundtrack for natal-jepang, fully synthesized (no licensed audio): an upbeat pop groove with sleigh bells and an original bell
figure that follows the edit, plus effects on every stamp and cut. Writes build/bed.wav and mixes build/video.mp4 + voice -> out/final.mp4.

  python3 audio.py [--bed-only]      python3 audio.py --mouth   # only build/mouth.json (host's lip movement, 30 fps)
"""
import json, re, subprocess, sys, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

P = Path(__file__).resolve().parent; SR = 48000
tim = json.loads((P / "build/timings.json").read_text()); words = json.loads((P / "build/words.json").read_text())
BE = {b["id"]: b for b in tim["beats"]}; IDX = {b["id"]: i for i, b in enumerate(tim["beats"])}; DUR = tim["duration"]; N = int(SR * DUR)
def rd(p):
    with wave.open(str(p)) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768, w.getframerate()
if "--mouth" in sys.argv:
    x, sr = rd(P / "build/voice.wav"); n = int(len(x) / sr * 30) + 2; h = sr // 30; x = np.append(x, np.zeros(3 * h))
    e = np.array([np.sqrt(np.mean(x[max(0, i*h-h//2):i*h+h] ** 2) + 1e-12) for i in range(n)]); e = np.clip((e / np.percentile(e, 92) - .12) / .8, 0, 1) ** .7
    e = np.convolve(e, [.2, .6, .2], "same"); (P / "build/mouth.json").write_text(json.dumps([round(float(v), 3) for v in e])); print("mouth.json", n); sys.exit()

rng = np.random.default_rng(5)
def W(b, w, nth=0):
    h = [x["s"] for x in words if x["beat"] == IDX[b] and re.sub(r"\W", "", x["w"].lower()).startswith(w)]; assert h, (b, w); return h[nth]
S = lambda b: BE[b]["start"]; E = lambda b: BE[b]["end"]
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
flt = lambda x, f, t: sosfilt(butter(2, f, t, fs=SR, output="sos"), x)
noise = lambda t: rng.standard_normal(len(t))
dr, mu, fx = (np.zeros((N, 2)) for _ in range(3))
def add(b, s, t, g=1, pan=0):
    i = int(t * SR)
    if i < 0: s = s[-i:]; i = 0
    n = min(len(s), N - i)
    if n > 0: b[i:i+n, 0] += s[:n] * g * np.sqrt(1 - pan); b[i:i+n, 1] += s[:n] * g * np.sqrt(1 + pan)
def kick(): t = T(.32); return np.sin(2*np.pi*(48*t + 102/38*(1-np.exp(-38*t))))*np.exp(-10*t) + .2*np.exp(-400*t)
def clap(): t = T(.25); e = sum(np.where(t >= d, np.exp(-(t-d)*(90 if d < .02 else 24)), 0) for d in (0, .01, .021)); return flt(noise(t)*e, [900, 5200], "band")*.55
def hat(d=.04): t = T(d*3); return flt(noise(t)*np.exp(-t/d*2.4), 8000, "high")*.3
def saw(f, t, h=12): return sum(np.sin(2*np.pi*f*k*t)/k for k in range(1, h) if f*k < 14000)
def bass(m, d): t = T(d); x = saw(hz(m), t, 8)*.4 + np.sin(2*np.pi*hz(m)*t); return np.tanh(flt(x*np.minimum(t/.004, 1)*np.exp(-3*t)*np.minimum((d-t)/.02, 1), 650, "low")*1.4)*.55
def stab(ms, d=.4): t = T(d); return flt(sum(saw(hz(m)*(1+s), t) for m in ms for s in (-.002, .0025))/len(ms)*np.minimum(t/.003, 1)*np.exp(-7*t), 2600, "low")*.35
def pad(ms, d): t = T(d); e = np.minimum(t/.5, 1)*np.minimum((d-t)/.5, 1); return flt(sum(saw(hz(m)*(1+s), t, 8) for m in ms for s in (-.003, .003))/len(ms)*e, 1300, "low")*.3
def mallet(m, d=.5): t = T(d); f = hz(m); return (np.sin(2*np.pi*f*t)*np.exp(-8*t) + .35*np.sin(2*np.pi*3.93*f*t)*np.exp(-26*t) + .12*np.sin(2*np.pi*9.1*f*t)*np.exp(-60*t))*.34
def thud(f=80): t = T(.4); return np.sin(2*np.pi*(f*t + f*1.6/30*(1-np.exp(-30*t))))*np.exp(-11*t) + flt(noise(t)*np.exp(-45*t), 1800, "low")*.6
def whoosh(d=.4): t = T(d); x = noise(t); return (flt(x, [500, 2500], "band")*(1-t/d) + flt(x, [2000, 8000], "band")*(t/d))*np.sin(np.pi*(t/d)**2)*.3
def ting(m=96): t = T(1); return sum(np.sin(2*np.pi*hz(m)*q*t)*np.exp(-(5+3*i)*t)*g for i, (q, g) in enumerate([(1, .5), (2.01, .25), (2.76, .2), (5.4, .08)]))*.35
def popp(f=520): t = T(.12); return np.sin(2*np.pi*(f*t + f*1.2*t*t*4))*np.exp(-34*t)*.6
def coin(m=95): t = T(.5); return (np.sin(2*np.pi*hz(m)*t)*(t < .06) + np.sin(2*np.pi*hz(m+5)*t)*(t >= .06)*np.exp(-9*(t-.06)))*.22
def riser(d): t = T(d); return flt(noise(t), [900, 7000], "band")*(t/d)**2.4*.35 + np.sin(2*np.pi*(180*t+260*t*t/d))*(t/d)**2*.12
def crowd(d):   # cheering: many voices as moving formant bands
    t = T(d); x = np.zeros(len(t))
    for i in range(26): f = 240*2**rng.uniform(0, 1.5); v = np.cumsum(f*(1+.05*np.sin(2*np.pi*rng.uniform(3, 6)*t+i)))/SR; x += saw(1, v, 9)*(.5+.5*np.sin(2*np.pi*rng.uniform(.4, 1.6)*t+i*2))
    return flt(x/26 + noise(t)*.35, [600, 3600], "band")*np.minimum(t/.12, 1)*np.minimum((d-t)/.45, 1)*.55
def printer(d): t = T(d); return flt(noise(t)*(np.sin(2*np.pi*38*t) > 0), [1500, 6000], "band")*.18
def boing(): t = T(.35); return np.sin(2*np.pi*(150*t+60*np.sin(2*np.pi*9*t)/9))*np.exp(-7*t)*.5

def sleigh(g=1): t = T(.16); return sum(np.sin(2*np.pi*f*t + f) for f in (5230, 6480, 7410, 8850, 10300))*np.exp(-26*t)*.045*g + flt(noise(t)*np.exp(-40*t), 7000, "high")*.10*g
def bell(m, d=1.4): t = T(d); f = hz(m); return sum(np.sin(2*np.pi*f*q*t)*np.exp(-r*t)*g for q, g, r in ((.5, .25, 1.6), (1, .5, 2.4), (1.19, .16, 3.2), (2, .28, 4), (2.74, .12, 6), (5.4, .05, 12)))*.30
def static(d): t = T(d); return flt(noise(t), [1200, 7500], "band")*np.minimum(t/.01, 1)*np.minimum((d-t)/.03, 1)*.22
def sizzle(d): t = T(d); return flt(noise(t)*(rng.random(len(t)) > .985), 3000, "high")*np.minimum(t/.1, 1)*np.minimum((d-t)/.3, 1)*1.1
def wind(d): t = T(d); return flt(noise(t), [300, 900], "band")*(.6+.4*np.sin(2*np.pi*.35*t))*np.minimum(t/.3, 1)*np.minimum((d-t)/.5, 1)*.10
def wobble(d=.6): t = T(d); return np.sin(2*np.pi*(320*t + 40*np.sin(2*np.pi*7*t)/7))*np.exp(-3*t)*.22

BPM = 120; B = 60 / BPM; bar = 4 * B; ROOT = 43
CH = [[24, 28, 31, 38], [24, 28, 33, 36], [24, 29, 33, 40], [23, 26, 31, 38]]; PR = [0, -3, 5, 7]                         # I vi IV V, bright
SEC = [(0, 2), (W("hook", "ayam")-.08, 3), (S("bukan")-.08, 1), (W("bukan", "marketing")-.05, 3), (S("masuk")-.08, 3), (W("masuk", "waktu")-.08, 1), (S("kalkun")-.08, 2), (W("kalkun", "nggak")-.08, 1), (W("kalkun", "ayam")-.05, 2), (S("kampanye")-.08, 2), (W("kampanye", "kentucky")-.05, 3), (S("bohong")-.08, 1), (W("bohong", "dia")-.08, 2), (S("hasil")-.08, 3), (S("pelajaran")-.08, 1), (S("jawab")-.08, 2), (W("jawab", "natal")-.08, 0), (W("jawab", "apa")-.02, 3), (S("momen")-.08, 3), (S("tiru")-.08, 2), (S("tanya")-.08, 1), (W("tanya", "bisnismu"), 2), (W("tanya", "apa")-.02, 3), (DUR-1.55, 0)]
lvl = lambda t: [l for s, l in SEC if t >= s - 1e-6][-1]
TUNE = [[(0, 3), (1, 2), (1.5, 1), (2, 2), (3, 3)], [(0, 3), (.5, 3), (1, 2), (2, 0), (3, 1)], [(0, 3), (1, 1), (1.5, 2), (2, 3), (3.5, 2)], [(0, 2), (.5, 1), (1, 0), (2, 3), (3, 2)]]   # original bell figure
k = 0
while k * B < DUR:
    t = k * B; b = k // 4; q = k % 4; c = [ROOT + x for x in CH[b % 4]]; r = ROOT + PR[b % 4]; L = lvl(t)
    if L >= 2:
        add(dr, kick(), t, .85 if L == 3 or q % 2 == 0 else 0)
        if q % 2: add(dr, clap(), t, .7 if L == 3 else .45)
        add(mu, bass(r - 12, .26), t, .8); add(mu, bass(r - 12 + (12 if q == 1 else 7 if q == 2 else 0), .15), t + .75*B, .6)
        add(mu, stab(c), t + .5*B, .6 if L == 3 else .35, -.3 if q % 2 else .3)
    if L >= 1:
        for o, g in ((0, 1), (.5, .6)) + (((.25, .3), (.75, .4)) if L == 3 else ()): add(dr, sleigh(g), t + o*B, 1.1, .25)
        for o, n in TUNE[b % 4]:
            if int(o) == q: add(mu, bell(c[n] + 24), t + (o - q)*B, .5 if L > 1 else .6, .3*(-1)**(k + n))
        if L == 1 and q == 0: add(mu, pad(c, bar*1.05), t, .55)
    k += 1

H = lambda *a, **k: add(fx, *a, **k)
cuts = [S(b) - .08 for b in ("bukan", "masuk", "kalkun", "kampanye", "bohong", "hasil", "pelajaran", "jawab", "momen", "tiru", "tanya")] + [W(*x) - .08 for x in (("hook", "ayam"), ("masuk", "waktu"), ("kalkun", "nggak"), ("kampanye", "lahirlah"), ("bohong", "dia"), ("hasil", "cuma"), ("jawab", "natal"), ("momen", "tapi"), ("tiru", "tiru", 1), ("tanya", "bisnismu"))]
for c in cuts: H(whoosh(), c - .36, .42)
def stamp(t, m=96, g=1): H(thud(95), t, .5*g); H(ting(m), t, .3*g, .3)
H(wind(W("hook", "ayam")), 0, 1.0); H(ting(95), .03, .35); stamp(W("hook", "antre"), 95, .7); a = W("hook", "ayam"); H(thud(50), a+.16, 1.2); H(sizzle(1.1), a+.16, .8); stamp(a+.16, 98); stamp(W("hook", "goreng"), 100, .8)
H(whoosh(.45), S("bukan")-.06, .5); stamp(W("bukan", "kuno"), 86, .7); m = W("bukan", "marketing"); H(riser(.5), m-.5, .5); stamp(m, 100, 1.2); H(crowd(1.0), m, .4)
stamp(W("masuk", "1970"), 93, .6); H(thud(55), W("masuk", "kfc")+.12, 1.0); stamp(W("masuk", "masuk"), 96, .6); u = W("masuk", "belum"); [H(popp(420+70*i), u-.1+i*.14, .8, .4*(i-1)) for i in range(3)]; stamp(u, 86, .6); stamp(W("masuk", "tradisi"), 91, .6)
u = W("kalkun", "kalkun"); H(popp(360), u-.5, .7); H(wind(2.6), S("kalkun"), 1.0); H(popp(560), u-.2, .9); stamp(u, 93, .7); n = W("kalkun", "nggak"); H(boing(), n+.05, .8); H(wobble(.7), n+.3, .8); a = W("kalkun", "ayam"); stamp(a, 98, .9); H(sizzle(.9), a, .7)
H(whoosh(.3), S("kampanye"), .4); stamp(W("kampanye", "1974"), 95, 1.0); a = W("kampanye", "kentucky"); [H(thud(150), a-.15+i*.07, .45) for i in range(2)]; H(thud(52), a, 1.1); [H(bell(79+x), a+i*.07, .7) for i, x in enumerate((0, 4, 7, 12, 16))]; H(crowd(1.8), a+.05, .75); stamp(W("kampanye", "natal"), 100)
H(static(.42), S("bohong")-.05, 1.0); u = W("bohong", "bohong"); H(static(.12), u-.06, .9); H(thud(48), u, 1.0); stamp(u, 79, .8); H(sizzle(.8), W("bohong", "dia"), .4); n = W("bohong", "tradisi"); H(whoosh(.4), n-.3, .6); stamp(n, 91, .7); stamp(W("bohong", "barat"), 98)
a = S("hasil"); j = W("hasil", "7"); [H(thud(110+8*i), a+.1+(j+.25-a)*(i+.8)/6, .45) for i in range(6)]; [H(coin(93+int(rng.integers(0, 6))), a+.4+i*.19+rng.uniform(0, .08), .4, rng.uniform(-.7, .7)) for i in range(int((W("hasil", "cuma")-a-.5)/.19))]; H(riser(1.2), j-1.2, .6); H(thud(50), j, 1.2); stamp(j, 100, 1.2); u = W("hasil", "cuma"); [H(thud(120+15*i), u+.22+i*.16, .7) for i in range(3)]; stamp(W("hasil", "tiga"), 98, 1.1); H(crowd(1.0), W("hasil", "tiga"), .6)
u = W("pelajaran", "bukan"); H(whoosh(.5), u-.1, .7); stamp(u, 88, .7); stamp(W("pelajaran", "ayam"), 95)
u = W("jawab", "jawaban"); H(ting(103), u, .9); stamp(u, 96, .8); [H(popp(480+60*i), W("jawab", "pertanyaan")-.12+i*.08, .6, .4*(i-1)) for i in range(3)]; a = W("jawab", "apa"); r0 = W("jawab", "natal"); [H(thud(150), r0+.1+i*(a-r0-.1)/6, .35+.05*i) for i in range(6)]; H(riser(.8), a-.8, .5); H(ting(104), a, 1.0); H(thud(52), a, 1.0); [H(bell(79+x), a+i*.06, .7) for i, x in enumerate((0, 4, 7, 12, 16, 19))]; H(crowd(1.5), a+.05, .8); H(sizzle(1.2), a+.05, .7)
u = W("momen", "ditiru"); [H(popp(380+60*i), u-.42+i*.13, .8, .5*(-1)**i) for i in range(5)]; stamp(u, 93, .7); stamp(W("momen", "momen"), 98, .9); a = W("momen", "susah"); [H(thud(140), a-.45+i*.11, .3, .5*(-1)**i) for i in range(8)]; stamp(a, 91); H(boing(), W("momen", "direbut"), .8)
a = W("tiru", "bohong"); stamp(a, 84, .8); H(static(.35), S("tiru")-.05, .5); H(thud(70), a+.22, 1.1); H(whoosh(.5), a+.22, .9); t = T(.5); H(flt(noise(t)*np.exp(-9*t), [400, 3500], "band")*.6, a+.8, .7, .8); u = W("tiru", "tiru", 1); H(popp(520), u+.2, .8); stamp(W("tiru", "momen"), 100, 1.1)
[H(popp(430+55*i), W("tanya", "bisnismu")+.05+i*.13, .7, .5*(-1)**i) for i in range(5)]; stamp(W("tanya", "diingat"), 88, .6); stamp(W("tanya", "momen"), 93, .7); a = W("tanya", "apa"); stamp(a, 100, 1.3); H(crowd(1.2), a+.05, .4)
t = T(1.5); H(sum(saw(hz(m), t, 10) for m in [ROOT-12, ROOT]+[ROOT+x for x in CH[0]])/6*np.exp(-2.6*t)*np.minimum(t/.004, 1), DUR-1.55, .5); [H(bell(ROOT+x), DUR-1.55+i*.05, .8) for i, x in enumerate((36, 43, 48, 52))]

duck = np.ones(N)
for i in range(int(DUR / B)):
    a = int(i*B*SR); n = min(int(.2*SR), N-a)
    if lvl(i*B) >= 2 and n > 0: duck[a:a+n] = .4 + .6*np.linspace(0, 1, n)
mu *= duck[:, None]; t = np.arange(int(.9*SR))/SR; ir = rng.standard_normal((len(t), 2))*np.exp(-7*t)[:, None]; ir /= np.sqrt((ir**2).sum(0))
wet = np.stack([fftconvolve((mu*.5+fx*.8)[:, c], ir[:, c])[:N] for c in (0, 1)], 1)
m = np.tanh((dr*.5 + mu*.8 + fx*.75 + wet*.13)*1.05); n = int(.15*SR); m[-n:] *= np.linspace(1, 0, n)[:, None]; m = m/np.abs(m).max()*.89
with wave.open(str(P / "build/bed.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m*32767).astype(np.int16).tobytes())
print("bed.wav", round(DUR, 2)); 
if "--bed-only" in sys.argv: sys.exit()
(P / "out").mkdir(exist_ok=True)
g = "[1:a]aformat=channel_layouts=stereo,acompressor=threshold=-20dB:ratio=2.5:attack=6:release=90:makeup=1.5,asplit=2[v][k];[2:a]volume=-11dB[b];[b][k]sidechaincompress=threshold=0.035:ratio=5:attack=12:release=220[d];[v][d]amix=inputs=2:normalize=0:duration=longest"
base = ["ffmpeg", "-hide_banner", "-nostats", "-y", "-i", str(P/"build/video.mp4"), "-i", str(P/"build/voice.wav"), "-i", str(P/"build/bed.wav")]
r = subprocess.run(base + ["-filter_complex", g + ",loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json[a]", "-map", "[a]", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(r[r.rindex("{"):r.rindex("}")+1])
ln = f",loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}[a]"
subprocess.run(base + ["-filter_complex", g + ln, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-t", f"{DUR:.3f}", "-movflags", "+faststart", str(P/"out/final.mp4")], check=True, capture_output=True); print("out/final.mp4")

#!/usr/bin/env python3
"""Soundtrack for thai-fandom, fully synthesized (no licensed audio): an upbeat pop groove with mallet plucks that follows
the edit, plus effects on every stamp and cut. Writes build/bed.wav and mixes build/video.mp4 + voice -> out/final.mp4.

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

BPM = 120; B = 60 / BPM; bar = 4 * B; ROOT = 41
CH = [[24, 28, 31, 35], [24, 28, 33, 36], [24, 29, 33, 36], [23, 26, 31, 35]]; PR = [0, -3, 5, 7]
# energy per section: 0 silent, 1 sparse plucks, 2 light groove, 3 full groove
SEC = [(0, 1), (S("bukan"), 3), (S("tertarik")-.08, 1), (S("target")-.08, 3), (S("like"), 2), (S("datang"), 3), (S("pelajaran")-.08, 1), (S("kejar"), 3), (S("peduli")-.08, 0), (S("mesin")-.08, 2), (W("mesin", "mengubah"), 3), (S("terkenal")-.08, 2), (E("terkenal")-.3, 0), (W("bertahan", "community")-.05, 2), (W("bertahan", "bertahan"), 3), (S("tanya")-.08, 1), (W("tanya", "percaya"), 2), (DUR-1.55, 0)]
lvl = lambda t: [l for s, l in SEC if t >= s - 1e-6][-1]
k = 0
while k * B < DUR:
    t = k * B; b = k // 4; q = k % 4; c = [ROOT + x for x in CH[b % 4]]; r = ROOT + PR[b % 4]; L = lvl(t)
    if L >= 2:
        add(dr, kick(), t, .85 if L == 3 or q % 2 == 0 else 0)
        if q % 2: add(dr, clap(), t, .7 if L == 3 else .45)
        for o, g in ((.5, .8), (.25, .3), (.75, .35)): add(dr, hat(.05 if o == .5 else .025), t + o*B, g if L == 3 else g*.6)
        add(mu, bass(r - 12, .26), t, .8); add(mu, bass(r - 12 + (12 if q == 1 else 7 if q == 2 else 0), .15), t + .75*B, .6)
        add(mu, stab(c), t + .5*B, .7 if L == 3 else .4, -.3 if q % 2 else .3)
    if L >= 1:
        for o, n in (((0, 2), (.75, 3)), ((.5, 1), (.75, 2)), ((.25, 3), (.75, 0)), ((0, 1), (.5, 3)))[q]: add(mu, mallet(c[n] + 24), t + o*B, .55 if L > 1 else .7, .4*(-1)**(k + n))
        if L == 1 and q == 0: add(mu, pad(c, bar*1.05), t, .55)
    k += 1

H = lambda *a, **k: add(fx, *a, **k)
cuts = [S(b) - .08 for b in ("bukan", "thailand", "duo", "hasil", "tertarik", "target", "like", "datang", "pelajaran", "kejar", "peduli", "mesin", "terkenal", "tanya")] + [W("bukan", "tapi")-.08, W("duo", "mempromosikan")-.08, W("datang", "melakukan")-.08, W("datang", "bahkan")-.08, W("tanya", "kamu")-.08]
for c in cuts: H(whoosh(), c - .36, .42)
def stamp(t, m=96, g=1): H(thud(95), t, .5*g); H(ting(m), t, .3*g, .3)
H(thud(55), .5, .6); H(ting(88), .5, .22)                                                         # restaurant lands on the globe
stamp(W("hook", "trending")); stamp(W("hook", "sedunia"), 98); [H(popp(420+50*i), W("hook", "trending")-.05+i*.07, .28, .5*(-1)**i) for i in range(11)]
c = S("bukan"); [H(thud(f), c+d, .7) for d, f in ((.18, 65), (.38, 100), (.5, 110))]; stamp(W("bukan", "makanan"))
H(crowd(1.9), W("bukan", "tapi")-.05, .9); stamp(W("bukan", "fans"), 100)
t = T(1.1); H(flt(saw(1, np.cumsum(70+60*np.exp(-t*1.2)+8*np.sin(2*np.pi*13*t))/SR, 14), 900, "low")*np.minimum(t/.05, 1)*np.minimum((1.1-t)/.4, 1)*.35, S("thailand")-.05); [H(coin(84), S("thailand")+.75+d, .7) for d in (0, .16)]; stamp(W("thailand", "thailand"))
for w, m in (("pond", 93), ("phuwin", 98)): stamp(W("duo", w), m, 1.3); H(whoosh(.3), W("duo", w)-.3, .7); H(crowd(1.1), W("duo", w)+.02, .5)
stamp(W("duo", "thai"), 96, 1.2)
n1 = W("hasil", "nomor"); a = S("hasil")+.67; [H(popp(300+90*i), a+(n1+.1-a)*(i/6), .7) for i in range(6)]; H(thud(55), n1+.15, 1.1); [H(mallet(77+x), n1+.15+i*.06, 1.0) for i, x in enumerate((0, 4, 7, 12, 16, 19))]; H(crowd(1.7), n1+.15, .8)
stamp(W("tertarik", "bukan"), 91); j = W("target", "80"); a = S("target")
[H(thud(110+8*i), a+.1+(j+.25-a)*(i+.8)/6, .45) for i in range(6)]; [H(coin(93+int(rng.integers(0, 6))), a+.5+i*.19+rng.uniform(0, .08), .4, rng.uniform(-.7, .7)) for i in range(int((E("target")-a-.6)/.19))]; H(riser(1.2), j-1.2, .6); H(thud(50), j, 1.2); stamp(j, 100, 1.2)
H(popp(560), W("like", "like")-.05, 1.2); H(popp(440), W("like", "komentar")-.05, 1.2); [H(popp(700+40*(i % 4)), S("like")+.3+i*.14, .22, .5*(-1)**i) for i in range(12)]; t = T(.4); H(np.sin(2*np.pi*(700*t-700*t*t))*np.exp(-4*t)*.25, E("like")-.35)
stamp(W("datang", "datang"), 93); b = W("datang", "pembelian"); stamp(b, 95); H(printer(.6), b-.05, 1.0); [H(coin(98), b+.62, 1.2)]; m = W("datang", "bertemu"); stamp(m, 98); H(crowd(1.6), m, .7); [H(mallet(82+x), m+i*.07, .8) for i, x in enumerate((0, 4, 7, 11, 14))]
m = W("pelajaran", "mahal"); H(thud(60), m, 1.1); H(coin(100), m, 1.5); H(ting(100), m, .6)
[H(thud(120), S("kejar")+i*np.pi/12, .28, .3*(-1)**i) for i in range(int((E("kejar")-S("kejar"))/(np.pi/12)))]; stamp(W("kejar", "followers"), 90)
t = T(1.6); H(flt(noise(t), [250, 900], "band")*np.sin(np.pi*t/1.6)*.16, S("peduli")); q = W("peduli", "peduli"); stamp(W("peduli", "belum"), 84, .7); H(boing(), q, .6); H(thud(130), q+.38, .7); H(thud(120), q+.58, .7)
u = W("mesin", "mengubah"); d = E("mesin")-u; t = T(d); H(flt(saw(1, np.cumsum(np.minimum(55+50*t, 95))/SR, 12), 700, "low")*(.6+.4*np.sin(2*np.pi*11*t))*np.minimum(t/.3, 1)*np.minimum((d-t)/.2, 1)*.22, u); [H(popp(620+60*(i % 5)), S("mesin")+.6+i*.24, .3, .5*(-1)**i) for i in range(14)]; [H(hat(.03), u+i*.125, .8, -.4) for i in range(int(d/.125))]
stamp(W("mesin", "komunitas"), 91); stamp(W("mesin", "perhatian"), 93); q = W("mesin", "tindakan"); H(riser(1.0), q-1.0, .7); stamp(q, 100, 1.3); [H(coin(94+i % 5), q+.05+i*.1, .5, .5*(-1)**i) for i in range(10)]
for i in range(4): H(thud(140), S("terkenal")+.0+i*.08, .5); H(ting(80), S("terkenal")+i*.08, .15)
H(crowd(E("terkenal")-S("terkenal")-.2), S("terkenal")+.1, .6); stamp(W("terkenal", "terkenal"), 98); H(thud(45), E("terkenal")-.3, 1.1)
stamp(W("bertahan", "community"), 88); H(crowd(1.6), W("bertahan", "bertahan"), .6); stamp(W("bertahan", "bertahan"), 98, 1.2)
stamp(W("tanya", "followers"), 84, .8); stamp(W("tanya", "atau"), 88, .6); stamp(W("tanya", "percaya"), 100, 1.2); H(crowd(1.4), W("tanya", "percaya")+.1, .45); [H(thud(150), DUR-1.55+i*.06, .3) for i in range(8)]
t = T(1.5); H(sum(saw(hz(m), t, 10) for m in [ROOT-12, ROOT]+[ROOT+x for x in CH[0]])/6*np.exp(-2.6*t)*np.minimum(t/.004, 1), DUR-1.55, .6); H(ting(ROOT+55), DUR-1.55, .7)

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

"""Fix Diet Mulai Besok — mix. Everything synthesized (numpy, no samples).
A cocky march for the vow, a record scratch when breakfast appears, an "aah" choir and harp for the holy light, tip-toe pizzicato for "just one",
a fast kitchen-party tune for the feast, near-silence for the excuse, then the party again for the prank."""
import os, re, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR, instruments, voices(), bus())
from sfx import click, step, thump   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {m.group(1): float(m.group(2)) for m in re.finditer(r"\{ id: '(\w+)', t0: ([\d.]+) \}", open(os.path.join(HERE, 'timeline.js')).read())}
_tl = open(os.path.join(HERE, 'timeline.js')).read(); _tb = _tl[_tl.index('export const T = {'):]; _tb = _tb[:_tb.index('};')]
T = {m.group(1): float(m.group(2)) for m in re.finditer(r"(\w+): ([\d.]+)", _tb)}
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2))
r2 = np.random.default_rng(12)
def nzd(d): return r2.standard_normal(len(t_(d)))
def swell(d, a=.25, r=.35): x = t_(d); return np.minimum(1, x / max(a, 1e-3)) * np.minimum(1, np.maximum(0, (d - x) / max(r, 1e-3)))
def verb(x, d=1.6, tau=.45, wet=.35):
    ir = nzd(d) * np.exp(-t_(d) / tau); ir[0] = 0; y = fftconvolve(x, ir)[:len(x) + int(d * SR)]
    out = np.zeros(len(y)); out[:len(x)] = x * (1 - wet); return out + norm(y) * np.abs(x).max() * wet
def cutoff(buf, t, fade=.02, t_end=None):   # silence a buffer from t (to t_end) with a tiny fade so it doesn't click
    a = int(t * SR); f = int(fade * SR); b = N if t_end is None else int(t_end * SR); buf[a:a + f] *= np.linspace(1, 0, f)[:, None]; buf[a + f:b] = 0
def addst(buf, x, t0, g):   # add a stereo clip
    a = int(t0 * SR); n = min(len(x), N - a); buf[a:a + n] += x[:n] * g
def seg_amb(s0, s1, x, g):
    a = int(s0 * SR); b = min(int(s1 * SR), a + len(x)); amb[a:b] += x[:b - a] * g

# —————————— instruments ——————————
def saw(f, d, n=24):
    tt = t_(d); return sum(np.sin(2 * np.pi * f * k * tt + k) / k for k in range(1, n) if f * k < SR * .45)
def brass(ps, d, vel=.7, bright=1800, att=.06):
    tt = t_(d + .4); y = np.zeros(len(tt))
    for p in ps:
        for dt in (-.003, .003): y += saw(hz(p) * (1 + dt), d + .4)
    e = np.minimum(1, tt / att) * np.where(tt > d, np.exp(-(tt - d) / .18), 1)
    return norm(lp(y, bright * 1.6) * .6 + lp(y, bright * .5) * .4) * e * vel
def drone(p, d, vel=.6, cut=320):
    tt = t_(d); y = saw(hz(p), d) + .6 * saw(hz(p) * 1.003, d) + .5 * np.sin(2 * np.pi * hz(p) / 2 * tt)
    return norm(lp(y, cut)) * swell(d, min(2, d * .4), .6) * vel
def taiko(f=72, d=.9, vel=1.0):
    tt = t_(d); fr = f * (1 + 1.2 * np.exp(-tt / .03)); y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / .28)
    return norm(y + lp(nzd(d), 900) * np.exp(-tt / .04) * .5) * vel
def kick(vel=1.0):
    d = .35; tt = t_(d); fr = 50 + 110 * np.exp(-tt / .035); y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / .13)
    return norm(y + hp(nzd(d), 3000) * np.exp(-tt / .004) * .3) * vel
def clap(vel=.8):
    d = .25; y = np.zeros(len(t_(d)))
    for o in (0, .011, .023): s = int(o * SR); n = bp(nzd(.2), 900, 3200) * env_exp(.2, .03); y[s:s + len(n)] += n[:len(y) - s]
    return norm(y) * vel
def hat(vel=.4): d = .06; return norm(hp(nzd(d), 7000) * env_exp(d, .012)) * vel
def shaker(vel=.3): d = .09; return norm(bp(nzd(d), 4000, 9000) * np.sin(np.pi * t_(d) / d) ** 2) * vel
def cymbal(d=2.2, vel=.8): tt = t_(d); return norm(hp(nzd(d), 4500) * np.exp(-tt / .7) + bp(nzd(d), 2500, 6000) * np.exp(-tt / .25) * .5) * vel
def riser(d, lo=300, hi=5000, vel=.6):
    tt = t_(d); out = np.zeros(len(tt)); n = nzd(d)
    for i in range(0, len(n), 960):
        j = min(len(n), i + 960); f = lo * (hi / lo) ** (i / len(n)); out[i:j] = bp(n[max(0, i - 4000):j], f * .7, min(f * 1.4, 20000))[-(j - i):]
    return norm(out * (tt / d) ** 2) * vel
def subdrop(d=2.6, vel=1.0):
    tt = t_(d); fr = 28 + 60 * np.exp(-tt / .35); return norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / .9)) * vel
def piano(p, d=4.0, vel=.7):
    f = hz(p); tt = t_(d); y = np.zeros(len(tt))
    for k, a in [(1, 1), (2, .55), (3, .3), (4, .18), (5, .1), (6, .06)]:
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        for dt in (-.0008, .0008): y += a * np.sin(2 * np.pi * fk * (1 + dt) * tt) * np.exp(-tt / (2.2 / k ** .7))
    ham = bp(nzd(.03), 800, 5000) * env_exp(.03, .006); y[:len(ham)] += ham * .3
    return norm(y * np.minimum(1, tt / .003)) * vel
def pizz(p, vel=.7): return pl('upright_bass_pizz', p, None, vel)
def choir(ps, d, vel=.5):   # 'aah' pad: formant-filtered saws
    tt = t_(d); y = np.zeros(len(tt))
    for p in ps:
        for dt in (-.004, 0, .004): y += saw(hz(p) * (1 + dt), d, 18) * (1 + .02 * np.sin(2 * np.pi * 5.5 * tt + dt * 900))
    v = sum(bp(y, f / 1.18, f * 1.18) * a for f, a in [(800, 1), (1150, .7), (2900, .25)])
    return norm(v) * swell(d, .5, .6) * vel
def wahwah(vel=.6):   # sad trombone: four falling notes, the last one wobbling
    out = []
    for p, d in [('A#3', .35), ('A3', .35), ('G#3', .35), ('G3', 1.1)]:
        tt = t_(d); f = hz(p) * (1 + (.02 * np.sin(2 * np.pi * 6 * tt) * (tt / d) if d > 1 else 0))
        y = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k ** 1.2 for k in range(1, 10)); w = .3 + .7 * np.sin(np.pi * tt / d) ** .5
        out.append(lp(y, 1400) * w)
    return norm(np.concatenate(out)) * vel

# —————————— foley helpers ——————————
def thunder(d=3.0):
    tt = t_(d); y = lp(nzd(d), 180) * np.exp(-tt / 1.0) + bp(nzd(d), 200, 900) * np.exp(-tt / .25) * (np.random.default_rng(5).random(len(tt)) > .4) * .6
    return norm(y * np.minimum(1, tt / .03))
def rain(d): return np.stack([norm(bp(nzd(d), 1500, 8000) * .6 + lp(nzd(d), 600) * .3) for _ in range(2)], 1)
def stampthunk(): d = .5; tt = t_(d); return norm(lp(taiko(110, d), 900) + hp(nzd(d), 2500) * np.exp(-tt / .006) * .5)
def boxtap(): d = .12; tt = t_(d); return norm(bp(nzd(d), 300, 1800) * np.exp(-tt / .025) + np.sin(2 * np.pi * 190 * tt) * np.exp(-tt / .03) * .5)
def tick(v=1.0): d = .03; tt = t_(d); return norm(bp(nzd(d), 2500, 7000) * np.exp(-tt / .004)) * v
def chug(d, rate=24):
    tt = t_(d); y = lp(nzd(d), 300) * (.4 + .6 * np.abs(np.sin(np.pi * rate * tt)) ** 4) + np.sin(2 * np.pi * rate * 2 * tt) * .3
    return norm(y)
def cough():
    d = .5; tt = t_(d); return norm(lp(nzd(d), 700) * np.exp(-tt / .06) + np.sin(2 * np.pi * 60 * tt) * np.exp(-tt / .1) * .8 + hp(nzd(d), 2000) * np.exp(-tt / .01) * .6)
def ping(f=1318.5): return ding(f, .5) * .9 + np.pad(ding(f * 1.5, .5), (int(.08 * SR), 0))[:len(t_(.5))] * .7
def popsnd(f=600): d = .09; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * np.exp(-tt / .01))) / SR) * np.exp(-tt / .025))
def crackle(d, density=.02):
    y = hp(nzd(d), 2500) * (r2.random(len(t_(d))) < density); return norm(lp(y, 9000) + bp(nzd(d), 3000, 8000) * .05)
def scrape(d=.6): tt = t_(d); return norm(bp(nzd(d), 1800, 6000) * np.sin(np.pi * tt / d) * (1 + .5 * np.sin(2 * np.pi * 30 * tt)) + sum(np.sin(2 * np.pi * f * tt) * .05 for f in (2100, 3300)))
def gasp(d=.7):
    y = np.zeros(len(t_(d)))
    for k in range(5):
        dd = r2.uniform(.25, .45); s = int(r2.uniform(0, .15) * SR); x = t_(dd); w = bp(nzd(dd), r2.uniform(700, 1100), r2.uniform(1800, 3000)) * np.sin(np.pi * x / dd) ** 2
        y[s:s + len(w)] += w[:len(y) - s]
    return norm(y)
def scribble(d):
    tt = t_(d); return norm(bp(nzd(d), 2500, 7000) * (.3 + .7 * np.abs(np.sin(2 * np.pi * 7 * tt + 3 * np.sin(2 * np.pi * 1.3 * tt)))) ** 1)
def printer(d=.5): tt = t_(d); return norm(bp(nzd(d), 600, 3000) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 40 * tt))) * .5 + np.sin(2 * np.pi * 220 * tt) * .2)
def chime(): return np.concatenate([ding(1046.5, .45), ding(830.6, 1.0)])
def murmur(d):
    out = np.zeros((len(t_(d)), 2)); tt = t_(d)
    for c in range(2):
        y = sum(bp(nzd(d), f0, f1) * a * (.7 + .3 * np.sin(2 * np.pi * tt * (.21 + .07 * c + f0 / 7000) + c)) for f0, f1, a in [(250, 700, 1), (600, 1500, .8), (1400, 3000, .4)])
        out[:, c] = norm(y)
    return out
def roomtone(d, lo=60, hi=500): return np.stack([norm(bp(nzd(d), lo, hi)) for _ in range(2)], 1)

def jetroar(d, seed=0):   # thruster roar: band noise + a low rumble + a faint whine, stereo
    tt = t_(d); out = np.zeros((len(tt), 2))
    for c in range(2):
        y = bp(nzd(d), 250, 2600) * .7 + lp(nzd(d), 160) * .9 + .12 * np.sin(2 * np.pi * (1650 + 30 * c) * tt + c)
        out[:, c] = norm(y * (1 + .08 * np.sin(2 * np.pi * (7.3 + c) * tt)))
    return out
def whinedown(d=.7, f0=1650, f1=180):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); y = np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return norm(y + bp(nzd(d), 300, 2000) * .4) * np.exp(-tt / (d * .5))
def whineup(d=1.0, f0=200, f1=1650):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) + bp(nzd(d), 400, 3000) * .3) * (tt / d) ** 1.5
def errbuzz(d=.55):
    tt = t_(d); y = np.sign(np.sin(2 * np.pi * 140 * tt)) + .5 * np.sign(np.sin(2 * np.pi * 147 * tt)); return norm(lp(y, 3500)) * swell(d, .01, .05)
def beep(f=880, d=.12): tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) + .2 * np.sign(np.sin(2 * np.pi * f * tt))) * swell(d, .005, .02)
def zapsnd(d=.6):
    tt = t_(d); y = hp(nzd(d), 1500) * (r2.random(len(tt)) < .12) + bp(nzd(d), 2000, 7000) * .4 + np.sign(np.sin(2 * np.pi * 120 * tt)) * .3
    return norm(y * np.exp(-tt / .18) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 23 * tt))))
def slap(): d = .18; tt = t_(d); return norm(bp(nzd(d), 400, 4000) * np.exp(-tt / .02) + np.sin(2 * np.pi * 150 * tt) * np.exp(-tt / .03) * .4)
def keys(d, rate=9.0):   # keyboard: irregular soft clicks
    y = np.zeros(len(t_(d))); t = 0.0
    while t < d - .05:
        k = click(r2.uniform(1.6, 2.6), r2.uniform(.25, .5)); s = int(t * SR); n = min(len(k), len(y) - s); y[s:s + n] += k[:n]
        t += r2.exponential(1 / rate) + .03
    return y
def proj_click(): d = .08; tt = t_(d); return norm(bp(nzd(d), 1200, 6000) * np.exp(-tt / .006) + np.sin(2 * np.pi * 900 * tt) * np.exp(-tt / .01) * .3)
def phonebeep(): return np.concatenate([beep(1209, .09), np.zeros(int(.06 * SR)), beep(941, .09), np.zeros(int(.06 * SR)), beep(1336, .09)])
def ringback(d=1.0): tt = t_(d); return norm(np.sin(2 * np.pi * 440 * tt) + np.sin(2 * np.pi * 480 * tt)) * swell(d, .02, .02)

# —————————— recruit foley ——————————
def creak(d=.7): tt = t_(d); f = 180 + 60 * np.sin(2 * np.pi * 1.3 * tt); return norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 23 * tt))), 300, 2500)) * swell(d, .05, .15)
def recscratch(d=.45):
    tt = t_(d); f = 900 * np.exp(-tt / .12) + 120; y = np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + bp(nzd(d), 600, 5000) * (.6 + .4 * np.sin(2 * np.pi * 38 * tt))
    return norm(y) * swell(d, .005, .05)
def cricket(d=1.4):
    tt = t_(d); env = (np.sin(2 * np.pi * 3.2 * tt) > .2) * (np.sin(2 * np.pi * 30 * tt) > 0); return norm(np.sin(2 * np.pi * 4600 * tt) * env * swell(d, .05, .2))
def sparkle(n=7, base=('C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C8')):
    y = np.zeros(int(1.6 * SR))
    for i, p in enumerate(base[:n]): x = glock(p, .9, .5); s = int(i * .06 * SR); k = min(len(x), len(y) - s); y[s:s + k] += x[:k]
    return norm(y)
def paperflip(): d = .3; tt = t_(d); return norm(bp(nzd(d), 1500, 7000) * np.sin(np.pi * tt / d) ** 2 * (1 + .5 * np.sin(2 * np.pi * 40 * tt)))
def shing(): d = 1.2; tt = t_(d); return norm(sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / dd) for f, dd in [(2400, .5), (3610, .35), (5230, .2)]) + hp(nzd(d), 5000) * np.exp(-tt / .05))
def sendsnd(): return np.concatenate([whoosh(.18, 800, 5000) * .6, popsnd(900)])
def magic(d=1.6):
    tt = t_(d); y = sum(np.sin(2 * np.pi * f * (1 + .3 * tt / d) * tt + i) * (.5 + .5 * np.sin(2 * np.pi * (6 + i) * tt)) for i, f in enumerate([1320, 1760, 2217, 2637]))
    return norm(y * swell(d, .2, .6) + hp(nzd(d), 6000) * .2 * swell(d, .1, .6))
def heavydoor(): d = 1.4; tt = t_(d); f = 90 + 40 * tt; return norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 120, 1600) * swell(d, .1, .3) + lp(nzd(d), 200) * np.exp(-tt / .5) * .6)
def switch(): return click(2.4, .7)

# —————————— parkir foley ——————————
def whistle(d=.62):   # pea whistle: ~3 kHz tone chopped by the rattling pea + breath
    tt = t_(d); pea = .5 + .5 * np.sign(np.sin(2 * np.pi * 38 * tt)) * .9; pea = lp(pea, 300); f = 2950 * (1 + .025 * np.sin(2 * np.pi * 38 * tt)) * (1 - .12 * np.exp(-tt / .02))
    y = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .35 * np.sin(2 * np.pi * np.cumsum(f * 1.52) / SR) + .15 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * (.25 + .75 * pea) + bp(nzd(d), 2200, 7000) * .22
    return norm(y) * swell(d, .012, .07)
def scooter(d=.9):   # starter whirr, then a small single catching
    tt = t_(d); st = bp(np.sign(np.sin(2 * np.pi * 62 * tt)) + nzd(d) * .5, 300, 3500) * (tt < .32); ph = np.cumsum(np.where(tt < .32, 0, 34 + 26 * np.exp(-(tt - .32).clip(0) / .15))) / SR
    en = lp(np.sign(np.sin(2 * np.pi * ph)) + .5 * np.sin(4 * np.pi * ph) + nzd(d) * .25, 900) * (tt >= .32); return norm(norm(st) * .5 + norm(en)) * swell(d, .01, .2)
def carstart(d=3.0):
    tt = t_(d); st = bp(nzd(d) + np.sign(np.sin(2 * np.pi * 21 * tt)) * 2, 150, 2500) * (tt < .55); ph = np.cumsum(27 + 25 * np.exp(-(tt - .55).clip(0) / .25)) / SR; en = lp(np.sign(np.sin(2 * np.pi * ph)) + np.sin(np.pi * 2 * ph) + nzd(d) * .3, 260) * (tt >= .55)
    return norm(norm(st) * .45 + norm(en) * .9) * swell(d, .02, .8)
def meow(d=.75):
    tt = t_(d); u = tt / d; f = 520 + 330 * np.sin(np.pi * u ** .7) - 120 * u; y = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k ** .9 for k in range(1, 12))
    F = 900 + 1100 * np.sin(np.pi * u); a = bp(y, 700, 1500) * (1 - np.sin(np.pi * u)) + bp(y, 1400, 3200) * np.sin(np.pi * u) + lp(y, 800) * .3; return norm(a) * swell(d, .08, .25)
def static(d): return np.stack([norm(bp(nzd(d), 900, 9000) * (.8 + .2 * np.sign(np.sin(2 * np.pi * 50 * t_(d)))) + lp(nzd(d), 300) * .4) for _ in range(2)], 1) * swell(d, .004, .01)[:, None]
def coin(f=3100): d = .5; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / x) for r, a, x in [(1, 1, .12), (1.47, .7, .09), (2.09, .5, .06)]))
def clunk(): d = .5; tt = t_(d); return norm(bp(nzd(d), 300, 2500) * np.exp(-tt / .012) + np.sin(2 * np.pi * 95 * tt) * np.exp(-tt / .09) + .15 * np.sin(2 * np.pi * 100 * tt) * np.exp(-tt / .2))
def cloth(d=.4): tt = t_(d); return norm(bp(nzd(d), 500, 5000) * np.sin(np.pi * tt / d) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 17 * tt)))
def birds(d):
    y = np.zeros(len(t_(d))); t = .1
    while t < d - .4:
        for k in range(int(r2.integers(2, 5))):
            dd = .09; x = t_(dd); f = r2.uniform(3200, 4800); c = np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.sin(np.pi * x / dd))) / SR) * np.sin(np.pi * x / dd) ** 2; s = int((t + k * .12) * SR); n = min(len(c), len(y) - s)
            if n > 0: y[s:s + n] += c[:n]
        t += r2.uniform(.6, 1.3)
    return norm(y)
def heartbeat(v=1.): x = taiko(46, .5, v); y = np.zeros(int(.8 * SR)); y[:len(x)] += x; s = int(.24 * SR); n = min(len(x), len(y) - s); y[s:s + n] += x[:n] * .6; return lp(y, 300)

# —————————— koperasi foley ——————————
def goatbleat(d=.85):
    tt = t_(d); f = 430 * (1 + .05 * np.sign(np.sin(2 * np.pi * 9.5 * tt))) * (1 - .12 * tt / d); y = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k ** .7 for k in range(1, 14))
    return norm((bp(y, 600, 1300) + .7 * bp(y, 1700, 2900) + .3 * lp(y, 600)) * (.55 + .45 * np.abs(np.sin(2 * np.pi * 9.5 * tt)))) * swell(d, .05, .2)
def glitchsnd(d=.5):
    y = np.zeros(len(t_(d))); s = 0
    while s < len(y) - 200: n = int(r2.uniform(.012, .05) * SR); x = np.arange(min(n, len(y) - s)) / SR; f = r2.choice([180, 420, 900, 1700, 3100]); y[s:s + len(x)] = (np.sign(np.sin(2 * np.pi * f * x)) * .6 + r2.standard_normal(len(x)) * .4) * r2.choice([0, .5, 1]); s += n
    return norm(lp(y, 7000))
def fans(d): tt = t_(d); return np.stack([norm(bp(nzd(d), 250, 1800) + .4 * np.sin(2 * np.pi * (182 + 3 * c) * tt) + .2 * np.sin(2 * np.pi * 546 * tt)) for c in range(2)], 1) * swell(d, .4, .3)[:, None]
def cluck(): d = .16; tt = t_(d); f = 700 + 500 * np.exp(-tt / .03); y = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in range(1, 7)); return norm(bp(y, 600, 3000)) * swell(d, .008, .09)
def rip(): d = .4; tt = t_(d); return norm(bp(nzd(d), 1500, 8000) * (.3 + .7 * (r2.random(len(tt)) < .3)) * swell(d, .02, .12))
def pour(d): tt = t_(d); return norm(hp(nzd(d), 3500) * (r2.random(len(tt)) < .18)) * swell(d, .15, .4)
def truck(d): tt = t_(d); return norm(lp(np.sign(np.sin(2 * np.pi * 31 * tt)) + np.sin(2 * np.pi * 62 * tt) + nzd(d) * .4, 330)) * swell(d, .1, .7)

# —————————— gamelan: inharmonic bars and gongs in a pelog-like scale ——————————
S = CUT
PEL = [0, 125, 270, 540, 675, 790, 945]
def pel(n, o=0): return 294.0 * 2 ** ((PEL[(n - 1) % 7] + 1200 * ((n - 1) // 7 + o)) / 1200)
def bar_(f, d=1.6, vel=.7, tau=.5):
    tt = t_(d); y = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / (tau * k)) for r, a, k in [(1, 1, 1), (1.004, .5, 1), (2.76, .32, .4), (5.4, .14, .16), (8.93, .05, .07)])
    L = int(.012 * SR); y[:L] += bp(nzd(d)[:L], 1200, 5000) * np.exp(-tt[:L] / .002) * .35; return norm(y) * vel
def bonang(f, vel=.6): d = 1.0; tt = t_(d); y = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / k) for r, a, k in [(1, 1, .32), (1.52, .4, .16), (2.0, .35, .2), (3.46, .2, .09)]); return norm(y) * vel
def gong(f=62, d=5.0, vel=1.0):
    tt = t_(d); b = 1 + .012 * np.exp(-tt / .12); ph = 2 * np.pi * np.cumsum(f * b) / SR
    y = sum(a * np.sin(ph * r + i) * np.exp(-tt / k) for i, (r, a, k) in enumerate([(1, 1, 2.0), (1.018, .7, 2.0), (2.0, .55, 1.2), (2.03, .3, 1.0), (2.71, .3, .7), (3.9, .2, .45), (5.3, .12, .25)])); return norm(y * np.minimum(1, tt / .012)) * vel
def cut2(m, s0, s1, gain, fade=.04):
    a, b = int(s0 * SR), int(s1 * SR); m[b:] = 0; f = int(fade * SR); m[b - f:b] *= np.linspace(1, 0, f)[:, None]; return m * db(gain)
MEL = [6, 5, 3, 2, 3, 5, 6, 5, 3, 2, 1, 2, 3, 5, 3, 2]
def gamelan(s0, s1, gain=0, full=2, step_=.3, end_at=None, fade=.04):   # end_at: align the cycle so its first beat falls exactly there (loop)
    m = np.zeros((N, 2)); k = 0; t = s0
    if end_at is not None: n = int(np.ceil((end_at - s0) / step_ - 1e-6)); k = -n % 32; t = end_at - n * step_
    while t < s1 - .03:
        if t >= s0 - .05:
            j = (k // 2) % 16
            if k % 2 == 0: add(m, bar_(pel(MEL[j]), 1.8, .6), max(t, 0), db(-15), -.2)
            if full > 0: add(m, bonang(pel(MEL[(j + (k % 2)) % 16], 1), .5), max(t, 0), db(-21), (.35, -.1)[k % 2])
            if full > 1 and k % 8 == 0: add(m, bar_(pel(MEL[j], -1), 2.6, .7, .9), max(t, 0), db(-15), .1)
            if k % 16 == 0: add(m, gong(98, 3.5, .7), max(t, 0), db(-17), 0)
            if full > 0 and k % 4 == 2: add(m, lp(taiko(130, .35, .5), 1400), max(t, 0), db(-22), 0)
        t += step_; k += 1
    return cut2(m, s0, min(s1, DUR), gain, fade)
# —————————— party tune: bouncing hand drums, bass, organ stabs, a reedy lead ——————————
def dut(): d = .32; tt = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(88 * (1 + .55 * np.exp(-((tt - .1) / .06) ** 2))) / SR) * np.exp(-tt / .12))
def tak(): d = .1; tt = t_(d); return norm(bp(nzd(d), 900, 5000) * np.exp(-tt / .014) + np.sin(2 * np.pi * 420 * tt) * np.exp(-tt / .02))
def reed(p, d, vel=.6): tt = t_(d); f = hz(p) * (1 + .006 * np.sin(2 * np.pi * 5.6 * tt) * np.minimum(1, tt / .15)); return norm(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + np.sin(2 * np.pi * np.cumsum(f) / SR), 3200)) * swell(d, .02, .06) * vel
def party(s0, s1, gain=0, bpm=138, phase=0):
    bt = 60 / bpm / 2; ch = [['D4', 'F4', 'A4'], ['A3', 'C#4', 'E4'], ['A3', 'C#4', 'E4'], ['D4', 'F4', 'A4']]; bs = [('D2', 'A2'), ('A1', 'E2'), ('A1', 'E2'), ('D2', 'A2')]; m = np.zeros((N, 2)); t = s0; k = phase
    ld = ['A5', None, 'A5', 'A#5', 'A5', 'G5', 'F5', None, 'E5', None, 'F5', 'G5', 'E5', None, None, None, 'G5', None, 'G5', 'A5', 'G5', 'F5', 'E5', None, 'F5', 'E5', 'D5', None, 'D5', None, None, None]
    while t < s1 - .03:
        b = (k // 8) % 4; q = k % 8
        if q in (0, 3, 6): add(m, dut(), t, db(-11), 0)
        if q in (1, 2, 4, 5, 7): add(m, tak(), t, db(-20 if q in (1, 5) else -16), .2)
        if q in (0, 4): add(m, kick(.8), t, db(-16), 0)
        if q in (0, 3, 4, 7): add(m, pizz(bs[b][q in (3, 7)], .8), t, db(-9), 0)
        if q in (2, 6): add(m, brass(ch[b], .09, .5, 2200, .005), t, db(-19), -.3)
        add(m, shaker(.35), t, db(-27), .4)
        if ld[k % 32]: add(m, reed(ld[k % 32], bt * (1.8 if ld[(k + 1) % 32] is None else .95)), t, db(-18), .1)
        t += bt; k += 1
    return cut2(m, s0, s1, gain)

def crunch(v=1.0):   # one crisp bite: a burst of tiny snaps
    d = .22; tt = t_(d); y = np.zeros(len(tt))
    for k in range(26):
        s = int(abs(r2.normal(.03, .045)) * SR); L = int(.006 * SR); y[s:s + L] += (r2.standard_normal(L) * np.exp(-np.arange(L) / (.0011 * SR)) * r2.uniform(.4, 1))[:max(0, len(y) - s)]
    return norm(bp(y, 900, 9000) + .5 * bp(y, 300, 1200)) * v
def snore(d=1.1): tt = t_(d); f = 62 + 10 * np.sin(np.pi * tt / d); return norm(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (.4 + .6 * np.abs(np.sin(2 * np.pi * 21 * tt))) + nzd(d) * .5, 620)) * np.sin(np.pi * tt / d) ** 1.5
def bell(d): tt = t_(d); y = sum(a * np.sin(2 * np.pi * f * tt + i) for i, (f, a) in enumerate([(2090, 1), (2630, .8), (3370, .5), (5200, .3)])); return norm(y * (.35 + .65 * np.abs(np.sin(2 * np.pi * 14 * tt)) ** .5) + hp(nzd(d), 5000) * .06) * swell(d, .01, .05)
def siren(d=1.5): tt = t_(d); f = 720 + 260 * np.sin(2 * np.pi * 1.35 * tt - 1.2); return norm(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 2600)) * swell(d, .05, .5)
def hornblow(d=.7): tt = t_(d); return norm(sum(lp(np.sign(np.sin(2 * np.pi * f * tt)), 3200) for f in (349, 440, 523))) * swell(d, .02, .15)
def march(s0, s1, gain=0, bpm=116):   # a cocky little march: pizz bass, clap, plucky tune
    m = np.zeros((N, 2)); bt = 60 / bpm / 2; tune = ['C5', None, 'E5', 'G5', None, 'E5', 'C5', None, 'D5', None, 'F5', 'A5', 'G5', None, None, None]; bs = ['C2', 'G2', 'C2', 'G2', 'D2', 'A2', 'G2', 'B2']; t, k = s0, 0
    while t < s1 - .02:
        if k % 2 == 0: add(m, pizz(bs[(k // 2) % 8], .8), t, db(-9), 0)
        else: add(m, clap(.6), t, db(-24), .2)
        if tune[k % 16]: add(m, pl('kalimba', tune[k % 16], None, .7), t, db(-13), .15); add(m, marimba(tune[k % 16][0] + '4', .2, .6), t, db(-16), -.2)
        if k % 4 == 0: add(m, kick(.7), t, db(-17), 0)
        add(m, shaker(.25), t, db(-28), .35); t += bt; k += 1
    return cut2(m, s0, s1, gain)
def rng_t(a, b, st): return np.arange(a, b, st)

mus += march(.0, T['umpet'] + .3, 0); mus += march(S['kulkas'] + .35, T['slam'] - .05, -2); mus += march(T['slam'] + .3, T['brosur'], 0)
add(mus, wahwah(.6), T['brosur'] + .75, db(-13), 0)
# morning: sleepy celesta, then the hero's fanfare
for i, n in enumerate(('G5', 'E5', 'C5')): add(mus, celesta(n, 1.0, .5), S['alarm'] + .02 + i * .1, db(-22), .2)
h = S['hero']; [add(mus, brass(c, d, .8, 2600, .03), h + q, db(-11), 0) for q, d, c in [(0, .16, ['C4', 'E4', 'G4']), (.2, .16, ['C4', 'E4', 'G4']), (.4, S['timbang'] - h - .55, ['C4', 'G4', 'C5', 'E5'])]]
[add(mus, taiko(72, .9, .8), h + q, db(-14), 0) for q in (0, .2, .4)]; add(mus, cymbal(2.4, .7), h + .4, db(-20), 0); mus[int((h + .9) * SR):int(S['timbang'] * SR)] *= db(-5)
for i, t in enumerate(rng_t(S['timbang'] + .1, T['kabur'] - .1, .22)): add(mus, pizz(('E3', 'B2', 'G3', 'B2')[i % 4], .6), t, db(-8), 0)
for i, t in enumerate(rng_t(T['kabur'], S['masuk'] - .02, .09)): add(mus, marimba(('C5', 'D5', 'E5', 'G5', 'A5')[i % 5], .1, .6), t, db(-17), -.5 + i * .08)
# he hums his way in … record scratch … light
for i, n in enumerate(('G5', 'E5', 'G5', 'C6', 'A5', 'G5')):
    t = S['masuk'] + .02 + i * .165
    if t < T['beku'] - .05: d = .15; tt = t_(d); add(mus, norm(np.sin(2 * np.pi * hz(n) * (1 + .008 * np.sin(2 * np.pi * 6 * tt)) * tt)) * swell(d, .02, .04), t, db(-19), .1)
c0 = S['cahaya']; ch = [(c0, S['dgor'], ['C4', 'E4', 'G4', 'C5']), (S['dgor'], S['dgep'], ['D4', 'F#4', 'A4', 'D5']), (S['dgep'], S['dmar'], ['E4', 'G#4', 'B4', 'E5']), (S['dmar'], S['siapa'], ['F4', 'A4', 'C5', 'F5'])]
for a, b, p in ch: add(mus, verb(choir(p, b - a + .35, .8), 2.0, .6, .4), a, db(-3), 0); [add(mus, pl('harp', q, None, .6), a + i * .055, db(-10), -.4 + i * .1) for i, q in enumerate(p + [x[:-1] + str(int(x[-1]) + 1) for x in p])]
add(mus, verb(choir(['C4', 'E4', 'G4'], S['rezeki'] - S['siapa'] + .2, .5), 2.0, .6, .4), S['siapa'], db(-15), 0)
r = S['rezeki']; hf = (S['satu'] - r) / 2; add(mus, verb(choir(['F4', 'A4', 'C5'], hf, .7), 1.6, .5, .4), r, db(-9), 0); add(mus, verb(choir(['C4', 'E4', 'G4', 'C5'], hf + .1, .7), 1.6, .5, .4), r + hf, db(-9), 0)
# just one … one more … oh well
cutoff(mus, S['satu'] - .02, .05, S['satu'])
for i, t in enumerate(rng_t(S['satu'] + .05, T['sekalian'] - .1, .3)): add(mus, pizz(('A2', 'E3', 'C3', 'E3', 'G#2', 'E3', 'D3', 'E3')[i % 8], .7), t, db(-8), 0)
add(mus, riser(S['m1'] - T['sekalian'], 250, 6000, .7), T['sekalian'], db(-17), 0)
mus += party(S['m1'], S['undur'], 0, bpm=152); cutoff(mus, S['undur'], .012)
for i, t in enumerate(rng_t(S['undur'] + .5, T['prank'] - .35, .42)): add(mus, pizz(('C3', 'G2')[i % 2], .5), t, db(-12), 0)
mus += party(T['awur'], DUR, 0, bpm=152, phase=16); f_ = int(.35 * SR); mus[-f_:] *= np.linspace(1, 0, f_)[:, None]

# —————————— foley ——————————
for e in E:
    ty, t = e['type'], e['t']
    if ty == 'swoosh': add(fx, whoosh(.3, 500, 4200), max(0, t - .1), db(-20), 0)
    elif ty == 'sirine': add(fx, siren(1.4), t, db(-27), 0)
    elif ty == 'umpet': add(fx, cloth(.4), t - .1, db(-19), .4); add(fx, popsnd(420), t + .3, db(-21), .4)
    elif ty == 'buka': add(fx, clunk(), t, db(-18), 0); add(fx, creak(.6), t + .02, db(-27), 0); add(fx, magic(1.3), t + .25, db(-25), 0)
    elif ty == 'banting': add(fx, verb(thump(1.0, 80), .8, .2, .2), t, db(-8), 0); add(fx, clunk(), t, db(-13), 0); [add(fx, ding(f, .3), t + .05 + i * .06, db(-27), .3) for i, f in enumerate((1900, 2300, 2050))]
    elif ty == 'jempol': add(fx, ding(1568, .7), t, db(-20), 0); add(fx, ding(2093, .8), t + .08, db(-21), .2)
    elif ty == 'tempel': add(fx, slap(), t, db(-12), 0); add(fx, tick(.8), t + .02, db(-20), 0)
    elif ty == 'jatuh': add(fx, whineup(.45, 1500, 500), t, db(-28), 0); add(fx, paperflip(), t + .1, db(-20), 0)
    elif ty == 'brosur': add(fx, slap(), t, db(-9), 0); add(fx, boxtap(), t, db(-13), 0)
    elif ty == 'ngorok': add(fx, snore(.3), t, db(-20), 0)
    elif ty == 'alarm': add(fx, bell(T['bangun'] + .5 - t), t, db(-17), .1); add(fx, snore(.7), t + .1, db(-24), -.2)
    elif ty == 'bangun': add(fx, gasp(.6), t, db(-17), 0); add(fx, popsnd(300), t, db(-14), 0); add(fx, cloth(.4), t, db(-15), 0)
    elif ty == 'gorden': add(fx, cloth(.5), t, db(-16), .4); add(amb, birds(S['timbang'] - t), t, db(-27), .3)
    elif ty == 'injak': add(fx, lp(boxtap(), 1500), t, db(-16), 0); add(fx, popsnd(700), t - .1, db(-18), .1); add(fx, tick(.8), t - .05, db(-20), 0)
    elif ty == 'kabur': [add(fx, tick(.9), t + i * .055, db(-17 - i * .4), min(.9, i * .06)) for i in range(17)]; add(fx, whoosh(.6, 500, 3000), t + .15, db(-22), .5)
    elif ty == 'langkah': [add(fx, slap(), t + .1 + i * .4, db(-27), 0) for i in range(3) if t + .1 + i * .4 < T['beku'] - .05]
    elif ty == 'beku': add(fx, recscratch(.45), t - .02, db(-12), 0)
    elif ty == 'surga': add(fx, sparkle(9), t + .15, db(-17), 0); add(fx, magic(1.8), t, db(-20), 0)
    elif ty == 'halo': add(fx, verb(ding(2093, 1.4), 1.4, .5, .35), t, db(-17), 0)
    elif ty == 'gigit': add(fx, crunch(), t, db(-11), 0); add(fx, crunch(.7), t + .24, db(-17), .1)
    elif ty == 'peluk': add(fx, whoosh(.4, 400, 3000), t - .1, db(-18), 0); [add(fx, clunk(), t + .1 + i * .13, db(-24), (-.4, .4)[i % 2]) for i in range(5)]
    elif ty == 'pesta': [add(fx, crunch(r2.uniform(.6, 1)), t + .08 + i * .235 + r2.uniform(-.03, .03), db(-9), r2.uniform(-.4, .4)) for i in range(int((S['undur'] - t) / .235))]; [add(fx, ding(1500 + 300 * (i % 4), .25), t + i * .4 + .1, db(-27), .3) for i in range(11)]; [add(fx, popsnd(400 + i * 40), S['m3'] + i * .055, db(-20), -.4 + i * .07) for i in range(12)]
    elif ty == 'henti': add(fx, lp(boxtap(), 1200), t, db(-16), 0); [add(fx, crunch(.5), t + q, db(-20), 0) for q in (.05, .3)]
    elif ty == 'prank': add(fx, verb(taiko(60, .9), .8, .25, .2), t, db(-11), 0); add(fx, hornblow(.55), t, db(-21), .2)
    elif ty == 'awur': add(fx, cymbal(2.2, .8), t, db(-18), 0); add(fx, whoosh(.5, 400, 4000), t - .1, db(-15), 0); [add(fx, tick(r2.uniform(.4, 1)) if i % 3 else lp(boxtap(), 2500), t + .35 + r2.uniform(0, max(.1, DUR - t - .6)), db(-24), r2.uniform(-.7, .7)) for i in range(46)]
    elif ty == 'emplok': add(fx, crunch(1), t + .82, db(-11), 0); add(fx, crunch(.8), t + 1.08, db(-15), 0); add(fx, hornblow(.4), t, db(-23), -.3)
def bed(s0, s1, lo, hi, g): seg_amb(s0, s1, roomtone(s1 - s0, lo, hi), db(g))
bed(0, S['alarm'], 60, 420, -43); add(amb, cricket(S['alarm']), 0, db(-42), .4); bed(S['alarm'], DUR, 90, 900, -44)
on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-4.0)
if os.environ.get('LEVELS'):   # loudness of each layer per shot, for balancing
    d = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); k = list(S.items()) + [('end', DUR)]
    for (n, a), (_, b) in zip(k, k[1:]): i, j = int(a * SR), int(b * SR); print(f'{n:9s} vo {d(vo[i:j]):6.1f}  mus {d(mus[i:j]) - 4:6.1f}  fx {d(fx[i:j]):6.1f}')

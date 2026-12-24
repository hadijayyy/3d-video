"""Klien Antre, Gak Ada yang Nawar — mix. Everything synthesized (numpy, no samples).
One street tune carries the story: at full strength for the result, a lonely kalimba for "before", then bass → guitar → drums → whistle, one more layer each time he becomes visible.
It stops dead when the friend asks for a friend price."""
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


# —————————— branding: the tune ——————————
# One easy-going street tune (C G Am F, 104 bpm). It gains a layer every time he becomes more visible: 0 bass + shaker, 1 + guitar strum, 2 + drums and marimba, 3 + whistle lead.
def rng_t(a, b, st): return np.arange(a, b, st)
def strum(ps, vel=.6, up=False):
    y = np.zeros(int(1.3 * SR))
    for i, p in enumerate(ps[::-1] if up else ps): x = pl('nylon_guitar', p, .5, vel)[:len(y)]; s = int(i * .012 * SR); k = min(len(x), len(y) - s); y[s:s + k] += x[:k]
    return norm(y) * vel
def whistle_(p, d, vel=.6):
    tt = t_(d); f = hz(p) * (1 + .007 * np.sin(2 * np.pi * 5.4 * tt) * np.minimum(1, tt / .12)) * (1 - .05 * np.exp(-tt / .025)); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) + .06 * bp(nzd(d), 1500, 5000)) * swell(d, .03, .07) * vel
CH = [['C4', 'E4', 'G4', 'C5'], ['B3', 'D4', 'G4', 'B4'], ['C4', 'E4', 'A4', 'C5'], ['C4', 'F4', 'A4', 'C5']]; BS = [('C2', 'G2'), ('G1', 'D2'), ('A1', 'E2'), ('F1', 'C2')]
LEAD = ['G5', None, 'E5', 'G5', 'A5', None, 'G5', None, 'D5', None, 'B4', 'D5', 'E5', None, 'D5', None, 'C5', 'D5', 'E5', None, 'A5', None, 'G5', 'E5', 'F5', None, 'E5', 'D5', 'C5', None, None, None]
def groove(s0, s1, lv, gain=0, bpm=104, phase=0):
    bt = 60 / bpm / 2; m = np.zeros((N, 2)); t = s0; k = phase
    while t < s1 - .03:
        b = (k // 8) % 4; q = k % 8; sw = .03 if q % 2 else 0
        if q in (0, 3, 4, 6): add(m, pizz(BS[b][q in (3, 6)], .8), t + sw, db(-7), 0)
        add(m, shaker(.35 if q % 2 else .22), t + sw, db(-26), .4)
        if lv >= 1 and q in (0, 2, 3, 5, 6): add(m, strum(CH[b], .6, q in (3, 5)), t + sw, db(-15 if q in (0, 6) else -18), -.3)
        if lv >= 2:
            if q in (0, 4) or (q == 7 and b % 2): add(m, kick(.8), t + sw, db(-15), 0)
            if q in (2, 6): add(m, clap(.6), t, db(-21), .1)
            add(m, hat(.35 if q % 2 else .22), t + sw, db(-28), .35)
            if q in (1, 3, 4, 7): add(m, marimba(CH[b][(k * 3) % 4], .2, .55), t + sw, db(-17), .35)
        if lv >= 3 and LEAD[k % 32]: add(m, whistle_(LEAD[k % 32], bt * (1.8 if LEAD[(k + 1) % 32] is None else .95)), t + sw, db(-19), .12)
        t += bt; k += 1
    return cut2(m, s0, s1, gain)
def sneak(s0, s1, ps=('A2', 'E3', 'C3', 'E3', 'G#2', 'E3', 'B2', 'D3'), st=.3, g=-10): [add(mus, pizz(ps[i % len(ps)], .6), t, db(g), 0) for i, t in enumerate(rng_t(s0, s1, st))]
def cheer(d):
    y = murmur(d) * swell(d, .15, .8)[:, None]
    for i in range(int(d * 26)): x = clap(r2.uniform(.4, .9)); s = int(r2.uniform(0, max(.05, d - .4)) * SR); k = min(len(x), len(y) - s); y[s:s + k, i % 2] += x[:k] * .35 * (1 - s / len(y)); y[s:s + k, (i + 1) % 2] += x[:k] * .2 * (1 - s / len(y))
    return y
def shutter(): return np.concatenate([tick(1.0), np.zeros(int(.03 * SR)), tick(.7)])
def rewindfx(d):   # tape spooling backwards: a chirpy squeal that speeds up
    tt = t_(d); f = 500 + 1500 * (tt / d) ** 1.5; y = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 2, 3)) * (.55 + .45 * np.sign(np.sin(2 * np.pi * (16 + 26 * tt / d) * tt))); return norm(bp(y, 400, 5000) + .5 * bp(nzd(d), 1200, 6000)) * swell(d, .03, .06)
def phonebuzz(d=.6): tt = t_(d); return norm(np.sign(np.sin(2 * np.pi * 165 * tt)) * .4 + np.sin(2 * np.pi * 165 * tt) + .3 * bp(nzd(d), 300, 1500)) * swell(d, .02, .05)
ONE = lambda ty: first(ty); STARE = T['nengok'] + .2

# 0–8.75 the result first: the tune at full strength
add(mus, riser(.22, 400, 4000, .5), 0, db(-22), 0); mus += groove(T['slam'] + .06, S['h2'], 2, -1); mus += groove(S['h2'], T['rw'], 3, 0)
# before: one lonely kalimba, crickets outside, a small sad horn for "harga temen"
for i, (n, w) in enumerate([('A4', .55), ('E5', .55), ('C5', 1.1), ('B4', .55), ('G4', .8)]): add(mus, verb(pl('kalimba', n, None, .6), 1.4, .5, .4), S['d1'] + .15 + sum([.55, .55, 1.1, .55][:i]), db(-7), -.1)
add(mus, wahwah(.6), T['chat2'] + 1.3, db(-16), 0)
# nobody sees him
mus += groove(S['m1'] + .05, T['hilang'], 1, -3); sneak(T['hilang'] + .6, S['b1'] - .3); add(mus, verb(softpad(['A3', 'E4', 'B4'], S['m2'] - T['hilang'], .4), 1.5, .5, .4), T['hilang'] + .1, db(-19), 0)
# showbiz fanfare that runs out of air: it was never about being famous
b = S['b1']; [add(mus, brass(c, d, .8, 2600, .03), b + q, db(-12), 0) for q, d, c in [(.1, .15, ['C4', 'E4', 'G4']), (.3, .15, ['C4', 'E4', 'G4']), (.5, 1.3, ['C4', 'G4', 'C5', 'E5'])]]
[add(mus, taiko(84, .4, .5), b + .5 + i * .07, db(-24 + i * .3), 0) for i in range(18)]; add(mus, wahwah(.55), b + 2.35, db(-19), 0)
for i, n in enumerate(('C5', 'E5', 'G5', 'B4', 'D5', 'G5', 'A4', 'C5')): add(mus, marimba(n, .4, .5), S['b2'] + .15 + i * .43, db(-15), -.2 + .06 * i)
[add(mus, glock(n, .8, .6), T['nol'] + .55 + i * .3, db(-19), 0) for i, n in enumerate(('C6', 'C6', 'G6'))]
# step 1 … 2 … 3: a new layer each time
mus += groove(S['s1'], ONE('jatuh') - .32, 0, -1); [add(mus, brass(c, .12, .5, 2200, .01), T['naik'] + q, db(-19), 0) for q, c in [(0, ['G3', 'D4']), (.15, ['G3', 'D4', 'G4'])]]
mus += groove(T['naik'] + .3, S['w2'], 1, 0); sneak(S['w2'] + .05, S['w3'] - .05, ('A2', 'E3', 'F2', 'E3'), .34, -9); mus += groove(S['w3'], S['w4'], 1, -1, phase=16); mus += groove(S['w4'], T['bosen0'], 2, -1)
mus += groove(T['bosen0'], S['t3'], 0, -5, bpm=84); mus += groove(S['t3'], T['beo'] - .05, 1, -3)
# his face is back: everything in
f0 = T['muncul3']; add(mus, riser(f0 - T['beo2'] - .9, 300, 6000, .7), T['beo2'] + .9, db(-20), 0); [add(mus, brass(c, d, .8, 2800, .03), f0 + q, db(-13), 0) for q, d, c in [(0, .14, ['C4', 'E4', 'G4']), (.18, 1.0, ['C4', 'G4', 'C5', 'E5'])]]; add(mus, cymbal(2.4, .7), f0 + .18, db(-20), 0); mus += groove(f0 + .1, S['c1'], 3, 1)
mus += groove(S['c1'], S['e1'], 1, -3, phase=16)
mus += groove(T['slam2'] + .06, S['e2'], 2, -1); mus += groove(S['e2'], T['nengok'], 0, -4); cutoff(mus, T['nengok'], .02)

# —————————— foley ——————————
for e in E:
    ty, t = e['type'], e['t']
    if ty == 'slam': add(fx, whoosh(.24, 500, 4000), max(0, t - .2), db(-19), .1); add(fx, slap(), t, db(-8), .1); add(fx, thump(1.0, 80), t, db(-10), .1); add(fx, paperflip(), t + .04, db(-22), .1)
    elif ty == 'kamera': add(fx, whoosh(.7, 300, 2200), t - .1, db(-21), 0)
    elif ty == 'kucing': add(fx, meow(.7), t, db(-14), -.1)
    elif ty == 'rewind': add(fx, rewindfx(S['d1'] - t), t, db(-15), 0); add(fx, clunk(), S['d1'] - .02, db(-16), 0)
    elif ty == 'buzz': add(fx, phonebuzz(.32), t, db(-17), .3); add(fx, phonebuzz(.32), t + .42, db(-18), .3)
    elif ty == 'chat': add(fx, popsnd(760), t, db(-13), 0); add(fx, ding(1568, .4), t + .03, db(-24), 0)
    elif ty == 'hilang': add(fx, magic(1.4), t, db(-19), 0); add(fx, sparkle(7, ('C7', 'G6', 'E6', 'C6', 'G5', 'E5', 'C5')), t, db(-22), 0); add(fx, paperflip(), t + .45, db(-17), 0); add(fx, slap(), t + .8, db(-22), 0)
    elif ty == 'lewat': [add(fx, boxtap(), t - .9 + i * .37, db(-25), -.5 + i * .18) for i in range(6)]; add(fx, whoosh(.5, 700, 5200), t - .15, db(-18), 0); add(fx, magic(.7), t - .1, db(-26), 0)
    elif ty == 'jempol': add(fx, ding(1568, .7), t, db(-20), 0); add(fx, ding(2093, .8), t + .08, db(-21), .2)
    elif ty == 'jemur': add(fx, cloth(.45), t, db(-14), .3); add(fx, clunk(), t + .32, db(-24), .4); add(fx, cloth(.3), t + .6, db(-19), -.3)
    elif ty == 'kilat': add(fx, shutter(), t, db(-13), r2.uniform(-.6, .6)); add(fx, whineup(.25, 2500, 6000), t + .05, db(-38), 0)
    elif ty == 'mikir': add(fx, popsnd(420), t, db(-20), 0); add(fx, popsnd(560), t + .12, db(-20), 0); add(fx, popsnd(700), t + .24, db(-19), 0)
    elif ty == 'siapa': add(fx, popsnd(900), t, db(-15), .2); add(fx, ding(1175, .6), t + .02, db(-22), .2)
    elif ty == 'nol': [add(fx, slap(), t + .12 + i * .35, db(-22), (-.2, .2)[i % 2]) for i in range(4)]
    elif ty == 'tag': add(fx, popsnd(620), t, db(-15), -.2); add(fx, tick(.9), t + .02, db(-20), -.2)
    elif ty == 'jatuh': add(fx, creak(.3), t - .42, db(-22), 0); add(fx, thump(1.0, 70), t, db(-7), .1); add(fx, boxtap(), t, db(-9), .1); add(fx, clunk(), t + .06, db(-15), .1); add(fx, gasp(.4), t + .18, db(-18), 0); [add(fx, slap(), t + .45 + i * .285, db(-20), 0) for i in range(4)]
    elif ty == 'naik': add(fx, whoosh(.35, 400, 3000), t, db(-17), 0); add(fx, boxtap(), t + .26, db(-13), 0); add(fx, creak(.5), t + .3, db(-28), 0)
    elif ty == 'muncul': add(fx, sparkle(7), t + .08, db(-13), 0); add(fx, magic(1.5), t, db(-19), 0); add(fx, whoosh(.5, 300, 5000), t - .1, db(-21), 0)
    elif ty == 'balik': add(fx, whoosh(.4, 500, 3500), t, db(-15), 0); add(fx, boxtap(), t + .4, db(-15), 0); add(fx, ding(1319, .8), t + .42, db(-19), 0); add(fx, ding(1976, .9), t + .5, db(-20), .2)
    elif ty == 'gambar': add(fx, scribble(1.5), t, db(-19), .1)
    elif ty == 'minggu': add(fx, shutter(), t, db(-14), 0); add(fx, cloth(.2), t, db(-21), 0)
    elif ty == 'bosen': add(fx, whinedown(.7, 520, 210), t + .3, db(-28), 0)
    elif ty == 'sorak': addst(fx, cheer(min(2.6, S['c1'] + .5 - t)), t - .3, db(-16)); [add(fx, popsnd(500 + 90 * i), t + i * .05, db(-19), (-.6, .6)[i % 2]) for i in range(4)]
    elif ty == 'kartu': add(fx, whoosh(.3, 500, 3500), t - .12, db(-18), 0); [add(fx, popsnd(520 + i * 90), t + .25 + i * .14, db(-19), 0) for i in range(3)]; add(fx, ding(1568, .7), t + .75, db(-22), 0)
    elif ty == 'nengok': add(fx, whoosh(.2, 700, 5200), t + .13, db(-13), 0); [add(fx, creak(.16), t + .17 + q, db(-24), p) for q, p in ((0, -.3), (.03, .3))]; add(fx, thump(.8, 90), t + .3, db(-13), 0); add(amb, cricket(DUR - t - .45), t + .45, db(-27), .2)
def bed(s0, s1, lo, hi, g): seg_amb(s0, s1, roomtone(s1 - s0, lo, hi), db(g))
bed(0, DUR, 90, 900, -46)
for s0, s1 in [(0, S['rw']), (S['m1'], S['b1']), (S['s1'], S['s5']), (S['t3'], S['c1']), (S['e1'], T['nengok'])]: seg_amb(s0, s1, np.stack([birds(s1 - s0) for _ in range(2)], 1), db(-36))
for s0, s1, g in [(0, S['h3'], -31), (S['h3'], S['rw'], -36), (S['t4'], S['c1'], -33), (S['e1'], T['nengok'], -31), (S['w4'], S['t1'], -30)]: seg_amb(s0, s1, murmur(s1 - s0) * swell(s1 - s0, .05, .05)[:, None], db(g))
add(amb, cricket(S['m1'] - S['d1']), S['d1'], db(-38), .5)
on = np.maximum(voices([e for e in E if e.get('id') != 'beo'], vo), voices([e for e in E if e.get('id') == 'beo'], vo, -5))   # the parrot is dense, so it sits lower
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-4.0)
if os.environ.get('LEVELS'):   # loudness of each layer per shot, for balancing
    d = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); k = list(S.items()) + [('end', DUR)]
    for (n, a), (_, b) in zip(k, k[1:]): i, j = int(a * SR), int(b * SR); print(f'{n:9s} vo {d(vo[i:j]):6.1f}  mus {d(mus[i:j]) - 4:6.1f}  fx {d(fx[i:j]):6.1f}  amb {d(amb[i:j]):6.1f}')

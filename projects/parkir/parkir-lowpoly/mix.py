"""Tukang Parkir Gaib — mix (94.8 s). Everything synthesized (numpy, no samples).
Mystery-documentary score: crickets and a lone low pulse on the empty lot, dead stop on the whistle; a sneaky investigation groove
(pizz bass, clock ticks, vibes) that climbs a step each night and dies on the lost signal; it breaks off on the second whistle and
stays out for the cashier; a horror build (drone, heartbeat, riser) for the lights going out, cut dead before "Terus"; a lazy, sunny
tune for "kiri dikit, Bos" and a sad trombone for the empty pockets; crickets/birds again for the loop. Events: events.json."""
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

# —————————— music ——————————
S = SHOT = CUT
def sneak(buf, s0, s1, tr=0, gain=0, dens=1, bpm=104):   # tiptoe investigation groove in A minor, transposed up `tr` semitones
    names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
    def up(p): m = names.index(p[:-1]) + tr; return names[m % 12] + str(int(p[-1]) + m // 12)
    bt = 60 / bpm; bass = ['A1', None, 'C2', 'A1', None, 'D#2', 'D2', None, 'A1', None, 'C2', 'E2', None, 'D#2', 'D2', 'G1']; mel = ['A4', None, None, 'C5', 'B4', None, None, None, 'G#4', None, 'A4', None, None, None, 'E5', 'D#5']
    m = np.zeros((N, 2)); t = s0; k = 0
    while t < s1 - .06:
        b = bass[k % 16]; q = mel[k % 16]
        if b: add(m, pizz(up(b), .7), t, db(-9), -.1)
        if q and dens > 0: add(m, vibe(up(q), .5, .4, (4.8, .3)), t, db(-19), .3)
        if dens > 1 and k % 4 == 2: add(m, marimba(up('E4'), .2, .4), t, db(-20), -.35); add(m, marimba(up('C4'), .2, .4), t + bt / 2, db(-22), -.35)
        add(m, tick(.7), t, db(-29 if k % 2 else -26), .45)
        if k % 8 == 4: add(m, shaker(.35), t, db(-28), -.4)
        t += bt; k += 1
    a, b = int(s0 * SR), int(s1 * SR); m[b:] = 0; f = int(.03 * SR); m[b - f:b] *= np.linspace(1, 0, f)[:, None]; buf += m * db(gain)
# the empty lot: nearly nothing, one low pulse, then a dead stop on the whistle
add(mus, drone('A1', S['peluit'], .5, 220), 0, db(-19), 0)
for t in (.2, 1.7, 3.2): add(mus, verb(taiko(50, 1.0, .6), 1.8, .5, .4), t, db(-17), 0)
cutoff(mus, S['peluit'], .01)
# fog: mysterious bells, then the price lands like a verdict
add(mus, drone('D2', S['tim'] - S['kabut'] + .1, .5, 260), S['kabut'], db(-18), 0)
for i, (t, p) in enumerate([(6.0, 'A4'), (6.9, 'D#5'), (7.8, 'D5'), (8.7, 'G#4')]): add(mus, verb(celesta(p, 1.6, .5), 2.2, .7, .5), t, db(-17), (-.3, .3)[i % 2])
add(mus, verb(taiko(52, 1.2), 1.8, .5, .4), T['duaribu'], db(-13), 0)
# the case: a groove that climbs each night
sneak(mus, S['tim'], S['grid'], 0, 0, 1)
sneak(mus, S['grid'], S['malam2'], 0, 0, 1); sneak(mus, S['malam2'], S['malam3'], 2, 0, 2); sneak(mus, S['malam3'], T['mati'], 4, 1, 2, 116)
for k in ('cat1', 'cat2'): a, b = int((T[k] - .1) * SR), int((T[k] + 1.0) * SR); mus[a:b] *= db(-14)
add(mus, brass(['A2', 'D#3', 'A3', 'C4'], 1.2, .8, 1500), T['kardus'], db(-14), 0); add(mus, verb(taiko(50, 1.2), 1.8, .5, .4), T['kardus'], db(-12), 0)
sneak(mus, S['mikro'], S['saksi'], 0, 0, 2); add(mus, brass(['F2', 'C3', 'G#3', 'B3'], .9, .7, 1300), T['umur'] + .2, db(-17), 0)
sneak(mus, S['saksi'], S['sketsa'], 3, 0, 2, 124); sneak(mus, S['sketsa'], S['kabur'], 0, -2, 1)
sneak(mus, S['kabur'], T['priit2'], 5, 0, 2, 132); add(mus, riser(2.4, 300, 5000, .5), T['priit2'] - 2.4, db(-21), 0); cutoff(mus, T['priit2'], .006)
# the cashier: no score at all — only the shop. One bent note as he passes behind the glass
add(mus, verb(bowed('D#5', 1.6, .5), 2.2, .7, .5), T['lewat'] + .1, db(-22), .4)
# giving up → the lights go out → the mirror; cut dead before "Terus"
add(mus, drone('A1', T['terus'] - S['beres'], .75, 260), S['beres'], db(-14), 0); add(mus, drone('A#1', T['terus'] - T['off1'], .7, 420), T['off1'], db(-17), 0)
t = S['lampu']; gap = 1.15
while t < T['terus'] - .2: add(mus, heartbeat(.9), t, db(-11), 0); t += gap; gap = max(.62, gap * .9)
add(mus, choir(['A3', 'A#3', 'E4'], T['terus'] - S['spion'], .6), S['spion'], db(-18), 0); add(mus, riser(2.6, 250, 8000, .9), T['terus'] - 2.6, db(-12), 0); cutoff(mus, T['terus'] - .02, .006)
# "kiri dikit, Bos": a lazy, sunny little tune; it limps on through the empty pockets
def lazy(s0, s1, gain=0, bpm=92):
    bt = 60 / bpm; ch = [['F3', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['G3', 'A#3', 'D4'], ['C3', 'E3', 'A#3']]; bs = ['F2', 'D2', 'G2', 'C2']; ml = ['C5', 'A4', None, 'C5', 'D5', None, 'C5', 'A4', 'A#4', None, 'G4', None, 'E4', 'G4', None, None]; m = np.zeros((N, 2)); t = s0; k = 0
    while t < s1 - .06:
        c = ch[(k // 4) % 4]
        if k % 2 == 0: add(m, pizz(bs[(k // 4) % 4], .6), t, db(-11), 0)
        else: [add(m, pl('kalimba', p, None, .4), t, db(-19), .25) for p in c]
        if ml[k % 16]: add(m, marimba(ml[k % 16], .4, .5), t, db(-17), -.2)
        add(m, shaker(.3), t + bt / 2, db(-31), .3); t += bt; k += 1
    b = int(s1 * SR); m[b:] = 0; f = int(.05 * SR); m[b - f:b] *= np.linspace(1, 0, f)[:, None]; return m * db(gain)
mus += lazy(76.0, S['kantong']) + lazy(S['kantong'], 85.2, -1, 78)
add(mus, wahwah(.6), T['cap'] + .55, db(-15), 0)
# morning: the first pulse again, waiting for the key
add(mus, drone('A1', T['gelap'] - S['pagi'], .5, 220), S['pagi'], db(-20), 0); add(mus, verb(celesta('A4', 1.6, .5), 2.2, .7, .5), 91.3, db(-19), .2); cutoff(mus, T['gelap'], .01)

# —————————— foley ——————————
for e in E:
    ty, t = e['type'], e['t']
    if ty == 'key': add(fx, click(2.6, .8), t, db(-15), 0); add(fx, scooter(), t + .06, db(-15), 0)
    elif ty == 'priit': add(fx, verb(whistle(.6), 1.0, .22, .25), t, db(-10), 0)
    elif ty == 'koin': add(fx, coin(), t, db(-19), .1); add(fx, coin(3600), t + .09, db(-22), .2)
    elif ty == 'pintu': add(fx, thump(.8, 110), t, db(-17), -.3); add(fx, thump(.7, 120), t + .22, db(-19), .3)
    elif ty == 'thump': add(fx, thump(1.0, 90), t, db(-15), 0); add(fx, boxtap(), t, db(-19), 0)
    elif ty == 'cctv': add(fx, beep(1180, .07), t, db(-23), 0); add(fx, tick(1.), t, db(-18), 0)
    elif ty == 'meong': add(fx, meow(), t + .55, db(-15), 0); add(fx, whoosh(.25, 700, 4000), t - .12, db(-23), 0)
    elif ty == 'sensor': [add(fx, beep(1560, .06), t + i * .16, db(-23), .2) for i in range(9)]
    elif ty == 'noise': addst(fx, static(T['kardus'] - T['mati']), t, db(-21))
    elif ty == 'ding': add(fx, ping(), t, db(-18), 0)
    elif ty == 'angkat': [add(fx, cloth(.25), t + i * .05, db(-23), (i - 2.5) * .25) for i in range(6)]
    elif ty == 'swoosh': add(fx, whoosh(.6, 400, 3000), t - .3, db(-22), 0)
    elif ty == 'dorong':
        for i in range(12): add(fx, creak(.12) if i % 3 == 0 else tick(.6), t - 1.2 + i * .42, db(-27), .2)
    elif ty == 'pintutoko': add(fx, ding(1318.5, .7), t, db(-17), 0); add(fx, ding(1046.5, 1.0), t + .28, db(-17), 0)
    elif ty == 'langkah': [add(fx, lp(step() if callable(step) else boxtap(), 1500), t + i * .37, db(-27), .5 - i * .16) for i in range(6)]
    elif ty == 'mobil': add(fx, carstart(T['terus'] - t), t, db(-19), 0)
    elif ty == 'lampu': add(fx, verb(clunk(), 1.4, .4, .35), t, db(-11), 0); add(fx, whinedown(.5, 240, 50), t, db(-24), 0)
    elif ty == 'muncul': add(fx, verb(shing(), 1.8, .6, .5) * .7, t, db(-23), 0)
    elif ty == 'cut': add(fx, chime() * 0, t, 0, 0)
    elif ty == 'kantong': add(fx, cloth(.5), t, db(-20), 0); add(fx, cloth(.4), t + .45, db(-22), .3)
    elif ty == 'receh': add(fx, coin(3300), t + .33, db(-17), 0); add(fx, coin(3500), t + .5, db(-23), .1); add(fx, coin(3700), t + .6, db(-27), .1)
    elif ty == 'stamp': add(fx, stampthunk(), t, db(-9), 0)
    elif ty == 'burung': add(amb, birds(T['gelap'] - t), t, db(-29), .3)
add(fx, scribble(1.8), S['mikro'] + .2, db(-32), .2); add(fx, printer(.5), S['laporan'] + .02, db(-60), 0)
# beds: night crickets outside, the shop's fridge hum, lab tone, morning air
def bed(s0, s1, lo, hi, g): seg_amb(s0, s1, roomtone(s1 - s0, lo, hi), db(g))
for s0, s1, g in [(0, S['peluit'], -25), (S['kabut'], S['grid'], -31), (S['kabur'], S['kasir'], -31), (S['beres'], T['off4'], -28), (T['terus'], S['kantong'], -30)]: add(amb, cricket(s1 - s0), s0, db(g), .35); add(amb, cricket(s1 - s0) * .6, s0 + .13 if s0 + .13 < s1 else s0, db(g - 3), -.45); bed(s0, s1, 60, 600, -38)
bed(S['grid'], T['mati'], 80, 3000, -37); bed(T['kardus'], S['mikro'], 80, 3000, -37); bed(S['mikro'], S['kabur'], 90, 1500, -38); bed(S['kantong'], S['pagi'], 100, 1200, -36); bed(S['pagi'], T['gelap'], 100, 1500, -36)
bed(S['kasir'], S['beres'], 60, 400, -31); n_ = t_(S['beres'] - S['kasir']); add(amb, norm(np.sin(2 * np.pi * 100 * n_) + .4 * np.sin(2 * np.pi * 200 * n_)), S['kasir'], db(-38), 0)
for buf in (amb,): cutoff(buf, S['peluit'], .01, S['kabut']); cutoff(buf, T['priit2'], .01, S['kasir']); cutoff(buf, T['terus'] - .02, .01, T['terus'] + .5); cutoff(buf, T['gelap'] - .01, .01)
a = int((T['terus'] - .02) * SR); fx[a:a + int(.12 * SR)] *= 0
on = voices(E, vo); w0 = int(T['terus'] * SR); vo[w0:int(S['kantong'] * SR)] *= db(1.0)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-4.0)

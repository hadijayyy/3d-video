"""Kalau Jensen Huang Jadi Ketua Koperasi Desa — mix (90.6 s). Everything synthesized (numpy, no samples).
Two worlds: a warm village tune (pizz, kalimba, marimba) and a slick keynote pulse (kick, saw bass, arpeggio). Glitches flip one into the
other; the farmer's punchline stops the music dead (scratch, crickets); a drone for "dia ada benernya" opens into a hopeful build; the
village tune carries the real co-op; the end cards the keynote back and lands on one bass hit. Events: events.json."""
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

# —————————— music ——————————
S = CUT
def cut2(m, s0, s1, gain):
    a, b = int(s0 * SR), int(s1 * SR); m[b:] = 0; f = int(.04 * SR); m[b - f:b] *= np.linspace(1, 0, f)[:, None]; return m * db(gain)
def village(s0, s1, gain=0, bpm=108, full=1):   # sunny off-beat village tune in F
    bt = 60 / bpm; ch = [['F3', 'A3', 'C4'], ['A#3', 'D4', 'F4'], ['C4', 'E4', 'G4'], ['F3', 'A3', 'C4']]; bs = [('F2', 'C2'), ('A#1', 'F2'), ('C2', 'G2'), ('F2', 'C2')]
    ml = ['A4', None, 'C5', 'F5', None, 'E5', 'D5', None, 'D5', None, 'F5', 'D5', None, 'C5', 'A#4', None, 'G4', None, 'C5', 'E5', None, 'D5', 'C5', None, 'A4', 'C5', None, 'A4', 'F4', None, None, None]; m = np.zeros((N, 2)); t = s0; k = 0
    while t < s1 - .06:
        b = (k // 8) % 4
        if k % 4 == 0: add(m, pizz(bs[b][(k // 4) % 2], .65), t, db(-10), 0)
        if k % 4 == 2: [add(m, pl('kalimba', p, None, .4), t, db(-19), .28) for p in ch[b]]; add(m, shaker(.35), t, db(-27), -.3)
        if ml[k % 32]: add(m, marimba(ml[k % 32], .4, .55), t, db(-16), -.2)
        if full > 1 and k % 8 == 4: add(m, clap(.6), t, db(-24), .15)
        if full > 1 and k % 8 == 0: add(m, kick(.7), t, db(-17), 0)
        t += bt / 2; k += 1
    return cut2(m, s0, s1, gain)
def keynote(s0, s1, gain=0, tr=0, bpm=120):      # product-launch pulse in A minor
    bt = 60 / bpm; ar = [['A3', 'C4', 'E4', 'A4'], ['F3', 'A3', 'C4', 'F4'], ['C4', 'E4', 'G4', 'C5'], ['G3', 'B3', 'D4', 'G4']]; bs = ['A1', 'F1', 'C2', 'G1']; m = np.zeros((N, 2)); t = s0; k = 0
    while t < s1 - .06:
        b = (k // 16) % 4
        if k % 4 == 0: add(m, kick(.9), t, db(-13), 0)
        if k % 4 == 2: add(m, hat(.5), t, db(-27), .2); add(m, brass([bs[b]], .12, .6, 700, .01), t, db(-17), 0)
        if k % 8 == 4: add(m, clap(.7), t, db(-22), 0)
        add(m, celesta(ar[b][[0, 2, 1, 3][k % 4]], .3, .5), t, db(-19), (-.4, .4)[k % 2]); t += bt / 4; k += 1
    add(m, softpad(['A3', 'E4', 'C5'], s1 - s0, .4), s0, db(-24), 0); return cut2(m, s0, s1, gain)
add(mus, subdrop(1.8, .9), 0, db(-13), 0); mus += village(1.1, T['glitch1'], -1) + keynote(T['glitch1'], S['toko'], 0)
mus += village(S['toko'], T['glitch2'], 0) + keynote(T['glitch2'], T['gagal'], 0); mus += keynote(13.9, S['latih'], -1)
# the wait: one bored lift tune, ticking
mus += village(S['latih'], S['datang'], -5, 80) + village(S['datang'], S['jensen'], -1, 100)
mus += keynote(S['jensen'], T['putus'], 0); add(mus, riser(2.4, 300, 7000, .7), T['putus'] - 2.4, db(-19), 0); cutoff(mus, T['putus'], .006, S['serius'])
# "tapi dipikir-pikir": a serious drone, then the traces light up
add(mus, drone('D2', 5.6, .6, 280), S['serius'], db(-16), 0); add(mus, choir(['D3', 'A3', 'F4'], 5.4, .5), S['serius'] + .2, db(-23), 0)
for i, p in enumerate(['D4', 'F4', 'A4', 'D5', 'E5', 'A5']): add(mus, verb(celesta(p, 1.2, .5), 2, .6, .45), 39.2 + i * .42, db(-18), (-.3, .3)[i % 2])
add(mus, riser(1.6, 400, 7000, .6), T['peta'] - 1.6, db(-22), 0)
mus += village(T['peta'], T['hilang'], 1, 112, 2) + village(S['untung'], S['pulang'], 1, 112, 2)
add(mus, drone('A1', T['bendahara'] - S['bendahara'], .6, 260), S['bendahara'], db(-17), 0); [add(mus, heartbeat(.8), t, db(-13), 0) for t in (59.4, 60.3, 61.0)]
add(mus, brass(['A2', 'D#3', 'A3', 'C4'], .9, .8, 1500), T['bendahara'], db(-15), 0); add(mus, wahwah(.5), 61.9, db(-20), 0)
mus += village(S['pulang'], T['panas'], -2, 92); mus += village(T['gabah'] - .3, S['warga'], -2, 92)
add(mus, choir(['F3', 'A3', 'C4'], 2.4, .5), T['efisien'], db(-23), 0)
mus += keynote(S['warga'], T['beku'], -1); add(mus, riser(2.6, 250, 8000, .9), T['beku'] - 2.6, db(-15), 0); cutoff(mus, T['beku'] - .02, .006)
add(mus, subdrop(2.8, 1.), T['beku'], db(-8), 0); add(mus, verb(brass(['A1', 'E2', 'A2'], 1.0, .8, 900), 2.2, .6, .5), T['beku'], db(-15), 0)

# —————————— foley ——————————
for e in E:
    ty, t = e['type'], e['t']
    if ty == 'impact': add(fx, verb(taiko(60, 1.1), 1.4, .4, .3), t, db(-12), 0)
    elif ty == 'impact2': add(fx, verb(taiko(48, 1.3), 2, .6, .45), t, db(-12), 0)
    elif ty == 'swoosh': add(fx, whoosh(.5, 400, 3500), max(0, t - .25), db(-22), 0)
    elif ty == 'glitch': add(fx, glitchsnd(.45), t - .12, db(-19), 0); add(fx, thump(1., 70), t, db(-14), 0)
    elif ty == 'server': [add(fx, beep(f, .05), t + i * .13, db(-28), .3) for i, f in enumerate((1200, 1500, 1200, 1900))]; add(fx, whineup(.7, 120, 500), t, db(-30), 0)
    elif ty == 'karung': add(fx, thump(1., 85), t, db(-16), 0); add(fx, cloth(.3), t, db(-22), 0)
    elif ty == 'layar': add(fx, whineup(.35, 300, 1400), t - .2, db(-26), 0); add(fx, ping(), t, db(-20), 0)
    elif ty == 'pintu': add(fx, ding(1318.5, .7), t, db(-23), 0)
    elif ty == 'scan': [add(fx, beep(1320, .05), t + i * .15, db(-25), .2) for i in range(4)]
    elif ty == 'gagal': add(fx, errbuzz(.5), t, db(-19), 0)
    elif ty == 'embek': add(fx, goatbleat(), t + .25, db(-14), -.2)
    elif ty == 'lolos': add(fx, chime()[::1] * 0, t, 0, 0); add(fx, ping(1568), t, db(-17), .2); add(fx, goatbleat(.5), t + .75, db(-19), -.2)
    elif ty == 'loading': [add(fx, beep(f, .12), t + i * .14, db(-24), 0) for i, f in enumerate((660, 520, 390))]
    elif ty == 'langkah': [add(fx, lp(boxtap(), 1500), t + i * .44, db(-25), 0) for i in range(5)]
    elif ty == 'kursi': add(fx, whoosh(.3, 500, 3000), t, db(-25), 0)
    elif ty == 'scratch': add(fx, recscratch(), t - .05, db(-13), 0)
    elif ty == 'jangkrik': add(fx, cricket(1.5), t, db(-23), .2)
    elif ty == 'nyala': add(fx, verb(magic(1.5), 1.6, .5, .4), t, db(-22), 0)
    elif ty == 'pin': add(fx, popsnd(700), t, db(-20), 0)
    elif ty == 'papan': add(fx, boxtap(), t, db(-15), .2); add(fx, tick(.8), t + .12, db(-20), .2)
    elif ty == 'truk': add(fx, truck(1.6), t, db(-23), .3); [add(fx, thump(.8, 95), 51.3 + i * .81, db(-19), .1) for i in range(1, 4)]
    elif ty == 'gigit': add(fx, clunk(), t, db(-19), .3); [add(fx, click(2.2, .5), t - .7 + i * .11, db(-24), .3) for i in range(5)]
    elif ty == 'ketik': add(fx, keys(1.4), t, db(-23), 0)
    elif ty == 'alarm': [add(fx, beep(990 if i % 2 else 740, .16), t + i * .25, db(-20), 0) for i in range(8)]
    elif ty == 'sorot': add(fx, verb(clunk(), 1.2, .4, .3), t, db(-13), 0)
    elif ty == 'robek': add(fx, rip(), t, db(-20), 0)
    elif ty == 'koin': [add(fx, coin(f), t + i * .11, db(-20), (i - 2) * .2) for i, f in enumerate((3100, 3500, 3300, 3900, 4200))]; add(fx, paperflip(), t - .1, db(-20), 0)
    elif ty == 'ting': add(fx, ping(1760), t, db(-19), .2)
    elif ty == 'kipas': addst(fx, fans((T['panas'] + .8 if t < 76 else S['warga']) - t), t, db(-29))
    elif ty == 'desis': add(fx, hp(nzd(.8), 3000) * swell(.8, .01, .6) * .3, t, db(-14), 0); add(fx, boxtap(), t, db(-15), 0)
    elif ty == 'ayam': [add(fx, cluck(), t + q, db(-22), -.4) for q in (0, .2, .55, 3.0, 3.25)]
    elif ty == 'catat': add(fx, scribble(1.2), t, db(-28), .3)
add(fx, pour(1.9), T['bendahara'] + .6, db(-25), 0)
def bed(s0, s1, lo, hi, g): seg_amb(s0, s1, roomtone(s1 - s0, lo, hi), db(g))
for s0, s1 in [(1.1, T['glitch1']), (S['datang'], S['tanya']), (S['panen'], S['stok']), (S['untung'], S['pulang']), (S['rumah'], S['gabah'])]: add(amb, birds(s1 - s0), s0, db(-30), .3); bed(s0, s1, 100, 1200, -38)
for s0, s1 in [(S['pulang'], S['rumah']), (S['gabah'], T['beku'])]: add(amb, cricket(s1 - s0), s0, db(-37), .35); bed(s0, s1, 100, 1200, -38)
for s0, s1 in [(0, 1.1), (T['glitch1'], S['toko']), (T['glitch2'], S['datang']), (S['tanya'], T['putus'])]: bed(s0, s1, 90, 700, -34)
bed(S['harga'], S['panen'], 80, 1500, -39); bed(S['stok'], S['untung'], 80, 1500, -39)
on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-4.0)

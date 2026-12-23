"""Avengers Open Recruitment — mix (129.8 s). Everything synthesized (numpy, no samples).
Music follows the script: a tense low drone + pulse for 'Doom udah dateng', cut by a record scratch and half a second of silence;
a cheerful office comedy beat (pizz bass, vibes, celesta) for the hiring process, ducked to crickets on the awkward question;
a build-up (drone, clock ticks, accelerating taiko) while Cap waits for HRD; an epic brass + choir rise for Doom's arrival, cut dead
on the CV (dramatic sting, then nothing); the office beat again for the interview; an over-the-top orchestral swell at the warkop;
it fades to a single piano note as the lights go down. Foley: stamps, email pings, chat send/receive, calendar flip, door, smoke boom,
battle-ready shing, green magic shimmer, keyboard, light switch. Events come from events.json. Writes out/mix.wav."""
import os, re, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 70 s, instruments, voices(), bus())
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

# —————————— music ——————————
BPM = 112; BT = 60 / BPM
def muzak(buf, s0, s1, gain=0, bright=False):
    ch = [['C3', 'E3', 'G3', 'B3'], ['A2', 'C3', 'E3', 'G3'], ['F2', 'A2', 'C3', 'E3'], ['G2', 'B2', 'D3', 'F3']]; bs = ['C2', 'A1', 'F1', 'G1']
    mel = ['E5', None, 'G5', 'E5', 'D5', None, 'C5', None, 'A4', None, 'C5', 'D5', 'E5', None, 'D5', None]
    t = s0; k = 0; m = np.zeros((N, 2))
    while t < s1 - .1:
        bar = k // 4; c = ch[bar % 4]; beat = k % 4
        if beat == 0: add(m, pizz(bs[bar % 4], .65), t, db(-10), 0)
        if beat == 2: add(m, pizz(bs[bar % 4][:-1] + str(int(bs[bar % 4][-1]) + 1), .5), t, db(-13), 0)
        if beat in (1, 3): [add(m, vibe(p, .45, .35, (4.5, .25)), t, db(-20), .2) for p in c]
        p = mel[k % 16]
        if p: add(m, (glock if bright else celesta)(p, .6, .45), t, db(-22 if not bright else -24), -.25)
        if beat in (1, 3): add(m, lp(clap(.4), 3000), t, db(-30), .1)
        add(m, hat(.25), t + BT * .5, db(-31), .3)
        if beat == 0: add(m, kick(.6), t, db(-22), 0)
        t += BT; k += 1
    f = int(.25 * SR); a, b = int(s0 * SR), int(s1 * SR)
    m[a:a + f] *= np.linspace(0, 1, f)[:, None]; m[b - f:b] *= np.linspace(1, 0, f)[:, None]; m[b:] = 0; m[:a] = 0
    buf += m * db(gain)
def epic(buf, s0, s1, gain=0, prog=None):   # brass + choir chords, taiko on the beat
    prog = prog or [['D2', 'A2', 'D3', 'F3', 'A3'], ['A#1', 'F2', 'A#2', 'D3', 'F3'], ['F1', 'C2', 'F2', 'A2', 'C3'], ['C2', 'G2', 'C3', 'E3', 'G3']]
    L = (s1 - s0) / len(prog); m = np.zeros((N, 2))
    for k, ps in enumerate(prog):
        t = s0 + k * L; add(m, brass(ps, L - .05, .85, 1800 + 150 * k), t, db(-11), 0); add(m, choir(ps[1:], L + .2, .5), t, db(-15), 0)
    t = s0; k = 0
    while t < s1 - .1: add(m, verb(taiko(62 if k % 2 == 0 else 80, .7), .9, .3, .25), t, db(-11 if k % 2 == 0 else -15), 0); t += .5; k += 1
    buf += m * db(gain)

S = SHOT = CUT
# hook (0 → scratch): drone, pulse, a brass stab; the record scratch then half a second of nothing
add(mus, brass(['D2', 'A2', 'D3', 'F3'], .9, .9, 1800), 0, db(-10), 0); add(mus, verb(taiko(55, 1.2), 2.0, .5, .4), 0, db(-8), 0)
add(mus, drone('D2', T['scratch'] + .2, .7, 300), 0, db(-13), 0)
t = .5
while t < T['scratch']: add(mus, lp(taiko(58, .5, .7), 400), t, db(-16), 0); t += .5
cutoff(mus, T['scratch'] + .03, .01)
# the hiring process: office comedy beat (crickets punch the awkward question)
muzak(mus, T['hush1'] + .05, S['intern'])
a, b = int((T['punch9'] - .05) * SR), int((T['punch9'] + 1.4) * SR); mus[a:b] *= db(-22)
for st in ('stampHulk', 'stampStrange', 'stampThor'): a = int(T[st] * SR); mus[a:a + int(.7 * SR)] *= db(-10)
# the nephew: the same beat, brighter (glockenspiel), with a sparkle
muzak(mus, S['intern'], S['cap'], 1, bright=True)
# Cap waits: build-up — drone, ticking clock, accelerating taiko
add(mus, drone('A1', S['doomin'] - S['cap'], .6, 260), S['cap'], db(-14), 0)
t = S['cap'] + .2; k = 0
while t < S['doomin'] - .05:
    add(mus, lp(taiko(60, .5, .7), 500), t, db(-17 + min(5, k * .12)), 0); t += max(.32, .75 - .012 * k); k += 1
add(mus, riser(2.5, 300, 6000, .6), S['doomin'] - 2.5, db(-19), 0)
# Doom arrives: epic brass + choir rise … dead cut on the CV
epic(mus, S['doomin'], T['cv'], 0)
add(mus, riser(2.0, 300, 7000, .8), T['cv'] - 2.0, db(-15), 0)
cutoff(mus, T['cv'], .006)
add(mus, ding(1046.5, .6), T['cv'] + .45, db(-22), 0)
# HRD interview + psikotes: the office beat again; sad trombone on 'salah pakai pensil'
muzak(mus, S['hrd'] + .1, S['warkop'] - .1, -1)
a, b = int(T['sihir'] * SR), int((T['gagal']) * SR); mus[a:b] *= db(-8)
add(mus, wahwah(.6), T['pensil'] + .3, db(-16), 0)
# warkop: an over-the-top orchestral swell
epic(mus, S['warkop'] + .1, S['close'] + .2, 1, [['D2', 'A2', 'D3', 'F#3', 'A3'], ['B1', 'F#2', 'B2', 'D3', 'F#3'], ['G1', 'D2', 'G2', 'B2', 'D3'], ['A1', 'E2', 'A2', 'C#3', 'E3'], ['D2', 'A2', 'D3', 'F#3', 'A3']])
f = int(1.0 * SR); a = int((S['close'] + .2) * SR); mus[a - f:a] *= np.linspace(1, 0, f)[:, None]; mus[a:] = 0
# close: one soft piano chord, then a single note as the lights go down
for p in ['D3', 'A3', 'F#4']: add(mus, piano(p, 5.0, .5), S['close'] + .3, db(-18), 0)
add(mus, verb(piano('D5', 5.0, .6), 2.5, .8, .4), T['dim'], db(-17), 0)

# —————————— foley ——————————
for e in E:
    ty, t = e['type'], e['t']
    if ty == 'hit': add(fx, subdrop(2.0), t, db(-18), 0); add(fx, cymbal(1.6, .5), t, db(-26), 0)
    elif ty == 'scratch': add(fx, recscratch(), t, db(-14), 0)
    elif ty == 'ding': add(fx, ping(), t, db(-20), 0)
    elif ty == 'pop': add(fx, popsnd(600), t, db(-18), 0)
    elif ty == 'tick': add(fx, popsnd(900), t, db(-19), 0); add(fx, ding(1760, .3), t + .02, db(-26), 0)
    elif ty == 'bell': add(fx, chime(), t, db(-20), 0)
    elif ty == 'peek': add(fx, whoosh(.25, 600, 3000), t, db(-28), 0)
    elif ty == 'tap': add(fx, boxtap(), t, db(-24), 0)
    elif ty == 'cricket': add(fx, cricket(1.4), t, db(-24), .3)
    elif ty == 'thump': add(fx, thump(1.0, 80), t, db(-12), 0); add(fx, boxtap(), t, db(-16), 0)
    elif ty == 'creak': add(fx, creak(.8), t, db(-18), 0)
    elif ty == 'stamp': add(fx, stampthunk(), t, db(-11), 0)
    elif ty == 'mail': add(fx, ping(1568), t, db(-22), .3)
    elif ty == 'sparkle': add(fx, sparkle(), t, db(-20), 0)
    elif ty == 'swoosh': add(fx, whoosh(.4, 500, 4000), t, db(-22), 0)
    elif ty == 'send': add(fx, sendsnd(), t, db(-20), 0)
    elif ty == 'read': add(fx, tick(.8), t, db(-22), 0); add(fx, tick(.8), t + .08, db(-22), 0)
    elif ty == 'recv': add(fx, ping(1318.5), t, db(-17), 0)
    elif ty == 'flip': add(fx, paperflip(), t, db(-18), 0)
    elif ty == 'boom': add(fx, subdrop(2.6), t, db(-12), 0); add(fx, verb(taiko(48, 1.4), 2.0, .6, .4), t, db(-12), 0)
    elif ty == 'ready': add(fx, shing(), t, db(-18), -.3); add(fx, shing(), t + .12, db(-20), .3); add(fx, thump(.8, 120), t + .05, db(-20), 0)
    elif ty == 'door': add(fx, heavydoor(), t, db(-14), 0); add(fx, whoosh(.8, 200, 1500), t + .1, db(-22), 0)
    elif ty == 'magic': add(fx, magic(), t, db(-17), 0); add(fx, sparkle(), t + .3, db(-22), 0)
    elif ty == 'typing': add(fx, keys(4.0, 11), t - .5, db(-25), 0)
    elif ty == 'lights': add(fx, switch(), t, db(-18), 0); add(fx, whinedown(.6, 300, 60), t + .02, db(-30), 0)
# keyboards in the office, pencils in the test hall
add(fx, keys(2.5), 4.7, db(-29), 0); add(fx, scribble(5.0), S['test'] + .3, db(-31), 0); add(fx, scribble(2.5), S['dtest'] + .4, db(-31), 0)
# room tones per set
for s0, s1, lo, hi, g in [(0, T['scratch'], 60, 500, -33), (T['hush1'], S['intern'], 100, 1800, -38), (S['intern'], S['cap'], 100, 1500, -38), (S['cap'], S['doomin'], 60, 500, -34),
                          (S['doomin'], S['hrd'], 40, 300, -30), (S['hrd'], S['warkop'], 100, 1800, -38), (S['close'], DUR, 100, 1500, -40)]:
    seg_amb(s0, s1, roomtone(s1 - s0, lo, hi), db(g))
seg_amb(S['warkop'], S['close'], rain(S['close'] - S['warkop']) * .3 + murmur(S['close'] - S['warkop']) * .4, db(-34))
add(amb, cricket(S['close'] - S['warkop']) * .4, S['warkop'], db(-34), .4)
cutoff(fx, T['scratch'] + .5, .01, T['hush1']); cutoff(amb, T['scratch'] + .03, .01, T['hush1'])
cutoff(amb, T['cv'], .01, T['cv'] + .4)
for s in SHOT:
    if s not in ('hook', 'cv', 'hrd') and SHOT[s] > 1: add(fx, whoosh(.3, 600, 3000), SHOT[s] - .15, db(-31), 0)

on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-5.0)
if os.environ.get('MIXDEBUG'):
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    for e in EV('voice'):
        a = int(e['t'] * SR); b = a + int(1.5 * SR)
        print(e['id'], round(e['t'], 2), 'vo', round(rms(vo[a:b]), 1), 'mus', round(rms(mus[a:b] * db(-5) * db(-9)), 1), 'fx', round(rms(fx[a:b]), 1))

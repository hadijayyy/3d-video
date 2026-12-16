"""Mak lembur prakarya — mix (88 s). Everything synthesized (numpy, no samples).
Music follows the skit: a soft night lullaby on the clock, killed by a record scratch; an angry brass stab and a tense drone;
a sneaky comedy-heist groove (pizzicato bass, finger snaps, muted marimba) for the night mission and the family raid;
a bouncy montage beat for the production; a ticking clock, one second of silence and a choir 'ahhh' for the reveal;
a light school tune with a ding and a stamp; a music-box callback for "20 tahun kemudian", a second record scratch,
a phone ringback, then warm piano to the end. Foley: clock ticks, keys, knocks and a rolling shop door, cash register,
popsicle wrappers and sticks, brain-freeze shiver, glue squelch, cutter, pops, crickets, classroom murmur, city hum.
Events come from events.json. Writes out/mix.wav."""
import os, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 92 s, instruments, voices(), bus())
from sfx import click, heartbeat, step, thump   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
import re
_tl = open(os.path.join(HERE, '../_shared/timeline.js')).read()
CUT = {m[0]: float(m[1]) for m in re.findall(r"\{ id: '(\w+)', t0: ([\d.]+) \}", _tl)}   # shot starts, from timeline.js
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2))
r2 = np.random.default_rng(11)
def nzd(d): return r2.standard_normal(len(t_(d)))
def swell(d, a=.25, r=.35): x = t_(d); return np.minimum(1, x / max(a, 1e-3)) * np.minimum(1, np.maximum(0, (d - x) / max(r, 1e-3)))
def verb(x, d=1.6, tau=.45, wet=.35):
    ir = nzd(d) * np.exp(-t_(d) / tau); ir[0] = 0; y = fftconvolve(x, ir)[:len(x) + int(d * SR)]
    out = np.zeros(len(y)); out[:len(x)] = x * (1 - wet); return out + norm(y) * np.abs(x).max() * wet
def span(buf, x, t0, g, pan=0):
    add(buf, x, t0, g, pan)
def cutoff(buf, t, fade=.02):   # silence a buffer from t on (with a tiny fade so it doesn't click)
    a = int(t * SR); f = int(fade * SR); buf[a:a + f] *= np.linspace(1, 0, f)[:, None]; buf[a + f:] = 0
B = {k: first(k) for k in ['scratch', 'zoomhit', 'keys', 'roll', 'ching', 'dump', 'brainfreeze', 'squelch', 'cutter', 'choir', 'ding', 'stamp', 'dial', 'piano', 'cut2']}
B['scratch2'] = EV('scratch')[1]['t']; B['tick1'], B['tick2'] = [e['t'] for e in EV('tick')]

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

def scratch(d=.5):
    tt = t_(d); f = 900 * (1 + .9 * np.sin(2 * np.pi * tt / d * 1.5 - .5)); y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + bp(nzd(d), 500, 4000) * .6
    return norm(bp(y, 200, 5000)) * np.sin(np.pi * tt / d) ** .4
# —————————— foley ——————————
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


# —————————— extra instruments / foley for this film ——————————
def musicbox(p, vel=.6): return pl('music_box', p, None, vel)
def snap(vel=.7): d = .08; tt = t_(d); return norm(bp(nzd(d), 1500, 6000) * np.exp(-tt / .012) + hp(nzd(d), 5000) * np.exp(-tt / .003) * .6) * vel
def boing(d=.6):   # comic spring
    tt = t_(d); f = 180 + 120 * np.sin(2 * np.pi * 9 * tt) * np.exp(-tt / .25); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .25))
def slide(d=.5, f0=400, f1=1400):   # slide whistle
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f * (1 + .01 * np.sin(2 * np.pi * 6 * tt))) / SR) * np.sin(np.pi * tt / d) ** .5)
def jingle(d=.6):   # a bunch of keys
    y = np.zeros(len(t_(d)))
    for k in range(9):
        s = int(r2.uniform(0, d * .6) * SR); f = r2.uniform(2800, 6500); dd = .18; g = np.sin(2 * np.pi * f * t_(dd)) * env_exp(dd, .04) + bp(nzd(dd), 3000, 9000) * env_exp(dd, .006) * .5
        y[s:s + len(g)] += g[:len(y) - s] * r2.uniform(.4, 1)
    return norm(y)
def metalknock(): d = .5; tt = t_(d); return norm(lp(taiko(95, d), 1200) * .7 + sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / .12) * a for f, a in [(310, .5), (742, .35), (1290, .2)]) + bp(nzd(d), 1500, 5000) * np.exp(-tt / .01) * .4)
def rolldoor(d=1.6):   # rolling shutter going up: rattling slats
    tt = t_(d); rate = 14 + 10 * tt / d; ph = np.cumsum(rate) / SR
    y = bp(nzd(d), 500, 4000) * (.3 + .7 * np.abs(np.sin(np.pi * ph)) ** 8) + lp(nzd(d), 250) * .4
    return norm(y * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1))
def register(): return np.concatenate([norm(bp(nzd(.12), 400, 3000) * env_exp(.12, .03)) * .6, ding(2093, .9) * .9 + ding(2637, .9) * .4])
def wrapper(d=.35): tt = t_(d); return norm(bp(nzd(d), 2000, 9000) * (r2.random(len(tt)) < .25) * np.sin(np.pi * tt / d))
def woodclick(v=1.0): d = .06; tt = t_(d); f = r2.uniform(1600, 2600); return norm(np.sin(2 * np.pi * f * tt) * np.exp(-tt / .008) + bp(nzd(d), 2000, 7000) * np.exp(-tt / .004) * .5) * v
def shiver(d=.9):   # brain freeze: a trembling 'brrr'
    tt = t_(d); y = bp(nzd(d), 150, 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 28 * tt))) + np.sin(2 * np.pi * 110 * tt) * (.5 + .5 * np.sin(2 * np.pi * 28 * tt)) * .6
    return norm(y * np.sin(np.pi * tt / d) ** .4)
def squelch(d=.4): tt = t_(d); f = 300 + 500 * tt / d; return norm(lp(nzd(d), 1200) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(f) / SR / 30)) + np.sin(2 * np.pi * np.cumsum(f * .5) / SR) * np.exp(-tt / .1) * .5)
def cutterzip(d=.8): tt = t_(d); return norm(bp(nzd(d), 1200, 5000) * (.6 + .4 * np.sin(2 * np.pi * 45 * tt)) * np.sin(np.pi * tt / d) ** .3)
def stamp(): d = .5; tt = t_(d); return norm(lp(taiko(120, d), 1000) + hp(nzd(d), 2500) * np.exp(-tt / .006) * .5)
def ringback(d):   # 425 Hz, 1 s on / 3 s off, small phone speaker
    tt = t_(d); on = (tt % 4) < 1; return norm(bp(np.sin(2 * np.pi * 425 * tt) * on, 300, 3400) + np.sin(2 * np.pi * 425 * tt) * on * .2)
def crickets(d):
    out = np.zeros((len(t_(d)), 2)); tt = t_(d)
    for c in range(2):
        for k in range(3):
            f = 4200 + 400 * k + 120 * c; ph = r2.uniform(0, 6)
            g = (np.sin(2 * np.pi * (2.3 + .4 * k) * tt + ph) > .55) * (np.sin(2 * np.pi * 40 * tt) > 0)
            out[:, c] += np.sin(2 * np.pi * f * tt) * lp(g.astype(float), 300) * (.5 + .3 * k)
    return out / np.abs(out).max()
def addst(buf, x, t0, g):   # stereo bed
    a = int(t0 * SR); n = min(len(x), len(buf) - a); buf[a:a + n] += x[:n] * g
def chord(fn, ps, t, g, **kw):
    for i, p in enumerate(ps): add(mus, fn(p, **kw), t + i * .012, g, .3 * np.sin(i * 2.1))

SH = CUT
# —————————— music ——————————
# HOOK (0–4.62): a sleepy music-box lullaby in F over a soft pad, killed by the record scratch
lull = ['A5', 'C6', 'F5', 'A5', 'G5', 'E5', 'F5', 'C5', 'D5', 'F5', 'A5', 'G5']
for i, p in enumerate(lull):
    tt = .15 + i * .38
    if tt < B['scratch'] - .1: add(mus, musicbox(p, .55), tt, db(-14), .2 * np.sin(i))
add(mus, softpad(['F3', 'A3', 'C4'], B['scratch'], .45), 0, db(-18), 0)
cutoff(mus, B['scratch'] + .03)
add(fx, scratch(.45), B['scratch'] - .02, db(-8), 0)
# LEDAKAN (5.3–16.3): brass stab + taiko on the shout, then a low tense drone with a heartbeat pulse
add(mus, brass(['D2', 'A2', 'D3', 'F3', 'G#3'], .7, .9, 1300), B['zoomhit'], db(-10), 0)
add(mus, taiko(62, 1.2, 1.0), B['zoomhit'], db(-8), 0)
add(mus, drone('D2', SH['kunci'] - B['zoomhit'] - .5, .6, 240), B['zoomhit'] + .3, db(-15), 0)
t = 6.2
while t < SH['kunci'] - .3: add(mus, lp(taiko(52, .5, .6), 300), t, db(-19), 0); add(mus, lp(taiko(52, .5, .45), 300), t + .28, db(-22), 0); t += 1.2
add(mus, softpad(['D3', 'F3', 'A3'], SH['kunci'] - SH['lupa'], .4), SH['lupa'], db(-21), 0)
# MISI MALAM + KELUARGA (16.3–35.0): sneaky heist groove, 112 bpm; bigger (hats, clap, brass) from the family raid
BT = 60 / 112
walk = ['D2', 'F2', 'G2', 'G#2', 'A2', 'C3', 'A2', 'G2']
riff = ['D4', None, 'F4', 'G#4', 'A4', None, 'C5', 'A4']
t = SH['kunci'] + .05; k = 0
while t < SH['ukur'] - .1:
    big = t >= SH['dapur']
    add(mus, pizz(walk[k % 8], .8), t, db(-11), -.1)
    if k % 2 == 1: add(mus, snap(.7), t, db(-17), .35)
    if riff[k % 8] and (k // 8) % 2 == 1: add(mus, marimba(riff[k % 8], .25, .55), t, db(-16), .25)
    if big:
        add(mus, hat(.4), t + BT / 2, db(-22), .3)
        if k % 4 == 2: add(mus, clap(.7), t, db(-18), 0)
        if k % 8 == 0: add(mus, kick(.8), t, db(-15), 0)
        if k % 16 == 0: add(mus, brass(['D3', 'F3', 'A3'], .25, .55, 1500), t + BT * 3.5, db(-18), 0)
    t += BT; k += 1
cutoff(mus, SH['ukur'] - .02, .05)
# PRODUKSI montage (35.0–45.8): bouncy montage, 120 bpm, marimba + kick/clap; softens to a music box when the kid falls asleep
BT = .5; prog = [['F4', 'A4', 'C5'], ['G4', 'A#4', 'D5'], ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5']]; bas = ['F2', 'G2', 'A2', 'F2']
t = SH['ukur']; k = 0
while t < SH['jam3'] - .05:
    bar = (k // 8) % 4
    if t < SH['tidur']:
        add(mus, marimba(prog[bar][k % 3], .25, .6), t, db(-12), .3 * np.sin(k))
        if k % 2 == 0: add(mus, marimba(bas[bar], .6, .7), t, db(-12), 0)
        if k % 4 == 0: add(mus, kick(.8), t, db(-16), 0)
        if k % 4 == 2: add(mus, clap(.6), t, db(-19), 0)
        add(mus, shaker(.3), t + .25, db(-24), .4)
    elif k % 2 == 0: add(mus, musicbox(prog[bar][(k // 2) % 3], .45), t, db(-13), .2)
    t += BT / 2 if t < SH['tidur'] else BT / 2; k += 1
add(mus, softpad(['F3', 'A3', 'C4'], SH['jam3'] - SH['tidur'], .4), SH['tidur'], db(-20), 0)
# PEAK (45.8–55.6): a slow clock, Mak asks, 1 s of silence, then the choir 'ahhh' with bells
for i in range(int((B['choir'] - .2 - SH['jam3']) / 1.0) + 1):
    tt = SH['jam3'] + .1 + i * 1.0
    if tt < 48.6: add(fx, tick(.8), tt, db(-14), 0)
add(mus, softpad(['D3', 'F3', 'A3'], 48.6 - SH['jam3'], .35), SH['jam3'], db(-21), 0)
cutoff(mus, 48.65, .05)
add(mus, choir(['F3', 'A3', 'C4', 'F4'], 5.6, .7), B['choir'], db(-9), 0)
add(mus, choir(['C5', 'F5'], 4.0, .5), B['choir'] + .1, db(-15), 0)
for i, p in enumerate(['F5', 'A5', 'C6', 'F6', 'C6', 'A5']): add(mus, glock(p, 1.2, .6), B['choir'] + .2 + i * .22, db(-15), .3 * np.sin(i * 1.7))
add(mus, cymbal(3.0, .6), B['choir'], db(-20), 0)
add(mus, softpad(['F2', 'C3', 'A3'], SH['kelas'] - B['choir'], .5), B['choir'], db(-15), 0)
# SEKOLAH (55.6–68.2): a light school tune (kalimba + pizz), a ding for the thumbs up, a small fanfare for the 100
BT = .5; mel = ['C5', 'E5', 'G5', 'E5', 'F5', 'A5', 'G5', 'E5', 'D5', 'F5', 'E5', 'C5', 'D5', 'G4', 'C5', None]
t = SH['kelas'] + .05; k = 0
while t < SH['tahun'] - .1:
    if mel[k % 16]: add(mus, pl('kalimba', mel[k % 16], None, .5), t, db(-17), .2)
    if k % 2 == 0: add(mus, pizz(['C3', 'C3', 'F2', 'G2'][(k // 4) % 4], .6), t, db(-16), -.1)
    t += BT; k += 1
add(fx, ding(1760, 1.0), B['ding'], db(-12), .3)
add(fx, stamp(), B['stamp'], db(-8), 0)
for i, p in enumerate(['C4', 'E4', 'G4']): add(mus, brass([p], .18, .6, 1800), B['stamp'] + .1 + i * .16, db(-15), 0)
add(mus, brass(['C4', 'E4', 'G4', 'C5'], .9, .7, 1800), B['stamp'] + .58, db(-14), 0)
# 20 TAHUN KEMUDIAN (68.2–75.6): the lullaby comes back slower on a music box, then the second record scratch
for i, p in enumerate(lull):
    tt = SH['tahun'] + .3 + i * .55
    if tt < B['scratch2'] - .1: add(mus, musicbox(p, .5), tt, db(-11), .2 * np.sin(i))
add(mus, softpad(['F3', 'A3', 'C4'], B['scratch2'] - SH['tahun'], .45), SH['tahun'], db(-16), 0)
cutoff(mus, B['scratch2'] + .03)
add(fx, scratch(.45), B['scratch2'] - .02, db(-8), 0)
# ENDING (76.8–88): ringback on the phone, then warm piano: F – C/E – Dm – Bb – F, one last note under the CTA
add(fx, ringback(1.6), B['dial'], db(-20), 0)
pc = [(['F2', 'C3', 'F3', 'A3', 'C4'], 0), (['E2', 'C3', 'G3', 'C4'], 1.4), (['D2', 'A2', 'F3', 'A3', 'D4'], 2.8), (['A#1', 'F2', 'D3', 'F3', 'A#3'], 4.2)]
for ps, o in pc:
    for i, p in enumerate(ps): add(mus, verb(piano(p, 3.5, .55), 2.0, .6, .35), B['piano'] + o + i * .03, db(-13), .1 * (i - 2))
for i, p in enumerate(['A4', 'G4', 'F4', 'C5']): add(mus, verb(piano(p, 2.5, .45), 2.0, .6, .35), B['piano'] + .7 + i * 1.4, db(-15), .15)
for i, p in enumerate(['F2', 'C3', 'F3', 'A3', 'C4', 'F4']): add(mus, verb(piano(p, 4.0, .5), 2.4, .7, .4), B['cut2'] + .1 + i * .05, db(-14), .1 * (i - 2))

# —————————— foley ——————————
for i in range(int(B['scratch'] / 1.0) + 1): add(fx, tick(.9), .2 + i * 1.0, db(-15), -.2)    # wall clock in the hook
addst(amb, crickets(SH['kelas']) * .5, 0, db(-34))                     # night outside, all night long
addst(amb, roomtone(SH['kelas'], 60, 400), 0, db(-40))
add(fx, whoosh(.3, 600, 4000), B['zoomhit'] - .25, db(-14), 0)
add(fx, jingle(.6), B['keys'], db(-11), .3)
for e in EV('knock'): add(fx, metalknock(), e['t'], db(-9), 0)
add(fx, rolldoor(1.6), B['roll'], db(-12), 0)
add(fx, register(), B['ching'], db(-11), .2)
add(fx, tick(1.0), B['tick1'], db(-12), 0)
add(fx, wrapper(.5), B['dump'], db(-14), 0); add(fx, wrapper(.4), B['dump'] + .6, db(-16), .3)
for e in EV('stick'): add(fx, woodclick(.8), e['t'], db(-20), .3 * np.sin(e['t'] * 7))
add(fx, shiver(1.0), B['brainfreeze'], db(-11), 0); add(fx, boing(.6), B['brainfreeze'] + .05, db(-16), 0)
for e in EV('whoosh'): add(fx, whoosh(.35, 500, 3500), e['t'] - .2, db(-17), 0)
add(fx, squelch(.45), B['squelch'], db(-13), 0); add(fx, squelch(.4), B['squelch'] + .7, db(-15), .2); add(fx, squelch(.4), B['squelch'] + 1.3, db(-16), -.2)
add(fx, cutterzip(.9), B['cutter'], db(-15), 0)
for e in EV('pop'): add(fx, popsnd(700), e['t'], db(-15), 0)
add(fx, tick(1.0), B['tick2'], db(-12), 0)
addst(amb, murmur(SH['tahun'] - SH['kelas']) * .6, SH['kelas'], db(-30))  # classroom
addst(amb, roomtone(DUR - SH['tahun'], 50, 300), SH['tahun'], db(-38))      # city flat hum
add(fx, slide(.5, 1400, 500), B['scratch2'] + .4, db(-22), 0)

on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-0.5, duck_db=-7.0)

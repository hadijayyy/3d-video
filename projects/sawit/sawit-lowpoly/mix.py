"""11 Pemain MU vs 1 Biji Sawit — mix (74.5 s). Everything synthesized (numpy, no samples):
music = a trailer-style cue: drone + riser + BOOM for the hook, a confident marimba/kick groove, a tense ostinato for the last minutes,
near-silence + heartbeat under the slow motion, a brassy (sawtooth) D-major blast for the goal, a slow anthem after, an epic finish
cut by a record scratch. Foley = referee whistle, kicks, whooshes, post clangs, net swish, crowd bed / "ooh" / roar / applause,
trophy and crown sparkles. Events come from events.json. Writes out/mix.wav."""
import os, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 74.5 s, instruments, voices(), bus())
from sfx import click, heartbeat, roar   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {e['shot']: e['t'] for e in EV('cut')}
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2))
r2 = np.random.default_rng(7)
def add2(buf, x, t0, g): a = int(t0 * SR); b = min(len(buf), a + len(x)); buf[a:b] += x[:b - a] * g
def swell(d, a=.25, r=.35): x = t_(d); return np.minimum(1, x / a) * np.minimum(1, np.maximum(0, (d - x) / r))
def nzd(d): return r2.standard_normal(len(t_(d)))
def verb(x, d=1.6, tau=.45, wet=.35):
    ir = nzd(d) * np.exp(-t_(d) / tau); ir[0] = 0; y = fftconvolve(x, ir)[:len(x) + int(d * SR)]
    out = np.zeros(len(y)); out[:len(x)] = x * (1 - wet); return out + norm(y) * np.abs(x).max() * wet
B = {k: first(k) for k in ['boom', 'whistle', 'kick', 'hush', 'late', 'odd', 'rock', 'roll', 'panic', 'keeper', 'sweep', 'hit', 'dive', 'line', 'roar', 'score', 'ft', 'trophy', 'crown', 'freeze']}

# —————————— instruments ——————————
def saw(f, d, n=24):
    tt = t_(d); return sum(np.sin(2 * np.pi * f * k * tt + k) / k for k in range(1, n) if f * k < SR * .45)
def brass(ps, d, vel=.7, bright=1800, att=.06):
    """sawtooth 'brass' chord with a filter that opens on the attack"""
    tt = t_(d + .4); y = np.zeros(len(tt))
    for p in ps:
        for dt in (-.003, .003): y += saw(hz(p) * (1 + dt), d + .4)
    e = np.minimum(1, tt / att) * np.where(tt > d, np.exp(-(tt - d) / .18), 1)
    lo = lp(y, bright * 1.6) * .6 + lp(y, bright * .5) * .4
    return norm(lo * e) * vel
def drone(p, d, vel=.6, cut=320):
    tt = t_(d); y = saw(hz(p), d) + .6 * saw(hz(p) * 1.003, d) + .5 * np.sin(2 * np.pi * hz(p) / 2 * tt)
    return norm(lp(y, cut)) * swell(d, d * .4, .6) * vel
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
def cymbal(d=2.2, vel=.8): tt = t_(d); return norm(hp(nzd(d), 4500) * np.exp(-tt / .7) + bp(nzd(d), 2500, 6000) * np.exp(-tt / .25) * .5) * vel
def riser(d, lo=300, hi=5000, vel=.6):
    tt = t_(d); out = np.zeros(len(tt)); n = nzd(d)
    for i in range(0, len(n), 960):
        j = min(len(n), i + 960); f = lo * (hi / lo) ** (i / len(n)); out[i:j] = bp(n[max(0, i - 4000):j], f * .7, min(f * 1.4, 20000))[-(j - i):]
    return norm(out * (tt / d) ** 2) * vel
def subdrop(d=2.6, vel=1.0):
    tt = t_(d); fr = 28 + 60 * np.exp(-tt / .35); return norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / .9)) * vel

# —————————— music ——————————
BEAT = .5
# A — hook: drone + accelerating ticks + riser, then BOOM
add(mus, drone('D2', B['boom'] + .3, .6), 0, db(-10), 0)
for k in range(40):
    t = .15 + 3.0 * (1 - (1 - k / 40) ** 1.6)
    if t >= B['boom'] - .05: break
    add(mus, click(1.6, .5), t, db(-22 + 6 * k / 40), .3 * np.sin(k))
add(mus, riser(1.6, 400, 7000), B['boom'] - 1.6, db(-16), 0)
boom = subdrop() + np.pad(lp(nzd(1.2), 500) * env_exp(1.2, .18), (0, len(t_(2.6)) - len(t_(1.2)))) * .6
add(mus, verb(norm(boom), 2.0, .6, .3), B['boom'], db(-3), 0)
add(mus, brass(['D2', 'A2', 'D3', 'F3'], 3.2, .8, 900), B['boom'], db(-9), 0)
for t in [B['boom'], 4.25, 5.25, 5.75, 6.25]: add(mus, verb(taiko(64 if t == B['boom'] else 78), 1.2, .35, .3), t, db(-6 if t == B['boom'] else -9), 0)
# B — confidence groove (D major, 120 bpm) 6.75–17.75
PROG_C = [('D', ['D3', 'A3', 'F#4', 'A3', 'D4', 'A3', 'F#4', 'A3'], 'D2'), ('G', ['G2', 'D3', 'B3', 'D3', 'G3', 'D3', 'B3', 'D3'], 'G1'),
          ('A', ['A2', 'E3', 'C#4', 'E3', 'A3', 'E3', 'C#4', 'E3'], 'A1'), ('D', ['D3', 'A3', 'F#4', 'A3', 'D4', 'A3', 'F#4', 'A3'], 'D2')]
def groove(t0, t1, prog, kick_g=-9, clap_g=-15, hats=False, arp_g=-8, stabs=None):
    k = 0; t = t0
    while t < t1 - .01:
        name, arp, bass = prog[k % len(prog)]
        for i, p in enumerate(arp):
            tt = t + i * .25
            if tt >= t1: break
            add(mus, marimba(p, .3, .55 if i % 2 == 0 else .4), tt, db(arp_g), -.25 if i % 2 else .25)
        for b in range(4):
            tb = t + b * BEAT
            if tb >= t1: break
            add(mus, kick(), tb, db(kick_g), 0)
            if b % 2: add(mus, clap(), tb, db(clap_g), .1)
            if hats: add(mus, hat(), tb + .25, db(-24), -.3)
        add(mus, marimba(bass, .9, .6), t, db(-7), 0)
        if stabs: add(mus, brass(stabs[k % len(stabs)], .35, .6, 2200), t, db(-15), 0)
        k += 1; t += 4 * BEAT
groove(6.75, 17.75, PROG_C)
for i, p in enumerate(['A5', 'B5', 'A5', 'F#5', 'D5', '', 'E5', 'D5']):   # the smug little tune under "this should be easy"
    if p: add(mus, glock(p, .4, .5), 14.75 + i * .25, db(-15), .3)
# C — whistle, then the attack (Bm G D A), brass stabs
PROG_A = [('Bm', ['B2', 'F#3', 'D4', 'F#3', 'B3', 'F#3', 'D4', 'F#3'], 'B1'), ('G', ['G2', 'D3', 'B3', 'D3', 'G3', 'D3', 'B3', 'D3'], 'G1'),
          ('D', ['D3', 'A3', 'F#4', 'A3', 'D4', 'A3', 'F#4', 'A3'], 'D2'), ('A', ['A2', 'E3', 'C#4', 'E3', 'A3', 'E3', 'C#4', 'E3'], 'A1')]
groove(18.25, 27.25, PROG_A, kick_g=-8, clap_g=-14, hats=True, stabs=[['B3', 'D4', 'F#4'], ['G3', 'B3', 'D4'], ['A3', 'D4', 'F#4'], ['A3', 'C#4', 'E4']])
# D — frustration: thin, falling
add(mus, softpad(['B2', 'D3', 'F#3'], 2.4, .5), 27.25, db(-14), 0)
for i, p in enumerate(['F#5', 'E5', 'D5', 'C#5', 'B4']): add(mus, glock(p, .6, .4), 27.4 + i * .45, db(-18), .2)
add(mus, marimba('B1', 1.5, .6), 27.25, db(-7), 0)
# E — hush (silence) + a single bowed tone on the seed
add(mus, bowed('D4', 2.6, .5), B['hush'] + .3, db(-18), 0); add(mus, bowed('A4', 1.8, .4), B['hush'] + 1.6, db(-22), .2)
add(mus, celesta('D6', 1.2, .35), 32.0, db(-20), .3)
# F — last minutes: ostinato (Dm), clock ticks, riser
t = B['late']
while t < CUT['roll'] - .01:
    for i, p in enumerate(['D2', 'D2', 'F2', 'D2']): add(mus, marimba(p, .25, .55 if i == 0 else .4), t + i * .25, db(-6), 0)
    add(mus, click(.9, .7), t, db(-18), -.4); add(mus, click(1.2, .7), t + .5, db(-18), .4)
    t += 1.0
add(mus, drone('D2', CUT['roll'] - B['late'], .5, 260), B['late'], db(-12), 0)
add(mus, riser(2.0, 300, 6000), CUT['roll'] - 2.0, db(-15), 0)
# G — the chase (Dm Bb C A), taiko 8ths, stabs
PROG_H = [('Dm', ['D3', 'A3', 'F4', 'A3', 'D4', 'A3', 'F4', 'A3'], 'D2'), ('Bb', ['Bb2', 'F3', 'D4', 'F3', 'Bb3', 'F3', 'D4', 'F3'], 'Bb1'),
          ('C', ['C3', 'G3', 'E4', 'G3', 'C4', 'G3', 'E4', 'G3'], 'C2'), ('A', ['A2', 'E3', 'C#4', 'E3', 'A3', 'E3', 'C#4', 'E3'], 'A1')]
groove(CUT['roll'], 46.1, PROG_H, kick_g=-8, clap_g=-15, hats=True, arp_g=-8, stabs=[['D4', 'F4', 'A4'], ['D4', 'F4', 'Bb4'], ['E4', 'G4', 'C5'], ['E4', 'A4', 'C#5']])
for k in range(int((46.1 - CUT['converge']) / .25)): add(mus, taiko(90, .4, .6), CUT['converge'] + k * .25, db(-15 + 4 * k / 9), 0)
# H — slow motion: low drone + heartbeat (foley) + riser into the goal
add(mus, drone('D1', B['roar'] - 46.1, .6, 180), 46.1, db(-10), 0)
add(mus, riser(1.6, 200, 8000, .8), B['roar'] - 1.6, db(-12), 0)
# I — GOAL: brass D major blast + taiko + cymbal, glock run, then a triumphant groove
R = B['roar']
add(mus, verb(brass(['D3', 'F#3', 'A3', 'D4', 'F#4'], 2.2, .9, 2600), 1.8, .5, .3), R, db(-5), 0)
add(mus, verb(taiko(60, 1.2), 1.5, .5, .3), R, db(-3), 0); add(mus, cymbal(), R, db(-11), .2)
for i, p in enumerate(['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6']): add(mus, glock(p, .6, .5), R + .1 + i * .07, db(-14), -.3 + .12 * i)
PROG_V = [('D', ['D3', 'A3', 'F#4', 'A3', 'D4', 'A3', 'F#4', 'A3'], 'D2'), ('G', ['G2', 'D3', 'B3', 'D3', 'G3', 'D3', 'B3', 'D3'], 'G1')]
groove(R + 2.25, CUT['fulltime'], PROG_V, kick_g=-10, clap_g=-16, arp_g=-11, stabs=[['D4', 'F#4', 'A4'], ['D4', 'G4', 'B4']])
# J — aftermath: slow anthem (pad + kalimba), swell into the hero, trophy sparkle
for k, (ch, mel) in enumerate([(['D3', 'F#3', 'A3'], ['F#5', 'E5', 'D5']), (['B2', 'D3', 'F#3'], ['D5', 'E5', 'F#5']), (['G2', 'B2', 'D3'], ['G5', 'F#5', 'E5']),
                               (['A2', 'C#3', 'E3'], ['E5', 'F#5', 'A5']), (['D3', 'F#3', 'A3'], ['F#5', 'A5', 'D6']), (['G2', 'B2', 'D3'], ['B5', 'A5', 'G5'])]):
    t0 = CUT['fulltime'] + k * 2.0
    add(mus, softpad(ch, 2.1, .5), t0, db(-13), 0); add(mus, marimba(ch[0], 1.2, .55), t0, db(-8), 0)
    for i, p in enumerate(mel): add(mus, pl('kalimba', p, None, .6), t0 + i * .5, db(-10), .2)
for k, ch in enumerate([['D3', 'F#3', 'A3'], ['G2', 'B2', 'D3'], ['A2', 'C#3', 'E3']]):
    add(mus, brass(ch, 1.9, .5, 1200), CUT['hero'] + k * 2.0, db(-15), 0)
for i, p in enumerate(['A5', 'D6', 'F#6', 'A6', 'D7']): add(mus, celesta(p, 1.0, .5), B['trophy'] + .25 + i * .08, db(-12), -.3 + .15 * i)
# K — finale: taiko build, brass melody, crown ding, GOAT hit, record scratch
t = CUT['goat']
while t < B['freeze'] - .01:
    add(mus, taiko(70, .7, .8), t, db(-9), 0); add(mus, taiko(95, .4, .5), t + .75, db(-14), 0); t += 1.0
for i, (p, d) in enumerate([('D4', .5), ('F#4', .5), ('A4', .5), ('D5', 1.0), ('C#5', .5), ('B4', .5), ('A4', 1.0)]):
    add(mus, brass([p], d * .9, .6, 2400), CUT['goat'] + .1 + sum(x[1] for x in [('D4', .5), ('F#4', .5), ('A4', .5), ('D5', 1.0), ('C#5', .5), ('B4', .5), ('A4', 1.0)][:i]), db(-12), 0)
add(mus, verb(brass(['D3', 'A3', 'D4', 'F#4', 'A4'], 1.8, .9, 3000), 1.5, .5, .3), 71.75, db(-6), 0); add(mus, cymbal(2.0), 71.75, db(-12), -.2)
for i, p in enumerate(['D6', 'F#6', 'A6']): add(mus, glock(p, 1.2, .55), B['crown'] + .05 + i * .06, db(-12), (-.3, 0, .3)[i])
# the record scratch stops the music dead
F = B['freeze']; cut = int(F * SR); mus[cut:] *= np.exp(-np.arange(N - cut) / (.03 * SR))[:, None]
def scratch(d=.5):
    tt = t_(d); f = 900 * (1 + .9 * np.sin(2 * np.pi * tt / d * 1.5 - .5)); y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + bp(nzd(d), 500, 4000) * .6
    return norm(bp(y, 200, 5000)) * np.sin(np.pi * tt / d) ** .4
add(mus, scratch(), F - .02, db(-4), 0)
f = int(.6 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5

# —————————— foley ——————————
def pea_whistle(d=.8):
    tt = t_(d); fl = 1 + .045 * np.sign(np.sin(2 * np.pi * 34 * tt)); y = np.sin(2 * np.pi * np.cumsum(2850 * fl) / SR) + bp(nzd(d), 2400, 3600) * .3
    e = np.minimum(1, tt / .02) * np.minimum(1, (d - tt) / .05); return norm(y * e)
def ballkick(v=1.0):
    d = .18; tt = t_(d); fr = 90 + 160 * np.exp(-tt / .02); return norm(np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-tt / .05) + hp(nzd(d), 2000) * np.exp(-tt / .006) * .7) * v
def clang(v=1.0):
    d = 1.4; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / tau) for f, a, tau in [(523, 1, .5), (1187, .7, .35), (1873, .5, .25), (2730, .35, .18), (3620, .2, .1)]) + hp(nzd(d), 3000) * np.exp(-tt / .005)) * v
def netswish(d=.6):
    tt = t_(d); return norm(bp(nzd(d), 1800, 7000) * (np.abs(np.sin(2 * np.pi * 18 * tt)) ** 2 * .6 + .4) * np.exp(-tt / .18))
def heart(): return heartbeat(1.0)
add(fx, pea_whistle(.35), B['whistle'], db(-21), .2); add(fx, pea_whistle(.85), B['whistle'] + .45, db(-21), .2)
add(fx, ballkick(), B['kick'], db(-18), 0)
for e in EV('shot'):
    add(fx, ballkick(), e['t'], db(-17 if e['k'] < 2 else -21), r2.uniform(-.4, .4))
    add(fx, whoosh(.3, 800, 4000), e['t'] + .15, db(-28), r2.uniform(-.6, .6))
    if e['post']: add(fx, clang(), e['t'] + (.55 if e['k'] == 1 else .5), db(-15 if e['k'] == 1 else -19), r2.uniform(-.3, .3))
# full time whistle
add(fx, pea_whistle(.4), B['ft'] - .05, db(-22), -.2); add(fx, pea_whistle(.4), B['ft'] + .5, db(-22), -.2); add(fx, pea_whistle(1.1), B['ft'] + 1.0, db(-21), -.2)
# the seed: rock (tiny taps), roll (gritty rumble), the hit, flight whoosh (slowed), net
for k in range(6): add(fx, click(.6, .6), B['rock'] + k * .075, db(-26), 0)
d = B['hit'] - B['roll']; tt = t_(d); add(fx, norm(lp(nzd(d), 900) * (.3 + .7 * (tt / d)) * (.6 + .4 * np.abs(np.sin(2 * np.pi * tt * (2 + 6 * tt / d))))), B['roll'], db(-28), 0)
add(fx, verb(norm(lp(ballkick(), 1200)), 1.2, .4, .4), B['hit'], db(-10), 0)
add(fx, verb(lp(whoosh(1.6, 150, 1200), 2000), 1.0, .4, .4), B['hit'] + .2, db(-20), .3)
add(fx, verb(lp(whoosh(1.0, 120, 900), 2000), 1.0, .4, .4), B['dive'], db(-20), -.3)
add(fx, netswish(), B['line'] + .05, db(-14), 0)
# heartbeat under the slow motion
t = 46.1
while t < B['line']: add(fx, heart(), t, db(-15), 0); t += .9
# panic: a few quick boot scuffs, then the pack's stampede
for k in range(10): add(fx, ballkick(.4), B['panic'] + k * .19, db(-33), r2.uniform(-.5, .5))
for k in range(int((46.1 - CUT['converge']) / .09)): add(fx, lp(ballkick(.5), 1500), CUT['converge'] + k * .09 + r2.uniform(0, .05), db(-31), r2.uniform(-.7, .7))
# hero / crown / confetti
add(fx, ding(1760, 1.2), B['trophy'] + .25, db(-22), -.2); add(fx, ding(2349, 1.4), B['crown'] + .02, db(-18), 0)
d = B['freeze'] - B['crown']; add(fx, norm(hp(nzd(d), 4000) * (np.random.default_rng(3).random(len(t_(d))) > .985)) * swell(d, .4, .4), B['crown'], db(-36), 0)
# camera flashes clicks (goal)
for k in range(24): add(fx, click(1.8, .5), R + .3 + r2.uniform(0, 3.8), db(-30), r2.uniform(-.8, .8))
# a soft whoosh on the bigger cuts
for s in ('warmup', 'kickoff', 'barrage', 'late', 'converge', 'fulltime', 'hero', 'goat'): add(fx, whoosh(.35, 600, 3000), CUT[s] - .18, db(-30), 0)

# —————————— crowd ——————————
def crowd_bed(d):
    out = np.zeros((len(t_(d)), 2)); tt = t_(d)
    for c in range(2):
        y = np.zeros(len(tt))
        for f0, f1, a in [(250, 700, 1), (600, 1500, .8), (1400, 3200, .45)]: y += bp(nzd(d), f0, f1) * a * (.7 + .3 * np.sin(2 * np.pi * tt * (.17 + .05 * c + f0 / 9000) + c))
        out[:, c] = norm(y)
    return out
def formant(d, fs, bw=1.25):
    n = nzd(d); return norm(sum(bp(n, f / bw, f * bw) * a for f, a in fs))
def cheer(d, peak=1.0):
    tt = t_(d); y = formant(d, [(750, 1), (1200, .8), (2600, .35)]) * .7 + bp(nzd(d), 300, 6000) * .4
    for k in range(40):   # individual whoops
        s = r2.uniform(0, d * .7); dd = r2.uniform(.3, .9); f0 = r2.uniform(300, 650); x = t_(dd)
        w = np.sin(2 * np.pi * np.cumsum(f0 * (1 + .25 * np.sin(np.pi * x / dd)) * (1 + .01 * np.sin(2 * np.pi * 6 * x))) / SR) * np.sin(np.pi * x / dd) ** 2
        a = int(s * SR); y[a:a + len(w)] += w[:len(y) - a] * .12
    e = np.minimum(1, tt / .25) * np.exp(-np.maximum(0, tt - .6) / (d * .5)); return norm(y * e) * peak
def ooh(d=1.4):
    tt = t_(d); return norm(formant(d, [(380, 1), (850, .5)]) * np.sin(np.pi * tt / d) ** 1.5)
def applause(d):
    y = np.zeros(len(t_(d)))
    for k in range(int(d * 260)):
        s = int(r2.uniform(0, d - .03) * SR); c = bp(nzd(.02), 1200, 6000) * env_exp(.02, .003) * r2.uniform(.3, 1); y[s:s + len(c)] += c[:len(y) - s]
    return norm(y) * swell(d, .5, 1.2)
bed = crowd_bed(DUR)
lvl = np.interp(t_(DUR), [0, 3.2, 3.3, 6.7, 17.7, 18, 29.7, 29.8, 33.2, 46.0, 46.2, 50.5, 50.6, 54.7, 67.2, 73.6, 73.7, DUR],
                          [.7, .9, .5, .6, .8, .9, .9, .25, .55, .8, .25, .25, 1.0, .7, .7, .85, .2, .15])
add2(amb, bed * lvl[:, None], 0, db(-32))
d = 46.1 - CUT['converge']; add(amb, roar(d, 1.0) * np.linspace(.4, 1, len(t_(d))), CUT['converge'], db(-30), 0)
# "ooh" after misses, louder on the post hits
for e in EV('shot'):
    if e['k'] < 2 or e['k'] % 4 == 0 or e['post']: add(amb, ooh(1.6), e['t'] + .45, db(-27 if e['post'] else -31), r2.uniform(-.3, .3))
add(amb, ooh(2.0), CUT['frustrate'] + .2, db(-22), 0)
# the eruption
add(amb, cheer(4.5, 1.0), R - .05, db(-17), -.15); add(amb, cheer(4.5, 1.0), R + .02, db(-17), .15)
add(amb, roar(4.0, 1.0), R, db(-21), 0)
add(amb, applause(CUT['hero'] - CUT['fulltime'] + 1), CUT['fulltime'], db(-22), 0)
add(amb, cheer(3.5, .8), 71.75, db(-20), 0); add(amb, applause(B['freeze'] - CUT['goat']), CUT['goat'], db(-22), .1)
# slow motion: everything muffled (apply a low-pass to the crowd during it)
a, b = int(46.1 * SR), int(R * SR)
for c in range(2): amb[a:b, c] = lp(amb[a:b, c], 500) * 1.6
# after the scratch: silence except a faint murmur
amb[int(B['freeze'] * SR):] *= .35

on = voices(E, vo)
g0 = int(first('roar') * SR); vo[g0:g0 + int(3.6 * SR)] *= db(3)   # the commentator's held GOOOL rides on top of the roar
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-5.5)
if os.environ.get('MIXDEBUG'):   # per-line voice-over-bed report
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    for e in EV('voice'):
        a = int(e['t'] * SR); b = a + int(1.5 * SR)
        print(e['id'], round(e['t'], 2), 'vo', round(rms(vo[a:b]), 1), 'mus', round(rms(mus[a:b] * db(-5.5) * db(-9)), 1), 'fx', round(rms(fx[a:b]), 1), 'amb', round(rms(amb[a:b]), 1))

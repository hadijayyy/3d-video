"""Jalan Tol Feromon — Low-poly mix (60 s): a 120 bpm cue in C (marimba pulse, kalimba lead, celesta/glock sparkle, a soft pad
under the pheromone scenes; no piano, no strings) + synthesized ant foley (tiny footstep patter that follows who is walking,
the scout's steps, scent shimmer, a "hup" for the lift, thumps for the carried cookie). Events come from events.json. Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 60 s, instruments, voices(), bus())
from sfx import click   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {e['shot']: e['t'] for e in EV('cut')}
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2))
r2 = np.random.default_rng(77)
def add2(buf, x, t0, g): a = int(t0 * SR); b = min(len(buf), a + len(x)); buf[a:b] += x[:b - a] * g
def swell(d, a=.25, r=.35): x = t_(d); return np.minimum(1, x / a) * np.minimum(1, np.maximum(0, (d - x) / r))

# —— music: bars of 4 beats (2 s) from 0.25 s ——
CH = {
    'C': (['C3', 'G3', 'E4', 'G3', 'D5', 'G3', 'E4', 'G3'], 'C2'), 'Am': (['A2', 'E3', 'C4', 'E3', 'B4', 'E3', 'C4', 'E3'], 'A1'),
    'F': (['F2', 'C3', 'A3', 'C3', 'G4', 'C3', 'A3', 'C3'], 'F1'), 'G': (['G2', 'D3', 'B3', 'D3', 'A4', 'D3', 'B3', 'D3'], 'G1'),
    'Em': (['E3', 'B3', 'G4', 'B3', 'D5', 'B3', 'G4', 'B3'], 'E2'), 'Dm': (['D3', 'A3', 'F4', 'A3', 'C5', 'A3', 'F4', 'A3'], 'D2'),
}
PROG = (['C', 'Am', 'F'] +                                       # hook 0.25–6.25
        ['Am', 'F', 'C', 'G', 'Am', 'G'] +                       # scout 6.25–18.25
        ['F', 'Em', 'Dm', 'G', 'F', 'Em', 'Dm'] +                # pheromone / antenna / follow 18.25–32.25
        ['C', 'G', 'Am', 'F', 'C', 'G'] +                        # two routes 32.25–44.25
        ['C', 'F', 'G', 'C', 'F', 'G', 'C', 'C'])                # column → end 44.25–60
PAD = (CUT['phero'], CUT['paths'])
for k, name in enumerate(PROG):
    t0 = .25 + 2 * k
    if t0 >= DUR - 1: break
    arp, bass = CH[name]
    soft = PAD[0] <= t0 < PAD[1]
    for i, p in enumerate(arp):
        t = t0 + i * .25
        if t0 == .25 and i < 2: continue
        if soft and i % 2: continue
        add(mus, marimba(p, .35, (.5 if i % 2 == 0 else .36) * (.85 if soft else 1)), t, db(-7), -.25 if i % 2 else .25)
    for b in ((0, 1) if not soft else (0,)): add(mus, marimba(bass, .9, .55), t0 + b, db(-6), 0)
    if soft: add(mus, softpad(arp[1:4], 1.9, .35), t0, db(-17), 0)
# lead phrases on story beats
for t, notes in [(first('scout_out'), ['E5', 'G5', 'A5']), (first('found'), ['C6', 'E6', 'G6', 'C7']), (first('home'), ['G5', 'E5', 'D5', 'C5']),
                 (first('sniff'), ['A5', 'G5', 'A5']), (first('thicken'), ['C5', 'E5', 'G5', 'C6', 'E6']), (first('carry'), ['G4', 'C5', 'E5', 'G5'])]:
    for i, p in enumerate(notes): add(mus, pl('kalimba', p, None, .5), t + i * .25, db(-8), .2)
for e in EV('label'): add(mus, celesta('E6', .8, .4), e['t'], db(-14), .3)
# the long route fades: a falling glock line
for i, p in enumerate(['G6', 'E6', 'D6', 'C6', 'A5', 'G5']): add(mus, glock(p, .5, .35), first('fade') + .5 + i * .25, db(-17), .35)
R = first('resolve')
for p, pan in [('C3', -.2), ('G3', .2), ('E4', -.1), ('C5', .1)]: add(mus, marimba(p, .8, .55), R, db(-6), pan)
for i, p in enumerate(['E5', 'G5', 'C6']): add(mus, celesta(p, 2.0, .5), R + .08 * i, db(-9), (-.3, 0, .3)[i])
f = int(1.2 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5

# —— ant foley ——
def tick(f=4200, d=.012):   # one tiny footstep: a short, bright, dry click
    x = t_(d); return norm(bp(nz(d), f * .6, min(f * 1.6, 15000)) * env_exp(d, .0018) + np.sin(2 * np.pi * f * x) * env_exp(d, .002) * .3)
def patter(t0, t1, rate, gain, pan=0, spread=.5):   # many feet: random ticks, rate per second
    n = int((t1 - t0) * rate)
    for k in range(n):
        t = t0 + r2.random() * (t1 - t0); add(fx, tick(r2.uniform(3000, 6500)), t, db(gain + r2.uniform(-4, 2)), pan + r2.uniform(-spread, spread))
patter(0, CUT['scout'], 34, -36)                                     # hook: the column
for k in range(int((first('found') - first('scout_out')) / .11)):    # the scout alone: regular steps
    add(fx, tick(4800 + 300 * (k % 3)), first('scout_out') + k * .11, db(-31), .15 * np.sin(k * .7))
patter(first('home') + .3, CUT['antenna'], 9, -33, -.1, .2)          # scout going home
patter(CUT['follow'], CUT['paths'], 16, -35)
patter(CUT['paths'], CUT['column'], 30, -38, 0, .8)
patter(CUT['column'], CUT['lift'], 30, -34)
patter(CUT['lift'], CUT['team'], 10, -35, .2)
patter(CUT['team'], CUT['end'], 22, -33, -.1)
patter(CUT['end'], DUR - .5, 26, -38)
# found: sparkle (a little run of glassy dings)
for i in range(7): add(fx, ding(2400 + 330 * i, .4), first('found') + .25 + .05 * i, db(-30), -.3 + .1 * i)
# pheromone: a soft shimmering bed while the trail is laid and smelled
def shimmer(d):
    x = t_(d); y = sum(np.sin(2 * np.pi * f * x + 3 * np.sin(2 * np.pi * .3 * x + f)) for f in (1320, 1760, 1980, 2640)) * (.6 + .4 * np.sin(2 * np.pi * .7 * x))
    return norm(y) * swell(d, .8, .8)
add(amb, shimmer(CUT['follow'] - first('home')), first('home'), db(-38), 0)
# antenna: sniff blips
for k in range(6): add(fx, whoosh(.18, 2000, 6000), first('sniff') + .35 + k * .42, db(-35), -.2 + .08 * k)
# two routes: thickening swell, then the long route's fade
d = first('fade') - first('thicken') + 1.0; add(amb, shimmer(d) * np.linspace(.3, 1, len(t_(d))), first('thicken'), db(-36), -.3)
# lift: a "hup" (low knock + rising pop); team: soft thumps as the cookie leaves the ground and moves
def knock(f=300, d=.2):
    x = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * m * x) * env_exp(d, tau) for m, a, tau in [(1, 1, .04), (2.7, .4, .015)]) + hp(nz(d), 2000) * env_exp(d, .002) * .4)
def rise(d=.25):
    x = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(500 * (1 + 2.5 * x / d)) / SR) * np.sin(np.pi * x / d))
add(fx, knock(260), first('lift') - .05, db(-24), 0); add(fx, rise(), first('lift'), db(-28), 0)
add(fx, knock(200, .3), first('carry') - .25, db(-23), 0)
for k in range(6): add(fx, knock(240 + 15 * (k % 2), .12), first('carry') + .35 + k * .45, db(-31), -.2 + .08 * k)
# cuts: a soft whoosh on the bigger moves
for s in ('phero', 'paths', 'end'): add(fx, whoosh(.35, 600, 3000), CUT[s] - .2, db(-34), 0)
# a light breeze bed under everything
bz = np.stack([lp(brown(DUR), 700) for _ in range(2)], 1); add2(amb, norm(bz), 0, db(-44))

on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-3.5)

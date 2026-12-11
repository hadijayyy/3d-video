"""Perjalanan Satu Sendok Madu — Low-poly mix (61 s): a 120 bpm cue in F (marimba pulse, kalimba lead, celesta/glock sparkle,
soft pad inside the hive; no piano, no strings) + synthesized bee foley (buzz that follows who is flying, waggle buzz,
fanning drone) + honey drips, pops, wax clicks. Every event comes from events.json (the page's EV). Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 61 s, instruments, voices(), bus())
from sfx import click   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {e['shot']: e['t'] for e in EV('cut')}
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2)); mus = np.zeros((N, 2))
tt = t_(DUR)
def add2(buf, x, t0, g):   # stereo source (n, 2) into a stereo buffer
    a = int(t0 * SR); b = min(len(buf), a + len(x)); buf[a:b] += x[:b - a] * g

# —— music: bars of 4 beats (2 s) from 0.25 s ——
CH = {   # chord tones (arpeggio) and bass
    'F': (['F3', 'C4', 'A4', 'C4', 'E5', 'C4', 'A4', 'C4'], 'F2'), 'Dm': (['D3', 'A3', 'F4', 'A3', 'C5', 'A3', 'F4', 'A3'], 'D2'),
    'Bb': (['Bb2', 'F3', 'D4', 'F3', 'A4', 'F3', 'D4', 'F3'], 'Bb1'), 'C': (['C3', 'G3', 'E4', 'G3', 'D5', 'G3', 'E4', 'G3'], 'C2'),
    'Gm': (['G2', 'D3', 'Bb3', 'D3', 'F4', 'D3', 'Bb3', 'D3'], 'G1'), 'Am': (['A2', 'E3', 'C4', 'E3', 'G4', 'E3', 'C4', 'E3'], 'A1'),
    'Csus': (['C3', 'G3', 'F4', 'G3', 'Bb4', 'G3', 'F4', 'G3'], 'C2'),
}
PROG = (['F', 'Dm', 'Bb'] +                                  # hook 0.25–6.25
        ['Bb', 'F', 'Gm', 'C', 'Bb', 'F', 'Gm', 'C'] +      # hive + dance 6.25–22.25
        ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Dm'] +            # flight + meadow 22.25–36.25
        ['Dm', 'Bb', 'Gm', 'Csus', 'Dm', 'Bb', 'Gm'] +      # inside the hive 36.25–50.25
        ['Bb', 'C', 'Csus', 'F', 'F'])                       # caps → ending 50.25–60.25
INSIDE = (CUT['nectar'], CUT['end'])
for k, name in enumerate(PROG):
    t0 = .25 + 2 * k
    if t0 >= DUR - 1: break
    arp, bass = CH[name]
    inside = INSIDE[0] <= t0 < INSIDE[1]
    for i, p in enumerate(arp):
        t = t0 + i * .25
        if inside and i % 2: continue                           # sparser inside the hive
        if t0 == .25 and i < 2: continue
        add(mus, marimba(p, .35, (.5 if i % 2 == 0 else .36) * (.8 if inside else 1)), t, db(-7), -.25 if i % 2 else .25)
    for b in (0, 1) if not inside else (0,):
        add(mus, marimba(bass, .9, .55), t0 + b, db(-6), 0)
    if inside:   # soft pad under the comb scenes
        tones = [p for p in arp[1:5:1]][:3]
        add(mus, softpad(tones, 1.9, .35), t0, db(-17), 0)
# lead: kalimba phrases on the story beats
for k, t in enumerate(T_BEES := [e['t'] for e in EV('bee_pop')]):   # 12 bees: 12 rising notes
    add(mus, pl('kalimba', ['F4', 'G4', 'A4', 'C5', 'D5', 'F5', 'G5', 'A5', 'C6', 'D6', 'F6', 'G6'][k], None, .55), t, db(-6), -.4 + .07 * k)
for t, notes in [(first('dance'), ['C5', 'D5', 'F5']), (first('eight'), ['A5', 'G5', 'F5', 'G5']), (first('swarm'), ['F5', 'G5', 'A5', 'C6']),
                 (first('pollen'), ['D6', 'C6', 'A5']), (first('enzyme'), ['F5', 'A5', 'C6', 'F6'])]:
    for i, p in enumerate(notes): add(mus, pl('kalimba', p, None, .5), t + i * .25, db(-8), .2)
for e in EV('line') + EV('arc'): add(mus, celesta('C6' if e['type'] == 'line' else 'F6', .8, .45), e['t'], db(-12), .3)
add(mus, celesta('A6', 1.5, .4), first('sun'), db(-12), -.2); add(mus, celesta('F6', 1.5, .35), first('sun') + .12, db(-14), .2)
# fruit: an ascending run while the meadow turns to fruit
for i, p in enumerate(['F4', 'A4', 'C5', 'F5', 'A5', 'C6']): add(mus, marimba(p, .3, .45), first('fruit') + i * .15, db(-9), -.3 + .12 * i)
# water meter: a falling glock line while 70 % → 18 %
for i, p in enumerate(['C6', 'A5', 'G5', 'F5', 'D5', 'C5', 'A4']): add(mus, glock(p, .5, .4), first('dry') + i * .21, db(-15), .3)
# caps: one kalimba note per row of caps
for i, p in enumerate(['F5', 'G5', 'A5', 'C6', 'D6', 'F6']): add(mus, pl('kalimba', p, None, .45), first('caps') + i * .25, db(-10), .1)
# resolve: F chord + shimmer, let it ring to the end
R = first('resolve')
for p, pan in [('F3', -.2), ('C4', .2), ('A4', -.1), ('F5', .1)]: add(mus, marimba(p, .8, .55), R, db(-6), pan)
for i, p in enumerate(['A5', 'C6', 'F6']): add(mus, celesta(p, 2.0, .5), R + .08 * i, db(-9), (-.3, 0, .3)[i])
f = int(1.2 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5

# —— bee buzz: a sawtooth-ish wing tone, wobbling, band-limited ——
def buzz(d, f0=230, wob=.03, bright=3200, seed=0):
    r = np.random.default_rng(seed); x = t_(d)
    fm = f0 * (1 + wob * np.sin(2 * np.pi * (3 + r.random() * 2) * x + r.random() * 6) + .01 * lp(r.standard_normal(len(x)), 8) * 30)
    ph = 2 * np.pi * np.cumsum(fm) / SR
    y = sum(np.sin(k * ph) / k for k in range(1, 12))
    y = bp(y, 150, bright) * (1 + .3 * np.sin(2 * np.pi * 11 * x))
    return norm(y)
def place(x, t0, gain_db, pan, env=None):
    if env is not None: x = x * env
    add(fx, x, t0, db(gain_db), pan)
def swell(d, a=.25, r=.35):
    x = t_(d); return np.minimum(1, x / a) * np.minimum(1, np.maximum(0, (d - x) / r))
# hook: the ring of 12 buzzes from the first pop
b0 = T_BEES[0]; place(buzz(CUT['hive'] - b0, 240, seed=1) * swell(CUT['hive'] - b0, 1.2, .05), b0, -31, -.2)
place(buzz(CUT['hive'] - b0, 265, seed=2) * swell(CUT['hive'] - b0, 1.5, .05), b0 + .3, -33, .25)
# hive: the scout flies in from the right and lands
s0, s1 = first('fly_in'), first('land'); d = s1 - s0 + .4
place(buzz(d, 250, .05, seed=3) * swell(d, .6, .4) * np.linspace(.5, 1, len(t_(d))), s0, -27, .45)
# dance: waggle buzz in bursts (the dancer buzzes during each straight run)
dz0, dz1 = CUT['dance'], CUT['flight']; d = dz1 - dz0
wag = (np.sin(2 * np.pi * tt[:len(t_(d))] / 2.2) > .1).astype(float); wag = uniform_filter1d(wag, int(.04 * SR))
place(buzz(d, 210, .02, 2600, seed=4) * wag * swell(d, .3, .3) * np.clip((t_(d) - (first('dance') - dz0)) / .3, 0, 1), dz0, -32, 0)
add2(amb, lp(brown(d), 500)[:, None] * np.ones((1, 2)) * swell(d, .05, .05)[:, None], dz0, db(-40))   # muffled hive room tone
# flight: the swarm leaves the hive (several voices, panning left → right)
s0 = first('swarm'); d = CUT['meadow'] - s0 + .2
for k in range(4): place(buzz(d, 225 + 18 * k, .04, seed=10 + k) * swell(d, .4, .3), s0 + .12 * k, -29, -.5 + .33 * k)
# meadow: foragers buzz in and out (one voice, amplitude follows the hops)
m0, m1 = CUT['meadow'], CUT['nectar']; d = m1 - m0
hop = .6 + .4 * np.sin(2 * np.pi * tt[:len(t_(d))] / .52) ** 2
place(buzz(d, 255, .06, seed=20) * hop * swell(d, .2, .5), m0, -31, .15)
# meadow ticks: one soft tick per 10 flowers counted
c0 = first('count'); ticks = np.linspace(c0 + .25, c0 + 2.9, 10)
for i, t in enumerate(ticks): add(fx, glock(['C6', 'D6', 'F6', 'G6', 'A6'][i % 5], .2, .3), float(t), db(-24), .35)
# pollen: a sprinkle; fruit: soft pops
for i in range(8): add(fx, ding(2600 + 260 * i, .25), first('pollen') + .06 * i, db(-34), -.3 + .08 * i)
def popsnd(f=900, v=1.0):
    d = .12; x = t_(d); return norm(np.sin(2 * np.pi * f * x * (1 + .6 * np.exp(-x / .02))) * env_exp(d, .025)) * v
for i in range(9): add(fx, popsnd(700 + 60 * i), first('fruit') + .1 * i, db(-26), -.4 + .1 * i)
# inside: room tone for nectar / fan / caps
i0, i1 = CUT['nectar'], CUT['end']; d = i1 - i0
add2(amb, lp(brown(d), 450)[:, None] * np.ones((1, 2)) * swell(d, .05, .05)[:, None], i0, db(-38))
place(buzz(d, 205, .03, 1800, seed=30) * swell(d, .05, .05), i0, -40, -.1)
# nectar passed: a small liquid blip each time
def blip(f0=500, d=.18):
    x = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.8 * x / d)) / SR) * np.sin(np.pi * x / d) ** 2)
for e in EV('pass'): add(fx, blip(480), e['t'], db(-24), -.15); add(fx, blip(620, .14), e['t'] + .85, db(-27), .15)
for i in range(6): add(fx, ding(1800 + 300 * i, .5), first('enzyme') + .05 * i, db(-30), -.2 + .08 * i)
# fanning: a louder wing drone + moving air
fa0, fa1 = first('fan'), CUT['caps']; d = fa1 - fa0
place(buzz(d, 190, .015, 2400, seed=40) * swell(d, .6, .4), fa0, -27, -.15)
place(buzz(d, 215, .015, 2400, seed=41) * swell(d, .8, .4), fa0 + .1, -29, .2)
air = np.stack([bp(rng.standard_normal(len(t_(d))), 300, 1800) for _ in range(2)], 1) * swell(d, .8, .4)[:, None]
add2(amb, norm(air), fa0, db(-36))
# caps: wax clicks
for k in range(14): add(fx, click(1.3 + .05 * (k % 4), .7), first('caps') + k * .11, db(-30), -.3 + .05 * k)
# honey drips (hook and ending): a sticky bloop when the drop lands
def bloop():
    d = .22; x = t_(d); return norm(np.sin(2 * np.pi * np.cumsum(260 * (1 + 1.2 * np.exp(-x / .04))) / SR) * env_exp(d, .05) + lp(nz(d), 600) * env_exp(d, .02) * .3)
P = 1.9; k = 0
while True:
    t = first('drip') + P * k + .75 * P; k += 1
    if t > DUR: break
    if t < CUT['hive'] - .2 or t > CUT['end'] + .1: add(fx, bloop(), t, db(-25), -.25)
# ending: the ring of 12 again
e0 = CUT['end']; d = DUR - e0
place(buzz(d, 240, seed=50) * swell(d, .4, 1.5), e0, -33, -.2); place(buzz(d, 262, seed=51) * swell(d, .5, 1.5), e0, -35, .25)
# cuts in/out of the hive: a soft whoosh
for s in ('dance', 'flight', 'nectar', 'end'): add(fx, whoosh(.35, 600, 3000), CUT[s] - .2, db(-33), 0)
# labels: a light tick
for e in EV('label'): add(fx, click(1.6, .5), e['t'], db(-32), .2)

on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-3.5)

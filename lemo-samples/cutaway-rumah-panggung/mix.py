"""Line-Art Cutaway mix: drafting and small mechanics. A narrow noise band sweeping with the section plane, light ticks when
text writes, a short swell as the flood fills the floor and a falling tone as it drains, a soft whoosh for the lift, a metallic
click + low knock per post row and when the house seats, a thin rising tone following the accent path, a ratchet for each
dimension line; score palette vibraphone / glockenspiel / pizzicato bass / harp sweep + plotter tick. Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403
from sfx import thump   # noqa: E402

E = load_events('cutaway-rumah-panggung')
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))
def mclick(f=4200, v=1.0):
    d = .05; tt = t_(d); return norm(bp(nz(d), 2500, 9000) * env_exp(d, .003) + np.sin(2 * np.pi * f * tt) * env_exp(d, .008) * .5) * v
def tone(f0, f1, d, v=1.0):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2 * v
def sweep(d, lo=900, hi=5000):   # narrow band of noise travelling with the section plane
    n = nz(d); out = np.zeros(len(n))
    for i in range(0, len(n), 480):
        j = min(len(n), i + 480); f = lo * (hi / lo) ** (i / len(n)); out[i:j] = bp(n[max(0, i - 2000):j], f * .9, f * 1.1, 2)[-(j - i):]
    tt = t_(d); return norm(out * np.sin(np.pi * tt / d) ** .7)
def ratchet(n=7, gap=.035):
    out = np.zeros(int((n * gap + .05) * SR))
    for k in range(n): c = mclick(3000 + 120 * k, 1); s = int(k * gap * SR); out[s:s + len(c)] += c[:len(out) - s] * (.6 + .4 * k / n)
    return norm(out)
def writes(t, n=10):
    for k in range(n): d = .012; add(fx, norm(hp(nz(d), 4000) * env_exp(d, .002)), t + k * .045 + rng.uniform(0, .01), db(-36), -.4)
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'sweep': add(fx, sweep(e['dur']), t, db(-30), 0)
    elif ty == 'write': writes(t)
    elif ty == 'water_in': add(fx, whoosh(.6, 200, 900), t, db(-32), 0)
    elif ty == 'flood': add(fx, tone(440, 880, e['dur'] + .3), t, db(-35), .2); add(fx, gurgle(1.0), t, db(-27), .2)
    elif ty == 'drain': add(fx, tone(880, 330, .7), t, db(-34), .2)
    elif ty == 'lift': add(fx, whoosh(.45, 300, 1800), t - .1, db(-29), 0)
    elif ty == 'click': add(fx, mclick(3800 + 300 * e['k']), t, db(-24), (-.3, 0, .3, .4)[e['k']]); add(fx, thump(1, 80), t, db(-28), 0)
    elif ty == 'seat': add(fx, mclick(3200), t, db(-21), 0); add(fx, thump(1, 65), t, db(-21), 0)
    elif ty == 'path': add(fx, tone(600, 1500, 1.3), t, db(-35), -.3)
    elif ty == 'dim': add(fx, ratchet(), t + .1, db(-30), -.35)
    elif ty == 'dry': add(fx, ding(2349, .6), t, db(-34), 0)
amb += water_bed(gain=-31)
on = voices(E, vo)
bus(vo, fx, amb, score('cutaway', [5.25, 5.5, 5.75, 6.0]), on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-7.5)

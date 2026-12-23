"""Color-Coded Mechanism mix: metal gauge ticks while the water reads, a low pour as it floods, lift whoosh, a click + low knock
for each post row and the landing, a thin rising tone when the flood starts to run, a soft swell when the floor takes the accent;
score palette marimba / vibraphone / pizzicato bass. Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403
from sfx import thump   # noqa: E402

E = load_events('mechanism-rumah-panggung')
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))
def mclick(f=4200, v=1.0):
    d = .05; tt = t_(d); return norm(bp(nz(d), 2500, 9000) * env_exp(d, .003) + np.sin(2 * np.pi * f * tt) * env_exp(d, .008) * .5 + np.sin(2 * np.pi * f * 1.5 * tt) * env_exp(d, .005) * .3) * v
def tone(f0, f1, d, v=1.0):
    tt = t_(d); f = f0 * (f1 / f0) ** (tt / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2 * v
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'tick': add(fx, mclick(5200), t, db(-31), .45)
    elif ty == 'water_in': add(fx, whoosh(.6, 200, 900), t, db(-32), 0)
    elif ty == 'door_flood': add(fx, gurgle(1.0), t, db(-25), .2)
    elif ty == 'lift': add(fx, whoosh(.5, 300, 1800), t - .15, db(-28), 0)
    elif ty == 'post': add(fx, mclick(3800 + 400 * e['k']), t, db(-24), (-.3, .3)[e['k'] % 2]); add(fx, thump(1, 85), t, db(-27), 0)
    elif ty == 'stair': add(fx, mclick(4600), t, db(-28), .45)
    elif ty == 'land': add(fx, mclick(3400), t, db(-21), 0); add(fx, thump(1, 70), t, db(-21), 0)
    elif ty == 'flow': add(fx, tone(700, 1400, 1.0), t - .2, db(-36), -.2)
    elif ty == 'label': add(fx, mclick(6000), t, db(-30), -.3)
    elif ty == 'accent': add(fx, tone(520, 780, .9), t, db(-34), .2)
    elif ty == 'dry': add(fx, ding(1568, .7), t, db(-33), 0)
amb += water_bed(gain=-31)
on = voices(E, vo)
bus(vo, fx, amb, score('mechanism', [T['turn'], 5.5, T['stair']]), on, os.path.join(HERE, 'out', 'mix.wav'))

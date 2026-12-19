"""Low-poly Island mix: water foley + wood (stilts, stair, landing) + glass (windows lighting) over the shared water bed;
score palette marimba / kalimba / celesta (pentatonic colours, no piano, no strings). Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403

E = load_events('lowpoly-rumah-panggung')
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))
def wood_knock(f=620, d=.16, v=1.0):
    tt = t_(d)
    x = sum(a * np.sin(2 * np.pi * f * m * tt) * env_exp(d, tau) for m, a, tau in [(1, 1, .03), (2.7, .45, .014), (5.1, .2, .007)])
    x += hp(nz(d), 2000) * env_exp(d, .002) * .5 + np.sin(2 * np.pi * 110 * tt) * env_exp(d, .025) * .5
    return norm(x) * v
def glass_tink(v=1.0):
    d = .6; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(3520, 1, .18), (5270, .5, .1), (7900, .25, .05)])) * v
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'water_in': add(fx, splash(.5, .6), t, db(-24), -.2)
    elif ty == 'measure': add(fx, whoosh(.3, 1500, 5000), t - .2, db(-30), .3); add(fx, wood_knock(900, .12), t, db(-26), .3)
    elif ty == 'door_flood': add(fx, gurgle(1.0), t, db(-22), .15)
    elif ty == 'flood_full': add(fx, splash(.5, .5), t, db(-30), 0)
    elif ty == 'stilt': add(fx, wood_knock(520 + 70 * e['k'], .18), t, db(-19), (-.3, 0, .3)[e['k']]); add(fx, splash(.35, .4), t + .03, db(-30), (-.3, 0, .3)[e['k']])
    elif ty == 'stair': add(fx, wood_knock(760, .12), t, db(-24), .4); add(fx, wood_knock(800, .12), t + .12, db(-29), .4)
    elif ty == 'land': add(fx, wood_knock(300, .25), t, db(-18), 0); add(fx, wood_knock(340, .2), t + .2, db(-30), 0)
    elif ty == 'flow': add(fx, whoosh(.7, 400, 2200), t - .3, db(-32), -.4)
    elif ty == 'label': add(fx, wood_knock(1100, .08), t, db(-30), .2)
    elif ty == 'dry': add(fx, glass_tink(), t, db(-30), -.1); add(fx, glass_tink(), t + .09, db(-34), .2)
amb += water_bed(gain=-27)
on = voices(E, vo)
bus(vo, fx, amb, score('lowpoly'), on, os.path.join(HERE, 'out', 'mix.wav'))

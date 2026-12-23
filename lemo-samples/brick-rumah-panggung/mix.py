"""Brick Toy mix: plastic clicks for every brick and water plate (12 fps steps), a hop whoosh, the landing clack, a quiet toy
water bed; score palette glockenspiel / music box / soft marimba bass. Writes out/mix.wav."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403
from sfx import click, clack, thump, pop   # noqa: E402

E = load_events('brick-rumah-panggung')
fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))
seen = {}
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'water_layer': add(fx, clack(1.15 - .04 * e['i'], 1), t, db(-25), -.15); add(fx, splash(.25, .25), t, db(-36), -.15)
    elif ty == 'snap':
        k = round(t, 3); n = seen.get(k, 0); seen[k] = n + 1
        if n: continue                                    # three columns snap on the same frame: one sound, panned to the middle
        size = e.get('size', 1); add(fx, click(1.25 - .25 * size + rng.uniform(-.04, .04), 1), t, db(-22 if size >= 1 else -27), float(np.clip(e.get('x', 0) / 8, -.6, .6)))
    elif ty == 'hop': add(fx, whoosh(.35, 800, 4000), t - .1, db(-27), 0)
    elif ty == 'land': add(fx, clack(.9, 1), t, db(-18), 0); add(fx, thump(1, 90), t, db(-24), 0)
    elif ty == 'flow': add(fx, whoosh(.6, 500, 2500), t - .3, db(-33), -.3)
    elif ty == 'label': add(fx, pop(1), t, db(-28), .2)
    elif ty == 'dry': add(fx, ding(2093, .6), t, db(-32), 0)
amb += water_bed(gain=-32)
on = voices(E, vo)
notes = sorted(e['t'] for e in E if e['type'] == 'note') + [6.35]
bus(vo, fx, amb, score('brick', notes), on, os.path.join(HERE, 'out', 'mix.wav'))

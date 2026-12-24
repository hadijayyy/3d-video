"""Shared audio for the four "Rumah Panggung" samples: synthesized mallets/plucks (numpy, no sample library), the shared
120 bpm score with a per-style palette, a water bed that follows the model's water level, narration loading and the mix bus.
Each film's mix.py imports this, adds its own material foley from its events.json, and writes out/mix.wav.
Uses Lemo-Opuscar's core/audio/sfx.py (SR, filters, compress, limit, add) and core/audio/pluck.py (kalimba, music box, harp, pizz bass)."""
import os, sys, json, numpy as np, soundfile as sf, librosa
from scipy.ndimage import uniform_filter1d
LIB = os.environ.get('LIB', '/home/user/lemomo-ai/lemo-opuscar')
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, add, compress, limit, brown   # noqa: E402
import pluck as P   # noqa: E402

_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
import re as _re; DUR = float(_re.search(r"DUR = ([\d.]+)", open(os.path.join(_HERE, "timeline.js")).read()).group(1))
N = int(DUR * SR)
db = lambda x: 10 ** (x / 20)
rng = np.random.default_rng(1802)
nz = lambda d: rng.standard_normal(len(t_(d)))
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(p):
    m = 12 * (int(p[-1]) + 1) + NOTE[p[0]] + (1 if '#' in p else 0) - (1 if (len(p) > 2 and p[1] == 'b') else 0)
    return 440.0 * 2 ** ((m - 69) / 12)

# —— timeline (seconds), the same numbers as _shared/timeline.js ——
T = dict(waterStart=.25, water1m=2.25, ruler=1.75, door=3.25, floodFull=4.25, hush=4.70, turn=5.25, rows=[5.25, 5.50, 5.75], stair=6.00,
         land=6.75, flow=7.75, labelWater=7.75, labelFloor=8.25, dry=9.75, resolve=10.25)
def water_level(t):
    u = np.clip((t - T['waterStart']) / (T['water1m'] - T['waterStart']), 0, 1)
    e = np.where(u < .5, 4 * u ** 3, 1 - (-2 * u + 2) ** 3 / 2)
    return -0.12 + 1.12 * e

# —— instruments: modal mallets (partial ratios of real bars) ——
def modal(f0, dur, parts, T60, vel=.8, click=(1500, 6000, .12), trem=None, attack=.0015):
    d = dur + T60 * .7; tt = t_(d); y = np.zeros(len(tt))
    for r, a, tf in parts:
        f = f0 * r
        if f > SR * .45: continue
        y += a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * np.exp(-6.9 * tt / (T60 * tf))
    if click: L = int(.01 * SR); y[:L] += click[2] * vel * bp(rng.standard_normal(L), click[0], click[1]) * np.exp(-np.arange(L) / (.0012 * SR)) * 6
    a = int(attack * SR) + 1; y[:a] *= np.linspace(0, 1, a)
    if trem: y *= 1 - trem[1] * (.5 + .5 * np.sin(2 * np.pi * trem[0] * tt))
    k = min(len(y), int(.02 * SR)); y[-k:] *= np.linspace(1, 0, k)
    y *= (vel ** 1.3)
    return y / max(1e-9, np.abs(y).max()) * vel
def marimba(p, dur=.4, vel=.7): f = hz(p); return modal(f, dur, [(1, 1, 1), (3.99, .35 * vel, .3), (9.2, .1 * vel, .12), (.5, .0, 1)], .9 * (440 / f) ** .45, vel, (800, 4000, .10))
def vibe(p, dur=1.0, vel=.7, trem=(5.2, .22)): f = hz(p); return modal(f, dur, [(1, 1, 1), (3.93, .22 * vel, .35), (9.0, .06 * vel, .12)], 3.2 * (440 / f) ** .3, vel, (2500, 7000, .07), trem)
def glock(p, dur=.8, vel=.7): f = hz(p); return modal(f, dur, [(1, 1, 1), (2.71, .45 * vel, .5), (5.15, .25 * vel, .3), (8.9, .1 * vel, .18)], 1.8 * (880 / f) ** .3, vel, (4000, 12000, .10))
def celesta(p, dur=.8, vel=.6): f = hz(p); return modal(f, dur, [(1, 1, 1), (2.0, .12, .5), (3.0, .05, .3)], 1.3 * (880 / f) ** .3, vel, (2000, 6000, .04), attack=.003)
def bowed(p, dur=1.2, vel=.5):   # bowed vibraphone: slow swell, no strike
    f = hz(p); tt = t_(dur + .6); y = np.sin(2 * np.pi * f * tt) + .15 * np.sin(2 * np.pi * f * 3.93 * tt)
    e = np.minimum(1, tt / .35) * np.where(tt > dur, np.exp(-(tt - dur) / .25), 1); return y * e * vel
def softpad(ps, dur, vel=.4):    # airy synth pad (sine + detuned octave), for the low-poly hush (no strings)
    tt = t_(dur + .8); y = np.zeros(len(tt))
    for p in ps:
        f = hz(p)
        for dt in (-.0025, .0025): y += np.sin(2 * np.pi * f * (1 + dt) * tt) + .2 * np.sin(2 * np.pi * 2 * f * (1 - dt) * tt)
    e = np.minimum(1, tt / .5) * np.where(tt > dur, np.exp(-(tt - dur) / .3), 1)
    y = lp(y, 2200) * e; return y / max(1e-9, np.abs(y).max()) * vel
def pl(preset, p, dur=None, vel=.7):
    return P.pluck(preset, p, dur, vel).astype(np.float64)

PALETTES = {   # pulse / lead (one note per post) / bass / resolve / hush
    'lowpoly':   dict(pulse=lambda p, v: marimba(p, .35, v), lead=lambda p, v: pl('kalimba', p, None, v), bass=lambda p, v: marimba(p, .8, v),
                      shimmer=lambda p, v: celesta(p, 1.2, v), hush=lambda: softpad(['A3', 'E4'], .5, .5), tick=None),
    'brick':     dict(pulse=lambda p, v: glock(p, .3, v * .85), lead=lambda p, v: pl('music_box', p, None, v), bass=lambda p, v: marimba(p, .6, v),
                      shimmer=lambda p, v: glock(p, 1.2, v), hush=lambda: pl('music_box', 'E5', None, .35), tick=None),
    'mechanism': dict(pulse=lambda p, v: marimba(p, .3, v), lead=lambda p, v: vibe(p, 1.0, v, (5.0, .15)), bass=lambda p, v: pl('upright_bass_pizz', p, None, v),
                      shimmer=lambda p, v: vibe(p, 1.6, v), hush=lambda: bowed('E4', .5, .5), tick=None),   # its ticks come from the gauge (events)
    'cutaway':   dict(pulse=lambda p, v: vibe(p, .35, v, None), lead=lambda p, v: glock(p, .9, v), bass=lambda p, v: pl('upright_bass_pizz', p, None, v),
                      shimmer=lambda p, v: vibe(p, 1.8, v), hush=lambda: bowed('A3', .5, .5), tick='plotter', harp=True),
}

def score(style, turn_times=None):
    """The shared cue: Am7 pulse while the water rises, Fmaj7 as it floods, a near-silence (hush), one rising note per post
    (G4 C5 E5 G5) over a G bass, C arrival at the landing, F → G → C resolve. Returns stereo (N,2)."""
    pal = PALETTES[style]; m = np.zeros((N, 2))
    turn_times = turn_times or T['rows'] + [T['stair']]
    BAR = [('.25', ['A3', 'E4', 'G4', 'E4', 'C5', 'E4', 'G4', 'E4']), ('2.25', ['F3', 'C4', 'E4', 'C4', 'A4', 'C4', 'E4', 'C4'])]
    for t0, seq in BAR:
        for i, p in enumerate(seq):
            t = float(t0) + i * .25
            if t >= T['hush'] - .05: break
            acc = 1.0 if i % 2 == 0 else .72
            add(m, pal['pulse'](p, .5 * acc), t, db(-6), -.25 if i % 2 else .25)
    # bass on the downbeats
    for t, p in [(.25, 'A2'), (2.25, 'F2'), (T['turn'], 'G2'), (T['land'], 'C2'), (8.25, 'F2'), (9.25, 'G2'), (T['resolve'], 'C2')]:
        add(m, pal['bass'](p, .55), t, db(-6), 0)
    # hush: one soft sustained colour only
    add(m, pal['hush'](), T['hush'], db(-14), 0)
    # turn: one rising note per post
    for t, p in zip(turn_times, ['G4', 'C5', 'E5', 'G5', 'C6']):
        add(m, pal['lead'](p, .75), t, db(-3), .15)
    # landing: C chord on the pulse instrument, then the pulse resumes (C, F, G)
    for p in ['C4', 'E4', 'G4']: add(m, pal['pulse'](p, .55), T['land'], db(-7), 0)
    for t0, seq in [(7.25, ['C4', 'G4', 'E4', 'G4']), (8.25, ['F3', 'C4', 'A4', 'C4']), (9.25, ['G3', 'D4', 'B4', 'D4'])]:
        for i, p in enumerate(seq):
            add(m, pal['pulse'](p, .5 if i % 2 == 0 else .36), t0 + i * .25, db(-6), -.25 if i % 2 else .25)
    # resolve: tonic chord + shimmer (one octave up), let ring to the end
    for p, pan in [('C4', -.2), ('E4', .2), ('G4', -.1), ('C5', .1)]: add(m, pal['pulse'](p, .55), T['resolve'], db(-6), pan)
    for i, p in enumerate(['E5', 'G5', 'C6']): add(m, pal['shimmer'](p, .5), T['resolve'] + .08 * i, db(-9), (-.3, 0, .3)[i])
    if pal.get('harp'):   # a quick harp sweep into the resolve
        for i, p in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5']): add(m, pl('harp', p, None, .5), T['resolve'] - .3 + i * .05, db(-10), -.4 + .16 * i)
    # ticks: mechanism = metal tick on the beat while the gauge reads; cutaway = a very quiet sixteenth-note plotter tick
    if pal.get('tick') == 'metal':
        for k in range(18):
            t = .25 + k * .5
            if T['hush'] - .05 < t < T['land']: continue
            d = .03; x = bp(nz(d), 3000, 9000) * env_exp(d, .003) + np.sin(2 * np.pi * 5200 * t_(d)) * env_exp(d, .006) * .4
            add(m, norm(x), t, db(-30), .4)
    if pal.get('tick') == 'plotter':
        for k in range(int(DUR / .125)):
            t = .25 + k * .125
            if T['hush'] - .05 < t < T['turn'] or t > T['resolve'] + .5: continue
            d = .012; add(m, norm(hp(nz(d), 5000) * env_exp(d, .0015)), t, db(-40 + (4 if k % 4 == 0 else 0)), .3)
    # fade the tail so the film ends clean
    f = int(.5 * SR); m[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    return m

# —— water: a bed that follows the model's water level ——
def water_bed(flow_from=T['flow'], gain=-28):
    tt = t_(DUR); lvl = np.clip(water_level(tt), 0, 1)
    out = np.zeros((N, 2))
    for c in range(2):
        b = lp(brown(DUR), 900) * .8 + bp(nz(DUR), 600, 2600) * .12
        mod = .75 + .25 * np.sin(2 * np.pi * tt / (2.3 + c * .4) + c)
        out[:, c] = norm(b) * mod
    g = (.15 + .85 * lvl) * (1 + .5 * np.clip((tt - flow_from) / .8, 0, 1))   # louder as it rises; brighter run once it flows under the floor
    run = np.stack([bp(nz(DUR), 1200, 5000) for _ in range(2)], 1) * np.clip((tt - flow_from) / .8, 0, 1)[:, None] * .08
    return (out * g[:, None] + run) * db(gain)

def gurgle(d=.9, v=1.0):   # water pouring in through the door: bubbly, pitched blips over a low pour
    tt = t_(d); y = lp(nz(d), 700) * .5
    for k in range(int(14 * d)):
        s = int(rng.uniform(0, d - .08) * SR); dd = rng.uniform(.03, .07); f0 = rng.uniform(250, 700)
        tb = t_(dd); b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.8 * tb / dd)) / SR) * np.sin(np.pi * tb / dd) ** 2
        y[s:s + len(b)] += b[:len(y) - s] * rng.uniform(.3, .7)
    return norm(y * np.sin(np.pi * tt / d) ** .5) * v
def splash(d=.45, size=1.0):
    tt = t_(d); body = bp(nz(d), 700, 5200) * env_exp(d, .06 + .04 * size); drops = np.zeros(len(tt))
    for k in range(int(6 + 8 * size)):
        s = int(rng.uniform(.02, d * .85) * SR); f = rng.uniform(1400, 3600); dd = .035
        g = np.sin(2 * np.pi * f * t_(dd) * (1 + 1.5 * t_(dd) / dd)) * env_exp(dd, .008); drops[s:s + len(g)] += g[:len(drops) - s] * rng.uniform(.2, .6)
    return norm(body * .8 + drops * .5 + lp(nz(d), 400) * env_exp(d, .05) * .6 * size)
def whoosh(d=.4, lo=500, hi=3500):
    tt = t_(d); n = nz(d); out = np.zeros(len(n))
    for i in range(0, len(n), 480):
        j = min(len(n), i + 480); f = lo + (hi - lo) * np.sin(np.pi * i / len(n)); out[i:j] = bp(n[max(0, i - 2000):j], f * .7, f * 1.3)[-(j - i):]
    return norm(out * np.sin(np.pi * tt / d) ** 2)
def ding(f=1760, d=.8):
    tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .3), (2.76, .3, .12), (5.4, .12, .05)]))

# —— narration ——
def voices(events, buf, gain_db=-.5):
    """loads _voice/wav/<id>.wav at each voice event; compressed, high-passed; returns the 'speaking' mask"""
    on = np.zeros(N)
    for e in events:
        if e['type'] != 'voice': continue
        y, sr = sf.read(os.path.join(ROOT, '_voice', 'wav', e['id'] + '.wav'))
        if y.ndim > 1: y = y.mean(1)
        y = librosa.resample(y, orig_sr=sr, target_sr=SR); y = hp(y, 90); y = norm(compress(norm(y), .3, 3.0), .5)
        add(buf, y, e['t'], db(gain_db), 0)
        a, b = int(e['t'] * SR), int((e['t'] + len(y) / SR) * SR); on[max(0, a - int(.15 * SR)):b + int(.25 * SR)] = 1
    return on

def bus(vo, fx, amb, mus, on, out_path, duck_db=-9.0, mus_db=-4.0, fx_duck_db=-3.0):
    """music ducks under the voice (and yields 300 Hz–4 kHz a little more); foley dips slightly; then a −1 dBFS-ish safety limit"""
    d = np.clip(uniform_filter1d(on, int(.25 * SR)), 0, 1)
    duck = 1 - (1 - db(duck_db)) * d
    mid = np.stack([bp(mus[:, c], 300, 4000) for c in range(2)], 1)
    mus2 = (mus - mid * .35 * d[:, None]) * duck[:, None] * db(mus_db)
    fx2 = fx * (1 - (1 - db(fx_duck_db)) * d)[:, None]
    mix = vo + fx2 + amb * (1 - (1 - db(-3)) * d)[:, None] + mus2
    for c in range(2): mix[:, c] = limit(mix[:, c], .9)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    sf.write(out_path, mix.astype(np.float32), SR, subtype='PCM_24')
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    w = on > 0
    print(out_path, 'peak', round(20 * np.log10(np.abs(mix).max()), 2), 'dBFS',
          '| RMS vo(speaking)', round(rms(vo[w]), 1), 'music(speaking)', round(rms(mus2[w]), 1), 'fx', round(rms(fx2), 1), 'amb', round(rms(amb), 1),
          '| voice over bed while speaking', round(rms(vo[w]) - rms((mus2 + fx2 + amb)[w]), 1), 'dB')
    return mix

def load_events(proj):
    return json.load(open(os.path.join(ROOT, proj, 'events.json')))['ev']

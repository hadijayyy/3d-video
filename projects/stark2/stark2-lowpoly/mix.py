"""Stark Industries Ep 2: Menunggu Approval — mix (70 s). Everything synthesized (numpy, no samples).
Music follows the script: a heroic hook (brass + taiko under the jet roar) killed by the error buzz; calm corporate muzak with a
creepy edge (detuned celesta, low drone) for the HQ and the lab; it thins to a hum for the reactor's short circuits; tinny muzak for
the chatbot; an epic rise (drone, taiko, brass, choir) for the alien fleet and the thrusters' build-up that dies dead on 'SEDANG CUTI'
(one second of silence); a relaxed comic bossa for the retreat and the bridge; the jet roar comes back under the Ep 3 card so the
last frame runs into the first. Foley: jet, sputter, error buzz, office tone, mail pings, keyboard, projector click, sparks, sticker
slaps, typing, chat ding, rumble, thruster ignite and power-down, ship retreat, phone beeps, UI pops. Events come from events.json.
Writes out/mix.wav."""
import os, re, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 70 s, instruments, voices(), bus())
from sfx import click, step, thump   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {m.group(1): float(m.group(2)) for m in re.finditer(r"\{ id: '(\w+)', t0: ([\d.]+) \}", open(os.path.join(HERE, 'timeline.js')).read())}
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
B = {k: first(k) for k in ['sputter', 'buzz', 'click', 'typing', 'ding', 'rumble', 'ignite', 'powerdown', 'retreat', 'phone']}
HUSH0, HUSH1 = B['powerdown'], B['powerdown'] + 1.0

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

# —————————— music ——————————
# A — hook (0–1.55): heroic brass + taiko under the jet; the error buzz kills it
add(mus, brass(['D2', 'A2', 'D3', 'F#3', 'A3'], 1.5, .85, 2000), 0, db(-10), 0)
for j, tt in enumerate([0, .375, .75, 1.125]): add(mus, verb(taiko(66 if j % 2 == 0 else 82, .8), 1.0, .35, .25), tt, db(-9 if j == 0 else -12), 0)
add(mus, cymbal(1.6, .6), 0, db(-19), 0)
cutoff(mus, B['buzz'] + .01, .01)

# B — HQ + lab (6.2–22.2): calm corporate muzak, 90 bpm, with a creepy edge (a detuned celesta and a low drone underneath)
def muzak(buf, s0, s1, gain=0, tinny=False, creepy=True):
    BT = .667; ch = [['F3', 'A3', 'C4', 'E4'], ['E3', 'G3', 'B3', 'D4'], ['D3', 'F3', 'A3', 'C4'], ['C3', 'E3', 'G3', 'B3']]; bs = ['F2', 'E2', 'D2', 'C2']
    mel = ['A4', None, 'C5', 'B4', None, 'G4', None, 'E4', 'F4', None, 'A4', 'G4', None, 'E4', None, 'D4']
    t = s0; k = 0; m = np.zeros((N, 2))
    while t < s1 - .1:
        bar = k // 4; c = ch[bar % 4]; beat = k % 4
        if beat == 0: add(m, pizz(bs[bar % 4], .6), t, db(-11), 0)
        if beat == 2: add(m, pizz(bs[bar % 4][:-1] + str(int(bs[bar % 4][-1]) + 1), .45), t, db(-14), 0)
        if beat in (1, 3): [add(m, vibe(p, .5, .35, (4.5, .25)), t, db(-19), .2) for p in c]
        p = mel[k % 16]
        if p and creepy:
            x = celesta(p, .7, .45)
            if k % 16 in (5, 13):   # every other phrase one note goes sour (+40 cents) — corporate, but wrong
                x = np.interp(np.arange(len(x)) * 1.0234, np.arange(len(x)), x)
            add(m, x, t, db(-21), -.25)
        add(m, shaker(.2), t + BT * .5, db(-33), .3)
        t += BT; k += 1
    d = s1 - s0
    if creepy: add(m, drone('A1', d, .5, 220), s0, db(-21), 0)
    if tinny:
        a, b = int(s0 * SR), int(s1 * SR)
        for c in range(2): m[a:b, c] = hp(lp(m[a:b, c], 2200), 350) * 1.6
    f = int(.4 * SR); a, b = int(s0 * SR), int(s1 * SR)
    m[a:a + f] *= np.linspace(0, 1, f)[:, None]; m[b - f:b] *= np.linspace(1, 0, f)[:, None]; m[b:] = 0; m[:a] = 0
    buf += m * db(gain)
muzak(mus, CUT['hq'] + .05, CUT['reactor'] + .2)

# C — reactor (22.2–27.6): only a tense low drone and a pulse; the zaps punch through
add(mus, drone('D2', CUT['jarvis'] - CUT['reactor'], .6, 280), CUT['reactor'], db(-15), 0)
t = CUT['reactor'] + .1
while t < CUT['jarvis'] - .2: add(mus, lp(taiko(52, .5, .6), 350), t, db(-20), 0); t += .667

# D — JARVIS + chatbot (27.6–39.3): the same muzak, now through a cheap laptop speaker; it stops for the answer
muzak(mus, CUT['jarvis'] + .1, B['ding'] - .05, -2, tinny=True, creepy=True)
add(mus, verb(piano('A2', 4.0, .5), 2.0, .6, .4), B['ding'] + .05, db(-18), 0)   # one low note under the canned reply

# E — alien fleet + the pad (39.3–48.95): drone, accelerating taiko, brass + choir chords from the pad, riser; then dead silence
add(mus, drone('D2', HUSH0 - CUT['alien'], .75, 320), CUT['alien'], db(-11), 0)
add(mus, verb(taiko(55, 1.2), 2.0, .5, .4), CUT['alien'] + .02, db(-7), 0); add(mus, subdrop(2.6), CUT['alien'], db(-9), 0)
t = CUT['alien'] + .75; k = 0
while t < HUSH0 - .05:
    add(mus, verb(taiko(64 if k % 2 == 0 else 80, .7), .9, .3, .25), t, db(-12 if k % 2 == 0 else -15), 0)
    t += max(.25, .75 - .05 * k); k += 1
ST = (HUSH0 - .9 - CUT['pad']) / 4
for k, ps in enumerate([['D2', 'A2', 'D3', 'F3', 'A3'], ['A#1', 'F2', 'A#2', 'D3', 'F3'], ['C2', 'G2', 'C3', 'E3', 'G3'], ['A1', 'E2', 'A2', 'C#3', 'E3']]):
    t = CUT['pad'] + k * ST; add(mus, brass(ps, ST - .05, .85, 1800 + 200 * k), t, db(-11 + k), 0); add(mus, choir(ps[1:], ST + .2, .5), t, db(-16 + k), 0)
add(mus, riser(2.4, 300, 7000, .8), HUSH0 - 2.4, db(-15), 0)
for j in range(6): add(mus, taiko(76, .4), HUSH0 - .6 + j * .1, db(-13 + j * .6), .2 * (-1) ** j)
a, b = int(47.3 * SR), int(HUSH0 * SR); mus[a:b] *= db(-3)
cutoff(mus, HUSH0, .006)

# F — after the silence: a single sad low note under "sedang cuti", then a relaxed comic bossa (F major, 110 bpm) for the retreat
add(mus, verb(piano('D3', 3.0, .55), 2.0, .7, .45), HUSH1 + .02, db(-17), 0)
BT = 60 / 110; prog = [('F2', ['A4', 'C5', 'F5']), ('D2', ['A4', 'D5', 'F5']), ('G2', ['A#4', 'D5', 'G5']), ('C2', ['G4', 'C5', 'E5'])]
t = CUT['city'] + .05; k = 0; com = np.zeros((N, 2)); END = 68.6
while t < END:
    bar = k // 4; bn, ch = prog[bar % 4]; beat = k % 4
    if beat in (0, 2): add(com, pizz(bn if beat == 0 else bn[:-1] + str(int(bn[-1]) + 1), .7), t, db(-11), 0)
    if beat == 3: add(com, pizz(bn, .5), t + BT * .5, db(-15), 0)
    for p in ch:
        if beat in (1, 3): add(com, marimba(p, .2, .45), t, db(-20), .25)
        if beat == 2: add(com, marimba(p, .2, .35), t + BT * .5, db(-23), -.25)
    if beat in (1, 3): add(com, clap(.5), t, db(-25), .1)
    add(com, shaker(.3), t, db(-30), .4); add(com, shaker(.22), t + BT * .5, db(-33), .4)
    t += BT; k += 1
a = int(CUT['city'] * SR); f = int(.3 * SR); com[a:a + f] *= np.linspace(0, 1, f)[:, None]
a, b = int(66.2 * SR), int(END * SR); com[a:b] *= np.linspace(1, 0, b - a)[:, None] ** 1.5; com[b:] = 0
add(com, brass(['F3', 'A3', 'C4'], .25, .6, 2200), B['retreat'] + .1, db(-17), .2); add(com, brass(['E3', 'G3', 'A#3'], .5, .6, 2000), B['retreat'] + .38, db(-17), .2)
mus += com
# loop pickup: a soft riser into frame 0, where the heroic hit starts again
add(mus, riser(1.6, 400, 5000, .5), DUR - 1.6, db(-24), 0)

# —————————— foley ——————————
# hook: jet roar, sputter, the buzz, a falling whine; then wind up high
d = B['buzz'] + .1; x = jetroar(d)
g = np.ones(len(x)); s = int(B['sputter'] * SR); tt = t_(d)[s:]
g[s:] = np.where(np.sin(2 * np.pi * 9 * (tt - tt[0]) + 2 * np.sin(2 * np.pi * 3.1 * tt)) > -.2, 1, .15)
g[int((B['buzz']) * SR):] *= np.linspace(1, 0, len(g) - int(B['buzz'] * SR))
JET_G = db(-22)
addst(fx, x * g[:, None], 0, JET_G)
for e in EV('sputter'): add(fx, crackle(.5, .05), e['t'], db(-24), 0)
add(fx, errbuzz(.6), B['buzz'], db(-15), 0); add(fx, beep(988, .14), B['buzz'] + .65, db(-23), 0); add(fx, beep(988, .14), B['buzz'] + .9, db(-23), 0)
add(fx, whinedown(.9), B['buzz'] + .02, db(-21), 0)
def wind(d): return np.stack([norm(bp(nzd(d), 200, 1400) * (.6 + .4 * np.sin(2 * np.pi * .23 * t_(d) + c))) for c in range(2)], 1)
seg_amb(0, CUT['hq'], wind(CUT['hq']), db(-33))
# HQ: city day tone, a few far cars
seg_amb(CUT['hq'], CUT['lab'], roomtone(CUT['lab'] - CUT['hq'], 100, 2000), db(-35))
for i in range(3): add(fx, whoosh(1.4, 200, 1500), CUT['hq'] + .6 + i * 1.5, db(-33), r2.uniform(-.6, .6))
# lab/meeting room: room tone + fluorescent hum, keyboard bursts, mail pings, the projector click
d = CUT['alien'] - CUT['lab']; tt = t_(d)
hum = np.stack([norm(.6 * np.sin(2 * np.pi * 120 * tt) + .3 * np.sin(2 * np.pi * 240 * tt) + bp(nzd(d), 80, 600)) for _ in range(2)], 1)
seg_amb(CUT['lab'], CUT['alien'], hum, db(-38)); seg_amb(CUT['lab'], CUT['alien'], roomtone(d, 80, 900), db(-38))
for s0, d in [(11.5, 1.4), (13.8, 1.0), (15.0, .8), (17.0, 1.2), (19.8, 1.1), (21.0, .8)]: add(fx, keys(d), s0, db(-27), r2.uniform(-.5, .5))
for e in EV('mail'): add(fx, ping(1318.5), e['t'], db(-23), r2.uniform(-.4, .4))
add(fx, proj_click(), B['click'], db(-20), 0); add(fx, whoosh(.25, 800, 4000), B['click'] + .02, db(-30), 0)
# reactor: a flickering hum, two short circuits, the stickers slapped on
d = CUT['jarvis'] - CUT['reactor']; tt = t_(d)
add(fx, norm(np.sin(2 * np.pi * 110 * tt) + .4 * np.sin(2 * np.pi * 220 * tt) + .15 * bp(nzd(d), 1000, 3000)) * (.6 + .4 * np.sign(np.sin(2 * np.pi * 3.3 * tt))) * swell(d, .2, .3), CUT['reactor'], db(-28), -.1)
for e in EV('zap'): add(fx, zapsnd(.7), e['t'], db(-14), 0); add(fx, thump(1.0, 60), e['t'], db(-22), 0)
for e in EV('slap'): add(fx, slap(), e['t'], db(-16), .2)
add(fx, norm(bp(nzd(.35), 1500, 6000)) * swell(.35, .02, .2), EV('slap')[1]['t'] - .3, db(-30), -.2)   # tape
# chatbot: typing, the 'dots', the ding
add(fx, keys(1.6, 11), 29.0, db(-28), .2)
add(fx, ping(1567.98), 31.6, db(-24), .2)
t = B['typing']
while t < B['ding'] - .05: add(fx, click(2.2, .25), t, db(-33), -.2); t += .11
add(fx, ding(1318.5, .9), B['ding'], db(-16), 0); add(fx, ding(1975.5, .7), B['ding'] + .09, db(-21), 0)
# aliens: the sky rumbles, engines hum, bystanders murmur
d = HUSH0 - CUT['alien']; tt = t_(d)
eng = np.stack([norm(lp(nzd(d), 140) + .5 * np.sin(2 * np.pi * (55 + 2 * c) * tt) * (1 + .3 * np.sin(2 * np.pi * .5 * tt))) for c in range(2)], 1)
seg_amb(CUT['alien'], HUSH0, eng * swell(d, 1.2, .05)[:, None], db(-29))
add(fx, subdrop(3.0), B['rumble'], db(-15), 0)
seg_amb(CUT['alien'], CUT['pad'], murmur(CUT['pad'] - CUT['alien']), db(-34))
# pad: thrusters ignite and build up … then power down on 'SEDANG CUTI'
d = HUSH0 - B['ignite']; x = jetroar(d) * (np.minimum(1, t_(d) / 1.2) * (.45 + .55 * (t_(d) / d) ** 1.5))[:, None]
addst(fx, x, B['ignite'], db(-20)); add(fx, whineup(d, 220, 1700), B['ignite'], db(-27), 0)
add(fx, verb(lp(thump(1.0, 50), 800), 1.0, .3, .3), B['ignite'], db(-16), 0)
cutoff(fx, HUSH0, .006, HUSH1 + .02); cutoff(amb, HUSH0, .006, HUSH1 + .02)
add(fx, whinedown(.55, 1700, 140), HUSH0, db(-19), 0)   # the only sound in the silent second: the suit powering down
# city: the fleet turns away (big whoosh + engine fade), birds, calm
add(fx, whoosh(2.6, 120, 1800), B['retreat'], db(-18), 0)
d = 4.0; tt = t_(d); add(fx, norm(lp(nzd(d), 160) + .5 * np.sin(2 * np.pi * 52 * tt)) * np.exp(-tt / 1.4), B['retreat'], db(-22), 0)
seg_amb(CUT['city'], CUT['bridge'], roomtone(CUT['bridge'] - CUT['city'], 100, 2000), db(-37))
for i in range(5): add(fx, ding(r2.uniform(3200, 4400), .18) * .7, 54.0 + i * .7 + r2.uniform(0, .2), db(-34), r2.uniform(-.7, .7))
# bridge: ship hum, consoles, the commander's phone (keypad beeps, ringback)
seg_amb(CUT['bridge'], CUT['loop'], roomtone(CUT['loop'] - CUT['bridge'], 60, 400), db(-31))
for i in range(6): add(fx, beep(r2.choice([1320, 1560, 1760]), .05), CUT['bridge'] + .4 + i * .55 + r2.uniform(0, .2), db(-33), r2.uniform(-.6, .6))
add(fx, phonebeep(), B['phone'] + .1, db(-22), .15)
add(fx, ringback(.9), B['phone'] + .8, db(-28), .15)
# loop: the jet comes back under the EP 3 card and is at the hook's level by the last frame
d = DUR - CUT['loop']; x = jetroar(d); ramp = db(-12) + (1 - db(-12)) * np.clip((t_(d) - (d - 3.2)) / 3.2, 0, 1) ** 1.3
addst(fx, x * ramp[:, None], CUT['loop'], JET_G)
seg_amb(CUT['loop'], DUR, wind(DUR - CUT['loop']), db(-36))
for e in EV('pop'): add(fx, popsnd(560), e['t'], db(-19), 0); add(fx, ding(1760, .3), e['t'] + .02, db(-27), 0)
# whooshes on the bigger cuts
for s in ('hq', 'lab', 'reactor', 'jarvis', 'alien', 'city', 'bridge', 'loop'): add(fx, whoosh(.35, 600, 3000), CUT[s] - .18, db(-29), 0)

on = voices(E, vo)
l10 = [e['t'] for e in EV('voice') if e['id'] == 'l10'][0]; vo[int(l10 * SR):int((l10 + 4) * SR)] *= db(2.5)   # the robot voice is thinner
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-5.0)
if os.environ.get('MIXDEBUG'):
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    for e in EV('voice'):
        a = int(e['t'] * SR); b = a + int(1.5 * SR)
        print(e['id'], round(e['t'], 2), 'vo', round(rms(vo[a:b]), 1), 'mus', round(rms(mus[a:b] * db(-5) * db(-9)), 1), 'fx', round(rms(fx[a:b]), 1), 'amb', round(rms(amb[a:b]), 1))

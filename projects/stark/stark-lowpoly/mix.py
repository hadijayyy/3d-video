"""Stark Industries Dipegang Danantara — mix (92 s). Everything synthesized (numpy, no samples).
Music follows the script's beats: a sombre hook cut by a record scratch and half a second of silence; a low tense drone for the threat;
a dry bureaucratic marimba ostinato for the meetings; a bouncy comedy beat (pizzicato bass, clap, marimba) from the generator on;
a build-up for the tension; a brass march and a dramatic sting for the unmasking that stops dead on the cut to the guard;
lobby muzak for the queue; a deliberately over-the-top 'epic orchestral' finale (synth brass, taiko, choir pad, cymbals);
then everything fades to one piano note. Foley: thunder/rain, alarm, paper and rubber stamps, snack boxes, clock, generator
coughs, chat pings, org-chart pops, hotel murmur, sparks, footsteps, glass doors, metal mask, gasp, pen, ticket printer and chime,
revolving door, warehouse room tone. Events come from events.json. Writes out/mix.wav."""
import os, sys, numpy as np
from scipy.signal import fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '../_shared'))
from audio import *   # noqa: F401,F403   (DUR = 92 s, instruments, voices(), bus())
from sfx import click, heartbeat, step, thump   # noqa: E402

E = load_events(os.path.basename(HERE))
EV = lambda ty: [e for e in E if e['type'] == ty]
first = lambda ty: EV(ty)[0]['t']
CUT = {e['shot']: e['t'] for e in EV('cut')}
CUT['desk'] = 0.0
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
B = {k: first(k) for k in ['scratch', 'alarm', 'stamp', 'ff', 'tkdn', 'buzz', 'genset', 'stamp2', 'ping', 'ping2', 'org', 'fizzle', 'unmask', 'reveal', 'jolt', 'hardcut', 'pen', 'ticket', 'later', 'revolve', 'epic', 'hit', 'gudang', 'piano']}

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

# —————————— music ——————————
# A — hook (0–4.55): a sombre pad and two low bells, then the record scratch stops everything
add(mus, softpad(['A2', 'E3', 'C4'], B['scratch'] - .1, .6), 0, db(-13), 0)
add(mus, verb(piano('A2', 4, .7), 2.2, .6, .4), .05, db(-12), -.1)
add(mus, verb(piano('E3', 3, .5), 2.2, .6, .4), 2.15, db(-15), .1)
def scratch(d=.5):
    tt = t_(d); f = 900 * (1 + .9 * np.sin(2 * np.pi * tt / d * 1.5 - .5)); y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5 + bp(nzd(d), 500, 4000) * .6
    return norm(bp(y, 200, 5000)) * np.sin(np.pi * tt / d) ** .4
cutoff(mus, B['scratch'] + .03)
add(fx, scratch(.45), B['scratch'] - .02, db(-9), 0)

# B — setup (5.05–13.45): low drone + soft pulse, thunder on the villain, a stab on the stamp
add(mus, drone('D2', 8.6, .7, 260), CUT['door'] + .03, db(-13), 0)
t = CUT['door'] + .1
while t < B['stamp'] - .05: add(mus, lp(taiko(55, .6, .7), 400), t, db(-17), 0); t += .75
add(mus, softpad(['D3', 'F3', 'A3'], 4.0, .5), CUT['lab'], db(-19), 0)
add(mus, riser(1.4, 300, 4000), B['stamp'] - 1.4, db(-22), 0)
add(mus, brass(['D2', 'A2', 'D3', 'F3'], .5, .8, 1100), B['stamp'], db(-12), 0)

# C — meetings (13.45–24.45): dry marimba ostinato in D minor, 100 bpm; the clock fast-forward makes it skip
BT = .6
pat = ['D4', 'F4', 'A4', 'F4', 'E4', 'G4', 'A4', 'G4', 'D4', 'F4', 'A4', 'C5', 'A#4', 'A4', 'G4', 'E4']
bass = ['D2', 'D2', 'C2', 'C2', 'A#1', 'A#1', 'A1', 'A1']
t = CUT['rapat1'] + .05; k = 0
while t < CUT['reactor'] - .1:
    if not (B['ff'] - .05 < t < B['ff'] + .9):
        add(mus, marimba(pat[k % 16], .3, .55), t, db(-15), .25 * np.sin(k))
        if k % 2 == 0: add(mus, marimba(bass[(k // 4) % 8], .7, .7), t, db(-14), 0)
        if k % 4 == 2: add(mus, click(1.2, .5), t, db(-25), -.3)
    t += BT / 2; k += 1
# fast-forward: a burst of very quick ticks rising in pitch
for i in range(30): add(mus, marimba(['D5', 'F5', 'A5', 'C6'][i % 4], .12, .4), B['ff'] + i * .028, db(-20), .3 * np.sin(i))
add(mus, brass(['D2', 'A2', 'D3', 'F3', 'A#3'], .55, .85, 1200), B['tkdn'], db(-11), 0)

# D — comedy beat (24.45–46.15), F major, 120 bpm: pizzicato bass, clap on 2 and 4, marimba skank, shaker
BT = .5
prog = [('F', 'F2', ['A4', 'C5', 'F5']), ('Dm', 'D2', ['A4', 'D5', 'F5']), ('Bb', 'A#1', ['A#4', 'D5', 'F5']), ('C', 'C2', ['G4', 'C5', 'E5'])]
t0c = CUT['reactor'] + .05; t = t0c; k = 0
while t < CUT['march'] - .05:
    bar = k // 4; name, bn, ch = prog[bar % 4]; beat = k % 4
    hotel = t >= CUT['hotel']
    if beat in (0, 2): add(mus, pizz(bn if beat == 0 else bn[:-1] + str(int(bn[-1]) + 1), .8), t, db(-10), 0)
    if beat in (1, 3): add(mus, clap(.7), t, db(-20), .1)
    if beat == 0: add(mus, kick(.8), t, db(-17), 0)
    for p in ch: add(mus, (vibe(p, .25, .5) if hotel else marimba(p, .2, .5)), t + BT / 2, db(-19), .2 if beat % 2 else -.2)
    add(mus, shaker(.4), t, db(-28), .4); add(mus, shaker(.3), t + BT / 2, db(-31), .4)
    t += BT; k += 1
# '+7' honk
add(mus, brass(['F3', 'A3', 'C4'], .25, .7, 2200), 40.6, db(-14), .2); add(mus, brass(['F#3', 'A#3', 'C#4'], .45, .7, 2200), 40.88, db(-14), .2)

# E — tension (46.15–57.2): drone + quickening ostinato + riser; everything drops away on 'dinas luar'
add(mus, drone('D2', 9.0, .7, 300), CUT['march'], db(-12), 0)
t = CUT['march'] + .05; k = 0
while t < 54.9:
    step_ = .42 - .17 * (t - CUT['march']) / (54.9 - CUT['march'])
    add(mus, marimba(['D3', 'D3', 'F3', 'D3', 'G#3', 'D3', 'A3', 'D3'][k % 8], .25, .6), t, db(-16), .2 * np.sin(k)); t += step_; k += 1
add(mus, riser(3.6, 200, 5000, .7), 54.9 - 3.6, db(-21), 0)
add(mus, verb(taiko(60, 1.0), 1.4, .4, .3), CUT['march'] + .02, db(-10), 0)
add(mus, wahwah(.7), B['fizzle'] + .05, db(-15), 0)

# F — peak (57.2–65.8): brass march as he walks in; suspended pad + heartbeat for the slow-mo unmask; the sting, cut dead
for i, t in enumerate(np.arange(57.25, B['unmask'] - .1, .6)):
    add(mus, verb(taiko(64 if i % 2 == 0 else 80, .8), 1.0, .35, .25), t, db(-11 if i % 2 == 0 else -14), 0)
    if i % 2 == 0: add(mus, brass(['D2', 'A2', 'D3'], .45, .7, 900), t, db(-15), 0)
add(mus, softpad(['D3', 'G#3', 'C4'], B['reveal'] - B['unmask'] + .2, .55), B['unmask'], db(-14), 0)
t = B['unmask']
while t < B['reveal'] - .2: add(mus, lp(heartbeat(1.0), 300), t, db(-13), 0); t += .85
add(mus, riser(1.2, 300, 6000, .6), B['reveal'] - 1.2, db(-19), 0)
sting = brass(['D2', 'A2', 'D3', 'F3', 'A#3', 'D4'], 3.4, 1.0, 2400)
add(mus, sting, B['reveal'], db(-6), 0); add(mus, cymbal(3.0, .8), B['reveal'], db(-15), 0); add(mus, subdrop(2.6), B['reveal'], db(-6), 0)
add(mus, choir(['D3', 'A3', 'D4', 'F4'], 3.2, .6), B['reveal'] + .05, db(-13), 0)
for tt in (B['reveal'], B['reveal'] + .6, B['reveal'] + 1.2, B['reveal'] + 1.8, B['reveal'] + 2.2, B['reveal'] + 2.6): add(mus, taiko(70, .9), tt, db(-10), 0)
cutoff(mus, B['hardcut'], .008)

# G — the guard: no music. H — queue muzak (70.8–77.8): soft vibes bossa, Fmaj7 / Em7 / Dm7 / G7
BT = .55
ch = [['F3', 'A3', 'C4', 'E4'], ['E3', 'G3', 'B3', 'D4'], ['D3', 'F3', 'A3', 'C4'], ['G2', 'B3', 'D4', 'F4']]
bs = ['F2', 'E2', 'D2', 'G2']
t = CUT['guest'] + .15; k = 0; muz = np.zeros((N, 2))
while t < CUT['exit'] - .2:
    bar = k // 4; c = ch[bar % 4]; beat = k % 4
    if beat == 0: add(muz, pizz(bs[bar % 4], .6), t, db(-12), 0)
    if beat == 2: add(muz, pizz(bs[bar % 4][:-1] + str(int(bs[bar % 4][-1]) + 1), .45), t + BT * .5, db(-15), 0)
    if beat in (1, 3): [add(muz, vibe(p, .4, .35, (5.0, .2)), t + BT * (.5 if beat == 3 else 0), db(-19), .2) for p in c]
    add(muz, shaker(.25), t + BT * .5, db(-31), .3)
    t += BT; k += 1
a = int(CUT['wait'] * SR); b = int(CUT['exit'] * SR)
for c in range(2): muz[a:b, c] = lp(muz[a:b, c], 1800) * 1.2   # the lobby speaker gets tinny after 3 hours
mus += muz

# I — the over-the-top 'epic orchestral' finale (77.95–85.15), D major
E0 = B['epic']; HIT = B['hit']
ST = (HIT - E0 - .9) / 4   # four chords, then a riser into the hit
seq = [(E0 + k * ST, ps, ST - .05) for k, ps in enumerate([['D2', 'A2', 'D3', 'F#3', 'A3'], ['A#1', 'F2', 'A#2', 'D3', 'F3'], ['C2', 'G2', 'C3', 'E3', 'G3'], ['A1', 'E2', 'A2', 'C#3', 'E3']])]
for t, ps, d in seq:
    add(mus, brass(ps, d, .9, 2000), t, db(-9), 0); add(mus, choir(ps[1:], d + .3, .55), t, db(-14), 0); add(mus, verb(taiko(62, 1.0), 1.4, .4, .3), t, db(-9), 0)
    for j in range(1, 4): add(mus, taiko(80, .6), t + j * ST / 4, db(-15), .3 * (-1) ** j)
add(mus, riser(HIT - (E0 + 4 * ST - .3), 300, 7000, .8), E0 + 4 * ST - .3, db(-16), 0)
for j in range(8): add(mus, taiko(76, .5), HIT - .8 + j * .1, db(-14 + j * .6), .2 * (-1) ** j)
add(mus, brass(['D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4'], 1.9, 1.0, 2600), HIT, db(-6), 0)
add(mus, choir(['D3', 'A3', 'D4', 'F#4'], 2.2, .7), HIT, db(-11), 0)
add(mus, cymbal(2.4, 1.0), HIT, db(-11), 0); add(mus, subdrop(2.2, 1.0), HIT, db(-6), 0); add(mus, verb(taiko(55, 1.2), 2.0, .5, .4), HIT, db(-6), 0)
f0, f1 = int((CUT['gudang'] - .4) * SR), int((CUT['gudang'] + .5) * SR)
mus[f0:f1] *= np.linspace(1, 0, f1 - f0)[:, None] ** 2; mus[f1:] = 0

# J — closing: a low pad under the warehouse, then one piano note
add(mus, softpad(['D3', 'A3'], 4.0, .4), CUT['gudang'] + .3, db(-22), 0)
add(mus, verb(piano('D4', 5.0, .8), 3.0, .9, .45), B['piano'], db(-11), 0)
f = int(1.2 * SR); mus[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5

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

# hook: a faint city hum, the clock on the wall
amb[:int(B['scratch'] * SR)] += roomtone(B['scratch'], 80, 900)[:int(B['scratch'] * SR)] * db(-40)
# door: storm (rain, thunder on the flashes)
d = CUT['lab'] - CUT['door']; amb[int(CUT['door'] * SR):int(CUT['door'] * SR) + len(t_(d))] += rain(d) * db(-30) * swell(d, .15, .3)[:, None]
add(fx, thunder(3.0), 5.6, db(-14), -.1); add(fx, thunder(2.0), 6.33, db(-20), .2)
# lab alarm: two-tone whoop on the beacon
t = CUT['lab'] + .05
while t < CUT['nota'] - .1:
    dd = .34; tt = t_(dd); f = 700 + 300 * tt / dd; y = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .4 + np.sin(2 * np.pi * np.cumsum(f) / SR)
    add(fx, norm(lp(y, 3000)) * swell(dd, .02, .05), t, db(-27), .3); t += .698
amb[int(CUT['lab'] * SR):int(CUT['nota'] * SR)] += roomtone(CUT['nota'] - CUT['lab'], 50, 300)[:int(CUT['nota'] * SR) - int(CUT['lab'] * SR)] * db(-32)
# paper + stamps
add(fx, whoosh(.4, 1500, 6000), 9.6, db(-27), .3)
add(fx, stampthunk(), B['stamp'], db(-9), 0); add(fx, stampthunk(), B['tkdn'], db(-12), 0); add(fx, stampthunk(), B['stamp2'], db(-12), .2)
add(fx, verb(lp(nzd(.2), 3000) * env_exp(.2, .04), .6, .2, .3), B['stamp'] + .01, db(-24), 0)
# meetings: room tone, clock, snack boxes, ff whoosh, page turns
amb[int(CUT['rapat1'] * SR):int(CUT['reactor'] * SR)] += roomtone(CUT['reactor'] - CUT['rapat1'], 80, 700)[:int(CUT['reactor'] * SR) - int(CUT['rapat1'] * SR)] * db(-36)
for e in EV('snack'): add(fx, boxtap(), e['t'] + .25, db(-24), r2.uniform(-.5, .5))
t = CUT['clock'] + .05
while t < CUT['rapat2']: add(fx, tick(), t, db(-24), .3); t += .5
for i in range(26): add(fx, tick(.8), B['ff'] + i * .032, db(-26), .3)
add(fx, whoosh(.9, 300, 4000), B['ff'], db(-24), 0)
# reactor hum and its denial buzz; the reactor slides away
d = B['buzz'] + .3 - CUT['reactor']; tt = t_(d); add(fx, norm(np.sin(2 * np.pi * 110 * tt) + .4 * np.sin(2 * np.pi * 220 * tt) + .1 * bp(nzd(d), 1000, 3000)) * swell(d, .2, .3), CUT['reactor'], db(-28), -.1)
dd = .55; tt = t_(dd); add(fx, norm(np.sign(np.sin(2 * np.pi * 140 * tt))) * swell(dd, .01, .05), B['buzz'], db(-22), 0)
add(fx, whoosh(.5, 400, 2500), B['buzz'] + .95, db(-26), -.4)
# generator: pull start, the engine, coughs; the armour's hum
add(fx, whoosh(.3, 200, 1500), B['genset'] - .35, db(-24), .3)
d = CUT['org'] - B['genset']; add(fx, chug(d) * swell(d, .2, .4), B['genset'], db(-27), .3)
for e in EV('cough'): add(fx, cough(), e['t'], db(-17 if e['k'] < 5 else -21), .3)
d = CUT['org'] - B['genset'] - .3; tt = t_(d); add(fx, norm(np.sin(2 * np.pi * 82 * tt) * (.6 + .4 * np.sin(2 * np.pi * 3 * tt))) * swell(d, .4, .4), B['genset'] + .3, db(-31), -.1)
# chatbot: stamp 'PENSIUN', message sent, typing, reply
add(fx, ping(1567.98), B['ping'], db(-20), .2)
for i in range(int((B['ping2'] - B['ping'] - .4) / .12)): add(fx, click(2.2, .3), B['ping'] + .4 + i * .12, db(-34), -.2)
add(fx, ping(1046.5), B['ping2'], db(-19), -.2)
# org chart pops
for e in EV('pop'): add(fx, popsnd(500 + 70 * e['k']), e['t'], db(-20), .1)
add(fx, whoosh(.6, 300, 2000), 40.3, db(-28), 0)
# hotel: murmur, cutlery, laughter
d = CUT['march'] - CUT['hotel']; a = int(CUT['hotel'] * SR); amb[a:a + len(t_(d))] += murmur(d) * db(-32) * swell(d, .1, .2)[:, None]
for i in range(10): add(fx, ding(r2.uniform(2800, 4200), .25), CUT['hotel'] + r2.uniform(.2, 3.5), db(-36), r2.uniform(-.6, .6))
# march: wind + thunder + heavy steps
d = CUT['thor'] - CUT['march']; a = int(CUT['march'] * SR); amb[a:a + len(t_(d))] += rain(d) * db(-31)
add(fx, thunder(3.0), 46.75, db(-12), 0)
for t in np.arange(46.25, CUT['thor'], 1 / 2.6): add(fx, lp(thump(1.0, 55), 700), t, db(-22), 0)
# corridor: room tone, steps, sparks, the fizzle
a, b = int(CUT['thor'] * SR), int(CUT['lobby'] * SR); amb[a:b] += roomtone((b - a) / SR, 80, 700)[:b - a] * db(-37)
for t in np.arange(47.9, 49.1, 1 / 2.07): add(fx, lp(step(1.0), 2500), t, db(-24), -.2)
add(fx, crackle(1.6, .03), 49.3, db(-28), -.2)
add(fx, crackle(B['fizzle'] - CUT['dazed'], .03), CUT['dazed'], db(-26), -.1)
dd = .9; tt = t_(dd); add(fx, crackle(dd, .05) * np.exp(-tt / .25), B['fizzle'], db(-20), 0)
add(fx, norm(bp(nzd(.35), 300, 1500)) * swell(.35, .02, .3), B['fizzle'] + .45, db(-27), 0)
# lobby: day room tone (indoor), doors, steps, the mask, the gasp
for s0, s1, g in [(CUT['lobby'], B['hardcut'], -36), (B['hardcut'], CUT['exit'], -33), (CUT['exit'], CUT['saved'], -36)]:
    a, b = int(s0 * SR), int(s1 * SR); amb[a:b] += roomtone((b - a) / SR, 90, 1200)[:b - a] * db(g)
add(fx, whoosh(.6, 500, 3000), 57.35, db(-24), 0)
for t in np.arange(57.6, 59.8, 1 / 2.2): add(fx, verb(lp(thump(1.0, 70), 900), .8, .3, .35), t, db(-20), 0)
add(fx, verb(scrape(1.4), 1.0, .3, .3), B['unmask'] + .7, db(-24), 0)
add(fx, gasp(.8), B['jolt'] - .05, db(-21), .2); add(fx, gasp(.7), B['jolt'] + .05, db(-22), -.2)
add(fx, norm(bp(nzd(.4), 1500, 6000) * env_exp(.4, .1)), B['jolt'] + .1, db(-26), .3)
# guard: one blink-length silence, then a soft card tap on the counter for the KTP
add(fx, click(.8, .6), 69.6, db(-26), -.2)
# guestbook pen, ticket printer, chime
add(fx, scribble(.55), B['pen'], db(-24), 0); add(fx, scribble(.7), B['pen'] + .65, db(-24), 0)
add(fx, printer(.5), B['ticket'] - .3, db(-24), 0); add(fx, chime(), B['ticket'] + .15, db(-20), 0)
# three hours: clock spinning (ticks accelerate), a few far-away chimes as numbers go by
t = B['later']; k = 0
while t < CUT['exit'] - .2: add(fx, tick(.8), t, db(-26), .4); t += max(.035, .45 * .86 ** k); k += 1
for i in range(4): add(fx, chime() * .6, B['later'] + .4 + i * .55, db(-31), .4)
# revolving door + sad steps out
d = 2.1; tt = t_(d); add(fx, norm(bp(nzd(d), 400, 2000) * (.5 + .5 * np.sin(2 * np.pi * 1.4 * tt) ** 2)) * swell(d, .3, .5), B['revolve'] - .2, db(-27), 0)
for t in np.arange(77.95, 80.5, 1 / 1.9): add(fx, lp(step(.8), 2000), t, db(-27), 0)
# saved: city at dusk + birds
a, b = int(CUT['saved'] * SR), int(CUT['gudang'] * SR); amb[a:b] += roomtone((b - a) / SR, 100, 2000)[:b - a] * db(-38)
# warehouse: dark room tone with a slow wind
a = int(CUT['gudang'] * SR); d = DUR - CUT['gudang']; tt = t_(d)
amb[a:a + len(tt)] += np.stack([norm(lp(nzd(d), 400) * (.6 + .4 * np.sin(2 * np.pi * .13 * tt + c))) for c in range(2)], 1)[:N - a] * db(-33)
# whooshes on the bigger cuts
for s in ('door', 'nota', 'reactor', 'org', 'march', 'lobby', 'guest', 'saved'): add(fx, whoosh(.35, 600, 3000), CUT[s] - .18, db(-30), 0)

on = voices(E, vo)
bus(vo, fx, amb, mus, on, os.path.join(HERE, 'out', 'mix.wav'), mus_db=-5.0)
if os.environ.get('MIXDEBUG'):
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    for e in EV('voice'):
        a = int(e['t'] * SR); b = a + int(1.5 * SR)
        print(e['id'], round(e['t'], 2), 'vo', round(rms(vo[a:b]), 1), 'mus', round(rms(mus[a:b] * db(-5) * db(-9)), 1), 'fx', round(rms(fx[a:b]), 1), 'amb', round(rms(amb[a:b]), 1))

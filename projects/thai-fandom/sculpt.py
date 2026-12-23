#!/usr/bin/env python3
"""Sculpt a vinyl-toy character from character.json with signed distance fields.

usage: sculpt.py character.json out_dir   ->  out_dir/<name>.bin + out_dir/<name>.json
Head space: origin = head centre, +y up, +z towards the face, head radius ~1.
Body space: feet on y=0, shoulders ~y 2.5, neck ends ~y 3.1.
"""
import json, os, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from skimage.measure import marching_cubes

F = np.float32
C = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
FACE, HAIR, TOP = C.get('face', {}), C.get('hair', {}), C.get('top', {})
def rgb(h):  # sRGB hex -> linear, because vertex colours are linear in three.js
    v = np.array([int(h[i:i+2], 16) for i in (1, 3, 5)]) / 255
    return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)

# ---------- SDF toolbox
def L(x, y, z): return np.sqrt(x*x + y*y + z*z)
def ell(p, c, r):
    x, y, z = [p[i] - c[i] for i in range(3)]
    k0 = L(x/r[0], y/r[1], z/r[2]); k1 = L(x/r[0]**2, y/r[1]**2, z/r[2]**2)
    return k0*(k0 - 1)/np.maximum(k1, 1e-6)
def sph(p, c, r): return L(p[0]-c[0], p[1]-c[1], p[2]-c[2]) - r
def cap(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    a = np.array(a, float); b = np.array(b, float); ba = b - a
    h = np.clip(sum((p[i]-a[i])*ba[i] for i in range(3))/ba.dot(ba), 0, 1)
    return L(*[p[i]-a[i]-ba[i]*h for i in range(3)]) - (ra + (rb-ra)*h)
def box(p, c, h, r):
    q = [np.abs(p[i]-c[i]) - h[i] + r for i in range(3)]
    return L(*[np.maximum(a, 0) for a in q]) + np.minimum(np.maximum(q[0], np.maximum(q[1], q[2])), 0) - r
def su(a, b, k):  # smooth union
    h = np.maximum(k - np.abs(a-b), 0)/k; return np.minimum(a, b) - h*h*k*.25
def sx(a, b, k): return -su(-a, -b, k)  # smooth intersection
def chain(p, pts, k):
    d = None
    for (a, ra), (b, rb) in zip(pts[:-1], pts[1:]):
        c = cap(p, a, b, ra, rb); d = c if d is None else su(d, c, k)
    return d
def mir(p): return (np.abs(p[0]), p[1], p[2])

out, blob = {}, bytearray()
def put(name, P, N, T, col=None):
    m = {}
    for k, a, t in (('p', P, F), ('n', N, F), ('i', T, np.uint32), ('c', col, F)):
        if a is None: continue
        b = np.ascontiguousarray(a, dtype=t).tobytes(); m[k] = [len(blob), a.size]; blob.extend(b)
    out[name] = m
DETAIL = float(C.get('detail', 1))  # crowd characters use a coarser grid
def mesh(name, f, lo, hi, s, col=None):
    if name not in ('lip', 'teeth'): s = s*DETAIL
    ax = [np.arange(lo[i], hi[i]+s, s, dtype=F) for i in range(3)]
    p = np.meshgrid(*ax, indexing='ij', sparse=True)
    v = np.broadcast_to(f(p), [len(a) for a in ax]).astype(F)
    V, T, _, _ = marching_cubes(v, 0)
    N = np.stack([map_coordinates(q, V.T, order=1) for q in np.gradient(v)], 1)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    P = V*s + np.array(lo); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    if np.einsum('ij,ij->i', np.cross(b-a, c-a), N[T[:, 0]]).mean() < 0: T = T[:, ::-1]
    put(name, P, N, T, col(P) if col else None)

# ---------- head
JW, CH, NS = FACE.get('jaw', 1.0), FACE.get('chin', 1.0), FACE.get('nose', 1.0)
LINES = FACE.get('smileLines', 0.0)
def head(p):
    X = mir(p)
    d = ell(p, (0, .14, -.04), (.93, .96, .95))
    d = su(d, ell(p, (0, -.44, .1), (.73*JW, .68, .75)), .35)
    d = su(d, sph(X, (.42*JW, -.32, .56), .28), .25)
    d = su(d, ell(p, (0, -.86, .42), (.3*CH, .2, .28)), .25)
    ear = sx(ell(X, (.97, -.06, -.04), (.12, .27, .18)), -ell(X, (1.08, -.05, .01), (.07, .17, .1)), .06)
    d = su(d, ear, .07)
    n = su(cap(p, (0, .14, .93), (0, -.14, 1.02), .07*NS, .11*NS), ell(p, (0, -.2, 1.02), (.14*NS, .12*NS, .15*NS)), .08)
    n = su(n, sph(X, (.12*NS, -.23, .95), .075*NS), .06)
    d = su(d, n, .1)
    if LINES > 0:
        g = chain(X, [((.23, -.27, 1.0), .012), ((.40, -.38, .97), .02), ((.47, -.56, .88), .008)], .02)
        d = sx(d, -(g + .02*(1-LINES)), .05)
    return d
SKIN = rgb(C.get('skin', '#e8bd9b')); BL = FACE.get('blush', 1.0)
def headcol(P):
    x = np.abs(P[:, 0]); y, z = P[:, 1], P[:, 2]
    b = np.exp(-(((x-.52)/.2)**2 + ((y+.32)/.17)**2))*(z > .3)
    e = np.exp(-(((x-1.0)/.1)**2 + ((y+.05)/.25)**2)); n = np.exp(-((x/.14)**2 + ((y+.2)/.13)**2))*(z > .9)
    t = np.clip((.5*b + .35*e + .3*n)*BL, 0, .7)[:, None]
    return SKIN*(1-t) + SKIN*np.array([1.0, .60, .63])*t
mesh('head', head, (-1.25, -1.2, -1.15), (1.25, 1.25, 1.3), .0165, headcol)
def surfz(x, y):  # face surface height, to lay decals on
    z = np.full(np.shape(x), 1.5)
    for _ in range(90): z = z - .7*np.clip(head((x, y, z)), -.05, .2)
    return z
def crescent(name, w, t, b, off, yc=-.5, lift=.11):
    U, Vv = np.meshgrid(np.linspace(-1, 1, 61), np.linspace(0, 1, 15), indexing='ij')
    x = U*w; top = yc + t + lift*U**2
    bot = np.minimum(yc - b*np.sqrt(np.maximum(1-U**2, 0)) + (lift+t)*U**2, top)
    y = bot + (top-bot)*Vv; z = surfz(x, y) + off; e = .01
    n = np.stack([surfz(x-e, y)-surfz(x+e, y), surfz(x, y-e)-surfz(x, y+e), np.full(x.shape, 2*e)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    T = [q for i in range(60) for j in range(14) for a in [i*15+j] for q in ([a, a+15, a+1], [a+1, a+15, a+16])]
    put(name, np.stack([x, y, z], -1).reshape(-1, 3), n.reshape(-1, 3), np.array(T))
SM = FACE.get('smile', 1.0)  # 1 = big open smile
if FACE.get('mouth', 'open') == 'open':
    crescent('lip', .335*SM, .012, .165*SM, .007); crescent('teeth', .312*SM, -.002, .135*SM, .014)
else:
    crescent('lip', .27*SM, .012, .022, .008, lift=.10)
out['eyez'] = float(surfz(np.array(.35), np.array(.02)))
BT = FACE.get('brows', 1.0)
def brow(p):
    pts = [((x, y, float(surfz(np.array(x), np.array(y)))+.005), q*BT)
           for x, y, q in zip([.17, .3, .44, .57], [.37, .425, .42, .345], [.026, .036, .034, .018])]
    return chain(p, pts, .05)
mesh('brow', brow, (.05, .25, .6), (.72, .56, 1.15), .011)

# ---------- hair
def shell(p, r=(1.0, 1.0, 1.0), c=(0, .2, -.09), hairline=.65, bottom=-.62, ears=True):
    x, y, z = p; d = ell(p, c, r)
    d = sx(d, -box(p, (0, hairline-1.2, 1.12), (1.4, 1.2, .80), .22), .1)
    if ears: d = sx(d, -box((np.abs(x), y, z), (1.0, -.62, .12), (.5, .46, .42), .12), .08)
    return sx(d, -(y-bottom), .12)
def comb_sides(p, d, a=.006):
    an = np.arctan2(p[1]-.05, -(p[2]-.35)); return d + a*np.sin(an*40)*np.clip((np.abs(p[0])-.45)*3, 0, 1)
def swept(p):  # volume on top, combed back, side part
    x, y, z = p; d = comb_sides(p, shell(p))
    xs = [-.24, -.05, .15, .35, .54, .70]
    for i, x0 in enumerate(xs):
        s = i/(len(xs)-1); top = 1.27 - .05*abs(i-1.5) - .20*s**2
        d = su(d, chain(p, [((x0*.93, .70-.10*s**2, .74-.30*s**2), .085), ((x0+.03, .98-.10*s**2, .74-.30*s**2), .15),
            ((x0*1.06+.05, top-.06, .42-.1*s), .19), ((x0*1.10+.05, top-.05-.08*s, .02), .19),
            ((x0*1.05+.04, top-.24-.1*s, -.42), .17), ((x0*.85+.02, .56, -.74), .08)], .14), .10)
    for i, x0 in enumerate([-.50, -.68]):
        d = su(d, chain(p, [((x0, .62-.12*i, .50-.12*i), .07), ((x0-.03, .80-.15*i, .36), .13), ((x0-.06, .90-.2*i, .0), .15),
            ((x0-.02, .74-.16*i, -.45), .13), ((x0*.85, .42, -.66), .07)], .1), .09)
    m = np.clip((y-.62)*3, 0, 1)
    return d + (.0065*np.sin((x+.16*z+.05*y)*47) + .004*np.sin((x+.10*z)*103+1))*m
def crop(p):   # short and tight
    x, y, z = p; d = comb_sides(p, shell(p, (.99, .99, .99), hairline=.62), .004)
    d = su(d, ell(p, (0, .72, .16), (.74, .46, .62)), .2)
    d = sx(d, -box(p, (0, -.58, 1.12), (1.4, 1.2, .55), .2), .08)
    return d + .010*np.sin(17*x+3*np.sin(9*z))*np.sin(15*z+4*x)*np.clip((y-.3)*2, 0, 1)
def curly(p):  # packed round curls
    d = shell(p, (1.0, 1.0, 1.0)); n = 95; g = np.pi*(3-5**.5); rs = np.random.default_rng(4)
    for i in range(n):
        yy = 1-1.35*i/n; r = np.sqrt(max(0, 1-yy*yy)); a = i*g
        q = (r*np.cos(a)*1.0, .2+yy*1.04, -.09+r*np.sin(a)*1.0)
        if (q[2] > .30 and q[1] < .72) or (abs(q[0]) > .7 and q[1] < -.02 and q[2] > -.45): continue
        d = su(d, sph(p, q, .185+.045*rs.random()), .05)
    return d
def bob(p):    # chin length with a side-swept fringe
    x, y, z = p
    d = ell(p, (0, .12, -.10), (1.10, 1.12, 1.05)); d = su(d, box(p, (0, -.36, -.18), (1.06, .52, .74), .42), .3)
    d = sx(d, -box(p, (0, -.62, 1.10), (.80, 1.30, .92), .3), .12)
    d = sx(d, -(y+.86), .12)
    for i, x0 in enumerate([-.62, -.38, -.12, .14, .40, .64]):
        d = su(d, chain(p, [((-.30+x0*.45, 1.12-.12*abs(x0), .30), .12), ((x0*.9, .93-.16*x0**2, .72-.25*x0**2), .13),
            ((x0*1.08+.04, .60-.10*abs(x0+.3), .90-.42*x0**2), .115)], .14), .13)
    return d + .008*np.sin(30*np.arctan2(x, z+.1)+2*y)*np.clip(1.1-y, 0, 1)
def bun(p):    # pulled back into a top bun
    x, y, z = p; d = shell(p, (.985, .985, .985), hairline=.72)
    a = np.arctan2(x, .9-y); d = d + .008*np.sin(a*34)
    b = ell(p, (0, 1.30, -.28), (.42, .36, .42)); b = b + .014*np.sin(7*np.arctan2(x, z+.28)+9*(y-1.3))
    return su(su(d, b, .08), ell(p, (0, 1.03, -.25), (.27, .10, .27)), .05)
def bangs(p, base, S_, k=.12):
    d = base
    for pts in S_: d = su(d, chain(p, pts, .12), k)
    return d
def idolshell(p):  # full, slightly long on the sides, open face
    x, y, z = p
    d = ell(p, (0, .27, -.10), (1.07, 1.06, 1.04))
    d = sx(d, -box(p, (0, -.52, 1.12), (1.3, 1.22, .92), .25), .10)
    d = sx(d, -box((np.abs(x), y, z), (1.05, -.72, .16), (.5, .52, .40), .12), .08)
    return sx(d, -(y+.70), .12)
def curtain(p):    # centre-parted curtain fringe
    x, y, z = p; S_ = []
    for s in (-1, 1):
        for i, a in enumerate([.10, .26, .44, .62]):
            S_.append([((s*(.03+.05*i), 1.27-.05*i, .05-.02*i), .13), ((s*(a+.06), 1.08-.06*i, .62-.08*i), .145),
                       ((s*(a+.20), .76-.10*i, .84-.13*i), .115), ((s*(a+.33+.02*i), .48-.13*i, .74-.17*i), .05)])
        S_.append([((s*.55, 1.12, -.2), .16), ((s*.92, .75, -.1), .16), ((s*1.02, .30, .0), .12), ((s*1.0, -.05, .05), .05)])
    d = bangs(p, idolshell(p), S_)
    m = np.clip((y-.2)*2, 0, 1)
    return d + (.008*np.sin((np.abs(x)*1.1-.35*z+.12*y)*40) + .004*np.sin((np.abs(x)-.2*z)*93))*m
def fringe(p):     # soft layered fringe swept to one side
    x, y, z = p; S_ = []
    for i, a in enumerate([-.66, -.46, -.26, -.05, .16, .37, .57]):
        S_.append([((-.12+a*.4, 1.27-.08*abs(a), .02), .14), ((a*.9-.04, 1.04-.10*a*a, .66-.2*a*a), .145),
                   ((a+.10, .72-.10*a*a, .92-.42*a*a), .115), ((a+.20, .50-.05*(i % 2)-.12*a*a, .90-.50*a*a), .045)])
    for s in (-1, 1): S_.append([((s*.5, 1.12, -.25), .17), ((s*.90, .78, -.15), .16), ((s*1.02, .35, .0), .12), ((s*1.0, .02, .08), .05)])
    d = bangs(p, idolshell(p), S_)
    return d + (.008*np.sin((x-.3*z+.15*y)*42) + .004*np.sin((x+.1*z)*97))*np.clip((y-.2)*2, 0, 1)
def pony(p):       # side-swept with two space buns, for the crowd
    x, y, z = p; d = bob(p); d = sx(d, -(y+.30), .15); X = mir(p)
    b = sph(X, (.72, 1.12, -.2), .36); b = b + .013*np.sin(8*np.arctan2(X[0]-.72, z+.2)+8*y)
    return su(d, b, .07)
HS = {'curtain': curtain, 'fringe': fringe, 'pony': pony, 'swept': swept, 'crop': crop, 'curly': curly, 'bob': bob, 'bun': bun}
hs = HAIR.get('style', 'swept')
if hs != 'bald':
    r0, r1 = rgb(HAIR.get('root', '#2a1c14')), rgb(HAIR.get('tip', HAIR.get('root', '#4a3020')))
    def haircol(P):
        t = np.clip((P[:, 1]+.5)/1.7, 0, 1)[:, None]; w = .5+.175*np.sin((P[:, 0]+.1*P[:, 2])*29)[:, None]
        return r0 + (r1-r0)*np.clip(t*.95 + .12*(w-.5), 0, 1)
    mesh('hair', HS[hs], (-1.35, -1.0, -1.35), (1.35, 1.8, 1.2), .0165, haircol)

# ---------- torso
ky = [1.0, 1.2, 1.5, 2.0, 2.35, 2.55, 2.72, 2.85, 3.1]
bw = C.get('build', 1.0)
kw = np.array([.63, .66, .67, .77, .83, .74, .50, .33, .27]); kd = np.array([.46, .48, .49, .54, .52, .46, .36, .30, .26])
kw[:6] *= bw; kd[:6] *= bw
def body(p):
    yy = np.ravel(p[1]); s = p[1].shape
    w = gaussian_filter1d(np.interp(yy, ky, kw), 4, mode='nearest').reshape(s); q = gaussian_filter1d(np.interp(yy, ky, kd), 4, mode='nearest').reshape(s)
    return ((np.abs(p[0]/w)**2.35 + np.abs(p[2]/q)**2.35)**(1/2.35) - 1)*np.minimum(w, q)*1.05
def front(x, y, off):  # z of the chest surface
    w, q = np.interp(y, ky, kw), np.interp(y, ky, kd)
    return float(q*max(0, 1-(abs(x)/w)**2.35)**(1/2.35) + off)
def wr(p):  # soft cloth/leather folds
    x, y, z = p
    return .010*np.sin(9*y+5*x+2*np.sin(3*x+4*z))*np.sin(4*x-6*y+1) + .007*np.sin(23*y-9*np.abs(x)+3*np.sin(5*z))
def vee(y): return np.clip((y-1.62)*.36, 0, 1)
def hemmed(p, off, hem, a=1.0):
    y = p[1]; b = body(p); d = b - off + a*wr(p)*np.clip((2.6-y)*2, 0, 1)
    d = np.minimum(d, np.maximum(b-hem, np.abs(y-1.2)-.10))
    return b, sx(d, -(y-1.1), .05)
def biker(p):  # open leather jacket: lapels, stand collar, zip
    x, y, z = p; ax = np.abs(x); b, d = hemmed(p, .05, .085)
    d = sx(d, y-2.74, .08)
    d = sx(d, -np.maximum(np.maximum(ax-vee(y)-.012, -z), -(y-1.05)), .05)
    cx = np.sqrt((x/1.10)**2 + ((z+.03)/.92)**2)
    col = np.maximum(np.abs(cx-(.40+.24*(y-2.72)))-.045, np.abs(y-2.82)-.17)
    d = su(d, sx(col, -np.maximum(ax-.20-.3*(y-2.6), -z), .04)-.012, .05)
    A = [(.03, 1.66), (.50, 2.22), (.56, 2.50), (.38, 2.74)]; lp = None
    for a, e in zip(A, A[1:]+A[:1]):
        e = np.array(e)-np.array(a); n = np.array([e[1], -e[0]])/np.hypot(*e); q = (ax-a[0])*n[0]+(y-a[1])*n[1]
        lp = q if lp is None else np.maximum(lp, q)
    d = su(d, np.maximum(sx(np.abs(b-.10)-.022, lp, .05), -z)-.018, .02)
    return d + .016*np.exp(-((y-2.33-.05*ax)/.012)**2)*(z < 0)
def hoodie(p):
    x, y, z = p; b, d = hemmed(p, .075, .10, .9); d = sx(d, y-2.80, .08)
    pk = np.maximum(np.maximum(np.abs(x)-.40+.35*np.clip(y-1.62, 0, 1), np.abs(y-1.62)-.21), -z)
    d = su(d, sx(np.abs(b-.10)-.02, pk, .05)-.012, .03)
    r = np.sqrt((x/1.02)**2 + ((z+.04)/1.0)**2); back_ = np.clip(.5-z*1.1, 0, 1)
    hood = np.sqrt((r-.46-.10*back_)**2 + ((y-2.76-.03*back_)/1.15)**2) - (.13+.11*back_)
    return su(d, hood, .07)
def crew(p):   # t-shirt / knit
    x, y, z = p; b, d = hemmed(p, .035, .045, .8)
    ring = np.sqrt((np.sqrt((x/1.02)**2+(z/.98)**2)-.365)**2 + ((y-2.79-.10*z)*.9)**2) - .045
    return su(sx(d, y-2.80-.10*z, .06), ring, .03)
kind = TOP.get('type', 'crew')
mesh('top', {'biker': biker, 'hoodie': hoodie, 'crew': crew}[kind], (-1.15, 1.0, -.95), (1.15, 3.15, .85), .0105 if kind == 'biker' else .0135)
if kind == 'biker':
    mesh('inner', lambda p: sx(body(p)-.012+.006*np.sin(14*p[1]+8*p[0]), p[1]-2.80, .05), (-.98, 1.15, -.7), (.98, 2.95, .7), .022)
    out['zip'] = [[float(vee(y)), float(y), front(vee(y), y, .055)] for y in np.linspace(1.14, 2.52, 64)]
    out['pockets'] = [[x, y, front(x, y, .072)] for x, y in [(.30, 1.78), (.38, 1.62), (.45, 1.47)]]
out['chest'] = [[y, front(0, y, .09)] for y in np.linspace(1.2, 2.7, 31)]
mesh('neck', lambda p: cap(p, (0, 2.5, -.02), (0, 3.2, 0), .27, .29), (-.4, 2.6, -.4), (.4, 3.3, .4), .022)

# ---------- legs, shoes, hand
def legs(p):
    X = mir(p); x, y, z = p
    d = su(ell(p, (0, 1.28, 0), (.62*bw, .32, .43*bw)), cap(X, (.33, 1.2, 0), (.37, .36, 0), .33, .265), .1)
    d = d + .016*np.sin(21*y+4*x+2*np.sin(4*z))*np.clip((.9-y)*2, 0, 1) + .006*np.sin(11*y-6*X[0])
    return sx(d, -(y-.24), .04)
mesh('legs', legs, (-.95, .15, -.7), (.95, 1.65, .7), .019)
def shoes(p):
    X = mir(p); d = su(ell(X, (.40, .17, .22), (.235, .19, .42)), cap(X, (.38, .2, -.05), (.38, .42, -.05), .21), .12)
    return sx(d, -(p[1]-.07), .02)
mesh('shoes', shoes, (-.8, 0, -.4), (.8, .7, .8), .018)
mesh('soles', lambda p: np.maximum(ell((np.abs(p[0]), p[1]*0, p[2]), (.40, 0, .18), (.262, .2, .48)), np.abs(p[1]-.045)-.035)-.01, (-.8, -.05, -.5), (.8, .2, .85), .016)
def hand(p):  # wrist at origin, fingers +y, palm +z, thumb +x
    d = su(box(p, (0, .17, 0), (.145, .135, .065), .06), cap(p, (0, -.12, 0), (0, .1, 0), .095), .06)
    for x, l in [(.105, .20), (.036, .235), (-.036, .22), (-.105, .165)]:
        d = su(d, chain(p, [((x, .27, 0), .047), ((x*1.12, .27+l*.55, .03), .046), ((x*1.10, .27+l*.88, .115), .041)], .02), .022)
    return su(d, chain(p, [((.10, .07, .02), .06), ((.205, .19, .05), .054), ((.235, .30, .07), .046)], .03), .05)
mesh('hand', hand, (-.25, -.25, -.15), (.36, .62, .25), .0105)

out['character'] = C
NM = os.path.splitext(os.path.basename(sys.argv[1]))[0]
open(f'{OUT}/{NM}.bin', 'wb').write(blob); json.dump(out, open(f'{OUT}/{NM}.json', 'w'))
print(f'{NM}: sculpted {len(out)} parts, {len(blob)/1e6:.1f} MB')

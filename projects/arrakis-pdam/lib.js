// lib.js — detailed model kit for "Arrakis dikelola PDAM".
// Everything is procedural (lathe / tube / extrude / displaced meshes), no external assets.
import { THREE, lerp, clamp01, rng } from '/engine/stage.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let ST = null;
export function initLib(st) { ST = st; }

// ------------------------------------------------------------------ basics
const _mats = new Map();
/** smooth standard material (cached). o: rough, metal, emissive, ei, opacity, side, flat, map, bump, unique */
export function M(color, o = {}) {
  const key = color + JSON.stringify({ ...o, map: o.map ? o.map.uuid : 0, bump: o.bump ? o.bump.uuid : 0 });
  if (!o.unique && _mats.has(key)) return _mats.get(key);
  const m = new THREE.MeshStandardMaterial({
    color, roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, flatShading: !!o.flat,
    emissive: o.emissive || '#000000', emissiveIntensity: o.ei ?? 1,
    transparent: (o.opacity ?? 1) < 1 || !!o.transparent, opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide, depthWrite: o.depthWrite ?? true,
  });
  if (o.map) m.map = o.map;
  if (o.bump) { m.bumpMap = o.bump; m.bumpScale = o.bumpScale ?? 1; }
  if (o.vc) m.vertexColors = true;
  if (o.fog === false) m.fog = false;
  if (!o.unique) _mats.set(key, m);
  return m;
}
export function grp(parent, pos = [0, 0, 0], rot) {
  const g = new THREE.Group(); g.position.set(...pos); if (rot) g.rotation.set(...rot);
  (parent || ST.scene).add(g); return g;
}
export function mesh(geo, m, parent, pos, rot, scl, o = {}) {
  const x = new THREE.Mesh(geo, typeof m === 'string' ? M(m) : m);
  x.castShadow = o.cast ?? true; x.receiveShadow = o.recv ?? true;
  if (pos) x.position.set(...pos);
  if (rot) x.rotation.set(...rot);
  if (scl != null) typeof scl === 'number' ? x.scale.setScalar(scl) : x.scale.set(...scl);
  (parent || ST.scene).add(x); return x;
}
const _g = new Map();
const cache = (k, f) => { if (!_g.has(k)) _g.set(k, f()); return _g.get(k); };
export const G = {
  box: (w, h, d, r = 0.02, s = 3) => cache(`rb${w}|${h}|${d}|${r}|${s}`, () => (r > 0 ? new RoundedBoxGeometry(w, h, d, s, r) : new THREE.BoxGeometry(w, h, d))),
  cyl: (rt, rb, h, seg = 16, open = false) => cache(`cy${rt}|${rb}|${h}|${seg}|${open}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  sph: (r, ws = 18, hs = 14) => cache(`sp${r}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs)),
  cap: (r, len, seg = 12) => cache(`ca${r}|${len}|${seg}`, () => new THREE.CapsuleGeometry(r, len, 4, seg)),
  tor: (R, r, rs = 10, ts = 28, arc = Math.PI * 2) => cache(`to${R}|${r}|${rs}|${ts}|${arc}`, () => new THREE.TorusGeometry(R, r, rs, ts, arc)),
  cone: (r, h, seg = 8) => cache(`co${r}|${h}|${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  ico: (r, d = 0) => cache(`ic${r}|${d}`, () => new THREE.IcosahedronGeometry(r, d)),
  lathe: (pts, seg = 24, ps = 0, pl = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, ps, pl),
  tube: (pts, r, seg = 32, rs = 8, closed = false) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rs, closed),
  extrude: (shape, depth, bevel = 0.02) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
    g.translate(0, 0, -depth / 2); return g;
  },
};

/** canvas texture */
export function ctex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.canvas = c; t.ctx = g;
  return t;
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function txt(g, s, x, y, size, color = '#fff', weight = 900, align = 'center') {
  g.font = `${weight} ${size}px Inter, Montserrat, Arial, sans-serif`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
/** plane with canvas painter; returns mesh with .paint(q) (redraws only when q changes) */
export function panel(parent, w, h, ppu, painter, o = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * ppu); c.height = Math.round(h * ppu);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const matl = o.lit
    ? new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: o.rough ?? 0.7, side: o.side ?? THREE.FrontSide, emissive: o.glow ? '#ffffff' : '#000000', emissiveMap: o.glow ? tex : null, emissiveIntensity: o.glow ?? 0 })
    : new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: o.side ?? THREE.FrontSide });
  const geo = o.geo || new THREE.PlaneGeometry(w, h);
  const m = new THREE.Mesh(geo, matl);
  m.castShadow = !!o.cast; m.receiveShadow = !!o.lit;
  let last = null;
  m.paint = (q = {}) => {
    const k = JSON.stringify(q); if (k === last) return m; last = k;
    const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); painter(g, c.width, c.height, q); tex.needsUpdate = true; return m;
  };
  m.paint(o.q || {});
  if (o.pos) m.position.set(...o.pos);
  if (o.rot) m.rotation.set(...o.rot);
  (parent || ST.scene).add(m);
  return m;
}
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ noise + terrain
function hash2(a, b) { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
export function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi), hash2(xi + 1, zi), u), lerp(hash2(xi, zi + 1), hash2(xi + 1, zi + 1), u), v);
}
export function fbm(x, z, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * f, z * f); f *= 2.03; a *= 0.5; } return s; }

/** sand ripple texture (color + bump) */
export function sandTextures() {
  const R = rng(11);
  const draw = (bump) => (g, w, h) => {
    g.fillStyle = bump ? '#808080' : '#f6ead8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const y0 = (i / 46) * h, ph = R() * 6, amp = 3 + R() * 5;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * 0.021 + ph) * amp + Math.sin(x * 0.07 + ph * 2) * 1.5; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.lineWidth = 3 + R() * 3; g.strokeStyle = bump ? 'rgba(255,255,255,.55)' : 'rgba(255,250,240,.6)'; g.stroke();
      g.translate(0, 4); g.lineWidth = 2; g.strokeStyle = bump ? 'rgba(0,0,0,.5)' : 'rgba(170,120,70,.22)'; g.stroke(); g.translate(0, -4);
    }
    for (let i = 0; i < 2200; i++) { // grains
      g.fillStyle = bump ? `rgba(${R() > 0.5 ? 255 : 0},${R() > 0.5 ? 255 : 0},0,.25)` : `rgba(${150 + R() * 80},${100 + R() * 60},${60 + R() * 40},${0.15 + R() * 0.2})`;
      g.fillRect(R() * w, R() * h, 2, 2);
    }
  };
  return { map: ctex(512, 512, draw(false), { repeat: [1, 1] }), bump: ctex(512, 512, draw(true), { repeat: [1, 1], linear: true }) };
}

// ------------------------------------------------------------------ human rig
/** articulated human. side index 0 = character's right (x-), 1 = left (x+). Faces +z. */
export function human(parent, pos, o = {}) {
  const s = o.s ?? 1, skin = o.skin ?? '#b47c56';
  const suit = o.suit ?? '#4b463f', pants = o.pants ?? suit, boot = o.boot ?? '#2b241f', glove = o.glove ?? skin, shirt = o.shirt ?? suit;
  const skinM = o.skinUnique ? M(skin, { unique: true, rough: 0.65 }) : M(skin, { rough: 0.65 });
  const root = grp(parent, pos); root.scale.setScalar(s); root.rotation.y = o.ry ?? 0;
  const J = { root, sh: [], el: [], hand: [], hip: [], kn: [], ank: [], skinM };
  const pelvis = (J.pelvis = grp(root, [0, 1.0, 0]));
  mesh(G.box(0.34, 0.2, 0.22, 0.08), pants, pelvis, [0, -0.02, 0]);
  const spine = (J.spine = grp(pelvis, [0, 0.06, 0]));
  const torsoG = cache('torso', () => G.lathe([[0, 0], [0.165, 0], [0.18, 0.1], [0.195, 0.26], [0.225, 0.4], [0.215, 0.5], [0.13, 0.555], [0, 0.565]], 22));
  J.torso = mesh(torsoG, shirt, spine, [0, 0, 0], null, [1, 1, o.chest ?? 0.66]);
  const neck = (J.neck = grp(spine, [0, 0.55, 0]));
  mesh(G.cyl(0.052, 0.062, 0.13, 12), skinM, neck, [0, 0.04, 0]);
  const head = (J.head = grp(neck, [0, 0.17, 0]));
  J.skull = mesh(G.sph(0.115, 22, 18), skinM, head, [0, 0, 0], null, [0.92, 1.1, 1.0]);
  mesh(G.sph(0.09, 16, 12), skinM, head, [0, -0.055, 0.02], null, [0.95, 0.75, 0.95]); // jaw
  mesh(G.sph(0.022, 10, 8), skinM, head, [0, -0.008, 0.112], null, [0.8, 1.2, 1.1]); // nose
  mesh(G.cone(0.02, 0.045, 8), skinM, head, [0, 0.004, 0.105], [0.35, 0, 0]);
  [-1, 1].forEach((k) => mesh(G.sph(0.03, 10, 8), skinM, head, [k * 0.104, -0.005, -0.005], null, [0.4, 0.75, 0.55])); // ears
  J.eyes = []; J.brows = [];
  [-1, 1].forEach((k) => {
    mesh(G.sph(0.021, 12, 10), o.sclera ?? '#f4f1ea', head, [k * 0.041, 0.022, 0.091], null, [1, 0.8, 0.55], { cast: false });
    const ir = mesh(G.sph(0.012, 10, 8), M(o.eye ?? '#3a2a1e', o.eyeGlow ? { emissive: o.eye, ei: 0.7 } : {}), head, [k * 0.041, 0.022, 0.101], null, [1, 1, 0.5], { cast: false });
    J.eyes.push(ir);
    const b = mesh(G.box(0.052, 0.012, 0.016, 0.005), o.hairC ?? '#241a14', head, [k * 0.043, 0.056, 0.1], [0, 0, -k * (o.brow ?? 0.1)], null, { cast: false });
    J.brows.push(b);
  });
  J.mouth = mesh(G.cap(0.008, 0.035, 6), '#6e3a32', head, [0, -0.058, 0.1], [0, 0, Math.PI / 2], null, { cast: false });
  // arms
  [-1, 1].forEach((k, i) => {
    const sh = grp(spine, [k * 0.235, 0.47, 0]);
    mesh(G.sph(0.075, 14, 12), shirt, sh, [0, 0, 0]);
    mesh(G.cap(0.058, 0.2, 12), o.sleeve ?? shirt, sh, [0, -0.15, 0]);
    const el = grp(sh, [0, -0.3, 0]);
    mesh(G.sph(0.052, 12, 10), o.sleeve2 ?? o.sleeve ?? shirt, el, [0, 0, 0]);
    mesh(G.cap(0.05, 0.19, 12), o.sleeve2 ?? o.sleeve ?? shirt, el, [0, -0.13, 0]);
    const hand = grp(el, [0, -0.27, 0]);
    mesh(G.box(0.075, 0.09, 0.04, 0.018), glove, hand, [0, -0.035, 0]);
    const fing = mesh(G.box(0.07, 0.065, 0.032, 0.014), glove, hand, [0, -0.1, 0.008], [0.35, 0, 0]);
    mesh(G.cap(0.014, 0.04, 6), glove, hand, [-k * 0.043, -0.05, 0.02], [0.4, 0, k * 0.5]);
    J.sh.push(sh); J.el.push(el); J.hand.push(hand); J.fingers = fing;
  });
  // legs
  [-1, 1].forEach((k) => {
    const hip = grp(pelvis, [k * 0.095, -0.06, 0]);
    mesh(G.cap(0.078, 0.3, 12), pants, hip, [0, -0.21, 0]);
    const kn = grp(hip, [0, -0.43, 0]);
    mesh(G.sph(0.066, 12, 10), pants, kn, [0, 0, 0]);
    mesh(G.cap(0.062, 0.3, 12), pants, kn, [0, -0.2, 0]);
    const ank = grp(kn, [0, -0.43, 0]);
    mesh(G.cyl(0.072, 0.068, 0.17, 14), boot, ank, [0, 0.07, 0]);
    mesh(G.box(0.12, 0.1, 0.25, 0.045), boot, ank, [0, -0.03, 0.045]);
    mesh(G.box(0.13, 0.03, 0.27, 0.012), o.sole ?? '#1a1512', ank, [0, -0.075, 0.045]);
    J.hip.push(hip); J.kn.push(kn); J.ank.push(ank);
  });
  root.J = J;
  return root;
}
const Z3 = [0, 0, 0];
/** pose: rotations in radians. keys: spine neck head shR shL elR elL hipR hipL knR knL ankR ankL handR handL pelvis, y (pelvis height) */
export function pose(h, p = {}) {
  const J = h.J;
  const set = (o, r) => { r = r || Z3; o.rotation.set(r[0] || 0, r[1] || 0, r[2] || 0); };
  set(J.pelvis, p.pelvis); J.pelvis.position.y = p.y ?? 1.0;
  set(J.spine, p.spine); set(J.neck, p.neck); set(J.head, p.head);
  set(J.sh[0], p.shR || [0, 0, -0.09]); set(J.sh[1], p.shL || [0, 0, 0.09]);
  set(J.el[0], p.elR || [-0.12, 0, 0]); set(J.el[1], p.elL || [-0.12, 0, 0]);
  set(J.hand[0], p.handR); set(J.hand[1], p.handL);
  set(J.hip[0], p.hipR); set(J.hip[1], p.hipL);
  set(J.kn[0], p.knR); set(J.kn[1], p.knL);
  set(J.ank[0], p.ankR); set(J.ank[1], p.ankL);
}
/** blend two pose objects */
export function mix(a, b, t) {
  const o = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const A = a[k], B = b[k];
    if (k === 'y') { o.y = lerp(A ?? 1, B ?? 1, t); continue; }
    const da = A || DEF[k] || Z3, db = B || DEF[k] || Z3;
    o[k] = [0, 1, 2].map((i) => lerp(da[i] || 0, db[i] || 0, t));
  }
  return o;
}
const DEF = { shR: [0, 0, -0.09], shL: [0, 0, 0.09], elR: [-0.12, 0, 0], elL: [-0.12, 0, 0] };
/** walk cycle pose at phase ph (radians), amplitude a */
export function walk(ph, a = 1, extra = {}) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return {
    y: 1.0 - Math.abs(c) * 0.03 * a,
    hipR: [-0.45 * s * a, 0, 0], hipL: [0.45 * s * a, 0, 0],
    knR: [Math.max(0, -c) * 0.7 * a + 0.08, 0, 0], knL: [Math.max(0, c) * 0.7 * a + 0.08, 0, 0],
    shR: [0.4 * s * a, 0, -0.1], shL: [-0.4 * s * a, 0, 0.1],
    elR: [-0.35, 0, 0], elL: [-0.35, 0, 0], spine: [0.05 * a, 0.06 * s * a, 0], ...extra,
  };
}
export const P = {
  kneel: { y: 0.3, hipR: [-1.45, 0, 0], hipL: [-1.45, 0, 0], knR: [2.7, 0, 0], knL: [2.7, 0, 0], ankR: [0.6, 0, 0], ankL: [0.6, 0, 0], spine: [0.15, 0, 0] },
  sujud: { y: 0.28, hipR: [-1.5, 0, 0], hipL: [-1.5, 0, 0], knR: [2.75, 0, 0], knL: [2.75, 0, 0], ankR: [0.6, 0, 0], ankL: [0.6, 0, 0],
    spine: [1.2, 0, 0], neck: [0.25, 0, 0], shR: [-2.75, 0, -0.15], shL: [-2.75, 0, 0.15], elR: [-0.15, 0, 0], elL: [-0.15, 0, 0] },
  cheer: { shR: [-0.25, 0, -2.6], shL: [-0.25, 0, 2.6], elR: [-0.4, 0, 0], elL: [-0.4, 0, 0], head: [-0.2, 0, 0] },
  shrug: { shR: [0, 0, -0.55], shL: [0, 0, 0.55], elR: [-1.45, 0.6, 0], elL: [-1.45, -0.6, 0], handR: [0, 0, 0.6], handL: [0, 0, -0.6], head: [0, 0, 0.18] },
  phone: { shR: [-0.25, 0, -0.75], elR: [-2.35, 0.25, 0], handR: [0, 0, 0.3], head: [0, 0, -0.08] },
  facepalm: { shL: [-1.2, 0, 0.45], elL: [-2.2, -0.5, 0], spine: [0.12, 0, 0], neck: [0.25, 0, 0], head: [0.15, 0, 0] },
  point: { shR: [-1.5, 0.35, -0.15], elR: [-0.05, 0, 0] },
  carry: { shR: [-0.75, 0, 0.12], shL: [-0.75, 0, -0.12], elR: [-0.95, 0, 0], elL: [-0.95, 0, 0], spine: [-0.08, 0, 0] },
  sit: { y: 0.92, hipR: [-1.4, 0, 0.06], hipL: [-1.4, 0, -0.06], knR: [1.35, 0, 0], knL: [1.35, 0, 0], shR: [-0.95, 0, 0.05], shL: [-0.95, 0, -0.05], elR: [-0.4, 0, 0], elL: [-0.4, 0, 0] },
};

// ------------------------------------------------------------------ costumes
/** desert stillsuit + optional hood/cloak/mask (Fremen) */
export function stillsuit(h, o = {}) {
  const J = h.J, rib = o.rib ?? '#2f2c28', strap = o.strap ?? '#6b5236';
  const ringM = M(rib, { rough: 0.6 });
  // ribbing on limbs
  const ring = (parent, r, ys) => ys.forEach((y) => mesh(G.tor(r, 0.009, 6, 22), ringM, parent, [0, y, 0], [Math.PI / 2, 0, 0], null, { cast: false }));
  J.hip.forEach((p) => ring(p, 0.082, [-0.1, -0.18, -0.26, -0.34]));
  J.kn.forEach((p) => ring(p, 0.066, [-0.1, -0.18, -0.26]));
  J.sh.forEach((p) => ring(p, 0.061, [-0.1, -0.17, -0.24]));
  J.el.forEach((p) => ring(p, 0.053, [-0.07, -0.14, -0.2]));
  for (let i = 0; i < 5; i++) mesh(G.tor(0.205 + (i > 2 ? 0.01 : 0), 0.008, 6, 30), ringM, J.spine, [0, 0.06 + i * 0.075, 0], [Math.PI / 2, 0, 0], [1, 0.66, 1], { cast: false });
  // chest catch-pockets + harness straps
  [-1, 1].forEach((k) => {
    mesh(G.box(0.05, 0.62, 0.02, 0.01), strap, J.spine, [k * 0.09, 0.3, 0.145], [0.08, 0, k * 0.32]);
    mesh(G.box(0.09, 0.08, 0.04, 0.015), rib, J.spine, [k * 0.11, 0.3, 0.14]);
  });
  // belt + pouches
  mesh(G.tor(0.182, 0.028, 8, 30), strap, J.pelvis, [0, 0.05, 0], [Math.PI / 2, 0, 0], [1, 0.68, 1]);
  mesh(G.box(0.07, 0.05, 0.02, 0.008), '#c9a86a', J.pelvis, [0, 0.05, 0.128], null, null, { cast: false });
  [-0.13, 0.13, 0.17].forEach((x, i) => mesh(G.box(0.08, 0.1, 0.06, 0.02), '#5a4630', J.pelvis, [x, -0.01, i === 2 ? -0.05 : 0.08], [0, x * 2, 0]));
  // collar + breathing tubes
  mesh(G.tor(0.07, 0.02, 8, 18), rib, J.neck, [0, -0.01, 0], [Math.PI / 2, 0, 0]);
  [-1, 1].forEach((k) => mesh(G.tube([[k * 0.05, -0.02, 0.05], [k * 0.09, 0.05, 0.08], [k * 0.07, 0.12, 0.11], [k * 0.035, 0.115, 0.13]], 0.009, 16, 6), '#5a534a', J.neck, [0, 0, 0]));
  if (o.mask) {
    mesh(G.sph(0.08, 18, 12), '#5e574e', J.head, [0, -0.062, 0.055], null, [1.05, 0.62, 0.75]);
    mesh(G.cyl(0.018, 0.02, 0.025, 12), '#3d3833', J.head, [0, -0.062, 0.115], [Math.PI / 2, 0, 0]);
    mesh(G.tor(0.016, 0.004, 6, 14), '#8a7f70', J.head, [0, -0.062, 0.128]);
    [-1, 1].forEach((k) => mesh(G.tube([[k * 0.01, -0.01, 0.116], [k * 0.025, -0.025, 0.12], [k * 0.05, -0.045, 0.105]], 0.004, 8, 5), '#4a443d', J.head, [0, 0, 0], null, null, { cast: false }));
  }
  if (o.hood) {
    const gap = 1.7;
    const hood = mesh(new THREE.SphereGeometry(0.15, 22, 14, Math.PI / 2 + gap / 2, Math.PI * 2 - gap, 0, Math.PI * 0.66), M(o.cloak ?? '#8a6f4e', { side: THREE.DoubleSide, rough: 0.95 }), J.head, [0, 0.015, -0.012], null, [1, 1.12, 1.08]);
    mesh(G.cone(0.05, 0.08, 10), o.cloak ?? '#8a6f4e', J.head, [0, 0.17, -0.06], [-0.6, 0, 0]);
    mesh(G.lathe([[0.1, 0.02], [0.16, -0.08], [0.24, -0.16]], 18, 0.9, Math.PI * 2 - 1.8), M(o.cloak ?? '#8a6f4e', { side: THREE.DoubleSide, rough: 0.95 }), J.neck, [0, 0, -0.01]);
    J.hood = hood;
  }
  if (o.cloak) cloak(h, o.cloak, o.cloakGap ?? 1.5, o.cloakLen ?? 0.55);
  if (o.hair) hair(h, o.hair);
}
export function cloak(h, color, gap = 1.5, len = 0.55) {
  const J = h.J;
  const m = M(color, { side: THREE.DoubleSide, rough: 0.95 });
  const pts = [[0.12, 0.6], [0.22, 0.54], [0.27, 0.45], [0.275, 0.2], [0.3, -0.1], [0.33, -0.35], [0.36, -0.35 - len]];
  const g = G.lathe(pts, 26, gap / 2, Math.PI * 2 - gap);
  // folds: ripple radius
  const p = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), y = v.y;
    const f = 1 + Math.sin(a * 9) * 0.035 * smooth(0.4, -0.6, y);
    p.setXYZ(i, v.x * f, y, v.z * f);
  }
  g.computeVertexNormals();
  J.cloak = mesh(g, m, J.spine, [0, 0, -0.01], null, [1, 1, 0.78]);
  // trim at hem
  return J.cloak;
}
export function hair(h, color) {
  const J = h.J, R = rng(5);
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, el = 0.2 + R() * 1.1;
    const x = Math.cos(a) * Math.cos(el) * 0.105, z = Math.sin(a) * Math.cos(el) * 0.11 - 0.015, y = Math.sin(el) * 0.12 + 0.03;
    if (z > 0.07 && y < 0.09) continue; // keep face clear
    mesh(G.sph(0.04 + R() * 0.018, 10, 8), M(color, { rough: 0.9 }), J.head, [x, y, z], null, [1, 0.8, 1]);
  }
  mesh(G.sph(0.118, 18, 12), M(color, { rough: 0.9 }), J.head, [0, 0.04, -0.018], null, [0.97, 0.92, 1.0]);
}
/** PDAM field officer uniform */
export function officerKit(h, o = {}) {
  const J = h.J, navy = '#1d2a47', gold = '#d6b153';
  [-1, 1].forEach((k) => {
    mesh(G.box(0.08, 0.075, 0.015, 0.008), '#5f8fcb', J.spine, [k * 0.095, 0.37, 0.142]); // pockets
    mesh(G.box(0.085, 0.02, 0.018, 0.006), '#4f7fbb', J.spine, [k * 0.095, 0.41, 0.145]); // flaps
    mesh(G.box(0.08, 0.025, 0.12, 0.008), navy, J.sh[k < 0 ? 0 : 1], [0, 0.07, 0], [0, 0, 0]); // epaulettes
    mesh(G.box(0.07, 0.04, 0.02, 0.01), '#e9edf2', J.neck, [k * 0.04, -0.01, 0.06], [0.2, 0, k * 0.5]); // collar
  });
  for (let i = 0; i < 5; i++) mesh(G.sph(0.008, 6, 5), '#f4f4f4', J.spine, [0, 0.12 + i * 0.085, 0.148], null, null, { cast: false });
  mesh(G.tor(0.18, 0.025, 8, 30), '#15151a', J.pelvis, [0, 0.06, 0], [Math.PI / 2, 0, 0], [1, 0.68, 1]);
  mesh(G.box(0.06, 0.045, 0.02, 0.006), gold, J.pelvis, [0, 0.06, 0.127], null, null, { cast: false });
  panel(J.spine, 0.11, 0.03, 900, (g, w, hh) => { g.fillStyle = '#20232a'; rr(g, 0, 0, w, hh, hh * 0.2); g.fill(); txt(g, o.name || 'SUPARMAN', w / 2, hh / 2, hh * 0.62, '#fff', 800); }, { pos: [-0.095, 0.455, 0.152] });
  // lanyard + ID
  mesh(G.tube([[-0.07, 0.53, 0.09], [-0.05, 0.4, 0.148], [0, 0.27, 0.155], [0.05, 0.4, 0.148], [0.07, 0.53, 0.09]], 0.006, 20, 4), '#2e6fd0', J.spine, [0, 0, 0], null, null, { cast: false });
  panel(J.spine, 0.07, 0.095, 900, (g, w, hh) => { g.fillStyle = '#fff'; rr(g, 0, 0, w, hh, w * 0.1); g.fill(); g.fillStyle = '#2e6fd0'; g.fillRect(0, 0, w, hh * 0.25); txt(g, 'PDAM', w / 2, hh * 0.13, hh * 0.15); g.fillStyle = '#c99f7a'; g.fillRect(w * 0.3, hh * 0.32, w * 0.4, hh * 0.32); txt(g, 'PETUGAS', w / 2, hh * 0.8, hh * 0.12, '#222', 800); }, { pos: [0, 0.24, 0.158] });
  // cap
  const capG = grp(J.head, [0, 0.085, 0.005], [-0.08, 0, 0]);
  mesh(G.cyl(0.115, 0.122, 0.07, 22), navy, capG, [0, 0.02, 0]);
  mesh(G.sph(0.116, 22, 10), navy, capG, [0, 0.05, 0], null, [1, 0.45, 1]);
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 24, 1, false, -Math.PI / 2, Math.PI), M('#111621'), capG, [0, -0.01, 0.05], [0.12, 0, 0], [1, 1, 0.75]);
  panel(capG, 0.05, 0.04, 900, (g, w, hh) => { g.fillStyle = gold; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w, hh * 0.6, w * 0.8, hh, w / 2, hh); g.bezierCurveTo(w * 0.2, hh, 0, hh * 0.6, w / 2, 0); g.fill(); }, { pos: [0, 0.03, 0.124] });
  // moustache
  mesh(G.box(0.06, 0.013, 0.015, 0.006), '#1c1410', J.head, [0, -0.038, 0.108], null, null, { cast: false });
}
/** black armour trooper */
export function trooperKit(h, o = {}) {
  const J = h.J, a = '#26262c', a2 = '#3a3a42', red = '#c22a22';
  const metal = M(a2, { metal: 0.6, rough: 0.4 });
  [0, 1].forEach((i) => {
    const k = i ? 1 : -1;
    mesh(new THREE.SphereGeometry(0.11, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), metal, J.sh[i], [k * 0.02, 0.02, 0], [0, 0, -k * 0.35], [1, 0.9, 1.1]);
    mesh(G.box(0.13, 0.13, 0.05, 0.02), metal, J.kn[i], [0, 0.01, 0.06]);
    mesh(G.box(0.1, 0.16, 0.13, 0.03), metal, J.el[i], [0, -0.12, 0]);
  });
  mesh(G.box(0.36, 0.3, 0.12, 0.05), metal, J.spine, [0, 0.33, 0.09], [-0.05, 0, 0]);
  mesh(G.box(0.3, 0.035, 0.02, 0.01), red, J.spine, [0, 0.33, 0.155], null, null, { cast: false });
  mesh(G.box(0.3, 0.22, 0.12, 0.04), a, J.spine, [0, 0.3, -0.12]); // backpack
  // helmet
  mesh(G.sph(0.14, 22, 16), metal, J.head, [0, 0.025, -0.005], null, [0.98, 1.0, 1.05]);
  mesh(G.box(0.2, 0.045, 0.06, 0.02), M(red, { emissive: red, ei: 0.8 }), J.head, [0, 0.02, 0.112], null, null, { cast: false });
  mesh(G.box(0.17, 0.08, 0.06, 0.03), a, J.head, [0, -0.07, 0.1]);
  mesh(G.box(0.04, 0.12, 0.17, 0.015), a, J.head, [0, 0.15, -0.01]); // crest
  if (o.rifle !== false) {
    const rf = grp(J.hand[0], [0, -0.07, 0.05], [Math.PI / 2 - 0.2, 0, 0]);
    mesh(G.box(0.05, 0.6, 0.08, 0.015), '#18181c', rf, [0, 0.12, 0]);
    mesh(G.cyl(0.015, 0.015, 0.35, 8), '#0f0f12', rf, [0, 0.55, 0.01]);
    mesh(G.box(0.04, 0.12, 0.05, 0.01), '#18181c', rf, [0, -0.05, -0.06]);
    J.rifle = rf;
  }
}
export function commanderKit(h) {
  const J = h.J, red = '#a3201c';
  cloak(h, '#141418', 0.9, 0.7);
  mesh(G.box(0.38, 0.06, 0.24, 0.03), red, J.spine, [0, 0.52, 0]);
  [-1, 1].forEach((k, i) => {
    mesh(new THREE.SphereGeometry(0.12, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#2a2a30', { metal: 0.6, rough: 0.35 }), J.sh[i], [k * 0.02, 0.02, 0], [0, 0, -k * 0.35], [1, 0.9, 1.1]);
    mesh(G.cone(0.03, 0.12, 6), '#2a2a30', J.sh[i], [k * 0.05, 0.11, 0], [0, 0, -k * 0.4]);
  });
  for (let i = 0; i < 3; i++) mesh(G.cyl(0.018, 0.018, 0.008, 12), ['#d6b153', '#c0c0c8', red][i], J.spine, [0.09 + i * 0.04 - 0.04, 0.38, 0.145], [Math.PI / 2, 0, 0], null, { cast: false });
  mesh(G.tor(0.18, 0.03, 8, 30), '#0d0d10', J.pelvis, [0, 0.06, 0], [Math.PI / 2, 0, 0], [1, 0.68, 1]);
}

// ------------------------------------------------------------------ props
export function metalM(c = '#c8ccd2') { return M(c, { metal: 0.85, rough: 0.28 }); }

/** rusty brass water meter (hero of the hook). Returns group; g.dial(q) repaints the register. */
export function waterMeter(parent, pos, rot) {
  const g = grp(parent, pos, rot);
  const rustTex = ctex(512, 256, (c, w, h) => {
    c.fillStyle = '#a77d3b'; c.fillRect(0, 0, w, h);
    const R = rng(4);
    for (let i = 0; i < 260; i++) {
      const x = R() * w, y = R() * h, r = 3 + R() * 14;
      const gr = c.createRadialGradient(x, y, 0, x, y, r);
      const col = R() < 0.6 ? '128,60,22' : R() < 0.85 ? '92,44,18' : '86,104,80';
      gr.addColorStop(0, `rgba(${col},${0.35 + R() * 0.35})`); gr.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(${R() > 0.5 ? '255,220,160' : '40,20,10'},${R() * 0.25})`; c.fillRect(R() * w, R() * h, 2, 2); }
  });
  const brass = M('#ffffff', { map: rustTex, metal: 0.55, rough: 0.55, bump: rustTex, bumpScale: 1.5 });
  // main body: horizontal lathe along x
  const body = mesh(G.lathe([[0, -1.2], [0.36, -1.2], [0.42, -1.0], [0.55, -0.7], [0.62, -0.25], [0.62, 0.25], [0.55, 0.7], [0.42, 1.0], [0.36, 1.2], [0, 1.2]], 28), brass, g, [0, 0, 0], [0, 0, Math.PI / 2]);
  // threaded couplings + hex nuts both ends
  [-1, 1].forEach((k) => {
    mesh(G.cyl(0.3, 0.3, 0.35, 24), brass, g, [k * 1.37, 0, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 6; i++) mesh(G.tor(0.3, 0.025, 6, 24), brass, g, [k * (1.24 + i * 0.05), 0, 0], [0, Math.PI / 2, 0]);
    mesh(G.cyl(0.42, 0.42, 0.24, 6), brass, g, [k * 1.66, 0, 0], [0, 0, Math.PI / 2]);
    mesh(G.cyl(0.26, 0.26, 0.6, 20), M('#7d7a76', { metal: 0.6, rough: 0.5 }), g, [k * 2.05, 0, 0], [0, 0, Math.PI / 2]);
  });
  // register housing on top
  const reg = grp(g, [0, 0.55, 0]);
  mesh(G.lathe([[0, 0], [0.74, 0], [0.8, 0.06], [0.8, 0.32], [0.86, 0.34], [0.86, 0.4], [0.76, 0.42], [0, 0.42]], 32), brass, reg, [0, 0, 0]);
  mesh(G.tor(0.82, 0.035, 8, 40), brass, reg, [0, 0.4, 0], [Math.PI / 2, 0, 0]);
  const dial = panel(reg, 1.4, 1.4, 360, (c, w, h, q) => {
    const cx = w / 2, cy = h / 2, R0 = w * 0.48;
    c.fillStyle = '#efe9dc'; c.beginPath(); c.arc(cx, cy, R0, 0, 7); c.fill();
    // grime
    const gr = c.createRadialGradient(cx, cy, R0 * 0.4, cx, cy, R0); gr.addColorStop(0, 'rgba(120,80,40,0)'); gr.addColorStop(1, 'rgba(110,70,30,.55)');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R0, 0, 7); c.fill();
    txt(c, 'PDAM TIRTA ARRAKIS', cx, h * 0.17, w * 0.055, '#1f4f8a', 900);
    // odometer
    const digits = (q.n ?? '00000').split('');
    digits.forEach((d, i) => {
      const x = w * 0.22 + i * w * 0.115, red = i >= 3;
      c.fillStyle = red ? '#b3261e' : '#16181c'; rr(c, x, h * 0.28, w * 0.1, h * 0.14, w * 0.012); c.fill();
      txt(c, d, x + w * 0.05, h * 0.355, w * 0.09, '#fff', 800);
    });
    txt(c, 'm³', w * 0.85, h * 0.355, w * 0.05, '#222', 800);
    // 4 sub-dials
    [[0.3, 0.62], [0.5, 0.7], [0.7, 0.62], [0.5, 0.52]].forEach(([u, v], i) => {
      const x = w * u, y = h * v, r = w * 0.065;
      c.strokeStyle = '#333'; c.lineWidth = w * 0.004; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
      for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; c.beginPath(); c.moveTo(x + Math.sin(a) * r * 0.8, y - Math.cos(a) * r * 0.8); c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); c.stroke(); }
      const a = (q.spin ?? 0) * (i + 1) * 2.1 + i;
      c.strokeStyle = '#c0281f'; c.lineWidth = w * 0.01; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * r * 0.85, y - Math.cos(a) * r * 0.85); c.stroke();
    });
    // star wheel
    c.fillStyle = '#c0281f'; c.beginPath();
    for (let k = 0; k < 12; k++) { const a = k * 0.5236 + (q.spin ?? 0) * 3, r = k % 2 ? w * 0.02 : w * 0.045; c.lineTo(w * 0.5 + Math.sin(a) * r, h * 0.85 - Math.cos(a) * r); }
    c.fill();
    txt(c, 'Kelas B  •  DN 15', cx, h * 0.92, w * 0.035, '#333', 700);
  }, { lit: true, pos: [0, 0.405, 0], rot: [-Math.PI / 2, 0, 0], rough: 0.5 });
  mesh(G.sph(0.74, 32, 12), M('#dfeaf0', { opacity: 0.22, rough: 0.05, metal: 0.1 }), reg, [0, 0.4, 0], null, [1, 0.18, 1], { cast: false });
  // hinged lid (open)
  const hinge = grp(reg, [0, 0.42, -0.84]);
  hinge.rotation.x = -1.95;
  mesh(G.lathe([[0, 0.12], [0.8, 0.05], [0.86, 0], [0.86, -0.05]], 32), brass, hinge, [0, 0, 0.84]);
  mesh(G.cyl(0.06, 0.06, 0.36, 12), brass, hinge, [0, 0, 0], [0, 0, Math.PI / 2]);
  g.dial = dial; g.lid = hinge;
  return g;
}
/** realistic tap on a standpipe. Returns group with .handle and .tip (world) */
export function faucet(parent, pos, o = {}) {
  const g = grp(parent, pos); g.rotation.y = o.ry ?? 0; g.scale.setScalar(o.s ?? 1);
  const pipeM = o.rusty ? M('#8f8a80', { metal: 0.7, rough: 0.55 }) : metalM('#b9bec6');
  const chrome = metalM('#d6dadf');
  const hgt = o.h ?? 1.1;
  if (o.pipe !== false) {
    mesh(G.cyl(0.055, 0.055, hgt, 18), pipeM, g, [0, hgt / 2, 0]);
    mesh(G.cyl(0.15, 0.17, 0.05, 6), pipeM, g, [0, 0.025, 0]);
    mesh(G.cyl(0.075, 0.075, 0.08, 6), pipeM, g, [0, hgt * 0.45, 0]);
    mesh(G.cyl(0.07, 0.07, 0.06, 18), pipeM, g, [0, hgt - 0.03, 0]);
  }
  const top = grp(g, [0, hgt, 0]);
  mesh(G.cyl(0.065, 0.07, 0.07, 6), chrome, top, [0, 0.035, 0]);
  mesh(G.sph(0.085, 20, 14), chrome, top, [0, 0.11, 0.02], null, [1, 0.9, 1.15]);
  mesh(G.cyl(0.05, 0.05, 0.08, 16), chrome, top, [0, 0.2, 0.02]);
  mesh(G.tube([[0, 0.1, 0.07], [0, 0.12, 0.2], [0, 0.06, 0.31], [0, -0.06, 0.34]], 0.033, 24, 12), chrome, top);
  mesh(G.cyl(0.04, 0.036, 0.05, 16), chrome, top, [0, -0.08, 0.34]);
  mesh(G.cyl(0.03, 0.03, 0.005, 12), '#333', top, [0, -0.106, 0.34], null, null, { cast: false });
  const handle = grp(top, [0, 0.25, 0.02]);
  mesh(G.cyl(0.03, 0.03, 0.05, 12), chrome, handle, [0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mesh(G.cap(0.016, 0.1, 8), chrome, handle, [Math.sin(a) * 0.07, 0.01, Math.cos(a) * 0.07], [Math.PI / 2, a, 0]);
    mesh(G.sph(0.024, 10, 8), chrome, handle, [Math.sin(a) * 0.13, 0.01, Math.cos(a) * 0.13]);
  }
  mesh(G.cyl(0.025, 0.025, 0.012, 14), o.capColor ?? '#2f6fd8', handle, [0, 0.03, 0]);
  g.handle = handle; g.top = top;
  g.getTip = () => { top.updateWorldMatrix(true, false); return top.localToWorld(V(0, -0.11, 0.34)); };
  return g;
}
export function bucket(parent, pos, o = {}) {
  const r = o.r ?? 0.3, h = o.h ?? 0.42, col = o.color ?? '#2d7dd2';
  const g = grp(parent, pos);
  mesh(G.lathe([[0, 0.01], [r * 0.78, 0.0], [r * 0.8, 0.03], [r, h], [r * 1.05, h], [r * 1.05, h + 0.025], [r * 0.98, h + 0.03], [r * 0.79, 0.035], [0, 0.035]], 30), M(col, { side: THREE.DoubleSide, rough: 0.45 }), g);
  for (let i = 1; i < 4; i++) mesh(G.tor(r * (0.8 + 0.2 * (i * 0.25)) + 0.004, 0.006, 6, 30), M(col, { rough: 0.4 }), g, [0, h * i * 0.25, 0], [Math.PI / 2, 0, 0], null, { cast: false });
  mesh(G.tor(r * 1.02, 0.008, 6, 30, Math.PI), '#9aa1aa', g, [0, h + 0.02, 0], [0, 0, 0], null);
  // contents: water/sand fill, scale y for level
  const fillWater = mesh(G.cyl(1, 0.78, 1, 30), M('#5aa7e0', { rough: 0.15, opacity: 0.9, unique: true }), g, [0, 0.03, 0], null, [r * 0.97, 0.001, r * 0.97], { cast: false });
  g.setLevel = (lv, color) => { // lv 0..1
    const hh = Math.max(0.001, lv * (h - 0.05));
    const rTop = lerp(r * 0.8, r, hh / h);
    fillWater.visible = lv > 0.005;
    fillWater.scale.set(rTop * 0.97, hh, rTop * 0.97); fillWater.position.y = 0.035 + hh / 2;
    if (color) fillWater.material.color.set(color);
  };
  g.setLevel(0);
  return g;
}
export function wallClock(parent, pos, r = 0.28, o = {}) {
  const g = grp(parent, pos, o.rot);
  mesh(G.cyl(r, r, 0.06, 36), '#2c2c30', g, [0, 0, -0.03], [Math.PI / 2, 0, 0]);
  mesh(G.tor(r, 0.03, 10, 40), metalM('#b88a3e'), g, [0, 0, 0.01]);
  panel(g, r * 2, r * 2, 400, (c, w, h) => {
    c.fillStyle = '#f5f0e4'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.49, 0, 7); c.fill();
    for (let i = 0; i < 60; i++) { const a = (i / 60) * 6.283, l = i % 5 ? 0.04 : 0.09; c.strokeStyle = '#222'; c.lineWidth = i % 5 ? w * 0.006 : w * 0.016; c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * w * 0.45, h / 2 - Math.cos(a) * w * 0.45); c.lineTo(w / 2 + Math.sin(a) * w * (0.45 - l), h / 2 - Math.cos(a) * w * (0.45 - l)); c.stroke(); }
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * 6.283; txt(c, String(i), w / 2 + Math.sin(a) * w * 0.32, h / 2 - Math.cos(a) * w * 0.32, w * 0.1, '#1c1c1c', 800); }
    txt(c, 'PDAM', w / 2, h * 0.66, w * 0.06, '#1f5fb8', 900);
  }, { lit: true, pos: [0, 0, 0.004] });
  const hand = (len, wid, col, z) => { const p = grp(g, [0, 0, z]); mesh(G.box(wid, len, 0.008, 0.004), col, p, [0, len * 0.4, 0], null, null, { cast: false }); return p; };
  const hh = hand(r * 0.55, 0.035, '#151515', 0.012), mm = hand(r * 0.8, 0.024, '#151515', 0.02), ss = hand(r * 0.85, 0.008, '#c0281f', 0.028);
  mesh(G.cyl(0.02, 0.02, 0.03, 12), '#c0281f', g, [0, 0, 0.03], [Math.PI / 2, 0, 0]);
  mesh(G.cyl(r * 0.98, r * 0.98, 0.005, 36), M('#ffffff', { opacity: 0.15, rough: 0.05 }), g, [0, 0, 0.04], [Math.PI / 2, 0, 0], null, { cast: false });
  g.set = (hours, mins, secs = 0) => {
    hh.rotation.z = -((hours % 12) + mins / 60) / 12 * Math.PI * 2;
    mm.rotation.z = -(mins / 60) * Math.PI * 2;
    ss.rotation.z = -(secs / 60) * Math.PI * 2;
  };
  return g;
}
export function jerrycan(parent, pos, o = {}) {
  const g = grp(parent, pos, o.rot); g.scale.setScalar(o.s ?? 1);
  const col = o.color ?? '#6d6a3f';
  mesh(G.box(0.34, 0.46, 0.16, 0.035), col, g, [0, 0.23, 0]);
  [-1, 1].forEach((k) => { mesh(G.box(0.3, 0.02, 0.008, 0.004), col, g, [0, 0.23, k * 0.082], [0, 0, 0.9]); mesh(G.box(0.3, 0.02, 0.008, 0.004), col, g, [0, 0.23, k * 0.082], [0, 0, -0.9]); });
  [-0.09, 0, 0.09].forEach((x) => mesh(G.box(0.03, 0.08, 0.03, 0.01), col, g, [x, 0.5, 0]));
  mesh(G.box(0.24, 0.03, 0.04, 0.012), col, g, [0, 0.545, 0]);
  mesh(G.cyl(0.035, 0.035, 0.06, 12), '#2a2a2a', g, [0.13, 0.48, 0], [0, 0, -0.6]);
  return g;
}
export function clayJug(parent, pos, s = 1, col = '#a4593a') {
  const g = grp(parent, pos); g.scale.setScalar(s);
  mesh(G.lathe([[0, 0], [0.12, 0], [0.18, 0.08], [0.2, 0.2], [0.16, 0.34], [0.07, 0.42], [0.06, 0.5], [0.085, 0.53], [0.07, 0.54]], 22), M(col, { rough: 0.9 }), g);
  mesh(G.tor(0.06, 0.012, 6, 14, Math.PI), M(col, { rough: 0.9 }), g, [0.12, 0.42, 0], [0, 0, -1.1]);
  return g;
}
/** worn sign board on posts */
export function signBoard(parent, pos, w, h, painter, o = {}) {
  const g = grp(parent, pos); g.rotation.y = o.ry ?? 0;
  const wood = M(o.wood ?? '#7b5534', { rough: 0.9 });
  const ph = o.postH ?? 1.1;
  [-1, 1].forEach((k) => mesh(G.box(0.08, ph + h, 0.08, 0.02), wood, g, [k * (w / 2 - 0.12), (ph + h) / 2, -0.06]));
  mesh(G.box(w + 0.08, h + 0.08, 0.06, 0.02), wood, g, [0, ph + h / 2, -0.02]);
  const p = panel(g, w, h, o.ppu ?? 260, painter, { lit: true, pos: [0, ph + h / 2, 0.015], q: o.q });
  g.panel = p;
  return g;
}
/** dense sheet stack (documents) */
export function paperStack(parent, pos, n = 30, o = {}) {
  const g = grp(parent, pos), R = rng(o.seed ?? 9), sheets = [];
  for (let i = 0; i < n; i++) {
    const m = mesh(G.box(0.3, 0.012, 0.42, 0.003), i % 7 === 3 ? '#fff6c8' : i % 5 === 1 ? '#e8eef8' : '#fbfaf6', g, [(R() - 0.5) * 0.04, 0.006 + i * 0.013, (R() - 0.5) * 0.04], [0, (R() - 0.5) * 0.22, 0], null, { cast: i % 4 === 0 });
    sheets.push(m);
  }
  g.sheets = sheets;
  return g;
}
/** flexible ribbon along a 3D path function f(u)->Vector3 ; width w ; up = 'flat' (lies on ground) ; reveal via setReveal(0..1) */
export function ribbon(parent, f, w, segs, mat, o = {}) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs, p = f(u), p2 = f(Math.min(1, u + 1 / segs)), p0 = f(Math.max(0, u - 1 / segs));
    const t = p2.clone().sub(p0).normalize();
    let side = new THREE.Vector3().crossVectors(t, V(0, 1, 0));
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize().multiplyScalar(w / 2);
    pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
    uv.push(0, u * (o.vRepeat ?? 1), 1, u * (o.vRepeat ?? 1));
    if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = mesh(g, mat, parent, [0, 0, 0], null, null, { cast: o.cast ?? true });
  m.setReveal = (r) => { const n = Math.floor(clamp01(r) * segs); g.setDrawRange(0, n * 6); m.visible = n > 0; };
  return m;
}
/** small smartphone */
export function phone(parent, pos, rot, painter) {
  const g = grp(parent, pos, rot);
  mesh(G.box(0.075, 0.155, 0.01, 0.008), '#16171b', g);
  const scr = panel(g, 0.068, 0.145, 2000, painter || ((c, w, h) => { c.fillStyle = '#2a64d8'; c.fillRect(0, 0, w, h); }), { pos: [0, 0, 0.0055] });
  g.screen = scr;
  return g;
}

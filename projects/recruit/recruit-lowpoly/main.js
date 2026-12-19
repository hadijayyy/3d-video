// "Avengers Open Recruitment" — Low-poly office satire (9:16, 129.8 s, loops). Parody designs: the heroes are recognisable by
// silhouette, costume colours and props, with every official emblem swapped for a plain parody mark; names appear only as
// spoken/subtitled jokes. Sets spread along x (HRD office 0, test hall 40, interview room 80, presentation room 120, ops room 160,
// tower lobby 200, warkop 240); perspective camera per shot (hard cuts), depth of field, teal shadows / warm highlights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, wavyPlane, drapedCloth, plant, officeChair, mug, bottle, lampDesk, laptop, rbox, cyl, sph, tor, lathe, tube, shade, paintFn } from './kit.js';


const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, .03, 700);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .3, aoScale: 1.1, aoThickness: .5 });
post.bloom.strength = .5; post.bloom.threshold = .9; post.bloom.radius = .5;
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (k, s = 1) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const rnd = mulberry(4747);

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85, ...o });
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 });
const GLOW = (hex, k = 2.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false });
const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const merged = (parts, mat = VC, cast = true) => mesh(mergeGeometries(parts), mat, cast);
const GLASS = new THREE.MeshStandardMaterial({ color: '#bcd6e6', transparent: true, opacity: .16, roughness: .05, metalness: .2, depthWrite: false, side: THREE.DoubleSide });

// canvas textures (redrawn after the fonts load, and again whenever their state key changes)
const TEXS = [];
function ctex(w, h, fn, o = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  if (o.repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; }
  const T_ = { cv, c, tex, key: null, fn, set(k, f = fn) { if (T_.key === k) return; T_.key = k; c.clearRect(0, 0, w, h); f(c, w, h, k); tex.needsUpdate = true; } };
  TEXS.push(T_); return T_;
}
const texMat = (tx, o = {}) => new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .7, ...o });
const at3 = (o, p, name) => { o.position.copy(p); if (name) o.name = name; return o; };
const plane = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };
const FONT = (w, s, f = 'Josefin Sans') => `${w} ${s}px "${f}"`;
function ctext(c, s, x, y, font, col, align = 'center') { c.font = font; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }

// window-grid texture shared by every tower
const WINTX = ctex(256, 256, (c, w, h) => {
  c.fillStyle = '#2a3346'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const on = hash(i * 7 + j, 3) > .45; c.fillStyle = on ? '#ffd9a0' : '#3c4a66'; c.fillRect(i * 64 + 8, j * 64 + 10, 48, 40); }
}, { repeat: true });
const TOWER = new THREE.MeshStandardMaterial({ map: WINTX.tex, emissiveMap: WINTX.tex, emissive: '#ffffff', emissiveIntensity: .55, roughness: .6, flatShading: true });
function towerGeo(w, h, d, x, y, z) {   // box with UVs scaled so one window cell ≈ 3 m
  const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)) > .5 ? d : w; uv.setXY(i, uv.getX(i) * ax / 12, uv.getY(i) * (Math.abs(n.getY(i)) > .5 ? d : h) / 12); }
  return g.translate(x, y, z);
}
function city(cx, cz, n, seed, base = 0, spread = 60) {
  const gs = [];
  for (let i = 0; i < n; i++) { const w = 6 + 8 * hash(i, seed), d = 6 + 8 * hash(i, seed + 1), h = 18 + 50 * hash(i, seed + 2);
    gs.push(towerGeo(w, h, d, cx + (hash(i, seed + 3) - .5) * spread * 2, base + h / 2, cz - hash(i, seed + 4) * spread)); }
  const m = new THREE.Mesh(mergeGeometries(gs), TOWER); return m;
}

// —————————————————— people (detailed rig from kit.js) ——————————————————
const down = V(0, -1, 0);
const PEOPLE = [];
const VCM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .3, metalness: .6 });
const VCS = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, side: THREE.DoubleSide });
function person(o) { const P = makePerson(scene, o, VC); PEOPLE.push(P); return P; }
const addTo = (parent, parts, mat = VC, cast = true) => { const m = mesh(mergeGeometries(parts), mat, cast); parent.add(m); return m; };
const glasses = (P, hex = '#151515') => { const gl = M(hex); for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.024, .0035, 4, 14), gl, false); r.position.set(s * .044, .172, .13); P.neck.add(r); }
  const br = mesh(new THREE.BoxGeometry(.03, .004, .004), gl, false); br.position.set(0, .178, .132); P.neck.add(br);
  for (const s of [-1, 1]) { const a = mesh(new THREE.BoxGeometry(.004, .004, .12), gl, false); a.position.set(s * .068, .175, .075); P.neck.add(a); } };
const _d = V(), _e = V(), _q2 = new THREE.Quaternion();
function ik(up, lo, S, a, b, P, pole) {
  const D = P.clone().sub(S); let d = D.length(); const u = D.normalize(); d = clamp(d, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const pp = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))); if (pp.lengthSq() < 1e-8) pp.set(0, 0, 1); pp.normalize();
  const E = S.clone().add(u.clone().multiplyScalar(a * cosA)).add(pp.multiplyScalar(a * sinA));
  const Pd = S.clone().add(u.clone().multiplyScalar(d));
  up.quaternion.setFromUnitVectors(down, _d.copy(E).sub(S).normalize());
  _q2.copy(up.quaternion).invert(); _e.copy(Pd).sub(E).normalize().applyQuaternion(_q2);
  lo.quaternion.setFromUnitVectors(down, _e);
}
const HIP_Y = .92;
// o: pos, head, run {ph, amp}, drop, lean, roll, hands {L,R}, feet {L,R}, look {yaw,pitch,roll}, face {brow, open, smirk, wide, shut, half}
function pose(P, o) {
  P.g.visible = true; P.g.position.copy(o.pos); P.g.rotation.set(0, o.head ?? 0, 0);
  const run = o.run, ph = run ? run.ph : 0, amp = run ? run.amp : 0;
  const bob = run ? Math.abs(Math.sin(ph)) * .04 * amp : 0, drop = o.drop ?? 0;
  P.body.position.set(0, bob - drop, 0); P.body.rotation.set((o.lean ?? 0) + amp * .06, 0, o.roll ?? 0);
  for (const L of P.legs) {
    const key = L.s > 0 ? 'L' : 'R', S = V(L.s * .1, HIP_Y, 0);
    let F = V(L.s * .11, .09 + drop, .02);
    if (run && amp > 0) { const p = ph + (L.s > 0 ? 0 : Math.PI); F = V(L.s * .11, .09 + drop - bob + .2 * amp * Math.max(0, Math.cos(p)) ** 1.5, .3 * amp * Math.sin(p)); }
    if (o.feet && o.feet[key]) F = o.feet[key].clone();
    ik(L.hp, L.kn, S, .42, .43, F, V(0, 0, 1));
  }
  for (const A of P.arms) {
    const key = A.s > 0 ? 'L' : 'R', S = V(A.s * .25, 1.43, 0);
    let Hd = V(A.s * .27, .9, .03), pole = V(A.s * .3, 0, -1);
    if (run && amp > 0) { const p = ph + (A.s > 0 ? Math.PI : 0); Hd = V(A.s * .27, .92 + .04 * amp, .22 * amp * Math.sin(p) + .03); }
    if (o.hands && o.hands[key]) { const h = o.hands[key]; Hd = h.p || h; if (h.pole) pole = h.pole; }
    ik(A.sh, A.el, S, .3, .3, Hd, pole);
  }
  P.neck.rotation.set(o.look?.pitch ?? 0, o.look?.yaw ?? 0, o.look?.roll ?? 0);
  const f = o.face || {}, brow = f.brow ?? 0;
  for (const { b, s } of P.face.brows) { b.rotation.z = s * brow * .45; b.position.y = .212 + (brow < 0 ? -brow * .012 : -brow * .004) + (f.wide ?? 0) * .012; }
  const wide = f.wide ?? 0; for (const e of P.face.eyes) e.scale.set(1 + wide * .25, f.shut ? .15 : f.half ? .5 : 1 + wide * .35, 1);
  const open = f.open ?? 0, sm = f.smirk ?? 0;
  P.face.mouth.scale.set(1 - open * .35 + sm * .2, 1 + open * 3.5, 1); P.face.mouth.rotation.z = sm * .3; P.face.mouth.position.x = sm * .01;
}
const HT = {   // reusable hand targets (body space; +x = the person's left)
  head: { L: { p: V(.1, 1.86, .03), pole: V(1, .2, 0) }, R: { p: V(-.1, 1.86, .03), pole: V(-1, .2, 0) } },
  hips: { L: { p: V(.2, 1.0, -.02), pole: V(1, 0, -.3) }, R: { p: V(-.2, 1.0, -.02), pole: V(-1, 0, -.3) } },
  cross: { L: { p: V(-.12, 1.2, .2), pole: V(1, -.4, 0) }, R: { p: V(.12, 1.24, .22), pole: V(-1, -.4, 0) } },
  panic: { L: { p: V(.55, 1.75, .3), pole: V(1, -1, 0) }, R: { p: V(-.55, 1.75, .3), pole: V(-1, -1, 0) } },
  up: { L: { p: V(.3, 2.1, .2), pole: V(1, 0, -.5) }, R: { p: V(-.3, 2.1, .2), pole: V(-1, 0, -.5) } },
  table: { L: { p: V(.17, 1.2, .42), pole: V(1, -.3, -.4) }, R: { p: V(-.17, 1.2, .42), pole: V(-1, -.3, -.4) } },
  lap: { L: { p: V(.14, 1.02, .38), pole: V(1, 0, -.2) }, R: { p: V(-.14, 1.02, .38), pole: V(-1, 0, -.2) } },
  chin: { L: { p: V(.04, 1.6, .2), pole: V(1, -1, 0) }, R: { p: V(-.17, 1.2, .42), pole: V(-1, -.3, -.4) } },
};
const SEAT = { drop: .44, feet: { L: V(.12, .53, .44), R: V(-.12, .53, .44) } };
const sit = (P, pos, head, o = {}) => pose(P, { pos, head, ...SEAT, hands: HT.table, ...o });
const walkPh = (t, k = 0, f = 6) => t * f + k * 1.3;
const talk = (t, on, k = 0) => on ? .25 + .3 * Math.max(0, Math.sin(t * 17 + k)) * Math.max(0, Math.sin(t * 5.3 + k)) : 0;
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const toBody = (pos, head, w) => w.clone().sub(pos).applyAxisAngle(V(0, 1, 0), -head);

// the armour (generic red-gold suit with a visor helmet) — layered plates
const RED = '#b3202a', GOLD = '#d9a33a', DRED = '#8a1820';
const halfCap = (r, y, hex, sy = .8, sz = 1.05) => paint(new THREE.SphereGeometry(r, 12, 6, 0, TAU, 0, Math.PI * .55).scale(1, sy, sz).translate(0, y, 0), hex);

const STAFF = person({ skin: '#c98d62', shirt: '#7a5aa8', lower: '#2a2a3a', trousers: '#2a2a3a', sleeve: '#7a5aa8', cuff: '#5a3a88', brow: '#2a1d16', eye: '#2a1a10', shoes: '#1a1a1a', collar: '#efe8f8' });
{ const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74); addTo(STAFF.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), '#3f7090'), foldedCloak(.12, .27, .26, 0, TAU, 10, .01, '#3f7090').translate(0, .1, 0)], VCS);
  glasses(STAFF); addTo(STAFF.body, [box(.06, .03, .01, .1, 1.35, .13, '#f4f4f0'), cyl(.006, .006, .02, -.1, 1.3, .131, '#d9a33a', 6)]); }
const SUITC = ['#2b3346', '#3a3a3e', '#23324a', '#4a4036', '#2e2e36', '#34404a', '#1f2530', '#433a48'];
const TIES = ['#a8202a', '#2a4aa8', '#d9a33a', '#6a1a3a', '#a8202a', '#1f6a4a', '#a86a20', '#2a4aa8'];
const SKINS = ['#e8b48e', '#c98d62', '#8d5a3b', '#f2c9a5', '#6b4429', '#d9a077', '#c98d62', '#e8b48e'];
const HAIRS = [['side', '#1e1612'], ['bald', '#9a9a9a'], ['short', '#120d0b'], ['side', '#3a2a1a'], ['bald', '#b0b0b0'], ['short', '#1e1612'], ['side', '#8a8a8a'], ['short', '#2a1d16']];
const S = SUITC.map((c, i) => person({ skin: SKINS[i], hair: { style: HAIRS[i][0], color: HAIRS[i][1], seed: i + 10 }, beard: i === 3 ? { color: '#3a2a1a', kind: 'moustache' } : null, shirt: c, lower: c, trousers: c, sleeve: c, cuff: '#f4f4f0', suit: { tie: TIES[i] }, shoes: i % 2 ? '#141414' : '#3a2418' }));
for (const i of [1, 4]) glasses(S[i]);

// —————————————————— sets ——————————————————
const SETS = {};
const set = (name) => { const g = new THREE.Group(); scene.add(g); SETS[name] = g; return g; };
const cabinetDoors = (x, y, z, w, h, n, hex, knob = '#c9a24a') => { const P_ = []; for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n; P_.push(rbox(w / n - .03, h, .03, cx, y, z, hex, .25), box(w / n - .16, h - .14, .01, cx, y, z + .017, shade(hex, .85)), cyl(.012, .012, .12, cx + (i % 2 ? -1 : 1) * (w / n / 2 - .06), y, z + .03, knob, 6)); } return P_; };
const crate = (x, y, z, w, h, d, hex) => { const P_ = [box(w - .02, h - .02, d - .02, x, y, z, shade(hex, .8))]; const n = Math.max(2, Math.round(h / .12));
  for (let i = 0; i < n; i++) { const yy = y - h / 2 + (i + .5) * h / n; P_.push(box(w, h / n - .015, .02, x, yy, z + d / 2, hex), box(w, h / n - .015, .02, x, yy, z - d / 2, hex), box(.02, h / n - .015, d, x + w / 2, yy, z, hex), box(.02, h / n - .015, d, x - w / 2, yy, z, hex)); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P_.push(box(.05, h + .01, .05, x + sx * (w / 2 - .02), y, z + sz * (d / 2 - .02), shade(hex, .7)));
  P_.push(paint(new THREE.BoxGeometry(.03, Math.hypot(w, h) * .95, .012).rotateZ(Math.atan2(w, h)).translate(x, y, z + d / 2 + .012), shade(hex, .9)), box(w + .01, h / n * .6, d + .01, x, y + h / 2 - h / n * .3, z, shade(hex, 1.05)));
  return P_; };
const at = (geos, x, z, ry = 0) => geos.map(g => g.clone().rotateY(ry).translate(x, 0, z));

// —————————————————— Ep 2 additions ——————————————————
// thrusters: additive cones under the boots and out of the palms

// the caped hero: long blond hair, full beard, bare forearms with bracers, red cape with folds, a leather-wrapped hammer
const THOR = person({ skin: '#e8b48e', hair: { style: 'long', color: '#d9b25a', seed: 7 }, beard: { color: '#c9a24a', kind: 'full' }, eye: '#2a5a8a', shirt: '#2f3440', lower: '#2a2d36', trousers: '#2a2d36', sleeve: '#2f3440', forearm: '#e8b48e', cuff: '#6a4630', shoes: '#4a3424', sole: '#2a1a10', boot: true, belt: '#6a4630', buckle: '#c8ccd4',
  armLo: s => [lathe([[.047, -.08], [.05, -.13], [.047, -.2], [.043, -.215]], 10, '#8a8f98'), tor(.049, .006, 0, -.1, 0, '#6a4630', Math.PI / 2, 12), tor(.047, .006, 0, -.19, 0, '#6a4630', Math.PI / 2, 12)] });
{
  const cape = new THREE.Group(); cape.position.set(0, 1.47, -.16); cape.rotation.x = .1; THOR.body.add(cape); THOR.cape = cape;
  addTo(cape, [wavyPlane(.7, 1.3, 3.5, .035, '#b01e28', 16, 8)], VCS);
  addTo(THOR.body, [...[[-1, 1.36], [1, 1.36], [-1, 1.24], [1, 1.24]].map(([s, y]) => paint(new THREE.CylinderGeometry(.04, .04, .016, 14).rotateX(Math.PI / 2).translate(s * .085, y, .13), '#c8ccd4')),
    ...[-1, 1].map(s => paint(new THREE.CylinderGeometry(.045, .045, .02, 14).rotateX(Math.PI / 2 - .3).translate(s * .17, 1.45, .06), '#c8ccd4')), rbox(.3, .05, .2, 0, 1.47, 0, '#3a3f4a', .3)], VCM); }
const HAMMER = new THREE.Group(); THOR.arms[0].el.add(HAMMER);
{ const iron = '#8a8f98', P_ = [cyl(.018, .02, .36, 0, -.44, 0, '#5a3a24', 8)];
  for (let i = 0; i < 9; i++) P_.push(tor(.021, .004, 0, -.3 - i * .034, 0, '#3a2414', Math.PI / 2 + .15, 8));
  P_.push(sph(.024, 0, -.27, 0, iron, 1, .7, 1, 8, 6), paint(new THREE.TorusGeometry(.03, .005, 4, 12).rotateY(Math.PI / 2).translate(0, -.24, 0), '#3a2414'));
  P_.push(rbox(.25, .135, .135, 0, -.66, 0, iron, .12));
  for (const s of [-1, 1]) { P_.push(rbox(.02, .145, .145, s * .13, -.66, 0, '#a0a6ae', .2), rbox(.012, .14, .14, s * .085, -.66, 0, '#5a6068', .1)); }
  P_.push(box(.06, .02, .142, 0, -.66, 0, '#5a6068'));
  addTo(HAMMER, P_, VCM); }

const STEEL = '#8a9098', DGREEN = '#244a2a';
const DOOM = person({ skin: '#e2b08a', hair: { style: 'side', color: '#2a1d16', seed: 4 }, beard: { color: '#2a1d16', kind: 'goatee' }, eye: '#3a2a1a', shirt: '#2f4a2c', lower: '#2f4a2c', trousers: '#4a5058', sleeve: '#2f4a2c', forearm: STEEL, cuff: '#6a7078', gloves: '#7a8088', knuckles: '#9aa0a8', shoes: STEEL, sole: '#2a2e34', boot: true, shin: STEEL, belt: '#3a2a1a', buckle: '#c9a24a',
  armLo: s => [lathe([[.042, -.05], [.05, -.14], [.06, -.2], [.064, -.215], [.045, -.22]], 12, STEEL)], legLo: s => [paint(new THREE.SphereGeometry(.07, 10, 6, 0, TAU, 0, Math.PI * .55).rotateX(Math.PI / 2).scale(1, 1, .8).translate(0, 0, .045), STEEL)] });
addTo(DOOM.body, [foldedCloak(.19, .3, .5, 0, TAU, 12, .012, '#2f4a2c').translate(0, 1.0, 0)], VCS);
const HOOD = new THREE.Group(); DOOM.neck.add(HOOD);
{ const hg = new THREE.SphereGeometry(.172, 24, 12, Math.PI / 2 + .85, TAU - 1.7, 0, Math.PI * .66); const p = hg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + .05 * Math.sin(a * 9) * (1 - y / .172) * .5; p.setXYZ(i, x * k, y, z * k); }
  addTo(HOOD, [paint(hg.scale(1, 1.08, 1.08).translate(0, .16, -.012), DGREEN)], VCS); }
const MASK = new THREE.Group(); DOOM.neck.add(MASK);
{ const P_ = [paint(new THREE.SphereGeometry(.142, 18, 12, Math.PI / 2 - 1.05, 2.1, .38, 1.95).scale(.96, 1.1, 1.02).translate(0, .16, 0), STEEL)];
  P_.push(rbox(.2, .03, .03, 0, .205, .128, '#a0a6ae', .3), rbox(.022, .075, .03, 0, .15, .142, '#a0a6ae', .3), rbox(.13, .035, .03, 0, .05, .118, '#7a8088', .3));
  for (const s of [-1, 1]) { P_.push(paint(new THREE.BoxGeometry(.075, .05, .02).rotateY(s * .45).translate(s * .07, .12, .118), '#7a8088')); for (const [y, z] of [[.24, .095], [.13, .118], [.075, .108]]) P_.push(sph(.007, s * .095, y, z, '#c8ccd4', 1, 1, 1, 5, 4)); }
  addTo(MASK, P_, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .5, metalness: .45 }));
  const dk = M('#0b0d10');
  for (const s of [-1, 1]) { const e = mesh(new THREE.BoxGeometry(.052, .013, .03), dk, false); e.position.set(s * .046, .181, .14); e.rotation.z = s * .14; MASK.add(e); }
  for (let i = -2; i <= 2; i++) { const m = mesh(new THREE.BoxGeometry(.008, .042, .02), dk, false); m.position.set(i * .016, .088, .136); MASK.add(m); } }
MASK.scale.set(1, 1, 1.16); DOOM.hair.visible = false;
const CLOAK = new THREE.Group(); CLOAK.position.set(0, 1.47, -.02); DOOM.body.add(CLOAK);
addTo(CLOAK, [foldedCloak(.27, .6, 1.38, Math.PI - 2.0, 4.0, 16, .028, DGREEN)], VCS);
addTo(DOOM.body, [paint(new THREE.CylinderGeometry(.2, .33, .16, 16, 1, true).translate(0, 1.42, 0), DGREEN), paint(new THREE.CylinderGeometry(.032, .032, .012, 12).rotateX(Math.PI / 2 - .4).translate(.13, 1.42, .16), '#c9a24a'),
  paint(new THREE.CylinderGeometry(.032, .032, .012, 12).rotateX(Math.PI / 2 - .4).translate(-.13, 1.42, .16), '#c9a24a'), tube([V(-.13, 1.42, .17), V(0, 1.39, .2), V(.13, 1.42, .17)], .005, '#c9a24a', 10, 4),
  rbox(.075, .05, .008, -.12, 1.3, .165, '#f4f2ec', .2), box(.05, .012, .009, -.12, 1.3, .17, '#d9a33a')], VCS);   // a member badge on the chest

// coworkers in casual clothes (hoodies, cardigans), one with big headphones
const CW = [
  person({ skin: '#d9a077', hair: { style: 'short', color: '#1a120e', seed: 31 }, shirt: '#5a7a6a', lower: '#2a3040', trousers: '#2a3040', sleeve: '#5a7a6a', cuff: '#4a6a5a', shoes: '#e8e8e4', collar: '#5a7a6a' }),
  person({ skin: '#8d5a3b', hair: { style: 'short', color: '#0e0a08', seed: 32 }, shirt: '#c8a24a', lower: '#3a3a40', trousers: '#3a3a40', sleeve: '#c8a24a', cuff: '#a88230', shoes: '#1a1a1a', collar: '#c8a24a' }),
  person({ skin: '#f2c9a5', hair: { style: 'side', color: '#3a2a1a', seed: 33 }, shirt: '#8a4a5a', lower: '#30343c', trousers: '#30343c', sleeve: '#8a4a5a', cuff: '#6a3a48', shoes: '#4a3424', collar: '#8a4a5a' }),
];
glasses(CW[2]);
const PHONES = new THREE.Group(); CW[1].neck.add(PHONES);
addTo(PHONES, [tor(.165, .016, 0, .22, -.01, '#1d1f24', 0, 18).rotateZ(0), ...[-1, 1].map(s => paint(new THREE.CylinderGeometry(.055, .055, .04, 14).rotateZ(Math.PI / 2).translate(s * .155, .16, 0), '#2a2d34'))], VCM);
// the ibu-ibu arisan: hijabs in different colours

// —————————————————— the cast (parody designs: silhouette, colours and props; no official emblems) ——————————————————
const HEADR = [.118, .142, .13], HEADC = .16;
// a mask shaped like the head (same deformation as kit.headGeo), coloured per vertex by fn(unit dir) → hex
function maskGeo(fn, k = 1.05, ws = 22, hs = 16) {
  const g = new THREE.SphereGeometry(1, ws, hs); const p = g.attributes.position, d = [];
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); d.push(V(x, y, z));
    if (y < 0) { const q = Math.pow(-y, 1.4); x *= 1 - .3 * q; z *= 1 - .12 * q; if (z > 0) z += .06 * q * (1 - Math.abs(x)); }
    if (z > .55) z *= .97; p.setXYZ(i, x * HEADR[0] * k, HEADC + y * HEADR[1] * k, z * HEADR[2] * k); }
  const gg = g.toNonIndexed(), pp = gg.attributes.position, col = new Float32Array(pp.count * 3), c = new THREE.Color();
  const ix = g.index.array; for (let i = 0; i < ix.length; i++) { c.set(fn(d[ix[i]])); c.toArray(col, i * 3); }
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); gg.deleteAttribute('uv'); gg.computeVertexNormals(); return gg;
}
const headPt = (d, k = 1.05) => { let x = d.x, y = d.y, z = d.z; if (y < 0) { const q = Math.pow(-y, 1.4); x *= 1 - .3 * q; z *= 1 - .12 * q; if (z > 0) z += .06 * q * (1 - Math.abs(x)); } if (z > .55) z *= .97; return V(x * HEADR[0] * k, HEADC + y * HEADR[1] * k, z * HEADR[2] * k); };
const onHeadK = (d, k = 1.05) => V(d.x * HEADR[0] * k, HEADC + d.y * HEADR[1] * k, d.z * HEADR[2] * k);
// torso overlay shaped like the rig's torso lathe, coloured by fn(x, y, z, angle)
const TORSO_PTS = [[.0, .84], [.15, .85], [.186, .9], [.19, .97], [.176, 1.04], [.166, 1.1], [.178, 1.18], [.2, 1.27], [.213, 1.35], [.206, 1.41], [.172, 1.46], [.1, 1.493], [.05, 1.503], [0, 1.505]];
const torsoR = y => { for (let i = 1; i < TORSO_PTS.length; i++) { const [r1, y1] = TORSO_PTS[i], [r0, y0] = TORSO_PTS[i - 1]; if (y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };
const torsoShell = (fn, k = 1.015, y0 = .86, y1 = 1.5) => { const pts = TORSO_PTS.filter(([r, y]) => y >= y0 - .02 && y <= y1 + .02).map(([r, y]) => new THREE.Vector2(r * k, y));
  return paintFn(new THREE.LatheGeometry(pts, 24).scale(1, 1, .64), (x, y, z) => fn(x, y, z, Math.atan2(x, z))); };
const torsoRing = (y, hex, t = .0045, k = 1.03) => paint(new THREE.TorusGeometry(torsoR(y) * k, t, 4, 28).rotateX(Math.PI / 2).scale(1, 1, .64).translate(0, y, 0), hex);
// a line hugging the torso front/back at angle a (radians around y), from y0 to y1
const torsoLine = (a, y0, y1, hex, t = .004, k = 1.03) => { const pts = []; for (let i = 0; i <= 8; i++) { const y = y0 + (y1 - y0) * i / 8, r = torsoR(y) * k; pts.push(V(Math.sin(a) * r, y, Math.cos(a) * r * .64)); } return tube(pts, t, hex, 12, 4); };
const limbRings = (r, y0, y1, n, hex, t = .004) => Array.from({ length: n }, (_, i) => paint(new THREE.TorusGeometry(r, t, 4, 14).rotateX(Math.PI / 2).translate(0, y0 + (y1 - y0) * i / Math.max(1, n - 1), 0), hex));

// —— Captain America: blue scale-mail top, red/white striped belly, chest roundel, harness straps, brown gauntlets/boots, round shield
const CAPB = '#284a8e', CAPR = '#b5202a', CAPW = '#eeece6', LEATH = '#6a3e22';
const CAP = person({ skin: '#efc6a0', hair: { style: 'side', color: '#c9a050', seed: 41 }, brow: '#a07840', eye: '#3a6aa8', shirt: CAPB, lower: '#1f3260', trousers: '#1f3260', sleeve: CAPB, forearm: CAPB,
  gloves: LEATH, cuff: LEATH, shoes: LEATH, sole: '#2a1a10', boot: true, shin: LEATH, belt: '#4a2e1a', buckle: '#c8ccd4',
  armLo: s => [cyl(.05, .046, .13, 0, -.17, 0, LEATH, 10), tor(.05, .006, 0, -.11, 0, '#3a2414', Math.PI / 2, 12)],
  armUp: s => [halfCap(.068, .01, CAPB, .8), box(.02, .2, .03, s * .05, -.12, 0, '#1f3a72')] });
addTo(CAP.body, [torsoShell((x, y, z, a) => y < 1.17 && y > .96 ? (Math.floor((a + 7) * 4.2) % 2 ? CAPR : CAPW) : CAPB, 1.012, .95, 1.19),
  torsoShell((x, y, z, a) => (Math.floor(y * 60) + Math.floor((a + 7) * 9)) % 2 ? CAPB : '#2f539a', 1.008, 1.2, 1.46),   // scale-mail sheen
  paint(new THREE.CylinderGeometry(.055, .055, .012, 24).rotateX(Math.PI / 2).translate(0, 1.33, .137), CAPW), paint(new THREE.CylinderGeometry(.036, .036, .014, 24).rotateX(Math.PI / 2).translate(0, 1.33, .139), CAPB),
  paint(new THREE.CylinderGeometry(.016, .016, .016, 12).rotateX(Math.PI / 2).translate(0, 1.33, .141), CAPW),
  ...[-1, 1].map(s => tube([V(s * .12, 1.49, -.04), V(s * .125, 1.44, .1), V(s * .115, 1.3, .14), V(s * .11, 1.12, .125), V(s * .1, 1.0, .125)], .011, LEATH, 14, 4)),
  ...[-1, 1].map(s => rbox(.04, .03, .02, s * .113, 1.21, .142, '#c8ccd4', .3)), rbox(.08, .05, .04, .12, .97, .1, LEATH, .3), rbox(.07, .05, .04, -.14, .97, .07, LEATH, .3),
  paint(new THREE.CylinderGeometry(.075, .09, .045, 14, 1, true).translate(0, 1.485, 0), '#1f3a72')]);
const SHIELD = new THREE.Group(); scene.add(SHIELD);
{ const R = .3, col = r => r < .105 ? CAPB : r < .165 ? CAPR : r < .225 ? CAPW : r < .29 ? CAPR : '#c8ccd4';
  const pts = []; for (let i = 0; i <= 30; i++) { const r = R * i / 30; pts.push([r, .045 * (1 - (r / R) ** 2)]); } pts.push([R + .006, -.004], [R - .02, -.01], [0, -.012]);
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 40);
  addTo(SHIELD, [paintFn(g, (x, y, z) => col(Math.hypot(x, z))).rotateX(Math.PI / 2),
    paint(new THREE.CylinderGeometry(.035, .035, .006, 18).rotateX(Math.PI / 2).translate(0, 0, .047), CAPW),   // parody roundel instead of the star
    rbox(.05, .16, .015, -.07, 0, -.02, LEATH, .3), rbox(.05, .16, .015, .07, 0, -.02, LEATH, .3)], new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .55 })); }

// —— Spider-Man: full mask with big white lenses and a web, red/blue suit with web lines
const SPR = '#c11f2a', SPB = '#1d3a8c', WEBC = '#3a0c10';
const SPI = person({ noHead: true, shirt: SPR, lower: SPB, trousers: SPB, sleeve: SPR, forearm: SPR, gloves: SPR, cuff: SPR, shoes: SPR, sole: '#8a141c', boot: true, shin: SPR, mat: VC,
  armUp: s => [box(.03, .26, .06, s * .045, -.15, 0, SPB), ...limbRings(.058, -.04, -.27, 4, WEBC)], armLo: s => limbRings(.048, -.03, -.22, 4, WEBC),
  legUp: s => [box(.05, .4, .06, s * .07, -.2, 0, SPR)], legLo: s => limbRings(.066, -.02, -.3, 4, WEBC) });
{ const P_ = [maskGeo(d => SPR, 1.04)];
  const C = V(0, .12, 1).normalize(), U = V(1, 0, 0), Wv = V().crossVectors(C, U).normalize();
  const wd = (th, ph) => C.clone().multiplyScalar(Math.cos(th)).add(U.clone().multiplyScalar(Math.cos(ph) * Math.sin(th))).add(Wv.clone().multiplyScalar(Math.sin(ph) * Math.sin(th)));
  for (let i = 0; i < 12; i++) { const ph = i * TAU / 12 + .13; P_.push(tube(Array.from({ length: 12 }, (_, j) => headPt(wd(.12 + j * .22, ph), 1.052)), .0024, WEBC, 24, 3)); }
  for (const th of [.42, .78, 1.14, 1.5, 1.88, 2.26, 2.62]) { const pts = []; for (let j = 0; j <= 72; j++) { const ph = j * TAU / 72 + .13, sag = .07 * Math.abs(Math.sin(ph * 6)); pts.push(headPt(wd(th - sag * (th / 2.6), ph), 1.052)); } P_.push(tube(pts, .0022, WEBC, 120, 3)); }
  for (const s of [-1, 1]) {
    P_.push(paint(new THREE.SphereGeometry(1, 14, 8).scale(.058, .042, .016).rotateZ(s * .5).translate(s * .05, .19, .126), '#101012'));
    P_.push(paint(new THREE.SphereGeometry(1, 14, 8).scale(.047, .032, .014).rotateZ(s * .5).translate(s * .05, .19, .133), '#f4f6f8'));
  }
  P_.push(cyl(.052, .058, .1, 0, .015, 0, SPR, 10));
  addTo(SPI.neck, P_); SPI.mask = P_; }
addTo(SPI.body, [torsoShell((x, y, z, a) => Math.abs(Math.sin(a)) > .62 && y < 1.36 ? SPB : SPR, 1.01, .95, 1.5),
  ...[.98, 1.08, 1.18, 1.28, 1.38].map(y => torsoRing(y, WEBC, .0035)), ...Array.from({ length: 10 }, (_, i) => torsoLine(i * TAU / 10, .97, 1.46, WEBC, .0035)),
  paint(new THREE.SphereGeometry(1, 8, 6).scale(.025, .035, .01).translate(0, 1.33, .138), '#101012'), ...[-1, 1].map(s => paint(new THREE.BoxGeometry(.045, .006, .006).rotateZ(s * .6).translate(s * .03, 1.34, .137), '#101012'))]);   // a little parody bug, not the emblem

// —— Deadpool: red mask with black eye patches, red/black suit, belt pouches, two katanas on the back
const DPR = '#9c1a22', DPK = '#18181c';
const DP = person({ noHead: true, shirt: DPR, lower: DPK, trousers: DPR, sleeve: DPR, forearm: DPK, gloves: DPK, cuff: DPK, shoes: DPK, sole: '#0c0c0e', boot: true, shin: DPK, belt: '#2a2a30', buckle: '#c8ccd4',
  armUp: s => [box(.03, .26, .065, s * .045, -.15, 0, DPK)], legUp: s => [box(.04, .4, .07, s * .075, -.2, 0, DPK), rbox(.09, .12, .05, s * .03, -.15, .07, '#2a2a30', .3)] });
{ const P_ = [maskGeo(d => (d.z > .3 && d.y > -.12 && d.y < .52 && Math.abs(d.x) > .12 && Math.abs(d.x) < .78 && ((Math.abs(d.x) - .45) ** 2 / .12 + (d.y - .2) ** 2 / .1) < 1) ? DPK : DPR, 1.04)];
  for (const s of [-1, 1]) P_.push(paint(new THREE.SphereGeometry(1, 14, 8).scale(.06, .05, .02).rotateZ(s * -.25).translate(s * .052, .19, .118), DPK));
  for (const s of [-1, 1]) P_.push(paint(new THREE.SphereGeometry(1, 12, 8).scale(.026, .017, .01).rotateZ(s * .35).translate(s * .05, .19, .136), '#f4f6f8'));
  P_.push(cyl(.052, .058, .1, 0, .015, 0, DPK, 10), box(.004, .1, .004, 0, .2, .13, '#6a1016'));
  addTo(DP.neck, P_); }
addTo(DP.body, [torsoShell((x, y, z, a) => Math.abs(Math.sin(a)) > .6 ? DPK : DPR, 1.01, .95, 1.5),
  ...[-1, 1].flatMap(s => [rbox(.06, .07, .04, s * .12, .99, .1, '#2a2a30', .3), rbox(.06, .07, .04, s * .17, .99, .0, '#2a2a30', .3)]), paint(new THREE.CylinderGeometry(.035, .035, .012, 16).rotateX(Math.PI / 2).translate(0, .99, .13), '#c8ccd4'),
  ...[-1, 1].flatMap(s => { const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s * .5); const base = V(s * .05, 1.2, -.16);
    return [cyl(.018, .018, .7, 0, 0, 0, '#1a1a1e', 8).applyQuaternion(q).translate(base.x, base.y, base.z), cyl(.014, .014, .2, 0, .45, 0, '#2a2a30', 6).applyQuaternion(q).translate(base.x, base.y, base.z),
      ...[0, 1, 2, 3, 4].map(i => tor(.016, .004, 0, .37 + i * .035, 0, '#6a1016', Math.PI / 2, 8).applyQuaternion(q).translate(base.x, base.y, base.z)), box(.07, .012, .03, 0, .34, 0, '#c8ccd4').applyQuaternion(q).translate(base.x, base.y, base.z)]; }),
  tube([V(-.18, 1.42, -.1), V(0, 1.2, -.16), V(.18, .98, -.1)], .012, '#2a2a30', 10, 4)]);

// —— Hulk: big, green, torn purple shorts, heavy muscles; scaled up as a whole
const HG = '#5c8f3a', HGD = '#4a7a2c';
const HULK = person({ skin: HG, hair: { style: 'short', color: '#16160f', seed: 44 }, brow: '#16160f', eye: '#3a2a10', shirt: HG, lower: '#5a3a7a', trousers: '#5a3a7a', sleeve: HG, forearm: HG, gloves: HG, cuff: HG, shoes: HG, sole: HGD, shin: HG,
  armUp: s => [sph(.075, s * .01, -.1, .03, HG, 1, 1.1, 1, 10, 7), sph(.07, 0, -.02, 0, HG, 1.1, .9, 1.1, 10, 7)], armLo: s => [sph(.058, 0, -.07, .01, HG, 1, 1.2, 1, 9, 6)],
  legLo: s => [...Array.from({ length: 7 }, (_, i) => paint(new THREE.ConeGeometry(.03, .06 + .03 * hash(i, s + 3), 4).rotateX(Math.PI).translate(Math.sin(i * TAU / 7) * .075, .02, Math.cos(i * TAU / 7) * .07), '#5a3a7a')), sph(.07, 0, -.13, -.03, HG, 1, 1.3, 1, 8, 6)] });
addTo(HULK.body, [...[-1, 1].map(s => sph(.1, s * .09, 1.33, .06, HG, 1, .75, .55, 12, 8)), ...[0, 1, 2].flatMap(r => [-1, 1].map(s => rbox(.068, .052, .03, s * .04, 1.17 - r * .062, .1, HGD, .5))),
  ...[-1, 1].map(s => sph(.1, s * .14, 1.47, -.02, HG, 1, .7, 1, 10, 7)), sph(.12, 0, 1.38, -.08, HG, 1.4, 1, .7, 10, 7),
  ...Array.from({ length: 9 }, (_, i) => paint(new THREE.ConeGeometry(.035, .07, 4).rotateX(Math.PI).translate(Math.sin(i * TAU / 9) * .19, .86, Math.cos(i * TAU / 9) * .13), '#5a3a7a'))]);
HULK.body.scale.set(1.18, 1, 1.15);
const HULK_S = 1.42;

// —— Doctor Strange: blue tunic with crossed panels and sash, red high-collar cloak, gold amulet with a green glow, greying temples
const STR = person({ skin: '#e8c09a', hair: { style: 'side', color: '#2a2018', seed: 45 }, beard: { color: '#2a2018', kind: 'goatee' }, eye: '#4a6a8a', brow: '#2a2018',
  shirt: '#22345e', lower: '#22345e', trousers: '#1c2030', sleeve: '#22345e', forearm: '#3a2a20', gloves: '#5a3a24', cuff: '#3a2a20', shoes: '#2a1e18', boot: true, belt: '#6a4a2a', buckle: '#c9a24a',
  armLo: s => [...limbRings(.05, -.05, -.2, 4, '#5a3a24', .006)] });
const STRAMU = new THREE.Mesh(new THREE.SphereGeometry(.018, 10, 8), GLOW('#5aff8a', 2.2));
{ addTo(STR.body, [...[-1, 1].map(s => paint(new THREE.BoxGeometry(.09, .42, .012).rotateZ(s * .32).translate(s * .045, 1.2, .132), '#1a2a4e')), torsoRing(1.0, '#6a4a2a', .02, 1.02), torsoRing(1.04, '#8a6438', .012, 1.03),
    paint(new THREE.CylinderGeometry(.045, .045, .014, 18).rotateX(Math.PI / 2).translate(0, 1.42, .135), '#c9a24a'), tor(.045, .006, 0, 1.42, .142, '#e8c870', 0, 18),
    ]);
  STRAMU.position.set(0, 1.42, .147); STR.body.add(STRAMU);
  for (const s of [-1, 1]) { const m = mesh(new THREE.BoxGeometry(.02, .05, .06), M('#a8a8a8'), false); m.position.set(s * .115, .2, .02); STR.neck.add(m); }   // grey temples
  const cloak = new THREE.Group(); cloak.position.set(0, 1.47, -.02); STR.body.add(cloak); STR.cloak = cloak;
  addTo(cloak, [foldedCloak(.25, .55, 1.32, Math.PI - 1.9, 3.8, 18, .03, '#a3161e'), ...[-1, 1].map(s => paint(new THREE.CylinderGeometry(.16, .22, .26, 12, 1, true, s > 0 ? Math.PI - 1.4 : Math.PI + .1, 1.3).translate(0, .14, -.02), '#b3202a')),
    paint(new THREE.CylinderGeometry(.24, .26, .03, 18, 1, true, Math.PI - 1.6, 3.2).translate(0, -.02, 0), '#c9a24a')], VCS); }

// —— Black Panther: black suit with silver line work, cat-eared mask, fang necklace, claws
const BPK = '#16161c', BPS = '#9aa0b0';
const BP = person({ noHead: true, shirt: BPK, lower: BPK, trousers: BPK, sleeve: BPK, forearm: BPK, gloves: BPK, cuff: '#2a2a34', shoes: BPK, sole: '#0a0a0c', boot: true, shin: BPK, mat: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .35 }),
  armUp: s => limbRings(.058, -.06, -.26, 3, '#5a6070', .003), armLo: s => [...limbRings(.047, -.04, -.2, 3, '#5a6070', .003), ...[0, 1, 2, 3].map(i => paint(new THREE.ConeGeometry(.006, .03, 4).rotateX(Math.PI).translate(0, -.36, -.027 + i * .018), '#e8e8f0'))],
  legUp: s => [box(.006, .38, .006, s * .03, -.2, .085, BPS)], legLo: s => [box(.006, .34, .006, 0, -.18, .066, BPS)] });
{ const P_ = [maskGeo(d => (d.z > .55 && d.y > .1 && d.y < .45 && Math.abs(d.x) < .62) ? '#22222a' : BPK, 1.04)];
  for (const s of [-1, 1]) { P_.push(paint(new THREE.ConeGeometry(.03, .06, 4).translate(s * .08, .29, -.01).rotateZ(-s * .2), BPK));
    P_.push(paint(new THREE.SphereGeometry(1, 12, 6).scale(.034, .013, .01).rotateZ(s * .3).translate(s * .048, .19, .132), '#e8eef8'));
    P_.push(tube([V(s * .02, .26, .125), V(s * .07, .235, .115), V(s * .1, .19, .09)], .003, BPS, 8, 3)); }
  P_.push(tube([V(0, .27, .12), V(0, .2, .14), V(0, .12, .135)], .003, BPS, 8, 3), cyl(.052, .058, .1, 0, .015, 0, BPK, 10));
  addTo(BP.neck, P_, BP.o.mat); }
addTo(BP.body, [torsoLine(0, .95, 1.44, BPS, .003), ...[-.5, .5].map(a => torsoLine(a, .95, 1.4, '#5a6070', .003)), torsoRing(1.2, '#5a6070', .003), torsoRing(1.05, '#5a6070', .003),
  paint(new THREE.TorusGeometry(.105, .008, 5, 24).rotateX(Math.PI / 2 - .25).scale(1, 1, .8).translate(0, 1.47, .02), BPS),
  ...Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * .2; return paint(new THREE.ConeGeometry(.009, .035, 4).rotateX(Math.PI).translate(Math.sin(a) * .105, 1.44 - Math.cos(a) * .01, Math.cos(a) * .085 + .02), '#e8e8f0'); })], BP.o.mat);

// —— the director's nephew: oversized white shirt, loose red tie, ID lanyard, shiny hair
const NEPH = person({ skin: '#f2c9a5', hair: { style: 'side', color: '#151010', seed: 47 }, eye: '#2a1a10', shirt: '#f6f6f2', lower: '#f6f6f2', trousers: '#22222a', sleeve: '#f6f6f2', cuff: '#f6f6f2', shoes: '#141414', collar: '#f6f6f2', waist: .86,
  armUp: s => [cyl(.07, .066, .3, 0, -.15, 0, '#eeeee8', 10)], armLo: s => [cyl(.058, .062, .27, 0, -.14, 0, '#f2f2ee', 10)] });
addTo(NEPH.body, [torsoShell(() => '#f2f2ee', 1.12, .86, 1.46), rbox(.05, .06, .01, -.09, 1.33, .155, '#e8e8e2', .2),
  paint(new THREE.ConeGeometry(.03, .26, 4).rotateY(Math.PI / 4).scale(1, 1, .25).rotateX(Math.PI).rotateZ(.12).translate(.01, 1.3, .158), '#c8202a'), rbox(.04, .035, .02, 0, 1.45, .14, '#c8202a', .3),
  tube([V(-.07, 1.48, .1), V(-.04, 1.35, .158), V(0, 1.2, .162), V(.04, 1.35, .158), V(.07, 1.48, .1)], .005, '#2a5ab0', 14, 4), rbox(.07, .09, .006, 0, 1.15, .166, '#f4f4f0', .2), box(.05, .025, .007, 0, 1.17, .17, '#2a5ab0')]);
glasses(NEPH, '#1a1a1a');

// —— HRD officer: hijab, navy blazer with lapels, lanyard, the professional smile
const HRD = person({ skin: '#d9a077', eye: '#2a1a10', brow: '#2a1d16', shirt: '#26355a', lower: '#26355a', trousers: '#3a3440', sleeve: '#26355a', cuff: '#f4f0ea', shoes: '#1a1a1a', collar: '#f4f0ea' });
{ const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74); addTo(HRD.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), '#d88a9a'), foldedCloak(.1, .225, .22, 0, TAU, 9, .01, '#d88a9a').scale(1, 1, .9).translate(0, .04, .0)], VCS);
  addTo(HRD.body, [...[-1, 1].map(s => paint(new THREE.BoxGeometry(.055, .2, .012).rotateZ(s * .3).translate(s * .05, 1.21, .128), '#1e2a48')), box(.07, .1, .01, 0, 1.27, .124, '#f4f0ea'),
    tube([V(-.06, 1.48, .1), V(-.035, 1.34, .14), V(0, 1.22, .145), V(.035, 1.34, .14), V(.06, 1.48, .1)], .004, '#c8202a', 14, 4), rbox(.06, .08, .006, 0, 1.17, .15, '#f4f4f0', .2), box(.04, .02, .007, 0, 1.19, .154, '#c8202a'),
    ...[1.12, 1.02].map(y => sph(.008, .03, y, .123, '#c9a24a', 1, 1, .6, 6, 4))]); }

// —————————————————— shared set pieces ——————————————————
const holdAt = (obj, P, side, off = V(), rot = null) => { obj.visible = true; P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; obj.position.copy(A.el.localToWorld(V(0, -.3, 0).add(off))); const q = new THREE.Quaternion(); A.el.getWorldQuaternion(q); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); };
const wood = (w, d, x, y, z, n = 18, pal = ['#a8774a', '#9a6a40', '#b0824f', '#94663e']) => { const P_ = []; for (let i = 0; i < n; i++) P_.push(box(w / n - .005, .04, d, x - w / 2 + (i + .5) * w / n, y, z, pal[i % 4])); return P_; };
const room = (x, w, d, wall, side, floorPal, skirt = '#3a2f28', hole = null) => [...wood(w, d, x, -.02, 0, Math.round(w * 2.5), floorPal),
  ...(hole ? [box(hole[0] - (x - w / 2), 3.6, .2, (x - w / 2 + hole[0]) / 2, 1.8, -d / 2 - .1, wall), box(x + w / 2 - hole[1], 3.6, .2, (hole[1] + x + w / 2) / 2, 1.8, -d / 2 - .1, wall), box(hole[1] - hole[0], 3.6 - hole[2], .2, (hole[0] + hole[1]) / 2, (3.6 + hole[2]) / 2, -d / 2 - .1, wall)] : [box(w, 3.6, .2, x, 1.8, -d / 2 - .1, wall)]), box(.2, 3.6, d, x + w / 2 + .1, 1.8, 0, side), box(.2, 3.6, d, x - w / 2 - .1, 1.8, 0, side), box(w + .4, .2, d + .4, x, 3.65, 0, '#f2eee6'), box(w, 3.6, .2, x, 1.8, d / 2 + .1, side),
  box(w, .14, .04, x, .07, -d / 2 + .01, skirt), box(.04, .14, d, x + w / 2 - .01, .07, 0, skirt), box(.04, .14, d, x - w / 2 + .01, .07, 0, skirt), box(w, .08, .06, x, 3.5, -d / 2 + .02, '#f2eee6')];
const openLaptop = (x, y, z, ry, scr = '#9fc8ff', s = 1) => [rbox(.32 * s, .015, .22 * s, 0, .008, 0, '#9aa0a8', .3), paint(new THREE.BoxGeometry(.32 * s, .21 * s, .01).translate(0, .105 * s, 0).rotateX(-.25).translate(0, .015, -.11 * s), '#8a9098'),
  paint(new THREE.PlaneGeometry(.29 * s, .18 * s).translate(0, .105 * s, .006).rotateX(-.25).translate(0, .015, -.11 * s), scr)].map(g => g.rotateY(ry).translate(x, y, z));
const pendant = (x, y, z, top = 3.55) => [cyl(.004, .004, top - y, x, (top + y) / 2 + .2, z, '#1a1a1a', 4), paint(new THREE.ConeGeometry(.18, .2, 14, 1, true).translate(x, y + .1, z), '#1d1f24'), cyl(.03, .03, .04, x, y + .2, z, '#1d1f24', 8)];
const BULB = GLOW('#ffd9a0', 3.2);
const folder = (x, y, z, ry = 0, hex = '#b8894a', th = .025) => [rbox(.24, th, .32, 0, th / 2, 0, hex, .1), box(.22, th * .6, .3, .012, th * .5, 0, '#f4f0e4'), box(.06, .004, .03, -.06, th + .002, -.12, shade(hex, .8))].map(g => g.rotateY(ry).translate(x, y, z));
const deskTable = (x, z, w, d, top = '#c8a070', leg = '#2a2d34', h = .75) => { const P_ = [rbox(w, .045, d, x, h, z, top, .06)]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) P_.push(box(.045, h - .02, .045, x + sx * (w / 2 - .06), (h - .02) / 2, z + sz * (d / 2 - .06), leg)); return P_; };
const chairAt = (x, z, ry, hex = '#2a2d34') => officeChair(hex).map(g => g.clone().rotateY(ry).translate(x, 0, z));
const schoolChair = (x, z, ry, hex = '#3d7d99', s = 1) => [rbox(.4 * s, .03, .38 * s, 0, .45 * s, 0, hex, .1), rbox(.4 * s, .3 * s, .03, 0, .66 * s, -.18 * s, hex, .1), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(.025, .45 * s, .025, a * .17 * s, .225 * s, b * .16 * s, '#8a8f98'))].map(g => g.rotateY(ry).translate(x, 0, z));
const PAPER = (w, h, hex = '#fbfaf4') => paint(new THREE.BoxGeometry(w, .002, h), hex);
const puffGeo = new THREE.IcosahedronGeometry(1, 1);
// windows to a sunny city, framed art, a notice board, a clock: dressing with no readable text
const WINTX2 = ctex(1200, 800, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7ab8e8'); gr.addColorStop(.7, '#cfe6f4'); gr.addColorStop(1, '#f4ead8'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const x = i * 80 - 10 + 20 * hash(i, 7), bw = 60 + 40 * hash(i, 8), bh = 220 + 380 * hash(i, 9); c.fillStyle = ['#8aa0b8', '#a8b8c8', '#7a90a8'][i % 3]; c.fillRect(x, h - bh, bw, bh);
    c.fillStyle = 'rgba(230,244,255,.7)'; for (let yy = h - bh + 20; yy < h - 20; yy += 34) for (let xx = x + 10; xx < x + bw - 14; xx += 22) if (hash(xx * 3 + yy, i) > .4) c.fillRect(xx, yy, 10, 16); } });
const NIGHTTX = ctex(1200, 800, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e1430'); gr.addColorStop(.7, '#2a2a50'); gr.addColorStop(1, '#5a3a50'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(hash(i, 3) * w, hash(i, 4) * h * .4, 3, 3); }
  for (let i = 0; i < 18; i++) { const x = i * 70 - 10 + 20 * hash(i, 7), bw = 50 + 40 * hash(i, 8), bh = 160 + 300 * hash(i, 9); c.fillStyle = i % 3 ? '#1a1a34' : '#24203a'; c.fillRect(x, h - bh, bw, bh);
    c.fillStyle = 'rgba(255,214,150,.85)'; for (let yy = h - bh + 20; yy < h - 20; yy += 30) for (let xx = x + 8; xx < x + bw - 12; xx += 20) if (hash(xx * 3 + yy, i) > .5) c.fillRect(xx, yy, 9, 14); } });
const ARTTX = [0, 1, 2, 3].map(k => ctex(400, 520, (c, w, h) => { const pal = [['#f4e6c8', '#e8906a', '#3d7d99', '#2a2d34'], ['#e8eef4', '#d9a33a', '#c8506a', '#1d2330'], ['#f2ece0', '#7ad8a0', '#3a6a8a', '#e8b423'], ['#2a2d3a', '#ff8ab0', '#ffd45a', '#7ac8ff']][k];
  c.fillStyle = pal[0]; c.fillRect(0, 0, w, h);
  if (k === 0) { c.fillStyle = pal[1]; c.beginPath(); c.arc(w * .55, h * .38, 120, 0, TAU); c.fill(); c.fillStyle = pal[2]; c.fillRect(0, h * .62, w, h * .38); c.fillStyle = pal[3]; c.fillRect(w * .2, h * .52, w * .08, h * .3); }
  if (k === 1) { for (let i = 0; i < 5; i++) { c.fillStyle = pal[1 + i % 3]; c.fillRect(40 + i * 64, 80 + i * 40, 50, h - 160 - i * 40); } }
  if (k === 2) { c.fillStyle = pal[2]; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .4, h * .35); c.lineTo(w * .7, h * .7); c.lineTo(w, h * .45); c.lineTo(w, h); c.fill(); c.fillStyle = pal[3]; c.beginPath(); c.arc(w * .75, h * .2, 50, 0, TAU); c.fill(); }
  if (k === 3) { for (let i = 0; i < 6; i++) { c.strokeStyle = pal[1 + i % 3]; c.lineWidth = 18; c.beginPath(); c.arc(w / 2, h / 2, 40 + i * 30, i, i + 3.6); c.stroke(); } } }));
const CLOCKTX = ctex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.fillStyle = '#1d2330'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.fillRect(128 + Math.sin(a) * 104 - 5, 128 - Math.cos(a) * 104 - 12, 10, 24); }
  c.strokeStyle = '#1d2330'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(178, 98); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(108, 48); c.stroke(); });
const BOARDTX = ctex(600, 400, (c, w, h) => { c.fillStyle = '#b8895a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(80,50,20,.15)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 3, 3); }
  for (let i = 0; i < 9; i++) { const x = 40 + (i % 4) * 140 + 20 * hash(i, 3), y = 40 + Math.floor(i / 4) * 120 + 20 * hash(i, 4); c.save(); c.translate(x + 50, y + 45); c.rotate((hash(i, 5) - .5) * .3);
    c.fillStyle = ['#fffbe8', '#ffe08a', '#bfe8ff', '#ffc8d8'][i % 4]; c.fillRect(-50, -45, 100, 90); c.fillStyle = 'rgba(40,40,60,.35)'; for (let l = 0; l < 4; l++) c.fillRect(-38, -25 + l * 16, 60 + 16 * hash(i, l), 5);
    c.fillStyle = '#c41c24'; c.beginPath(); c.arc(0, -38, 6, 0, TAU); c.fill(); c.restore(); } });
const framed = (grp, tx, w, h, x, y, z, ry = 0, frame = '#2a2d34') => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  g.add(merged([rbox(w + .08, h + .08, .04, 0, 0, -.02, frame, .1)])); const m = plane(w, h, new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .8 })); m.position.z = .002; g.add(m); grp.add(g); return g; };
const windowOn = (grp, tx, w, h, x, y, z, ry = 0, k = .95) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const m = plane(w, h, new THREE.MeshBasicMaterial({ map: tx.tex, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(k) })); g.add(m);
  const P_ = [box(w + .2, .1, .14, 0, -h / 2 - .05, .02, '#f4f2ec'), box(w + .2, .1, .14, 0, h / 2 + .05, .02, '#f4f2ec'), box(.1, h + .2, .14, -w / 2 - .05, 0, .02, '#f4f2ec'), box(.1, h + .2, .14, w / 2 + .05, 0, .02, '#f4f2ec'), box(.05, h, .06, 0, 0, .02, '#f4f2ec'), box(w, .05, .06, 0, 0, .02, '#f4f2ec')];
  g.add(merged(P_)); grp.add(g); return g; };
const clockOn = (grp, x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const ck = plane(.42, .42, new THREE.MeshBasicMaterial({ map: CLOCKTX.tex, color: '#e8e8e8' })); ck.position.z = .02; g.add(ck, merged([cyl(.23, .23, .03, 0, 0, 0, '#2a2d34', 24).rotateX(Math.PI / 2)])); grp.add(g); };
const ctr = (c, s, x, y, size, col, w = 600, f = 'Josefin Sans') => { c.font = `600 ${size}px "${f}"`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, w); };

// —————————————————— HQ (x 0): the ops room — alert screen, big table with empty chairs, the front door, a wall calendar ——————————————————
const HQ = set('hq');
const ALERTTX = ctex(1280, 720, (c, w, h, k) => {
  c.fillStyle = '#0c1524'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,170,255,.25)'; c.lineWidth = 2;
  for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = 'rgba(90,170,255,.35)'; for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(200 + 900 * hash(i, 2), 150 + 420 * hash(i, 3), 60 + 90 * hash(i, 4), 30 + 50 * hash(i, 5), hash(i, 6) * 3, 0, TAU); c.fill(); }
  const near = k === 'near' ? 1 : 0, bx = near ? 760 : 1060, by = near ? 380 : 170;
  c.strokeStyle = '#ff3a3a'; c.lineWidth = 6; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(1240, 40); c.lineTo(bx, by); c.lineTo(640, 400); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#4ad86a'; c.beginPath(); c.arc(640, 400, 18, 0, TAU); c.fill(); c.strokeStyle = '#4ad86a'; c.lineWidth = 4; for (const r of [40, 70]) { c.beginPath(); c.arc(640, 400, r, 0, TAU); c.stroke(); }
  // the villain's mask icon on the approaching blip
  c.save(); c.translate(bx, by); c.fillStyle = '#244a2a'; c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.fill(); c.fillStyle = '#9aa0a8'; c.beginPath(); c.roundRect(-44, -50, 88, 104, 22); c.fill();
  c.fillStyle = '#14161a'; c.fillRect(-32, -18, 26, 9); c.fillRect(6, -18, 26, 9); for (let i = -2; i <= 2; i++) c.fillRect(i * 10 - 3, 18, 6, 22); c.restore();
  c.strokeStyle = '#ff3a3a'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = '#ff3a3a'; c.beginPath(); c.moveTo(110, 70); c.lineTo(160, 160); c.lineTo(60, 160); c.closePath(); c.fill(); c.fillStyle = '#0c1524'; c.fillRect(106, 100, 8, 34); c.fillRect(106, 140, 8, 8);
});
const ALERT = plane(3.6, 2.025, new THREE.MeshBasicMaterial({ map: ALERTTX.tex, toneMapped: false })); ALERT.position.set(-1.4, 2.05, -4.88); HQ.add(ALERT);
const CALTX = ctex(400, 520, (c, w, h, k) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c41c24'; c.fillRect(0, 0, w, 90); c.fillStyle = '#fbfaf4'; for (const x of [90, 310]) { c.beginPath(); c.arc(x, 20, 12, 0, TAU); c.fill(); }
  const off = k === 'b' ? 3 : 0; for (let i = 0; i < 35; i++) { const x = 30 + (i % 7) * 50, y = 120 + Math.floor(i / 7) * 74; c.fillStyle = i % 7 === 6 ? '#e8c8c8' : '#e8e4da'; c.fillRect(x, y, 40, 60);
    if ((i + off) % 9 === 4) { c.strokeStyle = '#c41c24'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 4, y + 8); c.lineTo(x + 36, y + 52); c.moveTo(x + 36, y + 8); c.lineTo(x + 4, y + 52); c.stroke(); } } });
const CAL = new THREE.Group(); CAL.position.set(1.05, 1.95, -4.97); HQ.add(CAL);
{ const pg = plane(.5, .65, new THREE.MeshStandardMaterial({ map: CALTX.tex, roughness: .9 })); pg.position.z = .012; CAL.add(pg, merged([rbox(.54, .69, .02, 0, 0, 0, '#2a2d34', .05)])); }
const CALFLIP = new THREE.Group(); CALFLIP.position.set(0, .325, .02); CAL.add(CALFLIP);
{ const pg = plane(.5, .65, new THREE.MeshStandardMaterial({ map: CALTX.tex, roughness: .9, side: THREE.DoubleSide })); pg.position.y = -.325; CALFLIP.add(pg); }
// the front door: two tall leaves with frosted panels, hinged at the frame
const DOORL = new THREE.Group(), DOORR = new THREE.Group(); DOORL.position.set(2.25, 0, -4.9); DOORR.position.set(3.95, 0, -4.9); HQ.add(DOORL, DOORR);
const FROST = new THREE.MeshStandardMaterial({ color: '#bfe8d0', emissive: '#3aff8a', emissiveIntensity: 0, roughness: .3, transparent: true, opacity: .85 });
for (const [D, s] of [[DOORL, 1], [DOORR, -1]]) { D.add(merged([rbox(.85, 2.6, .08, s * .425, 1.3, 0, '#3a4250', .03), rbox(.08, .5, .06, s * .74, 1.25, .08, '#c8ccd4', .3)])); const f = mesh(new THREE.BoxGeometry(.55, 1.6, .09), FROST, false); f.position.set(s * .425, 1.45, 0); D.add(f); }
const SILH = mesh(new THREE.PlaneGeometry(.9, 2.0), new THREE.MeshBasicMaterial({ color: '#0e1a12', transparent: true, opacity: 0 }), false); SILH.position.set(3.1, 1.1, -5.25); HQ.add(SILH);
const DOORLIGHT = new THREE.PointLight('#5aff9a', 0, 8, 2); DOORLIGHT.position.set(3.1, 1.5, -4.2); HQ.add(DOORLIGHT);
const SMOKE = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: '#c8e8d4', emissive: '#2a8a4a', emissiveIntensity: .4, flatShading: true, transparent: true, opacity: .55, depthWrite: false })); m.visible = false; HQ.add(m); return m; });
{
  const P_ = [...room(0, 12, 10, '#c9d2dc', '#bcc6d2', ['#5a6270', '#525a68', '#606878', '#566070'], '#2a2f38', [2.2, 4.0, 2.65])];
  P_.push(rbox(3.9, 2.3, .1, -1.4, 2.05, -4.95, '#1d2330', .05), box(3.9, .06, .3, -1.4, .88, -4.8, '#2a2f38'));
  P_.push(box(.12, 2.75, .3, 2.16, 1.375, -5.0, '#2a2f38'), box(.12, 2.75, .3, 4.04, 1.375, -5.0, '#2a2f38'), box(2.0, .14, .3, 3.1, 2.7, -5.0, '#2a2f38'));   // door frame
  for (const x of [-5.4, 5.4]) P_.push(box(.06, 3.2, .3, x, 1.7, -4.85, '#8a96a8'));
  // the big oval table, hologram ring, eight chairs (mostly empty)
  P_.push(paint(new THREE.CylinderGeometry(1, 1, .07, 40).scale(2.1, 1, .95).translate(-.6, .76, -1.4), '#2a3242'), paint(new THREE.CylinderGeometry(1, 1, .02, 40).scale(2.0, 1, .88).translate(-.6, .8, -1.4), '#8a96a8'),
    cyl(.5, .7, .72, -.6, .36, -1.4, '#1d2330', 16), cyl(.4, .4, .02, -.6, .82, -1.4, '#5ad8ff', 24));
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, x = -.6 + Math.sin(a) * 2.75, z = -1.4 + Math.cos(a) * 1.4; P_.push(...chairAt(x, z, a + Math.PI, '#3a4250')); }
  // consoles along the left wall, crates of gear, plants for warmth
  for (let i = 0; i < 3; i++) P_.push(rbox(1.2, .9, .6, -5.5, .45, -3.2 + i * 1.5, '#3a4250', .05), rbox(1.0, .6, .04, -5.75, 1.3, -3.2 + i * 1.5, '#1d2330', .03).rotateY(0));
  P_.push(...plant(-4.6, 0, -4.4, 1.4, '#e6e0d0', 3), ...plant(5.2, 0, -4.4, 1.3, '#2a2d34', 5), ...plant(5.3, 0, 2.5, 1.2, '#e6e0d0', 7));
  P_.push(...crate(4.8, .3, -2.2, .7, .6, .6, '#6a7a5a'), ...crate(4.9, .9, -2.2, .5, .5, .5, '#7a8a6a'));
  HQ.add(merged(P_));
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.9, .5), new THREE.MeshBasicMaterial({ color: ['#2a6a9a', '#3a8a6a', '#6a4a9a'][i], toneMapped: false })); s.position.set(-5.72, 1.3, -3.2 + i * 1.5); s.rotation.y = Math.PI / 2; HQ.add(s); }
  for (const x of [-3, 0, 3]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, .04, .2), GLOW('#e8f4ff', 1.5)); strip.position.set(x, 3.52, -1.5); HQ.add(strip); }
  const holo = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .5, 24, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5ad8ff').multiplyScalar(1.4), transparent: true, opacity: .06, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); holo.position.set(-.6, 1.07, -1.4); HQ.add(holo);
  windowOn(HQ, WINTX2, 2.4, 1.6, -4.0, 2.0, -4.97, 0, .9);
  framed(HQ, ARTTX[1], .8, 1.04, 1.5, 1.9, 4.97, Math.PI); framed(HQ, ARTTX[2], .8, 1.04, 4.0, 1.9, 4.97, Math.PI, '#d9a33a');
  HQ.add(merged([box(3, .1, 4, 3.1, -.05, -7.0, '#3a4048'), box(3, 3.6, .2, 3.1, 1.8, -9.0, '#2a3038'), box(.2, 3.6, 4, 1.6, 1.8, -7.0, '#2a3038'), box(.2, 3.6, 4, 4.6, 1.8, -7.0, '#2a3038'), ...plant(-3.4, 0, 4.4, 1.3, '#e6e0d0', 8)]));
}

// —————————————————— HRD office (x 40): the desk, the nameplate, folders, a 3×4 photo, filing cabinets ——————————————————
const OF = set('of');
const NAMETX = ctex(512, 160, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a2018'); gr.addColorStop(1, '#14100c'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9a33a'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); ctr(c, 'HRD', w / 2, h / 2 + 6, 96, '#f0c860'); });
const NAMEP = plane(.3, .094, new THREE.MeshStandardMaterial({ map: NAMETX.tex, roughness: .4, metalness: .2 })); NAMEP.position.set(40.05, .81, -.86); NAMEP.rotation.x = -.35; OF.add(NAMEP);
const PHOTOTX = ctex(300, 400, (c, w, h) => { c.fillStyle = '#c41c24'; c.fillRect(0, 0, w, h); c.fillStyle = '#d9a077'; c.beginPath(); c.ellipse(150, 170, 70, 88, 0, 0, TAU); c.fill(); c.fillStyle = '#26355a'; c.beginPath(); c.ellipse(150, 420, 140, 140, 0, 0, TAU); c.fill(); c.fillStyle = '#d88a9a'; c.beginPath(); c.arc(150, 150, 92, Math.PI * 1.02, Math.PI * 1.98); c.fill(); c.fillStyle = '#1a1010'; c.fillRect(118, 160, 14, 8); c.fillRect(168, 160, 14, 8); c.fillRect(132, 215, 36, 6); });
const STICKYTX = ctex(300, 300, (c, w, h) => { c.fillStyle = '#ffe36a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,40,10,.45)'; for (let l = 0; l < 5; l++) c.fillRect(30, 50 + l * 46, 180 + 50 * hash(l, 2), 9); });
const OFW = ['#a8774a', '#9a6a40', '#b0824f', '#94663e'];
const STACK = new THREE.Group(); STACK.position.set(40.48, .77, -.6); OF.add(STACK);
{
  const P_ = [...room(40, 8, 8, '#efe6d6', '#e6dccb', OFW)];
  // the desk (front faces +z), drawer pedestal, modesty panel
  P_.push(rbox(1.7, .05, .8, 40, .76, -1.0, '#7a5232', .06), rbox(1.66, .6, .04, 40, .45, -.62, '#6a4630', .03), rbox(.45, .68, .72, 40.6, .38, -1.0, '#6a4630', .04),
    ...[0, 1, 2].map(i => box(.36, .012, .01, 40.6, .2 + i * .2, -.63, '#c9a24a')), box(.04, .7, .7, 39.2, .38, -1.0, '#6a4630'));
  // desk things: monitor, keyboard, pen cup, stamp + ink pad, a mug, a plant, a folder tray, the 3×4 photo
  P_.push(rbox(.56, .34, .03, 39.6, 1.1, -1.25, '#1d1f24', .04), cyl(.02, .02, .14, 39.6, .85, -1.27, '#2a2d34', 8), rbox(.2, .015, .14, 39.6, .785, -1.27, '#2a2d34', .1), rbox(.42, .02, .14, 39.65, .79, -.98, '#e8e4dc', .2),
    cyl(.035, .035, .1, 39.2, .83, -.9, '#3d7d99', 10), ...[0, 1, 2].map(i => cyl(.004, .004, .14, 39.19 + i * .012, .89, -.9 + (i - 1) * .01, ['#c41c24', '#1d2330', '#2a5a8a'][i], 4)),
    rbox(.12, .02, .08, 39.95, .785, -.78, '#2a2d34', .2), rbox(.05, .06, .05, 40.25, .81, -.8, '#2a2d34', .3), cyl(.012, .016, .06, 40.25, .87, -.8, '#a8774a', 8), cyl(.025, .025, .012, 40.25, .785, -.8, '#c41c24', 10),
    ...mug(39.4, .78, -.72, '#c8506a'), ...plant(40.72, .78, -1.28, .32, '#e6e0d0', 31));
  // two filing cabinets, a low credenza, a coat stand
  for (const x of [42.6, 43.25]) { P_.push(rbox(.6, 1.3, .6, x, .65, -3.65, '#8a96a8', .03)); for (let i = 0; i < 3; i++) P_.push(box(.5, .38, .01, x, .25 + i * .42, -3.34, '#9aa6b8'), box(.14, .03, .02, x, .38 + i * .42, -3.33, '#c8ccd4')); }
  P_.push(rbox(1.8, .7, .45, 39.6, .35, -3.7, '#7a5232', .04), ...[0, 1, 2, 3].map(i => box(.4, .5, .01, 38.95 + i * .44, .35, -3.47, '#6a4630')));
  for (let i = 0; i < 9; i++) P_.push(rbox(.07, .28 + .06 * hash(i, 4), .22, 39.0 + i * .09, .85 + .03 * hash(i, 4), -3.7, ['#b8894a', '#2a5a8a', '#c41c24', '#e8e4dc', '#3a8a6a'][i % 5], .1));
  P_.push(cyl(.02, .02, 1.7, 36.6, .85, -3.4, '#2a2d34', 6), cyl(.18, .22, .03, 36.6, .02, -3.4, '#2a2d34', 12), sph(.13, 36.6, 1.45, -3.4, '#3a3f4a', 1, 1.6, .8));
  P_.push(...plant(36.7, 0, -1.0, 1.4, '#e6e0d0', 33), ...plant(43.4, 0, -1.5, 1.2, '#c8a070', 34));
  P_.push(paint(new THREE.CylinderGeometry(1.6, 1.6, .015, 30).scale(1.2, 1, .8).translate(40, .01, -.3), '#7a8a9a'));
  HQ;   // (noop)
  OF.add(merged(P_));
  OF.add(merged(chairAt(40, -1.55, 0, '#2a2d34')));
  OF.add(merged(chairAt(40.05, .2, Math.PI, '#5a3a2a')));
  const ph = new THREE.Group(); ph.position.set(39.0, .79, -.95); ph.rotation.set(-.2, .5, 0); OF.add(ph);
  ph.add(merged([rbox(.11, .14, .012, 0, .07, 0, '#d9a33a', .2), box(.02, .12, .02, 0, .05, -.03, '#2a2d34')])); const pp = plane(.085, .113, new THREE.MeshBasicMaterial({ map: PHOTOTX.tex, color: '#dcdcdc' })); pp.position.set(0, .07, .007); ph.add(pp);
  windowOn(OF, WINTX2, 2.2, 1.5, 38.2, 2.0, -3.97);
  framed(OF, ARTTX[0], .7, .9, 41.6, 2.0, -3.97); framed(OF, ARTTX[2], .8, 1.04, 35.92, 1.9, -1.8, Math.PI / 2, '#d9a33a');
  clockOn(OF, 43.0, 2.75, -3.97);
  const nb = plane(1.0, .66, new THREE.MeshStandardMaterial({ map: BOARDTX.tex, roughness: .9 })); nb.position.set(44.07, 1.7, -1.6); nb.rotation.y = -Math.PI / 2; OF.add(nb);
  for (let i = 0; i < 2; i++) { const st = plane(.075, .075, new THREE.MeshBasicMaterial({ map: STICKYTX.tex, color: '#e8e8e8' })); st.position.set(39.33 + i * .09, 1.2 - i * .04, -1.23); st.rotation.z = (i - .5) * .2; OF.add(st); }
  for (let i = 0; i < 6; i++) { const f = merged(folder(0, i * .028, 0, (hash(i, 3) - .5) * .3, ['#b8894a', '#a8774a', '#c8995a'][i % 3])); STACK.add(f); }
  const pl = new THREE.Mesh(new THREE.BoxGeometry(1.4, .04, .2), GLOW('#fff4e0', 1.5)); pl.position.set(40, 3.52, -1); OF.add(pl);
}
// the shield, leaning by the cabinets (it ends up dusty in the last shot)
// the phone with the job post (held up to the lens in the poster shot)
const POSTTX = ctex(560, 1180, (c, w, h, k) => {
  const hl = +k || 0;
  c.fillStyle = '#f4f5f8'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, 110); c.fillStyle = '#1d2330'; c.beginPath(); c.arc(60, 58, 34, 0, TAU); c.fill(); c.fillStyle = '#d9a33a'; c.beginPath(); c.moveTo(66, 30); c.lineTo(46, 64); c.lineTo(62, 64); c.lineTo(54, 88); c.lineTo(78, 50); c.lineTo(62, 50); c.closePath(); c.fill();
  c.font = '600 32px Quicksand'; c.fillStyle = '#1d2330'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('avengers.hq', 110, 46); c.font = '600 22px Quicksand'; c.fillStyle = '#8a8f98'; c.fillText('Sponsored', 110, 78);
  // the poster image
  const gr = c.createLinearGradient(0, 120, 0, 900); gr.addColorStop(0, '#1d2a4a'); gr.addColorStop(1, '#3a1d2a'); c.fillStyle = gr; c.fillRect(0, 118, w, 790);
  c.fillStyle = 'rgba(255,214,90,.12)'; for (let i = 0; i < 12; i++) { c.save(); c.translate(w / 2, 300); c.rotate(i * TAU / 12); c.fillRect(-14, 0, 28, 420); c.restore(); }
  c.fillStyle = '#ffd45a'; c.beginPath(); c.roundRect(60, 150, w - 120, 84, 14); c.fill(); ctr(c, 'LOWONGAN', w / 2, 196, 58, '#1d2330'); ctr(c, 'PAHLAWAN', w / 2, 296, 74, '#ffffff');
  const rows = ['Usia maks. 25 tahun', 'Pengalaman min. 10 tahun', 'Tahan tekanan multiverse'];
  rows.forEach((s, i) => { const y = 410 + i * 120; if (i < hl) { c.fillStyle = 'rgba(255,214,90,.95)'; c.beginPath(); c.roundRect(34, y - 46, w - 68, 92, 14); c.fill(); }
    c.fillStyle = i < hl ? '#c41c24' : '#ffffff'; c.beginPath(); c.arc(76, y, 20, 0, TAU); c.fill(); c.strokeStyle = i < hl ? '#ffffff' : '#1d2330'; c.lineWidth = 6; c.beginPath(); c.moveTo(66, y); c.lineTo(74, y + 9); c.lineTo(88, y - 10); c.stroke();
    c.font = '600 36px Quicksand'; c.fillStyle = i < hl ? '#1d2330' : '#ffffff'; c.textAlign = 'left'; c.fillText(s, 112, y + 2); });
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(40, 790, 225, 70, 35); c.fill(); c.beginPath(); c.roundRect(295, 790, 225, 70, 35); c.fill();
  c.font = '600 27px Quicksand'; c.fillStyle = '#1d2330'; c.textAlign = 'center'; c.fillText('Gaji kompetitif', 152, 826); c.fillText('Benefit menarik', 407, 826);
  // likes row + caption lines
  c.fillStyle = '#c41c24'; c.beginPath(); c.arc(56, 960, 22, 0, TAU); c.fill(); c.fillStyle = '#1d2330'; c.beginPath(); c.arc(126, 960, 22, 0, TAU); c.fill(); c.fillStyle = '#d0d4dc'; for (let l = 0; l < 3; l++) c.fillRect(36, 1020 + l * 40, 420 - 90 * l, 18);
});
const PHONE = new THREE.Group(); scene.add(PHONE);
{ PHONE.add(merged([rbox(.082, .166, .009, 0, 0, -.003, '#1d1f24', .2), rbox(.084, .168, .006, 0, 0, -.006, '#8a8f98', .2)], VCM));
  const sc = plane(.075, .158, new THREE.MeshBasicMaterial({ map: POSTTX.tex, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(.92) })); sc.position.z = .0018; PHONE.add(sc); PHONE.screen = sc;
  // the hand holding it: palm behind, thumb on the side, fingers wrapping the far edge
  const SK = '#d9a077'; PHONE.hand = merged([rbox(.08, .1, .03, .005, -.045, -.025, SK, .3), ...[0, 1, 2, 3].map(i => rbox(.02, .016, .03, .048, -.012 - i * .022, -.008, SK, .4)), rbox(.016, .05, .018, -.046, -.03, .0, SK, .4).rotateZ(-.3), rbox(.07, .12, .06, .0, -.14, -.03, '#26355a', .2)], VCS);
  PHONE.add(PHONE.hand); PHONE.visible = false; }

// —————————————————— TEST HALL (x 80): rows of little desks; the tree drawings ——————————————————
const TH = set('th');
const TREETX = ctex(420, 300, (c, w, h, k) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(80,90,110,.35)'; for (let l = 0; l < 3; l++) c.fillRect(24, 22 + l * 16, 160 - l * 30, 6);
  c.strokeStyle = '#3a3a40'; c.lineWidth = 4; c.lineCap = 'round';
  if (k === 'spi') { // a wobbly web-tree: trunk + web lines (the hero cannot help it)
    c.beginPath(); c.moveTo(210, 280); c.lineTo(205, 170); c.stroke(); c.beginPath(); c.arc(208, 130, 70, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(208, 130); c.lineTo(208 + Math.cos(i * .8) * 70, 130 + Math.sin(i * .8) * 70); c.stroke(); } c.beginPath(); c.arc(208, 130, 38, 0, TAU); c.stroke(); }
  if (k === 'doom') { c.globalAlpha = .4; c.beginPath(); c.moveTo(210, 280); c.lineTo(210, 200); c.stroke(); } });
const DTREE = new THREE.Group(); TH.add(DTREE);
{ const P_ = [cyl(.012, .02, .16, 0, .08, 0, '#6a4630', 6)]; for (let i = 0; i < 7; i++) { const a = i * 1.7; P_.push(paint(new THREE.IcosahedronGeometry(.05 + .02 * hash(i, 2), 0).translate(Math.sin(a) * .045, .17 + .05 * hash(i, 3), Math.cos(a) * .045), ['#3aa85a', '#2a8a4a', '#5ac86a'][i % 3])); }
  DTREE.add(merged(P_, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .6, emissive: '#2aff6a', emissiveIntensity: .25 }))); }
const MAGIC = Array.from({ length: 22 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.012, 0), GLOW('#5aff8a', 3)); m.visible = false; TH.add(m); return m; });
const PAPERS = [];
{ const P_ = [...room(80, 10, 9, '#f0e8d8', '#e6dccb', OFW)];
  for (let r = 0; r < 3; r++) for (let cI = 0; cI < 4; cI++) { const x = 78.2 + cI * 1.2, z = -3.0 + r * 1.35; P_.push(...deskTable(x, z, .7, .5, '#d8b888', '#5a6068', .72), ...schoolChair(x, z - .45, 0, ['#3d7d99', '#c8506a', '#d9a33a', '#5a8a5a'][(r + cI) % 4])); }
  P_.push(rbox(3.2, 1.3, .05, 80, 1.75, -4.45, '#f8f8f4', .03), box(3.3, .06, .12, 80, 1.06, -4.42, '#8a8f98'), rbox(1.2, .75, .5, 76.0, .4, -4.1, '#7a5232', .04));
  P_.push(...plant(75.6, 0, -1.0, 1.3, '#e6e0d0', 41), ...plant(84.4, 0, -4.0, 1.3, '#c8a070', 42));
  TH.add(merged(P_));
  // doodles on the whiteboard: boxes and arrows, no words
  const wb = []; for (let i = 0; i < 5; i++) wb.push(box(.25, .14, .006, 78.9 + i * .55, 1.95 + .2 * Math.sin(i), -4.42, ['#2a5a8a', '#c41c24', '#3a8a6a'][i % 3]), box(.3, .012, .006, 79.18 + i * .55, 1.95, -4.42, '#3a3a40'));
  TH.add(merged(wb));
  windowOn(TH, WINTX2, 2.0, 1.5, 76.0, 2.0, -4.47); windowOn(TH, WINTX2, 1.6, 1.5, 84.95, 1.9, -1.5, -Math.PI / 2); clockOn(TH, 82.9, 2.75, -4.47);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(6, .04, .2), GLOW('#fff4e0', 1.5)); strip.position.set(80, 3.52, -1.5); TH.add(strip);
  for (let r = 0; r < 3; r++) for (let cI = 0; cI < 4; cI++) { const p = plane(.3, .214, new THREE.MeshStandardMaterial({ map: TREETX.tex, roughness: .9 })); p.rotation.x = -Math.PI / 2; p.position.set(78.2 + cI * 1.2, .747, -3.0 + r * 1.35 - .1); TH.add(p); PAPERS.push(p); }
}
const SPIPAPER = new THREE.Mesh(new THREE.PlaneGeometry(.3, .214), new THREE.MeshStandardMaterial({ map: null, roughness: .9 }));
const TREETX2 = ctex(420, 300, TREETX.fn); SPIPAPER.material.map = TREETX2.tex; SPIPAPER.rotation.x = -Math.PI / 2; TH.add(SPIPAPER);

// —————————————————— INTERVIEW ROOM (x 120): the panel table, the candidate chair, the certificate binder ——————————————————
const IV = set('iv');
const BINDTX = ctex(512, 640, (c, w, h) => { c.fillStyle = '#1d3a6a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9a33a'; c.lineWidth = 10; c.strokeRect(24, 24, w - 48, h - 48); c.fillStyle = '#f4f0e4'; c.fillRect(56, 120, w - 112, 120); ctr(c, 'SERTIFIKAT', w / 2, 182, 64, '#1d2330', w - 140);
  c.fillStyle = '#d9a33a'; c.beginPath(); c.arc(w / 2, 420, 70, 0, TAU); c.fill(); c.fillStyle = '#c41c24'; c.beginPath(); c.moveTo(w / 2 - 40, 470); c.lineTo(w / 2 - 60, 560); c.lineTo(w / 2 - 20, 530); c.lineTo(w / 2, 560); c.lineTo(w / 2, 470); c.fill(); c.beginPath(); c.moveTo(w / 2 + 40, 470); c.lineTo(w / 2 + 60, 560); c.lineTo(w / 2 + 20, 530); c.lineTo(w / 2, 560); c.fill(); });
const BINDER = new THREE.Group(); IV.add(BINDER);
{ const th = .16; BINDER.add(merged([rbox(.36, th, .45, 0, th / 2, 0, '#1d3a6a', .02), ...Array.from({ length: 14 }, (_, i) => box(.34, .008, .43, .01, .012 + i * .0105, 0, i % 2 ? '#fbfaf4' : '#efe8d4')), box(.04, th + .01, .45, -.17, th / 2, 0, '#14284a')]));
  const cv = plane(.33, .41, new THREE.MeshStandardMaterial({ map: BINDTX.tex, roughness: .6 })); cv.rotation.x = -Math.PI / 2; cv.position.set(0, th + .002, 0); BINDER.add(cv); BINDER.cover = cv; }
const DIPLOMA = new THREE.Group(); scene.add(DIPLOMA);
const DIPTX = ctex(600, 420, (c, w, h) => { c.fillStyle = '#f6eed8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8803a'; c.lineWidth = 12; c.strokeRect(20, 20, w - 40, h - 40); c.lineWidth = 3; c.strokeRect(40, 40, w - 80, h - 80);
  c.fillStyle = 'rgba(60,40,20,.55)'; c.fillRect(140, 90, 320, 26); for (let l = 0; l < 4; l++) c.fillRect(110, 160 + l * 36, 380 - 40 * (l % 2), 10); c.fillStyle = '#d9a33a'; c.beginPath(); c.arc(480, 330, 44, 0, TAU); c.fill(); c.fillStyle = '#5ac86a'; c.beginPath(); c.arc(480, 330, 18, 0, TAU); c.fill(); });
{ const p = plane(.42, .294, new THREE.MeshStandardMaterial({ map: DIPTX.tex, roughness: .8, side: THREE.DoubleSide })); DIPLOMA.add(p); DIPLOMA.visible = false; }
const LETTER = new THREE.Group(); scene.add(LETTER);
const LETTX = ctex(420, 560, (c, w, h) => { c.fillStyle = '#e8d8b0'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(120,80,30,.12)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 4, 4); }
  c.strokeStyle = 'rgba(80,50,20,.6)'; c.lineWidth = 4; for (let l = 0; l < 9; l++) { c.beginPath(); for (let x = 50; x < w - 60 - 40 * (l % 3); x += 12) c.lineTo(x, 90 + l * 44 + 5 * Math.sin(x * .3 + l)); c.stroke(); }
  c.fillStyle = '#a81e24'; c.beginPath(); c.arc(w - 90, h - 90, 44, 0, TAU); c.fill(); c.fillStyle = '#d0404a'; c.beginPath(); c.arc(w - 90, h - 90, 24, 0, TAU); c.fill(); });
{ const p = plane(.3, .4, new THREE.MeshStandardMaterial({ map: LETTX.tex, roughness: .9, side: THREE.DoubleSide })); LETTER.add(p); LETTER.visible = false; }
const SWEAT = mesh(new THREE.SphereGeometry(.018, 8, 6).scale(1, 1.4, 1), new THREE.MeshStandardMaterial({ color: '#8fd0ff', roughness: .1, metalness: .1 }), false); scene.add(SWEAT);
const TINY = new THREE.Group(); IV.add(TINY);
{ TINY.add(merged(schoolChair(0, 0, 0, '#d9a33a', .62))); }
{ const P_ = [...room(120, 8, 8, '#efe6d6', '#e3d8c4', OFW)];
  P_.push(...deskTable(120, -1.0, 2.2, .9, '#7a5232', '#2a2d34'), rbox(2.1, .5, .03, 120, .45, -1.42, '#6a4630', .03));
  P_.push(...chairAt(119.45, -.2, Math.PI), ...chairAt(120.55, -.2, Math.PI));
  P_.push(...bottle(119.0, .775, -.75), ...bottle(121.0, .775, -.75), ...mug(119.7, .775, -.68), ...folder(119.4, .775, -.85, -.1), ...openLaptop(120.8, .775, -.72, Math.PI, '#c8e8ff', .8));
  P_.push(...plant(116.6, 0, -3.5, 1.4, '#e6e0d0', 51), ...plant(123.4, 0, -3.4, 1.2, '#c8a070', 52), rbox(1.6, .8, .45, 122.2, .4, -3.7, '#7a5232', .04));
  IV.add(merged(P_));
  windowOn(IV, WINTX2, 2.4, 1.6, 118.6, 2.0, -3.97); framed(IV, ARTTX[1], .7, .9, 121.6, 2.0, -3.97); framed(IV, ARTTX[3], .8, 1.04, 123.92, 1.9, -1.5, -Math.PI / 2, '#d9a33a'); clockOn(IV, 120.6, 2.85, -3.97);
  const pl = new THREE.Mesh(new THREE.BoxGeometry(1.6, .04, .2), GLOW('#fff4e0', 1.5)); pl.position.set(120, 3.52, -1); IV.add(pl);
}
const CCHAIR = new THREE.Group(); IV.add(CCHAIR); CCHAIR.add(merged(chairAt(0, 0, 0, '#5a3a2a'))); CCHAIR.position.set(120, 0, -1.85);

// —————————————————— PRESENTATION ROOM (x 160): the flashy slides; the org chart ——————————————————
const PR = set('pr');
const SLIDETX = ctex(1280, 720, (c, w, h, k) => {
  if (k === 'org' || k === 'intern') {
    c.fillStyle = '#f4f5f8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a96a8'; c.lineWidth = 5;
    const node = (x, y, col, face = '#e8b48e', hair = '#2a1d16') => { c.fillStyle = col; c.beginPath(); c.roundRect(x - 80, y - 52, 160, 104, 16); c.fill(); c.fillStyle = face; c.beginPath(); c.arc(x, y - 6, 26, 0, TAU); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, y - 16, 26, Math.PI, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x - 40, y + 28, 80, 8); };
    const L1 = [[640, 90]], L2 = [[300, 260], [640, 260], [980, 260]], L3 = [[180, 430], [420, 430], [860, 430], [1100, 430]];
    c.beginPath(); c.moveTo(640, 142); c.lineTo(640, 180); c.moveTo(300, 180); c.lineTo(980, 180); for (const [x] of L2) { c.moveTo(x, 180); c.lineTo(x, 208); } c.moveTo(300, 312); c.lineTo(300, 350); c.moveTo(180, 350); c.lineTo(420, 350); c.moveTo(180, 350); c.lineTo(180, 378); c.moveTo(420, 350); c.lineTo(420, 378);
    c.moveTo(980, 312); c.lineTo(980, 350); c.moveTo(860, 350); c.lineTo(1100, 350); c.moveTo(860, 350); c.lineTo(860, 378); c.moveTo(1100, 350); c.lineTo(1100, 378); c.stroke();
    node(...L1[0], '#1d2330'); L2.forEach(([x, y], i) => node(x, y, ['#2a5a8a', '#3a8a6a', '#7a5aa8'][i], ['#e8b48e', '#c98d62', '#8d5a3b'][i])); L3.forEach(([x, y], i) => node(x, y, '#8a96a8', ['#f2c9a5', '#d9a077', '#6b4429', '#e8b48e'][i]));
    if (k === 'intern') { c.setLineDash([12, 10]); c.strokeStyle = '#c41c24'; c.beginPath(); c.moveTo(640, 312); c.lineTo(640, 548); c.stroke(); c.setLineDash([]);
      c.fillStyle = '#ffd45a'; c.beginPath(); c.roundRect(470, 550, 340, 140, 20); c.fill(); c.strokeStyle = '#c41c24'; c.lineWidth = 6; c.stroke();
      c.fillStyle = '#f2c9a5'; c.beginPath(); c.arc(540, 620, 36, 0, TAU); c.fill(); c.fillStyle = '#151010'; c.beginPath(); c.arc(540, 606, 36, Math.PI, TAU); c.fill(); c.strokeStyle = '#1d2330'; c.lineWidth = 4; c.beginPath(); c.arc(528, 622, 10, 0, TAU); c.arc(552, 622, 10, 0, TAU); c.stroke();
      ctr(c, 'INTERN', 680, 624, 54, '#1d2330', 220); }
    return; }
  // flashy slide: rainbow gradient, star bursts, word-art-free icons (spreadsheet, slides, speech bubble)
  const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ff5a8a'); gr.addColorStop(.35, '#ffb43a'); gr.addColorStop(.65, '#5ac8ff'); gr.addColorStop(1, '#a85aff'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = hash(i, 3) * w, y = hash(i, 4) * h, r = 10 + 26 * hash(i, 5); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); for (let j = 0; j < 10; j++) { const a = j * TAU / 10, rr_ = j % 2 ? r * .4 : r; c.lineTo(x + Math.sin(a) * rr_, y - Math.cos(a) * rr_); } c.fill(); }
  const hl = k === 'ppt' ? 2 : k === 'excel' ? 1 : 0;
  const card = (x, on, draw) => { c.save(); c.translate(x, 380); if (on) { c.shadowColor = '#fff6a0'; c.shadowBlur = 50; } c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-150, -150, 300, 300, 30); c.fill(); c.shadowBlur = 0; draw(); c.restore(); };
  card(330, hl >= 1, () => { c.fillStyle = '#1f8a4a'; c.fillRect(-100, -100, 200, 200); c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) c.fillRect(-90 + i * 48, -90 + j * 48, 40, 40); c.fillStyle = '#1f8a4a'; c.fillRect(-90, -90, 184, 40); });
  card(640, hl >= 2, () => { c.fillStyle = '#d0402a'; c.fillRect(-100, -100, 200, 200); c.fillStyle = '#ffffff'; c.fillRect(-80, -70, 160, 100); c.fillStyle = '#ffd45a'; c.beginPath(); c.moveTo(-60, 20); c.lineTo(-20, -40); c.lineTo(20, 0); c.lineTo(50, -30); c.lineTo(70, 20); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(-80, 50, 120, 14); });
  card(950, hl >= 2, () => { c.fillStyle = '#2a7af0'; c.beginPath(); c.roundRect(-100, -80, 200, 140, 30); c.fill(); c.beginPath(); c.moveTo(-40, 50); c.lineTo(-70, 100); c.lineTo(0, 55); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-50 + i * 50, -10, 14, 0, TAU); c.fill(); } });
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.roundRect(240, 600, 800, 60, 30); c.fill(); for (let i = 0; i < 5; i++) { c.fillStyle = ['#ff5a8a', '#ffb43a', '#3ac86a', '#5ac8ff', '#a85aff'][i]; c.beginPath(); c.arc(300 + i * 170, 630, 18, 0, TAU); c.fill(); }
});
const SLIDE = plane(3.2, 1.8, new THREE.MeshBasicMaterial({ map: SLIDETX.tex, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(.95) })); SLIDE.position.set(160, 2.0, -3.88); PR.add(SLIDE);
const CLICKER = merged([rbox(.03, .1, .02, 0, 0, 0, '#1d1f24', .3), cyl(.006, .006, .004, 0, .03, .011, '#ff2a2a', 8).rotateX(Math.PI / 2)]); scene.add(CLICKER);
const SPARKS = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.03, 0), GLOW('#fff0a0', 3)); m.visible = false; PR.add(m); return m; });
{ const P_ = [...room(160, 8, 8, '#e8eef4', '#dde4ec', ['#8a8f98', '#7e848e', '#949aa4', '#858b95'])];
  P_.push(rbox(3.4, 2.0, .05, 160, 2.0, -3.92, '#1d1f24', .03), box(3.6, .1, .12, 160, 3.06, -3.9, '#2a2d34'));
  P_.push(...deskTable(160, -.6, 2.4, 1.0, '#e8e4dc', '#2a2d34'), ...chairAt(159.3, .2, Math.PI), ...chairAt(160.7, .2, Math.PI), ...chairAt(158.4, -.6, Math.PI / 2), ...mug(159.4, .775, -.3), ...mug(160.6, .775, -.35, '#2a5a8a'), ...bottle(160.0, .775, -.7));
  P_.push(rbox(.3, .12, .3, 160, 3.3, -.6, '#e8e4dc', .1), cyl(.04, .04, .04, 160, 3.24, -.47, '#1d2330', 10).rotateX(0));
  P_.push(...plant(156.6, 0, -3.4, 1.4, '#e6e0d0', 61), ...plant(163.4, 0, -3.4, 1.2, '#2a2d34', 62));
  PR.add(merged(P_));
  framed(PR, ARTTX[3], .6, .78, 163.92, 1.9, -1.0, -Math.PI / 2, '#d9a33a'); windowOn(PR, WINTX2, 1.8, 1.5, 156.08, 1.9, -1.2, Math.PI / 2);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.6, 4, 1, true).rotateX(-Math.PI / 2).rotateZ(Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#fff6d0', transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(160, 2.6, -2.2); PR.add(beam);
}

// —————————————————— WARKOP (x 200): the roadside coffee stall at night ——————————————————
const WK = set('wk');
const LAPTX = ctex(900, 560, (c, w, h, k) => { c.fillStyle = '#e8eaee'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a3f4a'; c.fillRect(0, 0, w, 64); c.fillStyle = '#c41c24'; c.beginPath(); c.roundRect(24, 14, 36, 36, 6); c.fill();
  ctr(c, 'CV_Doom_final_revisi7.pdf', w / 2 + 20, 34, 36, '#ffffff', 760, 'Quicksand');
  c.fillStyle = '#ffffff'; c.fillRect(170, 90, 560, 470); c.fillStyle = '#244a2a'; c.fillRect(200, 120, 90, 110); c.fillStyle = '#9aa0a8'; c.beginPath(); c.roundRect(215, 130, 60, 80, 14); c.fill();
  c.fillStyle = 'rgba(30,30,40,.7)'; c.fillRect(320, 130, 300, 26); c.fillStyle = 'rgba(30,30,40,.35)'; const n = 6 + (+k || 0); for (let l = 0; l < n; l++) c.fillRect(200, 260 + l * 30, 480 - 70 * hash(l, 2), 12);
  if ((+k || 0) % 2) { c.fillStyle = '#1d2330'; c.fillRect(200 + 480 - 70 * hash(n - 1, 2), 254 + (n - 1) * 30, 4, 24); } });
const LAP = new THREE.Group(); WK.add(LAP);
const WSCR = plane(.42, .261, new THREE.MeshBasicMaterial({ map: LAPTX.tex, toneMapped: false }));
{ LAP.add(merged([rbox(.44, .02, .3, 0, .01, 0, '#9aa0a8', .3), paint(new THREE.BoxGeometry(.44, .28, .012).translate(0, .14, 0).rotateX(-.25).translate(0, .02, -.15), '#8a9098'), box(.38, .004, .14, 0, .022, .03, '#2a2d34')]));
  WSCR.position.set(0, .02 + .14 * Math.cos(.25), -.15 - .14 * Math.sin(.25) + .008); WSCR.rotation.x = -.25; LAP.add(WSCR); }
const KOPI = new THREE.Group(); WK.add(KOPI);
{ KOPI.add(merged([lathe([[0, 0], [.03, 0], [.036, .1], [0, .1]], 10, '#3a1e10'), cyl(.034, .034, .002, 0, .088, 0, '#2a140a', 10), lathe([[.031, 0], [.04, .11], [.041, .11], [.032, 0]], 12, '#e8f0f0'), cyl(.05, .05, .008, 0, .004, 0, '#f4f2ec', 14)])); }
const PENCIL = merged([cyl(.004, .004, .17, 0, 0, 0, '#ffd23a', 6).rotateZ(Math.PI / 2), paint(new THREE.ConeGeometry(.004, .016, 6).rotateZ(-Math.PI / 2).translate(.093, 0, 0), '#e8c8a0'), cyl(.0042, .0042, .012, -.09, 0, 0, '#c8506a', 6).rotateZ(Math.PI / 2)]); scene.add(PENCIL);
const STEAM = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .2, depthWrite: false })); m.visible = false; WK.add(m); return m; });
{ const P_ = [box(14, .1, 10, 200, -.05, 0, '#3a3a40')];
  for (let i = 0; i < 10; i++) P_.push(box(1.3, .012, 9, 194 + i * 1.3, .001, 0, i % 2 ? '#424248' : '#38383e'));
  // the stall: counter, shelves of jars, a striped tarp roof on poles, hanging sachet strips, string lights
  P_.push(rbox(3.2, .95, .6, 200, .48, -2.4, '#7a5232', .03), rbox(3.3, .05, .7, 200, .97, -2.4, '#a8774a', .05), box(3.2, 1.9, .1, 200, 1.9, -3.0, '#5a3a24'));
  for (const sY of [1.45, 1.95]) P_.push(box(2.8, .04, .3, 200, sY, -2.85, '#a8774a'));
  for (let i = 0; i < 14; i++) P_.push(lathe([[0, 0], [.06, 0], [.06, .16], [.04, .2], [0, .2]], 10, i % 3 ? '#e8f0f0' : '#f4e8c8').translate(198.8 + (i % 7) * .4, i < 7 ? 1.47 : 1.97, -2.85));
  for (let i = 0; i < 9; i++) { const x = 198.7 + i * .32; for (let j = 0; j < 6; j++) P_.push(box(.1, .13, .01, x, 2.6 - j * .14, -2.06, ['#c41c24', '#2a2018', '#d9a33a', '#2a5a8a', '#3a8a6a'][(i + j) % 5])); }
  for (const [x, z] of [[198.3, -2.1], [201.7, -2.1], [198.3, .6], [201.7, .6]]) P_.push(cyl(.035, .035, 2.8, x, 1.4, z, '#8a8f98', 6));
  for (let i = 0; i < 8; i++) P_.push(paint(new THREE.BoxGeometry(.44, .03, 3.2).rotateX(-.12).translate(198.2 + i * .45, 2.88, -.75), i % 2 ? '#2a6aa8' : '#f4f2ec'));
  // the bench and the low table in front of the counter, plastic stools, a kettle and a stove
  P_.push(rbox(2.0, .05, .35, 200, .45, -.45, '#a8774a', .05), ...[-.85, .85].flatMap(dx => [box(.05, .43, .3, 200 + dx, .22, -.45, '#5a3a24')]));
  P_.push(...deskTable(200, .35, 1.2, .55, '#c8a070', '#5a3a24', .55));
  for (const [x, z, col] of [[198.4, .9, '#c41c24'], [201.6, 1.0, '#2a6aa8']]) P_.push(cyl(.15, .12, .42, x, .21, z, col, 12), cyl(.16, .16, .03, x, .43, z, col, 12));
  P_.push(cyl(.12, .14, .2, 201.2, 1.09, -2.45, '#8a8f98', 12), cyl(.05, .05, .03, 201.2, 1.21, -2.45, '#2a2d34', 8), tube([V(201.32, 1.12, -2.45), V(201.42, 1.18, -2.45), V(201.46, 1.22, -2.42)], .012, '#8a8f98', 6, 4));
  P_.push(...plant(203.0, 0, -2.4, 1.3, '#c8a070', 71), rbox(.9, .5, .5, 196.8, .25, -2.2, '#2a6aa8', .1));
  WK.add(merged(P_));
  windowOn(WK, NIGHTTX, 9, 4.2, 200, 2.4, -5.5, 0, 1.0);
  const bulbs = []; for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 6), BULB); b.position.set(198.35 + i * .3, 2.62 - .08 * Math.sin(i / 11 * Math.PI), .58); WK.add(b); bulbs.push(b); }
  WK.add(merged([tube(Array.from({ length: 12 }, (_, i) => V(198.35 + i * .3, 2.66 - .08 * Math.sin(i / 11 * Math.PI), .58)), .005, '#1a1a1a', 40, 3)]));
  const lamp = new THREE.PointLight('#ffc070', 6, 7, 2); lamp.position.set(200, 2.4, -1.2); WK.add(lamp);
}

const SET_OF = { hook: 'hq', poster: 'of', test: 'th', intv: 'iv', certs: 'iv', hulk: 'iv', strange: 'iv', thor: 'iv', intern: 'pr', org: 'pr', cap: 'hq', doomin: 'hq', cv: 'hq', hrd: 'of', dtest: 'th', warkop: 'wk', close: 'of' };
const isHookOffice = (t, id) => id === 'hook' && t >= T.hush1;
const setOf = (t, id) => isHookOffice(t, id) ? 'of' : SET_OF[id];

// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//          zenith     horizon    hemi sky   hemi gnd   hemiI keyCol     keyI  key dir         rimCol     rimI
const LIT = {
  hq: ['#0c1420', '#1a2434', '#d8e6ff', '#4a5260', 1.6, '#fff0dc', 2.1, [.4, 1, .8], '#7ac8ff', .8],
  office: ['#1a1410', '#2a2018', '#ffeed8', '#6a5040', 1.8, '#ffe2b8', 2.2, [-.4, 1, .8], '#7ac8ff', .5],
  pres: ['#10141c', '#1a2030', '#e8f0ff', '#5a5e66', 1.6, '#fff0dc', 1.9, [.3, 1, .9], '#ff8ab0', .6],
  night: ['#060a18', '#141a30', '#8aa0d8', '#3a2a24', .9, '#ffc080', 2.0, [.3, 1, .9], '#5a7aff', 1.0],
};
const LIT_OF = { hq: 'hq', of: 'office', th: 'office', iv: 'office', pr: 'pres', wk: 'night' };
// the villain's CV: a brown folder with a label
const CVTX = ctex(256, 160, (c, w, h) => { c.fillStyle = '#f4f0e4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d2330'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16); ctr(c, 'CV', w / 2, h / 2 + 6, 110, '#1d2330'); });
const CVF = new THREE.Group(); scene.add(CVF);
{ CVF.add(merged([rbox(.32, .24, .025, 0, 0, 0, '#b8894a', .05), box(.3, .22, .02, .005, .006, -.004, '#f4f0e4')], VCS)); const lb = plane(.13, .081, new THREE.MeshBasicMaterial({ map: CVTX.tex, color: '#e8e8e8' })); lb.position.set(0, .02, .0135); CVF.add(lb); CVF.label = lb; CVF.visible = false; }
const SHIELD_MAT = SHIELD.children[0].material;

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const LINEUP = [[DP, -54], [SPI, -36], [THOR, -18], [CAP, 0], [STR, 18], [BP, 36], [HULK, 54]].map(([P, d]) => { const a = d * DEG; return { P, pos: V(3.1 + 2.6 * Math.sin(a), 0, -4.9 + 2.6 * Math.cos(a)) }; });
const DOORC = V(3.1, 0, -4.9);
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u);
  switch (id) {
    case 'hook': if (t < T.hush1) { const k = eio(seg(t, 0, T.hush1)); look(V(lerp(.0, -.15, k), lerp(1.9, 1.8, k), lerp(2.6, 2.1, k)), V(-.1, 1.2, -2.6), 52, .1); }
      else { const k = eio(seg(t, T.hush1, sh.t1)); look(V(lerp(40.3, 40.2, k), 1.22, lerp(.95, .7, k)), V(40.0, 1.05, -1.15), 46, .12); } break;
    case 'poster': look(V(40, 1.21, 1.08), V(40, 1.2, -1), 40, .35, .3); break;
    case 'test': if (t < T.pohon) look(V(lerp(80.1, 79.9, e), 1.45, lerp(1.4, 1.0, e)), V(79.4, 1.0, -1.3), 50, .12);
      else { const k = eio(seg(t, T.pohon, sh.t1)); look(V(lerp(79.75, 79.65, k), lerp(1.3, 1.22, k), lerp(.3, .15, k)), V(79.4, .86, -.62), 44, .15); } break;
    case 'intv': look(V(lerp(120.4, 120.3, e), 1.5, lerp(1.5, 1.2, e)), V(120.0, 1.22, -1.9), 48, .12); break;
    case 'certs': { const f = t < T.sertif ? 2.55 : 1.0; look(V(lerp(120.55, 120.5, e), 1.12, lerp(.35, .25, e)), V(120.05, 1.0, -1.6), 46, .14, f); break; }
    case 'hulk': look(V(lerp(120.35, 120.3, e), 1.75, lerp(1.7, 1.5, e)), V(120.0, 1.35, -1.9), 52, .1); break;
    case 'strange': case 'thor': look(V(lerp(120.3, 120.25, e), 1.55, lerp(1.15, .95, e)), V(120.0, 1.3, -1.85), 48, .12); break;
    case 'intern': look(V(lerp(161.4, 161.2, e), 1.6, lerp(.4, .1, e)), V(159.2, 1.45, -2.9), 50, .1); break;
    case 'org': { const k = eio(seg(t, T.intern - .6, T.intern + .1)); look(V(160, lerp(2.3, 1.75, k), -.8), V(160, lerp(2.45, 1.6, k), -3.88), 50); break; }
    case 'cap': look(V(lerp(2.55, 2.45, e), 1.78, lerp(.85, .65, e)), V(2.05, 1.72, -1.5), 50, .12); break;
    case 'doomin': if (t < T.siap) { const k = eio(seg(t, sh.t0, T.siap)); look(V(lerp(3.3, 3.2, k), lerp(1.3, 1.2, k), lerp(1.2, .4, k)), V(3.1, 1.4, -4.9), 50, .06); }
      else { const k = eio(seg(t, T.siap, sh.t1)); look(V(3.1, lerp(.75, .7, k), lerp(-4.35, -4.45, k)), V(3.1, 1.45, -2.0), 64, .05); } break;
    case 'cv': if (t < T.cv) look(V(lerp(3.75, 3.65, e), 1.6, lerp(-3.3, -3.5, e)), V(3.1, 1.4, -5.7), 50, .08);
      else { const k = eo(seg(t, T.cv, T.cv + .25)); look(V(lerp(3.65, 3.2, k), lerp(1.6, 1.45, k), lerp(-3.5, -4.15, k)), V(3.1, lerp(1.4, 1.4, k), -5.5), lerp(50, 44, k), .1); } break;
    case 'hrd': look(V(lerp(40.8, 40.7, e), 1.55, lerp(1.35, 1.15, e)), V(40.05, 1.15, -.7), 48, .12); break;
    case 'dtest': if (t < T.gagal) look(V(lerp(79.95, 79.8, e), 1.35, lerp(1.0, .75, e)), V(79.4, 1.05, -.9), 48, .12);
      else look(V(lerp(79.85, 79.8, u), 1.35, .7), V(79.4, 1.05, -.9), 48, .12); break;
    case 'warkop': if (t < 113.6 || t >= 118.5) { const k = eio(seg(t, t < 113.6 ? sh.t0 : 118.5, t < 113.6 ? 113.6 : sh.t1)); look(V(lerp(200.7, 200.5, k), lerp(1.15, 1.25, k), lerp(2.2, 2.6, k)), V(200.0, .95, -.5), 46, .1); }
      else { const k = eio(seg(t, 113.6, 118.5)); look(V(lerp(200.32, 200.28, k), 1.32, lerp(-.92, -.86, k)), V(200.0, .72, .42), 40, .14); } break;
    case 'close': { const k = eio(seg(t, sh.t0, sh.t1)); look(V(lerp(40.3, 40.5, k), lerp(1.22, 1.3, k), lerp(.95, .55, k)), V(lerp(40.0, 40.4, k), lerp(1.05, .95, k), -1.0), 46, .12); break; }
    default: look(V(0, 1.5, 3), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
const at0 = V();
function placeAll(t, sh) {
  for (const P of PEOPLE) P.g.visible = false;
  const id = sh.id, so = setOf(t, id), u = seg(t, sh.t0, sh.t1);
  for (const k in SETS) SETS[k].visible = so === k;
  for (const o of [PHONE, DIPLOMA, LETTER, SWEAT, CVF, PENCIL, CLICKER, SHIELD]) o.visible = false;
  PHONE.hand.visible = false; PHONE.screen.visible = true; HAMMER.visible = true;
  HULK.g.scale.setScalar(1); SMOKE.forEach(m => m.visible = false); MAGIC.forEach(m => m.visible = false); SPARKS.forEach(m => m.visible = false); STEAM.forEach(m => m.visible = false);
  DOORL.rotation.y = 0; DOORR.rotation.y = 0; SILH.material.opacity = 0; FROST.emissiveIntensity = 0; DOORLIGHT.intensity = 0;
  CALFLIP.rotation.x = 0; CALFLIP.visible = true; CALTX.set('a'); DTREE.visible = false; SPIPAPER.visible = false; BINDER.visible = false; TINY.visible = false; CCHAIR.visible = true;
  ALERTTX.set(id === 'cap' ? 'near' : 'far'); ALERT.material.color.set('#ffffff').multiplyScalar(.85 + .25 * Math.max(0, Math.sin(t * 7)));
  SHIELD_MAT.color.set('#ffffff'); STACK.scale.set(1, 1, 1);
  // —— HQ: two heroes at a table built for eight ——
  if (id === 'hook' && t < T.hush1) {
    const turn = ss(seg(t, T.scratch, T.scratch + .2));
    const seat = i => { const a = i / 8 * TAU + .2; return [V(-.6 + Math.sin(a) * 2.75, 0, -1.4 + Math.cos(a) * 1.4), a + Math.PI]; };
    { const [p, h] = seat(3); sit(CAP, p, h, { hands: HT.table, look: { yaw: lerp(.35, -.55, turn), pitch: lerp(-.15, .02, turn) }, face: { brow: -.4 + .8 * turn, wide: turn > .5 } }); }
    { const [p, h] = seat(4); sit(THOR, p, h, { hands: HT.chin, look: { yaw: lerp(-.3, .5, turn), pitch: -.05 }, face: { half: turn < .5, wide: turn > .5 } }); }
  }
  // —— HRD office ——
  const hrdDesk = (o = {}) => sit(HRD, V(40, 0, -1.55), 0, { hands: { L: { p: V(.1, 1.2, .45 + .008 * Math.sin(t * 19)), pole: V(1, -.3, -.4) }, R: { p: V(-.22, 1.2, .5 + .008 * Math.sin(t * 23)), pole: V(-1, -.3, -.4) } }, ...o });
  if (isHookOffice(t, id)) { const up = ss(seg(t, T.hrd - .25, T.hrd + .1)); hrdDesk({ look: { pitch: lerp(.35, -.02, up), yaw: lerp(-.25, 0, up) }, face: { smirk: .85 * up, half: up < .5, wide: false } }); }
  if (id === 'poster') { hrdDesk({ look: { pitch: .3 } });
    PHONE.visible = true; PHONE.hand.visible = true; PHONE.position.set(40 + .004 * Math.sin(t * .9), 1.215 + .003 * Math.sin(t * 1.3), .7); PHONE.rotation.set(-.04 + .015 * Math.sin(t * .7), .03 * Math.sin(t * .5), .02 * Math.sin(t * .6));
    POSTTX.set(String(t >= T.multi ? 3 : t >= T.req10 ? 2 : t >= T.req25 ? 1 : 0)); }
  if (id === 'hrd') {
    hrdDesk({ hands: t > T.hrdAsk ? { L: { p: V(.12, 1.25, .45), pole: V(1, -.3, -.4) }, R: { p: V(-.12, 1.25, .45), pole: V(-1, -.3, -.4) } } : HT.table, lean: t > T.hrdAsk ? .12 : 0, look: { pitch: .02, yaw: .05 }, face: { smirk: .85, open: talk(t, t > 94.08 && t < 99.8) } });
    sit(DOOM, V(40.05, 0, .22), Math.PI, { hands: HT.table, look: { pitch: .05, yaw: .1 * Math.sin(t * .8) } });
    CVF.visible = true; CVF.position.set(40.1, .79, -.62); CVF.rotation.set(-Math.PI / 2, 0, .15);
  }
  if (id === 'close') { STACK.scale.set(1, 2.3, 1); SHIELD.visible = true; SHIELD.position.set(42.3, .3, -3.25); SHIELD.rotation.set(-.25, 0, .1); SHIELD_MAT.color.set('#9a9a90'); }
  // —— psikotes hall ——
  const hallCrew = () => {
    const crew = [[S[0], 78.2, 2], [S[2], 80.6, 2], [S[5], 81.8, 2], [CW[0], 78.2, 1], [CW[2], 80.6, 1], [STAFF, 81.8, 1], [S[3], 78.2, 0], [S[4], 79.4, 0], [S[7], 81.8, 0]];
    crew.forEach(([P, x, r], i) => sit(P, V(x, 0, -3.0 + r * 1.35 - .45), 0, { hands: { L: HT.table.L, R: { p: V(-.1 + .02 * Math.sin(t * 9 + i), 1.2, .38 + .02 * Math.sin(t * 7 + i)), pole: V(-1, -.3, -.4) } }, look: { pitch: .4, yaw: .1 * Math.sin(i) }, face: { half: true } }));
  };
  if (id === 'test') {
    hallCrew();
    const conf = t > T.pohon ? ss(seg(t, T.pohon + .1, T.pohon + .4)) : 0;
    sit(SPI, V(79.4, 0, -.75), 0, { hands: conf > 0 ? { L: { p: V(.12, 1.86, .05 + .03 * Math.sin(t * 14)), pole: V(1, .2, 0) }, R: { p: V(-.08, 1.2, .4), pole: V(-1, -.3, -.4) } } : { L: HT.table.L, R: { p: V(-.06 + .03 * Math.sin(t * 8), 1.2, .38 + .02 * Math.sin(t * 11)), pole: V(-1, -.3, -.4) } },
      look: { pitch: lerp(.4, .15, conf), roll: .25 * conf, yaw: -.15 * conf } });
    const peek = ss(seg(t, T.cheat - .3, T.cheat + .3)) * (1 - ss(seg(t, T.pohon - .2, T.pohon + .3)) * .4);
    pose(DP, { pos: V(79.4 - .12 * peek, 0, -2.1 + .25 * peek), head: 0, ...SEAT, drop: lerp(.44, .2, peek), lean: .45 * peek, hands: HT.table, look: { pitch: lerp(.3, .55, peek), yaw: -.3 * peek } });
    SPIPAPER.visible = true; SPIPAPER.position.set(79.4, .749, -.4); TREETX2.set(t > T.pohon - .5 ? 'spi' : 'blank');
  }
  if (id === 'dtest') {
    const mg = t > T.sihir ? 1 : 0, grow = eo(seg(t, T.sihir + .2, T.sihir + 1.2));
    sit(DOOM, V(79.4, 0, -.75), 0, { hands: { L: HT.table.L, R: mg ? { p: V(-.05, 1.35 + .05 * Math.sin(t * 5), .42), pole: V(-1, -.3, -.2) } : { p: V(-.06 + .02 * Math.sin(t * 3), 1.2, .38), pole: V(-1, -.3, -.4) } }, look: { pitch: .35 + (t > T.gagal ? -.15 : 0), yaw: t > T.gagal ? .2 : 0 } });
    SPIPAPER.visible = true; SPIPAPER.position.set(79.4, .749, -.4); TREETX2.set('doom');
    if (grow > 0) { DTREE.visible = true; DTREE.position.set(79.42, .75, -.42); DTREE.scale.setScalar(Math.max(.01, grow * 1.1 - .1 * Math.sin(Math.PI * grow))); DTREE.rotation.y = t * .4; }
    if (t > T.sihir && t < T.gagal + 2) MAGIC.forEach((m, i) => { const k = (t * .8 + i / MAGIC.length) % 1, a = i * 2.4 + t * 3; m.visible = true; m.position.set(79.42 + Math.cos(a) * (.12 - .08 * k), .78 + k * .45, -.42 + Math.sin(a) * (.12 - .08 * k)); m.scale.setScalar(1 - k); });
  }
  // —— interview room ——
  const panel = (o = {}) => { sit(HRD, V(119.45, 0, -.2), Math.PI, { look: { pitch: .05 }, face: { smirk: .5 }, ...o.hrd }); sit(S[1], V(120.55, 0, -.2), Math.PI, { look: { pitch: .05 }, ...o.user }); };
  if (id === 'intv') {
    const ask = t > T.ask - .2 && t < T.ask + 2.8;
    panel({ user: { hands: ask ? { R: HT.table.R, L: { p: V(.2, 1.3 + .04 * Math.sin(t * 6), .5), pole: V(1, -.4, -.2) } } : HT.table, face: { open: talk(t, ask) } } });
    const awk = t > T.punch9 ? ss(seg(t, T.punch9, T.punch9 + .3)) : 0;
    sit(SPI, V(120, 0, -1.82), 0, { hands: awk ? { L: { p: V(.1, 1.86, .05), pole: V(1, .2, 0) }, R: HT.lap.R } : HT.lap, look: { pitch: .0, roll: .3 * awk, yaw: -.1 * awk } });
    if (awk) { SWEAT.visible = true; SPI.g.updateMatrixWorld(true); SWEAT.position.copy(SPI.neck.localToWorld(V(-.13, .24 - .06 * ((t - T.punch9) % 1.2), .06))); }
  }
  if (id === 'certs') {
    panel({ user: { hands: { L: { p: V(.15, 1.22, .5), pole: V(1, -.3, -.4) }, R: HT.table.R } } });
    const sh_ = t > 37.3 && t < 39.6 ? 1 : 0;   // the super-power demo nobody watches
    sit(SPI, V(120, 0, -1.82), 0, { hands: sh_ ? { L: { p: V(.35, 1.75, .45), pole: V(1, -.2, 0) }, R: HT.lap.R } : HT.lap, look: { pitch: -.05 } });
    const land = t >= T.sertif ? 0 : 1 - ss(seg(t, T.sertif - .22, T.sertif));
    BINDER.visible = t > T.sertif - .25; BINDER.position.set(120.15, .775 + .5 * land * land, -.82); BINDER.rotation.set(0, .12, 0);
  }
  if (id === 'hulk') {
    panel({ hrd: { look: { pitch: -.15 }, face: { smirk: .4 } }, user: { look: { pitch: -.15 } } });
    CCHAIR.visible = false; TINY.visible = true; TINY.position.set(120, 0, -1.95);
    const cr = t > 42.4 ? Math.exp(-(t - 42.4) * 4) * Math.sin((t - 42.4) * 30) : 0;
    HULK.g.scale.setScalar(HULK_S);
    pose(HULK, { pos: V(120, -.02 - .02 * Math.abs(cr), -1.98), head: 0, drop: .62, roll: .03 * cr, feet: { L: V(.22, .3, .55), R: V(-.22, .3, .55) }, hands: { L: { p: V(.22, 1.0, .5), pole: V(1, 0, 0) }, R: { p: V(-.22, 1.0, .5), pole: V(-1, 0, 0) } }, look: { pitch: -.05 }, face: { brow: -.5, smirk: .1 } });
  }
  if (id === 'strange') {
    panel({ user: { look: { pitch: .1, yaw: .2 } } });
    sit(STR, V(120, 0, -1.82), 0, { hands: { L: { p: V(.19, 1.42, .42), pole: V(1, -.5, 0) }, R: { p: V(-.19, 1.42, .42), pole: V(-1, -.5, 0) } }, look: { pitch: -.05 }, face: { smirk: t < T.stampStrange ? .5 : 0, brow: t < T.stampStrange ? .3 : -.4 } });
    DIPLOMA.visible = true; DIPLOMA.position.set(120, .99, -1.38); DIPLOMA.rotation.set(-.08, 0, 0);
  }
  if (id === 'thor') {
    panel({ user: { look: { pitch: .1, yaw: .15 } } });
    sit(THOR, V(120, 0, -1.82), 0, { hands: { L: { p: V(.16, 1.45, .42), pole: V(1, -.5, 0) }, R: HT.table.R }, look: { pitch: -.05 }, face: { smirk: t < T.stampThor ? .6 : 0, wide: t > T.stampThor + .1 } });
    LETTER.visible = true; LETTER.position.set(120.1, 1.03, -1.38); LETTER.rotation.set(-.1, 0, -.08);
  }
  // —— presentation room ——
  if (id === 'intern' || id === 'org') {
    const pt = t > 58.2 ? .5 + .5 * Math.sin(t * 1.9) : 0;
    pose(NEPH, { pos: V(158.65, 0, -3.0), head: .35, hands: { R: { p: V(-.35, 1.45 + .25 * pt, .3), pole: V(-1, -.4, 0) }, L: { p: V(.4, 1.55 + .15 * Math.sin(t * 2.3), .35), pole: V(1, -.4, 0) } }, look: { yaw: .3 * Math.sin(t * .9), pitch: -.05 }, face: { smirk: .9, open: talk(t, t > 58.2 && t < 64.8) } });
    sit(THOR, V(159.3, 0, .2), Math.PI, { hands: HT.chin, look: { pitch: .1, yaw: .2 }, face: { half: true } });
    sit(BP, V(160.7, 0, .2), Math.PI, { hands: HT.cross, look: { pitch: .05, yaw: -.25 } });
    holdAt(CLICKER, NEPH, 'R', V(0, -.02, .02));
    SLIDETX.set(id === 'org' ? (t >= T.intern ? 'intern' : 'org') : t >= T.ppt ? 'ppt' : t >= T.excel ? 'excel' : 'title');
    if (id === 'intern' && t > T.nephew - .1 && t < T.nephew + 1.6) SPARKS.forEach((m, i) => { const k = (t - T.nephew + .1) / 1.7, a = i * 2.4; m.visible = true; m.position.set(158.65 + Math.cos(a) * (.3 + .4 * k), 1.0 + (i % 5) * .25 + .3 * k, -3.0 + Math.sin(a) * (.3 + .4 * k)); m.rotation.set(t * 3, t * 2, 0); m.scale.setScalar(1 - k); });
  }
  // —— HQ: Cap on the phone ——
  if (id === 'cap') {
    const pan = t > T.panik - .1 && t < T.send - .6 ? 1 : 0;
    pose(CAP, { pos: V(2.1, 0, -1.55), head: .35, hands: pan ? HT.head : { R: { p: V(-.12, 1.32, .3), pole: V(-1, -.4, 0) }, L: { p: V(.08, 1.3, .28), pole: V(1, -.4, 0) } }, look: { pitch: pan ? -.05 : .4, yaw: pan ? .25 * Math.sin(t * 3) : 0 }, face: { brow: -.6, wide: pan > 0 || (t > T.reply && t < T.reply + 1.2) } });
    if (!pan) { PHONE.visible = true; holdAt(PHONE, CAP, 'R', V(.0, -.04, .03), [Math.PI / 2 + .25, 0, 0]); PHONE.screen.visible = true; }
    const fl = seg(t, T.cal, T.cal + .45); CALFLIP.rotation.x = -Math.PI * .95 * eo(fl); CALFLIP.visible = fl < 1; CALTX.set(t >= T.cal + .2 ? 'b' : 'a');
    SHIELD.visible = true; SHIELD.position.set(1.15, .72, -2.75); SHIELD.rotation.set(-1.2, 0, 0);
  }
  // —— HQ: the arrival ——
  if (id === 'doomin' || id === 'cv') {
    const open = id === 'cv' ? eo(seg(t, T.door, T.door + .7)) : 0;
    DOORL.rotation.y = 1.45 * open; DOORR.rotation.y = -1.45 * open;
    const app = id === 'doomin' ? ss(seg(t, T.doomIn, T.siap)) : 1;
    SILH.material.opacity = .85 * app * (1 - open); SILH.scale.setScalar(.7 + .3 * app); FROST.emissiveIntensity = .9 * app * (1 - .6 * open); DOORLIGHT.intensity = 4 * app * (1 - .65 * open);
    if (t > T.doomIn) SMOKE.forEach((m, i) => { const k = ((t - T.doomIn) * .35 + i / SMOKE.length) % 1; m.visible = true; m.position.set(3.1 + (hash(i, 2) - .5) * 2.2 * (.5 + k), .06 + .12 * k, -4.75 + 1.4 * k); m.scale.setScalar(.08 + .14 * k); m.material.opacity = .55 * (1 - k); });
    const ready = id === 'cv' || t > T.siap - .3;
    LINEUP.forEach(({ P, pos }, i) => {
      const h = headTo(pos, DOORC), crouch = ready ? .12 : 0, sway = .02 * Math.sin(t * 2 + i);
      const hand = { [CAP.g.uuid]: { R: { p: V(-.3, 1.2, .2), pole: V(-1, 0, 0) }, L: { p: V(.25, 1.35, .4), pole: V(1, -.3, 0) } }, [THOR.g.uuid]: ready ? HT.up : HT.hips, [HULK.g.uuid]: { L: { p: V(.45, 1.1, .3), pole: V(1, -.4, 0) }, R: { p: V(-.45, 1.1, .3), pole: V(-1, -.4, 0) } },
        [SPI.g.uuid]: { L: { p: V(.3, 1.3, .45), pole: V(1, -.3, 0) }, R: { p: V(-.3, 1.0, .35), pole: V(-1, -.3, 0) } }, [STR.g.uuid]: { L: { p: V(.3, 1.4, .4), pole: V(1, -.4, 0) }, R: { p: V(-.3, 1.4, .4), pole: V(-1, -.4, 0) } },
        [BP.g.uuid]: { L: { p: V(.32, 1.25, .35), pole: V(1, -.3, 0) }, R: { p: V(-.32, 1.25, .35), pole: V(-1, -.3, 0) } }, [DP.g.uuid]: { L: { p: V(.25, 1.6, -.1), pole: V(1, 0, 0) }, R: { p: V(-.25, 1.6, -.1), pole: V(-1, 0, 0) } } }[P.g.uuid];
      const jaw = id === 'cv' && t > T.cv - .4;
      pose(P, { pos: pos.clone().add(V(0, 0, sway)), head: h, drop: crouch * (P === SPI ? 2.4 : 1), lean: P === SPI && ready ? .35 : 0, hands: jaw && P !== HULK ? HT.lap : hand, feet: ready ? { L: V(.2, 0, .12), R: V(-.2, 0, -.12) } : null, look: { pitch: -.05, yaw: id === 'doomin' && t < T.siap && P === CAP ? .5 : 0 }, face: { brow: -.7, open: jaw ? .5 : 0, wide: jaw } });
      if (P === HULK) HULK.g.scale.setScalar(HULK_S);
    });
    SHIELD.visible = true; holdAt(SHIELD, CAP, 'L', V(0, .05, .08), [0, Math.PI / 2, 0]);
    if (id === 'cv') { pose(DOOM, { pos: V(3.1, 0, -5.75), head: 0, hands: { L: { p: V(.14, 1.32, .45), pole: V(1, -.3, 0) }, R: { p: V(-.14, 1.32, .45), pole: V(-1, -.3, 0) } }, look: { pitch: .05 } });
      CVF.visible = true; CVF.position.set(3.1, 1.32, -5.28); CVF.rotation.set(-.15, 0, 0); }
  }
  // —— warkop ——
  if (id === 'warkop') {
    const typ = t > T.revisi - .6 ? 1 : .4;
    sit(DOOM, V(200, 0, -.45), 0, { hands: { L: { p: V(.12, 1.2 - .44 + .44 + .012 * Math.sin(t * 21) * typ, .62), pole: V(1, -.3, -.4) }, R: { p: V(-.12, 1.2 + .012 * Math.sin(t * 17 + 1) * typ, .62), pole: V(-1, -.3, -.4) } }, look: { pitch: .42 } });
    LAP.position.set(200, .575, .38); LAP.rotation.y = Math.PI;
    LAPTX.set(String(Math.min(9, Math.floor(Math.max(0, t - 112) * 1.2)) % 10));
    KOPI.position.set(200.42, .575, .45); PENCIL.visible = true; PENCIL.position.set(199.66, .58, .5); PENCIL.rotation.set(0, .6, 0);
    STEAM.forEach((m, i) => { const k = (t * .3 + i / STEAM.length) % 1; m.visible = true; m.position.set(200.42 + .02 * Math.sin(t + i), .7 + k * .3, .45); m.scale.setScalar(.012 + .025 * k); m.material.opacity = .14 * (1 - k); });
  }
}

const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const SUB_FONT = '600 46px Quicksand', SUB_Y = H - 430, SUB_MAX = W - 200;
function wrap(text) {
  g.font = SUB_FONT; if (g.measureText(text).width <= SUB_MAX) return [text];
  const w = text.split(' '); let best = [text], bw = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (m < bw) { bw = m; best = [a, b]; } }
  if (bw > SUB_MAX) { const n = w.length; let b3 = best, s3 = 1e9; for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) { const L = [w.slice(0, i), w.slice(i, j), w.slice(j)].map(x => x.join(' ')); const m = Math.max(...L.map(x => g.measureText(x).width)); if (m < s3) { s3 = m; b3 = L; } } return b3; }
  return best;
}
const shown = {};
function tag(t, id, text, cx, y, t0, t1, o = {}) {
  if (t < t0 || t >= t1) return;
  const size = o.size || 54, track = o.track ?? 6, stag = o.stagger ?? .03;
  g.save(); g.font = `600 ${size}px "Josefin Sans"`; g.textBaseline = 'alphabetic';
  const ws = [...text].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + track * (text.length - 1);
  const x = o.align === 'left' ? cx : cx - tot / 2;
  const al = 1 - ss(seg(t, t1 - .2, t1));
  g.globalAlpha = al;
  if (o.plate) { g.save(); g.fillStyle = o.plate; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 18; const pw = (tot + 60) * ss(seg(t, t0, t0 + .25)); g.beginPath(); g.roundRect(x - 30, y - size * 1.02, pw, size * 1.36, 10); g.fill(); g.restore(); }
  g.save(); g.beginPath(); g.rect(x - 20, y - size * 1.8, tot + 40, size * 2.1); g.clip();
  let cx2 = x;
  [...text].forEach((ch, i) => {
    const s = t - (t0 + .06 + i * stag);
    if (s >= 0) { const off = s < .22 ? size * 1.4 * Math.pow(1 - s / .22, 2) : -Math.sin((s - .22) * 14) * Math.exp(-(s - .22) * 8) * size * .15;
      g.shadowColor = 'rgba(10,10,25,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = o.color || '#ffffff'; g.fillText(ch, cx2, y + off); }
    cx2 += ws[i] + track;
  });
  g.restore(); g.restore();
  if (t >= t0 + .06 + (text.length - 1) * stag + .22 && al > .99) shown[id] = { text: o.report || text, box: [x, y - size, x + tot, y + 14] };
  return [x, y - size, x + tot, y + 14];
}
function stampTag(t, id, text, cx, cy, t0, t1, o = {}) {   // a rubber stamp that slams onto the screen
  if (t < t0 || t >= t1) return;
  const size = o.size || 84, col = o.color || '#d61f2a', rot = o.rot ?? -.1;
  const s = t - t0, sc = s < .12 ? lerp(2.4, 1, ei(s / .12)) : 1 + .04 * Math.exp(-(s - .12) * 14) * Math.sin((s - .12) * 40);
  const al = Math.min(1, s / .06) * (1 - ss(seg(t, t1 - .2, t1)));
  g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sc, sc); g.globalAlpha = al;
  g.font = `600 ${size}px "Josefin Sans"`; const tw = g.measureText(text).width, bw = tw + 70, bh = size * 1.45;
  g.fillStyle = 'rgba(255,252,244,.9)'; g.fillRect(-bw / 2, -bh / 2, bw, bh);
  g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(-bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16); g.lineWidth = 3; g.strokeRect(-bw / 2 + 22, -bh / 2 + 22, bw - 44, bh - 44);
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, size * .06);
  g.restore();
  if (s > .25 && al > .99) shown[id] = { text, box: [cx - tw / 2 - 35, cy - size * .75, cx + tw / 2 + 35, cy + size * .75] };
}
function rr(x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function folderIcon(x, y, s) {
  g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8;
  g.fillStyle = '#c9a24a'; g.beginPath(); g.moveTo(-s, -s * .55); g.lineTo(-s * .25, -s * .55); g.lineTo(-s * .1, -s * .35); g.lineTo(s, -s * .35); g.lineTo(s, s * .65); g.lineTo(-s, s * .65); g.closePath(); g.fill();
  g.shadowBlur = 0; g.fillStyle = '#e8c870'; g.fillRect(-s, -s * .2, s * 2, s * .85); g.fillStyle = '#c41c24'; g.fillRect(-s * .5, s * .05, s, s * .14); g.restore();
}
function glint(x, y, e, r = 70) {
  if (e <= 0 || e >= 1) return;
  g.save(); g.globalAlpha = Math.sin(Math.PI * e); g.translate(x, y); g.rotate(e * 1.2); g.fillStyle = '#fffbe8'; g.shadowColor = 'rgba(255,230,160,.9)'; g.shadowBlur = 20;
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * eo(e)); g.lineTo(5, 0); g.lineTo(-5, 0); g.closePath(); g.fill(); }
  g.restore();
}
function bubble(t, id, text, t0, x, y, w, mine, report = true) {   // chat bubble that pops in
  if (t < t0) return 0;
  const p = Math.min(1, pop(t, t0, .3)); g.save(); g.font = '600 40px Quicksand';
  const words = text.split(' '), lines = []; let cur = '';
  for (const wd of words) { const tr = cur ? cur + ' ' + wd : wd; if (g.measureText(tr).width > w - 60) { lines.push(cur); cur = wd; } else cur = tr; }
  lines.push(cur);
  const bh = 34 + lines.length * 52, bw = Math.max(...lines.map(s => g.measureText(s).width)) + 60, bx = mine ? x + w - bw : x;
  g.translate(bx + (mine ? bw : 0), y); g.scale(p, p); g.translate(-(bx + (mine ? bw : 0)), -y);
  rr(bx, y, bw, bh, 26, mine ? '#2f7af0' : '#eceff4');
  g.fillStyle = mine ? '#ffffff' : '#1d2330'; g.textBaseline = 'middle'; g.textAlign = 'left';
  lines.forEach((s, i) => g.fillText(s, bx + 30, y + 42 + i * 52));
  g.restore();
  if (report && t - t0 > .42) shown[id] = { text, box: [bx, y, bx + bw, y + bh] };
  return bh;
}
function orgBox(x, y, w, h, label, col, a = 1) {
  g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 10; rr(x - w / 2, y, w, h, 12, col); g.shadowBlur = 0;
  g.font = '600 30px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x, y + h / 2 + 2); g.restore();
}

const boxOf = (obj, w, h) => { obj.updateMatrixWorld(true); const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => toScreen(obj.localToWorld(V(x, y, 0))));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const onScreen = b => b[0] > -40 && b[1] > -40 && b[2] < W + 40 && b[3] < H + 40 && b[2] - b[0] > 60;
function hudBox(x, y, w, h, col, a) { g.save(); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 5; const c = 34;
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const px = x + sx * w, py = y + sy * h; g.beginPath(); g.moveTo(px + (sx ? -c : c), py); g.lineTo(px, py); g.lineTo(px, py + (sy ? -c : c)); g.stroke(); }
  g.restore(); }
function alertPlate(t, id, lines, cx, y, t0, t1, o = {}) {   // red HUD alert: the plate blinks, the text stays
  if (t < t0 || t >= t1) return;
  const p = Math.min(1, pop(t, t0, .25)), al = 1 - ss(seg(t, t1 - .2, t1)), blink = Math.sin((t - t0) * TAU * 2.2) > 0;
  g.save(); g.globalAlpha = al; g.font = `600 ${o.size || 58}px "Josefin Sans"`;
  const tw = Math.max(...lines.map(s => g.measureText(s).width)), lh = (o.size || 58) * 1.25, bw = tw + 90, bh = lines.length * lh + 50;
  g.translate(cx, y); g.scale(p, p);
  rr(-bw / 2, 0, bw, bh, 14, blink ? 'rgba(200,20,30,.9)' : 'rgba(110,8,16,.88)');
  g.strokeStyle = '#ff6a6a'; g.lineWidth = 4; g.strokeRect(-bw / 2 + 8, 8, bw - 16, bh - 16);
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(255,40,40,.8)'; g.shadowBlur = 16;
  lines.forEach((s, i) => g.fillText(s, 0, 25 + lh * (i + .5) + 2));
  g.restore();
  if (t - t0 > .3 && al > .99) shown[id] = { text: o.report || lines.join(' '), box: [cx - bw / 2, y, cx + bw / 2, y + bh] };
}

function amberPlate(t, id, lines, cx, y, t0, t1, o = {}) {   // amber "processing" notice with a spinner
  if (t < t0 || t >= t1) return;
  const p = Math.min(1, pop(t, t0, .25)), al = 1 - ss(seg(t, t1 - .2, t1)), size = o.size || 56;
  g.save(); g.globalAlpha = al; g.font = `600 ${size}px "Josefin Sans"`;
  const tw = Math.max(...lines.map(s => g.measureText(s).width)), lh = size * 1.25, bw = tw + 150, bh = lines.length * lh + 50;
  g.translate(cx, y); g.scale(p, p);
  rr(-bw / 2, 0, bw, bh, 18, 'rgba(30,22,6,.9)'); g.strokeStyle = '#ffc040'; g.lineWidth = 4; g.strokeRect(-bw / 2 + 8, 8, bw - 16, bh - 16);
  g.strokeStyle = '#ffc040'; g.lineWidth = 8; g.beginPath(); g.arc(-bw / 2 + 62, bh / 2, 22, t * 6, t * 6 + 4.2); g.stroke();
  g.fillStyle = '#fff2d0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((s, i) => g.fillText(s, 30, 25 + lh * (i + .5) + 2));
  g.restore();
  if (t - t0 > .3 && al > .99) shown[id] = { text: o.report || lines.join(' '), box: [cx - bw / 2, y, cx + bw / 2, y + bh] };
}
const report3D = (id, text, obj, w, h) => { const b = boxOf(obj, w, h); if (onScreen(b)) shown[id] = { text, box: b }; };
// a rect on a plane (local units, from texture px) → screen box
const reportRect = (id, text, obj, pw, ph, tw, th, x0, y0, x1, y1) => { obj.updateMatrixWorld(true); const pts = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([px, py]) => toScreen(obj.localToWorld(V((px / tw - .5) * pw, (.5 - py / th) * ph, 0))));
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; if (onScreen(b)) shown[id] = { text, box: b }; };
function chips(t, items, active, y, t0, t1) {   // the selection stages tracker
  if (t < t0 || t >= t1) return;
  const al = ss(seg(t, t0, t0 + .25)) * (1 - ss(seg(t, t1 - .2, t1)));
  g.save(); g.globalAlpha = al; g.font = '600 40px "Josefin Sans"'; const ws = items.map(s => g.measureText(s).width + 64), tot = ws.reduce((a, b) => a + b, 0) + 24 * (items.length - 1); let x = W / 2 - tot / 2;
  items.forEach((s, i) => { const on = i === active, done = i < active; rr(x, y, ws[i], 76, 38, on ? '#ffd45a' : done ? 'rgba(58,138,106,.92)' : 'rgba(20,24,36,.78)'); g.fillStyle = on ? '#1d2330' : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + ws[i] / 2, y + 41); x += ws[i] + 24; });
  g.restore();
  if (al > .99) shown.stages = { text: items.join(' · '), box: [W / 2 - tot / 2, y, W / 2 + tot / 2, y + 76] };
}
function chatCard(t, t0, t1) {   // Cap's chat with HRD
  if (t < t0 || t >= t1) return;
  const al = ss(seg(t, t0, t0 + .25)) * (1 - ss(seg(t, t1 - .2, t1))), x = 110, y = 140, w = W - 220;
  g.save(); g.globalAlpha = al; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; rr(x, y, w, 640, 40, 'rgba(246,247,250,.94)'); g.shadowBlur = 0;
  rr(x, y, w, 120, 40, '#26355a'); g.fillRect(x, y + 80, w, 40);
  g.fillStyle = '#d88a9a'; g.beginPath(); g.arc(x + 80, y + 60, 36, 0, TAU); g.fill(); g.fillStyle = '#d9a077'; g.beginPath(); g.arc(x + 80, y + 66, 22, 0, TAU); g.fill();
  g.font = '600 42px Quicksand'; g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('HRD Avengers', x + 140, y + 48);
  const online = t > T.read; g.font = '600 28px Quicksand'; g.fillStyle = online ? '#7ae8a0' : '#c8d0e0'; g.fillText(online ? 'online' : 'terakhir dilihat 3 hari lalu', x + 140, y + 90);
  g.restore(); g.save(); g.globalAlpha = al;
  if (al > .99) shown.chathead = { text: 'HRD Avengers', box: [x + 140, y + 20, x + 520, y + 75] };
  let yy = y + 160;
  if (t >= T.send) { const bh = bubble(t, 'ask', 'Kapan tim baru bisa turun?', T.send, x + 30, yy, w - 60, true);
    if (t > T.send + .3) { const rd = t >= T.read; g.strokeStyle = rd ? '#2f9af0' : '#9aa0a8'; g.lineWidth = 5; for (const dx of [0, 14]) { g.beginPath(); g.moveTo(x + w - 100 + dx, yy + bh + 26); g.lineTo(x + w - 90 + dx, yy + bh + 36); g.lineTo(x + w - 70 + dx, yy + bh + 14); g.stroke(); } }
    yy += bh + 60; }
  if (t >= T.reply - 1.1 && t < T.reply) { rr(x + 30, yy, 150, 70, 35, '#eceff4'); for (let i = 0; i < 3; i++) { g.fillStyle = '#8a8f98'; g.beginPath(); g.arc(x + 70 + i * 34, yy + 35 + 6 * Math.sin(t * 12 + i), 9, 0, TAU); g.fill(); } }
  if (t >= T.reply) bubble(t, 'reply', 'Masih proses seleksi ya Kak. Maks. 14 hari kerja 🙏', T.reply, x + 30, yy, w - 120, false);
  g.restore();
}
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (isHookOffice(t, id)) { report3D('nameplate', 'HRD', NAMEP, .3, .094); glint(W / 2 + 120, H * .5, seg(t, T.hrd, T.hrd + .5), 80); }
  if (id === 'poster') { const s = PHONE.screen;
    reportRect('post', 'LOWONGAN PAHLAWAN', s, .075, .158, 560, 1180, 60, 150, 500, 340);
    if (t > T.post + .3) reportRect('syarat', 'Usia maks. 25 tahun · Pengalaman min. 10 tahun · Tahan tekanan multiverse', s, .075, .158, 560, 1180, 34, 360, 526, 650);
    if (t > T.post + .3) reportRect('benefit', 'Gaji kompetitif · Benefit menarik', s, .075, .158, 560, 1180, 40, 790, 520, 860); }
  if (id === 'test') chips(t, ['PSIKOTES', 'POHON 2B', 'INTERVIEW'], t >= T.pohon ? 1 : 0, 230, sh.t0 + .15, sh.t1 + .15);
  if (id === 'intv') { chips(t, ['PSIKOTES', 'POHON 2B', 'INTERVIEW'], 2, 230, sh.t0, 29.9); if (t >= T.ask) bubble(t, 'ask', 'Kenapa resign dari perusahaan sebelumnya?', T.ask, 140, 330, W - 280, false); }
  if (id === 'certs' && t > T.sertif + .1) reportRect('binder', 'SERTIFIKAT', BINDER.cover, .33, .41, 512, 640, 56, 120, 456, 240);
  if (id === 'hulk') stampTag(t, 'gagal1', 'TIDAK LOLOS', W / 2, 520, T.stampHulk, sh.t1 + .15);
  if (id === 'strange') stampTag(t, 'gagal2', 'TIDAK LOLOS', W / 2, 520, T.stampStrange, sh.t1 + .15, { rot: .08 });
  if (id === 'thor') stampTag(t, 'gagal3', 'TIDAK LOLOS', W / 2, 520, T.stampThor, sh.t1 + .15, { rot: -.06 });
  if (id === 'intern') tag(t, 'nephew', 'KEPONAKAN DIREKTUR', W / 2, 330, T.nephew, 61.2, { size: 56, color: '#ffe08a', plate: 'rgba(20,12,6,.72)', stagger: .02 });
  if (id === 'org') { if (t > T.intern + .2) reportRect('intern', 'INTERN', SLIDE, 3.2, 1.8, 1280, 720, 470, 550, 810, 690);
    tag(t, 'gaji', 'GAJI: PENGALAMAN KERJA', W / 2, 1340, 66.9, sh.t1 + .15, { size: 54, color: '#ffffff', plate: 'rgba(196,28,36,.88)', stagger: .015 }); }
  if (id === 'cap') chatCard(t, T.send - .5, sh.t1 + .15);
  if (id === 'cv' && t > T.door + .5) report3D('cv', 'CV', CVF.label, .13, .081);
  if (id === 'dtest') { stampTag(t, 'gagal4', 'TIDAK LOLOS', W / 2, 460, T.gagal, sh.t1 + .15, { rot: -.08 });
    tag(t, 'pensil', 'WAJIB PENSIL 2B', W / 2, 700, 107.3, sh.t1 + .15, { size: 56, color: '#1d2330', plate: 'rgba(255,227,106,.95)', stagger: .02 }); }
  if (id === 'warkop') { if (t >= 113.6 && t < 118.5) reportRect('file', 'CV_Doom_final_revisi7.pdf', WSCR, .42, .261, 900, 560, 90, 4, 900, 64);
    tag(t, 'selamat', 'DUNIA SELAMAT', W / 2, 330, T.selamat, sh.t1 + .15, { size: 60, color: '#ffffff', plate: 'rgba(58,138,106,.9)', stagger: .025 }); }
  if (id === 'close') amberPlate(t, 'proses', ['MASIH PROSES', 'SELEKSI'], W / 2, 300, 125.4, DUR + 1, { size: 62, report: 'MASIH PROSES SELEKSI' });
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.38 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    folderIcon(x0 + 18, SUB_Y - 4 - (lines.length - 1) * 29, 19);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
    g.restore();
  }
}

// —————————————————— render(t) ——————————————————
function render(t) {
  const sh = shotAt(t);
  placeAll(t, sh);
  cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  let shake = 0;
  if (id_(sh) === 'hook' && t > T.scratch && t < T.hush1) shake += .006 * Math.exp(-(t - T.scratch) * 8);
  if (sh.id === 'certs' && t > T.sertif) shake += .01 * Math.exp(-(t - T.sertif) * 9);
  if (sh.id === 'doomin' && t > T.doomIn) shake += .004 * Math.exp(-(t - T.doomIn) * 2);
  if (sh.id === 'cv' && t > T.cv && t < T.cv + .3) shake += .008;
  if (sh.id === 'hulk' && t > 42.4) shake += .005 * Math.exp(-(t - 42.4) * 5);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 1.2 ? .01 : .05; camera.far = 900; camera.updateProjectionMatrix();
  const L = LIT[LIT_OF[setOf(t, sh.id)]];
  const dim = sh.id === 'close' ? ss(seg(t, T.dim, DUR)) : 0;
  hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4] * (1 - .55 * dim);
  key.color.set(L[5]); key.intensity = L[6] * (1 - .6 * dim); rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg.clone(); if (tg.distanceTo(CAM.pos) > 30) tg.copy(CAM.pos).add(CAM.tg.clone().sub(CAM.pos).setLength(8));
  const kd = V(...L[7]).normalize();
  key.position.copy(tg).add(kd.multiplyScalar(30)); key.target.position.copy(tg);
  const ext = clamp(CAM.pos.distanceTo(tg) * .9 + 2, 2, 30);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  post.comp.zen.value.set(L[0]); post.comp.hor.value.set(L[1]); post.comp.stars.value = 0; post.comp.time.value = t;
  post.comp.hz0.value = 60; post.comp.hz1.value = 260;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade;
  const hush = sh.id === 'hook' && t >= T.scratch && t < T.hush1 ? 1 : 0;
  gd.sat.value = 1.08 * (1 - .5 * hush) * (1 - .25 * dim); gd.contrast.value = .12;
  gd.lift.value.setRGB(.0, .016, .03);                                // teal shadows
  gd.vig.value = .24 + .2 * dim + (sh.id === 'doomin' ? .12 : 0);
  let flash = 0;
  if (sh.id === 'hook' && t >= T.hush1) flash += .25 * Math.exp(-(t - T.hush1) * 9);
  if (sh.id === 'cv' && t >= T.cv) flash += .3 * Math.exp(-(t - T.cv) * 9);
  if (sh.id === 'dtest' && t >= T.sihir) flash += .2 * Math.exp(-(t - T.sihir) * 6);
  gd.flash.value = flash;
  gd.tint.value.setRGB(1.03, .99, .95);                              // warm highlights over the teal lift
  if (sh.id === 'doomin' || sh.id === 'cv') gd.tint.value.setRGB(.97, 1.04, .98);
  post.composer.render();
  hud(t, sh);
}
const id_ = sh => sh.id;
window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

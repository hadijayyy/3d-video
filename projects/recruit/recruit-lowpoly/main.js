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

// —————————————————— LINEUP TEST ——————————————————
const LU = new THREE.Group(); scene.add(LU);
LU.add(merged([box(30, .1, 12, 0, -.05, 0, '#d8cfbf'), box(30, 6, .2, 0, 3, -3, '#e8e1d4')]));
const hemi = new THREE.HemisphereLight('#ffe6c8', '#6a5040', 1.6); scene.add(hemi);
const key = new THREE.DirectionalLight('#ffd9a8', 2.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
key.position.set(6, 20, 14); key.target.position.set(0, 1, 0); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 }); scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#7ac8ff', .6); rim.position.set(-10, 8, -10); scene.add(rim);
const CASTL = [[CAP, 'cap'], [SPI, 'spi'], [DP, 'dp'], [HULK, 'hulk'], [STR, 'str'], [THOR, 'thor'], [BP, 'bp'], [DOOM, 'doom'], [NEPH, 'neph'], [HRD, 'hrd']];
function render(t) {
  for (const P of PEOPLE) P.g.visible = false;
  const n = CASTL.length;
  CASTL.forEach(([P, nm], i) => { const x = (i - (n - 1) / 2) * .95; pose(P, { pos: V(x, 0, 0), head: 0, hands: nm === 'cap' ? { R: HT.hips.R, L: { p: V(.35, 1.1, .25), pole: V(1, 0, 0) } } : HT.hips, look: { yaw: 0 } }); });
  if (typeof HULK_S !== 'undefined') HULK.g.scale.setScalar(HULK_S);
  if (typeof SHIELD !== 'undefined') { SHIELD.visible = true; }
  const a = (QS.get('cam') || '0_1.4_9_0_1.1_0_40').split('_').map(Number);
  camera.position.set(a[0], a[1], a[2]); camera.lookAt(a[3], a[4], a[5]); camera.fov = a[6]; camera.near = .05; camera.far = 200; camera.updateProjectionMatrix();
  post.comp.zen.value.set('#1a1410'); post.comp.hor.value.set('#2a2018'); post.comp.stars.value = 0; post.comp.time.value = t;
  post.comp.focus.value = camera.position.distanceTo(V(a[3], a[4], a[5])); post.comp.aperture.value = 0; post.comp.maxCoc.value = 1;
  const gd = post.grade; gd.sat.value = 1.08; gd.contrast.value = .12; gd.lift.value.setRGB(0, .016, .03); gd.vig.value = .2; gd.flash.value = 0; gd.tint.value.setRGB(1.03, .99, .95);
  post.composer.render();
}
window.render = render; window.DUR = DUR; window.EV = []; window.TEXTS = () => [];
await document.fonts.load('600 46px Quicksand');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(0); window.READY = true;

// Mak lembur prakarya — low-poly family comedy skit (9:16, 88 s)
// A kid remembers at 23:00 that a popsicle-stick house is due tomorrow; Mak rages, then the whole family works all night.
// Generic designs only: no real brands, logos or people. Four small sets 100 m apart along x (house, street, class, flat),
// perspective camera per shot (hard cuts), depth of field; render(t) is pure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt, sticksAt, stageAt, STICK_T } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, wavyPlane, plant, rbox, cyl, sph, tor, lathe, tube, paintFn, shade } from './kit.js';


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



// —————————————————— the cast ——————————————————
const SKIN = '#c98d62', SKIN2 = '#d9a077', SKINK = '#e8c4a0';
// batik-ish daster pattern: small flowers on a ground colour, picked per face from its centroid
const batik = (ground, a, b) => (x, y, z) => { const u = Math.floor(Math.atan2(x, z) * 4.2), v = Math.floor(y * 11); const h = hash(u * 13 + v * 7, 3); return h > .82 ? a : h > .7 ? b : ground; };
const plaid = (a, b, c) => (x, y, z) => { const u = Math.floor(Math.atan2(x, z) * 5), v = Math.floor(y * 9); return (u + v) % 2 ? a : (u % 3 === 0 ? c : b); };
function skirt(P, rTop, rBot, h, y, fn, amp = .012) {   // a dress / sarung hanging from the waist
  const gm = foldedCloak(rTop, rBot, h, 0, TAU, 16, amp, '#ffffff');
  const p = gm.attributes.position, c = gm.attributes.color, col = new THREE.Color();
  for (let f = 0; f < p.count; f += 3) { const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, yy = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3; col.set(fn(x, yy, z)); for (let j = 0; j < 3; j++) col.toArray(c.array, (f + j) * 3); }
  const m = mesh(gm.scale(1, 1, .78).translate(0, y, 0), VCS); P.body.add(m); P.skirt = m; return m;
}
function hijab(P, hex, open = .9) {
  const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + open, TAU - 2 * open, 0, Math.PI * .74);
  P.hijab = addTo(P.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), hex), foldedCloak(.12, .27, .26, 0, TAU, 10, .01, hex).translate(0, .1, 0)], VCS);
  if (P.hair) P.hair.visible = false;
}
function panda(P) {   // dark rings under the eyes (Mak after the all-nighter)
  const m = M('#3a2620', { roughness: .9 }); P.panda = new THREE.Group();
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.021, .006, 4, 14, Math.PI).rotateZ(Math.PI), m); r.position.set(s * .044, .166, .118); r.scale.set(1.1, 1, 1); P.panda.add(r); }
  P.neck.add(P.panda); P.panda.visible = false;
}
function kid(o, headK = 1.3) { const P = person(o); P.g.scale.setScalar(.6); P.neck.scale.setScalar(headK); P.kid = true; return P; }
// Mak: hair in a bun, a flowered daster to the shins, sandals
const MAK = person({ skin: SKIN, hair: { style: 'bun', color: '#1a1210', seed: 3 }, eye: '#2a1a10', brow: '#1a1210', shirt: '#c0506a', lower: '#c0506a', trousers: '#c0506a', sleeve: '#c0506a', forearm: SKIN, cuff: '#a8405a', shoes: '#6a4a3a', sole: '#3a2a1a' });
skirt(MAK, .19, .3, .6, .93, batik('#c0506a', '#f2c060', '#7a2a4a')); panda(MAK); glasses(MAK, '#5a3a2a'); MAK.glasses = MAK.neck.children.slice(-5); MAK.glasses.forEach(m => { m.visible = false; });
// Mak twenty years on: grey bun, a cardigan over the daster, glasses
const NENEK = person({ skin: SKIN, hair: { style: 'bun', color: '#c9c6c0', seed: 3 }, eye: '#2a1a10', brow: '#8a8680', shirt: '#7a5a4a', lower: '#9a6a6a', trousers: '#9a6a6a', sleeve: '#7a5a4a', cuff: '#6a4a3a', shoes: '#6a4a3a', sole: '#3a2a1a' });
skirt(NENEK, .19, .3, .6, .93, batik('#9a6a6a', '#d8c080', '#5a3a3a')); glasses(NENEK, '#8a7a6a');
addTo(NENEK.body, [rbox(.06, .5, .02, .09, 1.2, .14, '#6a4a3a', .3), rbox(.06, .5, .02, -.09, 1.2, .14, '#6a4a3a', .3)]);
// the kid: star pyjamas at home, red-and-white primary-school uniform at school
const ANAK = kid({ skin: SKIN, hair: { style: 'short', color: '#120d0b', seed: 21 }, eye: '#2a1a10', shirt: '#4f7fc8', lower: '#4f7fc8', trousers: '#3f6ab0', sleeve: '#4f7fc8', cuff: '#3a5a98', shoes: '#e8e4dc', sole: '#9a948a' });
addTo(ANAK.body, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, y = 1.0 + .45 * hash(i, 4); return paint(new THREE.OctahedronGeometry(.022, 0).scale(1, 1, .3).rotateY(a).translate(Math.sin(a) * .196, y, Math.cos(a) * .135), '#ffe07a'); }));
const ANAKS = kid({ skin: SKIN, hair: { style: 'short', color: '#120d0b', seed: 21 }, eye: '#2a1a10', shirt: '#f4f4f0', lower: '#b02a2a', trousers: '#b02a2a', sleeve: '#f4f4f0', forearm: SKIN, cuff: '#e8e8e2', shin: SKIN, shoes: '#151515', sole: '#2a2a2a', collar: '#f4f4f0', belt: '#151515' });
addTo(ANAKS.body, [rbox(.034, .03, .02, 0, 1.452, .133, '#b02a2a', .3), paint(new THREE.ConeGeometry(.024, .2, 4).rotateY(Math.PI / 4).scale(1, 1, .25).rotateX(Math.PI).translate(0, 1.34, .136), '#b02a2a'), rbox(.07, .03, .01, .1, 1.34, .128, '#2a4a8a', .3)]);
for (const L of ANAKS.legs) addTo(L.kn, [cyl(.056, .056, .12, 0, -.3, 0, '#f4f4f0', 9)]);   // white socks
// Bapak: white singlet, checked sarung, moustache, a bit of a belly
const BAPAK = person({ skin: SKIN2, hair: { style: 'side', color: '#2a2420', seed: 31 }, beard: { color: '#2a2420', kind: 'moustache' }, eye: '#2a1a10', shirt: '#f2f0ea', lower: '#3a4a6a', trousers: '#3a4a6a', sleeve: SKIN2, forearm: SKIN2, cuff: SKIN2, shoes: '#3a3a3a', sole: '#1a1a1a' });
addTo(BAPAK.body, [sph(.17, 0, 1.06, .05, '#f2f0ea', 1, .9, .85, 14, 10), cyl(.072, .07, .2, .17, 1.4, 0, '#f2f0ea', 8).translate(0, 0, 0)]);
skirt(BAPAK, .2, .26, .62, .98, plaid('#3a4a6a', '#5a3a4a', '#c8c0a8'), .008);
// Kakak: teenage sister, long hair, oversized tee, track pants
const KAKAK = person({ skin: SKIN, hair: { style: 'long', color: '#140e0c', seed: 41 }, eye: '#2a1a10', shirt: '#e89aae', lower: '#e89aae', trousers: '#3a3a4a', sleeve: '#e89aae', cuff: SKIN, forearm: SKIN, shoes: '#e8e4dc', sole: '#9a948a' });
KAKAK.g.scale.setScalar(.9);
// Koh: shopkeeper in a singlet, shorts and slippers, glasses
const KOH = person({ skin: SKINK, hair: { style: 'bald', color: '#9a9690', seed: 51 }, eye: '#2a1a10', brow: '#6a6660', shirt: '#f2f2ee', lower: '#3a5a8a', trousers: '#3a5a8a', sleeve: SKINK, forearm: SKINK, cuff: SKINK, shin: SKINK, shoes: '#2a4a8a', sole: '#1a2a4a' });
glasses(KOH, '#2a2a2a');
// Bu Guru: hijab, batik blouse, long skirt
const GURU = person({ skin: SKIN2, eye: '#2a1a10', brow: '#1a1210', shirt: '#a8603a', lower: '#2a2a3a', trousers: '#2a2a3a', sleeve: '#a8603a', cuff: '#7a4428', shoes: '#2a1a14', sole: '#1a1010' });
hijab(GURU, '#2f7a6a'); skirt(GURU, .19, .26, .6, .93, () => '#2a2a3a', .006);
addTo(GURU.body, Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return sph(.02, Math.sin(a) * .2, 1.12 + .3 * hash(i, 9), Math.cos(a) * .132, i % 2 ? '#f2c070' : '#5a2a1a', 1, 1, .4, 6, 4); }));
// classmates
const KIDS = [['side', '#1a1210', SKIN2], ['bun', '#120d0b', SKIN], ['short', '#2a1d16', '#8d5a3b']].map(([st, hc, sk], i) =>
  kid({ skin: sk, hair: { style: st, color: hc, seed: 60 + i }, eye: '#2a1a10', shirt: '#f4f4f0', lower: '#b02a2a', trousers: '#b02a2a', sleeve: '#f4f4f0', forearm: sk, cuff: '#e8e8e2', shin: sk, shoes: '#151515', collar: '#f4f4f0' }));
// the kid, grown up (about 28): tee, track pants; and his own kid in pink pyjamas
const PAPA = person({ skin: SKIN, hair: { style: 'short', color: '#120d0b', seed: 21 }, beard: { color: '#1a1210', kind: 'moustache' }, eye: '#2a1a10', shirt: '#2f6a5a', lower: '#2f6a5a', trousers: '#3a3a44', sleeve: '#2f6a5a', forearm: SKIN, cuff: '#255a4a', shoes: '#e8e4dc', sole: '#9a948a' });
const CUCU = kid({ skin: SKIN, hair: { style: 'bun', color: '#1a1210', seed: 71 }, eye: '#2a1a10', shirt: '#e88aa8', lower: '#e88aa8', trousers: '#d87898', sleeve: '#e88aa8', cuff: '#c86888', shoes: '#f4f0f0', sole: '#c8c0c0' });
addTo(CUCU.body, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, y = 1.0 + .45 * hash(i, 8); return sph(.016, Math.sin(a) * .196, y, Math.cos(a) * .135, '#ffffff', 1, 1, .4, 6, 4); }));
const thumbsUp = (P, side, on) => { const A = P.arms[side === 'L' ? 1 : 0]; A.hand.visible = !on; A.fist.visible = on; };

// —————————————————— props ——————————————————
const WOOD = ['#e8cf9a', '#e2c690', '#dcc088', '#ecd6a6', '#d8b87e'];
const stickGeo = (len, x, y, z, ry = 0, rz = 0, k = 0, vertical = false) => {   // one popsicle stick: flat, rounded ends
  const g = new RoundedBoxGeometry(len, .0022, .0095, 1, .0011); g.rotateX(Math.PI / 2);
  if (vertical) g.rotateZ(Math.PI / 2);
  return paint(g.rotateZ(rz).rotateY(ry).translate(x, y, z), WOOD[k % WOOD.length]);
};
// the popsicle-stick house: base board, two storeys with opening windows, cardboard roof, picket fence, a jar-lid pool, torch light
function stickHouse(o = {}) {
  const g = new THREE.Group(), st = Array.from({ length: 6 }, () => new THREE.Group()); st.forEach(s => g.add(s));
  const P1 = [rbox(.6, .012, .46, 0, .006, 0, '#b08a5a', .2), box(.6, .002, .46, 0, .0125, 0, '#c49a66')];
  for (let i = 0; i < 6; i++) P1.push(stickGeo(.114, -.22 + i * .02, .016, .17, .3 + i * .2, 0, i));   // loose sticks lying on the board
  st[1].add(merged(P1));
  // storey walls of horizontal sticks with window holes
  const wall = (w, h, x0, y0, z0, ry, holes, k0) => { const P_ = [], n = Math.round(h / .0108);
    for (let r = 0; r < n; r++) { const y = y0 + r * .0108 + .005; let cuts = [[-w / 2, w / 2]];
      for (const [hx, hy, hw, hh] of holes) if (y > hy && y < hy + hh) cuts = cuts.flatMap(([a, b]) => { const L = hx - hw / 2, R = hx + hw / 2; if (R <= a || L >= b) return [[a, b]]; return [[a, Math.max(a, L)], [Math.min(b, R), b]].filter(([p, q]) => q - p > .006); });
      for (const [a, b] of cuts) { const gg = new RoundedBoxGeometry(b - a, .0095, .0024, 1, .0011); P_.push(paint(gg.translate((a + b) / 2, y, 0).rotateY(ry).translate(x0, 0, z0), WOOD[(r + k0) % 5])); } }
    for (const s of [-1, 1]) P_.push(paint(new THREE.BoxGeometry(.01, h, .01).translate(s * (w / 2 - .005), y0 + h / 2, .004).rotateY(ry).translate(x0, 0, z0), '#c8a870'));
    return P_; };
  const win = (x, y, z, ry, w = .05, h = .05) => {   // window frame + two shutters hinged open + warm pane behind
    const P_ = [], fr = (a, b, c, d, e, f) => paint(new THREE.BoxGeometry(a, b, c).translate(d, e, f).rotateY(ry).translate(x, 0, z), '#f2e2b8');
    P_.push(fr(w + .012, .006, .006, 0, y - h / 2, .003), fr(w + .012, .006, .006, 0, y + h / 2, .003), fr(.006, h, .006, -w / 2, y, .003), fr(.006, h, .006, w / 2, y, .003));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P_.push(paint(new THREE.BoxGeometry(.0095, h, .002).translate(s * (i * .0095 + .005), 0, 0).rotateY(s * 1.15).translate(s * w / 2, y, .006).rotateY(ry).translate(x, 0, z), WOOD[i + 1]));
    return P_; };
  const W1 = [], H1 = .17, f1 = [.36, .26];
  W1.push(...wall(f1[0], H1, 0, .013, f1[1] / 2, 0, [[-.1, .07, .055, .055], [.1, .07, .055, .055], [0, .013, .06, .115]], 0));
  W1.push(...wall(f1[0], H1, 0, .013, -f1[1] / 2, Math.PI, [[0, .07, .06, .055]], 2));
  W1.push(...wall(f1[1], H1, f1[0] / 2, .013, 0, Math.PI / 2, [[0, .07, .055, .055]], 1), ...wall(f1[1], H1, -f1[0] / 2, .013, 0, -Math.PI / 2, [[0, .07, .055, .055]], 3));
  W1.push(...win(-.1, .0975, f1[1] / 2, 0), ...win(.1, .0975, f1[1] / 2, 0), ...win(f1[0] / 2, .0975, 0, Math.PI / 2), ...win(-f1[0] / 2, .0975, 0, -Math.PI / 2));
  W1.push(paint(new THREE.BoxGeometry(.06, .11, .004).translate(.03, .068, 0).rotateY(-1.0).translate(-.03, 0, f1[1] / 2 + .003), '#c8905a'), sph(.005, .03, .07, f1[1] / 2 + .04, '#d9a33a'));   // open door
  for (let i = 0; i < 20; i++) W1.push(stickGeo(.114, -.18 + (i % 4) * .114 + .057 - .114, .185, -.12 + Math.floor(i / 4) * .06, 0, 0, i));   // floor of storey 2
  st[2].add(merged(W1));
  const W2 = [], y2 = .19, f2 = [.3, .2];
  W2.push(...wall(f2[0], .14, 0, y2, f2[1] / 2 - .03, 0, [[-.07, y2 + .05, .05, .05], [.07, y2 + .05, .05, .05]], 1), ...wall(f2[0], .14, 0, y2, -f2[1] / 2 - .03, Math.PI, [], 3));
  W2.push(...wall(f2[1], .14, f2[0] / 2, y2, -.03, Math.PI / 2, [[0, y2 + .05, .05, .05]], 0), ...wall(f2[1], .14, -f2[0] / 2, y2, -.03, -Math.PI / 2, [], 2));
  W2.push(...win(-.07, y2 + .075, f2[1] / 2 - .03, 0), ...win(.07, y2 + .075, f2[1] / 2 - .03, 0), ...win(f2[0] / 2, y2 + .075, -.03, Math.PI / 2));
  for (let i = 0; i < 9; i++) W2.push(stickGeo(.04, -.16 + i * .04, y2 + .035, f1[1] / 2 - .004, 0, 0, i, true));   // balcony rail posts
  W2.push(stickGeo(.36, 0, y2 + .055, f1[1] / 2 - .004, 0, 0, 2));
  // picket fence (pagar) around the front and sides, with a gap for the gate
  const fence = [], fz = .21, fx = .28;
  for (let x = -fx; x <= fx + 1e-6; x += .02) { if (Math.abs(x) < .035) continue; fence.push(stickGeo(.06, x, .042, fz, 0, 0, Math.round(x * 50), true)); }
  for (let z = -.18; z <= fz; z += .02) for (const s of [-1, 1]) fence.push(stickGeo(.06, s * fx, .042, z, Math.PI / 2, 0, Math.round(z * 50), true));
  for (const yy of [.03, .058]) { fence.push(stickGeo(fx - .035, -(fx + .035) / 2, yy, fz + .004, 0, 0, 1), stickGeo(fx - .035, (fx + .035) / 2, yy, fz + .004, 0, 0, 3));
    for (const s of [-1, 1]) fence.push(stickGeo(.39, s * (fx + .004), yy, .015, Math.PI / 2, 0, 2)); }
  W2.push(...fence);
  st[3].add(merged(W2));
  // cardboard roof (corrugated edge, printed side up) — gable over storey 2
  const roof = [];
  for (const s of [-1, 1]) { const gm = new THREE.BoxGeometry(.36, .004, .17, 18, 1, 1); roof.push(paintFn(gm.rotateX(s * .62).translate(0, y2 + .19, -.03 + s * .066), (x, y, z) => Math.floor((x + .2) * 60) % 2 ? '#b8905e' : '#a8804e')); }
  roof.push(box(.37, .01, .012, 0, y2 + .245, -.03, '#8a6a3e'));
  for (const s of [-1, 1]) { const tri = new THREE.BufferGeometry().setFromPoints([V(s * .15, y2 + .14, -.13), V(s * .15, y2 + .14, .07), V(s * .15, y2 + .245, -.03)]); tri.computeVertexNormals(); roof.push(paint(tri, '#b8905e')); }
  st[4].add(merged(roof, VCS));
  // the finishing touches: jar-lid pool, paper tree, torch light glowing in the windows
  const fin = [cyl(.075, .075, .014, .17, .02, .12, '#d93a2a', 20), tor(.074, .004, .17, .027, .12, '#e85a4a', Math.PI / 2, 24), stickGeo(.03, .23, .03, .12, .5, 0, 1, true)];
  fin.push(cyl(.006, .008, .08, -.2, .053, .13, '#7a5a3a', 6), sph(.035, -.2, .11, .13, '#3f9a4a', 1, 1.2, 1, 7, 5), sph(.025, -.18, .135, .12, '#4caa56', 1, 1, 1, 6, 4));
  for (let i = 0; i < 6; i++) fin.push(box(.03, .002, .02, -.03 + i * .012, .014, .2 - i * .03, '#9a9a9a'));   // stepping-stone path (foil)
  st[5].add(merged(fin));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(.066, .066, .004, 20).translate(.17, .026, .12), new THREE.MeshStandardMaterial({ color: '#4ab8f0', emissive: '#2a88c8', emissiveIntensity: .5, roughness: .1, metalness: .1 })); st[5].add(water);
  const glowM = GLOW('#ffd890', 2.2), panes = [];
  for (const [x, y, z, ry] of [[-.1, .0975, f1[1] / 2 - .004, 0], [.1, .0975, f1[1] / 2 - .004, 0], [-.07, y2 + .075, f2[1] / 2 - .034, 0], [.07, y2 + .075, f2[1] / 2 - .034, 0], [f1[0] / 2 - .004, .0975, 0, Math.PI / 2], [f2[0] / 2 - .004, y2 + .075, -.03, Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.05, .05), glowM); p.position.set(x, y, z); p.rotation.y = ry; st[5].add(p); panes.push(p); }
  const torch = new THREE.PointLight('#ffcc88', 0, 1.2, 1.5); torch.position.set(0, .1, 0); st[5].add(torch);
  // the torch itself, taped inside storey 1 (seen through the door)
  st[5].add(merged([paint(new THREE.CylinderGeometry(.014, .016, .07, 10).rotateZ(Math.PI / 2).translate(-.04, .03, .02), '#2a4a9a'), box(.03, .012, .005, -.06, .045, .02, '#c8c8c8')].filter(Boolean)));
  g.userData = { st, panes, torch, glowM };
  if (o.scale) g.scale.setScalar(o.scale);
  return g;
}
const setStage = (H_, k, lit = 0) => { const { st, torch, glowM } = H_.userData; st.forEach((s, i) => { s.visible = i <= k && i > 0; }); torch.intensity = 1.2 * lit; glowM.color.set('#ffd890').multiplyScalar(.3 + 2.2 * lit); };
const popsicle = (flavour) => [rbox(.05, .085, .022, 0, .06, 0, flavour, .4), rbox(.052, .02, .024, 0, .1, 0, shade(flavour, .8), .4), box(.01, .07, .003, 0, -.005, 0, '#e8cf9a')];
const FLAV = ['#5a3420', '#e8889a', '#f2e6c8', '#6ac08a', '#5a3420'];

const cabinetDoors = (x, y, z, w, h, n, hex, knob = '#c9a24a') => { const P_ = []; for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n; P_.push(rbox(w / n - .03, h, .03, cx, y, z, hex, .25), box(w / n - .16, h - .14, .01, cx, y, z + .017, shade(hex, .85)), cyl(.012, .012, .12, cx + (i % 2 ? -1 : 1) * (w / n / 2 - .06), y, z + .03, knob, 6)); } return P_; };
const crate = (x, y, z, w, h, d, hex) => { const P_ = [box(w - .02, h - .02, d - .02, x, y, z, shade(hex, .8))]; const n = Math.max(2, Math.round(h / .12));
  for (let i = 0; i < n; i++) { const yy = y - h / 2 + (i + .5) * h / n; P_.push(box(w, h / n - .015, .02, x, yy, z + d / 2, hex), box(w, h / n - .015, .02, x, yy, z - d / 2, hex), box(.02, h / n - .015, d, x + w / 2, yy, z, hex), box(.02, h / n - .015, d, x - w / 2, yy, z, hex)); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P_.push(box(.05, h + .01, .05, x + sx * (w / 2 - .02), y, z + sz * (d / 2 - .02), shade(hex, .7)));
  P_.push(paint(new THREE.BoxGeometry(.03, Math.hypot(w, h) * .95, .012).rotateZ(Math.atan2(w, h)).translate(x, y, z + d / 2 + .012), shade(hex, .9)), box(w + .01, h / n * .6, d + .01, x, y + h / 2 - h / n * .3, z, shade(hex, 1.05)));
  return P_; };



// —————————————————— sets ——————————————————
const SETS = {};
const set = (name) => { const g = new THREE.Group(); scene.add(g); SETS[name] = g; return g; };
const at = (geos, x, z, ry = 0) => geos.map(g => g.clone().rotateY(ry).translate(x, 0, z));
const tiles = (x0, x1, z0, z1, a, b, s = .6) => { const P_ = []; for (let x = x0; x < x1 - 1e-6; x += s) for (let z = z0; z < z1 - 1e-6; z += s) P_.push(box(s - .012, .02, s - .012, x + s / 2, -.01, z + s / 2, (Math.round(x / s) + Math.round(z / s)) % 2 ? a : b)); P_.push(box(x1 - x0, .02, z1 - z0, (x0 + x1) / 2, -.022, (z0 + z1) / 2, '#8a8478')); return P_; };
// a wall along x (at z) with rectangular openings [x, y, w, h]
function wallX(x0, x1, z, h, th, hex, holes = [], skirtHex = null) {
  const P_ = [], xs = [x0, x1, ...holes.flatMap(([x, , w]) => [x - w / 2, x + w / 2])].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], cx = (a + b) / 2; if (b - a < 1e-4) continue;
    const hole = holes.find(([x, , w]) => cx > x - w / 2 && cx < x + w / 2);
    if (!hole) { P_.push(box(b - a, h, th, cx, h / 2, z, hex)); continue; }
    const [, y, , hh] = hole; if (y > 0) P_.push(box(b - a, y, th, cx, y / 2, z, hex)); P_.push(box(b - a, h - y - hh, th, cx, (h + y + hh) / 2, z, hex)); }
  if (skirtHex) P_.push(box(x1 - x0, .1, th + .02, (x0 + x1) / 2, .05, z, skirtHex));
  return P_;
}
const wallZ = (z0, z1, x, h, th, hex, holes = [], sk = null) => wallX(z0, z1, 0, h, th, hex, holes, sk).map(g => g.rotateY(-Math.PI / 2).translate(x, 0, 0));
const CLOCKTX = ctex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.fillStyle = '#1d2330';
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-4, -12, 8, i % 3 ? 16 : 26); c.restore(); }
  for (let i = 1; i <= 12; i++) { const a = i * TAU / 12; ctext(c, String(i), 128 + Math.sin(a) * 76, 130 - Math.cos(a) * 76, FONT(600, 26, 'Quicksand'), '#1d2330'); } });
function wallClock(frame = '#8a5a3a') {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(.2, 32), new THREE.MeshStandardMaterial({ map: CLOCKTX.tex, roughness: .6 })));
  g.add(mesh(new THREE.TorusGeometry(.21, .022, 6, 32), M(frame), false), mesh(new THREE.CylinderGeometry(.2, .2, .04, 24).rotateX(Math.PI / 2).translate(0, 0, -.025), M(frame), false));
  const hh = new THREE.Group(), mh = new THREE.Group(), sh = new THREE.Group(); hh.position.z = .006; mh.position.z = .011; sh.position.z = .016; g.add(hh, mh, sh);
  hh.add(new THREE.Mesh(new THREE.BoxGeometry(.016, .1, .004).translate(0, .045, 0), M('#1d2330'))); mh.add(new THREE.Mesh(new THREE.BoxGeometry(.011, .15, .004).translate(0, .065, 0), M('#1d2330')));
  sh.add(new THREE.Mesh(new THREE.BoxGeometry(.004, .17, .003).translate(0, .06, 0), M('#c41c24'))); g.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .02, 10).rotateX(Math.PI / 2), M('#c41c24')), V(0, 0, .02)));
  g.userData = { hh, mh, sh }; return g;
}
const setClock = (c, hours, secs = 0) => { c.userData.hh.rotation.z = -hours / 12 * TAU; c.userData.mh.rotation.z = -hours * TAU; c.userData.sh.rotation.z = -Math.floor(secs) / 60 * TAU; };
const sofaGeo = (fab, wood = '#4a3020', w = 2.0) => {
  const P_ = [rbox(w, .22, .8, 0, .32, 0, shade(fab, .85), .2), rbox(w + .3, .6, .22, 0, .62, -.31, fab, .25)];
  for (let i = 0; i < 3; i++) P_.push(rbox(w / 3 - .03, .14, .62, -w / 3 + i * w / 3, .48, .06, fab, .45), rbox(w / 3 - .05, .42, .16, -w / 3 + i * w / 3, .74, -.18, shade(fab, 1.06), .45));
  for (const s of [-1, 1]) P_.push(rbox(.16, .44, .8, s * (w / 2 + .07), .42, 0, fab, .35), rbox(.18, .06, .82, s * (w / 2 + .07), .66, 0, shade(fab, 1.05), .5));
  for (const [x, z] of [[-w / 2, .32], [w / 2, .32], [-w / 2, -.32], [w / 2, -.32]]) P_.push(cyl(.03, .02, .2, x, .1, z, wood, 6));
  return P_;
};
const curtain = (w, h, x, y, z, ry, hex) => [wavyPlane(w, h, 6, .04, hex, 16, 6).rotateY(ry).translate(x, y, z), paint(new THREE.CylinderGeometry(.015, .015, w + .3, 6).rotateZ(Math.PI / 2).rotateY(ry).translate(x, y + .03, z), '#5a4a3a')].filter(Boolean);
const plasticChair = (hex) => { const P_ = [rbox(.42, .04, .42, 0, .44, 0, hex, .3), rbox(.42, .38, .04, 0, .68, -.2, hex, .3)];
  for (const [x, z] of [[.18, .18], [-.18, .18], [.18, -.18], [-.18, -.18]]) P_.push(cyl(.02, .025, .44, x, .22, z, hex, 6));
  for (let i = 0; i < 4; i++) P_.push(box(.06, .2, .045, -.12 + i * .08, .7, -.2, shade(hex, .8)));
  return P_; };

// ——— HOUSE (x = 0): living room (sofa, clock, bedroom door) + dining table, kitchen corner ———
const HS = set('house');
const CALTX = ctex(256, 340, (c, w, h) => { c.fillStyle = '#fbfaf2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c41c24'; c.fillRect(0, 0, w, 80); ctext(c, 'JULI', w / 2, 44, FONT(600, 44), '#fff');
  c.fillStyle = '#4a5060'; for (let i = 0; i < 31; i++) { const x = 26 + (i % 7) * 34, y = 110 + Math.floor(i / 7) * 46; ctext(c, String(i + 1), x, y, FONT(600, 22, 'Quicksand'), i % 7 === 6 ? '#c41c24' : '#4a5060'); } });
const TABLECLOTH = ctex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#f4eee0' : '#d84a4a'; c.fillRect(i * 32, j * 32, 32, 32); } c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 14, 0, 4, h); }, { repeat: true });
const SKETCHTX = ctex(400, 300, (c, w, h) => { c.fillStyle = '#f8f6ee'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(60,80,140,.25)'; for (let x = 0; x < w; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = '#2a3a6a'; c.lineWidth = 3; c.strokeRect(90, 130, 220, 130); c.strokeRect(110, 60, 180, 70); c.beginPath(); c.moveTo(100, 60); c.lineTo(200, 20); c.lineTo(300, 60); c.stroke();
  c.strokeRect(120, 160, 40, 40); c.strokeRect(240, 160, 40, 40); c.strokeRect(185, 200, 30, 60); c.beginPath(); c.arc(330, 235, 25, 0, TAU); c.stroke();
  ctext(c, 'DENAH', 70, 30, FONT(600, 30, 'Quicksand'), '#2a3a6a'); ctext(c, '36 cm', 200, 282, FONT(600, 20, 'Quicksand'), '#c41c24'); ctext(c, 'kolam', 330, 280, FONT(600, 18, 'Quicksand'), '#2a3a6a'); });
const HCLOCK = wallClock(), HOUSE_T = stickHouse(), HOUSE_OLD = stickHouse(), SHIRT = new THREE.Group(), KEYS = new THREE.Group(), JAR = new THREE.Group(), BARS = new THREE.Group();
const RULER = new THREE.Group(), GLUE = new THREE.Group(), CUTTER = new THREE.Group(), CARDBOARD = new THREE.Group(), BAG = new THREE.Group(), PHONE_N = new THREE.Group(), GLUE_N = new THREE.Group();
const HELD = Array.from({ length: 3 }, (_, i) => { const m = merged(popsicle(FLAV[i + 1])); scene.add(m); return m; });
const STRINGS = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 4), M('#f8f8f0', { roughness: .3 })); m.visible = false; scene.add(m); return m; });
const FROST = new THREE.Group();
{
  const P_ = [...tiles(-3.5, 3.5, -3, 4, '#e8e2d2', '#dcd4c0')];
  const WALL = '#a9cfc0', WALL2 = '#b5d8ca';
  P_.push(...wallX(-3.5, 3.5, -3, 3.0, .12, WALL, [[1.4, 0, .9, 2.1]], '#7a9a8a'));
  P_.push(...wallZ(-3, 4, -3.5, 3.0, .12, WALL2, [[-.6, .95, 1.3, 1.1]], '#7a9a8a'), ...wallZ(-3, 4, 3.5, 3.0, .12, WALL2, [[2.0, 0, .9, 2.1]], '#7a9a8a'));
  P_.push(box(7, .02, 7, 0, 3.0, .5, '#f2efe6'));
  // bedroom beyond the doorway: dim, a bed corner, a night light
  P_.push(box(2.4, .02, 2.2, 1.4, .0, -4.1, '#8a7a68'), box(2.4, 3, .1, 1.4, 1.5, -5.2, '#6a7a8a'), box(.1, 3, 2.2, .2, 1.5, -4.1, '#6a7a8a'), box(.1, 3, 2.2, 2.6, 1.5, -4.1, '#6a7a8a'), rbox(1.2, .45, 1.6, 1.9, .23, -4.3, '#e8e4f0', .2), rbox(.5, .12, .3, 1.9, .5, -4.9, '#f4f2fa', .4));
  P_.push(box(.08, 2.16, .16, .93, 1.08, -3.0, '#e8e2d2'), box(.08, 2.16, .16, 1.87, 1.08, -3.0, '#e8e2d2'), box(1.02, .08, .16, 1.4, 2.14, -3.0, '#e8e2d2'));
  P_.push(paint(new THREE.BoxGeometry(.86, 2.06, .04).translate(.43, 1.03, 0).rotateY(-1.9).translate(.97, 0, -3.02), '#c8a070'));
  // sofa, coffee table, laundry
  P_.push(...at(sofaGeo('#9a6a4a'), -1.4, -2.45));
  P_.push(rbox(1.0, .05, .55, -1.4, .42, -1.25, '#6a4a30', .3), ...[[-1.85, -1.45], [-.95, -1.45], [-1.85, -1.05], [-.95, -1.05]].map(([x, z]) => cyl(.025, .02, .4, x, .2, z, '#5a3a24', 6)), cyl(.22, .22, .004, -1.4, .447, -1.25, '#f4f0e8', 16));
  P_.push(lathe([[0, 0], [.22, 0], [.26, .3], [.27, .32], [0, .32]], 14, '#3a8ac8').translate(-.2, 0, -1.95), tor(.26, .015, -.2, .32, -1.95, '#2a6aa8', Math.PI / 2, 18));
  for (let i = 0; i < 6; i++) P_.push(rbox(.3, .04, .24, -.2 + (hash(i, 2) - .5) * .04, .34 + i * .035, -1.95, ['#f4f4f0', '#e88aa8', '#4f7fc8', '#f2d060', '#9a6a4a', '#f4f4f0'][i], .4));
  P_.push(rbox(.34, .05, .26, -.75, .53, -2.3, '#f2d060', .4), rbox(.32, .05, .24, -.74, .58, -2.3, '#e8e4dc', .4));
  // TV cabinet + CRT TV on the left wall, calendar, framed photos
  P_.push(rbox(.5, .55, 1.4, -3.15, .28, .3, '#6a4a30', .05), ...cabinetDoors(-2.89, .28, .3, 1.3, .45, 2, '#7a5a3a').map(g => g.rotateY(Math.PI / 2).translate(-2.89 + .3 - .3, 0, 0)));
  P_.push(rbox(.5, .42, .48, -3.05, .77, .3, '#2a2a2e', .15), box(.02, .3, .36, -2.8, .78, .3, '#3a4a5a'));
  P_.push(box(.5, .66, .01, -2.2, 1.85, -2.93, '#f4f0e8'));
  for (const [x, y, w, h, c] of [[-.95, 1.9, .3, .38, '#8a5a3a'], [-.55, 1.95, .26, .22, '#d8b060'], [2.6, 1.7, .4, .3, '#8a5a3a']]) P_.push(box(w, h, .03, x, y, -2.93, c), box(w - .06, h - .06, .01, x, y, -2.91, '#c8d8e8'));
  // dining corner: table with a checked cloth, plastic chairs, hanging lamp, fridge, display cabinet (bufet), key hook by the front door
  P_.push(rbox(1.5, .05, .95, 1.8, .74, .9, '#7a5a3a', .3), ...[[1.15, .5], [2.45, .5], [1.15, 1.3], [2.45, 1.3]].map(([x, z]) => cyl(.03, .025, .72, x, .36, z, '#5a3a24', 6)));
  for (const [x, z, r, c] of [[1.5, .2, 0, '#2a8ac8'], [2.15, .2, 0, '#d84a4a'], [1.8, 1.65, Math.PI, '#2a8ac8'], [2.75, .9, -Math.PI / 2, '#3aa86a']]) P_.push(...at(plasticChair(c), x, z, r));
  P_.push(rbox(.7, 1.75, .65, 3.05, .875, -2.55, '#e8ece8', .08), box(.02, .9, .02, 2.68, 1.15, -2.25, '#9aa0a8'), box(.02, .4, .02, 2.68, .4, -2.25, '#9aa0a8'), box(.66, .01, .6, 3.05, 1.18, -2.55, '#c8ccd0'));
  for (let i = 0; i < 5; i++) P_.push(box(.06, .06, .01, 2.85 + i * .09, 1.45 - (i % 2) * .1, -2.21, ['#e8c040', '#d84a4a', '#4a9ad8', '#3aa86a', '#f4f4f0'][i]));   // fridge magnets
  P_.push(rbox(.5, 1.0, 1.3, 3.2, .5, -.7, '#6a4a30', .05), box(.02, .7, 1.2, 2.95, .55, -.7, '#bcd6e6'), box(.52, .03, 1.32, 3.2, 1.0, -.7, '#5a3a24'));
  for (let i = 0; i < 6; i++) P_.push(lathe([[0, 0], [.04, 0], [.045, .05], [.03, .1], [0, .1]], 8, ['#f4f2ec', '#d8e8f0', '#f2d060'][i % 3]).translate(3.2, .32 + Math.floor(i / 3) * .3, -1.1 + (i % 3) * .35));
  P_.push(box(.25, .05, .03, 3.44, 1.45, .8, '#7a5a3a'), cyl(.006, .006, .05, 3.42, 1.43, .72, '#c8c8c8', 4), cyl(.006, .006, .05, 3.42, 1.43, .88, '#c8c8c8', 4));
  P_.push(...curtain(.75, 1.2, -3.42, 1.55, -.95, Math.PI / 2, '#e8c070'), ...curtain(.75, 1.2, -3.42, 1.55, -.25, Math.PI / 2, '#e8c070'));
  P_.push(...plant(3.0, 0, 3.2, 1.0, '#c86a4a', 3));
  HS.add(merged(P_));
  HS.add(at3(plane(.5, .66, texMat(CALTX)), V(-2.2, 1.85, -2.92)));
  HS.add(at3(plane(1.3, 1.1, new THREE.MeshBasicMaterial({ color: '#16203a' })), V(-3.52, 1.5, -.6)).rotateY(Math.PI / 2));
  const tc = new THREE.Mesh(new THREE.BoxGeometry(1.56, .012, 1.0), texMat(TABLECLOTH, { roughness: .5 })); TABLECLOTH.tex.repeat.set(3, 2); tc.position.set(1.8, .772, .9); tc.receiveShadow = true; HS.add(tc);
  HS.add(mesh(mergeGeometries([cyl(.005, .005, .6, 1.8, 2.7, .9, '#2a2a2a', 4), lathe([[0, 0], [.2, -.12], [.21, -.13], [0, -.02]], 16, '#3a8a5a').translate(1.8, 2.42, .9)]), VC, false));
  HS.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), GLOW('#fff0c8', 2.4)), V(1.8, 2.32, .9)));
  HCLOCK.position.set(-.35, 2.3, -2.92); HS.add(HCLOCK);
  // the table scene props
  const sk = new THREE.Mesh(new THREE.PlaneGeometry(.4, .3).rotateX(-Math.PI / 2), texMat(SKETCHTX, { roughness: .9 })); sk.position.set(1.3, .781, 1.05); sk.rotation.y = .15; sk.name = 'sketch'; HS.add(sk);
  HOUSE_T.position.set(1.95, .778, .82); HS.add(HOUSE_T);
  HOUSE_OLD.position.set(3.2, 1.016, -.55); HOUSE_OLD.rotation.y = -Math.PI / 2 + .35; HOUSE_OLD.scale.setScalar(.9); HS.add(HOUSE_OLD);
  SHIRT.add(merged([rbox(.3, .015, .26, 0, 0, 0, '#f2d060', .3), box(.12, .016, .06, 0, 0, .14, '#e8c050')])); scene.add(SHIRT);
  KEYS.add(merged([tor(.018, .003, 0, 0, 0, '#c8c8c8', 0, 12), box(.012, .05, .003, .0, -.04, 0, '#d8d8d8'), box(.012, .045, .003, .012, -.036, 0, '#c8a24a'), rbox(.03, .045, .012, -.01, -.035, .004, '#2a2a2e', .3)])); scene.add(KEYS);
  JAR.add(mesh(new THREE.LatheGeometry([[0, 0], [.07, 0], [.075, .02], [.075, .16], [.06, .18], [.06, .2]].map(([r, y]) => new THREE.Vector2(r, y)), 18), GLASS, false));
  const JS = new THREE.InstancedMesh(mergeGeometries([box(.01, .11, .003, 0, .055, 0, '#e8cf9a')]), VC, 80); JS.frustumCulled = false; JS.count = 0; JAR.add(JS); JAR.userData.js = JS;
  JAR.position.set(1.85, .778, .65); HS.add(JAR);
  const bp = []; for (let i = 0; i < 20; i++) bp.push(...popsicle(FLAV[i % 5]).map(g => g.rotateZ(Math.PI / 2).rotateY(hash(i, 3) * 3).translate(1.55 + hash(i, 1) * .6, .8 + .025 * Math.floor(i / 8), .7 + hash(i, 2) * .4)));
  BARS.add(merged(bp)); HS.add(BARS);
  RULER.add(merged([box(.3, .003, .035, 0, 0, 0, '#e8e0c8'), ...Array.from({ length: 15 }, (_, i) => box(.0015, .004, i % 5 ? .006 : .012, -.14 + i * .02, .001, -.012, '#2a2a2a'))])); scene.add(RULER);
  GLUE.add(merged([lathe([[0, 0], [.022, 0], [.024, .07], [.012, .09], [.006, .11], [.002, .125], [0, .125]], 10, (x, y) => y > .085 ? '#e87a2a' : y > .03 && y < .06 ? '#2a6ab0' : '#f4f4f0')])); scene.add(GLUE);
  GLUE_N.add(merged([lathe([[0, 0], [.022, 0], [.024, .07], [.012, .09], [.006, .11], [.002, .125], [0, .125]], 10, (x, y) => y > .085 ? '#e87a2a' : y > .03 && y < .06 ? '#2a6ab0' : '#f4f4f0')])); scene.add(GLUE_N);
  CUTTER.add(merged([rbox(.02, .12, .012, 0, -.04, 0, '#e8c020', .4), box(.012, .04, .002, 0, .035, 0, '#c8ccd4')])); scene.add(CUTTER);
  CARDBOARD.add(merged([paintFn(new THREE.BoxGeometry(.4, .004, .26, 20, 1, 1), (x) => Math.floor((x + .2) * 60) % 2 ? '#b8905e' : '#a8804e'), box(.4, .002, .01, 0, .003, 0, '#8a6a3e')])); scene.add(CARDBOARD);
  BAG.add(merged([sph(.14, 0, -.12, 0, '#f2f0ea', 1, .9, .8, 10, 8), cyl(.006, .006, .12, -.04, .0, 0, '#f2f0ea', 4), cyl(.006, .006, .12, .04, .0, 0, '#f2f0ea', 4), box(.06, .03, .01, .05, -.1, .1, '#5a3420')]));
  BAG.children[0].material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .4, transparent: true, opacity: .92 }); scene.add(BAG);
  PHONE_N.add(merged([rbox(.04, .08, .01, 0, 0, 0, '#2a2a2e', .3)])); scene.add(PHONE_N);
  for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0).scale(1, .3, 1), GLOW('#cfefff', 1.6)); FROST.add(f); } scene.add(FROST);
}

// ——— SHOP STREET (x = 100): row of shophouses at night, the one rolling door that opens ———
const SS = set('street');
const SIGNTX = ctex(1024, 200, (c, w, h, k) => { const [bg, fg, t1, t2] = k === 'b' ? ['#1f5aa8', '#ffffff', 'TOKO SINAR JAYA', 'SEMBAKO · ES · ALAT TULIS'] : k === 'c' ? ['#2a8a4a', '#fff8e0', 'BENGKEL MOTOR', 'TAMBAL BAN 24 JAM'] : ['#c8302a', '#fff2c0', 'APOTEK SEHAT', 'BUKA 07.00 – 21.00'];
  c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); ctext(c, t1, w / 2, 86, FONT(600, 92), fg); ctext(c, t2, w / 2, 160, FONT(600, 40, 'Quicksand'), fg); });
const SIGNS = ['a', 'b', 'c'].map(k => { const t = ctex(1024, 200, SIGNTX.fn); t.set(k); return t; });
const FREEZTX = ctex(400, 120, (c, w, h) => { c.fillStyle = '#e8f4fc'; c.fillRect(0, 0, w, h); ctext(c, 'ES KRIM', w / 2, h / 2 + 4, FONT(600, 74), '#2a6ab0'); });
const ROLL = new THREE.Group(), REGISTER = new THREE.Group();
{
  const P_ = [box(30, .1, 30, 100, -.05, 4, '#4a4a50'), box(30, .02, 6.5, 100, .005, 5.5, '#2e3036'), box(30, .16, 2.3, 100, .08, 1.15, '#8a8478')];
  for (let i = 0; i < 6; i++) P_.push(box(1.6, .02, .14, 92 + i * 3.2, .017, 5.6, '#d8d4c4'));
  for (const [i, cx] of [[0, 96.8], [1, 100], [2, 103.2]]) {
    P_.push(box(3.2, .5, .5, cx, 3.0, .1, '#d8d0bc'), box(.25, 3.2, .5, cx - 1.6, 1.6, .1, '#cfc6b0'), box(3.2, 3.6, .3, cx, 5.0, -.1, ['#e8d8b0', '#d8e0d0', '#e8c8b8'][i]));
    for (const dx of [-.8, .8]) P_.push(box(.9, 1.1, .06, cx + dx, 5.0, .07, '#2a3346'), box(1.0, .08, .14, cx + dx, 4.42, .12, '#bcb4a0'), box(.04, 1.1, .08, cx + dx, 5.0, .09, '#e8e0d0'));
    if (i !== 1) for (let s = 0; s < 24; s++) P_.push(box(2.9, .09, .04, cx, .06 + s * .1, .1 + (s % 2) * .006, s % 2 ? '#8a9098' : '#9aa0a8'));
    P_.push(box(3.0, .28, .32, cx, 2.62, .12, '#6a7078'));
  }
  P_.push(box(.25, 3.2, .5, 104.8, 1.6, .1, '#cfc6b0'));
  // inside the open shop: shelves of goods, chest freezer, counter with register
  P_.push(box(3.1, .02, 3, 100, .01, -1.4, '#b8b0a0'), box(3.1, 2.8, .1, 100, 1.4, -2.9, '#e8e4d8'), box(.1, 2.8, 3, 98.45, 1.4, -1.4, '#e2ded0'), box(.1, 2.8, 3, 101.55, 1.4, -1.4, '#e2ded0'), box(3.1, .05, 3, 100, 2.6, -1.4, '#f2f0e8'));
  for (let r = 0; r < 4; r++) { P_.push(box(2.6, .03, .35, 100, .35 + r * .5, -2.7, '#9a7a5a'));
    for (let k = 0; k < 12; k++) { const h = .14 + .2 * hash(k, r); P_.push(rbox(.16, h, .16, 98.85 + k * .2, .37 + r * .5 + h / 2, -2.7, ['#d84a4a', '#f2c040', '#3a8ac8', '#3aa86a', '#f4f4f0', '#e87a2a'][(k + r) % 6], .2)); } }
  P_.push(rbox(1.0, .8, .6, 100.85, .4, -1.2, '#f4f8fc', .08), box(.96, .02, .56, 100.85, .81, -1.2, '#bcd6e6'), rbox(.9, .7, .65, 99.2, .35, -1.5, '#9a7a5a', .05), box(.95, .04, .7, 99.2, .72, -1.5, '#7a5a3a'));
  for (let k = 0; k < 6; k++) P_.push(lathe([[0, 0], [.05, 0], [.055, .14], [0, .14]], 8, ['#f2c040', '#d84a4a', '#3a8ac8'][k % 3]).translate(98.9 + k * .12, .74, -1.65));
  SS.add(merged(P_));
  SIGNS.forEach((s, i) => SS.add(at3(plane(2.9, .55, new THREE.MeshBasicMaterial({ map: s.tex })), V(96.8 + i * 3.2, 3.0, .36))));
  SS.add(at3(plane(.7, .21, new THREE.MeshStandardMaterial({ map: FREEZTX.tex, roughness: .5 })), V(100.85, .5, -.89)));
  // the rolling door (slats), rises into the box above the shop front
  const rp = []; for (let s = 0; s < 24; s++) rp.push(box(2.9, .09, .04, 0, .06 + s * .1, (s % 2) * .006, s % 2 ? '#8a9098' : '#9aa0a8'));
  rp.push(box(2.9, .05, .06, 0, .03, 0, '#5a6068'), box(.06, .1, .05, -.6, .1, .04, '#3a3e44'), box(.06, .1, .05, .6, .1, .04, '#3a3e44'));
  ROLL.add(merged(rp)); ROLL.position.set(100, 0, .1); SS.add(ROLL);
  SS.add(merged([box(3.0, 3, .3, 100, 4.0, .27, '#d8e0d0')]));   // facade above the door: hides the rolled-up door
  REGISTER.add(merged([rbox(.32, .14, .3, 0, .07, 0, '#2a2a2e', .2), paint(new THREE.BoxGeometry(.28, .12, .02).rotateX(-.6).translate(0, .18, -.05), '#3a3a40'), box(.2, .06, .01, 0, .2, -.06, '#3a8a5a'), rbox(.3, .05, .28, 0, .02, .02, '#4a4a50', .2)])); REGISTER.position.set(99.0, .74, -1.4); SS.add(REGISTER);
  // street lamp and Mak's scooter
  SS.add(merged([cyl(.06, .08, 4.6, 97.6, 2.3, 2.0, '#3a3e44', 8), box(.08, .08, .9, 97.6, 4.55, 2.4, '#3a3e44'), box(.3, .08, .2, 97.6, 4.5, 2.8, '#2a2e34')]));
  SS.add(at3(new THREE.Mesh(new THREE.BoxGeometry(.26, .03, .16), GLOW('#ffd9a0', 3)), V(97.6, 4.45, 2.8)));
  const sc = [rbox(.36, .32, 1.1, 0, .42, 0, '#d84a4a', .3), rbox(.3, .12, .6, 0, .64, -.12, '#2a2a2e', .4), rbox(.3, .55, .2, 0, .6, .45, '#d84a4a', .3), cyl(.02, .02, .5, 0, .95, .48, '#2a2a2e', 6), paint(new THREE.CylinderGeometry(.015, .015, .55, 6).rotateZ(Math.PI / 2).translate(0, 1.18, .5), '#2a2a2e'), rbox(.18, .1, .1, 0, 1.12, .55, '#d84a4a', .3)];
  for (const z of [-.42, .48]) sc.push(paint(new THREE.CylinderGeometry(.2, .2, .1, 16).rotateZ(Math.PI / 2).translate(0, .2, z), '#1a1a1a'), paint(new THREE.CylinderGeometry(.09, .09, .11, 12).rotateZ(Math.PI / 2).translate(0, .2, z), '#9aa0a8'));
  const scooter = merged(sc); scooter.position.set(101.9, 0, 2.6); scooter.rotation.y = -.5; SS.add(scooter);
  SS.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), GLOW('#fff8e0', 3)), V(101.9 + Math.sin(-.5) * .62, 1.1, 2.6 + Math.cos(-.5) * .62)));
  SS.add(city(100, -30, 18, 9, 0, 30));
}
const shopLight = new THREE.PointLight('#fff2d8', 0, 6, 1.2); shopLight.position.set(100, 2.3, -1.2); SS.add(shopLight);

// ——— CLASSROOM (x = 200) ———
const CL = set('class');
const BOARDTX = ctex(1024, 400, (c, w, h) => { c.fillStyle = '#1f4a3a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(hash(i, 1) * w, hash(i, 2) * h); c.lineTo(hash(i, 3) * w, hash(i, 4) * h); c.stroke(); }
  ctext(c, 'PRAKARYA', w / 2, 90, FONT(600, 90, 'Quicksand'), '#f4f4ec'); ctext(c, 'Rumah-rumahan stik es krim', w / 2, 190, FONT(600, 56, 'Quicksand'), '#f4f4ec');
  ctext(c, '- ada pagar   - jendela bisa dibuka', w / 2, 290, FONT(600, 46, 'Quicksand'), '#f2e08a'); });
const POSTX = ctex(300, 400, (c, w, h) => { c.fillStyle = '#fff6d8'; c.fillRect(0, 0, w, h); ctext(c, 'AYO', w / 2, 80, FONT(600, 70), '#d84a4a'); ctext(c, 'MEMBACA', w / 2, 160, FONT(600, 56), '#2a6ab0'); c.fillStyle = '#3aa86a'; c.fillRect(70, 220, 160, 120); c.fillStyle = '#f4f4ec'; c.fillRect(148, 220, 4, 120); });
const HOUSE_C = stickHouse(), SCORE = new THREE.Group();
{
  const P_ = [...tiles(196.5, 203.5, -4, 3, '#e8e4dc', '#dedad0', .5)];
  P_.push(...wallX(196.5, 203.5, -4, 3.2, .12, '#f2ecd8', [], '#c8b890'), ...wallZ(-4, 3, 196.5, 3.2, .12, '#f2e8d0', [], '#c8b890'));
  P_.push(...wallZ(-4, 3, 203.5, 3.2, .12, '#f2e8d0', [[-1.9, .95, 1.2, 1.2], [.9, .95, 1.2, 1.2]], '#c8b890'), box(7, .02, 7, 200, 3.2, -.5, '#f8f6f0'));
  for (const z of [-1.9, .9]) P_.push(box(.14, .05, 1.3, 203.5, .92, z, '#e8e0c8'), box(.06, 1.2, .05, 203.52, 1.55, z, '#8a6a4a'), box(.06, .05, 1.2, 203.52, 1.55, z, '#8a6a4a'));
  P_.push(box(3.2, 1.25, .06, 200, 1.85, -3.92, '#6a4a30'), box(3.3, .06, .14, 200, 1.2, -3.88, '#6a4a30'));
  P_.push(rbox(1.3, .06, .65, 200, .76, -2.65, '#9a7a5a', .3), rbox(1.25, .7, .05, 200, .4, -2.36, '#8a6a4a', .1), ...[[199.4, -2.9], [200.6, -2.9]].map(([x, z]) => box(.05, .72, .5, x, .36, z, '#7a5a3a')));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const x = 198.9 + c * 2.2, z = -1.0 + r * 1.2;
    P_.push(rbox(1.1, .04, .5, x, .62, z, '#c8a878', .3), box(1.05, .3, .03, x, .47, z - .24, '#8a6a4a'), ...[[-.5, -.2], [.5, -.2], [-.5, .2], [.5, .2]].map(([dx, dz]) => cyl(.018, .018, .6, x + dx, .3, z + dz, '#5a5a60', 6)));
    for (const dx of [-.28, .28]) P_.push(...at([rbox(.36, .035, .34, 0, .4, 0, '#c8a878', .3), rbox(.36, .3, .03, 0, .6, -.17, '#c8a878', .3), ...[[.15, .15], [-.15, .15], [.15, -.15], [-.15, -.15]].map(([a, b]) => cyl(.014, .014, .4, a, .2, b, '#5a5a60', 5))], x + dx, z + .45)); }
  P_.push(...plant(196.9, 0, -3.6, .9, '#d8c8a8', 9), box(.6, .4, .03, 198.0, 2.25, -3.92, '#fff6d8'));
  CL.add(merged(P_));
  CL.add(at3(plane(3.0, 1.15, new THREE.MeshStandardMaterial({ map: BOARDTX.tex, roughness: .9 })), V(200, 1.86, -3.885)));
  const pp = plane(.5, .66, texMat(POSTX)); pp.position.set(196.57, 1.9, -1.4); pp.rotation.y = Math.PI / 2; CL.add(pp);
  CL.add(merged([box(30, .1, 30, 215, -.06, 0, '#7aa85a'), box(.3, 1.2, 30, 207, .6, 0, '#c8c0b0')]));   // the schoolyard outside the window
  HOUSE_C.position.set(200, .79, -2.62); CL.add(HOUSE_C);
}

// ——— THE GROWN-UP'S FLAT (x = 300): same layout as the old living room — sofa left, the kid's door right ———
const FL = set('flat');
const KIDTX = ctex(300, 300, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd04a'; c.beginPath(); c.arc(220, 70, 40, 0, TAU); c.fill(); c.fillStyle = '#4a9a4a'; c.fillRect(0, 230, w, 70);
  c.fillStyle = '#d84a4a'; c.fillRect(70, 140, 120, 90); c.fillStyle = '#8a3a2a'; c.beginPath(); c.moveTo(55, 140); c.lineTo(130, 80); c.lineTo(205, 140); c.fill(); ctext(c, 'RUMAHKU', w / 2, 30, FONT(600, 34, 'Quicksand'), '#2a4aa8'); });
const PHONE_P = new THREE.Group(), PSCREEN = GLOW('#cfe4ff', 1.6);
{
  const P_ = [];
  for (let x = 296.5; x < 303.5; x += .25) P_.push(box(.24, .02, 7, x + .125, -.01, .5, ['#b08a62', '#a8825a', '#b8926a'][Math.round(x * 4) % 3]));
  P_.push(...wallX(296.5, 303.5, -3, 3.0, .12, '#e8e6e2', [[301.4, 0, .9, 2.1]], '#f4f4f2'), ...wallZ(-3, 4, 296.5, 3.0, .12, '#dcdad6', [[-.4, .8, 1.6, 1.5]], '#f4f4f2'), ...wallZ(-3, 4, 303.5, 3.0, .12, '#dcdad6', [], '#f4f4f2'), box(7, .02, 7, 300, 3.0, .5, '#f8f8f6'));
  P_.push(box(2.4, .02, 2.2, 301.4, 0, -4.1, '#c8b8a0'), box(2.4, 3, .1, 301.4, 1.5, -5.2, '#e8d8f0'), box(.1, 3, 2.2, 300.2, 1.5, -4.1, '#e8d8f0'), box(.1, 3, 2.2, 302.6, 1.5, -4.1, '#e8d8f0'), rbox(1.1, .4, 1.5, 301.9, .2, -4.3, '#f8c8d8', .2));
  P_.push(paint(new THREE.BoxGeometry(.86, 2.06, .04).translate(.43, 1.03, 0).rotateY(-1.9).translate(300.97, 0, -3.02), '#f4f4f2'));
  P_.push(...at(sofaGeo('#5a6a7a', '#2a2a2e', 2.1), 298.6, -2.45), rbox(.9, .04, .5, 298.6, .4, -1.3, '#f4f4f2', .3), ...[[298.2, -1.5], [299.0, -1.5], [298.2, -1.1], [299.0, -1.1]].map(([x, z]) => cyl(.015, .015, .38, x, .19, z, '#2a2a2e', 6)));
  P_.push(box(2.6, .02, 1.8, 298.7, .005, -1.4, '#d8cfc0'), rbox(1.6, .4, .4, 296.75 + .2, .2, .6, '#3a3a3e', .1), rbox(.06, .8, 1.4, 296.62, 1.25, .6, '#151518', .1));
  P_.push(...plant(302.9, 0, 3.0, 1.1, '#f4f4f2', 13), cyl(.02, .02, 1.5, 297.0, .75, -2.6, '#2a2a2e', 6), lathe([[0, 0], [.16, -.2], [.17, -.21], [0, -.04]], 14, '#f4f0e8').translate(297.0, 1.7, -2.6));
  P_.push(box(.42, .42, .03, 302.0, 1.6, -2.93, '#ffffff'));
  FL.add(merged(P_));
  FL.add(at3(plane(.36, .36, texMat(KIDTX)), V(302.0, 1.6, -2.91)));
  FL.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), GLOW('#ffe8c0', 1.6)), V(297.0, 1.6, -2.6)));
  const cty = city(260, 0, 16, 5, -10, 30); FL.add(cty);
  PHONE_P.add(merged([rbox(.075, .15, .009, 0, 0, 0, '#1a1a1e', .3)])); const scr = new THREE.Mesh(new THREE.PlaneGeometry(.066, .135), PSCREEN); scr.position.z = .0052; PHONE_P.add(scr); scene.add(PHONE_P);
}
const phoneLight = new THREE.PointLight('#bcd8ff', 0, 1.2, 1.5); scene.add(phoneLight);
const SET_OF = { jam: 'house', pintu: 'house', freeze: 'house', zoom: 'house', lupa: 'house', kunci: 'house', warung: 'street', koh: 'street', mak20: 'street', dapur: 'house', makan: 'house',
  ukur: 'house', lem: 'house', genteng: 'house', tidur: 'house', jam3: 'house', bangun: 'house', reveal: 'house', kelas: 'class', jendela: 'class', jawab: 'class', guru2: 'class',
  tahun: 'flat', cucu: 'flat', freeze2: 'flat', telpon: 'flat', nenek: 'house', cta: 'house' };


// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//          zenith     horizon    hemi sky   hemi gnd   hemiI keyCol     keyI  key dir         rimCol     rimI
const LIT = {
  night: ['#0a0e1c', '#1a2238', '#ffe8c8', '#5a4a3a', .75, '#ffe2b8', 2.1, [.35, 1, .55], '#7a9ad8', .6],     // the house at night: warm ceiling lamp
  late: ['#05070e', '#0c1020', '#d8c8b0', '#3a3028', .5, '#ffd8a0', 2.0, [.25, 1, .4], '#5a7ab8', .5],       // 03:00
  street: ['#05070e', '#141a2c', '#9aa8d0', '#3a3a40', .55, '#ffd9a0', 2.0, [-.5, 1, .9], '#6a8ad8', .9],
  class: ['#6a9ad8', '#d8e8f4', '#f4f6ff', '#8a8478', 1.0, '#fff6e6', 2.4, [.9, .9, .4], '#ffe0b0', .5],
  flat: ['#0a0e1c', '#1c2440', '#e8e4f0', '#4a4448', .7, '#fff0dc', 1.8, [-.4, 1, .6], '#8ab0ff', .7],
  nenek: ['#0a0e1c', '#1a2238', '#ffe0b8', '#5a4030', .7, '#ffd8a8', 2.2, [-.6, 1, .7], '#ffb070', 1.0],
};
const LIT_OF = { warung: 'street', koh: 'street', mak20: 'street', jam3: 'late', bangun: 'late', reveal: 'late', kelas: 'class', jendela: 'class', jawab: 'class', guru2: 'class',
  tahun: 'flat', cucu: 'flat', freeze2: 'flat', telpon: 'flat', nenek: 'nenek', cta: 'nenek' };

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id;
  switch (id) {
    case 'jam': case 'jam3': look(V(-.35, 2.28, lerp(-2.0, -2.25, u)), V(-.35, 2.3, -2.92), 40, .4); break;
    case 'pintu': look(V(lerp(.25, .15, u), 1.3, lerp(2.4, 2.0, u)), V(.15, .95, -2.3), 48, .1); break;
    case 'freeze': look(V(-.8, 1.3, -.75), V(-1.02, 1.18, -2.05), 40, .25); break;
    case 'zoom': { const z = eo(seg(t, T.shout, T.shout + .28)); look(V(-.95, 1.6, lerp(.9, -.35, z)), V(-1.02, 1.56, -1.75), lerp(46, 32, z), .25); break; }
    case 'lupa': look(V(1.85, 1.05, -1.2), V(1.38, .82, -2.72), lerp(34, 31, u), .4); break;
    case 'kunci': look(V(1.5, 1.45, 2.7), V(3.0, 1.15, .9), 44, .15); break;
    case 'warung': look(V(lerp(100.3, 100.2, u), 1.4, lerp(6.4, 5.6, u)), V(100, 1.35, 0), 46, .1); break;
    case 'koh': look(V(100.55, 1.55, 1.15), V(100.05, 1.6, -.45), 30, .35); break;
    case 'mak20': look(V(99.75, 1.55, -.15), V(100.2, 1.6, .95), 30, .35); break;
    case 'dapur': look(V(lerp(1.95, 1.85, u), 1.75, 3.5), V(1.85, .95, .6), 42, .15); break;
    case 'makan': look(V(1.85, 1.22, 1.85), V(1.85, 1.05, .3), 36, .3, 1.5); break;
    case 'ukur': look(V(lerp(1.55, 1.65, u), 1.5, .05), V(1.8, .95, 1.25), 36, .35); break;
    case 'lem': look(V(1.72, 1.3, .35), V(1.8, 1.0, 1.45), 36, .4); break;
    case 'genteng': look(V(lerp(1.75, 1.65, u), 1.45, 1.65), V(1.5, 1.0, .45), 38, .3); break;
    case 'tidur': look(V(lerp(-2.2, -2.05, u), 1.05, .2), V(-1.0, .65, -2.0), 40, .35, 2.2); break;
    case 'bangun': look(V(-.55, 1.1, -.95), V(-1.65, .78, -2.05), 40, .35); break;
    case 'reveal': { const a = lerp(-.55, .35, eio(u)), r = lerp(1.05, .82, u); look(V(1.95 + Math.sin(a) * r, lerp(1.25, 1.12, u), .82 + Math.cos(a) * r), V(1.95, .93, .82), 36, .45); break; }
    case 'kelas': look(V(lerp(199.7, 199.8, u), 1.38, lerp(-.35, -.6, u)), V(200.0, 1.0, -2.7), 40, .25); break;
    case 'jendela': look(V(201.3, 1.38, -1.15), V(203.6, 1.45, -1.9), lerp(34, 30, u), .4); break;
    case 'jawab': look(V(199.9, 1.0, -2.9), V(199.4, .9, -2.2), 32, .45); break;
    case 'guru2': look(V(199.95, 1.55, -1.75), V(200.35, 1.55, -3.05), 30, .4); break;
    case 'cucu': look(V(300.6, .95, lerp(-.5, -.75, u)), V(301.35, .75, -2.7), 36, .3); break;
    case 'tahun': look(V(lerp(300.25, 300.15, id === 'cucu' ? u : 0), 1.35, id === 'cucu' ? lerp(3.4, 2.9, u) : 3.6), V(300.15, .95, -2.3), 46, .1); break;
    case 'freeze2': look(V(297.95, 1.6, -1.05), V(297.95, .72, -2.3), 36, .35); break;
    case 'telpon': look(V(lerp(299.3, 299.25, u), 1.28, -.75), V(299.0, 1.2, -2.0), 34, .35); break;
    case 'nenek': case 'cta': look(V(lerp(2.0, 2.1, seg(t, 78.5, 84)), 1.5, 1.45), V(2.85, 1.3, -.55), 36, .3); break;
    default: look(V(0, 1.5, 3), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
const _o = new THREE.Object3D(), _w = V();
const worldOfHand = (P, side) => { P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; return A.el.localToWorld(_w.set(0, -.31, .0)).clone(); };
const holdAt = (obj, P, side, off = V(), rot = null) => { obj.visible = true; P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; obj.position.copy(A.el.localToWorld(V(0, -.3, 0).add(off))); const q = new THREE.Quaternion(); A.el.getWorldQuaternion(q); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); };
const lie = (P, pos, yaw, roll) => { P.g.position.copy(pos); P.g.rotation.set(0, yaw, 0); P.g.rotateZ(roll); };
const blink = (t, k = 0) => ((t * .9 + k * .37) % 3.1) < .12;
const MAKPOS = V(-1.0, 0, -2.05), DOORPOS = V(1.4, 0, -2.78);
function placeAll(t, sh) {
  for (const P of PEOPLE) { P.g.visible = false; P.arms.forEach(A => { A.hand.visible = true; A.fist.visible = false; }); P.g.rotation.set(0, 0, 0); if (P.skirt) P.skirt.visible = true; }
  for (const o of [SHIRT, KEYS, BAG, RULER, GLUE, GLUE_N, CUTTER, CARDBOARD, PHONE_N, PHONE_P, FROST, ...HELD, ...STRINGS]) o.visible = false;
  MAK.panda.visible = t > 45; MAK.glasses.forEach(m => { m.visible = ['ukur', 'lem'].includes(sh.id); });
  for (const k in SETS) SETS[k].visible = SET_OF[sh.id] === k;
  phoneLight.intensity = 0; shopLight.intensity = 0;
  const id = sh.id, stage = stageAt(t);
  setStage(HOUSE_T, ['nenek', 'cta'].includes(id) ? -1 : stage, id === 'reveal' ? ss(seg(t, T.choir - .1, T.choir + .5)) : 0);
  setStage(HOUSE_C, 5, .5); setStage(HOUSE_OLD, ['nenek', 'cta'].includes(id) ? 5 : -1, .35);
  HOUSE_OLD.visible = ['nenek', 'cta'].includes(id);
  BARS.visible = id === 'dapur' || id === 'makan'; HS.getObjectByName('sketch').visible = t >= T.ukur && t < T.choir;
  JAR.visible = (id === 'makan' || id === 'dapur' || id === 'ukur') ; const js = JAR.userData.js; js.count = id === 'ukur' ? 80 : sticksAt(t);
  for (let k = 0; k < js.count; k++) { _o.position.set((hash(k, 1) - .5) * .08, .01, (hash(k, 2) - .5) * .08); _o.rotation.set((hash(k, 3) - .5) * .5, hash(k, 4) * 3, (hash(k, 5) - .5) * .5); _o.updateMatrix(); js.setMatrixAt(k, _o.matrix); }
  js.instanceMatrix.needsUpdate = true;
  // the clock: 23:00 (hook) → 03:00
  const clockH = id === 'jam3' || t > 45 ? 3 + (t - 45.8) / 3600 : 23 + (t / 3600);
  setClock(HCLOCK, clockH % 12, id === 'jam3' ? 12 + (t - 45.8) : t);
  // ——— HOOK / LEDAKAN ———
  if (['pintu', 'freeze', 'zoom', 'lupa', 'jam'].includes(id)) {
    const fr = t > T.scratch && t < T.unhush + .2;   // frozen mid-fold
    if (id === 'zoom' || id === 'lupa') {
      const up = ss(seg(t, 5.1, 5.45)), p = V(-1.0, 0, lerp(-2.05, -1.65, up));
      const toKid = headTo(p, DOORPOS);
      if (up < 1) sit(MAK, p, toKid * up, { drop: .44 * (1 - up), hands: { L: { p: V(.2, lerp(1.15, 1.0, up), .25), pole: V(1, 0, -.3) }, R: { p: V(-.2, lerp(1.15, 1.0, up), .25), pole: V(-1, 0, -.3) } } });
      else pose(MAK, { pos: p, head: toKid, hands: id === 'zoom' ? HT.hips : { L: HT.hips.L, R: { p: V(-.12, 1.3, .35), pole: V(-1, -.3, 0) } }, lean: id === 'zoom' ? -.05 : 0,
        look: { pitch: id === 'zoom' ? -.12 : .12, yaw: id === 'zoom' ? -toKid + headTo(p, V(-.85, 0, .9)) * .3 : 0 }, face: { brow: 1, open: talk(t, t > T.shout && t < 9.1) + (id === 'zoom' ? .25 : 0), wide: .7 } });
      if (MAK.skirt) MAK.skirt.visible = up >= 1;
    } else {
      const fold = Math.sin(t * 2.2) * .5 + .5, hy = fr ? 1.32 : 1.12 + .08 * fold;
      sit(MAK, MAKPOS, .15, { hands: { L: { p: V(.16, hy, .34), pole: V(1, -.2, -.3) }, R: { p: V(-.16, hy, .34), pole: V(-1, -.2, -.3) } }, look: { pitch: fr ? -.05 : .35, yaw: fr ? .4 : 0 }, face: { wide: fr ? 1 : 0, open: fr ? .35 : 0, shut: !fr && blink(t) } });
      MAK.skirt.visible = false;
      holdAt(SHIRT, MAK, 'L', V(0, -.02, 0)); MAK.g.updateMatrixWorld(true); const a = worldOfHand(MAK, 'L'), b = worldOfHand(MAK, 'R'); SHIRT.position.copy(a).add(b).multiplyScalar(.5).add(V(0, -.02, .02)); SHIRT.rotation.set(fr ? -1.2 : -.3 - .6 * fold, 0, 0);
    }
    if (id !== 'jam' || t > .2) {
      const sway = id === 'lupa' ? .05 * Math.sin(t * 2.4) : 0;
      pose(ANAK, { pos: DOORPOS, head: headTo(DOORPOS, MAKPOS) + sway, hands: id === 'lupa' ? { L: { p: V(.1, .95, -.18), pole: V(1, 0, .4) }, R: { p: V(-.1, .95, -.18), pole: V(-1, 0, .4) } } : { L: { p: V(.22, .95, .12), pole: V(1, 0, -.3) }, R: { p: V(-.08, 1.62, .12), pole: V(-1, -1, 0) } },
        look: { pitch: id === 'lupa' ? .25 : -.05, roll: id === 'lupa' ? .08 : 0 }, face: { brow: id === 'lupa' ? -.6 : -.2, open: talk(t, (t > LINES[0].t && t < 4.4) || (t > 9.6 && t < 15.75), 2), half: id === 'lupa' && !talk(t, t > 9.6 && t < 15.75, 2), shut: blink(t, 2) } });
      if (id === 'lupa') ANAK.legs[0].hp.rotation.y += .3 * Math.sin(t * 3);
    }
  }
  // ——— MISI MALAM ———
  if (id === 'kunci') {
    const w = seg(t, sh.t0, sh.t1), p = V(lerp(2.3, 3.0, w), 0, lerp(.1, 1.25, w)), grab = t > T.keys;
    pose(MAK, { pos: p, head: headTo(p, V(3.5, 0, 2.0)), run: { ph: walkPh(t, 0, 9), amp: .7 }, hands: grab ? { R: { p: V(-.25, 1.2, .3), pole: V(-1, -.3, 0) } } : { R: { p: V(-.3, 1.45, .45), pole: V(-1, -.3, 0) } }, face: { brow: .8 }, lean: .15 });
    if (grab) { holdAt(KEYS, MAK, 'R', V(0, -.05, .02)); KEYS.rotateZ(Math.sin(t * 14) * .5); }
    else { KEYS.visible = true; KEYS.position.set(3.42, 1.4, .8); KEYS.rotation.set(0, Math.PI / 2, 0); }
  } else if (!['kunci'].includes(id)) { KEYS.visible = KEYS.visible; }
  if (['warung', 'koh', 'mak20'].includes(id)) {
    const up = ss(seg(t, T.roll, T.roll + 1.1)); ROLL.position.y = up * 2.55; shopLight.intensity = 3 * up;
    const knock = t > T.knock - .1 && t < T.knock + .8, kk = Math.max(0, Math.sin((t - T.knock) * Math.PI / .3 * 2));
    const mp = V(100.15, 0, .85);
    pose(MAK, { pos: mp, head: Math.PI + .05, hands: knock ? { R: { p: V(-.12, 1.45, .45 + .08 * kk), pole: V(-1, -.5, 0) } } : t > 23.9 ? { R: { p: V(-.18, 1.5, .32), pole: V(-1, -.5, 0) }, L: HT.hips.L } : { L: HT.hips.L },
      look: { pitch: -.05 }, face: { brow: .5, open: talk(t, (t > 19.0 && t < 20.9) || (t > 24.0 && t < 25.9)) } });
    if (t > 23.9) thumbsUp(MAK, 'R', false);
    if (up > .4) pose(KOH, { pos: V(100.05, 0, -.45), head: id === 'mak20' && t > T.ching - .5 ? .1 : 0, hands: t > 21.4 && t < 23.6 ? { L: { p: V(.4, 1.1, .3), pole: V(1, -.3, 0) } } : t > T.ching - .3 ? { R: { p: V(-.12, 1.2, .45), pole: V(-1, -.3, 0) } } : HT.cross,
      look: { pitch: .05, yaw: t > 21.4 && t < 23.6 ? .5 : 0 }, face: { half: true, open: talk(t, t > 21.55 && t < 23.4, 1), smirk: .2 } });
    if (t > T.ching - .3) holdAt(BAG, KOH, 'R', V(0, -.02, .02));
  }
  // ——— SATU KELUARGA DIKORBANKAN ———
  const chairB = V(1.5, 0, .2), chairK = V(2.15, 0, .2);
  if (['dapur', 'makan'].includes(id)) {
    const sleepy = id === 'dapur' && t < 28.2;
    const eat = (k, on) => on ? { p: V(k * .05, 1.5 + .04 * Math.sin(t * 9 + k), .22), pole: V(k, -1, 0) } : null;
    const bf = id === 'makan' && t > T.freezeB, shiver = bf ? .04 * Math.sin(t * 60) * Math.exp(-(t - T.freezeB) * .6) : 0;
    sit(BAPAK, chairB, 0, { hands: bf ? HT.head : id === 'makan' ? { R: eat(-1, true), L: HT.table.L } : HT.table, roll: shiver, look: { pitch: sleepy ? .45 : bf ? -.25 : .05 }, face: { shut: sleepy || bf, open: bf ? .8 : id === 'makan' ? talk(t, true, 1) * .6 : 0, brow: bf ? -1 : 0 } });
    BAPAK.skirt.visible = false;
    sit(KAKAK, chairK, -.08, { hands: id === 'makan' ? { L: eat(1, true), R: HT.table.R } : HT.table, look: { pitch: sleepy ? .5 : .05, roll: sleepy ? .2 : 0 }, face: { shut: sleepy, half: !sleepy, open: id === 'makan' ? talk(t, true, 3) * .5 : 0 } });
    if (id === 'makan') { if (!bf) { holdAt(HELD[0], BAPAK, 'R', V(0, -.02, .03), [Math.PI, 0, 0]); } holdAt(HELD[1], KAKAK, 'L', V(0, -.02, .03), [Math.PI, 0, 0]); }
    const mp = V(2.65, 0, 1.6);
    pose(MAK, { pos: mp, head: headTo(mp, V(1.85, 0, .4)), hands: id === 'dapur' && t > 27.5 && t < 31.0 ? { R: { p: V(-.2, 1.5, .5), pole: V(-1, -.4, 0) }, L: HT.hips.L } : t < T.dump + .4 ? { R: { p: V(-.1, 1.15, .45), pole: V(-1, 0, 0) } } : HT.hips,
      face: { brow: .7, open: talk(t, t > 27.6 && t < 31.0) } });
    if (t < T.dump + .3) holdAt(BAG, MAK, 'R', V(0, -.02, .02));
    MAK.skirt.visible = true;
    if (bf) { FROST.visible = true; BAPAK.g.updateMatrixWorld(true); const hp = BAPAK.neck.localToWorld(V(0, .2, 0)); FROST.children.forEach((f, i) => { const a = i / 8 * TAU + (t - T.freezeB) * 1.5; f.position.copy(hp).add(V(Math.cos(a) * .22, .05 * Math.sin(t * 3 + i), Math.sin(a) * .22)); f.rotation.y = t * 3 + i; f.scale.setScalar(Math.min(1, (t - T.freezeB) * 4)); }); }
  }
  // ——— PROSES PRODUKSI ———
  const mpos = V(1.8, 0, 1.62);
  if (['ukur', 'lem', 'genteng', 'tidur', 'reveal'].includes(id)) {
    if (id === 'ukur') {
      const mv = Math.sin(t * 2.5);
      sit(MAK, mpos, Math.PI, { hands: { L: { p: V(.12, 1.2, .45), pole: V(1, -.3, -.3) }, R: { p: V(-.05 + .05 * mv, 1.2, .5), pole: V(-1, -.3, -.3) } }, look: { pitch: .45 }, face: { brow: .9, half: true } });
      MAK.skirt.visible = false;
      RULER.visible = true; RULER.position.set(1.8, .785, 1.15); RULER.rotation.set(0, .1, 0);
      holdAt(PHONE_N, MAK, 'R', V(0, -.02, 0)); PHONE_N.visible = false;
    }
    if (id === 'lem') {
      const pull = .5 + .5 * Math.sin((t - T.lem) * 5);
      sit(MAK, mpos, Math.PI, { hands: { L: { p: V(.04 + .08 * pull, 1.32, .42), pole: V(1, -.6, 0) }, R: { p: V(-.04 - .08 * pull, 1.32, .42), pole: V(-1, -.6, 0) } }, look: { pitch: .25 }, face: { brow: -.8, open: .2, wide: .4 } });
      MAK.skirt.visible = false;
      const a = worldOfHand(MAK, 'L'), b = worldOfHand(MAK, 'R');
      STRINGS.forEach((m, i) => { m.visible = true; const p = a.clone().add(V(0, -.03 - i * .015, .01 * i)), q = b.clone().add(V(0, -.03 - i * .012, -.01 * i)); const mid = p.clone().add(q).multiplyScalar(.5).add(V(0, -.02 * pull * (i + 1) * .5, 0));
        m.position.copy(mid); m.scale.set(1, p.distanceTo(q), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); });
      GLUE.visible = true; GLUE.position.set(1.62, .785, 1.15); GLUE.rotation.set(0, 0, .0);
    }
    if (id === 'genteng' || id === 'tidur' || id === 'reveal') {
      const cut = id === 'genteng' ? Math.sin((t - T.genteng) * 6) : 0;
      if (id === 'reveal') sit(BAPAK, chairB, .2, { hands: { L: { p: V(.15, 1.0, .35), pole: V(1, 0, 0) }, R: HT.table.R }, look: { pitch: .6, roll: .3 }, face: { shut: true, open: .3 } });
      else sit(BAPAK, chairB, 0, { hands: { L: { p: V(.1, 1.2, .5), pole: V(1, -.3, -.3) }, R: { p: V(-.12 + .03 * cut, 1.21, .5 + .08 * cut), pole: V(-1, -.3, -.3) } }, look: { pitch: .5 }, face: { brow: .6, half: true } });
      BAPAK.skirt.visible = false;
      if (id === 'genteng') { CARDBOARD.visible = true; CARDBOARD.position.set(1.48, .785, .62); CARDBOARD.rotation.set(0, .2, 0); holdAt(CUTTER, BAPAK, 'R', V(0, -.02, .02), [Math.PI / 2, 0, 0]); }
    }
    if (id === 'tidur') {
      lie(ANAK, V(-1.85, .5, -2.25), Math.PI / 2, -Math.PI / 2 + .05);
      pose(ANAK, { pos: V(0, 0, 0), hands: { L: { p: V(.05, 1.35, .2), pole: V(1, 0, 0) }, R: { p: V(-.2, 1.0, .15), pole: V(-1, 0, 0) } }, feet: { L: V(.1, .1, .05), R: V(-.12, .15, .15) }, look: { yaw: .3, pitch: -.2 }, face: { shut: true, open: .35 + .1 * Math.sin(t * 2) } });
      ANAK.g.position.set(-.55, .52, -2.28); ANAK.g.rotation.set(0, 0, 0); ANAK.g.rotateZ(Math.PI / 2 - .05); ANAK.g.rotateY(1.15);
      sit(MAK, mpos, Math.PI, { hands: HT.table, look: { pitch: .4 }, face: { brow: .5, half: true } }); MAK.skirt.visible = false;
      sit(KAKAK, chairK, 0, { hands: { L: { p: V(.1, 1.15, .45) }, R: { p: V(-.1, 1.15, .45) } }, look: { pitch: .5 }, face: { half: true } });
    }
    if (id === 'reveal') {
      sit(KAKAK, chairK, 0, { lean: .55, hands: { L: { p: V(.15, 1.05, .5), pole: V(1, 0, 0) }, R: { p: V(-.15, 1.05, .5), pole: V(-1, 0, 0) } }, look: { pitch: .4, roll: -.4 }, face: { shut: true } });
    }
  }
  if (id === 'bangun') {
    const kp = V(-.55, .52, -2.28);
    pose(ANAK, { pos: V(0, 0, 0), hands: { L: { p: V(.05, 1.35, .2) }, R: { p: V(-.2, 1.0, .15) } }, feet: { L: V(.1, .1, .05), R: V(-.12, .15, .15) }, look: { yaw: .4, pitch: -.2 }, face: { shut: t < 48.0, half: t >= 48.0, open: t > 48.2 ? .25 : 0 } });
    ANAK.g.position.copy(kp); ANAK.g.rotation.set(0, 0, 0); ANAK.g.rotateZ(Math.PI / 2 - .05); ANAK.g.rotateY(1.15);
    const mp = V(-2.05, 0, -1.7);
    pose(MAK, { pos: mp, head: headTo(mp, V(-1.5, 0, -2.28)), drop: .5, lean: .35, feet: { L: V(.14, .09, -.3), R: V(-.14, .09, .25) }, hands: { L: { p: V(.1, 1.05, .45), pole: V(1, 0, 0) }, R: HT.hips.R }, look: { pitch: .3, yaw: .1 }, face: { brow: -.3, smirk: .3, half: true, open: talk(t, t > 46.9 && t < 48.6) * .6 } });
    MAK.skirt.visible = false;
  }
  // ——— DI SEKOLAH ———
  if (['kelas', 'jendela', 'jawab', 'guru2'].includes(id)) {
    const gp = V(200.4, 0, -3.15), ap = V(199.4, 0, -2.2);
    const lookWin = id === 'jendela' ? ss(seg(t, 60.8, 61.3)) : id === 'jawab' ? 1 - ss(seg(t, 63.3, 63.7)) : 0;
    pose(GURU, { pos: gp, head: -.25, lean: id === 'kelas' ? .35 : .1, hands: id === 'guru2' ? { R: { p: V(-.2, 1.35, .4), pole: V(-1, -.4, 0) }, L: HT.hips.L } : { L: { p: V(.2, 1.0, .5), pole: V(1, 0, 0) }, R: { p: V(-.2, 1.0, .5), pole: V(-1, 0, 0) } },
      look: { pitch: id === 'kelas' ? .35 : -.05, yaw: id === 'guru2' ? .2 : 0 }, face: { brow: -.2, smirk: .6, wide: id === 'kelas' ? .5 : 0, open: talk(t, (t > 56 && t < 60) || (t > 65.65 && t < 67.2), 1) } });
    pose(ANAKS, { pos: ap, head: headTo(ap, V(200, 0, -2.65)) + lookWin * 1.6, hands: { L: { p: V(.1, .95, -.18), pole: V(1, 0, .4) }, R: { p: V(-.1, .95, -.18), pole: V(-1, 0, .4) } },
      look: { yaw: lookWin * .5, pitch: id === 'jawab' ? .15 : 0 }, face: { smirk: id === 'jawab' ? .4 : 0, half: id === 'jawab', brow: id === 'jawab' ? -.5 : 0, open: talk(t, t > 63.5 && t < 65, 2) } });
    KIDS.forEach((P, i) => { const [x, z] = [[198.62, -.55], [201.38, -.55], [199.18, .65]][i]; sit(P, V(x, 0, z), Math.PI * 0, { drop: .44, hands: { L: { p: V(.15, 1.05, .35) }, R: { p: V(-.15, 1.05, .35) } }, look: { pitch: -.05 }, face: { shut: blink(t, i + 3) } }); });
    // Mak at the window, panda eyes, thumbs up
    const mp = V(204.05, -.15, -1.9), pk = id === 'jendela' ? ss(seg(t, T.peek, T.peek + .5)) : 0;
    if (id === 'jendela' && pk > 0) { pose(MAK, { pos: V(lerp(204.6, 204.05, pk), -.15, -1.9), head: -Math.PI / 2, hands: t > T.thumb ? { R: { p: V(-.16, 1.38, .42), pole: V(-1, -.6, 0) } } : {}, look: { pitch: .1 }, face: { smirk: .7, half: true, brow: .3 } }); thumbsUp(MAK, 'R', t > T.thumb); }
  }
  // ——— ENDING ———
  if (['tahun', 'cucu', 'freeze2', 'telpon'].includes(id)) {
    const sp = V(298.4, .5, -2.25);
    if (id === 'telpon') {
      sit(PAPA, V(299.0, 0, -2.05), 0, { hands: { R: { p: V(-.13, 1.65, .03), pole: V(-1, -.5, 0) }, L: { p: V(.15, 1.0, .3) } }, look: { pitch: .15, yaw: -.1 }, face: { brow: -.7, half: t > 78.6, open: talk(t, t > 77 && t < 77.5) + (t > 78.6 ? .0 : 0), smirk: t > 80.5 ? .4 : 0 } });
      holdAt(PHONE_P, PAPA, 'R', V(0, -.04, .02), [0, Math.PI / 2, 0]); phoneLight.intensity = 0;
    } else {
      const fr = id === 'freeze2';
      pose(PAPA, { pos: V(0, 0, 0), hands: { R: { p: V(-.1, 1.6, fr ? .32 : .4), pole: V(-1, -1, 0) }, L: { p: V(.2, 1.1, .2) } }, feet: { L: V(.1, .09, .1), R: V(-.12, .2, .2) }, look: { pitch: -.6, yaw: id === 'cucu' && t > 72 ? .6 : 0 }, face: { wide: fr ? 1 : 0, open: fr ? .4 : 0, half: !fr && id !== 'cucu', smirk: id === 'tahun' ? .3 : 0 } });
      PAPA.g.position.set(299.5, .5, -2.3); PAPA.g.rotation.set(0, 0, 0); PAPA.g.rotateZ(Math.PI / 2 - .12); PAPA.g.rotateY(1.15);
      holdAt(PHONE_P, PAPA, 'R', V(0, -.04, .03), [Math.PI / 2, 0, 0]); PAPA.g.updateMatrixWorld(true); phoneLight.position.copy(PHONE_P.position).add(V(0, .1, 0)); phoneLight.intensity = .6;
    }
    if (id === 'cucu' || id === 'tahun') { const cp = V(301.4, 0, -2.78); if (id === 'cucu') pose(CUCU, { pos: cp, head: headTo(cp, sp), hands: { L: { p: V(.22, .95, .12) }, R: { p: V(-.08, 1.62, .12), pole: V(-1, -1, 0) } }, face: { open: talk(t, t > 71.3 && t < 75.2, 2), shut: blink(t, 4) } }); }
  }
  if (id === 'nenek' || id === 'cta') {
    const tt = id === 'cta' ? 83.9 : t, np = V(2.65, 0, -.35);
    pose(NENEK, { pos: np, head: -.35, hands: { L: { p: V(.12, 1.64, .05), pole: V(.25, -1, .2) }, R: { p: V(-.2, 1.35 + .05 * ss(seg(tt, 81.5, 82)), .4), pole: V(-1, -.5, 0) } }, look: { pitch: -.05, yaw: .15 }, face: { smirk: .7, half: tt > 82.8, open: talk(tt, tt > 78.7 && tt < 83.4) * .7 } });
    holdAt(PHONE_N, NENEK, 'L', V(0, -.04, .02), [0, -Math.PI / 2, 0]); holdAt(GLUE_N, NENEK, 'R', V(0, -.03, .03), [Math.PI, 0, 0]);
  }
}

// —————————————————— 2D layer ——————————————————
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


const SPEAKER = { Anak: '#6aa8ff', Mak: '#ff8aa8', Koh: '#7ad8a0', 'Bu Guru': '#ffd070', Papa: '#8ae0d8' };
function digital(t, id, text, cx, y, t0, t1) {   // big digital-clock tag: 23.00 / 00.15 / 03.00
  if (t < t0 || t >= t1) return;
  const p = Math.min(1, pop(t, t0, .3)), al = 1 - ss(seg(t, t1 - .2, t1));
  g.save(); g.globalAlpha = al; g.translate(cx, y); g.scale(p, p);
  g.font = '600 120px "Josefin Sans"'; const tw = g.measureText(text).width;
  rr(-tw / 2 - 40, -95, tw + 80, 170, 22, 'rgba(8,10,16,.88)'); g.strokeStyle = '#ff4a3a'; g.lineWidth = 4; g.beginPath(); g.roundRect(-tw / 2 - 40, -95, tw + 80, 170, 22); g.stroke();
  g.shadowColor = '#ff3a2a'; g.shadowBlur = 24; g.fillStyle = '#ff5a48'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore();
  if (t - t0 > .35 && al > .99) shown[id] = { text, box: [cx - tw / 2 - 40, y - 95, cx + tw / 2 + 40, y + 75] };
}
function label(t, id, text, x, y, t0, t1, ax, ay) {   // callout with a leader line to a point on the model
  if (t < t0 || t >= t1) return;
  const p = Math.min(1, pop(t, t0, .3)), al = 1 - ss(seg(t, t1 - .2, t1));
  g.save(); g.globalAlpha = al; g.strokeStyle = '#fff6d8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(lerp(x, ax, p), lerp(y, ay, p)); g.stroke();
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(ax, ay, 9 * p, 0, TAU); g.fill();
  g.font = '600 50px "Josefin Sans"'; const tw = g.measureText(text).width; g.translate(x, y); g.scale(p, p);
  rr(-tw / 2 - 26, -42, tw + 52, 80, 40, 'rgba(255,246,216,.95)'); g.fillStyle = '#5a3a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 2); g.restore();
  if (t - t0 > .35 && al > .99) shown[id] = { text, box: [x - tw / 2 - 26, y - 42, x + tw / 2 + 26, y + 38] };
}
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'jam' || id === 'pintu') digital(t, 'j23', '23.00', W / 2, 360, .25, T.scratch - .05);
  if (id === 'dapur') digital(t, 'j0015', '00.15', W / 2, 330, T.t0015, sh.t1 + .2);
  if (id === 'jam3' || id === 'bangun') digital(t, 'j0300', '03.00', W / 2, 360, T.t0300, 48.6);
  if (id === 'makan' || (id === 'dapur' && t > T.dump + .3)) {   // live stick counter
    const n = sticksAt(t), s = `STIK: ${String(n).padStart(2, '0')}/80`; g.save(); g.font = '600 64px "Josefin Sans"'; const tw = g.measureText(s).width;
    rr(W / 2 - tw / 2 - 34, 1180, tw + 68, 100, 50, n >= 80 ? 'rgba(40,150,80,.92)' : 'rgba(8,10,16,.82)'); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, 1232); g.restore();
    shown.stik = { text: 'STIK: 00/80', box: [W / 2 - tw / 2 - 34, 1180, W / 2 + tw / 2 + 34, 1280] };
  }
  if (id === 'makan' && t > T.freezeB) { const e = seg(t, T.freezeB, T.freezeB + .4); g.save(); g.globalAlpha = ss(e); g.font = '600 76px "Josefin Sans"'; g.fillStyle = '#bfe8ff'; g.strokeStyle = '#2a5a8a'; g.lineWidth = 10; g.textAlign = 'center';
    g.translate(W / 2 - 170, 1000); g.rotate(-.12); g.strokeText('BRRR!', 0, 0); g.fillText('BRRR!', 0, 0); g.restore(); if (t > T.freezeB + .25) shown.brrr = { text: 'BRRR!', box: [W / 2 - 300, 930, W / 2 - 40, 1020] }; }
  if (id === 'tidur') {
    const a = ss(seg(t, T.klien, T.klien + .3)) * (1 - ss(seg(t, sh.t1 - .2, sh.t1 + .2)));
    if (a > 0) { g.save(); g.globalAlpha = a; rr(110, 250, W - 220, 280, 34, 'rgba(8,10,16,.82)');
      g.font = '600 70px "Josefin Sans"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#9ac8ff'; g.fillText('Klien:', 170, 340); g.fillStyle = '#ffffff'; g.fillText('tidur.', 420, 340);
      g.fillStyle = '#ffb070'; g.fillText('Vendor:', 170, 445); g.fillStyle = '#ffffff'; g.fillText('lembur.', 470, 445); g.restore();
      if (a > .99) shown.klien = { text: 'Klien: tidur. Vendor: lembur.', box: [110, 250, W - 110, 530] }; }
  }
  if (id === 'reveal') {
    const pt = (x, y, z) => toScreen(V(x, y, z));
    const [a1, b1] = pt(1.95, .778 + .32, .82 - .05), [a2, b2] = pt(1.95 - .1, .778 + .1, .82 + .13), [a3, b3] = pt(1.95 + .17, .778 + .03, .82 + .12);
    label(t, 'l2l', '2 LANTAI', 300, 330, T.lab1, sh.t1 + .2, a1, b1);
    label(t, 'lsenter', 'LAMPU: SENTER', W - 330, 470, T.lab2, sh.t1 + .2, a2, b2);
    label(t, 'lkolam', 'KOLAM: TUTUP TOPLES', W / 2, 1250, T.lab3, sh.t1 + .2, a3, b3);
    glint(W / 2 + 160, 700, seg(t, T.choir + .2, T.choir + 1.1), 110); glint(W / 2 - 220, 860, seg(t, T.choir + .6, T.choir + 1.5), 70);
  }
  if (id === 'jendela' && t > T.thumb) glint(W / 2 + 80, 720, seg(t, T.thumb, T.thumb + .8), 80);
  if (id === 'guru2' && t > T.nilai) {   // the teacher's red "100"
    const s = t - T.nilai, sc = s < .12 ? lerp(2.4, 1, ei(s / .12)) : 1; g.save(); g.translate(W / 2 + 210, 560); g.rotate(-.18); g.scale(sc, sc); g.globalAlpha = Math.min(1, s / .06);
    g.strokeStyle = '#d61f2a'; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 0, 190, 130, 0, 0, TAU); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(-170, 105); g.quadraticCurveTo(0, 170, 180, 95); g.stroke();
    g.font = '600 170px "Josefin Sans"'; g.fillStyle = '#d61f2a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('100', 0, 12); g.restore();
    if (s > .15) shown.cien = { text: '100', box: [W / 2 + 20, 430, W / 2 + 400, 690] };
  }
  if (id === 'tahun' || id === 'cucu') tag(t, 'tahun', '20 TAHUN KEMUDIAN', W / 2, 400, T.tahun, T.tahun + 3.7, { size: 80, plate: 'rgba(8,10,16,.82)', stagger: .02 });
  if (id === 'cta') {
    const a = ss(seg(t, T.cta, T.cta + .35)); g.save(); g.globalAlpha = .55 * a; g.fillStyle = '#05060a'; g.fillRect(0, 0, W, H); g.globalAlpha = a;
    const y = 760 + (1 - a) * 40; rr(90, y, W - 180, 330, 40, '#fff6e0'); g.font = '600 72px "Josefin Sans"'; g.fillStyle = '#3a2410'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Tag orang yang', W / 2, y + 110); g.fillText('Maknya kayak gini.', W / 2, y + 205); g.fillStyle = '#d84a4a'; g.beginPath(); g.moveTo(W / 2 - 26, y + 270); g.lineTo(W / 2 + 26, y + 270); g.lineTo(W / 2, y + 300); g.fill(); g.restore();
    if (a > .99) shown.cta = { text: 'Tag orang yang Maknya kayak gini.', box: [90, y, W - 90, y + 330] };
  }
  const L = subAt(t);
  if (L && id !== 'cta') {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.38 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'center';
    const top = SUB_Y + 2 - (lines.length - 1) / 2 * 58;
    g.font = '600 30px "Josefin Sans"'; const nw = g.measureText(L.who.toUpperCase()).width; rr(W / 2 - nw / 2 - 18, top - 82, nw + 36, 44, 22, SPEAKER[L.who] || '#ffffff');
    g.fillStyle = '#10141e'; g.fillText(L.who.toUpperCase(), W / 2, top - 59);
    g.font = SUB_FONT; lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, W / 2, top + i * 58); });
    g.restore();
  }
}

// —————————————————— render(t) ——————————————————
function render(t0) {
  const sh = shotAt(t0);
  // freezes: the hook (Mak mid-fold), the callback (Papa), the end card holds the last frame
  const t = sh.id === 'cta' ? T.cut - .05 : t0;
  placeAll(t, sh);
  cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  const shake = (sh.id === 'zoom' && t > T.shout ? .012 * Math.exp(-(t - T.shout) * 4) : 0) + (sh.id === 'makan' && t > T.freezeB ? .004 * Math.exp(-(t - T.freezeB) * 2) : 0);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = .02; camera.far = 400; camera.updateProjectionMatrix();
  const L = LIT[LIT_OF[sh.id] || 'night'];
  hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4];
  key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg, kd = V(...L[7]).normalize();
  key.position.copy(tg).add(kd.multiplyScalar(30)); key.target.position.copy(tg);
  const ext = clamp(CAM.pos.distanceTo(tg) * .9 + 1.5, 2, 20);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  post.comp.zen.value.set(L[0]); post.comp.hor.value.set(L[1]); post.comp.stars.value = 0; post.comp.time.value = t;
  post.comp.hz0.value = 60; post.comp.hz1.value = 240;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade;
  const fr = (sh.id === 'freeze' && t0 > T.scratch) || (sh.id === 'freeze2');
  gd.sat.value = fr ? .55 : sh.id === 'reveal' ? 1.12 : sh.id === 'nenek' || sh.id === 'cta' ? 1.08 : 1.04;
  gd.contrast.value = .1; gd.lift.value.setRGB(.012, .012, .02); gd.vig.value = sh.id === 'reveal' ? .38 : .24;
  let flash = (sh.id === 'zoom' && t > T.shout ? .2 * Math.exp(-(t - T.shout) * 10) : 0) + (sh.id === 'reveal' ? .35 * Math.exp(-Math.max(0, t - T.choir) * 3) * (t > T.choir ? 1 : 0) : 0) + (sh.id === 'guru2' && t > T.nilai ? .15 * Math.exp(-(t - T.nilai) * 10) : 0);
  gd.flash.value = flash;
  gd.tint.value.setRGB(1, 1, 1);
  if (sh.id === 'zoom') gd.tint.value.setRGB(1.08, .97, .95);
  if (sh.id === 'reveal') { const w = ss(seg(t, T.choir, T.choir + .8)); gd.tint.value.setRGB(1 + .08 * w, 1 + .02 * w, 1 - .06 * w); }
  if (sh.id === 'nenek' || sh.id === 'cta') gd.tint.value.setRGB(1.06, 1.0, .92);
  post.composer.render();
  hud(t0, sh);
}
window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

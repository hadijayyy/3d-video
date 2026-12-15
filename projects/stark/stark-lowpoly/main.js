// Stark Industries Dipegang Danantara — Low-poly office parody (9:16, 92 s)
// Generic designs only: a red-gold visor armour, a green-cloaked masked villain, a long-haired caped hero with a hammer, a bearded man.
// No real logos, people or brand marks; "Danantara" appears only as plain text. Eight small sets 100 m apart along x,
// perspective camera per shot (hard cuts), depth of field; render(t) is pure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt, SNACK_T, COUGH, KOM_T } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, wavyPlane, drapedCloth, plant, officeChair, banquetChair, mug, bottle, lampDesk, laptop, gooseMic, rbox, cyl, sph, tor, lathe, tube, shade } from './kit.js';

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
function makeHelmet() {
  const g = new THREE.Group(), P_ = [];
  P_.push(paint(new THREE.SphereGeometry(.14, 18, 12).scale(1, 1.1, 1.08).translate(0, .17, -.005), RED));
  P_.push(paint(new THREE.SphereGeometry(.147, 18, 8, Math.PI / 2 - 1.0, 2.0, 1.5, 1.05).scale(1, 1.1, 1.08).translate(0, .17, 0), GOLD));          // gold jaw / face plate
  P_.push(paint(new THREE.CylinderGeometry(.152, .152, .024, 20, 1, true, -1.05, 2.1).translate(0, .222, 0), GOLD));                               // brow
  P_.push(paint(new THREE.CylinderGeometry(.153, .153, .052, 20, 1, true, -1.1, 2.2).translate(0, .188, 0), '#0e1620'));                           // visor
  P_.push(paint(new THREE.CylinderGeometry(.12, .092, .1, 14).translate(0, .06, 0), RED), rbox(.09, .04, .05, 0, .045, .112, GOLD, .35));
  P_.push(box(.06, .005, .01, 0, .092, .148, '#2a1a10'));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) P_.push(paint(new THREE.BoxGeometry(.035, .006, .01).rotateY(s * .9).translate(s * .112, .1 + i * .016, .082), '#2a1a10'));
    P_.push(paint(new THREE.CylinderGeometry(.05, .05, .034, 14).rotateZ(Math.PI / 2).translate(s * .148, .165, -.01), GOLD), paint(new THREE.TorusGeometry(.04, .007, 5, 14).rotateY(Math.PI / 2).translate(s * .166, .165, -.01), RED));
    P_.push(paint(new THREE.CylinderGeometry(.022, .022, .01, 10).rotateZ(Math.PI / 2).translate(s * .17, .165, -.01), '#1a1a1e'));
  }
  P_.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, .27, .1), V(0, .325, .02), V(0, .315, -.08), V(0, .25, -.15)]), 14, .013, 5), GOLD));
  for (let i = 0; i < 3; i++) P_.push(paint(new THREE.CylinderGeometry(.11 - i * .006, .115 - i * .006, .018, 16, 1, true, Math.PI - 1.4, 2.8).translate(0, .04 - i * .022, -.01), i % 2 ? GOLD : RED));
  g.add(mesh(mergeGeometries(P_.filter(Boolean)), VCM));
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fe9ff').multiplyScalar(2.4), toneMapped: false });
  const slit = new THREE.Mesh(new THREE.CylinderGeometry(.1545, .1545, .01, 20, 1, true, -.95, 1.9).translate(0, .19, 0), glowM); g.add(slit);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.014, 10).rotateY(s * Math.PI / 2).translate(s * .172, .165, -.01), glowM); g.add(e); }
  return { g, glowM, slit };
}
const ARM = person({ skin: RED, shirt: RED, trousers: DRED, lower: DRED, sleeve: DRED, forearm: RED, gloves: GOLD, knuckles: RED, cuff: GOLD, shoes: RED, sole: GOLD, boot: true, shin: RED, noHead: true, mat: VCM, belt: GOLD, buckle: '#f2d06a',
  armUp: s => [halfCap(.105, .02, RED, .75), halfCap(.09, -.035, GOLD, .7), halfCap(.078, -.08, RED, .6), cyl(.062, .056, .14, 0, -.2, 0, GOLD, 10)],
  armLo: s => [lathe([[.04, -.06], [.048, -.12], [.056, -.2], [.06, -.225], [.05, -.235]], 12, RED), tor(.044, .007, 0, -.09, 0, GOLD, Math.PI / 2, 12)],
  legUp: s => [rbox(.15, .28, .07, 0, -.2, .06, RED, .3), rbox(.05, .26, .14, s * .08, -.2, 0, GOLD, .3)],
  legLo: s => [paint(new THREE.SphereGeometry(.072, 12, 6, 0, TAU, 0, Math.PI * .55).rotateX(Math.PI / 2).scale(1, 1, .8).translate(0, -.01, .045), GOLD), rbox(.1, .26, .05, 0, -.19, .05, RED, .3), tor(.064, .008, 0, -.3, 0, GOLD, Math.PI / 2, 12)],
});
const ARMH = makeHelmet(); ARMH.g.scale.setScalar(1.05); ARM.neck.add(ARMH.g);
addTo(ARM.body, [rbox(.38, .24, .1, 0, 1.31, .085, RED, .3), rbox(.36, .2, .08, 0, 1.31, -.085, RED, .3), tor(.07, .014, 0, 1.3, .14, GOLD, 0, 16),
  box(.12, .012, .01, -.1, 1.36, .136, GOLD), box(.12, .012, .01, .1, 1.36, .136, GOLD), box(.012, .14, .01, 0, 1.22, .134, GOLD),
  ...[0, 1, 2].flatMap(r => [-1, 1].map(s => rbox(.075, .045, .03, s * .045, 1.15 - r * .055, .112 - r * .004, r % 2 ? GOLD : RED, .35))),
  ...[-1, 1].map(s => rbox(.06, .14, .16, s * .175, .98, 0, GOLD, .3)), paint(new THREE.CylinderGeometry(.09, .1, .05, 14, 1, true).translate(0, 1.48, 0), GOLD)], VCM);
const chestM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const chest = new THREE.Mesh(new THREE.CircleGeometry(.055, 18), chestM); chest.position.set(0, 1.3, .142); ARM.body.add(chest);
const setArmorPower = (k, warm = false) => {   // k = 0 (dead) … 1 (full)
  chestM.color.set(warm ? '#ffc870' : '#9ff0ff').multiplyScalar(.15 + 2.6 * k); chest.visible = true;
  ARMH.glowM.color.set(warm ? '#ffd890' : '#8fe9ff').multiplyScalar(.1 + 2.4 * k);
};

// the villain: green tunic and folded cloak, hood, metal gauntlets/boots, a riveted steel mask; under it a neatly bearded man
const STEEL = '#8a9098', DGREEN = '#244a2a';
const DOOM = person({ skin: '#e2b08a', hair: { style: 'side', color: '#2a1d16', seed: 4 }, beard: { color: '#2a1d16', kind: 'goatee' }, eye: '#3a2a1a', shirt: '#2f4a2c', lower: '#2f4a2c', trousers: '#4a5058', sleeve: '#2f4a2c', forearm: STEEL, cuff: '#6a7078', gloves: '#7a8088', knuckles: '#9aa0a8', shoes: STEEL, sole: '#2a2e34', boot: true, shin: STEEL, belt: '#3a2a1a', buckle: '#c9a24a',
  armLo: s => [lathe([[.042, -.05], [.05, -.14], [.06, -.2], [.064, -.215], [.045, -.22]], 12, STEEL)], legLo: s => [paint(new THREE.SphereGeometry(.07, 10, 6, 0, TAU, 0, Math.PI * .55).rotateX(Math.PI / 2).scale(1, 1, .8).translate(0, 0, .045), STEEL)] });
addTo(DOOM.body, [foldedCloak(.19, .3, .5, 0, TAU, 12, .012, '#2f4a2c').translate(0, 1.0, 0), rbox(.07, .07, .04, .12, .98, .12, '#3a2a1a', .3), rbox(.07, .07, .04, -.12, .98, .12, '#3a2a1a', .3)], VCS);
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
MASK.scale.set(1, 1, 1.16);
const CLOAK = new THREE.Group(); CLOAK.position.set(0, 1.47, -.02); DOOM.body.add(CLOAK);
addTo(CLOAK, [foldedCloak(.27, .6, 1.38, Math.PI - 2.0, 4.0, 16, .028, DGREEN)], VCS);
addTo(DOOM.body, [paint(new THREE.CylinderGeometry(.2, .33, .16, 16, 1, true).translate(0, 1.42, 0), DGREEN), paint(new THREE.CylinderGeometry(.032, .032, .012, 12).rotateX(Math.PI / 2 - .4).translate(.13, 1.42, .16), '#c9a24a'),
  paint(new THREE.CylinderGeometry(.032, .032, .012, 12).rotateX(Math.PI / 2 - .4).translate(-.13, 1.42, .16), '#c9a24a'), tube([V(-.13, 1.42, .17), V(0, 1.39, .2), V(.13, 1.42, .17)], .005, '#c9a24a', 10, 4)], VCS);
const doomFace = (masked, hooded) => { MASK.visible = masked; HOOD.visible = hooded; DOOM.hair.visible = !masked && !hooded; };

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
const SPARKS = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), GLOW('#9fdcff', 3)); m.visible = false; scene.add(m); return m; });
function sparks(t, center, rate, size = .3) {   // little zig-zag lightning around a point; rate 0..1 = how many segments flicker
  const fr = Math.floor(t * 24);
  SPARKS.forEach((m, i) => {
    const on = hash(i + fr * 3, 7) < rate; m.visible = on; if (!on) return;
    const a = V((hash(i, fr) - .5) * size, (hash(i, fr + 1) - .5) * size, (hash(i, fr + 2) - .5) * size).add(center);
    const b = a.clone().add(V((hash(i, fr + 3) - .5) * size * .7, (hash(i, fr + 4) - .5) * size * .7, (hash(i, fr + 5) - .5) * size * .7));
    m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(1, a.distanceTo(b), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  });
}
const sparksOff = () => SPARKS.forEach(m => { m.visible = false; });

// supporting cast
const H2 = person({ skin: '#c98d62', hair: { style: 'short', color: '#120d0b', seed: 2 }, beard: { color: '#120d0b', kind: 'goatee' }, shirt: '#5a3a8a', lower: '#5a3a8a', trousers: '#3a2a5a', sleeve: '#5a3a8a', gloves: '#2a2030', cuff: '#d9a33a', shoes: '#2a2030', boot: true, belt: '#d9a33a', buckle: '#f2d06a' });
addTo(H2.body, [rbox(.32, .1, .04, 0, 1.36, .118, '#6e4aa8', .3), ...[-1, 1].map(s => halfCap(.08, 1.44, '#4a2a7a', .7).translate(s * .22, 0, 0))]);
const H3 = person({ skin: '#f2c9a5', hair: { style: 'bun', color: '#8a2a1a', seed: 5 }, eye: '#2a6a4a', shirt: '#1f6a6a', lower: '#1f6a6a', trousers: '#173f40', sleeve: '#1f6a6a', gloves: '#173f40', shoes: '#173f40', boot: true, belt: '#c8ccd4' });
const STAFF = person({ skin: '#c98d62', shirt: '#7a5aa8', lower: '#2a2a3a', trousers: '#2a2a3a', sleeve: '#7a5aa8', cuff: '#5a3a88', brow: '#2a1d16', eye: '#2a1a10', shoes: '#1a1a1a', collar: '#efe8f8' });
{ const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74); addTo(STAFF.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), '#3f7090'), foldedCloak(.12, .27, .26, 0, TAU, 10, .01, '#3f7090').translate(0, .1, 0)], VCS);
  glasses(STAFF); addTo(STAFF.body, [box(.06, .03, .01, .1, 1.35, .13, '#f4f4f0'), cyl(.006, .006, .02, -.1, 1.3, .131, '#d9a33a', 6)]); }
const SATPAM = person({ skin: '#8d5a3b', hair: { style: 'short', color: '#120d0b', seed: 8 }, beard: { color: '#120d0b', kind: 'moustache' }, shirt: '#eeeee8', lower: '#1f2a44', trousers: '#1f2a44', sleeve: '#eeeee8', cuff: '#d8d8d2', shoes: '#0e0e0e', belt: '#111111', buckle: '#c8ccd4', collar: '#eeeee8' });
{ const navy = '#1f2a44';
  addTo(SATPAM.neck, [paint(new THREE.CylinderGeometry(.142, .135, .085, 16).translate(0, .29, -.005), navy), paint(new THREE.CylinderGeometry(.15, .15, .012, 16, 1, false, -1.2, 2.4).scale(1, 1, 1.5).translate(0, .255, .03), '#101010'),
    rbox(.045, .045, .012, 0, .3, .142, '#d9a33a', .3), box(.27, .012, .14, 0, .332, -.005, navy)]);
  addTo(SATPAM.body, [rbox(.13, .03, .11, .2, 1.48, 0, navy, .3), rbox(.13, .03, .11, -.2, 1.48, 0, navy, .3), rbox(.06, .07, .01, .1, 1.33, .136, '#d9a33a', .3), box(.07, .018, .01, -.1, 1.37, .136, navy),
    rbox(.07, .055, .012, -.1, 1.31, .135, '#e2e2dc', .2), rbox(.07, .055, .012, .1, 1.24, .132, '#e2e2dc', .2), rbox(.04, .09, .03, -.17, .93, .1, '#151515', .3), cyl(.012, .012, .3, -.21, .85, .03, '#151515', 6),
    rbox(.045, .07, .025, .13, 1.2, .14, '#2a2a2e', .3), cyl(.004, .004, .07, .145, 1.27, .14, '#2a2a2e', 4)]); }
const SUITC = ['#2b3346', '#3a3a3e', '#23324a', '#4a4036', '#2e2e36', '#34404a', '#1f2530', '#433a48'];
const TIES = ['#a8202a', '#2a4aa8', '#d9a33a', '#6a1a3a', '#a8202a', '#1f6a4a', '#a86a20', '#2a4aa8'];
const SKINS = ['#e8b48e', '#c98d62', '#8d5a3b', '#f2c9a5', '#6b4429', '#d9a077', '#c98d62', '#e8b48e'];
const HAIRS = [['side', '#1e1612'], ['bald', '#9a9a9a'], ['short', '#120d0b'], ['side', '#3a2a1a'], ['bald', '#b0b0b0'], ['short', '#1e1612'], ['side', '#8a8a8a'], ['short', '#2a1d16']];
const S = SUITC.map((c, i) => person({ skin: SKINS[i], hair: { style: HAIRS[i][0], color: HAIRS[i][1], seed: i + 10 }, beard: i === 3 ? { color: '#3a2a1a', kind: 'moustache' } : null, shirt: c, lower: c, trousers: c, sleeve: c, cuff: '#f4f4f0', suit: { tie: TIES[i] }, shoes: i % 2 ? '#141414' : '#3a2418' }));
for (const i of [1, 4]) glasses(S[i]);

// —————————————————— sets ——————————————————
const SETS = {};
const set = (name) => { const g = new THREE.Group(); scene.add(g); SETS[name] = g; return g; };
const chairGeo = (hex = '#24272e', o) => officeChair(hex, o);
const cabinetDoors = (x, y, z, w, h, n, hex, knob = '#c9a24a') => { const P_ = []; for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n; P_.push(rbox(w / n - .03, h, .03, cx, y, z, hex, .25), box(w / n - .16, h - .14, .01, cx, y, z + .017, shade(hex, .85)), cyl(.012, .012, .12, cx + (i % 2 ? -1 : 1) * (w / n / 2 - .06), y, z + .03, knob, 6)); } return P_; };
const crate = (x, y, z, w, h, d, hex) => { const P_ = [box(w - .02, h - .02, d - .02, x, y, z, shade(hex, .8))]; const n = Math.max(2, Math.round(h / .12));
  for (let i = 0; i < n; i++) { const yy = y - h / 2 + (i + .5) * h / n; P_.push(box(w, h / n - .015, .02, x, yy, z + d / 2, hex), box(w, h / n - .015, .02, x, yy, z - d / 2, hex), box(.02, h / n - .015, d, x + w / 2, yy, z, hex), box(.02, h / n - .015, d, x - w / 2, yy, z, hex)); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P_.push(box(.05, h + .01, .05, x + sx * (w / 2 - .02), y, z + sz * (d / 2 - .02), shade(hex, .7)));
  P_.push(paint(new THREE.BoxGeometry(.03, Math.hypot(w, h) * .95, .012).rotateZ(Math.atan2(w, h)).translate(x, y, z + d / 2 + .012), shade(hex, .9)), box(w + .01, h / n * .6, d + .01, x, y + h / 2 - h / n * .3, z, shade(hex, 1.05)));
  return P_; };
const at = (geos, x, z, ry = 0) => geos.map(g => g.clone().rotateY(ry).translate(x, 0, z));

// ——— OFFICE (x = 0): the late owner's desk, a high-floor window over the city ———
const OF = set('office');
const HELM = makeHelmet(); const CARD = new THREE.Group(), PAPER = new THREE.Group(), STAMP = new THREE.Group();
const CARDTX = ctex(440, 660, (c, w, h) => {
  c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#b3202a'; c.fillRect(0, 0, w, 150); ctext(c, 'STARK', w / 2, 58, FONT(600, 62), '#fff'); ctext(c, 'INDUSTRIES', w / 2, 112, FONT(600, 40), '#ffd9a0');
  c.fillStyle = '#c9ccd2'; c.fillRect(140, 190, 160, 190); c.fillStyle = '#8a9098'; c.beginPath(); c.arc(220, 262, 42, 0, TAU); c.fill(); c.beginPath(); c.ellipse(220, 380, 70, 60, 0, Math.PI, TAU); c.fill();
  ctext(c, 'KARTU PEGAWAI', w / 2, 430, FONT(600, 34), '#2a2f3a');
  c.fillStyle = '#1f3a5a'; c.fillRect(0, 490, w, 120); ctext(c, 'MILIK', w / 2, 520, FONT(600, 26), '#cfe0f2'); ctext(c, 'DANANTARA', w / 2, 570, FONT(600, 58), '#ffffff');
  c.fillStyle = '#b3202a'; c.fillRect(205, 14, 30, 0);
});
{
  const P_ = [box(10, .1, 10, 0, -.05, 1, '#7a4e34'), box(4.2, .012, 3.2, 0, .006, .4, '#3b4a5e')];
  // back wall with a big window
  P_.push(box(1.4, 3.8, .2, -4.3, 1.9, -4, '#d8cfbf'), box(1.4, 3.8, .2, 4.3, 1.9, -4, '#d8cfbf'), box(7.2, .7, .2, 0, .35, -4, '#d8cfbf'), box(7.2, .5, .2, 0, 3.55, -4, '#d8cfbf'));
  for (const x of [-3.6, -1.2, 1.2, 3.6]) P_.push(box(.08, 2.6, .12, x, 2.0, -3.98, '#2a2a30'));
  P_.push(box(7.2, .08, .12, 0, 2.05, -3.98, '#2a2a30'), box(7.3, .1, .3, 0, .72, -3.9, '#2a2a30'));
  P_.push(box(.2, 3.8, 10, -5, 1.9, 1, '#cfc6b6'), box(.2, 3.8, 10, 5, 1.9, 1, '#cfc6b6'));
  // desk + chair
  P_.push(rbox(2.44, .06, 1.12, 0, .739, 0, '#3a2a20', .3), box(2.38, .02, 1.06, 0, .705, 0, '#2a1d16'), box(2.3, .62, .04, 0, .4, .47, '#2e2119'));
  for (const sx of [-1, 1]) { P_.push(rbox(.5, .7, 1.0, sx * .93, .36, 0, '#2e2119', .1));
    for (let k = 0; k < 3; k++) P_.push(rbox(.44, .19, .02, sx * .93, .58 - k * .215, -.505, '#3a2a20', .2), rbox(.14, .018, .025, sx * .93, .6 - k * .215, -.525, '#c9a24a', .4)); }
  P_.push(...lampDesk(-.85, .775, -.12), ...laptop(.0, .775, -.05, .25), ...mug(-.55, .775, -.3, '#f4f2ec'), rbox(.3, .02, .22, .62, .785, .25, '#1d2330', .3));
  P_.push(...at(chairGeo('#1a1a1e', { tall: true }), 0, -1.0));
  // cabinet with books, a plant, a pen cup
  P_.push(rbox(1.8, 1.9, .5, -3.6, .95, -3.55, '#3a2a20', .05), box(1.7, .04, .46, -3.6, 1.1, -3.5, '#2a1d16'), box(1.7, .04, .46, -3.6, 1.62, -3.5, '#2a1d16'), ...cabinetDoors(-3.6, .55, -3.29, 1.7, .95, 2, '#3a2a20'));
  for (let i = 0; i < 14; i++) P_.push(box(.08, .3 + .06 * hash(i, 2), .26, -4.35 + i * .11, 1.25 + .03 * hash(i, 2), -3.45, ['#7a2a2a', '#2a4a6a', '#c9a24a', '#2a5a3a', '#e6e0d0'][i % 5]));
  P_.push(paint(new THREE.CylinderGeometry(.05, .045, .12, 8).translate(-.85, .83, -.25), '#2a2a2e'), box(.008, .14, .008, -.86, .88, -.24, '#d9a33a'), box(.008, .13, .008, -.83, .87, -.26, '#2a4aa8'));
  P_.push(...plant(.95, .775, -.32, .4, '#e6e0d0', 3));
  P_.push(...plant(4.1, 0, -3.2, 1.5, '#e6e0d0', 5));
  OF.add(merged(P_));
  OF.add(at3(plane(7.2, 2.6, GLASS), V(0, 2.0, -3.97)));
  OF.add(city(0, -40, 40, 11, -55, 70));
  HELM.g.position.set(.45, .77, -.1); HELM.g.rotation.y = -.35; OF.add(HELM.g);
  // ID card on a lanyard, lying on the desk
  const card = new THREE.Mesh(new THREE.PlaneGeometry(.11, .165).rotateX(-Math.PI / 2), texMat(CARDTX, { roughness: .45 })); card.position.y = .004; card.receiveShadow = true; CARD.add(card);
  CARD.add(mesh(new THREE.BoxGeometry(.114, .004, .169).translate(0, .001, 0), M('#d8dce2', { roughness: .3 })));
  CARD.add(mesh(new THREE.BoxGeometry(.03, .008, .02).translate(0, .004, -.09), M('#9aa0a8', { metalness: .8, roughness: .3 })));
  const strap = new THREE.CatmullRomCurve3([V(0, .004, -.1), V(-.05, .004, -.25), V(-.02, .004, -.42), V(.12, .004, -.48), V(.24, .004, -.38), V(.2, .004, -.2), V(.04, .004, -.1)]);
  CARD.add(mesh(new THREE.TubeGeometry(strap, 40, .007, 3, false).scale(1, .35, 1), M('#b3202a'), false));
  CARD.position.set(-.3, .77, .22); CARD.rotation.y = .3; OF.add(CARD);
}
const NOTATX = ctex(630, 890, (c, w, h, k) => {
  c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h);
  ctext(c, 'NOTA DINAS', w / 2, 90, FONT(600, 64), '#1d2330');
  c.fillStyle = '#1d2330'; c.fillRect(60, 135, w - 120, 4);
  const rows = [['Kepada', 'Yth. Direktur'], ['Dari', 'Tim Avengers'], ['Perihal', 'Pengajuan Armor Baru'], ['Sifat', 'SEGERA']];
  rows.forEach(([a, b], i) => { ctext(c, a, 70, 190 + i * 52, FONT(600, 28, 'Quicksand'), '#4a5060', 'left'); ctext(c, ': ' + b, 210, 190 + i * 52, FONT(600, 28, 'Quicksand'), '#1d2330', 'left'); });
  c.fillStyle = '#b9bdc6'; for (let i = 0; i < 9; i++) c.fillRect(70, 430 + i * 38, (i % 4 === 3 ? 300 : 490), 8);
  if (k === 'stamped') {
    c.save(); c.translate(w / 2 + 20, 690); c.rotate(-.12); c.strokeStyle = 'rgba(196,28,36,.88)'; c.lineWidth = 9; c.strokeRect(-230, -62, 460, 124); c.lineWidth = 3; c.strokeRect(-216, -48, 432, 96);
    ctext(c, 'DISPOSISI', 0, 4, FONT(600, 76), 'rgba(196,28,36,.9)'); c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(0,0,0,${.3 + .6 * hash(i, 9)})`; c.fillRect((hash(i, 3) - .5) * 460, (hash(i, 4) - .5) * 124, 3 + 5 * hash(i, 5), 2 + 3 * hash(i, 6)); }
    c.restore();
  }
});
{
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(.21, .297).rotateX(-Math.PI / 2), texMat(NOTATX, { roughness: .9 })); pg.receiveShadow = true; PAPER.add(pg);
  PAPER.position.set(.12, .772, .3); PAPER.rotation.y = .06; OF.add(PAPER);
  STAMP.add(mesh(mergeGeometries([box(.1, .025, .06, 0, .0125, 0, '#7a1a1e'), box(.11, .02, .07, 0, .035, 0, '#3a2a20'), paint(new THREE.CylinderGeometry(.014, .02, .09, 8).translate(0, .09, 0), '#5a3a26'), paint(new THREE.IcosahedronGeometry(.03, 1).translate(0, .15, 0), '#5a3a26')]), VC));
  OF.add(STAMP);
}

// ——— STREET (x = 100): the HQ tower ———
const ST = set('street');
const SIGNTX = ctex(1024, 160, (c, w, h) => { c.fillStyle = '#1a1e26'; c.fillRect(0, 0, w, h); ctext(c, 'STARK INDUSTRIES', w / 2, h / 2 + 4, FONT(600, 104), '#f2f2f2'); });
{
  const P_ = [box(160, .1, 160, 100, -.05, -10, '#6d7078'), box(160, .02, 9, 100, .01, 16, '#33363c')];
  for (let i = 0; i < 16; i++) P_.push(box(2.2, .025, .25, 40 + i * 8, .025, 16, '#e8e4d8'));
  P_.push(box(160, .16, 3, 100, .08, 10.5, '#8d9098'), box(160, .16, 3, 100, .08, 21.5, '#8d9098'));
  for (let i = 0; i < 6; i++) { const x = 84 + i * 7; P_.push(paint(new THREE.CylinderGeometry(.06, .08, 4.5, 6).translate(x, 2.25, 9.6), '#3a3e46'), box(.8, .08, .2, x + .35, 4.5, 9.6, '#3a3e46')); }
  ST.add(merged(P_));
  const tw = new THREE.Mesh(towerGeo(16, 72, 16, 100, 36, -25), TOWER); ST.add(tw);
  ST.add(merged([box(17, 6, 17, 100, 3, -25, '#2a2f38'), box(16.6, .5, 1.6, 100, 6.2, -16.4, '#1d2128'), box(5, 4, .3, 100, 2, -16.4, '#ffe8c0')]));
  const sg = plane(9, 1.4, new THREE.MeshBasicMaterial({ map: SIGNTX.tex })); sg.position.set(100, 7.4, -16.55); ST.add(sg);
  ST.add(city(100, -45, 26, 21, 0, 60));
  for (const [x, z, w, h] of [[78, -12, 10, 30], [122, -14, 12, 26], [70, 30, 12, 22], [130, 32, 14, 28]]) ST.add(new THREE.Mesh(towerGeo(w, h, 10, x, h / 2, z), TOWER));
}
const BOLT = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, 1, 4), GLOW('#dfe8ff', 4)); m.visible = false; scene.add(m); return m; });
function bolt(on, top, seed) {
  let p = top.clone();
  BOLT.forEach((m, i) => { m.visible = on; if (!on) return; const q = p.clone().add(V((hash(i, seed) - .5) * 7, -5 - 3 * hash(i, seed + 1), (hash(i, seed + 2) - .5) * 3));
    m.position.copy(p).add(q).multiplyScalar(.5); m.scale.set(1, p.distanceTo(q), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); p = q; });
}
const BIRDS = new THREE.InstancedMesh(new THREE.ConeGeometry(.25, .9, 3).rotateZ(Math.PI / 2).scale(1, .25, 1), M('#2a2026'), 12); BIRDS.frustumCulled = false; BIRDS.count = 0; scene.add(BIRDS);

// ——— LAB (x = 200): armour stand, workbench, generator ———
const LAB = set('lab');
const BPTX = ctex(800, 450, (c, w, h) => {
  c.fillStyle = '#0d2238'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,200,255,.25)'; c.lineWidth = 1; for (let x = 0; x < w; x += 25) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 25) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = '#9fe0ff'; c.lineWidth = 4; c.beginPath(); c.arc(400, 110, 45, 0, TAU); c.stroke(); c.strokeRect(330, 160, 140, 150); c.strokeRect(270, 170, 50, 120); c.strokeRect(480, 170, 50, 120); c.strokeRect(345, 315, 50, 110); c.strokeRect(405, 315, 50, 110);
  c.beginPath(); c.arc(400, 215, 18, 0, TAU); c.stroke(); ctext(c, 'ARMOR MK-BARU', 160, 40, FONT(600, 34), '#9fe0ff');
});
const REACTOR = new THREE.Group(), GENSET = new THREE.Group(), CABLE = new THREE.Group();
const reactorM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const PUFFS = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.12, 0), new THREE.MeshStandardMaterial({ color: '#6e6c6a', roughness: 1, flatShading: true }), 40); PUFFS.frustumCulled = false; PUFFS.count = 0; scene.add(PUFFS);
const STANDS = [];
function stand(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(merged([paint(new THREE.CylinderGeometry(.6, .66, .14, 16).translate(0, .07, 0), '#3a4048'), box(.08, 2.5, .08, -.6, 1.25, -.5, '#4a5058'), box(.08, 2.5, .08, .6, 1.25, -.5, '#4a5058'), box(1.28, .1, .1, 0, 2.5, -.5, '#4a5058'),
    box(.5, .06, .06, -.35, 1.45, -.45, '#4a5058'), box(.5, .06, .06, .35, 1.45, -.45, '#4a5058')]));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .015, 4, 40).rotateX(Math.PI / 2).translate(0, .145, 0), GLOW('#5ad8ff', 1.6)); g.add(ring);
  STANDS.push(g); return g;
}
{
  const P_ = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) P_.push(box(1.2, .1, 1.2, 195.8 + i * 1.2, -.05, -4.4 + j * 1.2, (i + j) % 2 ? '#2c3138' : '#30353d'));
  P_.push(box(10, 4.5, .2, 200, 2.25, -5, '#232830'), box(.2, 4.5, 10, 195, 2.25, 0, '#262b33'), box(.2, 4.5, 10, 205, 2.25, 0, '#262b33'));
  P_.push(rbox(1.5, .06, .8, 198.2, .86, -1.2, '#5a606a', .3), box(1.4, .8, .7, 198.2, .42, -1.2, '#3a3f48'), ...cabinetDoors(198.2, .45, -.83, 1.36, .7, 3, '#4a505a', '#9aa0a8'));
  P_.push(...lampDesk(197.6, .89, -1.45, '#3a3f48'), rbox(.34, .2, .03, 198.85, 1.0, -1.5, '#1d2330', .3), cyl(.012, .016, .1, 198.85, .93, -1.5, '#3a3f48', 6));
  for (let i = 0; i < 5; i++) P_.push(cyl(.008, .008, .16, 198.95 + i * .04, .95, -1.0, ['#d93a2a', '#9aa0a8', '#2a4aa8', '#d9a33a', '#9aa0a8'][i], 6));
  P_.push(box(.2, .06, .1, 197.75, .9, -1.0, '#d9a33a'), box(.03, .03, .3, 198.6, .9, -.95, '#9aa0a8'), paint(new THREE.CylinderGeometry(.04, .04, .14, 8).translate(198.75, .96, -1.4), '#a8202a'));
  P_.push(rbox(1.0, 1.6, .6, 203.6, .8, -4.4, '#3a3f48', .05), box(.9, .05, .5, 203.6, 1.2, -4.35, '#2a2f38'), ...cabinetDoors(203.6, .55, -4.08, .9, .9, 2, '#4a505a', '#9aa0a8'), ...crate(196, .3, -4.3, .7, .6, .6, '#8a6a42'));
  LAB.add(merged(P_));
  for (const x of [196.4, 203.6]) LAB.add(at3(new THREE.Mesh(new THREE.BoxGeometry(.06, 3.2, .04), GLOW('#5ad8ff', 1.3)), V(x, 2.2, -4.88)));
  const bp = plane(3.2, 1.8, new THREE.MeshBasicMaterial({ map: BPTX.tex })); bp.position.set(200, 2.7, -4.88); LAB.add(bp);
  LAB.add(stand(200, -2));
  LAB.add(at3(new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .2, 10), GLOW('#ff2a2a', 1)), V(203.5, 3.6, -4.85), 'beacon'));
  // the imported reactor on the bench
  REACTOR.add(mesh(new THREE.TorusGeometry(.085, .022, 6, 16), M('#9aa0a8', { metalness: .85, roughness: .25 })));
  REACTOR.add(new THREE.Mesh(new THREE.CircleGeometry(.065, 16), reactorM));
  { const P_ = []; for (let k = 0; k < 10; k++) { const a = k * TAU / 10; P_.push(paint(new THREE.BoxGeometry(.016, .03, .02).translate(0, .072, .004).rotateZ(a), k % 2 ? '#c8ccd4' : '#6a7078')); }
    P_.push(paint(new THREE.TorusGeometry(.035, .007, 5, 16), '#c8ccd4'), paint(new THREE.CylinderGeometry(.02, .02, .012, 12).rotateX(Math.PI / 2).translate(0, 0, .006), '#e8f8ff'));
    REACTOR.add(mesh(mergeGeometries(P_), VCM)); }
  REACTOR.add(mesh(new THREE.CylinderGeometry(.1, .1, .03, 16).rotateX(Math.PI / 2).translate(0, 0, -.025), M('#4a5058', { metalness: .7, roughness: .3 })));
  REACTOR.position.set(198.25, .99, -1.2); REACTOR.rotation.x = -.5; LAB.add(REACTOR);
  // the generator
  { const P_ = [rbox(.96, .56, .58, 0, .48, 0, '#e8b423', .12), rbox(.6, .3, .3, -.1, .92, -.05, '#e8b423', .2), cyl(.13, .13, .05, .22, .93, -.05, '#1d1f24', 14), cyl(.04, .04, .07, .22, .97, -.05, '#d93a2a', 10)];
    for (const y of [.2, .8]) for (const z of [-.33, .33]) P_.push(paint(new THREE.CylinderGeometry(.025, .025, 1.08, 8).rotateZ(Math.PI / 2).translate(0, y, z), '#1d1f24'));
    for (const x of [-.53, .53]) for (const z of [-.33, .33]) P_.push(cyl(.025, .025, .64, x, .5, z, '#1d1f24', 8));
    for (let i = 0; i < 7; i++) P_.push(box(.42, .018, .02, .2, .36 + i * .04, .3, '#1d1f24'));
    P_.push(rbox(.34, .26, .03, -.24, .52, .3, '#2a2a2e', .2), paint(new THREE.CylinderGeometry(.045, .045, .012, 12).rotateX(Math.PI / 2).translate(-.33, .58, .318), '#f4f2ec'),
      paint(new THREE.CylinderGeometry(.045, .045, .012, 12).rotateX(Math.PI / 2).translate(-.17, .58, .318), '#f4f2ec'), box(.035, .035, .02, -.3, .45, .32, '#d93a2a'), box(.035, .035, .02, -.22, .45, .32, '#3ad96a'), box(.035, .035, .02, -.14, .45, .32, '#e8e8e8'));
    P_.push(cyl(.045, .045, .3, .32, 1.0, -.15, '#3a3a3e', 10), cyl(.06, .05, .08, .32, 1.18, -.15, '#2a2a2e', 10), rbox(.36, .12, .12, .32, .82, -.2, '#3a3a3e', .3), tube([V(-.45, .85, .2), V(-.48, .95, 0), V(-.45, .85, -.2)], .015, '#1d1f24', 10, 5));
    for (const [x, z] of [[-.4, .3], [.4, .3], [-.4, -.3], [.4, -.3]]) P_.push(paint(new THREE.CylinderGeometry(.11, .11, .07, 14).rotateX(Math.PI / 2).translate(x, .11, z + Math.sign(z) * .02), '#151515'), paint(new THREE.CylinderGeometry(.05, .05, .08, 10).rotateX(Math.PI / 2).translate(x, .11, z + Math.sign(z) * .02), '#c8ccd4'));
    GENSET.add(merged(P_)); }
  LAB.add(GENSET);
  const cab = new THREE.CatmullRomCurve3([V(200.82, .5, -1.08), V(200.7, .05, -1.1), V(200.35, .03, -1.5), V(200.12, .6, -1.75), V(200.03, 1.25, -1.86)]);
  CABLE.add(mesh(new THREE.TubeGeometry(cab, 30, .018, 5, false), M('#151515'))); LAB.add(CABLE);
}
const beacon = LAB.getObjectByName('beacon');

// ——— MEETING ROOM (x = 300) ———
const MT = set('meeting');
const SCREENTX = ctex(960, 540, (c, w, h) => {
  c.fillStyle = '#f4f6fa'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f3a5a'; c.fillRect(0, 0, w, 120);
  ctext(c, 'RAPAT KOORDINASI', w / 2, 62, FONT(600, 66), '#ffffff');
  ctext(c, 'Agenda: Pengajuan Armor Baru', 60, 190, FONT(600, 40, 'Quicksand'), '#1d2330', 'left');
  ['1. Pembukaan', '2. Koordinasi', '3. Koordinasi lanjutan', '4. Lain-lain'].forEach((s, i) => ctext(c, s, 90, 270 + i * 62, FONT(600, 36, 'Quicksand'), '#4a5060', 'left'));
});
const CLOCKTX = ctex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.fillStyle = '#1d2330'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-4, -12, 8, i % 3 ? 16 : 26); c.restore(); } });
function wallClock() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CircleGeometry(.3, 32), new THREE.MeshStandardMaterial({ map: CLOCKTX.tex, roughness: .6 })));
  g.add(mesh(new THREE.TorusGeometry(.31, .025, 5, 32), M('#2a2a30'), false));
  const hh = new THREE.Group(), mh = new THREE.Group(); hh.position.z = .01; mh.position.z = .018; g.add(hh, mh);
  hh.add(new THREE.Mesh(new THREE.BoxGeometry(.03, .16, .008).translate(0, .07, 0), M('#1d2330'))); mh.add(new THREE.Mesh(new THREE.BoxGeometry(.02, .24, .008).translate(0, .1, 0), M('#1d2330')));
  g.userData = { hh, mh }; return g;
}
const setClock = (c, hours) => { c.userData.hh.rotation.z = -hours / 12 * TAU; c.userData.mh.rotation.z = -hours * TAU; };
const MCLOCK = wallClock(); MCLOCK.position.set(302.5, 2.55, -3.88); MT.add(MCLOCK);
const NSN = SNACK_T.length;
const SNACKS = new THREE.InstancedMesh(mergeGeometries([box(.17, .07, .13, 0, .035, 0, '#f4f2ec'), box(.172, .012, .03, 0, .068, 0, '#d93a2a')]), VC, NSN); SNACKS.castShadow = true; SNACKS.receiveShadow = true; SNACKS.frustumCulled = false; MT.add(SNACKS);
const snackSpot = k => { const i = k % 10, l = Math.floor(k / 10); return V(298.45 + i * .345 + (l % 2) * .06, .77 + l * .072, -.5 + (i % 2 ? .2 : -.2) + (hash(k, 3) - .5) * .05); };
const MSEATS = [[298.8, -1.4, 0], [299.6, -1.4, 0], [300.4, -1.4, 0], [301.2, -1.4, 0], [299.3, .4, Math.PI], [300.7, .4, Math.PI], [302.35, -.5, -Math.PI / 2]];
{
  const P_ = [box(9, .1, 9, 300, -.05, .5, '#59677a'), box(9, 3.6, .2, 300, 1.8, -4, '#e9e4d8'), box(.2, 3.6, 9, 295.5, 1.8, .5, '#e2ddd0'), box(.2, 3.6, 9, 304.5, 1.8, .5, '#e2ddd0'), box(9, .12, .04, 300, 1.0, -3.88, '#c9c2b2')];
  P_.push(rbox(3.9, .06, 1.35, 300, .745, -.5, '#c9b28e', .3), box(3.8, .025, 1.25, 300, .705, -.5, '#8a7a62'));
  for (const x of [298.4, 301.6]) P_.push(cyl(.06, .08, .68, x, .36, -.5, '#3a3f48', 10), rbox(.6, .04, .5, x, .02, -.5, '#3a3f48', .3));
  P_.push(box(9, .12, .04, 300, .06, -3.88, '#c9c2b2'), ...cabinetDoors(302.9, .45, -3.65, 1.6, .8, 2, '#8a7a62'), rbox(1.6, .9, .4, 302.9, .45, -3.85, '#8a7a62', .05));
  for (const [x, z, r] of MSEATS) P_.push(...at(chairGeo('#2a2e36'), x, z + (r === 0 ? -.05 : r === Math.PI ? .05 : 0), r));
  for (let i = 0; i < 6; i++) { const x = 298.7 + i * .55, zs = i % 2 ? 1 : -1; P_.push(...bottle(x, .775, -.5 + zs * .32), box(.21, .003, .28, x + .05, .78, -.5 - zs * .4, '#f8f8f4'), paint(new THREE.CylinderGeometry(.004, .004, .14, 5).rotateX(Math.PI / 2).translate(x + .2, .783, -.5 - zs * .35), '#1a2a6a')); }
  for (const [x, z, r] of [[299.2, -1.05, 0], [300.8, -1.05, 0], [300, .05, Math.PI]]) P_.push(...gooseMic(x, .775, z, r));
  P_.push(...plant(296.2, 0, -3.4, 1.3, '#e6e0d0', 7));
  MT.add(merged(P_));
  const sc = plane(2.4, 1.35, new THREE.MeshBasicMaterial({ map: SCREENTX.tex })); sc.position.set(299.4, 2.15, -3.88); MT.add(sc);
}

// ——— HOTEL BALLROOM (x = 400) ———
const HO = set('hotel');
const BANNERTX = ctex(1024, 256, (c, w, h) => { c.fillStyle = '#5a1a24'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8c870'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
  ctext(c, 'RAPAT KOMISARIS', w / 2, 112, FONT(600, 92), '#f5d88a'); ctext(c, 'Grand Ballroom · Hari ke-1 dari 5', w / 2, 196, FONT(600, 40, 'Quicksand'), '#f2e6cc'); });
const HSEATS = [50, 100, 150, 180, 210, 260, 310].map(a => { const r = 1.55, th = a * DEG; return [400 + Math.sin(th) * r, -1.2 + Math.cos(th) * r]; });
{
  const P_ = [box(10, .1, 10, 400, -.05, .5, '#7a2430')];
  for (let i = 0; i < 9; i++) P_.push(box(10, .012, .08, 400, .006, -4 + i * 1.1, '#9a3a40'));
  P_.push(box(10, 4.4, .2, 400, 2.2, -4, '#efe3cc'), box(.2, 4.4, 10, 395, 2.2, .5, '#e8dcc2'), box(.2, 4.4, 10, 405, 2.2, .5, '#e8dcc2'));
  for (const x of [396.5, 403.5]) P_.push(box(.4, 4.4, .3, x, 2.2, -3.85, '#d8c08a'));
  P_.push(...drapedCloth(1.17, .74, 22, '#f4f1ea').map(g => g.translate(400, 0, -1.2)), paint(new THREE.CylinderGeometry(.7, .7, .006, 32).translate(400, .757, -1.2), '#c8a24a'));
  for (const [x, z] of HSEATS) { const r = headTo(V(x, 0, z), V(400, 0, -1.2)); P_.push(...at(banquetChair(), x, z, r)); }
  for (let i = 0; i < 7; i++) { const a = (50 + i * 43) * DEG, x = 400 + Math.sin(a) * .8, z = -1.2 + Math.cos(a) * .8;
    P_.push(lathe([[0, 0], [.1, 0], [.13, .012], [.135, .02]], 16, '#fbfaf6').translate(x, .762, z), ...mug(x + .16, .762, z, '#f4f2ec', .8), lathe([[0, 0], [.035, 0], [.004, .01], [.004, .08], [.03, .1], [.035, .16], [0, .14]], 10, '#e8f0f4').translate(x - .14, .762, z),
      paint(new THREE.SphereGeometry(.035, 8, 5).scale(1.3, .6, 1).translate(x - .02, .79, z), ['#c97a3a', '#7a4a2a', '#e8c870'][i % 3]), sph(.02, x + .03, .79, z + .02, '#d9a33a', 1.4, .7, 1, 6, 4)); }
  P_.push(lathe([[0, 0], [.08, 0], [.06, .04], [.05, .2], [.07, .26], [0, .26]], 12, '#d8e8f0').translate(400, .76, -1.2));
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .08 : 0; P_.push(paint(new THREE.IcosahedronGeometry(.055, 1).translate(400 + Math.cos(a) * r, 1.08 + (i ? -.02 : .03), -1.2 + Math.sin(a) * r), ['#e86a8a', '#f29ab0', '#d84a6a'][i % 3])); }
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .3; P_.push(paint(new THREE.SphereGeometry(1, 6, 4).scale(.025, .008, .09).translate(0, 0, .09).rotateX(-.3).rotateY(a).translate(400, 1.03, -1.2), '#3f8a4a')); }
  HO.add(merged(P_));
  const bn = plane(3.4, .85, new THREE.MeshBasicMaterial({ map: BANNERTX.tex })); bn.position.set(400, 2.75, -3.88); HO.add(bn);
  const ch = []; for (let i = 0; i < 14; i++) { const a = i * TAU / 14; ch.push(new THREE.CylinderGeometry(.03, .045, .12, 6).translate(400 + Math.cos(a) * .55, 3.62, -1.2 + Math.sin(a) * .55));
    for (let j = 0; j < 3; j++) ch.push(new THREE.OctahedronGeometry(.028, 0).scale(1, 1.8, 1).translate(400 + Math.cos(a + .22) * (.5 - j * .14), 3.4 - j * .1 - (i % 2) * .05, -1.2 + Math.sin(a + .22) * (.5 - j * .14))); }
  for (let j = 0; j < 4; j++) ch.push(new THREE.OctahedronGeometry(.05 - j * .008, 0).scale(1, 1.8, 1).translate(400, 3.3 - j * .12, -1.2));
  HO.add(new THREE.Mesh(mergeGeometries(ch.map(g => g.index ? g.toNonIndexed() : g)), GLOW('#fff0c8', 2.2)));
  HO.add(mesh(mergeGeometries([new THREE.TorusGeometry(.58, .02, 4, 24).rotateX(Math.PI / 2).translate(400, 3.55, -1.2), new THREE.TorusGeometry(.32, .015, 4, 20).rotateX(Math.PI / 2).translate(400, 3.45, -1.2), new THREE.CylinderGeometry(.015, .015, 1.0, 6).translate(400, 4.0, -1.2),
    ...Array.from({ length: 7 }, (_, i) => new THREE.CylinderGeometry(.01, .01, .6, 4).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 7).translate(400, 3.55, -1.2))]), M('#d8b060', { metalness: .8, roughness: .3 }), false));
  for (const x of [396.5, 403.5]) HO.add(merged([...plant(x, 0, -3.2, 1.2, '#c8a24a', x)]));
  for (const x of [396.5, 403.5]) HO.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), GLOW('#ffd9a0', 2)), V(x, 2.6, -3.6)));
}

// ——— CORRIDOR (x = 500): front desk, the director's door ———
const CR = set('corridor');
const DOORTX = ctex(400, 100, (c, w, h) => { c.fillStyle = '#d8c08a'; c.fillRect(0, 0, w, h); ctext(c, 'DIREKTUR', w / 2, h / 2 + 3, FONT(600, 56), '#2a1d16'); });
const DLTX = ctex(420, 200, (c, w, h) => { c.fillStyle = '#c41c24'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(10, 10, w - 20, h - 20); c.fillStyle = '#c41c24'; c.fillRect(18, 18, w - 36, h - 36); ctext(c, 'DINAS', w / 2, 70, FONT(600, 74), '#ffffff'); ctext(c, 'LUAR', w / 2, 146, FONT(600, 74), '#ffffff'); });
const DLSIGN = new THREE.Group();
{
  const P_ = [box(9, .1, 7, 500, -.05, .8, '#bfb8ab')];
  for (let i = 0; i < 9; i++) P_.push(box(.02, .004, 7, 495.5 + i, .002, .8, '#a8a294'));
  P_.push(box(9, 3.4, .2, 500, 1.7, -2.6, '#e2ddd0'), box(.2, 3.4, 7, 495.5, 1.7, .8, '#d8d2c4'), box(9, .1, .06, 500, .05, -2.48, '#8a8476'));
  P_.push(box(1.12, 2.24, .08, 501.8, 1.12, -2.5, '#4a3020'), box(.96, 2.12, .06, 501.8, 1.06, -2.46, '#6e4a30'));
  for (const [y, h] of [[.5, .7], [1.45, .95]]) for (const x of [501.58, 502.02]) P_.push(rbox(.34, h, .02, x, y, -2.42, '#7a5436', .3), box(.3, h - .06, .01, x, y, -2.408, '#62422a'));
  P_.push(paint(new THREE.CylinderGeometry(.03, .03, .03, 10).rotateX(Math.PI / 2).translate(501.42, 1.02, -2.4), '#d9a33a'), rbox(.13, .02, .02, 501.47, 1.02, -2.37, '#d9a33a', .4));
  P_.push(rbox(2.0, 1.02, .7, 500, .51, -1.15, '#d8d0c0', .05), rbox(2.1, .05, .8, 500, 1.04, -1.15, '#8a7a62', .3), box(2.0, .05, .6, 500, .74, -1.45, '#c9c2b2'), box(2.0, .16, .02, 500, .9, -.79, '#8a7a62'), box(2.0, .06, .02, 500, .1, -.79, '#8a7a62'));
  P_.push(...at(chairGeo('#2a2e36'), 500, -1.85));
  for (let s = 0; s < 4; s++) for (let k = 0; k < 6 + s * 3; k++) P_.push(box(.24, .025, .31, 500.45 + s * .14 + (hash(k, s) - .5) * .02, 1.08 + k * .028, -1.05 + (s % 2) * .1, k % 4 === 0 ? ['#e8c870', '#d96a5a', '#6a9ad8'][s % 3] : '#f8f8f4'));
  P_.push(rbox(.42, .26, .025, 499.3, 1.28, -1.38, '#1d2330', .2), box(.39, .23, .01, 499.3, 1.28, -1.365, '#3a5a7a'), cyl(.015, .02, .12, 499.3, 1.12, -1.4, '#2a2a2e', 6), rbox(.16, .015, .12, 499.3, 1.07, -1.4, '#2a2a2e', .3), rbox(.36, .015, .12, 499.3, 1.072, -1.12, '#2a2a2e', .3), ...mug(499.65, 1.065, -1.25, '#c41c24', .9));
  P_.push(...plant(503.6, 0, -2.1, 1.1, '#e6e0d0', 11));
  P_.push(box(.2, 3.4, 7, 504.5, 1.7, .8, '#d8d2c4'), box(9, 3.4, .2, 500, 1.7, 4.3, '#e2ddd0'));
  CR.add(merged(P_));
  CR.add(merged([box(9.4, .1, 7.4, 500, 3.45, .8, '#f2efe8')], VC, false));
  const dp = plane(.42, .105, new THREE.MeshStandardMaterial({ map: DOORTX.tex, roughness: .4, metalness: .3 })); dp.position.set(501.8, 1.82, -2.42); CR.add(dp);
  const sgn = plane(.4, .19, new THREE.MeshStandardMaterial({ map: DLTX.tex, roughness: .6 })); sgn.position.set(0, -.13, 0); DLSIGN.add(sgn);
  DLSIGN.add(new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(-.16, -.04, 0), V(0, .03, 0), V(.16, -.04, 0)]), new THREE.LineBasicMaterial({ color: '#222' })));
  DLSIGN.position.set(501.8, 1.52, -2.4); CR.add(DLSIGN);
}

// ——— LOBBY (x = 600): glass front, guard desk, revolving door, queue ———
const LB = set('lobby');
const BOOKTX = ctex(800, 520, (c, w, h, k) => {
  c.fillStyle = '#fbf8ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8d0bc'; c.fillRect(w / 2 - 3, 0, 6, h);
  ctext(c, 'BUKU TAMU', w / 4, 46, FONT(600, 40), '#1d2330'); ctext(c, 'Keperluan', w * .75, 46, FONT(600, 34), '#1d2330');
  c.fillStyle = '#9ab0c8'; for (let i = 0; i < 8; i++) c.fillRect(20, 90 + i * 54, w - 40, 3);
  const hand = (s, x, y, n = 1) => { c.save(); c.translate(x, y); c.rotate(-.03); c.font = FONT(600, 40, 'Quicksand'); c.fillStyle = '#1a2a6a'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(s.slice(0, Math.max(0, Math.round(s.length * n))), 0, 0); c.restore(); };
  hand('Budi S.', 40, 132); hand('Antar berkas', w / 2 + 30, 132); hand('Sari', 40, 186); hand('Rapat koordinasi', w / 2 + 30, 186);
  const [a, b] = (k || '0,0').split(',').map(Number);
  hand('DOOM', 40, 240, a); hand('Menguasai dunia', w / 2 + 30, 240, b);
});
const TICKTX = ctex(200, 320, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, w, h); ctext(c, 'ANTREAN', w / 2, 50, FONT(600, 30), '#4a5060'); ctext(c, '47', w / 2, 160, FONT(600, 130), '#1d2330'); c.fillStyle = '#c9ccd2'; for (let i = 0; i < 3; i++) c.fillRect(30, 245 + i * 22, 140, 6); });
const QTX = ctex(512, 256, (c, w, h, k) => { c.fillStyle = '#0c0f14'; c.fillRect(0, 0, w, h); ctext(c, 'DILAYANI', w / 2, 58, FONT(600, 44), '#ff9a3a'); ctext(c, String(k ?? 12).padStart(2, '0'), w / 2, 170, FONT(600, 140), '#ff5a2a'); });
const LOBBYSIGN = ctex(1024, 160, (c, w, h) => { c.fillStyle = '#2a2f38'; c.fillRect(0, 0, w, h); ctext(c, 'STARK INDUSTRIES', w / 2, h / 2 + 4, FONT(600, 96), '#e8e8e8'); });
const KTPTX = ctex(400, 140, (c, w, h) => { c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2330'; c.fillRect(0, 0, w, 6); ctext(c, 'TAMU WAJIB', w / 2, 46, FONT(600, 40), '#1d2330'); ctext(c, 'TUKAR KTP', w / 2, 100, FONT(600, 48), '#c41c24'); });
const DOORS = [new THREE.Group(), new THREE.Group()], REVOLVE = new THREE.Group(), BOOK = new THREE.Group(), TICKET = new THREE.Group(), PEN = new THREE.Group(), LCLOCK = wallClock();
{
  const P_ = [box(14, .1, 14, 600, -.05, 1, '#d9d2c4')];
  for (let i = 0; i < 7; i++) P_.push(box(14, .006, .04, 600, .003, -5 + i * 2, '#c4bcac'));
  P_.push(box(.2, 4.6, 14, 593, 2.3, 1, '#e8e2d6'), box(.2, 4.6, 14, 607, 2.3, 1, '#e3ddd0'));
  for (let i = 0; i <= 9; i++) { const x = 593 + i * 1.56; if (Math.abs(x - 600) < .9 || Math.abs(x - 603.2) < 1.2) continue; P_.push(box(.1, 4.6, .14, x, 2.3, -6, '#2a2e34')); }
  P_.push(box(14, .3, .2, 600, 4.45, -6, '#2a2e34'), box(1.8, .12, .16, 600, 2.4, -6, '#2a2e34'), box(.1, 2.4, .16, 599.1, 1.2, -6, '#2a2e34'), box(.1, 2.4, .16, 600.9, 1.2, -6, '#2a2e34'));
  // outside: pavement, road, buildings
  P_.push(box(30, .08, 40, 600, -.06, -26, '#8d9098'), box(30, .02, 8, 600, -.01, -14, '#3a3c42'));
  // guard desk (long along z), counter sign
  P_.push(rbox(.75, 1.05, 1.7, 598.1, .525, -3.6, '#3a4050', .05), rbox(.85, .05, 1.8, 598.1, 1.075, -3.6, '#e0d8c8', .3), box(.8, .03, 1.6, 597.6, .78, -3.6, '#c9c2b2'), box(.02, .9, 1.6, 598.48, .5, -3.6, '#4a5266'), box(.03, .05, 1.7, 598.49, .95, -3.6, '#c9a24a'));
  P_.push(...at(chairGeo('#2a2e36'), 597.15, -3.2, Math.PI / 2));
  P_.push(box(.16, .006, .12, 598.25, 1.1, -3.05, '#2a4a8a'));
  // queue machine + waiting chairs
  P_.push(box(.42, 1.2, .32, 605.9, .6, -3.4, '#c9ccd2'), box(.36, .26, .02, 605.9, 1.0, -3.23, '#1d2330'), box(.14, .02, .02, 605.9, .78, -3.235, '#111'));
  for (let i = 0; i < 5; i++) P_.push(...at([rbox(.5, .07, .48, 0, .46, .02, '#2a5a8a', .4), rbox(.5, .48, .06, 0, .76, -.22, '#2a5a8a', .4), box(.05, .2, .05, .26, .58, -.2, '#8a8f98'), rbox(.06, .03, .4, .28, .66, 0, '#8a8f98', .4), cyl(.025, .025, .44, 0, .22, 0, '#8a8f98', 8)], 606.2, -1.8 + i * .62, -Math.PI / 2));
  P_.push(box(.6, .02, 3.2, 606.2, .02, -.6, '#8a8f98'));
  P_.push(...plant(594, 0, -5.2, 1.6, '#e6e0d0', 13));
  P_.push(...plant(606.2, 0, -5.3, 1.6, '#e6e0d0', 17), rbox(.34, .24, .025, 597.95, 1.3, -4.25, '#1d2330', .2), box(.31, .21, .01, 597.96, 1.3, -4.235, '#3a5a7a'), cyl(.015, .02, .12, 597.95, 1.15, -4.27, '#2a2a2e', 6), ...mug(598.3, 1.1, -4.3, '#2a4a8a', .9));
  P_.push(box(14, 4.6, .2, 600, 2.3, 8, '#e3ddd0'));
  LB.add(merged(P_));
  LB.add(merged([box(14.4, .1, 14.4, 600, 4.65, 1, '#f2efe8')], VC, false));
  for (let i = 0; i < 9; i++) { const x0 = 593 + i * 1.56, x1 = x0 + 1.56; if (x1 > 599.1 && x0 < 600.9) continue; if (x1 > 602.1 && x0 < 604.3) continue; const pn = plane(1.56, 4.3, GLASS); pn.position.set((x0 + x1) / 2, 2.15, -6); LB.add(pn); }
  LB.add(at3(plane(1.8, 2.0, GLASS), V(600, 3.4, -6)));
  for (const [k, x, s] of [[0, 599.15, 1], [1, 600.85, -1]]) { const d = DOORS[k]; d.position.set(x, 0, -6); const pn = plane(.82, 2.3, GLASS); pn.position.set(s * .42, 1.17, 0); d.add(pn); d.add(mesh(box(.04, 2.3, .05, s * .82, 1.17, 0, '#2a2e34'), VC)); d.add(mesh(box(.03, .5, .04, s * .7, 1.1, .06, '#9aa0a8'), VC)); LB.add(d); }
  // revolving door
  REVOLVE.position.set(603.2, 0, -6);
  LB.add(merged([paint(new THREE.CylinderGeometry(1.15, 1.15, .1, 24).translate(603.2, 2.45, -6), '#2a2e34'), paint(new THREE.CylinderGeometry(1.15, 1.15, .02, 24).translate(603.2, .01, -6), '#8a8f98')]));
  for (const s of [-1, 1]) { const cg = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.4, 24, 1, true, s > 0 ? Math.PI / 2 + .5 : -Math.PI / 2 + .5, Math.PI - 1.0).translate(603.2, 1.2, -6), GLASS); LB.add(cg); }
  for (let k = 0; k < 4; k++) { const wg = new THREE.Group(); wg.rotation.y = k * Math.PI / 2; const pn = plane(1.1, 2.3, GLASS); pn.position.set(.56, 1.17, 0); pn.rotation.y = 0; wg.add(pn); wg.add(mesh(box(.04, 2.3, .04, 1.1, 1.17, 0, '#2a2e34'), VC)); REVOLVE.add(wg); }
  REVOLVE.add(mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 8).translate(0, 1.2, 0), M('#2a2e34')));
  LB.add(REVOLVE);
  LB.add(city(600, -30, 22, 31, 0, 40));
  const ls = plane(3.2, .5, new THREE.MeshStandardMaterial({ map: LOBBYSIGN.tex, roughness: .5 })); ls.position.set(593.12, 3.2, -2); ls.rotation.y = Math.PI / 2; LB.add(ls);
  // guest book (two pages) and pen
  const bk = new THREE.Mesh(new THREE.PlaneGeometry(.5, .325).rotateX(-Math.PI / 2), texMat(BOOKTX, { roughness: .85 })); bk.receiveShadow = true; BOOK.add(bk);
  BOOK.add(mesh(new THREE.BoxGeometry(.52, .02, .34).translate(0, -.011, 0), M('#2a3a5a')));
  BOOK.position.set(598.1, 1.112, -3.75); LB.add(BOOK);
  PEN.add(mesh(new THREE.CylinderGeometry(.006, .004, .14, 6).translate(0, .07, 0), M('#1a2a6a'))); LB.add(PEN);
  const kt = plane(.2, .07, new THREE.MeshStandardMaterial({ map: KTPTX.tex, roughness: .4 })); kt.position.set(598.1, 1.16, -2.85); kt.rotation.set(-.35, Math.PI / 2, 0, 'YXZ'); LB.add(kt);
  LB.add(mesh(box(.04, .09, .21, 598.08, 1.13, -2.85, '#c9ccd2'), VC));
  // queue display + ticket
  const qd = plane(1.0, .5, new THREE.MeshBasicMaterial({ map: QTX.tex })); qd.position.set(606.88, 2.35, -3.3); qd.rotation.y = -Math.PI / 2; LB.add(qd);
  const tk = plane(.11, .176, new THREE.MeshStandardMaterial({ map: TICKTX.tex, roughness: .8, side: THREE.DoubleSide })); tk.position.set(0, -.088, 0); TICKET.add(tk); LB.add(TICKET);
  LCLOCK.position.set(606.88, 3.2, -.6); LCLOCK.rotation.y = -Math.PI / 2; LB.add(LCLOCK);
}

// ——— WAREHOUSE (x = 700): the armour, still waiting ———
const WH = set('warehouse');
const FOLDTX = ctex(400, 520, (c, w, h) => { c.fillStyle = '#e0c27a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9a85e'; c.fillRect(0, 0, w, 40);
  c.save(); c.translate(w / 2, 220); c.rotate(-.08); c.strokeStyle = '#c41c24'; c.lineWidth = 7; c.strokeRect(-170, -50, 340, 100); ctext(c, 'DISPOSISI', 0, 4, FONT(600, 62), '#c41c24'); c.restore();
  ctext(c, 'menunggu TTD', w / 2, 360, FONT(600, 44, 'Quicksand'), '#5a4020'); });
const FOLDER = new THREE.Group(), BEAMM = new THREE.MeshBasicMaterial({ color: '#ffe6b0', transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const DUST = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.006, 0), GLOW('#fff2d0', 1.2), 90); DUST.frustumCulled = false; WH.add(DUST);
{
  const P_ = [box(12, .1, 12, 700, -.05, 0, '#4a4844'), box(12, 6, .2, 700, 3, -5, '#3a3834'), box(.2, 6, 12, 694, 3, 0, '#35332f'), box(.2, 6, 12, 706, 3, 0, '#35332f')];
  for (const x of [696, 704]) { for (const y of [.05, .9, 1.75, 2.6]) P_.push(box(1.6, .05, .7, x, y, -3.9, '#5a5248')); for (const dx of [-.78, .78]) P_.push(box(.06, 2.8, .7, x + dx, 1.4, -3.9, '#5a5248'));
    for (let k = 0; k < 9; k++) { const y = [.08, .93, 1.78][k % 3], w = .3 + .2 * hash(k, x), h = .25 + .2 * hash(k, x + 1); P_.push(...crate(x - .55 + (Math.floor(k / 3)) * .5, y + h / 2 + .03, -3.85, w, h, .45, ['#a07a4e', '#8a6a42', '#b08a5a'][k % 3])); } }
  P_.push(...crate(702.6, .3, -1.9, .9, .6, .7, '#8a6a42'), ...crate(702.5, .85, -1.85, .7, .5, .6, '#a07a4e'), ...crate(697.4, .2, -1.2, .6, .4, .6, '#a07a4e'), rbox(1.2, .12, 1.0, 702.6, -.0, -1.9, '#6a5236', .2));
  WH.add(merged(P_));
  WH.add(stand(700, -1.8));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .9), GLOW('#cfd8e8', 1.3)); win.position.set(699, 4.6, -4.88); WH.add(win);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.55, 1.15, 5.2, 16, 1, true), BEAMM); beam.position.set(699.6, 2.5, -2.9); beam.rotation.x = -.45; beam.rotation.z = .1; WH.add(beam);
  FOLDER.add(mesh(new THREE.BoxGeometry(.25, .01, .33), M('#c9a85e')));
  const ft = new THREE.Mesh(new THREE.PlaneGeometry(.24, .32).rotateX(-Math.PI / 2), texMat(FOLDTX, { roughness: .9 })); ft.position.y = .0055; FOLDER.add(ft);
  scene.add(FOLDER);
}
const DUSTP = Array.from({ length: 90 }, (_, i) => [699.2 + (hash(i, 1) - .5) * 2.2, .2 + 3.6 * hash(i, 2), -2.4 + (hash(i, 3) - .5) * 2.2]);

const SET_OF = { desk: 'office', card: 'office', nota: 'office', door: 'lobby', lobby: 'lobby', unmask: 'lobby', startle: 'lobby', satpam: 'lobby', guest: 'lobby', queue: 'lobby', wait: 'lobby', exit: 'lobby',
  lab: 'lab', reactor: 'lab', genset: 'lab', jarvis: 'lab', rapat1: 'meeting', clock: 'meeting', rapat2: 'meeting', rapat3: 'meeting', org: 'meeting', hotel: 'hotel', march: 'street', saved: 'street',
  thor: 'corridor', staff: 'corridor', dinas: 'corridor', dazed: 'corridor', gudang: 'warehouse' };

// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//          zenith     horizon    hemi sky   hemi gnd   hemiI keyCol     keyI  key dir         rimCol     rimI
const LIT = {
  dusk: ['#24305a', '#e89a6a', '#d8dcf0', '#5a4636', .85, '#ffe2c0', 2.2, [-.6, 1, .9], '#ff9a5a', 1.0],
  day: ['#5a8ad0', '#cfe2f2', '#eef2ff', '#8a7a6a', .95, '#fff4e0', 2.4, [.4, 1, .8], '#bcd8ff', .7],
  storm: ['#0a0e1a', '#28324a', '#8a9ac0', '#2a2a30', .5, '#b8c8ff', 1.2, [.3, 1, .6], '#6080ff', 1.3],
  lab: ['#0a0f18', '#1a2230', '#9ab0d0', '#30343c', .75, '#e8f0ff', 2.0, [.5, 1, .9], '#40c8ff', 1.5],
  meet: ['#5a8ad0', '#cfe2f2', '#f0f4ff', '#7a7f8a', 1.0, '#ffffff', 2.0, [.3, 1, .9], '#a0c0ff', .6],
  hotel: ['#3a2a3a', '#a06040', '#ffe8c8', '#6a2a2a', .95, '#ffd9a0', 2.2, [-.3, 1, .9], '#ffb070', 1.0],
  sunset: ['#3a3a7a', '#ffb070', '#ffd8b0', '#6a4a3a', .85, '#ffc890', 2.6, [-1, .7, .5], '#ff8a50', 1.6],
  ware: ['#05070a', '#0a0c10', '#8a96a8', '#2a2622', .32, '#ffe8c0', 2.8, [-.3, 1, 1.2], '#506080', .4],
};
const LIT_OF = { desk: 'dusk', card: 'dusk', nota: 'day', door: 'storm', march: 'storm', lab: 'lab', reactor: 'lab', genset: 'lab', jarvis: 'lab', rapat1: 'meet', clock: 'meet', rapat2: 'meet', rapat3: 'meet', org: 'meet',
  hotel: 'hotel', thor: 'meet', staff: 'meet', dinas: 'meet', dazed: 'meet', lobby: 'day', unmask: 'day', startle: 'day', satpam: 'day', guest: 'day', queue: 'day', wait: 'day', exit: 'sunset', saved: 'sunset', gudang: 'ware' };

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1);
  switch (sh.id) {
    case 'desk': look(V(lerp(1.15, 1.0, eio(u)), lerp(1.16, 1.1, u), lerp(1.5, 1.25, eio(u))), V(.38, .92, -.12), 34, .55); break;
    case 'card': { const k = Math.min(t, T.scratch); const v = seg(k, sh.t0, T.scratch); look(V(-.27 + .02 * v, lerp(1.2, 1.1, eio(v)), lerp(.48, .42, v)), V(-.3, .77, .27), 32, .5); break; }
    case 'door': look(V(600.35, 1.45, lerp(-2.6, -3.0, u)), V(600, 1.35, -7.6), 36, .25); break;
    case 'lab': look(V(lerp(200.1, 200.0, u), 1.7, lerp(4.9, 4.5, u)), V(200, 1.25, -1.6), 44, .25); break;
    case 'nota': { const sh2 = t > T.stamp && t < T.stamp + .4 ? .01 * Math.exp(-(t - T.stamp) * 9) * Math.sin(t * 90) : 0; look(V(.12 + sh2, lerp(1.32, 1.24, u), .54 + sh2), V(.12, .77, .32), 36, .4); break; }
    case 'rapat1': look(V(lerp(302.9, 302.6, u), 1.75, lerp(3.4, 3.1, u)), V(300.1, .95, -.9), 42, .25); break;
    case 'clock': look(V(302.3, 2.4, lerp(-1.75, -2.0, u)), V(302.5, 2.55, -3.88), 36, .6); break;
    case 'rapat2': look(V(lerp(297.0, 297.3, u), 1.65, 2.5), V(300.4, .95, -.8), 42, .25); break;
    case 'rapat3': look(V(lerp(299.2, 299.5, u), 1.45, lerp(1.9, 1.7, u)), V(301.6, 1.05, -.7), 40, .45); break;
    case 'reactor': look(V(lerp(197.65, 197.75, u), 1.22, -.45), V(198.25, .99, -1.2), 34, .9); break;
    case 'genset': look(V(lerp(202.9, 202.6, u), 1.4, lerp(1.7, 1.5, u)), V(200.5, 1.0, -1.7), 44, .3); break;
    case 'jarvis': look(V(201.6, 1.5, 1.6), V(200.3, 1.2, -1.8), 44, 2.2, 1.2); break;
    case 'org': look(V(300, 1.6, 2.6), V(300, 1.6, -3), 44, 2.5, 1.0); break;
    case 'hotel': look(V(lerp(401.4, 401.0, u), lerp(2.2, 2.0, u), lerp(2.9, 2.4, eio(u))), V(400, .95, -1.25), 42, .3); break;
    case 'march': look(V(lerp(100.55, 100.45, u), .5, lerp(12.9, 12.4, u)), V(100, 6, -20), 50, .2, 3.2); break;
    case 'thor': { const v = eio(seg(t, T.ask2 - .5, T.ask2 + .1)); look(V(lerp(500.45, 500.3, v), lerp(1.6, 1.72, v), lerp(-2.25, -2.2, v)), V(lerp(499.2, 499.75, seg(t, 47.9, 49.1)), lerp(1.35, 1.7, v), -.3), lerp(46, 30, v), .45, lerp(2.4, 1.95, v)); break; }
    case 'staff': look(V(lerp(499.15, 499.2, u), 1.55, .12), V(500.0, 1.35, -1.85), 30, .5); break;
    case 'dinas': look(V(501.75, 1.48, lerp(-1.45, -1.6, u)), V(501.8, 1.42, -2.42), 36, .6); break;
    case 'dazed': look(V(499.82, 1.62, lerp(-1.85, -1.95, u)), V(499.75, 1.38, -.3), 40, .5); break;
    case 'lobby': look(V(lerp(599.1, 599.25, u), 1.6, lerp(1.5, 1.0, u)), V(600, 1.25, -4.8), 44, .2); break;
    case 'unmask': look(V(600.04, 1.74, lerp(-2.1, -2.45, eio(u))), V(600, 1.72, -3.6), 30, .9); break;
    case 'startle': look(V(600.25, 1.6, -3.0), V(601.7, 1.3, -.6), 46, .3); break;
    case 'satpam': look(V(599.95, 1.72, lerp(-2.95, -3.05, u)), V(597.45, 1.62, -3.45), 32, .4); break;
    case 'guest': look(V(598.2, 1.95, -3.0), V(598.16, 1.1, -3.78), 40, .5); break;
    case 'queue': look(V(605.8, 1.15, lerp(-2.45, -2.6, u)), V(605.9, .72, -3.25), 44, .45); break;
    case 'wait': look(V(lerp(603.2, 603.4, u), 1.55, 1.3), V(606.1, 1.6, -.7), 46, .25); break;
    case 'exit': look(V(602.0, 1.5, lerp(-2.1, -2.4, u)), V(603.2, 1.15, -7.5), 44, .2); break;
    case 'saved': { const e = eio(u); look(V(lerp(103, 108, e), lerp(1.4, 24, e), lerp(26, 52, e)), V(100, lerp(14, 30, e), -25), 46); break; }
    default: { const e = eio(u); look(V(lerp(700.9, 700.15, e), lerp(2.0, 2.45, e), lerp(1.5, -.55, e)), V(700, lerp(1.6, 1.85, e), -1.85), lerp(38, 32, e), .5); break; }   // gudang
  }
}

// —————————————————— the people per shot ——————————————————
const SNACK_DROP = .25;
function placeAll(t, sh) {
  for (const P of PEOPLE) P.g.visible = false;
  for (const k in SETS) SETS[k].visible = SET_OF[sh.id] === k;
  sparksOff(); BOLT.forEach(m => { m.visible = false; }); BIRDS.count = 0; PUFFS.count = 0; FOLDER.visible = false; PEN.visible = false; TICKET.visible = false;
  const id = sh.id, u = seg(t, sh.t0, sh.t1);
  setArmorPower(0); chest.visible = true;
  // —— office ——
  STAMP.visible = id === 'nota'; PAPER.visible = id === 'nota';
  if (id === 'nota') {
    PAPER.position.x = lerp(.6, .12, eo(seg(t, 9.6, 10.05)));
    NOTATX.set(t >= T.stamp ? 'stamped' : 'clean');
    const a = seg(t, T.stamp - .55, T.stamp - .05), up = t < T.stamp ? lerp(.5, .03, ei(seg(t, T.stamp - .2, T.stamp))) : lerp(.0, .3, eo(seg(t, T.stamp + .12, T.stamp + .6)));
    const away = eo(seg(t, T.stamp + .2, T.stamp + .7)); STAMP.position.set(lerp(-.2, .14, eo(a)) + .5 * away, .772 + (t < T.stamp - .2 ? .5 : up), lerp(.5, .38, eo(a)) + .1 * away); STAMP.rotation.set(0, -.12, t < T.stamp ? .1 * (1 - a) : 0);
  }
  // —— lab ——
  if (SET_OF[id] === 'lab') {
    beacon.material.color.set('#ff2a2a').multiplyScalar(id === 'lab' ? (Math.sin(t * 9) > 0 ? 3 : .3) : .3);
    const armorOn = id !== 'lab';
    if (armorOn) pose(ARM, { pos: V(200, .14, -2), head: 0, hands: { L: { p: V(.32, .95, .02), pole: V(1, 0, -1) }, R: { p: V(-.32, .95, .02), pole: V(-1, 0, -1) } } });
    REACTOR.visible = id === 'reactor' || id === 'lab';
    const out = seg(t, T.impor + .9, T.impor + 1.6); REACTOR.position.set(198.25 - 1.2 * ei(out), .99, -1.2);
    reactorM.color.set('#9ff0ff').multiplyScalar(2.6 * (1 - .8 * seg(t, T.impor, T.impor + .3)) * (.9 + .1 * Math.sin(t * 20)));
    GENSET.visible = CABLE.visible = id === 'genset' || id === 'jarvis';
    const gin = eo(seg(t, T.genset - .1, T.genset + .35)), cough = COUGH.reduce((a, d) => a + Math.exp(-Math.max(0, t - T.genset - d) * 12) * (t >= T.genset + d ? 1 : 0), 0);
    GENSET.position.set(lerp(203.6, 201.3, gin) + .012 * Math.sin(t * 70) * (t > T.genset ? 1 : 0), .01 * cough * Math.abs(Math.sin(t * 50)), -1.35); GENSET.rotation.z = .02 * cough * Math.sin(t * 40);
    CABLE.visible = CABLE.visible && t > T.genset + .2;
    if (id === 'genset' || id === 'jarvis') {
      const k = t < T.genset + .25 ? 0 : clamp(.85 - .75 * clamp(cough, 0, 1) + .1 * Math.sin(t * 31) * Math.sin(t * 13), .05, 1);
      setArmorPower(k, true);
      if (t > T.genset + .25) ARM.body.position.x = .004 * cough * Math.sin(t * 60);
      // smoke puffs from the exhaust
      let n = 0; const ex = V(GENSET.position.x + .32, 1.28, -1.5);
      for (let i = 0; i < 40; i++) { const t0 = T.genset + (i < COUGH.length ? COUGH[i] : .3 + (i - COUGH.length) * .3); const s = t - t0; if (s < 0 || s > 2.4) continue;
        _o.position.set(ex.x + s * .25 + .1 * Math.sin(i + s * 2), ex.y + s * .55, ex.z + (hash(i, 4) - .5) * .3 * s); _o.rotation.set(i, s, i * 2); _o.scale.setScalar((i < COUGH.length ? 1.6 : .9) * (.4 + s * .7) * (1 - ss(seg(s, 1.6, 2.4)))); _o.updateMatrix(); PUFFS.setMatrixAt(n++, _o.matrix); }
      PUFFS.count = n; PUFFS.instanceMatrix.needsUpdate = true;
    } else setArmorPower(0);
    if (id === 'lab') {
      pose(THOR, { pos: V(199.4, 0, .8), head: .55, hands: HT.hips, look: { yaw: .35 }, face: { brow: -.6, open: talk(t, t > 7.6 && t < 8.6) } }); HAMMER.visible = true;
      pose(H2, { pos: V(200.62, 0, .6), head: -.6, hands: HT.cross, face: { brow: -.6 } });
      pose(H3, { pos: V(201.0, 0, -.9), head: -.35, hands: { L: { p: V(.04, 1.6, .2), pole: V(1, -1, 0) }, R: HT.hips.R }, look: { pitch: .1 }, face: { brow: -.4 } });
    }
  }
  // —— meeting ——
  if (SET_OF[id] === 'meeting') {
    const day = t < T.day2 ? 1 : t < T.day3 ? 2 : 3, tired = (day - 1) / 2;
    const n = SNACK_T.filter(s => t >= s).length; SNACKS.count = n;
    for (let k = 0; k < n; k++) { const p = snackSpot(k), s = seg(t, SNACK_T[k], SNACK_T[k] + SNACK_DROP); p.y += (1 - ei(s)) * .45 + (s >= 1 ? .012 * Math.abs(Math.sin((t - SNACK_T[k] - SNACK_DROP) * 20)) * Math.exp(-(t - SNACK_T[k] - SNACK_DROP) * 10) : 0);
      _o.position.copy(p); _o.rotation.set(0, (hash(k, 7) - .5) * .5, 0); _o.scale.setScalar(1); _o.updateMatrix(); SNACKS.setMatrixAt(k, _o.matrix); }
    SNACKS.instanceMatrix.needsUpdate = true;
    const hrs = t < T.ff0 ? 9 + (t - 13.45) * .05 : t < T.ff1 + .05 ? 9.2 + 32 * ei(seg(t, T.ff0, T.ff1)) : 41.2 + (t - T.ff1) * .05;
    setClock(MCLOCK, id === 'clock' ? 9.2 + 30 * ei(seg(t, sh.t0 + .1, sh.t1 - .1)) : hrs);
    MSEATS.forEach(([x, z, r], i) => {
      if (i > 5) return;
      const P = S[i], k = i * 1.7, nod = Math.sin(t * (1.2 + .3 * i) + k);
      const sleepy = tired > 0 && (i + day) % 3 === 0;
      sit(P, V(x, 0, z), r, { lean: .05 + .18 * tired * (i % 2), hands: i % 3 === 1 && tired > 0 ? HT.chin : HT.table, look: { pitch: sleepy ? .35 : .05 + .03 * nod, yaw: r === 0 ? .5 + .1 * nod : -.5 },
        face: { brow: -.3 * tired, shut: sleepy && Math.sin(t * .7 + i) > -.3, half: tired > .4 && !sleepy, open: i === 2 && day === 1 ? talk(t, true, i) : 0 } });
    });
    const boss = S[6]; const speaking = (t > 20.4 && t < 23.9) || (t > 13.8 && t < 15.6);
    sit(boss, V(302.35, 0, -.5), -Math.PI / 2, { hands: speaking ? { L: { p: V(.3, 1.35, .45), pole: V(1, -.5, 0) }, R: HT.table.R } : HT.table, look: { yaw: .1 * Math.sin(t * .8) }, face: { brow: .2, open: talk(t, speaking, 3), smirk: .2 } });
  }
  // —— hotel ——
  if (id === 'hotel') {
    HSEATS.forEach(([x, z], i) => {
      const P = S[i], r = headTo(V(x, 0, z), V(400, 0, -1.2));
      const phone = i === 2, asleep = i === 5, eat = i === 0, laugh = i === 3 || i === 4;
      sit(P, V(x, 0, z), r, { lean: asleep ? .2 : laugh ? -.08 - .04 * Math.abs(Math.sin(t * 9)) : 0,
        hands: phone ? { L: { p: V(.11, 1.77, .06), pole: V(1, -1, -.2) }, R: HT.table.R } : eat ? { L: HT.table.L, R: { p: V(-.06, 1.55 + .1 * Math.max(0, Math.sin(t * 3)), .2), pole: V(-1, -1, 0) } } : laugh ? { L: { p: V(.2, 1.15, .3), pole: V(1, 0, 0) }, R: HT.table.R } : HT.table,
        look: { pitch: asleep ? .45 : laugh ? -.15 : .05, yaw: phone ? .4 : 0, roll: asleep ? .2 : 0 }, face: { shut: asleep || laugh, smirk: laugh || phone ? .8 : .3, open: laugh ? .4 + .3 * Math.abs(Math.sin(t * 9 + i)) : eat ? .3 * Math.max(0, Math.sin(t * 8)) : talk(t, phone, i) } });
    });
  }
  // —— street ——
  if (id === 'march') {
    const z = lerp(10.0, 8.6, u); pose(DOOM, { pos: V(100, 0, z), head: Math.PI, run: { ph: walkPh(t, 0, 5.2), amp: .55 }, look: { pitch: -.15 } }); doomFace(true, true); CLOAK.rotation.x = .12 + .05 * Math.sin(t * 5);
    bolt(Math.abs(t - 46.75) < .09 || Math.abs(t - 47.05) < .06, V(92, 60, -60), 3);
  }
  if (id === 'saved') {
    const w = seg(t, sh.t0, sh.t1); pose(DOOM, { pos: V(lerp(103, 110, w), 0, 16), head: Math.PI / 2, run: { ph: walkPh(t, 0, 4), amp: .35 }, lean: .25, look: { pitch: .4 } }); doomFace(false, false); CLOAK.rotation.x = .05;
    let n = 0; for (let i = 0; i < 9; i++) { _o.position.set(80 + (t - 80) * 5 + i * 2.3 + (i % 3) * 1.4, 34 + (i % 3) * 1.6 + .6 * Math.sin(t * 6 + i), -10 - i); _o.rotation.set(.3 * Math.sin(t * 9 + i), 0, 0); _o.scale.setScalar(1.4); _o.updateMatrix(); BIRDS.setMatrixAt(n++, _o.matrix); }
    BIRDS.count = n; BIRDS.instanceMatrix.needsUpdate = true;
  }
  // —— corridor ——
  if (SET_OF[id] === 'corridor') {
    const w = seg(t, 47.85, 49.1);
    const tp = V(lerp(497.2, 499.75, eo(w)), 0, lerp(.6, -.3, eo(w)));
    const dazed = t > T.fizzle - .3;
    const hammerUp = !dazed || t < T.fizzle + .25;
    pose(THOR, { pos: tp, head: w < 1 ? headTo(V(497.2, 0, .6), V(499.75, 0, -.3)) * (1 - ss(seg(t, 48.7, 49.2))) + Math.PI * ss(seg(t, 48.7, 49.2)) : Math.PI + (dazed ? .08 * Math.sin(t * 1.3) : 0),
      run: w > 0 && w < 1 ? { ph: walkPh(t, 0, 6.5), amp: .7 } : null,
      hands: { L: dazed ? { p: V(.22, .95, .1), pole: V(1, 0, -.4) } : HT.hips.L, R: hammerUp ? { p: V(-.24, 1.12, .32), pole: V(-1, -.2, -.4) } : { p: V(-.27, .86, .08), pole: V(-1, 0, -.6) } },
      look: { pitch: dazed ? .05 : -.05, yaw: dazed ? .05 * Math.sin(t * .9) : 0, roll: dazed ? .06 : 0 }, lean: dazed ? .04 : 0,
      face: { brow: dazed ? -.1 : .5, open: t > T.ask2 && t < T.ask2 + 1.05 ? talk(t, true) + .1 : dazed ? .45 : 0, wide: dazed ? .6 : 0 } });
    HAMMER.visible = true; HAMMER.rotation.set(hammerUp ? -.25 : 0, 0, 0);
    THOR.cape.rotation.x = .1 + (w > 0 && w < 1 ? .25 : .02 * Math.sin(t * 2));
    if (id === 'dazed' || id === 'staff' || id === 'thor') {
      THOR.g.updateMatrixWorld(true); const hp = V(0, -.66, 0); HAMMER.localToWorld(hp);
      const rate = t < T.fizzle ? .55 : t < T.fizzle + .5 ? .55 * (1 - seg(t, T.fizzle, T.fizzle + .5)) * (Math.sin(t * 60) > 0 ? 1 : .2) : 0;
      if (id === 'dazed' || (id === 'thor' && t > T.ask2 - .2)) sparks(t, hp, id === 'thor' ? .35 : rate, .26);
      if (id === 'dazed' && t > T.fizzle + .45) { let n = 0; for (let i = 0; i < 3; i++) { const s = t - T.fizzle - .45 - i * .12; if (s < 0) continue; _o.position.copy(hp).add(V(.03 * i, .08 + s * .35, 0)); _o.rotation.set(i, s, 0); _o.scale.setScalar(.25 + s * .4); _o.updateMatrix(); PUFFS.setMatrixAt(n++, _o.matrix); } PUFFS.count = n; PUFFS.instanceMatrix.needsUpdate = true; }
    }
    const answering = t > 51.3 && t < 56.25;
    if (id !== 'dazed') pose(STAFF, { pos: V(500, 0, -1.85), head: 0, ...SEAT, hands: { L: HT.table.L, R: { p: V(-.17, 1.24, .45), pole: V(-1, -.3, -.4) } }, look: { pitch: answering ? -.02 : .25, yaw: 0 },
      face: { half: true, brow: -.05, open: talk(t, answering, 2) } });
    DLSIGN.rotation.z = .05 * Math.sin(t * 2.2);
  }
  // —— lobby ——
  if (SET_OF[id] === 'lobby') {
    const dOpen = id === 'lobby' ? ss(seg(t, 57.35, 57.9)) * (1 - ss(seg(t, 59.3, 59.9))) : 0;
    DOORS[0].rotation.y = -dOpen * 1.3; DOORS[1].rotation.y = dOpen * 1.3;
    REVOLVE.rotation.y = id === 'exit' ? lerp(0, -Math.PI * .9, ss(seg(t, 78.1, 80.2))) : .3;
    const night = id === 'door';
    // the guard
    const ktpHand = t > T.ktp - .2 && t < 70.8;
    pose(SATPAM, { pos: V(597.4, 0, -3.5), head: Math.PI / 2, hands: id === 'satpam' && ktpHand ? { L: HT.table.L, R: { p: V(-.15, 1.13, .55), pole: V(-1, -.3, -.3) } } : HT.cross,
      look: { pitch: 0, yaw: id === 'satpam' ? -.03 : 0 }, face: { half: id !== 'startle' && !night, brow: 0, open: id === 'satpam' && t > 67.95 && t < 70.2 ? talk(t, true, 4) * .7 : 0, shut: Math.abs(((t * .37) % 1) - .5) < .02 } });
    // employees
    const EMP = [[0, 601.2, -1.2, -2.6], [1, 601.95, -.45, -2.4], [2, 600.95, .35, 3.0], [3, 602.4, -1.45, -1.9]];
    const jolt = t > T.jolt ? Math.exp(-(t - T.jolt) * 5) * Math.sin(Math.min(1, (t - T.jolt) * 4) * Math.PI) : 0;
    if (['lobby', 'unmask', 'startle'].includes(id)) EMP.forEach(([i, x, z, r], j) => {
      const P = S[i], lookAt = headTo(V(x, 0, z), V(600, 0, -3.6));
      const scared = t > T.jolt - .05;
      pose(P, { pos: V(x, 0, z), head: id === 'lobby' && t < 58.4 ? r : lookAt, drop: -.18 * jolt * (j % 2 ? 1 : .7), hands: scared ? (j % 2 ? HT.panic : HT.head) : j === 1 ? { L: { p: V(.1, 1.2, .3), pole: V(1, -.5, 0) }, R: HT.hips.R } : undefined,
        lean: scared ? -.12 : 0, face: { wide: scared ? 1 : id === 'lobby' && t > 58.4 ? .4 : 0, open: scared ? .9 : 0, brow: scared ? -1 : .2 } });
    });
    if (id === 'wait') { sit(S[1], V(606.2, 0, -1.8), -Math.PI / 2, { hands: HT.lap, face: { half: true } }); if (t < 76.4) sit(S[3], V(606.2, 0, .06), -Math.PI / 2, { hands: HT.lap, look: { pitch: .3 }, face: { shut: true } }); }
    // the villain
    if (id === 'door') { pose(DOOM, { pos: V(600, 0, -7.6), head: 0, hands: HT.cross, look: { pitch: .05 } }); doomFace(true, true); CLOAK.rotation.x = .08 + .04 * Math.sin(t * 3); }
    if (id === 'lobby') {
      const w = seg(t, 57.5, 59.8); const p = V(600, 0, lerp(-7.6, -3.6, w));
      pose(DOOM, { pos: p, head: 0, run: w > 0 && w < 1 ? { ph: walkPh(t, 0, 5), amp: .6 } : null, hands: w >= 1 ? HT.cross : undefined }); doomFace(true, true); CLOAK.rotation.x = .12 + .06 * Math.sin(t * 5);
    }
    if (id === 'unmask' || id === 'startle') {
      const a = ss(seg(t, T.unmask0, T.unmask0 + .7)), lift = ei(seg(t, T.unmask0 + .7, T.reveal)), lower = ss(seg(t, T.reveal + .2, T.reveal + 1.2));
      const up = lift * .3 * (1 - lower), fwd = lift * .12;
      MASK.position.set(0, up - lower * .55, fwd + lower * .2); MASK.rotation.set(-lift * .5 * (1 - lower) - lower * 1.4, 0, 0);
      HOOD.rotation.x = -1.4 * ss(seg(t, T.unmask0 + 1.0, T.unmask0 + 1.6)); HOOD.visible = HOOD.rotation.x > -1.35; DOOM.hair.visible = !HOOD.visible;
      MASK.visible = true;
      const hy = 1.67 + up, hz = .15 + fwd;
      const hold = t < T.unmask0 ? null : lower < 1 ? { L: { p: V(lerp(.27, .13, a), lerp(.92, hy, a) - lower * .5, lerp(.05, hz, a) + lower * .1), pole: V(1, -.6, -.3) }, R: { p: V(lerp(-.27, -.13, a), lerp(.92, hy, a) - lower * .5, lerp(.05, hz, a) + lower * .1), pole: V(-1, -.6, -.3) } } : { L: { p: V(.12, 1.17, .3), pole: V(1, -.5, 0) }, R: { p: V(-.12, 1.17, .3), pole: V(-1, -.5, 0) } };
      pose(DOOM, { pos: V(600, 0, -3.6), head: id === 'startle' ? -.4 : 0, hands: hold || HT.cross, look: { pitch: lerp(.05, -.04, lift) }, face: { smirk: t > T.reveal + .2 ? .7 : 0, brow: .25 } });
    }
    if (['satpam', 'guest', 'queue'].includes(id)) {
      doomFace(false, false);
      if (id === 'satpam') pose(DOOM, { pos: V(599.3, 0, -3.7), head: -Math.PI / 2, hands: HT.cross, face: { smirk: .5 } });
      if (id === 'guest') {
        const nameP = seg(t, T.pen, T.pen + .55), whyP = seg(t, T.pen + .65, T.pen + 1.35), back = ss(seg(t, T.pen + 1.45, T.pen + 1.8));
        BOOKTX.set(`${nameP.toFixed(2)},${whyP.toFixed(2)}`);
        const row = V(598.1 - .03, 1.115, -3.75 + .25 - .5 * (240 / 520 - .5) * -1);
        // pen tip runs along the writing line (book u → world z, v → world x)
        const ui = whyP > 0 ? .56 + .38 * whyP : .05 + .2 * nameP, vi = 240 / 520;
        const tip = V(598.1 + (ui - .5) * .5, 1.12 + (nameP > 0 && nameP < 1 || whyP > 0 && whyP < 1 ? .004 * Math.abs(Math.sin(t * 30)) : .02), -3.75 + (vi - .5) * .325 + .006 * Math.sin(t * 40));
        tip.add(V(.3 * back, .18 * back, .05 * back)); PEN.visible = true; PEN.position.copy(tip); PEN.rotation.set(0, 0, -.5);
        const dp = V(598.78, 0, -3.7), hd = -Math.PI / 2;
        pose(DOOM, { pos: dp, head: hd, lean: .12, hands: { R: { p: toBody(dp, hd, tip.clone().add(V(.04, .06, 0))).add(V(0, 0, 0)), pole: V(-1, -.5, 0) }, L: { p: V(.12, 1.18, .45), pole: V(1, -.4, 0) } }, look: { pitch: .45 }, face: { brow: .2 } });
      }
      if (id === 'queue') {
        TICKET.visible = true; const tk = eo(seg(t, T.ticket - .3, T.ticket + .2));
        TICKET.position.set(605.9, .79, -3.235 + .02 * tk); TICKET.scale.set(1, Math.max(.01, tk), 1); TICKET.rotation.set(-.25 * tk, 0, 0);
        QTX.set(12);
        pose(DOOM, { pos: V(606.4, 0, -2.75), head: headTo(V(606.4, 0, -2.75), V(605.9, 0, -3.4)), hands: { L: HT.hips.L, R: { p: V(-.12, 1.0 + .1 * tk, .45), pole: V(-1, 0, -.3) } }, look: { pitch: .15 }, face: { brow: .3 } });
      }
    }
    if (id === 'wait') {
      doomFace(false, false);
      sit(DOOM, V(606.2, 0, -.56), -Math.PI / 2, { lean: .3, hands: { L: { p: V(.1, .96, .45), pole: V(1, 0, -.2) }, R: { p: V(-.1, .96, .45), pole: V(-1, 0, -.2) } }, look: { pitch: .25 + .1 * seg(t, 75.2, 77.6) }, face: { half: true, brow: -.6 } });
      QTX.set(Math.round(lerp(12, 46, ei(seg(t, 75.4, 77.6)))));
      setClock(LCLOCK, 10 + 3 * ei(seg(t, 75.3, 77.5)));
    } else setClock(LCLOCK, 10);
    if (id === 'exit') {
      doomFace(false, false); QTX.set(47);
      const w = seg(t, 77.9, 80.5); const z = lerp(-3.9, -8.6, w); const a = REVOLVE.rotation.y;
      pose(DOOM, { pos: V(603.2 + (z < -5 && z > -7 ? .35 * Math.sin(-a * 2) : 0), 0, z), head: Math.PI, run: { ph: walkPh(t, 0, 3.8), amp: .4 }, lean: .22, look: { pitch: .35 }, hands: { L: { p: V(.22, .8, .02), pole: V(1, 0, -.5) }, R: { p: V(-.22, .8, .02), pole: V(-1, 0, -.5) } } });
    }
  }
  // —— warehouse ——
  if (id === 'gudang') {
    pose(ARM, { pos: V(700, .14, -1.8), head: 0, hands: { L: { p: V(.32, .95, .02), pole: V(1, 0, -1) }, R: { p: V(-.32, .95, .02), pole: V(-1, 0, -1) } } });
    setArmorPower(.02); ARM.g.updateMatrixWorld(true);
    const top = V(0, .36, 0); ARMH.g.localToWorld(top); FOLDER.visible = true; FOLDER.position.copy(top).add(V(.01, .0, .02)); FOLDER.rotation.set(.2, .12, .06);
    for (let i = 0; i < 90; i++) { const [x, y, z] = DUSTP[i]; _o.position.set(x + .1 * Math.sin(t * .3 + i), y + ((t * .04 + hash(i, 5)) % 1) * .3, z + .1 * Math.cos(t * .23 + i)); _o.rotation.set(0, 0, 0); _o.scale.setScalar(.6 + hash(i, 6)); _o.updateMatrix(); DUST.setMatrixAt(i, _o.matrix); }
    DUST.instanceMatrix.needsUpdate = true;
    BEAMM.opacity = .07 * (1 - .75 * ss(seg(t, T.fade0, DUR - .3)));
  }
}
const _o = new THREE.Object3D();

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
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'unmask') { g.fillStyle = '#000'; g.fillRect(0, 0, W, 120); g.fillRect(0, H - 120, W, 120); }
  if (id === 'lab') tag(t, 'urgent', 'URGENT', W / 2, 330, 7.1, sh.t1, { size: 80, color: '#ffffff', plate: 'rgba(200,24,34,.92)', stagger: .02 });
  if (id === 'rapat1') tag(t, 'hari1', 'HARI 1', W / 2, 300, T.day1, sh.t1, { size: 76, plate: 'rgba(20,28,48,.85)' });
  if (id === 'rapat2') tag(t, 'hari2', 'HARI 2', W / 2, 300, T.day2 + .95, sh.t1, { size: 76, plate: 'rgba(20,28,48,.85)' });
  if (id === 'rapat3') { tag(t, 'hari3', 'HARI 3', W / 2, 300, T.day3 + .05, sh.t1, { size: 76, plate: 'rgba(20,28,48,.85)' }); stampTag(t, 'tkdn', 'WAJIB TKDN', W / 2, 640, T.tkdn, sh.t1 + .2, { size: 96 }); }
  if (id === 'reactor') { const b = tag(t, 'impor', 'IMPOR', W / 2, 360, T.impor, sh.t1, { size: 96, plate: 'rgba(200,24,34,.92)', stagger: .02 });
    if (b && t > T.impor + .35) { const e = ss(seg(t, T.impor + .35, T.impor + .55)); g.save(); g.strokeStyle = '#ffffff'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(b[0] - 10, b[1] - 6); g.lineTo(lerp(b[0] - 10, b[2] + 10, e), lerp(b[1] - 6, b[3] - 6, e)); g.stroke(); g.restore(); } }
  if (id === 'jarvis') {
    // retired assistant card
    const a = ss(seg(t, 29.25, 29.5)), x = 140, y = 250, w = W - 280, h = 200;
    g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; rr(x, y, w, h, 24, 'rgba(10,22,36,.92)'); g.shadowBlur = 0;
    g.strokeStyle = '#5ad8ff'; g.lineWidth = 6; g.beginPath(); g.arc(x + 100, y + 100, 52, 0, TAU); g.stroke(); g.beginPath(); g.arc(x + 100, y + 100, 26, 0, TAU); g.fillStyle = 'rgba(90,216,255,.35)'; g.fill();
    g.font = '600 76px "Josefin Sans"'; g.fillStyle = '#cfefff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('JARVIS', x + 190, y + 104); g.restore();
    if (a > .99) shown.jarvis = { text: 'JARVIS', box: [x + 190, y + 60, x + 470, y + 150] };
    stampTag(t, 'pensiun', 'PENSIUN', x + w - 140, y + 165, T.pensiun, sh.t1, { size: 54, rot: -.16 });
    // chat window
    if (t >= T.chatbot) {
      const c = ss(seg(t, T.chatbot, T.chatbot + .3)), py = 520 + (1 - c) * 60, ph = 640;
      g.save(); g.globalAlpha = c; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26; rr(110, py, W - 220, ph, 30, '#ffffff'); g.shadowBlur = 0;
      rr(110, py, W - 220, 100, 30, '#1f3a5a'); g.fillStyle = '#1f3a5a'; g.fillRect(110, py + 60, W - 220, 40);
      g.fillStyle = '#7fe0a8'; g.beginPath(); g.arc(175, py + 50, 26, 0, TAU); g.fill(); g.fillStyle = '#1f3a5a'; g.fillRect(163, py + 44, 8, 8); g.fillRect(180, py + 44, 8, 8);
      g.font = '600 36px "Josefin Sans"'; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('ASISTEN VIRTUAL', 220, py + 54); g.restore();
      if (c > .99) shown.chathead = { text: 'ASISTEN VIRTUAL', box: [220, py + 30, 560, py + 80] };
      bubble(t, 'ask', 'Armor bisa dipakai sekarang?', T.ask, 160, py + 140, W - 320, true);
      if (t > T.ask + .35 && t < T.reply) { g.save(); rr(160, py + 290, 150, 70, 30, '#eceff4'); for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(60,70,90,${.35 + .6 * Math.max(0, Math.sin(t * 9 - i * .8))})`; g.beginPath(); g.arc(200 + i * 35, py + 325, 9, 0, TAU); g.fill(); } g.restore(); }
      bubble(t, 'reply', 'Mohon maaf, silakan hubungi call center kami.', T.reply, 160, py + 290, W - 320, false);
    }
  }
  if (id === 'org') {
    const a = ss(seg(t, sh.t0, sh.t0 + .3)); g.save(); g.globalAlpha = a * .9; g.fillStyle = '#f2efe6'; g.fillRect(60, 170, W - 120, 1120); g.restore();
    const scroll = 460 * ei(seg(t, 40.3, 42.1));
    g.save(); g.beginPath(); g.rect(60, 170, W - 120, 1120); g.clip(); g.translate(0, -scroll); g.globalAlpha = a;
    const line = (x0, y0, x1, y1) => { g.strokeStyle = '#7a8090'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, (y0 + y1) / 2); g.lineTo(x1, (y0 + y1) / 2); g.lineTo(x1, y1); g.stroke(); };
    line(W / 2, 300, W / 2, 360); line(W / 2, 300, W / 2 - 300, 360); line(W / 2, 300, W / 2 + 300, 360);
    orgBox(W / 2, 220, 460, 80, 'DIREKTUR UTAMA', '#1f3a5a');
    ['DIREKSI', 'DIREKSI', 'DIREKSI'].forEach((s, i) => orgBox(W / 2 + (i - 1) * 300, 360, 260, 70, s, '#2f5a8a'));
    line(W / 2, 430, W / 2, 520); orgBox(W / 2, 520, 420, 78, 'KOMISARIS UTAMA', '#7a1a24');
    let lastY = 598;
    KOM_T.forEach((t0, k) => { if (t < t0) return; const p = Math.min(1, pop(t, t0, .3)), y = 660 + k * 108; line(W / 2, y - 62, W / 2, y); g.save(); g.translate(W / 2, y + 35); g.scale(p, p); g.translate(-W / 2, -(y + 35)); orgBox(W / 2, y, 380, 70, 'KOMISARIS', '#a8323c'); g.restore(); lastY = y + 70; });
    g.restore();
    if (a > .99 && 220 - scroll > 170) shown.org1 = { text: 'DIREKTUR UTAMA', box: [W / 2 - 230, 220 - scroll, W / 2 + 230, 300 - scroll] };
    if (a > .99 && 360 - scroll > 170) shown.org2 = { text: 'DIREKSI', box: [W / 2 - 430, 360 - scroll, W / 2 + 430, 430 - scroll] };
    if (a > .99 && 520 - scroll > 170) shown.org3 = { text: 'KOMISARIS UTAMA', box: [W / 2 - 210, 520 - scroll, W / 2 + 210, 598 - scroll] };
    if (t >= KOM_T[0] + .15) shown.kom = { text: 'KOMISARIS', box: [W / 2 - 190, Math.max(180, 660 - scroll), W / 2 + 190, Math.min(1280, lastY - scroll)] };
    if (t >= 40.6) { const p = Math.min(1.2, pop(t, 40.6, .35)); g.save(); g.translate(W - 230, 330); g.rotate(.12); g.scale(p, p); g.fillStyle = '#d61f2a'; g.beginPath(); g.arc(0, 0, 110, 0, TAU); g.fill();
      g.font = '600 110px "Josefin Sans"'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+7', 0, 10); g.restore(); if (t > 40.85) shown.plus7 = { text: '+7', box: [W - 340, 220, W - 120, 440] }; }
  }
  if (id === 'hotel') tag(t, 'terbang', 'BISA TERBANG: 0', W / 2, 330, T.terbang, sh.t1, { size: 70, plate: 'rgba(20,28,48,.85)', stagger: .02 });
  if (id === 'wait' || id === 'exit') tag(t, 'later', '3 JAM KEMUDIAN', W / 2, 560, T.later, 78.45, { size: 74, plate: 'rgba(20,28,48,.85)', stagger: .02 });
  if (id === 'saved') { tag(t, 'biro', 'BIROKRASI', W / 2, 420, T.birokrasi, sh.t1 + .2, { size: 118, color: '#ffd45a', stagger: .015 }); glint(W / 2 + 290, 340, seg(t, T.birokrasi + .4, T.birokrasi + 1.2), 90); }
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
function render(t0) {
  const sh = shotAt(t0), t = sh.id === 'card' && t0 > T.scratch ? T.scratch : t0;   // the hook freezes on the record scratch
  placeAll(t, sh);
  cam(t, sh);
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  const shake = (sh.id === 'nota' && t > T.stamp ? .006 * Math.exp(-(t - T.stamp) * 8) : 0) + (sh.id === 'unmask' && t > T.reveal ? .003 * Math.exp(-(t - T.reveal) * 5) : 0);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 2 ? .01 : .05; camera.far = 700; camera.updateProjectionMatrix();
  const L = LIT[LIT_OF[sh.id]];
  hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4];
  key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg, kd = V(...L[7]).normalize();
  key.position.copy(tg).add(kd.multiplyScalar(30)); key.target.position.copy(tg);
  const ext = clamp(CAM.pos.distanceTo(tg) * .9 + 2, 3, 30);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  // lightning (door + march), alarm (lab), the warehouse fade
  let flash = 0;
  if (sh.id === 'door') { const f = Math.max(Math.exp(-Math.abs(t - 5.62) * 30), .7 * Math.exp(-Math.abs(t - 6.35) * 35)); key.intensity += 5 * f; hemi.intensity += 1.2 * f; flash += .25 * f; }
  if (sh.id === 'march') { const f = Math.max(Math.exp(-Math.abs(t - 46.75) * 25), .7 * Math.exp(-Math.abs(t - 47.05) * 30)); key.intensity += 6 * f; hemi.intensity += 1.5 * f; flash += .3 * f; }
  if (sh.id === 'gudang') { const f = ss(seg(t, T.fade0, DUR - .2)); key.intensity *= 1 - .72 * f; hemi.intensity *= 1 - .4 * f; }
  post.comp.zen.value.set(L[0]); post.comp.hor.value.set(L[1]); post.comp.stars.value = 0; post.comp.time.value = t;
  post.comp.hz0.value = 70; post.comp.hz1.value = 260;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade;
  const desat = sh.id === 'card' && t0 > T.scratch ? ss(seg(t0, T.scratch, T.scratch + .15)) : 0;
  gd.sat.value = (sh.id === 'gudang' ? .8 : sh.id === 'saved' || sh.id === 'exit' ? 1.15 : 1.04) * (1 - .8 * desat);
  gd.contrast.value = .1 + .08 * desat; gd.lift.value.setRGB(.012, .012, .02); gd.vig.value = sh.id === 'gudang' ? .35 + .2 * ss(seg(t, T.fade0, DUR)) : .22 + .1 * desat;
  flash += (sh.id === 'nota' && t > T.stamp ? .35 * Math.exp(-(t - T.stamp) * 10) : 0) + (sh.id === 'unmask' && t > T.reveal ? .45 * Math.exp(-(t - T.reveal) * 6) : 0)
    + (sh.id === 'rapat3' && t > T.tkdn ? .2 * Math.exp(-(t - T.tkdn) * 10) : 0) + (sh.id === 'saved' && t > T.birokrasi ? .25 * Math.exp(-(t - T.birokrasi) * 5) : 0);
  gd.flash.value = flash;
  gd.tint.value.setRGB(1, 1, 1);
  if (sh.id === 'lab') { const r = Math.sin(t * 9) > 0 ? 1 : 0; gd.tint.value.setRGB(1 + .12 * r, 1 - .06 * r, 1 - .06 * r); }
  if (sh.id === 'wait') { const w = ss(seg(t, 75.4, 77.6)); gd.tint.value.setRGB(1 + .1 * w, 1 - .02 * w, 1 - .12 * w); }
  if (sh.id === 'unmask' && t > T.reveal - .1) gd.tint.value.setRGB(1.05, 1.0, .95);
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

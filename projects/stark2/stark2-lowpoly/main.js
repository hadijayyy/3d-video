// Stark Industries Setelah Tony Pergi, Ep 2: "Menunggu Approval" — Low-poly office parody (9:16, 70 s, loops)
// Generic designs only: the same red-gold visor armour as Ep 1, generic office workers, invented grey-green four-eyed aliens.
// No real logos, people or brand marks; names appear only as spoken/subtitled jokes. Four sets 100 m apart along x,
// perspective camera per shot (hard cuts), depth of field, teal shadows / warm highlights; render(t) is pure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt, hookTime } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, wavyPlane, drapedCloth, plant, officeChair, mug, bottle, lampDesk, laptop, rbox, cyl, sph, tor, lathe, tube, shade } from './kit.js';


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

const SPARKS = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 4), GLOW('#9fdcff', 3)); m.visible = false; scene.add(m); return m; });
function sparks(t, center, rate, size = .3) {   // little zig-zag lightning around a point; rate 0..1 = how many segments flicker
  const fr = Math.floor(t * 24);
  SPARKS.forEach((m, i) => {
    const on = hash(i + fr * 3, 7) < rate; m.visible = on; if (!on) return;
    const a = V((hash(i, fr) - .5) * size, (hash(i, fr + 1) - .5) * size, (hash(i, fr + 2) - .5) * size).add(center);
    const b = a.clone().add(V((hash(i, fr + 3) - .5) * size * .7, (hash(i, fr + 4) - .5) * size * .7, (hash(i, fr + 5) - .5) * size * .7));
    m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(.45, a.distanceTo(b), .45); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  });
}
const sparksOff = () => SPARKS.forEach(m => { m.visible = false; });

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
const THR_O = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7fd0ff').multiplyScalar(2.2), toneMapped: false, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending });
const THR_I = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(3), toneMapped: false, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending });
const THR = [];
function thruster(parent, x, y, z, s) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(new THREE.Mesh(new THREE.ConeGeometry(.06 * s, 1, 14, 1).rotateX(Math.PI).translate(0, -.5, 0), THR_O));
  g.add(new THREE.Mesh(new THREE.ConeGeometry(.03 * s, .55, 10, 1).rotateX(Math.PI).translate(0, -.275, 0), THR_I));
  g.add(new THREE.Mesh(new THREE.CircleGeometry(.05 * s, 14).rotateX(Math.PI / 2), THR_I));
  parent.add(g); THR.push(g); return g;
}
ARM.legs.forEach(L => thruster(L.kn, 0, -.47, .03, 1));
ARM.arms.forEach(A => thruster(A.el, 0, -.29, 0, .75));
const thrL = new THREE.PointLight('#8fd8ff', 0, 6, 2); scene.add(thrL);
function setThrust(t, feet, hands) {
  THR.forEach((g, i) => { const k = i < 2 ? feet : hands; g.visible = k > .02; const fl = 1 + .18 * Math.sin(t * 61 + i * 2.3) + .1 * Math.sin(t * 37 + i);
    g.scale.set(.55 + .45 * k, Math.max(.001, k * .6 * fl), .55 + .45 * k); });
  thrL.intensity = 6 * Math.max(feet, hands); ARM.g.updateMatrixWorld(true); ARM.legs[0].kn.localToWorld(thrL.position.set(0, -.6, 0));
}

// reactor dressing (only in the close-up): warranty sticker, seal sticker, duct tape and a loose cable
const STKTX = ctex(400, 220, (c, w, h) => { c.fillStyle = '#fbf6e2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d61f2a'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
  ctext(c, 'GARANSI', w / 2, 70, FONT(600, 64), '#d61f2a'); ctext(c, '7 HARI', w / 2, 150, FONT(600, 78), '#1d2330'); });
const SEGTX = ctex(520, 110, (c, w, h) => { c.fillStyle = '#e8e8ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#c41c24'; for (let i = 0; i < 26; i++) c.fillRect(i * 20, 0, 8, 10);
  ctext(c, 'SEGEL JANGAN DIRUSAK', w / 2, 64, FONT(600, 38), '#c41c24'); });
const DRESS = new THREE.Group(); ARM.body.add(DRESS);
const STK = plane(.1, .055, new THREE.MeshBasicMaterial({ map: STKTX.tex, color: '#d8d8d8' })); STK.position.set(.088, 1.245, .152); STK.rotation.z = -.12; DRESS.add(STK);
const SEG = plane(.11, .023, new THREE.MeshBasicMaterial({ map: SEGTX.tex, color: '#d0d0d0' })); SEG.position.set(-.035, 1.345, .158); SEG.rotation.set(0, 0, .5); DRESS.add(SEG);
addTo(DRESS, [paint(new THREE.BoxGeometry(.13, .032, .004).rotateZ(-.45).translate(-.06, 1.24, .156), '#9a9ea6'), tube([V(-.03, 1.26, .158), V(-.09, 1.2, .2), V(-.12, 1.08, .19), V(-.1, .98, .17)], .006, '#c41c24', 16, 5),
  tube([V(-.025, 1.255, .158), V(-.075, 1.19, .21), V(-.1, 1.07, .2), V(-.075, .97, .18)], .006, '#151515', 16, 5)]);

// —— the alien warship: a long flattened hull with a dorsal spine, fins and purple engines ——
const PURPLE = GLOW('#b65aff', 3.2);
function shipGeo() {
  const P_ = [paint(new THREE.SphereGeometry(1, 20, 10).scale(9, 1.6, 3.4), '#5a5266'), paint(new THREE.SphereGeometry(1, 16, 8).scale(6.5, 1.1, 2.4).translate(-.8, 1.0, 0), '#6a6278'),
    box(10, .5, .7, -.5, 1.9, 0, '#26212e'), box(2.2, 1.0, 1.6, 4.2, 1.4, 0, '#3f3850')];
  for (const s of [-1, 1]) { P_.push(paint(new THREE.BoxGeometry(5, .25, 3.2).translate(-2, 0, s * 4.4).rotateX(s * .15), '#2a2532'), paint(new THREE.BoxGeometry(2.4, .3, 1.2).translate(-6.4, .6, s * 2.2).rotateY(s * .3), '#2a2532'));
    for (let i = 0; i < 6; i++) P_.push(box(.5, .12, .14, 4 - i * 1.6, .3, s * 3.35, '#5a3a8a'), box(.8, .05, 1.2, 3.5 - i * 1.5, 1.55, s * 1.1, '#45405a')); }
  return mergeGeometries(P_);
}
const SHIPGEO = shipGeo();
const SHIPMAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .4, metalness: .6 });
function ship() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(SHIPGEO, SHIPMAT));
  for (let i = 0; i < 5; i++) g.add(at3(new THREE.Mesh(new THREE.CircleGeometry(.5, 12).rotateX(Math.PI / 2), PURPLE), V(-5 + i * 2.4, -1.45, 0)));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.16, 6, 4), PURPLE), V(5 - i * 1.6, .1, s * 3.3)));
  for (const s of [-1, 1]) g.add(at3(new THREE.Mesh(new THREE.CircleGeometry(.6, 12).rotateY(-Math.PI / 2), PURPLE), V(-8.9, .4, s * 1.2)));
  g.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), GLOW('#ff4a6a', 3)), V(8.6, .3, 0)));
  scene.add(g); return g;
}
// smoke columns rising from the city (instanced puffs)
const SMOKE = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#6a5a5a', roughness: 1, flatShading: true, transparent: true, opacity: .5, depthWrite: false }), 90); SMOKE.frustumCulled = false; SMOKE.count = 0; scene.add(SMOKE);
const _m4 = new THREE.Matrix4(), _q4 = new THREE.Quaternion(), _s4 = V();
function smoke(t, srcs) {
  let k = 0;
  for (const [x, y, z, sc] of srcs) for (let i = 0; i < 15 && k < 90; i++, k++) {
    const life = ((t * .06 + i / 15 + hash(i, x)) % 1), r = (.6 + 2.2 * life) * sc;
    _m4.compose(V(x + 4 * life * sc + Math.sin(i) * sc, y + 22 * life * sc, z + Math.cos(i * 2) * sc), _q4.setFromEuler(new THREE.Euler(i, i * 2, 0)), _s4.set(r, r * .8, r)); SMOKE.setMatrixAt(k, _m4);
  }
  SMOKE.count = k; SMOKE.instanceMatrix.needsUpdate = true;
}

// ——— SKY (x = 0): a rooftop landing pad high above a dusk skyline ———
const SK = set('sky');
{
  const P_ = [box(14, .3, 14, 0, -.15, 0, '#3a3e46'), box(14.2, .9, .25, 0, .45, 7, '#4a4f58'), box(14.2, .9, .25, 0, .45, -7, '#4a4f58'), box(.25, .9, 14.2, 7, .45, 0, '#4a4f58'), box(.25, .9, 14.2, -7, .45, 0, '#4a4f58')];
  P_.push(paint(new THREE.CylinderGeometry(3.3, 3.3, .05, 40).translate(0, .025, 0), '#2a2d34'), paint(new THREE.RingGeometry(2.7, 2.95, 40).rotateX(-Math.PI / 2).translate(0, .055, 0), '#e8b423'));
  for (let i = 0; i < 3; i++) P_.push(box(i === 1 ? 1.6 : .35, .01, i === 1 ? .35 : 1.9, i === 1 ? 0 : (i - 1) * .8, .056, 0, '#e8e4d8'));
  P_.push(rbox(1.6, 1.0, 1.0, 5, .5, -5.2, '#8a8f98', .1), rbox(1.2, .8, 1.6, -5.2, .4, 4.6, '#7a7f88', .1), cyl(.05, .07, 5, -6, 2.5, -6, '#5a5e66', 6), box(2.2, 2.4, 2, 5.4, 1.2, 5.2, '#4a4f58'));
  SK.add(merged(P_));
  SK.add(new THREE.Mesh(towerGeo(14, 62, 14, 0, -31.3, 0), TOWER));
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; SK.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), GLOW(i % 2 ? '#ffd45a' : '#ffffff', 2.5)), V(Math.sin(a) * 3.25, .08, Math.cos(a) * 3.25))); }
  SK.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), GLOW('#ff2a2a', 3)), V(-6, 5.05, -6)));
  const gs = [];
  for (let i = 0; i < 46; i++) { const a = hash(i, 5) * TAU, r = 24 + 130 * hash(i, 6) ** .8, w = 9 + 10 * hash(i, 7), h = 58 + 62 * hash(i, 8);
    const x = Math.sin(a) * r, z = Math.cos(a) * r - 20; gs.push(towerGeo(w, h, w * (.7 + .6 * hash(i, 9)), x, -62 + h / 2, z)); }
  SK.add(new THREE.Mesh(mergeGeometries(gs), TOWER));
  SK.add(merged([box(600, .2, 600, 0, -62, -100, '#2a2c34')]));
}
const SHIPS = [[-30, 34, -95, 2.0], [38, 52, -150, 2.6], [-4, 24, -70, 1.4], [80, 40, -120, 2.2], [-85, 48, -140, 2.4]].map(([x, y, z, s]) => { const g = ship(); g.scale.setScalar(s); g.userData = { x, y, z }; return g; });
const SMOKE_SRC = [[-30, -8, -70, 1.3], [40, -10, -95, 1.6], [-70, -6, -125, 1.8], [70, -4, -55, 1.2], [12, -12, -150, 2], [-45, -10, -40, 1]];
// bystanders on the roof (tiny silhouettes against the red sky)

// ——— STREET (x = 100): the HQ tower, now "under new management" ———
const ST = set('street');
const SIGNTX = ctex(1024, 160, (c, w, h) => { c.fillStyle = '#1a1e26'; c.fillRect(0, 0, w, h); ctext(c, 'PT STARK INDUSTRI Tbk', w / 2, h / 2 + 4, FONT(600, 92), '#f2f2f2'); });
const BANTX = ctex(1400, 260, (c, w, h) => { c.fillStyle = '#f6f4ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#c41c24'; c.fillRect(0, 0, w, 26); c.fillRect(0, h - 26, w, 26);
  ctext(c, 'UNDER NEW MANAGEMENT', w / 2, h / 2 + 6, FONT(600, 118), '#1d2330'); });
let BANNER;
{
  const P_ = [box(160, .1, 160, 100, -.05, -10, '#6d7078'), box(160, .02, 9, 100, .01, 16, '#33363c')];
  for (let i = 0; i < 16; i++) P_.push(box(2.2, .025, .25, 40 + i * 8, .025, 16, '#e8e4d8'));
  P_.push(box(160, .16, 3, 100, .08, 10.5, '#8d9098'), box(160, .16, 3, 100, .08, 21.5, '#8d9098'));
  for (let i = 0; i < 6; i++) { const x = 84 + i * 7; P_.push(paint(new THREE.CylinderGeometry(.06, .08, 4.5, 6).translate(x, 2.25, 9.6), '#3a3e46'), box(.8, .08, .2, x + .35, 4.5, 9.6, '#3a3e46')); }
  for (const x of [96.6, 97.8, 102.2, 103.4]) P_.push(...plant(x, 0, -15.6, 1.5, '#e8e8e8', x));
  P_.push(box(.06, 1.2, .06, 94.2, 13, -16.95, '#8a8f98'), box(.06, 1.2, .06, 105.8, 13, -16.95, '#8a8f98'));
  ST.add(merged(P_));
  const tw = new THREE.Mesh(towerGeo(16, 72, 16, 100, 36, -25), TOWER); ST.add(tw);
  ST.add(merged([box(17, 6, 17, 100, 3, -25, '#2a2f38'), box(16.6, .5, 1.6, 100, 6.2, -16.4, '#1d2128'), box(5, 4, .3, 100, 2, -16.4, '#ffe8c0')]));
  const sg = plane(9, 1.4, new THREE.MeshBasicMaterial({ map: SIGNTX.tex })); sg.position.set(100, 7.4, -16.55); ST.add(sg);
  BANNER = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.15, 30, 2), new THREE.MeshStandardMaterial({ map: BANTX.tex, roughness: .9, side: THREE.DoubleSide })); BANNER.position.set(100, 13, -16.8); ST.add(BANNER);
  BANNER.userData.base = BANNER.geometry.attributes.position.array.slice();
  ST.add(city(100, -45, 26, 21, 0, 60));
  for (const [x, z, w, h] of [[78, -12, 10, 30], [122, -14, 12, 26], [70, 30, 12, 22], [130, 32, 14, 28]]) ST.add(new THREE.Mesh(towerGeo(w, h, 10, x, h / 2, z), TOWER));
}
function waveBanner(t) { const p = BANNER.geometry.attributes.position, b = BANNER.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1]; p.setZ(i, .18 * Math.sin(x * .7 + t * 2.6) * (.6 + .4 * Math.cos(y)) + .1); } p.needsUpdate = true; BANNER.geometry.computeVertexNormals(); }

// ——— LAB (x = 200): Tony's lab, now a meeting room (with a dead hologram corner) ———
const LAB = set('lab');
const SLIDETX = ctex(1280, 720, (c, w, h, k) => {
  c.fillStyle = '#f7f8fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f3a5a'; c.fillRect(0, 0, w, 150); c.fillStyle = '#c41c24'; c.fillRect(0, 150, w, 10);
  ctext(c, 'Proposal Suit Baru', 60, 78, FONT(600, 80), '#ffffff', 'left');
  ['Latar Belakang', 'Analisis Risiko', 'Rencana Anggaran', 'Timeline Q3 - Q4'].forEach((s, i) => { c.fillStyle = '#c9a24a'; c.fillRect(80, 255 + i * 95, 18, 18); ctext(c, s, 120, 265 + i * 95, FONT(600, 52, 'Quicksand'), '#2a3040', 'left'); });
  c.fillStyle = '#e6e9ef'; c.fillRect(830, 230, 360, 330); c.strokeStyle = '#9aa4b4'; c.lineWidth = 6; c.strokeRect(830, 230, 360, 330);
  c.fillStyle = '#c41c24'; c.beginPath(); c.arc(1010, 330, 50, 0, TAU); c.fill(); c.fillStyle = '#d9a33a'; c.fillRect(960, 390, 100, 140);
  ctext(c, '(1/40)', w - 60, h - 55, FONT(600, 64), '#1f3a5a', 'right');
});
const CHATTX = ctex(720, 450, (c, w, h, k) => {
  c.fillStyle = '#eef1f5'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a4a64'; c.fillRect(0, 0, w, 64); ctext(c, 'Asisten Virtual', 24, 34, FONT(600, 34, 'Quicksand'), '#ffffff', 'left');
  c.fillStyle = '#2f7af0'; c.beginPath(); c.roundRect(300, 92, 396, 66, 22); c.fill(); ctext(c, 'Suit-nya kapan jadi?', 324, 126, FONT(600, 30, 'Quicksand'), '#ffffff', 'left');
  if (k === 'dots') { c.fillStyle = '#d8dde6'; c.beginPath(); c.roundRect(24, 186, 140, 62, 22); c.fill(); c.fillStyle = '#7a8496'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(62 + i * 32, 217, 9, 0, TAU); c.fill(); } }
  if (k === 'answer') { c.fillStyle = '#d8dde6'; c.beginPath(); c.roundRect(24, 186, 560, 112, 22); c.fill(); ctext(c, 'Mohon maaf, silakan hubungi', 48, 222, FONT(600, 30, 'Quicksand'), '#1d2330', 'left'); ctext(c, 'divisi terkait.', 48, 262, FONT(600, 30, 'Quicksand'), '#1d2330', 'left'); }
  c.fillStyle = '#ffffff'; c.fillRect(0, h - 64, w, 64); c.strokeStyle = '#c8ced8'; c.lineWidth = 2; c.strokeRect(14, h - 52, w - 28, 40); ctext(c, 'Ketik pesan…', 30, h - 32, FONT(600, 24, 'Quicksand'), '#9aa0aa', 'left');
});
const PLASTIC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .25, metalness: 0, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false });
const SHEET = new THREE.Group(); SHEET.position.set(196.4, 2.18, -3.9); LAB.add(SHEET);
addTo(SHEET, [foldedCloak(.24, .62, 2.16, 0, TAU, 9, .035, '#dfe6ea'), paint(new THREE.SphereGeometry(.25, 14, 8, 0, TAU, 0, Math.PI / 2).translate(0, -.01, 0), '#dfe6ea')], PLASTIC, false);
const PROJ_CONE = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1, 4, 1, true).rotateY(Math.PI / 4).rotateX(-Math.PI / 2).translate(0, 0, -.5), new THREE.MeshBasicMaterial({ color: '#bcd8ff', transparent: true, opacity: .06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
const SCREEN = plane(2.7, 1.52, new THREE.MeshBasicMaterial({ map: SLIDETX.tex, toneMapped: false })); SCREEN.position.set(200, 2.45, -4.86);
const MON = new THREE.Group(); MON.position.set(203.3, 0, -2.6); MON.rotation.y = -Math.PI / 4; LAB.add(MON);
const MONSCR = plane(.5, .3125, new THREE.MeshBasicMaterial({ map: CHATTX.tex, toneMapped: false })); MONSCR.position.set(0, 1.16, .026); MON.add(MONSCR);
const HOLO = [];
const SEATS2 = [[199.2, -1.7, Math.PI / 2], [199.2, -.6, Math.PI / 2], [199.2, .5, Math.PI / 2], [199.2, 1.6, Math.PI / 2], [200.8, -1.7, -Math.PI / 2], [200.8, -.6, -Math.PI / 2], [200.8, .5, -Math.PI / 2], [200.8, 1.6, -Math.PI / 2]];
const openLaptop = (x, y, z, ry) => { const g = [rbox(.32, .015, .22, 0, .008, 0, '#9aa0a8', .3), paint(new THREE.BoxGeometry(.32, .21, .01).translate(0, .105, 0).rotateX(-.25).translate(0, .015, -.11), '#8a9098'), paint(new THREE.PlaneGeometry(.29, .18).translate(0, .105, .006).rotateX(-.25).translate(0, .015, -.11), '#9fc8ff')];
  return g.map(gg => gg.rotateY(ry).translate(x, y, z)); };
{
  const P_ = [];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) P_.push(box(1.25, .1, 1.25, 195.6 + i * 1.25, -.05, -4.4 + j * 1.25, (i + j) % 2 ? '#2c3138' : '#30353d'));
  P_.push(box(10, 4.5, .2, 200, 2.25, -5, '#232830'), box(.2, 4.5, 11, 195, 2.25, .5, '#262b33'), box(.2, 4.5, 11, 205, 2.25, .5, '#262b33'), box(10.2, .15, 11, 200, 4.55, .5, '#1e2228'));
  // the long meeting table with laptops, cups, papers, water bottles
  P_.push(rbox(1.25, .06, 4.4, 200, .745, -.05, '#c9b28e', .3), box(1.15, .025, 4.3, 200, .705, -.05, '#8a7a62'));
  for (const z of [-1.9, 1.8]) P_.push(cyl(.07, .09, .68, 200, .36, z, '#3a3f48', 10), rbox(.7, .04, .45, 200, .02, z, '#3a3f48', .3));
  for (const [x, z, r] of SEATS2) P_.push(...at(officeChair('#2a2e36'), x, z, r));
  for (const [x, z, r] of SEATS2) { const s = r > 0 ? 1 : -1, xx = 200 - s * .33;
    if (hash(z * 3 + x, 2) > .25) P_.push(...openLaptop(xx, .775, z, r)); P_.push(...mug(xx + s * .2, .775, z + .25, hash(z, x) > .5 ? '#f4f2ec' : '#c41c24'), box(.21, .003, .28, xx + s * .05, .777, z - .3, '#f8f8f4')); }
  P_.push(...bottle(200, .775, -1.2), ...bottle(200, .775, .3), ...bottle(200, .775, 1.2));
  // the old workbench pushed aside, a crate, the cabinet
  P_.push(rbox(1.0, 1.6, .6, 203.6, .8, -4.4, '#3a3f48', .05), box(.9, .05, .5, 203.6, 1.2, -4.35, '#2a2f38'), ...cabinetDoors(203.6, .55, -4.08, .9, .9, 2, '#4a505a', '#9aa0a8'), ...crate(197.4, .3, -4.4, .7, .6, .6, '#8a6a42'), ...crate(197.6, .82, -4.3, .5, .44, .5, '#7a5a38'));
  // the ceiling projector and the screen frame
  P_.push(rbox(.36, .14, .3, 200, 3.75, .6, '#e8e8ea', .2), cyl(.02, .02, .7, 200, 4.12, .6, '#9aa0a8', 6), cyl(.05, .05, .03, 200, 3.75, .44, '#1d1f24', 12), box(2.86, .1, .06, 200, 3.26, -4.86, '#1d1f24'));
  // fluorescent troffers (frames; the tubes are glowing meshes below)
  for (const [x, z] of [[198.6, -2.2], [201.4, -2.2], [198.6, 1.4], [201.4, 1.4]]) P_.push(box(1.3, .05, .6, x, 4.46, z, '#c8ccd4'));
  // the cheap monitor on a stand, on a side table, in the old hologram corner
  P_.push(rbox(.7, .04, .5, 203.3, .72, -2.6, '#e6e2da', .3), ...[[-.3, -.2], [.3, -.2], [-.3, .2], [.3, .2]].map(([x, z]) => cyl(.015, .015, .72, 203.3 + x * .7 - z * .7, .36, -2.6 + x * .7 + z * .7, '#8a8f98', 6)));
  LAB.add(merged(P_));
  for (const [x, z] of [[198.6, -2.2], [201.4, -2.2], [198.6, 1.4], [201.4, 1.4]]) for (const d of [-.15, .15]) LAB.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.2, .03, .06), GLOW('#eef6ff', 2.2)), V(x, 4.42, z + d)));
  MON.add(merged([rbox(.54, .34, .035, 0, 1.16, 0, '#1d1f24', .2), box(.04, .3, .03, 0, .9, -.03, '#2a2a2e'), rbox(.2, .015, .14, 0, .75, -.02, '#2a2a2e', .3), rbox(.3, .012, .1, .05, .75, .2, '#2a2a2e', .3)]));
  LAB.add(SCREEN); PROJ_CONE.position.set(200, 3.75, .44); PROJ_CONE.lookAt(200, 2.45, -4.86); PROJ_CONE.scale.set(1.45, .82, PROJ_CONE.position.distanceTo(SCREEN.position)); LAB.add(PROJ_CONE);
  // dead hologram projectors around the monitor
  for (const [x, z] of [[202.6, -3.6], [204.2, -3.3], [204.3, -1.6]]) {
    LAB.add(merged([cyl(.34, .38, .08, x, .04, z, '#2a2e36', 20), cyl(.25, .25, .01, x, .085, z, '#151820', 20), cyl(.2, .26, .06, x, 4.45, z, '#2a2e36', 20)]));
    const r = new THREE.Mesh(new THREE.TorusGeometry(.3, .012, 4, 32).rotateX(Math.PI / 2).translate(x, .09, z), GLOW('#3ab8ff', .25)); LAB.add(r); HOLO.push(r);
  }
}
const DUST = new THREE.InstancedMesh(new THREE.SphereGeometry(.004, 4, 3), GLOW('#cfe6ff', .9), 60); DUST.frustumCulled = false; DUST.count = 0; scene.add(DUST);
function dust(t, c) { for (let i = 0; i < 60; i++) { const p = V(c.x + (hash(i, 1) - .5) * 1.6 + .05 * Math.sin(t * .3 + i), c.y + ((hash(i, 2) + t * .02) % 1) * 1.4 - .4, c.z + (hash(i, 3) - .5) * 1.6); _m4.makeTranslation(p.x, p.y, p.z); DUST.setMatrixAt(i, _m4); } DUST.count = 60; DUST.instanceMatrix.needsUpdate = true; }

// ——— BRIDGE (x = 300): the alien flagship's bridge ———
const BR = set('bridge');
const ALSKIN = '#8aa088', UNI = '#4a2a6a';
function alien(o) {
  const P = person({ skin: o.skin || ALSKIN, eye: '#e8c020', brow: shade(o.skin || ALSKIN, .7), shirt: o.uni || UNI, lower: o.uni || UNI, trousers: '#241830', sleeve: o.uni || UNI, cuff: '#d9a33a', gloves: shade(o.skin || ALSKIN, .9), shoes: '#151018', boot: true, belt: '#d9a33a', buckle: '#f2d06a', collar: shade(o.uni || UNI, .7) });
  // a second, smaller pair of eyes above the first, ridges over the skull
  for (const s of [-1, 1]) { const e = P.face.eyes[0].clone(); e.position.set(s * .038, .213, .104); e.scale.setScalar(.78); P.neck.add(e); P.face.eyes.push(e); }
  P.face.brows.forEach(b => { b.b.position.y = .238; });
  addTo(P.neck, [...[-1, 0, 1].map(k => paint(new THREE.SphereGeometry(.04, 8, 6).scale(.35, .5, 2.2).translate(k * .055, .31 - Math.abs(k) * .02, -.02), shade(o.skin || ALSKIN, .82)))]);
  if (o.cmd) addTo(P.body, [...[-1, 1].map(s => halfCap(.085, 1.45, '#d9a33a', .7).translate(s * .22, 0, 0)), paint(new THREE.BoxGeometry(.05, .5, .012).rotateZ(.7).translate(0, 1.22, .128), '#d9a33a'),
    paint(new THREE.CylinderGeometry(.11, .14, .09, 14, 1, true).translate(0, 1.5, 0), shade(UNI, .7)), cyl(.025, .025, .01, .1, 1.33, .13, '#e8c020', 10)]);
  return P;
}
const CMD = alien({ cmd: true });
const CREW = [alien({ skin: '#7a9a8a', uni: '#3a2a5a' }), alien({ skin: '#9a9a7a', uni: '#3a2a5a' })];
const PHONE = new THREE.Group(); PHONE.add(merged([rbox(.075, .15, .012, 0, 0, 0, '#1d1f24', .3)])); scene.add(PHONE);
const FLEET = [[285, 20, -120, 1.4], [320, 34, -170, 1.8], [300, 12, -90, 1.0]].map(([x, y, z, s]) => { const g = ship(); g.scale.setScalar(s); g.userData = { x, y, z }; return g; });
{
  const P_ = [box(12, .1, 9, 300, -.05, 0, '#1e1a28')];
  for (let i = 0; i < 9; i++) P_.push(box(12, .012, .03, 300, .002, -4 + i, '#3a2a5a'));
  P_.push(box(.3, 4, 9, 294, 2, 0, '#241e30'), box(.3, 4, 9, 306, 2, 0, '#241e30'), box(12, .3, 9, 300, 4.1, 0, '#1a1622'));
  // the window frame (front, −z) with struts
  P_.push(box(12, .8, .3, 300, .4, -4.2, '#2a2436'), box(12, .5, .3, 300, 3.85, -4.2, '#2a2436'));
  for (const x of [296.4, 300, 303.6]) P_.push(box(.18, 3.2, .3, x, 2.2, -4.2, '#2a2436'));
  // consoles: two side desks with angled panels
  for (const s of [-1, 1]) { P_.push(rbox(1.6, .75, .7, 300 + s * 2.6, .38, -2.6, '#2e2638', .1), paint(new THREE.BoxGeometry(1.5, .05, .55).rotateX(-.5).translate(300 + s * 2.6, .82, -2.65), '#3a3046')); }
  P_.push(...at(officeChair('#2a2236'), 297.4, -1.8, Math.PI), ...at(officeChair('#2a2236'), 302.6, -1.8, Math.PI));
  BR.add(merged(P_, VCM));
  BR.add(at3(new THREE.Mesh(new THREE.PlaneGeometry(11.6, 3.1), GLASS), V(300, 2.25, -4.22)));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) BR.add(at3(new THREE.Mesh(new THREE.PlaneGeometry(.36, .2).rotateX(-.5), GLOW(i % 2 ? '#3ad8c8' : '#b65aff', 1.6)), V(300 + s * 2.6 - .45 + i * .45, .86, -2.62)));
  for (let i = 0; i < 6; i++) BR.add(at3(new THREE.Mesh(new THREE.BoxGeometry(.04, 3.5, .04), GLOW('#9a4aff', 1.6)), V(294.2 + (i % 2) * 11.6, 2, -3 + Math.floor(i / 2) * 3)));
  const gs = []; for (let i = 0; i < 30; i++) { const w = 8 + 10 * hash(i, 31), h = 30 + 50 * hash(i, 32); gs.push(towerGeo(w, h, w, 300 + (hash(i, 33) - .5) * 260, -60 + h / 2, -80 - hash(i, 34) * 140)); }
  BR.add(new THREE.Mesh(mergeGeometries(gs), TOWER));
}

const SET_OF = { hover: 'sky', loop: 'sky', alien: 'sky', pad: 'sky', city: 'sky', hq: 'street', lab: 'lab', suit: 'lab', slide: 'lab', reactor: 'lab', jarvis: 'lab', chat: 'lab', bridge: 'bridge' };

// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//          zenith     horizon    hemi sky   hemi gnd   hemiI keyCol     keyI  key dir         rimCol     rimI
const LIT = {
  dusk: ['#1c2a4a', '#e8906a', '#c8d4f0', '#4a3a34', .8, '#ffd2a8', 2.4, [-.8, .7, .9], '#ff8a4a', 1.6],
  grey: ['#7a8698', '#c0c6ce', '#e2e6ee', '#5a5c62', 1.0, '#eef2f8', 1.5, [.3, 1, .7], '#a8b8d0', .4],
  fluor: ['#18222e', '#243040', '#e6f2ff', '#4a5058', .95, '#eef8ff', 1.8, [.2, 1, .5], '#7ac8ff', .6],
  react: ['#05070a', '#0a0e14', '#7a90b0', '#1a1c22', 1.0, '#ffb880', 3.0, [.7, .5, 1], '#2ab8ff', 2.0],
  dim: ['#04060a', '#0a0e16', '#4a6688', '#121418', .3, '#9ab8f0', .8, [.3, 1, .6], '#2a7aff', .9],
  red: ['#2a0608', '#ff5a2a', '#ffb0a0', '#401818', .75, '#ff9a6a', 2.2, [-.5, .6, 1], '#b04aff', 1.4],
  retreat: ['#2a2a5a', '#ffa868', '#ffd8c0', '#503030', .85, '#ffc890', 2.3, [-.6, .7, 1], '#ff8a50', 1.2],
  bridge: ['#2a0608', '#ff6a3a', '#c8b8e8', '#302840', .9, '#e8d8ff', 2.4, [.2, .8, 1], '#8a4aff', 1.6],
};
const LIT_OF = { hover: 'dusk', loop: 'dusk', hq: 'grey', lab: 'fluor', suit: 'fluor', slide: 'fluor', reactor: 'react', jarvis: 'dim', chat: 'dim', alien: 'red', pad: 'red', city: 'retreat', bridge: 'bridge' };

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const HOVER_Y = 3.3;
const hoverCam = ht => { const k = (ht + 8.8) / 15; return look(V(lerp(1.6, .55, k), lerp(2.0, 2.85, k), lerp(4.6, 2.5, k)), V(0, HOVER_Y + 1.0, 0), 44, .12); };
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id;
  switch (id) {
    case 'hover': case 'loop': hoverCam(hookTime(t)); break;
    case 'hq': { const e = eio(seg(t, 8.0, sh.t1)); look(V(100, lerp(1.7, 9, e), lerp(6, 16, e)), V(100, lerp(3.5, 60, e), lerp(-16.5, -25, e)), 52, .05); break; }
    case 'lab': look(V(200, lerp(1.75, 1.68, u), lerp(3.9, 2.6, u)), V(200, 1.55, -4.5), 46, .15); break;
    case 'suit': look(V(lerp(198.1, 197.8, u), 1.55, lerp(-1.6, -2.0, u)), V(196.4, 1.25, -3.9), 38, .3); break;
    case 'slide': look(V(201.55, 1.5, lerp(.7, .4, u)), V(200.15, 2.05, -4.4), 40, .2); break;
    case 'reactor': { const c = V(200.04, 1.21, 2.6 + .15); look(V(c.x + lerp(.16, .1, u), c.y + .04, c.z + lerp(.92, .8, u)), c, 42, .1); break; }
    case 'jarvis': look(V(lerp(202.2, 202.5, u), 1.2, lerp(-1.25, -1.55, u)), V(203.3, .98, -2.55), 40, .15); break;
    case 'chat': look(V(lerp(202.55, 202.78, u), lerp(1.24, 1.2, u), lerp(-1.82, -2.06, u)), V(203.3, 1.15, -2.6), 40, .4); break;
    case 'alien': look(V(1.2, 1.5, -1.2), V(lerp(-6, -2, u), lerp(14, 26, eio(u)), -110), 52, .05); break;
    case 'pad': look(V(lerp(1.1, .8, u), .55, lerp(3.6, 3.0, u)), V(0, 1.05, 0), 46, .15); break;
    case 'city': look(V(-1.5, 1.7, 5.5), V(lerp(8, 14, u), lerp(30, 40, u), -130), 50, .05); break;
    case 'bridge': look(V(lerp(300.45, 300.35, u), 1.62, lerp(1.0, .7, u)), V(300, 1.6, -1.5), 40, .3); break;
    default: look(V(0, 1.5, 3), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
function placeAll(t, sh) {
  for (const P of PEOPLE) P.g.visible = false;
  for (const k in SETS) SETS[k].visible = SET_OF[sh.id] === k;
  sparksOff(); SMOKE.count = 0; DUST.count = 0; PHONE.visible = false; DRESS.visible = false;
  const id = sh.id, u = seg(t, sh.t0, sh.t1), set_ = SET_OF[id];
  SHIPS.forEach(s => { s.visible = set_ === 'sky' && id !== 'hover' && id !== 'loop'; });
  FLEET.forEach(s => { s.visible = id === 'bridge'; });
  setArmorPower(1); setThrust(t, 0, 0); thrL.intensity = 0; SHEET.visible = id === 'suit' || id === 'lab' || id === 'slide';
  // —— hook / loop: hovering over the skyline, the thrusters sputter and die, the suit freezes mid-air ——
  if (id === 'hover' || id === 'loop') {
    const ht = hookTime(t), dead = ht > T.die, sp = ht > T.sputter && !dead;
    const bob = dead ? .06 * Math.sin(T.die * 2.2) - .05 * eo(seg(ht, T.die, T.die + .15)) : .06 * Math.sin(ht * 2.2);
    const jerk = dead ? .12 * Math.exp(-(ht - T.die) * 9) * Math.sin((ht - T.die) * 40) : 0;
    const stiff = dead ? eo(seg(ht, T.die, T.die + .2)) : 0;
    pose(ARM, { pos: V(0, HOVER_Y + bob, 0), head: .25, lean: .04 + jerk * .5, roll: jerk,
      hands: { L: { p: V(lerp(.42, .55, stiff), lerp(1.0, 1.12, stiff), .1), pole: V(1, 0, -.3) }, R: { p: V(lerp(-.42, -.5, stiff), lerp(1.0, 1.08, stiff), .12), pole: V(-1, 0, -.3) } },
      feet: { L: V(.14, .1, lerp(.02, .12, stiff)), R: V(-.13, lerp(.1, .2, stiff), lerp(.02, -.08, stiff)) }, look: { pitch: lerp(-.05, .12, stiff), yaw: lerp(0, -.2, stiff) } });
    const fk = dead ? 0 : sp ? (Math.sin(ht * 47) > -.1 ? .9 : .05) * (hash(Math.floor(ht * 24), 3) > .3 ? 1 : .1) : 1;
    setThrust(t, fk, fk * .7);
    setArmorPower(dead ? .55 : 1);
  }
  // —— lab: the meeting room ——
  if (set_ === 'lab') {
    PROJ_CONE.visible = id !== 'jarvis' && id !== 'chat'; PROJ_CONE.material.opacity = .05 + .015 * Math.sin(t * 13) * (Math.sin(t * 2.1) > .6 ? 1 : 0);
    SLIDETX.set('s1'); CHATTX.set(t >= T.ding ? 'answer' : t >= T.dots ? 'dots' : 'q');
    HOLO.forEach((r, i) => r.material.color.set('#3ab8ff').multiplyScalar(.12 + .1 * (hash(Math.floor(t * 6) + i, 9) > .93 ? 1 : 0)));
    if (id === 'lab' || id === 'slide' || id === 'suit') {
      // the sleeping one (the head nods down, jerks up), two others half-listening
      const nod = (t * .55) % 1, hp = nod < .85 ? ss(nod / .85) * .55 : .55 * (1 - ss((nod - .85) / .15));
      sit(STAFF, V(200.8, 0, -1.7), -Math.PI / 2, { hands: HT.lap, look: { pitch: hp, roll: .1 }, face: { shut: true } });
      sit(S[0], V(199.2, 0, -.6), Math.PI / 2, { look: { pitch: .25, yaw: -.3 }, face: { half: true } });
      sit(S[2], V(200.8, 0, .5), -Math.PI / 2, { hands: HT.chin, look: { pitch: .1, yaw: .5 }, face: { half: true, brow: -.3 } });
      sit(S[5], V(199.2, 0, 1.6), Math.PI / 2, { look: { pitch: .3 }, face: { half: true } });
      // the suit stands under the plastic sheet
      pose(ARM, { pos: V(196.4, 0, -3.9), head: .35 }); setArmorPower(.08);
    }
    if (id === 'jarvis' || id === 'chat') dust(t, V(203.0, 1.4, -2.4));
  }
  // —— reactor close-up ——
  if (id === 'reactor') {
    pose(ARM, { pos: V(200, 0, 2.6), head: 0, hands: HT.hips }); DRESS.visible = true;
    STK.scale.setScalar(t < T.sticker ? .001 : Math.min(1, pop(t, T.sticker, .3)));
    SEG.scale.setScalar(t < T.segel ? .001 : Math.min(1, pop(t, T.segel, .3)));
    const fl = hash(Math.floor(t * 18), 5), z1 = Math.exp(-Math.abs(t - T.zap1) * 8), z2 = Math.exp(-Math.abs(t - T.zap2) * 8);
    setArmorPower(.45 * clamp((fl > .25 ? .55 + .3 * fl : .06) * (1 - .9 * Math.max(z1, z2) * (Math.sin(t * 80) > 0 ? 1 : 0)), 0, 1));
    ARM.g.updateMatrixWorld(true);
    sparks(t, ARM.body.localToWorld(V(-.06, 1.24, .17)), .05 + .6 * Math.max(z1, z2), .045);
  }
  // —— rooftop under the red sky ——
  if (set_ === 'sky' && id !== 'hover' && id !== 'loop') {
    smoke(t, SMOKE_SRC);
    const dsc = ss(seg(t, T.ships - 1.5, T.ships + 9)), ret = id === 'city' ? eio(seg(t, T.retreat - .4, sh.t1 + 1.5)) : 0;
    SHIPS.forEach((s, i) => { const d = s.userData; s.position.set(d.x + ret * (d.x > 0 ? 25 : -25), d.y + 40 * (1 - dsc) + 45 * ret * ret + .6 * Math.sin(t * .7 + i), d.z - 30 * ret); s.rotation.set(0, .35 + i * .5 + ret * Math.PI * (i % 2 ? 1 : -1), .03 * Math.sin(t + i)); });
  }
  if (id === 'alien') {
    [[S[1], -1.4, -5.6, .2], [STAFF, -.6, -5.9, -.15], [S[6], .6, -5.5, .1], [S[3], 2.2, -5.8, -.2]].forEach(([P, x, z, yw], i) => pose(P, { pos: V(x, 0, z), head: Math.PI + yw, look: { pitch: -.45 }, hands: i === 1 ? HT.head : null }));
  }
  if (id === 'pad') {
    const ig = ss(seg(t, T.ignite, T.cuti - .2)), dead = t >= T.cuti, die = dead ? 1 - eo(seg(t, T.cuti, T.cuti + .35)) : 1;
    const k = ig * die, shake = dead ? 0 : .006 * ig * Math.sin(t * 70);
    pose(ARM, { pos: V(shake, 0, 0), head: 0, drop: .48, lean: .55,
      hands: { R: { p: V(-.3, .5, .5), pole: V(-1, 0, 0) }, L: { p: V(.42, 1.05, -.05), pole: V(1, 0, 0) } },
      feet: { L: V(.16, .09, .4), R: V(-.14, .09, -.42) }, look: { pitch: -.55 } });
    setThrust(t, k, k); setArmorPower(dead ? .5 + .5 * die : 1);
  }
  if (id === 'city') smoke(t, SMOKE_SRC);
  // —— the alien bridge: the commander on the phone, the crew idle ——
  if (id === 'bridge') {
    const sigh = ss(seg(t, 58.4, 59.4)) * (1 - ss(seg(t, 59.8, 60.6)));
    pose(CMD, { pos: V(300, 0, -1.4), head: -.1, lean: .05 + .08 * sigh, hands: { R: { p: V(-.12, 1.68, .06), pole: V(-1, -.6, 0) }, L: { p: V(.05, 1.8 + .02 * Math.sin(t * 6) * sigh, .16), pole: V(1, -.4, 0) } },
      look: { pitch: .12 + .1 * sigh, yaw: .15 }, face: { half: true, brow: -.6, open: .1 + .25 * sigh } });
    holdAt(PHONE, CMD, 'R', V(0, -.04, .03), [0, Math.PI / 2, 0]);
    sit(CREW[0], V(297.4, 0, -1.8), Math.PI, { hands: HT.chin, look: { pitch: .2 }, face: { half: true } });
    sit(CREW[1], V(302.6, 0, -1.8), Math.PI + .3, { hands: HT.lap, lean: -.2, look: { pitch: -.3, yaw: .4 }, face: { shut: true } });
    const turn = eio(seg(t, 57.6, 62));
    FLEET.forEach((s, i) => { const d = s.userData; s.position.set(d.x + turn * (i - 1) * 20, d.y + 18 * turn * turn, d.z - 20 * turn); s.rotation.set(0, .3 + i * .4 + turn * Math.PI * .9, 0); });
  }
}
const holdAt = (obj, P, side, off = V(), rot = null) => { obj.visible = true; P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; obj.position.copy(A.el.localToWorld(V(0, -.3, 0).add(off))); const q = new THREE.Quaternion(); A.el.getWorldQuaternion(q); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); };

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
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'hover') {
    const a = ss(seg(t, .1, .4));
    hudBox(W / 2 - 300, 250, 600, 560, 'rgba(255,90,90,.85)', a);
    alertPlate(t, 'appr37', ['MENUNGGU APPROVAL (3/7)'], W / 2, 330, T.hudA, sh.t1 + .15, { size: 52 });
    if (t > T.die + .1) tag(t, 'thr', 'THRUSTER: OFFLINE', W / 2, 520, T.die + .1, sh.t1 + .15, { size: 40, color: '#ff8a8a', plate: 'rgba(20,6,10,.7)', stagger: .015 });
  }
  if (id === 'hq') {
    const sgn = ST.children.find(o => o.material && o.material.map === SIGNTX.tex);
    if (sgn) { const b = boxOf(sgn, 9, 1.4); if (onScreen(b)) shown.sign = { text: 'PT STARK INDUSTRI Tbk', box: b }; }
    const bb = boxOf(BANNER, 11.5, 2.15); if (onScreen(bb)) shown.banner = { text: 'UNDER NEW MANAGEMENT', box: bb };
  }
  if (id === 'slide' && t > T.slide) { const b = boxOf(SCREEN, 2.7, 1.52); if (onScreen(b)) shown.slide = { text: 'Proposal Suit Baru (1/40)', box: b }; }
  if (id === 'reactor') {
    if (t > T.sticker + .3) shown.garansi = { text: 'GARANSI 7 HARI', box: boxOf(STK, .1, .055) };
    if (t > T.segel + .3) shown.segel = { text: 'SEGEL JANGAN DIRUSAK', box: boxOf(SEG, .11, .023) };
  }
  if (id === 'chat') {
    if (t >= T.dots && t < T.ding) { const p = Math.min(1, pop(t, T.dots, .25)); g.save(); g.translate(150, 520); g.scale(p, p); rr(0, 0, 200, 92, 40, '#eceff4');
      for (let i = 0; i < 3; i++) { g.fillStyle = '#7a8496'; g.globalAlpha = .4 + .6 * Math.max(0, Math.sin(t * 9 - i * .8)); g.beginPath(); g.arc(55 + i * 45, 46, 13, 0, TAU); g.fill(); } g.restore(); }
    if (t >= T.ding) { bubble(t, 'bot', 'Mohon maaf, silakan hubungi divisi terkait.', T.ding, 110, 470, 700, false);
      g.save(); g.font = '600 30px Quicksand'; g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'left'; g.fillText('Asisten Virtual · baru saja', 120, 450); g.restore(); }
  }
  if (id === 'pad') {
    const t0 = 44.0; if (t >= t0) {
      const a = ss(seg(t, t0, t0 + .3)); g.save(); g.globalAlpha = a; rr(W / 2 - 330, 250, 660, 150, 16, 'rgba(8,20,30,.82)'); g.strokeStyle = '#5ad8ff'; g.lineWidth = 3; g.strokeRect(W / 2 - 322, 258, 644, 134);
      for (let i = 0; i < 7; i++) { const on = i < 6, x = W / 2 - 290 + i * 84; rr(x, 330, 72, 36, 6, on ? '#3ad87a' : (t >= T.cuti && Math.sin(t * 14) > 0 ? '#ff3a3a' : '#3a4a5a')); }
      g.font = '600 46px "Josefin Sans"'; g.fillStyle = '#e8f8ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('APPROVAL  6/7', W / 2, 296); g.restore();
      if (a > .99) shown.appr67 = { text: 'APPROVAL 6/7', box: [W / 2 - 330, 250, W / 2 + 330, 400] };
    }
    alertPlate(t, 'cuti', ['APPROVER:', 'SEDANG CUTI'], W / 2, 440, T.cuti, sh.t1 + .15, { size: 64, report: 'APPROVER: SEDANG CUTI' });
  }
  if (id === 'loop') {
    const fade = 1 - ss(seg(t, DUR - .45, DUR - .02));
    if (t >= T.ep3) {
      const p = Math.min(1, pop(t, T.ep3, .35)); g.save(); g.globalAlpha = fade; g.translate(W / 2, 360); g.scale(p, p);
      rr(-430, -150, 860, 300, 26, 'rgba(10,18,30,.88)'); g.strokeStyle = '#d9a33a'; g.lineWidth = 5; g.strokeRect(-418, -138, 836, 276);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 52px "Josefin Sans"'; g.fillStyle = '#d9a33a'; g.fillText('EP 3', 0, -82);
      g.font = '600 50px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.fillText('AVENGERS TOWER JADI', 0, -6); g.fillText('COWORKING SPACE', 0, 60); g.restore();
      if (t - T.ep3 > .4 && fade > .99) shown.ep3 = { text: 'EP 3: AVENGERS TOWER JADI COWORKING SPACE', box: [W / 2 - 430, 210, W / 2 + 430, 510] };
    }
    if (t >= T.follow) {
      const p = Math.min(1, pop(t, T.follow, .3)), press = t > T.follow + .6 && t < T.follow + .9 ? .92 : 1, done = t > T.follow + .75;
      g.save(); g.globalAlpha = fade; g.translate(W / 2, 1180); g.scale(p * press, p * press); rr(-200, -58, 400, 116, 58, done ? '#3a3f4a' : '#e8303a');
      g.font = '600 52px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(done ? '✓ FOLLOWING' : '+ FOLLOW', 0, 4);
      if (t > T.follow + .35 && t < T.follow + 1.3) { g.fillStyle = '#ffffff'; g.globalAlpha = fade * (1 - ss(seg(t, T.follow + 1.0, T.follow + 1.3))); g.beginPath(); const hx = 120 - 60 * ss(seg(t, T.follow + .35, T.follow + .6)), hy = 90 - 50 * ss(seg(t, T.follow + .35, T.follow + .6));
        g.moveTo(hx, hy); g.lineTo(hx + 26, hy + 64); g.lineTo(hx + 34, hy + 38); g.lineTo(hx + 60, hy + 34); g.closePath(); g.fill(); }
      g.restore();
      if (t - T.follow > .35 && fade > .99) shown.follow = { text: 'FOLLOW', box: [W / 2 - 200, 1122, W / 2 + 200, 1238] };
    }
  }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.38 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    folderIcon(x0 + 18, SUB_Y - 4 - (lines.length - 1) * 29, 19);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = L.who === 'bot' ? '#cfe6ff' : '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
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
  const ht = hookTime(t);
  let shake = 0;
  if (sh.id === 'hover' && ht > T.die) shake += .01 * Math.exp(-(ht - T.die) * 6);
  if (sh.id === 'reactor') shake += .004 * (Math.exp(-Math.abs(t - T.zap1) * 6) + Math.exp(-Math.abs(t - T.zap2) * 6)) + .0012;
  if (sh.id === 'pad' && t < T.cuti) shake += .005 * ss(seg(t, T.ignite, T.cuti));
  if (sh.id === 'alien') shake += .002 * ss(seg(t, T.ships, T.ships + 2));
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 1.2 ? .01 : .05; camera.far = 900; camera.updateProjectionMatrix();
  const L = LIT[LIT_OF[sh.id]];
  hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4];
  key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg.clone(); if (tg.distanceTo(CAM.pos) > 30) tg.copy(CAM.pos).add(CAM.tg.clone().sub(CAM.pos).setLength(8));
  const kd = V(...L[7]).normalize();
  key.position.copy(tg).add(kd.multiplyScalar(30)); key.target.position.copy(tg);
  const ext = clamp(CAM.pos.distanceTo(tg) * .9 + 2, 2, 30);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  if (sh.id === 'hq') waveBanner(t);
  // the city retreat: the red sky cools to dusk
  const zen = new THREE.Color(L[0]), hor = new THREE.Color(L[1]);
  if (sh.id === 'city') { const k = ss(seg(t, sh.t0, sh.t1)); zen.lerpColors(new THREE.Color(LIT.red[0]), new THREE.Color(LIT.retreat[0]), k); hor.lerpColors(new THREE.Color(LIT.red[1]), new THREE.Color(LIT.retreat[1]), k); }
  post.comp.zen.value.copy(zen); post.comp.hor.value.copy(hor); post.comp.stars.value = 0; post.comp.time.value = t;
  const sky = SET_OF[sh.id] === 'sky' || sh.id === 'bridge';
  post.comp.hz0.value = sky ? 90 : 60; post.comp.hz1.value = sky ? 480 : 260;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade;
  const dead = sh.id === 'pad' && t >= T.cuti ? ss(seg(t, T.cuti, T.cuti + .3)) : 0;
  gd.sat.value = 1.08 * (1 - .45 * dead); gd.contrast.value = .12 + .05 * dead;
  gd.lift.value.setRGB(.0, .016, .03);                                // teal shadows
  gd.vig.value = .26 + .1 * dead;
  let flash = 0;
  if (sh.id === 'reactor') flash += .25 * (Math.exp(-Math.abs(t - T.zap1) * 14) + Math.exp(-Math.abs(t - T.zap2) * 14));
  if (sh.id === 'pad' && t >= T.cuti) flash += .3 * Math.exp(-(t - T.cuti) * 8);
  gd.flash.value = flash;
  gd.tint.value.setRGB(1.03, .99, .95);                              // warm highlights over the teal lift
  if (sh.id === 'alien' || sh.id === 'pad') gd.tint.value.setRGB(1.06, .97, .94);
  if (sh.id === 'jarvis' || sh.id === 'chat' || sh.id === 'reactor') gd.tint.value.setRGB(.96, 1.0, 1.05);
  post.composer.render();
  hud(t, sh);
}
window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

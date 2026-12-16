// Stark Industries Setelah Tony Pergi, Ep 3: "Avengers Tower Jadi Coworking Space" — Low-poly office parody (9:16, 62.4 s, loops)
// Generic designs only: the same red-gold visor armour as Ep 1–2, the generic masked villain from Ep 1, office tenants,
// ibu-ibu arisan. No real logos, people or brand marks; names appear only as spoken/subtitled jokes. Two sets (rooftop at x 0,
// interior x 190…290), perspective camera per shot (hard cuts), depth of field, teal shadows / warm highlights; render(t) is pure.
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
    const x = Math.sin(a) * r, z = Math.cos(a) * r - 20; if (z > -12 && Math.abs(x) < 26) continue; gs.push(towerGeo(w, h, w * (.7 + .6 * hash(i, 9)), x, -62 + h / 2, z)); }
  SK.add(new THREE.Mesh(mergeGeometries(gs), TOWER));
  SK.add(merged([box(600, .2, 600, 0, -62, -100, '#2a2c34')]));
}

const LAND_Z0 = .6, GATE_Z = -2.95;
// —————————————————— Ep 3 cast ——————————————————
// the masked villain from Ep 1 (generic: riveted steel mask, green hood and cloak) — now a tenant at the next desk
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
const HIJ = [['#c98d62', '#7a2a4a', '#b05a7a'], ['#e8b48e', '#2a5a6a', '#4a8a9a'], ['#d9a077', '#6a5a2a', '#a89048'], ['#8d5a3b', '#4a2a6a', '#7a5aa8']];
const IBU = HIJ.map(([sk, hj, cl], i) => { const P = person({ skin: sk, shirt: cl, lower: cl, trousers: shade(cl, .8), sleeve: cl, cuff: shade(cl, .8), brow: '#2a1d16', eye: '#2a1a10', shoes: '#2a1a14', collar: cl });
  const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74);
  addTo(P.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), hj), foldedCloak(.12, .3, .3, 0, TAU, 10, .012, hj).translate(0, .1, 0)], VCS);
  addTo(P.body, [foldedCloak(.2, .34, .62, 0, TAU, 12, .014, cl).translate(0, 1.02, 0)], VCS);   // long gamis skirt
  if (i === 1) glasses(P); return P; });
// the arisan glass with rolled names
const GELAS = new THREE.Group(); scene.add(GELAS);
addTo(GELAS, [lathe([[0, 0], [.05, 0], [.055, .14], [.05, .14], [.045, .01], [0, .01]], 14, '#d8e8f0'), ...Array.from({ length: 9 }, (_, i) => cyl(.007, .007, .05, -.025 + (i % 3) * .025, .03 + Math.floor(i / 3) * .012, -.02 + (i % 2) * .03, ['#f4f0e0', '#ffd8e0', '#d8f0ff'][i % 3], 5).rotateZ(.8 * hash(i, 4)))], new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .15, transparent: true, opacity: .8 }));

// —————————————————— the hammer doorstop (generic: square head, leather-wrapped handle) ——————————————————
const HAMMER = new THREE.Group(); scene.add(HAMMER);
{ const iron = '#8a8f98', P_ = [cyl(.018, .02, .36, 0, -.44, 0, '#5a3a24', 8)];
  for (let i = 0; i < 9; i++) P_.push(tor(.021, .004, 0, -.3 - i * .034, 0, '#3a2414', Math.PI / 2 + .15, 8));
  P_.push(sph(.024, 0, -.27, 0, iron, 1, .7, 1, 8, 6), paint(new THREE.TorusGeometry(.03, .005, 4, 12).rotateY(Math.PI / 2).translate(0, -.24, 0), '#3a2414'));
  P_.push(rbox(.25, .135, .135, 0, -.66, 0, iron, .12));
  for (const s of [-1, 1]) { P_.push(rbox(.02, .145, .145, s * .13, -.66, 0, '#a0a6ae', .2), rbox(.012, .14, .14, s * .085, -.66, 0, '#5a6068', .1)); }
  P_.push(box(.06, .02, .142, 0, -.66, 0, '#5a6068'));
  addTo(HAMMER, P_, VCM); }
const TAGTX = ctex(420, 200, (c, w, h) => { c.fillStyle = '#fff6d0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c41c24'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
  ctext(c, 'JANGAN', w / 2, 66, FONT(600, 62), '#c41c24'); ctext(c, 'DIPINDAH', w / 2, 142, FONT(600, 62), '#1d2330'); });
const HTAG = plane(.16, .076, new THREE.MeshBasicMaterial({ map: TAGTX.tex, color: '#e0e0e0', side: THREE.DoubleSide })); HAMMER.add(HTAG); HTAG.position.set(0, -.66, .075); HTAG.rotation.z = -Math.PI / 2;

// —————————————————— the rooftop entrance: a glass kiosk with turnstile gates ——————————————————
const GATE = new THREE.Group(); SK.add(GATE); GATE.position.set(0, 0, -3.4);
{ const P_ = [box(5.6, .12, 2.6, 0, .06, -1.6, '#4a4f58'), box(5.6, .18, 2.8, 0, 3.1, -1.6, '#2a2d34'), box(.16, 3, .16, -2.75, 1.55, -.3, '#3a3e46'), box(.16, 3, .16, 2.75, 1.55, -.3, '#3a3e46'),
    box(.16, 3, .16, -2.75, 1.55, -2.9, '#3a3e46'), box(.16, 3, .16, 2.75, 1.55, -2.9, '#3a3e46'), box(1.2, 2.3, .08, 0, 1.25, -2.9, '#6a6e76'), box(.5, .9, .1, 1.6, .95, -2.85, '#2a2d34')];
  for (const x of [-1.25, 0, 1.25]) P_.push(rbox(.22, 1.0, .9, x, .5, 0, '#c8ccd4', .15), rbox(.24, .06, .92, x, 1.02, 0, '#2a2d34', .2));
  GATE.add(merged(P_));
  for (const z of [-.3, -2.9]) GATE.add(at3(new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.9, .03), GLASS), V(0, 1.55, z)));
  for (const x of [-2.75, 2.75]) GATE.add(at3(new THREE.Mesh(new THREE.BoxGeometry(.03, 2.9, 2.6), GLASS), V(x, 1.55, -1.6)));
}
const FLAPS = [-.62, .62].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .55, .02), new THREE.MeshStandardMaterial({ color: '#cfe4f0', transparent: true, opacity: .45, roughness: .05 })); m.position.set(x, .78, 0); GATE.add(m); return m; });
const GLAMP = [-1.25, 0, 1.25].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, .3), GLOW('#ff3030', 2.6)); m.position.set(x, 1.06, .05); GATE.add(m); return m; });
// the neon sign on the tower's face
const NEONTX = ctex(1400, 300, (c, w, h) => { c.fillStyle = '#14161c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff4fa0'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
  c.shadowColor = '#ff4fa0'; c.shadowBlur = 24; ctext(c, 'KANTOR DISEWAKAN', w / 2, h / 2 + 8, FONT(600, 122), '#ffd6ec'); });
const NEON = plane(12, 2.57, new THREE.MeshBasicMaterial({ map: NEONTX.tex, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(1.4) })); NEON.position.set(0, -6.2, 7.06); SK.add(NEON);
SK.add(merged([box(12.4, .2, .3, 0, -4.8, 7.1, '#2a2d34'), box(12.4, .2, .3, 0, -7.6, 7.1, '#2a2d34'), ...[-5, 0, 5].map(x => box(.12, 1.8, .4, x, -3.9, 7.1, '#3a3e46'))]));

// —————————————————— INTERIOR (x = 200…290): the coworking floor, meeting room, lockers, command room, hangar ——————————————————
const IN = set('in');
const wood = (w, d, x, y, z, n = 18) => { const P_ = []; for (let i = 0; i < n; i++) P_.push(box(w / n - .005, .04, d, x - w / 2 + (i + .5) * w / n, y, z, ['#a8774a', '#9a6a40', '#b0824f', '#94663e'][i % 4])); return P_; };
const openLaptop = (x, y, z, ry, scr = '#9fc8ff', s = 1) => [rbox(.32 * s, .015, .22 * s, 0, .008, 0, '#9aa0a8', .3), paint(new THREE.BoxGeometry(.32 * s, .21 * s, .01).translate(0, .105 * s, 0).rotateX(-.25).translate(0, .015, -.11 * s), '#8a9098'),
  paint(new THREE.PlaneGeometry(.29 * s, .18 * s).translate(0, .105 * s, .006).rotateX(-.25).translate(0, .015, -.11 * s), scr)].map(g => g.rotateY(ry).translate(x, y, z));
const beanBag = (x, z, hex, r = .5) => { const g = new THREE.SphereGeometry(r, 16, 10); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(X, Z); const k = 1 + .06 * Math.sin(a * 5 + Y * 6); p.setXYZ(i, X * k, (Y < 0 ? Y * .35 : Y * .62 - Math.max(0, .2 - Math.hypot(X, Z)) * .4), Z * k); }
  g.computeVertexNormals(); return paint(g.translate(x, r * .35, z), hex); };
const pendant = (x, y, z) => [cyl(.004, .004, 3.4 - y, x, (3.4 + y) / 2 + .2, z, '#1a1a1a', 4), paint(new THREE.ConeGeometry(.18, .2, 14, 1, true).translate(x, y + .1, z), '#1d1f24'), cyl(.03, .03, .04, x, y + .2, z, '#1d1f24', 8)];
const BULB = GLOW('#ffd9a0', 3.2);
{
  // —— lobby / hot desks (x 192…208, z −6…6) ——
  const P_ = [...wood(16, 12, 200, -.02, 0, 40), box(16, .2, .2, 200, 3.5, -6, '#c8c0b0'), box(16, 3.6, .2, 200, 1.8, -6.1, '#e8e1d4'), box(.2, 3.6, 12, 208.1, 1.8, 0, '#dcd4c4'), box(.2, 3.6, 12, 191.9, 1.8, 0, '#dcd4c4'), box(16.4, .2, 12.4, 200, 3.65, 0, '#d4cdc0'), box(16, .12, .04, 200, .06, -5.99, '#8a6a48')];
  for (let i = 0; i < 12; i++) P_.push(box(.08, 3.4, .06, 205.5 + i * .11, 1.75, -5.97, '#a8774a'));   // wood slats
  for (let i = 0; i < 8; i++) P_.push(box(16, .06, .06, 200, 3.45, -5 + i * 1.4, '#3a3e46'));   // exposed ceiling rails
  // the long hot desk
  P_.push(rbox(6.2, .05, 1.1, 203.4, .75, 1.0, '#c8a070', .1), box(6.2, .02, .02, 203.4, .77, 1.55, '#8a6a48'));
  for (const x of [200.5, 203.4, 206.3]) for (const z of [.55, 1.45]) P_.push(box(.05, .73, .05, x, .37, z, '#1d1f24'));
  for (const x of [200.5, 203.4, 206.3]) P_.push(box(.05, .05, .95, x, .08, 1.0, '#1d1f24'));
  P_.push(...openLaptop(201.2, .775, .7, Math.PI), ...openLaptop(202.4, .775, .7, Math.PI), ...openLaptop(202.6, .775, 1.3, 0), ...openLaptop(203.9, .775, 1.3, 0, '#2a2e38'), ...openLaptop(205.6, .775, .7, Math.PI, '#c8e8ff'));
  P_.push(...mug(201.6, .775, .85, '#c41c24'), ...mug(202.9, .775, 1.25), ...mug(205.2, .775, .6, '#2a5a8a'), ...bottle(206.0, .775, 1.2), ...lampDesk(206.6, .775, .8));
  for (const [x, z, r] of [[201.2, .1, 0], [202.4, .1, 0], [205.6, .1, 0], [202.6, 1.9, Math.PI], [203.9, 1.9, Math.PI], [204.8, 1.9, Math.PI]]) P_.push(...officeChair('#2a2d34').map(g => g.clone().rotateY(r).translate(x, 0, z)));
  for (const x of [201.2, 203.4, 205.6]) P_.push(...pendant(x, 2.3, 1.0));
  // bean bags + low table + rug near the board
  P_.push(beanBag(197.6, -3.0, '#d9a33a'), beanBag(199.2, -2.6, '#3a8a8a', .46), beanBag(196.4, -1.6, '#b05a4a', .44), cyl(.45, .45, .04, 198.4, .32, -1.9, '#c8a070', 18), cyl(.03, .03, .3, 198.4, .16, -1.9, '#1d1f24', 6),
    paint(new THREE.CylinderGeometry(2.0, 2.0, .015, 30).scale(1.3, 1, .8).translate(198.2, .01, -2.4), '#5a6a7a'), ...mug(198.3, .34, -1.8, '#f4f2ec'));
  P_.push(...plant(193.0, 0, -5.4, 1.4, '#e6e0d0', 3), ...plant(207.3, 0, -5.4, 1.2, '#2a2d34', 5), ...plant(207.4, 0, 4.5, 1.3, '#e6e0d0', 7), ...plant(193.0, 0, 3.6, 1.1, '#c8a070', 9));
  // coffee corner on the back wall: counter, machine, jar of sachets
  P_.push(rbox(2.2, .9, .6, 202.0, .45, -5.65, '#3a3e46', .05), rbox(2.3, .05, .66, 202.0, .92, -5.65, '#e8e4dc', .2), rbox(.4, .5, .36, 201.3, 1.2, -5.7, '#1d1f24', .1), cyl(.012, .012, .1, 201.3, 1.0, -5.5, '#8a8f98', 6),
    lathe([[0, 0], [.1, 0], [.11, .26], [.08, .3], [0, .3]], 12, '#d8e8f0').translate(202.2, .95, -5.6), ...mug(202.6, .95, -5.55), ...mug(202.75, .95, -5.5, '#c41c24'));
  for (let i = 0; i < 6; i++) P_.push(box(.05, .08, .01, 202.16 + (i % 3) * .035, 1.0 + Math.floor(i / 3) * .08, -5.55, ['#c41c24', '#2a2018', '#d9a33a'][i % 3]));
  // the alarm on the back wall: red dome + base, taped over
  P_.push(rbox(.34, .34, .08, 204.6, 2.4, -5.97, '#d8d8d4', .2), box(.5, .08, .06, 204.6, 2.0, -5.98, '#c41c24'));
  // TV bracket on the right wall
  P_.push(rbox(.06, 1.08, 1.86, 207.97, 2.05, -2.4, '#1d1f24', .05), box(.1, .2, .2, 208.0, 2.05, -2.4, '#3a3e46'));
  IN.add(merged(P_));
  for (const x of [201.2, 203.4, 205.6]) IN.add(at3(new THREE.Mesh(new THREE.SphereGeometry(.06, 8, 6), BULB), V(x, 2.33, 1.0)));
}
const PRICETX = ctex(900, 1220, (c, w, h, k) => {
  c.fillStyle = '#1e2a24'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a8774a'; c.lineWidth = 34; c.strokeRect(17, 17, w - 34, h - 34);
  ctext(c, 'DAFTAR PAKET', w / 2, 105, FONT(600, 74), '#f4e6c0');
  c.strokeStyle = 'rgba(244,230,192,.5)'; c.lineWidth = 4; c.beginPath(); c.moveTo(70, 655); c.lineTo(w - 70, 655); c.stroke();
  if (k === 'hemat' || k === 'both') { ctext(c, 'PAKET HEMAT', w / 2, 215, FONT(600, 70), '#ffd45a');
    ['meja', 'wifi', 'kopi sachet'].forEach((s, i) => { ctext(c, '✓ ' + s, 170, 315 + i * 80, '600 58px Quicksand', '#f4f2ec', 'left'); }); ctext(c, 'Rp 99rb', w / 2, 590, FONT(600, 62), '#7ad87a'); }
  if (k === 'both') { ctext(c, 'PAKET SULTAN', w / 2, 745, FONT(600, 70), '#ff8ab0');
    ctext(c, '✓ parkir jet', w / 2 - 70, 855, '600 58px Quicksand', '#f4f2ec');
    c.save(); c.translate(w - 190, 860); c.scale(.6, .6); c.fillStyle = '#d9a33a'; c.beginPath(); c.roundRect(-70, -20, 140, 110, 14); c.fill(); c.strokeStyle = '#d9a33a'; c.lineWidth = 18; c.beginPath(); c.arc(0, -24, 46, Math.PI, 0); c.stroke(); c.fillStyle = '#1e2a24'; c.beginPath(); c.arc(0, 26, 14, 0, TAU); c.fill(); c.fillRect(-6, 26, 12, 34); c.restore();
    ctext(c, 'Rp 99jt', w / 2, 1060, FONT(600, 62), '#ff8ab0'); }
});
const PRICE = plane(1.7, 2.3, new THREE.MeshStandardMaterial({ map: PRICETX.tex, roughness: .9, emissiveMap: PRICETX.tex, emissive: '#ffffff', emissiveIntensity: .35 })); PRICE.position.set(198.4, 2.0, -5.98); IN.add(PRICE);
const NOTETX = ctex(500, 330, (c, w, h) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(120,160,220,.35)'; c.fillRect(0, 60 + i * 30, w, 2); }
  ctext(c, 'HARAP', w / 2, 120, FONT(600, 96), '#c41c24'); ctext(c, 'TENANG', w / 2, 230, FONT(600, 96), '#c41c24'); });
const NOTE = plane(.46, .3, new THREE.MeshBasicMaterial({ map: NOTETX.tex, color: '#d8d8d8' })); NOTE.position.set(204.6, 2.38, -5.92); NOTE.rotation.z = .06; IN.add(NOTE);
IN.add(merged([paint(new THREE.BoxGeometry(.22, .06, .004).rotateZ(.7).translate(204.4, 2.55, -5.91), '#c8b890'), paint(new THREE.BoxGeometry(.22, .06, .004).rotateZ(-.7).translate(204.8, 2.55, -5.91), '#c8b890'), paint(new THREE.BoxGeometry(.2, .06, .004).rotateZ(-.5).translate(204.4, 2.2, -5.91), '#c8b890')]));
const ALARM = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 8, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), GLOW('#ff2020', 1)); ALARM.position.set(204.6, 2.0, -5.95); IN.add(ALARM);
const ALARML = new THREE.PointLight('#ff2a2a', 0, 7, 2); ALARML.position.set(204.6, 2.0, -5.5); scene.add(ALARML);
const NEWSTX = ctex(1280, 720, (c, w, h) => {
  const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f08a4a'); gr.addColorStop(1, '#5a2a3a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1a1a2a'; for (let i = 0; i < 14; i++) { const x = i * 95 - 20, hh = 160 + 180 * hash(i, 3); c.fillRect(x, h - 150 - hh, 80, hh + 20); }
  c.fillStyle = '#2a2a38'; c.fillRect(560, 150, 120, 150); c.fillRect(530, 300, 180, 190); c.fillRect(470, 310, 60, 170); c.fillRect(710, 310, 60, 170); c.fillRect(550, 490, 60, 110); c.fillRect(630, 490, 60, 110);
  c.fillStyle = '#ff3a3a'; c.fillRect(580, 200, 80, 18);
  c.fillStyle = '#c41c24'; c.fillRect(0, h - 180, w, 70); ctext(c, 'LIVE', 220, h - 144, FONT(600, 44), '#ffffff');
  c.fillStyle = '#f4f4f0'; c.fillRect(0, h - 110, w, 110); ctext(c, 'ROBOT SERANG KOTA', w / 2, h - 52, FONT(600, 76), '#14161c'); });
const NEWS = plane(1.76, .99, new THREE.MeshBasicMaterial({ map: NEWSTX.tex, toneMapped: false })); NEWS.position.set(207.92, 2.05, -2.4); NEWS.rotation.y = -Math.PI / 2; IN.add(NEWS);
// villain's laptop (bigger screen, faces the villain at the desk's far side)
const LAPTX = ctex(900, 560, (c, w, h, k) => { c.fillStyle = '#0e1418'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d2a22'; c.fillRect(0, 0, w, 60); ctext(c, 'MARKAS_JAHAT.exe', 30, 32, '600 32px Quicksand', '#7ad87a', 'left');
  ctext(c, 'Mengirim serangan…', w / 2, 210, FONT(600, 64), '#e8f0e8');
  c.fillStyle = '#2a3a30'; c.fillRect(110, 290, w - 220, 60); c.fillStyle = '#ff5a3a'; c.fillRect(110, 290, (w - 220) * .03, 60); ctext(c, '3%', w / 2, 410, FONT(600, 70), '#ff8a6a');
  c.save(); c.translate(w - 80, 30); c.fillStyle = k === 'w0' ? '#ff4a4a' : '#e8f0e8'; c.beginPath(); c.arc(0, 18, 7, 0, TAU); c.fill(); c.strokeStyle = 'rgba(232,240,232,.25)'; c.lineWidth = 6;
  for (const r of [20, 32]) { c.beginPath(); c.arc(0, 18, r, -2.4, -.75); c.stroke(); } c.restore(); });
const VLAP = new THREE.Group(); VLAP.position.set(204.8, .775, 1.25); IN.add(VLAP);
addTo(VLAP, [rbox(.46, .016, .32, 0, .008, 0, '#5a6068', .3), paint(new THREE.BoxGeometry(.46, .3, .012).translate(0, .15, 0).rotateX(-.22).translate(0, .015, -.16), '#4a5058')], VC);
const VSCR = plane(.42, .261, new THREE.MeshBasicMaterial({ map: LAPTX.tex, toneMapped: false })); VSCR.position.set(0, .015 + .15 * Math.cos(.22), -.16 + .15 * Math.sin(.22) + .008); VSCR.rotation.x = -.22; VLAP.add(VSCR);

// —— the meeting room (x 225): seminar in front of the dead strategy table ——
{
  const P_ = [box(10, .04, 10, 225, -.02, -1, '#5a6a80'), box(10, 3.6, .2, 225, 1.8, -5.1, '#e6e1d6'), box(.2, 3.6, 10, 220, 1.8, -1, '#ddd6c8'), box(.2, 3.6, 10, 230, 1.8, -1, '#ddd6c8'), box(10.4, .2, 10.4, 225, 3.65, -1, '#d4cdc0'), box(10, .12, .04, 225, .06, -4.99, '#4a4e56')];
  for (let i = 0; i < 6; i++) P_.push(box(10, .03, .03, 225, .005, -5 + i * 1.6, '#6a7a90'));
  // the old strategy table: round, a dead holo emitter ring in the middle, now holding seminar merch
  P_.push(cyl(1.15, 1.15, .08, 221.9, .76, -3.2, '#2a2d34', 32), tor(1.12, .03, 221.9, .8, -3.2, '#d9a33a', Math.PI / 2, 40), cyl(.35, .45, .72, 221.9, .36, -3.2, '#1d1f24', 16),
    cyl(.3, .3, .03, 221.9, .815, -3.2, '#3a4a5a', 24), tor(.3, .02, 221.9, .83, -3.2, '#5a7a9a', Math.PI / 2, 24));
  for (let i = 0; i < 5; i++) P_.push(rbox(.24, .32, .02, 221.3 + i * .08, .98, -2.6 - i * .05, ['#d9a33a', '#c41c24', '#f4f2ec'][i % 3], .1).rotateX(-.2));
  P_.push(rbox(.6, 1.8, .06, 228.6, .9, -4.6, '#c41c24', .05), box(.04, 1.9, .3, 228.6, .95, -4.4, '#1d1f24'));   // roll-up banner
  // podium + projector screen frame
  P_.push(rbox(.6, 1.05, .45, 223.4, .52, -3.9, '#2a2d34', .05), rbox(.66, .05, .5, 223.4, 1.06, -3.9, '#d9a33a', .2), box(3.0, .08, .08, 225.4, 2.85, -4.98, '#1d1f24'), box(3.0, .08, .08, 225.4, .99, -4.98, '#1d1f24'));
  // two rows of folding chairs
  for (const z of [-1.9, -.6]) for (const x of [224.4, 225.4, 226.4]) { P_.push(rbox(.44, .05, .42, x, .46, z, '#c41c24', .2), box(.44, .4, .04, x, .72, z + .21, '#c41c24'));
    for (const [dx, dz] of [[.19, .18], [-.19, .18], [.19, -.18], [-.19, -.18]]) P_.push(cyl(.012, .012, .46, x + dx, .23, z + dz, '#8a8f98', 5)); }
  P_.push(...plant(229.2, 0, -4.4, 1.2, '#2a2d34', 11));
  IN.add(merged(P_));
}
const SLIDETX = ctex(1280, 720, (c, w, h, k) => {
  if (k === 'kaya') { const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2a1a4a'); gr.addColorStop(1, '#7a2a5a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) { c.save(); c.translate(80 + hash(i, 2) * (w - 160), 80 + hash(i, 3) * (h - 160)); c.rotate(hash(i, 4)); c.fillStyle = 'rgba(122,216,122,.35)'; c.fillRect(-60, -30, 120, 60); c.restore(); }
    ctext(c, 'CARA CEPAT', w / 2, 270, FONT(600, 150), '#ffe08a'); ctext(c, 'KAYA', w / 2, 450, FONT(600, 190), '#ffffff'); ctext(c, 'tanpa kerja (katanya)', w / 2, 610, '600 44px Quicksand', 'rgba(255,255,255,.7)');
  } else { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#2a1a4a'; c.fillRect(0, 0, w, 120); ctext(c, 'SEMINAR', w / 2, 62, FONT(600, 64), '#ffe08a');
    ctext(c, 'Sukses Bersama', w / 2, 330, FONT(600, 110), '#2a1a4a'); ctext(c, 'sesi 1 dari 9', w / 2, 470, '600 50px Quicksand', '#7a7a8a'); }
});
const SLIDE = plane(2.9, 1.63, new THREE.MeshBasicMaterial({ map: SLIDETX.tex, toneMapped: false })); SLIDE.position.set(225.4, 1.92, -4.97); IN.add(SLIDE);

// —— lockers (x 240): the old weapon racks, now bag lockers; the pantry door held by a hammer ——
{
  const P_ = [...wood(9, 8, 241, -.02, -.5, 24), box(9, 3.6, .2, 241, 1.8, -4.1, '#e6e1d6'), box(9.4, .2, 8.4, 241, 3.65, -.5, '#d4cdc0'), box(9, .12, .04, 241, .06, -3.99, '#4a4e56')];
  for (let i = 0; i < 7; i++) { const x = 237.6 + i * .58;
    if (i === 4) { P_.push(box(.56, 2.0, .03, x, 1.0, -3.96, '#26505f'), box(.03, 2.0, .5, x - .265, 1.0, -3.72, '#3d7d99'), box(.03, 2.0, .5, x + .265, 1.0, -3.72, '#3d7d99'), box(.56, .03, .5, x, 1.985, -3.72, '#3d7d99'), box(.56, .03, .5, x, .015, -3.72, '#3d7d99')); continue; }
    P_.push(rbox(.56, 2.0, .5, x, 1.0, -3.72, '#3d7d99', .03), box(.5, .02, .02, x, 1.96, -3.46, '#c41c24'), rbox(.03, .14, .02, x + .2, 1.05, -3.46, '#c8ccd4', .3), box(.3, .015, .01, x, 1.75, -3.465, '#1d1f24'), box(.3, .015, .01, x, 1.7, -3.465, '#1d1f24'));
    P_.push(box(.16, .1, .006, x, 1.55, -3.465, '#f4f2ec'), rbox(.05, .06, .025, x + .2, .9, -3.45, '#d9a33a', .2), tor(.016, .004, x + .2, .94, -3.45, '#c8ccd4', 0, 8)); }
  // an open locker: weapon-rack clips inside now hold a tote bag and a backpack
  P_.push(rbox(.5, .03, .4, 239.92, 1.5, -3.75, '#2a2d34', .2), box(.03, 2.0, .5, 239.66, 1.0, -3.2, '#3d7d99'), rbox(.05, .07, .03, 239.64, 1.05, -2.98, '#d9a33a', .2));
  for (let i = 0; i < 3; i++) P_.push(box(.36, .04, .04, 239.92, .9 + i * .3, -3.9, '#d9a33a'));
  P_.push(rbox(.3, .36, .14, 239.92, 1.15, -3.7, '#d9b28a', .3), tube([V(239.82, 1.33, -3.7), V(239.92, 1.48, -3.7), V(240.02, 1.33, -3.7)], .008, '#b08a60', 10, 4), rbox(.3, .42, .2, 239.92, .55, -3.68, '#2a5a8a', .4), rbox(.2, .14, .05, 239.92, .48, -3.56, '#1d3a5a', .3));
  // bags hanging off a few closed handles + an umbrella leaning
  P_.push(rbox(.28, .34, .12, 238.4, .8, -3.38, '#b05a4a', .3), tube([V(238.32, .97, -3.38), V(238.38, 1.08, -3.42), V(238.46, .97, -3.38)], .007, '#8a3a2a', 8, 4), rbox(.26, .4, .16, 241.6, .75, -3.37, '#5a7a3a', .4),
    cyl(.012, .012, .9, 242.3, .46, -3.4, '#1d1f24', 5).rotateZ(.12), paint(new THREE.ConeGeometry(.07, .5, 8).translate(242.36, .55, -3.4), '#2a4a8a'));
  // pantry door frame on the right
  P_.push(box(.06, 2.15, .14, 243.72, 1.07, -4.0, '#e8e4dc'), box(.06, 2.15, .14, 244.68, 1.07, -4.0, '#e8e4dc'), box(1.02, .08, .14, 244.2, 2.15, -4.0, '#e8e4dc'), box(.9, 2.1, .02, 244.2, 1.05, -4.25, '#c8c0b0'));
  IN.add(merged(P_));
}
const PDOOR = new THREE.Group(); PDOOR.position.set(243.76, 0, -3.98); PDOOR.rotation.y = -1.1; IN.add(PDOOR);
addTo(PDOOR, [rbox(.9, 2.08, .045, .45, 1.04, 0, '#f2eee6', .1), box(.7, .5, .01, .45, 1.55, .025, '#e8e4dc'), box(.7, .8, .01, .45, .6, .025, '#e8e4dc'), cyl(.02, .02, .14, .82, 1.0, .05, '#c8ccd4', 6).rotateX(0), box(.12, .03, .03, .8, 1.0, .07, '#c8ccd4')], VC);

// —— the command room door (x 260) and the arisan inside ——
const DSIGNTX = ctex(900, 160, (c, w, h) => { c.fillStyle = '#1d1f24'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9a33a'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); ctext(c, 'RUANG KOMANDO', w / 2, h / 2 + 6, FONT(600, 84), '#e8f0ff'); });
const DNOTETX = ctex(460, 330, (c, w, h) => { c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a5a8a'; c.lineWidth = 6; c.strokeRect(10, 10, w - 20, h - 20);
  ctext(c, 'SEDANG', w / 2, 82, FONT(600, 78), '#c41c24'); ctext(c, 'DIPAKAI', w / 2, 170, FONT(600, 78), '#c41c24'); ctext(c, '14.00–17.00', w / 2, 262, FONT(600, 60), '#1d2330'); });
{
  const P_ = [box(12, .04, 12, 260, -.02, -3, '#8a8478'), box(12, .2, 12.4, 260, 3.65, -3, '#d4cdc0')];
  for (let i = 0; i < 8; i++) P_.push(box(12, .02, .02, 260, .005, 2 - i * 1.4, '#6a645a'));
  // corridor wall with a framed glass section and the double door
  P_.push(box(3.6, 3.6, .2, 255.8, 1.8, -3.1, '#e6e1d6'), box(3.6, 3.6, .2, 264.2, 1.8, -3.1, '#e6e1d6'), box(2.4, .9, .2, 260, 3.15, -3.1, '#e6e1d6'), box(12, .12, .04, 260, .06, -2.99, '#4a4e56'));
  for (const x of [258.82, 260, 261.18]) P_.push(box(.08, 2.7, .12, x, 1.35, -3.06, '#2a2d34'));
  P_.push(box(2.44, .08, .12, 260, 2.7, -3.06, '#2a2d34'), box(2.44, .06, .12, 260, .03, -3.06, '#2a2d34'), box(.04, .5, .06, 259.85, 1.1, -2.98, '#c8ccd4'), box(.04, .5, .06, 260.15, 1.1, -2.98, '#c8ccd4'));
  // inside: dead tactical screens, a round table with batik cloth and snacks
  P_.push(box(12, 3.6, .2, 260, 1.8, -8.6, '#d8d0c2'), box(4.6, 1.9, .08, 260, 1.9, -8.45, '#111418'), box(1.5, 1.0, .08, 257.0, 2.1, -8.45, '#111418'), box(1.5, 1.0, .08, 263.0, 2.1, -8.45, '#111418'));
  const cloth = drapedCloth(.95, .74, 22, '#8a4a2a').map(gg => gg.translate(260, 0, -5.6)); P_.push(...cloth);
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10; P_.push(cyl(.025, .03, .2, 260 + Math.sin(a) * .97, .55, -5.6 + Math.cos(a) * .97, '#e8c870', 6)); }   // batik dots on the skirt
  for (const [x, z] of [[259.7, -5.4], [260.35, -5.75], [259.95, -5.95]]) { P_.push(cyl(.14, .12, .02, x, .77, z, '#f4f2ec', 16)); for (let j = 0; j < 4; j++) P_.push(rbox(.06, .04, .06, x - .05 + (j % 2) * .08, .8, z - .03 + Math.floor(j / 2) * .07, ['#7ad87a', '#d9a33a', '#c8506a', '#f4e6c0'][j], .3)); }
  P_.push(...mug(260.6, .76, -5.3, '#f4f2ec'), ...mug(259.4, .76, -5.85, '#c41c24'), ...bottle(260.2, .76, -5.2, '#d8f0e0', '#2a8a4a'));
  for (const a of [Math.PI - .5, Math.PI + .5, Math.PI + 1.55, Math.PI - 1.55]) P_.push(...officeChair('#3a2a4a').map(gg => gg.clone().rotateY(a + Math.PI).translate(260 + Math.sin(a) * 1.25, 0, -5.6 + Math.cos(a) * 1.25)));
  IN.add(merged(P_));
  for (const x of [259.4, 260.6]) IN.add(at3(new THREE.Mesh(new THREE.BoxGeometry(1.14, 2.62, .02), GLASS), V(x, 1.36, -3.06)));
}
const DSIGN = plane(1.8, .32, new THREE.MeshBasicMaterial({ map: DSIGNTX.tex, color: '#e8e8e8' })); DSIGN.position.set(260, 2.95, -2.99); IN.add(DSIGN);
const DNOTE = plane(.42, .3, new THREE.MeshBasicMaterial({ map: DNOTETX.tex, color: '#dcdcdc' })); DNOTE.position.set(259.55, 1.55, -2.99); DNOTE.rotation.z = -.04; IN.add(DNOTE);

// —— the hangar (x 280): the jet bay behind a locked gate, an upgrade kiosk ——
const UPGTX = ctex(800, 1000, (c, w, h, k) => { c.fillStyle = '#0c1220'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff8ab0'; c.fillRect(0, 0, w, 110); ctext(c, 'GERBANG HANGAR', w / 2, 58, FONT(600, 58), '#1a0e18');
  ctext(c, 'Khusus', w / 2, 230, '600 56px Quicksand', '#c8d8f0'); ctext(c, 'PAKET SULTAN', w / 2, 320, FONT(600, 80), '#ffd45a');
  ctext(c, 'Naik paket?', w / 2, 470, '600 60px Quicksand', '#ffffff');
  const on = k !== 'ask'; c.fillStyle = on ? '#2a8a4a' : '#3ad87a'; c.beginPath(); c.roundRect(w / 2 - 190, 540, 380, 130, 30); c.fill(); ctext(c, on ? '✓ BISA' : 'BISA', w / 2, 608, FONT(600, 70), '#ffffff');
  if (k === 'load') { c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 18; c.beginPath(); c.arc(w / 2, 820, 70, 0, TAU); c.stroke(); } });
const HANGLAMP = [];
{
  const P_ = [box(14, .04, 14, 280, -.02, -3, '#5a5e66'), box(14, .2, 14.4, 280, 6.1, -3, '#1d1f24')];
  for (const x of [276.5, 283.5]) P_.push(box(.12, .01, 12, x, .005, -3, '#e8b423'));
  for (let i = 0; i < 10; i++) P_.push(box(.6, .012, .12, 280 + (i % 2 ? .4 : -.4), .006, 2.5 - i * 1.2, '#e8b423'));
  // the gate: segmented steel door with hazard stripes
  for (let i = 0; i < 8; i++) P_.push(box(10, .66, .2, 280, .35 + i * .7, -9.0, i % 2 ? '#5a6068' : '#6a7078'), box(10, .05, .22, 280, .02 + i * .7, -9.0, '#3a3e46'));
  for (let i = 0; i < 14; i++) P_.push(paint(new THREE.BoxGeometry(.35, .5, .22).translate(0, .25, 0).rotateZ(.6).translate(275.4 + i * .7, .05, -8.88), i % 2 ? '#1d1f24' : '#e8b423'));
  P_.push(box(1.0, 6, 1.0, 274.5, 3, -9.0, '#3a3e46'), box(1.0, 6, 1.0, 285.5, 3, -9.0, '#3a3e46'), box(12, .8, 1.0, 280, 5.8, -9.0, '#2a2d34'));
  P_.push(box(.2, 6, 14, 273, 3, -3, '#4a4e56'), box(.2, 6, 14, 287, 3, -3, '#4a4e56'));
  for (let i = 0; i < 5; i++) P_.push(box(13.6, .3, .3, 280, 5.6, 1.5 - i * 2.2, '#2a2d34'));
  // the kiosk with a big screen, on a stand
  P_.push(rbox(.9, 1.2, .12, 282.2, 1.85, -5.0, '#1d1f24', .1), box(.12, 1.25, .12, 282.2, .62, -5.0, '#3a3e46'), box(.6, .05, .4, 282.2, .02, -5.0, '#2a2d34'), box(.2, .1, .02, 282.2, 1.2, -4.93, '#3a3e46'));
  // a covered jet nose behind the gate's window strip + crates
  P_.push(...crate(277.0, .35, -7.6, .7, .7, .7, '#8a6a40'), ...crate(277.0, 1.05, -7.6, .6, .7, .6, '#9a7a48'), ...crate(284.0, .35, -7.2, .8, .7, .8, '#8a6a40'));
  IN.add(merged(P_));
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, .06, .25), GLOW('#dfe8ff', 2.2)); m.position.set(280, 5.42, 1.5 - i * 2.2); IN.add(m); HANGLAMP.push(m); }
  for (const x of [275.2, 284.8]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 6), GLOW('#ff3a2a', 3)); m.position.set(x, 4.8, -8.4); IN.add(m); HANGLAMP.push(m); }
}
const UPG = plane(.8, 1.0, new THREE.MeshBasicMaterial({ map: UPGTX.tex, toneMapped: false })); UPG.position.set(282.2, 1.86, -4.935); IN.add(UPG);
const SPIN = new THREE.Mesh(new THREE.RingGeometry(.052, .068, 24, 1, 0, 2.2), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); SPIN.position.set(282.2, 1.512, -4.93); IN.add(SPIN);


// —————————————————— set dressing: windows, framed art, notice board, plants (no readable text) ——————————————————
const WINTX2 = ctex(1200, 800, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a4a7a'); gr.addColorStop(.55, '#e8906a'); gr.addColorStop(1, '#f4c08a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { const x = i * 80 - 10 + 20 * hash(i, 7), bw = 60 + 40 * hash(i, 8), bh = 220 + 380 * hash(i, 9); c.fillStyle = i % 3 ? '#2a2a44' : '#3a3450'; c.fillRect(x, h - bh, bw, bh);
    c.fillStyle = 'rgba(255,214,150,.85)'; for (let yy = h - bh + 20; yy < h - 20; yy += 34) for (let xx = x + 10; xx < x + bw - 14; xx += 22) if (hash(xx * 3 + yy, i) > .45) c.fillRect(xx, yy, 10, 16); } });
const ARTTX = [0, 1, 2, 3].map(k => ctex(400, 520, (c, w, h) => { const pal = [['#f4e6c8', '#e8906a', '#3d7d99', '#2a2d34'], ['#e8eef4', '#d9a33a', '#c8506a', '#1d2330'], ['#f2ece0', '#7ad8a0', '#3a6a8a', '#e8b423'], ['#2a2d3a', '#ff8ab0', '#ffd45a', '#7ac8ff']][k];
  c.fillStyle = pal[0]; c.fillRect(0, 0, w, h);
  if (k === 0) { c.fillStyle = pal[1]; c.beginPath(); c.arc(w * .55, h * .38, 120, 0, TAU); c.fill(); c.fillStyle = pal[2]; c.fillRect(0, h * .62, w, h * .38); c.fillStyle = pal[3]; c.fillRect(w * .2, h * .52, w * .08, h * .3); }
  if (k === 1) { for (let i = 0; i < 5; i++) { c.fillStyle = pal[1 + i % 3]; c.fillRect(40 + i * 64, 80 + i * 40, 50, h - 160 - i * 40); } }
  if (k === 2) { c.fillStyle = pal[2]; c.beginPath(); c.moveTo(0, h); c.lineTo(w * .4, h * .35); c.lineTo(w * .7, h * .7); c.lineTo(w, h * .45); c.lineTo(w, h); c.fill(); c.fillStyle = pal[3]; c.beginPath(); c.arc(w * .75, h * .2, 50, 0, TAU); c.fill(); c.fillStyle = pal[1]; c.fillRect(0, h * .85, w, h * .15); }
  if (k === 3) { for (let i = 0; i < 6; i++) { c.strokeStyle = pal[1 + i % 3]; c.lineWidth = 18; c.beginPath(); c.arc(w / 2, h / 2, 40 + i * 30, i, i + 3.6); c.stroke(); } } }));
const BOARDTX = ctex(600, 400, (c, w, h) => { c.fillStyle = '#b8895a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(80,50,20,.15)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 3, 3); }
  for (let i = 0; i < 9; i++) { const x = 40 + (i % 4) * 140 + 20 * hash(i, 3), y = 40 + Math.floor(i / 4) * 120 + 20 * hash(i, 4); c.save(); c.translate(x + 50, y + 45); c.rotate((hash(i, 5) - .5) * .3);
    c.fillStyle = ['#fffbe8', '#ffe08a', '#bfe8ff', '#ffc8d8'][i % 4]; c.fillRect(-50, -45, 100, 90); c.fillStyle = 'rgba(40,40,60,.35)'; for (let l = 0; l < 4; l++) c.fillRect(-38, -25 + l * 16, 60 + 16 * hash(i, l), 5);
    c.fillStyle = '#c41c24'; c.beginPath(); c.arc(0, -38, 6, 0, TAU); c.fill(); c.restore(); } });
const CLOCKTX = ctex(256, 256, (c, w, h) => { c.fillStyle = '#fbfaf6'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill(); c.fillStyle = '#1d2330'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.save(); c.translate(128 + Math.sin(a) * 104, 128 - Math.cos(a) * 104); c.rotate(a); c.fillRect(-4, -12, 8, i % 3 ? 16 : 26); c.restore(); }
  c.strokeStyle = '#1d2330'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + 50, 128 - 30); c.stroke(); c.lineWidth = 6; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 - 20, 128 - 80); c.stroke(); });
const framed = (tx, w, h, x, y, z, ry = 0, frame = '#2a2d34') => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  g.add(merged([rbox(w + .08, h + .08, .04, 0, 0, -.02, frame, .1)])); const m = plane(w, h, new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .8 })); m.position.z = .002; g.add(m); IN.add(g); return g; };
{ // lobby: a big window wall on the left of the back wall (city at dusk), art above the coffee corner, more plants and a shelf
  const win = plane(3.2, 2.3, new THREE.MeshBasicMaterial({ map: WINTX2.tex, toneMapped: false, color: new THREE.Color('#ffffff').multiplyScalar(.95) })); win.position.set(194.9, 1.85, -5.98); IN.add(win);
  const P_ = [box(3.4, .1, .12, 194.9, .66, -5.95, '#2a2d34'), box(3.4, .1, .12, 194.9, 3.04, -5.95, '#2a2d34')];
  for (const x of [193.25, 194.35, 195.45, 196.55]) P_.push(box(.08, 2.4, .12, x, 1.85, -5.95, '#2a2d34'));
  P_.push(box(1.6, .04, .28, 202.0, 2.05, -5.86, '#a8774a'), box(1.6, .04, .28, 202.0, 2.55, -5.86, '#a8774a'));
  for (let i = 0; i < 7; i++) P_.push(rbox(.06, .2 + .06 * hash(i, 2), .16, 201.4 + i * .1, 2.17 + .03 * hash(i, 2), -5.86, ['#c41c24', '#3d7d99', '#d9a33a', '#2a2d34', '#e8e4dc'][i % 5], .1));
  P_.push(...plant(201.5, 2.57, -5.86, .35, '#e6e0d0', 21), ...plant(202.6, 2.57, -5.86, .3, '#c8a070', 22), ...mug(202.2, 2.07, -5.86, '#f4f2ec'));
  P_.push(beanBag(206.95, -.85, '#c8506a'), ...plant(196.8, 0, -5.4, 1.0, '#c8a070', 23), ...plant(199.9, 0, -5.5, .8, '#e6e0d0', 24));
  IN.add(merged(P_));
  framed(ARTTX[0], .7, .9, 206.2, 1.6, -5.96);
  framed(ARTTX[3], .9, 1.2, 208.0, 1.8, 2.0, -Math.PI / 2, '#d9a33a');
}
{ // meeting room: wall clock, two framed prints, a whiteboard on the left wall, a plant
  const ck = plane(.42, .42, new THREE.MeshBasicMaterial({ map: CLOCKTX.tex, color: '#e8e8e8' })); ck.position.set(222.2, 2.75, -4.98); IN.add(ck);
  IN.add(merged([cyl(.23, .23, .03, 222.2, 2.75, -5.0, '#2a2d34', 24).rotateX(0)]));
  framed(ARTTX[1], .7, .9, 227.8, 1.9, -4.98); framed(ARTTX[2], .8, 1.04, 220.12, 1.8, -3.2, Math.PI / 2);
  IN.add(merged([rbox(.04, 1.0, 1.7, 220.15, 1.5, -1.0, '#f4f4f0', .05), box(.06, .04, 1.7, 220.18, .98, -1.0, '#8a8f98'), ...plant(220.7, 0, -4.4, 1.3, '#e6e0d0', 25)]));
}
{ // locker hall: notice board, fire extinguisher, a bench, a ceiling light strip
  const nb = plane(1.2, .8, new THREE.MeshStandardMaterial({ map: BOARDTX.tex, roughness: .9 })); nb.position.set(242.75, 1.55, -3.98); IN.add(nb);
  const P_ = [rbox(1.28, .88, .03, 242.75, 1.55, -3.995, '#6a4a2a', .1)];
  P_.push(cyl(.08, .08, .5, 236.85, .3, -3.85, '#c41c24', 12), cyl(.03, .03, .08, 236.85, .59, -3.85, '#2a2d34', 8), tube([V(236.85, .6, -3.85), V(236.95, .62, -3.75), V(236.93, .4, -3.72)], .012, '#1d1f24', 8, 4), box(.3, .3, .02, 236.85, 1.5, -3.99, '#c41c24'));
  P_.push(rbox(2.0, .06, .4, 239.6, .45, -2.6, '#a8774a', .1), box(.06, .42, .36, 238.7, .22, -2.6, '#2a2d34'), box(.06, .42, .36, 240.5, .22, -2.6, '#2a2d34'), rbox(.3, .26, .14, 240.1, .61, -2.6, '#7a5aa8', .3));
  P_.push(...plant(245.4, 0, -3.6, 1.1, '#e6e0d0', 26));
  IN.add(merged(P_));
  const strip = new THREE.Mesh(new THREE.BoxGeometry(6, .04, .2), GLOW('#fff4e0', 1.6)); strip.position.set(240.5, 3.52, -2.5); IN.add(strip);
}
{ // command corridor: plants by the door, framed prints, a bench
  const P_ = [...plant(257.6, 0, -2.7, 1.3, '#e6e0d0', 27), ...plant(262.4, 0, -2.7, 1.2, '#c8a070', 28), rbox(1.4, .06, .4, 255.8, .45, -2.75, '#a8774a', .1), box(.06, .42, .36, 255.2, .22, -2.75, '#2a2d34'), box(.06, .42, .36, 256.4, .22, -2.75, '#2a2d34')];
  IN.add(merged(P_));
  framed(ARTTX[2], .7, .9, 256.3, 1.8, -2.99); framed(ARTTX[0], .7, .9, 263.6, 1.8, -2.99);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(5, .04, .2), GLOW('#fff4e0', 1.6)); strip.position.set(260, 3.52, -1.5); IN.add(strip);
}

const SET_OF = { land: 'sky', tower: 'sky', loop: 'sky' };
for (const s of SHOTS) if (!SET_OF[s.id]) SET_OF[s.id] = 'in';

// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//          zenith     horizon    hemi sky   hemi gnd   hemiI keyCol     keyI  key dir         rimCol     rimI
const LIT = {
  dusk: ['#1c2a4a', '#e8906a', '#c8d4f0', '#4a3a34', .8, '#ffd2a8', 2.4, [-.8, .7, .9], '#ff8a4a', 1.6],
  cafe: ['#1a1410', '#2a2018', '#ffe6c8', '#6a5040', 1.7, '#ffd9a8', 2.2, [.4, 1, .7], '#7ac8ff', .55],
  meet: ['#10141c', '#1a2030', '#d8e4ff', '#50545c', 1.4, '#fff0dc', 1.9, [-.3, 1, .9], '#ffb070', .6],
  hall: ['#141a22', '#202a36', '#e8f0ff', '#5a5e66', 1.6, '#fff4e6', 2.1, [.3, 1, .8], '#ffb070', .5],
  hangar: ['#06080c', '#0c1018', '#8aa0c8', '#2a2c32', 1.2, '#c8d8ff', 2.0, [.3, 1, .5], '#ff6a3a', 1.3],
};
const LIT_OF = { land: 'dusk', tower: 'dusk', loop: 'dusk', lobby: 'cafe', board: 'cafe', alarm: 'cafe', tv: 'cafe', villain: 'cafe', laptop: 'cafe', meet: 'meet', locker: 'hall', hammer: 'hall', door: 'hall', hangar: 'hangar' };

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
// the hook path, in hook time: −6.3 (loop start) … 0 … 3.6 (cut). The armour floats down onto the pad, lands at T.land,
// walks into the turnstile at T.bonk.
const armZ = ht => ht < T.land + .12 ? LAND_Z0 : lerp(LAND_Z0, GATE_Z + .45, seg(ht, T.land + .12, T.bonk));
const armY = ht => ht < T.land ? 3.2 * (1 - Math.exp(-(T.land - ht) * .45)) : 0;
const landCam = ht => { const k = clamp((ht + 6.3) / 9.9, 0, 1); look(V(lerp(3.4, 2.3, k), lerp(2.6, 1.55, k), lerp(4.6, 2.2, k)), V(0, armY(ht) + 1.15, armZ(ht) - .3), 46, .1); };
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u);
  switch (id) {
    case 'land': case 'loop': landCam(hookTime(t)); break;
    case 'tower': look(V(lerp(-1, 1.5, e), lerp(-5, -8, e), lerp(40, 50, e)), V(0, lerp(-5.0, -5.6, e), 7), 50, .03); break;
    case 'lobby': look(V(lerp(199.6, 199.3, e), 1.5, lerp(1.6, .9, e)), V(198.4, 1.45, -5.9), 50, .12); break;
    case 'board': look(V(lerp(198.7, 198.5, e), 1.75, lerp(-1.4, -1.8, e)), V(198.4, 1.85, -5.98), 44, .08); break;
    case 'meet': look(V(lerp(225.0, 224.85, e), 1.75, lerp(2.9, 2.5, e)), V(224.8, 1.55, -4.6), 52, .12); break;
    case 'locker': look(V(lerp(239.0, 239.5, e), 1.45, lerp(.6, .3, e)), V(239.9, 1.15, -3.7), 48, .1); break;
    case 'hammer': { const d = eio(seg(t, sh.t0 + .2, sh.t0 + 1.6)); look(V(lerp(244.6, 244.5, d), lerp(1.45, .5, d), lerp(-1.4, -2.15, d)), V(244.1, lerp(1.1, .1, d), lerp(-3.6, -3.1, d)), 46, .2); break; }
    case 'alarm': look(V(lerp(204.2, 204.4, e), lerp(1.95, 2.05, e), lerp(-4.2, -4.6, e)), V(204.6, 2.2, -5.95), 44, .12); break;
    case 'tv': look(V(lerp(204.9, 205.1, e), 1.4, lerp(1.3, 1.05, e)), V(207.2, 1.35, -1.6), 50, .12); break;
    case 'door': { const p = eio(seg(t, T.peek - .8, T.peek + .2)); look(V(lerp(261.6, 260.3, p), lerp(1.55, 1.45, p), lerp(1.9, -2.2, p)), V(lerp(260, 260, p), lerp(1.75, 1.05, p), lerp(-3, -5.6, p)), 48, .1); break; }
    case 'hangar': if (t < T.proses) look(V(lerp(279.2, 279.4, e), 1.35, lerp(.9, .5, e)), V(281.4, 1.55, -5.0), 48, .12); else { const q = seg(t, T.proses, sh.t1); look(V(lerp(280.75, 280.65, q), lerp(1.15, 1.2, q), lerp(-4.3, -4.0, q)), V(280.2, .95, -2.5), 42, .1); } break; case '_': ; break;
    case 'villain': look(V(lerp(204.3, 204.35, e), 1.35, lerp(-1.1, -.85, e)), V(204.35, 1.2, 1.8), 50, .12); break;
    case 'laptop': { const p = eio(seg(t, T.wifi - .6, T.wifi + .4)); look(V(lerp(205.5, 205.4, p), lerp(1.55, 1.45, p), lerp(2.35, 2.15, p)), V(204.82, lerp(.99, .97, p), 1.12), 44, .2); break; }
    default: look(V(0, 1.5, 3), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
const holdAt = (obj, P, side, off = V(), rot = null) => { obj.visible = true; P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; obj.position.copy(A.el.localToWorld(V(0, -.3, 0).add(off))); const q = new THREE.Quaternion(); A.el.getWorldQuaternion(q); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); };
function placeAll(t, sh) {
  for (const P of PEOPLE) P.g.visible = false;
  for (const k in SETS) SETS[k].visible = SET_OF[sh.id] === k;
  GELAS.visible = false; ALARML.intensity = 0; PHONES.visible = false;
  HAMMER.position.set(243.55, .07, -3.1); HAMMER.rotation.set(0, 0, Math.PI / 2); HAMMER.visible = SET_OF[sh.id] === 'in';
  const id = sh.id, u = seg(t, sh.t0, sh.t1);
  setArmorPower(1); setThrust(t, 0, 0); thrL.intensity = 0;
  PRICETX.set(t >= T.sultan ? 'both' : t >= T.hemat ? 'hemat' : 'none');
  SLIDETX.set(t >= T.slide ? 'kaya' : 'title');
  UPGTX.set(t >= T.bisa + .3 ? 'load' : t >= T.bisa ? 'bisa' : 'ask'); SPIN.visible = t >= T.bisa + .3 && id === 'hangar'; SPIN.rotation.z = -t * 6;
  LAPTX.set(id === 'laptop' && t > T.wifi && Math.sin((t - T.wifi) * 9) > 0 ? 'w0' : 'w1');
  // —— hook / loop: float down onto the pad, land, walk into the turnstile, bonk ——
  if (id === 'land' || id === 'loop') {
    const ht = hookTime(t), air = ht < T.land, fall = air ? Math.max(0, -ht + T.land) : 0;
    const y = armY(ht), sway = air ? .04 * Math.sin(ht * 2.1) : 0;
    const walk = seg(ht, T.land + .12, T.bonk), z = air ? LAND_Z0 : lerp(LAND_Z0, GATE_Z + .45, walk);
    const hit = ht >= T.bonk ? ht - T.bonk : -1, back = hit >= 0 ? .22 * eo(Math.min(1, hit / .25)) - .04 * Math.max(0, Math.min(1, (hit - .4) / .5)) : 0;
    const wob = hit >= 0 ? Math.exp(-hit * 4) * Math.sin(hit * 22) * .12 : 0;
    const squash = !air && ht < T.land + .2 ? .08 * Math.sin(Math.PI * (ht - T.land) / .2) : 0;
    pose(ARM, { pos: V(sway, y, z + back), head: Math.PI, drop: squash, lean: air ? .03 : wob * .6 - (hit >= 0 ? .08 : 0), roll: wob * .4,
      run: !air && walk > 0 && walk < 1 ? { ph: walkPh(ht, 0, 9), amp: .55 } : null,
      hands: air ? { L: { p: V(.45, 1.0, .08), pole: V(1, 0, -.3) }, R: { p: V(-.45, 1.0, .08), pole: V(-1, 0, -.3) } } : hit >= 0 ? { L: { p: V(.1, 1.72, .14), pole: V(1, -.2, 0) }, R: HT.hips.R } : null,
      look: { pitch: hit >= 0 ? -.05 + .2 * Math.exp(-hit * 3) : air ? .25 : .05 } });
    const fk = air ? .85 + .15 * Math.sin(ht * 31) : Math.exp(-(ht - T.land) * 8);
    setThrust(t, fk, fk * .6);
    const ok = false; GLAMP.forEach((m, i) => m.material.color.set(ok ? '#30ff60' : '#ff3030').multiplyScalar(i === 1 && hit >= 0 && Math.sin(hit * 20) > 0 ? 4 : 2.4));
    FLAPS.forEach((f, i) => { f.rotation.y = 0; });
  }
  if (id === 'tower') { pose(ARM, { pos: V(0, 0, GATE_Z + .7), head: Math.PI, hands: HT.hips }); }
  // —— lobby: coworkers at the hot desk; one lounging on a bean bag ——
  const deskCrew = (typing = true) => {
    sit(CW[0], V(201.2, 0, .12), 0, { look: { pitch: .25 }, hands: { L: { p: V(.12, 1.18, .42 + .01 * Math.sin(t * 19)), pole: V(1, -.3, -.4) }, R: { p: V(-.12, 1.18, .42 + .01 * Math.sin(t * 23 + 1)), pole: V(-1, -.3, -.4) } }, face: { half: true } });
    sit(CW[1], V(202.4, 0, .12), .1, { look: { pitch: .2, yaw: .1 * Math.sin(t * 2) }, face: { shut: true, smirk: .3 } }); PHONES.visible = true;
    sit(CW[2], V(202.6, 0, 1.88), Math.PI, { look: { pitch: .3 }, hands: HT.chin, face: { half: true } });
  };
  if (id === 'lobby' || id === 'board') {
    deskCrew();
    pose(S[6], { pos: V(197.6, -.1, -2.75), head: .3, drop: .58, lean: -.35, feet: { L: V(.14, .12, .62), R: V(-.12, .12, .58) }, hands: HT.lap, look: { pitch: -.1, yaw: -.4 }, face: { half: true } });
  }
  if (id === 'lobby') pose(ARM, { pos: V(199.75, 0, -1.7), head: Math.PI + .5 + .1 * Math.sin(t * .8), hands: HT.hips, look: { pitch: -.12, yaw: .25 * Math.sin(t * .6) } });
  if (id === 'locker') pose(S[3], { pos: V(240.3, 0, -2.85), head: Math.PI + .6, hands: { R: { p: V(-.05, 1.3 + .05 * Math.sin(t * 3), .5), pole: V(-1, -.3, 0) }, L: HT.hips.L }, look: { pitch: .05, yaw: -.35 }, face: { half: true, smirk: .3 } });
  if (id === 'tv') { deskCrew(); PHONES.visible = true;   // the one by the tv: headphones on, nodding to the music, back to the news
    pose(CW[1], { pos: V(206.9, -.1, -.85), head: -1.0, drop: .58, lean: -.35, feet: { L: V(.14, .12, .62), R: V(-.12, .12, .58) }, hands: HT.lap, look: { pitch: -.05 + .06 * Math.sin(t * 7.5), yaw: .1 }, face: { shut: true, smirk: .5 } }); }
  if (id === 'villain' || id === 'laptop') {
    sit(CW[0], V(201.2, 0, .12), 0, { look: { pitch: .25 }, face: { half: true } });
    const gl = ss(seg(t, T.glance, T.glance + .3)) * (1 - ss(seg(t, T.glance + 1.6, T.glance + 1.9)));
    const tap = t > 52.6 ? Math.max(0, Math.sin(t * 14)) * .03 : 0, slam = id === 'laptop' && t > T.wifi ? Math.exp(-(t - T.wifi) * 5) : 0;
    sit(DOOM, V(204.8, 0, 1.82), Math.PI, { hands: { L: { p: V(.15, 1.2 + tap + .2 * slam, .42), pole: V(1, -.3, -.4) }, R: { p: V(-.17, 1.2, .42), pole: V(-1, -.3, -.4) } }, look: { pitch: .25 - .1 * gl, yaw: .55 * gl } });
    sit(ARM, V(203.9, 0, 1.82), Math.PI, { hands: HT.lap, look: { pitch: .1 - .05 * gl, yaw: -.5 * gl } });
  }
  // —— meeting room: the seminar ——
  if (id === 'meet') {
    const pt = Math.sin(t * 2.3), arm = .5 + .5 * Math.sin(t * 1.7);
    pose(S[0], { pos: V(223.9, 0, -3.6), head: .45, hands: { L: { p: V(.45, 1.35 + .2 * arm, .35), pole: V(1, -.5, 0) }, R: { p: V(-.3, 1.55 + .1 * pt, .4), pole: V(-1, -.5, 0) } }, look: { yaw: .15 * pt, pitch: -.05 }, face: { open: talk(t, true), smirk: .4, brow: .3 } });
    [[S[3], 224.4, -1.9], [S[4], 225.4, -1.9], [CW[2], 226.4, -1.9], [S[5], 224.4, -.6], [STAFF, 225.4, -.6], [S[7], 226.4, -.6]].forEach(([P, x, z], i) =>
      sit(P, V(x, 0, z + .05), Math.PI, { hands: i === 1 ? HT.chin : HT.lap, look: { pitch: i === 4 ? .35 : -.05, yaw: .1 * Math.sin(i) }, face: i === 4 ? { shut: true } : { half: i % 2 === 0 } }));
  }
  // —— command door: the armour runs in, knocks; inside, the arisan ——
  if (id === 'door') {
    const run = seg(t, sh.t0, sh.t0 + .9), knock = t > 37.4 && t < 38.2 ? Math.max(0, Math.sin((t - 37.4) * 20)) * .06 : 0;
    pose(ARM, { pos: V(lerp(262.6, 260.7, eo(run)), 0, -2.35), head: Math.PI + lerp(-1.1, -.15, run), run: run < 1 ? { ph: walkPh(t, 0, 10), amp: .8 } : null,
      hands: run >= 1 ? { R: { p: V(-.12, 1.45, .45 + knock), pole: V(-1, -.4, 0) }, L: HT.hips.L } : null, look: { pitch: run >= 1 ? -.05 : .05 } });
    const shake = Math.sin(t * 22) * (t > T.peek - .4 ? 1 : .2);
    IBU.forEach((P, i) => { const a = [Math.PI - .5, Math.PI + .5, Math.PI + 1.55, Math.PI - 1.55][i], pos = V(260 + Math.sin(a) * 1.25, 0, -5.6 + Math.cos(a) * 1.25);
      sit(P, pos, a + Math.PI, { hands: i === 0 ? { R: { p: V(-.1, 1.5 + .04 * shake, .42), pole: V(-1, -.4, 0) }, L: { p: V(.06, 1.45, .4), pole: V(1, -.4, 0) } } : HT.table, look: { pitch: .1, yaw: i === 0 ? 0 : .3 * Math.sin(i) }, face: { open: talk(t, i !== 0 && t > T.peek, i), smirk: .3 } }); });
    holdAt(GELAS, IBU[0], 'R', V(0, .02, .06), [Math.PI, 0, 0]); GELAS.rotation.z += .25 * shake;
  }
  // —— hangar: crouched, thrusters building … the upgrade takes 3–5 working days ——
  if (id === 'hangar') {
    const ig = ss(seg(t, 41.4, T.hush - .1)), dead = t >= T.hush, die = dead ? 1 - eo(seg(t, T.hush, T.hush + .35)) : 1, k = ig * die;
    const shake = dead ? 0 : .006 * ig * Math.sin(t * 70);
    pose(ARM, { pos: V(280.2 + shake, 0, -2.2), head: Math.PI - .25, drop: .48, lean: .55,
      hands: { R: { p: V(-.3, .5, .5), pole: V(-1, 0, 0) }, L: { p: V(.42, 1.05, -.05), pole: V(1, 0, 0) } }, feet: { L: V(.16, .09, .4), R: V(-.14, .09, -.42) }, look: { pitch: -.45 } });
    setThrust(t, k, k); setArmorPower(dead ? .12 + .88 * die : 1);
    HANGLAMP.forEach((m, i) => { if (i >= 5) m.material.color.set('#ff3a2a').multiplyScalar(Math.sin(t * 6 + i) > 0 ? 3 : .4); });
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
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'land') {
    const a = ss(seg(t, .25, .5));
    hudBox(W / 2 - 300, 240, 600, 600, 'rgba(255,90,90,.85)', a * (t < T.bonk ? .6 : 1));
    tag(t, 'paket', 'PAKET: HEMAT', W / 2, 330, .3, sh.t1 + .15, { size: 44, color: '#ffe08a', plate: 'rgba(20,12,6,.72)', stagger: .015 });
    alertPlate(t, 'tolak', ['AKSES DITOLAK'], W / 2, 380, T.bonk + .05, sh.t1 + .15, { size: 60 });
  }
  if (id === 'tower') report3D('neon', 'KANTOR DISEWAKAN', NEON, 12, 2.57);
  if ((id === 'lobby' || id === 'board') && t >= T.hemat + .3) {
    const b = boxOf(PRICE, 1.7, 2.3); if (onScreen(b)) { const hh = (b[3] - b[1]) * .53;
      shown.hemat = { text: 'PAKET HEMAT: meja, wifi, kopi sachet', box: [b[0], b[1], b[2], b[1] + hh] };
      if (t >= T.sultan + .3) shown.sultan = { text: 'PAKET SULTAN: parkir jet', box: [b[0], b[1] + hh, b[2], b[3]] }; }
  }
  if (id === 'meet') { if (t >= T.slide + .2) report3D('kaya', 'CARA CEPAT KAYA', SLIDE, 2.9, 1.63); else report3D('seminar', 'SEMINAR Sukses Bersama', SLIDE, 2.9, 1.63); }
  if (id === 'hammer') report3D('tag', 'JANGAN DIPINDAH', HTAG, .16, .076);
  if (id === 'alarm') report3D('tenang', 'HARAP TENANG', NOTE, .46, .3);
  if (id === 'tv') report3D('news', 'LIVE: ROBOT SERANG KOTA', NEWS, 1.76, .99);
  if (id === 'door') { report3D('komando', 'RUANG KOMANDO', DSIGN, 1.8, .32); if (t < T.peek - .25) report3D('dipakai', 'SEDANG DIPAKAI', DNOTE, .42, .3); }
  if (id === 'hangar') {
    if (t < T.proses) report3D('upg', 'PAKET SULTAN: naik paket? BISA', UPG, .8, 1.0);
    amberPlate(t, 'proses', ['DIPROSES', '3–5 HARI KERJA'], W / 2, 300, T.proses, sh.t1 + .15, { size: 64, report: 'DIPROSES 3–5 HARI KERJA' });
  }
  if (id === 'laptop') report3D('lap', 'Mengirim serangan… 3%', VSCR, .42, .261);
  if (id === 'loop') {
    const fade = 1 - ss(seg(t, DUR - .45, DUR - .02));
    if (t >= T.ep4) {
      const p = Math.min(1, pop(t, T.ep4, .35)); g.save(); g.globalAlpha = fade; g.translate(W / 2, 360); g.scale(p, p);
      rr(-430, -150, 860, 300, 26, 'rgba(10,18,30,.88)'); g.strokeStyle = '#d9a33a'; g.lineWidth = 5; g.strokeRect(-418, -138, 836, 276);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 52px "Josefin Sans"'; g.fillStyle = '#d9a33a'; g.fillText('EP 4', 0, -82);
      g.font = '600 50px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.fillText('JET TEMPUR', 0, -6); g.fillText('DIJUAL ONLINE', 0, 60); g.restore();
      if (t - T.ep4 > .4 && fade > .99) shown.ep4 = { text: 'EP 4: JET TEMPUR DIJUAL ONLINE', box: [W / 2 - 430, 210, W / 2 + 430, 510] };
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
  const ht = hookTime(t);
  let shake = 0;
  if ((sh.id === 'land' || sh.id === 'loop') && ht > T.bonk) shake += .012 * Math.exp(-(ht - T.bonk) * 7);
  if ((sh.id === 'land' || sh.id === 'loop') && ht > T.land && ht < T.land + .4) shake += .006 * Math.exp(-(ht - T.land) * 9);
  if (sh.id === 'hangar' && t < T.hush) shake += .005 * ss(seg(t, 41.4, T.hush));
  if (sh.id === 'laptop' && t > T.wifi) shake += .006 * Math.exp(-(t - T.wifi) * 8);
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
  // the alarm: two red flashes, then off (taped)
  if (sh.id === 'alarm') { const on = t >= T.alarm && t < T.alarmOff && Math.sin((t - T.alarm) * TAU * 2.2) > 0; ALARM.material.color.set('#ff2020').multiplyScalar(on ? 3.2 : .35); ALARML.intensity = on ? 6 : 0; }
  else { ALARM.material.color.set('#ff2020').multiplyScalar(.35); }
  post.comp.zen.value.set(L[0]); post.comp.hor.value.set(L[1]); post.comp.stars.value = 0; post.comp.time.value = t;
  const sky = SET_OF[sh.id] === 'sky';
  post.comp.hz0.value = sky ? 90 : 60; post.comp.hz1.value = sky ? 480 : 260;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade;
  const dead = sh.id === 'hangar' && t >= T.hush ? ss(seg(t, T.hush, T.hush + .3)) : 0;
  gd.sat.value = 1.08 * (1 - .45 * dead); gd.contrast.value = .12 + .05 * dead;
  gd.lift.value.setRGB(.0, .016, .03);                                // teal shadows
  gd.vig.value = .26 + .1 * dead;
  let flash = 0;
  if (sh.id === 'hangar' && t >= T.hush) flash += .3 * Math.exp(-(t - T.hush) * 8);
  if ((sh.id === 'land' || sh.id === 'loop') && ht > T.bonk) flash += .12 * Math.exp(-(ht - T.bonk) * 12);
  gd.flash.value = flash;
  gd.tint.value.setRGB(1.03, .99, .95);                              // warm highlights over the teal lift
  if (sh.id === 'hangar') gd.tint.value.setRGB(.97, 1.0, 1.05);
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

// Detailed low-poly kit: shaped bodies (lathe torsos, jawed heads, clumped hair, fingered hands, real shoes), layered armour plates,
// folded cloth, and furniture/props built from many parts. Everything is merged per moving part with vertex colours.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const hash = (k, s = 1) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const C = new THREE.Color();
export const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1'); return g; };
// colour per face from its centroid: fn(x, y, z) → hex
export const paintFn = (geo, fn) => { const g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position, a = new Float32Array(p.count * 3);
  for (let f = 0; f < p.count; f += 3) { const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3; C.set(fn(x, y, z, f)); for (let j = 0; j < 3; j++) C.toArray(a, (f + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1'); return g; };
export const box = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
export const rbox = (w, h, d, x, y, z, hex, r = .2) => paint(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * r).translate(x, y, z), hex);
export const cyl = (rt, rb, h, x, y, z, hex, seg = 10) => paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), hex);
export const sph = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1, ws = 10, hs = 7) => paint(new THREE.SphereGeometry(r, ws, hs).scale(sx, sy, sz).translate(x, y, z), hex);
export const tor = (r, t, x, y, z, hex, rx = Math.PI / 2, seg = 16) => paint(new THREE.TorusGeometry(r, t, 5, seg).rotateX(rx).translate(x, y, z), hex);
export const lathe = (pts, seg, hex) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg); return typeof hex === 'function' ? paintFn(g, hex) : paint(g, hex); };
export const tube = (pts, r, hex, seg = 20, rs = 6) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, rs, false), hex);
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const jitter = (hex, k, s) => '#' + new THREE.Color(hex).offsetHSL(0, 0, (hash(k, s) - .5) * .06).getHexString();
const orient = (g, dir) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()));
// fibonacci points on a unit sphere
const FIB = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return V(Math.cos(a) * r, y, Math.sin(a) * r); });
const HEADR = [.118, .142, .13], HEADC = .16;
const onHead = (d, out = .0) => V(d.x * (HEADR[0] + out), HEADC + d.y * (HEADR[1] + out), d.z * (HEADR[2] + out));

// —————————— heads ——————————
export function headGeo(skin) {
  const g = new THREE.SphereGeometry(1, 16, 12); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y < 0) { const k = Math.pow(-y, 1.4); x *= 1 - .3 * k; z *= 1 - .12 * k; if (z > 0) z += .06 * k * (1 - Math.abs(x)); }
    if (z > .55) z *= .97;
    p.setXYZ(i, x * HEADR[0], HEADC + y * HEADR[1], z * HEADR[2]);
  }
  const parts = [paint(g, skin)];
  parts.push(paint(new THREE.ConeGeometry(.024, .06, 4).rotateY(Math.PI / 4).scale(.85, 1, .9).rotateX(Math.PI / 2 + .45).translate(0, .148, .133), shade(skin, .95)));   // nose
  for (const s of [-1, 1]) {
    parts.push(sph(.034, s * .117, .158, -.006, shade(skin, .92), .35, 1, .7, 7, 5));   // ears
    parts.push(box(.05, .012, .02, s * .045, .2, .118, shade(skin, .96)));            // brow ridge
  }
  parts.push(cyl(.05, .057, .1, 0, .015, 0, skin, 8));                               // neck
  parts.push(box(.07, .012, .012, 0, .085, .122, shade(skin, .82)));                  // lower lip
  return parts;
}
// hair = a shell over the skull with strand grooves (faces not kept are sunk inside the head), plus tapered locks
const strandCol = (hex, seed) => (x, y, z) => { const a = Math.atan2(x, z); return jitter(hex, Math.floor(a * 9 + y * 3), seed); };
function shell(keep, out, hex, seed, grooves = 16, gamp = .018, ws = 28, hs = 18) {
  const g = new THREE.SphereGeometry(1, ws, hs); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const d = V(p.getX(i), p.getY(i), p.getZ(i)); const a = Math.atan2(d.x, d.z);
    const k = keep(d); const r = k ? 1 + out + gamp * Math.abs(Math.sin(a * grooves * .5)) * (1 - Math.max(0, d.y)) : .8;
    p.setXYZ(i, d.x * HEADR[0] * r, HEADC + d.y * HEADR[1] * r, d.z * HEADR[2] * r);
  }
  g.computeVertexNormals(); return paintFn(g, strandCol(hex, seed));
}
function lock(p0, dir, L, w, hex, bend = V(), th = .45) {   // tapered flattened lock, bending toward `bend`
  const g = new THREE.CylinderGeometry(w, w * .25, L, 5, 5).scale(1, 1, th).translate(0, -L / 2, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = -p.getY(i) / L; p.setXYZ(i, p.getX(i) + bend.x * v * v, p.getY(i), p.getZ(i) + bend.z * v * v); }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dir.clone().normalize())); g.translate(p0.x, p0.y, p0.z); return paint(g, hex);
}
export function hairGeo(style, hex, seed = 1) {
  const parts = [], face = d => d.z > .38 && d.y < .5 && Math.abs(d.x) < .82;
  if (style === 'bald') { parts.push(shell(d => d.y > -.1 && d.y < .42 && d.z < .15, .06, hex, seed, 20, .01)); return parts; }
  const long = style === 'long';
  parts.push(shell(d => !face(d) && (d.y > .05 || (d.z < -.1 && d.y > (long ? -.6 : -.4)) || (d.y > -.25 && d.z < .2 && Math.abs(d.x) > .55)), .07, hex, seed));
  if (style === 'short' || style === 'side') for (let i = 0; i < 9; i++) {   // fringe locks sweeping to one side
    const a = (i - 4) * .16 + (style === 'side' ? .2 : 0), p0 = onHead(V(Math.sin(a) * .7, .72, Math.cos(a) * .7).normalize(), .02);
    parts.push(lock(p0, V(style === 'side' ? -.9 : -.2 * Math.sign(a), -.3, .6), .075 + .02 * hash(i, seed), .022, jitter(hex, i, seed + 3), V(0, 0, .01), .5));
  }
  if (style === 'side') parts.push(box(.004, .004, .12, .04, .262, .02, shade(hex, .6)));   // parting
  if (long) for (let i = 0; i < 38; i++) {
    const a = Math.PI * .62 + (i / 37) * Math.PI * .76, yy = .55 - .35 * hash(i, 4);
    const d = V(Math.sin(a) * Math.sqrt(1 - yy * yy), yy, Math.cos(a) * Math.sqrt(1 - yy * yy)), p0 = onHead(d, .04);
    const side = Math.abs(Math.sin(a)) > .6;
    parts.push(lock(p0, V(Math.sin(a) * .25, -1, Math.cos(a) * .3 - .15), .3 + .1 * hash(i, 8) + (side ? 0 : .05), .024, jitter(hex, i, seed + 5), V(Math.sin(a) * .03, 0, -.03), .75));
  }
  if (long) for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .2, sg = Math.sign(a); parts.push(lock(onHead(V(Math.sin(a) * .5, .86, Math.cos(a) * .5).normalize(), .03), V(sg * .9, -1, .05), .085, .022, jitter(hex, i, seed + 7), V(), .7)); }
  if (style === 'bun') { parts.push(sph(.058, 0, .23, -.13, hex, 1, .9, 1, 12, 8), tor(.05, .008, 0, .23, -.13, shade(hex, .7), .4, 14)); }
  return parts;
}
export function beardGeo(hex, kind = 'goatee') {
  const parts = [];
  if (kind === 'full') {
    const g = shell(d => d.y < -.02 && d.z > -.3 && !(d.z > .75 && d.y > -.42), .1, hex, 9, 22, .025);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y < .07 && z > 0) p.setY(i, y - (.07 - y) * .45); }
    parts.push(g);
    for (let i = 0; i < 5; i++) { const x = (i - 2) * .026; parts.push(lock(V(x, .035, .1 - Math.abs(x) * .4), V(x * 1.5, -1, .25), .04 + .015 * hash(i, 3), .026, jitter(hex, i, 11), V(), .7)); }
  }
  if (kind === 'goatee') {
    parts.push(lock(V(0, .085, .124), V(0, -1, .35), .065, .03, hex, V(), .55));
    for (const s of [-1, 1]) parts.push(lock(V(s * .03, .108, .128), V(s * .5, -1, 0), .05, .01, hex, V(), .8));
  }
  for (const s of [-1, 1]) parts.push(lock(V(s * .005, .113, .132), V(s * 1, -.5, -.1), .055, .013, hex, V(), .55));   // moustache
  return parts;
}

// —————————— hands & feet ——————————
export function handGeo(skin, o = {}) {
  const parts = [rbox(.03, .085, .075, 0, -.045, 0, skin, .3)];
  for (let i = 0; i < 4; i++) {
    const z = -.027 + i * .018, L = [.05, .058, .055, .045][i];
    parts.push(paint(new THREE.CylinderGeometry(.0085, .0075, L, 5).translate(0, -L / 2, 0).rotateX(-.25).translate(0, -.088, z), skin));
  }
  parts.push(paint(new THREE.CylinderGeometry(.01, .009, .05, 5).translate(0, -.025, 0).rotateX(-.9).translate(0, -.03, .04), skin));
  if (o.knuckles) parts.push(box(.034, .012, .07, 0, -.085, 0, o.knuckles));
  return parts;
}
// a closed fist with the thumb along the forearm: raise the forearm and it reads as a thumbs-up
export function fistGeo(skin) {
  const parts = [rbox(.034, .07, .075, 0, -.04, 0, skin, .35)];
  for (let i = 0; i < 4; i++) parts.push(rbox(.03, .024, .02, .012, -.078, -.027 + i * .018, shade(skin, .96), .4));
  parts.push(paint(new THREE.CylinderGeometry(.01, .012, .065, 6).translate(0, -.0325, 0).translate(-.002, -.07, .03), skin), sph(.011, -.002, -.135, .03, skin, 1, 1, 1, 6, 4));   // thumb sticks out past the fist, along the forearm
  return parts;
}
export function shoeGeo(hex, sole = '#1a1a1a', o = {}) {
  const parts = [rbox(.105, .025, .28, 0, -.418, .055, sole, .3)];
  parts.push(paint(new THREE.SphereGeometry(.062, 10, 7, 0, TAU, 0, Math.PI / 2).scale(.85, .9, 2.0).translate(0, -.405, .075), hex));
  parts.push(rbox(.095, .07, .1, 0, -.375, -.02, hex, .3));
  if (o.boot) parts.push(cyl(.062, .066, .14, 0, -.33, 0, hex, 10));
  return parts;
}

// —————————— the person rig ——————————
// o: skin, shirt, trousers, sleeve, gloves, shoes, hair {style, color}, beard, suit {tie}, mat, extra(P) …
export function makePerson(scene, o, MAT) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
  const mat = o.mat || MAT;
  const mk = (parts, parent, m = mat) => { const ms = new THREE.Mesh(mergeGeometries(parts), m); ms.castShadow = true; ms.receiveShadow = true; parent.add(ms); return ms; };
  const shirt = o.shirt, low = o.lower || o.trousers, waist = o.waist ?? (o.suit ? .9 : 1.0);
  const torso = [];
  torso.push(paintFn(new THREE.LatheGeometry([[.0, .84], [.15, .85], [.186, .9], [.19, .97], [.176, 1.04], [.166, 1.1], [.178, 1.18], [.2, 1.27], [.213, 1.35], [.206, 1.41], [.172, 1.46], [.1, 1.493], [.05, 1.503], [0, 1.505]].map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(1, 1, .64), (x, y) => y < waist ? low : shirt));
  for (const s of [-1, 1]) torso.push(sph(.072, s * .215, 1.415, 0, shirt, 1, .9, 1, 9, 6));   // shoulders
  if (o.suit) {
    const lap = shade(shirt, .8);
    torso.push(box(.1, .2, .01, 0, 1.39, .127, '#f4f4f0'));
    for (const s of [-1, 1]) { torso.push(paint(new THREE.BoxGeometry(.065, .3, .012).rotateZ(s * .32).translate(s * .058, 1.33, .131), lap)); torso.push(box(.03, .03, .02, s * .03, 1.49, .1, '#f4f4f0')); }
    torso.push(rbox(.036, .03, .02, 0, 1.452, .133, o.suit.tie, .3), paint(new THREE.ConeGeometry(.026, .27, 4).rotateY(Math.PI / 4).scale(1, 1, .25).rotateX(Math.PI).translate(0, 1.3, .136), o.suit.tie));
    for (const y of [1.1, 1.0]) torso.push(sph(.009, 0, y, .123, shade(shirt, .5), 1, 1, .6, 6, 4));
    torso.push(box(.045, .018, .01, .105, 1.34, .128, '#f4f4f0'));
    torso.push(paint(new THREE.LatheGeometry([[.2, .88], [.206, .935], [.19, .965]].map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(1, 1, .66), shirt));
  }
  if (o.collar) torso.push(paint(new THREE.CylinderGeometry(.068, .085, .05, 10, 1, true).translate(0, 1.5, 0), o.collar));
  if (o.belt) { torso.push(paint(new THREE.CylinderGeometry(.19, .19, .045, 16).scale(1, 1, .66).translate(0, waist + .02, 0), o.belt)); torso.push(rbox(.05, .04, .015, 0, waist + .02, .126, o.buckle || '#c9a24a', .3)); }
  mk(torso, body);
  const neck = new THREE.Group(); neck.position.set(0, 1.5, 0); body.add(neck);
  const headParts = o.noHead ? [] : headGeo(o.skin);
  const hair = o.hair && !o.noHead ? mk(hairGeo(o.hair.style, o.hair.color, o.hair.seed || 1), neck, MAT) : null;
  if (o.beard && !o.noHead) headParts.push(...beardGeo(o.beard.color, o.beard.kind));
  const head = headParts.length ? mk(headParts, neck, MAT) : null;
  const DK = new THREE.MeshStandardMaterial({ color: '#16110f', roughness: .6 });
  const eyeW = new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: .35 });
  const iris = new THREE.MeshStandardMaterial({ color: o.eye || '#4a3020', roughness: .4 });
  const face = {};
  face.eyes = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.SphereGeometry(.02, 10, 8).scale(1.15, .9, .55), eyeW); w.position.set(s * .044, .172, .112);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(.0115, 8, 6).scale(1, 1, .5), iris); ir.position.set(0, 0, .008); w.add(ir);
    const p = new THREE.Mesh(new THREE.SphereGeometry(.0062, 6, 5), DK); p.position.set(0, 0, .0125); w.add(p); neck.add(w); return w; });
  face.brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(.052, .012, .014).translate(s * .004, 0, 0), new THREE.MeshStandardMaterial({ color: o.brow || o.hair?.color || '#3a2a20', roughness: .8, flatShading: true })); b.position.set(s * .045, .207, .118); neck.add(b); return { b, s }; });
  face.mouth = new THREE.Mesh(new THREE.BoxGeometry(.05, .01, .012), new THREE.MeshStandardMaterial({ color: '#4a1c1c', roughness: .6 })); face.mouth.position.set(0, .095, .121); neck.add(face.mouth);
  if (o.noHead) { face.eyes.forEach(e => { e.visible = false; }); face.brows.forEach(b => { b.b.visible = false; }); face.mouth.visible = false; }
  const sleeve = o.sleeve || shirt, cuffC = o.cuff || shade(sleeve, .85), hand0 = o.gloves || o.skin;
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * .25, 1.43, 0); body.add(sh);
    const up = [cyl(.056, .046, .3, 0, -.15, 0, sleeve, 9), sph(.058, 0, -.01, 0, sleeve, 1, 1, 1, 8, 6)];
    if (o.armUp) up.push(...o.armUp(s));
    mk(up, sh);
    const el = new THREE.Group(); el.position.set(0, -.3, 0); sh.add(el);
    const lo = [sph(.046, 0, 0, 0, sleeve, 1, 1, 1, 8, 6), cyl(.045, .037, .25, 0, -.125, 0, o.forearm || sleeve, 9), cyl(.041, .041, .028, 0, -.235, 0, cuffC, 9)];
    if (o.armLo) lo.push(...o.armLo(s));
    mk(lo, el);
    const hand = mk(handGeo(hand0, { knuckles: o.knuckles }).map(gg => gg.translate(0, -.255, 0)), el);
    const fist = mk(fistGeo(hand0).map(gg => gg.translate(0, -.255, 0)), el); fist.visible = false;
    return { sh, el, s, hand, fist };
  });
  const legs = [-1, 1].map(s => {
    const hp = new THREE.Group(); hp.position.set(s * .1, .92, 0); body.add(hp);
    const th = [cyl(.088, .068, .42, 0, -.21, 0, o.trousers, 10), sph(.085, 0, 0, 0, o.trousers, 1, .8, 1, 9, 6)];
    if (o.legUp) th.push(...o.legUp(s));
    mk(th, hp);
    const kn = new THREE.Group(); kn.position.set(0, -.42, 0); hp.add(kn);
    const sn = [sph(.066, 0, 0, 0, o.trousers, 1, 1, 1, 8, 6), cyl(.064, .052, .38, 0, -.19, 0, o.shin || o.trousers, 9), ...shoeGeo(o.shoes || '#151515', o.sole, { boot: o.boot })];
    if (o.legLo) sn.push(...o.legLo(s));
    mk(sn, kn);
    return { hp, kn, s };
  });
  g.visible = false;
  return { g, body, neck, head, hair, arms, legs, face, o, mk };
}

// —————————— cloth ——————————
// open cylinder with vertical folds: r(θ, v) wobbles more toward the hem
export function foldedCloak(rTop, rBot, h, th0, thL, folds, amp, hex, seg = 56) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg, 8, true, th0, thL); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const v = (h / 2 - y) / h, a = Math.atan2(x, z), r = Math.hypot(x, z);
    const k = 1 + amp * v * Math.sin(a * folds) / r * (.6 + .4 * Math.sin(a * folds * .5 + 1)); p.setXYZ(i, x * k, y, z * k); }
  g.computeVertexNormals(); return paint(g.translate(0, -h / 2, 0), hex);
}
export function wavyPlane(w, h, folds, amp, hex, sx = 14, sy = 8) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), v = (h / 2 - y) / h; p.setZ(i, amp * (.3 + .7 * v) * Math.sin(x / w * folds * TAU) - .04 * Math.abs(x / w) * 2); }
  g.computeVertexNormals(); return paint(g.translate(0, -h / 2, 0), hex);
}
export function drapedCloth(r, h, folds, hex) {   // table cloth: flat top + skirt with folds
  const parts = [paint(new THREE.CylinderGeometry(r, r, .02, 40).translate(0, h, 0), hex)];
  const g = new THREE.CylinderGeometry(r + .01, r + .06, h, 64, 4, true); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = (h / 2 - y) / h, a = Math.atan2(x, z), rr = Math.hypot(x, z); const k = 1 + .03 * v * Math.sin(a * folds) / rr * 1.0; p.setXYZ(i, x * k, y, z * k); }
  parts.push(paint(g.translate(0, h / 2, 0), hex));
  return parts;
}

// —————————— props ——————————
export function plant(x, y, z, s = 1, pot = '#e6e0d0', seed = 1) {
  const parts = [lathe([[0, 0], [.2, 0], [.24, .32], [.27, .34], [.26, .38], [0, .38]].map(([r, yy]) => [r * s, yy * s]), 12, pot), cyl(.24 * s, .24 * s, .01, 0, .36 * s, 0, '#4a3424', 12)];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, up = .35 + .9 * hash(i, seed), L = (.35 + .35 * hash(i, seed + 1)) * s;
    const leaf = new THREE.SphereGeometry(1, 6, 4).scale(.05 * s, .012 * s, L / 2).translate(0, 0, L / 2).rotateX(-up).rotateY(a);
    leaf.translate(0, (.37 + .05 * hash(i, 3)) * s, 0); parts.push(paint(leaf, ['#2f7a3a', '#3f8a4a', '#4c9c56', '#367f3f'][i % 4]));
    parts.push(paint(new THREE.CylinderGeometry(.006 * s, .008 * s, L * .5, 4).translate(0, L * .25, 0).rotateX(Math.PI / 2 - up).rotateY(a).translate(0, .37 * s, 0), '#3f6a2a'));
  }
  return parts.map(g => g.translate(x, y, z));
}
export function officeChair(hex = '#24272e', o = {}) {
  const metal = '#8a8f98', parts = [rbox(.5, .09, .48, 0, .47, .02, hex, .35), rbox(.46, o.tall ? .78 : .5, .08, 0, o.tall ? .98 : .82, -.24, hex, .35)];
  if (o.tall) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) parts.push(sph(.012, -.12 + i * .12, .75 + j * .14, -.198, shade(hex, .7), 1, 1, .5, 5, 4));
  parts.push(box(.05, .22, .04, 0, .63, -.25, metal));
  for (const s of [-1, 1]) { parts.push(box(.04, .2, .04, s * .25, .58, .02, metal), rbox(.07, .035, .3, s * .25, .69, .03, shade(hex, .9), .4)); }
  parts.push(cyl(.025, .025, .3, 0, .28, 0, metal, 8), cyl(.04, .03, .08, 0, .17, 0, '#2a2a2e', 8));
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5; parts.push(paint(new THREE.BoxGeometry(.04, .03, .3).translate(0, .07, .15).rotateY(a), '#2a2a2e'));
    parts.push(paint(new THREE.CylinderGeometry(.028, .028, .03, 8).rotateZ(Math.PI / 2).translate(0, .03, .29).rotateY(a), '#111')); }
  return parts;
}
export function banquetChair(gold = '#c8a24a', cushion = '#f2e6cc') {
  const parts = [rbox(.44, .06, .42, 0, .46, 0, cushion, .4), box(.42, .03, .4, 0, .42, 0, gold)];
  for (const [x, z] of [[.19, .18], [-.19, .18], [.19, -.18], [-.19, -.18]]) parts.push(cyl(.018, .015, .42, x, .21, z, gold, 6));
  for (const x of [.19, -.19]) parts.push(cyl(.018, .016, .5, x, .7, -.19, gold, 6));
  for (let i = 0; i < 5; i++) parts.push(cyl(.008, .008, .36, -.12 + i * .06, .7, -.19, gold, 5));
  parts.push(box(.42, .03, .03, 0, .94, -.19, gold), box(.42, .025, .025, 0, .52, -.19, gold), box(.4, .02, .02, 0, .14, .18, gold), box(.4, .02, .02, 0, .14, -.18, gold));
  return parts;
}
export function mug(x, y, z, hex = '#f4f2ec', s = 1) { return [lathe([[0, 0], [.035, 0], [.038, .09], [.034, .09], [.032, .01], [0, .01]].map(([r, yy]) => [r * s, yy * s]), 12, hex), tor(.022 * s, .006 * s, .04 * s, .05 * s, 0, hex, 0, 10)].map(g => g.translate(x, y, z)); }
export function bottle(x, y, z, hex = '#9fd0ef', label = '#2a6ab0') {
  return [lathe([[0, 0], [.032, 0], [.034, .02], [.034, .15], [.026, .19], [.013, .205], [.013, .22], [0, .22]], 10, hex), cyl(.035, .035, .05, 0, .09, 0, label, 10), cyl(.015, .015, .02, 0, .228, 0, '#f4f4f4', 8)].map(g => g.translate(x, y, z));
}
export function lampDesk(x, y, z, hex = '#2a2a30') {
  return [cyl(.08, .09, .02, 0, .01, 0, hex, 14), paint(new THREE.CylinderGeometry(.01, .01, .34, 6).rotateZ(-.35).translate(.06, .17, 0), '#b8b8bc'),
    paint(new THREE.CylinderGeometry(.01, .01, .25, 6).rotateZ(1.2).translate(.12, .36, 0), '#b8b8bc'), paint(new THREE.ConeGeometry(.08, .1, 12, 1, true).rotateZ(.6).translate(-.02, .37, 0), hex)].map(g => g.translate(x, y, z));
}
export function laptop(x, y, z, ry = 0, open = .0) {
  const base = rbox(.32, .015, .22, 0, .008, 0, '#9aa0a8', .3), lid = rbox(.32, .012, .22, 0, .022, 0, '#8a9098', .3);
  return [base, lid].map(g => g.rotateY(ry).translate(x, y, z));
}
export function gooseMic(x, y, z, ry = 0) {
  return [rbox(.09, .02, .12, 0, .01, 0, '#1d1f24', .3), tube([V(0, .02, -.02), V(0, .15, 0), V(0, .25, .06), V(0, .3, .14)], .006, '#2a2a2e', 12, 5), paint(new THREE.CylinderGeometry(.012, .01, .05, 8).rotateX(1.2).translate(0, .3, .16), '#111')].map(g => g.rotateY(ry).translate(x, y, z));
}
export { shade };

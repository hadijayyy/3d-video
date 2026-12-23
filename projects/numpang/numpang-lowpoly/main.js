// "Numpang Dikit" — low-poly satire (9:16, loops). A neighbour borrows Pak Darto's terrace "just a little" for a wedding and ends up
// with the whole house. Fiction; every person, sign and shop is invented.
// Sets: DS (x 0, the alley and the house), IN (x 60, the living room), KT (x 120, the kitchen).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, plant, officeChair, mug, bottle, laptop, wavyPlane, rbox, cyl, sph, tor, lathe, tube, shade, paintFn } from './kit.js';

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
  if (P.smile) { P.smile.visible = !!f.teeth; P.face.mouth.visible = !f.teeth; P.smile.scale.setScalar(typeof f.teeth === 'number' ? f.teeth : 1); }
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

const halfCap = (r, y, hex, sy = .8, sz = 1.05) => paint(new THREE.SphereGeometry(r, 12, 6, 0, TAU, 0, Math.PI * .55).scale(1, sy, sz).translate(0, y, 0), hex);
const SETS = {};
const set = (name) => { const g = new THREE.Group(); scene.add(g); SETS[name] = g; return g; };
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


const holdAt = (obj, P, side, off = V(), rot = null) => { obj.visible = true; P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0]; obj.position.copy(A.el.localToWorld(V(0, -.3, 0).add(off))); const q = new THREE.Quaternion(); A.el.getWorldQuaternion(q); obj.quaternion.copy(q); if (rot) obj.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); };
const wood = (w, d, x, y, z, n = 18, pal = ['#a8774a', '#9a6a40', '#b0824f', '#94663e']) => { const P_ = []; for (let i = 0; i < n; i++) P_.push(box(w / n - .005, .04, d, x - w / 2 + (i + .5) * w / n, y, z, pal[i % 4])); return P_; };
const room = (x, w, d, wall, side, floorPal, skirt = '#3a2f28', hole = null) => [...wood(w, d, x, -.02, 0, Math.round(w * 2.5), floorPal),
  ...(hole ? [box(hole[0] - (x - w / 2), 3.6, .2, (x - w / 2 + hole[0]) / 2, 1.8, -d / 2 - .1, wall), box(x + w / 2 - hole[1], 3.6, .2, (hole[1] + x + w / 2) / 2, 1.8, -d / 2 - .1, wall), box(hole[1] - hole[0], 3.6 - hole[2], .2, (hole[0] + hole[1]) / 2, (3.6 + hole[2]) / 2, -d / 2 - .1, wall)] : [box(w, 3.6, .2, x, 1.8, -d / 2 - .1, wall)]), box(.2, 3.6, d, x + w / 2 + .1, 1.8, 0, side), box(.2, 3.6, d, x - w / 2 - .1, 1.8, 0, side), box(w + .4, .2, d + .4, x, 3.65, 0, '#f2eee6'), box(w, 3.6, .2, x, 1.8, d / 2 + .1, side),
  box(w, .14, .04, x, .07, -d / 2 + .01, skirt), box(.04, .14, d, x + w / 2 - .01, .07, 0, skirt), box(.04, .14, d, x - w / 2 + .01, .07, 0, skirt), box(w, .08, .06, x, 3.5, -d / 2 + .02, '#f2eee6')];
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


const cabinetDoors = (x, y, z, w, h, n, hex, knob = '#c9a24a') => { const P_ = []; for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n; P_.push(rbox(w / n - .03, h, .03, cx, y, z, hex, .25), box(w / n - .16, h - .14, .01, cx, y, z + .017, shade(hex, .85)), cyl(.012, .012, .12, cx + (i % 2 ? -1 : 1) * (w / n / 2 - .06), y, z + .03, knob, 6)); } return P_; };
const folder = (x, y, z, ry = 0, hex = '#b8894a', th = .025) => [rbox(.24, th, .32, 0, th / 2, 0, hex, .1), box(.22, th * .6, .3, .012, th * .5, 0, '#f4f0e4'), box(.06, .004, .03, -.06, th + .002, -.12, shade(hex, .8))].map(g => g.rotateY(ry).translate(x, y, z));
// —————————————————— shaping helpers ——————————————————
const ext = (pts, w, hex, bev = .02, x = 0) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))); const b = Math.min(bev, w / 3);
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2).translate(x, 0, 0); return paint(g, hex); };
const grp = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
const bar = (a, b, r, hex, seg = 6) => { const d = b.clone().sub(a), L = d.length(); return paint(new THREE.CylinderGeometry(r, r, L, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hex); };
const mv = (gs, x, y, z, ry = 0, s = 1) => gs.map(g => { const c = g.clone(); if (s !== 1) c.scale(s, s, s); if (ry) c.rotateY(ry); return c.translate(x, y, z); });
const CAPM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, side: THREE.DoubleSide });
const capingGeo = (r = .34, h = .19) => { const g = new THREE.ConeGeometry(r, h, 28, 7, true); return [paintFn(g.translate(0, h / 2, 0), (x, y, z) => { const a = Math.floor((Math.atan2(x, z) + Math.PI) / TAU * 28), k = Math.floor(y / h * 7); return (a + k) % 2 ? '#d8b472' : '#c79e5a'; }), ...[.12, .42, .72].map(k => tor(r * (1 - k), .0055, 0, h * k + .001, 0, '#9a7338', Math.PI / 2, 28)), tor(r, .01, 0, 0, 0, '#a87e3e', Math.PI / 2, 32), sph(.018, 0, h, 0, '#8a6430')]; };
const BTX = (x, y, z) => { const a = Math.sin(x * 60) * Math.sin(y * 60 + z * 20), b = Math.sin((x + y) * 90); return a > .35 ? '#e0b060' : b > .75 ? '#f0dcb0' : '#7a3a24'; };
// —————————————————— the cast ——————————————————
const HEMG = (c) => [paint(new THREE.LatheGeometry([[.216, .935], [.222, .945], [.208, 1.0], [.186, 1.07], [.176, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 24).scale(1, 1, .72), c), paint(new THREE.TorusGeometry(.219, .006, 5, 28).rotateX(Math.PI / 2).scale(1, 1, .72).translate(0, .943, 0), shade(c, .78))];
const BUTTONS = (hex, ys = [1.38, 1.28, 1.18, 1.08, .99]) => ys.map(y => sph(.0075, 0, y, .134 * torsoR(y) / .213 + .012, hex, 1, 1, .6, 6, 4));
// a stiff, toothy smile that replaces the mouth
const smileOn = P => { const g = new THREE.Group(); P.neck.add(g); g.position.set(0, .104, .126); g.rotation.x = .1; const half = (rx, ry, z, hex) => paint(new THREE.CircleGeometry(1, 18, Math.PI, Math.PI).scale(rx, ry, 1).translate(0, 0, z), hex);
  g.add(mesh(mergeGeometries([half(.047, .031, 0, '#5a1c1c'), half(.041, .023, .0022, '#fdfcf4'), ...[-.024, -.012, 0, .012, .024].map(x => box(.0014, .019 - Math.abs(x) * .25, .001, x, -.0105 + Math.abs(x) * .1, .003, '#c8c4b4')), ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.007, 6, 5).translate(s * .049, .002, -.003), '#7a3a2a'))]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), false)); g.visible = false; P.smile = g; };
const batik = (a, b, c) => (x, y, z) => { const an = Math.atan2(x, z) * 7, v = y * 26, k = (Math.floor(an + v * .5) + Math.floor(an - v * .5)) & 3; return k === 0 ? a : k === 2 ? b : c; };
// —— Pak Darto: balding, moustache, tired brows, white short-sleeved office shirt, pen, lanyard, navy trousers, brown bag
const DAR = person({ skin: '#b87c52', hair: { style: 'bald', color: '#2a2320', seed: 81 }, beard: { color: '#2a2320', kind: 'must' }, eye: '#2a1a10', brow: '#2a2320', shirt: '#f1f0e8', lower: '#26304a', trousers: '#26304a', sleeve: '#f1f0e8', forearm: '#b87c52', cuff: '#b87c52', shoes: '#1a1412', collar: '#e2e0d4', belt: '#3a2214', buckle: '#c9a24a', waist: .95 });
addTo(DAR.body, [...HEMG('#f1f0e8'), torsoLine(0, .96, 1.44, '#d8d6c8', .005, 1.03), ...BUTTONS('#b8b4a4'), rbox(.078, .085, .012, .098, 1.31, .13, '#e2e0d4', .2), box(.008, .06, .008, .118, 1.35, .14, '#2a5aa8'), ...[-1, 1].map(s => paint(new THREE.BoxGeometry(.068, .04, .016).rotateZ(-s * .5).translate(s * .046, 1.472, .1), '#fbfaf4')),
  tube([V(-.07, 1.49, .07), V(-.055, 1.36, .145), V(0, 1.22, .142), V(.055, 1.36, .145), V(.07, 1.49, .07)], .006, '#c8302a', 18, 5), rbox(.075, .1, .008, 0, 1.165, .138, '#fbfaf4', .3), box(.03, .035, .004, -.014, 1.175, .144, '#6a90b8'), box(.05, .008, .004, 0, 1.14, .144, '#8a8a90')]);
for (const A of DAR.arms) addTo(A.el, [tor(.05, .008, 0, .0, 0, '#dddbce', Math.PI / 2, 14)]); addTo(DAR.arms[1].el, [tor(.041, .007, 0, -.225, 0, '#2a2a30', Math.PI / 2, 14), cyl(.02, .02, .012, 0, 0, 0, '#d8dce0', 12).rotateZ(Math.PI / 2).translate(.044, -.225, 0)]);
addTo(DAR.neck, [...[-1, 1].map(s => tube([V(s * .03, .125, .128), V(s * .046, .107, .12), V(s * .052, .085, .108)], .0022, '#94603c', 6, 4)), ...[0, 1].map(i => tube([V(-.05, .243 + i * .016, .098 - i * .012), V(0, .247 + i * .016, .107 - i * .012), V(.05, .243 + i * .016, .098 - i * .012)], .0018, '#a06c44', 8, 4))]);
// —— the neighbour: round, always smiling, green batik, black peci
const TBT = batik('#2f7a5a', '#e0b84a', '#245f46');
const TET = person({ skin: '#cf9468', hair: { style: 'bald', color: '#1c1512', seed: 82 }, eye: '#2a1a10', brow: '#1c1512', shirt: '#2f7a5a', lower: '#3a3230', trousers: '#3a3230', sleeve: '#2f7a5a', forearm: '#cf9468', cuff: '#cf9468', shoes: '#4a3020', collar: '#245f46' });
addTo(TET.body, [torsoShell(TBT, 1.06, .9, 1.47), paintFn(new THREE.SphereGeometry(.2, 18, 14).scale(1.02, .95, .72).translate(0, 1.07, .085), TBT), torsoLine(0, 1.27, 1.45, '#1d4a38', .006, 1.08), ...[1.42, 1.33].map(y => sph(.008, 0, y, .148, '#f0e0a0', 1, 1, .6, 6, 4)), ...[-1, 1].map(s => paint(new THREE.BoxGeometry(.066, .038, .016).rotateZ(-s * .5).translate(s * .046, 1.476, .1), '#2a6a4e'))]);
for (const A of TET.arms) addTo(A.sh, [paintFn(new THREE.CylinderGeometry(.064, .058, .28, 14).translate(0, -.15, 0), TBT)]);
addTo(TET.neck, [cyl(.129, .134, .1, 0, .285, -.005, '#15151a', 20), cyl(.122, .129, .012, 0, .34, -.005, '#24242c', 20), tor(.133, .005, 0, .24, -.005, '#2a2a34', Math.PI / 2, 24), ...[-1, 1].map(s => sph(.03, s * .07, .125, .085, '#d89c72', 1, .8, .7, 8, 6)), sph(.045, 0, .05, .085, '#cf9468', 1.2, .6, .8, 10, 6)]); smileOn(TET);
// —— the receptionist: dusty-pink kebaya, batik skirt, bun with jasmine, corsage
const SKB = batik('#5a3420', '#d8a85a', '#7a4a2a');
const TAM = person({ skin: '#d8a078', hair: { style: 'bun', color: '#17110f', seed: 83 }, eye: '#2a1a10', brow: '#2a1c16', shirt: '#d8849a', lower: '#5a3420', trousers: '#5a3420', sleeve: '#d8849a', cuff: '#f0d8a0', shoes: '#c8a04a' });
addTo(TAM.body, [...HEMG('#d8849a'), ...Array.from({ length: 7 }, (_, i) => sph(.012, Math.sin((i - 3) * .28) * .14, 1.47 - .22 * (1 - Math.abs(i - 3) / 3.4), .118 + .02 * (1 - Math.abs(i - 3) / 3), '#f0d8a0', 1, 1, .5, 7, 5)), torsoLine(0, .97, 1.25, '#f0d8a0', .006, 1.03), ...[0, 1, 2, 3, 4].map(i => sph(.022, .115 + .024 * Math.cos(i * TAU / 5), 1.36 + .024 * Math.sin(i * TAU / 5), .148, '#fbf6ee', 1, 1, .5, 7, 5)), sph(.016, .115, 1.36, .156, '#f0b840'), tube([V(.115, 1.33, .15), V(.11, 1.28, .152), V(.12, 1.24, .15)], .006, '#5a9a4a', 6, 5)]);
addTo(TAM.body, [paintFn(foldedCloak(.19, .2, .78, 0, TAU, 5, .006, '#5a3420', 48).scale(1, 1, .78).translate(0, .98, 0), SKB)], VCS);
addTo(TAM.neck, [...Array.from({ length: 11 }, (_, i) => { const a = i * TAU / 11; return sph(.013, Math.cos(a) * .058, .23 + Math.sin(a) * .045, -.13, '#fbfaf0', 1, 1, 1, 6, 5); }), ...[-1, 1].map(s => sph(.01, s * .122, .125, .0, '#f0c040', 1, 1.4, 1, 7, 5)), paint(new THREE.CapsuleGeometry(.008, .026, 3, 8).rotateZ(Math.PI / 2).translate(0, .096, .128), '#c8323e')]);
// —— the couple in Javanese-style wedding dress (generic): she wears a paes, a sunburst of gold pins and a jasmine chain, he a blangkon and black beskap
const WSK = batik('#4a2a18', '#e8c060', '#2e1a10');
const GOLDM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .35 });
const BRI = person({ skin: '#e0ac84', hair: { style: 'bun', color: '#100c0b', seed: 84 }, eye: '#2a1a10', brow: '#1c1210', shirt: '#f4ead2', lower: '#4a2a18', trousers: '#4a2a18', sleeve: '#f4ead2', cuff: '#e8c060', shoes: '#c8a04a' });
addTo(BRI.body, [paintFn(foldedCloak(.195, .2, .8, 0, TAU, 5, .006, '#4a2a18', 48).scale(1, 1, .78).translate(0, .98, 0), WSK), paintFn(new THREE.LatheGeometry([[.23, .86], [.222, .92], [.2, 1.02], [.178, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 28).scale(1, 1, .74), (x, y, z) => (y < .885 || hash(Math.floor(Math.atan2(x, z) * 6), Math.floor(y * 40)) > .8 ? '#e8c060' : '#f4ead2'))], VCS);
addTo(BRI.body, [...[0, 1, 2].flatMap(r => Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * .27, R = .098 + r * .028; return sph(.011, Math.sin(a) * R * 1.05, 1.485 - R * Math.cos(a) * .95, .1 + r * .017 + .012 * Math.cos(a), r % 2 ? '#fff0b0' : '#e8b840', 1, 1, .5, 7, 5); })), ...[1.12, 1.03, .95].map(y => rbox(.035, .035, .012, 0, y, .13 + (y < 1 ? .02 : 0), '#e8b840', .3))], GOLDM);
addTo(BRI.neck, [...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * .33; return paint(new THREE.ConeGeometry(.02 - .002 * Math.abs(i - 4) * .5, .06, 5).rotateX(Math.PI).translate(0, 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(Math.sin(a) * .088, .254 - .03 * Math.abs(a) * .8, .032 + Math.cos(a) * .078)), '#0c0a0a'); }).slice(1, 8), ...Array.from({ length: 13 }, (_, i) => { const a = i * TAU / 13; return sph(.013, Math.cos(a) * .062, .235 + Math.sin(a) * .05, -.135, '#fdfcf4', 1, 1, 1, 6, 5); }), ...Array.from({ length: 16 }, (_, i) => sph(.0135, .105 + .02 * Math.sin(i * .4), .2 - i * .024, .02 + .055 * Math.min(1, i / 6), '#fdfcf4', 1, 1.1, 1, 6, 5)), paint(new THREE.CapsuleGeometry(.0085, .026, 3, 8).rotateZ(Math.PI / 2).translate(0, .096, .128), '#c02a38')]);
addTo(BRI.neck, [...Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .33, x = Math.sin(a), y = Math.cos(a); return [bar(V(x * .06, .28 + y * .02, -.08), V(x * .16, .3 + y * .15, -.075), .003, '#e8c050', 5), ...[0, 1, 2, 3, 4].map(k => sph(.0125, x * .165 + .016 * Math.cos(k * TAU / 5), .305 + y * .155 + .016 * Math.sin(k * TAU / 5), -.07, '#f0c850', 1, 1, .5, 6, 5)), sph(.01, x * .165, .305 + y * .155, -.062, '#d8323e')]; }).flat(), tube([V(-.1, .262, .05), V(-.055, .292, .07), V(0, .312, .078), V(.055, .292, .07), V(.1, .262, .05)], .009, '#e8c050', 16, 6), sph(.016, 0, .322, .08, '#f0c850', 1, 1.5, .6), ...[-1, 1].map(s => sph(.014, s * .122, .12, .004, '#f0c850', .7, 1.5, 1, 7, 5))], GOLDM);
const GRO = person({ skin: '#c08a60', hair: { style: 'short', color: '#17110f', seed: 85 }, eye: '#2a1a10', brow: '#17110f', shirt: '#1d1b22', lower: '#4a2a18', trousers: '#4a2a18', sleeve: '#1d1b22', cuff: '#e8c060', shoes: '#1a1412', collar: '#e8c060' });
addTo(GRO.body, [...HEMG('#1d1b22'), torsoLine(0, .97, 1.46, '#e8c060', .009, 1.03), ...[1.4, 1.31, 1.22, 1.13, 1.04].flatMap(y => [sph(.011, 0, y, .137 * torsoR(y) / .213 + .012, '#f4d880', 1, 1, .6, 7, 5)]), ...[-1, 1].map(s => torsoLine(s * .5, 1.02, 1.42, '#c89a40', .0045, 1.03)), cyl(.2, .2, .05, 0, 0, 0, '#8a2a2a', 24).scale(1, 1, .72).translate(0, 1.02, 0), box(.05, .04, .012, 0, 1.02, .146, '#f0c850'), bar(V(-.1, .9, -.15), V(.16, 1.3, -.17), .02, '#7a4a24', 8), sph(.032, .19, 1.34, -.17, '#c89a40', 1, 1.4, .8),
  ...Array.from({ length: 24 }, (_, i) => { const u = i / 23 * 2 - 1; return sph(.015, u * .13, 1.47 - .36 * (1 - u * u), .108 + .05 * (1 - Math.abs(u)), i === 11 || i === 12 ? '#d8323e' : '#fdfcf4', 1, 1, 1, 6, 5); })]);
addTo(GRO.body, [paintFn(foldedCloak(.19, .215, .8, 0, TAU, 6, .008, '#4a2a18', 48).scale(1, 1, .78).translate(0, .97, 0), WSK)], VCS);
addTo(GRO.neck, [paintFn(new THREE.SphereGeometry(.137, 24, 9, 0, TAU, 0, Math.PI * .47).scale(1, .92, 1.08).translate(0, .213, -.004), (x, y, z) => batik('#3a2214', '#e0b45a', '#1c120c')(x * 1, y * 1.6, z)), tor(.138, .011, 0, .222, -.004, '#2a180e', Math.PI / 2, 26), paint(new THREE.ConeGeometry(.05, .08, 4).rotateX(-.5).translate(0, .255, .115), '#4a2c18'), sph(.035, 0, .2, -.155, '#3a2214', 1.1, .9, .8)]); smileOn(GRO);
for (const P of [BRI]) smileOn(P);
const PHO = person({ skin: '#a9714a', hair: { style: 'side', color: '#15100e', seed: 86 }, shirt: '#3a3f4e', lower: '#4a4438', trousers: '#4a4438', sleeve: '#3a3f4e', forearm: '#a9714a', cuff: '#a9714a', shoes: '#d8d4c8', collar: '#2a2e3a' }); addTo(PHO.body, HEMG('#3a3f4e'));
// —— villagers (all co-op members)
const W1 = person({ skin: '#c98d62', eye: '#2a1a10', brow: '#2a1d16', shirt: '#d87a9a', lower: '#5a3a6a', trousers: '#5a3a6a', sleeve: '#d87a9a', cuff: '#b85a7a', shoes: '#3a2a3a' });
{ const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74); addTo(W1.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), '#f0c25a'), foldedCloak(.1, .235, .26, 0, TAU, 9, .01, '#f0c25a').scale(1, 1, .9).translate(0, .04, 0)], VCS); addTo(W1.body, [foldedCloak(.19, .27, .55, 0, TAU, 11, .012, '#5a3a6a', 44).scale(1, 1, .75).translate(0, .98, 0)], VCS); }
const W2 = person({ skin: '#8d5a3b', hair: { style: 'short', color: '#1a1412', seed: 67 }, shirt: '#4f9a5c', lower: '#3a4458', trousers: '#3a4458', sleeve: '#4f9a5c', forearm: '#8d5a3b', cuff: '#8d5a3b', shoes: '#2a2a2e', collar: '#f4f0e0' });
const W3 = person({ skin: '#b87c52', hair: { style: 'bald', color: '#d8d8d8', seed: 68 }, beard: { color: '#d8d8d8', kind: 'full' }, shirt: '#f4f0e6', lower: '#3a6a5a', trousers: '#3a6a5a', sleeve: '#f4f0e6', cuff: '#e0dccc', shoes: '#4a3020' });
{ addTo(W3.neck, [cyl(.129, .134, .1, 0, .285, -.005, '#24382f', 20)]); addTo(W3.body, [paintFn(foldedCloak(.19, .235, .72, 0, TAU, 7, .01, '#3a6a5a', 44).scale(1, 1, .75).translate(0, .98, 0), (x, y, z) => (Math.floor(y * 9) % 2 ? (Math.floor(Math.atan2(x, z) * 6) % 2 ? '#3a6a5a' : '#4f8a74') : (Math.floor(Math.atan2(x, z) * 6) % 2 ? '#2f5648' : '#e0d8b8')))], VCS); }
const W4 = person({ skin: '#c98d62', hair: { style: 'bun', color: '#3a3230', seed: 69 }, shirt: '#e0923a', lower: '#7a4a2a', trousers: '#7a4a2a', sleeve: '#e0923a', cuff: '#c07a2a', shoes: '#4a3020' });
addTo(W4.body, [paintFn(foldedCloak(.19, .25, .62, 0, TAU, 9, .01, '#7a4a2a', 44).scale(1, 1, .75).translate(0, .98, 0), BTX)], VCS);
const W5 = person({ skin: '#a9714a', hair: { style: 'short', color: '#15100e', seed: 70 }, shirt: '#3f6fb0', lower: '#4a4438', trousers: '#4a4438', sleeve: '#3f6fb0', forearm: '#a9714a', cuff: '#a9714a', shoes: '#8d5a3b' });
{ const c = grp(W5.neck); c.position.set(0, .235, 0); c.add(merged(capingGeo(.31, .17), CAPM)); }
const VIL = [W1, W2, W3, W4, W5];
[[W1, '#d87a9a'], [W2, '#4f9a5c'], [W3, '#f4f0e6'], [W4, '#e0923a'], [W5, '#3f6fb0']].forEach(([P, c]) => addTo(P.body, [paint(new THREE.LatheGeometry([[.216, .935], [.222, .945], [.208, 1.0], [.186, 1.07], [.176, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 24).scale(1, 1, .72), c), paint(new THREE.TorusGeometry(.219, .006, 5, 28).rotateX(Math.PI / 2).scale(1, 1, .72).translate(0, .943, 0), shade(c, .78))]));for (const P of VIL) smileOn(P);
// —————————————————— props ——————————————————
// moulded plastic chair: seat, slatted back, arched arms and splayed legs
const PCH = (hex) => { const d = shade(hex, .82), P_ = [rbox(.44, .035, .43, 0, .43, .01, hex, .4), box(.36, .012, .34, 0, .452, .02, d)];
  for (let i = 0; i < 5; i++) P_.push(paint(new THREE.BoxGeometry(.045, .36, .018).rotateX(-.18).translate(-.13 + i * .065, .64, -.235), hex)); P_.push(paint(new THREE.TorusGeometry(.19, .022, 6, 16, Math.PI).scale(1, .55, 1).rotateX(-.18).translate(0, .78, -.262), hex), paint(new THREE.BoxGeometry(.39, .03, .025).rotateX(-.18).translate(0, .49, -.21), hex));
  for (const s of [-1, 1]) P_.push(paint(new THREE.BoxGeometry(.035, .33, .025).rotateX(-.18).translate(s * .19, .64, -.235), hex), tube([V(s * .205, .76, -.24), V(s * .235, .67, -.08), V(s * .235, .65, .12), V(s * .21, .44, .2)], .017, hex, 12, 6), bar(V(s * .185, .43, .18), V(s * .225, 0, .225), .022, hex, 5), bar(V(s * .185, .43, -.18), V(s * .22, 0, -.24), .022, hex, 5)); return P_; };
const chairG = { r: mergeGeometries(PCH('#d8443a')), b: mergeGeometries(PCH('#3a7ac0')), g: mergeGeometries(PCH('#3f9a5c')) };
const chairs = (list, col, par) => { const m = new THREE.InstancedMesh(chairG[col], VC, list.length), d = new THREE.Object3D(); list.forEach(([x, y, z, r], i) => { d.position.set(x, y, z); d.rotation.set(0, r, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; };
// janur: young coconut leaf, pale yellow-green; a curved pole hung with cut strips (penjor), and a door garland
const JN = ['#e8dc6a', '#d8d05a', '#c8cc58', '#f0e68a'];
const strips = (p, n, L, seed, spread = .05) => Array.from({ length: n }, (_, i) => { const l = L * (.7 + .5 * hash(i, seed)); return paint(new THREE.ConeGeometry(.016, l, 3).scale(1, 1, .3).rotateX(Math.PI).translate(0, -l / 2, 0).rotateZ((hash(i, seed + 1) - .5) * .5).rotateX((hash(i, seed + 2) - .5) * .5).rotateY(i).translate(p.x + (hash(i, seed + 3) - .5) * spread, p.y, p.z + (hash(i, seed + 4) - .5) * spread), JN[i % 4]); });
const curl = (x, y, z, r, hex) => paint(new THREE.TorusGeometry(r, .008, 4, 14, 4.6).translate(x, y, z), hex);
const penjor = (x, z, dir, h = 3.6) => { const pts = [V(x, 0, z), V(x - dir * .04, h * .5, z), V(x + dir * .05, h * .85, z), V(x + dir * .5, h * 1.02, z), V(x + dir * 1.05, h * .9, z)], c = new THREE.CatmullRomCurve3(pts), P_ = [tube(pts, .034, '#c8b468', 30, 7)]; for (let i = 0; i < 17; i++) { const k = .34 + i * .04, p = c.getPoint(k); P_.push(...strips(p, 5, .3 + .1 * hash(i, 5), i + 7), sph(.03, p.x, p.y, p.z, i % 3 ? '#e8dc6a' : '#d8443a', 1, 1, 1, 6, 5)); } const e = c.getPoint(1); P_.push(...strips(e, 12, .7, 90, .12), curl(e.x, e.y - .5, e.z, .09, '#e8dc6a'), curl(e.x, e.y - .68, e.z, .07, '#d8d05a'), sph(.05, e.x, e.y - .02, e.z, '#f0b840')); return P_; };
const garland = (pts, n, r = .045, pal = ['#fdfcf4', '#f0a8b8', '#fdfcf4', '#d8444e', '#f4d870'], seed = 1) => { const c = new THREE.CatmullRomCurve3(pts); return Array.from({ length: n }, (_, i) => { const p = c.getPoint(i / (n - 1)), a = hash(i, seed), b = hash(i, seed + 1); return i % 4 === 3 ? paint(new THREE.SphereGeometry(1, 6, 4).scale(.07, .015, .03).rotateZ(a * 6).translate(p.x + (a - .5) * .08, p.y + (b - .5) * .08, p.z + .01), i % 8 === 3 ? '#4a8a44' : '#6aa850') : paint(new THREE.IcosahedronGeometry(r * (.75 + .5 * a), 0).translate(p.x + (a - .5) * .05, p.y + (b - .5) * .05, p.z + .02 * b), pal[i % pal.length]); }); };
const bouquet = (x, y, z, s = 1, seed = 1, pal = ['#fdfcf4', '#f0a8b8', '#d8444e', '#f4d870']) => Array.from({ length: 34 }, (_, i) => { const y0 = 1 - (i + .5) / 24, a = i * 2.4 + seed, r = Math.sqrt(Math.max(0, 1 - y0 * y0)); return i % 5 === 4 ? paint(new THREE.SphereGeometry(1, 6, 4).scale(.12 * s, .02 * s, .05 * s).rotateZ(y0).rotateY(a).translate(x + Math.cos(a) * r * .26 * s, y + y0 * .24 * s, z + Math.sin(a) * r * .26 * s), '#4a8a44') : paint(new THREE.IcosahedronGeometry(.075 * s * (.8 + .4 * hash(i, seed)), 0).translate(x + Math.cos(a) * r * .22 * s, y + y0 * .22 * s, z + Math.sin(a) * r * .22 * s), pal[i % pal.length]); });
const vase = (x, z, h, seed, y = 0) => [lathe([[0, 0], [.13, 0], [.15, .04], [.06, .1], [.05, h - .12], [.13, h], [0, h]], 14, '#e8c868').translate(x, y, z), ...bouquet(x, y + h + .12, z, 1.1, seed)];
// envelope box: a lidded chest wrapped in ivory and gold with a slot, a bow and an envelope badge
const AMPTX = ctex(400, 280, (c, w, h) => { c.fillStyle = '#fbf3dc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8962e'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#ffffff'; c.strokeStyle = '#b8323e'; c.lineWidth = 9; c.beginPath(); c.roundRect(105, 75, 190, 130, 8); c.fill(); c.stroke(); c.beginPath(); c.moveTo(108, 80); c.lineTo(200, 155); c.lineTo(292, 80); c.stroke(); });
const ABOX = grp(); { const g0 = '#d8a83a', iv = '#fbf3dc'; ABOX.add(merged([rbox(.52, .4, .36, 0, .22, 0, iv, .06), rbox(.57, .07, .41, 0, .035, 0, g0, .3), rbox(.57, .06, .41, 0, .43, 0, g0, .3), rbox(.46, .1, .3, 0, .5, 0, iv, .2), box(.26, .008, .035, 0, .552, 0, '#3a2414'), box(.3, .004, .07, 0, .55, 0, g0), ...[-1, 1].flatMap(s => [cyl(.018, .018, .36, s * .255, .23, .175, g0, 8), sph(.03, s * .255, .44, .175, '#f0c850'), paint(new THREE.TorusGeometry(.05, .016, 5, 12).scale(1.3, .8, .6).rotateZ(s * .5).translate(s * .06, .455, .21), '#c8323e'), paint(new THREE.BoxGeometry(.03, .1, .008).rotateZ(s * .35).translate(s * .03, .39, .213), '#c8323e')]), sph(.024, 0, .455, .22, '#e8505a'), ...garland([V(-.27, .07, .2), V(0, .05, .22), V(.27, .07, .2)], 22, .022, undefined, 4)])); const p = plane(.3, .21, new THREE.MeshStandardMaterial({ map: AMPTX.tex, roughness: .7 })); p.position.set(0, .22, .1825); ABOX.add(p); }
const MATTX = ctex(900, 520, (c, w, h) => { c.fillStyle = '#a8703c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(70,40,16,.25)' : 'rgba(230,180,110,.22)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 12, 4); } c.strokeStyle = '#4a2c14'; c.lineWidth = 22; c.strokeRect(24, 24, w - 48, h - 48); ctr(c, 'WELCOME', w / 2, h / 2 + 12, 190, '#3a2010', 800); });
const DMAT = grp(); { DMAT.add(merged([rbox(1.0, .03, .58, 0, .012, 0, '#8a5a2e', .3)])); const p = plane(.98, .56, new THREE.MeshStandardMaterial({ map: MATTX.tex, roughness: .95 })); p.rotation.x = -Math.PI / 2; p.position.y = .029; DMAT.add(p); }
// envelope in hand, work bag, towel, queue tickets, rice box, guest book and pen, clipboard-free
const envG = [rbox(.2, .125, .01, 0, 0, 0, '#fdfaf0', .2), tube([V(-.098, .06, .007), V(0, -.008, .008), V(.098, .06, .007)], .003, '#c8b48a', 6, 4), sph(.014, 0, -.004, .008, '#c8323e', 1, 1, .4, 10, 6)]; const AENV = grp(); AENV.add(merged(envG));
const BAG = grp(); BAG.add(merged([rbox(.4, .28, .11, 0, -.17, 0, '#7a4a28', .3), rbox(.41, .15, .02, 0, -.12, .056, '#8a5834', .4), box(.05, .05, .012, 0, -.19, .068, '#d8a83a'), tube([V(-.1, -.03, 0), V(-.09, .04, 0), V(.09, .04, 0), V(.1, -.03, 0)], .012, '#5a3418', 14, 6), ...[-1, 1].map(s => box(.02, .28, .112, s * .14, -.17, 0, '#6a3e20'))]));
const TOWEL = grp(DAR.body); TOWEL.add(merged([tube([V(.14, 1.12, .175), V(.155, 1.3, .17), V(.15, 1.46, .11), V(.15, 1.51, 0), V(.15, 1.46, -.12), V(.155, 1.25, -.17)], .001, '#fff', 4, 3), rbox(.15, .34, .03, .15, 1.28, .165, '#3aa0a8', .4), rbox(.15, .045, .16, .15, 1.5, .03, '#3aa0a8', .4), rbox(.15, .3, .03, .15, 1.32, -.16, '#3aa0a8', .4), ...[1.17, 1.2, 1.23].map((y, i) => box(.152, i === 1 ? .02 : .008, .032, .15, y, .165, '#f4f0e4')), ...Array.from({ length: 9 }, (_, i) => box(.006, .03, .012, .085 + i * .016, 1.1, .165, '#f4f0e4'))]));
const tick_ = n => { const tx = ctex(300, 220, (c, w, h) => { c.fillStyle = '#fff6d8'; c.fillRect(0, 0, w, h); c.strokeStyle = '#c8323e'; c.lineWidth = 12; c.strokeRect(12, 12, w - 24, h - 24); ctr(c, n, w / 2, h / 2 + 12, 180, '#c8323e', 260); }); const g = grp(); g.add(merged([box(.24, .176, .006, 0, 0, 0, '#fff6d8')])); const p = plane(.235, .172, new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .8, side: THREE.DoubleSide })); p.position.z = .0045; g.add(p); g.face = p; return g; };
const TK48 = tick_('48'), TK47 = tick_('47');
const NTX = ctex(400, 400, (c, w, h) => { c.fillStyle = '#fdfbf2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8a83a'; c.lineWidth = 9; c.strokeRect(24, 24, w - 48, h - 48); c.fillStyle = '#c8323e'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(200 + s * 34, 170, 46, 62, s * -.6, 0, TAU); c.fill(); } c.fillStyle = '#d8a83a'; c.fillRect(90, 280, 220, 12); c.fillRect(130, 312, 140, 10); });
const NASI = grp(); { NASI.add(merged([rbox(.3, .13, .3, 0, 0, 0, '#fdfbf2', .1), box(.31, .03, .31, 0, .065, 0, '#f0ead8')])); const p = plane(.3, .3, new THREE.MeshStandardMaterial({ map: NTX.tex, roughness: .7 })); p.rotation.x = -Math.PI / 2; p.position.y = .083; NASI.add(p); }
const BOOKTX = ctex(1200, 800, (c, w, h) => { c.fillStyle = '#fbf6e6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,90,40,.12)'; c.fillRect(w / 2 - 26, 0, 52, h); c.strokeStyle = '#b8a880'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40, 190 + i * 110); c.lineTo(w - 40, 190 + i * 110); c.stroke(); } ctr(c, 'NAMA', 320, 110, 92, '#8a2a3a', 480); ctr(c, 'ALAMAT', 880, 110, 92, '#8a2a3a', 480);
  c.strokeStyle = '#3a4a7a'; c.lineWidth = 6; for (let r = 0; r < 3; r++) for (const x0 of [110, 690]) { c.beginPath(); const n = 26 + Math.floor(12 * hash(r, x0)); for (let i = 0; i <= n; i++) { const x = x0 + i * 10, y = 268 + r * 110 + 16 * Math.sin(i * (1.3 + .5 * hash(r, x0 + 1))) * (.5 + .5 * hash(i, r)); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.font = '600 104px Quicksand'; c.fillStyle = '#1d2a6a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Darto', 170, 585); c.fillText('sini', 780, 585); c.strokeStyle = '#1d2a6a'; c.lineWidth = 7; c.beginPath(); c.moveTo(780, 646); c.quadraticCurveTo(870, 630, 965, 648); c.stroke(); });
const BOOK = grp(); { BOOK.add(merged([rbox(.66, .02, .46, 0, .01, 0, '#7a1f2e', .3), box(.62, .03, .42, 0, .03, 0, '#f0e8d0'), box(.62, .031, .004, 0, .03, .21, '#d8ccac')])); const p = plane(.62, .413, new THREE.MeshStandardMaterial({ map: BOOKTX.tex, roughness: .9 })); p.rotation.x = -Math.PI / 2; p.position.y = .0465; BOOK.add(p); BOOK.face = p; }
const PEN = grp(); PEN.add(merged([cyl(.007, .007, .15, 0, .075, 0, '#1d2a6a', 8), paint(new THREE.ConeGeometry(.007, .02, 8).rotateX(Math.PI).translate(0, -.01, 0), '#d8dce0'), box(.004, .05, .004, .009, .12, 0, '#d8dce0')]));
const CAMP = grp(); CAMP.add(merged([rbox(.17, .115, .08, 0, 0, 0, '#1d1f25', .2), rbox(.07, .035, .06, 0, .07, 0, '#1d1f25', .3), paint(new THREE.CylinderGeometry(.045, .05, .09, 18).rotateX(Math.PI / 2).translate(0, 0, .08), '#2a2d35'), paint(new THREE.CylinderGeometry(.036, .036, .006, 18).rotateX(Math.PI / 2).translate(0, 0, .126), '#4a6a9a'), rbox(.09, .06, .05, 0, .125, .0, '#e8ecf0', .2), box(.05, .02, .082, .05, .045, 0, '#c8323e')]));
// es buah: glass bowl, pink syrup, fruit cubes and ice; a jug of the same
const esBowl = (x, y, z, s = 1, seed = 1) => [lathe([[0, 0], [.05, 0], [.04, .015], [.12, .06], [.15, .13], [.14, .13], [0, .1]].map(([a, b]) => [a * s, b * s]), 16, '#d8eef0').translate(x, y, z), cyl(.138 * s, .13 * s, .01, x, y + .118 * s, z, '#e85a78', 16), ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + seed, r = .1 * s * Math.sqrt(hash(i, seed)); return i % 3 === 2 ? sph(.026 * s, x + Math.cos(a) * r, y + .13 * s, z + Math.sin(a) * r, '#5aa84a', 1, 1, 1, 7, 5) : rbox(.042 * s, .042 * s, .042 * s, x + Math.cos(a) * r, y + .13 * s, z + Math.sin(a) * r, ['#ffe08a', '#e8364a', '#ffffff'][i % 3 + (i % 4 === 0 ? 1 : 0)] || '#ffffff', .2); })];
const esJug = (x, y, z, s = 1, seed = 1) => [cyl(.075 * s, .065 * s, .22 * s, x, y + .11 * s, z, '#e84a6c', 14), cyl(.08 * s, .078 * s, .05 * s, x, y + .235 * s, z, '#dcf0f2', 14), ...[0, 1, 2, 3, 4].map(i => rbox(.034 * s, .034 * s, .034 * s, x + .045 * s * Math.cos(i * 1.3 + seed), y + (.05 + .045 * i) * s, z + .06 * s * Math.abs(Math.sin(i * 1.3 + seed)) + .012, ['#ffe08a', '#7ac85a', '#ffffff'][i % 3], .2)), tube([V(x + .075 * s, y + .19 * s, z), V(x + .13 * s, y + .17 * s, z), V(x + .13 * s, y + .08 * s, z), V(x + .07 * s, y + .05 * s, z)], .01 * s, '#dcf0f2', 10, 6)];
const HEN = Array.from({ length: 2 }, (_, i) => { const g = grp(), c = ['#b8602a', '#f0ece0'][i], d = ['#7a3a1a', '#d0c8b4'][i]; g.add(merged([sph(.085, 0, .17, 0, c, .85, .9, 1.25, 10, 8), ...Array.from({ length: 5 }, (_, k) => paint(new THREE.ConeGeometry(.02, .13, 4).rotateX(-1.0).translate((k - 2) * .016, .24, -.1), k % 2 ? d : '#2a3a34')), ...[-1, 1].map(s => sph(.05, s * .065, .175, -.01, d, .35, .75, 1.2, 8, 6)), ...[-1, 1].flatMap(s => [cyl(.007, .007, .1, s * .03, .05, 0, '#e8a030', 5), box(.035, .006, .05, s * .03, .004, .01, '#e8a030')])]));
  const h = g.head = grp(g); h.position.set(0, .22, .075); h.add(merged([cyl(.03, .045, .08, 0, .02, 0, c, 8), sph(.034, 0, .075, .01, c), paint(new THREE.ConeGeometry(.012, .035, 5).rotateX(Math.PI / 2).translate(0, .072, .055), '#e8a030'), ...[0, 1, 2].map(k => sph(.012, 0, .108, .025 - k * .018, '#d8302a', .5, 1.2, 1, 6, 4)), sph(.01, 0, .045, .042, '#d8302a', .6, 1.3, .6, 6, 4), ...[-1, 1].map(s => sph(.006, s * .03, .08, .024, '#15100e'))])); g.scale.setScalar(1.25); return g; });const SPEEDTX = ctex(256, 160, (c, w, h, k) => { const on = k === 'on'; c.fillStyle = on ? '#0c1a26' : '#0a0c10'; c.fillRect(0, 0, w, h); c.strokeStyle = on ? '#8ae0ff' : '#4a525c'; c.lineWidth = 7; c.beginPath(); c.arc(128, 104, 74, Math.PI * .95, Math.PI * 2.05); c.stroke();
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8); c.lineWidth = 4; c.beginPath(); c.moveTo(128 + Math.cos(a) * 60, 104 + Math.sin(a) * 60); c.lineTo(128 + Math.cos(a) * 70, 104 + Math.sin(a) * 70); c.stroke(); }
  const a = Math.PI * (on ? 1.12 : 1.0); c.strokeStyle = '#ff5a3a'; c.lineWidth = 6; c.beginPath(); c.moveTo(128, 104); c.lineTo(128 + Math.cos(a) * 58, 104 + Math.sin(a) * 58); c.stroke(); c.fillStyle = '#d8dce2'; c.beginPath(); c.arc(128, 104, 9, 0, TAU); c.fill();
  if (on) { c.fillStyle = '#5aff8a'; c.beginPath(); c.arc(34, 134, 9, 0, TAU); c.fill(); c.fillStyle = '#ffb030'; c.beginPath(); c.arc(222, 134, 9, 0, TAU); c.fill(); c.fillStyle = '#8ae0ff'; for (let i = 0; i < 5; i++) c.fillRect(96 + i * 14, 128, 10, 14); } });
const PLATTX = ctex(300, 110, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1a1a1a'; c.lineWidth = 6; c.strokeRect(7, 7, w - 14, h - 14); ctr(c, 'P 2000 RIT', w / 2, h / 2 + 4, 56, '#1a1a1a', 260); });
const HEADM = new THREE.MeshBasicMaterial({ color: '#e8f0ff', toneMapped: false }), TAILM = new THREE.MeshBasicMaterial({ color: '#8a1010', toneMapped: false });
function scooter(B = '#d8322e', A = '#f4f2ec') {
  const g = grp(), K = '#1e2026', D = shade(B, .78), MT = '#9aa0a8', wheel = (z, par) => { const w = grp(par); w.position.set(0, .28, z);
    w.add(merged([paint(new THREE.TorusGeometry(.228, .05, 9, 30).rotateY(Math.PI / 2), '#17181c'), ...Array.from({ length: 30 }, (_, i) => paint(new THREE.BoxGeometry(.05, .008, .012).translate(0, .277, 0).rotateX(i * TAU / 30), '#0e0f12')), paint(new THREE.TorusGeometry(.18, .014, 6, 28).rotateY(Math.PI / 2), MT),
      ...Array.from({ length: 5 }, (_, i) => paint(new THREE.BoxGeometry(.028, .17, .034).translate(0, .095, 0).rotateX(i * TAU / 5), MT)), cyl(.04, .04, .09, 0, 0, 0, '#6a7078', 12).rotateZ(Math.PI / 2), paint(new THREE.CylinderGeometry(.095, .095, .006, 20).rotateZ(Math.PI / 2).translate(.047, 0, 0), '#c8ccd2'), ...Array.from({ length: 8 }, (_, i) => paint(new THREE.CylinderGeometry(.01, .01, .009, 6).rotateZ(Math.PI / 2).translate(.047, .068, 0).rotateX(i * TAU / 8), '#2a2d34'))])); return w; };
  g.wb = wheel(-.62, g);
  g.add(merged([
    ext([[-.98, .7], [-.93, .8], [-.6, .815], [-.12, .755], [.13, .72], [.17, .4], [.06, .31], [-.2, .33], [-.36, .47], [-.6, .59], [-.85, .63]], .27, B, .045),       // rear body
    ext([[-.9, .69], [-.86, .755], [-.55, .765], [-.1, .7], [-.2, .62], [-.55, .66]], .3, A, .02),                                                                  // side stripe panels
    ext([[-.94, .64], [-.6, .6], [-.38, .48], [-.4, .43], [-.62, .54], [-.93, .59]], .2, K, .02),                                                                 // inner fender
    ext([[.06, .305], [.52, .285], [.6, .33], [.56, .39], [.1, .375]], .33, K, .02), ...[0, 1, 2, 3, 4].map(i => box(.26, .006, .02, 0, .394 - .002 * i, .14 + i * .085, '#3a3d46')),   // floorboard + rubber ribs
    ext([[.5, .31], [.62, .3], [.74, .56], [.72, .78], [.62, .98], [.53, .99], [.58, .74], [.56, .5]], .4, B, .05),                                               // leg shield
    ext([[.5, .42], [.55, .4], [.57, .74], [.52, .95], [.47, .94], [.51, .72]], .33, '#3d4250', .025),                                                                   // inner panel
    ext([[.66, .56], [.76, .57], [.75, .8], [.67, .92]], .16, A, .03), rbox(.09, .035, .02, 0, .78, .77, D, .3),                                                  // front beak
    ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.036, 8, 6).scale(1.3, .7, .6).translate(s * .145, .79, .705), '#ffa23a')),                               // front indicators
    ext([[-.84, .815], [-.86, .885], [-.76, .92], [-.48, .905], [-.36, .865], [-.02, .845], [.1, .81], [.1, .755], [-.3, .775], [-.6, .81]], .285, '#24262d', .045),   // seat
    tube([V(-.147, .86, -.8), V(-.147, .85, -.45), V(-.145, .815, -.1)], .004, '#6a6e78', 12, 4), tube([V(.147, .86, -.8), V(.147, .85, -.45), V(.145, .815, -.1)], .004, '#6a6e78', 12, 4),
    tube([V(-.13, .83, -.68), V(-.15, .87, -.9), V(-.1, .885, -1.02), V(.1, .885, -1.02), V(.15, .87, -.9), V(.13, .83, -.68)], .016, MT, 30, 7),                // grab rail
    rbox(.17, .06, .05, 0, .74, -.975, '#c41a1a', .35), rbox(.045, .04, .04, -.115, .7, -.96, '#ffa23a', .4), rbox(.045, .04, .04, .115, .7, -.96, '#ffa23a', .4), ext([[-.96, .66], [-1.05, .47], [-1.02, .46], [-.92, .62]], .16, K, .01),   // tail light, mudguard
    rbox(.2, .2, .32, .02, .33, -.3, '#5a5f68', .15), ...[0, 1, 2, 3, 4].map(i => box(.215, .012, .16, .02, .27 + i * .035, -.2, '#7a808a')), rbox(.09, .13, .56, .13, .3, -.42, '#3a3d46', .3), cyl(.075, .075, .1, .135, .3, -.2, '#4a4e58', 14).rotateZ(0),   // engine, transmission
    ...[-1, 1].map(s => bar(V(s * .115, .32, -.62), V(s * .115, .66, -.55), .012, MT)), ...[0, 1, 2, 3, 4, 5].flatMap(i => [-1, 1].map(s => tor(.026, .006, s * .115, .4 + i * .035, -.604 + i * .008, '#c8302a', Math.PI / 2, 10))),   // shocks
    paint(new THREE.CylinderGeometry(.05, .058, .44, 12).rotateX(Math.PI / 2 - .1).translate(-.15, .31, -.62), '#4a4e58'), paint(new THREE.CylinderGeometry(.026, .026, .05, 10).rotateX(Math.PI / 2 - .1).translate(-.15, .335, -.86), '#15161a'), rbox(.012, .07, .26, -.205, .32, -.6, '#b8bcc4', .3), tube([V(-.05, .25, -.18), V(-.12, .2, -.25), V(-.15, .28, -.42)], .018, '#6a6e78', 10, 6),   // exhaust
    bar(V(.12, .24, -.1), V(.24, .015, .02), .011, K), rbox(.05, .01, .06, .25, .006, .03, K, .3), ...[-1, 1].map(s => bar(V(s * .1, .28, -.25), V(s * .16, .3, -.28), .012, K)),   // kickstand
  ]));
  const pl_ = plane(.2, .073, new THREE.MeshStandardMaterial({ map: PLATTX.tex, roughness: .5 })); pl_.position.set(0, .575, -1.035); pl_.rotation.set(-.35, Math.PI, 0); pl_.rotation.order = 'YXZ'; g.add(pl_);
  const st = grp(g); g.steer = st; st.position.set(0, 0, .6); g.wf = wheel(.1, st);
  st.add(merged([...[-1, 1].flatMap(s => [bar(V(s * .062, .28, .1), V(s * .062, .62, -.0), .017, MT), bar(V(s * .062, .3, .095), V(s * .062, .44, .055), .023, K)]),
    paint(new THREE.CylinderGeometry(.325, .325, .115, 18, 1, true, -.75, 2.2).rotateZ(Math.PI / 2).rotateX(0).translate(0, .28, .1), B),                         // front mudguard
    bar(V(0, .6, .0), V(0, 1.02, -.1), .02, K),
    ext([[-.17, .99], [-.02, .93], [.07, .98], [.065, 1.07], [-.02, 1.13], [-.16, 1.1]], .27, B, .04), rbox(.17, .03, .1, 0, 1.115, -.1, K, .4),                    // head cowl
    tube([V(-.36, 1.05, -.2), V(-.2, 1.07, -.13), V(0, 1.06, -.09), V(.2, 1.07, -.13), V(.36, 1.05, -.2)], .013, MT, 24, 7),
    ...[-1, 1].flatMap(s => [paint(new THREE.CylinderGeometry(.021, .021, .12, 10).rotateZ(Math.PI / 2).rotateY(s * .42).translate(s * .33, 1.053, -.188), K), ...[0, 1, 2, 3].map(i => paint(new THREE.TorusGeometry(.021, .003, 4, 10).rotateY(Math.PI / 2 + s * .42).translate(s * (.29 + i * .025), 1.057 - i * .002, -.17 - i * .012), '#33363f')),
      rbox(.05, .035, .045, s * .245, 1.068, -.145, K, .3), tube([V(s * .24, 1.06, -.12), V(s * .3, 1.05, -.13), V(s * .38, 1.04, -.165)], .006, MT, 10, 5), box(.012, .008, .012, s * .235, 1.088, -.16, s > 0 ? '#ffc83a' : '#e03a2a'),
      tube([V(s * .2, 1.08, -.12), V(s * .22, 1.2, -.1), V(s * .27, 1.27, -.11)], .006, K, 10, 5), paint(new THREE.CylinderGeometry(.062, .055, .018, 14).scale(1.25, 1, .75).rotateX(Math.PI / 2).translate(s * .29, 1.31, -.115), K), paint(new THREE.CylinderGeometry(.054, .054, .004, 14).scale(1.25, 1, .75).rotateX(Math.PI / 2).translate(s * .29, 1.31, -.126), '#a8c8e0')]),
    tube([V(.22, 1.05, -.12), V(.12, .98, -.0), V(.05, .8, .03)], .005, K, 10, 4), tube([V(-.22, 1.05, -.12), V(-.12, .97, .0), V(-.05, .78, .03)], .005, K, 10, 4)]));
  const hl = mesh(new THREE.SphereGeometry(.07, 14, 8).scale(1.35, .62, .45), HEADM.clone(), false); hl.position.set(0, 1.015, .072); st.add(hl); g.lamp = hl;
  const tl = plane(.13, .035, TAILM.clone()); tl.position.set(0, .745, -1.003); tl.rotation.y = Math.PI; g.add(tl); g.tail = tl;
  st.add(merged([rbox(.19, .05, .125, 0, 0, 0, K, .35).rotateX(-.5).translate(0, 1.175, -.09)]));
  const sp = plane(.165, .103, new THREE.MeshBasicMaterial({ map: SPEEDTX.tex, toneMapped: false })); { const n = V(0, Math.cos(.5), -Math.sin(.5)), up = V(0, Math.sin(.5), Math.cos(.5)); sp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), up, n)); sp.position.set(0, 1.175, -.09).addScaledVector(n, .027); } st.add(sp);
  // ignition: chrome barrel in the inner panel, key with a plastic head and a keychain
  const ig = grp(g); ig.position.set(-.1, .835, .466); ig.rotation.set(-.12, 0, 0); g.ign = ig;
  ig.add(merged([paint(new THREE.CylinderGeometry(.032, .036, .02, 20).rotateX(Math.PI / 2), '#2a2d34'), paint(new THREE.CylinderGeometry(.023, .025, .026, 20).rotateX(Math.PI / 2).translate(0, 0, -.004), '#d0d4da'), ...[0, 1, 2].map(i => paint(new THREE.BoxGeometry(.004, .008, .004).translate(0, .039, -.004).rotateZ(.7 - i * .7), ['#e03a2a', '#f0f0f0', '#5ad070'][i]))], VCM));
  const ky = grp(ig); g.key = ky; ky.add(merged([box(.003, .012, .03, 0, 0, -.026, '#d8dce2'), rbox(.009, .034, .034, 0, 0, -.054, '#1d1f24', .3), box(.0095, .012, .012, 0, 0, -.056, '#d8322e'), tor(.01, .0016, 0, -.004, -.076, '#d8dce2', 0, 14).rotateY(0)]));
  const kc = grp(ig); g.chain = kc; kc.position.set(0, -.004, -.078); kc.add(merged([...[0, 1, 2].map(i => tor(.0055, .0014, 0, -.012 - i * .01, 0, '#d8dce2', 0, 10)), rbox(.03, .042, .01, 0, -.064, 0, '#ffc83a', .3), sph(.007, -.006, -.058, -.006, '#1d1f24'), sph(.007, .006, -.058, -.006, '#1d1f24'), box(.014, .003, .003, 0, -.072, -.006, '#c8302a')]));
  g.visible = false; return g;
}
const MOTO = scooter("#b8323e");
// —————————————————— countryside helpers ——————————————————
const BLADE = (() => { const P_ = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, l = .32 + .14 * hash(i, 1); P_.push(paint(new THREE.ConeGeometry(.013, l, 3).translate(0, l / 2, 0).rotateX(.18 + .22 * hash(i, 2)).rotateY(a), '#ffffff')); } return mergeGeometries(P_); })();
const RICEM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 });
// rice paddies: flooded plots with bunds and rows of tufts
function paddies(par, x0, z0, nx, nz, pw, pd, seed = 1, step = .3, ripe = .3) { const B = [], pts = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + i * pw, z = z0 - j * pd, r = hash(i * 7 + j, seed) < ripe; B.push(box(pw - .3, .04, pd - .3, x, .0, z, r ? '#a8904a' : '#6a9a5a'), box(pw, .16, .3, x, .03, z + pd / 2, '#7a8a48'), box(.3, .16, pd, x + pw / 2, .031, z, '#728244'));
    for (let a = -pw / 2 + .32; a < pw / 2 - .3; a += step) for (let b = -pd / 2 + .32; b < pd / 2 - .3; b += step) pts.push([x + a + .08 * hash(a * 31, b * 17 + i), z + b + .08 * hash(b * 13, a * 7 + j), r]); }
  par.add(merged(B)); const m = new THREE.InstancedMesh(BLADE, RICEM, pts.length), d = new THREE.Object3D(), c = new THREE.Color(); pts.forEach(([x, z, r], i) => { d.position.set(x, .02, z); d.rotation.y = i; d.scale.setScalar(.85 + .4 * hash(i, 3)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(r ? ['#d8b84a', '#c8a43e', '#e0c45a'][i % 3] : ['#6ab04a', '#58a044', '#7cbc52'][i % 3])); }); m.receiveShadow = true; par.add(m); return m; }
const palm = (x, z, h = 6, s = 1) => { const lean = (hash(x, z) - .5) * 1.4, P_ = [tube([V(x, 0, z), V(x + lean * .3, h * .4, z), V(x + lean, h, z)], .13 * s, '#8a7050', 12, 7), ...Array.from({ length: 9 }, (_, i) => tor(.135 * s, .016, x + lean * Math.pow((i + 1) / 10, 1.6), h * (i + 1) / 10.2, z, '#6f5a40', Math.PI / 2, 10))]; for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + x, L = 2.1 * s, pt = k => V(x + lean + Math.cos(a) * L * k, h + .55 * Math.sin(k * 2.2) - 1.35 * k * k, z + Math.sin(a) * L * k); P_.push(tube([pt(0), pt(.35), pt(.7), pt(1)], .022, '#6a8a3a', 8, 4)); for (let k = .16; k < 1; k += .09) for (const sd of [-1, 1]) { const p = pt(k), l = .55 * s * (1.05 - k * .7); P_.push(paint(new THREE.ConeGeometry(.035, l, 3).scale(1, 1, .3).translate(0, l / 2, 0).rotateZ(-1.35).rotateX(.25 * sd).rotateY(-a - sd * 1.05).rotateX(0).translate(p.x, p.y - .03, p.z), ['#4a8a3a', '#5a9a44', '#3f7a34'][Math.floor(hash(i, k * 9) * 3)])); } }
  for (let i = 0; i < 5; i++) P_.push(sph(.13 * s, x + lean + Math.cos(i * 1.3) * .2, h - .16, z + Math.sin(i * 1.3) * .2, i % 2 ? '#7a9a3a' : '#a8783a')); return P_; };
const banana = (x, z, s = 1) => { const P_ = [cyl(.09 * s, .13 * s, 1.5 * s, x, .75 * s, z, '#9aa860', 9)]; for (let i = 0; i < 8; i++) { const a = i * 2.4 + x, g = new THREE.PlaneGeometry(.42 * s, 1.7 * s, 4, 9), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getY(k) / (1.7 * s) + .5), w = p.getX(k) * (Math.sin(Math.PI * Math.min(1, u * .92 + .08)) ** .6); p.setXYZ(k, w, 1.4 * s + (.75 * Math.sin(u * 2) - .7 * u * u * u) * s * (.8 + .4 * hash(i, 4)), u * 1.35 * s + Math.abs(w) * .0); } g.computeVertexNormals(); const f = paint(g.rotateY(a).translate(x, 0, z), ['#5aa044', '#4c9040', '#6cb04e'][i % 3]); P_.push(f, (() => { const b = f.clone(), q = b.attributes.position; for (let k = 0; k < q.count; k += 3) { const X = [q.getX(k), q.getY(k), q.getZ(k)]; q.setXYZ(k, q.getX(k + 1), q.getY(k + 1), q.getZ(k + 1)); q.setXYZ(k + 1, ...X); } b.computeVertexNormals(); return b; })()); } return P_; };
const mountains = (x0, z, n, seed, hexs, H_ = 22) => Array.from({ length: n }, (_, i) => { const h = H_ * (.6 + .6 * hash(i, seed)), g = new THREE.ConeGeometry(h * 1.35, h, 9, 5), p = g.attributes.position, Q = k => (k % 10 % 9) + 10 * Math.floor(k / 10); for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < h * .48) p.setXYZ(k, p.getX(k) * (1 + .22 * (hash(Q(k), i) - .5)), y + (hash(Q(k), i + 3) - .5) * h * .08, p.getZ(k) * (1 + .2 * (hash(Q(k), i + 5) - .5))); } return paint(g.translate(x0 + (i - n / 2) * H_ * 1.35 + 9 * hash(i, 9), h / 2 - 1, z - 14 * hash(i, 8)), hexs[i % hexs.length]); });
// gabled tile roof: overlapping rows with a wavy tile edge
const tileRoof = (x, y, z, w, d, rise, hex) => { const P_ = [], n = 9; for (const s of [-1, 1]) for (let r = 0; r < n; r++) { const u = (r + .5) / n, sl = Math.atan2(rise, d / 2); for (let i = 0; i < Math.round(w / .32); i++) P_.push(paint(new THREE.CylinderGeometry(.1, .11, d / 2 / Math.cos(sl) / n * 1.18, 5, 1, true, -1.6, 3.2).scale(1.62, 1, .55).rotateX(Math.PI / 2).translate(x - w / 2 + .16 + i * .32, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(s * (sl + .03)).setPosition(0, y + rise * (1 - u), z + s * d / 2 * u)), ['', ''][0] || shade(hex, .86 + .24 * hash(i + r * 40, 6)))); }
  P_.push(...[-1, 1].map(s => paint(new THREE.BoxGeometry(w, .05, d / 2 / Math.cos(Math.atan2(rise, d / 2))).rotateX(s * Math.atan2(rise, d / 2)).translate(x, y + rise / 2 - .06, z + s * d / 4), shade(hex, .6))), cyl(.1, .1, w + .1, 0, 0, 0, shade(hex, .8), 8).rotateZ(Math.PI / 2).translate(x, y + rise + .02, z)); return P_; };
const gable = (x, y, z, d, rise, hex, t = .12) => ext([[-d / 2, 0], [0, rise], [d / 2, 0]], t, hex, 0).translate(x, y, z);
// —————————————————— DS (x 0): the alley and Pak Darto's house ——————————————————
const DS = set('ds'); const DTENT = grp(DS), DCAN = grp(DTENT), DDEC = grp(DS), DQ = grp(DS), DBUF = grp(DS), DBR = grp(DS);
const PAPERTX = ctex(520, 360, (c, w, h) => { c.fillStyle = '#fffdf2'; c.fillRect(0, 0, w, h); ctr(c, 'TOILET', w / 2, 130, 140, '#c8323e', 460); c.strokeStyle = '#1d2330'; c.lineWidth = 24; c.lineCap = 'round'; c.beginPath(); c.moveTo(390, 262); c.lineTo(140, 262); c.moveTo(200, 212); c.lineTo(136, 262); c.lineTo(200, 312); c.stroke(); });
function house(x, z, w, h, wall, low, roof, o = {}) { const P_ = [box(w, h, 4, x, h / 2, z - 2, wall), box(w + .02, .9, 4.02, x, .45, z - 2, low), box(w + .05, .06, 4.06, x, .92, z - 2, '#f4f0e4'), ...tileRoof(x, h, z - 1.8, w + .7, 5.6, 1.4, roof), gable(x - w / 2, h, z - 1.8, 5.2, 1.3, wall), gable(x + w / 2, h, z - 1.8, 5.2, 1.3, wall)];
  const dx = x + (o.flip ? 1 : -1) * w * .22, wx = x - (o.flip ? 1 : -1) * w * .2; P_.push(box(1.05, 2.15, .08, dx, 1.08, z + .02, '#e8e2d2'), box(.9, 2.05, .1, dx, 1.03, z + .03, o.door || '#5a3a26'), box(.32, .7, .02, dx - .2, 1.45, z + .085, shade(o.door || '#5a3a26', 1.3)), box(.32, .7, .02, dx + .2, 1.45, z + .085, shade(o.door || '#5a3a26', 1.3)), sph(.03, dx + .36, 1.0, z + .1, '#d8b050'),
    box(1.6, 1.2, .1, wx, 1.6, z + .02, '#f4f0e4'), box(1.44, 1.04, .1, wx, 1.6, z + .03, '#6a8a9a'), box(.05, 1.1, .12, wx, 1.6, z + .04, '#f4f0e4'), ...Array.from({ length: 7 }, (_, i) => box(.018, 1.04, .02, wx - .62 + i * .207, 1.6, z + .1, '#3a3f48')), box(1.44, .018, .02, wx, 1.6, z + .1, '#3a3f48'), box(1.8, .06, .5, wx, 2.35, z + .24, roof)); return P_; }
const potted = (x, y, z, s, seed) => plant(x, y, z, s, ['#b8643a', '#e6e0d0', '#5a7a8a'][seed % 3], seed);
{ const P_ = [box(80, .1, 60, 0, -.08, -18, '#a89878'), box(60, .06, 3.6, 0, -.02, 2.0, '#b0a89a'), box(60, .1, .3, 0, .0, 4.0, '#8a8478'), box(60, .05, 8, 0, -.04, 8, '#a08e6e')];
  for (let r = 0; r < 7; r++) for (let i = 0; i < 74; i++) P_.push(box(.485, .02, .485, -18.4 + i * .5 + (r % 2) * .25, .018, .45 + r * .5, ['#c4bcac', '#b6ad9c', '#ccc4b4', '#b89a86'][Math.floor(hash(i * 7 + r, 3) * 4)]));
  // the house: plinth and tiled terrace, walls with green wainscot tiles, door, barred window, posts, tiled roof
  P_.push(box(7.2, .2, 7, 0, .1, -5, '#c8bfae'), ...Array.from({ length: 16 }, (_, i) => Array.from({ length: 6 }, (_, j) => box(.415, .012, .405, -3.15 + i * .42, .205, -3.78 + j * .415, (i + j) % 2 ? '#d8a890' : '#e8dcc8'))).flat(), box(7.2, .1, .3, 0, .06, -1.36, '#b0a694'));
  const W_ = '#f4e6c4', G_ = '#5a9a86'; P_.push(box(2.05, 3, .18, -2.475, 1.7, -4.05, W_), box(.75, 3, .18, .025, 1.7, -4.05, W_), box(1.1, .75, .18, -.9, 2.82, -4.05, W_), box(2.1, .8, .18, 1.45, .6, -4.05, W_), box(2.1, 1.05, .18, 1.45, 2.67, -4.05, W_), box(1.0, 3, .18, 3.0, 1.7, -4.05, W_), ...[-1, 1].map(s => box(.18, 3, 5, s * 3.5, 1.7, -6.5, '#e8d8b2')), box(7.2, .1, 5, 0, 3.2, -6.5, '#e8d8b2'));
  for (const [a, b] of [[-3.5, -1.45], [-.35, .4], [.4, 2.5], [2.5, 3.5]]) { const n = Math.max(1, Math.round((b - a) / .26)), h = 3; for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) P_.push(box((b - a) / n - .012, .246, .02, a + (i + .5) * (b - a) / n, .335 + j * .258, -3.95, hash(i + j * 9, a + 9) > .3 ? G_ : '#4f8a78')); P_.push(box(b - a, .04, .04, (a + b) / 2, .985, -3.945, '#f4f0e4')); }
  P_.push(box(.1, 2.3, .26, -1.5, 1.33, -4.02, '#6a4226'), box(.1, 2.3, .26, -.3, 1.33, -4.02, '#6a4226'), box(1.3, .1, .26, -.9, 2.48, -4.02, '#6a4226'), ...[-1, 1].flatMap(s => [box(.1, 1.4, .24, 1.45 + s * 1.05, 1.62, -4.0, '#f8f4ea')]), box(2.2, .1, .3, 1.45, .96, -3.96, '#f8f4ea'), box(2.2, .1, .24, 1.45, 2.3, -4.0, '#f8f4ea'), box(.05, 1.3, .1, 1.45, 1.63, -4.0, '#f8f4ea'), ...Array.from({ length: 11 }, (_, i) => box(.016, 1.28, .016, .52 + i * .186, 1.63, -3.9, '#3a4a5a')), ...[1.3, 1.96].map(y => box(2.0, .016, .016, 1.45, y, -3.9, '#3a4a5a')), ...[0, 1, 2, 3, 4].map(i => tor(.075, .008, .7 + i * .375, 1.63, -3.9, '#3a4a5a', 0, 14)));
  for (const x of [-3.35, 3.35]) P_.push(box(.26, .5, .26, x, .45, -1.65, G_), box(.3, .05, .3, x, .72, -1.65, '#f4f0e4'), box(.18, 2.4, .18, x, 1.9, -1.65, '#f8f4ea'), box(.28, .08, .28, x, 3.02, -1.65, '#f4f0e4')); P_.push(box(7.1, .18, .16, 0, 3.14, -1.65, '#f8f4ea'), ...tileRoof(0, 3.2, -4.0, 8.0, 5.9, 1.55, '#b8563a'), gable(-3.5, 3.2, -4.0, 5.6, 1.45, W_), gable(3.5, 3.2, -4.0, 5.6, 1.45, W_), box(8.1, .12, .06, 0, 3.15, -1.02, '#f4f0e4'), box(7.1, .04, 2.4, 0, 3.12, -2.8, '#f4ecd8'));
  P_.push(cyl(.02, .02, .2, .02, 3.0, -2.8, '#8a8f98', 6), sph(.1, .02, 2.86, -2.8, '#fff2c8'), rbox(.3, .42, .1, -2.4, 2.1, -3.92, '#d8dce0', .1), cyl(.08, .08, .02, 0, 0, 0, '#5a6a7a', 14).rotateX(Math.PI / 2).translate(-2.4, 2.18, -3.86), box(.26, .16, .02, .02, 1.95, -3.94, '#2a5a8a'), box(.18, .02, .01, .02, 1.95, -3.925, '#fff'));
  // low front fence with a gateway
  for (const [a, b] of [[-3.6, -1.75], [-.05, 3.6]]) { P_.push(box(b - a, .5, .14, (a + b) / 2, .25, .1, W_), box(b - a + .06, .06, .2, (a + b) / 2, .53, .1, '#5a9a86')); const n = Math.round((b - a) / .2); for (let i = 0; i <= n; i++) P_.push(box(.022, .5, .022, a + (b - a) * i / n, .8, .1, '#3a4a5a')); P_.push(box(b - a, .03, .03, (a + b) / 2, 1.03, .1, '#3a4a5a')); }
  for (const x of [-1.7, -.1]) P_.push(box(.26, 1.25, .26, x, .62, .1, G_), box(.34, .08, .34, x, 1.28, .1, '#f4f0e4'), ...potted(x, 1.32, .1, .4, x > -1 ? 2 : 1)); P_.push(...potted(-3.0, .2, -1.9, .85, 1), ...potted(3.0, .2, -2.1, .95, 4), ...potted(2.4, 0, -.5, .7, 3), ...potted(-2.7, 0, -.6, .75, 6), ...banana(-4.6, -1.4, 1.1), box(6.9, .03, 1.5, 0, .0, -.65, '#b89a78'));
  // neighbours, a second row of roofs, water towers, a power pole with cables, laundry, palms
  // the near side of the alley: a kerb garden with grass, flowers and pots so the static shot has a foreground
  for (let i = 0; i < 90; i++) { const x = -5 + 10 * hash(i, 201), z = 4.7 + 2.6 * hash(i, 202), s = .5 + .6 * hash(i, 203); for (let k = 0; k < 5; k++) P_.push(paint(new THREE.ConeGeometry(.02, .3 * s, 4).translate(0, .15 * s, 0).rotateZ((k - 2) * .24).rotateY(k * 1.7 + i).translate(x, 0, z), ['#5a9a3c', '#74b048', '#4a8636'][(i + k) % 3])); if (i % 4 === 0) P_.push(sph(.045, x, .3 * s + .03, z, ['#f0c040', '#e85a7a', '#ffffff'][i % 3], 1, .6, 1, 7, 5)); }
  P_.push(box(14, .06, 3.2, 0, -.03, 5.9, '#7a8a4a'), ...[-1.75, -1.05, 1.15, 1.8].flatMap((x, i) => potted(x, 0, 4.55 + .12 * (i % 2), .62, i)));
  P_.push(...house(-8.3, -2.6, 6, 3.1, '#d8e2d4', '#7a9ab0', '#a04a34', { door: '#3a6a5a' }), ...house(8.5, -2.6, 6.2, 3.3, '#f0c8a8', '#b0705a', '#8a4a3a', { flip: 1, door: '#6a3a2a' }), ...house(-15.5, -2.2, 6.4, 3.0, '#e8d49a', '#9a7a4a', '#b0603c', { flip: 1 }), ...house(15.8, -2.2, 6.4, 3.2, '#c4d0e4', '#5a6a8a', '#94442e', {}), ...[[-12, -13], [-4, -14], [4.5, -13.5], [12.5, -14.5], [20, -12], [-20, -12]].flatMap(([x, z], i) => [box(6.4, 5.4, 4, x, 2.7, z, ['#d8c4a0', '#b8c8c4', '#d8b0a0', '#c8c0d0'][i % 4]), ...tileRoof(x, 5.4, z, 7.2, 5, 1.3, ['#a8543a', '#8a4434'][i % 2]), ...[-1.6, 1.4].map(d => box(1.2, 1.1, .1, x + d, 4.0, z + 2.02, i % 2 ? '#ffe0a0' : '#7a98a8'))]));
  for (const [x, z] of [[5.6, -7.5], [-5.8, -9]]) P_.push(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => bar(V(x + a * .5, 0, z + b * .5), V(x + a * .4, 4.9, z + b * .4), .05, '#7a8088')), box(1.3, .08, 1.3, x, 4.9, z, '#8a8f98'), cyl(.58, .62, 1.3, x, 5.6, z, '#f0913a', 18), cyl(.3, .58, .2, x, 6.34, z, '#d87a2a', 18), ...[5.2, 5.6, 6.0].map(y => tor(.62, .025, x, y, z, '#d87a2a', Math.PI / 2, 20)));
  P_.push(cyl(.1, .15, 7.4, 5.0, 3.7, .2, '#8a8478', 9), box(1.5, .09, .09, 5.0, 6.9, .2, '#5a4a3c'), cyl(.18, .18, .5, 5.25, 6.0, .2, '#7a8088', 12)); for (const d of [-.6, -.2, .2, .6]) P_.push(cyl(.03, .045, .12, 5.0 + d, 7.0, .2, '#e8e0d0', 6), tube([V(5.0 + d, 7.05, .2), V(-6, 5.9 + d * .3, .6), V(-19, 7.05, .2)], .012, '#22242a', 24, 4), tube([V(5.0 + d, 7.05, .2), V(12, 6.2 + d * .2, .5), V(22, 7.05, .2)], .012, '#22242a', 16, 4)); P_.push(tube([V(5.0, 6.6, .2), V(4.2, 4.6, -.6), V(3.4, 3.4, -1.2)], .01, '#22242a', 12, 4));
  P_.push(tube([V(-11, 2.4, -.6), V(-8.3, 2.2, -.6), V(-5.6, 2.4, -.6)], .008, '#e8e4d8', 14, 4), ...[[-10.2, '#e85a6a'], [-9.4, '#f4f0e4'], [-8.5, '#4a8ac0'], [-7.6, '#f0c040'], [-6.7, '#6ab07a']].map(([x, c], i) => wavyPlane(.6, .8, 2, .03, c, 8, 5).translate(x, 2.24 + .03 * (i % 2), -.6)), ...[-11, -5.6].map(x => cyl(.03, .04, 2.5, x, 1.25, -.6, '#8a8f98', 6)));
  P_.push(...palm(-6.5, -9.5, 8.2, 1.1), ...palm(10.8, -9.5, 9, 1.1), ...palm(-18, -8, 7.5), ...palm(1.8, -17, 10, 1.2)); DS.add(merged(P_));
  // inside the doorway: a dim hall; window glass and curtains
  DS.add(merged([box(1.6, 2.7, .05, -.9, 1.5, -5.2, '#c8a878'), box(1.7, .05, 1.3, -.9, 2.6, -4.65, '#8a6a4a'), box(1.6, .04, 1.2, -.9, .2, -4.6, '#b08a60'), ...[-1.5, -.3].map(x => box(.05, 2.3, 1.2, x, 1.35, -4.6, '#d8bc8a')), box(2, 1.25, .04, 1.45, 1.63, -4.12, '#46586a'), ...[-1, 1].map(s => wavyPlane(.62, 1.22, 4, .03, '#e8b0a0', 18, 4).translate(1.45 + s * .68, 2.25, -4.06)), box(.5, 2.15, .05, 0, 0, 0, '#7a4a2a').translate(.25, 1.28, 0).rotateY(1.25).translate(-1.42, 0, -4.1)])); }
MOTO.visible = true; DS.add(MOTO); MOTO.position.set(3.05, 0, -.62); MOTO.rotation.y = -1.2; MOTO.scale.setScalar(1.0); MOTO.steer.rotation.y = .4;
// day by day: chairs, then the marquee, then everything else
const ry = (i, k = .25) => (hash(i, 77) - .5) * k;
const C1 = [chairs([...[0, 1, 2, 3, 4].map(i => [.5 + i * .56, .2, -2.95, ry(i)]), ...[0, 1, 2, 3, 4].map(i => [.5 + i * .56, .2, -2.2, ry(i + 5)]), [-2.6, .2, -2.95, .2], [-2.0, .2, -3.0, .1]], 'r', DS), chairs([...[0, 1, 2, 3, 4, 5].map(i => [.35 + i * .56, .0, -.95, ry(i + 9)]), [-2.75, 0, -1.0, .3], [-2.2, .0, -.75, .1]], 'b', DS)];
const C2 = [chairs([...[0, 1, 2, 3, 4, 5, 6].flatMap(i => [[.3 + i * .55, 0, 1.0, Math.PI + ry(i)], [.3 + i * .55, 0, 1.75, Math.PI + ry(i + 7)]])], 'g', DS), chairs([0, 1, 2, 3].flatMap(i => [[-2.1 - i * .55, 0, 1.0, Math.PI + ry(i + 3)], [-2.1 - i * .55, 0, 1.75, Math.PI + ry(i + 17)]]), 'r', DS)];
const CST = grp(DS); { const st = []; for (const [x, z, c, n] of [[-2.9, -.3, '#d8443a', 9], [-2.35, -.35, '#3a7ac0', 7]]) for (let i = 0; i < n; i++) st.push(...PCH(c).map(g => g.rotateY(.3).translate(x, i * .085, z))); CST.add(merged(st)); }
const CHB = grp(); CHB.add(new THREE.Mesh(chairG.r, VC)); CHB.children[0].castShadow = true;    // the one chair that comes back
{ // marquee: striped posts, pleated canopy (ivory with maroon and gold), scalloped valance, swags and tassels, side drapes, chandelier
  const IV = '#fbf4e2', MR = '#a8283c', GD = '#e0b04a', X0 = 4.3, Z0 = -1.15, Z1 = 3.7, HP = 3.05, F_ = [];
  for (const x of [-X0, 0, X0]) for (const z of [Z0, Z1]) if (x || z === Z1) F_.push(x ? cyl(.045, .045, HP, x, HP / 2, z, '#d8dce0', 9) : cyl(.001, .001, .01, 0, -1, 0, '#fff', 3), ...(x ? Array.from({ length: 9 }, (_, i) => cyl(.049, .049, .13, x, .2 + i * .32, z, MR, 9)) : []));
  F_.push(...[Z0, Z1].map(z => cyl(.03, .03, X0 * 2, 0, 0, 0, '#d8dce0', 7).rotateZ(Math.PI / 2).translate(0, HP, z)), ...[-X0, 0, X0].map(x => cyl(.03, .03, Z1 - Z0, 0, 0, 0, '#d8dce0', 7).rotateX(Math.PI / 2).translate(x, HP, (Z0 + Z1) / 2)), ...[-X0, X0].flatMap(x => [bar(V(x, HP, Z0), V(x, 3.75, (Z0 + Z1) / 2), .025, '#d8dce0'), bar(V(x, HP, Z1), V(x, 3.75, (Z0 + Z1) / 2), .025, '#d8dce0')])); DTENT.add(merged(F_)); DTENT.fr = DTENT.children[DTENT.children.length - 1];
  const g = new THREE.PlaneGeometry(X0 * 2 + .1, 1, 172, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) + .5, z = lerp(Z0, Z1, v); p.setXYZ(i, x, 3.08 + .68 * (1 - Math.abs(v * 2 - 1)) - .1 * Math.sin(Math.PI * v * 2) ** 2 + .035 * Math.sin(x * TAU / .2), z); } g.computeVertexNormals();
  DCAN.add(mesh(paintFn(g, x => { const k = ((Math.floor((x + 9) / .4)) % 6 + 6) % 6; return k === 0 ? MR : k === 3 ? GD : IV; }), VCS));
  const val = (x0, x1, y, n, col, h) => { const pg = new THREE.PlaneGeometry(1, 1, n * 10, 5), q = pg.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) + .5, v = .5 - q.getY(i); q.setXYZ(i, lerp(x0, x1, u), y - v * h * (.45 + .55 * Math.abs(Math.sin(Math.PI * u * n))), .03 * Math.sin(u * n * TAU * 3) * (.3 + v)); } pg.computeVertexNormals(); return paint(pg, col); };
  const V_ = []; for (const z of [Z0, Z1]) V_.push(val(-X0, X0, HP + .06, 14, IV, .55).translate(0, 0, z + .02), val(-X0, X0, HP + .08, 14, MR, .36).translate(0, 0, z + .05), val(-X0, X0, HP + .09, 28, GD, .13).translate(0, 0, z + .075)); for (const s of [-1, 1]) V_.push(val(Z0, Z1, HP + .06, 8, IV, .55).rotateY(Math.PI / 2).translate(s * X0, 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, Z0 + Z1)), val(Z0, Z1, HP + .08, 8, MR, .36).rotateY(Math.PI / 2).translate(s * (X0 + .03), 0, 0).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, Z0 + Z1)));
  DCAN.add(mesh(mergeGeometries(V_), VCS)); const Td = []; for (let i = 0; i <= 14; i++) Td.push(sph(.028, -X0 + i * X0 / 7, HP - .19, Z1 + .08, GD), paint(new THREE.ConeGeometry(.026, .13, 6).translate(-X0 + i * X0 / 7, HP - .27, Z1 + .08), GD)); DCAN.add(merged(Td));
  // tied-back drapes on the front posts and a cloth-wrapped chandelier
  const drape = (x, z, s) => { const dg = new THREE.PlaneGeometry(1, 1, 26, 22), q = dg.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i) + .5, v = .5 - q.getY(i), w = v < .55 ? lerp(1.5, .22, ss(v / .55)) : lerp(.22, .62, ss((v - .55) / .45)); q.setXYZ(i, x - s * u * w, HP - v * (HP - .05), z + .05 * Math.sin(u * TAU * 5) * (.4 + .6 * w)); } dg.computeVertexNormals(); return [paintFn(dg, (a, b, c, f) => (Math.floor(f / 3) % 52 < 9 ? GD : IV)), tor(.12, .03, x - s * .11, HP * .45, z, MR, Math.PI / 2, 14)]; };
  DCAN.drp = mesh(mergeGeometries([...drape(-2.2, Z1 - .06, -1), ...drape(2.2, Z1 - .06, 1)]), VCS); DCAN.add(DCAN.drp);
  const Ch = [cyl(.012, .012, .5, 0, 3.4, 1.3, GD, 6)]; for (let r = 0; r < 3; r++) for (let i = 0; i < 16 - r * 4; i++) { const a = i * TAU / (16 - r * 4), R = .42 - r * .12; Ch.push(sph(.022, Math.cos(a) * R, 3.12 - r * .1, 1.3 + Math.sin(a) * R, i % 2 ? '#fff6d8' : '#f0d890', 1, 1.5, 1, 6, 5)); } Ch.push(tor(.42, .015, 0, 3.15, 1.3, GD, Math.PI / 2, 24)); DCAN.add(merged(Ch)); }
{ // wedding dressing on the house: door arch of janur and flowers, penjor at the gate, reception table
  const P_ = [...garland([V(-1.62, .5, -3.86), V(-1.66, 1.5, -3.84), V(-1.5, 2.45, -3.8), V(-.9, 2.72, -3.78), V(-.3, 2.45, -3.8), V(-.14, 1.5, -3.84), V(-.18, .5, -3.86)], 120, .055), ...Array.from({ length: 11 }, (_, i) => { const u = i / 10 * 2 - 1; return strips(V(-.9 + u * .56, 2.55 - .12 * u * u, -3.74), 4, .34 + .22 * Math.abs(u), i + 30, .07); }).flat(), ...[-1, 1].flatMap(s => [...strips(V(-.9 + s * .72, 2.4, -3.72), 9, .8, 60 + s, .1), curl(-.9 + s * .72, 2.52, -3.7, .1, '#e8dc6a'), curl(-.9 + s * .52, 2.68, -3.7, .08, '#d8d05a')]), curl(-.9, 2.86, -3.72, .12, '#f0e68a'), ...penjor(-2.1, .5, 1, 3.0), ...penjor(.3, .5, -1, 3.0)];
  DDEC.add(merged(P_)); }
// reception table
const RTAB = grp(DS); { const c = '#a8283c', T_ = [box(1.5, .03, .62, 0, .78, 0, '#fbf4e2')]; const sk = wavyPlane(1.54, .76, 9, .022, '#fbf4e2', 54, 4); T_.push(sk.translate(0, .78, .325), wavyPlane(1.56, .26, 9, .026, c, 54, 3).translate(0, .79, .335), box(1.54, .76, .02, 0, .4, -.3, '#f0e6cc'), ...[-1, 1].map(s => box(.02, .76, .62, s * .77, .4, 0, '#f4ead2')), ...garland([V(-.76, .74, .37), V(-.38, .58, .4), V(0, .74, .38), V(.38, .58, .4), V(.76, .74, .37)], 40, .028), ...vase(-.55, -.12, .22, 5, .79).map(g => g)); RTAB.add(merged(T_, VCS)); }
// queue sign
const TSIGN = grp(DS); { const p = plane(.56, .39, new THREE.MeshStandardMaterial({ map: PAPERTX.tex, roughness: .9 })); TSIGN.position.set(.34, 2.6, -3.93); p.position.z = .03; TSIGN.add(p, merged([box(.6, .43, .02, 0, 0, .01, '#5a3a26')])); }
{ // the buffet after the crowd: chafing dishes with open lids, all empty except one cracker
  const st = '#c8ced6', D_ = [box(3.4, .04, .8, 0, .82, 0, '#fbf4e2'), wavyPlane(3.44, .8, 16, .025, '#fbf4e2', 96, 4).translate(0, .83, .42), wavyPlane(3.46, .24, 16, .03, '#a8283c', 96, 3).translate(0, .84, .435)];
  for (let i = 0; i < 4; i++) { const x = -1.26 + i * .84; D_.push(rbox(.68, .1, .46, x, 1.02, 0, st, .3), box(.6, .012, .38, x, 1.074, 0, '#8a929c'), box(.58, .05, .36, x, 1.052, 0, '#757d88'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.014, .014, .18, x + a * .29, .92, b * .18, st, 6)), cyl(.05, .05, .05, x, .87, 0, '#5a90c0', 10), paint(new THREE.CylinderGeometry(.23, .23, .66, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-1.15).translate(x, 1.2, -.3), '#d8dee6'), tube([V(x - .08, 1.38, -.36), V(x, 1.46, -.4), V(x + .08, 1.38, -.36)], .012, '#b8923a', 8, 5), ...Array.from({ length: 5 }, (_, k) => sph(.012 + .01 * hash(k, i), x - .22 + .44 * hash(k, i + 4), 1.082, -.12 + .25 * hash(k, i + 8), ['#c8782a', '#7a4a1a', '#e0c060'][k % 3], 1.4, .3, 1, 5, 4)), bar(V(x + .12, 1.1, .1), V(x + .3, 1.2, .3), .011, '#e4e8ee'), sph(.04, x + .11, 1.095, .09, '#e4e8ee', 1, .4, 1.3, 8, 5)); }
  D_.push(...Array.from({ length: 12 }, (_, i) => cyl(.12, .1, .014, -1.95 + (i % 2) * .02, .86 + i * .001, 0, '#f4f4f0', 16)).slice(0, 1)); DBUF.add(merged(D_, VCS)); DBUF.position.set(1.2, 0, 1.7);
  const kr = grp(DBUF); { const q = new THREE.SphereGeometry(1, 26, 14), pp = q.attributes.position; for (let i = 0; i < pp.count; i++) { const a = Math.atan2(pp.getZ(i), pp.getX(i)), r = Math.hypot(pp.getX(i), pp.getZ(i)), R = .1 * (1 + .07 * Math.sin(a * 7)); pp.setXYZ(i, pp.getX(i) * R, pp.getY(i) * .01 + r * .022 * Math.sin(a * 4 + 1) + .012 * r, pp.getZ(i) * R); } q.computeVertexNormals(); kr.add(merged([paint(q, '#fbe6b8'), ...Array.from({ length: 8 }, (_, i) => sph(.012, .06 * Math.cos(i * 2.4) * (i / 8), .012, .06 * Math.sin(i * 2.4) * (i / 8), '#f0cc88', 1, .6, 1, 5, 4))])); kr.position.set(-.42, 1.1, .05); DBUF.kr = kr; } }
{ // taking it down: a heap of canopy cloth, poles on the ground, a handcart with stacked chairs
  const hp = new THREE.SphereGeometry(1, 34, 12, 0, TAU, 0, Math.PI / 2), p = hp.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .14 * Math.sin(a * 9 + y * 6) + .1 * Math.sin(a * 5); p.setXYZ(i, x * 1.0 * k, y * .42 * (1 + .25 * Math.sin(a * 7)), z * .62 * k); } hp.computeVertexNormals(); DBR.add(mesh(paintFn(hp, (x, y, z) => { const k = Math.floor((x * 2 + z + y * 2 + 9) * 3) % 6; return k === 0 ? '#a8283c' : k === 3 ? '#e0b04a' : '#fbf4e2'; }), VCS)); DBR.children[0].position.set(-.55, 0, 2.45);
  const ct = [box(1.1, .06, .7, 0, .42, 0, '#8a5a34'), ...[-1, 1].flatMap(s => [cyl(.2, .2, .06, 0, 0, 0, '#22242a', 16).rotateX(Math.PI / 2).translate(-.2, .2, s * .38), cyl(.1, .1, .07, 0, 0, 0, '#c8ccd2', 10).rotateX(Math.PI / 2).translate(-.2, .2, s * .38), bar(V(.5, .42, s * .3), V(1.05, .8, s * .3), .022, '#5a6068')]), bar(V(1.05, .8, -.3), V(1.05, .8, .3), .022, '#5a6068')]; for (let i = 0; i < 8; i++) for (const [x, c] of [[-.28, '#3f9a5c'], [.24, '#d8443a']]) ct.push(...PCH(c).map(g => g.rotateY(Math.PI / 2).translate(x, .45 + i * .085, 0))); const C_ = grp(DBR); C_.add(merged(ct)); C_.position.set(1.12, 0, 1.35); C_.rotation.y = -.4;
  DBR.add(merged(Array.from({ length: 5 }, (_, i) => bar(V(-2.6, .05 + .02 * (i % 2), 1.1 + i * .1), V(-.4, .05 + .02 * (i % 2), 1.0 + i * .12), .035, i % 2 ? '#d8dce0' : '#a8283c', 8)))); }
const POLE = grp(DS); POLE.add(merged([bar(V(-1.35, 0, 0), V(1.35, 0, 0), .04, '#d8dce0', 9), ...Array.from({ length: 8 }, (_, i) => bar(V(-1.25 + i * .33, 0, 0), V(-1.12 + i * .33, 0, 0), .044, '#a8283c', 9))]));
const BROOM = grp(); BROOM.add(merged([cyl(.014, .014, 1.15, 0, .85, 0, '#c8a060', 8), cyl(.03, .05, .12, 0, .3, 0, '#c8323e', 10), ...Array.from({ length: 22 }, (_, i) => paint(new THREE.ConeGeometry(.012, .34, 4).rotateX(Math.PI).translate(0, -.15, 0).rotateZ((i / 21 - .5) * .9).rotateX((hash(i, 3) - .5) * .3).translate(0, .28, 0), i % 2 ? '#d8b468' : '#b8924a'))]));

// —————————————————— the wedding throne set (shared by the living room; the sofa is also carried through the door) ——————————————————
const GM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .42, metalness: .25 });
const throneG = [rbox(1.7, .22, .68, 0, .4, 0, '#a8283c', .3), rbox(1.72, .1, .7, 0, .26, 0, '#d8a83a', .3), ...[-.42, .42].map(x => rbox(.8, .13, .58, x, .54, .03, '#c03a4c', .4)), rbox(1.6, .62, .13, 0, .86, -.28, '#a8283c', .3), ...Array.from({ length: 15 }, (_, i) => sph(.014, -.6 + (i % 5) * .3, .72 + Math.floor(i / 5) * .15, -.205, '#e8b840', 1, 1, .5, 6, 4)),
  tube([V(-.86, .62, -.28), V(-.9, 1.0, -.29), V(-.62, 1.24, -.29), V(-.3, 1.2, -.29), V(0, 1.42, -.29), V(.3, 1.2, -.29), V(.62, 1.24, -.29), V(.9, 1.0, -.29), V(.86, .62, -.28)], .04, '#e0b04a', 50, 8), ...[-1, 1].flatMap(s => [tube([V(s * .85, .3, .34), V(s * .9, .6, .3), V(s * .92, .74, .1), V(s * .88, .76, -.24)], .042, '#e0b04a', 18, 8), paint(new THREE.TorusGeometry(.055, .022, 6, 14).rotateY(Math.PI / 2).translate(s * .91, .72, .28), '#f0c850'), lathe([[0, 0], [.03, 0], [.05, .06], [.028, .12], [.045, .2], [0, .2]], 9, '#e0b04a').translate(s * .75, 0, .28), lathe([[0, 0], [.03, 0], [.05, .06], [.028, .12], [.045, .2], [0, .2]], 9, '#e0b04a').translate(s * .75, 0, -.26)]), sph(.06, 0, 1.46, -.28, '#f0c850', 1.3, 1, .6), ...[-1, 1].map(s => curl(s * .2, 1.38, -.27, .06, '#f0c850'))];
const SOFA = grp(); SOFA.add(merged(throneG.map(g => g.clone()), GM));

// —————————————————— IN (x 60): the living room, taken over ——————————————————
const IN = set('in'); IN.position.x = 60; const PELA = grp(IN);
const WISTX = ctex(600, 760, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f5f9a'); gr.addColorStop(1, '#16305a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#17171d'; c.beginPath(); c.moveTo(70, h); c.quadraticCurveTo(110, 470, 230, 460); c.lineTo(370, 460); c.quadraticCurveTo(490, 470, 530, h); c.fill(); c.fillStyle = '#f0c040'; c.beginPath(); c.moveTo(235, 465); c.lineTo(300, 640); c.lineTo(365, 465); c.lineTo(335, 465); c.lineTo(300, 570); c.lineTo(265, 465); c.fill(); c.fillStyle = '#b87c52'; c.beginPath(); c.ellipse(300, 330, 98, 125, 0, 0, TAU); c.fill(); c.fillStyle = '#2a2320'; c.beginPath(); c.ellipse(300, 388, 48, 14, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.arc(300 + s * 40, 318, 11, 0, TAU); c.fill(); c.fillRect(300 + s * 40 - 26, 284, 52, 9); } c.strokeStyle = '#7a3a2a'; c.lineWidth = 8; c.beginPath(); c.arc(300, 405, 32, .2, 2.9); c.stroke(); c.fillStyle = '#17171d'; c.beginPath(); c.moveTo(300, 120); c.lineTo(500, 195); c.lineTo(300, 270); c.lineTo(100, 195); c.fill(); c.fillRect(205, 215, 190, 50); c.strokeStyle = '#f0c040'; c.lineWidth = 9; c.beginPath(); c.moveTo(300, 195); c.lineTo(455, 215); c.lineTo(460, 320); c.stroke(); });
const PRETX = ctex(900, 1140, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a6a'); gr.addColorStop(.5, '#ffd49a'); gr.addColorStop(.62, '#4a9ab0'); gr.addColorStop(.78, '#e8cc98'); gr.addColorStop(1, '#d8b478'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(450, 500, 120, 0, TAU); c.fill(); const pp = (x, sk, cl, hair, girl) => { c.fillStyle = cl; c.beginPath(); c.moveTo(x - 130, h); c.quadraticCurveTo(x - 125, 700, x - 45, 680); c.lineTo(x + 45, 680); c.quadraticCurveTo(x + 125, 700, x + 130, h); c.fill(); if (girl) { c.fillStyle = hair; c.beginPath(); c.ellipse(x, 560, 112, 165, 0, 0, TAU); c.fill(); } c.fillStyle = sk; c.fillRect(x - 26, 620, 52, 80); c.beginPath(); c.ellipse(x, 545, 76, 98, 0, 0, TAU); c.fill(); c.fillStyle = hair; c.beginPath(); c.ellipse(x, 482, 84, 55, 0, Math.PI, 0); c.fill(); c.fillStyle = '#2a1a14'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 28, 545, 8, 0, TAU); c.fill(); } c.strokeStyle = '#a03a3a'; c.lineWidth = 8; c.beginPath(); c.arc(x, 575, 28, .25, 2.9); c.stroke(); }; pp(330, '#e0ac84', '#fbf6ee', '#1a1210', 1); pp(570, '#c08a60', '#2f4a7a', '#1a1210', 0); c.fillStyle = '#e8364a'; c.beginPath(); c.moveTo(450, 330); c.bezierCurveTo(340, 250, 380, 150, 450, 210); c.bezierCurveTo(520, 150, 560, 250, 450, 330); c.fill(); });
const picture = (tx, w, h, fr, b = .07) => { const g = grp(IN); g.add(merged([rbox(w + b * 2, h + b * 2, .05, 0, 0, 0, fr, .2), box(w + .03, h + .03, .054, 0, 0, 0, '#fbf6e8')], GM)); const p = plane(w, h, new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .5 })); p.position.z = .029; g.add(p); return g; };
const WIS = picture(WISTX, .5, .633, '#6a4226', .05), PRE = picture(PRETX, .82, 1.04, '#e0b04a', .09); WIS.position.set(-3.2, 1.9, -3.44);
{ const P_ = room(0, 7.4, 7, '#f0dcb4', '#e4cc9c', ['#c8a078', '#bc946c', '#d0aa82', '#b48c64']).filter((_, i) => true); P_.splice(P_.length - 10, 0); IN.add(merged(P_));
  // stage, carved gebyok screen in three bays, drapes, flower beds, umbrellas
  const g0 = '#d8a83a', wd = '#6a3a20', Q = [rbox(4.5, .16, 1.9, 0, .08, -2.6, '#8a2434', .1), rbox(4.0, .16, 1.5, 0, .24, -2.75, '#a8283c', .1), box(4.52, .03, .04, 0, .15, -1.66, g0), box(4.02, .03, .04, 0, .31, -2.0, g0), box(1.0, .02, 3.8, 0, .012, .3, '#a8283c'), ...[-1, 1].map(s => box(.05, .022, 3.8, s * .48, .012, .3, g0))];
  for (const [x, w, h] of [[-1.45, 1.05, 2.35], [0, 1.75, 2.75], [1.45, 1.05, 2.35]]) { Q.push(box(w, h, .06, x, .3 + h / 2, -3.38, wd), box(w - .16, h - .2, .02, x, .3 + h / 2, -3.34, '#8a5230')); for (const s of [-1, 1]) Q.push(lathe([[0, 0], [.07, 0], [.075, .1], [.045, .16], [.05, h - .3], [.075, h - .2], [.06, h - .08], [.08, h], [0, h]], 10, g0).translate(x + s * w / 2, .3, -3.32), sph(.07, x + s * w / 2, .38 + h, -3.32, '#f0c850', 1, 1.3, 1)); const n = Math.round(w / .19); for (let i = 0; i < n; i++) for (let j = 0; j < Math.round((h - .3) / .19); j++) { const X = x - w / 2 + .1 + (i + .5) * (w - .2) / n, Y = .45 + (j + .5) * .19; Q.push(paint(new THREE.TorusGeometry(.066, .013, 4, 8).rotateZ(.4 * (i + j)).translate(X, Y, -3.32), (i + j) % 2 ? g0 : '#b8802a'), paint(new THREE.OctahedronGeometry(.026).translate(X, Y, -3.315), '#f0c850')); }
    const cr = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * 2 - 1; cr.push(V(x + u * (w / 2 + .02), .3 + h + (w > 1.5 ? .42 : .26) * Math.pow(Math.cos(u * 1.45), 1.2) + .04, -3.3)); } Q.push(tube(cr, .045, g0, 30, 7)); for (let i = 1; i < 12; i++) { const c_ = cr[i]; Q.push(paint(new THREE.ConeGeometry(.05, .15, 5).translate(c_.x, c_.y + .07, -3.3), i % 2 ? '#f0c850' : g0)); for (let k = 0; k < 3; k++) Q.push(paint(new THREE.TorusGeometry(.045, .012, 4, 9).translate(c_.x, lerp(.3 + h, c_.y, (k + .5) / 3), -3.31), '#e0b04a')); } }
  PELA.add(merged(Q, GM));
  const F = [...garland([V(-2.05, .5, -3.1), V(-2.1, 1.6, -3.15), V(-1.9, 2.75, -3.2), V(-1.2, 3.08, -3.2), V(0, 3.3, -3.15), V(1.2, 3.08, -3.2), V(1.9, 2.75, -3.2), V(2.1, 1.6, -3.15), V(2.05, .5, -3.1)], 210, .075)]; for (let i = 0; i < 13; i++) { const x = -1.95 + i * .325; if (Math.abs(x) > .62) F.push(...bouquet(x, .36, -2.02 + .06 * (i % 2), .72, i)); } for (const s of [-1, 1]) F.push(...vase(s * 1.75, -2.5, .95, 7 + s, .32), ...strips(V(s * 1.45, 2.95, -3.1), 14, .7, 40 + s, .5)); PELA.add(merged(F));
  const dr = []; for (const s of [-1, 1]) { const dg = wavyPlane(.62, 2.9, 4, .05, '#fbf4e2', 26, 6).translate(s * 2.32, 3.2, -3.3); dr.push(dg, wavyPlane(.3, 2.9, 3, .05, '#a8283c', 16, 6).translate(s * 2.05, 3.2, -3.27)); } PELA.add(mesh(mergeGeometries(dr), VCS));
  const th = merged(throneG.map(g => g.clone()), GM); th.position.set(0, .32, -2.98); th.scale.setScalar(1.0); PELA.add(th);
  // what used to be a living room: TV cabinet, a sofa stood on its end, clock, curtained window and an open front door in the wall behind the camera
  const R = [rbox(1.0, .6, .42, -3.1, .3, 0.400, '#8a5a34', .1), ...[-1, 1].map(s => box(.44, .44, .02, -3.1 + s * .24, .3, 0.615, '#a8744a')), rbox(.9, .56, .06, -3.12, .92, 0.380, '#17181d', .1), box(.84, .48, .01, -3.12, .93, 0.415, '#2a3440'), box(.3, .04, .2, -3.12, .62, 0.380, '#17181d'), rbox(.85, 1.75, .3, 3.15, .9, -1.7, '#5a7a94', .15), rbox(.8, .5, .55, 3.15, .3, -1.35, '#6a8aa4', .2), rbox(.2, 1.7, .55, 2.75, .88, -1.45, '#4f6e88', .3), ...PCH('#d8443a').map(g => g.rotateX(Math.PI).translate(3.15, 2.3, -1.6)),
    box(.05, 2.3, .14, -.62, 1.15, 3.42, '#6a4226'), box(.05, 2.3, .14, .62, 1.15, 3.42, '#6a4226'), box(1.3, .1, .14, 0, 2.32, 3.42, '#6a4226'), ...garland([V(-.75, .3, 3.36), V(-.72, 2.2, 3.36), V(0, 2.62, 3.34), V(.72, 2.2, 3.36), V(.75, .3, 3.36)], 70, .055), ...[-1, 1].flatMap(s => [box(1.5, .08, .1, s * 2.1, 2.42, 3.4, '#f8f4ea'), box(1.5, .08, .1, s * 2.1, 1.0, 3.4, '#f8f4ea'), box(.08, 1.4, .1, s * 2.1 - .72, 1.7, 3.4, '#f8f4ea'), box(.08, 1.4, .1, s * 2.1 + .72, 1.7, 3.4, '#f8f4ea'), box(.05, 1.4, .08, s * 2.1, 1.7, 3.4, '#f8f4ea')]), ...garland([V(-3.6, 3.1, 3.3), V(-1.8, 2.75, 3.3), V(0, 3.05, 3.3), V(1.8, 2.75, 3.3), V(3.6, 3.1, 3.3)], 80, .05)]; IN.add(merged(R));
  const sky = new THREE.MeshBasicMaterial({ color: '#f0c48a', toneMapped: false }); for (const [x, y, w, h] of [[0, 1.15, 1.2, 2.3], [-2.1, 1.7, 1.4, 1.36], [2.1, 1.7, 1.4, 1.36]]) { const q = plane(w, h, sky); q.position.set(x, y, 3.44); q.rotation.y = Math.PI; IN.add(q); } clockOn(IN, 2.95, 2.45, -3.48); }
const PLS = new THREE.PointLight('#ffd8a0', 0, 9, 1.4); PLS.position.set(0, 2.9, -1.3); IN.add(PLS);

// —————————————————— KT (x 120): the kitchen and the fridge ——————————————————
const KT = set('kt'); KT.position.x = 120; const FDOOR = grp(KT);
{ const P_ = [...Array.from({ length: 10 }, (_, i) => Array.from({ length: 10 }, (_, j) => box(.49, .04, .49, -2.25 + i * .5, -.02, -1.6 + j * .5, (i + j) % 2 ? '#e8e0d0' : '#c8b8a0'))).flat(), box(5.2, 3.2, .1, 0, 1.6, -1.55, '#f0e0b8'), box(.1, 3.2, 5, -2.5, 1.6, .9, '#e4d0a0'), box(.1, 3.2, 5, 2.5, 1.6, .9, '#e4d0a0'), box(5.2, .1, 5, 0, 3.2, .9, '#f4ecd8'), ...Array.from({ length: 25 }, (_, i) => Array.from({ length: 6 }, (_, j) => box(.194, .194, .02, -2.4 + i * .2, .95 + j * .2, -1.49, hash(i + j * 31, 4) > .22 ? '#dcecec' : hash(i, j) > .5 ? '#7ab8b8' : '#f0c878'))).flat()];
  for (const [x, w] of [[-1.5, 1.7], [1.62, 1.6]]) P_.push(box(w, .85, .6, x, .43, -1.2, '#c88a50'), rbox(w + .06, .06, .66, x, .88, -1.18, '#5a6068', .2), ...cabinetDoors(x, .45, -.89, w, .7, 3, '#d89a5c'), box(w, .6, .34, x, 2.6, -1.36, '#c88a50'), ...cabinetDoors(x, 2.6, -1.18, w, .54, 3, '#d89a5c'));
  // counters crowded with more bowls and jugs, a stove, hanging pans
  for (let i = 0; i < 5; i++) P_.push(...esBowl(-2.15 + i * .32, .91, -1.0 - .16 * (i % 2), .9, i)); for (let i = 0; i < 3; i++) P_.push(...esJug(-2.1 + i * .3, .91, -1.32, 1.1, i)); for (let i = 0; i < 3; i++) P_.push(...esBowl(1.25 + i * .34, .91, -1.0, .95, i + 9)); P_.push(...Array.from({ length: 6 }, (_, i) => lathe([[0, 0], [.06, 0], [.14, .08], [.13, .08], [0, .02]], 14, '#f4f0e4').translate(1.75, .92 + i * .03, -1.3)), ...[0, 1, 2].flatMap(i => [cyl(.13 - .02 * i, .11 - .02 * i, .05, 0, 0, 0, ['#3a3f48', '#8a929c', '#b8643a'][i], 16).rotateX(Math.PI / 2).translate(1.2 + i * .32, 1.95, -1.42), bar(V(1.2 + i * .32, 2.06, -1.42), V(1.2 + i * .32, 2.26, -1.42), .012, '#2a2d34')]), bar(V(1.0, 2.27, -1.44), V(2.1, 2.27, -1.44), .012, '#8a929c'));
  // fridge: open shell with lit shelves
  const F = '#eef4f6', f2 = '#dfe8ec'; P_.push(box(.05, 1.75, .68, -.42, .93, -1.1, F), box(.05, 1.75, .68, .42, .93, -1.1, F), box(.88, .05, .68, 0, 1.79, -1.1, F), box(.88, .1, .68, 0, .08, -1.1, '#c0ccd2'), box(.8, 1.7, .03, 0, .93, -1.42, f2), rbox(.9, .06, .7, 0, 1.83, -1.1, '#c8d4da', .3)); const sh = [.16, .5, .84, 1.16, 1.47]; sh.forEach((y, r) => { if (r) P_.push(box(.78, .016, .56, 0, y, -1.12, '#b8dce4'), box(.78, .03, .012, 0, y, -.838, '#ffffff')); if (r % 2) for (let i = 0; i < 4; i++) P_.push(...esJug(-.29 + i * .185, y + .01, -.98 - .0 * i, .92, i + r), ...esJug(-.29 + i * .185, y + .01, -1.25, .92, i + r + 3)); else for (let i = 0; i < 3; i++) for (let k = 0; k < (r === 4 ? 1 : 2); k++) P_.push(...esBowl(-.255 + i * .255, y + .01 + k * .135, -1.0, .82, i + r * 3 + k)); }); KT.add(merged(P_));
  FDOOR.position.set(-.445, 0, -.755); const D = [rbox(.9, 1.72, .07, .45, .93, 0, F, .3), box(.8, 1.6, .02, .45, .93, -.04, f2), box(.03, .5, .05, .83, 1.05, .06, '#8a98a0')]; for (const y of [.3, .75, 1.2]) { D.push(box(.76, .1, .02, .45, y + .03, -.16, '#b8dce4'), box(.76, .02, .12, .45, y - .02, -.1, '#cfe4ea')); for (let i = 0; i < 4; i++) D.push(...esJug(.17 + i * .19, y, -.1, .7, i + y)); } D.push(...[['#e8364a', .3, 1.5], ['#f0c040', .5, 1.4], ['#4a9ad0', .62, 1.55]].map(([c, x, y]) => rbox(.09, .07, .012, x, y, .042, c, .3))); FDOOR.add(merged(D)); }
const PLF = new THREE.PointLight('#e8faff', 0, 3.2, 1.3); PLF.position.set(0, 1.55, -.72); KT.add(PLF);

// —————————————————— a crowd baked from the posed cast ——————————————————
const CVM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85, side: THREE.DoubleSide });
function bake(P, o) { pose(P, { pos: V(0, 0, 0), head: 0, ...o }); P.g.updateMatrixWorld(true); const gs = []; P.g.traverseVisible(m => { if (!m.isMesh) return; let q = m.geometry.clone(); if (!q.attributes.color) q = paint(q, '#' + m.material.color.getHexString()); else if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); if (!q.attributes.normal) q.computeVertexNormals(); q.applyMatrix4(m.matrixWorld); gs.push(q); }); P.g.visible = false; return mergeGeometries(gs); }
function crowd(par, variants, places) { const b = variants.map(() => []); places.forEach((p, i) => b[p[3] ?? Math.floor(hash(i, 51) * variants.length)].push(p)); const d = new THREE.Object3D(), c = new THREE.Color(); return b.map((L, k) => { if (!L.length) return null; const m = new THREE.InstancedMesh(variants[k], CVM, L.length); m.userData.L = L; L.forEach(([x, z, r], i) => { d.position.set(x, z < -1.4 && places.step ? .2 : 0, z); d.rotation.set(0, r, 0); d.scale.setScalar(.95 + .09 * hash(i, k + 5)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(['#ffffff', '#e8f0ff', '#fff0dc', '#f0ffe8', '#ffe8f0'][(i * 3 + k) % 5])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; }).filter(Boolean); }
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
// —————————————————— lights ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//        zenith     horizon    hemi sky   hemi gnd  hemiI keyCol     keyI  key dir        rimCol     rimI
const LIT = {
  day:   ['#4a9ad8', '#d8ecf0', '#dcecff', '#a8947a', 1.35, '#fff0d4', 2.6, [.55, 1, .85], '#ffe0b0', .7],
  tent:  ['#4a9ad8', '#e4ecdc', '#fff0dc', '#b89a80', 1.75, '#fff0d8', 1.7, [.35, .55, 1], '#ffe0b0', .9],
  close: ['#5aa0d8', '#e4ecdc', '#fff0e0', '#a88a74', 1.5, '#fff2dc', 2.1, [.6, .5, 1], '#ffe8c0', 1.3],
  room:  ['#d8b890', '#e8d0a8', '#fff0d8', '#a87a5a', 1.55, '#fff0d4', 1.9, [.35, .7, 1], '#ffd0a0', .6],
  drama: ['#0a0608', '#1a1014', '#c8a08c', '#3a2420', .75, '#ffe0b0', 2.8, [-.5, .6, -1], '#ffb060', 1.6],
  hush:  ['#0a0608', '#1a1014', '#e0c0ac', '#4a3028', 1.0, '#ffe8c8', 2.4, [.4, .6, 1], '#ffb060', 1.2],
  photo: ['#d8b890', '#e8d0a8', '#ffffff', '#c8a890', 1.6, '#ffffff', 2.3, [.1, .25, 1], '#ffffff', .3],
  dayt:  ['#4a9ad8', '#d8ecf0', '#f4f0ff', '#c8a890', 2.0, '#fff0d4', 2.5, [.5, .75, 1], '#ffe0b0', .7],
  dusk:  ['#4a5a9a', '#ffb070', '#f0d0c8', '#9a7a78', 1.35, '#ffc490', 2.6, [-.7, .55, .85], '#ff8a5a', 1.4],
  kit:   ['#d8c090', '#e8d8b0', '#fff4e0', '#a89070', 1.5, '#fff0d8', 1.8, [.5, .7, 1], '#e0f4ff', .7],
};
const setOf = id => ({ ruang: 'in', naik: 'in', bisik: 'in', foto: 'in', kulkas: 'kt' })[id] || 'ds';
const litOf = id => ({ hook: 'tent', pintu: 'tent', aturan: 'tent', hari1: 'day', hari2: 'dayt', hari3: 'dayt', ruang: 'room', kulkas: 'kit', antre: 'day', ekor: 'close', datang: 'tent', tamu: 'close', jawab: 'close', buku: 'close', naik: 'drama', bisik: 'hush', foto: 'photo', bongkar: 'dusk', prasman: 'dusk', sore: 'dusk' })[id];

// —————————————————— cameras ——————————————————
const I_ = (x, y, z) => V(60 + x, y, z), K_ = (x, y, z) => V(120 + x, y, z);
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const QEND = { x: 4.4, z: 3.1 }, BKP = V(-2.05, .795, 1.16);
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u);
  switch (id) {
    case 'hook': look(V(lerp(-.7, -.82, e), 1.55, lerp(1.0, .55, eo(u))), V(-.84, 1.42, -2.8), 40, .02); break;
    case 'pintu': { const k = eio(seg(t, 6.1, 6.6)); look(V(lerp(lerp(-1.0, -.96, e), -1.05, k), lerp(1.6, 1.5, k), lerp(lerp(.55, .35, e), -1.45, k)), V(lerp(-.62, -.84, k), lerp(.86, .42, k), -3.2), lerp(42, 40, k), .03); break; }
    case 'aturan': look(V(lerp(-1.0, .95, e), 1.6, lerp(6.9, 6.1, e)), V(lerp(-.95, .95, e), 1.34, 2.2), 44, .02); break;
    case 'hari1': case 'hari2': case 'hari3': look(V(0, 1.9, 13.2), V(-.05, 1.72, 0), 32, 0); break;
    case 'ruang': { const k = eio(seg(t, 21.2, 21.75)); look(I_(lerp(0, -2.95, k), lerp(1.7, 1.75, k), lerp(lerp(2.1, 1.7, eo(seg(t, sh.t0, 21.3))), -1.35, k)), I_(lerp(0, -3.16, k), lerp(1.5, 1.6, k), lerp(-3.0, -3.44, k)), lerp(54, 50, k), .01); break; }
    case 'kulkas': look(K_(lerp(.4, .34, e), 1.5, lerp(2.75, 2.45, e)), K_(.32, 1.14, -.9), 48, .02); break;
    case 'antre': { const k = eio(seg(t, 25.45, sh.t1)); look(V(lerp(.75, 9.6, k), lerp(2.25, 6.4, Math.pow(k, .8)), lerp(-.1, 2.8, Math.pow(k, .7))), V(lerp(-.35, .9, k), lerp(1.8, 0, k), lerp(-3.9, 1.6, k)), 52, 0); break; }
    case 'ekor': look(V(lerp(3.5, 3.45, e), 1.5, lerp(6.1, 5.75, e)), V(3.62, 1.26, 3.1), 42, .05); break;
    case 'datang': look(V(lerp(-.2, -.6, e), 1.5, lerp(6.9, 6.3, e)), V(lerp(-.35, -.72, e), 1.28, 2.2), 42, .03); break;
    case 'tamu': look(V(lerp(-.36, -.42, e), 1.6, lerp(3.2, 3.1, e)), V(-1.12, 1.55, 2.2), 38, .1); break;
    case 'jawab': look(V(lerp(-1.12, -1.02, e), 1.6, lerp(3.35, 3.15, e)), V(-.3, 1.56, 2.3), 38, .1); break;
    case 'buku': look(BKP.clone().add(V(0, lerp(1.3, 1.22, e), .5)), BKP.clone().add(V(0, 0, .05)), 40, .02); break;
    case 'naik': look(I_(lerp(.25, .02, e), lerp(1.5, 1.72, e), lerp(-2.3, -2.45, e)), I_(0, lerp(1.28, 1.72, e), 0), lerp(44, 38, e), .05, null); CAM.focus = Math.abs(CAM.pos.z - lerp(1.5, -1.25, seg(t, 42.75, 45.80))); break;
    case 'bisik': { const k = eio(seg(t, 47.30, 49.90)); look(I_(lerp(.1, -.12, k), lerp(1.75, 1.92, k), lerp(.75, lerp(-.75, -.85, seg(t, 49.90, sh.t1)), k)), I_(lerp(0, -.17, k), lerp(1.55, 1.85, k), -2.2), lerp(44, 46, k), .05); break; }
    case 'foto': look(I_(0, 1.66, lerp(1.5, 1.42, u)), I_(0, 1.4, -2.2), 43, 0); break;
    case 'bongkar': look(V(lerp(.5, .1, e), 1.75, lerp(9.2, 8.6, e)), V(-.15, 1.5, 0), 44, .01); break;
    case 'prasman': { const k = eio(seg(t, 59.00, T.habis + .25)); look(V(lerp(1.5, .8, k), lerp(1.95, 1.75, k), lerp(4.6, 2.85, k)), V(lerp(.7, .78, k), lerp(1.12, 1.04, k), 1.6), lerp(46, 42, k), .04, k > .5 ? null : null); break; }
    case 'sore': { const k = eio(seg(t, T.dikit - .1, T.dikit + .55)); look(V(-.9, lerp(1.55, 1.05, k), lerp(lerp(1.75, 1.5, e), -.75, k)), V(-.9, lerp(1.32, .66, k), lerp(-2.4, -3.4, k)), lerp(40, 38, k), .06, lerp(3.95, 2.67, k)); break; }
    default: look(V(0, 1.5, 6), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
function reach(P, side, w, pole = null, back = .1) { P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0], S_ = V(A.s * .25, 1.43, 0), p = P.body.worldToLocal(w.clone()), d = p.clone().sub(S_), L = d.length(); p.sub(d.multiplyScalar(back / L)); ik(A.sh, A.el, S_, .3, .3, p, pole || V(A.s, -.5, -.4)); }
const bw = (P, x, y, z) => { P.g.updateMatrixWorld(true); return P.body.localToWorld(V(x, y, z)); };
const hold = (o, P, x, y, z, rx = 0, ry_ = 0, rz = 0) => { o.visible = true; o.position.copy(bw(P, x, y, z)); o.quaternion.copy(P.body.getWorldQuaternion(new THREE.Quaternion())); o.rotateY(ry_); o.rotateX(rx); o.rotateZ(rz); };
const PT = V(-1, -.7, 0), PL = V(1, -.7, 0);
// Pak Darto's V-sign hand: a second forearm that swaps in for the photo
const VH = grp(DAR.arms[0].el); { const s = '#b87c52', f = (z, L, a) => paint(new THREE.CapsuleGeometry(.0088, L, 3, 7).translate(0, -L / 2 - .004, 0).rotateX(a).translate(0, -.342, z), s); VH.add(merged([sph(.046, 0, 0, 0, '#f1f0e8', 1, 1, 1, 8, 6), cyl(.045, .037, .25, 0, -.125, 0, s, 9), tor(.05, .008, 0, 0, 0, '#dddbce', Math.PI / 2, 14), rbox(.034, .09, .078, 0, -.3, 0, s, .35), f(.018, .075, -.3), f(-.006, .078, .26), ...[-.02, -.034].map((z, i) => paint(new THREE.SphereGeometry(.0135, 7, 5).scale(1.2, 1.2, .8).translate(-.012, -.338 + i * .006, z), s)), paint(new THREE.CapsuleGeometry(.0095, .035, 3, 6).rotateX(1.2).translate(-.018, -.322, -.004), s)])); }
const DARH = DAR.arms[0].el.children.filter(o => o !== VH);
// the crowd: eight baked figures, in the queue, among the wedding guests and around the marquee
const VARS = [bake(W1, { hands: HT.cross, face: { half: true, brow: -.4 } }), bake(W2, { hands: { L: { p: V(.08, 1.3, .3), pole: PL }, R: HT.hips.R }, look: { pitch: .35 }, face: { brow: -.3 } }), bake(W3, { hands: { L: { p: V(.07, 1.03, .2), pole: PL }, R: { p: V(-.05, 1.06, .21), pole: PT } }, face: { brow: -1, open: .1 } }), bake(W4, { hands: HT.hips, look: { yaw: .35 }, face: { brow: -.6 } }), bake(W5, { hands: HT.cross, look: { yaw: -.3 }, face: { half: true } }), bake(TAM, { hands: { L: { p: V(.06, 1.05, .22), pole: PL }, R: { p: V(-.06, 1.07, .23), pole: PT } } }), bake(PHO, { hands: { R: { p: V(-.1, 1.4, .28), pole: PT }, L: HT.hips.L }, look: { pitch: .3 } }), bake(TET, { hands: { L: { p: V(.08, 1.08, .28), pole: PL }, R: { p: V(-.08, 1.08, .28), pole: PT } }, face: { smirk: .6 } })];
{ const pts = [[-.9, -2.6], [-.9, .85], [4.6, .85], [4.6, 1.95], [-4.6, 1.95], [-4.6, 3.1], [12, 3.1]], P_ = []; let d = 0; const at = s => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, e] = pts[i], L = Math.hypot(c - a, e - b); if (s <= L) return [a + (c - a) * s / L, b + (e - b) * s / L, Math.atan2(a - c, b - e)]; s -= L; } };
  for (let i = 0; i < 46; i++) { const [x, z, r] = at(i * .6095); P_.push([x + (hash(i, 61) - .5) * .1, z + (hash(i, 62) - .5) * .1, r + (hash(i, 63) - .5) * .5, [0, 1, 2, 3, 4, 6, 2, 0, 3, 1, 4, 5][i % 12]]); } P_.step = 1; crowd(DQ, VARS, P_); QEND.p = at(46 * .6095); QEND.q = at(47 * .6095 + .08); }
const GIN = grp(IN); crowd(GIN, VARS, [[-1.0, 1.0, 2.85, 0], [-1.7, .75, 2.7, 3], [-2.5, 1.0, 2.5, 5], [1.05, .95, -2.9, 2], [1.75, .7, -2.75, 1], [2.5, 1.0, -2.5, 6], [-1.25, 1.9, 2.95, 4], [-2.05, 2.0, 2.8, 2], [1.3, 1.85, -2.95, 0], [2.1, 2.0, -2.8, 3], [-.95, 2.8, 3.0, 1], [1.0, 2.75, -3.0, 5]]);
const GDS = grp(DS); crowd(GDS, VARS, [[1.5, 2.9, .5, 3], [2.1, 2.7, -.8, 1], [4.2, 2.2, -1.2, 0], [4.7, 2.7, -2.2, 6], [-3.9, 2.0, 1.1, 2], [-4.5, 2.4, 2, 5], [-5.2, 1.9, .4, 4], [6.0, 1.6, -1, 5]]);

const dayN = id => ({ hari1: 1, hari2: 2 })[id] || (['bongkar', 'prasman', 'sore'].includes(id) ? 0 : 3);
const OBJ = [ABOX, DMAT, AENV, BAG, TOWEL, TK48, TK47, NASI, BOOK, PEN, CAMP, CHB, SOFA, POLE, BROOM, ...HEN];
function placeAll(t0, sh) {
  const id = sh.id, t = id === 'foto' ? T.foto + .3 : t0, so = setOf(id), u = seg(t, sh.t0, sh.t1), n = dayN(id);
  for (const P of PEOPLE) P.g.visible = false; for (const k in SETS) SETS[k].visible = so === k; for (const o of OBJ) o.visible = false; TOWEL.visible = false;
  C1[0].visible = C1[1].visible = n >= 1 && id !== 'antre' && !['hook', 'pintu'].includes(id) || id === 'hari1'; CST.visible = id === 'hari1'; C2[0].visible = n >= 2 && !['antre', 'ekor', 'aturan', 'hook', 'pintu'].includes(id); C2[1].visible = id === 'hari2';
  DTENT.visible = n >= 2 || id === 'bongkar'; DCAN.visible = n >= 2 && id !== 'antre'; DTENT.fr.visible = !['antre', 'ekor'].includes(id); DCAN.drp.visible = id === 'hari3'; DDEC.visible = n >= 3 || id === 'bongkar'; RTAB.visible = ['hari3', 'datang', 'tamu', 'jawab', 'buku'].includes(id); RTAB.position.set(-2.3, 0, 1.1); TSIGN.visible = ['antre', 'ekor'].includes(id); DQ.visible = ['antre', 'ekor'].includes(id); GDS.visible = ['datang', 'tamu', 'jawab'].includes(id); DBUF.visible = id === 'prasman'; DBR.visible = id === 'bongkar'; GIN.visible = id === 'naik'; MOTO.visible = id !== 'antre';
  VH.visible = false; DARH.forEach(o => { o.visible = true; }); PRE.visible = true; PLS.intensity = id === 'naik' ? 3 : id === 'bisik' ? 4 : 0; PLF.intensity = 1.6; if (['pintu', 'hook', 'hari3', 'datang', 'jawab', 'aturan'].includes(id)) { DMAT.visible = ABOX.visible = true; DMAT.position.set(-.92, .2, -3.38); ABOX.position.set(-.66, .235, -3.36); ABOX.rotation.set(0, -.12, 0); }
  const hens = (a, b) => HEN.forEach((h, i) => { const p = [a, b][i]; if (!p) return; h.visible = true; h.position.copy(p); h.rotation.y = i ? -.7 : .9; h.head.rotation.x = 1.2 * Math.max(0, Math.sin(t * 5 + i * 2)) ** 2; });
  const br = .008 * Math.sin(t * 2.6);
  switch (id) {
    case 'hook': { const pinch = ss(seg(t, 1.5, 1.95)), w = .012 * Math.sin(t * 9); pose(DAR, { pos: V(-1.13, .2, -2.62), head: .1, hands: { L: { p: V(.27, .9, .05), pole: PL }, R: { p: V(-.27, .9, .05), pole: PT } }, look: { yaw: lerp(0, .38, ss(seg(t, .5, .9))) * (1 - ss(seg(t, 2.3, 2.6))), pitch: .04 }, face: { brow: -.9, wide: .5, open: .12 } });
      pose(TET, { pos: V(-.5, .2, -2.7), head: -.12, roll: .05 + .015 * Math.sin(t * 5), hands: { R: { p: V(-.52, 1.49, .02), pole: V(-.3, -.6, -1) }, L: { p: V(lerp(.24, .16, pinch), lerp(1.1, 1.52, pinch) + w, lerp(.2, .34, pinch)), pole: V(1, -.8, -.1) } }, look: { yaw: -.28, pitch: .02 }, face: { teeth: 1, brow: .4 } }); hold(BAG, DAR, -.29, .82, .06, 0, Math.PI / 2); break; }
    case 'pintu': { const g0 = seg(t, 5.3, 5.8), k = eio(seg(t, 6.2, 6.7)), drop = seg(t, 6.95, 7.15), sl = V(-.66, .8, -3.36); pose(DAR, { pos: V(-.12, .2, -2.72), head: lerp(-.55, -1.55, k), lean: .3 * k, hands: { L: HT.hips.L, R: { p: V(lerp(-.22, -.16, ss(g0)), lerp(1.0, 1.32, ss(g0)), lerp(.05, .34, ss(g0))), pole: PT } }, look: { yaw: lerp(-.35, 0, ss(g0)) + .25 * Math.sin(t * 1.6) * (1 - ss(g0)), pitch: lerp(.18, .22, ss(g0)) }, face: { brow: -1, half: t > 5.6, wide: t < 4.6 ? .5 : 0 } });
      if (k > 0) reach(DAR, 'R', V(lerp(-.5, sl.x + .06, k), lerp(1.45, sl.y + .2, k), lerp(-2.6, sl.z + .1, k)), V(-.4, .2, 1), .0); if (t > 5.35 && drop < 1) { AENV.visible = true; DAR.g.updateMatrixWorld(true); const h = DAR.arms[0].el.localToWorld(V(0, -.37, .02)); AENV.position.copy(k < 1 ? h.clone().add(V(0, .03, .02)) : V(sl.x, lerp(h.y - .02, sl.y - .16, ei(drop)), sl.z)); if (k >= 1) AENV.position.x = lerp(h.x, sl.x, seg(t, 6.7, 6.95)), AENV.position.z = lerp(h.z, sl.z, seg(t, 6.7, 6.95)); AENV.rotation.set(0, lerp(-.3, 0, k), lerp(.2, Math.PI / 2, k) * 0 + .1 * (1 - k)); } break; }
    case 'aturan': { const X = [[TET, -1.9], [W1, -1.27], [W4, -.64], [DAR, 0], [W3, .63], [W2, 1.27], [W5, 1.9]], up = eio(seg(t, 11.2, 12.2)) * (1 - eo(seg(t, T.berat, T.berat + .18))), sl = seg(t, T.berat - .15, T.berat + .05); X.forEach(([P, x], i) => pose(P, { pos: V(x, 0, 2.2 + .05 * (i % 2)), head: -x * .05, hands: P === TET ? HT.hips : P === W2 ? { R: { p: V(lerp(-.27, -.26, up), lerp(.92, 1.98, up), .1), pole: V(-1, 0, .3) } } : P === W3 && sl > 0 ? { L: { p: V(lerp(.27, .46, sl), lerp(1.95, 1.3, eo(seg(t, T.berat, T.berat + .18))), .2), pole: V(1, -.2, .2) } } : i % 2 ? { L: { p: V(.07, .98, .2), pole: PL }, R: { p: V(-.07, 1.0, .21), pole: PT } } : null, look: { yaw: P === W3 && t > T.berat - .3 ? .5 : P === W2 && t > T.berat ? -.35 : .05 * Math.sin(t * 1.3 + i), roll: .06 * Math.sin(i * 2.2) }, face: P === DAR ? { teeth: .85, brow: -1 } : { teeth: 1 + (t > T.berat && t < T.berat + .25 ? .15 : 0), brow: P === W2 && t > T.berat ? -.9 : .3, wide: .35 } })); ABOX.visible = true; break; }
    case 'hari1': case 'hari2': case 'hari3': { const d = id[4] | 0; pose(DAR, { pos: V(d === 3 ? .1 : -.9, .2, -2.0), head: 0, hands: d === 1 ? HT.hips : d === 2 ? { L: HT.chin.L, R: HT.hips.R } : HT.head, look: { pitch: d === 2 ? -.25 : 0, yaw: .15 * Math.sin(t * 2) }, face: { brow: -.5 * d, wide: .4 * (d - 1), open: d === 3 ? .4 : 0 } });
      if (d === 1) { const k = eo(seg(t, sh.t0, 15.2)), x = lerp(2.6, .95, k); pose(W5, { pos: V(x, 0, .9), head: k < 1 ? -Math.PI / 2 : -.6, run: k < 1 ? { ph: t * 8, amp: .6 } : null, hands: { L: { p: V(.2, 1.15, .36), pole: PL }, R: { p: V(-.2, 1.15, .36), pole: PT } } }); hold(CHB, W5, 0, .82, .5); pose(TET, { pos: V(-1.42, 0, 1.6), head: .3, hands: { L: { p: V(.42, 1.45 + .05 * Math.sin(t * 8), .3), pole: PL }, R: HT.hips.R }, face: { teeth: 1 } }); hens(V(-.6, .02, 1.7), V(1.7, .02, 2.2)); }
      if (d === 2) { const y = -.9 * (1 - eo(seg(t, sh.t0, 17.0))); DCAN.position.y = 0; DCAN.scale.y = 1 + .04 * Math.exp(-(t - sh.t0) * 5) * Math.sin((t - sh.t0) * 22); pose(TET, { pos: V(1.3, 0, 2.5), head: -.2, hands: { L: { p: V(.32, 2.0, .15), pole: V(1, 0, -.4) }, R: { p: V(-.32, 2.0, .15), pole: V(-1, 0, -.4) } }, look: { pitch: -.12 }, face: { teeth: 1 } }); pose(W2, { pos: V(-1.45, 0, 2.7), head: 2.6, hands: { R: { p: V(-.2, 1.9, .3), pole: PT }, L: HT.hips.L }, look: { pitch: -.3 } }); hens(V(.2, .02, 2.9), null); }
      if (d === 3) { const z = lerp(3.0, 1.2, u); SOFA.visible = true; SOFA.scale.setScalar(.95); SOFA.position.set(-.8, .62 + .02 * Math.abs(Math.sin(t * 8)), z); SOFA.rotation.set(0, Math.PI / 2 + .55, 0); const run = { ph: t * 7, amp: .4 }, hh = { L: { p: V(.24, 1.02, .34), pole: PL }, R: { p: V(-.24, 1.02, .34), pole: PT } }; pose(W5, { pos: V(-.3, 0, z - 1.1), head: -.4, run, hands: hh }); pose(W2, { pos: V(-1.35, 0, z + 1.05), head: Math.PI - .45, run, hands: hh }); pose(TET, { pos: V(.95, 0, 2.6), head: -.7, hands: { R: { p: V(-.45, 1.5 + .05 * Math.sin(t * 9), .32), pole: PT }, L: HT.hips.L }, face: { teeth: 1 } }); } break; }
    case 'ruang': { const k = seg(t, T.prewed - .22, T.prewed); PRE.position.set(-3.16, lerp(3.5, 1.58, k * k) + (t > T.prewed ? .05 * Math.exp(-(t - T.prewed) * 9) * Math.abs(Math.sin((t - T.prewed) * 22)) : 0), -3.38); PRE.rotation.z = t > T.prewed ? .07 * Math.exp(-(t - T.prewed) * 4) * Math.sin((t - T.prewed) * 18) - .02 : .05; PRE.visible = t > 21.4; pose(DAR, { pos: I_(.3, 0, -1.05), head: -.1, hands: HT.head, look: { yaw: .25 * Math.sin(t * 7) }, face: { wide: 1, brow: -1, open: .5 } }); if (0) pose(W4, { pos: I_(-1.15, 0, -1.4), head: 2.9, lean: .15, hands: { L: { p: V(.16, 1.1, .45), pole: PL }, R: { p: V(-.14, 1.16 + .04 * Math.sin(t * 9), .45), pole: PT } } }); break; }
    case 'kulkas': { const o = eo(seg(t, sh.t0, sh.t0 + .45)); FDOOR.rotation.y = lerp(0, -2.0, o); PLF.intensity = 1.1 * o; const l = ss(seg(t, 24.2, 24.5)); pose(DAR, { pos: K_(.74, 0, .06), head: lerp(-1.75, -1.0, l), lean: .06, hands: { L: { p: V(.02, 1.18, .34), pole: PL }, R: HT.hips.R }, look: { yaw: lerp(0, .75, l), pitch: lerp(.12, 0, l) }, face: { brow: -1, half: l > .5, wide: l < .5 ? .7 : 0 } }); hold(WBT, DAR, .02, 1.16, .43); break; }
    case 'antre': case 'ekor': { TK48.visible = TK47.visible = true; const [x, z] = QEND.q, [x2, z2] = QEND.p, l = ss(seg(t, 27.75, 28.1)); QEND.x = x; pose(W2, { pos: V(x2, 0, z2), head: -Math.PI / 2 - .1, hands: { L: { p: V(.16, 1.16, .32), pole: PL }, R: HT.hips.R }, look: { yaw: -.1 }, face: { half: true, brow: -.5 } }); hold(TK47, W2, .0, 1.24, -.19, 0, Math.PI, .05);
      TOWEL.visible = true; pose(DAR, { pos: V(x, 0, z), head: -Math.PI / 2 + lerp(.35, 1.0, l), hands: { L: { p: V(lerp(.2, .13, l), lerp(1.05, 1.28, l), lerp(.2, .34, l)), pole: PL }, R: { p: V(-.12, .98, .2), pole: PT } }, look: { yaw: lerp(-.2, .3, l), pitch: lerp(.05, 0, l) }, face: { brow: -1, half: t > 27.9 } }); DAR.g.updateMatrixWorld(true); hold(TK48, DAR, .1, lerp(1.1, 1.36, l), lerp(.28, .42, l), 0, .1, -.04); break; }
    case 'datang': case 'tamu': case 'jawab': case 'buku': { const arr = seg(t, 29.2, 30.75), w = arr < 1, x = lerp(1.2, -.32, arr), st = eo(seg(t, T.cegat - .1, T.cegat + .12)), on = t > 32.45 && t < 35.4, on2 = t > T.jawab && t < 38.8, d = id === 'datang'; BOOK.visible = PEN.visible = true; BOOK.position.copy(BKP); BOOK.rotation.y = 0; PEN.position.copy(BKP).add(V(lerp(.1, .19, eio(seg(t, 40.5, 41.6))), .05, .13)); PEN.rotation.set(.5, 0, -.5);
      pose(DAR, { pos: V(x, 0, 2.3), head: w ? -1.35 : -.95, run: w ? { ph: t * 7, amp: .7 } : null, lean: !w && d ? -.08 * Math.exp(-(t - 30.75) * 3) : 0, look: { yaw: w ? 0 : -.18, pitch: 0 }, face: { half: !d, wide: d && t > T.cegat ? .7 : 0, brow: d ? -.6 : -.45, open: talk(t, on2) } }); hold(BAG, DAR, -.29, .82, .06, 0, Math.PI / 2);
      pose(TAM, { pos: V(-1.15, 0, 2.2), head: .95, hands: { R: { p: d ? V(lerp(-.1, -.12, st), lerp(1.06, 1.42, st), lerp(.24, .5, st)) : V(-.06, 1.07, .23), pole: PT }, L: { p: V(.06, 1.05, .22), pole: PL } }, look: { yaw: d ? .1 : .12, pitch: on ? .02 * Math.sin(t * 6) : 0, roll: id === 'tamu' ? .06 : 0 }, face: { half: !d, brow: .1, open: talk(t, on, 2), smirk: .2 } }); break; }
    case 'naik': { const z = lerp(1.5, -1.25, seg(t, 42.75, 45.80)), st = z < -.95 ? .0 : 0; pose(DAR, { pos: I_(0, z < -1.1 ? .16 * ss(seg(-z, 1.1, 1.25)) : 0, z), head: Math.PI, run: t < 45.80 ? { ph: t * 5.6, amp: .55 } : null, look: { pitch: lerp(.1, -.03, u) }, face: { brow: .9, half: true, open: t > 45.60 ? .3 : 0 } }); break; }
    case 'bisik': { const k = eio(seg(t, T.bisik, T.bisik + .8)), on = t > 49.90 && t < 52.00, fz = 1 - ss(seg(t, 47.50, 48.00)); pose(DAR, { pos: I_(.06, .32, -2.1), head: -.05, hands: { R: { p: V(-.27, .92, .05), pole: PT }, L: { p: V(lerp(.27, .2, fz), lerp(.92, 1.86, fz), lerp(.05, .28, fz)), pole: V(1, -.4, .2) } }, look: { yaw: lerp(0, -.12, k), roll: .1 * k }, face: { open: fz * .7, brow: lerp(.8, -.6, k), wide: fz * .6, half: k > .9 && t > 50.90 } });
      pose(BRI, { pos: I_(lerp(-.62, -.44, k), .32, -2.16), head: lerp(.05, .75, k), roll: -.1 * k, hands: { L: { p: V(lerp(.06, .17, k), lerp(1.05, 1.52, k), lerp(.22, .2, k)), pole: V(1, -1, .2) }, R: { p: V(-.06, 1.07, .22), pole: PT } }, look: { yaw: lerp(0, .3, k), roll: -.05 * k }, face: { open: talk(t, on, 1) * .7, half: k > .5, smirk: .3 } }); pose(GRO, { pos: I_(.68, .32, -2.24), head: -.1, hands: { L: { p: V(.06, 1.02, .22), pole: PL }, R: { p: V(-.06, 1.04, .22), pole: PT } }, face: { teeth: 1, brow: .2 }, look: { yaw: -.1 + .05 * Math.sin(t) } }); break; }
    case 'foto': { pose(BRI, { pos: I_(-.6, .32, -2.2), head: .12, hands: { L: { p: V(.06, 1.05, .22), pole: PL }, R: { p: V(-.06, 1.07, .22), pole: PT } }, look: { roll: -.1 }, face: { smirk: 1, brow: .3 } }); pose(GRO, { pos: I_(.56, .32, -2.2), head: -.12, hands: { L: HT.hips.L, R: { p: V(-.06, 1.04, .22), pole: PT } }, look: { roll: .1 }, face: { teeth: 1, brow: .3 } }); pose(DAR, { pos: I_(0, .32, -1.98), head: 0, hands: { L: { p: V(.27, .92, .05), pole: PL }, R: { p: V(-.2, 1.5, .34), pole: V(-.3, -1, .1) } }, face: { half: true, brow: -.7 } }); VH.visible = true; DARH.forEach(o => { o.visible = false; }); VH.rotation.y = VROT; break; }
    case 'bongkar': { const x = lerp(-1.6, .5, u), y = 1.32; POLE.visible = true; POLE.position.set(x, 1.46, 3.35); [[W5, x - 1.0], [W2, x + 1.0]].forEach(([P, px], i) => pose(P, { pos: V(px, 0, 3.25), head: Math.PI / 2, run: { ph: t * 6 + i, amp: .6 }, hands: { R: { p: V(-.12, 1.52, .1), pole: V(-1, -.6, .2) } } })); pose(DAR, { pos: V(-.55, .2, -1.95), head: .1, hands: HT.hips, look: { yaw: .2 * Math.sin(t * 1.2) }, face: { smirk: .7, brow: .2 } }); hens(V(1.0, .02, 4.1), null); break; }
    case 'prasman': { pose(W3, { pos: V(1.2, 0, .72), head: -.15, lean: .12, hands: { L: HT.hips.L, R: { p: V(-.1, 1.42, .2), pole: PT } }, look: { pitch: .35, yaw: -.25 }, face: { wide: .6, brow: -.8, open: .2 } }); pose(W1, { pos: V(.4, 0, .72), head: .2, lean: .12, hands: HT.hips, look: { pitch: .32, yaw: .2 }, face: { wide: .6, brow: -.8 } }); break; }
    case 'sore': { const a = eo(seg(t, 61.00, 62.60)), w = a < .97, sw = t < 62.00, gv = eio(seg(t, 62.80, 63.30)); const x = lerp(1.5, -.42, a), low = ss(seg(t, 66.20, 66.60)), kn = seg(t, T.dikit, T.dikit + .3); BROOM.visible = true;
      pose(DAR, { pos: V(-1.42, .2, -2.5), head: sw ? .25 : lerp(.25, .75, ss(seg(t, 62.00, 62.40))), hands: { L: { p: V(.1, 1.12 + (sw ? .03 * Math.sin(t * 7) : 0), .3), pole: PL }, R: { p: V(-.12, 1.3, .22), pole: PT } }, look: { yaw: sw ? 0 : .15, pitch: sw ? .3 : gv > .5 && t < 64.10 ? .22 : 0 }, face: { smirk: sw ? .6 : t < 64.3 ? .3 : 0, brow: t > 65.70 ? -1 : sw ? .1 : -.2, wide: t > 65.70 ? .8 : 0, half: sw } }); BROOM.position.copy(bw(DAR, -.02 + (sw ? .06 * Math.sin(t * 7) : 0), 0, .34)); BROOM.rotation.set(0, .4, sw ? .16 * Math.sin(t * 7) : .05);
      const on = t > 62.95 && t < 66.10 || t > T.dikit && t < T.dikit + .5; pose(TET, { pos: V(x, .2, -2.5), head: w ? -Math.PI / 2 + .1 : -.7, run: w ? { ph: t * 7, amp: .6 } : null, hands: { R: { p: V(-.13, 1.12, lerp(.3, .42, gv)), pole: PT }, L: t > T.dikit - .2 ? { p: V(.2, 1.5, .34), pole: V(1, -.8, -.1) } : { p: V(.13, 1.12, lerp(.3, .42, gv)), pole: PL } }, look: { yaw: -.1, pitch: .02 }, face: on ? { open: talk(t, 1), smirk: .7, brow: .4 } : { teeth: 1, brow: .4 } }); hold(NASI, TET, 0, 1.12, lerp(.43, .52, gv), 0, 0, 0);
      const a2 = eo(seg(t, 63.70, 65.30)), b2 = ei(seg(t, 65.75, 66.35)), cx = lerp(1.6, -.42, a2) + 2.4 * b2; if (t > 63.70 && b2 < 1) { pose(W5, { pos: V(cx, .2, -3.42), head: b2 > 0 ? Math.PI / 2 : -Math.PI / 2, lean: .12, run: a2 < 1 || b2 > 0 ? { ph: t * 9, amp: .55 } : null, hands: b2 > 0 ? null : { L: { p: V(.2, 1.0, .36), pole: PL }, R: { p: V(-.2, 1.0, .36), pole: PT } }, face: { teeth: 1 } }); } if (t > 63.70) { CHB.visible = true; const pl = ss(seg(t, 65.30, 65.65)); if (pl < 1) { hold(CHB, W5, 0, lerp(.55, 0, pl), .5); const q = CHB.position.clone(); CHB.rotation.set(0, lerp(-Math.PI / 2, 0, pl), 0); CHB.position.copy(q).lerp(V(-.92, .2, -3.42), pl); } else { CHB.position.set(-.92, .2, -3.42); CHB.rotation.set(0, 0, 0); } } break; }
  }
}
const WBT = grp(); WBT.add(merged(bottle(0, -.11, 0, '#a8d8f0', '#2a8a6a'))); OBJ.push(WBT); let VROT = 1.4;

// —————————————————— HUD ——————————————————
function chairIcon(x, y, s) { g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.strokeStyle = '#ff6a5a'; g.lineWidth = s * .2; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-s * .55, -s); g.lineTo(-s * .45, s * .1); g.lineTo(s * .6, s * .1); g.moveTo(-s * .45, s * .1); g.lineTo(-s * .6, s); g.moveTo(s * .6, s * .1); g.lineTo(s * .7, s); g.moveTo(-s * .5, -s * .45); g.lineTo(-s * .15, -s * .45); g.stroke(); g.restore(); }
const plateTxt = (t, id, text, y, size, col, plate, t0, t1) => tag(t, id, text, W / 2, y, t0, t1, { size, color: col, plate, stagger: .012, track: 4 });
const WARM = { l11: '#ffc8d8', l15: '#ffe0a0', l19: '#a8f0c8' };
function hud(t, sh) {
  g.clearRect(0, 0, W, H); for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'aturan') stampTag(t, 'pasal', 'PASAL 1', W / 2, 270, T.palu, sh.t1 + .3, { size: 150, rot: -.05, color: '#b8202e' });
  for (const [k, n] of [['hari1', 1], ['hari2', 2], ['hari3', 3]]) if (id === k || k === 'hari3' && id === 'ruang' && t < 21.75) stampTag(t, k, 'HARI ' + n, W / 2, 250, id === k ? sh.t0 + .02 : 19.37, n === 3 ? 21.7 : sh.t1 + .3, { size: 150, rot: 0, color: ['#2a7a5a', '#c8782a', '#b8202e'][n - 1] });
  if (id === 'ekor') { report3D('n48', '48', TK48, .22, .16); }
  if (id === 'buku') reportRect('buku', 'NAMA ALAMAT Darto sini', BOOK.face, .62, .413, 1200, 800, 190, 60, 1050, 660);
  if (id === 'pintu' && t > 6.2 && t < 6.6 || id === 'sore' && t > T.dikit && t < T.dikit + .35) { const k = id === 'pintu' ? seg(t, 6.2, 6.6) : seg(t, T.dikit, T.dikit + .35), a = Math.sin(Math.PI * k); g.save(); g.globalAlpha = .5 * a; g.strokeStyle = '#ffffff'; g.lineWidth = 5; const r = mulberry(Math.floor(t * 24)); for (let i = 0; i < 26; i++) { const an = r() * TAU, r0 = 620 + r() * 260; g.beginPath(); g.moveTo(W / 2 + Math.cos(an) * r0 * .8, H / 2 + Math.sin(an) * r0 * 1.3); g.lineTo(W / 2 + Math.cos(an) * (r0 + 300) * .8, H / 2 + Math.sin(an) * (r0 + 300) * 1.3); g.stroke(); } g.restore(); }
  if (id === 'naik' || id === 'bisik') { const k = id === 'naik' ? eo(seg(t, sh.t0, sh.t0 + .5)) : 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, 250 * k); g.fillRect(0, H - 290 * k, W, 290 * k); }
  if (id === 'foto') { const m = 46, b = 250, k = eo(seg(t, T.foto, T.foto + .25)); g.save(); g.fillStyle = '#fdfcf6'; g.globalAlpha = k; g.fillRect(0, 0, W, m + 110); g.fillRect(0, H - b, W, b); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 3; g.strokeRect(m, m + 110, W - m * 2, H - b - m - 110); g.fillStyle = '#d8444e'; g.translate(W / 2, H - b / 2 - 6); g.scale(1.5, 1.5); g.beginPath(); g.moveTo(0, 26); g.bezierCurveTo(-46, -4, -30, -40, 0, -16); g.bezierCurveTo(30, -40, 46, -4, 0, 26); g.fill(); g.restore(); }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190), k = ss(seg(t, L.cue[0], L.cue[0] + .15)); gr.addColorStop(0, 'rgba(14,8,10,0)'); gr.addColorStop(.5, `rgba(14,8,10,${.52 * k})`); gr.addColorStop(1, 'rgba(14,8,10,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1]))), lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left'; const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    chairIcon(x0 + 14, SUB_Y - 2 - (lines.length - 1) * 29, 22);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(10,5,8,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = WARM[L.id] || '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); }); g.restore();
  }
}

// —————————————————— render(t) ——————————————————
function render(t) {
  const sh = shotAt(t), id = sh.id; placeAll(t, sh); cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  let shake = 0; for (const [q, k] of [[T.palu, .008], [T.palu + .32, .008], [13.85, .006], [16.5, .006], [19.35, .006], [T.prewed, .01]]) if (t >= q && t < q + 1) shake += k * Math.exp(-(t - q) * 8);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 1.6 ? .03 : .08; camera.far = 300; camera.updateProjectionMatrix();
  const lk = litOf(id), L = LIT[lk]; hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4]; key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const so = setOf(id), inside = so !== 'ds', tg = CAM.tg.clone(), ex = clamp(CAM.pos.distanceTo(tg) * .95 + 1.5, 2, id === 'antre' ? 9 : 8); if (id.startsWith('hari')) tg.set(0, 1.5, 0); if (id === 'naik') tg.copy(I_(0, 1.3, .3));
  key.position.copy(tg).add(V(...L[7]).normalize().multiplyScalar(inside ? 3.2 : 30)); key.target.position.copy(tg); key.castShadow = true;
  // under the marquee the sun arrives as soft bounce, so the canopy itself must not black out the scene
  DCAN.traverse(o => { if (o.isMesh) o.castShadow = lk === 'day' || lk === 'dayt'; }); 
  Object.assign(key.shadow.camera, { left: -ex, right: ex, top: ex, bottom: -ex, near: inside ? .05 : 5, far: inside ? 12 : 80 }); key.shadow.camera.updateProjectionMatrix(); rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); if (id === 'naik') rim.position.z = tg.z + 25; rim.target.position.copy(tg);
  const c = post.comp; c.zen.value.set(L[0]); c.hor.value.set(L[1]); c.stars.value = 0; c.time.value = t; c.hz0.value = 26; c.hz1.value = 120; c.focus.value = CAM.focus; c.aperture.value = CAM.ap; c.maxCoc.value = 1;
  const gd = post.grade; gd.sat.value = id === 'naik' || id === 'bisik' ? .92 : id === 'foto' ? 1.12 : 1.1; gd.contrast.value = id === 'naik' ? .2 : .12; gd.lift.value.setRGB(.012, .006, .016); gd.vig.value = id === 'naik' || id === 'bisik' ? .42 : id === 'foto' ? .05 : .2; gd.tint.value.setRGB(1.03, .995, .955);
  gd.flash.value = id === 'foto' ? .95 * Math.exp(-(t - T.foto) * 6) : 0;
  post.composer.render(); hud(t, sh);
}
window.render = render; window.DUR = DUR; window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

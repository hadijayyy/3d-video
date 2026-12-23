// "Fix Diet Mulai Besok" — low-poly comedy (9:16). A young man swears his diet starts tomorrow; tomorrow, breakfast is waiting.
// Fiction; every sign and brand-like print is invented.
// Sets: K (x 0, kitchen and dining table), B (x 60, bedroom).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EXTRA, EVENTS, SHOTS, shotAt, pop, subAt } from './timeline.js';
import { LIPS } from './lips.js';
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
// —————————————————— the hero: chubby, twenties, mustard T-shirt, shorts, flip-flops, hair that never behaves ——————————————————
const SK = '#e2ae86', SKD = '#cf9468', TEE = '#3f8fd0', TEED = '#2f74b0', SHO = '#4a4f62', HAIR = '#1c1512';
const BIM = person({ skin: SK, hair: { style: 'short', color: HAIR, seed: 91 }, eye: '#3a2214', brow: HAIR, shirt: TEE, lower: SHO, trousers: SHO, sleeve: TEE, forearm: SK, cuff: SK, shin: SK, shoes: '#d8443a', waist: .96 });
const HK = 1.2;   // cartoon head
BIM.neck.scale.setScalar(HK);
// one smooth, chubby body: a lathe whose rings slide forward to make the belly, with soft shirt folds
const BPR = [[.862, .2, .0], [.885, .236, .012], [.92, .262, .03], [.98, .28, .056], [1.05, .28, .068], [1.12, .264, .062], [1.19, .24, .04], [1.26, .226, .02], [1.33, .224, .008], [1.4, .216, .0], [1.45, .18, -.004], [1.485, .115, -.002], [1.5, .07, 0]];
const BPC = new THREE.CatmullRomCurve3(BPR.map(([y, r, z]) => V(r, y, z)), false, 'centripetal').getPoints(240);
const bpr = y => { for (let i = 1; i < BPC.length; i++) if (y <= BPC[i].y) { const p = BPC[i - 1], q = BPC[i], k = clamp((y - p.y) / (q.y - p.y + 1e-9), 0, 1); return [lerp(p.x, q.x, k), lerp(p.z, q.z, k)]; } return [.07, 0]; };
const bodyPt = (y, a, k = 1) => { const [r, z] = bpr(y); return V(Math.sin(a) * r * k, y, Math.cos(a) * r * .8 * k + z); };
{ const N = 46, R = 34, q = new THREE.CylinderGeometry(1, 1, 1, N, R, true), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = .862 + (p.getY(i) + .5) * .638, a = Math.atan2(p.getX(i), p.getZ(i)), fold = 1 + .006 * Math.sin(a * 6 + y * 14) * (y > 1.2 ? .4 : 1), v = bodyPt(y, a, fold); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals();
  addTo(BIM.body, [paintFn(q, (x, y) => y < .885 ? TEED : TEE), sph(.215, 0, .87, .01, SHO, 1.05, .42, .86, 26, 12), tor(.09, .012, 0, 1.485, .008, TEED, Math.PI / 2 + .1, 26)], VCS);
  BIM.body.children[0].visible = false;
  // chest print: a doughnut (of course), laid on the shirt
  const c = bodyPt(1.25, 0), up = bodyPt(1.29, 0).sub(bodyPt(1.21, 0)), tilt = Math.atan2(up.z, up.y), P_ = [new THREE.TorusGeometry(.045, .019, 8, 26).scale(1, 1, .3), new THREE.TorusGeometry(.045, .017, 8, 26).scale(1, 1, .42)].map((g_, i) => paint(g_, i ? '#f58ab4' : '#c8783a')); for (let i = 0; i < 14; i++) { const a = i * 2.4; P_.push(rbox(.005, .014, .004, 0, 0, 0, ['#ffffff', '#ffe04a', '#7ae0c0'][i % 3], .3).rotateZ(i * 1.7).translate(Math.cos(a) * .045, Math.sin(a) * .045, .0075)); }
  addTo(BIM.body, P_.map(g_ => g_.rotateX(tilt).translate(c.x, c.y, c.z + .003))); }
for (const A of BIM.arms) { A.sh.children[0].visible = false; addTo(A.sh, [cyl(.079, .082, .17, 0, -.1, 0, TEE, 18), sph(.079, 0, -.012, 0, TEE, 1, .95, 1, 16, 11), tor(.08, .006, 0, -.185, 0, TEED, Math.PI / 2, 20), cyl(.081, .081, .012, 0, -.18, 0, TEED, 18), cyl(.06, .052, .2, 0, -.2, 0, SK, 16), sph(.053, 0, -.3, 0, SK, 1, 1, 1, 12, 8)]); addTo(A.el, [sph(.053, 0, 0, 0, SK, 1, 1, 1, 14, 10), cyl(.053, .041, .22, 0, -.115, 0, SK, 16)]); }
// legs: shorts, knees, bare feet with toes; flip-flops only in the kitchen
const SANDAL = [];
for (const L of BIM.legs) { L.hp.children[0].visible = L.kn.children[0].visible = false; addTo(L.hp, [cyl(.122, .112, .34, 0, -.17, 0, SHO, 22), sph(.12, 0, -.005, 0, SHO, 1, .7, .96, 16, 10), cyl(.113, .113, .016, 0, -.338, 0, '#373b4a', 22), box(.004, .32, .022, L.s * .118, -.17, 0, '#e8ecf4'), cyl(.094, .073, .15, 0, -.345, 0, SK, 18)]);
  addTo(L.kn, [sph(.0765, 0, 0, 0, SK, 1, 1, 1, 18, 12), cyl(.0755, .05, .36, 0, -.18, 0, SK, 18), sph(.052, 0, -.12, -.026, SK, 1, 1.9, .8, 14, 10), sph(.047, 0, -.365, 0, SK, 1, 1, 1.05, 14, 9), paint(new THREE.CapsuleGeometry(.042, .12, 6, 14).rotateX(Math.PI / 2).scale(1.12, .72, 1).translate(0, -.39, .07), SK), ...[0, 1, 2, 3, 4].map(i => { const x = L.s * (-.034 + i * .0175), r = i ? .0125 - i * .0006 : .0175; return sph(r, x, -.402 + r * .4, .158 - i * .0085, SK, 1, .9, 1.35, 9, 7); })]);
  const sd = addTo(L.kn, [rbox(.108, .018, .27, 0, -.424, .052, '#d8443a', .4), rbox(.1, .006, .262, 0, -.413, .052, '#f4e4c0', .4), ...[-1, 1].map(k => tube([V(L.s * -.012, -.4, .135), V(k * .036, -.366, .085), V(k * .052, -.408, .02)], .0062, '#d8443a', 10, 6))]); SANDAL.push(sd); }
// head: pear-shaped, full cheeks, soft double chin
const hg = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
const faceR = d => { const y = d.y, low = hg(y, -.42, .46), ch = d.z > -.2 ? hg(Math.abs(d.x), .62, .34) * hg(y, -.34, .32) : 0, chin = d.z > 0 ? hg(d.x, 0, .3) * hg(y, -.82, .2) : 0; return V(d.x * .118 * (1 + .27 * low + .1 * ch), .16 + y * (y < 0 ? .136 : .142), d.z * .13 * (1 + .1 * low + .1 * ch + .12 * chin) - (y > .2 && d.z > 0 ? .004 : 0)); };
{ BIM.head.visible = false; const q = new THREE.SphereGeometry(1, 40, 30), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const v = faceR(V(p.getX(i), p.getY(i), p.getZ(i)).normalize()); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals();
  const on = (x, y, out = 0) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return faceR(V(x, y, z)).multiply(V(1 + out, 1, 1 + out)); }, blush = s => { const c = on(s * .6, -.24); return sph(.021, c.x * .985, c.y, c.z * .975, '#f09a84', 1.15, .68, .42, 14, 9); };
  addTo(BIM.neck, [paint(q, SK), sph(.084, 0, .043, .022, SK, 1.16, .5, 1.02, 30, 14), cyl(.074, .082, .07, 0, -.0, 0, SK, 20), blush(-1), blush(1), sph(.0245, 0, .142, .138, SK, 1.12, .84, .85, 16, 11), ...[-1, 1].map(s => sph(.0115, s * .02, .137, .134, SKD, 1, .8, .9, 9, 7)), ...[-1, 1].flatMap(s => [sph(.034, s * .121, .152, -.01, SK, .38, 1, .72, 14, 10), sph(.02, s * .13, .153, -.004, SKD, .25, 1, .7, 10, 7)]), tube([V(-.022, .056, .137), V(0, .052, .14), V(.022, .056, .137)], .0022, SKD, 8, 5)]); }
const tuft = (x, y, z, dx, dy, dz, L, w, k) => { const d = V(dx, dy, dz).normalize(), g = new THREE.ConeGeometry(w, L, 5, 3).scale(1, 1, .6).translate(0, L / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / L; p.setX(i, p.getX(i) + .25 * L * v * v * (hash(k, 9) - .5)); } return paint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(x, y, z), shade(HAIR, .9 + .5 * hash(k, 3))); };
const HAIRN = addTo(BIM.neck, Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 34), d = V(Math.cos(a) * r, 1 - .55 * r * r, Math.sin(a) * r * .95 - .08); return tuft(d.x * .105, .165 + d.y * .13, d.z * .118, d.x + .35, d.y * .9, d.z + .1, .034 + .026 * hash(i, 4), .021, i); }));
const HAIRW = addTo(BIM.neck, Array.from({ length: 44 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 44), d = V(Math.cos(a) * r, 1 - .7 * r * r, Math.sin(a) * r * .95 - .1); return tuft(d.x * .108, .16 + d.y * .13, d.z * .12, d.x * 1.6 + (hash(i, 6) - .3), d.y + .5 * hash(i, 7), d.z + (hash(i, 8) - .5), .074 + .05 * hash(i, 4), .021, i); })); HAIRW.visible = false;   // just out of bed
for (const e of BIM.face.eyes) { e.position.z = .1165; e.material.color.set('#e9e6de'); e.geometry = new THREE.SphereGeometry(.0245, 22, 16).scale(1.08, 1.06, .5); e.children[0].scale.set(1.35, 1.35, 1); e.children[1].scale.set(1.45, 1.45, 1); e.children[1].position.z = .0142; const gl = new THREE.Mesh(new THREE.SphereGeometry(.0032, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); gl.position.set(.005, .006, .0185); e.add(gl); }
for (const { b } of BIM.face.brows) { b.geometry = new THREE.BoxGeometry(.056, .0165, .016, 4, 1, 1); const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - 9 * Math.abs(p.getX(i))) + .004 * Math.cos(p.getX(i) * 50)); }
// talking mouth: lips, dark inside, upper teeth, tongue; opened by o.face.open. Broad toothy grin: face.teeth
const MOU = new THREE.Group(); BIM.neck.add(MOU); MOU.position.set(0, .092, .1385); MOU.rotation.x = .08;
{ const el = (rx, ry, z, hex, n = 26) => paint(new THREE.CircleGeometry(1, n).scale(rx, ry, 1).translate(0, 0, z), hex); MOU.add(mesh(mergeGeometries([el(.036, .034, 0, '#a8564a'), el(.0315, .0295, .0012, '#4a1216')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), false));
  const tg = mesh(mergeGeometries([paint(new THREE.CircleGeometry(1, 18, Math.PI, Math.PI).scale(.021, -.013, 1).rotateZ(Math.PI).scale(1, -1, 1).translate(0, -.0285, .002), '#d8606a')]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .4, side: THREE.DoubleSide }), false); MOU.add(tg);
  const th = mesh(mergeGeometries([paint(new THREE.CircleGeometry(1, 18, 0, Math.PI).scale(.0265, .0115, 1).translate(0, .0165, .0024), '#fdfcf4'), ...[-1, 0, 1].map(i => box(.0011, .01, .0008, i * .0095, .0215, .003, '#cfcabb'))]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, side: THREE.DoubleSide }), false); MOU.add(th); }
const smileOn = P => { const q = new THREE.Group(); P.neck.add(q); q.position.set(0, .106, .1425); q.rotation.x = .1; const half = (rx, ry, z, hex) => paint(new THREE.CircleGeometry(1, 22, Math.PI, Math.PI).scale(rx, ry, 1).translate(0, 0, z), hex);
  q.add(mesh(mergeGeometries([half(.051, .037, -.001, '#a8564a'), half(.047, .033, 0, '#4a1216'), half(.043, .02, .0016, '#fdfcf4'), paint(new THREE.CircleGeometry(1, 14).scale(.02, .009, 1).translate(0, -.0245, .0014), '#d8606a'), ...[-.027, -.0135, 0, .0135, .027].map(x => box(.0013, .016 - Math.abs(x) * .25, .001, x, -.009, .0024, '#cfcabb'))]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }), false)); q.visible = false; P.smile = q; };
smileOn(BIM);
const CHK = [-1, 1].map(s => { const m = mesh(mergeGeometries([paint(new THREE.SphereGeometry(.05, 22, 16), SK), sph(.021, s * .016, .008, .0405, '#f09a84', 1.15, .72, .35, 14, 9)]), VC); m.position.set(s * .083, .116, .07); BIM.neck.add(m); m.visible = false; return m; });
const CRUMB = addTo(BIM.neck, Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, r = .042 + .02 * hash(i, 3); return sph(.0035 + .0025 * hash(i, 1), Math.cos(a) * r * 1.1, .088 + Math.sin(a) * r * .75, .138 - Math.abs(Math.cos(a)) * r * .5, ['#d8953a', '#c8302a', '#f4d070', '#5a3018'][i % 4], 1.2, .8, .7, 6, 4); })); CRUMB.visible = false;
const HALO = new THREE.Group(); { const m = new THREE.Mesh(new THREE.TorusGeometry(.12, .011, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); HALO.add(m); } scene.add(HALO);
BIM.face.mouth.geometry = mergeGeometries([tube([V(-.027, .004, -.003), V(-.012, -.003, .001), V(.012, -.003, .001), V(.027, .004, -.003)], .0036, '#7a3028', 14, 7), ...[-1, 1].map(s => sph(.0045, s * .028, .0045, -.003, SKD, 1, 1, .7, 7, 5))]); BIM.face.mouth.material = VC;
const LIDS = BIM.face.eyes.map(e => { const m = mesh(mergeGeometries([paint(new THREE.SphereGeometry(.0245, 18, 12).scale(1.06, 1.0, .46), SK), tube([V(-.021, .002, .011), V(-.008, -.007, .0135), V(.008, -.007, .0135), V(.021, .002, .011)], .0026, '#2a1a14', 12, 6)]), VC, false); m.position.copy(e.position); BIM.neck.add(m); m.visible = false; return m; });
// one call for the hero: pose + mouth + cheeks
function bim(o) { const f = { ...(o.face || {}) }, op = f.open ?? 0; pose(BIM, { ...o, face: { ...f, open: 0 } }); const talkO = op > .06 && !f.teeth; MOU.visible = talkO; BIM.face.mouth.visible = !talkO && !f.teeth; MOU.scale.set(1.05 - op * .22 + (f.wideM ?? 0) * .3, .28 + op * 1.15, 1); BIM.face.mouth.position.y = .092; BIM.face.mouth.position.z = .1405; const ch = f.chew ?? 0; CHK.forEach((m, i) => { m.visible = ch > 0; const k = ch * (1 + .12 * Math.sin((f.cp ?? 0) + i * 2.4)); m.scale.set(.8 + .4 * k, .85 + .28 * k, .8 + .3 * k); }); SANDAL.forEach(m => { m.visible = !o.bare; }); BIM.face.eyes.forEach((e, i) => { LIDS[i].visible = !!f.shut; e.visible = !f.shut; }); HAIRN.visible = !o.bed; HAIRW.visible = !!o.bed; CRUMB.visible = !!f.crumb; for (const { b } of BIM.face.brows) { b.position.y += .012; b.position.z = .126; } }
const holdF = (obj, side, off = V(0, -.03, .02), rot = null) => holdAt(obj, BIM, side, off, rot);
// —————————————————— food, built like the real thing ——————————————————
const crisp = (r, sx, sy, sz, seed, pal, det = 2, amp = .32) => { const q = new THREE.IcosahedronGeometry(r, det), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, k = 1 + amp * (hash(Math.round(x * 50) + Math.round(y * 50) * 7 + Math.round(z * 50) * 13, seed) - .5); p.setXYZ(i, x * r * sx * k, y * r * sy * k, z * r * sz * k); } q.computeVertexNormals(); let n = 0; return paintFn(q, (x, y) => pal[Math.floor(hash(n++, seed + 2) * pal.length * .999)]); };
const FRY = ['#d98f34', '#e0a040', '#c87f2a', '#e8b050', '#b86f22'], CHI = ['#c8742a', '#d88a38', '#b0601e', '#e09a48', '#9a5018'];
const at = (parts, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => parts.map(q => { const c = q.clone(); if (s !== 1) c.scale(s, s, s); return c.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z); });
const bakwan = (k = 1) => [crisp(.04, 1.3, .52, 1.15, k, FRY), ...Array.from({ length: 9 }, (_, i) => crisp(.012, 1.3, .7, 1, k + i, FRY, 1).translate(Math.cos(i * .7) * .048, .002, Math.sin(i * .7) * .042)), ...Array.from({ length: 8 }, (_, i) => { const a = i * 2.4 + k, r = .03 * Math.sqrt(hash(i, k)); return rbox(.018, .0035, .0035, 0, 0, 0, ['#f07a2a', '#5a9a3a', '#f4e8c0'][i % 3], .2).rotateY(a * 2).rotateZ(.3).translate(Math.cos(a) * r, .021, Math.sin(a) * r); })];
const mendoan = (k = 1) => { const q = new THREE.CylinderGeometry(.062, .064, .007, 34, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)), K = r > .01 ? 1 + .1 * Math.sin(a * 5 + k) + .06 * Math.sin(a * 11) : 1; p.setXYZ(i, p.getX(i) * K * 1.12, p.getY(i) + (r > .05 ? .004 * Math.sin(a * 7 + k) : 0), p.getZ(i) * K * .9); } q.computeVertexNormals(); return [paint(q, '#e8b456'), rbox(.096, .016, .066, 0, .006, 0, '#d8a044', .3), ...Array.from({ length: 24 }, (_, i) => sph(.0052, -.04 + .08 * hash(i, k), .0145, -.026 + .052 * hash(i, k + 1), i % 4 ? '#ecc878' : '#c08a34', 1.3, .5, 1, 6, 4)), ...Array.from({ length: 7 }, (_, i) => rbox(.009, .0015, .0025, -.045 + .09 * hash(i, k + 3), .0165, -.03 + .06 * hash(i, k + 4), '#4f9a3a', .2))]; };
const tahuisi = (k = 1) => [crisp(.036, 1, .85, 1, k + 5, ['#d89a3c', '#e0a848', '#c88a30'], 2, .16), rbox(.045, .006, .02, 0, .028, .012, '#8a4a1a', .3), ...Array.from({ length: 7 }, (_, i) => tube([V(-.018 + i * .006, .026, .014), V(-.02 + i * .0065, .036, .02 + .004 * (i % 2)), V(-.016 + i * .006, .034, .03)], .0018, i % 3 ? '#f4f0dc' : '#f08030', 6, 4))];
const pisgor = (k = 1) => [crisp(.034, 1.9, .55, .82, k + 9, FRY, 2, .2), ...Array.from({ length: 6 }, (_, i) => crisp(.009, 1.4, .7, 1, k + i * 3, FRY, 1).translate(-.05 + i * .02, -.004, .024 * (i % 2 ? 1 : -1)))];
const cabe = (k = 1) => [tube([V(-.022, 0, 0), V(-.006, .005, .003), V(.01, .003, .004), V(.026, -.002, 0)], .0044, k % 3 ? '#4f9a30' : '#d8402a', 10, 6), tube([V(-.022, 0, 0), V(-.032, .004, -.001)], .0016, '#8ab84a', 4, 4)];
const plate = (r, hex = '#f8f6f0', rim = '#4a86b8') => [lathe([[0, .004], [r * .6, .004], [r * .72, .012], [r, .024], [r * .99, .028], [r * .7, .017], [r * .58, .01], [0, .01]], 34, hex), tor(r * .93, .0022, 0, .0255, 0, rim, Math.PI / 2, 40)];
const paperS = (r, hex) => { const q = new THREE.CircleGeometry(r, 30).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 1; i < p.count; i++) { const a = i / 30 * TAU; p.setY(i, .01 + .022 * Math.abs(Math.sin(a * 4)) + .008 * Math.sin(a * 9)); const k = 1 + .1 * Math.cos(a * 4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } q.computeVertexNormals(); return paint(q, hex); };
const gorengan = () => [...plate(.19), paperS(.17, '#c8a070').translate(0, .012, 0), ...at(bakwan(1), -.07, .05, .06, .3), ...at(bakwan(2), .02, .048, .1, 1.4), ...at(bakwan(3), -.02, .085, .03, 2, .3), ...at(mendoan(1), .08, .05, .03, .4, .25), ...at(mendoan(2), .06, .07, -.03, 1.1, -.5), ...at(mendoan(3), .0, .1, -.05, .2, -.75), ...at(tahuisi(1), -.1, .058, -.02, .6), ...at(tahuisi(2), -.05, .06, -.08, 2), ...at(tahuisi(3), .01, .13, .01, .2), ...at(pisgor(1), .1, .055, .1, .8), ...at(pisgor(2), .03, .098, .075, -.35, .1), ...at(pisgor(3), -.08, .1, .02, 1.2, .15), ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => at(cabe(i + 1), [-.12, -.03, .13, .05, .12, -.05, .0][i], [.045, .115, .05, .137, .09, .135, .05][i], [.1, .1, -.06, -.02, -.0, .055, .15][i], i * 1.3))];
const riceG = (r, seed = 1) => [paint(new THREE.SphereGeometry(r, 22, 10, 0, TAU, 0, Math.PI / 2).scale(1, .72, 1), '#fbf9f0'), ...Array.from({ length: 170 }, (_, i) => { const a = i * 2.39996, u = (i + .5) / 170, y = u, rr = Math.sqrt(1 - y * y); return paint(new THREE.CapsuleGeometry(.0024, .007, 2, 5).rotateZ(hash(i, seed) * 3).rotateY(hash(i, seed + 1) * 6).translate(Math.cos(a) * rr * r * 1.005, y * r * .725, Math.sin(a) * rr * r * 1.005), i % 5 ? '#ffffff' : '#efe9d8'); })];
const leafG = (L, w, hex = '#4f9a44') => { const q = new THREE.PlaneGeometry(L, w, 22, 6).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / L * 2, k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))); p.setZ(i, p.getZ(i) * k); p.setY(i, .006 * Math.sin(u * 5) + .25 * Math.abs(p.getZ(i)) * .4); } q.computeVertexNormals(); return paintFn(q, (x, y, z) => (Math.abs(z) < .006 ? '#a8cc70' : Math.floor(x * 90) % 3 ? hex : shade(hex, .85))); };
const geprek = () => [...plate(.2, '#f4f1e6', '#c8443a'), ...at([leafG(.36, .26)], 0, .022, 0, .3), ...at(riceG(.075), -.075, .026, -.035), ...at([paint(new THREE.SphereGeometry(.0745, 1, 1), '#fff')], 0, -5, 0),
  // the smashed, craggy chicken
  ...Array.from({ length: 15 }, (_, i) => { const a = i * 2.4, r = .062 * Math.sqrt((i + .5) / 15); return crisp(.026 + .01 * hash(i, 2), 1.15, .72, 1.05, i + 20, CHI, 2, .5).translate(.055 + Math.cos(a) * r * 1.2, .044 + .014 * hash(i, 5), .02 + Math.sin(a) * r); }), ...Array.from({ length: 26 }, (_, i) => crisp(.0085, 1.2, .8, 1, i + 60, CHI, 1, .5).translate(.055 + Math.cos(i * 2.4) * .078, .034 + .02 * hash(i, 8), .02 + Math.sin(i * 2.4) * .07)), bar(V(.12, .05, .05), V(.162, .064, .085), .0065, '#f4ead4', 8), sph(.0105, .164, .066, .083, '#f4ead4', 1, 1, 1, 8, 6), sph(.0105, .16, .063, .092, '#f4ead4', 1, 1, 1, 8, 6),
  // chilli paste: chunks, oil, seeds
  ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = .05 * Math.sqrt((i + .5) / 26); return crisp(.0145 + .006 * hash(i, 3), 1.3, .55, 1.1, i + 90, ['#c8241c', '#e03a26', '#a81a16', '#e85a34'], 1, .5).translate(.05 + Math.cos(a) * r * 1.2, .072 + .006 * hash(i, 1), .018 + Math.sin(a) * r); }), ...Array.from({ length: 30 }, (_, i) => sph(.0022, .05 + (hash(i, 11) - .5) * .11, .082 + .003 * hash(i, 13), .018 + (hash(i, 12) - .5) * .085, '#f8dc8a', 1.4, .5, 1, 5, 4)), ...at(cabe(3), .03, .087, .02, .7), ...at(cabe(1), .075, .086, -.004, 2.2),
  ...[0, 1, 2, 3].flatMap(i => at([cyl(.024, .024, .004, 0, 0, 0, '#dff0b8', 20), tor(.0235, .0018, 0, .0005, 0, '#3f8a34', Math.PI / 2, 22), ...[0, 1, 2, 3, 4, 5].map(k => sph(.0022, Math.cos(k) * .012, .0025, Math.sin(k) * .012, '#f4f8dc', 1.6, .5, 1, 5, 4))], -.11 + i * .028, .034 + i * .004, .1 + .006 * i, 0, .5)), ...[0, 1, 2, 3, 4].flatMap(i => at([leafG(.042, .022, '#3f9a40')], -.03 + i * .022, .034 + .004 * i, .128 - .006 * i, i * 1.1, .3))];
// martabak manis: thick yellow crumpet, brown crust with pores, chocolate, cheese and peanuts in the fold
const MW = .07, mpiece = (k = 1) => [rbox(MW, .0055, .058, 0, .003, 0, '#a8622a', .3), rbox(MW, .02, .058, 0, .0145, 0, '#f0c45a', .15), ...Array.from({ length: 14 }, (_, i) => cyl(.0013, .0013, .013, -MW / 2 + .005 + i * .0046, .015, .0291, i % 2 ? '#d8a43c' : '#f8dc8a', 5)), rbox(MW * .99, .0075, .059, 0, .028, 0, '#4a2412', .3), ...Array.from({ length: 12 }, (_, i) => rbox(.007, .0045, .004, -MW / 2 + .006 + i * .0054, .029 + .002 * (i % 2), .0295, ['#e8c890', '#3a1a0c', '#f8e6a0'][i % 3], .3)), rbox(MW, .02, .058, 0, .0415, 0, '#f0c45a', .15), ...Array.from({ length: 14 }, (_, i) => cyl(.0013, .0013, .013, -MW / 2 + .005 + i * .0046, .0415, .0291, i % 2 ? '#d8a43c' : '#f8dc8a', 5)), rbox(MW, .0055, .058, 0, .053, 0, '#a8622a', .3), rbox(MW * .94, .003, .053, 0, .0565, 0, '#c07a34', .3), ...Array.from({ length: 16 }, (_, i) => cyl(.0022 + .0012 * hash(i, k), .002, .0012, (hash(i, k + 1) - .5) * MW * .85, .0583, (hash(i, k + 2) - .5) * .046, '#8a4a1c', 7)), ...Array.from({ length: 16 }, (_, i) => rbox(.0085, .0022, .0022, 0, 0, 0, i % 2 ? '#3a1a0c' : '#fbe9a0', .3).rotateY(hash(i, k + 5) * 6).translate((hash(i, k + 6) - .5) * MW * .8, .0597, (hash(i, k + 7) - .5) * .044))];
const martabak = () => [box(.34, .004, .28, 0, .002, 0, '#e8dcc0'), ...[-1, 1].flatMap(s => [box(.004, .05, .28, s * .17, .025, 0, '#f4ead2'), box(.34, .05, .004, 0, .025, s * .14, '#f4ead2')]), box(.34, .24, .004, 0, .165, -.178, '#f4ead2').rotateX(0), box(.3, .006, .003, 0, .24, -.1745, '#d8443a'), box(.3, .006, .003, 0, .1, -.1745, '#d8443a'), tor(.05, .006, 0, .17, -.1745, '#e8a92e', 0, 26), ...[0, 1, 2, 3].flatMap(i => [0, 1].flatMap(j => (i === 3 && j === 1) ? [] : at(mpiece(i * 2 + j), -.115 + i * .077, .005, -.065 + j * .122, 0))), ...at(mpiece(12), .118, .052, .064, .25, .42), ...[0, 1, 2, 3, 4].map(i => tube([V(-.15 + i * .062, .066, -.1), V(-.12 + i * .062, .067, -.03), V(-.15 + i * .062, .066, .04), V(-.125 + i * .062, .066, .09)], .003, '#fffdf4', 18, 5))];
const donut = (gl = '#f08ab0', k = 1) => [paint(new THREE.TorusGeometry(.034, .02, 12, 26).rotateX(Math.PI / 2).scale(1, .95, 1).translate(0, .019, 0), '#d8924a'), (() => { const q = new THREE.TorusGeometry(.034, .0205, 12, 34, TAU).rotateX(Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .001 + .004 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 7 + k)) { p.setX(i, p.getX(i) * .985); p.setZ(i, p.getZ(i) * .985); p.setY(i, Math.max(p.getY(i), -.002)); } q.computeVertexNormals(); return paint(q.translate(0, .021, 0), gl); })(), ...Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, r = .034 + (hash(i, k) - .5) * .022; return rbox(.0085, .0025, .0025, 0, 0, 0, ['#ffffff', '#ffe04a', '#5ac8e8', '#7ad85a'][i % 4], .3).rotateY(i * 1.9).translate(Math.cos(a) * r, .0415 - Math.abs(r - .034) * .35, Math.sin(a) * r); })];
const donuts = () => [...plate(.15, '#f8f6f0', '#e07a9a'), ...at(donut('#f08ab0', 1), -.055, .02, .03), ...at(donut('#5a2f1a', 2), .05, .02, .045), ...at(donut('#f8f0dc', 3), .0, .02, -.055), ...at(donut('#8ad0b0', 4), .005, .058, .01, 1, .12)];
const egg = () => [(() => { const q = new THREE.CircleGeometry(.05, 30).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 1; i < p.count; i++) { const a = i / 30 * TAU, k = 1 + .14 * Math.sin(a * 3) + .07 * Math.sin(a * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, -.004); } q.computeVertexNormals(); return paint(q, '#fdfbf2'); })(), sph(.02, .004, .004, 0, '#f8a81e', 1, .6, 1, 16, 10), ...Array.from({ length: 16 }, (_, i) => crisp(.006, 1.2, .5, 1, i, ['#c88a3a', '#e0b060'], 1).translate(Math.cos(i * .39) * .054 * (1 + .12 * Math.sin(i * 1.2)), -.002, Math.sin(i * .39) * .054))];
const mie = () => [...plate(.17, '#f8f6f0', '#5a9a5a'), ...Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = .02 + .05 * hash(i, 1), h = .03 + .032 * hash(i, 2); return tube(Array.from({ length: 6 }, (_, k) => V(Math.cos(a + k * 1.1) * (r + .02 * hash(k, i)), h + .01 * Math.sin(k * 2 + i) - .012 * (r / .07), Math.sin(a + k * 1.1) * (r + .02 * hash(k, i + 3)))), .0042, ['#c8842e', '#d8983c', '#b8701e'][i % 3], 26, 5); }), ...at(egg(), 0, .078, 0), ...Array.from({ length: 9 }, (_, i) => rbox(.02, .003, .009, 0, 0, 0, ['#5aa83a', '#f07a2a', '#d8402a'][i % 3], .3).rotateY(i).translate(Math.cos(i * 2.4) * .075, .045, Math.sin(i * 2.4) * .075)), ...[0, 1, 2].flatMap(i => at([cyl(.02, .02, .003, 0, 0, 0, '#dff0b8', 16), tor(.0195, .0016, 0, 0, 0, '#3f8a34', Math.PI / 2, 18)], .1, .034 + i * .005, -.03 + i * .024, 0, .3))];
const bakso = () => [lathe([[0, 0], [.05, 0], [.05, .012], [.085, .04], [.108, .085], [.102, .085], [.08, .045], [0, .03]], 30, '#f8f4ea'), tor(.105, .003, 0, .084, 0, '#3a7ac0', Math.PI / 2, 34), cyl(.098, .096, .004, 0, .073, 0, '#d8a85a', 30), ...[[-.04, .02, .03], [.035, .035, .032], [.0, -.04, .036], [.05, -.03, .026], [-.055, -.03, .025]].map(([x, z, r], i) => crisp(r, 1, .95, 1, i + 7, ['#a8846a', '#b8947a', '#9a7860'], 3, .06).translate(x, .078, z)), ...Array.from({ length: 12 }, (_, i) => tube(Array.from({ length: 5 }, (_, k) => V(Math.cos(i * 2.4 + k) * .06, .077 + .005 * Math.sin(k * 3 + i), Math.sin(i * 2.4 + k) * .06)), .0024, '#f8e8b0', 16, 4)), ...Array.from({ length: 16 }, (_, i) => rbox(.007, .0025, .004, Math.cos(i * 2.4) * .08 * hash(i, 4), .079 + .02 * (i % 5 === 0 ? 1 : 0), Math.sin(i * 2.4) * .08 * hash(i, 5), i % 3 ? '#5ab03a' : '#c8883a', .3))];
const sateS = (k = 1) => [cyl(.0016, .0016, .2, 0, 0, 0, '#d8b880', 5).rotateZ(Math.PI / 2), ...[0, 1, 2, 3].map(i => crisp(.0145, 1.15, .85, 1, k * 5 + i, ['#8a4a1e', '#a86030', '#6a3414', '#b87838'], 2, .3).translate(-.075 + i * .026, 0, 0))];
const sate = () => [...plate(.17, '#f4f1e6', '#8a5a34'), ...[0, 1, 2, 3, 4].flatMap(i => at(sateS(i), .01, .036 + (i % 2) * .006, -.075 + i * .036, .06 * (i - 2))), ...at([crisp(.05, 1.5, .18, 1, 3, ['#a8642a', '#b87434', '#8a4e1e'], 3, .2)], -.04, .05, .0), ...Array.from({ length: 14 }, (_, i) => rbox(.006, .003, .005, -.04 + (hash(i, 1) - .5) * .12, .06, (hash(i, 2) - .5) * .07, i % 3 ? '#e8d0a0' : '#5ab03a', .3)), ...[0, 1, 2].flatMap(i => at([rbox(.03, .024, .024, 0, 0, 0, '#f4f0e0', .15)], .1, .036, -.05 + i * .045, i))];
const esteh = () => [lathe([[0, 0], [.03, 0], [.036, .12], [.0345, .12], [.0285, .006], [0, .006]], 20, '#e4f2f4'), cyl(.0335, .0285, .1, 0, .058, 0, '#b8581c', 20), cyl(.034, .034, .002, 0, .109, 0, '#d8803a', 20), ...[0, 1, 2, 3].map(i => rbox(.017, .017, .017, 0, 0, 0, '#f0fafc', .2).rotateY(i).rotateZ(i * .4).translate(Math.cos(i * 1.6) * .015, .11 + .003 * (i % 2), Math.sin(i * 1.6) * .015)), bar(V(.0, .02, .0), V(.028, .175, .01), .003, '#e8443a', 7)];
const krupuk = (k = 1) => { const P_ = []; for (let r = 0; r < 4; r++) { const R = .012 + r * .0125, n = 6 + r * 3; P_.push(tube(Array.from({ length: n * 4 + 1 }, (_, i) => { const a = i / (n * 4) * TAU; return V(Math.cos(a) * (R + .0045 * Math.sin(a * n)), .004 * Math.sin(a * 3 + r + k), Math.sin(a) * (R + .0045 * Math.sin(a * n))); }), .0056, r % 2 ? '#fbf3e0' : '#f4e6c8', n * 8, 5)); } return P_; };
const kaleng = () => [box(.2, .24, .2, 0, .125, 0, '#d8443a'), box(.204, .03, .204, 0, .015, 0, '#b8322a'), box(.204, .012, .204, 0, .245, 0, '#b8322a'), cyl(.075, .08, .035, 0, .268, 0, '#c8ced6', 22), sph(.014, 0, .292, 0, '#8a929c'), box(.15, .15, .004, 0, .13, .101, '#f8f0dc'), box(.13, .13, .004, 0, .13, .102, '#8a5a3a'), ...[0, 1, 2, 3, 4, 5].flatMap(i => at(krupuk(i), -.034 + (i % 2) * .068, .085 + Math.floor(i / 2) * .045, .104, 0, Math.PI / 2, 0, .52)), box(.14, .005, .006, 0, .2, .108, '#e8e4d8'), box(.14, .005, .006, 0, .06, .108, '#e8e4d8')];
const F_ = (fn, par = scene) => { const q = new THREE.Group(); q.add(merged(fn())); par.add(q); return q; };
const food = { gorengan: F_(gorengan), geprek: F_(geprek), martabak: F_(martabak), donuts: F_(donuts), mie: F_(mie), bakso: F_(bakso), sate: F_(sate), esteh: F_(esteh), esteh2: F_(esteh), kaleng: F_(kaleng), gorengan2: F_(gorengan), donuts2: F_(donuts), sate2: F_(sate), bakso2: F_(bakso), mie2: F_(mie), geprek2: F_(geprek), martabak2: F_(martabak) };
const BITE = { bakwan: F_(() => at(bakwan(5), 0, 0, 0, 0, 0, 0, 1.35)), mend: F_(() => at(mendoan(5), 0, 0, 0, 0, 0, 0, 1.2)), mart: F_(() => at(mpiece(4), 0, -.03, 0, 0, 0, 0, 1.35)), donut: F_(() => at(donut('#f08ab0', 6), 0, -.02, 0, 0, 0, 0, 1.25)), sate: F_(() => sateS(7)), drum: F_(() => [crisp(.045, 1.25, .9, .9, 4, CHI, 3, .35), bar(V(.045, 0, 0), V(.12, .0, 0), .009, '#f4ead4', 8), sph(.014, .122, .007, 0, '#f4ead4'), sph(.014, .122, -.007, .004, '#f4ead4'), ...Array.from({ length: 10 }, (_, i) => crisp(.011, 1.2, .6, 1, i + 30, ['#c8241c', '#e03a26'], 1, .5).translate(-.02 + (hash(i, 1) - .5) * .06, .036, (hash(i, 2) - .5) * .05))]), krup: F_(() => at(krupuk(3), 0, 0, 0, 0, 0, 0, 1.3)) };
const ALLFOOD = [...Object.values(food), ...Object.values(BITE)];
// a rain of food: instanced
const RAIN = [krupuk(1), bakwan(2), mendoan(3), donut('#f08ab0', 4), tahuisi(4), cabe(3)].map((p, k) => { const n = [34, 16, 16, 14, 12, 26][k], m = new THREE.InstancedMesh(mergeGeometries(p.map(q => q.index ? q.toNonIndexed() : q).map(q => { for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(a)) q.deleteAttribute(a); return q; })), VC, n); m.castShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
// —————————————————— plump hands with real poses: point, thumb-up, grip (they replace the open hand) ——————————————————
const cap = (r, L, x, y, z, rx = 0, rz = 0, hex = SK) => paint(new THREE.CapsuleGeometry(r, L, 4, 9).rotateX(rx).rotateZ(rz).translate(x, y, z), hex);
const nail = (x, y, z, rx = 0) => paint(new THREE.SphereGeometry(.0062, 8, 6).scale(1, 1.2, .4).rotateX(rx).translate(x, y, z), '#f0c8a8');
const HANDG = {
  // wrist at the origin, fingers towards +y, palm towards +z
  point: s => [rbox(.078, .078, .046, 0, .045, 0, SK, .42), sph(.03, 0, .0, 0, SK, 1.1, 1, .8, 12, 8), cap(.0125, .056, -s * .026, .118, 0), nail(-s * .026, .148, -.011), ...[-.004, .015, .032].map((x, i) => [cap(.0128, .02, s * x, .075 - i * .003, .022, .2), cap(.0118, .014, s * x, .056 - i * .003, .034, .2)]).flat(), cap(.013, .036, -s * .014, .05, .038, 0, s * 1.05)],
  // a fist seen from the front: four stacked fingers, thumb up along +y
  thumb: s => [rbox(.062, .086, .07, 0, .0, -.012, SK, .4), ...[0, 1, 2, 3].map(i => cap(.0125, .038, s * .002, .032 - i * .0215, .026 - .0015 * i, 0, Math.PI / 2)), ...[0, 1, 2, 3].map(i => cap(.0118, .02, -s * .026, .032 - i * .0215, .012, Math.PI / 2, 0)), cap(.0155, .036, s * .012, .076, -.002, .05, s * .08), sph(.0165, s * .0155, .104, -.006, SK, 1, 1.15, 1, 10, 8), nail(s * .015, .107, -.021)],
  // gripping something between thumb and fingers; the object sits at (0, .085, .03)
  grip: s => [rbox(.076, .072, .042, 0, .04, 0, SK, .42), sph(.03, 0, 0, 0, SK, 1.1, 1, .8, 12, 8), ...[-.028, -.009, .01, .028].map(x => [cap(.0122, .026, x, .092, .008, .5), cap(.0112, .02, x, .114, .031, 1.25)]).flat(), cap(.0135, .036, -s * .034, .064, .03, .75, 0)],
};
const HND = BIM.arms.map(A => { const o = {}; for (const k in HANDG) { const q = grp(A.el); q.add(merged(HANDG[k](A.s))); q.position.set(0, -.255, 0); q.visible = false; o[k] = q; } const wr = addTo(A.el, [cyl(.042, .039, .07, 0, -.225, 0, SK, 12)]); return { o, wr, base: A.el.children[0], A }; });
const _qh = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _eu = new THREE.Euler();
// hand('R', 'thumb', [rx, ry, rz]) in body space; without a rotation the hand simply continues the forearm
function hand(side, kind = null, e = null) { const h = HND[side === 'L' ? 1 : 0]; h.base.visible = !kind; for (const k in h.o) h.o[k].visible = k === kind; if (!kind) return null; const q = h.o[kind]; BIM.g.updateMatrixWorld(true);
  if (e && e.isVector3) { BIM.body.getWorldQuaternion(_qh).multiply(_qp.setFromUnitVectors(V(0, 1, 0), e.clone().normalize())); h.A.el.getWorldQuaternion(_qp).invert(); q.quaternion.copy(_qp.multiply(_qh)); } else if (e) { BIM.body.getWorldQuaternion(_qh).multiply(_qp.setFromEuler(_eu.set(...e))); h.A.el.getWorldQuaternion(_qp).invert(); q.quaternion.copy(_qp.multiply(_qh)); } else q.quaternion.setFromEuler(_eu.set(Math.PI, 0, 0)); q.updateMatrixWorld(true); return q; }
const inHand = (obj, side, kind = 'grip', y = .098, z = .036, r = [0, 0, 0]) => { const q = HND[side === 'L' ? 1 : 0].o[kind]; obj.visible = true; obj.position.copy(q.localToWorld(V(0, y, z))); q.getWorldQuaternion(obj.quaternion); obj.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]); };
// —————————————————— K (x 0): kitchen with a fridge, dining table in front ——————————————————
const K = set('k'); let KWIN, BWIN; const LAMPG = grp(K); const FRX = -1.42, TBZ = 1.6, TBX = .28;
const NOTETX = ctex(420, 420, (c, w, h) => { c.fillStyle = '#ffe45a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(160,120,0,.12)'; c.fillRect(0, h * .86, w, h * .14); c.save(); c.translate(w / 2, h / 2); c.rotate(-.04); ctext(c, 'DIET', 0, -92, FONT(600, 142), '#c41c24'); ctext(c, 'MULAI', 0, 22, FONT(600, 84), '#1d2330'); ctext(c, 'BESOK', 0, 112, FONT(600, 92), '#1d2330'); c.strokeStyle = '#c41c24'; c.lineWidth = 9; c.beginPath(); c.moveTo(-150, 172); c.quadraticCurveTo(0, 150, 152, 174); c.stroke(); c.restore(); });
const FLYTX = ctex(640, 860, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e8362e'); q.addColorStop(1, '#a8161c'); c.fillStyle = q; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w / 2, 400); for (let i = 0; i < 20; i++) { c.rotate(TAU / 20); c.fillStyle = i % 2 ? 'rgba(255,210,90,.35)' : 'rgba(255,240,180,.16)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-90, -620); c.lineTo(90, -620); c.fill(); } c.restore();
  ctext(c, 'PROMO', w / 2, 142, FONT(600, 118), '#ffe45a'); ctext(c, 'MARTABAK', w / 2, 246, FONT(600, 98), '#ffffff');
  for (let i = 0; i < 3; i++) { const y = 556 - i * 88; c.fillStyle = '#8a4a1c'; c.beginPath(); c.roundRect(110 + i * 18, y, 420 - i * 36, 88, 14); c.fill(); c.fillStyle = '#f4cc62'; c.beginPath(); c.roundRect(118 + i * 18, y + 12, 404 - i * 36, 64, 10); c.fill(); c.fillStyle = '#4a2412'; c.fillRect(118 + i * 18, y + 36, 404 - i * 36, 17); c.fillStyle = '#d8a43c'; for (let k = 0; k < 26 - i * 2; k++) { c.fillRect(126 + i * 18 + k * 15, y + 15, 4, 18); c.fillRect(126 + i * 18 + k * 15, y + 55, 4, 18); } }
  c.fillStyle = '#ffe45a'; c.beginPath(); c.roundRect(60, 676, w - 120, 142, 26); c.fill(); ctext(c, 'HARI INI!', w / 2, 754, FONT(600, 100), '#a8161c'); });
const FR = grp(K), FDOOR = grp(FR), NOTE = grp(FDOOR), FLY = grp(FDOOR), FRF = grp(FR); FR.position.set(FRX, 0, 0);
{ const P_ = [...Array.from({ length: 12 }, (_, i) => Array.from({ length: 12 }, (_, j) => box(.49, .04, .49, -2.75 + i * .5, -.02, -1.35 + j * .5, (i + j) % 2 ? '#ecdcc0' : '#d0a878'))).flat(), box(6.2, 3.2, .1, 0, 1.6, -1.6, '#8fc4bc').translate(0, 0, 0), box(.1, 3.2, 6.4, -2.95, 1.6, 1.5, '#7db4ac'), box(.1, 3.2, 6.4, 2.95, 1.6, 1.5, '#7db4ac'), box(6.2, .1, 6.4, 0, 3.2, 1.5, '#f6efe0'), box(6.2, 3.2, .1, 0, 1.6, 4.6, '#7db4ac'), box(6.0, .1, .04, 0, .05, -1.54, '#f4ecdc'), ...Array.from({ length: 20 }, (_, i) => Array.from({ length: 4 }, (_, j) => rbox(.192, .142, .02, -.86 + i * .2, .98 + j * .15, -1.54, hash(i + j * 31, 4) > .16 ? '#fbf6ea' : hash(i, j) > .5 ? '#f0a050' : '#4f9a92', .15))).flat()];
  // counter with drawers, sink, stove, hood
  P_.push(box(3.86, .84, .6, 1.02, .43, -1.27, '#e8c896'), rbox(3.92, .06, .66, 1.02, .88, -1.25, '#f4efe4', .3), ...cabinetDoors(1.02, .42, -.96, 3.86, .72, 7, '#e8c896', '#6a4a2a'), box(3.9, .08, .5, 1.02, .04, -1.27, '#6a4a34'));
  P_.push(rbox(.68, .02, .5, .35, .915, -1.25, '#2a2d34', .3), ...[-1, 1].flatMap(s => [tor(.085, .012, .35 + s * .17, .935, -1.25, '#15171c', Math.PI / 2, 20), tor(.045, .009, .35 + s * .17, .935, -1.25, '#15171c', Math.PI / 2, 14), ...[0, 1, 2, 3].map(k => box(.16, .012, .012, 0, 0, 0, '#15171c').rotateY(k * Math.PI / 4).translate(.35 + s * .17, .944, -1.25))]), ...[-.2, -.07, .07, .2].map(x => cyl(.02, .022, .025, 0, 0, 0, '#d8dce0', 12).rotateX(Math.PI / 2).translate(.35 + x, .905, -.93)));
  // pot, wok on the stove
  P_.push(lathe([[0, 0], [.1, 0], [.115, .015], [.115, .13], [.12, .135], [.11, .135], [.105, .02], [0, .012]], 24, '#c8d0d8').translate(.18, .95, -1.25), cyl(.118, .118, .012, .18, 1.09, -1.25, '#a8b0b8', 24), sph(.018, .18, 1.11, -1.25, '#2a2d34'), ...[-1, 1].map(s => tor(.025, .008, .18 + s * .13, 1.05, -1.25, '#2a2d34', 0, 12)), lathe([[0, 0], [.06, .004], [.13, .045], [.165, .09], [.16, .092], [.12, .05], [0, .01]], 26, '#3a3f48').translate(.52, .95, -1.25), bar(V(.68, 1.035, -1.22), V(.88, 1.09, -1.12), .014, '#5a3a22', 8));
  P_.push(rbox(.72, .5, .4, .35, 2.12, -1.36, '#e8e4dc', .1), rbox(.86, .1, .52, .35, 1.86, -1.3, '#c8ccd0', .2), box(.3, .012, .01, .35, 1.86, -1.036, '#2a2d34'));
  // wall cabinets, shelf with jars, hanging tools
  P_.push(box(.86, .62, .34, -.46, 2.16, -1.38, '#e8c896'), ...cabinetDoors(-.46, 2.16, -1.2, .86, .56, 2, '#e8c896', '#6a4a2a'), rbox(.94, .035, .24, 2.42, 1.98, -1.45, '#8a5a34', .2), ...[0, 1, 2, 3, 4].flatMap(i => { const x = 2.08 + i * .17, c = ['#c8402a', '#e8b83a', '#6a9a3a', '#8a5a34', '#f4f0e4'][i]; return [cyl(.055, .055, .13, x, 2.065, -1.45, '#dfeef0', 14), cyl(.05, .05, .09, x, 2.05, -1.45, c, 14), cyl(.058, .058, .022, x, 2.142, -1.45, '#6a4a2a', 14)]; }), bar(V(-.88, 1.72, -1.5), V(-.05, 1.72, -1.5), .009, '#6a7078'));
  [0, 1, 2, 3, 4].forEach(i => { const x = -.8 + i * .16, c = '#aeb6be'; P_.push(bar(V(x, 1.72, -1.49), V(x, 1.5, -1.49), .006, i % 2 ? '#8a5a34' : c, 6)); P_.push(i % 3 === 0 ? sph(.042, x, 1.46, -1.49, c, 1, 1, .4, 12, 8) : i % 3 === 1 ? rbox(.055, .1, .008, x, 1.45, -1.49, c, .2) : tor(.038, .006, x, 1.46, -1.49, c, 0, 14)); });
  // sink, dish rack, rice cooker, fruit bowl, chopping board, bottles
  P_.push(rbox(.56, .02, .4, 1.4, .912, -1.24, '#c8d0d6', .3), rbox(.46, .02, .3, 1.4, .92, -1.23, '#8a949c', .3), tube([V(1.4, .92, -1.44), V(1.4, 1.2, -1.44), V(1.4, 1.26, -1.36), V(1.4, 1.2, -1.27)], .014, '#d8dee4', 16, 8), ...[-1, 1].map(s => cyl(.02, .02, .05, 1.4 + s * .09, .94, -1.44, '#d8dee4', 10)));
  P_.push(...[0, 1, 2, 3].map(i => cyl(.1, .1, .008, 0, 0, 0, i % 2 ? '#f8f6f0' : '#dce8f0', 24).rotateZ(Math.PI / 2 - .15).translate(1.86 + i * .045, 1.02, -1.28)), rbox(.3, .03, .32, 1.94, .925, -1.28, '#6ab0a8', .3));
  P_.push(sph(.16, 2.5, 1.0, -1.24, '#fbf8f0', 1, .72, 1, 24, 14), cyl(.155, .13, .1, 2.5, .96, -1.24, '#e8745a', 24), sph(.02, 2.5, 1.12, -1.24, '#e8745a'), rbox(.06, .05, .02, 2.5, .96, -1.09, '#3a2a22', .3), bar(V(2.38, 1.1, -1.24), V(2.62, 1.1, -1.24), .01, '#c8c2b4', 6));
  P_.push(...mv(bottle(0, 0, 0, '#5a2a14', '#e8c040'), -.72, .91, -1.36, 0, 1.15), ...mv(bottle(0, 0, 0, '#c8302a', '#f8f0dc'), -.6, .91, -1.38, 0, 1.05), ...mv(bottle(0, 0, 0, '#d8a83a', '#4a8a4a'), -.49, .91, -1.36, 0, 1.2), rbox(.3, .22, .02, 0, 0, 0, '#c8935a', .2).rotateX(-.18).translate(-.24, 1.03, -1.49), rbox(.3, .02, .2, -.42, .92, -1.12, '#c8935a', .3), ...[0, 1, 2].map(i => sph(.03, -.5 + i * .06, .955, -1.1, ['#c8364a', '#d8503a', '#c8364a'][i], 1, .9, 1, 10, 7)));
  // wall calendar and clock area handled below; ceiling lamp over the table
  LAMPG.add(merged([bar(V(TBX, 3.15, TBZ - .1), V(TBX, 2.62, TBZ - .1), .008, '#3a3a3a', 6), lathe([[.02, .16], [.05, .15], [.14, .06], [.2, 0], [.192, 0], [.13, .055], [.04, .14]], 26, '#f0a050').translate(TBX, 2.47, TBZ - .1), sph(.05, TBX, 2.5, TBZ - .1, '#fff4d8', 1, 1.2, 1)]));
  // dining table with a checked cloth border, plus the chair he sits on
  P_.push(rbox(1.56, .05, 1.16, TBX, .735, TBZ, '#b8763e', .3), ...[...Array(16)].map((_, i) => box(.09, .003, 1.11, TBX - .71 + i * .0947, .762, TBZ, i % 2 ? '#c8854a' : '#bc7a42')), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.04, .028, .7, TBX + a * .7, .36, TBZ + b * .5, '#8a5226', 10)), box(1.36, .09, .03, TBX, .67, TBZ + .52, '#a0642e'), box(1.36, .09, .03, TBX, .67, TBZ - .52, '#a0642e'));
  K.add(merged(P_));
  KWIN = windowOn(K, WINTX2, .98, .72, 1.42, 1.98, -1.53); clockOn(K, -.46, 2.72, -1.53);
  // the fridge: a shell with lit shelves
  const F = '#e8504a', f2 = '#eef4f6', Q = [box(.05, 1.88, .66, -.42, 1.0, -1.2, F), box(.05, 1.88, .66, .42, 1.0, -1.2, F), rbox(.9, .07, .68, 0, 1.955, -1.2, F, .3), box(.88, .1, .66, 0, .07, -1.2, '#8a2a28'), box(.8, 1.86, .02, 0, 1.0, -1.5, f2), ...[-1, 1].map(s => box(.012, 1.84, .6, s * .389, 1.0, -1.2, f2)), box(.78, .012, .6, 0, 1.91, -1.2, f2), box(.78, .012, .6, 0, .125, -1.2, f2)];
  for (const y of [.42, .74, 1.12, 1.74]) Q.push(box(.77, .014, .5, 0, y, -1.24, '#bfe0ea'), box(.77, .028, .012, 0, y, -.985, '#ffffff')); Q.push(rbox(.74, .24, .02, 0, .27, -.99, '#cfeaf2', .2), box(.2, .02, .03, 0, .34, -.975, '#8ab0bc'));
  // what is inside: nothing that belongs in a diet, except one sad cabbage
  const cake = [cyl(.13, .13, .012, 0, .006, 0, '#f4f0e4', 26), cyl(.115, .115, .06, 0, .04, 0, '#7a3e20', 26), cyl(.118, .116, .028, 0, .078, 0, '#f8b8cc', 26), ...Array.from({ length: 12 }, (_, i) => sph(.013, Math.cos(i * TAU / 12) * .1, .1, Math.sin(i * TAU / 12) * .1, '#fff4f4', 1, 1, 1, 8, 6)), ...Array.from({ length: 6 }, (_, i) => sph(.014, Math.cos(i * TAU / 6) * .055, .1, Math.sin(i * TAU / 6) * .055, '#e0263a', 1, 1.1, 1, 9, 7)), ...Array.from({ length: 11 }, (_, i) => tube([V(Math.cos(i * .571) * .117, .085, Math.sin(i * .571) * .117), V(Math.cos(i * .571) * .12, .055 - .015 * hash(i, 3), Math.sin(i * .571) * .12)], .008, '#f8b8cc', 4, 6))];
  Q.push(...mv(cake, -.2, 1.13, -1.14, 0, 1.05), ...mv(donuts(), .2, 1.125, -1.13, .5, .95), ...mv(gorengan(), .19, .75, -1.2, .4, .9), ...mv(martabak().slice(0, 5), -.2, .748, -1.22, 0, .95), ...mv([0, 1, 2, 3].flatMap(i => mpiece(i).map(q => q.clone().translate(-.115 + i * .076, .005, .02))), -.2, .75, -1.2, 0, .95), ...[0, 1, 2, 3].flatMap(i => mv(bottle(0, 0, 0, ['#c8402a', '#e8a02a', '#5aa83a', '#8a3a9a'][i], '#f8f4e8'), -.29 + i * .1, .43, -1.12, 0, 1.05)), ...mv(mie(), .18, .43, -1.2, 0, .8), ...[0, 1, 2, 3, 4].flatMap(i => mv([rbox(.1, .075, .1, 0, .038, 0, '#fbfbf4', .2), box(.09, .02, .101, 0, .045, 0, ['#f08ab0', '#8ad0b0', '#ffd45a', '#8ab8f0', '#f0a050'][i])], -.29 + i * .115, 1.75, -1.1)), ...mv([rbox(.34, .05, .3, 0, .026, 0, '#d8b080', .1), box(.2, .002, .14, 0, .053, 0, '#c8362a')], 0, 1.83, -1.2));
  Q.push(sph(.075, .1, .22, -1.15, '#a8c890', 1, .85, 1, 14, 10), ...Array.from({ length: 6 }, (_, i) => paint(new THREE.SphereGeometry(.078, 10, 7, 0, 1.6, .4, 1.5).scale(1.05, .9, 1.05).rotateY(i * 1.05).translate(.1, .218, -1.15), i % 2 ? '#b8d49a' : '#94b87a')));
  FR.add(merged(Q));
  const D = [rbox(.9, 1.86, .07, .45, 1.0, 0, F, .3), box(.8, 1.74, .02, .45, 1.0, -.04, f2), rbox(.035, .52, .035, .83, 1.12, .072, '#e8ecf0', .4), ...[.88, 1.36].map(y => box(.03, .03, .05, .83, y, .05, '#c0c8ce')), box(.9, .012, .072, .45, .52, .001, '#a83430')]; for (const y of [.34, .82, 1.3]) D.push(box(.74, .1, .015, .45, y + .03, -.16, '#bfe0ea'), box(.74, .015, .12, .45, y - .02, -.1, '#cfe4ea'), ...[0, 1, 2, 3].flatMap(i => mv(bottle(0, 0, 0, ['#e8364a', '#f0c040', '#7ad0e0', '#5aa83a'][(i + Math.round(y * 9)) % 4], '#f8f4e8'), .19 + i * .175, y - .01, -.1, 0, .95)));
  // magnets
  D.push(...mv(donut('#f08ab0', 2), 0, 0, 0).map(q => q.rotateX(Math.PI / 2).scale(.55, .55, .55).translate(.17, 1.72, .04)), ...mv(bakwan(3), 0, 0, 0).map(q => q.rotateX(Math.PI / 2).scale(.5, .5, .5).translate(.68, 1.66, .05)), ...cabe(1).map(q => q.clone().scale(1.4, 1.4, 1.4).translate(.18, .92, .045)));
  FDOOR.position.set(-.445, 0, -.835); FDOOR.add(merged(D));
  const nm = plane(.26, .26, texMat(NOTETX, { side: THREE.DoubleSide })); NOTE.add(nm, merged([sph(.02, 0, .115, .008, '#2a7ad0', 1, 1, .5)])); NOTE.position.set(.42, 1.42, .04);
  const fm = plane(.4, .54, texMat(FLYTX, { side: THREE.DoubleSide })); FLY.add(fm, merged([cyl(.025, .025, .012, 0, 0, 0, '#ffd45a', 16).rotateX(Math.PI / 2).translate(0, .24, .008)])); FLY.position.set(.44, 1.42, .048); }
const PLF = new THREE.PointLight('#eafcff', 0, 3.4, 1.0); PLF.position.set(FRX, 1.68, -1.2); K.add(PLF);
const LAMP = new THREE.PointLight('#ffd9a0', 0, 4.5, 1.4); LAMP.position.set(TBX, 2.36, TBZ); K.add(LAMP);
const CHAIR = grp(K); CHAIR.add(merged([rbox(.48, .05, .46, 0, .46, 0, '#c8854a', .3), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(.022, .018, .46, a * .2, .23, b * .19, '#8a5226', 8)), ...[-1, 1].map(s => bar(V(s * .2, .46, -.2), V(s * .2, 1.02, -.27), .02, '#8a5226', 8)), ...[.7, .84, .98].map(y => rbox(.4, .07, .02, 0, y, -.2 - (y - .46) * .125, '#c8854a', .3))])); CHAIR.position.set(TBX, 0, .78);
// extra plates for the feast and a tower of empty ones
const EMPTY = grp(K); EMPTY.add(merged([...Array.from({ length: 13 }, (_, i) => mv(plate(.15 + .01 * (i % 3), i % 2 ? '#f8f6f0' : '#eef2f4', ['#4a86b8', '#c8443a', '#5a9a5a'][i % 3]), .012 * Math.sin(i * 2.1), i * .021, .012 * Math.cos(i * 1.7), i)).flat(), bar(V(.05, .29, .02), V(.15, .3, .05), .009, '#f4ead4', 7), sph(.014, .152, .302, .052, '#f4ead4')]));
const EMPTY2 = grp(K); EMPTY2.add(merged([...Array.from({ length: 8 }, (_, i) => mv(plate(.17 - .01 * (i % 2), '#f8f6f0', ['#e07a9a', '#8a5a34', '#4a86b8'][i % 3]), .015 * Math.cos(i * 2.6), i * .022, .015 * Math.sin(i * 1.3), i)).flat(), ...[0, 1, 2, 3, 4].map(i => cyl(.0016, .0016, .2, 0, 0, 0, '#d8b880', 5).rotateZ(1.4 + i * .1).rotateY(i).translate(0, .185 + i * .003, 0))]));

// —————————————————— the holy light ——————————————————
const beamTx = ctex(64, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); });
const BEAMS = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05 + .03 * hash(i, 2), .3 + .22 * hash(i, 3), 2.6, 18, 1, true), new THREE.MeshBasicMaterial({ map: beamTx.tex, color: '#ffe6a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 5; K.add(m); return m; });
const HOLY = new THREE.SpotLight('#ffeab0', 0, 6, .52, .6, .8); HOLY.position.set(TBX, 3.05, TBZ - .1); HOLY.target.position.set(TBX, .7, TBZ); K.add(HOLY, HOLY.target);
const DUST = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0085), new THREE.MeshBasicMaterial({ color: '#fff0b0', toneMapped: false }), 90); DUST.frustumCulled = false; K.add(DUST);
const sunTx = ctex(128, 256, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = Math.pow(Math.sin(Math.PI * x / w), 1.6) * Math.pow(Math.sin(Math.PI * y / h), .8); im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * a; } c.putImageData(im, 0, 0); });
const SUNB = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, 3.9), new THREE.MeshBasicMaterial({ map: sunTx.tex, color: '#ffe2a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 5; scene.add(m); return m; });

// —————————————————— B (x 60): the bedroom ——————————————————
const B = set('b'); B.position.x = 60; const BX = 60;
const CHKTX = ctex(256, 256, (c, w, h) => { c.fillStyle = '#fbf0e0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(216,68,58,.55)'; for (const k of [0, 1]) { c.fillRect(k * 128, 0, 64, h); c.fillRect(0, k * 128, w, 64); } c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 64 + 30, 0, 3, h); c.fillRect(0, i * 64 + 30, w, 3); } }, { repeat: true }), CHKM = texMat(CHKTX, { side: THREE.DoubleSide, flatShading: true, roughness: .95 });
const chk = (q, k = 2.6) => { const p = q.attributes.position, n = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { n[i * 2] = p.getX(i) * k; n[i * 2 + 1] = (q.userData.v ? p.getY(i) : p.getZ(i) - p.getY(i) * .6) * k; } q.setAttribute('uv', new THREE.BufferAttribute(n, 2)); return q; };
const BLK = (x, y, z) => (Math.floor(x * 9 + 90) + Math.floor(z * 9 + 90)) % 2 ? '#d8443a' : '#fbf0e0';
const mound = (sx, sy, sz, amp = 1, seed = 1) => { const q = new THREE.SphereGeometry(1, 40, 20, 0, TAU, 0, Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + .05 * amp * Math.sin(a * 9 + seed) * (1 - y) + .03 * amp * Math.sin(a * 17); p.setXYZ(i, p.getX(i) * sx * k, y * sy + .02 * amp * Math.sin(p.getX(i) * 9 + p.getZ(i) * 5) * y, p.getZ(i) * sz * k); } q.computeVertexNormals(); return q; };
{ const P_ = [...wood(5, 5, 0, -.02, .6, 14, ['#b8804e', '#a8713f', '#c08a56', '#b07a48']), box(5, 3, .1, 0, 1.5, -1.95, '#f0c890'), box(.1, 3, 5, -2.5, 1.5, .6, '#e4b87c'), box(.1, 3, 5, 2.5, 1.5, .6, '#e4b87c'), box(5, .1, 5, 0, 3, .6, '#faf2e2'), box(5, 3, .1, 0, 1.5, 3.1, '#e4b87c'), box(5, .12, .04, 0, .06, -1.88, '#f8f0e0'), ...Array.from({ length: 16 }, (_, i) => box(.02, 2.8, .012, -2.4 + i * .32, 1.5, -1.895, '#e8bc80'))];
  // bed: frame, headboard with slats, mattress, pillow, bolster
  P_.push(rbox(1.5, .22, 2.1, -.35, .26, -.75, '#8a5a34', .1), rbox(1.42, .2, 2.02, -.35, .44, -.75, '#f8f4ea', .3), rbox(1.6, .1, .08, -.35, 1.12, -1.82, '#8a5a34', .4), ...[0, 1, 2, 3, 4, 5, 6].map(i => rbox(.08, .7, .04, -.98 + i * .21, .78, -1.82, '#9a6840', .3)), ...[-1, 1].map(s => cyl(.04, .04, 1.25, -.35 + s * .78, .62, -1.82, '#7a4c2a', 10)), ...[-1, 1].map(s => sph(.055, -.35 + s * .78, 1.27, -1.82, '#7a4c2a')), sph(.3, -.35, .6, -1.46, '#ffffff', 1.25, .32, .62, 20, 12), ...[-1, 1].map(s => sph(.05, -.35 + s * .33, .585, -1.46, '#f0ece0', 1, .7, 2.2, 8, 6)), paint(new THREE.CapsuleGeometry(.1, .62, 6, 16).rotateX(Math.PI / 2).translate(.26, .63, -.9), '#e8a0a8'), ...[-1, 1].map(s => tor(.05, .012, .26, .63, -.9 + s * .4, '#c87a84', 0, 14)));
  // nightstand, lamp, glass, half-eaten snack wrapper; rug; laundry chair; shelf
  P_.push(rbox(.5, .5, .42, .82, .27, -1.6, '#8a5a34', .08), rbox(.54, .03, .46, .82, .535, -1.6, '#a87040', .3), rbox(.42, .18, .02, .82, .4, -1.385, '#a87040', .2), sph(.018, .82, .4, -1.37, '#e8c050'), rbox(.42, .14, .02, .82, .19, -1.385, '#a87040', .2), sph(.018, .82, .19, -1.37, '#e8c050'), cyl(.06, .07, .02, .98, .56, -1.72, '#3a7a8a', 16), cyl(.012, .012, .22, .98, .67, -1.72, '#3a7a8a', 8), lathe([[.05, .15], [.11, 0], [.106, 0], [.046, .148]], 20, '#fff0c8').translate(.98, .77, -1.72));
  P_.push(cyl(.85, .85, .012, .85, .006, .6, '#d8644a', 40), cyl(.7, .7, .014, .85, .008, .6, '#f4e0b8', 40), cyl(.52, .52, .016, .85, .01, .6, '#3a8a86', 40), cyl(.32, .32, .018, .85, .012, .6, '#f4e0b8', 34), ...Array.from({ length: 44 }, (_, i) => box(.05, .006, .012, .875, .005, 0, '#e8d0a0').rotateY(i * TAU / 44).translate(.85, 0, .6)));
  P_.push(rbox(.9, .035, .24, 1.75, 1.72, -1.78, '#8a5a34', .2), ...Array.from({ length: 8 }, (_, i) => rbox(.045, .2 + .05 * hash(i, 1), .16, 1.4 + i * .055, 1.85, -1.78, ['#c8443a', '#3a7ac0', '#e8b83a', '#4f9a5a', '#8a5a9a'][i % 5], .1)), ...[0, 1, 2].flatMap(i => [cyl(.03, .04, .02, 1.92 + i * .09, 1.75, -1.78, '#3a2a22', 10), cyl(.012, .012, .05, 1.92 + i * .09, 1.78, -1.78, '#e8b83a', 8), sph(.03, 1.92 + i * .09, 1.83, -1.78, '#f0c850', 1, 1.1, 1, 10, 8)]));
  // two slippers and a dumbbell full of cobwebs
  P_.push(...[-1, 1].flatMap(s => [bar(V(1.75, .09, -1.3), V(2.15, .09, -1.12), .018, '#8a929c', 8), ...[0, 1].map(k => cyl(.095 - k * .02, .095 - k * .02, .05, 0, 0, 0, '#2f343c', 18).rotateZ(Math.PI / 2).rotateY(-.42).translate(1.95 + s * (.16 + k * .045), .095, -1.21 + s * (.07 + k * .02)))]), ...Array.from({ length: 7 }, (_, i) => bar(V(1.79 + i * .035, .16 - .02 * Math.abs(i - 3) * .3, -1.27 + i * .016), V(1.95, .02 + .03 * i, -1.13), .0012, '#f0f0f0', 3)));
  B.add(merged(P_)); BWIN = windowOn(B, WINTX2, 1.15, 1.25, 1.32, 1.62, -1.88 + .0); framed(B, ARTTX[1], .4, .52, -1.7, 1.9, -1.86); framed(B, ARTTX[3], .3, .38, -1.22, 2.05, -1.86); }
const CURT = [-1, 1].map(s => { const m = mesh(wavyPlane(.72, 1.75, 5, .035, '#f0785a', 36, 8), VCS); m.position.set(1.32 + s * .75, 2.42, -1.8); B.add(m); return m; }); B.add(merged([bar(V(.45, 2.46, -1.8), V(2.2, 2.46, -1.8), .014, '#8a5a34', 8), ...[.45, 2.2].map(x => sph(.03, x, 2.46, -1.8, '#e8c050'))]));
// alarm clock with bells, hammer, feet
const ALTX = ctex(400, 400, (c, w, h) => { c.fillStyle = '#fffdf4'; c.beginPath(); c.arc(200, 200, 198, 0, TAU); c.fill(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctext(c, String(i || 12), 200 + Math.sin(a) * 152, 204 - Math.cos(a) * 152, FONT(600, 46), '#1d2330'); } for (let i = 0; i < 60; i++) { const a = i * TAU / 60; c.fillStyle = '#1d2330'; c.fillRect(200 + Math.sin(a) * 186 - 2, 200 - Math.cos(a) * 186 - 2, 4, 4); }
  const hd = (a, L, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(200, 200); c.lineTo(200 + Math.sin(a) * L, 200 - Math.cos(a) * L); c.stroke(); }; hd(Math.PI, 82, 16, '#1d2330'); hd(0, 122, 11, '#1d2330'); hd(Math.PI * .98, 96, 5, '#d8443a'); c.fillStyle = '#d8443a'; c.beginPath(); c.arc(200, 200, 13, 0, TAU); c.fill(); });
const ALM = grp(B); { const r = '#e8a02a', P_ = [cyl(.098, .098, .055, 0, 0, 0, r, 34).rotateX(Math.PI / 2), tor(.096, .01, 0, 0, .028, '#f4c860', 0, 34), ...[-1, 1].flatMap(s => [paint(new THREE.SphereGeometry(.044, 18, 9, 0, TAU, 0, Math.PI / 2).rotateZ(-s * .62).translate(s * .062, .096, 0), '#f4d890'), cyl(.005, .005, .035, 0, 0, 0, '#8a6a2a', 6).rotateZ(-s * .62).translate(s * .056, .088, 0), bar(V(s * .05, -.075, 0), V(s * .078, -.128, .01), .009, '#8a6a2a', 8), sph(.012, s * .078, -.128, .01, '#8a6a2a')]), tor(.03, .005, 0, .158, 0, '#8a6a2a', 0, 14)]; ALM.add(merged(P_)); const f = plane(.17, .17, new THREE.MeshStandardMaterial({ map: ALTX.tex, transparent: true, roughness: .5 })); f.position.z = .0295; ALM.add(f); ALM.position.set(.74, .69, -1.52); ALM.rotation.y = -.12; }
const HAM = grp(ALM); HAM.add(merged([bar(V(0, .08, 0), V(0, .128, 0), .004, '#8a6a2a', 6), sph(.013, 0, .132, 0, '#c8302a')]));
// blanket: a sleeping lump, then a lap cover, then a hero's cape
const BLUMP = grp(B); BLUMP.add(mesh(chk(mound(.56, .34, .92, 1.4, 1)), CHKM)); BLUMP.position.set(-.35, .5, -.55);
const BLAP = grp(B); BLAP.add(mesh(chk(mound(.62, .22, .7, 1.6, 4)), CHKM)); BLAP.position.set(-.35, .52, -.2);
const CAPE = grp(BIM.body); { const q = new THREE.PlaneGeometry(1.0, 1.5, 44, 30).translate(0, -.75, 0), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .05 * Math.sin(p.getX(i) * 25) * (.3 - .5 * p.getY(i))); q.userData.v = 1; CAPE.add(mesh(chk(q), CHKM)); CAPE.position.set(0, 1.49, -.17); } const CKNOT = addTo(BIM.body, [tube([V(-.2, 1.47, -.08), V(-.13, 1.5, .1), V(0, 1.44, .175), V(.13, 1.5, .1), V(.2, 1.47, -.08)], .022, '#d8443a', 24, 8), sph(.035, 0, 1.44, .185, '#fbf0e0', 1.1, .9, .8), ...[-1, 1].map(s => paint(new THREE.ConeGeometry(.026, .1, 7).rotateZ(s * .5).translate(s * .03, 1.385, .19), '#d8443a'))]);
// bathroom scale that has had enough: a display, two eyes' worth of worry and four little legs
const SCTX = ctex(256, 110, (c, w, h, k) => { c.fillStyle = '#16241c'; c.fillRect(0, 0, w, h); ctext(c, k === 'no' ? 'JANGAN' : k === 'x' ? 'TOLONG' : '0.0', w / 2, h / 2 + 5, FONT(600, k === 'init' || k === '0' ? 78 : 58), '#7cf0a0'); });
const SCALE = grp(B); SCALE.add(merged([rbox(.36, .035, .34, 0, .075, 0, '#f4f6f8', .4), rbox(.32, .006, .3, 0, .094, 0, '#cfe0ea', .3), ...[-1, 1].map(s => rbox(.1, .004, .2, s * .085, .0985, -.02, '#a8bcc8', .4)), rbox(.17, .02, .075, 0, .098, .115, '#2a2d34', .3)])); { const m = plane(.15, .062, new THREE.MeshBasicMaterial({ map: SCTX.tex, toneMapped: false })); m.rotation.x = -Math.PI / 2 + .0; m.position.set(0, .1095, .115); SCALE.add(m); }
const SCLEG = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const q = grp(SCALE); q.position.set(a * .13, .06, b * .12); q.add(merged([cyl(.013, .013, .05, 0, -.022, 0, '#3a3f48', 8), sph(.024, 0, -.046, .012, '#d8443a', .8, .55, 1.4, 10, 7)])); return q; });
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
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
//        zenith     horizon    hemi sky   hemi gnd  hemiI keyCol     keyI  key dir        rimCol     rimI
const LIT = {
  night: ['#1a2040', '#2a3050', '#ffe6c4', '#6a5a5a', 1.05, '#ffe0b0', 2.1, [.5, .75, 1], '#8ab0ff', 1.1],
  nface: ['#1a2040', '#2a3050', '#ffe8cc', '#7a6058', 1.2, '#ffe6c0', 2.2, [.55, .55, 1], '#8ab0ff', 1.8],
  fridge:['#0a1020', '#141c30', '#9ab0d8', '#3a3a50', .55, '#e8faff', 1.15, [.15, .35, -1], '#ffb060', .7],
  dawn:  ['#5a7ac8', '#ffd0a0', '#ffe8d4', '#c89a80', 1.6, '#ffdca8', 2.3, [.9, .75, .55], '#ffc890', 1.2],
  hero:  ['#5a9ad8', '#ffe0b0', '#fff0dc', '#ecc09a', 1.7, '#ffe2b0', 2.7, [.7, .45, 1], '#fff0c0', 2.6],
  morn:  ['#5a9ad8', '#ffe8c8', '#fff4e4', '#a88a74', 1.4, '#fff0d4', 2.2, [.5, .75, 1], '#ffe4b8', 1.2],
  holy:  ['#5a4a30', '#c8a060', '#ffe8c0', '#6a5040', .72, '#ffe6b0', 1.1, [.2, 1, .7], '#ffe0a0', 1.5],
  hface: ['#5a4a30', '#c8a060', '#fff0d0', '#c8904a', 1.15, '#ffe8b8', 2.2, [.3, -.1, 1], '#ffe8b0', 2.4],
  feast: ['#5a9ad8', '#ffe8c8', '#fff4e4', '#b08a6a', 1.5, '#fff0d4', 2.4, [.45, .8, 1], '#ffd8a0', 1.6],
};
const setOf = id => ({ alarm: 'b', bangun: 'b', hero: 'b', timbang: 'b' })[id] || 'k';
const litOf = id => ({ hook: 'nface', kulkas: 'fridge', tutup: 'night', catatan: 'nface', alarm: 'dawn', bangun: 'dawn', hero: 'hero', timbang: 'morn', masuk: 'morn', cahaya: 'holy', dgor: 'holy', dgep: 'holy', dmar: 'holy', siapa: 'hface', sayang: 'hface', rezeki: 'hface' })[id] || 'feast';

// —————————————————— cameras ——————————————————
const B_ = (x, y, z) => V(60 + x, y, z);
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const HOOK = V(-.42, 0, -.15), SITP = V(TBX, 0, .74), FP = { gor: V(TBX - .4, .815, TBZ + .16), gep: V(TBX + .03, .815, TBZ + .3), mar: V(TBX + .46, .815, TBZ + .1) };
const kick = (t, t0, k = .02) => t >= t0 ? k * Math.exp(-(t - t0) * 7) : 0;
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u), d = t - sh.t0;
  switch (id) {
    case 'hook': { const k = eio(seg(t, T.umpet - .15, T.umpet + .35)), z = lerp(1.5, 1.24, eo(seg(t, 0, 3))); look(V(HOOK.x + lerp(.03, .0, e), lerp(1.6, 1.52, k), lerp(z, 1.46, k) - kick(t, T.khilaf, .1)), V(HOOK.x, lerp(1.6, 1.46, k), HOOK.z + .1), 41, .05); break; }
    case 'kulkas': look(V(FRX + .02, 1.4, lerp(-1.44, -1.39, e)), V(FRX + .02, 1.31, -.2), 68, .02, 1.1); break;
    case 'tutup': { const k = eio(seg(t, T.slam + .1, T.slam + .9)); look(V(lerp(.18, -.62, k), lerp(1.6, 1.58, k), lerp(1.55, 1.12, k)), V(lerp(-1.12, -1.0, k), lerp(1.28, 1.5, k), lerp(-.6, -.35, k)), lerp(46, 42, k), .02); break; }
    case 'catatan': { const z = lerp(.42, .34, e); look(V(FRX + .06, 1.42, z), V(FRX - .02, 1.42, -.8), 40, .03); break; }
    case 'alarm': look(B_(lerp(1.98, 1.86, e), 1.02, lerp(-1.02, -1.05, e)), B_(0, .68, -1.5), 43, .015, 1.75); break;
    case 'bangun': { const k = eo(seg(d, 0, .4)); look(B_(lerp(-.25, -.3, e), lerp(1.12, 1.2, k), lerp(1.35, .95, k)), B_(-.35, lerp(1.0, 1.24, k), -.9), 42, .04); break; }
    case 'hero': look(B_(lerp(-.62, -.5, e), lerp(.82, .72, e), lerp(1.75, 1.45, e)), B_(-.28, lerp(1.62, 1.66, e), -.7), 50, .01); break;
    case 'timbang': { const k = eio(seg(t, T.kabur - .1, T.kabur + .55)); look(B_(lerp(.9, 1.0, k), lerp(.42, 1.0, k), lerp(2.35, 2.8, k)), B_(lerp(.85, .98, k), lerp(.3, .84, k), .6), lerp(42, 48, k), .02); break; }
    case 'masuk': look(V(lerp(.52, .4, e), 1.3, lerp(3.2, 2.95, e)), V(lerp(.1, .22, e), 1.26, .3), 44, .05, lerp(3.2, 2.6, e)); break;
    case 'cahaya': look(V(TBX + lerp(-.12, .04, e), lerp(2.0, 1.82, e), lerp(4.35, 3.75, eo(u))), V(TBX, lerp(1.3, 1.2, e), 1.2), 47, .01); break;
    case 'dgor': look(FP.gor.clone().add(V(lerp(-.2, -.06, e), .5, .72)), FP.gor.clone().add(V(0, .06, 0)), 36, .035); break;
    case 'dgep': look(FP.gep.clone().add(V(lerp(.2, .06, e), .52, .74)), FP.gep.clone().add(V(0, .05, 0)), 36, .035); break;
    case 'dmar': look(FP.mar.clone().add(V(lerp(-.2, -.06, e), .5, .8)), FP.mar.clone().add(V(0, .06, 0)), 38, .035); break;
    case 'siapa': look(V(TBX + .02, 1.6, lerp(1.62, 1.44, e)), V(TBX, 1.6, .2), 38, .06); break;
    case 'sayang': look(V(TBX + lerp(.24, .1, e), 1.45, lerp(3.0, 2.72, e)), V(TBX, 1.2, .5), 42, .035, 2.2); break;
    case 'rezeki': look(V(TBX, lerp(1.42, 1.5, e), lerp(2.0, 1.7, e)), V(TBX, 1.62, .2), 42, .05); break;
    case 'satu': look(V(TBX + lerp(-.3, -.22, e), 1.34, lerp(2.18, 2.02, e)), V(TBX - .04, 1.11, .74), 42, .035); break;
    case 'tambah': look(V(TBX + lerp(.34, .24, e), 1.32, lerp(2.14, 1.98, e)), V(TBX + .04, 1.11, .74), 42, .035); break;
    case 'sekalian': look(V(TBX, lerp(1.7, 1.95, e), lerp(2.55, 3.0, eo(u))), V(TBX, 1.0, 1.1), 46, .01); break;
    case 'm1': look(V(TBX - .24, 1.24, lerp(2.0, 1.88, e)), V(TBX - .03, 1.12, .95), 42, .05); break;
    case 'm2': look(V(TBX + .3, 1.28, lerp(2.0, 1.88, e)), V(TBX + .03, 1.12, .95), 42, .05); break;
    case 'm3': camera.up.set(0, 0, -1); look(V(TBX, lerp(2.75, 2.55, e), TBZ - .13), V(TBX, .7, TBZ - .14), 50, 0); break;
    case 'm4': look(V(TBX - .05, 1.2, lerp(1.92, 1.76, e)), V(TBX - .03, 1.12, .95), 42, .05); break;
    case 'm5': look(V(TBX + .4, 1.22, lerp(1.95, 1.85, e)), V(TBX + .04, 1.12, .95), 42, .05); break;
    case 'm6': look(V(TBX, 1.22, lerp(1.95, 1.8, e)), V(TBX, 1.12, .95), 44, .05); break;
    case 'm7': look(V(TBX + lerp(-.7, .6, e), 1.62, 2.75), V(TBX, 1.0, 1.0), 48, .01); break;
    case 'undur': { const k = eio(seg(t, T.jempol - .1, T.jempol + .4)); look(V(TBX + lerp(-.1, -.16, e), lerp(1.4, 1.34, k), lerp(2.72, 2.35, k)), V(TBX + lerp(-.12, -.05, k), lerp(1.08, 1.06, k), .8), 45, .02); break; }
    case 'prank': { const k = eo(seg(t, T.awur - .1, T.awur + .4)); look(V(TBX, lerp(1.26, 1.62, k), lerp(1.98, 3.3, k)), V(TBX, lerp(1.04, 1.14, k), .8), lerp(46, 48, k), .01); break; }
    default: look(V(0, 1.5, 6), V(0, 1, 0), 40);
  }
}
function place(o, x, y, z, ry = 0, s = 1) { o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); }
const MTH = V(0, 1.612, .165), wob = (t, f, a = 1) => a * Math.sin(t * f);
// bring a bite to the mouth: k = 0 at the plate, 1 at the mouth
function bite(side, k, from, f = {}) { const s = side === 'L' ? 1 : -1, at1 = V(s * .15, 1.49, .29), p = V(...['x', 'y', 'z'].map(a => lerp(from[a], at1[a], k))); p.y += .05 * Math.sin(Math.PI * k); return { p, pole: V(s, -.55, -.15) }; }
const toMouth = (h) => MTH.clone().add(V(0, 0, .05)).sub(h.p);
const REST = { L: { p: V(.27, 1.2, .4), pole: V(1, -.3, -.4) }, R: { p: V(-.27, 1.2, .4), pole: V(-1, -.3, -.4) } };
const sitB = (o) => bim({ pos: SITP, head: 0, ...SEAT, hands: REST, bed: true, ...o });
const mouthNow = t => { for (const L of [...LINES, ...EXTRA]) { const E = LIPS[L.id]; if (E && t >= L.t && t < L.t + E.length / 24) { const x = (t - L.t) * 24, i = Math.floor(x); return lerp(E[i], E[i + 1] ?? 0, x - i); } } return 0; };
const TABLE = { gorengan: [-.4, .16, .3], geprek: [.03, .3, 0], martabak: [.46, .1, -.12], mie: [-.05, -.12, 0], esteh: [.2, -.3, 0], kaleng: [-.52, -.34, .25], bakso: [.5, -.34, 0] };
const FEAST = { gorengan: [-.48, .34, .3], geprek: [-.05, .36, 0], martabak: [.42, .36, .06], donuts: [-.24, .02, 0], mie: [-.58, -.04, 0], sate: [.12, .0, .15], bakso: [.62, -.02, 0], kaleng: [-.62, -.4, .2], gorengan2: [-.32, -.34, 1.2], esteh: [.38, .02, 0], esteh2: [.34, -.24, 0], geprek2: [.56, -.36, .6] };
function lay(M, y = 0, s = 1) { for (const k in M) place(food[k], TBX + M[k][0], .765 + y, TBZ + M[k][1], M[k][2], s); }
function rain(t, t0, dens = 1, floor = .78) { const o = new THREE.Object3D(); RAIN.forEach((m, k) => { m.visible = true; for (let i = 0; i < m.count; i++) { const h = j => hash(i * 7 + k * 53, j), del = h(1) * 2.2, d = t - t0 - del * dens; if (d < 0) { o.scale.setScalar(0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); continue; } const burst = h(6) < .5; let x, y, z; if (burst) { const a = (h(2) < .5 ? 0 : Math.PI) + (h(8) - .5) * 1.3, v = .55 + .9 * h(3); x = TBX + Math.sign(Math.cos(a)) * (.33 + Math.abs(Math.cos(a)) * v * d * .6); z = .95 + Math.abs(Math.sin(a)) * v * d * .7; y = 1.15 + (2.6 + 1.6 * h(4)) * d - 3.6 * d * d; } else { x = TBX + (h(2) < .5 ? -1 : 1) * (.32 + h(8) * 1.0); z = .35 + 2.0 * h(3); y = 2.9 - .6 * d - 1.9 * d * d; }
    if (z < 1.0 && Math.abs(x - TBX) < .4) z = 1.05 + .6 * h(8); const onT = Math.abs(x - TBX) < .77 && z > 1.03 && z < 2.17, fl = (onT ? floor : .02) + .02 * h(9), land = y < fl; if (land) y = fl; const sp = land ? 0 : d; o.position.set(x, y, z); o.rotation.set(land ? 0 : sp * (4 + 5 * h(5)), h(7) * 6 + sp * 3, land ? 0 : sp * (3 + 4 * h(6))); o.scale.setScalar([1.25, 1.15, 1, 1.15, 1.2, 1.5][k]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }); }

// —————————————————— everything per shot ——————————————————
function placeAll(t, sh) {
  const id = sh.id, d = t - sh.t0, u = seg(t, sh.t0, sh.t1), inB = setOf(id) === 'b', mo = mouthNow(t), blink = ((t + 1.6) % 2.7) < .11 ? 1 : 0;
  LAMPG.visible = id !== 'm3'; K.visible = !inB; B.visible = inB; for (const o of ALLFOOD) { o.visible = false; o.scale.setScalar(1); } for (const m of RAIN) m.visible = false; HALO.visible = false; CAPE.visible = CKNOT.visible = false; EMPTY.visible = EMPTY2.visible = false; BIM.g.visible = false; BIM.g.rotation.set(0, 0, 0);
  hand('L'); hand('R'); NOTE.visible = FLY.visible = false; CHAIR.visible = true; for (const b of BEAMS) b.visible = false; DUST.visible = false; HOLY.intensity = 0; for (const s of SUNB) s.visible = false; PLF.intensity = 0; FDOOR.rotation.y = 0; camera.up.set(0, 1, 0);
  const nightK = ['hook', 'kulkas', 'tutup', 'catatan'].includes(id); KWIN.children[0].material.map = nightK ? NIGHTTX.tex : WINTX2.tex; LAMP.intensity = nightK ? 2.6 : 0; if (!nightK) { NOTE.visible = true; FLY.visible = true; FLY.position.set(.44, 1.42, .066); FLY.rotation.z = -.05; NOTE.scale.setScalar(1); }
  const f0 = { open: mo * 1.05, shut: blink };
  if (id === 'hook') {
    const up = eo(seg(t, .0, .3)), sw = t > T.khilaf ? Math.sin((t - T.khilaf) * 13) * .055 * (1 - seg(t, T.khilaf + 1.0, T.khilaf + 1.5)) : 0, k = eio(seg(t, T.umpet - .1, T.umpet + .3)), hide = eio(seg(t, T.umpet + .45, T.umpet + .95));
    const R = { p: V(lerp(-.3, -.165, up) + sw, lerp(1.1, 1.5, up) - .2 * hide, lerp(.2, .31, up)), pole: V(-1, -.75, -.2) }, L = { p: V(lerp(lerp(.24, .2, k), .4, hide), lerp(lerp(1.13, 1.34, k), 1.0, hide), lerp(.33, lerp(.34, -.28, hide), k)), pole: V(1, -.6, -.4) };
    bim({ pos: HOOK, head: .0, lean: .05 * up - .03 * hide, hands: { L, R }, look: { yaw: lerp(sw * .6, .34, k) * (1 - hide) + .0, pitch: lerp(-.02 + .05 * up, .3, k) * (1 - hide) - .03 * hide, roll: -.03 + sw * .6 }, face: { ...f0, brow: t > T.umpet ? lerp(.9, -.9, hide) : 1.0, wide: k * (1 - hide) + .15, smirk: 0, teeth: t > T.umpet + .8 && mo < .05 ? .85 : 0 } });
    hand('R', 'point', [0, 0, sw * 1.5]); hand('L', 'grip', V(-.2, 1, .35)); inHand(BITE.drum, 'L', 'grip', .205, .036, [0, .3, -1.5]);
  }
  if (id === 'kulkas') {
    const o = eo(seg(d, .0, .5)); FDOOR.rotation.y = -1.95 * o; PLF.intensity = 1.7 * o; const ey = Math.sin(d * 2.2) * .2 * (1 - seg(t, T.berubah - .8, T.berubah - .3)), n = ss(seg(t, T.berubah - .4, T.berubah));
    bim({ pos: V(FRX + .02, 0, -.2), head: Math.PI, lean: .1, hands: { L: { p: V(.48, 1.3, .26), pole: V(1, -.4, -.3) }, R: { p: V(lerp(-.38, -.24, n), lerp(1.0, 1.38, n), lerp(.12, .36, n)), pole: V(-1, -.4, -.2) } }, look: { yaw: ey, pitch: .12 * (1 - n) + .05, roll: 0 }, face: { ...f0, brow: lerp(-.3, .8, n), wide: .55 * (1 - n) * o } }); if (n > 0) hand('R', 'thumb', [0, 0, .5]); if (n > 0) BIM.arms[0].el.updateMatrixWorld(true);
  }
  if (id === 'tutup') {
    const c = ei(seg(t, T.slam - .32, T.slam)), o = 1 - c, k = eio(seg(t, T.slam + .15, T.slam + .6)), hd = lerp(Math.PI - .25, .42, k), pos = V(lerp(FRX + .3, FRX + .36, k), 0, lerp(-.22, -.28, k)), p = t > T.disiplin ? Math.exp(-(t - T.disiplin) * 5) * Math.sin((t - T.disiplin) * 24) * .06 : 0; FDOOR.rotation.y = -1.7 * o + (t > T.slam ? -.05 * Math.exp(-(t - T.slam) * 9) * Math.abs(Math.sin((t - T.slam) * 22)) : 0); PLF.intensity = 1.3 * o;
    const fist = eo(seg(t, T.disiplin - .35, T.disiplin)); bim({ pos, head: hd, lean: .06 * (1 - k), hands: { L: { p: V(lerp(.36, .4, k), lerp(1.25, 1.0, k), lerp(.34, .02, k)), pole: V(1, -.3, -.4) }, R: { p: V(lerp(lerp(-.05, -.3, k), -.21, fist), lerp(lerp(1.28, 1.0, k), 1.42 + p, fist), lerp(lerp(.4, .05, k), .33, fist)), pole: V(-1, -.6, -.2) } }, look: { yaw: -.12 * k, pitch: 0, roll: -.03 }, face: { ...f0, brow: 1, wide: .1 } }); if (fist > .1) { hand('R', 'thumb', [0, 0, .25]); }
  }
  if (id === 'catatan') {
    const st = ei(seg(t, T.tempel - .18, T.tempel)), out = eio(seg(t, T.tempel + .3, T.tempel + .85)); NOTE.visible = true; NOTE.position.z = lerp(.24, .04, st); NOTE.rotation.z = lerp(.2, .0, st);
    const fl = seg(t, T.brosur, T.brosur + .5), fy = fl < 1 ? lerp(2.25, 1.42, fl * fl) : 1.42 + .02 * Math.exp(-(t - T.brosur - .5) * 9) * Math.sin((t - T.brosur) * 40); FLY.visible = t >= T.brosur; FLY.position.set(.44, fy, .066); FLY.rotation.z = fl < 1 ? .12 * Math.sin(fl * 9) : -.05 + .16 * Math.exp(-(t - T.brosur - .5) * 3) * Math.sin((t - T.brosur) * 11);
    // an arm reaches in and presses the note on
    const P0 = V(FRX + .36, 0, .1); bim({ pos: P0, head: Math.PI, hands: { L: { p: V(.35, 1.0, .0), pole: V(1, 0, -.4) }, R: { p: V(lerp(.22, -.35, out), lerp(1.33, 1.0, out), lerp(.56, .1, out)), pole: V(-1, -.8, -.3) } }, face: {} }); BIM.g.visible = false;
    if (out < 1) { HARM.visible = true; HARM.position.set(FRX + .0 + .62 * out, 1.29 - .42 * out, lerp(-.52, -.752, st) + .14 * out); HARM.rotation.set(-.12, 0, -.32 - .3 * out); } else HARM.visible = false;
  } else HARM.visible = false;
  // —— bedroom ——
  if (inB) { BWIN.children[0].material.map = WINTX2.tex; const op = id === 'hero' || id === 'timbang' ? 1 : .0; CURT.forEach((m, i) => { const s = i ? 1 : -1, k = id === 'hero' ? eo(seg(d, 0, .4)) : op; m.position.x = 1.32 + s * lerp(.33, .72, k); m.scale.x = lerp(1.0, .55, k); });
    const ring = t >= T.alarm && t < T.bangun + .5 ? 1 : 0; HAM.rotation.z = ring * .42 * Math.sin(t * 95); ALM.position.y = .69 + ring * .012 * Math.abs(Math.sin(t * 47)); ALM.rotation.y = id === 'alarm' ? 1.15 : -.12; ALM.rotation.z = ring * .06 * Math.sin(t * 71); ALM.position.x = .74 + ring * .008 * Math.sin(t * 60); BLUMP.visible = id === 'alarm'; BLAP.visible = id === 'bangun' || id === 'timbang'; SCALE.visible = id === 'timbang'; BLAP.position.set(-.35, .52, id === 'timbang' ? -.75 : -.2); BLAP.scale.set(1, id === 'timbang' ? .7 : 1, 1); }
  if (id === 'alarm') { const br = Math.sin(t * 2.6), j = t > T.alarm ? Math.sin(t * 40) * .012 : 0; BLUMP.scale.set(1, 1 + .06 * br + j * 2, 1);   // only the hair sticks out of the blanket
    pose(BIM, { pos: B_(-.35 + j, 0, -.9), head: 0, face: { shut: 1 } }); bim({ pos: B_(-.35 + j, .0, -1.28), head: 0, bed: true, hands: { L: V(.4, 1.0, .04), R: V(-.4, 1.0, .04) }, look: { yaw: .25, pitch: 0, roll: .06 }, face: { shut: 1, brow: -.5, open: .28 + .2 * br } }); BIM.g.rotation.set(Math.PI / 2 * -.0, 0, 0); BIM.g.position.set(60 - .35 + j, .62 , .24); BIM.g.rotation.x = -Math.PI / 2 + .06; }
  if (id === 'bangun') { const k = pop(t, sh.t0, .34), sh1 = Math.exp(-d * 3) * Math.sin(d * 30) * .03; bim({ pos: B_(-.35, 0, lerp(-1.1, -.98, k)), head: 0, bare: true, bed: true, drop: .3, lean: lerp(-.9, .02, Math.min(1.06, k)) + sh1, feet: { L: V(.13, .92, .78), R: V(-.13, .92, .78) }, hands: { L: { p: V(.34, .96, .24), pole: V(1, 0, -.4) }, R: { p: V(-.34, .96, .24), pole: V(-1, 0, -.4) } }, look: { yaw: 0, pitch: -.02 }, face: { wide: 1, brow: -.8, teeth: d > .85 ? .95 : 0, open: d < .85 ? .5 : 0 } }); }
  if (id === 'hero') { const w = Math.sin(t * 5) * .02, up = eo(seg(d, 0, .35)), arm = eo(seg(t, T.baru - .3, T.baru + .1)); CAPE.visible = CKNOT.visible = true; const m = CAPE.children[0], p = m.geometry.attributes.position; if (!m.userData.b) m.userData.b = p.array.slice(); const b0 = m.userData.b; for (let i = 0; i < p.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], v = -y / 1.5; p.setXYZ(i, x * (1 + .35 * v) + .42 * v * v + .05 * v * Math.sin(t * 4 + v * 5), y + .4 * v * v + .06 * v * Math.sin(t * 7 + x * 6), b0[i * 3 + 2] - .3 * v - .09 * v * Math.sin(t * 8 - v * 7 + x * 5)); } p.needsUpdate = true; m.geometry.computeVertexNormals();
    bim({ pos: B_(-.3, .5, -.75), head: .06, bare: true, bed: true, lean: -.05 + w, hands: arm > .02 ? { L: { p: V(.3, lerp(1.0, 2.12, arm), lerp(0, .16, arm)), pole: V(1, 0, -.4) }, R: HT.hips.R } : HT.hips, feet: { L: V(.2, .09, .05), R: V(-.2, .09, .02) }, look: { yaw: .04, pitch: -.04, roll: -.03 }, face: { ...f0, brow: .5, wide: .2, teeth: t > T.baru + .75 && mo < .06 ? .95 : 0 } }); if (arm > .1) hand('L', 'point', [.1, 0, -.1]);
    SUNB.forEach((s, i) => { s.visible = true; s.position.set(61.32 - .5 - i * .28, 1.45, -1.05 + i * .1); s.rotation.set(0, -.15, .75 + .07 * i); s.material.opacity = (.42 + .06 * Math.sin(t * 1.3 + i)) * up; }); }
  if (id === 'timbang') { // foot, foot, and the scale bolts
    const s1 = eio(seg(t, T.injak1 - .45, T.injak1)), a1 = pop(t, T.injak1 - .22, .22), s2 = seg(t, T.injak2 - .5, T.injak2), a2 = pop(t, T.injak2 - .25, .22), run = eio(seg(t, T.kabur, T.kabur + 1.0));
    const sx = .85 + .3 * a1 - .62 * a2 + (t > T.kabur ? 2.4 * Math.pow(seg(t, T.kabur, T.kabur + 1.1), 1.7) : 0), hop = .05 * Math.sin(Math.PI * clamp(a1, 0, 1)) * (a1 < 1 ? 1 : 0) + .05 * Math.sin(Math.PI * clamp(a2, 0, 1)) * (a2 < 1 ? 1 : 0), mv_ = t > T.kabur ? 1 : 0, fear = t > T.injak2 ? 1 : 0;
    SCALE.position.set(sx, .012 + hop + mv_ * .02 * Math.abs(Math.sin(t * 34)), .95); SCALE.rotation.set(0, mv_ * .5 * Math.min(1, (t - T.kabur) * 5), .05 * Math.sin(t * 45) * fear * (1 - mv_) + mv_ * .1 * Math.sin(t * 34)); SCTX.set(t > T.kabur - .3 ? 'x' : t > T.injak1 ? 'no' : '0'); SCLEG.forEach((q, i) => { q.rotation.x = mv_ * .9 * Math.sin(t * 34 + (i % 3 ? Math.PI : 0)); q.rotation.z = -mv_ * .8 * Math.sin(t * 34 + (i % 3 ? Math.PI : 0)); });
    const lft = (k, q) => q < 1 ? .2 * Math.sin(Math.PI * q) : 0, fx1 = lerp(.0, .02, s1), look2 = eio(seg(t, T.kabur + .1, T.kabur + .6)), kx = .86;
    bim({ pos: B_(kx, 0, .52), head: 0, bare: true, bed: true, lean: .12 * (1 - look2), hands: look2 > 0 ? { L: { p: V(.34, lerp(.95, 1.15, look2), .18), pole: V(1, 0, -.4) }, R: { p: V(-.34, lerp(.95, 1.15, look2), .18), pole: V(-1, 0, -.4) } } : null, feet: { L: V(.12 + .06 * s1, .09 + lft(1, s1), .02 + .36 * s1), R: V(-.14 - .06 * s2, .09 + lft(1, s2), .02 + .36 * ss(s2)) }, look: { yaw: .85 * look2, pitch: .5 * (1 - look2) + .15 * look2, roll: .06 * look2 }, face: { brow: -.8, wide: .7 * look2, open: .3 * look2 } }); }
  // —— the kitchen in the morning ——
  if (id === 'masuk') { const g_ = seg(d, 0, T.beku - sh.t0), fz = t >= T.beku ? 1 : 0, ph = Math.min(d, T.beku - sh.t0) * 7.5; lay(TABLE); const j = fz ? .03 * Math.exp(-(t - T.beku) * 5) * Math.sin((t - T.beku) * 40) : 0; bim({ pos: V(lerp(-.75, .12, g_), 0, lerp(-.45, .15, g_)), head: lerp(1.0, .12, fz ? eo(seg(t, T.beku, T.beku + .2)) : g_ * .5), bed: true, run: fz ? null : { ph, amp: .42 }, lean: j, hands: fz ? { L: { p: V(.42, 1.2, .1), pole: V(1, 0, -.4) }, R: { p: V(-.42, 1.2, .1), pole: V(-1, 0, -.4) } } : null, look: { yaw: 0, pitch: fz ? .16 : -.12, roll: fz ? 0 : .1 * Math.sin(ph) }, face: fz ? { wide: 1, open: .55, brow: -1 } : { shut: 1, teeth: .8, brow: -.2 } }); }
  const holyK = { cahaya: eo(seg(d, .1, 1.0)), dgor: 1, dgep: 1, dmar: 1, siapa: .55, sayang: .6, rezeki: .5 }[id] || 0;
  if (holyK > 0) { const fl = id === 'cahaya' ? eo(seg(d, .3, 1.6)) : ['dgor', 'dgep', 'dmar'].includes(id) ? 1 : 0; for (const k in TABLE) { const [x, z, r] = TABLE[k], i = Object.keys(TABLE).indexOf(k); place(food[k], TBX + x, .765 + fl * (.05 + .018 * Math.sin(t * 2.2 + i)), TBZ + z, r + (id === 'cahaya' ? 0 : fl * Math.sin(t * .7 + i) * .15)); }
    HOLY.intensity = 4.6 * holyK; BEAMS.forEach((b, i) => { b.visible = id === 'cahaya' || id === 'sayang'; const a = i * TAU / 9 + t * .05; b.position.set(TBX + Math.cos(a) * .4, 1.92, TBZ - .15 + Math.sin(a) * .2); b.rotation.set(.12 * Math.sin(a), 0, -.34 * Math.cos(a)); b.material.opacity = holyK * (.03 + .015 * Math.sin(t * 1.7 + i * 2)); });
    DUST.visible = true; const o = new THREE.Object3D(); for (let i = 0; i < 90; i++) { const y = ((hash(i, 3) * 1.7 - t * .09 * (1 + hash(i, 4))) % 1.7 + 1.7) % 1.7; o.position.set(TBX + (hash(i, 1) - .5) * 1.9 + .04 * Math.sin(t + i), .85 + y, TBZ - .3 + (hash(i, 2) - .5) * 1.1); o.rotation.set(t + i, t * 1.3 + i, 0); o.scale.setScalar((.4 + .8 * hash(i, 5)) * holyK * (.6 + .4 * Math.sin(t * 5 + i))); o.updateMatrix(); DUST.setMatrixAt(i, o.matrix); } DUST.instanceMatrix.needsUpdate = true; }
  if (id === 'cahaya') bim({ pos: V(TBX, 0, .32), head: 0, bed: true, hands: { L: { p: V(.2, 1.42, .28), pole: V(1, -.7, -.2) }, R: { p: V(-.2, 1.42, .28), pole: V(-1, -.7, -.2) } }, look: { pitch: .22 }, face: { wide: 1, open: .6, brow: -1 } });
  if (id === 'siapa') { const g_ = d < .5 ? 0 : Math.sin((d - .5) * 3.4) * .5 * (1 - seg(d, 2.2, 2.5)); bim({ pos: V(TBX, 0, .3), head: 0, bed: true, lean: .06, hands: { L: { p: V(.13, 1.33, .28), pole: V(1, -.6, -.2) }, R: { p: V(-.13, 1.33, .28), pole: V(-1, -.6, -.2) } }, look: { yaw: g_, pitch: .05, roll: g_ * .15 }, face: { ...f0, brow: -.7, wide: .65 } }); }
  if (id === 'sayang') { const s = Math.sin(d * 2.4) * .05; bim({ pos: V(TBX, 0, .5), head: 0, bed: true, lean: .14, hands: { L: { p: V(.36, 1.24, .4), pole: V(1, -.2, -.4) }, R: { p: V(-.36, 1.24, .4), pole: V(-1, -.2, -.4) } }, look: { yaw: s * 3, pitch: .14, roll: -.12 }, face: { ...f0, brow: -1, wide: .25 } }); }
  if (id === 'rezeki') { const k = pop(t, sh.t0 + .35, .5), bow = eio(seg(d, .2, .8)); bim({ pos: V(TBX, 0, .3), head: 0, bed: true, hands: { L: { p: V(.32, 1.18, .28), pole: V(1, -.3, -.4) }, R: { p: V(-.02, 1.27, .235), pole: V(-1, -.4, -.1) } }, look: { yaw: .0, pitch: .05 * bow, roll: .13 * bow }, face: { ...f0, shut: d > .25 && t < T.kedip ? 1 : 0, brow: -.6, smirk: 0, teeth: t > T.kedip && mo < .05 ? .7 : 0 } }); HALO.visible = k > .02; BIM.g.updateMatrixWorld(true); HALO.position.copy(BIM.neck.localToWorld(V(0, .4 + .008 * Math.sin(t * 4), -.01))); HALO.quaternion.copy(BIM.neck.getWorldQuaternion(new THREE.Quaternion())); HALO.rotateX(.18); HALO.scale.setScalar(Math.max(.01, k)); }
  // —— eating ——
  const eat = (o, side, from, kf, e = {}) => { const h = bite(side, kf, from); const other = side === 'L' ? 'R' : 'L'; sitB({ hands: { [side]: h, [other]: e.other || REST[other] }, look: e.look || { pitch: .05 }, face: e.face || {}, lean: e.lean ?? .08, bed: true }); hand(side, 'grip', toMouth(h)); inHand(o, side, 'grip', o === BITE.drum ? .19 : o === BITE.sate ? .17 : .11, .035, o === BITE.drum ? [0, 0, -1.5] : e.rot || [0, 0, 0]); };
  if (id === 'satu') { lay(TABLE); const k = eio(seg(t, sh.t0 + .15, sh.t0 + .7)), m = eio(seg(t, sh.t1 - .65, sh.t1 - .2)), h = V(lerp(-.32, -.2, k), lerp(1.24, 1.45, k), lerp(.52, .4, k)); eat(BITE.bakwan, 'R', h, m, { look: { yaw: -.06, pitch: .06 * (1 - m), roll: -.08 }, face: { ...f0, open: m > .5 ? .8 : f0.open, brow: -.5, wide: .1 }, rot: [1.2, 0, 0], other: { p: V(.12, 1.36, .3), pole: V(1, -.6, -.2) } }); hand('L', 'point', [.35, 0, .1]); }
  if (id === 'tambah') { lay(TABLE); const k = eio(seg(t, sh.t0 + .15, sh.t0 + .7)), m = eio(seg(t, sh.t1 - .6, sh.t1 - .2)), h = V(lerp(.32, .22, k), lerp(1.22, 1.44, k), lerp(.52, .4, k)); eat(BITE.drum, 'L', h, m, { look: { yaw: .08, pitch: .03, roll: .08 }, face: { ...f0, open: m > .5 ? .9 : f0.open, chew: .62, cp: t * 15, crumb: 1, brow: -.3 }, rot: [0, 0, 1.2] }); }
  if (id === 'sekalian') { lay(FEAST); const k = eo(seg(t, T.sekalian - .1, T.sekalian + .3)); sitB({ lean: .1 + .3 * k, hands: { L: { p: V(lerp(.3, .55, k), lerp(1.24, 1.32, k), lerp(.36, .2, k)), pole: V(1, 0, -.3) }, R: { p: V(-lerp(.3, .55, k), lerp(1.24, 1.32, k), lerp(.36, .2, k)), pole: V(-1, 0, -.3) } }, look: { pitch: -.1 - .25 * k }, face: { ...f0, chew: .7, cp: t * 15, crumb: 1, brow: .2, wide: .6 * k, teeth: mo < .05 && t > T.sekalian + .7 ? 1 : 0 } }); }
  const mk_ = { m1: ['bakwan', 'R', [1.2, 0, 0]], m2: ['drum', 'L', [0, 0, 1.2]], m4: ['mart', 'R', [.9, 0, 0]], m5: ['sate', 'L', [0, 0, -1.6]], m6: ['donut', 'R', [1.4, 0, 0]] }[id];
  if (mk_) { lay(FEAST); const cyc = (d * 3.1) % 1, m = cyc < .5 ? eio(cyc * 2) : 1 - eio((cyc - .5) * 2), s = mk_[1] === 'L' ? 1 : -1; eat(BITE[mk_[0]], mk_[1], V(s * .24, 1.34, .42), m, { look: { yaw: s * .06, pitch: .02 + .05 * Math.sin(t * 20), roll: s * .05 * Math.sin(t * 10) }, face: { shut: id === 'm4' || id === 'm6' ? 1 : 0, open: m > .55 ? 1 : 0, teeth: 0, chew: .85, cp: t * 26, crumb: 1, brow: -.5, wide: .4 }, rot: mk_[2] });
    if (id === 'm6') { const h = bite('L', 1 - m, V(.24, 1.34, .42)); const A = BIM.arms[1]; ik(A.sh, A.el, V(.25, 1.43, 0), .3, .3, h.p, h.pole); hand('L', 'grip', toMouth(h)); inHand(BITE.krup, 'L', 'grip', .12, .035, [1.2, 0, 0]); } }
  if (id === 'm3') { lay(FEAST); const n = Object.keys(FEAST); n.forEach((k, i) => { const p = pop(t, sh.t0 - .1 + i * .055, .3); if (p <= 0) food[k].visible = false; else { food[k].scale.setScalar(Math.max(.01, p)); food[k].position.y += .25 * (1 - Math.min(1, p)); } }); sitB({ lean: .12, hands: { L: { p: V(.4 + .1 * Math.sin(t * 19), 1.26, .5), pole: V(1, 0, -.3) }, R: { p: V(-.4 + .1 * Math.sin(t * 17), 1.26, .5), pole: V(-1, 0, -.3) } }, look: { pitch: -.5 }, face: { chew: .8, cp: t * 24, wide: .5, teeth: 1, crumb: 1 } }); }
  if (id === 'm7') { lay(FEAST); ['gorengan2', 'geprek2', 'bakso'].forEach(k => { food[k].visible = false; }); place(EMPTY, TBX + .58, .765, TBZ - .36); place(EMPTY2, TBX - .34, .765, TBZ - .36); const w = t * 21; sitB({ lean: .1, hands: { L: bite('L', .5 + .5 * Math.sin(w), V(.36, 1.26, .5)), R: bite('R', .5 - .5 * Math.sin(w), V(-.36, 1.26, .5)) }, look: { pitch: .05, roll: .06 * Math.sin(w) }, face: { chew: .95, cp: t * 26, crumb: 1, open: .5 + .5 * Math.sin(w * 2), brow: -.4, shut: 0, wide: .5 } }); hand('L', 'grip', V(-.4, .7, -.3)); inHand(BITE.drum, 'L', 'grip', .2, .036, [0, 0, -1.5]); hand('R', 'grip', V(.4, .7, -.3)); inHand(BITE.mart, 'R', 'grip', .11, .035, [.9, 0, 0]); }
  if (id === 'undur' || id === 'prank') { const M = { gorengan: FEAST.gorengan, martabak: FEAST.martabak, esteh: FEAST.esteh, esteh2: FEAST.esteh2, donuts: FEAST.donuts, kaleng: FEAST.kaleng, sate: [-.05, .34, .1] }; delete M.bakso; lay(M); place(EMPTY, TBX + .4, .765, TBZ - .2); place(EMPTY2, TBX - .36, .765, TBZ - .16); FLY.position.set(.52, 1.0, .05); FLY.rotation.z = -.5; }
  if (id === 'undur') { const j = eo(seg(t, T.jempol - .1, T.jempol + .22)), b = t > T.jempol ? .02 * Math.exp(-(t - T.jempol) * 4) * Math.sin((t - T.jempol) * 26) : 0; sitB({ hands: { L: { p: V(.24, 1.28, .38), pole: V(1, -.4, -.3) }, R: { p: V(lerp(-.27, -.215, j), lerp(1.2, 1.43, j) + b, lerp(.4, .46, j)), pole: V(-1, -.7, -.3) } }, look: { yaw: 0, pitch: -.03, roll: .06 * Math.sin(d * 1.6) }, lean: .04, face: { ...f0, open: mo * .85, chew: .8, cp: t * (mo > .08 ? 6 : 17), crumb: 1, brow: t > T.jempol ? .5 : -.4, half: 0 } }); hand('L', 'grip', V(-.15, 1, .1)); inHand(BITE.drum, 'L', 'grip', .205, .036, [0, 0, -1.5]); if (j > .05) hand('R', 'thumb', [0, .15, 0]); }
  if (id === 'prank') { const k = eo(seg(t, T.prank - .12, T.prank + .1)), a = eo(seg(t, T.awur - .1, T.awur + .16)), w = Math.sin(t * 17), stand = a; const L = { p: V(lerp(.36, .44 + .06 * w, a), lerp(1.62, 1.92 + .1 * w, a), lerp(.34, .26, a)), pole: V(1, -.6, -.2) }, R = { p: V(lerp(-.36, -.44 + .06 * w, a), lerp(1.62, 1.92 - .1 * w, a), lerp(.34, .26, a)), pole: V(-1, -.6, -.2) };
    bim({ pos: V(TBX, 0, lerp(.74, .66, stand)), head: 0, bed: true, drop: lerp(.44, .02 + .05 * Math.abs(w), stand), feet: stand < .5 ? SEAT.feet : null, lean: lerp(.16 * k, .04, a), hands: { L, R }, look: { pitch: lerp(-.05, -.12, a), roll: .07 * w * a }, face: { open: Math.max(mo * 1.15, t < T.emplok ? .35 : 0), chew: .6, cp: t * 15, crumb: 1, brow: -.7, wide: 1, teeth: t > T.emplok + 1.3 && mo < .08 ? 1.05 : 0 } }); CHAIR.visible = stand < .5; if (t > T.awur - .1) rain(t, T.awur - .1);
    if (t > T.emplok + .55) { const h = bite('R', eo(seg(t, T.emplok + .55, T.emplok + .8)), V(-.4, 1.8, .26)); const A = BIM.arms[0]; BIM.g.updateMatrixWorld(true); ik(A.sh, A.el, V(-.25, 1.43, 0), .3, .3, h.p, h.pole); hand('R', 'grip', toMouth(h)); inHand(BITE.mart, 'R', 'grip', .11, .035, [.9, 0, 0]); } }
  if (id === 'dgor' || id === 'dgep' || id === 'dmar') BIM.g.visible = false;
}
// the arm that sticks the note on the fridge (seen from behind his hand)
const HARM = grp(); HARM.add(merged([...HANDG.point(1).slice(0, 2), ...[-.027, -.009, .009, .027].flatMap((x, i) => [cap(.0125, [.05, .058, .055, .045][i], x, .118 + [-.002, .004, .002, -.004][i], .004, .08), nail(x, .15 + [-.002, .008, .005, -.008][i], -.007)]), cap(.0135, .042, .046, .066, .008, 0, -.75), cyl(.042, .055, .34, 0, -.17, 0, SK, 16), cyl(.08, .078, .14, 0, -.4, 0, TEE, 16)])); HARM.visible = false;

// —————————————————— HUD ——————————————————
function donutIcon(x, y, s) { g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.lineWidth = s * .78; g.strokeStyle = '#d8924a'; g.beginPath(); g.arc(0, 0, s * .66, 0, TAU); g.stroke(); g.shadowBlur = 0; g.lineWidth = s * .56; g.strokeStyle = '#f08ab0'; g.beginPath(); g.arc(0, 0, s * .66, 0, TAU); g.stroke(); ['#fff', '#ffe04a', '#5ac8e8', '#fff', '#ffe04a', '#7ad85a'].forEach((c, i) => { g.save(); g.rotate(i * TAU / 6 + .3); g.translate(s * .68, 0); g.rotate(i); g.fillStyle = c; g.fillRect(-s * .13, -s * .045, s * .26, s * .09); g.restore(); }); g.restore(); }
function siren(x, y, s, t) { const on = Math.sin(t * TAU * 2) > 0; g.save(); g.translate(x, y); if (on) { const q = g.createRadialGradient(0, -s * .2, s * .2, 0, -s * .2, s * 2.4); q.addColorStop(0, 'rgba(255,70,60,.75)'); q.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = q; g.fillRect(-s * 2.5, -s * 2.8, s * 5, s * 5); }
  g.fillStyle = on ? '#ff4a3c' : '#c8202a'; g.beginPath(); g.moveTo(-s * .62, s * .42); g.lineTo(-s * .62, -s * .1); g.arc(0, -s * .1, s * .62, Math.PI, 0); g.lineTo(s * .62, s * .42); g.closePath(); g.fill(); const w = Math.cos(t * TAU * 2) * s * .3; g.fillStyle = 'rgba(255,240,220,.9)'; g.beginPath(); g.ellipse(w, -s * .08, s * .16, s * .34, 0, 0, TAU); g.fill(); g.fillStyle = '#e8ecf0'; g.beginPath(); g.roundRect(-s * .85, s * .42, s * 1.7, s * .36, s * .1); g.fill();
  g.strokeStyle = '#ffd84a'; g.lineWidth = s * .12; g.lineCap = 'round'; if (on) for (const a of [-2.7, -2.1, -1.57, -1.04, -.44]) { g.beginPath(); g.moveTo(Math.cos(a) * s * .95, -s * .1 + Math.sin(a) * s * .95); g.lineTo(Math.cos(a) * s * 1.25, -s * .1 + Math.sin(a) * s * 1.25); g.stroke(); } g.restore(); }
function hookSign(t, t0, t1) { if (t < t0 || t >= t1) return; const p = Math.min(1.06, pop(t, t0, .3)), al = 1 - ss(seg(t, t1 - .2, t1)), cx = W / 2, y = 158, bw = 900, bh = 292; g.save(); g.globalAlpha = al; g.translate(cx, y + bh / 2); g.scale(p, p); g.rotate(-.018); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 8; rr(-bw / 2, -bh / 2, bw, bh, 34, '#fff6dc'); g.shadowBlur = 0; g.shadowOffsetY = 0; g.save(); g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 34); g.clip(); for (const yy of [-bh / 2, bh / 2 - 30]) for (let i = -1; i < 22; i++) { const x = -bw / 2 + i * 48 + (t * 40) % 48; g.fillStyle = i % 2 ? '#d8242c' : '#ffd84a'; } g.fillStyle = '#d8242c'; g.fillRect(-bw / 2, -bh / 2, bw, 24); g.fillRect(-bw / 2, bh / 2 - 24, bw, 24); g.fillStyle = '#fff6dc'; for (const yy of [-bh / 2, bh / 2 - 24]) for (let i = -1; i < 20; i++) { const x = -bw / 2 + i * 54 + (t * 50) % 54; g.beginPath(); g.moveTo(x, yy + 24); g.lineTo(x + 24, yy); g.lineTo(x + 46, yy); g.lineTo(x + 22, yy + 24); g.fill(); } g.restore();
  siren(-bw / 2 + 122, 6, 78, t); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 116px "Josefin Sans"'; g.fillStyle = '#c41c24'; g.fillText('FIX DIET', 90, -44); g.font = '600 88px "Josefin Sans"'; g.fillStyle = '#1d2330'; g.fillText('MULAI BESOK!', 90, 62); g.restore(); if (t - t0 > .3 && al > .99) shown.hook = { text: 'FIX DIET MULAI BESOK!', box: [cx - bw / 2, y, cx + bw / 2, y + bh] }; }
function bigText(t, L, parts, size, y0, t1) { if (t < L.t - .05 || t >= t1) return; const al = 1 - ss(seg(t, t1 - .2, t1)), p = Math.min(1.1, pop(t, L.t - .05, .28)), sk = Math.sin(t * 60) * 5 * Math.exp(-(t - L.t) * 1.2); g.save(); g.globalAlpha = al; g.translate(W / 2 + sk, y0); g.scale(p, p); g.rotate(-.035); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${size}px "Josefin Sans"`; g.lineJoin = 'round';
  parts.forEach((s, i) => { const y = (i - (parts.length - 1) / 2) * size * 1.02; g.strokeStyle = '#7a1016'; g.lineWidth = 34; g.strokeText(s, 0, y); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.strokeText(s, 0, y); g.fillStyle = i ? '#ffb020' : '#e8302a'; g.fillText(s, 0, y); }); g.restore(); if (al > .99 && t > L.t + .15) shown[L.id] = { text: parts.join(' '), box: [130, y0 - 170, W - 130, y0 + 170] }; }
const BIG = { d7a: 1, d7b: 1 };
function hud(t, sh) {
  g.clearRect(0, 0, W, H); for (const k in shown) delete shown[k]; const id = sh.id;
  hookSign(t, .3, T.umpet + .9);
  if (id === 'catatan' && t > T.brosur + .5) reportRect('brosur', 'PROMO MARTABAK HARI INI!', FLY.children[0], .4, .54, 640, 860, 60, 40, 580, 820);
  if (id === 'prank' || ['m1', 'm2', 'm4', 'm5', 'm6', 'm7'].includes(id)) { const r = mulberry(Math.floor(t * 12) + 5); g.save(); g.globalAlpha = id === 'prank' ? .42 : .3; g.strokeStyle = '#fff8e0'; for (let i = 0; i < 30; i++) { const an = r() * TAU, r0 = 720 + r() * 240; g.lineWidth = 3 + 6 * r(); g.beginPath(); g.moveTo(W / 2 + Math.cos(an) * r0 * .78, 860 + Math.sin(an) * r0 * 1.25); g.lineTo(W / 2 + Math.cos(an) * (r0 + 420) * .78, 860 + Math.sin(an) * (r0 + 420) * 1.25); g.stroke(); } g.restore(); }
  const L = subAt(t); if (!L) return;
  const al = ss(seg(t, L.cue[0], L.cue[0] + .12)) * (1 - ss(seg(t, L.cue[1] - .12, L.cue[1])));
  if (BIG[L.id]) { bigText(t, LINES.find(q => q.id === 'd7a'), ['PRANKKK!'], 190, SUB_Y - 40 - 300 * eio(seg(t, T.awur - .12, T.awur + .1)), T.awur + 1.12); if (L.id === 'd7b') bigText(t, L, ['AWUR-AWUR', 'EMPLOKK!'], 150, SUB_Y - 40, DUR + 1); return; }
  { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190), k = al; gr.addColorStop(0, 'rgba(24,10,6,0)'); gr.addColorStop(.5, `rgba(24,10,6,${.55 * k})`); gr.addColorStop(1, 'rgba(24,10,6,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
  g.save(); g.globalAlpha = al; g.font = SUB_FONT; const lines = wrap(L.text); g.textBaseline = 'middle'; g.textAlign = 'left'; const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 66) / 2; donutIcon(x0 + 18, SUB_Y + 2 - (lines.length - 1) * 31, 21); lines.forEach((s, i) => { g.shadowColor = 'rgba(10,5,2,.85)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf6'; g.fillText(s, x0 + 66, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 62); }); g.restore();
}

// —————————————————— render(t) ——————————————————
function render(t) {
  const sh = shotAt(t), id = sh.id; placeAll(t, sh); cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  camera.position.copy(CAM.pos); camera.lookAt(CAM.tg);
  let shake = 0; for (const [q, k] of [[T.slam, .02], [T.tempel, .008], [T.brosur + .5, .008], [T.bangun, .012], [T.beku, .014], [T.prank, .02], [T.awur, .016], [T.emplok, .02]]) if (t >= q && t < q + 1) shake += k * Math.exp(-(t - q) * 8); if (id === 'alarm' && t > T.alarm) shake += .003;
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = .04; camera.far = 120; camera.updateProjectionMatrix();
  const lk = litOf(id), L = LIT[lk]; hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4]; key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg.clone(), ex = clamp(CAM.pos.distanceTo(tg) * .9 + .6, 1.1, 3.4); key.position.copy(tg).add(V(...L[7]).normalize().multiplyScalar(2.6)); key.target.position.copy(tg);
  Object.assign(key.shadow.camera, { left: -ex, right: ex, top: ex, bottom: -ex, near: .05, far: 9 }); key.shadow.camera.updateProjectionMatrix(); rim.position.set(tg.x - 5, tg.y + 3, tg.z - 5); if (id === 'kulkas') rim.position.set(tg.x + 3, tg.y + 2, tg.z + 5); rim.target.position.copy(tg);
  const c = post.comp; c.zen.value.set(L[0]); c.hor.value.set(L[1]); c.stars.value = 0; c.time.value = t; c.hz0.value = 26; c.hz1.value = 120; c.focus.value = CAM.focus; c.aperture.value = CAM.ap; c.maxCoc.value = 1;
  const gd = post.grade, holy = lk === 'holy' || lk === 'hface'; gd.sat.value = holy ? 1.12 : 1.14; gd.contrast.value = .13; gd.lift.value.setRGB(.014, .008, .012); gd.vig.value = holy ? .34 : .18; gd.tint.value.setRGB(...(lk === 'fridge' ? [.95, 1, 1.06] : lk === 'night' || lk === 'nface' ? [1.03, .985, .97] : [1.035, .995, .95]));
  gd.flash.value = id === 'cahaya' ? .7 * Math.exp(-(t - sh.t0) * 4) : id === 'prank' && t > T.prank ? .35 * Math.exp(-(t - T.prank) * 9) : 0;
  post.composer.render(); hud(t, sh);
}
window.render = render; window.DUR = DUR; window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

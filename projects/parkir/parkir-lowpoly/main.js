// "Tukang Parkir Gaib" — low-poly mystery satire (9:16, 94.8 s, loops). A parking lot in front of a minimarket at night, three
// researchers, one cat, and the attendant nobody ever sees arrive. All characters and shops are generic, invented designs.
// Sets: PK (x 0, minimarket + lot + road), KS (x 40, cashier), LB (x 80, lab), SK (x 120, witness room).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, SHOTS, shotAt, pop, subAt } from './timeline.js';
import { makePost } from './post.js';
import { makePerson, foldedCloak, plant, officeChair, mug, bottle, rbox, cyl, sph, tor, lathe, tube, shade, paintFn } from './kit.js';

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
// side profile [[z, y], …] extruded across x with bevelled edges (vehicles)
const ext = (pts, w, hex, bev = .02, x = 0) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))); const b = Math.min(bev, w / 3);
  const g = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2).translate(x, 0, 0); return paint(g, hex); };
const sideWin = (pts, x, hex) => { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))); return paint(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }).translate(0, 0, -.006).rotateY(-Math.PI / 2).translate(x, 0, 0), hex); };
const grp = (parent = scene) => { const g = new THREE.Group(); parent.add(g); return g; };
const bar = (a, b, r, hex, seg = 6) => { const d = b.clone().sub(a), L = d.length(); return paint(new THREE.CylinderGeometry(r, r, L, seg).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), hex); };

// —————————————————— the cast ——————————————————
// —— the attendant: orange safety vest with reflective tape, cap, moustache, whistle on a cord, towel round the neck
const ORG = '#ff6a14', TAPE = '#e6ebf0';
const VESTM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .75, emissive: '#ff5a08', emissiveIntensity: .12 });
const TAPEM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .35, metalness: .1, emissive: '#dfeaff', emissiveIntensity: .15 });
const PKR = person({ skin: '#a9704a', hair: { style: 'bald', color: '#1a1412', seed: 21 }, beard: { color: '#1a1412', kind: 'moustache' }, eye: '#2a1a10', shirt: '#4a5a6e', lower: '#39465a', trousers: '#39465a', sleeve: '#4a5a6e', cuff: '#3a485a', forearm: '#a9704a', shoes: '#5a3a26', sole: '#c8b48a', belt: '#2a1e16', collar: '#3f4e60' });
{ const open_ = .26, vsh = paint(new THREE.LatheGeometry(TORSO_PTS.filter(([r, y]) => y > .91 && y < 1.47).map(([r, y]) => new THREE.Vector2(r * 1.13, y)), 30, open_, TAU - open_ * 2).scale(1, 1, .64), ORG);
  addTo(PKR.body, [vsh, 
    ...[-1, 1].map(s => torsoLine(s * .27, .97, 1.44, shade(ORG, .7), .008, 1.14)),
    rbox(.075, .08, .012, .1, 1.33, .135, shade(ORG, .85), .2), box(.078, .018, .016, .1, 1.365, .137, shade(ORG, .65)), cyl(.005, .005, .09, .085, 1.36, .147, '#2a5ab0', 6),
    ...[-1, 1].map(s => rbox(.1, .085, .012, s * .11, 1.0, .132, shade(ORG, .85), .2))], VESTM).material.side = THREE.DoubleSide;
  addTo(PKR.body, [torsoRing(1.1, TAPE, .017, 1.17), torsoRing(1.22, TAPE, .017, 1.165), ...[-.95, .95, Math.PI - .55, Math.PI + .55].map(a => torsoLine(a, 1.1, 1.45, TAPE, .016, 1.13))], TAPEM);
  addTo(PKR.body, [
    // towel ("handuk") round the neck
    paint(new THREE.TorusGeometry(.098, .028, 6, 18).rotateX(Math.PI / 2 + .12).scale(1.05, 1, .95).translate(0, 1.49, .0), '#e8ecf0'), ...[-1, 1].map(s => rbox(.07, .2, .022, s * .078, 1.38, .15, '#e8ecf0', .3)), ...[-1, 1].map(s => box(.071, .016, .024, s * .078, 1.3, .151, '#3a7ac0'))]);
  // cap: crown panels, button, curved brim
  const dome = new THREE.SphereGeometry(.15, 16, 7, 0, TAU, 0, Math.PI * .5).scale(.9, .7, .98).translate(0, .212, -.004);
  addTo(PKR.neck, [paintFn(dome, (x, y, z) => Math.floor((Math.atan2(x, z) + Math.PI) / (TAU / 6)) % 2 ? '#24406e' : '#1f3760'), sph(.011, 0, .32, -.004, '#c8d0dc'), paint(new THREE.CylinderGeometry(.128, .132, .013, 20, 1, false, -1.15, 2.3).scale(.92, 1, 1.5).rotateX(.2).translate(0, .212, .06), '#1a2e52'),
    paint(new THREE.TorusGeometry(.143, .008, 5, 24).rotateX(Math.PI / 2).scale(.92, 1, 1.0).translate(0, .213, -.004), '#16294a')]);
  // plastic sandals over the feet, a wristwatch, rolled cuffs
  addTo(PKR.arms[1].el, [tor(.043, .008, 0, -.225, 0, '#2a2a30', Math.PI / 2, 14), cyl(.018, .018, .01, .044, -.225, 0, '#d8c070', 10).rotateZ(0)]);
  for (const L of PKR.legs) addTo(L.kn, [tor(.062, .012, 0, -.3, 0, '#5a6a82', Math.PI / 2, 14)]); }
const VESTTX = ctex(512, 200, (c, w, h) => { c.clearRect(0, 0, w, h); ctr(c, 'PARKIR', w / 2, h / 2 + 8, 120, '#ffffff'); });
{ const p = plane(.23, .09, new THREE.MeshStandardMaterial({ map: VESTTX.tex, transparent: true, emissive: '#ffffff', emissiveMap: VESTTX.tex, emissiveIntensity: .25, roughness: .4 })); p.position.set(0, 1.335, -.158); p.rotation.set(.06, Math.PI, 0); PKR.body.add(p); PKR.backText = p; }
// pea whistle: round chamber, square mouthpiece, sound slot, ring; the cord runs to the neck
const WHIS = grp();
{ WHIS.add(merged([paint(new THREE.CylinderGeometry(.017, .017, .02, 18).rotateZ(Math.PI / 2), '#ff8a1e'), paint(new THREE.CylinderGeometry(.0095, .0095, .0215, 14).rotateZ(Math.PI / 2), '#ffb060'), rbox(.019, .012, .036, 0, .0105, -.024, '#ff8a1e', .2), box(.0145, .003, .008, 0, .017, -.013, '#3a1a08'), rbox(.0195, .0145, .008, 0, .0105, -.04, '#e8741a', .3), tor(.008, .0015, 0, -.004, .023, '#d8dce2', 0, 14).rotateY(0)], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .1 }))); WHIS.visible = false; }
const CORD = grp(PKR.body); CORD.add(merged([tube([V(-.08, 1.5, .09), V(-.07, 1.38, .16), V(-.02, 1.27, .17), V(.03, 1.34, .165), V(.08, 1.5, .09)], .0035, '#f0f0e8', 20, 5)]));
const WHANG = WHIS.clone(); WHANG.visible = true; WHANG.position.set(-.018, 1.255, .178); WHANG.rotation.set(1.4, 0, 0); PKR.body.add(WHANG);
// red light baton
const BATON = grp(); { BATON.add(merged([cyl(.014, .016, .12, 0, 0, 0, '#1d1f24', 10), cyl(.018, .018, .012, 0, .065, 0, '#2a2d34', 10)])); const g = mesh(new THREE.CapsuleGeometry(.017, .24, 4, 10).translate(0, .2, 0), GLOW('#ff3a1a', 2.2), false); BATON.add(g); BATON.visible = false; }

// —— lab coat: a long flared shell over the torso with lapels, pockets, pens and an ID card
function coat(P, o = {}) { const W_ = '#f3f3ee', G = '#d9dbd8';
  addTo(P.body, [torsoShell((x, y, z, a) => Math.abs(a) < .13 && y > 1.12 ? (o.inner || '#6a8ab0') : W_, 1.12, .9, 1.47), torsoLine(0, .9, 1.14, G, .004, 1.13),
    ...[-1, 1].map(s => paint(new THREE.BoxGeometry(.05, .24, .012).rotateZ(s * .28).translate(s * .062, 1.33, .148), G)), ...[1.08, .99].map(y => sph(.008, .02, y, .135, '#9aa0a8', 1, 1, .6, 6, 4)),
    ...[-1, 1].map(s => rbox(.1, .11, .012, s * .115, .98, .125, G, .15)), rbox(.075, .085, .01, .11, 1.29, .142, G, .15), ...[0, 1].map(i => cyl(.0045, .0045, .07, .095 + i * .018, 1.335, .15, ['#2a5ab0', '#c8302a'][i], 6)),
    tube([V(-.07, 1.48, .1), V(-.05, 1.34, .15), V(-.03, 1.24, .15), V(.0, 1.34, .152), V(.06, 1.48, .1)], .0035, '#e8a020', 14, 4), rbox(.065, .085, .006, -.03, 1.19, .15, '#ffffff', .2), box(.03, .035, .008, -.03, 1.2, .151, '#c98d62'), box(.045, .008, .008, -.03, 1.165, .151, '#3a6ab0')]);
  const sk = addTo(P.body, [foldedCloak(.196, .27, .44, .12, TAU - .24, 9, .012, W_, 44).scale(1, 1, .72).translate(0, .97, 0)], VCS); P.skirt = sk; }
const R1 = person({ skin: '#d9a077', hair: { style: 'bald', color: '#a8a8a8', seed: 31 }, beard: { color: '#a8a8a8', kind: 'goatee' }, eye: '#3a2a1a', shirt: '#6a8ab0', lower: '#4a4038', trousers: '#4a4038', sleeve: '#f3f3ee', cuff: '#e2e4e0', shoes: '#2a1e16', collar: '#6a8ab0' }); coat(R1); glasses(R1, '#1d1f24');
const R2 = person({ skin: '#e0ad84', eye: '#2a1a10', brow: '#2a1d16', shirt: '#3f8a86', lower: '#2a3a4a', trousers: '#2a3a4a', sleeve: '#f3f3ee', cuff: '#e2e4e0', shoes: '#f0f0ec', sole: '#c8302a', collar: '#3f8a86' }); coat(R2, { inner: '#3f8a86' });
{ const hg = new THREE.SphereGeometry(.152, 22, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74); addTo(R2.neck, [paint(hg.scale(.98, 1.08, 1.05).translate(0, .165, -.004), '#2f9a94'), foldedCloak(.1, .225, .22, 0, TAU, 9, .01, '#2f9a94').scale(1, 1, .9).translate(0, .04, 0)], VCS); }
const R3 = person({ skin: '#c98d62', hair: { style: 'side', color: '#241a14', seed: 33 }, eye: '#2a1a10', shirt: '#e8b030', lower: '#3a4a6a', trousers: '#3a4a6a', sleeve: '#f3f3ee', cuff: '#e2e4e0', shoes: '#c8302a', sole: '#f4f4f0', collar: '#e8b030' }); coat(R3, { inner: '#e8b030' });
{ addTo(R3.neck, [tor(.115, .014, 0, -.0, .01, '#2a2d34', Math.PI / 2 + .3, 20), ...[-1, 1].map(s => cyl(.038, .038, .03, s * .1, -.02, .06, '#e84a3a', 14))]); }   // headphones round the neck
const LAB = [R1, R2, R3];
// —— the cashier: teal polo with yellow trim, ponytail, visor, name badge; a perfectly flat face
const KSR = person({ skin: '#e8b88e', hair: { style: 'bun', color: '#2a1a14', seed: 35 }, eye: '#2a1a10', shirt: '#1f8a86', lower: '#2a2d3a', trousers: '#2a2d3a', sleeve: '#1f8a86', forearm: '#e8b88e', cuff: '#ffc83a', shoes: '#1a1a1a', collar: '#ffc83a', waist: .92 });
addTo(KSR.body, [torsoLine(.45, .95, 1.46, '#ffc83a', .008, 1.03), torsoLine(-.45, .95, 1.46, '#ffc83a', .008, 1.03), rbox(.085, .035, .01, .1, 1.35, .135, '#ffffff', .2), box(.06, .008, .012, .1, 1.352, .136, '#2a2d34'), ...[1.44, 1.4, 1.36].map(y => sph(.006, 0, y, .128 - (y - 1.36) * .2, '#ffffff', 1, 1, .6, 6, 4))]);
addTo(KSR.neck, [paint(new THREE.TorusGeometry(.135, .015, 6, 24).rotateX(Math.PI / 2 + .06).scale(.95, 1, 1.04).translate(0, .245, -.004), '#1f8a86'), paint(new THREE.CylinderGeometry(.125, .13, .012, 20, 1, false, -1.1, 2.2).scale(.95, 1, 1.4).rotateX(.18).translate(0, .245, .055), '#ffc83a')]);
// —— "lo": the rider, a hoodie and an open-face helmet
const GUY = person({ skin: '#c98d62', hair: { style: 'bald', color: '#1a1412', seed: 36 }, eye: '#2a1a10', shirt: '#5a3a7a', lower: '#2a3040', trousers: '#2a3040', sleeve: '#5a3a7a', cuff: '#452a60', shoes: '#e8e8e4', collar: '#452a60' });
addTo(GUY.neck, [paint(new THREE.SphereGeometry(.17, 18, 10, 0, TAU, 0, Math.PI * .56).scale(1, 1, 1.05).translate(0, .18, -.015), '#e8e4da'), tor(.166, .01, 0, .15, -.015, '#2a2d34', Math.PI / 2, 24)]);
// —— witnesses: only ever seen as silhouettes, so they differ in outline (bun, helmet, cap, tall, small, hijab)
const WIT = [person({ skin: '#8d5a3b', hair: { style: 'bun', color: '#1a1412', seed: 51 }, shirt: '#8a4a5a', trousers: '#2a2a3a' }), person({ skin: '#8d5a3b', hair: { style: 'bald', color: '#666' }, shirt: '#4a6a4a', trousers: '#2a2a3a', beard: { color: '#333', kind: 'full' } }),
  person({ skin: '#8d5a3b', hair: { style: 'short', color: '#1a1412', seed: 53 }, shirt: '#3a6a3a', trousers: '#2a2a3a' }), person({ skin: '#8d5a3b', shirt: '#6a5a8a', trousers: '#4a3a5a' }), person({ skin: '#8d5a3b', hair: { style: 'long', color: '#1a1412', seed: 55 }, shirt: '#8a7a4a', trousers: '#2a2a3a' }), person({ skin: '#8d5a3b', hair: { style: 'side', color: '#1a1412', seed: 56 }, shirt: '#8a8a8a', trousers: '#2a2a3a' })];
addTo(WIT[2].neck, [paint(new THREE.SphereGeometry(.18, 18, 10, 0, TAU, 0, Math.PI * .6).translate(0, .18, -.01), '#3a8a4a'), box(.2, .02, .12, 0, .2, .17, '#2a2d34')]);
addTo(WIT[3].neck, [paint(new THREE.SphereGeometry(.156, 20, 14, Math.PI / 2 + .9, TAU - 1.8, 0, Math.PI * .74).translate(0, .165, -.004), '#7a6a9a'), foldedCloak(.1, .27, .3, 0, TAU, 9, .012, '#7a6a9a').translate(0, .05, 0)], VCS);
const WITS = [1, 1.03, 1.0, .95, 1.06, .74];

// —————————————————— the cat ——————————————————
const CATM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 });
const CATEYE = new THREE.MeshStandardMaterial({ color: '#c8f060', emissive: '#c8f060', emissiveIntensity: .5, roughness: .3 });
const CAT = grp();
{ const O1 = '#e08a3a', O2 = '#b8602a', WH = '#f6eee0';
  const fur = (x, y, z) => z > .055 && y < .2 && Math.abs(x) < .06 ? WH : Math.sin(y * 62 + Math.abs(x) * 20) > .45 && z < .08 ? O2 : O1;
  // sitting: pear body leaning back over the haunches, front legs straight, tail wrapped round
  const body = new THREE.LatheGeometry([[0, 0], [.085, .005], [.115, .05], [.112, .1], [.092, .17], [.07, .23], [.058, .275], [.04, .3], [0, .31]].map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(.92, 1, 1.15);
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + .05 * (y / .3)); }
  CAT.add(merged([paintFn(body, fur), ...[-1, 1].flatMap(s => [paintFn(new THREE.SphereGeometry(.072, 10, 8).scale(.62, .95, 1.15).translate(s * .078, .07, .0), fur), rbox(.042, .03, .1, s * .085, .016, .085, WH, .4),
    cyl(.024, .021, .17, s * .036, .1, .108, O1, 8), sph(.028, s * .036, .02, .122, WH, 1, .7, 1.3, 8, 6)])], CATM));
  const hd = grp(CAT); hd.position.set(0, .315, .06); CAT.head = hd;
  const hg = new THREE.SphereGeometry(.078, 14, 10).scale(1.08, .92, .95), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const y = hp.getY(i), z = hp.getZ(i); if (y < 0 && z > 0) hp.setZ(i, z + .012); }
  hd.add(merged([paintFn(hg.translate(0, .035, .01), (x, y, z) => z > .055 && y < .035 && Math.abs(x) < .045 ? WH : y > .06 && Math.abs(Math.abs(x) - .02) < .01 ? O2 : Math.abs(x) > .06 && Math.sin(y * 150) > .3 ? O2 : O1),
    ...[-1, 1].flatMap(s => [paint(new THREE.ConeGeometry(.034, .062, 4).rotateY(Math.PI / 4).scale(1, 1, .55).rotateZ(-s * .28).translate(s * .048, .118, 0), O1), paint(new THREE.ConeGeometry(.021, .042, 4).rotateY(Math.PI / 4).scale(1, 1, .4).rotateZ(-s * .28).translate(s * .047, .113, .011), '#f0a8a0'),
      sph(.021, s * .017, .012, .084, WH, 1, .8, .9, 8, 6), ...[0, 1, 2].map(k => bar(V(s * .03, .014 + k * .005, .088), V(s * .115, .004 + k * .016, .07), .0009, '#ffffff', 3))]),
    paint(new THREE.ConeGeometry(.0085, .011, 3).rotateX(Math.PI).rotateY(0).translate(0, .028, .1), '#e07a80')], CATM));
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(.0165, 10, 8).scale(1, 1.05, .55), CATEYE, false); e.position.set(s * .032, .047, .077); hd.add(e); const pu = mesh(new THREE.SphereGeometry(.009, 6, 6).scale(.45, 1.5, .5), M('#101010'), false); pu.position.set(0, 0, .0075); e.add(pu); (CAT.eyes ||= []).push(e); }
  const tl = grp(CAT); tl.position.set(0, .03, -.1); CAT.tail = tl; tl.add(merged([paintFn(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(.08, 0, -.05), V(.17, .0, .0), V(.19, .01, .1), V(.14, .03, .17), V(.1, .06, .185)]), 24, .02, 7), (x, y, z) => z > .13 ? WH : Math.sin(x * 90 + z * 60) > .3 ? O2 : O1), sph(.02, .1, .06, .185, WH)], CATM));
  // its own little safety vest (night 2)
  const sh = new THREE.LatheGeometry([[.124, .075], [.121, .11], [.102, .17], [.08, .23], [.07, .262]].map(([r, y]) => new THREE.Vector2(r, y)), 18).scale(.95, 1, 1.15), q = sh.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + .05 * (q.getY(i) / .3));
  const vg = grp(CAT); CAT.vest = vg; const vs = mesh(paint(sh, ORG), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: .7, emissive: '#ff5a08', emissiveIntensity: .3 })); vg.add(vs);
  vg.add(merged([.115, .175].map((y, i) => paint(new THREE.TorusGeometry([.123, .104][i], .0075, 5, 26).rotateX(Math.PI / 2).scale(.95, 1, 1.15).translate(0, y, .05 * y / .3), TAPE)).concat([paint(new THREE.TorusGeometry(.072, .009, 5, 20).rotateX(Math.PI / 2).scale(.95, 1, 1.15).translate(0, .262, .044), shade(ORG, .75))]), TAPEM));
  vg.visible = false; }

// —————————————————— the scooter ("motor matic"), faces +z ——————————————————
const SPEEDTX = ctex(256, 160, (c, w, h, k) => { const on = k === 'on'; c.fillStyle = on ? '#0c1a26' : '#0a0c10'; c.fillRect(0, 0, w, h); c.strokeStyle = on ? '#8ae0ff' : '#4a525c'; c.lineWidth = 7; c.beginPath(); c.arc(128, 104, 74, Math.PI * .95, Math.PI * 2.05); c.stroke();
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
const MOTO = scooter();
const ignite = (m, on) => { m.lamp.material.color.set(on ? '#fff2d0' : '#5a6068').multiplyScalar(on ? 3 : 1); m.tail.material.color.set(on ? '#ff2a1a' : '#6a1010').multiplyScalar(on ? 2.2 : 1); SPEEDTX.set(on ? 'on' : 'off'); };
// headlight beam (additive cone)
const BEAMM = new THREE.MeshBasicMaterial({ color: '#ffe8b0', transparent: true, opacity: .1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const HBEAM = new THREE.Mesh(new THREE.ConeGeometry(.75, 3.2, 20, 1, true).translate(0, -1.6, 0).rotateX(-Math.PI / 2 + .09).translate(0, 1.0, .68), BEAMM); MOTO.add(HBEAM);

// —— the cardboard on the seat: a flattened box, creased over the saddle, tape, printed arrows
const CBTX = ctex(512, 512, (c, w, h) => { c.fillStyle = '#b98a55'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(90,58,28,${.05 + .07 * hash(i, 4)})`; c.fillRect(0, i * 5.7, w, 2); } for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(70,42,18,.16)'; c.beginPath(); c.arc(hash(i, 1) * w, hash(i, 2) * h, 3 + 14 * hash(i, 3), 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(214,186,140,.85)'; c.fillRect(218, 0, 76, h); c.fillStyle = '#4a2c14'; for (const x of [70, 140]) { c.fillRect(x - 7, 330, 14, 90); c.beginPath(); c.moveTo(x - 28, 340); c.lineTo(x, 296); c.lineTo(x + 28, 340); c.fill(); } c.fillRect(40, 430, 130, 10);
  c.strokeStyle = '#4a2c14'; c.lineWidth = 9; c.beginPath(); c.arc(400, 370, 46, Math.PI, 0); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(400, 370); c.lineTo(400, 430); c.stroke(); });
const CBM = new THREE.MeshStandardMaterial({ map: CBTX.tex, roughness: .95, side: THREE.DoubleSide, flatShading: true });
function cardboard(w = .56, L = .82) { const g = new THREE.PlaneGeometry(w, L, 14, 10).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(0, Math.abs(x) - .15); p.setXYZ(i, Math.sign(x) * (Math.min(Math.abs(x), .15) + e * .42), -e * .88 + .008 * hash(i, 6) - .03 * Math.max(0, z / L + .1), z); } g.computeVertexNormals(); const m = mesh(g, CBM); return m; }
const CARD = grp(MOTO); { const c = cardboard(.58, .66); c.position.set(0, .94, -.22); CARD.add(c); CARD.visible = false; }

// —————————————————— the researchers' van, faces +z ——————————————————
const CAR = grp(); const CARB = '#e9ecee', CARS = '#2f7fa0';
const CWIN = new THREE.MeshStandardMaterial({ color: '#22303c', roughness: .15, metalness: .3, flatShading: true });
const REVM = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), STOPM = new THREE.MeshBasicMaterial({ color: '#ff2a1a', toneMapped: false }), CHL = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const LOGOTX = ctex(700, 200, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#ffffff'; c.lineWidth = 9; c.beginPath(); c.arc(100, 88, 50, 0, TAU); c.moveTo(136, 124); c.lineTo(178, 168); c.stroke(); ctr(c, 'TIM PENELITI', 440, 104, 72, '#ffffff', 470); });
{ const body = [[-2.1, .34], [-2.14, .62], [-2.1, .98], [-2.02, 1.04], [1.05, 1.02], [1.35, 1.0], [2.0, .86], [2.12, .7], [2.14, .4], [2.05, .3], [1.72, .3], [1.66, .5], [1.5, .64], [1.28, .66], [1.06, .62], [.92, .48], [.88, .3], [-.94, .3], [-1.0, .5], [-1.14, .63], [-1.34, .66], [-1.56, .63], [-1.7, .5], [-1.74, .3]];
  CAR.ext = grp(CAR); const w = (z, s) => { const g = grp(CAR.ext); g.position.set(s * .76, .33, z); g.add(merged([paint(new THREE.CylinderGeometry(.33, .33, .2, 26).rotateZ(Math.PI / 2), '#17181c'), paint(new THREE.CylinderGeometry(.21, .21, .206, 20).rotateZ(Math.PI / 2), '#c8ccd2'), ...Array.from({ length: 6 }, (_, i) => paint(new THREE.BoxGeometry(.214, .13, .045).translate(0, .11, 0).rotateX(i * TAU / 6), '#7a808a')), cyl(.05, .05, .22, 0, 0, 0, '#3a3d46', 10).rotateZ(Math.PI / 2), ...Array.from({ length: 24 }, (_, i) => paint(new THREE.BoxGeometry(.19, .012, .025).translate(0, .33, 0).rotateX(i * TAU / 24), '#0c0d10'))])); return g; };
  CAR.wheels = [w(1.3, 1), w(1.3, -1), w(-1.34, 1), w(-1.34, -1)];
  CAR.ext.add(merged([ext(body, 1.68, CARB, .05), ext([[-2.12, .62], [-2.1, .78], [2.06, .74], [2.13, .6]], 1.705, CARS, .01), ext([[-2.05, 1.0], [-1.9, 1.72], [-1.6, 1.82], [.1, 1.8], [.45, 1.7], [1.12, 1.0]], 1.5, CARB, .07),
    rbox(1.66, .2, .14, 0, .42, 2.1, '#3a3d46', .3), rbox(1.66, .2, .14, 0, .42, -2.12, '#3a3d46', .3), ...[0, 1, 2, 3].map(i => box(.8, .018, .02, 0, .6 + i * .045, 2.14, '#4a4e58')),
    ...[-1, 1].flatMap(s => [box(.012, .62, .012, s * .842, .7, .0, '#a8b0b6'), box(.012, .62, .012, s * .842, .7, .95, '#a8b0b6'), box(.012, .5, .012, s * .842, .8, -.98, '#a8b0b6'), rbox(.02, .035, .13, s * .85, .88, -.12, '#3a3d46', .4), rbox(.02, .035, .13, s * .85, .88, .82 - .94 + .3, '#3a3d46', .4),
      rbox(.1, .12, .08, s * .92, 1.08, .82, CARB, .35), box(.08, .09, .006, s * .92, 1.08, .777, '#a8c8e0'), box(.03, .03, 1.9, s * .62, 1.86, -.85, '#2a2d34'), rbox(.13, .3, .07, s * .74, .88, -2.09, '#c41a1a', .3)]),
    ...[-1.6, -.9, -.2].map(z => box(1.3, .03, .05, 0, 1.88, z, '#2a2d34')), rbox(.5, .22, .7, -.3, 2.0, -1.2, '#e8a020', .1), rbox(.52, .03, .1, -.3, 2.1, -1.2, '#2a2d34', .2), cyl(.02, .02, .4, .35, 2.05, -1.0, '#8a8f98', 6),
    paint(new THREE.SphereGeometry(.3, 14, 6, 0, TAU, 0, Math.PI * .35).rotateX(-2.2).translate(.35, 2.34, -.9), '#f4f4f0'), bar(V(.35, 2.26, -1.02), V(.35, 2.4, -.72), .01, '#8a8f98'), sph(.025, .35, 2.4, -.72, '#c8302a')]));
  CAR.ext.add(mesh(mergeGeometries([sideWin([[-1.86, 1.08], [-1.76, 1.62], [-.98, 1.66], [-.98, 1.08]], .79, '#fff'), sideWin([[-1.86, 1.08], [-1.76, 1.62], [-.98, 1.66], [-.98, 1.08]], -.79, '#fff'), ...[-1, 1].flatMap(s => [sideWin([[-.9, 1.08], [-.9, 1.66], [-.04, 1.66], [-.04, 1.08]], s * .79, '#fff'), sideWin([[.04, 1.08], [.04, 1.66], [.38, 1.6], [.9, 1.08]], s * .79, '#fff')]),
    paint(new THREE.BoxGeometry(1.3, .012, .86).rotateX(.806).translate(0, 1.409, .847), '#fff'), paint(new THREE.BoxGeometry(1.26, .55, .012).rotateX(.205).translate(0, 1.376, -2.058), '#fff')]), CWIN));
  const sideL = mesh(new THREE.PlaneGeometry(1.35, .386), new THREE.MeshStandardMaterial({ map: LOGOTX.tex, transparent: true, roughness: .6 }), false); sideL.position.set(.857, .7, -.05); sideL.rotation.y = Math.PI / 2; sideL.scale.setScalar(.85); const sideR = sideL.clone(); sideR.position.x = -.857; sideR.rotation.y = -Math.PI / 2; CAR.ext.add(sideL, sideR);
  for (const s of [-1, 1]) { const h = mesh(new THREE.SphereGeometry(.11, 12, 8).scale(1.4, .75, .5), CHL, false); h.position.set(s * .62, .73, 2.09); const r = mesh(new THREE.PlaneGeometry(.12, .08), REVM, false); r.position.set(s * .74, .79, -2.13); r.rotation.y = Math.PI; const q = mesh(new THREE.PlaneGeometry(.12, .14), STOPM, false); q.position.set(s * .74, .93, -2.13); q.rotation.y = Math.PI; CAR.ext.add(h, r, q); }
  const pt = plane(.44, .16, new THREE.MeshStandardMaterial({ map: PLATTX.tex })); pt.position.set(0, .62, -2.17); pt.rotation.y = Math.PI; CAR.ext.add(pt); }
// the interior (only for the mirror shot): dash, wheel, windscreen frame, headlining, seats, rear window frame
const CI = grp(CAR); { const K = '#2a2d36', K2 = '#3a3e4a', S_ = '#4a5262';
  CI.add(merged([ext([[.62, .78], [.6, 1.02], [.74, 1.1], [1.2, 1.04], [1.25, .7]], 1.46, K, .04), rbox(.34, .2, .03, 0, .97, .6, '#15171c', .2), ...[0, 1, 2].map(i => cyl(.022, .022, .02, -.09 + i * .09, .92, .578, '#8a8f98', 12).rotateX(0)), rbox(.3, .11, .06, .38, 1.12, .7, K, .4), ...[-.62, .62].map(x => rbox(.14, .09, .03, x, 1.0, .6, '#15171c', .3)),
    paint(new THREE.TorusGeometry(.18, .017, 8, 26).rotateX(-.45).translate(.38, 1.02, .44), '#17181c'), paint(new THREE.BoxGeometry(.32, .04, .02).rotateX(-.45).translate(.38, 1.02, .445), K2), rbox(.1, .08, .03, .38, 1.02, .44, K2, .3),
    bar(V(-.74, 1.02, 1.1), V(-.64, 1.72, .42), .045, K2), bar(V(.74, 1.02, 1.1), V(.64, 1.72, .42), .045, K2), rbox(1.44, .05, 2.4, 0, 1.76, -.8, '#8a8d94', .3), rbox(1.36, .09, .1, 0, 1.72, .42, '#7a7d84', .4),
    ...[-1, 1].flatMap(s => [rbox(.42, .3, .1, s * .36, 1.75, .3, '#9a9da4', .2).scale(1, .1, 1).translate(0, 1.55, 0), ext([[-.62, .56], [-.72, 1.18], [-.6, 1.2], [-.46, .6]], .46, S_, .05, s * .38), rbox(.26, .17, .1, s * .38, 1.31, -.66, S_, .4), rbox(.48, .14, .5, s * .38, .54, -.3, S_, .3), box(.04, .5, 2.2, s * .74, .82, -.8, K2), box(.05, .7, .08, s * .72, 1.4, -.55, K2), box(.05, .7, .1, s * .72, 1.4, -1.5, K2), box(.05, .06, 2.4, s * .72, 1.7, -.8, K2)]),
    rbox(1.3, .5, .12, 0, .86, -1.55, S_, .2), rbox(1.36, .16, .1, 0, 1.03, -2.0, K2, .3), rbox(1.3, .08, .1, 0, 1.68, -1.88, K2, .3), ...[-1, 1].map(s => bar(V(s * .68, 1.05, -2.0), V(s * .62, 1.68, -1.88), .05, K2)),
    bar(V(0, 1.7, .5), V(0, 1.6, .5), .012, '#17181c'), rbox(.31, .105, .03, 0, 1.555, .5, '#17181c', .3)]));
  // a little orange pine air freshener
  const af = grp(CI); af.position.set(.0, 1.5, .49); CI.fresh = af; af.add(merged([bar(V(0, 0, 0), V(0, -.09, 0), .0015, '#f0f0e8', 4), ...[0, 1, 2].map(i => paint(new THREE.ConeGeometry(.028 + i * .008, .04, 3).scale(1, 1, .25).translate(0, -.115 - i * .024, 0), ORG))]));
  CI.visible = false; }
const MRT = new THREE.WebGLRenderTarget(780, 264, { type: THREE.HalfFloatType, samples: 4 }); MRT.texture.wrapS = THREE.RepeatWrapping; MRT.texture.repeat.x = -1; MRT.texture.offset.x = 1;
const MIRR = plane(.285, .085, new THREE.MeshBasicMaterial({ map: MRT.texture, toneMapped: false })); MIRR.position.set(0, 1.555, .4835); MIRR.rotation.y = Math.PI; CI.add(MIRR);
const MCAM = new THREE.PerspectiveCamera(15, 285 / 85, .05, 200);

// —————————————————— PK (x 0): the minimarket, its parking lot, the road, the houses across ——————————————————
const PK = set('pk');
const SIGNTX = ctex(1600, 220, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1fa39c'); gr.addColorStop(1, '#12807a'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc83a'; c.fillRect(0, h - 34, w, 34); ctr(c, 'TOKO KITA', w * .43, 100, 140, '#ffffff', 900);
  c.fillStyle = '#ffc83a'; c.beginPath(); c.roundRect(w * .72, 34, 230, 116, 26); c.fill(); ctr(c, '24 JAM', w * .72 + 115, 98, 62, '#12504c', 210); c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.beginPath(); c.moveTo(110, 50); c.lineTo(140, 50); c.lineTo(166, 126); c.lineTo(246, 126); c.lineTo(262, 70); c.lineTo(148, 70); c.stroke(); c.fillStyle = '#ffffff'; for (const x of [178, 234]) { c.beginPath(); c.arc(x, 148, 12, 0, TAU); c.fill(); } });
const FREETX = ctex(420, 520, (c, w, h) => { c.fillStyle = '#f6f6f0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d5ab0'; c.lineWidth = 18; c.strokeRect(16, 16, w - 32, h - 32); c.fillStyle = '#1d5ab0'; c.beginPath(); c.roundRect(120, 56, 180, 180, 26); c.fill(); ctr(c, 'P', 212, 156, 170, '#ffffff'); ctr(c, 'PARKIR', w / 2, 312, 88, '#1d2330', 340); ctr(c, 'GRATIS', w / 2, 412, 100, '#d8322e', 350); });
const POSTX = [0, 1, 2, 3].map(k => ctex(300, 420, (c, w, h) => { const p = [['#ffc83a', '#d8322e'], ['#1fa39c', '#ffffff'], ['#f07a9a', '#fff2d0'], ['#3a6ab0', '#ffc83a']][k]; c.fillStyle = p[0]; c.fillRect(0, 0, w, h); c.fillStyle = p[1]; c.beginPath(); c.arc(w / 2, 170, 100, 0, TAU); c.fill(); c.fillStyle = p[0]; if (k % 2) { c.fillRect(w / 2 - 28, 100, 56, 140); } else { c.beginPath(); c.moveTo(w / 2, 90); c.lineTo(w / 2 + 60, 230); c.lineTo(w / 2 - 60, 230); c.fill(); } c.fillStyle = p[1]; c.fillRect(40, 310, w - 80, 28); c.fillRect(70, 356, w - 140, 18); }));
const PACK = ['#d8322e', '#ffc83a', '#2a7ac0', '#3a9a5a', '#f07a3a', '#8a4ab0', '#f4f0e4', '#e85a8a'];
// gondola shelf: uprights, boards and rows of small packs, bottles and tins
function shelf(x, z, w, h, ry = 0, seed = 1, rows = 5) { const P_ = [box(w, h, .05, 0, h / 2, -.2, '#dfe3e6'), box(.04, h, .42, -w / 2, h / 2, 0, '#c4cacf'), box(.04, h, .42, w / 2, h / 2, 0, '#c4cacf')];
  for (let r = 0; r < rows; r++) { const y = .12 + r * (h - .2) / rows; P_.push(box(w, .025, .4, 0, y, 0, '#eef0f0'), box(w, .045, .012, 0, y - .005, .206, r % 2 ? '#ffc83a' : '#1f8a86')); let xx = -w / 2 + .06, i = 0;
    while (xx < w / 2 - .1) { const k = Math.floor(hash(i + r * 31, seed) * 3), bw = .075 + .05 * hash(i, seed + r), bh = .12 + .1 * hash(Math.floor(i / 3) + r * 7, seed + 2), col = PACK[Math.floor(hash(Math.floor(i / 3) + r * 5, seed + 4) * 8)];
      if (k === 0) P_.push(rbox(bw, bh, .14, xx + bw / 2, y + .013 + bh / 2, .08, col, .1), box(bw * .7, bh * .3, .006, xx + bw / 2, y + bh * .55, .152, '#fbf6e4')); else if (k === 1) P_.push(lathe([[0, 0], [bw * .42, 0], [bw * .42, bh * .65], [bw * .16, bh * .9], [bw * .16, bh], [0, bh]], 9, col).translate(xx + bw / 2, y + .013, .1)); else P_.push(cyl(bw * .42, bw * .42, bh * .7, xx + bw / 2, y + .013 + bh * .35, .1, col, 10), cyl(bw * .43, bw * .43, .008, xx + bw / 2, y + .013 + bh * .7, .1, '#d0d4d8', 10));
      xx += bw + .012; i++; } } return P_.map(g => g.rotateY(ry).translate(x, 0, z)); }
const LAMPS = [[-6.2, -2.6], [6.2, -2.6], [-6.2, 5.6], [6.2, 5.6]].map(([x, z]) => ({ x, z }));
const TUBE = new THREE.MeshBasicMaterial({ color: '#f4fbff', toneMapped: false }), SIGNM = new THREE.MeshBasicMaterial({ map: SIGNTX.tex, toneMapped: false });
const STOREIN = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, emissive: '#fff4dc', emissiveIntensity: .0 });
{ const P_ = [box(26, .1, 17, 0, -.05, 1.5, '#4a4c54')];
  for (let i = 0; i < 90; i++) { const x = (hash(i, 1) - .5) * 24, z = hash(i, 2) * 14 - 4.5; P_.push(paint(new THREE.CylinderGeometry(.1 + .5 * hash(i, 3), .1 + .5 * hash(i, 3), .004, 7).scale(1.4, 1, .8).rotateY(i).translate(x, .001 + .0004 * (i % 5), z), i % 3 ? '#44464e' : '#51535c')); }   // patched asphalt
  for (let i = 0; i < 9; i++) P_.push(box(.09, .008, 2.3, -5 + i * 1.25, .006, -2.35, '#e8e6d8')); P_.push(box(10.1, .008, .09, 0, .006, -1.2, '#e8e6d8'));      // motorbike bays
  for (let i = 0; i < 4; i++) P_.push(box(.1, .008, 4.2, -4.6 + i * 3.1, .006, 3.3, '#e8e6d8')); P_.push(tube([V(0, .012, 1.2), V(0, .012, .4)], .001, '#e8e6d8', 2, 3));
  for (let i = 0; i < 3; i++) P_.push(rbox(1.7, .12, .16, -3.05 + i * 3.1, .06, 1.5, '#d8c040', .3), ...[0, 1, 2].map(k => box(.26, .122, .162, -3.6 + i * 3.1 + k * .55, .061, 1.5, '#24262c')));   // wheel stops
  P_.push(box(13, .16, 1.3, 0, .08, -4.35, '#a8a49a'), ...Array.from({ length: 26 }, (_, i) => box(.49, .012, 1.28, -6.25 + i * .5, .163, -4.35, i % 2 ? '#b4b0a6' : '#a29e94')), ...Array.from({ length: 26 }, (_, i) => box(.48, .165, .05, -6.25 + i * .5, .083, -3.69, i % 2 ? '#e8c030' : '#2a2c32')));      // kerb, black and yellow
  // the store: side walls, canopy, columns, mullions, door frame, posters, mat, outdoor AC, bin, gallon rack, ice chest
  for (const s of [-1, 1]) P_.push(box(1.1, 3.4, .25, s * 5.45, 1.7, -5.1, '#e9e4d8'), box(.25, 3.4, 5, s * 5.9, 1.7, -7.5, '#d8d2c4'), box(1.12, .5, .28, s * 5.45, .25, -5.1, '#1f8a86'), box(1.12, .06, .3, s * 5.45, .53, -5.1, '#ffc83a'));
  P_.push(box(12.2, 1.15, .5, 0, 3.6, -4.95, '#12807a'), box(12.4, .1, 1.7, 0, 3.0, -4.4, '#d8dcde'), box(12.4, .16, .08, 0, 3.0, -3.55, '#ffc83a'), box(12.2, .15, 5.4, 0, 4.2, -7.5, '#8a8d92'), box(9.8, .3, .2, 0, .15, -5.05, '#c8c4b8'));
  for (const x of [-4.9, -3.3, -1.7, -.85, .85, 1.7, 3.3, 4.9]) P_.push(box(.07, 2.75, .09, x, 1.5, -5.05, '#c8ccd0')); P_.push(box(9.8, .09, .1, 0, 2.9, -5.05, '#c8ccd0'), box(9.8, .07, .1, 0, 2.35, -5.05, '#c8ccd0'));
  for (const s of [-1, 1]) P_.push(cyl(.018, .018, .6, s * .1, 1.25, -4.97, '#d8dce0', 8), box(.75, .06, .02, s * .43, 1.0, -5.0, '#1f8a86'));
  P_.push(rbox(1.5, .02, .7, 0, .18, -4.2, '#3a4a44', .2), ...Array.from({ length: 12 }, (_, i) => box(1.4, .006, .02, 0, .192, -4.48 + i * .05, '#2c3a35')));
  P_.push(rbox(.5, .85, .42, -5.4, .59, -4.6, '#3a8a5a', .08), rbox(.54, .1, .46, -5.4, 1.05, -4.6, '#2a6a44', .3), rbox(1.3, .75, .62, 4.9, .54, -4.55, '#e8f0f4', .08), rbox(1.32, .06, .64, 4.9, .94, -4.55, '#2a7ac0', .3), box(1.0, .2, .01, 4.9, .6, -4.235, '#2a7ac0'));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) P_.push(lathe([[0, 0], [.13, .01], [.135, .12], [.125, .14], [.135, .16], [.135, .3], [.05, .38], [.05, .42], [0, .42]], 14, ['#4aa0e0', '#3a90d0'][i]).translate(-4.6 + i * .3, .17 + r * .0 + (r ? .45 * r : 0), -4.6)); for (const y of [.6, 1.05]) P_.push(box(.7, .02, .32, -4.45, y, -4.6, '#8a9098')); for (const x of [-4.8, -4.1]) P_.push(box(.025, 1.5, .025, x, .9, -4.76, '#8a9098'), box(.025, 1.5, .025, x, .9, -4.44, '#8a9098'));
  // lamp posts, power poles, wires, bollards, a tree in a planter, traffic cones
  for (const { x, z } of LAMPS) { const s = -Math.sign(x); P_.push(cyl(.12, .16, .3, x, .15, z, '#8a8f98', 10), cyl(.045, .06, 4.6, x, 2.3, z, '#5a606a', 8), tube([V(x, 4.55, z), V(x + s * .15, 4.85, z), V(x + s * .8, 4.95, z)], .035, '#5a606a', 10, 6), rbox(.62, .09, .24, x + s * 1.0, 4.94, z, '#4a505a', .3)); }
  P_.push(cyl(.11, .15, 7.6, -8.6, 3.8, 7.6, '#6a5a4a', 8), box(1.9, .1, .1, -8.6, 7.0, 7.6, '#5a4a3c'), box(1.4, .1, .1, -8.6, 6.5, 7.6, '#5a4a3c'), cyl(.2, .2, .55, -8.3, 5.7, 7.6, '#7a8088', 12)); for (const dx of [-.8, -.3, .3, .8]) P_.push(cyl(.035, .05, .13, -8.6 + dx, 7.12, 7.6, '#e8e0d0', 6), tube([V(-8.6 + dx, 7.18, 7.6), V(2, 6.3, 7.8), V(14, 7.18, 8.0)], .012, '#14161a', 20, 4));
  for (const x of [-7.4, 7.4]) { P_.push(rbox(1.3, .45, 1.3, x, .22, 1.6, '#b0a090', .1), tube([V(x, .4, 1.6), V(x + .08, 1.4, 1.65), V(x - .05, 2.5, 1.55)], .1, '#6a4a30', 8, 7)); for (let i = 0; i < 9; i++) P_.push(paint(new THREE.IcosahedronGeometry(.5 + .28 * hash(i, 9), 1).scale(1, .8, 1).translate(x + (hash(i, 5) - .5) * 1.5, 2.7 + hash(i, 6) * 1.2, 1.6 + (hash(i, 7) - .5) * 1.4), ['#2f6a3a', '#3a7a44', '#28593a', '#478a4c'][i % 4])); }
  for (const [x, z] of [[-5.2, 6.4], [5.3, 6.6]]) P_.push(box(.36, .03, .36, x, .015, z, '#e0551a'), paint(new THREE.ConeGeometry(.13, .62, 14).translate(x, .33, z), '#ff6a1a'), cyl(.075, .1, .1, x, .3, z, '#f4f4f0', 14));
  // road: kerb, tarmac, dashes, opposite pavement, a wall with houses behind
  P_.push(box(40, .14, .3, 0, .05, 8.4, '#a8a49a'), box(40, .04, 6.5, 0, -.04, 11.8, '#34363e'), ...Array.from({ length: 14 }, (_, i) => box(1.5, .01, .13, -19 + i * 3, -.012, 11.8, '#e8e6d8')), box(40, .16, 2, 0, .04, 16.0, '#9a968c'));
  const HC = [['#d8b48a', '#a84a34'], ['#a8c0b0', '#7a3a2c'], ['#c8a8a0', '#94442e'], ['#b8b8cc', '#8a4a3a'], ['#d8cfa8', '#a04a30']];
  for (let i = 0; i < 6; i++) { const x = -15 + i * 6, hh = 3 + 1.6 * hash(i, 14), [a, b] = HC[i % 5]; P_.push(box(5, hh, 4, x, hh / 2, 19.5, a), ext([[17.0, hh - .05], [19.5, hh + 1.5], [22, hh - .05]], 5.6, b, .03, x), box(1, 2.0, .06, x - 2.0, 1.0, 17.47, '#5a3a26'), box(1.5, 1.1, .08, x + 1.1, 1.6, 17.47, '#ffd890'), box(1.6, .06, .1, x + 1.1, 1.6, 17.45, '#e8e4da'), box(.06, 1.2, .1, x + 1.1, 1.6, 17.45, '#e8e4da'), box(5.6, 1.1, .12, x, .6, 16.9, shade(a, .8))); }
  PK.add(merged(P_));
  // the bright interior: floor, back wall coolers, gondolas, counter
  const Q = [box(11.6, .06, 5, 0, .14, -7.5, '#e8ebea'), box(11.6, 3, .1, 0, 1.6, -9.9, '#f0f2ee'), box(11.6, .1, 5, 0, 3.05, -7.5, '#f4f6f4'), ...shelf(-3.6, -7.0, 1.9, 1.55, 0, 3), ...shelf(-1.4, -7.4, 1.9, 1.55, 0, 5), ...shelf(2.0, -7.2, 1.9, 1.55, 0, 8)];
  for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.2; Q.push(box(1.16, 2.3, .5, x, 1.3, -9.55, '#c8d4da'), box(1.02, 2.0, .02, x, 1.35, -9.29, '#bfe6f4')); for (let r = 0; r < 4; r++) for (let j = 0; j < 7; j++) Q.push(cyl(.05, .05, .24, x - .42 + j * .14, .62 + r * .46, -9.24, PACK[(j + r * 3 + i) % 8], 7)); }
  Q.push(rbox(2.3, 1.0, .7, 4.2, .66, -7.2, '#1f8a86', .04), rbox(2.4, .06, .8, 4.2, 1.18, -7.2, '#f4f0e4', .3), rbox(.36, .3, .06, 4.0, 1.4, -7.2, '#2a2d34', .2), box(2.4, 1.6, .2, 4.4, 2.1, -9.0, '#ffc83a'));
  PK.add(merged(Q, STOREIN)); for (const x of [-3.6, 0, 3.6]) { const l = mesh(new THREE.BoxGeometry(1.9, .05, .16), TUBE, false); l.position.set(x, 2.97, -6.6); PK.add(l); const l2 = mesh(new THREE.BoxGeometry(2.4, .04, .1), TUBE, false); l2.position.set(x, 2.93, -4.1); PK.add(l2); }
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.75), GLASS); gl.position.set(0, 1.52, -5.04); PK.add(gl);
  const sg = plane(8.4, 1.155 * .98, SIGNM); sg.position.set(0, 3.6, -4.69); PK.add(sg);
  POSTX.forEach((tx, i) => { const p = plane(.55, .77, new THREE.MeshStandardMaterial({ map: tx.tex, roughness: .6 })); p.position.set([-4.1, -2.5, 2.5, 4.1][i], 1.95, -4.98); PK.add(p); }); }
const PKFREE = grp(PK); { PKFREE.position.set(5.45, 1.75, -4.95); const p = plane(.62, .77, new THREE.MeshStandardMaterial({ map: FREETX.tex, roughness: .6 })); p.position.z = .03; PKFREE.add(p, merged([rbox(.68, .83, .04, 0, 0, 0, '#1d2330', .1)])); }
// lamp heads and light cones (switched off one by one), store glow, night fog puffs
const CONEM = LAMPS.map(() => new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
LAMPS.forEach((L, i) => { const s = -Math.sign(L.x), x = L.x + s * 1.0; L.head = mesh(new THREE.BoxGeometry(.52, .02, .18), new THREE.MeshBasicMaterial({ color: '#ffe0a8', toneMapped: false }), false); L.head.position.set(x, 4.885, L.z); L.cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.85, 28, 1, true), CONEM[i]); L.cone.position.set(x, 2.45, L.z); L.pool = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc880', transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending })); L.pool.position.set(x, .02, L.z); PK.add(L.head, L.cone, L.pool); });
const PL_STORE = new THREE.PointLight('#eafcff', 14, 13, 1.6); PL_STORE.position.set(0, 2.5, -3.6); const PL_LAMP = new THREE.PointLight('#ffc27a', 12, 14, 1.6); PL_LAMP.position.set(3.5, 4.4, 3.8); const PL_CAR = new THREE.PointLight('#ffffff', 0, 9, 1.6); PK.add(PL_STORE, PL_LAMP, PL_CAR);
const FOG = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: '#a8b4c8', transparent: true, opacity: .06, depthWrite: false })); m.visible = false; PK.add(m); return m; });
// CCTV cameras on tripods, a motion sensor, cases and cable drums
function tripodCam(x, z, ry, par = PK, h = 1.35) { const g = grp(par); g.position.set(x, 0, z); g.rotation.y = ry;
  g.add(merged([...[0, 1, 2].map(i => { const a = i * TAU / 3 + .5; return bar(V(0, h - .12, 0), V(Math.sin(a) * .42, 0, Math.cos(a) * .42), .014, '#2a2d34'); }), ...[0, 1, 2].map(i => { const a = i * TAU / 3 + .5; return sph(.022, Math.sin(a) * .42, .015, Math.cos(a) * .42, '#15161a'); }), cyl(.028, .034, .16, 0, h - .1, 0, '#3a3d46', 10), rbox(.07, .05, .07, 0, h, 0, '#3a3d46', .3), rbox(.13, .12, .3, 0, h + .1, .02, '#e8eaec', .15), rbox(.15, .02, .36, 0, h + .175, .05, '#d0d4d8', .4), paint(new THREE.CylinderGeometry(.048, .052, .06, 16).rotateX(Math.PI / 2).translate(0, h + .1, .19), '#1a1c22'), paint(new THREE.CylinderGeometry(.034, .034, .008, 16).rotateX(Math.PI / 2).translate(0, h + .1, .222), '#3a5a8a'), tube([V(0, h + .06, -.13), V(.05, h - .3, -.2), V(.12, .02, -.3), V(.5, .015, -.6)], .007, '#101114', 16, 5)]));
  const led = mesh(new THREE.SphereGeometry(.011, 8, 6), GLOW('#ff2a1a', 3), false); led.position.set(.045, h + .135, .175); g.add(led); g.led = led; return g; }
const CCAMS = [[-3.6, -2.2, 1.2], [3.8, -2.4, -1.0], [-4.4, 1.2, 1.5], [4.4, 1.6, -1.6], [-1.8, 4.4, 2.8], [2.4, 4.6, 3.4], [-3.0, 3.4, 2.4]].map(([x, z, r]) => tripodCam(x, z, r));
const CASES = grp(PK); CASES.add(merged([...[[0, 0, '#e8a020'], [.75, .1, '#2a5a8a']].flatMap(([x, z, col]) => [rbox(.62, .36, .4, x, .19, z, col, .12), box(.63, .015, .41, x, .24, z, shade(col, .6)), ...[-.18, .18].map(d => rbox(.06, .08, .02, x + d, .24, z + .205, '#c8ccd2', .2)), tube([V(x - .1, .37, z), V(x - .08, .42, z), V(x + .08, .42, z), V(x + .1, .37, z)], .012, '#1d1f24', 10, 5)]), ...[-.06, .06].map(d => paint(new THREE.CylinderGeometry(.2, .2, .02, 20).rotateX(Math.PI / 2).translate(.3, .2, .62 + d), '#d8322e')), paint(new THREE.CylinderGeometry(.14, .14, .1, 16).rotateX(Math.PI / 2).translate(.3, .2, .62), '#17181c')]));

// —————————————————— KS (x 40): the counter; behind the cashier a big window on the night lot ——————————————————
const KS = set('ks');
const POSTILL = ctex(420, 300, (c, w, h) => { c.fillStyle = '#12302e'; c.fillRect(0, 0, w, h); c.fillStyle = '#1fa39c'; c.fillRect(0, 0, w, 44); for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(220,250,240,.7)'; c.fillRect(24, 70 + i * 28, 150 + 60 * hash(i, 1), 11); c.fillRect(320, 70 + i * 28, 70, 11); } c.fillStyle = '#ffc83a'; c.fillRect(230, 246, 160, 34); });
{ const X_ = 40, P_ = [...Array.from({ length: 12 }, (_, i) => Array.from({ length: 10 }, (_, j) => box(.495, .04, .495, X_ - 2.75 + i * .5, -.02, -2.0 + j * .5, (i + j) % 2 ? '#e4e8e6' : '#d4dad8'))).flat(), box(6.4, .1, 6, X_, 3.05, .4, '#f2f4f0'), box(.15, 3.1, 6, X_ - 3.0, 1.55, .4, '#efe8d8'), box(.15, 3.1, 6, X_ + 3.0, 1.55, .4, '#efe8d8'), box(6.2, .72, .14, X_, .36, -2.3, '#1f8a86'), box(6.2, .06, .3, X_, .74, -2.25, '#f4f0e4'), box(6.2, .5, .14, X_, 2.8, -2.3, '#efe8d8'), box(6.2, .1, .16, X_, 2.55, -2.3, '#ffc83a')];
  for (const x of [-3, -1.5, 0.0, 1.5, 3]) P_.push(box(.07, 1.85, .1, X_ + x + .02 + (x === 0 ? 1.02 : 0), 1.65, -2.3, '#c8ccd0'));
  // counter with panels, candy racks, card terminal, scanner, bagging, receipt printer, coin tray
  P_.push(rbox(3.6, .98, .6, X_, .49, -.35, '#1f8a86', .03), rbox(3.75, .05, .72, X_, 1.0, -.33, '#f6f2e6', .3), box(3.6, .1, .02, X_, .86, -.04, '#ffc83a'), ...[-1.2, 0, 1.2].map(d => box(1.05, .5, .02, X_ + d, .45, -.04, '#1a7a76')));
  P_.push(rbox(.4, .06, .3, X_ + .72, 1.055, -.45, '#2a2d34', .2), cyl(.03, .04, .14, X_ + .72, 1.14, -.5, '#2a2d34', 10), rbox(.4, .28, .035, X_ + .72, 1.33, -.47, '#1d1f24', .15), rbox(.13, .05, .2, X_ - .55, 1.05, -.2, '#3a3d46', .25), box(.09, .004, .06, X_ - .55, 1.077, -.24, '#9ad8c0'), ...Array.from({ length: 9 }, (_, i) => box(.02, .006, .018, X_ - .58 + (i % 3) * .03, 1.077, -.18 + Math.floor(i / 3) * .028, '#e8eaec')), rbox(.17, .14, .2, X_ + 1.15, 1.09, -.4, '#4a4e58', .2), box(.09, .1, .002, X_ + 1.15, 1.2, -.36, '#fbfaf4'));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) P_.push(rbox(.085, .1, .05, X_ - 1.65 + i * .1, 1.09 + r * .11, -.32 - r * .07, PACK[(i + r * 2) % 8], .3)); P_.push(...[0, 1, 2].map(r => box(.74, .02, .09, X_ - 1.35, 1.035 + r * .11, -.32 - r * .07, '#c8ccd0')));
  P_.push(cyl(.09, .075, .15, X_ + .3, 1.1, -.22, '#d8eef4', 14)); for (let i = 0; i < 16; i++) P_.push(rbox(.035, .022, .022, X_ + .3 + (hash(i, 1) - .5) * .11, 1.06 + hash(i, 2) * .13, -.22 + (hash(i, 3) - .5) * .11, PACK[i % 8], .4));   // the jar of change-candy
  P_.push(...shelf(X_ - 2.6, .6, 1.8, 1.9, Math.PI / 2, 12, 6), ...shelf(X_ + 2.6, .6, 1.8, 1.9, -Math.PI / 2, 15, 6));
  // outside: pavement, bays, a dark street backdrop
  P_.push(box(14, .05, 8, X_, -.02, -6.4, '#4a4c54'), ...Array.from({ length: 7 }, (_, i) => box(.08, .01, 2.2, X_ - 3.6 + i * 1.2, .012, -6.2, '#e8e6d8')), cyl(.05, .06, 4, X_ - 2.2, 2, -7.4, '#5a606a', 8));
  KS.add(merged(P_)); const ps = plane(.37, .25, new THREE.MeshBasicMaterial({ map: POSTILL.tex, toneMapped: false })); ps.position.set(40.72, 1.33, -.491); ps.rotation.y = Math.PI; KS.add(ps);
  const bk = plane(16, 9, new THREE.MeshBasicMaterial({ map: NIGHTTX.tex, toneMapped: false, color: '#c8d0e0' })); bk.position.set(40, 3.0, -11); KS.add(bk); const gl = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.8), GLASS); gl.position.set(40, 1.65, -2.3); KS.add(gl);
  for (const x of [38.6, 41.4]) { const l = mesh(new THREE.BoxGeometry(1.4, .04, .18), TUBE, false); l.position.set(x, 2.98, .4); KS.add(l); }
  const fr = plane(.62, .77, new THREE.MeshStandardMaterial({ map: FREETX.tex })); fr.position.set(41.95, 1.85, -2.2); KS.add(fr); }
const KSL = new THREE.PointLight('#ffd0a0', 7, 9, 1.5); KSL.position.set(38.4, 3.2, -4.6); KS.add(KSL);
const MOTO2 = scooter('#2a6ab0', '#e8ecf0'); MOTO2.removeFromParent(); KS.add(MOTO2); MOTO2.position.set(38.55, 0, -5.6); MOTO2.rotation.y = .3; MOTO2.visible = true; MOTO2.lamp.material.color.set('#6a7078');

// —————————————————— LB (x 80): the lab ——————————————————
const LB = set('lb');
const AGETX = ctex(1280, 860, (c, w, h, k) => { if (k === 'off') { c.fillStyle = '#0c1c26'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3aa8bc'; c.lineWidth = 6; for (let q = 0; q < 3; q++) { c.beginPath(); for (let i = 0; i <= 80; i++) c.lineTo(i * 16, 240 + q * 190 + 60 * Math.sin(i * .35 + q) * Math.exp(-Math.pow((i - 26 - q * 12) / 12, 2))); c.stroke(); } return; } const p = clamp(+k || 0, 0, 1); c.fillStyle = '#0c1c26'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,200,220,.13)'; c.lineWidth = 2; for (let i = 0; i < 22; i++) { c.beginPath(); c.moveTo(i * 60, 0); c.lineTo(i * 60, h); c.moveTo(0, i * 60); c.lineTo(w, i * 60); c.stroke(); }
  ctr(c, 'TAHUN PEMBUATAN', w / 2, 90, 74, '#8ae0ee', 1100); const row = (y, lab, yr, col, L) => { c.font = '600 82px "Josefin Sans"'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#f4f8fa'; c.fillText(lab, 90, y); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.roundRect(90, y + 58, 1100, 84, 20); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(90, y + 58, Math.max(40, 1100 * L * p), 84, 20); c.fill(); c.textAlign = 'right'; c.font = '600 122px "Josefin Sans"'; c.fillStyle = col; c.fillText(yr, 1190, y - 4); };
  row(260, 'KARDUS', '1974', '#ffb040', .96); row(560, 'MINIMARKET', '2019', '#5ad0e0', .2); });
const AGE = plane(1.9, 1.277, new THREE.MeshBasicMaterial({ map: AGETX.tex, toneMapped: false })); AGE.position.set(80, 1.95, -2.36); LB.add(AGE);
// thirty-one witness sketches: every one a vest, every face blank
const SKTX = ctex(1680, 2040, (c, w, h) => { c.fillStyle = '#b08458'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(80,50,20,.16)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 5, 4); }
  for (let i = 0; i < 31; i++) { const cx = 140 + (i % 6) * 280, cy = 170 + Math.floor(i / 6) * 340, r = (hash(i, 5) - .5) * .16; c.save(); c.translate(cx + (i === 30 ? 700 : 0), cy); c.rotate(r); c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; c.shadowOffsetY = 6; c.fillStyle = ['#fbfaf2', '#f4f0e2', '#fffdf6'][i % 3]; c.fillRect(-118, -150, 236, 300); c.shadowColor = 'transparent';
    c.strokeStyle = '#3a3a44'; c.lineWidth = 5; c.lineJoin = 'round'; const j = k => (hash(i * 9 + k, 7) - .5) * 12; c.beginPath(); c.ellipse(j(1), -72 + j(2) * .5, 40 + j(3) * .5, 50 + j(4) * .4, j(5) * .01, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.ellipse(j(1) + 3, -70, 42, 50, 0, 0, TAU); c.stroke();   // an empty face
    c.lineWidth = 5; c.fillStyle = `rgba(255,${100 + 20 * hash(i, 8)},20,.85)`; c.beginPath(); c.moveTo(-26, -20); c.lineTo(-84 + j(6), 2); c.lineTo(-76, 122); c.lineTo(76, 122); c.lineTo(84 + j(7), 2); c.lineTo(26, -20); c.lineTo(0, 26); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#f4f8ff'; c.lineWidth = 13; c.beginPath(); c.moveTo(-76, 60); c.lineTo(76, 60); c.moveTo(-76, 96); c.lineTo(76, 96); c.stroke(); c.strokeStyle = '#3a3a44'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 26); c.lineTo(0, 122); c.stroke(); for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(-60 + q * 22, 110); c.lineTo(-48 + q * 22, 74); c.stroke(); }
    c.fillStyle = '#d8322e'; c.beginPath(); c.arc(0, -138, 11, 0, TAU); c.fill(); c.restore(); }
  c.strokeStyle = 'rgba(210,30,30,.85)'; c.lineWidth = 5; for (const [a, b] of [[0, 8], [8, 15], [15, 4], [15, 26], [26, 19], [19, 11]]) { const q = i => [140 + (i % 6) * 280, 34 + Math.floor(i / 6) * 340]; c.beginPath(); c.moveTo(...q(a)); c.lineTo(...q(b)); c.stroke(); } });
const SKB = grp(LB); SKB.position.set(82.96, 1.72, -.3); SKB.rotation.y = -Math.PI / 2; { const p = plane(2.1, 2.55, new THREE.MeshStandardMaterial({ map: SKTX.tex, roughness: .9 })); SKB.add(p); SKB.board = p; p.position.z = .03; SKB.add(merged([rbox(2.22, 2.67, .05, 0, 0, 0, '#6a4a30', .2)])); }
const MICRO = grp(LB); MICRO.position.set(79.62, .93, -.55);
{ const W_ = '#eceff0', K = '#2a2d34'; MICRO.add(merged([rbox(.24, .05, .32, 0, .025, 0, K, .3), ext([[-.13, .04], [-.15, .3], [-.1, .44], [-.02, .47], [-.02, .4], [-.08, .36], [-.09, .2], [-.05, .05]], .09, W_, .015), rbox(.2, .018, .19, 0, .175, .035, K, .2), cyl(.035, .045, .06, 0, .11, .035, '#4a4e58', 14), cyl(.05, .05, .035, 0, .37, .035, K, 16), ...[-.6, 0, .6].map(a => paint(new THREE.CylinderGeometry(.013, .009, .075, 10).translate(0, -.05, 0).rotateZ(a).translate(0, .35, .035), '#c8ccd2')), rbox(.1, .08, .12, 0, .44, .01, W_, .3),
    ...[-1, 1].flatMap(s => [paint(new THREE.CylinderGeometry(.021, .021, .12, 12).rotateX(-.75).translate(s * .034, .51, -.075), K), paint(new THREE.CylinderGeometry(.026, .024, .025, 12).rotateX(-.75).translate(s * .034, .55, -.118), '#15161a'), paint(new THREE.CylinderGeometry(.032, .032, .03, 16).rotateZ(Math.PI / 2).translate(s * .066, .15, -.09), '#4a4e58'), paint(new THREE.CylinderGeometry(.018, .018, .045, 12).rotateZ(Math.PI / 2).translate(s * .075, .15, -.09), '#8a9098')])]));
  const l = mesh(new THREE.CylinderGeometry(.02, .02, .006, 12), GLOW('#fff4d0', 3), false); l.position.set(0, .188, .035); MICRO.add(l); const sm = mesh(new THREE.BoxGeometry(.1, .006, .075), CBM); sm.position.set(0, .194, .06); MICRO.add(sm); }
const LCARD = cardboard(.5, .8); LCARD.position.set(80.45, 1.06, -.5); LCARD.rotation.y = 1.45; LB.add(LCARD);
{ const X_ = 80, P_ = [...room(X_, 6, 5, '#d8e4e4', '#c8d8d8', ['#b8c4c6', '#c4ced0', '#b0bcbe', '#bcc8ca'], '#5a7a80'), rbox(2.8, .06, .95, X_, .9, -.5, '#f4f6f6', .3), rbox(2.7, .84, .8, X_, .45, -.5, '#7a98a0', .03), ...cabinetDoors(X_, .45, -.08, 2.7, .74, 4, '#8aa8b0', '#e8ecec'), rbox(2.06, 1.44, .06, X_, 1.95, -2.42, '#1d1f24', .2), rbox(4.6, .05, .5, X_, .95, -2.2, '#f4f6f6', .3), rbox(4.5, .9, .46, X_, .47, -2.2, '#7a98a0', .03)];
  const flask = (x, z, col, y = .93, s = 1) => [lathe([[0, 0], [.075, 0], [.078, .01], [.04, .1], [.024, .13], [.024, .19], [.03, .2], [0, .2]].map(([a, b]) => [a * s, b * s]), 14, '#dcecf0').translate(x, y, z), lathe([[0, 0], [.068, .004], [.045, .075], [0, .075]].map(([a, b]) => [a * s * 1.12, b * s]), 14, col).translate(x, y + .002, z)];
  P_.push(...flask(81.2, -.75, '#5ad0a0'), ...flask(81.05, -.28, '#ffb040', .93, .8), ...flask(78.3, -2.15, '#e85a8a', .975, 1.3), ...flask(78.7, -2.2, '#5ab0e0', .975), ...flask(81.6, -2.2, '#b080e0', .975, 1.2)); P_.push(rbox(.3, .1, .1, 78.85, .98, -.35, '#c8a070', .1)); for (let i = 0; i < 5; i++) P_.push(cyl(.013, .013, .15, 78.74 + i * .055, 1.06, -.35, ['#5ad0a0', '#ffb040', '#e85a8a', '#5ab0e0', '#b080e0'][i], 8));
  P_.push(...folder(78.95, .93, -.72, .3, '#b8894a'), ...lampDeskLB(81.25, .93, -.55), ...plant(77.5, 0, -1.9, 1.2, '#e6e0d0', 5), ...shelfLab(77.25, -.2)); LB.add(merged(P_)); clockOn(LB, 78.35, 2.6, -2.48); framed(LB, ARTTX[2], .7, .9, 81.9, 2.1, -2.46); }
function lampDeskLB(x, y, z) { return [cyl(.08, .09, .02, 0, .01, 0, '#e84a3a', 14), bar(V(0, .02, 0), V(.08, .24, 0), .008, '#c8ccd2'), bar(V(.08, .24, 0), V(-.08, .42, 0), .008, '#c8ccd2'), paint(new THREE.ConeGeometry(.075, .09, 14, 1, true).rotateZ(.5).translate(-.12, .4, 0), '#e84a3a')].map(g => g.translate(x, y, z)); }
function shelfLab(x, z) { const P_ = []; for (const y of [.5, 1.1, 1.7, 2.3]) { P_.push(box(.35, .03, 1.7, x, y, z, '#f4f6f6')); for (let i = 0; i < 7; i++) P_.push(rbox(.24, .26 + .1 * hash(i, y * 10), .16, x, y + .16 + .05 * hash(i, y * 10), z - .7 + i * .23, ['#c8a070', '#5a8a9a', '#b85a4a', '#d8b850', '#7a6a9a'][Math.floor(hash(i, y * 7) * 5)], .08)); } for (const d of [-.84, .84]) P_.push(box(.35, 2.4, .03, x, 1.2, z + d, '#dfe6e6')); return P_; }

// —————————————————— SK (x 120): the witness room, a lit screen with a height chart ——————————————————
const SK = set('sk');
const HTTX = ctex(900, 1200, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h * .45, 60, w / 2, h * .45, 760); gr.addColorStop(0, '#fff0cc'); gr.addColorStop(.6, '#f0b868'); gr.addColorStop(1, '#a86428'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(80,40,10,.4)'; c.lineWidth = 5; for (let i = 0; i < 9; i++) { const y = 150 + i * 100; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(0, y + 50); c.lineTo(90, y + 50); c.moveTo(w - 90, y + 50); c.lineTo(w, y + 50); c.stroke(); c.lineWidth = 5; } });
{ const p = plane(3.9, 3.4, new THREE.MeshBasicMaterial({ map: HTTX.tex, toneMapped: false })); p.position.set(120, 1.7, -1.6); SK.add(p); SK.add(merged([box(9, .06, 7, 120, -.03, 0, '#3a2a20'), box(1.6, 4, .2, 117.2, 2, -1.6, '#2a1d18'), box(1.6, 4, .2, 122.8, 2, -1.6, '#2a1d18'), ...[-1, 1].flatMap(s => [cyl(.02, .02, 2.3, 120 + s * 1.9, 1.15, -1.1, '#15110f', 8), paint(new THREE.CylinderGeometry(.16, .1, .24, 12).rotateX(1.1).translate(120 + s * 1.9, 2.35, -1.1), '#15110f')])])); }

const FOLDTX = ctex(900, 1200, (c, w, h) => { c.fillStyle = '#c89a58'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(90,56,20,.08)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 60 * hash(i, 3), 3); } c.strokeStyle = 'rgba(90,56,20,.5)'; c.lineWidth = 5; c.strokeRect(36, 36, w - 72, h - 72); c.fillStyle = '#f6f2e4'; c.fillRect(150, 190, 600, 150); c.fillStyle = 'rgba(40,40,60,.55)'; for (const [y, L] of [[228, 420], [264, 480], [300, 300]]) c.fillRect(190, y, L, 12);
  c.save(); c.translate(w / 2, 590); c.rotate(-.13); c.strokeStyle = '#c41c24'; c.lineWidth = 16; c.strokeRect(-370, -170, 740, 340); c.lineWidth = 5; c.strokeRect(-346, -146, 692, 292); ctr(c, 'RAHASIA', 0, -58, 150, '#c41c24', 640); ctr(c, 'NEGARA', 0, 82, 150, '#c41c24', 640); c.restore(); c.strokeStyle = 'rgba(90,50,20,.35)'; c.lineWidth = 14; c.beginPath(); c.arc(720, 1040, 90, 0, TAU); c.stroke(); });
const FOLD = grp(); { FOLD.add(merged([rbox(.33, .44, .018, 0, 0, 0, '#b98a4a', .1), box(.31, .425, .014, .012, .004, -.012, '#f6f2e6'), box(.315, .43, .006, .006, 0, -.021, '#b08040'), rbox(.1, .03, .012, .09, .23, -.004, '#b98a4a', .3)])); const p = plane(.325, .433, new THREE.MeshStandardMaterial({ map: FOLDTX.tex, roughness: .85 })); p.position.z = .0098; FOLD.add(p); FOLD.face = p; FOLD.visible = false;
  // the clothespin: two tapered wooden legs, a steel spring
  const cp = grp(FOLD); cp.position.set(-.06, .215, .004); FOLD.pin = cp; cp.add(merged([...[-1, 1].flatMap(s => [ext([[.004, -.055], [.013, -.055], [.017, .0], [.03, .062], [.022, .064], [.008, .01]].map(([z, y]) => [z * s, y]).sort((a, b) => 0), .018, '#e8bf80', .002)]), ...[-.006, -.002, .002, .006].map(x => paint(new THREE.TorusGeometry(.0085, .0016, 5, 14).rotateY(Math.PI / 2).translate(x, .004, .0), '#b8bec6')), bar(V(-.007, .004, .0), V(-.007, -.012, .018), .0015, '#b8bec6'), bar(V(.007, .004, 0), V(.007, -.012, -.018), .0015, '#b8bec6')])); cp.scale.setScalar(1.7); }
// the final report on a clipboard, with three candies and a pen
const REPTX = ctex(900, 1240, (c, w, h) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); ctr(c, 'LAPORAN AKHIR', w / 2, 130, 88, '#1d2330', 780); c.fillStyle = '#1d2330'; c.fillRect(90, 190, w - 180, 6); c.strokeStyle = '#3a3a44'; c.lineWidth = 6; c.strokeRect(100, 240, 230, 280); c.beginPath(); c.ellipse(215, 320, 36, 44, 0, 0, TAU); c.stroke(); c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(190, 370); c.lineTo(136, 392); c.lineTo(142, 505); c.lineTo(288, 505); c.lineTo(294, 392); c.lineTo(240, 370); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(40,44,60,.4)'; for (let i = 0; i < 8; i++) c.fillRect(370, 254 + i * 34, 420 - 130 * hash(i, 4), 13); for (let i = 0; i < 14; i++) c.fillRect(100, 580 + i * 40, 690 - 200 * hash(i, 5), 13); });
const REP = grp(); { REP.add(merged([rbox(.36, .48, .012, 0, 0, -.004, '#8a5a34', .2), rbox(.14, .04, .02, 0, .225, .008, '#b8bec6', .3)])); const p = plane(.315, .434, new THREE.MeshStandardMaterial({ map: REPTX.tex, roughness: .9 })); p.position.set(0, -.008, .0035); REP.add(p); REP.face = p; REP.visible = false;
  REP.add(merged([...[[-.12, -.16, .4, '#d8322e'], [.0, -.185, -.3, '#3a9a5a'], [.11, -.15, .9, '#8a4ab0']].flatMap(([x, y, r, col]) => [paint(new THREE.CylinderGeometry(.013, .013, .032, 10).rotateZ(Math.PI / 2 + r).translate(x, y, .018), col), ...[-1, 1].map(s => paint(new THREE.ConeGeometry(.013, .02, 8).rotateZ(-s * Math.PI / 2 + r + Math.PI).translate(x + s * .024 * Math.cos(r), y + s * .024 * Math.sin(r), .018), shade(col, 1.25)))])])); }
const STAMPER = grp(); { STAMPER.add(merged([rbox(.17, .05, .02, 0, 0, .012, '#c41c24', .1), rbox(.18, .06, .03, 0, 0, .034, '#5a3a24', .2), lathe([[0, 0], [.022, 0], [.014, .03], [.02, .07], [.024, .09], [0, .1]], 14, '#7a4a2c').rotateX(Math.PI / 2).translate(0, 0, .048)])); STAMPER.visible = false; }
// coins, a button, receipts; pockets turned inside out
const COINS = Array.from({ length: 6 }, (_, i) => { const m = merged([i === 5 ? paint(new THREE.TorusGeometry(.012, .004, 6, 14).rotateX(Math.PI / 2), '#3a6ab0') : cyl(.013, .013, .003, 0, 0, 0, i % 2 ? '#d8b850' : '#c8ccd2', 14)], VCM); scene.add(m); m.visible = false; return m; });
for (const P of LAB) { P.pock = [-1, 1].map(s => { const m = mesh(paint(new THREE.SphereGeometry(.055, 9, 7).scale(.75, 1.35, .45).translate(s * .2, .9, .11), '#fffdf4'), VC); P.body.add(m); m.visible = false; return m; }); }
const WALLET = merged([rbox(.11, .085, .012, 0, 0, .008, '#6a3e22', .3).rotateX(.35), rbox(.11, .085, .012, 0, 0, -.008, '#5a3420', .3).rotateX(-.35)]); scene.add(WALLET); WALLET.visible = false;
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
//        zenith     horizon    hemi sky   hemi gnd  hemiI keyCol     keyI  key dir        rimCol     rimI  store lamp
const LIT = {
  night: ['#060a1a', '#1c2646', '#a4b8ec', '#5a5058', 1.55, '#ffeeda', 1.7, [.45, 1, .7], '#ffb070', .7, 14, 12],
  close: ['#060a1a', '#1c2646', '#c8d4f4', '#6a5a50', 1.7, '#fff0d8', 2.4, [.35, .45, 1], '#ffb070', .7, 14, 12],
  fog:   ['#26304a', '#74839e', '#7a8cb0', '#2a2a34', .5, '#a8bce8', .3, [.2, 1, -.8], '#ffd0a0', 1.0, 20, 4],
  dead:  ['#03050c', '#0c1222', '#6a80b8', '#26242c', .62, '#9ab0e8', .5, [-.4, 1, .5], '#5a7aff', .5, 1.0, 0],
  terus: ['#0a1024', '#26304e', '#dfe8ff', '#6a6058', 1.7, '#fff4e4', 1.9, [.3, .8, -1], '#ffb070', 1.0, 10, 16],
  dusk:  ['#4a4a7a', '#ff9a5a', '#ffc8a0', '#7a5a5a', 1.35, '#ffb070', 2.6, [-.9, .62, .85], '#ff7a5a', 1.3, 6, 4],
  dawn:  ['#7ab0dc', '#ffe0bc', '#e4f0ff', '#9a8a7a', 1.7, '#ffe6c0', 2.4, [.8, .8, .7], '#ffd0a0', .8, 5, 0],
  lab:   ['#16242a', '#20343a', '#f0faff', '#7a8a8a', 1.7, '#fff6e8', 2.0, [-.4, 1, .8], '#7ac8ff', .6, 0, 0],
  store: ['#0c1220', '#1a2236', '#fbfff8', '#9a9a8a', 1.95, '#fff8ec', 2.5, [.3, .7, 1], '#8ae0d8', .6, 0, 0],
  sil:   ['#1a1008', '#2a1a10', '#7a5a4a', '#2a1a14', .16, '#ffb060', .05, [0, 1, -.6], '#ffb060', .5, 0, 0],
  black: ['#000001', '#020308', '#20283a', '#08080c', .10, '#8098d0', .05, [.3, 1, .7], '#4a5a90', .12, 0, 0],
};
const SETID = { mikro: 'lb', umur: 'lb', sketsa: 'lb', saksi: 'sk', kasir: 'ks', datar: 'ks' };
const setOf = id => SETID[id] || 'pk';
const CCTV = new Set(['grid', 'malam1', 'malam2', 'malam3', 'kardus']);
const litOf = (t, id) => ({ kabut: 'fog', peluit: 'close', mikro: 'lab', umur: 'lab', sketsa: 'lab', saksi: 'sil', kasir: 'store', datar: 'store', spion: 'dead', terus: 'terus', kantong: 'dusk', laporan: 'dusk', pagi: 'dawn', kunci2: 'dawn', gelap: 'black' }[id] || 'night');

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const MPOS = V(.62, 0, -2.35), CARP = V(-.9, 0, 2.3), CATP = V(-.6, 0, 1.0);
const mw = (x, y, z) => { MOTO.updateMatrixWorld(true); return MOTO.localToWorld(V(x, y, z)); };
const cw = (x, y, z) => { CAR.updateMatrixWorld(true); return CAR.localToWorld(V(x, y, z)); };
const pushX = t => t < T.priit2 ? lerp(-6, 4, eio(seg(t, 48.6, T.priit2 + .3)) / eio(seg(T.priit2, 48.6, T.priit2 + .3))) : 4;
const GRIDV = Array.from({ length: 12 }, (_, i) => { const a = i * 2.399, r = 5.5 + 3 * hash(i, 2); return [V(Math.sin(a) * r * .8, 2.2 + 2.2 * hash(i, 3), 1.6 + Math.cos(a) * r * .75), i % 3 === 1 ? CATP.clone().add(V(0, .3, 0)) : V((hash(i, 4) - .5) * 3, .7, .4 + (hash(i, 5) - .5) * 4), 34 + 18 * hash(i, 6)]; });
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u);
  switch (id) {
    case 'hook': case 'pagi': { const k = eio(seg(t, sh.t0 - .6, sh.t0 + 4.2)); look(V(lerp(-2.7, -2.4, k), 1.75, lerp(6.8, 5.9, k)), V(.35, 1.62, -4), 55, .05, 9); break; }
    case 'kunci': case 'kunci2': look(mw(.06, lerp(1.27, 1.22, u), lerp(-.36, -.24, u)), mw(-.07, .9, .5), 45, .06); break;
    case 'gelap': look(V(-1.05, 1.42, lerp(1.0, .85, u)), V(-1.2, 1.3, -.8), 44); break;
    case 'peluit': { const k = eo(u); look(V(-1.0, 1.62, lerp(.16, .06, k)), V(-1.2, 1.56, -.8), 40, .22, .9); break; }
    case 'kabut': look(V(lerp(.5, .3, e), lerp(1.0, 1.15, e), lerp(8.1, 6.6, e)), V(0, 1.22, 2.6), 42, .05); break;
    case 'tim': look(V(lerp(.6, .4, e), 1.05, lerp(8.0, 7.5, e)), V(0, 1.2, 3), 44, .08); break;
    case 'map': look(V(.06, lerp(1.5, 1.47, e), lerp(3.86, 3.76, e)), V(0, 1.36, 2.9), 50, .16); break;
    case 'malam1': { const z = eo(seg(t, T.cat1 - .12, T.cat1 + .25)); look(V(3.4, 2.7, 6.0), CATP.clone().add(V(lerp(.4, .03, z), lerp(.7, .22, z), 0)), lerp(32, 7.4, z)); break; }
    case 'malam2': { const z = eo(seg(t, T.cat2 - .12, T.cat2 + .25)); look(V(2.2, 1.7, 5.2), CATP.clone().add(V(lerp(.25, .03, z), lerp(.55, .235, z), 0)), lerp(24, 6.9, z)); break; }
    case 'malam3': look(V(3.1, 2.3, 1.6), MPOS.clone().add(V(-.12, .85, 0)), 30); break;
    case 'kardus': { const z = eo(seg(t, 33.7, 34.1)); look(V(3.1, 2.3, 1.6), MPOS.clone().add(V(0, lerp(.75, .82, z), lerp(0, .32, z))), lerp(27, 13.5, z)); break; }
    case 'mikro': { const k = eio(seg(t, T.zoom - .5, T.zoom + .6)); look(V(lerp(80.35, 80.1, k), lerp(1.55, 1.4, k), lerp(1.15, .62, k)), V(lerp(79.95, 79.72, k), lerp(1.3, 1.24, k), -.8), 46, .12); break; }
    case 'umur': look(V(80, 1.88, lerp(1.95, 1.72, e)), V(80, 1.6, -2.36), 54, .03); break;
    case 'saksi': { const k = eio(seg(t, T.bayar - .15, T.bayar + .3)); look(V(120, 1.35, lerp(2.5, 3.5, k)), V(120, lerp(1.36, 1.25, k), -1), 42); break; }
    case 'sketsa': { const k = eio(seg(t, 45.0, 46.5)); look(V(lerp(82.0, 79.35, k), lerp(2.45, 1.75, k), lerp(-.95, -.3, k)), V(82.96, lerp(2.45, 1.6, k), lerp(-.95, -.3, k)), 50, .05); break; }
    case 'kabur': { const x = pushX(t), k = eo(seg(t, T.priit2, T.priit2 + .3)); look(V(x + lerp(2.5, 1.5, k), 1.4, 3 + lerp(3.0, 4.2, k)), V(x - lerp(-.32, .4, k), lerp(1.05, 1.02, k), 2.85), lerp(42, 46, k), .05); break; }
    case 'kasir': look(V(lerp(40.3, 40.22, e), 1.66, lerp(2.3, 2.1, e)), V(39.98, 1.3, -1.0), 46, .08, 3.2); break;
    case 'datar': look(V(40.12, 1.6, lerp(.72, .55, e)), V(40.06, 1.5, -1.0), 42, .06, 1.9); break;
    case 'beres': look(V(lerp(2.0, 1.8, e), 1.45, lerp(8.2, 7.8, e)), V(-.35, 1.0, 4.6), 46, .05); break;
    case 'lampu': look(V(lerp(3.0, 2.6, e), lerp(3.3, 2.9, e), lerp(10.4, 9.6, e)), V(-.7, 1.35, 0), 52); break;
    case 'spion': { const k = eio(seg(t, sh.t0, T.muncul + .5)); look(cw(lerp(.03, 0, k), lerp(1.44, 1.52, k), lerp(-.42, -.1, k)), cw(0, lerp(1.51, 1.553, k), .49), lerp(44, 32, k), .1); break; }
    case 'terus': { const k = eo(seg(t, sh.t0, sh.t1)); look(V(lerp(1.15, 1.0, k), 1.42, lerp(3.4, 3.7, k)), V(-.5, 1.12, 7.6), 40, .05); break; }
    case 'kantong': if (t < 83.68) look(V(lerp(.12, .16, e), 1.3, lerp(7.0, 6.7, e)), V(.14, 1.12, 2.6), 47, .05); else { const k = seg(t, 83.68, sh.t1); look(V(.02, lerp(1.62, 1.58, k), lerp(3.62, 3.5, k)), V(-.1, 1.34, 2.75), 54, .12); } break;
    case 'laporan': look(V(.02, 1.32, lerp(3.56, 3.5, e)), V(0, 1.18, 2.6), 42, .14); break;
    default: look(V(0, 1.5, 3), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
// put a hand at a world point (the wrist stops `back` metres short of it along the arm)
function reach(P, side, w, pole = null, back = .1) { P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0], S_ = V(A.s * .25, 1.43, 0), p = P.body.worldToLocal(w.clone()), d = p.clone().sub(S_), L = d.length(); p.sub(d.multiplyScalar(back / L)); ik(A.sh, A.el, S_, .3, .3, p, pole || V(A.s, -.5, -.4)); }
const blowAt = (P, on) => { P.g.updateMatrixWorld(true); WHIS.visible = true; WHIS.position.copy(P.body.localToWorld(V(0, 1.588 + (on ? .001 * Math.sin(on * 90) : 0), .176))); WHIS.quaternion.copy(P.body.getWorldQuaternion(new THREE.Quaternion())); WHANG.visible = false; };
const walk = (P, pos, head, t, k = 0, o = {}) => pose(P, { pos, head, run: { ph: t * 7 + k * 1.7, amp: .8 }, ...o });
function placeAll(t, sh) {
  for (const P of PEOPLE) P.g.visible = false;
  const id = sh.id, so = setOf(id), u = seg(t, sh.t0, sh.t1), cc = CCTV.has(id);
  for (const k in SETS) SETS[k].visible = so === k;
  for (const o of [WHIS, BATON, FOLD, REP, STAMPER, WALLET, ...COINS, ...FOG]) o.visible = false;
  for (const P of LAB) P.pock.forEach(m => m.visible = false); for (const [i, P] of WIT.entries()) P.g.scale.setScalar(WITS[i]);
  WHANG.visible = true; MOTO.visible = CAT.visible = CAR.visible = false; CAR.ext.visible = true; CI.visible = false; CARD.visible = false; HBEAM.visible = false; CAT.vest.visible = false;
  CCAMS.forEach(c => { c.visible = false; }); CASES.visible = false; MOTO.steer.rotation.y = 0; MOTO.key.rotation.z = 0; PKFREE.visible = true;
  MOTO.position.copy(MPOS); MOTO.rotation.set(0, Math.PI, 0); CAR.position.copy(CARP); CAR.rotation.set(0, Math.PI, 0); ignite(MOTO, false);
  REVM.color.set('#8a8a86'); STOPM.color.set('#7a1410'); CHL.color.set('#a8b0b4'); PL_CAR.intensity = 0; VESTM.emissiveIntensity = .12; TAPEM.emissiveIntensity = .2; PKR.backText.material.emissiveIntensity = .25;
  const off = id === 'lampu' ? [T.off1, T.off2, T.off3, T.off4].map(x => t >= x) : id === 'spion' || id === 'gelap' ? [1, 1, 1, 1] : id === 'pagi' || id === 'kunci2' ? [1, 1, 1, 1] : [0, 0, 0, 0];
  LAMPS.forEach((L, i) => { const j = [2, 0, 3, 1][i], o = off[j] ? 0 : 1; L.head.material.color.set(o ? '#ffe0a8' : '#3a3e46').multiplyScalar(o ? 1.7 : 1); L.cone.visible = L.pool.visible = !!o && so === 'pk'; L.cone.material.opacity = id === 'kabut' ? .1 : id === 'kantong' || id === 'laporan' ? .015 : .05; });
  const dead = (id === 'lampu' && t >= T.off4) || id === 'spion' || id === 'gelap'; TUBE.color.set('#f4fbff').multiplyScalar(dead ? .06 : id === 'pagi' ? .9 : 1.25); SIGNM.color.set('#ffffff').multiplyScalar(dead ? .1 : id === 'kabut' ? 1.3 : .95); STOREIN.emissiveIntensity = dead ? 0 : .16;
  const cat = (pos, ry, o = {}) => { CAT.visible = true; CAT.position.copy(pos); CAT.rotation.y = ry; CAT.vest.visible = !!o.vest; CAT.head.rotation.set(o.pitch ?? 0, (o.yaw ?? 0) + .12 * Math.sin(t * .9), .08 * Math.sin(t * .7)); CAT.tail.rotation.y = .12 * Math.sin(t * 2.3); const bl = (t * .6) % 1 < .045 ? .12 : 1; CAT.eyes.forEach(e => e.scale.y = bl); CATEYE.emissiveIntensity = o.eye ?? .5; };
  // —— the hook and its echo: an empty lot, one parked scooter
  if (id === 'hook' || id === 'pagi') { MOTO.visible = true; }
  if (id === 'kunci' || id === 'kunci2') {
    const tk = id === 'kunci' ? T.key1 : T.key2, on = t >= tk + .12, k = eo(seg(t, tk, tk + .16)); MOTO.visible = true; ignite(MOTO, on); MOTO.key.rotation.z = -1.15 * k; MOTO.chain.rotation.z = .5 * Math.exp(-Math.max(0, t - tk) * 3) * Math.sin(Math.max(0, t - tk) * 16) * (t > tk ? 1 : 0); HBEAM.visible = on;
    MOTO.position.y = on ? .0016 * Math.sin(t * 95) : 0; MOTO.updateMatrixWorld(true);
    GUY.body.children[0].visible = false; pose(GUY, { pos: mw(0, 0, -.06).setY(-.02), head: Math.PI, lean: .2, feet: { L: V(.42, .36, .3), R: V(-.44, .36, .26) } });
    reach(GUY, 'R', mw(-.108, .80, .405), V(-1, .3, -.1), .135); reach(GUY, 'L', mw(.33, 1.07, .4), null, .06); GUY.neck.visible = false;
  } else GUY.neck.visible = true;
  if (id === 'peluit' || id === 'gelap') {
    const tp = id === 'peluit' ? T.priit1 : T.priit3, on = t >= tp && t < tp + .55;
    pose(PKR, { pos: V(-1.2, 0, -.8), head: .12, lean: on ? .03 : 0, look: { pitch: -.04 }, face: { brow: 0, wide: on ? .5 : 0 } }); PKR.face.mouth.visible = false;
    blowAt(PKR, on ? t : 0); reach(PKR, 'R', PKR.body.localToWorld(V(-.03, 1.572, .222)), V(-1, -.9, .1), .118);
    if (id === 'gelap') { VESTM.emissiveIntensity = .035; TAPEM.emissiveIntensity = .95; }
  } else PKR.face.mouth.visible = true;
  // —— a silhouette in the fog
  if (id === 'kabut') {
    const ask = ss(seg(t, T.duaribu - .25, T.duaribu + .1)); VESTM.emissiveIntensity = .5; TAPEM.emissiveIntensity = .75;
    pose(PKR, { pos: V(0, 0, 2.6), head: 0, hands: { L: { p: V(.24, 1.0, .06), pole: V(1, 0, -.5) }, R: { p: V(lerp(-.27, -.22, ask), lerp(.93, 1.22, ask), lerp(.04, .5, ask)), pole: V(-1, -.6, -.2) } }, look: { yaw: .05 * Math.sin(t) } });
    FOG.forEach((m, i) => { const x = ((hash(i, 1) * 12 + t * (.25 + .3 * hash(i, 2))) % 12) - 6; m.visible = true; m.position.set(x, .25 + .9 * hash(i, 3), 5.4 - 8 * hash(i, 4)); m.scale.set(1.3 + hash(i, 5), .35 + .4 * hash(i, 6), .8); m.material.opacity = .055; });
  }
  if (id === 'tim' || id === 'map') {
    CAR.visible = true; CAR.position.set(-.9, 0, .5); CAR.rotation.y = .62; CHL.color.set('#fff6e0').multiplyScalar(id === 'map' ? .5 : 2.2); CASES.visible = false; MOTO.visible = true;
    const z = id === 'tim' ? lerp(2.6, 3.9, u) : 2.5;
    if (id === 'tim') { walk(R2, V(-.6, 0, z - .15), .05, t, 0, { hands: { L: { p: V(.12, 1.25, .28), pole: V(1, -.4, 0) } }, face: { brow: .4 } }); walk(R1, V(0, 0, z), 0, t, 1, { face: { brow: .7 }, look: { yaw: .1 } }); walk(R3, V(.6, 0, z - .1), -.05, t, 2, { face: { brow: .2, open: .1 }, look: { yaw: -.2, pitch: -.1 } });
      FOLD.visible = true; FOLD.position.copy(R1.body.localToWorld(V(.3, 1.02, .16))); FOLD.rotation.set(-.1, 1.2, 0); reach(R1, 'L', R1.body.localToWorld(V(.3, 1.12, .12)), null, .04); }
    else { pose(R1, { pos: V(0, 0, 2.42), head: 0, look: { pitch: .12, yaw: .06 * Math.sin(t * 2) }, face: { brow: .7, half: t > 14.2 && t < 14.35 } }); pose(R3, { pos: V(.62, 0, 1.9), head: -.3, look: { yaw: -.25, pitch: .15 }, face: { wide: .5 } }); pose(R2, { pos: V(-.62, 0, 1.9), head: .3, look: { yaw: .2, pitch: .15 } });
      FOLD.visible = true; FOLD.position.set(0, 1.26, 2.92); FOLD.rotation.set(-.2, .03 * Math.sin(t * 1.7), .02); for (const s of ['L', 'R']) reach(R1, s, V(s === 'L' ? .175 : -.175, 1.2, 2.9), V(s === 'L' ? 1 : -1, -.6, 0), .07); FOLD.pin.rotation.z = .04 * Math.sin(t * 9) * Math.exp(-(t - sh.t0) * 2); }
  }
  // —— CCTV
  if (cc) CCAMS.forEach((c, i) => { c.visible = id !== 'malam3' && id !== 'kardus' || i > 3; if (c.led) c.led.visible = Math.floor(t * 2) % 2 === 0; });
  if (id === 'grid') { cat(CATP, .55); CAT.head.rotation.y = .5 * Math.sin(t * 1.3); }
  if (id === 'malam1') cat(CATP, .55, { yaw: t < T.cat1 ? -.6 : 0, pitch: -.12, eye: 1.3 });
  if (id === 'malam2') cat(CATP, .5, { vest: true, yaw: t < T.cat2 ? .5 : 0, pitch: -.1, eye: 1.3 });
  if (id === 'malam3' || id === 'kardus') {
    MOTO.visible = true; const on = t >= T.start3; ignite(MOTO, on); HBEAM.visible = on; cat(V(-.35, 0, -1.35), id === 'kardus' ? .75 : 1.6, { vest: false, yaw: 0, pitch: -.1, eye: 1.1 });
    if (id === 'malam3') { const back = ss(seg(t, 28.9, 29.7)); pose(R3, { pos: V(lerp(.12, -.42, back), 0, lerp(-2.65, -2.5, back)), head: lerp(1.95, 1.75, back), lean: lerp(.28, 0, back), look: { pitch: lerp(.2, .05, back) }, run: back > 0 && back < 1 ? { ph: t * 9, amp: .5 } : null, face: { wide: .4 } }); if (back < .5) reach(R3, 'R', mw(-.1, .81, .38), null, .1); }
    else CARD.visible = true;
  }
  // —— the lab
  if (id === 'mikro') {
    pose(R1, { pos: V(79.62, 0, -1.2), head: 0, lean: .3, look: { pitch: .12 + .03 * Math.sin(t * 3) }, face: { brow: .5, half: true } }); reach(R1, 'L', V(79.7, 1.06, -.63), V(1, -.2, -.4), .06); reach(R1, 'R', V(79.42, 1.0, -.5), V(-1, -.2, -.4), .06);
    pose(R2, { pos: V(80.45, 0, -1.25), head: -.12, hands: { L: { p: V(.2, 1.16, .42), pole: V(1, -.3, -.4) }, R: { p: V(-.16, 1.16 + .01 * Math.sin(t * 9), .44), pole: V(-1, -.3, -.4) } }, look: { pitch: .32, yaw: -.1 } }); AGETX.set('off');
  }
  if (id === 'umur') {
    const k = eo(seg(t, sh.t0 + .15, T.umur + .5)); AGETX.set(k.toFixed(2)); const w = ss(seg(t, T.umur + .4, T.umur + .7));
    sit(R1, V(79.68, .4, .2), lerp(2.6, .55, w), { hands: HT.lap, look: { yaw: .1 }, face: { wide: 1, open: .45 * w, brow: -.5 } }); sit(R2, V(80.36, .36, .2), lerp(-2.6, -.6, w), { hands: HT.chin, look: { yaw: -.05 }, face: { wide: 1, open: .3 * w, brow: -.6 } });
  }
  if (id === 'sketsa') {
    pose(R3, { pos: V(81.75, 0, .32), head: lerp(1.75, .2, .0) - .1, hands: HT.head, look: { yaw: -.75, pitch: -.05 }, face: { wide: .8, brow: -.5 } }); pose(R1, { pos: V(81.75, 0, -.95), head: 1.35, hands: HT.chin, look: { yaw: .1 }, face: {} });
  }
  if (id === 'saksi') {
    const all = t >= T.bayar - .08;
    if (!all) { const n = Math.floor((t - sh.t0) / .3), P = WIT[(n * 5 + 1) % 6], j = n % 3; pose(P, { pos: V(120, 0, -.1), head: (hash(n, 3) - .5) * .9, hands: [HT.hips, HT.cross, HT.lap][j], look: { yaw: .3 * Math.sin(n), roll: .1 * Math.sin(n * 2.1) } }); }
    else WIT.forEach((P, i) => { const r = i < 3 ? 0 : 1, up = ss(seg(t, T.bayar + .05 * i, T.bayar + .3 + .05 * i)); pose(P, { pos: V(120 + (i % 3 - 1) * .62 + r * .28 - .14, 0, r ? -.75 : .1), head: (1 - i % 3) * .12, hands: { R: { p: V(lerp(-.27, -.33, up), lerp(.92, 1.98, up), .12), pole: V(-1, 0, -.4) } } }); });
  }
  // —— the escape on tiptoe
  if (id === 'kabur') {
    const x = pushX(t), fr = t >= T.priit2; MOTO.visible = true; MOTO.position.set(x, 0, 2.9); MOTO.rotation.y = Math.PI / 2; for (const w of [MOTO.wf, MOTO.wb]) w.rotation.x = x / .28;
    const ph = fr ? 1.1 : (x + 6) * 3.6, tip = q => { const p = ph + q; return V(q ? -.1 : .1, .15 + .13 * Math.max(0, Math.cos(p)), .25 * Math.sin(p)); };
    pose(R3, { pos: V(x + .12, .0, 2.9 - .56), head: Math.PI / 2, drop: -.035, lean: .16, feet: { L: tip(0), R: tip(Math.PI) }, look: { yaw: fr ? -.7 : -.35 + .35 * Math.sin(t * 2.4), pitch: .02 }, face: { wide: fr ? 1 : .35, open: fr ? .8 : 0, brow: fr ? -.8 : -.5 } });
    reach(R3, 'L', mw(.33, 1.09, .4), V(1, -.6, -.2), .06); reach(R3, 'R', mw(.05, .93, -.1), V(-1, -.4, -.3), .06);
    if (fr) { pose(PKR, { pos: V(x - 1.5, 0, 2.75), head: Math.PI / 2 - .1, look: { yaw: -.55 }, hands: { L: HT.hips.L, R: HT.hips.R } }); reach(PKR, 'R', mw(-.05, .92, -.98), null, .07); blowAt(PKR, t < T.priit2 + .55 ? t : 0); VESTM.emissiveIntensity = .3; TAPEM.emissiveIntensity = .6; }
    CAR.visible = true; CAR.position.set(-3.2, 0, .3); CAR.rotation.y = -Math.PI / 2;
  }
  // —— the cashier
  if (so === 'ks') {
    const speak = t > 61.2 && t < 63.6, b = ((t - 61.6) % 2.1 + 2.1) % 2.1, bl = b < .34;
    pose(KSR, { pos: V(40.02, 0, -1.02), head: .03, hands: { L: { p: V(.2, 1.12, .3), pole: V(1, -.3, -.4) }, R: { p: V(-.2, 1.12, .3), pole: V(-1, -.3, -.4) } }, face: { brow: 0, half: !bl, shut: bl, open: speak ? .7 * talk(t, true) : 0 } });
    if (id === 'kasir') { const a = t > 58.2 && t < 60.4; pose(R1, { pos: V(39.45, 0, .62), head: Math.PI - .25, hands: { R: { p: V(-.3, 1.32 + .05 * Math.sin(t * 6) * a, .4), pole: V(-1, -.5, 0) }, L: { p: V(.27, .92, .05) } }, look: { pitch: .02 } }); pose(R3, { pos: V(40.62, 0, .72), head: Math.PI + .3, look: { yaw: .3 + .2 * Math.sin(t) } }); }
    const w0 = T.lewat - .3; if (id === 'datar' && t > w0) { const x = lerp(41.7, 38.75, (t - w0) / (sh.t1 - w0)); pose(PKR, { pos: V(x, 0, -3.5), head: -Math.PI / 2, run: { ph: (41.7 - x) * 4.2, amp: .6 }, look: { yaw: t > 63.7 && t < 64.6 ? 1.0 : .1 } }); VESTM.emissiveIntensity = .35; TAPEM.emissiveIntensity = .6; }
  }
  // —— giving up
  if (id === 'beres') {
    CAR.visible = true; CASES.visible = true; CASES.position.set(-1.0, 0, 5.1); CCAMS[4].visible = true; CCAMS[4].position.set(1.2, 0, 4.4);
    pose(R2, { pos: V(-.75, 0, 5.85), head: Math.PI - .5, lean: .5 - .25 * ss(seg(t, 66.6, T.beres)), look: { pitch: .1 }, hands: { L: { p: V(.18, .95, .45), pole: V(1, 0, -.2) }, R: { p: V(-.18, .95, .45), pole: V(-1, 0, -.2) } } });
    pose(R1, { pos: V(.42, 0, 5.2), head: .5, look: { pitch: .35 + .06 * Math.sin(t * 2), yaw: .1 }, face: { brow: -.9, half: true }, hands: { L: HT.hips.L, R: { p: V(-.06, 1.63, .19), pole: V(-1, -1, 0) } } });
    pose(R3, { pos: V(.95, 0, 4.1), head: .15, look: { pitch: .1, roll: .14 }, face: { brow: -.8, half: true, open: .5 * Math.max(0, Math.sin((t - 65.4) * 1.6)) }, hands: { L: { p: V(.27, .9, .06) }, R: { p: V(-.27, .9, .06) } } });
  }
  if (id === 'lampu') { CAR.visible = true; const on = t >= T.mesin; STOPM.color.set(on ? '#ff2a1a' : '#7a1410').multiplyScalar(on ? 2.2 : 1); CHL.color.set(on ? '#fff6e0' : '#a8b0b4').multiplyScalar(on ? 2.4 : 1); PL_CAR.color.set('#ff3a20'); PL_CAR.position.set(-.9, .9, 5.1); PL_CAR.intensity = on ? 4 : 0; CAR.position.y = on ? .003 * Math.sin(t * 60) : 0;
    if (on) FOG.slice(0, 8).forEach((m, i) => { const k = ((t - T.mesin) * .5 + i / 8) % 1; m.visible = true; m.position.set(-1.4 + .3 * hash(i, 3), .3 + .4 * k, 4.6 + 1.1 * k); m.scale.setScalar(.08 + .25 * k); m.material.opacity = .13 * (1 - k); }); }
  if (id === 'spion') {
    CAR.visible = true; CAR.ext.visible = false; CI.visible = true; CI.fresh.rotation.z = .12 * Math.sin(t * 2.2); const k = ss(seg(t, T.muncul, T.muncul + .5));
    sit(R1, cw(.38, .0, -.34).setY(-.02), Math.PI, { hands: { L: { p: V(.12, 1.42, .52), pole: V(1, -.6, 0) }, R: { p: V(-.12, 1.42, .52), pole: V(-1, -.6, 0) } }, look: { yaw: -.1 } });
    if (k > 0) { pose(PKR, { pos: cw(0, 0, -4.4), head: Math.PI + Math.PI, look: { pitch: .04 } }); PKR.g.rotation.y = headTo(PKR.g.position, cw(0, 0, 0)); VESTM.emissiveIntensity = .32 * k; TAPEM.emissiveIntensity = .8 * k; }
    PL_CAR.color.set('#ff5030'); PL_CAR.position.copy(cw(0, 1.0, -2.9)); PL_CAR.intensity = 2 + 3 * k;
  }
  if (id === 'terus') {
    CAR.visible = true; REVM.color.set('#ffffff').multiplyScalar(2.4); STOPM.color.set('#ff2a1a').multiplyScalar(1.8); CAR.position.z = CARP.z + .35 * u; PL_CAR.color.set('#ffffff'); PL_CAR.position.set(-.5, 1.7, 5.4); PL_CAR.intensity = 2.5;
    const kiri = ss(seg(t, T.kiri - .1, T.kiri + .2)), wv = .5 + .5 * Math.sin(t * 7.5); const hd = Math.PI - .12;
    pose(PKR, { pos: V(-.5, 0, 7.6), head: hd, hands: { L: { p: V(lerp(.3, .52, kiri), lerp(.98, 1.42, kiri), lerp(.14, .16 + .05 * Math.sin(t * 7), kiri)), pole: V(1, -.6, 0) }, R: { p: V(-.3, 1.32 + .16 * wv, .4 - .12 * wv), pole: V(-1, -.7, 0) } }, feet: { L: V(.17, .09, .05), R: V(-.13, .09, -.03) }, look: { yaw: -.08 - .15 * kiri, pitch: .03, roll: .05 }, face: { half: true, smirk: .7, open: .5 * talk(t, t > 75.5 && t < 78.4) } });
    holdAt(BATON, PKR, 'L', V(0, -.02, .02), [Math.PI - .3, 0, 0]); VESTM.emissiveIntensity = .06; TAPEM.emissiveIntensity = .08;
  }
  // —— no small change
  if (id === 'kantong' || id === 'laporan') {
    MOTO.visible = false; CAR.visible = true; CAR.position.set(-2.9, 0, -.2); CAR.rotation.y = .5; const sh1 = Math.sin(t * 8), cl = id === 'kantong' && t >= 83.68;
    LAB.forEach(P => P.pock.forEach((m, i) => { m.visible = t > (i ? 80.6 : 82.4); }));
    pose(R1, { pos: V(-.62, 0, 2.55), head: .12, look: { pitch: .38, yaw: .15 }, face: { brow: -.7 }, hands: { L: { p: V(.09, 1.24, .32), pole: V(1, -.4, 0) }, R: { p: V(-.1, 1.27 + .025 * sh1, .32), pole: V(-1, -.4, 0) } } }); WALLET.visible = !cl; WALLET.position.copy(R1.body.localToWorld(V(0, 1.22 + .02 * sh1, .44))); WALLET.rotation.set(Math.PI + .5, .12, 0);
    const k = ss(seg(t, 81.6, 82.2)); pose(R2, { pos: V(-.1, 0, 2.35), head: .02, look: { pitch: cl ? .32 : .3, yaw: 0 }, face: { brow: -.9, wide: .3, open: cl ? .15 : 0 }, hands: { L: { p: V(.05, 1.17, .34), pole: V(1, -.5, 0) }, R: { p: V(-.09, lerp(1.0, 1.17, k), lerp(.2, .34, k)), pole: V(-1, -.5, 0) } } });
    if (k > .5) COINS.forEach((m, i) => { m.visible = true; const drop = cl && i === 3 ? seg(t, 84.6, 84.95) : 0; m.position.copy(R2.body.localToWorld(V(-.02 + (i % 3 - 1) * .034, 1.2, .45 + Math.floor(i / 3) * .034))); m.position.y -= drop * drop * 1.1; m.rotation.set(.18 + drop * 9, 0, .1 * (i % 2)); });
    pose(R3, { pos: V(.42, 0, 2.5), head: -.12, look: { pitch: .3, yaw: .25 * Math.sin(t * 2.2) }, face: { brow: -.8, open: .25 }, hands: { L: { p: V(.22 + .02 * sh1, .98 + .03 * sh1, .14), pole: V(1, 0, -.4) }, R: { p: V(-.22 - .02 * sh1, .98 - .03 * sh1, .14), pole: V(-1, 0, -.4) } } });
    pose(PKR, { pos: V(.86, 0, 3.0), head: -1.05, look: { yaw: .1, roll: .04 }, face: { smirk: .6, half: true }, hands: { L: HT.hips.L, R: { p: V(-.16, 1.2, .5), pole: V(-1, -.6, 0) } } }); if (cl) PKR.g.visible = false;
    if (id === 'laporan') { REP.visible = true; REP.position.set(0, 1.2, 2.78); REP.rotation.set(-.12, 0, .02); for (const P of LAB) P.g.visible = true; R1.g.visible = R3.g.visible = false; pose(R2, { pos: V(0, 0, 2.3), head: 0, look: { pitch: .35 }, face: { brow: -.8 } }); for (const s of ['L', 'R']) reach(R2, s, V(s === 'L' ? .19 : -.19, 1.12, 2.76), V(s === 'L' ? 1 : -1, -.6, 0), .07); PKR.g.visible = false; COINS.forEach(m => m.visible = false);
      const d = t < T.cap ? ei(seg(t, T.cap - .22, T.cap)) : 1 - ss(seg(t, T.cap + .1, T.cap + .45)); STAMPER.visible = d > 0; STAMPER.position.set(.03, lerp(1.45, 1.17, d), lerp(3.25, 2.8, d)); STAMPER.rotation.set(-.12, 0, .1); }
  }
}

// —————————————————— HUD ——————————————————
function whistleIcon(x, y, s) { g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(-s * .3, s * .15, s * .62, 0, TAU); g.fill(); g.beginPath(); g.roundRect(-s * .3, -s * .47, s * 1.45, s * .5, s * .1); g.fill(); g.shadowBlur = 0; g.fillStyle = '#ffd9b0'; g.beginPath(); g.arc(-s * .3, s * .15, s * .27, 0, TAU); g.fill(); g.fillStyle = '#7a2c04'; g.fillRect(s * .08, -s * .47, s * .22, s * .2); g.restore(); }
const pad = (n, k = 2) => String(Math.floor(n)).padStart(k, '0');
function crt(t, a = 1) {   // scan lines, rolling band, tube vignette, corner marks
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(4,14,10,.17)'; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2.5); const by = ((t * 260) % (H + 500)) - 250, gr = g.createLinearGradient(0, by - 130, 0, by + 130); gr.addColorStop(0, 'rgba(190,255,220,0)'); gr.addColorStop(.5, 'rgba(190,255,220,.055)'); gr.addColorStop(1, 'rgba(190,255,220,0)'); g.fillStyle = gr; g.fillRect(0, by - 130, W, 260);
  const v = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .62); v.addColorStop(0, 'rgba(0,8,6,0)'); v.addColorStop(1, 'rgba(0,8,6,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.restore(); }
function cctvBar(t, no, base) { crt(t); g.save(); g.strokeStyle = 'rgba(225,255,240,.75)'; g.lineWidth = 5; for (const [x, y, a, b] of [[60, 130, 1, 1], [W - 60, 130, -1, 1], [60, H - 130, 1, -1], [W - 60, H - 130, -1, -1]]) { g.beginPath(); g.moveTo(x + a * 70, y); g.lineTo(x, y); g.lineTo(x, y + b * 70); g.stroke(); }
  g.font = '600 38px Quicksand'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(232,255,244,.92)'; g.textAlign = 'left'; g.fillText('KAM ' + pad(no), 96, 186); g.textAlign = 'right'; const s = base + t; g.fillText(`0${Math.floor(s / 3600)}:${pad(s / 60 % 60)}:${pad(s % 60)}`, W - 96, 186); if (Math.floor(t * 1.6) % 2 === 0) { g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(270, 186, 13, 0, TAU); g.fill(); } g.restore(); }
function noise(t) { const f = Math.floor(t * 24), r = mulberry(9000 + f); g.fillStyle = '#4a524e'; g.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { const v = 40 + 190 * r(); g.fillStyle = `rgba(${v},${v + 6},${v},.8)`; g.fillRect(r() * W, r() * H, 8 + 34 * r(), 5 + 5 * r()); } for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(230,240,235,${.12 + .2 * r()})`; g.fillRect(0, r() * H, W, 14 + 60 * r()); } crt(t, .8); }
function scanBox(t, p, s, a) { const [x, y] = toScreen(p); hudBox(x - s / 2, y - s / 2, s, s, '#ff4a3a', a * (.6 + .4 * Math.sin(t * 18))); }
function hud(t, sh) {
  g.clearRect(0, 0, W, H); for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'peluit' || id === 'gelap' || (id === 'kabur' && t >= T.priit2)) { const tp = id === 'peluit' ? T.priit1 : id === 'gelap' ? T.priit3 : T.priit2, k = t - tp; if (k >= 0 && k < .6) { WHIS.updateMatrixWorld(true); const [x, y] = toScreen(WHIS.position); const S = id === 'kabur' ? .55 : 1; g.save(); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -Math.PI * .5 + (i - 4) * .42 + Math.PI * 0, r0 = (150 + 260 * eo(k / .5)) * S, L = 95 * (1 - k / .6) * S; g.strokeStyle = `rgba(255,236,190,${1 - k / .6})`; g.lineWidth = 11 * S; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * (r0 + L), y + Math.sin(a) * (r0 + L)); g.stroke(); } g.restore(); } }
  if (id === 'map') reportRect('map', 'RAHASIA NEGARA', FOLD.face, .325, .433, 900, 1200, 80, 420, 820, 760);
  if (id === 'grid') { crt(t); g.save(); g.fillStyle = 'rgba(20,70,50,.16)'; g.fillRect(0, 0, W, H); g.fillStyle = '#0a0e0c'; for (let i = 1; i < 3; i++) g.fillRect(i * W / 3 - 5, 0, 10, H); for (let i = 1; i < 4; i++) g.fillRect(0, i * H / 4 - 5, W, 10); g.font = '600 26px Quicksand'; g.fillStyle = 'rgba(232,255,244,.85)'; g.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const x = (i % 3) * W / 3 + 26, y = Math.floor(i / 3) * H / 4 + 36; g.fillText(pad(i + 1), x, y); if (Math.floor(t * 1.6 + i * .3) % 2 === 0) { g.save(); g.fillStyle = '#ff3a2a'; g.beginPath(); g.arc(x + 50, y - 1, 8, 0, TAU); g.fill(); g.restore(); } } g.restore(); }
  if (id === 'malam1') cctvBar(t, 7, 7320); if (id === 'malam2') cctvBar(t, 3, 9840); if (id === 'malam3' || id === 'kardus') { if (t >= T.mati && t < T.kardus) noise(t); else cctvBar(t, 11, 10870); }
  const nt = (n, a, b) => tag(t, 'malam' + n, 'MALAM ' + n, W / 2, 330, a, b, { size: 84, color: '#1d2330', plate: 'rgba(255,212,90,.96)', track: 10 });
  if (id === 'grid' || id === 'malam1') nt(1, 15.35, 18.55); if (id === 'malam2') nt(2, 21.25, 24.4); if (id === 'malam3') nt(3, 26.95, 29.8);
  if (id === 'malam1' && t > T.cat1 + .35) scanBox(t, CATP.clone().add(V(0, .23, 0)), 760, seg(t, T.cat1 + .35, T.cat1 + .5));
  if (id === 'malam2') { if (t >= 23.4 && t < T.cat2 - .1) scanBox(t, CATP.clone().add(V(.02, .22, 0)), 330, 1); if (t > T.cat2 + .35) scanBox(t, CATP.clone().add(V(.02, .24, 0)), 800, seg(t, T.cat2 + .35, T.cat2 + .5)); }
  if (id === 'malam3' && t >= T.mati && t < T.kardus) { g.save(); const s = 'SINYAL HILANG'; g.font = '600 78px "Josefin Sans"'; const w = g.measureText(s).width; rr(W / 2 - w / 2 - 50, 850, w + 100, 150, 14, 'rgba(8,12,10,.88)'); g.fillStyle = '#f4fff8'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, 930); g.restore(); shown.sinyal = { text: s, box: [W / 2 - w / 2, 880, W / 2 + w / 2, 980] }; }
  if (id === 'kabut' || id === 'tim') tag(t, 'duaribu', 'Rp2.000', W / 2, id === 'tim' ? 250 : 250, 8.75, 11.5, { size: 104, color: '#ffe08a', plate: 'rgba(16,20,34,.74)', stagger: .03 });
  if (id === 'umur') reportRect('umur', 'KARDUS 1974 MINIMARKET 2019', AGE, 1.9, 1.277, 1280, 860, 90, 200, 1190, 720);
  if (id === 'saksi') { const n = Math.min(31, 1 + Math.floor(30 * seg(t, 40.55, 42.5) + .01)); g.save(); g.font = '600 78px "Josefin Sans"'; const s = `SAKSI ${n}/31`, w = g.measureText('SAKSI 31/31').width; rr(W / 2 - w / 2 - 44, 262, w + 88, 124, 14, 'rgba(24,14,8,.82)'); g.fillStyle = '#ffe0a8'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, W / 2 - w / 2, 328); g.restore(); shown.saksi = { text: 'SAKSI 00/31', box: [W / 2 - w / 2, 270, W / 2 + w / 2, 380] }; }
  if (id === 'kabur' && t > 49.0) { const m = pushX(t) + 6, x = 150, w = W - 300, y = 330; g.save(); g.globalAlpha = seg(t, 49, 49.25); rr(x - 40, y - 110, w + 80, 190, 20, 'rgba(12,16,30,.72)'); rr(x, y + 18, w, 16, 8, 'rgba(255,255,255,.25)'); rr(x, y + 18, Math.max(16, w * m / 10), 16, 8, '#ffd45a'); g.fillStyle = '#ffffff'; for (let i = 0; i <= 10; i++) g.fillRect(x + w * i / 10 - 2, y + 44, 4, i % 5 ? 12 : 22); g.font = '600 76px "Josefin Sans"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = t >= T.priit2 ? '#ff8a5a' : '#ffffff'; g.fillText(`${Math.floor(m + .02)} METER`, W / 2, y - 44); g.restore(); shown.meter = { text: '0 METER', box: [W / 2 - 180, y - 90, W / 2 + 180, y - 5] }; }
  if (id === 'lampu' || id === 'spion') { const h = 215 * (id === 'lampu' ? eio(seg(t, sh.t0 + .2, sh.t0 + 1.3)) : 1); g.fillStyle = '#000'; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h); }
  if (id === 'laporan') { reportRect('laporan', 'LAPORAN AKHIR', REP.face, .315, .434, 900, 1240, 100, 80, 800, 180); stampTag(t, 'kembalian', 'KEMBALIAN TIDAK ADA', W / 2, 1010, T.cap, sh.t1 + .15, { size: 78, rot: -.12 }); }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190), k = ss(seg(t, L.cue[0], L.cue[0] + .15)); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.42 * k})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1]))), lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left'; const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 64) / 2;
    whistleIcon(x0 + 16, SUB_Y - 2 - (lines.length - 1) * 29, 21);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = L.id === 'l14' ? '#a8fff0' : L.id === 'l18' ? '#ffc890' : '#fffdf8'; g.fillText(s, x0 + 64, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); }); g.restore();
  }
}

// —————————————————— render(t) ——————————————————
const mirrorPass = () => { MCAM.position.copy(cw(0, 1.5, .44)); MCAM.lookAt(cw(0, 1.24, -4.4)); MCAM.updateMatrixWorld(true); MIRR.visible = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(MRT); renderer.setClearColor('#0c1222', 1); renderer.clear(); renderer.render(scene, MCAM); renderer.setRenderTarget(null); renderer.toneMapping = tm; renderer.setClearColor('#000000', 1); MIRR.visible = true; };
function gridPass(t) {   // the wall of twelve monitors, drawn straight to the canvas
  const tw = W / 3, th = H / 4; renderer.setRenderTarget(null); renderer.setScissorTest(true); scene.background = new THREE.Color('#1a2430'); hemi.intensity = 1.9; hemi.color.set('#b8e0cc'); key.color.set('#c8f0dc');
  GRIDV.forEach(([p, tg, f], i) => { const x = (i % 3) * tw, y = H - (Math.floor(i / 3) + 1) * th; renderer.setViewport(x, y, tw, th); renderer.setScissor(x, y, tw, th); camera.aspect = tw / th; camera.position.copy(p); camera.lookAt(tg); camera.rotation.y += .02 * Math.sin(t * .8 + i); camera.fov = f; camera.near = .05; camera.updateProjectionMatrix(); renderer.shadowMap.autoUpdate = i === 0; renderer.render(scene, camera); });
  renderer.shadowMap.autoUpdate = true; renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); scene.background = null; camera.aspect = W / H; }
function render(t) {
  const sh = shotAt(t), id = sh.id; placeAll(t, sh); cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  if (id === 'grid') look(V(0, 5, 9), V(0, 0, 0), 50);
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  let shake = 0; if (id === 'peluit' && t > T.priit1) shake += .006 * Math.exp(-(t - T.priit1) * 6); if (id === 'kabur' && t > T.priit2) shake += .01 * Math.exp(-(t - T.priit2) * 6); if (id === 'laporan' && t > T.cap) shake += .01 * Math.exp(-(t - T.cap) * 10); if (id === 'tim' || id === 'beres') shake += .0012;
  if (CCTV.has(id)) camera.rotation.y += .0015 * Math.sin(t * .8);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * (id === 'tim' || id === 'beres' ? 2.1 : 71)); camera.rotation.y += shake * Math.sin(t * (id === 'tim' || id === 'beres' ? 1.4 : 53) + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 1.5 ? .02 : .06; camera.far = 300; camera.updateProjectionMatrix();
  const L = LIT[litOf(t, id)]; const nOff = id === 'lampu' ? [T.off1, T.off2, T.off3, T.off4].filter(x => t >= x).length : 0, dk = 1 - .15 * nOff;
  hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4] * dk; key.color.set(L[5]); key.intensity = L[6] * dk; rim.color.set(L[8]); rim.intensity = L[9]; PL_STORE.intensity = L[10] * (nOff === 4 ? .08 : 1); PL_LAMP.intensity = L[11] * (1 - nOff / 4);
  const tg = CAM.tg.clone(); if (tg.distanceTo(CAM.pos) > 30) tg.copy(CAM.pos).add(CAM.tg.clone().sub(CAM.pos).setLength(8));
  key.position.copy(tg).add(V(...L[7]).normalize().multiplyScalar(30)); key.target.position.copy(tg); const ext_ = CCTV.has(id) ? 7 : clamp(CAM.pos.distanceTo(tg) * .9 + 2, 2, 14);
  Object.assign(key.shadow.camera, { left: -ext_, right: ext_, top: ext_, bottom: -ext_, near: 5, far: 80 }); key.shadow.camera.updateProjectionMatrix(); rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  if (id === 'spion') mirrorPass();
  if (id === 'grid') { scene.updateMatrixWorld(true); gridPass(t); hud(t, sh); return; }
  const c = post.comp; c.zen.value.set(L[0]); c.hor.value.set(L[1]); c.stars.value = ['hook', 'lampu', 'beres'].includes(id) ? .8 : 0; c.time.value = t; c.hz0.value = id === 'kabut' ? 3.4 : 26; c.hz1.value = id === 'kabut' ? 8.6 : 70; c.focus.value = CAM.focus; c.aperture.value = CAM.ap; c.maxCoc.value = 1;
  const gd = post.grade, tv = CCTV.has(id); gd.sat.value = tv ? .5 : 1.08; gd.contrast.value = tv ? .3 : .13; gd.lift.value.setRGB(tv ? .0 : 0, tv ? .02 : .014, tv ? .012 : .03); if (id === 'gelap') gd.lift.value.setRGB(.004, .006, .014);
  gd.vig.value = id === 'spion' || id === 'lampu' ? .45 : id === 'kabut' ? .35 : .24; gd.tint.value.setRGB(1.03, .99, .95); if (tv) gd.tint.value.setRGB(1.0, 1.22, 1.04); if (id === 'spion') gd.tint.value.setRGB(.92, .98, 1.1);
  gd.flash.value = id === 'terus' ? .55 * Math.exp(-(t - sh.t0) * 9) : id === 'peluit' ? .22 * Math.exp(-(t - sh.t0) * 12) : tv && t - sh.t0 < .1 ? .12 : 0;
  post.composer.render(); hud(t, sh);
}
window.render = render; window.DUR = DUR; window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

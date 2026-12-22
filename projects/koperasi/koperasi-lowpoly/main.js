// "Kalau Jensen Huang Jadi Ketua Koperasi Desa" — low-poly satire (9:16, 90.6 s, loops). A stylised caricature (leather jacket, silver
// hair, glasses) runs a village co-op like a chip company. Fiction and parody: no real logos, no likeness beyond the outfit.
// Sets: DS (x 0, village + co-op), IN (x 60, co-op interior), CH (x 120, chip → village map), RM (x 180, the farmer's house and yard).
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

// —————————————————— the cast ——————————————————
// —— the chairman: a caricature. Black leather biker jacket (separate glossy material), black tee, silver swept-back hair, dark-rimmed glasses
const LEA = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .36, metalness: .05 });
const LK = '#33343c', LD = '#1b1c22', ZIP = '#c8ccd4', SIL = '#c9ccd0';
const JEN = person({ skin: '#e2b48c', eye: '#2a1a12', brow: '#8a8c90', shirt: '#141418', lower: '#17181d', trousers: '#17181d', sleeve: LK, cuff: LD, shoes: '#0e0e10', sole: '#2a2a2e', collar: '#141418', belt: '#0c0c0e', buckle: ZIP,
  armUp: s => [sph(.068, 0, -.015, 0, LK, 1, 1, 1, 10, 7), ...[-.09, -.14, -.19].map(y => tor(.052, .007, 0, y, 0, LD, Math.PI / 2, 12))], armLo: s => [...[-.03, -.07].map(y => tor(.047, .006, 0, y, 0, LD, Math.PI / 2, 12)), cyl(.047, .043, .06, 0, -.215, 0, LK, 12), box(.004, .06, .006, s * .044, -.2, 0, ZIP)] });
{ addTo(JEN.body, [torsoShell((x, y, z, a) => (Math.abs(y - 1.18) < .03 ? LD : LK), 1.16, .95, 1.47)], LEA);
  // the open front: a black tee wedge, wide lapels, collar, zips with teeth, slanted pockets, epaulettes, hem band with buckles
  addTo(JEN.body, [paint(new THREE.CylinderGeometry(.092, .052, .42, 3, 1).rotateY(Math.PI).scale(1, 1, .22).translate(0, 1.26, .142), '#2b2c33'),
    ...[-1, 1].flatMap(s => [paint(new THREE.BoxGeometry(.085, .24, .014).rotateZ(s * .3).rotateY(s * .12).translate(s * .1, 1.345, .152), LK), paint(new THREE.BoxGeometry(.012, .235, .018).rotateZ(s * .3).rotateY(s * .12).translate(s * .06, 1.335, .156), LD), paint(new THREE.BoxGeometry(.07, .075, .016).rotateZ(-s * .5).translate(s * .1, 1.455, .128), LK), paint(new THREE.SphereGeometry(.007, 6, 5).translate(s * .125, 1.43, .148), ZIP),
      paint(new THREE.BoxGeometry(.006, .115, .008).rotateZ(-s * .75).translate(s * .125, 1.1, .143), ZIP), paint(new THREE.BoxGeometry(.012, .13, .006).rotateZ(-s * .75).translate(s * .125, 1.1, .141), LD), rbox(.11, .018, .06, s * .19, 1.478, 0, LK, .4), sph(.007, s * .15, 1.488, 0, ZIP)]),
    tube([V(.045, .96, .15), V(.047, 1.1, .148), V(.05, 1.23, .155)], .0045, ZIP, 10, 5), tube([V(-.045, .96, .15), V(-.047, 1.1, .148), V(-.05, 1.23, .155)], .0045, ZIP, 10, 5), box(.012, .03, .006, .05, 1.2, .163, ZIP),
    paint(new THREE.CylinderGeometry(.226, .222, .05, 24).scale(1, 1, .66).translate(0, .955, 0), LD), ...[-1, 1].map(s => rbox(.035, .035, .012, s * .15, .955, .115, ZIP, .3)), torsoRing(1.27, LD, .006, 1.17)], LEA);
  // hair: a shell plus swept-back ridges, thicker on top, side parted
  const hs = maskGeo(d => hash(Math.floor(Math.atan2(d.x, d.z) * 9), 4) > .5 ? SIL : '#b4b8be', 1.09, 26, 18); const p = hs.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .128, y = (p.getY(i) - .16) / .155, z = p.getZ(i) / .142; if (z > .28 && y < .62 || y < -.28 || (z > -.1 && y < .02)) p.setXYZ(i, x * .09, .16 + y * .1, z * .09); }
  const L = []; for (let i = 0; i < 13; i++) { const a = (i - 6) / 6, x = a * .092, h = .315 - .05 * a * a; L.push(tube([V(x * .95, .262 - .018 * a * a, .118 - .035 * Math.abs(a)), V(x * 1.02 - .012, h + .012 + .012 * hash(i, 2), .07), V(x * 1.08 - .02, h + .006, -.02), V(x * 1.1 - .016, h - .06, -.115), V(x * 1.0, .17, -.142)], .0165 - .003 * Math.abs(a), i % 3 === 0 ? '#e2e4e8' : i % 3 === 1 ? SIL : '#aeb2b8', 16, 6)); }
  for (const s of [-1, 1]) L.push(sph(.03, s * .116, .19, .01, '#aeb2b8', .35, 1.1, 1.1, 8, 6), box(.008, .05, .022, s * .118, .165, .035, '#b8bcc2'));
  addTo(JEN.neck, [hs, ...L]); glasses(JEN, '#1a1a1e');
  addTo(JEN.neck, [...[-1, 1].map(s => tube([V(s * .034, .12, .128), V(s * .05, .1, .118), V(s * .054, .078, .108)], .0022, '#c4946c', 6, 4))]); }
// —— the farmer: woven caping, faded blue work shirt with a patch, towel, rolled trousers, bare forearms, moustache
const PTN = person({ skin: '#a9714a', hair: { style: 'short', color: '#1c1512', seed: 61 }, beard: { color: '#1c1512', kind: 'must' }, eye: '#2a1a10', shirt: '#6f9ab8', lower: '#5a5044', trousers: '#5a5044', sleeve: '#6f9ab8', forearm: '#a9714a', cuff: '#a9714a', shin: '#a9714a', shoes: '#8d5a3b', sole: '#2a5a8a', collar: '#5f88a4', waist: .95 });
const CAPM = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, side: THREE.DoubleSide });
const capingGeo = (r = .34, h = .19) => { const g = new THREE.ConeGeometry(r, h, 28, 7, true); return [paintFn(g.translate(0, h / 2, 0), (x, y, z) => { const a = Math.floor((Math.atan2(x, z) + Math.PI) / TAU * 28), k = Math.floor(y / h * 7); return (a + k) % 2 ? '#d8b472' : '#c79e5a'; }), ...[.12, .42, .72].map(k => tor(r * (1 - k), .0055, 0, h * k + .001, 0, '#9a7338', Math.PI / 2, 28)), tor(r, .01, 0, 0, 0, '#a87e3e', Math.PI / 2, 32), sph(.018, 0, h, 0, '#8a6430')]; };
const CAPING = grp(PTN.neck); { CAPING.position.set(0, .235, -.005); CAPING.rotation.x = -.06; CAPING.add(merged(capingGeo(), CAPM)); }
{ addTo(PTN.body, [torsoLine(0, .97, 1.44, '#587f9a', .005, 1.02), ...[1.38, 1.28, 1.18, 1.08].map(y => sph(.0075, 0, y, .134 * torsoR(y) / .213 + .008, '#e8ecf0', 1, 1, .6, 6, 4)), rbox(.075, .08, .012, .1, 1.32, .128, '#5f88a4', .2), rbox(.07, .06, .01, -.11, 1.08, .112, '#c89a5a', .2), ...[-1, 1].flatMap(s => [paint(new THREE.BoxGeometry(.06, .035, .014).rotateZ(-s * .5).translate(s * .045, 1.475, .098), '#7fa8c4')]),
    paint(new THREE.TorusGeometry(.1, .026, 6, 18).rotateX(Math.PI / 2 + .12).scale(1.05, 1, .95).translate(0, 1.49, 0), '#f0ead8'), rbox(.07, .26, .022, .085, 1.35, .148, '#f0ead8', .3), ...[1.25, 1.27].map(y => box(.071, .008, .024, .085, y, .149, '#c8443a')), rbox(.07, .14, .022, -.085, 1.42, .135, '#f0ead8', .3)]);
  for (const A of PTN.arms) addTo(A.el, [tor(.05, .012, 0, -.015, 0, '#7fa8c4', Math.PI / 2, 14)]); for (const L of PTN.legs) addTo(L.kn, [tor(.068, .017, 0, -.05, 0, '#6a5f50', Math.PI / 2, 14), tube([V(-.035, -.36, .1), V(0, -.35, .16), V(.035, -.36, .1)], .008, '#2a5a8a', 8, 5)]); }
// —— the old treasurer: black peci, batik shirt, reading glasses, and a belly that is clearly a sack of rice
const BTX = (x, y, z) => { const a = Math.sin(x * 60) * Math.sin(y * 60 + z * 20), b = Math.sin((x + y) * 90); return a > .35 ? '#e0b060' : b > .75 ? '#f0dcb0' : '#7a3a24'; };
const BEN = person({ skin: '#c08a60', hair: { style: 'bald', color: '#8a8a8a', seed: 63 }, beard: { color: '#6a6a6a', kind: 'must' }, eye: '#2a1a10', shirt: '#7a3a24', lower: '#2a2a32', trousers: '#2a2a32', sleeve: '#7a3a24', forearm: '#c08a60', cuff: '#c08a60', shoes: '#1a1412', collar: '#8a4a30' });
{ addTo(BEN.body, [torsoShell(BTX, 1.05, .9, 1.47)]); addTo(BEN.neck, [cyl(.129, .134, .1, 0, .285, -.005, '#15151a', 20), cyl(.122, .129, .012, 0, .34, -.005, '#24242c', 20), tor(.133, .005, 0, .24, -.005, '#2a2a34', Math.PI / 2, 24)]); glasses(BEN, '#7a5a30'); }
const BELLY = grp(BEN.body); { const sk = new THREE.SphereGeometry(.2, 16, 12).scale(.95, 1.05, .8).translate(0, 1.1, .16); BELLY.add(merged([paintFn(sk, BTX), rbox(.2, .13, .05, 0, 1.0, .3, '#f3ecd8', .4), box(.12, .022, .052, 0, 1.0, .3, '#2a8a4a'), ...[-.07, -.02, .03, .08].map((x, i) => sph(.008, x, .9 - .03 * (i % 2), .33 + .01 * i, '#fbf6e6'))])); }
// —— the middleman: polo, sunglasses, gold chain and rings, cap, a fat ledger under the arm
const TGK = person({ skin: '#b87c52', hair: { style: 'side', color: '#15100e', seed: 65 }, beard: { color: '#15100e', kind: 'goatee' }, shirt: '#b8323e', lower: '#e4dcc8', trousers: '#e4dcc8', sleeve: '#b8323e', forearm: '#b87c52', cuff: '#8a222c', shoes: '#5a3218', collar: '#8a222c', belt: '#3a2214', buckle: '#e8b83a' });
addTo(TGK.neck, [...[-1, 1].map(s => rbox(.058, .042, .014, s * .044, .172, .134, '#111116', .4)), box(.03, .008, .008, 0, .182, .138, '#e8b83a'), ...[-1, 1].map(s => box(.005, .008, .13, s * .076, .182, .07, '#e8b83a'))]);
addTo(TGK.body, [tube([V(-.075, 1.49, .08), V(-.055, 1.38, .142), V(0, 1.32, .15), V(.055, 1.38, .142), V(.075, 1.49, .08)], .008, '#f0c040', 18, 6), cyl(.022, .022, .008, 0, 1.3, .152, '#f0c040', 12).rotateX(0), ...[-1, 1].map(s => box(.012, .2, .01, s * .02, 1.4, .136, '#8a222c'))]);
addTo(TGK.arms[1].el, [tor(.043, .01, 0, -.215, 0, '#f0c040', Math.PI / 2, 14)]);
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
[[W1, '#d87a9a'], [W2, '#4f9a5c'], [W3, '#f4f0e6'], [W4, '#e0923a'], [W5, '#3f6fb0']].forEach(([P, c]) => addTo(P.body, [paint(new THREE.LatheGeometry([[.216, .935], [.222, .945], [.208, 1.0], [.186, 1.07], [.176, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 24).scale(1, 1, .72), c), paint(new THREE.TorusGeometry(.219, .006, 5, 28).rotateX(Math.PI / 2).scale(1, 1, .72).translate(0, .943, 0), shade(c, .78))]));

// —————————————————— animals ——————————————————
const GOAT = grp();
{ const A = '#f0e6d6', B = '#8a5a34', K = '#3a2a22'; const coat = (x, y, z) => (Math.sin(x * 9 + z * 7) + Math.sin(y * 11 - z * 5) > .75 ? B : A);
  const bd = new THREE.SphereGeometry(1, 16, 11).scale(.17, .185, .34).translate(0, .56, 0); GOAT.add(merged([paintFn(bd, coat), sph(.12, 0, .6, .24, A, 1, 1.15, 1), ...Array.from({ length: 14 }, (_, i) => paint(new THREE.ConeGeometry(.025, .09, 4).rotateX(Math.PI).translate((i % 2 ? 1 : -1) * .1, .4 - .02 * hash(i, 1), -.22 + i * .035), i % 3 ? A : B)), paint(new THREE.ConeGeometry(.035, .14, 6).rotateX(-.9).translate(0, .72, -.35), B)]));
  GOAT.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const l = grp(GOAT); l.position.set(a * .095, .45, b * .21); l.add(merged([cyl(.045, .028, .22, 0, -.1, 0, b < 0 ? B : A, 7), cyl(.022, .02, .2, 0, -.29, .005, A, 7), rbox(.045, .05, .06, 0, -.42, .01, K, .3)])); return l; });
  const n = GOAT.neck = grp(GOAT); n.position.set(0, .66, .27); n.add(merged([paint(new THREE.CylinderGeometry(.06, .095, .27, 9).rotateX(.5).translate(0, .1, .05), A)]));
  const h = GOAT.head = grp(n); h.position.set(0, .24, .12); const hd = new THREE.SphereGeometry(1, 12, 9).scale(.068, .078, .125).translate(0, 0, .06); h.add(merged([paintFn(hd, (x, y, z) => Math.abs(x) < .022 || z > .13 ? A : B), sph(.045, 0, -.022, .15, A, 1, .85, 1, 9, 7), box(.03, .008, .01, 0, -.01, .194, '#c88a7a'), box(.045, .004, .012, 0, -.036, .185, K), paint(new THREE.ConeGeometry(.024, .13, 6).rotateX(Math.PI + .1).translate(0, -.12, .13), '#e0d4c0'),
    ...[-1, 1].flatMap(s => [tube([V(s * .03, .065, .03), V(s * .045, .14, .0), V(s * .06, .18, -.06), V(s * .07, .17, -.115)], .014, '#6a5a48', 10, 6), paint(new THREE.SphereGeometry(1, 8, 6).scale(.075, .014, .03).rotateZ(-s * .35).translate(s * .11, .03, .015), B), sph(.017, s * .056, .022, .095, '#f0d060', .5, 1, 1, 8, 6), box(.004, .006, .02, s * .066, .022, .096, '#15100e')])]));
  GOAT.add(merged([tor(.082, .01, 0, .72, .3, '#c8302a', Math.PI / 2 + .5, 16), lathe([[0, 0], [.022, 0], [.02, .025], [.008, .035], [0, .036]], 8, '#f0c040').translate(0, .6, .385)])); }
const HEN = Array.from({ length: 2 }, (_, i) => { const g = grp(), c = ['#b8602a', '#f0ece0'][i], d = ['#7a3a1a', '#d0c8b4'][i]; g.add(merged([sph(.085, 0, .17, 0, c, .85, .9, 1.25, 10, 8), ...Array.from({ length: 5 }, (_, k) => paint(new THREE.ConeGeometry(.02, .13, 4).rotateX(-1.0).translate((k - 2) * .016, .24, -.1), k % 2 ? d : '#2a3a34')), ...[-1, 1].map(s => sph(.05, s * .065, .175, -.01, d, .35, .75, 1.2, 8, 6)), ...[-1, 1].flatMap(s => [cyl(.007, .007, .1, s * .03, .05, 0, '#e8a030', 5), box(.035, .006, .05, s * .03, .004, .01, '#e8a030')])]));
  const h = g.head = grp(g); h.position.set(0, .22, .075); h.add(merged([cyl(.03, .045, .08, 0, .02, 0, c, 8), sph(.034, 0, .075, .01, c), paint(new THREE.ConeGeometry(.012, .035, 5).rotateX(Math.PI / 2).translate(0, .072, .055), '#e8a030'), ...[0, 1, 2].map(k => sph(.012, 0, .108, .025 - k * .018, '#d8302a', .5, 1.2, 1, 6, 4)), sph(.01, 0, .045, .042, '#d8302a', .6, 1.3, .6, 6, 4), ...[-1, 1].map(s => sph(.006, s * .03, .08, .024, '#15100e'))])); g.scale.setScalar(1.25); return g; });

// —————————————————— key props ——————————————————
// a woven sack: pinched corners, stitched top, printed label
const sackGeo = (w, h, d, hex, lab) => { const g = new RoundBox(w, h, d); return [paint(g, hex), box(w * .8, .012, d * .2, 0, h * .99, 0, shade(hex, .8)), ...Array.from({ length: 7 }, (_, i) => box(.008, .03, .012, -w * .33 + i * w * .11, h * 1.005, 0, '#c8443a')), box(w * .62, h * .4, .006, 0, h * .52, d * .5 + .004, lab), box(w * .4, h * .05, .008, 0, h * .43, d * .5 + .006, '#ffffff')]; };
function RoundBox(w, h, d) { const g = new THREE.BoxGeometry(w, h, d, 5, 6, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2), z = p.getZ(i) / (d / 2); const k = 1 - .16 * y * y * y * y, m = 1 - .12 * x * x; p.setXYZ(i, x * w / 2 * k * (1 + .03 * Math.sin(y * 7 + z * 3)), (y + 1) * h / 2, z * d / 2 * m * (1 - .3 * Math.pow(Math.abs(y), 6)) * (1 + .05 * Math.sin(x * 5 + y * 4))); } g.computeVertexNormals(); return g; }
const SACKTX = { UREA: '#2a7ac0', BERAS: '#2a8a4a', GABAH: '#c08a2a' };
const LABTX = Object.fromEntries(Object.entries(SACKTX).map(([k, col]) => [k, ctex(400, 300, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(18, 18, w - 36, h - 36); ctr(c, k === 'UREA' ? 'PUPUK' : k, w / 2, k === 'UREA' ? 105 : 125, 104, col, 340); if (k === 'UREA') ctr(c, 'UREA', w / 2, 210, 84, '#1d2330', 340); else { c.fillStyle = col; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(110 + i * 45, 215, 9, 26, .35 * (i - 2), 0, TAU); c.fill(); } } })]));
function sack(kind, par = scene, w = .42, h = .62, d = .22) { const g = grp(par), hex = kind === 'BERAS' ? '#f4f0e2' : kind === 'UREA' ? '#eef2f4' : '#d8bc80'; g.add(merged(sackGeo(w, h, d, hex, SACKTX[kind]).slice(0, 9))); const p = plane(w * .72, w * .54, new THREE.MeshStandardMaterial({ map: LABTX[kind].tex, roughness: .8 })); p.position.set(0, h * .52, d * .5 * 1.06 + .006); g.add(p); return g; }
const PSACK = sack('UREA');            // the farmer's own bag of fertiliser
// the graphics card: shroud with angular plates, three fans, fin stack, backplate, bracket with ports, gold edge connector, teal light bar
const FANS = [], GPUL = new THREE.MeshBasicMaterial({ color: '#4af0d0', toneMapped: false });
function gpuCard(par = scene) { const g = grp(par), L = .62, Hh = .26, D = .1; g.fans = [];
  const P_ = [rbox(L, Hh, .012, 0, 0, -D / 2, '#23262d', .3), ...Array.from({ length: 34 }, (_, i) => box(.005, Hh * .9, D * .62, -L / 2 + .02 + i * (L - .04) / 33, 0, -.008, '#b8bec6')), ...[.07, 0, -.07].map(y => cyl(.008, .008, L * .92, 0, 0, 0, '#c87a4a', 8).rotateZ(Math.PI / 2).translate(0, y, -.012)),
    box(L, .02, D * .75, 0, Hh / 2 - .01, 0, '#2e323b'), box(L, .02, D * .75, 0, -Hh / 2 + .01, 0, '#2e323b'), box(.02, Hh + .05, D + .03, -L / 2 - .01, 0, 0, '#c4c9d0'), ...[-.07, -.02, .03, .08].map(y => box(.024, .035, .02, -L / 2 - .012, y, .01, '#111')), box(.2, .025, .008, -.08, -Hh / 2 - .012, -D / 2 + .006, '#e0b040'), ...Array.from({ length: 12 }, (_, i) => box(.003, .024, .01, -.17 + i * .016, -Hh / 2 - .012, -D / 2 + .006, '#23262d')), rbox(.07, .03, .03, .17, Hh / 2 + .01, -.02, '#111318', .2)];
  const F = D / 2 + .004; for (let i = 0; i < 3; i++) { const x = (i - 1) * .2; P_.push(tor(.094, .012, x, 0, F, '#3a3f4a', 0, 28), tor(.02, .004, x, 0, F + .012, '#8a90a0', 0, 14)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P_.push(paint(new THREE.CylinderGeometry(.03, .038, .02, 3).rotateX(Math.PI / 2).rotateZ(Math.atan2(-b, -a) + Math.PI / 2).translate(x + a * .084, b * .09, F - .004), '#2e323b')); }
  P_.push(paint(new THREE.BoxGeometry(L * .98, .016, .02).translate(0, Hh / 2 - .006, F), '#4a505e'), paint(new THREE.BoxGeometry(L * .98, .016, .02).translate(0, -Hh / 2 + .006, F), '#4a505e'));
  g.add(merged(P_, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .45, metalness: .35 })));
  for (let i = 0; i < 3; i++) { const f = grp(g); f.position.set((i - 1) * .2, 0, F - .002); f.add(merged([cyl(.022, .022, .018, 0, 0, 0, '#15171c', 14).rotateX(Math.PI / 2), ...Array.from({ length: 9 }, (_, k) => paint(new THREE.BoxGeometry(.026, .068, .003).rotateY(.6).translate(0, .053, 0).rotateZ(k * TAU / 9), '#5a6070'))])); g.fans.push(f); FANS.push(f); }
  const lb = mesh(new THREE.BoxGeometry(L * .6, .008, .012), GPUL, false); lb.position.set(0, Hh / 2 + .002, .02); g.add(lb); return g; }
const GPU = gpuCard();
// server rack with blades and status lights; hologram material
const LEDM = [0, 1, 2].map(i => new THREE.MeshBasicMaterial({ color: ['#4af0a0', '#4ac8f0', '#f0c040'][i], toneMapped: false }));
function rack(par, x, z, ry = 0, h = 2.0) { const g = grp(par); g.position.set(x, 0, z); g.rotation.y = ry; const P_ = [rbox(.7, h, .75, 0, h / 2, 0, '#191c24', .04), box(.6, h - .14, .02, 0, h / 2, .37, '#0e1016')], n = Math.floor((h - .25) / .13), Ld = [[], [], []];
  for (let i = 0; i < n; i++) { const y = .16 + i * .13; P_.push(rbox(.57, .11, .03, 0, y, .385, i % 4 === 3 ? '#3a404e' : '#2a2e38', .15)); for (let k = 0; k < 6; k++) P_.push(box(.05, .07, .006, -.23 + k * .062, y, .402, '#15171d')); for (const s of [-1, 1]) P_.push(box(.012, .08, .03, s * .27, y, .4, '#8a90a0')); for (let k = 0; k < 4; k++) Ld[Math.floor(hash(i * 5 + k, x + z) * 3)].push(box(.014, .014, .008, .16 + k * .026, y + .02, .403, '#fff')); }
  g.add(merged(P_)); g.leds = Ld.map((l, i) => l.length ? mesh(mergeGeometries(l), LEDM[i], false) : null); g.leds.forEach(l => l && g.add(l)); return g; }
const HOLO = (tx, o = .92) => new THREE.MeshBasicMaterial({ map: tx.tex, transparent: true, opacity: o, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
// clipboard + pencil, ledger, calculator, money envelope, steam puffs
const CLIP = grp(); CLIP.add(merged([rbox(.22, .3, .012, 0, 0, 0, '#8a5a34', .3), box(.195, .26, .004, 0, -.01, .008, '#fbfaf4'), rbox(.09, .03, .02, 0, .135, .01, '#b8bec6', .3), ...[0, 1, 2, 3, 4].map(i => box(.14 - .02 * (i % 2), .006, .002, 0, .07 - i * .035, .011, '#6a7a9a'))]));
const PEN = grp(); PEN.add(merged([cyl(.005, .005, .13, 0, 0, 0, '#e8b030', 6), paint(new THREE.ConeGeometry(.005, .018, 6).rotateX(Math.PI).translate(0, -.074, 0), '#2a2a2e')]));
const CALC = grp(); CALC.add(merged([rbox(.1, .16, .02, 0, 0, 0, '#2a2d34', .2), box(.08, .03, .004, 0, .05, .011, '#b8d8a8'), ...Array.from({ length: 12 }, (_, i) => box(.018, .014, .006, -.028 + (i % 3) * .028, .018 - Math.floor(i / 3) * .024, .012, i === 11 ? '#e8743a' : '#e4e8ec'))]));
const ENV = VIL.map(() => { const g = grp(); g.add(merged([rbox(.2, .12, .012, 0, 0, 0, '#f4ead0', .2), tube([V(-.1, .06, .008), V(0, -.01, .009), V(.1, .06, .008)], .003, '#c8b48a', 6, 4), cyl(.016, .016, .004, 0, .0, .01, '#c8302a', 12).rotateX(0), ...[0, 1, 2].map(i => box(.16 - .01 * i, .03, .003, 0, .068 + .01 * i, -.002 + .003 * i, ['#5aa0c8', '#c86a7a', '#6aa86a'][i]))])); return g; });
const STEAM = Array.from({ length: 16 }, () => { const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .2, depthWrite: false })); scene.add(m); return m; });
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
const LAMPG = [];

// —————————————————— DS (x 0): the village and the co-op ——————————————————
const DS = set('ds'); const DT = grp(DS), DF = grp(DS);     // traditional / futuristic dressing
const SIGNT = ctex(1500, 260, (c, w, h) => { c.fillStyle = '#f4ecd6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a7a4a'; c.lineWidth = 18; c.strokeRect(12, 12, w - 24, h - 24); ctr(c, 'KOPERASI DESA', w * .56, h / 2 + 10, 146, '#1f5a38', 1080); c.save(); c.translate(150, h / 2); c.fillStyle = '#d8a030'; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { c.save(); c.scale(s, 1); c.translate(34 + 16 * Math.sin(i * .5), 62 - i * 24); c.rotate(.5); c.beginPath(); c.ellipse(0, 0, 9, 20, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = '#2a7a4a'; c.fillRect(-4, -72, 8, 148); c.restore(); });
const SIGNF = ctex(1500, 260, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#06141c'); gr.addColorStop(1, '#0c2430'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = '#4af0d0'; c.lineWidth = 8; c.strokeRect(12, 12, w - 24, h - 24); c.shadowColor = '#4af0d0'; c.shadowBlur = 26; ctr(c, 'KOPERASI DESA', w * .5, h / 2 + 10, 150, '#d8fff6', 1160); c.shadowBlur = 0; c.fillStyle = '#4af0d0'; for (let i = 0; i < 9; i++) { c.fillRect(30, 40 + i * 21, 50 * hash(i, 1) + 14, 6); c.fillRect(w - 94, 40 + i * 21, 50 * hash(i, 2) + 14, 6); } });
const ADTX = ctex(900, 1200, (c, w, h, k) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a2c38'); gr.addColorStop(1, '#0c4a4c'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(74,240,208,.25)'; c.lineWidth = 3; for (let i = 0; i < 15; i++) { c.beginPath(); c.moveTo(0, i * 86); c.lineTo(w, i * 86); c.moveTo(i * 70, 0); c.lineTo(i * 70, h); c.stroke(); } if (k === 'on') { ctr(c, 'MAU', w / 2, 190, 230, '#ffffff', 800); ctr(c, 'GPU?', w / 2, 1000, 290, '#ffd45a', 800); } else { c.fillStyle = 'rgba(74,240,208,.8)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w / 2 - 90 + i * 90, 600, 24, 0, TAU); c.fill(); } } });
{ const Gd = [box(70, .1, 26, 0, -.06, 3, '#b09468'), ...Array.from({ length: 70 }, (_, i) => paint(new THREE.CylinderGeometry(.25 + .7 * hash(i, 3), .3 + .7 * hash(i, 3), .006, 7).scale(1.5, 1, .8).rotateY(i).translate((hash(i, 1) - .5) * 30, .0 + .0007 * (i % 7), hash(i, 2) * 16 - 3), ['#a88c60', '#b89c70', '#9c8258'][i % 3])), ...Array.from({ length: 110 }, (_, i) => { const x = (hash(i, 5) - .5) * 34, z = hash(i, 6) * 18 - 5; return Math.abs(x) < 5.5 && z < 10 ? box(.001, .001, .001, 0, -1, 0, '#000') : paint(new THREE.ConeGeometry(.12, .22 + .2 * hash(i, 7), 4).translate(x, .1, z), i % 2 ? '#6a9a4a' : '#7cae54'); }),
    box(2.2, .03, 9, 0, .0, .8, '#c4b8a0'), ...Array.from({ length: 40 }, (_, i) => rbox(.5, .035, .42, -.8 + (i % 4) * .54, .006, 4.9 - Math.floor(i / 4) * .9, i % 3 ? '#cfc4ae' : '#b8ac94', .3)), box(120, .08, 40, 0, -.1, -32, '#7aa858')];
  DS.add(merged(Gd));
  // building: plinth, walls, wainscot, windows with shutters, wide open doorway, veranda posts, tiled roof, gutter
  const cx = 0, cz = -6.2, P_ = [box(9.6, .3, 6.6, cx, .15, cz + .6, '#b8b0a0'), box(3, .15, .5, 0, .07, -2.45, '#a8a090'), box(3.3, 3, .18, -2.95, 1.8, -4, '#f2e8cf'), box(3.3, 3, .18, 2.95, 1.8, -4, '#f2e8cf'), box(2.7, .6, .18, 0, 3.0, -4, '#f2e8cf'), box(.18, 3, 4.6, -4.5, 1.8, -6.2, '#e6dabc'), box(.18, 3, 4.6, 4.5, 1.8, -6.2, '#e6dabc'), box(9, 3, .15, 0, 1.8, -8.5, '#d8ccb0'), box(9, .1, 4.6, 0, 3.32, -6.2, '#d8ccb0'), box(9, .05, 4.6, 0, .31, -6.2, '#a88a6a')];
  for (const s of [-1, 1]) { P_.push(box(3.32, .85, .2, s * 2.95, .72, -4, '#3f8a5a'), box(3.34, .06, .22, s * 2.95, 1.17, -4, '#f0d890'), box(1.7, 1.2, .06, s * 3.0, 2.05, -3.9, '#5a4a3a'), box(1.55, 1.05, .07, s * 3.0, 2.05, -3.89, '#ffe6a8'), box(.05, 1.1, .1, s * 3.0, 2.05, -3.88, '#5a3a26'), box(1.6, .05, .1, s * 3.0, 2.05, -3.88, '#5a3a26'), box(1.9, .08, .2, s * 3.0, 1.42, -3.85, '#6a4630')); for (const q of [-1, 1]) P_.push(...Array.from({ length: 9 }, (_, i) => box(.36, .09, .03, s * 3.0 + q * 1.1, 1.6 + i * .115, -3.86, i % 2 ? '#3f8a5a' : '#357a4e'))); P_.push(box(.12, 2.5, .24, s * 1.32, 1.55, -4, '#5a3a26')); }
  P_.push(box(2.76, .14, .24, 0, 2.76, -4, '#5a3a26')); for (const x of [-4.5, -1.7, 1.7, 4.5]) P_.push(box(.2, .3, .2, x, .42, -2.55, '#b0a890'), box(.13, 2.7, .13, x, 1.7, -2.55, '#6a4630'), bar(V(x, 2.6, -2.55), V(x + (x > 0 ? -.45 : .45), 3.05, -2.55), .035, '#6a4630')); P_.push(box(9.5, .14, .14, 0, 3.1, -2.55, '#6a4630'));
  P_.push(...tileRoof(0, 3.25, -5.6, 10.4, 7.2, 1.75, '#c4603a'), gable(-4.5, 3.25, -5.6, 6.8, 1.6, '#e6dabc'), gable(4.5, 3.25, -5.6, 6.8, 1.6, '#e6dabc'), box(10.5, .16, .05, 0, 3.22, -2.03, '#f0e6cc')); DS.add(merged(P_));
  const sb = merged([rbox(5.0, .98, .08, 0, 0, 0, '#5a3a26', .1), ...[-1, 1].map(s => cyl(.015, .015, .5, s * 2.1, .7, 0, '#3a3a3e', 6))]); const SB = DS.sign = grp(DS); SB.position.set(0, 3.55, -1.9); const st = plane(4.85, .84, new THREE.MeshStandardMaterial({ map: SIGNT.tex, roughness: .7 })); st.position.z = .046; const sf = plane(4.85, .84, new THREE.MeshBasicMaterial({ map: SIGNF.tex, toneMapped: false })); sf.position.z = .047; SB.add(sb, st, sf); DS.st = st; DS.sf = sf;
  // traditional porch: sacks, bench, bicycle, scale, bunting
  const Tp = [box(1.5, .06, .4, -3.1, .75, -3.0, '#9a6a40'), ...[-3.7, -2.5].flatMap(x => [box(.07, .45, .34, x, .52, -3.0, '#7a5230')]), lathe([[0, 0], [.16, 0], [.19, .5], [.17, .52], [0, .52]], 14, '#8a9aa8').translate(-4.1, .3, -2.9), lathe([[0, 0], [.13, 0], [.16, .3], [.18, .32], [0, .32]], 12, '#b8683a').translate(4.2, .3, -2.2), ...banana(5.8, -3.4, 1.2)];
  DT.add(merged(Tp)); for (let i = 0; i < 5; i++) { const s = sack(i % 2 ? 'BERAS' : 'UREA', DT); s.position.set(2.35 + (i % 3) * .5, i > 2 ? .92 : .3, -3.2 + .06 * (i % 2)); s.rotation.y = (hash(i, 3) - .5) * .4; }
  // futuristic takeover: racks on the porch, light strips, drone, dish, giant ad screen, cable bundles
  DF.r = [rack(DF, -3.6, -3.1, .1, 2.1), rack(DF, -2.75, -3.15, .05, 2.1), rack(DF, 3.7, -3.1, -.1, 2.1), rack(DF, 2.85, -3.15, -.05, 2.1)]; DF.r.forEach(r => { r.position.y = .3; });
  DF.add(merged([box(2.66, 2.5, .05, 0, 1.55, -5.4, '#0c1a24')])); DF.r.push(rack(DF, -.75, -5.0, 0, 2.1), rack(DF, 0, -5.0, 0, 2.1), rack(DF, .75, -5.0, 0, 2.1)); DF.r.slice(4).forEach(r => { r.position.y = .33; });
  { const S = [box(3.4, 2.7, .05, 0, 1.6, -6.2, '#8a7a60')]; for (let r = 0; r < 4; r++) { S.push(box(3.2, .05, .4, 0, .75 + r * .52, -5.95, '#7a5230')); for (let i = 0; i < 19; i++) S.push((i + r) % 3 ? cyl(.06, .06, .26, -1.45 + i * .16, .91 + r * .52, -5.88, ['#f0c040', '#d8443a', '#f4f0e4', '#4a9a5a'][(i >> 2) % 4], 9) : rbox(.12, .28, .12, -1.45 + i * .16, .92 + r * .52, -5.88, ['#e8743a', '#3a7ac0', '#f8f6f0'][i % 3], .2)); } S.push(rbox(2.5, .07, .6, 0, 1.2, -5.0, '#b8844e', .2), box(2.4, .9, .06, 0, .75, -4.75, '#9a6a40')); DT.add(merged(S)); }
  const strip = mesh(mergeGeometries([box(9.6, .05, .05, 0, 3.14, -2.46, '#fff'), ...[-4.5, -1.7, 1.7, 4.5].map(x => box(.04, 2.6, .03, x, 1.7, -2.47, '#fff')), box(9.7, .04, .04, 0, .29, -2.35, '#fff'), box(10.5, .05, .05, 0, 3.3, -1.98, '#fff')]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#4af0d0').multiplyScalar(1.5), toneMapped: false }), false); DF.add(strip);
  DF.add(merged([lathe([[0, 0], [.35, .05], [.62, .2], [.72, .34], [.7, .35], [.6, .23], [0, .04]], 20, '#e8ecf0').rotateX(1.0).rotateY(.5).translate(3.2, 4.9, -4.2), bar(V(3.2, 4.2, -4.4), V(3.2, 4.95, -4.2), .05, '#8a9098'), bar(V(3.2, 4.95, -4.2), V(3.45, 5.3, -3.75), .015, '#8a9098'), ...[0, 1, 2, 3].map(i => tube([V(-3.6 + i * .3, .34, -2.7), V(-2 + i * .4, .05 + .02 * i, -1.9), V(-.6 + i * .5, .04, -2.1 + .15 * i), V(2.9 + i * .1, .34, -2.7)], .025, ['#22242c', '#c84a3a', '#22242c', '#e0b040'][i], 24, 5)), bar(V(-1.6, 5.0, -5), V(-1.6, 6.8, -5), .03, '#8a9098'), ...[0, 1, 2].map(i => bar(V(-2, 5.9 + i * .3, -5), V(-1.2, 5.9 + i * .3, -5), .014, '#8a9098'))]));
  const AD = DF.ad = grp(DF); AD.position.set(-1.05, 0, -.6); const ap = plane(1.65, 2.2, new THREE.MeshBasicMaterial({ map: ADTX.tex, toneMapped: false })); ap.position.set(0, 1.75, .06); AD.add(ap, merged([rbox(1.8, 2.36, .1, 0, 1.75, 0, '#15171d', .2), box(.9, .5, .08, 0, .32, 0, '#2a2d36'), rbox(1.4, .07, .6, 0, .06, 0, '#22252d', .3)])); AD.gpu = gpuCard(AD); AD.gpu.position.set(0, 1.62, .3); AD.gpu.scale.setScalar(1.75);
  // trees, houses, fence, fields and mountains
  const Q = [...palm(-7.6, -5.5, 6.6), ...palm(7.8, -7.5, 7.6, 1.1), ...palm(-10.5, -9, 8, 1.1), ...banana(-6.3, -3.2, 1.3), ...banana(7.0, -4.2, 1.1), ...mountains(0, -88, 7, 3, ['#7a9ab0', '#86a6b8', '#7090a8'], 26), ...mountains(8, -64, 7, 5, ['#6a9a72', '#5f8f6a', '#74a47a'], 12)];
  for (const [x, z, c, r] of [[-13, -8, '#d8c8a8', '#a85a3a'], [13, -9, '#b8c8c0', '#9a4a34'], [15.5, -2, '#e0c8a0', '#b0623c'], [-15.5, -1, '#c8b8c0', '#a05038']]) Q.push(box(5, 2.6, 4, x, 1.3, z, c), box(5.02, .6, 4.02, x, .3, z, shade(c, .7)), ext([[-2.6, 0], [0, 1.6], [2.6, 0]], 5.8, r, .05).translate(x, 2.55, z), box(1, 2, .08, x - 1, 1, z + 2.02, '#6a4630'), box(1.3, 1, .08, x + 1, 1.6, z + 2.02, '#ffe0a0'), box(1.4, .06, .12, x + 1, 1.6, z + 2.04, '#f4f0e4'));
  for (let i = 0; i < 26; i++) { const x = (i < 13 ? -5.6 - i * .42 : 5.6 + (i - 13) * .42); Q.push(box(.06, .9, .03, x, .45, -1.9, '#c8a878'), box(.42, .05, .025, x, .3 + (i % 2) * .4, -1.9, '#b89868')); } DS.add(merged(Q));
  paddies(DS, -21, -14, 7, 4, 7, 6, 2, .52, .3);
  // red-and-white bunting between the veranda and two poles
  const Bn = []; for (const s of [-1, 1]) { const a = V(s * 4.6, 3.1, -2.4), b = V(s * 6.2, 3.7, 2.6), pt = k => a.clone().lerp(b, k).add(V(0, -.55 * Math.sin(Math.PI * k), 0)); Bn.push(tube([0, .25, .5, .75, 1].map(pt), .01, '#e8e4d8', 16, 4), cyl(.045, .06, 3.8, s * 6.2, 1.9, 2.6, '#9a7a4a', 7)); for (let i = 1; i < 14; i++) { const p = pt(i / 14); Bn.push(paint(new THREE.CylinderGeometry(.13, .13, .012, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(.8, 1.1, 1).rotateY(s * 1.25).translate(p.x, p.y - .13, p.z), i % 2 ? '#d8322e' : '#f8f6ee')); } } DS.add(merged(Bn)); }
// harvest truck (generic yellow light truck with a wooden bed), cab toward +z
const TRUCK = grp(DS); { const Y = '#f0b429', P_ = [ext([[.75, .55], [.72, 1.25], [1.0, 1.95], [2.0, 1.98], [2.32, 1.32], [2.42, 1.2], [2.44, .55]], 1.72, Y, .06), box(1.74, .12, .06, 0, .62, 2.46, '#e8e4da'), rbox(1.8, .2, .14, 0, .5, 2.46, '#3a3d46', .3), box(1.1, .3, .03, 0, .95, 2.45, '#2a2d34'), ...[0, 1, 2].map(i => box(1.06, .02, .035, 0, .87 + i * .08, 2.46, '#b8bec6')), ...[-1, 1].flatMap(s => [cyl(.12, .12, .05, 0, 0, 0, '#fff6d8', 14).rotateX(Math.PI / 2).translate(s * .68, .95, 2.45), box(.1, .08, .03, s * .68, .76, 2.46, '#ff9a2a'), box(.02, .42, .62, s * .872, 1.58, 1.55, '#1c2a36'), box(.02, .04, .14, s * .875, 1.22, 1.15, '#2a2d34'), box(.14, .2, .05, s * 1.0, 1.55, 2.15, '#2a2d34'), bar(V(s * .86, 1.5, 2.15), V(s * 1.0, 1.5, 2.15), .012, '#2a2d34'), box(1.72 * .0 + .1, .06, 4.4, s * .42, .52, .1, '#2a2d34')]), box(1.45, .5, .02, 0, 0, 0, '#1c2a36').rotateX(-.33).translate(0, 1.62, 2.18),
    box(1.9, .1, 2.9, 0, .78, -.85, '#8a5a34'), ...[-1, 1].flatMap(s => [0, 1, 2].map(i => box(.05, .17, 2.9, s * .95, .95 + i * .2, -.85, i % 2 ? '#3a7ac0' : '#c8443a'))), ...[-1, 1].flatMap(s => [-2.2, -1.3, -.4, .5].map(z => box(.06, .75, .07, s * .985, 1.1, z, '#6a4224'))), ...[0, 1, 2].map(i => box(1.9, .17, .05, 0, .95 + i * .2, .58, i % 2 ? '#3a7ac0' : '#c8443a')), ...[[-.8, 1.6], [.8, 1.6], [-.8, -1.3], [.8, -1.3]].flatMap(([x, z]) => [cyl(.38, .38, .24, 0, 0, 0, '#1a1b20', 18).rotateZ(Math.PI / 2).translate(x, .38, z), cyl(.2, .2, .25, 0, 0, 0, '#d8dce0', 10).rotateZ(Math.PI / 2).translate(x, .38, z), ...[0, 1, 2, 3, 4].map(k => cyl(.025, .025, .27, 0, Math.cos(k * TAU / 5) * .12, Math.sin(k * TAU / 5) * .12, '#5a6068', 5).rotateZ(0).translate(x, .38, z))])]; TRUCK.add(merged(P_)); for (let i = 0; i < 9; i++) { const s = sack('GABAH', TRUCK, .5, .62, .3); s.rotation.set(-Math.PI / 2, 0, (i % 3 - 1) * .05); s.position.set((i % 3 - 1) * .56, .98 + Math.floor(i / 6) * .28, -.35 - Math.floor((i % 6) / 3) * .72); } }
const HSACK = Array.from({ length: 4 }, () => sack('GABAH'));

// —————————————————— IN (x 60): inside the co-op ——————————————————
const IN = set('in'); IN.position.x = 60; const IT = grp(IN), IFU = grp(IN);
const DASHTX = ctex(1200, 1500, (c, w, h, k) => { const lost = k === 'lost' || k === 'lost2'; c.fillStyle = '#0b1c26'; c.fillRect(0, 0, w, h); c.fillStyle = '#12303c'; c.fillRect(0, 0, w, 210); ctr(c, 'STOK GUDANG', w / 2, 112, 128, '#d8fff6', 1000); [['BERAS', lost ? '39' : '40', '#5ad08a', .8], ['MINYAK', '25', '#ffc04a', .5], ['PUPUK', '60', '#5ab4f0', .95]].forEach(([n, v, col, q], i) => { const y = 300 + i * 390, red = lost && i === 0; c.fillStyle = red ? (k === 'lost' ? '#7a1420' : '#b01c2c') : '#143540'; c.beginPath(); c.roundRect(60, y, w - 120, 330, 30); c.fill(); c.font = '600 120px "Josefin Sans"'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.fillText(n, 120, y + 110); c.textAlign = 'right'; c.font = '600 170px "Josefin Sans"'; c.fillText(v, w - 120, y + 115); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.roundRect(120, y + 220, w - 240, 54, 27); c.fill(); c.fillStyle = red ? '#ff8a8a' : col; c.beginPath(); c.roundRect(120, y + 220, (w - 240) * q, 54, 27); c.fill(); }); });
const GRAFTX = ctex(1600, 1100, (c, w, h, k) => { const p = +k || 0; c.fillStyle = 'rgba(6,26,36,.92)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,240,210,.22)'; c.lineWidth = 3; for (let i = 0; i < 17; i++) { c.beginPath(); c.moveTo(i * 100, 0); c.lineTo(i * 100, h); c.moveTo(0, i * 100); c.lineTo(w, i * 100); c.stroke(); }
  c.lineWidth = 16; c.strokeStyle = '#5af0c8'; c.beginPath(); for (let i = 0; i <= 60 * p; i++) { const x = 90 + i * 15, y = 900 - 12 * i * (.5 + i / 60) * .62 - 40 * Math.sin(i * .5); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); for (let i = 0; i < 8; i++) { const hh = (120 + 70 * i) * Math.min(1, p * 1.6 - i * .08); if (hh > 0) { c.fillStyle = i % 2 ? '#ffc84a' : '#4ab0f0'; c.fillRect(110 + i * 110, 1000 - hh * .55, 64, hh * .55); } }
  c.save(); c.translate(1270, 330); const a = [.35, .25, .22, .18], cl = ['#5af0c8', '#ffc84a', '#4ab0f0', '#f07aa0']; let s = -1.57 + p * 2; a.forEach((q, i) => { c.fillStyle = cl[i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 220, s, s + q * TAU * p); c.fill(); s += q * TAU * p; }); c.fillStyle = 'rgba(6,26,36,1)'; c.beginPath(); c.arc(0, 0, 110, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = '#9ad84a'; c.lineWidth = 14; for (let i = 0; i < 5; i++) { const x = 1110 + i * 80, hh = 260 * Math.min(1, p * 1.4); c.beginPath(); c.moveTo(x, 1000); c.quadraticCurveTo(x, 1000 - hh * .6, x + 24, 1000 - hh); c.stroke(); c.fillStyle = '#e8c84a'; for (let j = 0; j < 5; j++) { c.beginPath(); c.ellipse(x + 26 + (j % 2 ? 14 : -10), 1000 - hh + j * 20, 8, 17, .5, 0, TAU); c.fill(); } } });
const KIOTX = ctex(700, 900, (c, w, h, k) => { const [st, q] = String(k).split(':'), bad = st === 'bad', ok = st === 'ok'; c.fillStyle = bad ? '#5a0f18' : ok ? '#0c4a30' : '#08222e'; c.fillRect(0, 0, w, h); c.strokeStyle = bad ? '#ff6a6a' : ok ? '#6af0a0' : '#5ad8f0'; c.lineWidth = 16; const fr = [[80, 90, 1, 1], [w - 80, 90, -1, 1], [80, 640, 1, -1], [w - 80, 640, -1, -1]]; for (const [x, y, a, b] of fr) { c.beginPath(); c.moveTo(x + a * 110, y); c.lineTo(x, y); c.lineTo(x, y + b * 110); c.stroke(); }
  if (ok) { c.fillStyle = '#f0e6d6'; c.beginPath(); c.ellipse(w / 2, 400, 95, 160, 0, 0, TAU); c.fill(); c.fillStyle = '#8a5a34'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * 140, 330, 80, 32, s * .3, 0, TAU); c.fill(); } c.strokeStyle = '#6a5a48'; c.lineWidth = 26; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(w / 2 + s * 40, 260); c.quadraticCurveTo(w / 2 + s * 60, 150, w / 2 + s * 130, 130); c.stroke(); } c.fillStyle = '#15100e'; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 52, 370, 17, 0, TAU); c.fill(); } }
  else { c.fillStyle = '#a9714a'; c.beginPath(); c.ellipse(w / 2, 440, 115, 145, 0, 0, TAU); c.fill(); c.fillStyle = '#d8b472'; c.beginPath(); c.moveTo(w / 2, 170); c.lineTo(w / 2 + 230, 350); c.lineTo(w / 2 - 230, 350); c.fill(); c.fillStyle = '#15100e'; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 46, 430, 14, 0, TAU); c.fill(); } }
  if (bad || ok) { c.strokeStyle = '#ffffff'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); if (bad) { c.moveTo(w / 2 - 55, 710); c.lineTo(w / 2 + 55, 820); c.moveTo(w / 2 + 55, 710); c.lineTo(w / 2 - 55, 820); } else { c.moveTo(w / 2 - 75, 765); c.lineTo(w / 2 - 15, 825); c.lineTo(w / 2 + 85, 705); } c.stroke(); c.lineCap = 'butt'; } else { c.fillStyle = '#5ad8f0'; c.fillRect(60, 110 + 500 * (+q || 0), w - 120, 12); for (let i = 0; i < 12; i++) if (i < 12 * (+q || 0)) c.fillRect(90 + i * 44, 740, 32, 60); } });
const LOADTX = ctex(1100, 640, (c, w, h, k) => { c.fillStyle = '#08222e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5af0d0'; c.lineWidth = 10; c.strokeRect(20, 20, w - 40, h - 40); ctr(c, 'TRAINING AI', w / 2, 170, 150, '#d8fff6', 940); c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.roundRect(90, 300, w - 180, 90, 45); c.fill(); c.fillStyle = '#5af0d0'; c.beginPath(); c.roundRect(90, 300, 100 + 16 * +(k || 0), 90, 45); c.fill(); ctr(c, `${k === 'init' ? 1 : k || 1}%`, w / 2, 515, 170, '#ffd45a', 500); });
const HARGATX = ctex(1300, 900, (c, w, h) => { c.fillStyle = '#27513f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.025)'; c.fillRect(hash(i, 1) * w, hash(i, 2) * h, 300 * hash(i, 3), 14); } ctr(c, 'HARGA PUPUK', w / 2, 170, 150, '#ffe49a', 1120); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 8; c.beginPath(); c.moveTo(130, 275); c.lineTo(w - 130, 270); c.stroke(); ctr(c, 'SAMA', w / 2, 450, 250, '#ffffff', 1100); ctr(c, 'BUAT SEMUA', w / 2, 700, 160, '#ffffff', 1100); });
{ IN.add(merged([box(8.4, .02, 8.4, 0, -.04, 0, '#7a5a3a')])); IN.add(merged(room(0, 8.4, 8, '#efe4c8', '#e6d9ba', ['#b08a60', '#a47e56', '#b8926a', '#9c7650'])));
  // traditional shop: timber shelves of rice sacks, oil, sugar, tins and jars; counter with a hanging scale; calendar
  const P_ = []; const shelfW = (x, z, w, rows, seed) => { P_.push(box(.07, 2.35, .42, x - w / 2, 1.18, z, '#7a5230'), box(.07, 2.35, .42, x + w / 2, 1.18, z, '#7a5230')); for (let r = 0; r < rows; r++) { const y = .28 + r * .58; P_.push(box(w, .05, .42, x, y, z, '#9a6a40')); let xx = x - w / 2 + .14, i = 0; while (xx < x + w / 2 - .12) { const k = (r * 2 + Math.floor(i / 4) + seed) % 5, Y = y + .025;
      if (k === 0) P_.push(lathe([[0, 0], [.055, 0], [.06, .03], [.058, .2], [.024, .26], [.024, .3], [0, .3]], 10, '#f0c040').translate(xx, Y, z + .06), cyl(.028, .028, .03, xx, Y + .315, z + .06, '#d8322e', 8), box(.07, .09, .004, xx, Y + .11, z + .122, '#fff4d0'));
      else if (k === 1) P_.push(rbox(.11, .2, .12, xx, Y + .1, z + .06, '#f8f6f0', .25), box(.09, .08, .004, xx, Y + .1, z + .123, '#e85a7a')); else if (k === 2) P_.push(cyl(.05, .05, .13, xx, Y + .065, z + .08, ['#3a7ac0', '#d8443a'][i % 2], 12), cyl(.052, .052, .01, xx, Y + .13, z + .08, '#d0d4d8', 12), cyl(.05, .05, .13, xx, Y + .205, z + .08, ['#d8443a', '#3a7ac0'][i % 2], 12)); else if (k === 3) P_.push(rbox(.12, .17, .1, xx, Y + .085, z + .07, ['#e8743a', '#4a9a5a', '#f0c84a'][i % 3], .1), box(.08, .06, .004, xx, Y + .1, z + .122, '#ffffff')); else P_.push(lathe([[0, 0], [.06, 0], [.065, .16], [.05, .19], [0, .19]], 10, '#cfe0e4').translate(xx, Y, z + .06), cyl(.052, .052, .04, xx, Y + .21, z + .06, '#c8302a', 10), cyl(.05, .05, .11, xx, Y + .07, z + .06, ['#a8683a', '#e8d8a0'][i % 2], 10)); xx += .15; i++; } } };
  shelfW(-2.6, -3.72, 2.5, 4, 0); shelfW(2.6, -3.72, 2.5, 4, 2); P_.push(rbox(4.4, .06, .8, 0, 1.02, -1.5, '#b8844e', .3), box(4.2, .98, .06, 0, .5, -1.15, '#9a6a40'), ...Array.from({ length: 12 }, (_, i) => box(.02, .94, .02, -2.0 + i * .364, .5, -1.115, '#7a5230')), box(4.2, .08, .05, 0, .06, -1.11, '#6a4224'), ...[-1, 1].map(s => box(.06, .98, .74, s * 2.1, .5, -1.5, '#8a5a34')));
  // old scale and cash box, sweets jar, ledger
  P_.push(rbox(.34, .1, .26, 1.2, 1.1, -1.5, '#3a7a5a', .3), cyl(.13, .13, .02, 1.2, 1.32, -1.5, '#d8dce0', 18), cyl(.02, .03, .16, 1.2, 1.23, -1.5, '#8a9098', 8), cyl(.09, .09, .03, 0, 0, 0, '#ffffff', 18).rotateX(Math.PI / 2).translate(1.2, 1.14, -1.365), box(.006, .07, .004, 1.2, 1.165, -1.345, '#c8302a'), rbox(.3, .14, .22, -1.4, 1.12, -1.5, '#5a6a7a', .1), box(.1, .02, .01, -1.4, 1.14, -1.385, '#c9a24a'), ...folder(.45, 1.05, -1.45, .3, '#3a5a8a', .04)); IT.add(merged(P_));
  for (let i = 0; i < 9; i++) { const s = sack(['BERAS', 'BERAS', 'UREA'][i % 3], IT, .48, .68, .28); s.position.set(-3.55 + (i % 3) * .5, Math.floor(i / 6) * .55, i < 3 ? -2.4 : i < 6 ? -1.8 : -2.1); s.rotation.y = .5 + (hash(i, 2) - .5) * .3; } for (let i = 0; i < 6; i++) { const s = sack(i % 2 ? 'UREA' : 'BERAS', IT, .48, .68, .28); s.position.set(3.5 - (i % 3) * .1, Math.floor(i / 4) * .6, -2.4 + (i % 4) * .55); s.rotation.y = -.7 + (hash(i, 5) - .5) * .3; }
  const HB = IT.board = grp(IT); HB.position.set(0, 2.45, -3.86); const hp_ = plane(2.1, 1.455, new THREE.MeshStandardMaterial({ map: HARGATX.tex, roughness: .9 })); hp_.position.z = .03; HB.face = hp_; HB.add(hp_, merged([rbox(2.24, 1.6, .05, 0, 0, 0, '#8a5a34', .2), box(1.4, .04, .07, 0, -.8, .04, '#6a4224'), box(.12, .03, .03, -.3, -.77, .06, '#ffffff'), box(.09, .03, .03, .1, -.77, .06, '#ffe08a')])); clockOn(IT, 3.0, 3.0, -3.9);
  // futuristic takeover
  const F = [box(8.4, 3.5, .06, 0, 1.75, -3.93, '#131a24'), ...[-1, 1].map(s => box(.06, 3.5, 8, s * 4.16, 1.75, 0, '#17202c')), box(8.4, .02, 8, 0, .012, 0, '#222b38'), ...Array.from({ length: 9 }, (_, i) => box(8.3, .006, .02, 0, .024, -3.6 + i * .9, '#3a4656')), ...Array.from({ length: 9 }, (_, i) => box(.02, .006, 8, -3.6 + i * .9, .024, 0, '#3a4656')), box(8.4, .06, 8, 0, 3.5, 0, '#10161e'),
    ext([[-.42, 0], [-.36, .98], [.44, 1.02], [.3, 0]], 3.4, '#e4e9ee', .04).translate(0, 0, -1.5), box(8.4, 3.5, .06, 0, 1.75, 3.96, '#17202c'), ...[-2.6, 0, 2.6].map(x => box(2.2, 2.3, .05, x, 1.8, 3.92, '#24303f')), rbox(3.6, .06, 1.0, 0, 1.04, -1.5, '#8fa0ac', .3), box(3.42, .1, .06, 0, .12, -1.13, '#2a3444')]; IFU.add(merged(F));
  const gl = mesh(mergeGeometries([...[-2.7, 0, 2.7].map(x => box(.06, .03, 7.6, x, 3.46, 0, '#fff')), box(3.4, .025, .02, 0, .92, -1.07, '#fff'), ...[-3.9, -1.3, 1.3, 3.9].map(x => box(.05, 3.2, .03, x, 1.7, 3.88, '#fff')), box(8, .04, .03, 0, 3.05, 3.88, '#fff'), box(8.2, .03, .03, 0, .06, -3.86, '#fff'), ...[-1, 1].map(s => box(.03, .03, 7.8, s * 4.1, .06, 0, '#fff')), ...[-2.2, 2.2].map(x => box(.04, 3.3, .03, x, 1.7, -3.88, '#fff'))]), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5af0e0').multiplyScalar(1.3), toneMapped: false }), false); IFU.add(gl);
  IFU.r = [-3.6, -2.8, 2.8, 3.6].map((x, i) => rack(IFU, x, -3.45, 0, 2.3)); IFU.r2 = [rack(IFU, -3.75, -1.9, 1.3, 2.3), rack(IFU, 3.75, -1.9, -1.3, 2.3)];
  const GS = IFU.graf = grp(IFU); GS.scale.setScalar(.66); GS.position.set(0, 2.42, -3.3); const gp = plane(3.9, 2.68, HOLO(GRAFTX, .96)); GS.add(gp, merged([box(4.0, .05, .05, 0, 1.37, 0, '#5a6a7a'), box(4.0, .05, .05, 0, -1.37, 0, '#5a6a7a')]));
  const KI = IFU.kios = grp(IFU); KI.position.set(.42, 0, -.15); KI.rotation.y = -.4; const kp = plane(.56, .72, new THREE.MeshBasicMaterial({ map: KIOTX.tex, toneMapped: false })); kp.position.set(0, 1.5, .045); KI.add(kp, merged([rbox(.66, .84, .07, 0, 1.49, 0, '#e8edf2', .3), cyl(.05, .07, 1.05, 0, .55, -.02, '#aab2bc', 12), cyl(.26, .3, .05, 0, .03, 0, '#3a4450', 20), sph(.02, 0, 1.885, .03, '#15171d')])); KI.face = kp;
  const LS = IFU.load = grp(IFU); LS.position.set(0, 2.1, -1.0); const lp_ = plane(1.7, .99, HOLO(LOADTX, .97)); LS.face = lp_; LS.add(lp_);
  const DB = IT.dash = grp(IT); DB.scale.setScalar(.8); DB.position.set(0, 1.68, .2); const dp = plane(1.36, 1.7, new THREE.MeshBasicMaterial({ map: DASHTX.tex, toneMapped: false })); dp.position.z = .035; DB.face = dp; DB.add(dp, merged([rbox(1.48, 1.84, .05, 0, 0, 0, '#22262f', .3), cyl(.035, .05, .9, 0, -1.2, -.02, '#8a9098', 10), cyl(.3, .34, .04, 0, -1.6, 0, '#3a4450', 20)])); }
const PLI = new THREE.PointLight('#5af0e0', 0, 9, 1.4); PLI.position.set(0, 2.6, -1.2); IFU.add(PLI); const SCANB = new THREE.Mesh(new THREE.PlaneGeometry(.5, .012), new THREE.MeshBasicMaterial({ color: '#7af4ff', transparent: true, opacity: .8, toneMapped: false, side: THREE.DoubleSide })); IN.add(SCANB);
const GRAIN = new THREE.InstancedMesh(paint(new THREE.SphereGeometry(.009, 5, 4).scale(.6, 1.5, .6), '#fbf4de'), VC, 260); IN.add(GRAIN); GRAIN.castShadow = false;

// —————————————————— CH (x 120): the chip whose traces become village roads ——————————————————
const CH = set('ch'); CH.position.x = 120; const CC = grp(CH), CV = grp(CH);
const NODES = { petani: V(-2.05, 0, -1.75), warung: V(2.0, 0, -1.95), pasar: V(1.95, 0, 1.75), gudang: V(-1.95, 0, 1.7) };
const ROUTES = Object.values(NODES).map((n, i) => { const c = V(Math.sign(n.x) * .45, .03, Math.sign(n.z) * .3); return [c, V(Math.sign(n.x) * 1.05, .03, c.z), V(Math.sign(n.x) * 1.05, .03, n.z * .72).add(V(0, 0, 0)), V(n.x * .72, .03, n.z), V(n.x * .86, .03, n.z)]; });
const routeAt = (R, k) => { const L = R.slice(1).map((p, i) => p.distanceTo(R[i])), tot = L.reduce((a, b) => a + b, 0); let d = k * tot; for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) return { p: R[i].clone().lerp(R[i + 1], clamp(d / L[i], 0, 1)), d: R[i + 1].clone().sub(R[i]).normalize() }; d -= L[i]; } };
const ROUTEM = new THREE.MeshBasicMaterial({ color: '#5af0d0', toneMapped: false }); const SEGS = ROUTES.map(R => Array.from({ length: 34 }, (_, i) => { const { p, d } = routeAt(R, (i + .5) / 34); const m = mesh(new THREE.BoxGeometry(.07, .025, .11), ROUTEM, false); m.position.copy(p); m.rotation.y = Math.atan2(d.x, d.z); CH.add(m); return m; }));
{ const G = [rbox(7.4, .12, 7.4, 0, -.08, 0, '#0f3a34', .3)]; for (let i = 0; i < 90; i++) { const x = (hash(i, 1) - .5) * 6.8, z = (hash(i, 2) - .5) * 6.8, h = hash(i, 3) > .5, l = .4 + 1.1 * hash(i, 4); G.push(box(h ? l : .022, .012, h ? .022 : l, x, -.014, z, '#1f6a58'), cyl(.03, .03, .014, x + (h ? l / 2 : 0), -.012, z + (h ? 0 : l / 2), '#d8b050', 8)); }
  for (let i = 0; i < 46; i++) { const x = (hash(i, 11) - .5) * 6.6, z = (hash(i, 12) - .5) * 6.6; if (Math.hypot(x, z) < 1.2) continue; const k = i % 4; if (k === 0) G.push(box(.14, .06, .08, x, .02, z, '#c8ccd4'), box(.08, .064, .084, x, .02, z, '#8a5a34')); else if (k === 1) G.push(cyl(.075, .075, .17, x, .07, z, '#2a3a5a', 12), cyl(.07, .07, .01, x, .157, z, '#c8d0d8', 12)); else if (k === 2) G.push(rbox(.26, .06, .2, x, .02, z, '#1a1c22', .2), ...[0, 1, 2, 3].flatMap(j => [-1, 1].map(s => box(.02, .02, .05, x - .09 + j * .06, .0, z + s * .115, '#c8ccd4')))); else G.push(rbox(.17, .1, .17, x, .04, z, '#4a4e58', .2)); }
  G.push(rbox(1.5, .1, 1.5, 0, .02, 0, '#2a6a52', .2), rbox(.98, .1, .98, 0, .1, 0, '#c8ced6', .15), rbox(.7, .05, .7, 0, .165, 0, '#e8ecf2', .3), ...Array.from({ length: 16 }, (_, i) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => box(a ? .12 : .035, .03, a ? .035 : .12, a * .81 + (b ? -.6 + i * .08 : 0), .01, b * .81 + (a ? -.6 + i * .08 : 0), '#e0b850'))).flat(), ...[[-.55, -.3], [-.55, .3], [.55, -.3], [.55, .3]].map(([x, z]) => rbox(.17, .07, .34, x * 1.14, .09, z, '#1a1c22', .2))); CC.add(merged(G, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .45, metalness: .25 })));
  const HT_ = ctex(256, 256, (c, w, h) => { c.fillStyle = '#e8ecf2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a7a6a'; c.lineWidth = 12; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(128, 210); c.quadraticCurveTo(128 + s * 10, 130, 128 + s * 60, 70); } c.moveTo(128, 210); c.lineTo(128, 50); c.stroke(); c.fillStyle = '#d8a030'; for (const [x, y] of [[128, 50], [68, 70], [188, 70], [100, 108], [156, 108]]) { c.beginPath(); c.ellipse(x, y, 11, 22, 0, 0, TAU); c.fill(); } }); const pl_ = plane(.62, .62, new THREE.MeshStandardMaterial({ map: HT_.tex, roughness: .4 })); pl_.rotation.x = -Math.PI / 2; pl_.position.y = .192; CC.add(pl_);
  // the village diorama laid out on the same routes
  const L = [rbox(7.4, .16, 7.4, 0, -.1, 0, '#7cb45a', .3), ...Array.from({ length: 60 }, (_, i) => paint(new THREE.CylinderGeometry(.2 + .35 * hash(i, 3), .2 + .35 * hash(i, 3), .006, 7).translate((hash(i, 1) - .5) * 6.6, -.018 + .0006 * (i % 5), (hash(i, 2) - .5) * 6.6), i % 2 ? '#74aa54' : '#88be64'))];
  const mini = (x, z, w, d, h, c, r) => [box(w, h, d, x, h / 2 - .02, z, c), ext([[-d / 2 - .07, 0], [0, h * .6], [d / 2 + .07, 0]], w + .14, r, .015).translate(x, h - .03, z), box(w * .22, h * .6, .02, x, h * .3, z + d / 2 + .005, '#6a4630'), ...[-1, 1].map(s => box(w * .18, h * .3, .02, x + s * w * .31, h * .55, z + d / 2 + .005, '#ffe6a8'))];
  L.push(...mini(0, -.05, 1.15, .75, .52, '#f2e8cf', '#c4603a'), box(.8, .13, .03, 0, .5, .4, '#2a7a4a'), rbox(1.7, .03, 1.25, 0, -.01, 0, '#d8ccb0', .3)); { const { x, z } = NODES.petani; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { L.push(box(.5, .02, .42, x - .85 + i * .54, -.005, z - .55 + j * .46, (i + j) % 3 ? '#5a9a48' : '#d0b048')); for (let k = 0; k < 20; k++) L.push(paint(new THREE.ConeGeometry(.014, .1, 3).translate(x - 1.05 + i * .54 + (k % 5) * .1, .05, z - .69 + j * .46 + Math.floor(k / 5) * .1), (i + j) % 3 ? '#6cb850' : '#e8c858')); } L.push(...mini(x + .95, z - .75, .45, .4, .26, '#d8b880', '#8a6a3a')); }
  { const { x, z } = NODES.warung; L.push(...mini(x, z - .1, .8, .55, .4, '#f0d0b0', '#4a8ab0'), ...Array.from({ length: 6 }, (_, i) => box(.13, .02, .22, x - .33 + i * .132, .32, z + .3, i % 2 ? '#f4f0e4' : '#d8443a')), box(.7, .14, .12, x, .06, z + .36, '#9a6a40')); } { const { x, z } = NODES.pasar; for (let i = 0; i < 6; i++) { const X = x - .55 + (i % 3) * .55, Z = z - .2 + Math.floor(i / 3) * .6, c = ['#d8443a', '#f0b429', '#3a8ac0'][i % 3]; L.push(...[-1, 1].flatMap(a => [-1, 1].map(b => cyl(.012, .012, .3, X + a * .18, .15, Z + b * .14, '#7a5230', 5))), paint(new THREE.ConeGeometry(.33, .16, 4).rotateY(Math.PI / 4).scale(1, 1, .8).translate(X, .37, Z), c), box(.36, .1, .22, X, .1, Z, '#b8844e'), ...[0, 1, 2, 3].map(k => sph(.035, X - .12 + k * .08, .17, Z + .04, ['#e8743a', '#5aa044', '#d8322e', '#f0d050'][(k + i) % 4], 1, 1, 1, 6, 5))); } }
  { const { x, z } = NODES.gudang; L.push(box(1.2, .5, .8, x, .23, z, '#b8c4cc'), paint(new THREE.CylinderGeometry(.46, .46, 1.26, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, .55, 1).rotateX(0).translate(x, .47, z), '#8a9aa8'), box(.5, .38, .02, x, .18, z + .41, '#5a6a7a'), ...[0, 1, 2, 3].map(i => rbox(.17, .12, .14, x - .35 + i * .2, .05, z + .62, '#d8bc80', .3))); }
  for (let i = 0; i < 34; i++) { const x = (hash(i, 21) - .5) * 6.8, z = (hash(i, 22) - .5) * 6.8; if (Math.abs(x) < 1.5 && Math.abs(z) < 2.6 || Object.values(NODES).some(n => Math.hypot(n.x - x, n.z - z) < 1.35)) continue; const s = .7 + .5 * hash(i, 23); L.push(cyl(.025 * s, .035 * s, .2 * s, x, .08, z, '#6a4a30', 6), paint(new THREE.IcosahedronGeometry(.16 * s, 1).translate(x, .28 * s, z), i % 2 ? '#3f8a44' : '#4f9a4c'), paint(new THREE.IcosahedronGeometry(.11 * s, 1).translate(x + .06, .4 * s, z), '#5aa852')); }
  L.push(box(90, .1, 90, 0, -.2, 0, '#86bc62')); CV.add(merged(L)); }
const CARS = ROUTES.map((_, i) => { const g = grp(CH), c = ['#f0b429', '#e8443a', '#3a8ac0', '#5aa85a'][i]; g.add(merged([rbox(.13, .11, .1, 0, .1, .1, c, .2), box(.12, .05, .02, 0, .12, .152, '#1c2a36'), box(.14, .03, .2, 0, .06, -.05, '#8a5a34'), ...[0, 1, 2].map(k => rbox(.11, .05, .06, 0, .1, -.12 + k * .065, '#e4cc94', .3)), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => cyl(.03, .03, .025, 0, 0, 0, '#1a1b20', 8).rotateZ(Math.PI / 2).translate(a * .065, .03, b * .09))])); return g; });
const SPARK = ROUTES.map(() => { const m = mesh(new THREE.SphereGeometry(.05, 10, 8), GLOW('#d8fff4', 2.2), false); CH.add(m); return m; });

// —————————————————— RM (x 180): the farmer's house, yard and the path through the paddies ——————————————————
const RM = set('rm'); RM.position.x = 180; const YARD = grp(RM), PATH = grp(RM);
{ const P_ = [box(130, .06, 60, 0, -.12, -24, '#7aa858'), box(26, .1, 14, 0, -.06, 0, '#b8985f'), ...Array.from({ length: 50 }, (_, i) => paint(new THREE.CylinderGeometry(.3 + .5 * hash(i, 3), .3 + .5 * hash(i, 3), .006, 7).scale(1.5, 1, .8).translate((hash(i, 1) - .5) * 18, .0 + .0006 * (i % 6), hash(i, 2) * 9 - 3), i % 2 ? '#ae8e56' : '#c2a26a'))];
  // bamboo house: posts, woven walls (two-tone checks), thatch roof, veranda bench, hurricane lamp, water jar
  const wv = (x, y, z, w, h, ry = 0) => { const n = Math.round(w / .16), m = Math.round(h / .16), o = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) o.push(box(w / n * .97, h / m * .97, .03 + .012 * ((i + j) % 2), -w / 2 + (i + .5) * w / n, -h / 2 + (j + .5) * h / m, 0, (i + j) % 2 ? '#d8b87a' : '#c4a062')); return o.map(g => g.rotateY(ry).translate(x, y, z)); };
  P_.push(box(6.3, 3.0, .04, -.1, 1.6, -4.14, '#6a5432'), box(6.4, .28, 4.2, -.2, .1, -3.6, '#9a8a70'), ...wv(-1.9, 1.5, -4.0, 2.4, 2.4), ...wv(1.9, 1.5, -4.0, 2.0, 2.4), box(1.35, 2.1, .06, .1, 1.3, -4.05, '#5a3a22'), box(.6, 1.0, .02, .42, 1.35, -4.0, '#7a5230'), ...[-3.1, -.65, .85, 2.9].flatMap(x => [cyl(.07, .08, 2.7, x, 1.55, -3.95, '#a88a4a', 8), ...[.7, 1.4, 2.1].map(y => tor(.078, .012, x, y, -3.95, '#8a6e36', Math.PI / 2, 10))]), ...[-3.2, 0, 2.9].map(x => cyl(.06, .07, 2.6, x, 1.5, -1.7, '#a88a4a', 8)));
  const th = []; for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let i = 0; i < 60; i++) th.push(paint(new THREE.ConeGeometry(.1, .62, 5).rotateX(Math.PI).applyMatrix4(new THREE.Matrix4().makeRotationX(-s * .95)).translate(-3.7 + i * .122 + .05 * (r % 2), 4.05 - r * .24, -3.1 + s * (.2 + r * .33)), ['#a8874e', '#b8965a', '#94763f'][(i * 7 + r * 3) % 3])); P_.push(...th, ...[-1, 1].map(s => paint(new THREE.BoxGeometry(7.4, .12, 2.75).rotateX(s * .62).translate(-.05, 3.18, -3.1 + s * 1.15), '#8a6e38')), cyl(.12, .12, 7.4, 0, 0, 0, '#7a6034', 8).rotateZ(Math.PI / 2).translate(-.05, 4.22, -3.1));
  P_.push(...lathe([[0, 0], [.22, 0], [.34, .3], [.26, .58], [.29, .62], [0, .62]], 16, '#b8643a') ? [lathe([[0, 0], [.22, 0], [.34, .3], [.26, .58], [.29, .62], [0, .62]], 16, '#b8643a').translate(3.0, .0, -.9)] : [], ...banana(-5.2, -2.6, 1.3), ...banana(4.9, -3.6, 1.1), ...palm(6.6, -5.5, 7), ...palm(-7.4, -6.5, 7.6, 1.1), ...mountains(0, -70, 6, 13, ['#7a9ab0', '#86a6b8'], 24), ...mountains(-6, -48, 7, 15, ['#6a9a72', '#5f8f6a', '#74a47a'], 10));
  for (let i = 0; i < 24; i++) P_.push(box(.07, .8, .04, -11.6 + i * .33 + (i > 11 ? 15.7 : 0), .4, -1.0, '#c0a06a'), box(.34, .05, .03, -11.6 + i * .33 + (i > 11 ? 15.7 : 0), .3 + (i % 2) * .35, -1.0, '#a88a52')); YARD.add(merged(P_));
  // table, stool, glass of coffee, plate
  YARD.tbl = merged([...deskTable(0, 0, 1.5, .8, '#a8744a', '#6a4630', .78), rbox(.5, .05, .34, 0, .46, -.75, '#8a5a34', .2), ...[[-.2, -.12], [.2, -.12], [-.2, .12], [.2, .12]].map(([a, b]) => box(.04, .45, .04, a, .22, -.75 + b, '#6a4630')), ...mug(.55, .805, .15, '#e8f0f0', 1), cyl(.09, .07, .02, -.55, .815, .12, '#f4f0e4', 14), ...[0, 1, 2].map(i => sph(.03, -.58 + i * .04, .835, .12 + .02 * (i % 2), '#c88a3a', 1.2, .8, 1, 7, 5))]); YARD.tbl.position.set(0, 0, .6); YARD.gp = null; YARD.add(YARD.tbl);
  // drying tarp with raked grain
  const tg = new THREE.PlaneGeometry(3.6, 2.2, 90, 40).rotateX(-Math.PI / 2), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.min(1, (1.8 - Math.abs(x)) * 5, (1.1 - Math.abs(z)) * 5); p.setY(i, .015 + e * (.045 + .022 * Math.sin(z * 34 + .5 * Math.sin(x * 3)) + .012 * hash(i, 4))); } const gm = mesh(paintFn(tg, (x, y, z, f) => ['#e8c058', '#d8ac44', '#f0cc6a', '#cfa03c'][Math.floor(hash(f, 5) * 4)]), VC); YARD.tarp = grp(YARD); YARD.tarp.add(gm, merged([box(4.0, .012, 2.6, 0, .006, 0, '#3a7ac0'), box(4.0, .014, .06, 0, .008, 1.27, '#e8743a'), box(4.0, .014, .06, 0, .008, -1.27, '#e8743a')])); YARD.tarp.position.set(0, 0, 2.2);
  // the card on a stand made of two bricks, an orange extension cord
  YARD.stand = merged([rbox(.22, .11, .11, -.2, .055, 0, '#b8543a', .1), rbox(.22, .11, .11, .2, .055, 0, '#c8624a', .1), rbox(.22, .11, .11, -.2, .168, 0, '#c25a40', .1), rbox(.22, .11, .11, .2, .168, 0, '#b04c34', .1)]); YARD.add(YARD.stand);
  YARD.cord = merged([tube([V(-.55, .3, 1.0), V(-1.0, .03, .95), V(-1.7, .02, .3), V(-2.2, .02, -.8), V(-2.6, .3, -1.6)], .013, '#ff7a1a', 30, 6)]); YARD.add(YARD.cord);
  // the path
  PATH.add(merged([box(40, .1, 1.7, 0, .06, 6, '#b89a68'), ...Array.from({ length: 80 }, (_, i) => paint(new THREE.ConeGeometry(.1, .24 + .16 * hash(i, 7), 4).translate((hash(i, 5) - .5) * 38, .16, 6 + (i % 2 ? 1 : -1) * (.78 + .14 * hash(i, 6))), i % 3 ? '#6a9a4a' : '#8ab45a')), ...Array.from({ length: 40 }, (_, i) => sph(.05 + .06 * hash(i, 8), (hash(i, 9) - .5) * 36, .11, 6 + (hash(i, 10) - .5) * 1.4, '#a88c5e', 1, .4, 1, 6, 4)), ...palm(9.5, -6, 8, 1.2), ...palm(-9, -8, 8.5, 1.2), ...palm(1.5, -13, 8, 1.1), ...mountains(0, -80, 7, 23, ['#7a7a9a', '#8a86a4', '#6e7090'], 26), ...mountains(-6, -52, 7, 25, ['#5a7a6a', '#54705f', '#66866f'], 11), box(130, .06, 60, 0, -.1, -24, '#7a9a4a')]));
  paddies(PATH, -14, 2.2, 6, 4, 5.6, 5.4, 4, .34, .45); paddies(PATH, -14, 9.4, 6, 1, 5.6, 4.6, 6, .3, .45); }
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
  day:   ['#4a9ad8', '#d8ecf0', '#dcecff', '#9a8a68', 1.35, '#fff0d4', 2.7, [.6, 1, .75], '#ffe0b0', .7],
  tech:  ['#0e2a4a', '#4a8aa0', '#d8ecf0', '#7a7a78', 1.3, '#fff0e0', 1.9, [-.5, 1, .8], '#5af0e0', 1.6],
  shop:  ['#c8b890', '#e8dcc0', '#fff4e0', '#a08a6a', 1.55, '#fff0d8', 1.9, [.35, .8, 1], '#ffd0a0', .5],
  lab:   ['#0a1420', '#12222e', '#fff2e8', '#5a6a78', 1.35, '#fff4e8', 1.8, [.4, .7, 1], '#5af0e0', 1.5],
  labr:  ['#0a1420', '#12222e', '#fff0e4', '#a08c80', 1.75, '#fff0e0', 2.2, [-.4, .25, -1], '#5af0e0', .7],
  face:  ['#0a1420', '#12222e', '#ffeedd', '#6a5a58', 1.3, '#fff0dc', 2.3, [.7, .5, 1], '#5af0e0', 2.4],
  drama: ['#04060c', '#0a1018', '#d8b8a4', '#4a3834', .9, '#ffd8a8', 3.0, [1, .35, .35], '#c8d8ff', 1.8],
  chip:  ['#04080e', '#0a1a22', '#9ad8e0', '#1a3a3a', 1.0, '#e8f8ff', 1.7, [.5, 1, -.4], '#5af0d0', 1.4],
  map:   ['#4a9ad8', '#cfe6ee', '#e4f0ff', '#8a9a6a', 1.4, '#fff0d0', 2.6, [.6, 1, .5], '#ffe0b0', .6],
  dusk:  ['#4a5a9a', '#ffb070', '#ffd4b0', '#8a6a5a', 1.25, '#ffb878', 2.9, [-.7, .55, .85], '#ff8a5a', 1.4],
};
const SETID = { wajah: 'in', toko: 'in', ubah: 'in', login: 'in', latih: 'in', tanya: 'in', jensen: 'in', bingung: 'in', serius: 'in', chip: 'ch', jalan: 'ch', harga: 'in', stok: 'in', bendahara: 'in', pulang: 'rm', rumah: 'rm', gabah: 'rm', efisien: 'rm' };
const setOf = id => SETID[id] || 'ds';
const futureAt = (t, id) => id === 'papan' ? t >= T.glitch1 : id === 'ubah' ? t >= T.glitch2 : ['wajah', 'karung', 'login', 'latih', 'datang', 'tanya', 'jensen', 'bingung', 'serius', 'warga'].includes(id);
const litOf = (t, id) => ({ wajah: 'face', papan: futureAt(t, id) ? 'tech' : 'day', karung: 'tech', toko: 'shop', ubah: futureAt(t, id) ? 'lab' : 'shop', login: 'lab', latih: 'lab', datang: 'tech', tanya: 'labr', jensen: 'lab', bingung: 'labr', serius: 'drama', chip: 'chip', jalan: 'map', harga: 'shop', stok: 'shop', bendahara: 'shop', pulang: 'dusk', rumah: 'day', gabah: 'dusk', efisien: 'dusk', warga: 'dusk' }[id] || 'day');

// —————————————————— cameras ——————————————————
const I_ = (x, y, z) => V(60 + x, y, z), R_ = (x, y, z) => V(180 + x, y, z), C_ = (x, y, z) => V(120 + x, y, z);
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
const px_ = t => lerp(-3.0, 1.0, seg(t, 67.0, 71.9));
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1), id = sh.id, e = eio(u);
  switch (id) {
    case 'wajah': look(I_(lerp(.22, .12, eo(u)), 1.66, lerp(-1.2, -1.36, eo(u))), I_(0, 1.74, -2.2), 46, .1); break;
    case 'papan': { const k = eo(seg(t, sh.t0, sh.t1)); look(V(lerp(.9, .3, k), 1.7, lerp(7.2, 6.0, k)), V(0, 2.65, -2), 54); break; }
    case 'karung': look(V(lerp(2.2, 1.9, e), 1.55, lerp(4.5, 4.1, e)), V(-.1, 1.42, 0), 50, .02); break;
    case 'toko': look(I_(lerp(-.8, .15, e), 1.62, lerp(2.8, 2.5, e)), I_(lerp(-.5, 0, e), 1.35, -2.4), 56, .02); break;
    case 'ubah': look(I_(.15, 1.62, 2.5), I_(0, 1.35, -2.4), 56, .02); break;
    case 'login': { const k = eio(seg(t, T.kambing, T.kambing + .7)); look(I_(-.05, lerp(1.6, 1.5, k), lerp(3.3, 3.15, e)), I_(-.03, lerp(1.5, 1.42, k), .1), 48, .03); break; }
    case 'latih': look(I_(lerp(-.15, 0, e), 1.55, lerp(2.9, 2.6, e)), I_(-.1, 1.55, -1.2), 50, .02); break;
    case 'datang': look(V(lerp(1.7, 1.4, e), lerp(.8, 1.0, e), lerp(6.4, 5.8, e)), V(-.05, 1.75, -.6), 52, .02); break;
    case 'tanya': look(I_(lerp(.55, .4, e), 1.62, lerp(-2.55, -2.4, e)), I_(0, 1.45, -.4), 44, .06); break;
    case 'jensen': { const k = eio(seg(t, T.grafik - .4, T.grafik + .4)); look(I_(lerp(.25, .1, k), lerp(1.55, 1.6, k), lerp(-.35, .15, k)), I_(0, lerp(1.55, 1.85, k), -2.4), lerp(42, 52, k), .03); break; }
    case 'bingung': { const k = eo(seg(t, T.putus, T.putus + .16)), s = seg(t, T.putus, sh.t1); look(I_(lerp(.28, .1, k), 1.6, lerp(-1.95, lerp(-1.62, -1.55, s), k)), I_(0, lerp(1.5, 1.61, k), -.5), lerp(42, 38, k), .1); break; }
    case 'serius': look(I_(lerp(-.55, -.4, e), 1.58, lerp(-1.15, -1.28, e)), I_(.02, 1.6, -2.2), 38, .14); break;
    case 'chip': { const k = eio(seg(t, sh.t0, sh.t1)); look(C_(lerp(-1.2, .3, k), lerp(1.0, 5.6, k), lerp(1.9, 5.2, k)), C_(0, .05, lerp(0, .1, k)), lerp(40, 44, k), .05); break; }
    case 'jalan': look(C_(lerp(.3, -.3, e), lerp(8.6, 7.9, e), lerp(8.2, 8.6, e)), C_(0, 0, .2), 49); break;
    case 'harga': look(I_(.05, 1.68, lerp(2.15, 2.05, e)), I_(0, 1.82, -2.6), 50, .02); break;
    case 'panen': look(V(lerp(-.7, -.3, e), 1.65, lerp(7.7, 7.4, e)), V(-.08, 1.15, 1.6), 53, .03); break;
    case 'stok': look(I_(.0, 1.6, 3.75), I_(0, 1.55, .2), 54, .03); break;
    case 'bendahara': { const k = eio(seg(t, 60.75, T.bendahara + .15)); look(I_(lerp(-.95, 1.55, k), 1.5, lerp(2.3, 1.9, k)), I_(lerp(-.95, 1.55, k), lerp(1.35, 1.28, k), -.4), lerp(54, 44, k), .06); break; }
    case 'untung': look(V(lerp(.4, .1, e), 1.5, lerp(6.2, 5.8, e)), V(0, 1.45, .9), 50, .03); break;
    case 'pulang': { const k = eio(seg(t, T.gpu2 - .35, T.gpu2 + .5)), x = px_(t); look(R_(x + lerp(.5, 1.05, k), lerp(1.75, 1.45, k), 6 + lerp(1.75, 3.1, k)), R_(x + lerp(.06, .12, k), lerp(1.62, 1.18, k), 6), lerp(40, 44, k), .06); break; }
    case 'rumah': { const k = eio(seg(t, T.panas - .5, T.panas)); look(R_(lerp(.5, .2, e), lerp(1.5, 1.45, k), lerp(3.1, 2.75, k)), R_(0, 1.12, .1), 43, .05); break; }
    case 'gabah': look(R_(lerp(.9, .6, e), lerp(1.55, 1.7, e), lerp(5.9, 6.2, e)), R_(0, .72, 1.3), 44, .04); break;
    case 'efisien': look(R_(lerp(.5, .55, e), 1.5, lerp(4.3, 3.95, e)), R_(.32, 1.25, .8), 44, .06); break;
    case 'warga': if (t < T.beku) { const k = eio(seg(t, sh.t0, T.beku)); look(V(lerp(.25, 0, k), lerp(1.6, 3.0, k), lerp(4.6, 9.4, k)), V(0, lerp(1.45, 1.75, k), lerp(1.8, -1, k)), lerp(42, 50, k), .02); } else look(V(.16, 1.64, lerp(2.95, 2.85, eo(seg(t, T.beku, DUR)))), V(0, 1.74, 1.8), 44, .08); break;
    default: look(V(0, 1.5, 6), V(0, 1, 0), 40);
  }
}

// —————————————————— the people per shot ——————————————————
function reach(P, side, w, pole = null, back = .1) { P.g.updateMatrixWorld(true); const A = P.arms[side === 'L' ? 1 : 0], S_ = V(A.s * .25, 1.43, 0), p = P.body.worldToLocal(w.clone()), d = p.clone().sub(S_), L = d.length(); p.sub(d.multiplyScalar(back / L)); ik(A.sh, A.el, S_, .3, .3, p, pole || V(A.s, -.5, -.4)); }
const bw = (P, x, y, z) => { P.g.updateMatrixWorld(true); return P.body.localToWorld(V(x, y, z)); };
const hold = (o, P, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.copy(bw(P, x, y, z)); o.quaternion.copy(P.body.getWorldQuaternion(new THREE.Quaternion())); o.rotateY(ry); o.rotateX(rx); o.rotateZ(rz); };
const PT = V(-1, -.7, 0), PL = V(1, -.7, 0);
function steam(n, f) { STEAM.forEach((m, i) => { if (i >= n) return; const s = f(i); m.visible = true; m.position.copy(s.p); m.scale.setScalar(s.s); m.material.opacity = s.a; }); }
function placeAll(t0, sh) {
  const t = sh.id === 'warga' ? Math.min(t0, T.beku) : t0, id = sh.id, so = setOf(id), u = seg(t, sh.t0, sh.t1), fut = futureAt(t, id);
  for (const P of PEOPLE) P.g.visible = false; for (const k in SETS) SETS[k].visible = so === k;
  for (const o of [GOAT, ...HEN, PSACK, GPU, CLIP, PEN, CALC, ...ENV, ...STEAM, ...HSACK, TRUCK, SCANB]) o.visible = false; GRAIN.visible = false; BELLY.scale.setScalar(1);
  DT.visible = IT.visible = !fut; DF.visible = IFU.visible = fut; DS.st.visible = !fut; DS.sf.visible = fut; DF.ad.visible = id === 'karung'; IFU.kios.visible = id === 'login'; IFU.load.visible = id === 'latih'; IFU.graf.visible = id === 'jensen' || id === 'wajah'; IT.dash.visible = id === 'stok'; PLI.intensity = fut && so === 'in' ? 2.4 : 0;
  PSACK.scale.setScalar(1); GPU.scale.setScalar(1); CAPING.visible = true; CAPING.position.set(0, .235, -.005);
  FANS.forEach((f, i) => { f.rotation.z = -t * 21 - i; }); LEDM.forEach((m, i) => { m.color.set(['#4af0a0', '#4ac8f0', '#f0c040'][i]).multiplyScalar(.5 + 1.3 * hash(Math.floor(t * 9 + i * .33), i + 2)); }); YARD.visible = id !== 'pulang'; PATH.visible = id === 'pulang';
  const goat = (p, ry, o = {}) => { GOAT.visible = true; GOAT.position.copy(p); GOAT.rotation.set(o.up ? -1.0 : 0, ry, 0, 'YXZ'); GOAT.legs.forEach((l, i) => { l.rotation.x = o.walk ? .45 * Math.sin(t * 9 + (i === 0 || i === 3 ? 0 : Math.PI)) : o.up && i < 2 ? .25 : o.up ? 1.0 : 0; }); GOAT.neck.rotation.x = (o.up ? .55 : 0) + .05 * Math.sin(t * 2); GOAT.head.rotation.set((o.up ? .25 : 0) + (o.chew ? .05 * Math.sin(t * 16) : 0), (o.yaw ?? 0) + .12 * Math.sin(t * 1.3), 0); };
  const hens = (a, b) => HEN.forEach((h, i) => { const p = [a, b][i]; h.visible = true; h.position.copy(p); h.rotation.y = i ? -.7 : .9; h.head.rotation.x = 1.2 * Math.max(0, Math.sin(t * 5 + i * 2)) ** 2; });
  switch (id) {
    case 'wajah': pose(JEN, { pos: I_(0, 0, -2.2), head: .1, look: { yaw: lerp(-.3, .05, eo(seg(t, 0, .5))), pitch: lerp(.12, 0, eo(seg(t, 0, .5))) }, face: { half: true, brow: -.6, smirk: .3 } }); GRAFTX.set('1'); break;
    case 'papan': goat(V(-1.5, 0, 1.4), .6, { chew: true }); DS.sign.rotation.z = fut ? .02 * Math.exp(-(t - T.glitch1) * 5) * Math.sin(t * 60) : 0; hens(V(1.5, 0, 1.8), V(1.9, 0, 1.2)); break;
    case 'karung': { const w = seg(t, sh.t0, 4.6), sp = w < 1, k = ss(seg(t, 5.25, 5.55)); ADTX.set(t >= T.gpu ? 'on' : 'off'); const ad = DF.ad; ad.scale.setScalar(1); ad.gpu.visible = t >= T.gpu; ad.gpu.scale.setScalar(1.75 * Math.min(1.2, pop(t, T.gpu, .4))); ad.gpu.rotation.y = .5 * Math.sin(t * 1.8); ad.gpu.rotation.x = .1 * Math.sin(t * 2.3); ad.rotation.y = .35;
      const p = V(1.12, 0, lerp(2.4, 1.0, eo(w))); pose(PTN, { pos: p, head: lerp(Math.PI + .25, Math.PI + .75, w) + k * 1.15, run: sp ? { ph: t * 8, amp: .7 } : null, hands: { R: { p: V(-.4, 1.27, .16), pole: V(-1, -.2, -.6) } }, look: { yaw: k * .3, pitch: -.03 }, face: { wide: t > T.gpu ? 1 : 0, brow: t > T.gpu ? -.8 : 0, open: k * .35 } });
      PSACK.visible = true; hold(PSACK, PTN, -.4, .74, .06, 0, -Math.PI / 2, 0); PSACK.scale.setScalar(.72); CAPING.visible = true; break; }
    case 'toko': case 'ubah': if (!fut) { pose(W4, { pos: I_(.62, 0, -2.25), head: 0, hands: { L: { p: V(.2, 1.12, .42), pole: PL }, R: { p: V(-.17, 1.16 + .03 * Math.sin(t * 3), .42), pole: PT } }, face: { smirk: .4 }, look: { yaw: -.3, pitch: .08 } }); pose(W1, { pos: I_(-.8, 0, -.6), head: Math.PI - .9, hands: { L: { p: V(.16, 1.14, .4), pole: PL }, R: HT.hips.R }, look: { yaw: .15 } }); const s = PSACK; s.visible = false; }
      else { pose(PTN, { pos: I_(-.1, 0, -.35), head: Math.PI + 2.7 * eo(seg(t, T.glitch2 + .15, T.glitch2 + .6)), hands: HT.panic, look: { yaw: .25 * Math.sin(t * 9) }, face: { wide: 1, open: .5, brow: -1 } }); } break;
    case 'login': { const gone = eio(seg(t, T.kambing - .1, T.kambing + .5)), bad = t >= T.gagal, ok = t >= 14.6; KIOTX.set(ok ? 'ok:0' : bad && t < T.kambing + .1 ? 'bad:0' : 'scan:' + ((t * 1.2) % 1).toFixed(1));
      const kp = I_(.42, 0, -.15), fp = V(lerp(59.62, 59.42, gone), 0, lerp(.5, .1, gone)); pose(PTN, { pos: fp, head: lerp(headTo(fp, kp) - .12, 1.1, gone), lean: bad ? 0 : .1, run: gone > 0 && gone < 1 ? { ph: t * 9, amp: .4 } : null, hands: bad ? { L: HT.hips.L, R: { p: V(-.19, 1.8, .1), pole: PT } } : { L: { p: V(.2, .95, .1), pole: PL }, R: { p: V(-.13, 1.18, .28), pole: PT } }, look: { yaw: gone * .15, pitch: ok ? .12 : 0 }, face: { wide: ok ? 1 : .4, brow: bad ? -.9 : -.3, open: ok ? .6 : 0 } });
      if (t > T.kambing - .1) { const k = eo(seg(t, T.kambing - .1, T.kambing + .55)), up = t > 14.25; const gp = up ? V(59.93, .16, .45) : V(lerp(58.5, 59.85, k), 0, lerp(1.3, .55, k)); GOAT.scale.setScalar(1.05); goat(gp, up ? 2.25 : 2.0, { walk: k < 1, up, chew: ok }); } break; }
    case 'latih': LOADTX.set(t < T.latih - .8 ? '1' : t < T.latih + .3 ? '2' : '3'); LOADTX && (IFU.load.position.y = 2.15 + .012 * Math.sin(t * 2)); PSACK.visible = true; PSACK.position.copy(I_(.15, 1.07, -1.45)); PSACK.rotation.set(0, -.15, 0); PSACK.scale.setScalar(1.15);
      pose(PTN, { pos: I_(-.72, 0, -.55), head: .55, hands: { L: { p: V(-.05, 1.24, .22), pole: PL }, R: { p: V(-.03, 1.46 - .01 * Math.sin(t * 8), .24), pole: PT } }, look: { yaw: t > 18.6 ? -.55 : .55, pitch: t > 18.6 ? .05 : -.22 }, face: { half: t > 18.6, brow: -.4 } }); goat(I_(.95, 0, -.2), -.5, { chew: true }); GOAT.scale.setScalar(1); break;
    case 'datang': { const z = lerp(3.4, .2, u); pose(PTN, { pos: V(0, 0, z), head: Math.PI, run: { ph: t * 7.2, amp: .75 }, look: { yaw: .3 * Math.sin(t * 1.4), pitch: -.1 } }); goat(V(-1.35, 0, .7), .9, { chew: true, yaw: -.4 }); GOAT.scale.setScalar(1); break; }
    case 'tanya': { const on = t > 24.1 && t < 25.5; pose(PTN, { pos: I_(0, 0, -.45), head: Math.PI, lean: .06, hands: { L: { p: V(.13, 1.14, .38), pole: PL }, R: { p: V(-.13, 1.14, .38), pole: PT } }, face: { smirk: .3, open: talk(t, on), brow: -.3 }, look: { yaw: .1 * Math.sin(t * 2) } }); pose(JEN, { pos: I_(-.46, 0, -2.2), head: .25 }); break; }
    case 'jensen': { const k = ss(seg(t, T.grafik - .3, T.grafik + .1)), on = t > 26.1 && t < 30.75; GRAFTX.set(eo(seg(t, T.grafik - .5, T.grafik + 1.3)).toFixed(2)); pose(JEN, { pos: I_(lerp(0, -.32, k), 0, -2.3), head: lerp(0, .12, k), hands: { L: { p: V(lerp(.24, .5, k), lerp(1.16, 1.78 + .03 * Math.sin(t * 5), k), lerp(.38, .02, k)), pole: PL }, R: { p: V(-.24, 1.2 + .06 * Math.sin(t * 6.3), .4), pole: PT } }, look: { yaw: .12 * Math.sin(t * 2.1), pitch: -.03 }, face: { open: talk(t, on), smirk: .3, brow: -.3 } });
      if (t > T.grafik - .4) pose(PTN, { pos: I_(.62, 0, -.95), head: Math.PI + .25, look: { pitch: -.12, roll: .12 * k } }); break; }
    case 'bingung': { const sc = t > 31 && t < T.putus, on = t > 31.45 && t < 34.3; pose(PTN, { pos: I_(0, 0, -.5), head: Math.PI + .08, hands: { L: { p: V(.2, 1.02, .2), pole: PL }, R: sc ? { p: V(-.17, 1.76 + .012 * Math.sin(t * 22), .1), pole: PT } : { p: V(-.24, 1.3, .3), pole: PT } }, look: { roll: sc ? .14 : 0, yaw: sc ? .15 : 0 }, face: { open: talk(t, on) * 1.3, wide: t > T.putus ? 1 : .3, brow: -.95 } }); CAPING.position.set(0, .235 + (sc ? .006 * Math.sin(t * 22) : 0), -.005); break; }
    case 'serius': pose(JEN, { pos: I_(0, 0, -2.2), head: -.18, hands: HT.cross, look: { yaw: lerp(-.25, .05, e_(u)), pitch: lerp(.1, 0, u) }, face: { half: true, brow: -.2, smirk: .25 } }); break;
    case 'chip': case 'jalan': { const v = t >= T.peta - .2; CC.visible = !v; CV.visible = v; ROUTEM.color.set(v ? '#fff0c0' : '#5af0d0').multiplyScalar(v ? 1 : 1.7); SEGS.forEach((S, r) => S.forEach((m, i) => { const k = (t - T.nyala - .05 * r) / 1.1; m.visible = v || i / 34 < k; m.scale.set(v ? 2.0 : 1, 1, v ? 1.25 : 1); m.position.y = v ? .0 : .0; })); SPARK.forEach((m, r) => { const k = ((t - T.nyala) * .8 + r * .25) % 1; m.visible = !v && t > T.nyala + .3; m.position.copy(routeAt(ROUTES[r], clamp(k, 0, 1)).p); });
      CARS.forEach((c, r) => { c.visible = v; const w = ((t - 43) * .28 + r * .27) % 1, back = r % 2, k = back ? 1 - w : w, q = routeAt(ROUTES[r], k); c.scale.setScalar(1.7); c.position.copy(q.p).setY(.0); c.rotation.y = Math.atan2(q.d.x, q.d.z) + (back ? Math.PI : 0); }); break; }
    case 'harga': { const k = ss(seg(t, T.pajang - .35, T.pajang)); pose(JEN, { pos: I_(.72, 0, -2.3), head: -.2, hands: { L: HT.hips.L, R: { p: V(lerp(-.27, -.42, k), lerp(1.0, 1.95, k), lerp(.2, -.02, k)), pole: PT } }, look: { yaw: -.15, pitch: 0 }, face: { half: false, smirk: .5, brow: -.3 } }); const n = t > 49.0; pose(W2, { pos: I_(-.54, 0, -.52), head: Math.PI + lerp(0, -.35, 1), lean: n ? -.05 : .12, hands: { L: { p: V(.12, 1.42, .3), pole: PL }, R: { p: V(-.2, 1.12, .4), pole: PT } }, look: { yaw: n ? .9 : -.25, pitch: n ? 0 : -.1 }, face: { wide: .5, brow: -.8 } }); PSACK.visible = true; PSACK.scale.setScalar(.62); PSACK.position.copy(I_(.02, 1.05, -1.45)); PSACK.rotation.set(0, .1, 0); break; }
    case 'panen': { TRUCK.visible = true; TRUCK.position.set(.95, 0, .3); TRUCK.rotation.y = Math.PI - .55; const c = (t - 50.6) * .62; pose(W5, { pos: V(-1.12, 0, 2.6), head: 1.2, hands: { L: { p: V(.13, 1.15, .42), pole: PL }, R: { p: V(-.13, 1.15, .42), pole: PT } }, face: { smirk: .6 }, look: { yaw: -.3 * Math.sin(c * TAU) } }); pose(PTN, { pos: V(-.38, 0, 2.05), head: .9 + .5 * Math.sin(c * TAU), hands: { L: { p: V(.13, 1.2, .42), pole: PL }, R: { p: V(-.13, 1.2, .42), pole: PT } }, face: { smirk: .6 } });
      HSACK.forEach((s, i) => { const k = (c + i / 2) % 1; if (i > 1) return; s.visible = true; const a = V(-1.0, 1.0, 3.05), b = V(-.2, 1.02, 2.55), d = V(.45, 1.1, 1.9); const p = k < .5 ? a.clone().lerp(b, ss(k * 2)) : b.clone().lerp(d, ss(k * 2 - 1)); p.y += .22 * Math.sin((k * 2 % 1) * Math.PI); s.position.copy(p); s.rotation.set(-Math.PI / 2 + .3, .5, 0, 'YXZ'); s.position.y -= 0; });
      const k = ss(seg(t, T.tawar, T.tawar + .5)); pose(TGK, { pos: V(.55, 0, 3.6), head: -.35, lean: -.05 + .16 * k, hands: { L: { p: V(.1, 1.24, .32), pole: PL }, R: { p: V(-.03, 1.26 + .02 * Math.sin(t * 14) * (1 - k), .34), pole: PT } }, look: { pitch: lerp(.25, .35, k), yaw: t > 52.2 && t < 52.9 ? -.6 : 0, roll: .1 * k }, face: { brow: -k, open: .4 * k } }); hold(CALC, TGK, .09, 1.33, .4, -.7); break; }
    case 'stok': { const l = t >= T.hilang; DASHTX.set(!l ? 'ok' : Math.floor((t - T.hilang) * 4) % 2 ? 'lost' : 'lost2'); const k = eo(seg(t, T.hilang + .1, T.hilang + .4)); pose(W4, { pos: I_(.82, 0, .2), head: -.35, hands: l ? HT.head : HT.lap, look: { yaw: -.5 + .3 * k }, face: { wide: k, open: .6 * k, brow: -k, smirk: .3 * (1 - k) } }); pose(JEN, { pos: I_(-.8, 0, .2), head: .35, hands: HT.cross, look: { yaw: .45 - .3 * k }, face: { brow: -.1 - .4 * k, half: k > .5 } }); break; }
    case 'bendahara': { const at = t > 60.6; [[W1, -1.6, .1], [JEN, -.98, 0], [PTN, -.36, -.1]].forEach(([P, x, h], i) => { const y = at ? .95 : .5 * Math.sin(t * 3.2 + i * 2.2); pose(P, { pos: I_(x, 0, -.35 - .12 * (i % 2)), head: h, hands: i === 1 ? HT.cross : { L: HT.hips.L, R: { p: V(-.27, .95, .08) } }, look: { yaw: y }, face: { half: at, brow: at ? .5 : 0 } }); });
      const k = seg(t, T.bendahara, 63.3), rip = t > 62.7; pose(BEN, { pos: I_(1.55, 0, -.4), head: 0, hands: { L: { p: V(.13, rip ? 1.02 : 1.16, .4), pole: PL }, R: { p: V(-.13, rip ? .98 : 1.14, .4), pole: PT } }, look: { yaw: .55 * Math.sin(t * 6) * (rip ? 0 : 1) - (rip ? 0 : .1), pitch: rip ? .3 : 0 }, face: { wide: 1, open: rip ? .7 : .15, brow: -1 } }); BELLY.scale.setScalar(1 + .012 * Math.sin(t * 20));
      if (t > T.bendahara + .5) { GRAIN.visible = true; const d = new THREE.Object3D(); for (let i = 0; i < 260; i++) { const st = T.bendahara + .6 + (rip ? 0 : 0) + i * .0065, s = t - st; if (s < 0) d.position.set(0, -5, 0); else { const y = .92 - 4.9 * s * s, r = Math.sqrt(hash(i, 4)) * .22, a = i * 2.4; if (y > .02 + .1 * (1 - r / .22) * Math.min(1, s)) d.position.set(1.55 + .02 * Math.sin(i), y, -.05 + .12 * s); else d.position.set(1.55 + Math.cos(a) * r, .012 + .1 * (1 - r / .22), .02 + Math.sin(a) * r * .8); } d.rotation.set(i, i * 2, 0); d.updateMatrix(); GRAIN.setMatrixAt(i, d.matrix); } GRAIN.instanceMatrix.needsUpdate = true; } break; }
    case 'untung': { [[W1, -.98, .6], [W2, -.38, .1], [W3, .3, .1], [W4, .95, .6], [PTN, 0, 1.55]].forEach(([P, x, z], i) => { const st = T.untung - .15 + i * .12, up = ss(seg(t, st, st + .3)), j = up * Math.abs(Math.sin((t - st) * 6.5)) * .09; pose(P, { pos: V(x, j, z), head: -x * .18, hands: { R: { p: V(lerp(-.12, -.24, up), lerp(1.2, 1.9, up), lerp(.36, .2, up)), pole: PT }, L: { p: V(lerp(.12, .26, up), lerp(1.2, 1.02, up), lerp(.36, .1, up)), pole: PL } }, face: { smirk: .9, open: .5 * up, wide: .4 * up }, look: { pitch: lerp(.25, -.05, up) } }); const q = P === PTN ? ENV[4] : ENV[i]; P.g.updateMatrixWorld(true); q.visible = true; q.position.copy(P.arms[0].el.localToWorld(V(0, -.38, .03))); q.rotation.set(0, 0, .15 * Math.sin(t * 7 + i)); }); break; }
    case 'pulang': { const x = px_(t); pose(PTN, { pos: R_(x, .11, 6), head: Math.PI / 2 - .35, run: { ph: t * 6.6, amp: .72 }, hands: { R: { p: V(-.4, 1.27, .16), pole: V(-1, -.2, -.6) }, L: { p: V(.22, 1.12, .34), pole: PL } }, look: { yaw: t > T.gpu2 + .3 ? -.05 : .1, pitch: t > T.gpu2 + .3 && t < 70.9 ? .3 : 0 }, face: { half: false, brow: t > T.gpu2 ? -.8 : 0, smirk: .2 } }); hold(PSACK, PTN, -.4, .74, .06, 0, -Math.PI / 2, 0); PSACK.scale.setScalar(.72); hold(GPU, PTN, .0, 1.17, .42, 0, -.95, .04); GPU.scale.setScalar(.95); break; }
    case 'rumah': { const h = t >= T.panas, r = ss(seg(t, 74.7, T.panas)), b = h ? eo(seg(t, T.panas, T.panas + .2)) : 0; YARD.tbl.visible = true; YARD.tarp.visible = YARD.stand.visible = YARD.cord.visible = false; GPU.visible = true; GPU.position.copy(R_(0, .965, .72)); GPU.rotation.set(-.12, .12 * Math.sin(t * .8), 0);
      sit(PTN, R_(0, 0, -.12), 0, { lean: .04 - .12 * b, hands: { L: { p: V(lerp(.2, .3, b), lerp(1.28, 1.7, b), lerp(.42, .3, b)), pole: PL }, R: b > .1 ? { p: V(-.12 + .03 * Math.sin(t * 40), 1.72, .32), pole: PT } : r > 0 ? { p: V(lerp(-.3, -.1, r), lerp(1.72, 1.5, Math.min(1, r * 1.5)), lerp(.12, .5, Math.min(1, r * 1.8))), pole: PT } : { p: V(-.17, 1.77 + .01 * Math.sin(t * 20), .08), pole: PT } }, look: { pitch: lerp(.08, .03, b), roll: h ? 0 : .13 }, face: { wide: h ? 1 : .2, open: h ? .9 : 0, brow: h ? -1 : -.6 } });
      const hot = seg(t, 73.4, 75); steam(8, i => { const k = (t * .55 + i / 8) % 1; return { p: R_(-.25 + .07 * i + .04 * Math.sin(t * 3 + i), 1.12 + .55 * k, .75), s: .02 + .04 * k, a: .22 * hot * (1 - k) }; }); hens(R_(-1.0, 0, 1.4), R_(1.1, 0, 1.1)); break; }
    case 'gabah': case 'efisien': { YARD.tbl.visible = false; YARD.tarp.visible = YARD.stand.visible = YARD.cord.visible = true; GPU.visible = true; GPU.scale.setScalar(1.55); GPU.position.copy(R_(0, .43, .82)); GPU.rotation.set(-.1, 0, 0); YARD.stand.position.set(0, 0, .82); hens(R_(-1.15, 0, 2.6), R_(-.75, 0, 3.1));
      steam(16, i => { const k = (t * .5 + i / 16) % 1; return { p: R_(-.75 + 1.5 * hash(i, 3), .1 + .55 * k, 1.15 + 1.7 * k + .25 * hash(i, 5)), s: .03 + .05 * k, a: .16 * Math.sin(Math.PI * k) }; });
      if (id === 'gabah') pose(PTN, { pos: R_(.78, 0, 1.5), head: -.6, hands: { L: { p: V(.2, 1.0, -.02), pole: V(1, 0, -.3) }, R: HT.hips.R }, look: { pitch: .28, yaw: -.15 }, face: { smirk: .9, half: true } });
      else { const n = t > T.efisien ? Math.max(0, Math.sin((t - T.efisien) * 6)) * .16 : 0; pose(JEN, { pos: R_(.82, 0, 1.0), head: -.2, hands: { L: { p: V(.1, 1.24, .34), pole: PL }, R: { p: V(-.03 + .012 * Math.sin(t * 19) * (t > 80.7), 1.3 + .008 * Math.sin(t * 27) * (t > 80.7), .4), pole: PT } }, look: { pitch: t > 80.8 ? .32 : .05 + n, yaw: t > 80.8 ? 0 : -.25 }, face: { half: true, brow: -.7, open: talk(t, t > 79.4 && t < 81.5) } }); hold(CLIP, JEN, .06, 1.27, .42, -.95); hold(PEN, JEN, -.02, 1.36, .43, .3, 0, -.4); pose(PTN, { pos: R_(-.32, 0, .35), head: .35, hands: HT.cross, look: { yaw: .5 }, face: { smirk: .9, brow: .1 } }); } break; }
    case 'warga': { const all = [[W3, -1.45, .2], [W1, -.85, .75], [W2, .9, .7], [W4, 1.5, .15], [PTN, -.55, 1.25 - .9], [W5, .5, .05], [BEN, 2.25, .5], [TGK, -2.25, .4]]; all.forEach(([P, x, z], i) => { const wv = i % 3 === 0 ? .1 * Math.sin(t * 7 + i) : 0; pose(P, { pos: V(x, 0, z), head: -x * .06, hands: i === 6 ? { L: { p: V(.13, 1.1, .38), pole: PL }, R: { p: V(-.13, 1.1, .38), pole: PT } } : i % 3 === 0 ? { R: { p: V(-.34 + wv, 1.85, .15), pole: PT } } : i % 3 === 1 ? HT.hips : HT.cross, face: { smirk: .7, brow: i === 6 ? -.8 : 0 }, look: { yaw: .15 * Math.sin(t * 1.2 + i) } }); });
      const f = t0 >= T.beku; pose(JEN, { pos: V(0, 0, 1.8), head: 0, hands: HT.cross, look: { yaw: f ? .12 : .1 * Math.sin(t), roll: f ? -.05 : 0 }, face: { half: f, brow: f ? .0 : 0, smirk: f ? .9 : .4 } }); goat(V(-1.35, 0, 2.2), .35, { chew: true }); GOAT.scale.setScalar(1.05); if (f) for (const [P] of all) P.g.visible = P !== PTN || true; break; }
  }
}
const e_ = eio;

// —————————————————— HUD ——————————————————
function riceIcon(x, y, s) { g.save(); g.translate(x, y); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.strokeStyle = '#5af0d0'; g.lineWidth = s * .16; g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(-s * .1, 0, s * .15, -s); g.stroke(); g.fillStyle = '#ffd45a'; for (let i = 0; i < 6; i++) { const q = i % 2 ? 1 : -1, yy = -s * .85 + i * s * .26; g.beginPath(); g.ellipse(q * s * .34, yy, s * .17, s * .32, q * .7, 0, TAU); g.fill(); } g.restore(); }
function glitchFx(t, k, seed = 1) {   // slice displacement and colour bars taken from the rendered frame
  if (k <= 0) return; const f = Math.floor(t * 24), r = mulberry(f * 7 + seed), src = renderer.domElement; for (let i = 0; i < 16; i++) { const y = r() * H, h = 16 + r() * 130, dx = (r() - .5) * 420 * k; g.drawImage(src, 0, y, W, h, dx, y, W, h); }
  g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < 9; i++) { g.fillStyle = ['rgba(90,240,208,.6)', 'rgba(255,60,120,.5)', 'rgba(80,160,255,.5)'][i % 3]; g.fillRect(r() * W - 100, r() * H, 120 + r() * 620, 5 + r() * 22); } g.restore(); }
const plateTxt = (t, id, text, y, size, col, plate, t0, t1) => tag(t, id, text, W / 2, y, t0, t1, { size, color: col, plate, stagger: .012, track: 4 });
function drops(t, P, a) { P.neck.updateWorldMatrix(true, false); for (let i = 0; i < 5; i++) { const k = (t * 1.1 + i * .23) % 1, s = i % 2 ? 1 : -1, [x, y] = toScreen(P.neck.localToWorld(V(s * (.13 + .1 * k), .27 - .2 * k * k + .06 * Math.sin(k * 3), .08))); g.save(); g.globalAlpha = a * (1 - k * .7); g.fillStyle = '#a8e4ff'; g.strokeStyle = 'rgba(20,60,90,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 34); g.quadraticCurveTo(x + 24, y + 4, x, y + 16); g.quadraticCurveTo(x - 24, y + 4, x, y - 34); g.fill(); g.stroke(); g.restore(); } }
function hud(t, sh) {
  g.clearRect(0, 0, W, H); for (const k in shown) delete shown[k];
  const id = sh.id;
  for (const [t0, s] of [[T.glitch1, 1], [T.glitch2, 2]]) glitchFx(t, t > t0 - .22 && t < t0 + .3 ? 1 - .5 * Math.abs(t - t0) / .3 : 0, s); if (id === 'wajah') glitchFx(t, t < .16 ? .5 : t > 1.0 ? .8 : 0, 3); if (id === 'chip') glitchFx(t, t > sh.t1 - .12 ? .6 : 0, 4);
  // title card over the hook
  if (t < 5.0) { const a = 1 - ss(seg(t, 4.75, 5.0)); g.save(); g.globalAlpha = a; const gr = g.createLinearGradient(0, 0, 0, 640); const dk = t > 3.7 ? .96 : .78; gr.addColorStop(0, `rgba(4,10,18,${dk})`); if (t > 3.7) gr.addColorStop(.68, 'rgba(4,10,18,.88)'); gr.addColorStop(1, 'rgba(4,10,18,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 640); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; const k = t < .12 ? lerp(1.25, 1, eo(t / .12)) : 1; g.translate(W / 2, 270); g.scale(k, k); g.font = '600 66px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.fillText('KALAU JENSEN HUANG', 0, -80); g.font = '600 92px "Josefin Sans"'; g.fillStyle = '#ffd45a'; g.fillText('JADI KETUA', 0, 12); g.fillText('KOPERASI DESA', 0, 112); g.restore(); if (a > .99) shown.judul = { text: 'KALAU JENSEN HUANG JADI KETUA KOPERASI DESA', box: [140, 140, W - 140, 440] }; }
  if (t < 6.7) { g.save(); g.font = '600 34px Quicksand'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText('Parodi, cerita fiksi').width; const y = t < 5 ? 470 : 200; rr(W / 2 - w / 2 - 26, y - 30, w + 52, 60, 30, 'rgba(6,12,22,.88)'); g.fillStyle = '#e4f4f0'; g.fillText('Parodi, cerita fiksi', W / 2, y + 1); g.restore(); shown.parodi = { text: 'Parodi, cerita fiksi', box: [W / 2 - w / 2, y - 25, W / 2 + w / 2, y + 25] }; }
  if (id === 'karung' && t > T.gpu + .1) report3D('ad', 'MAU GPU?', DF.ad, 1.0, .5);
  const FC = ['#1d2330', 'rgba(255,212,90,.96)']; if (id === 'ubah' || id === 'login') { plateTxt(t, 'faceid1', 'BELI BERAS', 250, 84, ...FC, 11.55, sh.t1 + .15); plateTxt(t, 'faceid2', 'HARUS FACE ID?', 380, 84, ...FC, 11.7, sh.t1 + .15); if (shown.faceid2) { shown.faceid = { text: 'BELI BERAS HARUS FACE ID?', box: [100, 160, W - 100, 400] }; } delete shown.faceid1; delete shown.faceid2; }
  if (id === 'latih') reportRect('latih', 'TRAINING AI 0%', IFU.load.face, 1.7, .99, 1100, 640, 90, 70, 1010, 600);
  if (id === 'bingung' && t > 32.65) { const c = ['#ffffff', 'rgba(206,34,44,.95)']; plateTxt(t, 'c1', 'SAYA CUMA MAU', 260, 88, ...c, 32.65, 40); plateTxt(t, 'c2', 'BELI PUPUK!', 400, 104, ...c, 32.7, 40); if (shown.c2) shown.cuma = { text: 'SAYA CUMA MAU BELI PUPUK!', box: [100, 170, W - 100, 430] }; delete shown.c1; delete shown.c2; }
  if (id === 'jalan') { const c = ['#ffffff', 'rgba(24,84,60,.94)'], S = ['PETANI', 'KOPERASI', 'PASAR']; S.forEach((s, i) => plateTxt(t, 'p' + i, s, 230 + i * 165, 76, i === 1 ? '#1d2330' : '#ffffff', i === 1 ? 'rgba(255,212,90,.96)' : c[1], 43.5 + i * .16, 60)); for (let i = 0; i < 2; i++) { const a = seg(t, 43.75 + i * .16, 43.95 + i * .16), y = 262 + i * 165; g.save(); g.globalAlpha = a; g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.lineCap = 'round'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W / 2, y + 40); g.moveTo(W / 2 - 17, y + 24); g.lineTo(W / 2, y + 42); g.lineTo(W / 2 + 17, y + 24); g.stroke(); g.restore(); } if (shown.p2) shown.alur = { text: 'PETANI KOPERASI PASAR', box: [250, 150, W - 250, 580] }; for (const k of ['p0', 'p1', 'p2']) delete shown[k]; }
  if (id === 'harga') reportRect('harga', 'HARGA PUPUK SAMA BUAT SEMUA', IT.board.face, 2.1, 1.455, 1300, 900, 100, 80, 1200, 790);
  if (id === 'stok') { reportRect('stok', 'STOK GUDANG BERAS MINYAK PUPUK', IT.dash.face, 1.36, 1.7, 1200, 1500, 70, 40, 1130, 1420); if (t >= T.hilang) stampTag(t, 'hilang', '−1 KARUNG', W / 2, 260, T.hilang, 70, { size: 96, rot: -.05 }); }
  if (id === 'bendahara' && t > T.bendahara - .1) { const k = ss(seg(t, T.bendahara - .1, T.bendahara + .15)), [x, y] = toScreen(I_(1.55, 1.35, -.4)); g.save(); const gr = g.createRadialGradient(x, y, 260, x, y, 900); gr.addColorStop(0, 'rgba(8,6,14,0)'); gr.addColorStop(1, `rgba(8,6,14,${.72 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); drops(t, BEN, k); }
  if (id === 'rumah' && t > T.panas && t < T.panas + .5) { const [x, y] = toScreen(R_(0, 1.0, .72)), k = (t - T.panas) / .5; g.save(); g.lineCap = 'round'; g.strokeStyle = `rgba(255,120,40,${1 - k})`; g.lineWidth = 12; for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .36, r0 = 190 + 200 * eo(k); g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * (r0 + 80 * (1 - k)), y + Math.sin(a) * (r0 + 80 * (1 - k))); g.stroke(); } g.restore(); }
  if (id === 'warga' && t >= T.beku) { const k = Math.min(1, seg(t, T.beku, T.beku + .1)); g.save(); const gr = g.createLinearGradient(0, 0, 0, 760); gr.addColorStop(0, 'rgba(4,10,18,.97)'); gr.addColorStop(.62, 'rgba(4,10,18,.9)'); gr.addColorStop(1, 'rgba(4,10,18,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, 760); g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(W / 2, 330); const s = lerp(1.7, 1, eo(k)); g.scale(s, s); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.font = '600 140px "Josefin Sans"'; g.fillStyle = '#5af0d0'; g.fillText('INOVASI', 0, -130); g.font = '600 76px "Josefin Sans"'; g.fillStyle = '#ffffff'; g.fillText('ATAU', 0, -14); g.font = '600 140px "Josefin Sans"'; g.fillStyle = '#ffd45a'; g.fillText('ANOMALI?', 0, 110); g.restore(); if (k >= 1) shown.akhir = { text: 'INOVASI ATAU ANOMALI?', box: [180, 120, W - 180, 520] }; }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 190, 0, SUB_Y + 190), k = ss(seg(t, L.cue[0], L.cue[0] + .15)); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.5 * k})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 190, W, 380); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1]))), lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left'; const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    riceIcon(x0 + 14, SUB_Y - 2 - (lines.length - 1) * 29, 24);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = L.id === 'l8' || L.id === 'l20' ? '#9af8e4' : L.id === 'l7' || L.id === 'l9' ? '#ffdc90' : '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); }); g.restore();
  }
}

// —————————————————— render(t) ——————————————————
function render(t) {
  const sh = shotAt(t), id = sh.id; placeAll(t, sh); cam(t, sh);
  if (QS.get('cam')) { const a = QS.get('cam').split('_').map(Number); look(V(a[0], a[1], a[2]), V(a[3], a[4], a[5]), a[6]); }
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  let shake = 0; for (const [q, k] of [[.02, .008], [T.glitch1, .012], [T.glitch2, .012], [T.putus, .012], [T.panas, .012], [T.beku, .01]]) if (t >= q && t < q + 1) shake += k * Math.exp(-(t - q) * 7);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 71); camera.rotation.y += shake * Math.sin(t * 53 + 1); }
  camera.fov = CAM.fov; camera.near = CAM.pos.distanceTo(CAM.tg) < 1.5 ? .02 : .06; camera.far = 300; camera.updateProjectionMatrix();
  const L = LIT[litOf(t, id)]; hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4]; key.color.set(L[5]); key.intensity = L[6]; rim.color.set(L[8]); rim.intensity = L[9];
  const tg = CAM.tg.clone(), ex = clamp(CAM.pos.distanceTo(tg) * .95 + 1.5, 2, 13);
  key.position.copy(tg).add(V(...L[7]).normalize().multiplyScalar(30)); key.target.position.copy(tg); key.castShadow = true;
  const inside = setOf(id) === 'in'; if (inside) key.position.copy(tg).add(V(...L[7]).normalize().multiplyScalar(3.1)); Object.assign(key.shadow.camera, { left: -ex, right: ex, top: ex, bottom: -ex, near: inside ? .05 : 5, far: inside ? 12 : 80 }); key.shadow.camera.updateProjectionMatrix(); rim.position.set(tg.x - 25, tg.y + 8, tg.z - 25); if (litOf(t, id) === 'labr') rim.position.z = tg.z + 25; rim.target.position.copy(tg);
  const c = post.comp; c.zen.value.set(L[0]); c.hor.value.set(L[1]); c.stars.value = 0; c.time.value = t; c.hz0.value = 34; c.hz1.value = 190; c.focus.value = CAM.focus; c.aperture.value = CAM.ap; c.maxCoc.value = 1;
  const gd = post.grade, fz = id === 'warga' && t >= T.beku; gd.sat.value = fz ? .8 : 1.1; gd.contrast.value = id === 'serius' ? .2 : .13; gd.lift.value.setRGB(0, .012, .025); gd.vig.value = id === 'serius' || id === 'wajah' || fz ? .4 : .22; gd.tint.value.setRGB(1.03, .99, .95); if (futureAt(t, id) && id !== 'warga') gd.tint.value.setRGB(.98, 1.01, 1.02);
  gd.flash.value = fz ? .7 * Math.exp(-(t - T.beku) * 11) : [T.glitch1, T.glitch2].some(q => t >= q && t < q + .08) ? .35 : id === 'serius' ? .3 * Math.exp(-(t - sh.t0) * 10) : 0;
  post.composer.render(); hud(t, sh);
}
window.render = render; window.DUR = DUR; window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
for (const tx of TEXS) { const k = tx.key; tx.key = null; tx.set(k ?? 'init'); }
render(+(QS.get('t') ?? 0));
window.READY = true;

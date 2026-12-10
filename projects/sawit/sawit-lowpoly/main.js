// 11 Pemain MU vs 1 Biji Sawit — Low-poly stadium, football-broadcast parody (9:16, 74.5 s)
// A generic red stadium (no real club crest, sponsor, player or ground is depicted). Pitch along x: the red team's goal at x = −32,
// the seed's (empty) goal at x = +32. Perspective camera per shot (hard cuts), depth of field for the close-ups; render(t) is pure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, shotAt, pop, subAt, shotTime, shotsAt, clockAt, BARRAGE_N } from './timeline.js';
import { makePost } from './post.js';

const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, .03, 700);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .35, aoScale: 1.2, aoThickness: .6 });
post.bloom.strength = .45; post.bloom.threshold = .92; post.bloom.radius = .5;
const rnd = mulberry(1107);
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (k, s = 1) => { const x = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .85, ...o });
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 });
const GLOW = hex => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(2.6), toneMapped: false });

// —————————————————— stadium ——————————————————
const PX = 32, PZ = 20;                       // half length / half width of the pitch
{ // grass: mown stripes + apron, all merged
  const parts = [];
  for (let i = 0; i < 14; i++) { const x0 = -36 + i * (72 / 14); parts.push(paint(new THREE.BoxGeometry(72 / 14, .2, 50).translate(x0 + 36 / 14, -.1, 0), i % 2 ? '#4f9a45' : '#5aa84e')); }
  parts.push(paint(new THREE.BoxGeometry(110, .2, 90).translate(0, -.12, 0), '#3e7a3a'));
  scene.add(mesh(mergeGeometries(parts), VC, false));
  // white lines
  const L = [], w = .12, ln = (x0, z0, x1, z1) => { const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz); L.push(paint(new THREE.BoxGeometry(len + w, .02, w).rotateY(-Math.atan2(dz, dx)).translate((x0 + x1) / 2, .012, (z0 + z1) / 2), '#f4f6f0')); };
  ln(-PX, -PZ, PX, -PZ); ln(-PX, PZ, PX, PZ); ln(-PX, -PZ, -PX, PZ); ln(PX, -PZ, PX, PZ); ln(0, -PZ, 0, PZ);
  for (const s of [-1, 1]) {
    ln(s * PX, -10, s * (PX - 10), -10); ln(s * PX, 10, s * (PX - 10), 10); ln(s * (PX - 10), -10, s * (PX - 10), 10);
    ln(s * PX, -4.6, s * (PX - 3.5), -4.6); ln(s * PX, 4.6, s * (PX - 3.5), 4.6); ln(s * (PX - 3.5), -4.6, s * (PX - 3.5), 4.6);
    L.push(paint(new THREE.CylinderGeometry(.13, .13, .02, 10).translate(s * (PX - 7), .012, 0), '#f4f6f0'));
  }
  L.push(paint(new THREE.RingGeometry(5.9, 6.02, 56).rotateX(-Math.PI / 2).translate(0, .013, 0), '#f4f6f0'));
  L.push(paint(new THREE.CylinderGeometry(.14, .14, .02, 10).translate(0, .012, 0), '#f4f6f0'));
  const lm = mesh(mergeGeometries(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), false); scene.add(lm);
}
// stands: 12 stepped rows on all four sides, a roof with a floodlight strip, a back wall
const ROWS = 12, ROW_D = .85, ROW_H = .5;
const crowdSpots = [];
{
  const parts = [], roof = [], glow = [];
  const side = (axis, sgn, len, off) => {   // axis 'z' = long sides (rows run along x), 'x' = ends
    for (let r = 0; r < ROWS; r++) {
      const d = off + r * ROW_D, h = 1.1 + r * ROW_H;
      const g = new THREE.BoxGeometry(axis === 'z' ? len : ROW_D, h, axis === 'z' ? ROW_D : len);
      g.translate(axis === 'z' ? 0 : sgn * (d + ROW_D / 2), h / 2, axis === 'z' ? sgn * (d + ROW_D / 2) : 0);
      parts.push(paint(g, r % 2 ? '#a51d27' : '#b8232e'));
      const n = Math.floor(len / .62);
      for (let i = 0; i < n; i++) { const u = -len / 2 + (i + .5) * len / n + (hash(i, r) - .5) * .12; if (hash(i * 3 + r, axis === 'z' ? 7 : 9) < .06) continue;
        crowdSpots.push(axis === 'z' ? [u, h, sgn * (d + ROW_D * .55), sgn > 0 ? Math.PI : 0, r] : [sgn * (d + ROW_D * .55), h, u, -sgn * Math.PI / 2, r]); }
    }
    const back = off + ROWS * ROW_D, top = 1.1 + ROWS * ROW_H;
    const wall = new THREE.BoxGeometry(axis === 'z' ? len : 1, top + 5, axis === 'z' ? 1 : len); wall.translate(axis === 'z' ? 0 : sgn * (back + .5), (top + 5) / 2, axis === 'z' ? sgn * (back + .5) : 0); parts.push(paint(wall, '#5b1d24'));
    const rf = new THREE.BoxGeometry(axis === 'z' ? len + 2 : 9, .35, axis === 'z' ? 9 : len + 2); rf.translate(axis === 'z' ? 0 : sgn * (back - 3.5), top + 4.6, axis === 'z' ? sgn * (back - 3.5) : 0); roof.push(paint(rf, '#2b2f38'));
    const st = new THREE.BoxGeometry(axis === 'z' ? len : .35, .3, axis === 'z' ? .35 : len); st.translate(axis === 'z' ? 0 : sgn * (back - 7.9), top + 4.3, axis === 'z' ? sgn * (back - 7.9) : 0); glow.push(st);
    // advertising boards (plain LED colours, no brands)
    for (let i = 0; i < Math.floor(len / 6); i++) { const u = -len / 2 + 3 + i * 6, b = new THREE.BoxGeometry(axis === 'z' ? 5.8 : .15, .9, axis === 'z' ? .15 : 5.8); b.translate(axis === 'z' ? u : sgn * (off - 1.6), .45, axis === 'z' ? sgn * (off - 1.6) : u); parts.push(paint(b, ['#d8283a', '#f2f2f2', '#1f2a44', '#f4a63a'][i % 4])); }
  };
  side('z', 1, 82, PZ + 4.5); side('z', -1, 82, PZ + 4.5); side('x', 1, 52, PX + 6); side('x', -1, 52, PX + 6);
  scene.add(mesh(mergeGeometries(parts), VC, false));
  const rm = mesh(mergeGeometries(roof), VC, false); scene.add(rm);
  scene.add(new THREE.Mesh(mergeGeometries(glow), GLOW('#fff4dc')));
  // four floodlight masts at the corners
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const m = mesh(new THREE.CylinderGeometry(.35, .5, 26, 6), M('#6a6f7a')); m.position.set(sx * 46, 13, sz * 36); scene.add(m);
    const head = mesh(new THREE.BoxGeometry(5, 3, .6), M('#3a3f4a')); head.position.set(sx * 46, 26.5, sz * 36); head.lookAt(0, 0, 0); scene.add(head);
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.4), GLOW('#fffbe8')); lamp.position.copy(head.position).add(V(-sx, -.5, -sz).normalize().multiplyScalar(.4)); lamp.lookAt(0, 0, 0); scene.add(lamp);
  }
  // dugout on the near touchline
  const dg = new THREE.Group(); dg.position.set(-2, 0, PZ + 3.2);
  const dback = mesh(new THREE.BoxGeometry(7, 2.2, .2), M('#cfd3da')); dback.position.set(0, 1.1, 1); dg.add(dback);
  const droof = mesh(new THREE.BoxGeometry(7.2, .15, 2.3), M('#cfd3da', { transparent: true, opacity: .8 })); droof.position.set(0, 2.2, 0); dg.add(droof);
  for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(.9, .5, .5), M('#c8202c')); s.position.set(-2.8 + i * 1.1, .4, .6); dg.add(s); }
  scene.add(dg);
}
// crowd: bodies + heads, two instanced meshes (colour per instance)
const NC = crowdSpots.length;
const crowdBody = new THREE.InstancedMesh(new THREE.BoxGeometry(.44, .55, .3).translate(0, .3, 0), M('#ffffff'), NC);
const crowdHead = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.13, 0).translate(0, .72, 0), M('#ffffff'), NC);
const crowdArm = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .1, .1).translate(0, .95, 0), M('#ffffff'), NC);
{
  const SH = ['#d42a2a', '#d42a2a', '#c71f2b', '#e23636', '#d42a2a', '#f3f3f3', '#1d1d24', '#f2c230', '#ef7f22', '#25325a'], SK = ['#e8b48e', '#c98d62', '#8d5a3b', '#f2c9a5', '#6b4429'];
  const c = new THREE.Color();
  crowdSpots.forEach((s, i) => { c.set(SH[Math.floor(hash(i, 2) * SH.length)]).offsetHSL(0, 0, (hash(i, 3) - .5) * .08); crowdBody.setColorAt(i, c); crowdArm.setColorAt(i, c); c.set(SK[Math.floor(hash(i, 4) * SK.length)]); crowdHead.setColorAt(i, c); });
  for (const m of [crowdBody, crowdHead, crowdArm]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; scene.add(m); }
}
const _o = new THREE.Object3D();
function crowd(t, excite, speed = 1) {   // excite 0 = idle sway, 1 = everyone jumping with arms up
  const tt = t * speed;
  for (let i = 0; i < NC; i++) {
    const [x, y, z, ry] = crowdSpots[i], ph = hash(i, 5) * TAU, f = 1.6 + hash(i, 6) * .8;
    const jump = excite * Math.max(0, Math.sin(tt * f * 3.2 + ph)) * (.25 + .2 * hash(i, 8));
    _o.position.set(x, y + .02 * Math.sin(tt * f + ph) + jump, z); _o.rotation.set(0, ry + .1 * Math.sin(tt * .7 + ph), 0); _o.scale.set(1, 1, 1); _o.updateMatrix();
    crowdBody.setMatrixAt(i, _o.matrix); crowdHead.setMatrixAt(i, _o.matrix);
    const arms = clamp(excite * 1.4 * (.5 + .5 * Math.sin(tt * f * 3.2 + ph + 1.2)) + (excite > 0 ? 0 : 0), 0, 1);
    _o.scale.set(1, 1, 1); _o.position.y += -.35 + .45 * arms; _o.rotation.z = (hash(i, 9) - .5) * .4 * arms; _o.updateMatrix(); crowdArm.setMatrixAt(i, _o.matrix);
  }
  crowdBody.instanceMatrix.needsUpdate = crowdHead.instanceMatrix.needsUpdate = crowdArm.instanceMatrix.needsUpdate = true;
}
// camera flashes in the stands (goal)
const flashes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(4), toneMapped: false }), 80);
flashes.frustumCulled = false; flashes.count = 0; scene.add(flashes);
function flashCrowd(t, rate) {
  let n = 0;
  for (let k = 0; k < 80 && rate > 0; k++) {
    const per = .9 + hash(k, 11) * 1.4, ph = hash(k, 12) * per, s = ((t + ph) % per) / per;
    if (s > .06 || hash(k + Math.floor((t + ph) / per) * 17, 13) > rate) continue;
    const i = Math.floor(hash(k + Math.floor((t + ph) / per), 14) * NC), [x, y, z] = crowdSpots[i];
    _o.position.set(x, y + .8, z); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1.2 * (1 - s / .06) + .2); _o.updateMatrix(); flashes.setMatrixAt(n++, _o.matrix);
  }
  flashes.count = n; flashes.instanceMatrix.needsUpdate = true;
}

// goals: posts + nets (the red team's goal at −x has a net that can bulge)
const GW = 3.66, GH = 2.44, GD = 2.0;
const POST = M('#f6f6f2', { roughness: .4 });
const nets = [];
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.x = s * PX; scene.add(g);
  for (const z of [-GW, GW]) { const p = mesh(new THREE.CylinderGeometry(.06, .06, GH, 8), POST); p.position.set(0, GH / 2, z); g.add(p); }
  const bar = mesh(new THREE.CylinderGeometry(.06, .06, 2 * GW + .12, 8), POST); bar.rotation.x = Math.PI / 2; bar.position.y = GH; g.add(bar);
  for (const z of [-GW, GW]) { const b = mesh(new THREE.CylinderGeometry(.03, .03, GD, 5), POST); b.rotation.z = Math.PI / 2; b.position.set(s * GD / 2, GH * .85, z); g.add(b); }
  // net: line grid over back, roof and sides; positions recomputed when it bulges
  const pts = [];
  const NU = 30, NV = 12, segs = [];
  // back plane (u along z, v along y)
  for (let i = 0; i <= NU; i++) for (let j = 0; j < NV; j++) segs.push(['b', i / NU, j / NV, i / NU, (j + 1) / NV]);
  for (let j = 0; j <= NV; j++) for (let i = 0; i < NU; i++) segs.push(['b', i / NU, j / NV, (i + 1) / NU, j / NV]);
  // roof (u along z, v from crossbar to back)
  for (let i = 0; i <= NU; i += 2) segs.push(['r', i / NU, 0, i / NU, 1]);
  for (let j = 0; j <= 8; j++) segs.push(['r', 0, j / 8, 1, j / 8]);
  // sides
  for (const zs of [0, 1]) { for (let j = 0; j <= 8; j++) segs.push(['s' + zs, 0, j / 8, 1, j / 8]); for (let i = 0; i <= 8; i++) segs.push(['s' + zs, i / 8, 0, i / 8, 1]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs.length * 6), 3));
  const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#f2f2f2', transparent: true, opacity: .75 })); line.frustumCulled = false; g.add(line);
  const net = { s, segs, geo, bulge: null };
  net.point = (kind, u, v, out) => {
    const d = s * GD;
    if (kind === 'b') { out.set(d, v * GH * .85, lerp(-GW, GW, u)); if (net.bulge) { const { z, y, a } = net.bulge; const r2 = (out.z - z) ** 2 + (out.y - y) ** 2; out.x += s * a * Math.exp(-r2 / .9) * (out.y > .02 ? 1 : .2); } }
    else if (kind === 'r') out.set(lerp(0, d, v), lerp(GH, GH * .85, v), lerp(-GW, GW, u));
    else { const z = kind === 's0' ? -GW : GW; out.set(lerp(0, d, u), lerp(0, lerp(GH, GH * .85, u), v), z); }
    return out;
  };
  net.update = () => { const a = geo.attributes.position, p = V(); segs.forEach((sg, i) => { net.point(sg[0], sg[1], sg[2], p); a.setXYZ(i * 2, p.x, p.y, p.z); net.point(sg[0], sg[3], sg[4], p); a.setXYZ(i * 2 + 1, p.x, p.y, p.z); }); a.needsUpdate = true; };
  net.update(); nets.push(net);
}
const NET_MU = nets[0];

// tufts of grass near the seed's spots (they sway)
const tufts = [];
function tuft(x, z, n = 7) { const g = new THREE.Group(); g.position.set(x, 0, z); for (let k = 0; k < n; k++) { const h = .05 + hash(k, x) * .06; const b = mesh(new THREE.ConeGeometry(.008, h, 3), M(hash(k, z) > .5 ? '#5fb04f' : '#4c9c43'), false); b.position.set((hash(k, 3 + x) - .5) * .09, h / 2, (hash(k, 4 + z) - .5) * .09); b.rotation.z = (hash(k, 5) - .5) * .5; g.add(b); } scene.add(g); tufts.push(g); }
const SEED_HOME = V(2.8, 0, 0), SEED_HERO = V(-30.4, 0, 0);
for (const [x, z] of [[2.95, -.12], [2.62, .1], [2.9, .2], [2.7, -.22], [-30.2, .2], [-30.6, -.15], [-30.25, -.22], [-30.55, .18]]) tuft(x, z);

// —————————————————— the seed (brondolan, ~4× life size so it reads in wide shots) ——————————————————
const SEED_L = .085, SEED_R = .058;   // half length (along local y), radius
const seed = new THREE.Group(); scene.add(seed);
{
  const g = new THREE.SphereGeometry(1, 12, 10).toNonIndexed(); const p = g.attributes.position, col = new Float32Array(p.count * 3);
  const cB = new THREE.Color('#f4b13c'), cM = new THREE.Color('#de4a1c'), cT = new THREE.Color('#2a0c10'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = y > 0 ? 1 - .25 * y : 1;   // slightly pointed tip
    p.setXYZ(i, x * SEED_R * k, y * SEED_L, z * SEED_R * k);
  }
  for (let f = 0; f < p.count; f += 3) {   // colour per face (flat): base yellow-orange → red → black tip
    const y = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3 / SEED_L;
    if (y < -.2) c.copy(cB).lerp(cM, ss((y + 1) / .8)); else c.copy(cM).lerp(cT, ss((y - .05) / .55));
    c.offsetHSL(0, 0, (hash(f, 21) - .5) * .04);
    for (let j = 0; j < 3; j++) c.toArray(col, (f + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const body = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .22, metalness: .05 }));
  seed.add(body);
  for (let k = 0; k < 4; k++) { const s = mesh(new THREE.ConeGeometry(.018, .035, 3), M('#7a6a2a')); s.position.set(Math.cos(k * TAU / 4) * .02, -SEED_L - .004, Math.sin(k * TAU / 4) * .02); s.rotation.set(Math.PI + Math.sin(k * TAU / 4) * .5, 0, -Math.cos(k * TAU / 4) * .5); seed.add(s); }
}
const crown = new THREE.Group(); scene.add(crown);
{ const gold = M('#f5c242', { roughness: .25, metalness: .8, emissive: '#5a3a00', emissiveIntensity: .25 });
  const band = mesh(new THREE.CylinderGeometry(.05, .046, .03, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#f5c242', roughness: .25, metalness: .8, side: THREE.DoubleSide, flatShading: true })); crown.add(band);
  for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(.012, .04, 4), gold); sp.position.set(Math.cos(k * TAU / 5) * .048, .033, Math.sin(k * TAU / 5) * .048); crown.add(sp);
    const gem = mesh(new THREE.IcosahedronGeometry(.007, 0), M(['#e23a3a', '#2fb36a', '#3a6fe2'][k % 3], { roughness: .2 })); gem.position.set(Math.cos(k * TAU / 5) * .05, 0, Math.sin(k * TAU / 5) * .05); crown.add(gem); } }
crown.visible = false;
const trophy = new THREE.Group(); scene.add(trophy);
{ const gold = M('#f2c04a', { roughness: .22, metalness: .85, emissive: '#4a2f00', emissiveIntensity: .2 });
  const prof = [[.0, 0], [.07, 0], [.07, .03], [.03, .05], [.018, .12], [.02, .15], [.075, .2], [.085, .3], [.0, .3]].map(([r, y]) => new THREE.Vector2(r, y));
  trophy.add(mesh(new THREE.LatheGeometry(prof, 10), gold));
  for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.04, .008, 4, 8, Math.PI), gold); h.position.set(s * .085, .25, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; trophy.add(h); }
  const base = mesh(new THREE.BoxGeometry(.12, .04, .12), M('#3a2a1e')); base.position.y = -.02; trophy.add(base); }
trophy.visible = false;
// confetti
const NCF = 420;
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.035, .02), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: .5, metalness: .3, emissive: '#222', emissiveIntensity: .4 }), NCF);
{ const c = new THREE.Color(), CL = ['#f5c242', '#e23a3a', '#ffffff', '#2fb36a', '#f08a2a', '#f5c242']; for (let i = 0; i < NCF; i++) { c.set(CL[i % CL.length]); confetti.setColorAt(i, c); } }
confetti.frustumCulled = false; confetti.count = 0; scene.add(confetti);
function confettiAt(t, t0, c, span) {
  let n = 0; if (t < t0) { confetti.count = 0; return; }
  for (let i = 0; i < NCF; i++) {
    const s = t - t0 - hash(i, 31) * 1.2; if (s < 0) continue;
    const fall = (s * (.35 + .2 * hash(i, 32))) % 2.4;
    _o.position.set(c.x + (hash(i, 33) - .5) * span + .05 * Math.sin(s * 2 + i), c.y + 1.6 - fall, c.z + (hash(i, 34) - .5) * span + .05 * Math.cos(s * 1.7 + i));
    _o.rotation.set(s * (3 + 4 * hash(i, 35)), s * 2 + i, s * (2 + 3 * hash(i, 36))); _o.scale.setScalar(1); _o.updateMatrix(); confetti.setMatrixAt(n++, _o.matrix);
  }
  confetti.count = n; confetti.instanceMatrix.needsUpdate = true;
}

// —————————————————— balls ——————————————————
const ballGeo = (() => { const g = new THREE.IcosahedronGeometry(.11, 2).toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3);
  const ico = new THREE.IcosahedronGeometry(1, 0), iv = []; const ip = ico.attributes.position; for (let i = 0; i < ip.count; i++) { const v = V(ip.getX(i), ip.getY(i), ip.getZ(i)).normalize(); if (!iv.some(w => w.distanceTo(v) < .01)) iv.push(v); }
  for (let f = 0; f < p.count; f += 3) { const c = V(); for (let j = 0; j < 3; j++) c.add(V(p.getX(f + j), p.getY(f + j), p.getZ(f + j))); c.normalize(); const black = iv.some(v => v.dot(c) > .955);
    for (let j = 0; j < 3; j++) (black ? new THREE.Color('#1c1c22') : new THREE.Color('#f7f7f2')).toArray(col, (f + j) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; })();
const BALLMAT = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .5 });
const balls = Array.from({ length: 14 }, () => { const b = mesh(ballGeo, BALLMAT); b.visible = false; scene.add(b); return b; });
let ballI = 0;
function ball(p, spin = 0) { if (ballI >= balls.length) return; const b = balls[ballI++]; b.visible = true; b.position.copy(p); b.rotation.set(spin * 1.3, spin, spin * .7); }

// —————————————————— people ——————————————————
const down = V(0, -1, 0);
const limb = (r1, r2, L, hex, seg = 6) => paint(new THREE.CylinderGeometry(r1, r2, L, seg).translate(0, -L / 2, 0), hex);
const SKINS = ['#e8b48e', '#c98d62', '#8d5a3b', '#f2c9a5', '#6b4429', '#d9a077'], HAIRS = ['#2a1d16', '#120d0b', '#6b4a2b', '#d6b46a', '#2a1d16'];
function person(o) {
  const skin = o.skin, shirt = o.shirt, shorts = o.shorts, socks = o.socks, boots = o.boots || '#151515';
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
  const torsoG = [paint(new THREE.CylinderGeometry(.22, .17, .58, 7).scale(1, 1, .62).translate(0, 1.22, 0), shirt)];
  if (o.coat) torsoG.push(paint(new THREE.CylinderGeometry(.2, .23, .55, 7).scale(1, 1, .7).translate(0, .78, 0), shirt));
  else torsoG.push(paint(new THREE.CylinderGeometry(.18, .19, .2, 7).scale(1, 1, .7).translate(0, .87, 0), shorts));
  if (o.number) torsoG.push(paint(new THREE.BoxGeometry(.16, .2, .01).translate(0, 1.27, -.115), o.number));
  body.add(mesh(mergeGeometries(torsoG), VC));
  const neck = new THREE.Group(); neck.position.set(0, 1.5, 0); body.add(neck);
  const headG = [paint(new THREE.CylinderGeometry(.05, .055, .08, 6).translate(0, .03, 0), skin), paint(new THREE.IcosahedronGeometry(.13, 1).scale(.92, 1.08, 1).translate(0, .16, 0), skin),
    paint(new THREE.IcosahedronGeometry(.03, 0).translate(0, .15, .125), skin),   // nose
    paint(new THREE.IcosahedronGeometry(.03, 0).scale(.6, 1, .6).translate(.12, .16, 0), skin), paint(new THREE.IcosahedronGeometry(.03, 0).scale(.6, 1, .6).translate(-.12, .16, 0), skin)];
  if (o.hair) headG.push(paint(new THREE.SphereGeometry(.136, 8, 5, 0, TAU, 0, Math.PI * .45).scale(.94, 1.08, 1.04).translate(0, .175, -.008), o.hair));
  neck.add(mesh(mergeGeometries(headG), VC));
  const DK = new THREE.MeshStandardMaterial({ color: '#16110f', roughness: .6 });
  const eyeW = new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: .4 });
  const face = {};
  face.eyes = [-1, 1].map(s => { const w = mesh(new THREE.SphereGeometry(.022, 8, 6).scale(1, 1, .5), eyeW, false); w.position.set(s * .046, .175, .113); const p = mesh(new THREE.SphereGeometry(.012, 6, 5), DK, false); p.position.set(0, 0, .009); w.add(p); neck.add(w); return w; });
  face.brows = [-1, 1].map(s => { const b = mesh(new THREE.BoxGeometry(.055, .014, .012), new THREE.MeshStandardMaterial({ color: o.hair || '#3a2a20', roughness: .8 }), false); b.position.set(s * .047, .212, .118); neck.add(b); return { b, s }; });
  face.mouth = mesh(new THREE.BoxGeometry(.06, .012, .012), DK, false); face.mouth.position.set(0, .095, .122); neck.add(face.mouth);
  const arms = [-1, 1].map(s => {   // s = +1 left (local +x), −1 right
    const sh = new THREE.Group(); sh.position.set(s * .25, 1.43, 0); body.add(sh);
    const ug = [limb(.06, .05, .16, shirt), limb(.045, .042, .3, o.sleeve || (o.coat ? shirt : skin))];
    if (o.armband && s > 0) ug.push(paint(new THREE.CylinderGeometry(.054, .054, .05, 7).translate(0, -.2, 0), '#f2c230'));
    sh.add(mesh(mergeGeometries(ug), VC));
    const el = new THREE.Group(); el.position.set(0, -.3, 0); sh.add(el);
    el.add(mesh(mergeGeometries([limb(.04, .035, .26, o.coat ? shirt : skin), paint(new THREE.IcosahedronGeometry(.05, 0).scale(.8, 1, .6).translate(0, -.29, 0), o.gloves || skin)]), VC));
    return { sh, el, s };
  });
  const legs = [-1, 1].map(s => {
    const hp = new THREE.Group(); hp.position.set(s * .1, .92, 0); body.add(hp);
    hp.add(mesh(mergeGeometries([limb(.085, .07, .42, o.coat ? o.trousers : skin)]), VC));
    const kn = new THREE.Group(); kn.position.set(0, -.42, 0); hp.add(kn);
    kn.add(mesh(mergeGeometries([limb(.065, .05, .41, o.coat ? o.trousers : socks), paint(new THREE.BoxGeometry(.1, .08, .25).translate(0, -.43, .06), boots)]), VC));
    return { hp, kn, s };
  });
  g.visible = false;
  return { g, body, neck, arms, legs, face, o };
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _d = V(), _e = V();
// two-bone IK: root pivot at S (body space), lengths a/b, reach target P, elbow bends toward `pole`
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
// o: pos, head (heading, rad), run {ph, amp}, walk, drop, lean, hands {L,R: V body-space}, feet {L,R}, look {yaw, pitch}, face {brow, open, smirk, wide}
function pose(P, o) {
  P.g.visible = true; P.g.position.copy(o.pos); P.g.rotation.set(0, o.head ?? 0, 0);
  const run = o.run, ph = run ? run.ph : 0, amp = run ? run.amp : 0;
  const bob = run ? Math.abs(Math.sin(ph)) * .05 * amp : 0, drop = o.drop ?? 0;
  P.body.position.set(0, bob - drop, 0); P.body.rotation.set((o.lean ?? 0) + amp * .12, 0, o.roll ?? 0);
  if (o.dive) { P.body.rotation.set(0, 0, o.dive.ang); P.body.position.set(o.dive.x ?? 0, o.dive.y ?? 0, 0); }
  // legs
  for (const L of P.legs) {
    const key = L.s > 0 ? 'L' : 'R', S = V(L.s * .1, HIP_Y, 0);
    let F = V(L.s * .11, .09 + drop, .02);
    if (run && amp > 0) { const p = ph + (L.s > 0 ? 0 : Math.PI); F = V(L.s * .11, .09 + drop - bob + .26 * amp * Math.max(0, Math.cos(p)) ** 1.5, .36 * amp * Math.sin(p)); }
    if (o.feet && o.feet[key]) F = o.feet[key].clone();
    ik(L.hp, L.kn, S, .42, .43, F, V(0, 0, 1));
  }
  // arms
  for (const A of P.arms) {
    const key = A.s > 0 ? 'L' : 'R', S = V(A.s * .25, 1.43, 0);
    let Hd = V(A.s * .27, .9, .03), pole = V(A.s * .3, 0, -1);
    if (run && amp > 0) { const p = ph + (A.s > 0 ? Math.PI : 0); Hd = V(A.s * .27, 1.1 + .06 * amp, .3 * amp * Math.sin(p) + .05); }
    if (o.hands && o.hands[key]) { const h = o.hands[key]; Hd = h.p || h; if (h.pole) pole = h.pole; }
    ik(A.sh, A.el, S, .3, .3, Hd, pole);
  }
  P.neck.rotation.set(o.look?.pitch ?? 0, o.look?.yaw ?? 0, o.look?.roll ?? 0);
  const f = o.face || {}, brow = f.brow ?? 0;
  for (const { b, s } of P.face.brows) { b.rotation.z = s * brow * .45; b.position.y = .212 + (brow < 0 ? -brow * .012 : -brow * .004) + (f.wide ?? 0) * .012; }
  const wide = f.wide ?? 0; for (const e of P.face.eyes) e.scale.set(1 + wide * .25, f.shut ? .15 : 1 + wide * .35, 1);
  const open = f.open ?? 0, sm = f.smirk ?? 0;
  P.face.mouth.scale.set(1 - open * .35 + sm * .2, 1 + open * 3.5, 1); P.face.mouth.rotation.z = sm * .3; P.face.mouth.position.x = sm * .01;
}
const RED = '#d1202f';
const kit = (i, extra = {}) => ({ skin: SKINS[i % SKINS.length], hair: i % 7 === 3 ? null : HAIRS[i % HAIRS.length], shirt: RED, shorts: '#f4f4f0', socks: '#141414', number: '#ffffff', ...extra });
const P = [];
P[0] = person(kit(0, { shirt: '#26b36b', shorts: '#14301f', socks: '#26b36b', gloves: '#f3f3f3', sleeve: '#26b36b', number: '#0f3b22' }));   // keeper
for (let i = 1; i <= 10; i++) P[i] = person(kit(i, i === 1 ? { armband: true } : {}));
P[11] = person({ skin: SKINS[3], hair: HAIRS[0], shirt: '#f2d43b', shorts: '#141414', socks: '#141414', sleeve: '#f2d43b' });   // referee
P[12] = person({ skin: SKINS[0], hair: '#9a9a9a', shirt: '#1f2638', shorts: '#1f2638', socks: '#1f2638', coat: true, trousers: '#1a1f2c' });   // coach
const CAPT = 1, STRIKER = 2, BEK = 3, KEEPER = 0, REF = 11, COACH = 12;
const hide = () => P.forEach(p => { p.g.visible = false; });
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const HT = {   // reusable hand targets (body space; +x = the person's left)
  head: { L: { p: V(.1, 1.86, .03), pole: V(1, .2, 0) }, R: { p: V(-.1, 1.86, .03), pole: V(-1, .2, 0) } },
  hips: { L: { p: V(.2, 1.0, -.02), pole: V(1, 0, -.3) }, R: { p: V(-.2, 1.0, -.02), pole: V(-1, 0, -.3) } },
  cross: { L: { p: V(-.12, 1.2, .2), pole: V(1, -.4, 0) }, R: { p: V(.12, 1.24, .22), pole: V(-1, -.4, 0) } },
  panic: { L: { p: V(.62, 1.7, .3), pole: V(1, -1, 0) }, R: { p: V(-.62, 1.7, .3), pole: V(-1, -1, 0) } },
  up: { L: { p: V(.3, 2.1, .2), pole: V(1, 0, -.5) }, R: { p: V(-.3, 2.1, .2), pole: V(-1, 0, -.5) } },
};
// MU formation (their half, facing +x)
const FORM = [[-30, 0], [-18, -9], [-18, -3], [-18, 3], [-18, 9], [-9, -10], [-9, -3.5], [-9, 3.5], [-9, 10], [-1.2, -2.2], [-.9, 2.6]];

// —————————————————— seed motion ——————————————————
const HIT = V(-19.12, .07, .95), GOALIN = V(-32.3, .78, -.35), NETP = V(-33.55, .55, -.4);
const rollX = t => lerp(2.8, HIT.x, Math.pow(seg(t, T.roll, T.hit), 1.6));
function seedAt(t) {   // → { p, q (quaternion), upright }
  const q = new THREE.Quaternion(), lie = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2);   // lying: long axis along z
  if (t < T.rock) return { p: SEED_HOME.clone().setY(SEED_R), q: lie.clone() };
  if (t < T.roll) { const w = .22 * Math.sin((t - T.rock) * 26) * ss(seg(t, T.rock, T.rock + .1)); return { p: SEED_HOME.clone().setY(SEED_R), q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), w).multiply(lie) }; }
  if (t < T.hit) { const x = rollX(t), z = lerp(0, HIT.z, ss(seg(t, T.roll, T.hit))); const ang = (2.8 - x) / SEED_R; return { p: V(x, SEED_R, z), q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), ang).multiply(lie) }; }
  if (t < T.line) { const u = seg(t, T.hit, T.line), p = HIT.clone().lerp(GOALIN, u); p.y = lerp(HIT.y, GOALIN.y, u) + 4 * 2.5 * u * (1 - u) * (1 - .25 * u);
    return { p, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(u * 9, u * 4, u * 6)).multiply(lie) }; }
  if (t < T.line + .4) { const u = eo(seg(t, T.line, T.line + .4)); return { p: GOALIN.clone().lerp(NETP, u), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(9 + u * 1.5, 4, 6)).multiply(lie) }; }
  const u = seg(t, T.line + .4, T.line + 1.1); const p = NETP.clone(); p.x = lerp(NETP.x, NETP.x + .15, u); p.y = Math.abs(Math.cos(u * 6)) * (1 - u) * .45 + SEED_R;
  return { p, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(10.5, 4, 6)).multiply(lie) };
}
function placeSeed(t, sh) {
  seed.visible = true; crown.visible = false; trophy.visible = false;
  if (['hero', 'goat'].includes(sh.id)) {
    seed.position.copy(SEED_HERO).setY(SEED_L + .01); seed.quaternion.setFromEuler(new THREE.Euler(0, .4 + .15 * Math.sin(t * .4), 0));
    return;
  }
  const s = seedAt(t); seed.position.copy(s.p); seed.quaternion.copy(s.q);
}

// —————————————————— lights & sky ——————————————————
const hemi = new THREE.HemisphereLight('#c7d3ff', '#3c5a2c', .9); scene.add(hemi);
const key = new THREE.DirectionalLight('#fff4e2', 2.6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 3; scene.add(key, key.target);
const rim = new THREE.DirectionalLight('#ffb070', 1.2); scene.add(rim, rim.target);
const C = h => new THREE.Color(h);
const SKY = {   // zenith, horizon, hemi sky, hemi ground, hemi I, key colour, key I, rim colour, rim I, stars
  eve: ['#3a5a9a', '#f6b77e', '#cfd8ff', '#4a6a34', .95, '#fff1dc', 2.6, '#ffb070', 1.1, 0],
  late: ['#1f2d5e', '#e07a4c', '#b8c2f0', '#3c5a2c', .8, '#fff0e0', 2.5, '#ff9a5a', 1.3, .15],
  night: ['#0c1236', '#5a3a72', '#9aa6e0', '#2a3e24', .7, '#f4f2ff', 2.7, '#ffcf8a', 1.4, .6],
};
const skyOf = t => t < T.late ? SKY.eve : t < T.ft ? SKY.late : SKY.night;

// —————————————————— cameras ——————————————————
let CAM = {};
function look(pos, tg, fov, ap = 0, focus = null) { CAM = { pos, tg, fov, ap, focus: focus ?? pos.distanceTo(tg) }; }
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1);
  const sd = seed.position;
  switch (sh.id) {
    case 'stadium': look(V(lerp(36, 30, eio(u)), lerp(15, 12, eio(u)), lerp(20, 16, eio(u))), V(-1, 1.2, 0), 52); break;
    case 'lineup': { const z = lerp(-6.2, -2.0, u); look(V(1.5, 1.62, z), V(-2.2, 1.5, z + 1.3), 40, .3); break; }
    case 'seed': look(V(lerp(3.42, 3.2, eio(u)), .075, lerp(.1, .05, u)), V(2.8, .062, 0), 34, 1, null); break;
    case 'warmup': look(V(lerp(-2, -3, u), 2.3, 9.5), V(-12, 1, -1), 44, .2); break;
    case 'tactics': look(V(-6.3, lerp(2.25, 2.2, u), lerp(11.7, 12.4, eio(u))), V(-6, 1.45, 17), 40, .35); break;
    case 'idle': look(V(lerp(3.75, 3.55, u), .2, .65), V(2.8, .07, 0), 34, .8); break;
    case 'coach': look(V(-2.25, 1.74, lerp(18.7, 19.0, u)), V(-2, 1.65, 21.2), 32, .5); break;
    case 'kickoff': look(V(lerp(12, 10.5, u), 3.6, 4.5), V(-4, .8, 0), 48, .15); break;
    case 'shoot': look(V(13 + 1.5 * u, 1.75, -6.5), V(28, 1.2, -1), 46, .15); break;
    case 'barrage': look(V(36.0, 1.3, .3 + .2 * Math.sin(u * 3)), V(20, 1.0, 0), 58, .25, 12); break;
    case 'frustrate': look(V(lerp(28, 27.2, u), 1.55, 6.4), V(23, 1.25, 0), 40, .35); break;
    case 'still': { const d = lerp(1.9, .42, eio(u)); look(V(SEED_HOME.x + d * .82, .05 + d * .14, d * .55), V(2.8, .06, 0), 34, 1); break; }
    case 'late': look(V(lerp(5.6, 5.1, u), .45, 1.2), V(-10, 1.1, 0), 40, .6, 3.2); break;
    case 'roll': { const lag = seedAt(Math.max(T.roll, t - .25)).p; const p = t < T.roll ? SEED_HOME.clone().setY(.06) : lag; look(V(p.x + .55, .14, p.z + .6), V(sd.x - .05, .06, sd.z), 36, .9); break; }
    case 'panic': { const x = seedAt(t).p.x; look(V(x - 2.6, .55, 2.4), V(-13.5 - 2 * u, 1.0, .6), 44, .35); break; }
    case 'converge': look(V(lerp(-6, -8, u), 11, 11), V(-15.5, 0, 0), 48); break;
    case 'contact': look(V(lerp(-18.3, -18.6, u), .55, lerp(3.7, 3.4, u)), V(-19.3, .55, .9), 42, .5); break;
    case 'slowmo': look(V(lerp(-23.2, -28.2, eio(u)), 1.7, 6.6), V(lerp(-23.4, -30.6, eio(u)), 1.55, 0), 52, .15); break;
    case 'goal': { const up = eio(seg(t, 52.0, sh.t1)); look(V(-35.7 + .4 * up, lerp(1.0, 3.2, up), lerp(-1.4, -3.5, up)), V(lerp(-33.2, -20, up), lerp(.6, 4, up), lerp(-.3, 0, up)), lerp(48, 62, up), lerp(.6, 0, up)); break; }
    case 'fulltime': look(V(lerp(-12.5, -11.5, u), lerp(3.0, 3.8, u), lerp(9.5, 11, u)), V(-18, 1.0, 0), 44, .2); break;
    case 'hero': look(V(-29.9, .04, .24), V(-30.4, .17, 0), 52, .45, .56); break;
    default: { const a = lerp(.5, 1.0, u), r = lerp(.72, .62, u); look(V(SEED_HERO.x + Math.cos(a) * r, .2, Math.sin(a) * r), V(SEED_HERO.x, .14, 0), 40, .7); break; }   // goat
  }
}

// —————————————————— tactics board (canvas texture) ——————————————————
const board = new THREE.Group(); board.position.set(-6, 0, 17); board.rotation.y = Math.PI; scene.add(board);
{
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 460; const b = cv.getContext('2d');
  b.fillStyle = '#f4f5f2'; b.fillRect(0, 0, 640, 460); b.strokeStyle = '#2f8a3e'; b.lineWidth = 5; b.strokeRect(30, 30, 580, 400); b.beginPath(); b.moveTo(320, 30); b.lineTo(320, 430); b.stroke(); b.beginPath(); b.arc(320, 230, 55, 0, TAU); b.stroke();
  b.strokeRect(30, 140, 70, 180); b.strokeRect(540, 140, 70, 180);
  const red = [[70, 230], [150, 110], [150, 190], [150, 270], [150, 350], [230, 90], [230, 180], [230, 280], [230, 370], [290, 190], [290, 270]];
  b.strokeStyle = '#d1202f'; b.lineWidth = 4;
  for (const [x, y] of red.slice(1)) { b.beginPath(); b.moveTo(x + 14, y); const tx = 430, ty = 230; b.quadraticCurveTo((x + tx) / 2, y - 30, tx - 18, ty + (y - ty) * .12); b.stroke(); }
  for (const [x, y] of red) { b.fillStyle = '#d1202f'; b.beginPath(); b.arc(x, y, 14, 0, TAU); b.fill(); }
  b.save(); b.translate(440, 230); b.rotate(.4); const gr = b.createLinearGradient(0, 14, 0, -14); gr.addColorStop(0, '#f4b13c'); gr.addColorStop(.55, '#de4a1c'); gr.addColorStop(1, '#2a0c10'); b.fillStyle = gr; b.beginPath(); b.ellipse(0, 0, 10, 15, 0, 0, TAU); b.fill(); b.restore();
  b.fillStyle = '#1b2a6a'; b.font = '700 44px "Josefin Sans", sans-serif'; b.fillText('11', 250, 445 - 8); b.fillText('1', 470, 300);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.08), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 })); face.position.set(0, 1.55, .03); board.add(face);
  const frame = mesh(new THREE.BoxGeometry(1.6, 1.18, .05), M('#2a2f3a')); frame.position.set(0, 1.55, 0); board.add(frame);
  for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(.025, .025, 1.6, 5), M('#2a2f3a')); l.position.set(s * .6, .8, -.15); l.rotation.x = .12; board.add(l); }
  board.userData.tex = tex;
}

// —————————————————— the people per shot ——————————————————
const runPh = (t, k, f = 7.5) => t * f + k * 1.7;
function placePeople(t, sh) {
  hide(); ballI = 0; balls.forEach(b => { b.visible = false; });
  const id = sh.id, u = seg(t, sh.t0, sh.t1);
  if (['stadium', 'lineup', 'seed'].includes(id)) {
    for (let k = 0; k < 11; k++) pose(P[k], { pos: V(-2.2, 0, -7.5 + k * 1.5), head: Math.PI / 2, face: { brow: .6 + .3 * hash(k, 1) }, hands: { L: { p: V(.22, .95, .12), pole: V(1, 0, -1) }, R: { p: V(-.22, .95, .12), pole: V(-1, 0, -1) } } });
    pose(P[REF], { pos: V(-2.2, 0, -9.3), head: Math.PI / 2 });
  }
  if (id === 'warmup') {
    for (let k = 1; k <= 10; k++) { const a = t * .5 + k * TAU / 10, c = V(-12, 0, -1.5); const p = V(c.x + Math.cos(a) * 5.5, 0, c.z + Math.sin(a) * 5.5); const hd = Math.atan2(-Math.sin(a), Math.cos(a));
      pose(P[k], { pos: p, head: hd, run: { ph: runPh(t, k, 6.5), amp: k % 3 === 0 ? 1.1 : .75 }, face: { brow: .4, smirk: k % 2 ? .5 : 0 } }); }
    pose(P[KEEPER], { pos: V(-17, 0, 2), head: Math.PI / 2 + .4, hands: HT.up, drop: .03 * Math.sin(t * 6) });
  }
  if (id === 'tactics') {
    pose(P[CAPT], { pos: V(-4.85, 0, 16.75), head: Math.PI - .25, look: { yaw: -.15 }, face: { brow: .8, open: .25 + .25 * Math.max(0, Math.sin(t * 9)) },
      hands: { L: { p: V(.62, 1.55, .32), pole: V(1, -1, 0) }, R: { p: V(-.12, 1.05, .2), pole: V(-1, 0, -.4) } } });
    for (let k = 2; k <= 9; k++) { const a = lerp(-150, -30, (k - 2) / 7) * DEG, p = V(-6 + 2.7 * Math.cos(a), 0, 17 + 2.7 * Math.sin(a));
      pose(P[k], { pos: p, head: headTo(p, V(-6, 0, 17)), face: { brow: .5, smirk: .5 }, hands: k % 3 === 0 ? HT.cross : k % 3 === 1 ? HT.hips : undefined, look: { pitch: -.05 } }); }
  }
  if (id === 'idle') { for (let k = 1; k <= 6; k++) pose(P[k], { pos: V(-3.5 - k * .8, 0, -3 + k * 1.1), head: Math.PI / 2, run: { ph: runPh(t, k, 5), amp: .3 } }); }
  if (id === 'coach') {
    const chew = Math.max(0, Math.sin(t * 7));
    pose(P[COACH], { pos: V(-2, 0, 21.2), head: Math.PI + .12, hands: HT.cross, look: { yaw: -.12 + .05 * Math.sin(t * .8), pitch: .05, roll: .04 }, face: { brow: -.25, smirk: .8, open: .12 * chew } });
  }
  if (id === 'kickoff') {
    FORM.forEach(([x, z], k) => pose(P[k], { pos: V(x, 0, z), head: Math.PI / 2, face: { brow: .6 } }));
    const kt = seg(t, T.kick - .35, T.kick + .2);
    pose(P[9], { pos: V(-.45, 0, -.35), head: Math.PI / 2 - .3, feet: kt > 0 && kt < 1 ? { R: V(-.11, .1 + .3 * Math.sin(kt * Math.PI), lerp(-.45, .45, eio(kt))) } : null, face: { brow: .6 } });
    const wh = t > T.whistle - .3 && t < T.whistle + .8;
    pose(P[REF], { pos: V(1.6, 0, -4), head: -.6, hands: wh ? { R: { p: V(-.02, 1.62, .2), pole: V(-1, -.5, 0) }, L: { p: V(.55, 1.95, .35), pole: V(1, 0, 0) } } : undefined });
    const bt = seg(t, T.kick, T.kick + 1.2), bp = V(lerp(-.2, -6, eo(bt)), .11, lerp(-.1, -3, eo(bt))); ball(bp, bt * 20);
    pose(P[5], { pos: V(-9 + 3 * seg(t, 18, 19.6), 0, -3.5), head: Math.PI / 2 + .3, run: { ph: runPh(t, 5), amp: t > 18 ? .7 : 0 } });
  }
  if (id === 'shoot') {
    const k1 = seg(t, T.shot1 - .3, T.shot1 + .15), k2 = seg(t, T.shot2 - .3, T.shot2 + .15);
    const p1 = V(lerp(17.5, 20.0, seg(t, sh.t0, T.shot1 - .05)), 0, lerp(-4.3, -3.2, seg(t, sh.t0, T.shot1)));
    pose(P[STRIKER], { pos: p1, head: Math.PI / 2 + .12, run: t < T.shot1 - .3 ? { ph: runPh(t, 2, 9), amp: 1 } : null, feet: k1 > 0 && k1 < 1 ? { R: V(-.11, .1 + .35 * Math.sin(k1 * Math.PI), lerp(-.5, .55, eio(k1))) } : null, face: { brow: .9, open: .3 }, look: { pitch: -.1 } });
    const p2 = V(lerp(19.6, 21.6, seg(t, 20.3, T.shot2 - .05)), 0, lerp(1, 2.2, seg(t, 20.3, T.shot2)));
    pose(P[4], { pos: p2, head: Math.PI / 2 + .25, run: t < T.shot2 - .3 ? { ph: runPh(t, 4, 9), amp: 1 } : null, feet: k2 > 0 && k2 < 1 ? { R: V(-.11, .1 + .35 * Math.sin(k2 * Math.PI), lerp(-.5, .55, eio(k2))) } : null, face: { brow: .9 } });
    for (const [k, x, z] of [[9, 24, -6], [10, 23.5, 5.5], [6, 17, 7]]) pose(P[k], { pos: V(x - 2 * (1 - u), 0, z), head: Math.PI / 2, run: { ph: runPh(t, k), amp: .8 } });
    if (t >= T.shot1) { const b = seg(t, T.shot1, T.shot1 + .75); ball(V(lerp(20.4, 34.5, b), .15 + 1.6 * Math.sin(Math.PI * b * .8), lerp(-3.15, -6.8, b)), b * 25); }
    if (t >= T.shot2) { const b = seg(t, T.shot2, T.shot2 + .55), r = seg(t, T.shot2 + .55, T.shot2 + 1.4);
      ball(r <= 0 ? V(lerp(22, 32, b), lerp(.15, 1.25, b), lerp(2.2, 3.58, b)) : V(lerp(32, 27, eo(r)), Math.abs(Math.sin(r * 5)) * 1.1 * (1 - r) + .11, lerp(3.58, 5.5, r)), b * 25 - r * 10); }
  }
  if (id === 'barrage' || id === 'frustrate') {
    // nine shooters around the box
    const spots = [];
    for (let j = 0; j < 9; j++) spots.push(V(18.5 + 5 * hash(j, 41), 0, -8 + 16 * (j / 8) + (hash(j, 42) - .5) * 1.5));
    if (id === 'barrage') {
      spots.forEach((p, j) => {
        let lastK = -1; for (let k = 2; k < 27; k++) if ((k - 2) % 9 === j && shotTime(k) - .3 <= t) lastK = k;
        const kt = lastK >= 0 ? seg(t, shotTime(lastK) - .3, shotTime(lastK) + .15) : 0;
        const hd = headTo(p, V(PX, 0, 0));
        pose(P[1 + j], { pos: p, head: hd, feet: kt > 0 && kt < 1 ? { R: V(-.11, .1 + .35 * Math.sin(kt * Math.PI), lerp(-.5, .55, eio(kt))) } : null, run: kt >= 1 || kt <= 0 ? { ph: runPh(t, j, 4), amp: .25 } : null, face: { brow: .9, open: .2 } });
      });
      for (let k = 2; k < 27; k++) {
        const t0 = shotTime(k), s = t - t0; if (s < 0 || s > 1.3) continue;
        const j = (k - 2) % 9, from = spots[j].clone().add(V(.4, .12, 0)), isPost = k === 9 || k === 17 || k === 24;
        const side = hash(k, 43) > .5 ? 1 : -1, over = hash(k, 44) < .35;
        const to = isPost ? V(PX, .6 + 1.4 * hash(k, 45), side * (GW - .08)) : over ? V(PX + 3, 3.1 + hash(k, 46) * 1.2, (hash(k, 47) - .5) * 5) : V(PX + 3, .4 + 1.6 * hash(k, 48), side * (GW + .7 + 1.8 * hash(k, 49)));
        const dur = from.distanceTo(to) / 22;
        if (s < dur) { const b = s / dur; const p = from.clone().lerp(to, b); p.y += .6 * Math.sin(Math.PI * b); ball(p, s * 30); }
        else if (isPost) { const r = clamp((s - dur) / .8); ball(V(lerp(PX, PX - 5, eo(r)), .11 + Math.abs(Math.sin(r * 6)) * (1 - r) * 1.2, to.z + side * 1.5 * r), -s * 12); }
      }
    } else {
      const fr = [[2, 24.5, -1.2, 'head', 0], [3, 23.2, 1.6, 'head', .45], [4, 25.6, 2.6, 'hips', 0], [5, 22.2, -3.2, 'head', 0], [6, 26.4, -2.8, 'hips', 0], [9, 21.0, .4, 'head', 0]];
      fr.forEach(([k, x, z, hn, dr], i) => pose(P[k], { pos: V(x, 0, z), head: Math.PI / 2 + 1.6 + (hash(i, 50) - .5) * 1.4, hands: HT[hn], drop: dr, feet: dr ? { L: V(.11, .09 + dr, .35), R: V(-.11, .06 + dr - .02, -.25) } : null,
        look: { pitch: hn === 'head' ? -.2 : .15 }, face: { brow: -.7, open: .35, shut: i === 1 } }));
      for (const [x, y, z] of [[33.2, .11, -1.8], [33.5, .11, 1.2], [33.1, .11, 2.9], [30.6, .11, 5.6], [33.4, .11, -3.1]]) ball(V(x, y, z));
    }
  }
  if (id === 'still' || id === 'late') {
    if (id === 'late') {
      for (let k = 1; k <= 10; k++) { const x = -6 + 13 * hash(k, 51), z = -8 + 16 * hash(k, 52); const w = (t - sh.t0) * .5;
        pose(P[k], { pos: V(x + w * (k % 2 ? 1 : -.3), 0, z), head: Math.PI / 2 + (hash(k, 53) - .5) * 2.4, run: { ph: runPh(t, k, 3.5), amp: .3 }, lean: k % 3 === 0 ? .35 : .1, hands: k % 3 === 0 ? { L: { p: V(.2, .62, .35), pole: V(1, 0, -.5) }, R: { p: V(-.2, .62, .35), pole: V(-1, 0, -.5) } } : undefined, face: { brow: -.4, open: .4, shut: k % 4 === 0 } }); }
      pose(P[KEEPER], { pos: V(-31, 0, 0), head: Math.PI / 2, face: { brow: -.3 } });
    }
  }
  if (['roll', 'panic', 'converge', 'contact', 'slowmo', 'goal'].includes(id)) {
    const slow = t > 46.1 && t < T.roar ? .3 : 1;
    // the defender ("bek") backpedals toward his goal, then sweeps at the seed
    const bk = ss(seg(t, T.panic, T.sweep - .2)), bx = lerp(-12, -19.47, bk), bpos = V(bx, 0, lerp(1.25, .85, bk));
    const sw = seg(t, T.sweep, T.hit + .25);
    pose(P[BEK], { pos: bpos, head: -Math.PI / 2 + Math.PI + .05 * Math.sin(t * 3), run: t > T.panic && t < T.sweep ? { ph: -runPh(t, 3, 7), amp: .6 } : null,
      hands: t > T.panic ? HT.panic : undefined, face: t > T.panic ? { brow: -1, open: 1, wide: 1 } : { brow: .3 },
      feet: sw > 0 && t < T.hit + 1.5 ? { R: V(-.1, .08 + .18 * Math.sin(Math.min(1, sw) * Math.PI), lerp(-.35, .5, eio(sw))) } : null, lean: sw > 0 ? -.1 : 0 });
    // the keeper comes out, then dives (a lob over him)
    const kx = t < T.keeper ? -31 : lerp(-31, -24.6, ss(seg(t, T.keeper, T.dive - .1)));
    const dv = seg(t, T.dive, T.dive + 1.6 / slow * .3);
    if (t < T.dive) pose(P[KEEPER], { pos: V(kx, 0, .1), head: Math.PI / 2, run: t > T.keeper ? { ph: runPh(t, 0, 8 * slow), amp: .9 } : null, hands: t > T.panic ? HT.panic : undefined, face: { brow: -.8, open: .6, wide: .6 } });
    else { const e = eo(dv), fall = ss(seg(t, T.dive + .9, T.dive + 2.2));
      pose(P[KEEPER], { pos: V(kx - .3 * e, 0, .1 + .6 * e), head: Math.PI / 2, dive: { ang: -lerp(0, 1.35, e), x: 0, y: lerp(0, 1.15, Math.sin(Math.min(1, e * 1.2) * Math.PI * .5)) * (1 - fall) + .25 * fall }, hands: HT.up, face: { brow: -1, open: 1, wide: 1 } }); }
    // the rest chase from upfield
    for (let k = 1; k <= 10; k++) { if (k === BEK) continue;
      const ts = t - T.panic + 2; const x0 = 6 + 12 * hash(k, 61), z0 = -9 + 18 * hash(k, 62);
      const sp = 6.2 * (id === 'contact' || id === 'slowmo' ? 1 : 1); const x = x0 - Math.max(0, ts) * sp * (t > 46.1 ? 1 : 1), z = lerp(z0, z0 * .35, seg(t, T.panic, T.line));
      pose(P[k], { pos: V(Math.max(x, (id === 'contact' || id === 'slowmo' ? -15.5 : -20.5) + hash(k, 63) * 5), 0, z), head: -Math.PI / 2 + (z0 - z) * .02, run: { ph: runPh(t, k, 9 * slow), amp: 1.15 }, hands: k % 4 === 0 ? HT.panic : undefined, face: { brow: -.9, open: .8, wide: .7 }, lean: .15 }); }
    if (id === 'goal') { for (let k = 1; k <= 10; k++) if (P[k].g.visible) { const p = P[k].g.position; pose(P[k], { pos: V(Math.max(p.x, -26 + hash(k, 64) * 3), 0, p.z), head: -Math.PI / 2, hands: HT.head, face: { brow: -1, open: 1, wide: 1 } }); } }
  }
  if (id === 'fulltime' || id === 'hero') {
    const pp = [[1, -17.5, -1.5, 'head', 0, .3], [2, -18.7, 1.2, null, .45, -.5], [3, -16.2, 2.3, 'hips', 0, -.4], [4, -19.8, -2.4, 'head', 0, .5], [5, -15.6, -3.2, null, .45, -.4], [6, -21, 2.6, 'hips', 0, -.6], [7, -14.5, .6, 'head', 0, -.3], [8, -20.5, -.4, null, .0, -.7]];
    pp.forEach(([k, x, z, hn, dr, pitch], i) => pose(P[k], { pos: V(x, 0, z), head: (hash(i, 70) - .5) * TAU, hands: hn ? HT[hn] : (dr ? { L: { p: V(.2, .55 + .0, .3), pole: V(1, 0, 0) }, R: { p: V(-.2, .55, .3), pole: V(-1, 0, 0) } } : undefined), drop: dr,
      feet: dr ? { L: V(.11, .09 + dr, .32), R: V(-.11, .07 + dr - .03, -.3) } : null, look: { pitch: -pitch * -1 + .25 }, face: { brow: -.8, shut: i % 2 === 0, open: .2 } }));
    pose(P[KEEPER], { pos: V(-27.5, 0, 1.2), head: -2.2, drop: .45, feet: { L: V(.11, .54, .32), R: V(-.11, .5, -.3) }, hands: HT.head, look: { pitch: .35 }, face: { brow: -1, shut: true } });
    if (id === 'fulltime') pose(P[REF], { pos: V(-13, 0, -4.5), head: -1.2, hands: { R: { p: V(-.02, 1.62, .2), pole: V(-1, -.5, 0) }, L: { p: V(.45, 2.0, .3), pole: V(1, 0, 0) } } });
  }
}

// —————————————————— 2D layer (broadcast HUD, labels, subtitles) ——————————————————
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const SUB_FONT = '600 46px Quicksand', SUB_Y = H - 430, SUB_MAX = W - 200;
function wrap(text) {
  g.font = SUB_FONT; if (g.measureText(text).width <= SUB_MAX) return [text];
  const w = text.split(' '); let best = [text], bw = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (m < bw) { bw = m; best = [a, b]; } }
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
    if (s >= 0) {
      const off = s < .22 ? size * 1.4 * Math.pow(1 - s / .22, 2) : -Math.sin((s - .22) * 14) * Math.exp(-(s - .22) * 8) * size * .15;
      g.shadowColor = 'rgba(10,10,25,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = o.color || '#ffffff'; g.fillText(ch, cx2, y + off);
    }
    cx2 += ws[i] + track;
  });
  g.restore(); g.restore();
  if (t >= t0 + .06 + (text.length - 1) * stag + .22 && al > .99) shown[id] = { text: o.report || text, box: [x, y - size, x + tot, y + 14] };
}
function rr(x, y, w, h, r, fill) { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
// score bug (top left): red block · score · orange block · clock
function scoreBug(t, a) {
  if (a <= 0) return;
  const mu = 0, sw = t >= T.score ? 1 : 0, min = clockAt(t), mm = Math.floor(min), sec = Math.floor((min - mm) * 60);
  const x = 50, y = 150, h = 66;
  g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 16;
  rr(x, y, 560, h, 12, 'rgba(14,18,34,.88)'); g.shadowBlur = 0;
  rr(x, y, 120, h, 12, '#d1202f'); rr(x + 290, y, 150, h, 0, '#e8762a');
  g.font = '600 38px "Josefin Sans"'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff';
  g.fillText('MU', x + 60, y + h / 2 + 3); g.fillText('SAWIT', x + 365, y + h / 2 + 3);
  const fl = t >= T.score ? Math.max(0, 1 - (t - T.score) / .8) : 0;
  if (fl > 0) { rr(x + 120, y, 170, h, 0, `rgba(255,214,90,${.85 * fl})`); }
  g.font = '600 42px "Josefin Sans"'; g.fillStyle = fl > .3 ? '#1a1a22' : '#fff'; g.fillText(`${mu} – ${sw}`, x + 205, y + h / 2 + 3);
  g.font = '600 32px "Josefin Sans"'; g.fillStyle = '#d7dcf0'; g.fillText(t >= T.ft ? 'FT' : `${String(mm).padStart(2, '0')}:${String(sec).padStart(2, '0')}`, x + 500, y + h / 2 + 3);
  g.restore();
  if (a > .99) { shown.bug = { text: 'MU 0 – 0 SAWIT', box: [x, y, x + 440, y + h] }; shown.clock = { text: t >= T.ft ? 'FT' : '00:00', box: [x + 440, y, x + 560, y + h] }; }
}
function ballIcon(x, y, r) {
  g.save(); g.fillStyle = '#fbfbf6'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.shadowBlur = 0;
  g.fillStyle = '#1c1c22'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; g.lineTo(x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42); } g.closePath(); g.fill(); g.restore();
}
function palmIcon(x, y, s) {   // a small low-poly oil palm (stands in for the 🌴 emoji)
  g.save(); g.translate(x, y); g.fillStyle = '#8a5a34'; g.beginPath(); g.moveTo(-s * .08, 0); g.lineTo(s * .08, 0); g.lineTo(s * .04, -s * .8); g.lineTo(-s * .04, -s * .8); g.closePath(); g.fill();
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .48; g.fillStyle = i % 2 ? '#3fae5a' : '#2f9a4c'; g.beginPath(); g.moveTo(0, -s * .8); g.lineTo(Math.cos(a - .15) * s * .55, -s * .8 + Math.sin(a - .15) * s * .55 + s * .15); g.lineTo(Math.cos(a) * s * .72, -s * .8 + Math.sin(a) * s * .72 + s * .3); g.closePath(); g.fill(); }
  for (let i = 0; i < 3; i++) { g.fillStyle = ['#de4a1c', '#f08a2a', '#2a0c10'][i]; g.beginPath(); g.arc((i - 1) * s * .07, -s * .74, s * .06, 0, TAU); g.fill(); }
  g.restore();
}
function glint(x, y, e, r = 70) {
  if (e <= 0 || e >= 1) return;
  g.save(); g.globalAlpha = Math.sin(Math.PI * e); g.translate(x, y); g.rotate(e * 1.2); g.fillStyle = '#fffbe8'; g.shadowColor = 'rgba(255,230,160,.9)'; g.shadowBlur = 20;
  for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -r * eo(e)); g.lineTo(5, 0); g.lineTo(-5, 0); g.closePath(); g.fill(); }
  g.restore();
}
function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  // letterbox bars for the dramatic moments
  const lb = id === 'seed' || id === 'still' || id === 'contact' || id === 'slowmo' ? 1 : 0;
  if (lb) { g.fillStyle = '#000'; g.fillRect(0, 0, W, 110); g.fillRect(0, H - 110, W, 110); }
  if (id === 'seed') {
    const sp = toScreen(seed.position.clone().add(V(-.01, .05, -.02))); glint(sp[0], sp[1] - 40, seg(t, T.boom + .05, T.boom + .8), 110);
    tag(t, 'title1', '11 PEMAIN MU', W / 2, 330, T.title, sh.t1, { size: 86, color: '#ffffff', stagger: .02 });
    tag(t, 'title2', 'VS', W / 2, 440, T.title + .25, sh.t1, { size: 60, color: '#ffd45a', stagger: .02 });
    tag(t, 'title3', '1 BIJI SAWIT', W / 2, 560, T.title + .45, sh.t1, { size: 86, color: '#ffb066', stagger: .02 });
  }
  if (id === 'tactics' || (id === 'idle' && t < 14.25)) tag(t, 'vs', '11 VS 1', W / 2, 360, T.vs, 14.25, { size: 92, color: '#ffffff', stagger: .02, plate: 'rgba(209,32,47,.9)' });
  if (id === 'idle' || id === 'coach') tag(t, 'easy', 'THIS SHOULD BE EASY.', W / 2, 340, T.easy, 17.75, { size: 60, color: '#ffffff', stagger: .015, plate: 'rgba(14,18,34,.82)' });
  scoreBug(t, ss(seg(t, 17.75, 18.1)) * (t < T.ft ? 1 : 0) + (sh.id === 'fulltime' ? 1 : 0));
  if (id === 'barrage' || id === 'frustrate') {
    const n = shotsAt(t);
    if (t >= 22.15) { g.save(); const a = ss(seg(t, 22.15, 22.4)); g.globalAlpha = a; rr(W / 2 - 230, 290, 460, 130, 16, 'rgba(14,18,34,.85)');
      g.font = '600 92px "Josefin Sans"'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.fillText(`${n} SHOTS`, W / 2, 392); g.restore();
      if (a > .99) shown.shots = { text: '00 SHOTS', box: [W / 2 - 230, 290, W / 2 + 230, 420] }; }
    tag(t, 'goals', '0 GOALS', W / 2, 530, T.goals0, sh.id === 'frustrate' ? sh.t1 : 1e9, { size: 92, color: '#ff6a5a', stagger: .02, plate: 'rgba(14,18,34,.85)' });
  }
  if ((id === 'contact' || id === 'slowmo') && t > T.hit) {   // broadcast-style tracking line behind the flying seed
    g.save(); for (let k = 0; k < 40; k++) { const tt = t - k * .05; if (tt < T.hit) break; const p = toScreen(seedAt(Math.min(tt, T.line)).p);
      g.globalAlpha = .8 * (1 - k / 40); g.fillStyle = '#ffd45a'; g.shadowColor = 'rgba(255,170,60,.9)'; g.shadowBlur = 12; g.beginPath(); g.arc(p[0], p[1], 7 - k * .1, 0, TAU); g.fill(); }
    const sp = toScreen(seed.position); g.globalAlpha = 1; g.strokeStyle = '#ffd45a'; g.lineWidth = 4; g.beginPath(); g.arc(sp[0], sp[1], 34 + 4 * Math.sin(t * 8), 0, TAU); g.stroke(); g.restore();
  }
  if (id === 'fulltime') {
    tag(t, 'ft', 'FULL TIME', W / 2, 360, T.ft, sh.t1, { size: 84, color: '#ffffff', stagger: .03 });
    if (t >= T.board) {   // broadcast result panel
      const a = ss(seg(t, T.board, T.board + .3)), y = 450; g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 20;
      rr(70, y, W - 140, 220, 18, 'rgba(14,18,34,.9)'); g.shadowBlur = 0; rr(70, y, W - 140, 12, 6, '#d1202f');
      g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#ffffff';
      g.font = '600 46px "Josefin Sans"'; g.fillText('MANCHESTER UNITED', W / 2, y + 62);
      g.font = '600 76px "Josefin Sans"'; g.fillStyle = '#ffd45a'; g.fillText('0 – 1', W / 2, y + 128);
      g.font = '600 46px "Josefin Sans"'; g.fillStyle = '#ffb066'; g.fillText('BIJI SAWIT', W / 2, y + 190);
      g.restore(); if (a > .99) shown.board = { text: 'MANCHESTER UNITED 0–1 BIJI SAWIT', box: [70, y, W - 70, y + 220] };
    }
    tag(t, 'stats', 'SHOTS 27 – 0   GOALS 0 – 1', W / 2, 760, T.stats, sh.t1, { size: 44, color: '#e8ecff', stagger: .012, plate: 'rgba(14,18,34,.8)' });
  }
  if (id === 'hero') {
    if (t >= T.trophy) { const sp = toScreen(trophy.position.clone().add(V(0, .3, 0))); glint(sp[0], sp[1], seg(t, T.trophy + .3, T.trophy + 1.1), 90); }
    tag(t, 'motm1', 'MAN OF THE MATCH', W / 2, 330, T.motm, sh.t1, { size: 56, color: '#ffd45a', stagger: .015 });
    tag(t, 'motm2', 'BIJI SAWIT', W / 2, 450, T.motm + .2, sh.t1, { size: 96, color: '#ffffff', stagger: .02, plate: 'rgba(209,32,47,.88)' });
  }
  if (id === 'goat') {
    tag(t, 'goat1', 'THE GREATEST', W / 2, 330, T.goat, DUR + 1, { size: 88, color: '#ffd45a', stagger: .02 });
    tag(t, 'goat2', 'OF ALL TIME', W / 2, 440, T.goat + .2, DUR + 1, { size: 88, color: '#ffd45a', stagger: .02 });
    if (t > T.goat + .5) { g.save(); g.globalAlpha = ss(seg(t, T.goat + .5, T.goat + .8)); palmIcon(W / 2, 660, 160 * eo(seg(t, T.goat + .5, T.goat + .9))); g.restore(); }
  }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 170, 0, SUB_Y + 170); gr.addColorStop(0, 'rgba(6,8,18,0)'); gr.addColorStop(.5, `rgba(6,8,18,${.34 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(6,8,18,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 170, W, 340); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    ballIcon(x0 + 18, SUB_Y - 4 - (lines.length - 1) * 28, 17);
    lines.forEach((s, i) => { g.shadowColor = 'rgba(5,8,20,.8)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
    g.restore();
  }
}

// —————————————————— render(t) ——————————————————
function render(t0) {
  const sh = shotAt(t0), t = t0 >= T.freeze ? T.freeze : t0;   // freeze frame at the very end
  placeSeed(t, sh);
  placePeople(t, sh);
  // crowd energy: calm, then nervous, then eruption after the goal
  const ex = t >= T.roar ? (sh.id === 'goal' || sh.id === 'hero' || sh.id === 'goat' ? 1 : .35) : t > T.late ? .08 : t > 17.75 && t < 29.8 ? .18 : .05;
  crowd(t, ex, t > 46.1 && t < T.roar ? .3 : 1);
  flashCrowd(t, t >= T.roar && sh.id === 'goal' ? .9 : sh.id === 'goat' || sh.id === 'hero' ? .35 : sh.id === 'stadium' ? .25 : 0);
  // net bulge (red team's goal)
  { const s = t - T.line - .1; NET_MU.bulge = s > 0 && s < 3 ? { z: -.4, y: .6, a: .55 * Math.exp(-s * 1.6) * Math.cos(s * 9) + .12 * Math.exp(-s * .5) } : null; NET_MU.update(); }
  if (sh.id === 'hero' || sh.id === 'goat') {
    const tr = pop(t, T.trophy, .45); trophy.visible = t >= T.trophy && sh.id === 'hero'; trophy.position.set(SEED_HERO.x - .36, lerp(.6, 0, Math.min(1, tr)) + .02, -.15); trophy.scale.setScalar(Math.max(.01, tr)); trophy.rotation.y = t * .5;
    if (sh.id === 'goat') { trophy.visible = true; trophy.position.set(SEED_HERO.x - .36, .02, -.15); trophy.scale.setScalar(1); }
    if (sh.id === 'goat' && t >= T.crown - .6) { crown.visible = true; const f = seg(t, T.crown - .6, T.crown); const b = t > T.crown ? .02 * Math.abs(Math.sin((t - T.crown) * 12)) * Math.exp(-(t - T.crown) * 5) : 0;
      crown.position.set(SEED_HERO.x, lerp(.9, SEED_L * 2 - .012, ei(f)) + b, 0); crown.rotation.set(.12, t * .3, -.1); }
  }
  for (const tf of tufts) tf.children.forEach((b, i) => { b.rotation.x = .2 * Math.sin(t * 1.3 + i); });
  if (sh.id === 'goat') confettiAt(t, T.crown, SEED_HERO.clone().add(V(0, 0, 0)), 1.6); else confetti.count = 0;
  // camera
  cam(t, sh);
  const fz = t0 >= T.freeze ? eo(seg(t0, T.freeze, T.freeze + .25)) : 0;
  camera.position.copy(CAM.pos); camera.up.set(0, 1, 0); camera.lookAt(CAM.tg);
  // shake on the goal and the boom
  const shake = (sh.id === 'goal' ? .02 * Math.exp(-(t - T.roar) * 1.5) : 0) + (sh.id === 'seed' ? .004 * Math.exp(-(t - T.boom) * 4) : 0);
  if (shake > 0) { camera.rotation.x += shake * Math.sin(t * 61); camera.rotation.y += shake * Math.sin(t * 47 + 1); }
  camera.fov = CAM.fov * (1 - .06 * fz); camera.near = CAM.pos.distanceTo(CAM.tg) < 3 ? .01 : .1; camera.far = 700; camera.updateProjectionMatrix();
  // sky + light
  const sk = skyOf(t);
  hemi.color.set(sk[2]); hemi.groundColor.set(sk[3]); hemi.intensity = sk[4];
  key.color.set(sk[5]); key.intensity = sk[6]; rim.color.set(sk[7]); rim.intensity = sk[8];
  const tg = CAM.tg; key.position.set(tg.x + 18, tg.y + 40, tg.z + 22); key.target.position.copy(tg);
  const ext = clamp(CAM.pos.distanceTo(tg) * .9 + 2, 3, 40);
  Object.assign(key.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 120 }); key.shadow.camera.updateProjectionMatrix();
  rim.position.set(tg.x - 30, tg.y + 8, tg.z - 25); rim.target.position.copy(tg);
  post.comp.zen.value.set(sk[0]); post.comp.hor.value.set(sk[1]); post.comp.stars.value = sk[9]; post.comp.time.value = t;
  post.comp.hz0.value = 140; post.comp.hz1.value = 420;
  post.comp.focus.value = CAM.focus; post.comp.aperture.value = CAM.ap; post.comp.maxCoc.value = 1;
  const gd = post.grade; gd.sat.value = (sh.id === 'still' ? .85 : 1.06) * (1 - .45 * fz); gd.contrast.value = .1 + .1 * fz; gd.lift.value.setRGB(.012, .012, .02); gd.vig.value = .22 + .1 * fz;
  gd.flash.value = (t0 >= T.freeze ? .55 * Math.exp(-(t0 - T.freeze) * 6) : 0) + (sh.id === 'seed' ? .5 * Math.exp(-(t - T.boom) * 7) : 0) + (sh.id === 'goal' ? .35 * Math.exp(-(t - T.roar) * 5) : 0);
  gd.tint.value.setRGB(1, 1, 1); if (t0 >= T.freeze) gd.tint.value.setRGB(1.06, 1.0, .9);
  post.composer.render();
  hud(t0, sh);
}
window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
board.userData.tex.needsUpdate = true;
render(+(QS.get('t') ?? 0));
window.READY = true;

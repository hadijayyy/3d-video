// Perjalanan Satu Sendok Madu — Low-poly Isometric Island (9:16, 61 s)
// One hex island (hive on a stump, a meadow, a wooden spoon resting on a honey jar) + one big vertical honeycomb wall
// floating out of shot (y = 40) for the inside-the-hive shots. Nine shots, hard cuts on the beat; render(t) is a pure function of time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, shotAt, pop, visits, waterPct, subAt } from './timeline.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';

const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 9, -9, 1, 1600);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .5, aoScale: 1.4, aoThickness: .9 });
post.bloom.strength = .22; post.bloom.threshold = .92; post.bloom.radius = .5;
const sea = makeSea(scene);
const rnd = mulberry(11);
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// —— materials & helpers (flat shading, no textures) ——
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, ...o });
const jit = (hex, k = .05) => { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + (rnd() - .5) * 2 * k)); return c; };
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8 });

// —— hex island: 1 world unit = 1 m, tile circumradius 1 ——
const tiles = [], shallow = [];
const TOP = { grass: ['#a3d07c', '#c49a6c'], meadow: ['#b9de8c', '#c49a6c'], sand: ['#f2ddb0', '#d8b88a'], hill: ['#93c46e', '#b99268'] };
const tileXZ = (q, r) => [Math.sqrt(3) * (q + r / 2), 1.5 * r];
const HIVE_T = [-2, 0], SPOON_T = [-1, 2];
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)); if (d > 5) continue;
  const [x, z] = tileXZ(q, r);
  let kind = 'grass', top = 0;
  if (d >= 4) { kind = 'sand'; top = -.12 - (d - 4) * .06; }
  if (d <= 3 && x > 1.2 && z > -2.6 && z < 3.2) kind = 'meadow';
  if (d === 4 && r <= -3 && q <= 1) { kind = 'hill'; top = .9; }
  if (d === 5 && (rnd() < .4 || kind !== 'sand')) continue;
  const [tc, sc] = TOP[kind];
  const side = mesh(new THREE.CylinderGeometry(.95, .95, top + 4 - .07, 6), M(jit(sc, .04)));
  side.position.set(x, (top - .07 - 4) / 2, z);
  const cap = mesh(new THREE.CylinderGeometry(.95, .95, .12, 6), M(jit(tc, .05)));
  cap.position.set(x, top - .06, z);
  scene.add(side, cap); tiles.push({ q, r, x, z, top, kind }); shallow.push([x, z, 1.5, 1]);
}
const isT = (tl, [q, r]) => tl.q === q && tl.r === r;
for (const tl of tiles) {
  if (tl.kind === 'grass' && !isT(tl, HIVE_T) && Math.hypot(tl.x - tileXZ(...SPOON_T)[0], tl.z - tileXZ(...SPOON_T)[1]) > 2.6 && Math.hypot(tl.x, tl.z) > 3.2 && rnd() < .55) {
    const g = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(.08, .1, .8, 5), M('#8a6a4a')); trunk.position.y = .4;
    const crown = mesh(new THREE.IcosahedronGeometry(.5, 0), M(jit('#7fbf68', .06))); crown.position.y = 1.05;
    g.add(trunk, crown); g.position.set(tl.x + (rnd() - .5) * .4, tl.top, tl.z + (rnd() - .5) * .4); scene.add(g);
  }
  if (tl.kind === 'hill') for (let k = 0; k < 2; k++) {
    const g = new THREE.Group(); const h = .9 + rnd() * .5;
    const c1 = mesh(new THREE.ConeGeometry(.42, h, 6), M(jit('#5f9e6e', .05))); c1.position.y = h / 2 + .2;
    const tr = mesh(new THREE.CylinderGeometry(.06, .07, .3, 5), M('#7a5a3e')); tr.position.y = .15;
    g.add(c1, tr); g.position.set(tl.x + (rnd() - .5) * .9, tl.top, tl.z + (rnd() - .5) * .9); scene.add(g);
  }
}

// —— the hive: a straw skep on a stump, entrance facing the camera side ——
const HV = V(...(([x, z]) => [x, 0, z])(tileXZ(...HIVE_T))), HIVE_YAW = 22 * DEG;
const hive = new THREE.Group(); hive.position.copy(HV); hive.rotation.y = HIVE_YAW; scene.add(hive);
{
  const stump = mesh(new THREE.CylinderGeometry(.72, .85, .6, 7), M('#8d6544')); stump.position.y = .3; hive.add(stump);
  const ring = mesh(new THREE.CylinderGeometry(.74, .74, .04, 7), M('#c9a27a')); ring.position.y = .61; hive.add(ring);
  const prof = [[.86, 0], [.92, .3], [.94, .65], [.9, 1.0], [.8, 1.3], [.62, 1.55], [.36, 1.72], [.0, 1.78]].map(([r, y]) => new THREE.Vector2(r, y));
  const skep = mesh(new THREE.LatheGeometry(prof, 11), M('#dba548')); skep.position.y = .6; hive.add(skep);
  for (const [r, y] of [[.9, .18], [.94, .48], [.93, .8], [.86, 1.12], [.72, 1.4], [.5, 1.62]]) {
    const tor = mesh(new THREE.TorusGeometry(r, .055, 4, 14), M('#c48a30')); tor.rotation.x = Math.PI / 2; tor.position.y = .6 + y; hive.add(tor);
  }
  const door = mesh(new THREE.CircleGeometry(.24, 9, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#2a1a0c', roughness: 1 }), false);
  door.position.set(0, .61, .935); hive.add(door);
  const board = mesh(new THREE.BoxGeometry(.7, .05, .32), M('#a77a4e')); board.position.set(0, .61, 1.02); hive.add(board);
}
const hiveP = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), HIVE_YAW).add(HV);
const ENTRANCE = hiveP(0, .72, 1.0), BOARD = hiveP(0, .66, 1.08);

// —— spoon resting on a hexagonal honey jar ——
const SP = V(...(([x, z]) => [x + .2, 0, z - .1])(tileXZ(...SPOON_T))), SPOON_YAW = 12 * DEG;
const spoon = new THREE.Group(); spoon.position.copy(SP); spoon.rotation.y = SPOON_YAW; scene.add(spoon);
const honeyMat = M('#f3a51c', { roughness: .22, emissive: '#8a4300', emissiveIntensity: .25 });
const dripMat = honeyMat;
const HANDLE_A = .36, HANDLE_L = 2.7;
{
  const wood = M('#c98b4e');
  const bowl = mesh(new THREE.SphereGeometry(.62, 10, 5, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c98b4e', flatShading: true, roughness: .85, side: THREE.DoubleSide }));
  bowl.scale.set(1, .52, 1.3); bowl.position.y = .33; spoon.add(bowl);
  const honey = mesh(new THREE.IcosahedronGeometry(.56, 1), honeyMat); honey.scale.set(1, .16, 1.28); honey.position.y = .33; spoon.add(honey);
  const hg = new THREE.CylinderGeometry(.075, .12, HANDLE_L, 6); hg.rotateX(Math.PI / 2);
  const handle = mesh(hg, wood); handle.rotation.x = HANDLE_A;
  handle.position.set(0, .33 + Math.sin(HANDLE_A) * HANDLE_L / 2 + .02, -.74 - Math.cos(HANDLE_A) * HANDLE_L / 2); spoon.add(handle);
  // the jar under the end of the handle
  const jz = -.74 - Math.cos(HANDLE_A) * (HANDLE_L - .25), jh = .33 + Math.sin(HANDLE_A) * (HANDLE_L - .25) - .08;
  const jar = mesh(new THREE.CylinderGeometry(.46, .46, jh, 6), M('#f0a23a', { roughness: .35, emissive: '#7a3a00', emissiveIntensity: .18 })); jar.position.set(0, jh / 2, jz); spoon.add(jar);
  const band = mesh(new THREE.CylinderGeometry(.475, .475, .2, 6), M('#fff3d6')); band.position.set(0, jh * .5, jz); spoon.add(band);
  const lid = mesh(new THREE.CylinderGeometry(.5, .5, .1, 6), M('#a5713f')); lid.position.set(0, jh + .02, jz); spoon.add(lid);
}
const spoonP = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), SPOON_YAW).add(SP);
// honey drip off the front of the bowl: a drop grows, falls, and spreads into a small pool
const drop = mesh(new THREE.IcosahedronGeometry(.07, 1), dripMat, false); scene.add(drop);
const strand = mesh(new THREE.CylinderGeometry(.018, .03, 1, 5), dripMat, false); scene.add(strand);
const pool = mesh(new THREE.CylinderGeometry(.3, .3, .02, 8), honeyMat, false); scene.add(pool);
const DRIP_TOP = spoonP(0, .3, .8), DRIP_GROUND = spoonP(0, .01, .95);

// —— flowers on the meadow (stem + centre share one painted geometry; petals one geometry, a material per colour) ——
const stemGeo = mergeGeometries([paint(new THREE.CylinderGeometry(.025, .03, .5, 4).translate(0, .25, 0), '#5f9e4e'),
  paint(new THREE.IcosahedronGeometry(.06, 0).scale(1.6, 1, 1).translate(.09, .18, 0), '#74b35a'), paint(new THREE.IcosahedronGeometry(.075, 0).translate(0, .52, 0), '#f6c431')]);
const petalGeo = mergeGeometries(Array.from({ length: 5 }, (_, i) => { const g = new THREE.IcosahedronGeometry(.08, 0); g.scale(1, .35, 1.8); g.translate(0, 0, .12); g.rotateY(i * TAU / 5); g.translate(0, .52, 0); return g.index ? g.toNonIndexed() : g; }));
const PETAL = ['#f6a5c0', '#ffffff', '#c9a0f0', '#ff9f6b', '#fff07a'].map(c => M(c));
const fruitGeo = new THREE.IcosahedronGeometry(.15, 1);
const FRUIT = ['#e8503a', '#f0782c', '#d93b4a'].map(c => M(c, { roughness: .5 }));
const flowers = [];
for (const tl of tiles) if (tl.kind === 'meadow') for (let k = 0; k < 5; k++) {
  const a = rnd() * TAU, rr = .25 + rnd() * .55, x = tl.x + Math.cos(a) * rr, z = tl.z + Math.sin(a) * rr;
  const g = new THREE.Group(); g.position.set(x, tl.top, z); g.rotation.y = rnd() * TAU; const s = .85 + rnd() * .4; g.scale.setScalar(s);
  const stem = mesh(stemGeo, VC); const pet = mesh(petalGeo, PETAL[Math.floor(rnd() * PETAL.length)]);
  const fr = mesh(fruitGeo, FRUIT[Math.floor(rnd() * FRUIT.length)]); fr.position.y = .5; fr.visible = false;
  g.add(stem, pet, fr); scene.add(g);
  flowers.push({ g, pet, fr, x, z, top: tl.top + .52 * s + .12, s, arr: [] });
}
const MEADOW = flowers.reduce((a, f) => a.add(V(f.x, 0, f.z)), V()).multiplyScalar(1 / flowers.length);

// —— bees: one painted body mesh + two wing pairs + pollen baskets. Local frame: forward +z, up +y, length ≈ 1 ——
const beeBody = (() => {
  const parts = [];
  const R = [.2, .27, .29, .26, .19, .09], C = ['#f4c430', '#2a2420', '#f4c430', '#2a2420', '#f4c430'];
  for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(R[i], R[i + 1], .11, 7); g.rotateX(Math.PI / 2); g.translate(0, 0, -.06 - .11 * (i + .5)); parts.push(paint(g, C[i])); }
  { const g = new THREE.ConeGeometry(.09, .1, 6); g.rotateX(-Math.PI / 2); g.translate(0, 0, -.66); parts.push(paint(g, '#2a2420')); }
  parts.push(paint(new THREE.IcosahedronGeometry(.2, 0).translate(0, .03, .12), '#c9933a'));
  parts.push(paint(new THREE.IcosahedronGeometry(.15, 0).translate(0, .02, .38), '#2b2420'));
  for (const sx of [-1, 1]) {
    parts.push(paint(new THREE.IcosahedronGeometry(.07, 0).scale(.7, 1.2, 1).translate(sx * .11, .05, .42), '#433a33'));
    const an = new THREE.CylinderGeometry(.012, .012, .28, 3); an.translate(0, .14, 0); an.rotateX(.75); an.rotateZ(-sx * .35); an.translate(sx * .05, .1, .46); parts.push(paint(an, '#2b2420'));
    for (const [z, rz] of [[.2, .6], [.1, .75], [-.02, .9]]) { const l = new THREE.CylinderGeometry(.016, .014, .26, 3); l.translate(0, -.13, 0); l.rotateZ(sx * rz); l.rotateX(-.35); l.translate(sx * .1, -.08, z); parts.push(paint(l, '#2b2420')); }
  }
  return mergeGeometries(parts);
})();
const wingGeo = side => {
  const ell = (L, Wd, z0) => { const sh = new THREE.Shape(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; const x = L / 2 + Math.cos(a) * L / 2, y = z0 + Math.sin(a) * Wd / 2; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2); return g; };
  const g = mergeGeometries([ell(.56, .22, .02), ell(.38, .15, .17)]); if (side < 0) g.scale(-1, 1, 1); return g;
};
const WING_L = wingGeo(-1), WING_R = wingGeo(1);
const wingMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .25, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
const pollenGeo = mergeGeometries([new THREE.IcosahedronGeometry(.075, 0).translate(-.15, -.18, -.04), new THREE.IcosahedronGeometry(.075, 0).translate(.15, -.18, -.04)]);
const pollenMat = M('#ffd23a', { roughness: .6 });
const bees = Array.from({ length: 14 }, (_, i) => {
  const g = new THREE.Group(); const body = mesh(beeBody, VC); g.add(body);
  const wl = new THREE.Group(), wr = new THREE.Group(); wl.position.set(-.07, .19, .12); wr.position.set(.07, .19, .12);
  wl.add(new THREE.Mesh(WING_L, wingMat)); wr.add(new THREE.Mesh(WING_R, wingMat)); g.add(wl, wr);
  const pol = mesh(pollenGeo, pollenMat, false); pol.visible = false; g.add(pol);
  g.visible = false; scene.add(g);
  return { g, wl, wr, pol, ph: i * 1.7 + .3 };
});
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
function placeBee(b, p, fwd, up, s) {
  _z.copy(fwd).normalize(); _y.copy(up).addScaledVector(_z, -up.dot(_z)).normalize(); _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z); b.g.quaternion.setFromRotationMatrix(_m); b.g.position.copy(p); b.g.scale.setScalar(Math.max(1e-3, s)); b.g.visible = s > 1e-3;
}
// wings: fold (rad, 0 = straight out sideways, 1.25 = folded back over the body) and flap (amplitude rad, rate Hz)
function wings(b, t, fold, amp, rate) {
  const f = amp * Math.sin(TAU * rate * t + b.ph);
  b.wl.rotation.set(0, -fold, -(.15 + f)); b.wr.rotation.set(0, fold, .15 + f);
}
const flying = (b, t, s = 1) => wings(b, t, .3, .95 * s, 9.3);
const resting = (b, t) => wings(b, t, 1.2, .04, 2.1);

// —— the honeycomb wall (inside-the-hive shots): pointy-top hexagonal cells in the comb's XY plane, open towards +z ——
const COMB = V(0, 40, 0), CR = .3, CRI = CR - .045, CDEP = .38;
const comb = new THREE.Group(); comb.position.copy(COMB); scene.add(comb);
const cells = [];
for (let j = -24; j <= 24; j++) for (let i = -17; i <= 17; i++) cells.push({ x: Math.sqrt(3) * CR * (i + (j & 1) / 2), y: 1.5 * CR * j });
const hexShape = r => { const s = new THREE.Shape(); for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3; k ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
const wallShape = hexShape(CR); wallShape.holes.push(hexShape(CRI));
const wallI = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(wallShape, { depth: CDEP, bevelEnabled: false }), M('#ffffff', { roughness: .55 }), cells.length);
const fillG = new THREE.CylinderGeometry(CRI * .985, CRI * .985, 1, 6); fillG.rotateX(Math.PI / 2); fillG.translate(0, 0, .5);
const fillI = new THREE.InstancedMesh(fillG, M('#ffffff', { roughness: .22, emissive: '#5a2a00', emissiveIntensity: .12 }), cells.length);
const capG = new THREE.CylinderGeometry(CRI * .96, CRI * .88, .07, 6); capG.rotateX(Math.PI / 2);
const capI = new THREE.InstancedMesh(capG, M('#fff0c4', { roughness: .8 }), cells.length);
for (const im of [wallI, fillI, capI]) { im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; comb.add(im); }
const back = mesh(new THREE.PlaneGeometry(24, 32), M('#a8661f'), false); back.position.z = .002; comb.add(back);
const _o = new THREE.Object3D(), _c = new THREE.Color();
const C_HONEY_PALE = new THREE.Color('#f7d27a'), C_HONEY = new THREE.Color('#f0a21e'), C_HONEY_DEEP = new THREE.Color('#d9800f');
// regions (comb coordinates) used by the four comb shots
const R_DANCE = [0, -.2], R_NECT = [-5, 4.2], R_FAN = [5, -3.2], R_CAPS = [-5, -5.4];
cells.forEach((c, k) => {
  _o.position.set(c.x, c.y, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); wallI.setMatrixAt(k, _o.matrix);
  wallI.setColorAt(k, jit('#eab450', .03));
  const r = rnd(), d0 = Math.hypot(c.x - R_DANCE[0], c.y - R_DANCE[1]);
  c.base = r < .3 ? 0 : r < .78 ? .35 + rnd() * .5 : 1; if (d0 < 2.6 && c.base === 1) c.base = .5;   // keep the dance floor readable
  c.capped = c.base === 1; c.tint = rnd();
  c.inFan = Math.hypot(c.x - R_FAN[0], c.y - R_FAN[1]) < 4.2;
  c.inCaps = Math.abs(c.x - R_CAPS[0]) < 2.6 && Math.abs(c.y - R_CAPS[1]) < 4.4;
  if (c.inFan) c.base = .95;
  if (c.inCaps) { c.base = 1; c.capT = T.caps + (T.capsEnd - T.caps) * clamp((R_CAPS[1] + 4.4 - c.y) / 8.8 * .8 + (c.x - R_CAPS[0] + 2.6) / 5.2 * .2); }
});
wallI.instanceColor.needsUpdate = true;
function updateComb(t) {
  cells.forEach((c, k) => {
    let f = c.base, col = _c.copy(C_HONEY).lerp(C_HONEY_DEEP, c.tint * .6), cap = c.capped ? 1 : 0;
    if (c.inFan) { const u = eio(seg(t, T.fan, T.dry1 + .5)); f = lerp(.95, .8, u); col = _c.copy(C_HONEY_PALE).lerp(C_HONEY, u * .9 + c.tint * .1); cap = 0; }
    if (c.inCaps) cap = Math.min(1, pop(t, c.capT, .28));
    _o.position.set(c.x, c.y, 0); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, Math.max(.001, f * CDEP * .96)); _o.updateMatrix(); fillI.setMatrixAt(k, _o.matrix); fillI.setColorAt(k, col);
    _o.position.set(c.x, c.y, CDEP - .08 + .1 * (1 - Math.min(1, cap))); _o.scale.set(Math.max(.001, cap), Math.max(.001, cap), Math.max(.001, cap)); _o.updateMatrix(); capI.setMatrixAt(k, _o.matrix);
  });
  fillI.instanceMatrix.needsUpdate = true; fillI.instanceColor.needsUpdate = true; capI.instanceMatrix.needsUpdate = true;
}
const combW = (x, y, z = 0) => V(COMB.x + x, COMB.y + y, COMB.z + z);
const ONCOMB = CDEP + .27;   // a walking bee's centre above the comb face (scaled bee)
const BEE_COMB = 1.2, BEE_ISLE = .34;

// nectar drop (mouth to mouth), vapour puffs (fanning) and pollen grains (meadow): small pooled meshes
const nectar = mesh(new THREE.IcosahedronGeometry(.13, 2), M('#f2efc4', { roughness: .15, emissive: '#6a3c00', emissiveIntensity: 0 }), false); nectar.visible = false; scene.add(nectar);
const vapor = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.11, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9, transparent: true, opacity: .55, depthWrite: false }), 80); vapor.count = 0; vapor.frustumCulled = false; scene.add(vapor);
const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 0), M('#ffd23a', { emissive: '#7a5a00', emissiveIntensity: .3 }), 200); grains.count = 0; grains.frustumCulled = false; scene.add(grains);

// —— light & sky per shot ——
const hemi = new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const C = h => new THREE.Color(h);
const SKY = {   // zenith, horizon, deep, shallow, sun colour, sun I, hemi sky, hemi ground, hemi I, sun elevation, azimuth offset
  day: ['#9cc6e4', '#f6e7d4', '#3ea3b8', '#86dfd1', '#fff3de', 2.5, '#eef6fb', '#c4b69b', 1.15, 42, 0],
  morning: ['#a9bfe6', '#ffd8bf', '#4b9bb5', '#8fd8cc', '#ffd8b0', 2.2, '#f1e6ee', '#c2ab92', 1.15, 20, 25],
  noon: ['#86c0ea', '#f3ecd9', '#35a3bc', '#84e2d2', '#fff7e8', 2.6, '#eef6fb', '#c8bb9e', 1.15, 48, -10],
  inside: ['#3a2410', '#5a3a1a', '#3ea3b8', '#86dfd1', '#ffd9a0', 2.3, '#ffe4b4', '#7a4a18', 1.05, 50, 0],
  sunset: ['#a3a9dc', '#ffcc9c', '#4b9db4', '#8fd8c8', '#ffc27a', 2.3, '#f6e6ee', '#c8a88a', 1.0, 22, 18],
};
const SHOT_SKY = { hook: 'day', hive: 'morning', dance: 'inside', flight: 'noon', meadow: 'noon', nectar: 'inside', fan: 'inside', caps: 'inside', end: 'sunset' };
const skyOf = k => { const a = SKY[k]; return { zen: C(a[0]), hor: C(a[1]), deep: C(a[2]), shal: C(a[3]), sun: C(a[4]), sunI: a[5], hs: C(a[6]), hg: C(a[7]), hI: a[8], el: a[9], az: a[10] }; };

// —— cameras: orthographic, one framing per shot ——
let CAM = {};
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1);
  let tg, az, el, fh, oy = .05, tilt = .3;
  switch (sh.id) {
    case 'hook': tg = spoonP(0, .55, -.35); az = lerp(26, 34, ss(u)); el = 26; fh = lerp(6.9, 6.1, eio(u)); break;
    case 'hive': tg = HV.clone().add(V(.15, 1.25, .2)); az = lerp(14, 24, ss(u)); el = 18; fh = lerp(6.6, 6.2, u); break;
    case 'dance': tg = combW(R_DANCE[0] + .2, R_DANCE[1] + .3); az = 7; el = 7; fh = lerp(9.6, 9.0, eio(u)); oy = .02; tilt = .45; break;
    case 'flight': tg = V(.2, .6, .3); az = lerp(28, 34, u); el = 32; fh = lerp(18.5, 17.5, eio(u)); oy = .03; break;
    case 'meadow': tg = MEADOW.clone().add(V(-.2, .5, .1)); az = lerp(38, 47, u); el = 38; fh = lerp(7.8, 7.1, eio(u)); break;
    case 'nectar': tg = combW(R_NECT[0], R_NECT[1] - .5); az = 5; el = 8; fh = lerp(6.6, 6.1, eio(u)); oy = .03; tilt = .45; break;
    case 'fan': tg = combW(R_FAN[0], R_FAN[1] + .2); az = -6; el = 6; fh = lerp(7.4, 7.0, eio(u)); oy = .03; tilt = .45; break;
    case 'caps': tg = combW(R_CAPS[0] + .2, R_CAPS[1] + .3); az = 9; el = 11; fh = lerp(5.9, 5.3, eio(u)); oy = .03; tilt = .45; break;
    default: tg = spoonP(0, .7, -.4); az = lerp(38, 46, ss(u)); el = 24; fh = lerp(7.4, 8.4, eio(u)); oy = .07; break;
  }
  const D = 300, ce = Math.cos(el * DEG);
  camera.position.set(tg.x + D * ce * Math.sin(az * DEG), tg.y + D * Math.sin(el * DEG), tg.z + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh * (.5 + oy); camera.bottom = -fh * (.5 - oy); camera.near = 1; camera.far = D + 900; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(Math.max(el, 4) * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = .1 * fh * cot + (sh.id === 'flight' ? 8 : 0); post.comp.hz1.value = .5 * fh * cot + (sh.id === 'flight' ? 12 : 0);
  post.tilt.fy.value = .5; post.tilt.band.value = tilt;
  CAM = { tg, az, el, fh, oy, id: sh.id };
}
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

// —— motion helpers ——
const bez = (a, b, c, u) => a.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u);
const bezD = (a, b, c, u) => b.clone().sub(a).multiplyScalar(2 * (1 - u)).addScaledVector(c.clone().sub(b), 2 * u);
const UP = V(0, 1, 0), OUT = V(0, 0, 1);

// hover ring of 12 bees above the spoon (hook and ending)
const RING_C = () => spoonP(0, 1.35, -.45);
function beeRing(t, t0s, scale) {
  const c = RING_C();
  bees.forEach((b, k) => {
    if (k >= 12) return;
    const p = Math.min(1.08, pop(t, t0s[k], .3)); if (p <= 0) { b.g.visible = false; return; }
    const a = k / 12 * TAU + t * .22, rx = 1.55, rz = 1.25;
    const pos = V(c.x + Math.cos(a) * rx, c.y + .22 * Math.sin(t * 2.3 + k * 1.3) + (k % 2 ? .18 : -.12), c.z + Math.sin(a) * rz);
    placeBee(b, pos, V(-Math.sin(a), .05, Math.cos(a)), UP, scale * p); flying(b, t);
  });
}

// waggle dance on the comb: runs at angle ANG from "up" (= the sun), return loops alternate right/left
const ANG = 40 * DEG, DIR = [Math.sin(ANG), Math.cos(ANG)], NRM = [Math.cos(ANG), -Math.sin(ANG)];
const ORIGIN = [R_DANCE[0] - .55, R_DANCE[1] - 1.35];
const runLen = t => lerp(1.25, 2.3, eio(seg(t, T.longRun, T.longRun + .8)));
const RUN_V = 1.05, LOOP_T = .95;
function dancer(t) {
  // returns [x, y, hx, hy, waggling]
  if (t < T.dance) return [ORIGIN[0], ORIGIN[1], DIR[0], DIR[1], 0];
  let c0 = T.dance, k = 0;
  for (;;) {
    const L = runLen(c0), tr = L / RUN_V, tc = tr + LOOP_T;
    if (t < c0 + tc || k > 60) {
      const s = t - c0;
      if (s < tr) {
        const u = s / tr, w = Math.sin(TAU * 6 * s);
        return [ORIGIN[0] + DIR[0] * L * u + NRM[0] * .07 * w, ORIGIN[1] + DIR[1] * L * u + NRM[1] * .07 * w, DIR[0] + NRM[0] * .45 * Math.cos(TAU * 6 * s), DIR[1] + NRM[1] * .45 * Math.cos(TAU * 6 * s), 1];
      }
      const ph = ss((s - tr) / LOOP_T) * Math.PI, sg = k % 2 ? -1 : 1, R = L / 2 + .15;
      const cx = ORIGIN[0] + DIR[0] * L / 2, cy = ORIGIN[1] + DIR[1] * L / 2;
      const x = cx + DIR[0] * (L / 2) * Math.cos(ph) + sg * NRM[0] * R * Math.sin(ph), y = cy + DIR[1] * (L / 2) * Math.cos(ph) + sg * NRM[1] * R * Math.sin(ph);
      const dx = -DIR[0] * (L / 2) * Math.sin(ph) + sg * NRM[0] * R * Math.cos(ph), dy = -DIR[1] * (L / 2) * Math.sin(ph) + sg * NRM[1] * R * Math.cos(ph);
      return [x, y, dx, dy, 0];
    }
    c0 += tc; k++;
  }
}

// foragers on the meadow: each hops flower to flower (0.3 s flight + 0.22 s at the flower)
const HOP = .52, FORAGERS = 5;
const visitSeq = j => { const out = []; let f = (j * 9 + 3) % flowers.length; for (let k = 0; k < 40; k++) { out.push(f); const cand = flowers.map((g, i) => [i, Math.hypot(g.x - flowers[f].x, g.z - flowers[f].z)]).filter(([i, d]) => i !== f && d > .35 && d < 1.6).sort((a, b) => a[1] - b[1]); f = cand.length ? cand[(k * 3 + j) % Math.min(4, cand.length)][0] : (f + 1) % flowers.length; } return out; };
const SEQ = Array.from({ length: FORAGERS }, (_, j) => visitSeq(j));
const MEAD0 = 25.05;
SEQ.forEach((sq, j) => sq.forEach((f, k) => flowers[f].arr.push(MEAD0 + j * .11 + k * HOP + .3)));
function forager(j, t) {
  const sq = SEQ[j], s = t - (MEAD0 + j * .11), k = Math.max(0, Math.floor(s / HOP)), u = s / HOP - k;
  const A = flowers[sq[k]], B = flowers[sq[Math.min(sq.length - 1, k + 1)]];
  const pa = V(A.x, A.top + .06, A.z), pb = V(B.x, B.top + .06, B.z);
  if (u > .3 / HOP) { const w = (u - .3 / HOP) / (1 - .3 / HOP); return { p: pb.clone().add(V(0, .03 * Math.sin(w * 9), 0)), d: pb.clone().sub(pa).setY(0), at: true }; }
  const v = ss(u / (.3 / HOP)), mid = pa.clone().lerp(pb, .5).add(V(0, .45, 0));
  return { p: bez(pa, mid, pb, v), d: bezD(pa, mid, pb, Math.max(.02, v)), at: false };
}
// the swarm: hive entrance → meadow
const SW_MID = ENTRANCE.clone().lerp(MEADOW, .5).add(V(0, 3.2, 0)), SW_END = MEADOW.clone().add(V(0, .9, 0));
const swarmPos = (k, t) => {
  const u = eio(seg(t, T.swarm + k * .16, T.swarm + k * .16 + 2.5)), o = V(Math.sin(k * 2.1) * .5, Math.cos(k * 1.7) * .35, Math.sin(k * 3.3) * .5).multiplyScalar(Math.sin(Math.PI * u) + .3);
  return { p: bez(ENTRANCE, SW_MID, SW_END, u).add(o), d: bezD(ENTRANCE, SW_MID, SW_END, Math.max(.02, Math.min(.98, u))), u };
};

// —— 2D layer: subtitles, labels (letters rise from a line), counters, graphics ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
function hexIcon(x, y, s, top) {
  const pts = [0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * Math.PI / 3) * s, y + Math.sin(i * Math.PI / 3) * s * .58]), dy = s * .55;
  g.fillStyle = '#b88a5e'; g.beginPath(); g.moveTo(...pts[0]); [0, 1, 2, 3].forEach(i => g.lineTo(pts[i][0], pts[i][1] + dy)); g.lineTo(...pts[3]); g.closePath(); g.fill();
  g.fillStyle = top; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x, y); g.lineTo(...pts[3]); g.lineTo(...pts[4]); g.lineTo(...pts[5]); g.closePath(); g.fill();
}
const SUB_FONT = '600 46px Quicksand', SUB_Y = H - 440, SUB_MAX = W - 200;
function wrap(text) {
  g.font = SUB_FONT; if (g.measureText(text).width <= SUB_MAX) return [text];
  const w = text.split(' '); let best = [text], bw = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (m < bw) { bw = m; best = [a, b]; } }
  return best;
}
const shown = {};   // id → { text (as reported), box }
// a label: Josefin Sans, letters rise from under a line, hold, fade; centred on cx (or left at x when align = 'left')
function tag(t, id, text, cx, y, t0, t1, o = {}) {
  if (t < t0 || t >= t1) return;
  const size = o.size || 54, track = o.track ?? 7;
  g.save(); g.font = `600 ${size}px "Josefin Sans"`; g.textBaseline = 'alphabetic';
  const ws = [...text].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + track * (text.length - 1);
  const x = o.align === 'left' ? cx : cx - tot / 2;
  const al = 1 - ss(seg(t, t1 - .2, t1));
  g.globalAlpha = al;
  g.save(); g.beginPath(); g.rect(x - 20, y - size * 1.8, tot + 40, size * 2.1); g.clip();
  let cx2 = x;
  [...text].forEach((ch, i) => {
    const s = t - (t0 + .06 + i * (o.fast ? 0 : .04));
    if (s >= 0) {
      const off = s < .24 ? size * 1.5 * Math.pow(1 - s / .24, 2) : -Math.sin((s - .24) * 14) * Math.exp(-(s - .24) * 8) * size * .17;
      g.shadowColor = 'rgba(15,30,55,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = o.color || '#ffffff'; g.fillText(ch, cx2, y + off);
    }
    cx2 += ws[i] + track;
  });
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.shadowColor = 'rgba(15,30,55,.4)'; g.shadowBlur = 6;
  const wl = ss(seg(t, t0, t0 + .45)); g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + tot * wl, y + 16); g.stroke();
  g.restore();
  if (t >= t0 + .06 + (o.fast ? 0 : (text.length - 1) * .04) + .24 && al > .99) shown[id] = { text: o.report || text, box: [x, y - size, x + tot, y + 20] };
}
function dashed(pts, color = 'rgba(255,255,255,.9)', w = 5, dash = [14, 12], alpha = 1) {
  if (pts.length < 2) return;
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.setLineDash(dash); g.shadowColor = 'rgba(40,20,0,.45)'; g.shadowBlur = 8;
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
}
function arrowHead(x, y, ang, s, color = '#fff', alpha = 1) {
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(ang); g.fillStyle = color; g.shadowColor = 'rgba(40,20,0,.45)'; g.shadowBlur = 8;
  g.beginPath(); g.moveTo(s, 0); g.lineTo(-s * .7, -s * .65); g.lineTo(-s * .35, 0); g.lineTo(-s * .7, s * .65); g.closePath(); g.fill(); g.restore();
}
function sunIcon(x, y, r, a, glow) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.scale(a, a);
  if (glow > 0) { const gr = g.createRadialGradient(0, 0, r * .5, 0, 0, r * 3); gr.addColorStop(0, `rgba(255,214,90,${.55 * glow})`); gr.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 3, 0, TAU); g.fill(); }
  g.shadowColor = 'rgba(80,40,0,.45)'; g.shadowBlur = 10; g.strokeStyle = '#ffd24a'; g.lineWidth = r * .18; g.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const an = i * TAU / 8; g.beginPath(); g.moveTo(Math.cos(an) * r * 1.35, Math.sin(an) * r * 1.35); g.lineTo(Math.cos(an) * r * 1.8, Math.sin(an) * r * 1.8); g.stroke(); }
  g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
}
const cs = (x, y, z = ONCOMB) => toScreen(combW(x, y, z));

function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'hook') {
    const n = T.bees.filter(b => t >= b).length;
    tag(t, 'count12', `${n} LEBAH`, W / 2, 330, 3.70, sh.t1, { size: 64, report: '00 LEBAH', fast: true });
  }
  if (id === 'dance') {
    // the path just walked (fading dots), then the whole "8"
    const pts = []; for (let k = 0; k < 70; k++) { const tt = t - k * .035; if (tt < T.dance) break; const d = dancer(tt); pts.push([...cs(d[0], d[1], ONCOMB - .25), k]); }
    g.save(); for (const [x, y, k] of pts) { g.globalAlpha = .9 * (1 - k / 70); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } g.restore();
    const e8 = ss(seg(t, T.eight, T.eight + .5));
    if (e8 > 0) {
      const L = runLen(t), R = L / 2 + .15, cx = ORIGIN[0] + DIR[0] * L / 2, cy = ORIGIN[1] + DIR[1] * L / 2;
      for (const sg of [1, -1]) {
        const loop = []; for (let i = 0; i <= 40; i++) { const ph = i / 40 * Math.PI; loop.push(cs(cx + DIR[0] * (L / 2) * Math.cos(ph) + sg * NRM[0] * R * Math.sin(ph), cy + DIR[1] * (L / 2) * Math.cos(ph) + sg * NRM[1] * R * Math.sin(ph), ONCOMB - .25)); }
        dashed(loop, 'rgba(255,246,216,.95)', 5, [10, 12], e8 * (t > T.sunLine ? .45 : .9));
      }
    }
    // the angle: "up" on the comb stands for the sun
    const O = cs(ORIGIN[0], ORIGIN[1], ONCOMB - .25), up = cs(ORIGIN[0], ORIGIN[1] + 3.0, ONCOMB - .25);
    const a1 = ss(seg(t, T.sunLine, T.sunLine + .45)), a2 = ss(seg(t, T.runLine, T.runLine + .45)), a3 = ss(seg(t, T.arc, T.arc + .5));
    if (a1 > 0) { dashed([O, [lerp(O[0], up[0], a1), lerp(O[1], up[1], a1)]], '#ffe27a', 6, [16, 12]); sunIcon(up[0], up[1] - 38, 26, pop(t, T.sunLine + .3, .35), 1 + .8 * Math.max(0, Math.sin(Math.PI * seg(t, T.sunPulse, T.sunPulse + 1.0)))); }
    if (a2 > 0) {
      const L = runLen(t) + .9, end = cs(ORIGIN[0] + DIR[0] * L, ORIGIN[1] + DIR[1] * L, ONCOMB - .25), e = [lerp(O[0], end[0], a2), lerp(O[1], end[1], a2)];
      dashed([O, e], '#ffffff', 6, [16, 12]); arrowHead(e[0], e[1], Math.atan2(e[1] - O[1], e[0] - O[0]), 22);
    }
    if (a3 > 0) {
      const rr = 1.0, arc = []; for (let i = 0; i <= 24; i++) { const an = ANG * i / 24 * a3; arc.push(cs(ORIGIN[0] + Math.sin(an) * rr, ORIGIN[1] + Math.cos(an) * rr, ONCOMB - .25)); }
      g.save(); g.strokeStyle = '#ffe27a'; g.lineWidth = 7; g.lineCap = 'round'; g.shadowColor = 'rgba(40,20,0,.45)'; g.shadowBlur = 8; g.beginPath(); arc.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore();
    }
    // distance: ticks along the run while it lengthens
    if (t >= T.longRun) {
      const L = runLen(t), n = Math.floor(L / .25);
      for (let i = 1; i <= n; i++) { const p = cs(ORIGIN[0] + DIR[0] * i * .25 + NRM[0] * .45, ORIGIN[1] + DIR[1] * i * .25 + NRM[1] * .45, ONCOMB - .25); g.save(); g.globalAlpha = ss(seg(t, T.longRun + i * .07, T.longRun + i * .07 + .15)); g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], p[1], 6, 0, TAU); g.fill(); g.restore(); }
    }
    tag(t, 'angle', 'SUDUT = ARAH', W / 2, 300, T.arc, sh.t1, { size: 56 });
    tag(t, 'dist', 'LAMA = JARAK', W / 2, 395, T.distLabel, sh.t1, { size: 56 });
  }
  if (id === 'flight') {   // the lead bee's route, drawn as it flies
    const u = eio(seg(t, T.swarm, T.swarm + 2.5)), pts = [];
    for (let i = 0; i <= 40 * u; i++) pts.push(toScreen(bez(ENTRANCE, SW_MID, SW_END, i / 40)));
    dashed(pts, 'rgba(255,255,255,.9)', 5, [12, 12]);
  }
  if (id === 'meadow') {
    const n = Math.round(visits(t));
    if (t >= T.count0 - .05) tag(t, 'visits', `${n} BUNGA`, W / 2, 330, T.count0 - .05, sh.t1, { size: 64, report: '000 BUNGA' });
  }
  if (id === 'nectar') {
    tag(t, 'nektar', 'NEKTAR', W / 2, 330, 36.9, 40.15, { size: 60 });
    tag(t, 'enzim', '+ ENZIM', W / 2, 330, 40.15, sh.t1, { size: 60, color: '#ffe08a' });
    const e = seg(t, T.enzyme, T.enzyme + .8);
    if (e > 0 && e < 1) { const p = toScreen(nectar.position); for (let i = 0; i < 10; i++) { const an = i * TAU / 10 + .3, rr = 20 + 90 * eo(e); g.save(); g.globalAlpha = 1 - e; g.fillStyle = '#fff2b0'; g.translate(p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr); g.rotate(an); g.fillRect(-8, -2.5, 16, 5); g.restore(); } }
  }
  if (id === 'fan') {
    // air: arrows down past the fanning bees and out
    const a = ss(seg(t, T.fan, T.fan + .5));
    if (a > 0) for (let i = 0; i < 4; i++) {
      const ph = ((t - T.fan) * .9 + i * .25) % 1, x = R_FAN[0] - 2.1 + i * 1.4, y0 = R_FAN[1] + 1.6 - ph * 3.2;
      const p0 = cs(x, y0 + 1.0, ONCOMB + .6), p1 = cs(x, y0, ONCOMB + .6); dashed([p0, p1], '#ffffff', 7, [14, 10], a * Math.sin(Math.PI * ph));
      arrowHead(p1[0], p1[1], Math.PI / 2, 22, '#fff', a * Math.sin(Math.PI * ph));
    }
    // water meter
    const m = ss(seg(t, T.meter, T.meter + .4));
    if (m > 0) {
      const x = W - 175, y0 = 470, h = 520, w = 74, pct = waterPct(t);
      g.save(); g.globalAlpha = m; g.shadowColor = 'rgba(30,15,0,.45)'; g.shadowBlur = 12;
      g.fillStyle = 'rgba(40,22,8,.35)'; g.beginPath(); g.roundRect(x - w / 2, y0, w, h, w / 2); g.fill();
      g.shadowBlur = 0; const fh2 = (h - 16) * pct / 100; g.fillStyle = '#7fd0ff'; g.beginPath(); g.roundRect(x - w / 2 + 8, y0 + h - 8 - fh2, w - 16, fh2, (w - 16) / 2); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - w / 2, y0, w, h, w / 2); g.stroke();
      for (const v of [70, 18]) { const yy = y0 + h - 8 - (h - 16) * v / 100; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - w / 2 - 18, yy - 2, 14, 4); }
      g.restore();
      tag(t, 'kadar', 'KADAR AIR', W / 2, 330, T.meter, sh.t1, { size: 56 });
      tag(t, 'pct', `${Math.round(pct)}%`, x, y0 + h + 86, T.meter + .15, sh.t1, { size: 66, report: '00%' });
    }
  }
  if (id === 'end') {
    tag(t, 'end12', '12 LEBAH', W / 2, 300, T.lbl12, DUR + 1, { size: 64 });
    tag(t, 'endSpoon', '1 SENDOK TEH', W / 2, 400, T.lblSpoon, DUR + 1, { size: 64, color: '#ffe08a' });
  }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 170, 0, SUB_Y + 170); gr.addColorStop(0, 'rgba(20,12,4,0)'); gr.addColorStop(.5, `rgba(20,12,4,${.22 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(20,12,4,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 170, W, 340); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    hexIcon(x0 + 18, SUB_Y - 6 - (lines.length - 1) * 28, 17, sh.id === 'end' || sh.id === 'hook' ? '#ffc676' : ['dance', 'nectar', 'fan', 'caps'].includes(sh.id) ? '#f2b44a' : '#a3d07c');
    lines.forEach((s, i) => { g.shadowColor = 'rgba(15,25,45,.7)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
    g.restore();
  }
}

// —— render(t) ——
function render(t) {
  const sh = shotAt(t), sk = skyOf(SHOT_SKY[sh.id]); cam(t, sh);
  const inside = ['dance', 'nectar', 'fan', 'caps'].includes(sh.id);
  sea.near.position.y = -.26; sea.far.position.y = -.8;
  sea.U.uTime.value = t; sea.U.uAmp.value = .8; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.drawShallow(shallow);
  { const f = V(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg.x, CAM.tg.z); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = 0; }
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  sun.color.copy(sk.sun); sun.intensity = sk.sunI;
  if (inside) { sun.position.copy(CAM.tg).add(V(-.45, .62, .64).normalize().multiplyScalar(60)); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 20, far: 100 }); }
  else {
    const se = sk.el * DEG, sa = (sk.az + CAM.az - 75) * DEG;
    sun.position.set(CAM.tg.x + Math.cos(se) * Math.sin(sa) * 60, CAM.tg.y + Math.sin(se) * 60, CAM.tg.z + Math.cos(se) * Math.cos(sa) * 60);
    const ext = sh.id === 'flight' ? 13 : 8; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 20, far: 110 });
  }
  sun.target.position.copy(CAM.tg); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor); post.comp.stars.value = 0; post.comp.time.value = t;
  const gd = post.grade; gd.sat.value = inside ? 1.05 : 1.02; gd.contrast.value = .06; gd.lift.value.setRGB(.018, .015, .02); gd.vig.value = inside ? .26 : .16;
  if (gd.tint) gd.tint.value.setRGB(1, inside ? .98 : 1, inside ? .93 : 1);

  // —— reset pooled things ——
  bees.forEach(b => { b.g.visible = false; b.pol.visible = false; });
  nectar.visible = false; vapor.count = 0; grains.count = 0;
  drop.visible = strand.visible = pool.visible = false;

  // —— honey drip (spoon shots) ——
  if (sh.id === 'hook' || sh.id === 'end') {
    const P = 1.9, s = t - T.drip;
    if (s > 0) {
      const u = (s % P) / P, k = Math.floor(s / P);
      const grow = seg(u, 0, .55), fall = seg(u, .55, .75);
      const dy = fall > 0 ? (DRIP_TOP.y - DRIP_GROUND.y) * fall * fall : 0;
      drop.visible = u < .76; drop.position.copy(DRIP_TOP).lerp(DRIP_GROUND, 0).add(V(0, -.05 - .06 * grow - dy, 0)).lerp(V(DRIP_GROUND.x, DRIP_TOP.y - .05 - .06 * grow - dy, DRIP_GROUND.z), fall);
      drop.scale.set(.6 + .5 * grow, (.6 + .5 * grow) * (1 + .5 * fall), .6 + .5 * grow);
      strand.visible = u < .6; strand.scale.set(1, .06 + .1 * grow, 1); strand.position.copy(DRIP_TOP).add(V(0, -(.06 + .1 * grow) / 2, 0));
      pool.visible = true; const pr = Math.min(1, .35 + .12 * (k + seg(u, .75, 1))); pool.scale.set(pr, 1, pr * 1.2); pool.position.copy(DRIP_GROUND);
    }
  }

  // —— shot contents ——
  if (sh.id === 'hook') beeRing(t, T.bees, BEE_ISLE);
  if (sh.id === 'end') beeRing(t, T.bees.map(() => -1), BEE_ISLE);
  if (sh.id === 'hive') {
    // scout: flies in from the right, lands on the board, walks in
    const s0 = HV.clone().add(V(3.4, 2.7, 2.6)), c0 = HV.clone().add(V(2.4, 1.0, 3.4)), land = BOARD.clone().add(hiveP(0, 0, .25).sub(HV));
    const b = bees[0];
    if (t < T.scoutHome) { const u = eio(seg(t, T.scoutIn, T.scoutHome)); const p = bez(s0, c0, land, u).add(V(0, .06 * Math.sin(t * 7), 0)); placeBee(b, p, bezD(s0, c0, land, Math.max(.02, u)).setY(0), UP, BEE_ISLE * 1.15); flying(b, t); }
    else { const u = ss(seg(t, T.scoutHome + .1, T.scoutHome + .5)); const p = land.clone().lerp(ENTRANCE.clone().setY(land.y), u); placeBee(b, p, ENTRANCE.clone().sub(land).setY(0), UP, BEE_ISLE * 1.15); wings(b, t, lerp(.3, 1.2, u), .8 * (1 - u), 9.3); }
    // two guards on the board
    [[-.24, -.05], [.22, .08]].forEach(([dx, dz], k) => { const bb = bees[1 + k]; const p = hiveP(dx, .66 + .05, 1.08 + dz); placeBee(bb, p, p.clone().sub(ENTRANCE).setY(0).add(V(Math.sin(t * 1.3 + k) * .2, 0, 0)), UP, BEE_ISLE); resting(bb, t); });
  }
  if (inside) updateComb(t);
  if (sh.id === 'dance') {
    const d = dancer(t), b = bees[0];
    placeBee(b, combW(d[0], d[1], ONCOMB), V(d[2], d[3], 0), OUT, BEE_COMB); wings(b, t, d[4] ? .9 : 1.2, d[4] ? .25 : .03, d[4] ? 12 : 2);
    // followers: face the dancer, edge after it
    [[-1.6, .6], [1.55, 1.9], [-1.1, -1.9], [1.7, -1.4]].forEach(([x, y], k) => {
      const bb = bees[1 + k], px = ORIGIN[0] + x + .1 * Math.sin(t * .8 + k), py = ORIGIN[1] + 1 + y + .1 * Math.cos(t * .7 + k);
      placeBee(bb, combW(px, py, ONCOMB), V(d[0] - px, d[1] - py, 0), OUT, BEE_COMB); resting(bb, t);
    });
  }
  if (sh.id === 'flight') {
    for (let k = 0; k < 8; k++) { const { p, d } = swarmPos(k, t); placeBee(bees[k], p, d, UP, .6); flying(bees[k], t); }
    bees.slice(8, 10).forEach((b, k) => { const p = hiveP(k ? .2 : -.2, .72, 1.1); placeBee(b, p, p.clone().sub(ENTRANCE).setY(0), UP, .55); resting(b, t); });
  }
  if (sh.id === 'meadow') {
    for (let j = 0; j < FORAGERS; j++) {
      const { p, d, at } = forager(j, t), b = bees[j]; placeBee(b, p, d.lengthSq() > 1e-6 ? d : V(1, 0, 0), UP, BEE_ISLE * 1.45); flying(b, t, at ? .6 : 1);
      const pl = ss(seg(t, T.pollen - .2, T.pollen + .4)); b.pol.visible = pl > 0; b.pol.scale.setScalar(Math.max(.001, pl));
    }
    // flowers: nod on each visit; petals → fruit after T.fruit (a wave across the meadow)
    let gi = 0;
    for (const f of flowers) {
      let nod = 0; for (const ta of f.arr) { const s = t - ta; if (s > 0 && s < .6) nod = Math.max(nod, Math.sin(s * 14) * Math.exp(-s * 6)); }
      f.g.rotation.x = .12 * nod;
      const tf = T.fruit + clamp((f.x - MEADOW.x + 2.5) / 5) * .9, fp = pop(t, tf, .34), gone = ss(seg(t, tf - .12, tf + .2));
      f.pet.scale.setScalar(Math.max(.001, 1 - gone)); f.pet.position.y = -.15 * gone;
      f.fr.visible = fp > 0; f.fr.scale.setScalar(Math.max(.001, fp));
      // pollen puffs on arrivals from T.pollen - .5
      for (const ta of f.arr) { const s = t - ta; if (ta < T.pollen - .5 || s < 0 || s > .9 || gi > 190) continue;
        for (let i = 0; i < 7; i++) { const an = i * TAU / 7 + ta * 3, rr = .08 + .35 * eo(s / .9); _o.position.set(f.x + Math.cos(an) * rr, f.top + .05 + .25 * Math.sin(Math.PI * s / .9) - .2 * s, f.z + Math.sin(an) * rr); _o.rotation.set(an, an, 0); _o.scale.setScalar(Math.max(.001, 1 - s / .9)); _o.updateMatrix(); grains.setMatrixAt(gi++, _o.matrix); } }
    }
    grains.count = gi; grains.instanceMatrix.needsUpdate = true;
  } else {
    for (const f of flowers) { const fr = t >= 36.25; f.g.rotation.x = 0; f.pet.scale.setScalar(fr ? .001 : 1); f.pet.position.y = 0; f.fr.visible = fr; f.fr.scale.setScalar(1); }
  }
  if (sh.id === 'nectar') {
    const A = [R_NECT[0] - 1.12, R_NECT[1] + .3], B = [R_NECT[0], R_NECT[1] - .3], Cc = [R_NECT[0] + 1.12, R_NECT[1] + .3];
    const turn = ss(seg(t, T.pass1 + 1.0, T.pass2 - .05));
    const fB = V(lerp(A[0] - B[0], Cc[0] - B[0], turn), lerp(A[1] - B[1], Cc[1] - B[1], turn) + .9 * Math.sin(Math.PI * turn), 0);
    placeBee(bees[0], combW(A[0], A[1], ONCOMB), V(B[0] - A[0], B[1] - A[1], 0), OUT, BEE_COMB); resting(bees[0], t);
    placeBee(bees[1], combW(B[0], B[1], ONCOMB), fB, OUT, BEE_COMB); resting(bees[1], t);
    placeBee(bees[2], combW(Cc[0], Cc[1], ONCOMB), V(B[0] - Cc[0], B[1] - Cc[1], 0), OUT, BEE_COMB); resting(bees[2], t);
    const mouth = (P, Q, k = .6) => [P[0] + (Q[0] - P[0]) / Math.hypot(Q[0] - P[0], Q[1] - P[1]) * k, P[1] + (Q[1] - P[1]) / Math.hypot(Q[0] - P[0], Q[1] - P[1]) * k];
    const mA = mouth(A, B), mB1 = mouth(B, A), mB2 = mouth(B, Cc), mC = mouth(Cc, B);
    let p;
    if (t < T.pass1) p = mA;
    else if (t < T.pass1 + .9) { const u = eio(seg(t, T.pass1, T.pass1 + .9)); p = [lerp(mA[0], mB1[0], u), lerp(mA[1], mB1[1], u)]; }
    else if (t < T.pass2) { const u = turn; p = [lerp(mB1[0], mB2[0], u), lerp(mB1[1], mB2[1], u) + .55 * Math.sin(Math.PI * u)]; }
    else { const u = eio(seg(t, T.pass2, T.pass2 + .8)); p = [lerp(mB2[0], mC[0], u), lerp(mB2[1], mC[1], u)]; }
    nectar.visible = true; nectar.position.copy(combW(p[0], p[1], ONCOMB + .12));
    const e = ss(seg(t, T.enzyme, T.enzyme + .75)); nectar.material.color.set('#f2efc4').lerp(C_HONEY, e); nectar.material.emissiveIntensity = .35 * e;
    const sc = 1 + .25 * Math.sin(t * 5) * .2 + .35 * Math.exp(-Math.max(0, t - T.enzyme) * 5) * (t > T.enzyme ? 1 : 0); nectar.scale.setScalar(sc);
    bees.slice(3, 5).forEach((b, k) => { const x = R_NECT[0] + [-1.5, 1.6][k], y = R_NECT[1] + [-2.0, -2.3][k]; placeBee(b, combW(x, y, ONCOMB), V(Math.cos(k * 2 + t * .3), Math.sin(k * 2 + t * .3), 0), OUT, BEE_COMB); resting(b, t); });
  }
  if (sh.id === 'fan') {
    const go = seg(t, T.fan - .3, T.fan + .2);
    for (let k = 0; k < 5; k++) {
      const b = bees[k], x = R_FAN[0] - 2.4 + k * 1.2, y = R_FAN[1] - .75 + (k % 2) * .35;
      placeBee(b, combW(x, y, ONCOMB), V(0, -1, 0), OUT, BEE_COMB); wings(b, t, lerp(1.2, .5, go), lerp(.03, .75, go), lerp(2, 10.7, go));
    }
    // vapour leaving the cells
    let vi = 0;
    for (let k = 0; k < 40; k++) {
      const t0 = T.fan + .2 + k * .16, s = t - t0; if (s < 0 || s > 2.2) continue;
      const x = R_FAN[0] - 2.6 + ((k * 37) % 53) / 53 * 5.2, y = R_FAN[1] + .2 + ((k * 23) % 31) / 31 * 3.0;
      _o.position.copy(combW(x + .25 * Math.sin(s * 2 + k), y - s * 1.2, CDEP + .25 + s * .5)); _o.rotation.set(k, k, 0); _o.scale.setScalar(Math.max(.001, (.6 + s * .6) * Math.sin(Math.PI * s / 2.2))); _o.updateMatrix(); vapor.setMatrixAt(vi++, _o.matrix);
    }
    vapor.count = vi; vapor.instanceMatrix.needsUpdate = true;
  }
  if (sh.id === 'caps') {
    // one builder bee walks along the capping front
    const b = bees[0], u = .85 * seg(t, T.caps - .2, T.capsEnd + .2), y = R_CAPS[1] + 3.6 - 7.2 * u;
    placeBee(b, combW(R_CAPS[0] + 1.15 + .2 * Math.sin(t * 3), y, ONCOMB + .08), V(.3 * Math.cos(t * 3), -1, 0), OUT, BEE_COMB); resting(b, t);
    const b2 = bees[1]; placeBee(b2, combW(R_CAPS[0] - 1.9, R_CAPS[1] - 2.9, ONCOMB + .08), V(.6, .8, 0), OUT, BEE_COMB); resting(b2, t);
  }
  post.composer.render();
  hud(t, sh);
}

window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => { return Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] })); };
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
render(+(QS.get('t') ?? 0));
window.READY = true;

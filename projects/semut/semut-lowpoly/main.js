// Jalan Tol Feromon — Low-poly Isometric Island (9:16, 60 s)
// A garden island at ant scale: nest mound (near the camera), a rock in the middle, a sugar crumb pile (far side).
// Two routes go around the rock: short (screen left) and long (screen right). Pheromone trails are glowing ribbons on the dirt.
// Ten shots, hard cuts on the beat; render(t) is a pure function of time.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, seg, ss, eio, eo, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, shotAt, pop, shortW, longW, subAt } from './timeline.js';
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
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .45, aoScale: 1.4, aoThickness: .9 });
post.bloom.strength = .35; post.bloom.threshold = .9; post.bloom.radius = .55;
const sea = makeSea(scene);
const rnd = mulberry(23);
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, ...o });
const jit = (hex, k = .05) => { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + (rnd() - .5) * 2 * k)); return c; };
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .75 });

// —— island: flat dirt yard in the middle, grass around, a rise with pines at the back ——
const tiles = [], shallow = [];
const TOP = { grass: ['#a3d07c', '#c49a6c'], dirt: ['#dcb98c', '#b98d60'], sand: ['#f2ddb0', '#d8b88a'], hill: ['#93c46e', '#b99268'] };
for (let q = -5; q <= 5; q++) for (let r = -5; r <= 5; r++) {
  const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)); if (d > 5) continue;
  const x = Math.sqrt(3) * (q + r / 2), z = 1.5 * r;
  let kind = 'grass', top = 0;
  if (Math.abs(x) < 5.6 && Math.abs(z) < 4.6) kind = 'dirt';
  if (d >= 5) { kind = 'sand'; top = -.14; }
  if (x > 6.2 && d >= 4 && kind !== 'sand') { kind = 'hill'; top = .8; }
  if (d === 5 && rnd() < .35) continue;
  const [tc, sc] = TOP[kind];
  const side = mesh(new THREE.CylinderGeometry(.97, .97, top + 4 - .07, 6), M(jit(sc, .04)));
  side.position.set(x, (top - .07 - 4) / 2, z);
  const cap = mesh(new THREE.CylinderGeometry(.97, .97, .12, 6), M(jit(tc, kind === 'dirt' ? .025 : .05)));
  cap.position.set(x, top - .06, z);
  scene.add(side, cap); tiles.push({ x, z, top, kind }); shallow.push([x, z, 1.5, 1]);
}
for (const tl of tiles) {
  if (tl.kind === 'grass' && rnd() < .45) {
    const g = new THREE.Group();
    if (rnd() < .5) { const trunk = mesh(new THREE.CylinderGeometry(.08, .1, .8, 5), M('#8a6a4a')); trunk.position.y = .4; const crown = mesh(new THREE.IcosahedronGeometry(.5, 0), M(jit('#7fbf68', .06))); crown.position.y = 1.05; g.add(trunk, crown); }
    else for (let k = 0; k < 5; k++) { const h = .35 + rnd() * .4; const b = mesh(new THREE.ConeGeometry(.06, h, 4), M(jit('#6fb05a', .06))); b.position.set((rnd() - .5) * .8, h / 2, (rnd() - .5) * .8); b.rotation.z = (rnd() - .5) * .4; g.add(b); }
    g.position.set(tl.x + (rnd() - .5) * .5, tl.top, tl.z + (rnd() - .5) * .5); scene.add(g);
  }
  if (tl.kind === 'hill') for (let k = 0; k < 2; k++) {
    const g = new THREE.Group(); const h = .9 + rnd() * .5;
    const c1 = mesh(new THREE.ConeGeometry(.42, h, 6), M(jit('#5f9e6e', .05))); c1.position.y = h / 2 + .2;
    const tr = mesh(new THREE.CylinderGeometry(.06, .07, .3, 5), M('#7a5a3e')); tr.position.y = .15;
    g.add(c1, tr); g.position.set(tl.x + (rnd() - .5) * .9, tl.top, tl.z + (rnd() - .5) * .9); scene.add(g);
  }
  if (tl.kind === 'dirt' && rnd() < .5) { const p = mesh(new THREE.DodecahedronGeometry(.06 + rnd() * .08, 0), M(jit('#b8ab9c', .06))); p.position.set(tl.x + (rnd() - .5) * 1.4, .03, tl.z + (rnd() - .5) * 1.4); scene.add(p); }
}

// —— props: nest mound, rock, sugar pile, a fallen leaf, a twig ——
const NEST = V(-4.6, 0, -.2), HOLE = V(-3.75, .1, -.2), SUGAR = V(4.3, 0, -.3);
{
  const prof = [[1.45, 0], [1.38, .18], [1.18, .42], [.86, .64], [.5, .78], [.26, .8], [.2, .74], [0, .7]].map(([r, y]) => new THREE.Vector2(r, y));
  const mound = mesh(new THREE.LatheGeometry(prof, 12), M('#b07a4a')); mound.position.copy(NEST); scene.add(mound);
  for (let k = 0; k < 22; k++) { const a = rnd() * TAU, rr = .4 + rnd() * 1.0; const g = mesh(new THREE.DodecahedronGeometry(.05 + rnd() * .05, 0), M(jit('#c48c58', .07))); g.position.set(NEST.x + Math.cos(a) * rr, .8 * (1 - rr / 1.45) + .02, NEST.z + Math.sin(a) * rr); scene.add(g); }
  const hole = mesh(new THREE.CircleGeometry(.22, 9), new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: 1 }), false);
  hole.position.copy(HOLE).add(V(-.05, .1, 0)); hole.lookAt(HOLE.clone().add(V(1, .55, 0))); scene.add(hole);
  const topHole = mesh(new THREE.CircleGeometry(.18, 9), new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: 1 }), false); topHole.rotation.x = -Math.PI / 2; topHole.position.copy(NEST).add(V(0, .72, 0)); scene.add(topHole);
}
const ROCK = V(.2, 0, .55);
{ const r = mesh(new THREE.DodecahedronGeometry(1.25, 0), M('#b9b1a6')); r.scale.set(1.25, .8, 1.0); r.position.copy(ROCK).add(V(0, .55, 0)); r.rotation.y = .4; scene.add(r);
  const r2 = mesh(new THREE.DodecahedronGeometry(.55, 0), M('#a8a095')); r2.position.copy(ROCK).add(V(1.1, .25, .9)); scene.add(r2); }
const sugar = new THREE.Group(); sugar.position.copy(SUGAR); scene.add(sugar);
const SUGM = M('#fbfbf6', { roughness: .35, emissive: '#e8f4ff', emissiveIntensity: .12 });
for (const [x, y, z, s] of [[0, .22, 0, .44], [.32, .15, .28, .3], [-.3, .14, .22, .28], [.12, .13, -.36, .26], [-.22, .48, -.05, .22], [.36, .1, -.18, .2]]) {
  const c = mesh(new THREE.BoxGeometry(s, s, s), SUGM); c.position.set(x, y, z); c.rotation.set(rnd(), rnd() * 3, rnd()); sugar.add(c);
}
{ // a fallen leaf on the long route side and a twig
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.7, .5, 1.6, 0); sh.quadraticCurveTo(.7, -.5, 0, 0);
  const lf = mesh(new THREE.ShapeGeometry(sh, 4), new THREE.MeshStandardMaterial({ color: '#e0a53c', flatShading: true, roughness: .8, side: THREE.DoubleSide })); lf.rotation.x = -Math.PI / 2; lf.rotation.z = .6; lf.position.set(-1.4, .03, 4.3); scene.add(lf);
  const tw = mesh(new THREE.CylinderGeometry(.05, .07, 2.4, 5), M('#8a623e')); tw.rotation.z = Math.PI / 2; tw.rotation.y = .35; tw.position.set(2.4, .06, -3.4); scene.add(tw);
}

// —— routes (x = nest → sugar is "up" on screen; +z is screen right) ——
const ground = .012;
const curve = pts => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, ground, z)), false, 'centripetal');
const SHORT = curve([[HOLE.x, HOLE.z], [-2.4, -.95], [-.6, -1.45], [1.4, -1.35], [3.0, -.85], [SUGAR.x - .55, SUGAR.z]]);
const LONG = curve([[HOLE.x, HOLE.z], [-3.0, 1.3], [-1.9, 2.9], [.1, 3.55], [2.1, 3.0], [3.3, 1.6], [SUGAR.x - .5, SUGAR.z + .25]]);
const L_SHORT = SHORT.getLength(), L_LONG = LONG.getLength();
// the scout's wander (out) — meandering from the hole to the sugar
const WANDER = (() => { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; const x = lerp(HOLE.x, SUGAR.x - .6, u) + .5 * Math.sin(u * 23); const z = lerp(HOLE.z, SUGAR.z, u) + 2.4 * Math.sin(u * TAU * 1.6) * Math.sin(Math.PI * u) + .55 * Math.sin(u * 31 + 1); pts.push(V(x, ground, z)); } return new THREE.CatmullRomCurve3(pts); })();

// glowing ribbons laid on the dirt (two layers: a soft wide halo + a bright core); updated each frame
function makeRibbon(n, color) {
  const mk = (op, add = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 2 * 3), 3)); const idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1 + add), transparent: true, opacity: op, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); return m; };
  return { n, halo: mk(.22), core: mk(.85, .45) };
}
function setRibbon(rb, crv, u0, u1, width, alpha, y = .02) {
  for (const [m, wf, op, dy] of [[rb.halo, 2.6, .22, 0], [rb.core, 1, .85, .004]]) {
    const p = m.geometry.attributes.position, n = rb.n;
    m.visible = alpha > .003 && u1 > u0 + .001 && width > .001; if (!m.visible) continue;
    for (let i = 0; i <= n; i++) {
      const u = lerp(u0, u1, i / n), c = crv.getPointAt(clamp(u, 0, 1)), tg = crv.getTangentAt(clamp(u, 0, 1));
      const nx = -tg.z, nz = tg.x, w = width * wf * .5 * (1 - .4 * Math.pow(Math.abs(i / n - .5) * 2, 6)) * (.85 + .15 * Math.sin(u * 60));
      p.setXYZ(i * 2, c.x + nx * w, y + dy, c.z + nz * w); p.setXYZ(i * 2 + 1, c.x - nx * w, y + dy, c.z - nz * w);
    }
    p.needsUpdate = true; m.material.opacity = op * alpha;
  }
}
const PH = '#62f0d8';
const ribShort = makeRibbon(160, PH), ribLong = makeRibbon(200, PH);

// —— ants: one painted body + 6 leg pivots + 2 antenna pivots; local forward +z, up +y, length ≈ 1 ——
const cylBetween = (a, b, r, hex) => { const d = b.clone().sub(a), L = d.length(); const g = new THREE.CylinderGeometry(r * .8, r, L, 4); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return paint(g, hex); };
const BODY = '#4a2016', DARK = '#2a120c';
const antBody = mergeGeometries([
  paint(new THREE.IcosahedronGeometry(.22, 1).scale(1, .82, 1.32).translate(0, .2, -.34), DARK),
  paint(new THREE.IcosahedronGeometry(.06, 0).translate(0, .17, -.09), BODY),
  paint(new THREE.IcosahedronGeometry(.11, 0).scale(1, .9, 1.9).translate(0, .18, .08), BODY),
  paint(new THREE.IcosahedronGeometry(.15, 0).scale(1.08, .9, 1).translate(0, .21, .34), DARK),
  paint(new THREE.IcosahedronGeometry(.045, 0).translate(.12, .24, .38), '#120806'), paint(new THREE.IcosahedronGeometry(.045, 0).translate(-.12, .24, .38), '#120806'),
  paint(new THREE.ConeGeometry(.03, .12, 4).rotateX(Math.PI / 2).rotateY(-.4).translate(.05, .15, .49), DARK), paint(new THREE.ConeGeometry(.03, .12, 4).rotateX(Math.PI / 2).rotateY(.4).translate(-.05, .15, .49), DARK),
]);
const legGeo = side => mergeGeometries([cylBetween(V(0, 0, 0), V(side * .2, .09, 0), .022, BODY), cylBetween(V(side * .2, .09, 0), V(side * .42, -.17, 0), .016, DARK)]);
const LEG_L = legGeo(-1), LEG_R = legGeo(1);
const antGeo = side => mergeGeometries([cylBetween(V(0, 0, 0), V(side * .03, .16, .08), .014, DARK), cylBetween(V(side * .03, .16, .08), V(side * .16, .2, .3), .012, DARK)]);
const ANT_L = antGeo(-1), ANT_R = antGeo(1);
const crumbGeo = new THREE.BoxGeometry(.16, .16, .16);
const LEG_Z = [.17, .08, -.01], LEG_SPLAY = [-.55, 0, .6];
const ants = Array.from({ length: 34 }, (_, i) => {
  const g = new THREE.Group(); g.add(mesh(antBody, VC));
  const legs = [];
  for (let k = 0; k < 3; k++) for (const side of [-1, 1]) { const p = new THREE.Group(); p.position.set(side * .07, .15, LEG_Z[k]); p.add(mesh(side < 0 ? LEG_L : LEG_R, VC)); g.add(p); legs.push({ p, side, k, ph: ((k % 2 === 0) === (side < 0)) ? 0 : Math.PI }); }
  const an = [-1, 1].map(side => { const p = new THREE.Group(); p.position.set(side * .05, .27, .44); p.add(mesh(side < 0 ? ANT_L : ANT_R, VC, false)); g.add(p); return { p, side }; });
  const crumb = mesh(crumbGeo, SUGM); crumb.position.set(0, .2, .62); crumb.visible = false; g.add(crumb);
  g.visible = false; scene.add(g);
  return { g, legs, an, crumb, ph: i * 1.37 };
});
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
function placeAnt(a, p, fwd, s, o = {}) {
  _z.copy(fwd).setY(0); if (_z.lengthSq() < 1e-8) _z.set(1, 0, 0); _z.normalize(); _y.set(0, 1, 0); _x.crossVectors(_y, _z);
  _m.makeBasis(_x, _y, _z); a.g.quaternion.setFromRotationMatrix(_m); a.g.position.copy(p); a.g.scale.setScalar(Math.max(1e-3, s)); a.g.visible = s > 1e-3;
  const gait = o.gait ?? 0, amp = o.walk ?? .38;   // gait = distance walked / stride (phase), walk = swing amplitude
  for (const l of a.legs) { const sw = Math.sin(gait * TAU + l.ph); l.p.rotation.set(0, LEG_SPLAY[l.k] * -l.side * .5 + amp * sw * -l.side, l.side * (.05 + .12 * Math.max(0, Math.cos(gait * TAU + l.ph)) * (amp > .05 ? 1 : 0))); }
  const tt = o.t ?? 0, sniff = o.sniff ?? 0;
  for (const n of a.an) n.p.rotation.set(.25 * Math.sin(tt * 7 + a.ph + n.side) + sniff * (.55 + .35 * Math.sin(tt * 11 + n.side * 1.7)), n.side * .15 * Math.sin(tt * 5 + a.ph), 0);
  a.crumb.visible = !!o.carry; if (o.carry) a.crumb.scale.setScalar(o.carry === true ? 1 : o.carry);
}
const ANT = .5;   // ant scale in island shots (≈ 0.5 m: a garden at ant scale)
// an ant walking along a curve: s = distance from the start (m); dir = +1 out (to sugar) / −1 home
function onCurve(a, crv, L, s, dir, scale, t, o = {}) {
  const u = clamp(s / L, 0, 1), p = crv.getPointAt(u), tg = crv.getTangentAt(u).multiplyScalar(dir);
  const side = V(-tg.z, 0, tg.x).multiplyScalar((o.lane ?? 0) * (o.laneW ?? .34));
  placeAnt(a, p.add(side).setY(o.y ?? ground), tg, scale, { gait: s / .45, t, carry: o.carry });
}
// a column on a route: n ants, half going out, half coming home with sugar
function column(t, crv, L, n, speed, scale, from = 0) {
  for (let k = 0; k < n; k++) {
    const a = ants[from + k], out = k % 2 === 0, j = Math.floor(k / 2), s = ((t * speed + j * L / (n / 2) + (out ? 0 : L / n)) % L + L) % L;
    onCurve(a, crv, L, out ? s : L - s, out ? 1 : -1, scale, t, { carry: !out, lane: out ? .45 : -.45 });
  }
}

// scent wisps (antenna shot) and sugar sparkles: pooled
const wisps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.028, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(PH).multiplyScalar(1.3), transparent: true, opacity: .5, depthWrite: false, toneMapped: false }), 60); wisps.count = 0; wisps.frustumCulled = false; scene.add(wisps);
const _o = new THREE.Object3D();
// big cookie chunk carried by the team
const cookie = new THREE.Group(); scene.add(cookie);
{ const c = mesh(new THREE.DodecahedronGeometry(.6, 0), M('#d39a55')); c.scale.set(1.25, .5, 1.05); cookie.add(c);
  for (const [x, y, z] of [[.3, .25, .2], [-.35, .22, -.1], [.05, .28, -.35], [-.1, .2, .4]]) { const ch = mesh(new THREE.DodecahedronGeometry(.1, 0), M('#4a2a16')); ch.position.set(x, y, z); cookie.add(ch); } }
cookie.visible = false;
// big crumb lifted in the strength shot
const bigCrumb = mesh(new THREE.BoxGeometry(.48, .42, .44), SUGM); bigCrumb.visible = false; scene.add(bigCrumb);

// —— light & sky per shot ——
const hemi = new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const C = h => new THREE.Color(h);
const SKY = {
  day: ['#9cc6e4', '#f6e7d4', '#3ea3b8', '#86dfd1', '#fff3de', 2.5, '#eef6fb', '#c4b69b', 1.15, 42, 0],
  morning: ['#a9bfe6', '#ffd8bf', '#4b9bb5', '#8fd8cc', '#ffd8b0', 2.2, '#f1e6ee', '#c2ab92', 1.15, 22, 25],
  noon: ['#86c0ea', '#f3ecd9', '#35a3bc', '#84e2d2', '#fff7e8', 2.6, '#eef6fb', '#c8bb9e', 1.15, 50, -10],
  sunset: ['#a3a9dc', '#ffcc9c', '#4b9db4', '#8fd8c8', '#ffc27a', 2.3, '#f6e6ee', '#c8a88a', 1.0, 24, 18],
};
const SHOT_SKY = { hook: 'day', scout: 'morning', phero: 'day', antenna: 'day', follow: 'day', paths: 'noon', column: 'noon', lift: 'noon', team: 'noon', end: 'sunset' };
const skyOf = k => { const a = SKY[k]; return { zen: C(a[0]), hor: C(a[1]), deep: C(a[2]), shal: C(a[3]), sun: C(a[4]), sunI: a[5], hs: C(a[6]), hg: C(a[7]), hI: a[8], el: a[9], az: a[10] }; };

// —— scout motion ——
const SCOUT_V = WANDER.getLength() / (T.found - T.scoutOut);
const scoutOut = t => { const u = eio(seg(t, T.scoutOut, T.found)) * .15 + seg(t, T.scoutOut, T.found) * .85; return { p: WANDER.getPointAt(u), d: WANDER.getTangentAt(u), s: u * WANDER.getLength() }; };
const HOME_V = L_LONG / (T.homeArrive - T.home - .3);
const scoutHomeS = t => clamp((t - T.home - .3) * HOME_V, 0, L_LONG);   // distance from the sugar end along the long route

// —— cameras ——
let CAM = {};
function cam(t, sh) {
  const u = seg(t, sh.t0, sh.t1);
  let tg, az, el, fh, oy = .05, tilt = .3;
  switch (sh.id) {
    case 'hook': tg = SHORT.getPointAt(.42).add(V(0, .3, 0)); az = lerp(-96, -84, ss(u)); el = 30; fh = lerp(7.2, 6.4, eio(u)); oy = .04; break;
    case 'scout': { const sp = t < T.scoutOut ? HOLE.clone() : scoutOut(Math.min(t, T.found)).p; const lag = scoutOut(Math.max(T.scoutOut, Math.min(t, T.found) - .8)).p; tg = (t < T.scoutOut ? HOLE.clone() : sp.clone().lerp(lag, .5)).add(V(.4, .2, 0)); tg.x = Math.max(tg.x, HOLE.x + 1.2); az = -90 + 10 * Math.sin(u * 2); el = 38; fh = 6.4; oy = .02; break; }
    case 'phero': { const s = scoutHomeS(t), p = LONG.getPointAt(1 - s / L_LONG); tg = p.clone().add(V(.6, .2, -.6)); az = -100; el = 50; fh = 7.6; oy = .02; break; }
    case 'antenna': tg = LONG.getPointAt(.35).add(V(0, .25, 0)); az = lerp(-55, -45, u); el = 16; fh = lerp(2.9, 2.6, eio(u)); oy = .06; tilt = .2; break;
    case 'follow': tg = LONG.getPointAt(.25).add(V(0, .2, 0)); az = -78; el = 36; fh = 6.6; break;
    case 'paths': tg = V(-.2, .2, .9); az = -90; el = lerp(62, 66, u); fh = lerp(13.6, 13.0, eio(u)); oy = .02; break;
    case 'column': tg = SHORT.getPointAt(.55).add(V(0, .15, 0)); az = lerp(-104, -96, u); el = 22; fh = 5.4; oy = .06; break;
    case 'lift': tg = SHORT.getPointAt(.3).add(V(0, .55, 0)); az = lerp(-40, -32, u); el = 12; fh = lerp(3.2, 2.9, eio(u)); oy = .04; tilt = .2; break;
    case 'team': tg = SHORT.getPointAt(lerp(.66, .56, u)).add(V(0, .3, 0)); az = lerp(-128, -120, u); el = 28; fh = 4.8; oy = .05; break;
    default: tg = V(-.1, .3, .4); az = lerp(-92, -86, u); el = lerp(42, 46, u); fh = lerp(11.0, 12.2, eio(u)); oy = .03; break;
  }
  const D = 300, ce = Math.cos(el * DEG);
  camera.position.set(tg.x + D * ce * Math.sin(az * DEG), tg.y + D * Math.sin(el * DEG), tg.z + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh * (.5 + oy); camera.bottom = -fh * (.5 - oy); camera.near = 1; camera.far = D + 900; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(Math.max(el, 4) * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = .12 * fh * cot + 2; post.comp.hz1.value = .55 * fh * cot + 6;
  post.tilt.fy.value = .5; post.tilt.band.value = tilt;
  CAM = { tg, az, el, fh, oy, id: sh.id };
}
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

// —— 2D layer ——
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
const shown = {};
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
      g.shadowColor = 'rgba(15,30,55,.55)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = o.color || '#ffffff'; g.fillText(ch, cx2, y + off);
    }
    cx2 += ws[i] + track;
  });
  g.restore();
  g.strokeStyle = o.line || 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.shadowColor = 'rgba(15,30,55,.4)'; g.shadowBlur = 6;
  const wl = ss(seg(t, t0, t0 + .45)); g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + tot * wl, y + 16); g.stroke();
  g.restore();
  if (t >= t0 + .06 + (o.fast ? 0 : (text.length - 1) * .04) + .24 && al > .99) shown[id] = { text: o.report || text, box: [x, y - size, x + tot, y + 20] };
}
function sparkle(x, y, e, r = 110) {
  if (e <= 0 || e >= 1) return;
  for (let i = 0; i < 10; i++) { const an = i * TAU / 10 + .3, rr = 25 + r * eo(e); g.save(); g.globalAlpha = 1 - e; g.fillStyle = '#fffbe0'; g.shadowColor = 'rgba(255,230,120,.8)'; g.shadowBlur = 10; g.translate(x + Math.cos(an) * rr, y + Math.sin(an) * rr); g.rotate(an); g.fillRect(-10, -3, 20, 6); g.restore(); }
}

function hud(t, sh) {
  g.clearRect(0, 0, W, H);
  for (const k in shown) delete shown[k];
  const id = sh.id;
  if (id === 'scout') {
    // the scout's track: fading dots of where it has been
    if (t > T.scoutOut) { g.save(); for (let k = 0; k < 90; k++) { const tt = t - k * .06; if (tt < T.scoutOut) break; const p = toScreen(scoutOut(Math.min(tt, T.found)).p); g.globalAlpha = .85 * (1 - k / 90); g.fillStyle = '#fff8e6'; g.shadowColor = 'rgba(60,30,0,.4)'; g.shadowBlur = 6; g.beginPath(); g.arc(p[0], p[1], 5.5, 0, TAU); g.fill(); } g.restore(); }
    const sp = toScreen(SUGAR.clone().add(V(0, .3, 0))); sparkle(sp[0], sp[1], seg(t, T.sparkle, T.sparkle + .9), 140);
    tag(t, 'gula', 'GULA!', W / 2, 330, T.sparkle - .15, sh.t1, { size: 60, color: '#fff3c4', fast: true });
  }
  if (id === 'phero') tag(t, 'feromon', 'FEROMON', W / 2, 330, T.pheroLabel, sh.t1, { size: 64, color: '#b9fff1' });
  if (id === 'paths') {
    const pl = toScreen(LONG.getPointAt(.5).add(V(0, .1, 0))), ps = toScreen(SHORT.getPointAt(.5).add(V(0, .1, 0)));
    const fl = longW(t);
    if (fl > .01) tag(t, 'long', 'PANJANG', Math.min(W - 200, pl[0] + 40), pl[1] - 40, T.lblLong, T.fade1 + .2, { size: 50 });
    tag(t, 'short', 'PENDEK', Math.max(190, ps[0] - 50), ps[1] - 40, T.lblShort, sh.t1, { size: 50, color: '#b9fff1' });
  }
  if (id === 'lift') {
    tag(t, 'x1050', '10–50×', W / 2, 360, T.lbl1050, sh.t1, { size: 96, fast: true, color: '#fff3c4' });
    tag(t, 'berat', 'BERAT TUBUH', W / 2, 455, T.lblBerat, sh.t1, { size: 52, fast: true });
  }
  if (id === 'end') {
    tag(t, 'peta', 'TANPA PETA', W / 2, 300, T.lblMap, DUR + 1, { size: 62 });
    tag(t, 'terpendek', 'JALUR TERPENDEK', W / 2, 400, T.lblShortEnd, DUR + 1, { size: 62, color: '#b9fff1' });
  }
  const L = subAt(t);
  if (L) {
    { const gr = g.createLinearGradient(0, SUB_Y - 170, 0, SUB_Y + 170); gr.addColorStop(0, 'rgba(20,12,4,0)'); gr.addColorStop(.5, `rgba(20,12,4,${.24 * ss(seg(t, L.cue[0], L.cue[0] + .15))})`); gr.addColorStop(1, 'rgba(20,12,4,0)'); g.fillStyle = gr; g.fillRect(0, SUB_Y - 170, W, 340); }
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    hexIcon(x0 + 18, SUB_Y - 6 - (lines.length - 1) * 28, 17, ['phero', 'antenna', 'follow', 'paths'].includes(sh.id) ? '#8ff0dc' : sh.id === 'end' ? '#ffc676' : '#dcb98c');
    lines.forEach((s, i) => { g.shadowColor = 'rgba(15,25,45,.7)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
    g.restore();
  }
}

// —— render(t) ——
function render(t) {
  const sh = shotAt(t), sk = skyOf(SHOT_SKY[sh.id]); cam(t, sh);
  sea.near.position.y = -.26; sea.far.position.y = -.8;
  sea.U.uTime.value = t; sea.U.uAmp.value = .8; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.drawShallow(shallow);
  { const f = V(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg.x, CAM.tg.z); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = 0; }
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  sun.color.copy(sk.sun); sun.intensity = sk.sunI;
  const se = sk.el * DEG, sa = (sk.az + CAM.az - 75) * DEG;
  sun.position.set(CAM.tg.x + Math.cos(se) * Math.sin(sa) * 60, CAM.tg.y + Math.sin(se) * 60, CAM.tg.z + Math.cos(se) * Math.cos(sa) * 60);
  sun.target.position.copy(CAM.tg);
  const ext = CAM.fh * .8 + 1; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 20, far: 110 }); sun.shadow.camera.updateProjectionMatrix();
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor); post.comp.stars.value = 0; post.comp.time.value = t;
  const gd = post.grade; gd.sat.value = 1.03; gd.contrast.value = .06; gd.lift.value.setRGB(.018, .015, .02); gd.vig.value = .17;

  ants.forEach(a => { a.g.visible = false; a.crumb.visible = false; });
  cookie.visible = false; bigCrumb.visible = false; wisps.count = 0;
  setRibbon(ribShort, SHORT, 0, 1, 0, 0); setRibbon(ribLong, LONG, 0, 1, 0, 0);
  const id = sh.id;

  if (id === 'hook' || id === 'end') {
    setRibbon(ribShort, SHORT, 0, 1, .55, 1);
    column(t, SHORT, L_SHORT, 18, .9, ANT);
  }
  if (id === 'scout') {
    const a = ants[0];
    if (t < T.scoutOut) placeAnt(a, HOLE.clone().add(V(-.15, .02, 0)), V(1, 0, 0), ANT * pop(t, T.scoutOut - .6, .4) * .999 + .001, { t, gait: 0, walk: 0 });
    else if (t < T.found) { const { p, d, s } = scoutOut(t); placeAnt(a, p, d, ANT, { gait: s / .45, t }); }
    else { const p = WANDER.getPointAt(1); placeAnt(a, p, SUGAR.clone().sub(p), ANT, { t, walk: .05, gait: t * 2, sniff: 1, carry: t > T.sparkle + .5 }); }
  }
  if (id === 'phero') {
    const s = scoutHomeS(t), u = 1 - s / L_LONG;
    setRibbon(ribLong, LONG, u, 1, .42, 1);
    const a = ants[0];
    if (t < T.home + .3) { const p = WANDER.getPointAt(1); placeAnt(a, p, V(-1, 0, 0), ANT, { t, walk: .05, carry: true }); }
    else onCurve(a, LONG, L_LONG, L_LONG * u, -1, ANT, t, { carry: true });
  }
  if (id === 'antenna') {
    setRibbon(ribLong, LONG, 0, 1, .42, 1);
    const L = L_LONG, base = .35 * L;
    [[-.5, 0, .02], [.55, .3, -.06], [1.4, -.25, .05]].forEach(([ds, lane, w], k) => {
      const s = base + ds + .12 * Math.max(0, t - T.sniff) * (k === 0 ? 1 : .6);
      onCurve(ants[k], LONG, L, s, 1, ANT * 1.05, t, { lane, laneW: .3 });
      const a = ants[k]; for (const n of a.an) n.p.rotation.x = .2 + .6 * (t > T.sniff ? 1 : 0) * (.6 + .4 * Math.sin(t * 9 + n.side * 2 + k));
    });
    // scent rising off the trail
    let wi = 0;
    for (let k = 0; k < 40; k++) { const t0 = T.wisps + k * .07 - 1.0, s = t - t0; if (s < 0 || s > 1.6) continue;
      const p = LONG.getPointAt(clamp((base + ((k * 37) % 29) / 29 * 2.4 - .9) / L_LONG));
      _o.position.set(p.x + .06 * Math.sin(s * 3 + k), .05 + s * .45, p.z + ((k * 13) % 7 - 3) * .03); _o.scale.setScalar(Math.max(.001, (.6 + s) * Math.sin(Math.PI * s / 1.6))); _o.updateMatrix(); wisps.setMatrixAt(wi++, _o.matrix); }
    wisps.count = wi; wisps.instanceMatrix.needsUpdate = true;
  }
  if (id === 'follow') {
    const w = lerp(.42, .55, seg(t, 29.5, 31.5)); setRibbon(ribLong, LONG, 0, 1, w, 1);
    for (let k = 0; k < 7; k++) { const s = (t - 27.75 - k * .45) * 1.25; if (s < 0) continue; onCurve(ants[k], LONG, L_LONG, s, 1, ANT, t, { lane: (k % 3 - 1) * .5 }); }
  }
  if (id === 'column') { setRibbon(ribShort, SHORT, 0, 1, .75, 1); column(t, SHORT, L_SHORT, 14, .9, ANT); }
  if (id === 'paths') {
    // ants leave the hole every 0.32 s; before T.allShort they alternate short / long, after it they all take the short route
    const sw = shortW(t), lw = id === 'paths' ? longW(t) : 0;
    setRibbon(ribShort, SHORT, 0, 1, .2 + .55 * sw, .55 + .45 * sw); setRibbon(ribLong, LONG, 0, 1, .42 * Math.max(.15, lw), lw);
    let ai = 0; const V_ANT = 2.1, DT = .4;
    for (let k = 0; ; k++) {
      const ts = 22 + k * DT; if (ts > t || ai >= ants.length) break;
      const isShort = ts >= T.allShort || k % 2 === 0, crv = isShort ? SHORT : LONG, L = isShort ? L_SHORT : L_LONG;
      const s = (t - ts) * V_ANT; if (s > 2 * L) continue;
            const out = s < L;
      onCurve(ants[ai++], crv, L, out ? s : 2 * L - s, out ? 1 : -1, id === 'paths' ? ANT * 1.1 : ANT, t, { carry: !out, lane: out ? .5 : -.5 });
    }
  }
  if (id === 'lift') {
    setRibbon(ribShort, SHORT, 0, 1, .75, .9);
    const a = ants[0], s = L_SHORT * .3 + .18 * (t - sh.t0) - .3, u = clamp(s / L_SHORT);
    const p = SHORT.getPointAt(u), d = SHORT.getTangentAt(u).multiplyScalar(-1);
    placeAnt(a, p.clone().setY(ground), d, 1.0, { gait: s / .45, t, walk: .3 });
    const up = pop(t, T.lift, .45); bigCrumb.visible = true;
    const head = p.clone().add(d.clone().normalize().multiplyScalar(.55));
    bigCrumb.position.copy(head.clone().lerp(p.clone().add(d.clone().normalize().multiplyScalar(.35)), up)).setY(lerp(.21, .62, up) + .02 * Math.sin(t * 6));
    bigCrumb.rotation.set(.1 * Math.sin(t * 3), Math.atan2(d.x, d.z) + .3, .08);
    for (let k = 1; k < 5; k++) { const s2 = L_SHORT * .3 + 2.2 + k * .9 - .25 * (t - sh.t0); onCurve(ants[k], SHORT, L_SHORT, s2, k % 2 ? 1 : -1, ANT * 1.1, t, { lane: k % 2 ? .6 : -.6, carry: !(k % 2) }); }
  }
  if (id === 'team') {
    setRibbon(ribShort, SHORT, 0, 1, .75, .9);
    const u = lerp(.68, .58, seg(t, T.carry - .3, sh.t1)), c = SHORT.getPointAt(u), d = SHORT.getTangentAt(u).multiplyScalar(-1).setY(0).normalize(), n = V(-d.z, 0, d.x);
    const lift = ss(seg(t, T.carry - .3, T.carry + .2));
    cookie.visible = true; cookie.position.copy(c).setY(.3 + .32 * lift + .015 * Math.sin(t * 9)); cookie.rotation.y = Math.atan2(d.x, d.z) + .5;
    const gait = (u * L_SHORT) / .45 * -1 + (lift < 1 ? t * .2 : 0);
    [[-.55, -.62], [0, -.72], [.55, -.6], [-.55, .62], [0, .72], [.55, .6]].forEach(([fwd, side], k) => {
      const p = c.clone().add(d.clone().multiplyScalar(fwd)).add(n.clone().multiplyScalar(side)).setY(ground);
      placeAnt(ants[k], p, d.clone().add(n.clone().multiplyScalar(-side * .9)), ANT * 1.15, { gait: gait + k * .17, t, walk: lift > .5 ? .38 : .08 });
    });
    for (let k = 6; k < 10; k++) { const s2 = L_SHORT * .5 + (k - 6) * 1.1 + 1.1 * (t - sh.t0); onCurve(ants[k], SHORT, L_SHORT, s2, 1, ANT, t, { lane: .6 }); }
  }
  post.composer.render();
  hud(t, sh);
}

window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => Object.entries(shown).map(([id, s]) => ({ id, text: s.text, x0: s.box[0], y0: s.box[1], x1: s.box[2], y1: s.box[3] }));
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 54px "Josefin Sans"');
render(+(QS.get('t') ?? 0));
window.READY = true;

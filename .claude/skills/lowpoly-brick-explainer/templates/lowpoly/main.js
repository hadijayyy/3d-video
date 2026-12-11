// Rumah Panggung — Low-poly Isometric Island (9:16 sample)
// An island of hex tiles floods to 1 m; the same house rises onto stilts, row by row, and the water flows under it.
import * as THREE from 'three';
import { clamp, seg, ss, eio, eo, lerp, mulberry } from '/core/lib.js';
import { DUR, T, LINES, EVENTS, FLOOR_LOW, FLOOR_HIGH, waterLevel, floorY, rowIn, stairIn, pop, subAt } from './timeline.js';
import { makePost } from './post.js';
import { makeSea, waveH } from './sea.js';

const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 2);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 9, -9, 1, 1600);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .55, aoScale: 1.5, aoThickness: .9 });
post.bloom.strength = .2; post.bloom.threshold = .95; post.bloom.radius = .5;
const sea = makeSea(scene);
const rnd = mulberry(7);
const DEG = Math.PI / 180;

// —— materials (flat shading, no textures) ——
const M = c => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9 });
const jit = (hex, k = .05) => { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + (rnd() - .5) * 2 * k)); return c; };
const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };

// —— hex island: world unit = 1 m, tile circumradius 1 ——
const R = 1, TILE = .95, tiles = [], shallow = [];
const TOP = { grass: ['#a3d07c', '#c49a6c'], sand: ['#f2ddb0', '#d8b88a'], rock: ['#cfc8bd', '#a89f93'], hill: ['#93c46e', '#b99268'] };
for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
  const s = -q - r, d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s)); if (d > 4) continue;
  const x = R * Math.sqrt(3) * (q + r / 2), z = R * 1.5 * r;
  let kind = 'grass', top = 0;
  if (d >= 3) { kind = 'sand'; top = -.14 - (d - 3) * .06; }
  if (d === 3 && r <= -2 && q >= 0) { kind = 'hill'; top = 1.45; }          // a dry rise at the back: the only land above 1 m
  if (d === 4 && r <= -3 && q >= 1) { kind = 'rock'; top = 1.9; }
  if (d === 4 && rnd() < .35 && kind === 'sand') continue;                     // ragged coastline
  const [tc, sc] = TOP[kind];
  const side = mesh(new THREE.CylinderGeometry(TILE, TILE, top + 4 - .07, 6), M(jit(sc, .04)));
  side.position.set(x, (top - .07 - 4) / 2, z);
  const cap = mesh(new THREE.CylinderGeometry(TILE, TILE, .12, 6), M(jit(tc, .05)));
  cap.position.set(x, top - .06 + .0, z);
  scene.add(side, cap); tiles.push({ x, z, top, kind }); shallow.push([x, z, 1.5, 1]);
}
// trees: round trees on the plain (they will stand in water), pines on the rise
const trees = [];
for (const tl of tiles) {
  if (tl.kind === 'grass' && Math.hypot(tl.x, tl.z) > 2.9 && rnd() < .5) {
    const g = new THREE.Group();
    const trunk = mesh(new THREE.CylinderGeometry(.08, .1, .8, 5), M('#8a6a4a')); trunk.position.y = .4;
    const crown = mesh(new THREE.IcosahedronGeometry(.5, 0), M(jit('#7fbf68', .06))); crown.position.y = 1.05;
    g.add(trunk, crown); g.position.set(tl.x + (rnd() - .5) * .4, tl.top, tl.z + (rnd() - .5) * .4); scene.add(g); trees.push(g);
  }
  if (tl.kind === 'hill' || tl.kind === 'rock') {
    for (let k = 0; k < 2; k++) {
      const g = new THREE.Group(); const h = .9 + rnd() * .5;
      const c1 = mesh(new THREE.ConeGeometry(.42, h, 6), M(jit('#5f9e6e', .05))); c1.position.y = h / 2 + .2;
      const tr = mesh(new THREE.CylinderGeometry(.06, .07, .3, 5), M('#7a5a3e')); tr.position.y = .15;
      g.add(c1, tr); g.position.set(tl.x + (rnd() - .5) * .9, tl.top, tl.z + (rnd() - .5) * .9); scene.add(g);
    }
  }
}

// —— the house (built with its floor at FLOOR_LOW; the group moves by floorY − FLOOR_LOW) ——
const house = new THREE.Group(); scene.add(house);
const HW = 4.0, HD = 3.0, WALL = 2.3;
{
  const slab = mesh(new THREE.BoxGeometry(HW + .5, .18, HD + .5), M('#c4895a')); slab.position.y = FLOOR_LOW - .09; house.add(slab);
  const body = mesh(new THREE.BoxGeometry(HW, WALL, HD), M('#f3e3c8')); body.position.y = FLOOR_LOW + WALL / 2; house.add(body);
  // gable roof: an extruded triangle
  const sh = new THREE.Shape(); sh.moveTo(-HW / 2 - .45, 0); sh.lineTo(HW / 2 + .45, 0); sh.lineTo(0, 1.65); sh.closePath();
  const rg = new THREE.ExtrudeGeometry(sh, { depth: HD + .7, bevelEnabled: false }); rg.translate(0, 0, -(HD + .7) / 2);
  const roof = mesh(rg, M('#e27d60')); roof.position.y = FLOOR_LOW + WALL; house.add(roof);
  const ridge = mesh(new THREE.BoxGeometry(.22, .16, HD + .8), M('#b85c44')); ridge.position.y = FLOOR_LOW + WALL + 1.66; house.add(ridge);
  const door = mesh(new THREE.BoxGeometry(.8, 1.6, .08), M('#8a5a3c')); door.position.set(.95, FLOOR_LOW + .8, HD / 2 + .04); house.add(door);
  // porch rail along the front
  for (let i = 0; i < 9; i++) { const p = mesh(new THREE.BoxGeometry(.06, .5, .06), M('#a8744b')); p.position.set(-HW / 2 - .15 + i * .5, FLOOR_LOW + .25, HD / 2 + .2); if (Math.abs(p.position.x - .95) > .45) house.add(p); }
  const rail = mesh(new THREE.BoxGeometry(HW + .3, .07, .07), M('#a8744b')); rail.position.set(0, FLOOR_LOW + .52, HD / 2 + .2); house.add(rail);
}
const winMats = [];
for (const [x, y, z, w, ry] of [[-.85, 1.4, HD / 2 + .04, .9, 0], [HW / 2 + .04, 1.4, -.5, .8, Math.PI / 2], [HW / 2 + .04, 1.4, .7, .8, Math.PI / 2], [-HW / 2 - .04, 1.4, 0, .8, Math.PI / 2]]) {
  const m = new THREE.MeshStandardMaterial({ color: '#6d7f98', flatShading: true, roughness: .6, emissive: '#ffbe6a', emissiveIntensity: 0 });
  const wnd = mesh(new THREE.BoxGeometry(w, .65, .08), m, false); wnd.position.set(x, FLOOR_LOW + y, z); wnd.rotation.y = ry; house.add(wnd); winMats.push(m);
  const fr = mesh(new THREE.BoxGeometry(w + .16, .1, .12), M('#a8744b'), false); fr.position.set(x, FLOOR_LOW + y - .38, z); fr.rotation.y = ry; house.add(fr);
}

// —— stilts: 3 rows (front → back), each pops on its beat; the stair pops after them ——
const STX = [-1.75, 0, 1.75], STZ = [1.3, 0, -1.3], stilts = [];
const stiltMat = M('#8c6440');
for (let k = 0; k < 3; k++) for (const x of STX) {
  const g = new THREE.CylinderGeometry(.14, .16, 1, 6); g.translate(0, .5, 0);
  const s = mesh(g, stiltMat); s.position.set(x, -.08, STZ[k]); s.visible = false; scene.add(s); stilts.push({ s, k });
}
const stair = new THREE.Group(); scene.add(stair);
{
  const L = FLOOR_HIGH + .25;
  for (const dx of [-.32, .32]) { const r = mesh(new THREE.BoxGeometry(.08, L, .08), M('#9a6d45')); r.position.set(dx, L / 2, 0); stair.add(r); }
  for (let i = 1; i < 6; i++) { const r = mesh(new THREE.BoxGeometry(.64, .06, .1), M('#b07f52')); r.position.set(0, i * L / 6, 0); stair.add(r); }
  stair.position.set(.95, -.08, HD / 2 + 1.25); stair.rotation.x = -.38;
}
// tide gauge: a striped hex post, 0.5 m bands, rising out of the water when the voice says "1 meter"
const gauge = new THREE.Group(); scene.add(gauge);
for (let i = 0; i < 6; i++) { const b = mesh(new THREE.CylinderGeometry(.13, .13, .5, 6), M(i % 2 ? '#ec7a63' : '#fbf7f0')); b.position.y = i * .5 + .25 - .5; gauge.add(b); }
{ const cap = mesh(new THREE.ConeGeometry(.17, .22, 6), M('#ec7a63')); cap.position.y = 2.6; gauge.add(cap); }
const GAUGE = [-1.7, 3.2];
gauge.position.set(GAUGE[0], -3, GAUGE[1]);

// splash rings (transparent: hidden during the AO pass by post.js)
const rings = [];
const ringAt = (x, z, t0, size = 1) => { const m = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); rings.push({ m, x, z, t0, size }); };
for (const { s, k } of stilts) ringAt(s.position.x, s.position.z, T.rows[k], .8);
ringAt(GAUGE[0], GAUGE[1], T.ruler, 1.1);
// drifting things that show the current under the house
const drift = [];
for (let i = 0; i < 5; i++) {
  const g = i % 2 ? new THREE.BoxGeometry(.7, .07, .18) : new THREE.IcosahedronGeometry(.16, 0);
  const m = mesh(g, M(i % 2 ? '#b98b5e' : '#8fc46c'), false); scene.add(m);
  drift.push({ m, z: [-.6, .7, -.1, .4, -1.0][i], t0: T.flow - .6 + i * .45, rot: rnd() * 6 });
}

// —— light & sky ——
const hemi = new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 120 }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target);
const C = h => new THREE.Color(h);
// [t, zenith, horizon, deep, shallow, sun colour, sun I, hemi sky, hemi ground, hemi I, elevation, azimuth]
const SKY = [
  [0.0, '#b4bfd4', '#e8e3e6', '#5f9db2', '#9fd2cb', '#f2efea', 1.5, '#e6ecf4', '#b5ab9b', 1.35, 52, -20],
  [4.75, '#a9b3c9', '#e2dde2', '#5a95aa', '#98cdc6', '#efece8', 1.3, '#e1e7f0', '#ada392', 1.3, 50, -14],
  [7.25, '#9cc6e4', '#f6e7d4', '#3ea3b8', '#86dfd1', '#fff3de', 2.5, '#eef6fb', '#c4b69b', 1.1, 40, 0],
  [11.0, '#aab6e0', '#ffd5ae', '#4b9db4', '#8fd8c8', '#ffd59c', 2.3, '#f2ebf3', '#c8ab8d', 1.0, 26, 18],
].map(k => ({ t: k[0], zen: C(k[1]), hor: C(k[2]), deep: C(k[3]), shal: C(k[4]), sun: C(k[5]), sunI: k[6], hs: C(k[7]), hg: C(k[8]), hI: k[9], el: k[10], az: k[11] }));
function skyAt(t) {
  let i = 0; while (i < SKY.length - 2 && t > SKY[i + 1].t) i++;
  const a = SKY[i], b = SKY[i + 1], u = ss(seg(t, a.t, b.t)), o = {};
  for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u);
  for (const k of ['sunI', 'hI', 'el', 'az']) o[k] = lerp(a[k], b[k], u);
  return o;
}

// —— camera: orthographic; three shots, hard cuts on the beat ——
const SHOT_B = 4.75, SHOT_C = 7.25;
let CAM = {};
function cam(t) {
  let tg, az, el, fh, hzA = .1, hzB = .5, tiltB = .3;
  let oy = .1;   // shifts the window up so the subject sits a little below the frame's centre (room for sky above, subtitles below)
  if (t < SHOT_B) { const u = seg(t, 0, SHOT_B); tg = [.1, 1.1, .5]; az = lerp(30, 40, ss(u)); el = 30; fh = lerp(15.0, 13.4, eio(u)); }
  else if (t < SHOT_C) { const u = seg(t, SHOT_B, SHOT_C); tg = [.1, lerp(1.4, 2.1, eo(u)), .4]; az = lerp(50, 57, u); el = 21; fh = lerp(12.6, 12.0, u); tiltB = .26; oy = .06; }
  else { const u = seg(t, SHOT_C, 10.4); tg = [.0, lerp(2.0, 1.7, eio(u)), .5]; az = lerp(58, 64, seg(t, SHOT_C, DUR)); el = lerp(23, 31, eio(u)); fh = lerp(12.6, 16.0, eio(u)); }
  const D = Math.max(300, fh * 3), ce = Math.cos(el * DEG);
  camera.position.set(tg[0] + D * ce * Math.sin(az * DEG), tg[1] + D * Math.sin(el * DEG), tg[2] + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(tg[0], tg[1], tg[2]);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2; camera.top = fh * (.5 + oy); camera.bottom = -fh * (.5 - oy); camera.near = 1; camera.far = D + fh * 5 + 800; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(el * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = hzA * fh * cot; post.comp.hz1.value = hzB * fh * cot;
  post.tilt.fy.value = .5; post.tilt.band.value = tiltB;
  CAM = { tg, az, el, fh, oy };
}
const toScreen = v => { const p = new THREE.Vector3(...v).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

// —— 2D layer: subtitles (no box, hex icon) and tile-like labels ——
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
function spacedText(text, x, y, track) {   // left-aligned letters with manual tracking; returns letter x positions and total width
  const ws = [...text].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + track * (text.length - 1);
  const pos = []; let cx = x; [...text].forEach((ch, i) => { pos.push(cx); cx += ws[i] + track; }); return { pos, tot };
}
const LABELS = [
  { id: 'water', text: 'AIR 1 m', t0: T.labelWater, at: () => [GAUGE[0], 1.0, GAUGE[1]], place: (ax, ay, tot) => [ax - tot / 2 - 40, ay - 250] },
  { id: 'floor', text: 'LANTAI 2 m', t0: T.labelFloor, at: () => [HW / 2 + .25, floorY(DUR), -HD / 2 - .25], place: (ax, ay, tot) => [ax - tot + 60, ay + 150] },
];
const labelBoxes = {};
function label(t, L) {
  if (t < L.t0) return;
  g.save(); g.font = '600 50px "Josefin Sans"'; g.textBaseline = 'alphabetic';
  const [ax, ay] = toScreen(L.at());
  const { pos, tot } = spacedText(L.text, 0, 0, 7);
  let [x, y] = L.place(ax, ay, tot);
  x = clamp(x, 60, W - 60 - tot); y = clamp(y, 260, H - 560);
  labelBoxes[L.id] = [x, y - 50, x + tot, y + 16];
  // anchor tick: a thin line from the label to its point
  const a = ss(seg(t, L.t0, L.t0 + .35));
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.shadowColor = 'rgba(15,25,45,.4)'; g.shadowBlur = 8;
  const ex = clamp(ax, x, x + tot), ey = ay < y ? y - 52 : y + 18; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lerp(ax, ex, a), lerp(ay, ey, a)); g.stroke();
  g.beginPath(); g.arc(ax, ay, 7 * a, 0, 7); g.fillStyle = '#fff'; g.fill();
  // letters rise from under a water line, overshoot, settle
  g.save(); g.beginPath(); g.rect(x - 20, y - 90, tot + 40, 104); g.clip();
  [...L.text].forEach((ch, i) => {
    const s = t - (L.t0 + .08 + i * .05); if (s < 0) return;
    const off = s < .24 ? 80 * Math.pow(1 - s / .24, 2) : -Math.sin((s - .24) * 14) * Math.exp(-(s - .24) * 8) * 9;
    g.shadowColor = 'rgba(15,30,55,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 3; g.fillStyle = '#ffffff'; g.fillText(ch, x + pos[i], y + off);
  });
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2.5; g.shadowBlur = 0;
  const wl = ss(seg(t, L.t0, L.t0 + .5)); g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + tot * wl, y + 14); g.stroke();
  g.restore();
}
function hud(t) {
  g.clearRect(0, 0, W, H);
  for (const L of LABELS) label(t, L);
  const L = subAt(t);
  if (L) {
    const al = ss(seg(t, L.cue[0], L.cue[0] + .15)) * (1 - ss(seg(t, L.cue[1] - .15, L.cue[1])));
    const lines = wrap(L.text);
    g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle'; g.textAlign = 'left';
    const tw = Math.max(...lines.map(s => g.measureText(s).width)), x0 = W / 2 - (tw + 60) / 2;
    hexIcon(x0 + 18, SUB_Y - 6 - (lines.length - 1) * 28, 17, t < T.turn ? '#a9c7d6' : t < T.dry ? '#a3d07c' : '#ffc676');
    lines.forEach((s, i) => { g.shadowColor = 'rgba(15,25,45,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 2; g.fillStyle = '#fffdf8'; g.fillText(s, x0 + 60, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 58); });
    g.restore();
  }
}

// —— render(t) ——
function render(t) {
  const sk = skyAt(t); cam(t);
  const wl = waterLevel(t), fy = floorY(t);
  // sea: the whole faceted plane rides the water level; waves a little livelier while it floods
  const amp = lerp(1.0, 1.25, seg(t, 0, 2)) * lerp(1, .8, seg(t, T.land, T.land + 1));
  sea.near.position.y = wl; sea.far.position.y = wl - .55;
  sea.U.uTime.value = t; sea.U.uAmp.value = amp; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.drawShallow(shallow.map(([x, z, r, a]) => [x, z, r, a * (1 - .45 * seg(wl, 0, 1))]));
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg[0], CAM.tg[2]); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = 0; }
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  const se = sk.el * DEG, sa = (sk.az + CAM.az - 75) * DEG;   // the sun stays sideways to the camera
  sun.color.copy(sk.sun); sun.intensity = sk.sunI; sun.target.position.set(0, 0, 0);
  sun.position.set(Math.cos(se) * Math.sin(sa) * 60, Math.sin(se) * 60, Math.cos(se) * Math.cos(sa) * 60);
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor); post.comp.stars.value = 0; post.comp.time.value = t;
  const gd = post.grade; gd.sat.value = lerp(.96, 1.06, seg(t, 4.75, 7.5)); gd.contrast.value = .06; gd.lift.value.setRGB(.018, .017, .024); gd.vig.value = .16;

  house.position.y = fy - FLOOR_LOW;
  for (const { s, k } of stilts) {
    const p = Math.min(1, rowIn(k, t)); s.visible = p > .001;
    s.scale.y = Math.max(.001, (fy - .18 + .08) * p);
  }
  const sp = stairIn(t); stair.visible = sp > .001; stair.scale.set(1, Math.max(.001, sp), 1);
  // gauge: rises from below with the arrival curve (cubic up, damped overshoot)
  const gp = pop(t, T.ruler, .4); gauge.position.y = -3 + 3 * gp; gauge.visible = t >= T.ruler - .05;
  for (const r of rings) {
    const u = (t - r.t0) / .7; r.m.visible = u > 0 && u < 1;
    if (r.m.visible) { const s = (.25 + 1.3 * eo(u)) * r.size; r.m.scale.set(s, s, s); r.m.material.opacity = .85 * (1 - u); r.m.position.set(r.x, wl + .03 + waveH(r.x, r.z, t, amp), r.z); }
  }
  for (const d of drift) {
    const u = (t - d.t0) / 3.4; d.m.visible = u > 0 && u < 1;
    if (d.m.visible) { const x = lerp(-6.5, 6.5, u); d.m.position.set(x, wl + .04 + waveH(x, d.z, t, amp), d.z); d.m.rotation.set(.1 * Math.sin(t * 2 + d.rot), d.rot + t * .4, .08 * Math.cos(t * 1.7)); }
  }
  for (const tr of trees) { tr.rotation.z = .03 * Math.sin(t * 1.3 + tr.position.x) * seg(wl, -.1, .8); }
  const lit = ss(seg(t, T.dry, T.dry + .5));
  winMats.forEach((m, i) => { m.emissiveIntensity = 1.3 * lit * ss(seg(t, T.dry + i * .12, T.dry + i * .12 + .3)); });
  post.composer.render();
  hud(t);
}

window.render = render; window.DUR = DUR;
window.EV = [...EVENTS].sort((a, b) => a.t - b.t);
window.TEXTS = t => LABELS.filter(L => t >= L.t0 && labelBoxes[L.id]).map(L => { const [x0, y0, x1, y1] = labelBoxes[L.id]; return { id: L.id, text: L.text, x0, y0, x1, y1 }; });
await document.fonts.load('600 46px Quicksand'); await document.fonts.load('600 50px "Josefin Sans"');
render(+(QS.get('t') ?? 0));
window.READY = true;

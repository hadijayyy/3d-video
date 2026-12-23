// Rumah Panggung — Brick Toy (9:16 sample)
// A brick house on a real walnut desk; trans-blue plates stack up as the flood; the house hops up and round-brick
// columns fly in and snap under it; the water's top tiles drift under the floor. Bricks step at 12 fps, camera on ones.
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { makePost } from './post.js';
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry, track } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, brickGeo, roundGeo, plastic, mesh } from './bricks.js';
import { DUR, T, LINES, subAt } from './timeline.js';

const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 1.5);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, .5, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, ao: true, aoRadius: 3.2, aoThickness: 3, aoAmt: .9 });
post.bloom.strength = .12; post.bloom.threshold = 1.3;
post.vig.uniforms.amt.value = .34; post.vig.uniforms.warm.value = -.35; post.vig.uniforms.contrast.value = .24; post.vig.uniforms.sat.value = 1.1;
const s12 = t => Math.floor(t * 12 + 1e-6) / 12;   // bricks and pieces step on twos

// —— the real desk: studio HDRI, walnut, a teapot and a cup far behind ——
const PH = '/core/assets/polyhaven/', MPS = 125;   // 1 m = 125 studs
const hdr = await new RGBELoader().loadAsync(PH + 'photo_studio_loft_hall_2k.hdr');
hdr.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = hdr; scene.background = hdr;
scene.backgroundBlurriness = .5; scene.backgroundIntensity = .22; scene.environmentIntensity = .45;
scene.environmentRotation.y = scene.backgroundRotation.y = 1.2;
const tl = new THREE.TextureLoader(), tex = (f, srgb) => { const t = tl.load(PH + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.5, 3.5); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const desk = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ map: tex('walnut_diff.jpg', true), normalMap: tex('walnut_nor.jpg'), roughnessMap: tex('walnut_rough.jpg'), roughness: 1 }));
desk.rotation.x = -Math.PI / 2; desk.position.set(-20, 0, -20); desk.receiveShadow = true; scene.add(desk);
{
  const tea = (await new GLTFLoader().loadAsync(`${PH}tea_set_01/tea_set_01.gltf`)).scene;
  const keep = { tea_set_01_teapot_01: [-.20, -.56, .9], tea_set_01_teapot_01_lid: [-.20, -.56, .9], tea_set_01_cup_small_01: [-.40, -.38, 2.4], tea_set_01_saucer_circular_04: [-.40, -.38, 0] };
  const dead = [];
  tea.traverse(o => { if (!o.name.startsWith('tea_set_01_')) return; const k = keep[o.name]; if (!k) dead.push(o); else { o.position.set(k[0], o.position.y + (o.name.includes('cup_small') ? .012 : 0), k[1]); o.rotation.y = k[2]; } });
  dead.forEach(o => o.parent.remove(o));
  tea.scale.setScalar(MPS); tea.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); scene.add(tea);
}
// lights: warm key with shadows, softboxes for the rectangular highlights on glossy plastic
const key = new THREE.DirectionalLight('#fff4e8', 3.0); key.position.set(-50, 90, 45); key.target.position.set(0, 0, 0);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
Object.assign(key.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 10, far: 300 }); scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -50); scene.add(fill);
RectAreaLightUniformsLib.init();
const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
box('#fff6ee', 6, 60, 40, [-40, 50, 50], [0, 4, 0]);
box('#e4eeff', 8, 50, 26, [40, 40, -60], [0, 6, 0]);

// —— baseplate ——
const TOP = .3, BPW = 25, BPD = 21;
const bp = new THREE.Mesh(brickGeo(BPW, BPD, .3), new THREE.MeshPhysicalMaterial({ color: '#4f9e3a', roughness: .55, clearcoat: .12, clearcoatRoughness: .5 }));
bp.receiveShadow = bp.castShadow = true; scene.add(bp);
const RND = mulberry(5);
// a few plants and a fence on the plate (they will stand in the water)
for (const [x, z] of [[-9, 6], [9, 7], [-10, -6], [10, -5]]) {
  const stem = mesh(roundGeo(.5, BRICK), COL.tan); stem.position.set(x, TOP, z); scene.add(stem);
  const leaf = mesh(roundGeo(1, BRICK), COL.green); leaf.position.set(x, TOP + BRICK, z); scene.add(leaf);
  const leaf2 = mesh(roundGeo(.5, BRICK), '#4b9f4a'); leaf2.position.set(x, TOP + BRICK * 2, z); scene.add(leaf2);
}

const winMat = new THREE.MeshPhysicalMaterial({ color: '#bfe3f7', transparent: true, opacity: .5, roughness: .05, clearcoat: 1, depthWrite: false });
// —— the house: 9×7 footprint, tan walls, red stepped gable roof. Origin = bottom of its floor plate ——
const house = new THREE.Group(); scene.add(house);
const HX = 9, HZ = 7;
{
  const fl = plate(HX, HZ, '#a0663c'); house.add(fl);
  // wall cells: [x, z, along] per side; door and windows cut out
  const isDoor = (x, z, L) => z === 3 && (x === 1 || x === 2) && L <= 2;
  const isWin = (x, z, L) => (L === 1 || L === 2) && ((z === 3 && (x === -3 || x === -2)) || (x === 4 && (z === -1 || z === 0)) || (x === -4 && (z === -1 || z === 0)));
  const runs = [];   // [[cells...], axis]
  const front = [...Array(HX)].map((_, i) => [i - 4, 3]), back = [...Array(HX)].map((_, i) => [i - 4, -3]);
  const left = [...Array(HZ - 2)].map((_, i) => [-4, i - 2]), right = [...Array(HZ - 2)].map((_, i) => [4, i - 2]);
  for (let L = 0; L < 4; L++) {
    for (const [cells, axis] of [[front, 'x'], [back, 'x'], [left, 'z'], [right, 'z']]) {
      let run = [], k = L % 2 ? 2 : 0;   // stagger the seams every other course
      const flush = () => { if (!run.length) return; const n = run.length, c = run[Math.floor(n / 2)], a = run[0], b = run[n - 1];
        const m = axis === 'x' ? brick(n, 1, COL.tan) : brick(1, n, COL.tan); m.geometry = axis === 'x' ? brickGeo(n, 1, BRICK, { tile: L < 3 }) : brickGeo(1, n, BRICK, { tile: L < 3 });
        m.position.set((a[0] + b[0]) / 2, PLATE + L * BRICK, (a[1] + b[1]) / 2); house.add(m); run = []; };
      for (const c of cells) {
        if (isDoor(c[0], c[1], L)) { flush(); continue; }
        if (isWin(c[0], c[1], L)) { flush(); const w = mesh(brickGeo(1, 1, BRICK, { tile: true }), '#cfe8f5', { trans: true }); w.material = winMat; w.position.set(c[0], PLATE + L * BRICK, c[1]); house.add(w); continue; }
        run.push(c); if (run.length >= (k === 1 ? 2 : 4)) { flush(); k++; }
      }
      flush();
    }
  }
  const door = brick(2, 1, '#583927', { h: BRICK * 3 }); door.geometry = brickGeo(2, 1, BRICK * 3, { tile: true }); door.position.set(1.5, PLATE, 3.05); door.scale.z = .5; house.add(door);
  // stepped gable roof, ridge along x
  [11, 9, 7, 5, 3, 1].forEach((d, i) => { const r = brick(HX + 2, d, COL.red, { h: PLATE * 2 }); r.geometry = brickGeo(HX + 2, d, PLATE * 2, { tile: i < 5 && false }); r.position.set(0, PLATE + 4 * BRICK + i * PLATE * 2, 0); house.add(r); });
}

// —— columns: 3 rows × 3 round-brick stacks (3 bricks each), and a brick stair ——
const LIFT = 3 * BRICK;
const COLX = [-4, 0, 4], COLZ = [3, 0, -3];
const ROW = [5.60, 5.85, 6.10], STAIR = 6.35, HOP = T.turn, LAND = T.land;
const flyers = [];   // { m, P, ta, from }
for (let k = 0; k < 3; k++) for (const x of COLX) for (let j = 0; j < 3; j++) {
  const m = mesh(roundGeo(.5, BRICK), '#6b4226'); scene.add(m);
  const P = new THREE.Vector3(x, TOP + j * BRICK, COLZ[k]);
  flyers.push({ m, P, ta: ROW[k] - (2 - j) / 12, from: new THREE.Vector3(x + 9 + j * 2, 12 + j * 2, COLZ[k] + 12) });
}
[[0, 1], [1, 2], [2, 3]].forEach(([i, n]) => {   // stair: 1, 2 and 3 bricks high, stepping up to the door
  for (let j = 0; j < n; j++) {
    const m = brick(2, 2, COL.tan); scene.add(m);
    const P = new THREE.Vector3(1.5, TOP + j * BRICK, 7.5 - i * 1.5);
    flyers.push({ m, P, ta: STAIR + (i * 2 + j) / 24, from: new THREE.Vector3(10, 10 + j, 16) });
  }
});
// measuring column: 1×1 round plates, white for the first metre (5 plates = 2.0 studs ≈ 1 m), red above
const MEAS = [-3, 8.5], measure = [];
for (let i = 0; i < 10; i++) {
  const m = mesh(roundGeo(.5, PLATE), i < 5 ? COL.white : COL.red); scene.add(m);
  measure.push({ m, P: new THREE.Vector3(MEAS[0], TOP + i * PLATE, MEAS[1]), ta: T.ruler + Math.floor(i / 2) / 12, from: new THREE.Vector3(MEAS[0] - 6, 9 + i * .4, MEAS[1] + 6) });
}
flyers.push(...measure);

// —— water: five trans-blue plate layers stack on twos; small tiles on top drift after the house is up ——
const waterMat = new THREE.MeshPhysicalMaterial({ color: '#4fb0e6', transparent: true, opacity: .42, roughness: .04, clearcoat: 1, clearcoatRoughness: .03, depthWrite: false });
const layers = [];
const WL = [0, 1, 2, 3, 4].map(i => T.waterStart + i * .4);
for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(brickGeo(BPW - 1, BPD - 1, PLATE, { tile: true }), waterMat); m.position.y = TOP + i * PLATE; m.renderOrder = 2; scene.add(m); layers.push(m); }
const ripples = [];
for (let i = 0; i < 26; i++) {
  const big = RND() < .5, m = new THREE.Mesh(big ? brickGeo(2, 1, PLATE, { tile: true }) : roundGeo(.5, PLATE), waterMat); m.renderOrder = 3; scene.add(m);
  ripples.push({ m, x: -11 + RND() * 22, z: -9 + RND() * 18, ry: RND() < .5 ? 0 : Math.PI / 2, ph: RND() * 10 });
}
const leaves = [0, 1, 2].map(i => { const m = mesh(roundGeo(.5, PLATE), i === 1 ? COL.lime : COL.green); scene.add(m); return { m, z: [-1.5, 1.6, .2][i], t0: T.flow - .4 + i * .7 }; });
const WTOP = 5 * PLATE;   // 2.0 studs ≈ 1 m at this house's scale

// —— timing of the house: hop up out of the water, hover while the columns arrive, land on them on the beat ——
function lift(t) {
  const s = s12(t);
  if (s < HOP) return 0;
  const HI = LIFT + 1.0;
  if (s < HOP + .33) return HI * eo((s - HOP) / .33);
  if (s < LAND - .17) return HI + .06 * Math.sin((s - HOP) * 9);
  if (s < LAND) return lerp(HI, LIFT, ei((s - (LAND - .17)) / .17));
  const k = Math.round((s - LAND) * 12); return LIFT + [-.08, .03, 0][Math.min(k, 2)];
}
function fly(f, t) {
  const s = s12(t), fd = .42, a = f.ta - fd;
  f.m.visible = s >= a;
  if (!f.m.visible) return;
  if (s < f.ta) { const u = (s - a) / fd; f.m.position.lerpVectors(f.from, f.P, eo(u)); f.m.position.y += Math.sin(u * Math.PI) * 3; f.m.rotation.set((1 - u) * .8, (1 - u) * 1.4, 0); return; }
  const k = Math.round((s - f.ta) * 12); f.m.position.copy(f.P); f.m.position.y += [-.06, .02, 0][Math.min(k, 2)]; f.m.rotation.set(0, 0, 0);
}

// —— camera on ones: low eye-level wide → frontal close on the columns → crane up to a high 3/4 ——
const SHOT_B = 4.75, SHOT_C = 7.25;
// keys: [azimuth°, elevation°, distance, target x, y, z]
const camA = track([[0, [36, 7, 47, 0, 4.2, .5]], [SHOT_B, [33, 7, 43.5, 0, 4.2, .5]]]);
const camB = track([[SHOT_B, [22, 9, 36, 0, 5.4, 1.5]], [SHOT_C, [25, 10, 34, 0, 5.8, 1.5]]]);
const camC = track([[SHOT_C, [30, 12, 41, 0, 5.4, .8]], [9.6, [35, 29, 49, 0, 4.4, 0]], [DUR, [36, 30, 50, 0, 4.4, 0]]]);
const DEG = Math.PI / 180;
let FOCUS = 30;
function cam(t) {
  const c = t < SHOT_B ? camA(t) : t < SHOT_C ? camB(t) : camC(t);
  const [az, el, d] = [c[0] * DEG, c[1] * DEG, c[2]];
  camera.position.set(c[3] + d * Math.cos(el) * Math.sin(az), c[4] + d * Math.sin(el), c[5] + d * Math.cos(el) * Math.cos(az));
  camera.lookAt(c[3], c[4], c[5]);
  camera.setViewOffset(W, H, 0, H * .05, W, H);   // subject a little higher: the subtitle pill stays below the waterline
  camera.updateProjectionMatrix();
  FOCUS = d;
  post.dof.focus = FOCUS; post.dof.aper = t < SHOT_B ? 44 : t < SHOT_C ? 52 : 38; post.dof.maxCoc = 14;
}
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

// —— 2D: subtitles on a dark pill with a brick icon; labels as small printed tiles that pop on twos ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const pill = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function brickIcon(x, y, s, col) {
  g.fillStyle = col; pill(x, y, s * 2, s, s * .18); g.fill();
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, y + 2, s * 2 - 4, s * .18);
  for (const dx of [.5, 1.5]) { g.fillStyle = col; pill(x + dx * s - s * .3, y - s * .28, s * .6, s * .32, 3); g.fill(); }
}
const SUB_FONT = '600 44px Fredoka', SUB_Y = H - 440;
function wrap(text, max) {
  g.font = SUB_FONT; if (g.measureText(text).width <= max) return [text];
  const w = text.split(' '); let best = [text], bw = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (m < bw) { bw = m; best = [a, b]; } }
  return best;
}
const LABELS = [
  { id: 'water', text: 'AIR 1 m', t0: T.labelWater, col: COL.blue, at: () => new THREE.Vector3(MEAS[0], TOP + WTOP, MEAS[1]), dx: -40, dy: -170 },
  { id: 'floor', text: 'LANTAI 2 m', t0: T.labelFloor, col: COL.red, at: () => new THREE.Vector3(4.5, TOP + LIFT + PLATE, -3.5), dx: -60, dy: 190 },
];
const boxes = {};
function label(t, L) {
  if (t < L.t0) return;
  const k = Math.floor((t - L.t0) * 12), sc = [.55, 1.1, 1][Math.min(k, 2)];
  const [ax, ay] = toScreen(L.at());
  g.save(); g.font = '600 38px Fredoka';
  const tw = g.measureText(L.text).width, w = tw + 96, h = 66;
  let x = clamp(ax + L.dx - w / 2, 50, W - 50 - w), y = clamp(ay + L.dy - h / 2, 240, H - 600);
  boxes[L.id] = [x, y, x + w, y + h];
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ax, ay); g.lineTo(clamp(ax, x + 20, x + w - 20), ay < y ? y : y + h); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, 7, 0, 7); g.fill();
  g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2);
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 16; g.shadowOffsetY = 4;
  g.fillStyle = 'rgba(24,36,46,.9)'; pill(0, 0, w, h, h / 2); g.fill(); g.shadowColor = 'transparent';
  brickIcon(24, h / 2 - 8, 20, L.col);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(L.text, 78, h / 2 + 2);
  g.restore();
}
function hud(t) {
  g.clearRect(0, 0, W, H);
  for (const L of LABELS) label(t, L);
  const L = subAt(t); if (!L) return;
  const al = ss(seg(t, L.cue[0], L.cue[0] + .12)) * (1 - ss(seg(t, L.cue[1] - .12, L.cue[1])));
  const lines = wrap(L.text, W - 260);
  g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.textBaseline = 'middle';
  const tw = Math.max(...lines.map(s => g.measureText(s).width)), w = tw + 120, h = 46 + lines.length * 54, x = (W - w) / 2, y = SUB_Y - h / 2;
  g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 4;
  g.fillStyle = 'rgba(24,36,46,.88)'; pill(x, y, w, h, 40); g.fill(); g.shadowColor = 'transparent';
  brickIcon(x + 28, SUB_Y - 8, 20, COL.red);
  g.fillStyle = '#fff'; lines.forEach((s, i) => g.fillText(s, x + 90, SUB_Y + 2 + (i - (lines.length - 1) / 2) * 54));
  g.restore();
}

// —— render(t) ——
function render(t) {
  cam(t);
  const s = s12(t);
  house.position.y = TOP + lift(t);
  for (const f of flyers) fly(f, t);
  layers.forEach((m, i) => {   // each layer drops in from a stud above and snaps
    const k = Math.round((s - WL[i]) * 12); m.visible = s >= WL[i] - 1 / 12;
    m.position.y = TOP + i * PLATE + (k < 0 ? 1.2 : [-.05, .02, 0][Math.min(k, 2)]);
  });
  const nLay = layers.filter(m => m.visible).length, top = TOP + nLay * PLATE;
  const flowing = s >= T.flow;
  for (const r of ripples) {
    r.m.visible = nLay > 0;
    const step = Math.floor(s * 12), jig = flowing ? 0 : (Math.sin(step * 1.7 + r.ph) > .2 ? .25 : 0);
    let x = r.x + jig;
    if (flowing) x = ((r.x + 11 + (s - T.flow) * 4.2) % 22) - 11;   // conveyor-like drift, rebuilt each drawing
    r.m.position.set(Math.round(x * 2) / 2, top - .02, r.z); r.m.rotation.y = r.ry;
  }
  for (const l of leaves) { const u = (s - l.t0) / 3.2; l.m.visible = u > 0 && u < 1; if (l.m.visible) l.m.position.set(Math.round(lerp(-12, 12, u) * 2) / 2, top, l.z); }
  post.composer.render();
  hud(t);
}

// events for the mixer (brick-specific times)
const EV = [];
LINES.forEach(L => EV.push({ t: L.t, type: 'voice', id: L.id }));
WL.forEach((t, i) => EV.push({ t, type: 'water_layer', i }));
measure.forEach((m, i) => { if (i % 2 === 0) EV.push({ t: m.ta, type: 'snap', size: .4 }); });
EV.push({ t: T.hush, type: 'hush' }, { t: HOP, type: 'hop' }, { t: LAND, type: 'land' }, { t: T.flow, type: 'flow' }, { t: T.dry, type: 'dry' }, { t: T.resolve, type: 'resolve' });
flyers.slice(0, 27).forEach(f => EV.push({ t: f.ta, type: 'snap', size: 1, x: f.P.x }));
flyers.slice(27, 33).forEach(f => EV.push({ t: f.ta, type: 'snap', size: .8, x: f.P.x }));
LABELS.forEach(L => EV.push({ t: L.t0, type: 'label' }));
ROW.forEach((t, k) => EV.push({ t, type: 'note', k }));
window.render = render; window.DUR = DUR; window.EV = EV.sort((a, b) => a.t - b.t);
window.TEXTS = t => LABELS.filter(L => t >= L.t0 && boxes[L.id]).map(L => { const [x0, y0, x1, y1] = boxes[L.id]; return { id: L.id, text: L.text, x0, y0, x1, y1 }; });
await document.fonts.load('600 44px Fredoka');
render(+(QS.get('t') ?? 0));
window.READY = true;

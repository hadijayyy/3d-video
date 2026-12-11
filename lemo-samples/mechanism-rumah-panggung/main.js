// Rumah Panggung — Color-Coded Mechanism (9:16 sample)
// Section A–A through a house on its plot: the flood (energy, yellow) rises 1 m; the house lifts and the posts (transmission,
// grey-green) draw on from the ground; a staff gauge (control, grey-violet) reads the model; the floor takes the one accent
// at the verdict: +1.0 m clear of the water. Soft cel, own-colour outlines, world-space hatching on cut faces.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { clamp, seg, ss, eio, eo, lerp, track } from '/core/lib.js';
import { DUR, T, LINES, FLOOR_LOW, FLOOR_HIGH, waterLevel, floorY, rowIn, stairIn, subAt } from './timeline.js';

THREE.ColorManagement.enabled = false;   // palette hexes are display values: no sRGB→linear round trip in these raw shaders
const W = innerWidth, H = innerHeight, QS = new URLSearchParams(location.search);
const SSAA = +(QS.get('ssaa') ?? 2);
const PAL = { ground: '#F3F0EA', neutral: '#DDD8CF', ink: '#25282D', energy: '#E6B94F', trans: '#79B09F', control: '#8A97D4', accent: '#E8472A', grey: '#8E8B85' };
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SSAA); renderer.setSize(W, H); renderer.localClippingEnabled = true;
renderer.setClearColor(PAL.ground, 1);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, .5, 200);

// —— cel + dye + section hatching ——
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);   // removes z > 0: section A–A through the middle of the house
const LIGHT = new THREE.Vector3(-.55, 1, .45).normalize(), Ld = { value: new THREE.Vector3() };
const VS = `
  #include <clipping_planes_pars_vertex>
  varying vec3 vN; varying vec3 vW;
  void main(){
    vN = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.); vW = wp.xyz;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
const FS = `
  #include <clipping_planes_pars_fragment>
  uniform vec3 colA, colB, Ld, O; uniform float R, cut, hatchK, flow, time;
  varying vec3 vN; varying vec3 vW;
  vec3 cel(vec3 col, float d){
    float lit = smoothstep(0.02, 0.30, d), deep = smoothstep(-0.55, -0.05, d);
    vec3 shade = col * vec3(.80, .80, .86) * mix(.90, 1., deep);
    return mix(mix(shade, col, lit), min(col * 1.04 + .015, vec3(1.)), smoothstep(.85, .97, d) * .6);
  }
  void main(){
    #include <clipping_planes_fragment>
    float dd = distance(vW, O);
    float k = 1. - smoothstep(R - .03, R + .03, dd);          // inside the dye front: the system colour
    float rim = smoothstep(R - .35, R - .02, dd) * k;         // pale wet edge just behind the front
    vec3 col = mix(colA, colB, k);
    col = mix(col, min(colB * 1.10 + .10, vec3(1.)), rim * .55);
    vec3 n = normalize(vN);
    if (!gl_FrontFacing && cut > .5) {
      // the cut face: where the view ray meets the plane z = 0, hatched at 45° in world units
      vec3 rd = normalize(vW - cameraPosition);
      float s = -cameraPosition.z / rd.z; vec3 hp = cameraPosition + rd * s;
      float f = abs(fract((hp.x + hp.y) / hatchK) - .5);
      float line = 1. - smoothstep(.12, .20, f);
      gl_FragColor = vec4(mix(mix(col, vec3(1.), .18), col * .58, line * .85), 1.);
      return;
    }
    if (!gl_FrontFacing) n = -n;
    vec3 c = cel(col, dot(n, Ld));
    if (flow > 0.) {   // chevrons travelling along +x on the water's section face: the flood moving under the floor
      float ch = fract((vW.x - abs(vW.y - .45) * .6) * 1.25 - time * 1.1);
      c = mix(c, colB * .78, smoothstep(.0, .06, ch) * (1. - smoothstep(.12, .18, ch)) * flow * step(.9, n.z));
    }
    gl_FragColor = vec4(c, 1.);
  }`;
const parts = [];
function mat(sys, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { colA: { value: new THREE.Color(o.from ?? PAL.neutral) }, colB: { value: new THREE.Color(sys) }, Ld, O: { value: new THREE.Vector3() }, R: { value: o.R ?? 1e3 },
      cut: { value: o.cut ? 1 : 0 }, hatchK: { value: .13 }, flow: { value: 0 }, time: { value: 0 } },
    vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, clipping: true, clippingPlanes: o.cut ? [CUT] : [],
  });
  return m;
}
function part(geo, m, parent = scene) {
  const p = new THREE.Mesh(geo, m); parent.add(p);
  p.userData.nm = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, clippingPlanes: m.clippingPlanes });
  parts.push(p); return p;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// —— the plot: ground block (housing, neutral, cut) ——
const GX = 8.4;
{ const g = part(box(GX, 1.0, 6), mat(PAL.neutral, { cut: true })); g.position.set(0, -.5, 0); }
// —— the flood (energy): a block behind the section face, rising with the model's water level ——
const waterM = mat(PAL.energy, { from: PAL.energy });
const water = part(box(GX, 1, 2.88), waterM); water.position.z = -1.56;
// —— the house (housing, neutral, cut). Origin: ground; built with its floor at FLOOR_LOW ——
const house = new THREE.Group(); scene.add(house);
const HW = 4.0, HD = 3.0, WALL = 2.3, TH = .12;
{
  const M = () => mat(PAL.neutral, { cut: true });
  const slabM = mat(PAL.accent, { cut: true, R: -1 }); slabM.name = 'floor';
  const slab = part(box(HW + .4, .15, HD + .4), slabM, house); slab.position.y = FLOOR_LOW - .075;
  // back wall with a window opening
  const y0 = FLOOR_LOW, wy = (a, b) => [y0 + a, b - a];
  const bw = (x0, x1, a, b) => { const [y, h] = wy(a, b); const p = part(box(x1 - x0, h, TH), M(), house); p.position.set((x0 + x1) / 2, y + h / 2, -HD / 2 + TH / 2); };
  bw(-HW / 2, -1.4, 0, WALL); bw(-.4, HW / 2, 0, WALL); bw(-1.4, -.4, 0, .9); bw(-1.4, -.4, 1.6, WALL);
  for (const sx of [-1, 1]) { const p = part(box(TH, WALL, HD), M(), house); p.position.set(sx * (HW / 2 - TH / 2), y0 + WALL / 2, 0); }
  const front = part(box(HW, WALL, TH), M(), house); front.position.set(0, y0 + WALL / 2, HD / 2 - TH / 2);   // cut away entirely
  // roof: two sloped panels (hollow, so the section shows a thin hatched ∧)
  const RISE = 1.55, half = HW / 2 + .45, L = Math.hypot(half, RISE), ang = Math.atan2(RISE, half);
  for (const sx of [-1, 1]) {
    const p = part(box(L, .14, HD + .7), M(), house);
    p.position.set(sx * half / 2, y0 + WALL + RISE / 2, 0); p.rotation.z = -sx * ang;
  }
  // a low table inside, so the room reads as lived in
  const tb = part(box(1.0, .08, .7), M(), house); tb.position.set(.7, y0 + .45, -.7);
  for (const [x, z] of [[.25, -.4], [1.15, -.4], [.25, -1.0], [1.15, -1.0]]) { const l = part(box(.06, .42, .06), M(), house); l.position.set(x, y0 + .21, z); }
}
// —— posts (transmission): drawn on from the ground, the dye travelling up with the tip ——
const posts = [];
for (const [z, k] of [[0, 0], [-1.3, 1]]) for (const x of [-1.75, 0, 1.75]) {
  const g = box(.2, 1, .2); g.translate(0, .5, 0);
  const m = mat(PAL.trans, { cut: true, from: PAL.trans });
  const p = part(g, m); p.position.set(x, 0, z); p.visible = false; posts.push({ p, m, k });
}
// stair down the right side, in the section's depth
const stair = new THREE.Group(); scene.add(stair);
{ const L = 2.4; for (const dz of [-.2, .2]) { const r = part(box(.07, L, .07), mat(PAL.neutral, { cut: true }), stair); r.position.set(0, L / 2, dz); }
  for (let i = 1; i < 6; i++) { const r = part(box(.07, .05, .42), mat(PAL.neutral, { cut: true }), stair); r.position.set(0, i * L / 6, 0); }
  stair.position.set(HW / 2 + .55, 0, -.6); stair.rotation.z = .32; }
// staff gauge (control): a violet rod with 0.5 m ticks, standing in the water at the left
const GAUGE_X = -3.55;
{ const r = part(box(.12, 2.6, .12), mat(PAL.control, { from: PAL.control })); r.position.set(GAUGE_X, 1.3, -.3);
  for (let i = 1; i <= 5; i++) { const tk = part(box(i % 2 ? .22 : .34, .035, .14), mat(PAL.control, { from: PAL.control })); tk.position.set(GAUGE_X + (i % 2 ? .11 : .17), i * .5, -.3); } }

// —— own-colour outlines (normals + depth pass, composite) ——
const rw = Math.round(W * SSAA), rh = Math.round(H * SSAA);
const rtC = new THREE.WebGLRenderTarget(rw, rh, { samples: 4 });
const rtN = new THREE.WebGLRenderTarget(rw, rh, { depthTexture: new THREE.DepthTexture(rw, rh, THREE.FloatType) });
const outline = new FullScreenQuad(new THREE.ShaderMaterial({
  uniforms: { tCol: { value: rtC.texture }, tN: { value: rtN.texture }, tD: { value: rtN.depthTexture }, px: { value: new THREE.Vector2(1 / rw, 1 / rh) },
    near: { value: camera.near }, far: { value: camera.far }, rD: { value: 2.4 }, rN: { value: 1.5 }, kD: { value: .0022 }, ink: { value: new THREE.Color(PAL.ink) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv; uniform sampler2D tCol, tN, tD; uniform vec2 px; uniform float near, far, rD, rN, kD; uniform vec3 ink;
    float lz(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tD, uv).x, near, far); }
    vec3 nn(vec2 uv){ return texture2D(tN, uv).xyz * 2. - 1.; }
    void main(){
      vec3 col = texture2D(tCol, vUv).rgb; float zc = lz(vUv);
      if (zc > far * .98) { gl_FragColor = vec4(col, 1.); return; }
      vec3 nc = nn(vUv); float e = 0.;
      vec2 dirs[4]; dirs[0] = vec2(1., 0.); dirs[1] = vec2(0., 1.); dirs[2] = vec2(.7071, .7071); dirs[3] = vec2(.7071, -.7071);
      float thr = kD * zc;
      for (int i = 0; i < 4; i++) {
        vec2 o = dirs[i] * px * rD; float lap = lz(vUv + o) + lz(vUv - o) - 2. * zc;
        e = max(e, smoothstep(thr, thr * 2.2, lap));
        vec2 on = dirs[i] * px * rN;
        float dn = max(1. - dot(nc, nn(vUv + on)), 1. - dot(nc, nn(vUv - on)));
        e = max(e, smoothstep(.30, .55, dn) * (1. - smoothstep(thr, thr * 3., abs(lz(vUv + on) - zc))) * .85);
      }
      gl_FragColor = vec4(mix(col, mix(col * .52, ink, .28), e), 1.);
    }`,
  depthTest: false, depthWrite: false,
}));
function draw() {
  renderer.setRenderTarget(rtC); renderer.clear(); renderer.render(scene, camera);
  for (const p of parts) { p.userData.cm = p.material; p.material = p.userData.nm; }
  renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, camera);
  for (const p of parts) p.material = p.userData.cm;
  renderer.setClearColor(PAL.ground, 1); renderer.setRenderTarget(null); outline.render(renderer);
}

// —— camera: slow orbit → low side view of the lift → slow push to the floor/water gap ——
const SHOT_B = 4.75, SHOT_C = 7.25, DEG = Math.PI / 180;
const camK = track([[0, [26, 13, 30, .2, 1.5]], [SHOT_B, [15, 11, 28.5, .2, 1.6]],
  [SHOT_B + .001, [9, 6, 27, .3, 2.0]], [SHOT_C, [6, 7, 25.5, .3, 2.3]],
  [SHOT_C + .001, [11, 8, 29.5, -.3, 2.0]], [10.2, [16, 10, 27.2, -.3, 2.0]], [DUR, [16.4, 10, 27.0, -.3, 2.0]]]);
function cam(t) {
  const [az, el, d, tx, ty] = camK(t);
  camera.position.set(tx + d * Math.cos(el * DEG) * Math.sin(az * DEG), ty + d * Math.sin(el * DEG), d * Math.cos(el * DEG) * Math.cos(az * DEG));
  camera.lookAt(tx, ty, 0);
  camera.setViewOffset(W, H, 0, H * .05, W, H);   // subject between the label band (top) and the verdict + subtitles (bottom)
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  Ld.value.copy(LIGHT).transformDirection(camera.matrixWorldInverse);
}
const toScreen = v => { const p = new THREE.Vector3(...v).project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

// —— overlay: figure line, colour key, labels growing out of parts, live readings, verdict, subtitles ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const fmt = v => v.toFixed(2).replace('.', ',');
const texts = [];
function spaced(text, x, y, track) { let cx = x; for (const ch of text) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + track; } return cx - x - track; }
function figLine() {
  g.save(); g.font = '500 24px "IBM Plex Mono"'; g.fillStyle = PAL.grey; g.textBaseline = 'alphabetic';
  spaced('FIG. 1 · RUMAH PANGGUNG · POTONGAN A–A', 72, 150, 3);
  g.strokeStyle = PAL.grey; g.lineWidth = 1.5; g.beginPath(); g.moveTo(72, 168); g.lineTo(W - 72, 168); g.stroke();
  // colour key: the legend is the structure
  const KEY = [[PAL.energy, 'AIR BANJIR · BEBAN'], [PAL.trans, 'TIANG · PENYALUR'], [PAL.control, 'UKUR']];
  g.font = '500 21px "IBM Plex Mono"'; let x = 72;
  for (const [c, n] of KEY) { g.fillStyle = c; g.beginPath(); g.arc(x + 9, 202, 9, 0, 7); g.fill(); g.fillStyle = PAL.grey; const w = spaced(n, x + 26, 210, 1.5); x += w + 64; }
  g.restore();
}
const LBL_Y = 318;   // the label band, under the colour key: names never sit on the drawing, leaders reach down to the part
function leaderLabel(t, t0, t1, anchor, side, name, line, primary, id) {
  if (t < t0 || t >= t1) return;
  const a = ss(seg(t, t0, t0 + .35)), out = 1 - ss(seg(t, t1 - .25, t1));
  const [ax, ay] = toScreen(anchor);
  const nameSize = primary ? 40 : 30, lx = side < 0 ? 72 : W - 72, ly = LBL_Y;
  g.save(); g.globalAlpha = out; g.font = `600 ${nameSize}px Inter`;
  const nw = Math.max(g.measureText(name).width, 260), ex = side < 0 ? lx + nw + 24 : lx - nw - 24, ky = ly + 70;
  g.strokeStyle = primary ? PAL.ink : PAL.grey; g.lineWidth = 2;
  // elbow leader: from the part up to the band, then along under the reading
  g.beginPath(); g.moveTo(ax, ay); const ux = lerp(ax, ax, a), uy = lerp(ay, ky, a); g.lineTo(ux, uy);
  if (a > .99) g.lineTo(ex, ky);
  g.stroke();
  if (a > .99) { g.beginPath(); g.moveTo(ex, ky); g.lineTo(lerp(ex, lx, ss(seg(t, t0 + .35, t0 + .55))), ky); g.stroke(); }
  g.fillStyle = primary ? PAL.ink : PAL.grey; g.beginPath(); g.arc(ax, ay, 6 * ss(seg(t, t0, t0 + .15)), 0, 7); g.fill();
  const sl = (1 - ss(seg(t, t0 + .3, t0 + .6))) * 10, ta = ss(seg(t, t0 + .3, t0 + .6));
  g.globalAlpha = out * ta; g.textAlign = side < 0 ? 'left' : 'right';
  g.fillStyle = primary ? PAL.ink : '#6e6b66'; g.fillText(name, lx - side * sl, ly);
  g.font = '500 26px "IBM Plex Mono"'; g.fillStyle = primary ? '#5b5f66' : '#8e8b85'; g.fillText(line, lx - side * sl, ly + 44);
  g.restore();
  const w = Math.max(nw, 330); texts.push({ id, text: (name + ' ' + line).replace(/\d/g, '0'), x0: side < 0 ? lx : lx - w, y0: ly - nameSize, x1: side < 0 ? lx + w : lx, y1: ly + 54 });
}
const NUM_Y = H - 525;
function verdict(t) {
  if (t < T.labelWater) return;
  const fy = floorY(t), wl = waterLevel(t);
  // the two secondary ends, measured on the model: water at the gauge's 1 m tick, the floor at its right edge
  leaderLabel(t, T.labelWater, DUR + 1, [GAUGE_X + .06, wl, -.3], -1, 'AIR 1 m', 'TIANG UKUR', false, 'air');
  leaderLabel(t, T.labelFloor, DUR + 1, [HW / 2 + .2, fy - .07, .0], 1, 'LANTAI 2 m', 'DARI TANAH', false, 'lantai');
  // the primary: floor − water, computed from the model, in the accent, held to the end
  const b = ss(seg(t, T.labelFloor + .2, T.labelFloor + .6));
  g.save(); g.globalAlpha = b; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.font = '600 120px Inter'; g.fillStyle = PAL.accent; const tx = '+' + (fy - wl).toFixed(1).replace('.', ',') + ' m';
  g.fillText(tx, 72, NUM_Y + (1 - b) * 12);
  g.font = '500 26px "IBM Plex Mono"'; g.fillStyle = '#5b5f66'; spaced('LANTAI DI ATAS AIR', 78, NUM_Y + 48, 3);
  g.restore();
  texts.push({ id: 'num', text: tx.replace(/\d/g, '0') + ' LANTAI DI ATAS AIR', x0: 72, y0: NUM_Y - 100, x1: 560, y1: NUM_Y + 58 });
}
const SUB_FONT = '600 40px Inter', SUB_Y = H - 398;
function wrap(text, max) {
  g.font = SUB_FONT; if (g.measureText(text).width <= max) return [text];
  const w = text.split(' '); let best = [text], bw = 1e9;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), m = Math.max(g.measureText(a).width, g.measureText(b).width); if (m < bw) { bw = m; best = [a, b]; } }
  return best;
}
function hud(t) {
  g.clearRect(0, 0, W, H); texts.length = 0;
  figLine();
  const wl = waterLevel(t), fy = floorY(t);
  leaderLabel(t, .35, SHOT_B, [3.0, Math.max(.05, wl), -.12], 1, 'AIR BANJIR', `TINGGI ${fmt(Math.max(0, wl))} m`, true, 'air-live');
  leaderLabel(t, SHOT_B, T.labelWater - .05, [-1.75, Math.max(.4, (fy - .15) * .55), 0], -1, 'TIANG', `LANTAI ${fmt(fy)} m`, true, 'tiang');
  leaderLabel(t, SHOT_B, T.labelWater - .05, [3.0, wl, -.12], 1, 'AIR BANJIR', `TINGGI ${fmt(wl)} m`, false, 'air-2');
  verdict(t);
  const L = subAt(t); if (!L) return;
  const al = ss(seg(t, L.cue[0], L.cue[0] + .12)) * (1 - ss(seg(t, L.cue[1] - .12, L.cue[1])));
  g.save(); g.globalAlpha = al; g.font = SUB_FONT; g.fillStyle = PAL.ink; g.textBaseline = 'alphabetic';
  wrap(L.text, W - 160).forEach((s, i) => g.fillText(s, 72, SUB_Y + i * 54));
  g.restore();
}

// —— render(t) ——
function render(t) {
  cam(t);
  const wl = Math.max(.001, waterLevel(t)), fy = floorY(t);
  water.scale.y = wl; water.position.y = wl / 2;
  waterM.uniforms.flow.value = ss(seg(t, T.flow - .3, T.flow + .4)); waterM.uniforms.time.value = t;
  house.position.y = fy - FLOOR_LOW;
  for (const { p, m, k } of posts) {
    const r = Math.min(1, rowIn(k, t)), h = (fy - .15) * r;
    p.visible = r > .002; p.scale.y = Math.max(.001, h);
    m.uniforms.O.value.set(p.position.x, 0, p.position.z); m.uniforms.R.value = h + .02;   // dye front rides the growing tip
  }
  const sp = stairIn(t); stair.visible = sp > .002; stair.scale.set(1, Math.max(.001, sp * fy / 2.25), 1);
  // the floor takes the accent at the verdict: a front spreading from its centre
  const fl = parts.find(p => p.material.name === 'floor');
  fl.material.uniforms.O.value.set(0, fy, -.5); fl.material.uniforms.R.value = -1 + 4.5 * ss(seg(t, T.labelFloor, T.labelFloor + .8));
  draw();
  hud(t);
}

const EV = [];
LINES.forEach(L => EV.push({ t: L.t, type: 'voice', id: L.id }));
EV.push({ t: T.waterStart, type: 'water_in' }, { t: T.door, type: 'door_flood' }, { t: T.hush, type: 'hush' },
  { t: T.turn, type: 'lift' }, ...T.rows.slice(0, 2).map((t, k) => ({ t, type: 'post', k })), { t: T.stair, type: 'stair' }, { t: T.land, type: 'land' },
  { t: T.flow, type: 'flow' }, { t: T.labelWater, type: 'label' }, { t: T.labelFloor, type: 'accent' }, { t: T.dry, type: 'dry' }, { t: T.resolve, type: 'resolve' });
for (let i = 0; i < 9; i++) EV.push({ t: .35 + i * .5, type: 'tick' });   // the gauge reading ticks over on the beat while the water climbs
window.render = render; window.DUR = DUR; window.EV = EV.sort((a, b) => a.t - b.t);
window.TEXTS = () => texts.slice();
await document.fonts.load('600 40px Inter'); await document.fonts.load('500 24px "IBM Plex Mono"');
render(+(QS.get('t') ?? 0));
window.READY = true;

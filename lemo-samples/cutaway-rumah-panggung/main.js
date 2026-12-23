// Rumah Panggung — Line-Art Cutaway (9:16 sample)
// A real-sized house (4 × 3 m, walls 2.3 m) on its plot, traced live into a black-line drawing on warm paper. A section plane
// sweeps through it; the flood is the one accent path: it rises 1 m and floods the floor from the door; the house lifts onto
// posts on the beat (the flooded floor drains back), then the accent runs *under* the floor while dimension lines measure
// 1 m and 2 m in the model's own perspective. Line tracing adapted from styles/hardcore-info/demo/main.js (MIT).
import * as THREE from 'three';
import { clamp, lerp, seg, ss, eio, eo, back, track } from '/core/lib.js';
import { DUR, T, LINES, FLOOR_LOW, FLOOR_HIGH, waterLevel, floorY, rowIn, stairIn, subAt } from './timeline.js';
THREE.ColorManagement.enabled = false;

const Q = new URLSearchParams(location.search);
const PX = innerWidth, PY = innerHeight;
const SS = +(Q.get('ss') ?? 2), JIT = +(Q.get('jit') ?? 4);
const PAPER = '#f6f5f0', INK = '#141414', GRAPH = '#5a5955', FAINT = '#8a8984', ACC = '#1e63ff';
const SANS = '"IBM Plex Sans", sans-serif', MONO = '"IBM Plex Mono", monospace';

const canvas = document.getElementById('gl'); canvas.width = PX; canvas.height = PY;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(PX, PY, false); renderer.autoClear = false;

// ---------- materials: grey value + normal/depth (uMode) ----------
const U = { uMode: { value: 0 }, uWL: { value: 0 }, uCutZ: { value: 3 }, uFlow: { value: 0 }, uTime: { value: 0 }, uAcc: { value: new THREE.Color(ACC) } };
const VS = `
#include <clipping_planes_pars_vertex>
varying vec3 vN; varying vec3 vWN; varying float vVZ; varying vec3 vWP;
void main(){
  vec4 mvPosition = modelViewMatrix * vec4(position,1.);
  vN = normalize(normalMatrix*normal); vWN = normalize(mat3(modelMatrix)*normal);
  vVZ = -mvPosition.z; vWP = (modelMatrix*vec4(position,1.)).xyz;
  gl_Position = projectionMatrix*mvPosition;
  #include <clipping_planes_vertex>
}`;
const FS = `
#include <clipping_planes_pars_fragment>
uniform float uMode, uKind, uWL, uCutZ, uFlow, uTime, uR; uniform vec3 uColor, uAcc, uO;
varying vec3 vN; varying vec3 vWN; varying float vVZ; varying vec3 vWP;
float hatch(float period){ float h = mod(gl_FragCoord.x + gl_FragCoord.y, period); return smoothstep(0.6, 1.6, h) * (1. - smoothstep(2.6, 3.6, h)); }
vec3 paleAcc(float k){ return mix(vec3(.965,.961,.941), uAcc, k); }
vec3 sunk(vec3 c){   // anything under the flood (inside the plot) takes a pale wash of the path's colour
  float u = step(vWP.y, uWL - .002) * step(-.001, vWP.y) * step(abs(vWP.x), 4.5) * step(abs(vWP.z), 2.5);
  return mix(c, c * paleAcc(.45), u * .7);
}
void main(){
  #include <clipping_planes_fragment>
  if(uMode>0.5){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = vec3(0.,0.,1.); gl_FragColor = vec4(n, vVZ); return; }
  vec3 col = uColor; bool lit = false;
  if(uKind>2.5 && uKind<3.5){                       // the floor: flooded from the door as a front (lighter head), drained the same way
    float d = distance(vWP.xz, uO.xz);
    if(d < uR){ lit = true; float head = smoothstep(.35, 0., uR - d); col = mix(uAcc, mix(uAcc, vec3(1.), .55), head); }
  }
  bool water = uKind>1.5 && uKind<2.5;
  if(!gl_FrontFacing){
    if(water){                                      // the flood's cut face: accent water lines on the section plane, dashed and running once it flows
      vec3 rd = normalize(vWP - cameraPosition); float s = (uCutZ - cameraPosition.z) / rd.z; vec3 hp = cameraPosition + rd * s;
      float l = fract(hp.y / .16), line = smoothstep(.0, .06, l) * (1. - smoothstep(.16, .24, l));
      float dash = mix(1., step(.45, fract((hp.x - uTime * 1.6) / .9 + floor(hp.y / .16) * .37)), uFlow);
      gl_FragColor = vec4(mix(paleAcc(.20), uAcc, line * dash * .85), 1.); return;
    }
    vec3 c = lit ? col : (uKind>3.5 ? mix(vec3(.93), vec3(.62), hatch(12.)) : mix(vec3(.91), vec3(.36), hatch(10.)));
    gl_FragColor = vec4(lit ? c : sunk(c), 1.); return;
  }
  vec3 n = normalize(vWN), L = normalize(vec3(-.35,1.,.55));
  float d = max(dot(n,L),0.), tone = .84 + .16*d + .03*n.y;
  if(water){ col = paleAcc(.22); tone = .96 + .04*d; }
  if(lit) tone = .95 + .05*d;
  vec3 c = col*min(tone,1.);
  gl_FragColor = vec4(lit || water ? c : sunk(c), 1.);
}`;
function mat(hex, kind = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uColor: { value: new THREE.Color(hex) }, uKind: { value: kind }, uO: { value: new THREE.Vector3() }, uR: { value: -1 } },
    vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, clipping: true });
}
const M = { white: mat(0xfbfbf9), light: mat(0xededea), mid: mat(0xdcdcd8), post: mat(0xd4d3cf), dark: mat(0xbcbcb8), earth: mat(0xe6e5e0, 4), water: mat(0xffffff, 2), floor: mat(0xededea, 3) };

// ---------- model (metres; y up, ground top at 0, section plane through z = 0) ----------
const scene = new THREE.Scene();
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cyl = (r, h, x, y, z, s = 24) => new THREE.CylinderGeometry(r, r, h, s).translate(x, y + h / 2, z);
function mesh(geo, m, parent = scene) { const o = new THREE.Mesh(geo, m); parent.add(o); return o; }
const PW = 9.0, PD = 5.0;
mesh(box(PW, .9, PD, 0, -.9, 0), M.earth);                       // the plot: earth block, cut and lightly hatched
const water = mesh(box(PW - .02, 1, PD - .02, 0, 0, 0), M.water);   // its bed sits 4 mm above the ground so the two never fight
const house = new THREE.Group(); scene.add(house);                // built with its floor top at FLOOR_LOW; lifted as a whole
const HW = 4.0, HD = 3.0, WALL = 2.3, TH = .12, F0 = FLOOR_LOW;
{
  mesh(box(HW + .3, .14, HD + .3, 0, F0 - .14, 0), M.floor, house);
  for (const z of [-1.1, 0.02, 1.1]) mesh(box(HW + .1, .16, .12, 0, F0 - .30, z), M.mid, house);          // joists under the floor
  const wall = (x0, x1, a, b, z) => mesh(box(x1 - x0, b - a, TH, (x0 + x1) / 2, F0 + a, z), M.white, house);
  const bz = -HD / 2 + TH / 2;
  wall(-HW / 2, -1.3, 0, WALL, bz); wall(-.3, HW / 2, 0, WALL, bz); wall(-1.3, -.3, 0, .95, bz); wall(-1.3, -.3, 1.75, WALL, bz);
  mesh(box(1.0, .06, .2, -.8, F0 + .89, bz + .06), M.mid, house);                                             // sill
  for (const sx of [-1, 1]) {                                                                                     // side walls with a door (right) and a window (left)
    const x = sx * (HW / 2 - TH / 2), sw = (z0, z1, a, b) => mesh(box(TH, b - a, z1 - z0, x, F0 + a, (z0 + z1) / 2), M.white, house);
    if (sx > 0) { sw(-HD / 2, -.95, 0, WALL); sw(-.05, HD / 2, 0, WALL); sw(-.95, -.05, 1.95, WALL); }
    else { sw(-HD / 2, -.6, 0, WALL); sw(.4, HD / 2, 0, WALL); sw(-.6, .4, 0, .95); sw(-.6, .4, 1.75, WALL); }
  }
  wall(-HW / 2, HW / 2, 0, WALL, HD / 2 - TH / 2);                                                             // front wall: removed by the section
  const RISE = 1.5, half = HW / 2 + .4, Lr = Math.hypot(half, RISE), ang = Math.atan2(RISE, half);
  for (const sx of [-1, 1]) { const r = mesh(new THREE.BoxGeometry(Lr, .12, HD + .6), M.light, house); r.position.set(sx * half / 2, F0 + WALL + RISE / 2 + .02, 0); r.rotation.z = -sx * ang; }
  mesh(box(.14, .16, HD + .6, 0, F0 + WALL + RISE - .05, 0), M.mid, house);                                   // ridge beam
  mesh(box(HW - TH * 2, .1, .1, 0, F0 + WALL - .1, -.6), M.mid, house);                                       // tie beam
  // inside: a low table and a cupboard, so the room reads as lived in and measurable
  mesh(box(1.1, .06, .7, .75, F0 + .42, -.75), M.mid, house);
  for (const [x, z] of [[.28, -.47], [1.22, -.47], [.28, -1.03], [1.22, -1.03]]) mesh(box(.06, .42, .06, x, F0, z), M.mid, house);
  mesh(box(.9, 1.5, .45, -1.35, F0, -1.1), M.light, house); mesh(box(.02, 1.3, .02, -1.35, F0 + .1, -.87), M.dark, house);
}
const posts = [];
for (const z of [-1.2, 0, 1.2]) for (const x of [-1.75, 0, 1.75]) { const p = mesh(cyl(.11, 1, 0, 0, 0), M.post); p.position.set(x, 0, z); p.visible = false; posts.push({ p, k: z < -.5 ? 1 : z > .5 ? 2 : 0 }); }
const stair = new THREE.Group(); scene.add(stair);
{ const L = 2.45; for (const dz of [-.24, .24]) mesh(box(.08, L, .08, 0, 0, dz), M.mid, stair);
  for (let i = 1; i < 7; i++) mesh(box(.06, .05, .48, 0, i * L / 7, 0), M.mid, stair);
  stair.position.set(HW / 2 + .62, 0, -.55); stair.rotation.z = .30; }

// ---------- tracing (silhouette / occlusion / crease tiers) + jittered accumulation ----------
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
const VQ = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const LW = SS / 2 * 1.25;   // line widths in output pixels stay put whatever the supersampling; a touch heavier than 1080p for a phone screen
const edgeMat = new THREE.ShaderMaterial({
  uniforms: { tC: { value: null }, tN: { value: null }, px: { value: new THREE.Vector2() }, rS: { value: 2.7 * LW }, rO: { value: 1.7 * LW }, rC: { value: 1.05 * LW }, thD: { value: 0.0016 }, thO: { value: 0.012 }, thN: { value: 0.12 } },
  vertexShader: VQ,
  fragmentShader: `
  uniform sampler2D tC, tN; uniform vec2 px; uniform float rS, rO, rC, thD, thO, thN; varying vec2 vUv;
  float iz(vec4 s){ return s.a>0. ? 1./s.a : 0.; }
  void main(){
    vec4 c = texture2D(tC, vUv); vec4 n0 = texture2D(tN, vUv); float z0 = iz(n0); bool f0 = n0.a > 0.;
    float dS = 99.;
    for(int i=0;i<16;i++){
      float a = float(i)*0.392699; vec2 d = vec2(cos(a), sin(a));
      for(int k=1;k<=4;k++){ float r = float(k)*rS*0.3; vec4 s = texture2D(tN, vUv + d*px*r); if((s.a>0.) != f0) dS = min(dS, r); }
    }
    float eS = 1. - smoothstep(rS*0.62, rS*1.12, dS);
    float eO = 0., eC = 0.;
    vec2 dirs[4]; dirs[0]=vec2(1.,0.); dirs[1]=vec2(0.,1.); dirs[2]=vec2(.7071,.7071); dirs[3]=vec2(.7071,-.7071);
    for(int i=0;i<4;i++){
      vec4 a = texture2D(tN, vUv + dirs[i]*px*rO), b = texture2D(tN, vUv - dirs[i]*px*rO);
      if(f0 && a.a>0. && b.a>0.){ float za = iz(a), zb = iz(b), m = max(z0, max(za, zb)); eO = max(eO, smoothstep(thO, thO*1.8, abs(za + zb - 2.*z0) / m)); }
      vec4 a2 = texture2D(tN, vUv + dirs[i]*px*rC), b2 = texture2D(tN, vUv - dirs[i]*px*rC);
      if(f0 && a2.a>0. && b2.a>0.){
        float za = iz(a2), zb = iz(b2), m = max(z0, max(za, zb));
        eC = max(eC, smoothstep(thD, thD*2.2, abs(za + zb - 2.*z0) / m));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, a2.xyz)));
        eC = max(eC, smoothstep(thN, thN*1.8, 1.-dot(n0.xyz, b2.xyz)));
      }
    }
    vec3 inkS = vec3(.078), inkO = vec3(.11), inkC = vec3(.25);
    float wS = eS, wO = eO*.95, wC = eC*.78;
    float e = max(wS, max(wO, wC));
    vec3 ink = wS >= max(wO, wC) ? inkS : (wO >= wC ? inkO : inkC);
    vec3 col = mix(c.rgb, ink, e);
    float al = max(c.a > .01 ? 1. : 0., e);
    gl_FragColor = vec4(col*al, al);
  }`, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const downMat = new THREE.ShaderMaterial({
  uniforms: { tE: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } }, vertexShader: VQ,
  fragmentShader: `uniform sampler2D tE; uniform vec2 px; uniform float w; varying vec2 vUv;
  void main(){ vec4 s = texture2D(tE, vUv + px*vec2(.5,.5)) + texture2D(tE, vUv + px*vec2(-.5,.5)) + texture2D(tE, vUv + px*vec2(.5,-.5)) + texture2D(tE, vUv + px*vec2(-.5,-.5)); gl_FragColor = s*.25*w; }`,
  depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
const copyMat = new THREE.ShaderMaterial({ uniforms: { tA: { value: null } }, vertexShader: VQ,
  fragmentShader: `uniform sampler2D tA; varying vec2 vUv; void main(){ vec4 s = texture2D(tA, vUv); gl_FragColor = vec4(min(s.rgb, vec3(s.a)), min(s.a, 1.)); }`,
  depthTest: false, depthWrite: false, blending: THREE.NoBlending });
const quad = new THREE.Mesh(quadGeo, edgeMat), quadScene = new THREE.Scene(); quadScene.add(quad);
const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const RW = Math.round(PX * SS), RH = Math.round(PY * SS);
const RT = {
  c: new THREE.WebGLRenderTarget(RW, RH, { type: THREE.UnsignedByteType, ...lin }),
  n: new THREE.WebGLRenderTarget(RW, RH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }),
  e: new THREE.WebGLRenderTarget(RW, RH, { type: THREE.UnsignedByteType, ...lin }),
  a: new THREE.WebGLRenderTarget(PX, PY, { type: THREE.HalfFloatType, ...lin }),
};
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 3);
function pass(cam, wgt) {
  renderer.clippingPlanes = [CUT];
  U.uMode.value = 1; renderer.setRenderTarget(RT.n); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  U.uMode.value = 0; renderer.setRenderTarget(RT.c); renderer.setClearColor(0xffffff, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.clippingPlanes = [];
  quad.material = edgeMat; edgeMat.uniforms.tC.value = RT.c.texture; edgeMat.uniforms.tN.value = RT.n.texture; edgeMat.uniforms.px.value.set(1 / RW, 1 / RH);
  renderer.setRenderTarget(RT.e); renderer.clear(); renderer.render(quadScene, quadCam);
  quad.material = downMat; downMat.uniforms.tE.value = RT.e.texture; downMat.uniforms.px.value.set(1 / RW, 1 / RH); downMat.uniforms.w.value = wgt;
  renderer.setRenderTarget(RT.a); renderer.render(quadScene, quadCam);
}
const JOFF = [[-0.125, -0.375], [0.375, -0.125], [0.125, 0.375], [-0.375, 0.125], [0, 0], [0.25, 0.25], [-0.25, 0.25], [0.25, -0.25]];

// ---------- camera: one long take. Slow orbit over the section → lower and frontal, craning up with the lift → pull back with a slow orbit ----------
const DEG = Math.PI / 180;
const cam = new THREE.PerspectiveCamera(24, PX / PY, 1, 200);
// [az°, el°, dist, target y, frame offset (fraction of height; + moves the subject up)]
const CAM = track([[0, [38, 17, 43, 1.45, .035]], [4.4, [31, 15, 40.5, 1.5, .035]], [5.2, [29, 14, 40.5, 1.55, .035]],
  [7.0, [19, 10.5, 41, 2.3, .03]], [7.8, [18, 10.5, 41.5, 2.35, .03]], [DUR, [28, 15, 45, 2.2, .035]]]);
let OY = 0;
function camAt(t, jit) {
  const [az, el, d, ty, oy] = CAM(t);
  cam.position.set(d * Math.cos(el * DEG) * Math.sin(az * DEG), ty + d * Math.sin(el * DEG), d * Math.cos(el * DEG) * Math.cos(az * DEG));
  cam.lookAt(0, ty, 0); OY = oy;
  cam.setViewOffset(PX, PY, jit[0], oy * PY + jit[1], PX, PY); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return cam;
}

// ---------- the story, in the model ----------
const SWEEP = [0.1, 1.7];                    // the section plane travels from in front of the plot to its middle
const DOOR = new THREE.Vector3(HW / 2, 0, -.5);   // the flood enters the floor at the door (right side wall)
function settle(u) { if (u <= 0) return 0; if (u >= 1) return 1; return eio(Math.min(1, u / 0.78)) + Math.sin(Math.PI * seg(u, 0.62, 1)) * 0.025; }
function setScene(t) {
  const cz = lerp(2.75, 0, eio(seg(t, SWEEP[0], SWEEP[1])));
  CUT.constant = cz; U.uCutZ.value = cz;
  const wl = waterLevel(t); water.visible = wl > .02; water.scale.y = Math.max(.001, wl - .004); water.position.y = .004; U.uWL.value = Math.max(0, wl);
  U.uFlow.value = ss(seg(t, T.flow - .2, T.flow + .5)); U.uTime.value = t;
  const fy = floorY(t); house.position.y = fy - FLOOR_LOW;
  // the floor floods outward from the door once the water tops the sill, and drains back the same way as the house lifts
  const fill = seg(t, T.door, T.floodFull), drain = seg(t, T.turn, T.turn + .7);
  M.floor.uniforms.uO.value.set(DOOR.x, 0, DOOR.z); M.floor.uniforms.uR.value = wl > FLOOR_LOW ? -.05 + 5.2 * eo(fill) * (1 - eio(drain)) : -1;
  for (const { p, k } of posts) { const r = clamp(rowIn(k === 2 ? 0 : k === 0 ? 1 : 2, t), 0, 1.06), h = Math.max(.001, (fy - .44) * Math.min(1, r)); p.visible = r > .003; p.scale.y = h; }
  const sp = stairIn(t); stair.visible = sp > .003; stair.scale.set(1, Math.max(.001, Math.min(1.04, sp)) * (fy + .1) / 2.4, 1);
  return { cz, wl, fy };
}

// ---------- 2D: paper, labels, dimensions, statements, subtitles ----------
const bg = document.getElementById('bg').getContext('2d'), ov = document.getElementById('ov').getContext('2d');
for (const c of [bg.canvas, ov.canvas]) { c.width = PX; c.height = PY; }
function drawPaper() {
  bg.fillStyle = PAPER; bg.fillRect(0, 0, PX, PY);
  bg.strokeStyle = 'rgba(20,20,20,0.045)'; bg.lineWidth = 1;
  for (let x = 20; x <= PX; x += 40) { bg.beginPath(); bg.moveTo(x + .5, 0); bg.lineTo(x + .5, PY); bg.stroke(); }
  for (let y = 0; y <= PY; y += 40) { bg.beginPath(); bg.moveTo(0, y + .5); bg.lineTo(PX, y + .5); bg.stroke(); }
  bg.strokeStyle = 'rgba(20,20,20,0.16)';
  for (let x = 140; x < PX; x += 200) for (let y = 80; y < PY; y += 200) { bg.beginPath(); bg.moveTo(x - 6, y + .5); bg.lineTo(x + 7, y + .5); bg.moveTo(x + .5, y - 6); bg.lineTo(x + .5, y + 7); bg.stroke(); }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function proj(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * PX, (1 - p.y) / 2 * PY]; }
let CAPTURE = [];
function textW(text, font, spacing = 0) { ov.save(); ov.font = font; ov.letterSpacing = spacing + 'px'; const w = ov.measureText(text).width; ov.restore(); return w; }
// plotter text: traced left to right on entry, wiped left to right on exit
function wipeText(text, x, y, p, font, color, spacing = 0, out = 0, align = 'left') {
  if (p <= 0 || out >= 1) return 0;
  const w = textW(text, font, spacing), px = +(/(\d+(?:\.\d+)?)px/.exec(font) || [0, 20])[1];
  if (align === 'right') x -= w;
  if (out <= 0) CAPTURE.push({ id: text.replace(/\d/g, '0'), text: text.replace(/\d/g, '0'), x0: Math.round(x), y0: Math.round(y - px), x1: Math.round(x + w), y1: Math.round(y + px * .3) });
  const c = ov; c.save(); c.font = font; c.fillStyle = color; c.textBaseline = 'alphabetic'; c.letterSpacing = spacing + 'px';
  const x0 = x - 4 + (w + 8) * eio(out), x1 = x - 4 + (w + 8) * eo(p);
  c.beginPath(); c.rect(x0, y - 200, Math.max(0, x1 - x0), 260); c.clip(); c.fillText(text, x, y); c.restore(); return w;
}
function dot(x, y, col = INK, r = 4.5) { ov.beginPath(); ov.arc(x, y, r, 0, Math.PI * 2); ov.fillStyle = col; ov.fill(); }
function polyGrow(pts, p) {
  if (p <= 0) return;
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); tot += l; }
  let rem = tot * clamp(p); ov.beginPath(); ov.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length && rem > 0; i++) { const u = Math.min(1, rem / L[i - 1]); ov.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); rem -= L[i - 1]; }
  ov.stroke();
}
// a label hanging from a part: dot → leader → NAME (+1.4 tracking) → one mono spec line; the text column sits at a fixed x
function tag(t, [t0, t1], anchor, { lx, ly, name, spec, accent = false, right = false }) {
  const u = t - t0; if (u <= 0 || t >= t1 + .45) return;
  const out = seg(t, t1, t1 + .4), col = accent ? ACC : INK, nf = `600 32px ${SANS}`, nw = textW(name, nf, 1.4);
  const tx = right ? lx - nw : lx, knee = right ? [lx - nw - 16, ly - 10] : [lx + nw + 16, ly - 10];
  ov.save(); ov.strokeStyle = col; ov.lineWidth = 1.8;
  polyGrow([anchor, knee], seg(u, 0, .35) * (1 - out));
  if (seg(u, .05, .2) > 0 && out < 1) dot(anchor[0], anchor[1], col, 5 * back(seg(u, .02, .18), 2));
  ov.restore();
  wipeText(name, tx, ly, seg(u, .18, .5), nf, col, 1.4, out);
  if (spec) wipeText(spec, right ? lx : tx, ly + 38, seg(u, .3, .7), `500 23px ${MONO}`, GRAPH, 0, out, right ? 'right' : 'left');
}
// dimension line between two projected points, offset along its normal (px); grows from the middle, then arrowheads, then the number
function dimLine(a, b, off, text, p = 1, col = INK) {
  if (p <= 0) return;
  const c = ov; c.save();
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * off, ny = dx / L * off;
  const A = [a[0] + nx, a[1] + ny], B = [b[0] + nx, b[1] + ny];
  const q1 = seg(p, 0, .3), q2 = seg(p, .15, .8), q3 = seg(p, .6, 1);
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(a[0] + nx * .12, a[1] + ny * .12); c.lineTo(lerp(a[0] + nx * .12, A[0] + nx * .15, q1), lerp(a[1] + ny * .12, A[1] + ny * .15, q1));
  c.moveTo(b[0] + nx * .12, b[1] + ny * .12); c.lineTo(lerp(b[0] + nx * .12, B[0] + nx * .15, q1), lerp(b[1] + ny * .12, B[1] + ny * .15, q1)); c.stroke();
  const M0 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  c.lineWidth = 1.8; c.beginPath(); c.moveTo(lerp(M0[0], A[0], ss(q2)), lerp(M0[1], A[1], ss(q2))); c.lineTo(lerp(M0[0], B[0], ss(q2)), lerp(M0[1], B[1], ss(q2))); c.stroke();
  const ux = dx / L, uy = dy / L;
  if (q2 >= 1) for (const [P0, s] of [[A, 1], [B, -1]]) { c.beginPath(); c.moveTo(P0[0], P0[1]); c.lineTo(P0[0] + s * ux * 15 + uy * 5, P0[1] + s * uy * 15 - ux * 5); c.lineTo(P0[0] + s * ux * 15 - uy * 5, P0[1] + s * uy * 15 + ux * 5); c.closePath(); c.fill(); }
  if (q3 > 0 && text) {
    c.font = `500 30px ${MONO}`; const tw = c.measureText(text).width;
    c.translate(M0[0] + Math.sign(off) * (tw / 2 + 6) * (Math.abs(nx) > Math.abs(ny) ? 1 : 0), M0[1]);   // a vertical dimension keeps its number upright, beside the line on its outer side
    c.fillStyle = PAPER; c.fillRect(-tw / 2 - 8, -19, tw + 16, 38);
    c.globalAlpha = ss(q3); c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 2);
    if (p >= 1) { const m = c.getTransform(); CAPTURE.push({ id: 'dim ' + text, text, x0: Math.round(m.e - tw / 2), y0: Math.round(m.f - 18), x1: Math.round(m.e + tw / 2), y1: Math.round(m.f + 18) }); }
  }
  c.restore();
}
const fmt = v => v.toFixed(2).replace('.', ',');
const COLX = 72;   // the statement and label column: never moves
function overlay(t, st) {
  const { cz, wl, fy } = st;
  // —— the question (top left), rhymed by the answer at the end
  {
    const q0 = .2, q1 = 4.55, f = `600 62px ${SANS}`, out = seg(t, q1, q1 + .45);
    wipeText('KENAPA RUMAH', COLX, 300, seg(t, q0, q0 + .45), f, INK, .5, out);
    wipeText('PANGGUNG', COLX, 374, seg(t, q0 + .2, q0 + .6), f, INK, .5, out);
    const w = textW('TAHAN ', f, .5);
    wipeText('TAHAN ', COLX, 448, seg(t, q0 + .4, q0 + .75), f, INK, .5, out);
    wipeText('BANJIR?', COLX + w, 448, seg(t, q0 + .55, q0 + .95), f, ACC, .5, out);
  }
  {
    const a0 = T.labelWater + .1, f = `600 62px ${SANS}`;
    wipeText('LANTAI 1 m', COLX, 300, seg(t, a0, a0 + .45), f, INK, .5);
    const w = textW('DI ATAS ', f, .5);
    wipeText('DI ATAS ', COLX, 374, seg(t, a0 + .25, a0 + .6), f, INK, .5);
    wipeText('AIR', COLX + w, 374, seg(t, a0 + .45, a0 + .8), f, ACC, .5);
  }
  // —— the section plane, while it travels: a dashed outline and its name
  const sw = seg(t, SWEEP[0], SWEEP[1]);
  if (sw > 0 && sw < 1) {
    const al = Math.min(1, sw * 8, (1 - sw) * 8), cs = [[-PW / 2 - .2, -.95], [-PW / 2 - .2, 4.6], [PW / 2 + .2, 4.6], [PW / 2 + .2, -.95]].map(([x, y]) => proj(V(x, y, cz)));
    ov.save(); ov.globalAlpha = al; ov.strokeStyle = '#8f8e8a'; ov.lineWidth = 1.4; ov.setLineDash([8, 6]);
    ov.beginPath(); cs.forEach((p, i) => i ? ov.lineTo(p[0], p[1]) : ov.moveTo(p[0], p[1])); ov.closePath(); ov.stroke(); ov.setLineDash([]);
    ov.font = `500 20px ${MONO}`; ov.fillStyle = FAINT; ov.letterSpacing = '3px'; ov.fillText('POTONGAN A–A', cs[2][0] - 190, cs[2][1] - 12); ov.restore();
  }
  // —— labels while their part is the subject
  tag(t, [.6, 3.3], proj(V(3.4, Math.max(.05, wl), cz - .02)), { lx: PX - COLX, ly: 1352, name: 'AIR BANJIR', spec: `TINGGI ${fmt(Math.max(0, wl))} m`, accent: true, right: true });
  tag(t, [3.3, 5.75], proj(V(-.4, FLOOR_LOW + .02, -.4)), { lx: COLX, ly: 1352, name: 'LANTAI', spec: 'TERENDAM', accent: true });
  tag(t, [5.5, 8.0], proj(V(1.75, Math.max(.3, (fy - .44) * .45), 0)), { lx: PX - COLX, ly: 1352, name: 'TIANG', spec: '9 × Ø 0,22 m', accent: false, right: true });
  // —— lift: dashed assembly guides growing from the floor corners to the ground while the house rises
  const gp = seg(t, T.turn - .05, T.turn + .35) * (1 - seg(t, T.land, T.land + .4));
  if (gp > 0) {
    ov.save(); ov.strokeStyle = '#8f8e8a'; ov.lineWidth = 1.4; ov.setLineDash([8, 6]);
    for (const [x, z] of [[-HW / 2 - .15, -HD / 2 - .15], [HW / 2 + .15, -HD / 2 - .15], [-HW / 2 - .15, 0], [HW / 2 + .15, 0]]) {
      const a = proj(V(x, fy - .14, z)), b = proj(V(x, 0, z)); ov.beginPath(); ov.moveTo(a[0], a[1]); ov.lineTo(lerp(a[0], b[0], eo(gp)), lerp(a[1], b[1], eo(gp))); ov.stroke();
    }
    ov.restore();
  }
  // —— the path, after the lift: the accent runs under the floor, left to right, between the posts
  const fl = seg(t, T.flow - .2, T.flow + .6);
  if (fl > 0) {
    const y = .52, xs = -PW / 2 + .1, xe = PW / 2 - .1, head = lerp(xs, xe, eo(seg(t, T.flow - .2, T.flow + 1.0)));
    ov.save(); ov.strokeStyle = ACC; ov.fillStyle = ACC; ov.lineWidth = 4; ov.lineCap = 'round';
    const N = 40, pts = []; for (let i = 0; i <= N; i++) { const x = lerp(xs, head, i / N); pts.push(proj(V(x, y + .04 * Math.sin(x * 2.2 - t * 3), cz))); }
    ov.setLineDash([22, 14]); ov.lineDashOffset = -t * 90; ov.beginPath(); pts.forEach((p, i) => i ? ov.lineTo(p[0], p[1]) : ov.moveTo(p[0], p[1])); ov.stroke(); ov.setLineDash([]);
    const e = pts[N], e0 = pts[N - 2], ang = Math.atan2(e[1] - e0[1], e[0] - e0[0]);
    ov.translate(e[0], e[1]); ov.rotate(ang); ov.beginPath(); ov.moveTo(10, 0); ov.lineTo(-14, 11); ov.lineTo(-14, -11); ov.closePath(); ov.fill();
    ov.restore();
  }
  // —— measured in the model: water 1 m and floor 2 m, side by side on the section plane left of the house
  const dx = -PW / 2 + .9;
  dimLine(proj(V(dx, 0, cz)), proj(V(dx, Math.max(.01, wl), cz)), -26, '1,0 m', seg(t, T.labelWater, T.labelWater + .6), ACC);
  dimLine(proj(V(-HW / 2 - .15, 0, cz)), proj(V(-HW / 2 - .15, fy, cz)), -26, '2,0 m', seg(t, T.labelFloor, T.labelFloor + .6), INK);
  if (t > T.labelFloor) {   // extension of the floor level out to the 2 m dimension: a fine dashed graphite rule
    const p = seg(t, T.labelFloor, T.labelFloor + .4), a = proj(V(-HW / 2 - .15, fy, cz)), b = proj(V(-HW / 2 - .55, fy, cz));
    ov.save(); ov.strokeStyle = GRAPH; ov.lineWidth = 1; ov.setLineDash([5, 4]); ov.beginPath(); ov.moveTo(a[0], a[1]); ov.lineTo(lerp(a[0], b[0], p), lerp(a[1], b[1], p)); ov.stroke(); ov.restore();
  }
  subtitles(t);
}
const SUB_Y = PY - 470;
function subtitles(t) {
  const L = subAt(t); if (!L) return;
  const a = Math.min(1, (t - L.cue[0]) / .12, (L.cue[1] - t) / .12), f = `600 40px ${SANS}`;
  let lines = [L.text]; if (textW(L.text, f, .3) > PX - 2 * COLX - 40) { const w = L.text.split(' '), k = Math.ceil(w.length / 2); lines = [w.slice(0, k).join(' '), w.slice(k).join(' ')]; }
  const wmax = Math.max(...lines.map(s => textW(s, f, .3))), h = 30 + lines.length * 52;
  ov.save(); ov.globalAlpha = clamp(a);
  ov.fillStyle = 'rgba(246,245,240,0.9)'; ov.fillRect(COLX - 24, SUB_Y, wmax + 48, h);
  ov.fillStyle = INK; ov.fillRect(COLX - 24, SUB_Y, 4, h);
  ov.font = f; ov.letterSpacing = '.3px'; ov.fillStyle = INK; lines.forEach((s, i) => ov.fillText(s, COLX, SUB_Y + 54 + i * 52));
  ov.restore();
}

// ---------- render(t) ----------
function render(t) {
  CAPTURE = [];
  const st = setScene(t);
  renderer.setRenderTarget(RT.a); renderer.setClearColor(0x000000, 0); renderer.clear();
  for (let k = 0; k < JIT; k++) pass(camAt(t, JIT > 1 ? JOFF[k % JOFF.length] : [0, 0]), 1 / JIT);
  camAt(t, [0, 0]);
  quad.material = copyMat; copyMat.uniforms.tA.value = RT.a.texture;
  renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(quadScene, quadCam);
  ov.clearRect(0, 0, PX, PY); overlay(t, st);
}

const EV = [];
LINES.forEach(L => EV.push({ t: L.t, type: 'voice', id: L.id }));
EV.push({ t: SWEEP[0], type: 'sweep', dur: SWEEP[1] - SWEEP[0] }, { t: .2, type: 'write' }, { t: T.waterStart, type: 'water_in' },
  { t: .6, type: 'write' }, { t: T.door, type: 'flood', dur: T.floodFull - T.door }, { t: 3.3, type: 'write' }, { t: 5.5, type: 'write' }, { t: T.hush, type: 'hush' },
  { t: T.turn, type: 'drain' }, { t: T.turn, type: 'lift' }, ...T.rows.map((t, k) => ({ t, type: 'click', k })), { t: T.stair, type: 'click', k: 3 },
  { t: T.land, type: 'seat' }, { t: T.flow - .2, type: 'path' }, { t: T.labelWater, type: 'dim' }, { t: T.labelWater + .1, type: 'write' },
  { t: T.labelFloor, type: 'dim' }, { t: T.dry, type: 'dry' }, { t: T.resolve, type: 'resolve' });
window.render = render; window.DUR = DUR; window.EV = EV.sort((a, b) => a.t - b.t);
window.TEXTS = () => CAPTURE.slice();
drawPaper();
await document.fonts.load(`600 62px ${SANS}`); await document.fonts.load(`500 23px ${MONO}`);
render(+(Q.get('t') ?? 0));
window.READY = true;

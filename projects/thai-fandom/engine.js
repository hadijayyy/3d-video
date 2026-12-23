// Vinyl-toy engine (from the vinyl-toy-3d-video skill), extended here: many characters per shot, talking mouth,
// per-shot light, word-synced captions. Studio, character rig, type layers, props. Everything is a pure function of time t,
// so any frame can be drawn on its own. Shots live in the project's shots.js.
import * as THREE from 'three';
import * as project from 'project-shots';
import CHARS from 'project-chars';
import WORDS from 'project-words';
import MOUTH from 'project-mouth';

const V3 = THREE.Vector3, { meta, shots } = project;
const W = meta.width || 1080, H = meta.height || 1920, FPS = meta.fps || 30;
// ---------- time helpers
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pr = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
export const io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, out = k => 1 - Math.pow(1 - k, 3), sm = k => k * k * (3 - 2 * k);
export const back = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2) };
export const mv = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const hit = (t, at, f = 24, d = 9) => t > at ? Math.exp(-(t - at) * d) * Math.cos((t - at) * f) : 0;   // damped wobble after an impact
export const bump = (t, a, b, e = .13) => sm(pr(t, a, a + e)) * (1 - sm(pr(t, b - e, b)));                        // 0 -> 1 -> 0 between a and b

// ---------- renderer + studio
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setSize(W, H); R.setPixelRatio(1); document.body.style.margin = 0; document.body.append(R.domElement);
R.toneMapping = THREE.NeutralToneMapping;           // keeps saturated backdrops saturated
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(meta.fov || 28, W / H, .1, 80); S.add(cam);
{ // softbox room: gives leather and vinyl something to reflect
  const e = new THREE.Scene(), bx = (w, h, p, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: 2 })); m.position.set(...p); m.lookAt(0, 1, 0); e.add(m) };
  e.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.34, .34, .34), side: 1 })));
  bx(5, 9, [-9, 5, 5], 9); bx(3, 10, [10, 4, 1], 7); bx(8, 3, [0, 12, 2], 7); bx(2, 9, [6, 4, -9], 8); bx(2, 9, [-7, 4, -9], 6);
  S.environment = new THREE.PMREMGenerator(R).fromScene(e, .02).texture; S.environmentIntensity = .55;
}
const key = new THREE.DirectionalLight('#fff3e2', 2.5); key.position.set(-5, 9, 8); key.target.position.set(0, 2, 0); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, near: 1, far: 32 }); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .02;
const rim = new THREE.DirectionalLight('#fff', 2.2), rim2 = new THREE.DirectionalLight('#fff', 1.3); rim.position.set(6, 5, -7); rim2.position.set(-7, 4, -6); S.add(key, key.target, rim, rim2);
// one-colour cyclorama; it writes no depth so the back type layer can sit between it and the toy
const cy = []; for (let i = 0; i <= 40; i++) { const k = i / 40, a = (k - .4) / .3 * Math.PI / 2; cy.push(k < .4 ? [0, 20 - k / .4 * 24] : k < .7 ? [6 - 6 * Math.cos(a), -4 - 6 * Math.sin(a)] : [6 + (k - .7) / .3 * 24, -10]) }
const cg = new THREE.PlaneGeometry(80, 1, 1, 40); for (let i = 0; i <= 40; i++) for (let j = 0; j < 2; j++) cg.attributes.position.setXYZ(i * 2 + j, j ? 40 : -40, cy[i][0], cy[i][1]); cg.computeVertexNormals();
const bgM = new THREE.MeshLambertMaterial({ side: 2, depthWrite: false }), bg = new THREE.Mesh(cg, bgM); bg.receiveShadow = true; bg.renderOrder = -10; S.add(bg);
let aoT; { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.5, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  aoT = new THREE.CanvasTexture(c) }
export const contact = (w, d, p = S, o = .9) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: aoT, transparent: true, depthWrite: false, opacity: o })); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.renderOrder = -4; p.add(m); return m };   // soft contact shadow

// ---------- type: two full-frame 2D canvases, one behind the toy and one in front. Units are output pixels.
const FONT = 'Archivo Black';
const layer = front => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, depthTest: !front })); m.renderOrder = front ? 50 : -5; m.frustumCulled = false; cam.add(m); return { x, t, m } };
const Lb = layer(false), Lf = layer(true);
const fit = (l, z) => { const h = 2 * z * Math.tan(cam.fov * Math.PI / 360); l.m.position.set(0, 0, -z); l.m.scale.set(h * W / H, h, 1) };
const stamp = (x, s, px, y, fs, col, k, font = FONT, wt = 400, a = 1) => { if (k <= 0) return; const e = back(k); x.save(); x.font = `${wt} ${fs}px "${font}"`; x.fillStyle = col; x.globalAlpha = a; x.textAlign = 'center'; x.translate(px, y); x.scale(mix(1.25, 1, e), mix(.2, 1, e)); x.fillText(s, 0, 0); x.restore() };
const width = (x, s, font = FONT) => { x.font = `400 200px "${font}"`; return x.measureText(s).width / 200 };
export const type = {
  // one big word stretched to `w` pixels wide; layer 'back' tucks it behind the toy
  word(s, y, w, col, k = 1, where = 'back') { const x = (where == 'back' ? Lb : Lf).x; stamp(x, s, W / 2, y, w / width(x, s), col, k) },
  // a line whose parts stamp in one after another: [['THE', t1], ['GLASSES', t2]]
  line(parts, y, col, t, { max = 150, w = 820, where = 'front' } = {}) { const x = (where == 'back' ? Lb : Lf).x, full = width(x, parts.map(p => p[0]).join(' ')), fs = Math.min(max, w / full), sp = width(x, ' ') * fs; let px = (W - full * fs) / 2;
    for (const [s, at] of parts) { const ww = width(x, s) * fs; stamp(x, s, px + ww / 2, y, fs, col, pr(t, at, at + .25)); px += ww + sp } },
  small(s, y, size, col, a = 1) { stamp(Lf.x, s, W / 2, y, size, col, a > 0 ? 1 : 0, 'Inter', 600, a) },
};

// ---------- materials + small modelling helpers for props
export const mat = (color, roughness = .45, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const metal = (color, roughness = .25) => mat(color, roughness, { metalness: 1, envMapIntensity: 1.7 });
export const add = (g, m, p = S, sh = true) => { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = sh; p.add(q); return q };
export const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s };
export const slab = (w, h, d, r = .04) => { const g = new THREE.ExtrudeGeometry(rr(w / 2, d / 2, r), { depth: h, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 3, curveSegments: 10 }); g.rotateX(-Math.PI / 2); return g };
export const lathe = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 56);
export const tube = (pts, r, n = 30) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 12);
const PROPS = [];
export const group = () => { const g = new THREE.Group(); S.add(g); PROPS.push(g); return g };   // hidden at the start of every frame: set visible=true in the shots that use it
export const orbit = (list, t, t0, { r = 2.05, spin = .55, scale = .34, heights = [1.0, 2.7, .55, 1.9, 3.5] } = {}) => list.forEach((o, i) => {   // props fly in and circle the toy; high ones stay behind so they never cross the face
  const n = list.length, k = pr(t, t0 + i * .035, t0 + .5 + i * .035), h = heights[i % heights.length], hi = h > 1.5; o.visible = k > 0;
  const a = i / n * Math.PI * 2 + (t - t0) * spin - (1 - out(k)) * 1.5, q = mix(1.5, r + .25 * (i % 3 == 0), out(k));
  o.position.set(Math.cos(a) * q, mix(.3, h + .12 * Math.sin(t * 2.5 + i), out(k)), Math.sin(a) * q * (hi ? .7 : 1) - (hi ? 1.9 : -.5) * out(k)); o.rotation.set(.6 + t * .7 + i, t * .9 + i * 2, .4 * i); o.scale.setScalar(scale * back(k)) });
export { THREE };

// ---------- arm poses: [wrist, elbow pole, finger direction, palm normal]; x is outward on either side
export const ARM = {
  rest: [[.98, 1.20, .16], [.6, 0, -1], [.02, -1, .10], [-1, 0, .15]],
  offer: [[1.22, 1.95, .98], [.7, -1, -.4], [.35, .12, 1], [0, 1, -.05]],      // palm up, held out: good for a floating prop
  wide: [[1.62, 2.12, .72], [.3, -1, -.5], [.8, .35, .6], [-.15, .9, .45]],    // keynote gesture
  hold: [[1.02, 2.12, .98], [.8, -1, -.2], [-.1, .1, 1], [-1, 0, 0]],         // fist forward, thumb up: grips a stick
  cheer: [[1.34, 3.12, .62], [.8, -1, -.2], [0, .25, 1], [-1, 0, 0]],         // stick held high
  point: [[.62, 2.42, 1.2], [.9, -.8, 0], [-.12, .02, 1], [0, -1, 0]],
  chin: [[.42, 2.72, 1.02], [.8, -1, .1], [-.35, 1, -.05], [0, .1, -1]],
  push: [[.72, 2.3, 1.15], [.9, -.6, 0], [0, 1, .15], [0, 0, 1]],
  tray: [[.95, 2.0, .95], [.8, -1, -.3], [-.35, .05, 1], [0, 1, 0]],
  up: [[1.25, 3.25, .4], [.9, -1, -.3], [.1, 1, .1], [-.2, 0, 1]],
  wave: [[1.42, 2.95, .55], [.6, -1, -.3], [.12, 1, .05], [0, 0, 1]],
  hips: [[.80, 1.42, .30], [1, .1, -.5], [-.7, -.5, .5], [-.3, -.4, -.9]],
};
export const armMix = (A, B, k) => A.map((v, i) => mv(v, B[i], k));

const DATA = {}, TOYS = [];
export const HOST = { x: 0 };
// build one character; `o` recolours it: { top, pants, shoes, cord }
export function makeToy(name, o = {}, parent = S) {
  const { J, B } = DATA[name];
  const C = { ...J.character, pants: o.pants || J.character.pants, shoes: o.shoes || J.character.shoes }, face = C.face || {}, topC = { ...C.top, color: o.top || C.top.color, cord: o.cord || C.top.cord }, gC = C.glasses || { type: 'none' };
  DATA[name].g ||= {}; const geo = n => DATA[name].g[n] ||= (() => { const m = J[n], g = new THREE.BufferGeometry(), f = k => new THREE.BufferAttribute(new Float32Array(B, ...m[k]), 3); g.setAttribute('position', f('p')); g.setAttribute('normal', f('n')); if (m.c) g.setAttribute('color', f('c')); g.setIndex(new THREE.BufferAttribute(new Uint32Array(B, ...m.i), 1)); return g })();
  const skinP = mat(C.skin, .48), topM = mat(topC.color, topC.roughness ?? .7, { envMapIntensity: (topC.roughness ?? .7) < .5 ? 1.5 : 1 }), steel = metal('#d5d8dc');
  const root = new THREE.Group(), lower = new THREE.Group(), upper = new THREE.Group(), torso = new THREE.Group(), headDrop = new THREE.Group(), headG = new THREE.Group(), headIn = new THREE.Group(), hair = new THREE.Group(), gl = new THREE.Group();
  parent.add(root); root.add(lower, upper); const ao = contact(3.1, 2.5, root); ao.position.z = .12; upper.add(torso, headDrop); headDrop.add(headG); headG.add(headIn); headIn.position.y = .93; headIn.add(hair, gl);
  add(geo('legs'), mat(C.pants, .85), lower); add(geo('shoes'), mat(C.shoes, .28), lower); add(geo('soles'), mat(C.soles, .7), lower);
  add(geo('top'), topM, torso); add(geo('neck'), skinP, torso); if (J.inner) add(geo('inner'), mat(topC.inner || '#2c2e33', .95), torso);
  // zip + pockets
  const pull = new THREE.Group(); torso.add(pull); let zipAt = null;
  if (J.zip) { const n = J.zip.length, im = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .013, .03), steel, n * 2), d = new THREE.Object3D();
    J.zip.forEach(([x, y, z], i) => [1, -1].forEach((s, k) => { d.position.set(s * (x + (x < .01 ? .012 : 0)), y + (k ? .006 : 0), z); d.rotation.set(0, s * x * .9, 0); d.updateMatrix(); im.setMatrixAt(i * 2 + k, d.matrix) })); torso.add(im); im.castShadow = true;
    add(new THREE.BoxGeometry(.055, .07, .045), steel, pull); const p = add(new THREE.CapsuleGeometry(.026, .11, 4, 10), steel, pull); p.position.set(0, -.11, .03); p.rotation.x = .12;
    zipAt = k => { const z = J.zip, f = cl(k) * (n - 1), i = Math.min(n - 2, f | 0); return mv(z[i], z[i + 1], f - i) };
    [1, -1].forEach(s => add(tube(J.pockets.map(([x, y, z]) => [s * x, y, z]), .013, 12), steel, torso)) }
  const chestZ = y => { const c = J.chest, f = cl((y - c[0][0]) / (c[c.length - 1][0] - c[0][0])) * (c.length - 1), i = Math.min(c.length - 2, f | 0); return mix(c[i][1], c[i + 1][1], f - i) };
  if (topC.type == 'hoodie') [1, -1].forEach(s => { const m = mat(topC.cord || '#fff6e2', .7), q = [[2.60, .13], [2.48, .15], [2.34, .15], [2.20, .16]].map(([y, x]) => [s * x, y, chestZ(y) + .03]); add(tube(q, .021, 16), m, torso); const e = add(new THREE.CapsuleGeometry(.028, .05, 4, 10), m, torso); e.position.set(...q[3]) });
  // face
  add(geo('head'), mat('#fff', .48, { vertexColors: true }), headIn); if (J.hair) add(geo('hair'), mat('#fff', .5, { vertexColors: true }), hair);
  const mouth = new THREE.Group(), MY = -.47; mouth.position.y = MY; headIn.add(mouth); add(geo('lip'), mat(face.lip || '#7d3a2c', .5, { side: 2 }), mouth, false).position.y = -MY; if (J.teeth) add(geo('teeth'), mat('#fffaf0', .3, { side: 2 }), mouth, false).position.y = -MY;
  const browM = mat(face.browColor || '#3a2a20', .7), brows = [1, -1].map(s => { const b = add(geo('brow'), browM, headIn); b.scale.x = s; return b });
  const eyes = [1, -1].map(s => { const g = new THREE.Group(), o = new THREE.Group(); g.position.set(s * .35, .02, J.eyez - .012); g.rotation.y = s * .3; headIn.add(g); g.add(o);
    const e = add(new THREE.SphereGeometry(1, 32, 24), mat(face.eyes || '#17100d', .12), o, false), es = face.eyeSize || 1; e.scale.set(.078 * es, .098 * es, .05);
    add(new THREE.SphereGeometry(.026, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false }), o, false).position.set(-.028, .045, .045);
    return { o, lid: add(tube([[-.11, -.01, 0], [-.05, .025, .03], [.05, .025, .03], [.11, -.01, 0]], .016, 16), mat('#4a2a1c', .6), g, false) } });
  // glasses
  const glints = [];
  if (gC.type && gC.type != 'none') { const round = gC.type == 'round', fm = round ? metal(gC.color, .28) : mat(gC.color, .18, { envMapIntensity: 1.6 }), ring = (a, b, c, r) => round ? new THREE.Shape().absellipse(0, 0, r, r, 0, Math.PI * 2) : rr(a, b, c);
    [1, -1].forEach(s => { const g = new THREE.Group(); g.position.set(s * .365, 0, 1.055); g.rotation.y = s * .20; gl.add(g);
      const o = ring(.292, .205, .10, .262); o.holes.push(ring(.266, .179, .08, .236)); add(new THREE.ExtrudeGeometry(o, { depth: .035, bevelEnabled: true, bevelSize: .009, bevelThickness: .009, bevelSegments: 3, curveSegments: round ? 40 : 10 }), fm, g).position.z = -.02;
      const lens = new THREE.Mesh(new THREE.ShapeGeometry(ring(.272, .185, .08, .24), 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { g: { value: -2 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 p;uniform float g;void main(){float d=p.x+p.y*.55-g;float a=smoothstep(.055,.045,abs(d))+.8*smoothstep(.018,.01,abs(d+.095));float s=.10*smoothstep(-.1,.17,p.y);gl_FragColor=vec4(vec3(1.),clamp(a*.85+s,0.,1.));}' })); lens.renderOrder = 5; g.add(lens); glints.push(lens.material.uniforms.g);
      add(tube([[s * (round ? .615 : .645), .09, .99], [s * .86, .10, .82], [s * .985, .10, .45], [s, .10, .12]], .019), fm, gl) });
    add(tube([[-(round ? .115 : .085), .04, 1.105], [0, .075, 1.13], [round ? .115 : .085, .04, 1.105]], .018, 12), fm, gl) }
  // arms: tubes re-solved every frame from a wrist target, so sleeves bend smoothly
  const NS = 44, NR = 22, hg = geo('hand'), short = topC.sleeve == 'short', fat = topC.type == 'hoodie' ? 1.1 : 1, cTop = new THREE.Color(topC.color), cSkin = new THREE.Color(C.skin);
  const armM = topM.clone(); armM.side = 2; if (short) { armM.color.set('#fff'); armM.vertexColors = true; armM.roughness = .55 }
  const arms = [1, -1].map(s => { const g = new THREE.BufferGeometry(), n = (NS + 1) * (NR + 1), id = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    if (short) { const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) (i / (NR + 1) | 0) / NS < .45 ? cTop.toArray(c, i * 3) : cSkin.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)) }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; id.push(a, a + 1, b, b, a + 1, b + 1) } g.setIndex(id);
    const m = add(g, armM, torso); m.frustumCulled = false; const h = new THREE.Group(); torso.add(h); add(hg, skinP, h).scale.set(s > 0 ? -1.12 : 1.12, 1.12, 1.12);
    const cuff = add(new THREE.TorusGeometry(.172 * fat, .032 * fat, 10, 28), topM, torso); cuff.visible = !short; return { s, m, h, cuff } });
  const T = new V3, N = new V3, Bn = new V3, O = new V3, v = new V3;
  function solve(a, [wr, pole, fing, palm]) { const s = a.s, A = new V3(s * .66 * (C.build || 1), 2.35, 0), E0 = new V3(s * wr[0], wr[1], wr[2]), l1 = .68, l2 = .66, d = E0.clone().sub(A); let Ln = d.length(); if (Ln > l1 + l2 - .02) { d.multiplyScalar((l1 + l2 - .02) / Ln); Ln = l1 + l2 - .02; E0.copy(A).add(d) }
    const u = d.clone().normalize(), x = (l1 * l1 - l2 * l2 + Ln * Ln) / (2 * Ln), hh = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = new V3(s * pole[0], pole[1], pole[2]); p.addScaledVector(u, -p.dot(u)).normalize();
    const E = A.clone().addScaledVector(u, x).addScaledVector(p, hh), cv = new THREE.CatmullRomCurve3([A, A.clone().lerp(E, .55), E.clone().lerp(A.clone().lerp(E0, .5), .12), E.clone().lerp(E0, .5), E0], false, 'centripetal');
    const P = a.m.geometry.attributes.position, ref = new V3(0, 0, 1);
    for (let i = 0; i <= NS; i++) { const k = i / NS; cv.getPoint(k, O); cv.getTangent(k, T); N.copy(ref).addScaledVector(T, -ref.dot(T)).normalize(); ref.copy(N); Bn.crossVectors(T, N);
      let r = short && k >= .45 ? mix(.155, .115, (k - .45) / .55) : mix(.285, .185, Math.pow(k, .8)) * fat; if (k < .12) r *= Math.sqrt(1 - Math.pow(1 - k / .12, 2)) * .75 + .25;
      const fold = short && k >= .45 ? 0 : 1, el = Math.exp(-Math.pow((k - .5) / .13, 2)), cf = Math.exp(-Math.pow((k - .93) / .1, 2));
      for (let j = 0; j <= NR; j++) { const q = j / NR * Math.PI * 2, w = r + fold * ((.016 * el + .012 * cf) * Math.sin(k * 62 + 1.6 * Math.sin(q + s)) + .008 * Math.sin(k * 17 + 2 * q)); v.copy(O).addScaledVector(N, Math.cos(q) * w).addScaledVector(Bn, Math.sin(q) * w); P.setXYZ(i * (NR + 1) + j, v.x, v.y, v.z) } }
    P.needsUpdate = true; a.m.geometry.computeVertexNormals(); const n = a.m.geometry.attributes.normal; for (let i = 0; i <= NS; i++) { const p0 = i * (NR + 1), p1 = p0 + NR; v.set(n.getX(p0) + n.getX(p1), n.getY(p0) + n.getY(p1), n.getZ(p0) + n.getZ(p1)).normalize(); n.setXYZ(p0, v.x, v.y, v.z); n.setXYZ(p1, v.x, v.y, v.z) }
    cv.getTangent(1, T); a.cuff.position.copy(E0).addScaledVector(T, -.02); a.cuff.quaternion.setFromUnitVectors(new V3(0, 0, 1), T);
    const f = new V3(s * fing[0], fing[1], fing[2]).normalize(), pn = new V3(s * palm[0], palm[1], palm[2]); pn.addScaledVector(f, -pn.dot(f)).normalize();
    a.h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3().crossVectors(f, pn), f, pn)); a.h.position.copy(E0).addScaledVector(f, .05) }

  // ---------- the toy, as shots see it. Fields are reset to these defaults on every frame.
  const parts = { legs: [lower, 0], body: [torso, 0], head: [headDrop, 2.95], hair: [hair, 0], glasses: [gl, 0] };
  const toy = { root, name, headBone: headIn, torsoBone: torso, handL: arms[0].h, handR: arms[1].h,
    reset() { Object.assign(this, { show: false, pos: [0, 0, 0], scale: 1, roll: 0, pitch: 0, talk: null, yaw: 0, head: [0, 0, 0], brow: 0, live: 1, zip: .36, armL: ARM.rest, armR: ARM.rest, glint: null, shut: false, contact: 1 }); for (const k in parts) { const [g, y] = parts[k]; g.visible = true; g.position.y = y; g.scale.set(1, 1, 1) } upper.position.y = 0 },
    // parts fall in and squash on landing: assemble(t, {legs:.27, body:.5, head:1, hair:1.5, glasses:1.75})
    assemble(t, land) { const y0 = { legs: 4.6, body: 8, head: 7, hair: 5, glasses: 4 }; for (const k in land) { const [g, base] = parts[k], at = land[k], tl = k == 'glasses' ? .25 : .34, q = (t - at) / tl; if (t < at) { const u = 1 + cl(q, -1, 0); g.position.y = base + y0[k] * (1 - u * u); g.scale.set(.96, 1.07, .96); g.visible = q > -1 } else { const s = Math.exp(-8 * (t - at)) * Math.cos(21 * (t - at)) * .15; g.scale.set(1 + s * .7, 1 - s, 1 + s * .7) } }
      upper.position.y = -.10 * hit(t, land.body) - .14 * hit(t, land.head) - .05 * hit(t, land.hair ?? 99); lower.scale.y -= .05 * hit(t, land.body) + .06 * hit(t, land.head); this.contact = pr(t, land.legs - .17, land.legs); return Object.values(land).reduce((m, l) => m + hit(t, l), 0) },   // returns camera shake
  };
  const ph = o.phase ?? TOYS.length * .37, blinks = [...Array(60)].map((_, i) => .7 + ph + i * 2.35 + .5 * Math.sin(i * 7.1 + ph * 9));
  toy.update = t => {
    root.visible = toy.show; if (!toy.show) return; const L1 = toy.live, tt = t + ph, sway = Math.sin(tt * Math.PI), breath = Math.sin(tt * Math.PI * 2);
    root.position.set(...toy.pos); root.scale.setScalar(toy.scale); root.rotation.set(toy.pitch, toy.yaw, toy.roll, 'YXZ'); if (toy.talk != null) { const q = mix(.28, 1.12, toy.talk); mouth.scale.set(mix(.8, 1, toy.talk), q, 1); mouth.position.z = .012 * (1.1 - q) } else { mouth.scale.set(1, 1, 1); mouth.position.z = 0 } headG.rotation.set(...toy.head, 'YXZ'); headG.position.y = .012 * breath * L1; torso.scale.x *= 1 + .006 * breath; torso.rotation.y = .03 * sway * L1; ao.material.opacity = .9 * toy.contact; ao.visible = toy.contact > .01;
    const blink = blinks.reduce((m, q) => Math.max(m, 1 - cl(Math.abs(t - q) / .085)), 0), open = toy.shut ? 0 : 1 - sm(blink);
    eyes.forEach(e => { e.o.visible = open > .12; e.o.scale.set(1, Math.max(.1, open), 1); e.lid.visible = open <= .12 }); brows.forEach(q => q.position.set(0, toy.brow, -.25 * toy.brow));
    glints.forEach((g, j) => g.value = toy.glint ? mix(-.55, .75, pr(t, toy.glint + (j ? 0 : .08), toy.glint + .5)) : -2); if (toy.glint && (t < toy.glint || t > toy.glint + .5)) glints.forEach(g => g.value = -2);
    const swing = (a, s) => a === ARM.rest ? [[a[0][0], a[0][1], a[0][2] + s * .1 * sway * L1], ...a.slice(1)] : a; solve(arms[0], swing(toy.armL, 1)); solve(arms[1], swing(toy.armR, -1));
    if (zipAt) { const z = zipAt(toy.zip); pull.position.set(0, z[1], z[2] + .03) }
  };
  toy.reset(); TOYS.push(toy); return toy;
}

// ---------- captions: three words at a time from the aligned script; the spoken word pops, keywords turn yellow
const CH = []; { let c = []; WORDS.forEach((w, i) => { c.push(w); const n = WORDS[i + 1]; if (!n || n.beat != w.beat || c.length >= 3 || /[,.?!]$/.test(w.w) || (c.map(q => q.w).join(' ') + ' ' + n.w).length > 21) { CH.push(c); c = [] } });
  for (let i = CH.length - 1; i > 0; i--) if (CH[i].length == 1 && CH[i][0].w.length < 9 && CH[i - 1].map(q => q.w).join(' ').length + CH[i][0].w.length < 21 && CH[i - 1][0].beat == CH[i][0].beat && !/[.?!]$/.test(CH[i - 1].at(-1).w)) { CH[i - 1].push(...CH[i]); CH.splice(i, 1) } }
function captions(t, y) {
  let i = CH.findIndex((c, i) => t >= c[0].s - .05 && t < (CH[i + 1] ? Math.min(CH[i + 1][0].s - .05, c.at(-1).e + .7) : c.at(-1).e + .6)); if (i < 0) return;
  const c = CH[i], x = Lf.x, k = pr(t, c[0].s - .05, c[0].s + .1); x.save(); x.textAlign = 'left'; x.lineJoin = 'round'; let fs = 78; x.font = `800 ${fs}px Kanit`; const gap = 20, W0 = () => c.reduce((m, w) => m + x.measureText(w.w).width, 0) + gap * (c.length - 1); let tw = W0(); if (tw > 900) { fs *= 900 / tw; x.font = `800 ${fs}px Kanit`; tw = W0() }
  x.translate(W / 2, y); x.scale(mix(.86, 1, back(k)), mix(.86, 1, back(k))); let px = -tw / 2;
  for (const w of c) { const ww = x.measureText(w.w).width, on = t >= w.s - .03, p = on ? 1 + .09 * Math.exp(-(t - w.s) * 9) : 1; x.save(); x.translate(px + ww / 2, 0); x.scale(p, p); x.globalAlpha = on ? 1 : .55; x.lineWidth = 20; x.strokeStyle = 'rgba(16,14,20,.92)'; x.strokeText(w.w, -ww / 2, 0); x.fillStyle = w.key && on ? '#ffd43a' : '#fff'; x.fillText(w.w, -ww / 2, 0); x.restore(); px += ww + gap } x.restore() }

async function init() {
  await Promise.all([...CHARS.map(async n => { const [J, B] = await Promise.all([fetch(n + '.json').then(r => r.json()), fetch(n + '.bin').then(r => r.arrayBuffer())]); DATA[n] = { J, B } }),
    ...['200px "Archivo Black"', '600 40px Inter', '800 80px Kanit'].map(f => document.fonts.load(f)), document.fonts.load('800 80px Kanit', 'ร้านอาหารไทย'), ...(project.fonts || []).map(f => document.fonts.load(...f))]);
  let backZ = null; const env0 = S.environmentIntensity, k0 = key.intensity, r0 = [rim.intensity, rim2.intensity], kp = key.position.clone();
  const api = { THREE, S, cam, type, WORDS,
    talk: t => { const f = t * 30, i = Math.floor(f); return mix(MOUTH[i] || 0, MOUTH[i + 1] || 0, f - i) },
    back(z) { backZ = z },                                                 // distance of the text layer behind the scene
    light({ key: a = 1, env = 1, rim: b = 1, color = '#fff3e2', pos } = {}) { key.intensity = k0 * a; S.environmentIntensity = env0 * env; rim.intensity = r0[0] * b; rim2.intensity = r0[1] * b; key.color.set(color); key.position.copy(pos ? new V3(...pos) : kp) },
    shadow(x = 0, z = 0, r = 6) { key.target.position.set(x, 2, z); key.position.x += x; key.position.z += z; Object.assign(key.shadow.camera, { left: -r, right: r, top: r * 1.15, bottom: -r * .85 }); key.shadow.camera.updateProjectionMatrix() },
    W, H, aim(p, q) { cam.position.set(...p); cam.lookAt(...q); cam.updateMatrixWorld() }, backdrop(c) { bgM.color.set(c) } };
  if (project.setup) project.setup(api);
  function tick(t) {
    const i = Math.max(0, shots.findIndex(s => t >= s.from - 1e-6 && t < s.to - 1e-6)), shot = t >= shots[shots.length - 1].to - 1e-6 ? shots[shots.length - 1] : shots[i];
    Lb.x.clearRect(0, 0, W, H); Lf.x.clearRect(0, 0, W, H); PROPS.forEach(p => p.visible = false); TOYS.forEach(q => q.reset()); backZ = null; api.light(); api.shadow(); cam.fov = meta.fov || 28; cam.updateProjectionMatrix(); bgM.color.set(shot.bg || '#ddd');
    shot.frame({ ...api, t, k: pr(t, shot.from, shot.to), u: t - shot.from, shot });
    TOYS.forEach(q => q.update(t)); if (shot.cap !== 0) captions(t, shot.cap || 1540);
    fit(Lb, backZ ?? cam.position.length() + 3.2); fit(Lf, .6); Lb.t.needsUpdate = Lf.t.needsUpdate = true; R.render(S, cam) }
  window.meta = { width: W, height: H, fps: FPS, duration: shots[shots.length - 1].to, bpm: meta.bpm || 120, music: meta.music || {}, hits: meta.hits || [], shots: shots.map(s => ({ name: s.name, from: s.from, to: s.to })) };
  window.frame = (t, q = .92) => { tick(t); return R.domElement.toDataURL('image/jpeg', q) }; window.ready = true;
}
init().catch(e => { window.err = e.stack; console.error(e) });

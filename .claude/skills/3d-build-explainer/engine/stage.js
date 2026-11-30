// stage.js — tiny deterministic engine for low-poly 3D cutaway explainers.
// Everything on screen is a pure function of time t (seconds). A scene module
// exports build(stage) (create objects once) and update(stage, t) (pose them for t).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };
export const W = 1080, H = 1920;

// ---------- math helpers ----------
export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = {
  linear: (x) => x,
  in: (x) => x * x * x,
  out: (x) => 1 - Math.pow(1 - x, 3),
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  back: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  bounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
  gravity: (x) => x * x, // free fall
};
/** progress 0..1 of t across [t0,t1] with easing */
export const prog = (t, t0, t1, e = ease.inOut) => e(clamp01((t - t0) / Math.max(1e-6, t1 - t0)));
/** deterministic PRNG */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const v3 = (a) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));

const TAG_TEXT = {
  en: { problem: 'PROBLEM', solution: 'SOLUTION', twist: 'WAIT', result: 'RESULT' },
  id: { problem: 'MASALAH', solution: 'SOLUSI', twist: 'TAPI…', result: 'HASIL' },
};

export class Stage {
  constructor({ story, timings, words }) {
    this.story = story;
    this.lang = story.lang || 'en';
    this.timings = timings || fakeTimings(story);
    this.duration = this.timings.duration;
    this.beats = this.timings.beats; // [{id,start,end}]
    this.beatById = Object.fromEntries(this.beats.map((b, i) => [b.id, { ...b, i, def: story.beats[i] }]));
    this.words = words;
    this.chunks = buildChunks(words, story);
    this.t = 0;
    this._geo = new Map();
    this._mat = new Map();
    this._initGL();
    this._initOverlay();
  }

  // ---------- timeline ----------
  /** beat helper: B('id').s / .e / .d and .p(t, a, b, ease) = progress over fraction [a,b] of the beat */
  B(id) {
    const b = this.beatById[id];
    if (!b) throw new Error('unknown beat ' + id);
    const s = b.start, e = b.end, d = e - s;
    return { s, e, d, at: (f) => s + f * d, p: (t, a = 0, z = 1, es = ease.inOut) => prog(t, s + a * d, s + z * d, es),
      on: (t) => t >= s && t < e };
  }
  beatAt(t) {
    let cur = this.beats[0];
    for (const b of this.beats) if (t >= b.start) cur = b;
    return cur;
  }

  // ---------- GL ----------
  _initGL() {
    const canvas = document.getElementById('gl');
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(1);
    r.setSize(W, H, false);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;

    const s = (this.scene = new THREE.Scene());
    const pal = (this.pal = Object.assign({
      skyTop: '#3f7cc4', skyBottom: '#cfe2f1', ground: '#8cc56a', soil: '#c8955a', rock: '#5b6470', fog: '#cfe2f1',
    }, this.story.palette || {}));
    this.setSky(pal.skyTop, pal.skyBottom);
    s.fog = new THREE.Fog(pal.fog, 60, 160);

    this.camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 600);
    this.camera.position.set(0, 5, 20);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x7d8a70, 1.6);
    s.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xffffff, 2.4));
    sun.position.set(9, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 18; sc.bottom = -18; sc.near = 1; sc.far = 80;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
    s.add(sun); s.add(sun.target);
    s.add(new THREE.AmbientLight(0xffffff, 0.25));
  }
  setSky(top, bottom) {
    const c = document.createElement('canvas'); c.width = 2; c.height = 512;
    const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = tex;
  }

  // ---------- object helpers ----------
  mat(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (!o.unique && this._mat.has(key)) return this._mat.get(key);
    const m = new THREE.MeshStandardMaterial({ color, roughness: o.roughness ?? 0.88, metalness: o.metalness ?? 0,
      flatShading: o.flat ?? true, transparent: (o.opacity ?? 1) < 1 || !!o.transparent, opacity: o.opacity ?? 1,
      emissive: o.emissive || '#000000', emissiveIntensity: o.emissiveIntensity ?? 1, side: o.side ?? THREE.FrontSide,
      depthWrite: o.depthWrite ?? true });
    if (!o.unique) this._mat.set(key, m);
    return m;
  }
  _shadow(m, cast = true, recv = true) { m.castShadow = cast; m.receiveShadow = recv; return m; }
  add(o, parent) { (parent || this.scene).add(o); return o; }
  group(parent, pos = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); return this.add(g, parent); }
  /** rounded box (low-poly bevel). opts: r radius, seg, mat, parent, pos */
  box(w, h, d, color, o = {}) {
    const r = o.r ?? Math.min(0.04, w / 4, h / 4, d / 4), seg = o.seg ?? 2;
    const key = `rb${w}|${h}|${d}|${r}|${seg}`;
    if (!this._geo.has(key)) this._geo.set(key, r > 0 ? new RoundedBoxGeometry(w, h, d, seg, r) : new THREE.BoxGeometry(w, h, d));
    const m = this._shadow(new THREE.Mesh(this._geo.get(key), o.mat || this.mat(color, o)), o.cast ?? true, o.recv ?? true);
    if (o.pos) m.position.set(...o.pos);
    return this.add(m, o.parent);
  }
  cyl(rt, rb, h, color, o = {}) {
    const m = this._shadow(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 8), o.mat || this.mat(color, o)), o.cast ?? true, o.recv ?? true);
    if (o.pos) m.position.set(...o.pos);
    return this.add(m, o.parent);
  }
  ico(r, color, o = {}) {
    const m = this._shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(r, o.detail ?? 0), o.mat || this.mat(color, o)), o.cast ?? true, o.recv ?? true);
    if (o.pos) m.position.set(...o.pos);
    if (o.scale) m.scale.set(...o.scale);
    return this.add(m, o.parent);
  }
  /** low-poly tree */
  tree(x, z, s = 1, o = {}) {
    const g = this.group(o.parent, [x, o.y ?? 0, z]);
    this.cyl(0.12 * s, 0.18 * s, 1.6 * s, '#b0652f', { parent: g, pos: [0, 0.8 * s, 0] });
    const R = rng(Math.floor(x * 131 + z * 71) + 7);
    const leaf = o.leaf || '#4caf50';
    for (let i = 0; i < 3; i++)
      this.ico((0.75 - i * 0.12) * s, leaf, { parent: g, detail: 0, pos: [(R() - 0.5) * 0.5 * s, (1.9 + i * 0.55) * s, (R() - 0.5) * 0.5 * s] });
    return g;
  }
  cloud(x, y, z, s = 1) {
    const g = this.group(null, [x, y, z]);
    const R = rng(Math.floor(x * 13 + y * 17 + z));
    for (let i = 0; i < 5; i++)
      this.ico((0.9 + R() * 0.6) * s, '#ffffff', { parent: g, detail: 1, cast: false, recv: false,
        pos: [(i - 2) * 0.9 * s, R() * 0.4 * s, (R() - 0.5) * 0.6 * s], scale: [1, 0.6, 0.8] });
    return g;
  }
  hill(x, z, r, h, color = '#7fb36a') {
    return this.ico(r, color, { detail: 1, pos: [x, -0.2, z], scale: [1, h / r, 0.7], cast: false });
  }
  /** cross-section ground slab: grass skin over soil over rock (top surface at y=0) */
  terrain(w, d, o = {}) {
    const g = this.group(o.parent, o.pos || [0, 0, 0]);
    const grass = o.grass ?? 0.25, soil = o.soil ?? 1.4, rock = o.rock ?? 2.5;
    this.box(w, grass, d, o.grassColor || this.pal.ground, { parent: g, pos: [0, -grass / 2, 0], r: 0.05 });
    this.box(w, soil, d, o.soilColor || this.pal.soil, { parent: g, pos: [0, -grass - soil / 2, 0], r: 0.02 });
    this.box(w, rock, d, o.rockColor || this.pal.rock, { parent: g, pos: [0, -grass - soil - rock / 2, 0], r: 0.02 });
    return g;
  }
  /** a backdrop of hills, trees and clouds behind z = zBack */
  backdrop(o = {}) {
    const zb = o.z ?? -14, R = rng(o.seed ?? 3);
    for (let i = 0; i < 6; i++) this.hill(-30 + i * 12 + R() * 4, zb - 12 - R() * 10, 9 + R() * 5, 4 + R() * 4, i % 2 ? '#86b974' : '#79ad68');
    for (let i = 0; i < (o.trees ?? 10); i++) this.tree(-16 + i * 3.4 + R() * 1.5, zb + R() * 3, 0.9 + R() * 0.5);
    for (let i = 0; i < (o.clouds ?? 5); i++) this.cloud(-24 + i * 12 + R() * 4, 16 + R() * 6, zb - 20 - R() * 10, 1.4 + R());
  }
  /** soft-blue water slab */
  water(w, h, d, o = {}) {
    return this.box(w, h, d, o.color || '#4fa6e0', { ...o, opacity: o.opacity ?? 0.72, flat: false, roughness: 0.25, cast: false, r: 0.02 });
  }
  /** prism / pyramid via low-seg cylinder (seg 3 = triangular prism, 4 = pyramid roof with rt=0) */
  prism(rt, rb, h, seg, color, o = {}) { return this.cyl(rt, rb, h, color, { ...o, seg }); }
  /** flat text panel (TV screens, price tags, signs). Returns mesh with .setText(text, opts).
   *  opts: bg, fg, font (px), weight, draw(ctx, w, h) custom painter (charts, icons) */
  textPlane(text, w, h, o = {}) {
    const ppu = o.ppu ?? 220, c = document.createElement('canvas');
    c.width = Math.round(w * ppu); c.height = Math.round(h * ppu);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    let last = null;
    m.setText = (txt, oo = {}) => {
      const k = JSON.stringify([txt, oo]); if (k === last) return m; last = k;
      const q = { ...o, ...oo }, g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      if (q.bg) { g.fillStyle = q.bg; const r = (q.radius ?? 0.12) * Math.min(c.width, c.height);
        g.beginPath(); g.roundRect(0, 0, c.width, c.height, r); g.fill(); }
      if (q.draw) q.draw(g, c.width, c.height, q); // q carries any numbers you pass (e.g. {p: 0.4}) — they are part of the redraw key
      if (txt) {
        g.fillStyle = q.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = String(txt).split('\n'), fs = q.font ?? Math.min(c.height / (lines.length * 1.25), c.width / (Math.max(...lines.map((l) => l.length)) * 0.62));
        g.font = `${q.weight ?? 800} ${fs}px Inter, Montserrat, Arial, sans-serif`;
        lines.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
      }
      tex.needsUpdate = true; return m;
    };
    m.setText(text);
    if (o.pos) m.position.set(...o.pos);
    if (o.rotY) m.rotation.y = o.rotY;
    return this.add(m, o.parent);
  }
  /** low-poly person. Returns group; .arm(l, r) sets arm angles (radians) */
  person(x, z, o = {}) {
    const g = this.group(o.parent, [x, o.y ?? 0, z]), s = o.s ?? 1;
    const legs = o.pants || '#3b4a63', shirt = o.shirt || '#e0a33a', skin = o.skin || '#c98f62';
    this.box(0.16 * s, 0.55 * s, 0.18 * s, legs, { parent: g, pos: [-0.1 * s, 0.28 * s, 0] });
    this.box(0.16 * s, 0.55 * s, 0.18 * s, legs, { parent: g, pos: [0.1 * s, 0.28 * s, 0] });
    this.box(0.46 * s, 0.6 * s, 0.26 * s, shirt, { parent: g, pos: [0, 0.85 * s, 0] });
    const head = this.ico(0.2 * s, skin, { parent: g, detail: 1, pos: [0, 1.36 * s, 0] });
    this.box(0.36 * s, 0.1 * s, 0.36 * s, o.hair || '#2b2421', { parent: g, pos: [0, 1.52 * s, -0.02 * s], r: 0.03 });
    const arms = [-1, 1].map((sg) => {
      const a = this.group(g, [sg * 0.3 * s, 1.1 * s, 0]);
      this.box(0.12 * s, 0.52 * s, 0.14 * s, shirt, { parent: a, pos: [0, -0.24 * s, 0] });
      return a;
    });
    g.head = head; g.arm = (l, r) => { arms[0].rotation.z = -l; arms[1].rotation.z = r; };
    return g;
  }
  /** start time of the first word in a beat that starts with `needle` (nth match) — sync visuals to a spoken word */
  wordT(beatId, needle, nth = 0) {
    const b = this.beatById[beatId], n = needle.toLowerCase();
    const hits = this.words.filter((w) => w.beat === b.i && w.w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').startsWith(n));
    return hits[nth] ? hits[nth].s : b.start;
  }
  show(obj, on) { obj.visible = !!on; return obj; }
  fade(obj, a) { // set opacity on all materials (materials must be unique per object)
    obj.traverse((m) => { if (m.material) { m.material.transparent = a < 1; m.material.opacity = a; } });
    obj.visible = a > 0.001; return obj;
  }

  // ---------- camera ----------
  /** keys: [{t, pos:[x,y,z], look:[x,y,z], fov}] — eased between consecutive keys, holds outside */
  cam(t, keys, e = ease.inOut) {
    let a = keys[0], b = keys[0];
    for (let i = 0; i < keys.length; i++) { if (t >= keys[i].t) { a = keys[i]; b = keys[i + 1] || keys[i]; } }
    const p = a === b ? 0 : prog(t, a.t, b.t, e);
    const P = v3(a.pos).lerp(v3(b.pos), p), L = v3(a.look).lerp(v3(b.look), p);
    this.camera.position.copy(P); this.camera.lookAt(L);
    const fa = a.fov ?? 38, fb = b.fov ?? fa;
    this.camera.fov = lerp(fa, fb, p); this.camera.updateProjectionMatrix();
    // subtle hand-held drift keeps static shots alive
    const dr = this.story.drift ?? 0.04;
    if (dr) { this.camera.position.x += Math.sin(t * 0.7) * dr; this.camera.position.y += Math.sin(t * 0.53 + 1) * dr * 0.6; this.camera.lookAt(L); }
    // keep the shadow frustum centred on what the camera looks at (big worlds stay shadowed)
    if (this.story.sunFollow !== false) { this.sun.target.position.copy(L); this.sun.position.copy(L).add(new THREE.Vector3(9, 18, 12)); }
  }

  // ---------- overlay (immediate mode: call every frame inside update) ----------
  _initOverlay() {
    this.svg = document.getElementById('ov');
    this.lblRoot = document.getElementById('labels');
    this.$hud = document.getElementById('hud'); this.$tag = document.getElementById('tag'); this.$title = document.getElementById('title');
    this.$zoom = document.getElementById('zoom'); this.$cap = document.getElementById('cap');
    document.getElementById('handle').textContent = this.story.handle || '';
    this._svgPool = []; this._lblPool = [];
  }
  project(p) {
    const v = v3(p).project(this.camera);
    return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, behind: v.z > 1 };
  }
  _svg(tag) {
    const i = this._svgUse++;
    let el = this._svgPool[i];
    if (!el || el.tagName !== tag) {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      if (el) el.replaceWith(n); else this.svg.appendChild(n);
      this._svgPool[i] = el = n;
    }
    el.removeAttribute('style'); el.style.display = '';
    return el;
  }
  /** arrow between two world points (or {x,y} screen points with o.screen) ; p = draw progress, a = alpha */
  arrow(from, to, o = {}) {
    const p = o.p ?? 1, a = o.a ?? 1; if (p <= 0 || a <= 0) return;
    const A = o.screen ? from : this.project(from), Bf = o.screen ? to : this.project(to);
    const B = { x: lerp(A.x, Bf.x, p), y: lerp(A.y, Bf.y, p) };
    const col = o.color || '#E5484D', w = o.width ?? 9, hd = o.head ?? 30;
    const ang = Math.atan2(B.y - A.y, B.x - A.x);
    const bx = B.x - Math.cos(ang) * hd * 0.8, by = B.y - Math.sin(ang) * hd * 0.8;
    for (const [stroke, sw] of [['#ffffff', w + 7], [col, w]]) {
      const l = this._svg('line');
      Object.entries({ x1: A.x, y1: A.y, x2: bx, y2: by, stroke, 'stroke-width': sw, 'stroke-linecap': 'round', opacity: a })
        .forEach(([k, v]) => l.setAttribute(k, v));
    }
    const pts = [[B.x, B.y], [B.x - Math.cos(ang - 0.45) * hd, B.y - Math.sin(ang - 0.45) * hd], [B.x - Math.cos(ang + 0.45) * hd, B.y - Math.sin(ang + 0.45) * hd]];
    const h = this._svg('polygon');
    h.setAttribute('points', pts.map((q) => q.join(',')).join(' ')); h.setAttribute('fill', col);
    h.setAttribute('stroke', '#fff'); h.setAttribute('stroke-width', 4); h.setAttribute('stroke-linejoin', 'round'); h.setAttribute('opacity', a);
  }
  /** polyline through world points, optionally dashed */
  line(points, o = {}) {
    const a = o.a ?? 1; if (a <= 0) return;
    const P = points.map((p) => this.project(p));
    const n = Math.max(2, Math.ceil((o.p ?? 1) * (P.length - 1)) + 1);
    const el = this._svg('polyline');
    Object.entries({ points: P.slice(0, n).map((q) => `${q.x},${q.y}`).join(' '), fill: 'none', stroke: o.color || '#E5484D',
      'stroke-width': o.width ?? 6, 'stroke-dasharray': o.dash ?? '', 'stroke-linecap': 'round', opacity: a })
      .forEach(([k, v]) => el.setAttribute(k, v));
  }
  /** pill label anchored to a world point with a leader line. kind: red|yellow|white|green|blue|dark|plain */
  label(text, at, o = {}) {
    const a = o.a ?? 1; if (a <= 0.001) return;
    const P = this.project(at);
    const dx = o.dx ?? 0, dy = o.dy ?? -130;
    const L = { x: P.x + dx, y: P.y + dy };
    if (o.leader !== false && o.kind !== 'plain') {
      const ln = this._svg('line');
      Object.entries({ x1: L.x, y1: L.y, x2: P.x, y2: P.y, stroke: '#2b2f36', 'stroke-width': 3, opacity: a }).forEach(([k, v]) => ln.setAttribute(k, v));
      const c = this._svg('circle');
      Object.entries({ cx: P.x, cy: P.y, r: 7, fill: '#fff', stroke: '#2b2f36', 'stroke-width': 3, opacity: a }).forEach(([k, v]) => c.setAttribute(k, v));
    }
    const i = this._lblUse++;
    let el = this._lblPool[i];
    if (!el) { el = document.createElement('div'); this.lblRoot.appendChild(el); this._lblPool[i] = el; }
    el.className = 'lbl ' + (o.kind || 'yellow');
    if (el.textContent !== text) el.textContent = text;
    el.style.display = '';
    const s = 0.7 + 0.3 * ease.back(clamp01(a));
    el.style.opacity = a;
    el.style.left = L.x + 'px'; el.style.top = L.y + 'px';
    el.style.transform = `translate(-50%, -100%) scale(${s})`;
  }

  // ---------- HUD + captions (driven by story.json) ----------
  _hud(t) {
    const b = this.beatAt(t), bi = this.beats.indexOf(b), def = this.story.beats[bi] || {};
    // HUD: inherit the last beat that defined one
    let hdef = def; for (let i = bi; i >= 0 && !hdef.hud; i--) hdef = this.story.beats[i];
    let hb = b; for (let i = bi; i >= 0; i--) if (this.story.beats[i].hud) { hb = this.beats[i]; break; }
    let kind = 'problem'; // tag also inherits from the last beat that set one
    for (let i = bi; i >= 0; i--) if (this.story.beats[i].tag) { kind = this.story.beats[i].tag; break; }
    const tt = (this.story.tagText || TAG_TEXT[this.lang] || TAG_TEXT.en)[kind] || kind.toUpperCase();
    this.$tag.className = kind;
    this.$tag.querySelector('span').textContent = tt;
    const html = (hdef.hud || '').replace(/\[([^\]]+)\]/g, '<span class="kbox"><b></b><b></b><b></b><b></b>$1</span>');
    if (this.$title.innerHTML !== html) this.$title.innerHTML = html;
    const pin = prog(t, hb.start, hb.start + 0.3, ease.out);
    this.$hud.style.opacity = this.story.hideHud ? 0 : pin;
    this.$hud.style.transform = `translateX(${(1 - pin) * -30}px)`;
    // zoom badge
    const z = def.zoom;
    if (z && z > 1) {
      const zp = prog(t, b.start, b.start + 0.35, ease.back);
      this.$zoom.style.opacity = clamp01(zp * 1.5); this.$zoom.style.transform = `scale(${0.6 + 0.4 * zp})`;
      this.$zoom.querySelector('span').textContent = '×' + z.toFixed(1);
    } else this.$zoom.style.opacity = 0;
  }
  _captions(t) {
    const c = this.chunks.find((k) => t >= k.s && t < k.e);
    if (!c) { this.$cap.innerHTML = ''; return; }
    const html = c.words.map((w, i) => {
      const next = c.words[i + 1];
      const on = t >= w.s && (next ? t < next.s : true);
      return w.key ? `<span class="w kbox"><b></b><b></b><b></b><b></b>${esc(w.w)}</span>`
        : `<span class="w${on ? ' on' : ''}">${esc(w.w)}</span>`;
    }).join('');
    if (this.$cap.innerHTML !== html) this.$cap.innerHTML = html;
    const pp = prog(t, c.s, c.s + 0.12, ease.out);
    this.$cap.style.transform = `scale(${0.9 + 0.1 * pp})`; this.$cap.style.opacity = this.story.hideCaptions ? 0 : 0.3 + 0.7 * pp;
  }

  renderAt(t, update) {
    this.t = t; this._svgUse = 0; this._lblUse = 0;
    update(this, t);
    this._hud(t); this._captions(t);
    for (let i = this._svgUse; i < this._svgPool.length; i++) this._svgPool[i].style.display = 'none';
    for (let i = this._lblUse; i < this._lblPool.length; i++) this._lblPool[i].style.display = 'none';
    this.renderer.render(this.scene, this.camera);
  }
}

function esc(s) { return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]); }

/** words -> caption chunks of <= maxWords, breaking on punctuation, pauses and beats */
function buildChunks(words, story) {
  const max = story.captionWords ?? 3, out = [];
  let cur = null;
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const brk = !cur || cur.words.length >= max || (prev && (/[.,!?;:…—]$/.test(prev.w) || w.s - prev.e > 0.35 || w.beat !== prev.beat));
    if (brk) { cur = { words: [], s: w.s }; out.push(cur); }
    cur.words.push(w);
  });
  out.forEach((c, i) => { const last = c.words[c.words.length - 1]; c.e = out[i + 1] ? Math.min(out[i + 1].s, last.e + 0.6) : last.e + 0.6; });
  return out;
}

/** preview timings when no audio exists yet (~2.6 words/s) */
function fakeTimings(story) {
  let t = 0.2; const beats = story.beats.map((b) => {
    const n = (b.text || '').split(/\s+/).length, d = b.duration ?? Math.max(1.5, n / 2.6);
    const r = { id: b.id, start: t, end: t + d }; t += d; return r;
  });
  return { duration: t + 0.8, beats };
}

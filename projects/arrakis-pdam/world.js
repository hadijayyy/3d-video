// world.js — environment + big set pieces (terrain, mesas, tent, well, office, scooter, sandworm, dropship)
import { THREE, lerp, clamp01, rng } from '/engine/stage.js';
import { M, G, V, grp, mesh, ctex, panel, rr, txt, noise2, fbm, smooth, sandTextures, metalM, faucet, bucket, wallClock, clayJug } from './lib.js';

// ------------------------------------------------------------------ terrain
export const SETS = [
  { x: 0, z: 0, r: 13 }, { x: 60, z: 0, r: 15 }, { x: 120, z: 0, r: 14 }, { x: 180, z: 0, r: 16 },
  { x: 240, z: -4, r: 22 }, { x: 300, z: 0, r: 26 },
];
export function groundY(x, z) {
  const r = 1 - Math.abs(noise2(x * 0.022 + 3.1, z * 0.034 - 1.7) * 2 - 1);
  let h = Math.pow(r, 2.4) * 8 + fbm(x * 0.05, z * 0.05, 3) * 2.2 - 1.4;
  let mask = 1;
  for (const s of SETS) { const d = Math.hypot(x - s.x, (z - s.z) * 1.0); mask = Math.min(mask, smooth(s.r, s.r + 16, d)); }
  const back = 1 + clamp01((-z - 25) / 60) * 1.6 + clamp01((z - 40) / 60) * 1.2;
  const micro = (noise2(x * 0.35, z * 0.35) - 0.5) * 0.12;
  return h * mask * back + micro * (0.4 + mask);
}
export function terrain(st) {
  const W = 520, D = 330, NX = 400, NZ = 250;
  const geo = new THREE.PlaneGeometry(W, D, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate(150, 0, -20);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const cA = new THREE.Color('#e3ac6c'), cB = new THREE.Color('#c58548'), cC = new THREE.Color('#f0c488'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = groundY(x, z); p.setY(i, y);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), ny = n.getY(i), nx = n.getX(i);
    c.copy(cA).lerp(cB, clamp01((1 - ny) * 3.5 + Math.max(0, -nx) * 0.6)).lerp(cC, clamp01((y - 3) / 10) * 0.6);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const tx = sandTextures();
  // uv repeat for ripples
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 70, uv.getY(i) * 45);
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, map: tx.map, bumpMap: tx.bump, bumpScale: 2.2, roughness: 0.96 });
  const mm = new THREE.Mesh(geo, m); mm.receiveShadow = true; mm.castShadow = false;
  st.scene.add(mm);
  return mm;
}
/** stratified rock mesas on the horizon */
export function mesas(st) {
  const R = rng(21), out = [];
  const bands = ['#a1633b', '#8a4f30', '#b97a4b', '#94593a', '#7c4529'].map((h) => new THREE.Color(h));
  const spots = [];
  for (let i = 0; i < 16; i++) spots.push([-70 + i * 30 + R() * 14, -125 - R() * 35]);
  for (let i = 0; i < 9; i++) spots.push([240 + i * 16 + R() * 10, 95 + R() * 25]); // behind the reverse shot at x=300
  for (const [x, z] of spots) {
    const rb = 9 + R() * 12, h = 10 + R() * 16;
    const geo = new THREE.CylinderGeometry(rb * 0.72, rb, h, 18, 9); geo.translate(0, h / 2, 0);
    const p = geo.attributes.position, colr = new Float32Array(p.count * 3), sd = R() * 100;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), a = Math.atan2(vz, vx);
      const f = 1 + (noise2(a * 3 + sd, vy * 0.25) - 0.5) * 0.45 + (vy > h - 0.1 ? -0.05 : 0);
      p.setXYZ(i, vx * f, vy + (vy > h - 0.1 ? (noise2(vx * 0.2 + sd, vz * 0.2) - 0.5) * 2 : 0), vz * f);
      const b = bands[Math.floor(vy / h * 9 + sd) % bands.length];
      colr.set([b.r, b.g, b.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
    geo.computeVertexNormals();
    const mm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    mm.position.set(x, groundY(x, z) - 2, z); mm.rotation.y = R() * 6;
    st.scene.add(mm); out.push(mm);
  }
  return out;
}
/** two moons + sun glow that ride with the camera */
export function skyBodies(st) {
  const g = new THREE.Group(); st.scene.add(g);
  const moonTex = ctex(256, 256, (c, w, h) => {
    c.fillStyle = '#f4e8d8'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.48, 0, 7); c.fill();
    const R = rng(3); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(160,130,110,${0.15 + R() * 0.25})`; c.beginPath(); c.arc(w * 0.15 + R() * w * 0.7, h * 0.15 + R() * h * 0.7, 4 + R() * 20, 0, 7); c.fill(); }
  });
  const mk = (r, x, y, op) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ map: moonTex, transparent: true, opacity: op, fog: false, depthWrite: false })); m.position.set(x, y, 0); g.add(m); return m; };
  g.m1 = mk(9, -40, 0, 0.75); g.m2 = mk(4.5, -18, 16, 0.6);
  const sunTex = ctex(256, 256, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.18, 'rgba(255,240,200,.9)'); gr.addColorStop(0.45, 'rgba(255,200,130,.25)'); gr.addColorStop(1, 'rgba(255,180,100,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
  g.sun = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.sun.position.set(55, 8, 0); g.add(g.sun);
  g.renderOrder = -1;
  return g;
}

// ------------------------------------------------------------------ Fremen tent (cutaway, open front)
export function tent(parent, pos) {
  const g = grp(parent, pos);
  const fabTex = ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#c4a47b'; c.fillRect(0, 0, w, h);
    const R = rng(7);
    for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(90,60,30,${0.04 + R() * 0.06})`; c.fillRect(0, y, w, 1); }
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(255,240,210,${0.03 + R() * 0.05})`; c.fillRect(x, 0, 1, h); }
    [[60, 18, '#8a3b22'], [90, 8, '#3a4a6a'], [380, 18, '#8a3b22'], [410, 8, '#3a4a6a']].forEach(([y, hh, cc]) => { c.fillStyle = cc; c.fillRect(0, y, w, hh); });
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(80,50,20,.12)'; c.beginPath(); c.arc(R() * w, R() * h, 10 + R() * 40, 0, 7); c.fill(); }
  }, { repeat: [2, 1] });
  const fab = M('#ffffff', { map: fabTex, side: THREE.DoubleSide, rough: 1 });
  const HW = 3.6, HD = 2.6;
  // canopy: draped surface between 6 poles
  const cg = new THREE.PlaneGeometry(HW * 2 + 0.6, HD * 2 + 0.5, 40, 28); cg.rotateX(-Math.PI / 2);
  const p = cg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), u = x / (HW + 0.3), v = z / (HD + 0.25);
    const ridge = 3.25 - 0.95 * u * u;
    const sag = 0.22 * Math.sin(Math.PI * clamp01((v + 1) / 2) * 2) ** 2 + 0.12 * Math.sin(Math.PI * clamp01((u + 1) / 2) * 2) ** 2;
    const edge = Math.abs(v) > 0.96 ? (Math.abs(v) - 0.96) * 6 : 0;
    p.setY(i, ridge - sag - 0.25 * v * v - edge + Math.sin(x * 4 + z * 3) * 0.015);
  }
  cg.computeVertexNormals();
  mesh(cg, fab, g, [0, 0, 0]);
  // back wall with folds
  const wall = (w, h, n, f) => {
    const wg = new THREE.PlaneGeometry(w, h, n, 8); const q = wg.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, Math.sin(x * 7) * 0.06 * (0.4 + (h / 2 - y) / h) + f(x, y)); }
    wg.computeVertexNormals(); return wg;
  };
  mesh(wall(HW * 2, 2.25, 50, () => 0), fab, g, [0, 1.12, -HD]);
  mesh(wall(HD * 2, 2.2, 30, () => 0), fab, g, [-HW, 1.1, 0], [0, Math.PI / 2, 0]);
  // right wall: only back half (cutaway), rolled-up flap
  mesh(wall(HD, 2.2, 16, () => 0), fab, g, [HW, 1.1, -HD / 2], [0, -Math.PI / 2, 0]);
  mesh(G.cyl(0.12, 0.12, HW * 2, 16), M('#b39169', { rough: 1 }), g, [0, 2.35, HD + 0.02], [0, 0, Math.PI / 2]);
  // poles + guy ropes + stakes
  const wood = M('#6b4a2e', { rough: 0.9 });
  [[-HW, HD], [HW, HD], [-HW, -HD], [HW, -HD], [0, -HD - 0.02], [0, HD]].forEach(([x, z], i) => {
    const hh = i >= 4 ? 3.3 : 2.4;
    mesh(G.cyl(0.05, 0.06, hh, 10), wood, g, [x, hh / 2, z]);
    mesh(G.sph(0.07, 10, 8), '#b8893f', g, [x, hh, z]);
    if (i < 4) {
      const sx = x * 1.55, sz = z * 1.55;
      mesh(G.tube([[x, hh - 0.05, z], [(x + sx) / 2, hh * 0.45, (z + sz) / 2], [sx, 0.05, sz]], 0.012, 12, 4), '#d8c39a', g);
      mesh(G.cyl(0.03, 0.01, 0.35, 6), wood, g, [sx, 0.05, sz], [0.4 * Math.sign(z), 0, -0.4 * Math.sign(x)]);
    }
  });
  // rugs
  const rugPaint = (c1, c2, c3) => (c, w, h) => {
    c.fillStyle = c1; c.fillRect(0, 0, w, h);
    c.strokeStyle = c2; c.lineWidth = w * 0.03; c.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
    c.lineWidth = w * 0.012; c.strokeStyle = c3; c.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
    for (let i = 0; i < 5; i++) { const cx = w / 2, cy = h * (0.22 + i * 0.14); c.fillStyle = i % 2 ? c2 : c3; c.beginPath(); c.moveTo(cx, cy - h * 0.06); c.lineTo(cx + w * 0.18, cy); c.lineTo(cx, cy + h * 0.06); c.lineTo(cx - w * 0.18, cy); c.closePath(); c.fill(); }
    for (let i = 0; i < 18; i++) { c.fillStyle = c3; c.fillRect(w * 0.12 + (i % 2) * w * 0.7, h * (0.12 + i * 0.042), w * 0.06, h * 0.02); }
  };
  panel(g, 3.2, 2.2, 160, rugPaint('#8c2f24', '#e0b25a', '#2f3e63'), { lit: true, pos: [-1.2, 0.02, -0.6], rot: [-Math.PI / 2, 0, 0.08] });
  panel(g, 2.0, 1.5, 160, rugPaint('#2f3e63', '#d07a3a', '#e8d3a8'), { lit: true, pos: [1.6, 0.025, -1.4], rot: [-Math.PI / 2, 0, -0.12] });
  // cushions, low table, lantern, jugs
  [[-2.6, -1.9, '#a8462e'], [-1.6, -2.1, '#c98a3a'], [-0.6, -2.0, '#3d5f7a']].forEach(([x, z, c]) => mesh(G.box(0.8, 0.28, 0.55, 0.12), M(c, { rough: 0.95 }), g, [x, 0.16, z], [0, (x + z) * 0.2, 0]));
  const tb = grp(g, [-1.4, 0, -0.5]);
  mesh(G.box(1.1, 0.06, 0.7, 0.02), wood, tb, [0, 0.34, 0]);
  [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]].forEach(([x, z]) => mesh(G.box(0.06, 0.32, 0.06, 0.015), wood, tb, [x, 0.16, z]));
  mesh(G.lathe([[0, 0], [0.08, 0], [0.1, 0.06], [0.06, 0.14], [0.03, 0.16]], 16), metalM('#b8893f'), tb, [-0.2, 0.37, 0]); // teapot body
  for (let i = 0; i < 3; i++) mesh(G.lathe([[0, 0], [0.03, 0], [0.04, 0.07]], 12), M('#d9e6ef', { opacity: 0.7, rough: 0.1 }), tb, [0.1 + i * 0.12, 0.37, 0.12]);
  clayJug(g, [-3.1, 0, -1.1], 1.2); clayJug(g, [-2.75, 0, -1.4], 0.9, '#8f4a30');
  const lan = grp(g, [-0.9, 2.55, 0.4]);
  mesh(G.cyl(0.004, 0.004, 0.5, 4), '#222', lan, [0, 0.25, 0]);
  mesh(G.lathe([[0, 0.14], [0.06, 0.13], [0.09, 0.08], [0.08, -0.08], [0.06, -0.12], [0, -0.12]], 8), M('#ffcf7a', { emissive: '#ffb347', ei: 1.4, opacity: 0.85 }), lan);
  mesh(G.cone(0.1, 0.1, 8), metalM('#9c7a3a'), lan, [0, 0.18, 0]);
  g.lanternLight = new THREE.PointLight('#ffb35a', 0, 9, 1.6); g.lanternLight.position.set(-0.9, 2.3, 0.4); g.add(g.lanternLight);
  // water point inside: pipe from the ground, small meter, tap, bucket
  const tapX = 1.7, tapZ = -1.75;
  const f = faucet(g, [tapX, 0, tapZ], { h: 1.05 });
  mesh(G.cyl(0.11, 0.11, 0.1, 20), metalM('#9a7a40'), g, [tapX, 0.55, tapZ], [Math.PI / 2, 0, 0]);
  panel(g, 0.16, 0.16, 800, (c, w, h) => { c.fillStyle = '#efe9dc'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.48, 0, 7); c.fill(); c.fillStyle = '#111'; c.fillRect(w * 0.2, h * 0.38, w * 0.6, h * 0.18); txt(c, '0 0 0 0', w / 2, h * 0.47, h * 0.13, '#fff', 800); }, { lit: true, pos: [tapX, 0.55, tapZ + 0.052] });
  g.faucet = f;
  g.bucket = bucket(g, [tapX, 0, tapZ + 0.34 * 1], { r: 0.27, h: 0.4, color: '#2d7dd2' });
  g.clock = wallClock(g, [0, 2.15, -HD + 0.08], 0.3);
  return g;
}

// ------------------------------------------------------------------ secret stone well + police tape
export function well(parent, pos) {
  const g = grp(parent, pos), R = rng(31);
  const stoneCols = ['#9c8770', '#8a745e', '#ad977c', '#7e6a55'];
  for (let layer = 0; layer < 4; layer++) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = ((i + (layer % 2) * 0.5) / n) * Math.PI * 2, r = 1.05;
      mesh(G.box(0.42 + R() * 0.06, 0.2, 0.3, 0.06), M(stoneCols[Math.floor(R() * 4)], { rough: 1, flat: true }), g,
        [Math.cos(a) * r, 0.1 + layer * 0.2, Math.sin(a) * r], [(R() - 0.5) * 0.08, -a + Math.PI / 2, (R() - 0.5) * 0.08]);
    }
  }
  mesh(G.tor(1.05, 0.12, 8, 30), M('#8c7a64', { rough: 1, flat: true }), g, [0, 0.82, 0], [Math.PI / 2, 0, 0]);
  mesh(G.cyl(0.9, 0.9, 0.02, 30), M('#1c3f5c', { rough: 0.1, metal: 0.2 }), g, [0, 0.35, 0]);
  mesh(G.cyl(0.95, 0.95, 0.5, 30, true), M('#2a2520', { side: THREE.BackSide }), g, [0, 0.6, 0]);
  const wood = M('#6e4b2c', { rough: 0.9 });
  [-1, 1].forEach((k) => mesh(G.box(0.12, 2.1, 0.12, 0.02), wood, g, [k * 1.2, 1.05, 0]));
  mesh(G.cyl(0.07, 0.07, 2.6, 12), wood, g, [0, 1.95, 0], [0, 0, Math.PI / 2]);
  mesh(G.tube([[1.3, 1.95, 0], [1.45, 1.95, 0], [1.45, 1.75, 0], [1.55, 1.75, 0]], 0.025, 8, 6), metalM('#555'), g);
  mesh(G.cyl(0.012, 0.012, 1.0, 6), '#cdb88f', g, [0, 1.45, 0]);
  bucket(g, [0, 0.82, 0], { r: 0.16, h: 0.22, color: '#7a5a34' });
  // tape: two crossing ribbons over the well + perimeter posts
  const tapeTex = ctex(1024, 64, (c, w, h) => {
    c.fillStyle = '#f6d23a'; c.fillRect(0, 0, w, h);
    for (let x = -h; x < w; x += h * 2.4) { c.fillStyle = '#1c1c1c'; c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * 0.6, 0); c.lineTo(x + h * 1.0, 0); c.lineTo(x + h * 0.4, h); c.fill(); }
    for (let x = h * 1.4; x < w; x += h * 7.2) { c.fillStyle = '#f6d23a'; c.fillRect(x - 6, 6, h * 4.6, h - 12); txt(c, 'DISEGEL', x + h * 2.2, h * 0.54, h * 0.62, '#111', 900); }
  });
  const tm = new THREE.MeshStandardMaterial({ map: tapeTex, side: THREE.DoubleSide, roughness: 0.5, transparent: true });
  const tapes = [];
  const tape = (a, b, sag = 0.12) => {
    const A = V(...a), B = V(...b), L = A.distanceTo(B);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.14, 24, 1), tm); t.castShadow = true;
    const q = t.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / L + 0.5; q.setY(i, q.getY(i) - Math.sin(Math.PI * x) * sag); }
    t.geometry.computeVertexNormals();
    t.position.copy(A).add(B).multiplyScalar(0.5); t.lookAt(B); t.rotateY(Math.PI / 2);
    g.add(t); tapes.push(t); return t;
  };
  const posts = [[-1.8, -1.6], [1.8, -1.6], [1.8, 1.6], [-1.8, 1.6]];
  posts.forEach(([x, z]) => { mesh(G.cyl(0.035, 0.04, 1.05, 8), '#d0d4d8', g, [x, 0.52, z]); mesh(G.cyl(0.13, 0.15, 0.06, 12), '#333', g, [x, 0.03, z]); });
  for (let i = 0; i < 4; i++) { const a = posts[i], b = posts[(i + 1) % 4]; tape([a[0], 0.95, a[1]], [b[0], 0.95, b[1]]); }
  tape([-1.3, 1.0, -1.2], [1.3, 1.0, 1.2], 0.05); tape([-1.3, 1.0, 1.2], [1.3, 1.0, -1.2], 0.05);
  g.tapes = tapes;
  return g;
}

// ------------------------------------------------------------------ PDAM branch office
export function office(parent, pos) {
  const g = grp(parent, pos);
  const wallC = '#e9e1d2', trim = '#2c64b4';
  const W = 7, D = 4.2, H = 3.1;
  // walls (front has a service window opening)
  mesh(G.box(W, H, 0.2, 0.03), wallC, g, [0, H / 2, -D / 2]);
  [-1, 1].forEach((k) => mesh(G.box(0.2, H, D, 0.03), wallC, g, [k * W / 2, H / 2, 0]));
  const fz = D / 2;
  mesh(G.box(W, 1.05, 0.2, 0.03), wallC, g, [0, 0.525, fz]);               // below window
  mesh(G.box(W, 0.75, 0.2, 0.03), wallC, g, [0, H - 0.375, fz]);           // above window
  mesh(G.box(1.6, 1.3, 0.2, 0.03), wallC, g, [-W / 2 + 0.8, 1.7, fz]);     // left pier
  mesh(G.box(2.6, 1.3, 0.2, 0.03), wallC, g, [W / 2 - 1.3, 1.7, fz]);      // right pier (window from x=-1.9..0.7)
  // blue base stripe + trim
  mesh(G.box(W + 0.05, 0.35, 0.22, 0.02), trim, g, [0, 0.18, fz + 0.01]);
  mesh(G.box(W + 0.05, 0.08, 0.22, 0.02), trim, g, [0, H - 0.04, fz + 0.01]);
  // service window frame + counter ledge + glass with speaking hole
  const wx = -0.6;
  mesh(G.box(2.6, 0.08, 0.6, 0.02), '#cfd6de', g, [wx, 1.08, fz + 0.15]);
  [-1, 1].forEach((k) => mesh(G.box(0.08, 1.3, 0.24, 0.02), '#aab4c0', g, [wx + k * 1.28, 1.7, fz]));
  mesh(G.box(2.6, 0.08, 0.24, 0.02), '#aab4c0', g, [wx, 2.35, fz]);
  const glass = mesh(G.box(2.5, 1.2, 0.02, 0.005), M('#bfe3ff', { opacity: 0.18, rough: 0.05 }), g, [wx, 1.7, fz + 0.02], null, null, { cast: false });
  mesh(G.tor(0.12, 0.015, 6, 24), '#aab4c0', g, [wx, 1.5, fz + 0.035]);
  // side window with blinds
  const sw = grp(g, [2.2, 1.8, fz + 0.11]);
  mesh(G.box(1.3, 1.0, 0.05, 0.02), '#aab4c0', sw);
  for (let i = 0; i < 9; i++) mesh(G.box(1.18, 0.07, 0.02, 0.005), '#f3f3f0', sw, [0, 0.42 - i * 0.105, 0.03], [0.4, 0, 0], null, { cast: false });
  // roof slab with overhang + parapet, AC unit, water tank (toren)
  mesh(G.box(W + 1.2, 0.18, D + 1.2, 0.04), '#d7cfc0', g, [0, H + 0.09, 0.2]);
  mesh(G.box(W + 1.2, 0.22, 0.12, 0.03), trim, g, [0, H + 0.2, D / 2 + 0.8]);
  const tank = grp(g, [2.2, H + 0.18, -0.8]);
  [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([x, z]) => mesh(G.box(0.07, 0.8, 0.07, 0.01), '#555b63', tank, [x, 0.4, z]));
  mesh(G.box(1.2, 0.06, 1.2, 0.02), '#555b63', tank, [0, 0.8, 0]);
  mesh(G.lathe([[0, 0], [0.55, 0], [0.62, 0.1], [0.64, 1.0], [0.6, 1.15], [0.3, 1.32], [0.18, 1.34], [0, 1.34]], 28), M('#2f78cf', { rough: 0.4 }), tank, [0, 0.83, 0]);
  for (let i = 0; i < 4; i++) mesh(G.tor(0.645, 0.02, 6, 30), M('#2a6abb', { rough: 0.4 }), tank, [0, 1.0 + i * 0.22, 0], [Math.PI / 2, 0, 0]);
  const ac = grp(g, [-2.6, 2.3, fz + 0.32]);
  mesh(G.box(0.9, 0.6, 0.35, 0.04), '#eef0f2', ac);
  for (let i = 0; i < 8; i++) mesh(G.box(0.03, 0.46, 0.02, 0.005), '#9aa1aa', ac, [-0.32 + i * 0.09, 0, 0.18]);
  mesh(G.cyl(0.2, 0.2, 0.03, 20), '#c9ced4', ac, [0.12, 0, 0.18], [Math.PI / 2, 0, 0]);
  // big sign
  const sign = grp(g, [0, H + 0.75, D / 2 + 0.6]);
  [-1, 1].forEach((k) => mesh(G.box(0.08, 0.9, 0.08, 0.01), '#666d76', sign, [k * 2.6, -0.3, -0.05]));
  mesh(G.box(5.9, 1.0, 0.12, 0.03), '#1f5fb8', sign, [0, 0.2, -0.04]);
  panel(sign, 5.8, 0.9, 200, (c, w, h) => {
    c.fillStyle = '#ffffff'; rr(c, 0, 0, w, h, h * 0.12); c.fill();
    c.fillStyle = '#1f5fb8'; rr(c, h * 0.08, h * 0.08, w - h * 0.16, h * 0.84, h * 0.1); c.fill();
    // drop logo
    const cx = h * 0.55, cy = h * 0.5, r = h * 0.3;
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(cx, cy - r * 1.4); c.bezierCurveTo(cx + r * 1.2, cy - r * 0.1, cx + r, cy + r, cx, cy + r); c.bezierCurveTo(cx - r, cy + r, cx - r * 1.2, cy - r * 0.1, cx, cy - r * 1.4); c.fill();
    c.fillStyle = '#1f5fb8'; c.beginPath(); c.arc(cx, cy + r * 0.25, r * 0.4, 0, 7); c.fill();
    txt(c, 'PDAM TIRTA ARRAKIS', h * 1.05, h * 0.38, h * 0.36, '#ffffff', 900, 'left');
    txt(c, 'KANTOR CABANG GURUN SELATAN', h * 1.07, h * 0.73, h * 0.2, '#cfe2ff', 800, 'left');
  }, { lit: true, pos: [0, 0.2, 0.025], glow: 0.25 });
  // door (left) with "TUTUP" sign
  const door = grp(g, [-2.85, 0, fz + 0.11]);
  mesh(G.box(0.9, 2.15, 0.06, 0.02), '#7d5638', door, [0, 1.07, 0]);
  mesh(G.sph(0.04, 10, 8), metalM('#d9c27a'), door, [0.33, 1.05, 0.05]);
  panel(door, 0.55, 0.22, 400, (c, w, h) => { c.fillStyle = '#c42a24'; rr(c, 0, 0, w, h, h * 0.2); c.fill(); txt(c, 'TUTUP', w / 2, h / 2, h * 0.6, '#fff'); }, { lit: true, pos: [0, 1.6, 0.035] });
  // interior: desk, monitor, receipt printer, queue display
  mesh(G.box(3.2, 0.08, 1.0, 0.02), '#8b6a4a', g, [wx, 0.95, fz - 0.8]);
  mesh(G.box(3.1, 0.85, 0.05, 0.02), '#7a5c40', g, [wx, 0.5, fz - 0.35]);
  const mon = grp(g, [wx + 0.8, 1.0, fz - 0.95], [0, -0.3, 0]);
  mesh(G.box(0.08, 0.3, 0.08, 0.01), '#222', mon, [0, 0.15, 0]);
  mesh(G.box(0.62, 0.4, 0.04, 0.02), '#1a1a1e', mon, [0, 0.45, 0]);
  panel(mon, 0.56, 0.34, 600, (c, w, h) => { c.fillStyle = '#0a3d7a'; c.fillRect(0, 0, w, h); txt(c, 'SISTEM OFFLINE', w / 2, h * 0.45, h * 0.12, '#fff', 800); txt(c, 'gangguan teknis', w / 2, h * 0.65, h * 0.08, '#9cc3ff', 700); }, { pos: [0, 0.45, -0.025], rot: [0, Math.PI, 0] });
  const prn = grp(g, [wx - 0.85, 1.12, fz + 0.2]);
  mesh(G.box(0.36, 0.16, 0.3, 0.04), '#e9ecef', prn, [0, 0.08, 0]);
  mesh(G.box(0.3, 0.02, 0.02, 0.005), '#222', prn, [0, 0.14, 0.15]);
  mesh(G.box(0.08, 0.03, 0.01, 0.004), M('#3fd06a', { emissive: '#3fd06a', ei: 1 }), prn, [0.11, 0.07, 0.151], null, null, { cast: false });
  g.printerSlot = V(pos[0] + wx - 0.85, 1.27, pos[2] + fz + 0.36);
  const q = grp(g, [wx + 0.95, 2.62, fz + 0.12]);
  mesh(G.box(0.9, 0.3, 0.1, 0.02), '#111', q);
  g.queue = panel(q, 0.84, 0.25, 500, (c, w, h, qq) => { c.fillStyle = '#060606'; c.fillRect(0, 0, w, h); txt(c, qq.n || 'A-999', w / 2, h * 0.55, h * 0.8, '#ff3b2f', 800); }, { pos: [0, 0, 0.052] });
  // sandy drift against the walls
  for (let i = 0; i < 5; i++) mesh(G.sph(1, 16, 10), M('#d9a465', { rough: 1 }), g, [-3.6 + i * 1.8, -0.15, fz + 0.4], null, [1.2, 0.35, 0.5], { cast: false });
  g.wx = wx; g.fz = fz;
  return g;
}

// ------------------------------------------------------------------ PDAM scooter (matic)
export function scooter(parent, pos, ry = 0) {
  const g = grp(parent, pos); g.rotation.y = ry;
  const white = M('#f3f5f8', { rough: 0.35, metal: 0.1 }), blue = M('#1f5fb8', { rough: 0.35, metal: 0.1 }), dark = M('#202329', { rough: 0.6 });
  const chrome = metalM('#cfd3d8');
  const wheels = [];
  [[0.62, 0.27], [-0.58, 0.27]].forEach(([z, r]) => {
    const w = grp(g, [0, r, z]);
    mesh(G.tor(r - 0.08, 0.08, 12, 30), M('#151515', { rough: 0.9 }), w, [0, 0, 0], [0, Math.PI / 2, 0]);
    mesh(G.cyl(r - 0.12, r - 0.12, 0.09, 24), chrome, w, [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 5; i++) mesh(G.box(0.1, 0.03, r * 1.1, 0.01), '#6f747c', w, [0, 0, 0], [i * Math.PI / 5 * 2, 0, 0]);
    mesh(G.cyl(0.05, 0.05, 0.14, 12), '#30343a', w, [0, 0, 0], [0, 0, Math.PI / 2]);
    wheels.push(w);
  });
  mesh(G.cyl(0.13, 0.13, 0.01, 24), chrome, g, [0.08, 0.27, 0.62], [0, 0, Math.PI / 2]); // brake disc
  // rear body (side profile extruded)
  const s = new THREE.Shape();
  s.moveTo(-1.0, 0.52); s.bezierCurveTo(-1.02, 0.7, -0.95, 0.8, -0.82, 0.82); s.lineTo(-0.12, 0.8);
  s.quadraticCurveTo(0.02, 0.72, 0.02, 0.44); s.lineTo(0.0, 0.36); s.lineTo(-0.45, 0.34); s.quadraticCurveTo(-0.85, 0.36, -1.0, 0.52);
  const rear = mesh(G.extrude(s, 0.38, 0.04), white, g, [0, 0, 0], [0, -Math.PI / 2, 0]);
  // blue side panels with livery
  [-1, 1].forEach((k) => panel(g, 0.62, 0.26, 500, (c, w, h) => { c.fillStyle = '#1f5fb8'; rr(c, 0, 0, w, h, h * 0.4); c.fill(); txt(c, 'PDAM', w * 0.42, h * 0.52, h * 0.62, '#fff', 900); c.fillStyle = '#7fc4ff'; c.beginPath(); c.arc(w * 0.85, h * 0.5, h * 0.22, 0, 7); c.fill(); }, { lit: true, pos: [k * 0.235, 0.6, -0.5], rot: [0, k * Math.PI / 2, 0] }));
  // floorboard
  mesh(G.box(0.36, 0.06, 0.62, 0.02), dark, g, [0, 0.36, 0.22]);
  // front apron / leg shield
  const f = new THREE.Shape();
  f.moveTo(0.42, 0.34); f.quadraticCurveTo(0.7, 0.55, 0.66, 1.05); f.lineTo(0.52, 1.08); f.quadraticCurveTo(0.5, 0.6, 0.3, 0.38); f.lineTo(0.42, 0.34);
  mesh(G.extrude(f, 0.44, 0.04), blue, g, [0, 0, 0], [0, -Math.PI / 2, 0]);
  // front fender
  mesh(G.tor(0.32, 0.05, 8, 18, Math.PI * 0.75), white, g, [0, 0.27, 0.62], [0, Math.PI / 2, Math.PI * 0.2]);
  // fork + steering column + handlebar cover + headlight
  [-1, 1].forEach((k) => mesh(G.cyl(0.025, 0.025, 0.7, 10), chrome, g, [k * 0.09, 0.62, 0.66], [-0.25, 0, 0]));
  mesh(G.cyl(0.04, 0.04, 0.5, 10), '#333', g, [0, 0.92, 0.6], [-0.25, 0, 0]);
  mesh(G.box(0.42, 0.14, 0.22, 0.05), white, g, [0, 1.15, 0.58]);
  mesh(G.tube([[-0.36, 1.17, 0.55], [-0.2, 1.2, 0.56], [0.2, 1.2, 0.56], [0.36, 1.17, 0.55]], 0.018, 12, 8), chrome, g);
  [-1, 1].forEach((k) => {
    mesh(G.cyl(0.026, 0.026, 0.12, 10), '#111', g, [k * 0.39, 1.17, 0.55], [0, 0, Math.PI / 2]);
    mesh(G.cyl(0.008, 0.008, 0.24, 6), '#222', g, [k * 0.25, 1.32, 0.55], [0, 0, k * -0.35]);
    mesh(G.sph(0.06, 14, 10), chrome, g, [k * 0.3, 1.44, 0.55], null, [1, 0.7, 0.3]);
  });
  mesh(G.lathe([[0, 0.06], [0.07, 0.05], [0.09, 0], [0, -0.02]], 18), M('#fffbe8', { emissive: '#fff3c2', ei: 0.8, rough: 0.1 }), g, [0, 1.14, 0.7], [Math.PI / 2, 0, 0]);
  mesh(G.box(0.12, 0.05, 0.02, 0.01), M('#ff9a2a', { emissive: '#ff9a2a', ei: 0.6 }), g, [0.17, 1.12, 0.69]);
  // seat, grab rail, tail light, plate, exhaust
  mesh(G.box(0.34, 0.1, 0.72, 0.05), M('#1b1c20', { rough: 0.55 }), g, [0, 0.87, -0.48]);
  mesh(G.tube([[-0.16, 0.86, -0.75], [-0.17, 0.9, -0.95], [0, 0.92, -1.02], [0.17, 0.9, -0.95], [0.16, 0.86, -0.75]], 0.018, 16, 6), '#2c2f35', g);
  mesh(G.box(0.24, 0.07, 0.04, 0.02), M('#d6261f', { emissive: '#d6261f', ei: 0.6 }), g, [0, 0.7, -1.01]);
  panel(g, 0.26, 0.09, 600, (c, w, h) => { c.fillStyle = '#111'; rr(c, 0, 0, w, h, h * 0.15); c.fill(); txt(c, 'AR 1 PDAM', w / 2, h / 2, h * 0.6, '#fff', 800); }, { pos: [0, 0.52, -1.02], rot: [0, Math.PI, 0] });
  mesh(G.cyl(0.05, 0.06, 0.55, 12), chrome, g, [0.19, 0.32, -0.62], [Math.PI / 2 - 0.1, 0, 0]);
  mesh(G.box(0.02, 0.1, 0.4, 0.01), '#2a2a2a', g, [0.24, 0.34, -0.6]);
  // toolbox for sticker roll
  const box = grp(g, [0, 0.95, -0.95]);
  mesh(G.box(0.36, 0.26, 0.3, 0.04), blue, box, [0, 0.13, 0]);
  panel(box, 0.3, 0.12, 600, (c, w, h) => txt(c, 'PDAM', w / 2, h / 2, h * 0.7, '#fff'), { lit: true, pos: [0, 0.14, -0.152], rot: [0, Math.PI, 0] });
  g.wheels = wheels;
  return g;
}

// ------------------------------------------------------------------ giant sandworm
export function sandworm(parent, pos) {
  const g = grp(parent, pos);
  const skinTex = ctex(512, 512, (c, w, h) => {
    c.fillStyle = '#8e735a'; c.fillRect(0, 0, w, h);
    const R = rng(17);
    for (let i = 0; i < 900; i++) { const x = R() * w, y = R() * h; c.fillStyle = `rgba(${R() > 0.5 ? '60,42,30' : '190,160,125'},${0.06 + R() * 0.14})`; c.beginPath(); c.ellipse(x, y, 6 + R() * 26, 3 + R() * 8, R() * 0.4, 0, 7); c.fill(); }
    for (let y = 0; y < h; y += 32) { c.fillStyle = 'rgba(40,28,20,.35)'; c.fillRect(0, y, w, 4); c.fillStyle = 'rgba(210,180,140,.18)'; c.fillRect(0, y + 4, w, 3); }
    for (let i = 0; i < 160; i++) { c.strokeStyle = 'rgba(45,30,20,.3)'; c.lineWidth = 1 + R() * 2; c.beginPath(); const x = R() * w, y = R() * h; c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 40, y + R() * 24); c.stroke(); }
  }, { repeat: [3, 1] });
  const skin = M('#ffffff', { map: skinTex, bump: skinTex, bumpScale: 3, rough: 0.95 });
  const curve = new THREE.CatmullRomCurve3([V(0, -26, 0), V(0, -10, 0), V(0, 3, 0), V(0, 8.5, 0.6), V(0, 12.4, 2.6), V(0, 14.6, 5.6), V(0, 15.0, 8.6)]);
  const segG = G.lathe([[0.9, -0.5], [0.97, -0.38], [1.0, -0.15], [1.0, 0.1], [0.97, 0.32], [0.92, 0.5]], 30);
  const N = 34, L = curve.getLength(), up = V(0, 1, 0);
  const segs = [];
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    const R0 = lerp(3.3, 2.75, Math.pow(u, 1.6));
    const m = mesh(segG, skin, g, [p.x, p.y, p.z], null, [R0, (L / N) * 1.18, R0]);
    m.quaternion.setFromUnitVectors(up, t);
    segs.push(m);
  }
  // mouth at the end of the curve
  const end = curve.getPointAt(1), tan = curve.getTangentAt(1);
  const head = grp(g, [end.x, end.y, end.z]); head.quaternion.setFromUnitVectors(up, tan);
  const Rm = 2.75;
  mesh(G.tor(Rm * 0.96, 0.32, 12, 40), skin, head, [0, 0, 0], [Math.PI / 2, 0, 0]);
  // throat
  const throat = M('#3a1712', { side: THREE.BackSide, rough: 0.6, emissive: '#2a0806', ei: 0.6 });
  mesh(G.cyl(Rm * 0.9, Rm * 0.35, 5, 30, true), throat, head, [0, -2.5, 0]);
  mesh(G.cyl(Rm * 0.35, Rm * 0.35, 0.05, 20), M('#140504'), head, [0, -4.9, 0]);
  // tooth rings
  const toothM = M('#efe5cf', { rough: 0.35, emissive: '#3a3020', ei: 0.3 });
  [[Rm * 0.86, 0.75, 40, 0.0], [Rm * 0.68, 0.55, 32, -0.9], [Rm * 0.5, 0.42, 26, -1.9], [Rm * 0.38, 0.32, 20, -3.0]].forEach(([r, len, n, y]) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const t = mesh(G.cone(0.07 * len / 0.5, len, 5), toothM, head, [Math.cos(a) * r, y, Math.sin(a) * r], null, null, { cast: false });
      t.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a), -0.55, -Math.sin(a)).normalize());
    }
  });
  // three petals (jaw flaps) hinged on the rim, studded with teeth inside
  const petals = [];
  for (let k = 0; k < 3; k++) {
    const mid = (k / 3) * Math.PI * 2 + Math.PI / 6;
    const hinge = grp(head, [Math.cos(mid) * Rm, 0, Math.sin(mid) * Rm]);
    hinge.rotation.y = -mid; // local +x now points outward radially
    const inner = grp(hinge, [0, 0, 0]);
    const pg = new THREE.SphereGeometry(Rm * 1.02, 20, 12, Math.PI - Math.PI / 3 + 0.05, (Math.PI * 2) / 3 - 0.1, 0, Math.PI / 2);
    pg.translate(-Rm, 0, 0);
    mesh(pg, M('#ffffff', { map: skinTex, bump: skinTex, bumpScale: 3, rough: 0.95, side: THREE.DoubleSide }), inner, [0, 0, 0]);
    // teeth on the inside of the petal
    for (let r = 0; r < 3; r++) for (let j = 0; j < 7; j++) {
      const th = 0.35 + r * 0.32, ph = Math.PI - Math.PI / 3 + 0.2 + (j / 6) * ((Math.PI * 2) / 3 - 0.4);
      const R1 = Rm * 0.96;
      const x = -R1 * Math.cos(ph) * Math.sin(th) - Rm, z = R1 * Math.sin(ph) * Math.sin(th), y = R1 * Math.cos(th);
      const t = mesh(G.cone(0.08, 0.5 - r * 0.08, 5), toothM, inner, [x, y, z], null, null, { cast: false });
      const target = V(-Rm, 0.0, 0).sub(V(x, y, z)).normalize();
      t.quaternion.setFromUnitVectors(V(0, 1, 0), target);
    }
    petals.push(hinge);
  }
  // rotate so a petal opening is about the local z axis: hinge rotation around local z by -angle opens outward
  g.setMouth = (o) => petals.forEach((h, k) => { h.children[0].rotation.z = -lerp(0, 2.15, o); });
  g.setMouth(0);
  g.segs = segs; g.head = head; g.curve = curve;
  return g;
}

// ------------------------------------------------------------------ Harkonnen-ish dropship (original design)
export function dropship(parent, pos) {
  const g = grp(parent, pos);
  const hull = M('#2c2d33', { metal: 0.55, rough: 0.45 }), hull2 = M('#3d3e46', { metal: 0.55, rough: 0.45 }), red = M('#c2271d', { emissive: '#c2271d', ei: 0.9 });
  const body = grp(g, [0, 3.2, 0]);
  const prof = [[0, -8], [1.6, -7.8], [2.6, -6.5], [3.0, -3], [3.0, 2.5], [2.6, 5], [1.7, 6.8], [0.6, 7.6], [0, 7.7]];
  mesh(G.lathe(prof, 6), M('#2c2d33', { metal: 0.55, rough: 0.45, flat: true }), body, [0, 0, 0], [Math.PI / 2, 0, Math.PI / 6]);
  // armour ribs
  for (let i = 0; i < 7; i++) mesh(new THREE.CylinderGeometry(3.08, 3.08, 0.25, 6, 1, true), M('#3d3e46', { metal: 0.55, rough: 0.45, flat: true, side: THREE.DoubleSide }), body, [0, 0, -5 + i * 1.3], [Math.PI / 2, Math.PI / 6, 0]);
  // dorsal spine + fins
  mesh(G.box(1.2, 0.9, 11, 0.15), hull2, body, [0, 2.9, -0.8]);
  [-1, 1].forEach((k) => {
    const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(3.2, -1.2); fin.lineTo(3.4, -2.6); fin.lineTo(0, -3.4); fin.lineTo(0, 0);
    mesh(G.extrude(fin, 0.18, 0.04), hull2, body, [k * 2.6, 0.6, -3.4], [Math.PI / 2, 0, k > 0 ? 0 : Math.PI]);
  });
  // cockpit windows
  mesh(G.box(2.2, 0.35, 0.1, 0.05), red, body, [0, 1.2, 6.6], [-0.5, 0, 0]);
  [-1, 1].forEach((k) => { for (let i = 0; i < 6; i++) mesh(G.box(0.08, 0.25, 0.6, 0.02), red, body, [k * 2.98, 0.9, -3.5 + i * 1.3], null, null, { cast: false }); });
  // greebles
  const R = rng(9);
  for (let i = 0; i < 40; i++) mesh(G.box(0.3 + R() * 0.6, 0.12, 0.3 + R() * 0.8, 0.03), hull2, body, [(R() - 0.5) * 2.4, 2.55 + R() * 0.2, -6 + R() * 11]);
  // engine pods
  const pods = [];
  [[-3.6, 1.0, -4.5], [3.6, 1.0, -4.5], [-3.6, 1.0, 3.2], [3.6, 1.0, 3.2]].forEach(([x, y, z]) => {
    const p = grp(body, [x, y, z]);
    mesh(G.box(1.4, 0.4, 0.8, 0.08), hull2, p, [-Math.sign(x) * 0.7, 0, 0]);
    mesh(G.lathe([[0, -1.4], [0.6, -1.3], [0.8, -0.8], [0.85, 0.8], [0.7, 1.4], [0.55, 1.5]], 18), hull, p, [Math.sign(x) * 0.35, 0, 0]);
    const glow = mesh(G.cyl(0.6, 0.6, 0.05, 18), M('#ff8a3a', { emissive: '#ff7a2a', ei: 2 }), p, [Math.sign(x) * 0.35, -1.42, 0], null, null, { cast: false });
    pods.push(glow);
  });
  // landing legs
  [[-2.2, -5], [2.2, -5], [-2.2, 4], [2.2, 4]].forEach(([x, z]) => {
    mesh(G.cyl(0.14, 0.18, 3.0, 10), '#46474f', g, [x, 1.5, z], [0, 0, x > 0 ? -0.15 : 0.15]);
    mesh(G.cyl(0.6, 0.7, 0.15, 12), '#2a2a30', g, [x * 1.1, 0.08, z]);
  });
  // front ramp, hinged at the bottom of the nose
  const ramp = grp(g, [0, 1.0, 6.2]);
  const rampIn = grp(ramp, [0, 0, 0]);
  mesh(G.box(2.4, 2.8, 0.18, 0.05), hull2, rampIn, [0, 1.4, 0]);
  for (let i = 0; i < 8; i++) mesh(G.box(2.2, 0.06, 0.06, 0.02), '#1a1a1e', rampIn, [0, 0.25 + i * 0.32, -0.1]);
  // interior glow (visible when ramp opens)
  mesh(G.box(2.3, 2.6, 0.1, 0.02), M('#ff5a3a', { emissive: '#b2281c', ei: 1.0 }), g, [0, 2.3, 5.4], null, null, { cast: false });
  g.ramp = ramp; g.pods = pods;
  // banner emblem (an original fist sigil)
  panel(body, 2.2, 2.2, 200, (c, w, h) => {
    c.fillStyle = '#9d1b14'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.52; c.lineTo(w / 2 + Math.cos(a) * w * 0.48, h / 2 + Math.sin(a) * h * 0.48); } c.fill();
    c.fillStyle = '#16161a'; rr(c, w * 0.32, h * 0.3, w * 0.36, h * 0.34, w * 0.06); c.fill();
    for (let i = 0; i < 4; i++) { rr(c, w * (0.32 + i * 0.09), h * 0.22, w * 0.08, h * 0.14, w * 0.03); c.fill(); }
    c.fillRect(w * 0.42, h * 0.62, w * 0.16, h * 0.18);
  }, { lit: true, pos: [3.05, 0.9, 1.6], rot: [0, Math.PI / 2, 0] });
  return g;
}

/** instanced particle cloud helper: n small icos; update(fn(i)->{x,y,z,s} or null) */
export function particles(parent, n, r, color, o = {}) {
  const geo = new THREE.IcosahedronGeometry(r, o.detail ?? 0);
  const im = new THREE.InstancedMesh(geo, M(color, { rough: 1, flat: true, emissive: o.emissive, ei: o.ei, opacity: o.opacity, unique: !!o.opacity }), n);
  im.castShadow = !!o.cast; im.receiveShadow = false; im.frustumCulled = false;
  (parent).add(im);
  const d = new THREE.Object3D();
  im.set = (fn) => {
    let any = false;
    for (let i = 0; i < n; i++) {
      const q = fn(i);
      if (!q) { d.position.set(0, -999, 0); d.scale.setScalar(0.0001); }
      else { d.position.set(q.x, q.y, q.z); d.scale.setScalar(q.s ?? 1); d.rotation.set(i, i * 1.3, 0); any = true; }
      d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    }
    im.instanceMatrix.needsUpdate = true; im.visible = any;
  };
  return im;
}

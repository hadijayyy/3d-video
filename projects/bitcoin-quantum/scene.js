// "Bitcoin anjlok 16%" — one dusk world the camera travels through:
// market plaza (giant ₿ coin + candlestick wall + LONG traders) -> vault with padlock (hacker / government ruled out)
// -> quantum computer -> NSA + AI chip scanning the crypto shield -> back to the bleeding market
// -> liquidation dominoes on the front lawn -> vault again (not hacked yet, adapt?) -> final pull-out.
import { ease, prog, lerp, clamp01, rng, THREE } from '/engine/stage.js';

const S = {};
const GOLD = '#f2a900', GOLD_D = '#c98a00', RED = '#E5484D', GREEN = '#2fb27a', CYAN = '#5ef0ff';
// stations
const VX = 16, VZ = -2.5;            // vault (front face z = VZ + 2)
const LOCK = [VX, 1.75, 0.0];        // padlock body centre
const HKX = 12.6, HKZ = 2.3;         // hacker
const GVX = 10.6, GVZ = -4.2;        // government building
const QX = 20.6, QZ = -1.8;          // quantum computer
const NX = 28.2, NZ = -3.2;          // NSA building
const SH = [31.6, 2.1, -0.8];        // crypto shield next to NSA
const CHIP = [30.2, 4.6, 0.2];       // AI chip
// market chart: price -> y on the candle wall
const PZ = -5.0, PY0 = 0.9, PY1 = 8.2, PMIN = 40000, PMAX = 72000;
const py = (p) => PY0 + ((p - PMIN) / (PMAX - PMIN)) * (PY1 - PY0);
// candle closes (k$): 14 history + 3 crash (anjlok) + 2 more (berdarah)
const CL = [58, 60.5, 59, 62.5, 64, 63, 66.5, 68.5, 67, 65, 62, 59.5, 58.8, 56, 53.2, 49.5, 46.2, 44.7, 45.6, 44.7].map((k) => k * 1000);
const CX0 = -6.2, CDX = 0.66;
const candleX = (i) => CX0 + i * CDX;
// dominoes
const DN = 17, DX = 3.2, DZ0 = 4.8, DDZ = 0.72, DH = 1.7, DT = 0.26;
const SHORTS = [[6.0, 7.2], [6.0, 8.2], [6.0, 9.2]];

function coinFace(g, w, h, q) {
  g.fillStyle = q.face || GOLD; g.beginPath(); g.arc(w / 2, h / 2, w * 0.5, 0, 7); g.fill();
  g.strokeStyle = q.ring || GOLD_D; g.lineWidth = w * 0.045; g.beginPath(); g.arc(w / 2, h / 2, w * 0.41, 0, 7); g.stroke();
  g.fillStyle = q.ink || '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${w * 0.62}px Inter, Arial, sans-serif`; g.fillText('₿', w / 2, h / 2 + w * 0.03);
}
function billboard(g, w, h, q) {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0c1220'); grd.addColorStop(1, '#162238');
  g.fillStyle = grd; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.12); g.fill();
  g.strokeStyle = q.edge || '#2b3a55'; g.lineWidth = h * 0.04; g.stroke();
  g.textBaseline = 'middle';
  g.fillStyle = '#9fb0c8'; g.font = `700 ${h * 0.17}px Inter, Arial`; g.textAlign = 'left';
  g.fillText(q.top || 'BTC / USD', w * 0.05, h * 0.2);
  g.fillStyle = '#ffffff'; g.font = `900 ${h * 0.42}px Inter, Arial`;
  g.fillText(q.price || '', w * 0.05, h * 0.62);
  if (q.chg) { g.fillStyle = q.chgCol || RED; g.textAlign = 'right'; g.font = `900 ${h * 0.3}px Inter, Arial`; g.fillText(q.chg, w * 0.95, h * 0.62); }
}
function shieldPaint(g, w, h, q) {
  g.fillStyle = q.col || '#3b7dd8';
  g.beginPath(); g.moveTo(w * 0.5, h * 0.02); g.lineTo(w * 0.95, h * 0.16); g.lineTo(w * 0.9, h * 0.55);
  g.quadraticCurveTo(w * 0.82, h * 0.85, w * 0.5, h * 0.98); g.quadraticCurveTo(w * 0.18, h * 0.85, w * 0.1, h * 0.55);
  g.lineTo(w * 0.05, h * 0.16); g.closePath(); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = w * 0.035; g.stroke();
  // padlock icon
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(w * 0.32, h * 0.42, w * 0.36, h * 0.26, w * 0.04); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = w * 0.06; g.beginPath(); g.arc(w * 0.5, h * 0.42, w * 0.12, Math.PI, 0); g.stroke();
  g.fillStyle = q.col || '#3b7dd8'; g.beginPath(); g.arc(w * 0.5, h * 0.53, w * 0.04, 0, 7); g.fill();
  g.font = `900 ${w * 0.1}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
  g.fillText('KRIPTOGRAFI', w * 0.5, h * 0.27);
}
function warnPaint(g, w, h) {
  g.fillStyle = '#F5B82E'; g.strokeStyle = '#1b1b1b'; g.lineWidth = w * 0.05; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(w * 0.5, h * 0.06); g.lineTo(w * 0.95, h * 0.92); g.lineTo(w * 0.05, h * 0.92); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#1b1b1b'; g.font = `900 ${h * 0.56}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', w * 0.5, h * 0.62);
}
function keyhole(g, w, h) {
  g.fillStyle = '#3a2a00'; g.beginPath(); g.arc(w / 2, h * 0.38, w * 0.2, 0, 7); g.fill();
  g.beginPath(); g.moveTo(w * 0.42, h * 0.45); g.lineTo(w * 0.58, h * 0.45); g.lineTo(w * 0.66, h * 0.9); g.lineTo(w * 0.34, h * 0.9); g.closePath(); g.fill();
}
function stampPaint(g, w, h) {
  g.strokeStyle = RED; g.lineWidth = h * 0.08; g.beginPath(); g.roundRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88, h * 0.12); g.stroke();
  g.fillStyle = RED; g.font = `900 ${h * 0.36}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('CRYPTO', w / 2, h * 0.33); g.fillText('DILARANG', w / 2, h * 0.7);
}

function coin(st, parent, r, th, pos) {
  const g = st.group(parent, pos);
  const c = st.cyl(r, r, th, GOLD, { parent: g, seg: 28, metalness: 0.35, roughness: 0.45 }); c.rotation.x = Math.PI / 2;
  const rim = st.cyl(r * 1.02, r * 1.02, th * 0.6, GOLD_D, { parent: g, seg: 28 }); rim.rotation.x = Math.PI / 2;
  st.textPlane('', r * 2, r * 2, { parent: g, pos: [0, 0, th / 2 + 0.01], draw: coinFace });
  st.textPlane('', r * 2, r * 2, { parent: g, pos: [0, 0, -th / 2 - 0.01], rotY: Math.PI, draw: coinFace });
  return g;
}
function bigX(st, pos, s = 1) {
  const g = st.group(null, pos);
  [0.785, -0.785].forEach((a) => { const b = st.box(2.2 * s, 0.34 * s, 0.2, RED, { parent: g, emissive: '#5a0000' }); b.rotation.z = a; });
  g.visible = false; return g;
}
const torus = (st, R, r, color, arc = Math.PI * 2, o = {}) => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, 24, arc), st.mat(color, o));
  m.castShadow = true; return st.add(m, o.parent);
};
const popScale = (obj, s) => { obj.visible = s > 0.001; obj.scale.setScalar(Math.max(0.001, s)); };

export function build(st) {
  const box = (w, h, d, c, pos, o = {}) => st.box(w, h, d, c, { pos, ...o });
  const R = rng(11);

  // ---------------- world ----------------
  st.terrain(78, 42, { pos: [14, 0, -3], soil: 1.0, rock: 1.6 });
  // dusk skyline far back
  for (let i = 0; i < 26; i++) {
    const h = 5 + R() * 14, w = 2.2 + R() * 2.5, x = -26 + i * 3.1 + R(), z = -30 - R() * 8;
    box(w, h, 2.5, i % 2 ? '#2a3150' : '#323a5c', [x, h / 2, z], { r: 0.05, cast: false });
    for (let k = 0; k < 4; k++) if (R() > 0.4) box(0.35, 0.35, 0.05, '#ffcf6b', [x - w / 4 + (k % 2) * w / 2, 2 + R() * (h - 3), z + 1.28], { r: 0, cast: false, emissive: '#ffb020', emissiveIntensity: 0.8 });
  }
  for (let i = 0; i < 5; i++) st.cloud(-22 + i * 13, 17 + (i % 3) * 3, -36 - (i % 2) * 6, 1.6 + (i % 3) * 0.4);
  [[-9, -9], [-8, 3], [9, -10], [8.5, 4], [24.5, -8], [35, -6], [35.5, 2], [19, -9], [-9.5, 9]].forEach(([x, z], i) => st.tree(x, z, 0.9 + (i % 3) * 0.15, { leaf: '#3f8f55' }));
  // plaza floor
  box(15, 0.08, 9, '#8b95a5', [0, 0.04, -1.5], { r: 0.02 });
  box(13, 0.08, 9, '#8b95a5', [VX + 1.5, 0.04, -0.5], { r: 0.02 });

  // ---------------- market: candle wall ----------------
  box(14.2, 9.4, 0.35, '#141b2b', [0, 4.9, PZ - 0.45]);
  for (let i = 1; i < 6; i++) box(13.6, 0.03, 0.05, '#27344d', [0, 0.9 + i * 1.45, PZ - 0.25], { r: 0, cast: false });
  [-1, 1].forEach((s) => box(0.4, 9.8, 0.6, '#2b3448', [s * 7.2, 4.9, PZ - 0.45]));
  S.candles = CL.map((c, i) => {
    const o = i ? CL[i - 1] : c - 1500, up = c >= o;
    const y0 = py(Math.min(o, c)), y1 = py(Math.max(o, c)), hh = Math.max(0.12, y1 - y0);
    const g = st.group(null, [candleX(i), 0, PZ]);
    const col = up ? GREEN : RED;
    box(0.42, hh, 0.3, col, [0, y0 + hh / 2, 0], { parent: g, r: 0.03, emissive: up ? '#0a3a24' : '#4a0d10' });
    const wl = py(Math.min(o, c) - 900), wh = py(Math.max(o, c) + 900);
    box(0.07, wh - wl, 0.07, col, [0, (wl + wh) / 2, 0], { parent: g, r: 0 });
    return { g, top: py(Math.max(o, c)), close: py(c) };
  });
  S.bill = st.textPlane('', 6.4, 1.7, { pos: [2.7, 8.95, PZ - 0.05], draw: billboard, price: '$53.200' });
  box(6.7, 2.0, 0.25, '#0b0f18', [2.7, 8.95, PZ - 0.22]);
  S.pool = box(1, 1, 1, '#a3121e', [0, 0.09, PZ + 1.2], { r: 0, unique: true, opacity: 0.92, roughness: 0.2, flat: false });
  S.drips = []; for (let i = 0; i < 10; i++) S.drips.push(st.ico(0.09, '#c4162a', { pos: [0, -5, 0], cast: false }));

  // ---------------- market: giant coin on pedestal ----------------
  box(3.6, 0.7, 2.2, '#3a4255', [0, 0.35, 0]);
  box(3.9, 0.12, 2.5, '#5b6478', [0, 0.72, 0], { r: 0.02 });
  S.coin = coin(st, null, 2.1, 0.45, [0, 2.95, 0]);
  S.coinCracks = [[[-0.2, 1.9], [0.1, 1.1], [-0.25, 0.5], [0.2, -0.2], [-0.1, -0.9]], [[0.1, 1.1], [0.8, 0.8], [1.3, 1.1]], [[0.2, -0.2], [1.0, -0.6]]];
  S.qmark = st.textPlane('?', 1.6, 2.0, { fg: '#F5B82E', font: 380, pos: [0, 6.9, 0.3] });
  S.qmark.visible = false;

  // ---------------- market: LONG traders on pillars ----------------
  S.traders = [[-4.4, 1.2, 1.9], [-3.0, 2.6, 1.3], [3.0, 2.6, 1.5], [4.4, 1.2, 2.0], [-1.9, 3.9, 0.9], [1.9, 3.9, 1.0]].map(([x, z, h], i) => {
    const pil = box(0.9, 1, 0.9, GREEN, [x, 0.5, z], { unique: true, r: 0.05 });
    const tag = st.textPlane('LONG ▲', 0.84, 0.3, { fg: '#ffffff', font: 46, pos: [x, 0, z + 0.46] });
    const p = st.person(x, z, { shirt: ['#3E8BFF', '#e0a33a', '#8e44ad', '#1abc9c', '#e67e22', '#d35400'][i], s: 0.9 });
    p.rotation.y = (x < 0 ? 0.25 : -0.25);
    return { pil, tag, p, x, z, h, side: x < 0 ? 1 : -1 };
  });

  // ---------------- vault + padlock ----------------
  box(5.4, 4.4, 4, '#4a5260', [VX, 2.2, VZ]);
  box(5.7, 0.35, 4.3, '#3a414d', [VX, 4.55, VZ], { r: 0.04 });
  const door = st.cyl(1.7, 1.7, 0.22, '#8a94a3', { pos: [VX, 2.2, VZ + 2.05], seg: 24 }); door.rotation.x = Math.PI / 2;
  const doorIn = st.cyl(1.25, 1.25, 0.26, '#6f7887', { pos: [VX, 2.2, VZ + 2.08], seg: 24 }); doorIn.rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) { const s = box(2.3, 0.14, 0.14, '#c9ced6', [VX, 2.2, VZ + 2.25], { r: 0.03 }); s.rotation.z = k * Math.PI / 3; }
  st.textPlane('VAULT', 1.8, 0.4, { bg: '#1c2230', pos: [VX, 4.0, VZ + 2.02] });
  S.lock = st.group(null, LOCK);
  S.lockBody = box(1.6, 1.3, 0.55, '#e3a72f', [0, 0, 0], { parent: S.lock, r: 0.12, unique: true, metalness: 0.4, roughness: 0.45 });
  st.textPlane('', 0.42, 0.62, { parent: S.lock, pos: [0, -0.05, 0.285], draw: keyhole });
  S.shackle = st.group(S.lock, [0, 0.62, 0]);
  [-0.5, 0.5].forEach((x) => st.cyl(0.13, 0.13, 0.5, '#c9ced6', { parent: S.shackle, pos: [x, 0.22, 0], metalness: 0.6, roughness: 0.3 }));
  torus(st, 0.5, 0.13, '#c9ced6', Math.PI, { parent: S.shackle, metalness: 0.6, roughness: 0.3 }).position.y = 0.47;
  S.lockCracks = [[[-0.1, 0.62, 0.29], [0.1, 0.25, 0.29], [-0.15, -0.05, 0.29], [0.12, -0.4, 0.29], [-0.05, -0.64, 0.29]], [[0.1, 0.25, 0.29], [0.55, 0.12, 0.29], [0.79, 0.3, 0.29]], [[-0.15, -0.05, 0.29], [-0.6, -0.25, 0.29]]];
  // bitcoin stacks in front of the vault
  S.stacks = [[VX - 2.1, 1.0, 6], [VX + 2.1, 1.0, 4]].map(([x, z, n]) => {
    const g = st.group(null, [x, 0.08, z]);
    for (let k = 0; k < n; k++) { const c = st.cyl(0.42, 0.42, 0.13, GOLD, { parent: g, seg: 18, pos: [(k % 2) * 0.04, 0.07 + k * 0.14, 0], metalness: 0.3, roughness: 0.5 }); }
    st.textPlane('', 0.6, 0.6, { parent: g, pos: [0, 0.07 + n * 0.14 + 0.02, 0], draw: coinFace }).rotation.x = -Math.PI / 2;
    return g;
  });
  // safes "disimpan bertahun-tahun"
  S.safes = [['2013', 18.6], ['2017', 20.0], ['2021', 21.4]].map(([yr, x], i) => {
    const g = st.group(null, [x, 0.08, 3.2]);
    box(1.15, 1.15, 1.0, '#5c6675', [0, 0.575, 0], { parent: g, r: 0.08 });
    const d = st.cyl(0.32, 0.32, 0.08, '#aab3bf', { parent: g, pos: [0, 0.6, 0.52], seg: 14 }); d.rotation.x = Math.PI / 2;
    coin(st, g, 0.32, 0.1, [0, 1.48, 0]);
    st.textPlane(yr, 0.9, 0.3, { bg: '#ffffff', fg: '#1b1b1b', parent: g, pos: [0, 1.05, 0.51] });
    return g;
  });

  // ---------------- hacker ----------------
  S.hacker = st.person(HKX, HKZ, { shirt: '#1c1f26', pants: '#20242c', hair: '#0b0b0b' });
  box(0.5, 0.32, 0.46, '#1c1f26', [0, 1.45, -0.05], { parent: S.hacker, r: 0.08 }); // hood
  S.laptop = st.group(S.hacker, [0, 0.98, 0.32]);
  box(0.62, 0.05, 0.42, '#2d333d', [0, 0, 0], { parent: S.laptop, r: 0.01 });
  const scr = st.textPlane('</>', 0.6, 0.38, { bg: '#0b1a12', fg: '#39ff88', font: 52, parent: S.laptop, pos: [0, 0.2, -0.2] }); scr.rotation.x = -0.25;
  S.hacker.rotation.y = 0.65;
  S.xHack = bigX(st, [HKX, 1.4, HKZ + 0.6], 0.9);

  // ---------------- government ----------------
  S.gov = st.group(null, [GVX, 0, GVZ]);
  box(4.4, 0.4, 3.2, '#d8d2c4', [0, 0.2, 0], { parent: S.gov });
  for (let k = 0; k < 4; k++) st.cyl(0.2, 0.22, 2.4, '#efe9dc', { parent: S.gov, pos: [-1.5 + k, 1.6, 1.2], seg: 10 });
  box(3.8, 2.4, 2.2, '#e7e0d0', [0, 1.6, -0.3], { parent: S.gov });
  box(4.6, 0.35, 3.4, '#cfc6b3', [0, 2.95, 0], { parent: S.gov });
  const tri = st.prism(1.6, 1.6, 3.3, 3, '#cfc6b3', { parent: S.gov, pos: [0, 3.3, 0] }); tri.rotation.set(Math.PI / 2, 0, Math.PI / 2); tri.scale.set(1.4, 1, 0.35);
  st.textPlane('PEMERINTAH', 2.6, 0.42, { bg: '#2f3b4c', parent: S.gov, pos: [0, 2.95, 1.71] });
  S.stamp = st.textPlane('', 2.4, 1.2, { draw: stampPaint, parent: S.gov, pos: [0, 1.5, 1.6] });
  S.stamp.rotation.z = 0.12;
  S.xGov = bigX(st, [GVX, 2.1, GVZ + 2.2], 1.3);

  // ---------------- quantum computer ----------------
  S.qc = st.group(null, [QX, 0, QZ]);
  st.cyl(1.25, 1.4, 0.45, '#2b3245', { parent: S.qc, pos: [0, 0.22, 0], seg: 16 });
  [-1, 1].forEach((s) => box(0.18, 5.2, 0.18, '#2b3245', [s * 1.25, 2.6, 0], { parent: S.qc }));
  box(2.8, 0.22, 0.6, '#2b3245', [0, 5.2, 0], { parent: S.qc });
  st.cyl(1.05, 1.05, 0.14, '#e8b04a', { parent: S.qc, pos: [0, 4.95, 0], seg: 20, metalness: 0.6, roughness: 0.35 });
  [[0.95, 4.2], [0.75, 3.4], [0.55, 2.6]].forEach(([r, y]) => {
    st.cyl(r, r, 0.12, '#e8b04a', { parent: S.qc, pos: [0, y, 0], seg: 20, metalness: 0.6, roughness: 0.35 });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; st.cyl(0.035, 0.035, 0.8, '#f3c86a', { parent: S.qc, pos: [Math.cos(a) * r * 0.8, y + 0.4, Math.sin(a) * r * 0.8], seg: 5 }); }
  });
  st.cyl(0.08, 0.3, 0.6, '#e8b04a', { parent: S.qc, pos: [0, 2.2, 0], seg: 10 });
  S.qcore = st.ico(0.34, CYAN, { parent: S.qc, detail: 1, pos: [0, 1.75, 0], unique: true, emissive: CYAN, emissiveIntensity: 1.2, cast: false });
  S.qbits = [0, 1, 2, 3, 4].map(() => st.ico(0.12, CYAN, { parent: S.qc, detail: 1, emissive: CYAN, emissiveIntensity: 1, cast: false }));
  st.textPlane('QUANTUM', 1.9, 0.38, { bg: '#1c2230', fg: CYAN, parent: S.qc, pos: [0, 0.75, 1.42] });
  S.beam = st.cyl(0.11, 0.11, 1, CYAN, { emissive: CYAN, emissiveIntensity: 1.6, unique: true, opacity: 0.85, cast: false, seg: 8 });
  S.beamGlow = st.cyl(0.26, 0.26, 1, CYAN, { emissive: CYAN, emissiveIntensity: 0.8, unique: true, opacity: 0.25, cast: false, seg: 8 });
  // math panel above the padlock + shards
  S.math = st.textPlane('2²⁵⁶', 2.4, 1.0, { bg: '#ffffff', fg: '#1b1b1b', font: 150, pos: [VX, 4.0 + 1.2, 0.6] });
  S.shards = []; for (let i = 0; i < 10; i++) S.shards.push(box(0.4 + R() * 0.3, 0.3 + R() * 0.2, 0.05, '#ffffff', [0, -9, 0], { r: 0, cast: false }));
  S.shardV = S.shards.map(() => [(R() - 0.5) * 6, 1 + R() * 3, R() * 3]);
  // future-proof dome (adaptasi)
  S.dome = st.ico(3.6, CYAN, { detail: 2, unique: true, opacity: 0.2, emissive: '#1a6a80', cast: false, recv: false, flat: false, roughness: 0.1, depthWrite: false });
  S.dome.position.set(VX, 0.3, VZ + 1.2); S.dome.scale.set(1, 0.85, 0.9);

  // ---------------- NSA + AI ----------------
  box(4.6, 3.6, 3.2, '#2b3a55', [NX, 1.8, NZ]);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) box(0.6, 0.42, 0.05, '#9ed0f0', [NX - 1.5 + c, 0.8 + r * 0.9, NZ + 1.62], { r: 0, emissive: '#2a5d80', emissiveIntensity: 0.6 });
  box(4.9, 0.28, 3.5, '#1f2a40', [NX, 3.74, NZ], { r: 0.03 });
  st.textPlane('NSA', 1.8, 0.62, { bg: '#ffffff', fg: '#1f2a40', pos: [NX, 4.3, NZ + 1.3] });
  box(0.12, 0.9, 0.12, '#c9ced6', [NX - 1.4, 4.3, NZ - 0.6]);
  S.dish = st.group(null, [NX - 1.4, 4.85, NZ - 0.6]);
  const dsh = st.cyl(0.75, 0.15, 0.3, '#e8edf2', { parent: S.dish, seg: 14 }); dsh.rotation.x = -0.9;
  S.warn = st.textPlane('', 1.3, 1.15, { draw: warnPaint, pos: [NX + 1.2, 5.3, NZ + 1.2] });
  S.shield = st.textPlane('', 2.4, 2.8, { draw: shieldPaint, pos: SH });
  box(0.12, 2.2, 0.12, '#5b6478', [SH[0], 0.6, SH[2] - 0.1]);
  S.chip = st.group(null, CHIP);
  box(1.3, 0.24, 1.3, '#1f2633', [0, 0, 0], { parent: S.chip, r: 0.05 });
  for (let k = 0; k < 5; k++) [[-0.75, 0], [0.75, 0], [0, -0.75], [0, 0.75]].forEach(([x, z]) =>
    box(x ? 0.22 : 0.08, 0.06, x ? 0.08 : 0.22, '#c9ced6', [x || (-0.48 + k * 0.24), -0.02, z || (-0.48 + k * 0.24)], { parent: S.chip, r: 0 }));
  const ai = st.textPlane('AI', 0.9, 0.9, { bg: '#2c6cf0', fg: '#ffffff', font: 120, parent: S.chip, pos: [0, 0.13, 0] }); ai.rotation.x = -Math.PI / 2;
  S.chip.rotation.x = 0.75;
  S.shieldCracks = [[[-0.1, 1.25], [0.15, 0.7], [-0.2, 0.25], [0.1, -0.3], [-0.05, -0.9]], [[0.15, 0.7], [0.7, 0.55], [0.95, 0.85]], [[-0.2, 0.25], [-0.75, 0.1]], [[0.1, -0.3], [0.6, -0.6]]];

  // ---------------- investors (khawatir) ----------------
  S.investors = [[12.6, 3.6, '#c0392b'], [13.7, 4.4, '#2e86de'], [14.9, 3.9, '#16a085'], [16.0, 4.6, '#8e44ad']].map(([x, z, c]) => {
    const p = st.person(x, z, { shirt: c }); p.rotation.y = (x - 14.3) * -0.15; return p;
  });

  // ---------------- liquidation lawn: dominoes ----------------
  S.dom = [];
  for (let i = 0; i < DN; i++) {
    const z = DZ0 + i * DDZ;
    const piv = st.group(null, [DX, 0.02, z + DT / 2]);
    const b = box(1.0, DH, DT, GREEN, [0, DH / 2, -DT / 2], { parent: piv, r: 0.04, unique: true });
    st.textPlane('▲', 0.55, 0.55, { fg: '#ffffff', font: 100, parent: piv, pos: [0, DH * 0.6, 0.005] });
    S.dom.push({ piv, b, z });
  }
  S.shorts = SHORTS.map(([x, z]) => {
    const g = st.group(null, [x, 0.02, z]);
    box(1.0, DH, DT, RED, [0, DH / 2, 0], { parent: g, r: 0.04 });
    st.textPlane('▼', 0.55, 0.55, { fg: '#ffffff', font: 100, parent: g, pos: [0, DH * 0.6, DT / 2 + 0.005] });
    return g;
  });
  // liquidation counter sign
  S.sign = st.group(null, [-1.4, 0, 9.6]);
  [-1.3, 1.3].forEach((x) => box(0.14, 2.4, 0.14, '#5b6478', [x, 1.2, 0], { parent: S.sign }));
  S.counter = st.textPlane('', 3.0, 1.4, { parent: S.sign, pos: [0, 2.6, 0.08], draw: billboard, top: 'LIKUIDASI 24 JAM', price: '$0' });
  box(3.15, 1.55, 0.12, '#0b0f18', [0, 2.6, -0.02], { parent: S.sign });
  S.sign.rotation.y = 0.35;
}

export function update(st, t) {
  const B = (id) => st.B(id), W = (id, w, n) => st.wordT(id, w, n);
  const an = B('anjlok'), lk = B('likuid'), ah = B('aneh'), hk = B('hacker'), lr = B('larang'), qu = B('quantum'), ce = B('cerita'),
    ns = B('nsa'), pc = B('pecah'), kh = B('khawatir'), pr = B('percaya'), nb = B('nasib'), bd = B('berdarah'), hg = B('harga'),
    tr = B('turun'), fu = B('futures'), lg = B('long'), dm = B('domino'), sl = B('salah'), bl = B('belum'), ad = B('adaptasi'), kr = B('krisis');
  const pop = (t0, d = 0.3) => prog(t, t0, t0 + d, ease.out);
  const out = (t0, d = 0.3) => 1 - prog(t, t0, t0 + d);

  // ---------------- camera route ----------------
  const C = {
    COIN: { pos: [2.2, 5.4, 14.5], look: [1.9, 5.0, 0], fov: 40 },
    MARKET: { pos: [3.0, 7.0, 20], look: [0, 5.6, 0], fov: 40 },
    QM: { pos: [0, 8.5, 21], look: [0, 4.8, 0], fov: 40 },
    HACK: { pos: [11.6, 3.6, 12.5], look: [14.0, 1.8, 0.2], fov: 40 },
    GOV: { pos: [9.6, 5.0, 13.5], look: [12.6, 2.2, -1.5], fov: 40 },
    QWIDE: { pos: [18.4, 6.2, 19.5], look: [18.2, 2.6, -1], fov: 40 },
    NSA: { pos: [30.4, 5.4, 15.5], look: [30.0, 2.9, -1.2], fov: 40 },
    INV: { pos: [14.6, 3.6, 12.5], look: [14.8, 1.6, 1.5], fov: 40 },
    LOCK: { pos: [17.0, 3.0, 8.8], look: [VX, 2.2, 0], fov: 38 },
    SAFE: { pos: [19.4, 3.6, 10.5], look: [19.4, 1.1, 2.0], fov: 40 },
    BLEED: { pos: [-1.5, 7.4, 19.5], look: [0.5, 5.8, -3], fov: 42 },
    BILL: { pos: [3.4, 8.2, 13], look: [2.6, 7.0, -4.5], fov: 40 },
    CHART: { pos: [3.0, 7.4, 15.0], look: [2.6, 5.6, -4], fov: 42 },
    DOM: { pos: [10.5, 6.2, 20.5], look: [3.2, 1.0, 9.5], fov: 42 },
    DOM2: { pos: [8.5, 4.2, 18.5], look: [3.2, 0.8, 10.5], fov: 42 },
    VAULT: { pos: [17.6, 4.2, 12], look: [16.4, 2.2, -0.5], fov: 40 },
    DOME: { pos: [20, 6.5, 17.5], look: [17.2, 2.4, -1], fov: 40 },
    FINAL: { pos: [17, 17, 34], look: [8, 2.5, -2], fov: 44 },
  };
  const k = (tt, s) => ({ t: tt, ...C[s] });
  st.cam(t, [
    k(0, 'COIN'), k(W('anjlok', 'dalam'), 'COIN'), k(lk.at(0.25), 'MARKET'), k(lk.e, 'MARKET'), k(ah.at(0.5), 'QM'), k(ah.e, 'QM'),
    k(hk.at(0.25), 'HACK'), k(hk.e, 'HACK'), k(lr.at(0.3), 'GOV'), k(lr.e, 'GOV'), k(qu.at(0.3), 'QWIDE'), k(ce.s, 'QWIDE'),
    k(ns.at(0.12), 'NSA'), k(ns.e, 'NSA'), k(pc.at(0.12), 'QWIDE'), k(pc.e, 'QWIDE'), k(kh.at(0.4), 'INV'), k(kh.e, 'INV'),
    k(pr.at(0.35), 'LOCK'), k(W('nasib', 'bagaimana'), 'LOCK'), k(W('nasib', 'bagaimana') + 1.1, 'SAFE'), k(nb.e, 'SAFE'),
    k(bd.at(0.45), 'BLEED'), k(bd.e, 'BLEED'), k(hg.at(0.3), 'BILL'), k(hg.e, 'BILL'), k(tr.at(0.2), 'CHART'), k(tr.e, 'CHART'),
    k(fu.at(0.3), 'DOM'), k(lg.e, 'DOM'), k(dm.at(0.5), 'DOM2'), k(dm.e, 'DOM2'), k(sl.e, 'VAULT'), k(bl.e, 'VAULT'),
    k(ad.at(0.4), 'DOME'), k(kr.at(0.15), 'DOME'), k(kr.at(0.85), 'FINAL'), k(kr.e + 1, 'FINAL'),
  ]);

  // ---------------- ambient ----------------
  S.qbits.forEach((m, i) => { const a = t * 1.6 + (i / 5) * Math.PI * 2; m.position.set(Math.cos(a) * 1.15, 1.75 + Math.sin(a * 2) * 0.25, Math.sin(a) * 1.15); });
  S.qcore.material.emissiveIntensity = 1.0 + 0.6 * Math.sin(t * 6);
  S.dish.rotation.y = t * 0.6;
  S.chip.position.y = CHIP[1] + Math.sin(t * 2) * 0.12; S.chip.rotation.y = Math.sin(t * 0.8) * 0.3;

  // ---------------- price board ----------------
  const tAnj = W('anjlok', 'anjlok'), tJam = W('anjlok', 'jam');
  const cnt = prog(t, tAnj, tJam + 0.3, ease.inOut);
  const price = Math.round(lerp(53200, 44700, cnt) / 100) * 100;
  const pct = Math.round(lerp(0, 16, cnt));
  const tDes = W('harga', 'desember');
  const t24w = W('turun', '24', 1), inTr = t > tr.s + 0.2 && t < fu.s;
  S.bill.setText('', { draw: billboard, top: inTr ? (t > t24w ? 'BTC / USD · 7 HARI' : 'BTC / USD · 24 JAM') : t > tDes ? 'BTC / USD · 5 DES 2026' : 'BTC / USD · 24 JAM', price: '$' + price.toLocaleString('de-DE'),
    chg: inTr ? (t > t24w ? '▼24%' : '▼16%') : (pct ? `▼${pct}%` : ''), edge: cnt > 0 ? RED : '#2b3a55' });

  // ---------------- candles ----------------
  S.candles.forEach((c, i) => {
    let ts = -1;
    if (i >= 14 && i <= 17) ts = tAnj - 0.1 + (i - 14) * 0.28;
    if (i >= 18) ts = bd.s + 0.1 + (i - 18) * 0.35;
    const p = ts < 0 ? 1 : prog(t, ts, ts + 0.3, ease.out);
    c.g.visible = ts < 0 || t > ts; c.g.position.y = (1 - p) * 2.5;
  });

  // ---------------- giant coin ----------------
  const drop = prog(t, tAnj, tAnj + 0.5, ease.bounce), drop2 = prog(t, bd.s, bd.at(0.5), ease.bounce);
  S.coin.position.y = 2.95 - 0.6 * drop - 0.35 * drop2;
  S.coin.rotation.y = Math.sin(t * 0.9) * 0.28;
  S.coin.rotation.z = drop > 0 && drop < 1 ? Math.sin(t * 30) * 0.03 : 0;
  if (t < lk.at(0.3)) {
    st.arrow([2.6, 6.0, 1.2], [2.6, 3.0, 1.2], { p: pop(tAnj, 0.4), a: out(lk.at(0.2)), width: 12, head: 38 });
    st.label('−16% / 24 jam', [2.6, 6.0, 1.2], { kind: 'red', dx: -40, dy: -20, a: pop(W('anjlok', '16'), 0.3) * out(lk.at(0.2)), leader: false });
  }
  // coin crack in krisis
  const ccr = prog(t, W('krisis', 'krisis'), W('krisis', 'krisis') + 0.8, ease.out);
  if (ccr > 0) S.coinCracks.forEach((c) => st.line(c.map(([x, y]) => [S.coin.position.x + x, S.coin.position.y + y, 0.26]), { color: '#2b0505', width: 7, p: ccr }));

  // ---------------- LONG traders liquidated ----------------
  const tLiq = W('likuid', 'dilikuidasi'), tTr = W('likuid', 'trader');
  S.traders.forEach((tr0, i) => {
    const ts = tLiq + i * 0.09, col = prog(t, ts - 0.15, ts + 0.1), sq = prog(t, ts, ts + 0.35, ease.in);
    const h = tr0.h * (1 - 0.94 * sq);
    tr0.pil.scale.y = h; tr0.pil.position.y = h / 2;
    tr0.pil.material.color.set(GREEN).lerp(new THREE.Color(RED), col);
    tr0.tag.position.y = h * 0.55; tr0.tag.visible = sq < 0.6;
    const fall = prog(t, ts + 0.3, ts + 0.75, ease.gravity);
    tr0.p.position.y = h; tr0.p.rotation.z = tr0.side * 1.45 * fall; tr0.p.position.x = tr0.x - tr0.side * 0.6 * fall;
    tr0.p.arm(sq > 0 ? 2.6 : (t > tTr ? 2.2 + Math.sin(t * 6 + i) * 0.3 : 0.1), sq > 0 ? 2.6 : (t > tTr ? 2.2 : 0.1));
  });
  const lkA = out(ah.s);
  st.label('Bertaruh NAIK', [-1.9, 3.0, 3.9], { kind: 'green', dy: -300, a: pop(W('likuid', 'bertaruh')) * out(tLiq) });
  st.label('$1,8 M dilikuidasi', [0, 1.4, 2.6], { kind: 'red', dy: -560, a: pop(tLiq) * lkA, leader: false });

  // ---------------- "?" ----------------
  const qs = prog(t, W('aneh', 'aneh') - 0.2, W('aneh', 'aneh') + 0.25, ease.back) * out(hk.s + 0.3);
  popScale(S.qmark, qs); S.qmark.rotation.y = Math.sin(t * 2) * 0.3;

  // ---------------- hacker: ruled out ----------------
  const tHk = W('hacker', 'hacker');
  const hkGone = prog(t, lr.e, lr.e + 0.6, ease.in);
  S.hacker.visible = hkGone < 1; S.hacker.position.y = -2.2 * hkGone;
  if (t > hk.s && t < lr.s + 0.3) {
    const bounce = prog(t, hk.at(0.25), hk.at(0.6), ease.out);
    st.arrow([HKX + 0.5, 1.4, HKZ - 0.2], [LOCK[0] - 0.9, LOCK[1], LOCK[2] + 0.3], { p: bounce, a: out(tHk + 0.15), width: 9 });
    st.label('Dibobol?', [HKX, 1.7, HKZ], { kind: 'white', dy: -150, a: pop(hk.at(0.15)) * out(tHk + 0.3) });
  }
  const xh = prog(t, tHk, tHk + 0.3, ease.back) * out(lr.e - 0.1);
  popScale(S.xHack, xh);
  S.lock.position.x = LOCK[0] + (t > tHk - 0.1 && t < tHk + 0.4 ? Math.sin((t - tHk) * 50) * 0.05 : 0);

  // ---------------- government: ruled out ----------------
  const tMel = W('larang', 'melarang');
  popScale(S.stamp, prog(t, tMel - 0.1, tMel + 0.2, ease.back) * out(qu.s + 0.2));
  popScale(S.xGov, prog(t, W('larang', 'crypto'), W('larang', 'crypto') + 0.3, ease.back) * out(qu.at(0.2)));

  // ---------------- quantum computer ----------------
  const tQ = W('quantum', 'quantum');
  const qcS = prog(t, tQ - 0.3, tQ + 0.4, ease.back);
  popScale(S.qc, qcS);
  S.qc.rotation.y = (1 - qcS) * 2;
  if (t > qu.s && t < ce.e) {
    const tAnc = W('quantum', 'mengancam');
    st.label('QUANTUM COMPUTER', [QX, 5.4, QZ], { kind: 'yellow', dy: -70, a: pop(tQ + 0.2) * out(ce.at(0.8)), leader: false });
    st.arrow([QX - 1.3, 2.6, QZ + 0.6], [LOCK[0] + 1.0, LOCK[1] + 0.2, LOCK[2] + 0.3], { p: prog(t, tAnc, tAnc + 0.5, ease.out), a: out(ce.at(0.8)), width: 11 });
    st.label('Ancam keamanan', [LOCK[0], LOCK[1] - 0.6, LOCK[2]], { kind: 'red', dx: -40, dy: -300, a: pop(tAnc + 0.3) * out(ce.at(0.8)) });
  }

  // ---------------- NSA + AI ----------------
  const tMp = W('nsa', 'memperingatkan'), tAI = W('nsa', 'ai'), tKel = W('nsa', 'kelemahan'), tDat = W('nsa', 'data');
  popScale(S.warn, prog(t, tMp - 0.1, tMp + 0.25, ease.back) * out(pc.s + 0.4));
  if (S.warn.visible) S.warn.rotation.z = Math.sin(t * 10) * 0.06;
  popScale(S.chip, prog(t, tAI - 0.2, tAI + 0.25, ease.back) * out(pc.s + 0.4));
  if (t > ns.s && t < pc.s + 0.3) {
    const nA = out(ns.at(0.97));
    st.label('Peringatan NSA', [NX, 4.6, NZ + 1.3], { kind: 'red', dx: -40, dy: -170, a: pop(W('nsa', 'nsa')) * out(tAI - 0.1) * nA });
    if (t > tAI + 0.3) {
      const sw = (t - tAI) * 1.3;
      [0, 1, 2].forEach((j) => {
        const yy = SH[1] + Math.sin(sw + j * 2.1) * 1.0, xx = SH[0] + Math.cos(sw * 0.7 + j * 1.7) * 0.7;
        st.line([[CHIP[0], S.chip.position.y - 0.1, CHIP[2]], [xx, yy, SH[2] + 0.02]], { color: '#F5B82E', dash: '14 10', width: 5, a: 0.9 * nA * pop(tAI + 0.3, 0.4) });
      });
    }
    const crk = prog(t, tKel, tKel + 0.7, ease.out);
    if (crk > 0) S.shieldCracks.forEach((c) => st.line(c.map(([x, y]) => [SH[0] + x, SH[1] + y, SH[2] + 0.02]), { color: RED, width: 7, p: crk, a: nA }));
    st.label('Kelemahan terungkap', [SH[0] + 0.5, SH[1] - 0.5, SH[2]], { kind: 'red', dx: -60, dy: 230, a: pop(tKel + 0.2) * nA });
    st.label('Data digital', [SH[0], SH[1] + 1.3, SH[2]], { kind: 'white', dx: 30, dy: -110, a: pop(tDat) * nA });
  }

  // ---------------- quantum beam breaks the math ----------------
  const tKom = W('pecah', 'komputer'), tMem = W('pecah', 'memecahkan'), tMat = W('pecah', 'matematika'), tAset = W('pecah', 'aset'), tBtc = W('pecah', 'bitcoin');
  const beamP = prog(t, tKom, tKom + 0.7, ease.out) * out(pc.e - 0.2, 0.4);
  const A = new THREE.Vector3(QX, 1.75, QZ), Bv = new THREE.Vector3(LOCK[0] + 0.3, LOCK[1], LOCK[2] + 0.2);
  const E = A.clone().lerp(Bv, beamP), len = A.distanceTo(E);
  [S.beam, S.beamGlow].forEach((m, j) => {
    m.visible = beamP > 0.01; if (!m.visible) return;
    m.position.copy(A).add(E).multiplyScalar(0.5); m.scale.set(1 + (j ? Math.sin(t * 20) * 0.2 : 0), Math.max(0.01, len), 1 + (j ? Math.sin(t * 20) * 0.2 : 0));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), E.clone().sub(A).normalize());
  });
  const mathIn = prog(t, pc.s + 0.1, pc.s + 0.5, ease.back), shat = prog(t, tMat + 0.2, tMat + 1.2, ease.out);
  popScale(S.math, mathIn * (t < tMat + 0.2 ? 1 : 0));
  S.math.position.x = VX + (t > tMem && t < tMat + 0.2 ? Math.sin(t * 60) * 0.06 : 0);
  S.shards.forEach((m, i) => {
    const v = S.shardV[i];
    m.visible = shat > 0 && shat < 1;
    m.position.set(VX + (i % 5 - 2) * 0.45 + v[0] * shat, 5.2 + (i < 5 ? 0.25 : -0.25) + v[1] * shat - 6 * shat * shat, 0.6 + v[2] * shat);
    m.rotation.set(shat * 6 * v[0], shat * 4, shat * 5 * v[1]);
  });
  const lcr = prog(t, tMat + 0.3, tMat + 1.0, ease.out) * out(pc.e, 0.3);
  if (lcr > 0) S.lockCracks.forEach((c) => st.line(c.map(([x, y, z]) => [LOCK[0] + x, LOCK[1] + y, LOCK[2] + z]), { color: '#3a0000', width: 7, p: lcr, a: 1 }));
  if (t > pc.s && t < kh.s + 0.2) {
    const pA = out(pc.at(0.96));
    st.label('Matematika pengaman', [VX, 5.75, 0.6], { kind: 'white', dy: -60, leader: false, a: mathIn * out(tMat + 0.2) * pA });
    st.label('Bisa dipecahkan', [LOCK[0], LOCK[1] + 0.3, LOCK[2]], { kind: 'red', dx: -60, dy: -230, a: pop(tMat + 0.4) * pA });
    st.label('Komputer kuantum', [QX, 4.4, QZ], { kind: 'yellow', dy: -230, a: pop(tKom) * out(tMat + 0.3) * pA });
    st.label('Termasuk Bitcoin', [VX + 2.1, 0.9, 1.0], { kind: 'red', dx: 60, dy: 180, a: pop(tBtc) * pA });
    st.label('Aset digital', [VX - 2.1, 0.9, 1.0], { kind: 'white', dx: -40, dy: 180, a: pop(tAset) * pA });
  }
  S.stacks.forEach((g, i) => { g.position.x = (i ? VX + 2.1 : VX - 2.1) + (t > tBtc && t < pc.e ? Math.sin(t * 40 + i) * 0.04 : 0); });

  // ---------------- investors worried ----------------
  const tKh = W('khawatir', 'khawatir');
  S.investors.forEach((p, i) => {
    const on = t > kh.s - 0.2 && t < pr.at(0.3);
    p.visible = t > kh.s - 0.6 && t < pr.at(0.3);
    p.arm(on ? 2.6 : 0.15, on ? 2.6 : 0.15);
    p.head.position.x = on ? Math.sin(t * 8 + i) * 0.07 : 0;
    st.label('?!', [p.position.x, 1.75, p.position.z], { kind: 'plain', dy: -20, a: pop(tKh - 0.3 + i * 0.08) * out(pr.at(0.3)) });
  });
  st.label('Investor', [14.3, 1.6, 4.1], { kind: 'white', dy: 160, a: pop(kh.s) * out(pr.s) });

  // ---------------- trust: cryptography (percaya) ----------------
  const tKr = W('percaya', 'kriptografinya');
  const glow = t > tKr - 0.2 && t < nb.at(0.35) ? 0.5 + 0.5 * Math.sin((t - tKr) * 6) : 0;
  S.lockBody.material.emissive.set(t > bl.s ? '#0f5a35' : '#7a5200');
  const glowG = t > W('belum', 'belum') && t < ad.s ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  S.lockBody.material.emissiveIntensity = Math.max(glow, glowG) * 0.9;
  if (t > pr.s && t < nb.s + 0.4) {
    const pA = out(nb.s + 0.1);
    st.label('Kriptografi', [LOCK[0] - 0.4, LOCK[1] + 0.2, LOCK[2] + 0.3], { kind: 'yellow', dx: -150, dy: -260, a: pop(tKr) * pA });
    st.label('Alasan dipercaya', [LOCK[0] + 0.5, LOCK[1] - 0.4, LOCK[2] + 0.3], { kind: 'green', dx: 120, dy: 230, a: pop(W('percaya', 'dipercaya')) * pA });
  }

  // ---------------- what if it's broken? (nasib) ----------------
  const tTem = W('nasib', 'ditembus'), tBer = W('nasib', 'bertahun');
  const open = prog(t, tTem - 0.1, tTem + 0.35, ease.back) * out(bd.s, 0.3);
  S.shackle.position.y = 0.62 + open * 0.55; S.shackle.rotation.y = open * 1.2;
  if (t > nb.s && t < bd.s + 0.2) {
    const nA = out(nb.at(0.97));
    st.label('Ditembus?', [LOCK[0], LOCK[1] + 1.2, LOCK[2]], { kind: 'red', dx: 140, dy: -170, a: pop(tTem) * out(W('nasib', 'bagaimana') + 0.4) });
    st.label('Disimpan bertahun-tahun', [20.0, 1.6, 3.2], { kind: 'white', dy: -330, a: pop(W('nasib', 'disimpan')) * nA });
    st.label('?', [20.0, 2.0, 3.2], { kind: 'plain', dy: -150, leader: false, a: pop(tBer) * nA });
  }
  S.safes.forEach((g, i) => {
    popScale(g, prog(t, nb.at(0.35) + i * 0.1, nb.at(0.35) + i * 0.1 + 0.35, ease.back) * out(bd.s + 0.5));
    g.rotation.z = t > tBer && t < nb.e ? Math.sin(t * 30 + i) * 0.04 : 0;
  });

  // ---------------- bleeding market ----------------
  const pool = prog(t, bd.s, bd.at(0.8), ease.out);
  S.pool.visible = pool > 0.01; S.pool.scale.set(Math.max(0.01, 12 * pool), 0.06, Math.max(0.01, 4.5 * pool)); S.pool.position.y = 0.11;
  S.drips.forEach((d, i) => {
    const ci = 14 + (i % 6), c = S.candles[ci];
    const ph = ((t - bd.s) * 0.9 + i * 0.37) % 1;
    d.visible = t > bd.s && t < fu.s;
    d.position.set(candleX(ci), Math.max(0.15, py(CL[ci]) - ph * 5), PZ + 0.2);
  });
  st.label('Pasar berdarah-darah', [0, 1.2, PZ + 2.5], { kind: 'red', dy: -100, a: pop(W('berdarah', 'berdarah')) * out(hg.s) });

  // ---------------- harga + turun ----------------
  if (t > hg.s && t < fu.s) {
    st.label('5 Des 2026', [2.7, 7.9, PZ], { kind: 'yellow', dx: 0, dy: 120, leader: false, a: pop(tDes) * out(tr.s) });
    const t16 = W('turun', '16'), t24 = W('turun', '24', 1);
    const xA = candleX(13.6), xB = candleX(11.6), yEnd = py(44700);
    st.line([[candleX(14), py(53200), PZ + 0.3], [candleX(19) + 0.4, py(53200), PZ + 0.3]], { color: '#ffffff', dash: '10 8', width: 4, a: pop(t16 - 0.3) * out(fu.s) });
    st.arrow([xA, py(53200), PZ + 0.4], [xA, yEnd, PZ + 0.4], { p: prog(t, t16 - 0.2, t16 + 0.4, ease.out), a: out(fu.s), width: 10 });
    st.label('−16% · 24 jam', [xA, py(49000), PZ + 0.4], { kind: 'red', dx: 190, dy: -110, a: pop(t16) * out(fu.s), leader: false });
    st.arrow([xB, py(58800), PZ + 0.4], [xB, yEnd, PZ + 0.4], { p: prog(t, t24 - 0.2, t24 + 0.4, ease.out), a: out(fu.s), width: 10 });
    st.label('−24% · seminggu', [xB, py(52000), PZ + 0.4], { kind: 'red', dx: -200, dy: -110, a: pop(t24) * out(fu.s), leader: false });
  }

  // ---------------- futures: dominoes + counter ----------------
  const tD0 = dm.s + 0.25, tPaksa = W('domino', 'dipaksa');
  S.dom.forEach((d, i) => {
    const ts = fu.s + 0.1 + (i / DN) * 0.5 * fu.d, p = prog(t, ts, ts + 0.3, ease.out);
    d.piv.visible = t > ts;
    d.piv.position.y = 0.02 + (1 - p) * 2.5;
    const tf = tD0 + i * 0.17, last = i === DN - 1;
    const f = prog(t, tf, tf + 0.3, ease.gravity);
    d.piv.rotation.x = f * (last ? 1.5 : 1.12) + (f >= 1 && !last ? Math.sin(clamp01((t - tf - 0.3) / 0.3) * Math.PI) * -0.05 : 0);
    d.b.material.color.set(GREEN).lerp(new THREE.Color(RED), prog(t, tf + 0.1, tf + 0.35));
  });
  S.shorts.forEach((g, i) => { const ts = lg.s + 0.2 + i * 0.12, p = prog(t, ts, ts + 0.3, ease.out); g.visible = t > ts; g.position.y = 0.02 + (1 - p) * 2.5; });
  const sgn = prog(t, fu.s, fu.at(0.2), ease.back);
  popScale(S.sign, sgn);
  const t21 = W('futures', '21');
  const amt = prog(t, fu.at(0.15), t21 + 0.4, ease.out);
  S.counter.setText('', { draw: billboard, top: 'LIKUIDASI 24 JAM', price: '$' + (amt * 2.1).toFixed(1).replace('.', ',') + ' M', chg: '', edge: amt > 0.99 ? RED : '#2b3a55' });
  if (t > fu.s && t < sl.s) {
    st.label('Posisi futures', [DX, DH + 0.2, DZ0 + 8 * DDZ], { kind: 'yellow', dx: 120, dy: -170, a: pop(W('futures', 'posisi')) * out(lg.s) });
    const t85 = W('long', '85');
    st.label('85% bertaruh naik', [DX, DH + 0.1, DZ0 + 5 * DDZ], { kind: 'green', dx: -90, dy: -180, a: pop(t85) * out(dm.s) });
    st.label('15% short', [SHORTS[1][0], DH + 0.1, SHORTS[1][1]], { kind: 'white', dx: 60, dy: -120, a: pop(t85 + 0.5) * out(dm.s) });
    st.arrow([DX, 4.2, DZ0 - 1.6], [DX, DH + 0.15, DZ0 + 0.05], { p: prog(t, dm.s, tD0, ease.in), a: out(dm.at(0.6)), width: 11 });
    st.label('Harga turun', [DX, 4.2, DZ0 - 1.6], { kind: 'red', dy: -40, leader: false, a: pop(dm.s) * out(dm.at(0.6)) });
    st.label('Efek domino', [DX, 2.0, DZ0 + 10 * DDZ], { kind: 'yellow', dx: 120, dy: -150, a: pop(W('domino', 'efek')) * out(sl.s) });
    st.label('Dipaksa ditutup', [DX, 0.6, DZ0 + 14 * DDZ], { kind: 'red', dx: -80, dy: 150, a: pop(tPaksa) * out(sl.s) });
  }

  // ---------------- not hacked yet / adapt / crisis ----------------
  if (t > sl.s - 0.2 && t < kr.s + 0.2) {
    st.label('Belum diretas ✓', [LOCK[0], LOCK[1] + 1.2, LOCK[2]], { kind: 'green', dx: 0, dy: -200, a: pop(W('belum', 'belum')) * out(ad.s) });
    st.label('Bukan mati besok', [VX - 2.1, 1.0, 1.0], { kind: 'white', dx: -30, dy: 220, a: pop(W('belum', 'mati')) * out(ad.s) });
  }
  const dm2 = prog(t, ad.at(0.15), W('adaptasi', 'beradaptasi') + 0.4, ease.out);
  S.dome.visible = dm2 > 0.01; S.dome.scale.set(Math.max(0.01, dm2), Math.max(0.01, dm2 * 0.85), Math.max(0.01, dm2 * 0.9));
  S.dome.material.opacity = 0.18 + 0.06 * Math.sin(t * 3);
  st.label('Upgrade tahan kuantum?', [VX, 3.4 * dm2 + 0.4, VZ + 1.2], { kind: 'green', dy: -240, a: pop(W('adaptasi', 'beradaptasi')) * out(kr.at(0.5)) });
  st.label('Beradaptasi?', [VX, 3.2, VZ + 1.2], { kind: 'green', dy: -120, a: pop(kr.at(0.6)) });
  st.label('Krisis kepercayaan?', [3, 6.5, PZ], { kind: 'red', dy: -120, a: pop(kr.at(0.7)) });
}

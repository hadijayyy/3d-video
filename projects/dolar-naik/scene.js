// "Dolar naik, kok dompet gue ikut sakit?" — one continuous world the camera travels through:
// foreign port (USD) -> sea + cargo ship -> Indonesian port & factory -> warung -> our house -> village.
import { ease, prog, lerp, clamp01 } from '/engine/stage.js';

const S = {};
const HX = 19, HZ = -0.5;      // house
const WX = 11, WZ = -0.8;      // warung
const FX = 2.5, FZ = -3;       // factory
const IX = 3.5, IZ = 4.4;      // infographic lawn (scale, money stacks)
const SHIP0 = -18.2, SHIP1 = -6.6, SHIPZ = 2.6;
const RED = '#d9576a', GREEN = '#3FB27F';

function tvPaint(g, w, h, q) {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0f1b2d'); grd.addColorStop(1, '#14263f');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, (h * i) / 5); g.lineTo(w, (h * i) / 5); g.stroke(); }
  // rising zig-zag chart
  const n = 14, pts = []; // chart lives in the lower 60%
  for (let i = 0; i <= n; i++) { const x = (i / n) * w * 0.92 + w * 0.04; const y = h * (0.9 - 0.42 * (i / n) - (i % 2 ? 0.06 : -0.02) * (i < n ? 1 : 0)); pts.push([x, y]); }
  const k = Math.max(1, Math.round(q.p * n));
  g.strokeStyle = q.col || '#ff5a5f'; g.lineWidth = h * 0.035; g.lineJoin = 'round'; g.beginPath();
  pts.slice(0, k + 1).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  const [lx, ly] = pts[k]; g.fillStyle = q.col || '#ff5a5f'; g.beginPath(); g.arc(lx, ly, h * 0.04, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.font = `700 ${h * 0.12}px Inter, Arial`; g.fillText(q.title || '', w * 0.06, h * 0.06);
  if (q.big) { g.fillStyle = q.col || '#ff5a5f'; g.font = `900 ${h * 0.2}px Inter, Arial`; g.fillText(q.big, w * 0.06, h * 0.2); }
}

export function build(st) {
  const box = (w, h, d, c, pos, o = {}) => st.box(w, h, d, c, { pos, ...o });
  // ---------------- world ----------------
  box(700, 1, 700, '#4b9fdc', [0, -0.95, 0], { r: 0, cast: false });
  st.terrain(34, 20, { pos: [14, 0, -3], soil: 0.9, rock: 1.4 });
  st.terrain(14, 16, { pos: [-28, 0, -3], soil: 0.9, rock: 1.4, grassColor: '#cdd3d8', soilColor: '#b9a27e' });
  for (let i = 0; i < 7; i++) st.hill(-40 + i * 13, -42 - (i % 3) * 6, 10 + (i % 2) * 4, 5 + (i % 3) * 2, i % 2 ? '#86b974' : '#79ad68');
  for (let i = 0; i < 6; i++) st.cloud(-36 + i * 14, 16 + (i % 3) * 3, -34 - (i % 2) * 8, 1.6 + (i % 3) * 0.4);
  [[0, -10], [3, -11], [7, -9.5], [9.5, -11.5], [14, -10], [16.5, -8.5], [23, -10], [26, -8.5], [29.5, -10.5], [30, -3], [22.5, 4.8], [-1.5, -8], [14.5, -6]]
    .forEach(([x, z], i) => st.tree(x, z, 0.85 + (i % 3) * 0.18));

  // ---------------- foreign port ("LUAR NEGERI") ----------------
  [[-33, -9, 7, '#9fb3c8'], [-30.5, -8, 9.5, '#b7c4d1'], [-28, -9.5, 6, '#8ea4bd'], [-25.5, -8, 8, '#a9b9ca'], [-31.5, -4.5, 4, '#c3cfdb'], [-27, -5, 5, '#9fb3c8']]
    .forEach(([x, z, h, c]) => box(2, h, 2, c, [x, h / 2, z], { r: 0.05 }));
  st.textPlane('$', 1.4, 1.4, { fg: '#ffffff', bg: GREEN, radius: 0.5, pos: [-30.5, 7.6, -6.98] });
  [[-22.3, 0.6], [-22.3, 4.3]].forEach(([x, z]) => {
    box(0.3, 5, 0.3, '#e8a33d', [x - 1.5, 2.5, z]); box(0.3, 5, 0.3, '#e8a33d', [x - 0.3, 2.5, z]);
    box(5.5, 0.35, 0.4, '#e8a33d', [x + 0.6, 5.1, z]);
  });
  const cc = ['#c0392b', '#2e86de', '#27ae60', '#e67e22', '#8e44ad'];
  for (let i = 0; i < 12; i++) box(1.3, 0.6, 0.62, cc[i % 5], [-29 + (i % 4) * 1.4, 0.3 + Math.floor(i / 8) * 0.62, 1.2 + (Math.floor(i / 4) % 2) * 0.7], { r: 0.03 });

  // ---------------- cargo ship ----------------
  S.ship = st.group(null, [SHIP0, -0.3, SHIPZ]);
  box(5.4, 0.9, 1.9, '#2f3b4c', [0, 0, 0], { parent: S.ship, r: 0.1 });
  box(5.45, 0.22, 1.95, '#c0392b', [0, -0.3, 0], { parent: S.ship, r: 0.03 });
  box(1.1, 1.2, 1.5, '#f4f4f4', [-2.0, 1.05, 0], { parent: S.ship });
  box(0.9, 0.18, 1.55, '#2f3b4c', [-2.0, 1.4, 0], { parent: S.ship, r: 0.02 });
  S.crates = [['#b07a3c', -0.55, -0.45], ['#7f8c8d', 0.85, -0.45], ['#2e86de', -0.55, 0.45], ['#c0392b', 0.85, 0.45]]
    .map(([c, x, z]) => ({ m: box(1.3, 0.62, 0.82, c, [x, 0.76, z], { parent: S.ship, r: 0.04 }), x, z }));
  box(2.6, 0.3, 2.8, '#8d7b68', [-2.6, -0.2, SHIPZ], { r: 0.03 }); // Indonesian dock

  // ---------------- factory ----------------
  box(6, 2.4, 4, '#dcd6c8', [FX, 1.2, FZ]);
  for (let i = 0; i < 3; i++) { const r = box(2.15, 0.12, 4.1, '#7f93ab', [FX - 2 + i * 2, 2.72, FZ], { r: 0.02 }); r.rotation.z = 0.38; }
  st.textPlane('PABRIK', 2.2, 0.55, { bg: '#2f3b4c', pos: [FX - 0.8, 1.75, FZ + 2.02] });
  box(1.3, 1.4, 0.06, '#596a7d', [FX + 1.7, 0.7, FZ + 2.01], { r: 0.01 });
  st.cyl(0.28, 0.36, 3.8, '#d9534f', { pos: [FX + 2.2, 1.9, FZ - 1.1] });
  S.smoke = [0, 1, 2, 3].map(() => st.ico(0.35, '#f2f2f2', { detail: 1, cast: false, unique: true, opacity: 0.9 }));
  S.pile = []; // rupiah the factory has to pay
  for (let i = 0; i < 9; i++) S.pile.push(box(0.8, 0.22, 0.42, i < 6 ? RED : '#ff3b4a', [-0.2 + (i % 3) * 0.85, 0.11 + Math.floor(i / 3) * 0.24, 1.6], { r: 0.03 }));

  // ---------------- warung ----------------
  box(4.2, 0.12, 2.8, '#c9b79a', [WX, 0.06, WZ]);
  box(4.2, 2.2, 0.12, '#f1dfbd', [WX, 1.1, WZ - 1.35]);
  [-1, 1].forEach((s) => box(0.12, 2.2, 2.8, '#ead4ab', [WX + s * 2.05, 1.1, WZ]));
  box(4.6, 0.14, 3.3, '#b04a3a', [WX, 2.27, WZ + 0.1]);
  for (let i = 0; i < 7; i++) { const a = box(0.6, 0.06, 1.0, i % 2 ? '#ffffff' : '#d64541', [WX - 1.86 + i * 0.62, 2.0, WZ + 1.95], { r: 0.01 }); a.rotation.x = 0.4; }
  box(3.6, 0.08, 0.5, '#a86f45', [WX, 1.5, WZ - 1.05]);
  const gc = ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71', '#e67e22', '#9b59b6', '#1abc9c', '#e84393'];
  gc.forEach((c, i) => box(0.3, 0.42, 0.3, c, [WX - 1.5 + i * 0.43, 1.75, WZ - 1.05], { r: 0.03 }));
  box(3.4, 0.9, 0.55, '#a86f45', [WX, 0.57, WZ + 0.95]);
  S.goods = gc.slice(0, 4).map((c, i) => box(0.36, 0.46, 0.36, c, [WX - 0.9 + i * 0.5, 1.25, WZ + 0.95], { r: 0.04 }));
  S.tag = st.textPlane('Rp10.000', 1.3, 0.42, { bg: '#ffffff', fg: '#1b1b1b', pos: [WX + 1.15, 1.42, WZ + 1.24] });
  st.textPlane('WARUNG', 1.8, 0.45, { bg: '#2f3b4c', pos: [WX, 2.6, WZ + 1.77] });
  S.keeper = st.person(WX - 0.8, WZ + 0.2, { shirt: GREEN });
  S.shopper = st.person(WX + 1.3, WZ + 2.25, { shirt: '#e0a33a', hair: '#4a2f22' });
  S.shopper.rotation.y = Math.PI * 0.85;
  S.imp = st.group(S.shopper, [0, 0.95, 0.35]);
  box(0.55, 0.38, 0.38, '#2e86de', [0, 0, 0], { parent: S.imp, r: 0.03 });
  st.textPlane('IMPOR', 0.5, 0.16, { bg: '#ffffff', fg: '#2e86de', parent: S.imp, pos: [0, 0, 0.2] });

  // ---------------- our house (cutaway) ----------------
  box(5.2, 0.15, 4.2, '#d8c3a0', [HX, 0.075, HZ]);
  box(5.2, 2.8, 0.15, '#f3ead8', [HX, 1.4, HZ - 2.05]);
  box(0.15, 2.8, 4.2, '#efe3cc', [HX - 2.55, 1.4, HZ]);
  box(0.05, 0.8, 1.0, '#9ed0f0', [HX - 2.46, 1.6, HZ - 0.6], { r: 0 });
  box(5.6, 0.22, 0.45, '#b04a3a', [HX, 2.9, HZ - 2.05]);
  box(0.45, 0.22, 4.6, '#b04a3a', [HX - 2.55, 2.9, HZ]);
  box(1.9, 0.5, 0.5, '#7a5236', [HX + 0.9, 0.4, HZ - 1.65]);
  box(1.9, 1.1, 0.1, '#15171b', [HX + 0.9, 1.28, HZ - 1.8], { r: 0.03 });
  S.tv = st.textPlane('', 1.76, 0.96, { pos: [HX + 0.9, 1.28, HZ - 1.744], draw: tvPaint, p: 0.2 });
  box(2.4, 0.1, 0.95, '#8a5a3b', [HX - 0.6, 0.62, HZ + 1.0]);
  [[-1.05, -0.35], [1.05, -0.35], [-1.05, 0.35], [1.05, 0.35]].forEach(([x, z]) => box(0.08, 0.5, 0.08, '#6b4430', [HX - 0.6 + x, 0.35, HZ + 1.0 + z], { r: 0 }));
  S.wallet = st.group(null, [HX - 1.25, 0.67, HZ + 1.0]);
  box(0.6, 0.14, 0.4, '#6b3e26', [0, 0.07, 0], { parent: S.wallet, r: 0.04 });
  S.wbills = [0, 1, 2].map((i) => box(0.5, 0.025, 0.3, RED, [0.02 * i, 0.16 + i * 0.03, 0], { parent: S.wallet, r: 0 }));
  S.basket = st.group(null, [HX + 0.05, 0.67, HZ + 1.0]);
  box(0.85, 0.3, 0.5, '#c8a165', [0, 0.15, 0], { parent: S.basket, r: 0.04 });
  S.bgoods = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#e67e22'].map((c, i) => box(0.2, 0.28, 0.2, c, [-0.3 + i * 0.15, 0.4, (i % 2 ? 0.08 : -0.08)], { parent: S.basket, r: 0.03 }));
  S.me = st.person(HX - 2.1, HZ + 0.75, { shirt: '#3E8BFF' });
  S.me.rotation.y = 0.35;
  S.coin = st.group(null, [HX, 5.2, HZ + 0.5]);
  const cm = st.cyl(1.2, 1.2, 0.28, GREEN, { parent: S.coin, seg: 20 }); cm.rotation.x = Math.PI / 2;
  st.textPlane('$', 1.5, 1.5, { fg: '#ffffff', parent: S.coin, pos: [0, 0, 0.15] });

  // ---------------- village ----------------
  [[25, -4.5, '#e9d8b5'], [28.5, -6.5, '#f0e0c2'], [27.5, -1.8, '#e5cfa6']].forEach(([x, z, c]) => {
    box(2.2, 1.5, 2, c, [x, 0.75, z]);
    const r = st.cyl(0.01, 1.85, 1.1, '#b04a3a', { seg: 4, pos: [x, 2.05, z] }); r.rotation.y = Math.PI / 4; r.scale.z = 0.95;
  });
  for (let i = 0; i < 4; i++) box(1.8, 0.06, 1.5, '#7cc2a8', [22.6 + (i % 2) * 2.1, 0.03, 3.3 + Math.floor(i / 2) * 1.8], { r: 0.02 });
  S.villagers = [[25.2, 1.0, '#c0392b'], [28.2, 1.4, '#8e44ad']].map(([x, z, c]) => st.person(x, z, { shirt: c }));

  // ---------------- infographic lawn: balance scale ----------------
  S.scale = st.group(null, [IX, 0, IZ]);
  st.cyl(0.55, 0.65, 0.16, '#5b6773', { parent: S.scale, pos: [0, 0.08, 0], seg: 12 });
  st.cyl(0.08, 0.08, 2.3, '#5b6773', { parent: S.scale, pos: [0, 1.25, 0] });
  S.beam = st.group(S.scale, [0, 2.4, 0]);
  box(3.3, 0.12, 0.16, '#7f8c8d', [0, 0, 0], { parent: S.beam, r: 0.03 });
  S.pans = [-1, 1].map((s) => {
    const g = st.group(S.scale);
    st.cyl(0.015, 0.015, 1.0, '#444', { parent: g, pos: [0, 0.5, 0], seg: 4 });
    st.cyl(0.65, 0.5, 0.1, '#9aa5b1', { parent: g, pos: [0, 0, 0], seg: 14 });
    return { g, s };
  });
  const uc = st.cyl(0.45, 0.45, 0.12, GREEN, { parent: S.pans[0].g, seg: 18, pos: [0, 0.5, 0] }); uc.rotation.x = Math.PI / 2;
  st.textPlane('$1', 0.62, 0.5, { fg: '#fff', parent: S.pans[0].g, pos: [0, 0.5, 0.07] });
  S.sbills = []; for (let i = 0; i < 17; i++) S.sbills.push(box(0.85, 0.045, 0.42, i < 15 ? RED : '#ff3b4a', [0, 0, 0], { parent: S.pans[1].g, r: 0 }));

  // ---------------- infographic lawn: $1.000 crate + money stacks ----------------
  S.crate = st.group(null, [IX, 0, IZ]);
  box(1.25, 1.25, 1.25, '#2f9e6c', [0, 0.625, 0], { parent: S.crate, r: 0.06 });
  st.textPlane('$1.000', 1.1, 0.42, { bg: '#ffffff', fg: '#1f7a51', parent: S.crate, pos: [0, 0.7, 0.635] });
  S.stackL = []; S.stackR = [];
  for (let i = 0; i < 15; i++) S.stackL.push(box(0.75, 0.24, 0.4, RED, [0, 0, 0], { r: 0.03 }));
  for (let i = 0; i < 17; i++) S.stackR.push(box(0.75, 0.24, 0.4, i < 15 ? RED : '#ff3b4a', [0, 0, 0], { r: 0.03, unique: i >= 15, emissive: '#000000' }));
  S.flybills = []; for (let i = 0; i < 6; i++) S.flybills.push(box(0.5, 0.025, 0.28, RED, [0, -5, 0], { r: 0 }));
}

const stackPos = (cx, cz, i) => [cx + ((i % 3) - 1) * 0.8, 0.12 + Math.floor(i / 3) * 0.25, cz];

export function update(st, t) {
  const B = (id) => st.B(id), W = (id, w, n) => st.wordT(id, w, n);
  const hk = B('hook'), mh = B('mahal'), rp = B('rupiah'), sd = B('sendiri'), im = B('impor'), by = B('bayar'), ku = B('kurs'),
    ju = B('juta'), se = B('selisih'), sp = B('siapa'), kt = B('kita'), bc = B('bukancuma'), ke = B('kena'), an = B('angka'),
    db = B('dayabeli'), ou = B('outro');

  // ---------------- camera route ----------------
  const TV = { pos: [HX + 0.9, 1.55, HZ + 2.3], look: [HX + 0.9, 1.15, HZ - 1.7], fov: 40 };
  const WAL = { pos: [HX - 1.2, 2.5, HZ + 6.4], look: [HX - 1.4, 0.95, HZ + 0.8], fov: 40 };
  const HOUSE = { pos: [HX - 0.4, 4.4, HZ + 12.5], look: [HX - 0.3, 1.0, HZ], fov: 40 };
  const COIN = { pos: [HX + 1.5, 6.5, HZ + 15], look: [HX, 2.6, HZ], fov: 40 };
  const TOWN = { pos: [15.5, 11, 25], look: [15, 0.4, -1], fov: 40 };
  const WIDE = { pos: [40, 22, 4], look: [-16, -3, -3], fov: 42 };
  const SHIPA = { pos: [SHIP0 + 5.5, 5.5, 13.5], look: [SHIP0 - 0.5, 0.6, 0], fov: 40 };
  const SHIPB = { pos: [SHIP1 + 5.5, 5.5, 13.5], look: [SHIP1 - 0.5, 0.6, 0], fov: 40 };
  const PORT = { pos: [6, 9, 21], look: [-1.8, 0.8, 0.5], fov: 42 };
  const SCALE = { pos: [IX, 3.6, IZ + 12.5], look: [IX, 1.4, IZ], fov: 40 };
  const STACK = { pos: [IX, 5.2, IZ + 16.5], look: [IX, 0.9, IZ], fov: 40 };
  const WAR = { pos: [WX + 0.6, 4.4, WZ + 13.5], look: [WX + 0.4, 1.0, WZ + 0.6], fov: 40 };
  const BASK = { pos: [HX + 0.1, 2.7, HZ + 5.6], look: [HX + 0.05, 0.9, HZ + 1.0], fov: 40 };
  const VIL = { pos: [26.5, 4.6, 12.5], look: [26.6, 0.9, -0.5], fov: 40 };
  const FINAL = { pos: [44, 25, 9], look: [-14, -3, -3], fov: 44 };
  const k = (tt, s) => ({ t: tt, ...s });
  st.cam(t, [
    k(0, TV), k(W('hook', 'dompet') - 0.2, TV), k(W('hook', 'dompet') + 0.6, WAL),
    k(mh.s + 0.2, WAL), k(mh.at(0.75), COIN), k(rp.at(0.2), TOWN), k(rp.e, TOWN),
    k(sd.at(0.35), WIDE), k(sd.e, WIDE), k(im.at(0.1), SHIPA), k(im.at(0.95), SHIPB),
    k(by.at(0.2), PORT), k(by.e, PORT), k(ku.at(0.15), SCALE), k(ku.e, SCALE), k(ju.at(0.12), STACK), k(se.e, STACK),
    k(sp.at(0.95), WAR), k(kt.e, WAR), k(bc.at(0.55), WAR), k(bc.e, HOUSE), k(ke.at(0.15), WAL), k(ke.e, WAL),
    k(an.s + 0.1, TV), k(an.at(0.45), TV), k(an.e, HOUSE), k(db.at(0.1), BASK), k(W('dayabeli', 'dan') - 0.1, BASK),
    k(W('dayabeli', 'dan') + 1.2, VIL), k(db.e, VIL), k(ou.at(0.55), FINAL), k(ou.e + 1, FINAL),
  ]);

  // ---------------- ambient ----------------
  S.smoke.forEach((m, i) => {
    const p = (t * 0.3 + i / 4) % 1;
    m.position.set(FX + 2.2 + p * 0.8, 3.9 + p * 2.4, FZ - 1.1); m.scale.setScalar(0.5 + p * 1.2); m.material.opacity = 0.85 * (1 - p);
  });
  const sail = prog(t, im.at(0.12), im.at(0.95), ease.inOut);
  S.ship.position.set(lerp(SHIP0, SHIP1, sail), -0.3 + Math.sin(t * 1.6) * 0.05, SHIPZ);
  S.ship.rotation.z = Math.sin(t * 1.3) * 0.02;
  S.crates.forEach((c, i) => {
    const ts = im.s - 0.4 + i * 0.15, p = prog(t, ts, ts + 0.35, ease.out);
    c.m.visible = t > ts; c.m.position.y = 0.76 + (1 - p) * 2.5;
  });

  // ---------------- TV ----------------
  const tNaik = W('hook', 'naik'), tMel = W('hook', 'melemah');
  if (t < an.s) {
    const p = Math.round(lerp(0.35, 1, prog(t, 0, tNaik + 0.8, ease.out)) * 40) / 40;
    S.tv.setText('', t < tMel ? { draw: tvPaint, p, title: 'USD/IDR', big: t > tNaik ? 'DOLAR ▲' : '', col: '#ff5a5f' }
      : { draw: tvPaint, p, title: 'RUPIAH', big: '▼ MELEMAH', col: '#ff5a5f' });
  } else {
    const p = Math.round(lerp(0.3, 1, prog(t, an.s, an.at(0.35), ease.out)) * 40) / 40;
    S.tv.setText('', { draw: tvPaint, p, title: 'USD/IDR', big: '17.000 ▲', col: '#ff5a5f' });
  }

  // ---------------- me + wallet ----------------
  const tDom = W('hook', 'dompet'), tSak = W('hook', 'sakit'), tTer = W('kena', 'terkena');
  const shake = (t0) => (t > t0 && t < t0 + 0.8 ? Math.sin((t - t0) * 40) * 0.06 * (1 - (t - t0) / 0.8) : 0);
  const shrink = 1 - 0.25 * prog(t, tSak, tSak + 0.4) - 0.2 * prog(t, tTer, tTer + 0.4);
  S.wallet.rotation.z = shake(tDom) + shake(tTer);
  S.wallet.scale.set(shrink, shrink, shrink);
  S.wbills.forEach((b, i) => {
    const t0 = (i < 2 ? tSak : tTer) + i * 0.12, p = prog(t, t0, t0 + 0.9, ease.out);
    b.visible = p < 0.999;
    b.position.set(0.02 * i + p * (0.6 + i * 0.3), 0.16 + i * 0.03 + Math.sin(p * Math.PI) * 1.0 + p * 0.3, p * 0.4);
    b.rotation.set(p * 4, p * 3, p * 2);
  });
  S.me.arm(0.15 + (t < W('hook', 'ekonomi') + 0.6 && t > hk.s + 0.3 ? 2.4 : 0), 0.15); // hand to head: "gue nggak ngerti ekonomi"
  st.label('???', [HX - 2.1, 1.75, HZ + 0.75], { kind: 'plain', dy: -30, a: prog(t, hk.s + 0.3, hk.s + 0.6, ease.out) * (1 - prog(t, W('hook', 'tapi'), W('hook', 'tapi') + 0.3)) });
  st.label('Dompet ikut sakit', [HX - 1.25, 0.85, HZ + 1.0], { kind: 'red', dx: 60, dy: -260, a: prog(t, tSak, tSak + 0.25, ease.out) * (t < mh.s + 0.6 ? 1 : 0) });

  // ---------------- giant dollar coin ----------------
  const cin = prog(t, mh.at(0.25), mh.at(0.6), ease.back), cbig = prog(t, W('mahal', 'makin'), W('mahal', 'makin') + 0.5, ease.back);
  const cout = prog(t, W('rupiah', 'ngapain'), W('rupiah', 'ngapain') + 0.5, ease.in);
  const cs = cin * (1 + 0.6 * cbig) * (1 - cout);
  S.coin.visible = cs > 0.001; S.coin.scale.setScalar(Math.max(0.001, cs));
  S.coin.position.y = 3.2 + 2.6 * cin; S.coin.rotation.y = Math.sin(t * 1.4) * 0.35;
  st.label('Makin mahal', [HX, 5.8 + 1.9 * cbig, HZ + 0.5], { kind: 'red', dy: -40, leader: false, a: cbig * (1 - prog(t, rp.s, rp.at(0.1))) });

  // ---------------- rupiah life: salary in, groceries out ----------------
  const tGaji = W('rupiah', 'gaji'), tMakan = W('rupiah', 'makan');
  S.flybills.forEach((b, i) => {
    const toHouse = i < 3, t0 = (toHouse ? tGaji : tMakan - 0.3) + (i % 3) * 0.18, p = prog(t, t0, t0 + 1.1, ease.inOut);
    const A = toHouse ? [8, 6, -1] : [HX - 2.0, 1.4, HZ + 1], Z = toHouse ? [HX - 2.1, 1.3, HZ + 0.8] : [WX + 1.1, 1.3, WZ + 1.3];
    b.visible = p > 0 && p < 1;
    b.position.set(lerp(A[0], Z[0], p), lerp(A[1], Z[1], p) + Math.sin(p * Math.PI) * 3, lerp(A[2], Z[2], p));
    b.rotation.set(p * 6, p * 2, p * 3);
  });
  const rpA = 1 - prog(t, rp.at(0.92), rp.e);
  st.label('Gaji: rupiah', [HX - 2.1, 1.7, HZ + 0.75], { kind: 'yellow', dy: -170, a: prog(t, tGaji, tGaji + 0.3, ease.out) * rpA });
  st.label('Makan: rupiah', [WX, 2.4, WZ + 1.5], { kind: 'yellow', dy: -150, a: prog(t, tMakan, tMakan + 0.3, ease.out) * rpA });

  // ---------------- not alone: two islands ----------------
  const sdA = prog(t, sd.at(0.4), sd.at(0.55), ease.out) * (1 - prog(t, im.at(0.05), im.at(0.15)));
  st.label('Indonesia', [16, 0.5, -3], { kind: 'green', dy: -120, a: sdA });
  st.label('Luar negeri', [-28, 6, -3], { kind: 'white', dy: -90, a: sdA });

  // ---------------- imports on the ship ----------------
  const items = [['bahan', 'Bahan baku', 0], ['mesin', 'Mesin', 0], ['elektronik', 'Elektronik', 0], ['bakar', 'BBM', 0]];
  const imA = 1 - prog(t, by.s, by.at(0.1));
  items.forEach(([w, txt], i) => {
    const t0 = W('impor', w), c = S.crates[i];
    const wp = [S.ship.position.x + c.x, 1.2, SHIPZ + c.z];
    st.label(txt, wp, { kind: 'white', dx: (i % 2 ? 90 : -90), dy: -150 - (i > 1 ? 0 : 90), a: prog(t, t0, t0 + 0.25, ease.out) * imA });
  });
  st.label('Impor', [S.ship.position.x, 1.6, SHIPZ], { kind: 'yellow', dy: -330, a: prog(t, W('impor', 'impor'), W('impor', 'impor') + 0.3, ease.out) * (1 - prog(t, W('impor', 'bahan') - 0.2, W('impor', 'bahan'))) });

  // ---------------- factory pays more rupiah ----------------
  const tLebih = W('bayar', 'lebih');
  S.pile.forEach((m, i) => {
    const ts = i < 6 ? by.s - 0.3 + i * 0.05 : tLebih + (i - 6) * 0.15, p = prog(t, ts, ts + 0.3, ease.out);
    m.visible = t > ts && t < ku.at(0.1);
    m.position.y = 0.11 + Math.floor(i / 3) * 0.24 + (1 - p) * 1.8;
  });
  if (t > by.s && t < ku.s) {
    const ba = 1 - prog(t, by.at(0.9), by.e);
    st.arrow([0.6, 0.9, 1.6], [SHIP1 + 1.2, 1.2, SHIPZ], { p: prog(t, W('bayar', 'membeli'), W('bayar', 'membeli') + 0.5, ease.out), a: ba });
    st.label('+ Rupiah', [0.6, 0.8, 1.6], { kind: 'red', dx: 70, dy: -170, a: prog(t, tLebih, tLebih + 0.3, ease.out) * ba });
    st.label('Bayar pakai dolar', [SHIP1, 1.3, SHIPZ], { kind: 'white', dy: -200, a: prog(t, W('bayar', 'membeli'), W('bayar', 'membeli') + 0.3, ease.out) * ba });
  }

  // ---------------- kurs: balance scale ----------------
  const kuIn = prog(t, ku.s, ku.at(0.12), ease.back), kuOut = prog(t, ju.s, ju.at(0.08), ease.in);
  const ks = kuIn * (1 - kuOut);
  S.scale.visible = ks > 0.001; S.scale.scale.setScalar(Math.max(0.001, ks));
  const t15 = W('kurs', '15'), t17 = W('kurs', '17');
  let n = 0;
  S.sbills.forEach((b, i) => {
    const ts = i < 15 ? t15 - 0.3 + i * 0.05 : t17 + 0.35 + (i - 15) * 0.2, p = prog(t, ts, ts + 0.22, ease.out);
    n += p; b.visible = t > ts; b.userData.p = p; b.userData.i = i;
  });
  const need = t > t17 ? 17 : 15;
  const ang = Math.max(-0.3, Math.min(0.3, (need - n) * 0.05)) * (t > t15 - 0.5 ? 1 : 0) + (t <= t15 - 0.5 ? 0.3 : 0);
  S.beam.rotation.z = ang;
  S.pans.forEach(({ g, s }) => g.position.set(s * 1.6 * Math.cos(ang), 2.4 + s * 1.6 * Math.sin(ang) - 1.0, 0));
  S.sbills.forEach((b) => b.position.set(0, 0.08 + b.userData.i * 0.05 + (1 - b.userData.p) * 1.2, 0));
  const kA = 1 - prog(t, ku.at(0.95), ku.e);
  st.label('1 USD', [IX - 1.6, 2.5, IZ], { kind: 'white', dy: -60, leader: false, a: kuIn * kA });
  st.label(t > t17 + 0.2 ? 'Rp17.000' : 'Rp15.000', [IX + 1.6, 2.5, IZ], { kind: t > t17 + 0.2 ? 'red' : 'white', dy: -60, leader: false, a: prog(t, t15, t15 + 0.3, ease.out) * kA });

  // ---------------- $1.000: 15 juta vs 17 juta ----------------
  const tCr = W('juta', '1000'), tJ15 = W('juta', '15'), tJ17 = W('juta', '17');
  const crS = prog(t, tCr - 0.2, tCr + 0.3, ease.back) * (1 - prog(t, kt.s, kt.at(0.1)));
  S.crate.visible = crS > 0.001; S.crate.scale.setScalar(Math.max(0.001, crS));
  const tSel = W('selisih', '2'), tPad = W('selisih', 'padahal');
  const path = [[IX + 2.2, 1.5, IZ], [6.5, 2.6, 2.5], [WX - 1.5, 2.4, WZ + 2.2], [WX + 0.6, 1.6, WZ + 1.0]];
  const along = (p) => { const f = p * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)), q = f - i; return path[i].map((v, j) => lerp(v, path[i + 1][j], q)); };
  const goP = prog(t, sp.at(0.1), sp.at(0.9), ease.inOut), stackOut = prog(t, sp.s, sp.at(0.15));
  S.stackL.forEach((m, i) => {
    const ts = tJ15 - 0.2 + i * 0.04, p = prog(t, ts, ts + 0.25, ease.out);
    const [x, y, z] = stackPos(IX - 2.2, IZ, i);
    m.visible = t > ts && stackOut < 1; m.position.set(x, y + (1 - p) * 1.5 - stackOut * 3, z);
  });
  S.stackR.forEach((m, i) => {
    const ts = i < 15 ? tJ17 - 0.2 + i * 0.04 : tJ17 + 0.5 + (i - 15) * 0.2, p = prog(t, ts, ts + 0.25, ease.out);
    let [x, y, z] = stackPos(IX + 2.2, IZ, i);
    if (i >= 15) {
      const glow = t > tSel ? 0.5 + 0.5 * Math.sin((t - tSel) * 9) : 0;
      m.material.emissive.set('#f5b82e'); m.material.emissiveIntensity = glow * 0.7 * (1 - prog(t, kt.at(0.3), kt.at(0.5)));
      y += prog(t, tSel, tSel + 0.3, ease.out) * 0.35;
      if (goP > 0) { const [px, py, pz] = along(goP); x = px + (i - 15) * 0.2; y = py + (i - 15) * 0.25; z = pz; }
      m.visible = t > ts && t < bc.s;
    } else m.visible = t > ts && stackOut < 1;
    if (i < 15) y -= stackOut * 3;
    m.position.set(x, y + (1 - p) * 1.5, z);
  });
  const juA = 1 - prog(t, sp.s, sp.at(0.12));
  st.label('Rp15 juta', [IX - 2.2, 1.35, IZ], { kind: 'white', dy: -110, a: prog(t, tJ15, tJ15 + 0.3, ease.out) * juA });
  st.label('Rp17 juta', [IX + 2.2, 1.6, IZ], { kind: 'red', dy: -110, a: prog(t, tJ17, tJ17 + 0.3, ease.out) * juA });
  st.label('Selisih Rp2 juta', [IX + 2.2, 1.9, IZ], { kind: 'red', dx: -60, dy: -300, a: prog(t, tSel, tSel + 0.3, ease.out) * juA });
  st.label('Barangnya sama', [IX, 1.3, IZ], { kind: 'white', dy: -420, a: prog(t, tPad, tPad + 0.3, ease.out) * juA });

  // ---------------- who pays? -> warung price goes up ----------------
  if (t > sp.s && t < kt.at(0.3)) {
    const pts = []; for (let i = 0; i <= 24; i++) pts.push(along(i / 24));
    st.line(pts, { color: '#E5484D', dash: '16 12', width: 6, p: prog(t, sp.s, sp.at(0.6)), a: 1 - prog(t, kt.at(0.1), kt.at(0.3)) });
    st.label('Siapa yang nanggung?', along(goP), { kind: 'red', dy: -150, a: prog(t, W('siapa', 'siapa'), W('siapa', 'siapa') + 0.3, ease.out) * (1 - prog(t, kt.s, kt.at(0.1))) });
  }
  const tNaikH = W('kita', 'kenaikan'), tProd = W('kita', 'produksi');
  S.tag.setText(t > tNaikH ? 'Rp12.000' : 'Rp10.000', { bg: t > tNaikH ? '#E5484D' : '#ffffff', fg: t > tNaikH ? '#ffffff' : '#1b1b1b' });
  const ktA = 1 - prog(t, bc.at(0.4), bc.at(0.55));
  st.label('Kita', [WX + 1.3, 1.75, WZ + 2.25], { kind: 'yellow', dx: 40, dy: -140, a: prog(t, W('kita', 'kita'), W('kita', 'kita') + 0.3, ease.out) * (1 - prog(t, tNaikH - 0.3, tNaikH)) });
  S.goods.forEach((g, i) => { g.position.y = 1.25 + Math.max(0, Math.sin(clamp01((t - tNaikH - i * 0.08) / 0.35) * Math.PI)) * 0.25; });
  if (t > tNaikH && t < bc.at(0.55)) {
    [0, 1, 2].forEach((i) => st.arrow([WX - 0.7 + i * 0.6, 1.6, WZ + 1.0], [WX - 0.7 + i * 0.6, 2.5, WZ + 1.0], { p: prog(t, tNaikH + i * 0.1, tNaikH + 0.4 + i * 0.1, ease.out), a: ktA, width: 7, head: 24 }));
    st.label('Harga naik', [WX + 1.15, 1.6, WZ + 1.24], { kind: 'red', dx: 40, dy: -230, a: prog(t, tNaikH, tNaikH + 0.3, ease.out) * ktA });
    st.label('+ biaya produksi', [WX - 1, 0.9, WZ + 1.3], { kind: 'white', dx: -40, dy: 200, a: prog(t, tProd, tProd + 0.3, ease.out) * ktA });
  }

  // ---------------- not just import shoppers ----------------
  const tLuar = W('bukancuma', 'luar');
  const impS = prog(t, W('bukancuma', 'orang'), W('bukancuma', 'orang') + 0.3, ease.back) * (1 - prog(t, ke.s, ke.at(0.1)));
  S.imp.visible = impS > 0.001; S.imp.scale.setScalar(Math.max(0.001, impS));
  S.shopper.arm(impS > 0.01 ? 0.9 : 0.1, impS > 0.01 ? 0.9 : 0.1);
  st.label('Pembeli barang impor', [WX + 1.3, 1.8, WZ + 2.25], { kind: 'white', dy: -160, a: prog(t, tLuar - 0.6, tLuar - 0.3, ease.out) * (1 - prog(t, bc.at(0.95), bc.e)) });

  // ---------------- even me (never touched a dollar) ----------------
  if (t > ke.s && t < an.s) {
    const ka = 1 - prog(t, ke.at(0.92), ke.e);
    st.label('Nggak pegang dolar', [HX - 2.1, 1.7, HZ + 0.75], { kind: 'white', dx: -30, dy: -150, a: prog(t, W('kena', 'pegang') - 0.3, W('kena', 'pegang'), ease.out) * ka });
    st.label('Tetap kena', [HX - 1.25, 0.8, HZ + 1.0], { kind: 'red', dx: 160, dy: -260, a: prog(t, tTer, tTer + 0.3, ease.out) * ka });
  }
  st.label('Bukan sekadar angka', [HX + 0.9, 1.9, HZ - 1.7], { kind: 'yellow', dy: -90, a: prog(t, W('angka', 'angka') - 0.2, W('angka', 'angka') + 0.1, ease.out) * (1 - prog(t, an.at(0.92), an.e)) });

  // ---------------- purchasing power squeezed ----------------
  const tTek = W('dayabeli', 'tertekan'), tPus = W('dayabeli', 'pusing');
  S.bgoods.forEach((g, i) => {
    const gone = i >= 3 ? prog(t, tTek + (i - 3) * 0.2, tTek + 0.5 + (i - 3) * 0.2, ease.in) : 0;
    g.position.y = 0.4 + gone * 1.2; g.scale.setScalar(Math.max(0.001, 1 - gone)); g.visible = gone < 0.999;
  });
  const dbA = 1 - prog(t, W('dayabeli', 'dan') + 0.3, W('dayabeli', 'dan') + 0.8);
  st.label('Daya beli turun', [HX + 0.05, 1.1, HZ + 1.0], { kind: 'red', dy: -190, a: prog(t, W('dayabeli', 'daya'), W('dayabeli', 'daya') + 0.3, ease.out) * dbA });
  if (t > tTek) st.arrow([HX + 0.05, 2.3, HZ + 1.0], [HX + 0.05, 1.25, HZ + 1.0], { p: prog(t, tTek, tTek + 0.3, ease.out), a: dbA });
  S.villagers.forEach((v, i) => {
    const w = t > tPus - 0.3 && t < ou.s ? Math.sin(t * 7 + i) * 0.12 : 0;
    v.head.position.x = w; v.arm(t > tPus - 0.3 && t < ou.s ? 2.5 : 0.1, 0.1);
    st.label('?!', [v.position.x, 1.75, v.position.z], { kind: 'plain', dy: -20, a: prog(t, tPus - 0.4, tPus, ease.out) * (1 - prog(t, ou.at(0.3), ou.at(0.4))) });
  });

  // ---------------- outro ----------------
  st.label('Kenapa ya?', [HX - 1, 2.6, HZ], { kind: 'yellow', dx: -120, dy: -200, a: prog(t, ou.at(0.55), ou.at(0.65), ease.out) });
  st.label('Jawab di komen', [-4, 0.5, 2], { kind: 'white', dy: -120, a: prog(t, ou.at(0.7), ou.at(0.8), ease.out) });
}

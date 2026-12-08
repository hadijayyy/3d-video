// "Untuk apa jadi sarjana kalau nggak ada makan?" — one evening world the camera travels through:
// graduation hall (stage + podium + rows of graduates + hero graduate) -> balance scale (makan vs gelar)
// -> dentist room (the joke) -> back to the hall (audience laughs) -> giant phone (dentist's reaction)
// -> hierarchy pyramid (jabatan = contoh) -> comment bubbles -> scale again -> final pull-out.
// All quotes are verbatim from news reports (YouTube Sekretariat Presiden, 6 Des 2026).
import { ease, prog, lerp, clamp01, rng, THREE } from '/engine/stage.js';

const S = {};
const RED = '#E5484D', GOLD = '#F5B82E', GOWN = '#17171c', SUIT = '#262a33', PECI = '#0d0d10';
const HERO = [1.9, 0, 7.4];
const SC = [-2.6, 0, 4.6];          // balance scale base
const BEAM_Y = 3.6, ARM = 2.1, HANG = 1.55;
const DX = 18, DZ = -1.5;           // dentist room
const PX = 34, PZ = -2.2;           // giant phone
const YX = 47, YZ = -2.5;           // hierarchy pyramid

function wrap(g, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const tryL = line ? line + ' ' + w : w;
      if (g.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL;
    }
    out.push(line);
  }
  return out;
}
// speech bubble: white card + tail, dark quote text
function bubble(g, w, h, q) {
  const bh = h * 0.82, r = h * 0.1, tx = w * (q.tail ?? 0.3);
  g.fillStyle = q.card || '#ffffff';
  g.beginPath(); g.roundRect(0, 0, w, bh, r); g.fill();
  g.beginPath(); g.moveTo(tx - h * 0.08, bh - 2); g.lineTo(tx + (q.tailDx ?? -0.06) * w, h); g.lineTo(tx + h * 0.1, bh - 2); g.closePath(); g.fill();
  g.strokeStyle = q.edge || RED; g.lineWidth = h * 0.025; g.beginPath(); g.roundRect(h * 0.012, h * 0.012, w - h * 0.024, bh - h * 0.024, r); g.stroke();
  const fs = (q.fs ?? 0.13) * h;
  g.font = `900 ${fs}px Inter, Montserrat, Arial, sans-serif`;
  g.fillStyle = q.ink || '#1b1b1b'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = wrap(g, q.msg || '', w * 0.88);
  lines.forEach((l, i) => g.fillText(l, w / 2, bh / 2 + (i - (lines.length - 1) / 2) * fs * 1.18));
}
// small comment card (warganet)
function comment(g, w, h, q) {
  g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.22); g.fill();
  g.fillStyle = q.av || '#8aa0b8'; g.beginPath(); g.arc(h * 0.42, h * 0.5, h * 0.24, 0, 7); g.fill();
  g.fillStyle = '#1b1b1b'; g.textAlign = 'left'; g.textBaseline = 'middle';
  if (q.msg) {
    const fs = h * (q.fs ?? 0.26); g.font = `800 ${fs}px Inter, Arial, sans-serif`;
    const lines = wrap(g, q.msg, w - h * 0.95);
    lines.forEach((l, i) => g.fillText(l, h * 0.78, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15));
  } else {
    g.fillStyle = '#9aa3ad'; [0, 1, 2].forEach((k) => { g.beginPath(); g.arc(h * 0.95 + k * h * 0.32, h * 0.5, h * 0.09, 0, 7); g.fill(); });
  }
}
// giant phone screen (short-video style, no brand)
function screen(g, w, h, q) {
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#1d1b2b'); grd.addColorStop(1, '#3a1f2c');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  // presenter silhouette
  g.fillStyle = '#f2f2f2'; g.beginPath(); g.ellipse(w * 0.5, h * 1.0, w * 0.3, h * 0.1, 0, 0, 7); g.fill();
  g.fillStyle = '#d6a47c'; g.beginPath(); g.arc(w * 0.5, h * 0.855, w * 0.1, 0, 7); g.fill();
  g.fillStyle = '#2b1d18'; g.beginPath(); g.arc(w * 0.5, h * 0.83, w * 0.11, Math.PI, 0); g.fill();
  g.fillRect(w * 0.39, h * 0.83, w * 0.04, h * 0.08); g.fillRect(w * 0.57, h * 0.83, w * 0.04, h * 0.08);
  // header
  g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = `800 ${w * 0.07}px Inter, Arial`; g.fillText('drg. Audrey Fanny', w * 0.07, h * 0.06);
  g.fillStyle = '#c9c3d6'; g.font = `600 ${w * 0.05}px Inter, Arial`; g.fillText('video reaksi · 7 Des 2026', w * 0.07, h * 0.1);
  // side icons
  g.fillStyle = 'rgba(255,255,255,0.85)';
  [0.42, 0.52, 0.62].forEach((y) => { g.beginPath(); g.arc(w * 0.88, h * y, w * 0.055, 0, 7); g.fill(); });
  // quote cards
  const cards = [
    ['"Aku marah banget denger ini"', '#ffffff', '#1b1b1b'],
    ['"jokes berbau seksis"', GOLD, '#1b1b1b'],
    ['"verbal sexual harassment"', RED, '#ffffff'],
    ['"Stop normalizing jokes like this"', '#ffffff', '#1b1b1b'],
  ];
  const n = q.stage ?? 0;
  for (let i = 0; i < Math.min(n, cards.length); i++) {
    const [txt, bg, fg] = cards[i], y = h * (0.3 + i * 0.105);
    g.font = `900 ${w * 0.062}px Inter, Arial`;
    const lines = wrap(g, txt, w * 0.72);
    const ch = lines.length * w * 0.075 + w * 0.04;
    g.fillStyle = bg; g.beginPath(); g.roundRect(w * 0.06, y, w * 0.76, ch, w * 0.03); g.fill();
    g.fillStyle = fg; lines.forEach((l, k) => g.fillText(l, w * 0.09, y + w * 0.055 + k * w * 0.075));
  }
}
function stampPaint(g, w, h, q) {
  g.strokeStyle = RED; g.lineWidth = h * 0.09; g.beginPath(); g.roundRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86, h * 0.14); g.stroke();
  g.fillStyle = RED; g.font = `900 ${h * 0.56}px Inter, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.word || 'SEKSIS', w / 2, h * 0.54);
}
function toothSign(g, w, h) {
  g.fillStyle = '#2c6c8c'; g.beginPath(); g.roundRect(0, 0, w, h, h * 0.15); g.fill();
  // tooth
  g.fillStyle = '#ffffff'; const s = h * 0.7, x0 = h * 0.15, y0 = h * 0.15;
  g.beginPath(); g.moveTo(x0, y0 + s * 0.2); g.quadraticCurveTo(x0, y0, x0 + s * 0.25, y0); g.quadraticCurveTo(x0 + s * 0.5, y0 + s * 0.1, x0 + s * 0.75, y0);
  g.quadraticCurveTo(x0 + s, y0, x0 + s, y0 + s * 0.2); g.lineTo(x0 + s * 0.85, y0 + s); g.lineTo(x0 + s * 0.62, y0 + s * 0.55); g.lineTo(x0 + s * 0.38, y0 + s * 0.55);
  g.lineTo(x0 + s * 0.15, y0 + s); g.closePath(); g.fill();
  g.font = `900 ${h * 0.36}px Inter, Arial`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('DOKTER GIGI', h * 1.05, h * 0.52);
}

const popScale = (obj, s) => { obj.visible = s > 0.001; obj.scale.setScalar(Math.max(0.001, s)); };
function peci(st, p, s = 1) { st.box(0.38 * s, 0.17 * s, 0.38 * s, PECI, { parent: p, pos: [0, 1.56 * s, 0], r: 0.03 }); }
function gradCap(st, p, s = 1) {
  st.box(0.34 * s, 0.1 * s, 0.34 * s, GOWN, { parent: p, pos: [0, 1.53 * s, 0], r: 0.02 });
  st.box(0.56 * s, 0.04 * s, 0.56 * s, '#0b0b0e', { parent: p, pos: [0, 1.6 * s, 0], r: 0.01 });
  st.box(0.04 * s, 0.22 * s, 0.04 * s, GOLD, { parent: p, pos: [0.24 * s, 1.5 * s, 0.24 * s], r: 0.01 });
}
function grad(st, x, z, o = {}) {
  const p = st.person(x, z, { shirt: GOWN, pants: '#101014', skin: o.skin || '#c98f62', s: o.s ?? 1, parent: o.parent });
  st.box(0.5, 0.12, 0.3, o.sash || '#d9a420', { parent: p, pos: [0, 1.12, 0.02], r: 0.02 }); // toga collar
  gradCap(st, p, o.s ?? 1);
  return p;
}
function longHair(st, p) { st.box(0.4, 0.55, 0.14, '#2b1d18', { parent: p, pos: [0, 1.28, -0.16], r: 0.05 }); }

export function build(st) {
  const box = (w, h, d, c, pos, o = {}) => st.box(w, h, d, c, { pos, ...o });
  const R = rng(26);

  // ---------------- world ----------------
  st.terrain(84, 40, { pos: [22, 0, -2], soil: 1.0, rock: 1.6 });
  for (let i = 0; i < 30; i++) {
    const h = 4 + R() * 12, w = 2.2 + R() * 2.5, x = -24 + i * 3.2 + R(), z = -26 - R() * 8;
    box(w, h, 2.5, i % 2 ? '#2a2440' : '#352c4d', [x, h / 2, z], { r: 0.05, cast: false });
    for (let k = 0; k < 4; k++) if (R() > 0.45) box(0.35, 0.35, 0.05, '#ffcf6b', [x - w / 4 + (k % 2) * w / 2, 2 + R() * (h - 3), z + 1.28], { r: 0, cast: false, emissive: '#ffb020', emissiveIntensity: 0.8 });
  }
  for (let i = 0; i < 6; i++) st.cloud(-20 + i * 14, 16 + (i % 3) * 3, -32 - (i % 2) * 6, 1.5 + (i % 3) * 0.4);
  [[-9, -7], [-9.5, 5], [10, -8], [10.5, 6], [26, -7], [26.5, 5], [40.5, -6], [40, 6], [55, -5], [54, 5]].forEach(([x, z], i) => st.tree(x, z, 0.9 + (i % 3) * 0.15, { leaf: '#3f8f55' }));

  // ---------------- graduation hall ----------------
  box(17, 0.08, 17, '#8a6a4f', [0, 0.04, 0], { r: 0.02 });                                 // floor
  box(12.5, 1.0, 4.6, '#5a2238', [0, 0.5, -6]);                                           // stage
  box(12.7, 0.12, 0.2, GOLD, [0, 1.0, -3.68], { r: 0.02 });
  box(14, 7.4, 0.4, '#3b2140', [0, 3.7, -8.6]);                                           // back wall
  st.textPlane('WISUDA SARJANA 2026', 6.4, 0.8, { bg: GOLD, fg: '#2a1630', pos: [0, 6.3, -8.36] });
  st.textPlane('BANDUNG', 3.0, 0.5, { bg: '#2a1630', fg: '#ffffff', pos: [0, 5.45, -8.36] });
  [-5.6, 5.6].forEach((x) => {                                                            // merah-putih
    st.cyl(0.06, 0.06, 4.6, '#d8d8d8', { pos: [x, 3.3, -7.6] });
    box(1.4, 0.45, 0.05, '#d62828', [x + 0.72, 5.25, -7.6], { r: 0 });
    box(1.4, 0.45, 0.05, '#f5f5f5', [x + 0.72, 4.8, -7.6], { r: 0 });
  });
  // senate row
  for (let i = 0; i < 6; i++) { const x = -4.6 + i * 1.84; if (Math.abs(x) < 1) continue;
    box(0.7, 0.9, 0.6, '#7a4a2a', [x, 1.45, -7.6]); const p = st.person(x, -7.2, { shirt: '#4a1f2e', pants: '#2a1220', s: 0.9, y: 1.0 }); gradCap(st, p, 0.9); }
  // podium + speaker
  box(1.5, 1.3, 0.9, '#6b3b2a', [0, 1.65, -4.9]);
  box(1.7, 0.1, 1.0, '#8a5236', [0, 2.33, -4.9], { r: 0.02 });
  const em = st.cyl(0.32, 0.32, 0.05, GOLD, { pos: [0, 1.7, -4.43], seg: 16 }); em.rotation.x = Math.PI / 2;
  st.cyl(0.025, 0.025, 0.5, '#222', { pos: [0.25, 2.6, -4.6] });
  S.mic = st.ico(0.07, '#111', { pos: [0.25, 2.88, -4.55] });
  S.speaker = st.person(0, -5.65, { shirt: SUIT, pants: '#1d1f26', s: 1.15, y: 1.0 });
  peci(st, S.speaker, 1.15);
  box(0.12, 0.35, 0.05, '#e8e8e8', [0, 1.05 * 1.15, 0.14], { parent: S.speaker, r: 0.01 }); // shirt front

  // graduates in rows, facing the stage
  S.grads = [];
  const skins = ['#c98f62', '#b77a52', '#d8a47c', '#a86b45'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    const x = -4.8 + c * 1.6 + (r % 2) * 0.35, z = -2.4 + r * 1.45;
    if (Math.abs(x) < 0.5) continue; // aisle
    const p = grad(st, x, z, { skin: skins[(r + c) % 4] }); p.rotation.y = Math.PI;
    S.grads.push({ p, x, z, ph: R() * 6 });
  }
  // hero graduate
  S.hero = grad(st, HERO[0], HERO[2], { skin: '#c98f62', sash: '#3E8BFF' });
  S.heroArmR = S.hero.children[6];
  S.dipHand = st.group(S.heroArmR, [0, -0.55, 0.1]);
  const dh = st.cyl(0.08, 0.08, 0.7, '#f2e6c8', { parent: S.dipHand, seg: 10 }); dh.rotation.z = Math.PI / 2;
  st.cyl(0.09, 0.09, 0.08, '#c0392b', { parent: S.dipHand, seg: 10 }).rotation.z = Math.PI / 2;
  S.dipFloor = st.group(null, [HERO[0] + 0.5, 0.8, HERO[2] - 0.2]);
  const df = st.cyl(0.08, 0.08, 0.7, '#f2e6c8', { parent: S.dipFloor, seg: 10 }); df.rotation.z = Math.PI / 2;
  st.cyl(0.09, 0.09, 0.08, '#c0392b', { parent: S.dipFloor, seg: 10 }).rotation.z = Math.PI / 2;
  // four books = four years
  S.books = ['#3E8BFF', '#2fb27a', '#e0a33a', '#c0392b'].map((c, i) => {
    const b = box(1.0, 0.22, 0.75, c, [HERO[0] - 1.25, 0.11 + i * 0.23, HERO[2] - 0.3], { r: 0.03 });
    b.rotation.y = (i % 2 ? 0.12 : -0.1); return { b, y: 0.11 + i * 0.23 };
  });

  // quote bubbles in the hall
  S.q1 = st.textPlane('', 6.6, 2.7, { draw: bubble, pos: [0, 5.45, -4.2], tail: 0.5, tailDx: -0.02, fs: 0.12,
    msg: '"Untuk apa saudara-saudara jadi sarjana, untuk apa saudara kuliah di sini kalau nggak ada makan?"' });
  S.q2 = st.textPlane('', 5.0, 1.9, { draw: bubble, pos: [-1.2, 6.9, 2.0], tail: 0.6, tailDx: 0.1, fs: 0.15,
    msg: '"Yang paling penting bagi suatu negara adalah makan, pangan."' });

  // ---------------- balance scale (makan vs gelar) ----------------
  box(1.8, 0.22, 1.1, '#3a2a22', [SC[0], 0.11, SC[2]]);
  S.scale = st.group(null, SC);
  st.cyl(0.13, 0.16, BEAM_Y, '#c9a24a', { parent: S.scale, pos: [0, BEAM_Y / 2, 0], metalness: 0.4, roughness: 0.4 });
  st.ico(0.22, '#e0b85a', { parent: S.scale, pos: [0, BEAM_Y + 0.15, 0], metalness: 0.4 });
  S.beam = st.group(S.scale, [0, BEAM_Y, 0]);
  box(ARM * 2 + 0.3, 0.16, 0.18, '#d8b15a', [0, 0, 0], { parent: S.beam, metalness: 0.4, roughness: 0.4 });
  S.pans = [-1, 1].map((s) => {
    const g = st.group(S.scale, [s * ARM, BEAM_Y - HANG, 0]);
    st.cyl(0.02, 0.02, HANG, '#c9a24a', { parent: g, pos: [0, HANG / 2, 0], seg: 4 });
    st.cyl(0.95, 0.75, 0.14, '#d8b15a', { parent: g, seg: 18, metalness: 0.4, roughness: 0.4 });
    return g;
  });
  // left: rice bowl
  st.cyl(0.6, 0.38, 0.45, '#f1ede4', { parent: S.pans[0], pos: [0, 0.3, 0], seg: 16 });
  const rice = st.ico(0.58, '#fbfbf4', { parent: S.pans[0], pos: [0, 0.55, 0], detail: 1 }); rice.scale.set(1, 0.55, 1);
  st.box(0.26, 0.16, 0.12, '#c66a2e', { parent: S.pans[0], pos: [0.18, 0.82, 0.1], r: 0.04 });
  st.ico(0.12, '#5aa04a', { parent: S.pans[0], pos: [-0.22, 0.8, 0.12] });
  // right: mortarboard + diploma
  st.box(0.5, 0.18, 0.5, GOWN, { parent: S.pans[1], pos: [0, 0.18, 0], r: 0.03 });
  st.box(0.95, 0.06, 0.95, '#0b0b0e', { parent: S.pans[1], pos: [0, 0.3, 0], r: 0.01 }).rotation.y = 0.5;
  st.box(0.05, 0.3, 0.05, GOLD, { parent: S.pans[1], pos: [0.4, 0.18, 0.2], r: 0.01 });
  const dp = st.cyl(0.11, 0.11, 0.9, '#f2e6c8', { parent: S.pans[1], pos: [0, 0.45, 0.42], seg: 10 }); dp.rotation.z = Math.PI / 2;
  st.cyl(0.12, 0.12, 0.1, '#c0392b', { parent: S.pans[1], pos: [0, 0.45, 0.42], seg: 10 }).rotation.z = Math.PI / 2;

  // ---------------- dentist room ----------------
  box(8.5, 0.08, 7, '#dfe8ea', [DX, 0.04, DZ + 0.5], { r: 0.02 });
  box(8.5, 5.2, 0.3, '#bfe0e0', [DX, 2.6, DZ - 3.0]);
  box(0.3, 5.2, 4.5, '#cde6e6', [DX - 4.1, 2.6, DZ - 0.9]);
  st.textPlane('', 3.6, 0.9, { draw: toothSign, pos: [DX + 1.6, 4.4, DZ - 2.83] });
  box(1.2, 1.6, 0.6, '#f7f7f7', [DX + 3.2, 0.8, DZ - 2.4]);                  // cabinet
  // chair
  st.cyl(0.35, 0.5, 0.5, '#d9dde2', { pos: [DX, 0.3, DZ], seg: 12 });
  box(1.0, 0.22, 1.5, '#2c9cae', [DX, 0.7, DZ + 0.2]);
  const back = box(1.0, 1.4, 0.22, '#2c9cae', [DX, 1.25, DZ - 0.75]); back.rotation.x = -0.6;
  box(1.0, 0.2, 0.9, '#2c9cae', [DX, 0.55, DZ + 1.15]).rotation.x = 0.5;
  // lamp
  st.cyl(0.05, 0.05, 3.2, '#c9ced6', { pos: [DX - 1.2, 1.6, DZ - 1.6] });
  box(1.4, 0.08, 0.08, '#c9ced6', [DX - 0.55, 3.15, DZ - 1.6]);
  S.lamp = st.cyl(0.32, 0.18, 0.2, '#f7f2c6', { pos: [DX, 3.0, DZ - 1.2], seg: 12, emissive: '#fff5b0', emissiveIntensity: 0.9 });
  // patient (the speaker, reclined)
  S.patient = st.group(null, [DX, 0.82, DZ + 0.2]);
  const pp = st.person(0, 0, { shirt: SUIT, pants: '#1d1f26', parent: S.patient, s: 1.0 });
  peci(st, pp, 1.0);
  pp.position.set(0, -0.3, 0.25); S.patient.rotation.x = -1.05;
  // dentist (young woman)
  S.dentist = st.person(DX + 1.35, DZ + 0.1, { shirt: '#f4f6f8', pants: '#7fb8c8', skin: '#d8a47c' });
  longHair(st, S.dentist);
  S.dentist.rotation.y = -1.25;
  S.q3 = st.textPlane('', 4.6, 2.0, { draw: bubble, pos: [DX - 0.2, 4.0, DZ + 0.8], tail: 0.55, tailDx: 0.02, fs: 0.13,
    msg: '"Saya juga baru ke dokter gigi, saya lihat dokter giginya muda, cewek lagi"' });
  S.q4 = st.textPlane('', 4.6, 2.0, { draw: bubble, pos: [DX - 0.2, 4.0, DZ + 0.8], tail: 0.55, tailDx: 0.02, fs: 0.13,
    msg: '"jadi suruh buka mulutnya, lama pun udah gak apa-apa deh, pegangnya halus"' });

  // ---------------- laughter ----------------
  S.haha = [];
  for (let i = 0; i < 9; i++) {
    const p = st.textPlane('HAHA', 1.3, 0.5, { fg: GOLD, font: 88, weight: 900, rotY: Math.PI, pos: [-4.2 + (i % 5) * 2.0 + (i > 4 ? 1 : 0), 2.4 + (i > 4 ? 0.9 : 0), -2 + (i % 3) * 1.5] });
    S.haha.push(p);
  }

  // ---------------- giant phone (reaction) ----------------
  box(8, 0.08, 6, '#5d566a', [PX, 0.04, PZ + 1.5], { r: 0.02 });
  box(3.9, 7.2, 0.4, '#111216', [PX + 0.6, 3.75, PZ], { r: 0.25 });
  S.screen = st.textPlane('', 3.5, 6.8, { draw: screen, stage: 0, pos: [PX + 0.6, 3.75, PZ + 0.21], ppu: 160 });
  box(1.2, 0.18, 0.05, '#2a2b30', [PX + 0.6, 7.15, PZ + 0.22], { r: 0.05 });
  S.audrey = st.person(PX - 1.05, PZ + 3.0, { shirt: '#f4f6f8', pants: '#7fb8c8', skin: '#d8a47c', s: 1.15 });
  longHair(st, S.audrey);
  S.audrey.rotation.y = 0.35;
  S.stamp = st.textPlane('', 2.4, 0.9, { draw: stampPaint, word: 'SEKSIS', pos: [PX + 0.6, 5.75, PZ + 0.5] });
  S.stamp.rotation.z = -0.14;

  // comment bubbles (warganet)
  S.comments = [
    [PX - 0.3, 8.45, 0.4, 'Makan itu kebutuhan biologis', '#e07a5f'],
    [PX + 1.5, 7.35, 0.7, 'bukan cita-cita peradaban', '#3d8bd9'],
    [PX - 2.0, 5.6, 0.2, '', '#81b29a'], [PX + 3.0, 4.4, 0.3, '', '#f2cc8f'],
    [PX - 1.9, 3.4, 0.8, '', '#9b5de5'], [PX + 3.1, 6.1, 0.0, '', '#f15bb5'],
  ].map(([x, y, z, msg, av], i) => {
    const w = msg ? 3.3 : 1.7, h = msg ? 0.95 : 0.6;
    const m = st.textPlane('', w, h, { draw: comment, msg, av, fs: msg ? 0.27 : 0.26, pos: [x, y, PZ + 0.8 + z] });
    return { m, y, i };
  });

  // ---------------- hierarchy pyramid ----------------
  S.tiers = [7.6, 5.6, 3.6, 1.8].map((w, i) => box(w, 1.1, 3.0 - i * 0.4, ['#4b3d5e', '#5a4a70', '#6a5882', '#7a6794'][i], [YX, 0.55 + i * 1.1, YZ]));
  S.top = st.person(YX, YZ, { shirt: SUIT, pants: '#1d1f26', y: 4.4, s: 1.1 }); peci(st, S.top, 1.1);
  box(0.9, 0.8, 0.5, '#6b3b2a', [YX, 4.8, YZ + 0.55]);
  S.under = [];
  [[3, [-1.35, 1.35], 3.3], [2, [-2.3, 2.3], 2.2], [1, [-3.3, 3.3], 1.1], [0, [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6], 0]].forEach(([tier, xs, y]) => {
    xs.forEach((dx, k) => { const p = st.person(YX + dx, YZ + 0.6, { shirt: ['#3E8BFF', '#2fb27a', '#e0a33a', '#8e44ad', '#16a085', '#d35400'][(k + tier) % 6], y, s: 0.85 }); if (!tier) p.position.z = YZ + 2.4; S.under.push({ p, tier, k }); });
  });

  // final question mark
  S.qmark = st.textPlane('?', 2.6, 3.4, { fg: GOLD, font: 640, weight: 900, pos: [0, 10.5, -3] });
}

export function update(st, t) {
  const B = (id) => st.B(id), W = (id, w, n) => st.wordT(id, w, n);
  const hk = B('hook'), k1 = B('kutip1'), kx = B('konteks'), k2 = B('kutip2'), tw = B('twist'), k3 = B('kutip3'), k4 = B('kutip4'),
    ta = B('tawa'), au = B('audrey'), co = B('contoh'), wn = B('warganet'), pe = B('penutup'), ct = B('cta');
  const pop = (t0, d = 0.3) => prog(t, t0, t0 + d, ease.out);
  const out = (t0, d = 0.3) => 1 - prog(t, t0, t0 + d);
  const popB = (t0, d = 0.35) => prog(t, t0, t0 + d, ease.back);

  // ---------------- camera ----------------
  const C = {
    HERO: { pos: [4.0, 2.7, 13.6], look: [1.2, 1.4, 7.2], fov: 38 },
    OVER: { pos: [3.4, 3.8, 15.5], look: [0.2, 3.6, -4], fov: 40 },
    STAGE: { pos: [3.4, 3.8, 9.5], look: [0, 3.4, -5.5], fov: 40 },
    SCALE: { pos: [0.4, 5.0, 17.5], look: [-1.6, 4.1, 2.5], fov: 40 },
    TRANS: { pos: [9.5, 7.5, 18], look: [12, 2.5, -1], fov: 42 },
    DENT: { pos: [21.4, 4.2, 12.8], look: [DX + 0.3, 2.4, DZ], fov: 40 },
    DENT2: { pos: [20.4, 3.7, 11.6], look: [DX + 0.3, 2.3, DZ], fov: 40 },
    LAUGH: { pos: [-4.2, 4.6, -5.2], look: [0.5, 1.2, 2.5], fov: 44 },
    PHONE: { pos: [34.0, 4.2, 12.5], look: [PX + 0.1, 3.9, PZ], fov: 40 },
    PYR: { pos: [YX + 1.5, 5.0, 17.5], look: [YX, 3.2, YZ], fov: 40 },
    WARGA: { pos: [35.2, 5.2, 17.0], look: [PX + 0.6, 5.0, PZ], fov: 42 },
    CLOSE: { pos: [0.5, 4.6, 15.5], look: [-1.6, 3.2, 2.5], fov: 40 },
    FINAL: { pos: [9, 15, 30], look: [1, 4.5, -2], fov: 44 },
  };
  const k = (tt, s) => ({ t: tt, ...C[s] });
  const tPres = W('hook', 'presiden');
  st.cam(t, [
    k(0, 'HERO'), k(tPres, 'HERO'), k(k1.at(0.15), 'OVER'), k(k1.e, 'OVER'), k(kx.at(0.25), 'STAGE'), k(kx.e, 'STAGE'),
    k(k2.at(0.25), 'SCALE'), k(k2.e, 'SCALE'), k(tw.at(0.45), 'TRANS'), k(tw.e, 'DENT'), k(k3.e, 'DENT'), k(k4.at(0.4), 'DENT2'), k(k4.e, 'DENT2'),
    k(ta.at(0.3), 'LAUGH'), k(ta.e, 'LAUGH'), k(au.at(0.2), 'PHONE'), k(au.e, 'PHONE'), k(co.at(0.25), 'PYR'), k(co.e, 'PYR'),
    k(wn.at(0.25), 'WARGA'), k(wn.e, 'WARGA'), k(pe.at(0.25), 'CLOSE'), k(pe.e, 'CLOSE'), k(ct.at(0.5), 'FINAL'), k(ct.e + 1, 'FINAL'),
  ]);

  // ---------------- mood light ----------------
  const red = prog(t, tw.s, tw.at(0.6)) * out(au.s, 0.6) * 0.75 + prog(t, au.s, au.at(0.3)) * out(wn.e, 0.6) * 0.35;
  st.sun.color.set('#ffffff').lerp(new THREE.Color('#ff7a6a'), red);

  // ---------------- hook: hero + books ----------------
  const tEmp = W('hook', 'empat'), tWis = W('hook', 'wisuda');
  S.books.forEach((o, i) => { const ts = tEmp - 0.1 + i * 0.16, p = prog(t, ts, ts + 0.3, ease.out); o.b.visible = t > ts; o.b.position.y = o.y + (1 - p) * 2.4; });
  const turn = prog(t, tPres, k1.at(0.15));
  S.hero.rotation.y = lerp(-0.35, Math.PI - 0.2, turn);
  const raise = prog(t, tWis - 0.1, tWis + 0.35, ease.back) * out(tPres, 0.4);
  S.hero.arm(0.12, 0.15 + 2.5 * raise);
  S.hero.position.y = raise > 0.05 && raise < 1 ? 0 : 0;
  st.label('4 tahun kuliah', [HERO[0] - 1.25, 1.0, HERO[2] - 0.3], { kind: 'yellow', dx: -60, dy: -260, a: pop(W('hook', 'tahun')) * out(tPres) });
  st.label('Wisuda!', [HERO[0], 1.9, HERO[2]], { kind: 'green', dx: 110, dy: -250, a: pop(tWis) * out(tPres) });

  // diploma drop on "makan"
  const tMakan = W('kutip1', 'makan'), tSarj = W('kutip1', 'sarjana');
  const drop = prog(t, tMakan, tMakan + 0.5, ease.bounce);
  S.dipHand.visible = t < tMakan;
  S.dipFloor.visible = t >= tMakan && t < k2.s;
  S.dipFloor.position.y = lerp(0.85, 0.1, drop); S.dipFloor.rotation.set(drop * 1.2, 0, drop * 0.5);
  st.label('Ijazah', [HERO[0] + 0.5, 0.2, HERO[2] - 0.2], { kind: 'white', dx: 140, dy: 80, a: pop(tMakan + 0.3) * out(kx.s) });

  // ---------------- speaker ----------------
  const talking = (t > k1.s && t < k2.e) || (t > tw.at(0.4) && t < ta.s) ? 1 : 0;
  S.speaker.arm(0.2 + talking * (0.5 + 0.4 * Math.sin(t * 5)), 0.2 + talking * (0.9 + 0.5 * Math.sin(t * 3.7 + 1)));
  S.speaker.head.rotation.y = Math.sin(t * 1.3) * 0.25;

  // quote bubble 1 & 2
  popScale(S.q1, popB(k1.s - 0.05) * out(kx.s - 0.05, 0.25));
  popScale(S.q2, popB(k2.s + 0.05) * out(tw.at(0.3), 0.25));
  if (t > k1.s && t < kx.e + 0.2) {
    st.label('Untuk apa sarjana?', [HERO[0], 1.6, HERO[2]], { kind: 'red', dx: 60, dy: 120, a: pop(tSarj) * out(kx.s) });
    const kA = out(kx.e - 0.1);
    st.label('Presiden Prabowo', [0, 2.7, -5.6], { kind: 'white', dx: -150, dy: -170, a: pop(W('konteks', 'prabowo')) * kA });
    st.label('Wisuda UKRI Bandung', [0, 5.9, -8.3], { kind: 'yellow', dx: 0, dy: 160, leader: false, a: pop(W('konteks', 'wisuda')) * kA });
    st.label('Minggu, 6 Des 2026', [0, 1.0, -4.0], { kind: 'yellow', dx: 120, dy: 230, a: pop(W('konteks', 'desember')) * kA });
    st.label('Sumber: YouTube Setpres', [0, 1.0, -4.0], { kind: 'dark', dx: 120, dy: 330, leader: false, a: pop(W('konteks', 'desember') + 0.3) * kA });
  }

  // ---------------- balance scale ----------------
  const scIn = popB(k2.s - 0.1, 0.45);
  popScale(S.scale, scIn);
  const tPang = W('kutip2', 'makan');
  const tipA = 0.34 * prog(t, tPang - 0.1, tPang + 0.7, ease.bounce);
  const level = prog(t, W('penutup', 'tapi'), W('penutup', 'tapi') + 1.2, ease.inOut);
  const ang = tipA * (1 - level) + Math.sin(t * 1.6) * 0.012;
  S.beam.rotation.z = ang;
  S.pans.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * ARM * Math.cos(ang), BEAM_Y + s * ARM * Math.sin(ang) - HANG, 0); });
  const panW = (i) => { const s = i ? 1 : -1; return [SC[0] + s * ARM * Math.cos(ang), BEAM_Y + s * ARM * Math.sin(ang) - HANG + 0.9, SC[2]]; };
  if (t > k2.s && t < tw.at(0.4)) {
    const a = out(tw.at(0.25));
    st.label('MAKAN', panW(0), { kind: 'yellow', dx: -60, dy: 150, a: pop(tPang) * a });
    st.label('GELAR SARJANA', panW(1), { kind: 'white', dx: 40, dy: -120, a: pop(tPang + 0.2) * a });
    st.label('"Paling penting"', panW(0), { kind: 'red', dx: -30, dy: -170, a: pop(W('kutip2', 'penting')) * a });
  }

  // ---------------- twist ----------------
  st.label('Belum selesai...', [DX - 4, 4.5, DZ], { kind: 'red', dy: -80, leader: false, a: pop(W('twist', 'candaan')) * out(tw.e) });

  // ---------------- dentist joke ----------------
  popScale(S.q3, popB(k3.s - 0.05) * out(k4.s - 0.1, 0.2));
  popScale(S.q4, popB(k4.s - 0.05) * out(ta.s, 0.25));
  S.lamp.material.emissiveIntensity = 0.7 + 0.2 * Math.sin(t * 3);
  const reach = prog(t, W('kutip4', 'buka'), W('kutip4', 'buka') + 0.5);
  S.dentist.arm(0.15, 0.15 + 1.2 * reach);
  S.patient.children[0].head.rotation.x = t > k4.s && t < ta.s ? -0.3 : 0;
  if (t > k3.s && t < ta.s + 0.2) {
    const a = out(ta.s - 0.05);
    st.label('Dokter gigi', [DX + 1.35, 1.6, DZ + 0.1], { kind: 'white', dx: 140, dy: 120, a: pop(W('kutip3', 'dokter', 1)) * out(W('kutip3', 'muda') - 0.05) });
    st.label('"Muda, cewek lagi"', [DX + 1.35, 1.6, DZ + 0.1], { kind: 'red', dx: 140, dy: 120, a: pop(W('kutip3', 'cewek')) * out(k4.s) });
    st.label('"Pegangnya halus"', [DX + 0.9, 1.5, DZ + 0.2], { kind: 'red', dx: 170, dy: -190, a: pop(W('kutip4', 'pegangnya')) * a });
    st.arrow([DX + 3.0, 2.6, DZ + 1.6], [DX + 1.55, 1.3, DZ + 0.2], { p: pop(W('kutip4', 'pegangnya'), 0.4), a, width: 10 });
  }

  // ---------------- laughter ----------------
  const tTaw = W('tawa', 'tertawa');
  const laugh = t > tTaw - 0.2 && t < au.s + 0.1;
  S.grads.forEach((g) => {
    const b = laugh ? Math.abs(Math.sin(t * 9 + g.ph)) * 0.12 : 0;
    g.p.position.y = b; g.p.arm(laugh ? 0.6 + 0.4 * Math.sin(t * 8 + g.ph) : 0.12, laugh ? 0.6 + 0.4 * Math.sin(t * 7 + g.ph) : 0.12);
    g.p.head.rotation.x = laugh ? Math.sin(t * 10 + g.ph) * 0.25 : 0;
  });
  S.haha.forEach((h, i) => {
    const ts = tTaw - 0.1 + i * 0.07, s = popB(ts, 0.3) * out(au.s, 0.2);
    popScale(h, s); h.position.y += 0; h.rotation.z = Math.sin(t * 6 + i) * 0.12;
  });
  st.label('Hadirin tertawa', [0, 1.2, 1.0], { kind: 'red', dy: 260, a: pop(tTaw) * out(au.s - 0.05) });

  // ---------------- reaction on the phone ----------------
  const tMar = W('audrey', 'marah'), tSek = W('audrey', 'seksis'), tPel = W('audrey', 'pelecehan'), tCon = W('contoh', 'contoh');
  const stage = t > W('warganet', 'warganet') ? 4 : t > tPel ? 3 : t > tSek ? 2 : t > tMar - 0.15 ? 1 : 0;
  S.screen.setText('', { draw: screen, stage });
  popScale(S.stamp, prog(t, tSek, tSek + 0.3, ease.back) * out(co.s, 0.25));
  S.audrey.arm(t > tMar ? 0.9 + 0.15 * Math.sin(t * 6) : 0.12, t > tMar ? 0.9 + 0.15 * Math.sin(t * 6 + 1) : 0.12);
  S.audrey.head.rotation.y = t > tMar && t < co.s ? Math.sin(t * 7) * 0.2 : 0;
  if (t > au.s && t < co.s + 0.2) {
    const a = out(co.s);
    st.label('drg. Audrey Fanny', [PX - 1.05, 1.9, PZ + 3.0], { kind: 'white', dx: -40, dy: 210, a: pop(W('audrey', 'audrey')) * a });
    st.label('Marah banget', [PX - 1.05, 1.9, PZ + 3.0], { kind: 'red', dx: -40, dy: 300, leader: false, a: pop(tMar) * a });
    st.label('Pelecehan seksual verbal', [PX + 0.6, 1.6, PZ + 0.5], { kind: 'red', dx: 60, dy: 350, a: pop(tPel) * a });
  }

  // ---------------- hierarchy: jabatan = contoh ----------------
  const tJab = W('contoh', 'jabatan'), tBaw = W('contoh', 'bawahnya');
  S.top.arm(0.2 + 0.5 * pop(tJab), 0.2 + 2.0 * pop(tJab));
  S.under.forEach((u) => {
    const ts = tCon + (3 - u.tier) * 0.35 + u.k * 0.04, c = pop(ts, 0.3);
    u.p.arm(0.15 + 0.4 * c, 0.15 + 1.8 * c);
  });
  if (t > co.s && t < wn.s + 0.2) {
    const a = out(wn.s);
    st.label('Jabatan tertinggi', [YX, 6.2, YZ], { kind: 'yellow', dx: 0, dy: -120, a: pop(tJab) * a });
    [[5.8, 4.4], [4.4, 3.3], [3.3, 2.2], [2.2, 1.0]].forEach(([y0, y1], i) => {
      st.arrow([YX + 0.9, y0 - 0.3, YZ + 0.8], [YX + 2.0 + i * 0.6, y1 - 0.3, YZ + 0.8], { p: prog(t, tCon - 0.1 + i * 0.35, tCon + 0.25 + i * 0.35, ease.out), a, width: 10, color: GOLD });
    });
    st.label('Jadi contoh', [YX + 2.6, 3.0, YZ + 0.8], { kind: 'red', dx: 120, dy: -60, a: pop(tCon) * a });
    st.label('Orang di bawahnya', [YX, 0.6, YZ + 1.6], { kind: 'white', dy: 230, a: pop(tBaw) * a });
  }

  // ---------------- warganet ----------------
  const tBio = W('warganet', 'makan'), tCita = W('warganet', 'bukan');
  S.comments.forEach((c) => {
    const ts = c.i === 0 ? tBio - 0.1 : c.i === 1 ? tCita - 0.1 : wn.s + 0.15 + c.i * 0.18;
    popScale(c.m, popB(ts, 0.35) * out(pe.s + 0.2, 0.3));
    c.m.position.y = c.y + Math.sin(t * 2 + c.i) * 0.08;
  });
  st.label('Warganet', [PX - 0.3, 8.45, PZ + 1.2], { kind: 'yellow', dx: -60, dy: -130, a: pop(wn.s + 0.1) * out(wn.e) });

  // ---------------- penutup + cta ----------------
  if (t > pe.s - 0.1) {
    const a = out(ct.at(0.4));
    st.label('Pangan memang penting', panW(0), { kind: 'green', dx: -40, dy: -200, a: pop(W('penutup', 'penting')) * a });
    st.label('Gelar jadi candaan?', panW(1), { kind: 'red', dx: 20, dy: -170, a: pop(W('penutup', 'gelar')) * a });
    st.label('Perempuan jadi candaan?', [SC[0], 1.2, SC[2]], { kind: 'red', dx: 60, dy: 260, a: pop(W('penutup', 'perempuan')) * a });
  }
  const qm = popB(ct.s, 0.5);
  popScale(S.qmark, qm * 1.6); S.qmark.rotation.y = Math.sin(t * 1.8) * 0.3;
  st.label('Setuju atau tersinggung?', [0, 8.6, -3], { kind: 'yellow', dy: 40, leader: false, a: pop(W('cta', 'setuju')) });
  st.label('Tulis di komentar', [0, 8.6, -3], { kind: 'white', dy: 130, leader: false, a: pop(W('cta', 'tulis')) });
}

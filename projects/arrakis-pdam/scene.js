// "Arrakis dikelola PDAM" — satire reel. Six sets spread along x on one big procedural desert:
//   meter(0) · tent(60) · stillsuit+well(120) · PDAM office(180) · sandworm(240) · invader landing(300)
// Each set has its own root group; only the active one is visible (keeps SwiftShader fast).
import { ease, prog, lerp, clamp01, rng, THREE } from '/engine/stage.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initLib, M, G, V, grp, mesh, panel, rr, txt, ctex, human, pose, mix, walk, P, stillsuit, officerKit, trooperKit, commanderKit,
  faucet, bucket, waterMeter, jerrycan, signBoard, paperStack, ribbon, phone, smooth, metalM } from './lib.js';
import { terrain, mesas, skyBodies, groundY, tent, well, office, scooter, sandworm, dropship, particles } from './world.js';

const S = {};
const RED = '#E5484D', GOLD = '#F5B82E', BLUE = '#1f5fb8';
const BEATLOC = { hook: 'meter', serang: 'tent', jam2: 'tent', hari12: 'tent', pasir: 'tent', stillsuit: 'suit', segel: 'suit',
  izin: 'office', cuti: 'office', tagihan: 'office', telepon: 'office', jawab: 'office', cacing: 'worm', stiker: 'worm',
  kuasai: 'hark', denda: 'hark', mundur: 'hark', penutup: 'meter' };

// ------------------------------------------------------------------ painters
function drop(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r * 1.5); c.bezierCurveTo(x + r * 1.25, y - r * 0.1, x + r, y + r, x, y + r); c.bezierCurveTo(x - r, y + r, x - r * 1.25, y - r * 0.1, x, y - r * 1.5); c.fill(); }
function cardPaint(c, w, h) {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a6fd0'); g.addColorStop(1, '#123f86');
  c.fillStyle = g; rr(c, 0, 0, w, h, h * 0.08); c.fill();
  c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(w * 0.9, h * 1.1, h * (0.3 + i * 0.16), 0, 7); c.fill(); }
  drop(c, h * 0.18, h * 0.2, h * 0.08, '#fff');
  txt(c, 'PDAM TIRTA ARRAKIS', h * 0.33, h * 0.17, h * 0.1, '#fff', 900, 'left');
  txt(c, 'KARTU PELANGGAN', h * 0.33, h * 0.29, h * 0.07, '#cfe2ff', 800, 'left');
  c.fillStyle = '#e8c35a'; rr(c, h * 0.1, h * 0.42, h * 0.2, h * 0.15, h * 0.03); c.fill();
  [['No. Pel', '0001-SIETCH-TABR'], ['Nama', 'FREMEN (KOLEKTIF)'], ['Golongan', 'R-1 / GURUN'], ['Status', 'MENUNGGAK']].forEach(([a, b], i) => {
    txt(c, a, h * 0.4, h * (0.46 + i * 0.12), h * 0.06, '#a9c8f5', 700, 'left');
    txt(c, b, h * 0.82, h * (0.46 + i * 0.12), h * 0.07, i === 3 ? '#ffb4a8' : '#fff', 900, 'left');
  });
}
function hBoard(c, w, h) {
  c.fillStyle = '#3a2b1c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#d9c39a'; c.lineWidth = h * 0.02; c.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
  txt(c, 'SERANGAN HARKONNEN', w / 2, h * 0.2, h * 0.12, '#f0e2c4', 900);
  txt(c, 'H-3', w / 2, h * 0.53, h * 0.42, '#ff5a45', 900);
  txt(c, 'STOK AIR PASUKAN: 0 L', w / 2, h * 0.85, h * 0.1, '#f0e2c4', 800);
}
function dayBoard(c, w, h, q) {
  c.fillStyle = '#25352c'; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 30; i++) c.fillRect(Math.random() * 0, i * h / 30, w, 1);
  txt(c, 'HARI KE-', w * 0.42, h * 0.52, h * 0.32, '#f3f1ea', 800);
  txt(c, String(q.day || 1), w * 0.82, h * 0.52, h * 0.55, '#ffd84a', 900);
}
function rulePaint(c, w, h) {
  c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, h);
  c.fillStyle = BLUE; c.fillRect(0, 0, w, h * 0.17);
  txt(c, 'PERATURAN BARU No. 07/2026', w / 2, h * 0.09, h * 0.075, '#fff', 900);
  txt(c, 'DAUR ULANG KERINGAT', w / 2, h * 0.3, h * 0.085, '#1b1b1b', 900);
  txt(c, 'WAJIB PAKAI METERAN', w / 2, h * 0.43, h * 0.095, '#c0281f', 900);
  c.fillStyle = '#e8e2d2'; c.fillRect(w * 0.08, h * 0.52, w * 0.84, h * 0.004);
  txt(c, 'Tarif progresif: per tetes', w / 2, h * 0.62, h * 0.065, '#333', 700);
  txt(c, 'Rp 2.500 / tetes', w / 2, h * 0.75, h * 0.08, '#1b1b1b', 900);
  c.save(); c.translate(w * 0.78, h * 0.86); c.rotate(-0.2); c.strokeStyle = '#c0281f'; c.lineWidth = h * 0.015; c.beginPath(); c.arc(0, 0, h * 0.09, 0, 7); c.stroke(); txt(c, 'SAH', 0, 0, h * 0.06, '#c0281f'); c.restore();
}
function sealSign(c, w, h) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#c0281f'; c.lineWidth = h * 0.05; c.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08);
  txt(c, 'DISEGEL', w / 2, h * 0.34, h * 0.3, '#c0281f', 900);
  txt(c, 'BELUM ADA IZIN', w / 2, h * 0.63, h * 0.13, '#1b1b1b', 900);
  txt(c, 'PDAM TIRTA ARRAKIS', w / 2, h * 0.82, h * 0.09, BLUE, 800);
}
function cutiPaint(c, w, h) {
  c.fillStyle = '#ffffff'; rr(c, 0, 0, w, h, h * 0.06); c.fill();
  c.fillStyle = '#c0281f'; rr(c, 0, 0, w, h * 0.24, h * 0.06); c.fill(); c.fillRect(0, h * 0.12, w, h * 0.12);
  txt(c, 'PENGUMUMAN', w / 2, h * 0.12, h * 0.13, '#fff', 900);
  txt(c, 'KEPALA CABANG', w / 2, h * 0.42, h * 0.14, '#1b1b1b', 900);
  txt(c, 'SEDANG CUTI', w / 2, h * 0.62, h * 0.17, '#c0281f', 900);
  txt(c, 'Persetujuan ditunda s/d batas waktu tidak ditentukan', w / 2, h * 0.84, h * 0.055, '#555', 700);
}
function planetPaint(c, w, h) {
  c.fillStyle = '#0e1530'; rr(c, 0, 0, w, h, h * 0.08); c.fill();
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect((i * 97) % w, (i * 53) % (h * 0.7), 2, 2); }
  const cx = w * 0.62, cy = h * 0.42, r = h * 0.26;
  const g = c.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r); g.addColorStop(0, '#7fe0ff'); g.addColorStop(1, '#1f63b8');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  c.fillStyle = '#4fbf6a'; c.beginPath(); c.ellipse(cx - r * 0.2, cy - r * 0.1, r * 0.35, r * 0.22, 0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(cx + r * 0.35, cy + r * 0.35, r * 0.25, r * 0.15, -0.3, 0, 7); c.fill();
  c.strokeStyle = 'rgba(255,220,150,.8)'; c.lineWidth = h * 0.015; c.beginPath(); c.ellipse(cx, cy, r * 1.5, r * 0.35, -0.25, 0, 7); c.stroke();
  // beach chair + umbrella
  c.fillStyle = '#ff6b4a'; c.beginPath(); c.moveTo(w * 0.1, h * 0.55); c.quadraticCurveTo(w * 0.22, h * 0.38, w * 0.34, h * 0.55); c.fill();
  c.strokeStyle = '#ddd'; c.lineWidth = h * 0.01; c.beginPath(); c.moveTo(w * 0.22, h * 0.48); c.lineTo(w * 0.22, h * 0.7); c.stroke();
  c.strokeStyle = '#f5c26b'; c.lineWidth = h * 0.02; c.beginPath(); c.moveTo(w * 0.12, h * 0.72); c.lineTo(w * 0.3, h * 0.64); c.lineTo(w * 0.34, h * 0.72); c.stroke();
  txt(c, 'DI PLANET LAIN', w / 2, h * 0.86, h * 0.14, '#ffd84a', 900);
}
function receiptPaint(c, w, h) {
  c.save(); c.translate(w, h); c.rotate(Math.PI); // seen from the front: rotate so it reads toward the camera
  c.fillStyle = '#fbfaf5'; c.fillRect(0, 0, w, h);
  txt(c, 'PDAM TIRTA ARRAKIS', w / 2, 60, 26, '#1b1b1b', 900);
  txt(c, 'TAGIHAN AIR BULAN INI', w / 2, 96, 18, '#444', 800);
  const items = ['Pemakaian 11 menit', 'Biaya beban', 'Biaya meteran stillsuit', 'Abonemen gurun', 'Retribusi pasir', 'Biaya gangguan teknis', 'Biaya call center', 'Biaya antre', 'Materai galaksi', 'Penyesuaian tarif', 'Biaya segel sumur', 'Biaya administrasi', 'Denda keterlambatan'];
  let y = 150;
  for (let i = 0; y < h - 300; i++) {
    const it = items[i % items.length];
    txt(c, it, 16, y, 15, '#333', 700, 'left');
    txt(c, 'Rp ' + (((i * 7919) % 90) + 10) + '.000', w - 16, y, 15, '#111', 800, 'right');
    y += 34;
    if (i % 6 === 5) { c.fillStyle = '#bbb'; for (let x = 10; x < w - 10; x += 10) c.fillRect(x, y - 18, 5, 2); }
  }
  c.fillStyle = '#111'; c.fillRect(10, h - 270, w - 20, 3);
  txt(c, 'TOTAL', w / 2, h - 225, 30, '#111', 900);
  txt(c, 'Rp 3.300.000', w / 2, h - 170, 40, '#c0281f', 900);
  txt(c, 'naik 3x lipat', w / 2, h - 120, 22, '#c0281f', 800);
  txt(c, 'air mengalir: 11 menit', w / 2, h - 80, 18, '#333', 700);
  c.restore();
}
function billPaint(c, w, h) {
  c.fillStyle = '#f4efe1'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#d9cfb6'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h);
  let y = 30;
  for (let i = 0; i < 26; i++) {
    const yr = 1 + i * 13;
    const isDenda = i % 4 === 3;
    txt(c, isDenda ? 'DENDA KETERLAMBATAN' : 'Tunggakan thn ' + String(yr).padStart(4, '0'), 18, y, 15, isDenda ? '#c0281f' : '#2a2a2a', 800, 'left');
    txt(c, isDenda ? '+ Rp 9.999.999' : 'Rp ' + ((i * 37) % 900 + 100) + '.000', w - 18, y, 15, isDenda ? '#c0281f' : '#111', 900, 'right');
    y += 38;
  }
}
function callPaint(c, w, h, q) {
  if (q.mode === 'answer') {
    c.fillStyle = '#ffffff'; rr(c, w * 0.02, h * 0.04, w * 0.96, h * 0.74, h * 0.1); c.fill();
    c.beginPath(); c.moveTo(w * 0.7, h * 0.76); c.lineTo(w * 0.86, h * 0.97); c.lineTo(w * 0.86, h * 0.74); c.fill();
    c.fillStyle = BLUE; c.beginPath(); c.arc(w * 0.14, h * 0.24, h * 0.1, 0, 7); c.fill();
    txt(c, 'CS', w * 0.14, h * 0.245, h * 0.08, '#fff', 900);
    txt(c, 'Call Center PDAM', w * 0.27, h * 0.24, h * 0.07, '#5a6270', 800, 'left');
    txt(c, 'Mohon maaf, sedang', w * 0.5, h * 0.43, h * 0.1, '#1b1b1b', 900);
    txt(c, 'ada gangguan teknis.', w * 0.5, h * 0.59, h * 0.1, '#c0281f', 900);
    return;
  }
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#173a73'); g.addColorStop(1, '#0b1b38');
  c.fillStyle = g; rr(c, 0, 0, w, h, h * 0.1); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; rr(c, 3, 3, w - 6, h - 6, h * 0.1); c.stroke();
  txt(c, 'Memanggil…', w / 2, h * 0.13, h * 0.07, '#9fc3ff', 700);
  txt(c, 'CALL CENTER PDAM', w / 2, h * 0.27, h * 0.1, '#fff', 900);
  txt(c, '1500-AIR', w / 2, h * 0.4, h * 0.08, '#cfe2ff', 800);
  const s = q.sec || 0, mm = Math.floor(s / 60), ss = s % 60;
  txt(c, `00:${String(47 + mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, w / 2, h * 0.58, h * 0.14, '#ffd84a', 900);
  txt(c, '♪ ♫ musik tunggu ♫ ♪', w / 2, h * 0.74, h * 0.065, '#9fc3ff', 700);
  txt(c, 'Antrean Anda: ke-9.999', w / 2, h * 0.87, h * 0.06, '#ffb4a8', 800);
}
function stickerPaint(c, w, h) {
  c.fillStyle = '#ffffff'; rr(c, 0, 0, w, h, h * 0.06); c.fill();
  c.strokeStyle = '#c0281f'; c.lineWidth = h * 0.05; rr(c, h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1, h * 0.05); c.stroke();
  txt(c, 'DISEGEL', w / 2, h * 0.36, h * 0.3, '#c0281f', 900);
  txt(c, 'MENUNGGAK 3 BULAN', w / 2, h * 0.64, h * 0.13, '#1b1b1b', 900);
  drop(c, w * 0.17, h * 0.84, h * 0.05, BLUE);
  txt(c, 'PDAM TIRTA ARRAKIS', w * 0.22, h * 0.84, h * 0.07, BLUE, 900, 'left');
  for (let i = 0; i < 26; i++) { c.fillStyle = '#111'; c.fillRect(w * 0.7 + i * 7, h * 0.78, i % 3 ? 3 : 5, h * 0.12); }
}
function flagPaint(c, w, h) {
  c.fillStyle = '#16161a'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#9d1b14'; c.fillRect(0, h * 0.08, w, h * 0.06); c.fillRect(0, h * 0.86, w, h * 0.06);
  c.fillStyle = '#9d1b14'; rr(c, w * 0.32, h * 0.32, w * 0.36, h * 0.3, w * 0.05); c.fill();
  for (let i = 0; i < 4; i++) { rr(c, w * (0.32 + i * 0.09), h * 0.24, w * 0.08, h * 0.12, w * 0.03); c.fill(); }
  c.fillRect(w * 0.42, h * 0.6, w * 0.16, h * 0.16);
}
function bannerPaint(c, w, h) {
  c.fillStyle = '#2fb27a'; rr(c, 0, 0, w, h, h * 0.12); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = h * 0.05; rr(c, h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12, h * 0.1); c.stroke();
  txt(c, 'ARRAKIS SELAMAT', w / 2, h * 0.42, h * 0.32, '#fff', 900);
  txt(c, 'berkat tagihan PDAM', w / 2, h * 0.75, h * 0.17, '#e6fff2', 800);
}

// ------------------------------------------------------------------ cast helpers
const SKINS = ['#a8734e', '#8d5e3e', '#b98761', '#9a6646', '#c4926b', '#7f5437'];
const CLOAKS = ['#8d7150', '#7a6246', '#9c7f58', '#6f5a40', '#856a4a', '#8a6a44'];
function fremen(parent, pos, o = {}) {
  const i = o.i ?? 0;
  const h = human(parent, pos, { suit: '#55504a', skin: o.skin ?? SKINS[i % 6], eye: '#2f7bff', eyeGlow: true, sclera: '#cfe0ff', glove: '#3a3631',
    hairC: '#2a1d15', ry: o.ry ?? 0, s: o.s ?? 0.97, brow: o.brow ?? 0.12 });
  stillsuit(h, { hood: o.hood ?? true, mask: o.mask ?? true, cloak: o.cloak ?? CLOAKS[i % 6], hair: o.hair });
  return h;
}
function paul(parent, pos, ry = 0) { return fremen(parent, pos, { hood: false, mask: false, hair: '#2b1d14', skin: '#c99a76', cloak: '#6e5a44', ry, brow: 0.05 }); }
function officer(parent, pos, ry = 0) {
  const h = human(parent, pos, { shirt: '#7aa7dd', sleeve: '#7aa7dd', pants: '#1d2a47', skin: '#a8714a', boot: '#141414', glove: '#a8714a', eye: '#24160f', ry, s: 1.0, brow: 0.0 });
  officerKit(h, {});
  const cb = grp(h.J.hand[1], [0.0, -0.1, 0.05], [-0.3, 0, 0]);
  mesh(G.box(0.24, 0.32, 0.015, 0.01), '#7a5232', cb);
  mesh(G.box(0.2, 0.26, 0.004, 0.002), '#fbfaf6', cb, [0, -0.01, 0.01]);
  mesh(G.box(0.08, 0.03, 0.02, 0.006), metalM('#bfc4ca'), cb, [0, 0.15, 0.01]);
  h.clip = cb;
  return h;
}
function trooper(parent, pos, ry = 0) {
  const h = human(parent, pos, { suit: '#1d1d22', shirt: '#24242a', pants: '#1d1d22', skin: '#d8c7b4', boot: '#0f0f12', glove: '#18181c', ry, s: 1.05 });
  trooperKit(h); return h;
}
function placeY(h, x, z, y0 = 0) { h.position.set(x, y0 + groundY(x, z), z); }

// ------------------------------------------------------------------ build
export function build(st) {
  initLib(st);
  S.st = st;
  // look & light
  const pm = new THREE.PMREMGenerator(st.renderer);
  st.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  st.scene.environmentIntensity = 0.35;
  st.renderer.toneMapping = THREE.ACESFilmicToneMapping; st.renderer.toneMappingExposure = 1.05;
  st.hemi.color.set('#ffe6c2'); st.hemi.groundColor.set('#a8703f'); st.hemi.intensity = 1.25;
  st.sun.color.set('#fff0d8'); st.sun.intensity = 3.0;
  st.sun.shadow.mapSize.set(2048, 2048);
  st.scene.fog.near = 45; st.scene.fog.far = 240;
  S.dayBg = st.scene.background;
  st.setSky('#0b1330', '#2b3b66'); S.nightBg = st.scene.background; st.scene.background = S.dayBg;
  S.dayFog = new THREE.Color(st.pal.fog); S.nightFog = new THREE.Color('#1d2747');

  terrain(st); mesas(st); S.sky = skyBodies(st);
  st.scene.add(st.camera);
  S.fade = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  S.fade.position.set(0, 0, -0.5); S.fade.renderOrder = 999; st.camera.add(S.fade);

  const R = (S.root = {});
  for (const k of ['meter', 'tent', 'suit', 'office', 'worm', 'hark']) R[k] = grp(null, [0, 0, 0]);
  const dropG = G.lathe([[0, -0.05], [0.03, -0.042], [0.042, -0.012], [0.034, 0.02], [0.014, 0.052], [0, 0.07]], 16);
  const dropM = M('#7cc6ff', { rough: 0.05, metal: 0.1, opacity: 0.85, emissive: '#1d5c9a', ei: 0.3 });

  // ===== METER (hook + closing)
  {
    const r = R.meter;
    S.meter = waterMeter(r, [0, 0.32, 0], [0.14, -0.55, 0.2]);
    for (let i = 0; i < 6; i++) mesh(G.sph(1, 20, 12), M('#d9a465', { rough: 1 }), r, [Math.cos(i) * 1.3, -0.05, Math.sin(i * 1.7) * 0.9], null, [1.4 - i * 0.12, 0.28, 0.9], { cast: false });
    const card = grp(r, [1.75, 0.18, 1.45], [-0.95, -0.35, 0.18]);
    mesh(G.box(1.6, 1.0, 0.02, 0.008), '#1f5fb8', card);
    panel(card, 1.58, 0.98, 400, cardPaint, { lit: true, pos: [0, 0, 0.012], rough: 0.35 });
    mesh(G.sph(1, 18, 10), M('#dba86a', { rough: 1 }), r, [1.75, -0.05, 1.15], null, [1.1, 0.22, 0.45], { cast: false });
    S.card = card;
    // rocks + dry shrub + bleached bones for texture
    const RR = rng(4);
    for (let i = 0; i < 9; i++) mesh(G.ico(0.15 + RR() * 0.35, 1), M(['#8a5a3a', '#7a4d32', '#9c6a46'][i % 3], { flat: true, rough: 1 }), r, [-3 + RR() * 8, 0.05, -2.5 + RR() * 6], [RR() * 3, RR() * 3, 0], [1, 0.6, 1]);
    const shrub = grp(r, [-1.9, 0, 1.2]);
    for (let i = 0; i < 14; i++) { const a = i * 2.4; mesh(G.tube([[0, 0, 0], [Math.cos(a) * 0.15, 0.25, Math.sin(a) * 0.15], [Math.cos(a) * 0.35, 0.5 + (i % 3) * 0.1, Math.sin(a) * 0.35]], 0.012, 8, 4), '#6b5436', shrub); }
    mesh(G.lathe([[0, 0], [0.18, 0.02], [0.22, 0.12], [0.16, 0.22], [0, 0.24]], 14), M('#efe6d4', { rough: 0.8 }), r, [-2.6, 0.02, -0.6], [0.3, 0.6, 0.2], [1.3, 1, 1]);
    // closing tap on a lonely standpipe
    S.endTap = faucet(r, [3.2, 0, 2.2], { h: 1.0, ry: -0.5, rusty: true, capColor: '#c0281f' });
    S.endDrop = mesh(dropG, dropM, r, [0, 0, 0], null, 1.2, { cast: false });
    S.steam = [0, 1, 2].map(() => mesh(G.sph(0.05, 10, 8), M('#ffffff', { opacity: 0.4, unique: true, rough: 1 }), r, [0, 0, 0], null, 1, { cast: false }));
  }

  // ===== TENT
  {
    const r = R.tent;
    S.tent = tent(r, [60, 0, -1.5]);
    S.tapTip = S.tent.faucet.getTip();
    S.drop1 = mesh(dropG, dropM, r, [0, 0, 0], null, 1.3, { cast: false });
    S.troops = [];
    for (let i = 0; i < 5; i++) {
      const x = 56.6 + i * 1.7, h = fremen(r, [x, 0, 3.6 + (i % 2) * 0.5], { i, ry: (i - 2) * -0.08 });
      jerrycan(h.J.hand[0], [0, -0.6, 0.0], { s: 0.9, color: ['#6d6a3f', '#7a6a4a', '#5e6a44'][i % 3] });
      S.troops.push(h);
    }
    S.hboard = signBoard(r, [65.6, 0, 1.6], 1.9, 1.15, hBoard, { ry: -0.45, postH: 0.9 });
    S.farShip = dropship(r, [92, 16, -110]); S.farShip.scale.setScalar(0.9); S.farShip.rotation.y = 1.0;
    S.tentGuy = fremen(r, [60.4, 0, -3.0], { i: 3, ry: Math.PI / 2, mask: false });
    S.dayB = signBoard(r, [62.75, 0, -2.2], 0.9, 0.5, dayBoard, { ry: -0.5, postH: 0.55, wood: '#5c4026', q: { day: 1 } });
    S.sandP = particles(r, 120, 0.016, '#d39c5a');
    const b = S.tent.bucket; // sand pile inside bucket + overflow
    S.sandIn = mesh(G.cone(0.27, 0.3, 24), M('#d39c5a', { rough: 1 }), b, [0, 0.2, 0], null, [0.001, 0.001, 0.001]);
    S.sandOut = mesh(G.sph(1, 24, 12), M('#d39c5a', { rough: 1 }), r, [S.tapTip.x, 0, S.tapTip.z], null, [0.001, 0.001, 0.001], { cast: false });
  }

  // ===== STILLSUIT + WELL
  {
    const r = R.suit;
    S.suitGuy = fremen(r, [120, 0, 0], { i: 1, ry: 0.15 });
    const J = S.suitGuy.J;
    const dev = grp(J.spine, [0.1, 0.3, 0.165], [0.05, 0, 0]);
    mesh(G.box(0.13, 0.1, 0.045, 0.012), '#3e4248', dev);
    mesh(G.box(0.15, 0.025, 0.05, 0.008), metalM('#9aa0a8'), dev, [0, 0.06, -0.005]);
    S.suitLcd = panel(dev, 0.11, 0.07, 3000, (c, w, h, q) => {
      c.fillStyle = '#b9d8a0'; rr(c, 0, 0, w, h, h * 0.12); c.fill();
      txt(c, (q.n || 0) + ' tetes', w / 2, h * 0.3, h * 0.26, '#1d2a14', 900);
      txt(c, 'Rp ' + ((q.n || 0) * 2500).toLocaleString('id-ID'), w / 2, h * 0.72, h * 0.3, '#7a120c', 900);
    }, { pos: [0, -0.005, 0.024] });
    const tubePts = [[-0.07, 0.54, 0.1], [-0.03, 0.47, 0.16], [0.04, 0.4, 0.175], [0.09, 0.36, 0.175]];
    S.sweatCurve = new THREE.CatmullRomCurve3(tubePts.map((p) => V(...p)));
    mesh(new THREE.TubeGeometry(S.sweatCurve, 24, 0.012, 8), M('#dfefff', { opacity: 0.45, rough: 0.05 }), J.spine, [0, 0, 0], null, null, { cast: false });
    S.sweat = [0, 1, 2].map(() => mesh(G.sph(0.011, 8, 6), M('#5fb2ff', { emissive: '#2a7ad6', ei: 0.6 }), J.spine, [0, 0, 0], null, 1, { cast: false }));
    S.dev = dev;
    S.rule = signBoard(r, [118.2, 0, -0.9], 1.4, 1.0, rulePaint, { ry: 0.35, postH: 0.8 });
    S.well = well(r, [126, 0, -4]);
    S.sealSign = signBoard(r, [128.2, 0, -2.0], 1.2, 0.75, sealSign, { ry: -0.5, postH: 0.6 });
  }

  // ===== OFFICE
  {
    const r = R.office;
    S.office = office(r, [180, 0, -5]);
    S.clerk = officer(r, [179.4, 0, -4.35], 0); // behind the service window
    S.cuti = grp(r, [180.15, 1.12, -2.72], [0, -0.15, 0]);
    mesh(G.box(0.9, 0.62, 0.02, 0.01), M('#e8f2ff', { opacity: 0.5, rough: 0.05 }), S.cuti, [0, 0.33, 0]);
    mesh(G.box(0.5, 0.03, 0.18, 0.01), '#c9d3df', S.cuti, [0, 0.015, 0]);
    panel(S.cuti, 0.86, 0.58, 500, cutiPaint, { lit: true, pos: [0, 0.33, 0.012], glow: 0.15 });
    S.planet = panel(r, 0.9, 0.62, 500, planetPaint, { lit: true, pos: [178.7, 1.85, -2.86], glow: 0.3 });
    S.carrier = fremen(r, [0, 0, 0], { i: 4, hood: true, mask: false });
    S.stackG = grp(r, [0, 0, 0]);
    S.stack = paperStack(S.stackG, [0, 0, 0], 60, { seed: 3 });
    const rcTex = ctex(256, 3072, receiptPaint);
    const rcPts = [[178.55, 1.27, -2.55], [178.56, 1.18, -2.38], [178.6, 0.75, -2.28], [178.68, 0.04, -1.95], [179.1, 0.02, -0.6], [178.5, 0.02, 0.9], [179.25, 0.02, 2.4], [178.6, 0.02, 3.9], [179.4, 0.02, 5.4]];
    const rcCurve = new THREE.CatmullRomCurve3(rcPts.map((p) => V(...p)));
    S.receipt = ribbon(r, (u) => rcCurve.getPointAt(u), 0.42, 320, new THREE.MeshStandardMaterial({ map: rcTex, side: THREE.DoubleSide, roughness: 0.8 }));
    S.rcCurve = rcCurve;
    S.paul1 = paul(r, [177.4, 0, 2.6], 0.55);
    S.phone1 = phone(S.paul1.J.hand[0], [0.0, -0.1, 0.045], [0.2, 0, 0.1]);
    S.call = panel(r, 1.0, 0.64, 600, callPaint, { pos: [178.05, 2.45, 2.75], q: { mode: 'wait', sec: 0 } });
  }

  // ===== SANDWORM
  {
    const r = R.worm;
    S.worm = sandworm(r, [240, 0, -14]);
    S.crater = mesh(G.tor(4.2, 0.9, 10, 36), M('#b37a45', { rough: 1 }), r, [240, -0.25, -14], [Math.PI / 2, 0, 0], [1, 1, 0.45], { cast: false });
    S.burst = particles(r, 220, 0.12, '#c58b52', { cast: true });
    S.fall = particles(r, 160, 0.06, '#d9a465');
    S.dust = [];
    for (let i = 0; i < 12; i++) S.dust.push(mesh(G.sph(1, 14, 10), M('#e2b47c', { opacity: 0.35, unique: true, rough: 1, depthWrite: false }), r, [0, 0, 0], null, 1, { cast: false }));
    S.kneel = [];
    for (let i = 0; i < 6; i++) {
      const x = 236.2 + i * 1.55, z = 3.6 + (i % 2) * 0.9;
      const h = i === 3 ? paul(r, [x, 0, z], Math.PI) : fremen(r, [x, 0, z], { i, ry: Math.PI + (i - 2.5) * 0.05 });
      S.kneel.push(h);
    }
    S.bike1 = scooter(r, [0, 0, 0], 0);
    S.off1 = officer(r, [0, 0, 0], 0);
    // curved sticker hugging the worm base (cylinder patch)
    const Rk = 3.36, ctr = Math.atan2(1.05, 3.2), tw = 1.9 / Rk;
    const sg = new THREE.CylinderGeometry(Rk, Rk, 1.15, 20, 1, true, ctr - tw / 2, tw);
    const stex = ctex(760, 460, stickerPaint);
    S.sticker = mesh(sg, new THREE.MeshStandardMaterial({ map: stex, roughness: 0.5, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 }), r, [240, 2.05, -14], null, 1, { cast: false });
  }

  // ===== INVADER LANDING
  {
    const r = R.hark;
    S.ship = dropship(r, [300, 0, -11]);
    S.shipDust = [];
    for (let i = 0; i < 14; i++) S.shipDust.push(mesh(G.sph(1, 14, 10), M('#e2b47c', { opacity: 0.35, unique: true, rough: 1, depthWrite: false }), r, [0, 0, 0], null, 1, { cast: false }));
    S.soldiers = [];
    for (let i = 0; i < 8; i++) {
      const h = trooper(r, [0, 0, 0], 0);
      h.home = [297.6 + (i % 4) * 1.6, -1.3 + Math.floor(i / 4) * 1.4];
      S.soldiers.push(h);
    }
    S.cmdr = human(r, [300, 0, 2.2], { suit: '#151518', shirt: '#1b1b20', pants: '#151518', skin: '#d8c7b4', skinUnique: true, boot: '#0d0d0f', glove: '#101012', s: 1.12, brow: 0.35, eye: '#4a1010' });
    commanderKit(S.cmdr);
    S.sweatC = [0, 1, 2].map(() => mesh(G.sph(0.016, 8, 6), M('#a9dcff', { opacity: 0.85, rough: 0.05 }), S.cmdr.J.head, [0, 0, 0], null, [1, 1.4, 1], { cast: false }));
    S.flag = grp(r, [303.6, 0, 0.8]);
    mesh(G.cyl(0.04, 0.05, 4.2, 10), '#2a2a30', S.flag, [0, 2.1, 0]);
    mesh(G.sph(0.08, 10, 8), '#9d1b14', S.flag, [0, 4.25, 0]);
    const fg = new THREE.PlaneGeometry(1.8, 1.2, 16, 4);
    S.flagCloth = panel(S.flag, 1.8, 1.2, 160, flagPaint, { lit: true, pos: [0.92, 3.55, 0], side: THREE.DoubleSide, geo: fg });
    S.flagGeo = fg; S.flagBase = Float32Array.from(fg.attributes.position.array);
    S.bike2 = scooter(r, [0, 0, 0], 0);
    S.off2 = officer(r, [0, 0, 0], 0);
    const billTex = ctex(256, 1024, billPaint, { repeat: [1, 1] });
    billTex.wrapT = THREE.RepeatWrapping;
    const bf = (u) => {
      if (u < 0.025) { const k = u / 0.025; return V(300 + 0.15 * k, lerp(1.14, 0.03, smooth(0, 1, k)), lerp(2.62, 3.4, k)); }
      const z = 3.4 + ((u - 0.025) / 0.975) * 110, x = 300.15 + Math.sin(z * 0.22) * 0.9 * clamp01((z - 3.4) / 6);
      return V(x, groundY(x, z) + 0.03, z);
    };
    S.bill = ribbon(r, bf, 0.55, 900, new THREE.MeshStandardMaterial({ map: billTex, side: THREE.DoubleSide, roughness: 0.85 }), { vRepeat: 140 });
    S.billF = bf;
    S.cheer = [];
    for (let i = 0; i < 5; i++) S.cheer.push(i === 2 ? paul(r, [0, 0, 0], 0.3) : fremen(r, [0, 0, 0], { i: i + 1, mask: false }));
    S.banner = grp(r, [297.0, 0, 3.8], [0, 0.2, 0]);
    [-1, 1].forEach((k) => mesh(G.cyl(0.04, 0.04, 2.6, 8), '#6b4a2e', S.banner, [k * 1.25, 1.3, 0]));
    panel(S.banner, 2.4, 0.8, 300, bannerPaint, { lit: true, pos: [0, 2.1, 0.03], glow: 0.2 });
  }
}

// ------------------------------------------------------------------ update
function K(st, id, f, pos, look, fov) { return { t: st.B(id).at(f), pos, look, fov }; }
const pulse = (t, t0, d = 0.35) => clamp01((t - t0) / d);

export function update(st, t) {
  const cur = st.beatAt(t).id, loc = BEATLOC[cur];
  for (const k in S.root) S.root[k].visible = k === loc;
  const B = (id) => st.B(id), W = (id, w, n) => st.wordT(id, w, n);

  // ---------------- camera
  const k = [
    K(st, 'hook', 0, [5.6, 3.7, 12.5], [0.5, 0.7, 0], 40), K(st, 'hook', 0.55, [3.7, 2.4, 7.4], [0.6, 0.55, 0.3], 38), K(st, 'hook', 0.999, [3.3, 1.75, 5.5], [1.2, 0.35, 0.6], 36),
    K(st, 'serang', 0, [61, 3.4, 16], [60.5, 1.8, 0], 40), K(st, 'serang', 0.999, [60.6, 2.7, 12], [60.3, 1.5, 0.6], 40),
    K(st, 'jam2', 0, [63.6, 1.95, 2.3], [61.0, 1.5, -3.2], 36), K(st, 'jam2', 0.999, [62.9, 1.65, 0.5], [61.3, 1.35, -3.2], 34),
    K(st, 'hari12', 0, [63.3, 1.45, 0.9], [61.6, 0.6, -3.0], 36), K(st, 'hari12', 0.999, [63.0, 1.5, 0.4], [61.7, 0.65, -3.1], 36),
    K(st, 'pasir', 0, [63.15, 1.55, 0.6], [61.6, 0.75, -3.0], 38), K(st, 'pasir', 0.999, [62.9, 1.95, 0.25], [61.5, 0.8, -3.0], 40),
    K(st, 'stillsuit', 0, [121.7, 1.75, 3.7], [120.1, 1.35, 0], 34), K(st, 'stillsuit', 0.999, [120.95, 1.55, 1.75], [120.15, 1.32, 0], 30),
    K(st, 'segel', 0, [122.4, 2.4, 4.9], [123.4, 1.0, -3.0], 38), K(st, 'segel', 0.999, [129.6, 3.0, 3.7], [126, 0.8, -4.0], 38),
    K(st, 'izin', 0, [185.8, 3.3, 9.8], [180.2, 1.6, -2.5], 40), K(st, 'izin', 0.999, [184.2, 2.6, 6.4], [180.4, 1.5, -2.2], 40),
    K(st, 'cuti', 0, [182.5, 1.95, 2.6], [179.6, 1.75, -2.8], 36), K(st, 'cuti', 0.999, [181.7, 1.9, 1.5], [179.6, 1.72, -2.8], 34),
    K(st, 'tagihan', 0, [182.8, 4.6, 8.4], [179.2, 0.6, 0.6], 42), K(st, 'tagihan', 0.999, [181.8, 5.7, 10.6], [179.0, 0.4, 1.6], 42),
    K(st, 'telepon', 0, [180.3, 2.05, 7.6], [177.75, 1.9, 2.6], 36), K(st, 'telepon', 0.999, [180.0, 2.0, 7.0], [177.75, 1.9, 2.6], 35),
    K(st, 'jawab', 0, [180.0, 2.0, 7.0], [177.75, 1.9, 2.6], 35), K(st, 'jawab', 0.999, [179.85, 1.98, 6.75], [177.7, 1.9, 2.6], 35),
    K(st, 'cacing', 0, [243, 2.4, 16], [240, 3.5, -8], 42), K(st, 'cacing', 0.45, [243.5, 2.2, 17], [240, 6.5, -9], 43), K(st, 'cacing', 0.999, [244.5, 3.0, 21.5], [240, 9.0, -9], 47),
    K(st, 'stiker', 0, [246.8, 1.5, -1.0], [243.5, 1.2, -6.5], 38), K(st, 'stiker', 0.36, [244.6, 1.8, -4.8], [241.3, 1.7, -10.2], 36), K(st, 'stiker', 0.82, [244.4, 1.85, -5.2], [241.2, 1.8, -10.4], 34), K(st, 'stiker', 0.999, [247.5, 3.4, 3.5], [240.5, 4.2, -10], 44),
    K(st, 'kuasai', 0, [307, 6.5, 24], [300, 5, -6], 44), K(st, 'kuasai', 0.4, [305, 4.5, 18], [300, 2.5, -3], 44), K(st, 'kuasai', 0.62, [305.5, 3.2, 12], [300.8, 1.5, 2], 42), K(st, 'kuasai', 0.999, [303.6, 2.6, 9.0], [300.5, 1.3, 3.2], 40),
    K(st, 'denda', 0, [301.3, 2.5, 0.3], [300.2, 0.2, 14], 46), K(st, 'denda', 0.42, [301.0, 3.0, -0.4], [300, 0.2, 22], 46),
    K(st, 'denda', 0.43, [300.95, 2.0, 4.3], [300.0, 1.85, 2.2], 34), K(st, 'denda', 0.72, [300.75, 1.95, 3.7], [300.0, 1.85, 2.2], 32),
    K(st, 'denda', 0.73, [304.6, 3.0, 10.2], [300, 2.0, -1.5], 42), K(st, 'denda', 0.999, [304.4, 2.9, 9.6], [300, 2.0, -1.5], 42),
    K(st, 'mundur', 0, [304.4, 2.9, 9.6], [300, 2.0, -1.5], 42), K(st, 'mundur', 0.5, [300.5, 5, 17], [300, 4, -6], 44), K(st, 'mundur', 0.999, [295.5, 5.8, 17.5], [299.5, 5.5, -6], 46),
    K(st, 'penutup', 0, [5.1, 1.45, 5.7], [3.25, 1.0, 2.2], 34), K(st, 'penutup', 0.999, [4.35, 1.25, 4.25], [3.25, 0.95, 2.25], 30),
  ];
  st.cam(t, k);
  // shake: ground rumble + ship landing
  const shake = (a) => { st.camera.position.x += Math.sin(t * 71) * a; st.camera.position.y += Math.sin(t * 53 + 1) * a; };
  if (cur === 'cacing') shake(0.06 * (B('cacing').p(t, 0.05, 0.15) - B('cacing').p(t, 0.75, 1.0)));
  if (cur === 'kuasai') shake(0.05 * clamp01(1 - Math.abs(t - B('kuasai').at(0.33)) / 0.4));
  // sky bodies follow camera
  const cp = st.camera.position;
  S.sky.position.set(cp.x - 10, cp.y + 70, cp.z - 330); S.sky.lookAt(cp);

  // ---------------- night grade for the 02.00 beat
  const night = cur === 'jam2' ? 1 : 0;
  st.scene.background = night ? S.nightBg : S.dayBg;
  st.scene.fog.color.copy(S.dayFog).lerp(S.nightFog, night);
  st.sun.intensity = lerp(3.0, 0.35, night); st.sun.color.set(night ? '#8fa6ff' : '#fff0d8');
  st.hemi.intensity = lerp(1.25, 0.28, night); st.hemi.color.set(night ? '#6f82c8' : '#ffe6c2');
  st.scene.environmentIntensity = lerp(0.35, 0.08, night);
  S.tent.lanternLight.intensity = night ? 7 : 0;
  S.sky.m1.material.opacity = night ? 1 : 0.7; S.sky.sun.visible = !night;

  if (loc === 'meter') updMeter(st, t, cur);
  if (loc === 'tent') updTent(st, t, cur);
  if (loc === 'suit') updSuit(st, t, cur);
  if (loc === 'office') updOffice(st, t, cur);
  if (loc === 'worm') updWorm(st, t, cur);
  if (loc === 'hark') updHark(st, t, cur);

  // fade to black at the very end
  const E = B('penutup');
  const fa = prog(t, E.e - 1.9, E.e - 0.4, ease.inOut);
  S.fade.material.opacity = fa; S.fade.visible = fa > 0.001;
  st.story.hideHud = fa > 0.5;
}

// ------------------------------------------------------------------ per-set updates
function updMeter(st, t, cur) {
  const H = st.B('hook');
  S.meter.dial.paint({ n: '00000', spin: 0 });
  S.meter.lid.rotation.x = -1.95 + Math.sin(t * 2.2) * 0.02 * (cur === 'hook' ? 1 : 0); // creaks in the wind
  if (cur === 'hook') {
    st.label('ARRAKIS · PLANET TERKERING', [0, 1.6, -1.2], { kind: 'dark', a: H.p(t, 0.05, 0.15) * (1 - H.p(t, 0.5, 0.58)), dy: -150 });
    st.label('KARTU PELANGGAN PDAM', [1.75, 0.35, 1.45], { kind: 'yellow', a: pulse(t, st.wordT('hook', 'diurus')), dx: 70, dy: -170 });
    st.label('METERAN: 00000 m³', [0, 0.95, 0], { kind: 'red', a: H.p(t, 0.62, 0.72), dx: 60, dy: -260 });
  }
  // closing: a single drop that never makes it
  const E = st.B('penutup');
  const tip = S.endTap.getTip();
  const grow = E.p(t, 0.08, 0.3, ease.out), fall = E.p(t, 0.3, 0.52, ease.gravity), gone = E.p(t, 0.47, 0.56);
  S.endDrop.visible = cur === 'penutup' && grow > 0.01 && gone < 1;
  const sc = 1.5 * grow * (1 - gone * 0.9);
  S.endDrop.scale.set(sc, sc * (1 + fall * 0.4), sc);
  S.endDrop.position.set(tip.x, tip.y - 0.06 - fall * 0.62, tip.z);
  S.steam.forEach((m, i) => {
    const p = E.p(t, 0.5 + i * 0.03, 0.75 + i * 0.03, ease.out);
    m.visible = cur === 'penutup' && p > 0 && p < 1;
    m.position.set(tip.x + Math.sin(i * 2 + p * 3) * 0.06, tip.y - 0.62 + p * 0.5, tip.z + Math.cos(i * 2) * 0.04);
    m.scale.setScalar(0.5 + p * 1.6); m.material.opacity = 0.45 * (1 - p);
  });
  if (cur === 'penutup') {
    st.label('STATUS: GANGGUAN TEKNIS', [3.2, 1.2, 2.2], { kind: 'red', a: pulse(t, st.wordT('penutup', 'gangguan')), dx: 220, dy: 60 });
    st.label('MENUNGGU KOORDINASI LINTAS GALAKSI', [3.2, 1.2, 2.2], { kind: 'dark', a: pulse(t, st.wordT('penutup', 'koordinasi')), dx: 120, dy: 150, leader: false });
  }
}

function updTent(st, t, cur) {
  // troops lined up with empty jerrycans (they shake them: empty)
  const Sg = st.B('serang');
  S.troops.forEach((h, i) => {
    const shakeA = Sg.p(t, 0.45 + i * 0.04, 0.6 + i * 0.04) * (1 - Sg.p(t, 0.9, 1));
    pose(h, { shR: [-0.15 + Math.sin(t * 18 + i) * 0.18 * shakeA, 0, -0.12], elR: [-0.2 - shakeA * 0.6, 0, 0], head: [0.15 * shakeA, (i - 2) * 0.1, 0], shL: [0, 0, 0.12], spine: [0.03, 0, 0] });
  });
  if (cur === 'serang') {
    st.label('STOK AIR: 0 LITER', [60, 0.6, 3.8], { kind: 'red', a: pulse(t, st.wordT('serang', 'butuh')), dy: -560 });
  }
  // wall clock: 01:59:40 → 02:00:00 on "jam dua"
  const J2 = st.B('jam2'), tj = st.wordT('jam2', 'jam');
  const secs = clamp01((t - (tj - 1.2)) / 1.2) * 20 + 40;
  if (t < tj) S.tent.clock.set(1, 59, secs); else S.tent.clock.set(2, 0, Math.min(10, (t - tj) * 1.0));
  // faucet handle turning attempts (hari12 / pasir)
  const H = st.B('hari12'), Pz = st.B('pasir');
  S.tent.faucet.handle.rotation.y = -1.4 * H.p(t, 0.02, 0.2) - 1.4 * Pz.p(t, 0.0, 0.12) - 1.2 * J2.p(t, 0.1, 0.3);
  // single drip at 02.00
  const tip = S.tapTip;
  const td = st.wordT('jam2', 'pagi');
  const dp = prog(t, td - 0.4, td + 0.35, ease.gravity), dg = prog(t, td - 1.1, td - 0.4, ease.out);
  S.drop1.visible = cur === 'jam2' && t > td - 1.1 && dp < 1;
  S.drop1.position.set(tip.x, tip.y - 0.05 - dp * 0.65, tip.z); S.drop1.scale.setScalar(1.3 * dg);
  // bucket: day1 empty, day2 brown, day3 sand
  const lv2 = clamp01((t - st.wordT('hari12', 'kedua')) / 1.2);
  const b = S.tent.bucket;
  if (cur === 'jam2') b.setLevel(0.02 * dp, '#7cc6ff');
  else if (cur === 'hari12') b.setLevel(lv2 * 0.55, '#8a6a3c');
  else if (cur === 'pasir') b.setLevel(0.55, '#8a6a3c');
  else b.setLevel(0);
  const day = cur === 'pasir' ? 3 : cur === 'hari12' && t >= st.wordT('hari12', 'hari', 1) ? 2 : 1;
  S.dayB.panel.paint({ day });
  st.show(S.dayB, cur === 'hari12' || cur === 'pasir');
  // sand gush
  const ts = st.wordT('pasir', 'ngalir');
  const on = cur === 'pasir' && t > ts;
  const flow = clamp01((t - ts) / 0.3);
  S.sandP.set((i) => {
    if (!on) return null;
    const ph = ((t - ts) * 2.6 + i / 120) % 1, life = (t - ts) * 2.6 + i / 120;
    if (life < 1 && ph > life) return null;
    const R = Math.sin(i * 12.9898) * 0.5;
    const y = tip.y - 0.02 - ph * ph * (tip.y - 0.25) * 1.0;
    return { x: tip.x + R * 0.04 + Math.sin(i) * 0.015 * ph, y, z: tip.z + Math.cos(i * 3.1) * 0.03 + ph * 0.02, s: 0.8 + (i % 3) * 0.4 };
  });
  const sp = cur === 'pasir' ? clamp01((t - ts) / 1.6) : 0;
  S.sandIn.visible = sp > 0; S.sandIn.scale.set(lerp(0.4, 1.05, sp), Math.max(0.001, sp * 1.4), lerp(0.4, 1.05, sp)); S.sandIn.position.y = 0.1 + sp * 0.32;
  const so = cur === 'pasir' ? clamp01((t - st.wordT('pasir', 'pasir')) / 1.0) : 0;
  S.sandOut.visible = so > 0; S.sandOut.scale.set(0.3 + so * 0.35, Math.max(0.001, so * 0.12), 0.3 + so * 0.35);
  // the Fremen inside reacts
  const shock = cur === 'pasir' ? clamp01((t - ts - 0.3) / 0.4) : 0;
  pose(S.tentGuy, mix({ shR: [-0.2, 0, -0.1], shL: [-0.2, 0, 0.1] }, { shR: [-0.6, 0, -0.9], shL: [-0.6, 0, 0.9], elR: [-1.3, 0, 0], elL: [-1.3, 0, 0], spine: [-0.15, 0, 0], head: [-0.25, 0, 0] }, shock));
  if (cur === 'jam2') st.label('JADWAL ALIR: 02.00', [60, 2.15, -3.9], { kind: 'white', a: pulse(t, tj), dx: -160, dy: -130 });
  if (cur === 'hari12') {
    st.label('AIR MATI', [tip.x, tip.y + 0.25, tip.z], { kind: 'red', a: H.p(t, 0.12, 0.25) * (1 - H.p(t, 0.48, 0.55)), dx: -170, dy: -160 });
    st.label('AIRNYA KERUH', [tip.x, 0.4, tip.z + 0.35], { kind: 'red', a: pulse(t, st.wordT('hari12', 'keruh')), dx: -200, dy: -180 });
  }
  if (cur === 'pasir') st.label('YANG KELUAR: PASIR', [tip.x, 0.5, tip.z + 0.3], { kind: 'red', a: pulse(t, st.wordT('pasir', 'pasir')), dx: -220, dy: -230 });
}

function updSuit(st, t, cur) {
  const Sd = st.B('stillsuit'), Sg = st.B('segel');
  const look = Sg.p(t, 0.05, 0.3);
  pose(S.suitGuy, { head: [0.25 * (1 - look), -0.9 * look, 0], neck: [0.15 * (1 - look), 0, 0], shL: [-0.35 * Sd.p(t, 0.1, 0.25), 0, 0.15], elL: [-1.0 * Sd.p(t, 0.1, 0.25), 0, 0], spine: [0.04, 0.2 * look, 0] });
  // sweat drops travelling to the meter, each one ticks the counter
  const t0 = Sd.at(0.15), rate = 2.2;
  const n = t > t0 ? Math.floor((t - t0) * rate) : 0;
  S.sweat.forEach((m, i) => {
    const ph = ((t - t0) * rate + i / 3) % 1;
    m.visible = t > t0 + i / (3 * rate);
    m.position.copy(S.sweatCurve.getPointAt(clamp01(ph)));
  });
  S.suitLcd.paint({ n });
  const tick = t > t0 ? ((t - t0) * rate) % 1 : 1;
  S.dev.scale.setScalar(1 + (tick < 0.12 ? (0.12 - tick) * 0.6 : 0));
  const pr = Sd.p(t, 0.0, 0.12, ease.back);
  S.rule.scale.setScalar(Math.max(0.001, pr)); S.rule.visible = pr > 0.001;
  if (cur === 'stillsuit') {
    st.label('METERAN KERINGAT', [120.1, 1.3, 0.2], { kind: 'yellow', a: pulse(t, st.wordT('stillsuit', 'meteran')), dx: -230, dy: -330 });
    st.label('DITAGIH PER TETES', [120.1, 1.27, 0.2], { kind: 'red', a: pulse(t, st.wordT('stillsuit', 'tetes')), dx: 120, dy: 330 });
  }
  // tape wraps around the well on "Disegel"
  const ts = st.wordT('segel', 'disegel');
  S.well.tapes.forEach((tp, i) => { const p = prog(t, ts + i * 0.07, ts + i * 0.07 + 0.3, ease.back); tp.visible = p > 0.001; tp.scale.set(Math.max(0.001, p), 1, 1); });
  const sp = prog(t, st.wordT('segel', 'izin') - 0.3, st.wordT('segel', 'izin'), ease.back);
  S.sealSign.scale.setScalar(Math.max(0.001, sp)); S.sealSign.visible = sp > 0.001;
  if (cur === 'segel') st.label('SUMUR RAHASIA FREMEN', [126, 1.1, -4], { kind: 'white', a: Sg.p(t, 0.0, 0.12) * (1 - pulse(t, ts)), dy: -200 });
  if (cur === 'segel') st.label('DISEGEL', [126, 1.1, -4], { kind: 'red', a: pulse(t, ts), dx: -40, dy: -220 });
}

function updOffice(st, t, cur) {
  const I = st.B('izin'), C = st.B('cuti'), T = st.B('tagihan'), Tl = st.B('telepon'), Jw = st.B('jawab');
  // clerk behind the glass: points at the sign during "cuti"
  const pt = C.p(t, 0.05, 0.2) * (1 - C.p(t, 0.9, 1));
  pose(S.clerk, mix({ shL: [-0.5, 0, 0.1], elL: [-1.2, 0, 0] }, { ...P.point, shL: [-0.5, 0, 0.1], elL: [-1.2, 0, 0], head: [0.1, 0.3, 0] }, pt));
  S.clerk.J.root.rotation.y = 0.35 * pt;
  // carrier walks in with a growing pile of paperwork
  const wp = I.p(t, 0.0, 0.34, ease.out);
  const x = lerp(184.6, 181.0, wp), z = lerp(1.6, -1.55, wp);
  S.carrier.position.set(x, 0, z); S.carrier.rotation.y = lerp(-2.4, -2.75, wp);
  const ph = wp * 9;
  const base = { ...P.carry };
  pose(S.carrier, wp < 0.999 ? { ...walk(ph, 0.8), ...P.carry } : { ...base, head: [-0.1, 0, 0] });
  // stack in front of the chest
  const words = [st.wordT('izin', 'izin'), st.wordT('izin', 'rekomendasi'), st.wordT('izin', 'persetujuan')];
  const nVis = 14 + words.reduce((a, w) => a + clamp01((t - w) / 0.5) * 15, 0);
  S.stack.sheets.forEach((m, i) => { const vis = i < nVis; m.visible = vis; });
  const topple = C.p(t, 0.72, 1.0, ease.gravity);
  S.stackG.position.copy(S.carrier.position);
  S.stackG.rotation.set(0, S.carrier.rotation.y, 0);
  const sh = S.stack;
  sh.position.set(0, 1.06 - topple * 0.95, 0.36 + topple * 0.25);
  sh.rotation.set(topple * 1.4 + Math.sin(t * 9) * 0.015 * (1 - topple), 0, Math.sin(t * 5) * 0.03 * (1 - topple));
  if (cur === 'izin') {
    const top = new THREE.Vector3(0, 1.1 + nVis * 0.013, 0.36).applyAxisAngle(V(0, 1, 0), S.carrier.rotation.y).add(S.carrier.position);
    ['SURAT IZIN', 'SURAT REKOMENDASI', 'PERSETUJUAN KEPALA CABANG'].forEach((s, i) => st.label(s, top, { kind: 'yellow', a: pulse(t, words[i]), dx: 210 - i * 40, dy: -120 - i * 90, leader: i === 2 }));
  }
  // notices
  const cp = C.p(t, 0.02, 0.16, ease.back) + (st.beats.indexOf(st.beatAt(t)) > st.beatById.cuti.i ? 1 : 0);
  const cs = Math.max(0.001, Math.min(1, cp));
  S.cuti.scale.setScalar(cs); S.cuti.visible = cur !== 'izin';
  const pp = prog(t, st.wordT('cuti', 'planet') - 0.25, st.wordT('cuti', 'planet') + 0.1, ease.back);
  S.planet.visible = cur === 'cuti' && pp > 0.001; S.planet.scale.setScalar(Math.max(0.001, pp));
  if (cur === 'cuti') st.label('CUTI', [180.15, 1.6, -2.7], { kind: 'red', a: C.p(t, 0.1, 0.2), dx: 160, dy: -60 });
  // receipt printing out
  const rv = cur === 'tagihan' || cur === 'telepon' || cur === 'jawab' ? (cur === 'tagihan' ? T.p(t, 0.04, 0.85, ease.inOut) : 1) : 0;
  S.receipt.setReveal(rv);
  if (cur === 'tagihan') {
    st.label('NAIK 3× LIPAT', S.rcCurve.getPointAt(0.97), { kind: 'red', a: pulse(t, st.wordT('tagihan', 'tiga')), dx: 150, dy: -120 });
    st.label('AIR NGALIR: 11 MENIT', [178.6, 1.35, -2.4], { kind: 'white', a: pulse(t, st.wordT('tagihan', 'sebelas')), dx: -60, dy: -220 });
  }
  // Paul on the phone
  const showPaul = cur === 'telepon' || cur === 'jawab';
  st.show(S.paul1, showPaul); st.show(S.call, showPaul);
  const fp = Jw.p(t, 0.5, 0.7);
  pose(S.paul1, mix({ ...P.phone, shL: [0, 0, 0.12] }, { ...P.phone, ...P.facepalm, shR: P.phone.shR, elR: P.phone.elR }, fp));
  const ans = cur === 'jawab' && t >= st.wordT('jawab', 'mohon') - 0.15;
  S.call.paint(ans ? { mode: 'answer' } : { mode: 'wait', sec: Math.floor(Math.max(0, t - Tl.s) * 7) });
  S.call.quaternion.copy(st.camera.quaternion);
  const cpop = Tl.p(t, 0.0, 0.15, ease.back);
  S.call.scale.setScalar(Math.max(0.001, cur === 'telepon' ? cpop : 1));
  if (cur === 'telepon') st.label('"AIRNYA KAPAN NYALA?"', [177.4, 1.7, 2.6], { kind: 'white', a: pulse(t, st.wordT('telepon', 'airnya')), dx: 60, dy: 230 });
  if (cur === 'jawab') st.label('GANGGUAN TEKNIS', [177.4, 1.5, 2.6], { kind: 'red', a: pulse(t, st.wordT('jawab', 'gangguan')), dx: 80, dy: 200 });
}

function updWorm(st, t, cur) {
  const Cc = st.B('cacing'), Sk = st.B('stiker');
  // rise (slow motion) + mouth opening
  const rise = Cc.p(t, 0.28, 0.9, ease.out) + (cur === 'stiker' ? 1 : 0);
  const r1 = Math.min(1, rise);
  const sad = Sk.p(t, 0.86, 1.0);
  S.worm.position.y = lerp(-17, 0, r1) - sad * 0.8;
  S.worm.rotation.x = Math.sin(t * 0.8) * 0.01 + sad * 0.06;
  const mo = cur === 'stiker' ? 1 : 0.45 + 0.55 * Cc.p(t, 0.45, 0.95, ease.inOut);
  S.worm.setMouth(Math.min(1, mo) - sad * 0.45);
  S.crater.visible = r1 > 0.01; S.crater.scale.set(lerp(0.6, 1, r1), lerp(0.6, 1, r1), 0.45);
  // sand burst + falling sand
  const tb = Cc.at(0.3);
  S.burst.set((i) => {
    const a = (i / 220) * Math.PI * 2 * 7.3, sp = 3 + (i % 7) * 1.1, life = (t - tb - (i % 11) * 0.03) * 0.75;
    if (cur !== 'cacing' || life < 0 || life > 1.6) return null;
    const y = 0.3 + sp * 1.6 * life - 4.9 * life * life * 0.9;
    if (y < 0) return null;
    return { x: 240 + Math.cos(a) * (3.2 + sp * life * 0.9), y, z: -14 + Math.sin(a) * (3.2 + sp * life * 0.9), s: 0.6 + (i % 5) * 0.25 };
  });
  S.fall.set((i) => {
    if (r1 < 0.2 || cur === 'stiker') return null;
    const ph = (t * 0.55 + i / 160) % 1, ang = i * 2.39;
    const hgt = 3 + (i % 9) * 1.2;
    return { x: 240 + Math.cos(ang) * 3.4, y: hgt * (1 - ph * ph) + S.worm.position.y * 0.4, z: -14 + Math.sin(ang) * 3.4 + (hgt / 12) * 2, s: 0.7 + (i % 4) * 0.3 };
  });
  S.dust.forEach((m, i) => {
    const p = clamp01((t - tb - i * 0.05) / 3.5), a = i * 0.52;
    m.visible = p > 0 && p < 1 && cur === 'cacing';
    m.position.set(240 + Math.cos(a) * (3 + p * 6), 0.6 + p * 2.5, -14 + Math.sin(a) * (3 + p * 6));
    m.scale.setScalar(1.2 + p * 3); m.material.opacity = 0.4 * (1 - p);
  });
  // everyone bows down
  const ts = st.wordT('cacing', 'bersujud');
  S.kneel.forEach((h, i) => {
    const kp = cur === 'stiker' ? 1 : prog(t, ts - 0.2 + i * 0.07, ts + 0.6 + i * 0.07, ease.inOut);
    const scared = Cc.p(t, 0.3, 0.45);
    const stand = { head: [-0.35 * scared, 0, 0], shR: [-0.2 * scared, 0, -0.3 * scared], shL: [-0.2 * scared, 0, 0.3 * scared], spine: [-0.1 * scared, 0, 0] };
    pose(h, kp < 0.5 ? mix(stand, P.kneel, kp * 2) : mix(P.kneel, P.sujud, (kp - 0.5) * 2));
  });
  // PDAM officer rides in, dismounts, slaps the sticker
  const ride = Sk.p(t, 0.0, 0.26, ease.out), dis = Sk.p(t, 0.26, 0.4), wk = Sk.p(t, 0.4, 0.58), slap = Sk.p(t, 0.6, 0.7, ease.back), back = Sk.p(t, 0.76, 0.9);
  const bx = lerp(253, 243.4, ride), bz = lerp(-3.2, -6.6, ride);
  S.bike1.position.set(bx, 0, bz); S.bike1.rotation.y = lerp(-1.75, -2.35, ride);
  S.bike1.wheels.forEach((w) => (w.rotation.x = -ride * 30));
  const seat = new THREE.Vector3(0, 0, -0.2).applyAxisAngle(V(0, 1, 0), S.bike1.rotation.y).add(S.bike1.position);
  const side = new THREE.Vector3(-0.75, 0, -0.1).applyAxisAngle(V(0, 1, 0), S.bike1.rotation.y).add(S.bike1.position);
  const spot = V(241.15, 0, -10.05);
  const o = S.off1;
  const ridePose = { ...P.sit, y: 0.98, spine: [0.32, 0, 0], shR: [-1.15, 0, 0.12], shL: [-1.15, 0, -0.12], elR: [-0.25, 0, 0], elL: [-0.25, 0, 0] };
  if (dis < 1) {
    o.position.copy(seat).lerp(side, smooth(0, 1, dis)); o.rotation.y = S.bike1.rotation.y + dis * 0.5;
    pose(o, mix(ridePose, {}, dis));
  } else if (wk < 1) {
    o.position.copy(side).lerp(spot, wk); o.rotation.y = lerp(S.bike1.rotation.y + 0.5, Math.PI, Math.min(1, wk * 2));
    pose(o, walk(wk * 10, 0.9));
  } else {
    o.position.copy(spot).add(V(0, 0, 0.35 * back)); o.rotation.y = Math.PI;
    const reach = slap * (1 - back * 0.7);
    pose(o, { shR: [-2.0 * reach, 0, -0.1], elR: [-0.2 * reach, 0, 0], head: [-0.15 * reach, 0, 0], ankR: [0.3 * reach, 0, 0], ankL: [0.3 * reach, 0, 0], y: 1.0 + 0.04 * reach });
  }
  S.sticker.visible = cur === 'stiker' && slap > 0.01;
  S.sticker.scale.set(1, 1, 1); S.sticker.position.y = 2.05 + S.worm.position.y;
  const sc = Math.max(0.001, slap); S.sticker.scale.set(sc, sc, sc); S.sticker.position.set(240 + (1 - sc) * 1.0, 2.05 + S.worm.position.y, -14 + (1 - sc) * 3.2);
  if (cur === 'cacing') st.label('CACING PASIR RAKSASA', [240, 9, -12], { kind: 'red', a: Cc.p(t, 0.55, 0.65), dx: -60, dy: -120 });
  if (cur === 'stiker') st.label('PETUGAS PDAM', [bx, 1.9, bz], { kind: 'yellow', a: Sk.p(t, 0.1, 0.18) * (1 - Sk.p(t, 0.36, 0.42)), dy: -140 });
}

function updHark(st, t, cur) {
  const Ku = st.B('kuasai'), De = st.B('denda'), Mu = st.B('mundur');
  // ship lands, later leaves
  const land = Ku.p(t, 0.0, 0.34, ease.out), lift = Mu.p(t, 0.5, 1.0, ease.in);
  S.ship.position.set(300, lerp(26, 0, land) + lift * 34, -11 - lift * 40);
  S.ship.rotation.x = -lift * 0.25;
  S.ship.pods.forEach((p) => (p.material.emissiveIntensity = 1.2 + (1 - land) * 2 + lift * 3));
  const ramp = Ku.p(t, 0.34, 0.44) * (1 - Mu.p(t, 0.38, 0.5));
  S.ship.ramp.rotation.x = 1.2 * ramp;
  const dustT = Ku.at(0.3);
  S.shipDust.forEach((m, i) => {
    const p = clamp01((t - dustT - i * 0.03) / 2.8) + 0, a = i * 0.45, p2 = clamp01((t - Mu.at(0.5) - i * 0.03) / 2.5);
    const q = cur === 'mundur' ? p2 : p;
    m.visible = q > 0 && q < 1;
    m.position.set(300 + Math.cos(a) * (3 + q * 9), 0.5 + q * 1.5, -11 + Math.sin(a) * (3 + q * 7));
    m.scale.setScalar(1.5 + q * 3); m.material.opacity = 0.4 * (1 - q);
  });
  // soldiers march out, later run back in
  const run = Mu.p(t, 0.0, 0.42, ease.in);
  S.soldiers.forEach((h, i) => {
    const t0 = Ku.at(0.42 + i * 0.025), p = clamp01((t - t0) / (Ku.d * 0.16));
    const [hx, hz] = h.home;
    let x = lerp(300, hx, p), z = lerp(-4.6, hz, p), ry = 0;
    if (cur === 'mundur') { const rp = clamp01(run * 1.3 - i * 0.04); x = lerp(hx, 300, rp); z = lerp(hz, -5, rp); ry = Math.PI; h.visible = rp < 0.98; }
    else h.visible = t > t0;
    h.position.set(x, 0, z); h.rotation.y = ry;
    const moving = cur === 'mundur' ? run > 0 && run < 1 : p > 0 && p < 1;
    const turn = cur === 'mundur' ? Mu.p(t, 0, 0.06) : 0;
    h.rotation.y = cur === 'mundur' ? Math.PI * turn : 0;
    const salute = De.p(t, 0.75, 0.85) * (cur === 'denda' ? 1 : 0);
    pose(h, moving ? walk((cur === 'mundur' ? t * 14 : p * 8) + i, cur === 'mundur' ? 1.2 : 0.7, { shR: [-0.9, 0, -0.1], elR: [-1.2, 0, 0] }) : { shR: [-0.9, 0, -0.1], elR: [-1.2, 0, 0], head: [0, salute * 0.6 * Math.sin(i), 0] });
  });
  // commander
  const c = S.cmdr, cw = Ku.p(t, 0.4, 0.55);
  const ev = De.p(t, 0.76, 0.88), crun = Mu.p(t, 0.05, 0.45, ease.in);
  let cx = 300, cz = lerp(-4.6, 2.2, cw), cry = 0;
  if (cur === 'mundur') { cz = lerp(2.2, -5, crun); cry = Math.PI; c.visible = crun < 0.97; } else c.visible = t > Ku.at(0.4);
  c.position.set(cx, 0, cz); c.rotation.y = cry + (cur === 'denda' ? ev * 2.6 : 0);
  const hold = Ku.p(t, 0.72, 0.8) * (1 - (cur === 'mundur' ? 1 : 0));
  const readP = { shR: [-0.95, 0.3, -0.05], shL: [-0.95, -0.3, 0.05], elR: [-0.9, 0, 0], elL: [-0.9, 0, 0], head: [0.35, 0, 0], neck: [0.15, 0, 0] };
  let cp = cw > 0 && cw < 1 ? walk(cw * 8, 0.7) : mix({}, readP, hold);
  if (cur === 'denda') cp = mix(readP, { ...P.point, head: [-0.1, 0.4, 0], spine: [-0.1, 0, 0] }, ev);
  if (cur === 'mundur') cp = walk(t * 13, 1.2);
  pose(c, cp);
  // pale face + sweat
  const pale = De.p(t, 0.45, 0.62) + (cur === 'mundur' ? 1 : 0);
  c.J.skinM.color.set('#d8c7b4').lerp(new THREE.Color('#bfe0c8'), Math.min(1, pale));
  S.sweatC.forEach((m, i) => {
    const ph = ((t * 0.9 + i * 0.33) % 1);
    m.visible = pale > 0.3 && cur === 'denda';
    m.position.set([-0.07, 0.08, 0.0][i], 0.1 - ph * 0.12, 0.1);
  });
  // flag planted
  const fp = Ku.p(t, 0.48, 0.56, ease.back);
  S.flag.visible = fp > 0.001 && cur !== 'mundur'; S.flag.scale.set(1, Math.max(0.001, fp), 1);
  const fg = S.flagGeo.attributes.position, base = S.flagBase;
  for (let i = 0; i < fg.count; i++) { const x = base[i * 3] + 0.9; fg.setZ(i, Math.sin(x * 3 - t * 6) * 0.12 * x / 1.8); }
  fg.needsUpdate = true;
  // officer delivers the bill
  const ar = Ku.p(t, 0.5, 0.64, ease.out), off = Ku.p(t, 0.64, 0.72);
  const bx = lerp(310, 302.6, ar), bz = lerp(5.5, 4.4, ar);
  S.bike2.position.set(bx, 0, bz); S.bike2.rotation.y = -1.45; S.bike2.wheels.forEach((w) => (w.rotation.x = -ar * 25));
  const o = S.off2;
  const seat = new THREE.Vector3(0, 0, -0.2).applyAxisAngle(V(0, 1, 0), S.bike2.rotation.y).add(S.bike2.position);
  const stand = V(301.25, 0, 3.55);
  const ridePose = { ...P.sit, y: 0.98, spine: [0.32, 0, 0], shR: [-1.15, 0, 0.12], shL: [-1.15, 0, -0.12], elR: [-0.25, 0, 0], elL: [-0.25, 0, 0] };
  o.position.copy(seat).lerp(stand, off); o.rotation.y = lerp(-1.45, -2.2, off);
  const give = Ku.p(t, 0.72, 0.8) * (1 - Ku.p(t, 0.86, 0.95));
  pose(o, off < 1 ? mix(ridePose, walk(off * 6, 0.6), off) : { shR: [-1.2 * give, 0, -0.1], elR: [-0.3, 0, 0], shL: [-0.3, 0, 0.12], elL: [-1.1, 0, 0] });
  if (cur === 'mundur') { o.position.copy(stand); o.rotation.y = -0.4; pose(o, { shL: [-0.3, 0, 0.12], elL: [-1.1, 0, 0], head: [0, 0.2, 0] }); }
  // the endless bill
  const rv = cur === 'kuasai' ? Ku.p(t, 0.8, 1.0) * 0.08 : cur === 'denda' ? lerp(0.08, 1, De.p(t, 0.0, 0.42, ease.in)) : 1;
  S.bill.setReveal(rv);
  // Fremen celebrate
  S.cheer.forEach((h, i) => {
    const ap = Mu.p(t, 0.25 + i * 0.03, 0.55 + i * 0.03, ease.out);
    h.visible = cur === 'mundur' && ap > 0;
    const x = lerp(289 + i * 0.4, 294.2 + i * 1.05, ap), z = 3.0 + (i % 2) * 1.1;
    h.position.set(x, 0, z); h.rotation.y = lerp(1.2, 0.5, ap);
    const isPaul = i === 2, tb = st.wordT('mundur', 'bukan');
    const jump = ap >= 1 ? Math.abs(Math.sin(t * 7 + i)) * 0.18 : 0;
    let pz = ap < 1 ? walk(ap * 10, 1.1) : { ...P.cheer, y: 1.0 + jump };
    if (isPaul && t > tb - 0.1) pz = mix(pz, P.shrug, clamp01((t - tb + 0.1) / 0.3));
    pose(h, pz);
  });
  st.show(S.banner, cur === 'mundur' && t > st.wordT('mundur', 'selamat') - 0.2);
  S.banner.scale.setScalar(Math.max(0.001, prog(t, st.wordT('mundur', 'selamat') - 0.2, st.wordT('mundur', 'selamat') + 0.15, ease.back)));
  // labels
  if (cur === 'kuasai') {
    st.label('ARRAKIS DIKUASAI', [303.6, 4.3, 0.8], { kind: 'dark', a: Ku.p(t, 0.5, 0.58) * (1 - Ku.p(t, 0.7, 0.75)), dy: -110 });
    st.label('TUNGGAKAN 10.000 TAHUN', [300.1, 0.6, 3.0], { kind: 'red', a: pulse(t, st.wordT('kuasai', 'sepuluh')), dx: 40, dy: -330 });
  }
  if (cur === 'denda') {
    st.label('+ DENDA KETERLAMBATAN', S.billF(0.12), { kind: 'red', a: pulse(t, st.wordT('denda', 'denda')) * (1 - De.p(t, 0.41, 0.43)), dy: -160 });
    st.label('EVAKUASI!', [300, 2.4, 2.2], { kind: 'red', a: pulse(t, st.wordT('denda', 'evakuasi')), dx: 190, dy: -140 });
  }
  if (cur === 'mundur') {
    st.label('BUKAN KARENA PAUL', [296.3, 2.0, 3.0], { kind: 'white', a: pulse(t, st.wordT('mundur', 'bukan')) * (1 - pulse(t, st.wordT('mundur', 'pdam') - 0.2, 0.2)), dy: -170 });
    st.label('TAPI KARENA PDAM', [301.25, 2.0, 3.55], { kind: 'green', a: pulse(t, st.wordT('mundur', 'pdam')), dx: -170, dy: -170 });
  }
}

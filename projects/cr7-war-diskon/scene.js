// "Prime CR7 vs emak-emak war diskon" — absurd football broadcast.
// World: night stadium (pitch runs along -z toward a GIANT PHONE that is the goal) and, at x=40,
// a living room where emak sits on the sofa with two phones. Broadcast graphics (title card,
// player cards, countdown, score bug, end card) are planes attached to the camera.
import { ease, prog, lerp, clamp01, rng, THREE } from '/engine/stage.js';

const S = {};
const ORANGE = '#ff5a1f', RED = '#E5484D', GOLD = '#F5B82E', GREEN = '#2fb27a';
const KIT = '#c8102e', KIT2 = '#1f6f3a';
const LX = 40, LZ = 0;                 // living room origin
const PHZ = -21.5, SCR_Z = PHZ + 0.28; // giant phone (goal)
const LOAD_Z = -6.2, ERR_Z = -12.2;
const SEAT = [LX, 0, -1.55];

// ------------------------------------------------------------------ painters
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function txt(g, s, x, y, size, color = '#fff', weight = 900, align = 'center') {
  g.font = `${weight} ${size}px Inter, Montserrat, Arial, sans-serif`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function phoneScreen(g, w, h, q) {
  const st = q.state || 0;
  g.fillStyle = '#f4f4f6'; g.fillRect(0, 0, w, h);
  // top bar
  g.fillStyle = ORANGE; g.fillRect(0, 0, w, h * 0.1);
  txt(g, st >= 3 ? 'PEMBAYARAN' : 'FLASH SALE 00.00', w * 0.5, h * 0.055, w * 0.075);
  if (st < 3) {
    // product
    g.fillStyle = '#ffe1d2'; rr(g, w * 0.08, h * 0.13, w * 0.84, h * 0.36, w * 0.05); g.fill();
    // a pair of boots as the product
    g.fillStyle = '#1d1d22'; rr(g, w * 0.22, h * 0.26, w * 0.26, h * 0.1, w * 0.04); g.fill(); rr(g, w * 0.2, h * 0.33, w * 0.34, h * 0.06, w * 0.03); g.fill();
    g.fillStyle = ORANGE; rr(g, w * 0.5, h * 0.24, w * 0.26, h * 0.1, w * 0.04); g.fill(); rr(g, w * 0.48, h * 0.31, w * 0.34, h * 0.06, w * 0.03); g.fill();
    g.fillStyle = RED; rr(g, w * 0.62, h * 0.14, w * 0.28, h * 0.07, w * 0.03); g.fill();
    txt(g, '-99%', w * 0.76, h * 0.175, w * 0.08);
    txt(g, 'Rp 1.000', w * 0.08, h * 0.54, w * 0.11, ORANGE, 900, 'left');
    g.strokeStyle = '#9aa0a8'; g.lineWidth = w * 0.006; txt(g, 'Rp 100.000', w * 0.08, h * 0.6, w * 0.06, '#9aa0a8', 700, 'left');
    g.beginPath(); g.moveTo(w * 0.08, h * 0.6); g.lineTo(w * 0.42, h * 0.6); g.stroke();
    // countdown / stock bar
    txt(g, q.cd || '', w * 0.5, h * 0.68, w * 0.1, '#1b1b1b');
    g.fillStyle = '#ffd3c2'; rr(g, w * 0.08, h * 0.73, w * 0.84, h * 0.025, h * 0.012); g.fill();
    g.fillStyle = ORANGE; rr(g, w * 0.08, h * 0.73, w * 0.84 * (q.stock ?? 0.2), h * 0.025, h * 0.012); g.fill();
    // BELI button
    const pul = 1 + (q.pulse || 0) * 0.06, bw = w * 0.84 * pul, bh = h * 0.12 * pul;
    g.fillStyle = st === 2 ? GREEN : ORANGE; rr(g, w * 0.5 - bw / 2, h * 0.865 - bh / 2, bw, bh, w * 0.05); g.fill();
    txt(g, st === 2 ? 'BELI ✓' : 'BELI', w * 0.5, h * 0.865, w * 0.12);
  } else {
    const rows = [['Produk', 'Sepatu Bola'], ['Harga', 'Rp 100.000'], ['Voucher 99%', st >= 4 ? 'HABIS' : '- Rp 99.000'], ['Ongkir', 'Rp 0']];
    rows.forEach(([a, b], i) => {
      const y = h * (0.17 + i * 0.09);
      txt(g, a, w * 0.08, y, w * 0.062, '#5a5f68', 700, 'left');
      txt(g, b, w * 0.92, y, w * 0.062, i === 2 ? (st >= 4 ? RED : GREEN) : '#1b1b1b', 900, 'right');
      g.fillStyle = '#e1e3e8'; g.fillRect(w * 0.08, y + h * 0.04, w * 0.84, h * 0.004);
    });
    txt(g, 'TOTAL', w * 0.08, h * 0.6, w * 0.075, '#1b1b1b', 900, 'left');
    txt(g, st >= 4 ? 'Rp 100.000' : 'Rp 1.000', w * 0.92, h * 0.6, w * 0.095, st >= 4 ? RED : ORANGE, 900, 'right');
    const pul = 1 + (q.pulse || 0) * 0.06, bw = w * 0.84 * pul, bh = h * 0.12 * pul;
    g.fillStyle = st >= 4 ? '#b8bcc4' : ORANGE; rr(g, w * 0.5 - bw / 2, h * 0.84 - bh / 2, bw, bh, w * 0.05); g.fill();
    txt(g, 'BAYAR', w * 0.5, h * 0.84, w * 0.12);
    if (st >= 4) {
      g.save(); g.translate(w * 0.5, h * 0.4); g.rotate(-0.22);
      g.strokeStyle = RED; g.lineWidth = w * 0.025; rr(g, -w * 0.44, -h * 0.07, w * 0.88, h * 0.14, w * 0.04); g.stroke();
      txt(g, 'VOUCHER HABIS', 0, 0, w * 0.1, RED); g.restore();
    }
  }
}
function jumbo(g, w, h, q) {
  g.fillStyle = '#05070d'; g.fillRect(0, 0, w, h);
  const m = q.mode || 'live';
  if (m === 'count') {
    txt(g, 'KICK-OFF DALAM', w / 2, h * 0.25, h * 0.12, '#9fb0c8', 800);
    txt(g, q.cd || '00:00:03', w / 2, h * 0.6, h * 0.36, q.cd === '00:00:00' ? GOLD : '#ffffff');
  } else if (m === 'var') {
    txt(g, 'VAR', w * 0.14, h * 0.14, h * 0.13, GOLD, 900);
    txt(g, 'REPLAY ◀◀', w * 0.86, h * 0.14, h * 0.09, '#ffffff', 800);
    // mini replay: pitch, player dot, ball, phone
    g.fillStyle = '#1f7a35'; g.fillRect(w * 0.06, h * 0.26, w * 0.88, h * 0.48);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = h * 0.008; g.strokeRect(w * 0.08, h * 0.29, w * 0.84, h * 0.42);
    const p = q.p ?? 0, px = lerp(w * 0.68, w * 0.22, p);
    g.fillStyle = '#ffffff'; rr(g, w * 0.12, h * 0.36, w * 0.07, h * 0.26, w * 0.01); g.fill();
    g.fillStyle = KIT; g.beginPath(); g.arc(px, h * 0.5, h * 0.05, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - w * 0.06, h * 0.55, h * 0.025, 0, 7); g.fill();
    if (q.x) { g.strokeStyle = RED; g.lineWidth = h * 0.04; g.beginPath(); g.moveTo(w * 0.35, h * 0.3); g.lineTo(w * 0.65, h * 0.7); g.moveTo(w * 0.65, h * 0.3); g.lineTo(w * 0.35, h * 0.7); g.stroke(); }
    g.fillStyle = RED; g.fillRect(0, h * 0.78, w, h * 0.22);
    txt(g, 'CHECKOUT DIANULIR', w / 2, h * 0.89, h * 0.13);
  } else if (m === 'score') {
    txt(g, 'FULL TIME', w / 2, h * 0.17, h * 0.12, GOLD, 900);
    txt(g, 'CR7', w * 0.15, h * 0.55, h * 0.18);
    txt(g, '0 - 1', w * 0.5, h * 0.55, h * 0.28, GOLD);
    txt(g, 'EMAK', w * 0.85, h * 0.55, h * 0.18);
  } else {
    txt(g, 'WAR DISKON CUP', w / 2, h * 0.3, h * 0.15, ORANGE, 900);
    txt(g, 'CR7 vs EMAK-EMAK', w / 2, h * 0.65, h * 0.17, '#ffffff', 900);
  }
}
function titleCard(g, w, h) {
  g.fillStyle = 'rgba(8,10,20,0.92)'; rr(g, 0, 0, w, h, h * 0.06); g.fill();
  g.fillStyle = KIT; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.58, 0); g.lineTo(w * 0.42, h * 0.5); g.lineTo(0, h * 0.5); g.closePath(); g.fill();
  g.fillStyle = ORANGE; g.beginPath(); g.moveTo(w * 0.58, h * 0.5); g.lineTo(w, h * 0.5); g.lineTo(w, h); g.lineTo(w * 0.42, h); g.closePath(); g.fill();
  txt(g, 'PRIME', w * 0.06, h * 0.13, h * 0.1, '#ffd9de', 900, 'left');
  txt(g, 'CR7', w * 0.06, h * 0.31, h * 0.25, '#ffffff', 900, 'left');
  g.save(); g.translate(w * 0.5, h * 0.5); g.rotate(-0.08);
  g.fillStyle = GOLD; rr(g, -h * 0.16, -h * 0.11, h * 0.32, h * 0.22, h * 0.04); g.fill();
  txt(g, 'VS', 0, 0, h * 0.16, '#1b1b1b'); g.restore();
  txt(g, 'EMAK-EMAK', w * 0.94, h * 0.66, h * 0.17, '#ffffff', 900, 'right');
  txt(g, 'WAR DISKON', w * 0.94, h * 0.85, h * 0.13, '#1b1b1b', 900, 'right');
}
function playerCard(g, w, h, q) {
  const emak = q.who === 'emak';
  const grd = g.createLinearGradient(0, 0, w, h);
  if (emak) { grd.addColorStop(0, '#ff9a5a'); grd.addColorStop(1, '#c2316b'); } else { grd.addColorStop(0, '#ffe08a'); grd.addColorStop(1, '#c8942a'); }
  g.fillStyle = grd; rr(g, 0, 0, w, h, w * 0.08); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = w * 0.015; rr(g, w * 0.03, w * 0.03, w * 0.94, h - w * 0.06, w * 0.06); g.stroke();
  const ink = emak ? '#ffffff' : '#2a1c05';
  txt(g, emak ? '100' : '99', w * 0.08, h * 0.1, w * 0.2, ink, 900, 'left');
  txt(g, emak ? 'BOS' : 'ST', w * 0.08, h * 0.2, w * 0.09, ink, 800, 'left');
  txt(g, emak ? 'EMAK' : 'CR7', w * 0.92, h * 0.16, w * 0.15, ink, 900, 'right');
  g.fillStyle = emak ? 'rgba(255,255,255,.25)' : 'rgba(42,28,5,.18)'; g.fillRect(w * 0.08, h * 0.29, w * 0.84, h * 0.004);
  const rows = emak ? [['JARI', 100], ['SINYAL', 99], ['KERANJANG', '23:00']] : [['KECEPATAN', 99], ['STAMINA', 99], ['FINISHING', 99]];
  rows.forEach(([a, b], i) => {
    const y = h * (0.38 + i * 0.2), on = (q.n ?? 3) > i;
    g.globalAlpha = on ? 1 : 0.25;
    txt(g, a, w * 0.08, y, w * 0.075, ink, 800, 'left');
    txt(g, String(b), w * 0.92, y, w * 0.13, ink, 900, 'right');
    g.fillStyle = emak ? 'rgba(255,255,255,.3)' : 'rgba(42,28,5,.2)'; rr(g, w * 0.08, y + h * 0.055, w * 0.84, h * 0.025, h * 0.012); g.fill();
    g.fillStyle = emak ? '#ffffff' : '#2a1c05'; rr(g, w * 0.08, y + h * 0.055, w * 0.84 * (typeof b === 'number' ? b / 100 : 1) * (on ? 1 : 0), h * 0.025, h * 0.012); g.fill();
    g.globalAlpha = 1;
  });
}
function scoreBug(g, w, h) {
  g.fillStyle = '#0b0f1c'; rr(g, 0, 0, w, h, h * 0.2); g.fill();
  g.fillStyle = KIT; rr(g, 0, 0, w * 0.34, h, h * 0.2); g.fill();
  g.fillStyle = ORANGE; rr(g, w * 0.66, 0, w * 0.34, h, h * 0.2); g.fill();
  txt(g, 'CR7', w * 0.17, h * 0.52, h * 0.5);
  txt(g, '0 - 1', w * 0.5, h * 0.52, h * 0.56, GOLD);
  txt(g, 'EMAK', w * 0.83, h * 0.52, h * 0.46);
}
function endCard(g, w, h) {
  g.fillStyle = GOLD; rr(g, 0, 0, w, h, h * 0.08); g.fill();
  g.fillStyle = '#1b1b1b'; txt(g, 'SIAPA YANG BISA', w / 2, h * 0.24, h * 0.17, '#1b1b1b');
  txt(g, 'MENGALAHKAN', w / 2, h * 0.5, h * 0.2, '#1b1b1b');
  txt(g, 'EMAK-EMAK?', w / 2, h * 0.77, h * 0.22, KIT);
}
function countdown(g, w, h, q) {
  g.fillStyle = 'rgba(8,10,20,0.88)'; rr(g, 0, 0, w, h, h * 0.25); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(h * 0.45, h * 0.5, h * 0.14, 0, 7); g.fill();
  txt(g, q.cd || '', w * 0.56, h * 0.53, h * 0.58, q.cd === '00:00:00' ? GOLD : '#ffffff');
}
function adBoard(g, w, h, q) {
  g.fillStyle = q.bg || ORANGE; g.fillRect(0, 0, w, h);
  txt(g, q.msg || '', w / 2, h * 0.53, h * 0.62, q.fg || '#ffffff');
}
function clockFace(g, w, h, q) {
  g.fillStyle = '#1b1b1b'; rr(g, 0, 0, w, h, h * 0.18); g.fill();
  txt(g, q.msg || '23:00', w / 2, h * 0.55, h * 0.62, '#ff4040', 800);
}

// ------------------------------------------------------------------ rig
function rig(st, o = {}) {
  const s = o.s ?? 1, skin = o.skin || '#c98f62';
  const root = st.group(o.parent, o.pos || [0, 0, 0]);
  const hipH = 0.92 * s;
  const pelvis = st.group(root, [0, hipH, 0]);
  const torso = st.group(pelvis, [0, 0, 0]);
  st.box(0.46 * s, 0.24 * s, 0.27 * s, o.shorts || '#ffffff', { parent: torso, pos: [0, 0.04 * s, 0] });
  st.box(0.5 * s, 0.56 * s, 0.29 * s, o.shirt || KIT, { parent: torso, pos: [0, 0.42 * s, 0], r: 0.06 });
  if (o.skirt) { const sk = st.cyl(0.27 * s, 0.36 * s, 0.42 * s, o.skirt, { parent: torso, pos: [0, -0.1 * s, 0], seg: 10 }); }
  if (o.number) {
    st.textPlane(o.number, 0.32 * s, 0.32 * s, { parent: torso, pos: [0, 0.45 * s, -0.152 * s], rotY: Math.PI, fg: o.numCol || '#ffffff', font: 60, weight: 900 });
    st.textPlane(o.number, 0.14 * s, 0.14 * s, { parent: torso, pos: [0.13 * s, 0.56 * s, 0.152 * s], fg: o.numCol || '#ffffff', font: 26, weight: 900 });
  }
  const neck = st.group(torso, [0, 0.72 * s, 0]);
  st.cyl(0.07 * s, 0.08 * s, 0.12 * s, skin, { parent: neck, pos: [0, 0.02 * s, 0], seg: 6 });
  const head = st.group(neck, [0, 0.2 * s, 0]);
  const hd = st.ico(0.19 * s, skin, { parent: head, detail: 1 }); hd.scale.set(0.95, 1.12, 1);
  // face
  const fz = 0.175 * s;
  [-1, 1].forEach((k) => {
    st.box(0.07 * s, 0.045 * s, 0.02 * s, '#ffffff', { parent: head, pos: [k * 0.068 * s, 0.03 * s, fz], r: 0.005, cast: false });
    st.box(0.035 * s, 0.04 * s, 0.022 * s, '#1b1410', { parent: head, pos: [k * 0.064 * s, 0.03 * s, fz + 0.004], r: 0.005, cast: false });
    const br = st.box(0.09 * s, 0.022 * s, 0.022 * s, o.brow || '#1b1410', { parent: head, pos: [k * 0.07 * s, 0.085 * s, fz - 0.005], r: 0.005, cast: false });
    br.rotation.z = k * (o.browTilt ?? 0.18);
  });
  st.box(0.05 * s, 0.07 * s, 0.05 * s, skin, { parent: head, pos: [0, -0.01 * s, fz + 0.015], r: 0.01, cast: false });
  const mouth = st.box(0.09 * s, 0.022 * s, 0.02 * s, '#5a2420', { parent: head, pos: [0, -0.09 * s, fz - 0.01], r: 0.005, cast: false });
  if (o.hair) {
    st.box(0.36 * s, 0.13 * s, 0.36 * s, o.hair, { parent: head, pos: [0, 0.17 * s, -0.02 * s], r: 0.04 });
    st.box(0.3 * s, 0.1 * s, 0.14 * s, o.hair, { parent: head, pos: [0, 0.24 * s, 0.07 * s], r: 0.04 }).rotation.x = -0.35; // quiff
    [-1, 1].forEach((k) => st.box(0.05 * s, 0.16 * s, 0.26 * s, o.hair, { parent: head, pos: [k * 0.175 * s, 0.07 * s, -0.04 * s], r: 0.02 }));
  }
  if (o.hijab) {
    const hj = st.ico(0.235 * s, o.hijab, { parent: head, detail: 1, pos: [0, 0.05 * s, -0.1 * s] }); hj.scale.set(1.05, 1.1, 1.0);
    st.box(0.5 * s, 0.3 * s, 0.36 * s, o.hijab, { parent: neck, pos: [0, -0.06 * s, -0.01 * s], r: 0.1 });
  }
  const legs = [-1, 1].map((k) => {
    const hip = st.group(pelvis, [k * 0.12 * s, -0.04 * s, 0]);
    st.box(0.17 * s, 0.46 * s, 0.19 * s, o.thigh || skin, { parent: hip, pos: [0, -0.21 * s, 0] });
    const knee = st.group(hip, [0, -0.44 * s, 0]);
    st.box(0.15 * s, 0.24 * s, 0.17 * s, o.shin || skin, { parent: knee, pos: [0, -0.11 * s, 0] });
    st.box(0.155 * s, 0.22 * s, 0.175 * s, o.sock || '#ffffff', { parent: knee, pos: [0, -0.33 * s, 0] });
    st.box(0.16 * s, 0.09 * s, 0.3 * s, o.boot || '#1b1b1b', { parent: knee, pos: [0, -0.46 * s, 0.05 * s] });
    return { hip, knee };
  });
  const arms = [-1, 1].map((k) => {
    const sh = st.group(torso, [k * 0.32 * s, 0.64 * s, 0]);
    st.box(0.14 * s, 0.34 * s, 0.15 * s, o.sleeve || o.shirt || KIT, { parent: sh, pos: [0, -0.15 * s, 0] });
    const el = st.group(sh, [0, -0.32 * s, 0]);
    st.box(0.12 * s, 0.3 * s, 0.13 * s, o.forearm || skin, { parent: el, pos: [0, -0.14 * s, 0] });
    const hand = st.group(el, [0, -0.32 * s, 0]);
    st.ico(0.075 * s, skin, { parent: hand });
    return { sh, el, hand };
  });
  return { root, pelvis, torso, neck, head, legs, arms, mouth, s, hipH };
}
// pose: all angles in radians. defaults = standing.
function pose(R, p = {}) {
  R.pelvis.position.y = R.hipH + (p.y || 0);
  R.pelvis.rotation.set(p.lean || 0, 0, p.tilt || 0);
  R.torso.rotation.set(p.chest || 0, p.twist || 0, 0);
  R.head.rotation.set(p.nod || 0, p.look || 0, p.roll || 0);
  const L = p.legs || [[0, 0], [0, 0]];
  R.legs.forEach((l, i) => { l.hip.rotation.set(L[i][0], 0, (p.spread || 0) * (i ? 1 : -1) + (L[i][2] || 0)); l.knee.rotation.x = L[i][1]; });
  const A = p.arms || [[0, 0, 0.08], [0, 0, 0.08]];
  R.arms.forEach((a, i) => { const k = i ? 1 : -1; a.sh.rotation.set(A[i][0], 0, k * (A[i][2] ?? 0.08)); a.el.rotation.x = A[i][1]; });
  R.mouth.scale.y = p.mouth || 1;
}
function runPose(ph, amt = 1, extra = {}) {
  const sw = Math.sin(ph), cw = Math.cos(ph);
  return Object.assign({
    y: Math.abs(Math.sin(ph)) * 0.07 * amt, lean: 0.28 * amt,
    legs: [[-0.95 * sw * amt, (0.35 + 0.95 * Math.max(0, cw)) * amt], [0.95 * sw * amt, (0.35 + 0.95 * Math.max(0, -cw)) * amt]],
    arms: [[0.85 * sw * amt, -1.5 * amt, 0.15], [-0.85 * sw * amt, -1.5 * amt, 0.15]],
  }, extra);
}

const popScale = (obj, s, base = 1) => { obj.visible = s > 0.001; obj.scale.setScalar(Math.max(0.001, s * base)); };

export function build(st) {
  const box = (w, h, d, c, pos, o = {}) => st.box(w, h, d, c, { pos, ...o });
  const R = rng(7);
  st.scene.add(st.camera);
  st.hemi.color.set('#cfd8ff'); st.hemi.groundColor.set('#3a4a3a'); st.hemi.intensity = 1.35;
  st.sun.intensity = 2.6;

  // ================= stadium =================
  st.terrain(140, 90, { pos: [20, 0, -5], soil: 0.6, rock: 1.0 });
  // pitch stripes
  for (let i = 0; i < 12; i++) box(21, 0.06, 3.5, i % 2 ? '#2f9a44' : '#2a8a3d', [0, 0.03, 19.25 - i * 3.5], { r: 0, cast: false });
  const W = (w, d, x, z) => box(w, 0.075, d, '#f4f4f4', [x, 0.04, z], { r: 0, cast: false });
  W(0.14, 40, -10, -1); W(0.14, 40, 10, -1); W(20, 0.14, 0, -21); W(20, 0.14, 0, 19); W(20, 0.14, 0, 1);
  const cc = new THREE.Mesh(new THREE.TorusGeometry(3, 0.07, 4, 40), st.mat('#f4f4f4')); cc.rotation.x = Math.PI / 2; cc.position.set(0, 0.045, 1); st.add(cc);
  W(8, 0.14, 0, -16); W(0.14, 5, -4, -18.5); W(0.14, 5, 4, -18.5);
  // stands (left/right/back) + crowd
  const crowd = [];
  const tiers = 6;
  for (let i = 0; i < tiers; i++) {
    [-1, 1].forEach((k) => box(1.3, 0.8 + i * 0.75, 44, i % 2 ? '#2c3550' : '#36405e', [k * (12.6 + i * 1.3), (0.8 + i * 0.75) / 2, -1], { cast: false, r: 0.02 }));
    box(30 + i * 2.6, 0.8 + i * 0.75, 1.3, i % 2 ? '#2c3550' : '#36405e', [0, (0.8 + i * 0.75) / 2, -25.4 - i * 1.3], { cast: false, r: 0.02 });
    for (let z = -21; z <= 19; z += 0.75) [-1, 1].forEach((k) => { if (R() < 0.85) crowd.push([k * (12.6 + i * 1.3), 0.8 + i * 0.75, z + (R() - 0.5) * 0.2]); });
    for (let x = -14 - i; x <= 14 + i; x += 0.75) if (R() < 0.85) crowd.push([x + (R() - 0.5) * 0.2, 0.8 + i * 0.75, -25.4 - i * 1.3]);
  }
  const cols = ['#e63946', '#f1faee', '#ffb703', '#219ebc', '#ff5a1f', '#8338ec', '#e9c46a', '#c8102e', '#2a9d8f', '#ffffff'];
  const bodyG = new THREE.BoxGeometry(0.42, 0.55, 0.32), headG = new THREE.IcosahedronGeometry(0.15, 0);
  S.crowdB = new THREE.InstancedMesh(bodyG, st.mat('#ffffff', { unique: true }), crowd.length);
  S.crowdH = new THREE.InstancedMesh(headG, st.mat('#c98f62', { unique: true }), crowd.length);
  S.crowd = crowd.map((p, i) => ({ p, ph: R() * 6.28, c: new THREE.Color(cols[Math.floor(R() * cols.length)]) }));
  S.crowd.forEach((c, i) => S.crowdB.setColorAt(i, c.c));
  st.add(S.crowdB); st.add(S.crowdH);
  S.crowdT = -1;
  // ad boards
  const ads = [['WAR DISKON 99%', ORANGE], ['FLASH SALE 00.00', '#c8102e'], ['GRATIS ONGKIR', '#1f6fd1'], ['CHECKOUT CEPAT', '#2fb27a']];
  for (let i = 0; i < 10; i++) {
    const [msg, bg] = ads[i % 4], z = 16 - i * 3.9;
    [-1, 1].forEach((k) => { const a = st.textPlane('', 3.7, 0.7, { draw: adBoard, msg, bg, pos: [k * 11.2, 0.42, z] }); a.rotation.y = -k * Math.PI / 2; box(0.15, 0.8, 3.8, '#111', [k * 11.3, 0.42, z], { cast: false }); });
  }
  for (let i = 0; i < 5; i++) { const [msg, bg] = ads[(i + 1) % 4]; st.textPlane('', 3.7, 0.7, { draw: adBoard, msg, bg, pos: [-8 + i * 4, 0.42, -23.6] }); box(3.8, 0.8, 0.15, '#111', [-8 + i * 4, 0.42, -23.7], { cast: false }); }
  // floodlights
  [[-15, -27], [15, -27], [-15, 23], [15, 23]].forEach(([x, z]) => {
    st.cyl(0.25, 0.35, 20, '#8d96a8', { pos: [x, 10, z], seg: 8, cast: false });
    const g = st.group(null, [x, 20.5, z]); g.lookAt(0, 0, -2);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) st.box(0.8, 0.6, 0.2, '#fffbe6', { parent: g, pos: [-1.35 + c * 0.9, -0.7 + r * 0.7, 0], emissive: '#fff6cc', emissiveIntensity: 1.4, cast: false });
  });
  // jumbotron
  S.jumbo = st.group(null, [-9.5, 9.6, -24.6]); S.jumbo.rotation.y = 0.32;
  box(8.4, 4.9, 0.5, '#151821', [0, 0, -0.3], { parent: S.jumbo });
  st.cyl(0.18, 0.18, 7.4, '#5b6478', { parent: S.jumbo, pos: [-2.5, -5.5, -0.4] }); st.cyl(0.18, 0.18, 7.4, '#5b6478', { parent: S.jumbo, pos: [2.5, -5.5, -0.4] });
  S.jscr = st.textPlane('', 8.0, 4.5, { draw: jumbo, mode: 'live', parent: S.jumbo, pos: [0, 0, 0], ppu: 110 });

  // giant phone (goal)
  box(7.2, 12.6, 0.5, '#15161b', [0, 6.6, PHZ], { r: 0.45 });
  box(1.6, 0.25, 0.1, '#2a2b30', [0, 12.5, PHZ + 0.28], { r: 0.1 });
  S.scr = st.textPlane('', 6.6, 11.6, { draw: phoneScreen, state: 0, cd: '00:00:03', pos: [0, 6.5, SCR_Z], ppu: 90 });
  S.flash = st.cyl(1, 1, 0.05, '#ffffff', { unique: true, opacity: 0.8, emissive: '#ffffff', cast: false, seg: 24 });
  S.flash.rotation.x = Math.PI / 2; S.flash.position.set(0, 1.45, SCR_Z + 0.05);
  // goal net frame around phone
  [-1, 1].forEach((k) => st.cyl(0.12, 0.12, 13, '#f4f4f4', { pos: [k * 3.9, 6.5, PHZ + 0.2], seg: 8 }));
  const bar = st.cyl(0.12, 0.12, 8, '#f4f4f4', { pos: [0, 13, PHZ + 0.2], seg: 8 }); bar.rotation.z = Math.PI / 2;

  // loading spinner obstacle
  S.load = st.group(null, [0, 0, LOAD_Z]);
  S.loadRing = st.group(S.load, [0, 1.6, 0]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; st.box(0.32, 0.32, 0.32, '#ffffff', { parent: S.loadRing, pos: [Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0], unique: true, opacity: 0.25 + 0.75 * (i / 10), emissive: '#7fc4ff', emissiveIntensity: 0.4 * (i / 10) }); }
  st.textPlane('LOADING...', 2.6, 0.55, { bg: '#0b0f1c', fg: '#7fc4ff', parent: S.load, pos: [0, 0.35, 0.2], font: 70 });
  // server error defender
  S.err = st.group(null, [0, 0, ERR_Z]);
  S.errBody = st.group(S.err, [0, 0, 0]);
  box(1.5, 2.1, 0.8, '#d64545', [0, 1.25, 0], { parent: S.errBody, r: 0.12 });
  box(1.1, 0.7, 0.7, '#e05a5a', [0, 2.65, 0], { parent: S.errBody, r: 0.12 });
  st.textPlane('ERROR 500', 1.4, 0.45, { bg: '#1b1b1b', fg: '#ff6b6b', parent: S.errBody, pos: [0, 1.5, 0.41], font: 64 });
  st.textPlane('x  x', 0.9, 0.36, { fg: '#1b1b1b', parent: S.errBody, pos: [0, 2.7, 0.36], font: 70 });
  [-1, 1].forEach((k) => { box(0.3, 1.1, 0.3, '#b83a3a', [k * 0.95, 1.45, 0], { parent: S.errBody }).rotation.z = k * 0.6; box(0.32, 0.25, 0.4, '#1b1b1b', [k * 0.35, 0.12, 0.05], { parent: S.errBody }); });
  // ball = BELI button
  S.ball = st.group(null, [0, 0.32, 0]);
  S.ballMesh = st.ico(0.32, '#ffffff', { parent: S.ball, detail: 1 });
  for (let i = 0; i < 6; i++) { const v = new THREE.Vector3(Math.cos(i * 1.05) * Math.sin(1 + i), Math.cos(1 + i), Math.sin(i * 1.05) * Math.sin(1 + i)).normalize(); st.ico(0.1, ORANGE, { parent: S.ballMesh, pos: [v.x * 0.29, v.y * 0.29, v.z * 0.29] }); }
  S.ballTag = st.textPlane('BELI', 0.9, 0.38, { bg: ORANGE, fg: '#ffffff', font: 70, pos: [0, 0.68, 0], parent: S.ball });

  // characters
  S.cr = rig(st, { s: 1.12, shirt: KIT, shorts: '#ffffff', sock: KIT, hair: '#15100c', number: '7', skin: '#c48a5f', browTilt: 0.32 });
  S.ref = rig(st, { s: 1.0, shirt: '#1b1b1b', shorts: '#1b1b1b', sock: '#1b1b1b', hair: '#2b2421', skin: '#b77a52', browTilt: 0.1 });
  S.whistle = st.box(0.08, 0.06, 0.14, '#c9ced6', { parent: S.ref.arms[1].hand, pos: [0, -0.05, 0.08], r: 0.02 });
  // five defenders (for "lima bek")
  S.defs = [0, 1, 2, 3, 4].map((i) => { const d = rig(st, { s: 1.0, shirt: '#1f5fbf', shorts: '#1b2a4a', sock: '#1f5fbf', hair: '#2b2421', skin: ['#c98f62', '#8d5a3b', '#e0b48c', '#b77a52', '#6e4a33'][i] }); d.root.visible = false; return d; });
  S.stars = []; for (let i = 0; i < 10; i++) S.stars.push(st.textPlane('★', 0.3, 0.3, { fg: GOLD, font: 60 }));
  // giant finger
  S.finger = st.group(null, [0.2, 0, -20.6]);
  st.cyl(0.85, 0.95, 4.2, '#e3b08c', { parent: S.finger, pos: [0, 2.1, 0], seg: 12 });
  st.ico(0.86, '#e3b08c', { parent: S.finger, pos: [0, 4.2, 0], detail: 1 });
  const nail = st.box(1.0, 1.1, 0.25, '#ffd7d7', { parent: S.finger, pos: [0, 4.0, 0.72], r: 0.2 }); nail.rotation.x = -0.15;
  [1.3, 2.6].forEach((y) => { const k = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 4, 20), st.mat('#c9926c')); k.rotation.x = Math.PI / 2; k.position.y = y; S.finger.add(k); });
  S.ring = st.cyl(0.92, 0.92, 0.3, GOLD, { parent: S.finger, pos: [0, 1.8, 0], seg: 16, metalness: 0.6, roughness: 0.3 }); // cincin emas
  S.finger.visible = false;

  // ================= living room =================
  box(11, 0.1, 8, '#b98a5e', [LX, 0.05, LZ - 0.5], { r: 0.02 });
  for (let i = 0; i < 7; i++) box(0.04, 0.105, 8, '#a37650', [LX - 4.5 + i * 1.5, 0.052, LZ - 0.5], { r: 0, cast: false });
  box(11, 4.6, 0.25, '#f2d7b6', [LX, 2.3, LZ - 4.5]);
  box(0.25, 4.6, 8, '#e9caa4', [LX - 5.4, 2.3, LZ - 0.5]);
  box(11, 0.25, 0.3, '#d7b48c', [LX, 0.12, LZ - 4.32], { cast: false });
  // window (night) + curtain
  box(2.2, 1.6, 0.1, '#14204a', [LX + 2.6, 2.7, LZ - 4.36], { emissive: '#0b1a44', emissiveIntensity: 0.6 });
  box(0.5, 2.1, 0.12, '#c0392b', [LX + 1.3, 2.6, LZ - 4.3]); box(0.5, 2.1, 0.12, '#c0392b', [LX + 3.9, 2.6, LZ - 4.3]);
  // clock + poster + frame
  S.clock = st.textPlane('', 1.3, 0.5, { draw: clockFace, msg: '23:00', pos: [LX - 1.4, 3.35, LZ - 4.35] });
  st.textPlane('12.12', 1.1, 0.8, { bg: ORANGE, fg: '#ffffff', font: 120, pos: [LX - 3.4, 2.7, LZ - 4.35] });
  st.textPlane('MEGA SALE', 1.1, 0.3, { bg: '#1b1b1b', fg: GOLD, font: 46, pos: [LX - 3.4, 2.15, LZ - 4.35] });
  box(1.1, 0.8, 0.06, '#7a4a2a', [LX + 0.6, 3.3, LZ - 4.36]); box(0.9, 0.6, 0.07, '#8fc1a9', [LX + 0.6, 3.3, LZ - 4.34]);
  // sofa
  box(3.6, 0.45, 1.2, '#6f4aa0', [SEAT[0], 0.35, SEAT[2]], { r: 0.1 });
  box(3.6, 1.0, 0.35, '#5d3e88', [SEAT[0], 0.95, SEAT[2] - 0.6], { r: 0.1 });
  [-1, 1].forEach((k) => box(0.35, 0.75, 1.25, '#5d3e88', [SEAT[0] + k * 1.85, 0.6, SEAT[2]], { r: 0.1 }));
  box(0.6, 0.35, 0.2, '#f2c14e', [SEAT[0] - 1.2, 0.75, SEAT[2] - 0.35], { r: 0.08 }).rotation.z = 0.2;
  // sleeping cat on the sofa arm
  S.cat = st.group(null, [SEAT[0] + 1.85, 1.0, SEAT[2] + 0.05]);
  box(0.42, 0.18, 0.26, '#e08a3a', [0, 0.05, 0], { parent: S.cat, r: 0.08 });
  box(0.18, 0.16, 0.18, '#e08a3a', [0.24, 0.08, 0.03], { parent: S.cat, r: 0.06 });
  [-1, 1].forEach((k) => st.prism(0, 0.05, 0.08, 4, '#e08a3a', { parent: S.cat, pos: [0.27, 0.19, 0.03 + k * 0.05] }));
  // side table with tea + toples
  box(1.0, 0.08, 0.8, '#7a4a2a', [LX - 3.0, 0.62, LZ - 1.6]);
  [-1, 1].forEach((a) => [-1, 1].forEach((b) => box(0.06, 0.6, 0.06, '#5a3520', [LX - 3.0 + a * 0.42, 0.3, LZ - 1.6 + b * 0.32])));
  st.cyl(0.08, 0.07, 0.2, '#c98a3a', { pos: [LX - 3.2, 0.76, LZ - 1.5], unique: true, opacity: 0.8 });
  st.cyl(0.16, 0.16, 0.28, '#f4e6c8', { pos: [LX - 2.8, 0.8, LZ - 1.7], unique: true, opacity: 0.85 });
  st.cyl(0.17, 0.17, 0.06, '#d62828', { pos: [LX - 2.8, 0.97, LZ - 1.7] });
  // standing fan
  st.cyl(0.25, 0.3, 0.06, '#e0e0e0', { pos: [LX - 4.3, 0.04, LZ - 2.8] });
  st.cyl(0.04, 0.04, 1.4, '#e0e0e0', { pos: [LX - 4.3, 0.75, LZ - 2.8] });
  S.fan = st.group(null, [LX - 4.3, 1.55, LZ - 2.65]); S.fan.rotation.y = 0.6;
  for (let i = 0; i < 3; i++) { const b = st.box(0.12, 0.38, 0.03, '#7fc4ff', { parent: S.fan, pos: [0, 0.18, 0], r: 0.01 }); const p = st.group(S.fan); p.add(b); p.rotation.z = (i / 3) * Math.PI * 2; }
  // shopping trolley
  S.cart = st.group(null, [LX + 1.9, 0, LZ + 1.3]); S.cart.rotation.y = -0.55;
  const CG = '#bfc4cc';
  box(1.6, 0.06, 1.0, CG, [0, 0.62, 0], { parent: S.cart, r: 0.01 });
  [[0, 1.0, 0.5, 1.6, 0.8, 0.04], [0, 1.0, -0.5, 1.6, 0.8, 0.04], [0.8, 1.0, 0, 0.04, 0.8, 1.0], [-0.8, 1.0, 0, 0.04, 0.8, 1.0]].forEach(([x, y, z, w, h, d]) =>
    box(w, h, d, CG, [x, y, z], { parent: S.cart, unique: true, opacity: 0.55, r: 0.01 }));
  box(1.7, 0.06, 0.06, ORANGE, [0, 1.42, 0.55], { parent: S.cart, r: 0.02 });
  box(0.06, 0.06, 1.1, ORANGE, [-0.95, 1.42, 0], { parent: S.cart, r: 0.02 });
  [[-0.7, 0.4], [0.7, 0.4], [-0.7, -0.4], [0.7, -0.4]].forEach(([x, z]) => { st.box(0.04, 0.55, 0.04, CG, { parent: S.cart, pos: [x, 0.33, z] }); const w = st.cyl(0.09, 0.09, 0.06, '#222', { parent: S.cart, pos: [x, 0.09, z], seg: 10 }); w.rotation.z = Math.PI / 2; });
  // products that fly into the trolley
  const blender = st.group(null); st.cyl(0.2, 0.24, 0.25, '#2b2d33', { parent: blender, pos: [0, 0.12, 0] }); st.cyl(0.18, 0.14, 0.5, '#bfe6ff', { parent: blender, pos: [0, 0.5, 0], unique: true, opacity: 0.6 }); st.cyl(0.19, 0.19, 0.06, '#2b2d33', { parent: blender, pos: [0, 0.77, 0] });
  const sk1 = st.group(null); st.cyl(0.09, 0.09, 0.34, '#ffb6c9', { parent: sk1, pos: [0, 0.17, 0] }); st.cyl(0.05, 0.05, 0.1, '#ffffff', { parent: sk1, pos: [0, 0.39, 0] });
  const sk2 = st.group(null); st.box(0.2, 0.3, 0.12, '#ffffff', { parent: sk2, pos: [0, 0.15, 0], r: 0.04 }); st.box(0.08, 0.08, 0.08, '#9be3c9', { parent: sk2, pos: [0, 0.34, 0], r: 0.02 });
  const rc = st.group(null); st.cyl(0.3, 0.28, 0.36, '#f6f6f6', { parent: rc, pos: [0, 0.18, 0], seg: 14 }); const lid = st.ico(0.3, '#e8e8e8', { parent: rc, pos: [0, 0.36, 0], detail: 1 }); lid.scale.set(1, 0.4, 1); st.box(0.3, 0.06, 0.08, '#d62828', { parent: rc, pos: [0, 0.48, 0], r: 0.02 }); st.box(0.12, 0.08, 0.02, '#ff5a1f', { parent: rc, pos: [0, 0.2, 0.29], r: 0.01 });
  S.items = [[blender, 'blender', [-0.45, 0.66, 0.15]], [sk1, 'skincare', [0.05, 0.66, -0.2]], [sk2, 'skincare', [0.3, 0.66, 0.2]], [rc, 'rice', [0.45, 0.66, -0.1]]].map(([g, w, slot], i) => ({ g, w, slot, i }));
  S.items.forEach((it) => { it.g.visible = false; });

  // emak
  S.emak = rig(st, { s: 1.0, shirt: '#e86a92', shorts: '#e86a92', thigh: '#e86a92', shin: '#e86a92', sock: '#e86a92', boot: '#8a5a3a', skin: '#d6a07a', hijab: '#2f9e8f', hijab2: '#28877a', sleeve: '#e86a92', forearm: '#e86a92', skirt: '#e86a92', browTilt: -0.05, brow: '#2b1d18' });
  // daster flower dots
  for (let i = 0; i < 8; i++) st.ico(0.035, '#fff3a6', { parent: S.emak.torso, pos: [-0.18 + (i % 4) * 0.12, 0.25 + Math.floor(i / 4) * 0.28, 0.152], cast: false });
  S.phones = S.emak.arms.map((a, i) => {
    const g = st.group(a.hand, [0, -0.04, 0.05]);
    st.box(0.13, 0.24, 0.025, '#1b1b1b', { parent: g, r: 0.015 });
    st.box(0.11, 0.21, 0.01, ORANGE, { parent: g, pos: [0, 0, 0.015], r: 0.005, emissive: ORANGE, emissiveIntensity: 1.2, cast: false });
    return g;
  });
  S.siu = st.textPlane('SIUUU!', 3.6, 1.2, { fg: GOLD, font: 250, weight: 900, pos: [LX, 3.3, LZ + 0.6] });
  S.combo = st.textPlane('', 1.7, 0.5, { bg: '#1b1b1b', fg: '#ffffff', font: 60, pos: [LX - 1.6, 2.4, LZ - 0.6] });

  // ================= broadcast graphics (camera space) =================
  const cam = (w, h, o) => { const m = st.textPlane('', w, h, { ...o, parent: st.camera }); m.material.depthTest = false; m.material.fog = false; m.renderOrder = 10; m.visible = false; return m; };
  S.title = cam(2.3, 1.3, { draw: titleCard, ppu: 460 });
  S.cardCR = cam(1.15, 1.6, { draw: playerCard, who: 'cr', n: 0, ppu: 420 });
  S.cardEM = cam(1.15, 1.6, { draw: playerCard, who: 'emak', n: 0, ppu: 420 });
  S.cdown = cam(1.2, 0.33, { draw: countdown, cd: '00:00:03', ppu: 420 });
  S.bug = cam(1.5, 0.3, { draw: scoreBug, ppu: 460 });
  S.end = cam(2.2, 1.25, { draw: endCard, ppu: 460 });
}

// place a camera-space plane by screen fraction: fx 0..1 (left->right), fy 0..1 (top->bottom); scale is relative to a fov-40 frame
function place(st, m, fx, fy, sc = 1, d = 5) {
  const tH = Math.tan((st.camera.fov * Math.PI) / 360), hh = d * tH, ww = hh * st.camera.aspect;
  m.position.set((fx * 2 - 1) * ww, (1 - fy * 2) * hh, -d);
  const k = tH / Math.tan((40 * Math.PI) / 360);
  m.scale.setScalar(Math.max(0.001, sc * k));
  m.visible = sc > 0.001;
}

export function update(st, t) {
  const B = (id) => st.B(id), Wd = (id, w, n) => st.wordT(id, w, n);
  const h1 = B('hook1'), h2 = B('hook2'), jm = B('jam'), sa = B('stats'), em = B('emak'), pp = B('peep'), sp = B('sprint'), so = B('stepover'),
    bl = B('beli'), ba = B('balas'), by = B('bayar'), hb = B('habis'), ec = B('emakco'), ak = B('akhir'), te = B('ternyata'), jr = B('jari');
  const pop = (t0, d = 0.3) => prog(t, t0, t0 + d, ease.out);
  const out = (t0, d = 0.3) => 1 - prog(t, t0, t0 + d);
  const popB = (t0, d = 0.35) => prog(t, t0, t0 + d, ease.back);

  // ---------------- key times ----------------
  const tLawan = Wd('hook2', 'lawan'), tIndo = Wd('hook2', 'indonesia');
  const tPeep = pp.s + 0.05, tRun = sp.s + 0.05;
  const tShot = Wd('beli', 'beli'), tHabis = Wd('habis', 'voucher');
  const tVar = ec.e - 2.4;
  const tAk = Wd('akhir', 'prime'), tSiu = Wd('akhir', 'emak');

  // ---------------- Ronaldo path ----------------
  const zKeys = [[0, 1], [tRun, 1], [so.s, -3.6], [so.e, -13.4], [tShot, -15.2], [by.s, -17.2], [by.at(0.45), -19.0]];
  let zR = 1;
  for (let i = 0; i < zKeys.length - 1; i++) { const [a, za] = zKeys[i], [b, zb] = zKeys[i + 1]; if (t >= a) zR = t >= b ? zb : lerp(za, zb, (t - a) / (b - a)); }
  if (t > by.at(0.45)) zR = -19.0;
  const dodge = Math.exp(-Math.pow((zR - LOAD_Z) / 1.4, 2)) * 1.4;
  const passErr = clamp01((ERR_Z + 0.4 - zR) / 1.6);
  const xR = dodge - Math.exp(-Math.pow((zR - ERR_Z) / 1.2, 2)) * 1.1 + 0 * passErr;
  const running = t > tRun && t < by.at(0.45);
  const ph = (1 - zR) * 2.3;
  const R = S.cr;
  R.root.position.set(xR, 0, zR);

  let rp;
  if (t < tPeep) {
    // standing / warm-up / stats
    const warm = t > jm.s && t < sa.s ? 1 : 0;
    const hk = Math.sin(t * 9);
    rp = warm ? { y: Math.abs(hk) * 0.06, legs: [[-1.2 * Math.max(0, hk), 1.4 * Math.max(0, hk)], [-1.2 * Math.max(0, -hk), 1.4 * Math.max(0, -hk)]], arms: [[0.8 * hk, -1.4, 0.15], [-0.8 * hk, -1.4, 0.15]] }
      : { arms: [[0.1, -0.2, 0.18], [0.1, -0.2, 0.18]], spread: 0.08, nod: t < h1.e ? -0.05 : 0, chest: -0.05 };
    if (t > sa.s && t < em.s) rp = { spread: 0.1, arms: [[-0.25, -2.1, 0.55], [-0.25, -2.1, 0.55]], chest: -0.08, nod: -0.05 }; // hands on hips
    R.root.rotation.y = t > jm.s && t < sa.s ? 0.4 : 0;
  } else if (t < tRun) {
    const tr = prog(t, tPeep, sp.s);
    R.root.rotation.y = lerp(0, Math.PI, tr);
    rp = { y: -0.08 * tr, lean: 0.35 * tr, legs: [[-0.5 * tr, 0.7 * tr], [0.3 * tr, 0.4 * tr]], arms: [[0.5 * tr, -1.3 * tr, 0.15], [-0.5 * tr, -1.3 * tr, 0.15]] };
  } else if (running) {
    R.root.rotation.y = Math.PI - (xR - (t > so.s ? xR : 0)) * 0;
    // step-over flourish around the error defender
    const tStep = Wd('stepover', 'step');
    const sv = prog(t, tStep - 0.15, tStep + 0.7, ease.linear);
    const svA = sv > 0 && sv < 1 ? Math.sin(sv * Math.PI * 2) : 0;
    rp = runPose(ph, 1, {});
    if (sv > 0 && sv < 1) { rp.legs[1] = [-0.7, 0.6, 0.9 * svA]; rp.legs[0][2] = -0.5 * svA; rp.lean = 0.15; }
    // shot
    if (t > tShot - 0.35 && t < tShot + 0.4) { const k = prog(t, tShot - 0.35, tShot + 0.05) - prog(t, tShot + 0.1, tShot + 0.4); rp.legs[1] = [lerp(0.8, -1.5, prog(t, tShot - 0.3, tShot + 0.05, ease.in)), 0.2]; rp.arms[0] = [-0.6, -0.4, 0.9]; }
    if (t > ba.s) { rp = runPose(ph, 0.8); }
  } else if (t < tHabis) {
    // at the phone, reaching for BAYAR
    R.root.rotation.y = Math.PI;
    const reach = prog(t, by.at(0.5), by.at(0.85));
    rp = { arms: [[0.1, -0.3, 0.15], [-1.4 * reach, -0.2, 0.15]], lean: 0.05, legs: [[0.05, 0.1], [-0.2 * reach, 0.2]] };
  } else if (t < te.s) {
    // shock: hands on head, slow motion turn to camera
    const sh = prog(t, tHabis, tHabis + 0.5, ease.out), slow = prog(t, tHabis + 0.4, ec.s, ease.linear);
    R.root.rotation.y = Math.PI + 0.25 * slow;
    rp = { arms: [[-2.7 * sh, -1.9 * sh, 0.55], [-2.7 * sh, -1.9 * sh, 0.55]], lean: -0.12 * sh, chest: -0.1 * sh, nod: -0.25 * sh, mouth: 1 + 3 * sh, y: -0.04 * sh };
  } else {
    // ternyata / jari: kneel, head down
    R.root.rotation.y = Math.PI;
    const kn = prog(t, te.s, te.at(0.4), ease.out);
    rp = { y: -0.47 * kn * R.s, legs: [[-0.1 * kn, 1.55 * kn], [-0.1 * kn, 1.55 * kn]], nod: 0.6 * kn, arms: [[0.15, -0.3, 0.12], [0.15, -0.3, 0.12]], chest: 0.25 * kn, mouth: 1 };
    const fUp = prog(t, Wd('jari', 'satu'), Wd('jari', 'satu') + 0.6, ease.back);
    if (fUp > 0) { rp.nod = lerp(0.6, -0.45, fUp); rp.chest = lerp(0.25, -0.1, fUp); }
  }
  pose(R, rp);

  // ---------------- ball ----------------
  let bx = xR, bz = zR - 0.85, byy = 0.32;
  if (t < tRun) { bx = 0.7; bz = 1.6; }
  else if (running && t < tShot) { bz = zR - 0.9 - 0.25 * Math.abs(Math.sin(ph * 0.5)); bx = xR + 0.05; }
  const shotP = prog(t, tShot, tShot + 0.45, ease.out);
  if (t >= tShot) { bx = lerp(xR, 0, shotP); bz = lerp(zR - 0.9, SCR_Z + 0.3, shotP); byy = lerp(0.32, 1.45, shotP) + Math.sin(shotP * Math.PI) * 1.2; }
  S.ball.position.set(bx, byy, bz);
  S.ballMesh.rotation.set(-zR * 2.2, 0, 0);
  S.ball.visible = t < tShot + 0.5;
  S.ballTag.quaternion.copy(st.camera.quaternion); S.ballTag.visible = t > sp.s;
  const fl = prog(t, tShot + 0.4, tShot + 0.9, ease.out);
  S.flash.visible = fl > 0 && fl < 1; S.flash.scale.set(0.5 + fl * 4, 1, 0.5 + fl * 4); S.flash.material.opacity = 0.8 * (1 - fl);

  // ---------------- obstacles ----------------
  S.loadRing.rotation.z = -t * 5;
  const lGone = prog(t, so.at(0.35), so.at(0.55));
  popScale(S.load, 1 - lGone);
  const tStep = Wd('stepover', 'step');
  const topple = prog(t, tStep + 0.5, tStep + 1.1, ease.gravity);
  S.errBody.rotation.z = topple * 1.45; S.errBody.position.x = topple * 0.9;
  S.err.visible = t < bl.e;

  // ---------------- phone screen ----------------
  const cdN = Math.max(0, Math.ceil(lerp(3, 0, prog(t, jm.at(0.1), tPeep, ease.linear)) - 1e-6));
  const cdTxt = '00:00:0' + cdN;
  let state = 0;
  if (t > tPeep) state = 1;
  if (t > tShot + 0.45) state = 2;
  if (t > by.s) state = 3;
  if (t > tHabis) state = 4;
  const pulse = state === 1 || state === 3 ? Math.round((0.5 + 0.5 * Math.sin(t * 8)) * 4) / 4 : 0;
  S.scr.setText('', { draw: phoneScreen, state, cd: t < tPeep ? cdTxt : 'SEDANG BERLANGSUNG', pulse, stock: t > tPeep ? clamp01(0.2 + (t - tPeep) / (tHabis - tPeep) * 0.8) : 0.2 });
  // jumbotron
  let jmode = 'live', jp = 0, jx = 0;
  if ((t > jm.s && t < sa.s) || (t > pp.s && t < sp.s)) jmode = 'count';
  if (t > tVar - 0.3 && t < ak.s) { jmode = 'var'; jp = Math.round(prog(t, tVar, tVar + 1.2, ease.linear) * 12) / 12; jx = t > tVar + 1.3 ? 1 : 0; }
  if (t > ak.s) jmode = 'score';
  S.jscr.setText('', { draw: jumbo, mode: jmode, cd: cdTxt, p: jp, x: jx });

  // ---------------- referee ----------------
  const RF = S.ref;
  RF.root.position.set(2.3, 0, 2.4); RF.root.rotation.y = -0.9;
  const blow = t > tPeep - 0.3 && t < sp.s + 0.2 ? 1 : 0;
  pose(RF, { arms: [[-0.4, -0.3, 0.1], [-1.2 * blow - 0.1, -2.2 * blow, 0.2]], nod: -0.05 * blow, chest: -0.05 });
  RF.root.visible = t < sp.s + 0.05;

  // ---------------- crowd (instanced) ----------------
  const cheer = (t > tRun && t < tShot + 1.5 ? 1 : 0) + (t > tShot && t < tShot + 1.5 ? 1 : 0);
  const m4 = new THREE.Matrix4();
  S.crowd.forEach((c, i) => {
    const j = cheer ? Math.max(0, Math.sin(t * 9 + c.ph)) * 0.25 * Math.min(2, cheer) : Math.max(0, Math.sin(t * 1.5 + c.ph)) * 0.02;
    m4.makeTranslation(c.p[0], c.p[1] + 0.27 + j, c.p[2]); S.crowdB.setMatrixAt(i, m4);
    m4.makeTranslation(c.p[0], c.p[1] + 0.68 + j, c.p[2]); S.crowdH.setMatrixAt(i, m4);
  });
  S.crowdB.instanceMatrix.needsUpdate = true; S.crowdH.instanceMatrix.needsUpdate = true;

  // ---------------- emak ----------------
  const E = S.emak;
  const swipe = t > ba.s - 0.1 && t < ba.e ? 1 : 0;
  const shop = t > ec.s && t < Wd('emakco', 'detik') + 0.6 ? 1 : 0;
  const fast = swipe || shop;
  const thumb = fast ? Math.sin(t * 55) * 0.35 : Math.sin(t * 6) * 0.06;
  const tStand = Wd('akhir', 'emak') - 1.1;
  if (t < tStand) {
    E.root.position.set(SEAT[0], 0.0, SEAT[2] + 0.15); E.root.rotation.y = 0;
    const hold = -1.65 + thumb;
    pose(E, { y: -0.36, legs: [[-1.45, 1.45], [-1.45, 1.45]], spread: 0.12, arms: [[-0.35, hold, 0.28], [-0.35, hold - thumb * 2, 0.28]], chest: fast ? 0.1 : -0.08, nod: 0.35 + (fast ? Math.sin(t * 30) * 0.04 : 0), look: t < h2.e ? Math.sin(t * 0.8) * 0.1 : 0, mouth: fast ? 1.8 : 1 });
  } else {
    // stand -> turn away -> jump-spin -> SIUUU landing
    const st1 = prog(t, tStand, tStand + 0.4), tj = tSiu + 0.15, jp2 = prog(t, tj, tj + 0.55, ease.linear), land = prog(t, tj + 0.5, tj + 0.75, ease.out);
    const fwd = prog(t, tStand + 0.2, tj, ease.inOut);
    E.root.position.set(SEAT[0], Math.sin(jp2 * Math.PI) * 1.1, lerp(SEAT[2] + 0.15, SEAT[2] + 2.2, fwd));
    const turnAway = prog(t, tStand + 0.4, tj - 0.05);
    E.root.rotation.y = lerp(0, Math.PI, turnAway) + jp2 * Math.PI;
    const sitY = lerp(-0.36, 0, st1);
    if (jp2 <= 0) pose(E, { y: sitY, legs: [[lerp(-1.45, 0, st1), lerp(1.45, 0, st1)], [lerp(-1.45, 0, st1), lerp(1.45, 0, st1)]], arms: [[-0.3, -1.2, 0.2], [-0.3, -1.2, 0.2]] });
    else if (land <= 0) pose(E, { legs: [[-0.5, 0.9], [-0.3, 0.8]], arms: [[0.3, -0.4, 0.6], [0.3, -0.4, 0.6]] });
    else pose(E, { y: -0.12 * land, spread: 0.3 * land, legs: [[-0.2, 0.3 * land], [-0.2, 0.3 * land]], arms: [[0.15, -0.1, 0.95 * land + 0.2], [0.15, -0.1, 0.95 * land + 0.2]], chest: -0.25 * land, nod: -0.3 * land, mouth: 3 });
  }
  S.phones.forEach((p) => { p.visible = t < tSiu + 0.1; });
  S.fan.rotation.z = t * 12;
  S.clock.setText('', { draw: clockFace, msg: t < pp.s ? '23:59' : '00:00' });
  if (t > em.s - 0.2 && t < em.e) S.clock.setText('', { draw: clockFace, msg: '23:00' });
  const siu = popB(tj(), 0.4);
  function tj() { return tSiu + 0.65; }
  popScale(S.siu, siu * out(te.s + 0.1, 0.2));
  if (S.siu.visible) S.siu.rotation.z = Math.sin(t * 7) * 0.05;
  popScale(S.combo, (swipe ? popB(ba.s, 0.3) : 0));
  if (swipe) S.combo.setText(`SWIPE x${Math.floor(prog(t, ba.s, ba.e, ease.linear) * 300)}`, { bg: RED, fg: '#ffffff', font: 64 });

  // products fly into the trolley
  const cartPos = new THREE.Vector3(); S.cart.updateMatrixWorld();
  S.items.forEach((it) => {
    const tw = Wd('emakco', it.w, it.w === 'skincare' ? (it.i === 2 ? 0 : 0) : 0) + (it.i === 2 ? 0.25 : 0);
    const p = prog(t, tw, tw + 0.55, ease.inOut);
    it.g.visible = t > tw && t < te.s;
    if (!it.g.visible) return;
    cartPos.set(...it.slot).applyMatrix4(S.cart.matrixWorld);
    const from = new THREE.Vector3(SEAT[0], 1.3, SEAT[2] + 0.7);
    it.g.position.lerpVectors(from, cartPos, p); it.g.position.y += Math.sin(p * Math.PI) * 1.6;
    it.g.rotation.set(p * 6, p * 4, 0);
    if (p >= 1) it.g.rotation.set(0, 0, 0);
    it.g.scale.setScalar(lerp(0.3, 1, Math.min(1, p * 2)));
  });

  // defenders lying around for "lima bek"
  const tLima = Wd('ternyata', 'lima');
  S.defs.forEach((d, i) => {
    const ts = tLima - 0.2 + i * 0.12, s = popB(ts, 0.35) * out(jr.at(0.7), 0.3);
    d.root.visible = s > 0.01 && t < jr.e;
    const a = -1.2 + i * 0.6;
    d.root.position.set(-2.8 + i * 1.4, 0.18, -16.6 - (i % 2) * 0.8);
    d.root.rotation.set(-Math.PI / 2, 0, i % 2 ? 0.5 : -0.5);
    d.root.scale.setScalar(Math.max(0.001, s));
    pose(d, { arms: [[0, 0, 1.2], [0, 0, 1.2]], spread: 0.3 });
  });
  S.stars.forEach((m, i) => {
    const d = S.defs[i % 5]; m.visible = d.root.visible; if (!m.visible) return;
    const a = t * 3 + i;
    m.position.set(d.root.position.x + Math.cos(a) * 0.35, 0.65 + (i > 4 ? 0.1 : 0), d.root.position.z + Math.sin(a) * 0.35 + 0.0);
    m.quaternion.copy(st.camera.quaternion);
  });
  const fUp = prog(t, Wd('jari', 'satu') - 0.1, Wd('jari', 'satu') + 0.6, ease.back);
  S.finger.visible = fUp > 0.01; S.finger.scale.set(1, Math.max(0.01, fUp), 1);

  // ---------------- camera ----------------
  const C = {
    CU: { pos: [0.45, 2.0, 4.6], look: [0, 1.85, 1], fov: 32 },
    CU2: { pos: [0.35, 2.0, 3.9], look: [0, 1.9, 1], fov: 30 },
    EMCU: { pos: [LX + 0.5, 1.55, SEAT[2] + 3.4], look: [LX, 1.15, SEAT[2]], fov: 36 },
    EMWIDE: { pos: [LX + 1.6, 2.6, SEAT[2] + 7.4], look: [LX + 0.4, 1.3, SEAT[2]], fov: 40 },
    WIDE: { pos: [9, 7.5, 17], look: [0, 3.2, -6], fov: 42 },
    STATS: { pos: [-1.3, 1.9, 6.6], look: [0.8, 1.6, 1], fov: 38 },
    EMSTAT: { pos: [LX - 1.0, 1.6, SEAT[2] + 4.6], look: [LX + 0.6, 1.1, SEAT[2]], fov: 38 },
    REF: { pos: [3.8, 1.9, 6.2], look: [1.4, 1.7, 1.8], fov: 38 },
    BAYAR: { pos: [1.8, 3.0, -8.6], look: [0, 4.8, -21.4], fov: 46 },
    SCREEN: { pos: [0.4, 6.2, -5.2], look: [0, 6.2, -21.4], fov: 44 },
    SHOCK: { pos: [0.5, 2.05, -21.0], look: [0, 1.95, -19.0], fov: 36 },
    SHOCK2: { pos: [0.4, 2.0, -20.6], look: [0, 1.98, -19.0], fov: 32 },
    SHOP: { pos: [LX - 2.6, 3.3, LZ + 7.6], look: [LX + 1.2, 1.0, LZ - 0.1], fov: 42 },
    VAR: { pos: [-3.4, 8.6, -5.4], look: [-9.5, 9.0, -24.6], fov: 40 },
    SCORE: { pos: [-3.8, 8.0, -7.2], look: [-9.5, 8.6, -24.6], fov: 44 },
    SIU: { pos: [LX + 0.3, 2.0, SEAT[2] + 7.6], look: [LX, 1.6, SEAT[2] + 1.8], fov: 42 },
    KNEEL: { pos: [4.2, 4.6, -10.6], look: [0, 0.9, -18.0], fov: 44 },
    FING: { pos: [5.8, 3.4, -12.6], look: [0, 2.6, -19.6], fov: 44 },
    FINAL: { pos: [10, 14, 6], look: [0, 3, -15], fov: 46 },
  };
  const k = (tt, s) => ({ t: tt, ...C[s] });
  const cut = (tt, s) => [k(tt - 0.001, s), k(tt, s)];
  const keys = [
    k(0, 'CU'), k(h1.e - 0.1, 'CU2'), k(tLawan - 0.06, 'CU2'), ...cut(tLawan - 0.05, 'EMCU'), k(h2.e, 'EMCU'),
    ...cut(jm.s, 'WIDE'), k(jm.e, 'WIDE'), ...cut(sa.s, 'STATS'), k(sa.e, 'STATS'), ...cut(em.s, 'EMSTAT'), k(em.e, 'EMSTAT'),
    ...cut(pp.s, 'REF'), k(pp.e, 'REF'),
  ];
  st.cam(t, keys);
  // follow cam during the run (broadcast tracking), with shake
  const followFrom = sp.s, followTo = ba.s;
  if (t >= followFrom && t < followTo) {
    const side = t < so.s ? 1 : -1;
    const camP = new THREE.Vector3(xR + 3.2 * side, 2.5, zR + 5.4), look = new THREE.Vector3(xR * 0.5, 1.3, zR - 4);
    if (t > tShot - 0.2) { camP.set(xR + 1.6, 2.2, zR + 3.6); look.set(0, 3.0, SCR_Z); }
    st.camera.position.copy(camP); st.camera.lookAt(look); st.camera.fov = t > tShot - 0.2 ? 48 : 52; st.camera.updateProjectionMatrix();
  }
  const keys2 = [k(ba.s, 'EMCU'), k(ba.e, 'EMCU')];
  if (t >= ba.s && t < by.s) st.cam(t, keys2);
  if (t >= by.s && t < hb.s) st.cam(t, [k(by.s, 'SCREEN'), k(by.at(0.4), 'BAYAR'), k(by.e, 'BAYAR')]);
  if (t >= hb.s && t < ec.s) st.cam(t, [k(hb.s, 'SCREEN'), k(tHabis + 0.55, 'SCREEN'), ...cut(tHabis + 0.56, 'SHOCK'), k(ec.s, 'SHOCK2')], ease.linear);
  if (t >= ec.s && t < ak.s) st.cam(t, [k(ec.s, 'SHOP'), k(tVar - 0.3, 'SHOP'), ...cut(tVar - 0.29, 'VAR'), k(ak.s, 'VAR')]);
  if (t >= ak.s && t < te.s) st.cam(t, [k(ak.s, 'SCORE'), k(tStand - 0.25, 'SCORE'), ...cut(tStand - 0.24, 'SIU'), k(te.s, 'SIU')]);
  if (t >= te.s) st.cam(t, [k(te.s, 'KNEEL'), k(jr.s, 'KNEEL'), k(Wd('jari', 'satu'), 'FING'), k(Wd('jari', 'diskon') + 0.2, 'FING'), k(jr.e, 'FINAL')]);
  // shake
  let shake = 0;
  if (t > sp.s && t < bl.e) shake = 0.05;
  if (t > tShot && t < tShot + 0.6) shake = 0.16 * (1 - prog(t, tShot, tShot + 0.6));
  if (t > ba.s && t < ba.e) shake = 0.05 + 0.08 * (1 - prog(t, ba.s, ba.s + 0.5));
  if (t > tHabis && t < tHabis + 0.4) shake = 0.12;
  if (t > tSiu + 0.85 && t < tSiu + 1.2) shake = 0.12;
  if (shake) { st.camera.position.x += Math.sin(t * 71) * shake; st.camera.position.y += Math.sin(t * 53 + 1) * shake * 0.7; }

  // ---------------- broadcast graphics ----------------
  const ti = popB(tIndo - 0.15, 0.4) * out(jm.at(0.35), 0.25);
  place(st, S.title, 0.5, 0.36, ti);
  if (S.title.visible) S.title.rotation.z = Math.sin(t * 2) * 0.01;
  const cdA = t < sa.s ? pop(jm.at(0.38)) : (t > pp.s && t < sp.s + 0.3 ? 1 : 0);
  place(st, S.cdown, 0.5, 0.25, cdA * 0.9);
  if (cdA > 0) S.cdown.setText('', { draw: countdown, cd: t > tPeep ? '00:00:00' : cdTxt });
  const nCR = t < Wd('stats', 'kecepatan') ? 0 : t < Wd('stats', 'stamina') ? 1 : t < Wd('stats', 'finishing') ? 2 : 3;
  place(st, S.cardCR, 0.73, 0.36, popB(sa.s + 0.05) * out(em.s - 0.05, 0.2));
  S.cardCR.setText('', { draw: playerCard, who: 'cr', n: nCR });
  place(st, S.cardEM, 0.74, 0.36, popB(Wd('emak', 'ibu') - 0.1) * out(pp.s - 0.05, 0.2));
  const nEM = t < Wd('emak', 'ibu') + 0.2 ? 0 : t < Wd('emak', 'keranjang') ? 2 : 3;
  S.cardEM.setText('', { draw: playerCard, who: 'emak', n: nEM });
  place(st, S.bug, 0.5, 0.2, pop(Wd('akhir', 'kalah') - 0.1) * out(jr.at(0.7), 0.2));
  place(st, S.end, 0.5, 0.36, popB(Wd('jari', 'diskon') + 0.3, 0.45));

  // ---------------- labels ----------------
  const L = (text, at, o) => st.label(text, at, o);
  // hook
  L('PRIME CR7', [0, 2.2, 1], { kind: 'red', dx: -200, dy: -260, a: pop(h1.s + 0.4) * out(h1.e - 0.1) });
  L('Bek terbaik dunia: takut', [0, 1.5, 1], { kind: 'white', dx: 170, dy: 360, a: pop(Wd('hook1', 'ketakutan')) * out(h1.e - 0.05) });
  L('2 HP siaga', [LX, 1.2, SEAT[2] + 0.5], { kind: 'yellow', dx: -150, dy: 240, a: pop(tLawan + 0.25) * out(tIndo - 0.2) });
  // jam
  L('CR7', [0, 2.3, 1], { kind: 'red', dx: -60, dy: -120, a: pop(jm.s + 0.3) * out(jm.e) });
  L('Tombol checkout', [0, 11.0, PHZ], { kind: 'yellow', dx: 100, dy: -60, a: pop(jm.at(0.4)) * out(jm.e) });
  // emak
  L('Keranjang: siap', [LX + 0.3, 1.3, SEAT[2] + 0.5], { kind: 'green', dx: 120, dy: 330, a: pop(Wd('emak', 'keranjang')) * out(em.e) });
  // peep
  L('PRIIIT!', [2.3, 2.0, 2.4], { kind: 'yellow', dx: -140, dy: -160, a: pop(tPeep) * out(pp.e) });
  // run
  if (t > sp.s && t < ba.s) {
    L('Tombol BELI', [bx, 0.6, bz], { kind: 'yellow', dx: -150, dy: -180, a: pop(Wd('sprint', 'tombol')) * out(so.s) });
    L('Loading...', [0, 2.6, LOAD_Z], { kind: 'white', dx: -120, dy: -120, a: pop(Wd('stepover', 'loading')) * out(Wd('stepover', 'melakukan')) });
    L('Step over!', [xR, 1.0, zR], { kind: 'green', dx: 160, dy: 120, a: pop(tStep) * out(bl.s) });
    L('Server error', [0, 3.0, ERR_Z], { kind: 'red', dx: -150, dy: -140, a: pop(Wd('stepover', 'server')) * out(bl.s) });
    L('BELI ✓', [0, 1.6, SCR_Z], { kind: 'green', dx: 120, dy: -280, a: pop(tShot + 0.45) });
  }
  // counter attack
  if (t > ba.s && t < by.s) {
    const a = out(by.s - 0.05);
    L('SERANGAN BALASAN!', [LX, 1.3, SEAT[2] + 0.4], { kind: 'red', dx: 0, dy: -560, leader: false, a: pop(Wd('balas', 'serangan')) * a });
    L('Jari kecepatan 999', [LX + 0.3, 1.05, SEAT[2] + 0.6], { kind: 'yellow', dx: 170, dy: 300, a: pop(ba.at(0.3)) * a });
    // speed lines around the phones
    for (let i = 0; i < 6; i++) {
      const an = i * 1.05 + t * 3, r0 = 0.25, r1 = 0.55 + 0.1 * Math.sin(t * 20 + i);
      const c = [LX, 1.1, SEAT[2] + 0.75];
      st.line([[c[0] + Math.cos(an) * r0, c[1] + Math.sin(an) * r0, c[2]], [c[0] + Math.cos(an) * r1, c[1] + Math.sin(an) * r1, c[2]]], { color: '#ffffff', width: 6, a: 0.85 * a });
    }
  }
  // payment
  if (t > by.s && t < ec.s) {
    L('Halaman pembayaran', [0, 9.0, SCR_Z], { kind: 'white', dx: -60, dy: -100, a: pop(Wd('bayar', 'pembayaran')) * out(hb.s) });
    L('Satu langkah lagi', [0, 1.5, SCR_Z], { kind: 'yellow', dx: 170, dy: -60, a: pop(Wd('bayar', 'satu')) * out(hb.s) });
    L('VOUCHER HABIS', [0, 8.0, SCR_Z], { kind: 'red', dx: 0, dy: -40, leader: false, a: pop(tHabis + 0.05) * out(tHabis + 0.55, 0.05) });
    L('Mode syok: slow-mo', [0, 2.3, -19], { kind: 'white', dx: 0, dy: 330, leader: false, a: pop(tHabis + 0.8) * out(ec.s) });
  }
  // emak checkout
  if (t > ec.s && t < tVar) {
    const a = out(tVar - 0.35, 0.05);
    S.items.forEach((it) => {
      if (it.i === 2) return;
      const tw = Wd('emakco', it.w);
      const name = it.w === 'rice' ? 'Rice cooker ✓' : it.w === 'skincare' ? '2 Skincare ✓' : 'Blender ✓';
      L(name, [LX + 1.9, 1.5, LZ + 1.3], { kind: 'green', dx: [-40, -200, 0, 170][it.i], dy: [-470, -340, 0, -230][it.i], leader: false, a: pop(tw + 0.5) * a });
    });
    L('0,3 DETIK', [LX, 2.5, SEAT[2]], { kind: 'red', dx: -40, dy: -260, leader: false, a: pop(Wd('emakco', 'detik') - 0.2) * a });
  }
  if (t > tVar && t < ak.s) L('Dicek VAR...', [-9.5, 6.8, -24.6], { kind: 'yellow', dx: 60, dy: 360, a: pop(tVar + 0.1) * out(ak.s - 0.05) });
  // end
  if (t > ak.s && t < te.s) {
    L('Peluit panjang!', [-9.5, 7.0, -24.6], { kind: 'white', dx: 40, dy: 330, a: pop(ak.s + 0.1) * out(tStand - 0.3) });
    L('SIUUU!', [LX, 2.0, SEAT[2] + 2.2], { kind: 'green', dx: 160, dy: 260, a: pop(tSiu + 0.9) * out(te.s) });
  }
  if (t > te.s) {
    L('5 bek: lewat ✓', [0, 0.4, -17.6], { kind: 'green', dx: -150, dy: 260, a: pop(tLima + 0.3) * out(Wd('jari', 'satu')) });
    L('1 jari emak: ✗', [0.2, 4.6, -20.6], { kind: 'red', dx: -40, dy: -170, a: pop(Wd('jari', 'jari') + 0.1) * out(Wd('jari', 'diskon') + 0.3) });
  }
}

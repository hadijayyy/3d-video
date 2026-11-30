// Demo scene: "Kenapa bata disusun selang-seling" — stack bond fails, running bond + mortar + columns win.
// Pattern to copy: build() creates every object once; update(st, t) poses everything purely from t.
import { ease, prog, lerp, rng, clamp01 } from '/engine/stage.js';

const BW = 1.0, BH = 0.3, BD = 0.48, HJ = 0.06, PX = BW + HJ; // brick + head joint
const COLS = 6, ROWS = 15, Y0 = 0.15, DRY = 0.012, MORTAR = 0.05;
const HALF = COLS * PX / 2;                 // 3.18
const BRICK = ['#c4643f', '#b85a38', '#cf6f47', '#bb5f3c', '#c96a43'];
const S = {};                               // scene objects

export function build(st) {
  const R = rng(11);
  // world
  st.box(400, 0.1, 200, '#86bd6c', { pos: [0, -0.07, -110], cast: false, r: 0 });
  st.terrain(80, 14, { pos: [0, 0, -3], soil: 1.6, rock: 7 });
  st.backdrop({ z: -8, trees: 12, clouds: 6, seed: 5 });
  st.box(7.6, 0.3, 0.9, '#9fa3a8', { pos: [0, 0, 0], r: 0.03 }); // foundation (top at Y0)

  // Wall A — stack bond (every joint lines up). Two halves so the seam can fail.
  S.A = st.group(); S.AL = st.group(S.A, [0, Y0, -BD / 2]); S.AR = st.group(S.A, [0, Y0, -BD / 2]);
  S.aBricks = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const g = c < COLS / 2 ? S.AL : S.AR;
    const m = st.box(BW, BH, BD, BRICK[Math.floor(R() * BRICK.length)], { parent: g, r: 0.03 });
    const home = [(c - (COLS - 1) / 2) * PX, BH / 2 + r * (BH + DRY), BD / 2];
    S.aBricks.push({ m, home, k: r * COLS + c });
  }

  // Wall B — running bond (half-brick offset every other row) + mortar beds + head joints
  S.B = st.group(null, [0, Y0, -BD / 2]);
  S.bRows = [];
  for (let r = 0; r < ROWS; r++) {
    const row = { bricks: [], heads: [], bed: null };
    const xs = [];
    if (r % 2 === 0) for (let c = 0; c < COLS; c++) xs.push([(c - (COLS - 1) / 2) * PX, BW]);
    else {
      const hw = BW / 2 - HJ / 2;
      xs.push([-HALF + HJ / 2 + hw / 2, hw]);
      for (let c = 0; c < COLS - 1; c++) xs.push([(c - (COLS - 2) / 2) * PX, BW]);
      xs.push([HALF - HJ / 2 - hw / 2, hw]);
    }
    xs.forEach(([x, w], i) => {
      row.bricks.push({ m: st.box(w, BH, BD, BRICK[Math.floor(R() * BRICK.length)], { parent: S.B, r: 0.03 }), x });
      if (i) { // head joint between this brick and the previous one
        const hx = x - w / 2 - HJ / 2;
        row.heads.push({ m: st.box(HJ - 0.006, BH, BD - 0.06, '#bdb6a6', { parent: S.B, r: 0.01, cast: false }), x: hx });
      }
    });
    if (r) row.bed = st.box(COLS * PX - 0.04, 1, BD - 0.05, '#bdb6a6', { parent: S.B, r: 0, cast: false });
    S.bRows.push(row);
  }

  // Columns (kolom praktis) + ring beam
  S.cols = [-1, 1].map((sgn) => {
    const x = sgn * (HALF + 0.33);
    const g = st.group(null, [x, Y0, -BD / 2]);
    const bars = [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.17], [0.2, 0.17]].map(([bx, bz]) =>
      st.cyl(0.03, 0.03, 1, '#5b6773', { parent: g, pos: [bx, 0, bz], seg: 6, metalness: 0.3 }));
    const ties = [];
    for (let i = 0; i < 18; i++) {
      const tg = st.group(g, [0, 0.15 + i * 0.32, 0]);
      st.box(0.46, 0.03, 0.03, '#5b6773', { parent: tg, pos: [0, 0, -0.19], r: 0 });
      st.box(0.46, 0.03, 0.03, '#5b6773', { parent: tg, pos: [0, 0, 0.19], r: 0 });
      st.box(0.03, 0.03, 0.4, '#5b6773', { parent: tg, pos: [-0.22, 0, 0], r: 0 });
      st.box(0.03, 0.03, 0.4, '#5b6773', { parent: tg, pos: [0.22, 0, 0], r: 0 });
      ties.push(tg);
    }
    const conc = st.box(0.62, 1, 0.62, '#aeb2b7', { parent: g, r: 0.02, opacity: 0.999, unique: true });
    return { g, bars, ties, conc };
  });
  S.beam = st.box(2 * HALF + 1.3, 0.34, 0.62, '#aeb2b7', { r: 0.02 });
}

const wallHeight = (m) => S.bRows.length * (BH + DRY) + m.reduce((a, b) => a + b, 0) * MORTAR;

export function update(st, t) {
  const b = (id) => st.B(id);
  const T = b('tumpuk'), BL = b('belah'), SL = b('selang'), SB = b('sebar'), GS = b('geser'), AD = b('adukan'),
    KO = b('kolom'), HS = b('hasil');

  // ---------- camera ----------
  st.cam(t, [
    { t: 0, pos: [10, 8, 21], look: [0, 1.4, 0], fov: 38 },
    { t: T.e, pos: [8.5, 5, 19.5], look: [0, 1.2, 0] },
    { t: BL.at(0.35), pos: [10.5, 5.2, 15], look: [0.4, 1.1, -1] },
    { t: SL.at(0.15), pos: [7.5, 4.6, 19.5], look: [0, 1.2, 0] },
    { t: SB.e, pos: [6, 4.4, 19], look: [0.3, 1.2, 0] },
    { t: GS.at(0.3), pos: [5.2, 6.4, 7.2], look: [2.3, 3.5, 0], fov: 34 },
    { t: AD.at(0.2), pos: [5.0, 6.2, 7.6], look: [2.2, 3.4, 0], fov: 34 },
    { t: AD.e, pos: [6, 5.4, 12], look: [1.2, 2.1, 0], fov: 36 },
    { t: KO.at(0.2), pos: [8.5, 5.2, 19], look: [0, 1.5, 0], fov: 38 },
    { t: HS.at(0.1), pos: [8.5, 5.2, 19], look: [0, 1.5, 0] },
    { t: HS.e, pos: [-7.5, 4.2, 18.5], look: [0, 1.4, 0], fov: 40 },
  ]);

  // ---------- wall A: drop in, then split ----------
  const showA = t < SL.s;
  st.show(S.A, showA);
  if (showA) {
    const N = S.aBricks.length;
    for (const k of S.aBricks) {
      const ts = T.s + (k.k / N) * 0.72 * T.d, p = prog(t, ts, ts + 0.28, ease.out);
      k.m.visible = t >= ts;
      k.m.position.set(k.home[0], k.home[1] + (1 - p) * 2.2, k.home[2]);
    }
    // push hits the right half -> it topples backwards, the seam lets go
    const fall = prog(t, BL.at(0.55), BL.at(0.85), ease.gravity);
    const settle = Math.sin(prog(t, BL.at(0.85), BL.at(1), ease.linear) * Math.PI) * 0.06;
    S.AR.rotation.x = -fall * 1.45 + settle * (fall > 0.99 ? 1 : 0);
    S.AL.rotation.x = -Math.sin(prog(t, BL.at(0.5), BL.at(0.8), ease.linear) * Math.PI) * 0.05;
    const top = ROWS * (BH + DRY) + Y0;
    const seam = st.B('belah').p(t, 0.02, 0.3), seamA = 1 - prog(t, BL.at(0.75), BL.at(0.85));
    if (t >= BL.s) {
      st.line([[0, Y0, 0.26], [0, top, 0.26]], { p: seam, a: seamA, dash: '18 12', width: 7 });
      st.label('Sambungan segaris', [0, top * 0.62, 0.26], { kind: 'red', dx: -150, dy: -260, a: prog(t, BL.at(0.08), BL.at(0.2), ease.out) * seamA });
      st.arrow([1.6, 3.0, 4.2], [1.6, 3.0, 0.35], { p: prog(t, BL.at(0.4), BL.at(0.55), ease.out), a: 1 - prog(t, BL.at(0.75), BL.at(0.85)) });
    }
  }

  // ---------- wall B: running bond drop-in, mortar grows ----------
  const showB = t >= SL.s;
  st.show(S.B, showB);
  const mort = S.bRows.map((_, r) => prog(t, AD.at(0.12 + 0.55 * r / ROWS), AD.at(0.27 + 0.55 * r / ROWS), ease.out));
  if (showB) {
    let y = 0, k = 0;
    const N = S.bRows.reduce((a, r) => a + r.bricks.length, 0);
    const wob = Math.sin(prog(t, SB.at(0.3), SB.at(0.7), ease.linear) * Math.PI * 2) * 0.012;
    S.B.rotation.x = -wob;
    S.bRows.forEach((row, r) => {
      if (row.bed) { // mortar bed under this row
        const h = DRY + MORTAR * mort[r];
        row.bed.visible = mort[r] > 0.001; row.bed.scale.y = h; row.bed.position.set(0, y + h / 2, BD / 2);
        y += h;
      }
      row.bricks.forEach((br, i) => {
        const ts = SL.s + (k++ / N) * 0.7 * SL.d, p = prog(t, ts, ts + 0.26, ease.out);
        br.m.visible = t >= ts;
        let x = br.x, dy = (1 - p) * 2.2, rz = 0;
        // the loose top-right brick slides off in 'geser', and is pushed back by mortar
        if (r === ROWS - 1 && i === row.bricks.length - 2) {
          const out = prog(t, GS.at(0.25), GS.at(0.6), ease.out) * (1 - prog(t, AD.at(0.0), AD.at(0.15)));
          x += out * 0.55; rz = -out * 0.12; dy += out * 0.04;
        }
        br.m.position.set(x, y + BH / 2 + dy, BD / 2); br.m.rotation.z = rz;
      });
      row.heads.forEach((h) => { h.m.visible = mort[r] > 0.001; h.m.scale.y = Math.max(0.001, mort[r]); h.m.position.set(h.x, y + BH / 2, BD / 2); });
      y += BH;
    });
    // staggered seam: the crack path now has to zig-zag
    const zzPts = [];
    for (let r = 0; r < ROWS; r++) {
      const yy = Y0 + r * (BH + DRY), x = r % 2 ? 0.53 : 0;
      zzPts.push([x, yy, 0.26], [x, yy + BH + DRY, 0.26]);
    }
    const zp = prog(t, SL.at(0.72), SL.at(0.95), ease.linear), za = 1 - prog(t, SB.at(0.05), SB.at(0.2));
    st.line(zzPts, { p: zp, a: zp > 0 ? za : 0, color: '#F5B82E', width: 8 });
    st.label('Geser ½ bata', [-HALF + 0.25, Y0 + 1 * (BH + DRY) + BH / 2, 0.26], { kind: 'yellow', dx: 60, dy: -200,
      a: prog(t, SL.at(0.75), SL.at(0.85), ease.out) * za });

    // spreading force
    if (t >= SB.s && t < GS.s) {
      const hit = [1.6, 3.0, 0.3];
      const fa = 1 - prog(t, SB.at(0.85), SB.at(0.98));
      st.arrow([1.6, 3.0, 4.2], [1.6, 3.0, 0.35], { p: prog(t, SB.at(0.05), SB.at(0.22), ease.out), a: fa });
      [[-1.6, 1.0], [-1.4, 4.2], [3.0, 0.6], [3.1, 4.4], [0.2, 0.4]].forEach(([x, yy], i) =>
        st.arrow(hit, [x, yy, 0.3], { color: '#F5B82E', width: 7, head: 26, p: prog(t, SB.at(0.3 + i * 0.05), SB.at(0.55 + i * 0.05), ease.out), a: fa }));
      st.label('Gaya menyebar', [1.6, 3.0, 0.3], { kind: 'yellow', dx: -40, dy: -360, a: prog(t, SB.at(0.35), SB.at(0.45), ease.out) * fa });
    }
    // twist + mortar labels (close-up)
    const wt = Y0 + wallHeight(mort);
    st.label('Tanpa perekat', [HALF - 1.2, wt - 0.1, 0.25], { kind: 'red', dx: -230, dy: 260,
      a: prog(t, GS.at(0.3), GS.at(0.4), ease.out) * (1 - prog(t, AD.at(0), AD.at(0.08))) });
    if (t >= GS.s && t < AD.s) st.arrow([HALF - 1.6, wt - 0.15, 0.3], [HALF + 0.2, wt - 0.15, 0.3], { p: prog(t, GS.at(0.2), GS.at(0.45), ease.out), a: 1 - prog(t, GS.at(0.85), GS.at(1)) });
    const mr = ROWS - 4, my = Y0 + mr * (BH + DRY) + mort.slice(0, mr + 1).reduce((a, v) => a + v, 0) * MORTAR - MORTAR * mort[mr] / 2;
    st.label('Adukan semen', [HALF - 2.2, my, 0.25], { kind: 'white', dx: -170, dy: -110, a: prog(t, AD.at(0.3), AD.at(0.4), ease.out) * (1 - prog(t, AD.at(0.92), AD.at(1))) });
  }

  // ---------- columns + ring beam ----------
  const hWall = wallHeight(mort);
  const rb = prog(t, KO.at(0.0), KO.at(0.35), ease.out), cc = prog(t, KO.at(0.35), KO.at(0.65), ease.inOut);
  S.cols.forEach((c) => {
    c.g.visible = t >= KO.s;
    c.bars.forEach((bar) => { const h = Math.max(0.001, (hWall + 0.25) * rb); bar.scale.y = h; bar.position.y = h / 2; });
    c.ties.forEach((tg, i) => { tg.visible = tg.position.y < (hWall + 0.1) * rb && tg.position.y < hWall; });
    const h = Math.max(0.001, hWall * cc);
    c.conc.visible = cc > 0.001; c.conc.scale.y = h; c.conc.position.y = h / 2;
  });
  const bm = prog(t, KO.at(0.68), KO.at(0.88), ease.back);
  S.beam.visible = t >= KO.at(0.68);
  S.beam.position.set(0, Y0 + hWall + 0.17 + (1 - clamp01(bm)) * 1.5, 0);
  S.beam.scale.set(lerp(0.2, 1, clamp01(bm)), 1, 1);
  if (t >= KO.s && t < HS.s) {
    const lo = 1 - prog(t, KO.at(0.94), KO.at(1));
    st.label('Kolom praktis', [-(HALF + 0.33), Y0 + hWall * 0.55, 0.31], { kind: 'yellow', dx: 80, dy: -330, a: prog(t, KO.at(0.42), KO.at(0.52), ease.out) * lo });
    st.label('Ring balok', [0.8, Y0 + hWall + 0.34, 0.31], { kind: 'white', dx: 80, dy: -120, a: prog(t, KO.at(0.82), KO.at(0.9), ease.out) * lo });
  }
  st.label('50+ tahun', [0, Y0 + hWall + 0.4, 0], { kind: 'green', dy: -150, a: prog(t, HS.at(0.55), HS.at(0.68), ease.out) });
}

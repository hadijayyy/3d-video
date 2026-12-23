// Shared timeline for "11 Pemain MU vs 1 Biji Sawit" (74.5 s): one source of truth for voice, subtitles, picture and sound.
// Units: seconds; world metres (pitch along x: the MU goal at x = −32, the seed's goal at x = +32).
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 74.5;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.30, cue: [0.00, 3.30], text: 'Bagaimana kalau 11 pemain Manchester United…' },
  { id: 'l2', t: 3.35, cue: [3.30, 5.70], text: 'harus melawan SATU BIJI SAWIT?' },
  { id: 'l3', t: 6.85, cue: [6.75, 9.60], text: 'Awalnya, MU sangat percaya diri.' },
  { id: 'l4', t: 9.65, cue: [9.60, 14.20], text: 'Bagaimana tidak? Mereka punya 11 pemain profesional.' },
  { id: 'l5', t: 14.25, cue: [14.20, 17.70], text: 'Lawannya? Bahkan tidak punya kaki.' },
  { id: 'l6', t: 17.85, cue: [17.80, 22.15], text: 'Peluit dibunyikan. MU langsung mendominasi pertandingan.' },
  { id: 'l7', t: 22.20, cue: [22.15, 24.50], text: '27 tembakan dilepaskan…' },
  { id: 'l8', t: 24.55, cue: [24.50, 27.20], text: 'tapi tidak satu pun berhasil menjadi gol.' },
  { id: 'l9', t: 27.25, cue: [27.20, 29.40], text: 'Para pemain mulai frustrasi.' },
  { id: 'l10', t: 29.85, cue: [29.80, 33.10], text: 'Sementara biji sawit itu… masih belum bergerak.' },
  { id: 'l11', t: 33.50, cue: [33.45, 37.85], text: 'Namun, pada menit-menit akhir… sesuatu yang tidak masuk akal terjadi.' },
  { id: 'l12', t: 38.20, cue: [38.15, 40.35], text: 'Biji sawit itu mulai menggelinding!' },
  { id: 'l13', t: 40.40, cue: [40.35, 43.75], text: 'Bek MU panik. Kiper maju.' },
  { id: 'l14', t: 43.80, cue: [43.75, 46.10], text: 'Semua pemain mencoba menghentikannya…' },
  { id: 'l15', t: 46.15, cue: [46.10, 50.25], text: 'Tapi biji sawit itu membentur kaki bek, memantul ke arah gawang, dan…' },
  { id: 'l16', t: 50.75, cue: [50.70, 54.50], text: 'GOOOOOOL!' },
  { id: 'l17', t: 54.85, cue: [54.80, 56.80], text: 'Pertandingan berakhir.' },
  { id: 'l18', t: 56.85, cue: [56.80, 61.20], text: 'Manchester United kalah 0–1 dari satu biji sawit.' },
  { id: 'l19', t: 61.25, cue: [61.20, 63.55], text: '11 pemain profesional…' },
  { id: 'l20', t: 63.60, cue: [63.55, 67.10], text: 'dikalahkan oleh benda yang bahkan tidak bisa merayakan kemenangan.' },
  { id: 'l21', t: 67.35, cue: [67.30, 71.40], text: 'Dan sejak hari itu, dunia sepak bola mengenal satu nama…' },
  { id: 'l22', t: 71.75, cue: [71.70, 73.90], text: 'THE PALM OIL GOAT.' },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'stadium', t0: 0 }, { id: 'lineup', t0: 1.75 }, { id: 'seed', t0: 3.25 },
  { id: 'warmup', t0: 6.75 }, { id: 'tactics', t0: 9.6 }, { id: 'idle', t0: 13.75 }, { id: 'coach', t0: 15.75 },
  { id: 'kickoff', t0: 17.75 }, { id: 'shoot', t0: 19.75 }, { id: 'barrage', t0: 22.15 }, { id: 'frustrate', t0: 27.2 }, { id: 'still', t0: 29.8 },
  { id: 'late', t0: 33.25 }, { id: 'roll', t0: 38.15 }, { id: 'panic', t0: 40.35 }, { id: 'converge', t0: 43.75 }, { id: 'contact', t0: 46.1 }, { id: 'slowmo', t0: 48.0 },
  { id: 'goal', t0: 50.6 }, { id: 'fulltime', t0: 54.75 }, { id: 'hero', t0: 61.2 }, { id: 'goat', t0: 67.25 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (Whisper word times in the comments)
export const T = {
  boom: 3.25, title: 3.30,                                 // l2 "satu biji sawit" @ 3.99
  vs: 11.45, easy: 14.30,                                  // l4 "11" @ 12.05; l5 "bahkan" @ 14.75
  whistle: 17.85, kick: 18.45,                             // l6 "peluit" @ 17.85
  shot1: 20.25, shot2: 21.25,                              // first strike (wide), second (post)
  barrage0: 22.35, barrage1: 25.85,                        // shots 3..27 (l7 "27 tembakan" @ 22.20)
  goals0: 26.10,                                           // l8 "gol" @ 26.09
  hush: 29.80,                                             // l10: music stops, slow push in
  late: 33.25, odd: 36.1,                                  // l11 "tidak masuk akal" @ 35.9
  rock: 38.70, roll: 39.15,                                // l12 "menggelinding" @ 39.14
  panic: 40.55, keeper: 42.10,                             // l13 "panik" @ 40.90, "kiper" @ 42.12
  sweep: 46.75, hit: 47.20, dive: 48.55, line: 50.35,      // l15 "membentur" @ 46.93, "memantul" @ 47.93, "gawang" @ 48.57
  roar: 50.60, score: 51.20,                               // l16 "GOOOL" @ 50.75
  ft: 54.85, board: 56.85, stats: 57.40,                   // l17, l18
  trophy: 63.60, motm: 63.65,                              // l20
  crown: 69.20, goat: 70.90, freeze: 73.60,                // l21 "dunia" @ 68.65; l22 @ 71.75
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
// shots counted so far (1 and 2 in the 'shoot' shot, then 3..27 through the barrage)
export const BARRAGE_N = 25;
export const shotTime = k => k === 0 ? T.shot1 : k === 1 ? T.shot2 : T.barrage0 + (k - 2) * (T.barrage1 - T.barrage0) / (BARRAGE_N - 1);
export const shotsAt = t => { let n = 0; for (let k = 0; k < 27; k++) if (t >= shotTime(k) + .35) n++; return n; };
// match clock (minutes) shown in the score bug
export const clockAt = t => t < T.kick ? 0 : t < T.late ? 1 + 87 * seg(t, T.kick, T.late) : 89 + 4 * seg(t, T.late, T.roar);
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  ...SHOTS.slice(1).map(s => ({ t: s.t0, type: 'cut', shot: s.id })),
  { t: T.boom, type: 'boom' }, { t: T.vs, type: 'label' }, { t: T.easy, type: 'label' },
  { t: T.whistle, type: 'whistle' }, { t: T.kick, type: 'kick' },
  ...Array.from({ length: 27 }, (_, k) => ({ t: shotTime(k), type: 'shot', k, post: k === 1 || k === 9 || k === 17 || k === 24 })),
  { t: T.goals0, type: 'label' }, { t: T.hush, type: 'hush' }, { t: T.late, type: 'late' }, { t: T.odd, type: 'odd' },
  { t: T.rock, type: 'rock' }, { t: T.roll, type: 'roll' }, { t: T.panic, type: 'panic' }, { t: T.keeper, type: 'keeper' },
  { t: T.sweep, type: 'sweep' }, { t: T.hit, type: 'hit' }, { t: T.dive, type: 'dive' }, { t: T.line, type: 'line' },
  { t: T.roar, type: 'roar' }, { t: T.score, type: 'score' }, { t: T.ft, type: 'ft' }, { t: T.board, type: 'label' }, { t: T.stats, type: 'label' },
  { t: T.trophy, type: 'trophy' }, { t: T.crown, type: 'crown' }, { t: T.goat, type: 'label' }, { t: T.freeze, type: 'freeze' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];
export { clamp, seg, ss, eio, eo };

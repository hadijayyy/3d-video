// Shared timeline for "Jalan Tol Feromon" (60 s): one source of truth for voice, subtitles, picture and sound.
// 120 bpm, beats on 0.25 + 0.5k; every shot cut sits on a beat. Units: seconds; world metres.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 60.0;
export const BEAT = 0.5, BEAT0 = 0.25;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.25, dur: 1.477, cue: [0.00, 2.31], text: 'Semut tidak punya peta.' },
  { id: 'l2', t: 2.36, dur: 2.471, cue: [2.31, 5.78], text: 'Tapi selalu menemukan jalan terpendek.' },
  { id: 'l3', t: 5.83, dur: 3.152, cue: [5.78, 9.56], text: 'Pagi hari, semut pengintai keluar dari sarang.' },
  { id: 'l4', t: 9.61, dur: 3.090, cue: [9.56, 13.28], text: 'Ia berjalan berkelok-kelok, mencari makanan.' },
  { id: 'l5', t: 13.33, dur: 2.743, cue: [13.28, 17.02], text: 'Akhirnya, ia menemukan remah gula!' },
  { id: 'l6', t: 17.07, dur: 2.905, cue: [17.02, 20.56], text: 'Saat pulang, ia meninggalkan jejak bau.' },
  { id: 'l7', t: 20.61, dur: 3.120, cue: [20.56, 24.31], text: 'Namanya feromon, jalan rahasia para semut.' },
  { id: 'l8', t: 24.36, dur: 2.810, cue: [24.31, 28.12], text: 'Antena semut lain bisa mencium jejak itu.' },
  { id: 'l9', t: 28.17, dur: 3.050, cue: [28.12, 31.80], text: 'Mereka mengikuti jejak, lalu menebalkannya.' },
  { id: 'l10', t: 31.85, dur: 3.545, cue: [31.80, 35.98], text: 'Ada dua jalur: satu panjang, satu pendek.' },
  { id: 'l11', t: 36.03, dur: 2.984, cue: [35.98, 39.59], text: 'Di jalur pendek, semut lebih cepat bolak-balik.' },
  { id: 'l12', t: 39.64, dur: 3.193, cue: [39.59, 43.78], text: 'Jejaknya makin tebal, jalur panjang memudar.' },
  { id: 'l13', t: 43.83, dur: 2.439, cue: [43.78, 46.85], text: 'Kini semua semut lewat jalur terpendek.' },
  { id: 'l14', t: 46.90, dur: 3.873, cue: [46.85, 51.35], text: 'Semut kuat mengangkat 10–50 kali berat tubuhnya.' },
  { id: 'l15', t: 51.40, dur: 2.983, cue: [51.35, 54.96], text: 'Remah besar? Digotong bersama.' },
  { id: 'l16', t: 55.01, dur: 3.027, cue: [54.96, 59.04], text: 'Tanpa peta, tetap menemukan jalan terpendek.' },
];
// shots (hard cuts on the beat)
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'scout', t0: 5.75 }, { id: 'phero', t0: 17.25 }, { id: 'antenna', t0: 24.25 }, { id: 'follow', t0: 27.75 },
  { id: 'paths', t0: 31.75 }, { id: 'column', t0: 43.75 }, { id: 'lift', t0: 46.75 }, { id: 'team', t0: 51.25 }, { id: 'end', t0: 54.75 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments on the words (Whisper word times in the comments)
export const T = {
  scoutOut: 7.50, found: 14.75, sparkle: 15.00,           // l3 "keluar" @ 7.69; l5 "remah gula" @ 15.07–15.53
  home: 17.25, homeArrive: 23.50, pheroLabel: 20.75,       // l6 "pulang" @ 17.49; l7 "feromon" @ 21.09
  sniff: 24.75, wisps: 25.25,                              // l8 "antena" @ 24.36, "mencium" @ 25.72
  lblLong: 33.50, lblShort: 34.75,                         // l10 "panjang" @ 33.59, "pendek" @ 34.83
  thick0: 36.25, thick1: 41.00, fade0: 40.75, fade1: 42.50, // l11 "bolak-balik" @ 38.23; l12 "tebal" @ 40.56, "memudar" @ 42.16
  allShort: 37.75,                                         // new ants only take the short path from here
  lift: 47.25, lbl1050: 47.90, lblBerat: 48.45,            // l14 "mengangkat" @ 47.54, "10" @ 47.94
  carry: 51.75,                                            // l15 "digotong" @ 52.12
  lblMap: 55.00, lblShortEnd: 56.50, resolve: 56.75,       // l16 "tanpa peta" @ 55.01, "terpendek" @ 57.37
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
// trail strengths (0..1): short thickens, long fades
export const shortW = t => .35 + .65 * eio(seg(t, T.thick0, T.thick1));
export const longW = t => 1 - ss(seg(t, T.fade0, T.fade1));
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  ...SHOTS.slice(1).map(s => ({ t: s.t0, type: 'cut', shot: s.id })),
  { t: T.scoutOut, type: 'scout_out' }, { t: T.found, type: 'found' }, { t: T.home, type: 'home' }, { t: T.pheroLabel, type: 'label' },
  { t: T.sniff, type: 'sniff' }, { t: T.lblLong, type: 'label' }, { t: T.lblShort, type: 'label' }, { t: T.thick0, type: 'thicken' },
  { t: T.fade0, type: 'fade' }, { t: T.lift, type: 'lift' }, { t: T.lbl1050, type: 'label' }, { t: T.carry, type: 'carry' },
  { t: T.lblMap, type: 'label' }, { t: T.lblShortEnd, type: 'label' }, { t: T.resolve, type: 'resolve' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];
export { clamp, seg, ss, eio, eo };

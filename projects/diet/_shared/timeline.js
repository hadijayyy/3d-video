// Shared timeline for "Fix Diet Mulai Besok": one source of truth for voice, subtitles, picture and sound.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 60.00;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'd1a', t: 0.30, cue: [0.10, 1.95], text: "“FIX! Besok gue diet!”" },
  { id: 'd1b', t: 1.95, cue: [1.95, 3.90], text: "“Gak ada lagi khilaf!”" },
  { id: 'd2a', t: 5.30, cue: [5.15, 7.45], text: "“Mulai besok hidup gue berubah.”" },
  { id: 'd2b', t: 7.95, cue: [7.80, 11.60], text: "“Makan teratur, hidup sehat, pokoknya disiplin!”" },
  { id: 'd3', t: 20.10, cue: [19.95, 22.90], text: "“Pagi ini adalah awal dari kehidupan baru!”" },
  { id: 'd4a', t: 32.80, cue: [32.65, 34.90], text: "“Eh… ini siapa yang beli?”" },
  { id: 'd4b', t: 35.35, cue: [35.20, 37.30], text: "“Sayang dong kalau gak dimakan.”" },
  { id: 'd4c', t: 38.00, cue: [37.85, 39.80], text: "“Kita hargai rezeki.”" },
  { id: 'd5a', t: 40.40, cue: [40.25, 42.10], text: "“Cuma satu kok…”" },
  { id: 'd5b', t: 42.55, cue: [42.20, 44.20], text: "“Eh, tambah satu lagi…”" },
  { id: 'd5c', t: 44.60, cue: [44.45, 46.35], text: "“Ya udah, sekalian!”" },
  { id: 'd6', t: 52.30, cue: [52.15, 54.90], text: "“Dietnya bukan batal… cuma diundur!”" },
  { id: 'd7a', t: 55.50, cue: [55.35, 56.80], text: "“PRANKKK!”" },
  { id: 'd7b', t: 56.85, cue: [56.80, 59.95], text: "“AWUR-AWUR EMPLOKK!”" },
];
export const EXTRA = [];
// shots (hard cuts)
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'kulkas', t0: 4.6 }, { id: 'tutup', t0: 7.7 }, { id: 'catatan', t0: 11.75 }, { id: 'alarm', t0: 16.5 }, { id: 'bangun', t0: 18.2 }, { id: 'hero', t0: 19.6 }, { id: 'timbang', t0: 23.2 },
  { id: 'masuk', t0: 26.1 }, { id: 'cahaya', t0: 27.9 }, { id: 'dgor', t0: 29.9 }, { id: 'dgep', t0: 30.75 }, { id: 'dmar', t0: 31.6 }, { id: 'siapa', t0: 32.45 }, { id: 'sayang', t0: 35 }, { id: 'rezeki', t0: 37.4 },
  { id: 'satu', t0: 39.9 }, { id: 'tambah', t0: 42.1 }, { id: 'sekalian', t0: 44.3 }, { id: 'm1', t0: 46.5 }, { id: 'm2', t0: 47.1 }, { id: 'm3', t0: 47.7 }, { id: 'm4', t0: 48.5 }, { id: 'm5', t0: 49.1 }, { id: 'm6', t0: 49.7 }, { id: 'm7', t0: 50.3 },
  { id: 'undur', t0: 51.4 }, { id: 'prank', t0: 55.3 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings)
export const T = { khilaf: 1.95, umpet: 3.30, berubah: 6.25, slam: 9.90, disiplin: 10.75, tempel: 12.05, brosur: 12.90, alarm: 16.75, bangun: 18.20, baru: 21.60, injak1: 23.90, injak2: 24.60, kabur: 25.00, beku: 27.05, kedip: 39.10, sekalian: 44.95, jempol: 53.60, prank: 55.50, awur: 56.85, emplok: 57.60 };
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  { t: 0.12, type: 'swoosh' }, { t: 0.45, type: 'sirine' }, { t: T.umpet + .5, type: 'umpet' }, { t: 4.65, type: 'buka' }, { t: T.slam, type: 'banting' }, { t: T.disiplin, type: 'jempol' }, { t: T.tempel, type: 'tempel' }, { t: T.brosur, type: 'jatuh' }, { t: T.brosur + .5, type: 'brosur' },
  { t: 16.5, type: 'ngorok' }, { t: T.alarm, type: 'alarm' }, { t: T.bangun, type: 'bangun' }, { t: 19.6, type: 'gorden' }, { t: T.injak1, type: 'injak' }, { t: T.injak2, type: 'injak' }, { t: T.kabur, type: 'kabur' },
  { t: 26.1, type: 'langkah' }, { t: T.beku, type: 'beku' }, { t: 27.9, type: 'surga' }, { t: 37.75, type: 'halo' }, { t: 41.8, type: 'gigit' }, { t: 44.05, type: 'gigit' }, { t: T.sekalian, type: 'peluk' }, { t: 46.5, type: 'pesta' }, { t: 51.4, type: 'henti' }, { t: T.jempol, type: 'jempol' },
  { t: T.prank, type: 'prank' }, { t: T.awur, type: 'awur' }, { t: T.emplok, type: 'emplok' },
  ...[...LINES, ...EXTRA].map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

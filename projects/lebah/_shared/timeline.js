// Shared timeline for "Perjalanan Satu Sendok Madu" (60 s): one source of truth for voice, subtitles, picture and sound.
// 120 bpm, beats on 0.25 + 0.5k; every shot cut sits on a beat. Units: seconds; world metres.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 61.0;
export const BEAT = 0.5, BEAT0 = 0.25;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.25, dur: 1.843, cue: [0.00, 2.70], text: 'Satu sendok teh madu ini…' },
  { id: 'l2', t: 2.75, dur: 2.724, cue: [2.70, 6.45], text: 'adalah kerja seumur hidup 12 lebah.' },
  { id: 'l3', t: 6.50, dur: 3.202, cue: [6.45, 10.28], text: 'Pagi hari, lebah pengintai pulang membawa kabar.' },
  { id: 'l4', t: 10.33, dur: 3.174, cue: [10.28, 14.08], text: 'Ia menari, bergoyang membentuk angka delapan.' },
  { id: 'l5', t: 14.13, dur: 3.350, cue: [14.08, 18.06], text: 'Sudut tariannya menunjukkan arah bunga dari matahari.' },
  { id: 'l6', t: 18.11, dur: 3.068, cue: [18.06, 22.10], text: 'Makin lama goyangnya, makin jauh bunganya.' },
  { id: 'l7', t: 22.15, dur: 2.645, cue: [22.10, 25.37], text: 'Lebah pekerja terbang mengikuti petunjuk itu.' },
  { id: 'l8', t: 25.42, dur: 4.065, cue: [25.37, 30.07], text: 'Sekali terbang, ia mampir ke 50–100 bunga.' },
  { id: 'l9', t: 30.12, dur: 2.755, cue: [30.07, 33.46], text: 'Sambil lewat, serbuk sari ikut terbawa.' },
  { id: 'l10', t: 33.51, dur: 2.035, cue: [33.46, 36.45], text: 'Bunga pun bisa menjadi buah.' },
  { id: 'l11', t: 36.50, dur: 3.034, cue: [36.45, 40.11], text: 'Di sarang, nektar dioper dari mulut ke mulut.' },
  { id: 'l12', t: 40.16, dur: 2.231, cue: [40.11, 42.97], text: 'Enzim dari lebah mengubah gulanya.' },
  { id: 'l13', t: 43.02, dur: 2.584, cue: [42.97, 46.18], text: 'Lalu ribuan sayap mengipas tanpa henti.' },
  { id: 'l14', t: 46.23, dur: 3.790, cue: [46.18, 50.90], text: 'Kadar air turun dari 70% jadi 18%.' },
  { id: 'l15', t: 50.95, dur: 3.972, cue: [50.90, 55.50], text: 'Sel segi enam ditutup lilin, madu awet bertahun-tahun.' },
  { id: 'l16', t: 55.55, dur: 4.445, cue: [55.50, 60.90], text: '12 lebah, 1 sendok. Nikmati pelan-pelan.' },
];
// shots (hard cuts on the beat): hook spoon · hive outside · comb (dance) · island wide (flight) · meadow · comb (nectar) · comb (fanning) · comb (caps) · spoon at sunset
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'hive', t0: 6.25 }, { id: 'dance', t0: 9.75 }, { id: 'flight', t0: 21.75 }, { id: 'meadow', t0: 25.25 },
  { id: 'nectar', t0: 36.25 }, { id: 'fan', t0: 42.75 }, { id: 'caps', t0: 50.75 }, { id: 'end', t0: 54.75 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments, placed on the words of the narration (word times from Whisper) and snapped to the beat grid where it reads
export const T = {
  drip: 0.75, bees: Array.from({ length: 12 }, (_, k) => 4.25 + k * 0.125),   // l2 "12" @ 4.43
  scoutIn: 6.50, scoutHome: 9.25,                                            // l3 "pulang" @ 8.32
  dance: 10.25, eight: 12.25,                                                 // l4 "angka delapan" @ 12.47
  sunLine: 14.25, runLine: 14.75, arc: 15.25, sunPulse: 16.50,                // l5 "sudut" @ 14.13, "matahari" @ 16.59
  longRun: 18.25, distLabel: 18.50,                                           // l6 "lama" @ 18.45, "jauh" @ 20.09
  swarm: 22.25,                                                               // l7 "terbang" @ 22.87
  count0: 25.50, count50: 27.40, count100: 28.40,                            // l8 "50" @ 27.40, "100" @ 28.36
  pollen: 30.75,                                                              // l9 "serbuk" @ 31.16
  fruit: 34.25,                                                               // l10 "buah" @ 34.97
  pass1: 37.25, pass2: 38.50, enzyme: 41.00,                                  // l11 "dioper" @ 37.40, "mulut" @ 38.60 / 39.12; l12 "mengubah" @ 41.20
  fan: 43.50, meter: 45.75, dry0: 47.25, dry1: 48.75,                         // l13 "sayap" @ 43.72; l14 "70" @ 47.35, "18" @ 48.63
  caps: 51.75, capsEnd: 53.25,                                                // l15 "ditutup lilin" @ 51.89–52.37
  lbl12: 55.50, lblSpoon: 56.75, resolve: 57.25,                              // l16 "12 lebah" @ 55.55, "1 sendok" @ 56.77
};
// 0 → 1 with a small overshoot (pop / bounce)
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
// flowers visited (0 → 100): 50 on the word "50", 100 on the word "100"
export function visits(t) {
  if (t < T.count0) return 0;
  if (t < T.count50) return 50 * eio(seg(t, T.count0, T.count50));
  return 50 + 50 * eio(seg(t, T.count50, T.count100));
}
// water content of the nectar in the fanned cells (percent)
export const waterPct = t => 70 - 52 * eio(seg(t, T.dry0, T.dry1));
// subtitle at t (null when none)
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// sound/cue events for the mixer
export const EVENTS = [
  ...SHOTS.slice(1).map(s => ({ t: s.t0, type: 'cut', shot: s.id })),
  { t: T.drip, type: 'drip' }, ...T.bees.map((t, k) => ({ t, type: 'bee_pop', k })),
  { t: T.scoutIn, type: 'fly_in' }, { t: T.scoutHome, type: 'land' },
  { t: T.dance, type: 'dance' }, { t: T.eight, type: 'eight' }, { t: T.sunLine, type: 'line' }, { t: T.runLine, type: 'line' }, { t: T.arc, type: 'arc' },
  { t: T.sunPulse, type: 'sun' }, { t: T.longRun, type: 'long_run' }, { t: T.distLabel, type: 'label' },
  { t: T.swarm, type: 'swarm' }, { t: T.count0, type: 'count' }, { t: T.pollen, type: 'pollen' }, { t: T.fruit, type: 'fruit' },
  { t: T.pass1, type: 'pass' }, { t: T.pass2, type: 'pass' }, { t: T.enzyme, type: 'enzyme' },
  { t: T.fan, type: 'fan' }, { t: T.meter, type: 'meter' }, { t: T.dry0, type: 'dry' },
  { t: T.caps, type: 'caps' }, { t: T.lbl12, type: 'label' }, { t: T.lblSpoon, type: 'label' }, { t: T.resolve, type: 'resolve' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];
export { clamp, seg, ss, eio, eo };

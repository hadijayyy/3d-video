// Shared timeline for "Stark Industries Setelah Tony Pergi, Ep 3: Avengers Tower Jadi Coworking Space" (62.4 s, parody): one
// source of truth for voice, subtitles, picture and sound. Sets live in one scene, 100 m apart along x
// (sky/rooftop 0, tower interior 200, villain desk 300). The last shot runs into the first frame so the film loops.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 62.4;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.40, cue: [0.00, 3.29], text: 'Iron Man ditolak masuk markasnya sendiri.' },
  { id: 'l2', t: 3.59, cue: [3.29, 6.75], text: 'Markas Avengers sekarang disewakan jadi kantor.' },
  { id: 'l3', t: 7.05, cue: [6.75, 11.31], text: 'Paket paling murah: meja, wifi, sama kopi sachet.' },
  { id: 'l4', t: 11.61, cue: [11.31, 15.59], text: 'Mau parkir jet? Harus paket paling mahal.' },
  { id: 'l5', t: 15.89, cue: [15.59, 20.00], text: 'Ruang rapat buat nyusun strategi lawan alien… sekarang disewa per jam.' },
  { id: 'l6', t: 20.30, cue: [20.00, 22.82], text: 'Lagi dipakai seminar cara cepat kaya.' },
  { id: 'l7', t: 23.12, cue: [22.82, 25.70], text: 'Lemari senjata sekarang buat nitip tas.' },
  { id: 'l8', t: 26.00, cue: [25.70, 29.59], text: 'Palu Thor? Jadi ganjel pintu.' },
  { id: 'l9', t: 29.89, cue: [29.59, 33.76], text: 'Alarm bahaya kota… dimatiin. Katanya berisik.' },
  { id: 'l10', t: 34.06, cue: [33.76, 36.18], text: 'Lalu robot raksasa nyerang kota.' },
  { id: 'l11', t: 36.48, cue: [36.18, 40.82], text: 'Ruang komandonya… udah dipesan orang. Lagi arisan.' },
  { id: 'l12', t: 41.12, cue: [40.82, 44.70], text: 'Mau naik paket biar bisa terbang? Bisa.' },
  { id: 'l13', t: 45.00, cue: [44.70, 48.80], text: 'Prosesnya… tiga sampai lima hari kerja.' },
  { id: 'l14', t: 49.10, cue: [48.80, 51.99], text: 'Untungnya, penjahatnya juga kerja di sini.' },
  { id: 'l15', t: 52.29, cue: [51.99, 56.10], text: 'Serangannya ketunda. Wifi-nya lemot.' },
  { id: 'l16', t: 56.40, cue: [56.10, 62.20], text: 'Episode 4: jet tempurnya dijual online. Follow biar nggak ketinggalan.' },
];
export const SHOTS = [
  { id: 'land', t0: 0 }, { id: 'tower', t0: 3.7 }, { id: 'lobby', t0: 6.8 }, { id: 'board', t0: 11.35 }, { id: 'meet', t0: 15.6 },
  { id: 'locker', t0: 22.85 }, { id: 'hammer', t0: 25.7 }, { id: 'alarm', t0: 29.6 }, { id: 'tv', t0: 33.55 }, { id: 'door', t0: 36.5 },
  { id: 'hangar', t0: 41.0 }, { id: 'villain', t0: 48.8 }, { id: 'laptop', t0: 52.0 }, { id: 'loop', t0: 56.1 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments
export const T = {
  land: .5, bonk: 1.0,                           // hook: touch down on the pad, walk into the turnstile, bonk
  hemat: 7.1, sultan: 12.45,                       // price board columns
  slide: 20.0,                                     // seminar slide flips to "CARA CEPAT KAYA"
  alarm: 29.75, alarmOff: 30.9,                    // alarm flashes, then the switch is taped off
  peek: 39.3,                                      // the camera reaches the glass: ibu-ibu arisan
  upgrade: 41.3, bisa: 43.4, proses: 45.5,         // hangar screen: upgrade? → BISA → "3–5 hari kerja"
  hush: 47.75, unhush: 48.75,                      // music dies, thrusters power down, one second of silence
  glance: 50.6, wifi: 54.1,                                      // the villain's wifi icon blinks out
  ep4: 56.4, follow: 59.6,
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// the hook's camera path is parameterised by "hook time"; the last shot plays the same path from LOOP_LEAD seconds
// before 0 so its final frame meets frame 0 exactly.
export const LOOP_LEAD = DUR - 56.1;   // 6.3 s
export const hookTime = t => t >= 56.1 ? t - DUR : t;   // −6.3 … 0 in the last shot, 0 … 3.6 in the hook
export const EVENTS = [
  { t: 0, type: 'jet' }, { t: T.land, type: 'land' }, { t: T.bonk, type: 'bonk' },
  { t: 3.7, type: 'whoosh' }, { t: T.hemat, type: 'pop' }, { t: T.sultan, type: 'kaching' }, { t: T.slide, type: 'click' },
  { t: 24.2, type: 'locker' }, { t: 26.2, type: 'creak' }, { t: T.alarm, type: 'alarm' }, { t: T.alarmOff, type: 'off' },
  { t: 33.55, type: 'news' }, { t: 37.4, type: 'knock' }, { t: T.peek, type: 'arisan' },
  { t: T.upgrade, type: 'beep' }, { t: T.bisa, type: 'beep' }, { t: T.proses, type: 'popup' }, { t: T.hush, type: 'powerdown' },
  { t: T.wifi, type: 'thud' }, { t: T.ep4, type: 'pop' }, { t: T.follow, type: 'pop' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

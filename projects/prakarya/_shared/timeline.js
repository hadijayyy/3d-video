// Shared timeline for "Mak Lembur Prakarya" (88 s skit): one source of truth for voice, subtitles, picture and sound.
// Sets 100 m apart along x: the family house 0, the shop street 100, the classroom 200, the grown-up's flat 300.
import { clamp, seg, ss } from '/core/lib.js';

export const DUR = 88.0;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', who: 'Anak', t: 0.50, cue: [0.30, 4.80], text: 'Mak, besok disuruh bawa rumah-rumahan dari stik eskrim.' },
  { id: 'l2', who: 'Mak', t: 5.30, cue: [5.10, 9.50], text: 'JAM BERAPA INI?! Kenapa baru bilang sekarang?!' },
  { id: 'l3', who: 'Anak', t: 9.60, cue: [9.50, 16.30], text: 'Lupa, Mak… Kata Bu Guru harus ada pagernya, jendelanya juga bisa dibuka.' },
  { id: 'l4', who: 'Mak', t: 19.00, cue: [18.90, 21.50], text: 'Koh, ada stik eskrim?' },
  { id: 'l5', who: 'Koh', t: 21.55, cue: [21.50, 23.90], text: 'Adanya es krimnya, Bu.' },
  { id: 'l6', who: 'Mak', t: 24.00, cue: [23.90, 26.50], text: 'Ya udah, 20.' },
  { id: 'l7', who: 'Mak', t: 27.60, cue: [27.40, 31.60], text: 'Habisin! Kita butuh 80 stik!' },
  { id: 'l8', who: 'Mak', t: 46.90, cue: [46.70, 49.00], text: 'Nak, gimana?' },
  { id: 'l9', who: 'Bu Guru', t: 56.00, cue: [55.80, 60.60], text: 'Wah, bagus banget. Ini bikin sendiri?' },
  { id: 'l10', who: 'Anak', t: 63.50, cue: [63.20, 65.50], text: '…Iya, Bu.' },
  { id: 'l11', who: 'Bu Guru', t: 65.65, cue: [65.50, 67.80], text: 'Nilainya 100.' },
  { id: 'l12', who: 'Anak', t: 71.30, cue: [71.10, 75.80], text: 'Pah, besok disuruh bawa rumah-rumahan dari stik eskrim.' },
  { id: 'l13', who: 'Papa', t: 77.00, cue: [76.80, 78.60], text: 'Mak…' },
  { id: 'l14', who: 'Mak', t: 78.70, cue: [78.60, 84.00], text: '“Ke sini. Lemnya masih Mak simpen.”' },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'jam', t0: 0 }, { id: 'pintu', t0: 1.3 }, { id: 'freeze', t0: 4.6 }, { id: 'zoom', t0: 5.1 }, { id: 'lupa', t0: 9.5 },
  { id: 'kunci', t0: 16.3 }, { id: 'warung', t0: 17.3 }, { id: 'koh', t0: 21.4 }, { id: 'mak20', t0: 23.9 },
  { id: 'dapur', t0: 26.6 }, { id: 'makan', t0: 31.6 },
  { id: 'ukur', t0: 35.0 }, { id: 'lem', t0: 37.2 }, { id: 'genteng', t0: 39.4 }, { id: 'tidur', t0: 41.6 },
  { id: 'jam3', t0: 45.8 }, { id: 'bangun', t0: 46.7 }, { id: 'reveal', t0: 49.7 },
  { id: 'kelas', t0: 55.6 }, { id: 'jendela', t0: 60.6 }, { id: 'jawab', t0: 63.2 }, { id: 'guru2', t0: 65.5 },
  { id: 'tahun', t0: 68.2 }, { id: 'cucu', t0: 71.1 }, { id: 'freeze2', t0: 75.8 }, { id: 'telpon', t0: 76.8 }, { id: 'nenek', t0: 78.5 },
  { id: 'cta', t0: 84.0 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments
export const T = {
  scratch: 4.62, hush: 4.62, unhush: 5.2,       // record scratch, Mak freezes, half a second of silence
  shout: 5.3, keys: 16.45, knock: 17.6, roll: 18.55, ching: 26.15,
  t0015: 26.8, dump: 27.0, freezeB: 33.15, ukur: 35.0, lem: 37.2, genteng: 39.4, tidur: 41.6, klien: 42.0,
  t0300: 45.9, hush2: 48.65, choir: 49.7, lab1: 50.3, lab2: 51.4, lab3: 52.5,
  peek: 61.2, thumb: 61.7, nilai: 66.9, tahun: 68.4, scratch2: 75.62, ring: 76.9, piano: 78.4, cut: 84.0, cta: 84.15,
};
// helpers
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// ice-cream sticks counted into the jar while the family eats (31.6–35.0): one every ~0.21 s, 80 in all (several hands)
export const STICK_T = Array.from({ length: 80 }, (_, k) => 31.75 + k * .041);
export const sticksAt = t => STICK_T.filter(s => s <= t).length;
// build stage of the popsicle-stick house: 0 nothing … 5 finished
export const stageAt = t => t < T.ukur ? 0 : t < T.lem ? 1 : t < T.genteng ? 2 : t < T.tidur ? 3 : t < T.t0300 ? 4 : 5;
export const EVENTS = [
  { t: T.scratch, type: 'scratch' }, { t: T.shout, type: 'zoomhit' }, { t: T.keys, type: 'keys' },
  ...[0, .3, .6].map(d => ({ t: T.knock + d, type: 'knock' })), { t: T.roll, type: 'roll' }, { t: T.ching, type: 'ching' },
  { t: T.t0015, type: 'tick' }, { t: T.dump, type: 'dump' }, ...STICK_T.filter((_, k) => k % 3 === 0).map(t => ({ t, type: 'stick' })), { t: T.freezeB, type: 'brainfreeze' },
  { t: T.ukur, type: 'whoosh' }, { t: T.lem, type: 'whoosh' }, { t: T.genteng, type: 'whoosh' }, { t: T.tidur, type: 'whoosh' },
  { t: T.lem + .5, type: 'squelch' }, { t: T.genteng + .4, type: 'cutter' }, { t: T.klien, type: 'pop' },
  { t: T.t0300, type: 'tick' }, { t: T.choir, type: 'choir' }, { t: T.lab1, type: 'pop' }, { t: T.lab2, type: 'pop' }, { t: T.lab3, type: 'pop' },
  { t: T.thumb, type: 'ding' }, { t: T.nilai, type: 'stamp' }, { t: T.tahun, type: 'whoosh' }, { t: T.scratch2, type: 'scratch' },
  { t: T.ring, type: 'dial' }, { t: T.piano, type: 'piano' }, { t: T.cut, type: 'cut2' }, { t: T.cta, type: 'pop' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

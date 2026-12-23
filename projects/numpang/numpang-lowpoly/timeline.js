// Shared timeline for "Numpang Dikit" (68.70 s): one source of truth for voice, subtitles, picture and sound.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 68.70;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.20, cue: [0.00, 3.20], text: "Tetangga Pak Darto mau hajatan, numpang terasnya dikit." },
  { id: 'l2', t: 3.05, cue: [3.20, 7.50], text: "Sejak itu, Pak Darto masuk rumah sendiri harus bawa… amplop." },
  { id: 'l3', t: 7.75, cue: [7.60, 10.70], text: "Masalahnya, gang ini punya hukum nggak tertulis." },
  { id: 'l4', t: 10.40, cue: [10.70, 13.80], text: "Tetangga hajatan, nggak boleh bilang… keberatan." },
  { id: 'l5', t: 14.05, cue: [13.90, 16.54], text: "Hari pertama, numpang naruh kursi." },
  { id: 'l6', t: 16.70, cue: [16.54, 19.42], text: "Hari kedua, kursinya numpang pakai tenda." },
  { id: 'l7', t: 19.55, cue: [19.42, 22.75], text: "Hari ketiga, pelaminannya masuk ruang tamu." },
  { id: 'l8', t: 23.05, cue: [22.90, 25.15], text: "Kulkasnya penuh es buah." },
  { id: 'l9', t: 25.30, cue: [25.15, 27.70], text: "Antrean toiletnya empat puluh tujuh orang." },
  { id: 'l10', t: 29.35, cue: [29.20, 32.40], text: "Pak Darto pulang kerja, dicegat penerima tamu." },
  { id: 'l11', t: 32.45, cue: [32.40, 36.20], text: "“Maaf Pak, dari pihak cowok atau cewek?”" },
  { id: 'l12', t: 36.25, cue: [36.20, 39.50], text: "Dia jawab: “Dari pihak… pemilik rumah.”" },
  { id: 'l13', t: 42.90, cue: [42.75, 46.10], text: "Pak Darto naik ke pelaminan, siap bilang keberatan." },
  { id: 'l14', t: 46.30, cue: [46.20, 49.75], text: "Musik berhenti. Pengantinnya cuma bisik:" },
  { id: 'l15', t: 49.80, cue: [49.75, 52.85], text: "“Pak, fotonya dua jari ya.”" },
  { id: 'l16', t: 54.80, cue: [54.65, 58.70], text: "Besoknya tenda dibongkar. Bukan karena ditegur." },
  { id: 'l17', t: 58.75, cue: [58.70, 60.95], text: "Tapi karena prasmanannya abis." },
  { id: 'l18', t: 61.15, cue: [61.00, 62.85], text: "Terus tetangganya dateng." },
  { id: 'l19', t: 62.90, cue: [62.85, 67.80], text: "“Pak, minggu depan khitanan. Numpang… dikit.”" },
];
// the held-back last words, spoken after a beat (their text is already in the subtitle above)
export const EXTRA = [{ id: 'l2b', t: 6.62 }, { id: 'l4b', t: 12.72 }, { id: 'l12b', t: 37.15 }, { id: 'l19b', t: 66.45 }];
// shots (hard cuts)
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'pintu', t0: 3.0 }, { id: 'aturan', t0: 7.5 }, { id: 'hari1', t0: 13.85 }, { id: 'hari2', t0: 16.5 }, { id: 'hari3', t0: 19.35 }, { id: 'ruang', t0: 20.95 },
  { id: 'kulkas', t0: 22.85 }, { id: 'antre', t0: 25.15 }, { id: 'ekor', t0: 27.2 }, { id: 'datang', t0: 29.2 }, { id: 'tamu', t0: 32.35 }, { id: 'jawab', t0: 35.75 }, { id: 'buku', t0: 39.95 },
  { id: 'naik', t0: 42.75 }, { id: 'bisik', t0: 46.25 }, { id: 'foto', t0: 52.90 }, { id: 'bongkar', t0: 54.65 }, { id: 'prasman', t0: 58.60 }, { id: 'sore', t0: 60.95 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings)
export const T = { dikit0: 2.35, amplop: 6.62, palu: 7.55, berat: 12.72, prewed: 21.75, cegat: 30.55, tamu: 32.45, jawab: 37.15, putus: 46.25, bisik: 47.60, foto: 52.90, habis: 59.60, kursi: 64.50, dikit: 66.45 };
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  { t: 3.0, type: 'swoosh' }, { t: 6.2, type: 'zoom' }, { t: T.amplop + .5, type: 'cemplung' }, { t: T.palu, type: 'palu' }, { t: T.palu + .32, type: 'palu' }, { t: T.berat, type: 'tepis' },
  { t: 13.85, type: 'gong' }, { t: 16.5, type: 'gong' }, { t: 19.35, type: 'gong' }, { t: 14.1, type: 'kursi' }, { t: 16.7, type: 'kain' }, { t: 19.6, type: 'langkah' }, { t: T.prewed, type: 'bingkai' },
  { t: 22.95, type: 'kulkas' }, { t: 27.2, type: 'swoosh' }, { t: 27.9, type: 'tiket' }, { t: 29.4, type: 'langkah' }, { t: T.cegat, type: 'cegat' }, { t: 40.0, type: 'kertas' },
  { t: 42.90, type: 'tangga' }, { t: T.putus, type: 'putus' }, { t: T.foto, type: 'jepret' }, { t: 54.80, type: 'kain' }, { t: 55.90, type: 'pipa' }, { t: T.habis, type: 'sendok' }, { t: 61.00, type: 'sapu' }, { t: T.kursi, type: 'jinjit' }, { t: 65.65, type: 'taruh' }, { t: T.dikit, type: 'zoom' },
  ...[...LINES, ...EXTRA].map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

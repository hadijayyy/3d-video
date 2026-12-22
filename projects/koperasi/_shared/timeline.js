// Shared timeline for "Kalau Jensen Huang Jadi Ketua Koperasi Desa" (90.6 s): one source of truth for voice, subtitles, picture and sound.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 90.6;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.30, cue: [0.00, 2.54], text: "Jensen Huang jadi ketua koperasi desa?" },
  { id: 'l2', t: 2.70, cue: [2.54, 6.05], text: "Petani beli pupuk, pulangnya malah ditawarin GPU." },
  { id: 'l3', t: 7.00, cue: [6.80, 10.86], text: "Biasanya koperasi cuma jual beras, minyak goreng, sama pupuk." },
  { id: 'l4', t: 10.95, cue: [10.86, 14.48], text: "Begitu dia yang mimpin… mau beli beras, harus login dulu." },
  { id: 'l5', t: 16.20, cue: [16.00, 21.20], text: "Mau beli pupuk? Sabar, sistemnya lagi training AI." },
  { id: 'l6', t: 21.40, cue: [21.20, 23.90], text: "Suatu hari, seorang petani datang." },
  { id: 'l7', t: 24.00, cue: [23.90, 26.00], text: "“Pak, pupuk urea ada?”" },
  { id: 'l8', t: 26.10, cue: [26.00, 31.35], text: "“Siap! Tapi pertama, kita optimalkan dulu ekosistem pertanian Anda.”" },
  { id: 'l9', t: 31.45, cue: [31.35, 34.93], text: "“Pak… saya mau nanam padi, bukan bikin startup!”" },
  { id: 'l10', t: 36.50, cue: [36.30, 41.13], text: "Tapi dipikir-pikir, dia ada benernya. Dia nggak cuma jualan chip." },
  { id: 'l11', t: 41.20, cue: [41.13, 46.61], text: "Semua yang butuh chip, dia sambungin. Nah, koperasi juga bisa gitu." },
  { id: 'l12', t: 47.60, cue: [47.40, 50.60], text: "Harga pupuk dipajang, jadi nggak ada harga temen." },
  { id: 'l13', t: 50.80, cue: [50.60, 54.40], text: "Panen dijual bareng, jadi tengkulak nggak bisa nawar seenaknya." },
  { id: 'l14', t: 54.60, cue: [54.40, 59.33], text: "Stok dicatat digital. Beras ilang sekarung, langsung ketahuan." },
  { id: 'l15', t: 59.50, cue: [59.33, 63.22], text: "Yang panik cuma satu orang: bendahara lama." },
  { id: 'l16', t: 63.90, cue: [63.70, 67.05], text: "Untungnya? Balik ke anggota." },
  { id: 'l17', t: 67.30, cue: [67.10, 71.92], text: "Akhirnya si petani pulang bawa pupuk. Sama satu GPU." },
  { id: 'l18', t: 72.10, cue: [71.92, 76.36], text: "Di rumah dia bingung, ini buat apa. Eh, panas." },
  { id: 'l19', t: 76.60, cue: [76.40, 79.00], text: "Ya udah… dipakai ngeringin gabah." },
  { id: 'l20', t: 79.40, cue: [79.20, 82.26], text: "“Itu… malah efisien.”" },
  { id: 'l21', t: 82.50, cue: [82.30, 88.12], text: "Jadi, kalau Jensen Huang jadi ketua koperasi desa, lu berani jadi anggota pertamanya nggak?" },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'wajah', t0: 0 }, { id: 'papan', t0: 1.1 }, { id: 'karung', t0: 3.7 }, { id: 'toko', t0: 6.7 }, { id: 'ubah', t0: 10.7 }, { id: 'login', t0: 12.1 }, { id: 'latih', t0: 16.0 }, { id: 'datang', t0: 21.1 }, { id: 'tanya', t0: 23.7 }, { id: 'jensen', t0: 25.6 }, { id: 'bingung', t0: 30.8 }, { id: 'serius', t0: 36.1 }, { id: 'chip', t0: 39.0 }, { id: 'jalan', t0: 43.4 }, { id: 'harga', t0: 47.3 }, { id: 'panen', t0: 50.5 }, { id: 'stok', t0: 54.4 }, { id: 'bendahara', t0: 59.3 }, { id: 'untung', t0: 63.6 }, { id: 'pulang', t0: 67.0 }, { id: 'rumah', t0: 71.9 }, { id: 'gabah', t0: 76.4 }, { id: 'efisien', t0: 78.9 }, { id: 'warga', t0: 82.2 }
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings)
export const T = {
  glitch1: 2.35, gpu: 4.55, glitch2: 11.2, gagal: 12.95, kambing: 13.75, latih: 19.2,
  ureaq: 24.5, sure: 26.1, grafik: 28.3, putus: 33.11, chip: 40.4, nyala: 41.8, peta: 43.6,
  pajang: 48.2, bareng: 51.3, tawar: 52.9, hilang: 57.0, bendahara: 61.42, untung: 65.1,
  gpu2: 69.62, panas: 75.1, gabah: 77.9, efisien: 79.9, beku: 87.4,
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  { t: 0.02, type: 'impact' }, { t: 1.1, type: 'swoosh' }, { t: T.glitch1, type: 'glitch' }, { t: 2.75, type: 'server' }, { t: 3.9, type: 'karung' }, { t: T.gpu, type: 'layar' },
  { t: 6.7, type: 'pintu' }, { t: T.glitch2, type: 'glitch' }, { t: 12.3, type: 'scan' }, { t: T.gagal, type: 'gagal' }, { t: T.kambing, type: 'embek' }, { t: 14.6, type: 'lolos' },
  { t: 16.0, type: 'server' }, { t: T.latih, type: 'loading' }, { t: 21.3, type: 'pintu' }, { t: 21.9, type: 'langkah' }, { t: 25.7, type: 'kursi' }, { t: T.grafik, type: 'layar' }, { t: T.putus, type: 'scratch' }, { t: 34.4, type: 'jangkrik' },
  { t: 36.1, type: 'impact2' }, { t: T.nyala, type: 'nyala' }, { t: T.peta, type: 'swoosh' }, { t: 44.0, type: 'pin' }, { t: 44.6, type: 'pin' }, { t: 45.2, type: 'pin' },
  { t: T.pajang, type: 'papan' }, { t: 50.5, type: 'truk' }, { t: T.bareng, type: 'karung' }, { t: T.tawar, type: 'gigit' }, { t: 54.6, type: 'ketik' }, { t: T.hilang, type: 'alarm' }, { t: T.bendahara, type: 'sorot' }, { t: 62.7, type: 'robek' },
  { t: T.untung, type: 'koin' }, { t: 67.2, type: 'langkah' }, { t: T.gpu2, type: 'ting' }, { t: 72.3, type: 'kipas' }, { t: T.panas, type: 'desis' }, { t: 76.4, type: 'kipas' }, { t: 77.2, type: 'ayam' }, { t: 80.9, type: 'catat' },
  { t: 82.2, type: 'swoosh' }, { t: T.beku, type: 'impact' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

// Shared timeline for "Klien Antre, Gak Ada yang Nawar" (personal branding): one source of truth for voice, subtitles, picture and sound.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 90.00;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'k1', t: 0.33, cue: [0.02, 3.00], text: "“Nggak usah diskon, Mas. Saya bayar penuh!”" },
  { id: 'n1a', t: 3.10, cue: [3.00, 5.55], text: "Klien antre, nggak ada yang nawar." },
  { id: 'n1b', t: 5.65, cue: [5.55, 8.22], text: "Padahal skill lu masih sama kayak dulu." },
  { id: 'n1c', t: 9.45, cue: [9.35, 11.85], text: "Dulu, chat yang masuk cuma satu." },
  { id: 'n1d', t: 12.00, cue: [11.90, 15.00], text: "Isinya: “Kak, bisa kurang nggak? Harga temen lah.”" },
  { id: 'n2a', t: 15.85, cue: [15.75, 17.55], text: "Kerjaan lu bagus." },
  { id: 'n2b', t: 17.65, cue: [17.55, 20.00], text: "Masalahnya, lu nggak kelihatan." },
  { id: 'n2c', t: 20.30, cue: [20.20, 23.20], text: "Ditanya bisa apa, jawabnya: “Bisa semua, Kak!”" },
  { id: 'n2d', t: 23.35, cue: [23.25, 25.10], text: "Ujungnya, nggak ada yang inget." },
  { id: 'n3a', t: 25.45, cue: [25.30, 28.70], text: "Personal branding itu bukan biar lu terkenal." },
  { id: 'n3b', t: 28.80, cue: [28.70, 32.35], text: "Tapi biar pas orang butuh, yang keinget nama lu." },
  { id: 'n3c', t: 32.50, cue: [32.35, 34.20], text: "Caranya cuma tiga." },
  { id: 'n4a', t: 34.30, cue: [34.20, 37.90], text: "Satu. Jelasin kerjaan lu dalam satu kalimat." },
  { id: 'n4b', t: 38.00, cue: [37.90, 40.80], text: "Jangan: “desainer, bisa semua”." },
  { id: 'n4c', t: 41.00, cue: [40.90, 44.60], text: "Ganti jadi: “gua bikin daftar menu buat warung makan”." },
  { id: 'n5a', t: 45.25, cue: [45.15, 48.80], text: "Jualan juga sama. Jangan cuma: “jual kue”." },
  { id: 'n5b', t: 48.90, cue: [48.80, 52.50], text: "Tapi: “kue ulang tahun, pesan pagi, sore jadi”." },
  { id: 'n6a', t: 53.00, cue: [52.90, 56.00], text: "Dua. Jangan cuma ngaku jago, tunjukin." },
  { id: 'n6b', t: 56.10, cue: [56.00, 57.80], text: "Posting tiga hal:" },
  { id: 'n6c', t: 57.85, cue: [57.80, 59.60], text: "masalah kliennya apa," },
  { id: 'n6d', t: 59.65, cue: [59.60, 61.60], text: "cara lu beresin," },
  { id: 'n6e', t: 61.70, cue: [61.60, 63.45], text: "dan hasilnya gimana." },
  { id: 'n7a', t: 64.10, cue: [64.00, 66.90], text: "Tiga. Ulang terus topik yang sama." },
  { id: 'n7b', t: 67.00, cue: [66.90, 69.90], text: "Seminggu sekali juga boleh, asal jangan hilang." },
  { id: 'n7c', t: 69.95, cue: [69.90, 72.00], text: "Pas lu udah bosen ngomonginnya," },
  { id: 'n7d', t: 72.05, cue: [72.00, 73.80], text: "orang lain baru mulai inget." },
  { id: 'n8a', t: 78.05, cue: [77.85, 81.45], text: "Simpan video ini, terus isi titik-titiknya:" },
  { id: 'n8b', t: 81.55, cue: [81.45, 83.95], text: "gua bantu siapa, biar dapet apa." },
  { id: 'k2', t: 84.45, cue: [84.25, 87.25], text: "“Nggak usah diskon, Mas. Saya bayar penuh!”", wav: 'k1' },
  { id: 'f1', t: 87.37, cue: [87.25, 89.95], text: "“Bro… harga temen ya?”" },
];
export const EXTRA = [{ id: 'beo', t: 73.30 }, { id: 'beo2', t: 74.75, wav: 'beo' }];
// shots (hard cuts)
export const SHOTS = [
  { id: 'h1', t0: 0 }, { id: 'h2', t0: 3.0 }, { id: 'h3', t0: 7.75 }, { id: 'rw', t0: 8.75 }, { id: 'd1', t0: 9.35 }, { id: 'd2', t0: 11.9 }, { id: 'm1', t0: 15.75 }, { id: 'm2', t0: 20.2 }, { id: 'm3', t0: 23.25 },
  { id: 'b1', t0: 25.3 }, { id: 'b2', t0: 28.7 }, { id: 'b3', t0: 32.4 }, { id: 's1', t0: 34.2 }, { id: 's2', t0: 37.9 }, { id: 's3', t0: 40.9 }, { id: 's5', t0: 45.15 }, { id: 'w1', t0: 52.9 }, { id: 'w2', t0: 55.95 },
  { id: 'w3', t0: 59.58 }, { id: 'w4', t0: 61.65 }, { id: 't1', t0: 64.0 }, { id: 't3', t0: 71.95 }, { id: 't4', t0: 75.85 }, { id: 'c1', t0: 77.85 }, { id: 'e1', t0: 84.23 }, { id: 'e2', t0: 87.25 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings); minggu = [time, week number]
export const T = { slam: 0.22, teks: 3.12, teks2: 3.72, teksOff: 7.75, rw: 8.75, buzz: 10.8, chat1: 12.02, chat2: 12.98, hilang: 18.05, bisa: 21.58, jemur: 23.6, kilat: [25.7, 26.05, 26.4, 26.85, 27.3], mikir: 29.1, siapa: 30.9, nol: 32.55, satu: 34.3, jatuh: 39.42, naik: 40.95, muncul1: 43.5, balik: 48.8, dua: 53.0, jago: 53.7, pos1: 57.15, pos2: 59.5, pos3: 61.7, muncul2: 62.35, tiga: 64.1, tigaOff: 66.9, bosen0: 69.9, bosen1: 70.7, minggu: [[64.0, 1], [66.0, 2], [67.1, 3], [68.0, 4], [68.9, 8], [69.8, 12]], beo: 73.3, beo2: 74.75, muncul3: 76.1, meterOff: 77.85, kartu: 77.9, isi1: 81.65, isi2: 82.65, slam2: 84.45, teman: 87.37, nengok: 88.5 };
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
const at = (type, ...ts) => ts.map(t => ({ t, type }));
export const EVENTS = [
  ...at('slam', T.slam, T.slam2), ...at('kamera', 3.0), ...at('kucing', 7.95), ...at('rewind', T.rw), ...at('buzz', T.buzz), ...at('chat', T.chat1, T.chat2), ...at('hilang', T.hilang), ...at('lewat', T.hilang + 1.2), ...at('jempol', T.bisa), ...at('jemur', T.jemur),
  ...at('kilat', ...T.kilat), ...at('mikir', T.mikir), ...at('siapa', T.siapa), ...at('nol', T.nol), ...at('tag', T.satu, T.dua, T.pos1, T.pos2, T.pos3, T.tiga), ...at('jatuh', T.jatuh + .32), ...at('naik', T.naik), ...at('muncul', T.muncul1, T.muncul2, T.muncul3),
  ...at('balik', T.balik), ...at('gambar', 59.80), ...at('minggu', ...T.minggu.slice(1).map(m => m[0])), ...at('bosen', T.bosen0), ...at('sorak', T.muncul3 + .45), ...at('kartu', T.kartu), ...at('nengok', T.nengok),
  ...[...LINES, ...EXTRA].map(L => ({ t: L.t, type: 'voice', id: L.wav || L.id })),
];

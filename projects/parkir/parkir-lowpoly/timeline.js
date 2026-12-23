// Shared timeline for "Tukang Parkir Gaib" (94.8 s): one source of truth for voice, subtitles, picture and sound.
// The last shot repeats the hook's camera, the key turns, the lights go out, the whistle blows: the film loops.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 94.8;
// t = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.35, cue: [0.00, 4.90], text: "Parkiran ini kosong. Nggak ada siapa-siapa… sampai motor lo nyala." },
  { id: 'l2', t: 6.10, cue: [5.77, 10.50], text: "Sains nyebut ini mustahil. Warga nyebutnya… dua ribu." },
  { id: 'l3', t: 10.80, cue: [10.50, 14.00], text: "Tiga peneliti dikirim buat nyari tau dia dateng dari mana." },
  { id: 'l4', t: 15.50, cue: [15.30, 20.76], text: "Malam pertama, mereka pasang dua belas kamera. Hasilnya, kucing." },
  { id: 'l5', t: 21.40, cue: [21.20, 26.55], text: "Malam kedua, ditambah sensor gerak. Hasilnya, kucing yang sama." },
  { id: 'l6', t: 27.10, cue: [26.90, 31.68], text: "Malam ketiga, satu motor dinyalain. Kamera mati dua detik." },
  { id: 'l7', t: 31.90, cue: [31.68, 34.86], text: "Pas nyala lagi… joknya udah ditutupin kardus." },
  { id: 'l8', t: 35.40, cue: [35.20, 40.16], text: "Kardusnya dibawa ke lab. Umurnya lebih tua dari minimarketnya." },
  { id: 'l9', t: 40.80, cue: [40.50, 44.75], text: "Tiga puluh satu saksi diperiksa. Semuanya pernah bayar." },
  { id: 'l10', t: 45.05, cue: [44.75, 47.00], text: "Nggak ada yang pernah lihat dia dateng." },
  { id: 'l11', t: 48.20, cue: [48.00, 53.10], text: "Satu peneliti nyoba kabur. Motornya didorong, mesinnya nggak dinyalain." },
  { id: 'l12', t: 53.30, cue: [53.10, 55.51], text: "Baru sepuluh meter… ada suara peluit." },
  { id: 'l13', t: 56.70, cue: [56.40, 60.72], text: "Mereka nanya kasir. “Mbak, tukang parkirnya di mana?”" },
  { id: 'l14', t: 61.20, cue: [61.00, 64.08], text: "“Di sini parkir gratis, Kak.”" },
  { id: 'l15', t: 65.30, cue: [65.10, 69.19], text: "Malam terakhir, mereka nyerah. Alat diberesin." },
  { id: 'l16', t: 69.40, cue: [69.19, 72.92], text: "Mobil dinyalain. Lampu mati satu-satu." },
  { id: 'l17', t: 73.10, cue: [72.92, 75.24], text: "Dari belakang, ada yang bisik:" },
  { id: 'l18', t: 75.50, cue: [75.35, 79.02], text: "“Terus, terus, kiri dikit, Bos.”" },
  { id: 'l19', t: 79.60, cue: [79.40, 83.68], text: "Penelitian ditutup. Bukan karena misterinya kepecahkan." },
  { id: 'l20', t: 83.90, cue: [83.68, 86.40], text: "Tapi karena mereka… nggak punya uang kecil." },
  { id: 'l21', t: 89.00, cue: [88.90, 93.55], text: "Paginya, parkiran itu kosong lagi. Nggak ada siapa-siapa…" },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'kunci', t0: 3.35 }, { id: 'peluit', t0: 4.9 }, { id: 'kabut', t0: 5.77 }, { id: 'tim', t0: 10.5 }, { id: 'map', t0: 12.6 },
  { id: 'grid', t0: 15.3 }, { id: 'malam1', t0: 18.6 }, { id: 'malam2', t0: 21.2 }, { id: 'malam3', t0: 26.9 }, { id: 'kardus', t0: 32.95 },
  { id: 'mikro', t0: 35.2 }, { id: 'umur', t0: 37.3 }, { id: 'saksi', t0: 40.5 }, { id: 'sketsa', t0: 45.0 }, { id: 'kabur', t0: 48.0 },
  { id: 'kasir', t0: 56.4 }, { id: 'datar', t0: 60.9 }, { id: 'beres', t0: 65.1 }, { id: 'lampu', t0: 69.2 }, { id: 'spion', t0: 72.9 }, { id: 'terus', t0: 75.35 },
  { id: 'kantong', t0: 79.4 }, { id: 'laporan', t0: 85.5 }, { id: 'pagi', t0: 88.9 }, { id: 'kunci2', t0: 92.6 }, { id: 'gelap', t0: 93.6 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings)
export const T = {
  key1: 4.1, priit1: 4.95, duaribu: 9.45,
  cat1: 19.75, cat2: 25.2, start3: 28.45, mati: 30.3, kardus: 32.95,
  zoom: 36.0, umur: 38.0, bayar: 42.85, kosong: 45.6,
  nyoba: 48.8, dorong: 50.1, meter: 53.6, priit2: 55.25,
  tanya: 58.3, gratis: 62.1, lewat: 62.6,
  beres: 67.4, mesin: 69.7, off1: 71.0, off2: 71.5, off3: 71.95, off4: 72.35, muncul: 74.35, terus: 75.35, kiri: 77.0,
  kecil: 85.3, cap: 85.95, key2: 93.15, gelap: 93.6, priit3: 93.85,
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  { t: T.key1, type: 'key' }, { t: T.priit1, type: 'priit' }, { t: T.duaribu, type: 'koin' }, { t: 10.6, type: 'pintu' }, { t: 12.9, type: 'thump' },
  { t: 15.3, type: 'cctv' }, { t: 18.6, type: 'cctv' }, { t: T.cat1, type: 'meong' }, { t: 21.2, type: 'cctv' }, { t: 23.4, type: 'sensor' }, { t: T.cat2, type: 'meong' },
  { t: 26.9, type: 'cctv' }, { t: T.start3, type: 'key' }, { t: T.mati, type: 'noise' }, { t: T.kardus, type: 'cctv' },
  { t: T.umur, type: 'ding' }, { t: T.bayar, type: 'angkat' }, { t: T.kosong, type: 'swoosh' }, { t: T.dorong, type: 'dorong' }, { t: T.priit2, type: 'priit' },
  { t: 56.4, type: 'pintutoko' }, { t: T.lewat, type: 'langkah' }, { t: T.beres, type: 'thump' }, { t: T.mesin, type: 'mobil' },
  { t: T.off1, type: 'lampu' }, { t: T.off2, type: 'lampu' }, { t: T.off3, type: 'lampu' }, { t: T.off4, type: 'lampu' }, { t: T.muncul, type: 'muncul' }, { t: T.terus, type: 'cut' },
  { t: 80.6, type: 'kantong' }, { t: 82.4, type: 'kantong' }, { t: 84.6, type: 'receh' }, { t: T.cap, type: 'stamp' }, { t: 88.9, type: 'burung' },
  { t: T.key2, type: 'key' }, { t: T.gelap, type: 'lampu' }, { t: T.priit3, type: 'priit' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

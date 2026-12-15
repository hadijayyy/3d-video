// Shared timeline for "Stark Industries Dipegang Danantara" (92 s, parody): one source of truth for voice, subtitles, picture and sound.
// Every set lives in the same scene, 100 m apart along x (office 0, street 100, lab 200, meeting 300, hotel 400, corridor 500, lobby 600, warehouse 700).
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 92.0;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.30, cue: [0.00, 2.25], text: 'Tony Stark udah meninggal.' },
  { id: 'l2', t: 2.15, cue: [2.25, 4.95], text: 'Dan Stark Industries… sekarang punya Danantara.' },
  { id: 'l3', t: 5.15, cue: [5.05, 7.00], text: 'Doom udah di depan pintu.' },
  { id: 'l4', t: 6.95, cue: [7.00, 9.60], text: 'Avengers butuh armor baru, cepet.' },
  { id: 'l5', t: 9.55, cue: [9.60, 13.45], text: 'Masalahnya, sekarang pengajuan armor harus lewat… nota dinas.' },
  { id: 'l6', t: 13.70, cue: [13.45, 16.55], text: 'Hari pertama, rapat koordinasi.' },
  { id: 'l7', t: 16.45, cue: [16.55, 20.30], text: 'Hari kedua, rapat lanjutan buat bahas hasil rapat koordinasi.' },
  { id: 'l8', t: 20.25, cue: [20.30, 24.45], text: 'Hari ketiga keluar keputusan: armor wajib lolos TKDN dulu.' },
  { id: 'l9', t: 24.70, cue: [24.45, 29.20], text: 'Arc reactor impor, jadi nggak boleh. Diganti genset.' },
  { id: 'l10', t: 29.10, cue: [29.20, 33.25], text: 'JARVIS juga dipensiunkan, diganti chatbot yang tiap ditanya cuma jawab:' },
  { id: 'l11', t: 33.10, cue: [33.25, 37.55], text: '“Mohon maaf, silakan hubungi call center kami.”' },
  { id: 'l12', t: 37.75, cue: [37.55, 42.50], text: 'Struktur organisasi juga berubah. Komisaris nambah tujuh orang.' },
  { id: 'l13', t: 42.45, cue: [42.50, 46.15], text: 'Nggak ada yang bisa terbang, tapi semuanya jago rapat di hotel.' },
  { id: 'l14', t: 46.40, cue: [46.15, 49.55], text: 'Doom makin dekat. Thor nanya:' },
  { id: 'l15', t: 49.45, cue: [49.55, 51.40], text: '“Armornya mana?”' },
  { id: 'l16', t: 51.30, cue: [51.40, 56.85], text: '“Masih nunggu tanda tangan. Bapaknya lagi dinas luar.”' },
  { id: 'l17', t: 57.55, cue: [57.20, 60.50], text: 'Akhirnya Doom dateng sendiri ke kantor pusat.' },
  { id: 'l18', t: 60.45, cue: [60.50, 64.10], text: 'Dia buka topeng… dan mukanya mirip banget Tony Stark.' },
  { id: 'l19', t: 64.15, cue: [64.10, 68.00], text: 'Semua orang kaget. Satpam lobi cuma bilang:' },
  { id: 'l20', t: 67.95, cue: [68.00, 70.80], text: '“Pak, tamu wajib tukar KTP.”' },
  { id: 'l21', t: 71.05, cue: [70.80, 75.25], text: 'Doom ngisi buku tamu, dapet nomor antrean 47.' },
  { id: 'l22', t: 75.20, cue: [75.25, 77.80], text: 'Tiga jam kemudian, dia pulang.' },
  { id: 'l23', t: 77.95, cue: [77.80, 85.15], text: 'Dunia selamat. Bukan karena Avengers. Tapi karena birokrasi.' },
  { id: 'l24', t: 85.55, cue: [85.15, 90.90], text: 'Dan armor baru itu? Sampai hari ini… masih nunggu tanda tangan.' },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'desk', t0: 0 }, { id: 'card', t0: 2.9 },
  { id: 'door', t0: 5.05 }, { id: 'lab', t0: 6.95 }, { id: 'nota', t0: 9.55 },
  { id: 'rapat1', t0: 13.45 }, { id: 'clock', t0: 16.35 }, { id: 'rapat2', t0: 17.45 }, { id: 'rapat3', t0: 20.3 },
  { id: 'reactor', t0: 24.45 }, { id: 'genset', t0: 27.9 }, { id: 'jarvis', t0: 29.2 },
  { id: 'org', t0: 37.55 }, { id: 'hotel', t0: 42.5 },
  { id: 'march', t0: 46.15 }, { id: 'thor', t0: 47.85 }, { id: 'staff', t0: 51.3 }, { id: 'dinas', t0: 54.55 }, { id: 'dazed', t0: 56.0 },
  { id: 'lobby', t0: 57.2 }, { id: 'unmask', t0: 60.45 }, { id: 'startle', t0: 64.1 }, { id: 'satpam', t0: 65.8 },
  { id: 'guest', t0: 70.8 }, { id: 'queue', t0: 73.3 }, { id: 'wait', t0: 75.2 }, { id: 'exit', t0: 77.8 }, { id: 'saved', t0: 80.6 },
  { id: 'gudang', t0: 85.15 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (Whisper word times in the comments)
export const T = {
  danantara: 3.77,                 // l2 "Danantara" @ 3.77
  scratch: 4.55, hush1: 5.05,      // record scratch, then half a second of nothing
  alarm: 7.0,                      // red alert in the lab
  nota: 12.05, stamp: 13.05,       // l5 "nota dinas" @ 12.05 → DISPOSISI stamp slams
  day1: 13.75, day2: 16.5, day3: 20.3, ff0: 16.45, ff1: 17.3,   // HARI 1/2/3; wall clock fast-forward
  tkdn: 22.0,                      // l8 "TKDN" @ 22.77
  impor: 25.5,  genset: 28.0,      // l9 "impor" @ ~25.9, "genset" @ 28.02
  pensiun: 29.75, chatbot: 31.0, ask: 31.25, reply: 32.85,      // l10 "chatbot" @ 31.04; l11 @ 33.10
  komisaris: 39.95, tujuh: 41.1,   // l12
  terbang: 43.0, hotel: 45.05,     // l13
  ask2: 49.45,                     // l15 Thor
  dinas: 55.08, fizzle: 56.45,     // l16 "dinas luar"; Thor's little lightning dies
  unmask0: 60.95, reveal: 62.75,   // slow-mo unmask; l18 "Tony Stark" @ 62.79
  jolt: 64.3, cut: 65.8, ktp: 69.5, // everyone jumps; hard cut to the guard (sting stops dead)
  pen: 71.3, ticket: 73.6,         // l21 "nomor" @ 73.09, "47" @ 73.73
  later: 75.3, leave: 77.0,        // "tiga jam kemudian"
  epic: 77.95, birokrasi: 82.5,    // l23 "birokrasi" @ 83.09
  gudang: 85.15, piano: 88.5, fade0: 89.2,                       // l24 "masih nunggu" @ 88.51
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// snack boxes on the meeting table: one lands every ~0.3 s from day 1 (they never leave)
export const SNACK_T = Array.from({ length: 30 }, (_, k) => k < 6 ? 14.2 + k * .35 : k < 16 ? 17.8 + (k - 6) * .26 : 20.6 + (k - 16) * .2);
export const snacksAt = t => SNACK_T.filter(s => t >= s).length;
// the generator coughs (times relative to T.genset)
export const COUGH = [.0, .55, .8, 1.5, 1.72, 2.6, 3.3, 3.45, 4.4, 5.6, 6.2, 7.9, 8.4];
// org-chart boxes: the seven new commissioners pop in one by one
export const KOM_T = Array.from({ length: 7 }, (_, k) => T.komisaris + .2 + k * .22);
export const EVENTS = [
  ...SHOTS.slice(1).map(s => ({ t: s.t0, type: 'cut', shot: s.id })),
  { t: T.scratch, type: 'scratch' }, { t: T.alarm, type: 'alarm' }, { t: T.stamp, type: 'stamp' },
  { t: T.ff0, type: 'ff' }, ...SNACK_T.map((t, k) => ({ t, type: 'snack', k })),
  { t: T.tkdn, type: 'tkdn' }, { t: T.impor, type: 'buzz' }, { t: T.genset, type: 'genset' },
  ...COUGH.map((d, k) => ({ t: T.genset + d, type: 'cough', k })),
  { t: T.pensiun, type: 'stamp2' }, { t: T.ask, type: 'ping' }, { t: T.reply, type: 'ping2' },
  { t: T.komisaris, type: 'org' }, ...KOM_T.map((t, k) => ({ t, type: 'pop', k })),
  { t: T.terbang, type: 'label' }, { t: T.fizzle, type: 'fizzle' },
  { t: T.unmask0, type: 'unmask' }, { t: T.reveal, type: 'reveal' }, { t: T.jolt, type: 'jolt' }, { t: T.cut, type: 'hardcut' },
  { t: T.pen, type: 'pen' }, { t: T.ticket, type: 'ticket' }, { t: T.later, type: 'later' }, { t: 78.3, type: 'revolve' },
  { t: T.epic, type: 'epic' }, { t: T.birokrasi, type: 'hit' }, { t: T.gudang, type: 'gudang' }, { t: T.piano, type: 'piano' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];
export { clamp, seg, ss, eio, eo };

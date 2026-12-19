// Shared timeline for "Avengers Open Recruitment" (129.8 s, parody): one source of truth for voice, subtitles, picture and
// sound. Sets live in one scene, spread along x (HRD office 0, test hall 40, interview room 80, presentation room 120, ops room
// 160, tower lobby 200, warkop 240). The last shot ends on the hook's desk, so the film loops.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 129.8;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.40, cue: [0.00, 4.96], text: "Doom udah dateng. Avengers kekurangan orang." },
  { id: 'l2', t: 5.26, cue: [4.96, 9.25], text: "Solusinya? Buka lowongan lewat HRD." },
  { id: 'l3', t: 9.55, cue: [9.25, 11.50], text: "Lowongan dibuka hari itu juga." },
  { id: 'l4', t: 11.80, cue: [11.50, 16.75], text: "Syaratnya: usia maksimal 25 tahun, pengalaman minimal 10 tahun," },
  { id: 'l5', t: 17.05, cue: [16.75, 21.24], text: "bisa kerja di bawah tekanan… termasuk tekanan dari kehancuran multiverse." },
  { id: 'l6', t: 21.54, cue: [21.24, 27.34], text: "Tahap pertama psikotes. Kedua, gambar pohon pakai pensil 2B." },
  { id: 'l7', t: 27.64, cue: [27.34, 29.96], text: "Ketiga, interview user." },
  { id: 'l8', t: 30.26, cue: [29.96, 33.89], text: "Spider-Man ditanya: “Kenapa resign dari perusahaan sebelumnya?”" },
  { id: 'l9', t: 34.19, cue: [33.89, 36.89], text: "Padahal dia belum pernah punya perusahaan." },
  { id: 'l10', t: 37.19, cue: [36.89, 42.15], text: "Kekuatan super ternyata nggak dihitung. Yang dihitung sertifikat." },
  { id: 'l11', t: 42.45, cue: [42.15, 45.20], text: "Hulk gagal karena nggak punya sertifikat K3." },
  { id: 'l12', t: 45.50, cue: [45.20, 48.90], text: "Doctor Strange ditolak… ijazahnya belum dilegalisir." },
  { id: 'l13', t: 49.20, cue: [48.90, 54.63], text: "Thor? Nggak diterima karena pengalaman kerjanya di Asgard nggak bisa diverifikasi." },
  { id: 'l14', t: 54.93, cue: [54.63, 57.92], text: "Yang akhirnya lolos justru keponakan direktur." },
  { id: 'l15', t: 58.22, cue: [57.92, 65.19], text: "Pengalaman tempur nol. Tapi punya sertifikat Excel, PowerPoint, dan kemampuan komunikasi yang baik." },
  { id: 'l16', t: 65.49, cue: [65.19, 70.51], text: "Jabatan: Intern. Gaji: pengalaman kerja." },
  { id: 'l17', t: 70.81, cue: [70.51, 74.88], text: "Doom makin dekat. Captain America mulai panik." },
  { id: 'l18', t: 75.18, cue: [74.88, 78.08], text: "Dia tanya HRD, “Kapan tim baru bisa turun?”" },
  { id: 'l19', t: 78.38, cue: [78.08, 82.08], text: "Jawabannya: “Kandidat masih dalam proses seleksi, Kak." },
  { id: 'l20', t: 82.38, cue: [82.08, 85.34], text: "Mohon ditunggu maksimal 14 hari kerja.”" },
  { id: 'l21', t: 85.64, cue: [85.34, 90.37], text: "Akhirnya Doom datang sendiri ke markas. Semua Avengers siap tempur." },
  { id: 'l22', t: 90.67, cue: [90.37, 93.78], text: "Pintu terbuka… ternyata dia bawa CV." },
  { id: 'l23', t: 94.08, cue: [93.78, 100.31], text: "HRD langsung bertanya: “Ekspektasi gajinya berapa, Pak? Bisa join secepatnya?”" },
  { id: 'l24', t: 100.61, cue: [100.31, 104.67], text: "Doom ikut psikotes. Dia gambar pohon pakai sihir." },
  { id: 'l25', t: 104.97, cue: [104.67, 110.43], text: "Tetap gagal. Alasannya? Salah pakai pensil." },
  { id: 'l26', t: 110.73, cue: [110.43, 115.65], text: "Doom akhirnya nggak jadi menghancurkan dunia. Dia malah sibuk revisi CV." },
  { id: 'l27', t: 115.95, cue: [115.65, 122.21], text: "Dunia selamat. Bukan karena Avengers. Tapi karena HRD." },
  { id: 'l28', t: 122.51, cue: [122.21, 129.60], text: "Dan hasil rekrutmen Avengers? Sampai sekarang… masih dalam proses seleksi." },
];
// shots (hard cuts)
export const SHOTS = [
  { id: 'hook', t0: 0 }, { id: 'poster', t0: 9.25 }, { id: 'test', t0: 21.25 }, { id: 'intv', t0: 27.35 }, { id: 'certs', t0: 36.9 },
  { id: 'hulk', t0: 42.15 }, { id: 'strange', t0: 45.2 }, { id: 'thor', t0: 48.9 }, { id: 'intern', t0: 54.65 }, { id: 'org', t0: 65.2 },
  { id: 'cap', t0: 70.5 }, { id: 'doomin', t0: 85.35 }, { id: 'cv', t0: 90.4 }, { id: 'hrd', t0: 93.8 }, { id: 'dtest', t0: 100.35 },
  { id: 'warkop', t0: 110.45 }, { id: 'close', t0: 122.2 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments (from the narration's word timings)
export const T = {
  scratch: 3.99, hush1: 4.55,                       // record scratch after "kekurangan orang", half a second of silence
  hrd: 5.4,                                         // "lewat HRD": the HRD officer looks up and smiles
  post: 9.55, req25: 13.45, req10: 15.45, multi: 19.85,
  psiko: 22.6, pohon: 25.1, cheat: 23.6,
  ask: 31.5, punch9: 34.2,
  sertif: 40.95,
  stampHulk: 42.8, stampStrange: 46.2, stampThor: 50.9,
  nephew: 56.5, excel: 61.2, ppt: 62.0,
  intern: 66.35, gaji: 67.65,
  panik: 73.75, send: 75.6, read: 76.7, reply: 79.4, cal: 82.4,
  doomIn: 85.6, siap: 88.2, door: 90.9, cv: 92.45,
  hrdAsk: 95.5,
  sihir: 103.7, gagal: 105.25, pensil: 108.25,
  revisi: 114.4, selamat: 115.95, karenaHRD: 120.3,
  dim: 124.4,
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
export const EVENTS = [
  { t: 0, type: 'hit' }, { t: T.scratch, type: 'scratch' }, { t: T.hrd, type: 'ding' }, { t: T.post, type: 'pop' },
  { t: T.req25, type: 'tick' }, { t: T.req10, type: 'tick' }, { t: T.multi, type: 'tick' },
  { t: T.psiko, type: 'bell' }, { t: T.cheat, type: 'peek' }, { t: T.ask, type: 'tap' }, { t: T.punch9, type: 'cricket' },
  { t: T.sertif, type: 'thump' }, { t: 42.4, type: 'creak' },
  { t: T.stampHulk, type: 'stamp' }, { t: T.stampStrange, type: 'stamp' }, { t: T.stampThor, type: 'stamp' },
  { t: T.stampHulk + .5, type: 'mail' }, { t: T.stampStrange + .5, type: 'mail' }, { t: T.stampThor + .5, type: 'mail' },
  { t: T.nephew, type: 'sparkle' }, { t: T.ppt, type: 'swoosh' }, { t: T.intern, type: 'pop' },
  { t: T.send, type: 'send' }, { t: T.read, type: 'read' }, { t: T.reply, type: 'recv' }, { t: T.cal, type: 'flip' },
  { t: T.doomIn, type: 'boom' }, { t: T.siap, type: 'ready' }, { t: T.door, type: 'door' }, { t: T.cv, type: 'cut' },
  { t: T.sihir, type: 'magic' }, { t: T.gagal, type: 'stamp' }, { t: T.revisi, type: 'typing' }, { t: T.dim, type: 'lights' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

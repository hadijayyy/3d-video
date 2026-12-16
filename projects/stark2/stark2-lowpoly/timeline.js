// Shared timeline for "Stark Industries Setelah Tony Pergi, Ep 2: Menunggu Approval" (70 s, parody): one source of truth
// for voice, subtitles, picture and sound. Sets live in one scene, 100 m apart along x
// (sky/rooftop 0, street 100, lab 200, alien bridge 300). The last shot runs into the first frame so the film loops.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 70.0;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.30, cue: [0.00, 3.05], text: 'Iron Man gagal nyelametin kota…' },
  { id: 'l2', t: 3.10, cue: [3.05, 6.45], text: 'gara-gara pengajuan terbangnya belum di-approve.' },
  { id: 'l3', t: 6.50, cue: [6.45, 11.50], text: 'Ini Stark Industries. Enam bulan setelah Tony Stark pergi.' },
  { id: 'l4', t: 11.60, cue: [11.50, 14.60], text: 'Labnya Tony sekarang jadi ruang meeting.' },
  { id: 'l5', t: 14.60, cue: [14.60, 17.90], text: 'Mau bikin suit baru? Boleh.' },
  { id: 'l6', t: 18.10, cue: [17.90, 22.30], text: 'Siapin deck 40 slide, presentasi ke tiga divisi.' },
  { id: 'l7', t: 22.50, cue: [22.30, 25.40], text: 'Arc reactor sekarang dari vendor termurah.' },
  { id: 'l8', t: 25.60, cue: [25.40, 27.70], text: 'Garansinya tujuh hari.' },
  { id: 'l9', t: 28.00, cue: [27.70, 34.40], text: 'Chatbot pengganti JARVIS? Masih ada. Jawabannya selalu sama…' },
  { id: 'l10', t: 34.90, cue: [34.60, 39.20], text: '“Mohon maaf, silakan hubungi divisi terkait.”', who: 'bot' },
  { id: 'l11', t: 39.90, cue: [39.50, 42.30], text: 'Lalu alien datang.' },
  { id: 'l12', t: 43.00, cue: [42.80, 47.95], text: 'Iron Man siap terbang. Approval tinggal satu level lagi.' },
  { id: 'l13', t: 47.60, cue: [47.95, 49.75], text: 'Approver terakhir…' },
  { id: 'l14', t: 50.00, cue: [49.75, 51.80], text: '…sedang cuti.' },
  { id: 'l15', t: 52.40, cue: [52.20, 57.60], text: 'Untungnya kota selamat. Aliennya mundur sendiri.' },
  { id: 'l16', t: 58.00, cue: [57.60, 60.90], text: 'Ternyata mereka juga… nunggu approval atasannya.' },
  { id: 'l17', t: 61.60, cue: [61.30, 66.90], text: 'Ep 3: Avengers Tower dijadiin coworking space.' },
  { id: 'l18', t: 67.10, cue: [66.90, 69.70], text: 'Follow biar nggak ketinggalan.' },
];
export const SHOTS = [
  { id: 'hover', t0: 0 }, { id: 'hq', t0: 6.2 }, { id: 'lab', t0: 11.3 }, { id: 'suit', t0: 14.3 }, { id: 'slide', t0: 17.8 },
  { id: 'reactor', t0: 22.2 }, { id: 'jarvis', t0: 27.6 }, { id: 'chat', t0: 31.2 }, { id: 'alien', t0: 39.3 }, { id: 'pad', t0: 42.6 },
  { id: 'city', t0: 51.9 }, { id: 'bridge', t0: 57.2 }, { id: 'loop', t0: 61.2 },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; const s = SHOTS[i]; return { ...s, i, t1: i < SHOTS.length - 1 ? SHOTS[i + 1].t0 : DUR }; };
// story moments
export const T = {
  hudA: .2, sputter: 1.0, die: 1.55,               // hook: thrusters flicker and die on the error buzz
  slide: 18.3,                                     // "(1/40)" on the projector
  zap1: 22.7, zap2: 24.1, sticker: 26.2, segel: 26.9,
  dots: 34.0, ding: 34.75,                         // the chatbot types… then answers
  ships: 39.3,
  ignite: 43.2, cuti: 48.95, hush: 48.95, unhush: 49.95,   // thrusters build, then power down: HUD 6/7 SEDANG CUTI, a second of silence
  retreat: 52.4, phone: 57.2, ep3: 61.6, follow: 67.0,
};
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// the hook's camera path is parameterised by "hook time"; the last shot plays the same path from LOOP_LEAD seconds
// before 0 so its final frame meets frame 0 exactly.
export const LOOP_LEAD = DUR - 61.2;   // 8.8 s
export const hookTime = t => t >= 61.2 ? t - DUR : t;   // −8.8 … 0 in the last shot, 0 … 6.2 in the hook
export const EVENTS = [
  { t: 0, type: 'jet' }, { t: T.sputter, type: 'sputter' }, { t: T.die, type: 'buzz' },
  { t: 6.2, type: 'whoosh' }, ...[12.2, 13.4, 15.6, 16.4, 19.2, 20.6].map(t => ({ t, type: 'mail' })),
  { t: T.slide, type: 'click' }, { t: T.zap1, type: 'zap' }, { t: T.zap2, type: 'zap' }, { t: T.sticker, type: 'slap' }, { t: T.segel, type: 'slap' },
  { t: T.dots, type: 'typing' }, { t: T.ding, type: 'ding' }, { t: T.ships, type: 'rumble' }, { t: T.ignite, type: 'ignite' },
  { t: T.cuti, type: 'powerdown' }, { t: T.retreat, type: 'retreat' }, { t: T.phone, type: 'phone' }, { t: T.ep3, type: 'pop' }, { t: T.follow, type: 'pop' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];

// Shared timeline for the four "Rumah Panggung" samples: one source of truth for voice, subtitles, picture and sound.
// 120 bpm, beats on 0.25 + 0.5k (bars at 0.25, 2.25, 4.25, 6.25, 8.25, 10.25). Units: seconds, metres.
import { clamp, seg, ss, eio, eo } from '/core/lib.js';

export const DUR = 11.0;
export const BEAT = 0.5, BEAT0 = 0.25;
// line start = when the voice starts; cue = subtitle on/off (>= max(1.8, speech + 0.6), never overlapping)
export const LINES = [
  { id: 'l1', t: 0.10, dur: 2.350, cue: [0.00, 2.95], text: 'Banjir datang, air naik 1 meter.' },
  { id: 'l2', t: 3.00, dur: 1.654, cue: [2.95, 5.30], text: 'Rumah di tanah langsung terendam.' },
  { id: 'l3', t: 5.35, dur: 1.827, cue: [5.30, 7.75], text: 'Rumah panggung berdiri di atas tiang.' },
  { id: 'l4', t: 7.80, dur: 2.483, cue: [7.75, 10.95], text: 'Air mengalir di bawah, lantai tetap kering.' },
];
export const T = {
  waterStart: 0.25, water1m: 2.25, ruler: 1.75,          // l1 "1 meter" ≈ 1.72–2.18
  door: 3.25, floodFull: 4.25,                          // l2 "terendam" ≈ 4.0
  hush: 4.70, turn: 5.25,                               // near-silence 4.70–5.25, then the first stilt
  rows: [5.25, 5.50, 5.75], stair: 6.00, land: 6.75,    // l3 "tiang" ≈ 6.71
  flow: 7.75, labelWater: 7.75, labelFloor: 8.25, dry: 9.75, resolve: 10.25,
};
export const FLOOR_LOW = 0.30, FLOOR_HIGH = 2.00, WATER = 1.00;

// water level (m): from just below ground to 1 m, with a tiny settle; a slow swell afterwards
export function waterLevel(t) {
  const u = seg(t, T.waterStart, T.water1m);
  return -0.12 + (WATER + 0.12) * eio(u) + 0.015 * Math.sin(t * 2.1) * seg(t, T.water1m - .3, T.water1m + .5);
}
// height of the house floor (m): on the ground, then lifted onto the stilts with a short overshoot settling on the beat
export function floorY(t) {
  if (t <= T.turn) return FLOOR_LOW;
  const u = seg(t, T.turn, T.land - 0.25);
  let y = FLOOR_LOW + (FLOOR_HIGH - FLOOR_LOW) * eo(u);
  const s = Math.max(0, t - (T.land - 0.25));
  if (t > T.land - 0.25) y = FLOOR_HIGH + 0.10 * Math.exp(-s * 7) * Math.sin(s * 22);
  return y;
}
// arrival of stilt row k (0..2) and the stair: 0 → 1 with a small overshoot
export const pop = (t, t0, d = 0.32) => { const s = (t - t0) / d; if (s <= 0) return 0; return 1 - Math.exp(-s * 4.2) * Math.cos(s * 7.5); };
export const rowIn = (k, t) => pop(t, T.rows[k]);
export const stairIn = t => pop(t, T.stair);
// water inside the house (m above ground): follows the outside level while the door is under, drains as the house lifts
export function insideWater(t) {
  const w = waterLevel(t), f = floorY(t);
  if (t < T.turn) return w > FLOOR_LOW ? w : FLOOR_LOW;
  return f + Math.max(0, w - f) * (1 - seg(t, T.turn, T.turn + .9));
}
export const flooded = t => Math.max(0, insideWater(t) - floorY(t));   // depth of water standing on the floor
// subtitle text at t ('' when none)
export const subAt = t => { for (const L of LINES) if (t >= L.cue[0] && t < L.cue[1]) return L; return null; };
// sound/cue events for the mixer (semantic; each film maps them to its own material)
export const EVENTS = [
  { t: T.waterStart, type: 'water_in' }, { t: T.ruler, type: 'measure', label: '1 m' },
  { t: T.door, type: 'door_flood' }, { t: T.floodFull, type: 'flood_full' }, { t: T.hush, type: 'hush' },
  ...T.rows.map((t, k) => ({ t, type: 'stilt', k })), { t: T.stair, type: 'stair' }, { t: T.land, type: 'land' },
  { t: T.flow, type: 'flow' }, { t: T.labelWater, type: 'label', label: 'AIR 1 m' }, { t: T.labelFloor, type: 'label', label: 'LANTAI 2 m' },
  { t: T.dry, type: 'dry' }, { t: T.resolve, type: 'resolve' },
  ...LINES.map(L => ({ t: L.t, type: 'voice', id: L.id })),
];
export { clamp, seg, ss, eio, eo };

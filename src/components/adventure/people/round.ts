/**
 * The trunk in the round, so it can turn: how far it reaches to the front and
 * to the back at every height, as well as to the sides, and what of that is
 * seen from any side. The depths are measured from a 3D body (MakeHuman's,
 * CC0; a young woman's and a young man's of average weight and muscle), drawn
 * in the same proportion as the picture's widths: the chest and stomach
 * forward, the small of the back hollow, the seat behind.
 */
import type { Sex } from "@/lib/adventure/looks";
import { clamp, lerp, smoothstep, table } from "./canvas";

/** Rows of [height, to the front, to the back]: the heights are landmarks of the skeleton, or places between two. */
type Row = readonly [y: number, front: number, behind: number];

/** What shapes the depths: each is times the usual body's (1), or units more. */
export interface Depths {
  sex: Sex;
  m: { neck: number; shoulder: number; armpit: number; chest: number; under: number; waist: number; hipTop: number; hip: number; crotch: number };
  size: number;
  ribs: number;
  waist: number;
  /** The hips' width, the seat's fullness, and how much higher it's fullest (units). */
  hips: number;
  seat: number;
  lift: number;
  /** A round middle and strong chest or back (0 … 1), and how far a chest stands out. */
  soft: number;
  pecs: number;
  deep: number;
}

/** The front and back of a trunk, from the neck to under the seat. */
export function depths(o: Depths): { front: (y: number) => number; behind: (y: number) => number } {
  const { sex, m, size: k, ribs, waist, hips, seat, lift, soft, pecs, deep } = o;
  const rows: Row[] =
    sex === "f"
      ? [
          [m.neck - 4, 3.6, 7.6],
          [m.neck + 2, 5.6 * ribs, 9 * ribs],
          [m.shoulder + 3, 9.6 * ribs, 10.8 * ribs],
          [lerp(m.shoulder, m.armpit, 0.62), 12 * ribs, 11 * ribs],
          [m.armpit, 13.4 * ribs, 10 * ribs],
          [m.chest + 2, 14.4 * ribs, 8.8 * ribs],
          [m.under, 14.6 * ribs, 6.6 * ribs],
          [lerp(m.under, m.waist, 0.5), 14 * lerp(ribs, waist, 0.5), 5.4 * lerp(ribs, waist, 0.5)],
          [m.waist, 13.6 * waist + soft * 2, 4.9 * waist],
          [lerp(m.waist, m.hipTop, 0.6), 14.3 * waist + soft * 4.4, 6 * waist],
          [m.hipTop, 14.6 * lerp(waist, hips, 0.5) + soft * 5, 8 * lerp(waist, hips, 0.5) + 1.6 * (seat - 1) + lift * 0.4],
          [lerp(m.hipTop, m.hip, 0.5), 14.2 * hips + soft * 3.4, 12.6 * seat + lift * 0.5],
          [m.hip - 1, 13.4 * hips + soft * 1.2, 16.4 * seat],
          [lerp(m.hip, m.crotch, 0.5), 13 * hips, 16.9 * seat - lift * 0.5],
          [m.crotch, 13.2 * hips, 15.3 * seat - lift * 0.8],
          [m.crotch + 6, 14 * hips, 12 * seat - lift * 0.4],
          [m.crotch + 10, 14.6 * hips, 9.6 * lerp(seat, 1, 0.5)],
          [m.crotch + 14, 15 * hips, 8 * hips],
        ]
      : [
          [m.neck - 4, 6, 9.4],
          [m.neck + 2, 9 * ribs, 12 * ribs],
          [m.shoulder + 3, 15 * ribs, 13.4 * ribs],
          [lerp(m.shoulder, m.armpit, 0.62), 20 * ribs + pecs * 1.4, 14 * ribs + pecs],
          [m.armpit, 22.4 * ribs * lerp(1, deep, 0.3) + pecs * 2.2, 13.2 * ribs + pecs],
          [m.chest + 2, 23 * ribs * lerp(1, deep, 0.3) + pecs * 2.4, 12 * ribs + pecs * 0.6],
          [m.under, 21.6 * ribs * lerp(1, deep, 0.24), 10 * ribs],
          [lerp(m.under, m.waist, 0.5), 20.4 * lerp(ribs, waist, 0.5) + soft * 4, 8.6 * lerp(ribs, waist, 0.5)],
          [m.waist, 19.4 * waist + soft * 9, 7.8 * waist],
          [lerp(m.waist, m.hipTop, 0.6), 19.2 * waist + soft * 11, 8 * waist],
          [m.hipTop, 19 * lerp(waist, hips, 0.5) + soft * 9, 9.4 * lerp(waist, hips, 0.5)],
          [lerp(m.hipTop, m.hip, 0.5), 18.4 * hips + soft * 5, 11.8 * seat],
          [m.hip - 1, 17.4 * hips + soft * 1.4, 13.6 * seat],
          [lerp(m.hip, m.crotch, 0.55), 16.6 * hips, 13.2 * seat],
          [m.crotch + 1, 16.2 * hips, 11.4 * seat],
          [m.crotch + 7, 16.2 * hips, 9.4 * seat],
          [m.crotch + 14, 16.6 * hips, 9 * hips],
        ];
  const [front, behind] = [1, 2].map((c) => rows.map((r) => [r[0], r[c] * k] as const));
  return { front: (y) => table(front, y), behind: (y) => table(behind, y) };
}

/** How the trunk is turned at a height: the cosine and sine of the angle (its front towards the right of the page is above 0). */
export type Turn = (y: number) => readonly [cos: number, sin: number];

/** A woman's chest, as two rounds on her ribs: how far apart their middles are from hers, how far in front, and how big. */
export interface Rounds {
  x: number;
  z: number;
  r: number;
  /** Where they're fullest, and how far below that they end. */
  y: number;
  down: number;
  /** How much of their fullness is left at a height (0 … 1). */
  full: (y: number) => number;
}

export interface Round {
  /** The page's middle of the trunk, from the body's own axis. */
  mid: (y: number) => number;
  /** Half its width on the page without a woman's chest, and with it on one side (−1 left, 1 right; 0 for the mean of the two). */
  ribs: (y: number) => number;
  half: (y: number, side?: number) => number;
  /** A place on the side we see: `a` radians round from its middle (the front's, or the back's from behind), from the axis. */
  over: (a: number, y: number) => number;
  /** How far round the outline is on each side. */
  ends: (y: number) => readonly [left: number, right: number];
}

/** What's seen of a trunk (half as wide as `w`, `front` and `behind` deep), turned; `rear`: from behind. */
export function roundOf(o: { w: (y: number) => number; front: (y: number) => number; behind: (y: number) => number; turn: Turn; rear: boolean; chest: Rounds | null }): Round {
  const { w, front, behind, turn, rear, chest } = o;
  // (fuller on the slant than an ellipse, as a body is)
  const reach = (y: number, dir: number) => {
    const [c, s] = turn(y);
    const d = dir * s >= 0 ? front(y) : behind(y);
    return Math.hypot(w(y) * c, d * s) * (1 + 0.32 * (c * s) ** 2);
  };
  const mid = (y: number) => (reach(y, 1) - reach(y, -1)) / 2;
  const ribs = (y: number) => (reach(y, 1) + reach(y, -1)) / 2;
  // how much further out the chest's nearer round stands, at its fullest
  const stand = [-1, 1].map((dir) => {
    if (!chest) return { by: 0, at: 0 };
    const [c, s] = turn(chest.y);
    const at = Math.max(dir * c * chest.x, -dir * c * chest.x) + dir * s * chest.z;
    return { by: Math.max(0, at + chest.r - reach(chest.y, dir)), at };
  });
  const out = (y: number, dir: number): number => {
    const b = reach(y, dir);
    const { by, at } = stand[dir < 0 ? 0 : 1];
    if (!chest || !by) return b;
    if (y <= chest.y) {
      // (from the side, it comes away from her ribs in one long slope)
      const p = clamp(1 - (chest.y - y) / (chest.down * 2.9), 0, 1);
      return b + by * lerp(chest.full(y), Math.sin((p * Math.PI) / 2) ** 1.28, Math.abs(turn(y)[1]));
    }
    // (from its fullest place down it's a round, and the outline follows it until the ribs come out from behind it; cloth runs softly over that corner)
    const t = Math.min(1, (y - chest.y) / chest.down);
    const edge = at + chest.r * Math.sqrt(1 - t * t);
    const k = 2.6 * Math.min(1, 2 * t);
    const h = k ? Math.max(0, 1 - Math.abs(b - edge) / k) : 0;
    return Math.max(b, edge) + (h * h * k) / 4;
  };
  const half = (y: number, side = 0): number => {
    if (!side) return (out(y, 1) + out(y, -1)) / 2;
    const dir = side < 0 ? -1 : 1;
    return out(y, dir) - dir * mid(y);
  };
  /** Of the side we see: how deep it is, and which way it faces on the page. */
  const seen = (y: number) => {
    const [c, s] = turn(y);
    return { c: Math.abs(c), s: rear ? -s : s, d: rear ? behind(y) : front(y) + (chest ? chest.full(y) * Math.max(0, chest.z + chest.r - front(y)) * 0.62 : 0), far: rear ? front(y) : behind(y) };
  };
  const ends = (y: number): readonly [number, number] => {
    const { c, s, d, far } = seen(y);
    const lim = Math.atan2(w(y) * c, d * Math.abs(s));
    const past = Math.PI - Math.atan2(w(y) * c, far * Math.abs(s));
    return s >= 0 ? [-past, lim] : [-lim, past];
  };
  const over = (a: number, y: number): number => {
    const { c, s, d, far } = seen(y);
    const x = w(y) * Math.sin(a) * c + (Math.cos(a) >= 0 ? d : far) * Math.cos(a) * s;
    return clamp(x, -out(y, -1), out(y, 1));
  };
  return { mid, ribs, half, over, ends };
}

/** From −1 … 1 across what's seen to how far round it is (radians): true to its place on the body, except by the edges, which are the outline. */
export function roundTo(a: number, ends: readonly [number, number]): number {
  const v = clamp(a, -1, 1);
  const b = Math.asin(v);
  const end = Math.abs(v < 0 ? ends[0] : ends[1]);
  const k = smoothstep((Math.abs(v) - 0.76) / 0.24);
  return Math.sign(v) * lerp(Math.min(Math.abs(b), end), end, k);
}
/** The same, spread evenly over all that's seen: for what goes round the whole body, like folds, pleats and prints. */
export function spreadTo(a: number, ends: readonly [number, number]): number {
  const b = Math.asin(clamp(a, -1, 1)) / (Math.PI / 2);
  return (ends[0] + ends[1]) / 2 + (b * (ends[1] - ends[0])) / 2;
}
/** Back from a place on the page (−1 … 1 across what's seen) to how far round it is. */
export const placeOf = (s: number, ends: readonly [number, number]): number => spreadTo(s, ends);

/** A leg seen from the side: how far it reaches to the front and to the back of the bone, from the hip (0) to the knee (1) and the ankle (2), measured the same way. */
const LEG_SIDE = {
  f: {
    front: [[-0.14, 13.4], [0, 14], [0.1, 14.4], [0.2, 15.2], [0.3, 15.8], [0.4, 16], [0.5, 15.7], [0.6, 14.8], [0.7, 13.7], [0.8, 12.5], [0.9, 11.4], [1, 9.8], [1.1, 6.9], [1.2, 6], [1.3, 5.9], [1.4, 5.7], [1.5, 5.3], [1.6, 4.9], [1.7, 4.4], [1.8, 4], [1.9, 4.4], [2.08, 4.6]],
    back: [[-0.14, 13.5], [0, 14.5], [0.1, 13.6], [0.2, 11.4], [0.3, 7.8], [0.4, 6.6], [0.5, 6.2], [0.6, 6], [0.7, 5.6], [0.8, 5.2], [0.9, 4.9], [1, 5.6], [1.1, 7.4], [1.2, 9.1], [1.3, 9.7], [1.4, 9.7], [1.5, 9], [1.6, 7.9], [1.7, 6.3], [1.8, 5], [1.9, 4.2], [2.08, 4.4]],
  },
  m: {
    front: [[-0.14, 16], [0, 16.4], [0.1, 17], [0.2, 17.4], [0.3, 17.8], [0.4, 17.8], [0.5, 17.2], [0.6, 16.3], [0.7, 14.6], [0.8, 13.1], [0.9, 12.2], [1, 9.6], [1.1, 8], [1.2, 7], [1.3, 6.4], [1.4, 6], [1.5, 5.8], [1.6, 5.5], [1.7, 5.4], [1.8, 5.4], [1.9, 5.8], [2.08, 5.8]],
    back: [[-0.14, 12.6], [0, 12.8], [0.1, 12.2], [0.2, 10.4], [0.3, 9.2], [0.4, 8.5], [0.5, 8], [0.6, 8.1], [0.7, 7.2], [0.8, 6.6], [0.9, 6.7], [1, 8.6], [1.1, 10.2], [1.2, 11.3], [1.3, 11.2], [1.4, 10.6], [1.5, 9.5], [1.6, 8.3], [1.7, 7.3], [1.8, 6.6], [1.9, 5.8], [2.08, 5.6]],
  },
} as const;

/** How far a leg reaches to the front or back at a place, for its own sizes (times the usual). */
export function legDepth(sex: Sex, t: number, to: "front" | "back", k: { thigh: number; knee: number; calf: number; ankle: number; seat: number }): number {
  const base = table(LEG_SIDE[sex][to], t);
  const at: [number, number][] = [[-0.1, to === "back" ? k.seat : k.thigh], [0.3, k.thigh], [0.65, k.thigh], [1, k.knee], [1.3, k.calf], [1.55, k.calf], [1.88, k.ankle], [2.08, k.ankle]];
  return base * table(at, t);
}

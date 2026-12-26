/**
 * The body under the clothes: a skeleton with real proportions (about six and
 * a half heads tall), standing in a pose, with its weight on one leg, turned
 * a little the way the head looks. Everything else (skin, clothes, hair) is
 * drawn against its landmarks, so it all follows the build and the pose.
 *
 * Units: one unit is one pixel of the full-body picture. Upright places on
 * the trunk are given as (u, y): u from the middle, y down the page; `T`
 * bends them to the pose. `F(a, y)` is a place on the front of the trunk, a
 * from −1 (left side) to 1 (right side), turned with the body.
 */
import type { ArmPose, PoseP, AngleP, Sex } from "@/lib/adventure/looks";
import type { Stance } from "@/lib/adventure/motions";
import type { ArmsP, ChestP, LegsP, ShouldersP, WaistP } from "@/lib/adventure/shapes";
import { HAND_LENGTH } from "./hand";
import { byRow, add, clamp, lerp, mixP, smooth, smoothstep, table, type P } from "./canvas";

export const GROUND = 362;
export const CX = 100;
const RAD = Math.PI / 180;

export interface Marks {
  neck: number;
  shoulder: number;
  armpit: number;
  chest: number;
  under: number;
  waist: number;
  hipTop: number;
  hip: number;
  crotch: number;
  knee: number;
  ankle: number;
}

export type Profile = readonly (readonly [number, number, number])[];

/** Someone's body: how tall, how big a head, and the five shapes. */
export interface Shape {
  height: number;
  head: number;
  shoulders: ShouldersP;
  chest: ChestP;
  waist: WaistP;
  arms: ArmsP;
  legs: LegsP;
}

export interface Limb {
  side: -1 | 1;
  /** Root, middle joint, end. */
  joints: [P, P, P];
  /** Widths of the bare limb. */
  skin: Profile;
  /** Drawn over the trunk (else behind it). */
  front: boolean;
}
export interface Arm extends Limb {
  hand: PoseP["arms"][number]["hand"];
  /** Which way the hand points (radians from straight down, outwards). */
  handTurn: number;
  /** Lifted above the shoulder or in front of the face or hair. */
  raised: boolean;
}
export interface Leg extends Limb {
  /** 0 the foot points at you, 1 sideways. */
  foot: number;
  /** The side the toes point to, when it isn't outwards. */
  toe?: -1 | 1;
}

export interface Rig {
  sex: Sex;
  m: Marks;
  /** Half the width of the bare trunk at a height. */
  /** The trunk's half-width at a height (`out`: a woman's chest standing this much further out, on the side she's turned to). */
  bw: (y: number, out?: number) => number;
  T: (u: number, y: number) => P;
  F: (a: number, y: number, ease?: number) => P;
  /** How far the body is turned: −1 left … 1 right. */
  turn: number;
  /** How far the head is turned. */
  yaw: number;
  pitch: number;
  /** Head places (x from the middle of the face-on head, y 0 crown to 100 chin) to the page. */
  H: (x: number, y: number) => P;
  headK: number;
  headRoll: number;
  arms: [Arm, Arm];
  legs: [Leg, Leg];
  shoulderX: number;
  neckW: number;
  /** The top of the neck, under the back of the jaw (it follows the head), and half its width there. */
  nape: P;
  napeW: number;
  bust: number;
  /** A woman's chest: the height where it's fullest, how far below that it ends (in a round), and how much of its fullness is left at a height (0 … 1). */
  bustY: number;
  bustR: number;
  full: (y: number) => number;
  /** The trunk's half-width behind a woman's chest: the back and ribs alone (a man's is `bw`). */
  back: (y: number) => number;
  /** How far the chest stands out when turned (1 usual). */
  deep: number;
  /** Muscles that show, 0 … 1: chest, stomach, arms, legs, and between neck and shoulder. */
  pecs: number;
  abs: number;
  armCut: number;
  legCut: number;
  trap: number;
  /** Collar bones that show. */
  bone: number;
  /** A soft, round middle. */
  soft: number;
  /** How far the middle stands out at a height, on a side (−1, 1, or 0 for both the same). */
  belly: (y: number, side: number) => number;
  limbK: number;
  handK: number;
  footK: number;
  /** From the hip to the ankle, straight. */
  legLen: number;
  /** How much higher their shoes hold them than flat ones. */
  lift: number;
  /** Seen from behind. */
  rear?: boolean;
  /** Sitting: the legs go out from under the trunk, rather than hang in line with it. */
  seat?: boolean;
}

/** The usual body's widths (half, in units): the shoulder's round, upper arm, elbow, forearm, wrist; thigh, knee, calf, ankle. */
const LIMBS = {
  m: { cap: 9.4, upper: 7.3, elbow: 5.6, fore: 6.5, wrist: 3.9, thigh: 14, knee: 7.9, calf: 9.9, ankle: 4.8 },
  f: { cap: 6, upper: 4.8, elbow: 3.7, fore: 4.6, wrist: 2.6, thigh: 13.3, knee: 7.2, calf: 8.2, ankle: 3.9 },
} as const;

/** Two outlines of a limb, outside and inside, as one table: long, even curves, with no corner where one width gives way to the next. */
function profile(outer: [number, number][], inner: [number, number][], soft = 0.06): Profile {
  const from = Math.min(outer[0][0], inner[0][0]);
  const to = Math.max(outer[outer.length - 1][0], inner[inner.length - 1][0]);
  const n = 44;
  const ease = (rows: [number, number][]) => {
    const near = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((k) => [k * soft, Math.exp((-k * k) / 2)] as const);
    const all = near.reduce((v, [, w]) => v + w, 0);
    return (t: number) => near.reduce((v, [d, w]) => v + table(rows, t + d) * w, 0) / all;
  };
  const [o, i] = [ease(outer), ease(inner)];
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = lerp(from, to, k / n);
    return [t, o(t), i(t)] as const;
  });
}

/** An arm: a round shoulder, the upper arm full in the middle (`bulge`: with its muscles), a slim elbow, the forearm full below it and tapering to the wrist. */
function armProfile(sex: Sex, p: ArmsP, cap: number, U: number, k: number): Profile {
  const L = LIMBS[sex];
  const b = p.bulge ?? 0;
  const D = cap;
  const F = L.fore * (p.fore ?? 1) * k;
  // (an elbow is slimmer than the arm on either side of it, but only just: arms run past it in one line)
  const E = lerp(L.elbow * (p.elbow ?? 1) * k, Math.min(U, F), 0.45);
  const W = L.wrist * (p.wrist ?? 1) * k;
  return profile(
    [[0, D * 0.9], [0.15, D], [0.32, lerp(D, U, 0.6)], [0.42, U * (0.98 - 0.06 * b)], [0.62, U * (1 + 0.1 * b)], [0.82, lerp(U, E, 0.6) * (1 + 0.03 * b)], [1, E * 1.02], [1.24, F * (1.04 + 0.03 * b)], [1.5, lerp(F, W, 0.4)], [1.78, lerp(F, W, 0.88)], [2.06, W]],
    [[0, D * 0.86], [0.15, D * 0.86], [0.34, U * (0.97 - 0.02 * b)], [0.58, U * (1.01 + 0.17 * b)], [0.8, lerp(U, E, 0.55) * (1 + 0.05 * b)], [1, E * 0.97], [1.26, F * (0.98 + 0.03 * b)], [1.52, lerp(F, W, 0.44)], [1.78, lerp(F, W, 0.9)], [2.06, W * 0.98]],
    0.05,
  );
}

/**
 * A leg, as real ones go (shares of the thigh's girth from the ANSUR II and NHANES body surveys): from the hip in one line, the
 * thigh staying full past its middle and drawing in above the knee, the knee's bone on its inside, a calf fuller and higher on
 * the outside, a slim ankle with its bones. `hip` is how far the hip stands out from the leg's root.
 */
function legProfile(sex: Sex, p: LegsP, hip: number, k: number, T: number): Profile {
  const L = LIMBS[sex];
  const b = (p.bulge ?? 0) * k;
  const K = L.knee * (p.knee ?? 1) * k;
  const C = L.calf * (p.calf ?? 1) * k;
  const A = L.ankle * (p.ankle ?? 1) * k;
  const up = p.high ?? 0;
  // thighs that touch are full on the inside as far down as they do
  const t = p.touch ?? 0;
  // thighs bow outwards a little, and shins back in
  const bow = (sex === "f" ? 1.1 : 1) * (1 - 0.6 * t);
  const full = p.full ?? 0;
  const out = (p.outer ?? 0) * k;
  const inn = (p.inner ?? 0) * k;
  const pad = (p.pad ?? 0) * k;
  const g = p.gather ?? 0;
  const thigh = (f: number) => lerp(T, K, clamp(f, 0, 1));
  const shin = (f: number) => lerp(C, A, clamp(f, 0, 1));
  if (sex === "f") return womanLeg({ hip, T, K, C, A, up, full, out, inn, pad, g, b, k, calfOut: p.calfOut ?? 1, calfIn: p.calfIn ?? 1 });
  return profile(
    [
      [-0.14, hip], [0.06, lerp(hip, T, 0.42) + out * 0.6], [0.22, thigh(0.02) + out + bow * 0.7 + b * 0.5], [0.34, thigh(0.1 - 0.06 * full) + out * 0.75 + b * 1.1 + bow], [0.52, thigh(0.33 - 0.2 * full) + out * 0.3 + b * 1.8 + bow],
      [0.7, thigh(0.62 - 0.24 * full) + b * 1.6 + bow * 0.7 + pad * 0.3], [0.88, thigh(0.95 - 0.14 * full) + b * 0.3 + pad * 0.7], [1.0, K + pad * 0.3], [1.1, lerp(K, C, 0.5)],
      [1.26 - up, C * 1.03 * (p.calfOut ?? 1)], [1.42 - up, shin(0.16 + 0.14 * g) * lerp(1, p.calfOut ?? 1, 0.6)], [1.62 - up * 0.6, shin(0.56 + 0.2 * g)], [1.78, shin(0.88 + 0.08 * g)], [1.88, A], [1.97, A * 1.12], [2.08, A * 1.1],
    ],
    [
      [-0.14, T * 0.92], [0.08, T * 0.96], [0.32, T * lerp(0.86, 0.97, Math.min(1, t * 2)) + inn - bow * 0.5], [0.52, thigh(0.44 - 0.22 * full - 0.26 * t) + inn * 0.6 + b * 0.5 - bow * 0.7], [0.7, thigh(0.74 - 0.24 * full - 0.28 * t) + b * 1.3 - bow * 0.6 + pad * 0.4],
      [0.86, thigh(0.96 - 0.12 * full) + b * 0.7 + pad], [0.97, K * 1.03 + pad * 0.5], [1.1, lerp(K, C, 0.3)], [1.34 - up, C * (p.calfIn ?? 1)], [1.5 - up, shin(0.18 + 0.16 * g) * lerp(1, p.calfIn ?? 1, 0.6)], [1.68 - up * 0.6, shin(0.62 + 0.18 * g)],
      [1.8, shin(0.9 + 0.06 * g)], [1.88, A * 1.04], [1.95, A * 1.14], [2.08, A * 1.1],
    ],
    0.045,
  );
}

/**
 * A woman's leg. Its outline is measured from the front of a 3D body (MakeHuman's, CC0) at every tenth of its length, slim to
 * thick: the thigh draws in little by little all the way to the knee; the knee is nearly as wide as the calf; and the whole leg is
 * one long, shallow S, its thigh and knee a little to the inside of the bone and its shin a little to the outside. So the outside
 * runs hip, calf, ankle in one sweep, and the calf shows on the outside first and on the inside lower down.
 */
function womanLeg(o: { hip: number; T: number; K: number; C: number; A: number; up: number; full: number; out: number; inn: number; pad: number; g: number; b: number; k: number; calfOut: number; calfIn: number }): Profile {
  const { hip, T, K, C, A, up, full, out, inn, pad, g, b, k, calfOut, calfIn } = o;
  // how much of the way from the thigh's width to the knee's; thicker thighs stay full for longer
  const taper = (t: number) => table([[0.2, 0], [0.3, 0.08], [0.4, 0.2], [0.5, 0.38], [0.6, 0.57], [0.7, 0.74], [0.8, 0.88], [0.9, 0.97], [1, 1]], t) ** (1 + 0.75 * full);
  // and from the calf's to the ankle's: gathered in a round muscle, or long and even
  const slim = (t: number) => clamp(table([[1.3, 0], [1.4, 0.05], [1.5, 0.21], [1.6, 0.43], [1.7, 0.68], [1.8, 0.89], [1.9, 1]], t) + 0.09 * g * Math.max(0, 1 - Math.abs(t - 1.56) / 0.24), 0, 1);
  // the S (outwards, in units), a little stronger on thicker legs
  const s = (t: number) => table([[0, 0], [0.3, -0.4], [0.5, -0.75], [0.7, -0.95], [0.85, -0.9], [1, -0.45], [1.12, 0.15], [1.24, 0.65], [1.36, 0.9], [1.6, 0.9], [1.8, 0.65], [1.95, 0.3], [2.08, 0.2]], t) * k * lerp(1, K / (LIMBS.f.knee * k), 0.6);
  const th = (t: number) => lerp(T, K, taper(t));
  const sh = (t: number) => lerp(C, A, slim(t));
  const muscle = (t: number, at: number, size: number, wide: number) => b * size * Math.exp(-(((t - at) / wide) ** 2));
  const below = lerp(K, C, 0.4);
  return profile(
    [
      [-0.14, hip], [0.05, lerp(hip, T, 0.5) + out * 0.6],
      ...[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t): [number, number] => [t, th(t) + s(t) + out * Math.exp(-(((t - 0.22) / 0.2) ** 2)) + muscle(t, 0.52, 1.7, 0.24) + pad * 0.5 * Math.max(0, 1 - Math.abs(t - 0.92) / 0.2)]),
      [1, K + s(1) + pad * 0.25], [1.1, below + s(1.1)],
      [1.27 - up, C * calfOut + s(1.27)], ...[1.4, 1.5, 1.6, 1.7, 1.8].map((t): [number, number] => [t - up * (2 - t), sh(t) * lerp(1, calfOut, clamp((1.8 - t) / 0.5, 0, 1)) + s(t)]),
      [1.88, A + s(1.88)], [1.97, A * 1.12 + s(1.97)], [2.08, A * 1.08],
    ],
    [
      [-0.14, T * 0.94], [0.08, T * 0.98],
      ...[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t): [number, number] => [t, th(t) - s(t) + inn * Math.exp(-(((t - 0.3) / 0.22) ** 2)) + muscle(t, 0.76, 1.2, 0.16) + pad * Math.max(0, 1 - Math.abs(t - 0.9) / 0.24)]),
      [0.98, K * 1.02 - s(1) + pad * 0.5], [1.12, below * 0.985 - s(1.12)],
      [1.36 - up, C * calfIn - s(1.36)], ...[1.48, 1.58, 1.68, 1.78].map((t): [number, number] => [t - up * (2 - t), sh(t - 0.03) * lerp(1, calfIn, clamp((1.8 - t) / 0.5, 0, 1)) - s(t)]),
      [1.87, A * 1.02 - s(1.87)], [1.95, A * 1.14 - s(1.95)], [2.08, A * 1.08],
    ],
    0.04,
  );
}

/**
 * How a woman stands: straighter than the poses say (they're set for a man's wider stance), the more so the closer they are to
 * standing still. A big stride or a deep stance keeps most of its angle.
 */
const straighter = (deg: number): number => (deg > 0 ? deg * lerp(0.36, 0.8, clamp((deg - 8) / 14, 0, 1)) : deg * 0.6);

/** Upright bodies: landmarks (y), half widths of the trunk, bones. */
const BODY = {
  m: {
    head: 48.4,
    marks: { neck: 101, shoulder: 110, armpit: 131, chest: 134, under: 149, waist: 167, hipTop: 181, hip: 196, crotch: 206, knee: 276, ankle: 351 },
    width: { neck: 9.4, armpit: 27.4, chest: 27.8, under: 25, waist: 21.2, hip: 23.4 },
    shoulderX: 31.8,
    hipX: 12.6,
    hipY: 192,
    neckW: 8.5,
    upper: 49,
    fore: 42.5,
  },
  f: {
    head: 45.6,
    marks: { neck: 112, shoulder: 120, armpit: 138, chest: 143, under: 155, waist: 171, hipTop: 185, hip: 202, crotch: 212, knee: 280, ankle: 352 },
    width: { neck: 6.5, armpit: 20.2, chest: 21.4, under: 18, waist: 14.8, hip: 25.4 },
    shoulderX: 24.8,
    hipX: 12.6,
    hipY: 199,
    neckW: 5.8,
    upper: 48,
    fore: 42,
  },
} as const;

/** A direction: 0 straight down, 90 out to the side, 180 straight up. */
const way = (deg: number, side: number, len: number): P => [Math.sin(deg * RAD) * len * side, Math.cos(deg * RAD) * len];

/**
 * Two bones from a root to an end, meeting at the middle joint: outwards
 * (`side`), or down when the elbow hangs under a hand held up. Bones pointing at us look shorter (`ku`, `kf`); if the
 * end is out of reach they stretch, so a hand is always where it should be.
 */
function bend(root: P, end: P, u0: number, f0: number, side: number, hangs = false): P {
  const dx = end[0] - root[0];
  const dy = end[1] - root[1];
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.max(1, (d * 1.02) / (u0 + f0));
  let u = u0 * k;
  let f = f0 * k;
  if (d < Math.abs(u - f) + 1) {
    const s = d / (Math.abs(u - f) + 1);
    u *= s;
    f *= s;
  }
  const a = (u * u - f * f + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, u * u - a * a));
  const [ux, uy] = [dx / d, dy / d];
  const p: P = [root[0] + ux * a - uy * h, root[1] + uy * a + ux * h];
  const q: P = [root[0] + ux * a + uy * h, root[1] + uy * a - ux * h];
  return (hangs ? p[1] > q[1] : (p[0] - q[0]) * side > 0) ? p : q;
}

/** The size of someone's feet: units of their shoes to units of the picture. */
export const footSize = (sex: Sex, footK: number) => (sex === "m" ? 1.14 : 1) * footK;

/** `stance` puts the arms and legs where a motion has them (instead of the pose's own places); `lift` is how much higher their shoes hold their ankles. */
export function makeRig(sex: Sex, shape: Shape, pose: PoseP, angle: AngleP, stance?: Stance, lift = 0): Rig {
  const B = BODY[sex];
  const L = LIMBS[sex];
  const { shoulders: sP, chest: cP, waist: wP, arms: aP, legs: lP } = shape;
  const len = lP.len ?? 1;
  // longer legs are most of the way taller, and a little of the trunk's share
  const hf = shape.height / (1 + (len - 1) * 0.18);
  const more = (len - 1) * (B.marks.ankle - B.marks.crotch);
  const floor = GROUND - lift * footSize(sex, (lP.foot ?? 1) * hf ** 0.6);
  const up = (y: number) => floor - (GROUND - y + more * clamp((B.marks.ankle - y) / (B.marks.ankle - B.marks.crotch), 0, 1)) * hf;
  const m = Object.fromEntries(Object.entries(B.marks).map(([k, y]) => [k, up(y)])) as unknown as Marks;
  // a shorter middle: everything over the waist comes down
  const short = (wP.short ?? 0) * hf;
  for (const k of ["neck", "shoulder", "armpit", "chest", "under"] as const) m[k] += short;
  m.shoulder += (sP.drop ?? 0) * hf;
  m.armpit += (sP.drop ?? 0) * 0.6 * hf;
  m.chest = Math.max(m.armpit + 3, m.chest + (cP.low ?? 0) * hf);
  m.under += (cP.low ?? 0) * 0.7 * hf;
  m.waist += (wP.low ?? 0) * hf;
  m.hipTop += (wP.low ?? 0) * 0.55 * hf;
  const wk = hf ** 0.6;

  // --- the five shapes, made to meet: each gives way to its neighbours a little ---
  const [sw, hw] = [sP.w ?? 1, wP.hips ?? 1];
  const cap0 = L.cap * (sP.cap ?? 1) * wk;
  // a big round shoulder runs into a fuller upper arm, and an arm never outgrows its shoulder
  const upper = Math.max(L.upper * (aP.upper ?? 1) * wk, cap0 * 0.64);
  const cap = Math.max(cap0, upper * 1.03);
  // narrow shoulders draw the ribs in with them; broad ones spread the back
  const give = sw < 1 ? lerp(1, sw, 0.85) : lerp(1, sw, 0.4);
  const chest = B.width.chest * (cP.w ?? 1) * give * wk;
  let pit = B.width.armpit * (cP.pit ?? cP.w ?? 1) * give * wk;
  // a chest too big for its shoulders pushes them out
  // (a woman's stands in front of them)
  const shoulderX = Math.max(B.shoulderX * sw * wk, (sex === "f" ? pit : Math.max(pit, chest)) + 1 - cap * 0.1);
  // the back is never wider than where the arm leaves it
  pit = clamp(pit, shoulderX * (sex === "m" ? 0.74 : 0.68), shoulderX - upper * 0.34);
  const chestW = Math.min(Math.max(chest, pit * 0.95), shoulderX + (sex === "f" ? 0.5 + 1.8 * (cP.bust ?? 1) : 0.5));
  // thighs touch at the top, whatever their size; slim hips slim them a little, and hips are as wide as big thighs need
  const thigh = L.thigh * (lP.thigh ?? 1) * wk * (hw < 1 ? lerp(1, hw, 0.6) : lerp(1, hw, 0.25));
  const hipsW = hw * wk;
  // (and a woman's very slim ones stand closer, rather than leave a square between them)
  const hipX = Math.max(Math.min(B.hipX * lerp(wk, hipsW, 0.7), sex === "f" ? thigh * 1.0 : Infinity), thigh * (sex === "f" ? 0.82 : 0.88));
  const hip = Math.max(B.width.hip * hipsW, hipX + thigh * 0.86);
  const ribs = B.width.under * (cP.ribs ?? cP.w ?? 1) * lerp(1, give, 0.6) * wk;
  const soft = wP.soft ?? 0;
  const waist = clamp(B.width.waist * (wP.w ?? 1) * wk, sex === "m" ? Math.max(hip * 0.78, chestW * 0.66) : Math.max(hip * 0.5, chestW * 0.6), Math.max(ribs, hip) * 1.24);
  const side = wP.side ?? 0;
  // a woman's chest is a form of its own on the ribs: it slopes out gently from the collar bones, is fullest at `bustY`, and turns back in to the ribs in a round
  const woman = sex === "f";
  const bust = cP.bust ?? 1;
  const bustY = m.chest;
  const bustR = (8.8 + 1.4 * bust * bust) * wk;
  const full = (y: number) => {
    if (y <= bustY) return smoothstep((y - (bustY - bustR * 1.9)) / (bustR * 1.9));
    const t = (y - bustY) / bustR;
    return t >= 1 ? 0 : Math.sqrt(1 - t * t);
  };
  if (woman) m.under = Math.max(m.under, bustY + bustR + 1);
  if (woman) m.waist = Math.max(m.waist, m.under + 3);
  const cage = clamp(ribs, waist, chestW);
  const widths: [number, number][] = [
    [m.neck, B.width.neck],
    [m.shoulder, shoulderX * 0.95],
    [m.armpit, pit],
    [m.chest, woman ? Math.min(chestW, lerp(pit, cage, 0.5)) : chestW],
    // (straight down a little way from under the arm before it turns in, so no point sticks out there)
    [lerp(m.chest, m.under, 0.3), woman ? Math.min(chestW, lerp(pit, cage, 0.68)) : chestW * 0.985],
    // the ribs come in little by little, in one line with the back above and the waist below
    [m.under, woman ? cage : clamp(lerp(ribs, waist, 0.16), lerp(chestW, waist, 0.44), Math.max(chestW, waist) * 1.03)],
    [m.waist, waist],
    [m.hipTop, lerp(waist, hip, 0.44 + side * 0.22)],
    [m.hip, hip],
    [m.crotch + 14, hip * 1.01],
  ];
  const stands = woman ? Math.max(0, chestW - table(widths, bustY)) : 0;
  const back = (y: number) => table(widths, y);
  // (from its fullest place down, each side is a round as wide as half the trunk, and the outline follows it until the ribs come out from behind it; cloth runs softly over that corner)
  const bw = (y: number, out = 0) => {
    const b = back(y);
    const stand = stands + out;
    if (!stand) return b;
    if (y <= bustY) return b + stand * full(y);
    const t = Math.min(1, (y - bustY) / bustR);
    const round = (back(bustY) + stand) * (0.5 + 0.5 * Math.sqrt(1 - t * t));
    const k = 2.6 * Math.min(1, 2 * t);
    const h = k ? Math.max(0, 1 - Math.abs(b - round) / k) : 0;
    return Math.max(b, round) + (h * h * k) / 4;
  };

  // the trunk bends between tilted shoulders and tilted hips
  const sway = sex === "f" ? 1.2 : 0.8;
  // (a woman's shoulders tilt less than her hips, so both sides of her chest are at one height)
  const st = (pose.shoulders ?? 0) * RAD * (sex === "f" && !stance ? 0.5 : sway);
  const ht = (pose.hips ?? 0) * RAD * sway;
  const sx = (pose.leanX ?? 0) * sway;
  const hx = (pose.hipX ?? 0) * sway;
  const T = (u: number, y: number): P => {
    const k = smoothstep((y - m.shoulder) / (m.hip - m.shoulder));
    const tilt = lerp(st, ht, k);
    return [CX + lerp(sx, hx, k) + u * Math.cos(tilt), y + u * Math.sin(tilt)];
  };
  const yaw = angle.yaw ?? 0;
  // (a woman standing for her picture faces us and only her head turns, so both sides of her chest, her neckline and her buttons are alike)
  const turn = sex === "f" && !stance ? 0 : clamp(yaw * 0.8 + (pose.turn ?? 0), -1, 1);
  const F = (a: number, y: number, ease = 0): P => T((bw(y) + ease) * Math.sin(Math.asin(clamp(a, -1, 1)) * (1 - 0.12 * Math.abs(turn)) + turn * 0.3), y);
  // a round middle hangs a little below the waist, more on the side we're turned to
  const belly = (y: number, s: number) => (soft ? soft * (sex === "m" ? 4.2 : 2.4) * Math.exp(-(((y - m.waist - 5) / 15) ** 2)) * (0.75 + 0.75 * Math.max(0, s * turn)) : 0);

  const headK = (B.head / 100) * hf ** 0.4 * shape.head;
  const roll = ((angle.roll ?? 0) + (pose.headRoll ?? 0)) * RAD;
  const nape = T(0, m.neck - 5 - (sP.long ?? 0) * hf);
  const chin: P = [nape[0] + yaw * 1.5 + (pose.headX ?? 0), nape[1] - (sex === "m" ? 3.8 : 3) * hf];
  const H = (x: number, y: number): P => {
    const X = x * headK;
    const Y = (y - 100) * headK;
    // turns about the top of the neck
    const Y0 = Y + 8;
    return [chin[0] + X * Math.cos(roll) - Y0 * Math.sin(roll), chin[1] - 8 + X * Math.sin(roll) + Y0 * Math.cos(roll)];
  };

  // (arms go with the trunk: shorter on a shorter one)
  const bones = (aP.len ?? 1) * (1 - 0.0076 * (wP.short ?? 0));
  const U = B.upper * hf * bones;
  const FO = B.fore * hf * bones;
  const arms = ([-1, 1] as const).map((s, i): Arm => {
    const p = pose.arms[i];
    // the shoulder further from us is drawn in a little
    const far = s * turn > 0 ? 1 - 0.09 * Math.abs(turn) : 1;
    let root = T(s * shoulderX * far, m.shoulder + (sex === "m" ? 5.6 : 4) * hf);
    let elbow: P;
    let wrist: P;
    if (stance) {
      const q = stance.arms[i];
      elbow = [root[0] + q.a[0] * U, root[1] + q.a[1] * U];
      wrist = [elbow[0] + q.b[0] * FO, elbow[1] + q.b[1] * FO];
      // a hand that hangs keeps clear of the hips
      const low = smoothstep((wrist[1] - m.waist) / (m.hip - m.waist));
      const clear = Math.max(0, hip + L.fore * (aP.fore ?? 1) * wk + (sex === "f" ? 4 : 1.5) - (wrist[0] - CX) * s) * low;
      elbow = [elbow[0] + s * clear * 0.5, elbow[1]];
      wrist = [wrist[0] + s * clear, wrist[1]];
    } else if (p.to) {
      wrist = reach(p.to, s);
      // (hands on a woman's hips: the elbows point back a little, so the arms look shorter)
      const back = p.to === "hip" && sex === "f" ? 0.88 : 1;
      elbow = bend(root, wrist, U * (p.kUp ?? 1) * back, FO * (p.kFore ?? 1) * back, s, p.to === "chin" || p.to === "strap" || p.to === "guard");
    } else {
      // an arm that hangs keeps clear of the ribs and hips, however wide they are
      const hang = p.hand === "relaxed" && !p.raised && Math.abs(p.fore) < 12 && p.up < 16;
      const inn = hang && sex === "m" ? 3 : 0;
      const clear = hip + L.fore * (aP.fore ?? 1) * wk + (sex === "f" ? 4.6 : 0.6) - (shoulderX * far + Math.sin(p.up * RAD) * U + Math.sin((p.fore - inn) * RAD) * FO);
      const swing = hang && clear > 0 ? Math.min(11, clear / (U + FO) / RAD) : 0;
      // and big arms stand out from big ribs
      const lats = hang ? clamp((Math.max(pit, chest) + upper * 0.8 - shoulderX * far - Math.sin(p.up * RAD) * U * 0.4) * 0.8, 0, 7) : 0;
      elbow = add(root, way(p.up + swing + lats, s, U * (p.kUp ?? 1)));
      wrist = add(elbow, way(p.fore - inn + swing - lats * 0.5, s, FO * (p.kFore ?? 1)));
      // nobody reaches out of the picture: an arm that would points at us instead
      const out = (wrist[0] - CX) * s;
      // (there's room for the hand past the wrist)
      const reachX = HAND_LENGTH[sex] * (aP.hand ?? 1) * wk * (0.3 + 0.7 * Math.abs(Math.sin((p.handTurn ?? p.fore) * RAD)));
      const far2 = 97 - (p.hand === "fist" ? 0.66 : 1) * reachX;
      if (out > far2) {
        const k = (far2 - (root[0] - CX) * s) / (out - (root[0] - CX) * s);
        elbow = [root[0] + (elbow[0] - root[0]) * k, elbow[1]];
        wrist = [root[0] + (wrist[0] - root[0]) * k, wrist[1]];
      }
    }
    // (a raised arm takes the shoulder up with it)
    const rise = clamp((root[1] - elbow[1]) / U, 0, 1);
    if (rise > 0) root = [root[0] - s * rise * 2.4, root[1] - rise * 6.5];
    return { side: s, joints: [root, elbow, wrist], skin: armProfile(sex, aP, cap, upper, wk), front: stance ? stance.arms[i].front : p.front ?? (s * turn <= 0 || p.hand === "relaxed"), hand: stance ? stance.arms[i].hand : p.hand, handTurn: stance ? Math.atan2((wrist[0] - elbow[0]) * s, wrist[1] - elbow[1]) : p.handTurn !== undefined ? p.handTurn * RAD : Math.atan2((wrist[0] - elbow[0]) * s, wrist[1] - elbow[1]), raised: stance ? stance.arms[i].front && wrist[1] < m.shoulder : p.raised ?? false };
  }) as [Arm, Arm];
  if (stance?.meet !== undefined) {
    // both hands on one thing: they come together halfway, and the elbows follow
    const [a, b] = arms.map((l) => l.joints[2]);
    const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const l of arms) {
      const [root, elbow, was] = l.joints;
      const to: P = [mid[0] + (l.side * stance.meet) / 2, mid[1]];
      const e: P = [elbow[0] + (to[0] - was[0]) * 0.34, elbow[1] + (to[1] - was[1]) * 0.34];
      const far = Math.hypot(to[0] - e[0], to[1] - e[1]);
      // (a forearm is no longer than it is)
      const over = Math.max(0, 1 - FO / (far || 1));
      l.joints = [root, [e[0] + (to[0] - e[0]) * over, e[1] + (to[1] - e[1]) * over], to];
      l.handTurn = Math.atan2((to[0] - l.joints[1][0]) * l.side, to[1] - l.joints[1][1]);
    }
  }
  /** Where a hand goes that holds something of the body's own. */
  function reach(to: NonNullable<ArmPose["to"]>, s: -1 | 1): P {
    const hand = LIMBS[sex].wrist * (aP.wrist ?? 1);
    switch (to) {
      case "pocket":
        // (a man's shirt hangs lower, and his pockets with it)
        return T(s * (bw(m.hip) + (sex === "m" ? 2 : 1.6) - hand), sex === "m" ? m.hip : lerp(m.hipTop, m.hip, 0.72));
      case "hip":
        return T(s * (bw(lerp(m.waist, m.hipTop, 0.75)) + belly(m.waist, s) + 4), lerp(m.waist, m.hipTop, 0.5));
      case "behind":
        // behind the head, however big it is and wherever it leans
        return H(s * 16, 44);
      case "crown":
        return H(s * 13, -3);
      case "chin":
        return add(H(s * 6 + yaw * 8, 100), [s * 5, 16 * hf]);
      case "clasp":
        return T(s * 9 + turn * 3, lerp(m.hipTop, m.hip, 0.55));
      case "back":
        return T(s * 12, m.hipTop);
      case "across":
        return T(-s * (pit - 9), lerp(m.under, m.waist, 0.5));
      case "under":
        // under the other arm, out of sight
        return T(-s * shoulderX * 0.74, lerp(m.under, m.waist, 0.32));
      case "tuck":
        return T(-s * (shoulderX * 0.66 - 6), lerp(m.chest, m.under, 0.85));
      case "guard":
        return T(-s * bw(m.under) * 0.2, lerp(m.under, m.waist, 0.45));
      case "strap":
        return T(s * pit * 0.44 + turn * 3, m.chest - 1);
    }
  }

  const thighLong = m.knee - up(B.hipY);
  // (men whose thighs are big or small stand wider or closer)
  const spread = woman || lP.touch ? 0 : clamp(((lP.thigh ?? 1) - 1) * 7, -1, 4);
  // a woman's hip joints are wide apart and her knees aren't: her thighs lean in, more on fuller legs, until the knees (or the calves) have just room, and her shins stand straight
  const kneeX = Math.max(11.8 * wk, hipX * 0.8, L.knee * (lP.knee ?? 1) * wk * 1.02 + 1.4, L.calf * (lP.calf ?? 1) * wk * 0.92 + 1);
  const converge = woman ? Math.atan((hipX - kneeX) / thighLong) / RAD : 0;
  const swing = ([0, 1] as const).map((i) => (woman ? straighter(pose.legs[i].up) - converge : pose.legs[i].up));
  // thighs that touch: the legs stand as close as it takes to meet that far down (a wide stance stays a stance)
  const together = ((): number => {
    const t = lP.touch ?? 0;
    if (!t) return 0;
    const inner = wide(legProfile(sex, lP, hip - hipX, wk, thigh), t, 2);
    const now = Math.sin(swing[0] * RAD) + Math.sin(swing[1] * RAD);
    const want = (2 * (inner - 0.6 - hipX)) / (thighLong * t);
    // (never so close that a woman's knees are in each other's way)
    const room = woman ? Math.max(0, now / 2 + Math.sin(converge * RAD)) / RAD : Infinity;
    return clamp((now - want) / 2 / RAD, 0, Math.min(6.5, room));
  })();
  const legs = ([-1, 1] as const).map((s, i): Leg => {
    const p = pose.legs[i];
    const root = T(s * hipX, up(B.hipY));
    const thighLen = thighLong;
    const shin = m.ankle - m.knee;
    if (stance) {
      const q = stance.legs[i];
      // (a woman's thighs lean in here too, while they hang down)
      const lean = stance.sits ? 0 : s * Math.sin(converge * RAD) * Math.max(0, q.a[1]) * (1 - 0.47 * Math.abs(stance.yaw));
      const k: P = [root[0] + (q.a[0] - lean) * thighLen, root[1] + q.a[1] * thighLen];
      const a: P = [k[0] + q.b[0] * shin, k[1] + q.b[1] * shin];
      return { side: s, joints: [root, k, a], skin: legProfile(sex, lP, hip - hipX, wk, thigh), front: q.front, foot: q.foot, toe: q.toe };
    }
    // knees that lean in or out: the feet stay where they are
    const lean = lP.lean ?? 0;
    const knee = add(root, way(swing[i] + spread - together - lean, s, thighLen * (p.kUp ?? 1)));
    // (shins come back out, so the feet stay under the hips)
    const ankleX = add(knee, way((woman ? straighter(p.low) : p.low) + together * (woman ? 0 : 0.3) + (lean * thighLen) / shin, s, shin * (p.kLow ?? 1)));
    const ankle: P = [ankleX[0], p.lift ? ankleX[1] - p.lift : m.ankle + (p.drop ?? 0)];
    return { side: s, joints: [root, knee, ankle], skin: legProfile(sex, lP, hip - hipX, wk, thigh), front: p.front ?? s * turn <= 0, foot: p.foot ?? 0.55 };
  }) as [Leg, Leg];

  // never wider than the jaw above it
  const neckW = Math.min(B.neckW * (sP.neck ?? 1) * wk, headK * (sex === "m" ? 29 : 23));
  const legLen = m.ankle - up(B.hipY);
  if (stance?.sits) {
    // skirts and coats end where the legs under them do now
    m.knee = Math.max(m.crotch + 8, (legs[0].joints[1][1] + legs[1].joints[1][1]) / 2 + 6);
    m.ankle = Math.max(m.knee + 30, (legs[0].joints[2][1] + legs[1].joints[2][1]) / 2);
  }
  const limbK = (((aP.upper ?? 1) + (aP.fore ?? 1)) / 2) * wk;
  return {
    sex, m, bw, T, F, turn, yaw, pitch: angle.pitch ?? 0, H, headK, headRoll: roll, arms, legs, shoulderX, neckW, nape: H(-6.5 * yaw, 76), napeW: Math.min(neckW, headK * (sex === "m" ? 24 : 20)) * 0.94,
    bust, bustY, bustR, full, back, deep: cP.deep ?? 1, pecs: cP.pecs ?? 0, abs: wP.abs ?? 0, armCut: aP.cut ?? 0, legCut: lP.cut ?? 0, trap: sP.trap ?? 0, bone: sP.bone ?? 0, soft, belly, limbK,
    handK: (aP.hand ?? 1) * wk,
    footK: (lP.foot ?? 1) * wk,
    legLen,
    lift: GROUND - floor,
    ...(stance?.back ? { rear: true } : {}),
    ...(stance?.sits ? { seat: true } : {}),
  };
}

/** A place along a limb (0 root, 1 the joint, 2 the end), rounded at the joint: a slight bend is one long curve, a sharp one keeps its elbow. */
export function along(j: readonly [P, P, P], t: number): P {
  const [a, b, c] = j;
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
  const round = lerp(0.17, 0.5, smoothstep((cos + 0.1) / 0.95));
  if (t <= 1 - round) return mixP(a, b, t);
  if (t >= 1 + round) return mixP(b, c, t - 1);
  const p = mixP(a, b, 1 - round);
  const q = mixP(b, c, round);
  const k = (t - 1 + round) / (2 * round);
  return mixP(mixP(p, b, k), mixP(b, q, k), k);
}

/** The outward direction (away from the body) square to a limb. */
export function outward(limb: Limb, t: number): P {
  const a = along(limb.joints, t - 0.04);
  const b = along(limb.joints, t + 0.04);
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [((b[1] - a[1]) / d) * limb.side, (-(b[0] - a[0]) / d) * limb.side];
}

/** A place on or beside a limb: along it, then `off` units outwards. */
export function on(limb: Limb, t: number, off = 0): P {
  const p = along(limb.joints, t);
  const o = outward(limb, t);
  return [p[0] + o[0] * off, p[1] + o[1] * off];
}

const columns = new WeakMap<Profile, [(readonly [number, number])[], (readonly [number, number])[]]>();
function read(prof: Profile, t: number, k: 1 | 2): number {
  let c = columns.get(prof);
  if (!c) columns.set(prof, (c = [prof.map((r) => [r[0], r[1]] as const), prof.map((r) => [r[0], r[2]] as const)]));
  return table(c[k - 1], t);
}

/** How wide a limb is at a place, outside (1) or inside (2). */
export const wide = (prof: Profile, t: number, k: 1 | 2) => read(prof, t, k);

/** The outline of a limb between two places, from its widths. `hem` bows the ends (a sleeve or trouser end is round). */
export function limbShape(limb: Limb, prof: Profile, from: number, to: number, o: { hem?: number; steps?: number } = {}): P[] {
  const even = o.steps ?? 34;
  // (closer together round the joint, so a bent elbow or knee is a curve, with no flat sides)
  const ts = Array.from({ length: even + 1 }, (_, i) => lerp(from, to, i / even));
  for (let i = -10; i <= 10; i++) ts.push(1 + i * 0.022);
  const steps = ts.filter((t) => t >= from && t <= to).sort((a, b) => a - b);
  const n = steps.length - 1;
  const left: P[] = [];
  const right: P[] = [];
  for (const t of steps) {
    left.push(on(limb, t, read(prof, t, 1)));
    right.push(on(limb, t, -read(prof, t, 2)));
  }
  const end: P[] = [];
  if (o.hem) {
    const a = left[n];
    const b = right[n];
    const d = along(limb.joints, to);
    const e = along(limb.joints, to - 0.05);
    const l = Math.hypot(d[0] - e[0], d[1] - e[1]) || 1;
    const dir: P = [(d[0] - e[0]) / l, (d[1] - e[1]) / l];
    for (let i = 1; i < 8; i++) {
      const k = i / 8;
      const bow = Math.sin(k * Math.PI) * o.hem;
      const p = mixP(a, b, k);
      end.push([p[0] + dir[0] * bow, p[1] + dir[1] * bow]);
    }
  }
  return [...left, ...end, ...right.reverse()];
}

/** Widths with room to spare: a sleeve or trouser leg over the bare limb. */
export function easeBy(prof: Profile, out: (t: number) => number, inn: (t: number) => number = out): Profile {
  const ts = new Set<number>([...prof.map((r) => r[0]), 0.2, 0.45, 0.75, 1.05, 1.25, 1.6, 1.9]);
  return [...ts].sort((a, b) => a - b).map((t) => [t, read(prof, t, 1) + out(t), read(prof, t, 2) + inn(t)] as const);
}

/** Cloth over a limb doesn't follow every hollow: how far (0 … 1) it hangs straight across from one full part to the next. */
export function drape(prof: Profile, k: number): Profile {
  if (k <= 0) return prof;
  const hull = (c: 1 | 2) => {
    const top: (readonly [number, number])[] = [];
    for (const row of prof) {
      const p = [row[0], row[c]] as const;
      while (top.length > 1) {
        const [a, b] = top.slice(-2);
        if ((b[1] - a[1]) * (p[0] - a[0]) <= (p[1] - a[1]) * (b[0] - a[0])) top.pop();
        else break;
      }
      top.push(p);
    }
    return (t: number) => {
      let i = 1;
      while (i < top.length - 1 && top[i][0] < t) i++;
      const [x0, y0] = top[i - 1];
      const [x1, y1] = top[i];
      return lerp(y0, y1, clamp((t - x0) / (x1 - x0 || 1), 0, 1));
    };
  };
  const [o, n] = [hull(1), hull(2)];
  return prof.map(([t, a, b]) => [t, lerp(a, o(t), k), lerp(b, n(t), k)] as const);
}

// --- where the arm joins the trunk ---------------------------------------------------------------------

/** Places along a curve between two ends, pulled by two others. */
const bezier = (a: P, b: P, c: P, d: P, n = 7): P[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / (n + 1);
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
  });
const unit = (q: P): P => {
  const d = Math.hypot(q[0], q[1]) || 1;
  return [q[0] / d, q[1] / d];
};

/**
 * The line from the side of the neck, over the shoulder and down the outside
 * of the arm. Skin, shirts and sleeves all follow it (`lift` above it and
 * `ease` out from it), so they always meet in one clean curve.
 */
export function shoulderLine(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  const s = arm.side;
  const { m, neckW: n, shoulderX: sx, trap } = R;
  const man = R.sex === "m";
  const out = (t: number): P => on(arm, t, wide(arm.skin, t, 1) + ease);
  const high = Math.abs(arm.joints[1][1] - arm.joints[0][1]) < 14 || arm.joints[1][1] < arm.joints[0][1];
  // off the side of the neck, higher up the stronger the muscle there
  const top = R.T(s * (n + 0.5), m.neck - 6 - trap * 3.4 - lift);
  if (high) {
    // with the arm up, one hollow curve from the neck into the top of the arm
    const from = R.T(s * (n + 2.4 + trap * 1.2), m.neck - 0.6 - trap * 2 - lift);
    const to = out(0.36);
    const d = unit([arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]]);
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const c1: P = [from[0] + s * far * 0.42, from[1] + far * 0.2];
    const c2: P = [to[0] - d[0] * far * 0.45, to[1] - d[1] * far * 0.45];
    return [top, from, ...bezier(from, c1, c2, to), to, out(0.42)];
  }
  // the muscle between neck and shoulder: down the neck, then out in a hollow curve (fuller, the stronger it is) to the end of the collar bone…
  const end = R.T(s * lerp(n, sx, man ? 0.7 : 0.72), m.shoulder - (man ? 2.6 : 2.2) - trap * 0.6 - lift);
  const slope = man ? 0.36 : 0.4;
  const way1 = unit([s, slope]);
  const far1 = Math.hypot(end[0] - top[0], end[1] - top[1]);
  const c1: P = [top[0] + s * far1 * (0.06 + 0.16 * trap), top[1] + far1 * (0.34 - 0.08 * trap)];
  const c2: P = [end[0] - way1[0] * far1 * 0.46, end[1] - way1[1] * far1 * 0.46];
  // …then the round of the shoulder: it stands up a little out of that line (a strong one more), and turns down into the arm
  const to = out(0.33);
  const near = out(0.29);
  const way2 = unit([to[0] - near[0], to[1] - near[1]]);
  const cap = wide(arm.skin, 0.15, 1) / wide(arm.skin, 0.55, 1);
  const lifted = clamp((cap - 1.1) * 0.5 + trap * 0.22, 0, 0.34);
  const leave = unit([s, slope - lifted]);
  const [dx, dy] = [to[0] - end[0], to[1] - end[1]];
  const full = (man ? 0.55 : 0.52) + clamp((cap - 1.15) * 0.35, 0, 0.09);
  const h1 = Math.max(2, dx * leave[0] + dy * leave[1]) * full;
  const h2 = Math.max(2, dx * way2[0] + dy * way2[1]) * full;
  const c3: P = [end[0] + leave[0] * h1, end[1] + leave[1] * h1];
  const c4: P = [to[0] - way2[0] * h2, to[1] - way2[1] * h2];
  return [top, ...bezier(top, c1, c2, end), end, ...bezier(end, c3, c4, to, 11), to, out(0.36), out(0.4)];
}

/**
 * The line under a woman's arm (`ease` out from it), from its inside to the
 * side of the trunk: straight up to where the two meet, with just a small
 * round in the corner. So an arm held out leaves a high, narrow armpit, and
 * no web hangs from it down to the chest.
 */
function underArm(R: Rig, arm: Arm, ease: number): P[] {
  const s = arm.side;
  const m = R.m;
  const inside = (t: number): P => on(arm, t, -wide(arm.skin, t, 2) - ease);
  // (her chest is part of that side, and a gap too thin to see through is no gap)
  const out = (q: P) => (q[0] - R.T(0, q[1])[0]) * s - R.bw(Math.min(q[1], R.bustY)) - 1.4;
  const U = Math.hypot(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]);
  let t = 0.4;
  while (t > 0.06 && out(inside(t)) > 0) t -= 0.02;
  const corner = inside(t);
  const round = 3.8;
  const from = Math.min(0.4, t + round / U);
  const gap = Math.max(0, out(corner));
  // An arm held up comes down beside the trunk without meeting it: the line
  // goes on the way the arm does, a little less steeply, and into the side.
  const before = inside(t + 0.1);
  const steep = clamp((corner[1] - before[1]) / Math.max(0.5, Math.abs(corner[0] - before[0])), 0.35, 1.5);
  // (the side of her back, that is, straight up from the armpit: her chest only begins further down)
  const side = (y: number) => R.T(s * (R.back(m.armpit) - 0.4), y);
  const reach = gap ? Math.max(0, (corner[0] - side(corner[1] + gap)[0]) * s) : 0;
  const meet = corner[1] + reach * steep * 0.7;
  const low = Math.min(m.armpit + 1, meet + round);
  const to = gap ? side(low) : R.T(s * (R.back(m.armpit) - 1), low);
  const pull: P = gap ? side(Math.min(meet, low - 1.5)) : corner;
  const curve = [0.25, 0.5, 0.75].map((k): P => {
    const a = inside(from);
    const j = 1 - k;
    return [j * j * a[0] + 2 * j * k * pull[0] + k * k * to[0], j * j * a[1] + 2 * j * k * pull[1] + k * k * to[1]];
  });
  const line = [inside(0.4)];
  for (let q = 0.36; q > from + 0.02; q -= 0.04) line.push(inside(q));
  return [...line, inside(from), ...curve, to, ...(gap ? [R.T(s * (R.back(m.armpit) - 2), low)] : [])];
}
/** How low a woman's armpit is with her arm like this. */
const pitY = (R: Rig, arm: Arm) => {
  const line = underArm(R, arm, 0);
  return clamp(line[line.length - 1][1], R.m.shoulder + 7, R.m.armpit);
};

/** The part of the shoulder under that line, down to the armpit. */
export function yoke(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  const s = arm.side;
  const m = R.m;
  if (R.sex === "f") {
    const under = underArm(R, arm, ease);
    const low = under[under.length - 1][1];
    return [...shoulderLine(R, arm, lift, ease), ...under, R.T(s * R.neckW * 0.2, low), R.T(s * R.neckW * 0.2, m.neck - 2)];
  }
  // a man's armpit: the inside of the arm turns into his side in a round, the wider the further out the arm is
  const inside = (t: number): P => on(arm, t, -wide(arm.skin, t, 2) - ease);
  const from = inside(0.46);
  const to = R.T(s * (R.back(m.armpit + 5) - 0.6), m.armpit + 5);
  const pit = R.T(s * (R.back(m.armpit) - 1), m.armpit + 1);
  // (an arm at the side has no corner to round, nor one folded so its forearm comes up close under the armpit)
  const folded = [1.2, 1.4, 1.6, 1.8, 2].some((t) => {
    const q = on(arm, t);
    return Math.hypot(q[0] - pit[0], q[1] - pit[1]) < 26 * R.limbK && q[1] > pit[1];
  });
  if (!folded && (from[0] - to[0]) * s > 4) {
    const curve = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k): P => [(1 - k) ** 2 * from[0] + 2 * k * (1 - k) * pit[0] + k * k * to[0], (1 - k) ** 2 * from[1] + 2 * k * (1 - k) * pit[1] + k * k * to[1]]);
    return [...shoulderLine(R, arm, lift, ease), inside(0.42), ...curve, R.T(s * R.neckW * 0.2, m.armpit + 5), R.T(s * R.neckW * 0.2, m.neck - 2)];
  }
  return [...shoulderLine(R, arm, lift, ease), on(arm, 0.4, -wide(arm.skin, 0.4, 2) - ease), R.T(s * (R.back(m.armpit) - 1), m.armpit + 1), R.T(s * R.neckW * 0.2, m.armpit), R.T(s * R.neckW * 0.2, m.neck - 2)];
}

/** The seam of the shoulder, [y, how far from the middle]: down to where the inside of the arm leaves the trunk. */
function seamOf(R: Rig, arm: Arm): [number, number][] {
  const m = R.m;
  const sx = R.shoulderX;
  const q = on(arm, 0.37, -wide(arm.skin, 0.37, 2));
  const pit = Math.max(sx * 0.62, Math.min(R.back(m.armpit) - 0.6, (q[0] - R.T(0, q[1])[0]) * arm.side + 0.4));
  const low = R.sex === "f" ? pitY(R, arm) : m.armpit;
  return [[m.neck, sx * 0.93], [m.shoulder, sx * 0.9], [m.shoulder + 9 * ((low - m.shoulder) / (m.armpit - m.shoulder)), lerp(sx * 0.86, pit, 0.3)], [low, pit], [m.armpit + 6, pit]];
}
/** How far from the middle the shoulder's seam is at a height. */
export const seamAt = (R: Rig, arm: Arm, y: number) => table(seamOf(R, arm), y);
/** Which side of the shoulder's seam a place is on: true on the arm's. */
export function onArm(R: Rig, arm: Arm): (x: number, y: number) => boolean {
  const seam = seamOf(R, arm);
  const row = byRow((y: number) => [R.T(0, y)[0], table(seam, y)] as const);
  return (x, y) => {
    const [c, w] = row(y);
    return (x - c) * arm.side > w;
  };
}
/** The seam as a line, from the top of the shoulder to the armpit. */
export function armSeam(R: Rig, arm: Arm): P[] {
  const seam = seamOf(R, arm);
  const m = R.m;
  const low = seam[3][0];
  return smooth([m.shoulder - 3, m.shoulder + 4, lerp(m.shoulder, low, 0.61), low].map((y) => R.T(arm.side * table(seam, y), y)), false);
}

/** The line from the waist over the hip and down the outside of the thigh. */
export interface HipLine {
  pts: P[];
  /** Where the line is at a height, across the page. */
  x: (y: number) => number;
  /** On the body's side of it (true everywhere below its end, where the leg goes on alone). */
  inside: (x: number, y: number) => boolean;
  /** Right at the line. */
  near: (x: number, y: number, d: number) => boolean;
}
/**
 * One curve for the hip and the thigh, whichever way the leg goes: skin,
 * trousers and shorts are all cut from it (`prof` the leg's widths with their
 * room, `ease` the room at the hip), so hips and legs never show a corner.
 */
export function hipLine(R: Rig, leg: Leg, prof: Profile, ease: number): HipLine {
  const { m } = R;
  const s = leg.side;
  // (thighs that go forwards have no line in common with the hips)
  if (R.seat) return { pts: [], x: () => leg.joints[0][0], inside: () => true, near: () => false };
  const side = (y: number): P => R.T(s * (R.bw(y) + ease), y);
  const out = (t: number): P => on(leg, t, wide(prof, t, 1));
  const a = side(m.hipTop);
  const b = out(0.36);
  // the widest place of the hip: its own width, or further out on the way to a leg that's lifted aside
  const h = side(m.hip);
  const way1 = lerp(a[0], b[0], clamp((h[1] - a[1]) / (b[1] - a[1] || 1), 0, 1));
  const hip: P = [way1 + s * Math.max(1, (h[0] - way1) * s), h[1]];
  const pts = smooth([side(m.waist), side(lerp(m.waist, m.hipTop, 0.55)), a, hip, b, out(0.48), out(0.6)].map((q) => [q[0], q[1]] as const), false).filter((q, i, all) => i === 0 || q[1] > all[i - 1][1]);
  const end = b[1];
  const rows = pts.map((q) => [q[1], q[0]] as const);
  const x = (y: number) => {
    if (y <= rows[0][0]) return rows[0][1];
    let i = 1;
    while (i < rows.length - 1 && rows[i][0] < y) i++;
    const [y0, x0] = rows[i - 1];
    const [y1, x1] = rows[i];
    return lerp(x0, x1, clamp((y - y0) / (y1 - y0 || 1), 0, 1));
  };
  return { pts: pts.filter((q) => q[1] <= end), x, inside: (px, y) => y > end || (px - x(y)) * s <= 0, near: (px, y, d) => y <= end && Math.abs(px - x(y)) <= d };
}
/** The top of a thigh, from the hip's line in to the middle of the leg, down to `to` along it (above the end of short shorts). */
export function thighTop(leg: Leg, line: HipLine, from: number, to = 0.4): P[] {
  if (!line.pts.length) return [];
  const low = on(leg, to, 0)[1];
  return [...line.pts.filter((q) => q[1] >= from && q[1] <= low), on(leg, to, 0), on(leg, 0.02, 0)];
}

/** How far down a limb a place is (0 root, 1 joint, 2 end). */
export function limbT(l: Limb, x: number, y: number): number {
  const [a, b, c] = l.joints;
  const near = (p: P, q: P) => {
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), -0.2, 1.1);
    return { t, d: Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t) };
  };
  const u = near(a, b);
  const v = near(b, c);
  return u.d <= v.d ? Math.min(1, u.t) : 1 + Math.max(0, v.t);
}

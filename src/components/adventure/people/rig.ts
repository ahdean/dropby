/**
 * The body under the clothes: a skeleton with real proportions (about six and
 * a half heads tall), standing in a pose, with its weight on one leg, turned
 * a little the way the head looks. Everything else (skin, clothes, hair) is
 * drawn against its landmarks, so it all follows the build and the pose.
 *
 * Units: one unit is one pixel of the full-body picture. Upright places on
 * the trunk are given as (u, y): u from the middle of what's seen of it, y
 * down the page; `T` bends them to the pose. The trunk is round (round.ts), so
 * it can turn any way, and its shoulders further than its hips: `F(a, y)` is a
 * place on the side of it that we see, a from −1 (its left edge) to 1 (its
 * right one), and `C(k, y)` one k units beside the line down its middle.
 */
import type { ArmPose, PoseP, AngleP, Sex } from "@/lib/adventure/looks";
import type { Stance } from "@/lib/adventure/motions";
import type { Sway } from "@/lib/adventure/sway";
import { holdOf, type Dir, type HandShape, type LimbStance, type Spot } from "@/lib/adventure/motions";
import type { ArmsP, ChestP, LegsP, ShouldersP, WaistP } from "@/lib/adventure/shapes";
import { HAND_LENGTH } from "./hand";
import { byRow, add, clamp, lerp, mixP, smooth, smoothstep, table, type P, type Pt } from "./canvas";
import { depths, legDepth, placeOf, roundOf, roundTo, spreadTo, type Rounds, type Turn } from "./round";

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
  hand: PoseP["arms"][number]["hand"] | HandShape;
  /** Which way the fingers point and the back of the hand faces, in the round (right, down, towards us), when that's known. */
  hold?: LimbStance["hold"];
  /** Which way the hand points (radians from straight down, outwards). */
  handTurn: number;
  /** Lifted above the shoulder or in front of the face or hair. */
  raised: boolean;
  /** Behind them, with no more than a sliver of it to be seen: from this height down it isn't drawn. */
  gone?: number;
}
export interface Leg extends Limb {
  /** 0 the foot points at you, 1 sideways. */
  foot: number;
  /** The side the toes point to, when it isn't outwards. */
  toe?: -1 | 1;
  /** Which way the shin points (right, down, towards us), when it's known: a lifted foot goes with it. */
  way?: readonly [number, number, number];
  /** How high the foot is off the ground (of the leg's length). */
  off?: number;
}

export interface Rig {
  sex: Sex;
  m: Marks;
  /** Half the width of the bare trunk at a height, as it's seen (`side`: from its middle to its left edge, −1, or its right, 1). */
  bw: (y: number, side?: number) => number;
  T: (u: number, y: number) => P;
  F: (a: number, y: number, ease?: number) => P;
  /** On the side of the trunk we see, k units to the right of the line down its middle. */
  C: (k: number, y: number) => P;
  /** The same as F, as a share (−1 … 1) of the half-width on that side; `even`: spread evenly over all that's seen, for folds that go all round. */
  across: (a: number, y: number, even?: boolean) => number;
  /** How far round the trunk a place is (radians from the middle of the side we see), from its share of the half-width. */
  roundAt: (share: number, y: number) => number;
  /** A place in the body's own space: x to the right of the page from its middle when it isn't turned, z out from it to the front. */
  at: (x: number, z: number, y: number) => P;
  /** The cosine and sine of how far the trunk is turned at a height (its front to the right: a sine over 0). */
  facing: Turn;
  /** Seen from the side, or nearly: the shoulders are one in front of the other, and so are the hips. */
  aside: boolean;
  /** 0 straight on or a little turned, to 1 from about 40° round. */
  turned: number;
  hipsAside: boolean;
  /** A woman's chest, as two rounds. */
  chest: Rounds | null;
  /** How long hair hangs just then. */
  sway: Sway | null;
  /** How far the side of the body we see faces to one side: −1 left … 1 right. */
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
  /** From the middle to each shoulder, on the page. */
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
  /** How far a soft middle stands out to the sides at a height. */
  belly: (y: number) => number;
  limbK: number;
  handK: number;
  footK: number;
  /** From the hip to the ankle, straight. */
  legLen: number;
  /** How much higher their shoes hold them than flat ones. */
  lift: number;
  /** Seen from behind, and looking back at us over a shoulder. */
  rear?: boolean;
  over?: boolean;
  /** For cloth that hangs over legs that are in its way (`overLegs`): from a place on the page to where that bit of it is when it hangs straight down. */
  un?: (x: number, y: number) => P;
  /** How far such cloth has moved at most, how much width it has left, and where its hem ends on each side. */
  pulled?: { far: number; slack: number; ends: [P, P] };
  /** Sitting: the legs go out from under the trunk, rather than hang in line with it. */
  seat?: boolean;
}

/** The usual body's widths (half, in units): the shoulder's round, upper arm, elbow, forearm, wrist; thigh, knee, calf, ankle. */
const LIMBS = {
  m: { cap: 9.4, upper: 7.3, elbow: 5.6, fore: 6.5, wrist: 3.9, thigh: 14, knee: 7.9, calf: 9.9, ankle: 4.8 },
  // (a woman's arms: the outline of a scanned body's, a little slimmer beside her legs than the middle one of ANSUR II's women)
  f: { cap: 6.3, upper: 5.35, elbow: 4.3, fore: 4.95, wrist: 2.75, thigh: 13.3, knee: 7.2, calf: 8.2, ankle: 3.9 },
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
  if (sex === "f") {
    // the shoulder's muscle runs out halfway down in a long, shallow curve; the back of the arm is a little fuller than its front;
    // the elbow barely narrows it; and the forearm is fullest just below, higher on the outside
    const e = lerp(L.elbow * (p.elbow ?? 1) * k, Math.min(U, F), 0.3);
    return profile(
      [[0, D * 0.9], [0.13, D], [0.27, lerp(D, U, 0.42)], [0.4, U * (0.97 - 0.03 * b)], [0.6, U * (0.955 + 0.07 * b)], [0.8, lerp(U, e, 0.7)], [0.95, e * 0.99], [1.15, F * (1.05 + 0.04 * b)], [1.32, F * (0.98 + 0.02 * b)], [1.56, lerp(F, W, 0.46)], [1.8, lerp(F, W, 0.88)], [2.06, W]],
      [[0, D * 0.86], [0.15, D * 0.86], [0.34, U * 0.99], [0.55, U * (1.055 + 0.1 * b)], [0.77, lerp(U, e, 0.46) * (1 + 0.03 * b)], [0.97, e * 1.0], [1.22, F * (1.015 + 0.03 * b)], [1.42, F * 0.9], [1.62, lerp(F, W, 0.62)], [1.82, lerp(F, W, 0.93)], [2.06, W * 0.98]],
      0.05,
    );
  }
  return profile(
    [[0, D * 0.9], [0.15, D], [0.32, lerp(D, U, 0.6)], [0.42, U * (0.98 - 0.06 * b)], [0.62, U * (1 + 0.1 * b)], [0.82, lerp(U, E, 0.6) * (1 + 0.03 * b)], [1, E * 1.02], [1.24, F * (1.04 + 0.03 * b)], [1.5, lerp(F, W, 0.4)], [1.78, lerp(F, W, 0.88)], [2.06, W]],
    [[0, D * 0.86], [0.15, D * 0.86], [0.34, U * (0.97 - 0.02 * b)], [0.58, U * (1.01 + 0.17 * b)], [0.8, lerp(U, E, 0.55) * (1 + 0.05 * b)], [1, E * 0.97], [1.26, F * (0.98 + 0.03 * b)], [1.52, lerp(F, W, 0.44)], [1.78, lerp(F, W, 0.9)], [2.06, W * 0.98]],
    0.05,
  );
}

/**
 * An arm's widths when it's bent: the elbow's bone stands out at the corner,
 * with the arm running straight to it from both sides, and inside the bend
 * the upper arm's muscle and the forearm's are a little fuller.
 */
function flexed(prof: Profile, joints: readonly [P, P, P], side: number, sex: Sex): Profile {
  const [a, b, c] = joints;
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const k = smoothstep((Math.abs(turn) - 0.28) / 1.1);
  if (k <= 0 || Math.hypot(ux, uy) < 6 || Math.hypot(vx, vy) < 6) return prof;
  const f = sex === "f" ? 1 : 0.7;
  const elbow = (read(prof, 1, 1) + read(prof, 1, 2)) / 2;
  const hump = (t: number, at: number, r: number) => Math.exp(-(((t - at) / r) ** 2));
  const outside = (t: number) => elbow * f * k * (0.27 * hump(t, 1.005, 0.05) - 0.07 * hump(t, 0.84, 0.07) - 0.05 * hump(t, 1.17, 0.07));
  const inside = (t: number) => elbow * f * k * (0.09 * hump(t, 0.62, 0.17) + 0.08 * hump(t, 1.25, 0.13) - 0.06 * hump(t, 0.97, 0.08));
  const [out, inn] = turn * side > 0 ? [outside, inside] : [inside, outside];
  const ts = [...new Set([...prof.map((r) => r[0]), 0.9, 0.93, 0.955, 0.98, 1.005, 1.03, 1.055, 1.08, 1.11])].sort((p, q) => p - q);
  return ts.map((t) => [t, read(prof, t, 1) + out(t), read(prof, t, 2) + inn(t)] as const);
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
    width: { neck: 6.5, armpit: 20.2, chest: 21.4, under: 18.2, waist: 16.3, hip: 25.4 },
    shoulderX: 25.4,
    hipX: 12.6,
    hipY: 199,
    neckW: 5.9,
    // (her wrists hang level with the top of her legs)
    upper: 45,
    fore: 39.5,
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

/** Whether someone turned this far (degrees) has their back to us. */
export const behindUs = (deg: number): boolean => Math.abs(((((deg + 180) % 360) + 360) % 360) - 180) > 100;

/** Whether a shin goes straight away from us, behind its own knee: then the knee is the end of the leg we see, with the foot under it. */
export const folded = (leg: Leg): boolean => {
  const [, k, a] = leg.joints;
  const [r] = leg.joints;
  return !!leg.way && leg.way[2] < -0.55 && Math.hypot(a[0] - k[0], a[1] - k[1]) < Math.hypot(k[0] - r[0], k[1] - r[1]) * 0.42;
};

/** The size of someone's feet: units of their shoes to units of the picture. */
export const footSize = (sex: Sex, footK: number) => (sex === "m" ? 1.14 : 1) * footK;

/** `stance` puts the arms and legs where a motion has them (instead of the pose's own places); `lift` is how much higher their shoes hold their ankles. */
export function makeRig(sex: Sex, shape: Shape, pose: PoseP, angle: AngleP & { over?: boolean }, stance?: Stance, lift = 0): Rig {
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
  const flat = (y: number) => table(widths, y);
  // --- turned: how far, at each height (the shoulders can lead the hips) ---
  const yaw = angle.yaw ?? 0;
  // (a woman standing for her picture faces us and only her head turns, unless her body is turned too, so both sides of her chest, her neckline and her buttons are alike)
  const slight = stance || (woman && !pose.body) ? 0 : clamp(yaw * 0.8 + (pose.turn ?? 0), -1, 1) * 17;
  const own = pose.body ?? 0;
  // (a look to the side never turns someone who's side on right round)
  const hipsAt = stance ? stance.body : Math.abs(own) <= 90 ? clamp(own + slight, -90, 90) : own + slight;
  const twist = stance ? stance.twist : pose.twist ?? 0;
  const rear = behindUs(hipsAt);
  const facing: Turn = byRow((y: number) => {
    const a = (hipsAt + twist * (1 - smoothstep((y - m.under + 4) / (m.hipTop - m.under + 4)))) * RAD;
    return [Math.cos(a) * (rear ? -1 : 1), Math.sin(a)] as const;
  });
  const [cosS, sinS] = facing(m.shoulder);
  const [cosH, sinH] = facing(m.crotch);
  const legK = (lP.thigh ?? 1) * wk;
  const seat = (wP.seat ?? 1) * lerp(1, hip / B.width.hip / wk, 0.5) * lerp(1, legK / wk, 0.5);
  const deepBy = depths({ sex, m, size: wk, ribs: (lerp(1, chest / B.width.chest / wk, 0.4) + lerp(1, ribs / B.width.under / wk, 0.4)) / 2, waist: lerp(1, waist / B.width.waist / wk, 0.72), hips: lerp(1, hip / B.width.hip / wk, 0.6), seat, lift: wP.lift ?? 0, soft, pecs: cP.pecs ?? 0, deep: cP.deep ?? 1 });
  // her chest from the side: this far in front of her ribs
  const proud = (3.3 + 2.7 * bust ** 1.1) * lerp(1, cP.deep ?? 1, 0.4) * wk;
  const rounds: Rounds | null = woman ? { x: chestW / 2, z: deepBy.front(bustY) + proud - chestW / 2, r: chestW / 2, y: bustY, down: bustR, full } : null;
  const trunk = roundOf({ w: flat, front: deepBy.front, behind: deepBy.behind, turn: facing, rear, chest: rounds });
  const back = trunk.ribs;
  const bw = trunk.half;
  // what the trunk measures straight on, for places that go by it
  const plain = roundOf({ w: flat, front: deepBy.front, behind: deepBy.behind, turn: () => [1, 0], rear: false, chest: rounds }).half;
  const over = roundOf({ w: plain, front: deepBy.front, behind: deepBy.behind, turn: facing, rear, chest: rounds });
  // the trunk bends between tilted shoulders and tilted hips
  const sway = sex === "f" ? 1.2 : 0.8;
  // (a woman's shoulders tilt less than her hips, so both sides of her chest are at one height)
  const st = (pose.shoulders ?? 0) * RAD * (sex === "f" && !stance ? 0.5 : sway);
  const ht = (pose.hips ?? 0) * RAD * sway;
  const sx = (pose.leanX ?? 0) * sway;
  const hx = (pose.hipX ?? 0) * sway;
  const push = stance?.push;
  const bendTo = (x: number, y: number): P => {
    const k = smoothstep((y - m.shoulder) / (m.hip - m.shoulder));
    const [c, s] = facing(y);
    const tilt = lerp(st, ht, k) * (stance ? 1 : c);
    // (leaning forwards, or a chest or hips pushed out, show from the side)
    const fwd = push ? s * (push[0] * (1 - k) + push[1] * Math.exp(-(((y - m.under + 4) / 17) ** 2)) + push[2] * smoothstep((y - m.waist + 6) / 20)) : 0;
    return [CX + lerp(sx, hx, k) + fwd + x * Math.cos(tilt), y + x * Math.sin(tilt)];
  };
  const T = (u: number, y: number): P => bendTo(trunk.mid(y) + u, y);
  const at = (x: number, z: number, y: number): P => {
    const [c, s] = facing(y);
    return bendTo(x * c + z * s, y);
  };
  const turn = clamp((rear ? -sinS : sinS) / Math.sin(17 * RAD), -1, 1);
  const across = (a: number, y: number, even = false): number => {
    const v = clamp(a, -1, 1);
    const dir = v < 0 ? -1 : 1;
    const x = (over.over((even ? spreadTo : roundTo)(v, over.ends(y)), y) - trunk.mid(y)) / (bw(y, dir) || 1);
    const k = smoothstep((Math.abs(v) - 0.76) / 0.24);
    return clamp(lerp(x, v < 0 ? -1 : 1, k), -1, 1);
  };
  const F = (a: number, y: number, ease = 0): P => {
    const q = across(a, y);
    return T((bw(y, q) + ease) * q, y);
  };
  const C = (k: number, y: number): P => {
    const x = over.over(Math.asin(clamp(k / plain(y), -1, 1)), y) - trunk.mid(y);
    const dir = x < 0 ? -1 : 1;
    return T(dir * Math.min(Math.abs(x), bw(y, dir) - 0.8), y);
  };
  const roundAt = (share: number, y: number) => placeOf(share, over.ends(y));
  // a round middle hangs a little below the waist, more on the side we're turned to
  const belly = (y: number) => (soft ? soft * (sex === "m" ? 4.2 : 2.4) * Math.exp(-(((y - m.waist - 5) / 15) ** 2)) * 0.75 * facing(y)[0] ** 2 : 0);

  const headK = (B.head / 100) * hf ** 0.4 * shape.head;
  const roll = ((angle.roll ?? 0) + (pose.headRoll ?? 0)) * RAD;
  const nape = T(0, m.neck - 5 - (sP.long ?? 0) * hf);
  // (a neck leans forwards, so from the side the head is a little in front of it)
  const chin: P = [nape[0] + yaw * 1.5 + (pose.headX ?? 0) * Math.abs(cosS) + sinS * (sex === "m" ? 4.4 : 3.4) * hf, nape[1] - (sex === "m" ? 3.8 : 3) * hf];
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
  const rootY = m.shoulder + (sex === "m" ? 5.6 : 4) * hf;
  // (a pose turned round is worked out in the round, one slightly turned as it's drawn from the front)
  const solid = !stance && Math.abs(sinS) + (rear ? 1 : 0) > 0.34;
  const arms = ([-1, 1] as const).map((s, i): Arm => {
    // (from behind, someone's right arm is on the right of the picture)
    const p = pose.arms[solid && rear ? 1 - i : i];
    let root = at(s * shoulderX, sex === "m" ? 2 : 0, rootY);
    const far = 1;
    if (p.as?.to && !stance) return inTheRound(p, s, root, { hand: p.as.hand ?? "relaxed", to: p.as.to, by: p.as.off, hold: holdOf(p.as, rear ? (-s as -1 | 1) : s, Math.atan2(sinS, cosS), [0, -1]) });
    if (solid) return inTheRound(p, s, root);
    // (a hand of someone moving that goes to their face, or in front of them)
    if (stance?.arms[i].to) return inTheRound({ up: 0, fore: 0, hand: "open", raised: false }, s, root, stance.arms[i]);
    let elbow: P;
    let wrist: P;
    if (stance) {
      const q = stance.arms[i];
      elbow = [root[0] + q.a[0] * U, root[1] + q.a[1] * U];
      wrist = [elbow[0] + q.b[0] * FO, elbow[1] + q.b[1] * FO];
      // a hand that hangs keeps clear of the hips
      const low = smoothstep((wrist[1] - m.waist) / (m.hip - m.waist));
      const clear = Math.max(0, hip + L.fore * (aP.fore ?? 1) * wk + (sex === "f" ? 4 : 1.5) - ((wrist[0] - T(0, m.hip)[0]) * s) / Math.max(0.4, Math.abs(cosS))) * low * Math.abs(cosS) ** 1.5;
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
    // A forearm folded back right behind its own upper arm would leave nothing to see but the elbow, like a stump: it's
    // turned out from behind it, up or away from the body.
    if (stance && !stance.arms[i].front) {
      const back = Math.atan2(root[1] - elbow[1], root[0] - elbow[0]);
      const fore = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]);
      const apart = Math.atan2(Math.sin(fore - back), Math.cos(fore - back));
      const most = 40 * RAD;
      const long = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
      if (Math.abs(apart) < most) {
        const to = [1, -1].map((k): P => [elbow[0] + Math.cos(back + k * most) * long, elbow[1] + Math.sin(back + k * most) * long]);
        const clear = (q: P) => (q[0] - root[0]) * s - q[1];
        wrist = clear(to[0]) > clear(to[1]) ? to[0] : to[1];
      }
    }
    if (stance && (!rear || stance.over)) [elbow, wrist] = pastFace(root, elbow, wrist, stance.arms[i].front);
    // (a raised arm takes the shoulder up with it)
    const rise = clamp((root[1] - elbow[1]) / U, 0, 1);
    if (rise > 0) root = [root[0] - s * rise * 2.4, root[1] - rise * 6.5];
    // (a hand that comes back up in front of its own arm has its fingers together)
    const [u, v] = [[elbow[0] - root[0], elbow[1] - root[1]], [wrist[0] - elbow[0], wrist[1] - elbow[1]]];
    const folds = stance && stance.arms[i].front && !stance.arms[i].hold && stance.arms[i].hand === "open" && u[0] * v[0] + u[1] * v[1] < -0.2 * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]);
    return { side: s, joints: [root, elbow, wrist], skin: armSkin(), front: stance ? stance.arms[i].front : p.front ?? (s * turn <= 0 || p.hand === "relaxed"), hand: folds ? "relaxed" : stance ? stance.arms[i].hand : p.hand, handTurn: stance ? Math.atan2((wrist[0] - elbow[0]) * s, wrist[1] - elbow[1]) : p.handTurn !== undefined ? p.handTurn * RAD : Math.atan2((wrist[0] - elbow[0]) * s, wrist[1] - elbow[1]), raised: stance ? stance.arms[i].front && wrist[1] < m.shoulder : p.raised ?? false, ...(stance?.arms[i].hold ? { hold: stance.arms[i].hold } : {}) };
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
  for (const l of arms) l.skin = flexed(l.skin, l.joints, l.side, sex);
  /**
   * From the side, an arm that's up keeps clear of the face: overhead, the
   * nearer one goes up past the ear; a hand at the height of the face is in
   * front of it, or behind it if it's further back than the ear.
   */
  function pastFace(root: P, elbow: P, wrist: P, near: boolean): [P, P] {
    if (Math.abs(sinS) < 0.5) return [elbow, wrist];
    const dir = Math.sign(sinS);
    const eyes = H(0, 58);
    const [crown, jaw] = [H(0, 0)[1], H(0, 100)[1]];
    /** How far ahead of the middle of the face. */
    const on = (x: number) => (x - eyes[0]) * dir;
    if (wrist[1] < crown + 4) {
      if (!near) return [elbow, wrist];
      const [from, to] = elbow[1] > eyes[1] ? [elbow, wrist] : [root, elbow];
      const x = lerp(from[0], to[0], clamp((eyes[1] - from[1]) / (to[1] - from[1] || 1), 0, 1));
      const by = on(x) + 25 * headK;
      if (by <= 0 || on(x) > 46 * headK) return [elbow, wrist];
      const k = clamp((root[1] - elbow[1]) / (U * 0.5), 0.3, 1);
      return [[elbow[0] - dir * by * k, elbow[1]], [wrist[0] - dir * by, wrist[1]]];
    }
    if (wrist[1] > jaw + 6) return [elbow, wrist];
    const behind = on(wrist[0]) < -14 * headK ? -1 : 1;
    const by = (50 * headK + 3 - on(wrist[0]) * behind) * behind;
    if (by * behind <= 0) return [elbow, wrist];
    const w: P = [wrist[0] + dir * by, wrist[1]];
    // (the elbow follows, no further from the shoulder or the hand than the arm is long)
    let e: P = [elbow[0] + dir * by * 0.7, elbow[1]];
    for (let q = 0; q < 3; q++) {
      const a = Math.hypot(e[0] - root[0], e[1] - root[1]);
      if (a > U) e = [root[0] + ((e[0] - root[0]) * U) / a, root[1] + ((e[1] - root[1]) * U) / a];
      const b = Math.hypot(e[0] - w[0], e[1] - w[1]);
      if (b > FO) e = [w[0] + ((e[0] - w[0]) * FO) / b, w[1] + ((e[1] - w[1]) * FO) / b];
    }
    return [e, w];
  }
  /** An arm of a pose that's turned: where it is in the round (across the page, down it, and towards us), and so how it looks from here. */
  function inTheRound(p: ArmPose, s: -1 | 1, root: P, moving?: Pick<LimbStance, "hand" | "hold" | "to" | "by">): Arm {
    type V = readonly [x: number, y: number, near: number];
    // (a place on the body, and a way from it: x outwards to this side, z to the front)
    const see = (x: number, z: number, y: number): V => {
      const [c, sn] = facing(y);
      return [at(x, z, y)[0], y, (rear ? -1 : 1) * (z * c - x * sn)];
    };
    const go = (from: V, x: number, down: number, z: number): V => [from[0] + s * x * cosS + z * sinS, from[1] + down, from[2] + (rear ? -1 : 1) * (z * cosS - s * x * sinS)];
    const R0: V = [root[0], root[1], (rear ? -1 : 1) * -s * shoulderX * sinS];
    let elbow: V;
    let wrist: V;
    const [u0, f0] = [U, FO];
    /** Where a moving hand goes: by the face, or in front of the trunk, and so far off from there. */
    const spot = (to: Spot, [out, up, ahead]: Dir): V => {
      const face = (x: number, y: number, down: number): V => { const q = H(yaw * (y < 80 ? 22 : 14) + s * x * lerp(0.3, 1, Math.abs(cosS)), y); return [q[0], q[1] + down * hf, (rear ? -1 : 1) * 15 * cosS]; };
      const before = (x: number, y: number, z: number): V => see(s * x, deepBy.front(y) + z * wk, y);
      const from: V = {
        chin: () => face(15, 100, 13),
        mouth: () => face(9, 88, 20),
        brow: () => face(24, 62, 0),
        chest: () => before(0, lerp(m.chest, m.under, 0.8), 24),
        belly: () => before(9, lerp(m.waist, m.hipTop, 0.3), 5),
        elbow: () => before(0, lerp(m.under, m.waist, 0.72), 9),
      }[to]();
      // (a face is never seen quite from the side, so in front of it isn't as far across as it is for the trunk)
      return to === "chin" || to === "mouth" || to === "brow" ? [from[0] + s * out * cosS + ahead * sinS * 0.3, from[1] - up, from[2] + (rear ? -1 : 1) * ahead] : go(from, out, -up, ahead);
    };
    const folded = p.to === "across" || p.to === "under" || p.to === "tuck" || (p.to === "guard" && p.hand === "tucked");
    if (p.to || moving) {
      const front = (y: number) => deepBy.front(y) + 5 * wk;
      const w = (y: number) => plain(y);
      const head = (x: number, y: number, near: number): V => [...H(x, y), near] as unknown as V;
      const y1 = lerp(m.under, m.waist, 0.4);
      let goal: V = moving ? spot(moving.to!, moving.by ?? [0, 0, 0]) : {
        pocket: () => see(s * (w(m.hip) - 1), 5, lerp(m.hipTop, m.hip, sex === "m" ? 1 : 0.72)),
        hip: () => see(s * (w(lerp(m.waist, m.hipTop, 0.75)) + 3), 1, lerp(m.waist, m.hipTop, 0.5)),
        // (looking back at us, the back of the head is on the side their face isn't)
        behind: () => (angle.over ? head(s * 6 - Math.sign(yaw) * 20, 44, 12) : head(s * 13 * cosS - sinS * 14, 46, rear ? 12 : -9)),
        crown: () => head(s * 12 * cosS - sinS * 4, -3, 0),
        chin: () => { const c = H(s * 5 * cosS + sinS * 12, 104); return [c[0], c[1] + 8, rear ? -12 : 10] as const; },
        clasp: () => see(s * 6, front(m.hipTop) + 1, lerp(m.hipTop, m.hip, 0.55)),
        back: () => see(s * 9, -deepBy.behind(m.hipTop) - 4, m.hipTop),
        across: () => see(-s * (pit - 9), front(y1), lerp(m.under, m.waist, 0.5)),
        under: () => see(-s * shoulderX * 0.6, front(y1) - 1, lerp(m.under, m.waist, 0.32)),
        tuck: () => see(-s * (shoulderX * 0.6 - 6), front(m.chest), lerp(m.chest, m.under, 0.85)),
        guard: () => see(-s * w(m.under) * 0.2, front(y1), lerp(m.under, m.waist, 0.45)),
        strap: () => see(s * pit * 0.44, front(m.chest), m.chest - 1),
      }[p.to!]() as V;
      // arms folded across, from the side: the further one ends out of sight behind the nearer
      if (folded && Math.abs(sinS) > 0.8 && s * sinS > 0) goal = go(goal, 0, 0, -12);
      // the elbow goes where elbows do: down, a little out, and back
      const d: V = [goal[0] - R0[0], goal[1] - R0[1], goal[2] - R0[2]];
      const len = Math.hypot(...d) || 1;
      const k = Math.max(1, (len * 1.01) / (u0 + f0));
      const [a, b] = [u0 * k, f0 * k];
      const along0 = clamp((a * a - b * b + len * len) / (2 * len), -a, a);
      const h = Math.sqrt(Math.max(0, a * a - along0 * along0));
      const n = d.map((v) => v / len) as unknown as V;
      const high = p.to === "behind" || p.to === "crown";
      // (from the side, the elbow of an arm bent back over the head is behind the ear, clear of the face)
      const lie = moving && ({ chin: [0.24, 1, 0.3], mouth: [0.4, 1, 0.1], brow: [0.24, 1, 0.1], chest: [0.42, 1, -0.35], belly: [1, 0.35, -0.5], elbow: [0.4, 1, -0.2] } as const)[moving.to!];
      const pole = lie ? go([0, 0, 0], lie[0], lie[1], lie[2]) : go([0, 0, 0], high ? 1 : p.to === "hip" ? 0.9 : 0.55, high ? 0.1 : 0.45, high ? 0.35 - 1.1 * sinS * sinS : p.to === "hip" || p.to === "back" ? -0.75 : -0.2);
      const dot = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2];
      const q = pole.map((v, j) => v - dot * n[j]);
      const ql = Math.hypot(...q) || 1;
      elbow = R0.map((v, j) => v + n[j] * along0 + (q[j] / ql) * h) as unknown as V;
      wrist = goal;
    } else {
      const hang = p.hand === "relaxed" && !p.raised && Math.abs(p.fore) < 12 && p.up < 16;
      // (it hangs clear of the hips, and a little in front)
      const clear = hang ? clamp((hip + 5 - shoulderX) / (U + FO) / RAD, 0, 9) : 0;
      const bone = (deg: number, k: number, long: number, fwd: number): readonly [number, number, number] => {
        const flatK = Math.min(1, k);
        // (a nearer arm that's lifted keeps out of the way of the face)
        const z = Math.sqrt(Math.max(0, 1 - flatK * flatK)) * (p.raised && s * sinS < -0.3 ? 0.2 : 1) + fwd;
        return [Math.sin(deg * RAD) * flatK * long, Math.cos(deg * RAD) * flatK * long, z * long];
      };
      const e = bone(p.up + clear, p.kUp ?? 1, U, hang ? -0.03 : 0.1);
      elbow = go(R0, e[0], e[1], e[2]);
      const w = bone(p.fore + clear * 0.4, p.kFore ?? 1, FO, hang ? 0.13 : 0.2);
      wrist = go(elbow, w[0], w[1], w[2]);
      // (nobody reaches out of the picture: an arm that would points at us, or away, instead)
      const past = Math.abs(wrist[0] - CX) + HAND_LENGTH[sex] * (aP.hand ?? 1) * wk * (p.hand === "fist" ? 0.6 : 0.95) * Math.min(1, Math.abs(wrist[0] - elbow[0]) / FO + 0.2);
      if (past > 97) {
        const room = Math.abs(R0[0] - CX);
        const k = clamp((97 - room) / (past - room), 0.3, 1);
        [elbow, wrist] = [elbow, wrist].map((v): V => [R0[0] + (v[0] - R0[0]) * k, v[1], v[2]]) as [V, V];
      }
    }
    const near = (elbow[2] + wrist[2] * 1.4) / 2.4;
    const [e, w]: [P, P] = [[elbow[0], elbow[1]], [wrist[0], wrist[1]]];
    const rise = clamp((root[1] - e[1]) / U, 0, 1);
    const from: P = rise > 0 ? [root[0] - s * rise * 2.4 * cosS, root[1] - rise * 6.5] : root;
    const front = p.to === "behind" ? rear || R0[2] > 4 : p.to === "chin" && rear ? false : near > (rear ? 2 : -2.5) || (R0[2] > 6 && near > -8);
    // (a hand that holds the other arm goes round it, towards their back)
    const handTurn = folded ? Math.atan2(-0.6 * Math.abs(cosS) - 0.7 * sinS * s, -0.3) : p.handTurn !== undefined && Math.abs(cosS) > 0.6 ? p.handTurn * RAD : Math.atan2((w[0] - e[0]) * s, w[1] - e[1]);
    if (moving) return { side: s, joints: [from, e, w], skin: armSkin(), front: rear ? false : front, hand: moving.hand, hold: moving.hold, handTurn: Math.atan2((w[0] - e[0]) * s, w[1] - e[1]), raised: front && !rear && w[1] < m.shoulder };
    const hand = p.hand === "pocket" && !front ? "relaxed" : folded && Math.abs(sinS) > 0.8 ? (s * sinS > 0 ? "behind" : "fist") : p.hand;
    return { side: s, joints: [from, e, w], skin: armSkin(), front, hand, handTurn, raised: (p.raised ?? false) && front && p.to !== "behind" };
  }
  /** Where a hand goes that holds something of the body's own. */
  function reach(to: NonNullable<ArmPose["to"]>, s: -1 | 1): P {
    const hand = LIMBS[sex].wrist * (aP.wrist ?? 1);
    switch (to) {
      case "pocket":
        // (a man's shirt hangs lower, and his pockets with it)
        return T(s * (bw(m.hip) + (sex === "m" ? 2 : 1.6) - hand), sex === "m" ? m.hip : lerp(m.hipTop, m.hip, 0.72));
      case "hip":
        return T(s * (bw(lerp(m.waist, m.hipTop, 0.75)) + belly(m.waist) + 4), lerp(m.waist, m.hipTop, 0.5));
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
        return T(-s * (woman ? shoulderX * 0.74 : Math.min(shoulderX * 0.74, bw(m.under) * 0.78)), lerp(m.under, m.waist, 0.32));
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
  /** A leg's outline as it's seen: its sides from the front, its front and back from the side, and something of each between. */
  // (from the side an arm is fuller at the shoulder and above the elbow than from the front, the more so the nearer the top)
  function armSkin(): Profile {
    const flatOne = armProfile(sex, aP, cap, upper, wk);
    const k = sinS * sinS;
    return k < 0.03 ? flatOne : flatOne.map(([t, a, b]) => { const f = 1 + k * table([[0, 0.2], [0.2, 0.2], [0.5, 0.12], [1, 0.04], [1.3, -0.04], [1.7, 0], [2, 0.08]], t); return [t, a * f, b * f] as const; });
  }
  const legSkin = (s: -1 | 1): Profile => {
    const flatOne = legProfile(sex, lP, hip - hipX, wk, thigh);
    if (Math.abs(sinH) < 0.05) return flatOne;
    const k = { thigh: thigh / (L.thigh * wk), knee: lP.knee ?? 1, calf: lP.calf ?? 1, ankle: lP.ankle ?? 1, seat };
    const [c, sn] = [cosH, Math.abs(sinH)];
    const faces = s * sinH > 0;
    const seen = (w: number, t: number, front: boolean) => Math.hypot(w * c, legDepth(sex, t, front ? "front" : "back", k) * wk * sn) * (1 + 0.24 * (c * sn) ** 2);
    return flatOne.map(([t, out, inn]) => [t, seen(out, t, faces), seen(inn, t, !faces)] as const);
  };
  const legs = ([-1, 1] as const).map((s, i): Leg => {
    const p = pose.legs[solid && rear ? 1 - i : i];
    const root = at(s * hipX, 0, up(B.hipY));
    const thighLen = thighLong;
    const shin = m.ankle - m.knee;
    if (stance) {
      const q = stance.legs[i];
      // (a woman's thighs lean in here too, while they hang down)
      const lean = stance.sits ? 0 : s * Math.sin(converge * RAD) * Math.max(0, q.a[1]) * Math.abs(cosH);
      const k: P = [root[0] + (q.a[0] - lean) * thighLen, root[1] + q.a[1] * thighLen];
      const a: P = [k[0] + q.b[0] * shin, k[1] + q.b[1] * shin];
      return { side: s, joints: [root, k, a], skin: legSkin(s), front: q.front, foot: q.foot, toe: q.toe, way: q.way, off: q.off };
    }
    // knees that lean in or out: the feet stay where they are
    const lean = lP.lean ?? 0;
    const knee = add(root, way(swing[i] + spread - together - lean, s, thighLen * (p.kUp ?? 1)));
    if (solid) {
      // turned: what goes out to the side is seen less, and what comes forwards more; from the side one foot is a little ahead of the other
      const ahead = (s * sinH > 0 ? 1 : -1) * 5 * Math.abs(sinH);
      const bone = (deg: number, k: number, long: number, fwd: number): P => { const q = Math.min(1, k); return [s * Math.sin(deg * RAD) * q * long * cosH + (Math.sqrt(Math.max(0, 1 - q * q)) + Math.sin(fwd * RAD)) * long * sinH, Math.cos(deg * RAD) * q * long * Math.cos(fwd * RAD)]; };
      const kn = add(root, bone(swing[solid && rear ? 1 - i : i] + spread - together - lean, p.kUp ?? 1, thighLen, ahead + 1.5));
      const an = add(kn, bone((woman ? straighter(p.low) : p.low) + (lean * thighLen) / shin, p.kLow ?? 1, shin, ahead * 0.6 - 1.5 - (p.kUp && p.kUp < 0.97 ? Math.acos(p.kUp) / RAD * 1.5 : 0)));
      const near = -s * sinH * (rear ? -1 : 1) > 0.05;
      return { side: s, joints: [root, kn, [an[0], p.lift ? an[1] - p.lift : m.ankle + (p.drop ?? 0) * Math.abs(cosH)]], skin: legSkin(s), front: Math.abs(sinH) > 0.3 ? near : p.front ?? s > 0, foot: Math.max(0.2, Math.abs(sinH), (p.foot ?? 0.55) * Math.abs(cosH) * 0.7), toe: Math.abs(sinH) > 0.3 ? (sinH > 0 ? 1 : -1) : s };
    }
    // (shins come back out, so the feet stay under the hips)
    const ankleX = add(knee, way((woman ? straighter(p.low) : p.low) + together * (woman ? 0 : 0.3) + (lean * thighLen) / shin, s, shin * (p.kLow ?? 1)));
    const ankle: P = [ankleX[0], p.lift ? ankleX[1] - p.lift : m.ankle + (p.drop ?? 0)];
    return { side: s, joints: [root, knee, ankle], skin: legSkin(s), front: p.front ?? s * turn <= 0, foot: p.foot ?? 0.55 };
  }) as [Leg, Leg];

  // a thigh lifted out to the side: its underside comes out of the seat in a curve
  if (stance && !stance.sits)
    for (const l of legs) {
      const [hip0, knee0] = l.joints;
      const lifted = smoothstep((0.62 - (knee0[1] - hip0[1]) / thighLong) / 0.4);
      if (lifted <= 0) continue;
      const under = outward(l, 0.3)[1] > 0 ? 1 : 2;
      const seatY = at(0, 0, m.crotch)[1] + (rear || Math.abs(sinH) > 0.5 ? -5 : 1);
      const skin = l.skin;
      const w = (t: number): readonly [number, number, number] => {
        const [a, b] = [wide(skin, t, 1), wide(skin, t, 2)];
        const own = under === 1 ? a : b;
        const down = Math.abs(outward(l, t)[1]);
        const room = Math.max(4, (seatY - along(l.joints, t)[1]) / Math.max(0.3, down));
        const to = lerp(own, lerp(Math.min(own, room), own, smoothstep(t / 0.5)), lifted);
        return under === 1 ? [t, to, b] : [t, a, to];
      };
      l.skin = [...[0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36, 0.42].map(w), ...skin.filter((r) => r[0] >= 0.48)];
    }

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
    sex, m, bw, T, F, C, across, roundAt, at, facing, aside: Math.abs(cosS) < 0.6, turned: smoothstep((Math.abs(sinS) - 0.34) / 0.3), hipsAside: Math.abs(cosH) < 0.72, chest: rounds, sway: stance?.hair ?? pose.hair ?? null, turn, yaw, pitch: angle.pitch ?? 0, H, headK, headRoll: roll, arms, legs, shoulderX: Math.max(shoulderX * Math.abs(cosS), trunk.ribs(m.shoulder + 5) * 0.92 * Math.min(1, Math.abs(sinS) * 2)), neckW, nape: H(-6.5 * yaw, 76), napeW: Math.min(neckW, headK * (sex === "m" ? 24 : 20)) * 0.94,
    bust, bustY, bustR, full, back, deep: cP.deep ?? 1, pecs: cP.pecs ?? 0, abs: wP.abs ?? 0, armCut: aP.cut ?? 0, legCut: lP.cut ?? 0, trap: sP.trap ?? 0, bone: sP.bone ?? 0, soft, belly, limbK,
    handK: (aP.hand ?? 1) * wk,
    footK: (lP.foot ?? 1) * wk,
    legLen,
    lift: GROUND - floor,
    ...(rear ? { rear: true } : {}),
    ...(rear && (stance ? stance.over : angle.over) ? { over: true } : {}),
    ...(stance?.sits ? { seat: true } : {}),
  };
}

/** A place along a limb (0 root, 1 the joint, 2 the end), rounded at the joint: a slight bend is one long curve, a sharp one keeps its elbow. */
export function along(j: readonly [P, P, P], t: number): P {
  const [a, b, c] = j;
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
  const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1);
  const round = lerp(0.16, 0.5, smoothstep((cos - 0.36) / 0.6));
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
  let before: P | null = null;
  for (const t of steps) {
    const o = outward(limb, t);
    // a joint folded tight turns all at once: its outside goes round in a curve all the same, as an elbow or a knee does
    if (before && t > 0.8 && t < 1.2) {
      const turn = Math.atan2(before[0] * o[1] - before[1] * o[0], before[0] * o[0] + before[1] * o[1]);
      if (Math.abs(turn) > 0.45) {
        const c = along(limb.joints, t);
        const [a, b] = limb.joints;
        const at = (k: number): P => { const q = turn * k; return [before![0] * Math.cos(q) - before![1] * Math.sin(q), before![0] * Math.sin(q) + before![1] * Math.cos(q)]; };
        const mid = at(0.5);
        const outer = mid[0] * (b[0] - a[0]) + mid[1] * (b[1] - a[1]) >= 0 ? 1 : -1;
        const n = Math.ceil(Math.abs(turn) / 0.28);
        for (let i = 1; i < n; i++) {
          const q = at(i / n);
          const w = read(prof, t, outer > 0 ? 1 : 2) * outer;
          (outer > 0 ? left : right).push([c[0] + q[0] * w, c[1] + q[1] * w]);
        }
      }
    }
    before = o;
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

/** An arm held forward so that it goes in front of (or behind) the trunk from its shoulder, or straight at us: nothing of it's beside the shoulder. */
export function goesAcross(arm: Arm): boolean {
  const [a, b] = arm.joints;
  const [x, y] = [(b[0] - a[0]) * arm.side, b[1] - a[1]];
  return x < 7 && Math.abs(y) < Math.max(15, -x * 1.1);
}
/** Such an arm's shoulder: from the neck over the round of its muscle, and under that into the side. */
function ballOf(R: Rig, arm: Arm, lift: number, ease: number): P[] {
  const s = arm.side;
  const { m, neckW: n, shoulderX: sx, trap } = R;
  const top = R.T(s * (n + 0.5), m.neck - 6 - trap * 3.4 - lift);
  const end = R.T(s * lerp(n, sx, 0.7), m.shoulder - 2.4 - trap * 0.6 - lift);
  const far = Math.hypot(end[0] - top[0], end[1] - top[1]);
  const c1: P = [top[0] + s * far * 0.1, top[1] + far * 0.32];
  const c2: P = [end[0] - s * far * 0.42, end[1] - far * 0.17];
  const r = wide(arm.skin, 0.15, 1) + ease;
  const out = R.T(s * (sx + r * 0.62), m.shoulder + r * 0.95);
  const pit = R.T(s * (R.back(m.armpit) + ease - 0.4), m.armpit + 1);
  const drop = pit[1] - out[1];
  return [
    top, ...bezier(top, c1, c2, end), end,
    ...bezier(end, [end[0] + (out[0] - end[0]) * 0.6, end[1] + (out[1] - end[1]) * 0.1], [out[0], out[1] - (out[1] - end[1]) * 0.55], out, 9), out,
    ...bezier(out, [out[0], out[1] + drop * 0.5], [pit[0] + s * 0.6, pit[1] - drop * 0.4], pit), pit,
  ];
}

/**
 * The line from the side of the neck, over the shoulder and down the outside
 * of the arm. Skin, shirts and sleeves all follow it (`lift` above it and
 * `ease` out from it), so they always meet in one clean curve.
 */
export function shoulderLine(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  if (goesAcross(arm)) return ballOf(R, arm, lift, ease);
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
  // (an arm that hangs goes into the side in a longer curve: an arch, rather than a notch with a flat top)
  const down = smoothstep(((arm.joints[1][1] - arm.joints[0][1]) / (U || 1) - 0.87) / 0.1);
  let t = 0.4;
  while (t > 0.06 && out(inside(t)) > 0) t -= 0.02;
  const corner = inside(t);
  const round = lerp(3.8, 8.5, down);
  const from = Math.min(lerp(0.4, 0.46, down), t + round / U);
  const gap = Math.max(0, out(corner));
  // An arm held up comes down beside the trunk without meeting it: the line
  // goes on the way the arm does, a little less steeply, and into the side.
  const before = inside(t + 0.1);
  const steep = clamp((corner[1] - before[1]) / Math.max(0.5, Math.abs(corner[0] - before[0])), 0.35, 1.5);
  // (the side of her back, that is, straight up from the armpit: her chest only begins further down)
  // (under an arm that's down, the side as it's seen there, chest and all, so the top of the gap is a round between the two)
  const chest = Math.max(R.back(m.armpit) - 0.4, R.bw(m.armpit + 3, s) + 0.5);
  const side = (y: number) => R.T(s * lerp(R.back(m.armpit) - 0.4, chest, down), y);
  const reach = gap ? Math.max(0, (corner[0] - side(corner[1] + gap)[0]) * s) : 0;
  const meet = corner[1] + reach * steep * 0.7;
  const low = Math.min(m.armpit + lerp(1, 5, down), meet + round);
  const to = gap ? side(low) : R.T(s * (R.back(m.armpit) - 1), low);
  const pull: P = gap ? side(Math.min(meet, low - lerp(1.5, 5, down))) : corner;
  const curve = [0.25, 0.5, 0.75].map((k): P => {
    const a = inside(from);
    const j = 1 - k;
    return [j * j * a[0] + 2 * j * k * pull[0] + k * k * to[0], j * j * a[1] + 2 * j * k * pull[1] + k * k * to[1]];
  });
  const line = [inside(Math.max(0.4, from))];
  for (let q = 0.36; q > from + 0.02; q -= 0.04) line.push(inside(q));
  return [...line, inside(from), ...curve, to, ...(gap ? [R.T(s * (R.back(m.armpit) - 2), low)] : [])];
}
/** How low a woman's armpit is with her arm like this. */
const pitY = (R: Rig, arm: Arm) => {
  if (goesAcross(arm)) return R.m.armpit;
  const line = underArm(R, arm, 0);
  return clamp(line[line.length - 1][1], R.m.shoulder + 7, R.m.armpit);
};

/** The part of the shoulder under that line, down to the armpit. */
export function yoke(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  const s = arm.side;
  const m = R.m;
  if (goesAcross(arm)) return [...shoulderLine(R, arm, lift, ease), R.T(s * R.neckW * 0.2, m.armpit + 1), R.T(s * R.neckW * 0.2, m.neck - 2)];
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
  // (an arm that lies on his side goes on down from its seam along its own inside, with no notch there)
  const lies = [0.4, 0.46, 0.52].map((t) => on(arm, t, -wide(arm.skin, t, 2) - ease));
  const off = (q: P) => (q[0] - R.T(0, q[1])[0]) * s;
  if (arm.front && !folded && off(lies[1]) < R.back(m.armpit) - 1) return [...shoulderLine(R, arm, lift, ease), ...lies, R.T(s * R.neckW * 0.2, lies[2][1]), R.T(s * R.neckW * 0.2, m.neck - 2)];
  return [...shoulderLine(R, arm, lift, ease), lies[0], R.T(s * (R.back(m.armpit) - 1), m.armpit + 1), R.T(s * R.neckW * 0.2, m.armpit), R.T(s * R.neckW * 0.2, m.neck - 2)];
}

/** The seam of the shoulder, [y, how far from the middle]: down to where the inside of the arm leaves the trunk. */
function seamOf(R: Rig, arm: Arm): [number, number][] {
  const m = R.m;
  const sx = R.shoulderX;
  const q = on(arm, 0.37, -wide(arm.skin, 0.37, 2));
  // (a woman's comes down to where the side of her chest starts, so the two are one line)
  const body = R.sex === "f" && !R.rear ? lerp(R.back(m.armpit), R.bw(m.armpit, arm.side), 0.72) : R.back(m.armpit);
  const near = arm.side * R.turn < 0 ? R.turned : 0;
  // (with the arm behind, it's the side of the trunk that goes on from it)
  const pit = !arm.front && (R.sex === "m" || R.rear) ? Math.max(sx * 0.62, R.sex === "m" ? body + 0.9 : lerp(body, R.bw(m.armpit, arm.side), 0.72)) : Math.max(sx * 0.62, Math.min(body - 0.6, (q[0] - R.T(0, q[1])[0]) * arm.side + 0.4 - 0.6 * near));
  // (from behind, it ends where the line of her side begins)
  const low = R.sex === "f" ? (R.rear && !arm.front ? Math.min(pitY(R, arm), Math.max(m.shoulder + 7, R.bustY - 1.2 * R.bustR + 1.5)) : pitY(R, arm)) : m.armpit;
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
  return smooth([m.shoulder - 3, m.shoulder + 4, lerp(m.shoulder, low, 0.61), low, low + 1.6].map((y) => R.T(arm.side * table(seam, y), y)), false);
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
  // (and from the side, the hips are one round piece: `hipsOf`)
  if (R.seat || R.hipsAside) return { pts: [], x: () => leg.joints[0][0], inside: () => true, near: () => false };
  const side = (y: number): P => R.T(s * (R.bw(y) + ease), y);
  const out = (t: number): P => on(leg, t, wide(prof, t, 1));
  const [, sinH] = R.facing(m.crotch);
  const a = side(m.hipTop);
  const b = out(0.36);
  // the widest place of the hip: its own width, or further out on the way to a leg that's lifted aside
  const h = side(m.hip);
  const way1 = lerp(a[0], b[0], clamp((h[1] - a[1]) / (b[1] - a[1] || 1), 0, 1));
  const hip: P = [way1 + s * Math.max(1, (h[0] - way1) * s), h[1]];
  // (from the side, the seat and the front of the hips are curves of their own, and run on into the leg wherever it goes)
  const round0 = smoothstep((Math.abs(sinH) - 0.25) / 0.3);
  const low = [0.12, 0.2, 0.28].map((t): P => out(t));
  // (a leg lifted well out to the side: the side of the body goes down to the top of the thigh, and turns out along it)
  const [root, knee] = leg.joints;
  const lifted = Math.atan2((knee[0] - root[0]) * s, knee[1] - root[1]) > 0.7;
  const start = lifted ? Math.max(0.02, Array.from({ length: 18 }, (_, i) => i * 0.02).find((t) => { const q = out(t); return (q[0] - side(q[1])[0]) * s > 0.5; }) ?? 0.34) : 0;
  const pts = smooth(lifted ? [side(m.waist), side(lerp(m.waist, out(start)[1], 0.6)), ...[start + 0.04, lerp(start + 0.04, 0.36, 0.5), 0.36, 0.48, 0.6].map(out)].map((q) => [q[0], q[1]] as const).filter((q) => q[1] >= side(m.waist)[1]) : [side(m.waist), side(lerp(m.waist, m.hipTop, 0.55)), a, ...(round0 ? [side(lerp(m.hipTop, m.hip, 0.5)), mixP(hip, side(m.hip), round0), ...low.map((q, i): P => mixP(q, side(q[1]), (0.75 - i * 0.3) * round0)).filter((q) => q[1] > m.hip + 3)] : [hip]), b, out(0.48), out(0.6)].map((q) => [q[0], q[1]] as const), false).filter((q, i, all) => i === 0 || q[1] > all[i - 1][1]);
  const end = b[1];
  if (!pts.length) return { pts: [], x: () => leg.joints[0][0], inside: () => true, near: () => false };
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
/** How far the hips reach on a side of the page at a height, seen from the side: they run into the thighs in one line, over the front of the nearest one and under the seat behind. */
export function hipAt(R: Rig): (y: number, side: number) => number {
  const start = 0.08;
  const thighs = R.legs.map((l) => [-1, 1].map((s) => Array.from({ length: 13 }, (_, i): P => { const t = start + i * 0.04; return on(l, t, s * l.side * wide(l.skin, t, s === l.side ? 1 : 2)); })));
  const thighAt = (y: number, s: number): number => {
    let far = -Infinity;
    for (const pair of thighs) {
      const pts = pair[s < 0 ? 0 : 1];
      for (let i = 1; i < pts.length; i++) {
        const [p, q] = [pts[i - 1], pts[i]];
        if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) far = Math.max(far, (lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1])) - R.T(0, y)[0]) * s);
      }
      if (y < pts[0][1]) far = Math.max(far, (pts[0][0] - R.T(0, pts[0][1])[0]) * s);
    }
    return far;
  };
  const top = Math.min(...R.legs.map((l) => on(l, start)[1]));
  const { hipTop, crotch } = R.m;
  return (y, s) => {
    const own = R.bw(y, s);
    const leg = thighAt(y, s);
    // (where a leg's lifted out of the way, they end in a round underneath)
    const t = clamp((y - crotch + 9) / 20, 0, 1);
    const under = own * Math.sqrt(1 - t * t);
    if (!Number.isFinite(leg)) return under;
    if (leg > own) return lerp(own, Math.min(leg, own + 9), smoothstep((y - hipTop + 3) / (top - hipTop + 3)));
    return own - leg < 8 * R.limbK ? lerp(own, leg, smoothstep((y - crotch + 4) / 17)) : Math.max(leg, under);
  };
}
/** How upright the straighter of someone's thighs is (1 standing, 0 in the splits): the seat ends higher as both go out. */
export const standing = (R: Rig) => smoothstep((Math.max(...R.legs.map(({ joints: [a, b] }) => (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1))) - 0.4) / 0.42);
/** The hips from the side, from `from` down to under the seat, `ease` out from the skin: both the front and the back of them. */
export function hipsOf(R: Rig, from: number, ease: number, to = R.m.crotch - 5 + 18 * standing(R)): P[] {
  if (R.seat || crouched(R)) return seatedHips(R, from, ease);
  const rows = Array.from({ length: 10 }, (_, i) => lerp(from, to, i / 9));
  const half = hipAt(R);
  const line = (s: number) => rows.map((y, i): P => R.T(s * (half(y, s) + ease * Math.min(1, 0.4 + i * 0.2)), y));
  // (between the thighs they end at the crotch, however far apart those are)
  const [r, l] = [line(1), line(-1)];
  const fork: P = R.T(0, R.m.crotch + 1 - 5 * (1 - standing(R)));
  return smooth([...r.map((q, i) => (i === 0 || i === 9 ? ([q[0], q[1], 1] as const) : q)), [...fork, 1] as const, ...l.reverse().map((q, i) => (i === 0 || i === 9 ? ([q[0], q[1], 1] as const) : q))]);
}
/** Whether both of someone's thighs go forwards from the side: squatting, tucked up, or about to jump. */
export const crouched = (R: Rig) => {
  const ways = R.legs.map(({ joints: [a, b] }) => (b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
  return R.hipsAside && ways.every((w) => Math.abs(w) > 0.5 && w * ways[0] > 0);
};
/** The hips of someone sitting, from the side: down their back, round the seat, along under the nearer thigh, and back over it to the lap. */
function seatedHips(R: Rig, from: number, ease: number): P[] {
  const leg = R.legs.find((l) => l.front) ?? R.legs[0];
  const [a, b] = leg.joints;
  const way = b[0] >= a[0] ? 1 : -1;
  const over = (t: number, up: number, out = ease): P => {
    const [p, q] = [on(leg, t, wide(leg.skin, t, 1) + out), on(leg, t, -wide(leg.skin, t, 2) - out)];
    return up > 0 === p[1] < q[1] ? p : q;
  };
  const half = hipAt(R);
  const at = (y: number, s: number): P => R.T(s * (half(y, s) + ease), y);
  const low = over(0.14, -1);
  const back = at(Math.min(R.m.hip, a[1]), -way);
  const deep = Math.max(low[1], a[1] + 9);
  const rows = [0, 0.25, 0.5, 0.75, 1];
  const down = rows.map((k) => at(lerp(from, Math.min(R.m.hip, a[1]) - 2, k), -way));
  const lap = [0, 0.5].map((k) => at(lerp(from, Math.max(from + 1, R.m.hipTop), k), way));
  return smooth([
    [...lap[0], 1], [...lap[1]], over(0.3, 1), [...over(0.44, 1, -1.5), 1],
    [...over(0.44, -1, -1.5), 1], over(0.32, -1, ease * 0.4), [low[0], Math.max(low[1], deep - 1)],
    [lerp(back[0], low[0], 0.42), deep + 0.6], [lerp(back[0], low[0], 0.1), lerp(back[1], deep, 0.72)],
    ...down.reverse().map((q, i) => (i === 4 ? ([q[0], q[1], 1] as const) : q)),
  ] as unknown as Pt[]);
}
/** Which sides of someone are seen (−1 the left of the page, 1 the right): from the side, only the nearer one. */
export const sidesOf = (R: Rig): readonly (-1 | 1)[] => (R.aside ? [R.turn > 0 ? -1 : 1] : [-1, 1]);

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

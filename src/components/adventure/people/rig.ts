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
import type { ArmsP, ChestP, LegsP, ShouldersP, WaistP } from "@/lib/adventure/shapes";
import { add, clamp, lerp, mixP, smooth, smoothstep, table, type P } from "./canvas";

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
}

export interface Rig {
  sex: Sex;
  m: Marks;
  /** Half the width of the bare trunk at a height. */
  bw: (y: number) => number;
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
}

/** The usual body's widths (half, in units): the shoulder's round, upper arm, elbow, forearm, wrist; thigh, knee, calf, ankle. */
const LIMBS = {
  m: { cap: 8.7, upper: 7, elbow: 5.4, fore: 6.1, wrist: 3.8, thigh: 13.6, knee: 7.4, calf: 9.4, ankle: 4.6 },
  f: { cap: 6, upper: 4.8, elbow: 3.8, fore: 4.4, wrist: 2.6, thigh: 13.2, knee: 6.1, calf: 8, ankle: 3.5 },
} as const;

/** Two outlines of a limb, outside and inside, as one table. */
function profile(outer: [number, number][], inner: [number, number][]): Profile {
  const ts = [...new Set([...outer, ...inner].map((r) => r[0]))].sort((a, b) => a - b);
  return ts.map((t) => [t, table(outer, t), table(inner, t)] as const);
}

/** An arm: a round shoulder, the upper arm drawn in under it, the forearm full below the elbow and slim at the wrist. */
function armProfile(sex: Sex, p: ArmsP, cap: number, U: number, k: number): Profile {
  const L = LIMBS[sex];
  const b = p.bulge ?? 0;
  const D = cap;
  const E = L.elbow * (p.elbow ?? 1) * k;
  const F = L.fore * (p.fore ?? 1) * k;
  const W = L.wrist * (p.wrist ?? 1) * k;
  return profile(
    [[0, D * 0.9], [0.13, D], [0.27, lerp(D, U, 0.42)], [0.38, U * (0.98 - 0.03 * b)], [0.54, U * (1 + 0.1 * b)], [0.78, lerp(U, E, 0.62)], [0.97, E * 1.02], [1.06, lerp(E, F, 0.5)], [1.22, F * 1.08], [1.42, lerp(F, W, 0.24)], [1.68, lerp(F, W, 0.74)], [1.88, W * 1.04], [2, W]],
    [[0, D * 0.86], [0.14, D * 0.86], [0.32, U * 0.98], [0.5, U * (1 + 0.17 * b)], [0.68, U * (0.94 + 0.04 * b)], [0.88, lerp(U, E, 0.84)], [1, E * 0.9], [1.18, F * 0.9], [1.36, F * 0.86], [1.66, lerp(F, W, 0.76) * 0.98], [1.88, W], [2, W * 0.96]],
  );
}

/** A leg: from the hip in one line, the thigh narrowing to the knee, a calf fuller and higher on the outside, a slim ankle. `hip` is how far the hip stands out from the leg's root. */
function legProfile(sex: Sex, p: LegsP, hip: number, k: number, T: number): Profile {
  const L = LIMBS[sex];
  const b = p.bulge ?? 0;
  const K = L.knee * (p.knee ?? 1) * k;
  const C = L.calf * (p.calf ?? 1) * k;
  const A = L.ankle * (p.ankle ?? 1) * k;
  const up = p.high ?? 0;
  // thighs bow outwards a little, and shins back in
  const bow = sex === "f" ? 1.1 : 0.8;
  return profile(
    [[-0.14, hip], [0.06, lerp(hip, T, 0.4)], [0.24, lerp(hip, T, 0.8) * 0.97 + bow * 0.5], [0.46, lerp(T, K, 0.3) + b * 1.4 * k + bow], [0.7, lerp(T, K, 0.68) + b * 1.1 * k + bow * 0.7], [0.92, K * 1.03], [1.02, K], [1.14, lerp(K, C, 0.34)], [1.29 - up, C * 0.98], [1.46 - up, lerp(C, A, 0.2)], [1.7, lerp(C, A, 0.68)], [1.9, A], [2.06, A * 1.12]],
    [[-0.14, T * 0.9], [0.08, T * 0.94], [0.3, T * 0.82 - bow * 0.5], [0.56, lerp(T, K, 0.54) + b * 0.4 * k - bow], [0.8, lerp(T, K, 0.86) + b * 1.3 * k - bow * 0.5], [0.94, K * 1.02], [1.08, K * 0.92], [1.22 - up, lerp(K * 0.92, C * 0.95, 0.55)], [1.38 - up, C * 0.95], [1.54 - up, lerp(C, A, 0.24) * 0.95], [1.76, lerp(C, A, 0.8)], [1.92, A * 1.06], [2.06, A * 1.12]],
  );
}

/** Upright bodies: landmarks (y), half widths of the trunk, bones. */
const BODY = {
  m: {
    head: 48.4,
    marks: { neck: 101, shoulder: 110, armpit: 131, chest: 134, under: 149, waist: 167, hipTop: 181, hip: 196, crotch: 206, knee: 276, ankle: 351 },
    width: { neck: 9, armpit: 27, chest: 27.4, under: 25.4, waist: 22.2, hip: 23.8 },
    shoulderX: 31.4,
    hipX: 12.6,
    hipY: 192,
    neckW: 7.9,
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

export function makeRig(sex: Sex, shape: Shape, pose: PoseP, angle: AngleP): Rig {
  const B = BODY[sex];
  const L = LIMBS[sex];
  const { shoulders: sP, chest: cP, waist: wP, arms: aP, legs: lP } = shape;
  const len = lP.len ?? 1;
  // longer legs are most of the way taller, and a little of the trunk's share
  const hf = shape.height / (1 + (len - 1) * 0.18);
  const more = (len - 1) * (B.marks.ankle - B.marks.crotch);
  const up = (y: number) => GROUND - (GROUND - y + more * clamp((B.marks.ankle - y) / (B.marks.ankle - B.marks.crotch), 0, 1)) * hf;
  const m = Object.fromEntries(Object.entries(B.marks).map(([k, y]) => [k, up(y)])) as unknown as Marks;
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
  const shoulderX = Math.max(B.shoulderX * sw * wk, Math.max(pit, chest) + 1 - cap * 0.1);
  // the back is never wider than where the arm leaves it
  pit = clamp(pit, shoulderX * (sex === "m" ? 0.74 : 0.68), shoulderX - upper * 0.34);
  const chestW = Math.min(Math.max(chest, pit * 0.95), shoulderX + 0.5);
  // thighs touch at the top, whatever their size; slim hips slim them a little, and hips are as wide as big thighs need
  const thigh = L.thigh * (lP.thigh ?? 1) * wk * (hw < 1 ? lerp(1, hw, 0.6) : lerp(1, hw, 0.25));
  const hipsW = hw * wk;
  const hipX = Math.max(B.hipX * lerp(wk, hipsW, 0.7), thigh * 0.88);
  const hip = Math.max(B.width.hip * hipsW, hipX + thigh * 0.86);
  const ribs = B.width.under * (cP.ribs ?? cP.w ?? 1) * lerp(1, give, 0.6) * wk;
  const soft = wP.soft ?? 0;
  const waist = clamp(B.width.waist * (wP.w ?? 1) * wk, sex === "m" ? Math.max(hip * 0.78, chestW * 0.66) : Math.max(hip * 0.5, chestW * 0.6), Math.max(ribs, hip) * 1.24);
  const side = wP.side ?? 0;
  const widths: [number, number][] = [
    [m.neck, B.width.neck],
    [m.shoulder, shoulderX * 0.95],
    [m.armpit, pit],
    [m.chest, chestW],
    // (straight down a little way from under the arm before it turns in, so no point sticks out there)
    [lerp(m.chest, m.under, 0.3), chestW * 0.985],
    // the ribs come in little by little, in one line with the back above and the waist below
    [m.under, clamp(lerp(ribs, waist, 0.16), lerp(chestW, waist, sex === "m" ? 0.44 : 0.56), Math.max(chestW, waist) * 1.03)],
    [m.waist, waist],
    [m.hipTop, lerp(waist, hip, 0.44 + side * 0.22)],
    [m.hip, hip],
    [m.crotch + 14, hip * 1.01],
  ];
  const bw = (y: number) => table(widths, y);

  // the trunk bends between tilted shoulders and tilted hips
  const sway = sex === "f" ? 1.2 : 0.8;
  const st = (pose.shoulders ?? 0) * RAD * sway;
  const ht = (pose.hips ?? 0) * RAD * sway;
  const sx = (pose.leanX ?? 0) * sway;
  const hx = (pose.hipX ?? 0) * sway;
  const T = (u: number, y: number): P => {
    const k = smoothstep((y - m.shoulder) / (m.hip - m.shoulder));
    const tilt = lerp(st, ht, k);
    return [CX + lerp(sx, hx, k) + u * Math.cos(tilt), y + u * Math.sin(tilt)];
  };
  const yaw = angle.yaw ?? 0;
  const turn = clamp(yaw * 0.8 + (pose.turn ?? 0), -1, 1);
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

  const bones = aP.len ?? 1;
  const U = B.upper * hf * bones;
  const FO = B.fore * hf * bones;
  const arms = ([-1, 1] as const).map((s, i): Arm => {
    const p = pose.arms[i];
    // the shoulder further from us is drawn in a little
    const far = s * turn > 0 ? 1 - 0.09 * Math.abs(turn) : 1;
    let root = T(s * shoulderX * far, m.shoulder + (sex === "m" ? 5.6 : 4) * hf);
    let elbow: P;
    let wrist: P;
    if (p.to) {
      wrist = reach(p.to, s);
      elbow = bend(root, wrist, U * (p.kUp ?? 1), FO * (p.kFore ?? 1), s, p.to === "chin" || p.to === "strap" || p.to === "guard");
    } else {
      // an arm that hangs keeps clear of the ribs and hips, however wide they are
      const hang = p.hand === "relaxed" && !p.raised && Math.abs(p.fore) < 12 && p.up < 16;
      const inn = hang && sex === "m" ? 5 : 0;
      const clear = hip + L.fore * (aP.fore ?? 1) * wk + (sex === "f" ? 4.6 : 0.6) - (shoulderX * far + Math.sin(p.up * RAD) * U + Math.sin((p.fore - inn) * RAD) * FO);
      const swing = hang && clear > 0 ? Math.min(11, clear / (U + FO) / RAD) : 0;
      // and big arms stand out from big ribs
      const lats = hang ? clamp((Math.max(pit, chest) + upper * 0.8 - shoulderX * far - Math.sin(p.up * RAD) * U * 0.4) * 0.8, 0, 7) : 0;
      elbow = add(root, way(p.up + swing + lats, s, U * (p.kUp ?? 1)));
      wrist = add(elbow, way(p.fore - inn + swing - lats * 0.5, s, FO * (p.kFore ?? 1)));
      // nobody reaches out of the picture: an arm that would points at us instead
      const out = (wrist[0] - CX) * s;
      const far2 = p.hand === "open" ? 76 : 80;
      if (out > far2) {
        const k = (far2 - (root[0] - CX) * s) / (out - (root[0] - CX) * s);
        elbow = [root[0] + (elbow[0] - root[0]) * k, elbow[1]];
        wrist = [root[0] + (wrist[0] - root[0]) * k, wrist[1]];
      }
    }
    // (a raised arm takes the shoulder up with it)
    const rise = clamp((root[1] - elbow[1]) / U, 0, 1);
    if (rise > 0) root = [root[0] - s * rise * 2.4, root[1] - rise * 6.5];
    return { side: s, joints: [root, elbow, wrist], skin: armProfile(sex, aP, cap, upper, wk), front: p.front ?? (s * turn <= 0 || (sex === "m" && p.hand === "relaxed" && Math.abs(turn) < 0.75)), hand: p.hand, handTurn: p.handTurn !== undefined ? p.handTurn * RAD : Math.atan2((wrist[0] - elbow[0]) * s, wrist[1] - elbow[1]), raised: p.raised ?? false };
  }) as [Arm, Arm];
  /** Where a hand goes that holds something of the body's own. */
  function reach(to: NonNullable<ArmPose["to"]>, s: -1 | 1): P {
    const hand = LIMBS[sex].wrist * (aP.wrist ?? 1);
    switch (to) {
      case "pocket":
        // (a man's shirt hangs lower, and his pockets with it)
        return T(s * (bw(m.hip) - (sex === "m" ? 2 : 4) - hand), sex === "m" ? m.hip + 6 * hf : lerp(m.hipTop, m.hip, 0.85));
      case "hip":
        return T(s * (bw(lerp(m.waist, m.hipTop, 0.75)) + belly(m.waist, s) + 5), lerp(m.waist, m.hipTop, 0.62));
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
        return T(-s * (pit - 3), lerp(m.under, m.waist, 0.5));
      case "under":
        // under the other arm, out of sight
        return T(-s * shoulderX * 0.74, lerp(m.under, m.waist, 0.32));
      case "tuck":
        return T(-s * (shoulderX * 0.66), lerp(m.chest, m.under, 0.85));
      case "guard":
        return T(-s * bw(m.under) * 0.2, lerp(m.under, m.waist, 0.45));
      case "strap":
        return T(s * pit * 0.44 + turn * 3, m.chest - 1);
    }
  }

  const spread = clamp(((lP.thigh ?? 1) - 1) * 7, -1, 4);
  const legs = ([-1, 1] as const).map((s, i): Leg => {
    const p = pose.legs[i];
    const root = T(s * hipX, up(B.hipY));
    const thighLen = m.knee - up(B.hipY);
    const shin = m.ankle - m.knee;
    const knee = add(root, way(p.up + spread, s, thighLen * (p.kUp ?? 1)));
    const ankleX = add(knee, way(p.low, s, shin * (p.kLow ?? 1)));
    const ankle: P = [ankleX[0], p.lift ? ankleX[1] - p.lift : m.ankle + (p.drop ?? 0)];
    return { side: s, joints: [root, knee, ankle], skin: legProfile(sex, lP, hip - hipX, wk, thigh), front: p.front ?? s * turn <= 0, foot: p.foot ?? 0.55 };
  }) as [Leg, Leg];

  // never wider than the jaw above it
  const neckW = Math.min(B.neckW * (sP.neck ?? 1) * wk, headK * (sex === "m" ? 29 : 23));
  const limbK = (((aP.upper ?? 1) + (aP.fore ?? 1)) / 2) * wk;
  return {
    sex, m, bw, T, F, turn, yaw, pitch: angle.pitch ?? 0, H, headK, headRoll: roll, arms, legs, shoulderX, neckW, nape: H(-6.5 * yaw, 76), napeW: Math.min(neckW, headK * (sex === "m" ? 24 : 20)) * 0.94,
    bust: cP.bust ?? 1, deep: cP.deep ?? 1, pecs: cP.pecs ?? 0, abs: wP.abs ?? 0, armCut: aP.cut ?? 0, legCut: lP.cut ?? 0, trap: sP.trap ?? 0, bone: sP.bone ?? 0, soft, belly, limbK,
    handK: (aP.hand ?? 1) * wk,
    footK: (lP.foot ?? 1) * wk,
  };
}

/** A place along a limb (0 root, 1 the joint, 2 the end), rounded at the joint. */
export function along(j: readonly [P, P, P], t: number, round = 0.2): P {
  const [a, b, c] = j;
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

const read = (prof: Profile, t: number, k: 1 | 2) =>
  table(
    prof.map((r) => [r[0], r[k]] as const),
    t,
  );

/** How wide a limb is at a place, outside (1) or inside (2). */
export const wide = (prof: Profile, t: number, k: 1 | 2) => read(prof, t, k);

/** The outline of a limb between two places, from its widths. `hem` bows the ends (a sleeve or trouser end is round). */
export function limbShape(limb: Limb, prof: Profile, from: number, to: number, o: { hem?: number; steps?: number } = {}): P[] {
  const n = o.steps ?? 34;
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = lerp(from, to, i / n);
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
const bezier = (a: P, b: P, c: P, d: P): P[] =>
  [0.2, 0.4, 0.6, 0.8].map((t) => {
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
  });

/**
 * The line from the side of the neck, over the shoulder and down the outside
 * of the arm. Skin, shirts and sleeves all follow it (`lift` above it and
 * `ease` out from it), so they always meet in one clean curve.
 */
export function shoulderLine(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  const s = arm.side;
  const { m, neckW: n, shoulderX: sx } = R;
  const slope = m.shoulder - m.neck;
  const out = (t: number): P => on(arm, t, wide(arm.skin, t, 1) + ease);
  const high = Math.abs(arm.joints[1][1] - arm.joints[0][1]) < 14 || arm.joints[1][1] < arm.joints[0][1];
  const cap = wide(arm.skin, 0.13, 1);
  // from the neck down the muscle to the end of the collar bone…
  const pts: P[] = [R.T(s * (n + 0.5), m.neck - 6 - lift), R.T(s * (n + 2.4 + R.trap * 1.2), m.neck - 1.4 - R.trap * 1.4 - lift), R.T(s * lerp(n, sx, 0.42), m.neck + slope * (0.36 - R.trap * 0.24) - lift)];
  if (high) {
    // …or, with the arm up, one hollow curve from the neck into the top of the arm
    const from = R.T(s * (n + 2.4 + R.trap * 1.2), m.neck - 0.6 - R.trap * 1.4 - lift);
    const to = out(0.36);
    const [r0, r1] = arm.joints;
    const d = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]) || 1;
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const c1: P = [from[0] + s * far * 0.42, from[1] + far * 0.2];
    const c2: P = [to[0] - ((r1[0] - r0[0]) / d) * far * 0.45, to[1] - ((r1[1] - r0[1]) / d) * far * 0.45];
    return smooth([pts[0], from, ...bezier(from, c1, c2, to), to, out(0.42)].map((q) => [q[0], q[1]] as const), false);
  }
  // …then the round of the shoulder: one curve that leaves the way the neck's line was going and arrives along the arm
  const before = pts[pts.length - 1];
  const mid = R.T(s * lerp(n, sx, 0.74), m.shoulder - 2.4 + R.trap * 0.6 - lift);
  pts.push(mid);
  const to = out(0.23);
  const unit = (q: P): P => {
    const d = Math.hypot(q[0], q[1]) || 1;
    return [q[0] / d, q[1] / d];
  };
  const leave = unit([mid[0] - before[0], (mid[1] - before[1]) * 0.8]);
  // (leaning in over the top of the arm, so it's round and not square)
  const [r0, r1] = arm.joints;
  const up = unit([r0[0] - r1[0], r0[1] - r1[1]]);
  const lean = 0.2;
  const arrive: P = [up[0] * Math.cos(lean) + up[1] * Math.sin(lean) * s, up[1] * Math.cos(lean) - up[0] * Math.sin(lean) * s];
  const far = Math.hypot(to[0] - mid[0], to[1] - mid[1]);
  const full = 0.4 + clamp((cap / wide(arm.skin, 0.5, 1) - 1) * 0.1, 0, 0.08);
  const c1: P = [mid[0] + leave[0] * far * full, mid[1] + leave[1] * far * full];
  const c2: P = [to[0] + arrive[0] * far * (full + 0.04), to[1] + arrive[1] * far * (full + 0.04)];
  pts.push(...bezier(mid, c1, c2, to));
  return smooth([...pts, to, out(0.31), out(0.38)].map((q) => [q[0], q[1]] as const), false);
}

/** The part of the shoulder under that line, down to the armpit. */
export function yoke(R: Rig, arm: Arm, lift = 0, ease = 0): P[] {
  const s = arm.side;
  const m = R.m;
  return [...shoulderLine(R, arm, lift, ease), on(arm, 0.38, -wide(arm.skin, 0.38, 2) - ease), R.T(s * (R.bw(m.armpit) - 1), m.armpit + 1), R.T(s * R.neckW * 0.2, m.armpit), R.T(s * R.neckW * 0.2, m.neck - 2)];
}

/** The seam of the shoulder, [y, how far from the middle]: down to where the inside of the arm leaves the trunk. */
function seamOf(R: Rig, arm: Arm): [number, number][] {
  const m = R.m;
  const sx = R.shoulderX;
  const q = on(arm, 0.37, -wide(arm.skin, 0.37, 2));
  const pit = Math.max(sx * 0.62, Math.min(R.bw(m.armpit) - 0.6, (q[0] - R.T(0, q[1])[0]) * arm.side + 0.4));
  return [[m.neck, sx * 0.93], [m.shoulder, sx * 0.9], [m.shoulder + 9, lerp(sx * 0.86, pit, 0.3)], [m.armpit, pit], [m.armpit + 6, pit]];
}
/** Which side of the shoulder's seam a place is on: true on the arm's. */
export function onArm(R: Rig, arm: Arm): (x: number, y: number) => boolean {
  const seam = seamOf(R, arm);
  return (x, y) => (x - R.T(0, y)[0]) * arm.side > table(seam, y);
}
/** The seam as a line, from the top of the shoulder to the armpit. */
export function armSeam(R: Rig, arm: Arm): P[] {
  const seam = seamOf(R, arm);
  const m = R.m;
  return smooth([m.shoulder - 3, m.shoulder + 4, m.shoulder + 11, m.armpit].map((y) => R.T(arm.side * table(seam, y), y)), false);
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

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
import type { BuildP, PoseP, AngleP, Sex } from "@/lib/adventure/looks";
import { add, clamp, lerp, mixP, smoothstep, table, type P } from "./canvas";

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
  bust: number;
  muscle: number;
  soft: number;
  limbK: number;
}

const ARM: Record<Sex, Profile> = {
  m: [[-0.17, -2.4, 5.4], [-0.13, 2.8, 7.4], [-0.08, 6, 8], [0, 8.6, 8.2], [0.12, 9.8, 8.4], [0.3, 9, 8], [0.55, 7.7, 7.9], [0.85, 6.3, 6], [1, 6.3, 5.6], [1.2, 7.3, 6.2], [1.42, 6.6, 5.6], [1.75, 4.7, 4.3], [2, 4.1, 3.8]],
  f: [[-0.16, -1.6, 3.8], [-0.12, 2, 5.2], [-0.07, 4.2, 5.6], [0, 5.7, 5.8], [0.12, 6.5, 5.9], [0.3, 5.8, 5.6], [0.55, 5, 5.2], [0.85, 4.3, 4.2], [1, 4.4, 3.9], [1.2, 5, 4.3], [1.42, 4.5, 4], [1.75, 3.3, 3], [2, 2.9, 2.7]],
};
const LEG: Record<Sex, Profile> = {
  m: [[-0.14, 13.5, 12], [0.1, 15, 14.4], [0.35, 14.2, 12.8], [0.65, 11.4, 10.4], [0.9, 8.9, 8.6], [1, 8.4, 8.4], [1.12, 8.2, 8], [1.34, 10.2, 8.8], [1.55, 8.8, 8.9], [1.8, 5.5, 5.6], [1.95, 4.7, 5], [2.06, 5, 5.4]],
  f: [[-0.14, 13.4, 12], [0.1, 14.6, 13.6], [0.35, 13, 12.2], [0.65, 9.9, 9.7], [0.9, 7.6, 7.6], [1, 7.2, 7.3], [1.12, 7, 7], [1.34, 8.6, 7.7], [1.55, 7.4, 7.6], [1.8, 4.7, 4.8], [1.95, 3.9, 4.3], [2.06, 4.2, 4.6]],
};

/** Upright bodies: landmarks (y), half widths of the trunk, bones. */
const BODY = {
  m: {
    top: 44,
    head: 49,
    marks: { neck: 104, shoulder: 112, armpit: 134, chest: 136, under: 152, waist: 171, hipTop: 185, hip: 201, crotch: 211, knee: 279, ankle: 351 },
    width: { neck: 9, shoulder: 30, armpit: 29.5, chest: 30, under: 27, waist: 23.6, hipTop: 24.6, hip: 27.4, crotch: 27.4 },
    shoulderX: 30.4,
    hipX: 13.6,
    hipY: 197,
    neckW: 8.6,
    upper: 52,
    fore: 46,
  },
  f: {
    top: 58,
    head: 48,
    marks: { neck: 116, shoulder: 123, armpit: 142, chest: 147, under: 158, waist: 176, hipTop: 190, hip: 208, crotch: 218, knee: 283, ankle: 352 },
    width: { neck: 6.5, shoulder: 23, armpit: 21.6, chest: 23.4, under: 20, waist: 16.8, hipTop: 21, hip: 27.2, crotch: 27.4 },
    shoulderX: 25,
    hipX: 13.2,
    hipY: 205,
    neckW: 6.3,
    upper: 48,
    fore: 43,
  },
} as const;

/** A direction: 0 straight down, 90 out to the side, 180 straight up. */
const way = (deg: number, side: number, len: number): P => [Math.sin(deg * RAD) * len * side, Math.cos(deg * RAD) * len];

export function makeRig(sex: Sex, build: BuildP, pose: PoseP, angle: AngleP): Rig {
  const B = BODY[sex];
  const hf = build.height ?? 1;
  const up = (y: number) => GROUND - (GROUND - y) * hf;
  const m = Object.fromEntries(Object.entries(B.marks).map(([k, y]) => [k, up(y)])) as unknown as Marks;
  const wk = hf ** 0.6;
  const sh = (build.shoulders ?? 1) * wk;
  const ch = (build.chest ?? 1) * wk;
  const wa = (build.waist ?? 1) * wk;
  const hi = (build.hips ?? 1) * wk;
  const limbK = (build.limbs ?? 1) * wk;
  const widths: [number, number][] = [
    [m.neck, B.width.neck],
    [m.shoulder, B.width.shoulder * sh],
    [m.armpit, B.width.armpit * ch],
    [m.chest, B.width.chest * ch],
    [m.under, B.width.under * lerp(ch, wa, 0.4)],
    [m.waist, B.width.waist * wa],
    [m.hipTop, B.width.hipTop * lerp(wa, hi, 0.45)],
    [m.hip, B.width.hip * hi],
    [m.crotch + 14, B.width.crotch * hi],
  ];
  const bw = (y: number) => table(widths, y);

  // the trunk bends between tilted shoulders and tilted hips
  const st = (pose.shoulders ?? 0) * RAD;
  const ht = (pose.hips ?? 0) * RAD;
  const sx = pose.leanX ?? 0;
  const hx = pose.hipX ?? 0;
  const T = (u: number, y: number): P => {
    const k = smoothstep((y - m.shoulder) / (m.hip - m.shoulder));
    const tilt = lerp(st, ht, k);
    return [CX + lerp(sx, hx, k) + u * Math.cos(tilt), y + u * Math.sin(tilt)];
  };
  const yaw = angle.yaw ?? 0;
  const turn = clamp(yaw * 0.8 + (pose.turn ?? 0), -1, 1);
  const F = (a: number, y: number, ease = 0): P => T((bw(y) + ease) * Math.sin(Math.asin(clamp(a, -1, 1)) * (1 - 0.12 * Math.abs(turn)) + turn * 0.3), y);

  const shoulderX = B.shoulderX * sh;
  const arms = ([-1, 1] as const).map((side, i): Arm => {
    const p = pose.arms[i];
    // the shoulder further from us is drawn in a little
    const far = side * turn > 0 ? 1 - 0.09 * Math.abs(turn) : 1;
    const root = T(side * shoulderX * far, m.shoulder + (sex === "m" ? 5.6 : 4) * hf);
    const elbow = add(root, way(p.up, side, B.upper * hf * (p.kUp ?? 1)));
    const wrist = add(elbow, way(p.fore, side, B.fore * hf * (p.kFore ?? 1)));
    return { side, joints: [root, elbow, wrist], skin: ARM[sex].map(([t, o, n]) => [t, o * limbK, n * limbK] as const), front: p.front ?? side * turn <= 0, hand: p.hand, handTurn: (p.handTurn ?? p.fore) * RAD, raised: p.raised ?? false };
  }) as [Arm, Arm];

  const legK = lerp(limbK, hi, 0.55);
  const legs = ([-1, 1] as const).map((side, i): Leg => {
    const p = pose.legs[i];
    const root = T(side * B.hipX * hi, up(B.hipY));
    const thigh = m.knee - up(B.hipY);
    const shin = m.ankle - m.knee;
    const knee = add(root, way(p.up, side, thigh * (p.kUp ?? 1)));
    const ankleX = add(knee, way(p.low, side, shin * (p.kLow ?? 1)));
    const ankle: P = [ankleX[0], p.lift ? ankleX[1] - p.lift : m.ankle + (p.drop ?? 0)];
    return { side, joints: [root, knee, ankle], skin: LEG[sex].map(([t, o, n]) => [t, o * legK, n * legK] as const), front: p.front ?? side * turn <= 0, foot: p.foot ?? 0.55 };
  }) as [Leg, Leg];

  const headK = (B.head / 100) * hf ** 0.4 * (build.head ?? 1);
  const roll = ((angle.roll ?? 0) + (pose.headRoll ?? 0)) * RAD;
  const nape = T(0, m.neck - 5);
  const chin: P = [nape[0] + yaw * 1.5 + (pose.headX ?? 0), nape[1] - 6 * hf];
  const H = (x: number, y: number): P => {
    const X = x * headK;
    const Y = (y - 100) * headK;
    // turns about the top of the neck
    const Y0 = Y + 8;
    return [chin[0] + X * Math.cos(roll) - Y0 * Math.sin(roll), chin[1] - 8 + X * Math.sin(roll) + Y0 * Math.cos(roll)];
  };
  return { sex, m, bw, T, F, turn, yaw, pitch: angle.pitch ?? 0, H, headK, headRoll: roll, arms, legs, shoulderX, neckW: B.neckW * (0.5 + 0.5 * limbK) * (build.neck ?? 1), bust: build.bust ?? 1, muscle: build.muscle ?? 0, soft: build.soft ?? 0, limbK };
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

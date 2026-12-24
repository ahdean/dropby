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
  muscle: number;
  soft: number;
  limbK: number;
}

const ARM: Record<Sex, Profile> = {
  m: [[0, 7.6, 7.4], [0.14, 8.6, 7.4], [0.3, 8.1, 7.2], [0.55, 6.7, 7], [0.85, 5.5, 5.4], [1, 5.6, 5], [1.2, 6.6, 5.6], [1.42, 5.9, 5], [1.75, 4.2, 3.9], [2, 3.7, 3.5]],
  f: [[0, 5, 5], [0.14, 5.6, 5], [0.3, 5.1, 4.9], [0.55, 4.4, 4.7], [0.85, 3.8, 3.8], [1, 3.9, 3.5], [1.2, 4.5, 3.9], [1.42, 4, 3.6], [1.75, 3, 2.8], [2, 2.7, 2.5]],
};
const LEG: Record<Sex, Profile> = {
  m: [[-0.14, 11.4, 12], [0.1, 12.9, 13.6], [0.35, 12.8, 12.2], [0.65, 10.6, 9.8], [0.9, 8.2, 8], [1, 7.8, 7.8], [1.12, 7.6, 7.4], [1.34, 9.5, 8.2], [1.55, 8.1, 8.2], [1.8, 5, 5.1], [1.95, 4.3, 4.6], [2.06, 4.7, 5.1]],
  f: [[-0.14, 12, 11.6], [0.1, 13.4, 12.8], [0.35, 12.2, 11.6], [0.65, 9.2, 9.2], [0.9, 7, 7.1], [1, 6.7, 6.8], [1.12, 6.5, 6.5], [1.34, 8, 7.2], [1.55, 6.8, 7], [1.8, 4.3, 4.4], [1.95, 3.6, 4], [2.06, 3.9, 4.3]],
};

/** Upright bodies: landmarks (y), half widths of the trunk, bones. */
const BODY = {
  m: {
    top: 44,
    head: 48,
    marks: { neck: 101, shoulder: 110, armpit: 131, chest: 134, under: 149, waist: 167, hipTop: 181, hip: 196, crotch: 206, knee: 276, ankle: 351 },
    width: { neck: 9, shoulder: 28, armpit: 26.2, chest: 26.8, under: 24.4, waist: 21, hipTop: 22.4, hip: 25.4, crotch: 25.6 },
    shoulderX: 29.4,
    hipX: 12.8,
    hipY: 192,
    neckW: 7.9,
    upper: 51,
    fore: 45,
  },
  f: {
    top: 58,
    head: 47,
    marks: { neck: 112, shoulder: 120, armpit: 138, chest: 143, under: 154, waist: 171, hipTop: 185, hip: 202, crotch: 212, knee: 280, ankle: 352 },
    width: { neck: 6.5, shoulder: 21.4, armpit: 19.6, chest: 21, under: 18.2, waist: 15, hipTop: 19.4, hip: 25.6, crotch: 25.8 },
    shoulderX: 23,
    hipX: 12.5,
    hipY: 199,
    neckW: 5.9,
    upper: 47,
    fore: 42,
  },
} as const;

/** A direction: 0 straight down, 90 out to the side, 180 straight up. */
const way = (deg: number, side: number, len: number): P => [Math.sin(deg * RAD) * len * side, Math.cos(deg * RAD) * len];

export function makeRig(sex: Sex, build: BuildP, pose: PoseP, angle: AngleP): Rig {
  const B = BODY[sex];
  const hf = build.height ?? 1;
  // longer legs lift everything above them
  const more = ((build.legs ?? 1) - 1) * (B.marks.ankle - B.marks.crotch);
  const up = (y: number) => GROUND - (GROUND - y + more * clamp((B.marks.ankle - y) / (B.marks.ankle - B.marks.crotch), 0, 1)) * hf;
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

  const headK = (B.head / 100) * hf ** 0.4 * (build.head ?? 1);
  const roll = ((angle.roll ?? 0) + (pose.headRoll ?? 0)) * RAD;
  const nape = T(0, m.neck - 5);
  const chin: P = [nape[0] + yaw * 1.5 + (pose.headX ?? 0), nape[1] - (sex === "m" ? 3.8 : 3) * hf];
  const H = (x: number, y: number): P => {
    const X = x * headK;
    const Y = (y - 100) * headK;
    // turns about the top of the neck
    const Y0 = Y + 8;
    return [chin[0] + X * Math.cos(roll) - Y0 * Math.sin(roll), chin[1] - 8 + X * Math.sin(roll) + Y0 * Math.cos(roll)];
  };

  const shoulderX = B.shoulderX * sh;
  const arms = ([-1, 1] as const).map((side, i): Arm => {
    const p = pose.arms[i];
    // the shoulder further from us is drawn in a little
    const far = side * turn > 0 ? 1 - 0.09 * Math.abs(turn) : 1;
    const root = T(side * shoulderX * far, m.shoulder + (sex === "m" ? 5.6 : 4) * hf);
    // an arm that hangs keeps clear of the hips, however wide they are
    const reach = Math.sin(p.up * RAD) * B.upper + Math.sin(p.fore * RAD) * B.fore;
    const short = p.hand === "relaxed" && !p.raised && Math.abs(p.fore) < 12 && p.up < 16 ? B.width.hip * hi + 5.5 * limbK + 3 - (shoulderX * far + reach * hf) : 0;
    const swing = short > 0 ? Math.min(9, short / (B.upper + B.fore) / hf / RAD) : 0;
    let elbow = add(root, way(p.up + swing, side, B.upper * hf * (p.kUp ?? 1)));
    let wrist = add(elbow, way(p.fore + swing, side, B.fore * hf * (p.kFore ?? 1)));
    // a hand behind the head ends behind it, however big the head and wherever it leans
    if (p.hand === "behind") wrist = H(side * 16, 44);
    // a hand in a pocket reaches it on every build, with the elbow out to the side
    if (p.hand === "pocket") {
      wrist = T(side * (bw(m.hip) - 7 * (0.5 + 0.5 * limbK)), lerp(m.hipTop, m.hip, 0.85));
      const d = Math.hypot(wrist[0] - root[0], wrist[1] - root[1]);
      const k = (d * 1.075) / (B.upper + B.fore);
      const [u, f] = [B.upper * k, B.fore * k];
      const a = (u * u - f * f + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, u * u - a * a));
      const [ux, uy] = [(wrist[0] - root[0]) / d, (wrist[1] - root[1]) / d];
      elbow = [root[0] + ux * a + uy * h * side, root[1] + uy * a - ux * h * side];
    }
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

  // never wider than the jaw above it
  const neckW = Math.min(B.neckW * (0.5 + 0.5 * limbK) * (build.neck ?? 1), headK * (sex === "m" ? 25.5 : 21));
  return { sex, m, bw, T, F, turn, yaw, pitch: angle.pitch ?? 0, H, headK, headRoll: roll, arms, legs, shoulderX, neckW, nape: H(-6.5 * yaw, 76), napeW: neckW * 0.94, bust: build.bust ?? 1, muscle: build.muscle ?? 0, soft: build.soft ?? 0, limbK };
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

// --- where the arm joins the trunk ---------------------------------------------------------------------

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
  const pts: P[] = [R.T(s * (n + 0.5), m.neck - 6 - lift), R.T(s * (n + 2.6), m.neck - 1.4 - lift), R.T(s * lerp(n, sx, 0.46), m.neck + slope * (0.3 - R.muscle * 0.12) - lift)];
  if (!high) pts.push(R.T(s * lerp(n, sx, 0.88), m.shoulder - 3.4 - lift - ease * 0.35));
  // the round of the shoulder
  pts.push(on(arm, 0.01, wide(arm.skin, 0.01, 1) * (high ? 0.9 : 0.8) + ease * 0.8));
  return smooth([...pts, out(0.12), out(0.24), out(0.38)].map((q) => [q[0], q[1]] as const), false);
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

/** Keeps the top of a leg within the hips, `ease` out from them, so it can't stick out at the side. */
export function underHip(R: Rig, leg: Leg, ease: number): (x: number, y: number) => boolean {
  const low = on(leg, 0.12)[1];
  const from = Math.min(R.m.hip, low) - 12;
  // it lets go little by little, so the hip runs into the leg in one line
  return (x, y) => y > low || Math.abs(x - R.T(0, y)[0]) <= R.bw(y) + ease + Math.max(0, (y - from) / (low - from)) ** 2 * 3;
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

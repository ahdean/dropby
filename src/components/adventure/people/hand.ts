/**
 * Hands. There's one hand, with the bones of a real one: a palm, four fingers
 * of three bones each and a thumb, every one its true share of the hand's
 * length. A pose bends its joints and turns it; it's then drawn from the side
 * we see, nearest parts in front. So a hand is the same length whatever it
 * does, its fingers get shorter only when they point at us, and none is ever
 * missing.
 *
 * Its own space, in hand lengths: the wrist at (0, 0, 0), y along the hand
 * to the tip of the middle finger (1), x towards the thumb, z out of the back.
 */
import { BASE, DEEP, LINE, Mask, SHADE, SHINE, clamp, lerp, smooth, smoothstep, type Art, type P, type Pt } from "./canvas";
import { wide, type Arm, type Rig } from "./rig";

type V = readonly [number, number, number];
const RAD = Math.PI / 180;

/** The hand's length, from the wrist to the tip of the middle finger, in the drawing's units: about a tenth of someone's height, as a real one is. */
export const HAND_LENGTH = { m: 31.5, f: 27.6 } as const;

/** The four fingers, from the index to the little one: where the knuckle is, the three bones, and how thick it is at the knuckle, the two joints and the tip (half). */
export const FINGERS: readonly { at: V; bones: readonly [number, number, number]; r: readonly [number, number, number, number] }[] = [
  { at: [0.13, 0.485, 0], bones: [0.218, 0.13, 0.092], r: [0.057, 0.05, 0.045, 0.038] },
  { at: [0.043, 0.5, 0.012], bones: [0.238, 0.145, 0.1], r: [0.058, 0.051, 0.046, 0.039] },
  { at: [-0.045, 0.478, 0.006], bones: [0.222, 0.138, 0.096], r: [0.055, 0.048, 0.043, 0.037] },
  { at: [-0.126, 0.436, -0.012], bones: [0.176, 0.1, 0.086], r: [0.05, 0.042, 0.038, 0.033] },
];
/** The thumb: its root by the wrist, and its bones: the one in the palm, and the two past it. */
export const THUMB = { at: [0.1, 0.11, -0.03] as V, bones: [0.235, 0.165, 0.128] as const, r: [0.08, 0.068, 0.055, 0.043] as const };

/** How a hand is held. */
export interface HandPose {
  /** Turned about its length: 0 its back to us, 90 the thumb's side, 180 the palm. */
  roll: number;
  /** Tipped towards us (+) or away (−), degrees. */
  tip?: number;
  /** How far each finger bends at its three joints (degrees), from the index to the little one. */
  bend: readonly [Bend, Bend, Bend, Bend];
  /** How far each finger leans towards the thumb's side (degrees). */
  lean: readonly [number, number, number, number];
  /** Which way the thumb's three bones point. */
  thumb: readonly [V, V, V];
  /** The lines of the palm show. */
  creases?: boolean;
}
type Bend = readonly [number, number, number];

const curl = (a: number, b: number, c: number): Bend => [a, b, c];
/** The thumb across the front of bent fingers. */
const OVER: HandPose["thumb"] = [[0.4, 0.72, -0.6], [0, 0.66, -0.75], [-0.94, 0.28, -0.2]];
const SHUT: HandPose["bend"] = [curl(74, 98, 56), curl(78, 100, 58), curl(80, 100, 58), curl(82, 98, 58)];

export const HAND_POSES = {
  // hanging, half turned to us: the fingers curl in a little, each a little more than the last
  relaxed: {
    roll: 38,
    bend: [curl(8, 16, 10), curl(14, 23, 14), curl(19, 28, 16), curl(23, 30, 16)],
    lean: [2, 0, -1, -3],
    thumb: [[0.36, 0.84, -0.4], [0.12, 0.91, -0.4], [0.04, 0.96, -0.26]],
  },
  // on a hip: the fingers over the front of it, the thumb along the waist
  hip: {
    roll: 6,
    tip: -6,
    bend: [curl(8, 18, 12), curl(10, 20, 14), curl(12, 22, 14), curl(14, 24, 14)],
    lean: [4, 1, -2, -6],
    thumb: [[0.56, 0.8, -0.24], [0.5, 0.84, -0.2], [0.28, 0.95, -0.16]],
  },
  // laid on the other arm: the fingers go round it
  tucked: {
    roll: 12,
    bend: [curl(16, 34, 22), curl(18, 36, 24), curl(20, 38, 24), curl(24, 40, 24)],
    lean: [2, 0, -1, -4],
    thumb: [[0.46, 0.84, -0.3], [0.28, 0.93, -0.22], [0.1, 0.98, -0.16]],
  },
  // hands together: the one in front, its fingers round the other
  clasp: {
    roll: 14,
    bend: [curl(22, 40, 24), curl(24, 42, 26), curl(26, 44, 26), curl(30, 44, 26)],
    lean: [2, 0, -1, -3],
    thumb: [[0.42, 0.86, -0.28], [0.16, 0.95, -0.26], [-0.1, 0.98, -0.18]],
  },
  // and the one behind, shut in it
  under: {
    roll: 20,
    bend: [curl(78, 96, 50), curl(80, 98, 50), curl(82, 98, 50), curl(84, 96, 50)],
    lean: [0, 0, 0, 0],
    thumb: [[0.3, 0.9, -0.3], [0, 0.95, -0.3], [-0.3, 0.92, -0.25]],
  },
  // shut, its front to us, the thumb across the fingers
  fist: { roll: 200, bend: SHUT, lean: [0, 0, 0, 0], thumb: OVER },
  // shut and hanging: turned to show the thumb over the fingers
  fistDown: { roll: 158, bend: SHUT, lean: [0, 0, 0, 0], thumb: OVER },
  // in a pocket: the back of it to us, the thumb left outside
  pocket: {
    roll: 16,
    bend: [curl(10, 16, 10), curl(12, 18, 12), curl(14, 20, 12), curl(16, 22, 12)],
    lean: [2, 0, -1, -3],
    thumb: [[0.6, 0.78, -0.2], [0.42, 0.9, -0.14], [0.2, 0.98, -0.1]],
  },
  // shut round a strap: the back of it to us
  grip: {
    roll: 14,
    tip: 8,
    bend: [curl(34, 96, 50), curl(38, 98, 50), curl(42, 98, 50), curl(48, 96, 50)],
    lean: [2, 0, -1, -2],
    thumb: [[0.4, 0.86, -0.32], [0.06, 0.95, -0.3], [-0.4, 0.88, -0.24]],
  },
  // held up, the palm to us
  open: {
    roll: 188,
    bend: [curl(4, 8, 5), curl(3, 6, 5), curl(5, 8, 6), curl(8, 12, 8)],
    lean: [13, 3, -8, -22],
    thumb: [[0.72, 0.68, -0.16], [0.66, 0.74, -0.12], [0.44, 0.89, -0.08]],
    creases: true,
  },
  // out in front, the back of it to us, the fingers a little apart
  reach: {
    roll: 10,
    bend: [curl(10, 16, 10), curl(8, 16, 10), curl(12, 18, 10), curl(16, 22, 12)],
    lean: [7, 1, -4, -12],
    thumb: [[0.66, 0.74, -0.2], [0.6, 0.78, -0.18], [0.4, 0.9, -0.14]],
  },
  // two fingers up, the thumb over the other two
  peace: {
    roll: 186,
    bend: [curl(2, 5, 4), curl(2, 5, 4), curl(76, 98, 50), curl(78, 96, 50)],
    lean: [10, -9, -2, -3],
    thumb: [[0.3, 0.74, -0.62], [-0.36, 0.56, -0.74], [-0.95, 0.28, -0.08]],
  },
  // --- and the shapes of a hand whose place in the round is known ---
  // shut, however it's turned
  shut: { roll: 180, bend: SHUT, lean: [0, 0, 0, 0], thumb: OVER },
  // the fingers together and all but straight, the thumb beside them
  flat: {
    roll: 0,
    bend: [curl(7, 9, 6), curl(6, 8, 6), curl(7, 9, 6), curl(9, 11, 7)],
    lean: [1, 0, -1, -3],
    thumb: [[0.5, 0.84, -0.2], [0.34, 0.92, -0.16], [0.14, 0.98, -0.1]],
  },
  // at the chin: the first finger along one side of the jaw and the thumb along the other, the rest curled in under it
  chin: {
    roll: 0,
    bend: [curl(16, 14, 8), curl(62, 74, 40), curl(70, 82, 44), curl(76, 84, 46)],
    lean: [6, 0, 0, 0],
    thumb: [[0.46, 0.8, -0.38], [0.3, 0.92, -0.24], [0.1, 0.99, -0.1]],
  },
  // the first finger out
  point: {
    roll: 0,
    bend: [curl(4, 7, 5), curl(70, 92, 52), curl(76, 96, 54), curl(80, 94, 54)],
    lean: [2, 0, 0, 0],
    thumb: [[0.42, 0.74, -0.54], [0.06, 0.68, -0.73], [-0.8, 0.5, -0.32]],
  },
  // a little round something, or under it
  cup: {
    roll: 0,
    bend: [curl(16, 26, 14), curl(18, 28, 16), curl(20, 30, 16), curl(24, 32, 18)],
    lean: [3, 0, -1, -4],
    thumb: [[0.56, 0.74, -0.36], [0.36, 0.86, -0.36], [0.16, 0.94, -0.3]],
  },
} satisfies Record<string, HandPose>;
export type HandPoseId = keyof typeof HAND_POSES;

/** A piece of a hand: two joints (page place, and how near), how thick at each, and which part it's of: 0 the palm, 1–4 the fingers, 5 the thumb. */
interface Bone {
  part: number;
  a: V;
  b: V;
  ra: number;
  rb: number;
  /** How far along its finger it starts and ends (0 the knuckle, 1 the tip). */
  from: number;
  to: number;
  /** The side its nail is on, for the last bone of each. */
  nail?: V;
}

const norm = (v: V): V => {
  const d = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / d, v[1] / d, v[2] / d];
};
const go = (p: V, d: V, l: number): V => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];

/** The hand's joints in its own space: each finger's four places, then the thumb's, and the way each one's nail faces. */
export function handJoints(pose: HandPose): { fingers: V[][]; nails: V[] } {
  const nails: V[] = [];
  const fingers = FINGERS.map((f, i) => {
    const lean = pose.lean[i] * RAD;
    const pts: V[] = [f.at];
    let bent = 0;
    for (let j = 0; j < 3; j++) {
      bent += pose.bend[i][j] * RAD;
      // (fingers draw together as they bend)
      const side = lean * Math.max(0, Math.cos(bent));
      pts.push(go(pts[j], [Math.sin(side) * Math.cos(bent), Math.cos(side) * Math.cos(bent), -Math.sin(bent)], f.bones[j]));
    }
    nails.push([0, Math.sin(bent), Math.cos(bent)]);
    return pts;
  });
  const t: V[] = [THUMB.at];
  pose.thumb.forEach((d, j) => t.push(go(t[j], norm(d), THUMB.bones[j])));
  // (a thumb's nail faces out to the side as much as up)
  const d = norm(pose.thumb[2]);
  const out: V = [0.62, 0, 0.78];
  const k = out[0] * d[0] + out[1] * d[1] + out[2] * d[2];
  nails.push(norm([out[0] - d[0] * k, out[1] - d[1] * k, out[2] - d[2] * k]));
  return { fingers: [...fingers, t], nails };
}

/** A fist that hangs is turned out a little, and an open hand that isn't held up from the back. */
function poseOf(arm: Arm): HandPoseId {
  if (arm.hold) return arm.hand === "fist" ? "shut" : arm.hand as HandPoseId;
  const down = Math.cos(arm.handTurn);
  if (arm.hand === "fist" && down > 0.35) return "fistDown";
  if (arm.hand === "open" && down > -0.3) return "reach";
  return arm.hand as HandPoseId;
}

/** Which way a hand is turned to us, for the way its arm is: in a still pose as the pose says, and one that hangs turns with the body. */
function rollOf(R: Rig, arm: Arm, pose: HandPose): number {
  if (arm.hand !== "relaxed") return pose.roll;
  // (we see the back of the nearer hand, and more of the thumb's side of the further one)
  return pose.roll + arm.side * clamp(R.turn, -1, 1) * 20;
}

export interface Hand {
  /** All of it, and the palm alone. */
  shape: Mask;
  palm: Mask;
  /** The thumb with its root, and how far along the hand (0 the wrist, 1 the fingertips) and out from its middle a place is. */
  thumb: Mask;
  along: (x: number, y: number) => P;
  /** Draws what's on it: a line between fingers and round what lies in front, the shade, and the nails. */
  detail: () => void;
}

const KEPT = new WeakMap<Art, Map<Arm, Hand | null>>();
/** An arm's hand (worked out once for each drawing). */
export function makeHand(g: Art, R: Rig, arm: Arm, skin: number): Hand | null {
  let all = KEPT.get(g);
  if (!all) KEPT.set(g, (all = new Map()));
  let h = all.get(arm);
  if (h === undefined) all.set(arm, (h = arm.hand === "behind" ? null : build(g, R, arm, HAND_POSES[poseOf(arm)], skin)));
  return h;
}

/** A hand in the round: the way its fingers point, and from its own space to the page. */
function frameOf(hold: NonNullable<Arm["hold"]>, right: boolean): { y: V; turn: (v: V) => V } {
  const { fingers: y, back: z } = hold;
  const s = right ? 1 : -1;
  const x: V = [(y[1] * z[2] - y[2] * z[1]) * s, (y[2] * z[0] - y[0] * z[2]) * s, (y[0] * z[1] - y[1] * z[0]) * s];
  return { y, turn: (v) => [x[0] * v[0] + y[0] * v[1] + z[0] * v[2], x[1] * v[0] + y[1] * v[1] + z[1] * v[2], x[2] * v[0] + y[2] * v[1] + z[2] * v[2]] };
}

function build(g: Art, R: Rig, arm: Arm, pose: HandPose, skin: number): Hand {
  const L = HAND_LENGTH[R.sex] * R.handK;
  // small pictures need sturdier fingers, or they'd be all line
  const slim = (R.sex === "f" ? 0.93 : 1) * (g.S < 0.8 ? 1.16 : 1);
  const w = arm.joints[2];
  const held = arm.hold ? frameOf(arm.hold, R.rear ? arm.side === 1 : arm.side === -1) : null;
  // (which way it runs on the page: a hand that points at us, the way its arm does)
  const lies: P = [Math.sin(arm.handTurn) * arm.side, Math.cos(arm.handTurn)];
  const dir: P = held ? ((q) => { const l = Math.hypot(q[0], q[1]) || 1; return [q[0] / l, q[1] / l] as P; })([held.y[0] + lies[0] * 0.3, held.y[1] + lies[1] * 0.3]) : lies;
  // where the thumb's side is when the back of the hand is to us (the other way round from behind someone)
  const flip = (R.rear ? 1 : -1) * arm.side;
  const ex: P = [dir[1] * flip, -dir[0] * flip];
  const roll = (rollOf(R, arm, pose) - (R.rear ? 180 : 0)) * RAD;
  const tip = (pose.tip ?? 0) * RAD;
  const [cr, sr, ct, st] = [Math.cos(roll), Math.sin(roll), Math.cos(tip), Math.sin(tip)];
  const spin = ([x, y, z]: V): V => {
    const [x1, z1] = [x * cr - z * sr, z * cr + x * sr];
    return [x1, y * ct - z1 * st, z1 * ct + y * st];
  };
  /** From the hand's own space to the page, and how near it is there. */
  const page = (v: V): V => {
    if (held) { const q = held.turn(v); return [w[0] + q[0] * L, w[1] + q[1] * L, q[2] * L]; }
    const [x, y, z] = spin(v);
    return [w[0] + (dir[0] * y + ex[0] * x) * L, w[1] + (dir[1] * y + ex[1] * x) * L, z * L];
  };
  /** The way something faces, on the page. */
  const face = (v: V): V => {
    if (held) return held.turn(v);
    const [x, y, z] = spin(v);
    return [dir[0] * y + ex[0] * x, dir[1] * y + ex[1] * x, z];
  };

  const { fingers: all, nails } = handJoints(pose);
  // (a woman's hand is narrower for its length)
  const thin = R.sex === "f" ? 0.93 : 1;
  const narrow = (v: V): V => [v[0] * thin, v[1], v[2]];
  const fingers = all.map((f) => f.map(narrow));
  const knuckle = FINGERS.map((f) => narrow(f.at));
  const bones: Bone[] = [];
  const wrist = (wide(arm.skin, 2, 1) + wide(arm.skin, 2, 2)) / 2;
  // the palm: from the wrist to each knuckle, and the heel of the thumb
  const root: V = [w[0], w[1], 0];
  for (const [i, f] of FINGERS.entries()) bones.push({ part: 0, a: root, b: page(knuckle[i]), ra: wrist, rb: f.r[0] * L * 1.06 * lerp(1, slim, 0.6), from: 0, to: 0 });
  const t = fingers[4].map(page);
  bones.push({ part: 0, a: t[0], b: t[1], ra: THUMB.r[0] * L * slim, rb: THUMB.r[1] * L * slim, from: 0, to: 0 });
  for (let i = 0; i < 5; i++) {
    const pts = fingers[i].map(page);
    const r = (i < 4 ? FINGERS[i].r : THUMB.r).map((v) => v * L * slim);
    const lens = i < 4 ? FINGERS[i].bones : THUMB.bones;
    const first = i < 4 ? 0 : 1;
    const total = lens.slice(first).reduce((a, b) => a + b, 0);
    let run = 0;
    for (let j = first; j < 3; j++) {
      const next = run + lens[j] / total;
      // (the last joint is short of the tip by the round of it)
      const last = j === 2;
      const end: V = last ? go(pts[2], [pts[3][0] - pts[2][0], pts[3][1] - pts[2][1], pts[3][2] - pts[2][2]], 1 - r[3] / (lens[2] * L)) : pts[j + 1];
      bones.push({ part: i + 1, a: pts[j], b: end, ra: r[j], rb: r[j + 1], from: run, to: next, ...(last ? { nail: face(nails[i]) } : {}) });
      run = next;
    }
  }

  // the palm's outline: drawn tight round its joints, with the web between the thumb and the first finger
  const round = (c: V, r: number): P[] => Array.from({ length: 20 }, (_, i): P => [c[0] + Math.cos((i / 20) * Math.PI * 2) * r, c[1] + Math.sin((i / 20) * Math.PI * 2) * r]);
  const heel = page([-0.115 * thin, 0.17, -0.02]);
  const knuckles = FINGERS.map((f, i) => [page(knuckle[i]), f.r[0] * L * 1.04 * lerp(1, slim, 0.6)] as const);
  const hand = hull([...round(root, wrist * 0.98), ...round(heel, 0.07 * L * slim), ...round(t[0], 0.075 * L * slim), ...knuckles.flatMap(([c, r]) => round(c, r))]);
  const web = hull([...round(t[0], 0.05 * L), ...round(mixV(t[0], t[1], 0.62), 0.05 * L), ...round(mixV(root, knuckles[0][0], 0.86), 0.03 * L)]);
  const mount = g.stroke([[t[0][0], t[0][1]], [t[1][0], t[1][1]]], [THUMB.r[0] * 2 * L * slim, THUMB.r[1] * 2 * L * slim]);
  const palm = g.mask(hand, web).or(mount);

  // --- what's in front at each pixel ---
  const x0 = Math.max(0, Math.floor((Math.min(palm.x0 / g.S, ...bones.map((b) => Math.min(b.a[0], b.b[0]) - Math.max(b.ra, b.rb) - g.dx(0))) - 1) * g.S));
  const x1 = Math.min(g.w - 1, Math.ceil((Math.max(palm.x1 / g.S, ...bones.map((b) => Math.max(b.a[0], b.b[0]) + Math.max(b.ra, b.rb) - g.dx(0))) + 1) * g.S));
  const y0 = Math.max(0, Math.floor((Math.min(palm.y0 / g.S, ...bones.map((b) => Math.min(b.a[1], b.b[1]) - Math.max(b.ra, b.rb) - g.dy(0))) - 1) * g.S));
  const y1 = Math.min(g.h - 1, Math.ceil((Math.max(palm.y1 / g.S, ...bones.map((b) => Math.max(b.a[1], b.b[1]) + Math.max(b.ra, b.rb) - g.dy(0))) + 1) * g.S));
  const [bw, bh] = [Math.max(0, x1 - x0 + 1), Math.max(0, y1 - y0 + 1)];
  const part = new Int8Array(bw * bh).fill(-1);
  const near = new Float32Array(bw * bh);
  const along = new Float32Array(bw * bh);
  const light = new Float32Array(bw * bh);
  const shape = new Mask(g.w, g.h);
  // the palm as one flat piece: how near each place of it is, from its joints
  const back = face([0, 0, 1]);
  const flat: V = back[2] >= 0 ? back : [-back[0], -back[1], -back[2]];
  const palmLight = dot(norm([flat[0], flat[1], flat[2] + 0.35]), LIGHT_FROM);
  for (let py = 0; py < bh; py++)
    for (let px = 0; px < bw; px++) {
      const x = g.dx(px + x0);
      const y = g.dy(py + y0);
      const i = py * bw + px;
      let best = -1;
      let z = -1e9;
      const over = palm.has(px + x0, py + y0);
      let palmZ = 0;
      let palmW = 0;
      for (const [n, b] of bones.entries()) {
        const [ux, uy] = [b.b[0] - b.a[0], b.b[1] - b.a[1]];
        const len = ux * ux + uy * uy;
        const k = len ? clamp(((x - b.a[0]) * ux + (y - b.a[1]) * uy) / len, 0, 1) : 0;
        const r = lerp(b.ra, b.rb, k);
        const [ox, oy] = [x - b.a[0] - ux * k, y - b.a[1] - uy * k];
        const d = ox * ox + oy * oy;
        const mid = lerp(b.a[2], b.b[2], k);
        if (b.part === 0) {
          // (the palm is as thick as a finger, and one smooth piece: its joints' nearness, blended)
          if (!over) continue;
          const v = 1 / (0.4 + d) ** 2;
          palmZ += (mid + r * 0.94) * v;
          palmW += v;
          continue;
        }
        if (d > r * r) continue;
        const front = mid + Math.sqrt(r * r - d);
        if (front > z) {
          z = front;
          best = n;
          part[i] = b.part;
          along[i] = lerp(b.from, b.to, k);
          // the light on it: round across, and leaning the way the bone does
          const l = Math.sqrt(len) || 1;
          const s = clamp(Math.sqrt(d) / r, 0, 1);
          const axis = norm([ux, uy, b.b[2] - b.a[2]]);
          const up = norm([-axis[2] * axis[0], -axis[2] * axis[1], 1 - axis[2] * axis[2]]);
          const c = Math.sqrt(1 - s * s);
          const q = Math.sqrt(d) || 1;
          const nx = l > 0.3 ? (ox / q) * s + up[0] * c : ox / r;
          const ny = l > 0.3 ? (oy / q) * s + up[1] * c : oy / r;
          light[i] = dot(norm([nx, ny, up[2] * c + 0.12]), LIGHT_FROM);
        }
      }
      if (over) {
        palmZ /= palmW || 1;
        // (at its root a finger is one with the palm)
        if (best < 0 || palmZ > z + 0.02 * L) {
          z = palmZ;
          part[i] = 0;
          along[i] = 0;
          light[i] = palmLight;
          best = 0;
        }
      }
      if (best < 0) continue;
      near[i] = z;
      shape.set(px + x0, py + y0);
    }

  // (a gap a shut hand would leave between the thumb and the fingers is closed, and dark)
  const gaps = g.solid(shape, 0.02 * L * L).minus(shape);

  return {
    shape: shape.or(gaps),
    palm,
    thumb: shape.where((x, y) => part[(y - y0) * bw + x - x0] === 5).or(mount.and(shape)),
    along: (x, y) => [((x - w[0]) * dir[0] + (y - w[1]) * dir[1]) / L, (((x - w[0]) * ex[0] + (y - w[1]) * ex[1]) / L)],
    detail: () => {
      const fine = g.S > 1.2;
      const at = (x: number, y: number) => (x < 0 || y < 0 || x >= bw || y >= bh ? -1 : y * bw + x);
      // how far along the hand (from the wrist) a place is
      const down = (x: number, y: number) => (g.dx(x) - w[0]) * dir[0] + (g.dy(y) - w[1]) * dir[1];
      const past = shape.where((x, y, i) => g.mat[i] === skin && g.tone[i] !== LINE && (down(x, y) > 0.06 * L || part[at(x - x0, y - y0)] > 0));
      past.each((_x, _y, i) => { g.tone[i] = BASE; g.tex[i] = 0; });
      const local = (x: number, y: number) => at(x - x0, y - y0);

      // the shade: each finger's own side away from the light, the palm's far edge, and what's under something nearer
      const dark = past.where((x, y) => light[local(x, y)] < 0.3 && part[local(x, y)] > 0);
      const edge = g.away(shape, 0.05 * L, 0.035 * L).and(past);
      const under = past.where((x, y) => {
        const i = local(x, y);
        for (let k = 1; k <= Math.max(1, Math.round(0.05 * L * g.S)); k++) {
          const j = at(x - x0 - k, y - y0 - k);
          if (j >= 0 && part[j] >= 0 && near[j] > near[i] + 0.075 * L) return true;
        }
        return false;
      });
      const shade = g.round(dark.or(edge).or(under), 1).and(past);
      if (fine) {
        g.soften(past.where((x, y) => light[local(x, y)] < 0.42 && part[local(x, y)] > 0 && along[local(x, y)] > 0.2), skin, 34);
      }
      g.shade(shade, skin, SHADE);
      shade.each((_x, _y, i) => { if (g.mat[i] === skin) g.tex[i] = 0; });

      // the lines: where one part ends in front of another
      const web = 0.14;
      past.each((x, y, i) => {
        const p = local(x, y);
        let strong = 0;
        for (const [u, v] of SIDES) {
          const q = at(x - x0 + u, y - y0 + v);
          if (q < 0 || part[q] < 0) continue;
          const step = near[q] - near[p];
          if (step < 0 || (step === 0 && part[q] >= part[p])) continue;
          const [a, b] = [part[p], part[q]];
          const two = a > 0 && b > 0 && a !== b;
          const size = step / L;
          // side by side, fingers part a little way past the knuckles; anything well in front has a line all round
          const s = Math.min(along[p], along[q]);
          if (two && a < 5 && b < 5 && size < 0.05) strong = Math.max(strong, smoothstep((s - web) / 0.12));
          else if (size > 0.036) strong = Math.max(strong, smoothstep((size - 0.03) / 0.03));
        }
        if (strong < 0.12) return;
        if (!fine) {
          if (strong > 0.6 && g.tone[i] !== LINE) { g.tone[i] = SHADE; g.tex[i] = g.S > 0.8 ? -40 : 0; }
          return;
        }
        // (it fades out towards the knuckles)
        if (strong > 0.5) { g.tone[i] = DEEP; g.tex[i] = 0; }
        else { g.tone[i] = SHADE; g.tex[i] = -Math.round(60 * strong); }
      });

      if ((held ? back[2] < -0.45 && pose !== HAND_POSES.shut : pose.creases) && fine) {
        const crease = (pts: V[]) => g.stroke(smooth(pts.map((v): Pt => { const q = page(v); return [q[0], q[1]]; }), false), [0.2, 0.7, 0.5, 0.2]).and(past);
        for (const c of [[[0.17, 0.38, 0], [0.07, 0.34, 0], [0.035, 0.24, 0], [0.04, 0.14, 0]], [[-0.17, 0.35, 0], [-0.07, 0.36, 0], [0.02, 0.4, 0], [0.08, 0.45, 0]]] as V[][])
          crease(c).each((_x, _y, i) => { if (g.tone[i] >= BASE) { g.tone[i] = BASE; g.tex[i] = -44; } });
      }
      // the knuckles, on the back of the hand: a small soft dip past each, and a fainter one between them running up towards the wrist
      if (fine && back[2] > 0.4) {
        const flatly = (v: V): P => { const q = page(v); return [q[0], q[1]]; };
        for (const [i, k] of knuckle.entries()) {
          if (pose.bend[i][0] > 48) continue;
          const y = k[1] + 0.02;
          g.crease(past, skin, [flatly([k[0] - 0.036 * thin, y - 0.012, 0]), flatly([k[0], y + 0.012, 0]), flatly([k[0] + 0.036 * thin, y - 0.012, 0])], [0.03 * L, 0.06 * L, 0.03 * L], 48, { from: 0.4, to: 0.4 });
          if (i < 3) {
            const o = knuckle[i + 1];
            const m = [(k[0] + o[0]) / 2, (k[1] + o[1]) / 2] as const;
            g.crease(past, skin, [flatly([m[0], m[1] + 0.03, 0]), flatly([m[0] * 0.8, m[1] - 0.12, 0])], [0.04 * L, 0.03 * L], 34, { from: 0.1, to: 0.9 });
          }
        }
      }
      gaps.each((_x, _y, i) => { if (g.mat[i] === skin && g.tone[i] !== LINE) { g.tone[i] = DEEP; g.tex[i] = 0; } });
      // the joints of each finger: a small crease across it, on its back or inside its bend
      if (g.S > 1.6) for (const b of bones) {
        if (!b.part || b.to >= 1 || (b.part === 5 && b.to < 0.5)) continue;
        const [ax, ay] = [b.b[0] - b.a[0], b.b[1] - b.a[1]];
        const l = Math.hypot(ax, ay);
        // (seen end on, it has none)
        if (l < 0.05 * L) continue;
        const [ux, uy, r] = [-ay / l, ax / l, b.rb * 0.92];
        const joint = g.stroke([[b.b[0] - ux * r, b.b[1] - uy * r], [b.b[0] + ux * r, b.b[1] + uy * r]], 0.5).and(past);
        joint.each((x, y, i) => { const q = local(x, y); if (q >= 0 && part[q] === b.part && g.tone[i] >= BASE) g.tex[i] = -46; });
      }
      // nails, on the fingers whose backs we see
      if (g.S > 1.6) for (const b of bones) {
        if (!b.nail || b.nail[2] < 0.42) continue;
        const c = mixV(b.a, b.b, 0.78);
        const r = lerp(b.ra, b.rb, 0.78);
        const [ax, ay] = [b.b[0] - b.a[0], b.b[1] - b.a[1]];
        const l = Math.hypot(ax, ay) || 1;
        const mid: P = [c[0] + b.nail[0] * r * 0.55, c[1] + b.nail[1] * r * 0.55];
        const half = Math.min(0.03 * L, l * 0.34);
        const nail = g.stroke([[mid[0] - (ax / l) * half, mid[1] - (ay / l) * half], [mid[0] + (ax / l) * half, mid[1] + (ay / l) * half]], r * 1.06);
        nail.each((x, y, i) => { const q = local(x, y); if (q >= 0 && part[q] === b.part && past.has(x, y) && g.tone[i] > DEEP) { g.tex[i] = 0; g.tone[i] = g.tone[i] === SHADE ? BASE : SHINE; } });
      }
    },
  };
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Where the light comes from: the top left, and the front. */
const LIGHT_FROM: V = [-0.56, -0.4, 0.726];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mixV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** The tightest outline round some places. */
function hull(pts: P[]): P[] {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P[]) => {
    const out: P[] = [];
    for (const p of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(s), ...half(s.reverse())];
}

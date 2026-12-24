/** Skin: the trunk, neck, arms, hands, legs and bare feet, drawn on the skeleton. */
import { BASE, DEEP, LIGHT, SHADE, add, lerp, oval, smooth, type Art, type Mask, type P, type Pt } from "./canvas";
import { CX, GROUND, along, limbShape, on, type Arm, type Leg, type Rig } from "./rig";

/** What each pixel is made of. */
export const M = {
  skin: 1,
  lip: 2,
  white: 3,
  iris: 4,
  pupil: 5,
  brow: 6,
  hair: 7,
  tips: 8,
  beard: 9,
  top: 10,
  accent: 11,
  inner: 12,
  bottom: 13,
  shoe: 14,
  sole: 15,
  hat: 16,
  trim: 17,
  metal: 18,
  frame: 19,
  lens: 20,
  blush: 21,
  mark: 22,
  mouth: 23,
  tongue: 24,
  leather: 25,
  glow: 26,
  petal: 27,
  leaf: 28,
  pale: 29,
  fur: 30,
  sock: 31,
  ink: 32,
  denimThread: 33,
  jewel: 34,
  /** Hair cut to the skin: stubble and shaved sides. */
  shorn: 35,
} as const;

/** The right and left sides of an upright outline (given for the right side, top to bottom), bent to the pose. */
export function trunk(R: Rig, right: readonly Pt[], left: readonly Pt[] = right): P[] {
  const pts: Pt[] = [];
  for (const [u, y, k] of right) {
    const p = R.T(u, y);
    pts.push([p[0], p[1], k]);
  }
  for (let i = left.length - 1; i >= 0; i--) {
    const [u, y, k] = left[i];
    const p = R.T(-u, y);
    pts.push([p[0], p[1], k]);
  }
  return smooth(pts);
}

/** How far the chest stands out at the side the body is turned to. */
export function chestOut(R: Rig, side: number): number {
  const t = side * R.turn;
  if (t <= 0) return 0;
  return t * (R.sex === "f" ? 3 * R.bust : 1.2 + R.muscle * 1.4);
}

/** Half-width points of the bare trunk down one side, `ease` units out. */
export function sidePoints(R: Rig, side: number, ease: (y: number) => number, from: number, to: number): Pt[] {
  const m = R.m;
  const out: Pt[] = [];
  for (const y of [m.armpit, m.chest + 2, m.under, (m.under + m.waist) / 2, m.waist, m.hipTop, (m.hipTop + m.hip) / 2, m.hip, m.crotch]) {
    if (y < from - 0.5 || y > to + 0.5) continue;
    const bulge = y === m.chest + 2 ? chestOut(R, side) : y === m.armpit || y === m.under ? chestOut(R, side) * 0.45 : 0;
    const belly = R.soft * (y === m.waist ? 1.5 : 0);
    out.push([R.bw(y) + bulge + belly + ease(y), y]);
  }
  return out;
}

const HAND_LEN = { m: 1.2, f: 1.02 };

export function handFrame(R: Rig, arm: Arm): (x: number, y: number) => P {
  const w = arm.joints[2];
  const k = HAND_LEN[R.sex] * (0.6 + 0.4 * R.limbK);
  const dx = Math.sin(arm.handTurn) * arm.side;
  const dy = Math.cos(arm.handTurn);
  // the thumb's side is the one towards the body
  let nx = dy;
  let ny = -dx;
  if (nx * arm.side > 0) {
    nx = -nx;
    ny = -ny;
  }
  return (x, y) => [w[0] + (dx * y + nx * x) * k, w[1] + (dy * y + ny * x) * k];
}

function drawHand(g: Art, R: Rig, arm: Arm) {
  const at = handFrame(R, arm);
  const poly = (pts: Pt[]) =>
    smooth(
      pts.map(([x, y, c]) => {
        const p = at(x, y);
        return [p[0], p[1], c] as Pt;
      }),
    );
  const wristLine = (x: number, y: number) => {
    const w = arm.joints[2];
    const a = at(0, 1);
    return (x - w[0]) * (a[0] - w[0]) + (y - w[1]) * (a[1] - w[1]) > 1.2;
  };
  const k = HAND_LEN[R.sex];
  const lines = (list: [number, number, number, number][], tone = DEEP) => {
    for (const [x0, y0, x1, y1] of list) g.shade(g.stroke([at(x0, y0), at(x1, y1)], 0.7 * k), M.skin, tone, true);
  };
  if (arm.hand === "pocket" || arm.hand === "behind") return;
  if (arm.hand === "open" || arm.hand === "peace") {
    const fingers: [number, number, number, number][] = arm.hand === "open" ? [[-4.1, 8, -7.4, 17.5], [-1.5, 9, -2.8, 21], [1.4, 9, 2.4, 21.4], [4, 8, 6.9, 18.6]] : [[-1.4, 8, -4.4, 21], [2, 8, 4.6, 21.4]];
    const palm = arm.hand === "open" ? poly([[-3.6, 0], [-5.4, 5], [-5.6, 10], [0, 11.5], [5.4, 10], [5.6, 5], [3.8, 0]]) : poly([[-3.6, 0], [-5.6, 4], [-5.8, 9], [-3, 12.2], [2, 12.2], [5.4, 10], [5.8, 5], [3.8, 0]]);
    let m = g.mask(palm);
    for (const [x0, y0, x1, y1] of fingers) m = m.or(g.stroke([at(x0, y0), at(x1, y1)], [3.4 * k, 3.1 * k, 2.7 * k]));
    if (arm.hand === "open") m = m.or(g.stroke([at(4, 3.5), at(8, 7), at(10.4, 11.4)], [4 * k, 3.4 * k, 2.6 * k]));
    g.paint(m, M.skin, { line: wristLine });
    g.shade(g.away(m, 1.6, 1.6), M.skin, SHADE);
    if (arm.hand === "peace") {
      lines([[-5, 8.4, -1.6, 8.2], [5, 5.2, -1, 8.6]]);
    } else lines([[4.4, 3.6, 2.6, 7.4], [-3.6, 7.4, 1, 6.2]], SHADE);
    return;
  }
  let shape: P[];
  if (arm.hand === "fist") shape = poly([[-3.8, 0], [-5.6, 3], [-6.2, 8], [-4.8, 12], [0, 13.2], [4.8, 12], [6.4, 8], [5.6, 3], [3.8, 0]]);
  else if (arm.hand === "hip") shape = poly([[-3.8, 0], [-4.8, 4], [-5.2, 10], [-4, 15.5], [-0.6, 17.6], [2.8, 16], [4.6, 11], [5.4, 5], [3.8, 0]]);
  else if (arm.hand === "tucked") shape = poly([[-3.8, 0], [-4.6, 4], [-4.8, 9], [-3.4, 14], [0, 15.4], [3.2, 14.4], [4.8, 10], [5.2, 4], [3.8, 0]]);
  else shape = poly([[-3.4, 0], [-4.7, 4], [-5.2, 9], [-4.9, 14], [-4.5, 18], [-3.4, 20.6], [-1.8, 22.6], [-0.4, 22.8], [0.9, 21.4], [1.9, 18], [2.5, 13.6], [3.2, 12.6], [4, 15], [5.3, 15.6], [6.2, 13], [5.9, 8], [4.6, 3], [3.4, 0]]);
  const m = g.mask(shape);
  g.paint(m, M.skin, { line: wristLine });
  g.shade(g.away(m, 1.8, 1.4), M.skin, SHADE);
  if (arm.hand === "fist") lines([[-3.2, 9, -2.8, 12.4], [0, 9.4, 0, 12.8], [3, 9, 2.8, 12.4], [5.6, 5.4, 0.4, 7.6]]);
  else if (arm.hand === "hip" || arm.hand === "tucked") lines([[-2.4, 9, -2.2, 14.8], [0.2, 9, 0, 15.6], [2.6, 9, 2.2, 14.4]]);
  else lines([[-3, 12, -2.8, 19.4], [-0.9, 12, -0.8, 21.4], [3, 6.4, 3.1, 12]]);
}

/** Where an arm joins the trunk there's no line. */
export const pastShoulder = (R: Rig, arm: Arm) => {
  const root = arm.joints[0];
  const r = Math.max(8, wideAt(arm, 0.1) * 1.18);
  return (x: number, y: number) => {
    // the outer side always has its line; the inner side starts at the armpit
    const inner = (x - root[0]) * arm.side < 1.5;
    if (!inner) return true;
    return Math.hypot(x - root[0], y - root[1]) > r * 1.35;
  };
};
const wideAt = (arm: Arm, t: number) => arm.skin.reduce((best, r) => (Math.abs(r[0] - t) < Math.abs(best[0] - t) ? r : best))[1];

export function drawArm(g: Art, R: Rig, arm: Arm) {
  const m = g.mask(limbShape(arm, arm.skin, -0.17, 2.03));
  g.paint(m, M.skin, { line: pastShoulder(R, arm) });
  g.shade(g.away(m, 3.4 * R.limbK, 1.2), M.skin, SHADE);
  // the elbow's crease, and the muscles of a strong arm
  const bent = Math.abs(arm.handTurn) > 0.9 || arm.hand === "pocket";
  g.shade(g.stroke([on(arm, 0.97, -wideAt(arm, 1) * 0.9), on(arm, 1.02, bent ? 0 : -wideAt(arm, 1) * 0.35)], 0.7), M.skin, DEEP);
  if (R.muscle > 0.4) {
    g.shade(g.stroke([on(arm, 0.3, wideAt(arm, 0.3) * 0.95), on(arm, 0.42, wideAt(arm, 0.3) * 0.3), on(arm, 0.5, -wideAt(arm, 0.3) * 0.1)], [1.2, 1, 0.4]), M.skin, SHADE);
    g.shade(g.stroke([on(arm, 1.1, wideAt(arm, 1) * 0.3), on(arm, 1.45, wideAt(arm, 1) * 0.05)], [0.9, 0.4]), M.skin, SHADE);
  }
  // a little light on the shoulder
  if (arm.side < 0) g.shade(g.stroke([on(arm, 0.02, wideAt(arm, 0.1) * 0.45), on(arm, 0.22, wideAt(arm, 0.1) * 0.55)], [1, 2, 0.8]), M.skin, LIGHT);
  drawHand(g, R, arm);
}

export function drawLeg(g: Art, R: Rig, leg: Leg) {
  const m = g.mask(limbShape(leg, leg.skin, -0.14, 2.06));
  g.paint(m, M.skin);
  g.shade(g.away(m, 4.6 * R.limbK, 0.6), M.skin, SHADE);
  // the knee
  const w = 4.4 * R.limbK;
  g.shade(g.stroke([on(leg, 0.93, w), on(leg, 0.99, w * 0.9), on(leg, 1.05, w * 0.1), on(leg, 1.03, -w * 0.7)], [0.5, 0.9, 1, 0.5]), M.skin, SHADE);
  g.shade(g.stroke([on(leg, 1.06, w * 0.6), on(leg, 1.09, -w * 0.3)], [0.8, 0.5]), M.skin, DEEP);
  if (R.muscle > 0.4) g.shade(g.stroke([on(leg, 1.2, -w * 0.4), on(leg, 1.45, -w * 0.5)], [1, 0.4]), M.skin, SHADE);
}

/** The frame of a foot: from the ankle, x outwards (towards the toes), y down. */
export function footFrame(R: Rig, leg: Leg) {
  const a = leg.joints[2];
  const k = (R.sex === "m" ? 1.1 : 0.95) * (0.55 + 0.45 * R.limbK);
  return { at: (x: number, y: number): P => [a[0] + x * leg.side * k, a[1] + y * k], k, foot: leg.foot };
}

/** An outline of a foot or shoe between one pointing at you and one pointing sideways. */
export function footShape(R: Rig, leg: Leg, front: readonly Pt[], sideways: readonly Pt[]): P[] {
  const f = footFrame(R, leg);
  return smooth(
    front.map((p, i) => {
      const q = sideways[i];
      const s = f.at(lerp(p[0], q[0], f.foot), lerp(p[1], q[1], f.foot));
      return [s[0], s[1], p[2]] as Pt;
    }),
  );
}

export function drawFoot(g: Art, R: Rig, leg: Leg) {
  const m = g.mask(
    footShape(
      R,
      leg,
      [[-4, -5], [-4.6, 1], [-6, 6], [-5.4, 10], [0, 11.4], [5.4, 10.4], [6.4, 6], [4.8, 1], [4, -5]],
      [[-4, -5], [-4.8, 2], [-5.2, 7], [-3.6, 10], [4, 10.4], [15, 10.6], [16.6, 8], [7, 1.6], [4, -5]],
    ),
  );
  g.paint(m, M.skin, { line: (_x, y) => y > leg.joints[2][1] - 1 });
  g.shade(g.away(m, 2, 2.4), M.skin, SHADE);
  const f = footFrame(R, leg);
  for (let i = 0; i < 4; i++) {
    const x = lerp(-3 + i * 2.4, 9 + i * 1.9, f.foot);
    g.shade(g.stroke([f.at(x, 8), f.at(x + 0.4, 10.4)], 0.6), M.skin, DEEP);
  }
}

/** The trunk and neck. */
export function drawTrunk(g: Art, R: Rig) {
  const m = R.m;
  const n = R.neckW;
  const side = (s: number): Pt[] => [
    [n * 0.96, m.neck - 14],
    [n * 0.98, m.neck - 6],
    [n + 2.4, m.neck - 1.6],
    [R.shoulderX * 0.56, m.neck + (m.shoulder - m.neck) * 0.2],
    [R.shoulderX * 0.94, m.shoulder - 2.6 * R.limbK],
    [R.shoulderX + 0.6, m.shoulder + 7],
    [R.bw(m.armpit) + 0.6, m.armpit - 6],
    ...sidePoints(R, s, () => 0, m.armpit, m.crotch),
    [R.bw(m.crotch) * 0.98, m.crotch + 10],
    [4, m.crotch + 6],
  ];
  const mask = g.mask(trunk(R, side(1), side(-1)));
  g.paint(mask, M.skin, { line: (x, y) => y > m.neck - 6 && Math.abs(x - CX) < R.bw(m.hip) + 9 && !(y < m.armpit - 4 && Math.abs(x - CX) > R.shoulderX - 3 && y > m.shoulder - 5) });
  g.shade(g.away(mask, R.sex === "m" ? 7 : 5.4, 0), M.skin, SHADE);
  // collar bones and the pit of the neck
  const c = R.turn * 3;
  const cy = m.neck + 4.6;
  for (const s of [-1, 1]) {
    const a = R.T(c + s * 2.6, cy + 1.2);
    const b = R.T(c * 0.6 + s * R.shoulderX * 0.42, cy - 0.6);
    const e = R.T(s * R.shoulderX * 0.78, cy - 2.6);
    g.shade(g.stroke(smooth([a, b, e], false), [1.1, 0.8, 0.4]), M.skin, SHADE);
  }
  g.shade(g.stroke([R.T(c - 1, cy + 1.4), R.T(c, cy + 3.4), R.T(c + 1, cy + 1.4)], 0.7), M.skin, DEEP);
  // the cords of the neck
  g.shade(g.stroke([R.T(R.turn * -3 + n * 0.55 * (R.turn > 0 ? -1 : 1), m.neck - 9), R.T(c + 1.6 * (R.turn > 0 ? -1 : 1), cy)], [0.4, 0.9]), M.skin, SHADE);
  // a bare middle: navel, and the line down it
  const nav = R.F(0, m.waist + 8);
  g.shade(g.stroke([nav, add(nav, [0, 2.2])], 1.1), M.skin, DEEP);
  g.shade(g.stroke([R.F(0, m.under + 2), R.F(0, m.waist + 2)], [0.4, 0.9, 0.4]), M.skin, SHADE);
  for (const s of [-1, 1]) g.shade(g.stroke(smooth([R.F(s * 0.86, m.hipTop + 3), R.F(s * 0.6, m.hip - 5), R.F(s * 0.34, m.hip + 2)], false), [0.5, 0.9, 0.4]), M.skin, SHADE);
  return mask;
}

/** The shadow under the jaw, on the neck and collar. */
export function neckShadow(g: Art, R: Rig) {
  const n = R.neckW;
  const m = R.m;
  const t = R.turn;
  g.darken(g.mask(smooth([[...R.T(-n - 2, m.neck - 20)], [...R.T(-n - 1, m.neck - 5)], [...R.T(t * 2 - 1, m.neck - 0.5)], [...R.T(n * 0.7, m.neck + 3.4)], [...R.T(n + 3, m.neck + 2)], [...R.T(n + 2, m.neck - 20)]] as Pt[])), M.skin);
}

export { BASE, GROUND, along, oval, type Mask };

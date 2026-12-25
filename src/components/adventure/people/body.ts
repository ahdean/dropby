/** Skin: the trunk, neck, arms, hands, legs and bare feet, drawn on the skeleton. */
import { BASE, DEEP, Mask, SHADE, add, byRow, clamp, lerp, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { GROUND, along, limbShape, limbT, on, onArm, hipLine, thighTop, wide, yoke, type Arm, type Leg, type Rig } from "./rig";
import { shadeArm, shadeLeg, shadeTrunk } from "./form";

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
  /** A second colour in a band round the hair. */
  mid: 36,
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
  const out = t * (R.sex === "f" ? 1 + 2.6 * R.bust : 1.2 * R.deep + R.pecs * 1.4);
  // (a broad back is already as wide as the arm lets it be)
  return R.sex === "f" ? out : Math.min(out, Math.max(0, R.shoulderX + 1 - R.bw(R.m.chest)));
}

/** How much of that is left at a height. */
export const chestAt = (R: Rig, y: number) => (R.sex === "f" ? R.full(y) : Math.exp(-(((y - R.m.chest - 2) / 9) ** 2)));
/** Heights to take a trunk's width at: close together over a woman's chest, which turns quickly. */
export function trunkRows(R: Rig, from: number, to: number, steps: number): number[] {
  const even = Array.from({ length: steps + 1 }, (_, i) => lerp(from, to, i / steps));
  if (R.sex !== "f") return even;
  const [a, b] = [R.bustY - R.bustR, R.bustY + R.bustR];
  const chest = [a, lerp(a, R.bustY, 0.5), R.bustY, ...[0.35, 0.62, 0.82, 0.95, 1.02].map((t) => R.bustY + R.bustR * t), b + 2.4, b + 5.5].filter((y) => y > from + 1 && y < to - 1);
  return [...even.filter((y, i) => i === 0 || i === steps || chest.every((c) => Math.abs(c - y) > 3.4)), ...chest].sort((p, q) => p - q);
}

/** Half-width points of the bare trunk down one side, `ease` units out. */
export function sidePoints(R: Rig, side: number, ease: (y: number) => number, from: number, to: number): Pt[] {
  const m = R.m;
  const out: Pt[] = [];
  const rows = R.sex === "f" ? trunkRows(R, m.armpit, m.crotch, 9) : [m.armpit, m.chest + 2, m.under, (m.under + m.waist) / 2, m.waist, m.hipTop, (m.hipTop + m.hip) / 2, m.hip, m.crotch];
  for (const y of rows) {
    if (y < from - 0.5 || y > to + 0.5) continue;
    // (a woman's chest is in front of the trunk, and belongs to what's worn over it)
    const bulge = R.sex === "f" ? 0 : chestOut(R, side) * chestAt(R, y);
    out.push([R.back(y) + bulge + R.belly(y, side) + ease(y), y]);
  }
  return out;
}

const HAND_LEN = { m: 1.12, f: 1.02 };

export function handFrame(R: Rig, arm: Arm): (x: number, y: number) => P {
  const w = arm.joints[2];
  const k = HAND_LEN[R.sex] * R.handK;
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

/** A hand: its shape, to be drawn as one with the arm, and then what's drawn on it. */
export function makeHand(g: Art, R: Rig, arm: Arm): { shape: Mask; detail: () => void } | null {
  const at = handFrame(R, arm);
  const poly = (pts: Pt[]) =>
    smooth(
      pts.map(([x, y, c]) => {
        const p = at(x, y);
        return [p[0], p[1], c] as Pt;
      }),
    );
  const k = HAND_LEN[R.sex] * R.handK;
  const lines = (list: [number, number, number, number][], tone = DEEP) => {
    for (const [x0, y0, x1, y1] of list) g.shade(g.stroke([at(x0, y0), at(x1, y1)], 0.7 * k), M.skin, tone, true);
  };
  if (arm.hand === "pocket" || arm.hand === "behind") return null;
  // the shade starts past the wrist, where the arm's own ends
  const dim = (m: Mask, dx: number, dy: number) => g.shade(g.away(m, dx, dy).where((x, y) => limbT(arm, g.dx(x), g.dy(y)) > 2.04), M.skin, SHADE);
  if (arm.hand === "open" || arm.hand === "peace") {
    const fingers: [number, number, number, number][] = arm.hand === "open" ? [[-4.1, 8, -7.4, 17.5], [-1.5, 9, -2.8, 21], [1.4, 9, 2.4, 21.4], [4, 8, 6.9, 18.6]] : [[-1.4, 8, -4.4, 21], [2, 8, 4.6, 21.4]];
    const palm = arm.hand === "open" ? poly([[-3.6, 0], [-5.4, 5], [-5.6, 10], [0, 11.5], [5.4, 10], [5.6, 5], [3.8, 0]]) : poly([[-3.6, 0], [-5.6, 4], [-5.8, 9], [-3, 12.2], [2, 12.2], [5.4, 10], [5.8, 5], [3.8, 0]]);
    let m = g.mask(palm);
    for (const [x0, y0, x1, y1] of fingers) m = m.or(g.stroke([at(x0, y0), at(x1, y1)], [3.4 * k, 3.1 * k, 2.7 * k]));
    if (arm.hand === "open") m = m.or(g.stroke([at(4, 3.5), at(8, 7), at(10.4, 11.4)], [4 * k, 3.4 * k, 2.6 * k]));
    const all = m;
    return {
      shape: all,
      detail: () => {
        dim(all, 1.6, 1.6);
        if (arm.hand === "peace") lines([[-5, 8.4, -1.6, 8.2], [5, 5.2, -1, 8.6]]);
        else lines([[4.4, 3.6, 2.6, 7.4], [-3.6, 7.4, 1, 6.2]], SHADE);
      },
    };
  }
  let shape: P[];
  // (it starts as wide as the wrist, and a woman's is slimmer)
  const w = (wide(arm.skin, 2, 1) + wide(arm.skin, 2, 2)) / 2 / k;
  const slim = R.sex === "f" ? 0.9 : 1;
  const from = (rest: Pt[]) => poly([[-w, 0], [-w - 0.2, 1.6], ...rest.map(([x, y]): Pt => [x * slim, y]), [w + 0.2, 1.6], [w, 0]]);
  if (arm.hand === "fist") shape = from([[-5.7, 5], [-6.2, 8.4], [-5, 12.2], [-0.6, 13.6], [4.2, 12.6], [6.3, 9], [5.8, 4.8]]);
  else if (arm.hand === "hip") shape = from([[-4.5, 5], [-5, 9.4], [-4.7, 14], [-3, 17], [-0.4, 18.6], [2.4, 18], [4.2, 15.4], [5, 10.4], [4.6, 5]]);
  else if (arm.hand === "tucked") shape = from([[-4.6, 5], [-4.9, 9.4], [-3.4, 14], [0, 15.4], [3.2, 14.4], [4.9, 10], [5, 5]]);
  else shape = from([[-4.3, 7], [-4.9, 11.6], [-4.8, 16], [-4.1, 20.4], [-2.8, 23.8], [-1.2, 24.8], [0.2, 23.6], [1.3, 20.4], [2.1, 17], [3, 17.8], [4.2, 16.4], [4.9, 13], [4.7, 9], [3.9, 5]]);
  const m = g.mask(shape);
  return {
    shape: m,
    detail: () => {
      dim(m, 1.8, 1.4);
      if (arm.hand === "fist") lines([[-3.2, 9, -2.8, 12.4], [0, 9.4, 0, 12.8], [3, 9, 2.8, 12.4], [5.6, 5.4, 0.4, 7.6]]);
      else if (arm.hand === "hip") lines([[-2.5, 9.6, -2.2, 16], [0, 9.8, 0, 17.4], [2.5, 9.6, 2.2, 16.6]]);
      else if (arm.hand === "tucked") lines([[-2.4, 9, -2.2, 14.8], [0.2, 9, 0, 15.6], [2.6, 9, 2.2, 14.4]]);
      else lines([[-2.7, 15.6, -2.4, 21.4], [-0.5, 15.6, -0.3, 23], [2.5, 9.4, 2.6, 17]]);
    },
  };
}

/** The arm's side of a limb and its shoulder, cut at the seam: `limb` is the limb from just below the shoulder. */
export function armRegion(g: Art, R: Rig, arm: Arm, limb: Mask, lift: number, ease: number): Mask {
  const past = onArm(R, arm);
  // (above the seam's end, only the shared shoulder line counts, so nothing sticks out over it)
  const low = limb.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) > 0.34);
  // (tidied with the shoulder whole, then cut at the seam, so both sides of the cut still meet in one line)
  // (below the seam, only what lies along the limb: on a folded arm the forearm passes over the shoulder's side of the chest too)
  const r = Math.max(1, Math.round(g.S));
  const along = [[r, 0], [-r, 0], [0, r], [0, -r]].reduce((all, [dx, dy]) => all.or(low.shift(dx, dy)), low);
  const m = g.neat(low.or(g.mask(yoke(R, arm, lift, ease)))).where((x, y, i) => low.d[i] === 1 || (along.has(x, y) && limbT(arm, g.dx(x), g.dy(y)) > 0.4) || past(g.dx(x), g.dy(y)));
  // (the seam runs into the inside of the arm in a curve)
  return g.solid(g.neat(m).or(m.where((_x, y) => g.dy(y) < R.m.shoulder + 7)));
}
/** The trunk's side of both shoulders. */
export function trunkShoulders(g: Art, R: Rig, lift: number, ease: number): Mask {
  let m = new Mask(g.w, g.h);
  for (const arm of R.arms) {
    const past = onArm(R, arm);
    m = m.or(g.neat(g.mask(yoke(R, arm, lift, ease))).where((x, y) => !past(g.dx(x), g.dy(y))));
  }
  return m;
}
/** Lines round an arm: none across the shoulder, where it's one piece with the trunk. */
export function armLine(g: Art, R: Rig, arm: Arm, whole: Mask) {
  return (x: number, y: number, px: number, py: number) => limbT(arm, x, y) > 0.4 || y > R.m.armpit || !g.inside(whole, px, py);
}
/** Lines round a trunk (or a shirt on it): none across the shoulders. */
export function trunkLine(g: Art, R: Rig, whole: Mask, from = R.m.armpit - 1) {
  const middle = byRow((y: number) => R.T(0, y)[0]);
  return (x: number, y: number, px: number, py: number) => y > from || Math.abs(x - middle(y)) < R.shoulderX * 0.6 || !g.inside(whole, px, py);
}

/** A bare arm, with its hand. */
const skinArm = (g: Art, R: Rig, arm: Arm) =>
  g.once(`arm ${R.arms.indexOf(arm)}`, () => {
    const limb = g.mask(limbShape(arm, arm.skin, 0.2, 2.03));
    const hand = makeHand(g, R, arm);
    return armRegion(g, R, arm, hand ? limb.or(hand.shape) : limb, 0, 0);
  });
/** The bare trunk and its side of both shoulders. */
const bareTrunk = (g: Art, R: Rig) => g.once("trunk", () => trunkCore(g, R).or(trunkShoulders(g, R, 0, 0)));

const CLOTH: readonly number[] = [M.top, M.accent, M.inner];

/** An arm with the crumbs of cloth it would leave showing at its edge taken in. */
function overCrumbs(g: Art, m: Mask): Mask {
  const most = 8 * g.S * g.S;
  const seen = new Set<number>();
  const extra = new Mask(g.w, g.h);
  const open = (x: number, y: number) => x >= 0 && y >= 0 && x < g.w && y < g.h && !m.has(x, y) && CLOTH.includes(g.mat[y * g.w + x]);
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  g.rim(m).each((x, y) => {
    for (const [u, v] of sides) {
      if (!open(x + u, y + v) || seen.has((y + v) * g.w + x + u)) continue;
      const part: [number, number][] = [[x + u, y + v]];
      seen.add((y + v) * g.w + x + u);
      for (let i = 0; i < part.length && part.length <= most; i++)
        for (const [p, q] of sides) {
          const [a, b] = [part[i][0] + p, part[i][1] + q];
          if (!open(a, b) || seen.has(b * g.w + a)) continue;
          seen.add(b * g.w + a);
          part.push([a, b]);
        }
      if (part.length <= most) for (const [a, b] of part) extra.set(a, b);
    }
  });
  return m.or(extra);
}

export function drawArm(g: Art, R: Rig, arm: Arm) {
  const hand = makeHand(g, R, arm);
  const bare = skinArm(g, R, arm);
  const body = bareTrunk(g, R);
  const m = g.seal(overCrumbs(g, bare), body);
  const whole = m.or(body);
  const line = armLine(g, R, arm, whole);
  // (and all along the edge of a top it comes out of, or lies on)
  const edge = (px: number, py: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => !m.has(px + u, py + v) && CLOTH.includes(g.mat[(py + v) * g.w + px + u]));
  g.paint(m, M.skin, { line: (x, y, px, py) => line(x, y, px, py) || edge(px, py) });
  shadeArm(g, m, M.skin, arm, arm.skin, { cut: R.armCut, light: 1 });
  armMuscles(g, R, arm, m);
  // the inside of the elbow, only where it bends
  const bend = Math.abs(Math.atan2(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) - Math.atan2(arm.joints[2][0] - arm.joints[1][0], arm.joints[2][1] - arm.joints[1][1]));
  if (bend > 0.6) g.shade(g.stroke([on(arm, 0.98, -wide(arm.skin, 1, 2) * 0.95), on(arm, 1, -wide(arm.skin, 1, 2) * 0.2)], [0.9, 0.4]), M.skin, DEEP);
  hand?.detail();
}

/** Flat shapes of shade on a limb, placed along it and across it (−1 inside … 1 outside). */
function onSkin(g: Art, limb: Arm | Leg, m: Mask) {
  const at = (t: number, s: number): P => on(limb, t, s * wide(limb.skin, t, s < 0 ? 2 : 1));
  return {
    at,
    /** A crescent: its edge, and how deep it is in the middle (along the limb). */
    crescent: (edge: [number, number][], deep: number, tone = SHADE) => {
      const n = edge.length - 1;
      const back = edge.map(([t, s], i): [number, number] => [t + deep * Math.sin((i / n) * Math.PI) ** 0.8, s * 0.96]).reverse();
      const pts = [...edge.map(([t, s], i): Pt => [...at(t, s), i === 0 || i === n ? 1 : 0] as unknown as Pt), ...back.slice(1, -1).map(([t, s]): Pt => at(t, s))];
      g.shade(g.mask(smooth(pts)).and(m), M.skin, tone);
    },
    /** A line that swells and tapers off. */
    streak: (pts: [number, number][], w: number, tone = SHADE) => g.shade(g.stroke(smooth(pts.map(([t, s]) => at(t, s)), false), [0.2, w, w * 0.7, 0.2]).and(m), M.skin, tone),
  };
}

/** Strong arms' muscles: shade under the round of the shoulder, behind the biceps, in the bend of the elbow and along the forearm. */
function armMuscles(g: Art, R: Rig, arm: Arm, m: Mask) {
  // (a woman's show more softly)
  const c = R.armCut * (R.sex === "f" ? 0.62 : 1);
  if (c < 0.15) return;
  const { at, crescent, streak } = onSkin(g, arm, m);
  const k = lerp(0.5, 1, clamp((c - 0.15) / 0.5, 0, 1));
  crescent([[0.27, -0.62], [0.33, -0.24], [0.4, 0.2], [0.47, 0.72]], 0.085 * k);
  if (c > 0.3) {
    streak([[0.48, 0.62], [0.62, 0.52], [0.76, 0.4], [0.92, 0.3]], 1.5 * k);
    crescent([[0.9, -0.95], [0.96, -0.5], [1.0, -0.05]], 0.05 * k);
    streak([[1.02, -0.16], [1.16, 0.06], [1.34, 0.14], [1.56, 0.1]], 1.7 * k);
  }
  if (c > 0.5 && g.S > 0.8) g.shade(g.stroke(smooth([at(0.47, 0.98), at(0.445, 0.6), at(0.4, 0.22)], false), [0.7, 0.7, 0.2]).and(m), M.skin, DEEP, true);
}

/** Strong legs': the muscles that end over the knee, and the calf. */
function legMuscles(g: Art, R: Rig, leg: Leg, m: Mask) {
  const c = R.legCut * (R.sex === "f" ? 0.62 : 1);
  if (c < 0.2) return;
  const { crescent } = onSkin(g, leg, m);
  const k = lerp(0.4, 1, clamp((c - 0.2) / 0.5, 0, 1));
  crescent([[0.84, -0.96], [0.9, -0.66], [0.9, -0.26]], 0.035 * k);
  crescent([[1.36, -0.96], [1.48, -0.62], [1.52, -0.2]], 0.045 * k);
}

export function drawLeg(g: Art, R: Rig, leg: Leg) {
  const line = hipLine(R, leg, leg.skin, 0);
  const m = g.neat(g.mask(limbShape(leg, leg.skin, -0.14, 2.06)).where((x, y) => line.inside(g.dx(x), g.dy(y))).or(g.mask(thighTop(leg, line, R.m.hipTop))));
  g.paint(m, M.skin);
  shadeLeg(g, m, M.skin, leg, leg.skin, { cut: R.legCut, light: 1 });
  legMuscles(g, R, leg, m);
  // under the kneecap
  const w = wide(leg.skin, 1, 1);
  g.soften(g.stroke(smooth([on(leg, 0.99, w * 0.5), on(leg, 1.045, 0), on(leg, 0.99, -w * 0.5)], false), [0.8, 1.2, 0.8]).and(m), M.skin, 60);
}

/** The frame of a foot: from the ankle, x outwards (towards the toes), y down. */
export function footFrame(R: Rig, leg: Leg) {
  const a = leg.joints[2];
  const k = (R.sex === "m" ? 1.1 : 0.95) * R.footK;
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

export function drawFoot(g: Art, R: Rig, leg: Leg, arched = false) {
  const m = g.mask(
    footShape(
      R,
      leg,
      [[-2.6, -4], [-4.2, 0.6], [-5.8, 6], [-5.2, 10], [0, 11.2], [5.2, 10.2], [6, 6], [4.4, 0.6], [2.6, -4]],
      arched ? [[-2.6, -4], [-4.6, 0.4], [-5.2, 3.6], [-1, 5.4], [5, 8.6], [15.6, 10.6], [16.8, 8.8], [7.6, 1.8], [2.6, -4]] : [[-2.6, -4], [-4.6, 1.4], [-5.4, 6.6], [-3.8, 10], [4, 10.2], [15, 10.4], [16.6, 8], [7.4, 1.6], [2.6, -4]],
    ),
  );
  // one outline with the leg: no line where they meet
  const was = g.where(M.skin);
  g.paint(m, M.skin, { line: (_x, _y, px, py) => !g.inside(was, px, py) });
  g.shade(g.away(m, 2, 2.4), M.skin, SHADE);
  const f = footFrame(R, leg);
  for (let i = 0; i < 4; i++) {
    const x = lerp(-3 + i * 2.2, 9 + i * 1.9, f.foot);
    g.shade(g.stroke([f.at(x, 7.8 + i * 0.2), f.at(x + 0.4, 10.2)], 0.7).and(m), M.skin, DEEP);
  }
  // the ankle bone
  const q = f.at(lerp(-3.4, 0, f.foot), -0.6);
  if (g.S > 0.8) g.shade(g.stroke([[q[0] - 1.2, q[1] + 0.4], [q[0], q[1] + 1.2], [q[0] + 1.2, q[1] + 0.4]], [0.3, 0.9, 0.3]).and(m), M.skin, SHADE);
}

/** The bare trunk between the shoulders' seams, without the shoulders themselves. */
export function trunkCore(g: Art, R: Rig): Mask {
  const m = R.m;
  const side = (s: number): Pt[] => [[R.neckW, m.neck - 2], [R.shoulderX * 0.6, m.shoulder + 2], [R.back(m.armpit) - 1.6, m.armpit - 6], ...sidePoints(R, s, () => 0, m.armpit, m.crotch), [R.bw(m.crotch) * 0.98, m.crotch + 8], [R.bw(m.crotch) * 0.4, m.crotch + 4], [3, m.crotch + 1]];
  const lines = R.legs.map((leg) => hipLine(R, leg, leg.skin, 0));
  return g.mask(trunk(R, side(1), side(-1))).where((x, y) => g.dy(y) < m.hipTop || lines.every((l) => l.inside(g.dx(x), g.dy(y))));
}

/** The neck: from under the back of the jaw (so it leans and turns with the head) down into the shoulders. */
export function neckMask(g: Art, R: Rig): Mask {
  const m = R.m;
  const n = R.neckW;
  const [tx, ty] = R.nape;
  const w = R.napeW;
  const midY = (ty + m.neck) / 2;
  const mid = R.T(0, midY);
  const cx = (tx + mid[0] * 2) / 3;
  const pts: Pt[] = [[tx - w, ty, 1], [tx + w, ty, 1], [cx + w * 0.97, midY], [...R.T(n + 0.5, m.neck - 6)] as unknown as Pt, [...R.T(n + 2.6, m.neck - 1.4)] as unknown as Pt, [...R.T(n + 2, m.neck + 6), 1] as unknown as Pt, [...R.T(-n - 2, m.neck + 6), 1] as unknown as Pt, [...R.T(-n - 2.6, m.neck - 1.4)] as unknown as Pt, [...R.T(-n - 0.5, m.neck - 6)] as unknown as Pt, [cx - w * 0.97, midY]];
  return g.mask(smooth(pts));
}

/** The trunk and neck: one piece with the shoulders. */
export function drawTrunk(g: Art, R: Rig) {
  const m = R.m;
  const mask = bareTrunk(g, R).or(neckMask(g, R));
  let whole = mask;
  for (const arm of R.arms) whole = whole.or(skinArm(g, R, arm));
  g.paint(mask, M.skin, { line: trunkLine(g, R, g.solid(whole)) });
  shadeTrunk(g, mask, M.skin, R, (y) => (y < m.neck ? R.neckW : R.back(y)), { chest: R.sex === "f" ? 0 : 1 });
  // collar bones, from the pit of the neck out towards the shoulders
  const c = R.turn * 3;
  const cy = m.neck + 4.4;
  for (const s of [-1, 1]) {
    const a = R.T(c + s * 2.4, cy + 1.4);
    const b = R.T(c * 0.5 + s * R.shoulderX * 0.42, cy - 0.4);
    const e = R.T(s * R.shoulderX * 0.72, cy - 1.6);
    g.shade(g.stroke(smooth([a, b, e], false), [1.3 + R.bone * 0.5, 0.9 + R.bone * 0.5, 0.3]), M.skin, SHADE);
    // collar bones that show throw a sharper line, with the hollow over them
    if (R.bone > 0.5) g.shade(g.stroke(smooth([add(a, [0, 0.8]), add(b, [0, 0.7])], false), [0.9, 0.3]), M.skin, DEEP);
    // the muscle between the neck and the shoulder
    if (R.trap > 0.4) g.shade(g.stroke(smooth([R.T(s * (R.neckW + 1), m.neck - 3), R.T(s * R.shoulderX * 0.5, m.neck + 2)], false), [0.4, 1.1 * R.trap, 0.3]), M.skin, SHADE);
  }
  // the cord of the neck on the side turned to us, from behind the ear to the pit of the neck
  const near = R.turn > 0 ? -1 : 1;
  if (Math.abs(R.turn) > 0.2) g.shade(g.stroke(smooth([[R.nape[0] + near * R.napeW * 0.6, R.nape[1] + 8], [...R.T(c * 0.6 + near * R.neckW * 0.3, m.neck - 4)], [...R.T(c + near * 1.6, cy)]] as unknown as Pt[], false), [0.3, 0.8, 1]), M.skin, SHADE);
  // a bare middle: navel, the line down it and the front of the hips
  const nav = R.F(0, m.waist + 8);
  g.shade(g.stroke([nav, add(nav, [0, 2.2])], 1.1), M.skin, DEEP);
  g.shade(g.stroke([R.F(0, m.under + 2), R.F(0, m.waist + 2)], [0.4, 0.9 + R.abs * 0.5, 0.4]), M.skin, SHADE);
  if (R.abs > 0.3) stomach(g, R);
  for (const s of [-1, 1]) g.shade(g.stroke(smooth([R.F(s * 0.86, m.hipTop + 3), R.F(s * 0.6, m.hip - 5), R.F(s * 0.34, m.hip + 2)], false), [0.5, 0.9, 0.4]), M.skin, SHADE);
  return mask;
}

/** The stomach's muscles: a line down each side of the middle, and on a very cut one, lines across. */
function stomach(g: Art, R: Rig) {
  const m = R.m;
  const draw = (q: Mask) => g.shade(q, M.skin, SHADE);
  for (const s of [-1, 1]) draw(g.stroke(smooth([R.F(s * 0.6, m.under + 1), R.F(s * 0.5, lerp(m.under, m.waist, 0.6)), R.F(s * 0.56, m.waist + 7), R.F(s * 0.4, m.hipTop + 2)], false), [0.3, 1.3 * R.abs, 1 * R.abs, 0.3]));
  if (R.abs > 0.5) for (const y of [lerp(m.under, m.waist, 0.36), lerp(m.under, m.waist, 0.86)]) for (const s of [-1, 1]) draw(g.stroke([R.F(s * 0.1, y + 0.6), R.F(s * 0.34, y)], [0.3, 0.9, 0.3]));
}

/** The shadow of the jaw on the neck and collar: the head's own shape, thrown down and to the right, with a crisp edge. */
export function neckShadow(g: Art, R: Rig, jaw: readonly P[]) {
  const m = R.m;
  const drop = (m.neck - R.H(0, 100)[1]) * 0.5 + 1.4;
  const s = g.mask(jaw.map(([x, y]) => [x + 2.6, y + drop] as P));
  g.darken(s.where((_x, y) => g.dy(y) < m.neck + 5), M.skin);
}

export { BASE, GROUND, along, oval, type Mask };

/** Skin: the trunk, neck, arms, hands, legs and bare feet, drawn on the skeleton. */
import { LINE, BASE, Mask, SHADE, SHINE, add, byRow, clamp, lerp, mixP, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { GROUND, along, folded, footSize, goesAcross, limbShape, limbT, on, onArm, hipLine, hipsOf, thighTop, wide, yoke, type Arm, type Leg, type Rig, type Profile } from "./rig";
import { brightest, shadeArm, shadeLeg, shadeTrunk } from "./form";
import { makeHand as handOf, type Hand } from "./hand";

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
  /** Soles and heels: crepe or gum rubber, plaited straw, and wood or stacked leather. */
  gum: 37,
  straw: 38,
  wood: 39,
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

/** Heights to take a trunk's width at: close together over a woman's chest, which turns quickly. */
export function trunkRows(R: Rig, from: number, to: number, steps: number): number[] {
  const even = Array.from({ length: steps + 1 }, (_, i) => lerp(from, to, i / steps));
  if (R.sex !== "f") return even;
  const [a, b] = [R.bustY - R.bustR, R.bustY + R.bustR];
  const chest = [a, lerp(a, R.bustY, 0.5), R.bustY, ...[0.35, 0.62, 0.82, 0.95, 1.02].map((t) => R.bustY + R.bustR * t), b + 2.4, b + 5.5].filter((y) => y > from + 1 && y < to - 1);
  return [...even.filter((y, i) => i === 0 || i === steps || chest.every((c) => Math.abs(c - y) > 3.4)), ...chest].sort((p, q) => p - q);
}

/** Half-width points of the bare trunk down one side, `ease` units out. */
export function sidePoints(R: Rig, ease: (y: number) => number, from: number, to: number): Pt[] {
  const m = R.m;
  const out: Pt[] = [];
  const rows = R.sex === "f" ? trunkRows(R, m.armpit, m.crotch, R.turned ? 14 : 9) : R.turned ? Array.from({ length: 13 }, (_, i) => lerp(m.armpit, m.crotch, i / 12)) : [m.armpit, m.chest + 2, m.under, (m.under + m.waist) / 2, m.waist, m.hipTop, (m.hipTop + m.hip) / 2, m.hip, m.crotch];
  for (const y of rows) {
    if (y < from - 0.5 || y > to + 0.5) continue;
    // (a woman's chest is in front of the trunk, and belongs to what's worn over it)
    out.push([R.back(y) + R.belly(y) + ease(y), y]);
  }
  return out;
}

/** An arm's hand, if it shows (see hand.ts). */
export const makeHand = (g: Art, R: Rig, arm: Arm): Hand | null => handOf(g, R, arm, M.skin);

/** The arm's side of a limb and its shoulder, cut at the seam: `limb` is the limb from just below the shoulder (`full`: a sleeve that stands out from the shoulder itself). */
export function armRegion(g: Art, R: Rig, arm: Arm, limb: Mask, lift: number, ease: number, full = false): Mask {
  if (R.aside) return g.solid(g.neat(limb.or(g.mask(shoulderCap(arm, lift, ease)))));
  const past = onArm(R, arm);
  // (above the seam's end, only the shared shoulder line counts, so nothing sticks out over it)
  const low = limb.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) > 0.34 || (full && past(g.dx(x), g.dy(y)) && limbT(arm, g.dx(x), g.dy(y)) > 0.03));
  // (tidied with the shoulder whole, then cut at the seam, so both sides of the cut still meet in one line)
  // (below the seam, only what lies along the limb: on a folded arm the forearm passes over the shoulder's side of the chest too)
  const r = Math.max(1, Math.round(g.S));
  const along = [[r, 0], [-r, 0], [0, r], [0, -r]].reduce((all, [dx, dy]) => all.or(low.shift(dx, dy)), low);
  const m = g.neat(low.or(g.mask(yoke(R, arm, lift, ease)))).where((x, y, i) => low.d[i] === 1 || (along.has(x, y) && limbT(arm, g.dx(x), g.dy(y)) > 0.4) || past(g.dx(x), g.dy(y)));
  // (the seam runs into the inside of the arm in a curve)
  return g.solid(g.neat(m).or(m.where((_x, y) => g.dy(y) < R.m.shoulder + 7)));
}
/** A trunk (or a top) that goes right up to an arm wherever only a thin slit would show between them at the armpit, so the gap below starts in one round. */
export function snug(g: Art, R: Rig, body: Mask, armOf: (arm: Arm) => Mask): Mask {
  if (R.aside) return body;
  const most = Math.round(2.4 * g.S);
  const lw = Math.max(1, Math.round(g.lw));
  let all = body;
  for (const arm of R.arms) {
    const limb = armOf(arm);
    const pit = R.T(arm.side * R.back(R.m.armpit), R.m.armpit);
    const at = (q: number, by: number) => Math.round(q + by * g.S);
    const [cx, cy] = [(pit[0] - g.dx(0)) * g.S, (pit[1] - g.dy(0)) * g.S];
    const free = (x: number, y: number) => !limb.has(x, y) && !body.has(x, y);
    const slit = g.area(() => false);
    // the slit in this row that's under the one above it: from the trunk's side to the arm's
    let above: [number, number] | null = null;
    let end: [number, number, number] | null = null;
    for (let y = at(cy, -14); y <= at(cy, 12); y++) {
      let row: [number, number] | null = null;
      const first: number = above ? above[0] - 1 : at(cx, -9);
      const to: number = above ? above[1] + 1 : at(cx, 9);
      for (let x: number = first; x <= to; x++) {
        if (!free(x, y) || (!above && free(x, y - 1))) continue;
        let a: number = x;
        let b: number = x;
        while (free(a - 1, y) && x - a <= most) a--;
        while (free(b + 1, y) && b - x <= most) b++;
        const [inner, outer] = arm.side > 0 ? [a - 1, b + 1] : [b + 1, a - 1];
        if (!body.has(inner, y) || !limb.has(outer, y)) { x = b; continue; }
        if (b - a + 1 > most) { if (above) end = [a, b, y]; } else row = [a, b];
        break;
      }
      if (!row) { if (above) break; continue; }
      // (over the arm's own line too, so there's one line between them)
      for (let x = row[0] - (arm.side < 0 ? lw : 0); x <= row[1] + (arm.side > 0 ? lw : 0); x++) slit.set(x, y);
      above = row;
    }
    if (end) for (let k = 0; k < lw; k++) { slit.set(end[0], end[2] + k); slit.set(end[1], end[2] + k); }
    all = all.or(slit);
  }
  return all;
}
/** From the side, an arm has the whole round of the shoulder on it. */
export function shoulderCap(arm: Arm, lift: number, ease: number): P[] {
  const at = (t: number, k: 1 | 2) => wide(arm.skin, t, k) + ease;
  const [a, b] = [0.02, 0.26];
  const top = on(arm, a, 0);
  const dir = unitTo(on(arm, b, 0), top);
  // (it's rounder the nearer the arm hangs: one held out or back only just goes round into the trunk)
  const hangs = Math.abs(dir[1]);
  const h = ((at(0.1, 1) + at(0.1, 2)) / 2 + lift * 0.4) * lerp(0.6, 1, hangs);
  const arc = Array.from({ length: 11 }, (_, i): P => {
    const q = (i / 10) * Math.PI;
    const side = Math.cos(q);
    const p = on(arm, a, side >= 0 ? side * at(0.1, 1) : side * at(0.1, 2));
    return [p[0] + dir[0] * Math.sin(q) * h, p[1] + dir[1] * Math.sin(q) * h];
  });
  return [on(arm, b, at(b, 1)), on(arm, 0.14, at(0.14, 1)), ...arc, on(arm, 0.14, -at(0.14, 2)), on(arm, b, -at(b, 2))];
}
const unitTo = (a: P, b: P): P => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
};
/** The trunk's side of both shoulders. */
export function trunkShoulders(g: Art, R: Rig, lift: number, ease: number): Mask {
  let m = new Mask(g.w, g.h);
  if (R.aside) return m;
  for (const arm of R.arms) {
    const past = onArm(R, arm);
    m = m.or(g.neat(g.mask(yoke(R, arm, lift, ease))).where((x, y) => !past(g.dx(x), g.dy(y))));
  }
  return m;
}
/** Lines round an arm: none across the shoulder, where it's one piece with the trunk. */
export function armLine(g: Art, R: Rig, arm: Arm, whole: Mask) {
  if (R.aside) return (x: number, y: number, px: number, py: number) => limbT(arm, x, y) > (arm.front ? 0.34 : 0.1) || !g.inside(whole, px, py);
  return (x: number, y: number, px: number, py: number) => limbT(arm, x, y) > 0.4 || y > R.m.armpit || !g.inside(whole, px, py);
}
/** Lines round a trunk (or a shirt on it): none across the shoulders. */
export function trunkLine(g: Art, R: Rig, whole: Mask, start = R.m.armpit - 1) {
  const from = R.sex === "f" ? lerp(start, R.bustY - R.bustR * 0.4, R.turned) : start;
  const middle = byRow((y: number) => R.T(0, y)[0]);
  if (R.aside) return () => true;
  return (x: number, y: number, px: number, py: number) => y > from || Math.abs(x - middle(y)) < R.shoulderX * 0.6 || !g.inside(whole, px, py);
}

/** In the crook of an arm folded tight, the upper arm and the forearm press together: one hollow curve from one to the other. */
function crookOf(arm: Arm): P[] | null {
  const [a, b, c] = arm.joints;
  const cos = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1]) || 1);
  if (cos > -0.1) return null;
  const s = Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * -arm.side;
  const edge = (t: number): P => on(arm, t, s * wide(arm.skin, t, s > 0 ? 1 : 2) * 0.96);
  const deep = lerp(0, 0.16, clamp((-cos - 0.1) / 0.7, 0, 1));
  const [p, q] = [edge(0.7 - deep), edge(1.3 + deep)];
  const mid = edge(1);
  const pull: P = [lerp((p[0] + q[0]) / 2, mid[0], 0.5), lerp((p[1] + q[1]) / 2, mid[1], 0.5)];
  const arc = [0, 0.25, 0.5, 0.75, 1].map((k): P => [(1 - k) ** 2 * p[0] + 2 * k * (1 - k) * pull[0] + k * k * q[0], (1 - k) ** 2 * p[1] + 2 * k * (1 - k) * pull[1] + k * k * q[1]]);
  return [...arc, on(arm, 1.3 + deep), on(arm, 1), on(arm, 0.7 - deep)];
}

/** Whether a forearm comes back up over its own upper arm, in front of it. */
export function foldsBack(arm: Arm, most = 0.12): boolean {
  const [a, b, c] = arm.joints;
  const [u, v] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]];
  return arm.front && u[0] * v[0] + u[1] * v[1] < most * Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]);
}
/** What of an arm folded back is in front of the rest of it: the hand, and the forearm from `from` on (in a sleeve, as wide as that is). */
export function foreOf(g: Art, R: Rig, arm: Arm, from: number, prof: Profile = arm.skin, to = 2.03): Mask {
  const [, b, c] = arm.joints;
  const long = (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 || 1;
  const past = (x: number, y: number) => ((x - b[0]) * (c[0] - b[0]) + (y - b[1]) * (c[1] - b[1])) / long;
  const fore = g.mask(limbShape(arm, prof, from, to));
  const hand = makeHand(g, R, arm);
  return hand ? fore.or(hand.shape.where((x, y) => past(g.dx(x), g.dy(y)) > to - 1.06)) : fore;
}
/** Whether a pixel has one of these right beside it (or at its corner): that's as thick as every outline is. */
export const touches = (m: Mask, x: number, y: number) => m.has(x + 1, y) || m.has(x - 1, y) || m.has(x, y + 1) || m.has(x, y - 1) || m.has(x + 1, y + 1) || m.has(x - 1, y + 1) || m.has(x + 1, y - 1) || m.has(x - 1, y - 1);
/** The line round a forearm where it lies on its own upper arm, and a little of its shadow. */
export function foreLine(g: Art, arm: Arm, from: number, fore: Mask, upper: Mask, mats: readonly number[]) {
  const on = upper.minus(fore).where((_x, _y, i) => mats.includes(g.mat[i]) && g.tone[i] !== LINE);
  const under = fore.shift(0, Math.max(1, g.px(1.6))).and(on);
  under.each((_x, _y, i) => { if (g.tone[i] >= BASE) g.tone[i] = SHADE; });
  // (it runs along the forearm's side and dies away towards the elbow, where the two are one)
  const [, b, c] = arm.joints;
  const long = (c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2 || 1;
  const past = (x: number, y: number) => ((g.dx(x) - b[0]) * (c[0] - b[0]) + (g.dy(y) - b[1]) * (c[1] - b[1])) / long;
  const start = from - 1 + Math.min(0.5, (1.4 * arm.skin[0][1]) / Math.sqrt(long)) * 0.4;
  const line = fore.where((x, y, i) => g.tone[i] !== LINE && mats.includes(g.mat[i]) && past(x, y) > start && touches(on, x, y));
  // (a line that's only a dot is none)
  if (Math.hypot(line.x1 - line.x0, line.y1 - line.y0) < 6 * g.S) return;
  const firm = Math.hypot(line.x1 - line.x0, line.y1 - line.y0) > 15 * g.S;
  line.each((x, y, i) => { g.tone[i] = firm && past(x, y) > start + 0.16 ? LINE : SHADE; });
}

/** What's seen of an arm (or a sleeve) that's behind them. */
export const seenOf = (g: Art, arm: Arm, m: Mask): Mask => {
  const { gone } = arm;
  return gone === undefined ? m : m.where((_x, y) => g.dy(y) < gone);
};
/** A bare arm, with its hand. */
const skinArm = (g: Art, R: Rig, arm: Arm) =>
  g.once(`arm ${R.arms.indexOf(arm)}`, () => {
    const crook = crookOf(arm);
    const limb = crook ? g.mask(limbShape(arm, arm.skin, 0.2, 2.03)).or(g.mask(crook)) : g.mask(limbShape(arm, arm.skin, 0.2, 2.03));
    const hand = makeHand(g, R, arm);
    let whole = armRegion(g, R, arm, hand ? limb.or(hand.palm) : limb, 0, 0);
    if (crook) {
      // (and from the crook up to the shoulder, dents in its edge are filled)
      const [cx, cy] = crook[2];
      const near = 15 * R.limbK;
      whole = whole.or(g.round(whole, Math.max(1, Math.round(4 * g.S))).minus(whole).where((x, y) => Math.hypot(g.dx(x) - cx, g.dy(y) - cy) < near));
    }
    // (the fingers go on after it's tidied, so the gaps between them stay open)
    return hand ? whole.or(hand.shape) : whole;
  });
/** The bare trunk and its side of both shoulders. */
const bareTrunk = (g: Art, R: Rig) => g.once("trunk", () => snug(g, R, trunkCore(g, R).or(trunkShoulders(g, R, 0, 0)), (arm) => skinArm(g, R, arm)));

const CLOTH: readonly number[] = [M.top, M.accent, M.inner];

/** The crumbs of cloth an arm would leave showing at its edge. */
function crumbs(g: Art, m: Mask): Mask {
  const most = 5 * g.S * g.S;
  // (each place looked at, and whether it's in a piece too big to be a crumb: a search that meets one of those is in the same piece)
  const seen = new Map<number, boolean>();
  const extra = new Mask(g.w, g.h);
  const open = (x: number, y: number) => x >= 0 && y >= 0 && x < g.w && y < g.h && !m.has(x, y) && CLOTH.includes(g.mat[y * g.w + x]);
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  g.rim(m).each((x, y) => {
    for (const [u, v] of sides) {
      if (!open(x + u, y + v) || seen.has((y + v) * g.w + x + u)) continue;
      const part: [number, number][] = [[x + u, y + v]];
      seen.set((y + v) * g.w + x + u, false);
      let big = false;
      for (let i = 0; i < part.length && part.length <= most; i++)
        for (const [p, q] of sides) {
          const [a, b] = [part[i][0] + p, part[i][1] + q];
          if (!open(a, b)) continue;
          if (seen.has(b * g.w + a)) {
            big ||= seen.get(b * g.w + a)!;
            continue;
          }
          seen.set(b * g.w + a, false);
          part.push([a, b]);
        }
      if (big || part.length > most) for (const [a, b] of part) seen.set(b * g.w + a, true);
      else for (const [a, b] of part) extra.set(a, b);
    }
  });
  return extra;
}

export function drawArm(g: Art, R: Rig, arm: Arm) {
  const hand = makeHand(g, R, arm);
  const bare = skinArm(g, R, arm);
  const body = bareTrunk(g, R);
  const m = g.seal(bare, body);
  const bits = crumbs(g, m);
  const whole = m.or(body);
  const line = armLine(g, R, arm, whole);
  // (and all along the edge of a top it comes out of, or lies on)
  const edge = (px: number, py: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => !m.has(px + u, py + v) && CLOTH.includes(g.mat[(py + v) * g.w + px + u]));
  g.paint(m, M.skin, { line: (x, y, px, py) => line(x, y, px, py) || edge(px, py) });
  shadeArm(g, m, M.skin, arm, arm.skin, { cut: R.armCut, light: 1 });
  armMuscles(g, R, arm, m);
  armDetails(g, R, arm, m);
  // (a scrap too small to be anything is in the shade between the arm and what's beside it)
  bits.each((_x, _y, i) => {
    g.mat[i] = M.skin;
    g.tone[i] = SHADE;
    g.tex[i] = 0;
  });
  if (foldsBack(arm, -0.2)) foreLine(g, arm, 1.16, foreOf(g, R, arm, 1.16), g.mask(limbShape(arm, arm.skin, 0, 0.9)), [M.skin]);
  hand?.detail();
}

/** Flat shapes of shade on a limb, placed along it and across it (−1 inside … 1 outside). */
function onSkin(g: Art, limb: Arm | Leg, m: Mask) {
  const at = (t: number, s: number): P => on(limb, t, s * wide(limb.skin, t, s < 0 ? 2 : 1));
  return {
    at,
    /** A crescent of shade: crisp along its edge, fading out along the limb, `deep` in the middle. */
    crescent: (edge: [number, number][], deep: number, percent = 78) => {
      const pts = smooth(edge.map(([t, s]) => at(t, s)), false);
      const [t, s] = edge[Math.floor(edge.length / 2)];
      const [p, q] = [at(t, s), at(t + 0.1, s)];
      const [a, b] = [pts[0], pts[pts.length - 1]];
      const lean = (b[0] - a[0]) * (q[1] - p[1]) - (b[1] - a[1]) * (q[0] - p[0]) >= 0 ? 1 : -1;
      const long = (Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.1) * deep * 1.35;
      g.crease(m, M.skin, pts, [long * 0.3, long * 0.9, long, long * 0.7, 0.3], percent, { lean, from: 0.12, to: 0.4 });
    },
    /** A line of shade that swells and fades off. */
    streak: (pts: [number, number][], w: number, percent = 62) => g.crease(m, M.skin, smooth(pts.map(([t, s]) => at(t, s)), false), [0.4, w * 1.7, w * 1.3, 0.3], percent),
  };
}

/** Light glancing off skin: a thin streak along where a limb is brightest, and a short one past its end. */
function gloss(g: Art, limb: Arm | Leg, m: Mask, from: number, to: number, w: number) {
  if (g.S < 1.2) return;
  const at = (t: number) => on(limb, t, brightest(limb, t) * 1.04 * wide(limb.skin, t, brightest(limb, t) < 0 ? 2 : 1));
  const run = (a: number, b: number, width: readonly number[]) => {
    const line = g.stroke(smooth([at(a), at((a + b) / 2), at(b)].map((p): Pt => [...p] as unknown as Pt), false), width);
    g.shade(line.and(m).where((_x, _y, i) => g.tone[i] >= BASE), M.skin, SHINE);
  };
  const d = to - from;
  run(from, from + d * 0.74, [0.4, w, w * 0.8, 0.4]);
  run(from + d * 0.9, to, [0.5, w * 0.7, 0.4]);
}

/**
 * The small things that make an arm: the fold in front of the armpit, the
 * crease and the bone of the elbow, the wrist, the soft edges of the muscles,
 * and light on the shoulder and forearm.
 */
function armDetails(g: Art, R: Rig, arm: Arm, m: Mask) {
  const { crescent, streak } = onSkin(g, arm, m);
  const [root, elbow, wrist] = arm.joints;
  const up = Math.atan2((elbow[0] - root[0]) * arm.side, elbow[1] - root[1]);
  const [ux, uy, vx, vy] = [elbow[0] - root[0], elbow[1] - root[1], wrist[0] - elbow[0], wrist[1] - elbow[1]];
  const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const bend = Math.abs(turn);
  // (which side the elbow's bone is on: 1 the arm's outside, −1 its inside)
  const o = turn * arm.side > 0 ? 1 : -1;
  const woman = R.sex === "f";
  const cut = R.armCut * (woman ? 0.62 : 1);
  const across = goesAcross(arm);
  // the armpit: a fold from it up the front of the shoulder, and shade under it on the inside of the arm
  if (!across) crescent([[0.36, -1], [0.46, -0.86], [0.6, -0.92]], 0.02);
  // (strong arms have the edge of the shoulder's muscle there instead)
  if (across) { /* (out of sight, behind the arm itself) */ }
  else if (up < 1.2 && cut > 0.3) streak([[0.44, -0.98], [0.38, -0.84], [0.3, -0.62]], 0.9);
  else if (up < 1.2) streak([[0.42, -0.99], [0.33, -0.84], [0.22, -0.5]], woman ? 1.3 : 1.1, woman ? 118 : 96);
  else {
    // (held up, its hollow shows)
    crescent([[0.08, -0.96], [0.24, -0.42], [0.46, -0.94]], 0.05);
  }
  // a woman's muscles, softly: where the shoulder's ends on the outside of the arm, the front of the upper arm, and the forearm's below the elbow
  if (woman && cut < 0.3 && g.S > 0.8) {
    if (!across) streak([[0.45, 0.96], [0.41, 0.66], [0.33, 0.34]], 1.3, 60);
    if (bend > 0.5) streak([[0.44, 0.24 * o], [0.62, 0.34 * o], [0.8, 0.26 * o]], 1.6, 44);
    streak([[1.05, 0.5], [1.2, 0.3], [1.4, 0.24]], 1.4, 46);
  }
  if (bend > 0.6) {
    // the crease inside a bent elbow, short and curved, and the bone at its corner with a little shade round it
    const k = clamp((bend - 0.6) / 0.9, 0, 1);
    streak([[1, -1.02 * o], [0.985, -0.62 * o], [0.955, lerp(-0.4, -0.12, k) * o]], 1.3, 112);
    crescent([[0.9, 0.86 * o], [0.95, 0.5 * o], [1.02, 0.44 * o], [1.09, 0.8 * o]], 0.016 + 0.012 * k, 60);
  } else {
    // (straight, the fold in front of it, and a dimple beside it)
    streak([[0.97, -0.62], [1, -0.2], [0.985, 0.24]], 0.9, 58);
    if (woman) streak([[0.93, 0.62], [0.985, 0.52], [1.03, 0.62]], 1, 42);
  }
  // the bone of the wrist
  streak([[1.86, 0.5], [1.91, 0.34], [1.96, 0.46]], 0.8);
  const k = woman ? 1 : 1.25;
  gloss(g, arm, m, 0.1, 0.34, 1 * k);
  gloss(g, arm, m, 1.1, 1.46, 0.9 * k);
}

/** Strong arms' muscles: shade under the round of the shoulder, behind the biceps, in the bend of the elbow and along the forearm. */
function armMuscles(g: Art, R: Rig, arm: Arm, m: Mask) {
  // (a woman's show more softly)
  const c = R.armCut * (R.sex === "f" ? 0.62 : 1);
  if (c < 0.15) return;
  const { crescent, streak } = onSkin(g, arm, m);
  const k = lerp(0.5, 1, clamp((c - 0.15) / 0.5, 0, 1));
  crescent([[0.27, -0.62], [0.33, -0.24], [0.4, 0.2], [0.47, 0.72]], 0.085 * k);
  if (c > 0.3) {
    streak([[0.48, 0.62], [0.62, 0.52], [0.76, 0.4], [0.92, 0.3]], 1.5 * k);
    crescent([[0.9, -0.95], [0.96, -0.5], [1.0, -0.05]], 0.05 * k);
    streak([[1.02, -0.16], [1.16, 0.06], [1.34, 0.14], [1.56, 0.1]], 1.7 * k);
  }
  if (c > 0.5 && g.S > 0.8) streak([[0.47, 0.98], [0.445, 0.6], [0.4, 0.22]], 0.8, 90);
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
  // (a shin going straight away from us is behind the knee)
  const back = folded(leg);
  const cap = back ? g.mask(oval(leg.joints[1][0], leg.joints[1][1], (wide(leg.skin, 1, 1) + wide(leg.skin, 1, 2)) / 2, 8)) : null;
  const m = g.neat(g.mask(limbShape(leg, leg.skin, R.hipsAside ? 0.08 : -0.14, back ? 0.98 : 2.06)).or(cap ?? g.mask()).where((x, y) => line.inside(g.dx(x), g.dy(y))).or(g.mask(thighTop(leg, line, R.m.hipTop))));
  g.paint(m, M.skin);
  shadeLeg(g, m, M.skin, leg, leg.skin, { cut: R.legCut, light: 1 });
  legMuscles(g, R, leg, m);
  // under the kneecap
  const w = wide(leg.skin, 1, 1);
  g.crease(m, M.skin, smooth([on(leg, 0.99, w * 0.5), on(leg, 1.045, 0), on(leg, 0.99, -w * 0.5)], false), [1, 2, 2, 1], 50);
  // the sides of the knee, the ankle bones, and light down the thigh and the shin
  const { streak } = onSkin(g, leg, m);
  streak([[0.9, -0.62], [0.96, -0.5], [1.04, -0.66]], 0.9);
  streak([[0.92, 0.62], [0.98, 0.54], [1.05, 0.68]], 0.8);
  streak([[1.92, 0.5], [1.96, 0.34], [2, 0.5]], 0.9);
  const k = R.sex === "f" ? 1 : 0.85;
  gloss(g, leg, m, 0.4, 0.78, 1.3 * k);
  gloss(g, leg, m, 1.14, 1.5, 1.1 * k);
}

/** The frame of a foot: from the ankle, x outwards (towards the toes), y down. */
export function footFrame(R: Rig, leg: Leg) {
  const a = leg.joints[2];
  const k = footSize(R.sex, R.footK);
  return { at: (x: number, y: number): P => [a[0] + x * (leg.toe ?? leg.side) * k, a[1] + y * k], k, foot: leg.foot };
}

/** Down the side of the trunk from the neck to the armpit: straight on, only what's between the shoulders; from the side, the line of the back and of the chest (`ease` out from it). */
/** The outline from the neck down to the armpit; `side`: with her chest's slope, on that side of the page. */
export const topPoints = (R: Rig, ease = 0, side = 0): Pt[] => {
  const m = R.m;
  if (!R.aside) return [[R.neckW, m.neck - 2], [R.shoulderX * 0.6, m.shoulder + 2], [R.back(m.armpit) - 1.6, m.armpit - 6]];
  const at = (y: number): Pt => [Math.max(R.neckW + ease * 0.5, (side ? R.bw(y, side) : R.back(y)) + ease), y];
  return [[R.neckW + ease * 0.5, m.neck - 4], at(m.neck + 1), at(lerp(m.neck, m.shoulder, 0.8)), at(m.shoulder + 5), at(lerp(m.shoulder, m.armpit, 0.6)), at(m.armpit - 3)];
};

/** The bare trunk between the shoulders' seams, without the shoulders themselves. */
export function trunkCore(g: Art, R: Rig): Mask {
  const m = R.m;
  const side = (s = 0): Pt[] => [...topPoints(R, 0, s), ...sidePoints(R, () => 0, m.armpit, m.crotch).map(([w, y, k]): Pt => [s && y < R.bustY + R.bustR ? R.bw(y, s) : w, y, k]), [R.bw(m.crotch) * 0.98, m.crotch + 8], [R.bw(m.crotch) * 0.4, m.crotch + 4], [3, m.crotch + 1]];
  if (R.hipsAside) {
    // (from the side, the hips run into the thighs in one line)
    const all = R.aside ? trunk(R, side(1), side(-1)) : trunk(R, side());
    return g.mask(all).where((_x, y) => g.dy(y) < m.hipTop + 1).or(g.mask(hipsOf(R, m.hipTop, 0)));
  }
  const lines = R.legs.map((leg) => hipLine(R, leg, leg.skin, 0));
  return g.mask(R.aside ? trunk(R, side(1), side(-1)) : trunk(R, side())).where((x, y) => g.dy(y) < m.hipTop || lines.every((l) => l.inside(g.dx(x), g.dy(y))));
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
  for (const arm of R.arms) whole = whole.or(seenOf(g, arm, skinArm(g, R, arm)));
  g.paint(mask, M.skin, { line: trunkLine(g, R, g.solid(whole)) });
  shadeTrunk(g, mask, M.skin, R, (y) => (y < m.neck ? R.neckW : R.back(y)), { chest: R.sex === "f" || R.rear ? 0 : 1 });
  if (R.rear) return backOf(g, R, mask);
  // collar bones, from the pit of the neck out towards the shoulders
  const cy = m.neck + 4.4;
  const wide0 = R.shoulderX / Math.max(0.3, Math.abs(R.facing(m.shoulder)[0]));
  for (const s of [-1, 1]) {
    // (from the side, only the nearer one is seen, running back to the shoulder)
    if (R.aside && s * R.turn > 0) continue;
    const bone = (dy: number) => smooth([R.C(s * 2.2, cy + 1.8 + dy), R.C(s * wide0 * 0.24, cy + 0.5 + dy), R.C(s * wide0 * 0.48, cy - 0.1 + dy), R.C(s * wide0 * 0.76, cy - 2 + dy)].map((p): Pt => [...p] as unknown as Pt), false);
    const show = 0.7 + R.bone * 0.6;
    // soft shade under each, that fades out towards the shoulder, and a fainter hollow over it by the neck
    g.crease(mask, M.skin, bone(0.2), [1.6 * show, 2.8 * show, 2.4 * show, 1.2 * show], 44 * show, { lean: s === 1 ? 1 : -1, lift: 12, from: 0.14, to: 0.62 });
    g.crease(mask, M.skin, bone(-3), [0.6, 2.2, 2.4, 0.6], 24 * show, { from: 0.3, to: 0.5 });
    // the muscle between the neck and the shoulder
    if (R.trap > 0.4) g.crease(mask, M.skin, smooth([R.T(s * (R.neckW + 1), m.neck - 3), R.T(s * R.shoulderX * 0.5, m.neck + 2)], false), [0.4, 2 * R.trap, 0.4], 50);
  }
  // the pit of the neck: a soft hollow between them
  g.crease(mask, M.skin, smooth([R.C(-3, cy + 0.9), R.C(0, cy + 3), R.C(3, cy + 0.9)], false), [1, 2.6, 1], 34, { from: 0.4, to: 0.4 });
  // the cord of the neck on the side turned to us, from behind the ear to the pit of the neck
  const near = R.turn > 0 ? -1 : 1;
  if (Math.abs(R.turn) > 0.2) g.crease(mask, M.skin, smooth([[R.nape[0] + near * R.napeW * 0.6, R.nape[1] + 8], [...mixP(R.T(near * R.neckW * 0.5, m.neck - 4), R.C(0, m.neck - 4), 0.5)], [...R.C(near * 1.6, cy)]] as unknown as Pt[], false), [0.6, 1.6, 2, 1], 54, { from: 0.5, to: 0.2 });
  // a bare middle: navel, the line down it and the front of the hips
  const nav = R.F(0, m.waist + 8);
  g.crease(mask, M.skin, [add(nav, [0, -0.6]), add(nav, [0, 1.2]), add(nav, [0, 3])], [1.4, 1.8, 0.8], 150, { from: 0.1, to: 0.5 });
  g.crease(mask, M.skin, [R.F(0, m.under + 2), R.F(0, lerp(m.under, m.waist, 0.5)), R.F(0, m.waist + 3)], [0.4, 1.8 + R.abs, 0.4], 46 + R.abs * 34, { from: 0.4, to: 0.4 });
  if (R.abs > 0.3) stomach(g, R, mask);
  for (const s of [-1, 1]) g.crease(mask, M.skin, smooth([R.F(s * 0.86, m.hipTop + 3), R.F(s * 0.6, m.hip - 5), R.F(s * 0.34, m.hip + 2)], false), [0.8, 2, 0.8], 54);
  return mask;
}

/** A bare back: the line down its middle, and the shoulder blades. */
function backOf(g: Art, R: Rig, mask: Mask): Mask {
  const m = R.m;
  const line = [m.shoulder + 6, m.armpit, m.under, m.waist, m.hipTop + 2].map((y) => R.C(0, y));
  g.crease(mask, M.skin, smooth(line, false), [0.5, 1.8, 2.4, 2.8, 0.8], 62, { from: 0.3, to: 0.3 });
  for (const s of [-1, 1]) g.crease(mask, M.skin, smooth([R.F(s * 0.62, m.shoulder + 5), R.F(s * 0.4, m.armpit - 3), R.F(s * 0.44, m.chest + 4)], false), [0.4, 2.2, 0.8], 48, { lean: s === 1 ? 1 : -1 });
  return mask;
}

/** The stomach's muscles: a line down each side of the middle, and on a very cut one, lines across. */
function stomach(g: Art, R: Rig, mask: Mask) {
  const m = R.m;
  for (const s of [-1, 1]) g.crease(mask, M.skin, smooth([R.F(s * 0.6, m.under + 1), R.F(s * 0.5, lerp(m.under, m.waist, 0.6)), R.F(s * 0.56, m.waist + 7), R.F(s * 0.4, m.hipTop + 2)], false), [0.4, 2.6 * R.abs, 2 * R.abs, 0.4], 74);
  if (R.abs > 0.5) for (const y of [lerp(m.under, m.waist, 0.36), lerp(m.under, m.waist, 0.86)]) for (const s of [-1, 1]) g.crease(mask, M.skin, [R.F(s * 0.04, y + 0.7), R.F(s * 0.2, y + 0.5), R.F(s * 0.42, y - 0.2)], [0.8, 1.8, 0.6], 64);
}

/** The shadow of the jaw on the neck and collar: the head's own shape, thrown down and to the right, with a crisp edge. */
export function neckShadow(g: Art, R: Rig, jaw: readonly P[]) {
  const m = R.m;
  const drop = (m.neck - R.H(0, 100)[1]) * 0.5 + 1.4;
  const s = g.mask(jaw.map(([x, y]) => [x + 2.6, y + drop] as P));
  const under = s.where((_x, y) => g.dy(y) < m.neck + 5);
  // (its edge a little soft)
  for (const k of [0.7, 1.4]) g.soften(under.shift(0, g.px(k)).minus(under), M.skin, 26);
  g.darken(under, M.skin);
}

export { BASE, GROUND, along, oval, type Mask };

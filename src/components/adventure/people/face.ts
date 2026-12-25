/**
 * The face: a skull and jaw that turn (the far side shows the brow, eye
 * socket and cheekbone; the near side the jaw and ear), and features placed
 * on it, so they turn and narrow with it. Places are in head units: y 0 at
 * the crown, 100 at the chin; x from the middle of the face.
 */
import type { BeardP, EyeP, FaceP, MouthP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, hash, lerp, oval, smooth, smoothstep, table, type Art, type Mask, type P, type Pt } from "./canvas";
import { M } from "./body";
import type { Rig } from "./rig";

/** Outlines of the head turned right by nothing and by three quarters, clockwise from the crown. */
const HEAD: Record<"f" | "m", [Pt[], Pt[]]> = {
  f: [
    [[0, 0], [19.5, 5.8], [31.6, 19.4], [35.5, 38], [34.6, 52], [33.6, 63], [28.6, 77], [17.6, 91], [7, 98.8], [0, 100], [-7, 98.8], [-17.6, 91], [-28.6, 77], [-33.6, 63], [-34.6, 52], [-35.5, 38], [-31.6, 19.4], [-19.5, 5.8]],
    [[-4, 0], [15.6, 5.6], [27.2, 18.6], [32.4, 36], [30, 51.5], [31.4, 63], [27.6, 77], [21.6, 90], [15, 98.4], [9.4, 100], [3, 98.4], [-10, 91.4], [-23, 79], [-29, 65], [-34, 52], [-39, 37], [-35.2, 19], [-23, 5.4]],
  ],
  m: [
    [[0, 0], [19.8, 5.8], [32, 19.4], [36, 38], [35.4, 52], [34.2, 64], [30.4, 79], [20.4, 92.4], [10.2, 99.8], [0, 100.8], [-10.2, 99.8], [-20.4, 92.4], [-30.4, 79], [-34.2, 64], [-35.4, 52], [-36, 38], [-32, 19.4], [-19.8, 5.8]],
    [[-4, 0], [15.8, 5.6], [27.8, 18.6], [33.2, 36], [30.4, 51.5], [31.6, 64], [28.4, 78], [24, 91], [18, 99.4], [10.4, 100.8], [2, 99.4], [-10.6, 93.4], [-25.4, 80.6], [-31.2, 65], [-35, 52], [-40, 37], [-35.9, 19], [-23.2, 5.4]],
  ],
};

export interface Face {
  /** A place on the front of the face (x as seen, y), turned with the head. */
  at: (x: number, y: number) => P;
  /** The outline of the head and jaw. */
  outline: P[];
  /** Which way it's turned (−1 or 1) and how far (0…1). */
  s: number;
  t: number;
  /** Fine enough for creases, nostrils and lower lids. */
  fine: boolean;
  /** Pixels for each head unit. */
  px: number;
}

export function makeFace(g: Art, R: Rig): Face {
  const s = R.yaw < 0 ? -1 : 1;
  const t = Math.min(1, Math.abs(R.yaw));
  const mid: [number, number][] = [[20, 6], [40, 9], [55, 10.4], [73, 13.6], [85, 11.6], [100, 9.4]];
  const lift = (y: number) => y + R.pitch * table([[10, 2], [55, 5], [74, 4.6], [88, 2.4], [100, 0]], y);
  const at = (x: number, y: number): P => {
    const xs = x * s;
    const X = table(mid, y) * t + xs * (xs > 0 ? 1 - 0.32 * t : 1 - 0.03 * t);
    return R.H(s * X, lift(y));
  };
  const [front, three] = HEAD[R.sex];
  const round = R.soft * 1.5;
  const outline = smooth(
    front.map((p, i) => {
      const q = three[i];
      const low = p[1] > 60 && p[1] < 96 ? round : 0;
      const x = lerp(p[0], q[0], t);
      return [...R.H(s * (x + Math.sign(x) * low), lerp(p[1], q[1], t) + (R.pitch < 0 && p[1] > 85 ? R.pitch * 2.4 : 0))] as unknown as Pt;
    }),
  );
  const px = g.S * R.headK;
  return { at, outline, s, t, fine: px > 0.8, px };
}

const pts = (F: Face, list: readonly Pt[], ox = 0, oy = 0): Pt[] =>
  list.map(([x, y, c]) => {
    const p = F.at(ox + x, oy + y);
    return [p[0], p[1], c];
  });
/** A closed shape, or a line, on the face. */
const shape = (g: Art, F: Face, list: readonly Pt[], ox = 0, oy = 0) => g.mask(smooth(pts(F, list, ox, oy)));
const curve = (g: Art, R: Rig, F: Face, list: readonly Pt[], width: number | readonly number[], ox = 0, oy = 0) =>
  g.stroke(smooth(pts(F, list, ox, oy), false), typeof width === "number" ? width * R.headK : width.map((w) => w * R.headK));

/** One ear: `side` as seen. */
function ear(g: Art, R: Rig, F: Face, side: number) {
  const near = side * F.s < 0;
  const X = near ? lerp(-34, -30.5, F.t) : lerp(34, 27, F.t);
  const w = near ? lerp(0.86, 1.12, F.t) : lerp(0.86, 0.5, F.t);
  const at = (x: number, y: number): P => R.H(F.s * X + side * x * w, y + R.pitch * 1.5);
  const m = g.mask(smooth(([[-2, 49], [1.6, 46.5], [6.4, 48.2], [8, 54], [6.6, 61], [3.8, 67.4], [0.4, 70], [-2.4, 66]] as Pt[]).map(([x, y]) => [...at(x, y)] as unknown as Pt)));
  g.paint(m, M.skin);
  g.shade(g.away(m, 1.2, 1.2), M.skin, SHADE);
  g.shade(g.stroke(smooth([[...at(0.6, 52)], [...at(4.6, 50.6)], [...at(5.2, 56)], [...at(2.4, 62)]] as unknown as Pt[], false), 0.9 * R.headK), M.skin, F.fine ? DEEP : SHADE);
  if (F.fine) g.shade(g.stroke([at(0.4, 57), at(2.6, 58.6), at(1, 62.4)], 1.4 * R.headK), M.skin, SHADE);
}

/** Where an earring hangs. */
export function earLobe(R: Rig, F: Face, side: number): P | null {
  const near = side * F.s < 0;
  if (!near && F.t > 0.55) return null;
  const X = near ? lerp(-34, -30.5, F.t) : lerp(34, 27, F.t);
  return R.H(F.s * X + side * 1.6, 70.5 + R.pitch * 1.5);
}

/** The head: ears, skull, cheeks and jaw, with their shading. */
/** The softer turns of a face: a half-tone where the light side runs into the shaded one, the hollow under the far cheekbone (a man's), and light on the cheek, chin and the tip of the nose. */
function planes(g: Art, R: Rig, F: Face, m: Mask, edge: number) {
  const man = R.sex === "m";
  const k = R.headK;
  g.soften(g.away(m, edge + 1.7 * k, 1.4 * k), M.skin, 44);
  if (man) g.soften(shape(g, F, [[36, 60], [27, 67], [22, 77], [24, 84], [36, 78]]), M.skin, 26);
  g.shade(curve(g, R, F, [[-27, 63.4], [-22.6, 65.8], [-17, 66.4]], [0.3, man ? 1.5 : 1.9, 0.3]), M.skin, LIGHT);
  g.shade(curve(g, R, F, [[-5.4, 94], [-1.6, 95]], [0.4, 1.7, 0.4]), M.skin, LIGHT);
}

export function drawHead(g: Art, R: Rig, F: Face): Mask {
  const near = -F.s;
  ear(g, R, F, -near);
  if (F.t < 0.25) ear(g, R, F, near);
  const m = g.mask(F.outline);
  g.paint(m, M.skin);
  // the side away from the light; the whole side of the jaw when that side is turned to us
  const k = R.headK;
  const turnedAway = F.s < 0 ? F.t : 0;
  g.shade(g.away(m, (4.6 + turnedAway * 2) * k, 0.8 * k), M.skin, SHADE);
  if (F.fine) planes(g, R, F, m, (4.6 + turnedAway * 2) * k);
  if (turnedAway > 0.2) {
    const H = (x: number, y: number) => R.H(x, y);
    const a = turnedAway;
    g.shade(g.mask(smooth([[...H(40, 34)], [...H(lerp(33, 24, a), 50)], [...H(lerp(30, 19, a), 64)], [...H(lerp(27, 21.5, a), 74)], [...H(lerp(18, 7, a), 90)], [...H(4, 99)], [...H(14, 104)], [...H(44, 80)]] as unknown as Pt[])).and(m), M.skin, SHADE);
  }
  // under the jaw line
  g.shade(g.away(m, 0, 2.4 * k).where((_x, y) => g.dy(y) > F.at(0, 90)[1]), M.skin, SHADE);
  if (F.t >= 0.25) ear(g, R, F, near);
  return m;
}

/** The back of the head, down to the neck, with the ears: hair goes over most of it. */
export function drawHeadBack(g: Art, R: Rig) {
  const k = R.headK;
  const x = -2 * R.yaw;
  const ears = Math.abs(R.yaw) < 0.25 ? [-37, 37] : [Math.sign(R.yaw) * 27];
  const skull = g.mask(smooth([[0, -1], [22, 6], [36, 26], [37.4, 46], [33, 66], [24, 80], [17, 96], [-17, 96], [-24, 80], [-33, 66], [-37.4, 46], [-36, 26], [-22, 6]].map(([a, b]) => { const q = R.H(x + a, b); return [q[0], q[1]] as unknown as Pt; })));
  g.paint(skull, M.skin);
  g.shade(g.away(skull, 6 * k, 0), M.skin, SHADE);
  for (const e of ears) {
    const [ex, ey] = R.H(x + e, 56);
    const m = g.mask(oval(ex, ey, 4.4 * k, 9 * k, Math.sign(e) * 0.14));
    g.paint(m, M.skin);
    g.shade(g.away(m, 1.6 * k, 0), M.skin, SHADE);
  }
}

export function drawEyes(g: Art, R: Rig, F: Face, p: EyeP) {
  const woman = R.sex === "f";
  const size = p.size ?? 1;
  const hw = (woman ? 8.9 : 8.4) * size;
  const kind = p.shape ?? "round";
  const hh = (woman ? 6.5 : 5.1) * size * (kind === "narrow" ? 0.74 : kind === "almond" ? 0.9 : 1);
  const tilt = kind === "almond" ? 1.5 : kind === "narrow" ? 1.2 : 0.4;
  const lash = p.lash ?? 1;
  const ey = 56;
  const gap = 16.6;
  for (const side of [-1, 1]) {
    const cx = gap * side;
    const E = (x: number, y: number): Pt => [cx + x * side * hw, ey + y * hh - (x > 0 ? x * tilt : 0)];
    const shut = p.closed || (p.wink && side === F.s);
    if (shut) {
      const arc = [E(-0.98, 0.3), E(-0.5, -0.3), E(0, -0.5), E(0.5, -0.3), E(1.02, 0.35)];
      g.paint(curve(g, R, F, arc, [1.2, 2, 2.4, 2.2, 1]), M.ink, { line: false, tone: LINE });
      if (lash >= 1) for (const x of [0.55, 0.85]) g.paint(curve(g, R, F, [E(x, x > 0.7 ? 0.05 : -0.25), E(x + 0.28, x > 0.7 ? 0.32 : -0.02)], 1), M.ink, { line: false, tone: LINE });
    } else {
      const lid = p.lid ?? 0;
      // the lids: an almond with its highest point towards the nose, its lowest outside the middle
      const top = (y: number) => lerp(y, 0.12, lid);
      const upper: Pt[] = [E(-1, 0.3), E(-0.66, top(-0.52)), E(-0.12, top(-1)), E(0.5, top(-0.86)), E(1.03, -0.04)];
      const lower: Pt[] = [E(0.66, 0.66), E(0.1, 0.94), E(-0.5, 0.8)];
      const open = shape(g, F, [[upper[0][0], upper[0][1], 1], ...upper.slice(1, 4), [upper[4][0], upper[4][1], 1], ...lower]);
      // the hollow between eye and brow, on the side of the nose
      if (F.fine) {
        // the socket: deeper towards the nose, and softly round under the lower lid
        g.soften(shape(g, F, [E(-1.02, 0.5), E(-1.42, 0.2), E(-1.3, -0.9), E(-1.06, -1.9), E(-0.5, -1.5), E(-0.9, -0.5)]), M.skin, side > 0 ? 62 : 46);
        g.soften(curve(g, R, F, [E(-1.1, 0.8), E(-0.5, 1.36), E(0.2, 1.52), E(0.8, 1.2)], [0.5, 1.6, 1.5, 0.3]), M.skin, woman ? 26 : 18);
      }
      if (F.fine) g.shade(shape(g, F, [E(-1.08, 0.1), E(-0.7, -1), E(-0.1, -1.52), E(0.5, -1.4), E(1, -0.7), E(0.4, -0.9), E(-0.5, -0.8)]), M.skin, SHADE);
      g.paint(open, M.white, { line: false });
      // the iris looks the way the head is turned
      const look = F.s * F.t * 1.1;
      const ic = F.at(cx + look + side * -0.4, ey + (-0.06 + lid * 0.16) * hh + R.pitch * 0.9);
      const narrow = side * F.s > 0 ? 1 - 0.24 * F.t : 1;
      const ir = 5.1 * size * (p.iris ?? 1) * (woman ? 1.04 : 0.94) * R.headK;
      const iris = g.mask(oval(ic[0], ic[1], ir * narrow, ir * (woman ? 1.18 : 1.1), R.headRoll)).and(open);
      g.paint(iris, M.iris, { line: false });
      if (F.px > 0.35) {
        g.rim(iris, F.fine ? 2 : 1).each((x, y, i) => {
          if (F.fine || y < (ic[1] - g.dy(0)) * g.S) g.tone[i] = F.fine ? DEEP : SHADE;
        });
      }
      iris.each((_x, y, i) => {
        const v = (g.dy(y) - ic[1]) / ir;
        if (v < -0.42) g.tone[i] = DEEP;
        else if (v > 0.38 && g.tone[i] === BASE) g.tone[i] = LIGHT;
      });
      const pupil = g.mask(oval(ic[0], ic[1] - ir * 0.05, ir * 0.44 * narrow, ir * 0.56, R.headRoll)).and(open);
      g.paint(pupil, M.ink, { line: false, tone: LINE });
      // the shadow of the lid on the eye
      open.each((x, y, i) => {
        if (F.fine && g.mat[i] === M.white && !open.has(x, y - g.px(1.9 * R.headK, 1))) g.tone[i] = SHADE;
      });
      // glints
      const glint = (x: number, y: number, r: number) => {
        const c: P = [ic[0] + x * ir, ic[1] + y * ir];
        const m = F.fine ? g.mask(oval(c[0], c[1], r * ir, r * ir * 1.15)) : g.stroke([c, c], 0.01);
        if (!F.fine) m.set(Math.floor((c[0] - g.dx(0)) * g.S + 0.5), Math.floor((c[1] - g.dy(0)) * g.S + 0.5));
        g.paint(m, M.white, { line: false, tone: SHINE });
      };
      const kindOf = p.glints ?? "one";
      if (F.px > 0.35) glint(-0.38, -0.42, kindOf === "one" ? 0.27 : 0.31);
      if (F.fine && kindOf !== "one") glint(0.42, 0.44, 0.16);
      if (F.fine && kindOf === "many") {
        glint(0.36, -0.5, 0.13);
        glint(-0.3, 0.56, 0.12);
      }
      if (F.fine && kindOf === "star") {
        g.paint(g.stroke([[ic[0] - ir * 0.72, ic[1] - ir * 0.4], [ic[0] - ir * 0.02, ic[1] - ir * 0.4]], 0.5), M.white, { line: false, tone: SHINE });
        g.paint(g.stroke([[ic[0] - ir * 0.38, ic[1] - ir * 0.85], [ic[0] - ir * 0.38, ic[1] + ir * 0.06]], 0.5), M.white, { line: false, tone: SHINE });
      }
      // the upper lid: a line that swells towards the outer corner
      const heavy = woman ? 1 : 0.8;
      g.paint(curve(g, R, F, upper, [0.8, 1.9 * heavy, 2.4 * heavy, 2.9 * heavy, 1.9 * heavy]), M.ink, { line: false, tone: LINE });
      if (p.flick === "lash" && lash > 0.8) {
        g.paint(curve(g, R, F, [E(0.8, -0.42), E(1.12, -0.42), E(1.34, -0.72)], [2, 1.6, 0.7]), M.ink, { line: false, tone: LINE });
        if (F.fine) g.paint(curve(g, R, F, [E(0.55, -0.8), E(0.78, -1), E(0.98, -1.28)], [1.5, 1.1, 0.6]), M.ink, { line: false, tone: LINE });
        if (F.fine && lash > 1.5) g.paint(curve(g, R, F, [E(0.2, -0.96), E(0.34, -1.2), E(0.5, -1.45)], [1.4, 1, 0.5]), M.ink, { line: false, tone: LINE });
      } else if (p.flick === "wing") {
        g.paint(shape(g, F, [[...E(0.6, -0.72)] as unknown as Pt, [E(1.05, -0.3)[0], E(1.05, -0.3)[1]], [E(1.55, -0.95)[0], E(1.55, -0.95)[1], 1], [E(1.06, 0.12)[0], E(1.06, 0.12)[1], 1]]), M.ink, { line: false, tone: LINE });
      }
      // the lower lid: only its outer half
      if (F.fine) g.shade(curve(g, R, F, [E(1.03, 0.02), E(0.72, 0.62), E(0.2, 0.96)], [1.3, 0.9, 0.3]), [M.skin, M.white], LINE, true);
      if (F.fine) {
        g.shade(curve(g, R, F, [E(-0.1, 1), E(-0.6, 0.84), E(-1, 0.34)], [0.3, 0.8, 0.9]), [M.skin, M.white], DEEP, true);
        if (p.lower) for (const x of [0.35, 0.62, 0.88]) g.paint(curve(g, R, F, [E(x, 0.96 - x * 0.42), E(x + 0.14, 1.3 - x * 0.42)], 0.8), M.ink, { line: false, tone: LINE });
        // the crease of the upper lid
        g.shade(curve(g, R, F, [E(-0.72, top(-0.86) - 0.12), E(-0.1, top(-1.3) - 0.1), E(0.55, top(-1.18) - 0.1), E(1, -0.52)], [0.3, 0.9, 1, 0.4]), M.skin, DEEP);
      }
      if (p.bags) g.shade(curve(g, R, F, [E(-0.8, 1.2), E(0, 1.55), E(0.8, 1.1)], [0.4, 1.3, 0.4]), M.skin, SHADE);
    }
    // the brow
    const b = p.brow ?? "soft";
    const base = ey - (woman ? 6.5 : 5.1) * size - (woman ? 5.6 : 4.4) + (b === "raised" ? -2.2 : 0) + (kind === "narrow" ? 0.8 : 0);
    const B = (x: number, y: number): Pt => [cx + x * side * hw, base + y];
    const line = b === "straight" ? [B(-0.95, 1.4), B(0.1, 0), B(0.72, -0.2), B(1.24, 1.8)] : b === "angled" ? [B(-0.98, 3.4), B(0, 0.6), B(0.62, -1.4), B(1.26, 0.6)] : b === "raised" ? [B(-0.92, 1.4), B(-0.1, -1.4), B(0.56, -1.8), B(1.22, 1.4)] : [B(-0.95, 2), B(0, -0.6), B(0.6, -1.2), B(1.24, 1.6)];
    const w = (woman ? 1 : 1.5) * (b === "thick" ? 1.4 : 1);
    g.paint(curve(g, R, F, line, [2 * w, 2.6 * w, 2 * w, 0.7 * w]), M.brow, { line: false });
    if (F.fine && !woman) g.shade(curve(g, R, F, line.map(([x, y]) => [x, y + 1] as Pt), [0.8, 1.2, 0.8, 0.4]), M.brow, SHADE);
  }
}

export function drawNose(g: Art, R: Rig, F: Face) {
  const man = R.sex === "m";
  const w = man ? 5.6 : 4.4;
  const y = man ? 75 : 74;
  // which side of the bridge is in shade: always the right, away from the light
  if (F.fine) {
    // few marks: the shadow the tip throws, the nostrils, and one short line down the side turned away
    const f = F.t > 0.2 ? F.s : 1;
    g.shade(shape(g, F, [[f * 0.6, y - 1.4], [f * w * 0.7, y - 3, 1], [f * w * 1.02, y - 0.4], [f * w * 0.5, y + 2.6], [-f * w * 0.5, y + 2.4, 1], [-f * w * 0.1, y + 0.6]]), M.skin, SHADE);
    g.shade(curve(g, R, F, [[f * (1.6 + F.t * 1.6), lerp(63, 60, F.t)], [f * (2 + F.t * 1.6), 67], [f * w * 0.86, y - 3], [f * w * 0.94, y - 0.6]], [0.2, 0.8, 1.1, 0.6]), M.skin, DEEP);
    g.shade(curve(g, R, F, [[-w * 0.62, y + 0.9], [-w * 0.26, y + 1.6]], [0.6, 1.2]), M.skin, LINE, true);
    g.shade(curve(g, R, F, [[w * 0.3, y + 1.6], [w * 0.66, y + 0.8]], [1.2, 0.6]), M.skin, LINE, true);
    g.shade(curve(g, R, F, [[-f * 0.9, 65], [-f * 1, y - 4]], [0.3, 1.4, 0.5]), M.skin, LIGHT);
    // a glint on its tip, and the groove under it
    g.shade(curve(g, R, F, [[-f * 1.1, y - 2.2], [-f * 0.5, y - 1.6]], 1.1), M.skin, SHINE);
    g.soften(curve(g, R, F, [[0, y + 4], [0, y + 7]], [0.6, 1.5]), M.skin, 40);
  } else if (F.px > 0.35) {
    g.shade(curve(g, R, F, [[F.s * 2.4, 66], [F.s * (2.8 + F.t * 1.4), y - 2]], [1, 2]), M.skin, SHADE);
    g.shade(curve(g, R, F, [[-1.8, y + 1], [2, y + 1]], 1), M.skin, DEEP);
  } else g.shade(curve(g, R, F, [[0, y - 1], [1, y]], 1), M.skin, SHADE);
}

export function drawMouth(g: Art, R: Rig, F: Face, p: MouthP) {
  const woman = R.sex === "f";
  const y = woman ? 85 : 86;
  const w = (woman ? 7.6 : 8.8) * (p.w ?? 1);
  const c = (list: Pt[], width: number | readonly number[]) => curve(g, R, F, list, width, 0, y);
  const poly = (list: Pt[]) => shape(g, F, list, 0, y);
  const lineOf = (list: Pt[], width: number | readonly number[] = [0.9, 1.5, 1.7, 1.5, 0.9]) => g.paint(c(list, width), M.lip, { line: false, tone: LINE });
  const full = p.kind === "lips" || p.kind === "kiss";
  /** Lips round a closed line: the upper with its bow, the lower fuller with a shine. */
  const lips = (hw: number, up: number, low: number, sag: number, soft: boolean) => {
    const upper = poly([[-hw, sag * -0.6, 1], [-hw * 0.4, -up], [-hw * 0.12, -up * 0.86], [0, -up * 0.62], [hw * 0.12, -up * 0.86], [hw * 0.4, -up], [hw, sag * -0.6, 1], [0, sag * 0.7]]);
    const lower = poly([[-hw * 0.86, sag * -0.1], [0, sag * 0.6], [hw * 0.86, sag * -0.1], [hw * 0.5, low * 0.82 + sag * 0.4], [0, low + sag * 0.4], [-hw * 0.5, low * 0.82 + sag * 0.4]]);
    g.paint(upper, M.lip, { line: false, tone: SHADE });
    g.paint(lower, M.lip, { line: false });
    if (F.fine && !soft) g.shade(c([[-hw * 0.34, low * 0.55 + sag * 0.4], [hw * 0.06, low * 0.62 + sag * 0.4]], [0.6, 1.2, 0.5]), M.lip, SHINE);
    if (F.fine) g.shade(c([[-hw * 0.4, low + sag * 0.4 + 1.5], [0, low + sag * 0.4 + 2], [hw * 0.5, low + sag * 0.4 + 1.3]], [0.4, 1.3, 0.5]), M.skin, SHADE);
  };
  const underLip = (at: number, hw = 4) => {
    if (F.px > 0.35) g.shade(c([[-hw, at], [0, at + 0.5], [hw, at]], [0.5, 1.4, 0.5]), M.skin, SHADE);
  };
  /** An open mouth: dark inside, a band of teeth, the tongue. */
  const open = (hw: number, up: number, depth: number, o: { teeth?: "band" | "full"; tongue?: boolean }) => {
    const m = poly([[-hw, -up, 1], [-hw * 0.5, -up * 0.45], [0, -up * 0.3], [hw * 0.5, -up * 0.45], [hw, -up, 1], [hw * 0.7, depth * 0.55], [0, depth], [-hw * 0.7, depth * 0.55]]);
    g.paint(m, M.mouth, { line: true });
    if (o.tongue) {
      const tg = poly([[-hw * 0.55, depth * 0.95], [-hw * 0.3, depth * 0.45], [0, depth * 0.55], [hw * 0.3, depth * 0.45], [hw * 0.55, depth * 0.95]]).and(m);
      g.shade(tg.where((_x, _y, i) => g.tone[i] !== LINE), M.mouth, BASE);
      g.paint(tg.where((_x, _y, i) => g.tone[i] !== LINE), M.tongue, { line: false });
    }
    if (o.teeth) {
      const cut = o.teeth === "full" ? depth : depth * 0.3 + (F.fine ? 0 : 0.6);
      g.paint(poly([[-hw * 0.9, -up - 1, 1], [hw * 0.9, -up - 1, 1], [hw * 0.8, cut], [0, cut + 0.8], [-hw * 0.8, cut]]).where((_x, _y, i) => g.mat[i] === M.mouth && g.tone[i] !== LINE), M.white, { line: false });
      if (o.teeth === "full" && F.fine) g.shade(c([[-hw * 0.8, depth * 0.34 - up * 0.3], [0, depth * 0.44], [hw * 0.8, depth * 0.34 - up * 0.3]], 0.7), M.white, SHADE);
    }
    if (woman && F.fine) {
      g.shade(c([[-hw * 0.7, -up * 0.9 - 0.9], [-1.5, -up * 0.45 - 1.6], [0, -up * 0.45 - 1], [1.5, -up * 0.45 - 1.6], [hw * 0.7, -up * 0.9 - 0.9]], [0.6, 1.6, 1.2, 1.6, 0.6]), M.skin, SHADE);
    }
    underLip(depth + 2.6, hw * 0.4);
  };
  const corners = (hw: number, at: number) => {
    if (F.fine) for (const s of [-1, 1]) g.shade(c([[s * hw, at - 1.3], [s * (hw + 1.1), at + 0.2], [s * (hw + 0.5), at + 1.6]], 0.9), M.skin, DEEP);
  };
  const tint = woman && F.fine && !["open", "laugh", "grin", "toothy", "o", "whistle"].includes(p.kind);
  if (tint && !full) lips(w * 0.86, 2.2, 3.4, p.kind === "calm" || p.kind === "pout" ? 0.2 : 1, true);
  switch (p.kind) {
    case "lips":
      lips(w * 1.02, 2.9, 4.4, 1, false);
      lineOf([[-w, -0.9], [-w * 0.4, 0.5], [0, 0.9], [w * 0.4, 0.5], [w, -0.9]], [0.8, 1.2, 1.3, 1.2, 0.8]);
      break;
    case "kiss":
      lips(w * 0.55, 2.7, 3.8, 0.2, false);
      lineOf([[-w * 0.42, 0], [0, 0.4], [w * 0.42, 0]], [0.8, 1.3, 0.8]);
      break;
    case "wide":
      lineOf([[-w * 1.24, -2.2], [-w * 0.66, 0.5], [0, 1.4], [w * 0.66, 0.5], [w * 1.24, -2.2]]);
      corners(w * 1.24, -2.2);
      underLip(5.4);
      break;
    case "grin":
      open(w * 1.12, 1.8, 5, { teeth: "full" });
      corners(w * 1.12, -1.8);
      break;
    case "toothy":
      open(w * 1.16, 2, 6, { teeth: "full" });
      corners(w * 1.16, -2);
      break;
    case "open":
      open(w * 1.02, 1.8, 7.4, { teeth: "band", tongue: true });
      break;
    case "laugh":
      open(w * 1.18, 2.4, 10, { teeth: "band", tongue: true });
      corners(w * 1.18, -2.4);
      break;
    case "o":
    case "whistle": {
      const r = p.kind === "o" ? 3.2 : 1.9;
      const o = F.at(0, y + 1);
      const m = g.mask(oval(o[0], o[1], r * R.headK, r * 1.25 * R.headK));
      if (woman || p.kind === "whistle") g.paint(g.mask(oval(o[0], o[1], (r + 1.7) * R.headK, (r * 1.25 + 1.7) * R.headK)), M.lip, { line: false });
      g.paint(m, M.mouth);
      underLip(6.4, 2.6);
      break;
    }
    case "smirk":
      lineOf([[-w * 0.86, 0.6], [-w * 0.2, 1.1], [w * 0.5, 0], [w * 1.08, -2.6]]);
      if (F.fine) g.shade(c([[w * 1.1, -4], [w * 1.28, -2.4], [w * 1.16, -0.8]], 0.9), M.skin, DEEP);
      underLip(5);
      break;
    case "side":
      lineOf([[-w * 1.06, -2.4], [-w * 0.4, 0.3], [w * 0.3, 1], [w * 0.86, 0.6]]);
      underLip(5);
      break;
    case "cheeky": {
      const m = poly([[-w * 0.6, 0, 1], [w * 1.1, -2.6, 1], [w * 0.7, 2.6], [0, 2.6]]);
      g.paint(m, M.mouth);
      g.paint(m.where((_x, _y, i) => g.tone[i] !== LINE), M.white, { line: false });
      underLip(5.4);
      break;
    }
    case "pout":
      lineOf([[-w * 0.6, 1], [0, -0.3], [w * 0.6, 1]], [0.8, 1.5, 0.8]);
      underLip(4.6, 3);
      break;
    case "calm":
      lineOf([[-w * 0.86, 0.1], [0, 0.5], [w * 0.86, 0.1]], [0.8, 1.5, 0.8]);
      underLip(4.8);
      break;
    case "content":
      lineOf([[-w * 1.02, -1.4], [-w * 0.5, 0.6], [0, 1], [w * 0.5, 0.6], [w * 1.02, -1.4]]);
      corners(w * 1.02, -1.4);
      underLip(4.8);
      break;
    case "tongue": {
      lineOf([[-w, -1.4], [-w * 0.4, 0.8], [0, 1.2], [w * 0.4, 0.8], [w, -1.4]]);
      const tg = poly([[-1.4, 1, 1], [4.6, 0.6, 1], [4.8, 4.4], [1.8, 6.6], [-1, 4.4]]);
      g.paint(tg, M.tongue);
      if (F.fine) g.shade(c([[1.7, 1.6], [1.8, 4.2]], 0.8), M.tongue, SHADE);
      break;
    }
    case "soft":
      lineOf([[-w * 0.8, -0.7], [-w * 0.3, 0.7], [w * 0.3, 0.7], [w * 0.8, -0.7]], [0.8, 1.4, 1.4, 0.8]);
      underLip(4.8);
      break;
    default:
      lineOf([[-w, -1.5], [-w * 0.45, 0.6], [0, 1.1], [w * 0.45, 0.6], [w, -1.5]]);
      underLip(5);
  }
}

export function drawMarks(g: Art, R: Rig, F: Face, p: FaceP) {
  const skin = (m: Mask) => m.where((_x, _y, i) => g.mat[i] === M.skin && g.tone[i] !== LINE);
  const dot = (x: number, y: number, r: number, mat: number, tone = BASE) => {
    const q = F.at(x, y);
    const m = g.mask(oval(q[0], q[1], r * R.headK, r * R.headK));
    if (m.empty) m.set(Math.floor((q[0] - g.dx(0)) * g.S + 0.5), Math.floor((q[1] - g.dy(0)) * g.S + 0.5));
    g.paint(skin(m), mat, { line: false, tone });
  };
  for (const mark of p.marks) {
    if (mark === "blush" || mark === "rosy" || mark === "sun") {
      const list: [number, number, number, number][] = mark === "sun" ? [[-21, 69, 8, 3.2], [21, 69, 8, 3.2], [0, 70, 5, 2.6]] : [[-22.5, 71, mark === "rosy" ? 8.4 : 7, mark === "rosy" ? 4.4 : 3.2], [22.5, 71, mark === "rosy" ? 8.4 : 7, mark === "rosy" ? 4.4 : 3.2]];
      for (const [x, y, rx, ry] of list) {
        const side = Math.sign(x);
        const patch = (f: number) => skin(shape(g, F, oval(x, y, rx * f, ry * f, 0, 20).map((q) => [q[0], q[1] - (q[0] - x) * side * 0.16] as Pt)));
        // fading out at its edge, deeper in its middle
        if (F.fine) g.paint(patch(1.22), M.blush, { line: false, tone: LIGHT });
        const m = shape(g, F, oval(x, y, rx, ry, 0, 20).map((q) => [q[0], q[1] - (q[0] - x) * side * 0.16] as Pt));
        g.paint(m.where((_x, _y, i) => (g.mat[i] === M.skin || g.mat[i] === M.blush) && g.tone[i] !== LINE).minus(F.fine ? g.rim(patch(0.94).or(m), 1) : m.minus(m)), M.blush, { line: false, tone: BASE });
        if (F.fine && mark === "rosy") g.shade(shape(g, F, oval(x, y + 0.4, rx * 0.56, ry * 0.5, 0, 12).map((q) => [q[0], q[1] - (q[0] - x) * side * 0.16] as Pt)), M.blush, SHADE);
      }
    } else if (mark === "freckles" || mark === "noseFreckles") {
      const n = mark === "freckles" ? 22 : 12;
      const spread = mark === "freckles" ? 27 : 15;
      for (let i = 0; i < (F.fine ? n : n / 2); i++) {
        const x = (hash(i, 3) * 2 - 1) * spread;
        const y = 65 + hash(i, 7) * 9 + Math.abs(x) * 0.06;
        if (Math.abs(x) < 3 && y > 70) continue;
        dot(x, y, 0.55 + hash(i, 5) * 0.35, M.mark);
      }
    } else if (mark === "mark") dot(17, 80, 1.1, M.mark, DEEP);
    else if (mark === "markLow") dot(-10.5, 91, 1.1, M.mark, DEEP);
    else if (mark === "dimples") for (const s of [-1, 1]) g.shade(curve(g, R, F, [[s * 14.6, 80], [s * 16, 83], [s * 14.8, 86]], [0.5, 1.2, 0.5]), M.skin, DEEP);
    else if (mark === "heart") {
      const m = shape(g, F, [[0, 1.2, 1], [1.6, -0.8], [3.4, 0.2], [2.8, 2.8], [0, 5.6, 1], [-2.8, 2.8], [-3.4, 0.2], [-1.6, -0.8]], 22, 68);
      g.paint(m, M.petal, { line: false });
      g.shade(g.away(m, 0.8 * R.headK, 0.8 * R.headK), M.petal, SHADE);
    } else if (mark === "scar") {
      g.shade(curve(g, R, F, [[19, 40], [21.4, 48], [20.6, 68], [18.6, 74]], [0.6, 1.8, 1.8, 0.6]), [M.skin, M.brow], LIGHT, true);
      if (F.fine) g.shade(curve(g, R, F, [[20.3, 41], [22.7, 48], [21.9, 68], [19.9, 74]], [0.4, 0.8, 0.8, 0.4]), M.skin, DEEP);
    } else if (mark === "bandaid") {
      const m = shape(g, F, [[-7, -1, 1], [6, -3.4, 1], [7, 1, 1], [-6, 3.4, 1]], 0, 67);
      g.paint(m, M.pale);
      if (F.fine) g.shade(shape(g, F, [[-2, -1.6, 1], [2, -2.4, 1], [2.4, 1.6, 1], [-1.6, 2.4, 1]], 0, 67), M.pale, SHADE);
    } else if (mark === "strokes") {
      // two strokes of a brush down each cheek, in the outfit's trim colour
      for (const s of [-1, 1]) for (const [x, l] of [[14.4, 11], [20.4, 7.4]] as const) g.paint(skin(curve(g, R, F, [[s * x, 67.4], [s * (x + 0.4), 67.4 + l * 0.6], [s * (x - 0.4), 67.4 + l]], [3.2, 2.8, 0.8])), M.accent, { line: false });
    } else if (mark === "dots") {
      // a row of dots under each eye, smaller outwards, and one between the brows
      for (const s of [-1, 1]) for (const [x, y, r] of [[11, 70.4, 1.6], [17, 71.8, 1.4], [22.6, 71.4, 1.1]] as const) dot(s * x, y, r, M.accent);
      dot(0, 40, 1.7, M.accent);
    } else if (mark === "band") {
      // one band of paint from cheek to cheek over the nose, with a thin line under it
      g.paint(skin(shape(g, F, [[-31, 64], [-18, 66.4], [0, 63.4], [18, 66.4], [31, 64], [31, 69.4], [18, 71.4], [0, 68.4], [-18, 71.4], [-31, 69.4]])), M.accent, { line: false });
      if (F.fine) g.paint(skin(curve(g, R, F, [[-30, 72.4], [-18, 74.4], [-7, 73.2]], [1, 1, 0.6]).or(curve(g, R, F, [[30, 72.4], [18, 74.4], [7, 73.2]], [1, 1, 0.6]))), M.accent, { line: false });
    } else if (mark === "seams") {
      // thin lit seams, down the cheek and round the jaw
      for (const s of [-1, 1]) {
        g.paint(skin(curve(g, R, F, [[s * 20, 67.4], [s * 20.6, 75, 1], [s * 15.4, 82, 1], [s * 14, 92]], [1, 1, 1, 0.8])), M.glow, { line: false });
        if (F.fine) g.paint(skin(curve(g, R, F, [[s * 28, 70], [s * 25.4, 75, 1], [s * 21, 75]], [0.9, 0.9, 0.9])), M.glow, { line: false });
      }
    }
  }
}

/** Beards: patches that follow the jaw, in the hair's colour, combed down; stubble is the skin tinted with it. */
export function drawBeard(g: Art, R: Rig, F: Face, p: BeardP, head: Mask) {
  const k = p.kind;
  if (k === "none") return;
  const at = F.at;
  // the side of the jaw, from the ear to the chin, a little outside the face
  const jaw = (out: number): Pt[] => {
    const right = HEAD.m;
    const pick = (i: number): Pt => {
      const a = right[0][i];
      const b = right[1][i];
      const x = lerp(a[0], b[0], F.t);
      const y = lerp(a[1], b[1], F.t);
      const mid = 4 * F.t;
      const d = Math.hypot(x - mid, y - 62) || 1;
      // (close to the face by the ears, fuller towards the chin)
      const o = out * smoothstep((y - 58) / 26);
      return [...R.H(F.s * (x + ((x - mid) / d) * o), y + ((y - 62) / d) * o)] as unknown as Pt;
    };
    return [5, 6, 7, 8, 9, 10, 11, 12].map(pick);
  };
  const A = (x: number, y: number): Pt => [...at(x * F.s, y)] as unknown as Pt;
  const N = (x: number, y: number): Pt => [...R.H(F.s * x, y + R.pitch * 2)] as unknown as Pt;
  /** All along the jaw, up in front of the ear on the near side, and across the cheeks. */
  const full = (out: number, cheek: number, side = 58): Mask => {
    // the far side's soon hides behind the cheek
    const far = Math.min(1, F.t * 2.2);
    const o = lerp(-34.2, -26.4, F.t);
    const n = lerp(-28.4, -19.4, F.t);
    return g.mask(
      smooth([...jaw(out), N(o - out * 0.12, 68), N(o, 60), N(o, side), N(lerp(o, n, 0.55), side), N(lerp(o, n, 0.86), lerp(side, cheek - 5, 0.5)), N(n + 0.6, cheek - 5), A(-22, cheek + 3), A(-15, cheek + 7), A(-9.5, cheek + 8.4), A(0, cheek + 8), A(9.5, cheek + 8.4), A(15, cheek + 7), A(24, cheek + 1), A(29.5, lerp(cheek - 5, cheek - 1, far)), A(30, lerp(side, cheek - 5, far)), A(lerp(36, 30.6, far), lerp(side, cheek - 5, far))] as Pt[]),
    );
  };
  const moustache = (hw: number, th: number, droop: number): Mask =>
    g.mask(smooth([A(0, 78.4), A(hw * 0.5, 77.6), A(hw, 80 + droop), A(hw * 0.96, 81.6 + droop + th * 0.3), A(hw * 0.45, 80.6 + th), A(0, 80 + th * 0.7), A(-hw * 0.45, 80.6 + th), A(-hw * 0.96, 81.6 + droop + th * 0.3), A(-hw, 80 + droop), A(-hw * 0.5, 77.6)] as Pt[]));
  const chin = (hw: number, top: number, low: number): Mask => g.mask(smooth([A(-hw * 0.96, top + 3.4), A(-hw * 0.42, top + 1.4), A(0, top - 0.8), A(hw * 0.42, top + 1.4), A(hw * 0.96, top + 3.4), A(hw * 0.96, 97), A(hw * 0.5, low), A(0, low + 1.2), A(-hw * 0.5, low), A(-hw * 0.96, 97)] as Pt[]));
  const mouthHole = g.mask(smooth([A(-10.5, 84.6), A(0, 82.6), A(10.5, 84.6), A(8, 89.4), A(0, 91), A(-8, 89.4)] as Pt[]));
  const paint = (m: Mask, line = true) => {
    const cheek = at(0, 78)[1];
    const area = m.where((x, y, i) => (g.dy(y) > cheek || head.has(x, y)) && ![M.lip, M.mouth, M.white, M.tongue].includes(g.mat[i] as 2) || g.tone[i] === LINE);
    // a line only where it's the edge of the head; against the cheeks its own colour is edge enough
    g.paint(area, M.beard, { line: line && ((_x, _y, px, py) => !g.inside(head, px, py)) });
    if (F.fine && line) g.shade(g.rim(area, 1), M.beard, DEEP);
    g.shade(g.away(area, 3 * R.headK * 2, 2.4 * R.headK), M.beard, SHADE);
    if (F.fine) {
      // hairs in clumps, combed down and out, lit on the left and dark on the right
      for (let i = 0; i < 150; i++) {
        const x = (hash(i, 11) * 2 - 1) * 36;
        const y = 58 + hash(i, 13) * 68;
        const len = 5 + hash(i, 17) * 6;
        const a = at(x, y);
        const b = at(x * 1.03, y + len * 0.5);
        const c = at(x * (y > 92 ? 0.96 : 1.02), y + len);
        const s = g.stroke([a, b, c], [0.3 * R.headK, 1.5 * R.headK, 0.3]).and(area).minus(g.rim(area, 1));
        g.shade(s, M.beard, i % 3 === 0 && x < 8 ? LIGHT : i % 3 === 1 ? SHADE : DEEP);
      }
    }
  };
  /** The top of the sideburns thins out into the skin. */
  const blend = (from: number, to: number) => {
    const y0 = R.H(0, from)[1];
    const y1 = R.H(0, to)[1];
    g.where(M.beard).each((x, y, i) => {
      const v = (g.dy(y) - y0) / (y1 - y0);
      if (v >= 1) return;
      const q = v + (hash(x, y) - 0.5) * 0.34;
      g.mat[i] = q < 0.26 ? M.skin : q < 0.86 ? M.shorn : M.beard;
      g.tone[i] = q < 0.26 ? BASE : q < 0.56 ? LIGHT : BASE;
    });
  };
  const stubble = (dens: number) => {
    const area = full(0, 71, 52).and(head).minus(mouthHole).or(moustache(11, 4, 1.6)).where((_x, _y, i) => g.mat[i] === M.skin && g.tone[i] !== LINE);
    // dots thin out towards the cheeks
    area.each((x, y, i) => {
      const inside = area.has(x - g.px(1.4), y - g.px(1.4)) && area.has(x + g.px(1.4), y - g.px(1.4));
      const r = hash(x, y);
      if (dens > 0.9 ? inside || r < 0.5 : dens > 0.6 ? (inside && (x + y) % 2 === 0) || r < 0.35 : inside && (x + y * 2) % 4 === 0) {
        g.mat[i] = M.shorn;
        g.tone[i] = g.tone[i] === BASE ? LIGHT : BASE;
      }
    });
  };
  switch (k) {
    case "stubbleLight": return stubble(0.5);
    case "stubble": return stubble(0.8);
    case "stubbleHeavy": return stubble(1);
    case "moustache": return paint(moustache(11.5, 3.6, 1.6));
    case "pencil": return paint(moustache(10, 0.6, 2), F.fine);
    case "chevron": return paint(moustache(12.4, 5.4, 2.6));
    case "handlebar": {
      paint(moustache(12, 3.4, 1.6));
      for (const s of [-1, 1]) paint(g.stroke(smooth([A(s * 10, 82), A(s * 15, 83.6), A(s * 17.6, 79.6), A(s * 15.6, 77)], false), [2.4 * R.headK * 1.4, 2 * R.headK, 1.4 * R.headK]), false);
      return;
    }
    case "horseshoe":
      paint(moustache(12, 4, 2));
      for (const s of [-1, 1]) paint(g.mask(smooth([A(s * 9.6, 82), A(s * 13.4, 81), A(s * 13.6, 92), A(s * 12, 101), A(s * 8.4, 101), A(s * 9, 92)] as Pt[])));
      return;
    case "goatee": return paint(chin(9, 91, 103));
    case "soulpatch": return paint(chin(2.6, 90.6, 95).where((_x, y) => g.dy(y) < at(0, 96)[1]));
    case "anchor":
      paint(moustache(10.4, 1.8, 1.8));
      paint(g.mask(smooth([A(0, 90.4), A(2.2, 94), A(13, 96), A(9, 101), A(0, 103), A(-9, 101), A(-13, 96), A(-2.2, 94)] as Pt[])));
      return;
    case "vandyke":
      paint(chin(7.6, 91, 108));
      paint(moustache(12.4, 2.8, 1.2));
      return;
    case "circle":
      paint(g.mask(smooth([A(-13, 81), A(0, 77.6), A(13, 81), A(14, 91), A(10, 101.6), A(0, 103.4), A(-10, 101.6), A(-14, 91)] as Pt[])).minus(mouthHole));
      return;
    case "sideburns":
    case "mutton": {
      // muttonchops swell towards the corners of the mouth; sideburns stop at the lobe, cut at a slant
      const bare = k === "mutton"
        ? [[-30, 40], [-26, 62], [-18, 75], [-12.6, 83], [-12, 91], [-17, 99], [-20, 112], [20, 112], [17, 99], [12, 91], [12.6, 83], [18, 75], [26, 62], [30, 40]]
        : [[-28.6, 40], [-26.6, 60], [-24, 74], [-33, 81], [-40, 84], [-40, 116], [40, 116], [40, 84], [33, 81], [24, 74], [26.6, 60], [28.6, 40]];
      const m = full(0.6, k === "mutton" ? 71 : 60, 46).minus(g.mask(smooth(bare.map(([x, y]) => A(x, y)))));
      paint(m);
      blend(46, k === "mutton" ? 62 : 56);
      if (k === "mutton") paint(moustache(12, 3.4, 2));
      return;
    }
    case "chinstrap": paint(full(0.6, 80, 50).minus(g.mask(smooth([A(-26, 40), A(26, 40), A(25, 76), A(15, 91), A(0, 95.4), A(-15, 91), A(-25, 76)] as Pt[])))); return blend(48, 68);
    case "short": paint(full(1, 72, 48).minus(mouthHole)); blend(48, 66); return paint(moustache(11.5, 3, 1.8), false);
    case "boxed": paint(full(1.6, 74, 48).minus(mouthHole)); blend(48, 64); return paint(moustache(12, 3.4, 2));
    case "full": paint(full(3.4, 71, 46).minus(mouthHole)); blend(46, 60); return paint(moustache(12.4, 4.2, 2.2));
    case "lumberjack":
    case "long":
    case "braided": {
      const low = k === "lumberjack" ? 118 : 128;
      // hanging in locks that come to points, the longest in the middle
      const hang = k === "braided" ? chin(9, 91, 112) : g.mask(smooth([A(-29, 80), A(29, 80), A(26.5, 97), A(16, low - 11), A(0, low - 5), A(-16, low - 11), A(-26.5, 97)] as Pt[]))
        .or([[-21, -12, 3.6], [-14, -5.6, 4.2], [-7, -1, 4.2], [0.6, 3, 4.6], [8, 0, 4.2], [15, -6, 4], [21.4, -13, 3.4]].map(([x, d, w]) => g.stroke(smooth([A(x * 1.12, 96), A(x * 1.02, low - 12), A(x * 0.86 + 1.4, low + d)], false), [w * 2 * R.headK, w * 1.7 * R.headK, 0.3])).reduce((a, b) => a.or(b)));
      paint(full(4, 71, 46).or(hang).minus(mouthHole));
      blend(46, 60);
      if (k === "braided")
        for (let i = 0; i < 4; i++) {
          const c = at(0, 112 + i * 7);
          const m = g.mask(oval(c[0], c[1], (6 - i * 0.8) * R.headK, 4.6 * R.headK));
          g.paint(m, M.beard);
          g.shade(g.away(m, 1, 1), M.beard, SHADE);
          if (i === 3) {
            const t = g.mask(oval(c[0], c[1] - 1.2, 3.8 * R.headK, 1.8 * R.headK));
            g.paint(t, M.metal);
          }
        }
      return paint(moustache(13, 4.4, 2.4));
    }
  }
}

/**
 * More hats and things in the hair, made with the pieces in hat-parts.ts:
 * knitted hats, helmets and goggles for the snow and the road, caps, brimmed
 * hats, coverings that hide the hair, and clips, bands and party wear.
 * Heights are head units (0 crown, 100 chin).
 */
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, lerp, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { M } from "./body";
import { fold } from "./cloth";
import type { Face } from "./face";
import { pattern2, type HatKit } from "./hat-parts";
import type { Rig } from "./rig";

type Head = HatKit & { g: Art; R: Rig; F: Face; away: number; tieAt: readonly P[] };
interface MoreHat {
  /** Above which height the hair is under it, and how far down it holds the hair in at the sides. */
  fit?: readonly [number, number];
  /** It stands high: a portrait needs room. */
  tall?: true;
  /** It covers all the hair. */
  covers?: true;
  /** What of it is behind the head. */
  back?: (x: Head) => void;
  make: (x: Head) => void;
}
type Spots = readonly (readonly [number, number])[];

// --- pieces ---

const pts = (list: readonly P[]) => list.map(([x, y]) => [x, y] as Pt);
/** Both sides of a crown from its right half. */
const both = (half: readonly Pt[]): Pt[] => [...half, ...half.map(([x, y, q]) => [-x, y, q] as Pt).reverse().slice(1)];
/** Things set all the way round the head at a height, turning with it: `fn(place, how square on it is, which)`. */
function around(x: Head, yF: number, yS: number, r: number, step: number, fn: (q: P, w: number, i: number) => void) {
  const n = Math.round(360 / step);
  for (let i = 0; i < n; i++) {
    const a = ((((i * step + x.yaw) % 360) + 540) % 360) - 180;
    if (Math.abs(a) > 80) continue;
    fn(x.round(yF, yS, r, a, a + 0.01, 1)[0], Math.cos((a * Math.PI) / 180), i);
  }
}
/** A stripe round a hat. */
const ringOf = (x: Head, m: Mask, y0: number, y1: number, drop: number, mat: number) => x.g.recolour(x.g.mask(x.belt([y0, y0 + drop, 44], [y1, y1 + drop, 44])).and(m), M.hat, mat);
const diamond = (g: Art, q: P, w: number, h: number) => g.mask([[q[0] - w, q[1]], [q[0], q[1] - h], [q[0] + w, q[1]], [q[0], q[1] + h]]);
/** Cords or straps from the ears to under the chin. */
function chinStrap(x: Head, w: number, mat: number, from = 40) {
  for (const s of [-1, 1]) {
    const m = x.g.stroke(x.S([[s * 36, from], [s * 33.4, 74], [s * 8 + x.R.yaw * 11, 101.6]]), w * x.k * 2);
    if (!x.R.rear) x.g.paint(m, mat, { line: w * x.k * x.g.S > 1.6, lineTone: DEEP, tone: SHADE });
  }
}
/** A knitted hat: how its crown goes over the head, with or without a turned-up edge. Gives back the crown. */
function knitted(x: Head, o: { over?: Pt[]; low?: number; cuff?: boolean; ribs?: boolean } = {}): Mask {
  const { g, k, put, crown, belt, knit, line, S } = x;
  const low = o.low ?? 0;
  const m = put(g.mask(crown(o.over ?? both([[40.6, 26 + low], [37, 7], [24, -9], [0, -15.4]]), 23 + low, 35 + low, 40.4)), M.hat);
  knit(m);
  if (o.ribs !== false) for (let i = 0; i < 9; i++) {
    const at = 40 * Math.sin(((-80 + i * 20) * Math.PI) / 180);
    line(S([[at, 22 + low], [at * 0.9, 6], [at * 0.46, -10]]), 0.6, m, M.hat, i % 2 ? SHADE : DEEP);
  }
  if (o.cuff !== false) {
    const c = put(g.mask(belt([17 + low, 30 + low, 41.8], [31 + low, 43 + low, 42.2])), M.hat, { cast: 1.8 });
    knit(c, 2.8);
    g.shade(g.away(c, 0, -1.6), M.hat, LIGHT);
  }
  void k;
  return m;
}
/** A fluffy ball on top. */
const bobble = (x: Head, y = -21, r = 11, mat: number = M.trim) => { const c = x.C(0, y); x.furry(x.g.mask(oval(c[0], c[1], r * x.k, r * 0.95 * x.k)), c, mat, { tuft: 2.2 }); };

interface CapP {
  top?: Pt[];
  /** How far the peak sticks out, how much it slopes down, and half how far round it goes. */
  bill?: readonly [number, number, number];
  billMat?: number;
  /** The colour of the back and sides, if the front is another. */
  sides?: number;
  seams?: readonly number[];
  button?: boolean;
  /** What's sewn on the front. */
  patch?: number;
  finish?: (m: Mask) => void;
  low?: number;
}
function capOf(x: Head, o: CapP): Mask {
  const { g, R, k, C, put, crown, round, peak, line, lit, S, yaw } = x;
  const low = o.low ?? 0;
  const top = o.top ?? both([[40.6, 19], [35.6, 0], [20, -11], [0, -14.2]]);
  const high = Math.min(...top.map((q) => q[1]));
  const m = put(g.mask(crown(top, 27 + low, 38 + low, 40.8)), M.hat, { cast: R.rear ? 1 : 0 });
  const edge = (rel: number): P[] => { const at = 40.8 * Math.sin((clamp(rel + yaw, -90, 90) * Math.PI) / 180); return S([[at, 40 + low], [at * 0.97, 9], [at * 0.62, high + 5], [0, high]]); };
  if (o.sides !== undefined) {
    const front = R.rear ? new Mask(g.w, g.h) : g.mask([...edge(-50), ...edge(50).reverse()]);
    g.recolour(m.minus(front), M.hat, o.sides);
  }
  for (const rel of o.seams ?? [-62, 0, 62]) if (Math.abs(rel + yaw) < 88) for (const mat of [M.hat, o.sides ?? M.hat]) line(edge(rel), 0.7, m, mat);
  o.finish?.(m);
  lit(m, C(-20, high + 10), C(-29, high + 24), 2.4);
  if (o.button !== false) g.paint(g.mask(oval(...(C(0, high) as [number, number]), 2.4, 1.5)), M.hat);
  if (R.rear) {
    const gap = g.mask([...round(24, 33, 40.8, yaw - 28, yaw + 28), ...round(12, 33, 40.8, yaw - 23, yaw + 23).reverse()]).and(m);
    g.paint(gap, M.hair, { tone: SHADE });
    g.paint(g.mask(x.belt([21.4, 33, 41], [27.4, 38.4, 41])), o.sides ?? M.hat, { lineTone: DEEP });
    return m;
  }
  if (o.patch !== undefined) {
    const q = round(9 + low, 22 + low, 39.6, yaw - 1, yaw + 1, 2)[1];
    const [w, h] = [11 * k * Math.cos((yaw * Math.PI) / 220), 6.4 * k];
    const p = g.mask(smooth([[q[0] - w, q[1] - h * 0.7], [q[0] - w * 0.8, q[1] - h], [q[0] + w * 0.8, q[1] - h], [q[0] + w, q[1] - h * 0.7], [q[0] + w, q[1] + h * 0.7], [q[0] + w * 0.8, q[1] + h], [q[0] - w * 0.8, q[1] + h], [q[0] - w, q[1] + h * 0.7]]));
    g.paint(p, o.patch, { lineTone: DEEP });
    // (a hill and the sun over it)
    g.paint(g.mask([[q[0] - w * 0.7, q[1] + h * 0.6], [q[0] - w * 0.1, q[1] - h * 0.3], [q[0] + w * 0.6, q[1] + h * 0.6]]).and(p), M.hat, { line: false, tone: SHADE });
    g.paint(g.mask(oval(q[0] + w * 0.4, q[1] - h * 0.3, w * 0.17, w * 0.17)).and(p), M.accent, { line: false });
  }
  const [reach, drop, half] = o.bill ?? [25, 0.6, 74];
  const shape = peak(40.8, 26.6 + low, 38 + low, reach, drop, half);
  const bill = g.mask(shape);
  const mat = o.billMat ?? M.hat;
  g.cast(bill, 0.6, 7 * k, x.ON);
  g.paint(bill, mat);
  g.shade(g.away(bill, 8 * k, 0), mat, SHADE);
  const bend = shape.slice(17).reverse();
  for (const t of [0.72, 0.44]) line(bend.map((p, i) => [lerp(shape[i][0], p[0], t), lerp(shape[i][1], p[1], t)] as P).slice(2, -2), 0.6, bill, mat, SHADE);
  g.shade(g.stroke(bend.slice(3, 9).map(([a, b]) => [a, b - 2.4] as P), [0.4, 1.8, 0.4]).and(bill), mat, LIGHT);
  return m;
}

interface BrimP { r: number; y?: number; tip?: number; curl?: number; wave?: number; top: Pt[]; band?: number; bandMat?: number; pinch?: boolean; straw?: boolean; mat?: number; finish?: (m: Mask) => void }
/** A hat with a brim all the way round. Gives back its brim and its crown. */
function brimmed(x: Head, o: BrimP): { b: Mask; t: Mask } {
  const { g, k, C, put, crown, brim, belt, line, lit, S, weave } = x;
  const [y, tip, curl, wave] = [o.y ?? 27, o.tip ?? 0.17, o.curl ?? 0, o.wave ?? 0];
  const mat = o.mat ?? M.hat;
  const b = g.mask(brim(o.r, y, tip, curl, wave));
  g.cast(b, 0.8, 7 * k, x.ON);
  g.paint(b, mat);
  g.shade(g.away(b, 13 * k, 0), mat, SHADE);
  g.shade(g.stroke(brim(o.r * 0.9, y, tip, curl, wave).slice(28, 40), [0.4, 2.2, 0.4]).and(b), mat, LIGHT);
  line(brim(o.r * 0.94, y, tip, curl, wave).slice(0, 13), 0.5, b, mat, DEEP);
  const t = put(g.mask(crown(both(o.top), y + 6, y - 1, 40)), mat);
  if (o.straw) { weave(b); weave(t); }
  o.finish?.(b.or(t));
  lit(t, C(-19, o.top[o.top.length - 1][1] + 8), C(-26, 6), 2.6, mat);
  if (o.pinch) {
    const h = o.top[o.top.length - 1][1];
    g.shade(g.mask(smooth(pts([C(-17, h - 5), C(0, h), C(18, h - 5), C(9, h + 8), C(0, h + 11), C(-9, h + 8)]))).and(t), mat, SHADE);
    line(S([[-16, h - 4.6], [-7, h + 6.6], [0, h + 11]]), 0.8, t, mat);
    line(S([[17, h - 4.6], [8, h + 6.6]]), 0.8, t, mat);
  }
  const h = o.band ?? 9;
  if (h) put(g.mask(belt([y + 6 - h, y - 1 - h, 40], [y + 6, y - 1, 40.4])), o.bandMat ?? M.accent, { lineTone: DEEP });
  return { b, t };
}

/** The smooth shell of a helmet. */
function shell(x: Head, half: readonly Pt[], yF: number, yS: number, r: number, mat: number = M.hat): Mask {
  const m = x.put(x.g.mask(x.crown(both(half), yF, yS, r)), mat, { cast: 1.6 });
  x.lit(m, x.C(-22, half[half.length - 1][1] + 9), x.C(-34, 9), 3, mat, SHINE);
  return m;
}
/** Snow goggles worn up over the forehead: a wide strap, a soft frame and one big mirrored lens. */
function snowGoggles(x: Head, y: number, r: number, strapMat: number, frameMat: number) {
  const { g, k, R, belt, round, yaw, put } = x;
  put(g.mask(belt([y - 4, y + 10, r], [y + 6, y + 19, r + 0.2])), strapMat, { cast: 0.8, lineTone: DEEP });
  if (R.rear) return;
  const lens = (h: number, half: number): P[] => {
    const up = Array.from({ length: 13 }, (_, i) => { const t = -1 + i / 6; const q = round(y, y + 15, r + 1.4, clamp(yaw + t * half, -88, 88), clamp(yaw + t * half, -88, 88) + 0.01, 1)[0]; const e = (1 - t ** 6) ** 0.5; return [q, e, Math.abs(t)] as const; });
    return [...up.map(([q, e]) => [q[0], q[1] - h * e] as P), ...[...up].reverse().map(([q, e, t]) => [q[0], q[1] + h * e * (t < 0.24 ? 0.56 + t * 1.8 : 1)] as P)];
  };
  const rim = g.mask(lens(13.5 * k, 52));
  g.cast(rim, 0.6, 2.4 * k, x.ON);
  g.paint(rim, frameMat);
  const glass = g.mask(lens(9.6 * k, 46)).and(rim);
  g.paint(glass, M.glow, { line: true, lineTone: LINE, tone: SHADE });
  // the sky in it, brighter towards the bottom
  const mid = round(y, y + 15, r, yaw, yaw + 0.01, 1)[0][1];
  g.shade(glass.minus(g.rim(glass)).where((_x, py) => g.dy(py) > mid - 1), M.glow, BASE);
  g.shade(glass.minus(g.rim(glass)).where((_x, py) => g.dy(py) > mid + 4 * k), M.glow, LIGHT);
  const s0 = round(y, y + 15, r, clamp(yaw - 30, -80, 80), clamp(yaw - 30, -80, 80) + 0.01, 1)[0];
  g.shade(g.stroke([[s0[0], s0[1] + 5 * k], [s0[0] + 7 * k, s0[1] - 6 * k]], [0.5, 2.6 * k, 0.5]).and(glass), M.glow, SHINE);
}
/** Flaps over the ears. */
function earFlaps(x: Head, low: number, paint: (m: Mask, s: number, tip: P) => void) {
  for (const s of [-1, 1]) {
    const far = s * x.R.yaw > 0.2 ? 0.7 : 1;
    paint(x.g.mask(smooth(pts([x.C(s * 33, 28), x.C(s * 43 * (far * 0.1 + 0.9), 34), x.C(s * 43 * (far * 0.12 + 0.88), lerp(34, low, 0.66)), x.C(s * 37, low), x.C(s * (30 + (1 - far) * 13), lerp(34, low, 0.78)), x.C(s * (32 + (1 - far) * 9), 42)]))), s, x.C(s * 37, low));
  }
}
/** A star, a blossom or a gem would do; this is a butterfly, its wings half open. */
function butterfly(g: Art, q: P, r: number, a: number, mat: number) {
  const at = (u: number, v: number): P => [q[0] + (u * Math.cos(a) - v * Math.sin(a)) * r, q[1] + (u * Math.sin(a) + v * Math.cos(a)) * r];
  for (const s of [-1, 1]) {
    const m = g.mask(smooth(pts([at(0, 0), at(s * 0.5, -0.9), at(s * 1.1, -0.86), at(s * 1.06, -0.1), at(s * 0.5, 0.06), at(s * 0.86, 0.5), at(s * 0.56, 0.9), at(s * 0.1, 0.5)])));
    g.cast(m, 0.4, 0.8);
    g.paint(m, mat);
    if (r * g.S > 5) g.paint(g.mask(oval(...at(s * 0.76, -0.5), r * 0.16, r * 0.16)), M.trim, { line: false });
  }
  g.paint(g.stroke([at(0, -0.6), at(0, 0.6)], Math.max(0.9, r * 0.2)), M.ink, { line: false });
}
/** A feather from its foot to its tip. */
function plume(g: Art, foot: P, tip: P, bend: number, w: number, mat: number) {
  const len = Math.hypot(tip[0] - foot[0], tip[1] - foot[1]);
  const n: P = [-(tip[1] - foot[1]) / len, (tip[0] - foot[0]) / len];
  const mid = (t: number, off = 0): P => [lerp(foot[0], tip[0], t) + n[0] * (bend * Math.sin(t * Math.PI) + off), lerp(foot[1], tip[1], t) + n[1] * (bend * Math.sin(t * Math.PI) + off)];
  const m = g.mask(smooth([[...foot, 1] as unknown as Pt, ...pts([mid(0.3, w * 0.7), mid(0.62, w), mid(0.9, w * 0.6)]), [...tip, 1] as unknown as Pt, ...pts([mid(0.86, -w * 0.6), mid(0.6, -w), mid(0.28, -w * 0.6)])]));
  g.cast(m, 0.6, 1);
  g.paint(m, mat);
  g.shade(g.away(m, w * 0.7, 0), mat, SHADE);
  g.shade(g.stroke([foot, mid(0.5), mid(0.94)], 0.6).and(m), mat, DEEP);
  if (g.S > 1.5) for (let i = 1; i < 6; i++) for (const s of [-1, 1]) g.shade(g.stroke([mid(i * 0.15), mid(i * 0.15 + 0.12, s * w)], [0.6, 0.3]).and(m), mat, DEEP);
}
/** Whichever side of the parting we see best. */
const best = (R: Rig) => (R.yaw > -0.1 ? -1 : 1);

// --- the hats ---

export const MORE_HATS: Record<string, MoreHat> = {
  // knitted
  slouchy: {
    fit: [27, 40],
    make(x) {
      const { g, k, C, away } = x;
      const b = away * 6;
      const m = knitted(x, { over: [[41, 24], [43 + b, 4], [34 + b * 1.6, -16], [b * 2, -25], [-34 + b * 1.6, -16], [-43 + b, 4], [-41, 24]], ribs: false });
      // the loose end falls in folds
      fold(g, m, M.hat, C(b + 38, -2), C(b * 1.6 - 14, -6), 4 * k, 6 * k);
      fold(g, m, M.hat, C(b - 38, 8), C(b + 8, 4), -4 * k, 5 * k);
      fold(g, m, M.hat, C(b * 1.6 + 26, -14), C(b * 1.6 - 8, -17), 3 * k, 4 * k, SHADE);
      x.lit(m, C(-22 + b, -14), C(-34 + b, 2), 2.6);
      g.paint(g.mask([[C(0, 0)[0] - 3 * k + 24 * k, C(0, 36)[1]], [C(0, 0)[0] + 27 * k, C(0, 36)[1]], [C(0, 0)[0] + 27 * k, C(0, 42)[1]], [C(0, 0)[0] + 21 * k, C(0, 42)[1]]]).and(g.where(M.hat)), M.leather, { lineTone: DEEP });
    },
  },
  stripedbeanie: {
    fit: [27, 40],
    make(x) {
      const m = knitted(x);
      for (const y of [-14, -4, 6, 16]) ringOf(x, m, y, y + 5, 9 + y * 0.12, y % 20 === 6 ? M.trim : M.accent);
    },
  },
  fairisle: {
    fit: [27, 40],
    make(x) {
      const { g, k } = x;
      bobble(x);
      const m = knitted(x, { ribs: false });
      ringOf(x, m, 12, 14, 12, M.trim);
      ringOf(x, m, -9, -7, 9, M.trim);
      // a row of snow crystals, and a zigzag over it
      around(x, 3, 14, 39, 30, (q, w) => {
        g.recolour(diamond(g, q, 4.6 * k * w * 1.6, 4.6 * k * 1.6).minus(diamond(g, q, 2.2 * k * w * 1.6, 2.2 * k * 1.6)).or(g.mask(oval(q[0], q[1], 1.1 * k * w, 1.1 * k))).and(m), M.hat, M.trim);
      });
      around(x, 3, 14, 39, 30, (q, w, i) => { void i; g.recolour(diamond(g, [q[0] + 10 * k * w, q[1]], 1.4 * k, 2 * k).and(m), M.hat, M.accent); });
      const cuff = g.mask(x.belt([17, 30, 41.8], [31, 43, 42.2]));
      around(x, 24, 36.5, 42, 15, (q, w) => { g.recolour(diamond(g, q, 3 * k * w, 3.4 * k).and(cuff), M.hat, M.trim); });
    },
  },
  earflap: {
    fit: [25, 40],
    make(x) {
      const { g, k, C, knit, put } = x;
      earFlaps(x, 78, (m, s, tip) => {
        put(m, M.hat, { cast: 1.4 });
        knit(m);
        g.recolour(g.rim(m, Math.max(1, Math.round(1.8 * g.S))).minus(g.rim(m)), M.hat, M.trim);
        const end: P = [tip[0] + s * 1.4, tip[1] + 17 * k];
        g.paint(g.stroke([tip, [tip[0] + s * 1.6, tip[1] + 8 * k], end], 2.2 * k), M.trim, { lineTone: DEEP });
        g.paint(g.mask(smooth(pts([[end[0], end[1] - 1.4], [end[0] + 3.4 * k, end[1] + 5 * k], [end[0] + 3.6 * k, end[1] + 12 * k], [end[0] - 3.6 * k, end[1] + 12 * k], [end[0] - 3.4 * k, end[1] + 5 * k]]))), M.accent);
      });
      bobble(x, -20, 9);
      const m = knitted(x, { cuff: false, ribs: false, low: 3 });
      ringOf(x, m, 16, 26, 12, M.accent);
      ringOf(x, m, 14, 16, 12, M.trim);
      around(x, 21, 33, 40, 24, (q, w) => { g.recolour(diamond(g, q, 4 * k * w, 3.6 * k).and(m), M.accent, M.trim); });
      ringOf(x, m, 0, 3, 10, M.trim);
      void C;
    },
  },
  knitband: {
    make(x) {
      const { g, k, R, belt, knit, put, round, yaw } = x;
      const m = put(g.mask(belt([10, 27, 41.4], [26, 45, 41.8])), M.hat, { cast: 1.4 });
      knit(m, 2.8);
      if (R.rear) return;
      // twisted once in front
      const q = round(18, 36, 41.6, yaw, yaw + 0.01, 1)[0];
      for (const d of [1, -1]) {
        const t = g.mask(smooth(pts([[q[0] - 9 * k * d, q[1] - 9 * k], [q[0] + 1 * k * d, q[1] - 6 * k], [q[0] + 9 * k * d, q[1] + 2 * k], [q[0] + 9 * k * d, q[1] + 9 * k], [q[0] - 1 * k * d, q[1] + 6 * k], [q[0] - 9 * k * d, q[1] - 2 * k]])));
        g.cast(t, 0.4, 1);
        put(t, M.hat, { shade: 3 });
        knit(t, 2.8);
      }
    },
  },
  furband: {
    make(x) {
      const { g, k, C, belt, furry, yaw } = x;
      furry(g.mask(belt([8, 26, 42], [25, 44, 42.6])), C(yaw * 0.6, 60), M.hat, { tuft: 2, cast: 1.8 * k * 2 });
    },
  },
  furbucket: {
    fit: [20, 26],
    make(x) {
      const { g, k, C, crown, round, furry } = x;
      furry(g.mask(crown(both([[40, 12], [37, -3], [28, -12.4], [14, -16.4], [0, -17.4]]), 26, 25, 40.4)), C(0, 30), M.hat, { tuft: 1.8 });
      furry(g.mask([...round(22, 20, 41), ...round(39, 37, 51).reverse()]), C(0, 0), M.hat, { tuft: 1.8, cast: 3 * k * 2, seed: 4 });
    },
  },
  furhat: {
    fit: [22, 32],
    tall: true,
    make(x) {
      const { g, k, C, crown, furry } = x;
      furry(g.mask(crown(both([[42, 14], [43, -6], [36, -19], [20, -24.6], [0, -26]]), 26, 32, 42)), C(0, 40), M.hat, { tuft: 2.2, cast: 3 * k * 2 });
    },
  },

  // for the snow, the road and the trail
  skihelmet: {
    fit: [22, 40],
    make(x) {
      const { g, k, put, away, C } = x;
      earFlaps(x, 74, (m) => { put(m, M.ink, { cast: 1.2, tone: SHADE }); });
      chinStrap(x, 1.6, M.ink, 66);
      const m = shell(x, [[43.6, 20], [40, 4], [32, -7.6], [18, -15.8], [0, -18.6]], 24, 34, 43);
      for (const s of [-1, 1]) for (const [u, v] of [[11, -9], [21, -6]] as const) g.paint(g.stroke([C(s * u + x.R.yaw * 6, v), C(s * (u + 2.4) + x.R.yaw * 6, v + 8)], 2.6 * k).and(m), M.ink, { lineTone: LINE });
      void away;
      snowGoggles(x, 13, 43.2, M.accent, M.trim);
    },
  },
  skigoggles: {
    make: (x) => snowGoggles(x, 17, 41, M.hat, M.trim),
  },
  bikehelmet: {
    fit: [18, 28],
    make(x) {
      const { g, k, S, yaw, R } = x;
      chinStrap(x, 1.3, M.ink, 28);
      const m = shell(x, [[42.6, 14], [38.6, 1], [30, -10.6], [17, -18.6], [0, -21.6]], 21, 27, 42);
      // long gaps for the air
      for (const rel of [-66, -33, 0, 33, 66]) {
        const a = rel + yaw * (R.rear ? 1 : 0.9);
        if (Math.abs(a) > 82) continue;
        const [at, w] = [42 * Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
        g.paint(g.stroke(S([[at * 0.98, 15], [at * 0.92, 4], [at * 0.76, -6]]), [1.4, 5 * k * (0.4 + w), 2]).and(m), M.ink, { lineTone: LINE });
        g.paint(g.stroke(S([[at * 0.62, -10], [at * 0.42, -15.6]]), [2, 3 * k * (0.5 + w), 1]).and(m), M.ink, { lineTone: LINE });
      }
      ringOf(x, m, 16, 20, 6, M.accent);
    },
  },
  headlamp: {
    make(x) {
      const { g, k, R, belt, round, yaw, put } = x;
      const m = put(g.mask(belt([15, 30, 40.4], [22, 37, 40.6])), M.hat, { cast: 0.8 });
      g.recolour(g.stroke(round(18.5, 33.5, 40.6), 1.1).and(m), M.hat, M.trim);
      if (R.rear) return;
      const q = round(18, 33, 41.6, yaw, yaw + 0.01, 1)[0];
      const [w, h] = [9.6 * k, 7.6 * k];
      const box = g.mask(smooth(pts([[q[0] - w, q[1] - h], [q[0] + w, q[1] - h], [q[0] + w * 1.06, q[1] + h * 0.9], [q[0] - w * 1.06, q[1] + h * 0.9]])));
      g.cast(box, 0.6, 1.6);
      g.paint(box, M.ink, { tone: BASE });
      const lamp = g.mask(oval(q[0], q[1], 5.6 * k, 5.4 * k));
      g.paint(lamp, M.jewel, { lineTone: LINE, tone: LIGHT });
      g.shade(g.mask(oval(q[0] - 1 * k, q[1] - 1 * k, 2.6 * k, 2.4 * k)), M.jewel, SHINE);
    },
  },
  balaclava: {
    fit: [7, 60],
    covers: true,
    back(x) {
      // (the inside of it, behind the face)
      x.g.paint(x.g.mask(oval(...(x.C(x.R.yaw * 3, 58) as [number, number]), 40 * x.k, 46 * x.k)), M.hat, { tone: DEEP });
    },
    make(x) {
      const { g, R, C, put, knit, k } = x;
      const n = R.neckW + 2.6;
      const y = R.yaw;
      const outer = smooth(pts([C(-30, 101), C(-40, 80), C(-42.4, 46), C(-40.6, 14), C(-26, -8), C(0, -13), C(26, -8), C(40.6, 14), C(42.4, 46), C(40, 80), C(30, 101), R.T(n + 3, R.m.neck + 4), R.T(R.rear ? 0 : R.turn * 3, R.m.neck + (R.rear ? 5 : 9)), R.T(-n - 3, R.m.neck + 4)]));
      const hole = smooth(pts([C(0 + y * 7, 91), C(-20 + y * 6, 85), C(-31 + y * 3, 66), C(-31.6 + y * 2, 44), C(-20 + y * 3, 29), C(0 + y * 4, 26), C(20 + y * 3, 29), C(31.6 + y * 1, 44), C(31 + y * 2, 66), C(20 + y * 6, 85)]));
      const all = g.mask(outer).minus(R.rear ? new Mask(g.w, g.h) : g.mask(hole));
      const m = put(all, M.hat, { cast: 1.4 });
      knit(m, 3);
      if (!R.rear) {
        const edge = g.stroke([...hole, hole[0]], 4.6 * k).and(m);
        g.shade(g.stroke([...hole, hole[0]], 5.4 * k).and(m).minus(edge), M.hat, DEEP);
      }
      x.lit(m, C(-20, -3), C(-33, 14), 2.6);
      // the neck of it, in rolls
      for (const t of [0.35, 0.7]) g.shade(g.stroke([lerp2(C(-31, 101), R.T(-n, R.m.neck + 3), t), lerp2(C(y * 8, 112), R.T(0, R.m.neck + 7), t), lerp2(C(31, 101), R.T(n, R.m.neck + 3), t)], [0.6, 1.2, 0.6]).and(m), M.hat, DEEP);
    },
  },
  sunflap: {
    fit: [23, 35],
    back(x) {
      const { g, C } = x;
      if (!x.R.rear) g.paint(g.mask(smooth(pts([C(-38, 30), C(-45, 70), C(-41, 108), C(0, 116), C(41, 108), C(45, 70), C(38, 30)]))), M.hat, { tone: SHADE });
    },
    make(x) {
      const { g, C, R, put, k } = x;
      if (R.rear) {
        const m = put(g.mask(smooth(pts([C(-40, 30), C(-45, 70), C(-41, 108), C(0, 116), C(41, 108), C(45, 70), C(40, 30)]))), M.hat, { cast: 1.4 });
        for (const u of [-24, -8, 9, 25]) fold(g, m, M.hat, C(u, 40), C(u * 1.14, 110), u * 0.06, 4 * k);
      } else for (const s of [-1, 1]) {
        const m = put(g.mask(smooth(pts([C(s * 34, 32), C(s * 42, 34), C(s * 46, 68), C(s * 43, 106), C(s * 33, 108), C(s * 36.6, 70)]))), M.hat, { cast: 1 });
        fold(g, m, M.hat, C(s * 40, 40), C(s * 39, 100), s, 2.4 * k);
      }
      const m = capOf(x, { sides: M.accent, seams: [-50, 50], bill: [27, 0.62, 74] });
      if (g.S > 1) g.texture(m, M.accent, (_x, _y, px, py) => ((px + py) % 4 === 0 && (px - py + 400) % 4 === 0 ? -60 : 0));
    },
  },

  // caps
  trucker: {
    fit: [23, 35],
    make(x) {
      const { g } = x;
      capOf(x, { top: both([[40.6, 19], [37, -3], [24, -14], [0, -17.6]]), sides: M.trim, seams: [-50, 50], patch: M.jewel, finish: (m) => { if (g.S > 1) g.texture(m, M.trim, (_x, _y, px, py) => (px % 3 === 0 || py % 3 === 0 ? 10 : -60)); } });
    },
  },
  fivepanel: {
    fit: [23, 33],
    make: (x) => void capOf(x, { top: both([[40.6, 17], [38, -3], [28, -9.6], [0, -11]]), low: -2, bill: [25, 0.44, 62], billMat: M.accent, seams: [-42, 42], button: false, patch: M.leather }),
  },
  cordcap: {
    fit: [23, 35],
    make(x) {
      const { g, k } = x;
      const lines = (m: Mask, mat: number) => { if (g.S > 0.9) g.texture(m, mat, (u) => ((((u / (1.5 * k * 2)) % 1) + 1) % 1 < 0.34 ? -64 : 10)); };
      const m = capOf(x, { finish: (w) => lines(w, M.hat), patch: M.leather, bill: [25, 0.66, 70] });
      lines(g.where(M.hat).minus(m), M.hat);
    },
  },
  railcap: {
    fit: [20, 30],
    make(x) {
      const { g, S, yaw, put, belt } = x;
      capOf(x, { top: both([[42, 14], [46, -4], [37, -14.4], [0, -17]]), low: -5, bill: [18, 0.6, 62], seams: [], button: false, finish(m) {
        for (let rel = -180; rel < 180; rel += 13) {
          const a = rel + yaw;
          if (Math.abs(a) > 84) continue;
          const at = 45 * Math.sin((a * Math.PI) / 180);
          g.recolour(g.stroke(S([[at * 0.92, 26], [at, 0], [at * 0.72, -15]]), 1.6).and(m), M.hat, M.trim);
        }
      } });
      if (!x.R.rear) put(g.mask(belt([14, 23, 41], [22, 32, 41])), M.hat, { lineTone: DEEP });
    },
  },
  harbourcap: {
    fit: [20, 31],
    make(x) {
      const { g, k, C, R, round, belt, put, crown, peak, lit, yaw } = x;
      const f = R.yaw * 8;
      const t = put(g.mask(crown([[42, 16], [45.4, 6], [40, -4], [24, -11], [f, -13], [-24, -11], [-40, -4], [-45.4, 6], [-42, 16]], 20, 28, 40.6)), M.hat);
      fold(g, t, M.hat, C(38, -1), C(6, 6), 4 * k, 4 * k);
      lit(t, C(-18, -8), C(-34, 3), 2.6);
      put(g.mask(belt([13, 22, 41], [25, 34, 41.2])), M.hat, { lineTone: DEEP });
      if (R.rear) return;
      const bill = g.mask(peak(41, 24, 34, 16, 0.62, 60));
      g.cast(bill, 0.6, 5 * k, x.ON);
      g.paint(bill, M.ink, { tone: SHADE });
      g.shade(g.stroke(peak(41, 24, 34, 9, 0.62, 38).slice(17), [0.4, 1.6, 0.4]).and(bill), M.ink, LIGHT);
      // a braid over the peak, with a button at each end
      const braid = g.stroke(round(23, 32, 41.4, yaw - 58, yaw + 58), 2.2 * k * 1.2);
      g.paint(braid, M.accent, { lineTone: DEEP });
      for (const s of [-1, 1]) if (Math.abs(yaw + s * 58) < 86) { const q = round(23, 32, 41.4, yaw + s * 58, yaw + s * 58 + 0.01, 1)[0]; g.paint(g.mask(oval(q[0], q[1], 1.8, 1.8)), M.metal); }
    },
  },
  sailorcap: {
    fit: [12, 20],
    make(x) {
      const { g, C, put, crown, round, lit } = x;
      const t = put(g.mask(crown(both([[36, 4], [30, -10], [16, -16], [0, -17.6]]), 12, 14, 37)), M.hat);
      lit(t, C(-14, -13), C(-24, -4), 2.4);
      // its brim turned right up
      const m = put(g.mask([...round(2, 0, 45), ...round(19, 20, 39.6).reverse()]), M.hat, { cast: 1.6 });
      for (const t2 of [0.3, 0.55, 0.8]) x.line(round(lerp(2, 19, t2), lerp(0, 20, t2), lerp(45, 39.6, t2)), 0.5, m, M.hat, SHADE);
      g.shade(g.stroke(round(3.4, 1.4, 44.6, -70, 10), 1.2).and(m), M.hat, LIGHT);
    },
  },
  roundcap: {
    fit: [9, 14],
    make(x) {
      const { g, k, C, put, crown, belt, lit } = x;
      const m = put(g.mask(crown(both([[37, 5], [34, -9], [26, -14], [0, -16]]), 10, 12, 37.6)), M.hat);
      lit(m, C(-14, -12), C(-28, -4), 2);
      const b = put(g.mask(belt([-2, 0, 38], [11, 13, 38.4])), M.hat, { lineTone: DEEP });
      around(x, 5, 7, 38, 18, (q, w, i) => { g.recolour(diamond(g, q, 4 * k * w, 4.4 * k).and(b), M.hat, i % 2 ? M.metal : M.accent); });
    },
  },

  // with a brim
  boonie: {
    fit: [20, 26],
    make(x) {
      const { g, k, C, line, round } = x;
      chinStrap(x, 0.7, M.leather);
      const { t } = brimmed(x, { r: 60, y: 28, tip: 0.2, curl: -7, wave: 1.6, top: [[39.6, 6], [36.6, -5], [26, -11.6], [0, -13.6]], band: 8, bandMat: M.hat });
      around(x, 30, 23, 40.2, 22, (q) => g.shade(g.stroke([[q[0], q[1] - 3.4 * k], [q[0], q[1] + 3.4 * k]], 0.9), M.hat, DEEP));
      for (const s of [-1, 1]) for (const d of [0, 6]) { const q = C(s * (27 + d) + x.R.yaw * 4, 4 + d * 0.3); g.paint(g.mask(oval(q[0], q[1], 1.1, 1.1)).and(t), M.metal, { line: false }); }
      void [line, round];
      if (!x.R.rear) { const q = C(x.R.yaw * 11, 104); g.paint(g.mask(oval(q[0], q[1], 1.8, 2.4)), M.accent); }
    },
  },
  panama: {
    fit: [21, 26],
    make: (x) => void brimmed(x, { r: 62, tip: 0.18, curl: 4, top: [[38.4, 8], [34, -12], [19, -18.4], [0, -14]], pinch: true, straw: true, band: 10, bandMat: M.ink }),
  },
  flatbrim: {
    fit: [21, 26],
    make(x) {
      const { t } = brimmed(x, { r: 75, tip: 0.17, curl: 1, top: [[38.4, 6], [36, -13], [25, -18.6], [0, -18]], band: 5, bandMat: M.leather });
      // the top pushed in, all round
      x.g.shade(x.g.stroke(x.S([[-30, -13], [0, -9.6], [30, -13]]), [0.5, 2.4, 0.5]).and(t), M.hat, SHADE);
    },
  },
  porkpie: {
    fit: [20, 25],
    make(x) {
      const { t } = brimmed(x, { r: 53, y: 26, tip: 0.17, curl: 7, top: [[38.8, 8], [38, -7.4], [31, -11], [0, -10.4]], band: 9 });
      x.g.shade(x.g.stroke(x.S([[-31, -8], [0, -4.4], [31, -8]]), [0.5, 1.6, 0.5]).and(t), M.hat, DEEP);
      x.g.shade(x.g.stroke(x.S([[-26, -9.4], [0, -7.4], [26, -9.4]]), [0.5, 1.6, 0.5]).and(t), M.hat, SHADE);
      plume(x.g, x.C(30 * x.away, 24), x.C(38 * x.away, 2), 2 * x.away, 2.6 * x.k, M.trim);
    },
  },
  trilby: {
    fit: [21, 26],
    make(x) {
      const { g } = x;
      brimmed(x, { r: 50, y: 28, tip: 0.24, curl: 9, top: [[38.4, 8], [33, -13], [19, -20], [0, -15]], pinch: true, band: 11, finish: (m) => g.texture(m, M.hat, (_x, _y, px, py) => (px % 6 < 1 || py % 6 < 1 ? -56 : (px + 3) % 6 < 1 || (py + 3) % 6 < 1 ? 30 : 0)) });
    },
  },
  bowler: {
    fit: [20, 25],
    make: (x) => void brimmed(x, { r: 54, y: 26, tip: 0.17, curl: 9, top: [[39.6, 8], [37.6, -4], [30, -14.6], [17, -20.8], [0, -23]], band: 8 }),
  },
  pirate: {
    fit: [18, 27],
    make(x) {
      const { g, k, C, put, crown, R, away } = x;
      put(g.mask(crown(both([[38, 6], [31, -14], [16, -20], [0, -21]]), 20, 22, 39)), M.hat);
      const f = R.yaw * 12;
      // the brim folded up in front and at the sides
      const m = put(g.mask(smooth([[...C(-58, 13), 1], [...C(-37, -3)], [...C(-20 + f, -18)], [...C(f, -24)], [...C(20 + f, -18)], [...C(37, -3)], [...C(58, 13), 1], [...C(34, 21)], [...C(f, 27)], [...C(-34, 21)]] as unknown as Pt[])), M.hat, { cast: 2.4 });
      const edge = x.S([[-56, 12.4], [-36, -1], [-20 + f, -15.4], [f, -21], [20 + f, -15.4], [36, -1], [56, 12.4]]);
      g.recolour(g.stroke(edge, 2.6 * k).and(m), M.hat, M.metal);
      x.lit(m, C(-14 + f, -12), C(-34, 8), 2.6);
      if (R.rear) return;
      plume(g, C(away * 26 + f, 12), C(away * 58, -26), 7 * away, 5.6 * k, M.trim);
      const q = C(away * 25 + f, 11);
      g.paint(g.mask(oval(q[0], q[1], 3.8 * k, 3.8 * k)), M.accent);
      g.paint(g.mask(oval(q[0], q[1], 1.6 * k, 1.6 * k)), M.metal, { line: false });
    },
  },

  // that cover the head
  turban: {
    fit: [18, 36],
    make(x) {
      const { g, k, C, S, put, crown, R, yaw } = x;
      const f = R.rear ? 0 : 40 * Math.sin((yaw * Math.PI) / 180);
      const t = put(g.mask(crown(both([[42, 26], [46, 10], [41, -7], [25, -18.6], [0, -22.6]]), 24, 40, 40.6)), M.hat, { cast: 1.8 });
      // wound from both sides to the middle, each turn over the last
      for (let i = 3; i >= 0; i--) for (const s of i % 2 ? [1, -1] : [-1, 1]) {
        const m = g.stroke(S([[s * 47, 30 - i * 11], [s * 28 + f * 0.4, 21 - i * 11.6], [f - s * 5, 9 - i * 9.4]]), [11.6 * k * 1.7, 11 * k * 1.7, 7 * k * 1.7]).and(t);
        g.cast(m, 0.3, 1, [M.hat]);
        g.paint(m, M.hat, { lineTone: DEEP });
        g.shade(g.away(m, 0.6, 2 * k), M.hat, SHADE);
        g.shade(g.stroke(S([[s * 42, 24 - i * 11], [s * 26 + f * 0.4, 16.4 - i * 11.6], [f + s * 6, 8 - i * 9.4]]), [0.5, 1.4, 0.5]).and(m), M.hat, s < 0 ? LIGHT : BASE);
      }
      g.shade(g.away(t, 9 * k, 1), M.hat, SHADE);
      // the end tucked in on top
      const q = C(f * 0.4, -21);
      if (g.S > 1) g.shade(g.stroke([[q[0] - 9 * k, q[1] + 2], [q[0], q[1]], [q[0] + 9 * k, q[1] + 2]], 0.9).and(t), M.hat, DEEP);
    },
  },
  hijab: {
    fit: [7, 60],
    covers: true,
    back(x) {
      // (the inside of it, behind the face)
      x.g.paint(x.g.mask(oval(...(x.C(x.R.yaw * 3, 58) as [number, number]), 40 * x.k, 46 * x.k)), M.hat, { tone: DEEP });
    },
    make(x) {
      const { g, R, C, put, k, away } = x;
      const [n, m, y] = [R.neckW, R.m, R.yaw];
      const c = R.turn * 3.4;
      // over the shoulders and the chest
      const low = R.rear ? m.armpit + 4 : m.chest - 2;
      const drape = put(g.mask(smooth(pts([R.T(-n - 6, m.neck - 14), R.T(-n - 15, m.neck + 5), R.T(-n - 17 + c * 0.4, m.armpit - 6), R.T(c - 9, low - 3), R.T(c + 5, low), R.T(n + 14 + c * 0.4, m.armpit - 4), R.T(n + 15, m.neck + 5), R.T(n + 6, m.neck - 14)]))).minus(R.rear ? new Mask(g.w, g.h) : g.mask(x.F.outline)), M.hat, { cast: 1.6 });
      for (const [a, b, d, e] of [[-n - 10, 2, 4, -14], [-n - 2, -2, 14, -8], [n + 9, 0, -10, -22]] as const) fold(g, drape, M.hat, R.T(a, m.neck + b), R.T(c + d, low + e), 5, 3);
      // round the head and under the chin
      const outer = smooth(pts([C(14 + y * 8, 113), C(34, 92), C(42.6, 62), C(42, 26), C(29, -6), C(0, -14), C(-29, -6), C(-42, 26), C(-42.6, 62), C(-34, 92), C(-14 + y * 8, 113)]));
      const hole = smooth(pts([C(y * 9, 100), C(-17 + y * 8, 94), C(-29.6 + y * 4, 76), C(-33 + y * 2, 50), C(-26 + y * 2, 28), C(-11 + y * 3, 17.6), C(11 + y * 3, 17.6), C(26 + y * 1, 28), C(33 + y, 50), C(29.6 + y * 4, 76), C(17 + y * 8, 94)]));
      const head = put(g.mask(outer).minus(R.rear ? new Mask(g.w, g.h) : g.mask(hole)), M.hat, { cast: 1.8 });
      x.lit(head, C(-16, -6), C(-34, 16), 2.8);
      if (R.rear) {
        for (const s of [-1, 1]) { fold(g, head, M.hat, C(s * 30, 0), C(s * 12, 96), s * -5, 4 * k); fold(g, head, M.hat, C(s * 38, 40), C(s * 22, 100), s * -3, 3 * k); }
        return;
      }
      // the band worn under it shows at the forehead
      const band = g.stroke(smooth(pts([C(-29 + y * 2, 32), C(-13 + y * 3, 19), C(y * 3, 17.6), C(13 + y * 3, 19), C(29 + y, 32)]), false), 3.4 * k * 1.4).and(g.mask(hole));
      g.paint(band, M.accent, { line: false, tone: SHADE });
      for (const s of [-1, 1]) {
        fold(g, head, M.hat, C(s * 30, 6), C(s * 38, 60), s * -3, 3 * k);
        fold(g, head, M.hat, C(s * 39, 48), C(s * 20 + y * 6, 104), s * -4, 3.4 * k);
      }
      const q = C(away * 33, 88);
      g.paint(g.mask(oval(q[0], q[1], 1.5, 1.5)), M.jewel, { lineTone: DEEP });
    },
  },
  flyingcap: {
    fit: [18, 44],
    make(x) {
      const { g, k, C, S, put, crown, belt, line, lit, R, round, yaw } = x;
      earFlaps(x, 82, (m, s, tip) => {
        put(m, M.leather, { cast: 1.4 });
        g.recolour(g.rim(m, Math.max(1, Math.round(1.6 * g.S))).minus(g.rim(m)), M.leather, M.fur);
        g.paint(g.stroke([tip, [tip[0] - s * 1, tip[1] + 12 * k]], 2.2 * k), M.leather, { lineTone: DEEP });
        const q = C(s * 38, 56);
        g.paint(g.mask(oval(q[0], q[1], 1.4, 1.4)).and(m), M.metal, { line: false });
      });
      const m = put(g.mask(crown(both([[42, 20], [37, -3], [19, -12.6], [0, -14.4]]), 25, 38, 41.4)), M.leather);
      for (const d of [-16, 16]) line(S([[41 * Math.sin((clamp(yaw + d * 1.6, -88, 88) * Math.PI) / 180), 30], [d, -2], [d * 0.6, -13]]), 0.8, m, M.leather);
      lit(m, C(-19, -5), C(-31, 9), 2.8, M.leather);
      put(g.mask(belt([12, 26, 41.6], [18, 32, 41.8])), M.ink, { lineTone: DEEP });
      if (R.rear) return;
      for (const s of [-1, 1]) {
        const a = clamp(yaw + s * 22, -84, 84);
        const c = round(14, 27, 42, a, a + 0.01, 1)[0];
        const w = 13 * k * (s * R.yaw > 0.2 ? 0.78 : 1);
        const rim = g.mask(oval(c[0], c[1], w, 11 * k));
        g.cast(rim, 0.6, 1.8, [...x.ON, M.leather]);
        g.paint(rim, M.metal);
        const glass = g.mask(oval(c[0], c[1], w * 0.72, 7.8 * k));
        g.paint(glass, M.hat, { lineTone: LINE });
        g.shade(g.stroke([[c[0] - w * 0.5, c[1] + 1.6], [c[0] - w * 0.05, c[1] - 3.4]], [0.5, 2, 0.5]).and(glass), M.hat, SHINE);
      }
    },
  },
  helm: {
    fit: [18, 44],
    tall: true,
    make(x) {
      const { g, k, C, S, put, belt, round, yaw, R } = x;
      // a crest from front to back
      const f = 26 * Math.sin((yaw * Math.PI) / 180);
      x.furry(g.mask(smooth(pts([C(f * 1.1 - 6, 2), C(f - 10 - Math.abs(f) * 0.6, -22), C(-f * 0.3 - 9, -42), C(-f * 0.3 + 9, -42), C(f + 10 + Math.abs(f) * 0.5, -22), C(f * 1.1 + 6, 2)]))), C(0, 10), M.hat, { tuft: 2.4 });
      earFlaps(x, 80, (m) => { put(m, M.metal, { cast: 1.2 }); });
      const m = shell(x, [[42.6, 20], [39, 4], [31, -7.4], [18, -15], [0, -17.6]], 25, 36, 42, M.metal);
      x.furry(g.mask(smooth(pts([C(f * 1.1 - 4, 1), C(f * 0.5 - 5, -16), C(f * 0.5 + 5, -16), C(f * 1.1 + 4, 1)]))), C(f, 8), M.hat, { tuft: 1.6 });
      put(g.mask(belt([19, 30, 42.4], [28, 39, 42.6])), M.metal, { lineTone: LINE });
      around(x, 23.5, 34.5, 42.4, 24, (q) => g.paint(g.mask(oval(q[0], q[1], 1.1, 1.1)), M.metal, { line: false, tone: DEEP }));
      if (R.rear) return;
      const q = round(27, 38, 42.4, yaw, yaw + 0.01, 1)[0];
      const [a, b] = [x.F.at(-3.4, 63), x.F.at(3.4, 63)];
      const bar = g.mask([[q[0] - 4.4 * k, q[1] - 1], [q[0] + 4.4 * k, q[1] - 1], b, [(a[0] + b[0]) / 2, b[1] + 3 * k], a]);
      g.cast(bar, 0.8, 1.2);
      put(bar, M.metal, { shade: 2 });
      void [m, S];
    },
  },

  // for a party
  partyhat: {
    tall: true,
    make(x) {
      const { g, k, onHair, away, C } = x;
      chinStrap(x, 0.35, M.ink, 36);
      const foot = onHair(away * 8, -5, 9);
      const [w, h, lean] = [20 * k * 1.1, 52 * k, away * 9 * k];
      const at = (u: number, v: number): P => [foot[0] + u * w * (1 - v) + lean * v, foot[1] - v * h + (1 - u * u) * 4 * k * (1 - v)];
      const edge = [-1, -0.5, 0, 0.5, 1].map((u) => at(u, 0));
      const m = g.mask([...edge, at(0, 1)]);
      g.cast(m, 0.6, 1.6);
      g.paint(m, M.hat);
      for (const [a, b] of [[0.12, 0.26], [0.42, 0.56], [0.72, 0.86]] as const) g.recolour(g.mask([...[-1, -0.5, 0, 0.5, 1].map((u) => at(u * 1.2, a + u * 0.06)), ...[1, 0.5, 0, -0.5, -1].map((u) => at(u * 1.2, b + u * 0.06))]).and(m), M.hat, M.accent);
      g.shade(g.away(m, 7 * k, 0), M.hat, SHADE);
      g.shade(g.away(m, 7 * k, 0), M.accent, SHADE);
      const top = at(0, 1);
      x.furry(g.mask(oval(top[0], top[1], 7 * k, 6.6 * k)), top, M.trim, { tuft: 1.6 });
      void C;
    },
  },
  mortarboard: {
    fit: [17, 25],
    tall: true,
    make(x) {
      const { g, k, C, put, crown, away, R } = x;
      put(g.mask(crown(both([[39.6, 6], [38, -10], [28, -15], [0, -16]]), 23, 26, 40)), M.hat);
      const f = R.yaw * 8;
      const corners: P[] = [C(-55 + f, -15), C(-4 - f, -26), C(55 + f, -15), C(4 + f, -1)];
      const edge = g.mask([corners[0], corners[3], corners[2], C(55 + f, -12), C(4 + f, 2.4), C(-55 + f, -12)]);
      g.cast(edge, 0.6, 2.4);
      g.paint(edge, M.hat, { tone: SHADE });
      const top = g.mask(corners);
      g.paint(top, M.hat, { tone: LIGHT });
      g.shade(g.away(top, 9 * k, 0), M.hat, BASE);
      // a tassel over one side
      const mid = C(0, -14.4);
      const side = C(away * 39 + f, -8.6);
      g.paint(g.stroke([mid, side, [side[0] + away * 1, side[1] + 20 * k]], 1.6 * k), M.accent, { lineTone: DEEP });
      const t: P = [side[0] + away * 1, side[1] + 20 * k];
      const m = g.mask(smooth(pts([t, [t[0] + 3.4 * k, t[1] + 5 * k], [t[0] + 4 * k, t[1] + 17 * k], [t[0] - 4 * k, t[1] + 17 * k], [t[0] - 3.4 * k, t[1] + 5 * k]])));
      g.cast(m, 0.6, 1);
      g.paint(m, M.accent);
      for (const u of [-1.4, 1.2]) g.shade(g.stroke([[t[0] + u * k, t[1] + 6 * k], [t[0] + u * 1.4 * k, t[1] + 16 * k]], 0.6).and(m), M.accent, DEEP);
      g.paint(g.mask(oval(mid[0], mid[1], 2, 1.4)), M.accent);
    },
  },
  bunnyears: {
    tall: true,
    make(x) {
      const { g, k, onHair, over, put } = x;
      put(over(4.6), M.hat, { shade: 4 });
      for (const s of [-1, 1]) {
        const foot = onHair(s * 24, -1, 6);
        const bent = s === best(x.R);
        const at = (u: number, v: number): P => [foot[0] + s * (v * 7 + u * 8.4) * k * 1.2, foot[1] - v * 44 * k];
        const ear = g.mask(smooth(pts([at(-0.6, 0), at(-0.96, 0.4), at(-0.8, 0.76), at(0, bent ? 0.84 : 1.04), at(0.8, 0.76), at(0.96, 0.4), at(0.6, 0)])));
        put(ear, M.hat, { cast: 0.8, shade: 3 });
        const inside = g.mask(smooth(pts([at(-0.24, 0.08), at(-0.5, 0.42), at(-0.36, 0.72), at(0, bent ? 0.78 : 0.92), at(0.4, 0.72), at(0.5, 0.42), at(0.24, 0.08)]))).and(ear);
        g.paint(inside, M.petal, { line: false, tone: SHADE });
        g.shade(g.stroke([at(0.1, 0.12), at(0.16, 0.5), at(0.06, 0.8)], [0.5, 1.8, 0.5]).and(inside), M.petal, BASE);
        if (bent) {
          // its tip flops over
          const tip = g.mask(smooth(pts([at(-0.86, 0.72), at(-0.5, 0.86), at(0.5, 0.88), at(1.5, 0.74), at(2.1, 0.5), at(1.7, 0.42), at(1, 0.58), at(0, 0.68)])));
          put(tip, M.hat, { cast: 1, shade: 3 });
        }
      }
    },
  },
  laurel: {
    make(x) {
      const { g, k, round, halfAt, leaf, yaw, R } = x;
      const r = halfAt(25) - 0.6;
      const run = round(12, 27, r, -88, 88, 22);
      g.paint(g.stroke(run, 1.2), M.metal, { line: false, tone: SHADE });
      // leaves from the back round to a gap at the front
      const n = run.length;
      const mid = R.rear ? -1 : clamp(Math.round(((yaw + 88) / 176) * (n - 1)), 0, n - 1);
      run.forEach((q, i) => {
        if (i === mid || i % 1) return;
        const d = i < mid || mid < 0 ? 1 : -1;
        const a = d > 0 ? 0 : Math.PI;
        const slope = Math.atan2(run[Math.min(n - 1, i + 1)][1] - run[Math.max(0, i - 1)][1], run[Math.min(n - 1, i + 1)][0] - run[Math.max(0, i - 1)][0]);
        for (const e of i % 2 ? [-0.62] : [0.62]) leaf(q, a + slope + e * d, 8.6 * k * 1.5, M.metal);
      });
    },
  },
  jewelband: {
    make(x) {
      const { g, k, belt, put, away, C } = x;
      const m = put(g.mask(belt([17, 33, 40], [25, 41, 40.2])), M.hat, { cast: 0.8 });
      around(x, 21, 37, 40.2, 11, (q, w) => { g.paint(g.mask(oval(q[0], q[1], 1.5 * w * k * 1.6, 1.5 * k * 1.6)).and(m), M.jewel, { line: false, tone: LIGHT }); });
      for (const [dx, dy, b] of [[52, -28, 8], [44, -36, 5]] as const) plume(g, C(away * 34, 25), C(away * dx, dy), b * away, 5 * k, M.trim);
      const q = C(away * 33, 26);
      const gem = g.mask(oval(q[0], q[1], 5 * k, 5.6 * k));
      g.paint(gem, M.metal);
      g.paint(g.mask(oval(q[0], q[1], 3 * k, 3.6 * k)), M.accent, { lineTone: DEEP });
    },
  },
  pillbox: {
    make(x) {
      const { g, k, onHair, away, C, R } = x;
      const f = onHair(away * 12, -3, 10);
      const at = (u: number, v: number): P => [f[0] + (u * 25 + away * v * 0.4) * k, f[1] - v * k + u * away * 3 * k];
      const side = g.mask(smooth([[...at(-1, -4), 1], [...at(0, -8)], [...at(1, -4), 1], [...at(1, 11), 1], [...at(0, 8)], [...at(-1, 11), 1]] as unknown as Pt[]));
      g.cast(side, 0.6, 2);
      g.paint(side, M.hat);
      g.shade(g.away(side, 7 * k, 0), M.hat, SHADE);
      const top = g.mask(oval(...at(0, 11), 25 * k, 5 * k, away * 0.1));
      g.paint(top, M.hat, { tone: LIGHT, lineTone: DEEP });
      g.recolour(g.stroke([at(-1, -2), at(0, -5.4), at(1, -2)], 2 * k).and(side), M.hat, M.accent);
      const q = at(away * 0.74, 2);
      g.paint(g.mask(oval(q[0], q[1], 3 * k, 3 * k)), M.jewel, { lineTone: DEEP });
      if (R.rear) return;
      // a scrap of net over the forehead
      const net = g.mask(smooth(pts([C(-26 + R.yaw * 4, 10), C(-31 + R.yaw * 3, 34), C(-14 + R.yaw * 6, 47), C(14 + R.yaw * 6, 47), C(31 + R.yaw * 2, 34), C(26 + R.yaw * 4, 10)]))).minus(side);
      const step = Math.max(4, Math.round(5.4 * k * g.S));
      net.where((a, b) => (a + b) % step === 0 || (a - b + 4000) % step === 0).each((_a, _b, i) => { if (g.mat[i] === M.skin || g.mat[i] === M.hair || g.mat[i] === M.brow) { g.mat[i] = M.ink; g.tone[i] = BASE; g.tex[i] = 0; } });
    },
  },
  fascinator: {
    make(x) {
      const { g, k, onHair } = x;
      const s = best(x.R);
      const q = onHair(s * 36, 0.6, 10);
      const at = (a: number, r: number): P => [q[0] + Math.cos(a) * r * k, q[1] + Math.sin(a) * r * k * 0.7];
      // loops of ribbon, feathers, and a small disc they're sewn to
      for (const [a, len, b, mat] of [[-2.86, 44, 9, M.accent], [-2.46, 50, 10, M.trim], [-2.02, 46, 9, M.accent]] as const) plume(g, [q[0], q[1]], [q[0] + Math.cos(s < 0 ? a : Math.PI - a) * len * k, q[1] + Math.sin(a) * len * k], b * s * -1, 5 * k, mat);
      const disc = g.mask(oval(q[0], q[1], 17 * k, 7.4 * k, s * 0.55));
      g.cast(disc, 0.6, 1.8);
      g.paint(disc, M.hat);
      g.shade(g.away(disc, 5 * k, 1), M.hat, SHADE);
      for (let i = 0; i < 5; i++) {
        const p = at(-2.6 + i * 0.55, 9);
        const loop = g.mask(oval(p[0], p[1], 6 * k, 3.4 * k, -2.6 + i * 0.55));
        g.paint(loop, M.accent);
        g.shade(g.away(loop, 1.4, 1), M.accent, SHADE);
      }
      g.paint(g.mask(oval(q[0], q[1], 3 * k, 3 * k)), M.jewel, { lineTone: DEEP });
    },
  },

  // bands, clips and ties
  silkband: {
    make(x) {
      const { g, k, over, put, onHair, bowAt } = x;
      const m = put(over(17), M.hat, { cast: 0.8, shade: 5 });
      pattern2(g, m, M.hat);
      for (const [a, b] of [[-50, -8], [48, 6]] as const) fold(g, m, M.hat, onHair(a, -2, 6), onHair(b, -4, 6), 2, 3 * k);
      const s = best(x.R);
      const q = onHair(s * 74, 0, 6);
      bowAt(q, 13 * k, M.hat, 2.6, s * 0.7);
    },
  },
  padband: {
    make(x) {
      const { g, k, onHair, S, C } = x;
      const top: P[] = [];
      const low: P[] = [];
      for (let a = -88; a <= 88; a += 11) {
        const c = Math.cos((a * Math.PI) / 180);
        top.push(onHair(a, 1 + 8 * c, 6));
        const q = onHair(a * 0.98, 0.4 - 6 * c - 1.6, 6);
        low.push([q[0] + x.R.yaw * 4 * c * k, q[1]]);
      }
      const m = g.mask([...smooth(pts(top), false), ...smooth(pts(low.reverse()), false)]);
      g.cast(m, 0.6, 1.6);
      g.paint(m, M.hat);
      g.shade(g.away(m, 4 * k, 3 * k), M.hat, SHADE);
      g.shade(g.stroke([-54, -36, -18, 0].map((a) => onHair(a, 5, 6)), [0.5, 2.6, 0.5]).and(m), M.hat, LIGHT);
      for (let a = -66; a <= 66; a += 12) {
        const c = Math.cos((a * Math.PI) / 180);
        const q = onHair(a, (Math.round(a / 12) % 2 ? 3.6 : -1.4) * c, 6);
        g.paint(g.mask(oval(q[0], q[1], 1.5, 1.5)).and(m), M.jewel, { line: g.S > 1.7, lineTone: DEEP });
      }
      void [S, C];
    },
  },
  goldbands: {
    make(x) {
      const { g, k, onHair, over } = x;
      // three thin bands, one behind another
      for (const off of [0, 12, 24]) {
        const run = [-90, -72, -54, -36, -18, 0, 18, 36, 54, 72, 90].map((a): P => { const c = Math.cos((a * Math.PI) / 180); const q = onHair(a, 0.6, 6); return [q[0] + x.R.yaw * off * 0.3 * c * k, q[1] + off * c * k]; });
        const m = g.stroke(smooth(pts(run), false), 2.6 * k);
        g.cast(m, 0.2, 0.9, [M.hair, M.tips, M.mid]);
        g.paint(m, M.metal, { line: false, tone: BASE });
        g.shade(m.where((x, y) => !m.d[(y + 1) * g.w + x]), M.metal, SHADE);
        g.shade(g.stroke(smooth(pts(run.slice(2, 5)), false), 1).and(m), M.metal, SHINE);
      }
      void over;
    },
  },
  pearlclips: {
    make(x) {
      const { g, k, C } = x;
      const s = best(x.R);
      for (const list of [[[15, 8], [31, 19]], [[19, 16], [34, 28]]] as readonly Spots[]) {
        const [a, b] = list.map(([u, v]) => C(s * u, v));
        g.paint(g.stroke([a, b], 3.2 * k), M.metal, { lineTone: DEEP });
        for (let i = 0; i < 5; i++) {
          const q = lerp2(a, b, i / 4);
          g.paint(g.mask(oval(q[0], q[1], (i % 2 ? 2.4 : 3.2) * k, (i % 2 ? 2.4 : 3.2) * k)), M.jewel, { lineTone: DEEP });
        }
      }
    },
  },
  clawclip: {
    make(x) {
      const { g, k, onHair, tieAt } = x;
      const s = best(x.R);
      const q = tieAt[0] ?? onHair(s * 44, -2, 12);
      const a = tieAt[0] ? 0 : s * 0.7;
      const at = (u: number, v: number): P => [q[0] + (u * Math.cos(a) - v * Math.sin(a)) * k, q[1] + (u * Math.sin(a) + v * Math.cos(a)) * k];
      // two jaws with teeth that close on the hair
      const teeth: Pt[] = [];
      for (let i = 0; i <= 6; i++) { const u = lerp(-18, 18, i / 6); teeth.push([...at(u, 11 - Math.abs(u) * 0.16), 1] as unknown as Pt); if (i < 6) teeth.push([...at(u + 3, 3), 1] as unknown as Pt); }
      const m = g.mask([...smooth(pts([at(-18, 8), at(-20, -2), at(-11, -8), at(0, -9.6), at(11, -8), at(20, -2), at(18, 8)]), false), ...teeth.reverse().map(([u, v]) => [u, v] as P)]);
      g.cast(m, 0.6, 1.6);
      g.paint(m, M.hat);
      g.shade(g.away(m, 4 * k, 0), M.hat, SHADE);
      g.shade(g.stroke([at(-13, -3), at(-4, -6), at(6, -6)], [0.5, 1.6, 0.5]).and(m), M.hat, SHINE);
      g.paint(g.stroke([at(-5, -9), at(0, -12), at(5, -9)], 3 * k), M.hat, { lineTone: DEEP });
    },
  },
  scrunchie: {
    make(x) {
      const { g, k, onHair, tieAt } = x;
      const s = best(x.R);
      for (const q of tieAt.length ? tieAt : [onHair(s * 30, 1, 12)]) {
        if (!tieAt.length) {
          // a small knot of hair for it to hold
          const knot = g.mask(oval(q[0] + s * 4 * k, q[1] - 8 * k, 11.6 * k, 10.4 * k));
          x.put(knot, M.hair, { shade: 3 });
          g.shade(g.stroke([[q[0] - 3 * k + s * 4 * k, q[1] - 14 * k], [q[0] + 4 * k + s * 4 * k, q[1] - 15 * k]], [0.5, 1.8, 0.5]).and(knot), M.hair, LIGHT);
        }
        const n = 9;
        const [rx, ry] = [11 * k, 6.4 * k];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + 0.3;
          const m = g.mask(oval(q[0] + Math.cos(a) * rx, q[1] + Math.sin(a) * ry, 6.2 * k, 4.6 * k, a));
          g.cast(m, 0.2, 0.6, [M.hair, M.hat]);
          g.paint(m, M.hat, { lineTone: DEEP });
          g.shade(g.away(m, 1.4 * k, 1.2 * k), M.hat, SHADE);
        }
        if (tieAt.length) g.paint(g.mask(oval(q[0], q[1], rx * 0.62, ry * 0.5)), M.hair, { lineTone: DEEP, tone: SHADE });
      }
    },
  },
  butterflyclips: {
    make(x) {
      const { g, k, C } = x;
      const s = best(x.R);
      for (const [u, v, r, a, mat] of [[s * 16, 5, 8.6, s * -0.3, M.hat], [s * 31, 21, 9.6, s * -0.7, M.accent], [-s * 27, 13, 8.6, s * 0.6, M.hat]] as const) butterfly(g, C(u, v), r * k * 1.15, a, mat);
    },
  },
};

const lerp2 = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];


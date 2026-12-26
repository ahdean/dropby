/**
 * What hats are made with: places round the head, and the pieces and finishes
 * they share (crowns, brims, knitting, fur, straw, flowers, bows). Used by
 * hats.ts and hats-more.ts.
 */
import { DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp, oval, smooth, type Art, type Mask, type P, type Pt } from "./canvas";
import { M } from "./body";
import { fur } from "./cloth";
import type { Rig } from "./rig";

/** Places round the head. */
export function frame(R: Rig) {
  const cx = -3.5 * R.yaw;
  const yaw = R.yaw * 34;
  const k = R.headK;
  const lift = R.rear ? 0 : R.pitch * 3;
  const C = (x: number, y: number): P => R.H(cx + x, y);
  /** A line round the front of the head: `yF` in the middle of the forehead, `yS` at the ears, `r` half its width. */
  const round = (yF: number, yS: number, r: number, from = -90, to = 90, n = 12): P[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = lerp(from, to, i / n);
      const c = Math.max(0, Math.cos(((a - yaw) * Math.PI) / 180));
      // (from behind it runs level, or a little lower)
      return C(r * Math.sin((a * Math.PI) / 180), yS + (R.rear ? 3 : yF + lift - yS) * c);
    });
  /** The same, its two ends (where it goes out of sight round the sides) curved up or down, so that nothing ends in a point. */
  const eased = (row: P[], by: number) => {
    const n = row.length - 1;
    return row.map(([x, y], i): P => [x, y + by * Math.max(0, 1 - Math.min(i, n - i) / (n * 0.16)) ** 2]);
  };
  /** A crown: points from right to left over the top, closed along the band. */
  const crown = (over: readonly Pt[], yF: number, yS: number, r: number): P[] => [...smooth([[...C(r, yS), 1] as unknown as Pt, ...over.map(([x, y, q]) => [...C(x, y), q] as unknown as Pt), [...C(-r, yS), 1] as unknown as Pt], false).map(([x, y]): P => [x, Math.min(y, C(0, yS)[1] - 3 * k)]), ...eased(round(yF, yS, r), -3 * k)];
  /** Between two lines round the head. */
  const belt = (y0: readonly [number, number, number], y1: readonly [number, number, number]): P[] => {
    const [top, low] = [round(...y0), round(...y1)];
    const thick = low[0][1] - top[0][1];
    return [...eased(top, thick * 0.14), ...eased(low, -Math.min(thick * 0.42, 5 * k)).reverse()];
  };
  /** A flat brim all the way round, seen a little from above, its sides curled by `curl`. */
  const brim = (r: number, y: number, tip: number, curl = 0, wave = 0): P[] =>
    Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const s = Math.sin(a);
      return C(r * s, y + r * Math.cos(a) * tip - curl * s * s + (wave ? Math.sin(a * 5 + 1) * wave : 0) + lift);
    });
  /** A peak that sticks out in front. */
  const peak = (r: number, yF: number, yS: number, reach: number, drop: number, half = 74, back = false): P[] => {
    const inner: P[] = [];
    const outer: P[] = [];
    // (out of sight from behind)
    if (R.rear && !back) return Array.from({ length: 34 }, () => C(0, yS));
    for (let i = 0; i <= 16; i++) {
      const rel = lerp(-half, half, i / 16);
      const a = ((rel + yaw) * Math.PI) / 180;
      const c = Math.cos((rel * Math.PI) / 180);
      const y = yS + (yF + lift - yS) * c;
      // it sticks straight out the way the face points, a little wider than the head
      const e = Math.sin((i / 16) * Math.PI) ** 0.66;
      const out = (yaw * Math.PI) / 180;
      inner.push(C(r * Math.sin(a), y));
      outer.push(C((r + 1.6 * e) * Math.sin(a) + reach * e * Math.sin(out), y + reach * e * Math.cos(out) * drop * 1.12 + e * 1.5));
    }
    return [...inner, ...outer.reverse()];
  };
  return { C, round, crown, belt, brim, peak, k, cx, yaw, lift };
}

/** Everything a hat is drawn with, on this board and this head. */
export function hatKit(g: Art, R: Rig) {
  const at = frame(R);
  const { C, k } = at;
  const H = M.hat;
  const ON = [M.skin, M.hair, M.tips, M.mid, M.brow, M.shorn, M.blush] as const;
  const put = (m: Mask, mat: number, o: { cast?: number; shade?: number; tone?: number; lineTone?: number } = {}) => {
    if (o.cast) g.cast(m, 0.8 * k, o.cast * k * 2, ON);
    g.paint(m, mat, { tone: o.tone, lineTone: o.lineTone });
    g.shade(g.away(m, (o.shade ?? 9) * k, 1.5 * k), mat, SHADE);
    return m;
  };
  /** A patch of light that follows the curve of the crown from `a` to `b`, with a small one after it. */
  const lit = (m: Mask, a: P, b: P, w: number, mat: number = H, tone = LIGHT) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n: P = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
    const out = (n[0] < 0 ? 1 : -1) * len * 0.16;
    const on = (t: number): P => { const u = 4 * t * (1 - t) * out; return [lerp(a[0], b[0], t) + n[0] * u, lerp(a[1], b[1], t) + n[1] * u]; };
    const inner = m.minus(g.rim(m, 2));
    g.shade(g.stroke(Array.from({ length: 9 }, (_, i) => on(-0.1 + i * 0.1)), [0.3, w * k * 1.9, w * k * 2.2, 0.4]).and(inner), mat, tone);
    g.shade(g.stroke([on(0.84), on(0.94), on(1.04)], [0.4, w * k * 1.3, 0.3]).and(inner), mat, tone);
  };
  const furry = (m: Mask, c: P, mat: number, o: { tuft?: number; seed?: number; cast?: number } = {}) => fur(g, m, c, mat, (o.tuft ?? 2.6) * k * 2, { ...o, on: ON });
  const line = (pts: readonly P[], w: number, m: Mask, mat: number = H, tone = DEEP) => g.shade(g.stroke(pts, w * k * 2).and(m), mat, tone);
  // --- how far the hair stands off the skull, all the way round over the top, so that bands, bows and flowers lie on it
  const HAIRY = new Set<number>([M.hair, M.tips, M.mid, M.shorn, M.skin, M.brow, M.blush]);
  const there = (q: P) => HAIRY.has(g.mat[Math.round((q[1] - g.dy(0)) / (g.dy(1) - g.dy(0))) * g.w + Math.round((q[0] - g.dx(0)) / (g.dx(1) - g.dx(0)))]);
  /** The skull's outline: 0 at the top, ±90 at the sides. `out` is how far off it. */
  const skull = (a: number, out: number): P => {
    const t = (clamp(a, -90, 90) * Math.PI) / 180;
    const down = Math.max(0, Math.abs(a) - 90) * 0.7;
    return C((37 + out) * Math.sin(t), 34 - (36 + out) * Math.cos(t) + down);
  };
  let lifts: number[] | null = null;
  const STEP = 9;
  /** How far the hair is off the skull at an angle: no more than `most`, where a band would press it down. */
  const hairAt = (a: number, most = 7): number => {
    lifts ??= ((): number[] => {
      const raw = Array.from({ length: 21 }, (_, i) => {
        let far = 0;
        for (let d = 0; d <= 13; d += 0.5) if (there(skull((i - 10) * STEP, d))) far = d;
        return far;
      });
      // (a tuft doesn't lift a band)
      const mid = raw.map((_, i) => [raw[Math.max(0, i - 1)], raw[i], raw[Math.min(20, i + 1)]].sort((x, y) => x - y)[1]);
      return mid.map((_, i) => (mid[Math.max(0, i - 1)] + mid[i] * 2 + mid[Math.min(20, i + 1)]) / 4);
    })();
    const f = clamp(a / STEP + 10, 0, 20);
    const i = Math.min(19, Math.floor(f));
    return Math.min(most, lerp(lifts[i], lifts[i + 1], f - i));
  };
  const onHair = (a: number, off = 0, most = 7): P => skull(a, hairAt(a, most) + off);
  /** Half the width of the hair at a height. */
  const halfAt = (y: number, most = 6) => 37 + Math.max(hairAt(-62 - y * 0.6, most), hairAt(62 + y * 0.6, most));
  /** A band over the top from ear to ear, `w` wide at the top, lying on the hair. */
  const over = (w: number, most = 6, low = 42): Mask => {
    const top: Pt[] = [];
    const under: Pt[] = [];
    for (let a = -90; a <= 90; a += 15) {
      const c = Math.cos((a * Math.PI) / 180);
      top.push([...onHair(a, 0.8, most)] as unknown as Pt);
      const q = onHair(a * 0.99, 0.8 - lerp(3.2, w, c), most);
      under.push([q[0] + R.yaw * 4 * c * k, q[1]] as unknown as Pt);
    }
    const end = (s: number, off: number) => { const q = onHair(s * 90, off, most); const d = C(0, low); const o = C(0, 34); return [q[0] + d[0] - o[0], q[1] + d[1] - o[1]] as unknown as Pt; };
    // (it goes in under the hair at the sides, never past it)
    const y0 = C(0, 26)[1];
    return g.mask([...smooth([end(-1, 0.4), ...top, end(1, 0.4)], false), ...smooth([end(1, -2.4), ...under.reverse(), end(-1, -2.4)], false)]).where((x, y) => g.dy(y) < y0 || HAIRY.has(g.mat[y * g.w + x]));
  };
  const S = (list: readonly (readonly [number, number])[]) => smooth(list.map(([x, y]) => [...C(x, y)] as unknown as Pt), false);
  const weave = (m: Mask) =>
    g.texture(m, H, (_x, _y, px, py) => {
      const a = (px >> 1) + (py >> 1);
      return a % 2 ? -26 : hash(px >> 1, py >> 1) > 0.8 ? 40 : 6;
    });
  const knit = (m: Mask, step = 3.4) => g.texture(m, H, (x, y) => {
    const q = (x * Math.cos(R.headRoll) + y * Math.sin(R.headRoll)) / step;
    const f = ((q % 1) + 1) % 1;
    return f < 0.3 ? -70 : ((Math.floor(y / 1.5) + Math.floor(q)) % 2 ? -14 : 0);
  });
  const flower = (at: P, r: number, mat: number, turn = 0) => {
    const petals: P[][] = [];
    for (let i = 0; i < 5; i++) {
      const a = turn + (i / 5) * Math.PI * 2;
      petals.push(oval(at[0] + Math.cos(a) * r * 0.62, at[1] + Math.sin(a) * r * 0.62, r * 0.58, r * 0.44, a));
    }
    const m = g.mask(...petals);
    g.cast(m, 0.6, 1.2);
    g.paint(m, mat);
    for (let i = 0; i < 5; i++) {
      const a = turn + ((i + 0.5) / 5) * Math.PI * 2;
      g.shade(g.stroke([at, [at[0] + Math.cos(a) * r * 0.8, at[1] + Math.sin(a) * r * 0.8]], 0.5).and(m), mat, SHADE);
    }
    g.paint(g.mask(oval(at[0], at[1], r * 0.28, r * 0.28)), M.denimThread, { line: r * g.S > 8, lineTone: DEEP });
  };
  const leaf = (at: P, a: number, len: number, mat: number = M.leaf) => {
    const n: P = [-Math.sin(a), Math.cos(a)];
    const tip: P = [at[0] + Math.cos(a) * len, at[1] + Math.sin(a) * len];
    const mid: P = [(at[0] + tip[0]) / 2, (at[1] + tip[1]) / 2];
    const m = g.mask(smooth([[at[0], at[1], 1], [mid[0] + n[0] * len * 0.26, mid[1] + n[1] * len * 0.26], [tip[0], tip[1], 1], [mid[0] - n[0] * len * 0.26, mid[1] - n[1] * len * 0.26]]));
    g.paint(m, mat);
    g.shade(g.stroke([at, tip], 0.5).and(m), mat, DEEP);
  };
  const bowAt = (at: P, w: number, mat: number, tails: number, roll = 0) => {
    const q = (x: number, y: number): Pt => [at[0] + (x * Math.cos(roll) - y * Math.sin(roll)) * w, at[1] + (x * Math.sin(roll) + y * Math.cos(roll)) * w];
    if (tails) for (const s of [-1, 1]) {
      const t = g.mask(smooth([[...q(s * 0.05, 0), 1], [...q(s * 0.42, tails * 0.5)], [...q(s * 0.62, tails), 1], [...q(s * 0.36, tails * 0.92), 1], [...q(s * 0.18, tails * 1.04), 1], [...q(s * 0.05, tails * 0.45)]] as unknown as Pt[]));
      g.cast(t, 0.6, 1);
      g.paint(t, mat);
      g.shade(g.away(t, 1.4, 0), mat, SHADE);
    }
    for (const s of [-1, 1]) {
      const m = g.mask(smooth([[...q(0, 0), 1], [...q(s * 0.46, -0.5)], [...q(s * 0.94, -0.52)], [...q(s * 1.02, -0.02)], [...q(s * 0.92, 0.46)], [...q(s * 0.44, 0.36)]] as unknown as Pt[]));
      g.cast(m, 0.6, 1.2);
      g.paint(m, mat);
      g.shade(g.away(m, 1.6, 1.8), mat, SHADE);
      for (const y of [-0.16, 0.14]) g.shade(g.stroke([q(s * 0.16, y * 0.4) as unknown as P, q(s * 0.6, y * 1.4) as unknown as P], [1.1, 0.3]).and(m), mat, DEEP);
    }
    const knot = g.mask(smooth([[...q(-0.18, -0.2)], [...q(0.18, -0.2)], [...q(0.2, 0.2)], [...q(-0.2, 0.2)]] as unknown as Pt[]));
    g.paint(knot, mat);
  };
  return { ...at, H, ON, put, lit, furry, line, hairAt, onHair, halfAt, over, S, weave, knit, flower, leaf, bowAt };
}
export type HatKit = ReturnType<typeof hatKit>;

/** Small printed dots with a ring, for bandanas. */
export function pattern2(g: Art, m: Mask, mat: number) {
  m.each((px, py, i) => {
    if (g.mat[i] !== mat || g.tone[i] === LINE) return;
    const x = g.dx(px);
    const y = g.dy(py);
    const row = Math.floor(y / 6);
    const u = ((((x + (row % 2 ? 3.6 : 0)) % 7.2) + 7.2) % 7.2) - 3.6;
    const v = (((y % 6) + 6) % 6) - 3;
    if (u * u + v * v < 1.5) g.mat[i] = M.trim;
  });
}

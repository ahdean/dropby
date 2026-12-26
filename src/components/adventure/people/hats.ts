/**
 * Hats and things in the hair. Each one is thought of as a shape turned
 * round the head: a band at a height round the skull, a crown above it and
 * a brim or a peak that sticks out the way the face points, so hats turn
 * with the head. Heights are head units (0 crown, 100 chin).
 */
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, hash, lerp, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { M } from "./body";
import { fold, fur } from "./clothes";
import type { Face } from "./face";
import type { Rig } from "./rig";

/** Above which height the hair is under the hat (so it isn't drawn), and how far down the hat holds it in at the sides. */
export function hatFit(kind: string): { line: number | null; side: number } {
  const fit: Record<string, readonly [number, number]> = {
    beanie: [27, 40], pom: [27, 40], watchcap: [23, 36], cap: [23, 35], backcap: [23, 35], bucket: [20, 25], sun: [21, 27], straw: [21, 26], floppy: [20, 28], boater: [20, 25],
    fedora: [21, 26], cowboy: [21, 25], cloche: [20, 40], witch: [21, 25], wizard: [21, 25], tophat: [20, 25], captain: [21, 31], chef: [20, 29], hardhat: [22, 29], trapper: [23, 34],
    flatcap: [19, 31], newsboy: [19, 29], beret: [16, 24], bandana: [17, 36], headscarf: [7, 60], conical: [22, 34],
  };
  const [line, side] = fit[kind] ?? [null, 0];
  return { line, side };
}

/** Places round the head. */
function frame(R: Rig) {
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
  /** A crown: points from right to left over the top, closed along the band. */
  const crown = (over: readonly Pt[], yF: number, yS: number, r: number): P[] => [...smooth([[...C(r, yS), 1] as unknown as Pt, ...over.map(([x, y, q]) => [...C(x, y), q] as unknown as Pt), [...C(-r, yS), 1] as unknown as Pt], false), ...round(yF, yS, r)];
  /** Between two lines round the head. */
  const belt = (y0: readonly [number, number, number], y1: readonly [number, number, number]): P[] => [...round(...y0), ...round(...y1).reverse()];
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

const STRAW = new Set(["sun", "straw", "boater", "conical"]);

/** The far side of what goes round the head. */
export function drawHatBack(g: Art, R: Rig, F: Face, kind: string) {
  const { C, brim, k } = frame(R);
  void F;
  if (kind === "floppy" || kind === "sun" || kind === "conical") {
    // the underside of a wide brim, behind the hair
    const m = g.mask(kind === "floppy" ? brim(79, 29, 0.18, -15, 2.6) : kind === "sun" ? brim(78, 28, 0.17, -4) : brim(78, 34, 0.14, -8));
    g.paint(m, M.hat, { tone: DEEP });
  }
  if (kind === "headscarf") {
    const m = g.mask(smooth([[...C(-38, 30)], [...C(-45, 64)], [...C(-40, 102)], [...C(-20, 122)], [...C(20, 122)], [...C(40, 102)], [...C(45, 64)], [...C(38, 30)], [...C(0, 0)]] as unknown as Pt[]));
    g.paint(m, M.hat, { tone: SHADE });
    for (const s of [-1, 1]) fold(g, m, M.hat, C(s * 40, 60), C(s * 14, 116), s * -5, 4 * k, DEEP);
  }
  if (kind === "bandana") {
    const s = -Math.sign(R.yaw || 1);
    for (const [dx, dy] of [[17, 30], [9, 36]] as const) {
      const m = g.mask(smooth([[...C(s * 34, 36), 1], [...C(s * (38 + dx * 0.6), 44)], [...C(s * (36 + dx), 40 + dy), 1], [...C(s * (30 + dx * 0.6), 42 + dy)], [...C(s * 32, 48)]] as unknown as Pt[]));
      g.paint(m, M.hat, { tone: SHADE });
    }
  }
}

export function drawHat(g: Art, R: Rig, F: Face, kind: string, tieAt: readonly P[]) {
  if (kind === "none") return;
  const { C, round, crown, belt, brim, peak, k, yaw, lift } = frame(R);
  const H = M.hat;
  const away = -Math.sign(R.yaw || 1); // the side of the head nearest us, when it's turned
  const ON = [M.skin, M.hair, M.tips, M.mid, M.brow, M.shorn, M.blush, M.mark] as const;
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
  const HAIRY = new Set<number>([M.hair, M.tips, M.mid, M.shorn, M.skin, M.brow, M.blush, M.mark]);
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
  const leaf = (at: P, a: number, len: number) => {
    const n: P = [-Math.sin(a), Math.cos(a)];
    const tip: P = [at[0] + Math.cos(a) * len, at[1] + Math.sin(a) * len];
    const mid: P = [(at[0] + tip[0]) / 2, (at[1] + tip[1]) / 2];
    const m = g.mask(smooth([[at[0], at[1], 1], [mid[0] + n[0] * len * 0.26, mid[1] + n[1] * len * 0.26], [tip[0], tip[1], 1], [mid[0] - n[0] * len * 0.26, mid[1] - n[1] * len * 0.26]]));
    g.paint(m, M.leaf);
    g.shade(g.stroke([at, tip], 0.5).and(m), M.leaf, DEEP);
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

  switch (kind) {
    case "beanie":
    case "pom":
    case "watchcap": {
      const low = kind === "watchcap" ? -5 : 0;
      const yF = 31 + low;
      const yS = 43 + low;
      const back = away * (kind === "beanie" ? 5 : 0);
      if (kind === "pom") {
        const c = C(0, -21);
        furry(g.mask(oval(c[0], c[1], 11.4 * k, 10.8 * k)), c, M.trim, { tuft: 2.2 });
      }
      const m = put(g.mask(crown([[40.6, 26 + low], [37, 7], [24 + back * 0.7, -9], [back, -15.4 - low * 0.5], [-24 + back * 0.7, -9], [-37, 7], [-40.6, 26 + low]], yF - 8, yS - 8, 40.4)), H);
      knit(m);
      for (let i = 0; i < 9; i++) {
        const a = -80 + i * 20;
        const x = 40 * Math.sin((a * Math.PI) / 180);
        line(S([[x, 22 + low], [x * 0.9, 6], [x * 0.46 + back * 0.9, -10]]), 0.7, m, H, i % 2 ? SHADE : DEEP);
      }
      lit(m, C(-24, -1), C(-31, 14 + low), 2.6);
      const cuff = put(g.mask(belt([yF - 14, yS - 13, 41.8], [yF, yS, 42.2])), H, { cast: 1.8 });
      knit(cuff, 2.8);
      g.shade(g.away(cuff, 0, -1.6), H, LIGHT);
      if (kind === "watchcap" && !R.rear) {
        const q = round((yF - 14 + yF) / 2, (yS * 2 - 13) / 2, 42, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask([[q[0] - 2.4, q[1] - 2], [q[0] + 2.4, q[1] - 2], [q[0] + 2.4, q[1] + 2], [q[0] - 2.4, q[1] + 2]]), M.leather, { lineTone: DEEP });
      }
      return;
    }
    case "cap":
    case "backcap": {
      // (from behind, it's the other way round)
      const rear = (kind === "backcap") !== !!R.rear;
      const m = put(g.mask(crown([[40.6, 19], [35.6, 0], [20, -11], [0, -14.2], [-20, -11], [-35.6, 0], [-40.6, 19]], 27, 38, 40.8)), H, { cast: rear ? 1 : 0 });
      // the panels meet at the button
      for (const rel of [-62, 0, 62]) {
        const a = rel + yaw * (rear ? 1 : 1);
        if (Math.abs(a) > 88 || (rear && rel === 0)) continue;
        const x = 40.8 * Math.sin((a * Math.PI) / 180);
        line(S([[x, 34], [x * 0.96, 9], [x * 0.52, -9], [0, -14]]), 0.7, m);
      }
      lit(m, C(-20, -4), C(-29, 10), 2.6);
      g.paint(g.mask(oval(...(C(0, -14) as [number, number]), 2.4, 1.5)), H);
      if (rear) {
        // the gap above the strap, with hair in it
        const gap = g.mask([...round(23.5, 33, 40.8, yaw - 30, yaw + 30), ...round(10, 33, 40.8, yaw - 25, yaw + 25).reverse()]).and(m);
        g.paint(gap, M.hair, { tone: SHADE });
        g.shade(g.stroke(round(14, 33, 40.8, yaw - 20, yaw + 12), [0.5, 1.4, 0.5]).and(gap), M.hair, BASE);
        const strap = g.mask(belt([21.4, 33, 41], [27.4, 38.4, 41]));
        g.paint(strap, H, { lineTone: DEEP });
        const q = round(24.4, 35.4, 41, yaw + 7, yaw + 9, 2)[1];
        g.paint(g.mask([[q[0] - 1.4, q[1] - 1.4], [q[0] + 1.4, q[1] - 1.4], [q[0] + 1.4, q[1] + 1.4], [q[0] - 1.4, q[1] + 1.4]]), M.metal, { line: false });
        return;
      }
      // a stitched badge
      const q = R.rear ? C(39.6 * Math.sin((yaw * Math.PI) / 180), 8) : round(9, 22, 39.6, yaw - 1, yaw + 1, 2)[1];
      const wide = 7 * k * 1.7 * Math.cos((yaw * Math.PI) / 220);
      const high = 3.9 * k * 1.7;
      const badge = g.mask(smooth([[q[0] - wide, q[1] - high * 0.8], [q[0] - wide * 0.8, q[1] - high], [q[0] + wide * 0.8, q[1] - high], [q[0] + wide, q[1] - high * 0.8], [q[0] + wide, q[1] + high * 0.8], [q[0] + wide * 0.8, q[1] + high], [q[0] - wide * 0.8, q[1] + high], [q[0] - wide, q[1] + high * 0.8]]));
      g.paint(badge, M.trim, { lineTone: DEEP });
      // (a leaf on its stalk)
      const leaf = g.mask(smooth([[q[0] - wide * 0.3, q[1] + high * 0.4, 1], [q[0] - wide * 0.2, q[1] - high * 0.34], [q[0] + wide * 0.44, q[1] - high * 0.56, 1], [q[0] + wide * 0.22, q[1] + high * 0.36]]));
      g.paint(leaf.or(g.stroke([[q[0] - wide * 0.52, q[1] + high * 0.62], [q[0] - wide * 0.2, q[1] + high * 0.24]], 0.9)).and(badge.minus(g.rim(badge, 1))), H, { line: false, tone: SHADE });
      const bill = g.mask(peak(40.8, 26.6, 38, 25, 0.6, 74, true));
      g.cast(bill, 0.6, 7 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 8 * k, 0), H, SHADE);
      const bend = peak(40.8, 26.6, 38, 25, 0.6, 74, true).slice(17).reverse();
      for (const t of [0.72, 0.44]) line(bend.map((p, i) => { const a = peak(40.8, 26.6, 38, 25, 0.6, 74, true)[i]; return [lerp(a[0], p[0], t), lerp(a[1], p[1], t)] as P; }).slice(2, -2), 0.6, bill, H, SHADE);
      g.shade(g.stroke(bend.slice(3, 9).map(([x, y]) => [x, y - 2.4] as P), [0.4, 1.8, 0.4]).and(bill), H, LIGHT);
      return;
    }
    case "visor": {
      const b = put(g.mask(belt([14, 28, 40.6], [24, 37, 40.8])), H);
      g.shade(g.stroke(round(16.5, 30, 40.6, -80, 80), 0.6).and(b), H, DEEP);
      const bill = g.mask(peak(40.6, 23, 36, 26, 0.58));
      g.cast(bill, 0.6, 6 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 9 * k, 0), H, SHADE);
      return;
    }
    case "bucket": {
      const top = put(g.mask(crown([[39.6, 12], [36.6, -7], [29, -12.4], [0, -14.2], [-29, -12.4], [-36.6, -7], [-39.6, 12]], 26, 25, 40.4)), H);
      line(S([[-35.6, -6.4], [0, -2.4], [35.6, -6.4]]), 0.7, top);
      lit(top, C(-22, -4), C(-26, 12), 2.4);
      const slope = g.mask([...round(23, 21, 40.6), ...round(41, 38, 53).reverse()]);
      g.cast(slope, 0.6, 5 * k, ON);
      g.paint(slope, H);
      g.shade(g.away(slope, 11 * k, 0), H, SHADE);
      for (const t of [0.3, 0.55, 0.8]) line(round(lerp(23, 41, t), lerp(21, 38, t), lerp(40.6, 53, t), -82, 82), 0.5, slope, H, SHADE);
      return;
    }
    case "cloche": {
      const slope = g.mask([...round(24, 30, 40), ...round(35, 44, 46).reverse()]);
      const top = put(g.mask(crown([[41, 16], [35, -5], [18, -13], [0, -14.6], [-18, -13], [-35, -5], [-41, 16]], 26, 33, 41)), H);
      lit(top, C(-20, -4), C(-31, 12), 3);
      g.cast(slope, 0.6, 5 * k, ON);
      g.paint(slope, H);
      g.shade(g.away(slope, 9 * k, 0), H, SHADE);
      const b = put(g.mask(belt([17, 23, 41.4], [26, 32, 41.4])), M.accent, { lineTone: DEEP });
      void b;
      flower(C(-25 * (R.yaw > 0.1 ? 1 : R.yaw < -0.1 ? -1 : 1), 20), 9.6 * k * 1.1, M.trim, 0.3);
      return;
    }
    case "sun":
    case "straw":
    case "boater":
    case "floppy":
    case "fedora":
    case "cowboy": {
      const spec = {
        sun: { r: 78, y: 28, tip: 0.17, curl: -4, wave: 0, top: [[39, 10], [35, -8], [18, -16.6], [0, -18]] },
        straw: { r: 66, y: 27, tip: 0.17, curl: 1, wave: 0.7, top: [[39, 10], [35, -8], [18, -15.6], [0, -17]] },
        boater: { r: 61, y: 26, tip: 0.17, curl: 0, wave: 0, top: [[39.4, 4], [39, -11, 1], [20, -13], [0, -13.4]] },
        floppy: { r: 79, y: 29, tip: 0.18, curl: -15, wave: 2.6, top: [[39.6, 10], [36, -6], [20, -15], [0, -16.6]] },
        fedora: { r: 59, y: 27, tip: 0.18, curl: 5, wave: 0, top: [[38.4, 8], [33.6, -12], [19, -18.4], [0, -13]] },
        cowboy: { r: 73, y: 27, tip: 0.16, curl: 15, wave: 0, top: [[38, 6], [34, -15], [17, -20], [0, -13.6]] },
      }[kind] as unknown as { r: number; y: number; tip: number; curl: number; wave: number; top: Pt[] };
      const b = g.mask(brim(spec.r, spec.y, spec.tip, spec.curl, spec.wave));
      const front = kind === "floppy" || kind === "sun" ? b.where((_x, y) => g.dy(y) > C(0, 14)[1] - 3) : b;
      const over = front;
      g.cast(over, 0.8, 7 * k, ON);
      g.paint(over, H);
      g.shade(g.away(over, 14 * k, 0), H, SHADE);
      g.shade(g.stroke(brim(spec.r * 0.9, spec.y, spec.tip, spec.curl, spec.wave).slice(28, 40), [0.4, 2.2, 0.4]).and(over), H, LIGHT);
      if (STRAW.has(kind)) weave(over);
      line(brim(spec.r * 0.94, spec.y, spec.tip, spec.curl, spec.wave).slice(0, 13).concat(), 0.5, over, H, DEEP);
      const side = spec.top.map(([x, y, q]) => [-x, y, q] as Pt).reverse();
      const t = put(g.mask(crown([...spec.top, ...side.slice(1)], spec.y + 6, spec.y - 1, 40)), H);
      if (STRAW.has(kind)) weave(t);
      lit(t, C(-19, -9), C(-26, 6), 2.6);
      if (kind === "fedora" || kind === "cowboy") {
        // the pinch in the crown
        const dent = g.mask(smooth([[...C(-17, -18)], [...C(0, -13)], [...C(18, -18)], [...C(9, -5)], [...C(0, -2)], [...C(-9, -5)]] as unknown as Pt[])).and(t);
        g.shade(dent, H, SHADE);
        line(S([[-16, -17.6], [-7, -6.4], [0, -2]]), 0.8, t);
        line(S([[17, -17.6], [8, -6.4]]), 0.8, t);
      }
      if (kind === "floppy") for (const s of [-1, 1]) {
        fold(g, over, H, C(s * 42, 29), C(s * 74, 41), s * 3, 3 * k * 2, SHADE);
        fold(g, over, H, C(s * 25, 35), C(s * 42, 49), s * 3, 2 * k * 2, SHADE);
      }
      const h = kind === "sun" || kind === "floppy" ? 11 : 9;
      const bandMat = kind === "cowboy" ? M.leather : M.accent;
      const ribbon = put(g.mask(belt([spec.y + 6 - h, spec.y - 1 - h, 40], [spec.y + 6, spec.y - 1, 40.4])), bandMat, { lineTone: DEEP });
      void ribbon;
      if (kind === "sun") bowAt(C(26 * away, spec.y - 1), 10 * k * 1.4, M.accent, 1.5);
      if (kind === "cowboy") {
        const q = round(spec.y + 1, spec.y - 6, 40.4, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask(oval(q[0], q[1], 2.6, 2.6)), M.metal);
      }
      if (kind === "fedora") {
        const f = g.mask(smooth([[...C(29 * away, 20), 1], [...C(33 * away, 3)], [...C(41 * away, -13), 1], [...C(40 * away, 3)], [...C(34 * away, 19)]] as unknown as Pt[]));
        g.paint(f, M.trim);
        line([C(31 * away, 19), C(40 * away, -10)], 0.5, f, M.trim, DEEP);
      }
      if (kind === "straw") for (let i = 0; i < 9; i++) {
        const a = hash(i, 8) * 6.28;
        const q = C(spec.r * Math.sin(a), spec.y + spec.r * Math.cos(a) * spec.tip);
        g.paint(g.stroke([q, [q[0] + Math.sin(a) * 2.6, q[1] + 1.4]], 0.7), H, { line: false, tone: SHADE });
      }
      return;
    }
    case "conical": {
      // a traveller's woven hat, tied under the chin
      for (const s of [-1, 1]) g.paint(g.stroke(S([[s * 35, 40], [s * 32, 74], [s * 6 + R.yaw * 11, 101]]), 1), M.accent, { line: false, tone: SHADE });
      const b = brim(78, 34, 0.14, -8);
      const m = g.mask(b, smooth([[...C(-77, 41), 1], [...C(-36, 6)], [...C(0, -19), 1], [...C(36, 6)], [...C(77, 41), 1]] as unknown as Pt[])).where((_x, y) => g.dy(y) < C(0, 60)[1]);
      const low = m.where((x, y) => {
        const q = Math.abs(g.dx(x) - C(0, 30)[0]) / (78 * k);
        return g.dy(y) < C(0, 26 + 16 * q * q + 2)[1];
      });
      g.cast(low, 0.6, 7 * k, ON);
      g.paint(low, H);
      g.shade(g.away(low, 22 * k, 0), H, SHADE);
      for (let i = 0; i < 13; i++) {
        const a = -78 + i * 13;
        const x = 78 * Math.sin((a * Math.PI) / 180);
        line([C(0, -18), C(x, 26 + (Math.abs(x) / 78) ** 2 * 16)], 0.5, low, H, i % 2 ? SHADE : DEEP);
      }
      for (const t of [0.35, 0.68]) line(S(Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return [u * 78 * t, lerp(-18, 28 + u * u * 14, t)] as const; })), 0.5, low, H, SHADE);
      lit(low, C(-8, -10), C(-42, 20), 2.6);
      weave(low);
      return;
    }
    case "tophat":
    case "captain":
    case "hardhat": {
      if (kind === "tophat") {
        const b = g.mask(brim(59, 26, 0.17, 5));
        g.cast(b, 0.8, 7 * k, ON);
        g.paint(b, H);
        g.shade(g.away(b, 12 * k, 0), H, SHADE);
        const t = put(g.mask(crown([[38, -6], [41, -40, 1], [0, -40], [-41, -40, 1], [-38, -6]], 32, 25, 39.6)), H);
        const lid = g.mask(oval(...(C(0, -40.6) as [number, number]), 41 * k, 5.4 * k, R.headRoll));
        g.paint(lid, H, { tone: LIGHT });
        line([C(-26, -33), C(-24, 11)], 2.2, t, H, SHINE);
        line([C(-19, -31), C(-18, 7)], 1, t, H, LIGHT);
        put(g.mask(belt([21, 14, 39.4], [32, 25, 39.8])), M.accent, { lineTone: DEEP });
        return;
      }
      if (kind === "captain") {
        const t = put(g.mask(crown([[40, 15], [48, -3], [39, -14.6], [0, -19.6], [-39, -14.6], [-48, -3], [-40, 15]], 24, 29, 39.4)), M.jewel);
        line(S([[-47, -3], [0, 4], [47, -3]]), 0.8, t, M.jewel);
        lit(t, C(-16, -16), C(-32, -7), 2.4, M.jewel, SHINE);
        put(g.mask(belt([13, 20, 40.6], [27, 34, 40.8])), H);
        if (R.rear) return;
        const bill = g.mask(peak(40.6, 26, 34, 17, 0.6, 62));
        g.cast(bill, 0.6, 5 * k, ON);
        g.paint(bill, M.ink, { tone: SHADE });
        g.shade(g.stroke(peak(40.6, 26, 34, 10, 0.6, 40).slice(17), [0.4, 1.6, 0.4]).and(bill), M.ink, SHINE);
        g.paint(g.stroke(round(25.4, 32.6, 41, yaw - 60, yaw + 60), 1.7), M.metal, { line: g.lw > 1 });
        const q = round(14, 22, 40.6, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask(smooth([[q[0], q[1] - 6, 1], [q[0] + 4.6, q[1] - 1], [q[0], q[1] + 5, 1], [q[0] - 4.6, q[1] - 1]])), M.metal);
        return;
      }
      const t = put(g.mask(crown([[43, 17], [38, -5], [21, -15.4], [0, -17.8], [-21, -15.4], [-38, -5], [-43, 17]], 27, 31, 43)), H);
      const x0 = 42 * Math.sin((yaw * Math.PI) / 180);
      for (const d of [-1, 1]) line(S([[x0 + d * 17, 25], [x0 * 0.8 + d * 15, -1], [d * 9, -15.4]]), 1, t, H, DEEP);
      const ridge = g.mask(smooth([[...C(x0 - 6, 26), 1], [...C(x0 * 0.82 - 5.4, -1)], [...C(-4.4, -19.4), 1], [...C(4.4, -19.4), 1], [...C(x0 * 0.82 + 5.4, -1)], [...C(x0 + 6, 26), 1]] as unknown as Pt[]));
      g.paint(ridge, H, { lineTone: DEEP });
      g.shade(g.away(ridge, 4 * k, 0), H, SHADE);
      g.shade(g.stroke(S([[x0 - 3, 23], [x0 * 0.82 - 2.4, -1], [-1.6, -16.4]]), [0.4, 1.8, 0.4]).and(ridge), H, LIGHT);
      lit(t, C(-24, -7), C(-34, 9), 3, H, SHINE);
      const bill = g.mask(peak(43, 26, 31, 18, 0.56, 84));
      g.cast(bill, 0.6, 5 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 9 * k, 0), H, SHADE);
      return;
    }
    case "witch":
    case "wizard": {
      const lean = away * (kind === "witch" ? 17 : 9);
      const b = g.mask(brim(kind === "witch" ? 77 : 64, 27, 0.17, kind === "witch" ? 3 : 1, 1));
      g.cast(b, 0.8, 7 * k, ON);
      g.paint(b, H);
      g.shade(g.away(b, 14 * k, 0), H, SHADE);
      const tipY = -62;
      const t = put(g.mask([...smooth([[...C(39.6, 25), 1], [...C(32, 0)], [...C(18 + lean * 0.3, -25)], [...C(11 + lean * 0.8, -42)], [...C(lean * 1.5, tipY + (kind === "witch" ? 10 : 0)), 1], [...C(-2 + lean * 0.7, -44)], [...C(-16 + lean * 0.2, -25)], [...C(-32, 0)], [...C(-39.6, 25), 1]] as unknown as Pt[], false), ...round(33, 26, 39.6)]), H);
      fold(g, t, H, C(28, -5), C(-12, 1), 4 * k, 2.4 * k * 2);
      fold(g, t, H, C(-17 + lean * 0.3, -22), C(12 + lean * 0.3, -18), 3 * k, 2 * k * 2);
      fold(g, t, H, C(10 + lean * 0.8, -40), C(-3 + lean * 0.7, -36), 2 * k, 1.6 * k * 2);
      lit(t, C(-8 + lean * 0.4, -34), C(-26, 4), 2.6);
      if (kind === "wizard") {
        for (const [x, y, r] of [[-15, 6, 3.6], [11, -6, 3], [-3 + lean * 0.3, -26, 2.6], [23, 11, 2.4]] as const) {
          const q = C(x, y);
          const star: P[] = [];
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
            const rr = (i % 2 ? 0.44 : 1.1) * r * k * 2;
            star.push([q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr]);
          }
          g.paint(g.mask(star).and(t), M.metal, { line: false });
        }
      }
      put(g.mask(belt([22, 15, 37.4], [33, 26, 40])), M.accent, { lineTone: DEEP });
      const q = round(27.6, 20.6, 39, yaw - 1, yaw + 1, 2)[1];
      if (kind === "witch") {
        g.paint(g.mask([[q[0] - 4, q[1] - 3.4], [q[0] + 4, q[1] - 3.4], [q[0] + 4, q[1] + 3.4], [q[0] - 4, q[1] + 3.4]]), M.metal);
        g.paint(g.mask([[q[0] - 1.6, q[1] - 1.2], [q[0] + 1.6, q[1] - 1.2], [q[0] + 1.6, q[1] + 1.2], [q[0] - 1.6, q[1] + 1.2]]), M.accent, { line: false, tone: SHADE });
      }
      return;
    }
    case "flatcap":
    case "newsboy": {
      const puff = kind === "newsboy";
      const f = R.yaw * 9;
      const bill = g.mask(peak(39.4, 24, puff ? 32 : 34, puff ? 18 : 17, 0.62, 66));
      g.cast(bill, 0.6, 5 * k, ON);
      g.paint(bill, H, { tone: SHADE });
      const t = g.mask(crown(puff ? [[43.6, 19], [49.4, 4], [40, -10.6], [f, -17], [-40, -10.6], [-49.4, 4], [-43.6, 19]] : [[42.4, 21], [42, 7], [31, -5.6], [f, -9.6], [-31, -5.6], [-42, 7], [-42.4, 21]], 25, puff ? 33 : 35, 40.8));
      g.cast(t, 0.5, 2 * k, [H, ...ON]);
      put(t, H);
      if (puff) {
        for (const rel of [-70, -28, 28, 70]) {
          const a = rel + yaw * 0.7;
          if (Math.abs(a) > 86) continue;
          const x = 46 * Math.sin((a * Math.PI) / 180);
          line(S([[x * 0.9, 25], [x, 5], [x * 0.5, -11], [0, -16]]), 0.7, t);
        }
        g.paint(g.mask(oval(...(C(0, -16) as [number, number]), 2.6, 1.7)), H);
      } else {
        line(S([[-41, 18], [f * 1.4, 19], [41, 18]]), 0.6, t, H, SHADE);
        fold(g, t, H, C(35, 2), C(6, 11), 4 * k, 2 * k * 2);
      }
      g.texture(t.or(bill), H, (_x, _y, px, py) => ((px + py) % 4 < 1 ? -40 : (px - py + 400) % 4 < 1 ? 24 : 0));
      lit(t, C(-18, -6), C(-32, 6), 3);
      return;
    }
    case "beret": {
      const s = away;
      const t = put(g.mask([...smooth([[...C(39.4 * s, 31), 1], [...C(51 * s, 18)], [...C(52.4 * s, 3)], [...C(35 * s, -12)], [...C(0, -16)], [...C(-29 * s, -8)], [...C(-40 * s, 10)], [...C(-39.4 * s, 24), 1]] as unknown as Pt[], false), ...(s > 0 ? round(20, 27, 39.6) : round(20, 27, 39.6).reverse())]), H, { cast: 1.4 });
      fold(g, t, H, C(46 * s, 12), C(4 * s, 9), 4 * k * s, 3 * k * 2);
      fold(g, t, H, C(49 * s, 0), C(16 * s, -4), 3 * k * s, 2.2 * k * 2, SHADE, false);
      lit(t, C(-16, -10), C(-30, 2), 3.2);
      g.texture(t, H, (_x, _y, px, py) => (hash(px, py) < 0.12 ? -26 : 0));
      put(g.mask(belt([17, 23.6, 40], [22, 29, 40.2])), H, { lineTone: DEEP });
      const q = C(4 * s, -15);
      g.paint(g.stroke([q, [q[0] + s, q[1] - 4]], 1.6), H, { line: false, tone: SHADE });
      return;
    }
    case "chef": {
      const t = g.mask(...[[-30, -14, 19], [0, -26, 23], [30, -14, 19], [-14, -22, 19], [16, -22, 19]].map(([x, y, r]) => oval(...(C(x, y) as [number, number]), r * k * 1.02, r * k)), [C(-37, 18), C(37, 18), C(39, -12), C(-39, -12)]);
      g.paint(t, M.jewel);
      g.shade(g.away(t, 13 * k, 5 * k), M.jewel, SHADE);
      for (const [x, y] of [[-24, -10], [-7, -8], [9, -10], [25, -9]] as const) line(S([[x * 0.9, 10], [x, -2], [x * 1.12, y - 6]]), 0.9, t, M.jewel, DEEP);
      put(g.mask(belt([5, 10, 39.6], [26, 33, 40.6])), M.jewel, { cast: 1.6 });
      return;
    }
    case "trapper": {
      for (const s of [-1, 1]) {
        const far = s * R.yaw > 0.2 ? 0.7 : 1;
        const flap = g.mask(smooth([[...C(s * 33, 28)], [...C(s * 44 * (far * 0.1 + 0.9), 34)], [...C(s * 44 * (far * 0.12 + 0.88), 62)], [...C(s * 37, 78)], [...C(s * (29 + (1 - far) * 14), 68)], [...C(s * (31 + (1 - far) * 10), 44)]] as unknown as Pt[]));
        furry(flap, C(s * 36, 24), M.fur, { tuft: 2, seed: s + 3, cast: 1.4 });
      }
      const t = put(g.mask(crown([[42.6, 17], [37, -4], [19, -14], [0, -15.8], [-19, -14], [-37, -4], [-42.6, 17]], 26, 36, 42)), H);
      lit(t, C(-20, -6), C(-31, 8), 2.8);
      if (R.rear) return;
      const x0 = 40 * Math.sin((yaw * Math.PI) / 180);
      const f = g.mask(smooth([[...C(x0 - (R.yaw < -0.3 ? 15 : 28), 31)], [...C(x0 * 0.9 - 26, 7)], [...C(x0 * 0.9, 2)], [...C(x0 * 0.9 + 26, 7)], [...C(x0 + (R.yaw > 0.3 ? 15 : 28), 31)], [...C(x0, 34)]] as unknown as Pt[]));
      furry(f, C(x0, -3), M.fur, { tuft: 2.2, cast: 2 * k * 2 });
      return;
    }
    case "headband":
    case "sweatband":
    case "knotband":
    case "ribbon": {
      const forehead = kind === "sweatband";
      // an Alice band runs over the top; a sweatband round the forehead
      if (forehead) {
        const b = put(g.mask(belt([22, 34, 39.4], [33, 44, 39.6])), H, { cast: 0.8 });
        g.recolour(g.stroke(round(27.5, 39, 39.4), 1.5 * k * 2).and(b), H, M.trim);
        g.texture(b, H, (_x, _y, px, py) => ((px + py) % 2 ? -24 : 0));
        return;
      }
      const w = kind === "headband" ? 8 : kind === "ribbon" ? 5 : 13;
      const b = over(w);
      put(b, H, { cast: 0.7, shade: 5 });
      g.shade(g.stroke([-58, -44, -30, -14].map((a) => onHair(a, 0.4 - w * 0.36, 6)), [0.4, 1.8, 0.4]).and(b), H, LIGHT);
      if (kind === "knotband") {
        const q = onHair(R.yaw * 10, -3, 6);
        // the band tied over itself: one end crosses in front of the other
        const u = k * 1.75;
        for (const d of [1, -1]) {
          const pass = g.mask(smooth(([[-11, 5], [-8, -1], [-1, -7.4], [7, -8.6], [11, -4], [9.4, 1.4], [3, 3], [-3, 7.4], [-8.6, 8.6]] as const).map(([x, y]) => [q[0] + x * d * u, q[1] + y * u] as Pt)));
          g.cast(pass, 0.6, 1.2);
          g.paint(pass, H);
          g.shade(g.away(pass, 3 * u, 2.6 * u), H, SHADE);
          for (const e of [-1.6, 1.8]) g.shade(g.stroke(smooth(([[-8, 5 + e], [-2, -0.6 + e], [6, -4.4 + e]] as const).map(([x, y]) => [q[0] + x * d * u, q[1] + y * u] as Pt), false), [0.4, 1.1, 0.3]).and(pass), H, DEEP);
          g.shade(g.stroke(smooth(([[-7, 1.4], [-1, -4.4], [5, -6.4]] as const).map(([x, y]) => [q[0] + x * d * u, q[1] + y * u] as Pt), false), [0.3, 1.5, 0.3]).and(pass), H, LIGHT);
        }
      }
      if (kind === "ribbon") bowAt(onHair(-44 * (R.yaw > -0.1 ? 1 : -1), -1.6, 6), 9.4 * k * 1.6, H, 1.7, -0.5 * (R.yaw > -0.1 ? 1 : -1));
      return;
    }
    case "bow":
    case "bigbow": {
      const big = kind === "bigbow";
      const at = tieAt.length ? tieAt : [big ? onHair(away * 9, 0.6, 12) : onHair(away * 40, -3.4, 12)];
      for (const q of at) bowAt(q, (big ? 23 : 13) * k * (tieAt.length > 1 ? 0.8 : 1), H, big && !tieAt.length ? 1.05 : big ? 1.7 : 1.2, tieAt.length ? 0 : big ? 0 : away * 0.5);
      return;
    }
    case "clips":
    case "starclips": {
      const s = R.yaw > -0.1 ? -1 : 1;
      if (kind === "clips") for (const [a, y] of [[23, 17], [26, 25]] as const) {
        const m = g.stroke([C(s * a, y), C(s * (a + 8.4), y + 6.4)], 3.4 * k * 1.4);
        g.paint(m, y > 20 ? M.accent : H);
        g.shade(g.stroke([C(s * (a + 1), y), C(s * (a + 6), y + 5)], 0.8).and(m), y > 20 ? M.accent : H, SHINE);
      }
      else for (const [x, y, r] of [[25, 13, 5.8], [31.4, 24, 4.6], [21, 24, 3.6]] as const) {
        const q = C(s * x, y);
        const star: P[] = [];
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
          const rr = (i % 2 ? 0.5 : 1.15) * r * k * 1.5;
          star.push([q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr]);
        }
        g.paint(g.mask(star), H);
      }
      return;
    }
    case "flowercrown": {
      const line2 = round(10, 25, halfAt(25) - 0.6, -86, 86, 10);
      g.paint(g.stroke(line2, 1.6), M.leaf, { line: false, tone: SHADE });
      line2.forEach((q, i) => {
        leaf(q, -2.4 + i * 0.16, 7.4 * k * 1.7);
        leaf(q, 0.7 - i * 0.12, 6.4 * k * 1.7);
      });
      line2.forEach((q, i) => flower([q[0], q[1] + (i % 2 ? 1 : -1)], (i % 3 === 0 ? 8 : i % 3 === 1 ? 6 : 7) * k * 1.25, i % 3 === 0 ? H : i % 3 === 1 ? M.jewel : M.petal, i));
      return;
    }
    case "flower":
    case "flowers": {
      const s = R.yaw > -0.1 ? -1 : 1;
      const q = C(s * (halfAt(26) - 7), 26);
      leaf(q, s < 0 ? 2.6 : 0.5, 12 * k * 1.3);
      leaf(q, s < 0 ? 3.8 : -0.7, 11 * k * 1.3);
      if (kind === "flowers") flower(C(s * 24, 14), 8 * k * 1.4, M.trim, 0.5);
      flower(q, 10.4 * k * 1.4, H, 0.2);
      return;
    }
    case "bandana":
    case "headscarf": {
      const scarf = kind === "headscarf";
      if (scarf) {
        // over the hair and tied under the chin
        const outer = smooth([[...C(16 + R.yaw * 8, 101)], [...C(37, 78)], [...C(43, 48)], [...C(41, 14)], [...C(26, -7)], [...C(0, -12.6)], [...C(-26, -7)], [...C(-41, 14)], [...C(-43, 48)], [...C(-37, 78)], [...C(-16 + R.yaw * 8, 101)]] as unknown as Pt[], false);
        const hole = smooth([[...C(-12 + R.yaw * 9, 101)], [...C(-29 + R.yaw * 3, 82)], [...C(-34.4 + R.yaw * 2, 54)], [...C(-30 + R.yaw * 2, 25)], [...C(-12 + R.yaw * 3, 12)], [...C(12 + R.yaw * 3, 12)], [...C(30 + R.yaw * 1, 25)], [...C(34.4 + R.yaw * 1, 54)], [...C(29 + R.yaw * 4, 82)], [...C(12 + R.yaw * 9, 101)]] as unknown as Pt[], false);
        const t = put(g.mask(R.rear ? outer : [...outer, ...hole]), H, { cast: 1.4 });
        for (const s of [-1, 1]) {
          fold(g, t, H, C(s * 40, 40), C(s * 24, 92), s * -4, 2.4 * k * 2);
          fold(g, t, H, C(s * 24, -4), C(s * 37, 34), s * -3, 2 * k * 2, SHADE, false);
        }
        pattern2(g, t, H);
        if (R.rear) return;
        const q = C(R.yaw * 9, 104);
        bowAt(q, 8 * k * 1.5, H, 2.1);
        return;
      }
      const t = put(g.mask(crown([[40.4, 18], [35, 0], [18, -9], [0, -11], [-18, -9], [-35, 0], [-40.4, 18]], 23, 38, 40.4)), H, { cast: 1.2 });
      pattern2(g, t, H);
      fold(g, t, H, C(away * 38, 30), C(away * 4, 6), 3 * k * away, 2.4 * k * 2);
      fold(g, t, H, C(away * 38, 22), C(away * 14, -5), 3 * k * away, 2 * k * 2, SHADE, false);
      line(round(20.6, 35.6, 40.2), 0.6, t);
      const q = C(away * 39, 35);
      const knot = g.mask(oval(q[0], q[1], 3.6, 4));
      g.paint(knot, H);
      return;
    }
    case "tiara":
    case "crown": {
      const king = kind === "crown";
      const yF = king ? 16 : 11;
      const yS = king ? 22 : 23;
      const r = halfAt(yS, king ? 5 : 4) + (king ? 0.8 : -0.6);
      const n = king ? 4 : 6;
      const up: Pt[] = [];
      const spread = king ? 90 : 62;
      for (let i = 0; i <= n * 2; i++) {
        const a = lerp(-spread, spread, i / (n * 2)) + (king ? 0 : yaw * 0.7);
        const c = Math.max(0, Math.cos(((a - yaw) * Math.PI) / 180));
        const end = i === 0 || i === n * 2;
        const tall = king ? (i % 2 ? 6 : end ? 15 : 24) : (i % 2 ? 3.4 : 5 + 13 * Math.cos((lerp(-1, 1, i / (n * 2)) * Math.PI) / 2));
        up.push([...C(r * (king ? 1 + (i % 2 || end ? 0 : 0.08) : 1) * Math.sin((clamp(a, -90, 90) * Math.PI) / 180), yS + (yF + lift - yS) * c - tall), 1] as unknown as Pt);
      }
      const base = round(yF, yS, r, king ? -90 : -spread + yaw * 0.7, king ? 90 : Math.min(90, spread + yaw * 0.7), 12);
      const m = g.mask([...up.map(([x, y]) => [x, y] as P), ...base.reverse()]);
      g.cast(m, 0.6, 1.4);
      g.paint(m, M.metal);
      g.shade(g.away(m, 9 * k, 0), M.metal, SHADE);
      g.shade(g.stroke(round(yF - 2, yS - 2, r, -84, 84), 0.9).and(m), M.metal, DEEP);
      for (let i = 0; i <= n * 2; i += 2) {
        const q = up[i];
        const big = king ? 3.4 : i === n ? 3.4 : 2.4;
        const ball = g.mask(oval(q[0], q[1] + (king ? 1.4 : 2.2) * k, big * k, big * k * (king ? 1 : 1.2)));
        g.paint(ball, king ? M.metal : M.jewel, { lineTone: king ? LINE : DEEP });
        if (king) g.shade(g.stroke([[q[0] - 1.2 * k, q[1] + 0.6 * k], [q[0] - 0.6 * k, q[1]]], 1).and(ball), M.metal, SHINE);
      }
      if (king) for (let i = 0; i < 5; i++) {
        const q = round(yF - 5, yS - 5, r, -66 + i * 33, -65 + i * 33, 2)[1];
        const gem = g.mask(oval(q[0], q[1], 1.9, 1.9));
        g.paint(gem, i % 2 ? M.jewel : H, { lineTone: LINE });
        g.shade(g.stroke([[q[0] - 0.7, q[1] - 0.2], [q[0] - 0.2, q[1] - 0.7]], 0.8).and(gem), i % 2 ? M.jewel : H, SHINE);
      }
      return;
    }
    case "catears": {
      const b = over(4.6);
      put(b, H, { shade: 4 });
      for (const s of [-1, 1]) {
        // (standing on the band, wherever the hair holds it)
        const [p0, p1] = [onHair(s * 17, 0, 6), onHair(s * 56, 0, 6)];
        const up = (u: number, v: number): Pt => [lerp(p0[0], p1[0], u) + (p1[1] - p0[1]) * s * v, lerp(p0[1], p1[1], u) - (p1[0] - p0[0]) * s * v] as unknown as Pt;
        const e = g.mask(smooth([[...up(-0.04, -0.06)], [...up(0.12, 0.6)], [...up(0.46, 1.12), 1], [...up(0.86, 0.66)], [...up(1.04, -0.06)]] as unknown as Pt[]));
        put(e, H, { cast: 0.8, shade: 4 });
        const i2 = g.mask(smooth([[...up(0.18, 0)], [...up(0.28, 0.5)], [...up(0.47, 0.84), 1], [...up(0.72, 0.52)], [...up(0.84, 0)]] as unknown as Pt[])).and(e);
        g.paint(i2, M.petal, { line: false, tone: SHADE });
        for (let i = 0; i < 4; i++) line([up(0.24 + i * 0.16, 0) as unknown as P, up(0.32 + i * 0.1, 0.34) as unknown as P], 0.7, i2, M.petal, BASE);
      }
      return;
    }
    case "earmuffs":
    case "headphones": {
      const muffs = kind === "earmuffs";
      const band = smooth([-90, -72, -54, -36, -18, 0, 18, 36, 54, 72, 90].map((a) => onHair(a, 1.2, 5) as unknown as Pt), false);
      const ends = [-1, 1].map((s) => [onHair(s * 90, 1.2, 5), C(s * 39.6, 48)]);
      const b = g.stroke([ends[0][1], ...band, ends[1][1]], (muffs ? 4 : 5.4) * k * 1.4);
      g.cast(b, 0.4, 1.2, [M.hair, M.tips, M.mid]);
      g.paint(b, muffs ? M.metal : M.ink, { tone: muffs ? BASE : SHADE });
      if (!muffs) g.shade(g.stroke([-62, -48, -34, -20, -8].map((a) => onHair(a, 1.8, 5)), [0.4, 1.4, 0.4]).and(b), M.ink, LIGHT);
      for (const s of [-1, 1]) {
        const near = s * R.yaw < -0.2;
        const far = s * R.yaw > 0.2;
        const q = C(s * (far ? 38 : near ? 37 : 41), 56);
        const w = (far ? 5 : near ? 13 : 8.4) * k * 1.1;
        const cup = g.mask(oval(q[0], q[1], w, 14 * k * 1.1));
        if (muffs) furry(cup, q, M.fur, { tuft: 1.8, seed: s + 5, cast: 1.4 });
        else {
          g.cast(cup, 0.8, 1.4);
          g.paint(cup, H);
          g.shade(g.away(cup, 3 * k * 1.6, 3 * k * 1.6), H, SHADE);
          const disc = g.mask(oval(q[0], q[1], w * 0.56, 7.6 * k * 1.1));
          g.paint(disc, H, { tone: LIGHT, lineTone: DEEP });
          g.paint(g.mask(oval(q[0], q[1], w * 0.2, 2.6 * k)), M.glow, { line: false });
        }
      }
      return;
    }
    case "goggles": {
      // pushed up on the forehead
      const strap = g.mask(belt([10, 30, 40.6], [18, 38, 40.8]));
      g.cast(strap, 0.4, 1.4, ON);
      g.paint(strap, M.leather);
      g.shade(g.away(strap, 6 * k, 0), M.leather, SHADE);
      if (R.rear) return;
      for (const s of [-1, 1]) {
        const c = round(14, 26, 41, yaw + s * 23 - 1, yaw + s * 23 + 1, 2)[1];
        const w = 13 * k * 1.1 * (s * R.yaw > 0.2 ? 0.78 : 1);
        const rim = g.mask(oval(c[0], c[1], w, 11.6 * k * 1.1));
        g.cast(rim, 0.6, 1.8, ON);
        g.paint(rim, M.metal);
        const glass = g.mask(oval(c[0], c[1], w * 0.72, 8 * k * 1.1));
        g.paint(glass, H, { lineTone: LINE });
        g.shade(g.stroke([[c[0] - w * 0.5, c[1] + 1.6], [c[0] - w * 0.05, c[1] - 3.4]], [0.5, 2, 0.5]).and(glass), H, SHINE);
        g.shade(g.stroke([[c[0] + w * 0.1, c[1] + 2.6], [c[0] + w * 0.4, c[1] - 1.4]], 1).and(glass), H, LIGHT);
      }
      return;
    }
    case "headset": {
      // a slim earpiece with a light and a microphone
      const s = R.yaw > -0.1 ? -1 : 1;
      const q = C(s * (Math.abs(R.yaw) > 0.2 ? 31 : 38), 57);
      const cup = g.mask(smooth([[q[0] - 2.8, q[1] - 6], [q[0] + 2.6, q[1] - 6.4], [q[0] + 3.6, q[1]], [q[0] + 2, q[1] + 5], [q[0] - 2, q[1] + 5.4], [q[0] - 3.6, q[1]]]));
      g.cast(cup, 0.6, 1.4);
      g.paint(cup, H);
      g.shade(g.away(cup, 2, 2), H, SHADE);
      g.paint(g.stroke([[q[0], q[1] - 4], [q[0], q[1] + 2.6]], 1.4), M.glow, { line: false });
      const m = F.at(s * 18, 84);
      g.paint(g.stroke(smooth([[q[0], q[1] + 5], [q[0] - s * 2, q[1] + 11], [m[0], m[1]]], false), 1), M.ink, { line: false, tone: SHADE });
      g.paint(g.mask(oval(m[0], m[1], 1.7, 1.3)), M.ink, { line: false });
      return;
    }
  }
}

/** Small printed dots with a ring, for bandanas. */
function pattern2(g: Art, m: Mask, mat: number) {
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

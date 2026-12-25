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

/** Above which height the hair is under the hat (so it isn't drawn). */
export function hatFit(kind: string, R: Rig): { line: number | null } {
  void R;
  const line: Record<string, number> = {
    beanie: 27, pom: 27, watchcap: 19, cap: 21, backcap: 21, bucket: 14, sun: 15, straw: 15, floppy: 15, boater: 14, fedora: 15, cowboy: 15, cloche: 18,
    witch: 16, wizard: 16, tophat: 14, captain: 17, chef: 16, hardhat: 18, trapper: 20, flatcap: 14, newsboy: 14, bandana: 16, headscarf: 12, conical: 16,
  };
  return { line: line[kind] ?? null };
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
  const peak = (r: number, yF: number, yS: number, reach: number, drop: number, half = 74): P[] => {
    const inner: P[] = [];
    const outer: P[] = [];
    // (out of sight from behind)
    if (R.rear) return Array.from({ length: 34 }, () => C(0, yS));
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
    const m = g.mask(kind === "floppy" ? brim(76, 26, 0.2, -17, 2.6) : kind === "sun" ? brim(74, 22, 0.17, -4) : brim(78, 34, 0.14, -8));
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
  const { C, round, crown, belt, brim, peak, k, cx, yaw, lift } = frame(R);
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
      const low = kind === "watchcap" ? -9 : 0;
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
      if (kind === "watchcap") {
        const q = round((yF - 14 + yF) / 2, (yS * 2 - 13) / 2, 42, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask([[q[0] - 2.4, q[1] - 2], [q[0] + 2.4, q[1] - 2], [q[0] + 2.4, q[1] + 2], [q[0] - 2.4, q[1] + 2]]), M.leather, { lineTone: DEEP });
      }
      return;
    }
    case "cap":
    case "backcap": {
      const rear = kind === "backcap";
      const m = put(g.mask(crown([[39.8, 18], [34.4, 0], [19, -11], [0, -14.2], [-19, -11], [-34.4, 0], [-39.8, 18]], 23, 34, 40)), H, { cast: rear ? 1 : 0 });
      // the panels meet at the button
      for (const rel of [-62, 0, 62]) {
        const a = rel + yaw * (rear ? 1 : 1);
        if (Math.abs(a) > 88 || (rear && rel === 0)) continue;
        const x = 40 * Math.sin((a * Math.PI) / 180);
        line(S([[x, 30], [x * 0.96, 8], [x * 0.52, -9], [0, -14]]), 0.7, m);
      }
      lit(m, C(-20, -4), C(-29, 10), 2.6);
      g.paint(g.mask(oval(...(C(0, -14) as [number, number]), 2.4, 1.5)), H);
      if (rear) {
        // the gap above the strap, with hair in it
        const gap = g.mask([...round(20.5, 30, 40, yaw - 30, yaw + 30), ...round(8, 30, 40, yaw - 25, yaw + 25).reverse()]).and(m);
        g.paint(gap, M.hair, { tone: SHADE });
        g.shade(g.stroke(round(12, 30, 40, yaw - 20, yaw + 12), [0.5, 1.4, 0.5]).and(gap), M.hair, BASE);
        const strap = g.mask(belt([18.4, 30, 40.4], [23.6, 34.6, 40.4]));
        g.paint(strap, H, { lineTone: DEEP });
        const q = round(21, 32, 40.4, yaw + 7, yaw + 9, 2)[1];
        g.paint(g.mask([[q[0] - 1.4, q[1] - 1.4], [q[0] + 1.4, q[1] - 1.4], [q[0] + 1.4, q[1] + 1.4], [q[0] - 1.4, q[1] + 1.4]]), M.metal, { line: false });
        return;
      }
      // a stitched badge
      const q = round(7, 20, 39, yaw - 1, yaw + 1, 2)[1];
      const wide = 7 * k * 1.7 * Math.cos((yaw * Math.PI) / 220);
      const high = 3.9 * k * 1.7;
      const badge = g.mask(smooth([[q[0] - wide, q[1] - high * 0.8], [q[0] - wide * 0.8, q[1] - high], [q[0] + wide * 0.8, q[1] - high], [q[0] + wide, q[1] - high * 0.8], [q[0] + wide, q[1] + high * 0.8], [q[0] + wide * 0.8, q[1] + high], [q[0] - wide * 0.8, q[1] + high], [q[0] - wide, q[1] + high * 0.8]]));
      g.paint(badge, M.trim, { lineTone: DEEP });
      // (a leaf on its stalk)
      const leaf = g.mask(smooth([[q[0] - wide * 0.3, q[1] + high * 0.4, 1], [q[0] - wide * 0.2, q[1] - high * 0.34], [q[0] + wide * 0.44, q[1] - high * 0.56, 1], [q[0] + wide * 0.22, q[1] + high * 0.36]]));
      g.paint(leaf.or(g.stroke([[q[0] - wide * 0.52, q[1] + high * 0.62], [q[0] - wide * 0.2, q[1] + high * 0.24]], 0.9)).and(badge.minus(g.rim(badge, 1))), H, { line: false, tone: SHADE });
      const bill = g.mask(peak(40, 23, 34, 25, 0.6));
      g.cast(bill, 0.6, 7 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 8 * k, 0), H, SHADE);
      const bend = peak(40, 23, 34, 25, 0.6).slice(17).reverse();
      for (const t of [0.72, 0.44]) line(bend.map((p, i) => { const a = peak(40, 23, 34, 25, 0.6)[i]; return [lerp(a[0], p[0], t), lerp(a[1], p[1], t)] as P; }).slice(2, -2), 0.6, bill, H, SHADE);
      g.shade(g.stroke(bend.slice(3, 9).map(([x, y]) => [x, y - 2.4] as P), [0.4, 1.8, 0.4]).and(bill), H, LIGHT);
      return;
    }
    case "visor": {
      const b = put(g.mask(belt([13, 27, 40.6], [23, 36, 40.8])), H);
      g.shade(g.stroke(round(15.5, 29, 40.6, -80, 80), 0.6).and(b), H, DEEP);
      const bill = g.mask(peak(40.4, 22, 35, 26, 0.58));
      g.cast(bill, 0.6, 6 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 9 * k, 0), H, SHADE);
      return;
    }
    case "bucket": {
      const top = put(g.mask(crown([[36.4, 10], [33.6, -9], [26, -13], [0, -14.4], [-26, -13], [-33.6, -9], [-36.4, 10]], 20, 20, 37.4)), H);
      line(S([[-32.6, -8], [0, -4.4], [32.6, -8]]), 0.7, top);
      lit(top, C(-22, -4), C(-26, 12), 2.4);
      const slope = g.mask([...round(17, 15, 38), ...round(36, 34, 51).reverse()]);
      g.cast(slope, 0.6, 5 * k, ON);
      g.paint(slope, H);
      g.shade(g.away(slope, 11 * k, 0), H, SHADE);
      for (const t of [0.3, 0.55, 0.8]) line(round(lerp(17, 36, t), lerp(15, 34, t), lerp(38, 51, t), -82, 82), 0.5, slope, H, SHADE);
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
        sun: { r: 74, y: 22, tip: 0.17, curl: -4, wave: 0, top: [[36, 8], [31, -10], [15, -18], [0, -19]] },
        straw: { r: 62, y: 21, tip: 0.17, curl: 1, wave: 0.7, top: [[36, 6], [31, -10], [15, -17], [0, -18]] },
        boater: { r: 57, y: 19, tip: 0.17, curl: 0, wave: 0, top: [[36, 0], [35.6, -13, 1], [18, -14.6], [0, -15]] },
        floppy: { r: 76, y: 26, tip: 0.2, curl: -17, wave: 2.6, top: [[37, 8], [33, -8], [18, -16], [0, -17.4]] },
        fedora: { r: 55, y: 21, tip: 0.18, curl: 5, wave: 0, top: [[35, 4], [30, -15], [17, -20], [0, -14.6]] },
        cowboy: { r: 70, y: 22, tip: 0.16, curl: 15, wave: 0, top: [[34.6, 2], [30.6, -17], [15, -21], [0, -14.8]] },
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
      const t = put(g.mask(crown([...spec.top, ...side.slice(1)], spec.y + 6, spec.y - 1, 36.6)), H);
      if (STRAW.has(kind)) weave(t);
      lit(t, C(-19, -9), C(-26, 6), 2.6);
      if (kind === "fedora" || kind === "cowboy") {
        // the pinch in the crown
        const dent = g.mask(smooth([[...C(-15, -19)], [...C(0, -14.6)], [...C(16, -19)], [...C(8, -7)], [...C(0, -4)], [...C(-8, -7)]] as unknown as Pt[])).and(t);
        g.shade(dent, H, SHADE);
        line(S([[-14, -18.4], [-6, -8], [0, -4]]), 0.8, t);
        line(S([[15, -18.4], [7, -8]]), 0.8, t);
      }
      if (kind === "floppy") for (const s of [-1, 1]) {
        fold(g, over, H, C(s * 40, 26), C(s * 72, 38), s * 3, 3 * k * 2, SHADE);
        fold(g, over, H, C(s * 24, 32), C(s * 40, 46), s * 3, 2 * k * 2, SHADE);
      }
      const h = kind === "sun" || kind === "floppy" ? 11 : 9;
      const bandMat = kind === "cowboy" ? M.leather : M.accent;
      const ribbon = put(g.mask(belt([spec.y + 6 - h, spec.y - 1 - h, 36.4], [spec.y + 6, spec.y - 1, 37])), bandMat, { lineTone: DEEP });
      void ribbon;
      if (kind === "sun") bowAt(C(26 * away, spec.y - 1), 10 * k * 1.4, M.accent, 1.5);
      if (kind === "cowboy") {
        const q = round(spec.y + 1, spec.y - 6, 37, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask(oval(q[0], q[1], 2.6, 2.6)), M.metal);
      }
      if (kind === "fedora") {
        const f = g.mask(smooth([[...C(27 * away, 14), 1], [...C(31 * away, -2)], [...C(38 * away, -17), 1], [...C(37 * away, -2)], [...C(31 * away, 13)]] as unknown as Pt[]));
        g.paint(f, M.trim);
        line([C(28 * away, 13), C(37 * away, -14)], 0.5, f, M.trim, DEEP);
      }
      if (kind === "straw") for (let i = 0; i < 9; i++) {
        const a = hash(i, 8) * 6.28;
        const q = C(62 * Math.sin(a), spec.y + 62 * Math.cos(a) * spec.tip);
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
        const b = g.mask(brim(54, 19, 0.17, 5));
        g.cast(b, 0.8, 7 * k, ON);
        g.paint(b, H);
        g.shade(g.away(b, 12 * k, 0), H, SHADE);
        const t = put(g.mask(crown([[34.6, -10], [38, -45, 1], [0, -45], [-38, -45, 1], [-34.6, -10]], 24, 18, 35.4)), H);
        const lid = g.mask(oval(...(C(0, -45.6) as [number, number]), 38 * k, 5 * k, R.headRoll));
        g.paint(lid, H, { tone: LIGHT });
        line([C(-24, -38), C(-22, 6)], 2.2, t, H, SHINE);
        line([C(-17, -36), C(-16, 2)], 1, t, H, LIGHT);
        put(g.mask(belt([14, 8, 35.4], [24, 18, 35.8])), M.accent, { lineTone: DEEP });
        return;
      }
      if (kind === "captain") {
        const t = put(g.mask(crown([[39, 12], [47, -5], [38, -17], [0, -22], [-38, -17], [-47, -5], [-39, 12]], 22, 26, 38)), M.jewel);
        line(S([[-46, -5], [0, 2], [46, -5]]), 0.8, t, M.jewel);
        lit(t, C(-16, -16), C(-32, -7), 2.4, M.jewel, SHINE);
        put(g.mask(belt([10, 16, 39.6], [24, 30, 39.6])), H);
        const bill = g.mask(peak(39.4, 23, 30, 17, 0.6, 62));
        g.cast(bill, 0.6, 5 * k, ON);
        g.paint(bill, M.ink, { tone: SHADE });
        g.shade(g.stroke(peak(39.4, 23, 30, 10, 0.6, 40).slice(17), [0.4, 1.6, 0.4]).and(bill), M.ink, SHINE);
        g.paint(g.stroke(round(22.4, 28.6, 40, yaw - 60, yaw + 60), 1.7), M.metal, { line: g.lw > 1 });
        const q = round(11, 18, 39.6, yaw - 1, yaw + 1, 2)[1];
        g.paint(g.mask(smooth([[q[0], q[1] - 6, 1], [q[0] + 4.6, q[1] - 1], [q[0], q[1] + 5, 1], [q[0] - 4.6, q[1] - 1]])), M.metal);
        return;
      }
      const t = put(g.mask(crown([[42, 14], [37, -7], [20, -17], [0, -19.4], [-20, -17], [-37, -7], [-42, 14]], 21, 25, 42)), H);
      const x0 = 42 * Math.sin((yaw * Math.PI) / 180);
      for (const d of [-1, 1]) line(S([[x0 + d * 17, 19], [x0 * 0.8 + d * 15, -3], [d * 9, -17]]), 1, t, H, DEEP);
      const ridge = g.mask(smooth([[...C(x0 - 6, 20), 1], [...C(x0 * 0.82 - 5.4, -3)], [...C(-4.4, -21), 1], [...C(4.4, -21), 1], [...C(x0 * 0.82 + 5.4, -3)], [...C(x0 + 6, 20), 1]] as unknown as Pt[]));
      g.paint(ridge, H, { lineTone: DEEP });
      g.shade(g.away(ridge, 4 * k, 0), H, SHADE);
      g.shade(g.stroke(S([[x0 - 3, 17], [x0 * 0.82 - 2.4, -3], [-1.6, -18]]), [0.4, 1.8, 0.4]).and(ridge), H, LIGHT);
      lit(t, C(-24, -7), C(-34, 9), 3, H, SHINE);
      const bill = g.mask(peak(42, 20, 25, 18, 0.56, 84));
      g.cast(bill, 0.6, 5 * k, ON);
      g.paint(bill, H);
      g.shade(g.away(bill, 9 * k, 0), H, SHADE);
      return;
    }
    case "witch":
    case "wizard": {
      const lean = away * (kind === "witch" ? 17 : 9);
      const b = g.mask(brim(kind === "witch" ? 74 : 60, 20, 0.17, kind === "witch" ? 3 : 1, 1));
      g.cast(b, 0.8, 7 * k, ON);
      g.paint(b, H);
      g.shade(g.away(b, 14 * k, 0), H, SHADE);
      const tipY = -62;
      const t = put(g.mask([...smooth([[...C(36, 18), 1], [...C(29, -4)], [...C(17 + lean * 0.3, -26)], [...C(11 + lean * 0.8, -42)], [...C(lean * 1.5, tipY + (kind === "witch" ? 10 : 0)), 1], [...C(-2 + lean * 0.7, -44)], [...C(-15 + lean * 0.2, -26)], [...C(-29, -4)], [...C(-36, 18), 1]] as unknown as Pt[], false), ...round(26, 19, 36)]), H);
      fold(g, t, H, C(26, -8), C(-12, -2), 4 * k, 2.4 * k * 2);
      fold(g, t, H, C(-17 + lean * 0.3, -22), C(12 + lean * 0.3, -18), 3 * k, 2 * k * 2);
      fold(g, t, H, C(10 + lean * 0.8, -40), C(-3 + lean * 0.7, -36), 2 * k, 1.6 * k * 2);
      lit(t, C(-8 + lean * 0.4, -34), C(-26, 4), 2.6);
      if (kind === "wizard") {
        for (const [x, y, r] of [[-14, 2, 3.4], [10, -8, 2.8], [-3 + lean * 0.3, -27, 2.6], [20, 8, 2.2]] as const) {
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
      put(g.mask(belt([16, 9, 34], [26, 19, 36.4])), M.accent, { lineTone: DEEP });
      const q = round(21, 14, 35, yaw - 1, yaw + 1, 2)[1];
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
      const bill = g.mask(peak(38, 21, 27, puff ? 18 : 17, 0.62, 66));
      g.cast(bill, 0.6, 5 * k, ON);
      g.paint(bill, H, { tone: SHADE });
      const t = g.mask(crown(puff ? [[43, 16], [49, 1], [40, -13], [f, -19], [-40, -13], [-49, 1], [-43, 16]] : [[41, 16], [42, 2], [31, -9], [f, -11.4], [-31, -9], [-42, 2], [-41, 16]], 21, 27, 40));
      g.cast(t, 0.5, 2 * k, [H, ...ON]);
      put(t, H);
      if (puff) {
        for (const rel of [-70, -28, 28, 70]) {
          const a = rel + yaw * 0.7;
          if (Math.abs(a) > 86) continue;
          const x = 46 * Math.sin((a * Math.PI) / 180);
          line(S([[x * 0.9, 21], [x, 2], [x * 0.5, -13], [0, -18]]), 0.7, t);
        }
        g.paint(g.mask(oval(...(C(0, -18) as [number, number]), 2.6, 1.7)), H);
      } else {
        line(S([[-39, 12], [f * 1.4, 16], [39, 12]]), 0.6, t, H, SHADE);
        fold(g, t, H, C(34, -2), C(6, 8), 4 * k, 2 * k * 2);
      }
      g.texture(t.or(bill), H, (_x, _y, px, py) => ((px + py) % 4 < 1 ? -40 : (px - py + 400) % 4 < 1 ? 24 : 0));
      lit(t, C(-18, -6), C(-32, 6), 3);
      return;
    }
    case "beret": {
      const s = away;
      const t = put(g.mask([...smooth([[...C(38 * s, 26), 1], [...C(50 * s, 14)], [...C(52 * s, 0)], [...C(34 * s, -14)], [...C(0, -17)], [...C(-28 * s, -9)], [...C(-39 * s, 8)], [...C(-37.6 * s, 20), 1]] as unknown as Pt[], false), ...(s > 0 ? round(17, 23, 38) : round(17, 23, 38).reverse())]), H, { cast: 1.4 });
      fold(g, t, H, C(46 * s, 12), C(4 * s, 9), 4 * k * s, 3 * k * 2);
      fold(g, t, H, C(49 * s, 0), C(16 * s, -4), 3 * k * s, 2.2 * k * 2, SHADE, false);
      lit(t, C(-16, -10), C(-30, 2), 3.2);
      g.texture(t, H, (_x, _y, px, py) => (hash(px, py) < 0.12 ? -26 : 0));
      put(g.mask(belt([14, 19, 38.6], [19, 24.4, 38.8])), H, { lineTone: DEEP });
      const q = C(4 * s, -16);
      g.paint(g.stroke([q, [q[0] + s, q[1] - 4]], 1.6), H, { line: false, tone: SHADE });
      return;
    }
    case "chef": {
      const t = g.mask(...[[-30, -14, 19], [0, -26, 23], [30, -14, 19], [-14, -22, 19], [16, -22, 19]].map(([x, y, r]) => oval(...(C(x, y) as [number, number]), r * k * 1.02, r * k)), [C(-34, 14), C(34, 14), C(38, -14), C(-38, -14)]);
      g.paint(t, M.jewel);
      g.shade(g.away(t, 13 * k, 5 * k), M.jewel, SHADE);
      for (const [x, y] of [[-24, -10], [-7, -8], [9, -10], [25, -9]] as const) line(S([[x * 0.9, 10], [x, -2], [x * 1.12, y - 6]]), 0.9, t, M.jewel, DEEP);
      put(g.mask(belt([2, 6, 38], [22, 28, 39])), M.jewel, { cast: 1.6 });
      return;
    }
    case "trapper": {
      for (const s of [-1, 1]) {
        const far = s * R.yaw > 0.2 ? 0.7 : 1;
        const flap = g.mask(smooth([[...C(s * 33, 28)], [...C(s * 44 * (far * 0.1 + 0.9), 34)], [...C(s * 44 * (far * 0.12 + 0.88), 62)], [...C(s * 37, 78)], [...C(s * (29 + (1 - far) * 14), 68)], [...C(s * (31 + (1 - far) * 10), 44)]] as unknown as Pt[]));
        furry(flap, C(s * 36, 24), M.fur, { tuft: 2, seed: s + 3, cast: 1.4 });
      }
      const t = put(g.mask(crown([[42, 14], [36, -6], [18, -15], [0, -16.6], [-18, -15], [-36, -6], [-42, 14]], 22, 32, 41)), H);
      lit(t, C(-20, -6), C(-31, 8), 2.8);
      const x0 = 40 * Math.sin((yaw * Math.PI) / 180);
      const f = g.mask(smooth([[...C(x0 - 27, 28)], [...C(x0 * 0.9 - 25, 4)], [...C(x0 * 0.9, -1)], [...C(x0 * 0.9 + 25, 4)], [...C(x0 + (R.yaw > 0.3 ? 14 : 27), 28)], [...C(x0, 31)]] as unknown as Pt[]));
      furry(f, C(x0, -6), M.fur, { tuft: 2.2, cast: 2 * k * 2 });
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
      const C = (x: number, y: number): P => R.H(cx + x * (R.sex === "m" ? 0.94 : 1), y + (R.sex === "m" ? 1.4 : 0));
      const b = g.mask([...smooth([[...C(41, 40)], [...C(39.4, 14)], [...C(28, -3)], [...C(0, -9.6)], [...C(-28, -3)], [...C(-39.4, 14)], [...C(-41, 40)]] as unknown as Pt[], false), ...smooth([[...C(-37.4, 42)], [...C(-36.6, 16 + w * 0.4)], [...C(-25, 1 + w * 0.7)], [...C(R.yaw * 5, -8 + w)], [...C(25, 1 + w * 0.7)], [...C(36.6, 16 + w * 0.4)], [...C(37.4, 42)]] as unknown as Pt[], false)]);
      put(b, H, { cast: 0.7, shade: 5 });
      g.shade(g.stroke(S([[-34, 10], [-22, -1 + w * 0.3], [-6, -6 + w * 0.4]]), [0.4, 1.8, 0.4]).and(b), H, LIGHT);
      if (kind === "knotband") {
        const q = C(R.yaw * 7, -4);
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
      if (kind === "ribbon") bowAt(C(-29 * (R.yaw > -0.1 ? 1 : -1), 1), 9.4 * k * 1.6, H, 1.7, -0.5 * (R.yaw > -0.1 ? 1 : -1));
      return;
    }
    case "bow":
    case "bigbow": {
      const big = kind === "bigbow";
      const at = tieAt.length ? tieAt : [big ? C(away * 6, -9) : C(away * 27, 3)];
      for (const q of at) bowAt(q, (big ? 23 : 13) * k * (tieAt.length > 1 ? 0.8 : 1), H, big && !tieAt.length ? 1.05 : big ? 1.7 : 1.2, tieAt.length ? 0 : big ? 0 : away * 0.5);
      return;
    }
    case "clips":
    case "starclips": {
      const s = R.yaw > -0.1 ? -1 : 1;
      if (kind === "clips") for (const [a, y] of [[27, 19], [30, 26]] as const) {
        const m = g.stroke([C(s * a, y), C(s * (a + 8), y + 7)], 3 * k * 1.4);
        g.paint(m, y > 20 ? M.accent : H);
        g.shade(g.stroke([C(s * (a + 1), y), C(s * (a + 6), y + 5)], 0.8).and(m), y > 20 ? M.accent : H, SHINE);
      }
      else for (const [x, y, r] of [[28, 14, 5.6], [34, 25, 4.4], [23, 23, 3.4]] as const) {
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
      const line2 = round(9, 24, 40.6, -88, 88, 10);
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
      const q = C(s * 32, 24);
      leaf(q, s < 0 ? 2.6 : 0.5, 13 * k * 1.3);
      leaf(q, s < 0 ? 3.8 : -0.7, 12 * k * 1.3);
      if (kind === "flowers") flower(C(s * 24, 12), 9 * k * 1.4, M.trim, 0.5);
      flower(q, 12 * k * 1.4, H, 0.2);
      return;
    }
    case "bandana":
    case "headscarf": {
      const scarf = kind === "headscarf";
      if (scarf) {
        // over the hair and tied under the chin
        const outer = smooth([[...C(16 + R.yaw * 8, 101)], [...C(37, 78)], [...C(43, 48)], [...C(41, 14)], [...C(26, -7)], [...C(0, -12.6)], [...C(-26, -7)], [...C(-41, 14)], [...C(-43, 48)], [...C(-37, 78)], [...C(-16 + R.yaw * 8, 101)]] as unknown as Pt[], false);
        const hole = smooth([[...C(-12 + R.yaw * 9, 101)], [...C(-29 + R.yaw * 3, 82)], [...C(-34.4 + R.yaw * 2, 54)], [...C(-30 + R.yaw * 2, 25)], [...C(-12 + R.yaw * 3, 12)], [...C(12 + R.yaw * 3, 12)], [...C(30 + R.yaw * 1, 25)], [...C(34.4 + R.yaw * 1, 54)], [...C(29 + R.yaw * 4, 82)], [...C(12 + R.yaw * 9, 101)]] as unknown as Pt[], false);
        const t = put(g.mask([...outer, ...hole]), H, { cast: 1.4 });
        for (const s of [-1, 1]) {
          fold(g, t, H, C(s * 40, 40), C(s * 24, 92), s * -4, 2.4 * k * 2);
          fold(g, t, H, C(s * 24, -4), C(s * 37, 34), s * -3, 2 * k * 2, SHADE, false);
        }
        pattern2(g, t, H);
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
      const yF = king ? 12 : 10;
      const yS = king ? 18 : 22;
      const r = king ? 37 : 38.6;
      const n = king ? 4 : 6;
      const up: Pt[] = [];
      const spread = king ? 90 : 62;
      for (let i = 0; i <= n * 2; i++) {
        const a = lerp(-spread, spread, i / (n * 2)) + (king ? 0 : yaw * 0.7);
        const c = Math.max(0, Math.cos(((a - yaw) * Math.PI) / 180));
        const tall = king ? (i % 2 ? 6 : 24) : (i % 2 ? 3.4 : 5 + 13 * Math.cos((lerp(-1, 1, i / (n * 2)) * Math.PI) / 2));
        up.push([...C(r * (king ? 1 + (i % 2 ? 0 : 0.08) : 1) * Math.sin((clamp(a, -90, 90) * Math.PI) / 180), yS + (yF + lift - yS) * c - tall), 1] as unknown as Pt);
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
      const b = g.mask([...smooth([[...C(41, 40)], [...C(39, 14)], [...C(28, -2)], [...C(0, -8.6)], [...C(-28, -2)], [...C(-39, 14)], [...C(-41, 40)]] as unknown as Pt[], false), ...smooth([[...C(-38.4, 41)], [...C(-36.6, 16)], [...C(-26, 2)], [...C(0, -4)], [...C(26, 2)], [...C(36.6, 16)], [...C(38.4, 41)]] as unknown as Pt[], false)]);
      put(b, H, { shade: 4 });
      for (const s of [-1, 1]) {
        const e = g.mask(smooth([[...C(s * 12, -5)], [...C(s * 20, -20)], [...C(s * 31, -32), 1], [...C(s * 36, -14)], [...C(s * 34, 4)]] as unknown as Pt[]));
        put(e, H, { cast: 0.8, shade: 4 });
        const i2 = g.mask(smooth([[...C(s * 18, -5)], [...C(s * 23, -15)], [...C(s * 29.6, -24), 1], [...C(s * 31.6, -12)], [...C(s * 30, 0)]] as unknown as Pt[])).and(e);
        g.paint(i2, M.petal, { line: false, tone: SHADE });
        for (let i = 0; i < 4; i++) line([C(s * (18 + i * 4), 1), C(s * (20 + i * 3), -8)], 0.7, i2, M.petal, BASE);
      }
      return;
    }
    case "earmuffs":
    case "headphones": {
      const muffs = kind === "earmuffs";
      const close = R.sex === "m" ? 0.95 : 1;
      const band = S(([[-40, 46], [-39.4, 14], [-27, -4], [0, -10.4], [27, -4], [39.4, 14], [40, 46]] as const).map(([x, y]) => [x * close, y] as const));
      const b = g.stroke(band, (muffs ? 4 : 5.4) * k * 1.4);
      g.cast(b, 0.4, 1.2, [M.hair, M.tips, M.mid]);
      g.paint(b, muffs ? M.metal : M.ink, { tone: muffs ? BASE : SHADE });
      if (!muffs) g.shade(g.stroke(S(([[-37.6, 9], [-25, -4.6], [-4, -10.4]] as const).map(([x, y]) => [x * close, y] as const)), [0.4, 1.4, 0.4]).and(b), M.ink, LIGHT);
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

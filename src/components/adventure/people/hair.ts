/**
 * Hair: locks that grow from the parting, follow the round of the skull and
 * hang from its sides, so the whole style turns with the head. What's behind
 * (the back of the hair, tails and buns) is drawn before the body; the rest
 * goes on after the face as one shape with pointed ends, then each lock gets
 * its own edge, a shaded side and a share of the shine.
 *
 * Skull places: th in degrees round from the front (right is positive), y in
 * head units (0 crown, 100 chin).
 */
import type { HairP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, hash, lerp, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { M } from "./body";
import type { Face } from "./face";
import type { Rig } from "./rig";

interface Lock {
  spine: P[];
  /** Half widths along it, in head units. */
  w: number[];
  /** No line where it starts. */
  quiet?: number;
}

const LEN: Record<NonNullable<HairP["length"]>, number> = { crop: 52, ear: 72, chin: 100, shoulder: 132, chest: 178, waist: 246 };

export interface Hair {
  back: () => void;
  front: () => void;
  /** Drawn over everything on the head (a fringe falls over glasses' arms, a bow sits on a tail). */
  tieAt: P[];
}

export function makeHair(g: Art, R: Rig, F: Face, p: HairP, o: { tips: boolean; hatLine: number | null; tieMat: number }): Hair {
  const k = R.headK;
  const yaw = R.yaw * 25;
  const cx = -3.5 * R.yaw;
  const woman = R.sex === "f";
  const crown = p.crown ?? "round";
  const fringe = p.fringe ?? "open";
  const length = p.length ?? "crop";
  const tex = p.texture ?? "straight";
  const vol = p.vol ?? 0;
  const tie = p.tie;
  const thick = (crown === "flat" || crown === "slick" ? 3 : crown === "volume" ? 8 : crown === "pomp" ? 5 : crown === "fade" ? 5 : crown === "messy" ? 6 : 5) + vol;
  const top = -thick;
  const wide = 38.6 + (crown === "slick" || tie ? -0.6 : 1) + (length === "chest" || length === "waist" || length === "shoulder" ? 0.6 : 0) + (tex === "wavy" ? 1.2 : 0);
  /** Half the width of the hair at a height. */
  const Rx = (y: number) => (y < 42 ? wide * Math.sqrt(Math.max(0, 1 - ((42 - y) / (42 - top)) ** 2)) : lerp(wide, wide - 2.4, clamp((y - 42) / 40, 0, 1)));
  const Q = (th: number, y: number, r = 1): P => R.H(cx + Rx(Math.max(top + 0.4, y)) * r * Math.sin((clamp(th + yaw, -100, 100) * Math.PI) / 180), y + R.pitch * 2.4 * Math.cos(((th + yaw) * Math.PI) / 180));
  /** The top of the skull (with its hair) over a place across it. */
  const dome = (x: number) => 42 - (42 - top) * Math.sqrt(Math.max(0, 1 - (x / wide) ** 2));
  /** Beside the head: `off` units outside its edge. */
  const edge = (side: number, off: number, y: number): P => R.H(cx + side * (Rx(Math.min(y, 80)) + off), y);
  const S = (list: readonly (readonly [number, number, number?])[]): P[] => smooth(list.map(([th, y, r]) => [...Q(th, y, r)] as unknown as Pt), false);

  const normalAt = (s: P[], i: number): P => {
    const a = s[Math.max(0, i - 1)];
    const b = s[Math.min(s.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
  };
  const widthAt = (w: number[], t: number) => {
    const f = clamp(t, 0, 1) * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(f));
    const u = f - i;
    return lerp(w[i], w[i + 1], u * u * (3 - 2 * u)) * k;
  };
  const sides = (l: Lock): [P[], P[]] => {
    const n = l.spine.length;
    const a: P[] = [];
    const b: P[] = [];
    for (let i = 0; i < n; i++) {
      const q = normalAt(l.spine, i);
      const w = widthAt(l.w, i / (n - 1));
      a.push([l.spine[i][0] + q[0] * w, l.spine[i][1] + q[1] * w]);
      b.push([l.spine[i][0] - q[0] * w, l.spine[i][1] - q[1] * w]);
    }
    return [a, b];
  };
  const shapeOf = (l: Lock): P[] => {
    const [a, b] = sides(l);
    return [...a, ...b.reverse()];
  };
  /** Sway a lock from side to side. */
  const wave = (s: P[], amp: number, period: number, phase = 0): P[] => {
    let run = 0;
    return s.map((q, i) => {
      if (i) run += Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]);
      const n = normalAt(s, i);
      const f = Math.min(1, i / (s.length * 0.3)) * Math.sin((run / k / period) * Math.PI * 2 + phase) * amp * k;
      return [q[0] + n[0] * f, q[1] + n[1] * f];
    });
  };

  /** Points a fixed distance apart along a line. */
  const even = (s: P[], step: number): P[] => {
    const out: P[] = [];
    let left = step * 0.5;
    for (let i = 1; i < s.length; i++) {
      const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      let at = left;
      while (at <= d) {
        out.push([lerp(s[i - 1][0], s[i][0], at / (d || 1)), lerp(s[i - 1][1], s[i][1], at / (d || 1))]);
        at += step;
      }
      left = at - d;
    }
    return out;
  };
  const union = (list: Mask[]) => list.reduce((a, b) => a.or(b), new Mask(g.w, g.h));

  const hatCut = (m: Mask) => {
    if (o.hatLine === null) return m;
    const c = g.mask([R.H(-120, -160), R.H(120, -160), R.H(120, o.hatLine), R.H(-120, o.hatLine)]);
    return m.minus(c);
  };
  const HAIR = [M.hair, M.tips] as const;
  const some = F.px > 0.35;

  /** A lock's own detail: its edges, the shaded side, a strand or two, and its shine. */
  const detail = (l: Lock, body: Mask, back: boolean, seed: number, shine = true) => {
    const m = g.mask(shapeOf(l)).and(body);
    const [a, b] = sides(l);
    const n = l.spine.length;
    const from = Math.floor(n * (l.quiet ?? 0.3));
    const w = Math.max(...l.w) * k;
    const right = a[n >> 1][0] > b[n >> 1][0] ? a : b;
    const left = right === a ? b : a;
    const dark = back ? DEEP : SHADE;
    g.shade(g.away(m, w * 0.62, 0).where((_x, y) => n > 2 && g.dy(y) > l.spine[Math.floor(from * 0.6)][1]), HAIR, dark);
    if (some) {
      g.shade(g.stroke(right.slice(from), [0.3, 0.9, 1.2, 0.9].map((v) => v * k)), HAIR, back ? LINE : DEEP);
      g.shade(g.stroke(left.slice(Math.floor(n * 0.55)), [0.2, 0.8, 0.8].map((v) => v * k)), HAIR, back ? LINE : DEEP);
    }
    if (F.fine) {
      // strands inside the lock
      const off = (hash(seed, 2) - 0.5) * 0.7;
      const strand = l.spine.map((q, i) => {
        const nn = normalAt(l.spine, i);
        const ww = widthAt(l.w, i / (n - 1)) * off;
        return [q[0] + nn[0] * ww, q[1] + nn[1] * ww] as P;
      });
      g.shade(g.stroke(strand.slice(Math.floor(n * 0.4), Math.floor(n * 0.92)), [0.2, 0.8, 0.3].map((v) => v * k)).and(m), HAIR, back ? DEEP : off > 0 ? SHADE : DEEP);
      if (shine && !back) {
        const i0 = Math.floor(n * (0.5 + hash(seed, 4) * 0.1));
        const lit = left.map((q, i) => [lerp(q[0], l.spine[i][0], 0.55), lerp(q[1], l.spine[i][1], 0.55)] as P);
        g.shade(g.stroke(lit.slice(i0, Math.min(n, i0 + Math.floor(n * 0.28))), [0.2, 1.5, 0.3].map((v) => v * k)).and(m), HAIR, LIGHT);
      }
    }
  };

  /** Colour the ends of a lock. */
  const tip = (l: Lock, from = 0.58) => {
    if (!o.tips) return;
    const n = l.spine.length;
    const at = Math.floor(n * (from + (hash(l.w[0], n) - 0.5) * 0.08));
    const part: Lock = { spine: l.spine.slice(at), w: l.w };
    const [a, b] = sides(l);
    const poly = [...a.slice(at), ...b.slice(at).reverse()];
    if (part.spine.length > 2) g.recolour(g.mask(poly), M.hair, M.tips);
  };

  // --- the shape of the style ------------------------------------------------------------

  const locks: Lock[] = [];
  /** Lines and shine over the cap, from the parting. */
  const flows: { path: (t: number) => P; w: number }[] = [];
  const lock = (list: readonly (readonly [number, number, number?])[], w: number[], quiet?: number) => {
    let spine = S(list);
    if (tex === "wavy") spine = wave(spine, 1.5, 30, hash(list[0][0], w[0]) * 6);
    locks.push({ spine, w, quiet });
  };
  const tied = !!tie && tie !== "halfUp" && tie !== "mullet";
  const long = LEN[length];
  const falls = !tied && long > 60;
  const curlyMass = tex === "curly";
  const shaved = crown === "buzz" || crown === "fade" || crown === "mohawk" || crown === "bald" || crown === "balding" || crown === "fauxhawk";
  const part = fringe === "side" || fringe === "longSide" ? -30 : fringe === "parted" ? -38 : 0;

  // the forehead's edge
  const line = (th: number) => {
    const u = th / 62;
    if (fringe === "receding") return 15 + 5 * u * u + (Math.abs(u) > 0.35 ? -4 * Math.sin(Math.min(1, (Math.abs(u) - 0.35) / 0.5) * Math.PI) : 6 * (1 - Math.abs(u) / 0.35));
    if (woman) return 19 + 15 * u * u;
    return 20 + 12 * Math.abs(u) ** 2.6;
  };

  if (!curlyMass && tex !== "coily") {
    switch (fringe) {
      case "blunt":
        for (let i = 0; i < 9; i++) {
          const th = -60 + i * 15;
          const low = 45.4 + Math.abs(th) * 0.05 + hash(i, 1) * 2;
          lock([[th * 0.35, 1], [th * 0.8, 20, 1.02], [th * 0.98, 34, 1.03], [th, low, 1.02]], [3, 7, 7.4, 6.4, 2.2], 0.42);
        }
        break;
      case "side":
        lock([[part, 0], [-44, 14, 1.03], [-60, 34, 1.04], [-64, 56, 1.03]], [3, 8, 8, 5, 0], 0.35);
        for (const [i, [th, y, w]] of ([[58, 60, 9], [42, 52, 8.6], [25, 46.5, 8.4], [8, 42, 7.6], [-9, 38, 6.4]] as const).entries()) lock([[part + 2, 0], [lerp(part, th, 0.42), 9 + i, 1.03], [lerp(part, th, 0.82), y * 0.58, 1.05], [th, y, 1.03]], [2, w, w * 1.05, w * 0.7, 0], 0.4);
        break;
      case "longSide":
        lock([[part, 0], [-44, 14, 1.03], [-60, 34, 1.04], [-64, 58, 1.03]], [3, 8, 8, 5, 0], 0.35);
        for (const [i, [th, y, w]] of ([[60, 90, 9], [46, 84, 9], [30, 72, 9], [12, 56, 8.4], [-6, 42, 6.8]] as const).entries()) lock([[part + 2, 0], [lerp(part, th, 0.46), 8 + i, 1.03], [lerp(part, th, 0.9), y * 0.52, 1.06], [th * 0.98, y, 1.03]], [2, w, w * 1.08, w * 0.72, 0], 0.4);
        break;
      case "curtain":
        for (const s of [1, -1]) for (const [i, [th, y, w]] of ([[62, 72, 7.4], [50, 60, 8], [36, 48, 8], [20, 37, 6.6]] as const).entries()) lock([[s * 1, -1], [s * th * 0.34, 9 + i, 1.03], [s * th * 0.72, y * 0.55, 1.06], [s * th, y, 1.05]], [2, w, w, w * 0.66, 0], 0.42);
        break;
      case "middle":
        for (const s of [1, -1]) for (const [i, [th, y, w]] of ([[72, 64, 7], [66, 52, 7.4], [56, 41, 7.6]] as const).entries()) lock([[s * 0.6, -1], [s * th * 0.42, 5 + i * 2, 1.02], [s * th * 0.86, y * 0.5, 1.03], [s * th, y, 1.03]], [1.6, w * 0.9, w, w * 0.6, 0], 0.5);
        break;
      case "wispy":
        for (const [i, [th, y, w]] of ([[-58, 54, 5.6], [56, 55, 5.6], [-40, 46, 4.4], [41, 48, 4.6], [-24, 43, 4], [25, 45, 4.2], [-8, 46, 3.6], [9, 42, 3.8]] as const).entries()) lock([[th * 0.3, 1], [th * 0.72, 17, 1.02], [th * 0.96 + (i % 2 ? 2 : -2), 32, 1.03], [th, y, 1.02]], [3, w * 1.5, w * 1.2, w * 0.7, 0], 0.4);
        break;
      case "short":
        for (let i = 0; i < 8; i++) {
          const th = -52 + i * 15;
          lock([[th * 0.5 + 4, 6], [th * 0.86, 18, 1.03], [th + (i % 2 ? 4 : -3), 30.5 + hash(i, 6) * 5 + Math.abs(th) * 0.08, 1.03]], [4, 7.4, 5, 0], 0.45);
        }
        break;
      case "parted":
        for (const [i, [th, y, w]] of ([[66, 40, 7.6], [52, 33, 8], [36, 27.4, 8], [16, 24, 7.6]] as const).entries()) lock([[part, 15 - i], [lerp(part, th, 0.3), 5 - i * 1.4, 1.05], [lerp(part, th, 0.72), 7 + i, 1.08], [th, y, 1.05]], [2, w, w * 1.1, w * 0.7, 0], 0.3);
        break;
      case "choppy":
        lock([[part - 24, 0], [-50, 16, 1.04], [-62, 38, 1.05], [-60, 62, 1.02]], [3, 8, 7, 4.6, 0], 0.3);
        for (const [i, [th, y, w]] of ([[62, 70, 7], [49, 46, 6.8], [36, 60, 7], [21, 40, 6.4], [6, 52, 6.6], [-10, 36, 5.8], [-26, 45, 5.8], [-42, 40, 5.4]] as const).entries()) lock([[-22, 0], [lerp(-22, th, 0.44), 9 + (i % 3), 1.04], [lerp(-22, th, 0.88), y * 0.56, 1.07], [th + 3, y, 1.04]], [2.4, w * 1.2, w * 1.1, w * 0.62, 0], 0.32);
        break;
      default:
        break;
    }
  }

  // the sides, in front of the shoulders
  const fall: Lock[] = [];
  const hang = (side: number, offs: number[], end: number, w: number[], bow = 2) => {
    // on the far side of a turned face, hair stays clear of the eye
    const far = side * R.yaw > 0 ? Math.abs(R.yaw) * 6.4 : 0;
    const [a, b] = offs.map((v) => (v < -2 ? v + far : v + far * 0.4));
    const raw: P[] = [Q(side * 58, 22, 1.02), edge(side, a, 50), edge(side, (a + b) / 2 + bow, lerp(50, end, 0.4)), edge(side, b + bow * 0.4, lerp(50, end, 0.76)), edge(side, b - 1.6, end)];
    let spine = smooth(raw.map((q) => [...q] as unknown as Pt), false);
    if (tex === "wavy") spine = wave(spine, 3, 34, side + a);
    fall.push({ spine, w, quiet: 0.24 });
  };
  if (falls && !curlyMass && tex !== "locs" && tex !== "coily") {
    const chop = p.cut === "choppy" ? 1 : 0;
    const hime = p.cut === "hime";
    for (const s of [-1, 1]) {
      const e = (n: number) => long + (hash(n, s) - 0.5) * (long > 120 ? 14 : 5) - chop * hash(n, s + 3) * (long > 120 ? 40 : 16);
      const low = long > 150;
      const swing = low ? -2 : length === "shoulder" ? -1 : length === "chin" ? -3.4 : -1;
      if (length !== "ear") {
        hang(s, [-1.5, 3 + swing], e(3), [6, 8, 8.6, 7, 0], long > 120 ? 3 : 2.4);
        hang(s, [-5, -2 + swing], e(2) - 3, [5, 7.6, 8, 6.4, 0], long > 120 ? 2 : 1.6);
      } else hang(s, [-4, -6], e(3), [5, 6.4, 4.6, 0], 0.4);
      hang(s, [-8, -8 + swing], (hime ? 86 : e(1) - (low ? 22 : 7)), hime ? [4, 5.4, 5.6, 5.4, 4.4] : [4, 5.6, 6, 4.6, 0], 0.6);
      if (length === "waist") hang(s, [-3, -6], long - 40, [5, 7, 8, 6, 0], 2);
      if (p.cut === "layers") for (const [i, y] of [96, 122, 146].entries()) if (y < long) hang(s, [0, 7 + i], y, [4, 6, 6, 3, 0], 4);
    }
  } else if (!falls && !shaved && tex !== "coily" && !curlyMass) {
    // short sides: a point in front of each ear
    for (const s of [-1, 1]) if (!tied || woman) fall.push({ spine: S([[s * 62, 24], [s * 69, 40], [s * 70, woman ? 66 : 61]]), w: [5, 5.4, tied ? 1.6 : 3.4, 0], quiet: 0.4 });
    if (tied && woman && fringe !== "slick") for (const s of [-1, 1]) fall.push({ spine: smooth([[...Q(s * 58, 26)], [...edge(s, -4, 58)], [...edge(s, -1.6, 80)], [...edge(s, -5.6, 97)]] as unknown as Pt[], false), w: [1.6, 2.6, 2.4, 0], quiet: 0 });
  }

  const capPoly = (): P[] => {
    const low = shaved ? 50 : falls ? 60 : 51;
    // hair cut close can't be seen round the far temple
    const yOf = (s: number) => (shaved && s * R.yaw > 0 ? lerp(low, 25, Math.min(1, Math.abs(R.yaw) * 3)) : low);
    const inset = shaved ? -1.4 : 0;
    const out: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const y = lerp(yOf(-1), top - inset, Math.sin((i / 8) * (Math.PI / 2)));
      out.push([...edge(-1, inset, y), i ? 0 : 1] as unknown as Pt);
    }
    for (let i = 7; i >= 0; i--) {
      const y = lerp(yOf(1), top - inset, Math.sin((i / 8) * (Math.PI / 2)));
      out.push([...edge(1, inset, y), i ? 0 : 1] as unknown as Pt);
    }
    out.push([...Q(75, yOf(1)), 1] as unknown as Pt);
    for (const th of [69, 62, 46, 30, 14, 0, -14, -30, -46, -62, -69]) out.push([...Q(th, Math.abs(th) === 69 ? Math.min(42, yOf(Math.sign(th)) - 1) : line(th), 0.99)] as unknown as Pt);
    out.push([...Q(-75, yOf(-1)), 1] as unknown as Pt);
    return smooth(out);
  };

  // --- curls and coils -----------------------------------------------------------------------

  /** A cloud of curls: loose spirals of different sizes, or (tight) a soft round mass with a coily grain. */
  const cloud = (list: [number, number, number][], back: boolean, tight: boolean, under?: Mask) => {
    const at = list.map(([x, y, r], i) => ({ c: R.H(x, y), r: r * k * (tight ? 0.92 + hash(i, 71) * 0.16 : 0.82 + hash(i, 71) * 0.42) }));
    const body = hatCut(union([...(under ? [under] : []), ...at.map((b, i) => g.mask(oval(b.c[0], b.c[1], b.r, b.r * (tight ? 0.96 : 0.86), hash(i, 72) * 3)))]));
    g.paint(body, M.hair, { tone: back ? SHADE : BASE });
    if (!back) {
      g.shade(g.away(body, 9 * k, 6 * k), M.hair, SHADE);
      if (tight) g.shade(g.away(body, 4 * k, 3 * k), M.hair, DEEP);
    }
    if (!some) return body;
    const arcOf = (c: P, r0: number, r1: number, a0: number, a1: number, flip: number): P[] =>
      Array.from({ length: 13 }, (_, j) => {
        const a = lerp(a0, a1, j / 12);
        const r = lerp(r0, r1, j / 12);
        return [c[0] + Math.cos(a) * r * flip, c[1] + Math.sin(a) * r * 0.88] as P;
      });
    if (tight) {
      // coils too small to follow: little hooks of shade and light all over, light on the lit side
      const xs = at.map((b) => b.c[0]);
      const ys = at.map((b) => b.c[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v, i) => v + (i % 2 ? 9 : -9) * k);
      const step = (F.fine ? 4.6 : 6) * k;
      let n = 0;
      for (let y = y0; y < y1; y += step * 0.8)
        for (let x = x0; x < x1; x += step) {
          n++;
          const c: P = [x + (hash(n, 73) - 0.5) * step * 1.1, y + (hash(n, 74) - 0.5) * step];
          const r = (1.5 + hash(n, 75) * 1.1) * k;
          const lit = (x - x0) / (x1 - x0) + (y - y0) / (y1 - y0) < 0.75;
          const tone = back ? DEEP : hash(n, 76) < (lit ? 0.42 : 0.1) ? LIGHT : hash(n, 77) < 0.5 ? DEEP : SHADE;
          const a = hash(n, 78) * 6;
          g.shade(g.stroke(arcOf(c, r, r * 0.8, a, a + 3.4, 1), [0.3, 0.95, 0.3].map((v) => v * k)).and(body), M.hair, tone);
        }
      return body;
    }
    for (const [i, b] of at.entries()) {
      const flip = hash(i, 9) > 0.5 ? 1 : -1;
      const turn = -0.5 + hash(i, 10) * 1.3;
      // the lower edge of the curl, winding in to its middle
      g.shade(g.stroke(arcOf(b.c, b.r * 0.98, b.r * 0.3, turn, turn + 5.4, flip), [0.2, 1.2, 1.1, 0.7, 0.2].map((v) => v * k)).and(body), M.hair, DEEP);
      if (F.fine) {
        g.shade(g.stroke(arcOf(b.c, b.r * 0.66, b.r * 0.5, 3.5, 5, 1), [0.2, 1.7, 0.2].map((v) => v * k)).and(body), M.hair, back ? DEEP : hash(i, 12) > 0.3 ? LIGHT : SHADE);
        if (!back && hash(i, 13) > 0.7) g.shade(g.stroke(arcOf(b.c, b.r * 0.7, b.r * 0.66, 3.9, 4.5, 1), 1 * k).and(body), M.hair, SHINE);
      }
    }
    return body;
  };
  const topR = crown === "coily" ? 1 : 0;
  const afro = (): [number, number, number][] => {
    const out: [number, number, number][] = [];
    const rad = 49 + vol * 2.4;
    for (let ring = 0; ring < 3; ring++) {
      const n = [17, 14, 9][ring];
      const r = rad * [0.92, 0.68, 0.4][ring];
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.9 + (1.2 + (ring === 0 ? 0.24 : 0.1)) * (i / (n - 1))) - (ring === 0 ? 0.37 : 0.16);
        out.push([cx * 1.3 + Math.cos(a) * r * 1.0, 30 + Math.sin(a) * r * 0.94, 8.6 + hash(i, ring) * 2.6]);
      }
    }
    return out;
  };

  /** A ringlet: one ribbon of hair winding down, each turn lit on its left, that narrows to its end. */
  const ringlet = (s: P[], r: number, back: boolean, seed: number) => {
    const spots = even(s, r * 1.02 * k);
    const at = spots.map((q, i) => {
      const t = i / Math.max(1, spots.length - 1);
      const w = r * k * (0.9 + hash(i, seed + 81) * 0.2) * (t > 0.7 ? 1 - (t - 0.7) * 2.1 : 1);
      return { x: q[0] + (hash(i, seed + 82) - 0.5) * r * 0.3 * k, y: q[1], w, h: r * 0.82 * k, t };
    });
    if (at.length < 2) return;
    const m = hatCut(union(at.map((b) => g.mask(oval(b.x, b.y, b.w, b.h, -0.34)))));
    g.paint(m, M.hair, { tone: back ? SHADE : BASE });
    g.shade(g.away(m, r * 0.62 * k, 0), HAIR, back ? DEEP : SHADE);
    if (o.tips) {
      const from = at[Math.floor(at.length * 0.62)].y;
      g.recolour(m.where((_x, y) => g.dy(y) > from), M.hair, M.tips);
    }
    if (!some) return;
    for (const [i, b] of at.entries()) {
      // the ribbon passes in front from the upper right to the lower left
      const line: P[] = smooth([[b.x + b.w * 1.05, b.y - b.h * 0.1], [b.x + b.w * 0.3, b.y + b.h * 0.42], [b.x - b.w * 0.5, b.y + b.h * 0.72], [b.x - b.w * 1.05, b.y + b.h * 0.6]], false);
      if (i < at.length - 1) g.shade(g.stroke(line, [0.8, 1.2, 0.9, 0.4].map((v) => v * k)).and(m), HAIR, back ? LINE : DEEP);
      if (F.fine && !back && hash(i, seed + 83) > 0.2) g.shade(g.stroke(smooth([[b.x - b.w * 0.74, b.y + b.h * 0.22], [b.x - b.w * 0.3, b.y - b.h * 0.02], [b.x + b.w * 0.22, b.y - b.h * 0.42]], false), [0.3, 1.7, 0.3].map((v) => v * k)).and(m), HAIR, hash(i, seed + 84) > 0.75 ? SHINE : LIGHT);
    }
  };

  /** Rope-like strands (locs, box braids): narrow, all alike, with a tick at every turn. */
  const rope = (s: P[], r: number, back: boolean, braided: boolean) => {
    const seed = Math.round(s[s.length - 1][0] * 7);
    const l: Lock = { spine: s, w: [r, r, r, r * 0.9, r * 0.5] };
    const m = hatCut(g.mask(shapeOf(l)));
    g.paint(m, M.hair, { tone: back ? SHADE : BASE, lineTone: back ? LINE : DEEP });
    g.shade(g.away(m, r * 0.7 * k, 0), M.hair, back ? DEEP : SHADE);
    if (some)
      for (const [n, q] of even(s.slice(Math.floor(hash(seed) * 4)), (braided ? 3.6 : 5.4) * k).entries()) {
        const w = r * 0.95 * k;
        const lean = (braided && n % 2 ? -1 : 1) * 1.1 * k;
        g.shade(g.stroke([[q[0] - w, q[1] - lean], [q[0] + w, q[1] + lean]], 0.8 * k).and(m), M.hair, back ? LINE : SHADE);
        if (F.fine && !back && n % 3 === 1) g.shade(g.stroke([[q[0] - r * 0.34 * k, q[1] + 1.2 * k], [q[0] - r * 0.34 * k, q[1] + 2.6 * k]], 1 * k).and(m), M.hair, LIGHT);
      }
    tip(l, 0.66);
  };

  // --- tails, buns and braids ------------------------------------------------------------------

  const band = (at: P, rx: number, ry: number, rot = 0) => {
    const m = hatCut(g.mask(oval(at[0], at[1], rx * k, ry * k, rot)));
    g.paint(m, o.tieMat);
    g.shade(g.away(m, 1, 1), o.tieMat, SHADE);
  };
  const tail = (from: P, list: P[], w: number[], seed: number, back = true) => {
    if (tex === "coily" || (tex === "curly" && list.length > 1)) {
      const s = smooth([[...from], ...list.map((q) => [...q])] as unknown as Pt[], false);
      for (const d of [-0.55, 0.5, 0]) ringlet(s.map((q, i) => { const n = normalAt(s, i); const f = Math.max(...w) * d * k * Math.min(1, i / 8); return [q[0] + n[0] * f, q[1] + n[1] * f] as P; }), Math.max(...w) * 0.5, back, seed + d * 10);
      return;
    }
    let spine = smooth([[...from], ...list.map((q) => [...q])] as unknown as Pt[], false);
    if (tex === "wavy") spine = wave(spine, 3.2, 36, seed);
    const main: Lock = { spine, w, quiet: 0.1 };
    // three strands side by side, ending apart
    const parts: Lock[] = [-1, 1, 0].map((d, j) => ({
      spine: spine.map((q, i) => {
        const n = normalAt(spine, i);
        const t = i / (spine.length - 1);
        const f = d * widthAt(w, t) * 0.62 + d * t * t * 2.6 * k;
        return [q[0] + n[0] * f, q[1] + n[1] * f] as P;
      }).slice(0, spine.length - Math.floor((j === 2 ? 0 : 0.08 + hash(seed, j) * 0.1) * spine.length)),
      w: w.map((v, i) => (i === w.length - 1 ? 0 : v * 0.56)),
      quiet: 0.16,
    }));
    let m = g.mask(shapeOf({ spine: spine.slice(0, Math.floor(spine.length * 0.8)), w }));
    for (const q of parts) m = m.or(g.mask(shapeOf(q)));
    m = hatCut(m);
    g.paint(m, M.hair, { tone: BASE });
    g.shade(g.away(m, Math.max(...w) * 0.7 * k, 0), M.hair, SHADE);
    for (const [i, q] of parts.entries()) detail(q, m, false, seed + i);
    if (F.fine) shineOn(spine, main, m);
    for (const q of [main, ...parts]) tip(q);
  };
  const shineOn = (spine: P[], l: Lock, m: Mask) => {
    const i = Math.floor(spine.length * 0.26);
    const n = normalAt(spine, i);
    for (let j = -2; j <= 2; j++) {
      const w = widthAt(l.w, 0.26) * (j / 2.6);
      const q = spine[i + Math.abs(j) - 1] ?? spine[i];
      g.shade(g.stroke([[q[0] + n[0] * w, q[1] + n[1] * w - 3 * k], [q[0] + n[0] * w, q[1] + n[1] * w + (3 + hash(j, 5) * 3) * k]], [0.4 * k, 1.5 * k, 0.4 * k]).and(m), HAIR, LIGHT);
    }
  };
  const bun = (x: number, y: number, r: number) => {
    const c = R.H(x, y);
    if (tex === "coily" || tex === "curly") {
      const list: [number, number, number][] = [];
      for (let i = 0; i < 11; i++) list.push([x + Math.cos(i * 0.571) * r * 0.78, y + Math.sin(i * 0.571) * r * 0.7, r * 0.42]);
      for (let i = 0; i < 5; i++) list.push([x + Math.cos(i * 1.26) * r * 0.36, y + Math.sin(i * 1.26) * r * 0.34, r * 0.42]);
      cloud(list, false, true);
      return;
    }
    const m = hatCut(g.mask(smooth([[-r, 1], [-r * 0.7, -r * 0.66], [0, -r * 0.92], [r * 0.74, -r * 0.62], [r, 2], [r * 0.6, r * 0.76], [0, r * 0.86], [-r * 0.66, r * 0.72]].map(([a, b]) => [...R.H(x + a, y + b)] as unknown as Pt))));
    g.paint(m, M.hair);
    g.shade(g.away(m, r * 0.5 * k, r * 0.4 * k), M.hair, SHADE);
    // wound round
    const swirl = (a0: number, a1: number, rr: number, tone: number, w: number) =>
      g.shade(
        g.stroke(
          Array.from({ length: 14 }, (_, i) => {
            const a = lerp(a0, a1, i / 13);
            const q = r * lerp(rr, rr * 0.55, i / 13);
            return [c[0] + Math.cos(a) * q * k, c[1] + Math.sin(a) * q * 0.86 * k] as P;
          }),
          [0.3 * k, w * k, 0.4 * k],
        ).and(m),
        M.hair,
        tone,
      );
    if (some) {
      swirl(2.6, 6.6, 0.86, DEEP, 1.2);
      swirl(-0.4, 3.4, 0.62, DEEP, 1.1);
    }
    if (F.fine) {
      swirl(3.5, 4.9, 0.8, LIGHT, 1.8);
      swirl(3.2, 5.4, 0.42, SHADE, 1);
    }
    if (o.tips) g.recolour(m.where((_x, y2) => g.dy(y2) < c[1] - r * 0.2 * k), M.hair, M.tips);
  };
  /** A plait: pairs of plump turns down a line, each over the last, a band and a tuft. */
  const plait = (s: P[], r: number, front: boolean) => {
    const spots = even(s, r * 0.74 * k);
    const last = s[s.length - 1];
    const tuft = g.mask(smooth([[last[0] - r * 0.4 * k, last[1] - 2 * k], [last[0] - r * 0.72 * k, last[1] + r * 1.1 * k], [last[0] - r * 0.2 * k, last[1] + r * 2 * k, 1], [last[0] + r * 0.1 * k, last[1] + r * 1.5 * k], [last[0] + r * 0.5 * k, last[1] + r * 1.9 * k, 1], [last[0] + r * 0.66 * k, last[1] + r * 0.9 * k], [last[0] + r * 0.4 * k, last[1] - 2 * k]]));
    g.paint(tuft, o.tips ? M.tips : M.hair, { tone: front ? BASE : SHADE });
    g.shade(g.away(tuft, r * 0.4 * k, 0), HAIR, front ? SHADE : DEEP);
    g.paint(g.mask(shapeOf({ spine: s, w: [r * 0.5, r * 0.5, r * 0.4] })), M.hair, { tone: SHADE });
    for (const [j, q] of spots.entries()) {
      const n = normalAt(spots, j);
      const side = j % 2 ? 1 : -1;
      const size = r * (1 - (j / spots.length) * 0.22);
      const c: P = [q[0] + n[0] * side * size * 0.36 * k, q[1] + n[1] * side * size * 0.36 * k];
      const dir = Math.atan2(n[1], n[0]);
      const m = g.mask(oval(c[0], c[1], size * 0.88 * k, size * 0.6 * k, dir + side * -0.62));
      g.paint(m, o.tips && j > spots.length * 0.6 ? M.tips : M.hair, { tone: front ? BASE : SHADE });
      g.shade(g.away(m, size * 0.5 * k, size * 0.3 * k), HAIR, front ? SHADE : DEEP);
      if (F.fine && front) {
        const a = dir + side * -0.62;
        g.shade(g.stroke([[c[0] - Math.cos(a) * size * 0.5 * k, c[1] - Math.sin(a) * size * 0.5 * k - size * 0.16 * k], [c[0] + Math.cos(a) * size * 0.2 * k, c[1] + Math.sin(a) * size * 0.2 * k - size * 0.2 * k]], [0.4 * k, 1.5 * k, 0.4 * k]).and(m), HAIR, LIGHT);
      }
    }
    band(last, r * 0.56, r * 0.36);
  };

  const tieAt: P[] = [];
  const B = -Math.sign(R.yaw || 1);
  const pony = Math.abs(R.yaw) < 0.2 ? 1 : B;

  // --- the two layers ---------------------------------------------------------------------------

  const back = () => {
    if (crown === "bald") return;
    if (tex === "coily" && crown === "coily") {
      cloud(afro().map(([x, y, r]) => [x, y + 3, r + 1]), true, true);
      return;
    }
    // the back of the head, seen past the neck when turned
    if (!shaved || tie) {
      const t = Math.abs(R.yaw);
      const nape = falls ? 90 : woman ? 86 : 82;
      const m = hatCut(g.mask(smooth([[...edge(-1, 0, 30)], [...edge(-1, 0.4, 52)], [...edge(-1, -3 - (R.yaw < 0 ? 12 * t : 0), 70)], [...edge(-1, -13 - (R.yaw < 0 ? 12 * t : 0), nape)], [...edge(1, -13 - (R.yaw > 0 ? 12 * t : 0), nape)], [...edge(1, -3 - (R.yaw > 0 ? 12 * t : 0), 70)], [...edge(1, 0.4, 52)], [...edge(1, 0, 30)]] as unknown as Pt[])));
      g.paint(m, M.hair, { tone: SHADE });
      if (some) for (let i = 0; i < 9; i++) g.shade(g.stroke([Q(-80 + i * 20, 48), Q((-80 + i * 20) * 0.8, 84)], 0.8 * k).and(m), M.hair, DEEP);
    }
    if (tie === "ponyHigh" || tie === "puff") {
      const a = R.H(cx + pony * 14, 0);
      if (tie === "puff") bun(cx + pony * 6, -14, 24);
      else {
        if (o.hatLine !== null) {
          // under a hat it's tied lower
          const y = o.hatLine + 16;
          tail(R.H(cx + pony * 34, y), [R.H(cx + pony * 49, y + 1), R.H(cx + pony * 57, y + 34), R.H(cx + pony * 50, y + 82), R.H(cx + pony * 53, y + 116)], [4, 9.6, 12, 9, 0], 3);
          band(R.H(cx + pony * 38, y), 4.4, 5.4, 0.2);
          return;
        }
        tail(a, [R.H(cx + pony * 30, -13), R.H(cx + pony * 50, 8), R.H(cx + pony * 57, 52), R.H(cx + pony * 50, 104), R.H(cx + pony * 53, 140)], [4, 10, 13, 11.6, 7.4, 0], 3);
        band(R.H(cx + pony * 17, -4.4), 5.4, 5, 0.4);
        tieAt.push(R.H(cx + pony * 17, -4.4));
      }
    }
    if (tie === "ponySide") {
      tail(R.H(cx + 34, 40), [R.H(cx + 50, 41), R.H(cx + 57, 74), R.H(cx + 52, 114), R.H(cx + 54, 146)], [4, 9.6, 12, 9, 0], 5);
      band(R.H(cx + 38.6, 40), 4.4, 5.4, 0.2);
      tieAt.push(R.H(cx + 38.6, 34));
    }
    if (tie === "ponyLow") {
      const x = cx + B * (Math.abs(R.yaw) < 0.2 ? 0 : 20);
      tail(R.H(x, 74), [R.H(x + B * 8, 88), R.H(x + B * 15, 112), R.H(x + B * 13, 142), R.H(x + B * 17, 168)], [4, 9, 10.6, 8, 0], 6);
      band(R.H(x + B * 3, 80), 5, 4);
    }
    if (tie === "twin" || tie === "twinLow")
      for (const s of [-1, 1]) {
        const y = tie === "twin" ? Math.max(22, (o.hatLine ?? 0) + 14) : 66;
        const e = tie === "twin" ? 2 : -3;
        tail(edge(s, e - 3, y), [edge(s, e + 13, y - 1), edge(s, e + 20, y + 32), edge(s, e + 14, y + 80), edge(s, e + 18, y + 118)], [3.4, 9.6, 11.6, 8.8, 0], 8 + s);
        band(edge(s, e + 1, y), 4, 5.4, s * 0.2);
        tieAt.push(edge(s, e + 1, y));
      }
    if (tie === "bunLow") bun(cx + B * (Math.abs(R.yaw) < 0.2 ? 0 : 33), 72, 16);
    if (tie === "mullet") {
      const list: Lock[] = [];
      for (let i = 0; i < 7; i++) {
        const u = -1 + i / 3;
        list.push({ spine: smooth([[...R.H(cx + u * 24, 62)], [...R.H(cx + u * 32, 92)], [...R.H(cx + u * 38 + (i % 2 ? 3 : -2), 116 + hash(i, 8) * 14)]] as unknown as Pt[], false), w: [8, 8.4, 5, 0], quiet: 0.2 });
      }
      massOf(list, true);
    }
    if (tex === "locs" && (falls || tie === "topKnot") && !tie) {
      for (let i = 0; i < 9; i++) rope(smooth([[...R.H(cx - 36 + i * 9, 50)], [...R.H(cx - 40 + i * 10, 90)], [...R.H(cx - 42 + i * 10.4, long - 4 + hash(i, 2) * 8)]] as unknown as Pt[], false), 4, true, p.cut === "box");
      return;
    }
    if (falls && curlyMass) {
      for (const [j, u] of [-1, 1, -0.7, 0.7, -0.36, 0.36, 0].entries()) ringlet(smooth([[...R.H(cx + u * 34, 44)], [...R.H(cx + u * 47, 82)], [...R.H(cx + u * 46, (82 + long) / 2)], [...R.H(cx + u * 42, long - 4 + hash(j, 4) * 8)]] as unknown as Pt[], false), 9.4, true, j);
      return;
    }
    if (falls && length !== "ear") {
      // a curtain of hair behind the shoulders, its end in points
      const list: Lock[] = [];
      const n = long > 150 ? 9 : 8;
      const spread = length === "chin" ? 33 : length === "shoulder" ? 39 : 41;
      for (let i = 0; i < n; i++) {
        const u = -1 + (2 * i) / (n - 1);
        let spine = smooth([[...R.H(cx + u * 32, 46)], [...R.H(cx + u * spread, 80)], [...R.H(cx + u * (spread + (long > 120 ? 4 : 0)), lerp(80, long, 0.6))], [...R.H(cx + u * (spread - (length === "chin" ? 5 : 2)) + (hash(i, 3) - 0.5) * 6, long + (hash(i, 21) - 0.4) * (long > 120 ? 14 : 6) - (p.cut === "choppy" ? hash(i, 23) * 14 : 0))]] as unknown as Pt[], false);
        if (tex === "wavy") spine = wave(spine, 3, 36, i * 1.7);
        list.push({ spine, w: [8, 9, 9, 7.4, 0], quiet: 0.2 });
      }
      massOf(list, true);
    }
  };

  /** Several locks as one shape, then each one's detail. */
  const massOf = (list: Lock[], behind: boolean, extra?: Mask) => {
    let m = extra ?? new Mask(g.w, g.h);
    for (const l of list) m = m.or(g.mask(shapeOf(l)));
    m = hatCut(m);
    g.paint(m, M.hair, { tone: behind ? SHADE : BASE });
    for (const [i, l] of list.entries()) detail(l, m, behind, i + (behind ? 40 : 0));
    for (const l of list) tip(l);
    return m;
  };

  const front = () => {
    if (crown === "bald") {
      g.shade(g.stroke(S([[-34, 6], [-22, 2], [-8, 2]]), [1.2 * k, 3.4 * k, 1.2 * k]), M.skin, LIGHT);
      g.shade(g.stroke(S([[-27, 5], [-20, 3.4]]), 1.6 * k), M.skin, SHINE);
      return;
    }
    if (crown === "coily" && topR) {
      const list = afro().filter(([x, y]) => y < 26 || Math.abs(x - cx) > 33);
      const hairline = g.mask(smooth([...[-66, -52, -34, -14, 6, 26, 44, 60].map((th) => [...Q(th, line(th) - 1, 0.99)] as unknown as Pt), [...Q(68, 74)] as unknown as Pt, [...R.H(0, 120)] as unknown as Pt, [...Q(-68, 74)] as unknown as Pt]));
      const skin = hairline.where((_x, _y, i) => g.mat[i] !== 0 && g.mat[i] !== M.hair);
      if (tex === "locs") {
        for (let i = 0; i < 15; i++) {
          const th = -98 + i * 14;
          const s = Math.sign(th || 1);
          const u = Math.abs(th) / 98;
          rope(smooth([[...Q(th * 0.5, 4)], [...Q(th * 0.86, 0 - (1 - u) * 13, 1.05)], [...R.H(cx + s * u * 52, lerp(-22, 34, u ** 1.4) + hash(i, 4) * 6)]] as unknown as Pt[], false), 3.8, false, false);
        }
        const cap = hatCut(g.mask(capPoly()));
        g.paint(cap, M.hair, { line: (_x, y) => y > R.H(0, 14)[1] });
        for (let i = 0; i < 12; i++) rope(S([[-66 + i * 12, line(-66 + i * 12) - 1], [(-66 + i * 12) * 0.9, 9], [(-66 + i * 12) * 0.6, 0]]), 3.4, false, false);
        return;
      }
      // keep the face clear
      const save = skin.where(() => true);
      const mats: [number, number, number][] = [];
      save.each((_x, _y, i) => mats.push([i, g.mat[i], g.tone[i]]));
      cloud(list, false, true);
      for (const [i, a, b] of mats) {
        g.mat[i] = a;
        g.tone[i] = b;
        g.tex[i] = 0;
      }
      g.cast(g.where(M.hair).where((_x, y) => g.dy(y) < R.H(0, 40)[1]), 0, 3.4 * k, M.skin);
      const rimmed = g.rim(save.where((_x, _y, i) => g.mat[i] === M.skin), 1);
      rimmed.each((x, y, i) => {
        if (g.mat[i - g.w] === M.hair) g.tone[i] = DEEP;
        void x;
        void y;
      });
      return;
    }

    const cap = capPoly();
    if (crown === "buzz" || crown === "fade" || crown === "mohawk" || crown === "fauxhawk" || crown === "balding") {
      // shaved sides: the skin tinted with the hair, darker towards the top
      let m = hatCut(g.mask(cap));
      if (crown === "balding") m = m.minus(g.mask(smooth([[...Q(-80, 4)], [...Q(-60, -14)], [...Q(0, -20)], [...Q(60, -14)], [...Q(80, 4)], [...Q(66, 34)], [...Q(40, 40)], [...Q(-40, 40)], [...Q(-66, 34)]] as unknown as Pt[])));
      const cut = crown === "buzz";
      g.paint(m, cut || crown === "balding" ? M.hair : M.shorn, { tone: cut || crown === "balding" ? BASE : SHADE, line: (x, y) => cut || crown === "balding" || y < R.H(0, 40)[1] || x < 0 });
      g.shade(g.away(m, 6 * k, 0), [M.hair, M.shorn], cut ? SHADE : DEEP);
      if (some) {
        const y0 = R.H(0, 26)[1];
        const y1 = R.H(0, 52)[1];
        m.each((x, y, i) => {
          if (g.tone[i] === LINE) return;
          const down = clamp((g.dy(y) - y0) / (y1 - y0), 0, 1);
          if (!cut && crown !== "balding") {
            // the fade: lighter towards the ears
            const r = hash(x, y);
            if (r < down * 1.1) g.tone[i] = Math.min(LIGHT, g.tone[i] + (down > 0.6 ? 2 : 1));
          } else if (F.fine && hash(x, y) < (vol < 0 ? 0.4 : 0.16)) g.tone[i] = g.tone[i] === BASE ? SHADE : BASE;
        });
        if (cut) g.shade(g.stroke(S([[-34, 6], [-20, 0], [0, -1]]), [1, 4.4, 1].map((v) => v * k)).where((x, y) => (x + y) % 2 === 0), M.hair, LIGHT);
      }
      if (crown === "balding") {
        g.shade(g.stroke(S([[-34, 6], [-22, 2], [-8, 2]]), [1.2 * k, 3.4 * k, 1.2 * k]), M.skin, LIGHT);
        g.shade(g.stroke(S([[-27, 5], [-20, 3.4]]), 1.6 * k), M.skin, SHINE);
      }
      if (cut || crown === "balding") return;
      const topLocks: Lock[] = [];
      if (crown === "mohawk" || crown === "fauxhawk") {
        // a crest from the hairline back over the crown: the back stands tallest, the front lies over it
        const tall = crown === "mohawk";
        const half = tall ? 10 : 19;
        const f = Q(0, line(0) + 1);
        const b = R.H(cx + yaw * 0.12, top + 3);
        for (const [row, n] of [5, 4, 3].entries()) {
          const v = 1 - row / 2;
          for (let i = 0; i < n; i++) {
            const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
            const bx = lerp(f[0], b[0], v) + u * half * k * lerp(0.4, 0.95, v);
            const by = lerp(f[1] - 2 * k, b[1] + Math.abs(u) * 3 * k, v);
            const h = (tall ? [32, 25, 17][row] : [16, 14, 12][row]) * (1 - Math.abs(u) * 0.3) + hash(i, row + 5) * 4;
            const dx = tall ? u * [13, 8, 4][row] + 1 : u * 12 + 5;
            topLocks.push({ spine: smooth([[bx, by], [bx + dx * 0.3 * k, by - h * 0.5 * k], [bx + dx * k, by - h * k]], false), w: tall ? [6, 7.4, 5, 0] : [7, 8, 5.4, 0], quiet: 0.25 });
          }
        }
        const strip = g.mask(smooth([[f[0] - half * 0.62 * k, f[1] - 1 * k], [b[0] - half * 1.1 * k, b[1] + 5 * k], [b[0], b[1] - 4 * k], [b[0] + half * 1.1 * k, b[1] + 5 * k], [f[0] + half * 0.62 * k, f[1] - 1 * k], [f[0], f[1] + 1.6 * k]]));
        const m3 = massOf(topLocks, false, strip);
        g.cast(m3, 1 * k, 2.4 * k, [M.skin, M.shorn]);
        return;
      }
      // a fade with hair left on top
      const lift = 4 + vol * 1.6;
      const lid = g.mask(smooth([[...Q(-60, 25)], [...edge(-1, -1.4, 17)], ...[-27, -14, 1, 15, 28].map((x) => [...R.H(cx + x, dome(x) - lift * (1 - (x / 36) ** 2))] as unknown as Pt), [...edge(1, -1.4, 17)], [...Q(60, 25)], [...Q(34, line(34) + 1)], [...Q(0, line(0) + 1.4)], [...Q(-34, line(34) + 1)]] as unknown as Pt[]));
      if (curlyMass) {
        const list: [number, number, number][] = [];
        for (let i = 0; i < 9; i++) list.push([cx + yaw * 0.14 - 27 + i * 6.8, 13 - Math.cos(((i - 4) / 4) * 1.2) * 17, 8 + hash(i, 2) * 2]);
        for (let i = 0; i < 7; i++) list.push([cx + yaw * 0.26 - 22 + i * 7.4, 13 + (i % 2) * 3, 7.4]);
        cloud(list, false, false, lid);
        g.cast(g.where(M.hair), 0, 3 * k, M.skin);
        return;
      }
      if (tie === "topKnot") bun(cx + pony * 5, -14, 14);
      const m2 = massOf(locks, false, lid);
      capDetail(m2, tie === "topKnot" ? "back" : fringe === "side" || fringe === "longSide" || fringe === "curtain" ? "part" : "texture");
      g.cast(m2, 0, 3 * k, M.skin);
      return;
    }

    if (curlyMass) {
      // a cap of curls, more round the edges, ringlets at the sides
      const base = hatCut(g.mask(cap));
      g.cast(base, 0, 4 * k, M.skin);
      g.paint(base, M.hair);
      const list: [number, number, number][] = [];
      const big = woman && falls;
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * (0.96 + 1.08 * (i / 14));
        list.push([cx + Math.cos(a) * (wide + 1 + vol), 30 + Math.sin(a) * (34 + thick * 0.4 + vol), 8.4 + hash(i, 1) * 2.4]);
      }
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (1.02 + 0.96 * (i / 10));
        list.push([cx + yaw * 0.12 + Math.cos(a) * 26, 26 + Math.sin(a) * 21, 8.6]);
      }
      if (fringe !== "middle") for (const [i, th] of [-54, -40, -25, -10, 6, 22, 38, 54].entries()) {
        const drop = fringe === "short" ? 7 : fringe === "open" ? 0 : Math.abs(th) > 30 ? (th * R.yaw > 0 ? 3 : 8) : fringe === "curtain" ? 2 : 6;
        const q = [cx + Rx(30) * 0.97 * Math.sin(((th + yaw) * Math.PI) / 180), line(th) - 2 + drop + hash(i, 6) * 3] as const;
        list.push([q[0], q[1], 7.6]);
      }
      else for (const s of [-1, 1]) for (const [i, u] of [14, 28, 42, 54].entries()) list.push([cx + Rx(30) * 0.97 * Math.sin(((s * u + yaw) * Math.PI) / 180), 10 + i * 7, 7.6]);
      if (falls) {
        for (const s of [-1, 1]) {
          const end = long - 6;
          for (const [j, off] of [5, -3, 1].entries()) ringlet(smooth([[...edge(s, off - 6, 34)], [...edge(s, off + 1, 64)], [...edge(s, off + (big ? 4 : 1), lerp(64, end, 0.55))], [...edge(s, off, end - j * 9)]] as unknown as Pt[], false), 8, false, j + s);
        }
      } else for (const s of [-1, 1]) for (const [y, off] of [[44, 0], [54, -1], ...(length === "ear" ? [[64, -2], [72, -3]] : [])]) list.push([cx + s * (wide + off - 2), y, 7]);
      cloud(list.filter(([x, y]) => !(y > 36 && Math.abs(x - cx - yaw * 0.3) < 26)), false, false);
      return;
    }

    if (tex === "locs") {
      const m = hatCut(g.mask(cap));
      g.cast(m, 0, 4 * k, M.skin);
      g.paint(m, M.hair);
      g.shade(g.away(m, 7 * k, 0), M.hair, SHADE);
      const back2 = tie === "topKnot" || tie === "manBun" || tie === "bunTop";
      if (back2)
        for (let i = 0; i < 12; i++) {
          const th = -82 + i * 15;
          rope(S([[th, line(clamp(th, -62, 62)) + (Math.abs(th) > 62 ? 10 : 0)], [th * 0.72, 8], [th * 0.3, -3]]), 4, false, p.cut === "box");
        }
      else
        for (const s of [-1, 1]) {
          const far = s * R.yaw > 0 ? Math.abs(R.yaw) * 6.4 : 0;
          // the ones at the back first; the front ones fall beside the face
          for (let i = 6; i >= 0; i--) {
            const u = i / 6;
            const off = lerp(-8, 9, u) + far * (1 - u * 0.7);
            rope(smooth([[...Q(s * 2, -2 + u)], [...Q(s * lerp(15, 62, u), lerp(13, 3, u), 1.02)], [...Q(s * lerp(52, 88, u), lerp(30, 24, u), 1.03)], [...edge(s, off, 62)], [...edge(s, off + 1.6, lerp(62, long, 0.5))], [...edge(s, off + (i % 2 ? 2.4 : 0.4), long - 10 + hash(i, s + 3) * 14)]] as unknown as Pt[], false), 3.7, false, p.cut === "box");
          }
        }
      if (tie === "topKnot") {
        for (const [i, a] of [-0.9, 0.9, -0.45, 0.45, 0].entries()) rope(smooth([[...R.H(cx, -4)], [...R.H(cx + Math.sin(a) * 15, -20)], [...R.H(cx + Math.sin(a) * 24, -16 + Math.abs(a) * 12 + i)]] as unknown as Pt[], false), 4, false, false);
        band(R.H(cx, -5), 8, 4);
      } else if (tie) bun(cx + pony * 5, -13, 16);
      return;
    }

    // --- straight and wavy hair
    const spikes: Lock[] = [];
    if (crown === "spiky" || crown === "messy") {
      if (crown === "spiky")
        for (let i = 0; i < 11; i++) {
          const a = lerp(-1.36, 1.36, i / 10) + (hash(i, 41) - 0.5) * 0.2;
          const bx = cx + Math.sin(a) * (wide - 3);
          const by = 38 - Math.cos(a) * (38 - top - 3);
          const h = 13 + hash(i, 42) * 9;
          spikes.push({ spine: smooth([[...R.H(cx + Math.sin(a) * wide * 0.66, 38 - Math.cos(a) * (38 - top) * 0.66)], [...R.H(bx + Math.sin(a + 0.1) * h * 0.3, by - Math.cos(a + 0.1) * h * 0.3)], [...R.H(bx + Math.sin(a + 0.2) * h, by - Math.cos(a + 0.2) * h)]] as unknown as Pt[], false), w: [7, 7.8, 4.4, 0], quiet: 0.35 });
        }
      else
        // tufts lying this way and that over the crown, only their tips lifting off it
        for (const [i, [a, dir, h]] of ([[-1.3, -1, 9], [-0.95, -1, 7], [1.32, 1, 10], [1.02, 1, 7], [-0.6, -1, 11], [0.7, 1, 11], [-0.24, -1, 7], [0.42, 1, 7], [0.06, 1, 12]] as const).entries()) {
          const bx = cx + Math.sin(a) * (wide - 4);
          const by = 38 - Math.cos(a) * (38 - top - 4);
          const d = a + dir * 0.95;
          const from = a - dir * 0.5;
          spikes.push({ spine: smooth([[...R.H(cx + Math.sin(from) * wide * 0.62, 38 - Math.cos(from) * (38 - top) * 0.66)], [...R.H(cx + Math.sin(a - dir * 0.14) * (wide - 5), 38 - Math.cos(a - dir * 0.14) * (38 - top - 5))], [...R.H(bx + Math.sin(d) * h, by - Math.cos(d) * h)]] as unknown as Pt[], false), w: [6, 9 + hash(i, 45) * 2, 6, 0], quiet: 0.5 });
        }
    }
    let crest: Mask | null = null;
    if (crown === "quiff" || crown === "pomp") {
      const pomp = crown === "pomp";
      const x = cx + yaw * 0.3;
      const up = pomp ? 19 : 15;
      const rise = (v: number) => dome(v) - up * Math.max(0, 1 - ((v - 3) / 34) ** 2);
      crest = g.mask(smooth([[...Q(-58, 26)], [...edge(-1, 0.4, 20)], ...[-31, -22, -10, 4, 17, 27, 33].map((v) => [...R.H(x + v, rise(v))] as unknown as Pt), [...edge(1, 0.4, 20)], [...Q(58, 26)], [...Q(30, line(30) + 1)], [...Q(0, line(0) + 1)], [...Q(-30, line(-30) + 1)]] as unknown as Pt[]));
      // swept up from the forehead and over to one side
      const list = pomp ? [[-42, -27], [-26, -15], [-9, -3], [9, 9], [27, 21], [43, 30]] : [[-44, -29], [-30, -19], [-14, -8], [2, 3], [18, 14], [33, 24], [46, 32]];
      for (const [i, [th, tx]] of list.entries()) {
        const h = pomp ? -2 : 3 + hash(i, 44) * 7 - Math.abs(tx) * 0.06;
        const lean = pomp ? 2 : 3 + i * 1.1;
        const q = Q(th, 9);
        const y = rise(tx);
        spikes.push({ spine: smooth([[...Q(th, line(th) + 1)], [lerp(q[0], R.H(x + tx, 0)[0], 0.4), q[1]], [...R.H(x + tx * 0.97, y + 9)], [...R.H(x + tx + lean, y - h)]] as unknown as Pt[], false), w: pomp ? [5, 8, 7.6, 3] : [5, 8, 7, 0], quiet: 0.12 });
      }
    }
    if (tie === "bunTop" || tie === "manBun" || tie === "topKnot") bun(cx + pony * (tie === "manBun" ? 13 : 3), tie === "manBun" ? -5 : -15, tie === "bunTop" ? 17 : 13);
    if (tie === "halfUp") {
      bun(cx + pony * 5, -11, woman ? 13 : 12);
    }
    if (tie === "spaceBuns") for (const s of [-1, 1]) bun(cx + s * 28, -7, 14);

    const capMask = g.mask(cap);
    // the sides first, then the cap with the fringe over them
    let all = capMask;
    if (crest) all = all.or(crest);
    for (const l of [...fall, ...spikes, ...locks]) all = all.or(g.mask(shapeOf(l)));
    all = hatCut(all);
    // the shadow of the fringe on the forehead, and of the sides on the cheeks
    g.cast(all.where((_x, y) => g.dy(y) < R.H(0, 84)[1]), 0.6 * k, 4.2 * k, [M.skin, M.blush, M.mark, M.shorn]);
    g.cast(all.where((_x, y) => g.dy(y) > R.H(0, 84)[1]), 1.6 * k, 2.6 * k);
    g.paint(all, M.hair);
    g.shade(g.away(all, 6.4 * k, 0).and(capMask), M.hair, SHADE);
    capDetail(all, crest ? "sides" : crown === "slick" || fringe === "slick" || tied ? "back" : crown === "messy" || crown === "spiky" || fringe === "short" ? "texture" : "part");
    for (const [i, l] of fall.entries()) detail(l, all, false, i + 60);
    for (const [i, l] of spikes.entries()) detail(l, all, false, i + 80);
    for (const [i, l] of locks.entries()) detail(l, all, false, i + 20, false);
    if (!crest) ring(all);
    for (const l of [...fall, ...spikes, ...locks]) tip(l);
    if (tie === "spaceBuns" || tie === "bunTop") tieAt.push(R.H(cx, -6));

    if (tie === "braidSide") {
      const s = R.yaw < 0 ? 1 : -1;
      plait(smooth([[...edge(s, -7, 60)], [...edge(s, 0, 86)], [...edge(s, -4, 116)], [...edge(s, -9, 158)], [...edge(s, -9, 188)]] as unknown as Pt[], false), 9.4, true);
    }
    if (tie === "braids") for (const s of [-1, 1]) plait(smooth([[...edge(s, -7, 60)], [...edge(s, 1, 90)], [...edge(s, 1, 124)], [...edge(s, -3, 172)]] as unknown as Pt[], false), 8, true);
  };

  /** Lines over the crown: from the parting down, or combed back, or ruffled. */
  const capDetail = (m: Mask, kind: "part" | "back" | "texture" | "sides") => {
    if (!some) return;
    const n = F.fine ? 13 : 8;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const th = lerp(-86, 86, u);
      let path: P[];
      if (kind === "back") path = S([[th, Math.abs(th) > 62 ? 50 : line(th) + 1], [th * 0.84, 14], [th * 0.5 + pony * 4, 2], [th * 0.2 + pony * 10, top + 1]]);
      else if (kind === "texture") path = S([[th * 0.7 + hash(i, 51) * 14, 6 + hash(i, 52) * 10], [th * 0.86 + 5, 14 + hash(i, 53) * 12], [th + 8, 24 + hash(i, 54) * 16]]);
      else if (kind === "sides") {
        if (Math.abs(th) < 44) continue;
        path = S([[th * 0.8, 14], [th, 30], [th * 1.02, 48]]);
      } else path = S([[part + (th - part) * 0.06, top + 1.6], [part + (th - part) * 0.55, 6], [part + (th - part) * 0.92, 24], [th, 46]]);
      flows.push({ path: (t) => path[Math.floor(t * (path.length - 1))], w: 1 });
      const strong = i % 3 === 0;
      g.shade(g.stroke(path.slice(0, Math.floor(path.length * (strong ? 1 : 0.7 + hash(i, 55) * 0.3))), [0.5, strong ? 1.1 : 0.8, 0.3].map((v) => v * k)).and(m), M.hair, strong ? DEEP : SHADE);
    }
    if (kind === "part" && !tied && crown !== "fade" && fringe !== "blunt" && fringe !== "wispy" && o.hatLine === null) {
      // the parting itself
      g.shade(g.stroke(S([[part, top + 0.6], [part, 4], [part + (part ? 1 : 0), fringe === "parted" ? 15 : 8]]), [0.7 * k, 1.3 * k, 0.5 * k]).and(m), M.hair, LINE);
    }
  };

  /** The band of shine round the head: a row of brush strokes at one height, longer and shorter. */
  const ring = (m: Mask) => {
    if (!some || o.hatLine !== null) return;
    const n = F.fine ? 26 : 13;
    for (let i = 0; i < n; i++) {
      const th = lerp(-78, 62, (i + 0.5) / n);
      const u = (th + yaw) / 90;
      if (Math.abs(u) > 0.96) continue;
      const mid = 13.5 + 13 * u * u + (hash(i, 61) - 0.5) * 2.4;
      const len = (3 + hash(i, 62) * 4.6) * (1 - Math.abs(u + 0.25) * 0.6);
      if (hash(i, 63) < 0.16) continue;
      const lean = (th - part) * 0.02;
      const s = g.stroke([Q(th - lean, mid - len), Q(th, mid), Q(th + lean, mid + len)], [0.3, F.fine ? 2.3 : 2, 0.3].map((v) => v * k)).and(m);
      g.shade(s, HAIR, LIGHT);
      if (F.fine && hash(i, 64) > 0.5 && u < 0.35) g.shade(g.stroke([Q(th, mid - len * 0.5), Q(th, mid + len * 0.4)], [0.2, 1, 0.2].map((v) => v * k)).and(m), HAIR, SHINE);
    }
  };

  return { back, front, tieAt };
}

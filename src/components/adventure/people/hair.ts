/**
 * Hair: locks that grow from the parting, follow the round of the skull and
 * hang from its sides, so the whole style turns with the head. What's behind
 * (the back of the hair, tails and buns) is drawn before the body; the rest
 * goes on after the face as one big shape with pointed ends. Inside it there
 * are few lines: each clump has a wedge of shade down one side and a line that
 * is heaviest where clumps part and fades towards the roots, and one band of
 * shine runs round the crown.
 *
 * Skull places: th in degrees round from the front (right is positive), y in
 * head units (0 crown, 100 chin).
 */
import type { HairBandP, HairP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, hash, lerp, oval, smooth, smoothstep, table, type Art, type P, type Pt } from "./canvas";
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

const LEN: Record<NonNullable<HairP["length"]>, number> = { crop: 52, ear: 72, chin: 107, shoulder: 136, chest: 178, waist: 246 };

export interface Hair {
  back: () => void;
  front: () => void;
  /** Drawn over everything on the head (a fringe falls over glasses' arms, a bow sits on a tail). */
  tieAt: P[];
}

export function makeHair(g: Art, R: Rig, F: Face, p: HairP, o: { tips: boolean; mid: HairBandP["band"] | null; hatLine: number | null; tieMat: number }): Hair {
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
  const thick = (crown === "flat" || crown === "slick" ? 3 : crown === "volume" ? 8 : crown === "pomp" ? 5 : crown === "fade" ? 5 : crown === "messy" ? 6 : 5) + vol + (woman && !tie && (length === "chin" || length === "shoulder" || length === "chest" || length === "waist") ? 1.6 : 0);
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

  /** A lock's own detail: a wedge of shade down its right side, and the line of that edge, heaviest at the tip. */
  const detail = (l: Lock, body: Mask, back: boolean) => {
    const n = l.spine.length;
    if (n < 4) return;
    const m = g.mask(shapeOf(l)).and(body);
    const [a, b] = sides(l);
    const right = a[n >> 1][0] > b[n >> 1][0] ? a : b;
    const from = Math.floor(n * Math.max(l.quiet ?? 0.3, 0.36));
    const inner = right.slice(from).map((q, i) => {
      const c = l.spine[from + i];
      const f = 0.9 * smoothstep((i / (n - from)) * 1.8);
      return [lerp(q[0], c[0], f), lerp(q[1], c[1], f)] as P;
    });
    g.shade(g.mask([...right.slice(from), ...inner.reverse()]).and(m), HAIR, back ? DEEP : SHADE);
    if (some) g.shade(g.stroke(right.slice(from), [0.2, 0.7, 1.1, 1.2].map((v) => v * k)), HAIR, back ? LINE : DEEP);
  };

  /** A place on the crown: `a` round from its top (−π/2 left, π/2 right), `out` units off the edge of the hair. */
  const crownAt = (a: number, out = 0): P => R.H(cx + yaw * 0.08 + Math.sin(a) * (wide + out), 42 - Math.cos(a) * (42 - top + out));

  /** Pointed tufts over the crown, [where, how tall, which way it leans]: each swells on one side and is hollow on the other. */
  type Tuft = readonly [number, number, number];
  const tufts = (list: readonly Tuft[], from: number, to: number) => {
    const n = list.length;
    const between = (i: number) => (i <= 0 ? from : i >= n ? to : (list[i - 1][0] + list[i][0]) / 2);
    const pts: Pt[] = [];
    const cuts: P[][] = [];
    const wedges: P[][] = [];
    for (const [i, [a, h, lean]] of list.entries()) {
      const a0 = between(i);
      const a1 = between(i + 1);
      const tipA = a + lean;
      const up = lean >= 0;
      const swell = crownAt(lerp(a0, tipA, up ? 0.34 : 0.55), h * (up ? 0.68 : 0.36));
      const hollow = crownAt(lerp(tipA, a1, up ? 0.45 : 0.66), h * (up ? 0.36 : 0.68));
      const point = crownAt(tipA, h);
      const foot = crownAt(a1, i === n - 1 ? 0 : -1.5);
      pts.push([...crownAt(a0, i ? -1.5 : 0), i ? 1 : 0] as unknown as Pt, [...swell] as unknown as Pt, [...point, 1] as unknown as Pt, [...hollow] as unknown as Pt);
      if (i) cuts.push(smooth([[...crownAt(a0, -1)], [...crownAt(a0 - lean * 0.35, -8)], [...crownAt(a0 * 0.94 - lean * 0.8, -17)]] as unknown as Pt[], false));
      wedges.push(smooth([[...point, 1], [...hollow], [...foot, 1], [...crownAt(lerp(a, a1, 0.35) - lean * 0.4, -9), 1], [...crownAt(lerp(a, tipA, 0.5), h * 0.3)]] as unknown as Pt[]));
    }
    pts.push([...crownAt(to), 1] as unknown as Pt, [...R.H(cx + 18, 26), 1] as unknown as Pt, [...R.H(cx - 18, 26), 1] as unknown as Pt);
    return { mask: g.mask(smooth(pts)), cuts, wedges };
  };
  const drawTufts = (t: ReturnType<typeof tufts>, m: Mask) => {
    for (const w of t.wedges) g.shade(g.mask(w).and(m), HAIR, SHADE);
    if (some) for (const c of t.cuts) g.shade(g.stroke(c, [1.2, 0.9, 0.2].map((v) => v * k)).and(m), HAIR, DEEP);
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

  /** The second colour in a band round the head (or lower down), level like a ring, its edges in points along the strands. */
  const middle = () => {
    if (!o.mid) return;
    const end = tied ? (length === "crop" ? 150 : 170) : long;
    // where the lengths end, or their ends take a colour of their own
    const ends = o.tips ? lerp(60, end, 0.6) - 6 : end - 4;
    const crop = !falls && !tied;
    const round: [number, number] = crop ? [9, 28] : [13, 39];
    const lower = (from: number, to: number): [number, number] => (crop ? [22, 40] : [lerp(40, ends, from), lerp(40, ends, to)]);
    const bands = o.mid === "ring" ? [round] : o.mid === "two" ? (crop ? [round] : [round, lower(0.34, 0.72)]) : o.mid === "low" ? [lower(0.3, 0.8)] : [[round[0], crop ? 40 : lerp(40, ends, 0.55)] as [number, number]];
    const hair = g.where(M.hair);
    for (const [b, [from, to]] of bands.entries()) {
      const jag = Math.min(4.4, (to - from) * 0.22);
      // strands of all widths, some running further than others
      const rim = (y: number, seed: number) => {
        const pts: P[] = [];
        for (let x = cx - 90, i = 0; x < cx + 90; i++) {
          // (it bends round the head, a little lower at the front)
          const bend = y < 60 ? 3.4 * (1 - Math.min(1, Math.abs(x - cx - yaw * 0.4) / 40) ** 2) - 1.4 : 0;
          pts.push(R.H(x, y + bend + (i % 2 ? jag : -jag) * (0.15 + hash(i, seed) ** 1.6 * 1.2)));
          x += 1.6 + hash(i, seed + 5) * 3.6;
        }
        return pts;
      };
      g.recolour(g.mask([...rim(from, 71 + b), ...rim(to, 83 + b).reverse()]).and(hair), M.hair, M.mid);
    }
  };

  // --- the shape of the style ------------------------------------------------------------

  const locks: Lock[] = [];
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

  // the sides, in front of the shoulders: each one sheet of hair, not separate ropes
  const fall: Lock[] = [];
  interface Sheet {
    side: number;
    poly: P[];
    cuts: P[][];
    /** A place on it: across (0 the outer edge, 1 the inner) and down. */
    at: (u: number, y: number) => P;
    end: number;
  }
  const sheets: Sheet[] = [];
  const sway = (y: number, side: number) => (tex === "wavy" ? 3.1 * smoothstep((y - 40) / 34) * Math.sin(((y - 40) / 40) * Math.PI * 2 + (side > 0 ? 0.5 : 2.4)) : 0);
  /** `points` are the ends, from the outer edge in: [across, how much shorter]. */
  const sheet = (side: number, end: number, points: readonly (readonly [number, number])[], notch: number, spread: number, tuck: number, flicks: number[] = []) => {
    // on the far side of a turned face, hair stays clear of the eye
    const far = side * R.yaw > 0 ? Math.abs(R.yaw) * 6.4 : 0;
    const low = end > 90;
    const outer = low ? ([[12, -0.4], [28, 0.4], [50, 2.4], [82, spread], [lerp(82, end, 0.55), spread + 0.8], [end, tuck]] as const) : ([[12, -0.4], [30, 0.2], [50, 0.8], [end, tuck]] as const);
    const inner = low ? ([[12, -24], [26, -16 + far * 0.4], [44, -11.4 + far], [70, -11.4 + far], [96, -13.5 + far * 0.4], [lerp(96, end, 0.6) + 0.5, -14], [end + 1, -10 + tuck]] as const) : ([[12, -24], [26, -15 + far * 0.4], [44, -10 + far], [end, -8 + far + tuck * 0.4]] as const);
    const at = (u: number, y: number): P => edge(side, lerp(table(outer, y), table(inner, y), u) + sway(y + u * 5, side) * side, y);
    const tips = points.map(([u, up]) => [u, end - up] as const);
    const pts: Pt[] = [];
    const put = (q: P, c = 0) => pts.push([q[0], q[1], c] as Pt);
    const first = tips[0][1] - notch * 0.9;
    const last = tips[tips.length - 1][1] - notch * 0.9;
    for (let y = 12; y < first; y += 7) {
      const f = flicks.find((v) => Math.abs(v - y) < 3.5);
      if (f) {
        // a shorter layer that turns out at its end
        const q = at(0, f);
        put([q[0] + side * 3.4 * k, q[1] + 2 * k], 1);
        put(at(0.06, f + 1), 1);
      } else put(at(0, y));
    }
    put(at(0, first));
    const cuts: P[][] = [];
    for (const [i, [u, y]] of tips.entries()) {
      put(at(u, y), 1);
      const next = tips[i + 1];
      if (!next) break;
      const vy = Math.min(y, next[1]) - notch;
      const vu = (u + next[0]) / 2;
      put(at(vu, vy), 1);
      const up = lerp(vy, 24, 0.5 + hash(i, side + 4) * 0.22);
      cuts.push(smooth(Array.from({ length: 9 }, (_, j) => [...at(lerp(vu, lerp(vu, 0.5, 0.35), j / 8), lerp(vy, up, j / 8))] as unknown as Pt), false));
    }
    put(at(1, last));
    for (let y = last - 7; y > 24; y -= 7) put(at(1, y));
    put(at(1, 12));
    sheets.push({ side, poly: smooth(pts), cuts, at, end });
  };
  const drawSheets = (all: Mask) => {
    for (const q of sheets) {
      const m = g.mask(q.poly).and(all);
      const w = (q.side > 0 ? 9.4 : 4.4) * k;
      const y0 = R.H(0, 24)[1];
      g.shade(g.side(m, (y) => w * smoothstep((y - y0) / (26 * k))), HAIR, SHADE);
      if (!some) continue;
      for (const [i, c] of q.cuts.entries()) if (F.fine || i === 0) g.shade(g.stroke(c, [1.5, 1.2, 0.8, 0.2].map((v) => v * k)).and(m), HAIR, DEEP);
      // light down the side that faces it
      const y1 = Math.min(q.end - 12, 104);
      if (q.side < 0 && y1 > 66) g.shade(g.stroke(smooth(Array.from({ length: 7 }, (_, j) => [...q.at(0.34, lerp(50, y1, j / 6))] as unknown as Pt), false), [0.2, 2.2, 2.4, 0.2].map((v) => v * k)).and(m), HAIR, LIGHT);
      if (o.tips) {
        const from = lerp(60, q.end, 0.5);
        const zig = Array.from({ length: 9 }, (_, i) => q.at(1.1 - (i / 8) * 1.3, from + (i % 2 ? 9 : -3)));
        g.recolour(g.mask([...zig, q.at(-0.6, q.end + 20), q.at(1.6, q.end + 20)]).and(m), M.hair, M.tips);
      }
    }
  };
  if (falls && !curlyMass && tex !== "locs" && tex !== "coily") {
    const chop = p.cut === "choppy" ? 1 : 0;
    const layers = p.cut === "layers";
    for (const s of [-1, 1]) {
      const j = (n: number, by: number) => (hash(n, s + 7) - 0.5) * by;
      const rough = (list: [number, number][], by: number) => list.map(([u, up], i) => [u, Math.max(0, up + j(i, by) + (chop ? hash(i, s + 9) * by * 1.6 : 0))] as const);
      if (length === "ear") sheet(s, 71, rough([[0.34, 2], [0.86, 0]], 2), 5, 1, -4.6);
      else if (length === "chin") sheet(s, long, chop ? rough([[0.1, 4], [0.4, 0], [0.68, 5], [0.95, 2]], 7) : [[0.2, 1.4], [0.55, 0], [0.88, 2.4]], chop ? 8 : 3.4, 5.4, chop ? 0 : -3.6);
      else if (length === "shoulder") sheet(s, long, rough([[0.1, 7], [0.42, 0], [0.8, 6]], layers || chop ? 9 : 3), 11, 5.6, layers ? 4 : 0.4, layers ? [82, 104] : []);
      else if (length === "chest") sheet(s, long, rough([[0.14, 17], [0.46, 0], [0.82, 18]], chop ? 20 : 8), 20, 6, 1, layers ? [96, 124, 148] : []);
      else sheet(s, long, rough([[0.14, 20], [0.46, 0], [0.82, 22]], 10), 24, 6, 0);
      if (p.cut === "hime") fall.push({ spine: smooth([[...Q(s * 50, 20)], [...edge(s, -9, 44)], [...edge(s, -8.4, 66)], [...edge(s, -8, 87)]] as unknown as Pt[], false), w: [2, 5, 5.4, 5], quiet: 0.3 });
    }
  } else if (!falls && !shaved && tex !== "coily" && !curlyMass) {
    // short sides: a point in front of each ear
    for (const s of [-1, 1]) if (!tied || woman) fall.push({ spine: smooth([[...Q(s * 50, 24)], [...edge(s, -5.2 + (s * R.yaw > 0 ? Math.abs(R.yaw) * 2 : 0), 42)], [...edge(s, -4.4 + (s * R.yaw > 0 ? Math.abs(R.yaw) * 2 : 0), woman ? 68 : 62)]] as unknown as Pt[], false), w: [3, 4.8, tied ? 1.4 : 3, 0], quiet: 0.4 });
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
    const xs = at.map((b) => b.c[0]);
    const right = Math.max(...xs);
    const left = Math.min(...xs);
    for (const [i, b] of at.entries()) {
      // each curl: a line round its lower side, a hook of shade inside, and light on those that face it
      g.shade(g.stroke(arcOf(b.c, b.r * 0.98, b.r * 0.9, -0.2 + hash(i, 10) * 0.5, 2.1 + hash(i, 11) * 0.6, 1), [0.2, 1.2, 1.1, 0.2].map((v) => v * k)).and(body), M.hair, F.fine || back || i % 3 === 0 ? DEEP : SHADE);
      if (!F.fine) continue;
      if (hash(i, 9) > 0.35) g.shade(g.stroke(arcOf(b.c, b.r * 0.6, b.r * 0.34, 0.2, 3.3, 1), [0.2, 1.5, 0.2].map((v) => v * k)).and(body), M.hair, back ? DEEP : SHADE);
      if (!back && (b.c[0] - left) / (right - left || 1) < 0.66 && hash(i, 12) > 0.3) g.shade(g.stroke(arcOf(b.c, b.r * 0.62, b.r * 0.56, 3.5, 4.9, 1), [0.2, 2, 0.2].map((v) => v * k)).and(body), M.hair, LIGHT);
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
      const line: P[] = smooth([[b.x + b.w * 1.05, b.y - b.h * 0.1], [b.x + b.w * 0.3, b.y + b.h * 0.42], [b.x - b.w * 0.36, b.y + b.h * 0.72]], false);
      if (i < at.length - 1) g.shade(g.stroke(line, [1.3, 1.1, 0.2].map((v) => v * k)).and(m), HAIR, back ? LINE : DEEP);
      if (F.fine && !back && i % 2 === 0) g.shade(g.stroke(smooth([[b.x - b.w * 0.74, b.y + b.h * 0.22], [b.x - b.w * 0.3, b.y - b.h * 0.02], [b.x + b.w * 0.22, b.y - b.h * 0.42]], false), [0.3, 1.7, 0.3].map((v) => v * k)).and(m), HAIR, hash(i, seed + 84) > 0.75 ? SHINE : LIGHT);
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
    for (const q of parts) detail(q, m, false);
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
      const list: [number, number, number][] = [];
      for (let y = 40; y < long - 4; y += 12) for (const u of [-1, -0.6, -0.2, 0.2, 0.6, 1]) list.push([cx + u * (y < 60 ? 34 : 42) + (hash(y, u * 5) - 0.5) * 4, y + (hash(u * 9, y) - 0.5) * 5, 9.6]);
      cloud(list, true, false);
      return;
    }
    if (falls && length !== "ear") {
      // a curtain of hair behind the shoulders, its end in points
      const W = length === "chin" ? 36 : length === "shoulder" ? 40 : 41;
      const half = (y: number) => table([[40, 35], [84, W * 0.98], [lerp(84, long, 0.6), W], [long, W * (length === "chin" ? 0.84 : 0.92)]], y);
      const at = (u: number, y: number): P => R.H(cx + u * half(y) + sway(y + u * 9, 1), y);
      const n = long > 150 ? 7 : 6;
      const pts: Pt[] = [];
      const cuts: P[][] = [];
      const stop = (i: number) => long - (length === "chin" ? 3 : 4) - (i % 2 ? 0 : long > 120 ? 9 : 2) - hash(i, 21) * (p.cut === "choppy" ? 12 : 4);
      for (let y = 40; y < long - 12; y += 9) pts.push([...at(-1, y)] as unknown as Pt);
      for (let i = 0; i < n; i++) {
        const u = -0.94 + (1.88 * i) / (n - 1);
        pts.push([...at(u, stop(i)), 1] as unknown as Pt);
        if (i === n - 1) break;
        const v = u + 0.94 / (n - 1);
        const y = Math.min(stop(i), stop(i + 1)) - (long > 120 ? 12 : 4);
        pts.push([...at(v, y), 1] as unknown as Pt);
        cuts.push(smooth([[...at(v, y)], [...at(v * 0.97, lerp(y, 80, 0.4))], [...at(v * 0.9, lerp(y, 70, 0.8))]] as unknown as Pt[], false));
      }
      for (let y = long - 14; y > 40; y -= 9) pts.push([...at(1, y)] as unknown as Pt);
      const m = hatCut(g.mask(smooth(pts)));
      g.paint(m, M.hair, { tone: SHADE });
      // deepest behind the neck, where the head keeps the light off
      const deep = Math.min(long - 6, 118);
      g.shade(g.mask([at(-0.7, 50), at(-0.66, deep - 16), at(-0.5, deep), at(-0.34, deep - 12), at(-0.1, deep + 5), at(0.12, deep - 10), at(0.36, deep + 3), at(0.52, deep - 12), at(0.7, deep), at(0.76, 50)]).and(m), M.hair, DEEP);
      if (some) for (const c of cuts) g.shade(g.stroke(c, [1.3, 1, 0.2].map((v) => v * k)).and(m), M.hair, DEEP);
      if (o.tips) g.recolour(m.where((_x, y) => g.dy(y) > R.H(0, lerp(60, long, 0.62))[1]), M.hair, M.tips);
    }
  };

  /** Several locks as one shape, then each one's detail. */
  const massOf = (list: Lock[], behind: boolean, extra?: Mask) => {
    let m = extra ?? new Mask(g.w, g.h);
    for (const l of list) m = m.or(g.mask(shapeOf(l)));
    m = hatCut(g.neat(m));
    g.paint(m, M.hair, { tone: behind ? SHADE : BASE });
    for (const l of list) detail(l, m, behind);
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
      if (crown === "mohawk" || crown === "fauxhawk") {
        // a crest from the hairline back over the crown
        const tall = crown === "mohawk";
        const t = tall ? tufts([[-0.24, 18, -0.02], [-0.1, 27, 0.02], [0.06, 30, 0.06], [0.2, 23, 0.12]], -0.34, 0.36) : tufts([[-0.5, 7, 0.02], [-0.26, 12, 0.08], [0.02, 15, 0.12], [0.28, 13, 0.14], [0.52, 8, 0.14]], -0.64, 0.7);
        const half = tall ? 0.34 : 0.62;
        const strip = g.mask(smooth([[...Q(tall ? -11 : -30, line(0) + (tall ? 0 : 1)), 1], [...crownAt(-half * 1.05, -8)], [...crownAt(-half, 0), 1], [...crownAt(half, 0), 1], [...crownAt(half * 1.05, -8)], [...Q(tall ? 11 : 30, line(0) + (tall ? 0 : 1)), 1], [...Q(0, line(0) + 3)]] as unknown as Pt[]));
        // the middle of it hangs over nothing: only the strip and what stands on it
        const m3 = hatCut(g.neat(strip.or(t.mask.where((x, y) => g.dy(y) < crownAt(0, -9)[1] + Math.abs(g.dx(x) - crownAt(0)[0]) * 0.2))));
        g.cast(m3, 1 * k, 2.4 * k, [M.skin, M.shorn]);
        g.paint(m3, M.hair);
        g.shade(g.side(m3, () => (tall ? 4 : 8) * k), M.hair, SHADE);
        drawTufts(t, m3);
        if (some) for (const [u, a] of tall ? [[-0.3, -0.17], [0.35, 0.13]] : [[-0.6, -0.38], [-0.15, -0.12], [0.3, 0.16], [0.7, 0.42]]) g.shade(g.stroke(smooth([[...Q(u * (tall ? 11 : 30), line(0) + 1)], [...Q(u * (tall ? 12 : 33) + 1, 8)], [...crownAt(a, -2)]] as unknown as Pt[], false), [0.4, 1.1, 0.8].map((v) => v * k)).and(m3), M.hair, DEEP);
        if (o.tips) g.recolour(t.mask.where((_x, y) => g.dy(y) < crownAt(0, tall ? 8 : 4)[1]).and(m3), M.hair, M.tips);
        ring(m3, tall ? -3 : 0);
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
      const loose = tie !== "topKnot" && fringe === "open" && o.hatLine === null ? tufts([[-0.7, 3, 0.1], [-0.3, 4.6, 0.14], [0.14, 5.4, 0.16], [0.56, 4.4, 0.16], [0.9, 3, 0.14]], -0.95, 1.1) : null;
      const under = p.cut === "lines" ? g.copy() : null;
      let m2 = massOf(locks, false, loose ? lid.or(loose.mask) : lid);
      if (under) {
        // cut away over the ear on the side we see, down to what's under it, for the pattern
        const s = -F.s;
        const bare = g.mask([R.H(s * 25, 27), R.H(s * 34, 17), R.H(s * 60, 13), R.H(s * 60, 130), R.H(s * 25, 130)]);
        g.restore(bare, under);
        m2 = m2.minus(bare);
        g.shade(g.rim(m2).where((x, y) => bare.has(x - 1, y) || bare.has(x + 1, y) || bare.has(x, y + 1)), M.hair, LINE);
      }
      g.shade(g.side(m2.where((_x, y) => g.dy(y) < R.H(0, 34)[1]), () => 7 * k), M.hair, SHADE);
      capDetail(m2, tie === "topKnot" ? "back" : fringe === "side" || fringe === "longSide" || fringe === "curtain" ? "part" : "texture");
      if (loose) drawTufts(loose, m2);
      if (p.cut === "lines") {
        // a pattern shaved into the side: two lines that bend towards the ear
        const s = -F.s;
        for (const [d, w] of [[0, 1.5], [4.4, 1.1]] as const) g.paint(g.stroke([R.H(s * 37, 30 + d), R.H(s * 31, 33.4 + d), R.H(s * 28.6, 39 + d)], w * k).where((_x, _y, i) => g.mat[i] === M.shorn && g.tone[i] !== LINE), M.skin, { line: false });
      }
      ring(m2);
      g.cast(m2, 0, 3 * k, M.skin);
      return;
    }

    if (curlyMass) {
      // a cap of curls, more round the edges, ringlets at the sides
      const base = hatCut(g.mask(cap));
      g.cast(base, 0, 4 * k, M.skin);
      g.paint(base, M.hair);
      const list: [number, number, number][] = [];
      for (let i = 0; i < 15; i++) {
        const a = Math.PI * (0.96 + 1.08 * (i / 14));
        list.push([cx + Math.cos(a) * (wide + 1 + vol), 31 + Math.sin(a) * (31 + thick * 0.4 + vol), 8.4 + hash(i, 1) * 2.4]);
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
          const far = s * R.yaw > 0 ? Math.abs(R.yaw) * 9 : 0;
          const end = long - 8;
          // loose ends first, then the mass they come out of
          for (const [j, [off, up]] of ([[7, 6], [-6, 9], [1, 0]] as const).entries()) ringlet(smooth([[...edge(s, off, lerp(60, end, 0.5))], [...edge(s, off + 1.4, lerp(60, end, 0.8))], [...edge(s, off - 1, end - up)]] as unknown as Pt[], false), 7.6, false, j + s);
          const n = Math.max(2, Math.round((end - 52) / 12));
          for (let i = 0; i <= n; i++) {
            const y = lerp(38, end - 12, i / n);
            const out = 8 * Math.sin(lerp(0.35, 2.5, i / n)) + (hash(i, s + 3) - 0.5) * 5;
            list.push([cx + s * (Rx(Math.min(y, 80)) + out), y + (hash(i, s + 4) - 0.5) * 6, 8.6 + hash(i, s + 5) * 4]);
            if (i) list.push([cx + s * (Rx(Math.min(y, 80)) + out - 10 + far), y + 5 + (hash(i, s + 6) - 0.5) * 5, 7 + hash(i, s + 9) * 3]);
            if (i % 2) list.push([cx + s * (Rx(Math.min(y, 80)) + out + 8), y + 3, 5.4]);
          }
        }
      } else for (const s of [-1, 1]) for (const [y, off] of [[44, 0], [54, -1], ...(length === "ear" ? [[64, -2], [72, -3]] : [])]) list.push([cx + s * (wide + off - 2), y, 7]);
      cloud(list.filter(([x, y]) => !(y > 36 && Math.abs(x - cx - yaw * 0.3) < (y > 96 ? 20 : 27))), false, false);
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
        for (const [i, a] of [-1, 1, -0.7, 0.72, -0.4, 0.42, -0.1, 0.14].entries()) rope(smooth([[...R.H(cx, -5)], [...R.H(cx + a * 13, -22 + Math.abs(a) * 5)], [...R.H(cx + a * 27, -13 + Math.abs(a) * 4)], [...R.H(cx + a * 33, 4 + (i % 3) * 3 - (1 - Math.abs(a)) * 12)]] as unknown as Pt[], false), 4, false, false);
        band(R.H(cx, -5), 8, 4);
      } else if (tie) bun(cx + pony * 5, -13, 16);
      return;
    }

    // --- straight and wavy hair
    const j = (n: number) => (hash(n, 41) - 0.5) * 0.08;
    let crest: ReturnType<typeof tufts> | null = null;
    /** Lines that sweep up the front of a quiff, from the forehead into the gaps between tufts. */
    const sweeps: P[][] = [];
    let roll: Mask | null = null;
    let lip: Mask | null = null;
    if (o.hatLine !== null) crest = null;
    else if (crown === "spiky") crest = tufts([[-1.3, 9, -0.2], [-0.96, 13, -0.16], [-0.62, 15, -0.08], [-0.26, 17, 0.02 + j(1)], [0.1, 18, 0.08], [0.46, 16, 0.12 + j(2)], [0.82, 14, 0.16], [1.18, 11, 0.2], [1.44, 7, 0.22]], -1.5, 1.6);
    else if (crown === "messy") crest = tufts(woman ? [[-1.02, 2.4, -0.2], [-0.5, 3.6, -0.2], [0, 4.6, 0.26], [0.5, 3.8, 0.26], [1.02, 3.2, 0.24]]
        : fringe === "wispy" || fringe === "choppy" ? [[-1.2, 3, -0.2], [-0.78, 4.4, -0.22], [-0.2, 5, 0.26], [0.22, 7, 0.28], [0.74, 4.4, 0.24], [1.18, 4, 0.22]]
          : [[-1.24, 3.4, -0.2], [-0.94, 6, -0.18], [-0.44, 5, 0.2], [-0.1, 9, 0.26], [0.42, 6.4, 0.26], [0.7, 8, 0.28], [1.2, 5, 0.24]], -1.4, 1.48);
    else if (crown === "quiff") {
      crest = tufts([[-1.02, 4, 0.12], [-0.66, 10, 0.2], [-0.28, 16, 0.26], [0.1, 20, 0.28], [0.48, 17, 0.28], [0.86, 11, 0.24], [1.18, 5, 0.18]], -1.3, 1.4);
      for (const [th, a, out] of [[-40, -0.5, 2], [-20, -0.12, 4], [2, 0.24, 3], [24, 0.6, 0]] as const) sweeps.push(smooth([[...Q(th, line(th) + 1)], [...Q(th * 0.9 + 4, 8)], [...crownAt(a, out)]] as unknown as Pt[], false));
    } else if (crown === "pomp") {
      // one smooth roll, tallest towards the side it's combed from
      const lift = (a: number) => 19 * Math.max(0, Math.cos(clamp((a + 0.06) * 1.5, -1.57, 1.57))) ** 0.7;
      roll = g.mask(smooth([...Array.from({ length: 13 }, (_, i) => { const a = lerp(-1.32, 1.36, i / 12); return [...crownAt(a, lift(a))] as unknown as Pt; }), [...R.H(cx + 20, 28)] as unknown as Pt, [...R.H(cx - 20, 28)] as unknown as Pt]));
      // the underside of the roll, and the hair wound over it
      lip = g.mask(smooth([[...Q(-54, line(-54) + 1), 1], [...Q(-42, 10)], [...Q(-12, 5)], [...Q(20, 6)], [...Q(46, 14)], [...Q(56, line(56)), 1], [...Q(20, line(20) + 2)], [...Q(-20, line(-20) + 2)]] as unknown as Pt[]));
      for (const [a, u, b, v] of [[-0.62, -4, 0.78, -2], [-0.34, 7, 0.6, 3], [-0.06, 14, 0.36, 9]] as const) sweeps.push(smooth([[...crownAt(a, u)], [...crownAt(lerp(a, b, 0.4), Math.max(u, v) + 3)], [...crownAt(b, v)]] as unknown as Pt[], false));
    } else if (fringe === "parted" && !tied) {
      // lifted at the parting and combed across
      const lift = (a: number) => (4.6 + vol) * Math.max(0, Math.sin(clamp((a + 0.72) / 1.9, 0, 1) * Math.PI)) ** 0.6;
      roll = g.mask(smooth([...Array.from({ length: 11 }, (_, i) => { const a = lerp(-0.74, 1.3, i / 10); return [...crownAt(a, lift(a))] as unknown as Pt; }), [...R.H(cx + 18, 24)] as unknown as Pt, [...R.H(cx - 18, 24)] as unknown as Pt]));
    }
    if (tie === "bunTop" || tie === "manBun" || tie === "topKnot") bun(cx + pony * (tie === "manBun" ? 13 : 3), tie === "manBun" ? -5 : -15, tie === "bunTop" ? 17 : 13);
    if (tie === "halfUp") bun(cx + pony * 5, -11, woman ? 13 : 12);
    if (tie === "spaceBuns") for (const s of [-1, 1]) bun(cx + s * 28, -7, 14);

    // all of it as one shape, its joins tidied
    const capMask = g.mask(cap);
    let all = capMask;
    if (crest) all = all.or(crest.mask);
    if (roll) all = all.or(roll);
    for (const q of sheets) all = all.or(g.mask(q.poly));
    for (const l of [...fall, ...locks]) all = all.or(g.mask(shapeOf(l)));
    all = hatCut(g.neat(all));
    // the shadow of the fringe on the forehead, and of the sides on the cheeks
    g.cast(all.where((_x, y) => g.dy(y) < R.H(0, 84)[1]), 0.6 * k, 4.2 * k, [M.skin, M.blush, M.mark, M.shorn]);
    g.cast(all.where((_x, y) => g.dy(y) > R.H(0, 84)[1]), 1.6 * k, 2.6 * k);
    g.paint(all, M.hair);
    const yb = R.H(0, 30)[1];
    g.shade(g.side(all.where((_x, y) => g.dy(y) < yb + 24 * k), (y) => 7 * k * smoothstep((y - R.H(0, 2)[1]) / (14 * k))).and(capMask.or(roll ?? capMask)), M.hair, SHADE);
    drawSheets(all);
    capDetail(all, crest || roll ? "sides" : crown === "slick" || fringe === "slick" || tied ? "back" : fringe === "short" ? "texture" : "part");
    if (crest) drawTufts(crest, all);
    if (lip) {
      const l2 = (lip as Mask).and(all);
      g.shade(l2, HAIR, SHADE);
      if (some) g.shade(g.stroke(S([[-54, line(-54)], [-42, 10], [-12, 5], [20, 6], [46, 14]]), [0.3, 1.2, 1.2, 0.3].map((v) => v * k)).and(all), HAIR, DEEP);
    }
    if (some) for (const c of sweeps) g.shade(g.stroke(c, [0.4, 1.1, 0.9, 0.2].map((v) => v * k)).and(all), HAIR, DEEP);
    for (const l of fall) detail(l, all, false);
    for (const l of locks) detail(l, all, false);
    ring(all, crown === "quiff" || crown === "pomp" ? -9 : 0);
    // (under a coloured band the fringe keeps its own colour at the ends, so the band shows)
    for (const l of o.mid && o.mid !== "low" && falls ? fall : [...fall, ...locks]) tip(l);
    if (o.tips && crest) g.recolour(crest.mask.where((_x, y) => g.dy(y) < crownAt(0, crown === "messy" ? -1 : 4)[1]).and(all), M.hair, M.tips);
    if (tie === "spaceBuns" || tie === "bunTop") tieAt.push(R.H(cx, -6));

    if (tie === "braidSide") {
      const s = R.yaw < 0 ? 1 : -1;
      plait(smooth([[...edge(s, -7, 60)], [...edge(s, 0, 86)], [...edge(s, -4, 116)], [...edge(s, -9, 158)], [...edge(s, -9, 188)]] as unknown as Pt[], false), 9.4, true);
    }
    if (tie === "braids") for (const s of [-1, 1]) plait(smooth([[...edge(s, -7, 60)], [...edge(s, 1, 90)], [...edge(s, 1, 124)], [...edge(s, -3, 172)]] as unknown as Pt[], false), 8, true);
  };

  /** Lines over the crown, a few and never the whole way: from the parting, or combed back, or ruffled. */
  const capDetail = (m: Mask, kind: "part" | "back" | "texture" | "sides") => {
    if (!some) return;
    const path = (th: number): P[] =>
      kind === "back"
        ? S([[th, Math.abs(th) > 62 ? 50 : line(th) + 1], [th * 0.84, 14], [th * 0.5 + pony * 4, 2], [th * 0.2 + pony * 10, top + 1]])
        : kind === "sides"
          ? S([[th * 0.8, 14], [th, 30], [th * 1.02, 48]])
          : S([[part + (th - part) * 0.06, top + 1.6], [part + (th - part) * 0.55, 6], [part + (th - part) * 0.92, 24], [th, 46]]);
    const draw = (th: number, from: number, to: number, w: number[], tone: number) => {
      const q = path(th);
      g.shade(g.stroke(q.slice(Math.floor(q.length * from), Math.ceil(q.length * to)), w.map((v) => v * k)).and(m), M.hair, tone);
    };
    if (kind === "back") for (const [i, th] of [-74, -50, -28, -6, 16, 38, 60, 78].entries()) draw(th, 0, i % 2 ? 0.42 : 0.72, [1.1, 0.9, 0.2], i % 2 ? SHADE : DEEP);
    else if (kind === "sides") for (const s of [-1, 1]) for (const [i, th] of [58, 74].entries()) draw(s * th, i ? 0.3 : 0.1, 0.9, [0.2, 0.9, 0.7], i ? DEEP : SHADE);
    else if (kind === "texture") {
      for (const [x, y, d] of [[-22, 3, 5], [-7, 1, 6], [9, 3, 7], [24, 8, 6], [-31, 13, 5], [1, 12, 5], [17, 15, 5]] as const) g.shade(g.stroke(smooth([[...Q(x * 1.4, y)], [...Q(x * 1.4 + d * 0.9, y + 3)], [...Q(x * 1.4 + d * 1.3, y + 8)]] as unknown as Pt[], false), [0.3, 1.1, 0.3].map((v) => v * k)).and(m), M.hair, SHADE);
    } else {
      for (const [i, th] of [-82, -64, -46, 44, 62, 80].entries()) if (Math.abs(th - part) > 24) draw(th, 0.08, i % 2 ? 0.5 : 0.8, [0.3, 1, 0.8, 0.2], i % 2 ? SHADE : DEEP);
      // the parting itself
      if (!tied && fringe !== "blunt" && fringe !== "wispy" && o.hatLine === null) g.shade(g.stroke(S([[part, top + 0.6], [part, 4], [part + (part ? 1 : 0), fringe === "parted" ? 15 : 8]]), [0.7 * k, 1.3 * k, 0.5 * k]).and(m), M.hair, LINE);
    }
  };

  /** The shine: one band round the lit side of the crown, its edges in points. */
  const ring = (m: Mask, dy = 0) => {
    if (!some || o.hatLine !== null) return;
    const band = (from: number, to: number, teeth: number, up: number, down: number, seed: number) => {
      const upper: Pt[] = [];
      const lower: Pt[] = [];
      for (let i = 0; i <= teeth * 2; i++) {
        const t = i / (teeth * 2);
        const v = lerp(from, to, t);
        const f = Math.sin(t * Math.PI) ** 0.55;
        const mid = 13 + dy + 13 * (v / 90) ** 2;
        const long2 = i % 2 ? 1 : 0.24;
        upper.push([...Q(v - yaw, mid - up * f * long2 * (0.75 + hash(i, seed) * 0.5)), 1] as unknown as Pt);
        lower.push([...Q(v - yaw + 1, mid + down * f * (i % 2 ? 0.28 : 1) * (0.75 + hash(i, seed + 1) * 0.5)), 1] as unknown as Pt);
      }
      return g.mask([...upper, ...lower.reverse()].map(([x, y]) => [x, y] as P)).and(m);
    };
    const lit = band(-66, 22, 5, 4.6, 5.4, 61).where((_x, _y, i) => g.tone[i] === BASE);
    g.shade(lit, HAIR, LIGHT);
    if (F.fine) g.shade(band(-52, -10, 3, 1.8, 2, 67).and(lit), HAIR, SHINE);
  };

  return {
    back,
    front: () => {
      front();
      middle();
    },
    tieAt,
  };
}

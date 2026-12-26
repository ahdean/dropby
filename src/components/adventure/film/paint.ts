/**
 * Painting pixel pictures in code, for the story's scenery (scenery.ts): a
 * picture is a grid of colours, filled by shapes whose colour may depend on
 * the place (a shade picked from a short list of tones, by light and a little
 * noise). Nothing here needs a browser.
 */

/** A colour as a picture keeps it: alpha, blue, green, red (0 = nothing there). */
export type Ink = number;
export type Paint = Ink | ((x: number, y: number) => Ink);
export type Pt = readonly [number, number];

export const rgba = (r: number, g: number, b: number, a = 255): Ink => ((a << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
export const partsOf = (c: Ink): [number, number, number, number] => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24];
const hexParts = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
export const mixInk = (p: Ink, q: Ink, k: number): Ink => {
  const [a, b] = [partsOf(p), partsOf(q)];
  return rgba(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, Math.round(a[3] + (b[3] - a[3]) * k));
};
export const clear = (c: Ink, a: number): Ink => ((c & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 below `a`, 1 above `b`, smooth between. */
export const step = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

// --- Chance that's the same every time ----------------------------------------------------

/** 0–1 for a pair of whole numbers. */
export function hash(x: number, y = 0, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647 - 57)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const ease = (t: number) => t * t * (3 - 2 * t);
/** Smooth noise along a line, 0–1. */
export function wavy(x: number, seed = 0): number {
  const i = Math.floor(x);
  return lerp(hash(i, 0, seed), hash(i + 1, 0, seed), ease(x - i));
}
/** Smooth noise over a plane, 0–1. */
export function cloudy(x: number, y: number, seed = 0): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  return lerp(lerp(hash(i, j, seed), hash(i + 1, j, seed), u), lerp(hash(i, j + 1, seed), hash(i + 1, j + 1, seed), u), v);
}
/** The same at several sizes at once. */
export const rough = (x: number, y: number, seed = 0, n = 3): number => {
  let [sum, all, k] = [0, 0, 1];
  for (let i = 0; i < n; i++) {
    sum += cloudy(x * 2 ** i, y * 2 ** i, seed + i * 17) * k;
    all += k;
    k /= 2;
  }
  return sum / all;
};
/** A run of chances, one after another. */
export const dice = (seed: number) => {
  let n = 0;
  return () => hash(n++, seed, 91);
};

// --- Tones ----------------------------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** One of a list of tones, dark to light, for a lightness 0–1; `mingle` is how much two neighbours mix in a chequer where they meet (0 none, 1 all the way). */
export function tone(ramp: readonly Ink[], v: number, x = 0, y = 0, mingle = 0): Ink {
  const at = clamp(v) * (ramp.length - 1);
  const i = Math.floor(at);
  const f = at - i;
  const edge = mingle ? 0.5 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * mingle : 0.5;
  return ramp[Math.min(ramp.length - 1, f > edge ? i + 1 : i)];
}

export type Time = "day" | "morning" | "afternoon" | "sunset" | "night" | "dawn";
/** What the light of a time of day does to colours: to dark ones and to light ones. */
const LIGHT: Record<Time, { low: readonly [number, number, number]; high: readonly [number, number, number]; grey: number }> = {
  day: { low: [0.94, 0.97, 1.04], high: [1, 1, 1], grey: 0 },
  morning: { low: [0.86, 0.92, 1.06], high: [1.05, 1, 0.93], grey: 0.04 },
  afternoon: { low: [0.9, 0.82, 0.92], high: [1.08, 0.98, 0.8], grey: 0.02 },
  sunset: { low: [0.56, 0.42, 0.72], high: [1.04, 0.72, 0.56], grey: 0.1 },
  night: { low: [0.2, 0.27, 0.52], high: [0.4, 0.52, 0.82], grey: 0.35 },
  dawn: { low: [0.5, 0.46, 0.76], high: [1.02, 0.78, 0.74], grey: 0.12 },
};
/** The colours of things at a time of day. */
export function lightOf(time: Time) {
  const { low, high, grey } = LIGHT[time];
  const c = (hex: string, a = 1): Ink => {
    const p = hexParts(hex);
    const l = (p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11) / 255;
    const q = p.map((v, i) => clamp(lerp(v, l * 255, grey) * lerp(low[i], high[i], clamp(l * 1.25)), 0, 255));
    return rgba(q[0], q[1], q[2], Math.round(a * 255));
  };
  return { time, c, ramp: (...hexes: string[]): Ink[] => hexes.map((h) => c(h)) };
}
export type Lit = ReturnType<typeof lightOf>;
/** Colours as they are, whatever the time (the sky, lamps, flames). */
export const plain = (...hexes: string[]): Ink[] => hexes.map((h) => rgba(...hexParts(h)));

// --- Pictures ---------------------------------------------------------------------------------

export class Pic {
  readonly px: Uint32Array;
  constructor(readonly w: number, readonly h: number) {
    this.px = new Uint32Array(w * h);
  }
  put(x: number, y: number, c: Ink) {
    x |= 0;
    y |= 0;
    if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const a = c >>> 24;
    if (a === 255) this.px[i] = c;
    else if (this.px[i]) this.px[i] = (mixInk(this.px[i], clear(c, 1), a / 255) & 0xffffff) | (this.px[i] & 0xff000000);
    else this.px[i] = c;
    this.px[i] >>>= 0;
  }
  at(x: number, y: number): Ink {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.px[(y | 0) * this.w + (x | 0)];
  }
  private ink(p: Paint, x: number, y: number) {
    this.put(x, y, typeof p === "number" ? p : p(x, y));
  }
  box(x: number, y: number, w: number, h: number, p: Paint) {
    for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) this.ink(p, i, j);
  }
  /** Everything from one height to another (which may change from column to column). */
  fill(top: number | ((x: number) => number), bottom: number | ((x: number) => number), p: Paint, x0 = 0, x1 = this.w) {
    for (let x = Math.max(0, Math.round(x0)); x < Math.min(this.w, x1); x++) {
      const a = Math.max(0, Math.round(typeof top === "number" ? top : top(x)));
      const b = Math.min(this.h, Math.round(typeof bottom === "number" ? bottom : bottom(x)));
      for (let y = a; y < b; y++) this.ink(p, x, y);
    }
  }
  poly(pts: readonly Pt[], p: Paint) {
    const ys = pts.map((q) => q[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.h - 1, Math.ceil(Math.max(...ys))); y++) {
      const hits: number[] = [];
      const m = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const [a, b] = [pts[i], pts[(i + 1) % pts.length]];
        if (a[1] <= m !== b[1] <= m) hits.push(a[0] + ((m - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) for (let x = Math.round(hits[i]); x < Math.round(hits[i + 1]); x++) this.ink(p, x, y);
    }
  }
  oval(cx: number, cy: number, rx: number, ry: number, p: Paint) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.ink(p, x, y);
  }
  /** A line this thick (it may change along the way: from `w` to `w1`). */
  line(a: Pt, b: Pt, p: Paint, w = 1, w1 = w) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const [x, y, r] = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(w, w1, k)];
      if (r <= 1) this.ink(p, Math.floor(x), Math.floor(y));
      else this.oval(x, y, r / 2, r / 2, p);
    }
  }
  /** Several lines, one after another. */
  path(pts: readonly Pt[], p: Paint, w = 1, w1 = w) {
    for (let i = 0; i + 1 < pts.length; i++) this.line(pts[i], pts[i + 1], p, lerp(w, w1, i / (pts.length - 1)), lerp(w, w1, (i + 1) / (pts.length - 1)));
  }
  /** Another picture put on this one. */
  stamp(o: Pic, x: number, y: number, flip = false) {
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) this.put(Math.round(x) + i, Math.round(y) + j, o.px[j * o.w + (flip ? o.w - 1 - i : i)]);
  }
  /** A thin dark line round everything there is. */
  outline(c: Ink) {
    const edge: number[] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        if (this.px[y * this.w + x]) continue;
        if (this.at(x - 1, y) || this.at(x + 1, y) || this.at(x, y - 1) || this.at(x, y + 1)) edge.push(y * this.w + x);
      }
    for (const i of edge) this.px[i] = c;
    return this;
  }
  /** Change what's there (nothing stays nothing). */
  each(f: (c: Ink, x: number, y: number) => Ink) {
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (this.px[i]) this.px[i] = f(this.px[i], x, y);
      }
    return this;
  }
}

/** A smooth curve through points. */
export function curve(pts: readonly Pt[], n = 8): Pt[] {
  const out: Pt[] = [];
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1) => 0.5 * (2 * a[k] + (b[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
/** The height of a line drawn through points, for any x between them. */
export function through(...pts: Pt[]): (x: number) => number {
  const c = curve(pts, 10);
  return (x) => {
    if (x <= c[0][0]) return c[0][1];
    for (let i = 0; i + 1 < c.length; i++) if (x <= c[i + 1][0]) return lerp(c[i][1], c[i + 1][1], (x - c[i][0]) / Math.max(0.001, c[i + 1][0] - c[i][0]));
    return c[c.length - 1][1];
  };
}

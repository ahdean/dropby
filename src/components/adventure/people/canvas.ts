/**
 * The drawing board for people: shapes given as smooth outlines, filled onto
 * a grid of pixels with no blur, like hand-made pixel art. Each pixel holds a
 * material (skin, hair, top…), a tone (line, deep shade, shade, base, light,
 * shine) and a little texture; colours are only worked out at the end. So
 * shading is cel shading: flat tones with hard edges, and lines in a dark
 * shade of each thing's own colour.
 */
export type P = readonly [number, number];
/** A point of an outline; a third value of 1 makes it a sharp corner. */
export type Pt = readonly [number, number, (0 | 1)?];

export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Pixels for each design unit. */
  scale: number;
}

export const LINE = 0;
export const DEEP = 1;
export const SHADE = 2;
export const BASE = 3;
export const LIGHT = 4;
export const SHINE = 5;

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
};
export const mixP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The same "random" number for the same place, so a picture never changes. */
export function hash(a: number, b = 0): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** A smooth outline (or open curve) through points, as many short lines. */
export function smooth(pts: readonly Pt[], closed = true, steps = 8): P[] {
  const n = pts.length;
  if (n < 3) return pts.map((p) => [p[0], p[1]]);
  const at = (i: number) => pts[((i % n) + n) % n];
  const dir = (i: number): P => {
    if (!closed && (i === 0 || i === n - 1)) return [0, 0];
    const a = at(i - 1);
    const b = at(i + 1);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  const out: P[] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = at(i);
    const p3 = at(i + 1);
    const len = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);
    const d0 = p0[2] ? [0, 0] : dir(i);
    const d1 = p3[2] ? [0, 0] : dir(closed ? (i + 1) % n : i + 1);
    const c1 = [p0[0] + (d0[0] * len) / 3, p0[1] + (d0[1] * len) / 3];
    const c2 = [p3[0] - (d1[0] * len) / 3, p3[1] - (d1[1] * len) / 3];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      out.push([a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]]);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}

/** Something worked out for each height, kept while the height stays the same (pixels are gone through row by row). */
export function byRow<T>(make: (y: number) => T): (y: number) => T {
  let at = NaN;
  let kept: T;
  return (y) => {
    if (y !== at) {
      at = y;
      kept = make(y);
    }
    return kept;
  };
}

/** An ellipse as an outline, turned by `rot` (radians). */
export function oval(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 28): P[] {
  const out: P[] = [];
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

/** A value read from a table of [at, value] rows, smoothly between them. */
export function table(rows: readonly (readonly [number, number])[], at: number): number {
  const n = rows.length;
  if (at <= rows[0][0]) return rows[0][1];
  if (at >= rows[n - 1][0]) return rows[n - 1][1];
  let i = 0;
  while (rows[i + 1][0] < at) i++;
  const x0 = rows[i][0];
  const y0 = rows[i][1];
  const y1 = rows[i + 1][1];
  const h = rows[i + 1][0] - x0;
  // (how steep it is before, here and after)
  const here = (y1 - y0) / h;
  const before = i > 0 ? (y0 - rows[i - 1][1]) / (x0 - rows[i - 1][0]) : 0;
  const after = i + 2 < n ? (rows[i + 2][1] - y1) / (rows[i + 2][0] - rows[i + 1][0]) : 0;
  const slope = (j: number) => {
    const a = j === i ? before : here;
    const b = j === i ? here : after;
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const t = (at - x0) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slope(i + 1);
}

/** Which pixels a shape covers. */
export class Mask {
  readonly d: Uint8Array;
  x0: number;
  y0: number;
  x1 = -1;
  y1 = -1;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8Array(w * h);
    this.x0 = w;
    this.y0 = h;
  }
  get empty() {
    return this.x1 < this.x0;
  }
  has(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[y * this.w + x] === 1;
  }
  set(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.d[y * this.w + x] = 1;
    if (x < this.x0) this.x0 = x;
    if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
  }
  each(fn: (x: number, y: number, i: number) => void) {
    for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0; x <= this.x1; x++) if (this.d[y * this.w + x]) fn(x, y, y * this.w + x);
  }
  where(keep: (x: number, y: number, i: number) => boolean): Mask {
    const m = new Mask(this.w, this.h);
    for (let y = this.y0; y <= this.y1; y++) {
      const row = y * this.w;
      let first = -1;
      let last = -1;
      for (let x = this.x0; x <= this.x1; x++) {
        if (this.d[row + x] === 0 || !keep(x, y, row + x)) continue;
        m.d[row + x] = 1;
        if (first < 0) first = x;
        last = x;
      }
      if (first < 0) continue;
      if (first < m.x0) m.x0 = first;
      if (last > m.x1) m.x1 = last;
      if (y < m.y0) m.y0 = y;
      m.y1 = y;
    }
    return m;
  }
  and(o: Mask) {
    return this.where((_x, _y, i) => o.d[i] === 1);
  }
  minus(o: Mask) {
    return this.where((_x, _y, i) => o.d[i] === 0);
  }
  or(o: Mask): Mask {
    const m = new Mask(this.w, this.h);
    m.d.set(this.d);
    for (let y = o.y0; y <= o.y1; y++) for (let i = y * this.w + o.x0, end = y * this.w + o.x1; i <= end; i++) if (o.d[i]) m.d[i] = 1;
    m.x0 = Math.min(this.x0, o.x0);
    m.y0 = Math.min(this.y0, o.y0);
    m.x1 = Math.max(this.x1, o.x1);
    m.y1 = Math.max(this.y1, o.y1);
    return m;
  }
  /** The same shape moved by whole pixels. */
  shift(dx: number, dy: number): Mask {
    const m = new Mask(this.w, this.h);
    this.each((x, y) => m.set(x + dx, y + dy));
    return m;
  }
}

export interface PaintOptions {
  tone?: number;
  /** Draw the line round it: true (usual), false, or only where this says (in design units). */
  line?: boolean | ((x: number, y: number, px: number, py: number) => boolean);
  /** The tone of the line (LINE usually; DEEP for a quiet seam). */
  lineTone?: number;
}

export class Art {
  readonly w: number;
  readonly h: number;
  readonly S: number;
  readonly mat: Uint8Array;
  readonly tone: Uint8Array;
  /** Texture: towards the next darker (−) or lighter (+) tone, in percent. */
  readonly tex: Int8Array;
  /** How thick lines are, in pixels. */
  readonly lw: number;
  private readonly ox: number;
  private readonly oy: number;

  constructor(view: View, k = 1) {
    this.S = view.scale * k;
    this.w = Math.round(view.w * this.S);
    this.h = Math.round(view.h * this.S);
    this.ox = view.x;
    this.oy = view.y;
    this.mat = new Uint8Array(this.w * this.h);
    this.tone = new Uint8Array(this.w * this.h);
    this.tex = new Int8Array(this.w * this.h);
    this.lw = this.S >= 1.7 ? 2 : 1;
  }

  private readonly kept = new Map<string, Mask>();
  /** A shape that's asked for more than once while a person is drawn: worked out the first time. */
  once(name: string, make: () => Mask): Mask {
    let m = this.kept.get(name);
    if (!m) this.kept.set(name, (m = make()));
    return m;
  }

  /** Design units of a pixel's middle. */
  dx = (px: number) => this.ox + (px + 0.5) / this.S;
  dy = (py: number) => this.oy + (py + 0.5) / this.S;
  /** A length in whole pixels, at least `min`. */
  px = (units: number, min = 0) => Math.max(min, Math.round(units * this.S));

  /** The pixels covered by outlines (all of them together). */
  mask(...polys: (readonly P[])[]): Mask {
    const m = new Mask(this.w, this.h);
    for (const poly of polys) this.fill(m, poly);
    return m;
  }

  private fill(m: Mask, poly: readonly P[]) {
    const n = poly.length;
    if (n < 3) return;
    const X = new Float64Array(n);
    const Y = new Float64Array(n);
    let top = Infinity;
    let bottom = -Infinity;
    for (let i = 0; i < n; i++) {
      X[i] = (poly[i][0] - this.ox) * this.S;
      Y[i] = (poly[i][1] - this.oy) * this.S;
      if (Y[i] < top) top = Y[i];
      if (Y[i] > bottom) bottom = Y[i];
    }
    const from = Math.max(0, Math.floor(top - 0.5));
    const to = Math.min(this.h - 1, Math.ceil(bottom));
    const hits: [number, number][] = [];
    for (let py = from; py <= to; py++) {
      const y = py + 0.5;
      hits.length = 0;
      for (let i = 0; i < n; i++) {
        const j = i + 1 === n ? 0 : i + 1;
        const a = Y[i];
        const b = Y[j];
        if (a <= y === b <= y) continue;
        hits.push([X[i] + ((y - a) / (b - a)) * (X[j] - X[i]), b > a ? 1 : -1]);
      }
      hits.sort((p, q) => p[0] - q[0]);
      let wind = 0;
      for (let k = 0; k < hits.length - 1; k++) {
        wind += hits[k][1];
        if (wind === 0) continue;
        const l = Math.max(0, Math.ceil(hits[k][0] - 0.5));
        const r = Math.min(this.w - 1, Math.ceil(hits[k + 1][0] - 0.5) - 1);
        for (let px = l; px <= r; px++) m.set(px, py);
      }
    }
  }

  /** The pixels of a line through points, its thickness (units) changing along it; never thinner than a pixel. */
  stroke(pts: readonly P[], width: number | readonly number[]): Mask {
    const m = new Mask(this.w, this.h);
    const total = pts.reduce((s, p, i) => (i ? s + dist(p, pts[i - 1]) : 0), 0) || 1;
    let run = 0;
    // a thin line is gathered pixel by pixel, then its doubled corners are taken out, so it's even and never breaks into dots
    let thin: [number, number][] = [];
    const flush = () => {
      for (let i = 0; i < thin.length; i++) {
        const q = thin[i];
        const p = thin[i - 1];
        const n = thin[i + 1];
        if (p && n && (p[0] === q[0]) !== (p[1] === q[1]) && (n[0] === q[0]) !== (n[1] === q[1]) && p[0] !== n[0] && p[1] !== n[1]) {
          thin.splice(i, 1);
          i--;
          continue;
        }
        m.set(q[0], q[1]);
      }
      thin = [];
    };
    const widthAt = (t: number) => {
      if (typeof width === "number") return width;
      const f = t * (width.length - 1);
      const i = Math.min(width.length - 2, Math.floor(f));
      return lerp(width[i], width[i + 1], f - i);
    };
    for (let i = 1; i < pts.length; i++) {
      const len = dist(pts[i - 1], pts[i]);
      const steps = Math.max(1, Math.ceil(len * this.S * 2));
      for (let s = 0; s <= steps; s++) {
        const p = mixP(pts[i - 1], pts[i], s / steps);
        const r = (widthAt((run + (len * s) / steps) / total) * this.S) / 2;
        const cx = (p[0] - this.ox) * this.S;
        const cy = (p[1] - this.oy) * this.S;
        if (r <= 0.05) {
          flush();
          continue;
        }
        if (r <= 0.75) {
          const x = Math.floor(cx);
          const y = Math.floor(cy);
          const l = thin[thin.length - 1];
          if (!l || l[0] !== x || l[1] !== y) thin.push([x, y]);
        } else {
          flush();
          for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) m.set(x, y);
        }
      }
      run += len;
    }
    flush();
    return m;
  }

  /** Put a shape down in a material, with a line round it. */
  paint(m: Mask, mat: number, o: PaintOptions = {}) {
    const tone = o.tone ?? BASE;
    m.each((_x, _y, i) => {
      this.mat[i] = mat;
      this.tone[i] = tone;
      this.tex[i] = 0;
    });
    const line = o.line ?? true;
    if (line === false) return;
    const lt = o.lineTone ?? LINE;
    this.rim(m, this.lw).each((x, y, i) => {
      if (line === true || line(this.dx(x), this.dy(y), x, y)) this.tone[i] = lt;
    });
  }

  /** The outermost pixels of a shape, `n` deep. */
  rim(m: Mask, n = 1): Mask {
    const { d, w, h } = m;
    return m.where((x, y, i) => {
      if (x > 0 && y > 0 && x < w - 1 && y < h - 1) {
        if (d[i - 1] + d[i + 1] + d[i - w] + d[i + w] < 4) return true;
        return n > 1 && d[i - w - 1] + d[i - w + 1] + d[i + w - 1] + d[i + w + 1] < 4;
      }
      if (!m.has(x - 1, y) || !m.has(x + 1, y) || !m.has(x, y - 1) || !m.has(x, y + 1)) return true;
      if (n > 1) return !m.has(x - 1, y - 1) || !m.has(x + 1, y - 1) || !m.has(x - 1, y + 1) || !m.has(x + 1, y + 1);
      return false;
    });
  }

  /** A shape with its outline tidied: one-pixel notches filled and one-pixel spikes taken off, as when parts are joined. */
  neat(m: Mask, times = 1): Mask {
    if (this.lw > 1) return this.plane(this.round(m, 2));
    let a = m;
    for (let k = 0; k < times * this.lw; k++) {
      const b = new Mask(this.w, this.h);
      const { d, w, h } = a;
      for (let y = Math.max(0, a.y0 - 1); y <= Math.min(h - 1, a.y1 + 1); y++)
        for (let x = Math.max(0, a.x0 - 1); x <= Math.min(w - 1, a.x1 + 1); x++) {
          // how many of the eight round it are covered
          let n = 0;
          for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) n += d[v * w + u];
          n -= d[y * w + x];
          if (a.has(x, y) ? n > 2 : n > 4) b.set(x, y);
        }
      a = b;
    }
    return this.plane(a);
  }

  /** What of a shape is at least `r` pixels thick each way from its middle: slivers go, the rest stays as it is. */
  sturdy(m: Mask, r = 1): Mask {
    const core = m.where((x, y) => {
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (!m.has(x + u, y + v)) return false;
      return true;
    });
    const out = new Mask(this.w, this.h);
    core.each((x, y) => {
      for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) out.set(x + u, y + v);
    });
    return this.plane(out);
  }

  /** Corners and dents of a shape eased into curves: each pixel goes with most of those within about `r` of it. */
  round(m: Mask, r: number): Mask {
    if (m.empty) return m;
    const pad = r * 2;
    const [x0, y0] = [m.x0 - pad, m.y0 - pad];
    const w = m.x1 - m.x0 + 1 + pad * 2;
    const h = m.y1 - m.y0 + 1 + pad * 2;
    let a = new Float32Array(w * h);
    let b = new Float32Array(w * h);
    // (a shape cut off by the picture's edge goes on past it)
    for (let y = 0; y < h; y++) {
      const v = clamp(y + y0, 0, this.h - 1);
      for (let x = 0; x < w; x++) a[y * w + x] = m.d[v * this.w + clamp(x + x0, 0, this.w - 1)];
    }
    const blur = (step: number, lines: number, next: number, n: number) => {
      for (let l = 0; l < lines; l++) {
        const o = l * next;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += a[o + clamp(i, 0, n - 1) * step];
        for (let i = 0; i < n; i++) {
          b[o + i * step] = sum;
          sum += a[o + Math.min(n - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step];
        }
      }
      [a, b] = [b, a];
    };
    for (let k = 0; k < 2; k++) {
      blur(1, h, w, w);
      blur(w, w, 1, h);
    }
    const half = (2 * r + 1) ** 4 / 2;
    const out = new Mask(this.w, this.h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] > half) out.set(x + x0, y + y0);
    return out;
  }

  /** Bumps shaved off long edges: a pixel or two standing on one, where the round of a curve only just reaches the next row. */
  private plane(m: Mask): Mask {
    const most = 2 * this.lw;
    const off = new Mask(this.w, this.h);
    // (u, v) along the edge, (p, q) out from it
    const look = (x: number, y: number, u: number, v: number, p: number, q: number) => {
      if (m.has(x + p, y + q) || m.has(x - u, y - v)) return;
      let n = 1;
      while (n <= most && m.has(x + u * n, y + v * n) && !m.has(x + u * n + p, y + v * n + q)) n++;
      if (n > most || m.has(x + u * n, y + v * n)) return;
      for (let i = -2; i < n + 2; i++) if (!m.has(x + u * i - p, y + v * i - q)) return;
      for (let i = 0; i < n; i++) off.set(x + u * i, y + v * i);
    };
    m.each((x, y) => {
      look(x, y, 0, 1, 1, 0);
      look(x, y, 0, 1, -1, 0);
      look(x, y, 1, 0, 0, 1);
      look(x, y, 1, 0, 0, -1);
    });
    return m.minus(off);
  }

  /** Fills the tiny gaps inside a shape (up to `most` square units), where two pieces of it didn't quite meet. */
  solid(m: Mask, most = 8): Mask {
    const w = m.x1 - m.x0 + 1;
    const h = m.y1 - m.y0 + 1;
    if (w < 3 || h < 3) return m;
    const seen = new Uint8Array(w * h);
    const out = new Mask(this.w, this.h).or(m);
    const bare = (x: number, y: number) => m.d[(m.y0 + y) * m.w + m.x0 + x] === 0;
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || !bare(i % w, Math.floor(i / w))) continue;
      const gap = [i];
      let open = false;
      seen[i] = 1;
      for (let k = 0; k < gap.length; k++) {
        const x = gap[k] % w;
        const y = Math.floor(gap[k] / w);
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) open = true;
        for (let k = 0; k < 4; k++) {
          const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0);
          const ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0);
          const n = ny * w + nx;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[n] || !bare(nx, ny)) continue;
          seen[n] = 1;
          gap.push(n);
        }
      }
      if (!open && gap.length <= most * this.S * this.S) for (const n of gap) out.set(m.x0 + (n % w), m.y0 + Math.floor(n / w));
    }
    return out;
  }

  /** `m` with the pinholes between it and the piece beside it closed. */
  seal(m: Mask, beside: Mask): Mask {
    const both = m.or(beside);
    return m.or(this.solid(both).minus(both));
  }

  /** The shaded side of a shape: a band down its right edge, `width(y)` units wide. With `parts`, each separate piece in a row gets its own. */
  side(m: Mask, width: (y: number) => number, parts = false): Mask {
    const out = new Mask(this.w, this.h);
    for (let y = m.y0; y <= m.y1; y++) {
      const w = width(this.dy(y)) * this.S;
      if (w <= 0) continue;
      let edge = -1;
      for (let x = m.x1; x >= m.x0; x--) {
        if (!m.has(x, y)) continue;
        if (edge < 0 || (parts && !m.has(x + 1, y))) edge = x;
        if (edge - x < w) out.set(x, y);
      }
    }
    return out;
  }

  /** Whether a pixel is well inside a shape (so a line there would cut across it). */
  inside(m: Mask, x: number, y: number): boolean {
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (!m.has(x + u, y + v)) return false;
    return true;
  }

  /** Give a shape a tone, where it's one of these materials (lines stay). */
  shade(m: Mask, mats: number | readonly number[], tone: number, overLines = false) {
    const ok = typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
    m.each((_x, _y, i) => {
      if (ok(this.mat[i]) && (overLines || this.tone[i] !== LINE)) this.tone[i] = tone;
    });
  }

  /** One tone darker, where it's one of these materials. */
  darken(m: Mask, mats?: number | readonly number[]) {
    const ok = mats === undefined ? (v: number) => v !== 0 : typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
    m.each((_x, _y, i) => {
      const t = this.tone[i];
      if (!ok(this.mat[i]) || t === LINE) return;
      this.tone[i] = t >= BASE ? SHADE : DEEP;
      if (this.tex[i] < 0) this.tex[i] = Math.round(this.tex[i] * 0.4);
    });
  }

  /** Percent darker on one pixel: from its own tone towards the next, and past it into the one after. */
  private deepen(i: number, percent: number) {
    if (this.tone[i] === LINE) return;
    // (what's already in shade takes less)
    let v = this.tex[i] - (this.tone[i] <= SHADE ? percent * 0.6 : percent);
    while (v <= -100 && this.tone[i] > SHADE) {
      this.tone[i]--;
      v += 100;
    }
    this.tex[i] = clamp(Math.round(v), -100, 100);
  }

  /**
   * A soft line of shade, the way a brush leaves one: full in the thick of it,
   * and fading out to nothing at both ends and towards its edges, in a few flat
   * steps. `percent`: how dark at its darkest (100 is the material's shade).
   * `lean`: 0 fades both ways; 1 ends crisply along the line and fades out to
   * its right (walking along it, on the page), −1 to its left. `lift`: percent
   * of light along the crisp side, where the cloth or skin stands up beside it.
   * Under 0 percent it's soft light instead.
   */
  crease(clip: Mask, mats: number | readonly number[], pts: readonly P[], width: number | readonly number[], percent = 60, o: { lean?: -1 | 0 | 1; lift?: number; from?: number; to?: number } = {}) {
    const ok = typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
    const lean = o.lean ?? 0;
    const lift = this.S > 1.2 ? (o.lift ?? 0) : 0;
    const widths = typeof width === "number" ? [width, width] : width;
    // (points closer than a pixel and a half say nothing new)
    const q: [number, number][] = [];
    for (const [i, [x, y]] of pts.entries()) {
      const p: [number, number] = [(x - this.ox) * this.S, (y - this.oy) * this.S];
      if (!i || i === pts.length - 1 || Math.hypot(p[0] - q[q.length - 1][0], p[1] - q[q.length - 1][1]) > 1.5) q.push(p);
    }
    const at = [0];
    for (let i = 1; i < q.length; i++) at.push(at[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const total = at[at.length - 1] || 1;
    const most = Math.max(...widths) * this.S;
    const reach = Math.max(1.5, lean ? most : most / 2) + 1;
    const [xs, ys] = [q.map((p) => p[0]), q.map((p) => p[1])];
    const [x0, x1] = [Math.max(0, clip.x0, Math.floor(Math.min(...xs) - reach)), Math.min(this.w - 1, clip.x1, Math.ceil(Math.max(...xs) + reach))];
    const [y0, y1] = [Math.max(0, clip.y0, Math.floor(Math.min(...ys) - reach)), Math.min(this.h - 1, clip.y1, Math.ceil(Math.max(...ys) + reach))];
    if (x1 < x0 || y1 < y0) return;
    // the nearest place on the line to each pixel: how far off (to its right +), and how far along
    const bw = x1 - x0 + 1;
    const offs = new Float32Array(bw * (y1 - y0 + 1)).fill(1e9);
    const runs = new Float32Array(offs.length);
    for (let k = 1; k < q.length; k++) {
      const [ax, ay] = q[k - 1];
      const [ux, uy] = [q[k][0] - ax, q[k][1] - ay];
      const l = ux * ux + uy * uy || 1;
      const [l0, l1] = [Math.max(x0, Math.floor(Math.min(ax, ax + ux) - reach)), Math.min(x1, Math.ceil(Math.max(ax, ax + ux) + reach))];
      const [t0, t1] = [Math.max(y0, Math.floor(Math.min(ay, ay + uy) - reach)), Math.min(y1, Math.ceil(Math.max(ay, ay + uy) + reach))];
      for (let y = t0; y <= t1; y++)
        for (let x = l0; x <= l1; x++) {
          const px = x + 0.5 - ax;
          const py = y + 0.5 - ay;
          const t = Math.max(0, Math.min(1, (px * ux + py * uy) / l));
          const d = Math.sqrt((px - ux * t) ** 2 + (py - uy * t) ** 2);
          const o = (y - y0) * bw + x - x0;
          if (d >= Math.abs(offs[o])) continue;
          offs[o] = ux * py - uy * px >= 0 ? d : -d;
          runs[o] = (at[k - 1] + t * (at[k] - at[k - 1])) / total;
        }
    }
    // (how far along each end is before it's full)
    const [from, to] = [o.from ?? 0.3, o.to ?? 0.45];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const off = offs[(y - y0) * bw + x - x0];
        const i = y * this.w + x;
        if (off > 1e8 || !clip.d[i] || !ok(this.mat[i]) || this.tone[i] === LINE) continue;
        const run = runs[(y - y0) * bw + x - x0];
        const f = run * (widths.length - 1);
        const j = Math.min(widths.length - 2, Math.floor(f));
        const wide = lerp(widths[j], widths[j + 1], f - j) * this.S;
        if (wide <= 0.02) continue;
        // (thinner than a pixel, it's fainter instead)
        const w = Math.max(wide, 1.3);
        const ends = Math.min(1, run / from, (1 - run) / to);
        const full = Math.sin((clamp(ends, 0, 1) * Math.PI) / 2) * Math.min(1, wide / w + 0.1);
        const a = lean ? off * lean : Math.abs(off) * 2;
        if (lean && a < 0) {
          if (lift && a > -Math.max(1.2, w * 0.7) && this.tone[i] === BASE && this.tex[i] >= 0) this.tex[i] = clamp(Math.round(Math.max(this.tex[i], lift * full)), -100, 100);
          continue;
        }
        if (a >= w) continue;
        const v = percent * full * Math.min(1, (1 - a / w) * 1.5);
        const step = Math.round(v / 16) * 16;
        if (step > 0) this.deepen(i, step);
        else if (step < 0 && this.tone[i] === BASE && this.tex[i] >= 0) this.tex[i] = clamp(this.tex[i] - step, -100, 100);
      }
  }

  /** The part of a shape turned from the light (which comes from the top left): what's left of it when it's moved by (dx, dy) units. */
  away(m: Mask, dx: number, dy: number): Mask {
    const ax = Math.round(dx * this.S);
    const ay = Math.round(dy * this.S);
    return m.where((x, y) => !m.has(x + ax, y + ay));
  }

  /** Shade a shape's side away from the light, `dx` wide (and `dy` up from its foot), its edge fading out into the light in a few steps. */
  turn(m: Mask, mats: number | readonly number[], dx: number, dy = 0) {
    const ok = typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
    if (this.S > 0.8)
      for (const k of [1.6, 1.4, 1.2])
        this.away(m, dx * k, dy * k).each((_x, _y, i) => {
          if (ok(this.mat[i]) && this.tone[i] === BASE) this.tex[i] = clamp(this.tex[i] - 24, -100, 100);
        });
    // (those steps stay out of the shade itself)
    this.away(m, dx, dy).each((_x, _y, i) => {
      if (!ok(this.mat[i]) || this.tone[i] === LINE) return;
      if (this.tone[i] === BASE && this.S > 0.8) this.tex[i] = clamp(this.tex[i] + 72, -100, 100);
      this.tone[i] = SHADE;
    });
  }

  /** The shadow a shape throws on what's already there. */
  cast(m: Mask, dx: number, dy: number, mats?: number | readonly number[]) {
    const core = m.shift(this.px(dx), this.px(dy)).minus(m);
    if (this.S > 0.8) {
      // (its edge is soft: a half-tone just past it)
      const ok = mats === undefined ? (v: number) => v !== 0 : typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
      const more = (v: number) => this.px(v) + Math.sign(v) * Math.max(1, Math.round(Math.abs(v) * this.S * 0.3));
      m.shift(more(dx), more(dy)).minus(m).minus(core).each((_x, _y, i) => {
        if (ok(this.mat[i]) && this.tone[i] >= BASE && this.tex[i] > -40) this.tex[i] = -40;
      });
    }
    this.darken(core, mats);
  }

  /** Change the material of part of a shape, keeping its shading (stripes, trims). */
  recolour(m: Mask, from: number, to: number) {
    m.each((_x, _y, i) => {
      if (this.mat[i] === from) this.mat[i] = to;
    });
  }

  /** Texture on a material, on top of what's there: `fn` gives percent darker (−) or lighter (+), by pixel and design place. */
  texture(m: Mask, mat: number, fn: (x: number, y: number, px: number, py: number) => number) {
    m.each((x, y, i) => {
      if (this.mat[i] === mat && this.tone[i] !== LINE) this.tex[i] = clamp(this.tex[i] + Math.round(fn(this.dx(x), this.dy(y), x, y)), -100, 100);
    });
  }

  /** A half-tone, between a material's own colour and its shade (a soft edge). */
  soften(m: Mask, mat: number, percent = 46) {
    if (this.S < 0.8) return;
    m.each((_x, _y, i) => {
      if (this.mat[i] === mat && this.tone[i] === BASE) this.tex[i] = clamp(this.tex[i] - percent, -100, 100);
    });
  }

  /** Where a material is. */
  where(mat: number): Mask {
    const m = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.mat[y * this.w + x] === mat) m.set(x, y);
    return m;
  }

  /** The picture as it is now, to put parts of it back later with `restore`. */
  copy(): { mat: Uint8Array; tone: Uint8Array; tex: Int8Array } {
    return { mat: this.mat.slice(), tone: this.tone.slice(), tex: this.tex.slice() };
  }
  /** Put back what was in a shape when the copy was made. */
  restore(m: Mask, was: ReturnType<Art["copy"]>) {
    m.each((_x, _y, i) => {
      this.mat[i] = was.mat[i];
      this.tone[i] = was.tone[i];
      this.tex[i] = was.tex[i];
    });
  }
  /** Every pixel where something holds (in design units). */
  area(keep: (x: number, y: number) => boolean): Mask {
    const m = new Mask(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (keep(this.dx(x), this.dy(y))) m.set(x, y);
    return m;
  }

  /** Take pixels away altogether. */
  erase(m: Mask) {
    m.each((_x, _y, i) => {
      this.mat[i] = 0;
      this.tone[i] = 0;
      this.tex[i] = 0;
    });
  }
}

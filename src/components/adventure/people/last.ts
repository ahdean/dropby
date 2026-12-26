/**
 * A foot, and the form a shoe is made on (its "last"): both have a real shape,
 * with a heel, an arch, a ball and toes, and stand in space. Soles, heels,
 * straps, seams and laces are put on that shape, which is then turned the way
 * the foot points and flattened, nearest parts in front. So a shoe is the
 * same shoe from the front, the side and behind. What each kind of shoe is
 * made of is in shoes.ts.
 *
 * Its own space, in units: x along the foot from the ankle to the toes, v
 * across it (below 0 the side we see), h up from the ground. On the upper, u
 * runs from the back of the heel (0) to the toe (1), and q across it from the
 * sole on our side (−1) over the top (0) to the sole on the far side (1).
 */
import { BASE, DEEP, LIGHT, LINE, Mask, SHADE, SHINE, clamp, hash, lerp, oval, smooth, smoothstep, table, type Art, type P, type Pt } from "./canvas";
import { easeBy, limbShape, on, wide, type Leg, type Profile, type Rig } from "./rig";
import { M, footFrame } from "./body";

type V = readonly [number, number, number];
type Rows = readonly (readonly [number, number])[];

/** How long a shoe and the foot in it are, and how far each starts behind the ankle. */
const SHOE = { long: 32.5, back: 8.6 } as const;
const FOOT = { long: 29.2, back: 7.6 } as const;
/** The ankle's joint, over what the foot stands on. */
const JOINT = 8.5;
/** Feet are seen a little from above. */
const PITCH = 0.2;
const LIGHT_FROM: V = [-0.56, -0.4, 0.726];
/** Halfway between the light and us: where something shiny shines. */
const GLINT: V = [-0.301, -0.215, 0.929];

/** Half the width of a sole, from heel to toe, for each shape of toe. */
export const TOES = {
  round: [[0, 0], [0.015, 2.3], [0.05, 3.6], [0.12, 4.5], [0.25, 4.6], [0.42, 4.5], [0.58, 5.3], [0.7, 5.9], [0.8, 5.8], [0.88, 5.1], [0.94, 3.9], [0.98, 2.3], [1, 0]],
  wide: [[0, 0], [0.015, 2.5], [0.05, 3.9], [0.12, 4.9], [0.25, 5], [0.42, 5], [0.58, 5.9], [0.7, 6.6], [0.8, 6.6], [0.88, 6], [0.94, 4.8], [0.98, 2.9], [1, 0]],
  almond: [[0, 0], [0.015, 2.1], [0.05, 3.3], [0.12, 4.1], [0.25, 4.1], [0.42, 4], [0.58, 4.9], [0.7, 5.5], [0.8, 5], [0.88, 3.9], [0.94, 2.7], [0.98, 1.5], [1, 0]],
  point: [[0, 0], [0.015, 2], [0.05, 3.2], [0.12, 4], [0.25, 3.9], [0.42, 3.8], [0.56, 4.8], [0.66, 5.3], [0.76, 4.4], [0.86, 2.9], [0.94, 1.5], [0.98, 0.7], [1, 0]],
  square: [[0, 0], [0.015, 2.1], [0.05, 3.4], [0.12, 4.2], [0.25, 4.2], [0.42, 4.2], [0.58, 5.1], [0.7, 5.6], [0.8, 5.4], [0.9, 4.9], [0.96, 4.4], [0.985, 3.6], [1, 0]],
} as const satisfies Record<string, Rows>;
export type Toe = keyof typeof TOES;

/** A shoe's form. */
export interface LastP {
  toe: Toe;
  /** Longer or shorter than usual, and how far it starts behind the ankle. */
  long?: number;
  back?: number;
  /** Fuller all round (a padded or bulky shoe), in units. */
  full?: number;
  /** How thick the sole is under the ball of the foot, and how much higher the heel is held. */
  sole: number;
  rise?: number;
  /** How far the toe curls up off the ground. */
  spring?: number;
  /** How high the upper is over the sole: its top edge as far as it's open, then its top. */
  top?: Rows;
  /** The opening: where it ends, and half its width. */
  open?: readonly [number, number];
  /** Where the upper starts (0 the heel; more for a shoe without a back) and ends (1 the toe; less for one that's open in front). */
  from?: number;
  to?: number;
  /** How square it is across the top (1 round, less is squarer). */
  square?: number;
}

/** What a part of the picture is. */
const enum Part { NONE = 0, LEG = 1, FOOT = 2, LINING = 3, UPPER = 4, SOLE = 5, HEEL = 6, BED = 7, TOE = 10, OWN = 20 }

interface Look {
  mat: number;
  /** Its own colour, when it isn't the material's. */
  tone?: number;
  /** 0 dull … 1 polished. */
  shine?: number;
  /** The line where it meets another part (LINE usually). */
  edge?: number;
  /** Too thin for a line round it: only one under it. */
  thin?: boolean;
}
interface Vert { p: V; u: number; q: number }

/** A place on a shoe: on its form [u, q], or on its shaft { t along the leg, turn round it (degrees: 0 the front, −90 the side we see) }. */
export type Spot = readonly [number, number] | { t: number; round: number };

/** How high the ankle is held over where it is in a flat shoe. */
export const liftOf = (l: Pick<LastP, "sole" | "rise">) => Math.max(0, bed(l, 0.26) - 2);

/** The height of what the foot stands on. */
const bed = (l: Pick<LastP, "sole" | "rise" | "spring">, u: number) => l.sole + (l.rise ?? 0) * (1 - smoothstep((u - 0.17) / 0.5)) + spring(l, u) * 0.9;
const spring = (l: Pick<LastP, "spring">, u: number) => (l.spring ?? 0) * Math.max(0, (u - 0.7) / 0.3) ** 2;

export class Last {
  readonly k: number;
  readonly fine: boolean;
  /** Everything of the shoe and the foot, once it's painted. */
  all: Mask;
  private readonly x0: number;
  private readonly y0: number;
  private readonly w: number;
  private readonly h: number;
  private readonly near: Float32Array;
  private readonly part: Uint8Array;
  private readonly us: Float32Array;
  private readonly qs: Float32Array;
  private readonly lit: Float32Array;
  private readonly glint: Float32Array;
  private readonly looks = new Map<number, Look>();
  private readonly tx: number;
  private readonly sin: number;
  private readonly cos: number;
  private readonly inner: number;
  private readonly squash: number;
  private readonly joint: number;
  private boot: { mask: Mask; prof: Profile; top: number } | null = null;
  private own = Part.OWN as number;
  /** A foot inside a shoe is a little narrower than a bare one. */
  private slim = 1;
  /** How far the shin leans. */
  private lean = 0;
  /** How a lifted foot is turned: where along the foot, across it and up it go, each as [along, across, up]. */
  private tilt: readonly [V, V, V] | null = null;
  /** The way the shin runs on the page, past the ankle (straight down for a foot on the ground). */
  private run: P = [0, 1];

  constructor(
    readonly g: Art,
    readonly R: Rig,
    readonly leg: Leg,
    readonly l: LastP,
  ) {
    this.k = footFrame(R, leg).k;
    this.fine = g.S > 0.8;
    this.tx = leg.toe ?? leg.side;
    this.sin = clamp(leg.foot, 0, 1);
    this.cos = Math.sqrt(1 - this.sin ** 2) * (R.rear ? -1 : 1);
    this.inner = -leg.side * this.tx * (R.rear ? -1 : 1);
    this.squash = 1 - ((l.rise ?? 0) / 32.5) ** 2 * 0.9;
    this.joint = bed(l, 0.26) + JOINT;
    this.tilted();
    const a = leg.joints[2];
    const r = 34 * this.k;
    const top = (this.tilt ? 34 : 16) * this.k;
    const low = (this.tilt ? 34 : this.joint + 9) * this.k;
    this.x0 = Math.max(0, Math.floor((a[0] - r - g.dx(0)) * g.S));
    this.y0 = Math.max(0, Math.floor((a[1] - top - g.dy(0)) * g.S));
    this.w = Math.max(1, Math.min(g.w - 1, Math.ceil((a[0] + r - g.dx(0)) * g.S)) - this.x0 + 1);
    this.h = Math.max(1, Math.min(g.h - 1, Math.ceil((a[1] + low - g.dy(0)) * g.S)) - this.y0 + 1);
    const n = this.w * this.h;
    this.near = new Float32Array(n).fill(-1e9);
    this.part = new Uint8Array(n);
    this.us = new Float32Array(n);
    this.qs = new Float32Array(n);
    this.lit = new Float32Array(n);
    this.glint = new Float32Array(n);
    this.all = new Mask(g.w, g.h);
    this.shin();
  }

  // --- the shape ---

  /**
   * A foot off the ground goes with its shin, toes pointing down a little:
   * only as far as leaves nothing of it under the ground (so a heel that has
   * just come up still stands on its toes).
   */
  private tilted() {
    const { leg, R, k, sin, cos, tx } = this;
    if (!leg.way) return;
    const [right, down, near] = leg.way;
    // (the shin's way, in the foot's own space)
    const d = unit([right * tx * sin + near * cos, right * tx * cos - near * sin, -down]);
    const swing = Math.acos(clamp(-d[2], -1, 1));
    const most = R.seat ? smoothstep((swing - 1.05) / 0.35) : 1;
    if (most <= 0) return;
    const over = Math.hypot(d[0], d[1]);
    // (round the line across both: from straight down to the shin's way)
    const axis: V = over < 1e-3 ? [0, 1, 0] : [d[1] / over, -d[0] / over, 0];
    const point = lerp(0.26, 0.66, smoothstep(swing / 1.2));
    const turned = (w: number): readonly [V, V, V] => {
      const p = point * w;
      const flex = (v: V): V => [v[0] * Math.cos(p) + v[2] * Math.sin(p), v[1], v[2] * Math.cos(p) - v[0] * Math.sin(p)];
      const go = (v: V) => spin(flex(v), axis, swing * w);
      return [go([1, 0, 0]), go([0, 1, 0]), go([0, 0, 1])];
    };
    const free = R.seat ? 99 : ((leg.off ?? 0) * (R.m.ankle - leg.joints[0][1])) / k;
    const clear = (w: number) => {
      const [x, v, h] = turned(w);
      return [[23, 0], [-8, 0], [15, 5], [15, -5]].every(([a, b]) => a * x[2] + b * v[2] - this.joint * h[2] > -this.joint - free - 0.4);
    };
    let w = most;
    if (!clear(w)) for (let [lo, hi, i] = [0, most, 0]; i < 8; i++) { w = (lo + hi) / 2; if (clear(w)) lo = w; else hi = w; }
    if (w < 0.03) return;
    this.tilt = turned(w);
    const on2 = [lerp(0, right, w), lerp(1, down, w)];
    const long = Math.max(0.2, Math.hypot(on2[0], on2[1]));
    this.run = [on2[0] / long, on2[1] / long];
  }
  /** How far a place on the page is past the ankle, the way the shin runs (units of the picture). */
  past = (x: number, y: number) => (x - this.leg.joints[2][0]) * this.run[0] + (y - this.leg.joints[2][1]) * this.run[1];

  /** A place in the foot's own space on the page, and how near it is (units). */
  page(x: number, v: number, h: number): V {
    const { k, sin, cos, tx, tilt } = this;
    if (tilt) {
      const up = h - this.joint;
      [x, v, h] = [x * tilt[0][0] + v * tilt[1][0] + up * tilt[2][0], x * tilt[0][1] + v * tilt[1][1] + up * tilt[2][1], this.joint + x * tilt[0][2] + v * tilt[1][2] + up * tilt[2][2]];
    }
    const a = this.leg.joints[2];
    const z = x * cos - v * sin;
    return [a[0] + tx * (x * sin + v * cos) * k, a[1] + (this.joint - h + z * PITCH) * k, z * k];
  }
  /** Along the shoe (0 the heel, 1 the toe) to the foot's own x. */
  private along(u: number, more = 0): number {
    return (-(this.l.back ?? SHOE.back) + u * SHOE.long * (this.l.long ?? 1) + more * (u * 2 - 1)) * this.squash;
  }
  bed = (u: number) => bed(this.l, u);
  private plan(u: number, more = 0): number {
    const w = table(TOES[this.l.toe], u) + (this.l.full ?? 0) * clamp(Math.min(u, 1 - u) * 14, 0, 1);
    return w > 0 ? w + more * clamp(Math.min(u, 1 - u) * 40, 0, 1) : 0;
  }
  /** A place on the upper, `off` units out from it. */
  private surface(u: number, q: number, off = 0): V {
    const { l } = this;
    const side = q < 0 ? -1 : 1;
    const b = 1 - Math.abs(q);
    const [end, half] = l.open ?? [0, 0];
    const start = l.from ?? 0;
    let gap = 0;
    if (u < end && start < 0.1) {
      const mid = (end + 0.015) / 2;
      const t = clamp(Math.abs(u - mid) / (end - mid), 0, 1);
      gap = half * Math.sqrt(1 - t ** 2.6);
    }
    const w = this.plan(u) + off;
    gap = Math.min(gap, w - 0.4);
    const p = l.square ?? 0.78;
    const a = (b * Math.PI) / 2;
    const c = Math.cos(a) ** p;
    const s = Math.sin(a) ** p;
    // (the back of a boot stands less far up a shin that leans)
    const most = u < 0.4 ? lerp(18, 10.6, clamp(this.lean * 1.5, 0, 1)) : 99;
    const high = Math.min(most, table(l.top ?? LOW, u)) + off * 0.8;
    const v = side * Math.max(0, w - (w - gap) * (1 - c));
    const h = high * (gap > 0 ? lerp(s, b, 0.6 * clamp(gap / 3, 0, 1)) : s);
    // (the back of a heel leans in at the top)
    const back = u < 0.14 ? (1 - u / 0.14) * (table(l.top ?? LOW, 0) > 13 ? Math.max(0, h / high - 0.3) ** 1.3 * 6 - Math.sin(b * Math.PI) * 0.5 : b * 1.5 - Math.sin(b * Math.PI) * 0.7) : 0;
    return [this.along(u) + back, v, this.bed(u) + h];
  }
  /** A place on the bare foot, `off` units out from it. */
  private skin(x: number, q: number, off = 0): V {
    const t = clamp((x + FOOT.back) / FOOT.long, 0, 1);
    const b = 1 - Math.abs(q);
    const a = (b * Math.PI) / 2;
    const w = table(SOLE_OF_FOOT, t) * this.slim + off;
    const h = table(TOP_OF_FOOT, t) * (this.slim < 1 ? 1 - 0.28 * smoothstep((x - 9) / 5) : 1) + off;
    const u = (x + SHOE.back) / SHOE.long;
    // (it's hollow under the arch, on the inside)
    return [x * this.squash, Math.sign(q || 1) * w * Math.cos(a) ** 0.8 + this.inner * 0.5 * smoothstep((t - 0.55) / 0.3), this.bed(u) + h * Math.sin(a) ** 0.85];
  }

  // --- drawing it into the depth picture ---

  /** A sheet of the surface: `at` gives its places over 0…1 both ways, `core` somewhere inside behind each. */
  private sheet(part: number, back: number, nu: number, nv: number, at: (s: number, t: number) => Vert, core: (s: number, t: number) => V) {
    const { g } = this;
    const n = (nu + 1) * (nv + 1);
    const vs: Vert[] = new Array(n);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) vs[i * (nv + 1) + j] = at(i / nu, j / nv);
    const get = (i: number, j: number) => vs[clamp(i, 0, nu) * (nv + 1) + clamp(j, 0, nv)];
    const ns: V[] = new Array(n);
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const [a, b, c, d] = [get(i + 1, j).p, get(i - 1, j).p, get(i, j + 1).p, get(i, j - 1).p];
        let q = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
        const o = core(i / nu, j / nv);
        const p = get(i, j).p;
        if (q[0] * (p[0] - o[0]) + q[1] * (p[1] - o[1]) + q[2] * (p[2] - o[2]) < 0) q = [-q[0], -q[1], -q[2]];
        ns[i * (nv + 1) + j] = unit(q);
      }
    const X = (v: Vert) => (v.p[0] - g.dx(0)) * g.S - this.x0;
    const Y = (v: Vert) => (v.p[1] - g.dy(0)) * g.S - this.y0;
    const tri = (i0: number, i1: number, i2: number) => {
      const [a, b, c] = [vs[i0], vs[i1], vs[i2]];
      const [na, nb, nc] = [ns[i0], ns[i1], ns[i2]];
      const away = na[2] + nb[2] + nc[2] < 0;
      const to = away ? back : part;
      if (!to) return;
      const [ax, ay, bx, by, cx, cy] = [X(a), Y(a), X(b), Y(b), X(c), Y(c)];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-6) return;
      const [l, r] = [Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.02)), Math.min(this.w - 1, Math.floor(Math.max(ax, bx, cx) + 0.02))];
      const [t, d] = [Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.02)), Math.min(this.h - 1, Math.floor(Math.max(ay, by, cy) + 0.02))];
      for (let y = t; y <= d; y++)
        for (let x = l; x <= r; x++) {
          const wb = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
          const wc = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
          const wa = 1 - wb - wc;
          if (wa < -0.01 || wb < -0.01 || wc < -0.01) continue;
          const z = a.p[2] * wa + b.p[2] * wb + c.p[2] * wc;
          const i = y * this.w + x;
          if (z <= this.near[i]) continue;
          this.near[i] = z;
          this.part[i] = to;
          this.us[i] = a.u * wa + b.u * wb + c.u * wc;
          this.qs[i] = a.q * wa + b.q * wb + c.q * wc;
          const nn = unit([na[0] * wa + nb[0] * wb + nc[0] * wc, na[1] * wa + nb[1] * wb + nc[1] * wc, na[2] * wa + nb[2] * wb + nc[2] * wc]);
          this.lit[i] = dot(nn, LIGHT_FROM);
          this.glint[i] = dot(nn, GLINT);
        }
    };
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const o = i * (nv + 1) + j;
        tri(o, o + nv + 1, o + 1);
        tri(o + 1, o + nv + 1, o + nv + 2);
      }
  }
  private get grain() {
    return this.g.S > 1.5 ? 1 : this.g.S > 0.8 ? 0.7 : 0.5;
  }
  private n = (v: number) => Math.max(4, Math.round(v * this.grain));

  /** The end of the leg, which the foot and the shoe go round. */
  private shin() {
    const { leg, k } = this;
    const up = on(leg, 1.6);
    const a = leg.joints[2];
    const far = Math.max(1, Math.hypot(up[0] - a[0], up[1] - a[1]));
    const [ux, uy] = [(up[0] - a[0]) / far, (up[1] - a[1]) / far];
    this.lean = this.tilt ? 0 : Math.abs(ux) / Math.max(0.2, -uy);
    const r = (wide(leg.skin, 1.99, 1) + wide(leg.skin, 1.99, 2)) / 2 / k;
    const at = (round: number, h: number, rr = r): V => {
      const c = Math.cos(round * Math.PI * 2);
      const s = Math.sin(round * Math.PI * 2);
      // (up the shin from the ankle, and round it)
      const mid = this.page(0.4, 0, this.joint);
      const along = (h - this.joint) * k;
      return [mid[0] + ux * along - uy * c * rr * k, mid[1] + uy * along + ux * c * rr * k + s * rr * PITCH * k, mid[2] + s * rr * k];
    };
    this.column = at;
    this.sheet(Part.LEG, 0, this.n(20), 3, (s, t) => ({ p: at(s, this.joint - 3.4 + t * 13), u: this.joint - 3.4 + t * 13, q: s }), (_s, t) => at(0, this.joint - 3.4 + t * 13, 0));
  }
  private column: (round: number, h: number, r?: number) => V = () => [0, 0, 0];

  /** The bare foot: with its toes, if they show. */
  foot(toes: boolean, look: Look = { mat: M.skin, edge: DEEP }): this {
    // (the toes start in a slant: the big one furthest on)
    const to = (q: number) => (toes ? 14.3 + 2 * this.inner * Math.sign(q) * Math.cos(((1 - Math.abs(q)) * Math.PI) / 2) ** 0.8 : 14.5);
    this.slim = toes ? 1 : 0.9;
    this.looks.set(Part.FOOT, look);
    for (const side of [-1, 1])
      this.sheet(Part.FOOT, 0, this.n(26), this.n(8), (s, t) => { const q = side * Math.max(0.001, 1 - t); const x = lerp(-FOOT.back, to(q), s); return { p: this.page(...this.skin(x, q)), u: s, q }; }, (s) => { const x = lerp(-FOOT.back + 1, 13, s); return this.page(x * this.squash, 0, this.bed((x + SHOE.back) / SHOE.long) + 1.4); });
    if (toes)
      for (const [i, [v, r, from, tip]] of BARE_TOES.entries()) {
        this.looks.set(Part.TOE + i, look);
        const at = (x: number) => this.bed((x + SHOE.back) / SHOE.long);
        // (each a rounded finger, bent down to the ground at its tip)
        const mid = (s: number): V => { const x = lerp(from, tip - r, s); return [x * this.squash, v * this.inner + this.inner * 0.5, at(x) + r * 0.96 + Math.sin(s * Math.PI) * 0.5 + (1 - s) * (i ? 2.1 : 1.2)]; };
        this.sheet(Part.TOE + i, 0, this.n(12), this.n(12), (s, t) => {
          const c = mid(Math.min(1, s * 1.25));
          const over = Math.max(0, s - 0.8) / 0.2;
          const rr = r * Math.sqrt(Math.max(0, 1 - over * over)) * (0.92 + 0.12 * Math.sin(Math.min(1, s * 1.1) * Math.PI));
          const a = t * Math.PI * 2;
          return { p: this.page(c[0] + over * r, c[1] + Math.cos(a) * rr, c[2] + Math.sin(a) * rr * 0.94), u: s, q: t };
        }, (s) => { const c = mid(Math.min(1, s * 1.25) * 0.98); return this.page(c[0], c[1], c[2]); });
      }
    return this;
  }

  /** The upper, on its form. */
  upper(look: Look, lining: Look = { mat: look.mat, tone: DEEP }): this {
    this.looks.set(Part.UPPER, look);
    this.looks.set(Part.LINING, lining);
    const { from = 0, to = 1 } = this.l;
    for (const side of [-1, 1])
      this.sheet(Part.UPPER, Part.LINING, this.n(44), this.n(12), (s, t) => { const u = lerp(from, to, s); return { p: this.page(...this.surface(u, side * (1 - t))), u, q: side * (1 - t) }; }, (s) => { const u = lerp(from, to, s); return this.page(this.along(lerp(0.06, 0.94, u)), 0, this.bed(u) + 1); });
    return this;
  }

  /** The sole: `out` past the upper, up to `high` over what the foot stands on, down to `under` (the ground, usually). Its pieces remember how high they are. */
  sole(look: Look, o: { out?: number; high?: (u: number) => number; under?: (u: number) => number; steps?: number; from?: number; to?: number } = {}): this {
    this.looks.set(Part.SOLE, look);
    const { out = 0.5, from = 0, to = 1 } = o;
    const high = o.high ?? (() => 0.2);
    const under = o.under ?? ((u: number) => spring(this.l, u));
    for (const side of [-1, 1])
      this.sheet(Part.SOLE, 0, this.n(o.steps ?? 40), 5, (s, t) => {
        const u = lerp(from, to, s);
        const lip = Math.max(0, t * 5 - 4);
        const h = lerp(under(u), this.bed(u) + high(u), Math.min(1, t * 1.25));
        // (it comes in a little at the ground, and its top edge runs in to the upper)
        const w = this.plan(u, out - 0.5 * (1 - Math.min(1, t * 4)) - lip * (out + 0.5));
        return { p: this.page(this.along(u, out), side * w, h), u, q: h };
      }, (s) => { const u = clamp(lerp(from, to, s), 0.04, 0.96); return this.page(this.along(u), 0, this.bed(u) * 0.5); });
    return this;
  }

  /** What the foot stands on, where nothing's over it. */
  insole(look: Look, out = 0.5): this {
    this.looks.set(Part.BED, look);
    for (const side of [-1, 1]) this.sheet(Part.BED, 0, this.n(36), 3, (s, t) => ({ p: this.page(this.along(s, out), side * t * this.plan(s, out), this.bed(s) + 0.05), u: s, q: side * t }), (s) => this.page(this.along(s), 0, this.bed(s) - 2));
    return this;
  }

  /** A heel of its own under the back: how far it reaches forward and out at the top and at the ground, and how far the bottom of it is moved forward. */
  heel(look: Look, o: { top: readonly [number, number]; tip: readonly [number, number]; shift?: number; curve?: number; back?: number }): this {
    this.looks.set(Part.HEEL, look);
    const x0 = -(this.l.back ?? SHOE.back) + (o.back ?? 0.3);
    const high = this.bed(0.08) - 0.2;
    const at = (s: number, t: number, grow = 1): V => {
      const a = s * Math.PI * 2;
      // (its sides are hollow, if they curve)
      const f = 1 - (1 - t) ** (o.curve ?? 1);
      const [lx, lv] = [lerp(o.tip[0], o.top[0], f), lerp(o.tip[1], o.top[1], f)];
      const c = Math.cos(a);
      const sq = (v: number) => Math.sign(v) * Math.abs(v) ** 0.7;
      return this.page((x0 + (1 - t) * (o.shift ?? 0.6) + lx + sq(c) * lx * grow) * this.squash, sq(Math.sin(a)) * lv * grow, t * high);
    };
    this.sheet(Part.HEEL, 0, this.n(24), 6, (s, t) => ({ p: at(s, t), u: s, q: t * high }), (_s, t) => at(0, t, 0));
    return this;
  }

  /** A strap of its own over the foot (or over the upper, `on` it): from q0 to q1 across, at `u(q)` along the shoe, half as wide as `wide`. */
  strap(look: Look, u: (q: number) => number, o: { from?: number; to?: number; wide?: number; off?: number; on?: boolean } = {}): number {
    const part = this.own++;
    this.looks.set(part, look);
    const { from = -1, to = 1, wide: w = 1, off = 0.45 } = o;
    const at = (q: number, across: number): V => {
      const c = u(q);
      // (over the toes' ends it slants as they do)
      const slant = o.on ? 0 : 0.05 * this.inner * Math.sign(q) * Math.cos(((1 - Math.abs(q)) * Math.PI) / 2) ** 0.8 * smoothstep((c - 0.4) / 0.2);
      const s = c + slant + (across * w) / SHOE.long;
      return this.page(...(o.on ? this.surface(s, q, off) : this.skin(this.along(s) / this.squash, q, off)));
    };
    this.sheet(part, 0, this.n(18), 3, (s, t) => { const q = lerp(from, to, s); return { p: at(q, t * 2 - 1), u: s, q: t * 2 - 1 }; }, (s) => { const q = lerp(from, to, s); const c = u(q); return this.page(this.along(c), 0, this.bed(c) + 1); });
    return part;
  }
  /** A strap along the foot: from u0 to u1, at `q(u)` across. */
  ribbon(look: Look, q: (u: number) => number, o: { from: number; to: number; wide?: number; off?: number; on?: boolean }): number {
    const part = this.own++;
    this.looks.set(part, look);
    const { from, to, wide: w = 1, off = 0.5 } = o;
    this.sheet(part, 0, this.n(16), 3, (s, t) => {
      const u = lerp(from, to, s);
      const a = clamp(q(u) + ((t * 2 - 1) * w) / 9, -1, 1);
      return { p: this.page(...(o.on ? this.surface(u, a, off) : this.skin(this.along(u) / this.squash, a, off))), u: s, q: t * 2 - 1 };
    }, (s) => { const u = lerp(from, to, s); return this.page(this.along(u), 0, this.bed(u) + 1); });
    return part;
  }
  /** A strap round the ankle, `up` over its joint. */
  anklet(look: Look, up: number, high = 1.8, out = 0.35): number {
    const part = this.own++;
    this.looks.set(part, look);
    const r = (wide(this.leg.skin, 1.99, 1) + wide(this.leg.skin, 1.99, 2)) / 2 / this.k + out;
    // (it sits lower in front than behind)
    const at = (s: number, t: number, rr: number): V => { const front = this.sin * this.tx * Math.cos(s * Math.PI * 2) + this.cos * Math.sin(s * Math.PI * 2); return this.column(s, this.joint + up + (t - 0.5) * high - front * 0.7, rr); };
    this.sheet(part, 0, this.n(28), 3, (s, t) => ({ p: at(s, t, r), u: s, q: t * 2 - 1 }), (s, t) => at(s, t, 0.01));
    return part;
  }
  /** Something small and round on the upper: a rosette, a bow's knot, a stud. */
  knob(look: Look, u: number, q: number, r: readonly [number, number, number], o: { on?: boolean; off?: number } = {}): number {
    const part = this.own++;
    this.looks.set(part, look);
    const c = o.on === false ? this.skin(this.along(u) / this.squash, q, o.off ?? 0.4) : this.surface(u, q, o.off ?? 0.4);
    this.sheet(part, 0, this.n(12), this.n(10), (s, t) => { const [a, b] = [s * Math.PI * 2, t * Math.PI]; return { p: this.page(c[0] + Math.cos(a) * Math.sin(b) * r[0], c[1] + Math.sin(a) * Math.sin(b) * r[1], c[2] + Math.cos(b) * r[2]), u: s, q: t }; }, () => this.page(...c));
    return part;
  }

  /** The leg of a boot, up to `top` along the shin: `ease` out from the leg, there and at the ankle. It comes first: the bare leg's end is inside it. */
  shaft(top: number, ease: readonly [number, number], o: { straight?: number } = {}): this {
    const { g, leg } = this;
    this.near.fill(-1e9);
    this.part.fill(0);
    const span = Math.max(0.05, 2 - top);
    const room = (t: number) => lerp(ease[0], ease[1], clamp((t - top) / span, 0, 1));
    let prof = easeBy(leg.skin, room);
    // (a stiff one doesn't follow the calf)
    if (o.straight) {
      const [a, b] = [1, 2].map((c) => [wide(prof, top, c as 1 | 2), wide(prof, 1.94, c as 1 | 2)]);
      prof = prof.map(([t, x, y]) => { const f = clamp((t - top) / (1.94 - top), 0, 1); return [t, lerp(x, lerp(a[0], a[1], f), o.straight as number), lerp(y, lerp(b[0], b[1], f), o.straight as number)] as const; });
    }
    this.boot = { mask: g.mask(limbShape(leg, prof, top, 2.03)), prof, top };
    return this;
  }
  /** Where something on the shaft is on the page, and whether we see it. */
  private onShaft(t: number, round: number): { p: P; seen: boolean } {
    const a = round * RAD;
    const x = this.tx * (this.sin * Math.cos(a) + this.cos * Math.sin(a));
    const z = this.cos * Math.cos(a) - this.sin * Math.sin(a);
    const prof = this.boot?.prof ?? this.leg.skin;
    const off = x * this.leg.side;
    const r = off > 0 ? wide(prof, t, 1) : wide(prof, t, 2);
    // (the round of it seen from above)
    const p = on(this.leg, t, off * r);
    return { p: [p[0], p[1] + z * r * PITCH * 0.8], seen: z > 0.02 };
  }

  // --- painting it ---

  /** Colour everything that's been put in, with its light and its lines. */
  paint(): this {
    const { g, fine } = this;
    const { mat, tone, tex } = g;
    const at = (i: number) => (this.y0 + Math.floor(i / this.w)) * g.w + this.x0 + (i % this.w);
    const shaft = this.boot;
    const boot = this.looks.get(Part.UPPER);
    // (bare, or in a sock)
    const footed = this.looks.get(Part.FOOT)?.mat ?? M.skin;
    if (shaft && boot) this.paintShaft(shaft, boot);
    const all = new Mask(g.w, g.h);
    const n = this.w * this.h;
    // a pixel missed between two parts goes with the one beside it
    for (let i = this.w; i < n - this.w; i++) {
      const [a, b, c, d] = [this.part[i - 1], this.part[i + 1], this.part[i - this.w], this.part[i + this.w]];
      const crack = this.part[i] !== a && a > 0 && a === b && c === d && (a === c || !c);
      if (this.part[i] ? !crack : +!!a + +!!b + +!!c + +!!d < 3) continue;
      const o = a ? i - 1 : i + 1;
      for (const at of [this.part, this.near, this.us, this.qs, this.lit, this.glint]) at[i] = at[o];
    }
    // (nor does one stick out on its own)
    for (let i = this.w; i < n - this.w; i++) if (this.part[i] > Part.LEG && !this.part[i - 1] && !this.part[i + 1] && !this.part[i - this.w] !== !this.part[i + this.w]) this.part[i] = Part.NONE;
    // the end of the leg's own line goes: the foot carries on from it
    for (let i = 0; i < n; i++) {
      if (this.part[i] !== Part.LEG || this.us[i] > this.joint + 1.6) continue;
      const j = at(i);
      if ((mat[j] !== footed && mat[j] !== 0) || shaft?.mask.d[j]) continue;
      const c = i % this.w;
      const inside = c > 1 && c < this.w - 2 && this.part[i - 1] && this.part[i + 1] && this.part[i - 2] && this.part[i + 2];
      if (inside && (mat[j] === 0 || tone[j] === LINE) && this.us[i] < this.joint + 1) { mat[j] = footed; tone[j] = this.lit[i] < 0.3 ? SHADE : BASE; tex[j] = 0; }
    }
    for (let i = 0; i < n; i++) {
      const p = this.part[i];
      if (p === Part.NONE || p === Part.LEG) continue;
      const look = this.looks.get(p);
      if (!look) continue;
      const j = at(i);
      // (the shaft is over the top of a boot's foot)
      if (shaft && shaft.mask.d[j] && p !== Part.SOLE && p !== Part.HEEL && p < Part.OWN && this.toneOf(i, look) >= 0 && this.above(i)) { all.set(j % g.w, Math.floor(j / g.w)); continue; }
      mat[j] = look.mat;
      tone[j] = this.toneOf(i, look);
      tex[j] = this.halfOf(i, look);
      all.set(j % g.w, Math.floor(j / g.w));
    }
    // the lines
    const whole = shaft ? all.or(shaft.mask) : all;
    this.all = whole;
    const reach = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
    const skinny = (p: number) => p === Part.LEG || p === Part.FOOT || (p >= Part.TOE && p < Part.OWN);
    const put: [number, number][] = [];
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        const p = this.part[i];
        if (p === Part.NONE || p === Part.LEG) continue;
        const j = at(i);
        const covered = shaft && shaft.mask.d[j] && this.above(i);
        if (covered) continue;
        let line = -1;
        for (const [u, v] of reach) {
          const [nx, ny] = [x + u, y + v];
          if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
          const m = ny * this.w + nx;
          const o = this.part[m];
          if (o === p) {
            const b = i - (m - i);
            const [bx, by] = [x - u, y - v];
            const slope = bx >= 0 && by >= 0 && bx < this.w && by < this.h && this.part[b] === p ? Math.abs(this.near[i] - this.near[b]) : 0;
            if (Math.abs(this.near[m] - this.near[i]) < 1.7 * this.k + slope * 2) continue;
          }
          if (o === Part.NONE) {
            const k = at(m);
            if (shaft?.mask.d[k]) continue;
            if (skinny(p) && mat[k] === footed) continue;
            line = LINE;
            break;
          }
          if (skinny(p) && skinny(o)) {
            // (between toes: a line beside the big one, and just shade between the small ones)
            if (v === 0 && this.near[m] > this.near[i] && fine && p >= Part.TOE && o >= Part.TOE) line = Math.max(line, Math.min(p, o) === Part.TOE ? DEEP : SHADE);
            continue;
          }
          // the one in front has the line
          if (this.near[m] > this.near[i] && !(p === Part.LINING)) continue;
          const own = this.looks.get(p);
          if (own?.thin && v !== 1) continue;
          const e = own?.edge ?? LINE;
          line = line < 0 ? e : Math.min(line, e);
        }
        if (line >= 0) put.push([j, line]);
      }
    for (const [j, t] of put) { tone[j] = t; tex[j] = 0; }
    // no line where the shaft runs into the foot
    if (shaft && boot) {
      const edge = g.rim(whole, g.lw);
      shaft.mask.each((x, y, i) => {
        if (tone[i] !== LINE || edge.d[i] || this.past(g.dx(x), g.dy(y)) < -16 * this.k) return;
        const beside = [1, 2, 3, 4].map((d) => [x + d, x - d]).flat().find((u) => shaft.mask.has(u, y) && tone[y * g.w + u] !== LINE);
        tone[i] = beside === undefined ? BASE : tone[y * g.w + beside];
        tex[i] = 0;
      });
    }
    if (g.S > 1.5) for (let i = 0; i < n; i++) if (this.part[i] >= Part.TOE && this.part[i] < Part.OWN && this.us[i] > 0.62 && this.us[i] < 0.86 && Math.abs(this.qs[i] - 0.25) < 0.12 && tone[at(i)] > DEEP) { tone[at(i)] = LIGHT; tex[at(i)] = 0; }
    // the outline is as heavy as everyone's
    if (g.lw > 1) {
      const open = (x: number, y: number) => !whole.has(x, y);
      whole.each((x, y, i) => {
        if (tone[i] === LINE || (shaft?.mask.d[i] ?? 0)) return;
        if (!(open(x - 1, y - 1) || open(x + 1, y - 1) || open(x - 1, y + 1) || open(x + 1, y + 1))) return;
        const li = (y - this.y0) * this.w + x - this.x0;
        const p = x >= this.x0 && y >= this.y0 && x < this.x0 + this.w && y < this.y0 + this.h ? this.part[li] : 0;
        if (!p || (skinny(p) && this.us[li] < 0.4)) return;
        const beside = [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([u, v]) => open(x + u, y + v) && mat[(y + v) * g.w + x + u] === 0);
        if (beside) { tone[i] = LINE; tex[i] = 0; }
      });
    }
    return this;
  }
  /** Whether a place of a boot's foot is behind its shaft. */
  private above(i: number): boolean {
    const p = this.part[i];
    if (p !== Part.UPPER && p !== Part.LINING) return true;
    return this.us[i] < 0.44 && this.near[i] < 4.2 * this.k && this.past(this.g.dx((i % this.w) + this.x0), this.g.dy(Math.floor(i / this.w) + this.y0)) < 1.2 * this.k;
  }
  private toneOf(i: number, look: Look): number {
    if (look.tone !== undefined && look.tone <= DEEP) return look.tone;
    const base = look.tone ?? BASE;
    const v = this.lit[i];
    const shiny = look.shine ?? 0;
    if (shiny > 0 && this.g.S > 0.8) {
      if (this.glint[i] > 1.004 - shiny * 0.016) return SHINE;
      if (this.glint[i] > 1 - shiny * 0.052) return Math.min(SHINE, base + 1);
    }
    return v < 0.24 ? Math.max(DEEP, base - 1) : base;
  }
  /** A half-tone where the light turns into the shade. */
  private halfOf(i: number, look: Look): number {
    if (this.g.S < 0.8 || (look.tone !== undefined && look.tone < BASE)) return 0;
    const v = this.lit[i];
    return v < 0.24 ? 0 : v < 0.4 ? -46 : 0;
  }
  private paintShaft(s: NonNullable<Last["boot"]>, look: Look) {
    const { g, leg } = this;
    const { prof, top } = s;
    // its opening, seen a little from above: the back edge behind the leg, the front one round it
    const [a, b] = [on(leg, top, wide(prof, top, 1)), on(leg, top, -wide(prof, top, 2))];
    const rx = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2;
    const tilt = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const mouth = g.mask(oval((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rx, rx * (this.R.rear ? 0.1 : 0.17), tilt));
    const m = g.neat(s.mask.minus(mouth));
    s.mask = m;
    // (what shows of its inside, between the corners)
    mouth.each((_x, y, i) => {
      if (g.mat[i] !== 0 || m.d[i] || y < m.y0) return;
      g.mat[i] = look.mat;
      g.tone[i] = y < m.y0 + g.lw ? LINE : DEEP;
      g.tex[i] = 0;
    });
    g.paint(m, look.mat, { line: (x, y) => this.past(x, y) < 1 });
    // the light on a round leg
    const row = new Map<number, [number, number]>();
    m.each((x, y) => { const r = row.get(y); if (!r) row.set(y, [x, x]); else r[1] = x; });
    const shiny = look.shine ?? 0;
    m.each((x, y, i) => {
      if (g.tone[i] === LINE) return;
      const [from, to] = row.get(y) as [number, number];
      const n = ((x - from) / Math.max(1, to - from)) * 2 - 1;
      const z = Math.sqrt(Math.max(0, 1 - n * n));
      const v = n * LIGHT_FROM[0] + 0.06 + z * LIGHT_FROM[2];
      const base = look.tone ?? BASE;
      g.tone[i] = v < 0.24 ? base - 1 : base;
      g.tex[i] = v >= 0.24 && v < 0.4 ? -46 : 0;
      if (shiny && g.S > 0.8) {
        const f = n * GLINT[0] + z * (GLINT[2] + 0.03);
        // (a long light that narrows to nothing at both ends)
        const down = clamp((y - m.y0 - 3 * g.S) / Math.max(1, (m.y1 - m.y0) * 0.72 - 3 * g.S), 0, 1);
        if (f > 1.002 - shiny * 0.013 * Math.sin(down * Math.PI) ** 0.7) g.tone[i] = Math.min(SHINE, base + 1);
      }
    });
  }

  // --- what's on it ---

  private index(x: number, y: number): number {
    const [u, v] = [x - this.x0, y - this.y0];
    return u < 0 || v < 0 || u >= this.w || v >= this.h ? -1 : v * this.w + u;
  }
  private maskOf(is: (i: number) => boolean): Mask {
    const m = new Mask(this.g.w, this.g.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = y * this.w + x; if (this.part[i] && is(i)) m.set(x + this.x0, y + this.y0); }
    return m;
  }
  /** All of one part that shows. */
  of = (part: "foot" | "upper" | "lining" | "sole" | "heel" | number): Mask => {
    const p = typeof part === "number" ? part : { foot: Part.FOOT, upper: Part.UPPER, lining: Part.LINING, sole: Part.SOLE, heel: Part.HEEL }[part];
    return this.maskOf((i) => this.part[i] === p);
  };
  /** The part of the upper (or the sole or heel, by height) where something holds. */
  where(is: (u: number, q: number) => boolean, part: "upper" | "sole" | "heel" = "upper"): Mask {
    const p = { upper: Part.UPPER, sole: Part.SOLE, heel: Part.HEEL }[part];
    const m = this.maskOf((i) => this.part[i] === p && is(this.us[i], this.qs[i]));
    return this.boot && part === "upper" ? m.minus(this.boot.mask) : m;
  }
  /** Change a piece of the upper: its material, or a tone; with a seam round it. */
  panel(is: (u: number, q: number) => boolean, o: { mat?: number; tone?: number; seam?: number; part?: "upper" | "sole" | "heel" } = {}): Mask {
    const { g } = this;
    const m = this.where(is, o.part);
    m.each((x, y, i) => {
      if (g.tone[i] === LINE) return;
      if (o.mat !== undefined) g.mat[i] = o.mat;
      if (o.tone !== undefined) { g.tone[i] = Math.max(DEEP, g.tone[i] < BASE ? o.tone - 1 : o.tone); if (o.tone !== BASE) g.tex[i] = 0; }
    });
    if (this.fine && o.seam !== undefined) {
      const { near } = this;
      g.rim(m, 1).each((x, y, i) => {
        if (g.tone[i] === LINE) return;
        // (only where the piece ends, not along the shoe's own edge)
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (m.has(x + u, y + v)) continue;
          const [a, b] = [this.index(x, y), this.index(x + u, y + v)];
          if (b >= 0 && this.part[a] === this.part[b] && Math.abs(near[a] - near[b]) < 1.7 * this.k) { g.tone[i] = o.seam as number; g.tex[i] = 0; return; }
        }
      });
    }
    return m;
  }
  /** A texture on the upper: percent darker (−) or lighter (+). */
  grainOf(fn: (px: number, py: number, u: number, q: number) => number, part: "upper" | "sole" | "heel" = "upper"): this {
    const { g } = this;
    const m = this.where(() => true, part);
    const all = part === "upper" && this.boot ? m.or(this.boot.mask) : m;
    all.each((x, y, i) => {
      const j = this.index(x, y);
      if (g.tone[i] !== LINE) g.tex[i] = clamp(g.tex[i] + fn(x, y, j < 0 ? 0 : this.us[j], j < 0 ? 0 : this.qs[j]), -100, 100);
    });
    return this;
  }

  private spot(s: Spot, off = 0): { p: P; seen: boolean } {
    if (!Array.isArray(s)) { const a = s as { t: number; round: number }; return this.onShaft(a.t, a.round); }
    const p = this.page(...this.surface(s[0], s[1], off));
    const g = this.g;
    const [x, y] = [Math.round((p[0] - g.dx(0)) * g.S), Math.round((p[1] - g.dy(0)) * g.S)];
    const i = this.index(x, y);
    return { p: [p[0], p[1]], seen: i >= 0 && this.near[i] < p[2] + 1.5 * this.k };
  }
  /** A line on the upper or the shaft, as far as it shows: a mask. */
  trace(spots: readonly Spot[], w: number | readonly number[] = 0.8, off = 0): Mask {
    const { g } = this;
    // (a smooth line through the places given, checked bit by bit)
    const fine: Spot[] = [];
    if (spots.every((s) => Array.isArray(s))) for (const q of smooth(spots.map((s) => [(s as readonly [number, number])[0] * 30, (s as readonly [number, number])[1] * 9] as Pt), false, 6)) fine.push([q[0] / 30, clamp(q[1] / 9, -1, 1)]);
    else for (let i = 0; i < spots.length - 1; i++) {
      const [a, b] = [spots[i], spots[i + 1]];
      for (let j = 0; j < 5; j++) {
        const f = j / 5;
        if (Array.isArray(a) && Array.isArray(b)) fine.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]);
        else if (!Array.isArray(a) && !Array.isArray(b)) { const [c, d] = [a as { t: number; round: number }, b as { t: number; round: number }]; fine.push({ t: lerp(c.t, d.t, f), round: lerp(c.round, d.round, f) }); } else if (j === 0) fine.push(a);
      }
      if (i === spots.length - 2) fine.push(b);
    }
    let m = new Mask(g.w, g.h);
    let run: P[] = [];
    const end = () => { if (run.length > 1) m = m.or(g.stroke(run, w)); run = []; };
    for (const s of fine) { const q = this.spot(s, off); if (q.seen) run.push(q.p); else end(); }
    end();
    return m;
  }
  /** A seam: a quiet line in the upper's own colour (or in thread of another). */
  seam(spots: readonly Spot[], o: { w?: number; tone?: number; thread?: number; both?: boolean } = {}): this {
    if (!this.fine) return this;
    const { g } = this;
    const upper = this.looks.get(Part.UPPER)?.mat ?? M.shoe;
    for (const f of o.both ? [1, -1] : [1]) {
      const m = this.trace(f === 1 ? spots : spots.map((s): Spot => (Array.isArray(s) ? [s[0], -s[1]] : { t: (s as { t: number }).t, round: -(s as { round: number }).round })), o.w ?? 0.8);
      m.each((x, y, i) => {
        if (g.tone[i] === LINE || g.mat[i] !== upper) return;
        if (o.thread !== undefined) { if ((x + y) % 3) { g.mat[i] = o.thread; g.tone[i] = BASE; g.tex[i] = 0; } return; }
        g.tone[i] = o.tone ?? DEEP;
        g.tex[i] = 0;
      });
    }
    return this;
  }
  /** Laces: each across between two places the same way out on both sides, straight or crossed, over a dark tongue. */
  laces(rows: readonly Spot[], out: number, o: { cord?: number; cross?: boolean; bow?: boolean; w?: number; eyes?: number; tongue?: number } = {}): this {
    const { g, fine } = this;
    const cord = o.cord ?? M.jewel;
    const both = (s: Spot, f: number): Spot => (Array.isArray(s) ? [s[0], f * out * 0.1] : { t: (s as { t: number }).t, round: f * out * 12 });
    const w = o.w ?? 1.1;
    const shoe = this.looks.get(Part.UPPER)?.mat ?? M.shoe;
    // (small pictures have every other one)
    const list = fine ? rows : rows.filter((_r, i) => i % 2 === 0);
    // the gap they close, darker
    if (fine) {
      const l = list.map((s) => this.spot(both(s, -0.82)));
      const r = list.map((s) => this.spot(both(s, 0.82)));
      const ok = list.map((_s, i) => l[i].seen || r[i].seen);
      const gap = g.mask([...l.filter((_q, i) => ok[i]).map((q) => q.p), ...r.filter((_q, i) => ok[i]).map((q) => q.p).reverse()]).and(this.all);
      gap.each((_x, _y, i) => { if (g.tone[i] !== LINE && g.mat[i] === shoe) { if (o.tongue !== undefined) g.mat[i] = o.tongue; g.tone[i] = SHADE; g.tex[i] = 0; } });
    }
    const bars: [Spot, Spot][] = o.cross && fine ? list.slice(0, -1).flatMap((s, i): [Spot, Spot][] => [[both(s, -1), both(list[i + 1], 1)], [both(s, 1), both(list[i + 1], -1)]]) : list.map((s): [Spot, Spot] => [both(s, -1), both(s, 1)]);
    for (const [a, b] of bars) {
      const m = this.trace(Array.isArray(a) ? [a, [((a as readonly number[])[0] + (b as readonly number[])[0]) / 2, 0], b] : [a, b], w, 0.3).and(this.all);
      if (fine && !o.cross) g.shade(m.shift(0, 1), shoe, DEEP);
      m.each((_x, _y, i) => { g.mat[i] = cord; g.tone[i] = BASE; g.tex[i] = 0; });
    }
    if (o.eyes !== undefined && g.S > 1.2) for (const s of rows) for (const f of [-1.25, 1.25]) { const q = this.spot(both(s, f)); if (q.seen) this.dot(q.p, 0.45, o.eyes); }
    if (o.bow && fine) this.bow(both(rows[0], -0.1), cord);
    return this;
  }
  /** A tied bow lying on the shoe: two loops and two ends. */
  bow(s: Spot, cord: number, size = 1): this {
    const { g } = this;
    const q = this.spot(s, 0.8);
    if (!q.seen) return this;
    const [x, y] = q.p;
    for (const f of [-1, 1]) {
      const loop = g.stroke(smooth([[x, y], [x + f * 2.2 * size, y - 1.1 * size], [x + f * 3.3 * size, y + 0.5 * size], [x + f * 1.8 * size, y + 0.9 * size], [x, y]], false), 0.8);
      const end = g.stroke([[x, y], [x + f * 1.5 * size, y + 2.8 * size]], 0.8);
      for (const m of [loop, end]) { g.shade(m.shift(0, 1), M.shoe, DEEP); m.each((_x, _y, i) => { if (!g.mat[i]) return; g.mat[i] = cord; g.tone[i] = BASE; g.tex[i] = 0; }); }
    }
    return this;
  }
  dot(p: P, r: number, mat: number, tone = LIGHT): this {
    const { g } = this;
    const m = g.mask(oval(p[0], p[1], r, r));
    if (m.empty) m.set(Math.round((p[0] - g.dx(0)) * g.S), Math.round((p[1] - g.dy(0)) * g.S));
    m.each((_x, _y, i) => { if (!g.mat[i]) return; g.mat[i] = mat; g.tone[i] = tone; g.tex[i] = 0; });
    return this;
  }
  /** A stud, an eyelet or a button at a place, if it shows. */
  stud(s: Spot, mat: number, r = 0.6, off = 0.3): this {
    const q = this.spot(s, off);
    return q.seen ? this.dot(q.p, r, mat) : this;
  }
  /** A buckle: a little square frame. */
  buckle(p: P, size = 1.7, mat: number = M.metal): this {
    const { g } = this;
    if (g.S < 0.8) return this;
    const box = (r: number) => g.mask([[p[0] - r, p[1] - r * 0.9], [p[0] + r, p[1] - r * 0.9], [p[0] + r, p[1] + r * 0.9], [p[0] - r, p[1] + r * 0.9]]);
    const out = box(size);
    out.each((_x, _y, i) => { if (!g.mat[i]) return; g.mat[i] = mat; g.tone[i] = BASE; g.tex[i] = 0; });
    if (g.S > 1.5) box(size * 0.42).each((_x, _y, i) => { if (g.mat[i] === mat) g.tone[i] = DEEP; });
    g.shade(g.away(out, 0.6, 0.6), mat, SHADE);
    return this;
  }
  /** Where a strap is on the page, part of the way across it (0…1), if we see it there. */
  strapAt(part: number, s: number): P | null {
    let [x, y, n] = [0, 0, 0];
    for (let i = 0; i < this.part.length; i++) if (this.part[i] === part && Math.abs(this.us[i] - s) < 0.09 && Math.abs(this.qs[i]) < 0.7) { x += i % this.w; y += Math.floor(i / this.w); n++; }
    return n ? [this.g.dx(x / n + this.x0), this.g.dy(y / n + this.y0)] : null;
  }
  /** Colour part of a strap, by how far across it a place is (−1 … 1). */
  across(part: number, is: (across: number) => boolean, mat: number): this {
    const { g } = this;
    this.maskOf((i) => this.part[i] === part && is(this.qs[i])).each((_x, _y, i) => { if (g.tone[i] !== LINE) g.mat[i] = mat; });
    return this;
  }
  /** A place on the shaft, whether we see it or not. */
  shaftAt = (t: number, round: number): P => this.onShaft(t, round).p;
  spotAt = (s: Spot): P | null => { const q = this.spot(s); return q.seen ? q.p : null; };

  /** A shadow on the foot from what's over it. */
  under(part: number, dx = 0.3, dy = 1): this {
    const { g } = this;
    const m = this.of(part);
    m.shift(g.px(dx), g.px(dy, 1)).minus(m).each((_x, _y, i) => { if ((g.mat[i] === M.skin || g.mat[i] === M.sock) && g.tone[i] > SHADE) { g.tone[i] = SHADE; g.tex[i] = 0; } });
    return this;
  }
  /** Rough or knobbly texture, the same every time. */
  speck = (x: number, y: number, seed = 0) => hash(x, y + seed * 131);
}

const RAD = Math.PI / 180;
/** The low upper most shoes start from. */
export const LOW: Rows = [[0, 10], [0.06, 9.4], [0.2, 7.4], [0.3, 8.6], [0.36, 12], [0.5, 9.6], [0.6, 7.8], [0.72, 6], [0.84, 5.2], [0.93, 4.3], [1, 2.4]];
/** The bare foot: half its width, and how high its top is, from heel to toe. */
const SOLE_OF_FOOT: Rows = [[0, 0], [0.02, 1.9], [0.07, 3.1], [0.14, 3.7], [0.28, 3.5], [0.44, 3.6], [0.58, 4.5], [0.7, 5], [0.8, 4.9], [0.9, 3.9], [1, 0]];
const TOP_OF_FOOT: Rows = [[0, 5], [0.05, 8.4], [0.14, 9.6], [0.34, 9.6], [0.44, 8.2], [0.56, 6.3], [0.68, 4.8], [0.8, 3.7], [0.9, 2.8], [1, 1.4]];
/** The toes, from the big one: how far in, how thick, and where each starts and ends. */
const BARE_TOES: readonly (readonly [number, number, number, number])[] = [[3, 1.95, 12.6, 21.6], [0.55, 1.4, 13, 21.2], [-1.35, 1.32, 12.8, 20.2], [-3, 1.25, 12, 18.8], [-4.4, 1.2, 10.8, 16.9]];

const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A way turned round a line of length 1 by an angle. */
const spin = (v: V, round: V, by: number): V => {
  const [c, s, d] = [Math.cos(by), Math.sin(by), dot(round, v)];
  const x = cross(round, v);
  return [v[0] * c + x[0] * s + round[0] * d * (1 - c), v[1] * c + x[1] * s + round[1] * d * (1 - c), v[2] * c + x[2] * s + round[2] * d * (1 - c)];
};
const unit = (v: V): V => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };

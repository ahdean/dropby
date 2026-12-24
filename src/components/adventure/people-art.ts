/**
 * People, drawn in detail: a look's parts (src/lib/adventure/looks.ts) are
 * smooth shapes in "design units" (the figure is 44 across and 68 tall, the
 * middle at x = 21.5), drawn at whatever size is asked for, without blurring
 * the edges, so they stay crisp pixels at any detail:
 *
 * - the full body is 220 × 340 pixels (5 to a unit);
 * - the portrait, from the chest up, has the same number of pixels
 *   (273 × 273, 6.5 to a unit), so the face has even more;
 * - smaller versions for lists, and quarter-size ones for the story's films.
 *
 * The parts are laid down in order: hair behind, the body, bottoms, shoes,
 * the top, neckwear, the head and face (eyes with irises, pupils, glints,
 * lids, lashes and brows; a nose; lips), a beard, hair in front (strands
 * that flow from the parting, a shine round the head, tips at the ends,
 * waves, curls, coils, locs and braids), a hat, glasses and earrings. Then
 * each piece is shaded down its right side and lower edge, hair darkens
 * where it falls over the face, and the figure gets an outline in a dark
 * shade of whatever it edges. Every pixel is one of the person's colours
 * (`personPalette`), then turned into an image.
 *
 * Design layout: y from −4 (room for tall hats) to 64: the top of the head
 * near 3, brows 13, eyes 17, the mouth 25, the chin 29, the neck to 31, the
 * top from 31, hips 43–49, legs 50–59 and shoes 60–64.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";
import {
  CLOTH_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  SKINS,
  choiceOf,
  lookKey,
  type BeardP,
  type BottomP,
  type Choice,
  type ColourChoice,
  type EyeP,
  type FaceP,
  type GlassesP,
  type HairP,
  type HatP,
  type JewelP,
  type Look,
  type MouthP,
  type Sex,
  type ShoeP,
  type TopP,
} from "@/lib/adventure/looks";

type P<T> = Choice & { p: T };

/** What part of the design to draw: its corner and size (in units), and pixels per unit. */
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
}

/** The whole figure, and the portrait (chest up), each with about 75,000 pixels. */
export const VIEWS = {
  full: { x: -0.5, y: -4.5, w: 44, h: 68, scale: 5 },
  portrait: { x: 0.5, y: -3.5, w: 42, h: 42, scale: 6.5 },
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

/** Fewer pixels for small pictures (lists, the arena, the village). */
const LOW = 0.4;

export interface Raster {
  w: number;
  h: number;
  /** RGBA, row by row. */
  data: Uint8ClampedArray;
}

const CX = 21.5;
/** The x mirroring x across the middle. */
const mx = (x: number) => 2 * CX - x;
const DOT = 46;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** A triangle wave, 0 to 1 and back, once per unit of t. */
const tri = (t: number) => {
  const f = t - Math.floor(t);
  return 1 - Math.abs(f * 2 - 1);
};
/** Rounded bumps, 0 to 1, once per unit of t: the ends of clumps of hair. */
const clump = (t: number) => Math.pow(Math.sin(Math.PI * (t - Math.floor(t))), 0.6);
/** A steady "random" number in 0–1 from a number. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type Pt = [number, number];

class Canvas {
  readonly W: number;
  readonly H: number;
  readonly S: number;
  readonly ox: number;
  readonly oy: number;
  readonly c: Uint8Array;
  constructor(v: View, scale: number) {
    this.S = scale;
    this.ox = v.x;
    this.oy = v.y;
    this.W = Math.round(v.w * scale);
    this.H = Math.round(v.h * scale);
    this.c = new Uint8Array(this.W * this.H).fill(DOT);
  }
  X(px: number) {
    return this.ox + (px + 0.5) / this.S;
  }
  Y(py: number) {
    return this.oy + (py + 0.5) / this.S;
  }
  /** Visit every pixel whose centre is in the design box. */
  each(x0: number, y0: number, x1: number, y1: number, fn: (i: number, x: number, y: number) => void) {
    const p0 = Math.max(0, Math.ceil((x0 - this.ox) * this.S - 0.5));
    const p1 = Math.min(this.W - 1, Math.floor((x1 - this.ox) * this.S - 0.5));
    const q0 = Math.max(0, Math.ceil((y0 - this.oy) * this.S - 0.5));
    const q1 = Math.min(this.H - 1, Math.floor((y1 - this.oy) * this.S - 0.5));
    for (let q = q0; q <= q1; q++) {
      const y = this.Y(q);
      for (let p = p0; p <= p1; p++) fn(q * this.W + p, this.X(p), y);
    }
  }
  /** Fill the box where `test` says. */
  fill(x0: number, y0: number, x1: number, y1: number, ch: string, test?: (x: number, y: number, cur: string) => boolean) {
    const k = ch.charCodeAt(0);
    this.each(x0, y0, x1, y1, (i, x, y) => {
      if (!test || test(x, y, String.fromCharCode(this.c[i]))) this.c[i] = k;
    });
  }
  /** Change pixels: `fn` gives the new colour, or null to leave it. */
  map(x0: number, y0: number, x1: number, y1: number, fn: (x: number, y: number, cur: string, i: number) => string | null) {
    this.each(x0, y0, x1, y1, (i, x, y) => {
      const n = fn(x, y, String.fromCharCode(this.c[i]), i);
      if (n) this.c[i] = n.charCodeAt(0);
    });
  }
  recolor(x0: number, y0: number, x1: number, y1: number, from: string, to: string | ((x: number, y: number) => string | null)) {
    this.map(x0, y0, x1, y1, (x, y, cur) => (from.includes(cur) ? (typeof to === "string" ? to : to(x, y)) : null));
  }
  get(x: number, y: number) {
    const p = Math.floor((x - this.ox) * this.S);
    const q = Math.floor((y - this.oy) * this.S);
    return p >= 0 && q >= 0 && p < this.W && q < this.H ? String.fromCharCode(this.c[q * this.W + p]) : ".";
  }
  box(x0: number, y0: number, x1: number, y1: number, ch: string) {
    this.fill(x0, y0, x1, y1, ch);
  }
  ell(cx: number, cy: number, rx: number, ry: number, ch: string, keep?: (x: number, y: number, cur: string) => boolean) {
    this.fill(cx - rx, cy - ry, cx + rx, cy + ry, ch, (x, y, cur) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!keep || keep(x, y, cur)));
  }
  /** The rim of an ellipse, `t` units thick. */
  ring(cx: number, cy: number, rx: number, ry: number, t: number, ch: string) {
    this.fill(cx - rx, cy - ry, cx + rx, cy + ry, ch, (x, y) => {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      const di = ((x - cx) / Math.max(0.01, rx - t)) ** 2 + ((y - cy) / Math.max(0.01, ry - t)) ** 2;
      return d <= 1 && di > 1;
    });
  }
  poly(pts: Pt[], ch: string, keep?: (x: number, y: number, cur: string) => boolean) {
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), ch, (x, y, cur) => inside(pts, x, y) && (!keep || keep(x, y, cur)));
  }
  /** A line `t` units thick with round ends. */
  line(x0: number, y0: number, x1: number, y1: number, t: number, ch: string, keep?: (x: number, y: number, cur: string) => boolean) {
    const r = Math.max(t / 2, 0.5 / this.S);
    this.fill(Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r, ch, (x, y, cur) => segDist(x, y, x0, y0, x1, y1) <= r && (!keep || keep(x, y, cur)));
  }
  /** A line through points, its thickness going from t0 to t1. */
  stroke(pts: Pt[], t0: number, t1: number, ch: string, keep?: (x: number, y: number, cur: string) => boolean) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const t = t0 + ((t1 - t0) * (i + 0.5)) / Math.max(1, pts.length - 1);
      this.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], t, ch, keep);
    }
  }
  /** Rows from y0 to y1, `hw(y)` either side of the middle. */
  span(y0: number, y1: number, hw: (y: number) => number, ch: string, keep?: (x: number, y: number, cur: string) => boolean) {
    this.fill(CX - 22, y0, CX + 22, y1, ch, (x, y, cur) => Math.abs(x - CX) <= hw(y) && (!keep || keep(x, y, cur)));
  }
}

function inside(pts: Pt[], x: number, y: number) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
}

function segDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = dx * dx + dy * dy;
  const t = l ? clamp(((px - x0) * dx + (py - y0) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

/** Points along a quadratic curve. */
function curve(a: Pt, b: Pt, c: Pt, n = 12): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]] as Pt;
  });
}

/** Points round part of an ellipse, from angle a0 to a1 (radians; 0 is to the right, going down). */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });
}

const flipPts = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [mx(x), y]);

// --- Bodies ----------------------------------------------------------------------------------

interface Body {
  sex: Sex;
  /** The head's half-width at a row (0 outside it). */
  fw: (y: number) => number;
  chin: number;
  eye: { x: number; y: number; rx: number; ry: number };
  mouthY: number;
  neck: number;
  torso: (y: number) => number;
  /** The left arm: shoulder and wrist centres, and half its width. */
  arm: { x0: number; y0: number; x1: number; y1: number; hw: number };
  hand: { x: number; y: number; rx: number; ry: number };
  /** The left leg in trousers, and bare: [y, outer x, inner x] down the leg. */
  leg: [number, number, number][];
  bare: [number, number, number][];
  /** The middle of the left foot, and half its length. */
  footX: number;
  footW: number;
}

const table = (pts: [number, number][]) => (y: number) => {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++)
    if (y <= pts[i][0]) {
      const [y0, w0] = pts[i - 1];
      const [y1, w1] = pts[i];
      return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
    }
  return pts[pts.length - 1][1];
};

const WOMAN: Body = {
  sex: "f",
  fw: (y) => {
    const R = 11.1;
    const cy = 14.6;
    if (y < cy - R) return 0;
    if (y < cy) return Math.sqrt(R * R - (y - cy) ** 2);
    if (y <= 18) return R;
    const t = (y - 18) / 10.9;
    return t >= 1 ? 0 : R * Math.pow(1 - Math.pow(t, 1.9), 0.62);
  },
  chin: 28.9,
  eye: { x: 16.5, y: 17.4, rx: 2.55, ry: 2.35 },
  mouthY: 25.0,
  neck: 3.0,
  torso: table([[30.4, 3.6], [30.9, 6.2], [31.5, 8.3], [32.3, 9.5], [33.5, 9.8], [36, 9.5], [38, 8.7], [40.5, 8.0], [42, 8.1], [44, 8.9], [46.5, 9.3], [49.6, 9.3]]),
  arm: { x0: 10.9, y0: 32.5, x1: 10.1, y1: 43.4, hw: 1.35 },
  hand: { x: 10.1, y: 44.9, rx: 1.45, ry: 1.75 },
  leg: [[49.4, 13.6, 21.1], [54.5, 15.0, 20.6], [59.7, 15.9, 19.9]],
  bare: [[48.5, 14.8, 20.3], [54.5, 15.6, 19.9], [56.5, 16.2, 19.5], [59.7, 16.6, 19.3]],
  footX: 17.8,
  footW: 2.9,
};

const MAN: Body = {
  sex: "m",
  fw: (y) => {
    const R = 11.9;
    const cy = 14.5;
    if (y < cy - R) return 0;
    if (y < cy) return Math.sqrt(R * R - (y - cy) ** 2);
    if (y <= 20) return R;
    const t = (y - 20) / 9.3;
    return t >= 1 ? 0 : R * Math.pow(1 - Math.pow(t, 2.6), 0.55);
  },
  chin: 29.3,
  eye: { x: 16.7, y: 17.5, rx: 2.35, ry: 1.85 },
  mouthY: 25.4,
  neck: 3.9,
  torso: table([[30.4, 4.4], [30.9, 8], [31.5, 10.6], [32.3, 11.8], [33.5, 12.1], [45, 12], [46.5, 11.6], [49.6, 11.5]]),
  arm: { x0: 8.6, y0: 32.5, x1: 8.0, y1: 43.4, hw: 1.85 },
  hand: { x: 8.0, y: 45.1, rx: 1.9, ry: 2.0 },
  leg: [[49.4, 11.9, 21.1], [54.5, 13.0, 20.8], [59.7, 13.7, 20.4]],
  bare: [[48.5, 13.0, 20.4], [54.5, 13.9, 20.2], [59.7, 14.7, 19.6]],
  footX: 17.0,
  footW: 3.7,
};

/** The arm's centre at a row. */
const armX = (B: Body, y: number) => B.arm.x0 + ((B.arm.x1 - B.arm.x0) * (y - B.arm.y0)) / (B.arm.y1 - B.arm.y0);

/** A leg as a shape, from a table of rows, between rows y0 and y1, `grow` wider outward (and `growIn` inward) toward the bottom. */
function legShape(rows: [number, number, number][], y0: number, y1: number, grow = 0, growIn = 0): Pt[] {
  const at = (y: number): [number, number] => {
    for (let i = 1; i < rows.length; i++)
      if (y <= rows[i][0] || i === rows.length - 1) {
        const [ya, a0, a1] = rows[i - 1];
        const [yb, b0, b1] = rows[i];
        const t = clamp((y - ya) / (yb - ya), 0, 1);
        return [a0 + (b0 - a0) * t, a1 + (b1 - a1) * t];
      }
    return [rows[0][1], rows[0][2]];
  };
  const ys = [y0, ...rows.map((r) => r[0]).filter((y) => y > y0 && y < y1), y1];
  const k = (y: number) => (y - y0) / Math.max(1, y1 - y0);
  const left = ys.map((y) => [at(y)[0] - grow * k(y), y] as Pt);
  const right = ys.map((y) => [at(y)[1] + growIn * k(y), y] as Pt).reverse();
  return [...left, ...right];
}

const inFace = (B: Body, x: number, y: number) => Math.abs(x - CX) <= B.fw(y);

// --- Hair -------------------------------------------------------------------------------------

interface HairShape {
  crown: NonNullable<HairP["crown"]>;
  fringe: NonNullable<HairP["fringe"]>;
  length: NonNullable<HairP["length"]>;
  texture: NonNullable<HairP["texture"]>;
  vol: number;
}

const LEN_END = { crop: 13.6, ear: 22, chin: 27.6, shoulder: 34, chest: 42, waist: 52 } as const;
const HEAD_CY = 14.6;

function shapeOf(p: HairP): HairShape {
  return { crown: p.crown ?? "round", fringe: p.fringe ?? "open", length: p.length ?? "crop", texture: p.texture ?? "straight", vol: p.vol ?? 0 };
}

/** The cap of hair over the head: its half-width and height. */
function capOf(s: HairShape, B: Body): [number, number] {
  const base = B.sex === "m" ? 13.3 : 12.7;
  const rx = base + (s.crown === "volume" ? 1 : 0) - (s.crown === "flat" ? 0.5 : 0) + s.vol * 0.6 + (s.texture === "curly" ? 0.9 : 0);
  const ry = base - 0.3 + (s.crown === "volume" ? 1.5 : 0) - (s.crown === "flat" ? 0.7 : 0) + s.vol * 0.5 + (s.texture === "curly" ? 0.8 : 0);
  return [rx, ry];
}

/** Where the fringe ends at a column over the face: strands end in points. */
function fringeEdge(f: HairShape["fringe"], x: number): number {
  const d = Math.abs(x - CX);
  switch (f) {
    case "blunt":
      return 12.1 + 0.55 * clump(x / 1.6);
    case "side": {
      const base = x <= 14.8 ? 8.2 : Math.min(15.4, 8.2 + (x - 14.8) * 0.37);
      return base + (x > 14.8 ? 1.0 * clump((x - 14.8) / 2.4) : 0);
    }
    case "curtain":
      return 7.0 + d * 0.5 + 0.6 * clump(d / 2.6) * clamp(d / 3, 0, 1);
    case "middle":
      return 6.3 + d * 0.38;
    case "wispy":
      return 11.2 + 1.2 * clump(x / 1.5) - (Math.floor(x / 1.5) % 3 === 0 ? 1.6 : 0);
    case "longSide": {
      const base = x <= 14.8 ? 8.2 : Math.min(21, 8.2 + (x - 14.8) * 0.66);
      return base + (x > 14.8 ? 1.3 * clump((x - 14.8) / 2.2) : 0);
    }
    case "short":
      return 9.4 + 0.8 * clump(x / 1.3);
    case "parted":
      return x < 15.6 ? 8.0 : 9.6 + 0.7 * clump((x - 15.6) / 1.9);
    case "slick":
      return 7.0 + d * 0.12;
    case "receding":
      return d > 7.5 ? 10.8 - (d - 7.5) * 0.2 : 8.5;
    case "none":
      return -20;
    default:
      return 8.0 + (d / 12) ** 2 * 2.2;
  }
}

/** Where strands flow from (the parting, or the crown). */
function partOf(s: HairShape): Pt {
  switch (s.fringe) {
    case "side":
    case "parted":
    case "longSide":
      return [15.6, 3.2];
    case "curtain":
    case "middle":
      return [CX, 2.6];
    case "slick":
      return [CX, -9];
    default:
      return [CX + 1.5, 1.5];
  }
}

/** Above the ears, hair keeps to the round of the head (a little outside the cap). */
const roundTop = (rx: number, ry: number, x: number, y: number, out = 1.2) => y >= HEAD_CY || ((x - CX) / (rx + out)) ** 2 + ((y - HEAD_CY) / (ry + out * 0.5)) ** 2 <= 1;

/** Long hair down both sides, in front of the shoulders. */
function lockTest(s: HairShape, x: number, y: number, rx: number, ry: number): boolean {
  const end = LEN_END[s.length];
  if (y < 9 || y > end + 0.2 || !roundTop(rx, ry, x, y, 0.6)) return false;
  const lx = x <= CX ? x : mx(x);
  const wave = s.texture === "wavy" ? Math.sin(y * 0.55) * 0.75 : 0;
  const curl = s.texture === "curly" ? 1.1 + Math.sin(y * 1.25) * 0.55 : 0;
  let inner = y < 25.5 ? 11.7 : Math.min(13.6, 11.7 + (y - 25.5) * 0.22);
  let outer = 7.4 - clamp((y - 20) * 0.09, 0, 2) + wave - curl;
  if (s.length === "ear") outer += 1.2;
  const taper = end - y < 3 ? (3 - (end - y)) * 0.45 : 0;
  inner -= taper * 0.6;
  outer += taper;
  if (lx < outer || lx > inner) return false;
  const tips = s.length === "chin" ? 0.4 : 1.2;
  return y < end - tips * (1 - clump(lx / 1.4));
}

function hairBack(g: Canvas, p: HairP, B: Body) {
  const s = shapeOf(p);
  const [crx, cry] = capOf(s, B);
  const end = LEN_END[s.length];
  if (s.crown === "coily") {
    g.ell(CX, 13, 17 + s.vol, 15 + s.vol * 0.6, "H");
  } else if (end > 22 && !["bald", "buzz", "fade", "balding"].includes(s.crown)) {
    const wide = s.texture === "curly" ? 2 : s.texture === "wavy" ? 1 : 0;
    g.span(
      7,
      end + 0.5,
      (y) => {
        const wave = s.texture === "wavy" ? Math.sin(y * 0.55) * 0.8 : s.texture === "curly" ? Math.sin(y * 1.2) * 0.6 : 0;
        const taper = end - y < 3 ? (3 - (end - y)) * 0.8 : 0;
        return Math.min(16.5 + wide, crx + 1.2 + Math.max(0, y - HEAD_CY) * 0.42) + wave - taper;
      },
      "H",
      (x, y) => y < end - 1.1 * (1 - clump(x / 1.4)) && roundTop(crx, cry, x, y, 1.4),
    );
  }
  switch (p.tie) {
    case "ponyHigh":
      g.ell(32.2, 3.4, 3.3, 2.7, "H");
      g.stroke(curve([33.5, 4.5], [39.5, 15], [35.5, 32]), 6.2, 1.2, "H");
      break;
    case "ponyLow":
      g.stroke(curve([31.5, 18.5], [36, 28], [33.5, 41]), 5, 1, "H");
      break;
    case "mullet":
      g.span(17, 34, (y) => Math.min(13.8, 11 + (y - 17) * 0.25) - (y > 31 ? (y - 31) * 0.8 : 0), "H", (x, y) => y < 34 - 0.9 * tri(x / 1.2));
      break;
    case "twin":
    case "twinLow": {
      const y0 = p.tie === "twin" ? 5 : 18;
      for (const m of [false, true]) {
        const pts = curve([6.5, y0], [1.5, y0 + 14], [5, y0 + 28]);
        g.stroke(m ? flipPts(pts) : pts, 6.4, 1.6, "H");
      }
      break;
    }
    case "halfUp":
      g.ell(28.5, 0.3, 3.6, 3.1, "H");
      break;
    case "bunLow":
      g.ell(31.2, 21, 4.2, 4.2, "H");
      break;
  }
  // strands down the hair behind
  g.map(0, -4, 44, 64, (x, y, cur) => {
    if (cur !== "H") return null;
    const k = Math.floor((x + (s.texture === "wavy" ? Math.sin(y * 0.55) * 0.75 : 0)) / 0.9);
    return hash(k * 4.7) < 0.3 ? "I" : null;
  });
}

function hairFront(g: Canvas, p: HairP, B: Body) {
  const s = shapeOf(p);
  const v = s.vol;
  if (s.crown === "bald" || s.crown === "balding") {
    if (s.crown === "balding")
      for (const m of [false, true]) {
        const pts: Pt[] = [[8.6, 9], [12.4, 8.4], [12.6, 17.5], [9.4, 19]];
        g.poly(m ? flipPts(pts) : pts, "h");
      }
    // a gleam on the head
    g.ell(17.5, 6.5, 2.2, 1.2, "t", (x, y, cur) => cur === "s");
    hairTexture(g, s, B);
    return;
  }
  const [rx, ry] = capOf(s, B);
  if (s.crown === "buzz" || s.crown === "fade" || s.crown === "mohawk") {
    // close-cropped: stubble on the skull
    const dens = s.crown === "buzz" ? 0.62 + v * 0.1 : 0.45;
    g.map(CX - 13, 1, CX + 13, 17, (x, y, cur, i) => {
      if (!(((x - CX) / 12.6) ** 2 + ((y - HEAD_CY) / 12.2) ** 2 <= 1)) return null;
      const limit = Math.abs(x - CX) < 9.8 ? fringeEdge(s.fringe === "open" ? "open" : "slick", x) : 15;
      if (y > limit) return null;
      return hash(i * 0.731) < dens ? "h" : null;
    });
    if (s.crown === "fade") {
      g.ell(CX, 12.4, 11.6 + v * 0.5, 10.6 + v * 0.5, "h", (x, y) => y < 8.6 + 0.4 * tri(x / 1.2) && Math.abs(x - CX) < 10.2);
      if (s.texture === "curly") for (let x = 12.5; x <= 30.5; x += 2.6) g.ell(x, 3.2, 1.6, 1.5, "h");
      if (s.fringe === "side") g.poly([[12, 6], [33, 4.6], [33.4, 10], [20, 9]], "h");
      if (s.fringe === "slick") g.box(12, 5.5, 31, 8.2, "h");
    }
    if (s.crown === "mohawk") g.poly([[18, 9], [18.2, -1], [19.5, -3.6], [21.5, -1.8], [23.5, -3.6], [24.8, -1], [25, 9]], "h");
  } else if (s.crown === "coily") {
    g.ell(CX, 12, 16 + v, 13.5 + v * 0.6, "h", (x, y) => (Math.abs(x - CX) < 10 ? y < 8.8 + 0.5 * tri(x / 1.1) : y < 22));
  } else {
    const side = s.length === "crop" ? 13.6 : s.length === "ear" ? LEN_END.ear : 15;
    const edge = (x: number) => {
      const fe = fringeEdge(s.fringe, x);
      const ramp = clamp((Math.abs(x - CX) - 9.4) / 1.6, 0, 1);
      return fe + (side - fe) * ramp;
    };
    g.ell(CX, HEAD_CY, rx, ry, "h", (x, y) => y < edge(x));
    // a fringe longer than the cap's ellipse reaches
    g.fill(10, 5, 33, 22, "h", (x, y) => y < fringeEdge(s.fringe, x) && y > 8 && Math.abs(x - CX) < 11.5 && ((x - CX) / (rx + 0.3)) ** 2 + ((y - HEAD_CY) / (ry + 4)) ** 2 <= 1);
  }
  // shapes on top
  switch (s.crown) {
    case "quiff":
      g.ell(24, 2.8, 8, 4.6, "h", (x, y) => y < 7.2);
      g.ell(26, 0.6, 4.2, 2.6, "h");
      break;
    case "pomp":
      g.ell(22, 1.6, 11, 5.6, "h", (x, y) => y < 8);
      break;
    case "messy":
      // swept tufts, leaning the way the hair is brushed
      for (const [x, y, w] of [[12.5, 3.2, 1.8], [17, 0.8, 2], [22.5, 0, 2.2], [28, 1.4, 1.8]] as const)
        g.poly([[x - w, y + 3], [x - w * 0.3, y + 1.0], [x + w * 0.8, y - 0.1], [x + w * 0.5, y + 1.5], [x + w, y + 3]], "h");
      break;
    case "spiky":
      for (const [x, y] of [[10, 2], [14.5, -2], [19.5, -3.8], [24.5, -3.8], [29.5, -2], [33.5, 2]] as const) g.poly([[x - 3, y + 5.2], [x + 0.4, y - 1], [x + 3, y + 5.2]], "h");
      break;
    case "fauxhawk":
      g.poly([[16, 5], [18, -1], [21, -2.2], [23, -2.2], [26, -1], [28, 5]], "h");
      break;
    case "curly":
      for (let i = 0; i <= 14; i++) {
        const a = Math.PI + (i / 14) * Math.PI;
        g.ell(CX + Math.cos(a) * (rx - 0.4), HEAD_CY + Math.sin(a) * (ry - 0.4), 2.3, 2.3, "h", (x, y) => y < 15);
      }
      break;
  }
  // long hair down the sides
  if (!["coily", "buzz", "fade", "mohawk"].includes(s.crown) && LEN_END[s.length] > 22) g.fill(0, 8, 44, LEN_END[s.length] + 0.5, "h", (x, y) => lockTest(s, x, y, rx, ry));
  // ties in front
  switch (p.tie) {
    case "bunTop":
      g.ell(CX, -0.6, 5, 4.2, "h");
      g.box(18, 2.6, 25, 3.5, "x");
      break;
    case "manBun":
      g.ell(22, -0.4, 4, 3.4, "h");
      g.box(19, 2.2, 25, 3.0, "x");
      break;
    case "topKnot":
      g.ell(22, -1, 3.2, 3, "h");
      g.box(20, 1.2, 24, 1.9, "x");
      break;
    case "spaceBuns":
      g.ell(11.4, 1.6, 4.5, 4.2, "h");
      g.ell(31.6, 1.6, 4.5, 4.2, "h");
      break;
    case "puff":
      g.ell(CX, -1, 8.6, 5.6, "h");
      g.box(14, 3.6, 29, 5, "x");
      break;
    case "ponyHigh":
      g.box(30, 1.8, 33.6, 3.2, "x");
      break;
    case "ponySide":
      g.stroke(curve([32.5, 13], [37.5, 24], [34, 37]), 5, 1.2, "h");
      g.box(31.6, 14.2, 36, 15.6, "x");
      break;
    case "twin":
      g.box(2.2, 5.6, 7.8, 7.2, "x");
      g.box(35.2, 5.6, 40.8, 7.2, "x");
      break;
    case "twinLow":
      g.box(2.6, 18.6, 7.6, 20.2, "x");
      g.box(35.4, 18.6, 40.4, 20.2, "x");
      break;
    case "braidSide":
      braid(g, 32.4, 15.5, 44);
      break;
    case "braids":
      braid(g, 9.6, 17, 42);
      braid(g, 33.4, 17, 42);
      break;
  }
  hairTexture(g, s, B);
  // the parting
  const [px] = partOf(s);
  const onHair = (x: number, y: number, cur: string) => "hHi".includes(cur);
  if (s.fringe === "side" || s.fringe === "parted" || s.fringe === "longSide") g.stroke(curve([px, 2.6], [px - 0.2, 5], [px + 0.3, 8]), 0.32, 0.2, "S", onHair);
  if (s.fringe === "curtain" || s.fringe === "middle") g.stroke(curve([CX, 2.4], [CX, 4.8], [CX, 7.4]), 0.32, 0.22, "S", onHair);
}

/** A braid hanging from (x, y0) to y1: plaits that cross, a tie and a tuft. */
function braid(g: Canvas, x: number, y0: number, y1: number) {
  for (let y = y0, k = 0; y < y1; y += 2, k++) {
    const dx = k % 2 ? 0.7 : -0.7;
    g.ell(x + dx, y + 1, 2.1, 1.5, "h");
    g.line(x + dx - 1.6, y + 0.2, x + dx + 1.4, y + 1.9, 0.28, "H");
  }
  g.box(x - 1.2, y1, x + 1.2, y1 + 1.2, "x");
  g.poly([[x - 1.8, y1 + 1.2], [x + 1.8, y1 + 1.2], [x + 0.3, y1 + 5], [x - 0.6, y1 + 4.4]], "h");
}

/** Strands, a shine and texture over the hair in front. */
function hairTexture(g: Canvas, s: HairShape, B: Body) {
  const [rx, ry] = capOf(s, B);
  const [px, py] = partOf(s);
  const wavy = s.texture === "wavy";
  g.map(0, -4.5, 44, 64, (x, y, cur) => {
    if (cur !== "h") return null;
    if (s.texture === "curly" || s.texture === "coily") {
      const cell = s.texture === "coily" ? 1.15 : 1.7;
      const row = Math.floor(y / cell);
      const ox = row % 2 ? cell / 2 : 0;
      const cxl = Math.floor((x + ox) / cell) * cell + cell / 2 - ox;
      const cyl = row * cell + cell / 2;
      const dx = x - cxl;
      const dy = y - cyl;
      const d = Math.hypot(dx, dy);
      if (Math.abs(d - cell * 0.33) < cell * 0.09 && dx + dy > -0.1) return "H";
      if (d < cell * 0.16 && dx < 0 && dy < 0) return "i";
      return null;
    }
    if (s.texture === "locs") {
      const col = Math.floor((x + 0.65) / 1.3);
      const lx = x + 0.65 - col * 1.3;
      if (lx < 0.18 || lx > 1.12) return "H";
      return (y + lx * 0.9) % 0.95 < 0.22 ? "H" : null;
    }
    const sideways = Math.abs(x - CX) > 9.6 && y > 11;
    let u: number;
    if (sideways) u = x + (wavy ? Math.sin(y * 0.55) * 0.75 : 0) + (y - 11) * 0.04 * Math.sign(x - CX);
    else {
      // strands curve over the head like lines of longitude, from the parting
      const top = HEAD_CY - ry;
      const half = y < HEAD_CY ? rx * Math.sqrt(Math.max(0.04, 1 - ((y - HEAD_CY) / ry) ** 2)) : rx;
      const t = clamp((y - Math.min(py, top)) / (HEAD_CY - Math.min(py, top)), 0, 1);
      const from = px + (CX - px) * t * t;
      u = Math.asin(clamp((x - from) / half, -1, 1)) * 10.5;
      if (wavy) u += Math.sin(y * 0.8) * 0.45;
    }
    const k = Math.floor(u / 0.78);
    const f = u / 0.78 - k;
    const h = hash(k * 7.13 + (sideways ? 101 : 0));
    // clumps of a few strands: lit on one side, in shadow on the other
    const ck = u / 2.6 + hash(Math.floor(u / 2.6) * 1.7) * 0.3;
    const cf = ck - Math.floor(ck);
    if (cf > 0.82) return "H";
    if (f < 0.15) return "H";
    if (h < 0.16) return "H";
    if (cf < 0.12 && h > 0.5) return "i";
    // the shine: a band round the head, broken by the strands
    if (!sideways) {
      const r = Math.hypot((x - CX) / rx, (y - HEAD_CY) / ry);
      if (Math.abs(r - 0.74) < 0.06 && y < 10 && h > 0.32) return "i";
      if (Math.abs(r - 0.74) < 0.1 && y < 10 && h > 0.75) return "i";
    } else if (y > 12.5 && y < 15.6 && h > 0.5) return "i";
    return null;
  });
}

// --- The body and clothes --------------------------------------------------------------------

function skin(g: Canvas, B: Body) {
  // neck, with a shadow under the jaw (the face covers the top of it)
  g.box(CX - B.neck, 23, CX + B.neck, 31.6, "s");
  g.ell(CX, B.chin - 0.6, B.neck + 1.4, 2.4, "S");
  // body
  g.span(30.4, 49.6, B.torso, "s");
  // arms and hands
  for (const m of [false, true]) {
    const a = B.arm;
    const X = (x: number) => (m ? mx(x) : x);
    g.line(X(a.x0), a.y0, X(a.x1), a.y1, a.hw * 2, "s");
    g.ell(X(a.x0 + 0.5), a.y0 + 0.2, a.hw + 0.35, a.hw + 0.2, "s");
    g.ell(X(B.hand.x), B.hand.y, B.hand.rx, B.hand.ry, "s");
    g.ell(X(B.hand.x + (B.sex === "m" ? 1.3 : 1.0)), B.hand.y - 0.4, 0.55, 0.9, "s");
  }
  // legs
  for (const m of [false, true]) {
    const pts = legShape(B.bare, 47.5, 60);
    g.poly(m ? flipPts(pts) : pts, "s");
  }
}

function bottoms(g: Canvas, look: Look, B: Body) {
  const p = choiceOf<P<BottomP>>(look, "bottom").p;
  if (p.kind === "skirt") {
    const hem = p.hem ?? 55;
    const flare = p.style === "pencil" || p.style === "denim" ? 0.18 : p.style === "pleated" ? 0.42 : p.style === "tiered" ? 0.5 : 0.36;
    const w = (y: number) => B.torso(Math.min(y, 49)) + Math.max(0, y - 43.5) * flare;
    g.span(42.8, hem + 0.5, w, "b", (x, y) => y < hem + 0.4 - 0.5 * ((x - CX) / (w(hem) + 0.01)) ** 2);
    g.box(CX - B.torso(43), 42.8, CX + B.torso(43), 43.6, "B");
    if (p.style === "pleated")
      for (let k = -4; k <= 4; k++) g.line(CX + k * 2.1, 44.2, CX + k * 2.1 * (w(hem) / B.torso(44)), hem - 0.3, 0.3, "B", (x, y, cur) => cur === "b");
    if (p.style === "tiered") for (const y of [48, 52.5, 56.5]) if (y < hem - 1) g.recolor(0, y - 0.2, 44, y + 0.25, "b", "B");
    if (p.style === "denim") {
      g.line(CX, 43.6, CX, hem, 0.3, "B");
      g.ell(CX + 0.6, 44.4, 0.38, 0.38, "j");
      for (const m of [false, true]) {
        const pts: Pt[] = [[15.2, 45.2], [18.4, 45.2], [18, 47.6], [15.4, 47.2]];
        g.poly(m ? flipPts(pts) : pts, "B");
      }
    }
    g.recolor(0, hem - 0.6, 44, hem + 0.6, "b", "B");
    return;
  }
  // trousers and shorts
  g.span(42.8, 49.8, B.torso, "b");
  const end = p.kind === "shorts" ? (p.hem ?? 52) : p.cut === "culottes" ? 55.5 : 59.7;
  const wide = p.cut === "wide" || p.cut === "culottes" ? 1 : p.cut === "cargo" ? 0.6 : 0;
  const flare = p.cut === "flare" ? 2.2 : 0;
  const rows = p.cut === "leggings" ? B.bare : B.leg;
  for (const m of [false, true]) {
    const pts = legShape(rows, 48.8, end, wide + flare + (p.kind === "shorts" ? 0.7 : 0), flare * 0.3);
    g.poly(m ? flipPts(pts) : pts, "b");
  }
  g.box(CX - 0.35, 47.6, CX + 0.35, 50.5, "B");
  g.box(CX - B.torso(43), 42.8, CX + B.torso(43), 43.7, "B");
  // seams, pockets and cuffs
  for (const m of [false, true]) {
    const X = (x: number) => (m ? mx(x) : x);
    const [, o, i] = rows[1];
    const side = (x: number) => (m ? x > CX : x < CX);
    if (p.cut === "suit" || p.cut === "straight" || p.cut === "slim") g.line(X((o + i) / 2), 50.5, X((o + i) / 2 + 0.2), end - 0.5, 0.26, "B", (x, y, cur) => cur === "b");
    if (p.cut === "cargo") {
      const x0 = Math.min(X(o + 0.2), X(o + 2.8));
      g.box(x0, 51, x0 + 2.6, 54.4, "B");
      g.box(x0, 51.1, x0 + 2.6, 51.9, "Q");
    }
    if (p.cut === "board") g.line(X(o - 0.2), 49.5, X(o + 0.3), end, 0.7, "x");
    if (p.cut === "ripped") {
      g.ell(X(o + 2.3), 53.6, 1.2, 0.35, "s");
      g.ell(X(o + 2.6), 54.4, 0.9, 0.25, "Q");
    }
    if (p.cut === "rolled") g.fill(0, end - 1.6, 44, end - 0.2, "Q", (x, y, cur) => cur === "b" && side(x));
    if (p.cut === "jogger") g.fill(0, end - 1.4, 44, end, "B", (x, y, cur) => cur === "b" && side(x));
    // a front pocket's curve
    const w44 = B.torso(44);
    g.stroke(curve([X(CX - w44 + 0.6), 44.2], [X(CX - w44 + 2.6), 44.6], [X(CX - w44 + 3.1), 46.4]), 0.26, 0.26, "B", (x, y, cur) => cur === "b");
  }
  if (p.kind === "shorts") g.recolor(0, end - 0.6, 44, end + 0.6, "b", "B");
}

function shoes(g: Canvas, look: Look, B: Body) {
  const kind = choiceOf<P<ShoeP>>(look, "shoes").p.kind;
  for (const m of [false, true]) {
    const X = (x: number) => (m ? mx(x) : x);
    const fx = B.footX;
    const fw = B.footW;
    const toe = X(fx - 0.6);
    const shaft = (from: number, c: string) => {
      const pts = legShape(B.bare, from, 60.2, 0.25, 0.1);
      g.poly(m ? flipPts(pts) : pts, c);
      const xs = (m ? flipPts(pts) : pts).map((pt) => pt[0]);
      g.box(Math.min(...xs), from, Math.max(...xs), from + 0.8, "F");
    };
    switch (kind) {
      case "flats":
      case "maryjanes":
      case "loafers":
      case "dress":
        g.ell(toe, 62.3, fw, 1.6, "f", (x, y) => y > 60.9);
        g.box(toe - fw, 63.1, toe + fw, 63.7, "F");
        if (kind === "maryjanes") g.line(X(fx - 1.6), 61.2, X(fx + 1.4), 61.2, 0.45, "F");
        if (kind === "loafers") g.box(toe - 1.4, 61.5, toe + 1.4, 62.1, "F");
        if (kind === "dress") g.ell(X(fx - 1.6), 61.9, 0.55, 0.3, "w");
        break;
      case "sandals":
        g.ell(toe, 62.2, fw - 0.2, 1.5, "s", (x, y) => y > 60.5);
        g.box(toe - fw, 63.1, toe + fw, 63.7, "F");
        g.line(toe - fw + 0.6, 61.6, toe + fw - 0.6, 61.6, 0.5, "f");
        g.line(X(fx + 0.6), 60, X(fx + 0.6), 61.6, 0.45, "f");
        break;
      case "heels": {
        const pts: Pt[] = [[fx - 3.2, 63.3], [fx + 2.2, 63.3], [fx + 1.6, 60.6], [fx - 1, 61.2]];
        g.poly(m ? flipPts(pts) : pts, "f");
        g.box(Math.min(X(fx + 1.3), X(fx + 2.2)), 63, Math.max(X(fx + 1.3), X(fx + 2.2)), 64, "F");
        break;
      }
      case "ankleboots":
      case "boots":
      case "kneeboots":
      case "workboots":
      case "hightops": {
        const from = kind === "kneeboots" ? 50 : kind === "workboots" ? 54.5 : kind === "hightops" ? 56.4 : 55.2;
        shaft(from, "f");
        g.ell(toe, 62, fw + 0.2, 1.9, "f", (x, y) => y > 59.8);
        g.box(toe - fw - 0.2, 63, toe + fw + 0.2, 63.8, kind === "hightops" ? "N" : "F");
        if (kind === "workboots" || kind === "hightops") for (let y = from + 1.5; y < 61; y += 1.4) g.line(X(fx - 0.7), y, X(fx + 0.7), y + 0.4, 0.3, kind === "hightops" ? "N" : "j");
        break;
      }
      default:
        // sneakers and slip-ons
        g.ell(toe, 62, fw + 0.1, 1.9, "f", (x, y) => y > 59.8);
        g.box(toe - fw - 0.1, 62.9, toe + fw + 0.1, 63.8, "N");
        if (kind === "sneakers") for (let k = 0; k < 3; k++) g.line(X(fx - 0.5 + k * 0.1), 60.5 + k * 0.6, X(fx + 0.9 - k * 0.1), 60.5 + k * 0.6, 0.3, "N");
    }
  }
}

function top(g: Canvas, look: Look, B: Body) {
  const p = choiceOf<P<TopP>>(look, "top").p;
  const ex = new Set(p.extras ?? []);
  const end = { crop: 39.5, waist: 43.5, hip: 46.6, tunic: 49.6, dress: 54.6, midi: 57.4, maxi: 59.6, coat: 54.6, longcoat: 57.4 }[p.len];
  const dress = p.len === "dress" || p.len === "midi" || p.len === "maxi";
  const coat = p.len === "coat" || p.len === "longcoat";
  const puffy = p.pattern === "quilted" ? 0.8 : 0;
  const width = (y: number) => {
    let w = B.torso(Math.min(y, 49.6)) + puffy + (coat && y >= 33 ? 0.9 : 0) + 0.25;
    if ((dress || coat) && y >= 43.5) w += ((y - 43.5) * (p.flare ?? 1)) / 4.6;
    return w;
  };
  const n = B.neck;
  // the body of it
  g.span(30.5, end + 0.5, width, "c", (x, y) => !dress || y < end + 0.4 - 0.5 * ((x - CX) / (width(end) + 0.01)) ** 2);
  if (coat) g.line(CX, 44, CX, end, 0.35, "C");
  // sleeves (or bare arms and shoulders)
  const a = B.arm;
  const sleeveEnd = { none: 0, straps: 0, cap: 35.4, short: 37.4, elbow: 39.4, long: 43.3, puff: 36.4, rolled: 40.4, offShoulder: 38.4 }[p.sleeves];
  const sleeve = ex.has("sleevesInner") ? "u" : p.pattern === "raglan" ? "x" : "c";
  const sleeveShade = sleeve === "u" ? "U" : sleeve === "x" ? "X" : "C";
  if (p.sleeves === "none" || p.sleeves === "straps" || p.sleeves === "offShoulder") g.span(30.4, p.sleeves === "offShoulder" ? 34.8 : 32.6, B.torso, "s", (x, y, cur) => cur === "c");
  for (const m of [false, true]) {
    const X = (x: number) => (m ? mx(x) : x);
    if (sleeveEnd) {
      const y0 = p.sleeves === "offShoulder" ? 34.6 : a.y0 - 0.4;
      const puff = p.sleeves === "puff" || p.sleeves === "offShoulder" ? 0.9 : 0;
      const hw = a.hw + 0.4 + puffy;
      g.line(X(armX(B, y0)), y0, X(armX(B, sleeveEnd)), sleeveEnd, hw * 2, sleeve);
      g.ell(X(a.x0 + 0.5), a.y0 + 0.2, hw + 0.15 + puff, hw + 0.1 + puff * 0.6, sleeve, (x, y) => y >= y0 - 0.6);
      if (puff) g.ell(X(armX(B, y0 + 1.6)), y0 + 1.6, hw + puff, 1.9, sleeve);
      // the seam where the sleeve meets the body, and the cuff
      g.line(X(armX(B, y0 + 1) + hw - 0.15), y0 + 1, X(armX(B, sleeveEnd) + hw - 0.15), sleeveEnd, 0.3, sleeveShade);
      g.line(X(armX(B, sleeveEnd) - hw), sleeveEnd - 0.1, X(armX(B, sleeveEnd) + hw), sleeveEnd - 0.1, ex.has("cuffs") && sleeveEnd > 42 ? 1.4 : 0.45, sleeveShade);
      if (p.sleeves === "rolled") g.line(X(armX(B, sleeveEnd) - hw), sleeveEnd - 0.8, X(armX(B, sleeveEnd) + hw), sleeveEnd - 0.8, 1.2, "d");
      // a fold at the elbow
      if (sleeveEnd > 40) g.stroke(curve([X(armX(B, 38) - hw + 0.3), 38.2], [X(armX(B, 38.6)), 38.9], [X(armX(B, 38) + hw - 0.6), 38.3]), 0.26, 0.26, sleeveShade);
      if (p.pattern === "raglan") {
        const pts: Pt[] = [[CX - n - 1.2, 30.6], [CX - n - 3.6, 30.6], [CX - width(33) + 0.2, 33.2], [CX - width(33) + 2.4, 33.4]];
        g.poly(m ? flipPts(pts) : pts, "x");
      }
    }
    if (p.sleeves === "straps") g.line(X(CX - 5.4), 30.4, X(CX - 5.6), 33.4, 0.7, "c");
  }
  // the neckline
  const skinOver = (fn: (x: number, y: number) => boolean) => g.fill(CX - 9, 30, CX + 9, 36, "s", (x, y, cur) => "cCdx".includes(cur) && fn(x, y));
  switch (p.neck) {
    case "v":
    case "wrap":
      skinOver((x, y) => y > 30.3 && Math.abs(x - CX) < (n + 0.9) * (1 - (y - 30.4) / 4.4));
      if (p.neck === "wrap") g.line(CX + 3.6, 33, CX - 5.2, 44.4, 0.4, "C");
      break;
    case "scoop":
      skinOver((x, y) => ((x - CX) / 5.8) ** 2 + ((y - 30.4) / 3.4) ** 2 <= 1);
      break;
    case "square":
      skinOver((x, y) => Math.abs(x - CX) < 5.3 && y < 34.3);
      break;
    case "boat":
      skinOver((x, y) => ((x - CX) / 7.6) ** 2 + ((y - 30.2) / 1.8) ** 2 <= 1);
      break;
    case "turtle":
      g.box(CX - n - 0.7, 26.8, CX + n + 0.7, 31.2, "c");
      for (let x = CX - n - 0.4; x < CX + n + 0.7; x += 0.9) g.line(x, 27.1, x, 30.8, 0.24, "C");
      break;
    case "hood":
      for (const m of [false, true]) g.ell(m ? mx(CX - n - 2.4) : CX - n - 2.4, 31.4, 2.6, 2.0, "c");
      skinOver((x, y) => ((x - CX) / (n + 0.6)) ** 2 + ((y - 30.4) / 1.5) ** 2 <= 1);
      break;
    case "sailor":
      for (const m of [false, true]) {
        const pts: Pt[] = [[CX - n - 0.6, 30.5], [CX - width(32) + 0.2, 31.8], [CX - width(35) + 0.8, 35.6], [CX - 2.2, 35.6]];
        g.poly(m ? flipPts(pts) : pts, "x");
        const stripe: Pt[] = [[CX - width(32) + 1.4, 32.4], [CX - width(35) + 2, 34.8], [CX - 2.6, 34.8]];
        g.stroke(m ? flipPts(stripe) : stripe, 0.35, 0.35, "u");
      }
      skinOver((x, y) => y > 30.3 && Math.abs(x - CX) < (n + 0.6) * (1 - (y - 30.4) / 4.2));
      break;
    default:
      skinOver((x, y) => ((x - CX) / (n + 0.7)) ** 2 + ((y - 30.3) / 1.25) ** 2 <= 1);
      if (p.neck === "crew" || p.neck === "henley") g.ring(CX, 30.3, n + 1.1, 1.65, 0.45, "C");
  }
  if (p.neck === "collar" || p.neck === "polo") {
    const col = p.pattern ? "u" : "d";
    for (const m of [false, true]) {
      const pts: Pt[] = [[CX - 0.5, 33.2], [CX - n - 0.6, 30.1], [CX - n - 3.1, 30.9], [CX - n - 2.2, 32.4]];
      g.poly(m ? flipPts(pts) : pts, col);
      const edge: Pt[] = [[CX - n - 3.1, 30.9], [CX - n - 2.2, 32.4], [CX - 0.5, 33.2]];
      g.stroke(m ? flipPts(edge) : edge, 0.26, 0.26, "C");
    }
    if (p.neck === "polo") {
      g.line(CX + 0.4, 33, CX + 0.4, 36.6, 0.28, "C");
      for (const y of [33.9, 35.6]) g.ell(CX - 0.3, y, 0.36, 0.36, "d");
    }
  }
  if (p.neck === "henley") {
    g.line(CX + 0.5, 31.4, CX + 0.5, 36.8, 0.28, "C");
    for (const y of [32.4, 34.1, 35.8]) g.ell(CX - 0.3, y, 0.34, 0.34, "d");
  }
  // patterns
  const pat = (fn: (x: number, y: number) => string | null) => g.recolor(0, 26, 44, end + 1, "c", fn);
  switch (p.pattern) {
    case "stripes":
      pat((x, y) => (Math.floor((y - 30.6) / 1.5) % 2 === 1 ? "x" : null));
      break;
    case "thin":
      pat((x, y) => ((y - 30.6) % 1.6 < 0.35 ? "x" : null));
      break;
    case "plaid":
      pat((x, y) => (x % 2.4 < 0.45 ? "C" : y % 2.4 < 0.45 ? "d" : (x + 1.2) % 2.4 < 0.2 || (y + 1.2) % 2.4 < 0.2 ? "x" : null));
      break;
    case "gingham":
      pat((x, y) => {
        const a = Math.floor(x / 1.2) % 2;
        const b = Math.floor(y / 1.2) % 2;
        return a && b ? "C" : a || b ? "d" : null;
      });
      break;
    case "dots":
      pat((x, y) => {
        const row = Math.floor(y / 1.6);
        const ox = row % 2 ? 0.8 : 0;
        const dx = ((x + ox) % 1.6) - 0.8;
        const dy = (y % 1.6) - 0.8;
        return dx * dx + dy * dy < 0.12 ? "u" : null;
      });
      break;
    case "floral":
      pat((x, y) => {
        const row = Math.floor(y / 3);
        const ox = row % 2 ? 1.6 : 0;
        const dx = ((x + ox) % 3.2) - 1.6;
        const dy = (y % 3) - 1.5;
        const d = Math.hypot(dx, dy);
        if (d < 0.32) return "u";
        if (d < 1.05 && Math.cos(Math.atan2(dy, dx) * 5) > 0.1) return "x";
        if (Math.abs(dx - 1.1) < 0.25 && Math.abs(dy + 0.9) < 0.45) return "C";
        return null;
      });
      break;
    case "cable":
      pat((x, y) => {
        const d = Math.abs(x - CX);
        const k = ((y % 1.8) / 1.8) * Math.PI * 2;
        if (Math.abs(d - 4.4 - Math.sin(k) * 0.6) < 0.3 || Math.abs(d - 4.4 + Math.sin(k) * 0.6) < 0.3) return "C";
        if (Math.abs(d - 7.6) < 0.22 || Math.abs(d - 1.4) < 0.22) return "C";
        return null;
      });
      break;
    case "quilted":
      pat((x, y) => ((y - 30.6) % 2.1 < 0.32 ? "C" : null));
      break;
    case "denim":
      pat((x, y) => (Math.abs(y - 34.6) < 0.17 || (Math.abs(y - 35) < 0.12 && x % 0.8 < 0.4) ? "C" : null));
      break;
    case "tiers":
      pat((x, y) => (Math.abs(y - 47.4) < 0.22 || Math.abs(y - 52.2) < 0.22 ? "C" : null));
      break;
    case "rib":
      pat((x) => (x % 1.1 < 0.25 ? "C" : null));
      break;
  }
  // open fronts
  const inner = ex.has("innerAccent") ? "x" : "u";
  const innerShade = inner === "x" ? "X" : "U";
  const frontEnd = coat ? Math.min(end, 49.6) : end;
  switch (p.open) {
    case "cardigan":
    case "jacket":
    case "shirt":
      g.fill(CX - n - 0.5, 30.4, CX + n + 0.5, frontEnd, inner, (x, y, cur) => "cCdx".includes(cur));
      g.recolor(CX + n - 0.2, 31, CX + n + 0.5, frontEnd, inner, innerShade);
      for (const m of [false, true]) g.line(m ? mx(CX - n - 0.6) : CX - n - 0.6, 30.6, m ? mx(CX - n - 0.6) : CX - n - 0.6, frontEnd, 0.4, "C");
      if (p.open !== "cardigan") skinOver((x, y) => ((x - CX) / (n - 0.4)) ** 2 + ((y - 30.3) / 1.2) ** 2 <= 1);
      break;
    case "zip":
      g.line(CX, 31, CX, end, 0.42, "C");
      g.box(CX - 0.45, 32.6, CX + 0.45, 33.9, "j");
      break;
    case "blazer":
      g.poly([[CX - n - 0.6, 30.5], [CX + n + 0.6, 30.5], [CX, 40]], "u");
      g.poly([[CX + 0.2, 31], [CX + n + 0.4, 30.6], [CX + 0.4, 39.2]], "U");
      skinOver((x, y) => ((x - CX) / (n - 0.4)) ** 2 + ((y - 30.3) / 1.2) ** 2 <= 1);
      break;
  }
  if (ex.has("lapels"))
    for (const m of [false, true]) {
      const pts: Pt[] = [[CX - n - 0.8, 30.4], [CX - n - 3.4, 31.4], [CX - 2.4, 38.6], [CX - 1.0, 38.6]];
      g.poly(m ? flipPts(pts) : pts, "C");
      const edge: Pt[] = [[CX - n - 3.4, 31.4], [CX - 2.4, 38.6]];
      g.stroke(m ? flipPts(edge) : edge, 0.26, 0.26, "D");
    }
  // details
  const button = (x: number, y: number) => {
    g.ell(x, y, 0.42, 0.42, "d");
    g.ell(x - 0.12, y - 0.12, 0.14, 0.14, "u");
  };
  if (ex.has("buttons")) {
    const bx = p.open === "cardigan" ? CX - n - 0.6 : CX;
    if (!p.open) g.line(CX + 0.45, 32, CX + 0.45, Math.min(end, 46.5), 0.24, "C");
    for (let y = 33.6; y <= Math.min(end, 46.5) - 0.6; y += 2.6) button(bx, y);
  }
  if (ex.has("doubleButtons")) for (let y = 34; y <= Math.min(end, 47); y += 2.8) for (const x of [CX - 3.4, CX + 3.4]) button(x, y);
  const pocket = (x0: number, y0: number, w: number, h: number) => {
    g.box(x0, y0, x0 + w, y0 + h, "C");
    g.box(x0 + 0.3, y0 + 0.75, x0 + w - 0.3, y0 + h - 0.3, "c");
    g.line(x0, y0 + 0.5, x0 + w, y0 + 0.5, 0.25, "D");
  };
  const px0 = CX - B.torso(35) + 2.2;
  if (ex.has("pocket")) pocket(px0, 34.6, 3, 3.1);
  if (ex.has("pockets")) {
    pocket(px0, 34.6, 3, 2.8);
    pocket(mx(px0) - 3, 34.6, 3, 2.8);
  }
  if (ex.has("belt") || ex.has("sash")) {
    const y = B.sex === "f" ? 40.6 : 42.8;
    g.recolor(0, y, 44, y + 1.3, "cCdux", "x");
    if (ex.has("belt")) {
      g.box(CX - 0.9, y - 0.1, CX + 0.9, y + 1.4, "j");
      g.box(CX - 0.45, y + 0.3, CX + 0.45, y + 1.0, "x");
    } else {
      g.poly([[CX + 3.2, y + 1], [CX + 4.6, y + 4.6], [CX + 3.6, y + 4.6]], "x");
      g.poly([[CX + 3.6, y + 1], [CX + 6, y + 3.6], [CX + 5, y + 4]], "X");
    }
  }
  if (ex.has("bow")) {
    g.poly([[CX, 31.9], [CX - 2.4, 30.8], [CX - 2.4, 33.2]], "x");
    g.poly([[CX, 31.9], [CX + 2.4, 30.8], [CX + 2.4, 33.2]], "x");
    g.ell(CX, 31.9, 0.6, 0.6, "X");
  }
  if (ex.has("tie")) {
    g.poly([[CX - 0.7, 30.8], [CX + 0.7, 30.8], [CX + 0.5, 32], [CX - 0.5, 32]], "X");
    g.poly([[CX - 0.5, 32], [CX + 0.5, 32], [CX + 1.2, 40], [CX, 41.4], [CX - 1.2, 40]], "x");
    g.line(CX + 0.7, 33, CX + 0.9, 39.6, 0.25, "X");
  }
  if (ex.has("ruffle")) {
    const y = p.sleeves === "offShoulder" ? 34.8 : 30.8;
    for (let x = CX - width(y); x < CX + width(y); x += 1.1) g.ell(x + 0.55, y + 0.5, 0.6, 0.55, "d", (xx, yy, cur) => cur !== "s" && cur !== ".");
    for (let x = CX - width(end); x < CX + width(end); x += 1.2) g.ell(x + 0.6, end - 0.2, 0.62, 0.5, "d", (xx, yy, cur) => cur === "c" || cur === "C");
  }
  if (ex.has("hem")) g.recolor(0, end - 1.2, 44, end + 0.6, "cd", p.pattern === "cable" || p.len === "hip" ? "C" : "x");
  if (ex.has("bib")) {
    const bib = p.len === "dress" ? "c" : "b";
    const bibShade = bib === "b" ? "B" : "C";
    if (bib === "c") g.recolor(0, 30, 44, 36, "cCd", "u");
    const w = B.sex === "f" ? 4.8 : 6;
    g.box(CX - w, 35.6, CX + w, Math.min(end, 43.8), bib);
    g.recolor(CX + w - 0.5, 36, CX + w, 43.8, bib, bibShade);
    for (const m of [false, true]) {
      const X = (x: number) => (m ? mx(x) : x);
      g.line(X(CX - w + 0.6), 30.4, X(CX - w + 0.6), 36, 1.1, bib);
      g.ell(X(CX - w + 0.6), 36.2, 0.5, 0.5, "j");
    }
    g.box(CX - 1.6, 37.6, CX + 1.6, 40, bibShade);
    g.box(CX - 1.3, 38, CX + 1.3, 39.7, bib);
  }
  if (ex.has("apron")) {
    const y1 = dress ? end - 1.6 : B.sex === "m" ? 52 : 47;
    const w = B.sex === "f" ? 6 : 7;
    g.box(CX - w, 37, CX + w, y1, "u");
    g.box(CX - 2.6, 31.6, CX + 2.6, 37, "u");
    g.box(CX - 2.4, 39.6, CX + 2.4, 42, "U");
    g.box(CX - 2.1, 39.9, CX + 2.1, 41.7, "u");
    g.line(CX - w, 37, CX + w, 37, 0.35, "U");
  }
  if (ex.has("vest"))
    for (const m of [false, true]) {
      const pts: Pt[] = [[CX - n - 0.6, 30.5], [CX - n - 2.4, 31.2], [CX - 1, 33.4]];
      g.poly(m ? flipPts(pts) : pts, "u");
    }
  if (ex.has("star")) star(g, CX, 37, 2.4, "x");
  if (ex.has("laces"))
    for (let y = 33; y < 42; y += 1.6) {
      g.line(CX - 1.4, y, CX + 1.4, y + 1.4, 0.3, "x");
      g.line(CX + 1.4, y, CX - 1.4, y + 1.4, 0.3, "x");
    }
  if (ex.has("drawstrings"))
    for (const x of [CX - 2.6, CX + 2.6]) {
      g.line(x, 31.4, x + (x < CX ? -0.2 : 0.2), 35.6, 0.32, "u");
      g.box(x - 0.3, 35.4, x + 0.3, 36.4, "j");
    }
  if (ex.has("patch")) {
    g.box(px0, 34.6, px0 + 3.2, 37.8, "x");
    g.poly([[px0 + 0.8, 37.2], [px0 + 1.6, 35.2], [px0 + 2.4, 37.2]], "u");
  }
}

function neckwear(g: Canvas, look: Look, B: Body) {
  const j = choiceOf<P<JewelP>>(look, "jewellery").p;
  const n = B.neck;
  switch (j.neck) {
    case "necklace":
    case "pearls":
    case "chain":
    case "pendant":
    case "dogtags": {
      const deep = j.neck === "pendant" || j.neck === "dogtags" ? 1.2 : 0;
      const pts = arc(CX, 30.2, n + 1.6, 2.8 + deep, 0.15, Math.PI - 0.15, 24);
      if (j.neck === "pearls") pts.forEach(([x, y], i) => i % 2 === 0 && g.ell(x, y, 0.42, 0.42, "Z"));
      else g.stroke(pts, j.neck === "chain" ? 0.55 : 0.28, j.neck === "chain" ? 0.55 : 0.28, "j");
      const [bx, by] = pts[12];
      if (j.neck === "necklace") g.ell(bx, by + 0.5, 0.45, 0.55, "j");
      if (j.neck === "pendant") {
        g.poly([[bx, by + 0.2], [bx + 0.9, by + 1.4], [bx, by + 2.8], [bx - 0.9, by + 1.4]], "x");
        g.ell(bx - 0.2, by + 1.1, 0.2, 0.2, "u");
      }
      if (j.neck === "dogtags") {
        g.box(bx - 1.1, by + 0.2, bx + 0.2, by + 2.4, "Z");
        g.box(bx - 0.2, by + 0.6, bx + 1.1, by + 2.8, "Z");
      }
      break;
    }
    case "choker":
      g.box(CX - n - 0.1, 27.6, CX + n + 0.1, 28.6, "k");
      g.ell(CX, 29.1, 0.45, 0.5, "j");
      break;
    case "neckerchief":
      g.poly([[CX - n - 2.4, 30.1], [CX + n + 2.4, 30.1], [CX, 37]], "x");
      g.ell(CX, 30.8, 1.6, 0.9, "X");
      break;
    case "bowtie":
      g.poly([[CX, 31], [CX - 3, 29.7], [CX - 3, 32.3]], "x");
      g.poly([[CX, 31], [CX + 3, 29.7], [CX + 3, 32.3]], "x");
      g.ell(CX, 31, 0.7, 0.75, "X");
      break;
    case "scarf":
      g.span(26.8, 32.4, (y) => n + 2.6 + (y > 29.5 ? 0.8 : 0), "x");
      for (let y = 27.6; y < 32.4; y += 1.4) g.line(CX - n - 3, y, CX + n + 3, y, 0.3, "X");
      g.box(CX + 2, 32, CX + 6, 45, "x");
      for (let y = 34; y < 45; y += 2.4) g.line(CX + 2, y, CX + 6, y, 0.35, "X");
      for (let x = CX + 2.3; x < CX + 6; x += 0.8) g.line(x, 45, x, 46.2, 0.3, "x");
      break;
  }
  if (j.wrist === "watch") {
    const x = armX(B, 42.4);
    g.box(x - B.arm.hw - 0.1, 41.8, x + B.arm.hw + 0.1, 42.9, "k");
    g.ell(x, 42.35, 0.75, 0.6, "Z");
  }
}

// --- The head and face ------------------------------------------------------------------------

function head(g: Canvas, B: Body) {
  g.fill(CX - 13, 2, CX + 13, B.chin + 0.5, "s", (x, y) => inFace(B, x, y));
  // ears
  for (const m of [false, true]) {
    const ex = m ? mx(CX - B.fw(18.6) - 0.2) : CX - B.fw(18.6) - 0.2;
    g.ell(ex, 18.8, 1.25, 2.25, "s");
    g.ell(ex + (m ? 0.3 : -0.3), 18.9, 0.5, 1.3, "S");
  }
  // the nose: a shadow under it, a touch down its side, a light on the bridge
  const f = B.sex === "f";
  const ny = f ? 22.4 : 22.6;
  g.ell(CX + 0.4, ny + 0.35, f ? 0.85 : 1.05, f ? 0.32 : 0.42, "S");
  g.stroke(curve([CX + 0.6, ny - 3.2], [CX + 0.95, ny - 1.4], [CX + 0.9, ny + 0.1]), f ? 0.22 : 0.3, 0.18, "S");
  g.ell(CX - 0.35, ny - 0.5, 0.22, 0.4, "t");
  if (!f) g.ell(CX - 0.6, ny + 0.4, 0.22, 0.16, "q");
}

/** Whether a point is in the white of an eye: round, almond or narrow. */
function eyeShape(p: EyeP, rx: number, ry: number, x: number, y: number, cx: number, cy: number) {
  const dx = (x - cx) / rx;
  if (Math.abs(dx) > 1) return false;
  const dy = y - cy;
  const top = ry * Math.pow(1 - dx * dx, p.shape === "round" || !p.shape ? 0.5 : 0.75);
  const bottom = ry * (p.shape === "narrow" ? 0.55 : 0.9) * Math.pow(1 - dx * dx, 0.6);
  return dy >= -top && dy <= bottom;
}

function eyes(g: Canvas, look: Look, B: Body) {
  const p = choiceOf<P<EyeP>>(look, "eyes").p;
  const f = B.sex === "f";
  for (const right of [false, true]) {
    const X = (x: number) => (right ? mx(x) : x);
    const s = p.size ?? 1;
    const cx = X(B.eye.x);
    const cy = B.eye.y;
    const rx = B.eye.rx * s * (p.shape === "almond" ? 1.08 : 1);
    const ry = B.eye.ry * s * (p.shape === "almond" ? 0.82 : p.shape === "narrow" ? 0.66 : 1);
    const out = right ? 1 : -1;
    const lashW = (f ? 0.5 : 0.38) + (p.lash ?? 1) * (f ? 0.14 : 0.1);
    // the brow
    const bt = f ? 0.5 : 0.85;
    const browY = cy - ry - (p.brow === "raised" ? 2.3 : 1.7);
    const browPts =
      p.brow === "angled"
        ? curve([cx + out * rx * 1.15, browY - 0.6], [cx + out * rx * 0.3, browY - 0.6], [cx - out * rx * 0.95, browY + 0.5])
        : p.brow === "straight" || p.brow === "thick"
          ? curve([cx + out * rx * 1.1, browY + 0.2], [cx, browY - 0.45], [cx - out * rx * 0.95, browY - 0.05])
          : curve([cx + out * rx * 1.12, browY + 0.55], [cx + out * rx * 0.35, browY - 0.85], [cx - out * rx * 0.92, browY + 0.05]);
    g.stroke(browPts, bt * 0.55, bt * (p.brow === "thick" ? 1.35 : 1.05), "I");
    if (p.closed || (right && p.wink)) {
      // shut and smiling
      g.stroke(arc(cx, cy + ry * 0.55, rx * 0.95, ry * 0.95, Math.PI * 1.08, Math.PI * 1.92), lashW, lashW, "e");
      if (f) g.stroke([[cx + out * rx * 0.92, cy + 0.2], [cx + out * (rx + 0.8), cy - 0.6]], 0.3, 0.2, "e");
      continue;
    }
    const lid = p.lid ?? 0;
    const lidY = cy - ry + 2 * ry * lid;
    const inWhite = (x: number, y: number) => eyeShape(p, rx, ry, x, y, cx, cy) && y >= lidY;
    // the white, the iris (darker at the rim and under the lid, lighter below), the pupil
    g.fill(cx - rx, cy - ry, cx + rx, cy + ry, "W", inWhite);
    const ir = Math.min(ry * 1.02, rx * 0.74) * (p.iris ?? 1);
    const icx = cx - out * 0.12;
    const icy = cy + 0.18;
    g.ell(icx, icy, ir * 0.94, ir, "v", inWhite);
    g.map(icx - ir, icy - ir, icx + ir, icy + ir, (x, y, cur) => {
      if (cur !== "v") return null;
      const d = Math.hypot((x - icx) / (ir * 0.94), (y - icy) / ir);
      if (d > 0.82 || y < icy - ir * 0.32 || y < lidY + 0.5) return "V";
      if (y > icy + ir * 0.3 && d < 0.78) return "o";
      return null;
    });
    g.ell(icx, icy + 0.05, ir * 0.42, ir * 0.48, "e", inWhite);
    g.map(cx - rx, cy - ry, cx + rx, cy + ry, (x, y, cur) => (cur === "W" && !eyeShape(p, rx, ry, x, y - 0.45, cx, cy) ? "R" : null));
    // glints
    const glint = (x: number, y: number, r: number) => g.ell(x, y, r, r, "w", (xx, yy) => yy >= lidY);
    glint(icx - ir * 0.38, icy - ir * 0.36, ir * 0.27);
    if (p.glints === "two" || p.glints === "many") glint(icx + ir * 0.42, icy + ir * 0.42, ir * 0.13);
    if (p.glints === "many") glint(icx + ir * 0.4, icy - ir * 0.5, ir * 0.1);
    if (p.glints === "star") {
      g.line(icx - ir * 0.36, icy - ir * 0.85, icx - ir * 0.36, icy + 0.05, 0.22, "w");
      g.line(icx - ir * 0.85, icy - ir * 0.4, icx + 0.1, icy - ir * 0.4, 0.22, "w");
    }
    // the upper lid and lashes, the lower lid
    const lidPts: Pt[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const x = cx + out * rx * (1 - 2 * t) * 1.02;
      const dx = (x - cx) / rx;
      const topY = ry * Math.pow(Math.max(0, 1 - dx * dx), p.shape === "round" || !p.shape ? 0.5 : 0.75);
      lidPts.push([x, Math.max(cy - topY, lidY) - 0.05]);
    }
    g.stroke(lidPts, lashW * 1.15, lashW * 0.55, "e");
    if (lid > 0) g.fill(cx - rx, lidY - 1.2, cx + rx, lidY - 0.25, "S", (x, y, cur) => cur === "s" && eyeShape(p, rx + 0.3, ry + 0.4, x, y, cx, cy));
    if (p.flick === "lash" || (f && (p.lash ?? 1) >= 1.2)) {
      const [ox, oy] = lidPts[0];
      g.stroke([[ox, oy], [ox + out * 0.7, oy - 0.7]], lashW * 0.8, 0.18, "e");
      g.stroke([[ox - out * 0.6, oy - 0.45], [ox + out * 0.1, oy - 1.15]], lashW * 0.6, 0.16, "e");
      if ((p.lash ?? 1) >= 2) g.stroke([[ox - out * 1.3, oy - 0.8], [ox - out * 0.9, oy - 1.55]], 0.4, 0.15, "e");
    }
    if (p.flick === "wing") {
      const [ox, oy] = lidPts[0];
      g.poly([[ox, oy - 0.35], [ox + out * 1.9, oy - 1.4], [ox - out * 0.2, oy + 0.45]], "e");
    }
    // the lower lid: a soft line, darker at the outer corner
    const lower = arc(cx, cy, rx * 0.92, ry * (p.shape === "narrow" ? 0.6 : 0.95), right ? 0.25 : Math.PI - 0.25, right ? Math.PI * 0.62 : Math.PI * 0.38, 10);
    g.stroke(lower, 0.3, 0.18, "S", (x, y, cur) => cur === "s");
    if (p.lower)
      for (const t of [0.2, 0.45]) {
        const x = cx + out * rx * (0.9 - t);
        const y = cy + ry * 0.92;
        g.line(x, y, x + out * 0.2, y + 0.55, 0.2, "e");
      }
    // a crease above the lid
    if (f) g.stroke(arc(cx, cy - 0.2, rx * 1.02, ry * 1.25, Math.PI * 1.15, Math.PI * 1.85, 10), 0.22, 0.22, "S", (x, y, cur) => cur === "s");
    if (p.bags) g.stroke(arc(cx, cy + 0.6, rx * 0.85, ry * 1.1, Math.PI * 0.2, Math.PI * 0.8, 8), 0.3, 0.3, "S", (x, y, cur) => cur === "s");
  }
}

function mouth(g: Canvas, look: Look, B: Body) {
  const p = choiceOf<P<MouthP>>(look, "mouth").p;
  const f = B.sex === "f";
  const my = B.mouthY;
  const w = (f ? 1.7 : 2.0) * (p.w ?? 1);
  const t = f ? 0.3 : 0.34;
  const smile = (ww: number, deep: number) => g.stroke(curve([CX - ww, my - 0.25], [CX, my + deep], [CX + ww, my - 0.25]), t * 0.7, t * 0.7, "m");
  const lowerLip = (ww: number) => g.ell(CX, my + 0.95, ww * 0.42, 0.3, "S", (x, y, cur) => cur === "s");
  const open = (ww: number, depth: number, teeth: boolean, tongue: boolean) => {
    const pts = [...curve([CX - ww, my - 0.35], [CX, my - 0.2], [CX + ww, my - 0.35]), ...curve([CX + ww, my - 0.35], [CX, my + depth * 2], [CX - ww, my - 0.35])];
    g.poly(pts, "M");
    if (teeth) g.fill(CX - ww, my - 0.5, CX + ww, my + 0.25, "n", (x, y, cur) => cur === "M");
    if (tongue) g.ell(CX, my + depth * 0.95, ww * 0.55, depth * 0.55, "T", (x, y, cur) => cur === "M");
    g.stroke(pts, 0.22, 0.22, "m");
  };
  const lips = (lipW: number) => {
    const up: Pt[] = [[CX - lipW, my], [CX - lipW * 0.45, my - 0.55], [CX - 0.15, my - 0.3], [CX, my - 0.2], [CX + 0.15, my - 0.3], [CX + lipW * 0.45, my - 0.55], [CX + lipW, my], [CX, my + 0.15]];
    g.poly(up, "L");
    g.poly(curve([CX - lipW, my], [CX, my + 1.6], [CX + lipW, my]), "l");
    g.line(CX - lipW * 0.85, my + 0.05, CX + lipW * 0.85, my + 0.05, 0.2, "m");
    g.ell(CX - 0.35, my + 0.55, 0.32, 0.16, "n");
  };
  switch (p.kind) {
    case "wide":
      smile(w * 1.2, 1.0);
      if (f) lowerLip(w);
      break;
    case "grin":
      open(w * 1.05, 0.5, true, false);
      break;
    case "toothy":
      open(w * 1.25, 0.6, true, false);
      break;
    case "open":
      open(w, 0.75, false, true);
      break;
    case "laugh":
      open(w * 1.2, 1.0, true, true);
      break;
    case "o":
    case "whistle": {
      const ox = CX + (p.kind === "whistle" ? 0.6 : 0);
      g.ell(ox, my + 0.2, 0.7, 0.85, "M");
      g.ring(ox, my + 0.2, 0.95, 1.1, 0.28, f ? "L" : "m");
      break;
    }
    case "smirk":
    case "cheeky":
      g.stroke(curve([CX - w * 0.8, my + 0.15], [CX + w * 0.2, my + 0.45], [CX + w * 1.05, my - 0.55]), t * 0.7, t * 0.7, "m");
      if (p.kind === "cheeky") g.ell(CX + 0.6, my + 0.75, 0.55, 0.5, "T");
      break;
    case "side":
      g.stroke(curve([CX - w, my - 0.55], [CX - w * 0.2, my + 0.5], [CX + w * 0.9, my + 0.1]), t * 0.7, t * 0.7, "m");
      break;
    case "pout":
    case "kiss":
      g.ell(CX, my - 0.05, p.kind === "kiss" ? 0.75 : 1.2, 0.42, "L");
      g.ell(CX, my + 0.45, p.kind === "kiss" ? 0.7 : 1.1, 0.42, "l");
      g.ell(CX - 0.25, my + 0.45, 0.22, 0.12, "n");
      break;
    case "calm":
      g.stroke([[CX - w * 0.75, my + 0.05], [CX, my + 0.15], [CX + w * 0.75, my + 0.05]], t * 0.6, t * 0.6, "m");
      if (f) lowerLip(w * 0.8);
      break;
    case "soft":
    case "content":
      smile(w * 0.75, 0.45);
      if (p.kind === "content")
        for (const m of [-1, 1]) g.stroke(curve([CX + m * (w * 0.75 + 0.2), my - 0.7], [CX + m * (w * 0.75 + 0.55), my - 0.2], [CX + m * (w * 0.75 + 0.3), my + 0.3]), 0.2, 0.2, "S", (x, y, cur) => cur === "s");
      if (f) lowerLip(w * 0.7);
      break;
    case "tongue":
      smile(w, 0.75);
      g.ell(CX + 0.4, my + 0.9, 0.6, 0.55, "T");
      break;
    case "lips":
      lips(w * 0.95);
      break;
    default:
      smile(w * 0.9, 0.7);
      if (f) lowerLip(w * 0.85);
  }
}

function marks(g: Canvas, look: Look, B: Body) {
  const ms = new Set(choiceOf<P<FaceP>>(look, "face").p.marks);
  const onSkin = (x: number, y: number, cur: string) => cur === "s" || cur === "S";
  const cheekY = B.eye.y + 4.1;
  const cheekX = B.eye.x - 0.4;
  /** A blush: solid in the middle, fading in a checker of dots. */
  const blush = (cx: number, rx: number, ry: number) =>
    g.map(cx - rx * 1.5, cheekY - ry * 1.5, cx + rx * 1.5, cheekY + ry * 1.5, (x, y, cur, i) => {
      if (!onSkin(x, y, cur)) return null;
      const d = Math.hypot((x - cx) / rx, (y - cheekY) / ry);
      if (d <= 0.75) return "r";
      if (d <= 1.25) return (i + Math.floor(i / g.W)) % 2 === 0 ? "r" : null;
      return null;
    });
  for (const right of [false, true]) {
    const X = (x: number) => (right ? mx(x) : x);
    if (ms.has("blush")) blush(X(cheekX), 1.9, 0.9);
    if (ms.has("rosy")) blush(X(cheekX), 2.5, 1.3);
    if (ms.has("freckles")) for (const [x, y] of [[-1.6, -0.4], [-0.3, -0.9], [0.9, -0.2], [-1, 0.6], [0.4, 0.5], [1.6, 0.6]] as const) g.ell(X(cheekX + x), cheekY + y, 0.24, 0.22, "q", onSkin);
  }
  if (ms.has("sun")) g.map(CX - 7, cheekY - 1.2, CX + 7, cheekY + 0.4, (x, y, cur, i) => (onSkin(x, y, cur) && (i + Math.floor(i / g.W)) % 2 === 0 ? "r" : null));
  if (ms.has("noseFreckles")) for (const [x, y] of [[-1.8, -0.9], [-0.9, -1.4], [0.8, -1.3], [1.9, -0.8], [-2.6, -0.4], [2.7, -0.3]] as const) g.ell(CX + x, cheekY - 0.8 + y, 0.22, 0.2, "q", onSkin);
  if (ms.has("mark")) g.ell(CX + 6, B.mouthY - 1.6, 0.3, 0.3, "q");
  if (ms.has("markLow")) g.ell(CX + 2.6, B.mouthY + 0.6, 0.26, 0.26, "q");
  if (ms.has("dimples")) for (const m of [-1, 1]) g.stroke(curve([CX + m * 2.9, B.mouthY - 0.5], [CX + m * 3.3, B.mouthY], [CX + m * 3.0, B.mouthY + 0.5]), 0.22, 0.22, "S", onSkin);
  if (ms.has("heart")) {
    const hx = mx(cheekX) + 0.4;
    g.ell(hx - 0.45, cheekY - 0.2, 0.55, 0.55, "p");
    g.ell(hx + 0.45, cheekY - 0.2, 0.55, 0.55, "p");
    g.poly([[hx - 0.95, cheekY], [hx + 0.95, cheekY], [hx, cheekY + 1.1]], "p");
  }
  if (ms.has("scar")) g.stroke([[mx(cheekX) - 0.6, cheekY - 2.6], [mx(cheekX) + 0.5, cheekY - 0.4]], 0.3, 0.22, "q");
  if (ms.has("bandaid")) {
    g.poly([[mx(cheekX) - 1.8, cheekY - 0.2], [mx(cheekX) + 1.3, cheekY - 1.2], [mx(cheekX) + 1.7, cheekY - 0.1], [mx(cheekX) - 1.4, cheekY + 0.9]], "u");
    g.ell(mx(cheekX), cheekY - 0.15, 0.6, 0.4, "U");
  }
}

const MOUTH = new Set(["m", "M", "n", "T", "L", "l"]);

function beard(g: Canvas, look: Look, B: Body) {
  const kind = choiceOf<P<BeardP>>(look, "facialHair").p.kind;
  if (kind === "none") return;
  const my = B.mouthY;
  const lips = (x: number, y: number) => Math.abs(x - CX) < 1.9 && y > my - 0.55 && y < my + 0.75;
  const put = (pred: (x: number, y: number) => boolean, c = "h") => g.map(CX - 14, 12, CX + 14, 44, (x, y, cur) => (pred(x, y) && !MOUTH.has(cur) && !lips(x, y) ? c : null));
  const stubble = (pred: (x: number, y: number) => boolean, dens: number) => g.map(CX - 14, 12, CX + 14, 32, (x, y, cur, i) => (pred(x, y) && !MOUTH.has(cur) && hash(i * 0.37) < dens ? "E" : null));
  const jaw = (x: number, y: number) => inFace(B, x, y) && (y > my - 1.2 || (y > 20 && B.fw(y) - Math.abs(x - CX) < 2.4));
  const moustache = (thick = 1.2) => put((x, y) => y > my - 0.75 - thick && y < my - 0.45 && Math.abs(x - CX) < 2.4 + (y - (my - 0.8 - thick)) * 0.6 && !(Math.abs(x - CX) < 0.35 && y < my - 0.75 - thick * 0.4));
  const under = (to: number, rx: number) => g.ell(CX, B.chin - 0.4, rx, to - B.chin + 0.4, "h", (x, y) => y > B.chin - 1.2);
  switch (kind) {
    case "stubbleLight":
      stubble(jaw, 0.3);
      break;
    case "stubble":
      stubble(jaw, 0.45);
      break;
    case "stubbleHeavy":
      stubble((x, y) => jaw(x, y) || (y > my - 1.8 && y < my - 0.4 && Math.abs(x - CX) < 2.6), 0.85);
      break;
    case "moustache":
      moustache();
      break;
    case "pencil":
      put((x, y) => y > my - 0.95 && y < my - 0.55 && Math.abs(x - CX) > 0.4 && Math.abs(x - CX) < 2.3);
      break;
    case "handlebar":
      moustache(0.9);
      for (const m of [-1, 1]) g.stroke(curve([CX + m * 2.2, my - 0.9], [CX + m * 3.6, my - 0.7], [CX + m * 3.5, my - 2.2]), 0.7, 0.3, "h");
      break;
    case "chevron":
      moustache(1.9);
      break;
    case "horseshoe":
      moustache();
      put((x, y) => y > my - 1 && y < B.chin + 0.3 && Math.abs(x - CX) > 2.1 && Math.abs(x - CX) < 3.1 && inFace(B, x, y - 0.5));
      break;
    case "goatee":
      moustache();
      put((x, y) => Math.abs(x - CX) < 2.2 && y > my + 0.9 && y < B.chin + 0.9);
      break;
    case "soulpatch":
      g.ell(CX, my + 1.6, 0.6, 0.7, "h");
      break;
    case "chinstrap":
      put((x, y) => inFace(B, x, y) && y > 17.5 && (B.fw(y) - Math.abs(x - CX) < 1.0 || B.fw(y + 1) < Math.abs(x - CX) + 0.2));
      break;
    case "short":
    case "boxed":
      put((x, y) => inFace(B, x, y) && (y > my - 0.9 || (y > (kind === "boxed" ? 20.5 : 19) && B.fw(y) - Math.abs(x - CX) < 2.6)));
      moustache();
      break;
    case "full":
    case "lumberjack":
    case "long":
    case "braided":
      put((x, y) => inFace(B, x, y) && (y > my - 1 || (y > (kind === "lumberjack" ? 15.5 : 18) && B.fw(y) - Math.abs(x - CX) < 3.2)));
      moustache();
      under(kind === "long" ? 37 : kind === "braided" ? 33.5 : kind === "lumberjack" ? 33 : 31.4, kind === "lumberjack" ? 8 : 6.2);
      if (kind === "long") g.poly([[CX - 5, 33], [CX + 5, 33], [CX, 39]], "h");
      if (kind === "braided") braid(g, CX, 33.5, 38);
      break;
    case "mutton":
      put((x, y) => inFace(B, x, y) && y > 13 && y < my + 1 && B.fw(y) - Math.abs(x - CX) < 3.4);
      moustache();
      break;
    case "sideburns":
      put((x, y) => inFace(B, x, y) && y > 12.5 && y < 21.5 && B.fw(y) - Math.abs(x - CX) < 1.3);
      break;
    case "anchor":
      moustache(0.8);
      put((x, y) => y > my + 0.8 && y < B.chin + 0.8 && Math.abs(x - CX) < 3.2 - (y - my) * 0.25 && (y > B.chin - 1.6 || Math.abs(x - CX) < 0.9));
      break;
    case "vandyke":
      moustache(0.8);
      g.poly([[CX - 2, my + 1.1], [CX + 2, my + 1.1], [CX, B.chin + 2.4]], "h");
      break;
    case "circle":
      moustache();
      put((x, y) => y > my - 0.8 && y < B.chin + 0.6 && Math.abs(x - CX) < 2.9 && (Math.abs(x - CX) > 1.9 || y > my + 0.8));
      break;
  }
  // strands, combed down
  g.map(CX - 14, 12, CX + 14, 44, (x, y, cur) => {
    if (cur !== "h" || y < 19) return null;
    const k = Math.floor(x / 0.7);
    if (x / 0.7 - k < 0.2) return "H";
    return hash(k * 3.1 + Math.floor(y / 2.2)) < 0.25 ? "H" : null;
  });
}

// --- Hats, glasses and earrings --------------------------------------------------------------

/** Hats that sit over the top of the head, hiding the hair above this row. */
const COVERS: Record<string, number> = {
  beanie: 8, pom: 8, watchcap: 8, cap: 8, backcap: 7, bucket: 7, cloche: 9, bandana: 8, headscarf: 9, fedora: 6, flatcap: 7, newsboy: 7, cowboy: 6,
  captain: 6, chef: 4, hardhat: 7, tophat: 5, trapper: 8, witch: 6, wizard: 6, sun: 6, straw: 6, floppy: 6, boater: 5, beret: 3,
};

function flower(g: Canvas, x: number, y: number, r = 1) {
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 5;
    g.ell(x + Math.cos(a) * 0.75 * r, y + Math.sin(a) * 0.75 * r, 0.62 * r, 0.62 * r, "p");
  }
  g.ell(x, y, 0.4 * r, 0.4 * r, "y");
  g.ell(x + 1.4 * r, y + 0.9 * r, 0.7 * r, 0.35 * r, "K");
}

function star(g: Canvas, x: number, y: number, r: number, ch: string) {
  g.poly(
    Array.from({ length: 10 }, (_, i) => {
      const rr = i % 2 ? r * 0.42 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      return [x + Math.cos(a) * rr, y + Math.sin(a) * rr] as Pt;
    }),
    ch,
  );
}

function hatOn(g: Canvas, look: Look) {
  const kind = choiceOf<P<HatP>>(look, "hat").p.kind;
  const cover = COVERS[kind];
  if (cover !== undefined) g.recolor(3, -4.5, 40, cover + 0.5, "hHiIxS", ".");
  const dome = (cy: number, rx: number, ry: number, upTo: number, c = "a") => g.ell(CX, cy, rx, ry, c, (x, y) => y <= upTo + 0.5);
  const curveY = (cy: number, k: number) => (x: number) => cy + ((x - CX) / 12.5) ** 2 * k;
  const headband = (y0: number, t: number, ch: string) => {
    const b = curveY(y0, 4);
    g.fill(8, y0 - 1, 35, y0 + 5, ch, (x, y) => y >= b(x) - t / 2 && y <= b(x) + t / 2 && Math.abs(x - CX) < 12.8);
  };
  switch (kind) {
    case "beanie":
    case "pom":
    case "watchcap":
      dome(kind === "watchcap" ? 9.5 : 9, 13.6, kind === "watchcap" ? 7 : 10, 9);
      g.box(7.5, 6.5, 35.5, 10.5, "A");
      for (let x = 8.2; x <= 35; x += 1.1) g.line(x, 6.8, x, 10.2, 0.3, "a");
      for (let x = 10; x <= 33; x += 1.4) g.line(x, -0.5, x + 0.2, 6.4, 0.22, "A", (xx, yy, cur) => cur === "a");
      if (kind === "pom") {
        g.ell(CX, -2, 3.2, 3, "x");
        for (let k = 0; k < 8; k++) g.line(CX, -2, CX + Math.cos(k) * 2.8, -2 + Math.sin(k) * 2.6, 0.2, "X");
      }
      break;
    case "beret":
      g.ell(19.5, 4, 14.5, 4.5, "a");
      g.box(9, 6.5, 32, 8.4, "A");
      g.line(20.5, -1.4, 20.5, 0.4, 0.7, "A");
      break;
    case "sun":
    case "straw":
    case "floppy":
    case "boater":
      dome(6, 10.6, 6.5, 7);
      if (kind === "boater") g.box(11.5, -0.5, 31.5, 6.5, "a");
      g.box(10.6, 4.6, 32.4, 6.6, "x");
      g.ell(CX, 8.5, kind === "floppy" ? 22 : 20, 2.6, "A");
      if (kind === "floppy") {
        g.poly([[0, 8], [6, 8.6], [5, 13], [0, 12]], "A");
        g.poly([[43.5, 8], [37.5, 8.6], [38.5, 13], [43.5, 12]], "A");
      }
      if (kind === "straw" || kind === "boater") g.recolor(0, -4.5, 44, 13, "aA", (x, y) => (Math.abs(((x + y * 0.6) % 1.4) - 0.7) < 0.18 ? "z" : null));
      if (kind === "sun") flower(g, 30.5, 5.6, 1.2);
      break;
    case "cap":
      dome(8.5, 12.8, 8.5, 8);
      for (const x of [16, 21.5, 27]) g.line(x, 0.4, x + (x - CX) * 0.15, 8, 0.25, "A");
      g.box(7.5, 7.6, 35.5, 9.6, "A");
      g.ell(CX, 10, 12.5, 0.9, "z", (x, y) => y > 9.4);
      g.ell(CX, 4, 2.2, 1.6, "u");
      g.ell(CX, 0.1, 0.8, 0.5, "A");
      break;
    case "backcap":
      dome(8.5, 12.8, 8.5, 8);
      g.fill(16.5, 3.6, 26.5, 8.5, "h", (x, y) => ((x - CX) / 5) ** 2 + ((y - 8.5) / 4.8) ** 2 <= 1);
      g.box(16.5, 7.2, 26.5, 8.5, "A");
      g.box(7.5, 7.8, 16.5, 8.5, "A");
      g.box(26.5, 7.8, 35.5, 8.5, "A");
      break;
    case "bucket":
      g.poly([[12.8, -0.4], [30.2, -0.4], [32.4, 7.2], [10.6, 7.2]], "a");
      g.box(11.6, 4.6, 31.4, 6.4, "A");
      g.poly([[10, 6.8], [33, 6.8], [37.4, 10.4], [5.6, 10.4]], "A");
      break;
    case "cloche":
      dome(9.5, 13.8, 10, 10);
      g.box(7.6, 8.6, 35.4, 10.4, "A");
      flower(g, 30, 7.2, 1.1);
      break;
    case "headband":
    case "knotband":
      headband(3.4, 1.6, "a");
      if (kind === "knotband") g.ell(CX, 2.4, 3, 2.4, "A");
      break;
    case "ribbon":
      headband(3.6, 0.8, "a");
      g.poly([[31, 3.2], [28.6, 1.6], [28.6, 4.8]], "a");
      g.poly([[31, 3.2], [33.4, 1.6], [33.4, 4.8]], "a");
      g.ell(31, 3.2, 0.6, 0.6, "A");
      break;
    case "bow":
      g.poly([[29.5, 2], [25, -0.6], [25.4, 4.6]], "a");
      g.poly([[29.5, 2], [34, -0.6], [33.6, 4.6]], "a");
      g.ell(29.5, 2, 1, 1.1, "A");
      break;
    case "bigbow":
      g.poly([[CX, 0], [11.6, -3.6], [12.4, 3.8]], "a");
      g.poly([[CX, 0], [31.4, -3.6], [30.6, 3.8]], "a");
      g.ell(CX, 0, 1.8, 1.8, "A");
      g.line(CX - 1, 1, CX - 3, 5.4, 0.9, "a");
      g.line(CX + 1, 1, CX + 3, 5.4, 0.9, "a");
      break;
    case "clips":
      g.line(12.2, 8.4, 16.2, 7.8, 0.6, "a");
      g.line(13, 10.2, 17, 9.6, 0.6, "a");
      g.ell(12.6, 8.3, 0.25, 0.2, "u");
      break;
    case "starclips":
      star(g, 12.4, 6.8, 1.3, "j");
      star(g, 16.4, 8.6, 1.1, "j");
      break;
    case "flowercrown":
      for (let i = 0; i < 7; i++) {
        const x = 10.2 + i * 3.8;
        flower(g, x, curveY(3.2, 4)(x), 0.85);
      }
      break;
    case "flower":
      flower(g, 31, 6, 1.2);
      break;
    case "flowers":
      flower(g, 31, 6, 1.1);
      flower(g, 12, 7, 1.0);
      break;
    case "bandana":
      dome(14, 13.4, 12.6, 9);
      g.recolor(0, -4.5, 44, 9.5, "a", (x, y) => (Math.hypot(((x + 1) % 2.2) - 1.1, ((y + 0.5) % 2.2) - 1.1) < 0.35 ? "u" : null));
      g.box(7.6, 8.6, 35.4, 9.6, "A");
      g.ell(36.4, 9.4, 1.5, 1.2, "A");
      g.poly([[36, 10], [38.6, 14.2], [36.6, 14.6], [35.4, 10.6]], "a");
      break;
    case "headscarf":
      dome(14, 13.8, 13, 10);
      g.box(6.6, 9.5, 10.6, 26.5, "a");
      g.box(32.4, 9.5, 36.4, 26.5, "a");
      g.recolor(0, -4.5, 44, 27, "a", (x, y) => (Math.hypot(((x + 1) % 2.2) - 1.1, ((y + 0.5) % 2.2) - 1.1) < 0.35 ? "u" : null));
      g.box(7.6, 8.6, 35.4, 9.6, "A");
      break;
    case "tiara":
      headband(4, 0.6, "j");
      for (const [x, h] of [[15, 1.8], [CX, 3.4], [28, 1.8]] as const) g.poly([[x - 1.1, 3.6], [x, 3.6 - h - 0.4], [x + 1.1, 3.6]], "j");
      g.ell(CX, 1.6, 0.55, 0.65, "p");
      break;
    case "catears":
      headband(3.4, 0.7, "a");
      g.poly([[9, 4.4], [10.6, -3], [16, 2]], "a");
      g.poly([[34, 4.4], [32.4, -3], [27, 2]], "a");
      g.poly([[11, 2.4], [11.4, -0.8], [14, 2]], "p");
      g.poly([[32, 2.4], [31.6, -0.8], [29, 2]], "p");
      break;
    case "earmuffs":
    case "headphones":
      g.fill(7, -1.5, 36, 10, "A", (x, y) => Math.abs(y - (((x - CX) / 12.5) ** 2 * 10 - 0.4)) < 0.7 && Math.abs(x - CX) < 13);
      for (const m of [false, true]) {
        const x = m ? 35.2 : 7.8;
        g.ell(x, 18, 3.4, 4, kind === "earmuffs" ? "a" : "A");
        if (kind === "headphones") g.ell(x + (m ? -0.6 : 0.6), 18, 1.8, 2.6, "x");
      }
      break;
    case "visor":
    case "sweatband":
      g.box(7.6, 5.6, 35.4, kind === "visor" ? 7.6 : 8.6, kind === "visor" ? "a" : "u");
      if (kind === "visor") g.ell(CX, 8.4, 12.4, 1.5, "A", (x, y) => y > 7.5);
      else g.box(7.6, 6.7, 35.4, 7.5, "x");
      break;
    case "witch":
    case "wizard":
      g.poly([[10, 7], [33, 7], [26, -4.4], [22.5, -4.4]], "a");
      g.box(11.6, 4.6, 31.4, 6.4, kind === "witch" ? "x" : "a");
      g.ell(CX, 8, 20, 2.2, "A");
      if (kind === "wizard") {
        star(g, 18, 2, 1.1, "j");
        star(g, 25, -1, 0.9, "j");
        star(g, 23, 4, 0.7, "j");
      }
      break;
    case "fedora":
      g.poly([[13, 6], [14, -1], [19.5, 0.2], [CX, -0.4], [23.5, 0.2], [29, -1], [30, 6]], "a");
      g.box(12.8, 3.6, 30.2, 5.6, "x");
      g.ell(CX, 7, 17, 2.2, "A");
      break;
    case "flatcap":
    case "newsboy":
      g.ell(22.5, 5, kind === "newsboy" ? 15 : 14, kind === "newsboy" ? 5.5 : 4.5, "a", (x, y) => y <= 8.5);
      g.box(9.5, 7.6, 34.5, 9.6, "A");
      if (kind === "newsboy") {
        g.ell(22.5, -0.8, 0.9, 0.6, "A");
        for (const x of [16, 22.5, 29]) g.line(x, 0, x + (x - 22.5) * 0.3, 7.4, 0.25, "A");
      }
      break;
    case "cowboy":
      g.poly([[13, 6], [14, -2], [18, -3], [CX, -1.2], [25, -3], [29, -2], [30, 6]], "a");
      g.box(12.8, 3.6, 30.2, 5.6, "x");
      g.poly([[1, 4], [6, 7], [37, 7], [42.4, 4], [42.4, 6.4], [36, 9.4], [7, 9.4], [1, 6.4]], "A");
      break;
    case "captain":
      g.ell(CX, 2.5, 15, 3.5, "u");
      g.box(9.5, 3.6, 33.5, 7.6, "a");
      g.ell(CX, 8.6, 12, 1.4, "z", (x, y) => y > 7.6);
      g.ell(CX, 5.4, 1.4, 1.2, "j");
      g.line(10, 7.2, 33, 7.2, 0.45, "j");
      break;
    case "chef":
      g.ell(CX, -0.5, 12, 5.5, "a");
      g.ell(16, -1.5, 5, 3.5, "a");
      g.ell(27, -1.5, 5, 3.5, "a");
      g.box(9.5, 2.6, 33.5, 8.6, "a");
      g.box(9.5, 6.6, 33.5, 8.6, "A");
      for (const x of [14, 21.5, 29]) g.line(x, -3, x, 2.6, 0.25, "A");
      break;
    case "hardhat":
      dome(8, 14, 8.5, 7);
      g.box(20.6, -0.4, 22.4, 7, "A");
      g.ell(CX, 8, 17, 1.4, "A");
      break;
    case "tophat":
      g.box(13.6, -4.5, 29.4, 5.4, "a");
      g.box(13.6, 2.6, 29.4, 5.4, "x");
      g.ell(CX, 6.5, 14, 1.8, "A");
      break;
    case "trapper":
      dome(9, 13.8, 10, 9);
      g.box(7.6, 6.6, 35.4, 9.6, "u");
      for (const m of [false, true]) {
        const x0 = m ? 32.6 : 5.6;
        g.box(x0, 9.5, x0 + 5, 22.5, "a");
        g.box(x0, 19.6, x0 + 5, 22.5, "u");
      }
      break;
    case "crown":
      g.box(10.6, 2.6, 32.4, 6.4, "j");
      for (const x0 of [11, 20, 30]) g.poly([[x0 - 0.2, 3], [x0 + 1.2, -2.4], [x0 + 2.6, 3]], "j");
      for (const x of [15, CX, 28]) g.ell(x, 4.6, 0.7, 0.7, "p");
      g.box(10.6, 5.6, 32.4, 6.4, "J");
      break;
  }
}

function glassesOn(g: Canvas, look: Look, B: Body) {
  const gl = choiceOf<P<GlassesP | null>>(look, "glasses").p;
  if (!gl) return;
  const lens = gl.lens ? "G" : null;
  const ex = B.eye.x;
  const ey = B.eye.y + 0.1;
  const t = gl.kind === "thick" || gl.kind === "wayfarers" ? 0.8 : 0.45;
  for (const right of [false, true]) {
    const cx = right ? mx(ex) : ex;
    const out = right ? 1 : -1;
    switch (gl.kind) {
      case "round":
      case "oval":
      case "biground":
      case "aviators": {
        const [rx, ry] = gl.kind === "oval" ? [4, 2.8] : gl.kind === "biground" ? [4.2, 4] : gl.kind === "aviators" ? [3.8, 3.4] : [3.5, 3.3];
        const cy = gl.kind === "aviators" ? ey + 0.4 : ey;
        if (lens) g.ell(cx, cy, rx, ry, lens);
        g.ring(cx, cy, rx, ry, t, "g");
        if (gl.kind === "aviators") g.line(cx - rx, ey - 3, cx + rx, ey - 3, 0.4, "g");
        break;
      }
      case "monocle":
        if (right) {
          g.ring(cx, ey, 3.5, 3.3, 0.45, "g");
          g.stroke(curve([cx + 2.5, ey + 2.4], [cx + 4, ey + 8], [cx + 2, 31]), 0.25, 0.25, "j");
        }
        break;
      case "heart":
        g.ell(cx - 1.6, ey - 1.1, 2.1, 2.1, "G");
        g.ell(cx + 1.6, ey - 1.1, 2.1, 2.1, "G");
        g.poly([[cx - 3.6, ey - 0.4], [cx + 3.6, ey - 0.4], [cx, ey + 3.6]], "G");
        break;
      case "sport":
        break;
      default: {
        const [x0, x1, y0, y1] = gl.kind === "rect" ? [cx - 4.1, cx + 4.1, ey - 2.4, ey + 2.4] : [cx - 3.7, cx + 3.7, ey - 3.1, ey + 3.2];
        if (lens) g.box(x0, y0, x1, y1, lens);
        if (gl.kind === "rimless") {
          g.ell(cx - out * 2.6, y0 + 0.6, 0.3, 0.3, "Y");
          break;
        }
        g.box(x0, y0, x1, y0 + t, "g");
        if (gl.kind !== "halfrim") {
          g.box(x0, y1 - t, x1, y1, "g");
          g.box(x0, y0, x0 + t, y1, "g");
          g.box(x1 - t, y0, x1, y1, "g");
        } else {
          g.box(x0, y0, x0 + t, y0 + 1.6, "g");
          g.box(x1 - t, y0, x1, y0 + 1.6, "g");
        }
        if (gl.kind === "cateye") g.poly(right ? [[x1, y0 - 1.4], [x1 + 0.6, y0 + 0.6], [x1 - 2, y0 + 0.2]] : [[x0, y0 - 1.4], [x0 - 0.6, y0 + 0.6], [x0 + 2, y0 + 0.2]], "g");
      }
    }
  }
  if (gl.kind === "sport") {
    g.box(10.4, ey - 2.4, 32.6, ey + 2.2, "G");
    g.box(10.4, ey - 2.9, 32.6, ey - 2.2, "g");
  }
  if (gl.kind !== "monocle" && gl.kind !== "sport") g.stroke(curve([ex + 3.3, ey - 0.4], [CX, ey - 1.3], [mx(ex + 3.3), ey - 0.4]), 0.4, 0.4, "g");
  if (lens)
    for (const right of [false, true]) {
      const cx = right ? mx(ex) : ex;
      g.line(cx - 2, ey - 1.6, cx - 0.8, ey - 2.4, 0.4, "Y");
    }
}

function earrings(g: Canvas, look: Look, B: Body) {
  const j = choiceOf<P<JewelP>>(look, "jewellery").p;
  for (const right of [false, true]) {
    const x = right ? mx(CX - B.fw(19) - 0.4) : CX - B.fw(19) - 0.4;
    const y = 21.2;
    switch (j.ears) {
      case "studs":
        g.ell(x, y, 0.42, 0.42, "j");
        break;
      case "pearls":
        g.ell(x, y + 0.1, 0.5, 0.5, "Z");
        break;
      case "hoops":
        g.ring(x, y + 1.3, 1.1, 1.3, 0.3, "j");
        break;
      case "drops":
        g.line(x, y, x, y + 1.4, 0.3, "j");
        g.poly([[x, y + 1.2], [x + 0.6, y + 2.2], [x, y + 3.2], [x - 0.6, y + 2.2]], "x");
        break;
    }
  }
}

// --- Finishing --------------------------------------------------------------------------------

const GROUPS: Record<string, number> = {};
const GROUP_LETTERS = ["sStrEq", "hHiI", "cCdD", "uU", "xX", "bBQO", "fFN", "aAz", "evVowWR", "mMnTLl", "gGY", "jJZ", "pPyK"];
GROUP_LETTERS.forEach((letters, gi) => [...letters].forEach((ch) => (GROUPS[ch] = gi + 1)));
const SKIN = 1;
const HAIR = 2;
const HAT = 8;
const EYE = 9;
const MOUTH_G = 10;
const SHADE: Record<string, string> = { s: "S", h: "H", c: "C", u: "U", x: "X", b: "B", f: "F", a: "A" };
/** Each piece's outline colour. */
const EDGE: Record<number, string> = { 1: "q", 2: "I", 3: "D", 4: "D", 5: "D", 6: "O", 7: "k", 8: "z" };
const EDGE_ORDER = ["I", "z", "D", "O", "q", "k"];

function finish(g: Canvas) {
  const { W, H, S, c } = g;
  const N = W * H;
  const grp = new Uint8Array(N);
  for (let i = 0; i < N; i++) grp[i] = c[i] === DOT ? 0 : (GROUPS[String.fromCharCode(c[i])] ?? 15);
  // how far to the next change of piece: to the right, below, above
  const right = new Uint16Array(N);
  const down = new Uint16Array(N);
  const up = new Uint16Array(N);
  for (let q = 0; q < H; q++)
    for (let p = W - 1; p >= 0; p--) {
      const i = q * W + p;
      right[i] = p === W - 1 || grp[i + 1] !== grp[i] ? 1 : right[i + 1] + 1;
    }
  for (let p = 0; p < W; p++) {
    for (let q = H - 1; q >= 0; q--) {
      const i = q * W + p;
      down[i] = q === H - 1 || grp[i + W] !== grp[i] ? 1 : down[i + W] + 1;
    }
    for (let q = 0; q < H; q++) {
      const i = q * W + p;
      up[i] = q === 0 || grp[i - W] !== grp[i] ? 1 : up[i - W] + 1;
    }
  }
  const at = (j: number) => (j >= 0 && j < N ? grp[j] : 0);
  const out = new Uint8Array(c);
  const midX = W * ((CX - g.ox) / (W / S)) / W;
  for (let i = 0; i < N; i++) {
    const ch = String.fromCharCode(c[i]);
    const shade = SHADE[ch];
    if (!shade) continue;
    const g0 = grp[i];
    if (ch === "s") {
      const above = at(i - up[i] * W);
      const besides = at(i + right[i]);
      if (up[i] <= 0.75 * S && (above === HAIR || above === HAT)) out[i] = 83;
      else if (right[i] <= 1.1 * S && besides !== EYE && besides !== MOUTH_G && (i % W) / W > midX) out[i] = 83;
      continue;
    }
    if (ch === "h") {
      if (right[i] <= 0.9 * S || (down[i] <= 0.55 * S && at(i + down[i] * W) === SKIN)) out[i] = 72;
      continue;
    }
    if (right[i] <= 0.75 * S || (down[i] <= 0.5 * S && at(i + down[i] * W) !== g0)) out[i] = shade.charCodeAt(0);
  }
  // a fine dark line where hair meets the face
  for (let i = W; i < N - W; i++) if (grp[i] === HAIR && (grp[i + W] === SKIN || grp[i - 1] === SKIN || grp[i + 1] === SKIN)) out[i] = 73;
  c.set(out);
  // the outline, in rings: each piece edged in its own dark
  const rings = S >= 3.5 ? 2 : 1;
  for (let r = 0; r < rings; r++) {
    const add: [number, number][] = [];
    for (let q = 0; q < H; q++)
      for (let p = 0; p < W; p++) {
        const i = q * W + p;
        if (c[i] !== DOT) continue;
        let best = "";
        for (const j of [p > 0 ? i - 1 : -1, p < W - 1 ? i + 1 : -1, q > 0 ? i - W : -1, q < H - 1 ? i + W : -1]) {
          if (j < 0 || c[j] === DOT) continue;
          const chj = String.fromCharCode(c[j]);
          const e = r === 0 ? (EDGE[GROUPS[chj] ?? 0] ?? "k") : EDGE_ORDER.includes(chj) ? chj : "";
          if (e && (!best || EDGE_ORDER.indexOf(e) < EDGE_ORDER.indexOf(best))) best = e;
        }
        if (best) add.push([i, best.charCodeAt(0)]);
      }
    for (const [i, k] of add) c[i] = k;
  }
}

// --- Drawing a look ---------------------------------------------------------------------------

function draw(look: Look, v: View, scale: number): Canvas {
  const B = look.body === "m" ? MAN : WOMAN;
  const g = new Canvas(v, scale);
  const hair = choiceOf<P<HairP>>(look, "hair").p;
  const topP = choiceOf<P<TopP>>(look, "top").p;
  hairBack(g, hair, B);
  if (topP.neck === "hood") g.ell(CX, 22, 14, 9, "C", (x, y) => y >= 18);
  skin(g, B);
  bottoms(g, look, B);
  shoes(g, look, B);
  top(g, look, B);
  neckwear(g, look, B);
  head(g, B);
  eyes(g, look, B);
  mouth(g, look, B);
  marks(g, look, B);
  beard(g, look, B);
  hairFront(g, hair, B);
  hatOn(g, look);
  glassesOn(g, look, B);
  earrings(g, look, B);
  finish(g);
  return g;
}

// --- Colours ------------------------------------------------------------------------------------

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hexOf([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
}
/** Between two colours (t = 0 the first, 1 the second). */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return hexOf([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
/** Darker, toward a deep plum rather than grey (shadows look warmer). */
const darken = (c: string, t: number) => mix(c, "#24131f", t);
const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
const light = (c: string) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const colourOf = (list: ColourChoice[], id: string) => (list.find((c) => c.id === id) ?? list[0]).hex;

function buildPalette(look: Look): Record<string, string> {
  const skinC = SKINS.find((s) => s.id === look.skin) ?? SKINS[0];
  const hair = colourOf(HAIR_COLOURS, look.hairColour);
  const topC = colourOf(CLOTH_COLOURS, look.topColour);
  const acc = colourOf(CLOTH_COLOURS, look.accentColour);
  const bottomC = colourOf(CLOTH_COLOURS, look.bottomColour);
  const shoeC = colourOf(CLOTH_COLOURS, look.shoeColour);
  const hatC = colourOf(CLOTH_COLOURS, look.hatColour);
  const eye = colourOf(EYE_COLOURS, look.eyeColour);
  const mouthP = choiceOf<P<MouthP>>(look, "mouth").p;
  const gl = choiceOf<P<GlassesP | null>>(look, "glasses").p;
  const lip = mouthP.lip ?? mix(skinC.shade, "#c8485e", 0.5);
  return {
    k: "#2a1c24",
    s: skinC.hex,
    S: skinC.shade,
    t: lighten(skinC.hex, 0.4),
    q: darken(skinC.shade, 0.5),
    r: mix(skinC.hex, "#ff6f86", light(skinC.hex) > 0.6 ? 0.34 : 0.26),
    E: mix(skinC.shade, hair, 0.35),
    h: hair,
    H: darken(hair, 0.24),
    i: lighten(hair, light(hair) > 0.6 ? 0.5 : 0.32),
    I: darken(hair, light(hair) > 0.6 ? 0.5 : 0.6),
    e: "#2a1c24",
    v: eye,
    V: darken(eye, 0.38),
    o: lighten(eye, 0.38),
    w: "#ffffff",
    W: "#f6f2f4",
    R: "#d8cfd8",
    m: mix(darken(skinC.shade, 0.4), "#b8344c", 0.4),
    M: "#5c1f2c",
    n: "#ffffff",
    T: "#ee7d8e",
    L: lip,
    l: lighten(lip, 0.22),
    c: topC,
    C: darken(topC, 0.2),
    D: darken(topC, 0.55),
    d: light(topC) > 0.72 ? darken(topC, 0.28) : lighten(topC, 0.45),
    u: "#f7f2e8",
    U: "#ddd3c2",
    x: acc,
    X: darken(acc, 0.22),
    b: bottomC,
    B: darken(bottomC, 0.2),
    O: darken(bottomC, 0.55),
    Q: lighten(bottomC, 0.35),
    f: shoeC,
    F: darken(shoeC, 0.3),
    N: light(shoeC) > 0.8 ? "#c9c3b8" : "#f4f0e8",
    a: hatC,
    A: darken(hatC, 0.2),
    z: darken(hatC, 0.55),
    g: gl?.frame ?? "#2b2230",
    G: gl?.lens ?? "#2b2a3d",
    Y: "#e8f4ff",
    j: "#f3c24f",
    J: "#b98a2a",
    Z: "#f6f1ea",
    p: "#ff8fb4",
    P: "#d9638d",
    y: "#ffd84a",
    K: "#5aa75c",
  };
}

function toRaster(g: Canvas, palette: Record<string, string>, grey: boolean): Raster {
  const data = new Uint8ClampedArray(g.W * g.H * 4);
  const lut = new Map<number, [number, number, number]>();
  for (const [k, v] of Object.entries(palette)) lut.set(k.charCodeAt(0), rgb(v));
  for (let i = 0; i < g.W * g.H; i++) {
    const k = g.c[i];
    if (k === DOT) continue;
    let [r, gg, b] = lut.get(k) ?? [255, 0, 255];
    if (grey) {
      const l = 0.299 * r + 0.587 * gg + 0.114 * b;
      r = gg = b = 111 + (l / 255) * 101;
    }
    data[i * 4] = r;
    data[i * 4 + 1] = gg;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  return { w: g.W, h: g.H, data };
}

// --- Pictures, made once each -------------------------------------------------------------------

const PALETTES = new Map<string, Record<string, string>>();
const RASTERS = new Map<string, Raster>();

/** The colours for a look's letters. */
export function personPalette(look: Look): Record<string, string> {
  const key = lookKey(look);
  let p = PALETTES.get(key);
  if (!p) {
    p = buildPalette(look);
    if (PALETTES.size > 500) PALETTES.clear();
    PALETTES.set(key, p);
  }
  return p;
}

/** The letters of a look drawn in a view (for checking which colours it uses). */
export function personLetters(look: Look, view: ViewName = "full", quality: "high" | "low" = "high"): { w: number; h: number; letters: string } {
  const v = VIEWS[view];
  const g = draw(look, v, v.scale * (quality === "low" ? LOW : 1));
  return { w: g.W, h: g.H, letters: String.fromCharCode(...new Set(g.c)) };
}

/** A person as an image: the full body (220 × 340) or the portrait (273 × 273), or smaller ("low"), or in grey. */
export function personRaster(look: Look, view: ViewName = "full", quality: "high" | "low" = "high", grey = false): Raster {
  const key = `${lookKey(look)}#${view}#${quality}#${grey ? 1 : 0}`;
  let r = RASTERS.get(key);
  if (!r) {
    const v = VIEWS[view];
    r = toRaster(draw(look, v, v.scale * (quality === "low" ? LOW : 1)), personPalette(look), grey);
    if (RASTERS.size > 160) RASTERS.delete(RASTERS.keys().next().value as string);
    RASTERS.set(key, r);
  }
  return r;
}

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<=>?@[]^_{|}~";
const SMALL = new Map<string, { art: Sprite; palette: Record<string, string> }>();

/** A person at a quarter of the small picture's size (22 × 34), as pixel rows and colours, for the story's films. */
export function personSmall(look: Look, grey = false): { art: Sprite; palette: Record<string, string> } {
  const key = `${lookKey(look)}#${grey ? 1 : 0}`;
  const hit = SMALL.get(key);
  if (hit) return hit;
  const r = personRaster(look, "full", "low", grey);
  const k = Math.round(r.w / 22);
  const w = Math.floor(r.w / k);
  const h = Math.floor(r.h / k);
  const palette: Record<string, string> = {};
  const index = new Map<string, string>();
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = "";
    for (let x = 0; x < w; x++) {
      let n = 0;
      let rr = 0;
      let gg = 0;
      let bb = 0;
      for (let dy = 0; dy < k; dy++)
        for (let dx = 0; dx < k; dx++) {
          const i = ((y * k + dy) * r.w + x * k + dx) * 4;
          if (r.data[i + 3]) {
            n++;
            rr += r.data[i];
            gg += r.data[i + 1];
            bb += r.data[i + 2];
          }
        }
      if (n * 2 < k * k) {
        row += ".";
        continue;
      }
      const qz = (val: number) => Math.min(255, Math.round(val / n / 24) * 24);
      const colour = hexOf([qz(rr), qz(gg), qz(bb)]);
      let ch = index.get(colour);
      if (!ch) {
        ch = CHARS[index.size % CHARS.length];
        index.set(colour, ch);
        palette[ch] = colour;
      }
      row += ch;
    }
    rows.push(row);
  }
  const made = { art: sprite(rows), palette };
  if (SMALL.size > 200) SMALL.clear();
  SMALL.set(key, made);
  return made;
}

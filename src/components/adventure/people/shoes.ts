/**
 * Shoes: what each kind is made of. Every one is built on a last (last.ts):
 * its toe, its heel's height and its sole come first, then the upper or its
 * straps, a boot's shaft, and the seams, laces, buckles and studs on it.
 */
import type { ShoeKind, ShoeP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp, type Art } from "./canvas";
import { easeBy, limbShape, on, type Leg, type Rig } from "./rig";
import { M, footFrame } from "./body";
import { Last, liftOf, type LastP, type Spot } from "./last";

type Rows = NonNullable<LastP["top"]>;

interface Ctx {
  g: Art;
  leg: Leg;
  man: boolean;
  fine: boolean;
  /** A sock, up to a place on the shin (2 the ankle, 1 the knee). */
  sock: (to: number, mat?: number) => void;
}
interface Spec {
  last: LastP;
  /** Worn over trousers that aren't too wide. */
  over?: boolean;
  make: (s: Last, c: Ctx) => void;
}

// --- shapes that several share ---

/** How high the upper stands over the sole, from the heel to the toe. */
const TRAINER: Rows = [[0, 9.4], [0.05, 9], [0.18, 7], [0.28, 7.8], [0.36, 11.4], [0.44, 10.6], [0.56, 8.4], [0.7, 6.4], [0.84, 5.4], [0.93, 4.4], [1, 2.6]];
const SLIP: Rows = [[0, 8.4], [0.06, 7.8], [0.2, 5.8], [0.34, 6.6], [0.46, 8.4], [0.56, 7.6], [0.7, 6], [0.84, 5], [0.93, 4.1], [1, 2.4]];
const SMART: Rows = [[0, 8.4], [0.06, 7.8], [0.2, 6], [0.3, 7.2], [0.38, 9.8], [0.48, 8.8], [0.6, 7], [0.72, 5.5], [0.85, 4.6], [0.94, 3.7], [1, 2]];
const COURT: Rows = [[0, 8.2], [0.05, 7.7], [0.18, 5.4], [0.34, 4], [0.5, 3.6], [0.64, 4.4], [0.74, 4.8], [0.86, 4], [0.95, 3], [1, 1.6]];
/** The foot of a boot: closed all over, its top hidden under the shaft. */
const BOOT: Rows = [[0, 17], [0.1, 17], [0.26, 16], [0.36, 13.4], [0.46, 10.4], [0.58, 8], [0.7, 6.5], [0.84, 5.6], [0.93, 4.6], [1, 2.6]];
const HARD: Rows = [[0, 17], [0.1, 17], [0.26, 16], [0.36, 13.6], [0.46, 10.6], [0.58, 8.4], [0.7, 7.1], [0.84, 6.6], [0.93, 5.6], [1, 3.2]];

const WHITE = { mat: M.sole, edge: DEEP };
const DARK: { mat: number; tone: number } = { mat: M.ink, tone: SHADE };
const shoe = (shine = 0) => ({ mat: M.shoe, shine });

/** The line where a toe cap starts: straight across, bowed back over the top, or a wing's points. */
const cap = (u0: number, bow = 0.05) => (u: number, q: number) => u > u0 + bow * q * q;
const heelPiece = (u0: number, slant = 0.08) => (u: number, q: number) => u < u0 + slant * Math.abs(q) ** 1.5;
const wing = (u: number, q: number) => u > 0.71 + 0.16 * Math.sin(Math.min(1, Math.abs(q) * 1.5) * Math.PI * 0.62) - 0.34 * Math.max(0, Math.abs(q) - 0.62);

/** Rubber round the foot of a trainer: a groove or a coloured stripe along it. */
function foxing(s: Last, high: number, o: { mat?: number; stripe?: number; bumper?: number; out?: number } = {}) {
  s.sole({ mat: o.mat ?? M.sole, edge: LINE }, { out: o.out ?? 0.55, high: (u) => high + (o.bumper ?? 0) * clamp((u - 0.8) / 0.12, 0, 1) });
}
function groove(s: Last, high: number, o: { stripe?: number; below?: number } = {}) {
  const at = (u: number, h: number, a: number, b: number) => h - s.bed(u) > a && h - s.bed(u) < b;
  if (!s.fine) return;
  if (o.stripe !== undefined) s.panel((u, h) => at(u, h, high - 1.3, high - 0.75), { part: "sole", mat: o.stripe, tone: BASE });
  else s.panel((u, h) => at(u, h, high - 1.25, high - 0.85), { part: "sole", tone: SHADE });
  s.panel((_u, h) => h < (o.below ?? 0.9), { part: "sole", tone: SHADE });
}
/** Treads cut into the edge of a thick sole. */
function treads(s: Last, n: number, high: number, deep = DEEP) {
  if (!s.fine) return;
  s.panel((u, h) => h < high && (((u * n) % 1) + 1) % 1 < 0.42, { part: "sole", tone: deep });
}
/** The row of stitches round a welt. */
function welt(s: Last, thread: number) {
  if (s.g.S < 1.5) return;
  s.where((u, h) => h > s.bed(u) - 1 && h < s.bed(u) - 0.4, "sole").each((x, y, i) => {
    if (s.g.tone[i] !== LINE && x % 3 !== 0) { s.g.mat[i] = thread; s.g.tone[i] = SHADE; s.g.tex[i] = 0; }
  });
}
/** Plaited straw round a sole. */
function jute(s: Last) {
  if (!s.fine) return;
  const { g } = s;
  s.where(() => true, "sole").each((x, y, i) => {
    if (g.tone[i] === LINE) return;
    const row = Math.floor(y / (g.S > 1.5 ? 4 : 2));
    if (y % (g.S > 1.5 ? 4 : 2) === 0) { g.tone[i] = DEEP; g.tex[i] = 0; } else if ((((x + (row % 2 ? y : -y)) % 4) + 4) % 4 === 0) { g.tone[i] = SHADE; g.tex[i] = 0; }
  });
}
/** The weave of canvas, and the nap of suede. */
const canvas = (s: Last) => s.g.S > 1.5 && s.grainOf((x, y) => ((x + y) % 2 ? -9 : 0));
const suede = (s: Last) => s.fine && s.grainOf((x, y) => { const r = hash(x, y); return r < 0.2 ? -15 : r > 0.88 ? 13 : 0; });

/** Small round holes along a line. */
function holes(s: Last, spots: readonly Spot[], n: number) {
  if (s.g.S < 1.5) return;
  for (let i = 0; i <= n; i++) {
    const f = (i / n) * (spots.length - 1);
    const a = spots[Math.min(spots.length - 2, Math.floor(f))] as readonly [number, number];
    const b = spots[Math.min(spots.length - 1, Math.floor(f) + 1)] as readonly [number, number];
    const k = f - Math.floor(f);
    const p = s.spotAt([lerp(a[0], b[0], f >= spots.length - 1 ? 1 : k), lerp(a[1], b[1], f >= spots.length - 1 ? 1 : k)]);
    if (p) s.dot(p, 0.32, M.shoe, LINE);
  }
}
/** A thin sole that follows the arch up to a high heel. */
const arched = (s: Last, thick: number, mat = DARK, out = 0.15) => s.sole(mat, { out, high: () => 0.15, under: (u) => Math.max(0, s.bed(u) - thick) });

/** Laces from the top of the foot up the front of a boot. */
const upTo = (us: readonly number[], ts: readonly number[]): Spot[] => [...ts.map((t): Spot => ({ t, round: 0 })), ...us.map((u): Spot => [u, 0])];
/** The seams of a laced boot: the front panels, and the back stay. */
function bootSeams(s: Last, top: number, o: { front?: number; back?: boolean; counter?: number } = {}) {
  s.seam([[0.62, 0], [0.61, 0.2], [0.55, 0.42], [0.47, 0.5], [0.42, 0.56]], { both: true });
  if (o.counter) s.panel(heelPiece(o.counter, 0.1), { seam: DEEP });
  if (o.back) s.seam([{ t: top + 0.02, round: 180 }, { t: 1.97, round: 180 }]);
}
/** A padded or folded top edge of a boot. */
function cuff(s: Last, c: Ctx, top: number, high: number, mat: number, o: { ease?: number; tone?: number; ribs?: boolean; fur?: boolean } = {}) {
  const { g, leg } = c;
  const m = g.neat(g.mask(limbShape(leg, easeBy(leg.skin, () => o.ease ?? 2.4), top, top + high, { hem: 1 })));
  g.paint(m, mat, { tone: o.tone ?? BASE });
  g.shade(g.away(m, 2.4, 0.6), mat, SHADE);
  if (o.ribs && g.S > 0.8) g.texture(m, mat, (x) => (((x % 1.8) + 1.8) % 1.8 < 0.7 ? -70 : 0));
  if (o.fur && g.S > 0.8) {
    // tufts past the edge, and curls in it
    for (let i = 0; i < 9; i++) {
      const p = on(leg, top + (i % 2 ? 0.004 : high * 0.98), lerp(-1, 1, i / 8) * 6);
      g.paint(g.mask([[p[0] - 1.6, p[1]], [p[0], p[1] + (i % 2 ? -1.6 : 1.8)], [p[0] + 1.6, p[1]]]).minus(m), mat, { line: false });
    }
    g.texture(m, mat, (_x, _y, px, py) => { const r = hash(px >> 1, py >> 1); return r < 0.24 ? -60 : 0; });
  }
  s.all = s.all.or(m);
}

/** A sandal's sole and the foot on it. */
function onSole(s: Last, look: { mat: number; tone?: number }, o: Parameters<Last["sole"]>[1] = {}) {
  s.foot(true).sole({ edge: DEEP, ...look }, { out: 0.7, high: () => 0.1, ...o }).insole({ mat: look.mat, tone: Math.max(SHADE, (look.tone ?? BASE) - 1), edge: SHADE }, o.out ?? 0.7);
}
const strapLook = (mat = M.shoe, shine = 0.3) => ({ mat, shine, edge: DEEP, thin: true });
/** The last of a sandal: just longer than the foot. */
const FLAT = { long: 0.905, back: 7.9 };

/** The line of a strap round the back of the heel and down to the sole on each side. */
const heelLine = (f: number, q: number) => (u: number) => f * lerp(q, 1, clamp((u - 0.03) / 0.25, 0, 1) ** 1.3);

// --- the shoes ---

const SHOE: Record<ShoeKind, Spec> = {
  // everyday shoes with rubber soles
  sneakers: {
    last: { toe: "round", sole: 2.2, spring: 0.8, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.93);
      s.foot(false, { mat: M.sock }).upper(shoe(0.25));
      foxing(s, 1.7);
      s.paint();
      s.panel(heelPiece(0.15), { tone: BASE, seam: DEEP });
      if (s.fine) s.panel((u, q) => u < 0.1 && Math.abs(q) < 0.45, { mat: M.accent });
      s.seam([[0.3, 0.22], [0.42, 0.3], [0.56, 0.34], [0.66, 0.24], [0.69, 0]], { both: true });
      s.seam([[0.6, 1], [0.66, 0.66], [0.76, 0.4], [0.8, 0]], { both: true });
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.5, { bow: true });
      groove(s, 1.7);
    },
  },
  canvas: {
    last: { toe: "round", sole: 2, spring: 0.6, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.95);
      s.foot(false, { mat: M.sock }).upper(shoe());
      foxing(s, 2, { bumper: 0.9 });
      s.paint();
      canvas(s);
      s.panel(cap(0.83, 0.07), { mat: M.sole, seam: DEEP });
      s.seam([[0.34, 0.24], [0.5, 0.3], [0.62, 0.28], [0.68, 0]], { both: true, thread: M.jewel });
      s.seam([[0.14, 0.2], [0.17, 0.6], [0.2, 1]], { both: true, thread: M.jewel });
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.4, { eyes: M.metal });
      groove(s, 2, { stripe: M.accent });
    },
  },
  hightops: {
    last: { toe: "round", sole: 2, spring: 0.6, top: BOOT },
    make(s, c) {
      s.shaft(1.8, [1.2, 1.5]).upper(shoe());
      foxing(s, 2, { bumper: 0.9 });
      s.paint();
      canvas(s);
      s.panel(cap(0.83, 0.07), { mat: M.sole, seam: DEEP });
      s.seam([{ t: 1.81, round: 44 }, { t: 1.97, round: 40 }], { thread: M.jewel });
      s.seam([{ t: 1.81, round: -44 }, { t: 1.97, round: -40 }], { thread: M.jewel });
      s.seam([[0.44, 0.34], [0.56, 0.32], [0.66, 0.2], [0.68, 0]], { both: true, thread: M.jewel });
      s.seam([[0.1, 0.4], [0.16, 0.66], [0.2, 1]], { both: true, thread: M.jewel });
      s.laces(upTo([0.5, 0.59], [1.83, 1.89, 1.95]), 2.4, { eyes: M.metal });
      // a plain round patch at the ankle
      patch(s, c, { t: 1.93, round: -88 }, 2.2, M.accent);
      groove(s, 2, { stripe: M.accent });
    },
  },
  slipons: {
    last: { toe: "round", sole: 2.1, spring: 0.5, top: SLIP, open: [0.48, 3.2] },
    make(s) {
      s.foot(false).upper(shoe());
      foxing(s, 1.9);
      s.paint();
      canvas(s);
      // elastic at each side of the tongue
      s.panel((u, q) => u > 0.3 && u < 0.47 && Math.abs(q) > 0.05 && Math.abs(q) < 0.8 - (u - 0.3) * 2.4, { mat: M.ink, tone: SHADE, seam: LINE });
      s.seam([[0.46, 1], [0.52, 0.6], [0.56, 0.3], [0.57, 0]], { both: true });
      s.seam([[0.02, 0.24], [0.14, 0.24], [0.28, 0.2]], { both: true });
      groove(s, 1.9);
    },
  },
  skate: {
    last: { toe: "wide", sole: 2.2, spring: 0.4, full: 0.5, top: [[0, 9.8], [0.05, 9.4], [0.18, 7.8], [0.28, 8.4], [0.36, 12.4], [0.44, 11.4], [0.56, 9], [0.7, 7], [0.84, 6], [0.93, 5], [1, 3]], open: [0.45, 2.8] },
    make(s, c) {
      c.sock(1.8);
      s.foot(false, { mat: M.sock }).upper(shoe());
      foxing(s, 1.9, { mat: M.gum });
      s.paint();
      suede(s);
      s.panel(heelPiece(0.16), { seam: DEEP });
      s.seam([[0.56, 1], [0.6, 0.62], [0.7, 0.36], [0.74, 0]], { both: true });
      s.seam([[0.59, 1], [0.63, 0.66], [0.72, 0.4], [0.765, 0]], { both: true, thread: M.jewel });
      s.seam([[0.24, 0.98], [0.34, 0.6], [0.48, 0.5], [0.58, 0.42]], { both: true, thread: M.jewel });
      if (s.fine) s.panel((u, q) => u < 0.3 && Math.abs(q) < 0.14, { mat: M.accent, tone: BASE });
      s.laces([[0.44, 0], [0.525, 0], [0.61, 0]], 2.9, { w: 1.3 });
      groove(s, 1.9);
    },
  },
  runners: {
    last: { toe: "almond", sole: 3.4, rise: 1.4, spring: 2.2, full: 0.4, top: [[0, 10.4], [0.03, 10], [0.16, 7], [0.28, 7.8], [0.36, 11.2], [0.44, 10.2], [0.56, 8.2], [0.7, 6.2], [0.84, 5.2], [0.93, 4.2], [1, 2.4]], open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.92);
      s.foot(false, { mat: M.sock }).upper(shoe());
      s.sole(WHITE, { out: 0.9, high: (u) => 1.1 + 1.6 * clamp((0.24 - u) / 0.24, 0, 1), under: (u) => 2 * Math.max(0, (u - 0.72) / 0.28) ** 2 + 1.1 * clamp((0.1 - u) / 0.1, 0, 1) ** 2 });
      s.paint();
      // knit, a firm heel, and two fused lines sweeping back from the laces
      if (s.fine) s.grainOf((x, y) => (((x + 2 * y) % 5) + 5) % 5 === 0 ? -34 : 0);
      s.panel(heelPiece(0.12, 0.14), { mat: M.accent, seam: DEEP });
      for (const [a, b] of [[0.62, 0.4], [0.55, 0.3]]) for (const f of [1, -1]) sweep(s, [[a, f * 0.18], [a - 0.06, f * 0.55], [b, f * 0.96]], M.accent, 1.5);
      s.panel(cap(0.9, 0.05), { tone: SHADE });
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.3);
      groove(s, 0.4);
      // the hard rubber under the heel and the toe
      s.panel((u, h) => h < 1.7 + 2 * Math.max(0, (u - 0.72) / 0.28) ** 2 && (u < 0.34 || u > 0.55), { part: "sole", mat: M.ink, tone: SHADE });
    },
  },
  chunky: {
    last: { toe: "wide", sole: 5.4, rise: 1, spring: 1.6, full: 0.7, top: [[0, 10.4], [0.05, 10], [0.18, 7.8], [0.28, 8.6], [0.36, 12.4], [0.44, 11.4], [0.56, 9], [0.7, 7.2], [0.84, 6.2], [0.93, 5], [1, 3]], open: [0.45, 2.8] },
    make(s, c) {
      c.sock(1.8);
      s.foot(false, { mat: M.sock }).upper(shoe(0.2));
      s.sole(WHITE, { out: 1.5, high: (u) => 0.9 + 0.7 * Math.sin(u * 11), under: (u) => 1.5 * Math.max(0, (u - 0.74) / 0.26) ** 2 + 0.9 * clamp((0.08 - u) / 0.08, 0, 1) ** 2 });
      s.paint();
      // panels on panels
      s.panel(heelPiece(0.18, 0.12), { mat: M.accent, seam: DEEP });
      s.panel((u, q) => u > 0.3 && u < 0.62 && Math.abs(q) > 0.46 + 0.14 * Math.sin((u - 0.3) * 9), { mat: M.jewel, seam: DEEP });
      s.panel(cap(0.8, 0.02), { tone: BASE, seam: DEEP });
      s.seam([[0.3, 0.2], [0.44, 0.28], [0.58, 0.32], [0.68, 0.2], [0.71, 0]], { both: true });
      s.laces([[0.44, 0], [0.525, 0], [0.61, 0]], 2.7, { w: 1.2 });
      if (s.fine) {
        s.panel((u, h) => Math.abs(h - s.bed(u) + 1.6 + 0.8 * Math.sin(u * 14)) < 0.36, { part: "sole", tone: DEEP });
        s.panel((_u, h) => h < 1.5, { part: "sole", mat: M.accent, tone: SHADE });
        treads(s, 9, 1.4);
      }
    },
  },
  basketball: {
    last: { toe: "round", sole: 3.4, spring: 1.2, full: 0.8, top: HARD },
    make(s) {
      s.shaft(1.77, [2.3, 2.3]).upper(shoe(0.2));
      foxing(s, 1.6, { out: 1 });
      s.paint();
      s.panel(cap(0.79, 0.03), { mat: M.jewel, seam: DEEP });
      s.panel(heelPiece(0.2, 0.1), { mat: M.accent, seam: DEEP });
      s.panel((u, q) => u > 0.34 && u < 0.68 && Math.abs(q) > 0.62, { mat: M.accent, seam: DEEP });
      // the padded collar and the strap over the laces
      s.seam([{ t: 1.84, round: -34 }, { t: 1.86, round: -90 }, { t: 1.83, round: -150 }]);
      s.seam([{ t: 1.84, round: 34 }, { t: 1.86, round: 90 }, { t: 1.83, round: 150 }]);
      s.seam([{ t: 1.79, round: 40 }, { t: 1.97, round: 38 }]);
      s.seam([{ t: 1.79, round: -40 }, { t: 1.97, round: -38 }]);
      s.laces(upTo([0.5, 0.59], [1.87, 1.94]), 2.6, { w: 1.3 });
      belt(s, 1.815, 2.5, M.accent);
      if (s.fine) for (let i = 0; i < 5; i++) for (const f of [1, -1]) s.stud([0.71 + (i % 3) * 0.025, f * (0.06 + (i % 2) * 0.16)], M.ink, 0.35);
      groove(s, 1.6, { below: 1.4 });
      s.panel((u, h) => h < 1.2, { part: "sole", mat: M.accent, tone: SHADE });
    },
  },

  // shoes to slip on
  loafers: {
    last: { toe: "almond", sole: 1.2, rise: 0.9, spring: 0.7, top: SLIP, open: [0.47, 3.3] },
    make(s, c) {
      c.sock(c.man ? 1.86 : 1.99, c.man ? M.sock : M.skin);
      s.foot(false, { mat: c.man ? M.sock : M.skin }).upper(shoe(0.8));
      leatherSole(s);
      s.paint();
      apron(s, 0.62);
      saddle(s, 0.5, 0.6, true);
    },
  },
  tassels: {
    last: { toe: "almond", sole: 1.2, rise: 0.9, spring: 0.7, top: SLIP, open: [0.47, 3.3] },
    make(s, c) {
      c.sock(1.86);
      s.foot(false, { mat: M.sock }).upper(shoe(0.8));
      leatherSole(s);
      s.paint();
      apron(s, 0.62);
      // a cord round the opening, and two tassels on the front
      s.seam([[0.04, 0.12], [0.2, 0.14], [0.36, 0.14], [0.47, 0.12]], { both: true, tone: SHADE });
      const p = s.spotAt([0.52, 0]);
      if (p && s.fine) for (const f of [-1, 1]) {
        const { g } = c;
        const [x, y] = [p[0] + f * 1.5, p[1] + 2.6];
        g.paint(g.mask([[x - 0.7, p[1]], [x + 0.7, p[1]], [x + 1.4 + f * 0.4, y + 1.6], [x - 1.4 + f * 0.4, y + 1.6]]).and(s.all), M.shoe, { lineTone: LINE, line: g.lw > 1 });
        g.paint(g.mask([[x - 0.8, p[1] - 0.5], [x + 0.8, p[1] - 0.5], [x + 0.8, p[1] + 0.7], [x - 0.8, p[1] + 0.7]]).and(s.all), M.shoe, { line: false, tone: LIGHT });
      }
    },
  },
  platformloafers: {
    last: { toe: "square", sole: 4, rise: 1.6, spring: 0.8, top: SLIP, open: [0.47, 3.3] },
    make(s, c) {
      c.sock(1.7);
      s.foot(false, { mat: M.sock }).upper(shoe(0.9));
      s.sole(DARK, { out: 0.9, high: () => 0.4, under: (u) => (u > 0.32 && u < 0.46 ? 1.5 : 0) + (u > 0.8 ? 0.8 * ((u - 0.8) / 0.2) ** 2 : 0) });
      s.paint();
      treads(s, 13, 1.6, LINE);
      apron(s, 0.62);
      saddle(s, 0.5, 0.6, true);
    },
  },
  boat: {
    last: { toe: "round", sole: 1.7, spring: 0.6, top: SMART, open: [0.46, 3] },
    make(s) {
      s.foot(false).upper(shoe(0.35));
      foxing(s, 0.7);
      s.paint();
      // the raised seam round the top, a cord threaded round the sides, and laces to match
      apron(s, 0.64);
      for (const f of [1, -1]) sweep(s, [[0.04, f * 0.4], [0.18, f * 0.44], [0.3, f * 0.42], [0.42, f * 0.34]], M.straw, 0.7);
      s.laces([[0.48, 0], [0.56, 0]], 2.6, { cord: M.straw, w: 0.7, bow: true });
      groove(s, 0.7);
    },
  },
  espadrilles: {
    last: { toe: "round", sole: 2.5, spring: 0.4, top: SLIP, open: [0.5, 3.3] },
    make(s) {
      s.foot(false).upper(shoe());
      s.sole({ mat: M.straw }, { out: 0.7, high: () => 0.5 });
      s.paint();
      canvas(s);
      jute(s);
      s.seam([[0.5, 0.3], [0.56, 0.6], [0.6, 1]], { both: true });
      s.seam([[0.56, 0], [0.7, 0], [0.86, 0]], { tone: SHADE });
    },
  },
  clogs: {
    last: { toe: "wide", sole: 3.2, rise: 2.2, spring: 1.2, full: 0.5, top: [[0, 8], [0.36, 8], [0.42, 10.2], [0.54, 9], [0.7, 7.4], [0.84, 6.4], [0.93, 5.2], [1, 3]], from: 0.36 },
    make(s) {
      s.foot(false).upper(shoe(0.4)).insole({ mat: M.wood, tone: BASE }, 0.7);
      s.sole({ mat: M.wood }, { out: 0.7, high: () => 0.4, under: (u) => (u > 0.3 && u < 0.52 ? 1.6 * Math.sin(((u - 0.3) / 0.22) * Math.PI) : 0) + (u > 0.72 ? 1.6 * ((u - 0.72) / 0.28) ** 2 : 0) });
      s.paint();
      if (s.fine) s.grainOf((_x, y, _u, h) => (Math.floor(h * 1.4 + y * 0.12) % 3 === 0 ? -26 : 0), "sole");
      s.seam([[0.4, 0], [0.4, 0.5], [0.4, 0.96]], { both: true });
      for (const f of [1, -1]) for (let u = 0.38; u < 0.98; u += 0.065) s.stud([u, f * 0.93], M.metal, 0.5);
    },
  },
  slippers: {
    last: { toe: "wide", sole: 1.4, spring: 0.3, full: 0.7, top: SLIP, open: [0.46, 3.6] },
    make(s, c) {
      s.foot(false).upper(shoe(), { mat: M.fur, tone: SHADE });
      s.sole({ mat: M.gum }, { out: 0.5, high: () => 0.3 });
      s.paint();
      suede(s);
      apron(s, 0.64);
      // the fleece turned out round the opening
      const { g } = c;
      const rim = s.where((u, q) => u < 0.58 && Math.abs(q) < 0.46);
      rim.each((_x, _y, i) => { g.mat[i] = M.fur; if (g.tone[i] === LINE) return; g.tone[i] = BASE; g.tex[i] = 0; });
      if (s.fine) rim.each((x, y, i) => { if (g.tone[i] !== LINE && hash(x >> 1, y >> 1) < 0.3) g.tex[i] = -60; });
      g.rim(rim, 1).each((x, y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = DEEP; g.tex[i] = 0; } void x; void y; });
    },
  },
  mules: {
    last: { toe: "point", sole: 0.9, rise: 4.2, spring: 0.6, top: [[0, 5], [0.44, 5], [0.5, 7.4], [0.62, 6.4], [0.74, 5.2], [0.86, 4.1], [0.95, 3], [1, 1.6]], from: 0.46 },
    make(s) {
      s.foot(false).upper(shoe(0.6)).insole({ mat: M.leather, tone: SHADE }, 0.15);
      arched(s, 0.9, { mat: M.leather, tone: SHADE });
      s.heel(shoe(0.4), { top: [2.6, 2.6], tip: [1.7, 1.9], curve: 1.3 });
      s.paint();
      s.seam([[0.49, 0], [0.49, 0.5], [0.49, 0.96]], { both: true, tone: SHADE });
      if (s.fine) s.buckle(s.spotAt([0.58, 0]) ?? [-99, -99], 1.5);
    },
  },

  // smart shoes
  dress: {
    last: { toe: "almond", sole: 1.2, rise: 0.9, spring: 0.8, top: SMART, open: [0.43, 2.7] },
    make(s, c) {
      c.sock(1.84, M.ink);
      s.foot(false, { mat: M.ink }).upper(shoe(1));
      leatherSole(s);
      s.paint();
      s.seam([[0.8, 0], [0.805, 0.5], [0.82, 0.98]], { both: true });
      s.seam([[0.815, 0], [0.82, 0.5], [0.835, 0.98]], { both: true, tone: SHADE });
      s.seam([[0.62, 0], [0.61, 0.22], [0.54, 0.5], [0.46, 0.98]], { both: true });
      s.seam([[0.14, 0.1], [0.19, 0.5], [0.24, 0.98]], { both: true });
      s.laces([[0.43, 0], [0.495, 0], [0.56, 0]], 1.8, { cord: M.ink, w: 0.7 });
    },
  },
  brogues: {
    last: { toe: "almond", sole: 1.5, rise: 0.9, spring: 0.8, top: SMART, open: [0.43, 2.7] },
    make(s, c) {
      c.sock(1.84, c.man ? M.accent : M.sock);
      s.foot(false, { mat: c.man ? M.accent : M.sock }).upper(shoe(0.8));
      leatherSole(s);
      s.paint();
      // the winged toe cap, and holes along every edge
      const edge: (readonly [number, number])[] = [[0.71, 0], [0.78, 0.2], [0.845, 0.42], [0.83, 0.62], [0.74, 0.82], [0.62, 0.97]];
      s.panel(wing, { seam: DEEP });
      holes(s, edge.map(([u, q]): Spot => [u + 0.025, q]), 13);
      holes(s, edge.map(([u, q]): Spot => [u + 0.025, -q]), 13);
      s.seam([[0.61, 0], [0.6, 0.24], [0.54, 0.5], [0.45, 0.66]], { both: true });
      s.panel(heelPiece(0.17, 0.08), { seam: DEEP });
      for (const f of [1, -1]) {
        holes(s, [[0.19, f * 0.2], [0.205, f * 0.5], [0.25, f * 0.9]], 6);
        for (const [u, q] of [[0.86, 0], [0.885, 0.1], [0.885, -0.1], [0.91, 0]] as const) s.stud([u, q * f], M.shoe, 0.3);
      }
      const rose = [[0.87, 0], [0.89, 0.12], [0.89, -0.12], [0.91, 0.05], [0.91, -0.05], [0.85, 0.1], [0.85, -0.1]] as const;
      for (const r of rose) { const p = s.spotAt(r); if (p && c.g.S > 1.5) s.dot(p, 0.3, M.shoe, DEEP); }
      s.laces([[0.43, 0], [0.495, 0], [0.56, 0]], 1.8, { cord: M.ink, w: 0.7 });
    },
  },
  monks: {
    last: { toe: "almond", sole: 1.2, rise: 0.9, spring: 0.8, top: SMART, open: [0.42, 2.8] },
    make(s, c) {
      c.sock(1.84, M.ink);
      s.foot(false, { mat: M.ink }).upper(shoe(1));
      leatherSole(s);
      s.paint();
      s.seam([[0.8, 0], [0.805, 0.5], [0.82, 0.98]], { both: true });
      s.seam([[0.62, -0.4], [0.62, 0], [0.6, 0.4], [0.5, 0.98]]);
      s.seam([[0.62, 0.4], [0.62, 0], [0.6, -0.4], [0.5, -0.98]]);
      // two straps across the top, buckled on the outside
      for (const u of [0.46, 0.545]) {
        const m = s.trace([[u - 0.02, 0.5], [u, 0.2], [u, 0], [u, -0.2], [u - 0.02, -0.5]], 1.9, 0.3).and(s.all);
        c.g.paint(m, M.shoe, { lineTone: c.g.S > 1.5 ? LINE : DEEP });
        const p = s.spotAt([u - 0.01, -0.36]) ?? s.spotAt([u - 0.01, 0.36]);
        if (p) s.buckle(p, 1.25);
      }
    },
  },

  // flat shoes
  flats: {
    last: { toe: "round", sole: 0.9, spring: 0.4, top: COURT, open: [0.71, 4.1] },
    make(s) {
      s.foot(false).upper(shoe(0.45), { mat: M.pale, tone: SHADE });
      thinSole(s);
      s.paint();
      trim(s);
      s.bow([0.79, 0], M.shoe, 0.8);
    },
  },
  pointflats: {
    last: { toe: "point", sole: 0.9, rise: 0.5, spring: 0.5, long: 1.05, top: COURT, open: [0.7, 3.9] },
    make(s) {
      s.foot(false).upper(shoe(0.7), { mat: M.pale, tone: SHADE });
      thinSole(s);
      s.paint();
      trim(s);
      if (s.fine) s.buckle(s.spotAt([0.76, 0]) ?? [-99, -99], 1.3);
    },
  },
  maryjanes: {
    last: { toe: "round", sole: 1.3, rise: 1.4, spring: 0.5, top: COURT, open: [0.66, 4] },
    make(s, c) {
      c.sock(1.8);
      s.foot(false, { mat: M.sock }).upper(shoe(1), { mat: M.pale, tone: SHADE });
      s.sole(DARK, { out: 0.35, high: () => 0.2, under: (u) => (u > 0.32 && u < 0.5 ? 1 : 0) });
      const st = s.strap(strapLook(M.shoe, 0.6), (q) => 0.5 - 0.05 * q * q, { from: -0.98, to: 0.98, wide: 1.2, off: 0.6 });
      s.paint();
      s.under(st);
      trim(s);
      buckleOn(s, st);
    },
  },

  // heels
  heels: {
    last: { toe: "almond", sole: 0.8, rise: 9.2, spring: 0.5, top: COURT, open: [0.7, 3.8] },
    make(s) {
      s.foot(false).upper(shoe(0.9), { mat: M.pale, tone: SHADE });
      arched(s, 0.8);
      stiletto(s);
      s.paint();
      trim(s);
    },
  },
  kittenheels: {
    last: { toe: "point", sole: 0.8, rise: 4.4, spring: 0.5, long: 1.03, top: COURT, open: [0.7, 3.8] },
    make(s) {
      s.foot(false).upper(shoe(0.8), { mat: M.pale, tone: SHADE });
      arched(s, 0.8);
      s.heel(shoe(0.5), { top: [2.5, 2.4], tip: [0.95, 0.95], curve: 2, shift: 1 });
      s.paint();
      trim(s);
      s.bow([0.79, 0], M.shoe, 0.8);
    },
  },
  slingbacks: {
    last: { toe: "point", sole: 0.8, rise: 6.6, spring: 0.5, long: 1.03, top: [[0, 3], [0.4, 3.2], [0.5, 3.8], [0.64, 4.6], [0.74, 4.8], [0.86, 4], [0.95, 3], [1, 1.6]], open: [0.7, 3.8], from: 0.36 },
    make(s) {
      s.foot(false).upper(shoe(0.8), { mat: M.pale, tone: SHADE });
      arched(s, 0.8);
      s.heel(shoe(0.5), { top: [2.6, 2.5], tip: [1, 1], curve: 2, shift: 1 });
      const back = [1, -1].map((f) => s.ribbon(strapLook(), (u) => f * lerp(0.46, 0.8, clamp(u / 0.42, 0, 1)), { from: 0, to: 0.42, wide: 0.7 }));
      s.paint();
      back.forEach((b) => s.under(b));
      trim(s);
      s.panel(cap(0.84, 0.03), { mat: M.ink, tone: SHADE });
    },
  },
  strappyheels: {
    last: { ...FLAT, toe: "almond", sole: 0.8, rise: 9.4, spring: 0.5 },
    make(s) {
      onSole(s, { mat: M.leather }, { out: 0.15, high: () => 0.1, under: (u) => Math.max(0, s.bed(u) - 0.9) });
      stiletto(s);
      s.anklet(strapLook(), 4.4, 1.5);
      const toe = s.strap(strapLook(), (q) => 0.685 - 0.03 * q * q, { wide: 1, off: 0.7 });
      const heel = [1, -1].map((f) => s.ribbon(strapLook(), heelLine(f, 0.3), { from: 0, to: 0.26, wide: 0.6 }));
      s.paint();
      [toe, ...heel].forEach((b) => s.under(b));
      ankleBuckle(s, 4.4);
    },
  },
  blockheels: {
    last: { ...FLAT, toe: "square", sole: 1, rise: 7, spring: 0.5 },
    make(s) {
      onSole(s, { mat: M.leather }, { out: 0.4, high: () => 0.1, under: (u) => Math.max(0, s.bed(u) - 1) });
      s.heel(shoe(0.4), { top: [3.4, 3.3], tip: [3, 3], shift: 0.3 });
      s.anklet(strapLook(), 4, 2);
      const a = s.strap(strapLook(), (q) => 0.67 - 0.03 * q * q, { wide: 2, off: 0.7 });
      const b = [1, -1].map((f) => s.ribbon(strapLook(), heelLine(f, 0.26), { from: 0, to: 0.26, wide: 1.1 }));
      s.paint();
      [a, ...b].forEach((x) => s.under(x));
      ankleBuckle(s, 4);
    },
  },
  tbars: {
    last: { toe: "round", sole: 1, rise: 6, spring: 0.5, top: COURT, open: [0.68, 4] },
    make(s) {
      s.foot(false).upper(shoe(0.9), { mat: M.pale, tone: SHADE });
      arched(s, 1);
      s.heel(shoe(0.6), { top: [2.9, 2.8], tip: [1.8, 1.8], curve: 2, shift: 0.8 });
      const up = s.ribbon(strapLook(M.shoe, 0.6), () => 0, { from: 0.46, to: 0.72, wide: 0.7 });
      const over = s.strap(strapLook(M.shoe, 0.6), (q) => 0.46 - 0.08 * q * q, { from: -0.98, to: 0.98, wide: 0.9, off: 0.6 });
      s.paint();
      s.under(up).under(over);
      trim(s);
      buckleOn(s, over);
    },
  },
  platforms: {
    last: { toe: "round", sole: 4.6, rise: 8.4, spring: 0.7, top: COURT, open: [0.67, 3.8] },
    make(s) {
      s.foot(false).upper(shoe(1), { mat: M.pale, tone: SHADE });
      s.sole(shoe(0.6), { out: 0.35, high: () => 0.1, under: (u) => Math.max(0.7 * Math.max(0, (u - 0.8) / 0.2) ** 2, s.bed(u) - 4.6 * clamp((u - 0.2) / 0.42, 0.22, 1)) });
      s.heel(shoe(0.6), { top: [3.1, 3], tip: [2.3, 2.3], curve: 1.6, shift: 0.5 });
      const st = s.strap(strapLook(M.shoe, 0.6), (q) => 0.46 - 0.1 * q * q, { from: -0.98, to: 0.98, wide: 1, off: 0.6 });
      s.paint();
      s.under(st);
      trim(s);
      buckleOn(s, st);
    },
  },
  wedges: {
    last: { ...FLAT, toe: "round", sole: 2.6, rise: 7, spring: 0.6 },
    make(s) {
      onSole(s, { mat: M.wood }, { out: 0.5, under: (u) => 0.6 * Math.max(0, (u - 0.8) / 0.2) ** 2 });
      const a = s.strap(strapLook(), (q) => 0.58 - 0.05 * q * q, { wide: 1.3 });
      const b = s.strap(strapLook(), (q) => 0.69 - 0.03 * q * q, { wide: 1.2, off: 0.7 });
      const c = [1, -1].map((f) => s.ribbon(strapLook(), heelLine(f, 0.3), { from: 0, to: 0.28, wide: 0.9 }));
      s.anklet(strapLook(), 4, 1.7);
      s.paint();
      [a, b, ...c].forEach((x) => s.under(x));
      ankleBuckle(s, 4);
      // layers of wood
      if (s.fine) s.panel((_u, h) => (((h + 0.4) % 2) + 2) % 2 < 0.45, { part: "sole", tone: SHADE });
    },
  },
  jutewedges: {
    last: { toe: "round", sole: 2.8, rise: 7.4, spring: 0.6, top: [[0, 8], [0.05, 7.4], [0.2, 4.6], [0.3, 3], [0.4, 3], [0.52, 6.6], [0.62, 6.4], [0.74, 5.4], [0.86, 4.6], [0.95, 3.4], [1, 2]], open: [0.56, 3.8] },
    make(s) {
      s.foot(false).upper(shoe());
      s.sole({ mat: M.straw }, { out: 0.6, high: () => 0.3, under: (u) => 0.6 * Math.max(0, (u - 0.8) / 0.2) ** 2 });
      // ribbons tied round the ankle
      s.anklet(strapLook(M.shoe, 0), 4.4, 1.5);
      s.anklet(strapLook(M.shoe, 0), 8.2, 1.5);
      s.paint();
      canvas(s);
      jute(s);
    },
  },

  // sandals
  sandals: {
    last: { ...FLAT, toe: "round", sole: 1.6, spring: 0.3 },
    make(s, c) {
      onSole(s, { mat: M.leather });
      const a = s.strap(strapLook(), (q) => 0.69 - 0.04 * q * q, { wide: c.man ? 1.7 : 1.2, off: 0.7 });
      const b = s.strap(strapLook(), (q) => 0.54 - 0.06 * q * q, { wide: c.man ? 1.7 : 1.1 });
      const d = [1, -1].map((f) => s.ribbon(strapLook(), heelLine(f, 0.36), { from: 0, to: 0.3, wide: 1.2 }));
      s.anklet(strapLook(), 2.6, c.man ? 2.2 : 1.7);
      s.paint();
      [a, b, ...d].forEach((x) => s.under(x));
      ankleBuckle(s, 2.6);
      footbed(s);
    },
  },
  slides: {
    last: { ...FLAT, toe: "wide", sole: 2.4, spring: 0.5 },
    make(s) {
      onSole(s, { mat: M.shoe }, { out: 0.8, high: () => 0.5 });
      const a = s.strap({ mat: M.shoe, shine: 0.2 }, (q) => 0.58 - 0.02 * q * q, { wide: 4.4, off: 0.9 });
      s.paint();
      s.under(a);
      if (s.fine) stripe(s, a, 0.26, M.accent);
      footbed(s);
    },
  },
  flipflops: {
    last: { ...FLAT, toe: "round", sole: 1.7, spring: 0.4 },
    make(s) {
      onSole(s, { mat: M.accent }, { out: 0.6 });
      const side = [1, -1].map((f) => s.ribbon(strapLook(), (u) => f * lerp(-0.02, 0.86, ((0.8 - u) / 0.34) ** 1.3), { from: 0.46, to: 0.8, wide: 0.85 }));
      s.paint();
      side.forEach((x) => s.under(x));
      footbed(s);
    },
  },
  corksandals: {
    last: { ...FLAT, toe: "wide", sole: 2.2, spring: 0.3 },
    make(s) {
      onSole(s, { mat: M.gum }, { out: 0.8, high: () => 0.5 });
      const a = s.strap(strapLook(M.shoe, 0.2), (q) => 0.68 - 0.02 * q * q, { wide: 1.9, off: 0.7 });
      const b = s.strap(strapLook(M.shoe, 0.2), (q) => 0.5 - 0.02 * q * q, { wide: 1.9, off: 0.7 });
      s.paint();
      s.under(a).under(b);
      for (const x of [a, b]) buckleOn(s, x, 1.1);
      // specks of cork, and the dark sole under it
      if (s.fine) s.grainOf((x, y) => (hash(x >> 1, y >> 1) < 0.2 ? -70 : 0), "sole");
      s.panel((_u, h) => h < 0.9, { part: "sole", mat: M.ink, tone: SHADE });
    },
  },
  gladiators: {
    last: { ...FLAT, toe: "round", sole: 1.2, spring: 0.3 },
    make(s) {
      onSole(s, { mat: M.leather }, { out: 0.5 });
      const list = [0.7, 0.59, 0.48].map((u) => s.strap(strapLook(), (q) => u - 0.03 * q * q, { wide: 0.95 }));
      s.ribbon(strapLook(), () => 0, { from: 0.4, to: 0.7, wide: 0.8, off: 0.7 });
      s.ribbon(strapLook(), heelLine(1, 0.4), { from: 0, to: 0.3, wide: 1.4 });
      s.ribbon(strapLook(), heelLine(-1, 0.4), { from: 0, to: 0.3, wide: 1.4 });
      for (const up of [2.4, 6.4, 10.4]) s.anklet(strapLook(), up, 1.6);
      s.paint();
      list.forEach((x) => s.under(x));
      for (const u of [0.7, 0.59, 0.48]) s.stud([u, 0], M.metal, 0.6);
      ankleBuckle(s, 6.4);
      footbed(s);
    },
  },
  tallgladiators: {
    last: { ...FLAT, toe: "round", sole: 1.2, spring: 0.3 },
    make(s, c) {
      onSole(s, { mat: M.leather }, { out: 0.5 });
      const list = [0.7, 0.55].map((u) => s.strap(strapLook(), (q) => u - 0.03 * q * q, { wide: 0.95 }));
      s.ribbon(strapLook(), () => 0, { from: 0.4, to: 0.7, wide: 0.8, off: 0.7 });
      s.ribbon(strapLook(), heelLine(1, 0.4), { from: 0, to: 0.3, wide: 1.4 });
      s.ribbon(strapLook(), heelLine(-1, 0.4), { from: 0, to: 0.3, wide: 1.4 });
      s.anklet(strapLook(), 2.4, 1.6);
      s.paint();
      list.forEach((x) => s.under(x));
      // straps up the shin, crossed over in front
      const ts = [1.93, 1.8, 1.67, 1.54, 1.41, 1.28];
      for (let i = 0; i < ts.length - 1; i++) for (const f of [1, -1]) thong(s, c, ts[i], ts[i + 1], f);
      ring(s, c, 1.24, 2.2);
      ring(s, c, 1.94, 1.6);
      footbed(s);
    },
  },
  sportsandals: {
    last: { ...FLAT, toe: "wide", sole: 2.6, spring: 1 },
    make(s) {
      onSole(s, { mat: M.ink, tone: BASE }, { out: 0.9, high: () => 0.6 });
      const a = s.strap(strapLook(M.shoe, 0), (q) => 0.69 - 0.02 * q * q, { wide: 1.8, off: 0.7 });
      const b = s.strap(strapLook(M.shoe, 0), (q) => 0.5 - 0.04 * q * q, { wide: 1.7 });
      const d = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0), (u) => f * lerp(0.4, 0.8, u / 0.3), { from: 0, to: 0.5, wide: 1.4 }));
      s.anklet(strapLook(M.shoe, 0), 2.4, 2.4);
      s.paint();
      [a, b, ...d].forEach((x) => s.under(x));
      stripe(s, a, 0.3, M.accent);
      stripe(s, b, 0.3, M.accent);
      treads(s, 12, 1.2, LINE);
      footbed(s);
    },
  },
  wooden: {
    last: { ...FLAT, toe: "square", sole: 5, spring: 0 },
    make(s) {
      onSole(s, { mat: M.wood }, { out: 0.5, under: (u) => ((u > 0.18 && u < 0.34) || (u > 0.58 && u < 0.74) ? 0 : 2.8), steps: 90 });
      const side = [1, -1].map((f) => s.ribbon({ mat: M.shoe }, (u) => f * lerp(-0.02, 0.84, ((0.8 - u) / 0.38) ** 1.3), { from: 0.42, to: 0.8, wide: 1.2, off: 0.7 }));
      s.paint();
      side.forEach((x) => s.under(x));
      if (s.fine) s.grainOf((_x, y, u) => (Math.floor(y + Math.sin(u * 9) * 1.4) % 3 === 0 ? -30 : 0), "sole");
    },
  },

  // boots to the ankle
  ankleboots: {
    last: { toe: "almond", sole: 1.1, rise: 5.4, spring: 0.6, top: BOOT },
    make(s) {
      s.shaft(1.76, [1, 1.1]).upper(shoe(0.7));
      arched(s, 1.1);
      s.heel({ mat: M.wood, tone: SHADE }, { top: [3.2, 3.1], tip: [2.7, 2.6], shift: 0.5 });
      s.paint();
      // a zip up the inside, and the seam round the heel
      zip(s, 1.78, 1.96, s.R.legs.indexOf(s.leg) ? 60 : -60);
      s.seam([[0.1, 0.5], [0.2, 0.72], [0.3, 0.98]], { both: true });
      stacked(s);
    },
  },
  chelsea: {
    last: { toe: "almond", sole: 1.3, rise: 1, spring: 0.7, top: BOOT },
    make(s) {
      s.shaft(1.77, [1.2, 1.3]).upper(shoe(0.8));
      leatherSole(s, 1.3);
      s.paint();
      gore(s, 1.775, 1.965);
      tab(s, 1.77);
      s.seam([[0.34, 0.5], [0.42, 0.7], [0.44, 0.98]], { both: true });
    },
  },
  desert: {
    last: { toe: "round", sole: 1.7, rise: 0.5, spring: 0.5, full: 0.3, top: BOOT },
    make(s) {
      s.shaft(1.85, [1.4, 1.4]).upper(shoe());
      s.sole({ mat: M.gum }, { out: 0.7, high: () => 0.5 });
      s.paint();
      suede(s);
      // open fronts over the tongue, two pairs of eyelets, and a stitched seam
      s.seam([[0.62, 0.02], [0.61, 0.24], [0.55, 0.42], [0.45, 0.6], [0.4, 0.98]], { both: true, thread: M.straw });
      s.seam([{ t: 1.86, round: 150 }, { t: 1.98, round: 150 }], { thread: M.straw });
      s.laces(upTo([0.44, 0.53], [1.95]), 2.7, { cord: M.pale, bow: false, w: 1.1 });
      if (s.fine) s.grainOf((x, y) => (hash(x >> 1, y) < 0.16 ? -50 : 0), "sole");
      welt(s, M.straw);
    },
  },
  boots: {
    last: { toe: "round", sole: 1.7, rise: 1.2, spring: 0.7, top: BOOT },
    make(s) {
      s.shaft(1.74, [1.3, 1.4]).upper(shoe(0.6));
      leatherSole(s, 1.6);
      s.paint();
      s.panel(cap(0.8, 0.03), { seam: DEEP });
      bootSeams(s, 1.74, { counter: 0.18 });
      s.seam([{ t: 1.75, round: 42 }, { t: 1.97, round: 38 }]);
      s.seam([{ t: 1.75, round: -42 }, { t: 1.97, round: -38 }]);
      s.laces(upTo([0.5, 0.57], [1.77, 1.83, 1.89, 1.95]), 2.2, { cord: M.ink, eyes: M.metal });
      tab(s, 1.74);
      welt(s, M.straw);
    },
  },
  workboots: {
    last: { toe: "wide", sole: 2.4, rise: 0.8, spring: 0.7, full: 0.4, top: HARD },
    make(s, c) {
      s.shaft(1.74, [1.7, 1.7]).upper(shoe(0.2));
      s.sole({ mat: M.gum }, { out: 0.9, high: () => 0.5 });
      s.paint();
      suede(s);
      s.panel((_u, h) => h < 1.5, { part: "sole", mat: M.ink, tone: SHADE });
      treads(s, 13, 1.4, LINE);
      s.panel(cap(0.78, 0.03), { seam: DEEP });
      bootSeams(s, 1.74, { counter: 0.2 });
      s.seam([{ t: 1.79, round: 46 }, { t: 1.97, round: 42 }], { thread: M.straw });
      s.seam([{ t: 1.79, round: -46 }, { t: 1.97, round: -42 }], { thread: M.straw });
      cuff(s, c, 1.725, 0.07, M.ink, { ease: 2.1, tone: BASE });
      s.laces(upTo([0.5, 0.57], [1.83, 1.89, 1.95]), 2.5, { cord: M.pale, eyes: M.metal, w: 1.3 });
      welt(s, M.straw);
    },
  },
  moctoes: {
    last: { toe: "wide", sole: 2.6, spring: 0.6, full: 0.3, top: HARD },
    make(s) {
      s.shaft(1.74, [1.5, 1.5]).upper(shoe(0.4));
      s.sole(WHITE, { out: 0.7, high: () => 0.4 });
      s.paint();
      // the raised seam round the toe, sewn in pale thread, and a flat white wedge under it
      s.seam([[0.62, 0.34], [0.74, 0.42], [0.86, 0.4], [0.925, 0.2], [0.935, 0]], { both: true, w: 1.2 });
      s.seam([[0.62, 0.42], [0.74, 0.5], [0.87, 0.48], [0.945, 0.22], [0.955, 0]], { both: true, thread: M.straw });
      bootSeams(s, 1.74, { counter: 0.18 });
      s.seam([{ t: 1.75, round: 44 }, { t: 1.97, round: 40 }], { thread: M.straw });
      s.seam([{ t: 1.75, round: -44 }, { t: 1.97, round: -40 }], { thread: M.straw });
      s.laces(upTo([0.5, 0.57], [1.77, 1.83, 1.89, 1.95]), 2.4, { cord: M.straw, eyes: M.metal });
      welt(s, M.straw);
      s.panel((_u, h) => h < 0.9, { part: "sole", tone: SHADE });
    },
  },
  hiking: {
    last: { toe: "wide", sole: 3, rise: 0.6, spring: 1.3, full: 0.6, top: HARD },
    make(s, c) {
      s.shaft(1.74, [1.9, 1.8]).upper(shoe());
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.9, high: (u) => 0.6 + 1.6 * clamp((u - 0.84) / 0.1, 0, 1) });
      s.paint();
      suede(s);
      s.panel((_u, h) => h > 1.5 && h < 2.2, { part: "sole", mat: M.accent, tone: BASE });
      treads(s, 12, 1.5, LINE);
      s.panel(cap(0.83, 0.04), { mat: M.ink, tone: BASE, seam: LINE });
      s.panel(heelPiece(0.18, 0.1), { mat: M.leather, seam: DEEP });
      s.panel((u, q) => u > 0.3 && u < 0.72 && Math.abs(q) > 0.66, { mat: M.leather, seam: DEEP });
      s.seam([{ t: 1.8, round: 46 }, { t: 1.97, round: 42 }]);
      s.seam([{ t: 1.8, round: -46 }, { t: 1.97, round: -42 }]);
      cuff(s, c, 1.725, 0.075, M.leather, { ease: 2.4, tone: BASE });
      s.laces(upTo([0.5, 0.59], [1.82, 1.88, 1.94]), 2.5, { cord: M.accent, cross: true, eyes: M.metal });
    },
  },
  sheepskin: {
    last: { toe: "wide", sole: 1.8, spring: 0.4, full: 0.8, top: HARD },
    make(s, c) {
      s.shaft(1.66, [2.8, 2.4], { straight: 0.7 }).upper(shoe());
      s.sole({ mat: M.gum }, { out: 0.7, high: () => 0.4 });
      s.paint();
      suede(s);
      s.panel(heelPiece(0.17, 0.1), { seam: DEEP });
      s.seam([{ t: 1.72, round: -92 }, { t: 1.97, round: -92 }]);
      s.seam([[0.3, 0.98], [0.42, 0.6], [0.52, 0.3], [0.55, 0]], { both: true });
      cuff(s, c, 1.64, 0.065, M.fur, { ease: 3.2, fur: true });
    },
  },
  cowboy: {
    last: { toe: "point", sole: 1.2, rise: 3.4, spring: 1.1, long: 1.05, top: BOOT },
    make(s, c) {
      s.shaft(1.46, [1.6, 1.5], { straight: 0.6 }).upper(shoe(0.6));
      arched(s, 1.2, { mat: M.wood, tone: SHADE }, 0.5);
      s.heel({ mat: M.wood, tone: SHADE }, { top: [3.3, 3.2], tip: [2.4, 2.4], shift: 1 });
      s.paint();
      scallop(s, c, 1.46);
      // stitched curls up the shaft and on the toe
      for (const f of [1, -1]) {
        s.seam([{ t: 1.9, round: f * 6 }, { t: 1.82, round: f * 40 }, { t: 1.74, round: f * 46 }, { t: 1.66, round: f * 26 }, { t: 1.58, round: f * 8 }], { thread: M.straw });
        s.seam([{ t: 1.87, round: f * 4 }, { t: 1.8, round: f * 24 }, { t: 1.72, round: f * 26 }, { t: 1.65, round: f * 10 }], { thread: M.straw });
        s.seam([{ t: 1.5, round: f * 90 }, { t: 1.97, round: f * 90 }]);
      }
      s.seam([[0.66, 0], [0.72, 0.3], [0.8, 0.34], [0.86, 0.12], [0.8, 0]], { both: true, thread: M.straw });
      s.seam([[0.52, 0], [0.5, 0.4], [0.44, 0.98]], { both: true });
      stacked(s);
    },
  },

  // taller boots, over trousers
  combat: {
    last: { toe: "round", sole: 3.2, rise: 1, spring: 0.9, full: 0.4, top: HARD },
    over: true,
    make(s) {
      s.shaft(1.6, [1.4, 1.4]).upper(shoe(0.9));
      s.sole(DARK, { out: 0.9, high: () => 0.5, under: (u) => (u > 0.3 && u < 0.42 ? 1.4 : 0) + 0.9 * Math.max(0, (u - 0.76) / 0.24) ** 2, steps: 60 });
      s.paint();
      treads(s, 13, 1.7, LINE);
      welt(s, M.straw);
      bootSeams(s, 1.6, { counter: 0.18 });
      s.seam([{ t: 1.61, round: 42 }, { t: 1.97, round: 38 }]);
      s.seam([{ t: 1.61, round: -42 }, { t: 1.97, round: -38 }]);
      s.laces(upTo([0.5, 0.57], [1.63, 1.69, 1.75, 1.81, 1.87, 1.93]), 2.2, { cord: M.ink, eyes: M.metal });
      tab(s, 1.6);
    },
  },
  platformboots: {
    last: { toe: "round", sole: 6.4, rise: 2.4, spring: 0.8, full: 0.4, top: HARD },
    over: true,
    make(s) {
      s.shaft(1.5, [1.5, 1.5]).upper(shoe(1));
      s.sole({ mat: M.ink, tone: BASE }, { out: 1, high: () => 0.5, under: (u) => (u > 0.3 && u < 0.46 ? 3 * Math.sin(((u - 0.3) / 0.16) * Math.PI) ** 0.5 : 0) + 1.2 * Math.max(0, (u - 0.76) / 0.24) ** 2, steps: 70 });
      s.paint();
      if (s.fine) s.panel((_u, h) => (((h - 0.4) % 1.9) + 1.9) % 1.9 < 0.5, { part: "sole", tone: DEEP });
      for (const t of [1.57, 1.7, 1.83]) { belt(s, t, 2, M.ink); buckleShaft(s, t, -26); }
      s.seam([[0.62, 0], [0.6, 0.4], [0.5, 0.98]], { both: true });
    },
  },
  rain: {
    last: { toe: "round", sole: 1.8, rise: 0.9, spring: 0.5, full: 0.7, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.36, [2.2, 2.1], { straight: 0.75 }).upper(shoe(1));
      s.sole({ mat: M.sole }, { out: 0.6, high: () => 1, under: (u) => (u > 0.3 && u < 0.42 ? 0.9 : 0) });
      s.paint();
      // rubber: a rim at the top, a band at the ankle, and a strap at the side
      edgeBand(s, c, 1.36, 0.04);
      s.seam([{ t: 1.9, round: 88 }, { t: 1.905, round: 0 }, { t: 1.9, round: -88 }], { tone: SHADE });
      groove(s, 1, { stripe: M.accent });
      s.buckle(s.spotAt({ t: 1.42, round: -70 }) ?? [-99, -99], 1.3);
    },
  },
  snow: {
    last: { toe: "wide", sole: 3, rise: 0.6, spring: 0.8, full: 1, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.5, [2.8, 2.3], { straight: 0.5 }).upper(shoe());
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.8, high: (u) => 1.8 + 1.4 * clamp((u - 0.76) / 0.14, 0, 1) + 1.6 * clamp((0.2 - u) / 0.14, 0, 1) });
      s.paint();
      treads(s, 12, 1.4, LINE);
      // quilted nylon above a rubber foot
      if (s.fine) for (const t of [1.63, 1.73, 1.83, 1.92]) s.seam([{ t, round: 88 }, { t: t + 0.012, round: 0 }, { t, round: -88 }]);
      s.laces(upTo([0.46, 0.54], [1.66, 1.77, 1.88, 1.97]), 2.6, { cord: M.accent, cross: true, eyes: M.metal });
      cuff(s, c, 1.47, 0.1, M.fur, { ease: 3.6, fur: true });
    },
  },
  kneeboots: {
    last: { toe: "almond", sole: 1.2, rise: 1.6, spring: 0.6, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.17, [1.7, 1.2], { straight: 0.35 }).upper(shoe(0.8));
      leatherSole(s, 1.2);
      s.paint();
      riding(s, c, 1.17);
    },
  },
  heeledboots: {
    last: { toe: "point", sole: 0.9, rise: 7.8, spring: 0.5, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.16, [1, 0.8]).upper(shoe(0.9));
      arched(s, 0.9);
      s.heel(shoe(0.5), { top: [2.9, 2.8], tip: [1.5, 1.5], curve: 2, shift: 0.8 });
      s.paint();
      zip(s, 1.2, 1.94, s.R.legs.indexOf(s.leg) ? 64 : -64);
      ankleFolds(s, c);
    },
  },
  thighboots: {
    last: { toe: "almond", sole: 1, rise: 5.8, spring: 0.5, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(0.78, [1.1, 0.8]).upper(shoe(0.4));
      arched(s, 1);
      s.heel(shoe(0.4), { top: [3.1, 3], tip: [2.7, 2.7], shift: 0.4 });
      s.paint();
      suede(s);
      ankleFolds(s, c);
      s.seam([{ t: 0.98, round: 80 }, { t: 1.04, round: 0 }, { t: 0.98, round: -80 }], { tone: SHADE });
    },
  },
  wraps: {
    last: { toe: "round", sole: 1, spring: 0.7, full: 0.3, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.42, [1.2, 1.1]).upper({ mat: M.shoe });
      s.sole({ mat: M.leather, tone: SHADE }, { out: 0.35, high: () => 0.5 });
      s.paint();
      suede(s);
      // cloth wound round the shin, bound with cord
      wound(s, c, 1.42);
      s.seam([[0.62, 0.4], [0.76, 0.46], [0.88, 0.36], [0.93, 0]], { both: true });
    },
  },
  techboots: {
    last: { toe: "wide", sole: 3.6, rise: 0.8, spring: 1, full: 0.6, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.42, [2.2, 1.9], { straight: 0.3 }).upper(shoe(0.8));
      s.sole({ mat: M.ink, tone: BASE }, { out: 1.1, high: (u) => 0.8 + 1.4 * clamp((u - 0.82) / 0.1, 0, 1) + 1.2 * clamp((0.16 - u) / 0.1, 0, 1), under: (u) => (u > 0.34 && u < 0.46 ? 1.5 : 0) + 1.2 * Math.max(0, (u - 0.76) / 0.24) ** 2, steps: 60 });
      s.paint();
      // a plate over the shin, straps with clips, and a line of light in the sole
      const { g, leg } = c;
      s.panel((u, h) => h - s.bed(u) > -1.5 && h - s.bed(u) < -0.8, { part: "sole", mat: M.glow, tone: BASE });
      treads(s, 9, 1.3, LINE);
      const plate = [{ t: 1.47, round: 34 }, { t: 1.78, round: 28 }, { t: 1.86, round: 0 }, { t: 1.78, round: -28 }, { t: 1.47, round: -34 }].map((q) => on(leg, q.t, (q.round / 90) * 6));
      const m = g.mask(plate).and(s.all);
      g.paint(m, M.shoe, { lineTone: DEEP, tone: BASE });
      g.shade(g.away(m, 1.8, 0.6), M.shoe, SHADE);
      for (const t of [1.53, 1.69, 1.88]) { belt(s, t, 2.2, M.ink); buckleShaft(s, t, -30); }
      s.panel((u, q) => u > 0.5 && u < 0.74 && Math.abs(q) < 0.5, { seam: DEEP });
    },
  },
};

// --- pieces ---

/** A leather sole with a low stacked heel. */
function leatherSole(s: Last, thick = 1.1) {
  s.sole({ mat: M.wood, tone: SHADE, edge: DEEP }, { out: 0.45, high: () => 0.35, under: (u) => Math.max(0.7 * Math.max(0, (u - 0.76) / 0.24) ** 2, s.bed(u) - thick) });
  s.heel({ mat: M.wood, tone: DEEP }, { top: [4.1, 4.3], tip: [4, 4.2], shift: 0, back: 0 });
}
function thinSole(s: Last) {
  s.sole(DARK, { out: 0.2, high: () => 0.1 });
}
const stiletto = (s: Last) => s.heel(shoe(0.6), { top: [2.6, 2.5], tip: [0.62, 0.62], curve: 2.6, shift: 1.2 });

/** The binding round the opening of a low-cut shoe. */
function trim(s: Last) {
  if (!s.fine) return;
  const { g } = s;
  s.where((_u, q) => Math.abs(q) < 0.12).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = Math.min(LIGHT, g.tone[i] + 1); g.tex[i] = 0; } });
}
/** The lines of a stacked heel. */
function stacked(s: Last) {
  if (s.g.S > 1.5) s.panel((_u, h) => (((h + 0.3) % 1.5) + 1.5) % 1.5 < 0.5, { part: "heel", tone: DEEP });
}
/** The raised seam round the top of a moccasin. */
function apron(s: Last, from: number) {
  s.seam([[from - 0.2, 0.44], [from, 0.5], [0.74, 0.52], [0.85, 0.42], [0.905, 0.2], [0.91, 0]], { both: true });
  // the light along its edge
  if (!s.fine) return;
  const { g } = s;
  for (const f of [1, -1]) s.trace([[from - 0.1, f * 0.38], [0.74, f * 0.42], [0.83, f * 0.32], [0.88, f * 0.14]], 0.8).each((_x, _y, i) => { if (g.mat[i] === M.shoe && g.tone[i] === BASE) g.tex[i] = 40; });
}
/** The strap over the front of a loafer, with its slot. */
function saddle(s: Last, a: number, b: number, slot: boolean) {
  const { g } = s;
  s.panel((u, q) => u > a - 0.04 * q * q && u < b - 0.06 * q * q, { seam: LINE });
  if (slot && s.fine) {
    const m = s.trace([[(a + b) / 2 - 0.008, 0.22], [(a + b) / 2, 0], [(a + b) / 2 - 0.008, -0.22]], 1).and(s.all);
    m.each((_x, _y, i) => { if (g.mat[i] === M.shoe) { g.tone[i] = LINE; g.tex[i] = 0; } });
  }
}
/** A line of another colour lying on the upper. */
function sweep(s: Last, spots: readonly Spot[], mat: number, w: number) {
  const { g } = s;
  s.trace(spots, w).and(s.of("upper")).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.mat[i] = mat; g.tone[i] = Math.max(SHADE, g.tone[i]); } });
}
/** A stripe along the middle of a strap. */
function stripe(s: Last, part: number, half: number, mat: number) {
  if (s.fine) s.across(part, (a) => Math.abs(a) < half, mat);
}
/** A buckle at the outer end of a strap. */
function buckleOn(s: Last, part: number, size = 1.3) {
  const p = s.strapAt(part, 0.24) ?? s.strapAt(part, 0.76);
  if (p) s.buckle(p, size);
}
/** A small buckle on the outside of a strap round the ankle. */
function ankleBuckle(s: Last, up: number) {
  const { leg } = s;
  const a = leg.joints[2];
  const tx = leg.toe ?? leg.side;
  if (s.fine) s.buckle([a[0] + tx * lerp(3.4, -0.4, leg.foot) * s.k, a[1] - (up - 0.5) * s.k], 1.15);
}
/** The edge of the insole that shows beside the foot. */
function footbed(s: Last) {
  if (!s.fine) return;
  s.panel((u, h) => h > s.bed(u) - 0.35, { part: "sole", tone: LIGHT });
}
/** A strap round the shaft of a boot. */
function belt(s: Last, t: number, w: number, mat: number) {
  const { g, leg } = s;
  const m = g.stroke([on(leg, t, 14), on(leg, t + 0.012, 0), on(leg, t, -14)], w).and(s.all).where((_x, y) => g.dy(y) < leg.joints[2][1]);
  g.paint(m, mat, { line: false });
  g.shade(g.away(m, 0, 0.8), mat, SHADE);
  g.shade(m.shift(0, g.px(0.5, 1)).minus(m), M.shoe, DEEP);
}
function buckleShaft(s: Last, t: number, round: number) {
  const p = s.spotAt({ t: t + 0.006, round }) ?? s.spotAt({ t: t + 0.006, round: -round });
  if (p) s.buckle(p, 1.5);
}
/** Elastic let into the sides of a boot. */
function gore(s: Last, a: number, b: number) {
  const { g } = s;
  for (const f of [1, -1]) {
    const pts = [{ t: a, round: f * 56 }, { t: b, round: f * 70 }, { t: b, round: f * 92 }, { t: a, round: f * 106 }];
    const p = pts.map((q) => s.shaftAt(q.t, q.round));
    if (!s.spotAt({ t: (a + b) / 2, round: f * 88 })) continue;
    const m = g.mask(p).and(s.all);
    if (m.empty) continue;
    g.paint(m, M.ink, { tone: BASE, line: true, lineTone: LINE });
    if (s.fine) g.texture(m, M.ink, (x) => (((x % 1.5) + 1.5) % 1.5 < 0.75 ? -80 : 0));
  }
}
/** A loop at the back of a boot to pull it on by. */
function tab(s: Last, top: number) {
  const { g, leg, R } = s;
  const p = s.shaftAt(top, 180);
  if (!s.fine) return;
  const q = R.rear ? p : [p[0] + (leg.toe ?? leg.side) * 0.6, p[1]];
  const m = g.mask([[q[0] - 1.1, q[1] - 2], [q[0] + 1.1, q[1] - 2], [q[0] + 1.1, q[1] + 2.4], [q[0] - 1.1, q[1] + 2.4]]);
  g.paint(R.rear ? m : m.where((_x, _y, i) => g.mat[i] === 0), M.shoe, { lineTone: LINE });
}
/** A zip up a boot. */
function zip(s: Last, a: number, b: number, round: number) {
  if (!s.fine) return;
  const { g } = s;
  s.seam([{ t: a, round: round + 7 }, { t: b, round: round + 7 }]);
  s.trace([{ t: a, round }, { t: b, round }], 0.8).and(s.all).each((_x, y, i) => { if (g.tone[i] !== LINE) { g.mat[i] = y % 2 ? M.metal : M.ink; g.tone[i] = BASE; g.tex[i] = 0; } });
}
/** A round patch on the side of a shaft. */
function patch(s: Last, c: Ctx, at: { t: number; round: number }, r: number, mat: number) {
  const { g, leg } = c;
  const q = s.shaftAt(at.t, at.round);
  const p = s.shaftAt(at.t, 0);
  // (seen partly from the side it's narrower)
  const w = Math.max(0.35, leg.foot) * r;
  if (!s.fine) return;
  const m = g.mask(Array.from({ length: 20 }, (_, i): [number, number] => [lerp(q[0], p[0], 0.24) + Math.cos((i / 20) * 6.283) * w, q[1] + Math.sin((i / 20) * 6.283) * r])).and(s.all);
  g.paint(m, mat, { lineTone: DEEP });
}
/** The dipped top of a cowboy boot. */
function scallop(s: Last, c: Ctx, top: number) {
  const { g, leg } = c;
  if (!s.fine) return;
  for (const f of [1, -1]) s.seam([{ t: top + 0.07, round: 0 }, { t: top + 0.05, round: f * 24 }, { t: top + 0.022, round: f * 60 }, { t: top + 0.02, round: f * 88 }]);
  const v = s.shaftAt(top + 0.008, 0);
  const m = g.mask([[v[0] - 2.6, v[1] - 0.6], [v[0] + 2.6, v[1] - 0.6], [v[0], v[1] + 3]]).and(s.all);
  g.paint(m, M.shoe, { tone: DEEP, line: false });
  g.shade(g.stroke([[v[0] - 2.6, v[1] - 0.4], [v[0], v[1] + 3], [v[0] + 2.6, v[1] - 0.4]], 1), M.shoe, LINE);
  void leg;
}
/** A band round the top of a boot. */
function edgeBand(s: Last, c: Ctx, top: number, high: number, mat: number = M.shoe) {
  const { g, leg } = c;
  const m = s.all.where((x, y) => g.dy(y) < on(leg, top + high)[1] + Math.abs(g.dx(x) - on(leg, top + high)[0]) * -0.04 + 1.4);
  m.each((_x, _y, i) => { if (g.tone[i] !== LINE && g.tone[i] !== DEEP) { g.mat[i] = mat; g.tone[i] = Math.min(LIGHT, g.tone[i] + 1); g.tex[i] = 0; } });
  g.rim(m, 1).where((_x, y) => y >= m.y1 - g.px(1.2, 1)).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = DEEP; g.tex[i] = 0; } });
}
/** Soft folds where a tall boot bends at the ankle. */
function ankleFolds(s: Last, c: Ctx) {
  const { g, leg } = c;
  if (!s.fine) return;
  for (const [t, a, b] of [[1.86, 0.9, -0.1], [1.92, -0.9, 0.2], [1.8, -0.8, -0.1]] as const) {
    const r = 6;
    const m = g.stroke([on(leg, t, a * r), on(leg, t + 0.026, ((a + b) / 2) * r), on(leg, t + 0.03, b * r)], [1.6, 1.1, 0.3]).and(s.all);
    m.each((_x, _y, i) => { if (g.mat[i] === M.shoe && g.tone[i] >= BASE) { g.tone[i] = SHADE; g.tex[i] = 0; } });
  }
}
/** A riding boot: a strap at the top and one over the instep, the knee side cut a little higher. */
function riding(s: Last, c: Ctx, top: number) {
  edgeBand(s, c, top, 0.05);
  ankleFolds(s, c);
  s.seam([{ t: top + 0.1, round: -90 }, { t: 1.97, round: -92 }]);
  s.seam([{ t: top + 0.1, round: 90 }, { t: 1.97, round: 92 }]);
  belt(s, 1.94, 1.5, M.shoe);
  buckleShaft(s, 1.94, -40);
  buckleShaft(s, top + 0.045, -62);
}
/** Cloth wound round the shin, over and over. */
function wound(s: Last, c: Ctx, top: number) {
  const { g, leg } = c;
  const m = s.all.where((_x, y) => g.dy(y) < leg.joints[2][1] - 0.5).where((_x, _y, i) => g.mat[i] === M.shoe);
  m.each((_x, _y, i) => { g.mat[i] = M.pale; });
  if (s.fine) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = lerp(top + 0.03, 1.95, i / (n - 1));
      const f = i % 2 ? 1 : -1;
      g.shade(g.stroke([on(leg, t + f * 0.03, 12), on(leg, t + 0.01, 0), on(leg, t - f * 0.03, -12)], [0.9, 0.7, 0.9]).and(m), M.pale, DEEP);
      g.shade(g.stroke([on(leg, t + f * 0.03 + 0.014, 12), on(leg, t + 0.024, 0), on(leg, t - f * 0.03 + 0.014, -12)], [1.1, 0.4, 1.1]).and(m), M.pale, SHADE);
    }
  }
  belt(s, top + 0.045, 1.8, M.accent);
  belt(s, 1.96, 1.8, M.accent);
}
/** A strap across the shin from one side to the other, part of a criss-cross. */
function thong(s: Last, c: Ctx, a: number, b: number, f: number) {
  const { g, leg } = c;
  const bare = g.where(M.skin);
  const m = g.stroke([on(leg, a, f * 11), on(leg, (a + b) / 2 + 0.01, 0), on(leg, b, -f * 11)], 1.5).and(bare).where((x, y) => near(g, leg, x, y));
  g.cast(m, 0.3, 0.9, M.skin);
  g.paint(m, M.shoe, { line: false });
  g.shade(g.away(m, 0.5, 0.7), M.shoe, g.S > 1.5 ? DEEP : SHADE);
  s.all = s.all.or(m);
}
function ring(s: Last, c: Ctx, t: number, w: number) {
  const { g, leg } = c;
  const m = g.stroke([on(leg, t - 0.01, 12), on(leg, t + 0.012, 0), on(leg, t - 0.01, -12)], w).where((x, y, i) => (g.mat[i] === M.skin || g.mat[i] === M.shoe) && near(g, leg, x, y));
  g.cast(m, 0.2, 0.9, M.skin);
  g.paint(m, M.shoe, { line: g.lw > 1 });
  s.all = s.all.or(m);
}
/** Whether a pixel is by this leg's shin (not the other's). */
const near = (g: Art, leg: Leg, x: number, y: number) => {
  const [a, b] = [leg.joints[1], leg.joints[2]];
  const f = clamp((g.dy(y) - a[1]) / (b[1] - a[1] || 1), 0, 1);
  return Math.abs(g.dx(x) - lerp(a[0], b[0], f)) < 13;
};

// --- putting them on ---

/** How much taller someone stands in a pair of shoes than in flat ones, in the shoes' own units. */
export const shoeLift = (p: ShoeP) => liftOf(SHOE[p.kind].last);

export function drawShoe(g: Art, R: Rig, leg: Leg, p: ShoeP, pass: "under" | "over") {
  const spec = SHOE[p.kind];
  if ((pass === "over") !== !!spec.over) return;
  const s = new Last(g, R, leg, spec.last);
  spec.make(s, {
    g,
    leg,
    man: R.sex === "m",
    fine: g.S > 0.8,
    sock(to, mat = M.sock) {
      if (mat === M.skin) return;
      const m = g.mask(limbShape(leg, easeBy(leg.skin, () => 0.5), to, 2.06));
      const low = leg.joints[2][1] - 2 * footFrame(R, leg).k;
      g.paint(m, mat, { line: (_x, y) => y < low });
      g.shade(g.away(m, 2.2, 0), mat, SHADE);
      // its ribbed top
      if (g.S > 0.8 && to < 1.9) g.shade(g.stroke([on(leg, to + 0.045, 9), on(leg, to + 0.05, 0), on(leg, to + 0.045, -9)], 0.7).and(m), mat, SHADE);
    },
  });
}

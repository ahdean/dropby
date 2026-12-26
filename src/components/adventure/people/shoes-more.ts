/**
 * More shoes, built the same way as those in shoes.ts: for running on trails,
 * skiing, skating and climbing, shoes to slip on, woven and suede ones,
 * dressier heels, and boots of every height.
 */
import type { ShoeKind } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp } from "./canvas";
import { easeBy, limbShape, on } from "./rig";
import { M } from "./body";
import type { Last } from "./last";
import {
  BOOT, COURT, DARK, FLAT, HARD, SLIP, SMART, TRAINER, WHITE, ankleBuckle, ankleFolds, apron, arched, belt, bootSeams, buckleOn, buckleShaft, canvas, cap, cuff, edgeBand, footbed, foxing, gore, groove,
  heelLine, heelPiece, holes, jute, leatherSole, onSole, ring, saddle, scallop, shoe, stacked, stiletto, strapLook, suede, sweep, tab, thinSole, thong, treads, trim, upTo, welt, wing, zip, type Ctx, type Rows, type Spec,
} from "./shoe-parts";

/** A slim, low trainer. */
const SLIM: Rows = [[0, 9], [0.04, 8.6], [0.16, 6.4], [0.28, 7], [0.36, 10.6], [0.44, 9.6], [0.56, 7.4], [0.7, 5.6], [0.84, 4.6], [0.93, 3.7], [1, 2]];
/** Closed right over the foot, but with no back. */
const BACKLESS: Rows = [[0, 7], [0.36, 7], [0.42, 9.6], [0.54, 8.6], [0.7, 6.8], [0.84, 5.6], [0.93, 4.5], [1, 2.6]];

/** Fleece or fur along the edge of an opening. */
function furry(s: Last, is: (u: number, q: number) => boolean, mat: number = M.fur) {
  const { g } = s;
  const m = s.where(is);
  m.each((_x, _y, i) => { g.mat[i] = mat; if (g.tone[i] !== LINE) { g.tone[i] = BASE; g.tex[i] = 0; } });
  if (s.fine) m.each((x, y, i) => { if (g.tone[i] !== LINE && hash(x >> 1, y >> 1) < 0.32) g.tex[i] = -62; });
  g.rim(m, 1).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = DEEP; g.tex[i] = 0; } });
}
/** Strips woven over and under each other. */
const weave = (s: Last, across: number, along: number) => {
  if (!s.fine) return;
  s.grainOf((_x, _y, u, q) => {
    const [a, b] = [u * along, (q + 1) * across];
    const over = (Math.floor(a) + Math.floor(b)) % 2 === 0;
    const [fa, fb] = [a - Math.floor(a), b - Math.floor(b)];
    return (over ? fa : fb) < 0.24 ? -64 : over ? 12 : -10;
  });
};
/** The usual wheels or posts under a boot: how high the sole is off the ground at each place along it. */
const wheelsUnder = (at: readonly number[], r: number, lift: number) => (u: number) => {
  let low = lift;
  for (const c of at) { const d = Math.abs(u - c) / r; if (d < 1) low = Math.min(low, lift * (1 - Math.sqrt(1 - d * d))); }
  return low;
};
/** The laced front of a tall boot. */
function laced(s: Last, top: number, cord: number, o: { eyes?: number; round?: number } = {}) {
  const n = Math.max(3, Math.round((1.95 - top) / 0.062));
  const r = o.round ?? 40;
  for (const f of [1, -1]) s.seam([{ t: top + 0.01, round: f * (r + 3) }, { t: 1.97, round: f * r }]);
  s.laces(upTo([0.5, 0.58], Array.from({ length: n }, (_, i) => lerp(top + 0.03, 1.94, i / (n - 1)))), 2.2, { cord, eyes: o.eyes });
}
/** Soft cloth pushed down in rolls round a shaft. */
function slump(s: Last, c: Ctx, top: number, n: number) {
  const { g, leg } = c;
  for (let i = 1; i < n; i++) {
    const t = lerp(top + 0.02, 1.95, i / n);
    const f = i % 2 ? 1 : -1;
    const run = [on(leg, t + f * 0.02, 13), on(leg, t + 0.03, 3), on(leg, t - f * 0.01, -13)];
    g.shade(g.stroke(run, [2.6, 1.8, 0.8]).and(s.all), M.shoe, SHADE);
    if (s.fine) g.shade(g.stroke(run, [0.9, 0.6, 0.4]).and(s.all), M.shoe, DEEP);
    if (s.fine) g.shade(g.stroke(run.map(([x, y]) => [x, y - 2] as [number, number]), [0.4, 1, 0.4]).and(s.all), M.shoe, LIGHT);
  }
}
/** A strap up the middle of the foot and one round the big toe. */
const toeLoop = (s: Last) => s.strap(strapLook(), (q) => 0.86 - 0.02 * q * q, { from: 0.1, to: 0.98, wide: 0.8, off: 0.7 });

export const MORE = {
  // for sport and the street
  court: {
    last: { toe: "round", sole: 2.5, spring: 0.7, full: 0.2, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.94);
      s.foot(false, { mat: M.sock }).upper(shoe(0.45));
      foxing(s, 2.1, { mat: M.gum });
      s.paint();
      s.panel(heelPiece(0.12), { mat: M.accent, seam: DEEP });
      s.panel(cap(0.8, 0.04), { seam: DEEP });
      // pricked with holes, for air
      for (const q of [-0.18, 0, 0.18]) holes(s, [[0.83, q], [0.93, q * 0.7]], 4);
      s.seam([[0.3, 0.26], [0.44, 0.32], [0.6, 0.32], [0.68, 0.2], [0.7, 0]], { both: true });
      s.seam([[0.26, 0.98], [0.36, 0.66], [0.5, 0.62], [0.66, 0.98]], { both: true });
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.4, { bow: true });
      groove(s, 2.1);
    },
  },
  retrorunners: {
    last: { toe: "almond", sole: 2, rise: 1.6, spring: 1.6, top: SLIM, open: [0.45, 2.6] },
    make(s, c) {
      c.sock(1.9);
      s.foot(false, { mat: M.sock }).upper(shoe());
      s.sole({ mat: M.sole, edge: DEEP }, { out: 0.4, high: () => 0.5, under: (u) => 1.4 * Math.max(0, (u - 0.78) / 0.22) ** 2 });
      s.paint();
      // nylon, with suede round the toe, the laces and the heel, and one broad curve down the side
      if (s.fine) s.grainOf((x, y) => ((x + y) % 3 === 0 ? -16 : 0));
      s.panel((u, q) => u > 0.78 + 0.07 * q * q || (u > 0.6 && Math.abs(q) > 0.74), { mat: M.accent, seam: DEEP });
      s.panel(heelPiece(0.16, 0.14), { mat: M.accent, seam: DEEP });
      s.panel((u, q) => u > 0.36 && u < 0.68 && Math.abs(q) < 0.42 && Math.abs(q) > 0.05, { mat: M.accent, seam: DEEP });
      for (const f of [1, -1]) sweep(s, [[0.3, f * 0.98], [0.38, f * 0.7], [0.5, f * 0.6], [0.6, f * 0.52]], M.jewel, 1.7);
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.2, { bow: true });
      s.panel((_u, h) => h < 0.9, { part: "sole", mat: M.gum, tone: SHADE });
    },
  },
  trail: {
    last: { toe: "wide", sole: 3.4, rise: 1, spring: 2, full: 0.5, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.88, M.accent);
      s.foot(false, { mat: M.accent }).upper(shoe());
      s.sole({ mat: M.ink, tone: BASE }, { out: 1, high: (u) => 0.8 + 1.6 * clamp((u - 0.84) / 0.1, 0, 1) + 1.2 * clamp((0.14 - u) / 0.12, 0, 1), under: (u) => 1.8 * Math.max(0, (u - 0.76) / 0.24) ** 2 });
      s.paint();
      if (s.fine) s.grainOf((x, y) => ((x % 4 === 0 && y % 3 !== 0) ? -44 : 0));
      s.panel((u, q) => Math.abs(q) > 0.62 + 0.12 * Math.sin(u * 15), { mat: M.jewel, seam: DEEP });
      s.panel(heelPiece(0.14, 0.12), { mat: M.ink, tone: BASE, seam: LINE });
      s.panel((_u, h) => h > 1.9 && h < 2.7, { part: "sole", mat: M.accent, tone: BASE });
      treads(s, 11, 1.8, LINE);
      // a cord drawn tight with a toggle
      s.laces([[0.45, 0], [0.51, 0], [0.57, 0], [0.63, 0]], 2.3, { cord: M.accent, w: 0.7, bow: false, cross: true });
      const p = s.spotAt([0.44, 0]);
      if (p && s.fine) s.dot(p, 1, M.ink, LIGHT);
    },
  },
  knitsock: {
    last: { toe: "almond", sole: 3.4, rise: 1.2, spring: 2, full: 0.2, top: BOOT },
    make(s, c) {
      s.shaft(1.86, [0.9, 1]).upper(shoe());
      s.sole(WHITE, { out: 0.9, high: (u) => 0.8 + 1.2 * clamp((0.22 - u) / 0.22, 0, 1), under: (u) => 1.8 * Math.max(0, (u - 0.72) / 0.28) ** 2 + 0.9 * clamp((0.1 - u) / 0.1, 0, 1) ** 2 });
      s.paint();
      // one piece of knit, close as a sock
      if (s.fine) s.grainOf((x, y) => ((x + ((y >> 1) % 2) * 2) % 4 === 0 ? -40 : 0));
      cuff(s, c, 1.845, 0.06, M.shoe, { ease: 1.2, ribs: true });
      s.panel((u, q) => u > 0.42 && u < 0.6 && Math.abs(q) < 0.5, { mat: M.accent, seam: DEEP });
      s.panel(cap(0.93, 0.05), { tone: SHADE });
      tab(s, 1.85);
      if (s.fine) s.panel((u, h) => Math.abs(h - s.bed(u) + 1.5 + 0.5 * Math.sin(u * 20)) < 0.3, { part: "sole", tone: SHADE });
    },
  },
  platformsneakers: {
    last: { toe: "round", sole: 5.4, spring: 0.8, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.95);
      s.foot(false, { mat: M.sock }).upper(shoe());
      foxing(s, 4.8, { bumper: 0.6, out: 0.7 });
      s.paint();
      canvas(s);
      s.panel(cap(0.84, 0.07), { mat: M.sole, seam: DEEP });
      s.seam([[0.34, 0.24], [0.5, 0.3], [0.62, 0.28], [0.68, 0]], { both: true });
      s.laces([[0.45, 0], [0.525, 0], [0.6, 0]], 2.4, { eyes: M.metal, bow: true });
      groove(s, 4.8, { stripe: M.accent });
      if (s.fine) s.panel((_u, h) => Math.abs(h - 1.9) < 0.24, { part: "sole", tone: DEEP });
    },
  },
  training: {
    last: { toe: "wide", sole: 2, spring: 0.5, full: 0.3, top: TRAINER, open: [0.45, 2.7] },
    make(s, c) {
      c.sock(1.9);
      s.foot(false, { mat: M.sock }).upper(shoe());
      foxing(s, 1.6, { mat: M.gum, out: 0.8 });
      s.paint();
      if (s.fine) s.grainOf((x, y) => ((x + y) % 4 < 1 ? -26 : 0));
      // rubber up the arch, and a wide strap over the laces
      s.panel((u, q) => u > 0.32 && u < 0.58 && Math.abs(q) > 0.66, { mat: M.gum, tone: SHADE, seam: DEEP });
      s.panel(heelPiece(0.14, 0.1), { mat: M.accent, seam: DEEP });
      s.panel(cap(0.86, 0.05), { tone: SHADE, seam: DEEP });
      s.laces([[0.46, 0], [0.62, 0]], 2.4);
      s.panel((u, q) => u > 0.5 - 0.05 * q * q && u < 0.585 - 0.04 * q * q, { mat: M.accent, seam: LINE });
      groove(s, 1.6);
    },
  },
  climbing: {
    last: { toe: "point", sole: 1, spring: -0.2, full: -0.2, long: 0.96, top: SLIP, open: [0.44, 2.6] },
    make(s) {
      s.foot(false).upper(shoe(), { mat: M.accent, tone: SHADE });
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.3, high: (u) => 1.4 + 1.8 * clamp((u - 0.78) / 0.12, 0, 1) + 2.4 * clamp((0.12 - u) / 0.1, 0, 1) });
      s.paint();
      suede(s);
      s.panel(cap(0.86, 0.03), { mat: M.ink, tone: BASE, seam: LINE });
      // two straps pulled across
      for (const u of [0.48, 0.6]) s.panel((a, q) => a > u - 0.03 * q && a < u + 0.055 - 0.03 * q && Math.abs(q) < 0.7, { mat: M.accent, seam: LINE });
      s.seam([[0.66, 0], [0.64, 0.4], [0.56, 0.98]], { both: true });
    },
  },
  cycling: {
    last: { toe: "almond", sole: 1.6, rise: 1, spring: 1.2, full: -0.1, top: SLIM, open: [0.44, 2.6] },
    make(s, c) {
      c.sock(1.72);
      s.foot(false, { mat: M.sock }).upper(shoe(0.8));
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.2, high: () => 0.4, under: (u) => (u > 0.24 && u < 0.6 ? 0.9 : 0) + 1.2 * Math.max(0, (u - 0.8) / 0.2) ** 2 });
      s.paint();
      s.panel(heelPiece(0.13, 0.1), { mat: M.accent, seam: DEEP });
      if (s.fine) s.panel((u, q) => u > 0.7 && u < 0.86 && Math.abs(q) < 0.34, { tone: SHADE, seam: DEEP });
      // a dial that winds the laces in, and a strap at the toe
      s.seam([[0.62, 0.36], [0.5, 0.42], [0.4, 0.34]], { both: true });
      for (const u of [0.48, 0.55, 0.62]) s.seam([[u, 0.36], [u + 0.012, 0], [u, -0.36]], { tone: LINE });
      const p = s.spotAt([0.45, -0.1]);
      if (p) { s.dot(p, 1.5, M.ink, SHADE); s.dot(p, 0.8, M.metal, LIGHT); }
      s.panel((u, q) => u > 0.655 && u < 0.7 && Math.abs(q) < 0.94, { mat: M.accent, seam: DEEP });
    },
  },
  rollerskates: {
    last: { toe: "round", sole: 8.2, rise: 1.2, spring: 0, full: 0.4, top: HARD },
    over: true,
    make(s) {
      s.shaft(1.66, [1.5, 1.5]).upper(shoe(0.6));
      s.sole({ mat: M.metal, tone: SHADE }, { out: 0.2, high: () => 0.4, under: wheelsUnder([0.2, 0.76], 0.17, 6), steps: 110 });
      s.paint();
      // the wheels, and a stopper at the toe
      s.panel((u, h) => h < 6 && (Math.abs(u - 0.2) < 0.17 || Math.abs(u - 0.76) < 0.17), { part: "sole", mat: M.accent, tone: BASE });
      if (s.fine) for (const u0 of [0.2, 0.76]) s.panel((u, h) => ((u - u0) / 0.06) ** 2 + ((h - 3) / 1.5) ** 2 < 1, { part: "sole", mat: M.metal, tone: LIGHT });
      s.panel((u, h) => u > 0.93 && h < 7.4, { part: "sole", mat: M.jewel, tone: SHADE });
      s.panel(cap(0.8, 0.04), { seam: DEEP });
      s.panel(heelPiece(0.17, 0.1), { mat: M.accent, seam: DEEP });
      laced(s, 1.66, M.jewel, { eyes: M.metal });
      for (const f of [1, -1]) sweep(s, [[0.24, f * 0.6], [0.4, f * 0.8], [0.6, f * 0.7]], M.accent, 1.6);
      tab(s, 1.66);
    },
  },
  iceskates: {
    last: { toe: "almond", sole: 6.4, rise: 1.6, spring: 0, top: HARD },
    over: true,
    make(s) {
      s.shaft(1.62, [1.4, 1.3]).upper(shoe(0.9));
      s.sole({ mat: M.sole, tone: SHADE }, { out: -0.4, high: () => 0.3, under: (u) => (u > 0.28 && u < 0.6 ? 0.4 : 0) + 2 * Math.max(0, (u - 0.9) / 0.1) ** 2, steps: 90 });
      s.paint();
      // the blade under its two posts
      s.panel((u, h) => h > 1.9 && !((u > 0.1 && u < 0.28) || (u > 0.62 && u < 0.84)) && h < s.bed(u) - 1.3, { part: "sole", mat: M.ink, tone: DEEP });
      s.panel((u, h) => h >= s.bed(u) - 1.3, { part: "sole", mat: M.wood, tone: SHADE });
      s.panel((_u, h) => h < 0.7, { part: "sole", mat: M.sole, tone: LIGHT });
      bootSeams(s, 1.62, { counter: 0.17 });
      laced(s, 1.62, M.pale, { eyes: M.metal });
      tab(s, 1.62);
    },
  },
  skiboots: {
    last: { toe: "square", sole: 3.4, rise: 0.6, spring: 0.4, full: 1.4, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.32, [3.4, 3], { straight: 0.8 }).upper(shoe(1));
      s.sole({ mat: M.ink, tone: BASE }, { out: 1, high: () => 0.4, under: (u) => (u > 0.3 && u < 0.62 ? 1.7 : 0), steps: 70 });
      s.paint();
      const { g, leg } = c;
      // the padded liner that stands out of the shell
      cuff(s, c, 1.275, 0.07, M.accent, { ease: 2.8, tone: BASE });
      // the upper cuff overlaps the shell, hinged at the ankle
      const line = g.stroke([on(leg, 1.8, 15), on(leg, 1.84, 0), on(leg, 1.8, -15)], 0.9).and(s.all);
      line.each((_x, _y, i) => { if (g.mat[i] === M.shoe) { g.tone[i] = LINE; g.tex[i] = 0; } });
      s.panel(cap(0.9, 0.02), { mat: M.ink, tone: BASE, seam: LINE });
      for (const t of [1.44, 1.6, 1.75]) { belt(s, t, 2.4, M.jewel); buckleShaft(s, t, -20); }
      for (const u of [0.52, 0.68]) s.panel((a, q) => a > u && a < u + 0.05 && Math.abs(q) < 0.7, { mat: M.jewel, seam: LINE });
      if (s.fine) for (const u of [0.545, 0.705]) s.buckle(s.spotAt([u, -0.2]) ?? [-99, -99], 1.3);
      s.stud({ t: 1.88, round: -84 }, M.metal, 1);
    },
  },
  puffboots: {
    last: { toe: "wide", sole: 3, spring: 0.7, full: 2, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.38, [4.4, 4.2], { straight: 0.7 }).upper(shoe(0.6));
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.9, high: () => 0.9 });
      s.paint();
      // fat padded rolls, laced round and round
      slump(s, c, 1.38, 6);
      belt(s, 1.62, 3.2, M.accent);
      const { g, leg } = c;
      if (s.fine) for (const [a, b] of [[1.72, 1.86], [1.86, 1.98]]) for (const f of [1, -1]) g.paint(g.stroke([on(leg, a, f * 12), on(leg, b, -f * 12)], 1.1).and(s.all), M.pale, { line: false });
      s.panel(cap(0.76, 0.03), { mat: M.accent, seam: DEEP });
      edgeBand(s, c, 1.38, 0.04, M.accent);
      treads(s, 9, 1.4, LINE);
    },
  },
  watershoes: {
    last: { toe: "round", sole: 1.5, spring: 0.5, top: SLIP, open: [0.42, 2.8] },
    make(s) {
      s.foot(false).upper(shoe(0.3), { mat: M.accent, tone: SHADE });
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.4, high: (u) => 0.6 + 1.2 * clamp((u - 0.86) / 0.08, 0, 1) });
      s.paint();
      if (s.fine) s.grainOf((x, y) => ((x + (y >> 1)) % 3 === 0 ? -34 : 0));
      s.panel((_u, q) => Math.abs(q) < 0.16, { mat: M.accent, tone: BASE });
      s.panel((u, q) => u > 0.52 && u < 0.56 && Math.abs(q) < 0.9, { mat: M.accent, seam: DEEP });
      sweep(s, [[0.1, 0.5], [0.4, 0.8], [0.7, 0.7]], M.accent, 1);
      sweep(s, [[0.1, -0.5], [0.4, -0.8], [0.7, -0.7]], M.accent, 1);
    },
  },
  boxing: {
    last: { toe: "almond", sole: 1, spring: 0.6, full: -0.1, top: BOOT },
    over: true,
    make(s) {
      s.shaft(1.5, [0.9, 0.9]).upper(shoe(0.6));
      s.sole({ mat: M.gum }, { out: 0.3, high: () => 0.7 });
      s.paint();
      if (s.fine) s.grainOf((x, y) => ((x + y) % 4 === 0 ? -22 : 0));
      s.panel(cap(0.82, 0.05), { mat: M.accent, seam: DEEP });
      s.panel(heelPiece(0.18, 0.12), { mat: M.accent, seam: DEEP });
      laced(s, 1.5, M.pale);
      for (const f of [1, -1]) for (const t of [1.6, 1.68]) s.seam([{ t, round: f * 60 }, { t: t + 0.04, round: f * 100 }], { thread: M.accent, w: 1.2 });
      belt(s, 1.9, 1.7, M.accent);
    },
  },
  studs: {
    last: { toe: "almond", sole: 2.6, spring: 0.8, full: -0.1, top: SLIM, open: [0.45, 2.6] },
    make(s, c) {
      c.sock(1.2, M.accent);
      s.foot(false, { mat: M.accent }).upper(shoe(0.8));
      s.sole({ mat: M.jewel }, { out: 0.2, high: () => 0.3, under: (u) => ([0.08, 0.2, 0.62, 0.78, 0.92].some((a) => Math.abs(u - a) < 0.034) ? 0 : 1.7), steps: 130 });
      s.paint();
      s.panel(heelPiece(0.14, 0.14), { mat: M.accent, seam: DEEP });
      for (const f of [1, -1]) sweep(s, [[0.24, f * 0.3], [0.4, f * 0.72], [0.62, f * 0.98]], M.accent, 1.8);
      if (s.fine) for (let i = 0; i < 4; i++) s.seam([[0.72 + i * 0.055, 0.42], [0.74 + i * 0.055, 0], [0.72 + i * 0.055, -0.42]], { tone: SHADE });
      s.laces([[0.45, 0], [0.52, 0], [0.59, 0], [0.66, 0]], 2.1, { cord: M.jewel });
    },
  },

  // to slip on
  splittoe: {
    last: { toe: "round", sole: 1.4, rise: 1, spring: 0.5, top: BOOT },
    make(s) {
      s.shaft(1.72, [0.9, 1]).upper(shoe(0.5));
      leatherSole(s, 1.4);
      s.paint();
      // the toe parted beside the big toe, and hooks up the back
      s.seam([[0.7, 0.24], [0.84, 0.22], [1, 0.2]], { w: 1.3, tone: LINE });
      s.seam([[0.71, 0.32], [0.84, 0.31], [0.97, 0.3]], { tone: DEEP });
      s.seam([[0.66, 0.98], [0.62, 0.5], [0.55, 0]], { both: true });
      if (s.fine) for (const t of [1.76, 1.82, 1.88, 1.94]) s.stud({ t, round: -70 }, M.metal, 0.6);
      s.seam([{ t: 1.73, round: -62 }, { t: 1.97, round: -62 }]);
    },
  },
  derbies: {
    last: { toe: "round", sole: 3, rise: 0.7, spring: 0.8, full: 0.3, top: SMART, open: [0.43, 2.8] },
    make(s, c) {
      c.sock(1.8, M.accent);
      s.foot(false, { mat: M.accent }).upper(shoe(0.9));
      s.sole(DARK, { out: 0.9, high: () => 0.5, under: (u) => (u > 0.32 && u < 0.42 ? 1.3 : 0) + 0.8 * Math.max(0, (u - 0.78) / 0.22) ** 2, steps: 60 });
      s.paint();
      treads(s, 14, 1.4, LINE);
      welt(s, M.straw);
      // the sides lie over the front, laced across
      s.seam([[0.62, 0.12], [0.63, 0.34], [0.56, 0.56], [0.46, 0.98]], { both: true });
      s.panel(heelPiece(0.15, 0.08), { seam: DEEP });
      s.laces([[0.44, 0], [0.515, 0], [0.59, 0]], 2.4, { cord: M.ink, w: 0.9, eyes: M.metal });
    },
  },
  crepe: {
    last: { toe: "square", sole: 2.6, rise: 0.4, spring: 0.4, full: 0.4, top: HARD },
    make(s) {
      s.shaft(1.88, [1.5, 1.5]).upper(shoe());
      s.sole({ mat: M.straw }, { out: 0.6, high: () => 0.4 });
      s.paint();
      suede(s);
      // two pieces of suede, one gathered to the other round the top
      s.seam([[0.56, 0.42], [0.72, 0.54], [0.88, 0.5], [0.935, 0.24], [0.945, 0]], { both: true, w: 1.3 });
      if (s.fine) for (const f of [1, -1]) for (let i = 0; i < 7; i++) s.seam([[0.62 + i * 0.045, f * 0.5], [0.63 + i * 0.045, f * 0.6]], { tone: DEEP });
      s.seam([[0.6, 0.02], [0.58, 0.3], [0.5, 0.5], [0.4, 0.98]], { both: true });
      s.laces(upTo([0.47, 0.54], [1.96]), 2.6, { cord: M.straw, w: 1 });
      if (s.fine) s.grainOf((x, y) => (hash(x >> 1, y >> 1) < 0.24 ? -34 : 0), "sole");
    },
  },
  drivers: {
    last: { toe: "almond", sole: 1.1, spring: 0.5, top: SLIP, open: [0.47, 3.3] },
    make(s, c) {
      s.foot(false).upper(shoe(0.2), { mat: M.pale, tone: SHADE });
      s.sole({ mat: M.gum }, { out: 0.2, high: () => 0.2, under: (u) => ((((u * 15) % 1) + 1) % 1 < 0.5 ? 0 : 0.7), steps: 140 });
      s.paint();
      suede(s);
      apron(s, 0.62);
      // rubber studs running up the heel, and a cord tied in front
      s.panel((u, q) => u < 0.07 && Math.abs(q) < 0.8, { mat: M.gum, tone: SHADE, seam: DEEP });
      s.seam([[0.04, 0.16], [0.2, 0.18], [0.36, 0.18], [0.46, 0.14]], { both: true, thread: M.straw });
      s.bow([0.53, 0], M.straw, c.man ? 0.8 : 0.7);
    },
  },
  moccasins: {
    last: { toe: "wide", sole: 0.8, spring: 0.4, full: 0.3, top: BOOT },
    make(s, c) {
      s.shaft(1.86, [1.3, 1.4]).upper(shoe());
      s.sole({ mat: M.leather, tone: SHADE }, { out: 0.1, high: () => 0.4 });
      s.paint();
      suede(s);
      apron(s, 0.66);
      if (s.fine) for (const f of [1, -1]) for (let i = 0; i < 8; i++) s.seam([[0.62 + i * 0.038, f * 0.44], [0.62 + i * 0.038, f * 0.54]], { tone: DEEP });
      // a deep fringe round the ankle, and beads on the toe
      const { g, leg } = c;
      const top = 1.85;
      const flap = g.mask(limbShape(leg, easeBy(leg.skin, () => 2.4), top, 1.985, { hem: 1 }));
      const fringe = flap.where((x, y) => g.dy(y) < on(leg, 1.9)[1] + (hash(Math.floor(g.dx(x) * 1.1), 3) < 0.5 ? 2 : 3.4));
      g.cast(fringe, 0.2, 1, M.shoe);
      g.paint(fringe, M.shoe, { lineTone: DEEP });
      if (s.fine) g.texture(fringe, M.shoe, (x, y) => (y > on(leg, 1.88)[1] && (((x % 1.6) + 1.6) % 1.6) < 0.6 ? -90 : 0));
      s.all = s.all.or(fringe);
      if (s.fine) for (const [u, q, m] of [[0.78, 0, M.accent], [0.74, 0.16, M.jewel], [0.74, -0.16, M.jewel], [0.82, 0.12, M.accent], [0.82, -0.12, M.accent]] as const) s.stud([u, q], m, 0.5);
    },
  },
  woven: {
    last: { toe: "almond", sole: 1.1, rise: 0.4, spring: 0.5, top: SLIP, open: [0.48, 3.4] },
    make(s) {
      s.foot(false).upper(shoe(0.2), { mat: M.pale, tone: SHADE });
      s.sole({ mat: M.gum, tone: SHADE }, { out: 0.4, high: () => 0.2 });
      s.paint();
      weave(s, 5, 15);
      trim(s);
      s.panel(heelPiece(0.1, 0.06), { tone: BASE, seam: DEEP });
    },
  },
  loafermules: {
    last: { toe: "almond", sole: 1.2, rise: 0.8, spring: 0.7, top: BACKLESS, from: 0.4 },
    make(s) {
      s.foot(false).upper(shoe(0.8)).insole({ mat: M.pale, tone: SHADE }, 0.2);
      leatherSole(s);
      s.paint();
      apron(s, 0.62);
      saddle(s, 0.5, 0.6, false);
      // a bar of metal across it
      const m = s.trace([[0.545, 0.34], [0.555, 0], [0.545, -0.34]], 0.9).and(s.all);
      s.g.paint(m, M.metal, { line: false, tone: LIGHT });
      for (const f of [1, -1]) s.stud([0.547, f * 0.36], M.metal, 0.9);
    },
  },
  gardenclogs: {
    last: { toe: "wide", sole: 2.8, rise: 0.4, spring: 1.2, full: 1.1, top: [[0, 7], [0.36, 7], [0.42, 10.8], [0.54, 9.8], [0.7, 8.4], [0.84, 7.4], [0.93, 6], [1, 3.4]], from: 0.36 },
    make(s) {
      s.foot(false).upper(shoe(0.35)).insole({ mat: M.shoe, tone: SHADE }, 0.9);
      s.sole(shoe(0.1), { out: 1.1, high: () => 0.8 });
      const back = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0.2), heelLine(f, 0.5), { from: 0, to: 0.42, wide: 1.4 }));
      s.paint();
      back.forEach((b) => s.under(b));
      // rows of round holes
      for (const [u, qs] of [[0.6, [-0.3, 0, 0.3]], [0.68, [-0.44, -0.15, 0.15, 0.44]], [0.76, [-0.32, 0, 0.32]], [0.84, [-0.16, 0.16]]] as const) for (const q of qs) { const p = s.spotAt([u, q]); if (p && s.fine) s.dot(p, 0.75, M.ink, SHADE); }
      s.stud([0.42, 0.9], M.accent, 1);
      s.stud([0.42, -0.9], M.accent, 1);
      if (s.fine) s.panel((u, h) => Math.abs(h - s.bed(u) + 1.4) < 0.3, { part: "sole", tone: DEEP });
    },
  },
  suedeclogs: {
    last: { toe: "wide", sole: 2.2, spring: 0.4, full: 0.6, top: BACKLESS, from: 0.4 },
    make(s, c) {
      c.sock(1.8);
      s.foot(false, { mat: M.sock }).upper(shoe()).insole({ mat: M.gum, tone: SHADE }, 0.8);
      s.sole({ mat: M.gum }, { out: 0.8, high: () => 0.5 });
      s.paint();
      suede(s);
      s.panel((u, q) => u > 0.46 - 0.03 * q * q && u < 0.54 - 0.03 * q * q, { seam: DEEP });
      s.buckle(s.spotAt([0.5, -0.4]) ?? s.spotAt([0.5, 0.4]) ?? [-99, -99], 1.5);
      if (s.fine) s.grainOf((x, y) => (hash(x >> 1, y >> 1) < 0.2 ? -70 : 0), "sole");
      s.panel((_u, h) => h < 0.9, { part: "sole", mat: M.ink, tone: SHADE });
    },
  },
  velvetslippers: {
    last: { toe: "almond", sole: 1, rise: 0.7, spring: 0.6, top: SLIP, open: [0.5, 3.4] },
    make(s, c) {
      s.foot(false).upper(shoe(0.25), { mat: M.accent, tone: SHADE });
      leatherSole(s, 1);
      s.paint();
      if (s.fine) s.grainOf((x, y) => (hash(x, y) < 0.14 ? 26 : 0));
      // a corded edge, and a small star sewn on the front
      s.seam([[0.04, 0.1], [0.2, 0.12], [0.36, 0.12], [0.49, 0.1]], { both: true, thread: M.metal });
      const p = s.spotAt([0.72, 0]);
      if (p && s.fine) {
        const { g } = c;
        const w = Math.max(0.6, c.leg.foot);
        g.paint(g.mask(Array.from({ length: 10 }, (_, i): [number, number] => { const r = i % 2 ? 0.9 : 2.1; const a = (i / 10) * 6.283 - 1.571; return [p[0] + Math.cos(a) * r * w, p[1] + Math.sin(a) * r * 0.8]; })).and(s.all), M.metal, { line: false, tone: LIGHT });
      }
    },
  },
  strawflats: {
    last: { toe: "almond", sole: 1, spring: 0.4, top: SLIP, open: [0.52, 3.6] },
    make(s) {
      s.foot(false).upper({ mat: M.straw }, { mat: M.pale, tone: SHADE });
      s.sole({ mat: M.gum, tone: SHADE }, { out: 0.4, high: () => 0.2 });
      s.paint();
      if (s.fine) s.grainOf((x, y, u) => ((x + y * 2 + Math.floor(u * 40)) % 5 < 2 ? -40 : (x - y + 400) % 7 === 0 ? 24 : 0));
      s.panel(cap(0.84, 0.04), { mat: M.shoe, seam: DEEP });
      s.panel(heelPiece(0.12, 0.06), { mat: M.shoe, seam: DEEP });
      s.seam([[0.04, 0.1], [0.2, 0.12], [0.36, 0.12], [0.51, 0.1]], { both: true, thread: M.shoe });
    },
  },
  ribbonflats: {
    last: { toe: "round", sole: 0.8, spring: 0.3, top: COURT, open: [0.72, 4.1] },
    make(s, c) {
      s.foot(false).upper(shoe(0.9), { mat: M.pale, tone: SHADE });
      thinSole(s);
      s.paint();
      trim(s);
      // satin ribbons crossed up the ankle
      const ts = [1.99, 1.9, 1.81, 1.73];
      for (let i = 0; i < ts.length - 1; i++) for (const f of [1, -1]) thong(s, c, ts[i], ts[i + 1], f);
      ring(s, c, 1.7, 1.6);
      s.seam([[0.92, -0.4], [0.9, 0], [0.92, 0.4]], { tone: SHADE });
    },
  },
  balletslippers: {
    last: { toe: "square", sole: 0.7, spring: 0.2, long: 0.98, top: COURT, open: [0.7, 3.9] },
    make(s) {
      s.foot(false).upper(shoe(0.2), { mat: M.pale, tone: SHADE });
      s.sole({ mat: M.pale, tone: SHADE }, { out: 0, high: () => 0.1 });
      // elastic crossed over the foot
      const a = s.ribbon({ mat: M.pale, edge: DEEP, thin: true }, (u) => lerp(0.8, -0.7, (u - 0.32) / 0.3), { from: 0.32, to: 0.62, wide: 0.8 });
      const b = s.ribbon({ mat: M.pale, edge: DEEP, thin: true }, (u) => lerp(-0.8, 0.7, (u - 0.32) / 0.3), { from: 0.32, to: 0.62, wide: 0.8 });
      s.paint();
      s.under(a).under(b);
      trim(s);
      if (s.fine) for (const q of [-0.4, -0.2, 0, 0.2, 0.4]) s.seam([[0.93, q], [0.985, q * 0.8]], { tone: SHADE });
      s.bow([0.74, 0], M.shoe, 0.55);
    },
  },
  meshflats: {
    last: { toe: "almond", sole: 0.9, spring: 0.4, top: COURT, open: [0.66, 3.9] },
    make(s) {
      s.foot(false).upper(shoe(0.2), { mat: M.skin, tone: SHADE });
      s.sole({ mat: M.shoe, tone: SHADE }, { out: 0.2, high: () => 0.2 });
      const st = s.strap(strapLook(M.shoe, 0.3), (q) => 0.52 - 0.04 * q * q, { from: -0.98, to: 0.98, wide: 0.9, off: 0.6 });
      s.paint();
      s.under(st);
      // open net, the foot showing through
      const { g } = s;
      s.where((u, q) => u > 0.1 && Math.abs(q) > 0.14).each((x, y, i) => { if (g.tone[i] !== LINE && g.tone[i] !== DEEP && (x + y) % 2 === 0 && (x - y + 400) % 4 < 3) { g.mat[i] = M.skin; g.tone[i] = SHADE; g.tex[i] = 0; } });
      trim(s);
      for (const [u, q] of [[0.76, 0], [0.8, 0.18], [0.8, -0.18], [0.84, 0], [0.74, 0.3], [0.74, -0.3]] as const) s.stud([u, q], M.metal, 0.5);
      buckleOn(s, st, 1.1);
    },
  },
  cutouts: {
    last: { toe: "point", sole: 0.9, rise: 0.6, spring: 0.5, long: 1.04, top: [[0, 9], [0.08, 8.6], [0.2, 5], [0.28, 1.6], [0.46, 1.4], [0.56, 3.4], [0.7, 4.8], [0.84, 4], [0.95, 3], [1, 1.6]], open: [0.68, 3.9] },
    make(s) {
      s.foot(false).upper(shoe(0.7), { mat: M.pale, tone: SHADE });
      thinSole(s);
      s.anklet(strapLook(), 4.2, 1.3);
      s.paint();
      trim(s);
      ankleBuckle(s, 4.2);
    },
  },

  // sandals
  fisherman: {
    last: { ...FLAT, toe: "round", sole: 1.9, spring: 0.4 },
    make(s) {
      onSole(s, { mat: M.ink, tone: BASE }, { out: 0.7, high: () => 0.4 });
      // a cage of strips round the toe, with one up the middle
      const list = [0.86, 0.76, 0.66, 0.56].map((u) => s.strap(strapLook(), (q) => u - 0.05 * q * q, { wide: 1, off: 0.5 }));
      const mid = s.ribbon(strapLook(), () => 0, { from: 0.46, to: 0.96, wide: 1, off: 0.8 });
      const back = [1, -1].map((f) => s.ribbon(strapLook(), heelLine(f, 0.4), { from: 0, to: 0.5, wide: 1.5 }));
      s.anklet(strapLook(), 2.6, 1.8);
      s.paint();
      [...list, mid, ...back].forEach((x) => s.under(x));
      ankleBuckle(s, 2.6);
      footbed(s);
    },
  },
  jellies: {
    last: { ...FLAT, toe: "round", sole: 1.5, rise: 0.8, spring: 0.4 },
    make(s) {
      onSole(s, { mat: M.shoe }, { out: 0.5, high: () => 0.3 });
      const net = [1, -1].flatMap((f) => [0, 1, 2].map((i) => s.ribbon({ mat: M.shoe, shine: 0.9, edge: SHADE, thin: true }, (u) => f * lerp(-0.9, 0.9, (u - 0.5 - i * 0.1) / 0.24), { from: 0.5 + i * 0.1, to: Math.min(0.94, 0.74 + i * 0.1), wide: 0.8, off: 0.5 })));
      const back = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0.9), heelLine(f, 0.4), { from: 0, to: 0.5, wide: 1.1 }));
      s.anklet(strapLook(M.shoe, 0.9), 2.8, 1.5);
      s.paint();
      [...net, ...back].forEach((x) => s.under(x));
      ankleBuckle(s, 2.8);
      // flecks of glitter
      if (s.fine) { const { g } = s; s.all.each((x, y, i) => { if (g.mat[i] === M.shoe && g.tone[i] >= SHADE && hash(x, y) < 0.09) { g.tone[i] = LIGHT; g.tex[i] = 40; } }); }
    },
  },
  fluffyslides: {
    last: { ...FLAT, toe: "round", sole: 1.9, spring: 0.4 },
    make(s, c) {
      onSole(s, { mat: M.shoe }, { out: 0.7, high: () => 0.4 });
      const a = s.strap(shoe(), (q) => 0.62 - 0.02 * q * q, { wide: 4, off: 1.6 });
      s.paint();
      s.under(a);
      const { g } = c;
      const m = g.where(M.shoe).and(s.all);
      const over = m.where((x, y) => { const p = s.spotAt([0.62, 0]); return !!p && Math.abs(g.dx(x) - p[0]) < 11 && Math.abs(g.dy(y) - p[1]) < 5.4; });
      if (s.fine) {
        g.rim(over, 1).each((x, y) => { if (hash(x, y) < 0.4) { const t = g.mask([[g.dx(x) - 1, g.dy(y) + 0.6], [g.dx(x), g.dy(y) - 1.8], [g.dx(x) + 1, g.dy(y) + 0.6]]); g.paint(t, M.shoe, { line: false, tone: hash(y, x) < 0.5 ? LIGHT : BASE }); s.all = s.all.or(t); } });
        g.texture(over, M.shoe, (_x, _y, px, py) => { const r = hash(px >> 1, py >> 1); return r < 0.28 ? -58 : r > 0.8 ? 30 : 0; });
      }
      footbed(s);
    },
  },
  puffslides: {
    last: { ...FLAT, toe: "wide", sole: 3.4, spring: 0.8 },
    make(s) {
      onSole(s, { mat: M.shoe }, { out: 1.2, high: () => 0.8, under: (u) => 0.9 * Math.max(0, (u - 0.8) / 0.2) ** 2 });
      const a = s.strap({ mat: M.shoe, shine: 0.5 }, (q) => 0.68 - 0.02 * q * q, { wide: 2, off: 1.5 });
      const b = s.strap({ mat: M.shoe, shine: 0.5 }, (q) => 0.54 - 0.02 * q * q, { wide: 2.2, off: 1.5 });
      s.paint();
      s.under(a).under(b);
      footbed(s);
      if (s.fine) s.panel((_u, h) => Math.abs(h - 1.6) < 0.3, { part: "sole", tone: SHADE });
    },
  },
  toeloops: {
    last: { ...FLAT, toe: "round", sole: 1.2, spring: 0.3 },
    make(s, c) {
      onSole(s, { mat: M.leather }, { out: 0.5 });
      const t = toeLoop(s);
      const a = s.strap(strapLook(), (q) => 0.62 + 0.05 * q, { wide: c.man ? 1.8 : 1.3, off: 0.7 });
      const b = s.strap(strapLook(), (q) => 0.52 - 0.05 * q, { wide: c.man ? 1.8 : 1.3, off: 0.7 });
      s.paint();
      [t, a, b].forEach((x) => s.under(x));
      footbed(s);
    },
  },
  crossed: {
    last: { ...FLAT, toe: "almond", sole: 1.2, spring: 0.3 },
    make(s) {
      onSole(s, { mat: M.leather }, { out: 0.5 });
      const x = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0.4), (u) => f * lerp(-0.96, 0.96, (u - 0.5) / 0.26), { from: 0.5, to: 0.76, wide: 2, off: 0.6 }));
      s.anklet(strapLook(M.shoe, 0.4), 4, 1.4);
      const back = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0.4), heelLine(f, 0.3), { from: 0, to: 0.2, wide: 0.9 }));
      s.paint();
      [...x, ...back].forEach((b) => s.under(b));
      ankleBuckle(s, 4);
      footbed(s);
    },
  },
  platformsandals: {
    last: { ...FLAT, toe: "square", sole: 5, rise: 1, spring: 0.4 },
    make(s) {
      onSole(s, { mat: M.straw }, { out: 0.8, high: () => 0.4 });
      const a = s.strap(strapLook(M.shoe, 0.4), (q) => 0.68 - 0.02 * q * q, { wide: 2.4, off: 0.8 });
      const back = [1, -1].map((f) => s.ribbon(strapLook(M.shoe, 0.4), heelLine(f, 0.3), { from: 0, to: 0.26, wide: 1.4 }));
      s.anklet(strapLook(M.shoe, 0.4), 3.6, 2.2);
      s.paint();
      jute(s);
      [a, ...back].forEach((x) => s.under(x));
      s.panel((_u, h) => h < 1.1, { part: "sole", mat: M.gum, tone: SHADE });
      ankleBuckle(s, 3.6);
    },
  },

  // to dress up in
  spectators: {
    last: { toe: "almond", sole: 1.4, rise: 0.9, spring: 0.8, top: SMART, open: [0.43, 2.7] },
    make(s, c) {
      c.sock(1.84, c.man ? M.ink : M.sock);
      s.foot(false, { mat: c.man ? M.ink : M.sock }).upper({ mat: M.pale, shine: 0.6 });
      leatherSole(s);
      s.paint();
      // the toe, the heel and the lace piece in the shoe's own colour
      s.panel(wing, { mat: M.shoe, seam: LINE });
      s.panel(heelPiece(0.18, 0.08), { mat: M.shoe, seam: LINE });
      s.panel((u, q) => u > 0.34 && u < 0.64 - 0.1 * Math.abs(q) && Math.abs(q) < 0.56, { mat: M.shoe, seam: LINE });
      for (const f of [1, -1]) holes(s, [[0.735, 0], [0.805, f * 0.2], [0.87, f * 0.42], [0.855, f * 0.62], [0.765, f * 0.82]], 11);
      s.laces([[0.43, 0], [0.495, 0], [0.56, 0]], 1.9, { cord: M.ink, w: 0.7 });
    },
  },
  creepers: {
    last: { toe: "wide", sole: 4.8, spring: 0.7, full: 0.3, top: SMART, open: [0.45, 2.9] },
    make(s, c) {
      c.sock(1.8);
      s.foot(false, { mat: M.sock }).upper(shoe());
      s.sole({ mat: M.ink, tone: BASE }, { out: 0.9, high: () => 0.5 });
      s.paint();
      suede(s);
      if (s.fine) s.panel((_u, h) => (((h - 0.2) % 1.5) + 1.5) % 1.5 < 0.42, { part: "sole", tone: DEEP });
      // a woven piece on the front
      s.panel((u, q) => u > 0.62 && u < 0.86 && Math.abs(q) < 0.42 - (u - 0.62) * 0.8, { mat: M.accent, seam: LINE });
      if (s.fine) s.g.texture(s.where((u, q) => u > 0.62 && u < 0.86 && Math.abs(q) < 0.4), M.accent, (_x, _y, px, py) => ((px >> 1) + (py >> 1)) % 2 ? -60 : 0);
      s.seam([[0.6, 0.1], [0.58, 0.4], [0.48, 0.98]], { both: true });
      s.laces([[0.46, 0], [0.54, 0]], 2.5, { cord: M.ink, eyes: M.metal });
    },
  },
  singlemonk: {
    last: { toe: "almond", sole: 1.2, rise: 0.9, spring: 0.8, top: SMART, open: [0.42, 2.8] },
    make(s, c) {
      c.sock(1.84, M.ink);
      s.foot(false, { mat: M.ink }).upper(shoe(0.4));
      leatherSole(s);
      s.paint();
      suede(s);
      s.seam([[0.64, -0.3], [0.64, 0], [0.6, 0.4], [0.5, 0.98]]);
      s.seam([[0.64, 0.3], [0.64, 0], [0.6, -0.4], [0.5, -0.98]]);
      const m = s.trace([[0.48, 0.66], [0.51, 0.2], [0.51, 0], [0.51, -0.2], [0.48, -0.66]], 3.2, 0.4).and(s.all);
      c.g.paint(m, M.shoe, { lineTone: c.g.S > 1.5 ? LINE : DEEP });
      const p = s.spotAt([0.5, -0.4]) ?? s.spotAt([0.5, 0.4]);
      if (p) s.buckle(p, 1.9);
    },
  },
  spats: {
    last: { toe: "almond", sole: 1.3, rise: 1, spring: 0.7, top: BOOT },
    make(s) {
      s.shaft(1.8, [1.4, 1.4]).upper(shoe(1));
      leatherSole(s, 1.3);
      s.paint();
      // white cloth over the ankle and the top of the shoe, buttoned up the side
      const { g, leg } = s;
      const over = s.all.where((x, y, i) => g.mat[i] === M.shoe && (g.dy(y) < leg.joints[2][1] - 1 || false) && x >= 0);
      over.each((_x, _y, i) => { g.mat[i] = M.pale; });
      s.panel((u, q) => u < 0.68 - 0.1 * q * q && u > 0.16, { mat: M.pale, seam: LINE });
      s.seam([{ t: 1.81, round: -58 }, { t: 1.97, round: -56 }]);
      for (const t of [1.84, 1.89, 1.94]) s.stud({ t, round: -68 }, M.ink, 0.6);
      belt(s, 1.985, 1, M.ink);
    },
  },
  oxfordheels: {
    last: { toe: "almond", sole: 1, rise: 6, spring: 0.6, top: SMART, open: [0.43, 2.7] },
    make(s, c) {
      c.sock(1.9);
      s.foot(false, { mat: M.sock }).upper(shoe(0.9));
      arched(s, 1);
      s.heel({ mat: M.wood, tone: SHADE }, { top: [3.2, 3.1], tip: [2.3, 2.3], curve: 1, shift: 0.6 });
      s.paint();
      s.panel(cap(0.8, 0.03), { mat: M.accent, seam: LINE });
      s.panel(heelPiece(0.17, 0.08), { mat: M.accent, seam: LINE });
      s.seam([[0.61, 0], [0.6, 0.24], [0.54, 0.5], [0.46, 0.98]], { both: true });
      holes(s, [[0.82, -0.5], [0.8, 0], [0.82, 0.5]], 7);
      s.laces([[0.43, 0], [0.495, 0], [0.56, 0]], 1.8, { cord: M.ink, w: 0.7, bow: true });
      stacked(s);
    },
  },
  peeptoes: {
    last: { toe: "round", sole: 1.6, rise: 8.2, spring: 0.5, top: COURT, open: [0.68, 3.9], to: 0.92 },
    make(s) {
      s.foot(true).upper(shoe(0.9), { mat: M.pale, tone: SHADE });
      arched(s, 1.6, { mat: M.shoe, tone: SHADE });
      s.heel(shoe(0.6), { top: [2.8, 2.7], tip: [1.2, 1.2], curve: 2, shift: 0.9 });
      s.paint();
      trim(s);
      s.panel((u, q) => u > 0.74 && u < 0.79 && Math.abs(q) < 0.9, { mat: M.accent, seam: DEEP });
    },
  },
  anklestraps: {
    last: { toe: "point", sole: 0.8, rise: 8.8, spring: 0.5, long: 1.03, top: COURT, open: [0.7, 3.8] },
    make(s) {
      s.foot(false).upper(shoe(0.9), { mat: M.pale, tone: SHADE });
      arched(s, 0.8);
      stiletto(s);
      s.anklet(strapLook(M.shoe, 0.7), 5.4, 1.4);
      s.paint();
      trim(s);
      ankleBuckle(s, 5.4);
    },
  },
  coneheels: {
    last: { toe: "square", sole: 1, rise: 6.4, spring: 0.5, top: COURT, open: [0.68, 4] },
    make(s) {
      s.foot(false).upper(shoe(0.6), { mat: M.pale, tone: SHADE });
      arched(s, 1);
      // a heel shaped like a cone, in the second colour
      s.heel({ mat: M.accent, shine: 0.7 }, { top: [4.2, 4], tip: [1, 1], shift: 0.6 });
      s.paint();
      trim(s);
      s.panel(cap(0.86, 0), { mat: M.accent, seam: DEEP });
    },
  },
  strappymules: {
    last: { ...FLAT, toe: "square", sole: 0.8, rise: 4.6, spring: 0.5 },
    make(s) {
      onSole(s, { mat: M.leather }, { out: 0.2, high: () => 0.1, under: (u) => Math.max(0, s.bed(u) - 0.9) });
      s.heel(shoe(0.6), { top: [2.5, 2.4], tip: [1, 1], curve: 2, shift: 1 });
      const list = [0.73, 0.64].map((u) => s.strap(strapLook(M.shoe, 0.6), (q) => u - 0.02 * q * q, { wide: 0.8, off: 0.7 }));
      s.paint();
      list.forEach((x) => s.under(x));
    },
  },
  bowheels: {
    last: { toe: "point", sole: 0.8, rise: 7.2, spring: 0.5, long: 1.04, top: COURT, open: [0.68, 3.8] },
    make(s) {
      s.foot(false).upper(shoe(1), { mat: M.pale, tone: SHADE });
      arched(s, 0.8);
      s.heel(shoe(0.6), { top: [2.6, 2.5], tip: [0.9, 0.9], curve: 2.4, shift: 1.1 });
      s.paint();
      trim(s);
      s.bow([0.76, 0], M.accent, 1.7);
    },
  },
  tieheels: {
    last: { ...FLAT, toe: "almond", sole: 0.8, rise: 7.8, spring: 0.5 },
    make(s, c) {
      onSole(s, { mat: M.leather }, { out: 0.15, high: () => 0.1, under: (u) => Math.max(0, s.bed(u) - 0.9) });
      s.heel(shoe(0.6), { top: [2.9, 2.8], tip: [2, 2], curve: 1, shift: 0.7 });
      const toe = s.strap(strapLook(), (q) => 0.69 - 0.03 * q * q, { wide: 0.9, off: 0.7 });
      s.paint();
      s.under(toe);
      // thin ties wound up the shin
      const ts = [1.97, 1.84, 1.71, 1.58, 1.46];
      for (let i = 0; i < ts.length - 1; i++) for (const f of [1, -1]) thong(s, c, ts[i], ts[i + 1], f);
      ring(s, c, 1.43, 1.4);
    },
  },

  // boots
  furhikers: {
    last: { toe: "wide", sole: 3.4, rise: 1, spring: 1, full: 0.7, top: HARD },
    make(s, c) {
      s.shaft(1.7, [1.8, 1.7]).upper(shoe(0.5));
      s.sole({ mat: M.sole }, { out: 1, high: () => 0.7, under: (u) => 1 * Math.max(0, (u - 0.78) / 0.22) ** 2 });
      s.paint();
      treads(s, 12, 1.8);
      s.panel(cap(0.8, 0.04), { mat: M.accent, seam: DEEP });
      s.panel(heelPiece(0.18, 0.1), { mat: M.accent, seam: DEEP });
      bootSeams(s, 1.7);
      s.laces(upTo([0.5, 0.58], [1.77, 1.83, 1.89, 1.95]), 2.5, { cord: M.jewel, cross: true, eyes: M.metal });
      cuff(s, c, 1.665, 0.085, M.fur, { ease: 3.2, fur: true });
      furry(s, (u, q) => u > 0.38 && u < 0.46 && Math.abs(q) < 0.34);
    },
  },
  strapboots: {
    last: { toe: "almond", sole: 1.3, rise: 1.2, spring: 0.7, top: BOOT },
    make(s) {
      s.shaft(1.76, [1.2, 1.3]).upper(shoe(0.9));
      leatherSole(s, 1.3);
      s.paint();
      // one long strap wound round the ankle
      s.seam([[0.52, 0.98], [0.56, 0.4], [0.52, 0]], { both: true });
      belt(s, 1.955, 2, M.shoe);
      buckleShaft(s, 1.955, -48);
      s.seam([{ t: 1.77, round: 10 }, { t: 1.9, round: 34 }, { t: 1.97, round: 40 }]);
      tab(s, 1.76);
    },
  },
  zipboots: {
    last: { toe: "point", sole: 1.1, rise: 2.6, spring: 0.6, top: BOOT },
    make(s) {
      s.shaft(1.7, [0.9, 1]).upper(shoe(0.8));
      arched(s, 1.1, { mat: M.wood, tone: SHADE }, 0.4);
      s.heel({ mat: M.wood, tone: DEEP }, { top: [3.4, 3.4], tip: [2.9, 2.9], shift: 0.5 });
      s.paint();
      zip(s, 1.72, 1.96, s.R.legs.indexOf(s.leg) ? 58 : -58);
      s.seam([{ t: 1.71, round: 180 }, { t: 1.97, round: 180 }]);
      stacked(s);
    },
  },
  engineer: {
    last: { toe: "wide", sole: 2.2, rise: 1.4, spring: 0.6, full: 0.4, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.44, [1.9, 1.8], { straight: 0.7 }).upper(shoe(0.8));
      s.sole(DARK, { out: 0.8, high: () => 0.4, under: (u) => (u > 0.3 && u < 0.44 ? 1.6 : 0), steps: 60 });
      s.paint();
      welt(s, M.straw);
      // no laces: a strap over the instep and one at the top
      belt(s, 1.95, 2.4, M.shoe);
      buckleShaft(s, 1.95, -36);
      belt(s, 1.5, 2.2, M.shoe);
      buckleShaft(s, 1.5, -60);
      edgeBand(s, c, 1.44, 0.02);
      s.seam([{ t: 1.46, round: 90 }, { t: 1.97, round: 92 }]);
      s.seam([{ t: 1.46, round: -90 }, { t: 1.97, round: -92 }]);
      ankleFolds(s, c);
    },
  },
  logger: {
    last: { toe: "round", sole: 2.4, rise: 2.6, spring: 0.7, full: 0.4, top: HARD },
    over: true,
    make(s, c) {
      s.shaft(1.56, [1.5, 1.5]).upper(shoe(0.4));
      s.sole(DARK, { out: 0.8, high: () => 0.5, under: (u) => (u > 0.27 && u < 0.46 ? 3 * Math.sin(((u - 0.27) / 0.19) * Math.PI) ** 0.6 : 0), steps: 70 });
      s.paint();
      treads(s, 13, 1.2, LINE);
      welt(s, M.straw);
      bootSeams(s, 1.56, { counter: 0.2 });
      laced(s, 1.56, M.accent, { eyes: M.metal, round: 42 });
      // a fringed leather tongue over the lowest laces
      s.panel((u, q) => u > 0.56 && u < 0.7 && Math.abs(q) < 0.36 && (u < 0.66 || Math.floor((q + 1) * 14) % 2 === 0), { mat: M.leather, seam: DEEP });
      cuff(s, c, 1.545, 0.045, M.leather, { ease: 1.9, tone: SHADE });
    },
  },
  duck: {
    last: { toe: "wide", sole: 1.6, spring: 0.6, full: 0.6, top: HARD },
    make(s, c) {
      s.shaft(1.64, [1.6, 1.6]).upper(shoe(0.4));
      s.sole({ mat: M.gum }, { out: 0.5, high: () => 0.6 });
      s.paint();
      // rubber round the foot, leather above it
      s.panel((u, q) => u > 0.62 || Math.abs(q) > 0.6 || u < 0.12, { mat: M.leather, seam: LINE });
      if (s.fine) { s.g.texture(s.where((u) => u > 0.8), M.leather, (_x, _y, px, py) => ((px + py) % 3 === 0 ? -34 : 0)); treads(s, 20, 1); }
      s.seam([[0.62, 0.5], [0.7, 0.56], [0.86, 0.46], [0.92, 0.2], [0.925, 0]], { both: true });
      for (const f of [1, -1]) s.seam([{ t: 1.65, round: f * 44 }, { t: 1.95, round: f * 40 }], { thread: M.straw });
      s.laces(upTo([0.5, 0.57], [1.68, 1.75, 1.82, 1.89, 1.95]), 2.3, { cord: M.leather, eyes: M.metal });
      cuff(s, c, 1.625, 0.04, M.leather, { ease: 1.8 });
    },
  },
  westernankle: {
    last: { toe: "point", sole: 1.1, rise: 3.2, spring: 0.9, long: 1.03, top: BOOT },
    make(s, c) {
      s.shaft(1.72, [1.6, 1.6]).upper(shoe(0.3));
      arched(s, 1.1, { mat: M.wood, tone: SHADE }, 0.4);
      s.heel({ mat: M.wood, tone: SHADE }, { top: [3.3, 3.2], tip: [2.6, 2.6], shift: 0.9 });
      s.paint();
      suede(s);
      scallop(s, c, 1.72);
      // a harness with rings
      belt(s, 1.93, 1.5, M.accent);
      s.stud({ t: 1.935, round: -50 }, M.metal, 1.3);
      s.stud({ t: 1.935, round: 50 }, M.metal, 1.3);
      s.seam([[0.6, 0.02], [0.72, 0.2], [0.84, 0.02]], { both: true, thread: M.straw });
      stacked(s);
    },
  },
  anklerain: {
    last: { toe: "round", sole: 2, rise: 0.7, spring: 0.5, full: 0.6, top: HARD },
    make(s, c) {
      s.shaft(1.72, [2.1, 1.9], { straight: 0.5 }).upper(shoe(1));
      s.sole({ mat: M.sole }, { out: 0.7, high: () => 1.2, under: (u) => (u > 0.3 && u < 0.42 ? 0.9 : 0) });
      s.paint();
      gore(s, 1.735, 1.9);
      edgeBand(s, c, 1.72, 0.03, M.accent);
      tab(s, 1.72);
      s.panel(cap(0.84, 0.04), { seam: DEEP });
      groove(s, 1.2, { stripe: M.accent });
    },
  },
  chunkychelsea: {
    last: { toe: "wide", sole: 4.4, rise: 1, spring: 1, full: 0.5, top: HARD },
    make(s) {
      s.shaft(1.7, [1.5, 1.6]).upper(shoe(0.9));
      s.sole({ mat: M.sole }, { out: 1.2, high: (u) => 0.6 + 1.2 * clamp((u - 0.84) / 0.1, 0, 1), under: (u) => (u > 0.32 && u < 0.44 ? 1.8 : 0) + 1.2 * Math.max(0, (u - 0.78) / 0.22) ** 2, steps: 70 });
      s.paint();
      treads(s, 8, 2.2);
      gore(s, 1.72, 1.965);
      tab(s, 1.7);
      s.seam([[0.34, 0.5], [0.42, 0.7], [0.44, 0.98]], { both: true });
    },
  },
  slouch: {
    last: { toe: "almond", sole: 1, rise: 3.4, spring: 0.5, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.42, [3, 2.6], { straight: 0.3 }).upper(shoe(0.2));
      arched(s, 1);
      s.heel(shoe(0.3), { top: [3, 2.9], tip: [2.5, 2.5], shift: 0.5 });
      s.paint();
      suede(s);
      slump(s, c, 1.42, 8);
    },
  },
  sockboots: {
    last: { toe: "point", sole: 0.8, rise: 7.6, spring: 0.5, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.56, [0.6, 0.6]).upper(shoe());
      arched(s, 0.8);
      s.heel(shoe(0.4), { top: [2.7, 2.6], tip: [1.1, 1.1], curve: 2, shift: 1 });
      s.paint();
      // stretch knit, ribbed at the top
      if (s.fine) s.grainOf((x, y) => ((x + ((y >> 1) % 2) * 2) % 4 === 0 ? -34 : 0));
      cuff(s, c, 1.55, 0.07, M.shoe, { ease: 0.9, ribs: true });
      ankleFolds(s, c);
    },
  },
  gogo: {
    last: { toe: "square", sole: 1.2, rise: 3.4, spring: 0.5, full: 0.2, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.2, [1.6, 1.4], { straight: 0.5 }).upper(shoe(1));
      arched(s, 1.2, { mat: M.shoe, tone: SHADE }, 0.4);
      s.heel(shoe(0.8), { top: [3.6, 3.5], tip: [3.4, 3.4], shift: 0.2 });
      s.paint();
      edgeBand(s, c, 1.2, 0.05, M.accent);
      belt(s, 1.94, 1.8, M.accent);
      s.seam([{ t: 1.28, round: 0 }, { t: 1.9, round: 0 }], { tone: SHADE });
      s.panel(cap(0.84, 0.02), { mat: M.accent, seam: DEEP });
    },
  },
  buttoned: {
    last: { toe: "point", sole: 0.9, rise: 5, spring: 0.6, top: BOOT },
    over: true,
    make(s, c) {
      s.shaft(1.5, [0.9, 0.9]).upper({ mat: M.accent, shine: 0.3 });
      arched(s, 0.9);
      s.heel({ mat: M.wood, tone: SHADE }, { top: [2.9, 2.8], tip: [2.1, 2.1], curve: 1.8, shift: 0.7 });
      s.paint();
      // a dark foot under a cloth top, buttoned up the outside
      s.panel(() => true, { mat: M.shoe });
      s.seam([{ t: 1.51, round: -40 }, { t: 1.72, round: -52 }, { t: 1.97, round: -46 }]);
      for (let i = 0; i < 8; i++) s.stud({ t: 1.54 + i * 0.056, round: -52 - Math.sin(i) * 3 }, M.metal, 0.55);
      edgeBand(s, c, 1.5, 0.02, M.shoe);
      holes(s, [[0.6, -0.9], [0.66, 0], [0.6, 0.9]], 8);
    },
  },
} satisfies Partial<Record<ShoeKind, Spec>>;

export type MoreKind = keyof typeof MORE;

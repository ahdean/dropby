/**
 * Shoes: what each kind is made of. Every one is built on a last (last.ts):
 * its toe, its heel's height and its sole come first, then the upper or its
 * straps, a boot's shaft, and the seams, laces, buckles and studs on it. The
 * pieces they share are in shoe-parts.ts, and more designs in shoes-more.ts.
 */
import type { ShoeKind, ShoeP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp, type Art } from "./canvas";
import { easeBy, limbShape, on, type Leg, type Rig } from "./rig";
import { M, footFrame } from "./body";
import { Last, liftOf, type Spot } from "./last";
import { MORE, type MoreKind } from "./shoes-more";
import { ankleBuckle, ankleFolds, apron, arched, belt, BOOT, bootSeams, buckleOn, buckleShaft, canvas, cap, COURT, cuff, DARK, edgeBand, FLAT, footbed, foxing, gore, groove, HARD, heelLine, heelPiece, holes, jute, leatherSole, onSole, patch, riding, ring, saddle, scallop, shoe, SLIP, SMART, stacked, stiletto, strapLook, stripe, suede, sweep, tab, thinSole, thong, TRAINER, treads, trim, upTo, welt, WHITE, wing, wound, zip, type Spec } from "./shoe-parts";

// --- the shoes ---

const FIRST: Record<Exclude<ShoeKind, MoreKind>, Spec> = {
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

// --- putting them on ---

const SHOE: Record<ShoeKind, Spec> = { ...FIRST, ...MORE };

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

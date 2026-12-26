/**
 * The pieces shoes are made of: how high an upper stands, soles and their
 * treads, seams, straps, buckles, zips and cuffs. Used by every design in
 * shoes.ts and shoes-more.ts.
 */
import { BASE, DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp, type Art } from "./canvas";
import { easeBy, limbShape, on, type Leg } from "./rig";
import { M } from "./body";
import { Last, type LastP, type Spot } from "./last";

export type Rows = NonNullable<LastP["top"]>;

export interface Ctx {
  g: Art;
  leg: Leg;
  man: boolean;
  fine: boolean;
  /** A sock, up to a place on the shin (2 the ankle, 1 the knee). */
  sock: (to: number, mat?: number) => void;
}
export interface Spec {
  last: LastP;
  /** Worn over trousers that aren't too wide. */
  over?: boolean;
  make: (s: Last, c: Ctx) => void;
}

// --- shapes that several share ---

/** How high the upper stands over the sole, from the heel to the toe. */
export const TRAINER: Rows = [[0, 9.4], [0.05, 9], [0.18, 7], [0.28, 7.8], [0.36, 11.4], [0.44, 10.6], [0.56, 8.4], [0.7, 6.4], [0.84, 5.4], [0.93, 4.4], [1, 2.6]];
export const SLIP: Rows = [[0, 8.4], [0.06, 7.8], [0.2, 5.8], [0.34, 6.6], [0.46, 8.4], [0.56, 7.6], [0.7, 6], [0.84, 5], [0.93, 4.1], [1, 2.4]];
export const SMART: Rows = [[0, 8.4], [0.06, 7.8], [0.2, 6], [0.3, 7.2], [0.38, 9.8], [0.48, 8.8], [0.6, 7], [0.72, 5.5], [0.85, 4.6], [0.94, 3.7], [1, 2]];
export const COURT: Rows = [[0, 8.2], [0.05, 7.7], [0.18, 5.4], [0.34, 4], [0.5, 3.6], [0.64, 4.4], [0.74, 4.8], [0.86, 4], [0.95, 3], [1, 1.6]];
/** The foot of a boot: closed all over, its top hidden under the shaft. */
export const BOOT: Rows = [[0, 17], [0.1, 17], [0.26, 16], [0.36, 13.4], [0.46, 10.4], [0.58, 8], [0.7, 6.5], [0.84, 5.6], [0.93, 4.6], [1, 2.6]];
export const HARD: Rows = [[0, 17], [0.1, 17], [0.26, 16], [0.36, 13.6], [0.46, 10.6], [0.58, 8.4], [0.7, 7.1], [0.84, 6.6], [0.93, 5.6], [1, 3.2]];

export const WHITE = { mat: M.sole, edge: DEEP };
export const DARK: { mat: number; tone: number } = { mat: M.ink, tone: SHADE };
export const shoe = (shine = 0) => ({ mat: M.shoe, shine });

/** The line where a toe cap starts: straight across, bowed back over the top, or a wing's points. */
export const cap = (u0: number, bow = 0.05) => (u: number, q: number) => u > u0 + bow * q * q;
export const heelPiece = (u0: number, slant = 0.08) => (u: number, q: number) => u < u0 + slant * Math.abs(q) ** 1.5;
export const wing = (u: number, q: number) => u > 0.71 + 0.16 * Math.sin(Math.min(1, Math.abs(q) * 1.5) * Math.PI * 0.62) - 0.34 * Math.max(0, Math.abs(q) - 0.62);

/** Rubber round the foot of a trainer: a groove or a coloured stripe along it. */
export function foxing(s: Last, high: number, o: { mat?: number; stripe?: number; bumper?: number; out?: number } = {}) {
  s.sole({ mat: o.mat ?? M.sole, edge: LINE }, { out: o.out ?? 0.55, high: (u) => high + (o.bumper ?? 0) * clamp((u - 0.8) / 0.12, 0, 1) });
}
export function groove(s: Last, high: number, o: { stripe?: number; below?: number } = {}) {
  const at = (u: number, h: number, a: number, b: number) => h - s.bed(u) > a && h - s.bed(u) < b;
  if (!s.fine) return;
  if (o.stripe !== undefined) s.panel((u, h) => at(u, h, high - 1.3, high - 0.75), { part: "sole", mat: o.stripe, tone: BASE });
  else s.panel((u, h) => at(u, h, high - 1.25, high - 0.85), { part: "sole", tone: SHADE });
  s.panel((_u, h) => h < (o.below ?? 0.9), { part: "sole", tone: SHADE });
}
/** Treads cut into the edge of a thick sole. */
export function treads(s: Last, n: number, high: number, deep = DEEP) {
  if (!s.fine) return;
  s.panel((u, h) => h < high && (((u * n) % 1) + 1) % 1 < 0.42, { part: "sole", tone: deep });
}
/** The row of stitches round a welt. */
export function welt(s: Last, thread: number) {
  if (s.g.S < 1.5) return;
  s.where((u, h) => h > s.bed(u) - 1 && h < s.bed(u) - 0.4, "sole").each((x, y, i) => {
    if (s.g.tone[i] !== LINE && x % 3 !== 0) { s.g.mat[i] = thread; s.g.tone[i] = SHADE; s.g.tex[i] = 0; }
  });
}
/** Plaited straw round a sole. */
export function jute(s: Last) {
  if (!s.fine) return;
  const { g } = s;
  s.where(() => true, "sole").each((x, y, i) => {
    if (g.tone[i] === LINE) return;
    const row = Math.floor(y / (g.S > 1.5 ? 4 : 2));
    if (y % (g.S > 1.5 ? 4 : 2) === 0) { g.tone[i] = DEEP; g.tex[i] = 0; } else if ((((x + (row % 2 ? y : -y)) % 4) + 4) % 4 === 0) { g.tone[i] = SHADE; g.tex[i] = 0; }
  });
}
/** The weave of canvas, and the nap of suede. */
export const canvas = (s: Last) => s.g.S > 1.5 && s.grainOf((x, y) => ((x + y) % 2 ? -9 : 0));
export const suede = (s: Last) => s.fine && s.grainOf((x, y) => { const r = hash(x, y); return r < 0.2 ? -15 : r > 0.88 ? 13 : 0; });

/** Small round holes along a line. */
export function holes(s: Last, spots: readonly Spot[], n: number) {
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
export const arched = (s: Last, thick: number, mat = DARK, out = 0.15) => s.sole(mat, { out, high: () => 0.15, under: (u) => Math.max(0, s.bed(u) - thick) });

/** Laces from the top of the foot up the front of a boot. */
export const upTo = (us: readonly number[], ts: readonly number[]): Spot[] => [...ts.map((t): Spot => ({ t, round: 0 })), ...us.map((u): Spot => [u, 0])];
/** The seams of a laced boot: the front panels, and the back stay. */
export function bootSeams(s: Last, top: number, o: { front?: number; back?: boolean; counter?: number } = {}) {
  s.seam([[0.62, 0], [0.61, 0.2], [0.55, 0.42], [0.47, 0.5], [0.42, 0.56]], { both: true });
  if (o.counter) s.panel(heelPiece(o.counter, 0.1), { seam: DEEP });
  if (o.back) s.seam([{ t: top + 0.02, round: 180 }, { t: 1.97, round: 180 }]);
}
/** A padded or folded top edge of a boot. */
export function cuff(s: Last, c: Ctx, top: number, high: number, mat: number, o: { ease?: number; tone?: number; ribs?: boolean; fur?: boolean } = {}) {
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
export function onSole(s: Last, look: { mat: number; tone?: number }, o: Parameters<Last["sole"]>[1] = {}) {
  s.foot(true).sole({ edge: DEEP, ...look }, { out: 0.7, high: () => 0.1, ...o }).insole({ mat: look.mat, tone: Math.max(SHADE, (look.tone ?? BASE) - 1), edge: SHADE }, o.out ?? 0.7);
}
export const strapLook = (mat = M.shoe, shine = 0.3) => ({ mat, shine, edge: DEEP, thin: true });
/** The last of a sandal: just longer than the foot. */
export const FLAT = { long: 0.905, back: 7.9 };

/** The line of a strap round the back of the heel and down to the sole on each side. */
export const heelLine = (f: number, q: number) => (u: number) => f * lerp(q, 1, clamp((u - 0.03) / 0.25, 0, 1) ** 1.3);

// --- pieces ---

/** A leather sole with a low stacked heel. */
export function leatherSole(s: Last, thick = 1.1) {
  s.sole({ mat: M.wood, tone: SHADE, edge: DEEP }, { out: 0.45, high: () => 0.35, under: (u) => Math.max(0.7 * Math.max(0, (u - 0.76) / 0.24) ** 2, s.bed(u) - thick) });
  s.heel({ mat: M.wood, tone: DEEP }, { top: [4.1, 4.3], tip: [4, 4.2], shift: 0, back: 0 });
}
export function thinSole(s: Last) {
  s.sole(DARK, { out: 0.2, high: () => 0.1 });
}
export const stiletto = (s: Last) => s.heel(shoe(0.6), { top: [2.6, 2.5], tip: [0.62, 0.62], curve: 2.6, shift: 1.2 });

/** The binding round the opening of a low-cut shoe. */
export function trim(s: Last) {
  if (!s.fine) return;
  const { g } = s;
  s.where((_u, q) => Math.abs(q) < 0.12).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = Math.min(LIGHT, g.tone[i] + 1); g.tex[i] = 0; } });
}
/** The lines of a stacked heel. */
export function stacked(s: Last) {
  if (s.g.S > 1.5) s.panel((_u, h) => (((h + 0.3) % 1.5) + 1.5) % 1.5 < 0.5, { part: "heel", tone: DEEP });
}
/** The raised seam round the top of a moccasin. */
export function apron(s: Last, from: number) {
  s.seam([[from - 0.2, 0.44], [from, 0.5], [0.74, 0.52], [0.85, 0.42], [0.905, 0.2], [0.91, 0]], { both: true });
  // the light along its edge
  if (!s.fine) return;
  const { g } = s;
  for (const f of [1, -1]) s.trace([[from - 0.1, f * 0.38], [0.74, f * 0.42], [0.83, f * 0.32], [0.88, f * 0.14]], 0.8).each((_x, _y, i) => { if (g.mat[i] === M.shoe && g.tone[i] === BASE) g.tex[i] = 40; });
}
/** The strap over the front of a loafer, with its slot. */
export function saddle(s: Last, a: number, b: number, slot: boolean) {
  const { g } = s;
  s.panel((u, q) => u > a - 0.04 * q * q && u < b - 0.06 * q * q, { seam: LINE });
  if (slot && s.fine) {
    const m = s.trace([[(a + b) / 2 - 0.008, 0.22], [(a + b) / 2, 0], [(a + b) / 2 - 0.008, -0.22]], 1).and(s.all);
    m.each((_x, _y, i) => { if (g.mat[i] === M.shoe) { g.tone[i] = LINE; g.tex[i] = 0; } });
  }
}
/** A line of another colour lying on the upper. */
export function sweep(s: Last, spots: readonly Spot[], mat: number, w: number) {
  const { g } = s;
  s.trace(spots, w).and(s.of("upper")).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.mat[i] = mat; g.tone[i] = Math.max(SHADE, g.tone[i]); } });
}
/** A stripe along the middle of a strap. */
export function stripe(s: Last, part: number, half: number, mat: number) {
  if (s.fine) s.across(part, (a) => Math.abs(a) < half, mat);
}
/** A buckle at the outer end of a strap. */
export function buckleOn(s: Last, part: number, size = 1.3) {
  const p = s.strapAt(part, 0.24) ?? s.strapAt(part, 0.76);
  if (p) s.buckle(p, size);
}
/** A small buckle on the outside of a strap round the ankle. */
export function ankleBuckle(s: Last, up: number) {
  const { leg } = s;
  const a = leg.joints[2];
  const tx = leg.toe ?? leg.side;
  if (s.fine) s.buckle([a[0] + tx * lerp(3.4, -0.4, leg.foot) * s.k, a[1] - (up - 0.5) * s.k], 1.15);
}
/** The edge of the insole that shows beside the foot. */
export function footbed(s: Last) {
  if (!s.fine) return;
  s.panel((u, h) => h > s.bed(u) - 0.35, { part: "sole", tone: LIGHT });
}
/** A strap round the shaft of a boot. */
export function belt(s: Last, t: number, w: number, mat: number) {
  const { g, leg } = s;
  const m = g.stroke([on(leg, t, 14), on(leg, t + 0.012, 0), on(leg, t, -14)], w).and(s.all).where((x, y) => s.past(g.dx(x), g.dy(y)) < 0);
  g.paint(m, mat, { line: false });
  g.shade(g.away(m, 0, 0.8), mat, SHADE);
  g.shade(m.shift(0, g.px(0.5, 1)).minus(m), M.shoe, DEEP);
}
export function buckleShaft(s: Last, t: number, round: number) {
  const p = s.spotAt({ t: t + 0.006, round }) ?? s.spotAt({ t: t + 0.006, round: -round });
  if (p) s.buckle(p, 1.5);
}
/** Elastic let into the sides of a boot. */
export function gore(s: Last, a: number, b: number) {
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
export function tab(s: Last, top: number) {
  const { g, leg, R } = s;
  const p = s.shaftAt(top, 180);
  if (!s.fine) return;
  const q = R.rear ? p : [p[0] + (leg.toe ?? leg.side) * 0.6, p[1]];
  const m = g.mask([[q[0] - 1.1, q[1] - 2], [q[0] + 1.1, q[1] - 2], [q[0] + 1.1, q[1] + 2.4], [q[0] - 1.1, q[1] + 2.4]]);
  g.paint(R.rear ? m : m.where((_x, _y, i) => g.mat[i] === 0), M.shoe, { lineTone: LINE });
}
/** A zip up a boot. */
export function zip(s: Last, a: number, b: number, round: number) {
  if (!s.fine) return;
  const { g } = s;
  s.seam([{ t: a, round: round + 7 }, { t: b, round: round + 7 }]);
  s.trace([{ t: a, round }, { t: b, round }], 0.8).and(s.all).each((_x, y, i) => { if (g.tone[i] !== LINE) { g.mat[i] = y % 2 ? M.metal : M.ink; g.tone[i] = BASE; g.tex[i] = 0; } });
}
/** A round patch on the side of a shaft. */
export function patch(s: Last, c: Ctx, at: { t: number; round: number }, r: number, mat: number) {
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
export function scallop(s: Last, c: Ctx, top: number) {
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
export function edgeBand(s: Last, c: Ctx, top: number, high: number, mat: number = M.shoe) {
  const { g, leg } = c;
  const m = s.all.where((x, y) => g.dy(y) < on(leg, top + high)[1] + Math.abs(g.dx(x) - on(leg, top + high)[0]) * -0.04 + 1.4);
  m.each((_x, _y, i) => { if (g.tone[i] !== LINE && g.tone[i] !== DEEP) { g.mat[i] = mat; g.tone[i] = Math.min(LIGHT, g.tone[i] + 1); g.tex[i] = 0; } });
  g.rim(m, 1).where((_x, y) => y >= m.y1 - g.px(1.2, 1)).each((_x, _y, i) => { if (g.tone[i] !== LINE) { g.tone[i] = DEEP; g.tex[i] = 0; } });
}
/** Soft folds where a tall boot bends at the ankle. */
export function ankleFolds(s: Last, c: Ctx) {
  const { g, leg } = c;
  if (!s.fine) return;
  for (const [t, a, b] of [[1.86, 0.9, -0.1], [1.92, -0.9, 0.2], [1.8, -0.8, -0.1]] as const) {
    const r = 6;
    const m = g.stroke([on(leg, t, a * r), on(leg, t + 0.026, ((a + b) / 2) * r), on(leg, t + 0.03, b * r)], [1.6, 1.1, 0.3]).and(s.all);
    m.each((_x, _y, i) => { if (g.mat[i] === M.shoe && g.tone[i] >= BASE) { g.tone[i] = SHADE; g.tex[i] = 0; } });
  }
}
/** A riding boot: a strap at the top and one over the instep, the knee side cut a little higher. */
export function riding(s: Last, c: Ctx, top: number) {
  edgeBand(s, c, top, 0.05);
  ankleFolds(s, c);
  s.seam([{ t: top + 0.1, round: -90 }, { t: 1.97, round: -92 }]);
  s.seam([{ t: top + 0.1, round: 90 }, { t: 1.97, round: 92 }]);
  belt(s, 1.94, 1.5, M.shoe);
  buckleShaft(s, 1.94, -40);
  buckleShaft(s, top + 0.045, -62);
}
/** Cloth wound round the shin, over and over. */
export function wound(s: Last, c: Ctx, top: number) {
  const { g, leg } = c;
  const m = s.all.where((x, y) => s.past(g.dx(x), g.dy(y)) < -0.5).where((_x, _y, i) => g.mat[i] === M.shoe);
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
export function thong(s: Last, c: Ctx, a: number, b: number, f: number) {
  const { g, leg } = c;
  const bare = g.where(M.skin);
  const m = g.stroke([on(leg, a, f * 11), on(leg, (a + b) / 2 + 0.01, 0), on(leg, b, -f * 11)], 1.5).and(bare).where((x, y) => near(g, leg, x, y));
  g.cast(m, 0.3, 0.9, M.skin);
  g.paint(m, M.shoe, { line: false });
  g.shade(g.away(m, 0.5, 0.7), M.shoe, g.S > 1.5 ? DEEP : SHADE);
  s.all = s.all.or(m);
}
export function ring(s: Last, c: Ctx, t: number, w: number) {
  const { g, leg } = c;
  const m = g.stroke([on(leg, t - 0.01, 12), on(leg, t + 0.012, 0), on(leg, t - 0.01, -12)], w).where((x, y, i) => (g.mat[i] === M.skin || g.mat[i] === M.shoe) && near(g, leg, x, y));
  g.cast(m, 0.2, 0.9, M.skin);
  g.paint(m, M.shoe, { line: g.lw > 1 });
  s.all = s.all.or(m);
}
/** Whether a pixel is by this leg's shin (not the other's). */
export const near = (g: Art, leg: Leg, x: number, y: number) => {
  const [a, b] = [leg.joints[1], leg.joints[2]];
  const [u, v] = [b[0] - a[0], b[1] - a[1]];
  const f = clamp(((g.dx(x) - a[0]) * u + (g.dy(y) - a[1]) * v) / (u * u + v * v || 1), 0, 1);
  return Math.hypot(g.dx(x) - a[0] - u * f, g.dy(y) - a[1] - v * f) < 13;
};

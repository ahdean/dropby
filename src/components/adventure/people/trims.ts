/**
 * What makes one top different from the next: blocks and bands of colour,
 * figures on the chest, how it's closed (a slanted zip, toggles, a drawcord),
 * how it's shaped (a peplum, a twist, crossed straps down the back) and what's
 * sewn on it. Each is put on the same place of the garment from the front, the
 * side and behind.
 */
import { DEEP, LIGHT, LINE, SHADE, hash, lerp, oval, smooth, type Art, type Mask, type P, type Pt } from "./canvas";
import { button, flap, fold, fur } from "./cloth";
import { around, has, type Outfit } from "./fit";
import type { Place } from "./prints";
import { M } from "./body";
import { limbT, on, sidesOf, wide, type Arm, type Profile, type Rig } from "./rig";

type On = (a: number, y: number) => P;
const line = (...pts: readonly P[]) => smooth(pts as unknown as Pt[], false);

/** Which side of the page the second colour of a top in two halves is on. */
const half = (R: Rig) => (R.rear ? -1 : 1);
/** How far down the body the bands of a striped chest are: from, high, and in which colour. */
const BANDS = [[0, 5, M.accent], [6.6, 2.4, M.jewel], [10.6, 5, M.accent]] as const;

/** Blocks of colour on the body, over its print and under everything that's sewn on. */
export function blocks(g: Art, R: Rig, o: Outfit, body: Mask, F: On, place: (x: number, y: number) => Place) {
  const { mat } = o;
  const m = R.m;
  if (has(o, "vyoke")) {
    // a yoke that comes to a point in the middle, front and back
    const edge = [F(1.2, m.shoulder + 9), F(0.5, lerp(m.shoulder + 9, m.chest + 9, 0.56)), F(0, m.chest + 9), F(-0.5, lerp(m.shoulder + 9, m.chest + 9, 0.56)), F(-1.2, m.shoulder + 9)];
    g.recolour(g.mask([R.T(-80, m.neck - 24), R.T(80, m.neck - 24), R.T(80, m.shoulder + 6), ...edge, R.T(-80, m.shoulder + 6)]).and(body), mat, M.accent);
    g.shade(g.stroke(edge, 0.9).and(body), [mat, M.accent], DEEP);
  }
  if (has(o, "bands")) for (const [from, high, to] of BANDS) g.recolour(body.where((x, y) => { const d = place(g.dx(x), g.dy(y)).v - m.chest - 1; return d > from && d < from + high; }), mat, to);
  if (has(o, "split")) {
    const s = half(R);
    // (from the side it's all the nearer half)
    g.recolour(R.aside ? body.where(() => sidesOf(R)[0] === s) : body.where((x, y) => (g.dx(x) - R.C(0, g.dy(y))[0]) * s > 0), mat, M.accent);
    if (!R.aside) g.shade(g.stroke(line(R.C(0, m.neck), R.C(0, m.waist), R.C(0, o.hem + 4)), 0.9).and(body), [mat, M.accent], DEEP);
  }
  if (has(o, "racing")) for (const s of sidesOf(R)) for (const [a, w, to] of [[0.95, 2.6, M.accent], [0.82, 1.1, M.jewel]] as const) {
    // (on the side turned away it's round the corner)
    if (!R.aside && s * R.turn > 0 && R.turned > 0.4) continue;
    // (and the thin one beside it would only be bits of a line, by the arm)
    if (!R.aside && to === M.jewel) continue;
    // (from the side it's straight down the middle of what's seen)
    const at = (y: number) => (R.aside ? R.T(s * (a - 0.88) * 22, y) : F(s * a, y));
    g.recolour(g.stroke(line(at(m.armpit + 1), at(m.under), at(m.waist), at(m.hipTop), at(o.hem + 3)), w).and(body), mat, to);
  }
  if (has(o, "cricket")) for (const [d, w] of [[4.2, 1.7], [8, 1]] as const) g.recolour(body.where((x, y) => { const v = place(g.dx(x), g.dy(y)).v; return v > o.hem - 3 - d - w && v < o.hem - 3 - d; }), mat, M.accent);
}
/** The same on a sleeve: `at` is a place on it, along the arm and across. */
export function sleeveBlocks(g: Art, R: Rig, o: Outfit, arm: Arm, m: Mask, at: (t: number, a: number) => P, end: number) {
  const { mat } = o;
  const marks = R.m;
  const len = Math.hypot(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) || 40;
  const down = (y: number) => (y - marks.shoulder + 2) / Math.max(len, 36);
  // (straight across the upper arm, right up to a bent elbow)
  const [a0, a1] = arm.joints;
  const upper = (x: number, y: number) => ((x - a0[0]) * (a1[0] - a0[0]) + (y - a0[1]) * (a1[1] - a0[1])) / (len * len);
  const between = (from: number, to: number, mats: number) => g.recolour(m.where((x, y) => { const [X, Y] = [g.dx(x), g.dy(y)]; const [t, u] = [limbT(arm, X, Y), upper(X, Y)]; return to < 1.16 ? t < 1.3 && u > from && u < to : t > from && t < to; }), mat, mats);
  if (has(o, "vyoke")) {
    const t = down(marks.shoulder + 7);
    between(-9, t, M.accent);
    g.shade(g.stroke([at(t, 1.1), at(t + 0.02, 0), at(t, -1.1)], 0.9).and(m), [mat, M.accent], DEEP);
  }
  if (has(o, "bands")) for (const [from, high, to] of BANDS) between(down(marks.chest + 1 + from), down(marks.chest + 1 + from + high), to);
  if (has(o, "split") && arm.side === half(R)) between(-9, 9, M.accent);
  if (has(o, "racing")) for (const [q, w, to] of [[0.74, 2.6, M.accent], [0.26, 1.1, M.jewel]] as const) g.recolour(g.stroke(Array.from({ length: 9 }, (_, i) => at(lerp(0, end, i / 8), q)), w).and(m), mat, to);
  if (has(o, "cricket")) for (const [a, b] of [[end - 0.16, end - 0.12], [end - 0.24, end - 0.215]]) between(a, b, M.accent);
}

/** A strip of cloth gathered along its top edge and falling in waves. */
function frill(g: Art, mat: number, F: On, y: number, deep: number, to = 1, seed = 0, within?: Mask) {
  const n = 18;
  const top = Array.from({ length: n + 1 }, (_, i): P => { const a = lerp(-to, to, i / n); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.4]; });
  const low = top.map((q, i): P => [q[0] + (i / n - 0.5) * 2.4, q[1] + deep + Math.sin(i * 1.75 + seed) * 1.15]);
  const all = g.mask(smooth([...top.map((q, i) => (i === 0 || i === n ? ([q[0], q[1], 1] as const) : q)), ...[...low].reverse().map((q, i) => (i === 0 || i === n ? ([q[0], q[1], 1] as const) : q))]));
  const m = within ? all.and(within) : all;
  g.cast(m, 0.4, 2);
  g.paint(m, mat, { lineTone: DEEP });
  g.turn(m, mat, 5);
  // (its ends are on the outline of the body)
  if (within) g.shade(g.rim(within).and(m), mat, LINE);
  for (let i = 1; i < n; i++) {
    const [a, b] = [top[i], low[i]];
    if (Math.sin(i * 1.75 + seed) > -0.2) g.crease(m, mat, [[a[0], a[1] + 0.6], [lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6)], b], [0.6, 1.6, 2.2], 84, { lean: 1, lift: 16, from: 0.05, to: 0.05 });
  }
}

/** Under the body: a longer layer that shows below its hem. */
export function layerUnder(g: Art, R: Rig, o: Outfit) {
  if (!has(o, "tails")) return;
  const w = (s: number) => o.gw(o.hem, s) - 0.4;
  const y = o.hem - 3;
  const m = g.mask(smooth([[...R.T(-w(-1), y), 1], [...R.T(w(1), y), 1], [...R.T(w(1), o.hem + 3)], [...R.T(w(1) * 0.72, o.hem + 9)], [...R.T(0, o.hem + 11.5)], [...R.T(-w(-1) * 0.72, o.hem + 9)], [...R.T(-w(-1), o.hem + 3)]] as unknown as Pt[]));
  g.cast(m, 0.6, 2.4);
  g.paint(m, M.inner);
  g.turn(m, M.inner, 6);
  if (!R.rear && !R.aside) g.shade(g.stroke([R.C(1.6, y), R.C(1.8, o.hem + 13)], 0.8).and(m), M.inner, DEEP);
}

/** What's sewn on the front and the back, over the seams and under the belt. */
export function trims(g: Art, R: Rig, o: Outfit, body: Mask, F: On) {
  const { mat } = o;
  const m = R.m;
  const N = around(R);
  const C = R.C;
  const front = !R.rear;
  // (from the side, what's on the middle of the chest is seen edge on, and what's on the far side of it not at all)
  const facing = front && !R.aside;
  const cloth = [mat, M.accent, M.jewel, M.inner];

  // --- figures (on the front) ---
  if (facing && has(o, "sunset")) {
    // a low sun with lines of light on the water
    const y = m.chest + 4;
    const disc = g.mask(Array.from({ length: 25 }, (_, i): P => { const a = Math.PI + (i / 24) * Math.PI; return C(Math.cos(a) * 9.6, y + Math.sin(a) * 9.6); })).and(body);
    disc.each((x, py, i) => { if (g.tone[i] === LINE) return; const d = y - g.dy(py); g.mat[i] = d > 6 ? M.denimThread : d > 2.8 ? M.petal : M.accent; g.tex[i] = d > 6 ? 30 : 0; void x; });
    for (const [d, w, to] of [[2, 11, M.accent], [4.6, 8.4, M.petal], [7.2, 5, M.denimThread]] as const) g.recolour(g.stroke([C(-w, y + d), C(w, y + d)], 1.3).and(body), mat, to);
  }
  if (facing && has(o, "ridge")) {
    const y = m.chest + 8;
    const hill = g.mask([C(-13, y), C(-6, y - 10), C(-3, y - 6), C(3, y - 15), C(13, y)]).and(body);
    g.paint(hill, M.accent, { lineTone: DEEP });
    g.recolour(g.mask([C(3, y - 15), C(6, y - 10.4), C(4, y - 9), C(2.4, y - 11), C(0.4, y - 8.6), C(-0.4, y - 9.6)]).and(hill), M.accent, M.jewel);
    g.recolour(g.mask([C(-6, y - 10), C(-4.2, y - 7.6), C(-6, y - 6.4), C(-8.4, y - 6.6)]).and(hill), M.accent, M.jewel);
  }
  if (facing && has(o, "swell")) for (const [i, w] of [11, 11, 8].entries()) {
    const y = m.chest - 2 + i * 4.4;
    g.recolour(g.stroke(line(...Array.from({ length: 13 }, (_, k): P => C(lerp(-w, w, k / 12), y - Math.abs(Math.sin((k / 12) * Math.PI * (w > 9 ? 3 : 2))) * 2.6))), 1.4).and(body), mat, i === 1 ? M.jewel : M.accent);
  }
  if (facing && has(o, "number")) {
    const y = m.chest - 6;
    for (const [w, to] of [[5, M.jewel], [2.9, M.accent]] as const) g.paint(g.stroke([C(-5.4, y), C(5.4, y), C(-1.4, y + 15)], w).and(body), to, { line: false });
  }

  // --- sewn into the cloth ---
  if (has(o, "smock")) {
    // elastic in close rows, the cloth gathered between them
    const at = (a: number, y: number) => F(a, y);
    for (let y = m.armpit; y < Math.min(m.waist + 4, o.hem - 3); y += 3.6) {
      const row = line(...[-0.98, -0.5, 0, 0.5, 0.98].map((a): P => { const q = at(a, y); return [q[0], q[1] + (1 - a * a) * 2.2]; }));
      g.crease(body, mat, row, 1.5, 74, { lift: 24 });
      for (let i = 1; i < row.length; i += 1) if (hash(i, Math.round(y)) < 0.62) g.crease(body, mat, [row[i], [row[i][0] + (hash(i, 7) - 0.5), row[i][1] + 2.6]], [1, 0.4], 62, { from: 0.02, to: 0.6 });
    }
  }
  if (front && has(o, "pintucks")) for (const s of sidesOf(R)) for (const k of [4.6, 7.2, 9.8]) {
    const at = (y: number) => C(s * k, y);
    const run = line(at(m.neck + 12), at(m.under), at(m.waist - 2));
    g.crease(body, mat, run, 1.4, 92, { lean: 1, lift: 26, to: 0.2 });
  }
  if (has(o, "frills")) for (const [i, y] of [m.chest - 5, m.under - 1, m.waist - 3].entries()) frill(g, mat, F, y, 9, 1.06, i * 2, body);
  if (has(o, "waistseam")) {
    const y = m.waist + 1;
    const run = line(...[-1, -0.5, 0, 0.5, 1].map((a): P => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.2]; }));
    g.shade(g.stroke(run, 0.9).and(body), cloth, DEEP);
    for (let i = 2; i < run.length - 2; i += 3) g.crease(body, mat, [run[i], [run[i][0], run[i][1] + 5 + hash(i, 5) * 3]], [1.6, 0.4], 70, { from: 0.02, to: 0.7 });
  }

  // --- how it closes ---
  if (front && has(o, "asymzip")) {
    // from one side of the neck slanting down to the other side of the hem, the cloth lapped over it
    const w = R.turn >= 0 ? 1 : -1;
    const run = line(N(w * (R.neckW + 1), m.neck + 1), N(w * 8, m.chest - 4), C(w * 1, m.waist - 6), C(-w * 4, o.hem + 3));
    g.shade(g.stroke(run.map((q): P => [q[0] + w * 1.9, q[1]]), 0.8).and(body), cloth, DEEP);
    g.cast(g.stroke(run, 1.4).and(body), -w * 0.6, 1, cloth);
    g.paint(g.stroke(run, 1.3).and(body), M.metal, { line: false, tone: SHADE });
    const q = run[3];
    g.paint(g.stroke([q, [q[0] - w * 0.8, q[1] + 4]], 1.7), M.metal, { line: false, tone: LIGHT });
    for (const s of sidesOf(R)) g.paint(g.stroke([F(s * 0.42, m.hipTop - 1), F(s * 0.78, m.waist + 3)], 1.1).and(body), M.metal, { line: false, tone: SHADE });
  }
  if (front && has(o, "toggles")) {
    g.shade(g.stroke(line(C(-3, m.neck + 10), C(-3, m.waist), C(-3, o.hem + 3)), 0.9).and(body), cloth, LINE, true);
    for (let i = 0; i < 4; i++) {
      const y = lerp(m.chest - 4, Math.min(o.hem - 14, m.crotch - 6), i / 3);
      g.cast(g.stroke([C(-9, y), C(9, y)], 1.2).and(body), 0, 1, cloth);
      g.paint(g.stroke([C(-9, y), C(9, y)], 1.2).and(body), M.straw, { line: false, tone: SHADE });
      for (const s of [-1, 1]) g.paint(g.mask(oval(...C(s * 9.4, y), 2.6, 1.9)).and(body), M.leather, { lineTone: DEEP });
      const t = C(0, y);
      g.paint(g.mask(oval(t[0], t[1], 3.6, 1.35)), M.wood, { lineTone: LINE });
    }
  }
  if (has(o, "cinch")) {
    // a cord run through the waist, drawn in
    const y = m.waist + 1;
    const run = line(...[-1, -0.5, 0, 0.5, 1].map((a): P => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2]; }));
    g.crease(body, mat, run, 2.4, 96, { lift: 30 });
    for (let i = 1; i < run.length - 1; i += 2) for (const v of [-1, 1]) g.crease(body, mat, [run[i], [run[i][0] + (hash(i, 9) - 0.5) * 2, run[i][1] + v * (4 + hash(i, v + 4) * 4)]], [1.7, 0.4], 84, { from: 0.02, to: 0.7 });
    if (front && !R.aside) for (const s of [-1, 1]) {
      const q = C(s * 3, y + 2);
      g.paint(g.stroke(line(q, [q[0] + s * 1.4, q[1] + 6], [q[0] + s * 1, q[1] + (s < 0 ? 12 : 10)]), 1.1), M.accent, { line: false });
      button(g, [q[0] + s * 1.2, q[1] + 6], 1.3, M.ink);
    }
  }
  if (front && !(R.aside && R.turn > 0) && has(o, "chestzip")) {
    const [a, b] = [F(0.3, m.chest - 3), F(0.72, m.chest - 7)];
    g.paint(g.stroke([a, b], 1.2).and(body), M.metal, { line: false, tone: SHADE });
    g.paint(g.stroke([b, [b[0] + 0.4, b[1] + 3]], 1.3), M.metal, { line: false, tone: LIGHT });
  }

  // --- pockets ---
  if (front && has(o, "anorak")) {
    // one big pocket over the ribs, with a flap
    const [y0, y1] = [m.under + 1, Math.min(m.hipTop, o.hem - 7)];
    const k = g.mask(smooth([[...F(-0.66, y0), 1], [...F(0, y0 + 1.6)], [...F(0.66, y0), 1], [...F(0.7, y1), 1], [...F(0, y1 + 2)], [...F(-0.7, y1), 1]] as unknown as Pt[])).and(body);
    g.paint(k, mat, { lineTone: DEEP });
    g.shade(g.away(k, 3, 0), mat, SHADE);
    const f = g.mask(smooth([[...F(-0.69, y0 - 1), 1], [...F(0, y0 + 0.6)], [...F(0.69, y0 - 1), 1], [...F(0.69, y0 + 6), 1], [...F(0, y0 + 7.8)], [...F(-0.69, y0 + 6), 1]] as unknown as Pt[])).and(body);
    g.cast(f, 0, 1.6, mat);
    g.paint(f, M.accent, { lineTone: LINE });
    g.shade(g.away(f, 3, 0), M.accent, SHADE);
    for (const s of [-1, 1]) button(g, F(s * 0.52, y0 + 4), 0.9, M.metal);
  }
  if (front && has(o, "utility")) for (const s of sidesOf(R)) {
    const a = R.aside ? 0.3 : 0.52;
    flap(g, mat, F(s * a, m.chest - 7), 9.6, 8.6, false);
    const c = F(s * (R.aside ? 0.34 : 0.56), lerp(m.waist, o.hem, 0.36));
    const k = g.mask([[c[0] - 6.4, c[1]], [c[0] + 6.4, c[1]], [c[0] + 6.4, c[1] + 11], [c[0] - 6.4, c[1] + 11]]).and(body);
    g.cast(k, 0.6, 1.4, mat);
    g.paint(k, mat, { lineTone: LINE });
    g.shade(g.away(k, 2, 1.4), mat, SHADE);
    flap(g, mat, [c[0], c[1] - 0.6], 12.8, 0.1, false);
  }
  if (front && !(R.aside && R.turn > 0) && has(o, "flapchest")) flap(g, mat, F(0.46, m.chest - 7), 9, 8.6, o.fabric === "denim");

  // --- on the shoulders ---
  if (R.rear && o.worn.extras?.includes("sherpa")) {
    // the fleece collar, lying round the back of the neck
    const n = R.neckW + 1.6;
    fur(g, g.mask(smooth([[...N(-n - 10, m.neck + 3)], [...N(-n - 0.6, m.neck - 9)], [...N(0, m.neck - 5)], [...N(n + 0.6, m.neck - 9)], [...N(n + 10, m.neck + 3)], [...N(n + 5, m.neck + 12)], [...N(0, m.neck + 15)], [...N(-n - 5, m.neck + 12)]] as unknown as Pt[])), N(0, m.neck + 4), M.fur, 2.6, { seed: 5, cast: 1.8 });
  }
  if (has(o, "epaulettes")) for (const s of sidesOf(R)) {
    const [a, b] = [N(s * (R.neckW + 5), m.neck + 3.4), R.T(s * R.shoulderX * 0.9, m.shoulder + 1)];
    const k = g.stroke([a, b], 4.6).and(body);
    g.cast(k, 0.2, 1, cloth);
    g.paint(k, mat, { lineTone: DEEP });
    button(g, [lerp(a[0], b[0], 0.1), lerp(a[1], b[1], 0.1)], 1, M.metal);
  }
  if (has(o, "braces")) {
    const low = o.hem + 2;
    const up = (s: number) => N(s * (R.neckW + 6), m.neck - 2);
    // (from the side: `sideStrap`)
    const runs: P[][] = R.rear ? [...[-1, 1].map((s) => line(up(s), C(s * 6, m.chest), C(0, m.under + 4))), line(C(0, m.under + 3), C(0, m.waist), C(0, low))] : R.aside ? [] : sidesOf(R).map((s) => line(up(s), F(s * 0.52, m.chest), F(s * 0.5, m.waist), F(s * 0.46, low)));
    for (const r of runs) {
      const k = g.stroke(r, 3.4).and(body);
      g.cast(k, 0.6, 0.8, cloth);
      g.paint(k, M.accent, { lineTone: DEEP });
      const end = r[r.length - 1];
      if (r !== runs[0] || !R.rear) g.paint(g.mask([[end[0] - 1.9, end[1] - 6], [end[0] + 1.9, end[1] - 6], [end[0] + 1.4, end[1] - 1], [end[0] - 1.4, end[1] - 1]]).and(body), M.metal, { lineTone: LINE });
    }
  }
  if (front && has(o, "twist")) {
    // the front knotted on itself: everything's pulled to the middle
    const y = Math.min(o.hem - 5, R.sex === "f" ? R.bustY + R.bustR + 8 : m.waist);
    const q = C(0, y);
    for (const s of [-1, 1]) for (const [a, d, w] of [[0.94, -13, 2], [0.96, -5, 2.4], [0.96, 3, 2.2], [0.7, -16, 1.7]] as const) fold(g, body, mat, [q[0] + s * 2, q[1] + d * 0.12], F(s * a, y + d), s * 1.6, w);
    const k = g.mask(smooth([[q[0] - 2.6, q[1] - 5.6], [q[0] + 1.8, q[1] - 6.2], [q[0] + 3.8, q[1]], [q[0] + 2.4, q[1] + 5.8], [q[0] - 2, q[1] + 6], [q[0] - 3.8, q[1] + 0.4]]));
    g.cast(k, 0.6, 1.4, mat);
    g.paint(k, mat, { lineTone: DEEP });
    for (const d of [-1.6, 0.8]) fold(g, k, mat, [q[0] - 2.6 + d, q[1] + 5], [q[0] + 2 + d, q[1] - 5], 1.4, 1.2);
  }
}

/** Down the back of a top that's cut low there: crossed straps. */
export function backStraps(g: Art, R: Rig, o: Outfit, on: (strap: Mask) => Mask) {
  if (!R.rear || !has(o, "crossback")) return;
  const m = R.m;
  const F: On = (a, y) => R.T(o.gw(y, a) * a, y);
  for (const s of [-1, 1]) {
    const k = on(g.stroke([R.T(s * (R.neckW + 5.6), m.neck - 3), R.C(0, lerp(m.shoulder, m.under, 0.52)), F(-s * 0.62, m.under + 3)], 3));
    g.cast(k, 0.5, 1.2, M.skin);
    g.paint(k, o.mat, { lineTone: LINE });
  }
}
/** What's cut out of the body: a low back, a keyhole at the throat. */
export function cutOut(g: Art, R: Rig, o: Outfit, F: On): Mask | null {
  const m = R.m;
  if (R.rear && (has(o, "lowback") || has(o, "crossback"))) return g.mask(smooth([[...R.T(-R.neckW - 3.4, m.neck - 14), 1], [...R.T(-R.neckW - 5, m.neck + 2)], [...F(-0.6, m.armpit)], [...R.C(0, m.under + (has(o, "crossback") ? 3 : -2))], [...F(0.6, m.armpit)], [...R.T(R.neckW + 5, m.neck + 2)], [...R.T(R.neckW + 3.4, m.neck - 14), 1]] as unknown as Pt[]));
  if (!R.rear && has(o, "keyhole")) return g.mask(smooth([[...R.C(0, m.neck + 6), 1], [...R.C(2.6, m.neck + 12)], [...R.C(0, m.neck + 16)], [...R.C(-2.6, m.neck + 12)]] as unknown as Pt[]));
  return null;
}

/** The end of a sleeve, over its cuff: a roll of fur, a leather patch on the elbow. */
export function sleeveTrims(g: Art, R: Rig, o: Outfit, arm: Arm, m: Mask, prof: Profile) {
  const bent = Math.abs(Math.atan2(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) - Math.atan2(arm.joints[2][0] - arm.joints[1][0], arm.joints[2][1] - arm.joints[1][1])) > 0.6;
  if (has(o, "elbows") && (R.rear || bent)) {
    const w = wide(prof, 0.98, 1);
    const q = on(arm, 0.99, bent && !R.rear ? w * 0.5 : 0);
    const k = g.mask(oval(q[0], q[1], w * 0.66, 6.6)).and(m);
    g.paint(k, M.leather, { lineTone: DEEP });
    g.shade(g.away(k, 1.6, 1.6), M.leather, SHADE);
  }
  if (has(o, "furCuffs")) {
    const [a, b] = [on(arm, 1.9, wide(arm.skin, 1.9, 1) + 3.4), on(arm, 1.9, -wide(arm.skin, 1.9, 2) - 3.4)];
    fur(g, g.stroke([a, on(arm, 1.92, 0), b], [5.6, 7, 5.6]), on(arm, 1.9, 0), M.fur, 2.8, { seed: arm.side + 3, cast: 1.4 });
  }
}

/** The fur round a hood that's down, as it lies on the shoulders. */
export function hoodFur(g: Art, R: Rig, pts: readonly P[], width: number, seed: number) {
  const k = g.stroke(smooth(pts as unknown as Pt[], false), width);
  fur(g, k, R.T(0, R.m.neck - 4), M.fur, 3.4, { seed, cast: 1.8 });
}


/** Glasses, earrings, what's worn round the neck, and a watch. */
import type { GlassesP, JewelP } from "@/lib/adventure/looks";
import { DEEP, LIGHT, LINE, SHADE, SHINE, lerp, oval, smooth, type Art, type P, type Pt } from "./canvas";
import { M } from "./body";
import { earLobe, type Face } from "./face";
import { fold } from "./cloth";
import { bracer, type Outfit } from "./clothes";
import { moreEarrings, moreNeckwear, moreWrist } from "./jewels";
import { limbShape, on, type Arm, type Profile, type Rig } from "./rig";

/** Outlines of a lens: x outwards from its middle, y down. */
const LENS: Record<GlassesP["kind"], Pt[]> = {
  round: [[0, -9.4], [7, -6.6], [9.8, 0], [7, 6.6], [0, 9.4], [-7, 6.6], [-9.8, 0], [-7, -6.6]],
  oval: [[0, -7.4], [8, -5], [11, 0], [8, 5], [0, 7.4], [-8, 5], [-11, 0], [-8, -5]],
  cateye: [[-10, -5.4], [0, -7.4], [13.6, -11, 1], [12, -1], [7, 6.6], [-2, 7.4], [-9, 3.4]],
  biground: [[0, -12], [9, -8.6], [12.6, 0], [9.4, 8.8], [0, 12.4], [-8.8, 8.8], [-11.8, 0], [-8.8, -8.6]],
  square: [[-10, -8, 1], [10.6, -8.4, 1], [11, 2], [8.4, 8.4], [-7.6, 8.4], [-10.4, 2]],
  rect: [[-10.4, -5.6, 1], [11, -6.2, 1], [11, 3], [9, 5.8], [-8.4, 5.8], [-10.4, 3]],
  rimless: [[0, -7.4], [8, -5.8], [10.6, 0], [8, 6], [0, 7.6], [-8, 6], [-10.6, 0], [-8, -5.8]],
  halfrim: [[-10.4, -6.4, 1], [11, -7, 1], [11, 1], [8.4, 6.6], [0, 7.6], [-8, 6.4], [-10.4, 1]],
  thick: [[-10, -7.8, 1], [11.6, -8.6, 1], [11.4, 1], [8.4, 7.8], [-7.6, 7.8], [-10.4, 1]],
  aviators: [[-9, -7.2], [4, -8], [12.4, -6.4], [12.4, 1], [6, 9.6], [-1, 10.6], [-8, 5], [-10.2, -2]],
  wayfarers: [[-10, -7.4, 1], [2, -8.6], [13.4, -9.4, 1], [11.8, 1], [8, 7.6], [-6, 7.6], [-10, 1]],
  heart: [[0, -5], [4.4, -10], [10.6, -8], [11.4, -1.6], [6, 5.6], [0, 11.4, 1], [-6, 5.6], [-11, -1.6], [-10, -8], [-4.4, -10]],
  sport: [[-12, -5, 1], [4, -7.4], [17, -8.6, 1], [15, 0], [8, 6], [-4, 6.4], [-12, 1.6]],
  monocle: [[0, -10.4], [7.6, -7.4], [10.6, 0], [7.6, 7.4], [0, 10.4], [-7.6, 7.4], [-10.6, 0], [-7.6, -7.4]],
  visor: [],
  browline: [[-10, -7, 1], [2, -8.4], [12, -8, 1], [11, 1.6], [6, 7.6], [-4, 7.6], [-9.6, 2.4]],
  octagon: [[-4.4, -8.8, 1], [4.4, -8.8, 1], [10, -3.8, 1], [10, 3.8, 1], [4.4, 8.8, 1], [-4.4, 8.8, 1], [-9.6, 3.8, 1], [-9.6, -3.8, 1]],
  hexagon: [[-6, -8.4, 1], [6, -8.4, 1], [11.6, 0, 1], [6, 8.4, 1], [-6, 8.4, 1], [-10, 0, 1]],
  // (the two halves of one wide lens)
  shield: [[-16.8, -7.4, 1], [2, -9.4], [17, -8, 1], [15.4, 2.4], [8, 8], [-3, 7.6], [-10.6, 3], [-16.8, -0.6, 1]],
  tinyoval: [[0, -4.8], [6.4, -3.4], [8.8, 0], [6.4, 3.4], [0, 4.8], [-6.4, 3.4], [-8.8, 0], [-6.4, -3.4]],
  oversized: [[-11.6, -9.6, 1], [1, -11], [13.4, -10.4, 1], [13.4, 3], [9, 11.6], [-7, 11.6], [-11.8, 4]],
  pilot: [[-10, -7.6, 1], [11.4, -7.6, 1], [12, 0], [8, 8.4], [-3, 9], [-9.4, 4]],
  flattop: [[-11.6, -7.4, 1], [13.4, -7.4, 1], [12.4, 2], [7, 7.4], [-6, 7.4], [-11.4, 2]],
  butterfly: [[-9.6, -6, 1], [4, -9.6], [14, -11.4, 1], [13, 2], [9, 9.6], [-1, 9], [-8.4, 4]],
  halfmoon: [[-9.8, 4, 1], [10.2, 4, 1], [8.8, 9.4], [0, 12], [-8.4, 9.4]],
};

export function drawGlasses(g: Art, R: Rig, F: Face, p: GlassesP) {
  const k = R.headK;
  const w = { thick: 3, wayfarers: 2.8, cateye: 2.2, square: 2, biground: 1.6, heart: 2.2, sport: 1.6, browline: 1.4, shield: 1.6, oversized: 2.6, flattop: 2.8, butterfly: 2.4, halfmoon: 1.8, tinyoval: 1.8 }[p.kind as string] ?? 1.4;
  const near = -F.s;
  const X = near * lerp(34, 29, F.t) * 1;
  const hinge = (y: number): P => R.H(X, y + R.pitch * 2);
  if (p.kind === "visor") {
    // one wrap-round lens, lit from inside
    const top: Pt[] = [[-33, 47], [-18, 46], [0, 47.6], [18, 46], [33, 47]].map(([x, y]) => [...F.at(x, y)] as unknown as Pt);
    const low: Pt[] = [[31, 60], [18, 66], [6, 64], [0, 59], [-6, 64], [-18, 66], [-31, 60]].map(([x, y]) => [...F.at(x, y)] as unknown as Pt);
    const m = g.mask([...smooth(top, false), ...smooth(low, false)]);
    g.paint(g.stroke([hinge(52), F.at(near * 31, 52)], 5 * k), M.frame);
    g.cast(m, 0.4, 1.8, M.skin);
    // what's behind shows through a little
    m.each((_x, _y, i) => {
      const dark = g.mat[i] === M.ink || g.mat[i] === M.pupil || g.mat[i] === M.iris;
      g.mat[i] = M.lens;
      g.tone[i] = dark ? DEEP : g.tone[i] === LINE ? SHADE : 3;
      g.tex[i] = 0;
    });
    g.paint(g.stroke(smooth(top, false), 2.6 * k), M.frame, { line: false });
    g.shade(g.stroke(smooth([[...F.at(-26, 51)], [...F.at(-12, 50)], [...F.at(4, 51.4)]] as unknown as Pt[], false), [0.4, 2 * k, 0.4]).and(m), M.lens, SHINE);
    for (const y of [55.4, 58.8]) g.shade(g.stroke([F.at(-25, y), F.at(-9, y)], 0.7).and(m), M.lens, LIGHT);
    g.shade(g.rim(m).and(m), M.lens, SHADE);
    return;
  }
  const list = p.kind === "monocle" ? [F.s] : [-1, 1];
  // women's eyes are larger, so their frames are too: the eye sits inside the lens, not under its rim
  const big = R.sex === "f" ? ({ round: 1.28, oval: 1.2, cateye: 1.12, square: 1.14, rimless: 1.2, heart: 1.14, octagon: 1.24, hexagon: 1.2, halfmoon: 1.1, browline: 1.12, pilot: 1.12 }[p.kind as string] ?? 1.02) : 1;
  // the arm back to the ear, on the side we see
  if (p.kind !== "monocle") g.paint(g.stroke([F.at(near * 26, 54), hinge(54)], Math.max(1.2, w) * k), M.frame, { line: false, tone: SHADE });
  for (const side of list) {
    const at = (x: number, y: number): P => F.at(side * (16.8 + x), 57 + y);
    const shape = LENS[p.kind].map(([x, y, c]) => [...at(x * big, y * big + (big - 1) * 6), c] as unknown as Pt);
    const outline = smooth(shape);
    const m = g.mask(outline);
    if (p.lens && p.tint) {
      // coloured glass: the skin and the white of the eye take its colour
      m.each((_x, _y, i) => { if (g.mat[i] === M.skin || g.mat[i] === M.white) { g.mat[i] = M.lens; g.tone[i] = Math.max(SHADE, g.tone[i]); g.tex[i] = 0; } });
      g.shade(g.stroke([at(-6 * side, 4.6), at(3 * side, -5.4)], [0.4, 1.8 * k, 0.4]).and(m).and(g.where(M.lens)), M.lens, SHINE);
    } else if (p.lens) {
      g.cast(m, 0.2, 1, M.skin);
      g.paint(m, M.lens, { line: false });
      // darker at the top, with the sky in it
      g.shade(m.where((_x, y) => g.dy(y) < at(0, -2)[1]), M.lens, SHADE);
      g.shade(g.stroke([at(-6 * side, 4.6), at(3 * side, -5.4)], [0.4, 2.4 * k, 0.4]).and(m), M.lens, SHINE);
      g.shade(g.stroke([at(-1 * side, 5.4), at(5.4 * side, -2)], [0.4, 1.2 * k, 0.4]).and(m), M.lens, LIGHT);
    } else if (F.fine) {
      // a glint
      for (const [a, b] of [[at(-6.6 * side, 2), at(-2.6 * side, -4.6)]] as const) g.paint(g.stroke([a, b], 0.9 * k).and(m), M.white, { line: false, tone: LIGHT });
    }
    const all = g.rim(m, Math.max(1, Math.round(w * k * g.S)));
    const mid = F.at(0, 57)[0];
    const edge = p.kind === "shield" ? all.where((x) => Math.abs(g.dx(x) - mid) > 2 * k) : p.kind === "rimless" ? g.rim(m).where((x, y) => (x + y) % 2 === 0 && g.dy(y) > at(0, 2)[1]) : all;
    if (p.kind === "browline") {
      // a heavy bar along the brow, and fine wire under it
      g.paint(g.rim(m).and(edge), M.metal, { line: false, tone: SHADE });
      const bar = g.stroke([at(-10.4 * big, -5.4 * big), at(1 * big, -7.4 * big), at(12 * big, -7 * big)], [3, 4.4, 4.8].map((q) => q * k * (R.sex === "m" ? 0.68 : 1)));
      g.paint(bar, M.frame, { lineTone: LINE });
      g.shade(g.stroke([at(-7 * big, -7 * big), at(5 * big, -8.4 * big)], 0.8).and(bar), M.frame, LIGHT);
    } else if (p.kind === "halfrim") {
      const upper = edge.where((_x, y) => g.dy(y) < at(0, 0.6)[1]);
      g.paint(upper, M.frame, { line: false, tone: LINE });
    } else if (p.kind === "rimless") g.paint(edge, M.frame, { line: false, tone: LIGHT });
    else {
      g.paint(edge, M.frame, { line: false, tone: 3 });
      if (w * k * g.S >= 1.6) {
        g.shade(g.rim(m).and(edge), M.frame, DEEP);
        g.shade(g.stroke([at(-7 * side, -7), at(2 * side, -7.6)], 0.8).and(edge), M.frame, LIGHT);
      } else g.shade(edge.where((_x, y) => g.dy(y) > at(0, 2)[1]), M.frame, SHADE);
    }
  }
  if (p.kind === "monocle") {
    const a = F.at(F.s * 27, 62);
    // (the chain hangs by the cheek and goes behind the jaw to the collar)
    g.paint(g.stroke(smooth([[a[0] - F.s * 1, a[1]], [a[0] - F.s * 0.6, a[1] + 9], [a[0] - F.s * 4, a[1] + 19], [a[0] - F.s * 7, a[1] + 30]], false), 0.8), M.metal, { line: false, tone: SHADE });
    return;
  }
  if (p.kind === "shield") return;
  // the bridge
  const inner = Math.min(...LENS[p.kind].map((q) => q[0]));
  const b = 16.8 + inner * big + 0.6;
  const drop = p.kind === "halfmoon" ? 9 : 0;
  g.paint(g.stroke(smooth([[...F.at(-b, 54.6 + drop)], [...F.at(0, 52.8 + drop)], [...F.at(b, 54.6 + drop)]] as unknown as Pt[], false), Math.max(1, w * 0.9) * k), M.frame, { line: false, tone: p.kind === "rimless" ? LIGHT : 3 });
  if (p.kind === "aviators" || p.kind === "pilot") g.paint(g.stroke([F.at(-9, 49.6), F.at(9, 49.6)], 1.2 * k), M.frame, { line: false });
}

export function drawEarrings(g: Art, R: Rig, F: Face, p: JewelP) {
  if (!p.ears) return;
  for (const side of [-1, 1]) {
    const q = earLobe(R, F, side);
    if (!q) continue;
    const [x, y] = q;
    // (the far one is seen from the side)
    const z = side * F.s > 0 ? 1 - F.t * 0.4 : 1;
    switch (p.ears) {
      case "studs":
        g.paint(g.mask(oval(x, y - 1.6, 1.25, 1.25)), M.metal, { line: g.S > 1.7 });
        break;
      case "pearls":
        g.paint(g.mask(oval(x, y - 0.8, 1.9, 1.9)), M.jewel, { lineTone: DEEP });
        break;
      case "hoops": {
        const m = g.mask(oval(x, y + 3.4, 3.9 * z, 4.8)).minus(g.mask(oval(x, y + 3.4, 2.7 * z, 3.6)));
        g.paint(m, M.metal, { line: false });
        g.shade(m.where((px) => g.dx(px) > x + 1), M.metal, SHADE);
        g.shade(m.where((px, py) => g.dx(px) < x - 1 && g.dy(py) < y + 3), M.metal, SHINE);
        break;
      }
      case "drops":
        g.paint(g.mask(oval(x, y - 1.4, 1.1, 1.1)), M.metal, { line: false });
        g.paint(g.stroke([[x, y], [x, y + 3]], 0.7), M.metal, { line: false, tone: SHADE });
        g.paint(g.mask(smooth([[x, y + 2.2, 1], [x + 1.9 * z, y + 6.4], [x, y + 8.6], [x - 1.9 * z, y + 6.4]])), M.accent);
        break;
      case "long": {
        // a slim bar on a short link, with a bead under it
        g.paint(g.stroke([[x, y - 1], [x, y + 2.6]], 0.7), M.metal, { line: false, tone: SHADE });
        const bar = g.mask([[x - 1.1 * z, y + 2.4], [x + 1.1 * z, y + 2.4], [x + 1.4 * z, y + 10.6], [x - 1.4 * z, y + 10.6]]);
        g.paint(bar, M.accent);
        g.shade(g.away(bar, 1, 0), M.accent, SHADE);
        g.paint(g.mask(oval(x, y + 11.6, 1.4, 1.4)), M.metal, { line: g.S > 1.7 });
        break;
      }
      default:
        moreEarrings(g, p.ears, x, y, z, side);
    }
  }
}

export function drawNeckwear(g: Art, R: Rig, p: JewelP, layer: "under" | "over") {
  const kind = p.neck;
  if (!kind) return;
  const over = kind === "scarf" || kind === "neckerchief" || kind === "bowtie" || kind === "silkscarf" || kind === "neckphones";
  if (over !== (layer === "over")) return;
  const m = R.m;
  const n = R.neckW + 1;
  const c = R.turn * 3.4;
  /** A chain round the neck that hangs to `low`. */
  const chain = (low: number, w = 1): Pt[] => smooth([[...R.T(-n, m.neck - 5)], [...R.T(-n * 0.92 * w + c * 0.3, m.neck + (low - m.neck) * 0.45)], [...R.T(c, low)], [...R.T(n * 0.92 * w + c * 0.3, m.neck + (low - m.neck) * 0.45)], [...R.T(n, m.neck - 5)]] as unknown as Pt[], false) as unknown as Pt[];
  const lay = (pts: Pt[], w: number, mat: number = M.metal) => {
    const s = g.stroke(pts as unknown as P[], w);
    g.cast(s, 0, 0.8);
    g.paint(s, mat, { line: false });
    let i = 0;
    s.each((_x, _y, j) => {
      g.tone[j] = i++ % 3 === 0 ? SHADE : i % 5 === 0 ? SHINE : 3;
    });
  };
  switch (kind) {
    case "necklace": {
      lay(chain(m.neck + 9), 0.8);
      const q = R.T(c, m.neck + 10);
      g.paint(g.mask(oval(q[0], q[1], 1.5, 1.7)), M.jewel, { lineTone: DEEP });
      return;
    }
    case "pendant": {
      lay(chain(m.neck + 21, 1.1), 0.9, R.sex === "m" ? M.leather : M.metal);
      const q = R.T(c, m.neck + 23);
      const t = g.mask(smooth([[q[0], q[1] - 3, 1], [q[0] + 2.8, q[1] + 1.4], [q[0], q[1] + 5.4], [q[0] - 2.8, q[1] + 1.4]]));
      g.cast(t, 0.6, 1);
      g.paint(t, M.accent);
      g.shade(g.stroke([[q[0] - 1, q[1]], [q[0] - 1, q[1] + 2]], 0.8).and(t), M.accent, SHINE);
      return;
    }
    case "chain":
      lay(chain(m.neck + 14, 1.05), 1.7);
      return;
    case "dogtags": {
      lay(chain(m.neck + 25, 1.1), 0.8, M.jewel);
      for (const [dx, dy, r] of [[2.4, 1.4, 0.3], [-1, 0, -0.1]] as const) {
        const q = R.T(c + dx, m.neck + 29 + dy);
        const t = g.mask(oval(q[0], q[1], 2.6, 4.2, r));
        g.cast(t, 0.4, 0.8);
        g.paint(t, M.jewel, { lineTone: LINE });
        g.shade(g.stroke([[q[0] - 1, q[1] - 1], [q[0] + 1.2, q[1] - 1]], 0.6).and(t), M.jewel, DEEP);
        g.shade(g.stroke([[q[0] - 1, q[1] + 0.8], [q[0] + 1, q[1] + 0.8]], 0.6).and(t), M.jewel, DEEP);
      }
      return;
    }
    case "pearls": {
      const pts = chain(m.neck + 7);
      for (let i = 2; i < pts.length - 1; i += 2) g.paint(g.mask(oval(pts[i][0], pts[i][1], 1.6, 1.6)), M.jewel, { line: true, lineTone: DEEP });
      return;
    }
    case "choker": {
      const s = g.mask(smooth([[...R.T(-n + 0.8, m.neck - 8), 1], [...R.T(c * 0.5, m.neck - 4.6)], [...R.T(n - 0.8, m.neck - 8), 1], [...R.T(n - 0.7, m.neck - 5), 1], [...R.T(c * 0.5, m.neck - 1.4)], [...R.T(-n + 0.7, m.neck - 5), 1]] as unknown as Pt[]));
      g.paint(s, M.ink, { tone: SHADE, line: false });
      const q = R.T(c * 0.6, m.neck - 0.6);
      g.paint(g.mask(oval(q[0], q[1], 1.4, 1.8)), M.metal, { line: g.S > 1.7 });
      return;
    }
    case "stone": {
      // a cord close round the neck, with a carved stone
      const at = (u: number, y: number): Pt => [...R.T(u, y)] as unknown as Pt;
      const s = g.stroke(smooth([at(-n + 0.6, m.neck - 5.4), at(c * 0.6, m.neck - 0.4), at(n - 0.6, m.neck - 5.4)], false), 1.5);
      g.cast(s, 0, 0.8);
      g.paint(s, M.leather, { line: false, tone: SHADE });
      const q = R.T(c * 0.8, m.neck + 1.4);
      const t = g.mask(oval(q[0], q[1], 2.7, 3.2));
      g.cast(t, 0.4, 0.8);
      g.paint(t, M.accent);
      g.shade(g.stroke([[q[0] - 1, q[1] - 1], [q[0] - 1, q[1]]], 0.8).and(t), M.accent, SHINE);
      return;
    }
    case "scarf": {
      // wound once round, one end hanging
      const s = -(Math.sign(R.turn) || 1);
      const end = g.mask(smooth([[...R.T(c + s * 1, m.neck + 6), 1], [...R.T(c + s * 13, m.neck + 6)], [...R.T(c + s * 13, m.under)], [...R.T(c + s * 15, m.waist + 6), 1], [...R.T(c + s * 3.4, m.waist + 8), 1], [...R.T(c + s * 2.4, m.under)]] as unknown as Pt[]));
      g.cast(end, 0.8, 1.6);
      g.paint(end, M.accent);
      g.shade(g.away(end, 3.4, 0), M.accent, SHADE);
      fold(g, end, M.accent, R.T(c + s * 6, m.neck + 12), R.T(c + s * 8, m.waist), 1, 2.4);
      for (const y of [m.waist - 6, m.waist - 1]) g.recolour(g.stroke([R.T(c + s * 1, y), R.T(c + s * 16, y - 1)], 2).and(end), M.accent, M.jewel);
      for (let i = 0; i < 5; i++) {
        const q = R.T(c + s * (4.4 + i * 2.4), m.waist + 7);
        g.paint(g.stroke([q, [q[0], q[1] + 4]], 0.9), M.accent, { line: false, tone: i % 2 ? SHADE : 3 });
      }
      const low = g.mask(smooth([[...R.T(-n - 7, m.neck - 5)], [...R.T(-n - 8, m.neck + 3)], [...R.T(c * 0.6 - 4, m.neck + 13)], [...R.T(c * 0.6 + 8, m.neck + 12)], [...R.T(n + 8, m.neck + 3)], [...R.T(n + 7, m.neck - 5)], [...R.T(c * 0.6, m.neck - 2)]] as unknown as Pt[]));
      const top = g.mask(smooth([[...R.T(-n - 4.4, m.neck - 13)], [...R.T(-n - 7.6, m.neck - 5)], [...R.T(c * 0.6 - 3, m.neck + 4)], [...R.T(c * 0.6 + 7, m.neck + 3)], [...R.T(n + 7.4, m.neck - 5)], [...R.T(n + 4, m.neck - 13)], [...R.T(c * 0.8, m.neck - 7.4)]] as unknown as Pt[]));
      for (const b of [low, top]) {
        g.cast(b, 0.6, 2);
        g.paint(b, M.accent);
        g.shade(g.away(b, 5, 2), M.accent, SHADE);
      }
      fold(g, top, M.accent, R.T(-n - 5, m.neck - 9), R.T(c + 6, m.neck), -4, 2);
      fold(g, low, M.accent, R.T(n + 6, m.neck), R.T(c - 4, m.neck + 8), 3, 2);
      g.shade(g.stroke([R.T(-n - 3, m.neck - 10), R.T(-3, m.neck - 4)], [0.4, 1.4, 0.4]).and(top), M.accent, LIGHT);
      return;
    }
    case "neckerchief": {
      const tri = g.mask(smooth([[...R.T(-n - 3.4, m.neck - 9)], [...R.T(-n - 5, m.neck - 1)], [...R.T(c, m.neck + 19), 1], [...R.T(n + 5, m.neck - 1)], [...R.T(n + 3.4, m.neck - 9)], [...R.T(c * 0.8, m.neck - 3)]] as unknown as Pt[]));
      g.cast(tri, 0.6, 1.8);
      g.paint(tri, M.accent);
      g.shade(g.away(tri, 5, 1), M.accent, SHADE);
      fold(g, tri, M.accent, R.T(-n - 3, m.neck - 5), R.T(c + 5, m.neck + 4), -4, 2);
      fold(g, tri, M.accent, R.T(n + 4, m.neck - 2), R.T(c, m.neck + 11), 3, 1.8, SHADE, false);
      g.recolour(g.stroke([R.T(-n - 3, m.neck + 1.4), R.T(c, m.neck + 16), R.T(n + 3, m.neck + 1.4)], 0.9).and(tri), M.accent, M.jewel);
      return;
    }
    case "bowtie": {
      const q = R.T(c, m.neck + 6);
      for (const s of [-1, 1]) {
        const b = g.mask(smooth([[q[0], q[1], 1], [q[0] + s * 5, q[1] - 3.6], [q[0] + s * 9.4, q[1] - 4.4, 1], [q[0] + s * 9.4, q[1] + 4.6, 1], [q[0] + s * 5, q[1] + 3.6]]));
        g.cast(b, 0.4, 1.4);
        g.paint(b, M.accent);
        g.shade(g.away(b, 1.8, 2), M.accent, SHADE);
        g.shade(g.stroke([[q[0] + s * 2, q[1]], [q[0] + s * 6, q[1] - 1]], [1, 0.3]).and(b), M.accent, DEEP);
      }
      g.paint(g.mask([[q[0] - 2, q[1] - 2.2], [q[0] + 2, q[1] - 2.2], [q[0] + 2, q[1] + 2.4], [q[0] - 2, q[1] + 2.4]]), M.accent);
      return;
    }
    default:
      moreNeckwear(g, R, kind, { chain, lay, c });
  }
}

/** A watch on one wrist, or cloth wound round both forearms. */
export function drawWrist(g: Art, R: Rig, arm: Arm, p: JewelP, fit: Outfit) {
  if (p.wrist === "wraps") return bracer(g, arm);
  if (!p.wrist) return;
  const near = arm.side === (R.turn > 0 ? -1 : 1);
  if (p.wrist === "watch" && !near) return;
  if (arm.hand === "pocket" || arm.hand === "behind") return;
  void fit;
  if (p.wrist !== "watch") return moreWrist(g, arm, p.wrist, near);
  const prof: Profile = arm.skin.map(([t, a, b]) => [t, a + 0.8, b + 0.8] as const);
  const strap = g.mask(limbShape(arm, prof, 1.86, 1.98));
  g.paint(strap, M.leather);
  const q = on(arm, 1.92, 0.6);
  const dial = g.mask(oval(q[0], q[1], 3.2, 3.2));
  g.paint(dial, M.metal);
  g.paint(g.mask(oval(q[0], q[1], 1.9, 1.9)), M.jewel, { line: false });
  g.shade(g.stroke([[q[0], q[1]], [q[0], q[1] - 1.4]], 0.6), M.jewel, LINE);
}

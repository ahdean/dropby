/**
 * What's printed on cloth, woven or knitted into it: stripes, checks, flowers,
 * figures and textures, each worked out from a place on the garment, so it
 * goes round the body and down the sleeves and legs with it.
 */
import type { Print } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, clamp, hash, lerp, type Art, type Mask } from "./canvas";
import { M } from "./body";

/** A place on a piece of cloth. */
export interface Place {
  /** Across and down it, in units. */
  u: number;
  v: number;
  /** How far down from the neck, the shoulder or the waistband (units), and as a share of the whole length (0 … 1). */
  d: number;
  t: number;
}

/** The ones that are how a garment is cut or sewn rather than something on its cloth. */
export const CUT_PRINTS: readonly Print[] = ["denim", "raglan", "quilted", "tiers"];

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Soft random hills, about `size` units across: 0 … 1. */
const hills = (u: number, v: number, size: number, seed: number) => {
  const [x, y] = [u / size, v / size];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j].map((k) => k * k * (3 - 2 * k));
  const at = (p: number, q: number) => hash(i + p + seed * 17, j + q + seed * 31);
  return lerp(lerp(at(0, 0), at(1, 0), a), lerp(at(0, 1), at(1, 1), a), b);
};
/** A 4 × 4 pattern of thresholds, for one colour thinning out into another. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A printed or woven pattern: which places are in the second colour, or a shade off. */
export function pattern(g: Art, m: Mask, mat: number, kind: Print, place: (x: number, y: number) => Place) {
  const to = (test: (q: Place, px: number, py: number) => boolean, colour: number = M.accent) =>
    m.each((px, py, i) => {
      if (g.mat[i] === mat && g.tone[i] !== LINE && test(place(g.dx(px), g.dy(py)), px, py)) g.mat[i] = colour;
    });
  /** Which colour each place is in (nothing: as it is), and how much darker or lighter (percent). */
  const dye = (at: (q: Place, px: number, py: number) => readonly [mat: number | null, tex?: number] | null) =>
    m.each((px, py, i) => {
      if (g.mat[i] !== mat || g.tone[i] === LINE) return;
      const c = at(place(g.dx(px), g.dy(py)), px, py);
      if (!c) return;
      if (c[0] !== null) g.mat[i] = c[0];
      if (c[1]) g.tex[i] = clamp(g.tex[i] + c[1], -120, 120);
    });
  /** Small things scattered in rows, each a little out of line: the place from the middle of the nearest one, its angle and its number. */
  const scatter = (q: Place, w: number, h: number, jitter: number) => {
    const row = Math.floor(q.v / h);
    const u = q.u + (mod(row, 2) ? w / 2 : 0);
    const col = Math.floor(u / w);
    const id = hash(col + 3, row + 5);
    return { x: mod(u, w) - w / 2 - (hash(col, row) - 0.5) * jitter, y: mod(q.v, h) - h / 2 - (hash(row, col + 9) - 0.5) * jitter, id };
  };
  switch (kind) {
    case "stripes":
      return to((q) => mod(q.v, 9.4) < 4);
    case "thin":
      return to((q) => mod(q.v, 6) < 1.3);
    case "plaid": {
      g.texture(m, mat, (x, y) => {
        const q = place(x, y);
        const a = mod(q.u + 1.5, 13) < 6;
        const b = mod(q.v, 13) < 6;
        return a && b ? -95 : a || b ? -48 : 0;
      });
      return to((q) => mod(q.u + 1.5 - 2.6, 13) < 0.9 || mod(q.v - 2.6, 13) < 0.9);
    }
    case "gingham":
      g.texture(m, mat, (x, y) => {
        const q = place(x, y);
        // (one band of colour over white: half as strong as where two cross)
        return mod(q.u, 5.6) < 2.8 && mod(q.v, 5.6) < 2.8 ? -34 : 96;
      });
      return to((q) => mod(q.u, 5.6) >= 2.8 && mod(q.v, 5.6) >= 2.8);
    case "dots":
      return to((q) => {
        const row = Math.floor(q.v / 6.4);
        const x = mod(q.u + (row % 2 ? 3.8 : 0), 7.6) - 3.8;
        const y = mod(q.v, 6.4) - 3.2;
        return x * x + y * y < 2.4;
      });
    case "floral":
    case "hearts":
    case "stars":
      return m.each((px, py, i) => {
        if (g.mat[i] !== mat || g.tone[i] === LINE) return;
        const q = place(g.dx(px), g.dy(py));
        const row = Math.floor(q.v / 12);
        const col = Math.floor((q.u + (row % 2 ? 6.5 : 0)) / 13);
        const jx = (hash(col, row) - 0.5) * 3;
        const jy = (hash(row, col + 9) - 0.5) * 3;
        const x = mod(q.u + (row % 2 ? 6.5 : 0), 13) - 6.5 - jx;
        const y = mod(q.v, 12) - 6 - jy;
        const r = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        if (kind === "floral") {
          const petal = 2.1 + 1.3 * Math.cos(a * 5 + hash(col, row) * 6);
          if (r < 0.95) g.mat[i] = M.denimThread;
          else if (r < petal) g.mat[i] = M.accent;
          else if (Math.hypot(x - 4.2, y - 2.6) < 1.25 || Math.hypot(x + 4.4, y - 1.4) < 1.1) g.mat[i] = M.leaf;
        } else if (kind === "stars" ? r < 1.3 + 1.2 * Math.abs(Math.cos(a * 2.5 + 0.8)) : (x / 2.6) ** 2 + ((y - Math.sqrt(Math.abs(x)) * 0.9) / 2.2) ** 2 < 1) g.mat[i] = M.accent;
      });
    case "rib":
      return g.texture(m, mat, (x, y) => (mod(place(x, y).u, 3) < 1.1 ? -75 : 0));
    case "cable":
      return m.each((px, py, i) => {
        if (g.mat[i] !== mat || g.tone[i] === LINE) return;
        const q = place(g.dx(px), g.dy(py));
        const c = mod(q.u + 6, 12) - 6;
        if (Math.abs(c) > 3.5) {
          if (Math.abs(c) < 4.3) g.tone[i] = g.tone[i] >= BASE ? SHADE : DEEP;
          return;
        }
        const s = Math.sin((q.v / 9) * Math.PI);
        const near = Math.abs(c - s * 2.3) < 0.75 || Math.abs(c + s * 2.3) < 0.6;
        if (near) g.tone[i] = g.tone[i] >= BASE ? SHADE : DEEP;
        else if (Math.abs(c) < 1.2 && g.tone[i] === BASE) g.tone[i] = LIGHT;
      });
    case "broad":
      return to((q) => mod(q.d - 6, 26) < 13);
    case "ticking":
      return to((q) => { const u = mod(q.u, 7); return u < 0.8 || (u > 1.9 && u < 2.7); });
    case "pinstripe":
      return to((q) => mod(q.u, 5.2) < 0.75, M.jewel);
    case "windowpane":
      return to((q) => mod(q.u + 2, 12) < 0.9 || mod(q.v, 13) < 0.9);
    case "checker":
      return to((q) => mod(Math.floor(q.u / 5.4) + Math.floor(q.v / 5.4), 2) === 0);
    case "bigdots":
      return to((q) => { const { x, y } = scatter(q, 14, 11.5, 0); return x * x + y * y < 11; });
    case "geo":
      return to((q) => { const { x, y } = scatter(q, 7, 6, 0); return Math.abs(x) + Math.abs(y) < 1.3; });
    case "chevron":
      return to((q) => mod(q.v + Math.abs(mod(q.u, 11) - 5.5) * 0.95, 9.6) < 3.8);
    case "waves":
      return to((q) => mod(q.v + 1.7 * Math.sin(q.u * 0.62), 8.4) < 1.2);
    case "houndstooth":
      return to((q) => {
        const [i, j] = [mod(Math.floor(q.u / 1.25), 8), mod(Math.floor(q.v / 1.25), 8)];
        return (i + j) % 4 < 2 ? i < 4 : j < 4;
      });
    case "argyle":
      return dye((q) => {
        const f = (u: number) => Math.abs(mod(u, 17) - 8.5) / 8.5 + Math.abs(mod(q.v, 25) - 12.5) / 12.5;
        if (Math.abs(f(q.u + 8.5) - 1) < 0.07) return [M.jewel];
        return f(q.u) < 1 ? [mod(Math.floor(q.u / 17), 2) ? M.accent : null, mod(Math.floor(q.u / 17), 2) ? 0 : -56] : null;
      });
    case "fairisle":
      // bands of small figures round the yoke and the tops of the sleeves
      return dye((q) => {
        const x = Math.abs(mod(q.u, 9) - 4.5);
        const at = (from: number, high: number) => q.d >= from && q.d < from + high;
        if (at(5, 2.4)) return mod(q.u, 3) < 1.5 ? [M.accent] : null;
        if (at(9, 10)) { const y = Math.abs(q.d - 14); return x + y < 1.4 ? [M.jewel] : x + y < 4.4 ? [M.accent] : x > 3.4 && y > 3.6 ? [M.jewel] : null; }
        if (at(20.6, 1.3)) return [M.jewel];
        if (at(23.4, 5)) return Math.abs(q.d - 23.4 - x * 1.05) < 1.3 ? [M.accent] : null;
        if (at(30, 2.4)) return mod(q.u, 3) < 1.5 ? [M.jewel] : null;
        return null;
      });
    case "blanket":
      return dye((q) => {
        const y = mod(q.d - 14, 44);
        return y < 6 ? [M.accent] : y > 7.6 && y < 9.2 ? [M.jewel] : y > 10.8 && y < 14.4 ? [M.denimThread] : y > 16 && y < 17.4 ? [M.accent] : null;
      });
    case "tiedye":
      return dye((q) => {
        const [x, y] = [q.u, q.d - 30];
        const r = Math.hypot(x, y) + (hills(q.u, q.v, 7, 4) - 0.5) * 9;
        const k = Math.sin(r * 0.34 + Math.atan2(y, x) * 2);
        return k > 0.32 ? [M.accent, k < 0.5 ? 26 : 0] : k < -0.62 ? [null, 74] : k > 0.12 ? [null, -26] : null;
      });
    case "dip":
      return dye((q, px, py) => ((q.t - 0.42) * 2.3 > (BAYER[(px & 3) + (py & 3) * 4] + 0.5) / 16 ? [M.accent] : null));
    case "camo":
      return dye((q) => {
        const [a, b] = [hills(q.u, q.v * 1.4, 11, 1) * 0.7 + hills(q.u, q.v, 4.4, 2) * 0.3, hills(q.u, q.v * 1.4, 10, 3) * 0.7 + hills(q.u, q.v, 4, 5) * 0.3];
        return a > 0.58 ? [M.accent] : b > 0.6 ? [null, -96] : b < 0.36 ? [null, 40] : null;
      });
    case "leopard":
      return dye((q) => {
        const { x, y, id } = scatter(q, 7.4, 6.2, 2.6);
        const a = Math.atan2(y, x);
        const r = Math.hypot(x * (0.8 + id * 0.3), y);
        if (r < 1.1) return [M.accent, -30];
        return r < 2.5 && Math.cos(a * 3 + id * 9) > -0.62 ? [M.ink] : null;
      });
    case "zebra":
      return to((q) => Math.sin(q.v * 0.78 + hills(q.u, q.v, 13, 6) * 10 + Math.abs(q.u) * 0.16) > 0.3, M.ink);
    case "patchwork":
      return dye((q, px, py) => {
        const row = Math.floor(q.v / 17);
        const u = q.u + hash(row, 77) * 9;
        const col = Math.floor(u / 16);
        const [x, y] = [mod(u, 16), mod(q.v, 17)];
        if (x < 0.8 || y < 0.8) return [(px + py) % 3 ? M.jewel : null, -40];
        const k = Math.floor(hash(col + 11, row + 4) * 5.99);
        if (k === 0) return [M.accent];
        if (k === 1) return mod(q.u, 3.4) < 1.5 ? [M.accent] : null;
        if (k === 2) return [null, -80];
        if (k === 3) return mod(q.u, 4) < 2 === mod(q.v, 4) < 2 ? [M.accent, 30] : [null, 60];
        return k === 4 ? [null, 70] : null;
      });
    case "tweed":
      return dye((_q, px, py) => { const r = hash(px >> 1, py >> 1); return r < 0.1 ? [M.accent] : r < 0.3 ? [null, -46] : r > 0.88 ? [null, 40] : null; });
    case "flakes":
      return dye((q) => {
        const { x, y, id } = scatter(q, 15, 13, 3);
        const r = Math.hypot(x, y);
        return r < 0.7 + (id > 0.5 ? 3.2 : 1.6) * Math.abs(Math.cos(Math.atan2(y, x) * 3)) ** 5 ? [M.jewel] : null;
      });
    case "palms":
      return dye((q) => {
        const s = scatter(q, 17, 15, 4);
        const a = s.id * 6.28;
        const [x, y] = [s.x * Math.cos(a) + s.y * Math.sin(a), s.y * Math.cos(a) - s.x * Math.sin(a)];
        const leaf = Math.abs(y) < 3 * (1 - (x / 6.6) ** 2) && (Math.abs(y) < 0.55 || mod(x * 1.1 + Math.abs(y) * 1.2, 2.2) > 0.75);
        return leaf ? [s.id > 0.4 ? M.accent : M.leaf] : null;
      });
    case "eyelet":
      // small holes stitched into flowers
      return dye((q) => {
        const { x, y } = scatter(q, 11, 9.6, 0);
        const r = Math.hypot(x, y);
        const petal = Math.abs(r - 2.5) < 0.75 && Math.cos(Math.atan2(y, x) * 5) > 0.1;
        return petal || r < 0.7 ? [null, -112] : Math.abs(r - 4) < 0.4 ? [null, -22] : null;
      });
    case "waffle":
      return dye((q) => { const [x, y] = [mod(q.u, 3), mod(q.v, 3)]; return x < 1 || y < 1 ? [null, -44] : x > 2.2 && y > 2.2 ? [null, 24] : null; });
    case "cord":
      return dye((q) => { const x = mod(q.u, 2.3); return x < 0.8 ? [null, -58] : x > 1.6 ? [null, 14] : null; });
    case "diamond":
      // lightly padded, stitched in diamonds: each a small pillow
      return dye((q) => {
        const [a, b] = [mod(q.u + q.v * 0.86, 9.6), mod(q.u - q.v * 0.86, 9.6)];
        if (a < 0.85 || b < 0.85) return [null, -108];
        return a > 7.4 || b < 2.6 ? [null, -34] : a < 3.4 && b > 5 ? [null, 30] : null;
      });
    case "vquilt":
      // padded in chevrons that meet down the middle
      return dye((q) => {
        const y = mod(q.v - Math.abs(q.u) * 0.42, 9);
        return y < 0.95 ? [null, -112] : y < 3 ? [null, 30] : y > 6.6 ? [null, -44] : null;
      });
    default:
      return;
  }
}

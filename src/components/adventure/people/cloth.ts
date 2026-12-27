/**
 * What clothes are made of: how cloth folds, what its surface is like, how it
 * shines, and the small things sewn on it (seams, buttons, ribbing, fur). The
 * prints and weaves are in prints.ts, the garments in clothes.ts.
 */
import type { Fabric } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, hash, lerp, oval, smooth, type Art, Mask, type P } from "./canvas";
import { M } from "./body";

/**
 * A fold in cloth: crisp along the crease, then fading out across the dip, and
 * thinning away to nothing at its far end, with a little light along the
 * ridge beside it. `tone` DEEP is a heavier one; `crisp` makes the crease
 * itself a touch darker.
 */
export function fold(g: Art, clip: Mask, mat: number, a: P, b: P, bend: number, width: number, tone = SHADE, crisp = true) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  const n: P = [-dy / d, dx / d];
  const pts = Array.from({ length: 11 }, (_, i): P => {
    const t = i / 10;
    const s = Math.sin(t * Math.PI) * bend;
    return [a[0] + dx * t + n[0] * s, a[1] + dy * t + n[1] * s];
  });
  const w = width * 1.4;
  g.crease(clip, mat, pts, [w * 0.45, w, w * 0.8, w * 0.42, w * 0.12], tone === DEEP ? 118 : crisp ? 84 : 72, { lean: 1, lift: 16, from: 0.16, to: 0.62 });
  if (crisp) g.crease(clip, mat, pts.slice(0, 9), [0.7, 1.1, 0.5], 46, { lean: 1, from: 0.2, to: 0.6 });
}

/** Fur or yarn: the edge in soft tufts, lit from the left, with short hairs that lie outwards from `c`. */
export function fur(g: Art, m: Mask, c: P, mat: number, tuft: number, o: { seed?: number; cast?: number; on?: readonly number[] } = {}): Mask {
  const seed = o.seed ?? 0;
  const spots: P[] = [];
  const every = Math.max(1, Math.round(g.S * tuft * 0.6));
  const edge = g.rim(m, 1);
  edge.each((x, y) => {
    if (hash(Math.floor(x / every), Math.floor(y / every) + seed) < 0.72 && x % every === 0) spots.push([g.dx(x), g.dy(y)]);
  });
  edge.each((x, y) => {
    if (y % every === 0 && hash(x >> 1, y + seed) < 0.8) spots.push([g.dx(x), g.dy(y)]);
  });
  const comb = (q: P, len: number, w: number, j: number): Mask => {
    const a = Math.atan2(q[1] - c[1], q[0] - c[0]) + (hash(j, 41 + seed) - 0.5) * 0.7 + 0.24;
    return g.stroke([[q[0] - Math.cos(a) * len * 0.8, q[1] - Math.sin(a) * len * 0.8], q, [q[0] + Math.cos(a) * len * 0.5, q[1] + Math.sin(a) * len * 0.5]], [w, w * 0.8, 0.3]);
  };
  let all = m;
  spots.forEach((q, j) => { all = all.or(comb(q, tuft * 0.8, tuft * 0.56, j)); });
  all = g.neat(all);
  if (o.cast) g.cast(all, 0.6, o.cast, o.on);
  g.paint(all, mat);
  g.shade(g.away(all, tuft * 1.5, tuft * 1.2), mat, SHADE);
  // rows of short hairs
  const inner = all.minus(g.rim(all, 1));
  let j = 0;
  const box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  all.each((x, y) => { box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.y0 = Math.min(box.y0, y); box.y1 = Math.max(box.y1, y); });
  const step = Math.max(3, Math.round(tuft * g.S * 0.62));
  for (let y = box.y0 + 1; y <= box.y1; y += step) for (let x = box.x0 + ((((y - box.y0) / step) | 0) % 2) * (step >> 1); x <= box.x1; x += step) {
    j++;
    const q: P = [g.dx(x) + (hash(j, 43 + seed) - 0.5) * 1.6, g.dy(y) + (hash(j, 44 + seed) - 0.5) * 1.6];
    const u = (x - box.x0) / Math.max(1, box.x1 - box.x0) + (y - box.y0) / Math.max(1, box.y1 - box.y0);
    g.shade(comb(q, tuft * 0.5, 0.8, j).and(inner), mat, u < 0.8 ? (j % 3 ? LIGHT : SHADE) : u < 1.3 ? SHADE : DEEP);
  }
  return all;
}

/** The surface of a fabric. */
export function surface(g: Art, m: Mask, mat: number, f: Fabric) {
  switch (f) {
    case "heather":
      return g.texture(m, mat, (_x, _y, px, py) => {
        const r = hash(px >> 1, py);
        return r < 0.16 ? -6 : r > 0.88 ? 6 : 0;
      });
    case "fleece":
    case "wool":
      return g.texture(m, mat, (_x, _y, px, py) => {
        const r = hash(px, py);
        return r < 0.13 ? (f === "wool" ? -17 : -11) : r > 0.9 ? 14 : 0;
      });
    case "denim":
      return g.texture(m, mat, (_x, _y, px, py) => ((px + py) % 3 === 0 ? 14 : 0));
    case "twill":
      return g.texture(m, mat, (_x, _y, px, py) => ((px + py) % 4 === 0 ? -16 : 0));
    case "linen":
      return g.texture(m, mat, (_x, _y, px, py) => (hash(px, py >> 2) < 0.12 ? -12 : hash(px >> 2, py) < 0.12 ? 11 : 0));
    case "knit":
      return g.texture(m, mat, (_x, _y, px, py) => {
        const c = px % 4;
        const r = (py + (c === 1 || c === 2 ? 1 : 0)) % 3;
        return r === 0 ? -36 : c === 0 ? -14 : 0;
      });
    default:
      return;
  }
}

/** Shine for smooth fabrics: hard-edged streaks on the lit side. */
export function gloss(g: Art, m: Mask, mat: number, f: Fabric, streaks: readonly (readonly [P, P, number])[]) {
  if (f !== "leather" && f !== "nylon") return;
  for (const [a, b, w] of streaks) {
    // (bowed a little, as the light runs over something round)
    const bow = (b[1] - a[1]) * 0.07;
    const mid: P = [(a[0] + b[0]) / 2 - bow, (a[1] + b[1]) / 2];
    if (f === "nylon") {
      // (a soft light, not a stripe)
      g.crease(m, mat, smooth([a, mid, b], false), [0.6, w * 2, 0.6], -46, { from: 0.35, to: 0.45 });
      continue;
    }
    g.shade(g.stroke(smooth([a, mid, b], false), [0.4, w * 2, 0.4]).and(m), mat, LIGHT);
    g.shade(g.stroke(smooth([[lerp(a[0], mid[0], 0.45), lerp(a[1], mid[1], 0.45)], mid, [lerp(b[0], mid[0], 0.5), lerp(b[1], mid[1], 0.5)]], false), [0.2, w * 0.8, 0.2]).and(m), mat, SHINE);
  }
}

/** Seams stitched in thread: a quiet line, dashed for denim. */
export function seam(g: Art, clip: Mask, mat: number, pts: readonly P[], thread: boolean, w = 0.7) {
  const s = g.stroke(pts, w).and(clip);
  if (!thread) return g.shade(s, mat, DEEP);
  s.each((x, y, i) => {
    if (g.mat[i] === mat && g.tone[i] !== LINE) {
      if ((x + y) % 3 !== 0) {
        g.mat[i] = M.denimThread;
        g.tone[i] = SHADE;
      } else g.tone[i] = DEEP;
    }
  });
}

export const button = (g: Art, c: P, r: number, mat: number) => {
  const m = g.mask(oval(c[0], c[1], r, r));
  if (m.empty) m.set(Math.floor((c[0] - g.dx(0)) * g.S + 0.5), Math.floor((c[1] - g.dy(0)) * g.S + 0.5));
  const small = r * g.S <= 2.2;
  // (too small for an outline, it stands out by the shadow under it: white ones on a white shirt too)
  if (small && g.S >= 1.5) {
    const under = new Mask(m.w, m.h);
    m.each((x, y) => { for (const [i, j] of [[0, 1], [1, 1], [1, 0]]) if (!m.has(x + i, y + j)) under.set(x + i, y + j); });
    for (const k of [M.top, M.accent, M.inner]) g.shade(under.and(g.where(k)), k, SHADE);
  }
  g.paint(m, mat, { line: !small, tone: small ? LIGHT : BASE });
};

/** Ribbing: a band drawn in close vertical ticks. */
export function rib(g: Art, m: Mask, mat: number, across: (x: number, y: number) => number) {
  g.paint(m, mat, { tone: BASE });
  g.texture(m, mat, (x, y) => (((across(x, y) % 2.2) + 2.2) % 2.2 < 0.95 ? -90 : 0));
}

/** A pocket with a buttoned flap. */
export function flap(g: Art, mat: number, c: P, w: number, h: number, thread: boolean) {
  // (only as much of it as lies on the cloth: from the side, a chest pocket goes round the edge)
  const cloth = g.where(mat).or(g.where(M.accent));
  const k = g.mask([[c[0] - w / 2, c[1]], [c[0] + w / 2, c[1]], [c[0] + w / 2 - 0.4, c[1] + h], [c[0], c[1] + h + 1], [c[0] - w / 2 + 0.4, c[1] + h]]).and(cloth);
  seam(g, k, mat, [[c[0] - w / 2, c[1]], [c[0] - w / 2 + 0.4, c[1] + h], [c[0], c[1] + h + 0.6], [c[0] + w / 2 - 0.4, c[1] + h], [c[0] + w / 2, c[1]]], thread);
  const f = g.mask([[c[0] - w / 2 - 0.4, c[1] - 0.6], [c[0] + w / 2 + 0.4, c[1] - 0.6], [c[0] + w / 2 + 0.4, c[1] + 3], [c[0], c[1] + 4.6], [c[0] - w / 2 - 0.4, c[1] + 3]]).and(cloth);
  g.cast(f, 0, 1, mat);
  g.paint(f, mat, { lineTone: DEEP });
  let there = false;
  g.mask(oval(c[0] + 1.6, c[1] + 2.4, 0.6, 0.6)).and(cloth).each(() => (there = true));
  if (there) button(g, [c[0], c[1] + 2.4], 0.8, M.metal);
}

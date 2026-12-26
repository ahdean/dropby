/**
 * Clothes, cut on the skeleton: each garment has a fit (how much room it
 * leaves), a length, a neck, sleeves, a fabric (how it folds, shines and
 * what its surface is like) and the details that make it what it is: ribs,
 * seams, plackets, zips, drawcords, pockets.
 */
import { choiceOf, type BottomP, type Fabric, type Look, type TopP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, clamp, hash, lerp, oval, smooth, smoothstep, type Art, type Mask, type P, type Pt } from "./canvas";
import { M, trunkCore, armLine, armRegion, makeHand, topPoints, trunkLine, trunkRows, trunkShoulders } from "./body";
import { CX, along, armSeam, hipAt, hipLine, hipsOf, sidesOf, thighTop, drape, easeBy, limbShape, limbT, on, seamAt, wide, yoke, type Arm, type Profile, type HipLine, type Rig } from "./rig";
import { chestEdge, shadeArm, legLight, shadeLeg, shadeTrunk, type Fold } from "./form";

export interface Outfit {
  p: TopP;
  fabric: Fabric;
  /** Half the width of the garment at a height. */
  gw: (y: number, side?: number) => number;
  hem: number;
  /** Its front stays shut, half open or open. */
  outer: boolean;
  /** Extra width of the sleeves. */
  room: number;
  /** How far the cloth stands above the shoulder: the same for the body and the sleeve, so they meet. */
  lift: number;
  mat: number;
  sleeveMat: number;
  waistband: number;
  /** All of it as chosen (`p` leaves out what isn't seen from behind). */
  worn: TopP;
}

const FITS = { fitted: [0.8, 0.08, 0.8], regular: [1.7, 0.3, 1.4], relaxed: [2.7, 0.56, 2.3], oversized: [4.8, 0.86, 3.9] } as const;

const isDressLen = (len: TopP["len"]) => ["dress", "midi", "maxi"].includes(len);

/** How far out the legs reach on each side at a height, with `ease` of room, for what hangs round them: straight down, or a little in, from the widest place over it. */
function legReach(R: Rig, top: number, hem: number, ease: number): (y: number, side: number) => number {
  const sides = ([-1, 1] as const).map((s) => {
    const leg = R.legs.find((l) => l.side === s)!;
    const line = hipLine(R, leg, leg.skin, 0);
    const low = Array.from({ length: 40 }, (_, i) => on(leg, 0.3 + i * 0.045, wide(leg.skin, 0.3 + i * 0.045, 1)));
    return [...line.pts.map((q) => [q[0], q[1]] as P), ...low].filter((q) => q[1] > top && q[1] < hem + 6).map((q) => [q[1], (q[0] - R.T(0, q[1])[0]) * s] as const);
  });
  return (y, side) => sides[side < 0 ? 0 : 1].reduce((w, [ry, rx]) => (ry < y + 3 ? Math.max(w, rx + ease - Math.max(0, y - ry) * 0.05) : w), 0);
}

/** What of a top shows from behind: no opening, buttons, pockets or collar's leaves. */
const REAR = new Set<string>(["hem", "cuffs", "belt", "panels", "colourBlock", "bracers", "tuck", "sleevesInner", "cape", "patch", "racer", "furCollar", "thumbholes"]);
const fromBehind = (p: TopP): TopP => ({ ...p, open: undefined, neck: p.neck === "strap" ? "scoop" : p.neck === "turtle" || p.neck === "stand" ? p.neck : "crew", extras: p.extras?.filter((x) => REAR.has(x)) });

export function makeOutfit(look: Look, R: Rig): Outfit {
  const worn = (choiceOf(look, "top") as unknown as { p: TopP }).p;
  const own = R.rear ? fromBehind(worn) : worn;
  const bottom = (choiceOf(look, "bottom") as unknown as { p: BottomP }).p;
  // a close top goes into a skirt's waistband
  const tucked = R.sex === "f" && bottom.kind === "skirt" && own.fit === "fitted" && own.len === "waist" && !own.open && !own.extras?.includes("hem");
  const p: TopP = tucked ? { ...own, extras: [...(own.extras ?? []), "tuck"] } : own;
  const m = R.m;
  const woman = R.sex === "f";
  const fit = p.fit ?? "regular";
  const outer = !!p.open;
  const [e0, box0, room] = FITS[fit];
  // a man's shirt hangs from the chest rather than going in at the waist
  const box = woman ? box0 : Math.max(box0, 0.34);
  const e = e0 + (outer ? 1.2 : 0) + (p.pattern === "quilted" ? 3 : 0);
  const waistband = woman ? lerp(m.waist, m.hipTop, bottom.cut === "leggings" || bottom.cut === "wide" || bottom.kind === "skirt" ? 0.35 : 0.6) : m.hipTop - 1;
  const hem = {
    crop: woman ? Math.min(R.bustY + R.bustR + 13, waistband - 5) : lerp(m.under, m.waist, 0.45),
    waist: p.extras?.includes("tuck") ? waistband + 2 : m.hipTop + (woman ? 1 : 3),
    hip: lerp(m.hipTop, m.hip, 0.72),
    tunic: m.crotch + (R.seat ? 9 : 16),
    // (over a lap, the hem lies along the knees)
    dress: m.knee - (R.seat ? 1 : 25),
    midi: m.knee + (R.seat ? 16 : 28),
    maxi: m.ankle - 9,
    coat: m.knee - (R.seat ? 3 : 32),
    longcoat: m.knee + (R.seat ? 9 : 18),
  }[p.len];
  const flared = ["dress", "midi", "maxi", "coat", "longcoat", "tunic"].includes(p.len);
  const flare = R.seat ? 0 : (p.flare ?? 0);
  const drape = woman && !(flared && flare >= 2) ? { fitted: 0, regular: 0.16, relaxed: 0.5, oversized: 0.8 }[fit] : 0;
  const legs0 = bottom.kind === "skirt" ? 1.2 : bottom.kind === "shorts" ? (woman ? 3.4 : 2.4) : CUTS[bottom.cut ?? "straight"].room[0] + 0.8;
  const over = !flared && hem > waistband + 3 ? legs0 : 0;
  const reach = flared && hem > m.hip + 4 ? legReach(R, m.hipTop, hem, isDressLen(p.len) ? 1.2 : legs0 + 0.8) : null;
  const hips = R.hipsAside && !R.seat ? hipAt(R) : null;
  const gw = (y: number, side = 0): number => {
    const body = hips && side && y > m.hipTop - 4 && y < m.crotch + 12 ? hips(y, side) : R.bw(y, side);
    const straight = Math.max(R.bw(m.chest) * 0.97, R.bw(m.hip) * 0.93);
    let w = body;
    if (y > m.armpit) {
      const k = flared && flare >= 2 ? 0.08 : box;
      w = lerp(body, Math.max(body, straight), k * smoothstep((y - m.armpit) / 24));
    }
    // a loose top hangs from a woman's chest, rather than going in under it
    if (drape && y > R.bustY) w = Math.max(w, lerp(w, lerp(R.bw(R.bustY, side), Math.max(R.bw(m.hipTop), straight * 0.96), clamp((y - R.bustY) / (m.hipTop - R.bustY), 0, 1)), drape));
    if (p.extras?.some((x) => x === "belt" || x === "sash" || x === "wrapSash" || x === "laces")) w = lerp(w, body, Math.exp(-(((y - m.waist) / 12) ** 2)));
    if (flared && y > m.hipTop) {
      const t = clamp((y - m.hipTop) / (hem - m.hipTop), 0, 1.1);
      const legs = R.bw(m.hip) + 2;
      const end = [legs + 3, legs + 7, legs + 15, legs + 23][Math.min(3, Math.round(flare))] * (hem > m.knee ? 1 + (flare >= 2 ? 0.16 : 0.02) : 1);
      w = Math.max(w, lerp(R.bw(m.hipTop), end, flare >= 2 ? t ** 0.8 : t));
    }
    if (reach && y > m.hipTop) w = Math.max(w, Math.min(w + (R.seat ? 90 : 12), side ? reach(y, side) : Math.min(reach(y, -1), reach(y, 1))) - e);
    // worn over trousers it goes round them, not behind them
    if (over) w = Math.max(w, lerp(w, body + over - e, smoothstep((y - waistband + 14) / 16)));
    // (however loose it is, it lies close over the fullest place of a woman's chest)
    const close = woman ? Math.max(0, e - 2.2) * 0.85 * Math.exp(-(((y - R.bustY) / 13) ** 2)) : 0;
    return w + e - close + R.belly(y);
  };
  const fabric = p.fabric ?? (p.pattern === "denim" ? "denim" : p.pattern === "cable" || p.pattern === "rib" ? "knit" : "jersey");
  const raglan = p.pattern === "raglan";
  return { p, fabric, gw, hem, outer, room: room + (outer ? 0.8 : 0) + (p.pattern === "quilted" ? 2.6 : 0), lift: p.pattern === "quilted" ? 2 : outer ? 1.2 : 0.6, mat: M.top, sleeveMat: raglan ? M.accent : p.extras?.includes("sleevesInner") ? M.inner : M.top, waistband, worn };
}

// --- folds, fabrics and patterns -------------------------------------------------------------------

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

interface Place {
  /** Across (−1 … 1 on the trunk, units on a sleeve) and down (units). */
  u: number;
  v: number;
}

/** A printed or woven pattern: which places are in the second colour, or a shade off. */
function pattern(g: Art, m: Mask, mat: number, kind: NonNullable<TopP["pattern"]>, place: (x: number, y: number) => Place) {
  const to = (test: (q: Place, px: number, py: number) => boolean, colour = M.accent) =>
    m.each((px, py, i) => {
      if (g.mat[i] === mat && g.tone[i] !== LINE && test(place(g.dx(px), g.dy(py)), px, py)) g.mat[i] = colour;
    });
  const mod = (a: number, n: number) => ((a % n) + n) % n;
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
    default:
      return;
  }
}

/** Shine for smooth fabrics: hard-edged streaks on the lit side. */
function gloss(g: Art, m: Mask, mat: number, f: Fabric, streaks: readonly (readonly [P, P, number])[]) {
  if (f !== "leather" && f !== "nylon") return;
  for (const [a, b, w] of streaks) {
    // (bowed a little, as the light runs over something round)
    const bow = (b[1] - a[1]) * 0.07;
    const mid: P = [(a[0] + b[0]) / 2 - bow, (a[1] + b[1]) / 2];
    if (f === "nylon") {
      g.shade(g.stroke(smooth([a, mid, b], false), [0.2, w, 0.2]).and(m), mat, LIGHT);
      continue;
    }
    g.shade(g.stroke(smooth([a, mid, b], false), [0.4, w * 2, 0.4]).and(m), mat, LIGHT);
    g.shade(g.stroke(smooth([[lerp(a[0], mid[0], 0.45), lerp(a[1], mid[1], 0.45)], mid, [lerp(b[0], mid[0], 0.5), lerp(b[1], mid[1], 0.5)]], false), [0.2, w * 0.8, 0.2]).and(m), mat, SHINE);
  }
}

// --- tops ---------------------------------------------------------------------------------------------

const has = (o: Outfit, x: NonNullable<TopP["extras"]>[number]) => o.p.extras?.includes(x) ?? false;
const isDress = (o: Outfit) => ["dress", "midi", "maxi"].includes(o.p.len);

/** One side of a top, from the neck round the shoulder and down to the hem. */
function sideOf(R: Rig, o: Outfit, side: number, hem = o.hem): Pt[] {
  const m = R.m;
  const n = R.neckW + 1.6;
  const slope = m.shoulder - m.neck;
  // the shoulders themselves are added by `shoulders`, from the line they share with the arms
  const pts: Pt[] = R.aside ? topPoints(R, 1 + o.lift * 0.6, side) : [[n, m.neck - 4 - o.lift], [n + 1.4, m.neck], [R.shoulderX * 0.5, m.neck + slope * 0.7], [Math.min(R.shoulderX * 0.62, R.back(m.armpit) - 3), m.shoulder + 6], [o.gw(m.armpit, side) - 1, m.armpit - 2]];
  const rows = trunkRows(R, m.armpit + 1, hem, hem > m.hip ? 7 : 5);
  for (const y of rows) pts.push([o.gw(y, side), y, y === hem ? 1 : 0]);
  // a woman's top follows her chest out from the armpit (or round its armhole) to the fullest place
  if (R.sex === "f" && !R.aside) {
    const from = chestFrom(R, o);
    const over = pts.filter((p) => p[1] < from - 1 && p[1] < m.shoulder + 7);
    const arc = Array.from({ length: 7 }, (_, i): Pt => { const y = lerp(from, R.bustY, i / 7); return [chestSide(R, o, side, y), y]; });
    return [...over, ...arc, ...pts.filter((p) => p[1] >= R.bustY - 0.5)];
  }
  return pts;
}

const armless = (o: Outfit) => ["none", "straps", "offShoulder"].includes(o.p.sleeves);

/** Where the side of a woman's chest starts: at the armpit, or up in the armhole of a sleeveless top. */
const chestFrom = (R: Rig, o: Outfit) => (armless(o) ? Math.min(R.m.shoulder + 2, R.bustY - 12) : R.bustY - 1.2 * R.bustR);
/** How wide the side of a woman's top is over the fullest place of her chest: in at the armpit (or the armhole), then out in one arc that ends upright. */
function chestSide(R: Rig, o: Outfit, side: number, y: number): number {
  const from = chestFrom(R, o);
  // (with sleeves, from the end of the shoulder's seam)
  const arm = R.arms.find((a) => a.side === side) ?? R.arms[0];
  const cut = armless(o) ? R.shoulderX * (has(o, "racer") ? 0.54 : 0.7) : seamAt(R, arm, from);
  const p = clamp((y - from) / (R.bustY - from), 0, 1);
  const flat = lerp(cut, Math.max(o.gw(R.bustY, side), cut + 1), Math.sin((p * Math.PI) / 2) ** 1.6);
  // (turned, it's the line of her ribs and chest)
  const k = R.turned;
  return k ? lerp(flat, lerp(cut, o.gw(y, side), smoothstep((y - from) / Math.max(4, (R.bustY - from) * 0.45))), k) : flat;
}

/** A top's shoulders: up to the sleeve's seam, or to the edge of the armhole when it has no sleeves. */
function shoulders(g: Art, R: Rig, o: Outfit): Mask {
  if (!armless(o)) return trunkShoulders(g, R, o.lift, o.room);
  const m = R.m;
  const cut = R.shoulderX * (has(o, "racer") ? 0.54 : 0.74);
  // down from the shoulder, then round under the arm
  const holeOn = (side: number) => {
    const wide0 = Math.max(o.gw(m.armpit, side), cut + 1);
    return smooth([[m.neck - 10, cut + 1], [m.shoulder, cut], [m.shoulder + 9, cut - 0.6], [m.armpit - 6, lerp(cut, wide0, 0.34)], [m.armpit - 1.5, lerp(cut, wide0, 0.76)], [m.armpit + 1.5, wide0 + 0.4], [m.armpit + 5, wide0 + 5], [m.armpit + 9, wide0 + 9]], false);
  };
  const edge = (hole: readonly P[], y: number) => {
    let i = 1;
    while (i < hole.length - 1 && hole[i][0] < y) i++;
    const [y0, w0] = hole[i - 1];
    const [y1, w1] = hole[i];
    return lerp(w0, w1, clamp((y - y0) / (y1 - y0 || 1), 0, 1));
  };
  const woman = R.sex === "f";
  let all: Mask | null = null;
  for (const arm of R.arms) {
    const hole = holeOn(arm.side);
    const k = g.mask(yoke(R, arm, o.lift, 0.6)).where((x, y) => Math.abs(g.dx(x) - R.T(0, g.dy(y))[0]) < (woman ? chestSide(R, o, arm.side, g.dy(y)) : edge(hole, g.dy(y))) && g.dy(y) < m.armpit + (woman ? 0 : 2));
    all = all ? all.or(k) : k;
  }
  return all as Mask;
}
/** The part of a woman's top that's in front of an arm at her side: her chest, from the armpit down to where it ends (and all of a sleeveless top above it). `was` is the drawing before the arm: where it had nothing, the arm stays. */
function chestOver(g: Art, R: Rig, o: Outfit, arm: Arm, was: ReturnType<Art["copy"]>): { over: Mask; round: ((x: number, y: number) => boolean) | null; fore: Mask } {
  const body = g.once("top", () => bodyMask(g, R, o));
  const [elbow, wrist] = [on(arm, 1), on(arm, 2)];
  const inside = (q: P) => R.bw(R.bustY, arm.side) + 1.7 - Math.abs(q[0] - R.T(0, q[1])[0]);
  // (an arm folded up in front of it, hand at the chin, is all in front of it)
  // (a forearm that comes back across it stays in front, whole, with its sleeve and hand)
  const hand = makeHand(g, R, arm);
  let fore = g.mask(limbShape(arm, arm.skin, 0.94, 2.03));
  if (hand) fore = fore.or(hand.shape);
  if (!armless(o)) {
    const { end, prof, flat } = sleeveCut(o, arm);
    if (end > 1) fore = fore.or(g.mask(limbShape(arm, prof, 0.94, flat)));
  }
  // (beside an arm that hangs, it ends in its own round, and from there down the arm is in front)
  if (wrist[1] < R.m.armpit && inside(elbow) > -2) return { over: body.where(() => false), round: null, fore };
  const hangs = inside(wrist) < 8;
  const [from, to] = [armless(o) ? 0 : chestFrom(R, o), R.bustY + R.bustR + (hangs ? 0 : 5)];
  const wide = o.gw(R.bustY, arm.side) + 0.6;
  const out = (x: number, y: number) => (g.dx(x) - R.T(0, g.dy(y))[0]) * arm.side;
  const round = (x: number, y: number) => {
    const t = (g.dy(y) - R.bustY) / R.bustR;
    return t < 0 || out(x, y) < wide * (0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - t * t)));
  };
  const over = body.where((x, y) => {
    const Y = g.dy(y);
    return Y > from && Y < to && out(x, y) > 0 && (!hangs || round(x, y)) && ![0, M.hair, M.tips, M.mid].includes(was.mat[y * g.w + x]) && !fore.has(x, y);
  });
  return { over, round: hangs ? round : null, fore };
}
/** Puts a woman's chest back in front of an arm that was just drawn over it (`was`: the drawing before the arm), with its lower round in line where it lies on the arm. */
export function chestInFront(g: Art, R: Rig, o: Outfit, arm: Arm, was: ReturnType<Art["copy"]>) {
  const { over, round, fore } = chestOver(g, R, o, arm, was);
  const now = g.copy();
  if (over.empty) {
    // (what shows in the crook of an arm folded that tight is just a scrap: it's in shade)
    const all = g.area(() => true);
    const shade = (m: Mask, mat: number) => m.each((_x, _y, i) => { g.mat[i] = mat; g.tone[i] = SHADE; g.tex[i] = 0; });
    if (armless(o)) {
      const rest = all.where((_x, _y, i) => g.mat[i] !== o.mat);
      if (!o.p.pattern) shade(g.solid(rest, 14).minus(rest), M.skin);
    } else {
      const upper = g.mask(limbShape(arm, arm.skin, 0, Math.min(sleeveCut(o, arm).end, 1) - 0.06));
      const by = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy]));
      shade(upper.where((x, y, i) => g.mat[i] === M.skin && !by.some(([dx, dy]) => fore.has(x + dx, y + dy))), o.sleeveMat);
    }
    return;
  }
  const n = Math.max(1, Math.round(g.lw));
  // (what's left of the arm in front keeps its outline)
  const near = Array.from({ length: n }, (_, i) => [[i + 1, 0], [-i - 1, 0], [0, i + 1], [0, -i - 1]]).flat();
  g.restore(round ? over : over.where((x, y) => now.tone[y * g.w + x] !== LINE || !near.some(([a, b]) => fore.has(x + a, y + b))), was);
  if (!round) return;
  const drawn = (x: number, y: number) => { const i = y * g.w + x; return now.mat[i] !== was.mat[i] || now.tone[i] !== was.tone[i]; };
  const beside = Array.from({ length: n }, (_, i) => [[arm.side * (i + 1), 0], [0, i + 1]]).flat();
  g.shade(over.where((x, y) => g.dy(y) > R.bustY && beside.some(([a, b]) => !round(x + a, y + b) && drawn(x + a, y + b))), o.mat, LINE, true);
}
/** All of a top but its sleeves. */
const bodyMask = (g: Art, R: Rig, o: Outfit, hem = o.hem): Mask => {
  const top = shoulders(g, R, o);
  const m = g.neat(g.mask(bodyShape(R, o, hem)).or(top));
  // (where a sleeve is sewn on, its cut edge stays sharp, so it meets the sleeve)
  return armless(o) ? m : m.or(top);
};

/** What of a strap lies on the shoulders and below: it goes over them, a little proud of the line, and out of sight. */
const onShoulders = (g: Art, R: Rig, o: Outfit, strap: Mask): Mask => {
  const body = g.once("shoulders", () => trunkShoulders(g, R, o.lift, 0).or(trunkCore(g, R)));
  const up = Math.max(1, Math.round(g.S * 0.9));
  return strap.and(body.or(body.shift(0, -up))).or(strap.where((_x, y) => g.dy(y) > R.m.shoulder));
};

/** The outline of a top below the shoulders, its hem curved round the body (or in waves, for a full skirt). */
function bodyShape(R: Rig, o: Outfit, hem = o.hem): P[] {
  const right = sideOf(R, o, 1, hem);
  const left = sideOf(R, o, -1, hem);
  const pts: Pt[] = right.map(([u, y, k]) => [...R.T(u, y), k] as unknown as Pt);
  const [w, wl] = [right[right.length - 1][0], left[left.length - 1][0]];
  const flare = o.p.flare ?? 0;
  const waves = hem > R.m.crotch && flare >= 2;
  const n = waves ? 12 : 6;
  for (let i = 1; i < n; i++) {
    const u = lerp(1, -1, i / n);
    const bow = (1 - u * u) * (hem > R.m.crotch ? 3.4 : 2.2);
    const wob = waves ? Math.sin(i * 2.1 + 0.6) * 1.8 : 0;
    pts.push([...R.T(lerp(w, -wl, i / n), hem + bow + wob)] as unknown as Pt);
  }
  for (const [u, y, k] of left.reverse()) pts.push([...R.T(-u, y), k] as unknown as Pt);
  return smooth(pts);
}

/** The hole for the neck: its lower edge from left to right. */
function neckCurve(R: Rig, o: Outfit, kind: TopP["neck"]): Pt[] {
  const all = neckRing(R, o, kind);
  if (!R.aside || R.rear) return all;
  // from the side, only the nearer half of it is seen: from the back of the neck down to its front
  const k = (all.length - 1) / 2;
  const way = Math.sign(R.turn);
  // (her chest is out in front of its middle: it goes on over that, to the outline)
  const y = all[k][1];
  const edge = R.T(way * R.bw(y, way), y)[0];
  const front: P = [way * (edge - all[k][0]) > 1 ? lerp(all[k][0], edge, 0.7) : all[k][0], y];
  const out = [[front[0] + way * 3, front[1] + 0.3], [Math.max(way * edge, way * front[0]) * way + way * 8, front[1] - 1, 1]] as unknown as Pt[];
  return R.turn > 0 ? [...all.slice(0, k), [front[0], front[1]], ...out] : [...out.reverse(), [front[0], front[1]], ...all.slice(k + 1)];
}
function neckRing(R: Rig, o: Outfit, kind: TopP["neck"]): Pt[] {
  const m = R.m;
  const n = R.neckW + 1.4;
  const y0 = m.neck - 4;
  // (its ends are at the sides of the neck, and the rest lies on the front, wherever that is)
  const at = (u: number, y: number, k?: 1): Pt => {
    const [p, q] = [R.T(u, y), R.C(u, y)];
    const f = smoothstep((y - m.neck + 4) / 7);
    return [lerp(p[0], q[0], f), lerp(p[1], q[1], f), k] as unknown as Pt;
  };
  if (R.rear) {
    // the back of a collar is high, and runs down towards the front
    const down = R.facing(m.neck)[1] * 3.6;
    const low = kind === "scoop" ? 7 : kind === "turtle" || kind === "stand" ? 0 : 1.6;
    return [-1, -0.6, 0, 0.6, 1].map((u) => [...R.T(u * (n + (low > 4 ? 2.4 : 0)), m.neck - 3.4 + down * u + (1 - u * u) * low), Math.abs(u) === 1 ? 1 : 0] as unknown as Pt);
  }
  switch (kind) {
    case "v":
    case "wrap":
      return [at(-n, y0, 1), at(-n * 0.55, m.neck + 9), at(0, m.neck + (R.sex === "m" ? 17 : 22), 1), at(n * 0.55, m.neck + 9), at(n, y0, 1)];
    case "scoop":
    case "strap":
      if (R.sex === "f") return [at(-n - 3.4, y0 + 1, 1), at(-n * 1.22, m.neck + 6), at(-n * 0.72, m.neck + 13.4), at(0, m.neck + 15.6), at(n * 0.72, m.neck + 13.4), at(n * 1.22, m.neck + 6), at(n + 3.4, y0 + 1, 1)];
      return [at(-n - 3, y0 + 1, 1), at(-n * 0.98, m.neck + 9), at(0, m.neck + (R.sex === "m" ? 14 : 18)), at(n * 0.98, m.neck + 9), at(n + 3, y0 + 1, 1)];
    case "square":
      return [at(-n - 4, y0 + 1, 1), at(-n - 2, m.neck + 15, 1), at(0, m.neck + 16), at(n + 2, m.neck + 15, 1), at(n + 4, y0 + 1, 1)];
    case "boat":
      return [at(-n - 6, y0 + 2.4, 1), at(-n * 0.5, m.neck + 2.4), at(0, m.neck + 3.6), at(n * 0.5, m.neck + 2.4), at(n + 6, y0 + 2.4, 1)];
    case "collar":
    case "polo":
    case "sailor":
      return [at(-n, y0, 1), at(-n * 0.5, m.neck + 6), at(0, m.neck + (kind === "sailor" ? 20 : 12), 1), at(n * 0.5, m.neck + 6), at(n, y0, 1)];
    case "hood":
    case "stand":
      return [at(-n - 0.6, y0, 1), at(-n * 0.55, m.neck + 5), at(0, m.neck + 9), at(n * 0.55, m.neck + 5), at(n + 0.6, y0, 1)];
    default:
      return [at(-n, y0, 1), at(-n * 0.66, m.neck + 2.6), at(0, m.neck + 5.4), at(n * 0.66, m.neck + 2.6), at(n, y0, 1)];
  }
}
const holeOf = (R: Rig, curve: readonly Pt[]): P[] => [...smooth(curve, false), R.T(R.neckW + 9, R.m.neck - 26), R.T(-R.neckW - 9, R.m.neck - 26)];

/** What of a top lies behind the neck and head: a hood, the back of a collar, a cape. */
export function drawTopBack(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  // (from the side, all of a cape is on the nearer shoulder and down the back: `drawCape`)
  if (has(o, "cape") && !R.aside) {
    const w = R.shoulderX;
    const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 5)], [...R.T(-w * 0.9, m.shoulder - 6)], [...R.T(-w * 1.34, m.under)], [...R.T(-w * 1.5, m.hip)], [...R.T(-w * 1.62, m.knee - 16)], [...R.T(-w * 0.9, m.knee - 6)], [...R.T(-w * 0.2, m.knee - 13)], [...R.T(w * 0.6, m.knee - 4)], [...R.T(w * 1.6, m.knee - 15)], [...R.T(w * 1.5, m.hip)], [...R.T(w * 1.34, m.under)], [...R.T(w * 0.9, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 5)]] as unknown as Pt[]));
    g.paint(c, M.accent, { tone: SHADE });
    for (let i = 0; i < 6; i++) fold(g, c, M.accent, R.T(w * (-1.4 + i * 0.56), m.knee - 8), R.T(w * (-1.05 + i * 0.42), m.waist), 2, 3.4, DEEP, false);
  }
  if (o.p.neck === "hood") {
    const c = R.facing(m.neck)[1] * -5;
    const n = R.neckW;
    const h = g.mask(smooth([[...R.T(-n - 12, m.neck + 3)], [...R.T(-n - 11 + c, m.neck - 9)], [...R.T(-n * 0.7 + c, m.neck - 17)], [...R.T(n * 0.7 + c, m.neck - 17)], [...R.T(n + 11 + c, m.neck - 9)], [...R.T(n + 12, m.neck + 3)]] as unknown as Pt[]));
    g.paint(h, o.mat, { tone: SHADE });
    g.shade(g.mask(smooth([[...R.T(-n - 6, m.neck)], [...R.T(-n * 0.6 + c, m.neck - 13)], [...R.T(n * 0.6 + c, m.neck - 13)], [...R.T(n + 6, m.neck)]] as unknown as Pt[])).and(h), o.mat, DEEP);
  } else if (["collar", "polo", "stand", "turtle"].includes(o.p.neck)) {
    const n = R.neckW + 1.6;
    const h = g.mask(smooth([[...R.T(-n, m.neck - 1)], [...R.T(-n + 0.6, m.neck - 10)], [...R.T(n - 0.6, m.neck - 10)], [...R.T(n, m.neck - 1)]] as unknown as Pt[]));
    g.paint(h, o.mat, { tone: DEEP });
  }
}

/** Seams stitched in thread: a quiet line, dashed for denim. */
function seam(g: Art, clip: Mask, mat: number, pts: readonly P[], thread: boolean, w = 0.7) {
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

const button = (g: Art, c: P, r: number, mat: number) => {
  const m = g.mask(oval(c[0], c[1], r, r));
  if (m.empty) m.set(Math.floor((c[0] - g.dx(0)) * g.S + 0.5), Math.floor((c[1] - g.dy(0)) * g.S + 0.5));
  g.paint(m, mat, { line: r * g.S > 2.2, tone: r * g.S > 2.2 ? BASE : LIGHT });
};

/** Ribbing: a band drawn in close vertical ticks. */
function rib(g: Art, m: Mask, mat: number, across: (x: number, y: number) => number) {
  g.paint(m, mat, { tone: BASE });
  g.texture(m, mat, (x, y) => (((across(x, y) % 2.2) + 2.2) % 2.2 < 0.95 ? -90 : 0));
}

export function drawTop(g: Art, R: Rig, o: Outfit) {
  const { p, mat } = o;
  const m = R.m;
  const woman = R.sex === "f";
  const F = (a: number, y: number): P => {
    const q = R.across(a, y);
    return R.T(o.gw(y, q) * q, y);
  };
  /** The same, spread over all that's seen, for folds that go round. */
  const G = (a: number, y: number): P => {
    const q = R.across(a, y, true);
    return R.T(o.gw(y, q) * q, y);
  };
  const place = (x: number, y: number): Place => {
    const mid = R.T(0, y)[0];
    const w = o.gw(clamp(y, m.armpit, o.hem), x < mid ? -1 : 1) + 1.5;
    const u = clamp((x - mid) / w, -0.97, 0.97);
    return { u: (R.roundAt(u, y) / 1.4) * Math.max(w, R.sex === "f" ? 17 : 24) * 1.1, v: y - 3.2 * (1 - u * u) };
  };

  // what's worn under an open or sleeveless layer
  const under = p.open || has(o, "vest") || has(o, "bib") || has(o, "apron") || has(o, "laces");
  if (under && !has(o, "bib") && !has(o, "apron")) {
    const inner: Outfit = { ...o, p: { sleeves: "short", neck: p.neck === "collar" && has(o, "vest") ? "collar" : has(o, "lapels") || has(o, "vest") ? "collar" : "crew", len: "waist" }, gw: (y, s) => o.gw(y, s) - 1.4, hem: Math.min(o.hem - 1, m.hipTop + 6) };
    if (has(o, "tie") || p.open === "blazer" || has(o, "vest")) inner.p.neck = p.open === "blazer" && woman ? "scoop" : "collar";
    const nc = neckCurve(R, inner, inner.p.neck);
    const im = bodyMask(g, R, inner).minus(g.mask(holeOf(R, nc)));
    g.paint(im, M.inner);
    g.turn(im, M.inner, 6);
    fold(g, im, M.inner, R.C(-12, m.waist + 4), R.C(3, m.waist + 6), 1.4, 1.6, SHADE, false);
    if (inner.p.neck === "collar") shirtCollar(g, R, o, M.inner);
    else g.shade(g.stroke(smooth(nc, false), 1).and(im), M.inner, DEEP);
    if (has(o, "tie")) {
      const c = R.C(0, m.neck + 8);
      const b = R.C(0, m.waist + 4);
      const t = g.mask(smooth([[c[0] - 2.6, c[1] - 2, 1], [c[0] + 2.6, c[1] - 2, 1], [c[0] + 1.6, c[1] + 4, 1], [c[0] + 4, b[1] - 7], [b[0], b[1], 1], [c[0] - 4, b[1] - 7], [c[0] - 1.6, c[1] + 4, 1]]));
      g.paint(t, M.accent);
      g.shade(g.away(t, 2.4, 0), M.accent, SHADE);
      g.shade(g.stroke([[c[0] - 1.8, c[1] + 4], [c[0] + 1.8, c[1] + 4]], 0.8), M.accent, LINE, true);
      for (let i = 0; i < 6; i++) g.shade(g.stroke([[c[0] - 4, c[1] + 10 + i * 8], [c[0] + 4, c[1] + 5 + i * 8]], 1.1).and(t), M.accent, LIGHT);
    }
  }

  const curve = neckCurve(R, o, p.neck === "cowl" ? "scoop" : p.neck);
  let body = bodyMask(g, R, o);
  if (p.neck !== "turtle") body = body.minus(g.mask(holeOf(R, curve)));
  if (p.sleeves === "straps" || p.sleeves === "offShoulder") {
    // the top edge runs across the chest
    const y = m.armpit - (p.sleeves === "straps" ? 6 : 8);
    const cut = g.mask(smooth([[...R.T(-60, y - 60), 1], [...R.T(60, y - 60), 1], [...R.T(60, y + 2), 1], [...F(0.9, y + 1.4)], [...F(0.45, y - (p.sleeves === "straps" ? 4 : 0))], [...F(0, y + (p.neck === "v" ? 9 : 3.4)), p.neck === "v" ? 1 : 0], [...F(-0.45, y - (p.sleeves === "straps" ? 4 : 0))], [...F(-0.9, y + 1.4)], [...R.T(-60, y + 2), 1]] as unknown as Pt[]));
    body = body.minus(cut);
    if (p.sleeves === "straps") for (const s of sidesOf(R)) g.paint(onShoulders(g, R, o, g.stroke([F(s * 0.5, y - 2), R.T(s * (R.neckW + 5.4), m.neck - 3)], 2.2)), mat, { line: g.lw > 1, tone: g.lw > 1 ? BASE : SHADE });
  }

  // the opening down the front
  const gap = (top: number, mid: number, bottom: number, from: number, to: number): P[] => {
    return smooth([[...R.C(-top, from), 1], [...R.C(-mid, lerp(from, to, 0.5))], [...R.C(-bottom, to + 8), 1], [...R.C(bottom, to + 8), 1], [...R.C(mid, lerp(from, to, 0.5))], [...R.C(top, from), 1]] as unknown as Pt[]);
  };
  if (p.open === "jacket" || p.open === "shirt") body = body.minus(g.mask(gap(R.neckW * 0.8, 5.4, 8.6, m.neck - 4, o.hem)));
  if (p.open === "blazer" || p.open === "cardigan" || has(o, "vest")) {
    const low = p.open === "cardigan" ? lerp(m.under, m.waist, 0.1) : lerp(m.under, m.waist, has(o, "vest") ? 0 : 0.62);
    body = body.minus(g.mask(smooth([[...R.T(-R.neckW - 2, m.neck - 8), 1], [...R.C(-6, lerp(m.neck, low, 0.55))], [...R.C(0, low), 1], [...R.C(6, lerp(m.neck, low, 0.55))], [...R.T(R.neckW + 2, m.neck - 8), 1]] as unknown as Pt[])));
    if (p.open === "blazer") body = body.minus(g.mask([R.C(0, m.waist + 8), R.C(-6.4, o.hem + 10), R.C(6.4, o.hem + 10)]));
  }
  if (p.open === "zip") body = body.minus(g.mask(smooth([[...R.C(-R.neckW * 0.62, m.neck - 6), 1], [...R.C(0, lerp(m.chest, m.under, 0.1)), 1], [...R.C(R.neckW * 0.62, m.neck - 6), 1]] as unknown as Pt[])));

  // the shadow a loose hem throws on what's below
  g.cast(body.where((_x, y) => g.dy(y) > m.hipTop - 8), 0.8, isDress(o) ? 5 : 3);
  let whole = body;
  if (!armless(o)) for (const arm of R.arms) whole = whole.or(sleeveMask(g, R, o, arm));
  g.paint(body, mat, { line: trunkLine(g, R, g.solid(whole), woman && !armless(o) ? chestFrom(R, o) + 1 : undefined) });

  // form: round under the chest, and the side away from the light
  const snug = (p.fit ?? "regular") === "fitted";
  // folds: only where the cloth is pulled. One from each armpit, and the side the weight's on gathers at the waist
  const folds: Fold[] = [];
  const creases: (() => void)[] = [];
  const lead = R.turn > 0 ? -1 : 1;
  const loose = { fitted: 0, regular: 0.35, relaxed: 0.75, oversized: 1 }[p.fit ?? "regular"];
  if (p.pattern !== "quilted") {
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true) => {
      folds.push([from, to, width * 1.25, deep, bow]);
      if (line) creases.push(() => fold(g, body, mat, from, to, bow, width * 0.8, SHADE, false));
    };
    const low = Math.min(m.waist + 6, o.hem - 6);
    for (const s of [-1, 1]) {
      const big = s === lead;
      // from the armpit, down and in
      if (!woman) add(F(s * 1.02, m.armpit + 1), F(s * 0.42, m.under + 1), s * -2.4, big ? 2.8 : 2.2, big ? 0.5 : 0.36, !armless(o) && big);
      // at the waist: the side the weight's on gathers, the other is pulled straight
      if (has(o, "tuck")) add(F(s * 1.02, o.hem - 7), F(s * 0.42, o.hem - 1), s * 1.6, 1.9, 0.4);
      else if (o.hem > m.waist && big) {
        const hangs = loose > 0.5;
        add(F(s * 1.02, low - 1), F(s * (hangs ? 0.36 : 0.1), low + 3), s * 2.2, snug ? 2 : 3.2, hangs ? 0.36 : 0.46);
        add(F(s * 1.02, low - 11), F(s * (hangs ? 0.56 : 0.4), low - 5), s * 1.6, snug ? 1.7 : 2.6, hangs ? 0.3 : 0.4);
        if (!snug && !hangs) add(F(s * 1.02, low + 9), F(s * 0.3, low + 11), s * 1.2, 2.4, 0.34, false);
      } else if (o.hem > m.waist + 4) {
        add(F(s * 1.02, low + 3), F(s * 0.44, low + 6), s * 1.4, 2.2, 0.4);
        add(F(s * 1.02, low - 8), F(s * 0.56, low - 4), s * 1.2, 1.9, 0.3, false);
      }
      // loose cloth hangs from the chest in one long, soft fold a side
      if (loose > 0.5 && o.hem > m.waist) add(F(s * 0.5, woman ? R.bustY + R.bustR + 2 : m.under - 2), F(s * 0.36, o.hem - 4), s * -1.2, 3.6, 0.26, false);
    }
  }
  const chest = p.pattern === "quilted" ? 0 : p.open ? 0.5 : (snug ? 1 : { fitted: 1, regular: 0.8, relaxed: 0.55, oversized: 0.4 }[p.fit ?? "regular"]) * (o.outer && woman ? 0.7 : 1);
  shadeTrunk(g, body, mat, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest, round: isDress(o) ? 0.9 : 0.62, folds });
  for (const crease of creases) crease();
  if (p.pattern !== "quilted") pulls(g, R, o, body, F);
  if (isDress(o) || p.len === "coat" || p.len === "longcoat" || p.len === "tunic") skirtFolds(g, R, o, body, mat, G, p.flare ?? 0);
  gloss(g, body, mat, o.fabric, [
    [F(-0.7, m.shoulder + 2), F(-0.8, m.under - 4), 1.5],
    // (on a woman's top, one on each side)
    ...(woman ? [[F(0.7, m.shoulder + 2), F(0.8, m.under - 4), 1.5] as const] : []),
    [F(-0.72, m.waist - 8), F(-0.74, m.waist + 10), 1],
  ]);
  surface(g, body, mat, o.fabric);
  if (p.pattern && !["denim", "raglan", "quilted", "tiers"].includes(p.pattern)) pattern(g, body, mat, p.pattern, place);
  if (p.pattern === "quilted") quilt(g, body, mat, R, (y) => F(-1, y), (y) => F(1, y), m.neck + 7, o.hem);
  if (p.pattern === "raglan" || has(o, "panels")) for (const s of [-1, 1]) {
    const line = smooth([[...R.T(s * (R.neckW + 3), m.neck - 1)], [...F(s * 0.76, m.shoulder + 6)], [...F(s * 0.95, m.armpit)]] as unknown as Pt[], false);
    // (a raglan sleeve goes all the way up to the neck, in its own colour)
    if (p.pattern === "raglan") g.recolour(g.mask([...line, F(s * 1.5, m.armpit), R.T(s * 80, m.shoulder), R.T(s * 80, m.neck - 24), R.T(s * (R.neckW + 3), m.neck - 24)]).and(body), mat, o.sleeveMat);
    g.shade(g.stroke(line, 0.8).and(body), [mat, o.sleeveMat], DEEP);
  }
  if (has(o, "colourBlock") || p.pattern === "raglan") {
    if (has(o, "colourBlock")) g.recolour(g.mask([R.T(-70, m.neck - 20), R.T(70, m.neck - 20), F(1, m.chest - 1), F(0, m.chest + 3), F(-1, m.chest - 1)]).and(body), mat, M.accent);
  }

  if (R.rear) backSeams(g, R, o, body, F);

  // the neck
  const line = smooth(curve, false);
  drawNeck(g, R, o, body, line, F);
  // the front: buttons, zips, pockets
  drawFront(g, R, o, body, F);
  // the hem
  const hemLine = (y: number, from = -0.99, to = 0.99) => smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(from, to, i / 6); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.2] as Pt; }), false);
  if (has(o, "hem") || has(o, "cuffs") && ["hoodie", "bomber"].length && (p.neck === "hood" || has(o, "hem"))) {
    const h = 5;
    const w = o.gw(o.hem);
    const band = g.mask(smooth([[...R.T(-w + 0.4, o.hem - h), 1], [...R.T(0, o.hem - h + 2.2)], [...R.T(w - 0.4, o.hem - h), 1], [...R.T(w - 1.6, o.hem + 0.6), 1], [...R.T(0, o.hem + 2.8)], [...R.T(-w + 1.6, o.hem + 0.6), 1]] as unknown as Pt[]));
    const front = p.open === "jacket" || p.open === "shirt" ? band.minus(g.mask(gap(R.neckW * 0.8, 5.4, 8.6, m.neck - 4, o.hem))) : band;
    rib(g, front, has(o, "patch") ? M.accent : mat, (x) => x);
    g.shade(g.away(front, 7, 0), has(o, "patch") ? M.accent : mat, SHADE);
    // cloth blouses over it
    for (let i = 0; i < 7; i++) {
      const a = -0.86 + i * 0.29;
      const q = F(a, o.hem - h);
      g.shade(g.stroke([[q[0], q[1] + (1 - a * a) * 2], [q[0] + (hash(i) - 0.5) * 3, q[1] - 4 - hash(i, 2) * 5]], [1.2, 0.3]).and(body), mat, SHADE);
    }
  } else if (p.len !== "crop" && !has(o, "tuck") && g.S > 0.7 && p.pattern !== "quilted") seam(g, body, mat, hemLine(o.hem - 2.6), o.fabric === "denim", 0.6);
  if (has(o, "tuck"))
    for (const [a, up] of [[-0.3, 4], [0.06, 5.6], [0.34, 3.6]] as const) g.shade(g.stroke([F(a, o.hem + 3), F(a * 1.08, o.hem - up)], [1.2, 0.3]).and(body), mat, SHADE);
  drawExtras(g, R, o, body, F);
}

/** Places on and round the neck, given straight on (u from the middle): those at the sides of the neck stay there, those lower down lie on the front. */
const around = (R: Rig) => (u: number, y: number): P => {
  const [p, q] = [R.T(u, y), R.C(u, y)];
  const f = smoothstep((y - R.m.neck + 9) / 13);
  return [lerp(p[0], q[0], f), lerp(p[1], q[1], f)];
};

/** A shirt's collar: two leaves that fold down from the neck, open at the throat. */
function shirtCollar(g: Art, R: Rig, o: Outfit, mat: number, big = 1) {
  const m = R.m;
  const n = R.neckW + 1.6;
  const c = 0;
  const T = around(R);
  for (const s of sidesOf(R)) {
    const far = 1;
    const leaf = g.mask(
      smooth([[...T(s * (n - 1.4), m.neck - 9.4), 1], [...T(s * (n + 1), m.neck - 5)], [...T(s * (n + 6 * big) * far + c * 0.2, m.neck + 1.4)], [...T(c * 0.7 + s * 8.6 * big * far, m.neck + 12.4 * big), 1], [...T(c * 0.9 + s * 1.2, m.neck + 6.4), 1], [...T(c * 0.6 + s * n * 0.62, m.neck + 0.4)]] as unknown as Pt[]),
    );
    g.cast(leaf, 0.8, 1.6);
    g.paint(leaf, mat);
    if (s > 0) g.shade(g.away(leaf, 2.4, 0), mat, SHADE);
  }
}

function drawNeck(g: Art, R: Rig, o: Outfit, body: Mask, line: P[], F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const n = R.neckW + 1.6;
  const c = 0;
  const T = around(R);
  const inHole = (w: number, tone = BASE) => {
    // a band along the edge of the neck
    const b = g.stroke(line, w * 2).and(body);
    g.paint(b, mat, { tone, lineTone: DEEP });
    return b;
  };
  switch (p.neck) {
    case "crew":
      if (!p.open) {
        const b = inHole(has(o, "ruffle") ? 1.2 : 2.6);
        if (g.S > 1.7) g.texture(b, mat, (x) => (((x % 1.8) + 1.8) % 1.8 < 0.8 ? -60 : 0));
      } else inHole(2.4);
      return;
    case "henley": {
      inHole(2.4);
      const top = m.neck + 6;
      const b = g.mask([T(c - 2.6, top), T(c + 2.6, top), T(c + 2.6, top + 17), T(c - 2.6, top + 17)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 3; i++) button(g, T(c, top + 2.6 + i * 5.4), 0.9, M.jewel);
      return;
    }
    case "polo": {
      const top = m.neck + 9;
      const b = g.mask([T(c - 2.8, top), T(c + 2.8, top), T(c + 2.8, top + 14), T(c - 2.8, top + 14)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 2; i++) button(g, T(c, top + 4 + i * 5.6), 0.9, M.jewel);
      shirtCollar(g, R, o, p.pattern === "stripes" ? M.accent : mat, 0.94);
      return;
    }
    case "collar":
      if (!has(o, "lapels")) shirtCollar(g, R, o, p.pattern === "denim" || p.open ? mat : mat, p.open ? 1.12 : 1);
      return;
    case "turtle": {
      const tube = g.mask(smooth([[...T(-n - 0.4, m.neck - 1.4)], [...T(-n + 0.3, m.neck - 13), 1], [...T(c * 0.4, m.neck - 10.6)], [...T(n - 0.3, m.neck - 13), 1], [...T(n + 0.4, m.neck - 1.4)], [...T(c * 0.6, m.neck + 3.4)]] as unknown as Pt[]));
      const zipUp = p.open === "zip";
      g.cast(tube, 0.4, 1.6, mat);
      if (o.fabric === "knit") rib(g, tube, mat, (x) => x);
      else g.paint(tube, mat);
      g.turn(tube, mat, 4);
      g.shade(g.stroke(smooth([[...T(-n + 0.2, m.neck - 6.6)], [...T(c * 0.5, m.neck - 3.4)], [...T(n - 0.2, m.neck - 6.6)]] as unknown as Pt[], false), 1), mat, DEEP);
      if (zipUp) g.paint(g.stroke([T(c * 0.5, m.neck - 10), T(c * 0.8, m.neck + 4)], 1.1), M.metal, { line: false, tone: SHADE });
      return;
    }
    case "stand": {
      // a collar that stands up round the throat, its corners falling open
      for (const s of sidesOf(R)) {
        const near = s * R.turn <= 0 ? 1 : 0.8;
        const leaf = g.mask(smooth([[...T(s * (n + 1.6), m.neck + 0.6)], [...T(s * (n + 2), m.neck - 8.4)], [...T(s * (n - 0.4), m.neck - 12.6), 1], [...T(c * 0.6 + s * 5.2 * near, m.neck - 5)], [...T(c + s * 1.4, m.neck + 6), 1], [...T(c * 0.8 + s * n * 0.7, m.neck + 5)]] as unknown as Pt[]));
        g.cast(leaf, 0.6, 1.4);
        g.paint(leaf, mat);
        g.shade(s > 0 ? g.away(leaf, 3, 0) : g.away(leaf, 1.4, 0), mat, SHADE);
        if (has(o, "glow")) g.paint(g.stroke(smooth([[...T(s * (n - 0.6), m.neck - 10.6)], [...T(c * 0.6 + s * 6 * near, m.neck - 3.6)], [...T(c + s * 2.4, m.neck + 5)]] as unknown as Pt[], false), 0.8), M.glow, { line: false });
      }
      return;
    }
    case "hood": {
      // the hood's rolled edges, crossing below the throat
      for (const s of R.aside ? sidesOf(R) : R.turn > 0 ? [1, -1] : [-1, 1]) {
        const roll = g.mask(smooth([[...T(s * (n + 0.2), m.neck - 11), 1], [...T(s * (n + 7), m.neck - 6)], [...T(s * (n + 9), m.neck + 1)], [...T(c * 0.6 + s * 8, m.neck + 9)], [...T(c - s * 2.6, m.neck + 13.6), 1], [...T(c * 0.7 + s * 3, m.neck + 6)], [...T(s * (n - 1), m.neck - 1)]] as unknown as Pt[]));
        g.cast(roll, 0.6, 1.8, mat);
        g.paint(roll, mat);
        g.shade(g.away(roll, 2.4, 1.6), mat, SHADE);
        fold(g, roll, mat, T(s * (n + 6), m.neck - 3), T(c * 0.6 + s * 5, m.neck + 6), s * -1, 1, SHADE, false);
        surface(g, roll, mat, o.fabric);
      }
      if (has(o, "drawstrings")) {
        for (const s of [-1, 1]) {
          const a = T(c + s * 4.6, m.neck + 9);
          const b: P = [a[0] + s * 0.8, a[1] + (s < 0 ? 15 : 12.6)];
          g.paint(g.stroke(smooth([[a[0], a[1]], [a[0] + s * 1.4, a[1] + 6], [b[0], b[1]]], false), 1.3), M.accent, { line: false });
          button(g, a, 0.9, M.metal);
          g.paint(g.stroke([b, [b[0], b[1] + 2]], 1.5), M.metal, { line: false, tone: SHADE });
        }
      }
      return;
    }
    case "sailor": {
      for (const s of sidesOf(R)) {
        const leaf = g.mask(smooth([[...T(s * n, m.neck - 6), 1], [...T(s * R.shoulderX * 0.86, m.neck + 4)], [...F(s * 0.86, m.chest - 4), 1] as unknown as Pt, [...T(c + s * 1, m.neck + 21), 1], [...T(c * 0.6 + s * n * 0.6, m.neck + 5)]] as unknown as Pt[])).and(body);
        // (it ends at the sleeve's seam, so the arm that's drawn next meets it cleanly)
        g.cast(leaf, 0.6, 1.6, mat);
        g.paint(leaf, M.accent);
        if (s > 0) g.turn(leaf, M.accent, 4);
        g.recolour(g.stroke(smooth([[...T(s * R.shoulderX * 0.62, m.neck + 3)], [...F(s * 0.6, m.chest - 8)], [...T(c + s * 2, m.neck + 17)]] as unknown as Pt[], false), 1.1).and(leaf), M.accent, M.jewel);
      }
      return;
    }
    case "wrap": {
      // one side laid over the other, edged with a band
      const over = R.turn >= 0 ? 1 : -1;
      const end = F(-over * 0.62, m.waist - 1);
      const a = T(over * n, m.neck - 4);
      const band = has(o, "wrapSash") ? M.accent : mat;
      const y0 = T(-over * n, m.neck - 4);
      const cross = T(c, m.neck + 21);
      g.paint(g.stroke(smooth([[y0[0], y0[1]], [...T(-over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]]] as unknown as Pt[], false), 3).and(body.or(g.stroke([y0, cross], 3))), band, { lineTone: DEEP });
      const run = smooth([[a[0], a[1]], [...T(over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]], [end[0], end[1]]] as unknown as Pt[], false);
      const s = g.stroke(run, 3.4);
      g.cast(s, 0.6, 1.8, mat);
      g.paint(s, band, { lineTone: LINE });
      return;
    }
    case "cowl": {
      const h = g.mask(smooth([[...T(-n - 4, m.neck - 3)], [...T(-n - 2, m.neck + 8)], [...T(c, m.neck + 22)], [...T(n + 2, m.neck + 8)], [...T(n + 4, m.neck - 3)], [...T(n - 2, m.neck + 3)], [...T(c, m.neck + 9)], [...T(-n + 2, m.neck + 3)]] as unknown as Pt[]));
      g.paint(h, mat);
      for (const d of [0, 5]) fold(g, h, mat, T(-n - 1 + d, m.neck + 3 + d), T(n + 1 - d, m.neck + 4 + d), -9, 2.4);
      return;
    }
    default:
      // v, scoop, square, boat: a narrow bound edge
      inHole(1.3, DEEP);
  }
}

/** What a top has on its back: a shirt's yoke with its pleat, a tailored jacket's middle seam and vent, a coat's flap, a jumper's nothing. */
function backSeams(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { worn: p, mat } = o;
  const m = R.m;
  const denim = o.fabric === "denim";
  const T = (u: number, y: number) => R.C(u, y);
  const across = (y: number, dip: number) => smooth([[...F(-0.98, y)], [...F(0, y + dip)], [...F(0.98, y)]] as unknown as Pt[], false);
  const shirt = p.neck === "collar" && !isDress(o) && o.fabric !== "knit" && p.open !== "blazer" && p.open !== "cardigan";
  if (shirt || denim || p.pattern === "plaid") {
    seam(g, body, mat, across(lerp(m.shoulder, m.armpit, 0.62), 1.6), denim);
    if (denim) for (const s of [-1, 1]) seam(g, body, mat, [F(s * 0.42, lerp(m.shoulder, m.armpit, 0.62) + 1.4), F(s * 0.3, o.hem - 6)], true);
    else g.crease(body, mat, [T(0, lerp(m.shoulder, m.armpit, 0.62) + 2), T(0, m.waist)], [2.6, 1], 60, { from: 0.02, to: 0.7 });
  }
  if (p.open === "blazer" || p.len === "coat" || p.len === "longcoat" || p.extras?.includes("lapels")) {
    const long = p.len === "coat" || p.len === "longcoat";
    g.shade(g.stroke([T(0, m.neck + 6), T(0, o.hem + 3)], 0.7).and(body), mat, DEEP);
    // the vent: one side lies over the other
    const from = long ? lerp(m.hip, o.hem, 0.3) : lerp(m.waist, o.hem, 0.42);
    g.shade(g.stroke([T(0, from), T(0.4, o.hem + 3)], 1).and(body), mat, LINE, true);
    g.crease(body, mat, [T(1.6, from), T(2.4, o.hem + 2)], [0.8, 3], 80, { lean: 1, from: 0.3, to: 0.02 });
  }
}

function drawFront(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const c = 0;
  const denim = o.fabric === "denim";
  const T = (u: number, y: number) => R.C(u, y);
  const N = around(R);
  const down = (u: number, from: number, to: number) => smooth([[...T(u, from)], [...T(u, (from + to) / 2)], [...T(u, to)]] as unknown as Pt[], false);
  if (has(o, "buttons") && !p.open && !has(o, "vest")) {
    const top = p.neck === "collar" || p.neck === "v" ? m.neck + 12 : m.neck + 7;
    const end = o.hem - 3;
    seam(g, body, mat, down(-2.8, top - 2, end + 4), denim);
    g.shade(g.stroke(down(2.8, top, end + 5), 0.9).and(body), mat, DEEP);
    const n = Math.round((end - top) / 11);
    for (let i = 0; i <= n; i++) button(g, T(0, lerp(top + 2, end - 3, i / n)), 1, p.len === "coat" ? M.metal : M.jewel);
  }
  if (p.open === "cardigan" || has(o, "vest")) {
    const low = p.open === "cardigan" ? lerp(m.under, m.waist, 0.1) : m.under;
    for (const s of sidesOf(R)) {
      const edge = smooth([[...N(c + s * (R.neckW + 2.4), m.neck - 6)], [...N(c * 1.1 + s * 7, lerp(m.neck, low, 0.55))], [...N(c * 1.1 + s * 1.6, low + 1)], [...T(s * 1.6, o.hem)]] as unknown as Pt[], false);
      const b = g.stroke(edge, 3.4).and(body);
      g.paint(b, has(o, "vest") && !has(o, "buttons") ? mat : mat, { lineTone: DEEP });
      g.texture(b, mat, (_x, y) => (((y % 1.8) + 1.8) % 1.8 < 0.8 ? -40 : 0));
    }
    g.shade(g.stroke(down(0, low, o.hem + 3), 0.9).and(body), mat, LINE, true);
    if (has(o, "buttons")) for (let i = 0; i < 4; i++) button(g, T(1.8, lerp(low + 5, o.hem - 5, i / 3)), 1.2, M.jewel);
  }
  if (p.open === "zip" || has(o, "halfZip")) {
    const from = has(o, "halfZip") ? m.neck + 2 : lerp(m.chest, m.under, 0.1);
    const to = has(o, "halfZip") ? m.chest + 4 : o.hem + 2;
    g.shade(g.stroke(down(-1.5, from, to), 0.7).and(body), mat, DEEP);
    g.shade(g.stroke(down(1.6, from, to), 0.7).and(body), mat, DEEP);
    g.paint(g.stroke(down(0, from, to), 1.1).and(body), has(o, "glow") ? M.glow : M.metal, { line: false, tone: SHADE });
    const q = T(0, from + 1);
    g.paint(g.stroke([q, [q[0] + 0.4, q[1] + 3.6]], 1.6), M.metal, { line: false, tone: LIGHT });
  }
  if (p.open === "blazer" || has(o, "lapels")) {
    const low = p.open === "blazer" ? lerp(m.under, m.waist, 0.62) : has(o, "belt") || p.len === "coat" ? m.chest + 6 : m.chest;
    for (const s of sidesOf(R)) {
      const far = s * R.turn > 0 ? 1 - 0.2 * Math.abs(R.turn) : 1;
      const lapel = g.mask(smooth([[...N(s * (R.neckW + 1.4), m.neck - 6), 1], [...N(s * (R.neckW + 9) * far, m.neck + 8), 1], [...N(c * 0.6 + s * 12 * far, m.neck + 11), 1], [...N(c * 0.6 + s * 15.4 * far, m.neck + 16), 1], [...N(c + s * 8 * far, m.chest + 4)], [...N(c * 1.1 + s * 0.4, low), 1], [...N(c * 1.1 + s * 5.4, lerp(m.neck, low, 0.55))]] as unknown as Pt[]));
      g.cast(lapel, 0.8, 1.6, mat);
      g.paint(lapel, mat);
      if (s > 0) g.shade(g.away(lapel, 3.4, 0), mat, SHADE);
      g.shade(g.stroke([N(s * (R.neckW + 4) * far, m.neck + 7), N(c * 0.6 + s * 12 * far, m.neck + 11)], 0.9).and(lapel), mat, LINE, true);
      if (o.fabric === "leather") g.shade(g.stroke([N(s * (R.neckW + 5) * far, m.neck + 10), N(c + s * 7 * far, m.chest - 2)], [0.4, 1.3, 0.4]).and(lapel), mat, SHINE);
    }
    if (p.open === "blazer") {
      button(g, T(1.6, low + 3), 1.3, M.metal);
      for (const s of [-1, 1]) {
        const y = lerp(m.waist, m.hip, 0.42);
        const a = F(s * 0.44, y);
        const b = F(s * 0.86, y - 1.4);
        g.paint(g.mask([a, b, [b[0], b[1] + 3.6], [a[0], a[1] + 3.6]]), mat, { lineTone: DEEP });
      }
      seam(g, body, mat, [F(-0.62, m.chest), F(-0.46, m.waist + 8)], false);
      seam(g, body, mat, [F(0.62, m.chest), F(0.46, m.waist + 8)], false);
      const hk = F(-0.62, m.chest - 7);
      g.shade(g.stroke([hk, [hk[0] + 6, hk[1] - 1]], 1), mat, DEEP);
    }
  }
  if (has(o, "doubleButtons")) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) button(g, T(s * 7, lerp(m.under - 2, m.hipTop + 6, i / 2)), 1.6, M.metal);
  if ((has(o, "doubleButtons") || p.len === "coat") && !p.open && !R.rear) g.shade(g.stroke(down(-2.4, m.chest + 6, o.hem + 3), 0.9).and(body), mat, LINE, true);
  if (has(o, "pocket") && p.neck === "hood") {
    // one wide pocket for both hands
    const y0 = lerp(m.waist, m.hipTop, 0.5);
    const y1 = o.hem - 6;
    const k = g.mask(smooth([[...F(-0.34, y0), 1], [...F(0.34, y0), 1], [...F(0.62, y1 - 4), 1], [...F(0.62, y1), 1], [...F(0, y1 + 2.4)], [...F(-0.62, y1), 1], [...F(-0.62, y1 - 4), 1]] as unknown as Pt[]));
    g.paint(k, mat, { lineTone: DEEP });
    g.shade(g.away(k, 3.4, 0), mat, SHADE);
    surface(g, k, mat, o.fabric);
  } else if (has(o, "pocket")) patch(g, R, o, F, -0.46, m.chest - 7, 9, 10);
  if (has(o, "pockets")) {
    if (p.pattern === "denim" || p.pattern === "plaid") {
      for (const s of [-1, 1]) flap(g, o, F, s * 0.5, m.chest - 6, 10.4, 9.6, denim);
      if (denim) for (const s of [-1, 1]) seam(g, body, mat, [F(s * 0.3, m.chest + 6), F(s * 0.4, o.hem - 5)], true);
    } else
      for (const s of [-1, 1]) {
        const a = F(s * 0.44, lerp(m.waist, o.hem, 0.52));
        const b = F(s * 0.84, lerp(m.waist, o.hem, 0.52) - 5);
        g.shade(g.stroke([a, b], 1.4).and(body), mat, LINE, true);
        g.shade(g.stroke([[a[0], a[1] + 1.6], [b[0], b[1] + 1.6]], 0.8).and(body), mat, DEEP);
      }
  }
  if (denim && p.open) {
    seam(g, body, mat, [F(-0.96, m.shoulder + 8), F(-0.2, m.shoulder + 10)], true);
    seam(g, body, mat, [F(0.96, m.shoulder + 8), F(0.2, m.shoulder + 10)], true);
    for (let i = 0; i < 4; i++) button(g, T(8.4, lerp(m.neck + 18, o.hem - 8, i / 3)), 1, M.metal);
  }
}

/** A plain patch pocket. */
function patch(g: Art, R: Rig, o: Outfit, F: (a: number, y: number) => P, a: number, y: number, w: number, h: number) {
  const c = F(a, y);
  const k = g.mask(smooth([[c[0] - w / 2, c[1], 1], [c[0] + w / 2, c[1], 1], [c[0] + w / 2, c[1] + h * 0.8, 1], [c[0], c[1] + h, 1], [c[0] - w / 2, c[1] + h * 0.8, 1]]));
  g.paint(k, o.mat, { lineTone: DEEP });
  g.shade(g.stroke([[c[0] - w / 2, c[1] + 1.8], [c[0] + w / 2, c[1] + 1.8]], 0.6), o.mat, SHADE);
  void R;
}

/** A pocket with a buttoned flap. */
function flap(g: Art, o: Outfit, F: (a: number, y: number) => P, a: number, y: number, w: number, h: number, thread: boolean) {
  const c = F(a, y);
  const k = g.mask([[c[0] - w / 2, c[1]], [c[0] + w / 2, c[1]], [c[0] + w / 2 - 0.4, c[1] + h], [c[0], c[1] + h + 1], [c[0] - w / 2 + 0.4, c[1] + h]]);
  const old = k.where((_x, _y, i) => g.mat[i] === o.mat || g.mat[i] === M.accent);
  seam(g, old, o.mat, [[c[0] - w / 2, c[1]], [c[0] - w / 2 + 0.4, c[1] + h], [c[0], c[1] + h + 0.6], [c[0] + w / 2 - 0.4, c[1] + h], [c[0] + w / 2, c[1]]], thread);
  const f = g.mask([[c[0] - w / 2 - 0.4, c[1] - 0.6], [c[0] + w / 2 + 0.4, c[1] - 0.6], [c[0] + w / 2 + 0.4, c[1] + 3], [c[0], c[1] + 4.6], [c[0] - w / 2 - 0.4, c[1] + 3]]);
  g.cast(f, 0, 1, o.mat);
  g.paint(f, o.mat, { lineTone: DEEP });
  button(g, [c[0], c[1] + 2.4], 0.8, M.metal);
}

/** Puffs of a quilted jacket: each band swells between its seams. */
function quilt(g: Art, m: Mask, mat: number, R: Rig, l: (y: number) => P, r: (y: number) => P, from: number, to: number) {
  const n = Math.round((to - from) / 11);
  for (let i = 0; i <= n; i++) {
    const y = lerp(from, to, i / n);
    const a = l(y);
    const b = r(y);
    const s: P[] = smooth([[a[0], a[1]], [(a[0] * 2 + b[0]) / 3, a[1] + 1.8], [(a[0] + b[0] * 2) / 3, b[1] + 1.8], [b[0], b[1]]], false);
    // (each pocket of down is round: it turns into shade towards the seam under it, and catches the light at its top)
    g.crease(m, mat, s, [5, 7, 7, 7.4], 100, { lean: -1, from: 0.02, to: 0.02 });
    g.shade(g.stroke(s, 0.9).and(m), mat, DEEP);
    g.crease(m, mat, s.slice(1, Math.floor(s.length * 0.66)).map((q) => [q[0], q[1] + 3.2] as P), [1.4, 4, 1.4], -76);
    for (let j = 0; j < 7; j++) {
      const q = s[Math.floor(((j + 0.5) / 7) * (s.length - 1))];
      g.crease(m, mat, [q, [q[0] + (hash(i, j) - 0.5) * 2, q[1] - 3.6]], [1.8, 0.5], 80, { from: 0.02, to: 0.8 });
      g.crease(m, mat, [q, [q[0] + (hash(j, i) - 0.5) * 2, q[1] + 3.4]], [1.8, 0.5], 80, { from: 0.02, to: 0.8 });
    }
  }
  void R;
}

/** Folds of a skirt: long wedges of shade that open towards the hem. */
/** The small creases where a top is pulled: in from each side under the chest and at the waist, and down from each armpit. A fine line with a sliver of shade under it, a little different on each side. */
function pulls(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  if (g.S < 1.2) return;
  const m = R.m;
  const woman = R.sex === "f";
  const fit = o.p.fit ?? "regular";
  const thick = o.fabric === "leather" || o.fabric === "wool" || o.fabric === "fleece" || o.fabric === "knit";
  const loose = fit === "relaxed" || fit === "oversized";
  const w = thick ? 1.5 : 1.1;
  const low = Math.min(o.hem - 4, m.hipTop + 6);
  const crease = (s: number, a: number, y: number, b: number, z: number, bend: number, wide = w) => {
    if (y < low && z < low) fold(g, body, o.mat, F(s * a, y), F(s * b, z), s * bend, wide, SHADE, !thick);
  };
  const lead = R.turn > 0 ? -1 : 1;
  const ribs = woman ? R.bustY + R.bustR + 3 : m.under + 1;
  for (const s of [-1, 1]) {
    // (a woman's are the same on both sides, as they lie right under her chest)
    const k = woman ? 0.86 : s === lead ? 1 : 0.72;
    if (loose) {
      // (loose cloth hangs in a few long folds)
      crease(s, 0.98, ribs + 2, 1 - 0.42 * k, ribs + 13, -1.8, w * 1.5);
      continue;
    }
    crease(s, 1.02, ribs, 1 - 0.4 * k, ribs + 2.6, 1.1);
    crease(s, 1.02, m.waist - 4, 1 - 0.62 * k, m.waist - 1.6, 1.4);
  }
  // down from the armpit, over the side of the chest
  if (!armless(o) || !woman) for (const s of [-1, 1]) crease(s, armless(o) ? 0.96 : 1, m.armpit - 1, woman ? 0.72 : 0.66, m.armpit + (woman ? 3.4 : 5), woman ? -1.2 : s === lead ? -1.4 : -1, w * 1.2);
}

function skirtFolds(g: Art, R: Rig, o: Outfit, body: Mask, mat: number, F: (a: number, y: number) => P, flare: number) {
  const m = R.m;
  const from = has(o, "belt") || has(o, "sash") || isDress(o) ? m.waist + 2 : m.hipTop;
  const n = flare >= 3 ? 7 : flare >= 2 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = lerp(-0.86, 0.86, (i + 0.5) / n) + (hash(i, 71) - 0.5) * 0.1;
    const start = lerp(from, o.hem, 0.08 + hash(i, 72) * 0.36);
    const w = (flare >= 2 ? 0.12 : 0.06) + hash(i, 73) * 0.05;
    const line = smooth([F(a * 0.86, start), F(a - w * 0.1, lerp(start, o.hem, 0.6)), F(a - w * 0.4, o.hem + 6)], false);
    const deep = F(a + w, o.hem + 6)[0] - F(a - w * 0.4, o.hem + 6)[0];
    // a fold that opens towards the hem: crisp down one side, fading out down the other, with soft light on the round of the next
    g.crease(body, mat, line, [0.5, deep * 0.6, deep * 1.05, deep * 1.3], 96, { lean: -1, lift: 18, from: 0.45, to: 0.02 });
    g.crease(body, mat, line, [0.4, 0.8, 1], 44, { from: 0.5, to: 0.02 });
    if (i < n / 2) g.crease(body, mat, [F(a + w * 1.7, lerp(start, o.hem, 0.45)), F(a + w * 1.9, lerp(start, o.hem, 0.75)), F(a + w * 2.1, o.hem - 1)], [0.8, 3.4, 2.4], -58, { from: 0.5, to: 0.3 });
  }
  if (o.p.pattern === "tiers") {
    for (const t of [0.3, 0.64]) {
      const y = lerp(m.waist, o.hem, t);
      const s = smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 3 + (i % 2 ? 0.8 : 0)] as Pt; }), false);
      g.crease(body, mat, s, 4.6, 90, { lean: 1, from: 0.03, to: 0.03 });
      g.shade(g.stroke(s, 0.9).and(body), mat, DEEP);
      for (let i = 2; i < s.length - 2; i += 4) g.crease(body, mat, [s[i], [s[i][0] + (hash(i) - 0.5) * 2, s[i][1] + 7 + hash(i, 3) * 7]], [2, 0.5], 92, { from: 0.02, to: 0.8 });
    }
  }
}

function drawExtras(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const sashOn = (y: number, h: number, to: number, knot: "bow" | "buckle" | "tails") => {
    const s = g.mask(smooth([[...F(-1, y), 1], [...F(0, y + 1.8)], [...F(1, y), 1], [...F(1, y + h), 1], [...F(0, y + h + 2)], [...F(-1, y + h), 1]] as unknown as Pt[]));
    g.cast(s, 0, 1.8, mat);
    g.paint(s, to);
    g.turn(s, to, 6);
    const q = R.C(knot === "buckle" ? 0 : -5, y + h / 2 + 1.4);
    if (R.rear) {
      // (tied or buckled in front: from behind it just goes round)
      g.crease(s, to, smooth([[...F(-0.96, y + h * 0.55)], [...F(0, y + h * 0.55 + 1.8)], [...F(0.96, y + h * 0.55)]] as unknown as Pt[], false), 1.2, 40);
    } else if (knot === "buckle") {
      g.paint(g.mask([[q[0] - 3.4, q[1] - h / 2 - 0.6], [q[0] + 3.4, q[1] - h / 2 - 0.6], [q[0] + 3.4, q[1] + h / 2 + 0.8], [q[0] - 3.4, q[1] + h / 2 + 0.8]]), M.metal);
      g.paint(g.mask([[q[0] - 1.4, q[1] - h / 2 + 1.2], [q[0] + 1.4, q[1] - h / 2 + 1.2], [q[0] + 1.4, q[1] + h / 2 - 1], [q[0] - 1.4, q[1] + h / 2 - 1]]), to, { line: false, tone: SHADE });
    } else {
      for (const s2 of [-1, 1]) {
        const t = g.mask(smooth([[q[0], q[1], 1], [q[0] + s2 * 3 - 1, q[1] + 12], [q[0] + s2 * 5.4 - 2, q[1] + (s2 < 0 ? 27 : 22), 1], [q[0] + s2 * 5.4 + 3, q[1] + (s2 < 0 ? 25 : 20), 1], [q[0] + s2 * 3 + 3, q[1] + 11]]));
        g.cast(t, 0.8, 1, mat);
        g.paint(t, to);
        g.shade(g.away(t, 1.8, 0), to, SHADE);
      }
      if (knot === "bow") for (const s2 of [-1, 1]) {
        const b = g.mask(smooth([[q[0], q[1], 1], [q[0] + s2 * 5, q[1] - 4.4], [q[0] + s2 * 8.6, q[1] - 1.6], [q[0] + s2 * 7.6, q[1] + 3.6], [q[0] + s2 * 3, q[1] + 1.8]]));
        g.paint(b, to);
        g.shade(g.away(b, 1.8, 1.6), to, SHADE);
      }
      g.paint(g.mask(oval(q[0], q[1], 2.6, 2.8)), to);
    }
    return s;
  };
  if (has(o, "belt")) sashOn(m.waist - 2, 4.6, isDress(o) ? M.accent : mat, "buckle");
  if (has(o, "sash")) sashOn(m.waist - 3, 5.4, M.accent, p.neck === "wrap" ? "tails" : "bow");
  if (has(o, "wrapSash")) {
    const s = sashOn(m.waist - 5, 9, M.accent, "tails");
    for (const d of [2.6, 5.6]) g.shade(g.stroke(smooth([[...F(-0.98, m.waist - 5 + d)], [...F(0, m.waist - 3.4 + d)], [...F(0.98, m.waist - 5 + d)]] as unknown as Pt[], false), 0.9).and(s), M.accent, DEEP);
  }
  if (has(o, "bow")) {
    const q = R.C(0, p.neck === "sailor" ? m.neck + 21 : m.neck + 17);
    for (const s of [-1, 1]) {
      g.paint(g.mask(smooth([[q[0], q[1], 1], [q[0] + s * 2, q[1] + 6], [q[0] + s * 4.4, q[1] + 11, 1], [q[0] + s * 1.6, q[1] + 10, 1]])), p.neck === "sailor" ? M.petal : M.accent);
      const b = g.mask(smooth([[q[0], q[1], 1], [q[0] + s * 4.6, q[1] - 3.8], [q[0] + s * 7.4, q[1] - 0.6], [q[0] + s * 5.6, q[1] + 3.4]]));
      g.paint(b, p.neck === "sailor" ? M.petal : M.accent);
      g.shade(g.away(b, 1.6, 1.4), p.neck === "sailor" ? M.petal : M.accent, SHADE);
    }
    g.paint(g.mask(oval(q[0], q[1], 1.9, 2.1)), p.neck === "sailor" ? M.petal : M.accent);
  }
  if (has(o, "ruffle") && p.sleeves !== "offShoulder") {
    // a frill gathered at the neckline, falling in waves over the chest
    const ring = (rx: number, ry: number, wave: number): Pt[] =>
      Array.from({ length: 29 }, (_, i) => {
        const a = lerp(Math.PI * 1.06, -Math.PI * 0.06, i / 28);
        const r = 1 + wave * Math.sin(i * 1.9);
        return [...around(R)(Math.cos(a) * rx * r, m.neck - 5 + Math.sin(a) * ry * r)] as unknown as Pt;
      });
    for (const [rx, ry, wave] of [[R.neckW + 21, 31, 0.035], [R.neckW + 13, 23, 0.04]] as const) {
      const inner = ring(R.neckW + 3.5, 12.5, 0);
      const r = g.mask([...smooth(ring(rx, ry, wave), false), ...smooth(inner, false).reverse()]).and(body);
      g.cast(r, 0.4, 1.8, mat);
      g.paint(r, mat);
      ring(rx, ry, wave).forEach((q, i) => {
        if (i % 3 !== 1) return;
        const b = inner[i];
        g.crease(r, mat, [[lerp(q[0], b[0], 0.04), lerp(q[1], b[1], 0.04)], [lerp(q[0], b[0], 0.8), lerp(q[1], b[1], 0.8)]], [2.6, 0.5], 92, { from: 0.02, to: 0.8 });
      });
      g.shade(g.away(r, 3, 0).and(r.where((x) => g.dx(x) > R.T(0, m.neck)[0] + R.neckW)), mat, SHADE);
    }
  }
  if (has(o, "ruffle") && p.sleeves === "offShoulder") {
    const y = p.sleeves === "offShoulder" ? m.armpit - 8 : m.neck + 7;
    const wide2 = p.sleeves === "offShoulder" ? 1.02 : 0.52;
    const pts: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + (1 - Math.abs(a)) * 2);
      pts.push([q[0] + (Math.abs(a) > 1 ? Math.sign(a) * 3 : 0), q[1]]);
    }
    for (let i = 10; i >= 0; i--) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + 11 + (1 - Math.abs(a)) * 3 + (i % 2 ? 2 : 0));
      pts.push([q[0] + (Math.abs(a) > 1 ? Math.sign(a) * 3 : 0), q[1]]);
    }
    const r = g.mask(smooth(pts));
    g.cast(r, 0.6, 2, mat);
    g.paint(r, mat);
    for (let i = 1; i < 10; i++) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + (1 - Math.abs(a)) * 2);
      g.crease(r, mat, [[q[0], q[1] + 1], [q[0] + a * 1.4, q[1] + 12]], i % 2 ? [0.6, 4] : [2, 0.5], 92, i % 2 ? { from: 0.7, to: 0.02 } : { from: 0.02, to: 0.8 });
    }
  }
  if (has(o, "star")) {
    // a printed emblem: a sun going down into the sea
    const q = F(0, m.chest + 1);
    const d = g.mask(oval(q[0], q[1], 8.4, 8.4));
    g.recolour(d.and(body), mat, M.accent);
    for (const [y, w] of [[0.6, 1], [3.4, 1.4], [6.4, 1.8]] as const) g.recolour(g.mask([[q[0] - 10, q[1] + y], [q[0] + 10, q[1] + y], [q[0] + 10, q[1] + y + w], [q[0] - 10, q[1] + y + w]]).and(d), M.accent, mat);
  }
  if (has(o, "patch")) {
    const q = F(-0.46, m.chest - 1);
    g.paint(g.mask([[q[0] - 3.6, q[1] - 4], [q[0] + 0.4, q[1] - 4], [q[0] + 0.4, q[1] + 1.6], [q[0] + 4, q[1] + 1.6], [q[0] + 4, q[1] + 5], [q[0] - 3.6, q[1] + 5]]), M.accent, { lineTone: DEEP });
  }
  if (has(o, "laces")) {
    // a bodice cut to sit just under the chest, in to the waist, down to a point in front; laced up the middle
    const gw = (y: number, s: number) => o.gw(Math.max(y, m.armpit), s);
    const edge = chestEdge(R, gw, 0.6);
    const low = m.waist + 7;
    const w = g.mask([...edge, ...smooth([[...R.T(gw(low, 1) + 3, low), 1], [...F(0.5, low + 1.4)], [...F(0, low + 6), 1], [...F(-0.5, low + 1.4)], [...R.T(-gw(low, -1) - 3, low), 1]] as unknown as Pt[], false)]).and(body);
    g.paint(w, M.leather);
    shadeTrunk(g, w, M.leather, R, gw, { chest: 0 });
    // (the chest over it throws a little shade on its top edge)
    g.shade(g.stroke(edge.map((q): P => [q[0], q[1] + 1.4]), 1.6).and(w), M.leather, SHADE);
    for (const s of [-1, 1]) for (const u of [0.42, 0.74]) seam(g, w, M.leather, smooth([[...F(s * u, m.under - 8)], [...F(s * u * 0.92, m.waist)], [...F(s * u, low + 6)]] as unknown as Pt[], false), false);
    const top = Math.max(edge[7][1], edge[8][1]) + 3;
    const n = 4;
    const step = (R.T(0, low)[1] - top) / n;
    const c = R.C(0, m.waist)[0];
    const tied = edge[7][0] * 0.5 + edge[8][0] * 0.5;
    for (let i = 0; i < n; i++) {
      const y = top + i * step;
      const x = lerp(tied, c, i / n);
      for (const s of [-1, 1]) g.paint(g.stroke([[x - 3 * s, y], [x + 3 * s, y + step * 0.72]], 0.9).and(w), M.jewel, { line: false });
    }
  }
  if (has(o, "bib") || has(o, "apron")) {
    const apron = has(o, "apron");
    const bm = apron ? M.accent : isDress(o) ? mat : M.bottom;
    if (isDress(o) && !apron) {
      // a shirt under a pinafore
      const shirt = body.where((_x, y) => g.dy(y) < m.waist - 2);
      g.recolour(shirt, mat, M.accent);
    }
    const top = m.chest - 9;
    const low = apron ? (isDress(o) ? o.hem - 8 : m.crotch + 26) : isDress(o) ? m.hipTop + 4 : Math.max(m.hip + 2, o.hem + 3);
    const hw = R.sex === "f" ? 0.62 : 0.6;
    // (over a full chest it's cut wider, and follows it round)
    const full = R.sex === "f" ? smoothstep((R.bust - 0.9) / 0.6) : 0;
    const wideAt = full ? ([[lerp(hw * 0.92, 0.8, full), R.bustY], [lerp(hw, 0.93, full), R.bustY + R.bustR * 0.9]] as const) : ([[hw, m.under]] as const);
    const bib = g.mask(smooth([[...F(-hw * 0.84, top), 1], [...F(0, top + 1.4)], [...F(hw * 0.84, top), 1], ...wideAt.map(([u, y]) => [...F(u, y)]), [...F(0.98, m.waist + 1), 1], [...(apron ? F(0.9, Math.min(low, o.hem)) : F(1, low)), 1], ...(apron && low > o.hem ? [[...R.T(o.gw(o.hem) * 0.86, low), 1], [...R.T(-o.gw(o.hem) * 0.86, low), 1]] : [[...F(0, low + 2)]]), [...(apron ? F(-0.9, Math.min(low, o.hem)) : F(-1, low)), 1], [...F(-0.98, m.waist + 1), 1], ...wideAt.map(([u, y]) => [...F(-u, y)]).reverse()] as unknown as Pt[]));
    g.cast(bib, 0.6, 1.8, apron || isDress(o) ? [mat, M.bottom, M.accent] : [mat]);
    for (const s of [-1, 1]) {
      const st = onShoulders(g, R, o, g.stroke([F(s * hw * 0.7, top + 2), R.T(s * (R.neckW + 7), m.neck - 3)], apron ? 2.6 : 4));
      g.paint(st, bm);
      if (!apron) button(g, F(s * hw * 0.7, top + 2.6), 1.6, M.metal);
    }
    // (overalls are one piece with the trousers)
    const joined = !apron && !isDress(o);
    const legs = g.where(M.bottom);
    g.paint(bib, bm, { line: joined ? (_x, _y, px, py) => !g.inside(legs, px, py) : true });
    if (full) shadeTrunk(g, bib.where((_x, y) => g.dy(y) < m.waist + 2), bm, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest: 0.8 });
    const thighs = R.legs.map((leg) => ({ side: leg.side, v: legLight(leg, easeBy(leg.skin, () => 1.4), 1) }));
    const joinedLow = bib.where((_x, y) => g.dy(y) > m.waist);
    if (joined) shadeTrunk(g, full ? joinedLow : bib, bm, R, (y, s) => o.gw(Math.max(y, m.armpit), s), {
        chest: 0,
        into: { from: m.hipTop - 2, to: low, v: (x, y) => (thighs.find((l) => l.side === (x < R.T(0, y)[0] ? -1 : 1)) ?? thighs[0]).v(x, y) },
      });
    else g.shade(g.away(full ? joinedLow : bib, 5, 0), bm, SHADE);
    if (!isDress(o) && !apron) surface(g, bib, bm, "denim");
    const k0 = F(-0.3, m.chest + 1);
    const k1 = F(0.3, m.chest + 1);
    seam(g, bib, bm, [[k0[0], k0[1]], [k0[0] + 0.4, k0[1] + 10], [(k0[0] + k1[0]) / 2, k0[1] + 11.6], [k1[0] - 0.4, k1[1] + 10], [k1[0], k1[1]], [k0[0], k0[1]]], !apron && !isDress(o));
    if (joined) {
      // side openings with a button, and slanted pockets
      for (const s of [-1, 1]) {
        seam(g, bib, bm, smooth([[...F(s * 0.44, m.waist + 6)], [...F(s * 0.56, m.hipTop + 6)], [...F(s * 0.92, m.hipTop + 11)]] as unknown as Pt[], false), true, 0.8);
        button(g, F(s * 0.88, m.waist + 5), 1, M.metal);
      }
      g.shade(g.stroke([R.C(0, m.hipTop + 6), R.C(0, low + 4)], 0.9).and(bib), bm, DEEP);
    }
    if (!apron) seam(g, bib, bm, smooth([[...F(-0.96, m.waist + 1)], [...F(0, m.waist + 3)], [...F(0.96, m.waist + 1)]] as unknown as Pt[], false), !isDress(o));
    else for (const s of [-1, 1]) fold(g, bib, bm, F(s * 0.4, m.waist + 4), R.T(s * o.gw(m.hip) * 0.5, Math.min(low - 4, m.crotch + 10)), s, 2);
  }
  if (has(o, "strap")) {
    // webbing with a clip, across the chest
    const a = R.T(-R.shoulderX * 0.62, m.neck + 1);
    const b = F(0.96, m.waist - 4);
    const s = onShoulders(g, R, o, g.stroke([[a[0] * 1.03 - b[0] * 0.03, a[1] * 1.03 - b[1] * 0.03], b], 3.2));
    g.cast(s, 0.6, 1.4, [mat, M.inner]);
    g.paint(s, M.ink, { tone: SHADE });
    const q: P = [lerp(a[0], b[0], 0.42), lerp(a[1], b[1], 0.42)];
    g.paint(g.mask(oval(q[0], q[1], 3, 2.6, 0.8)), M.metal);
  }
  if (has(o, "glow")) {
    for (const s of [-1, 1]) g.paint(g.stroke([F(s * 0.62, m.chest - 8), F(s * 0.62, m.chest + 8), F(s * 0.8, m.waist)], 0.9).and(body), M.glow, { line: false });
  }
}

/** The front of a travelling cloak, over the shoulders and arms, and its collar of fur. */
export function drawCape(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  if (has(o, "cape") && R.aside) {
    // from the side: from the clasp at the throat over the shoulder, and down the back to the hem, open in front of the arm
    const w = Math.sign(R.turn);
    const low = R.seat ? m.crotch + 4 : m.knee - 9;
    const far = (y: number, k: number): Pt => [...R.T(-w * (R.bw(Math.min(y, m.hip), -w) + k), y)] as unknown as Pt;
    const k = g.mask(smooth([[...R.T(w * R.neckW * 0.7, m.neck - 5), 1], [...R.T(w * (R.neckW * 0.9 + 1), m.neck + 8), 1], [...R.T(w * 5, m.shoulder + 10)], [...R.T(w * 1, m.under)], [...R.T(-w * 1, m.hipTop)], [...R.T(w * 2, low + 3), 1], [...R.T(-w * R.bw(m.hip, -w) * 0.6, low + 5)], far(low, 13), far(m.hip, 9), far(m.waist, 9), far(m.under, 7), far(m.chest, 5), far(m.shoulder, 2), [...R.T(-w * R.neckW, m.neck - 5)]] as unknown as Pt[]));
    g.cast(k, 0.8, 2.4);
    g.paint(k, M.accent);
    g.turn(k, M.accent, 6, 2);
    for (const [u, top, b] of [[0.1, m.chest, 1.4], [0.42, m.chest + 4, 2.4], [0.78, m.shoulder + 8, 3]] as const) {
      const at = (y: number, e: number) => R.T(-w * lerp(-1, R.bw(Math.min(y, m.hip), -w) + e, u), y);
      fold(g, k, M.accent, at(low + 2, 13), at(top, 4), w * b, 3.2, SHADE, false);
    }
    fold(g, k, M.accent, R.T(w * R.neckW * 0.6, m.neck + 6), R.T(-w * R.bw(m.chest, -w) * 0.7, m.chest + 4), w * 4, 2.4);
    button(g, R.T(w * R.neckW * 0.86, m.neck + 7), 2.4, M.metal);
  } else if (has(o, "cape")) {
    for (const s of [-1, 1]) {
      const k = g.mask(smooth([[...R.T(s * R.neckW, m.neck - 5), 1], [...R.T(s * R.shoulderX * 0.7, m.neck + 0.4)], [...R.T(s * (R.shoulderX + 9), m.shoulder - 2)], [...R.T(s * (R.shoulderX + 13), m.under)], [...R.T(s * (R.shoulderX + 5), m.under + 14), 1], [...R.T(s * R.shoulderX * 0.62, m.under + 4)], [...R.C(s * 3, m.neck + 13), 1]] as unknown as Pt[]));
      g.cast(k, 0.8, 2.4);
      g.paint(k, M.accent);
      g.turn(k, M.accent, 4, 3);
      fold(g, k, M.accent, R.C(s * 5, m.neck + 12), R.T(s * R.shoulderX, m.under), s * 3, 2.4);
      fold(g, k, M.accent, R.T(s * (R.neckW + 4), m.neck + 4), R.T(s * (R.shoulderX + 7), m.chest), s * 4, 2.2);
    }
    button(g, R.C(0, m.neck + 12), 2.4, M.metal);
  }
  if (has(o, "shawl")) {
    // one long cloth over a shoulder, across the chest to the other hip
    const s = R.turn > 0 ? -1 : 1;
    const w = R.shoulderX;
    const at = (u: number, y: number, k?: 1): Pt => [...R.T(s * u, y), k] as unknown as Pt;
    const k = g.mask(smooth([at(R.neckW * 0.9, m.neck - 5, 1), at(w * 0.72, m.neck + 1.4), at(w + 8, m.shoulder), at(w + 13, m.chest), at(w + 11, m.waist - 2), at(w * 0.66, m.hipTop, 1), at(-R.bw(m.hipTop) - 4.4, m.hipTop + 3, 1), at(-R.bw(m.waist) - 4, m.waist - 6, 1), at(-w * 0.2, m.chest + 1), at(R.neckW * 0.1, m.neck + 11)]));
    g.cast(k, 0.6, 2.6);
    g.paint(k, M.accent);
    g.shade(g.side(k, () => 5), M.accent, SHADE);
    // folds that fan out from the shoulder
    for (const [u, y, b, v, z] of [[w * 1.02, m.waist - 6, 4, w * 0.98, m.shoulder + 3], [w * 0.5, m.hipTop, 5, w * 0.84, m.chest - 4], [-w * 0.1, m.hipTop + 1, 6, w * 0.5, m.chest - 8], [-w * 0.6, m.waist + 4, 6, w * 0.22, m.chest - 6]] as const) fold(g, k, M.accent, R.T(s * u, y), R.T(s * v, z), s * b, 2.8, SHADE, false);
    // a woven border along the edge
    for (const [d, tone] of [[3.4, LIGHT], [5.4, DEEP]] as const) g.shade(g.stroke(smooth([at(-R.bw(m.waist) - 4, m.waist - 6 + d), at(-w * 0.2, m.chest + 1 + d), at(R.neckW * 0.1 + d * 0.8, m.neck + 11 + d * 0.4)], false), 0.9).and(k), M.accent, tone);
  }
  if (has(o, "furCollar")) {
    // a thick roll of fur round the neck, fuller at the shoulders
    const ring = (rx: number, ry: number, y: number, from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n); return [...R.T(Math.cos(a) * rx, y + Math.sin(a) * ry)] as unknown as Pt; });
    const f = g.mask(smooth([...ring(R.neckW + 12, 14, m.neck - 3, Math.PI * 1.1, -Math.PI * 0.1, 12), ...ring(R.neckW + 1, 8, m.neck - 7, 0, Math.PI, 8)]));
    fur(g, f, R.T(0, m.neck - 10), M.fur, 4.6, { seed: 7, cast: 2.6 });
  }
}

// --- sleeves ---------------------------------------------------------------------------------------------

/** How a sleeve is cut: its widths along the arm and where it ends. */
function sleeveCut(o: Outfit, arm: Arm) {
  const { p } = o;
  const kind = p.sleeves as Exclude<TopP["sleeves"], "none" | "straps">;
  const end = { cap: 0.2, short: 0.54, elbow: 0.98, long: has(o, "thumbholes") ? 2.03 : 1.95, puff: 0.6, rolled: 0.93, offShoulder: 0.5 }[kind];
  const e = o.room;
  const cuffed = has(o, "cuffs") || p.neck === "hood" || o.fabric === "nylon";
  const ribbed = cuffed && p.neck !== "collar" && p.neck !== "polo";
  const loose = (t: number): number => {
    if (kind === "puff") return e + 4.6 * Math.sin(clamp((t + 0.05) / 0.62, 0, 1) * Math.PI) + 0.6;
    if (kind === "short" || kind === "cap" || kind === "offShoulder") return e + clamp(t / 0.54, 0, 1) * 1.1;
    if (kind === "elbow") return e + clamp(t, 0, 1) * (p.pattern === "raglan" ? 0.8 : 2.4);
    if (kind === "rolled") return e + 0.6;
    // long: narrower down the forearm, fuller just above a ribbed cuff
    return lerp(e, e * 0.66, clamp(t - 0.6, 0, 1)) + (ribbed ? 1.8 * Math.exp(-(((t - 1.68) / 0.16) ** 2)) : 0);
  };
  const prof = easeBy(arm.skin, loose);
  const flat = kind === "long" && ribbed ? 1.86 : end;
  return { kind, end, e, ribbed, prof, flat };
}

/** A sleeve's outline: the limb below, and the shoulder up to the seam it shares with the body. */
function sleeveMask(g: Art, R: Rig, o: Outfit, arm: Arm): Mask {
  const { kind, prof, flat, e } = sleeveCut(o, arm);
  const limb = g.mask(limbShape(arm, prof, kind === "offShoulder" ? 0.14 : kind === "puff" ? 0 : 0.2, flat, { hem: kind === "long" ? 0.8 : 1.6 }));
  if (kind === "offShoulder") return limb;
  const m = armRegion(g, R, arm, limb, o.lift, e);
  return kind === "cap" ? m.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) < end0) : m;
}
const end0 = 0.3;

export function sleeve(g: Art, R: Rig, o: Outfit, arm: Arm) {
  const { p } = o;
  if (p.sleeves === "none" || p.sleeves === "straps") {
    if (has(o, "bracers")) bracer(g, arm);
    return;
  }
  const inner = has(o, "vest");
  const mat = o.sleeveMat;
  const { kind, end, ribbed, prof, flat } = sleeveCut(o, arm);
  const body = g.once("top", () => bodyMask(g, R, o));
  let m = g.seal(sleeveMask(g, R, o, arm), body);
  // (a forearm folded back up is in front of its own short sleeve)
  const [up, down] = [0, 1].map((i) => Math.atan2(arm.joints[i + 1][1] - arm.joints[i][1], arm.joints[i + 1][0] - arm.joints[i][0]));
  if (end < 0.9 && Math.cos(up - down) < -0.5) m = m.minus(g.mask(limbShape(arm, arm.skin, 1.12, 2.03)));
  const whole = m.or(body);
  const line = armLine(g, R, arm, whole);
  // the shadow of the sleeve on the arm, and of the arm on the body
  g.cast(m, 0.2, kind === "long" ? 1 : 2.4, M.skin);
  // (a woman's upper arm is behind her chest, so there only the forearm throws one)
  if (arm.front) g.cast(R.sex === "f" ? m.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) > 0.95) : m, 1.8, 1.4, [M.top, M.accent, M.inner, M.bottom]);
  g.paint(m, mat, { line: kind === "offShoulder" ? true : line });
  const w = (t: number, k: 1 | 2) => wide(prof, t, k);
  const at = (t: number, a: number) => on(arm, t, a >= 0 ? a * w(t, 1) : a * w(t, 2));
  // folds: gathered inside the elbow, dragged from it both ways, and pushed up over the cuff
  const bends = Math.abs(Math.atan2(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) - Math.atan2(arm.joints[2][0] - arm.joints[1][0], arm.joints[2][1] - arm.joints[1][1])) > 0.5;
  const folds: Fold[] = [];
  const creases: (() => void)[] = [];
  if (p.pattern !== "quilted") {
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true, crisp = false) => {
      folds.push([from, to, width * 1.2, deep, bow]);
      if (line) creases.push(() => fold(g, m, mat, from, to, bow, width * 0.85, SHADE, crisp));
    };
    const s = arm.side;
    if (kind === "short" || kind === "offShoulder") {
      add(at(0.46, -1.02), at(0.24, 0.4), s * 1.2, 2.1, 0.46);
      add(at(0.3, 1.02), at(0.42, 0), s * -1, 1.8, 0.34, false);
    }
    if (kind === "long" || kind === "rolled" || kind === "elbow") {
      add(at(0.88, -1.02), at(0.64, 0.6), s * 1.5, bends ? 2.8 : 2.1, bends ? 0.55 : 0.42, true, bends);
      add(at(0.62, -1.02), at(0.42, 0.3), s * 1.2, 2, 0.34, false);
      add(at(0.8, 1.02), at(0.98, -0.1), s * -1.2, 1.9, 0.34, false);
    }
    if (kind === "long") {
      add(at(1.1, -1.02), at(1.28, 0.6), s * -1.4, bends ? 2.5 : 1.9, bends ? 0.5 : 0.4);
      add(at(1.36, 1.02), at(1.48, -0.4), s * 1, 1.8, 0.36, false);
      add(at(1.62, 1.02), at(1.72, -0.4), s, 1.7, 0.44, !ribbed);
      add(at(1.7, -1.02), at(1.78, 0.4), s * -0.8, 1.5, 0.36, false);
    }
  }
  shadeArm(g, m, mat, arm, prof, { join: kind !== "offShoulder", folds });

  // the seam round the shoulder
  if (arm.front && kind !== "offShoulder" && p.pattern !== "raglan") {
    g.shade(g.stroke(armSeam(R, arm), R.sex === "f" ? 0.6 : [0.3, 0.8, 1.1]), [M.top, M.accent, M.inner], DEEP);
  }
  // (a raglan sleeve's own seam ends at it: the rest of the way down, only on the body's colour)
  if (p.pattern === "raglan") g.shade(g.stroke(armSeam(R, arm), 1), M.top, DEEP);
  for (const crease of creases) crease();
  if (p.pattern === "quilted") {
    for (let i = 0; i < 9; i++) {
      const t = 0.16 + i * 0.2;
      if (t > flat - 0.05) break;
      g.shade(g.stroke(smooth([[...at(t - 0.03, 1)], [...at(t + 0.02, 0)], [...at(t - 0.03, -1)]] as unknown as Pt[], false), 3).and(m), mat, SHADE);
      g.shade(g.stroke(smooth([[...at(t, 1)], [...at(t + 0.05, 0)], [...at(t, -1)]] as unknown as Pt[], false), 1.1).and(m), mat, LINE, true);
      g.shade(g.stroke([at(t + 0.09, arm.side < 0 ? 0.6 : -0.6), at(t + 0.1, 0)], [0.4, 1.8, 0.4]).and(m), mat, LIGHT);
    }
  }
  gloss(g, m, mat, o.fabric, [
    [at(0.05, arm.side < 0 ? 0.5 : -0.3), at(0.6, arm.side < 0 ? 0.5 : -0.3), 1.6],
    [at(1.15, arm.side < 0 ? 0.4 : -0.3), at(1.55, arm.side < 0 ? 0.4 : -0.3), 1.2],
  ]);
  if (o.fabric !== "leather" && o.fabric !== "nylon" && arm.side < 0 && p.pattern !== "quilted") g.shade(g.stroke([at(-0.02, 0.4), at(0.24, 0.5)], [0.6, 1.8, 0.5]).and(m), mat, LIGHT);
  surface(g, m, mat, inner ? "woven" : o.fabric);
  const len = Math.hypot(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]);
  if (p.pattern && !inner && !["denim", "raglan", "quilted", "tiers"].includes(p.pattern))
    pattern(g, m, mat, p.pattern, (x, y) => {
      // (woven along the arm: closer together where the arm points at you)
      const bone = limbT(arm, x, y) < 1 ? 0 : 1;
      const [q, w] = [arm.joints[bone], arm.joints[bone + 1]];
      const d = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1;
      const dx = (w[0] - q[0]) / d;
      const dy = (w[1] - q[1]) / d;
      const down = (x - q[0]) * dx + (y - q[1]) * dy;
      return { u: (x - q[0]) * dy - (y - q[1]) * dx + 40, v: down * Math.max(1, 40 / d) + (bone ? Math.max(len, 40) : 0) + 2 };
    });
  if (has(o, "glow")) g.paint(g.stroke([at(0.1, 0.72), at(0.9, 0.72), at(1.6, 0.72)], 0.9).and(m), M.glow, { line: false });
  if (p.pattern === "raglan" && has(o, "cuffs") === false) g.shade(g.stroke(smooth([[...at(flat - 0.05, 1)], [...at(flat - 0.03, 0)], [...at(flat - 0.05, -1)]] as unknown as Pt[], false), 0.9).and(m), mat, DEEP);

  // the end of the sleeve
  if (kind === "long") {
    const c0 = ribbed ? 1.83 : 1.8;
    const c1 = ribbed ? 1.99 : 1.97;
    const cp: Profile = [[c0 - 0.02, wide(arm.skin, 1.85, 1) + (ribbed ? 0.9 : 1.9), wide(arm.skin, 1.85, 2) + (ribbed ? 0.9 : 1.9)], [c1, wide(arm.skin, 1.95, 1) + (ribbed ? 0.7 : 2), wide(arm.skin, 1.95, 2) + (ribbed ? 0.7 : 2)]];
    const cm = has(o, "patch") ? M.accent : mat;
    if (ribbed || p.neck === "collar" || has(o, "cuffs")) {
      const cuff = g.mask(limbShape(arm, cp, c0, c1, { hem: 0.7 }));
      if (ribbed && o.fabric !== "nylon") {
        const d = along(arm.joints, 1.9);
        const q = along(arm.joints, 1.8);
        const nx = d[1] - q[1];
        const ny = -(d[0] - q[0]);
        const l = Math.hypot(nx, ny) || 1;
        rib(g, cuff, cm, (x, y) => (x * nx + y * ny) / l);
      } else g.paint(cuff, cm);
      g.shade(g.away(cuff, 2.4, 0), cm, SHADE);
      if (!ribbed) button(g, on(arm, 1.88, -1.4), 0.8, M.jewel);
    } else seam(g, m, mat, smooth([[...at(1.88, 1)], [...at(1.9, 0)], [...at(1.88, -1)]] as unknown as Pt[], false), o.fabric === "denim", 0.6);
  } else if (kind === "rolled") {
    const cp: Profile = [[0.76, w(0.8, 1) + 1.2, w(0.8, 2) + 1.2], [0.96, w(0.9, 1) + 1.5, w(0.9, 2) + 1.5]];
    const cuff = g.mask(limbShape(arm, cp, 0.77, 0.96, { hem: 1.2 }));
    g.cast(cuff, 0.2, 2, M.skin);
    g.paint(cuff, mat, { tone: LIGHT });
    g.shade(g.away(cuff, 3.6, 0), mat, BASE);
    g.shade(g.stroke(smooth([[...at(0.87, 1.1)], [...at(0.89, 0)], [...at(0.87, -1.1)]] as unknown as Pt[], false), 0.8).and(cuff), mat, DEEP);
    surface(g, cuff, mat, o.fabric);
  } else if (kind === "puff") {
    const cp: Profile = [[0.52, wide(arm.skin, 0.55, 1) + 1.2, wide(arm.skin, 0.55, 2) + 1.2], [0.64, wide(arm.skin, 0.6, 1) + 1, wide(arm.skin, 0.6, 2) + 1]];
    for (let i = 0; i < 5; i++) {
      const a = -0.7 + i * 0.35;
      g.crease(m, mat, [at(0.54, a * 0.7), at(0.32, a)], [2.4, 0.5], 92, { from: 0.02, to: 0.8 });
      g.shade(g.stroke([at(-0.04, a * 0.6), at(0.12, a)], [1.2, 0.3]).and(m), mat, SHADE);
    }
    const cuff = g.mask(limbShape(arm, cp, 0.52, 0.64, { hem: 1 }));
    g.cast(cuff, 0.2, 1.8, M.skin);
    g.paint(cuff, mat);
    g.shade(g.away(cuff, 2.6, 0), mat, SHADE);
  } else {
    // a stitched hem
    seam(g, m, mat, smooth([[...at(end - 0.055, 1)], [...at(end - 0.035, 0)], [...at(end - 0.055, -1)]] as unknown as Pt[], false), false, 0.6);
    if (p.pattern === "raglan") seam(g, m, mat, [at(-0.1, -0.2), at(0.3, -0.95)], false);
  }
  if (has(o, "bracers")) bracer(g, arm);
}

/** A hand in a pocket: past the pocket's edge it goes in under the cloth (as it was before the arm, `under`), all but the thumb, and the fingers show as a soft bulge. */
export function intoPocket(g: Art, R: Rig, arm: Arm, under: ReturnType<Art["copy"]>) {
  const hand = makeHand(g, R, arm);
  if (!hand) return;
  // the edge slants down towards the outside
  const edge = 0.44;
  const past = (x: number, y: number) => {
    const [a, b] = hand.along(g.dx(x), g.dy(y));
    return a - edge + b * 0.5;
  };
  const inside = hand.shape.where((x, y) => past(x, y) > 0);
  const hidden = inside.minus(hand.thumb);
  g.restore(hidden, under);
  const cloth = [M.bottom, M.top, M.accent, M.inner];
  const thumb = hand.thumb.where((x, y) => past(x, y) > 0);
  g.shade(g.rim(g.round(hand.thumb, 1), g.lw).where((x, y) => past(x, y) > 0), M.skin, LINE, true);
  // the fingers under the cloth: a soft shade down their far side
  const bulge = g.round(hidden, 2);
  for (const mat of cloth) {
    g.soften(g.away(bulge, 2.6, 1.2), mat, 22);
    g.soften(g.away(bulge, 1.3, 0.5), mat, 18);
  }
  // the thumb's shadow, then the pocket's edge
  g.cast(thumb, 0.6, 1, cloth);
  g.shade(hidden.where((x, y) => past(x, y) < g.lw / (g.S * 26)), cloth, LINE, true);
}

/** Cloth wound round the forearm, tied at the wrist. */
export function bracer(g: Art, arm: Arm) {
  const prof = easeBy(arm.skin, () => 1);
  const m = g.mask(limbShape(arm, prof, 1.22, 1.98, { hem: 0.6 }));
  g.paint(m, M.pale);
  g.shade(g.away(m, 2.6, 0), M.pale, SHADE);
  for (let i = 0; i < 6; i++) {
    const t = 1.3 + i * 0.12;
    g.shade(g.stroke([on(arm, t, wide(prof, t, 1)), on(arm, t + 0.07, -wide(prof, t, 2))], 0.9).and(m), M.pale, DEEP);
  }
}

// --- bottoms ----------------------------------------------------------------------------------------------

type Cut = NonNullable<BottomP["cut"]>;
/** Room outside the leg at the thigh, knee, calf and hem, and where it ends. */
const CUTS: Record<Cut, { room: [number, number, number, number]; end: number; fabric: Fabric }> = {
  slim: { room: [1.3, 1.2, 0.9, 1.6], end: 1.98, fabric: "twill" },
  straight: { room: [1.8, 2.4, 2, 4.2], end: 2, fabric: "denim" },
  wide: { room: [2.6, 6, 7, 10], end: 2.02, fabric: "linen" },
  flare: { room: [0.9, 1.2, 3, 8.6], end: 2.03, fabric: "denim" },
  leggings: { room: [0.4, 0.35, 0.35, 0.4], end: 1.86, fabric: "nylon" },
  jogger: { room: [2.6, 3.2, 2.4, 2.6], end: 1.84, fabric: "fleece" },
  performance: { room: [1.9, 1.7, 1.1, 1.3], end: 1.9, fabric: "heather" },
  cargo: { room: [3, 4, 3.2, 3.4], end: 1.95, fabric: "twill" },
  suit: { room: [1.8, 2.2, 1.6, 3], end: 2.01, fabric: "wool" },
  rolled: { room: [1.6, 2, 1.6, 2.4], end: 1.74, fabric: "denim" },
  ripped: { room: [1.4, 1.4, 1, 2], end: 1.98, fabric: "denim" },
  culottes: { room: [3, 7, 10, 12], end: 1.42, fabric: "linen" },
  board: { room: [3, 5, 5, 5], end: 0.86, fabric: "nylon" },
  tech: { room: [3, 3.4, 2, 2.2], end: 1.86, fabric: "nylon" },
  track: { room: [2.4, 2.6, 2, 2.8], end: 1.96, fabric: "nylon" },
  wrapped: { room: [3.4, 4, 3.4, 2], end: 1.4, fabric: "linen" },
};

/** How straight each cut hangs over the leg's own shape. */
const HANG: Record<Cut, number> = { leggings: 0, slim: 0.45, performance: 0.5, ripped: 0.5, jogger: 0.7, tech: 0.7, track: 0.75, rolled: 0.75, straight: 0.8, suit: 0.85, cargo: 0.85, wrapped: 0.6, flare: 0.5, board: 0.7, wide: 1, culottes: 1 };

/** Trousers from behind: the seam down the middle, the yoke and pockets, and the soft shade where the seat meets each leg. */
function behind(g: Art, R: Rig, seat: Mask, mat: number, o: { top: number; fork: P; denim: boolean; thick: boolean; pockets: boolean }) {
  const m = R.m;
  const F = (a: number, y: number) => R.F(a, y);
  const all = g.where(mat);
  const mid = smooth([R.C(0, o.top), R.C(0, lerp(o.top, m.hip, 0.55)), R.C(0, m.hip), o.fork], false);
  if (!R.hipsAside) {
    if (o.thick) seam(g, seat, mat, mid, false, 0.7);
    g.crease(seat, mat, mid.slice(Math.floor(mid.length * 0.3)), [0.4, 1.6, 2.6], 70, { from: 0.4, to: 0.2 });
  }
  for (const s of sidesOf(R)) {
    // (the round of the seat ends in a soft curve over the top of the leg)
    const low = smooth([R.C(s * 2.4, m.crotch + 1.5), F(s * 0.42, m.crotch + 5.4), F(s * 0.74, m.crotch + 3)], false);
    if (!R.hipsAside) g.crease(all, mat, low, o.thick ? [1, 2.6, 0.6] : [1.2, 3.2, 0.8], o.thick ? 46 : 58, { from: 0.2, to: 0.5 });
    if (o.denim) seam(g, seat, mat, smooth([R.C(0, m.hipTop + 6), F(s * 0.5, m.hipTop + 3.4), F(s * (R.aside ? 0.8 : 0.97), m.hipTop + 1)], false), true, 0.7);
    if (o.pockets) {
      const a = 0.46;
      const y = Math.max(o.top + 6, lerp(m.hipTop, m.hip, 0.34));
      if (!o.denim) {
        g.shade(g.stroke([F(s * (a - 0.2), y + 2.6), F(s * (a + 0.26), y + 1.6)], 1.1).and(seat), mat, DEEP);
        continue;
      }
      const h = clamp(m.crotch - y - 2, 8, 14);
      const [l, r] = [a - 0.23, a + 0.25];
      const pts = [F(s * l, y + 0.8), F(s * r, y - 0.4), F(s * (r - 0.03), y + h - 2.4), F(s * (a + 0.01), y + h), F(s * (l + 0.03), y + h - 1.6), F(s * l, y + 0.8)];
      seam(g, seat, mat, pts, true, 0.7);
      seam(g, seat, mat, [F(s * l, y + 2.6), F(s * r, y + 1.4)], true, 0.6);
    }
  }
}

export function drawBottom(g: Art, R: Rig, o: Outfit, p: BottomP) {
  const m = R.m;
  const mat = M.bottom;
  const woman = R.sex === "f";
  // a dress or bibs: only what shows below matters
  if (["dress", "midi", "maxi"].includes(o.p.len)) return;
  if (p.kind === "skirt") return drawSkirt(g, R, o, p);
  const cut: Cut = p.cut ?? "straight";
  const spec = CUTS[cut];
  const fabric = p.fabric ?? (p.kind === "shorts" && !p.cut ? (woman ? "denim" : "nylon") : spec.fabric);
  const shorts = p.kind === "shorts";
  const end = shorts ? (p.hem ?? 0.6) : spec.end;
  const [a, b, c, d] = shorts ? (woman ? [3, 5, 5, 5] : [2, 3.8, 4.2, 4.2]) : spec.room;
  const room = (t: number) => (t < 1 ? lerp(a, b, clamp(t, 0, 1)) : t < 1.4 ? lerp(b, c, (t - 1) / 0.4) : lerp(c, d, clamp((t - 1.4) / 0.6, 0, 1)));
  const denim = fabric === "denim";
  const top = o.waistband;
  const legs = [...R.legs].sort((x, y) => +x.front - +y.front);
  const lines = new Map<number, HipLine>();
  // the seat, between the tops of the legs
  const gap = g.where(M.skin).where((x, y) => g.dy(y) > top + 2 && g.dy(y) < m.crotch + 9 && Math.abs(g.dx(x) - R.T(0, m.crotch)[0]) < R.bw(m.hip) * 0.6);
  gap.each((_x, _y, i) => {
    g.mat[i] = mat;
    g.tone[i] = DEEP;
  });
  // sitting down, the cloth goes round the hips and under them: no skin between the waistband and the thighs
  if (R.seat && !R.rear) {
    const hips = legs.reduce((v, leg) => v.or(g.mask(limbShape(leg, leg.skin, -0.14, Math.min(0.4, end)))), trunkCore(g, R));
    hips.and(g.where(M.skin)).where((_x, y) => g.dy(y) > top - 1).each((_x, _y, i) => {
      g.mat[i] = mat;
      if (g.tone[i] !== LINE) g.tone[i] = SHADE;
    });
  }
  // from the side, the hips are one round piece with the nearer leg
  const hips = R.hipsAside && !R.seat ? g.neat(g.mask(hipsOf(R, top, a * 0.8 + 0.2)).or(trunkCore(g, R).where((_x, y) => g.dy(y) > top - 0.5))) : null;
  let near: Mask | null = null;
  // (where the seam down the outside of a leg is seen: at its edge from the front, down its middle from the side)
  const beside = R.turn > 0 ? -1 : 1;
  const out = Math.abs(R.facing(m.crotch)[0]);
  for (const [i, leg] of legs.entries()) {
    const seen = R.turned < 0.5 || leg.side === beside;
    const Q = (q: number) => (R.turned ? lerp(q, q * out - (1 - out) * (0.84 - q), R.turned) : q);
    // tights cling; trousers hang from the thigh over the knee and calf
    const prof = drape(easeBy(leg.skin, room, (t) => room(t) * (t < 0.3 ? 0.4 : 0.9)), HANG[cut]);
    const line = hipLine(R, leg, prof, a * 0.8 + 0.2);
    lines.set(leg.side, line);
    const lm0 = g.neat(g.mask(limbShape(leg, prof, hips ? 0.08 : -0.1, end, { hem: shorts || cut === "culottes" ? 2.4 : 1.4 })).where((x, y) => line.inside(g.dx(x), g.dy(y))).or(g.mask(thighTop(leg, line, m.hipTop, Math.min(0.4, end - 0.08)))));
    const lm = hips && i === 1 ? g.neat(lm0.or(hips)) : lm0;
    if (hips && i === 1) near = lm;
    if (shorts || cut === "culottes") g.cast(lm, 0.4, 3, M.skin);
    if (i === 1) g.cast(lm, 1.4, 0.6, mat);
    g.paint(lm, mat, { line: (x, y) => !!hips || y > m.crotch - 1 || i === 0 || line.near(x, y, 2) });
    const w = (t: number, k: 1 | 2) => wide(prof, t, k);
    const at = (t: number, q: number) => on(leg, t, q >= 0 ? q * w(t, 1) : q * w(t, 2));
    const s = leg.side;
    const folds: Fold[] = [];
    const creases: (() => void)[] = [];
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true, crisp = false) => {
      folds.push([from, to, width * 1.2, deep, bow]);
      if (line) creases.push(() => fold(g, lm, mat, from, to, bow, width * 0.85, SHADE, crisp));
    };
    const full = shorts || cut === "culottes" ? 0 : 1;
    const loose = HANG[cut];
    // from the crotch, across the thigh
    if (cut !== "leggings" && !R.rear) {
      add(at(0.1, -1), at(0.24, 0.5), s * -2.4, 2.8, 0.5);
      add(at(0.17, -1), at(0.36, 0.2), s * -1.8, 2, 0.42, g.S > 0.8);
      add(at(0.36, 1.02), at(0.5, 0), s * 1.4, 2.4, 0.3 * (0.4 + loose), false);
      if (full) add(at(0.5, -1.02), at(0.62, 0.3), s * -1.4, 2.4, 0.34 * (0.4 + loose), false);
    }
    if (full) {
      const tight = cut === "leggings" ? 0.6 : 1;
      // behind the knee, and the cloth over the shin
      if (cut !== "wide") add(at(0.95, -1.02), at(0.86, 0.6), s * 1.6, 2.6 * tight, 0.5 * tight);
      // (wide ones fall straight past the knee)
      if (cut !== "leggings" && cut !== "wide") {
        add(at(1.0, -1.02), at(1.06, 0.2), s * -1.2, 2.1, 0.44);
        add(at(0.8, 1.02), at(0.9, -0.1), s * -1, 2, 0.36, false);
        add(at(1.06, 1.02), at(1.15, -0.4), s * 1.4, 2.3, 0.48);
        if (cut !== "suit") add(at(1.3, -1.02), at(1.42, 0.4), s * -1.4, 2.4, 0.32 * (0.5 + loose), false);
      }
      if (!["leggings", "suit", "wide", "flare"].includes(cut)) {
        // stacked at the ankle
        add(at(end - 0.32, -1.02), at(end - 0.25, 0.5), s * -1.2, 2, 0.4, false);
        add(at(end - 0.19, 1.02), at(end - 0.12, -0.6), s * 1.6, 2.2, 0.5);
        if (cut !== "slim" && cut !== "performance") add(at(end - 0.09, -1.02), at(end - 0.06, 0.4), s * -1.4, 1.8, 0.46);
      }
      if (cut === "wide" || cut === "flare") for (const q of cut === "wide" ? [-0.42, 0.06, 0.5] : [-0.3, 0.4]) add(at(end - 0.01, q), at(end - (cut === "wide" ? 1.3 - Math.abs(q) * 0.5 : 0.6), q * 0.5), s, 2.8, 0.42, true, true);
    } else {
      for (const q of [-0.4, 0.36]) add(at(end + 0.02, q), at(end * 0.42, q * 0.6), s * 0.8, 2.6, 0.44, q > 0 || s < 0);
    }
    shadeLeg(g, lm, mat, leg, prof, { knee: full, folds });
    for (const crease of creases) crease();
    if (fabric === "nylon") g.shade(g.stroke([at(0.3, s < 0 ? 0.45 : -0.2), at(0.78, s < 0 ? 0.4 : -0.2)], [0.5, 1.8, 0.4]).and(lm), mat, LIGHT);
    if (cut === "leggings") {
      g.shade(g.stroke([at(1.2, s < 0 ? 0.4 : -0.2), at(1.5, s < 0 ? 0.4 : -0.2)], [0.4, 1.4, 0.4]).and(lm), mat, LIGHT);
      if (seen) seam(g, lm, mat, [at(0.1, Q(0.5)), at(0.6, Q(0.62)), at(1, Q(0.5)), at(1.8, Q(0.5))], false, 0.6);
    }
    surface(g, lm, mat, fabric === "nylon" ? "jersey" : fabric);
    if (cut === "suit" && !hips) g.crease(lm, mat, [at(0.3, 0), at(1, 0), at(end - 0.02, 0)], [1, 2.2, 2.2], 84, { lean: -1, lift: 34, from: 0.1, to: 0.02 });
    if (denim) {
      if (seen) seam(g, lm, mat, [at(0.06, Q(0.84)), at(0.9, Q(0.84)), at(end, Q(0.84))], true, 0.6);
      // worn paler on the thigh and knee
      const wc = at(0.56, s < 0 ? 0.22 : -0.12);
      const worn = g.mask(oval(wc[0], wc[1], 5.4, 25)).and(lm);
      worn.each((x, y, i2) => {
        if (g.mat[i2] !== mat || g.tone[i2] !== BASE) return;
        // thinning out unevenly towards its edge
        const u = ((g.dx(x) - wc[0]) / 5.4) ** 2 + ((g.dy(y) - wc[1]) / 25) ** 2;
        const grain = hash(x >> 1, y) * 0.5 + ((x + y) % 2) * 0.24;
        if (u + grain < 0.62) g.tex[i2] = 34;
        else if (u + grain < 1.05) g.tex[i2] = 20;
      });
    }
    if (cut === "track" && seen) for (const q of [Q(0.62), Q(0.86)]) g.paint(g.stroke([at(0, q), at(0.5, q), at(1, q), at(end - 0.02, q)], 1.2).and(lm), M.accent, { line: false });
    // the ends
    const hemAt = (t: number) => smooth([[...at(t, 1)], [...at(t + 0.018, 0)], [...at(t, -1)]] as unknown as Pt[], false);
    if (cut === "jogger" || cut === "tech" || cut === "performance") {
      const h = cut === "performance" ? 0.05 : 0.09;
      const cp: Profile = [[end - 0.02, wide(leg.skin, end, 1) + (cut === "performance" ? 1.1 : 1), wide(leg.skin, end, 2) + 1], [end + h, wide(leg.skin, end + h, 1) + 0.9, wide(leg.skin, end + h, 2) + 0.9]];
      const cuff = g.mask(limbShape(leg, cp, end - 0.02, end + h, { hem: 0.8 }));
      if (cut === "jogger") rib(g, cuff, mat, (x) => x);
      else g.paint(cuff, mat);
      g.shade(g.away(cuff, 2.6, 0), mat, SHADE);
      for (const q of [-0.6, -0.1, 0.4, 0.8]) g.crease(lm, mat, [at(end - 0.02, q * 0.8), at(end - 0.12, q)], [2, 0.5], 104, { from: 0.02, to: 0.8 });
    } else if (cut === "rolled") {
      const cp: Profile = [[end - 0.1, w(end, 1) + 1.2, w(end, 2) + 1.2], [end + 0.02, w(end, 1) + 1.6, w(end, 2) + 1.6]];
      const cuff = g.mask(limbShape(leg, cp, end - 0.1, end + 0.02, { hem: 1.2 }));
      g.cast(cuff, 0, 2, M.skin);
      g.paint(cuff, mat, { tone: LIGHT });
      g.shade(g.away(cuff, 3.4, 0), mat, BASE);
      surface(g, cuff, mat, "denim");
    } else if (cut === "wrapped") {
      const cp = easeBy(leg.skin, () => 1.1);
      const wrap = g.mask(limbShape(leg, cp, 1.36, 2.0, { hem: 0.8 }));
      g.paint(wrap, M.pale);
      g.shade(g.away(wrap, 3.4, 0), M.pale, SHADE);
      for (let j = 0; j < 7; j++) {
        const t = 1.42 + j * 0.085;
        g.shade(g.stroke([on(leg, t, wide(cp, t, 1)), on(leg, t + 0.05, -wide(cp, t, 2))], 0.9).and(wrap), M.pale, DEEP);
      }
      for (const q of [-0.6, 0, 0.6]) g.shade(g.stroke([at(1.38, q), at(1.24, q)], [1.4, 0.3]).and(lm), mat, SHADE);
      const tie = on(leg, 1.4, 0);
      g.paint(g.stroke([on(leg, 1.4, wide(cp, 1.4, 1) + 0.4), tie, on(leg, 1.4, -wide(cp, 1.4, 2) - 0.4)], 2), M.leather);
    } else if (cut !== "leggings") seam(g, lm, mat, hemAt(end - 0.03), denim, 0.6);
    if ((cut === "cargo" || cut === "tech") && seen) {
      const t = shorts ? 0.5 : 0.62;
      const q = at(t, Q(0.52 + 0.3 * R.turned));
      const kw = 9.6;
      const box = g.mask([[q[0] - kw / 2, q[1] - 6], [q[0] + kw / 2, q[1] - 6], [q[0] + kw / 2, q[1] + 7], [q[0] - kw / 2, q[1] + 7]]).and(lm);
      g.cast(box, 0.6, 1.2, mat);
      g.paint(box, mat, { lineTone: DEEP });
      g.shade(g.away(box, 2.4, 0), mat, SHADE);
      const fl = g.mask([[q[0] - kw / 2 - 0.4, q[1] - 7], [q[0] + kw / 2 + 0.4, q[1] - 7], [q[0] + kw / 2 + 0.4, q[1] - 2.6], [q[0] - kw / 2 - 0.4, q[1] - 2.6]]).and(lm);
      g.paint(fl, mat, { lineTone: LINE });
      button(g, [q[0], q[1] - 4.4], 0.8, M.metal);
    }
    if (cut === "tech") {
      for (const [t, glow] of [[0.86, false], [1.16, s > 0]] as const) {
        const st = g.stroke([at(t, 1), at(t + 0.01, 0), at(t, -1)], 2.2).and(lm);
        g.paint(st, glow ? M.glow : M.ink, { line: false, tone: glow ? BASE : SHADE });
      }
      const h0 = at(1.16, 0.9);
      if (s < 0) g.paint(g.stroke([h0, [h0[0] - s * -3, h0[1] + 11]], 1.6), M.ink, { line: false, tone: SHADE });
    }
    if (cut === "ripped") {
      for (const [t, h] of [[0.98, 4], [0.5, 2.6]] as const) {
        if (t < 0.6 && s > 0) continue;
        const q = at(t, 0.05);
        const hole = g.mask(smooth([[q[0] - 6, q[1], 1], [q[0] - 2, q[1] - h * 0.7], [q[0] + 3, q[1] - h * 0.5], [q[0] + 6, q[1] + 0.4, 1], [q[0] + 2, q[1] + h * 0.7], [q[0] - 3, q[1] + h * 0.6]])).and(lm);
        g.paint(hole, M.skin, { lineTone: DEEP });
        g.shade(hole.where((_x, y) => g.dy(y) < q[1] - h * 0.2), M.skin, SHADE);
        for (const y of [-1.4, 0.2, 1.8]) g.paint(g.stroke([[q[0] - 5.4, q[1] + y], [q[0] + 5.4, q[1] + y + 0.6]], 0.6).and(hole), mat, { line: false, tone: SHINE });
      }
    }
  }
  // the seat: from the waistband to the crotch, over both legs
  const ease = a + 0.2;
  const side = (s: number): Pt[] => {
    const l = lines.get(s)!;
    return [[...R.T(s * (R.bw(top) + 0.9), top), 1], ...l.pts.filter((q) => q[1] > top + 5 && q[1] < m.hip + 3).map((q) => [q[0], q[1]] as Pt)] as unknown as Pt[];
  };
  const fork = R.T(0, m.crotch + (cut === "wrapped" ? 6 : 2));
  // (where slim legs stand apart, it curves down into the inside of each, so the gap between them is an arch)
  const room0 = Math.min(...R.legs.map((leg) => Math.abs(on(leg, 0.16, -wide(leg.skin, 0.16, 2))[0] - fork[0]))) - 1;
  const arch = clamp(room0, 0, 9) * (1 - R.turned);
  const under = (s: number): Pt[] => (arch > 1.2 ? [[fork[0] + s * (arch + 3.4), fork[1] + 5.5], [fork[0] + s * (arch + 0.4), fork[1] + 4.6], [fork[0] + s * arch * 0.6, fork[1] + 1.2]] : [[fork[0] + s * 7, fork[1] - 1]]);
  const seat = hips ?? g.mask([...smooth(side(-1), false), ...smooth([[...(side(-1).at(-1) as Pt)].slice(0, 2) as unknown as Pt, ...under(-1), [fork[0], fork[1], arch > 1.2 ? 0 : 1], ...under(1).reverse(), [...(side(1).at(-1) as Pt)].slice(0, 2) as unknown as Pt], false), ...smooth(side(1), false).reverse()]);
  const sides = near ? (_x: number, _y: number, px: number, py: number) => !g.inside(near!, px, py) : (x: number, y: number) => y < m.hip + 6 && (y < top + 2 || [...lines.values()].some((l) => l.near(x, y, 2.2)));
  g.paint(seat, mat, { line: sides });
  // (its shade turns into the thighs' on the way down, so they read as one form)
  const thighs = R.legs.map((leg) => ({ side: leg.side, v: legLight(leg, drape(easeBy(leg.skin, room, (t) => room(t) * (t < 0.3 ? 0.4 : 0.9)), HANG[cut]), shorts || cut === "culottes" ? 0 : 1) }));
  shadeTrunk(g, seat, mat, R, (y) => R.bw(y) + ease, {
    chest: 0,
    into: { from: m.hipTop - 1, to: m.hip + 4, v: (x, y) => (thighs.find((l) => l.side === (x < fork[0] ? -1 : 1)) ?? thighs[0]).v(x, y) },
  });
  surface(g, seat, mat, fabric === "nylon" ? "jersey" : fabric);
  const Fr = (q: number, y: number) => R.F(q, y, ease);
  if (!hips) for (const s of [-1, 1]) {
    if (cut !== "leggings" && !R.rear) fold(g, seat, mat, [fork[0] + s * 0.6, fork[1] - 1], Fr(s * 0.62, m.hip - 3), s * -1.6, 2.2, SHADE, false);
  }
  if (R.rear) behind(g, R, seat, mat, { top: top + (cut === "leggings" ? 8 : 5), fork, denim, thick: cut !== "leggings", pockets: denim || cut === "suit" || cut === "cargo" || cut === "straight" || cut === "slim" || cut === "rolled" });
  else if (!hips) g.shade(g.stroke(smooth([[...R.C(0, top + 4)], [...R.C(0.6, m.hip - 4)], [fork[0], fork[1]]] as unknown as Pt[], false), [0.6, 0.9, 1.2]), mat, cut === "leggings" ? SHADE : DEEP);
  // the waistband
  const bh = cut === "leggings" ? 8 : woman && !denim ? 6 : 5;
  const bandShape = g.mask(smooth([[...R.F(-1, top - 0.6, 1.2), 1], [...R.F(0, top + 1.4, 1.2)], [...R.F(1, top - 0.6, 1.2), 1], [...R.F(1, top + bh, 1.8), 1], [...R.F(0, top + bh + 2, 1.8)], [...R.F(-1, top + bh, 1.8), 1]] as unknown as Pt[]));
  g.paint(bandShape, mat);
  g.turn(bandShape, mat, 5);
  const sporty = ["jogger", "performance", "track", "tech", "board"].includes(cut) || (shorts && !denim && cut !== "cargo");
  if (sporty) {
    // elastic, gathered, with a drawcord
    for (let i = 0; i < 9; i++) {
      const q = R.F(-0.9 + i * 0.225, top + 1, 1.2);
      g.shade(g.stroke([[q[0], q[1] + 0.6], [q[0], q[1] + bh - 1]], 0.8).and(bandShape), mat, DEEP);
      g.shade(g.stroke([[q[0] + 0.4, q[1] + bh + 1], [q[0] + (hash(i) - 0.5) * 2, q[1] + bh + 5]], [1, 0.3]).and(seat), mat, SHADE);
    }
    if (!R.rear && !R.aside) for (const s of [-1, 1]) {
      const q = R.C(s * 1.4, top + 3);
      g.paint(g.stroke(smooth([[q[0], q[1]], [q[0] + s * 2, q[1] + 6], [q[0] + s * 1.4, q[1] + (s < 0 ? 13 : 10)]], false), 1.1), M.jewel, { line: false });
    }
    if (!R.rear) for (const s of sidesOf(R)) g.shade(g.stroke([Fr(s * (hips ? 0.4 : 0.66), m.hipTop + 9), Fr(s * (hips ? 0.72 : 0.93), m.hip + 5)], 1), mat, DEEP);
    if (cut === "performance" || cut === "track") g.paint(g.stroke([Fr(0.7, m.hipTop + 10), Fr(0.93, m.hip + 4)], 0.8), M.metal, { line: false, tone: SHADE });
  } else if (cut !== "leggings") {
    if (!R.rear) for (const s of sidesOf(R)) seam(g, seat, mat, smooth([[...Fr(s * (hips ? 0.36 : 0.5), top + bh + 1)], [...Fr(s * (hips ? 0.48 : 0.62), m.hipTop + 8)], [...Fr(s * (hips ? 0.78 : 0.96), m.hipTop + 11)]] as unknown as Pt[], false), denim, 0.8);
    if (denim && !R.rear && !hips) seam(g, seat, mat, smooth([[...R.C(4.4, top + bh + 1)], [...R.C(4.2, m.hipTop + 11)], [...R.C(0.6, m.hipTop + 16)]] as unknown as Pt[], false), true, 0.7);
    if (!R.rear && !R.aside) button(g, R.C(0, top + bh / 2 + 1.2), 1.2, M.metal);
    for (const q of [-0.62, 0.62]) g.shade(g.stroke([R.F(q, top, 1.2), R.F(q, top + bh, 1.6)], 1.3), mat, DEEP);
    if (cut === "suit" || cut === "slim" || cut === "wrapped") {
      const belt = g.mask(smooth([[...R.F(-1, top + 0.4, 1.4), 1], [...R.F(0, top + 2.2, 1.4)], [...R.F(1, top + 0.4, 1.4), 1], [...R.F(1, top + 4.4, 1.6), 1], [...R.F(0, top + 6, 1.6)], [...R.F(-1, top + 4.4, 1.6), 1]] as unknown as Pt[]));
      g.paint(belt, M.leather);
      g.turn(belt, M.leather, 5);
      const q = R.C(0, top + 4);
      if (!R.rear && !R.aside) g.paint(g.mask([[q[0] - 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] + 2.6], [q[0] - 2.8, q[1] + 2.6]]), M.metal);
    }
  } else seam(g, seat, mat, smooth([[...R.F(-0.98, top + bh, 0.6)], [...R.F(0, top + bh + 5, 0.6)], [...R.F(0.98, top + bh, 0.6)]] as unknown as Pt[], false), false, 0.7);
}

function drawSkirt(g: Art, R: Rig, o: Outfit, p: BottomP) {
  const m = R.m;
  const mat = M.bottom;
  const top = o.waistband;
  const style = p.style ?? "aline";
  const hem = lerp(m.crotch, m.ankle, p.hem ?? 0.3);
  const legs = R.bw(m.hip) + 2;
  const long = hem > m.knee;
  const end = legs + (style === "pencil" || style === "denim" ? 1.6 : style === "tiered" ? 17 : style === "tennis" ? 12 : long ? 14 : 11);
  // (it opens out from under its waistband, or from the hem of a top worn over it)
  const from = o.hem > top + 3 && o.hem < m.hip + 4 ? o.hem - 1 : top + 5;
  const gw = (y: number) => {
    const t = clamp((y - from) / (hem - from), 0, 1.05);
    const body = R.bw(Math.min(y, m.hip)) + 1;
    return t > 0 ? Math.max(body, lerp(R.bw(from) + 1, end, t ** 0.78)) : body;
  };
  // never narrower than the legs in it: how far out they reach on each side, from the hip down to the hem
  const reach = legReach(R, top, hem, 1.4);
  const gs = (y: number, s: number) => Math.max(gw(y), y < from ? 0 : Math.min(gw(y) + (R.seat ? 90 : 12), reach(y, s)));
  const F = (a: number, y: number): P => {
    const q = R.across(a, Math.min(y, m.hip), true);
    return R.T(gs(y, q) * q, y);
  };
  /** Down the middle of its front, k units aside. */
  const C = (k: number, y: number): P => {
    const v = Math.min(y, m.hip);
    const q = R.C(k, v)[0] - R.T(0, v)[0];
    return R.T((q / R.bw(v, q)) * gs(y, q), y);
  };
  const pleats = style === "pleated" || style === "tennis";
  const n = style === "pleated" ? 8 : pleats ? 11 : 7;
  const pts: Pt[] = [];
  // (straight down behind the waistband first)
  const rows = [top, top + 5, ...Array.from({ length: 8 }, (_, i) => lerp(top + 5, hem, (i + 1) / 8))];
  const N = rows.length - 1;
  for (let i = 0; i <= N; i++) {
    const y = rows[i];
    pts.push([...R.T(gs(y, 1), y), i === 0 || i === N ? 1 : 0] as unknown as Pt);
  }
  for (let i = 1; i < n; i++) {
    const a = lerp(1, -1, i / n);
    const q = R.T(gs(hem, a) * a, hem + (1 - a * a) * 3.4 + (pleats ? (i % 2 ? 1.8 : -0.4) : style === "aline" || style === "tiered" ? Math.sin(i * 2.3) * 1.5 : 0));
    pts.push([q[0], q[1], pleats ? 1 : 0]);
  }
  for (let i = N; i >= 0; i--) {
    const y = rows[i];
    pts.push([...R.T(-gs(y, -1), y), i === 0 || i === N ? 1 : 0] as unknown as Pt);
  }
  const body = g.mask(smooth(pts));
  g.cast(body, 0.6, 5, [M.skin, M.shoe, M.sock]);
  g.paint(body, mat);
  g.turn(body, mat, 7);
  if (pleats) {
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.96, 0.96, i / (n - 1));
      // (some pleats lie open wider than others)
      const b = a + (style === "pleated" ? 0.07 + (hash(i, 61) - 0.4) * 0.06 : 0.075);
      const line = [F(a * 0.94, top + 5), F((a * 1.94) / 2, lerp(top, hem, 0.5)), F(a, hem + 7)];
      const [t0, t1] = [F(b * 0.96, top + 5)[0] - line[0][0], F(b + 0.02, hem + 7)[0] - line[2][0]];
      // (each lies over the next: a crisp edge, and the shade under it fading out)
      g.crease(body, mat, line, [t0 * 1.1, (t0 + t1) * 0.75, t1 * 1.7], 104, { lean: -1, lift: 22, from: 0.05, to: 0.02 });
      g.crease(body, mat, line, [0.7, 0.9, 1], 56, { from: 0.05, to: 0.02 });
    }
    if (style === "tennis") g.recolour(g.stroke(smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, hem - 4); return [q[0], q[1] + (1 - a * a) * 3.2] as Pt; }), false), 1.4).and(body), mat, M.jewel);
  } else if (style === "denim") {
    surface(g, body, mat, "denim");
    g.shade(g.stroke([C(0, top + 5), C(0, hem + 4)], 1).and(body), mat, LINE, true);
    seam(g, body, mat, [C(3, top + 5), C(3, hem + 4)], true);
    for (let i = 0; i < 4; i++) button(g, C(1.4, lerp(top + 8, hem - 4, i / 3)), 1.1, M.metal);
    for (const s of [-1, 1]) seam(g, body, mat, smooth([[...F(s * 0.46, top + 6)], [...F(s * 0.6, m.hipTop + 9)], [...F(s * 0.96, m.hipTop + 11)]] as unknown as Pt[], false), true);
    seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, hem - 2.6); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), true);
    for (const s of [-1, 1]) fold(g, body, mat, F(s * 0.96, m.hip), F(s * 0.3, m.hip + 5), s, 2);
  } else if (style === "pencil") {
    // cut close, with no pleats: pulled across the hips and between the thighs, darts under the waistband, and its slit
    for (const s of [-1, 1]) {
      fold(g, body, mat, F(s * 1.0, m.hip - 5), F(s * 0.34, m.hip - 1), s * 1.8, 2, SHADE, false);
      fold(g, body, mat, F(s * 1.0, m.hip + 6), F(s * 0.2, m.crotch + 9), s * 1.6, 2.4, SHADE, false);
      g.crease(body, mat, [F(s * 0.42, top + 5), F(s * 0.45, top + 13)], [1, 0.4], 70, { from: 0.02, to: 0.6 });
    }
    // over the knees, and down the hollow between them
    g.crease(body, mat, smooth([C(0, m.crotch + 12), C(0, lerp(m.crotch, hem, 0.6)), C(0, hem + 6)], false), [0.6, 5, 7], 64, { from: 0.4, to: 0.02 });
    fold(g, body, mat, F(-1.0, hem - 10), F(-0.36, hem - 7), -1.4, 2, SHADE, false);
    fold(g, body, mat, F(1.0, hem - 13), F(0.4, hem - 9), 1.4, 2, SHADE, false);
    surface(g, body, mat, p.fabric ?? "wool");
    const slit = [F(0.52, hem - 13), F(0.55, hem + 5)];
    g.shade(g.stroke(slit, [0.7, 1]).and(body), mat, LINE, true);
    g.crease(body, mat, slit, [1, 3], 84, { lean: -1, from: 0.05, to: 0.02 });
    seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, hem - 2.4); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), false, 0.6);
  } else {
    const fake: Outfit = { ...o, hem, p: { ...o.p, extras: [], len: "tunic", pattern: style === "tiered" ? "tiers" : undefined } };
    const rig: Rig = { ...R, m: { ...m, waist: top, hipTop: top } };
    skirtFolds(g, rig, fake, body, mat, F, long ? 3 : 2);
    surface(g, body, mat, p.fabric ?? "jersey");
  }
  if (!has(o, "tuck")) drawWaistband(g, R, o);
}

/** From behind, sitting: the hips in what's worn on them (the legs are on the far side). */
export function drawSeat(g: Art, R: Rig, o: Outfit, p: BottomP) {
  const m = R.m;
  const dress = isDress(o);
  const mat = dress ? o.mat : M.bottom;
  const top = dress ? m.waist : o.waistband;
  const w = (y: number) => R.bw(Math.min(y, m.hip)) + (p.kind === "skirt" || dress ? 3 : 1.8);
  const rows = [top, m.hipTop, m.hip, m.crotch + 2];
  const seat = g.mask(smooth([...rows.map((y) => [...R.T(w(y), y)] as unknown as Pt), [...R.T(w(m.crotch) * 0.8, m.crotch + 9)] as unknown as Pt, [...R.T(-w(m.crotch) * 0.8, m.crotch + 9)] as unknown as Pt, ...[...rows].reverse().map((y) => [...R.T(-w(y), y)] as unknown as Pt)]));
  g.paint(seat, mat);
  g.turn(seat, mat, 6, 2);
  if (p.kind !== "skirt" && !dress) g.shade(g.stroke([R.C(0, top + 6), R.C(0, m.crotch + 6)], 0.9).and(seat), mat, DEEP);
}

/** From behind: a cloak over the whole back. */
export function drawCloak(g: Art, R: Rig) {
  const m = R.m;
  const w = R.shoulderX;
  const low = R.seat ? m.crotch + 4 : m.knee - 10;
  const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 6)], [...R.T(-w * 0.95, m.shoulder - 6)], [...R.T(-w * 1.3, m.under)], [...R.T(-w * 1.42, m.hip)], [...R.T(-w * 1.5, low)], [...R.T(-w * 0.5, low + 6)], [...R.T(w * 0.5, low + 6)], [...R.T(w * 1.5, low)], [...R.T(w * 1.42, m.hip)], [...R.T(w * 1.3, m.under)], [...R.T(w * 0.95, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 6)]] as unknown as Pt[]));
  g.paint(c, M.accent);
  g.turn(c, M.accent, 9, 2);
  for (let i = 0; i < 5; i++) fold(g, c, M.accent, R.T(w * (-1.1 + i * 0.56), low), R.T(w * (-0.7 + i * 0.36), m.chest), 2, 3, SHADE, false);
}

/** From behind: the straps of overalls, crossed. */
export function drawStraps(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  const top = o.waistband - 4;
  const panel = g.mask(smooth([[...R.F(-0.5, top - 16, 1)], [...R.F(0.5, top - 16, 1)], [...R.F(0.98, top + 8, 1.4), 1], [...R.F(-0.98, top + 8, 1.4), 1]] as unknown as Pt[]));
  g.paint(panel, M.bottom);
  g.turn(panel, M.bottom, 5, 1);
  for (const s of [-1, 1]) g.paint(g.stroke([R.F(s * 0.4, top - 13, 1), R.T(-s * R.shoulderX * 0.62, m.shoulder - 6)], 5), M.bottom);
}

/** From behind: a hood lying on the shoulders. */
export function drawHoodDown(g: Art, R: Rig, o: Outfit) {
  const n = R.neckW;
  const m = R.m;
  const h = g.mask(smooth([[...R.T(-n - 10, m.neck - 2)], [...R.T(-n * 0.6, m.neck - 9)], [...R.T(n * 0.6, m.neck - 9)], [...R.T(n + 10, m.neck - 2)], [...R.T(n + 7, m.shoulder + 8)], [...R.T(0, m.shoulder + 19)], [...R.T(-n - 7, m.shoulder + 8)]] as unknown as Pt[]));
  g.cast(h, 0.8, 3, o.mat);
  g.paint(h, o.mat);
  g.turn(h, o.mat, 5, 3);
}

/** A skirt's waistband: over the end of a top that's tucked in. */
export function drawWaistband(g: Art, R: Rig, o: Outfit) {
  const top = o.waistband;
  const mat = M.bottom;
  const F = (a: number, y: number): P => {
    const q = R.across(a, y);
    return R.T((R.bw(y, q) + 1.2) * q, y);
  };
  const band = g.mask(smooth([[...F(-1, top - 0.8), 1], [...F(0, top + 1.2)], [...F(1, top - 0.8), 1], [...F(1, top + 4.6), 1], [...F(0, top + 6.6)], [...F(-1, top + 4.6), 1]] as unknown as Pt[]));
  // (it stands out a little: a shadow under it, and small gathers running down from it)
  const under = g.where(mat).or(band);
  g.cast(band, 0.4, 1.8, mat);
  if (g.S > 1.2)
    for (let i = 0; i < 7; i++) {
      const a = lerp(-0.84, 0.84, i / 6) + (hash(i, 31) - 0.5) * 0.16;
      const q = F(a, top + 6.2 - a * a * 1.8);
      g.crease(under, mat, [q, [q[0] + a * 1.8, q[1] + 4.4 + hash(i, 32) * 5]], [1.8, 0.5], 88, { from: 0.02, to: 0.8 });
    }
  g.paint(band, mat);
  g.turn(band, mat, 5);
  if (g.S > 1.2) {
    g.shade(g.stroke(smooth([[...F(-0.76, top + 1)], [...F(-0.52, top + 1.7)], [...F(-0.26, top + 2.2)]] as unknown as Pt[], false), [0.3, 1.1, 0.3]).and(band), mat, LIGHT);
  }
}

export { CX };

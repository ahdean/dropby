/**
 * Clothes, cut on the skeleton: each garment has a fit (how much room it
 * leaves), a length, a neck, sleeves, a fabric (how it folds, shines and
 * what its surface is like) and the details that make it what it is: ribs,
 * seams, plackets, zips, drawcords, pockets.
 */
import { choiceOf, type BottomP, type Fabric, type Look, type ShoeP, type TopP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, clamp, hash, lerp, oval, smooth, smoothstep, type Art, type Mask, type P, type Pt } from "./canvas";
import { M, trunkCore, armLine, armRegion, chestAt, chestOut, footFrame, footShape, makeHand, trunkLine, trunkRows, trunkShoulders } from "./body";
import { CX, along, armSeam, hipLine, thighTop, drape, easeBy, limbShape, limbT, on, seamAt, wide, yoke, type Arm, type Leg, type Profile, type HipLine, type Rig } from "./rig";
import { chestEdge, shadeArm, legLight, shadeLeg, shadeTrunk } from "./form";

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
  turnX: number;
  waistband: number;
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
  const gw = (y: number, side = 0): number => {
    const out = side ? chestOut(R, side) : 0;
    const body = R.bw(y, woman ? out : 0);
    const straight = Math.max(R.bw(m.chest) * 0.97, R.bw(m.hip) * 0.93);
    let w = body;
    if (y > m.armpit) {
      const k = flared && flare >= 2 ? 0.08 : box;
      w = lerp(body, Math.max(body, straight), k * smoothstep((y - m.armpit) / 24));
    }
    // a loose top hangs from a woman's chest, rather than going in under it
    if (drape && y > R.bustY) w = Math.max(w, lerp(w, lerp(R.bw(R.bustY, out), Math.max(R.bw(m.hipTop), straight * 0.96), clamp((y - R.bustY) / (m.hipTop - R.bustY), 0, 1)), drape));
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
    return w + e + (woman ? 0 : out * chestAt(R, y)) + R.belly(y, side);
  };
  const fabric = p.fabric ?? (p.pattern === "denim" ? "denim" : p.pattern === "cable" || p.pattern === "rib" ? "knit" : "jersey");
  const raglan = p.pattern === "raglan";
  return { p, fabric, gw, hem, outer, room: room + (outer ? 0.8 : 0) + (p.pattern === "quilted" ? 2.6 : 0), lift: p.pattern === "quilted" ? 2 : outer ? 1.2 : 0.6, mat: M.top, sleeveMat: raglan ? M.accent : p.extras?.includes("sleevesInner") ? M.inner : M.top, turnX: R.turn * 3.4, waistband };
}

// --- folds, fabrics and patterns -------------------------------------------------------------------

/** A fold: a crescent of shade that starts and ends in a point, with a crisp edge. */
export function fold(g: Art, clip: Mask, mat: number, a: P, b: P, bend: number, width: number, tone = SHADE, crisp = true) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  const n: P = [-dy / d, dx / d];
  const one: P[] = [];
  const two: P[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const s = Math.sin(t * Math.PI);
    const x = a[0] + dx * t + n[0] * s * bend;
    const y = a[1] + dy * t + n[1] * s * bend;
    const w = Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5) * (1 - t) ** 0.6 * width * 1.3;
    one.push([x, y]);
    two.push([x + n[0] * w, y + n[1] * w]);
  }
  g.shade(g.mask([...one, ...two.reverse()]).and(clip), mat, tone);
  if (crisp) g.shade(g.stroke(one.slice(0, 9), [0.7, 0.9, 0.4]).and(clip), mat, DEEP);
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
      return g.texture(m, mat, (_x, _y, px, py) => (hash(px, py >> 2) < 0.12 ? -22 : hash(px >> 2, py) < 0.12 ? 20 : 0));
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
        const a = mod(q.u, 5.6) < 2.8;
        const b = mod(q.v, 5.6) < 2.8;
        return a && b ? -96 : 0;
      });
      return to((q) => mod(q.u, 5.6) < 2.8 !== mod(q.v, 5.6) < 2.8);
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
  const pts: Pt[] = [[n, m.neck - 4 - o.lift], [n + 1.4, m.neck], [R.shoulderX * 0.5, m.neck + slope * 0.7], [Math.min(R.shoulderX * 0.62, R.back(m.armpit) - 3), m.shoulder + 6], [o.gw(m.armpit, side) - 1, m.armpit - 2]];
  const rows = trunkRows(R, m.armpit + 1, hem, hem > m.hip ? 7 : 5);
  for (const y of rows) pts.push([o.gw(y, side), y, y === hem ? 1 : 0]);
  // a woman's top follows her chest out from the armpit (or round its armhole) to the fullest place
  if (R.sex === "f") {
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
  return lerp(cut, Math.max(o.gw(R.bustY, side), cut + 1), Math.sin((p * Math.PI) / 2) ** 1.6);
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
  const inside = (q: P) => R.bw(R.bustY, chestOut(R, arm.side)) + 1.7 - Math.abs(q[0] - R.T(0, q[1])[0]);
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
  const m = R.m;
  const n = R.neckW + 1.4;
  const c = o.turnX;
  const y0 = m.neck - 4;
  const at = (u: number, y: number, k?: 1): Pt => [...R.T(u, y), k] as unknown as Pt;
  switch (kind) {
    case "v":
    case "wrap":
      return [at(-n, y0, 1), at(-n * 0.55 + c * 0.4, m.neck + 9), at(c, m.neck + (R.sex === "m" ? 17 : 22), 1), at(n * 0.55 + c * 0.4, m.neck + 9), at(n, y0, 1)];
    case "scoop":
    case "strap":
      if (R.sex === "f") return [at(-n - 3.4, y0 + 1, 1), at(-n * 1.22 + c * 0.3, m.neck + 6), at(-n * 0.72 + c * 0.8, m.neck + 13.4), at(c, m.neck + 15.6), at(n * 0.72 + c * 0.8, m.neck + 13.4), at(n * 1.22 + c * 0.3, m.neck + 6), at(n + 3.4, y0 + 1, 1)];
      return [at(-n - 3, y0 + 1, 1), at(-n * 0.98 + c * 0.4, m.neck + 9), at(c, m.neck + (R.sex === "m" ? 14 : 18)), at(n * 0.98 + c * 0.4, m.neck + 9), at(n + 3, y0 + 1, 1)];
    case "square":
      return [at(-n - 4, y0 + 1, 1), at(-n - 2 + c * 0.4, m.neck + 15, 1), at(c, m.neck + 16), at(n + 2 + c * 0.4, m.neck + 15, 1), at(n + 4, y0 + 1, 1)];
    case "boat":
      return [at(-n - 6, y0 + 2.4, 1), at(-n * 0.5, m.neck + 2.4), at(c * 0.6, m.neck + 3.6), at(n * 0.5, m.neck + 2.4), at(n + 6, y0 + 2.4, 1)];
    case "collar":
    case "polo":
    case "sailor":
      return [at(-n, y0, 1), at(-n * 0.5 + c * 0.5, m.neck + 6), at(c, m.neck + (kind === "sailor" ? 20 : 12), 1), at(n * 0.5 + c * 0.5, m.neck + 6), at(n, y0, 1)];
    case "hood":
    case "stand":
      return [at(-n - 0.6, y0, 1), at(-n * 0.55 + c * 0.5, m.neck + 5), at(c, m.neck + 9), at(n * 0.55 + c * 0.5, m.neck + 5), at(n + 0.6, y0, 1)];
    default:
      return [at(-n, y0, 1), at(-n * 0.66 + c * 0.4, m.neck + 2.6), at(c * 0.8, m.neck + 5.4), at(n * 0.66 + c * 0.4, m.neck + 2.6), at(n, y0, 1)];
  }
}
const holeOf = (R: Rig, curve: readonly Pt[]): P[] => [...smooth(curve, false), R.T(R.neckW + 9, R.m.neck - 26), R.T(-R.neckW - 9, R.m.neck - 26)];

/** What of a top lies behind the neck and head: a hood, the back of a collar, a cape. */
export function drawTopBack(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  if (has(o, "cape")) {
    const w = R.shoulderX;
    const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 5)], [...R.T(-w * 0.9, m.shoulder - 6)], [...R.T(-w * 1.34, m.under)], [...R.T(-w * 1.5, m.hip)], [...R.T(-w * 1.62, m.knee - 16)], [...R.T(-w * 0.9, m.knee - 6)], [...R.T(-w * 0.2, m.knee - 13)], [...R.T(w * 0.6, m.knee - 4)], [...R.T(w * 1.6, m.knee - 15)], [...R.T(w * 1.5, m.hip)], [...R.T(w * 1.34, m.under)], [...R.T(w * 0.9, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 5)]] as unknown as Pt[]));
    g.paint(c, M.accent, { tone: SHADE });
    for (let i = 0; i < 6; i++) fold(g, c, M.accent, R.T(w * (-1.4 + i * 0.56), m.knee - 8), R.T(w * (-1.05 + i * 0.42), m.waist), 2, 3.4, DEEP, false);
  }
  if (o.p.neck === "hood") {
    const c = R.turn * -4;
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
    const w = o.gw(y, a);
    return R.T(w * Math.sin(Math.asin(clamp(a, -1, 1)) * (1 - 0.12 * Math.abs(R.turn)) + R.turn * 0.3), y);
  };
  const place = (x: number, y: number): Place => {
    const mid = R.T(0, y)[0];
    const w = o.gw(clamp(y, m.armpit, o.hem), x < mid ? -1 : 1) + 1.5;
    const u = clamp((x - mid) / w, -0.97, 0.97);
    return { u: ((Math.asin(u) - R.turn * 0.3) / 1.4) * w * 1.1, v: y - 3.2 * (1 - u * u) };
  };

  // what's worn under an open or sleeveless layer
  const under = p.open || has(o, "vest") || has(o, "bib") || has(o, "apron") || has(o, "laces");
  if (under && !has(o, "bib") && !has(o, "apron")) {
    const inner: Outfit = { ...o, p: { sleeves: "short", neck: p.neck === "collar" && has(o, "vest") ? "collar" : has(o, "lapels") || has(o, "vest") ? "collar" : "crew", len: "waist" }, gw: (y, s) => o.gw(y, s) - 1.4, hem: Math.min(o.hem - 1, m.hipTop + 6) };
    if (has(o, "tie") || p.open === "blazer" || has(o, "vest")) inner.p.neck = p.open === "blazer" && woman ? "scoop" : "collar";
    const nc = neckCurve(R, inner, inner.p.neck);
    const im = bodyMask(g, R, inner).minus(g.mask(holeOf(R, nc)));
    g.paint(im, M.inner);
    g.shade(g.away(im, 6, 0), M.inner, SHADE);
    fold(g, im, M.inner, R.T(o.turnX - 12, m.waist + 4), R.T(o.turnX + 3, m.waist + 6), 1.4, 1.6, SHADE, false);
    if (inner.p.neck === "collar") shirtCollar(g, R, o, M.inner);
    else g.shade(g.stroke(smooth(nc, false), 1).and(im), M.inner, DEEP);
    if (has(o, "tie")) {
      const c = R.T(o.turnX, m.neck + 8);
      const b = R.T(o.turnX * 1.2, m.waist + 4);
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
    if (p.sleeves === "straps") for (const s of [-1, 1]) g.paint(onShoulders(g, R, o, g.stroke([F(s * 0.5, y - 2), R.T(s * (R.neckW + 5.4), m.neck - 3)], 2.2)), mat, { line: g.lw > 1, tone: g.lw > 1 ? BASE : SHADE });
  }

  // the opening down the front
  const gap = (top: number, mid: number, bottom: number, from: number, to: number): P[] => {
    const c = o.turnX;
    return smooth([[...R.T(c - top, from), 1], [...R.T(c * 1.1 - mid, lerp(from, to, 0.5))], [...R.T(c * 0.9 - bottom, to + 8), 1], [...R.T(c * 0.9 + bottom, to + 8), 1], [...R.T(c * 1.1 + mid, lerp(from, to, 0.5))], [...R.T(c + top, from), 1]] as unknown as Pt[]);
  };
  if (p.open === "jacket" || p.open === "shirt") body = body.minus(g.mask(gap(R.neckW * 0.8, 5.4, 8.6, m.neck - 4, o.hem)));
  if (p.open === "blazer" || p.open === "cardigan" || has(o, "vest")) {
    const low = p.open === "cardigan" ? lerp(m.under, m.waist, 0.1) : lerp(m.under, m.waist, has(o, "vest") ? 0 : 0.62);
    const c = o.turnX;
    body = body.minus(g.mask(smooth([[...R.T(c - R.neckW - 2, m.neck - 8), 1], [...R.T(c * 1.1 - 6, lerp(m.neck, low, 0.55))], [...R.T(c * 1.1, low), 1], [...R.T(c * 1.1 + 6, lerp(m.neck, low, 0.55))], [...R.T(c + R.neckW + 2, m.neck - 8), 1]] as unknown as Pt[])));
    if (p.open === "blazer") body = body.minus(g.mask([R.T(c * 1.1, m.waist + 8), R.T(c - 6.4, o.hem + 10), R.T(c + 6.4, o.hem + 10)]));
  }
  if (p.open === "zip") body = body.minus(g.mask(smooth([[...R.T(o.turnX - R.neckW * 0.62, m.neck - 6), 1], [...R.T(o.turnX * 1.1, lerp(m.chest, m.under, 0.1)), 1], [...R.T(o.turnX + R.neckW * 0.62, m.neck - 6), 1]] as unknown as Pt[])));

  // the shadow a loose hem throws on what's below
  g.cast(body.where((_x, y) => g.dy(y) > m.hipTop - 8), 0.8, isDress(o) ? 5 : 3);
  let whole = body;
  if (!armless(o)) for (const arm of R.arms) whole = whole.or(sleeveMask(g, R, o, arm));
  g.paint(body, mat, { line: trunkLine(g, R, g.solid(whole), woman && !armless(o) ? chestFrom(R, o) + 1 : undefined) });

  // form: round under the chest, and the side away from the light
  const snug = (p.fit ?? "regular") === "fitted";
  shadeTrunk(g, body, mat, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest: p.pattern === "quilted" ? 0 : p.open ? 0.5 : snug ? 1 : { fitted: 1, regular: 0.8, relaxed: 0.6, oversized: 0.4 }[p.fit ?? "regular"], round: isDress(o) ? 0.9 : 0.62 });
  // folds: only where the cloth is pulled. One from each armpit, and the side the weight's on gathers at the waist
  if (p.pattern !== "quilted") {
    const lead = R.turn > 0 ? -1 : 1;
    for (const s of [-1, 1]) {
      const big = s === lead;
      if (!woman && !armless(o) && big) fold(g, body, mat, F(s * 1.04, m.armpit - 1), F(s * 0.5, m.under - 1), s * -2.4, 2.6, SHADE, false);
      const y = Math.min(m.waist + 6, o.hem - 6);
      if (has(o, "tuck")) {
        fold(g, body, mat, F(s * 1.02, o.hem - 7), F(s * 0.42, o.hem - 1), s * 1.6, 1.7, SHADE, false);
      } else if (o.hem > m.waist && big) {
        fold(g, body, mat, F(s * 1.02, y - 1), F(s * 0.1, y + 3), s * 2.2, snug ? 1.7 : 3, SHADE, false);
        if (!snug) fold(g, body, mat, F(s * 1.02, y - 11), F(s * 0.46, y - 4), s * 1.6, 2, SHADE, false);
      } else if (o.hem > m.waist + 4) fold(g, body, mat, F(s * 1.02, y + 3), F(s * 0.5, y + 6), s * 1.4, 1.8, SHADE, false);
    }
  }
  if (p.pattern !== "quilted") pulls(g, R, o, body, F);
  if (isDress(o) || p.len === "coat" || p.len === "longcoat" || p.len === "tunic") skirtFolds(g, R, o, body, mat, (a, y) => F(a, y), p.flare ?? 0);
  gloss(g, body, mat, o.fabric, [
    [F(-0.7, m.shoulder + 2), F(-0.8, m.under - 4), 1.5],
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

/** A shirt's collar: two leaves that fold down from the neck, open at the throat. */
function shirtCollar(g: Art, R: Rig, o: Outfit, mat: number, big = 1) {
  const m = R.m;
  const n = R.neckW + 1.6;
  const c = o.turnX;
  for (const s of [-1, 1]) {
    const far = s * R.turn > 0 ? 1 - 0.18 * Math.abs(R.turn) : 1;
    const leaf = g.mask(
      smooth([[...R.T(s * (n - 1.4), m.neck - 9.4), 1], [...R.T(s * (n + 1), m.neck - 5)], [...R.T(s * (n + 6 * big) * far + c * 0.2, m.neck + 1.4)], [...R.T(c * 0.7 + s * 8.6 * big * far, m.neck + 12.4 * big), 1], [...R.T(c * 0.9 + s * 1.2, m.neck + 6.4), 1], [...R.T(c * 0.6 + s * n * 0.62, m.neck + 0.4)]] as unknown as Pt[]),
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
  const c = o.turnX;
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
      const b = g.mask([R.T(c - 2.6, top), R.T(c + 2.6, top), R.T(c + 2.6, top + 17), R.T(c - 2.6, top + 17)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 3; i++) button(g, R.T(c, top + 2.6 + i * 5.4), 0.9, M.jewel);
      return;
    }
    case "polo": {
      const top = m.neck + 9;
      const b = g.mask([R.T(c - 2.8, top), R.T(c + 2.8, top), R.T(c + 2.8, top + 14), R.T(c - 2.8, top + 14)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 2; i++) button(g, R.T(c, top + 4 + i * 5.6), 0.9, M.jewel);
      shirtCollar(g, R, o, p.pattern === "stripes" ? M.accent : mat, 0.94);
      return;
    }
    case "collar":
      if (!has(o, "lapels")) shirtCollar(g, R, o, p.pattern === "denim" || p.open ? mat : mat, p.open ? 1.12 : 1);
      return;
    case "turtle": {
      const tube = g.mask(smooth([[...R.T(-n - 0.4, m.neck - 1.4)], [...R.T(-n + 0.3, m.neck - 13), 1], [...R.T(c * 0.4, m.neck - 10.6)], [...R.T(n - 0.3, m.neck - 13), 1], [...R.T(n + 0.4, m.neck - 1.4)], [...R.T(c * 0.6, m.neck + 3.4)]] as unknown as Pt[]));
      const zipUp = p.open === "zip";
      g.cast(tube, 0.4, 1.6, mat);
      if (o.fabric === "knit") rib(g, tube, mat, (x) => x);
      else g.paint(tube, mat);
      g.shade(g.away(tube, 4, 0), mat, SHADE);
      g.shade(g.stroke(smooth([[...R.T(-n + 0.2, m.neck - 6.6)], [...R.T(c * 0.5, m.neck - 3.4)], [...R.T(n - 0.2, m.neck - 6.6)]] as unknown as Pt[], false), 1), mat, DEEP);
      if (zipUp) g.paint(g.stroke([R.T(c * 0.5, m.neck - 10), R.T(c * 0.8, m.neck + 4)], 1.1), M.metal, { line: false, tone: SHADE });
      return;
    }
    case "stand": {
      // a collar that stands up round the throat, its corners falling open
      for (const s of [-1, 1]) {
        const near = s * R.turn <= 0 ? 1 : 0.8;
        const leaf = g.mask(smooth([[...R.T(s * (n + 1.6), m.neck + 0.6)], [...R.T(s * (n + 2), m.neck - 8.4)], [...R.T(s * (n - 0.4), m.neck - 12.6), 1], [...R.T(c * 0.6 + s * 5.2 * near, m.neck - 5)], [...R.T(c + s * 1.4, m.neck + 6), 1], [...R.T(c * 0.8 + s * n * 0.7, m.neck + 5)]] as unknown as Pt[]));
        g.cast(leaf, 0.6, 1.4);
        g.paint(leaf, mat);
        g.shade(s > 0 ? g.away(leaf, 3, 0) : g.away(leaf, 1.4, 0), mat, SHADE);
        if (has(o, "glow")) g.paint(g.stroke(smooth([[...R.T(s * (n - 0.6), m.neck - 10.6)], [...R.T(c * 0.6 + s * 6 * near, m.neck - 3.6)], [...R.T(c + s * 2.4, m.neck + 5)]] as unknown as Pt[], false), 0.8), M.glow, { line: false });
      }
      return;
    }
    case "hood": {
      // the hood's rolled edges, crossing below the throat
      for (const s of R.turn > 0 ? [1, -1] : [-1, 1]) {
        const roll = g.mask(smooth([[...R.T(s * (n + 0.2), m.neck - 11), 1], [...R.T(s * (n + 7), m.neck - 6)], [...R.T(s * (n + 9), m.neck + 1)], [...R.T(c * 0.6 + s * 8, m.neck + 9)], [...R.T(c - s * 2.6, m.neck + 13.6), 1], [...R.T(c * 0.7 + s * 3, m.neck + 6)], [...R.T(s * (n - 1), m.neck - 1)]] as unknown as Pt[]));
        g.cast(roll, 0.6, 1.8, mat);
        g.paint(roll, mat);
        g.shade(g.away(roll, 2.4, 1.6), mat, SHADE);
        fold(g, roll, mat, R.T(s * (n + 6), m.neck - 3), R.T(c * 0.6 + s * 5, m.neck + 6), s * -1, 1, SHADE, false);
        surface(g, roll, mat, o.fabric);
      }
      if (has(o, "drawstrings")) {
        for (const s of [-1, 1]) {
          const a = R.T(c + s * 4.6, m.neck + 9);
          const b: P = [a[0] + s * 0.8, a[1] + (s < 0 ? 15 : 12.6)];
          g.paint(g.stroke(smooth([[a[0], a[1]], [a[0] + s * 1.4, a[1] + 6], [b[0], b[1]]], false), 1.3), M.accent, { line: false });
          button(g, a, 0.9, M.metal);
          g.paint(g.stroke([b, [b[0], b[1] + 2]], 1.5), M.metal, { line: false, tone: SHADE });
        }
      }
      return;
    }
    case "sailor": {
      for (const s of [-1, 1]) {
        const leaf = g.mask(smooth([[...R.T(s * n, m.neck - 6), 1], [...R.T(s * R.shoulderX * 0.86, m.neck + 4)], [...F(s * 0.86, m.chest - 4), 1] as unknown as Pt, [...R.T(c + s * 1, m.neck + 21), 1], [...R.T(c * 0.6 + s * n * 0.6, m.neck + 5)]] as unknown as Pt[]));
        g.cast(leaf, 0.6, 1.6, mat);
        g.paint(leaf, M.accent);
        if (s > 0) g.shade(g.away(leaf, 4, 0), M.accent, SHADE);
        g.recolour(g.stroke(smooth([[...R.T(s * R.shoulderX * 0.76, m.neck + 4.4)], [...F(s * 0.72, m.chest - 7)], [...R.T(c + s * 2, m.neck + 17)]] as unknown as Pt[], false), 1.1).and(leaf), M.accent, M.jewel);
      }
      return;
    }
    case "wrap": {
      // one side laid over the other, edged with a band
      const over = R.turn >= 0 ? 1 : -1;
      const end = F(-over * 0.62, m.waist - 1);
      const a = R.T(over * n, m.neck - 4);
      const band = has(o, "wrapSash") ? M.accent : mat;
      const y0 = R.T(-over * n, m.neck - 4);
      const cross = R.T(c, m.neck + 21);
      g.paint(g.stroke(smooth([[y0[0], y0[1]], [...R.T(-over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]]] as unknown as Pt[], false), 3).and(body.or(g.stroke([y0, cross], 3))), band, { lineTone: DEEP });
      const run = smooth([[a[0], a[1]], [...R.T(over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]], [end[0], end[1]]] as unknown as Pt[], false);
      const s = g.stroke(run, 3.4);
      g.cast(s, 0.6, 1.8, mat);
      g.paint(s, band, { lineTone: LINE });
      return;
    }
    case "cowl": {
      const h = g.mask(smooth([[...R.T(-n - 4, m.neck - 3)], [...R.T(-n - 2, m.neck + 8)], [...R.T(c, m.neck + 22)], [...R.T(n + 2, m.neck + 8)], [...R.T(n + 4, m.neck - 3)], [...R.T(n - 2, m.neck + 3)], [...R.T(c, m.neck + 9)], [...R.T(-n + 2, m.neck + 3)]] as unknown as Pt[]));
      g.paint(h, mat);
      for (const d of [0, 5]) fold(g, h, mat, R.T(-n - 1 + d, m.neck + 3 + d), R.T(n + 1 - d, m.neck + 4 + d), -9, 2.4);
      return;
    }
    default:
      // v, scoop, square, boat: a narrow bound edge
      inHole(1.3, DEEP);
  }
}

function drawFront(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const c = o.turnX;
  const denim = o.fabric === "denim";
  const T = (u: number, y: number) => R.T(c * (y > m.waist ? 0.95 : 1.05) + u, y);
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
    for (const s of [-1, 1]) {
      const edge = smooth([[...R.T(c + s * (R.neckW + 2.4), m.neck - 6)], [...R.T(c * 1.1 + s * 7, lerp(m.neck, low, 0.55))], [...R.T(c * 1.1 + s * 1.6, low + 1)], [...T(s * 1.6, o.hem)]] as unknown as Pt[], false);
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
    for (const s of [-1, 1]) {
      const far = s * R.turn > 0 ? 1 - 0.2 * Math.abs(R.turn) : 1;
      const lapel = g.mask(smooth([[...R.T(s * (R.neckW + 1.4), m.neck - 6), 1], [...R.T(s * (R.neckW + 9) * far, m.neck + 8), 1], [...R.T(c * 0.6 + s * 12 * far, m.neck + 11), 1], [...R.T(c * 0.6 + s * 15.4 * far, m.neck + 16), 1], [...R.T(c + s * 8 * far, m.chest + 4)], [...R.T(c * 1.1 + s * 0.4, low), 1], [...R.T(c * 1.1 + s * 5.4, lerp(m.neck, low, 0.55))]] as unknown as Pt[]));
      g.cast(lapel, 0.8, 1.6, mat);
      g.paint(lapel, mat);
      if (s > 0) g.shade(g.away(lapel, 3.4, 0), mat, SHADE);
      g.shade(g.stroke([R.T(s * (R.neckW + 4) * far, m.neck + 7), R.T(c * 0.6 + s * 12 * far, m.neck + 11)], 0.9).and(lapel), mat, LINE, true);
      if (o.fabric === "leather") g.shade(g.stroke([R.T(s * (R.neckW + 5) * far, m.neck + 10), R.T(c + s * 7 * far, m.chest - 2)], [0.4, 1.3, 0.4]).and(lapel), mat, SHINE);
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
  if ((has(o, "doubleButtons") || p.len === "coat") && !p.open) g.shade(g.stroke(down(-2.4, m.chest + 6, o.hem + 3), 0.9).and(body), mat, LINE, true);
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
    const up = s.map((q) => [q[0], q[1] - 2.2] as P);
    g.shade(g.stroke(up, [1.6, 3.4, 3.4, 3.6]).and(m), mat, SHADE);
    g.shade(g.stroke(s, 1.1).and(m), mat, i === n ? DEEP : LINE, true);
    g.shade(g.stroke(s.slice(2, Math.floor(s.length * 0.6)).map((q) => [q[0], q[1] + 3] as P), [0.4, 2, 0.4]).and(m), mat, LIGHT);
    for (let j = 0; j < 7; j++) {
      const q = s[Math.floor(((j + 0.5) / 7) * (s.length - 1))];
      g.shade(g.stroke([q, [q[0] + (hash(i, j) - 0.5) * 2, q[1] - 3]], [1, 0.3]).and(m), mat, DEEP);
      g.shade(g.stroke([q, [q[0] + (hash(j, i) - 0.5) * 2, q[1] + 2.6]], [1, 0.3]).and(m), mat, SHADE);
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
    const k = s === lead ? 1 : 0.72;
    if (loose) {
      // (loose cloth hangs in a few long folds)
      crease(s, 0.98, ribs + 2, 1 - 0.42 * k, ribs + 13, -1.8, w * 1.5);
      continue;
    }
    crease(s, 1.02, ribs, 1 - 0.4 * k, ribs + 2.6, 1.1);
    crease(s, 1.02, m.waist - 4, 1 - 0.62 * k, m.waist - 1.6, 1.4);
  }
  // down from the armpit, over the side of the chest
  if (!armless(o) || !woman) for (const s of [-1, 1]) crease(s, armless(o) ? 0.96 : 1, m.armpit - 1, woman ? 0.72 : 0.66, m.armpit + (woman ? 3.4 : 5), s === lead ? -1.4 : -1, w * 1.2);
}

function skirtFolds(g: Art, R: Rig, o: Outfit, body: Mask, mat: number, F: (a: number, y: number) => P, flare: number) {
  const m = R.m;
  const from = has(o, "belt") || has(o, "sash") || isDress(o) ? m.waist + 2 : m.hipTop;
  const n = flare >= 3 ? 7 : flare >= 2 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = lerp(-0.86, 0.86, (i + 0.5) / n) + (hash(i, 71) - 0.5) * 0.1;
    const start = lerp(from, o.hem, 0.08 + hash(i, 72) * 0.36);
    const w = (flare >= 2 ? 0.12 : 0.06) + hash(i, 73) * 0.05;
    const wedge = g.mask(smooth([[...F(a * 0.86, start), 1], [...F(a + w * 0.4, lerp(start, o.hem, 0.6))], [...F(a + w, o.hem + 7), 1], [...F(a - w * 0.4, o.hem + 7), 1], [...F(a - w * 0.1, lerp(start, o.hem, 0.6))]] as unknown as Pt[]));
    g.shade(wedge.and(body), mat, SHADE);
    g.shade(g.stroke([F(a * 0.86, start), F(a - w * 0.1, lerp(start, o.hem, 0.6)), F(a - w * 0.4, o.hem + 6)], [0.4, 0.9, 1.1]).and(body), mat, DEEP);
    if (i < n / 2) g.shade(g.stroke([F(a + w * 1.7, lerp(start, o.hem, 0.5)), F(a + w * 2.1, o.hem - 3)], [0.4, 1.8, 0.6]).and(body), mat, LIGHT);
  }
  if (o.p.pattern === "tiers") {
    for (const t of [0.3, 0.64]) {
      const y = lerp(m.waist, o.hem, t);
      const s = smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 3 + (i % 2 ? 0.8 : 0)] as Pt; }), false);
      g.shade(g.stroke(s.map((q) => [q[0], q[1] + 1.4] as P), 2).and(body), mat, SHADE);
      g.shade(g.stroke(s, 1).and(body), mat, LINE, true);
      for (let i = 2; i < s.length - 2; i += 4) g.shade(g.stroke([s[i], [s[i][0] + (hash(i) - 0.5) * 2, s[i][1] + 6 + hash(i, 3) * 6]], [1.1, 0.3]).and(body), mat, DEEP);
    }
  }
}

function drawExtras(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const c = o.turnX;
  const sashOn = (y: number, h: number, to: number, knot: "bow" | "buckle" | "tails") => {
    const s = g.mask(smooth([[...F(-1, y), 1], [...F(0, y + 1.8)], [...F(1, y), 1], [...F(1, y + h), 1], [...F(0, y + h + 2)], [...F(-1, y + h), 1]] as unknown as Pt[]));
    g.cast(s, 0, 1.8, mat);
    g.paint(s, to);
    g.shade(g.away(s, 6, 0), to, SHADE);
    const q = R.T(c + (knot === "buckle" ? 0 : -5), y + h / 2 + 1.4);
    if (knot === "buckle") {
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
    const q = R.T(c, p.neck === "sailor" ? m.neck + 21 : m.neck + 17);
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
        return [...R.T(o.turnX * 0.5 + Math.cos(a) * rx * r, m.neck - 5 + Math.sin(a) * ry * r)] as unknown as Pt;
      });
    for (const [rx, ry, wave] of [[R.neckW + 21, 31, 0.035], [R.neckW + 13, 23, 0.04]] as const) {
      const inner = ring(R.neckW + 3.5, 12.5, 0);
      const r = g.mask([...smooth(ring(rx, ry, wave), false), ...smooth(inner, false).reverse()]).and(body);
      g.cast(r, 0.4, 1.8, mat);
      g.paint(r, mat);
      ring(rx, ry, wave).forEach((q, i) => {
        if (i % 3 !== 1) return;
        const b = inner[i];
        g.shade(g.stroke([[lerp(q[0], b[0], 0.08), lerp(q[1], b[1], 0.08)], [lerp(q[0], b[0], 0.7), lerp(q[1], b[1], 0.7)]], [1.5, 0.3]).and(r), mat, i > 16 ? DEEP : SHADE);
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
      g.shade(g.stroke([[q[0], q[1] + 1], [q[0] + a * 1.4, q[1] + 11]], i % 2 ? [0.4, 2.4] : [0.8, 0.4]).and(r), mat, i % 2 ? SHADE : DEEP);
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
    const c = R.T(o.turnX, m.waist)[0];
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
      g.shade(g.stroke([R.T(o.turnX, m.hipTop + 6), R.T(o.turnX * 0.6, low + 4)], 0.9).and(bib), bm, DEEP);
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
  const c = o.turnX;
  if (has(o, "cape")) {
    for (const s of [-1, 1]) {
      const k = g.mask(smooth([[...R.T(s * R.neckW, m.neck - 5), 1], [...R.T(s * R.shoulderX * 0.7, m.neck + 0.4)], [...R.T(s * (R.shoulderX + 9), m.shoulder - 2)], [...R.T(s * (R.shoulderX + 13), m.under)], [...R.T(s * (R.shoulderX + 5), m.under + 14), 1], [...R.T(s * R.shoulderX * 0.62, m.under + 4)], [...R.T(c + s * 3, m.neck + 13), 1]] as unknown as Pt[]));
      g.cast(k, 0.8, 2.4);
      g.paint(k, M.accent);
      g.shade(g.away(k, 4, 3), M.accent, SHADE);
      fold(g, k, M.accent, R.T(c + s * 5, m.neck + 12), R.T(s * R.shoulderX, m.under), s * 3, 2.4);
      fold(g, k, M.accent, R.T(s * (R.neckW + 4), m.neck + 4), R.T(s * (R.shoulderX + 7), m.chest), s * 4, 2.2);
    }
    button(g, R.T(c, m.neck + 12), 2.4, M.metal);
  }
  if (has(o, "shawl")) {
    // one long cloth over a shoulder, across the chest to the other hip
    const s = c > 0 ? -1 : 1;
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
    const ring = (rx: number, ry: number, y: number, from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n); return [...R.T(c * 0.4 + Math.cos(a) * rx, y + Math.sin(a) * ry)] as unknown as Pt; });
    const f = g.mask(smooth([...ring(R.neckW + 12, 14, m.neck - 3, Math.PI * 1.1, -Math.PI * 0.1, 12), ...ring(R.neckW + 1, 8, m.neck - 7, 0, Math.PI, 8)]));
    fur(g, f, R.T(c * 0.4, m.neck - 10), M.fur, 4.6, { seed: 7, cast: 2.6 });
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
  shadeArm(g, m, mat, arm, prof, { join: kind !== "offShoulder" });
  const w = (t: number, k: 1 | 2) => wide(prof, t, k);
  const at = (t: number, a: number) => on(arm, t, a >= 0 ? a * w(t, 1) : a * w(t, 2));

  // the seam round the shoulder
  if (arm.front && kind !== "offShoulder" && p.pattern !== "raglan") {
    g.shade(g.stroke(armSeam(R, arm), R.sex === "f" ? 0.6 : [0.3, 0.8, 1.1]), [M.top, M.accent, M.inner], DEEP);
  }
  // (a raglan sleeve's own seam ends at it: the rest of the way down, only on the body's colour)
  if (p.pattern === "raglan") g.shade(g.stroke(armSeam(R, arm), 1), M.top, DEEP);
  // folds: one inside the elbow, one dragging down the forearm
  if (p.pattern !== "quilted") {
    const bends = Math.abs(Math.atan2(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) - Math.atan2(arm.joints[2][0] - arm.joints[1][0], arm.joints[2][1] - arm.joints[1][1])) > 0.5;
    if (kind === "short" || kind === "offShoulder") fold(g, m, mat, at(0.46, -1.02), at(0.26, 0.3), arm.side * 1.2, 1.9, SHADE, false);
    if (kind === "long" || kind === "rolled" || kind === "elbow") fold(g, m, mat, at(0.88, -1.02), at(0.66, 0.5), arm.side * 1.5, bends ? 2.8 : 2, SHADE, bends);
    if (kind === "long") {
      fold(g, m, mat, at(1.1, -1.02), at(1.26, 0.5), arm.side * -1.4, bends ? 2.4 : 1.8, SHADE, false);
      if (!ribbed) fold(g, m, mat, at(1.6, 1.02), at(1.72, -0.3), arm.side, 1.5, SHADE, false);
    }
  } else {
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
      g.shade(g.stroke([at(0.54, a * 0.7), at(0.34, a)], [1.4, 0.3]).and(m), mat, i % 2 ? SHADE : DEEP);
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

/** A hand in a pocket: the end of the arm goes in under the cloth (as it was before the arm, `under`), with the pocket's edge across it and the hand showing as a bulge. */
export function intoPocket(g: Art, arm: Arm, under: ReturnType<Art["copy"]>) {
  const cut = 1.84;
  g.restore(g.area((x, y) => limbT(arm, x, y) > cut), under);
  const cloth = [M.bottom, M.top, M.accent, M.inner];
  const o = wide(arm.skin, cut, 1) + 1.6;
  const n = wide(arm.skin, cut, 2) + 3;
  const at = (t: number, off: number): Pt => [...on(arm, t, off)] as unknown as Pt;
  g.shade(g.stroke(smooth([at(cut + 0.06, -n), at(cut + 0.36, -n * 0.8), at(cut + 0.46, 0), at(cut + 0.34, o * 0.9)], false), [0.4, 1.3, 1.4, 0.4]), cloth, SHADE);
  g.shade(g.stroke(smooth([at(cut - 0.05, o), at(cut + 0.02, 0), at(cut - 0.03, -n)], false), 1.1), cloth, LINE, true);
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
  for (const [i, leg] of legs.entries()) {
    // tights cling; trousers hang from the thigh over the knee and calf
    const prof = drape(easeBy(leg.skin, room, (t) => room(t) * (t < 0.3 ? 0.4 : 0.9)), HANG[cut]);
    const line = hipLine(R, leg, prof, a * 0.8 + 0.2);
    lines.set(leg.side, line);
    const lm = g.neat(g.mask(limbShape(leg, prof, -0.1, end, { hem: shorts || cut === "culottes" ? 2.4 : 1.4 })).where((x, y) => line.inside(g.dx(x), g.dy(y))).or(g.mask(thighTop(leg, line, m.hipTop, Math.min(0.4, end - 0.08)))));
    if (shorts || cut === "culottes") g.cast(lm, 0.4, 3, M.skin);
    if (i === 1) g.cast(lm, 1.4, 0.6, mat);
    g.paint(lm, mat, { line: (x, y) => y > m.crotch - 1 || i === 0 || line.near(x, y, 2) });
    shadeLeg(g, lm, mat, leg, prof, { knee: shorts || cut === "culottes" ? 0 : 1 });
    const w = (t: number, k: 1 | 2) => wide(prof, t, k);
    const at = (t: number, q: number) => on(leg, t, q >= 0 ? q * w(t, 1) : q * w(t, 2));
    const s = leg.side;
    // from the crotch, across the thigh
    if (cut !== "leggings") {
      fold(g, lm, mat, at(0.1, -1), at(0.24, 0.5), s * -2.4, 2.8, SHADE, false);
      if (g.S > 0.8) fold(g, lm, mat, at(0.17, -1), at(0.33, 0.1), s * -1.8, 1.8, SHADE, false);
    }
    if (!shorts && cut !== "culottes") {
      const tight = cut === "leggings" ? 0.6 : 1;
      // behind the knee, and the cloth over the shin
      fold(g, lm, mat, at(0.95, -1.02), at(0.87, 0.5), s * 1.6, 2.6 * tight, SHADE, false);
      if (cut !== "leggings") {
        fold(g, lm, mat, at(1.0, -1.02), at(1.05, 0.1), s * -1.2, 2, SHADE, false);
        fold(g, lm, mat, at(1.06, 1.02), at(1.14, -0.3), s * 1.4, 2.2, SHADE, false);
      }
      if (!["leggings", "suit", "wide", "flare"].includes(cut)) {
        // stacked at the ankle
        fold(g, lm, mat, at(end - 0.19, 1.02), at(end - 0.12, -0.5), s * 1.6, 2.2, SHADE, false);
        if (cut !== "slim" && cut !== "performance") fold(g, lm, mat, at(end - 0.09, -1.02), at(end - 0.06, 0.3), s * -1.4, 1.8, SHADE, false);
      }
      if (cut === "wide" || cut === "flare") for (const q of [-0.3, 0.4]) fold(g, lm, mat, at(end - 0.01, q), at(end - (cut === "wide" ? 0.9 : 0.5), q * 0.4), s, 2.6, SHADE, true);
    } else {
      for (const q of [-0.4, 0.36]) if (q > 0 || s < 0) fold(g, lm, mat, at(end + 0.02, q), at(end * 0.46, q * 0.6), s * 0.8, 2.4, SHADE, false);
    }
    if (fabric === "nylon") g.shade(g.stroke([at(0.3, s < 0 ? 0.45 : -0.2), at(0.78, s < 0 ? 0.4 : -0.2)], [0.5, 1.8, 0.4]).and(lm), mat, LIGHT);
    if (cut === "leggings") {
      g.shade(g.stroke([at(1.2, s < 0 ? 0.4 : -0.2), at(1.5, s < 0 ? 0.4 : -0.2)], [0.4, 1.4, 0.4]).and(lm), mat, LIGHT);
      seam(g, lm, mat, [at(0.1, 0.5), at(0.6, 0.62), at(1, 0.5), at(1.8, 0.5)], false, 0.6);
    }
    surface(g, lm, mat, fabric === "nylon" ? "jersey" : fabric);
    if (cut === "suit") g.shade(g.stroke([at(0.3, 0), at(1, 0), at(end - 0.02, 0)], 0.8).and(lm), mat, DEEP);
    if (denim) {
      seam(g, lm, mat, [at(0.06, 0.84), at(0.9, 0.84), at(end, 0.84)], true, 0.6);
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
    if (cut === "track") for (const q of [0.62, 0.86]) g.paint(g.stroke([at(0, q), at(0.5, q), at(1, q), at(end - 0.02, q)], 1.2).and(lm), M.accent, { line: false });
    // the ends
    const hemAt = (t: number) => smooth([[...at(t, 1)], [...at(t + 0.018, 0)], [...at(t, -1)]] as unknown as Pt[], false);
    if (cut === "jogger" || cut === "tech" || cut === "performance") {
      const h = cut === "performance" ? 0.05 : 0.09;
      const cp: Profile = [[end - 0.02, wide(leg.skin, end, 1) + (cut === "performance" ? 1.1 : 1), wide(leg.skin, end, 2) + 1], [end + h, wide(leg.skin, end + h, 1) + 0.9, wide(leg.skin, end + h, 2) + 0.9]];
      const cuff = g.mask(limbShape(leg, cp, end - 0.02, end + h, { hem: 0.8 }));
      if (cut === "jogger") rib(g, cuff, mat, (x) => x);
      else g.paint(cuff, mat);
      g.shade(g.away(cuff, 2.6, 0), mat, SHADE);
      for (const q of [-0.6, -0.1, 0.4, 0.8]) g.shade(g.stroke([at(end - 0.02, q * 0.8), at(end - 0.11, q)], [1.1, 0.3]).and(lm), mat, DEEP);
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
    if (cut === "cargo" || cut === "tech") {
      const t = shorts ? 0.5 : 0.62;
      const q = at(t, 0.52);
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
  const seat = g.mask([...smooth(side(-1), false), ...smooth([[...(side(-1).at(-1) as Pt)].slice(0, 2) as unknown as Pt, [fork[0] - 7, fork[1] - 1], [fork[0], fork[1], 1], [fork[0] + 7, fork[1] - 1], [...(side(1).at(-1) as Pt)].slice(0, 2) as unknown as Pt], false), ...smooth(side(1), false).reverse()]);
  const sides = (x: number, y: number) => y < m.hip + 6 && (y < top + 2 || [...lines.values()].some((l) => l.near(x, y, 2.2)));
  g.paint(seat, mat, { line: sides });
  // (its shade turns into the thighs' on the way down, so they read as one form)
  const thighs = R.legs.map((leg) => ({ side: leg.side, v: legLight(leg, drape(easeBy(leg.skin, room, (t) => room(t) * (t < 0.3 ? 0.4 : 0.9)), HANG[cut]), shorts || cut === "culottes" ? 0 : 1) }));
  shadeTrunk(g, seat, mat, R, (y) => R.bw(y) + ease, {
    chest: 0,
    into: { from: m.hipTop - 1, to: m.hip + 4, v: (x, y) => (thighs.find((l) => l.side === (x < fork[0] ? -1 : 1)) ?? thighs[0]).v(x, y) },
  });
  surface(g, seat, mat, fabric === "nylon" ? "jersey" : fabric);
  const cx = o.turnX;
  const Fr = (q: number, y: number) => R.F(q, y, ease);
  for (const s of [-1, 1]) {
    if (cut !== "leggings") fold(g, seat, mat, [fork[0] + s * 0.6, fork[1] - 1], Fr(s * 0.62, m.hip - 3), s * -1.6, 2.2, SHADE, false);
  }
  g.shade(g.stroke(smooth([[...R.T(cx, top + 4)], [...R.T(cx * 0.8 + 0.6, m.hip - 4)], [fork[0], fork[1]]] as unknown as Pt[], false), [0.6, 0.9, 1.2]), mat, cut === "leggings" ? SHADE : DEEP);
  // the waistband
  const bh = cut === "leggings" ? 8 : woman && !denim ? 6 : 5;
  const bandShape = g.mask(smooth([[...R.F(-1, top - 0.6, 1.2), 1], [...R.F(0, top + 1.4, 1.2)], [...R.F(1, top - 0.6, 1.2), 1], [...R.F(1, top + bh, 1.8), 1], [...R.F(0, top + bh + 2, 1.8)], [...R.F(-1, top + bh, 1.8), 1]] as unknown as Pt[]));
  g.paint(bandShape, mat);
  g.shade(g.away(bandShape, 5, 0), mat, SHADE);
  const sporty = ["jogger", "performance", "track", "tech", "board"].includes(cut) || (shorts && !denim && cut !== "cargo");
  if (sporty) {
    // elastic, gathered, with a drawcord
    for (let i = 0; i < 9; i++) {
      const q = R.F(-0.9 + i * 0.225, top + 1, 1.2);
      g.shade(g.stroke([[q[0], q[1] + 0.6], [q[0], q[1] + bh - 1]], 0.8).and(bandShape), mat, DEEP);
      g.shade(g.stroke([[q[0] + 0.4, q[1] + bh + 1], [q[0] + (hash(i) - 0.5) * 2, q[1] + bh + 5]], [1, 0.3]).and(seat), mat, SHADE);
    }
    for (const s of [-1, 1]) {
      const q = R.T(cx + s * 1.4, top + 3);
      g.paint(g.stroke(smooth([[q[0], q[1]], [q[0] + s * 2, q[1] + 6], [q[0] + s * 1.4, q[1] + (s < 0 ? 13 : 10)]], false), 1.1), M.jewel, { line: false });
    }
    for (const s of [-1, 1]) g.shade(g.stroke([Fr(s * 0.66, m.hipTop + 9), Fr(s * 0.93, m.hip + 5)], 1), mat, DEEP);
    if (cut === "performance" || cut === "track") g.paint(g.stroke([Fr(0.7, m.hipTop + 10), Fr(0.93, m.hip + 4)], 0.8), M.metal, { line: false, tone: SHADE });
  } else if (cut !== "leggings") {
    for (const s of [-1, 1]) seam(g, seat, mat, smooth([[...Fr(s * 0.5, top + bh + 1)], [...Fr(s * 0.62, m.hipTop + 8)], [...Fr(s * 0.96, m.hipTop + 11)]] as unknown as Pt[], false), denim, 0.8);
    if (denim) seam(g, seat, mat, smooth([[...R.T(cx + 4.4, top + bh + 1)], [...R.T(cx + 4.2, m.hipTop + 11)], [...R.T(cx + 0.6, m.hipTop + 16)]] as unknown as Pt[], false), true, 0.7);
    button(g, R.T(cx, top + bh / 2 + 1.2), 1.2, M.metal);
    for (const q of [-0.62, 0.62]) g.shade(g.stroke([R.F(q, top, 1.2), R.F(q, top + bh, 1.6)], 1.3), mat, DEEP);
    if (cut === "suit" || cut === "slim" || cut === "wrapped") {
      const belt = g.mask(smooth([[...R.F(-1, top + 0.4, 1.4), 1], [...R.F(0, top + 2.2, 1.4)], [...R.F(1, top + 0.4, 1.4), 1], [...R.F(1, top + 4.4, 1.6), 1], [...R.F(0, top + 6, 1.6)], [...R.F(-1, top + 4.4, 1.6), 1]] as unknown as Pt[]));
      g.paint(belt, M.leather);
      g.shade(g.away(belt, 5, 0), M.leather, SHADE);
      const q = R.T(cx, top + 4);
      g.paint(g.mask([[q[0] - 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] + 2.6], [q[0] - 2.8, q[1] + 2.6]]), M.metal);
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
    const q = Math.sin(Math.asin(clamp(a, -1, 1)) + R.turn * 0.24);
    return R.T(gs(y, q) * q, y);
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
  g.shade(g.away(body, 7, 0), mat, SHADE);
  if (pleats) {
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.96, 0.96, i / (n - 1));
      // (some pleats lie open wider than others)
      const b = a + (style === "pleated" ? 0.07 + (hash(i, 61) - 0.4) * 0.06 : 0.075);
      const wedge = g.mask([F(a * 0.94, top + 5), F(b * 0.96, top + 5), F(Math.min(1, b + 0.02), hem + 7), F(a, hem + 7)]).and(body);
      g.shade(wedge, mat, SHADE);
      g.shade(g.stroke([F(a * 0.94, top + 5), F(a, hem + 7)], style === "pleated" ? 0.7 : 0.9).and(body), mat, i % 2 || style === "pleated" ? DEEP : LINE);
      if (a < 0.2) g.shade(g.stroke([F(b * 0.96 + 0.03, lerp(top, hem, 0.4)), F(b + 0.05, hem)], [0.3, 1.2, 0.6]).and(body), mat, LIGHT);
    }
    if (style === "tennis") g.recolour(g.stroke(smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, hem - 4); return [q[0], q[1] + (1 - a * a) * 3.2] as Pt; }), false), 1.4).and(body), mat, M.jewel);
  } else if (style === "denim") {
    surface(g, body, mat, "denim");
    const c = o.turnX * 0.8;
    g.shade(g.stroke([R.T(c, top + 5), R.T(c, hem + 4)], 1).and(body), mat, LINE, true);
    seam(g, body, mat, [R.T(c + 3, top + 5), R.T(c + 3, hem + 4)], true);
    for (let i = 0; i < 4; i++) button(g, R.T(c + 1.4, lerp(top + 8, hem - 4, i / 3)), 1.1, M.metal);
    for (const s of [-1, 1]) seam(g, body, mat, smooth([[...F(s * 0.46, top + 6)], [...F(s * 0.6, m.hipTop + 9)], [...F(s * 0.96, m.hipTop + 11)]] as unknown as Pt[], false), true);
    seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, hem - 2.6); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), true);
    for (const s of [-1, 1]) fold(g, body, mat, F(s * 0.96, m.hip), F(s * 0.3, m.hip + 5), s, 2);
  } else {
    const fake: Outfit = { ...o, hem, p: { ...o.p, extras: [], len: "tunic", pattern: style === "tiered" ? "tiers" : undefined } };
    const rig: Rig = { ...R, m: { ...m, waist: top, hipTop: top } };
    skirtFolds(g, rig, fake, body, mat, F, style === "pencil" ? 0 : long ? 3 : 2);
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
  g.shade(g.away(seat, 6, 2), mat, SHADE);
  if (p.kind !== "skirt" && !dress) g.shade(g.stroke([R.T(R.turn * -4, top + 6), R.T(R.turn * -4, m.crotch + 6)], 0.9).and(seat), mat, DEEP);
}

/** From behind: a cloak over the whole back. */
export function drawCloak(g: Art, R: Rig) {
  const m = R.m;
  const w = R.shoulderX;
  const low = R.seat ? m.crotch + 4 : m.knee - 10;
  const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 6)], [...R.T(-w * 0.95, m.shoulder - 6)], [...R.T(-w * 1.3, m.under)], [...R.T(-w * 1.42, m.hip)], [...R.T(-w * 1.5, low)], [...R.T(-w * 0.5, low + 6)], [...R.T(w * 0.5, low + 6)], [...R.T(w * 1.5, low)], [...R.T(w * 1.42, m.hip)], [...R.T(w * 1.3, m.under)], [...R.T(w * 0.95, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 6)]] as unknown as Pt[]));
  g.paint(c, M.accent);
  g.shade(g.away(c, 9, 2), M.accent, SHADE);
  for (let i = 0; i < 5; i++) fold(g, c, M.accent, R.T(w * (-1.1 + i * 0.56), low), R.T(w * (-0.7 + i * 0.36), m.chest), 2, 3, SHADE, false);
}

/** From behind: the straps of overalls, crossed. */
export function drawStraps(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  const top = o.waistband - 4;
  const panel = g.mask(smooth([[...R.F(-0.5, top - 16, 1)], [...R.F(0.5, top - 16, 1)], [...R.F(0.98, top + 8, 1.4), 1], [...R.F(-0.98, top + 8, 1.4), 1]] as unknown as Pt[]));
  g.paint(panel, M.bottom);
  g.shade(g.away(panel, 5, 1), M.bottom, SHADE);
  for (const s of [-1, 1]) g.paint(g.stroke([R.F(s * 0.4, top - 13, 1), R.T(-s * R.shoulderX * 0.62, m.shoulder - 6)], 5), M.bottom);
}

/** From behind: a hood lying on the shoulders. */
export function drawHoodDown(g: Art, R: Rig, o: Outfit) {
  const n = R.neckW;
  const m = R.m;
  const h = g.mask(smooth([[...R.T(-n - 10, m.neck - 2)], [...R.T(-n * 0.6, m.neck - 9)], [...R.T(n * 0.6, m.neck - 9)], [...R.T(n + 10, m.neck - 2)], [...R.T(n + 7, m.shoulder + 8)], [...R.T(0, m.shoulder + 19)], [...R.T(-n - 7, m.shoulder + 8)]] as unknown as Pt[]));
  g.cast(h, 0.8, 3, o.mat);
  g.paint(h, o.mat);
  g.shade(g.away(h, 5, 3), o.mat, SHADE);
}

/** A skirt's waistband: over the end of a top that's tucked in. */
export function drawWaistband(g: Art, R: Rig, o: Outfit) {
  const top = o.waistband;
  const mat = M.bottom;
  const F = (a: number, y: number): P => {
    const q = Math.sin(Math.asin(clamp(a, -1, 1)) + R.turn * 0.24);
    return R.T((R.bw(y) + 1.2) * q, y);
  };
  const band = g.mask(smooth([[...F(-1, top - 0.8), 1], [...F(0, top + 1.2)], [...F(1, top - 0.8), 1], [...F(1, top + 4.6), 1], [...F(0, top + 6.6)], [...F(-1, top + 4.6), 1]] as unknown as Pt[]));
  // (it stands out a little: a shadow under it, and small gathers running down from it)
  const under = g.where(mat).or(band);
  g.cast(band, 0.4, 1.8, mat);
  if (g.S > 1.2)
    for (let i = 0; i < 7; i++) {
      const a = lerp(-0.84, 0.84, i / 6) + (hash(i, 31) - 0.5) * 0.16;
      const q = F(a, top + 6.2 - a * a * 1.8);
      g.shade(g.stroke([q, [q[0] + a * 1.6, q[1] + 3.4 + hash(i, 32) * 4.4]], [0.9, 0.2]).and(under), mat, DEEP);
    }
  g.paint(band, mat);
  g.shade(g.away(band, 5, 0), mat, SHADE);
  if (g.S > 1.2) {
    g.shade(g.stroke(smooth([[...F(-0.76, top + 1)], [...F(-0.52, top + 1.7)], [...F(-0.26, top + 2.2)]] as unknown as Pt[], false), [0.3, 1.1, 0.3]).and(band), mat, LIGHT);
  }
}

// --- shoes ------------------------------------------------------------------------------------------------

/** Outlines, pointing at you and sideways: the ankle at (0, 0), the ground at about 10.5. The last place is the front of the opening, which dips. */
const UPPER: Record<string, [Pt[], Pt[]]> = {
  low: [
    [[-4.7, -4, 1], [-5.4, 0.4], [-7, 5], [-7, 9.4], [0, 10.8], [7, 9.4], [7.2, 5], [5.5, 0.4], [4.7, -4, 1], [0, -2.8]],
    [[-6.4, -5, 1], [-6.9, 0.4], [-7.2, 5], [-6.6, 9.6], [6, 10], [18.2, 9.6], [19.2, 6], [12.4, 1], [5.2, -5.2, 1], [-0.8, -2.2]],
  ],
  tall: [
    [[-5.6, -15, 1], [-5.7, -4], [-7, 5], [-6.8, 9.6], [0, 10.8], [6.8, 9.6], [7.2, 5], [5.7, -4], [5.6, -15, 1], [0, -13.6]],
    [[-6.2, -15.4, 1], [-6, -5], [-7, 4], [-6.4, 9.6], [6, 10], [17.8, 9.6], [18.8, 5.6], [9, -1], [6, -14.6, 1], [0, -13.8]],
  ],
  slim: [
    [[-4.7, 2.6, 1], [-5.4, 4.8], [-5.9, 7.4], [-5.2, 10], [0, 11], [5.2, 10], [5.9, 7.4], [5.4, 4.8], [4.7, 2.6, 1], [0, 6.6]],
    [[-5.6, 0.2, 1], [-6.2, 4], [-5.8, 7.6], [-5, 10], [5, 10.2], [16, 10.2], [18, 8.2], [14.6, 5.2], [10, 4, 1], [1.6, 6]],
  ],
};
/** Where the laces go: each a place on the inner edge of the opening and one on the outer, pointing at you and sideways. */
const LACES: Record<"low" | "tall", readonly (readonly [P, P, P, P])[]> = {
  low: [
    [[-2.7, -2.4], [2.7, -2.4], [2.6, -2.6], [5.4, -4.2]],
    [[-2.9, -0.4], [2.9, -0.4], [4.8, -0.6], [7.8, -2.4]],
    [[-3, 1.6], [3, 1.6], [7, 1.4], [10.2, -0.4]],
    [[-2.8, 3.4], [2.8, 3.4], [9.2, 3.2], [12.4, 1.4]],
  ],
  tall: [
    [[-2.7, -11.6], [2.7, -11.6], [1.6, -11], [5.6, -12]],
    [[-2.7, -8.4], [2.7, -8.4], [1.8, -7.6], [5.8, -8.8]],
    [[-2.7, -5.2], [2.7, -5.2], [2.2, -4.2], [6.2, -5.6]],
    [[-2.9, -2], [2.9, -2], [3.4, -0.8], [7.4, -2.8]],
    [[-3, 1], [3, 1], [5.8, 1.8], [9.8, -0.4]],
    [[-2.8, 3.6], [2.8, 3.6], [8.8, 3.6], [12.6, 1.6]],
  ],
};

export function drawShoe(g: Art, R: Rig, leg: Leg, p: ShoeP, pass: "under" | "over") {
  const k = p.kind;
  const over = k === "kneeboots" || k === "techboots";
  if ((pass === "over") !== over) return;
  const f = footFrame(R, leg);
  const mat = M.shoe;
  const side = f.foot;
  const fine = g.S > 0.8;
  const mixAt = (a: P, b: P): P => f.at(lerp(a[0], b[0], side), lerp(a[1], b[1], side));
  const band = (y0: number, y1: number, grow: number, toe = 0): Mask =>
    g.mask(footShape(R, leg, [[-7 - grow, y0, 1], [-7 - grow, y1], [0, y1 + 1.2], [7.2 + grow, y1], [7.2 + grow, y0, 1], [0, y0 + 0.8]], [[-6.8 - grow, y0, 1], [-6.6 - grow, y1], [6, y1 + 0.4], [18 + grow, y1 - toe], [18.8 + grow, y0 - toe * 0.6, 1], [6, y0 + 0.4]]));
  const paint = (m: Mask, to = mat, o: { shine?: boolean } = {}) => {
    g.paint(m, to);
    g.shade(g.away(m, 2.6, 1.6), to, SHADE);
    // the light on the toe
    if (o.shine) {
      g.shade(g.stroke(smooth([[...mixAt([-3.6, 5.2], [11, 3.4])], [...mixAt([-1.4, 4], [13.8, 4.2])], [...mixAt([1, 3.8], [16, 5.8])]] as unknown as Pt[], false), [0.4, 1.9, 0.4]).and(m.minus(g.rim(m, 1))), to, SHINE);
    }
  };
  /** A shape or a line given pointing at you and sideways. */
  const part = (front: readonly Pt[], sideways: readonly Pt[]) => g.mask(footShape(R, leg, front, sideways));
  const trace = (front: readonly P[], sideways: readonly P[], w: number | readonly number[] = 0.9) => g.stroke(smooth(front.map((q, i) => { const v = mixAt(q, sideways[i]); return [v[0], v[1]] as Pt; }), false), w);
  const stitch = (u: Mask, front: readonly P[], sideways: readonly P[], tone = DEEP) => { if (fine) g.shade(trace(front, sideways).and(u), mat, tone); };
  /** Laces over a tongue. */
  const laces = (u: Mask, kind: "low" | "tall", from = 0, to = 9, cord: number = M.sole) => {
    const list = LACES[kind].slice(from, to);
    const a = list.map((q) => mixAt(q[0], q[2]));
    const b = list.map((q) => mixAt(q[1], q[3]));
    const gap = g.mask([...a, ...[...b].reverse()]).and(u);
    if (fine) g.shade(gap, mat, SHADE);
    for (let i = 0; i < list.length; i++) {
      g.shade(g.stroke([[a[i][0], a[i][1] + 1], [b[i][0], b[i][1] + 1]], 1).and(u), mat, DEEP);
      g.paint(g.stroke([a[i], b[i]], 1.15), cord, { line: false });
    }
  };
  /** The sole: its side, darker where it meets the ground, with a line of stitches or a groove. */
  const sole = (m: Mask, to: number, o: { tone?: number; low?: number; groove?: boolean } = {}) => {
    g.paint(m, to, { tone: o.tone });
    if (!fine) return;
    const base = o.tone ?? BASE;
    g.shade(m.where((_x, y) => g.dy(y) > f.at(0, o.low ?? 10)[1]), to, Math.max(LINE + 1, base - 1));
    if (o.groove) g.shade(g.rim(m, 2).minus(g.rim(m, 1)).where((_x, y) => g.dy(y) < f.at(0, 9.4)[1]), to, Math.max(LINE + 1, base - 1));
  };
  const sock = (h: number, to: number = M.sock) => {
    const m = g.mask(limbShape(leg, easeBy(leg.skin, () => 0.7), 2 - h, 2.05));
    g.paint(m, to);
    g.shade(g.away(m, 2.6, 0), to, SHADE);
    // its ribbed top
    if (fine && h > 0.1) g.shade(g.stroke([on(leg, 2 - h + 0.035, 9), on(leg, 2 - h + 0.035, -9)], 0.7).and(m), to, SHADE);
  };
  const upper = (kind: keyof typeof UPPER, dy = 0) => part(UPPER[kind][0].map(([x, y, c]) => [x, y + (y < 8 ? dy : 0), c] as Pt), UPPER[kind][1].map(([x, y, c]) => [x, y + (y < 8 ? dy : 0), c] as Pt));
  /** The inside of the opening, behind the ankle. */
  const throat = (kind: "low" | "tall", dy = 0) => {
    const [a, b] = UPPER[kind];
    const pick = (l: Pt[], up: number): Pt[] => [[l[0][0], l[0][1] + dy, 1], [(l[0][0] + l[8][0]) / 2, l[0][1] + dy - up], [l[8][0], l[8][1] + dy, 1], [l[9][0], l[9][1] + dy + 0.6]];
    return part(pick(a, 1), pick(b, 0.4));
  };
  const lined = (kind: "low" | "tall", dy = 0) => {
    // (only outside the leg and sock)
    const t = throat(kind, dy).where((_x, _y, i) => g.mat[i] === 0);
    g.paint(t, mat, { tone: DEEP });
  };
  switch (k) {
    case "runners": {
      // a knit upper with a heel tab and a thin cage, on a thick, curved sole
      sock(0.12);
      lined("low", -0.6);
      const u = upper("low", -0.8);
      paint(u);
      g.texture(u, mat, (_x, _y, px, py) => ((px + py * 2) % 4 === 0 ? -40 : 0));
      const heel = part([[-7.4, -1, 1], [-5.6, -0.6], [-5.2, 4], [-5.8, 8, 1], [-8, 8, 1]], [[-8, -6, 1], [-4.6, -4.4], [-3.4, 1], [-1, 7.4, 1], [-8, 8, 1]]).and(u);
      g.recolour(heel, mat, M.accent);
      stitch(u, [[-5.4, 7], [-3.8, 3], [-3.2, -1]], [[1.4, 7.4], [4, 2.4], [2.6, -2]]);
      stitch(u, [[5.4, 7], [3.8, 3], [3.2, -1]], [[6.6, 7.6], [8, 4], [6.6, 0.8]]);
      const toe = part([[-6.6, 8.4], [-4.6, 5.4], [0, 4.4], [4.6, 5.4], [6.6, 8.4]], [[11.6, 8.4], [13, 5], [15.6, 3.6], [18.8, 5.4], [19.6, 8.4]]).and(u);
      g.shade(toe, mat, SHADE);
      laces(u, "low");
      const s = band(6.4, 11.2, 0.9, 1.6);
      sole(s, M.sole, { low: 9.4 });
      if (fine) for (let i = 0; i < 6; i++) g.shade(g.stroke([mixAt([-6 + i * 2.4, 9.8], [-4 + i * 4, 9.4]), mixAt([-5.4 + i * 2.4, 11.8], [-3.2 + i * 4, 11.6])], 0.8).and(s), M.sole, DEEP);
      return;
    }
    case "sneakers": {
      sock(0.1);
      lined("low");
      const u = upper("low");
      paint(u);
      // the heel piece, the toe cap, and the panel the laces run through
      const heel = part([[-7.4, 0.6, 1], [-5.4, 1.4], [-5, 4.6], [-5.6, 8.6, 1], [-8, 8.6, 1]], [[-7.6, -2.6, 1], [-3.4, -1], [-2, 3.4], [-2.6, 8.6, 1], [-8, 8.6, 1]]).and(u);
      g.shade(heel, mat, SHADE);
      if (fine) g.shade(g.rim(heel, 1).minus(g.rim(u, 1)), mat, DEEP);
      stitch(u, [[-3.6, -2.6], [-4.2, 1.4], [-3.6, 4.6], [0, 5.6], [3.6, 4.6], [4.2, 1.4], [3.6, -2.6]], [[0.8, -2], [2.6, 1], [5.6, 4.2], [10, 5.8], [12.8, 4.6], [13, 2], [11, 0.4]]);
      stitch(u, [[-6.8, 8.8], [-5, 6], [0, 5], [5, 6], [6.8, 8.8]], [[10.4, 8.8], [11.6, 5.8], [14, 3.4], [16, 3], [17, 3]]);
      laces(u, "low");
      sole(band(7.8, 11, 0.4), M.sole, { groove: true });
      return;
    }
    case "hightops": {
      lined("tall", 1);
      const u = upper("tall", 1);
      paint(u);
      stitch(u, [[-3.6, -13], [-3.9, -4], [-4, 2], [-3.2, 5], [0, 6]], [[-0.4, -13], [0.2, -4], [3, 2], [7, 5.4], [11, 6]]);
      stitch(u, [[-5.8, -6], [-4.8, -5], [-4.6, 2], [-5.4, 8]], [[-6, -5], [-3, -3.6], [-1.8, 2], [-2.4, 8]]);
      const toe = part([[-6.6, 9], [-4.8, 5.8], [0, 4.6], [4.8, 5.8], [6.6, 9]], [[10.6, 9], [12, 5.4], [15.2, 3.8], [18.4, 5.8], [19, 9]]).and(u);
      g.paint(toe, M.sole, { lineTone: DEEP });
      g.shade(g.away(toe, 1.8, 0.8), M.sole, SHADE);
      laces(u, "tall");
      // a round patch at the ankle
      const q = mixAt([-4.6, -5], [-2.8, -5]);
      g.paint(g.mask(oval(q[0], q[1], lerp(1.2, 2.3, side), 2.3)).and(u), M.accent, { lineTone: DEEP });
      sole(band(7.8, 11, 0.4), M.sole, { groove: true });
      return;
    }
    case "slipons": {
      lined("low", 1.2);
      const u = upper("low", 1.2);
      paint(u);
      // elastic at each side of the tongue
      for (const [a, b] of [[[[-4.6, -2], [-3.4, 1.8], [-2, 2.2], [-2.6, -1.8]], [[1.6, -1], [4, 3.2], [5.8, 2.4], [3.6, -2]]], [[[4.6, -2], [3.4, 1.8], [2, 2.2], [2.6, -1.8]], [[5.4, -3], [8.4, 1], [9.4, 0.4], [6.4, -3]]]] as unknown as [Pt[], Pt[]][]) {
        const e = part(a, b).and(u);
        g.paint(e, M.ink, { line: false, tone: SHADE });
      }
      stitch(u, [[-6.6, 6.4], [-4, 3.6], [0, 2.8], [4, 3.6], [6.6, 6.4]], [[2, 9], [5, 4.6], [8.4, 3], [11, 1.6], [12.4, 1.2]]);
      sole(band(7.6, 11, 0.4), M.sole, { groove: true });
      return;
    }
    case "loafers":
    case "dress": {
      const dress = k === "dress";
      sock(0.12, dress ? M.ink : M.sock);
      lined("low", dress ? 1.6 : 2.2);
      const u = upper("low", dress ? 1.6 : 2.2);
      paint(u, mat, { shine: true });
      if (dress) {
        // a capped toe and three laces in a closed front
        stitch(u, [[-6.2, 7.2], [0, 4.8], [6.2, 7.2]], [[10.6, 9], [12.4, 5.4], [13.6, 1.6]]);
        stitch(u, [[-6, 1.4], [-3.6, 3.4], [0, 4.2], [3.6, 3.4], [6, 1.4]], [[0, 1], [4, 5], [8.4, 5.4], [10.4, 3], [10.6, 0.4]]);
        laces(u, "low", 0, 3, M.ink);
      } else {
        // the raised seam round the top, and a strap with a slot across it
        stitch(u, [[-5, 2], [-5.4, 5.6], [-3, 7.8], [0, 8.4], [3, 7.8], [5.4, 5.6], [5, 2]], [[4, 3], [7.4, 5.8], [11, 7], [15, 7], [17.2, 5.8], [16, 4.4], [13, 2.4]], LINE);
        const strap = part([[-6.4, 1.8, 1], [0, 0.8], [6.4, 1.8, 1], [6.6, 4.4, 1], [0, 3.6], [-6.6, 4.4, 1]], [[2.6, 3, 1], [6, 0.8], [9.4, -0.8, 1], [12, 1.2, 1], [8.6, 3.4], [4.6, 6.4, 1]]).and(u);
        g.paint(strap, mat, { lineTone: LINE });
        g.shade(g.away(strap, 1, 1), mat, SHADE);
        g.shade(g.stroke([mixAt([-1.8, 2.3], [6, 2.8]), mixAt([1.8, 2.3], [8.4, 1.4])], 1.1), mat, LINE, true);
      }
      sole(band(8.8, 11, 0.4), M.ink, { tone: SHADE });
      const heel = part([[-6.6, 9, 1], [-6.4, 11.6, 1], [-3, 11.8, 1], [-3, 9, 1]], [[-7, 9, 1], [-6.8, 11.6, 1], [-0.8, 11.6, 1], [0.4, 9, 1]]);
      g.paint(heel, M.ink, { tone: DEEP });
      return;
    }
    case "flats":
    case "maryjanes": {
      const jane = k === "maryjanes";
      if (jane) sock(0.24);
      const u = upper("slim", jane ? -1 : 0);
      g.cast(u, 0, -1.2, [M.skin, M.sock]);
      paint(u, mat, { shine: jane });
      // its rim
      if (fine) g.shade(g.rim(u, 2).minus(g.rim(u, 1)).where((_x, y) => g.dy(y) < f.at(0, 6.4)[1]), mat, LIGHT);
      if (jane) {
        const st = trace([[-5, 0.8], [0, 2.4], [5, 0.8]], [[-0.4, 4], [3.6, 1], [8.4, 0]], 2);
        g.paint(st, mat, { line: g.lw > 1 });
        button(g, mixAt([4.2, 1.6], [2.4, 2.4]), 1, M.metal);
      } else {
        // a small bow on the toe
        const q = mixAt([0, 7], [11.4, 5.4]);
        for (const s of [-1, 1]) g.paint(g.mask(oval(q[0] + s * 1.9, q[1], 1.9, 1.3, s * 0.5)), mat, { lineTone: LINE });
      }
      sole(band(9.9, 11, -0.6), M.ink, { tone: SHADE });
      return;
    }
    case "heels": {
      // a closed toe and heel with the arch lifted between them
      const u = part([[-4.6, 1.6, 1], [-5, 4.4], [-5.2, 7.4], [-4, 10.2], [0, 11.2], [4, 10.2], [5.2, 7.4], [5, 4.4], [4.6, 1.6, 1], [0, 6.6]], [[-6, -1.6, 1], [-6.4, 1.4], [-5.6, 4], [-1.4, 5.6], [5.6, 9], [12, 11], [17.6, 11], [18.4, 9.6], [10.4, 5, 1], [2, 4]]);
      if (side > 0.25) {
        const h = part([[-4.6, 4, 1], [-4.4, 11.2, 1], [-3, 11.2, 1], [-2.6, 6, 1]], [[-6.3, 2, 1], [-5.4, 11.2, 1], [-3.6, 11.2, 1], [-1.6, 5.4, 1]]);
        g.paint(h, mat, { tone: SHADE });
      }
      g.cast(u, 0, -1.2, M.skin);
      paint(u, mat, { shine: true });
      return;
    }
    case "sandals":
    case "slides": {
      const s = band(8.8, 11.4, 0.4);
      sole(s, k === "slides" ? mat : M.leather, { low: 10.2 });
      // the foot stands on it
      const strap = (a: readonly P[], b: readonly P[], w: number) => {
        const st = trace(a, b, w);
        g.cast(st, 0.4, 1.2, M.skin);
        g.paint(st, mat, { lineTone: w > 3 ? LINE : DEEP });
        if (w > 3) g.shade(g.away(st, 1.4, 1.2), mat, SHADE);
      };
      if (k === "slides") strap([[-6.4, 7.6], [0, 4.6], [6.4, 7.6]], [[5.6, 8.6], [9.6, 4], [13.6, 5]], 5);
      else {
        strap([[-5.6, 8], [0, 5.6], [5.6, 8]], [[8.6, 9.4], [11.6, 5.4], [14, 5.4]], 2.2);
        strap([[0, 1.6], [0, 3.4], [0, 5.6]], [[4.6, 0.4], [8, 2.6], [11.6, 5.4]], 1.8);
        strap([[-4.4, -0.6], [0, 1.2], [4.4, -0.6]], [[-4.6, -0.6], [0, 1], [4.6, 0]], 2);
        button(g, mixAt([-3.4, 0.2], [-1, 0.8]), 0.8, M.metal);
      }
      return;
    }
    case "wraps": {
      // soft shoes bound with cloth
      const u = upper("tall", 1.4);
      g.paint(u, M.pale);
      g.shade(g.away(u, 3, 1.2), M.pale, SHADE);
      for (let i = 0; i < 5; i++) {
        const y = -12.4 + i * 3.4;
        g.shade(trace([[-6.4, y], [0, y + 2.2], [6.4, y + 1]], [[-7, y], [0, y + 2.4], [8, y + 1.4]], [0.8, 1, 0.8]).and(u), M.pale, DEEP);
        if (i % 2) g.shade(trace([[-6.4, y + 2.6], [0, y + 0.4], [6.4, y - 1.6]], [[-7, y + 2.8], [0, y + 0.6], [8, y - 1.4]], 0.8).and(u), M.pale, DEEP);
      }
      const low = part([[-7.6, 2.6, 1], [-7.6, 10.4], [0, 11.4], [7.6, 10.4], [7.8, 2.6, 1], [0, 4.6]], [[-8, 1, 1], [-7.2, 10.4], [6, 10.6], [19, 10.4], [20, 3, 1], [5, 5]]).and(u);
      g.paint(low, mat);
      g.shade(g.away(low, 2.4, 1.6), mat, SHADE);
      if (fine) for (let i = 0; i < 6; i++) g.shade(g.stroke([mixAt([-5 + i * 2, 4.6 + (i % 2)], [-4 + i * 3.4, 4 + (i % 2)]), mixAt([-5 + i * 2, 6 + (i % 2)], [-4 + i * 3.4, 5.4 + (i % 2)])], 0.8).and(low), mat, DEEP);
      return;
    }
    case "ankleboots":
    case "boots":
    case "workboots": {
      const dy = k === "ankleboots" ? 2 : -1.6;
      lined("tall", dy);
      const u = upper("tall", dy);
      paint(u, mat, { shine: k !== "workboots" });
      if (k === "ankleboots") {
        // elastic let into the side, and a loop to pull them on by
        const q = part([[-4.4, -13, 1], [-2.2, -13, 1], [-2.6, -4], [-3.4, 0.6, 1], [-4.6, -4]], [[-3, -12.4, 1], [2.4, -12.2, 1], [1.8, -4], [0, 0.6, 1], [-2, -4]]).and(u);
        g.paint(q, M.ink, { tone: SHADE, lineTone: LINE });
        g.texture(q, M.ink, (x) => (((x % 1.6) + 1.6) % 1.6 < 0.7 ? -60 : 0));
        g.shade(trace([[-5.4, 3], [0, 5.4], [5.4, 3]], [[-6.4, 3.4], [1, 3], [8, 5.4]]).and(u), mat, SHADE);
      } else {
        stitch(u, [[-4, -15], [-4.2, -4], [-4.4, 2], [-3.4, 5.4], [0, 6.6], [3.4, 5.4], [4.4, 2]], [[-0.6, -15], [-0.2, -4], [2.4, 2], [6.4, 5.6], [11, 6.6], [13.6, 4.8], [13.4, 2.4]]);
        stitch(u, [[-6.2, 0], [-5, 1], [-4.8, 5], [-5.4, 9]], [[-6.6, -2.4], [-3.4, -1], [-2, 4], [-2.6, 9]]);
        laces(u, "tall", 0, 9, k === "workboots" ? M.pale : M.ink);
        // a padded collar
        const collar = part([[-6, -17.4, 1], [-6, -13.4], [0, -12], [6, -13.4], [6, -17.4, 1], [0, -15.6]], [[-6.6, -17.6, 1], [-6.4, -13.6], [0, -12.4], [6.2, -13], [6.4, -16.8, 1], [0, -16]]);
        g.paint(collar, k === "workboots" ? M.pale : mat, { lineTone: LINE });
        g.shade(g.away(collar, 2, 0.8), k === "workboots" ? M.pale : mat, SHADE);
      }
      if (k === "workboots") {
        const s = band(7.8, 11.6, 0.8);
        sole(s, M.sole, { low: 9.8 });
        if (fine) for (let i = 0; i < 7; i++) g.shade(g.stroke([mixAt([-6 + i * 2, 10], [-5.4 + i * 3.9, 10]), mixAt([-6 + i * 2, 12.6], [-5.4 + i * 3.9, 12.4])], 1.2), M.sole, DEEP);
      } else {
        sole(band(8.7, 11.2, 0.4), M.ink, { tone: SHADE });
        const heel = part([[-7, 9, 1], [-6.8, 12, 1], [-3, 12.2, 1], [-3, 9, 1]], [[-7.2, 9, 1], [-6.8, 12, 1], [-0.6, 12, 1], [0.6, 9, 1]]);
        g.paint(heel, M.ink, { tone: DEEP });
      }
      return;
    }
    case "kneeboots":
    case "techboots": {
      const tall2 = k === "kneeboots" ? 1.22 : 1.5;
      const prof = easeBy(leg.skin, () => (k === "techboots" ? 2.4 : 1.7));
      const shaft = g.mask(limbShape(leg, prof, tall2, 1.97, { hem: 0.4 }));
      const [a, b] = UPPER.low;
      const cut = (l: Pt[], x0: number, x1: number): Pt[] => [[x0, -7, 0], ...l.slice(1, 8).map(([x, y]) => [x, y] as Pt), [x1, -7, 0], [(x0 + x1) / 2, -9]];
      const u = part(cut(a, -4.6, 4.6), cut(b, -5.2, 5));
      const all = g.neat(shaft.or(u));
      g.cast(all, 0.8, 0.8, M.bottom);
      paint(all, mat, { shine: true });
      // the light down the shaft, and creases where it bends at the ankle
      g.shade(g.stroke([on(leg, tall2 + 0.1, leg.side < 0 ? 3.4 : -3.4), on(leg, tall2 + 0.3, leg.side < 0 ? 3.2 : -3.2), on(leg, 1.74, leg.side < 0 ? 2.2 : -2.2)], [0.5, 2, 0.4]).and(all), mat, k === "kneeboots" ? SHINE : LIGHT);
      fold(g, all, mat, on(leg, 1.86, 6), on(leg, 1.93, -2), leg.side * 1.4, 2);
      fold(g, all, mat, on(leg, 1.78, -6), on(leg, 1.84, 2), leg.side * -1.4, 1.8);
      if (k === "techboots") {
        const s = band(6.8, 12, 1.4);
        g.paint(s, M.ink, { tone: SHADE });
        for (let i = 0; i < 5; i++) g.shade(g.stroke([mixAt([-6 + i * 3, 9.6], [-5 + i * 5.4, 9.6]), mixAt([-6 + i * 3, 12.4], [-5 + i * 5.4, 12.4])], 1.2), M.ink, LINE, true);
        // a plate over the shin, and three straps
        const plate = g.mask(smooth([on(leg, tall2 + 0.06, 4.4), on(leg, tall2 + 0.06, -4.4), on(leg, 1.7, -3.6), on(leg, 1.8, 0), on(leg, 1.7, 3.6)].map((q) => [q[0], q[1]] as Pt))).and(all);
        g.paint(plate, mat, { lineTone: DEEP });
        g.shade(g.away(plate, 2, 0.8), mat, SHADE);
        for (const t of [1.6, 1.76, 1.92]) {
          const st = g.stroke([on(leg, t, wide(prof, t, 1)), on(leg, t + 0.012, 0), on(leg, t, -wide(prof, t, 2))], 2.4).and(all);
          g.paint(st, M.ink, { line: false, tone: SHADE });
          const q = on(leg, t + 0.01, leg.side * -1);
          g.paint(g.mask([[q[0] - 1.7, q[1] - 1.5], [q[0] + 1.7, q[1] - 1.5], [q[0] + 1.7, q[1] + 1.5], [q[0] - 1.7, q[1] + 1.5]]), M.metal, { lineTone: DEEP });
        }
        g.paint(g.stroke([mixAt([-7, 8], [-6, 7.6]), mixAt([7, 8], [18, 7.6])], 0.9).and(s), M.glow, { line: false });
      } else {
        sole(band(9.2, 11.2, 0.3), M.ink, { tone: SHADE });
        const heel = part([[-7, 9.4, 1], [-6.6, 12, 1], [-3, 12.2, 1], [-3, 9.4, 1]], [[-7.1, 9.4, 1], [-6.4, 12.2, 1], [-1.6, 12.2, 1], [-0.4, 9.4, 1]]);
        g.paint(heel, M.ink, { tone: DEEP });
        g.shade(g.stroke([on(leg, tall2 + 0.05, 9), on(leg, tall2 + 0.06, 0), on(leg, tall2 + 0.05, -9)], 0.9).and(all), mat, DEEP);
        // a zip up the inside
        if (fine) g.shade(g.stroke([on(leg, tall2 + 0.08, -3.6), on(leg, 1.6, -2.8), on(leg, 1.9, -2.6)], 0.7).and(all), mat, DEEP);
      }
      return;
    }
  }
}

export { CX };

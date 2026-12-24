/**
 * Clothes, cut on the skeleton: each garment has a fit (how much room it
 * leaves), a length, a neck, sleeves, a fabric (how it folds, shines and
 * what its surface is like) and the details that make it what it is: ribs,
 * seams, plackets, zips, drawcords, pockets.
 */
import { choiceOf, type BottomP, type Fabric, type Look, type ShoeP, type TopP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, clamp, hash, lerp, oval, smooth, smoothstep, type Art, type Mask, type P, type Pt } from "./canvas";
import { M, armLine, armRegion, chestAt, chestOut, footFrame, footShape, makeHand, trunkLine, trunkRows, trunkShoulders } from "./body";
import { CX, along, armSeam, hipLine, thighTop, drape, easeBy, limbShape, limbT, on, seamAt, wide, yoke, type Arm, type Leg, type Profile, type HipLine, type Rig } from "./rig";
import { shadeArm, shadeLeg, shadeTrunk } from "./form";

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

export function makeOutfit(look: Look, R: Rig): Outfit {
  const p = (choiceOf(look, "top") as unknown as { p: TopP }).p;
  const bottom = (choiceOf(look, "bottom") as unknown as { p: BottomP }).p;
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
    tunic: m.crotch + 16,
    dress: m.knee - 25,
    midi: m.knee + 28,
    maxi: m.ankle - 9,
    coat: m.knee - 32,
    longcoat: m.knee + 18,
  }[p.len];
  const flared = ["dress", "midi", "maxi", "coat", "longcoat", "tunic"].includes(p.len);
  const flare = p.flare ?? 0;
  const legs0 = bottom.kind === "skirt" ? 1.2 : bottom.kind === "shorts" ? (woman ? 3.4 : 2.4) : CUTS[bottom.cut ?? "straight"].room[0] + 0.8;
  const over = !flared && hem > waistband + 3 ? legs0 : 0;
  const gw = (y: number, side = 0): number => {
    const body = R.bw(y);
    const straight = Math.max(R.bw(m.chest) * 0.97, R.bw(m.hip) * 0.93);
    let w = body;
    if (y > m.armpit) {
      const k = flared && flare >= 2 ? 0.08 : box;
      w = lerp(body, Math.max(body, straight), k * smoothstep((y - m.armpit) / 24));
    }
    if (p.extras?.includes("belt") || p.extras?.includes("sash") || p.extras?.includes("wrapSash")) w = lerp(w, body, Math.exp(-(((y - m.waist) / 12) ** 2)));
    if (flared && y > m.hipTop) {
      const t = clamp((y - m.hipTop) / (hem - m.hipTop), 0, 1.1);
      const legs = R.bw(m.hip) + 2;
      const end = [legs + 3, legs + 7, legs + 15, legs + 23][Math.min(3, Math.round(flare))] * (hem > m.knee ? 1 + (flare >= 2 ? 0.16 : 0.02) : 1);
      w = Math.max(w, lerp(R.bw(m.hipTop), end, flare >= 2 ? t ** 0.8 : t));
    }
    // worn over trousers it goes round them, not behind them
    if (over) w = Math.max(w, lerp(w, body + over - e, smoothstep((y - waistband + 14) / 16)));
    const bulge = side ? chestOut(R, side) * chestAt(R, y) : 0;
    return w + e + bulge + R.belly(y, side);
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

/** The surface of a fabric. */
export function surface(g: Art, m: Mask, mat: number, f: Fabric) {
  switch (f) {
    case "heather":
      return g.texture(m, mat, (_x, _y, px, py) => {
        const r = hash(px >> 1, py);
        return r < 0.16 ? -9 : r > 0.88 ? 8 : 0;
      });
    case "fleece":
    case "wool":
      return g.texture(m, mat, (_x, _y, px, py) => {
        const r = hash(px, py);
        return r < 0.14 ? (f === "wool" ? -34 : -18) : r > 0.9 ? 20 : 0;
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
    g.shade(g.stroke([a, b], [0.4, w, 0.4]).and(m), mat, f === "leather" ? SHINE : LIGHT);
    if (f === "leather") g.shade(g.stroke([[a[0] + w, a[1] + 1], [b[0] + w, b[1] - 1]], [0.3, w * 0.8, 0.3]).and(m), mat, LIGHT);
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
export function chestOver(g: Art, R: Rig, o: Outfit, arm: Arm, was: ReturnType<Art["copy"]>): Mask {
  const body = g.once("top", () => bodyMask(g, R, o));
  const [from, to] = [armless(o) ? 0 : chestFrom(R, o), R.bustY + R.bustR + 5];
  // (a forearm that comes back across it stays in front, whole, with its sleeve and hand)
  const hand = makeHand(g, R, arm);
  let fore = g.mask(limbShape(arm, arm.skin, 0.94, 2.03));
  if (hand) fore = fore.or(hand.shape);
  if (!armless(o)) {
    const { end, prof, flat } = sleeveCut(o, arm);
    if (end > 1) fore = fore.or(g.mask(limbShape(arm, prof, 0.94, flat)));
  }
  return body.where((x, y) => {
    const [X, Y] = [g.dx(x), g.dy(y)];
    return Y > from && Y < to && (X - R.T(0, Y)[0]) * arm.side > 0 && was.mat[y * g.w + x] !== 0 && !fore.has(x, y);
  });
}
/** All of a top but its sleeves. */
const bodyMask = (g: Art, R: Rig, o: Outfit, hem = o.hem): Mask => {
  const top = shoulders(g, R, o);
  const m = g.neat(g.mask(bodyShape(R, o, hem)).or(top));
  // (where a sleeve is sewn on, its cut edge stays sharp, so it meets the sleeve)
  return armless(o) ? m : m.or(top);
};

/** The outline of a top below the shoulders, its hem curved round the body (or in waves, for a full skirt). */
function bodyShape(R: Rig, o: Outfit, hem = o.hem): P[] {
  const right = sideOf(R, o, 1, hem);
  const left = sideOf(R, o, -1, hem);
  const pts: Pt[] = right.map(([u, y, k]) => [...R.T(u, y), k] as unknown as Pt);
  const w = right[right.length - 1][0];
  const flare = o.p.flare ?? 0;
  const waves = hem > R.m.crotch && flare >= 2;
  const n = waves ? 12 : 6;
  for (let i = 1; i < n; i++) {
    const u = lerp(1, -1, i / n);
    const bow = (1 - u * u) * (hem > R.m.crotch ? 3.4 : 2.2);
    const wob = waves ? Math.sin(i * 2.1 + 0.6) * 1.8 : 0;
    pts.push([...R.T(u * w, hem + bow + wob)] as unknown as Pt);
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
    const w = o.gw(clamp(y, m.armpit, o.hem));
    const u = clamp((x - CX) / w, -0.99, 0.99);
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
    if (p.sleeves === "straps") for (const s of [-1, 1]) g.paint(g.stroke([F(s * 0.5, y - 2), R.T(s * (R.neckW + 5.4), m.neck - 1.4)], 2.2), mat, { line: g.lw > 1, tone: g.lw > 1 ? BASE : SHADE });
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
      if (o.hem > m.waist && big) {
        fold(g, body, mat, F(s * 1.02, y - 1), F(s * 0.1, y + 3), s * 2.2, snug ? 1.7 : 3, SHADE, false);
        if (!snug) fold(g, body, mat, F(s * 1.02, y - 11), F(s * 0.46, y - 4), s * 1.6, 2, SHADE, false);
      } else if (o.hem > m.waist + 4) fold(g, body, mat, F(s * 1.02, y + 3), F(s * 0.5, y + 6), s * 1.4, 1.8, SHADE, false);
    }
  }
  if (isDress(o) || p.len === "coat" || p.len === "longcoat" || p.len === "tunic") skirtFolds(g, R, o, body, mat, (a, y) => F(a, y), p.flare ?? 0);
  gloss(g, body, mat, o.fabric, [
    [F(-0.72, m.neck + 12), F(-0.8, m.under), 1.6],
    [F(-0.36, m.chest - 6), F(-0.42, m.under + 4), 1.1],
    [F(0.3, m.chest - 8), F(0.34, m.chest + 8), 1],
  ]);
  surface(g, body, mat, o.fabric);
  if (p.pattern && !["denim", "raglan", "quilted", "tiers"].includes(p.pattern)) pattern(g, body, mat, p.pattern, place);
  if (p.pattern === "quilted") quilt(g, body, mat, R, (y) => F(-1, y), (y) => F(1, y), m.neck + 7, o.hem);
  if (p.pattern === "raglan" || has(o, "panels")) for (const s of [-1, 1]) seam(g, body, mat, smooth([[...R.T(s * (R.neckW + 3), m.neck - 1)], [...F(s * 0.76, m.shoulder + 6)], [...F(s * 0.95, m.armpit)]] as unknown as Pt[], false), false);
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
  if (has(o, "tuck") && o.hem < m.hip) {
    for (let i = 0; i < 6; i++) {
      const q = F(-0.8 + i * 0.32, o.hem);
      g.shade(g.stroke([q, [q[0] + (hash(i) - 0.5) * 3, q[1] - 6 - hash(i, 2) * 5]], [1.3, 0.3]).and(body), mat, SHADE);
    }
  }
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
      inHole(1.3);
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
  if (has(o, "ruffle")) {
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
    const w = g.mask(smooth([[...F(-0.56, m.chest - 4), 1], [...F(0, m.chest + 1)], [...F(0.56, m.chest - 4), 1], [...F(0.99, m.under)], [...F(0.99, m.waist + 6), 1], [...F(0, m.waist + 12), 1], [...F(-0.99, m.waist + 6), 1], [...F(-0.99, m.under)]] as unknown as Pt[]));
    g.paint(w, M.leather);
    g.shade(g.away(w, 5, 0), M.leather, SHADE);
    for (let i = 0; i < 4; i++) {
      const y = m.chest + 6 + i * 7;
      g.paint(g.stroke([R.T(c - 3, y), R.T(c + 3, y + 4)], 0.9), M.jewel, { line: false });
      g.paint(g.stroke([R.T(c + 3, y), R.T(c - 3, y + 4)], 0.9), M.jewel, { line: false });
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
    const low = apron ? (isDress(o) ? o.hem - 8 : m.crotch + 26) : isDress(o) ? m.hipTop + 4 : Math.max(m.hipTop + 4, o.hem + 1);
    const hw = R.sex === "f" ? 0.62 : 0.6;
    // (over a full chest it's cut wider, and follows it round)
    const full = R.sex === "f" ? smoothstep((R.bust - 0.9) / 0.6) : 0;
    const wideAt = full ? ([[lerp(hw * 0.92, 0.8, full), R.bustY], [lerp(hw, 0.93, full), R.bustY + R.bustR * 0.9]] as const) : ([[hw, m.under]] as const);
    const bib = g.mask(smooth([[...F(-hw * 0.84, top), 1], [...F(0, top + 1.4)], [...F(hw * 0.84, top), 1], ...wideAt.map(([u, y]) => [...F(u, y)]), [...F(0.98, m.waist + 1), 1], [...(apron ? F(0.9, Math.min(low, o.hem)) : F(1, low)), 1], ...(apron && low > o.hem ? [[...R.T(o.gw(o.hem) * 0.86, low), 1], [...R.T(-o.gw(o.hem) * 0.86, low), 1]] : [[...F(0, low + 2)]]), [...(apron ? F(-0.9, Math.min(low, o.hem)) : F(-1, low)), 1], [...F(-0.98, m.waist + 1), 1], ...wideAt.map(([u, y]) => [...F(-u, y)]).reverse()] as unknown as Pt[]));
    g.cast(bib, 0.6, 1.8, [mat, M.bottom, M.accent]);
    for (const s of [-1, 1]) {
      const st = g.stroke([F(s * hw * 0.7, top + 2), R.T(s * (R.neckW + 7), m.neck - 0.6)], apron ? 2.6 : 4);
      g.paint(st, bm);
      if (!apron) button(g, F(s * hw * 0.7, top + 2.6), 1.6, M.metal);
    }
    g.paint(bib, bm);
    if (full) shadeTrunk(g, bib.where((_x, y) => g.dy(y) < m.waist + 2), bm, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest: 0.8 });
    g.shade(g.away(full ? bib.where((_x, y) => g.dy(y) > m.waist) : bib, 5, 0), bm, SHADE);
    if (!isDress(o) && !apron) surface(g, bib, bm, "denim");
    const k0 = F(-0.3, m.chest + 1);
    const k1 = F(0.3, m.chest + 1);
    seam(g, bib, bm, [[k0[0], k0[1]], [k0[0] + 0.4, k0[1] + 10], [(k0[0] + k1[0]) / 2, k0[1] + 11.6], [k1[0] - 0.4, k1[1] + 10], [k1[0], k1[1]], [k0[0], k0[1]]], !apron && !isDress(o));
    if (!apron) seam(g, bib, bm, smooth([[...F(-0.96, m.waist + 1)], [...F(0, m.waist + 3)], [...F(0.96, m.waist + 1)]] as unknown as Pt[], false), !isDress(o));
    else for (const s of [-1, 1]) fold(g, bib, bm, F(s * 0.4, m.waist + 4), R.T(s * o.gw(m.hip) * 0.5, Math.min(low - 4, m.crotch + 10)), s, 2);
  }
  if (has(o, "strap")) {
    // webbing with a clip, across the chest
    const a = R.T(-R.shoulderX * 0.62, m.neck + 1);
    const b = F(0.96, m.waist - 4);
    const s = g.stroke([a, b], 3.2);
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
    const pts: Pt[] = [];
    const n = 22;
    for (let i = 0; i <= n; i++) {
      const a = lerp(Math.PI * 1.08, -Math.PI * 0.08, i / n);
      const r = i % 2 ? 1.16 : 0.98;
      pts.push([...R.T(c * 0.4 + Math.cos(a) * (R.neckW + 13) * r, m.neck - 3 + Math.sin(a) * 15 * r)] as unknown as Pt);
    }
    for (let i = 0; i <= 8; i++) {
      const a = lerp(0, Math.PI, i / 8);
      pts.push([...R.T(c * 0.4 + Math.cos(a) * (R.neckW + 1), m.neck - 6 + Math.sin(a) * 9)] as unknown as Pt);
    }
    const f = g.mask(smooth(pts));
    g.cast(f, 0.6, 2.6);
    g.paint(f, M.fur);
    g.shade(g.away(f, 3, 3), M.fur, SHADE);
    for (let i = 0; i < 26; i++) {
      const a = lerp(Math.PI, 0, i / 25);
      const r = 0.7 + hash(i, 2) * 0.3;
      const q = R.T(c * 0.4 + Math.cos(a) * (R.neckW + 11) * r, m.neck - 4 + Math.sin(a) * 13 * r);
      g.shade(g.stroke([q, [q[0] + Math.cos(a) * 3, q[1] + Math.sin(a) * 3.4]], [1, 0.3]).and(f), M.fur, i % 3 ? SHADE : DEEP);
    }
  }
}

// --- sleeves ---------------------------------------------------------------------------------------------

/** How a sleeve is cut: its widths along the arm and where it ends. */
function sleeveCut(o: Outfit, arm: Arm) {
  const { p } = o;
  const kind = p.sleeves as Exclude<TopP["sleeves"], "none" | "straps">;
  const end = { cap: 0.2, short: 0.54, elbow: 0.98, long: 1.95, puff: 0.6, rolled: 0.93, offShoulder: 0.5 }[kind];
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
    if (has(o, "thumbholes")) g.paint(g.stroke([on(arm, 1.96, -2), on(arm, 2.12, -2.6)], 3.2), mat, { lineTone: DEEP });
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
    if (cut !== "leggings") fold(g, lm, mat, at(0.1, -1), at(0.27, 0.36), s * -2, 2.3, SHADE, false);
    if (!shorts && cut !== "culottes") {
      const tight = cut === "leggings" ? 0.6 : 1;
      // behind the knee, and the cloth over the shin
      fold(g, lm, mat, at(0.93, -1.02), at(0.86, 0.4), s * 1.4, 2.2 * tight, SHADE, false);
      if (cut !== "leggings") fold(g, lm, mat, at(1.04, 1.02), at(1.1, -0.2), s * 1.2, 1.8, SHADE, false);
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
      const worn = g.mask(oval(...(at(0.55, 0) as [number, number]), 4.6, 16)).and(lm);
      worn.each((x, y, i2) => {
        if (g.mat[i2] === mat && g.tone[i2] === BASE) g.tex[i2] = (x + y) % 3 === 0 ? 24 : 46;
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
  shadeTrunk(g, seat.where((_x, y) => g.dy(y) < m.hip + 8), mat, R, (y) => R.bw(y) + ease, { chest: 0 });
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
  const gw = (y: number) => {
    const t = clamp((y - top) / (hem - top), 0, 1.05);
    const body = R.bw(Math.min(y, m.hip)) + 1;
    return Math.max(body, lerp(R.bw(top) + 1, end, t ** 0.78));
  };
  const F = (a: number, y: number): P => R.T(gw(y) * Math.sin(Math.asin(clamp(a, -1, 1)) + R.turn * 0.24), y);
  const pleats = style === "pleated" || style === "tennis";
  const n = pleats ? 11 : 7;
  const pts: Pt[] = [];
  for (let i = 0; i <= 5; i++) {
    const y = lerp(top, hem, i / 5);
    pts.push([...R.T(gw(y), y), i === 0 || i === 5 ? 1 : 0] as unknown as Pt);
  }
  for (let i = 1; i < n; i++) {
    const a = lerp(1, -1, i / n);
    const q = R.T(gw(hem) * a, hem + (1 - a * a) * 3.4 + (pleats ? (i % 2 ? 1.8 : -0.4) : style === "aline" || style === "tiered" ? Math.sin(i * 2.3) * 1.5 : 0));
    pts.push([q[0], q[1], pleats ? 1 : 0]);
  }
  for (let i = 5; i >= 0; i--) {
    const y = lerp(top, hem, i / 5);
    pts.push([...R.T(-gw(y), y), i === 0 || i === 5 ? 1 : 0] as unknown as Pt);
  }
  const body = g.mask(smooth(pts));
  g.cast(body, 0.6, 5, [M.skin, M.shoe, M.sock]);
  g.paint(body, mat);
  g.shade(g.away(body, 7, 0), mat, SHADE);
  if (pleats) {
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.96, 0.96, i / (n - 1));
      const b = a + 0.075;
      const wedge = g.mask([F(a * 0.94, top + 5), F(b * 0.96, top + 5), F(Math.min(1, b + 0.02), hem + 7), F(a, hem + 7)]).and(body);
      g.shade(wedge, mat, SHADE);
      g.shade(g.stroke([F(a * 0.94, top + 5), F(a, hem + 7)], 0.9).and(body), mat, i % 2 ? DEEP : LINE);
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
  const band = g.mask(smooth([[...F(-1, top - 0.8), 1], [...F(0, top + 1.2)], [...F(1, top - 0.8), 1], [...F(1, top + 4.6), 1], [...F(0, top + 6.6)], [...F(-1, top + 4.6), 1]] as unknown as Pt[]));
  g.paint(band, mat);
  g.shade(g.away(band, 5, 0), mat, SHADE);
}

// --- shoes ------------------------------------------------------------------------------------------------

/** Outlines, pointing at you and sideways: the ankle at (0, 0), the ground at about 10.5. */
const UPPER: Record<string, [Pt[], Pt[]]> = {
  low: [
    [[-4.9, -2.6], [-5.5, 1], [-7.2, 5], [-7.2, 9.8], [0, 11], [7.2, 9.8], [7.4, 5], [5.7, 1], [4.9, -2.6]],
    [[-5.4, -3.4], [-6.2, 1], [-6.8, 6], [-6.2, 10], [6, 10], [18.2, 10], [19.6, 6], [12, 1.5], [5, -2.4]],
  ],
  tall: [
    [[-5.6, -15], [-5.8, -4], [-7.2, 5], [-6.8, 10], [0, 11], [6.8, 10], [7.4, 5], [5.8, -4], [5.6, -15]],
    [[-6, -15], [-6, -5], [-6.8, 4], [-6.2, 10], [6, 10], [17.6, 10], [18.8, 5.6], [8.4, -1.6], [5.8, -15]],
  ],
  slim: [
    [[-4.6, 0], [-5, 3], [-5.8, 6.4], [-5.4, 10], [0, 11], [5.4, 10], [6, 6.4], [5, 3], [4.6, 0]],
    [[-5, 0], [-5.4, 3], [-5.4, 6.4], [-5, 10], [5, 10], [16, 10], [17.6, 7.6], [9, 3.4], [5, 1]],
  ],
};

export function drawShoe(g: Art, R: Rig, leg: Leg, p: ShoeP, pass: "under" | "over") {
  const k = p.kind;
  const over = k === "kneeboots" || k === "techboots";
  if ((pass === "over") !== over) return;
  const f = footFrame(R, leg);
  const mat = M.shoe;
  const side = f.foot;
  const mixAt = (a: P, b: P): P => f.at(lerp(a[0], b[0], side), lerp(a[1], b[1], side));
  const band = (y0: number, y1: number, grow: number, toe = 0): Mask =>
    g.mask(footShape(R, leg, [[-7 - grow, y0, 1], [-7 - grow, y1], [0, y1 + 1.2], [7.2 + grow, y1], [7.2 + grow, y0, 1], [0, y0 + 0.8]], [[-6.8 - grow, y0, 1], [-6.6 - grow, y1], [6, y1 + 0.4], [18 + grow, y1 - toe], [18.8 + grow, y0 - toe * 0.6, 1], [6, y0 + 0.4]]));
  const paint = (m: Mask, to = mat, o: { shine?: boolean } = {}) => {
    g.paint(m, to);
    g.shade(g.away(m, 2.6, 1.6), to, SHADE);
    if (o.shine) g.shade(g.stroke([mixAt([-2, 4.6], [9, 4.4]), mixAt([1, 5.4], [13.4, 6])], [0.5, 1.8, 0.5]).and(m), to, SHINE);
  };
  const laces = (from: P, to: P, n: number, w = 3) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1);
      const q = f.at(lerp(from[0], to[0], t), lerp(from[1], to[1], t));
      g.paint(g.stroke([[q[0] - w * 0.6, q[1] - 0.4], [q[0] + w * 0.6, q[1] + 0.4]], 0.9), M.sole, { line: false });
    }
  };
  const lf: P = [lerp(0, 5, side), -2];
  const lt: P = [lerp(0, 10.6, side), 4];
  const sock = (h: number, to: number = M.sock) => {
    const m = g.mask(limbShape(leg, easeBy(leg.skin, () => 0.7), 2 - h, 2.05));
    g.paint(m, to);
    g.shade(g.away(m, 2.6, 0), to, SHADE);
  };
  const upper = (kind: keyof typeof UPPER, dy = 0) => g.mask(footShape(R, leg, UPPER[kind][0].map(([x, y, c]) => [x, y + (y < 8 ? dy : 0), c] as Pt), UPPER[kind][1].map(([x, y, c]) => [x, y + (y < 8 ? dy : 0), c] as Pt)));
  switch (k) {
    case "runners": {
      // a knit upper on a thick, curved sole
      sock(0.12);
      const u = upper("low", -1.4);
      paint(u);
      g.texture(u, mat, (_x, _y, px, py) => ((px + py * 2) % 4 === 0 ? -40 : 0));
      const wave = smooth([[...mixAt([-6, 3], [-5.6, 3])], [...mixAt([0, 6.4], [1, 6.4])], [...mixAt([6, 4], [11, 3.4])]] as unknown as Pt[], false);
      g.recolour(g.stroke(wave, 1.8).and(u), mat, M.accent);
      const s = band(6.6, 11.4, 0.8, 1.6);
      g.paint(s, M.sole);
      g.shade(g.away(s, 1, 1.8), M.sole, SHADE);
      laces(lf, lt, 3);
      return;
    }
    case "sneakers": {
      sock(0.1);
      const u = upper("low");
      paint(u);
      const s = band(8, 11, 0.4);
      g.paint(s, M.sole);
      g.shade(s.where((_x, y) => g.dy(y) > f.at(0, 10)[1]), M.sole, SHADE);
      const toe = g.mask(footShape(R, leg, [[-5.4, 8.6], [-4, 5.8], [0, 4.8], [4, 5.8], [5.4, 8.6]], [[11, 8.6], [12, 5.4], [15.4, 4.6], [18, 6.6], [18.4, 8.6]])).and(u);
      g.shade(g.rim(toe).and(u), mat, DEEP);
      laces(lf, lt, 3);
      return;
    }
    case "hightops": {
      const u = upper("tall", 1);
      paint(u);
      const s = band(8, 11, 0.4);
      g.paint(s, M.sole);
      const toe = g.mask(footShape(R, leg, [[-6, 9], [-4.4, 5.8], [0, 4.6], [4.4, 5.8], [6, 9]], [[11, 9], [12, 5.4], [15.4, 4.6], [18, 6.6], [18.6, 9]])).and(u);
      g.paint(toe, M.sole, { lineTone: DEEP });
      laces([lerp(0, 4.6, side), -11], lt, 5);
      const q = f.at(lerp(-3.6, -2, side), -6);
      g.paint(g.mask(oval(q[0], q[1], 2.2, 2.2)), M.sole, { lineTone: DEEP });
      return;
    }
    case "slipons": {
      const u = upper("low", 1.6);
      paint(u);
      const s = band(8, 11, 0.3);
      g.paint(s, M.sole);
      const t = g.stroke([mixAt([-4, 1.6], [3, 0.6]), mixAt([-3.4, 5], [6, 5])], 1.6).and(u);
      g.shade(t, mat, DEEP);
      return;
    }
    case "loafers":
    case "dress": {
      sock(0.12, k === "dress" ? M.ink : M.sock);
      const u = upper("low", 1.8);
      paint(u, mat, { shine: true });
      const s = band(9.2, 11, 0.2);
      g.paint(s, M.ink, { tone: SHADE });
      if (k === "loafers") {
        const st = g.stroke([mixAt([-5.4, 4.4], [6.4, 1]), mixAt([0, 3.6], [9, 4.4]), mixAt([5.6, 4.4], [10.6, 7])], 2.6).and(u);
        g.paint(st, mat, { lineTone: DEEP });
        const seam2 = smooth([[...mixAt([-5, 6.6], [8.6, 7.4])], [...mixAt([0, 5], [13, 4.6])], [...mixAt([5, 6.6], [17, 6.4])]] as unknown as Pt[], false);
        g.shade(g.stroke(seam2, 0.8).and(u), mat, DEEP);
      } else {
        laces(lf, [lt[0], 2.4], 2, 2.4);
        g.shade(g.stroke(smooth([[...mixAt([-5.4, 5.4], [10, 9])], [...mixAt([0, 4.6], [11.6, 5.4])], [...mixAt([5.4, 5.4], [13, 3.4])]] as unknown as Pt[], false), 0.8).and(u), mat, DEEP);
      }
      return;
    }
    case "flats":
    case "maryjanes": {
      if (k === "maryjanes") sock(0.24);
      const u = upper("slim", 1.6);
      paint(u, mat, { shine: k === "maryjanes" });
      if (k === "maryjanes") {
        const st = g.stroke([mixAt([-5, 1.4], [-3, 0.4]), mixAt([0, 2.4], [5, 2.4]), mixAt([5, 1.4], [8, 3])], 1.7);
        g.paint(st, mat, { line: g.lw > 1 });
        button(g, mixAt([4.6, 1.6], [7, 3]), 0.8, M.metal);
        g.paint(band(9.6, 11.2, 0.2), M.ink, { tone: SHADE });
      } else {
        const q = mixAt([0, 5], [11, 5]);
        for (const s of [-1, 1]) g.paint(g.mask(oval(q[0] + s * 1.6, q[1], 1.6, 1.1, s * 0.4)), mat, { lineTone: DEEP });
      }
      return;
    }
    case "heels": {
      const u = g.mask(footShape(R, leg, [[-4.4, -1], [-4.8, 3], [-5.4, 7], [-3.6, 10.6], [0, 11.6], [3.6, 10.6], [5.4, 7], [4.8, 3], [4.4, 1]], [[-4.8, -3], [-5, 1], [-3.8, 4.6], [3, 8.4], [9, 10.6], [16, 10.8], [17.4, 9], [9, 5], [2, 1.4]]));
      paint(u, mat, { shine: true });
      if (side > 0.3) {
        const h = g.mask([mixAt([-4.6, 2], [-4.6, 2]), mixAt([-3, 3], [-1.6, 4]), mixAt([-3.4, 11], [-3.4, 11]), mixAt([-4.8, 11], [-4.8, 11])]);
        g.paint(h, mat, { tone: SHADE });
      }
      g.paint(g.stroke([mixAt([-4.4, -2.4], [-4.6, -2.6]), mixAt([0, -1.4], [0, -1.6]), mixAt([4.4, -2.4], [4.6, -2.6])], 1.2), mat, { line: false });
      return;
    }
    case "sandals":
    case "slides": {
      const s = band(8.8, 11.4, 0.4);
      g.paint(s, k === "slides" ? mat : M.leather);
      g.shade(g.away(s, 1, 1.2), k === "slides" ? mat : M.leather, SHADE);
      // the foot stands on it
      const strap = (a: P, b: P, c: P, w: number) => {
        const st = g.stroke(smooth([[...a], [...b], [...c]] as unknown as Pt[], false), w);
        g.cast(st, 0, 1, M.skin);
        g.paint(st, mat);
      };
      if (k === "slides") strap(mixAt([-6.4, 7], [7, 9]), mixAt([0, 4.4], [9.6, 4]), mixAt([6.4, 7], [14, 8]), 4.6);
      else {
        strap(mixAt([-6, 7], [9, 9]), mixAt([0, 5], [11.4, 5.4]), mixAt([6, 7], [15, 8.4]), 1.9);
        strap(mixAt([-4.6, -1], [-4.6, 0]), mixAt([0, 0.6], [3, 1]), mixAt([4.6, -1], [5.4, 0]), 1.7);
        strap(mixAt([0, 0.6], [3.4, 1.4]), mixAt([0, 3], [7.6, 3.4]), mixAt([0, 5], [11.4, 5.4]), 1.5);
      }
      return;
    }
    case "wraps": {
      // soft shoes bound with cloth
      const u = upper("tall", 1.4);
      g.paint(u, M.pale);
      g.shade(g.away(u, 3, 1.2), M.pale, SHADE);
      const low = u.where((_x, y) => g.dy(y) > f.at(0, 2.4)[1]);
      g.paint(low, mat);
      g.shade(g.away(low, 2.4, 1.6), mat, SHADE);
      for (let i = 0; i < 4; i++) g.shade(g.stroke([mixAt([-6, -12 + i * 4], [-6, -12 + i * 4]), mixAt([6, -10 + i * 4], [6.4, -9 + i * 4])], 0.9).and(u), M.pale, DEEP);
      return;
    }
    case "ankleboots":
    case "boots":
    case "workboots": {
      const u = upper("tall", k === "ankleboots" ? 1 : -2);
      paint(u, mat, { shine: k !== "workboots" });
      const heel = k === "workboots" ? band(8, 11.6, 0.8) : band(8.8, 11.4, 0.3);
      g.paint(heel, k === "workboots" ? M.sole : M.ink, { tone: k === "workboots" ? BASE : SHADE });
      if (k === "workboots") for (let i = 0; i < 6; i++) g.shade(g.stroke([mixAt([-6 + i * 2.4, 10], [-5 + i * 4.6, 10]), mixAt([-6 + i * 2.4, 12], [-5 + i * 4.6, 12])], 1), M.sole, DEEP);
      if (k === "ankleboots") {
        // elastic at the side
        const q = g.mask([mixAt([-3.4, -11], [-3, -11]), mixAt([3.4, -11], [3, -11]), mixAt([2.4, -1], [2, 0]), mixAt([-2.4, -1], [-1.6, 0])]).and(u);
        g.paint(q, M.ink, { tone: SHADE, lineTone: DEEP });
        g.texture(q, M.ink, (x) => (((x % 1.6) + 1.6) % 1.6 < 0.7 ? -60 : 0));
      } else {
        laces([lerp(0, 4, side), -13], lt, 5, 3.4);
        const collar = g.stroke([mixAt([-5.6, -15.6], [-5.8, -15.6]), mixAt([0, -14.6], [0, -14.6]), mixAt([5.6, -15.6], [5.8, -15.6])], 2.4);
        g.paint(collar, k === "workboots" ? M.pale : mat, { lineTone: LINE });
      }
      return;
    }
    case "kneeboots":
    case "techboots": {
      const tall2 = k === "kneeboots" ? 1.22 : 1.5;
      const prof = easeBy(leg.skin, () => (k === "techboots" ? 2.4 : 1.7));
      const shaft = g.mask(limbShape(leg, prof, tall2, 2.02, { hem: 0.4 }));
      const u = upper("low", -2);
      const all = shaft.or(u);
      g.cast(all, 0.8, 0.8, M.bottom);
      paint(all, mat, { shine: true });
      g.shade(g.stroke([on(leg, tall2 + 0.12, leg.side < 0 ? 3 : -3), on(leg, 1.7, leg.side < 0 ? 2 : -2)], [0.5, 1.8, 0.5]).and(all), mat, k === "kneeboots" ? SHINE : LIGHT);
      fold(g, all, mat, on(leg, 1.86, 5), on(leg, 1.9, -3), leg.side * 1.4, 1.8);
      fold(g, all, mat, on(leg, 1.76, -5), on(leg, 1.8, 3), leg.side * -1.4, 1.6);
      if (k === "techboots") {
        const s = band(6.8, 12, 1.4);
        g.paint(s, M.ink, { tone: SHADE });
        for (let i = 0; i < 5; i++) g.shade(g.stroke([mixAt([-6 + i * 3, 9.6], [-5 + i * 5.4, 9.6]), mixAt([-6 + i * 3, 12.4], [-5 + i * 5.4, 12.4])], 1.2), M.ink, LINE, true);
        for (const t of [1.6, 1.76, 1.92]) {
          g.paint(g.stroke([on(leg, t, wide(prof, t, 1)), on(leg, t + 0.01, 0), on(leg, t, -wide(prof, t, 2))], 2).and(all), M.ink, { line: false, tone: SHADE });
          button(g, on(leg, t, 1), 1.3, M.metal);
        }
        g.paint(g.stroke([mixAt([-7, 8], [-6, 7.6]), mixAt([7, 8], [18, 7.6])], 0.9).and(s), M.glow, { line: false });
      } else {
        g.paint(band(9.4, 11.4, 0.2), M.ink, { tone: SHADE });
        g.shade(g.stroke([on(leg, tall2 + 0.03, 9), on(leg, tall2 + 0.04, 0), on(leg, tall2 + 0.03, -9)], 0.8).and(all), mat, DEEP);
      }
      return;
    }
  }
}

export { CX };

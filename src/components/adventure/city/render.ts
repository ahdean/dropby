/**
 * Drawing San Francisco (lib/adventure/sf.ts, data.ts) at an angle, as the
 * lots are drawn: x to the lower right, y to the lower left, heights up.
 * The map is drawn in square tiles, a level of tiles for each zoom (each
 * level twice as detailed as the one below), and kept (VillageMap.tsx).
 *
 * In a tile, everything is drawn back to front in bands across the map:
 * each band's ground first (lit by its slope, so hills stand out), then the
 * lots lying on it, then whatever stands in it (a building, a tree, a
 * landmark, a piece of a bridge, a lot of the village). So hills hide what's
 * behind them, and houses stand on the slopes. A lot is cut into strips, a
 * strip to a band, so it always lies under the buildings in front of it.
 *
 * The further out, the less detail: close up, every real lot and building
 * (from the city's parcel map and footprints, at their measured heights),
 * with windows and outlines nearest; in the middle distance, how built-up
 * each 20 m square is, as blocks of its buildings' average height; and from
 * far off, the colour of the ground from above, roofs, gardens and streets
 * mixed.
 */
import { HILL_SCALE, LANDMARKS, MAP_H, MAP_W, Z_PER_M, at, coverAt, districtAt, groundZ, realGround, type Cover, type Style } from "@/lib/adventure/sf";
import {
  COVER_COLOR,
  DATA_TILE,
  LOT_COLOR,
  ROOFS_FROM_AFAR,
  STREET_COLOR,
  VILLAGE_HOLE,
  builtAt,
  cityTilesIn,
  colourFromAbove,
  groundSettled,
  inRing,
  natureTrees,
  type CityBuilding,
  type CityLot,
  type CityTile,
  type Tree,
} from "./data";

type C = CanvasRenderingContext2D;

/** A tile is this many canvas pixels square. */
export const TILE = 512;
/** The levels: at level L a tile pixel is 2^-L screen units (zoom 1). */
export const MIN_LEVEL = -11;
export const MAX_LEVEL = 4;

export const WATER = "#3f86c4";

/** How high the ground (and anything on it) reaches, in height units: for what a tile has to look at behind it. */
const GROUND_TOP = 300 * Z_PER_M * HILL_SCALE;
const THINGS_TOP = GROUND_TOP + 340 * Z_PER_M;

// --- Where things go on screen (the lots' projection, zoom 1) -------------------------------------

export const sx = (x: number, y: number) => (x - y) * 16;
export const sy = (x: number, y: number, z: number) => (x + y) * 8 - z * 2;

/** The land's extent on screen at zoom 1 (the city, its bridges and islands), for showing all of it. */
export const LAND_BOX = (() => {
  const [x0, y0] = at(-122.515, 37.833);
  const [x1, y1] = at(-122.355, 37.706);
  return { x0: sx(x0, y1), x1: sx(x1, y0), y0: sy(x0, y0, 0) - 600, y1: sy(x1, y1, 0) };
})();
/** The whole map's extent on screen at zoom 1 (the middle of the view stays inside it). */
export const MAP_BOX = { x0: sx(0, MAP_H), x1: sx(MAP_W, 0), y0: 0, y1: sy(MAP_W, MAP_H, 0) };

// --- Colours ------------------------------------------------------------------------------------------

const rgbCache = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let v = rgbCache.get(hex);
  if (!v) {
    v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
    rgbCache.set(hex, v);
  }
  return v;
}
/** A colour lit by a factor (1: as it is). */
export function lit(hex: string, k: number): string {
  const [r, g, b] = rgb(hex);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

const GROUND: Record<Cover, string> = { ...COVER_COLOR, village: "#7fb35a" };

/** Each kind of neighbourhood's walls, mixed (for the blocks of the middle distance). */
const WALLS_FROM_AFAR: Record<Style, string> = {
  stucco: "#ebe0c8",
  victorian: "#d6bfb2",
  mansion: "#ddd2c0",
  midrise: "#b88f7a",
  chinatown: "#d29f78",
  towers: "#c9c4b8",
  industrial: "#8e8a84",
  modern: "#b9c4cc",
};

/**
 * How a slope is lit: 1 on the flat. The light comes from the west (the
 * upper left of the screen) and a little north, above: so hills look like
 * hills, and the buildings' faces to the lower right are in shade.
 */
function slopeLight(dzx: number, dzy: number): number {
  const len = Math.hypot(dzx, dzy, 1);
  const light = (0.6 * dzx + 0.2 * dzy + 0.75) / len;
  return Math.max(0.62, Math.min(1.25, 1 + (light - 0.75) * 1.0));
}

// --- Shapes ---------------------------------------------------------------------------------------------

function poly(c: C, pts: number[], fill: string) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
/** A four-cornered patch of ground (its corners' heights: north-west, north-east, south-east, south-west). */
function patch(c: C, x0: number, y0: number, x1: number, y1: number, z: readonly number[], fill: string) {
  poly(c, [sx(x0, y0), sy(x0, y0, z[0]), sx(x1, y0), sy(x1, y0, z[1]), sx(x1, y1), sy(x1, y1, z[2]), sx(x0, y1), sy(x0, y1, z[3])], fill);
}
/** A box: the two faces we see (facing +y, to the lower left, and +x, to the lower right) and its top. */
function box(c: C, x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, wall: string, roof: string, outline = 0) {
  poly(c, [sx(x0, y1), sy(x0, y1, z0), sx(x1, y1), sy(x1, y1, z0), sx(x1, y1), sy(x1, y1, z1), sx(x0, y1), sy(x0, y1, z1)], lit(wall, 1));
  poly(c, [sx(x1, y0), sy(x1, y0, z0), sx(x1, y1), sy(x1, y1, z0), sx(x1, y1), sy(x1, y1, z1), sx(x1, y0), sy(x1, y0, z1)], lit(wall, 0.8));
  poly(c, [sx(x0, y0), sy(x0, y0, z1), sx(x1, y0), sy(x1, y0, z1), sx(x1, y1), sy(x1, y1, z1), sx(x0, y1), sy(x0, y1, z1)], roof);
  if (outline) {
    c.strokeStyle = "rgba(30,24,20,0.4)";
    c.lineWidth = outline;
    c.beginPath();
    c.moveTo(sx(x0, y1), sy(x0, y1, z1));
    c.lineTo(sx(x1, y1), sy(x1, y1, z1));
    c.lineTo(sx(x1, y0), sy(x1, y0, z1));
    c.moveTo(sx(x1, y1), sy(x1, y1, z1));
    c.lineTo(sx(x1, y1), sy(x1, y1, z0));
    c.stroke();
  }
}
/** A standing cylinder (a tower). */
function cylinder(c: C, x: number, y: number, z0: number, z1: number, r: number, color: string, top = color) {
  const cx = sx(x, y);
  const rx = r * 16 * Math.SQRT2;
  const ry = r * 8 * Math.SQRT2;
  const yb = sy(x, y, z0);
  const yt = sy(x, y, z1);
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, lit(color, 1.08));
  g.addColorStop(0.5, lit(color, 0.95));
  g.addColorStop(1, lit(color, 0.72));
  c.beginPath();
  c.moveTo(cx - rx, yt);
  c.lineTo(cx - rx, yb);
  c.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
  c.lineTo(cx + rx, yt);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  c.beginPath();
  c.ellipse(cx, yt, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = top;
  c.fill();
}
function cone(c: C, x: number, y: number, z0: number, z1: number, r: number, color: string) {
  const cx = sx(x, y);
  const rx = r * 16 * Math.SQRT2;
  const ry = r * 8 * Math.SQRT2;
  const yb = sy(x, y, z0);
  c.beginPath();
  c.moveTo(cx, sy(x, y, z1));
  c.lineTo(cx - rx, yb);
  c.ellipse(cx, yb, rx, ry, 0, Math.PI, 0, true);
  c.closePath();
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, lit(color, 1.1));
  g.addColorStop(1, lit(color, 0.7));
  c.fillStyle = g;
  c.fill();
}
function dome(c: C, x: number, y: number, z: number, r: number, color: string) {
  const cx = sx(x, y);
  const R = r * 16 * Math.SQRT2;
  const cy = sy(x, y, z);
  const g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.5, R * 0.1, cx, cy, R * 1.1);
  g.addColorStop(0, lit(color, 1.25));
  g.addColorStop(1, lit(color, 0.7));
  c.beginPath();
  c.ellipse(cx, cy, R, R * 0.5, 0, 0, Math.PI);
  c.ellipse(cx, cy, R, R * 0.9, 0, Math.PI, 0);
  c.fillStyle = g;
  c.fill();
}
function seg(c: C, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: string, width: number) {
  c.beginPath();
  c.moveTo(sx(x0, y0), sy(x0, y0, z0));
  c.lineTo(sx(x1, y1), sy(x1, y1, z1));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// --- What a tile has in it ------------------------------------------------------------------------------

/**
 * How much to draw, nearer and nearer: the ground's colour from above (0–2);
 * blocks of each 20 m square's buildings and the parks' trees (3); every
 * real lot, building and tree (4); windows, outlines and tree trunks (5).
 */
export type Detail = 0 | 1 | 2 | 3 | 4 | 5;
export function detailFor(level: number): Detail {
  return level <= -10 ? 0 : level <= -8 ? 1 : level === -7 ? 2 : level === -6 ? 3 : level <= -3 ? 4 : 5;
}

/** How a thing is drawn: the canvas, how much detail, and the scale (canvas pixels a screen unit), for lines that stay visible. */
interface Pen {
  c: C;
  detail: Detail;
  s: number;
}

/** Something standing on the map, drawn in its turn: by how far forward its front corner is (x + y, metres). */
interface Thing {
  front: number;
  draw: (p: Pen) => void;
}

/** A strip of a lot lying on the ground: its corners (x, y, z) and which of its edges are the lot's own (not where it was cut). */
interface Flat {
  pts: number[];
  edges: boolean[];
  seams: boolean[];
  color: string;
}

/** Something of the caller's (a lot of the village) to draw in its turn, with its extent on screen (zoom 1). */
export interface Piece {
  front: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  draw: (c: C, level: number) => void;
}

function drawTree(p: Pen, t: Tree) {
  const { c, detail } = p;
  const x = sx(t.x, t.y);
  const base = sy(t.x, t.y, t.z);
  const top = sy(t.x, t.y, t.z + t.h * Z_PER_M);
  const rx = t.r * 19;
  const ry = t.r * 12;
  if (detail >= 5) {
    c.strokeStyle = "#5a3a22";
    c.lineWidth = Math.max(1.5, t.r * 3);
    c.beginPath();
    c.moveTo(x, base);
    c.lineTo(x, top + ry * 0.6);
    c.stroke();
  }
  if (t.kind === "pine" || t.kind === "cypress") {
    c.beginPath();
    c.moveTo(x, top - ry * 0.6);
    c.lineTo(x - rx * 0.75, top + ry * 1.7);
    c.lineTo(x + rx * 0.75, top + ry * 1.7);
    c.closePath();
    c.fillStyle = t.leaf;
    c.fill();
    return;
  }
  c.beginPath();
  c.ellipse(x, top + ry * 0.5, rx, t.kind === "palm" ? ry * 0.6 : ry, 0, 0, Math.PI * 2);
  c.fillStyle = t.leaf;
  c.fill();
  if (detail >= 5 && t.kind !== "palm") {
    c.beginPath();
    c.ellipse(x - rx * 0.3, top + ry * 0.2, rx * 0.5, ry * 0.45, 0, 0, Math.PI * 2);
    c.fillStyle = lit(t.leaf, 1.18);
    c.fill();
  }
}

/**
 * A slice of a real building (between x + y = lo and hi: see drawTile): its
 * outline raised to its measured height. The walls we can see (those facing
 * the lower left or lower right), back ones first, each lit by which way it
 * faces, then the roof; close up, windows (a row a storey) and an outline.
 * Cut into slices a band wide, buildings big and small stand in the right
 * order however their outlines interlock.
 */
function drawBuilding(p: Pen, b: CityBuilding, xs: number[], ys: number[], own: boolean[], seam: boolean[], cut: boolean[]) {
  const { c, detail, s } = p;
  const n = xs.length;
  const { z0, z1 } = b;
  const walls: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // The outward side of an edge from (x0, y0) to (x1, y1) is (dy, −dx): we see it if it faces +x + y (and it's the building's own wall, not where it was sliced).
    if (own[i] && ys[j] - ys[i] - (xs[j] - xs[i]) > 1e-6) walls.push(i);
  }
  walls.sort((a, q) => xs[a] + ys[a] + xs[(a + 1) % n] + ys[(a + 1) % n] - (xs[q] + ys[q] + xs[(q + 1) % n] + ys[(q + 1) % n]));
  for (const i of walls) {
    const j = (i + 1) % n;
    const dx = xs[j] - xs[i];
    const dy = ys[j] - ys[i];
    // Facing +y (lower left): full light; facing +x (lower right): shade.
    const k = 0.8 + 0.2 * (-dx / (Math.abs(dy) + Math.abs(dx) || 1));
    poly(c, [sx(xs[i], ys[i]), sy(xs[i], ys[i], z0), sx(xs[j], ys[j]), sy(xs[j], ys[j], z0), sx(xs[j], ys[j]), sy(xs[j], ys[j], z1), sx(xs[i], ys[i]), sy(xs[i], ys[i], z1)], lit(b.wall, k));
  }
  const roof: number[] = [];
  for (let i = 0; i < n; i++) roof.push(sx(xs[i], ys[i]), sy(xs[i], ys[i], z1));
  const top = b.kind === "glass" ? lit(b.roof, 1.12) : b.roof;
  poly(c, roof, top);
  seams(c, roof, seam, top, s);
  if (detail < 5) return;
  c.strokeStyle = "rgba(30,24,20,0.38)";
  c.lineWidth = Math.max(0.8, 0.9 / s);
  c.beginPath();
  for (const i of walls) {
    const j = (i + 1) % n;
    c.moveTo(sx(xs[i], ys[i]), sy(xs[i], ys[i], z1));
    c.lineTo(sx(xs[j], ys[j]), sy(xs[j], ys[j], z1));
    // The building's corners, not where it was sliced.
    if (!cut[j]) {
      c.moveTo(sx(xs[j], ys[j]), sy(xs[j], ys[j], z1));
      c.lineTo(sx(xs[j], ys[j]), sy(xs[j], ys[j], z0));
    }
  }
  c.stroke();
  if (b.kind === "warehouse") return;
  // Windows: rows of them on the walls we see, a row a storey (one path for them all).
  const storeys = Math.max(1, Math.min(b.storeys, 80));
  const h = (z1 - z0) / (storeys + 0.3);
  const gap = b.kind === "glass" ? 2.4 : 3;
  c.beginPath();
  for (const i of walls) {
    const j = (i + 1) % n;
    const ax = xs[i];
    const ay = ys[i];
    const bx = xs[j];
    const by = ys[j];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < gap * 0.8) continue;
    const w = Math.max(1, Math.round(len / gap));
    for (let st = 0; st < storeys; st++) {
      const za = z1 - (st + 1) * h + h * 0.3;
      const zb = za + h * 0.45;
      if (za < z0 + 4) continue;
      for (let k = 0; k < w; k++) {
        const t0 = (k + 0.25) / w;
        const t1 = (k + 0.75) / w;
        const p0x = ax + (bx - ax) * t0;
        const p0y = ay + (by - ay) * t0;
        const p1x = ax + (bx - ax) * t1;
        const p1y = ay + (by - ay) * t1;
        c.moveTo(sx(p0x, p0y), sy(p0x, p0y, za));
        c.lineTo(sx(p1x, p1y), sy(p1x, p1y, za));
        c.lineTo(sx(p1x, p1y), sy(p1x, p1y, zb));
        c.lineTo(sx(p0x, p0y), sy(p0x, p0y, zb));
        c.closePath();
      }
    }
  }
  c.fillStyle = b.kind === "glass" ? "rgba(225,238,248,0.5)" : "rgba(40,50,70,0.5)";
  c.fill();
}

/** A building cut into slices a band wide, each into `put(band, front, draw)`. */
function buildingSlices(b: CityBuilding, T: number, put: (band: number, front: number, draw: (p: Pen) => void) => void) {
  let lo = Infinity;
  for (let i = 0; i < b.pts.length; i += 2) lo = Math.min(lo, b.pts[i] + b.pts[i + 1]);
  for (let k = Math.floor(lo / T); k * T < b.front; k++) {
    const strip = cutStrip(b.pts, k * T, (k + 1) * T);
    if (!strip) continue;
    let front = -Infinity;
    for (let i = 0; i < strip.xs.length; i++) front = Math.max(front, strip.xs[i] + strip.ys[i]);
    put(k + 2, front, (p) => drawBuilding(p, b, strip.xs, strip.ys, strip.own, strip.seam, strip.cut));
  }
}

/**
 * A lot's outline cut into strips across the map (between x + y = lo and
 * hi), each strip a flat on the ground: its corners (with the ground's
 * height at each), and for each edge whether it's the lot's own.
 */
export function cutStrip(pts: Float64Array, lo: number, hi: number): { xs: number[]; ys: number[]; own: boolean[]; seam: boolean[]; cut: boolean[] } | null {
  // Sutherland–Hodgman against x + y ≥ lo, then x + y ≤ hi; each point remembers which cut line it's on (0: none).
  let xs: number[] = [];
  let ys: number[] = [];
  let on: number[] = [];
  for (let i = 0; i < pts.length; i += 2) {
    xs.push(pts[i]);
    ys.push(pts[i + 1]);
    on.push(0);
  }
  const clip = (keep: (v: number) => boolean, line: number, at: number) => {
    const nx: number[] = [];
    const ny: number[] = [];
    const no: number[] = [];
    const m = xs.length;
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      const a = xs[i] + ys[i];
      const b = xs[j] + ys[j];
      const ka = keep(a);
      const kb = keep(b);
      if (ka) {
        nx.push(xs[i]);
        ny.push(ys[i]);
        no.push(on[i]);
      }
      if (ka !== kb) {
        const t = (at - a) / (b - a);
        nx.push(xs[i] + (xs[j] - xs[i]) * t);
        ny.push(ys[i] + (ys[j] - ys[i]) * t);
        no.push(line);
      }
    }
    xs = nx;
    ys = ny;
    on = no;
  };
  clip((v) => v >= lo, 1, lo);
  if (xs.length < 3) return null;
  clip((v) => v <= hi, 2, hi);
  if (xs.length < 3) return null;
  const own = xs.map((_, i) => !(on[i] && on[i] === on[(i + 1) % xs.length]));
  // A cut through a shape that bends round (a courtyard, an L) leaves edges along the cut joining its pieces across the gap: those are no seam.
  const seam = own.map((o, i) => {
    if (o) return false;
    const j = (i + 1) % xs.length;
    return inRing(pts, (xs[i] + xs[j]) / 2, (ys[i] + ys[j]) / 2);
  });
  return { xs, ys, own, seam, cut: on.map((v) => v !== 0) };
}

/** Strips of a lot for each band of `T` metres it crosses, into `put(band, flat)`. */
function lotFlats(lot: CityLot, T: number, put: (band: number, f: Flat) => void) {
  const color = LOT_COLOR[lot.kind];
  for (const part of lot.parts) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < part.length; i += 2) {
      lo = Math.min(lo, part[i] + part[i + 1]);
      hi = Math.max(hi, part[i] + part[i + 1]);
    }
    for (let k = Math.floor(lo / T); k * T < hi; k++) {
      const strip = cutStrip(part, k * T, (k + 1) * T);
      if (!strip) continue;
      const pts: number[] = [];
      for (let i = 0; i < strip.xs.length; i++) pts.push(strip.xs[i], strip.ys[i], groundZ(strip.xs[i], strip.ys[i]) + 1);
      put(k + 2, { pts, edges: strip.own, seams: strip.seam, color });
    }
  }
}

/** Where a lot or a building was cut into strips, a line of its own colour over the cut, so the strips meet without a seam. */
function seams(c: C, scr: number[], seam: boolean[], color: string, s: number) {
  const m = scr.length / 2;
  let any = false;
  c.beginPath();
  for (let i = 0; i < m; i++) {
    if (!seam[i]) continue;
    const j = (i + 1) % m;
    c.moveTo(scr[i * 2], scr[i * 2 + 1]);
    c.lineTo(scr[j * 2], scr[j * 2 + 1]);
    any = true;
  }
  if (!any) return;
  c.strokeStyle = color;
  c.lineWidth = 1.2 / s;
  c.stroke();
}

function drawFlat(p: Pen, f: Flat) {
  const { c, detail, s } = p;
  const scr: number[] = [];
  for (let i = 0; i < f.pts.length; i += 3) scr.push(sx(f.pts[i], f.pts[i + 1]), sy(f.pts[i], f.pts[i + 1], f.pts[i + 2]));
  poly(c, scr, f.color);
  seams(c, scr, f.seams, f.color, s);
  if (detail < 5) return;
  // The lot's own edges, a thin line (not where it was cut into strips).
  c.strokeStyle = "rgba(60,55,45,0.35)";
  c.lineWidth = Math.max(0.6, 0.7 / s);
  c.beginPath();
  const m = scr.length / 2;
  for (let i = 0; i < m; i++) {
    if (!f.edges[i]) continue;
    const j = (i + 1) % m;
    c.moveTo(scr[i * 2], scr[i * 2 + 1]);
    c.lineTo(scr[j * 2], scr[j * 2 + 1]);
  }
  c.stroke();
}

/** A 20 m square's buildings as one block, its share of the square and their average height (the middle distance). */
function densityThing(i: number, j: number, share: number, height: number): Thing {
  const step = 20;
  const side = Math.max(7, step * Math.sqrt(share));
  const cx = (i + 0.5) * step;
  const cy = (j + 0.5) * step;
  const x0 = cx - side / 2;
  const y0 = cy - side / 2;
  const x1 = cx + side / 2;
  const y1 = cy + side / 2;
  const style = districtAt(cx, cy).style;
  const tall = height >= 40;
  const wall = tall ? (style === "towers" || style === "modern" ? "#aab8c4" : "#c8c0b0") : WALLS_FROM_AFAR[style];
  const roof = tall ? lit(wall, 1.1) : ROOFS_FROM_AFAR[style];
  return {
    front: x1 + y1,
    draw: ({ c }) => {
      const z = Math.min(groundZ(x0, y0), groundZ(x1, y0), groundZ(x0, y1), groundZ(x1, y1));
      const zt = Math.max(groundZ(x0, y0), groundZ(x1, y0), groundZ(x0, y1), groundZ(x1, y1)) + Math.max(3, height) * Z_PER_M;
      box(c, x0, y0, x1, y1, z - 2, zt, wall, roof);
    },
  };
}

// --- Landmarks ---------------------------------------------------------------------------------------

const ORANGE = "#c0412f";
const STEEL = "#8f979e";
const Zm = (m: number) => m * Z_PER_M;

/**
 * A suspension bridge, in pieces (each drawn in its turn, so the city in
 * front of it covers it and it covers the city behind): a deck between two
 * points, towers along it, and cables sagging from tower to tower.
 */
function bridge(from: [number, number], to: [number, number], deck: number, towers: number[], towerH: number, color: string, pieces: number): Thing[] {
  const [ax, ay] = from;
  const [bx, by] = to;
  const len = Math.hypot(bx - ax, by - ay);
  // Sideways, to the deck's two edges (and the two cables).
  const vx = (-(by - ay) / len) * 14;
  const vy = ((bx - ax) / len) * 14;
  const zDeck = Zm(deck);
  const zTop = Zm(towerH) - 30;
  const low = zDeck + Zm(5);
  const stops = [0, ...towers, 1];
  const cable = (t: number) => {
    for (let k = 0; k < stops.length - 1; k++) {
      const a = stops[k];
      const b = stops[k + 1];
      if (t < a || t > b) continue;
      const ha = k === 0 ? zDeck : zTop;
      const hb = k === stops.length - 2 ? zDeck : zTop;
      const f = (t - a) / (b - a);
      return ha + (hb - ha) * f - Math.max(0, Math.min(ha, hb) - low) * 4 * f * (1 - f);
    }
    return zDeck;
  };
  const along = (t: number, side: number): [number, number] => [ax + (bx - ax) * t + vx * side, ay + (by - ay) * t + vy * side];
  // The side further forward (more x + y) is drawn last.
  const near = vx + vy > 0 ? 1 : -1;
  const out: Thing[] = [];
  for (let k = 0; k < pieces; k++) {
    const t0 = k / pieces;
    const t1 = (k + 1) / pieces;
    const [n0x, n0y] = along(t0, near);
    const [n1x, n1y] = along(t1, near);
    const [f0x, f0y] = along(t0, -near);
    const [f1x, f1y] = along(t1, -near);
    out.push({
      front: Math.max(n0x + n0y, n1x + n1y, f0x + f0y, f1x + f1y),
      draw: ({ c, detail, s }) => {
        const w = Math.max(14, 1.1 / s);
        seg(c, f0x, f0y, cable(t0), f1x, f1y, cable(t1), color, w);
        poly(c, [sx(f0x, f0y), sy(f0x, f0y, zDeck), sx(f1x, f1y), sy(f1x, f1y, zDeck), sx(n1x, n1y), sy(n1x, n1y, zDeck), sx(n0x, n0y), sy(n0x, n0y, zDeck)], "#5a5c62");
        poly(c, [sx(n0x, n0y), sy(n0x, n0y, zDeck), sx(n1x, n1y), sy(n1x, n1y, zDeck), sx(n1x, n1y), sy(n1x, n1y, zDeck - Zm(6)), sx(n0x, n0y), sy(n0x, n0y, zDeck - Zm(6))], color);
        for (const tw of towers)
          if (tw >= t0 && tw < t1) {
            const tx = ax + (bx - ax) * tw;
            const ty = ay + (by - ay) * tw;
            for (const side of [-near, near]) box(c, tx + vx * side - 5, ty + vy * side - 5, tx + vx * side + 5, ty + vy * side + 5, 0, Zm(towerH), color, lit(color, 1.1));
            for (const f of [0.5, 0.72, 0.97]) seg(c, tx - vx, ty - vy, Zm(towerH) * f, tx + vx, ty + vy, Zm(towerH) * f, color, Math.max(36, 1.2 / s));
          }
        seg(c, n0x, n0y, cable(t0), n1x, n1y, cable(t1), color, w);
        if (detail >= 4)
          for (let q = 0; q < 5; q++) {
            const t = t0 + ((t1 - t0) * (q + 0.5)) / 5;
            const [qx, qy] = along(t, near);
            seg(c, qx, qy, zDeck, qx, qy, cable(t), color, Math.max(3, 0.6 / s));
          }
      },
    });
  }
  return out;
}

function landmarkThings(): Thing[] {
  const out: Thing[] = [];
  const one = (front: number, draw: (p: Pen) => void) => out.push({ front, draw });
  for (const l of LANDMARKS) {
    const { x, y } = l;
    const z = groundZ(x, y);
    switch (l.id) {
      case "goldenGate":
        out.push(...bridge(at(-122.4795, 37.8322), at(-122.4775, 37.8093), 67, [0.28, 0.93], 227, ORANGE, 30));
        break;
      case "bayBridge":
        out.push(...bridge(at(-122.3888, 37.7884), at(-122.3672, 37.8088), 58, [0.2, 0.43, 0.67, 0.88], 160, STEEL, 26));
        break;
      case "alcatraz":
        one(x + y + 60, ({ c }) => {
          box(c, x - 55, y - 22, x + 55, y + 12, z, z + Zm(13), "#e6dfcc", "#c8c0b0", 2);
          box(c, x + 62, y - 22, x + 74, y - 10, z, z + Zm(20), "#c8c0b0", "#a8a090");
          cylinder(c, x - 66, y - 28, z, z + Zm(26), 3.2, "#f4f4f4");
        });
        break;
      case "transamerica":
        one(x + y + 28, ({ c, s }) => {
          const h = Zm(260);
          // Four sloping faces to a point (we see two), and the spire.
          poly(c, [sx(x - 26, y + 26), sy(x - 26, y + 26, z), sx(x + 26, y + 26), sy(x + 26, y + 26, z), sx(x, y), sy(x, y, z + h * 0.83)], "#efe9dc");
          poly(c, [sx(x + 26, y - 26), sy(x + 26, y - 26, z), sx(x + 26, y + 26), sy(x + 26, y + 26, z), sx(x, y), sy(x, y, z + h * 0.83)], "#c9c2b2");
          seg(c, x, y, z + h * 0.83, x, y, z + h, "#efe9dc", Math.max(10, 1 / s));
        });
        break;
      case "salesforce":
        one(x + y + 28, ({ c }) => {
          const h = Zm(326);
          box(c, x - 26, y - 26, x + 26, y + 26, z, z + h * 0.93, "#b8c8d4", "#d8e0e8");
          box(c, x - 18, y - 18, x + 18, y + 18, z + h * 0.93, z + h, "#c8d4dc", "#e8eef2");
        });
        break;
      case "coit":
        one(x + y + 8, ({ c }) => cylinder(c, x, y, z - 10, z + Zm(64), 5.5, "#efe9dc", "#ddd5c4"));
        break;
      case "sutroTower":
        one(x + y + 40, ({ c, s }) => {
          const h = Zm(298);
          const legs: [number, number][] = [
            [-26, -10],
            [20, -20],
            [2, 26],
          ];
          for (const [dx, dy] of legs)
            for (let k = 0; k < 6; k++) {
              const f0 = 1 - (k / 6) * 0.65;
              const f1 = 1 - ((k + 1) / 6) * 0.65;
              seg(c, x + dx * f0, y + dy * f0, z + (h * k) / 6, x + dx * f1, y + dy * f1, z + (h * (k + 1)) / 6, k % 2 ? "#f4f4f4" : "#d8402e", Math.max(22, 1.2 / s));
            }
          for (const f of [0.55, 0.78, 0.97]) box(c, x - 18, y - 14, x + 18, y + 14, z + h * f, z + h * f + Zm(4), "#d8402e", "#e05a48");
          // The masts on top, one on each leg.
          for (const [dx, dy] of legs) seg(c, x + dx * 0.35, y + dy * 0.35, z + h, x + dx * 0.35, y + dy * 0.35, z + h + Zm(30), "#f4f4f4", Math.max(8, 0.8 / s));
        });
        break;
      case "ferryBuilding":
        one(x + y + 110, ({ c }) => {
          box(c, x - 20, y - 100, x + 15, y + 100, z, z + Zm(16), "#e8dcc4", "#a8b0a4", 2);
          box(c, x - 10, y - 10, x + 10, y + 10, z, z + Zm(62), "#efe4cc", "#c8b8a0", 2);
          box(c, x - 7, y - 7, x + 7, y + 7, z + Zm(62), z + Zm(70), "#efe4cc", "#c8b8a0", 1);
          cone(c, x, y, z + Zm(70), z + Zm(76), 6, "#8a9a8a");
        });
        break;
      case "cityHall":
        one(x + y + 80, ({ c, s }) => {
          box(c, x - 75, y - 55, x + 75, y + 55, z, z + Zm(24), "#e8e2d4", "#c8c0b0", 2);
          cylinder(c, x, y, z + Zm(24), z + Zm(52), 18, "#e8e2d4");
          dome(c, x, y, z + Zm(52), 18, "#d8b04a");
          seg(c, x, y, z + Zm(68), x, y, z + Zm(94), "#d8b04a", Math.max(18, 1 / s));
        });
        break;
      case "windmill":
        one(x + y + 12, ({ c, s }) => {
          cylinder(c, x, y, z, z + Zm(18), 5, "#a87a5a");
          cone(c, x, y, z + Zm(18), z + Zm(24), 6, "#5a3e30");
          const hx = x + 6;
          const hy = y + 6;
          const hz = z + Zm(20);
          for (const [a, b] of [
            [1, 1],
            [-1, -1],
            [1, -1],
            [-1, 1],
          ])
            seg(c, hx, hy, hz, hx + a * 8, hy - a * 8, hz + b * Zm(9), "#f0ead8", Math.max(18, 1 / s));
        });
        break;
      case "conservatory":
        one(x + y + 50, ({ c }) => {
          box(c, x - 45, y - 10, x + 45, y + 10, z, z + Zm(10), "#f4f4f0", "#e8f0f4", 2);
          cylinder(c, x, y, z + Zm(10), z + Zm(15), 9, "#f4f4f0");
          dome(c, x, y, z + Zm(15), 9, "#e8f0f4");
        });
        break;
      case "palaceFineArts":
        one(x + y + 60, ({ c }) => {
          // The lagoon, the colonnade round it and the rotunda.
          patch(c, x - 70, y + 25, x + 40, y + 90, [z + 1, z + 1, z + 1, z + 1], "#5a9ad0");
          for (let k = -4; k <= 4; k++) cylinder(c, x + 45 + k * 3, y - 10 + k * 11, z, z + Zm(14), 2, "#d8b898");
          cylinder(c, x, y, z, z + Zm(22), 22, "#d8b898");
          dome(c, x, y, z + Zm(22), 22, "#c89870");
        });
        break;
      case "missionDolores":
        one(x + y + 30, ({ c }) => {
          box(c, x - 10, y - 25, x + 10, y + 25, z, z + Zm(10), "#f4ecdc", "#c0503a", 2);
          box(c, x + 14, y - 20, x + 34, y + 20, z, z + Zm(16), "#e8dcc4", "#b0402e", 2);
          box(c, x + 28, y + 12, x + 36, y + 20, z, z + Zm(32), "#e8dcc4", "#b0402e");
        });
        break;
      case "oraclePark":
        one(x + y + 125, ({ c }) => {
          patch(c, x - 110, y - 110, x + 110, y + 110, [z, z, z, z], "#5aa84a");
          patch(c, x - 30, y - 30, x + 40, y + 40, [z + 1, z + 1, z + 1, z + 1], "#c8a070");
          box(c, x - 120, y - 120, x - 90, y + 120, z, z + Zm(24), "#8a8a90", "#4a7a9a");
          box(c, x - 120, y - 120, x + 120, y - 90, z, z + Zm(24), "#8a8a90", "#4a7a9a");
        });
        break;
      case "cliffHouse":
        one(x + y + 25, ({ c }) => box(c, x - 20, y - 15, x + 20, y + 15, z, z + Zm(9), "#e8e2d4", "#5a6a7a", 2));
        break;
      case "fortPoint": {
        const zf = Math.max(z, Zm(3));
        one(x + y + 40, ({ c }) => box(c, x - 35, y - 25, x + 35, y + 25, zf, zf + Zm(15), "#a8584a", "#8a4a3a", 2));
        break;
      }
      case "graceCathedral":
        one(x + y + 50, ({ c }) => {
          box(c, x - 20, y - 45, x + 20, y + 45, z, z + Zm(30), "#d8d0c0", "#8a8a90", 2);
          for (const dx of [-12, 12]) box(c, x + dx - 6, y + 38, x + dx + 6, y + 50, z, z + Zm(52), "#d8d0c0", "#b8b0a0");
        });
        break;
      default:
        break;
    }
  }
  return out;
}

let LANDMARK_LIST: Thing[] | null = null;
const landmarks = () => (LANDMARK_LIST ??= landmarkThings());

// --- A tile -----------------------------------------------------------------------------------------------

/** A tile's extent on screen at zoom 1. */
export function tileBounds(level: number, tx: number, ty: number) {
  const span = TILE / 2 ** level;
  return { x0: tx * span, y0: ty * span, x1: (tx + 1) * span, y1: (ty + 1) * span };
}

/** The map a tile can show: u = x − y across the screen and v = x + y down it (metres); a hill or a tower further forward reaches up into it. */
function reach(level: number, tx: number, ty: number) {
  const b = tileBounds(level, tx, ty);
  return { b, u0: b.x0 / 16, u1: b.x1 / 16, v0: b.y0 / 8, vGround: (b.y1 + GROUND_TOP * 2) / 8, vThings: (b.y1 + THINGS_TOP * 2) / 8 };
}

/** How high anything in a data square reaches (height units): its highest ground plus its tallest buildings, from the ground's 20 m squares. */
const squareTops = new Map<string, number>();
function squareTop(dx: number, dy: number): number {
  const key = `${dx}_${dy}`;
  let top = squareTops.get(key);
  if (top !== undefined) return top;
  const g = realGround();
  if (!g) return THINGS_TOP;
  top = 0;
  const per = DATA_TILE / g.bstep;
  for (let j = dy * per; j < (dy + 1) * per; j += 1)
    for (let i = dx * per; i < (dx + 1) * per; i += 1) {
      const { height } = builtAt(i, j);
      const x = (i + 0.5) * g.bstep;
      const y = (j + 0.5) * g.bstep;
      // (A tall building's highest point can be well above its average: half again, to be safe.)
      top = Math.max(top, groundZ(x, y) + height * 1.6 * Z_PER_M);
    }
  squareTops.set(key, top);
  return top;
}

/** The data squares whose lots, buildings or trees could show in a tile. */
function squaresFor(level: number, tx: number, ty: number): [number, number][] {
  const { b, u0, u1, v0, vThings } = reach(level, tx, ty);
  // A lot or building can reach this far out of its square (it's in the square its middle is in).
  const M = 160;
  const out: [number, number][] = [];
  const x0 = Math.max(0, Math.floor(((u0 + v0) / 2 - M) / DATA_TILE));
  const x1 = Math.min(MAP_W / DATA_TILE - 1, Math.floor(((u1 + vThings) / 2 + M) / DATA_TILE));
  const y0 = Math.max(0, Math.floor(((v0 - u1) / 2 - M) / DATA_TILE));
  const y1 = Math.min(MAP_H / DATA_TILE - 1, Math.floor(((vThings - u0) / 2 + M) / DATA_TILE));
  for (let dy = y0; dy <= y1; dy++)
    for (let dx = x0; dx <= x1; dx++) {
      const X0 = dx * DATA_TILE - M;
      const Y0 = dy * DATA_TILE - M;
      const X1 = (dx + 1) * DATA_TILE + M;
      const Y1 = (dy + 1) * DATA_TILE + M;
      if (X1 - Y0 < u0 || X0 - Y1 > u1 || X1 + Y1 < v0) continue;
      // Further forward: only if something there is tall enough to reach up into the tile.
      if ((X0 + Y0) * 8 - 2 * squareTop(dx, dy) > b.y1) continue;
      out.push([dx, dy]);
    }
  return out;
}

/** The data squares a tile needs, if they're all loaded (they all start loading), or null. */
function squaresLoaded(level: number, tx: number, ty: number): CityTile[] | null {
  const out: CityTile[] = [];
  let ready = true;
  for (const [dx, dy] of squaresFor(level, tx, ty)) {
    const t = cityTilesIn(dx * DATA_TILE + 1, dy * DATA_TILE + 1, dx * DATA_TILE + 2, dy * DATA_TILE + 2);
    if (!t) ready = false;
    else out.push(...t);
  }
  return ready ? out : null;
}

/** Whether a tile can be drawn now: the ground has loaded, and (close up) the lots and buildings it shows. */
export function tileReady(level: number, tx: number, ty: number): boolean {
  if (!groundSettled()) return false;
  return detailFor(level) < 4 || squaresLoaded(level, tx, ty) !== null;
}

/**
 * Draw one tile of the map (TILE × TILE canvas pixels) at a level, a little
 * at a time: each step returns, and the caller carries on when it has time
 * (the tile isn't shown until it's done). The caller waits for tileReady
 * first; anything not loaded yet is left out.
 */
export function* drawTile(c: C, level: number, tx: number, ty: number, pieces: readonly Piece[]): Generator<void, void, void> {
  const s = 2 ** level;
  const { b, u0, u1, v0, vGround, vThings } = reach(level, tx, ty);
  const detail = detailFor(level);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = WATER;
  c.fillRect(0, 0, TILE, TILE);
  c.setTransform(s, 0, 0, s, -b.x0 * s, -b.y0 * s);
  c.lineJoin = "round";
  c.lineCap = "round";
  const pen: Pen = { c, detail, s };
  // Each step stops after a few milliseconds' work.
  let t0 = performance.now();
  const tired = () => performance.now() - t0 > 3;
  // Ground cells about eight pixels across (smaller close up, where the lots' strips are as wide).
  const T = Math.max(detail >= 5 ? 8 : 16, Math.min(512, 2 ** Math.round(Math.log2((detail <= 2 ? 0.12 : 0.25) / s))));
  const bands = new Map<number, { cells: number[]; flats: Flat[]; things: Thing[] }>();
  const band = (k: number) => {
    let e = bands.get(k);
    if (!e) {
      e = { cells: [], flats: [], things: [] };
      bands.set(k, e);
    }
    return e;
  };
  // Ground heights at the cells' corners, worked out once each.
  const corner = new Map<number, number>();
  const zc = (a: number, bb: number) => {
    const k = (a + 4) * 65536 + (bb + 4);
    let v = corner.get(k);
    if (v === undefined) {
      v = groundZ(a * T, bb * T);
      corner.set(k, v);
    }
    return v;
  };
  const [hx0, hy0, hx1, hy1] = VILLAGE_HOLE;
  const amin = Math.max(0, Math.floor((u0 + v0) / 2 / T) - 1);
  const amax = Math.min(Math.ceil(MAP_W / T) - 1, Math.ceil((u1 + vGround) / 2 / T) + 1);
  for (let a = amin; a <= amax; a++) {
    const bmin = Math.max(0, Math.floor((a * T - u1) / T) - 1, Math.floor((v0 - (a + 1) * T) / T) - 1);
    const bmax = Math.min(Math.ceil(MAP_H / T) - 1, Math.ceil(((a + 1) * T - u0) / T) + 1, Math.ceil((vGround - a * T) / T) + 1);
    for (let bb = bmin; bb <= bmax; bb++) {
      const x0 = a * T;
      const y0 = bb * T;
      if (sx(x0 + T, y0) < b.x0 || sx(x0, y0 + T) > b.x1) continue;
      const z00 = zc(a, bb);
      const z10 = zc(a + 1, bb);
      const z11 = zc(a + 1, bb + 1);
      const z01 = zc(a, bb + 1);
      if (sy(x0, y0, Math.max(z00, z10, z11, z01)) > b.y1 || sy(x0 + T, y0 + T, Math.min(z00, z10, z11, z01)) < b.y0) continue;
      // Ground round the village is drawn first, so the village's lots go over it.
      const byVillage = x0 + T > hx0 && x0 < hx1 && y0 + T > hy0 && y0 < hy1;
      band(byVillage ? -1e9 : a + bb + 2).cells.push(a, bb);
    }
    if (tired()) {
      yield;
      t0 = performance.now();
    }
  }
  const place = (t: Thing) => band(Math.ceil(t.front / T) + 1).things.push(t);
  const inView = (x0: number, y0: number, x1: number, y1: number, top: number) => !(sx(x1, y0) < b.x0 || sx(x0, y1) > b.x1 || sy(x0, y0, top) > b.y1 || sy(x1, y1, -50) < b.y0);
  if (detail === 3) {
    // The middle distance: each 20 m square's buildings as a block.
    const g = realGround();
    if (g) {
      const step = g.bstep;
      const i0 = Math.max(0, Math.floor((u0 + v0) / 2 / step) - 1);
      const i1 = Math.min(g.bn - 1, Math.ceil((u1 + vThings) / 2 / step) + 1);
      for (let i = i0; i <= i1; i++) {
        const j0 = Math.max(0, Math.floor((i * step - u1) / step) - 1, Math.floor((v0 - (i + 1) * step) / step) - 1);
        const j1 = Math.min(g.bn - 1, Math.ceil(((i + 1) * step - u0) / step) + 1, Math.ceil((vThings - i * step) / step) + 1);
        for (let j = j0; j <= j1; j++) {
          const { share, height } = builtAt(i, j);
          if (share < 0.12) continue;
          const x0 = i * step;
          const y0 = j * step;
          if (x0 + step > hx0 && x0 < hx1 && y0 + step > hy0 && y0 < hy1) continue;
          if (!inView(x0, y0, x0 + step, y0 + step, groundZ(x0, y0) + Math.max(3, height) * Z_PER_M)) continue;
          place(densityThing(i, j, share, height));
        }
        if (tired()) {
          yield;
          t0 = performance.now();
        }
      }
    }
  }
  if (detail >= 3) {
    // The parks' and woods' trees, by 100 m squares.
    const i0 = Math.max(0, Math.floor((u0 + v0) / 2 / 100) - 1);
    const i1 = Math.min(MAP_W / 100 - 1, Math.ceil((u1 + vGround) / 2 / 100) + 1);
    for (let i = i0; i <= i1; i++) {
      const j0 = Math.max(0, Math.floor((i * 100 - u1) / 100) - 1, Math.floor((v0 - (i + 1) * 100) / 100) - 1);
      const j1 = Math.min(MAP_H / 100 - 1, Math.ceil(((i + 1) * 100 - u0) / 100) + 1, Math.ceil((vGround - i * 100) / 100) + 1);
      for (let j = j0; j <= j1; j++) {
        const list = natureTrees(i, j);
        if (!list.length || !inView(i * 100, j * 100, (i + 1) * 100, (j + 1) * 100, groundZ(i * 100, j * 100) + 300)) continue;
        for (const t of list) place({ front: t.x + t.y, draw: (p) => drawTree(p, t) });
      }
      if (tired()) {
        yield;
        t0 = performance.now();
      }
    }
  }
  if (detail >= 4) {
    // Close up: every real lot, building and street tree.
    for (const sq of squaresLoaded(level, tx, ty) ?? []) {
      for (const lot of sq.lots) {
        if (lot.hidden || lot.kind === "o" || !inView(lot.x0, lot.y0, lot.x1, lot.y1, groundZ(lot.x0, lot.y0) + 50)) continue;
        lotFlats(lot, T, (k, f) => band(k).flats.push(f));
      }
      for (const bd of sq.buildings) {
        if (bd.hidden || !inView(bd.x0, bd.y0, bd.x1, bd.y1, bd.z1)) continue;
        buildingSlices(bd, T, (k, front, draw) => band(k).things.push({ front, draw }));
      }
      for (const t of sq.trees) {
        if (!inView(t.x - t.r, t.y - t.r, t.x + t.r, t.y + t.r, t.z + (t.h + t.r) * Z_PER_M)) continue;
        place({ front: t.x + t.y, draw: (p) => drawTree(p, t) });
      }
      if (tired()) {
        yield;
        t0 = performance.now();
      }
    }
  }
  for (const t of landmarks()) place(t);
  for (const p of pieces) {
    if (p.x1 < b.x0 || p.x0 > b.x1 || p.y1 < b.y0 || p.y0 > b.y1) continue;
    place({ front: p.front, draw: ({ c: cc }) => p.draw(cc, level) });
  }
  const keys = [...bands.keys()].sort((p, q) => p - q);
  for (const k of keys) {
    const e = bands.get(k)!;
    for (let n = 0; n < e.cells.length; n += 2) drawCell(pen, e.cells[n], e.cells[n + 1], T, zc);
    for (const f of e.flats) drawFlat(pen, f);
    e.things.sort((p, q) => p.front - q.front);
    for (const t of e.things) {
      t.draw(pen);
      if (tired()) {
        yield;
        t0 = performance.now();
      }
    }
    if (tired()) {
      yield;
      t0 = performance.now();
    }
  }
}

/** One cell of ground: coloured by what covers it (from afar, by how it looks from above), lit by its slope. */
function drawCell(p: Pen, a: number, bb: number, T: number, zc: (a: number, b: number) => number) {
  const { c, detail, s } = p;
  const x0 = a * T;
  const y0 = bb * T;
  const cover = coverAt(x0 + T / 2, y0 + T / 2);
  if (cover === "water") return;
  const z00 = zc(a, bb);
  const z10 = zc(a + 1, bb);
  const z11 = zc(a + 1, bb + 1);
  const z01 = zc(a, bb + 1);
  const k = 1 / Z_PER_M / T;
  const shade = slopeLight(((z10 - z00 + z11 - z01) / 2) * k, ((z01 - z00 + z11 - z10) / 2) * k);
  // From afar, the ground as it looks from above (roofs, gardens and streets mixed); in the middle distance the same under the blocks; close up, the streets between the lots.
  const color =
    cover === "village" ? GROUND.village : detail <= 2 ? (colourFromAbove(x0 + T / 2, y0 + T / 2, T, true) ?? GROUND[cover]) : cover === "city" ? (detail === 3 ? (colourFromAbove(x0 + T / 2, y0 + T / 2, T, false) ?? STREET_COLOR) : STREET_COLOR) : GROUND[cover];
  const n = ((a * 92821) ^ (bb * 68917)) & 7;
  // A little over each edge (half a pixel), so the cells meet without seams.
  const e = 0.5 / s;
  poly(c, [sx(x0, y0), sy(x0, y0, z00) - e, sx(x0 + T, y0) + e, sy(x0 + T, y0, z10), sx(x0 + T, y0 + T), sy(x0 + T, y0 + T, z11) + e, sx(x0, y0 + T) - e, sy(x0, y0 + T, z01)], lit(color, shade * (0.975 + n * 0.007)));
}

/** The point of the ground (metres) under a point on screen (zoom 1): the frontmost ground that shows there. */
export function groundUnder(screenX: number, screenY: number): { x: number; y: number } {
  const u = screenX / 16;
  const point = (v: number) => {
    const x = (u + v) / 2;
    const y = (v - u) / 2;
    const z = x >= 0 && y >= 0 && x <= MAP_W && y <= MAP_H ? groundZ(x, y) : 0;
    return { x, y, above: sy(x, y, z) <= screenY };
  };
  // From the front (as far forward as any hill could show here) back, until the ground comes up to the point.
  const step = 2;
  for (let v = (screenY + GROUND_TOP * 2) / 8; v >= screenY / 8 - step; v -= step) {
    if (!point(v).above) continue;
    let lo = v;
    let hi = v + step;
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) / 2;
      if (point(mid).above) lo = mid;
      else hi = mid;
    }
    const p = point(lo);
    return { x: p.x, y: p.y };
  }
  const p = point(screenY / 8);
  return { x: p.x, y: p.y };
}

/** Whether a point on screen (zoom 1) is on a building's walls or roof as drawn. */
export function onBuilding(b: CityBuilding, screenX: number, screenY: number): boolean {
  const pts = b.pts;
  const n = pts.length;
  const roof: number[] = [];
  for (let i = 0; i < n; i += 2) roof.push(sx(pts[i], pts[i + 1]), sy(pts[i], pts[i + 1], b.z1));
  const inPoly = (q: number[]) => {
    let hit = false;
    for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) {
      const xi = q[i];
      const yi = q[i + 1];
      const xj = q[j];
      const yj = q[j + 1];
      if (yi > screenY !== yj > screenY && screenX < ((xj - xi) * (screenY - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
  };
  if (inPoly(roof)) return true;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    if (!(pts[j + 1] - pts[i + 1] - (pts[j] - pts[i]) > 1e-6)) continue;
    if (inPoly([sx(pts[i], pts[i + 1]), sy(pts[i], pts[i + 1], b.z0), sx(pts[j], pts[j + 1]), sy(pts[j], pts[j + 1], b.z0), sx(pts[j], pts[j + 1]), sy(pts[j], pts[j + 1], b.z1), sx(pts[i], pts[i + 1]), sy(pts[i], pts[i + 1], b.z1)])) return true;
  }
  return false;
}


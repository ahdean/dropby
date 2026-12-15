/**
 * Drawing San Francisco (lib/adventure/sf.ts, gen.ts) at an angle, as the
 * lots are drawn: x to the lower right, y to the lower left, heights up.
 * The map is drawn in square tiles, a level of tiles for each zoom (each
 * level twice as detailed as the one below), and kept (VillageMap.tsx).
 *
 * In a tile, everything is drawn back to front in bands across the map:
 * each band's ground first (lit by its slope, so hills stand out), then
 * whatever stands in it (a block of houses, a park's trees, a landmark, a
 * piece of a bridge, a lot of the village). So hills hide what's behind
 * them, and houses stand on the slopes. The further out, the less detail:
 * houses with windows and pitched roofs close up, plain boxes further off,
 * whole blocks as one box further still, and from far away just the colour
 * of the ground.
 */
import { BLOCK_X, BLOCK_Y, HILL_SCALE, LANDMARKS, MAP_H, MAP_W, STREET, Z_PER_M, at, coverAt, districtAt, groundZ, type Cover } from "@/lib/adventure/sf";
import { BLOCKS_X, BLOCKS_Y, FAR_COLOR, VILLAGE_HOLE, blockAt, type Block, type Building, type Tree } from "./gen";

type C = CanvasRenderingContext2D;

/** A tile is this many canvas pixels square. */
export const TILE = 512;
/** The levels: at level L a tile pixel is 2^-L screen units (zoom 1). */
export const MIN_LEVEL = -11;
export const MAX_LEVEL = 2;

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

const GROUND: Record<Cover, string> = {
  water: WATER,
  city: "#9b9893",
  park: "#7cb158",
  forest: "#4f8a3c",
  grass: "#a9b062",
  golf: "#86c063",
  beach: "#e6d7a4",
  dunes: "#ddcb92",
  village: "#7fb35a",
};
/** Far off, a neighbourhood is the colour of its roofs, walls and gardens, and its streets. */
const farColor = (x: number, y: number) => FAR_COLOR[districtAt(x, y).style];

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
 * How much to draw, nearer and nearer: the ground's colours (0); the street
 * grid, its blocks flat (1); each block as one box (2); each row of houses
 * as one, the gardens between and the parks' trees (3); each building (4);
 * windows, pitched roofs, outlines and tree trunks (5).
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

function drawBuilding(p: Pen, b: Building) {
  const { c, detail } = p;
  const { x0, y0, x1, y1, z0, z1 } = b;
  if (b.kind === "gable" && detail >= 5) {
    // Walls, then a pitched roof with its ridge front to back and its gable facing the street.
    const ridge = z1 + (x1 - x0) * 0.45 * Z_PER_M;
    const xm = (x0 + x1) / 2;
    poly(c, [sx(x0, y1), sy(x0, y1, z0), sx(x1, y1), sy(x1, y1, z0), sx(x1, y1), sy(x1, y1, z1), sx(xm, y1), sy(xm, y1, ridge), sx(x0, y1), sy(x0, y1, z1)], lit(b.wall, 1));
    poly(c, [sx(x1, y0), sy(x1, y0, z0), sx(x1, y1), sy(x1, y1, z0), sx(x1, y1), sy(x1, y1, z1), sx(x1, y0), sy(x1, y0, z1)], lit(b.wall, 0.8));
    poly(c, [sx(x0, y0), sy(x0, y0, z1), sx(xm, y0), sy(xm, y0, ridge), sx(xm, y1), sy(xm, y1, ridge), sx(x0, y1), sy(x0, y1, z1)], lit(b.roof, 1.12));
    poly(c, [sx(xm, y0), sy(xm, y0, ridge), sx(x1, y0), sy(x1, y0, z1), sx(x1, y1), sy(x1, y1, z1), sx(xm, y1), sy(xm, y1, ridge)], lit(b.roof, 0.85));
  } else box(c, x0, y0, x1, y1, z0, z1, b.wall, b.kind === "glass" ? lit(b.roof, 1.12) : b.roof, detail >= 5 ? 1.2 : 0);
  if (detail < 5 || b.kind === "warehouse") return;
  // Windows: rows of them on the two faces we see, a row a storey (one path for them all).
  const storeys = Math.max(1, Math.min(b.storeys, 60));
  const h = (z1 - z0) / (storeys + 0.3);
  c.beginPath();
  const face = (ax: number, ay: number, bx: number, by: number) => {
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.floor(len / (b.kind === "glass" ? 2.4 : 3)));
    for (let s = 0; s < storeys; s++) {
      const za = z1 - (s + 1) * h + h * 0.3;
      const zb = za + h * 0.45;
      if (za < z0 + 4) continue;
      for (let k = 0; k < n; k++) {
        const t0 = (k + 0.25) / n;
        const t1 = (k + 0.75) / n;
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
  };
  face(x0, y1, x1, y1);
  face(x1, y1, x1, y0);
  c.fillStyle = b.kind === "glass" ? "rgba(225,238,248,0.5)" : "rgba(40,50,70,0.5)";
  c.fill();
}

/** A patch of ground lit by its slope. */
function litPatch(c: C, x0: number, y0: number, x1: number, y1: number, color: string) {
  const z = [groundZ(x0, y0), groundZ(x1, y0), groundZ(x1, y1), groundZ(x0, y1)];
  const k = 1 / Z_PER_M;
  const dzx = ((z[1] - z[0] + z[2] - z[3]) / 2 / (x1 - x0)) * k;
  const dzy = ((z[3] - z[0] + z[2] - z[1]) / 2 / (y1 - y0)) * k;
  patch(c, x0, y0, x1, y1, z, lit(color, slopeLight(dzx, dzy)));
}

function blockThing(b: Block): Thing {
  return {
    front: b.x1 + b.y1,
    draw: (p) => {
      const { c, detail } = p;
      if (detail <= 1) return;
      if (b.cover !== "city") {
        if (detail >= 3) for (const t of b.trees) drawTree(p, t);
        return;
      }
      if (detail === 2) {
        // Far off: the block as one box, as high as its buildings on average (or its runs of buildings, where it's cut short).
        if (!b.buildings.length) return;
        const whole = b.pave.length === 1 && b.masses.length <= 4 ? b.pave[0] : null;
        if (whole) {
          const zb = Math.min(...b.corners);
          box(c, whole[0] + 2, whole[1] + 2, whole[2] - 2, whole[3] - 2, zb, Math.max(...b.corners) + Zm(b.look.height), b.look.wall, b.look.roof);
        } else for (const m of b.masses) box(c, m.x0, m.y0, m.x1, m.y1, m.z0, m.z1, m.wall, m.roof);
        return;
      }
      if (detail === 3) {
        // Further off: each row of houses as one mass, the back gardens between.
        for (const r of b.gardens) litPatch(c, r[0], r[1], r[2], r[3], "#8ab868");
        for (const m of b.masses) box(c, m.x0, m.y0, m.x1, m.y1, m.z0, m.z1, m.wall, m.roof);
        for (const t of b.trees) drawTree(p, t);
        return;
      }
      for (const r of b.pave) litPatch(c, r[0], r[1], r[2], r[3], b.paving ?? "#c9c3b6");
      for (const r of b.gardens) litPatch(c, r[0], r[1], r[2], r[3], "#8ab868");
      // The north row (further back) first, then the trees between the rows, then the south row.
      const mid = (b.y0 + b.y1) / 2;
      for (const bd of b.buildings) if (bd.y1 <= mid + 0.5) drawBuilding(p, bd);
      for (const t of b.trees) drawTree(p, t);
      for (const bd of b.buildings) if (bd.y1 > mid + 0.5) drawBuilding(p, bd);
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
  // The piers along the Embarcadero, out into the Bay: decks on piles, sheds on top.
  const PIERS: [number, number, "n" | "e"][] = [
    [-122.4182, 37.8098, "n"],
    [-122.4143, 37.8098, "n"],
    [-122.4098, 37.8092, "n"],
    [-122.4055, 37.8082, "n"],
    [-122.4012, 37.8065, "n"],
    [-122.3978, 37.804, "e"],
    [-122.3955, 37.8012, "e"],
    [-122.3925, 37.7985, "e"],
    [-122.3895, 37.7895, "e"],
    [-122.388, 37.785, "e"],
    [-122.3872, 37.776, "e"],
    [-122.386, 37.77, "e"],
    [-122.385, 37.764, "e"],
  ];
  for (const [lon, lat, dir] of PIERS) {
    const [px, py] = at(lon, lat);
    const [x0, y0, x1, y1] = dir === "n" ? [px - 22, py - 230, px + 22, py] : [px, py - 25, px + 230, py + 25];
    out.push({
      front: x1 + y1,
      draw: ({ c, detail }) => {
        box(c, x0, y0, x1, y1, 0, Zm(3), "#6a5a4a", "#a89a88");
        if (detail <= 1) return;
        const [s0, s1, s2, s3] = dir === "n" ? [x0 + 4, y0 + 15, x1 - 4, y1 - 20] : [x0 + 20, y0 + 4, x1 - 15, y1 - 4];
        box(c, s0, s1, s2, s3, Zm(3), Zm(13), "#d8cfbc", "#8a8a90", 1.5);
      },
    });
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

/** The district's building heights (metres), at most: for skipping blocks too low to reach into a tile. */
const STYLE_TOP: Record<string, number> = { towers: 340, modern: 70, midrise: 40, chinatown: 30 };

/**
 * Draw one tile of the map (TILE × TILE canvas pixels) at a level, a little
 * at a time: each step returns, and the caller carries on when it has time
 * (the tile isn't shown until it's done).
 */
export function* drawTile(c: C, level: number, tx: number, ty: number, pieces: readonly Piece[]): Generator<void, void, void> {
  const s = 2 ** level;
  const b = tileBounds(level, tx, ty);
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
  // The map that can show in the tile: u = x − y across the screen, v = x + y down it (a hill or a tower further back reaches up into it).
  const u0 = b.x0 / 16;
  const u1 = b.x1 / 16;
  const v0 = b.y0 / 8;
  const vGround = (b.y1 + GROUND_TOP * 2) / 8;
  const vThings = (b.y1 + THINGS_TOP * 2) / 8;
  // Ground cells about eight pixels across.
  const T = Math.max(16, Math.min(512, 2 ** Math.round(Math.log2(0.25 / s))));
  const bands = new Map<number, { cells: number[]; things: Thing[] }>();
  const band = (k: number) => {
    let e = bands.get(k);
    if (!e) {
      e = { cells: [], things: [] };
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
  // The city's blocks, the parks' trees: each in the band just past its front corner.
  if (detail === 1) {
    // The street grid: each city block a flat patch, the colour of its neighbourhood (no need to make its buildings).
    const imin = Math.max(0, Math.floor((u0 + v0) / 2 / BLOCK_X) - 1);
    const imax = Math.min(BLOCKS_X - 1, Math.ceil((u1 + vGround) / 2 / BLOCK_X) + 1);
    const h = STREET / 2;
    for (let i = imin; i <= imax; i++) {
      const jmin = Math.max(0, Math.floor((i * BLOCK_X - u1) / BLOCK_Y) - 1, Math.floor((v0 - (i + 1) * BLOCK_X) / BLOCK_Y) - 1);
      const jmax = Math.min(BLOCKS_Y - 1, Math.ceil(((i + 1) * BLOCK_X - u0) / BLOCK_Y) + 1, Math.ceil((vGround - i * BLOCK_X) / BLOCK_Y) + 1);
      for (let j = jmin; j <= jmax; j++) {
        const x0 = i * BLOCK_X + h;
        const y0 = j * BLOCK_Y + h;
        const x1 = (i + 1) * BLOCK_X - h;
        const y1 = (j + 1) * BLOCK_Y - h;
        if (sx(x1, y0) < b.x0 || sx(x0, y1) > b.x1 || coverAt((x0 + x1) / 2, (y0 + y1) / 2) !== "city") continue;
        if (x1 > hx0 && x0 < hx1 && y1 > hy0 && y0 < hy1) continue;
        const color = farColor((x0 + x1) / 2, (y0 + y1) / 2);
        place({ front: x1 + y1, draw: ({ c: cc }) => litPatch(cc, x0, y0, x1, y1, color) });
      }
    }
  }
  if (detail >= 2) {
    const imin = Math.max(0, Math.floor((u0 + v0) / 2 / BLOCK_X) - 1);
    const imax = Math.min(BLOCKS_X - 1, Math.ceil((u1 + vThings) / 2 / BLOCK_X) + 1);
    for (let i = imin; i <= imax; i++) {
      const jmin = Math.max(0, Math.floor((i * BLOCK_X - u1) / BLOCK_Y) - 1, Math.floor((v0 - (i + 1) * BLOCK_X) / BLOCK_Y) - 1);
      const jmax = Math.min(BLOCKS_Y - 1, Math.ceil(((i + 1) * BLOCK_X - u0) / BLOCK_Y) + 1, Math.ceil((vThings - i * BLOCK_X) / BLOCK_Y) + 1);
      for (let j = jmin; j <= jmax; j++) {
        const x0 = i * BLOCK_X;
        const y0 = j * BLOCK_Y;
        const x1 = x0 + BLOCK_X;
        const y1 = y0 + BLOCK_Y;
        if (sx(x1, y0) < b.x0 || sx(x0, y1) > b.x1) continue;
        // A quick look before making it: could anything on it reach into the tile?
        const ground = Math.max(groundZ(x0, y0), groundZ(x1, y0), groundZ(x0, y1), groundZ(x1, y1));
        const tall = STYLE_TOP[districtAt((x0 + x1) / 2, (y0 + y1) / 2).style] ?? 25;
        if (sy(x0, y0, ground + Zm(tall)) > b.y1 || sy(x1, y1, 0) < b.y0) continue;
        const blk = blockAt(i, j);
        if (!blk || (blk.cover !== "city" && detail < 3)) continue;
        if (sy(blk.x0, blk.y0, blk.top) > b.y1 || sy(blk.x1, blk.y1, Math.min(...blk.corners)) < b.y0) continue;
        place(blockThing(blk));
        if (tired()) {
          yield;
          t0 = performance.now();
        }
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

/** One cell of ground: coloured by what covers it, lit by its slope. */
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
  // From far off, a neighbourhood is the colour of its roofs, walls and gardens.
  const color = cover === "city" && detail === 0 ? farColor(x0 + T / 2, y0 + T / 2) : GROUND[cover];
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

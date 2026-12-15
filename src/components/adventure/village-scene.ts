/**
 * The village map at true scale: every plot is drawn from its lot (the same
 * yard, walls, rooms and furniture as inside it, under a roof), and every
 * field, empty plot and bit of wild land is a lot-sized patch of ground made
 * of the same pieces (trees, hives, fences, water…) plus a few things only
 * fields have (sheep, crystals, a cave). Roads run between the plots.
 *
 * A cell is a lot (LOT_W × LOT_H tiles); cells sit GAP tiles apart.
 */
import {
  EDGES,
  GROUND,
  GROUNDS,
  ITEM,
  LEVELS,
  LOT_H,
  LOT_TILES,
  LOT_W,
  defaultLot,
  footprint,
  groundCode,
  groundOf,
  inLot,
  openLot,
  perimeter,
  tileId,
  wallCode,
  type Grid,
  type ItemId,
  type Lot,
  type PlacedItem,
} from "@/lib/adventure/home";
import type { BuildingId } from "@/lib/adventure/town";
import type { FieldKind } from "@/lib/adventure/village";
import { WALL_H, levelZ } from "./lot/iso";
import { drawModel, drawScene, levelDrawables, shade, sortBoxes, type Drawable, type WallsMode } from "./lot/render";

export const GAP = 4;
/** From one cell to the next, in tiles. */
export const PITCH_X = LOT_W + GAP;
export const PITCH_Y = LOT_H + GAP;
/** How tall anything in a cell can be (height units), for the room its picture needs. */
export const CELL_TOP = 170;

/** What's on a cell. */
export type CellArt =
  | { kind: "lot"; lot: Lot }
  | { kind: "field"; field: FieldKind; level: number; seed: number }
  | { kind: "emptyField"; seed: number }
  | { kind: "emptyPlot"; seed: number }
  | { kind: "wild"; seed: number };

// --- Little models (8 units a tile, z up), for things only the map has ----------------------

const n = (v: number) => String(Math.round(v * 100) / 100);
const J = (...parts: (string | false | null | undefined | (string | false | null | undefined)[])[]) =>
  parts
    .flat()
    .filter((x): x is string => Boolean(x))
    .join("|");
const box = (x: number, y: number, z: number, w: number, d: number, h: number, c: string) => `b ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(d)} ${n(h)} ${c}`;
const cone = (x: number, y: number, z: number, r: number, h: number, c: string) => `k ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${n(h)} ${c}`;
const cyl = (x: number, y: number, z: number, r: number, h: number, c: string) => `c ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${n(h)} ${c}`;
const ball = (x: number, y: number, z: number, r: number, c: string) => `s ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${c}`;
const oval = (x: number, y: number, z: number, rx: number, ry: number, c: string) => `e ${n(x)} ${n(y)} ${n(z)} ${n(rx)} ${n(ry)} ${c}`;
const quad = (pts: [number, number, number][], c: string) => `q ${pts.map((p) => p.map(n).join(",")).join(" ")} ${c}`;
const line = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, c: string, w = 0.5) => `l ${n(x1)} ${n(y1)} ${n(z1)} ${n(x2)} ${n(y2)} ${n(z2)} ${c} ${n(w)}`;
const frontRound = (x: number, y: number, z: number, w: number, h: number, c: string) => `fe ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(h)} ${c}`;
const front = (x: number, y: number, z: number, w: number, h: number, c: string) => `f ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(h)} ${c}`;
const glow = (x: number, y: number, z: number, r: number) => `* ${n(x)} ${n(y)} ${n(z)} ${n(r)}`;

const SHADOW = "#00000026";

/** A sheep (about a tile long), facing right. */
const sheep = (x: number, y: number) =>
  J(
    oval(x, y, 0.05, 4.2, 2.8, SHADOW),
    line(x - 1.8, y + 0.8, 0, x - 1.8, y + 0.8, 3, "#2b2321", 0.6),
    line(x + 1.8, y + 0.8, 0, x + 1.8, y + 0.8, 3, "#2b2321", 0.6),
    ball(x, y, 4.8, 3.2, "#f6f1e6"),
    ball(x - 1, y - 1.2, 6.4, 2, "#ffffff"),
    ball(x + 3.4, y + 1, 5.6, 1.4, "#2b2321"),
  );
const crystal = (x: number, y: number, a: string, b: string) => J(cone(x, y, 0, 2.2, 7.5, a), cone(x + 2, y + 1.2, 0, 1.5, 5, b), cone(x - 1.5, y + 1.6, 0, 1.2, 3.6, b), glow(x, y, 4, 4));
const reeds = (x: number, y: number) => J([0, 1, 2, 3, 4].map((i) => line(x + i * 0.9, y + (i % 2) * 1.2, 0, x + i * 1.1 - 0.5, y + (i % 2) * 1.2 - 0.6, 8 + (i % 3) * 2, "#3f7a32", 0.5)), [0, 2, 4].map((i) => ball(x + i * 1.1 - 0.5, y + (i % 2) * 1.2 - 0.6, 8 + (i % 3) * 2, 0.7, "#6a4428")));
const duck = (x: number, y: number) => J(oval(x, y, 0.1, 2.6, 1.6, "#00000022"), ball(x, y, 1.6, 2, "#ffffff"), ball(x + 2, y + 0.6, 3.6, 1.2, "#4f9a3a"), ball(x + 3.1, y + 0.8, 3.4, 0.6, "#f2c94c"));
const lily = (x: number, y: number) => J(oval(x, y, 0.1, 2.2, 1.7, "#6bbf59"), ball(x + 0.4, y, 0.6, 0.7, "#f2a8c0"));
const hay = (x: number, y: number) => J(oval(x, y, 0.05, 3, 3, SHADOW), cyl(x, y, 0, 2.6, 3.6, "#e0c060"), oval(x, y, 3.62, 1.8, 1.8, "#c8a848"));
const trough = (x: number, y: number) => J(box(x, y, 0, 10, 3, 3, "#8a5a2b"), box(x + 0.6, y + 0.6, 3, 8.8, 1.8, 0.05, "#5aa6dc"));
const sign = (x: number, y: number, c = "#c89a62") => J(line(x, y, 0, x, y, 9, "#6a4428", 0.6), front(x - 3, y + 0.05, 6, 6, 3.4, c));
const stake = (x: number, y: number) => line(x, y, 0, x, y, 5, "#c89a62", 0.6);
const cart = (x: number, y: number) => J(box(x, y, 1.2, 5, 3.6, 3.2, "#55555e"), cyl(x + 1, y + 3.7, 0, 1, 1.2, "#2b2321"), cyl(x + 4, y + 3.7, 0, 1, 1.2, "#2b2321"), cone(x + 1.6, y + 1.8, 4.4, 1.2, 2.6, "#9a6ad0"), cone(x + 3.4, y + 1.6, 4.4, 1, 2, "#6fe0e8"));

/** A model as a drawable thing, standing at a tile (its box w × d tiles, h high). */
function sprite(src: string, x: number, y: number, w: number, d: number, h: number): Drawable {
  return { box: { x0: x, x1: x + w, y0: y, y1: y + d, z0: 0, z1: h }, draw: (ctx) => drawModel(ctx, src, x, y) };
}

// --- Building a patch of ground --------------------------------------------------------------

/** A seeded random number generator (the same seed, the same land). */
function rng(seed: number) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Patch {
  floor: string[][] = LEVELS.map((_, lv) => Array<string>(LOT_TILES).fill(lv === GROUND ? groundCode("grass", 0) : ""));
  walls: string[][] = LEVELS.map(() => Array<string>(EDGES).fill(""));
  items: PlacedItem[] = [];
  sprites: Drawable[] = [];
  taken = new Set<number>();
  constructor(public random: () => number) {}

  ground(x0: number, y0: number, x1: number, y1: number, code: string) {
    for (let y = Math.max(0, y0); y <= Math.min(LOT_H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(LOT_W - 1, x1); x++) this.floor[GROUND][tileId(x, y)] = code;
  }
  /** Mark tiles as used (so nothing else is put there). */
  take(x: number, y: number, w: number, d: number) {
    for (let yy = y; yy < y + d; yy++) for (let xx = x; xx < x + w; xx++) this.taken.add(tileId(xx, yy));
  }
  free(x: number, y: number, w: number, d: number) {
    for (let yy = y; yy < y + d; yy++) for (let xx = x; xx < x + w; xx++) if (!inLot(xx, yy) || this.taken.has(tileId(xx, yy))) return false;
    return true;
  }
  /** A lot thing, if there's room. */
  put(item: ItemId, x: number, y: number, extra: Partial<PlacedItem> = {}): boolean {
    const { w, h } = footprint(ITEM[item], extra.r ?? 0);
    if (!this.free(x, y, w, h)) return false;
    this.take(x, y, w, h);
    this.items.push({ uid: String(this.items.length + 1), item, lv: GROUND, x, y, free: true, ...extra });
    return true;
  }
  /** A wall thing (a door or an arch) on a wall line. */
  hang(item: ItemId, e: "h" | "v", x: number, y: number) {
    this.items.push({ uid: String(this.items.length + 1), item, lv: GROUND, x, y, e, s: 1, free: true });
  }
  /** A map-only model, if there's room. */
  add(src: string, x: number, y: number, w: number, d: number, h: number, take = true): boolean {
    if (take && !this.free(x, y, w, d)) return false;
    if (take) this.take(x, y, w, d);
    this.sprites.push(sprite(src, x, y, w, d, h));
    return true;
  }
  /** Scatter things about: tries a spot at random until it fits (or gives up). */
  scatter(count: number, area: [number, number, number, number], place: (x: number, y: number, k: number) => boolean) {
    const [x0, y0, x1, y1] = area;
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 12; tries++) {
      const x = x0 + Math.floor(this.random() * (x1 - x0 + 1));
      const y = y0 + Math.floor(this.random() * (y1 - y0 + 1));
      if (place(x, y, placed)) placed++;
    }
  }
  /** Walls round a rectangle of tiles. */
  wallRound(x0: number, y0: number, x1: number, y1: number, code: string) {
    const tiles: number[] = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push(tileId(x, y));
    for (const id of perimeter(tiles)) this.walls[GROUND][id] = code;
  }
  grid(): Grid {
    return { b: "park", floor: this.floor, walls: this.walls, items: this.items };
  }
}

const TREES: ItemId[] = ["tree", "pineTree", "tree", "appleTree", "pineTree"];

function field(kind: FieldKind, level: number, seed: number): Patch {
  const p = new Patch(rng(seed));
  const lv = Math.max(1, Math.min(3, level));
  const R = p.random;
  switch (kind) {
    case "grove": {
      // Woods: more trees each level, a woodcutter's log piles at the front.
      p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("grass", 0));
      p.scatter(6, [0, 0, LOT_W - 3, LOT_H - 3], (x, y) => (p.ground(x, y, x + 2, y + 1, groundCode("meadow", 0)), true));
      for (let x = 2; x < LOT_W - 2; x += 1) p.floor[GROUND][tileId(x, LOT_H - 3)] = groundCode("gravel", 0);
      p.put("logPile", 4, LOT_H - 2);
      p.put("logPile", 6, LOT_H - 2);
      p.put("logPile", 5, LOT_H - 4);
      p.take(0, LOT_H - 3, LOT_W, 1);
      p.scatter(30 + lv * 16, [0, 0, LOT_W - 2, LOT_H - 5], (x, y, k) => p.put(TREES[k % TREES.length], x, y));
      p.scatter(8, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put("bush", x, y));
      break;
    }
    case "pasture": {
      // A fenced paddock with a little barn, hay and sheep.
      p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("grass", 0));
      p.wallRound(1, 1, LOT_W - 2, LOT_H - 2, wallCode("fence", 1));
      p.hang("archway", "h", 14, LOT_H - 1);
      p.ground(3, 3, 9, 7, groundCode("planks", 7));
      p.wallRound(3, 3, 9, 7, wallCode("logs", 16));
      p.hang("door", "h", 5, 8);
      p.take(2, 2, 9, 7);
      p.add(trough(0, 0), 12, 3, 2, 1, 4);
      p.add(hay(4, 4), 16, 3, 1, 1, 4);
      p.add(hay(4, 4), 18, 4, 1, 1, 4);
      p.scatter(2 + lv * 3, [3, 10, LOT_W - 5, LOT_H - 4], (x, y) => p.add(sheep(4, 4), x, y, 1, 1, 8) && (p.take(x - 1, y - 1, 3, 3), true));
      p.scatter(4, [2, 2, LOT_W - 3, LOT_H - 3], (x, y) => p.put("bush", x, y));
      break;
    }
    case "beehive": {
      // Rows of hives among flower beds.
      p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("meadow", 0));
      for (let x = 2; x < LOT_W - 2; x++) p.floor[GROUND][tileId(x, 11)] = groundCode("gravel", 0);
      p.take(0, 11, LOT_W, 1);
      const hives = 4 + lv * 4;
      let made = 0;
      for (const row of [7, 15, 4, 18]) for (let x = 3; x < LOT_W - 3 && made < hives; x += 3) if (p.put("hive", x, row)) made++;
      p.scatter(6 + lv * 2, [1, 1, LOT_W - 3, LOT_H - 2], (x, y, k) => p.put("flowerBed", x, y, { c: [5, 7, 9, 12, 13][k % 5] }));
      p.scatter(14, [0, 0, LOT_W - 1, LOT_H - 1], (x, y, k) => p.put("flowers", x, y, { c: [5, 7, 9, 12, 13][k % 5] }));
      p.put("bench", 13, 12);
      break;
    }
    case "cave": {
      // A rocky hill with a mine in it, crystals growing out of the ground.
      p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("gravel", 0));
      p.scatter(10, [0, 0, LOT_W - 3, LOT_H - 3], (x, y) => (p.ground(x, y, x + 2, y + 2, groundCode("sand", 0)), true));
      const hill = J(
        ball(56, 44, 0, 52, "#86827a"),
        ball(30, 30, 14, 30, "#a09c92"),
        ball(84, 34, 12, 32, "#9a968c"),
        ball(56, 64, 8, 30, "#b4b0a6"),
        frontRound(46, 93.5, 0, 22, 26, "#2b2321"),
        box(44, 92.5, 0, 3, 2, 24, "#6a4428"),
        box(67, 92.5, 0, 3, 2, 24, "#6a4428"),
        box(44, 92.5, 23, 26, 2, 3, "#6a4428"),
      );
      p.add(hill, 2, 1, 14, 12, 70);
      p.add(J(line(0, 0, 0.1, 0, 60, 0.1, "#6a6a72", 0.8), line(6, 0, 0.1, 6, 60, 0.1, "#6a6a72", 0.8), [0, 1, 2, 3, 4, 5, 6].map((i) => box(-1, i * 9, 0, 8, 1.2, 0.3, "#6a4428"))), 8, 13, 1, 8, 1, false);
      p.add(cart(0, 0), 11, 16, 1, 1, 9);
      const colours: [string, string][] = [
        ["#9a6ad0", "#6fe0e8"],
        ["#6fe0e8", "#9a6ad0"],
        ["#f2a8c0", "#9a6ad0"],
      ];
      p.scatter(4 + lv * 4, [16, 1, LOT_W - 2, LOT_H - 2], (x, y, k) => p.add(crystal(4, 4, ...colours[k % 3]), x, y, 1, 1, 12));
      p.scatter(6, [0, 12, LOT_W - 1, LOT_H - 1], (x, y) => p.put("rock", x, y));
      break;
    }
    case "meadow": {
      // Wildflowers everywhere, a few bushes and a birdhouse.
      p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("meadow", 0));
      p.scatter(30, [0, 0, LOT_W - 1, LOT_H - 1], (x, y, k) => p.put("flowers", x, y, { c: [5, 7, 9, 12, 13, 2][k % 6] }));
      p.scatter(6, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put("bush", x, y));
      p.put("birdhouse", 15, 11);
      p.put("tree", 4, 5);
      break;
    }
    case "pond": {
      // A pond with a sandy edge, reeds, lilies and ducks.
      const cx = LOT_W / 2;
      const cy = LOT_H / 2;
      for (let y = 0; y < LOT_H; y++)
        for (let x = 0; x < LOT_W; x++) {
          const d = ((x + 0.5 - cx) / 11) ** 2 + ((y + 0.5 - cy) / 8) ** 2;
          if (d < 1) {
            p.floor[GROUND][tileId(x, y)] = groundCode("water", 0);
            p.taken.add(tileId(x, y));
          } else if (d < 1.3) p.floor[GROUND][tileId(x, y)] = groundCode("sand", 0);
        }
      p.add(J(lily(4, 4), lily(14, 10), lily(8, 18)), 9, 7, 3, 3, 1, false);
      p.add(J(lily(4, 4), lily(12, 2)), 18, 13, 2, 2, 1, false);
      p.add(duck(4, 4), 12, 12, 1, 1, 5, false);
      p.add(duck(4, 4), 16, 9, 1, 1, 5, false);
      p.scatter(5, [2, 2, LOT_W - 3, LOT_H - 3], (x, y) => {
        const d = ((x + 0.5 - cx) / 11) ** 2 + ((y + 0.5 - cy) / 8) ** 2;
        return d > 1 && d < 1.4 && p.add(reeds(2, 3), x, y, 1, 1, 12);
      });
      p.scatter(5, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put(R() < 0.5 ? "rock" : "bush", x, y));
      p.put("bench", 13, LOT_H - 2);
      break;
    }
  }
  return p;
}

/** Wild land: woods, a meadow with trees, or rocky ground (picked by its seed). */
function wild(seed: number): Patch {
  const p = new Patch(rng(seed));
  const kind = seed % 3;
  if (kind === 1) p.ground(0, 0, LOT_W - 1, LOT_H - 1, groundCode("meadow", 0));
  p.scatter(kind === 0 ? 50 : kind === 1 ? 14 : 24, [0, 0, LOT_W - 2, LOT_H - 2], (x, y, k) => p.put(kind === 0 ? (k % 3 ? "pineTree" : "tree") : TREES[k % TREES.length], x, y));
  p.scatter(kind === 2 ? 16 : 6, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put("rock", x, y));
  p.scatter(10, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put("bush", x, y));
  return p;
}

function emptyField(seed: number): Patch {
  const p = new Patch(rng(seed));
  p.scatter(6, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => (p.ground(x, y, x + 3, y + 2, groundCode("meadow", 0)), true));
  p.scatter(5, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => p.put("bush", x, y));
  p.add(sign(4, 4), 14, 20, 1, 1, 10);
  return p;
}

function emptyPlot(seed: number): Patch {
  const p = new Patch(rng(seed));
  // Bare earth where the building will stand, staked out with string, and a path from the road.
  p.ground(9, 7, 20, 16, groundCode("soil", 0));
  for (let y = 17; y < LOT_H; y++) p.floor[GROUND][tileId(14, y)] = groundCode("gravel", 0);
  const [x0, y0, x1, y1] = [9 * 8, 7 * 8, 21 * 8, 17 * 8];
  p.add(J([x0, x1].flatMap((x) => [y0, y1].map((y) => stake(x, y))), line(x0, y0, 4, x1, y0, 4, "#ffffff", 0.25), line(x0, y0, 4, x0, y1, 4, "#ffffff", 0.25), line(x1, y0, 4, x1, y1, 4, "#ffffff", 0.25), line(x0, y1, 4, x1, y1, 4, "#ffffff", 0.25)), 0, 0, LOT_W, LOT_H, 5, false);
  p.add(sign(4, 4, "#f2c94c"), 16, 19, 1, 1, 10);
  p.scatter(3, [0, 0, LOT_W - 1, LOT_H - 1], (x, y) => !(x >= 8 && x <= 21 && y >= 6) && p.put("bush", x, y));
  return p;
}

// --- Roofs ------------------------------------------------------------------------------------

type RoofStyle = "hip" | "spire" | "dome" | "castle" | "flat" | "glass" | "none";
const ROOFS: Partial<Record<BuildingId, [RoofStyle, string, boolean?]>> = {
  house: ["hip", "#a8453a", true],
  cottage: ["hip", "#d6b25c", true],
  warehouse: ["hip", "#6a4428"],
  sawmill: ["hip", "#7a5434", true],
  weaver: ["hip", "#3f8f8a"],
  apiary: ["hip", "#e0a82e"],
  gemcutter: ["hip", "#5a4a8a"],
  bakery: ["hip", "#c8642e", true],
  harbor: ["hip", "#4a6fa8"],
  forge: ["flat", "#4a4a52", true],
  tower: ["spire", "#5a6274"],
  stables: ["hip", "#8a5a2b"],
  castle: ["castle", "#9a968e"],
  library: ["hip", "#3f6a3a"],
  school: ["hip", "#b8452f"],
  university: ["hip", "#4a5a8a"],
  observatory: ["dome", "#d8dce4"],
  museum: ["flat", "#8a8a92"],
  shrine: ["hip", "#c0392b"],
  market: ["hip", "#d9573f"],
  bathhouse: ["hip", "#3f8f8a"],
  townhall: ["hip", "#4a6fa8"],
  garden: ["glass", "#bfe6ffb0"],
  fountain: ["none", ""],
};

/** Where a lot is roofed: each tile's top indoor level, in rectangles of the same height. */
function roofRects(g: Grid): { x0: number; y0: number; x1: number; y1: number; lv: number }[] {
  const top = new Array<number>(LOT_TILES).fill(-1);
  for (let lv = GROUND; lv < LEVELS.length; lv++)
    for (let t = 0; t < LOT_TILES; t++) {
      const code = g.floor[lv][t];
      if (!code) continue;
      if (lv === GROUND && GROUNDS[groundOf(code).id].outdoor) continue;
      top[t] = lv;
    }
  const used = new Array<boolean>(LOT_TILES).fill(false);
  const out: { x0: number; y0: number; x1: number; y1: number; lv: number }[] = [];
  for (let y = 0; y < LOT_H; y++)
    for (let x = 0; x < LOT_W; x++) {
      const t = tileId(x, y);
      if (top[t] < 0 || used[t]) continue;
      const lv = top[t];
      const same = (xx: number, yy: number) => inLot(xx, yy) && top[tileId(xx, yy)] === lv && !used[tileId(xx, yy)];
      let x1 = x;
      while (same(x1 + 1, y)) x1++;
      let y1 = y;
      while (Array.from({ length: x1 - x + 1 }, (_, k) => same(x + k, y1 + 1)).every(Boolean)) y1++;
      for (let yy = y; yy <= y1; yy++) for (let xx = x; xx <= x1; xx++) used[tileId(xx, yy)] = true;
      out.push({ x0: x, y0: y, x1: x1 + 1, y1: y1 + 1, lv });
    }
  return out;
}

/** A roof over a rectangle of tiles (x1, y1 just past it), standing on walls at height z. */
function roofModel(style: RoofStyle, color: string, chimney: boolean, r: { x0: number; y0: number; x1: number; y1: number }, z: number): { src: string; h: number } {
  const o = 2.4;
  const [X0, Y0, X1, Y1] = [r.x0 * 8 - o, r.y0 * 8 - o, r.x1 * 8 + o, r.y1 * 8 + o];
  const w = X1 - X0;
  const d = Y1 - Y0;
  const eaves = box(X0, Y0, z, w, d, 1.2, "#5a4636");
  if (style === "flat" || style === "castle" || style === "dome") {
    const slab = box(X0 + o, Y0 + o, z, w - 2 * o, d - 2 * o, 2, color);
    const parts = [slab];
    let h = 2;
    if (style === "castle") {
      for (let x = X0 + o; x < X1 - o - 1; x += 6) {
        parts.push(box(x, Y0 + o, z + 2, 3, 3, 4, color));
        parts.push(box(x, Y1 - o - 3, z + 2, 3, 3, 4, color));
      }
      for (let y = Y0 + o + 6; y < Y1 - o - 3; y += 6) {
        parts.push(box(X0 + o, y, z + 2, 3, 3, 4, color));
        parts.push(box(X1 - o - 3, y, z + 2, 3, 3, 4, color));
      }
      h = 6;
    }
    if (style === "dome") {
      const rr = Math.min(w, d) * 0.34;
      parts.push(cyl((X0 + X1) / 2, (Y0 + Y1) / 2, z + 2, rr, 3, "#a8acb4"), ball((X0 + X1) / 2, (Y0 + Y1) / 2, z + 5, rr, color), front((X0 + X1) / 2 - 1.5, (Y0 + Y1) / 2 + rr * 0.7, z + 5, 3, rr * 0.8, "#2b2321"));
      h = 5 + rr;
    }
    if (chimney) parts.push(box(X1 - 14, Y0 + 6, z, 4, 4, 12, "#6a5a52"));
    return { src: J(parts), h: Math.max(h, chimney ? 12 : 0) };
  }
  // Hipped (or pointed): four slopes up to a ridge along the longer side.
  const rise = style === "spire" ? Math.max(w, d) * 0.9 : Math.min(26, Math.min(w, d) * 0.42);
  const top = z + 1.2 + rise;
  const zz = z + 1.2;
  const parts: string[] = [eaves];
  // Each slope a shade of its own (back lightest, right darkest), so the roof reads as a shape.
  const [cBack, cLeft, cRight, cFront] = [shade(color, 0.18), shade(color, 0.06), shade(color, -0.22), color];
  if (style === "spire" || Math.abs(w - d) < 0.01) {
    const cx = (X0 + X1) / 2;
    const cy = (Y0 + Y1) / 2;
    parts.push(
      quad([[X0, Y0, zz], [X1, Y0, zz], [cx, cy, top], [cx, cy, top]], cBack),
      quad([[X0, Y1, zz], [X0, Y0, zz], [cx, cy, top], [cx, cy, top]], cLeft),
      quad([[X1, Y0, zz], [X1, Y1, zz], [cx, cy, top], [cx, cy, top]], cRight),
      quad([[X1, Y1, zz], [X0, Y1, zz], [cx, cy, top], [cx, cy, top]], cFront),
    );
  } else if (w > d) {
    const m = (Y0 + Y1) / 2;
    const [r0, r1] = [X0 + d / 2, X1 - d / 2];
    parts.push(
      quad([[X0, Y0, zz], [X1, Y0, zz], [r1, m, top], [r0, m, top]], cBack),
      quad([[X0, Y1, zz], [X0, Y0, zz], [r0, m, top], [r0, m, top]], cLeft),
      quad([[X1, Y0, zz], [X1, Y1, zz], [r1, m, top], [r1, m, top]], cRight),
      quad([[X1, Y1, zz], [X0, Y1, zz], [r0, m, top], [r1, m, top]], cFront),
    );
  } else {
    const m = (X0 + X1) / 2;
    const [r0, r1] = [Y0 + w / 2, Y1 - w / 2];
    parts.push(
      quad([[X0, Y0, zz], [X1, Y0, zz], [m, r0, top], [m, r0, top]], cBack),
      quad([[X0, Y1, zz], [X0, Y0, zz], [m, r0, top], [m, r1, top]], cLeft),
      quad([[X1, Y0, zz], [X1, Y1, zz], [m, r1, top], [m, r0, top]], cRight),
      quad([[X1, Y1, zz], [X0, Y1, zz], [m, r1, top], [m, r1, top]], cFront),
    );
  }
  if (chimney) {
    const cx = X1 - Math.min(16, w * 0.3);
    const cy = Y0 + Math.min(10, d * 0.3);
    parts.push(box(cx, cy, zz, 4, 4, rise * 0.8 + 4, "#7a5a4a"), box(cx - 0.5, cy - 0.5, zz + rise * 0.8 + 4, 5, 5, 1.2, "#5a4636"));
  }
  return { src: J(parts), h: 1.2 + rise };
}

function roofs(g: Grid, building: BuildingId | null): Drawable[] {
  const [style, color, chimney] = (building && ROOFS[building]) || ["hip", "#a8453a"];
  if (style === "none") return [];
  const rects = roofRects(g);
  const biggest = rects.reduce((m, r) => Math.max(m, (r.x1 - r.x0) * (r.y1 - r.y0)), 0);
  return rects.map((r) => {
    const z = levelZ(r.lv) + WALL_H;
    // Little rooms get a plain roof; the biggest gets the building's own (and its chimney).
    const own = (r.x1 - r.x0) * (r.y1 - r.y0) === biggest;
    const { src, h } = roofModel(own ? style : style === "glass" ? "glass" : style === "spire" || style === "dome" || style === "castle" ? "flat" : "hip", color, Boolean(chimney && own), r, z);
    const o = 0.3;
    return { box: { x0: r.x0 - o, x1: r.x1 + o, y0: r.y0 - o, y1: r.y1 + o, z0: z, z1: z + h }, draw: (ctx) => drawModel(ctx, src, 0, 0) };
  });
}

// --- A cell, ready to draw --------------------------------------------------------------------

/** Is a tile of a lot under a roof (indoors on any level)? */
export function built(g: Grid, x: number, y: number): boolean {
  if (!inLot(x, y)) return false;
  const t = tileId(x, y);
  for (let lv = GROUND; lv < LEVELS.length; lv++) {
    const code = g.floor[lv][t];
    if (code && (lv > GROUND || !GROUNDS[groundOf(code).id].outdoor)) return true;
  }
  return false;
}

export interface CellPicture {
  grid: Grid;
  /** The highest level with a floor. */
  top: number;
  /** Where its main building stands (for a label above it), in tiles and height units. */
  peak: { x: number; y: number; z: number } | null;
  draw: (ctx: CanvasRenderingContext2D, plain: boolean) => void;
}

const DEFAULTS = new Map<BuildingId, Lot>();
/** A building's starting lot (made once, so it's the same object each time). */
export function startingLot(b: BuildingId): Lot {
  let lot = DEFAULTS.get(b);
  if (!lot) {
    lot = defaultLot(b);
    DEFAULTS.set(b, lot);
  }
  return lot;
}

export function cellPicture(art: CellArt, roofed: boolean): CellPicture {
  let grid: Grid;
  let sprites: Drawable[] = [];
  let building: BuildingId | null = null;
  if (art.kind === "lot") {
    grid = openLot(art.lot);
    building = art.lot.b;
  } else {
    const p =
      art.kind === "field"
        ? field(art.field, art.level, art.seed)
        : art.kind === "wild"
            ? wild(art.seed)
            : art.kind === "emptyField"
              ? emptyField(art.seed)
              : emptyPlot(art.seed);
    grid = p.grid();
    sprites = p.sprites;
  }
  let top = GROUND;
  for (let lv = GROUND + 1; lv < LEVELS.length; lv++) if (grid.floor[lv].some(Boolean)) top = lv;
  const walls: WallsMode = roofed ? "up" : "cut";
  const roofList = roofed ? roofs(grid, building) : [];
  const lists = new Map<number, Drawable[]>();
  const listFor = (lv: number) => {
    let l = lists.get(lv);
    if (!l) {
      l = sortBoxes([...levelDrawables(grid, lv, 0, walls, lv === top), ...(lv === GROUND ? sprites : []), ...(lv === top ? roofList : [])]);
      lists.set(lv, l);
    }
    return l;
  };
  // The label goes over the biggest building on the lot.
  let peak: CellPicture["peak"] = null;
  if (art.kind === "lot") {
    const rects = roofRects(grid);
    const big = rects.sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0];
    peak = big ? { x: (big.x0 + big.x1) / 2, y: (big.y0 + big.y1) / 2, z: levelZ(big.lv) + WALL_H + (roofed ? 22 : 4) } : { x: LOT_W / 2, y: LOT_H / 2, z: 10 };
  }
  return {
    grid,
    top,
    peak,
    draw: (ctx, plain) => drawScene(ctx, { grid, level: top, rot: 0, walls, walkers: [], overlay: {}, bare: true, plain }, listFor),
  };
}

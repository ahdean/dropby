/**
 * The city's buildings and trees, made block by block from its geography
 * (lib/adventure/sf.ts). The streets are a grid; each block between them is
 * either city (lots along both sides, a building on each, back gardens in
 * the middle) or nature (a park's, a forest's or a hill's trees). What's
 * built depends on the neighbourhood: two-storey stucco houses in the
 * Sunset, Victorians in the Mission and the Haight, mansions in Sea Cliff,
 * apartment blocks in the Tenderloin, towers downtown, warehouses in the
 * Bayview. Everything comes from the block's place, so a block is always
 * the same; blocks are kept once made (the most recent few thousand).
 */
import {
  BLOCK_X,
  BLOCK_Y,
  LANDMARKS,
  MAP_H,
  MAP_W,
  MARKET,
  STREET,
  at,
  VILLAGE,
  Z_PER_M,
  areaAt,
  coverAt,
  districtAt,
  fromMarket,
  groundZ,
  type Cover,
  type Style,
} from "@/lib/adventure/sf";

export interface Building {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Its foundation and its roof (height units). */
  z0: number;
  z1: number;
  wall: string;
  roof: string;
  /** "gable": a pitched roof, its ridge front to back. "glass": a tower's curtain wall. */
  kind: "flat" | "gable" | "glass" | "warehouse";
  storeys: number;
}

export interface Tree {
  x: number;
  y: number;
  z: number;
  /** Its canopy's radius and how tall it stands (metres). */
  r: number;
  h: number;
  kind: "round" | "pine" | "cypress" | "palm";
  leaf: string;
}

export interface Block {
  i: number;
  j: number;
  /** The block between the streets (metres). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** The ground's height at its corners (north-west, north-east, south-east, south-west; height units). */
  corners: [number, number, number, number];
  cover: Cover;
  /** City blocks: the paving and, between the rows, the back gardens (rectangles: west, north, east, south; none over the village). */
  paving?: string;
  pave: Rect[];
  gardens: Rect[];
  buildings: Building[];
  trees: Tree[];
  /** For drawing from further off: each row's run of buildings as one mass, as high as they are on average, in their colours mixed. */
  masses: Building[];
  /** From far off: its walls' and roofs' colours mixed, and how high its buildings stand on average (metres). */
  look: { wall: string; roof: string; height: number };
  /** The highest anything on it reaches (height units). */
  top: number;
}

export type Rect = [number, number, number, number];

export const BLOCKS_X = Math.ceil(MAP_W / BLOCK_X);
export const BLOCKS_Y = Math.ceil(MAP_H / BLOCK_Y);

// --- Colours -----------------------------------------------------------------------------------

const STUCCO = ["#f2ead8", "#e8dcc0", "#f4e4c8", "#dfe8ee", "#f2d8d0", "#e0e8d4", "#fbf8f0", "#e8d0b0", "#d8e0e8", "#f0e0a8"];
const VICTORIAN = ["#e8a6b8", "#eed584", "#a8cdea", "#b6dcc2", "#c6bce2", "#efc4a4", "#d97f72", "#82bcae", "#f4f0e0", "#d2e2a6", "#95a9d6", "#d8aad2", "#f4ece0", "#e6dcc8"];
const MANSION = ["#f4efe2", "#e8e2d4", "#d8d0c0", "#c8b8a0", "#a8584a", "#e0d8c8", "#f8f4ec"];
const BRICK = ["#a8584a", "#b8705a", "#c89a7a", "#d8c8a8", "#9a8a7a", "#e0d4bc", "#8a6a5a"];
const CHINA = ["#c8302a", "#e8d8b0", "#3a8a6a", "#f2c94c", "#d8a080", "#f4ece0"];
const GLASS = ["#8aa8c0", "#a8c0d4", "#7a90a8", "#c8d4dc", "#6a8098", "#b8c8d0", "#d8dcd8"];
/** Downtown's older towers: granite, limestone, terracotta, concrete. */
const STONE = ["#d8d0c0", "#e8e0d0", "#c8bca8", "#b8b0a0", "#d0c4b0", "#e4ddd2", "#a89c8c"];
const WAREHOUSE = ["#8a8a90", "#9a8a78", "#a8644a", "#7a8a98", "#b8b0a0", "#6a7a6a"];
const FLAT_ROOFS = ["#b8b4ac", "#a8a6a0", "#c8c4bc", "#9a9894", "#d0ccc4", "#8e8c88"];
const GABLE_ROOFS = ["#5a5560", "#6a5a5a", "#4a4a58", "#7a5a4a"];
const LEAVES = ["#4f8a3a", "#5a9a42", "#3f7a32", "#6aa648", "#4a7a3a"];

// --- Dice ---------------------------------------------------------------------------------------------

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
const pick = <T>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length) % list.length];
const between = (r: () => number, a: number, b: number) => a + r() * (b - a);

// --- What's left out of the blocks ------------------------------------------------------------------

/** Ground kept clear of the city's houses: round the landmarks that stand in the streets, and the village. */
const CLEAR: { x: number; y: number; r: number }[] = LANDMARKS.filter((l) => ["transamerica", "salesforce", "coit", "ferryBuilding", "cityHall", "missionDolores", "oraclePark", "cliffHouse", "graceCathedral", "palaceFineArts", "sutroTower"].includes(l.id)).map((l) => ({
  x: l.x,
  y: l.y,
  r: l.id === "cityHall" ? 90 : l.id === "oraclePark" ? 140 : l.id === "ferryBuilding" ? 120 : l.id === "palaceFineArts" ? 150 : 45,
}));
const cleared = (x: number, y: number) => CLEAR.some((c) => Math.hypot(c.x - x, c.y - y) < c.r);
/** The village, and a street's width round it, is the village's own: the city's lots and trees stop short of it. */
const AROUND = STREET + 4;
export const VILLAGE_HOLE: Rect = [VILLAGE.x - AROUND, VILLAGE.y - AROUND, VILLAGE.x + VILLAGE.w + AROUND, VILLAGE.y + VILLAGE.h + AROUND];
const nearVillage = (x0: number, y0: number, x1: number, y1: number) => x1 > VILLAGE_HOLE[0] && x0 < VILLAGE_HOLE[2] && y1 > VILLAGE_HOLE[1] && y0 < VILLAGE_HOLE[3];
/** A rectangle with the village cut out of it (up to four pieces). */
function outside(r: Rect): Rect[] {
  const [x0, y0, x1, y1] = r;
  if (!nearVillage(x0, y0, x1, y1)) return [r];
  const [hx0, hy0, hx1, hy1] = VILLAGE_HOLE;
  const out: Rect[] = [];
  if (y0 < hy0) out.push([x0, y0, x1, hy0]);
  if (y1 > hy1) out.push([x0, hy1, x1, y1]);
  const my0 = Math.max(y0, hy0);
  const my1 = Math.min(y1, hy1);
  if (x0 < hx0) out.push([x0, my0, hx0, my1]);
  if (x1 > hx1) out.push([hx1, my0, x1, my1]);
  return out.filter(([a, b, c, d]) => c - a > 0.5 && d - b > 0.5);
}
const offMarket = (x: number, y: number) => fromMarket(x, y) > MARKET.width / 2 + 4;

/** Downtown's middle, between the Transamerica Pyramid and the Salesforce Tower: the towers are tallest here, lower further out. */
const [CORE_X, CORE_Y] = at(-122.3995, 37.7918);
const nearCore = (x: number, y: number) => Math.exp(-((Math.hypot(x - CORE_X, y - CORE_Y) / 430) ** 2));

// --- Building a block -------------------------------------------------------------------------------

/** How each kind of neighbourhood builds: lot widths, building depth, storeys, colours, roofs. */
const STYLES: Record<Style, { lot: [number, number]; depth: [number, number]; storeys: [number, number]; walls: readonly string[]; gable: number; gap: [number, number]; trees: number }> = {
  stucco: { lot: [7.6, 8.6], depth: [15, 19], storeys: [2, 2], walls: STUCCO, gable: 0.05, gap: [0, 0], trees: 0.25 },
  victorian: { lot: [7.6, 9.5], depth: [17, 22], storeys: [2, 3], walls: VICTORIAN, gable: 0.45, gap: [0, 0.6], trees: 0.45 },
  mansion: { lot: [15, 24], depth: [14, 20], storeys: [2, 3], walls: MANSION, gable: 0.35, gap: [4, 8], trees: 0.9 },
  midrise: { lot: [12, 24], depth: [26, 34], storeys: [4, 8], walls: BRICK, gable: 0, gap: [0, 0], trees: 0.1 },
  chinatown: { lot: [8, 12], depth: [22, 30], storeys: [3, 5], walls: CHINA, gable: 0, gap: [0, 0], trees: 0.05 },
  towers: { lot: [24, 40], depth: [30, 37], storeys: [8, 14], walls: [...GLASS, ...STONE], gable: 0, gap: [2, 6], trees: 0 },
  industrial: { lot: [24, 50], depth: [28, 37], storeys: [1, 2], walls: WAREHOUSE, gable: 0, gap: [2, 6], trees: 0.05 },
  modern: { lot: [26, 45], depth: [26, 36], storeys: [5, 14], walls: [...GLASS, "#f4f4f0", "#e8e0d0"], gable: 0, gap: [4, 10], trees: 0.3 },
};

const zAt = (x: number, y: number) => groundZ(x, y);

function cityBlock(b: Block, style: Style, r: () => number) {
  const st = STYLES[style];
  const mid = (b.y0 + b.y1) / 2;
  // Two rows of lots, back to back: the north row faces the street to the north, the south row the street to the south.
  for (const row of [0, 1] as const) {
    let x = b.x0;
    while (x < b.x1 - 4) {
      const w = Math.min(b.x1 - x, between(r, st.lot[0], st.lot[1]));
      const gap = between(r, st.gap[0], st.gap[1]);
      const depth = Math.min(between(r, st.depth[0], st.depth[1]), (b.y1 - b.y0) / 2 - 1);
      const setback = style === "mansion" ? between(r, 3, 7) : style === "stucco" ? between(r, 1, 3) : 0;
      const bx0 = x + gap / 2;
      const bx1 = x + w - gap / 2;
      const by0 = row === 0 ? b.y0 + setback : b.y1 - setback - depth;
      const by1 = by0 + depth;
      x += w;
      const cx = (bx0 + bx1) / 2;
      const cy = (by0 + by1) / 2;
      if (bx1 - bx0 < 3 || coverAt(cx, cy) !== "city" || !offMarket(cx, cy) || cleared(cx, cy) || nearVillage(bx0, by0, bx1, by1)) continue;
      // Now and then an empty lot (a garden) or, downtown, a plaza.
      if (r() < (style === "towers" ? 0.12 : 0.03)) continue;
      let storeys = Math.round(between(r, st.storeys[0], st.storeys[1]));
      if (style === "towers") {
        // Skyscrapers in the middle of downtown, offices and old hotels round them.
        const core = nearCore(cx, cy);
        storeys = r() < 0.3 + (1 - core) * 0.4 ? Math.round(between(r, 4, 12)) : Math.round(between(r, 10, 14 + 44 * core));
      }
      if (style === "victorian" && r() < 0.08) storeys = 4;
      const h = storeys * (style === "towers" || style === "modern" ? 3.8 : 3.2) + (style === "industrial" ? 4 : 0);
      const zs = [zAt(bx0, by0), zAt(bx1, by0), zAt(bx1, by1), zAt(bx0, by1)];
      const gable = r() < st.gable;
      const wall = style === "towers" && storeys < 12 ? pick(r, r() < 0.5 ? BRICK : STONE) : pick(r, st.walls);
      const roof = gable ? pick(r, GABLE_ROOFS) : style === "towers" || style === "modern" ? wall : pick(r, FLAT_ROOFS);
      b.buildings.push({ x0: bx0, y0: by0, x1: bx1, y1: by1, z0: Math.min(...zs) - 2, z1: Math.max(...zs) + h * Z_PER_M, wall, roof, kind: style === "towers" || style === "modern" ? "glass" : style === "industrial" ? "warehouse" : gable ? "gable" : "flat", storeys });

      // A tree in the back garden.
      if (r() < st.trees) {
        const ty = row === 0 ? (by1 + mid) / 2 : (by0 + mid) / 2;
        const tx = between(r, bx0 + 1, bx1 - 1);
        if ((Math.abs(ty - mid) > 1 || style === "mansion") && !nearVillage(tx - 4, ty - 4, tx + 4, ty + 4)) b.trees.push(tree(r, tx, ty, r() < 0.15 ? "cypress" : "round"));
      }
    }
  }
  b.gardens = style === "towers" || style === "industrial" || style === "midrise" || style === "chinatown" ? [] : outside([b.x0 + 1, b.y0 + 8, b.x1 - 1, b.y1 - 8]);
  b.paving = style === "towers" || style === "modern" ? "#c8c4bc" : "#c9c3b6";
  b.pave = outside([b.x0, b.y0, b.x1, b.y1]);
  b.masses = masses(b.buildings, mid);
  if (b.buildings.length) {
    const area = b.buildings.reduce((n, x) => n + (x.x1 - x.x0) * (x.y1 - x.y0), 0);
    const height = b.buildings.reduce((n, x) => n + ((x.z1 - x.z0) / Z_PER_M) * (x.x1 - x.x0) * (x.y1 - x.y0), 0) / area;
    b.look = { wall: blend(b.buildings.map((x) => x.wall)), roof: blend(b.buildings.map((x) => x.roof)), height };
  }
}

/** The average of some colours. */
function blend(colors: string[]): string {
  const sum = [0, 0, 0];
  for (const c of colors) for (let k = 0; k < 3; k++) sum[k] += parseInt(c.slice(1 + k * 2, 3 + k * 2), 16);
  return `#${sum.map((v) => Math.round(v / colors.length).toString(16).padStart(2, "0")).join("")}`;
}

/** Each row's runs of buildings (side by side, or nearly), as one mass each. */
function masses(list: Building[], mid: number): Building[] {
  const out: Building[] = [];
  for (const north of [true, false]) {
    const row = list.filter((b) => b.y1 <= mid + 0.5 === north).sort((a, b) => a.x0 - b.x0);
    let run: Building[] = [];
    const flush = () => {
      if (!run.length) return;
      const width = run.reduce((n, b) => n + (b.x1 - b.x0), 0);
      const top = run.reduce((n, b) => n + (b.z1 - b.z0) * (b.x1 - b.x0), 0) / width;
      const z0 = Math.min(...run.map((b) => b.z0));
      out.push({ x0: run[0].x0, x1: run[run.length - 1].x1, y0: Math.min(...run.map((b) => b.y0)), y1: Math.max(...run.map((b) => b.y1)), z0, z1: z0 + top, wall: blend(run.map((b) => b.wall)), roof: blend(run.map((b) => b.roof)), kind: "flat", storeys: 1 });
      run = [];
    };
    for (const b of row) {
      // A tower stands on its own; so does a gap.
      if (run.length && (b.x0 - run[run.length - 1].x1 > 4 || Math.abs(b.z1 - b.z0 - (run[0].z1 - run[0].z0)) > Zm(14))) flush();
      run.push(b);
    }
    flush();
  }
  return out;
}

const Zm = (m: number) => m * Z_PER_M;

/** Each kind of neighbourhood seen from far off: its roofs, walls and gardens mixed. */
export const FAR_COLOR: Record<Style, string> = (() => {
  const out = {} as Record<Style, string>;
  for (const [style, st] of Object.entries(STYLES) as [Style, (typeof STYLES)[Style]][]) {
    const roofs = st.gable > 0.3 ? [...FLAT_ROOFS, ...GABLE_ROOFS] : style === "towers" || style === "modern" ? [...st.walls] : FLAT_ROOFS;
    const green = style === "stucco" || style === "victorian" ? ["#8ab868"] : style === "mansion" ? ["#8ab868", "#6a9a50"] : [];
    out[style] = blend([...roofs, ...roofs, ...st.walls, ...green, "#c9c3b6", "#c9c3b6"]);
  }
  return out;
})();

function tree(r: () => number, x: number, y: number, kind: Tree["kind"]): Tree {
  const big = kind === "pine" || kind === "cypress" ? between(r, 0.9, 1.5) : between(r, 0.7, 1.3);
  return { x, y, z: zAt(x, y), r: (kind === "pine" ? 3.2 : kind === "palm" ? 2.6 : 4.2) * big, h: (kind === "pine" ? 16 : kind === "palm" ? 12 : 10) * big, kind, leaf: kind === "cypress" ? "#2f5f32" : kind === "pine" ? "#3f6e3a" : pick(r, LEAVES) };
}

/** Trees for a park, a forest, a hill or a golf course (beaches have none, dunes a little scrub). */
function natureBlock(b: Block, r: () => number) {
  const area = (b.x1 - b.x0) * (b.y1 - b.y0);
  const name = areaAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2)?.name ?? "";
  const per = b.cover === "forest" ? 1 / 170 : b.cover === "park" ? (name.startsWith("Golden Gate") ? 1 / 320 : 1 / 260) : b.cover === "golf" ? 1 / 900 : b.cover === "grass" ? 1 / 1400 : b.cover === "dunes" ? 1 / 900 : 0;
  const count = Math.round(area * per);
  // Golden Gate Park has meadows: clear patches with no trees.
  const meadow = (x: number, y: number) => name.startsWith("Golden Gate") && Math.sin(x / 140) * Math.cos(y / 90) > 0.35;
  for (let k = 0; k < count; k++) {
    const x = between(r, b.x0, b.x1);
    const y = between(r, b.y0, b.y1);
    const here = coverAt(x, y);
    if (here === "water" || here === "city" || here === "village" || meadow(x, y) || nearVillage(x - 4, y - 4, x + 4, y + 4)) continue;
    const kind: Tree["kind"] = b.cover === "dunes" ? "round" : b.cover === "forest" ? (r() < 0.55 ? "pine" : r() < 0.5 ? "cypress" : "round") : r() < 0.25 ? "pine" : r() < 0.08 ? "palm" : "round";
    const t = tree(r, x, y, kind);
    if (b.cover === "dunes") {
      t.r = 1.4;
      t.h = 1.6;
      t.leaf = "#9aa84a";
    }
    b.trees.push(t);
  }
  b.trees.sort((p, q) => p.x + p.y - (q.x + q.y));
}

const kept = new Map<number, Block | null>();

/** The block at grid place (i, j): city, nature, or null (water, the village, or off the map). */
export function blockAt(i: number, j: number): Block | null {
  if (i < 0 || j < 0 || i >= BLOCKS_X || j >= BLOCKS_Y) return null;
  const key = j * BLOCKS_X + i;
  const known = kept.get(key);
  if (known !== undefined) {
    // Keep the most recently used ones.
    kept.delete(key);
    kept.set(key, known);
    return known;
  }
  const made = makeBlock(i, j);
  kept.set(key, made);
  if (kept.size > 8000) kept.delete(kept.keys().next().value!);
  return made;
}

function makeBlock(i: number, j: number): Block | null {
  const gx0 = i * BLOCK_X;
  const gy0 = j * BLOCK_Y;
  const cx = gx0 + BLOCK_X / 2;
  const cy = gy0 + BLOCK_Y / 2;
  // (The Mission round the village is city.)
  const here = coverAt(cx, cy);
  const cover = here === "village" ? "city" : here;
  const corners = (x0: number, y0: number, x1: number, y1: number): Block["corners"] => [zAt(x0, y0), zAt(x1, y0), zAt(x1, y1), zAt(x0, y1)];
  const r = rng(i * 73856093 + j * 19349663 + 7);
  if (cover === "city") {
    const x0 = gx0 + STREET / 2;
    const y0 = gy0 + STREET / 2;
    const x1 = gx0 + BLOCK_X - STREET / 2;
    const y1 = gy0 + BLOCK_Y - STREET / 2;
    const b: Block = { i, j, x0, y0, x1, y1, corners: corners(x0, y0, x1, y1), cover, pave: [], gardens: [], buildings: [], trees: [], masses: [], look: { wall: "#c9c3b6", roof: "#c9c3b6", height: 0 }, top: 0 };
    cityBlock(b, districtAt(cx, cy).style, r);
    return topped(b);
  }
  // Parks and the like have no streets through them: the whole square of the grid.
  const nature = cover === "park" || cover === "forest" || cover === "grass" || cover === "golf" || cover === "dunes";
  if (!nature) return null;
  const b: Block = { i, j, x0: gx0, y0: gy0, x1: gx0 + BLOCK_X, y1: gy0 + BLOCK_Y, corners: corners(gx0, gy0, gx0 + BLOCK_X, gy0 + BLOCK_Y), cover, pave: [], gardens: [], buildings: [], trees: [], masses: [], look: { wall: "#c9c3b6", roof: "#c9c3b6", height: 0 }, top: 0 };
  natureBlock(b, r);
  return topped(b);
}

function topped(b: Block): Block {
  let top = Math.max(...b.corners);
  for (const x of b.buildings) top = Math.max(top, x.z1 + (x.kind === "gable" ? (x.x1 - x.x0) * 0.45 * Z_PER_M : 0));
  for (const t of b.trees) top = Math.max(top, t.z + (t.h + t.r) * Z_PER_M);
  b.top = top;
  return b;
}

/** Counts across the whole city (for the README and tests: it takes a moment). */
export function cityCounts(): { blocks: number; buildings: number; trees: number } {
  let blocks = 0;
  let buildings = 0;
  let trees = 0;
  for (let j = 0; j < BLOCKS_Y; j++)
    for (let i = 0; i < BLOCKS_X; i++) {
      const b = makeBlock(i, j);
      if (!b) continue;
      if (b.cover === "city") blocks++;
      buildings += b.buildings.length;
      trees += b.trees.length;
    }
  return { blocks, buildings, trees };
}

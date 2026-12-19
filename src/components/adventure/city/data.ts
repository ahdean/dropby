/**
 * San Francisco as it really is, for the map (render.ts): every lot from
 * the city's parcel map, every building from its footprints (with the
 * height measured from the air), every street tree, and the measured ground
 * (lib/adventure/sf.ts: Ground). scripts/sf-city.py makes them, into
 * public/sf-city/: the ground in one small file, loaded first, and the lots,
 * buildings and trees in 500 m squares, loaded as the map needs them.
 *
 * The buildings' colours come from their neighbourhood's kind of building
 * (the Sunset's stucco, the Mission's Victorians, downtown's stone and
 * glass), as the public record doesn't say what colour anything is. The
 * village's patch (VILLAGE) takes the place of the lots under it, and the
 * landmarks drawn on their own (City Hall, the Transamerica Pyramid…) take
 * the place of their buildings' plain outlines.
 */
import { COVER_CODES, LANDMARKS, VILLAGE, Z_PER_M, districtAt, groundZ, installGround, realGround, type Ground, type LandmarkId, type Style } from "@/lib/adventure/sf";

/** The data's squares are this many metres across. */
export const DATA_TILE = 500;

// --- Colours ---------------------------------------------------------------------------------------

const STUCCO = ["#f2ead8", "#e8dcc0", "#f4e4c8", "#dfe8ee", "#f2d8d0", "#e0e8d4", "#fbf8f0", "#e8d0b0", "#d8e0e8", "#f0e0a8"];
const VICTORIAN = ["#e8a6b8", "#eed584", "#a8cdea", "#b6dcc2", "#c6bce2", "#efc4a4", "#d97f72", "#82bcae", "#f4f0e0", "#d2e2a6", "#95a9d6", "#d8aad2", "#f4ece0", "#e6dcc8"];
const MANSION = ["#f4efe2", "#e8e2d4", "#d8d0c0", "#c8b8a0", "#a8584a", "#e0d8c8", "#f8f4ec"];
const BRICK = ["#a8584a", "#b8705a", "#c89a7a", "#d8c8a8", "#9a8a7a", "#e0d4bc", "#8a6a5a"];
const CHINA = ["#c8302a", "#e8d8b0", "#3a8a6a", "#f2c94c", "#d8a080", "#f4ece0"];
const GLASS = ["#8aa8c0", "#a8c0d4", "#7a90a8", "#c8d4dc", "#6a8098", "#b8c8d0", "#d8dcd8"];
const STONE = ["#d8d0c0", "#e8e0d0", "#c8bca8", "#b8b0a0", "#d0c4b0", "#e4ddd2", "#a89c8c"];
const WAREHOUSE = ["#8a8a90", "#9a8a78", "#a8644a", "#7a8a98", "#b8b0a0", "#6a7a6a"];
export const FLAT_ROOFS = ["#b8b4ac", "#a8a6a0", "#c8c4bc", "#9a9894", "#d0ccc4", "#8e8c88"];
const LEAVES = ["#4f8a3a", "#5a9a42", "#3f7a32", "#6aa648", "#4a7a3a"];

const WALLS: Record<Style, readonly string[]> = { stucco: STUCCO, victorian: VICTORIAN, mansion: MANSION, midrise: BRICK, chinatown: CHINA, towers: STONE, industrial: WAREHOUSE, modern: [...GLASS, "#f4f4f0", "#e8e0d0"] };

/** What a lot is, from its zoning: homes with gardens, shops and offices, workshops, public land, or open ground (a park, a lake, a beach: drawn as the ground itself). */
export type LotKind = "r" | "c" | "i" | "p" | "o";
export const LOT_COLOR: Record<LotKind, string> = { r: "#8fbd6a", c: "#cdc7ba", i: "#b5b2aa", p: "#d6cdb2", o: "#8fbd6a" };
export const LOT_KIND_NAME: Record<LotKind, string> = { r: "Homes", c: "Shops, offices and flats", i: "Workshops and industry", p: "Public land", o: "Open space" };
/** The streets (the ground between the lots). */
export const STREET_COLOR = "#97948f";

/** The average of some colours. */
export function blend(colors: readonly string[], weights?: readonly number[]): string {
  const sum = [0, 0, 0];
  let total = 0;
  colors.forEach((c, i) => {
    const w = weights ? weights[i] : 1;
    total += w;
    for (let k = 0; k < 3; k++) sum[k] += parseInt(c.slice(1 + k * 2, 3 + k * 2), 16) * w;
  });
  return `#${sum.map((v) => Math.round(v / (total || 1)).toString(16).padStart(2, "0")).join("")}`;
}

/** Each kind of neighbourhood's roofs and walls, mixed: how it looks from far off. */
export const ROOFS_FROM_AFAR: Record<Style, string> = (() => {
  const out = {} as Record<Style, string>;
  for (const [style, walls] of Object.entries(WALLS) as [Style, readonly string[]][]) {
    const roofs = style === "towers" || style === "modern" ? [...walls] : FLAT_ROOFS;
    out[style] = blend([...roofs, ...roofs, ...walls]);
  }
  return out;
})();

// --- Dice ------------------------------------------------------------------------------------------------

export function rng(seed: number) {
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

// --- Listening for data -------------------------------------------------------------------------------------

const listeners = new Set<() => void>();
/** Call `f` whenever more of the city has loaded (returns a function to stop). */
export function onCityData(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}
const tell = () => {
  for (const f of listeners) f();
};

// --- The ground -----------------------------------------------------------------------------------------

/** The ground file (sf-city/base.bin, unzipped): its sizes, then the heights as steps along each row (decimetres), the cover, and the four 20 m grids. */
export function parseGround(bytes: Uint8Array): Ground {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "SFC1") throw new Error("Not a ground file");
  const int = (k: number) => dv.getInt32(4 + k * 4, true);
  const [hn, hstep, cn, cstep, bn, bstep] = [int(0), int(1), int(2), int(3), int(4), int(5)];
  let o = 28;
  const heights = new Float32Array(hn * hn);
  for (let j = 0; j < hn; j++) {
    let v = 0;
    for (let i = 0; i < hn; i++) {
      v += dv.getInt16(o, true);
      o += 2;
      heights[j * hn + i] = v / 10;
    }
  }
  const take = (n: number) => {
    const a = bytes.slice(o, o + n);
    o += n;
    return a;
  };
  const cover = take(cn * cn);
  const built = take(bn * bn);
  const tall = take(bn * bn);
  const yard = take(bn * bn);
  const lots = take(bn * bn);
  if (o > bytes.length) throw new Error("The ground file is cut short");
  return { heights, hn, hstep, cover, cn, cstep, built, tall, yard, lots, bn, bstep };
}

async function gunzip(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

let groundState: "none" | "loading" | "ready" | "failed" = "none";
let groundPromise: Promise<boolean> | null = null;

/** Load the measured ground (once): true if it's in place, false if it couldn't be had (the map then uses the model). */
export function loadGround(): Promise<boolean> {
  groundPromise ??= (async () => {
    groundState = "loading";
    try {
      const res = await fetch("/sf-city/base.bin.gz");
      if (!res.ok) throw new Error(String(res.status));
      let bytes: Uint8Array = new Uint8Array(await res.arrayBuffer());
      // (Some servers unzip it on the way: then it's already plain.)
      if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = await gunzip(bytes);
      installGround(parseGround(bytes));
      groundState = "ready";
      tell();
      return true;
    } catch {
      groundState = "failed";
      tell();
      return false;
    }
  })();
  return groundPromise;
}

/** Whether the ground has loaded (or given up): the map waits for this before drawing. */
export const groundSettled = () => groundState === "ready" || groundState === "failed" || realGround() !== null;

// --- Lots, buildings and trees -----------------------------------------------------------------------------

export interface CityLot {
  /** The Assessor's block and lot number. */
  id: string;
  kind: LotKind;
  zoning: string;
  /** Its address range on the parcel map ("" if it has none). */
  address: string;
  /** How many homes the Assessor's roll has on it. */
  homes: number;
  /** What its land is worth, dollars (0: public land, a park, or no estimate). */
  land: number;
  /** Its outline (one or more parts), as x, y pairs in metres. */
  parts: Float64Array[];
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** The middle of its biggest part. */
  cx: number;
  cy: number;
  /** The data square it's in ("tx_ty"), where its homes are too. */
  tile: string;
  /** Under the village's patch: not drawn. */
  hidden: boolean;
}

export interface CityBuilding {
  lot: CityLot | null;
  /** Its outline, x, y pairs in metres, the same way round as every other (positive area, y south). */
  pts: Float64Array;
  /** Height above the ground, from the air: the middle of its roof, and its highest point (metres). */
  h: number;
  hmax: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** How far forward its front corner is (x + y, metres): what's drawn first. */
  front: number;
  /** Its foundation and its roof (height units). */
  z0: number;
  z1: number;
  wall: string;
  roof: string;
  kind: "flat" | "glass" | "warehouse";
  storeys: number;
  hidden: boolean;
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

export interface CityTile {
  key: string;
  tx: number;
  ty: number;
  lots: CityLot[];
  buildings: CityBuilding[];
  trees: Tree[];
}

/** The tile file's rows: lots [id, kind, zoning, address, homes, parts, land dollars], buildings [lot index, height dm, highest dm, ring], trees [x dm, y dm, size, kind]; rings in decimetres, the first point from the square's corner and each after from the last. */
export interface TileJson {
  lots: [string, LotKind, string, string, number, number[][], number?][];
  bldgs: [number, number, number, number[]][];
  trees: [number, number, number, number][];
}

function ring(code: number[], ox: number, oy: number): Float64Array {
  const out = new Float64Array(code.length);
  let x = 0;
  let y = 0;
  for (let i = 0; i < code.length; i += 2) {
    x += code[i];
    y += code[i + 1];
    out[i] = ox + x / 10;
    out[i + 1] = oy + y / 10;
  }
  return out;
}

function bounds(pts: Float64Array) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i]);
    x1 = Math.max(x1, pts[i]);
    y0 = Math.min(y0, pts[i + 1]);
    y1 = Math.max(y1, pts[i + 1]);
  }
  return { x0, y0, x1, y1 };
}

export function ringArea(pts: Float64Array): number {
  let a = 0;
  const n = pts.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
  }
  return a / 2;
}

function ringCentre(pts: Float64Array): [number, number] {
  const a = ringArea(pts);
  const n = pts.length;
  if (Math.abs(a) < 1e-6) {
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < n; i += 2) {
      sx += pts[i];
      sy += pts[i + 1];
    }
    return [sx / (n / 2), sy / (n / 2)];
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    const f = pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
    cx += (pts[i] + pts[j]) * f;
    cy += (pts[i + 1] + pts[j + 1]) * f;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

/** Is a point inside a ring? */
export function inRing(pts: Float64Array, x: number, y: number): boolean {
  let hit = false;
  const n = pts.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const xi = pts[i];
    const yi = pts[i + 1];
    const xj = pts[j];
    const yj = pts[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** The village's patch, and a street's width round it: the city's lots and buildings stop at it. */
export const VILLAGE_HOLE: [number, number, number, number] = [VILLAGE.x - 18, VILLAGE.y - 18, VILLAGE.x + VILLAGE.w + 18, VILLAGE.y + VILLAGE.h + 18];
const inHole = (x: number, y: number) => x > VILLAGE_HOLE[0] && x < VILLAGE_HOLE[2] && y > VILLAGE_HOLE[1] && y < VILLAGE_HOLE[3];
const overVillage = (b: { x0: number; y0: number; x1: number; y1: number }) => b.x1 > VILLAGE.x && b.x0 < VILLAGE.x + VILLAGE.w && b.y1 > VILLAGE.y && b.y0 < VILLAGE.y + VILLAGE.h;

/** The landmarks drawn on their own, which stand in for their buildings' outlines. */
const LANDMARK_BUILDINGS: LandmarkId[] = ["transamerica", "salesforce", "coit", "ferryBuilding", "cityHall", "windmill", "palaceFineArts", "missionDolores", "oraclePark", "fortPoint", "graceCathedral", "sutroTower", "conservatory", "cliffHouse"];
const LANDMARK_SPOTS = LANDMARKS.filter((l) => LANDMARK_BUILDINGS.includes(l.id));

/** A building's colour, roof and storeys, from its neighbourhood, its lot and its height (the same every time). */
function dress(b: CityBuilding, seed: number) {
  const r = rng(seed);
  const style = districtAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2).style;
  const kind = b.lot?.kind;
  if (kind === "i" || (style === "industrial" && b.h < 14)) {
    b.kind = "warehouse";
    b.wall = pick(r, WAREHOUSE);
    b.roof = pick(r, FLAT_ROOFS);
  } else if (b.h >= 45 || ((style === "towers" || style === "modern") && b.h >= 25)) {
    b.kind = "glass";
    b.wall = r() < 0.55 ? pick(r, GLASS) : pick(r, STONE);
    b.roof = b.wall;
  } else {
    b.kind = "flat";
    const walls = style === "towers" || (b.h > 16 && (style === "victorian" || style === "stucco")) ? (r() < 0.5 ? BRICK : STONE) : WALLS[style];
    b.wall = pick(r, walls);
    b.roof = pick(r, FLAT_ROOFS);
  }
  b.storeys = Math.max(1, Math.round(b.h / (b.kind === "glass" ? 3.8 : b.kind === "warehouse" ? 5 : 3.2)));
}

/** Where a building stands and how high it reaches (height units), on the ground as it is now. */
function stand(b: CityBuilding) {
  let lo = Infinity;
  let hi = -Infinity;
  let sum = 0;
  const n = b.pts.length / 2;
  for (let i = 0; i < b.pts.length; i += 2) {
    const z = groundZ(b.pts[i], b.pts[i + 1]);
    lo = Math.min(lo, z);
    hi = Math.max(hi, z);
    sum += z;
  }
  b.z0 = lo - 2;
  b.z1 = Math.max(sum / n + b.h * Z_PER_M, hi + Math.min(b.h, 3) * Z_PER_M);
}

export function parseTile(j: TileJson, tx: number, ty: number): CityTile {
  const ox = tx * DATA_TILE;
  const oy = ty * DATA_TILE;
  const key = `${tx}_${ty}`;
  const lots: CityLot[] = j.lots.map(([id, kind, zoning, address, homes, codes, land]) => {
    const parts = codes.map((c) => ring(c, ox, oy));
    const b = parts.map(bounds).reduce((a, c) => ({ x0: Math.min(a.x0, c.x0), y0: Math.min(a.y0, c.y0), x1: Math.max(a.x1, c.x1), y1: Math.max(a.y1, c.y1) }));
    const biggest = parts.reduce((a, p) => (Math.abs(ringArea(p)) > Math.abs(ringArea(a)) ? p : a));
    const [cx, cy] = ringCentre(biggest);
    return { id, kind, zoning, address, homes, land: land ?? 0, parts, ...b, cx, cy, tile: key, hidden: inHole(cx, cy) || overVillage(b) };
  });
  const buildings: CityBuilding[] = j.bldgs.map(([li, h, hmax, code], k) => {
    const pts = ring(code, ox, oy);
    const bb = bounds(pts);
    let front = -Infinity;
    for (let i = 0; i < pts.length; i += 2) front = Math.max(front, pts[i] + pts[i + 1]);
    const lot = li >= 0 ? (lots[li] ?? null) : null;
    const [cx, cy] = ringCentre(pts);
    const landmark = LANDMARK_SPOTS.some((l) => l.x > bb.x0 - 2 && l.x < bb.x1 + 2 && l.y > bb.y0 - 2 && l.y < bb.y1 + 2 && inRing(pts, l.x, l.y));
    const b: CityBuilding = { lot, pts, h: h / 10, hmax: hmax / 10, ...bb, front, z0: 0, z1: 0, wall: "", roof: "", kind: "flat", storeys: 1, hidden: (lot?.hidden ?? inHole(cx, cy)) || overVillage(bb) || landmark };
    dress(b, Math.round(cx * 7.3) * 73856093 + Math.round(cy * 7.3) * 19349663 + k);
    stand(b);
    return b;
  });
  const trees: Tree[] = j.trees
    .map(([x, y, size, kind]) => {
      const X = ox + x / 10;
      const Y = oy + y / 10;
      const t: Tree = kind === 2 ? { x: X, y: Y, z: 0, r: 1.6 + size * 0.15, h: 8 + size * 0.9, kind: "palm", leaf: "#5a8a3a" } : { x: X, y: Y, z: 0, r: 0.8 + size * 0.42, h: 3.5 + size * 1.3, kind: kind === 1 ? "pine" : "round", leaf: kind === 1 ? "#3f6e3a" : LEAVES[(Math.round(X * 3) ^ Math.round(Y * 7)) % LEAVES.length] };
      t.z = groundZ(X, Y);
      return t;
    })
    .filter((t) => !inHole(t.x, t.y));
  return { key, tx, ty, lots, buildings, trees };
}

let index: Promise<Set<string> | null> | null = null;
function loadIndex() {
  index ??= fetch("/sf-city/index.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { tiles: string[] } | null) => (j ? new Set(j.tiles) : null))
    .catch(() => null);
  return index;
}
let known: Set<string> | null = null;

const tiles = new Map<string, CityTile | "loading" | "none">();

/** A square of the city if it's loaded (or has nothing in it: an empty square), else null, and it starts loading. */
export function cityTile(tx: number, ty: number): CityTile | "none" | null {
  const key = `${tx}_${ty}`;
  const have = tiles.get(key);
  if (have === "loading") return null;
  if (have) return have;
  if (!groundSettled()) return null;
  if (known && !known.has(key)) {
    tiles.set(key, "none");
    return "none";
  }
  tiles.set(key, "loading");
  void (async () => {
    const list = await loadIndex();
    known = list;
    if (list && !list.has(key)) {
      tiles.set(key, "none");
      tell();
      return;
    }
    try {
      const res = await fetch(`/sf-city/t/${key}.json`);
      if (!res.ok) throw new Error(String(res.status));
      tiles.set(key, parseTile((await res.json()) as TileJson, tx, ty));
    } catch {
      // Not there: try again next time it's wanted.
      tiles.delete(key);
      return;
    }
    // Keep a few hundred squares at most.
    if (tiles.size > 260) for (const k of tiles.keys()) if (tiles.size > 220 && k !== key) tiles.delete(k);
    tell();
  })();
  return null;
}

/** The squares (loaded or empty) covering a rectangle of the map, or null if any is still loading (they all start loading). */
export function cityTilesIn(x0: number, y0: number, x1: number, y1: number): CityTile[] | null {
  const out: CityTile[] = [];
  let ready = true;
  for (let ty = Math.max(0, Math.floor(y0 / DATA_TILE)); ty <= Math.min(29, Math.floor(y1 / DATA_TILE)); ty++)
    for (let tx = Math.max(0, Math.floor(x0 / DATA_TILE)); tx <= Math.min(29, Math.floor(x1 / DATA_TILE)); tx++) {
      const t = cityTile(tx, ty);
      if (t === null) ready = false;
      else if (t !== "none") out.push(t);
    }
  return ready ? out : null;
}

/** The lot (and the building on it, if the point is inside one) at a point of the map, from the squares already loaded. */
export function lotAt(x: number, y: number): { lot: CityLot; building: CityBuilding | null } | null {
  for (let ty = Math.floor((y - 300) / DATA_TILE); ty <= Math.floor((y + 300) / DATA_TILE); ty++)
    for (let tx = Math.floor((x - 300) / DATA_TILE); tx <= Math.floor((x + 300) / DATA_TILE); tx++) {
      const t = tiles.get(`${tx}_${ty}`);
      if (!t || typeof t === "string") continue;
      for (const lot of t.lots) {
        if (lot.hidden || x < lot.x0 || x > lot.x1 || y < lot.y0 || y > lot.y1) continue;
        if (!lot.parts.some((p) => inRing(p, x, y))) continue;
        const building = t.buildings.find((b) => b.lot === lot && !b.hidden && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 && inRing(b.pts, x, y)) ?? null;
        return { lot, building };
      }
    }
  return null;
}

/** Every building loaded near a point (for finding what's under a point on screen). */
export function buildingsNear(x: number, y: number, r: number): CityBuilding[] {
  const out: CityBuilding[] = [];
  for (let ty = Math.floor((y - r) / DATA_TILE) - 1; ty <= Math.floor((y + r) / DATA_TILE) + 1; ty++)
    for (let tx = Math.floor((x - r) / DATA_TILE) - 1; tx <= Math.floor((x + r) / DATA_TILE) + 1; tx++) {
      const t = tiles.get(`${tx}_${ty}`);
      if (!t || typeof t === "string") continue;
      for (const b of t.buildings) if (!b.hidden && b.x1 > x - r && b.x0 < x + r && b.y1 > y - r && b.y0 < y + r) out.push(b);
    }
  return out;
}

/** A lot by its number, if its square is loaded. */
export function lotById(id: string): CityLot | null {
  for (const t of tiles.values()) {
    if (typeof t === "string") continue;
    const lot = t.lots.find((l) => l.id === id);
    if (lot) return lot;
  }
  return null;
}

// --- Parks' and woods' trees ----------------------------------------------------------------------------

const natureKept = new Map<number, Tree[]>();
/** The trees of the parks, woods, golf courses and dunes in a 100 m square (the same every time; the streets' trees are the real ones). */
export function natureTrees(i: number, j: number): Tree[] {
  const key = j * 1000 + i;
  const have = natureKept.get(key);
  if (have) return have;
  const g = realGround();
  const out: Tree[] = [];
  if (g) {
    const r = rng(i * 73856093 + j * 19349663 + 11);
    for (let k = 0; k < 60; k++) {
      const x = (i + r()) * 100;
      const y = (j + r()) * 100;
      const code = g.cover[Math.floor(y / g.cstep) * g.cn + Math.floor(x / g.cstep)] ?? 0;
      const cover = COVER_CODES[code];
      // Trees a square: woods thick, parks open, golf courses and dunes sparse.
      const keep = cover === "forest" ? 1 : cover === "park" ? 0.45 : cover === "golf" ? 0.18 : cover === "grass" ? 0.08 : cover === "dunes" ? 0.15 : 0;
      if (r() >= keep || inHole(x, y)) continue;
      const kind: Tree["kind"] = cover === "dunes" ? "round" : cover === "forest" ? (r() < 0.55 ? "pine" : r() < 0.5 ? "cypress" : "round") : r() < 0.25 ? "pine" : r() < 0.06 ? "palm" : "round";
      const big = kind === "pine" || kind === "cypress" ? between(r, 0.9, 1.5) : between(r, 0.7, 1.3);
      const t: Tree = { x, y, z: groundZ(x, y), r: (kind === "pine" ? 3.2 : kind === "palm" ? 2.6 : 4.2) * big, h: (kind === "pine" ? 16 : kind === "palm" ? 12 : 10) * big, kind, leaf: kind === "cypress" ? "#2f5f32" : kind === "pine" ? "#3f6e3a" : pick(r, LEAVES) };
      if (cover === "dunes") {
        t.r = 1.4;
        t.h = 1.6;
        t.leaf = "#9aa84a";
      }
      out.push(t);
    }
    out.sort((p, q) => p.x + p.y - (q.x + q.y));
  }
  natureKept.set(key, out);
  if (natureKept.size > 6000) natureKept.delete(natureKept.keys().next().value!);
  return out;
}

// --- The city from afar -------------------------------------------------------------------------------------

const COVER_COLOR: Record<(typeof COVER_CODES)[number], string> = {
  water: "#3f86c4",
  city: STREET_COLOR,
  park: "#7cb158",
  forest: "#4f8a3c",
  grass: "#9cb862",
  golf: "#86c063",
  beach: "#e6d7a4",
  dunes: "#ddcb92",
};
export { COVER_COLOR };

type Rgb = [number, number, number];
const rgbOf = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** Each 20 m square's colour from above, at halving sizes (20 m, 40 m, 80 m…): with roofs (for afar) and without (under the blocks of the middle distance). */
let pyramids: { withRoofs: Uint8Array[]; bare: Uint8Array[]; n: number[] } | null = null;
function makePyramids(g: Ground) {
  const n = g.bn;
  const base = (roofs: boolean) => {
    const out = new Uint8Array(n * n * 3);
    const street = rgbOf(STREET_COLOR);
    const yard = rgbOf(LOT_COLOR.r);
    const paved = rgbOf(LOT_COLOR.c);
    const roofCache = new Map<Style, Rgb>();
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * g.bstep;
        const y = (j + 0.5) * g.bstep;
        const code = g.cover[Math.floor(y / g.cstep) * g.cn + Math.floor(x / g.cstep)] ?? 0;
        let c = rgbOf(COVER_COLOR[COVER_CODES[code]]);
        const k = j * n + i;
        if (code === 1) {
          const lots = g.lots[k] / 255;
          const yards = Math.min(lots, g.yard[k] / 255);
          c = [0, 1, 2].map((q) => street[q] * (1 - lots) + yard[q] * yards + paved[q] * (lots - yards)) as Rgb;
        }
        if (roofs && code !== 0 && g.built[k]) {
          const style = districtAt(x, y).style;
          let roof = roofCache.get(style);
          if (!roof) roofCache.set(style, (roof = rgbOf(ROOFS_FROM_AFAR[style])));
          const b = g.built[k] / 255;
          c = [0, 1, 2].map((q) => c[q] * (1 - b) + roof![q] * b) as Rgb;
        }
        out.set([Math.round(c[0]), Math.round(c[1]), Math.round(c[2])], k * 3);
      }
    const levels = [out];
    let m = n;
    while (m > 1) {
      const h = Math.ceil(m / 2);
      const prev = levels[levels.length - 1];
      const next = new Uint8Array(h * h * 3);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < h; i++)
          for (let q = 0; q < 3; q++) {
            let s = 0;
            let c = 0;
            for (const [di, dj] of [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
            ]) {
              const a = i * 2 + di;
              const b = j * 2 + dj;
              if (a < m && b < m) {
                s += prev[(b * m + a) * 3 + q];
                c++;
              }
            }
            next[(j * h + i) * 3 + q] = Math.round(s / c);
          }
      levels.push(next);
      m = h;
    }
    return levels;
  };
  const sizes: number[] = [];
  for (let m = n; ; m = Math.ceil(m / 2)) {
    sizes.push(m);
    if (m === 1) break;
  }
  return { withRoofs: base(true), bare: base(false), n: sizes };
}

/** The colour of the city's ground from above at a point, averaged over a square about `span` metres across (with its roofs, or without), or null before the ground is loaded. */
export function colourFromAbove(x: number, y: number, span: number, roofs: boolean): string | null {
  const g = realGround();
  if (!g) return null;
  pyramids ??= makePyramids(g);
  const level = Math.max(0, Math.min(pyramids.n.length - 1, Math.round(Math.log2(Math.max(1, span / g.bstep)))));
  const m = pyramids.n[level];
  const cell = g.bstep * 2 ** level;
  const i = Math.max(0, Math.min(m - 1, Math.floor(x / cell)));
  const j = Math.max(0, Math.min(m - 1, Math.floor(y / cell)));
  const a = (roofs ? pyramids.withRoofs : pyramids.bare)[level];
  const k = (j * m + i) * 3;
  return `#${[a[k], a[k + 1], a[k + 2]].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** How built-up a 20 m square is: the share under buildings (0–1) and their average height (metres). */
export function builtAt(i: number, j: number): { share: number; height: number } {
  const g = realGround();
  if (!g || i < 0 || j < 0 || i >= g.bn || j >= g.bn) return { share: 0, height: 0 };
  const k = j * g.bn + i;
  return { share: g.built[k] / 255, height: g.tall[k] * 2 };
}

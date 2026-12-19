/**
 * San Francisco, the city round the village, at true scale: a tile of the
 * village is a metre, so the city is about eleven kilometres across, with
 * the Pacific to the west and the Bay to the north and east. This file is
 * its geography:
 *
 *  - the ground as measured (Ground: the shore, the lakes, the height of
 *    every 20 m from the air, and what covers it), loaded from the public
 *    record by components/adventure/city/data.ts; until then (and in tests
 *    that don't load it), a rough model of the coastline and the hills at
 *    their real heights;
 *  - heights drawn a little steeper than life (HILL_SCALE), so the hills
 *    show at the map's angle;
 *  - the parks' and the neighbourhoods' names, and each neighbourhood's
 *    kind of building (the Sunset's stucco, the Mission's Victorians…), for
 *    colouring the real buildings;
 *  - the landmarks, each on its real building.
 *
 * The city's lots and buildings are the real ones, from the city's parcel
 * map and building footprints (city/data.ts). The village stands in the
 * Mission, on ground kept flat for it (VILLAGE).
 *
 * Coordinates: metres east (x) and south (y) of a corner in the Pacific
 * north-west of Lands End (37.835° N, 122.520° W).
 */

// --- Where things are ---------------------------------------------------------------------

const LON0 = -122.52;
const LAT0 = 37.835;
const M_PER_LON = 87_970;
const M_PER_LAT = 111_000;

/** A longitude and latitude as metres east and south of the map's corner. */
export const at = (lon: number, lat: number): [number, number] => [(lon - LON0) * M_PER_LON, (LAT0 - lat) * M_PER_LAT];

/** The map: a square of 15 km, the city in the middle of it with water round. */
export const MAP_W = 15_000;
export const MAP_H = 15_000;

/** Height units (the lot renderer's) to a metre: a storey of about 3 m is a wall 20 units high. */
export const Z_PER_M = 7;
/** Hills are drawn this much steeper than they are, so they show at the map's angle. */
export const HILL_SCALE = 1.8;

// --- The shore ---------------------------------------------------------------------------------

type LonLat = [number, number];
const poly = (pts: LonLat[]): [number, number][] => pts.map(([lon, lat]) => at(lon, lat));

/** The city's shore, clockwise from Fort Point (under the Golden Gate Bridge). */
const SHORE = poly([
  [-122.4775, 37.8105],
  [-122.4762, 37.8075],
  [-122.4655, 37.8055],
  [-122.4600, 37.8062],
  [-122.4500, 37.8068],
  [-122.4420, 37.8072],
  [-122.4360, 37.8078],
  [-122.4300, 37.8072],
  [-122.4268, 37.8090],
  [-122.4220, 37.8083],
  [-122.4160, 37.8090],
  [-122.4090, 37.8095],
  [-122.4040, 37.8075],
  [-122.3990, 37.8050],
  [-122.3950, 37.8010],
  [-122.3925, 37.7960],
  [-122.3895, 37.7915],
  [-122.3875, 37.7870],
  [-122.3880, 37.7815],
  [-122.3870, 37.7770],
  [-122.3858, 37.7720],
  [-122.3850, 37.7650],
  [-122.3835, 37.7590],
  [-122.3838, 37.7530],
  [-122.3850, 37.7475],
  [-122.3808, 37.7440],
  [-122.3765, 37.7395],
  [-122.3700, 37.7360],
  [-122.3620, 37.7340],
  [-122.3565, 37.7300],
  [-122.3575, 37.7255],
  [-122.3660, 37.7240],
  [-122.3720, 37.7215],
  [-122.3745, 37.7165],
  [-122.3790, 37.7125],
  [-122.3860, 37.7100],
  [-122.3930, 37.7083],
  // The county line, west to the ocean.
  [-122.4050, 37.7080],
  [-122.4400, 37.7080],
  [-122.4700, 37.7080],
  [-122.5020, 37.7080],
  // Ocean Beach, north to the Cliff House.
  [-122.5045, 37.7160],
  [-122.5058, 37.7260],
  [-122.5068, 37.7360],
  [-122.5085, 37.7480],
  [-122.5098, 37.7590],
  [-122.5110, 37.7700],
  [-122.5130, 37.7770],
  [-122.5140, 37.7800],
  // Lands End and Sea Cliff, round to Baker Beach.
  [-122.5100, 37.7845],
  [-122.5050, 37.7880],
  [-122.4985, 37.7880],
  [-122.4920, 37.7885],
  [-122.4860, 37.7905],
  [-122.4838, 37.7950],
  [-122.4840, 37.8010],
  [-122.4820, 37.8060],
  [-122.4790, 37.8095],
]);

/** The islands in the Bay. */
const ISLANDS = [
  poly([
    [-122.4255, 37.8285],
    [-122.4210, 37.8290],
    [-122.4200, 37.8255],
    [-122.4245, 37.8250],
  ]),
  // Treasure Island (flat, made for the 1939 fair) and Yerba Buena Island.
  poly([
    [-122.3770, 37.8290],
    [-122.3640, 37.8290],
    [-122.3640, 37.8180],
    [-122.3700, 37.8160],
    [-122.3770, 37.8175],
  ]),
  poly([
    [-122.3700, 37.8130],
    [-122.3610, 37.8135],
    [-122.3585, 37.8080],
    [-122.3660, 37.8060],
    [-122.3715, 37.8090],
  ]),
];

/** Lakes, as ellipses: the middle, and half their width and length (metres). */
const LAKES: { lon: number; lat: number; rx: number; ry: number; name: string }[] = [
  { lon: -122.4935, lat: 37.7305, rx: 480, ry: 300, name: "Lake Merced" },
  { lon: -122.4965, lat: 37.7215, rx: 380, ry: 380, name: "Lake Merced" },
  { lon: -122.4752, lat: 37.7688, rx: 150, ry: 100, name: "Stow Lake" },
  { lon: -122.4932, lat: 37.7710, rx: 80, ry: 45, name: "Spreckels Lake" },
  { lon: -122.4690, lat: 37.7880, rx: 70, ry: 40, name: "Mountain Lake" },
  { lon: -122.4880, lat: 37.7362, rx: 60, ry: 40, name: "Pine Lake" },
];

function inside(pts: [number, number][], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const lakeAt = (x: number, y: number) =>
  LAKES.find((l) => {
    const [cx, cy] = at(l.lon, l.lat);
    return ((x - cx) / l.rx) ** 2 + ((y - cy) / l.ry) ** 2 < 1;
  });

/** Is there land here (not the ocean, the Bay or a lake)? */
export function isLand(x: number, y: number): boolean {
  if (REAL) return coverCode(REAL, x, y) !== 0;
  if (inside(SHORE, x, y)) return !lakeAt(x, y);
  return ISLANDS.some((p) => inside(p, x, y));
}

// --- The ground's height -------------------------------------------------------------------

/** A hill: where its top is, how high, and how far its slopes reach. */
interface Hill {
  lon: number;
  lat: number;
  /** Metres: the top's height above the ground round about (negative for a valley)… */
  h: number;
  /** …or its real height above the sea, which the hill is fitted to. */
  top?: number;
  /** Metres: how far out its slopes go. */
  r: number;
  name?: string;
}

const HILLS: Hill[] = [
  // The middle of the city: Twin Peaks, Mount Sutro and Mount Davidson, on one broad mass.
  { lon: -122.4505, lat: 37.7480, h: 120, r: 1700 },
  { lon: -122.4476, lat: 37.7540, h: 160, top: 282, r: 520, name: "Twin Peaks" },
  { lon: -122.4470, lat: 37.7502, h: 150, top: 275, r: 520, name: "Twin Peaks" },
  { lon: -122.4570, lat: 37.7585, h: 175, top: 277, r: 600, name: "Mount Sutro" },
  { lon: -122.4540, lat: 37.7385, h: 165, top: 282, r: 650, name: "Mount Davidson" },
  { lon: -122.4640, lat: 37.7480, h: 70, r: 600 },
  { lon: -122.4370, lat: 37.7425, h: 110, top: 205, r: 600, name: "Diamond Heights" },
  { lon: -122.4410, lat: 37.7400, h: -60, r: 300 },
  { lon: -122.4480, lat: 37.7600, h: 60, r: 260 },
  { lon: -122.4410, lat: 37.7685, h: 110, top: 175, r: 340, name: "Buena Vista Park" },
  { lon: -122.4385, lat: 37.7650, h: 80, top: 155, r: 230, name: "Corona Heights" },
  // The north: Pacific Heights' ridge, Nob, Russian and Telegraph Hills.
  { lon: -122.4450, lat: 37.7915, h: 95, r: 520 },
  { lon: -122.4330, lat: 37.7920, h: 100, top: 112, r: 520, name: "Pacific Heights" },
  { lon: -122.4210, lat: 37.7915, h: 85, r: 460 },
  { lon: -122.4130, lat: 37.7925, h: 100, top: 115, r: 430, name: "Nob Hill" },
  { lon: -122.4185, lat: 37.8010, h: 80, top: 90, r: 380, name: "Russian Hill" },
  { lon: -122.4058, lat: 37.8025, h: 80, top: 87, r: 280, name: "Telegraph Hill" },
  { lon: -122.4520, lat: 37.7790, h: 60, top: 85, r: 320, name: "Lone Mountain" },
  { lon: -122.3920, lat: 37.7860, h: 25, r: 260, name: "Rincon Hill" },
  // The west: the Presidio's hills, Lands End's cliffs, and the Sunset rising inland.
  { lon: -122.4650, lat: 37.7950, h: 80, r: 1000 },
  { lon: -122.5000, lat: 37.7850, h: 60, r: 700 },
  { lon: -122.5100, lat: 37.7785, h: 40, r: 260 },
  { lon: -122.5020, lat: 37.7150, h: 40, r: 600 },
  // The south and east: Bernal, Potrero, McLaren Park, Bayview and Hunters Point.
  { lon: -122.4150, lat: 37.7435, h: 110, top: 133, r: 470, name: "Bernal Heights" },
  { lon: -122.3980, lat: 37.7590, h: 80, top: 90, r: 560, name: "Potrero Hill" },
  { lon: -122.4200, lat: 37.7200, h: 120, top: 160, r: 950, name: "McLaren Park" },
  { lon: -122.4300, lat: 37.7140, h: 60, r: 800 },
  { lon: -122.3910, lat: 37.7150, h: 110, top: 130, r: 420, name: "Bayview Hill" },
  { lon: -122.3780, lat: 37.7300, h: 50, r: 520 },
  // Yerba Buena Island is steep.
  { lon: -122.3655, lat: 37.8100, h: 100, top: 105, r: 420, name: "Yerba Buena Island" },
];

const HILLS_AT = HILLS.map((h) => ({ ...h, xy: at(h.lon, h.lat) }));

const [BEACH_X] = at(-122.5085, 37.75);
const [BAY_X] = at(-122.39, 37.78);

/**
 * The lie of the land under the hills: up gently from Ocean Beach to about
 * 60 m across the Sunset and the Richmond, then down again east of the
 * middle to a few metres along the Bay.
 */
function baseHeight(x: number): number {
  const rise = Math.max(0, Math.min(1, (x - BEACH_X) / 4000));
  const fall = Math.max(0, Math.min(1, (x - (BEACH_X + 4800)) / (BAY_X - BEACH_X - 4800)));
  return 4 + 56 * Math.sin((rise * Math.PI) / 2) * (1 - fall) + 6 * (1 - fall);
}

const bumps = (x: number, y: number) => {
  let h = 0;
  for (const hill of HILLS_AT) {
    const d2 = ((x - hill.xy[0]) ** 2 + (y - hill.xy[1]) ** 2) / (hill.r * hill.r);
    if (d2 < 4) h += hill.h * Math.exp(-2.2 * d2);
  }
  return h;
};

// Fit the named hills to their real heights: raise or lower each until its top is right (a few rounds, as they overlap).
for (let round = 0; round < 8; round++)
  for (const hill of HILLS_AT) if (hill.top !== undefined) hill.h += 0.8 * (hill.top - (baseHeight(hill.xy[0]) + bumps(hill.xy[0], hill.xy[1])));

/** The ground's height in metres before the shore and the village have their say. */
function rawHeight(x: number, y: number): number {
  return Math.max(2, baseHeight(x) + bumps(x, y));
}

/** The village's ground: kept flat, at the height the Mission has there (VILLAGE). */
const VILLAGE_FLAT = 14;

/** How the village's flat ground meets the city's: the same within its patch, blended back to the real ground over 160 m. */
function flattened(x: number, y: number, h: number): number {
  const v = VILLAGE;
  const dx = Math.max(v.x - x, 0, x - (v.x + v.w));
  const dy = Math.max(v.y - y, 0, y - (v.y + v.h));
  const out = Math.hypot(dx, dy);
  if (out >= 160) return h;
  const k = out / 160;
  return VILLAGE_FLAT * (1 - k * k) + h * k * k;
}

// --- The ground as measured -----------------------------------------------------------------------

/**
 * The real ground, from the public record (scripts/sf-city.py; loaded by
 * components/adventure/city/data.ts): the height measured from the air
 * (USGS), the shore, and what covers it (parks, woods, beaches, lakes), with
 * how built-up each 20 m square is, for the map from afar. Until it's
 * loaded (and in tests that don't load it), the ground is the rough model
 * below, worked out from the hills' real heights.
 */
export interface Ground {
  /** Heights (metres) at points `hstep` metres apart, `hn` × `hn` from the map's corner. */
  heights: Float32Array;
  hn: number;
  hstep: number;
  /** What covers each `cstep`-metre square (an index into COVER_CODES), `cn` × `cn`. */
  cover: Uint8Array;
  cn: number;
  cstep: number;
  /** Each `bstep`-metre square, `bn` × `bn`: how much is under buildings (0–255), their average height (2 m units), and how much is garden lots and lots of any kind (0–255). */
  built: Uint8Array;
  tall: Uint8Array;
  yard: Uint8Array;
  lots: Uint8Array;
  bn: number;
  bstep: number;
}

export const COVER_CODES = ["water", "city", "park", "forest", "grass", "golf", "beach", "dunes"] as const;

let REAL: Ground | null = null;

/** Put the measured ground in place of the model (the village's patch flattened into it). */
export function installGround(g: Ground) {
  for (let j = 0; j < g.hn; j++)
    for (let i = 0; i < g.hn; i++) {
      const k = j * g.hn + i;
      g.heights[k] = flattened(i * g.hstep, j * g.hstep, g.heights[k]);
    }
  REAL = g;
}

/** The measured ground, once it's loaded. */
export const realGround = (): Ground | null => REAL;

/** The cover code of the 10 m square at a point (measured ground only). */
function coverCode(g: Ground, x: number, y: number): number {
  const i = Math.floor(x / g.cstep);
  const j = Math.floor(y / g.cstep);
  if (i < 0 || j < 0 || i >= g.cn || j >= g.cn) return 0;
  return g.cover[j * g.cn + i];
}

/** The grid the heights are kept on (metres a cell). */
const GRID = 30;
const GW = Math.ceil(MAP_W / GRID) + 1;
const GH = Math.ceil(MAP_H / GRID) + 1;
let HEIGHTS: Float32Array | null = null;
let LAND: Uint8Array | null = null;

/** The land and heights, worked out once: land falls away to the water at the shore, and the village's ground is flat. */
function grids() {
  if (HEIGHTS && LAND) return { heights: HEIGHTS, land: LAND };
  const land = new Uint8Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) land[j * GW + i] = isLand(i * GRID, j * GRID) ? 1 : 0;
  // How far inland each point is (a few cells' blur of the land), so slopes come down to the water.
  const R = 5;
  const sums = new Float32Array(GW * GH);
  const tmp = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) {
    let acc = 0;
    for (let i = -R; i < GW + R; i++) {
      const add = i + R < GW ? land[j * GW + Math.min(GW - 1, Math.max(0, i + R))] : 0;
      const sub = i - R - 1 >= 0 ? land[j * GW + Math.min(GW - 1, i - R - 1)] : 0;
      acc += add - sub;
      if (i >= 0 && i < GW) tmp[j * GW + i] = acc;
    }
  }
  for (let i = 0; i < GW; i++) {
    let acc = 0;
    for (let j = -R; j < GH + R; j++) {
      const add = j + R < GH ? tmp[Math.min(GH - 1, Math.max(0, j + R)) * GW + i] : 0;
      const sub = j - R - 1 >= 0 ? tmp[Math.min(GH - 1, j - R - 1) * GW + i] : 0;
      acc += add - sub;
      if (j >= 0 && j < GH) sums[j * GW + i] = acc / ((2 * R + 1) * (2 * R + 1));
    }
  }
  const heights = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++)
    for (let i = 0; i < GW; i++) {
      const x = i * GRID;
      const y = j * GRID;
      const k = j * GW + i;
      if (!land[k]) continue;
      const shore = Math.min(1, sums[k] * 1.6);
      // The village's ground, and a little round it, is flat.
      heights[k] = flattened(x, y, rawHeight(x, y) * shore * shore);
    }
  HEIGHTS = heights;
  LAND = land;
  return { heights, land };
}

/** The ground's height in metres (0 on the water). */
export function heightAt(x: number, y: number): number {
  if (REAL) {
    const g = REAL;
    const gx = Math.max(0, Math.min(g.hn - 1.001, x / g.hstep));
    const gy = Math.max(0, Math.min(g.hn - 1.001, y / g.hstep));
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    const fx = gx - i;
    const fy = gy - j;
    const n = g.hn;
    const h = g.heights;
    return h[j * n + i] * (1 - fx) * (1 - fy) + h[j * n + i + 1] * fx * (1 - fy) + h[(j + 1) * n + i] * (1 - fx) * fy + h[(j + 1) * n + i + 1] * fx * fy;
  }
  const { heights } = grids();
  const gx = Math.max(0, Math.min(GW - 1.001, x / GRID));
  const gy = Math.max(0, Math.min(GH - 1.001, y / GRID));
  const i = Math.floor(gx);
  const j = Math.floor(gy);
  const fx = gx - i;
  const fy = gy - j;
  const a = heights[j * GW + i];
  const b = heights[j * GW + i + 1];
  const c = heights[(j + 1) * GW + i];
  const d = heights[(j + 1) * GW + i + 1];
  return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy;
}

/** The ground's height in the map's height units (hills drawn HILL_SCALE times steeper). */
export const groundZ = (x: number, y: number) => heightAt(x, y) * Z_PER_M * HILL_SCALE;

/** Land on the height grid (quicker than isLand, for drawing). */
export function landAt(x: number, y: number): boolean {
  if (REAL) return coverCode(REAL, x, y) !== 0;
  const { land } = grids();
  const i = Math.round(Math.max(0, Math.min(GW - 1, x / GRID)));
  const j = Math.round(Math.max(0, Math.min(GH - 1, y / GRID)));
  return land[j * GW + i] === 1;
}

// --- The village -------------------------------------------------------------------------------

/**
 * Where the village stands: in the Mission, two blocks east of Dolores Park
 * and Mission Dolores (where the city began in 1776), its corner at Valencia
 * and 18th. Its 10 × 10 lots, with the roads between them, fill a patch
 * 340 × 280 m, placed so its edges run down the middle of real streets: it
 * takes the place of whole blocks, and no real building is cut in two.
 */
export const VILLAGE = { x: 8605, y: 8152, w: 340, h: 280, z: VILLAGE_FLAT * Z_PER_M * HILL_SCALE };

// --- What covers the ground ------------------------------------------------------------------

export type Cover = "water" | "city" | "park" | "forest" | "grass" | "golf" | "beach" | "dunes" | "village";

interface Area {
  kind: Exclude<Cover, "water" | "city" | "village">;
  name: string;
  blurb: string;
  /** A rectangle (west, north, east, south) or an ellipse (middle and half-sizes in metres). */
  rect?: [number, number, number, number];
  ellipse?: { lon: number; lat: number; rx: number; ry: number };
}

const AREAS: Area[] = [
  { kind: "park", name: "Golden Gate Park", blurb: "Three miles of meadows, woods and lakes, planted on sand dunes from the 1870s: a fifth bigger than New York's Central Park.", rect: [-122.511, 37.7735, -122.4535, 37.766] },
  { kind: "park", name: "The Panhandle", blurb: "Golden Gate Park's narrow handle, a block wide and eight long, lined with old eucalyptus.", rect: [-122.4535, 37.7735, -122.4385, 37.7716] },
  { kind: "forest", name: "The Presidio", blurb: "A Spanish fort from 1776, then an army post for two centuries, now a park of cypress and eucalyptus woods.", rect: [-122.4835, 37.8075, -122.447, 37.7885] },
  { kind: "grass", name: "Crissy Field", blurb: "An old airfield on the Bay, now a beach and a meadow facing the Golden Gate.", rect: [-122.465, 37.8075, -122.447, 37.8045] },
  { kind: "forest", name: "Lands End and Lincoln Park", blurb: "Wild cliffs at the city's north-west corner, with a coastal trail, a golf course and the ruins of the Sutro Baths.", rect: [-122.5135, 37.7885, -122.4925, 37.7795] },
  { kind: "forest", name: "Mount Sutro", blurb: "A cloud forest of eucalyptus on a hill 277 m high, beside the Sutro Tower.", ellipse: { lon: -122.4575, lat: 37.7585, rx: 480, ry: 380 } },
  { kind: "grass", name: "Twin Peaks", blurb: "Two grassy hills about 280 m high near the middle of the city, with views all round.", ellipse: { lon: -122.4475, lat: 37.752, rx: 380, ry: 560 } },
  { kind: "forest", name: "Mount Davidson", blurb: "The city's highest point, 282 m, under a forest of eucalyptus.", ellipse: { lon: -122.454, lat: 37.7385, rx: 330, ry: 300 } },
  { kind: "grass", name: "Glen Canyon Park", blurb: "A wild canyon with a creek and rocky outcrops, in the middle of the city.", ellipse: { lon: -122.441, lat: 37.7405, rx: 220, ry: 420 } },
  { kind: "forest", name: "McLaren Park", blurb: "The city's second-biggest park: woods, meadows and a reservoir on the hills of the south-east.", ellipse: { lon: -122.42, lat: 37.7195, rx: 900, ry: 560 } },
  { kind: "grass", name: "Bernal Heights Park", blurb: "A bald, grassy hilltop loved by dogs and kite-flyers.", ellipse: { lon: -122.415, lat: 37.7435, rx: 300, ry: 200 } },
  { kind: "forest", name: "Buena Vista Park", blurb: "The city's oldest park (1867): a steep wooded hill above the Haight.", ellipse: { lon: -122.441, lat: 37.7685, rx: 230, ry: 210 } },
  { kind: "grass", name: "Corona Heights", blurb: "A rocky red hilltop with a view down Market Street.", ellipse: { lon: -122.4385, lat: 37.765, rx: 130, ry: 120 } },
  { kind: "grass", name: "Alamo Square", blurb: "A hilltop park facing the Painted Ladies, a row of Victorian houses painted bright colours.", ellipse: { lon: -122.4345, lat: 37.7765, rx: 110, ry: 95 } },
  { kind: "grass", name: "Dolores Park", blurb: "A sloping, sunny park by Mission Dolores, the city's oldest building (1791).", ellipse: { lon: -122.427, lat: 37.7596, rx: 140, ry: 95 } },
  { kind: "grass", name: "Lafayette Park", blurb: "A hilltop park in Pacific Heights.", ellipse: { lon: -122.4275, lat: 37.7915, rx: 110, ry: 90 } },
  { kind: "grass", name: "Alta Plaza", blurb: "A park of terraced lawns on top of Pacific Heights.", ellipse: { lon: -122.437, lat: 37.791, rx: 110, ry: 90 } },
  { kind: "forest", name: "Stern Grove", blurb: "A eucalyptus grove in a valley, with free concerts every summer since 1938.", ellipse: { lon: -122.4775, lat: 37.7352, rx: 480, ry: 130 } },
  { kind: "golf", name: "The golf courses round Lake Merced", blurb: "Golf courses and paths round the lake in the city's south-west corner.", rect: [-122.504, 37.7365, -122.48, 37.709] },
  { kind: "dunes", name: "Fort Funston", blurb: "Sand dunes on cliffs above the ocean, where hang-gliders take off.", rect: [-122.5055, 37.7235, -122.498, 37.709] },
  { kind: "grass", name: "Candlestick Point", blurb: "A windy point on the Bay where the Giants and the 49ers once played.", ellipse: { lon: -122.38, lat: 37.7125, rx: 600, ry: 300 } },
  { kind: "forest", name: "Bayview Hill", blurb: "A wooded hill above the Bay in the south-east of the city.", ellipse: { lon: -122.391, lat: 37.715, rx: 330, ry: 260 } },
  { kind: "grass", name: "Fort Mason", blurb: "An old army post on the Bay, now piers, galleries and a great meadow.", ellipse: { lon: -122.4305, lat: 37.8055, rx: 260, ry: 120 } },
  { kind: "grass", name: "Alcatraz Island", blurb: "A rock in the Bay with the West Coast's first lighthouse and a famous old prison, now a park of gardens and seabirds.", ellipse: { lon: -122.4229, lat: 37.8267, rx: 330, ry: 200 } },
  { kind: "forest", name: "Yerba Buena Island", blurb: "A wooded island in the middle of the Bay Bridge, with a tunnel through it.", ellipse: { lon: -122.3655, lat: 37.8105, rx: 700, ry: 520 } },
];

const AREAS_AT = AREAS.map((a) => {
  if (a.rect) {
    const [x0, y0] = at(a.rect[0], a.rect[1]);
    const [x1, y1] = at(a.rect[2], a.rect[3]);
    return { ...a, test: (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1 };
  }
  const e = a.ellipse!;
  const [cx, cy] = at(e.lon, e.lat);
  return { ...a, test: (x: number, y: number) => ((x - cx) / e.rx) ** 2 + ((y - cy) / e.ry) ** 2 < 1 };
});

/** The park (or beach, or forest) here, if any. */
export const areaAt = (x: number, y: number) => AREAS_AT.find((a) => a.test(x, y)) ?? null;

const [OCEAN_BEACH_X] = at(-122.5052, 37.75);

/** What covers the ground at a point. */
export function coverAt(x: number, y: number): Cover {
  const v = VILLAGE;
  if (x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h) return "village";
  if (REAL) return COVER_CODES[coverCode(REAL, x, y)] ?? "water";
  if (!landAt(x, y)) return "water";
  const a = areaAt(x, y);
  if (a) return a.kind;
  // Ocean Beach: a strip of sand down the city's west side.
  if (x < OCEAN_BEACH_X + 140 && y > 5000 && !landAt(x - 160, y)) return "beach";
  return "city";
}

// --- Neighbourhoods ----------------------------------------------------------------------------

/** The kinds of building a neighbourhood has. */
export type Style = "stucco" | "victorian" | "mansion" | "midrise" | "towers" | "industrial" | "modern" | "chinatown";

interface District {
  name: string;
  lon: number;
  lat: number;
  style: Style;
  blurb: string;
}

export const DISTRICTS: District[] = [
  { name: "The Outer Richmond", lon: -122.495, lat: 37.778, style: "stucco", blurb: "Foggy streets of stucco houses by the ocean, and some of the city's best dim sum." },
  { name: "The Inner Richmond", lon: -122.468, lat: 37.78, style: "stucco", blurb: "Clement Street's shops and the houses between the Presidio and the park." },
  { name: "Sea Cliff", lon: -122.49, lat: 37.786, style: "mansion", blurb: "Big houses on the cliffs above Baker Beach, looking out at the Golden Gate." },
  { name: "Presidio Heights", lon: -122.452, lat: 37.789, style: "mansion", blurb: "Grand old houses beside the Presidio's woods." },
  { name: "The Marina", lon: -122.438, lat: 37.802, style: "victorian", blurb: "Built on land made from the rubble of the 1906 earthquake, by the Bay and Fort Mason." },
  { name: "Cow Hollow", lon: -122.437, lat: 37.797, style: "victorian", blurb: "Once dairy farms; now Union Street's shops in old houses." },
  { name: "Pacific Heights", lon: -122.433, lat: 37.791, style: "mansion", blurb: "Mansions along a ridge with views of the Bay." },
  { name: "Russian Hill", lon: -122.418, lat: 37.8, style: "victorian", blurb: "Steep streets, cable cars and Lombard Street's crooked block." },
  { name: "North Beach", lon: -122.409, lat: 37.8005, style: "chinatown", blurb: "Little Italy: cafés, bakeries and the Beat poets' bookshop." },
  { name: "Telegraph Hill", lon: -122.404, lat: 37.8015, style: "victorian", blurb: "Cottages and stairways climbing to Coit Tower, with wild parrots in the gardens." },
  { name: "Chinatown", lon: -122.4065, lat: 37.7945, style: "chinatown", blurb: "The oldest Chinatown in North America (1848), packed with shops and temples." },
  { name: "Nob Hill", lon: -122.414, lat: 37.7925, style: "midrise", blurb: "Grand hotels and Grace Cathedral on top of the hill the cable cars climb." },
  { name: "The Financial District", lon: -122.4, lat: 37.793, style: "towers", blurb: "Downtown's towers, from the Transamerica Pyramid to the Salesforce Tower." },
  { name: "The Tenderloin", lon: -122.414, lat: 37.784, style: "midrise", blurb: "Dense blocks of old apartment hotels between Union Square and City Hall." },
  { name: "Civic Center", lon: -122.418, lat: 37.779, style: "midrise", blurb: "City Hall's golden dome, the opera house and the library." },
  { name: "South of Market", lon: -122.403, lat: 37.779, style: "midrise", blurb: "Old warehouses turned into offices and homes, between downtown and the ballpark." },
  { name: "Mission Bay", lon: -122.392, lat: 37.771, style: "modern", blurb: "New towers, labs and a hospital on what were railyards." },
  { name: "Western Addition", lon: -122.432, lat: 37.781, style: "victorian", blurb: "Rows of Victorian houses round Alamo Square, and Japantown." },
  { name: "Hayes Valley", lon: -122.4245, lat: 37.7765, style: "victorian", blurb: "Boutiques and Victorian houses by Patricia's Green." },
  { name: "The Haight", lon: -122.447, lat: 37.7695, style: "victorian", blurb: "The heart of 1967's Summer of Love, in grand Victorian houses." },
  { name: "Cole Valley", lon: -122.45, lat: 37.765, style: "victorian", blurb: "A village of cafés under Mount Sutro." },
  { name: "The Castro", lon: -122.435, lat: 37.761, style: "victorian", blurb: "A neighbourhood of rainbow flags and the Castro Theatre." },
  { name: "Noe Valley", lon: -122.433, lat: 37.75, style: "victorian", blurb: "A sunny valley of family houses below Twin Peaks." },
  { name: "The Mission", lon: -122.418, lat: 37.758, style: "victorian", blurb: "The sunniest neighbourhood, with murals, taquerias and Mission Dolores." },
  { name: "Potrero Hill", lon: -122.4, lat: 37.758, style: "victorian", blurb: "A sunny hill of houses with views of downtown and the Bay." },
  { name: "Dogpatch", lon: -122.389, lat: 37.759, style: "industrial", blurb: "Old shipyard workers' cottages and warehouses by the Bay." },
  { name: "Bernal Heights", lon: -122.415, lat: 37.739, style: "victorian", blurb: "Small houses on steep streets round a bald hilltop." },
  { name: "Glen Park", lon: -122.433, lat: 37.734, style: "stucco", blurb: "A village by a wild canyon." },
  { name: "Diamond Heights", lon: -122.442, lat: 37.744, style: "stucco", blurb: "Houses on a high ridge, built in the 1960s." },
  { name: "Forest Hill and West Portal", lon: -122.466, lat: 37.743, style: "mansion", blurb: "Leafy streets of big houses on the hills." },
  { name: "The Inner Sunset", lon: -122.465, lat: 37.762, style: "stucco", blurb: "Shops and houses south of Golden Gate Park, by the university's hospital." },
  { name: "The Outer Sunset", lon: -122.495, lat: 37.755, style: "stucco", blurb: "Long, straight avenues of pastel stucco houses running down to Ocean Beach." },
  { name: "Parkside", lon: -122.485, lat: 37.74, style: "stucco", blurb: "Quiet streets of stucco houses by Stern Grove." },
  { name: "St Francis Wood", lon: -122.469, lat: 37.735, style: "mansion", blurb: "A garden suburb of grand houses from the 1910s." },
  { name: "Ingleside", lon: -122.455, lat: 37.722, style: "stucco", blurb: "Houses on curving streets, where a racetrack once was." },
  { name: "The Excelsior", lon: -122.43, lat: 37.722, style: "stucco", blurb: "A working neighbourhood of small houses on gentle hills." },
  { name: "Visitacion Valley", lon: -122.408, lat: 37.715, style: "stucco", blurb: "A valley of houses by McLaren Park." },
  { name: "Bayview", lon: -122.392, lat: 37.733, style: "industrial", blurb: "Workshops, houses and Third Street's light rail, by the Bay." },
  { name: "Hunters Point", lon: -122.372, lat: 37.728, style: "industrial", blurb: "An old naval shipyard on a point in the Bay." },
  { name: "Lakeshore", lon: -122.484, lat: 37.725, style: "stucco", blurb: "Houses and a college by Lake Merced." },
  { name: "Treasure Island", lon: -122.37, lat: 37.823, style: "industrial", blurb: "Built from Bay mud for the 1939 World's Fair, then a Navy base." },
];

const DISTRICTS_AT = DISTRICTS.map((d) => ({ ...d, xy: at(d.lon, d.lat) }));

/** The neighbourhood a point is in (the nearest). */
export function districtAt(x: number, y: number) {
  let best = DISTRICTS_AT[0];
  let bd = Infinity;
  for (const d of DISTRICTS_AT) {
    const e = (x - d.xy[0]) ** 2 + (y - d.xy[1]) ** 2;
    if (e < bd) {
      bd = e;
      best = d;
    }
  }
  return best;
}

// --- Landmarks ---------------------------------------------------------------------------------

export type LandmarkId =
  | "goldenGate"
  | "bayBridge"
  | "alcatraz"
  | "transamerica"
  | "salesforce"
  | "coit"
  | "sutroTower"
  | "ferryBuilding"
  | "cityHall"
  | "paintedLadies"
  | "lombard"
  | "windmill"
  | "conservatory"
  | "palaceFineArts"
  | "missionDolores"
  | "oraclePark"
  | "cliffHouse"
  | "fortPoint"
  | "graceCathedral"
  | "pier39";

export interface Landmark {
  id: LandmarkId;
  name: string;
  blurb: string;
  /** Where it stands (metres). */
  x: number;
  y: number;
}

const L = (id: LandmarkId, name: string, lon: number, lat: number, blurb: string): Landmark => {
  const [x, y] = at(lon, lat);
  return { id, name, blurb, x, y };
};

export const LANDMARKS: Landmark[] = [
  L("goldenGate", "The Golden Gate Bridge", -122.4783, 37.8199, "Opened in 1937, painted International Orange: 2.7 km long, with towers 227 m high."),
  L("bayBridge", "The Bay Bridge", -122.3760, 37.7985, "Two bridges in one, joined by a tunnel through Yerba Buena Island, carrying traffic to Oakland since 1936."),
  L("alcatraz", "Alcatraz", -122.4229, 37.8268, "A rocky island with the West Coast's first lighthouse (1854) and a famous old prison, closed in 1963."),
  L("transamerica", "The Transamerica Pyramid", -122.40277, 37.79518, "A pyramid 260 m tall, finished in 1972, the city's tallest building for 46 years."),
  L("salesforce", "Salesforce Tower", -122.39691, 37.78979, "The city's tallest building, 326 m, with a park on the roof of the transit centre beside it."),
  L("coit", "Coit Tower", -122.40585, 37.80243, "A white fluted column on Telegraph Hill (1933), its walls inside painted with murals."),
  L("sutroTower", "Sutro Tower", -122.45285, 37.75524, "A red and white tower 298 m tall on a hill, sending out TV and radio since 1973."),
  L("ferryBuilding", "The Ferry Building", -122.39343, 37.79555, "The ferry terminal of 1898 with its clock tower, now a food market."),
  L("cityHall", "City Hall", -122.41923, 37.77928, "A palace of 1915 with a golden dome taller than the U.S. Capitol's."),
  L("paintedLadies", "The Painted Ladies", -122.4331, 37.7762, "A row of Victorian houses in bright colours, facing Alamo Square."),
  L("lombard", "Lombard Street", -122.4187, 37.8021, "The crooked block: eight hairpin bends down Russian Hill, between flower beds."),
  L("windmill", "The Dutch Windmill", -122.50942, 37.77045, "Built in 1903 to pump water for Golden Gate Park, which was planted on sand dunes; tulips bloom round it."),
  L("conservatory", "The Conservatory of Flowers", -122.4602, 37.7718, "A white glasshouse of 1879, full of tropical plants."),
  L("palaceFineArts", "The Palace of Fine Arts", -122.44841, 37.80292, "A rotunda and colonnades by a lagoon, built for the 1915 World's Fair."),
  L("missionDolores", "Mission Dolores", -122.42693, 37.76437, "The city's oldest building, an adobe church finished in 1791."),
  L("oraclePark", "Oracle Park", -122.38947, 37.77846, "The Giants' ballpark on the Bay: home runs can land in the water."),
  L("cliffHouse", "The Cliff House and Sutro Baths", -122.5138, 37.7784, "A restaurant on the cliffs above the ocean, beside the ruins of a giant swimming baths."),
  L("fortPoint", "Fort Point", -122.47711, 37.81056, "A brick fort of 1861 under the south end of the Golden Gate Bridge."),
  L("graceCathedral", "Grace Cathedral", -122.41357, 37.79185, "A Gothic cathedral on top of Nob Hill."),
  L("pier39", "Pier 39", -122.4098, 37.8087, "Shops on a pier by Fisherman's Wharf, and the sea lions that lie about on its floating docks."),
];

// --- Streets --------------------------------------------------------------------------------------

/** The city's blocks: a street grid, this many metres from one street to the next. */
export const BLOCK_X = 120;
export const BLOCK_Y = 90;
/** How wide a street is (with its pavements). */
export const STREET = 14;

/** Market Street: the city's great diagonal, from the Ferry Building up to the foot of Twin Peaks. */
export const MARKET = (() => {
  const [x0, y0] = at(-122.3945, 37.7948);
  const [x1, y1] = at(-122.4365, 37.7625);
  return { x0, y0, x1, y1, width: 36 };
})();

/** How far a point is from Market Street (metres). */
export function fromMarket(x: number, y: number): number {
  const m = MARKET;
  const dx = m.x1 - m.x0;
  const dy = m.y1 - m.y0;
  const t = Math.max(0, Math.min(1, ((x - m.x0) * dx + (y - m.y0) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (m.x0 + dx * t), y - (m.y0 + dy * t));
}

// --- What's here? ------------------------------------------------------------------------------

/** A name and a line about what's at a point of the city: a landmark, a hill, a park, the water, or the neighbourhood. */
export function describe(x: number, y: number): { name: string; blurb: string; emoji: string } {
  const near = LANDMARKS.map((l) => ({ l, d: Math.hypot(l.x - x, l.y - y) })).sort((a, b) => a.d - b.d)[0];
  if (near && near.d < (near.l.id === "goldenGate" || near.l.id === "bayBridge" ? 900 : 220)) return { name: near.l.name, blurb: near.l.blurb, emoji: "📍" };
  if (!landAt(x, y)) {
    const lake = lakeAt(x, y);
    if (lake) return { name: lake.name, blurb: "A freshwater lake.", emoji: "🛶" };
    const [ggx] = at(-122.475, 37.81);
    return x < ggx + 800 && y < 3500 ? { name: "The Golden Gate", blurb: "The strait between the ocean and the Bay; the fog pours through it on summer afternoons.", emoji: "🌊" } : x < 3000 ? { name: "The Pacific Ocean", blurb: "Cold all year, with big waves breaking on Ocean Beach.", emoji: "🌊" } : { name: "San Francisco Bay", blurb: "Ferries, sailboats, sea lions and container ships.", emoji: "⛵" };
  }
  const hill = HILLS_AT.filter((h) => h.name).map((h) => ({ h, d: Math.hypot(h.xy[0] - x, h.xy[1] - y) })).sort((a, b) => a.d - b.d)[0];
  const area = coverAt(x, y) === "city" ? null : areaAt(x, y);
  if (area) return { name: area.name, blurb: area.blurb, emoji: area.kind === "forest" ? "🌲" : area.kind === "dunes" || area.kind === "beach" ? "🏖️" : "🌳" };
  if (hill && hill.d < hill.h.r * 0.45) return { name: hill.h.name!, blurb: `A hill ${Math.round(heightAt(hill.h.xy[0], hill.h.xy[1]))} m high, covered in houses and steep streets.`, emoji: "⛰️" };
  if (coverAt(x, y) === "beach") return { name: "Ocean Beach", blurb: "Four miles of sand down the city's west side, with cold water and big waves.", emoji: "🏖️" };
  const d = districtAt(x, y);
  return { name: d.name, blurb: d.blurb, emoji: "🏘️" };
}

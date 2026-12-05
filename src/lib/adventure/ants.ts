/**
 * Ant Hill: a nature training game. Run an ant colony for a season on a big
 * patch of ground, seen in 3D: rolling land with puddles, rocks and fallen
 * logs, and under it each nest's chambers and tunnels.
 *
 * The queen lays eggs while there's food and room; nurses help them hatch.
 * You choose how many of your ants do each job: diggers dig chambers (room
 * for more ants), nurses raise the young, soldiers guard the nests, and
 * everyone else forages (fetches food within reach of a nest). You can only
 * hand out the ants you have. Found new nests further out
 * to reach new food (real colonies do this: "satellite" nests). Your hero, a
 * big ant, goes wherever you tap and fights whatever it meets.
 *
 * Four levels, each opened by winning the one before (ending the season with
 * at least the goal's worth of ants), with real enemies: fire ants, wasps
 * (yellowjackets) that snatch workers, amazon ants that steal your young,
 * wolf spiders that ambush foragers, and army ant columns and bullet ants on
 * the rainforest floor.
 *
 * This file is the simulation without drawing (components/adventure/AntGame).
 * Positions on the surface are in tiles (x, y; a tile is 1 × 1), and
 * underground in a side view of each nest (UG_W × UG_H).
 */
import { randomFrom } from "./arena";

type Random = () => number;

export interface Point {
  x: number;
  y: number;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// --- Roles --------------------------------------------------------------------------------

export type Role = "forage" | "dig" | "nurse" | "guard";
export const ROLES: { id: Role; name: string; emoji: string; blurb: string }[] = [
  { id: "forage", name: "Foragers", emoji: "🍪", blurb: "Fetch food near your nests." },
  { id: "dig", name: "Diggers", emoji: "⛏️", blurb: "Dig chambers: room for more ants." },
  { id: "nurse", name: "Nurses", emoji: "🥚", blurb: "Look after the eggs, so they hatch sooner." },
  { id: "guard", name: "Soldiers", emoji: "🛡️", blurb: "Guard the nests and fight off raiders." },
];

// --- Enemies ------------------------------------------------------------------------------

export type EnemyKind = "fire" | "amazon" | "army" | "bullet" | "wasp" | "spider";

export interface EnemyDef {
  name: string;
  /** The real animal. */
  species: string;
  blurb: string;
  hp: number;
  /** Damage a second to whatever it's fighting. */
  bite: number;
  /** Tiles a second. */
  speed: number;
  /** What it takes from a nest it reaches. */
  steals: "food" | "eggs" | null;
  loot: number;
  flies?: boolean;
  size: number;
  color: string;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  fire: {
    name: "Fire ants",
    species: "Solenopsis invicta",
    blurb: "Red raiders with a burning sting. They come in gangs to steal your food.",
    hp: 3,
    bite: 0.9,
    speed: 1.6,
    steals: "food",
    loot: 3,
    size: 1,
    color: "#c62828",
  },
  amazon: {
    name: "Amazon ants",
    species: "Polyergus",
    blurb: "Slave-makers: their sickle jaws are made for fighting, and they raid nests to carry off the young to raise as their own workers.",
    hp: 5,
    bite: 1.4,
    speed: 1.9,
    steals: "eggs",
    loot: 2,
    size: 1.1,
    color: "#c07a3a",
  },
  army: {
    name: "Army ants",
    species: "Eciton burchellii",
    blurb: "Hundreds of thousands march together in the wild. Here they come in long columns and eat what they find.",
    hp: 2,
    bite: 0.8,
    speed: 1.5,
    steals: "food",
    loot: 1,
    size: 0.95,
    color: "#8a5a2a",
  },
  bullet: {
    name: "Bullet ants",
    species: "Paraponera clavata",
    blurb: "Giant ants with the most painful sting of any insect. Few, but very hard to stop.",
    hp: 16,
    bite: 3,
    speed: 1.2,
    steals: "food",
    loot: 4,
    size: 1.6,
    color: "#3a2618",
  },
  wasp: {
    name: "Yellowjackets",
    species: "Vespula",
    blurb: "Wasps that hunt insects to feed their grubs: one flies in, snatches a worker off the ground and flies away with it. Ants that reach it in time can save their sister.",
    hp: 6,
    bite: 1.5,
    speed: 3,
    steals: null,
    loot: 0,
    flies: true,
    size: 1.3,
    color: "#f2c230",
  },
  spider: {
    name: "Wolf spiders",
    species: "Lycosidae",
    blurb: "Hunters that don't spin webs: they lurk by the food and pounce on foragers. Gang up on them with soldiers and your hero.",
    hp: 30,
    bite: 2.5,
    speed: 1.3,
    steals: null,
    loot: 0,
    size: 2.4,
    color: "#6a5238",
  },
};

// --- Food ---------------------------------------------------------------------------------

export type FoodKind = "crumbs" | "seeds" | "berries" | "apple" | "beetle" | "aphids";
export const FOODS: Record<FoodKind, { name: string; amount: number; color: string }> = {
  crumbs: { name: "Crumbs", amount: 6, color: "#d8a85a" },
  seeds: { name: "Seeds", amount: 9, color: "#c9b27a" },
  berries: { name: "Berries", amount: 10, color: "#7a2a7a" },
  apple: { name: "Fallen fruit", amount: 16, color: "#c9453b" },
  beetle: { name: "Dead beetle", amount: 24, color: "#2a3a4a" },
  // Aphids make honeydew, which ants "farm": it keeps coming.
  aphids: { name: "Aphids (honeydew)", amount: 12, color: "#8ad04a" },
};

// --- Levels -------------------------------------------------------------------------------

export interface AntLevel {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
  /** The ground is size × size tiles. */
  size: number;
  /** Seconds in the season. */
  season: number;
  /** Ants needed at the end to win (and open the next level). */
  goal: number;
  /** The score is multiplied by this. */
  worth: number;
  maxNests: number;
  /** Ants that raid the nests, and the hunters that come on their own. */
  raiders: EnemyKind[];
  hunters: EnemyKind[];
  firstRaid: number;
  raidEvery: number;
  /** Raiders in the first raid, and how many more each time. */
  raidBase: number;
  raidGrow: number;
  /** Seconds between hunters (if any). */
  huntEvery: number;
  foods: FoodKind[];
  /** Ground: how much of the low land is water, rocks, logs, how hilly. */
  water: number;
  rocks: number;
  logs: number;
  hills: number;
}

export const ANT_LEVELS: AntLevel[] = [
  {
    id: "garden",
    name: "Back Garden",
    emoji: "🌷",
    blurb: "A lawn with a pond and flower beds. Fire ants raid from the far side.",
    size: 48,
    season: 240,
    goal: 30,
    worth: 1,
    maxNests: 3,
    raiders: ["fire"],
    hunters: [],
    firstRaid: 45,
    raidEvery: 40,
    raidBase: 2,
    raidGrow: 1,
    huntEvery: 0,
    foods: ["crumbs", "seeds", "berries", "apple"],
    water: 0.07,
    rocks: 14,
    logs: 0,
    hills: 3,
  },
  {
    id: "meadow",
    name: "Wildflower Meadow",
    emoji: "🌼",
    blurb: "Bigger and hillier, with aphids to farm. Fire ants raid, and yellowjacket wasps swoop in to snatch your workers.",
    size: 64,
    season: 300,
    goal: 65,
    worth: 1.5,
    maxNests: 4,
    raiders: ["fire"],
    hunters: ["wasp"],
    firstRaid: 40,
    raidEvery: 38,
    raidBase: 3,
    raidGrow: 1.2,
    huntEvery: 26,
    foods: ["seeds", "berries", "beetle", "aphids"],
    water: 0.05,
    rocks: 24,
    logs: 3,
    hills: 4,
  },
  {
    id: "woods",
    name: "Oak Woodland",
    emoji: "🍂",
    blurb: "Leaf litter, fallen logs and streams. Fire ants and amazon ants (who steal your eggs) raid; wasps and wolf spiders hunt.",
    size: 80,
    season: 360,
    goal: 65,
    worth: 2,
    maxNests: 5,
    raiders: ["fire", "amazon"],
    hunters: ["wasp", "spider"],
    firstRaid: 40,
    raidEvery: 35,
    raidBase: 3,
    raidGrow: 1.5,
    huntEvery: 24,
    foods: ["seeds", "berries", "beetle", "aphids"],
    water: 0.08,
    rocks: 30,
    logs: 10,
    hills: 4,
  },
  {
    id: "jungle",
    name: "Rainforest Floor",
    emoji: "🌴",
    blurb: "A huge, wet, tangled floor. Army ant columns, giant bullet ants and amazon ants raid; wasps and wolf spiders hunt.",
    size: 96,
    season: 420,
    goal: 75,
    worth: 2.5,
    maxNests: 6,
    raiders: ["army", "bullet", "amazon"],
    hunters: ["wasp", "spider"],
    firstRaid: 35,
    raidEvery: 32,
    raidBase: 4,
    raidGrow: 2,
    huntEvery: 20,
    foods: ["berries", "apple", "beetle", "aphids"],
    water: 0.1,
    rocks: 40,
    logs: 18,
    hills: 5,
  },
];

// --- The ground ---------------------------------------------------------------------------

export const GRASS = 0;
export const WATER = 1;
export const ROCK = 2;
export const LOG = 3;
export const DIRT = 4;
const blocks = (tile: number) => tile === WATER || tile === ROCK || tile === LOG;

/** How far from a nest foragers will go for food (tiles). */
export const FORAGE_RANGE = 13;
/** A new nest: its cost in food, how far from the others it must be, and how near one. */
export const NEST_COST = 12;
/** Food a forager carries home in one trip. */
export const LOAD = 2;
/** How often the colony eats (seconds), and how many ants one food feeds. */
const MEAL_EVERY = 30;
const PER_FOOD = 5;
export const NEST_GAP = 6;
export const NEST_REACH = 26;
/** Ants each chamber has room for. */
export const ROOM = 6;
/** How far from its nest a soldier goes after raiders. */
export const GUARD_RANGE = 7;

// --- Underground --------------------------------------------------------------------------

export const UG_W = 600;
export const UG_H = 300;
export const UG_TOP = 30;
export const UG_ENTRANCE: Point = { x: 150, y: UG_TOP };

export interface Chamber extends Point {
  rx: number;
  ry: number;
}
/** Where chambers are dug, in order: further down and out from the entrance. */
export const CHAMBER_SPOTS: Chamber[] = [
  { x: 150, y: 95, rx: 34, ry: 16 },
  { x: 255, y: 120, rx: 32, ry: 15 },
  { x: 70, y: 160, rx: 30, ry: 15 },
  { x: 200, y: 190, rx: 34, ry: 15 },
  { x: 330, y: 170, rx: 32, ry: 15 },
  { x: 110, y: 240, rx: 32, ry: 15 },
  { x: 280, y: 250, rx: 34, ry: 15 },
  { x: 420, y: 220, rx: 32, ry: 15 },
  { x: 40, y: 280, rx: 26, ry: 14 },
  { x: 420, y: 282, rx: 34, ry: 14 },
];
export const MAX_CHAMBERS = CHAMBER_SPOTS.length;

/** The chamber a chamber's tunnel joins: the nearest dug before it. */
export function parentOf(i: number): number {
  let best = 0;
  for (let j = 0; j < i; j++) if (dist(CHAMBER_SPOTS[j], CHAMBER_SPOTS[i]) < dist(CHAMBER_SPOTS[best], CHAMBER_SPOTS[i])) best = j;
  return best;
}

/** The way from the entrance down to a chamber (through the chambers dug before it). */
export function tunnelTo(index: number): Point[] {
  const chain: number[] = [];
  for (let i = index; i > 0; i = parentOf(i)) chain.unshift(i);
  chain.unshift(0);
  return [{ ...UG_ENTRANCE }, ...chain.map((i) => ({ x: CHAMBER_SPOTS[i].x, y: CHAMBER_SPOTS[i].y }))];
}

/** A nest's tunnels to draw: each chamber to the one it joins (the first to the entrance). */
export function tunnels(nest: Pick<Nest, "chambers">): [Point, Point][] {
  return CHAMBER_SPOTS.slice(0, nest.chambers).map((ch, i) => [i === 0 ? UG_ENTRANCE : CHAMBER_SPOTS[parentOf(i)], ch]);
}

// --- The world ----------------------------------------------------------------------------

export interface Nest extends Point {
  id: number;
  /** The queen's nest. */
  home: boolean;
  /** Chambers dug, and progress on the next (0–1). */
  chambers: number;
  digging: number;
}

export interface Food extends Point {
  id: number;
  kind: FoodKind;
  amount: number;
}

export interface Ant extends Point {
  id: number;
  role: Role;
  hp: number;
  /** Underground in this nest (null: on the surface). */
  inside: number | null;
  /** Underground: where, the way it's walking, and which chamber it's in or going to. */
  ux: number;
  uy: number;
  upath: Point[];
  chamber: number;
  phase: "down" | "stay" | "up";
  /** Seconds left to stay put underground. */
  stay: number;
  /** On the surface: the food it's going for, and the nest it's going to (or guarding). */
  food: number | null;
  nest: number | null;
  /** A soldier's next patrol spot. */
  spot: Point | null;
  carrying: boolean;
  /** The enemy it's fighting (it stands still). */
  foe: number | null;
  /** Caught by a wasp. */
  held: boolean;
  facing: number;
}

export interface Hero extends Point {
  hp: number;
  /** Where you sent it. */
  goal: Point | null;
  fighting: boolean;
  /** Knocked out until then (then it's back at the home nest). */
  downUntil: number;
  facing: number;
}

export interface Enemy extends Point {
  id: number;
  kind: EnemyKind;
  hp: number;
  maxHp: number;
  /** Raiders: coming to a nest, then leaving with the loot. Wasps: hunting, grabbing, leaving. Spiders: hunting, leaving. */
  state: "coming" | "grabbing" | "leaving";
  /** A raider's nest; a wasp's prey. */
  target: number | null;
  /** Where it came from (and goes back to). */
  from: Point;
  loot: number;
  /** Hunters leave after this. */
  until: number;
  grabUntil: number;
  /** A spider's next pounce. */
  pounceAt: number;
  fighting: boolean;
  facing: number;
}

export interface World {
  level: AntLevel;
  levelIndex: number;
  size: number;
  /** One per tile (GRASS, WATER…), row by row. */
  tiles: Uint8Array;
  /** Heights at the tiles' corners ((size + 1)², row by row). */
  heights: Float32Array;
  waterLevel: number;
  /** Where raiders come from. */
  spawns: Point[];
  t: number;
  over: boolean;
  won: boolean;
  nests: Nest[];
  ants: Ant[];
  hero: Hero;
  enemies: Enemy[];
  foods: Food[];
  /** Food in the colony's stores. */
  store: number;
  /** When each egg hatches. */
  eggs: number[];
  /** How many ants you've put on each job (foragers are everyone else). */
  split: Record<Role, number>;
  /** The food foragers go for first. */
  marked: number | null;
  defeated: number;
  lost: number;
  /** How the lost ants were lost. */
  losses: { starved: number; fighting: number; wasps: number; spiders: number };
  /** All the food foragers brought in. */
  gathered: number;
  raids: number;
  nextId: number;
  layAt: number;
  eatAt: number;
  nextFoodAt: number;
  nextRaidAt: number;
  nextHuntAt: number;
  /** Something to say for a moment. */
  news: { text: string; until: number } | null;
  random: Random;
  /** Ways to each tile (filled in as needed; not part of the game's state). */
  fields: Map<number, Int16Array>;
}

export const tileAt = (w: Pick<World, "size" | "tiles">, x: number, y: number) => (x >= 0 && y >= 0 && x < w.size && y < w.size ? w.tiles[y * w.size + x] : ROCK);
export const passable = (w: Pick<World, "size" | "tiles">, x: number, y: number) => !blocks(tileAt(w, x, y));

/** The ground's height at a point (between the corners of its tile). */
export function heightAt(w: Pick<World, "size" | "heights">, x: number, y: number): number {
  const V = w.size + 1;
  const cx = Math.max(0, Math.min(w.size - 1e-6, x));
  const cy = Math.max(0, Math.min(w.size - 1e-6, y));
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const fx = cx - x0;
  const fy = cy - y0;
  const h = (i: number, j: number) => w.heights[j * V + i];
  return (h(x0, y0) * (1 - fx) + h(x0 + 1, y0) * fx) * (1 - fy) + (h(x0, y0 + 1) * (1 - fx) + h(x0 + 1, y0 + 1) * fx) * fy;
}

const DIRS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/** Steps from every tile to one tile, going round water, rocks and logs (-1: can't get there). */
export function fieldTo(w: World, tx: number, ty: number): Int16Array {
  const S = w.size;
  const key = ty * S + tx;
  const cached = w.fields.get(key);
  if (cached) return cached;
  if (w.fields.size > 400) w.fields.clear();
  const f = new Int16Array(S * S).fill(-1);
  if (passable(w, tx, ty)) {
    const queue = new Int32Array(S * S);
    let head = 0;
    let tail = 0;
    f[key] = 0;
    queue[tail++] = key;
    while (head < tail) {
      const k = queue[head++];
      const x = k % S;
      const y = (k - x) / S;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
        const nk = ny * S + nx;
        if (f[nk] >= 0 || blocks(w.tiles[nk])) continue;
        // No cutting corners past something in the way.
        if (dx && dy && (blocks(w.tiles[y * S + nx]) || blocks(w.tiles[ny * S + x]))) continue;
        f[nk] = f[k] + 1;
        queue[tail++] = nk;
      }
    }
  }
  w.fields.set(key, f);
  return f;
}

/** Whether a tile can be reached from the home nest. */
export function reachable(w: World, x: number, y: number): boolean {
  const home = w.nests[0];
  return fieldTo(w, Math.floor(home.x), Math.floor(home.y))[Math.floor(y) * w.size + Math.floor(x)] >= 0;
}

/** A small, steady offset for each creature, so they don't all walk in one line. */
const jitter = (id: number, salt: number) => ((((id * 7919 + salt * 104729) % 9) + 9) % 9 - 4) * 0.05;

type Mover = Point & { facing: number };

/**
 * Move towards a point on the surface, the shortest way round whatever's in
 * the way. True once there.
 */
function moveTo(w: World, m: Mover, id: number, tx: number, ty: number, speed: number, dt: number): boolean {
  const S = w.size;
  let gx = tx;
  let gy = ty;
  const cx = Math.floor(m.x);
  const cy = Math.floor(m.y);
  const ex = Math.max(0, Math.min(S - 1, Math.floor(tx)));
  const ey = Math.max(0, Math.min(S - 1, Math.floor(ty)));
  if (Math.abs(cx - ex) > 1 || Math.abs(cy - ey) > 1) {
    const f = fieldTo(w, ex, ey);
    const here = cx >= 0 && cy >= 0 && cx < S && cy < S ? f[cy * S + cx] : -1;
    if (here > 0) {
      let best = here;
      let bx = cx;
      let by = cy;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
        if (dx && dy && (!passable(w, cx + dx, cy) || !passable(w, cx, cy + dy))) continue;
        const v = f[ny * S + nx];
        if (v >= 0 && v < best) {
          best = v;
          bx = nx;
          by = ny;
        }
      }
      gx = bx + 0.5 + jitter(id, 1);
      gy = by + 0.5 + jitter(id, 2);
    }
  }
  const dx = gx - m.x;
  const dy = gy - m.y;
  const d = Math.hypot(dx, dy);
  if (d > 1e-6) {
    const step = Math.min(d, speed * dt);
    m.x += (dx / d) * step;
    m.y += (dy / d) * step;
    m.facing = Math.atan2(dy, dx);
  }
  return Math.hypot(tx - m.x, ty - m.y) < 0.2;
}

/** Fly straight (wasps). True once there. */
function flyTo(m: Mover, tx: number, ty: number, speed: number, dt: number): boolean {
  const dx = tx - m.x;
  const dy = ty - m.y;
  const d = Math.hypot(dx, dy);
  if (d > 1e-6) {
    const step = Math.min(d, speed * dt);
    m.x += (dx / d) * step;
    m.y += (dy / d) * step;
    m.facing = Math.atan2(dy, dx);
  }
  return d < 0.25;
}

/** Walk along an underground path. */
function walkUnder(a: Ant, speed: number, dt: number) {
  let left = speed * dt;
  while (left > 0 && a.upath.length) {
    const p = a.upath[0];
    const d = Math.hypot(p.x - a.ux, p.y - a.uy);
    if (d <= left) {
      a.ux = p.x;
      a.uy = p.y;
      a.upath.shift();
      left -= d;
    } else {
      a.ux += ((p.x - a.ux) / d) * left;
      a.uy += ((p.y - a.uy) / d) * left;
      left = 0;
    }
  }
}

// --- Making the ground --------------------------------------------------------------------

const smooth = (t: number) => t * t * (3 - 2 * t);

function makeGround(level: AntLevel, random: Random) {
  const S = level.size;
  const V = S + 1;
  const heights = new Float32Array(V * V);
  // Rolling land: two layers of smooth noise.
  const layer = (cell: number, amp: number) => {
    const n = Math.ceil(S / cell) + 2;
    const g = Array.from({ length: n * n }, () => random());
    for (let y = 0; y < V; y++)
      for (let x = 0; x < V; x++) {
        const gx = x / cell;
        const gy = y / cell;
        const x0 = Math.floor(gx);
        const y0 = Math.floor(gy);
        const fx = smooth(gx - x0);
        const fy = smooth(gy - y0);
        const a = g[y0 * n + x0] * (1 - fx) + g[y0 * n + x0 + 1] * fx;
        const b = g[(y0 + 1) * n + x0] * (1 - fx) + g[(y0 + 1) * n + x0 + 1] * fx;
        heights[y * V + x] += (a * (1 - fy) + b * fy) * amp;
      }
  };
  layer(16, level.hills * 0.75);
  layer(6, level.hills * 0.25);
  const tiles = new Uint8Array(S * S);
  const tileH = (x: number, y: number) => (heights[y * V + x] + heights[y * V + x + 1] + heights[(y + 1) * V + x] + heights[(y + 1) * V + x + 1]) / 4;
  // Water in the lowest places.
  const sorted = Array.from({ length: S * S }, (_, i) => tileH(i % S, Math.floor(i / S))).sort((a, b) => a - b);
  const waterLevel = sorted[Math.floor(sorted.length * level.water)] ?? 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (tileH(x, y) < waterLevel) tiles[y * S + x] = WATER;
  // Bare patches of earth.
  for (let i = 0; i < Math.round(S / 6); i++) {
    const cx = Math.floor(random() * S);
    const cy = Math.floor(random() * S);
    const r = 1 + random() * 2.5;
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) if (x >= 0 && y >= 0 && x < S && y < S && Math.hypot(x - cx, y - cy) <= r && tiles[y * S + x] === GRASS) tiles[y * S + x] = DIRT;
  }
  // Rocks, in clumps of one to four.
  for (let i = 0; i < level.rocks; i++) {
    let x = Math.floor(random() * S);
    let y = Math.floor(random() * S);
    const n = 1 + Math.floor(random() * 4);
    for (let k = 0; k < n; k++) {
      if (x >= 0 && y >= 0 && x < S && y < S && tiles[y * S + x] !== WATER) tiles[y * S + x] = ROCK;
      const [dx, dy] = DIRS[Math.floor(random() * 4)];
      x += dx;
      y += dy;
    }
  }
  // Fallen logs: straight lines.
  for (let i = 0; i < level.logs; i++) {
    const x = Math.floor(random() * S);
    const y = Math.floor(random() * S);
    const [dx, dy] = DIRS[Math.floor(random() * 4)];
    const n = 4 + Math.floor(random() * 5);
    for (let k = 0; k < n; k++) {
      const lx = x + dx * k;
      const ly = y + dy * k;
      if (lx >= 0 && ly >= 0 && lx < S && ly < S && tiles[ly * S + lx] !== WATER) tiles[ly * S + lx] = LOG;
    }
  }
  return { tiles, heights, waterLevel };
}

// --- Starting ---------------------------------------------------------------------------

function newAnt(w: World, role: Role, nest: Nest, chamber: number): Ant {
  const at = CHAMBER_SPOTS[chamber];
  return {
    id: w.nextId++,
    role,
    hp: role === "guard" ? 6 : 3,
    x: nest.x,
    y: nest.y,
    inside: nest.id,
    ux: at.x + (w.random() - 0.5) * at.rx,
    uy: at.y + (w.random() - 0.5) * at.ry * 0.5,
    upath: [],
    chamber,
    phase: "stay",
    stay: 0.5 + w.random(),
    food: null,
    nest: nest.id,
    spot: null,
    carrying: false,
    foe: null,
    held: false,
    facing: 0,
  };
}

/** A passable, reachable tile near a point (searching outwards). */
function nearestOpen(w: World, p: Point): Point {
  for (let r = 0; r < w.size; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = Math.floor(p.x) + dx;
        const y = Math.floor(p.y) + dy;
        if (passable(w, x, y) && reachable(w, x, y)) return { x: x + 0.5, y: y + 0.5 };
      }
  return { ...p };
}

function addFood(w: World, kind: FoodKind, at: Point) {
  w.foods.push({ id: w.nextId++, kind, x: Math.floor(at.x) + 0.5, y: Math.floor(at.y) + 0.5, amount: FOODS[kind].amount });
}

/** Food somewhere on the ground (not in the way of a nest, nor on other food). */
function scatterFood(w: World, near?: { at: Point; min: number; max: number }) {
  const kinds = w.level.foods.filter((k) => k !== "aphids");
  for (let tries = 0; tries < 60; tries++) {
    let x: number;
    let y: number;
    if (near) {
      const angle = w.random() * Math.PI * 2;
      const r = near.min + w.random() * (near.max - near.min);
      x = Math.floor(near.at.x + Math.cos(angle) * r);
      y = Math.floor(near.at.y + Math.sin(angle) * r);
    } else {
      x = Math.floor(w.random() * w.size);
      y = Math.floor(w.random() * w.size);
    }
    if (!passable(w, x, y) || !reachable(w, x, y)) continue;
    if (w.nests.some((n) => dist(n, { x: x + 0.5, y: y + 0.5 }) < 2)) continue;
    if (w.foods.some((f) => Math.floor(f.x) === x && Math.floor(f.y) === y)) continue;
    addFood(w, kinds[Math.floor(w.random() * kinds.length)], { x, y });
    return;
  }
}

const maxFoods = (w: World) => Math.round((w.size * w.size) / 110);

export function createWorld(levelIndex = 0, seed = 1): World {
  const index = Math.max(0, Math.min(ANT_LEVELS.length - 1, Math.floor(levelIndex)));
  const level = ANT_LEVELS[index];
  const random = randomFrom(seed);
  const S = level.size;
  const ground = makeGround(level, random);
  // Clear ground round the home nest.
  const hx = Math.round(S * 0.3);
  const hy = Math.round(S * 0.5);
  for (let y = hy - 3; y <= hy + 3; y++) for (let x = hx - 3; x <= hx + 3; x++) if (blocks(ground.tiles[y * S + x])) ground.tiles[y * S + x] = GRASS;
  const home: Nest = { id: 1, x: hx + 0.5, y: hy + 0.5, home: true, chambers: 2, digging: 0 };
  const w: World = {
    level,
    levelIndex: index,
    size: S,
    ...ground,
    spawns: [],
    t: 0,
    over: false,
    won: false,
    nests: [home],
    ants: [],
    hero: { x: home.x + 1.2, y: home.y + 0.6, hp: HERO_HP, goal: null, fighting: false, downUntil: 0, facing: 0 },
    enemies: [],
    foods: [],
    store: 12,
    eggs: [],
    split: { forage: 3, dig: 1, nurse: 1, guard: 1 },
    marked: null,
    defeated: 0,
    lost: 0,
    losses: { starved: 0, fighting: 0, wasps: 0, spiders: 0 },
    gathered: 0,
    raids: 0,
    nextId: 2,
    layAt: 2,
    eatAt: MEAL_EVERY,
    nextFoodAt: 4,
    nextRaidAt: level.firstRaid,
    nextHuntAt: level.hunters.length ? level.firstRaid * 0.8 : Infinity,
    news: null,
    random,
    fields: new Map(),
  };
  // Raiders come from the far side (and, on the bigger levels, the near corners too).
  const far = [
    { x: S - 3, y: 3 },
    { x: S - 3, y: S - 4 },
    { x: S - 3, y: S / 2 },
  ];
  if (index >= 2) far.push({ x: 3, y: 3 }, { x: 3, y: S - 4 });
  w.spawns = far.map((p) => nearestOpen(w, p));
  // The colony: six ants and the queen.
  const roles: Role[] = ["forage", "forage", "forage", "dig", "nurse", "guard"];
  w.ants = roles.map((r, i) => newAnt(w, r, home, i % 2));
  // Food: some close by, more all over.
  for (let i = 0; i < 5; i++) scatterFood(w, { at: home, min: 4, max: 9 });
  for (let i = 0; i < maxFoods(w) - 5; i++) scatterFood(w);
  if (level.foods.includes("aphids"))
    for (let i = 0; i < Math.max(2, Math.floor(S / 24)); i++) {
      const at = nearestOpen(w, { x: S * (0.45 + 0.5 * w.random()), y: S * (0.1 + 0.8 * w.random()) });
      if (!w.foods.some((f) => dist(f, at) < 1)) addFood(w, "aphids", at);
    }
  return w;
}

// --- Choices ----------------------------------------------------------------------------

export const capacity = (w: World) => w.nests.reduce((n, nest) => n + nest.chambers * ROOM, 0);
export const count = (w: World, role: Role) => w.ants.filter((a) => a.role === role).length;

/** The jobs you hand out; the rest of the ants forage. */
export const JOBS: Role[] = ["dig", "nurse", "guard"];

/** How many ants each role should have: the counts you set (never more ants than there are), and the rest forage. */
export function wanted(w: Pick<World, "ants" | "split">): Record<Role, number> {
  const out = { forage: 0, dig: 0, nurse: 0, guard: 0 } as Record<Role, number>;
  let left = w.ants.length;
  for (const job of JOBS) {
    out[job] = Math.max(0, Math.min(left, Math.floor(w.split[job])));
    left -= out[job];
  }
  out.forage = left;
  return out;
}

/** Ants free to take a job: the foragers. */
export const spare = (w: Pick<World, "ants" | "split">) => wanted(w).forage;

/** Put a number of ants on a job (foragers are everyone left over): no more than the ants you have. */
export function setSplit(w: World, role: Role, value: number) {
  if (role === "forage") return;
  const others = JOBS.filter((j) => j !== role).reduce((n, j) => n + w.split[j], 0);
  w.split = { ...w.split, [role]: Math.max(0, Math.min(w.ants.length - others, Math.round(value))) };
  fitSplit(w);
}

/** After ants are lost: take them off the biggest jobs first, so the counts never add up to more ants than there are. */
export function fitSplit(w: Pick<World, "ants" | "split">) {
  const split = { ...w.split };
  let over = JOBS.reduce((n, j) => n + split[j], 0) - w.ants.length;
  while (over > 0) {
    const biggest = JOBS.reduce((a, b) => (split[b] > split[a] ? b : a));
    split[biggest]--;
    over--;
  }
  split.forage = w.ants.length - JOBS.reduce((n, j) => n + split[j], 0);
  w.split = split;
}

/** Food foragers will go for: within reach of a nest. */
export const inReach = (w: Pick<World, "nests">, p: Point) => w.nests.some((n) => dist(n, p) <= FORAGE_RANGE);

/** Tap food: foragers go there first (if a nest is near enough). */
export function markFood(w: World, id: number | null) {
  w.marked = w.marked === id ? null : id;
}

/** Why a new nest can't go on a tile, or null if it can. */
export function whyNotNest(w: World, x: number, y: number): string | null {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  const at = { x: tx + 0.5, y: ty + 0.5 };
  if (w.nests.length >= w.level.maxNests) return `You can have ${w.level.maxNests} nests here.`;
  if (!passable(w, tx, ty) || !reachable(w, tx, ty)) return "Nests go on open ground your ants can reach.";
  if (w.nests.some((n) => dist(n, at) < NEST_GAP)) return `Too close to a nest (keep ${NEST_GAP} apart).`;
  if (!w.nests.some((n) => dist(n, at) <= NEST_REACH)) return `Too far from your other nests (${NEST_REACH} at most).`;
  if (w.store < NEST_COST) return `A new nest costs ${NEST_COST} food.`;
  if (w.ants.length < 8) return "You need at least 8 ants to start another nest.";
  return null;
}

/** Start a new nest (a "satellite"): it has one chamber, and food near it is in reach. */
export function foundNest(w: World, x: number, y: number): boolean {
  if (whyNotNest(w, x, y)) return false;
  w.store -= NEST_COST;
  w.nests.push({ id: w.nextId++, x: Math.floor(x) + 0.5, y: Math.floor(y) + 0.5, home: false, chambers: 1, digging: 0 });
  say(w, "A new nest! Food near it is in reach now.");
  return true;
}

/** Send the hero somewhere. */
export function sendHero(w: World, x: number, y: number): boolean {
  if (w.hero.downUntil > w.t) return false;
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (!passable(w, tx, ty) || !reachable(w, tx, ty)) return false;
  w.hero.goal = { x, y };
  return true;
}

export const HERO_HP = 40;
const HERO_BITE = 5;
const HERO_SPEED = 2.4;
const HERO_DOWN = 15;

const say = (w: World, text: string) => (w.news = { text, until: w.t + 3.5 });

// --- Moving on ----------------------------------------------------------------------------

const nearestNest = (w: World, p: Point) => w.nests.reduce((best, n) => (dist(n, p) < dist(best, p) ? n : best), w.nests[0]);

/** Go into a nest, down to a chamber. */
function enter(w: World, a: Ant, nest: Nest, chamber: number) {
  a.inside = nest.id;
  a.nest = nest.id;
  a.food = null;
  a.spot = null;
  a.chamber = chamber;
  a.ux = UG_ENTRANCE.x;
  a.uy = UG_ENTRANCE.y + 2;
  const c = CHAMBER_SPOTS[chamber];
  a.upath = [...tunnelTo(chamber).slice(1), { x: c.x + (w.random() - 0.5) * c.rx * 1.2, y: c.y + (w.random() - 0.3) * c.ry * 0.5 }];
  a.phase = "down";
}

/** Head back up and out. */
function goUp(a: Ant) {
  a.phase = "up";
  a.upath = tunnelTo(a.chamber).reverse();
}

/** The nest diggers should work on: the one with fewest chambers (that has room to dig). */
function digSite(w: World): Nest | null {
  const open = w.nests.filter((n) => n.chambers < MAX_CHAMBERS);
  return open.length ? open.reduce((a, b) => (b.chambers < a.chambers ? b : a)) : null;
}

const SPEED = { worker: 1.7, carrying: 1.4, guard: 1.6 };
const UNDER_SPEED = 45;
const REACH = 0.8;
const biteOf = (a: Ant) => (a.role === "guard" ? 1.4 : 0.6);

/** Move the world on by dt seconds (changing it). */
export function step(w: World, dt: number): World {
  if (w.over) return w;
  const random = w.random;
  w.t += dt;
  if (w.news && w.t > w.news.until) w.news = null;
  const home = w.nests[0];

  // Food turns up now and then; aphids keep making honeydew.
  if (w.t >= w.nextFoodAt) {
    if (w.foods.length < maxFoods(w)) scatterFood(w);
    w.nextFoodAt = w.t + 3 + random() * 3;
  }
  for (const f of w.foods) if (f.kind === "aphids") f.amount = Math.min(FOODS.aphids.amount, f.amount + dt * 0.25);

  // Raids, bigger each time.
  if (w.t >= w.nextRaidAt) {
    w.raids += 1;
    const kind = w.level.raiders[Math.floor(random() * w.level.raiders.length)];
    const base = w.level.raidBase + (w.raids - 1) * w.level.raidGrow;
    const n = Math.max(1, Math.round(kind === "army" ? base * 3 : kind === "bullet" ? base / 3 : base));
    const from = w.spawns[Math.floor(random() * w.spawns.length)];
    const target = kind === "amazon" ? home : nearestNest(w, from);
    for (let i = 0; i < n; i++) spawnEnemy(w, kind, { x: from.x + (random() - 0.5) * 2, y: from.y + (random() - 0.5) * 2 }, from, target.id);
    w.nextRaidAt = w.t + w.level.raidEvery * (0.85 + random() * 0.3);
    say(w, `${ENEMIES[kind].name}! A raid of ${n} is coming${w.nests.length > 1 ? ` for ${target.home ? "the home nest" : "a nest"}` : ""}.`);
  }
  // Hunters come on their own.
  if (w.t >= w.nextHuntAt) {
    const kind = w.level.hunters[Math.floor(random() * w.level.hunters.length)];
    const S = w.size;
    const from =
      kind === "wasp"
        ? [
            { x: random() * S, y: 0.5 },
            { x: S - 0.5, y: random() * S },
            { x: random() * S, y: S - 0.5 },
          ][Math.floor(random() * 3)]
        : w.spawns[Math.floor(random() * w.spawns.length)];
    spawnEnemy(w, kind, from, from, null);
    w.nextHuntAt = w.t + w.level.huntEvery * (0.8 + random() * 0.4);
    say(w, kind === "wasp" ? "A yellowjacket is hunting! Keep soldiers near your foragers." : "A wolf spider is prowling. Send your hero!");
  }

  // The queen lays while there's food and room; nurses help the eggs hatch.
  if (w.t >= w.layAt) {
    w.layAt = w.t + 2.5;
    if (w.store >= 3 && w.ants.length + w.eggs.length < capacity(w)) {
      w.store -= 1;
      w.eggs.push(w.t + 12 / (1 + Math.min(10, count(w, "nurse")) * 0.35));
    }
  }
  const hatched = w.eggs.filter((e) => e <= w.t).length;
  if (hatched) {
    w.eggs = w.eggs.filter((e) => e > w.t);
    for (let i = 0; i < hatched; i++) w.ants.push(newAnt(w, "forage", home, 0));
  }

  // Everyone eats a little now and then; without food, ants starve.
  if (w.t >= w.eatAt) {
    w.eatAt = w.t + MEAL_EVERY;
    const meal = Math.ceil(w.ants.length / PER_FOOD);
    if (w.store >= meal) w.store -= meal;
    else {
      const hungry = meal - w.store;
      w.store = 0;
      const starve = Math.min(w.ants.length, Math.ceil(hungry / 2));
      w.ants.splice(w.ants.length - starve, starve);
      w.lost += starve;
      w.losses.starved += starve;
      if (starve) say(w, `${starve} ant${starve === 1 ? "" : "s"} starved: send out more foragers!`);
    }
  }

  // Jobs: ants that aren't busy take the jobs you've handed out (and if ants were lost, the jobs shrink to fit).
  fitSplit(w);
  const want = wanted(w);
  const have = Object.fromEntries(ROLES.map((r) => [r.id, count(w, r.id)])) as Record<Role, number>;
  for (const a of w.ants) {
    if (have[a.role] <= want[a.role] || a.carrying || a.foe !== null || a.held) continue;
    const need = ROLES.find((r) => have[r.id] < want[r.id]);
    if (!need) break;
    have[a.role]--;
    have[need.id]++;
    a.role = need.id;
    a.food = null;
    a.spot = null;
    a.hp = Math.min(a.hp, need.id === "guard" ? 6 : 3);
    if (a.inside !== null && a.phase === "stay") goUp(a);
  }
  // Soldiers share out the nests to guard.
  const guards = w.ants.filter((a) => a.role === "guard");
  guards.forEach((a, i) => {
    if (a.inside === null) a.nest = w.nests[i % w.nests.length].id;
  });

  // Digging: the more diggers in a nest, the sooner its next chamber.
  for (const nest of w.nests) {
    if (nest.chambers >= MAX_CHAMBERS) continue;
    const diggers = w.ants.filter((a) => a.role === "dig" && a.inside === nest.id && a.phase === "stay").length;
    nest.digging += (dt * diggers) / 40;
    if (nest.digging >= 1) {
      nest.digging = 0;
      nest.chambers += 1;
      say(w, `A new chamber${nest.home ? "" : " in an outer nest"}! Room for ${capacity(w)} ants.`);
      // Diggers move on to the next one.
      for (const a of w.ants)
        if (a.role === "dig" && a.inside === nest.id && a.phase === "stay" && nest.chambers < MAX_CHAMBERS) {
          a.chamber = nest.chambers;
          a.upath = [CHAMBER_SPOTS[parentOf(nest.chambers)], CHAMBER_SPOTS[nest.chambers]].map((p) => ({ ...p }));
          a.phase = "down";
        }
    }
  }

  // Food in reach (and how far each is from its nearest nest).
  const reachFood = w.foods.filter((f) => f.amount >= LOAD && inReach(w, f));

  for (const a of w.ants) {
    if (a.foe !== null || a.held) continue;
    if (a.inside !== null) {
      underground(w, a, dt, reachFood.length > 0);
      continue;
    }
    if (a.role === "forage") {
      if (a.carrying) {
        const nest = w.nests.find((n) => n.id === a.nest) ?? nearestNest(w, a);
        if (moveTo(w, a, a.id, nest.x, nest.y, SPEED.carrying, dt)) enter(w, a, nest, nest.home && nest.chambers > 1 ? 1 : 0);
        continue;
      }
      let food = w.foods.find((f) => f.id === a.food && f.amount >= LOAD && inReach(w, f));
      if (!food) {
        const marked = reachFood.find((f) => f.id === w.marked);
        const near = [...reachFood].sort((p, q) => dist(p, a) - dist(q, a));
        food = marked ?? near[Math.floor(random() * Math.min(3, near.length))];
        a.food = food?.id ?? null;
      }
      if (!food) {
        // Nothing in reach: wait in the nearest nest.
        const nest = nearestNest(w, a);
        if (moveTo(w, a, a.id, nest.x, nest.y, SPEED.worker, dt)) enter(w, a, nest, 0);
        continue;
      }
      if (moveTo(w, a, a.id, food.x, food.y, SPEED.worker, dt) || dist(a, food) < 0.45) {
        food.amount -= LOAD;
        a.carrying = true;
        a.food = null;
        a.nest = nearestNest(w, food).id;
      }
    } else if (a.role === "guard") {
      const post = w.nests.find((n) => n.id === a.nest) ?? home;
      const foe = w.enemies
        .filter((e) => e.state !== "leaving" || e.loot > 0)
        .filter((e) => !ENEMIES[e.kind].flies || e.state === "grabbing")
        .filter((e) => dist(e, post) <= GUARD_RANGE || dist(e, a) <= 3)
        .sort((p, q) => dist(p, a) - dist(q, a))[0];
      if (foe) {
        moveTo(w, a, a.id, foe.x, foe.y, SPEED.guard, dt);
        a.spot = null;
      } else {
        if (!a.spot || dist(a, a.spot) < 0.3 || dist(a.spot, post) > 4) {
          const angle = random() * Math.PI * 2;
          const r = 1 + random() * 2.5;
          const sx = Math.floor(post.x + Math.cos(angle) * r);
          const sy = Math.floor(post.y + Math.sin(angle) * r);
          a.spot = passable(w, sx, sy) ? { x: sx + 0.5, y: sy + 0.5 } : { x: post.x + 0.6, y: post.y + 0.6 };
        }
        moveTo(w, a, a.id, a.spot.x, a.spot.y, SPEED.guard * 0.5, dt);
      }
    } else {
      // Diggers go to the nest to dig; nurses to the queen's.
      const nest = a.role === "dig" ? (digSite(w) ?? home) : home;
      if (moveTo(w, a, a.id, nest.x, nest.y, SPEED.worker, dt)) enter(w, a, nest, a.role === "dig" && nest.chambers < MAX_CHAMBERS ? nest.chambers : 0);
    }
  }
  w.foods = w.foods.filter((f) => f.amount >= LOAD || f.kind === "aphids");
  if (w.marked !== null && !w.foods.some((f) => f.id === w.marked)) w.marked = null;

  moveHero(w, dt);
  for (const e of w.enemies) moveEnemy(w, e, dt);
  fight(w, dt);

  if (w.t >= w.level.season || (w.ants.length === 0 && w.eggs.length === 0)) {
    w.over = true;
    w.won = w.ants.length >= w.level.goal;
  }
  return w;
}

/** An ant inside a nest: walk the tunnels, do its job, come back up. */
function underground(w: World, a: Ant, dt: number, foodInReach: boolean) {
  const nest = w.nests.find((n) => n.id === a.inside);
  if (!nest) {
    a.inside = null;
    return;
  }
  if (a.upath.length) {
    walkUnder(a, UNDER_SPEED, dt);
    if (a.upath.length) return;
    if (a.phase === "up") {
      // Out on the surface.
      a.inside = null;
      a.x = nest.x + jitter(a.id, 3) * 2;
      a.y = nest.y + jitter(a.id, 4) * 2;
      return;
    }
    // Arrived.
    a.phase = "stay";
    if (a.role === "forage" && a.carrying) {
      a.carrying = false;
      w.store += LOAD;
      w.gathered += LOAD;
    }
    a.stay = a.role === "forage" ? (foodInReach ? 1 : 5) : 3;
    return;
  }
  if (a.phase === "up") {
    a.phase = "stay";
    a.stay = 0;
    return;
  }
  a.stay -= dt;
  if (a.stay > 0) return;
  if (a.role === "nurse" && nest.home) {
    // Potter about the eggs.
    const c = CHAMBER_SPOTS[0];
    a.chamber = 0;
    a.upath = [{ x: c.x + (w.random() - 0.5) * c.rx * 1.4, y: c.y + (w.random() - 0.3) * c.ry * 0.6 }];
    a.phase = "down";
    return;
  }
  if (a.role === "dig" && nest.chambers < MAX_CHAMBERS && digSite(w)?.chambers === nest.chambers) {
    a.stay = 2;
    return;
  }
  if (a.role === "dig" && !digSite(w)) {
    a.stay = 5;
    return;
  }
  goUp(a);
}

/** An enemy turns up (raiders head for the target nest). */
export function spawnEnemy(w: World, kind: EnemyKind, at: Point, from: Point, target: number | null): Enemy {
  const def = ENEMIES[kind];
  const e: Enemy = {
    id: w.nextId++,
    kind,
    hp: def.hp,
    maxHp: def.hp,
    x: at.x,
    y: at.y,
    state: "coming",
    target,
    from: { ...from },
    loot: 0,
    until: w.t + (kind === "spider" ? 90 : 45),
    grabUntil: 0,
    pounceAt: 0,
    fighting: false,
    facing: Math.PI,
  };
  w.enemies.push(e);
  return e;
}

function moveHero(w: World, dt: number) {
  const h = w.hero;
  if (h.downUntil > 0) {
    if (w.t < h.downUntil) return;
    // Back on its feet, at home.
    h.downUntil = 0;
    h.hp = HERO_HP;
    h.x = w.nests[0].x + 1.2;
    h.y = w.nests[0].y + 0.6;
    h.goal = null;
    say(w, "Your hero is back on its feet.");
  }
  if (h.fighting) return;
  if (h.goal) {
    if (moveTo(w, h, 0, h.goal.x, h.goal.y, HERO_SPEED, dt)) h.goal = null;
    return;
  }
  // Nothing to do: go for raiders close by, and get better.
  const foe = w.enemies.filter((e) => (!ENEMIES[e.kind].flies || e.state === "grabbing") && dist(e, h) <= 3).sort((p, q) => dist(p, h) - dist(q, h))[0];
  if (foe) moveTo(w, h, 0, foe.x, foe.y, HERO_SPEED, dt);
  else h.hp = Math.min(HERO_HP, h.hp + dt * 2);
}

function moveEnemy(w: World, e: Enemy, dt: number) {
  const def = ENEMIES[e.kind];
  if (e.fighting) return;
  const leave = () => {
    e.state = "leaving";
    e.target = null;
  };
  if (e.state === "leaving") {
    const there = def.flies ? flyTo(e, e.from.x, e.from.y, def.speed, dt) : moveTo(w, e, e.id, e.from.x, e.from.y, def.speed, dt);
    if (there) e.hp = -Infinity; // Gone home (not beaten).
    return;
  }
  if (e.kind === "wasp") {
    const prey = w.ants.find((a) => a.id === e.target && a.inside === null);
    if (e.state === "grabbing") {
      if (!prey) {
        e.state = "coming";
        e.target = null;
      } else if (w.t >= e.grabUntil) {
        // Away with it.
        prey.hp = -Infinity;
        w.losses.wasps += 1;
        e.loot = 1;
        say(w, "A wasp carried off one of your ants!");
        leave();
      }
      return;
    }
    if (w.t > e.until) return leave();
    const target =
      prey ??
      w.ants
        .filter((a) => a.inside === null && !a.held)
        .sort((p, q) => dist(p, e) - dist(q, e))[0];
    if (!target) return;
    e.target = target.id;
    if (flyTo(e, target.x, target.y, def.speed, dt) || dist(e, target) < 0.35) {
      e.state = "grabbing";
      e.grabUntil = w.t + 1.6;
      target.held = true;
      target.foe = e.id;
    }
    return;
  }
  if (e.kind === "spider") {
    if (w.t > e.until || e.hp < e.maxHp * 0.35) return leave();
    // Pounce on an ant within reach.
    const near = w.ants.filter((a) => a.inside === null && !a.held).sort((p, q) => dist(p, e) - dist(q, e));
    if (near[0] && dist(near[0], e) < 0.9 && w.t >= e.pounceAt) {
      near[0].hp = -Infinity;
      w.losses.spiders += 1;
      e.pounceAt = w.t + 2.2;
      return;
    }
    // Stalk ants close by, or lurk by the food your foragers come to.
    const prey = near[0] && dist(near[0], e) < 6 ? near[0] : null;
    const foods = w.foods.filter((f) => inReach(w, f));
    const lurk = prey ?? [...(foods.length ? foods : w.foods)].sort((p, q) => dist(p, e) - dist(q, e))[0];
    if (lurk && dist(lurk, e) > 0.6) moveTo(w, e, e.id, lurk.x, lurk.y, def.speed, dt);
    return;
  }
  // Raiders: to the nest, take what they came for, go home.
  const nest = w.nests.find((n) => n.id === e.target) ?? nearestNest(w, e);
  e.target = nest.id;
  if (moveTo(w, e, e.id, nest.x, nest.y, def.speed, dt) || dist(e, nest) < 0.6) {
    if (def.steals === "eggs" && w.eggs.length) {
      e.loot = Math.min(def.loot, w.eggs.length);
      w.eggs.splice(w.eggs.length - e.loot, e.loot);
      say(w, `Amazon ants stole ${e.loot === 1 ? "an egg" : `${e.loot} eggs`}!`);
    } else {
      e.loot = Math.min(def.loot, Math.floor(w.store));
      w.store -= e.loot;
      if (e.loot) say(w, `${def.name} stole ${e.loot} food!`);
    }
    leave();
  }
}

/** Everyone next to an enemy fights it; it bites back. */
function fight(w: World, dt: number) {
  for (const a of w.ants) if (!a.held) a.foe = null;
  const h = w.hero;
  h.fighting = false;
  const busy = new Set<number>();
  let heroBusy = h.downUntil > 0;
  for (const e of w.enemies) {
    e.fighting = false;
    const def = ENEMIES[e.kind];
    if (def.flies && e.state !== "grabbing") continue;
    const ants = w.ants.filter((a) => a.inside === null && !a.held && !busy.has(a.id) && a.hp > 0 && dist(a, e) <= REACH * (def.size > 2 ? 1.4 : 1));
    const hero = !heroBusy && !h.goal && dist(h, e) <= REACH * (def.size > 2 ? 1.6 : 1.2);
    if (!ants.length && !hero) continue;
    e.fighting = true;
    let damage = 0;
    for (const a of ants) {
      busy.add(a.id);
      a.foe = e.id;
      damage += biteOf(a);
    }
    if (hero) {
      heroBusy = true;
      h.fighting = true;
      damage += HERO_BITE;
    }
    e.hp -= damage * dt;
    // It bites one of them: an ant if it can (the hero's tougher).
    if (ants.length) ants[0].hp -= def.bite * dt;
    else h.hp -= def.bite * dt;
  }
  // The beaten drop what they took; the ones that got home are just gone.
  for (const e of w.enemies) {
    if (e.hp > 0 || e.hp === -Infinity) continue;
    w.defeated += 1;
    if (e.loot && ENEMIES[e.kind].steals === "food") w.store += e.loot;
    if (e.loot && ENEMIES[e.kind].steals === "eggs") for (let i = 0; i < e.loot; i++) w.eggs.push(w.t + 6);
  }
  const gone = new Set(w.enemies.filter((e) => e.hp <= 0).map((e) => e.id));
  w.enemies = w.enemies.filter((e) => e.hp > 0);
  // Ants a beaten wasp was holding are free.
  for (const a of w.ants)
    if (a.held && (a.foe === null || gone.has(a.foe))) {
      a.held = false;
      a.foe = null;
    }
  const fallen = w.ants.filter((a) => a.hp <= 0);
  if (fallen.length) {
    w.ants = w.ants.filter((a) => a.hp > 0);
    w.lost += fallen.length;
    w.losses.fighting += fallen.filter((a) => a.hp !== -Infinity).length;
  }
  if (h.hp <= 0 && h.downUntil === 0) {
    h.hp = 0;
    h.downUntil = w.t + HERO_DOWN;
    h.goal = null;
    h.fighting = false;
    say(w, `Your hero is down! Back in ${HERO_DOWN} seconds.`);
  }
}

/** The season's score: every ant, a point for every three food, two for each enemy beaten, five for each extra nest; times the level's worth. */
export const colonyScore = (w: World) => Math.round((w.ants.length + Math.floor(w.store / 3) + w.defeated * 2 + (w.nests.length - 1) * 5) * w.level.worth);

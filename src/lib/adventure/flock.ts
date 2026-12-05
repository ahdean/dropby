/**
 * Flock & Fangs: a game of sheep and wolves. The sheep build farms to wall
 * themselves in; the wolves hunt them. A sheep is one tile and slips
 * through a one-tile gap; a wolf is two tiles by two and only fits through
 * gaps two wide, so a wall with a one-tile door keeps wolves out while sheep
 * come and go. Wolves break farms by biting them, and catch a sheep they
 * run over or snap at one right beside them. A caught sheep is dragged to
 * the catching wolf's den, a fenced pen; any free sheep that walks onto it
 * there sets it free. The sheep win if any of them is still free when the
 * time is up; the wolves win by penning them all.
 *
 * Farms: medium (free), small (cheap, and earns its owner gold), hard (two
 * bites), thorn (stings the wolf that breaks it, which stops for a moment),
 * stone (four bites) and large (a 2 × 2 barn, three bites). Sheep earn gold
 * slowly all the time, and can clear their own farms (half the cost back).
 *
 * Five terrains (meadow, pine wood, rivers, snow, lava), each its own size:
 * the five levels, played as a sheep with more wolves and fewer sheep each
 * time, or any of them in free play. Everyone but the player is played by
 * the computer. The rules are here (no drawing); the screen is
 * components/adventure/FlockGame.tsx.
 */

export type Dir = "up" | "down" | "left" | "right";
export const DIRS: Dir[] = ["up", "down", "left", "right"];
export const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export type FarmId = "medium" | "small" | "hard" | "thorn" | "stone" | "large";

export interface FarmKind {
  name: string;
  emoji: string;
  cost: number;
  hp: number;
  /** Tiles across (and down). */
  size: 1 | 2;
  blurb: string;
  /** Gold a second it earns whoever built it. */
  earns?: number;
  /** Seconds a wolf stops for when it breaks this. */
  stun?: number;
}

export const FARMS: Record<FarmId, FarmKind> = {
  medium: { name: "Medium farm", emoji: "🌾", cost: 0, hp: 1, size: 1, blurb: "A hay field that blocks the way. One bite breaks it." },
  small: { name: "Small farm", emoji: "🌱", cost: 3, hp: 1, size: 1, blurb: "A clover patch that earns you gold while it stands.", earns: 0.34 },
  hard: { name: "Hard farm", emoji: "🧱", cost: 6, hp: 2, size: 1, blurb: "A thick hedge: takes two bites." },
  thorn: { name: "Thorn farm", emoji: "🌵", cost: 8, hp: 1, size: 1, blurb: "Brambles: the wolf that breaks it stops, stung, for two seconds.", stun: 2 },
  stone: { name: "Stone farm", emoji: "🪨", cost: 16, hp: 4, size: 1, blurb: "A stone fold: takes four bites." },
  large: { name: "Large farm", emoji: "🏚️", cost: 12, hp: 3, size: 2, blurb: "A barn two tiles by two: blocks a lot at once, takes three bites." },
};
export const FARM_IDS = Object.keys(FARMS) as FarmId[];

/** Seconds a step takes. Sheep are a little quicker, until a wolf sprints. */
export const SHEEP_STEP = 0.15;
export const WOLF_STEP = 0.17;
/** A sprinting wolf's step, against a walking one's. */
export const SPRINT_PACE = 0.55;
/** Steps through deep snow or ash take this much longer. */
export const SLOW_PACE = 1.7;
/** Seconds between a wolf's bites, and between a sheep's farms. */
export const WOLF_BITE = 1;
export const BUILD_WAIT = 0.25;
export const SPRINT_TIME = 2;
export const SPRINT_WAIT = 10;
export const START_GOLD = 10;
/** Every sheep's own gold a second. */
export const BASE_GOLD = 0.5;
/** Seconds before the wolves wake. */
export const RELEASE = 12;
/** Seconds a sheep just set free can't be caught. */
export const FREED_SAFE = 2;
/** The longest gap between two taps that clear a farm. */
export const TAP_GAP = 0.45;

// --- Terrains and levels ------------------------------------------------------------------------

export type Terrain = "meadow" | "forest" | "river" | "snow" | "volcano";

export interface TerrainKind {
  name: string;
  emoji: string;
  w: number;
  h: number;
  blurb: string;
}

export const TERRAINS: Record<Terrain, TerrainKind> = {
  meadow: { name: "Meadow", emoji: "🌼", w: 44, h: 32, blurb: "Open grass and a few rocks." },
  forest: { name: "Pine Wood", emoji: "🌲", w: 46, h: 34, blurb: "Stands of pines, and narrow ways between them." },
  river: { name: "Two Rivers", emoji: "🏞️", w: 52, h: 36, blurb: "Wolves can't swim: plank bridges one tile wide are for sheep only; fords two wide let wolves across." },
  snow: { name: "Snowbound Hills", emoji: "❄️", w: 54, h: 38, blurb: "Frozen ponds, ice boulders, and deep snow that slows everyone down." },
  volcano: { name: "Ember Badlands", emoji: "🌋", w: 60, h: 40, blurb: "Rivers of lava, black rock, and ash that slows everyone down." },
};
export const TERRAIN_IDS = Object.keys(TERRAINS) as Terrain[];

/** The levels: played as a sheep, each with more wolves and fewer sheep than the last. */
export interface FlockLevel {
  terrain: Terrain;
  sheep: number;
  wolves: number;
  minutes: number;
}

export const FLOCK_LEVELS: readonly FlockLevel[] = [
  { terrain: "meadow", sheep: 10, wolves: 2, minutes: 3 },
  { terrain: "forest", sheep: 9, wolves: 3, minutes: 3 },
  { terrain: "river", sheep: 9, wolves: 4, minutes: 3 },
  { terrain: "snow", sheep: 8, wolves: 4, minutes: 3 },
  { terrain: "volcano", sheep: 7, wolves: 5, minutes: 3 },
];

export const levelName = (i: number) => TERRAINS[FLOCK_LEVELS[i].terrain].name;

/** The options for playing a level. */
export function levelOptions(i: number): FlockOptions {
  const l = FLOCK_LEVELS[i];
  return { side: "sheep", sheep: l.sheep, wolves: l.wolves, minutes: l.minutes, terrain: l.terrain, level: i };
}

/** What the ground is, tile by tile. Water, lava and obstacles (rocks, pines, boulders) block the way. */
export const GROUND = { grass: 0, water: 1, lava: 2, slow: 3, bridge: 4, dirt: 5, obstacle: 6 } as const;
const blocks = (g: number) => g === GROUND.water || g === GROUND.lava || g === GROUND.obstacle;

export interface Farm {
  id: number;
  kind: FarmId;
  x: number;
  y: number;
  size: 1 | 2;
  hp: number;
  owner: number;
}

interface Mover {
  id: number;
  x: number;
  y: number;
  /** Where it stepped from, and when (for drawing it on its way). */
  px: number;
  py: number;
  movedAt: number;
  /** When it can step again. */
  ready: number;
  player: boolean;
}

export interface Sheep extends Mover {
  /** Free (not in a pen). */
  alive: boolean;
  /** When it was last caught (null: never). */
  caughtAt: number | null;
  /** Seconds it's been free, all told. */
  freeTime: number;
  /** Can't be caught until (just set free). */
  safeUntil: number;
  /** Sheep it has set free. */
  rescues: number;
  gold: number;
  earned: number;
  built: number;
  /** When it can build again. */
  buildReady: number;
  /** The computer's plan: where it lives and the side its door's on. */
  home: { x: number; y: number; door: Dir };
  /** The penned sheep the computer is off to set free (-1: none). */
  rescuing: number;
}

export interface Wolf extends Mover {
  stunUntil: number;
  sprintUntil: number;
  sprintReady: number;
  nextBite: number;
  caught: number;
  broken: number;
  /** Its den, where it drags the sheep it catches: a pen of 4 × 4 tiles from here. */
  pen: { x: number; y: number };
}

export interface FlockOptions {
  sheep: number;
  wolves: number;
  side: "sheep" | "wolf";
  /** Minutes the round lasts. */
  minutes: number;
  terrain?: Terrain;
  /** Which level this is (none: free play). */
  level?: number | null;
  /** Everyone played by the computer (for testing the balance). */
  watch?: boolean;
}

export interface Flock {
  w: number;
  h: number;
  t: number;
  length: number;
  side: "sheep" | "wolf";
  terrain: Terrain;
  level: number | null;
  /** Ground the way's blocked by (water, lava, rocks and trees). */
  rock: Uint8Array;
  ground: Uint8Array;
  farmAt: Int32Array;
  farms: Map<number, Farm>;
  nextFarm: number;
  sheep: Sheep[];
  wolves: Wolf[];
  over: boolean;
  /** Did the player's side win? */
  won: boolean | null;
  /** What just happened, newest last (a few). */
  events: { t: number; text: string; good: boolean }[];
  /** The player's last tap at one of their own farms (a second tap soon after clears it). */
  tap: { dir: Dir; farm: number; t: number } | null;
  /** The computer's maps (redone a few times a second). */
  reach: Int16Array;
  chase: Float64Array;
  thinkAt: number;
}

export interface FlockInput {
  /** The way the player is holding to walk. */
  move: Dir | null;
  /** Build (a sheep) or bite (a wolf) this way, once. */
  act: Dir | null;
  farm: FarmId;
  /** A wolf's sprint, once. */
  sprint?: boolean;
}

const FAR = 9999;
const idx = (f: Flock, x: number, y: number) => y * f.w + x;
const inside = (f: Flock, x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h;

/** A tile is open: no water, lava, rock or tree, and no farm. */
export const open = (f: Flock, x: number, y: number) => inside(f, x, y) && !f.rock[idx(f, x, y)] && f.farmAt[idx(f, x, y)] < 0;

/** Can a wolf stand with its top-left corner here (all four tiles open)? */
export const wolfFits = (f: Flock, x: number, y: number) => open(f, x, y) && open(f, x + 1, y) && open(f, x, y + 1) && open(f, x + 1, y + 1);

/** Steps a wolf is from a tile: 0 standing on it, 1 right beside it (in snapping reach). */
function gap(w: { x: number; y: number }, x: number, y: number) {
  const dx = x < w.x ? w.x - x : x > w.x + 1 ? x - w.x - 1 : 0;
  const dy = y < w.y ? w.y - y : y > w.y + 1 ? y - w.y - 1 : 0;
  return dx + dy;
}
const covers = (w: { x: number; y: number }, x: number, y: number) => gap(w, x, y) === 0;

/** Where a wolf can stand (top-left corners) to be on a tile or right beside it. */
const NEAR: [number, number][] = [
  [0, 0],
  [-1, 0],
  [0, -1],
  [-1, -1],
  [1, 0],
  [1, -1],
  [-2, 0],
  [-2, -1],
  [0, 1],
  [-1, 1],
  [0, -2],
  [-1, -2],
];

const awake = (f: Flock) => f.t >= RELEASE;

function say(f: Flock, text: string, good: boolean) {
  f.events.push({ t: f.t, text, good });
  if (f.events.length > 4) f.events.shift();
}

// --- Making the land ----------------------------------------------------------------------------

function setGround(f: Flock, x: number, y: number, g: number) {
  if (!inside(f, x, y)) return;
  const k = idx(f, x, y);
  f.ground[k] = g;
  f.rock[k] = blocks(g) ? 1 : 0;
}

/** A rough round patch of some ground. */
function blob(f: Flock, cx: number, cy: number, rx: number, ry: number, g: number, random: () => number, fill = 1) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1 - random() * 0.25 && random() < fill) setGround(f, x, y, g);
    }
}

/** Little clumps of rocks (or trees, or boulders). */
function clumps(f: Flock, count: number, most: number, random: () => number) {
  for (let k = 0; k < count; k++) {
    const cx = 2 + Math.floor(random() * (f.w - 4));
    const cy = 2 + Math.floor(random() * (f.h - 4));
    const n = 1 + Math.floor(random() * most);
    for (let i = 0; i < n; i++) setGround(f, cx + Math.floor(random() * 3) - 1, cy + Math.floor(random() * 3) - 1, GROUND.obstacle);
  }
}

/** A winding band of water or lava across the map, two tiles thick; returns where it runs. */
function river(f: Flock, across: boolean, at: number, from: number, to: number, g: number, random: () => number): [number, number][] {
  const phase = random() * 6;
  const sway = 2 + random() * 2;
  const run: [number, number][] = [];
  for (let i = from; i <= to; i++) {
    const c = Math.round(at + Math.sin(i / 5 + phase) * sway);
    for (let j = 0; j < 2; j++) {
      const [x, y] = across ? [i, c + j] : [c + j, i];
      setGround(f, x, y, g);
    }
    run.push(across ? [i, c] : [c, i]);
  }
  return run;
}

/** Crossings over a river: planks one tile wide (sheep only), or fords three wide (wolves too). */
function crossings(f: Flock, run: [number, number][], across: boolean, planks: number, fords: number, plank: number, ford: number, random: () => number) {
  const n = run.length;
  const spots: number[] = [];
  for (let i = 0; i < planks + fords; i++) spots.push(Math.floor(((i + 0.5 + (random() - 0.5) * 0.5) / (planks + fords)) * n));
  // Mix the fords in among the planks.
  const fordAt = new Set<number>();
  for (let i = 0; i < fords; i++) fordAt.add(Math.floor(((i + 0.5) / fords) * (planks + fords)));
  spots.forEach((s, i) => {
    const width = fordAt.has(i) ? 3 : 1;
    for (let w = 0; w < width; w++) {
      const p = run[Math.max(0, Math.min(n - 1, s + w))];
      if (!p) continue;
      for (let j = -1; j < 3; j++) {
        const [x, y] = across ? [p[0], p[1] + j] : [p[0] + j, p[1]];
        if (inside(f, x, y) && blocks(f.ground[idx(f, x, y)]) && f.ground[idx(f, x, y)] !== GROUND.obstacle) setGround(f, x, y, width > 1 ? ford : plank);
      }
    }
  });
}

function makeTerrain(f: Flock, random: () => number) {
  const { w, h } = f;
  const area = w * h;
  switch (f.terrain) {
    case "meadow":
      clumps(f, Math.round((16 * area) / 1408), 4, random);
      break;
    case "forest":
      for (let k = 0; k < Math.round(area / 55); k++) blob(f, 2 + random() * (w - 4), 2 + random() * (h - 4), 1 + random() * 2.2, 1 + random() * 2.2, GROUND.obstacle, random, 0.6);
      clumps(f, Math.round(area / 90), 2, random);
      break;
    case "river": {
      const main = river(f, false, w * (0.42 + random() * 0.16), 0, h - 1, GROUND.water, random);
      crossings(f, main, false, 4, 2, GROUND.bridge, GROUND.bridge, random);
      // A second, smaller river into the first, from one side.
      const left = random() < 0.5;
      const mid = main[Math.floor(h / 2)][0];
      const branch = river(f, true, h * (0.3 + random() * 0.4), left ? 0 : mid + 2, left ? mid - 1 : w - 1, GROUND.water, random);
      crossings(f, branch, true, 2, 1, GROUND.bridge, GROUND.bridge, random);
      clumps(f, Math.round(area / 150), 3, random);
      break;
    }
    case "snow":
      for (let k = 0; k < 5; k++) blob(f, 6 + random() * (w - 12), 5 + random() * (h - 10), 2 + random() * 2.5, 1.5 + random() * 2, GROUND.water, random);
      for (let k = 0; k < 12; k++) blob(f, 3 + random() * (w - 6), 3 + random() * (h - 6), 2 + random() * 3, 1.5 + random() * 2.5, GROUND.slow, random, 0.9);
      clumps(f, Math.round(area / 110), 3, random);
      break;
    case "volcano": {
      for (let k = 0; k < 3; k++) {
        const across = k % 2 === 1;
        const run = across ? river(f, true, h * (0.25 + k * 0.25), 0, w - 1, GROUND.lava, random) : river(f, false, w * (0.25 + k * 0.25), 0, h - 1, GROUND.lava, random);
        crossings(f, run, across, 3, 2, GROUND.dirt, GROUND.dirt, random);
      }
      for (let k = 0; k < 9; k++) blob(f, 3 + random() * (w - 6), 3 + random() * (h - 6), 2 + random() * 3, 1.5 + random() * 2.5, GROUND.slow, random, 0.85);
      clumps(f, Math.round(area / 100), 4, random);
      break;
    }
  }
}

/** Open the way, two tiles wide, from one place to another (water becomes a ford, lava cools, rocks go). */
function carve(f: Flock, ax: number, ay: number, bx: number, by: number, wide: number) {
  const clear = (x: number, y: number) => {
    if (!inside(f, x, y) || !f.rock[idx(f, x, y)]) return;
    const g = f.ground[idx(f, x, y)];
    setGround(f, x, y, g === GROUND.water ? GROUND.bridge : g === GROUND.lava ? GROUND.dirt : GROUND.grass);
  };
  const sx = Math.sign(bx - ax);
  for (let x = ax; x !== bx + sx && sx !== 0; x += sx) for (let j = 0; j < wide; j++) clear(x, ay + j);
  const sy = Math.sign(by - ay);
  for (let y = ay; y !== by + sy && sy !== 0; y += sy) for (let j = 0; j < wide; j++) clear(bx + j, y);
}

/** Where wolves can stand, walking from the first den (before any farms). */
function wolfLand(f: Flock): Uint8Array {
  const seen = new Uint8Array(f.w * f.h);
  const start = f.wolves[0];
  const queue = [idx(f, start.x, start.y)];
  seen[queue[0]] = 1;
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % f.w;
    const y = (k - x) / f.w;
    for (const [dx, dy] of Object.values(DV)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx + 1 >= f.w || ny + 1 >= f.h) continue;
      const nk = idx(f, nx, ny);
      if (seen[nk] || !wolfFits(f, nx, ny)) continue;
      seen[nk] = 1;
      queue.push(nk);
    }
  }
  return seen;
}

/** Tiles no wolf could ever stand on or beside: there are none, so nowhere's a perfect hiding place. */
function hidingPlaces(f: Flock, land: Uint8Array): number[] {
  const out: number[] = [];
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      if (f.rock[idx(f, x, y)]) continue;
      const near = NEAR.some(([ox, oy]) => {
        const px = x + ox;
        const py = y + oy;
        return px >= 0 && py >= 0 && px + 1 < f.w && py + 1 < f.h && land[idx(f, px, py)];
      });
      if (!near) out.push(idx(f, x, y));
    }
  return out;
}

/** Make sure every den, home and open tile can be reached by the wolves. */
function joinUp(f: Flock) {
  const cx = Math.floor(f.w / 2) - 1;
  const cy = Math.floor(f.h / 2) - 1;
  for (let round = 0; round < 8; round++) {
    let land = wolfLand(f);
    let changed = false;
    // Every den joined to the middle, and the middle to the first den.
    if (!land[idx(f, cx, cy)]) {
      carve(f, f.wolves[0].x, f.wolves[0].y, cx, cy, 2);
      changed = true;
      land = wolfLand(f);
    }
    for (const w of f.wolves)
      if (!land[idx(f, w.x, w.y)]) {
        carve(f, w.x, w.y, cx, cy, 2);
        changed = true;
      }
    if (changed) land = wolfLand(f);
    // Pockets no wolf can get near: little ones are filled in, bigger ones get a way in.
    const hidden = hidingPlaces(f, land);
    if (!hidden.length) return;
    const left = new Set(hidden);
    for (const k of hidden) {
      if (!left.has(k)) continue;
      const group = [k];
      left.delete(k);
      for (let q = 0; q < group.length; q++) {
        const x = group[q] % f.w;
        const y = (group[q] - x) / f.w;
        for (const [dx, dy] of Object.values(DV)) {
          const nk = idx(f, x + dx, y + dy);
          if (inside(f, x + dx, y + dy) && left.has(nk)) {
            left.delete(nk);
            group.push(nk);
          }
        }
      }
      const x = group[0] % f.w;
      const y = (group[0] - x) / f.w;
      if (group.length <= 3) for (const g of group) setGround(f, g % f.w, (g - (g % f.w)) / f.w, GROUND.obstacle);
      else carve(f, Math.min(x, f.w - 2), Math.min(y, f.h - 2), cx, cy, 2);
    }
  }
  // Anything still out of reach is filled in.
  for (const k of hidingPlaces(f, wolfLand(f))) setGround(f, k % f.w, (k - (k % f.w)) / f.w, GROUND.obstacle);
}

export function createFlock(opts: FlockOptions, random: () => number): Flock {
  const terrain = opts.terrain ?? "meadow";
  const { w, h } = TERRAINS[terrain];
  const f: Flock = {
    w,
    h,
    t: 0,
    length: Math.max(1, opts.minutes) * 60,
    side: opts.side,
    terrain,
    level: opts.level ?? null,
    rock: new Uint8Array(w * h),
    ground: new Uint8Array(w * h),
    farmAt: new Int32Array(w * h).fill(-1),
    farms: new Map(),
    nextFarm: 1,
    sheep: [],
    wolves: [],
    over: false,
    won: null,
    events: [],
    tap: null,
    reach: new Int16Array(w * h).fill(FAR),
    chase: new Float64Array(w * h).fill(FAR),
    thinkAt: 0,
  };
  makeTerrain(f, random);
  // The dens: the corners first, then the middle of the top and bottom. Each is a pen of 4 × 4, on bare earth.
  const dens: [number, number][] = [
    [1, 1],
    [w - 3, h - 3],
    [w - 3, 1],
    [1, h - 3],
    [Math.floor(w / 2) - 1, 1],
    [Math.floor(w / 2) - 1, h - 3],
  ];
  const wolfCount = Math.max(1, Math.min(dens.length, Math.floor(opts.wolves)));
  // (Only the dens in use: the others stay as they are, so a river isn't cut short by an empty one.)
  dens.slice(0, wolfCount).forEach(([dx, dy]) => {
    for (let y = dy - 2; y <= dy + 3; y++) for (let x = dx - 2; x <= dx + 3; x++) setGround(f, x, y, x >= dx - 1 && x <= dx + 2 && y >= dy - 1 && y <= dy + 2 ? GROUND.dirt : GROUND.grass);
  });
  const nearDen = (x: number, y: number, d: number) => dens.some(([cx, cy]) => Math.abs(cx - x) < d && Math.abs(cy - y) < d);
  for (let i = 0; i < wolfCount; i++) {
    const [x, y] = dens[i];
    f.wolves.push({ id: i, x, y, px: x, py: y, movedAt: -1, ready: RELEASE, player: !opts.watch && opts.side === "wolf" && i === 0, stunUntil: 0, sprintUntil: 0, sprintReady: RELEASE, nextBite: 0, caught: 0, broken: 0, pen: { x: x - 1, y: y - 1 } });
  }
  // The middle, where the flock starts, is clear.
  const mx = Math.floor(w / 2);
  const my = Math.floor(h / 2);
  for (let y = my - 2; y <= my + 2; y++) for (let x = mx - 4; x <= mx + 4; x++) setGround(f, x, y, GROUND.grass);
  // Homes for the sheep, spread out, away from the dens, on dry land (rocks and trees are cleared from them).
  const sheepCount = Math.max(1, Math.min(16, Math.floor(opts.sheep)));
  const homes: { x: number; y: number; door: Dir }[] = [];
  const wet = (x: number, y: number) => !inside(f, x, y) || [GROUND.water, GROUND.lava, GROUND.dirt].includes(f.ground[idx(f, x, y)] as 1 | 2 | 5);
  for (let tries = 0; homes.length < sheepCount && tries < 5000; tries++) {
    const x = 4 + Math.floor(random() * (w - 8));
    const y = 4 + Math.floor(random() * (h - 8));
    const spread = tries < 2000 ? 8 : tries < 3200 ? 6 : tries < 4200 ? 4 : 2;
    if (nearDen(x, y, 9) || homes.some((o) => Math.abs(o.x - x) < spread && Math.abs(o.y - y) < spread)) continue;
    let dry = true;
    for (let yy = y - 2; yy <= y + 2 && dry; yy++) for (let xx = x - 2; xx <= x + 2 && dry; xx++) if (wet(xx, yy)) dry = false;
    const door = DIRS[Math.floor(random() * 4)];
    const [dx, dy] = DV[door];
    if (!dry || wet(x + dx * 3, y + dy * 3) || wet(x + dx * 4, y + dy * 4)) continue;
    homes.push({ x, y, door });
  }
  while (homes.length < sheepCount) homes.push({ x: mx, y: my, door: DIRS[homes.length % 4] });
  for (const hm of homes) {
    for (let y = hm.y - 2; y <= hm.y + 2; y++) for (let x = hm.x - 2; x <= hm.x + 2; x++) setGround(f, x, y, GROUND.grass);
    const [dx, dy] = DV[hm.door];
    for (let r = 3; r <= 4; r++) setGround(f, hm.x + dx * r, hm.y + dy * r, GROUND.grass);
  }
  joinUp(f);
  for (let i = 0; i < sheepCount; i++) {
    const sx = mx - 2 + (i % 5);
    const sy = my - 1 + Math.floor(i / 5);
    f.sheep.push({
      id: i,
      x: sx,
      y: sy,
      px: sx,
      py: sy,
      movedAt: -1,
      ready: 0,
      player: !opts.watch && opts.side === "sheep" && i === 0,
      alive: true,
      caughtAt: null,
      freeTime: 0,
      safeUntil: 0,
      rescues: 0,
      gold: START_GOLD,
      earned: 0,
      built: 0,
      buildReady: 0,
      home: homes[i],
      rescuing: -1,
    });
  }
  return f;
}

// --- Farms --------------------------------------------------------------------------------------

/** The tiles a farm would cover, built by a sheep at x, y toward a direction. */
export function farmSpot(x: number, y: number, dir: Dir, size: 1 | 2): { x: number; y: number } {
  const [dx, dy] = DV[dir];
  if (size === 1) return { x: x + dx, y: y + dy };
  // A barn: its near side against the sheep, lined up with it.
  return { x: dx < 0 ? x - 2 : dx > 0 ? x + 1 : x, y: dy < 0 ? y - 2 : dy > 0 ? y + 1 : y };
}

/** Why a sheep can't build this here (null: it can). */
export function whyNotBuild(f: Flock, s: Sheep, dir: Dir, kind: FarmId): string | null {
  if (!s.alive) return "Caught";
  const def = FARMS[kind];
  if (s.gold < def.cost) return `Needs ${def.cost} gold`;
  const at = farmSpot(s.x, s.y, dir, def.size);
  for (let y = at.y; y < at.y + def.size; y++)
    for (let x = at.x; x < at.x + def.size; x++) {
      if (!open(f, x, y)) return "No room";
      if (f.sheep.some((o) => o.x === x && o.y === y)) return "A sheep's there";
      if (f.wolves.some((o) => covers(o, x, y))) return "A wolf's there";
    }
  return null;
}

export function build(f: Flock, s: Sheep, dir: Dir, kind: FarmId): boolean {
  if (f.t < s.buildReady || whyNotBuild(f, s, dir, kind)) return false;
  const def = FARMS[kind];
  const at = farmSpot(s.x, s.y, dir, def.size);
  const farm: Farm = { id: f.nextFarm++, kind, x: at.x, y: at.y, size: def.size, hp: def.hp, owner: s.id };
  f.farms.set(farm.id, farm);
  for (let y = at.y; y < at.y + def.size; y++) for (let x = at.x; x < at.x + def.size; x++) f.farmAt[idx(f, x, y)] = farm.id;
  s.gold -= def.cost;
  s.built++;
  s.buildReady = f.t + BUILD_WAIT;
  return true;
}

function removeFarm(f: Flock, farm: Farm) {
  for (let y = farm.y; y < farm.y + farm.size; y++) for (let x = farm.x; x < farm.x + farm.size; x++) f.farmAt[idx(f, x, y)] = -1;
  f.farms.delete(farm.id);
}

/** The farm right next to a sheep, that way (if any). */
export function farmBeside(f: Flock, s: Sheep, dir: Dir): Farm | null {
  const [dx, dy] = DV[dir];
  if (!inside(f, s.x + dx, s.y + dy)) return null;
  const id = f.farmAt[idx(f, s.x + dx, s.y + dy)];
  return id >= 0 ? (f.farms.get(id) ?? null) : null;
}

/** A sheep clears one of its own farms, next to it that way: half what it cost comes back. */
export function clearFarm(f: Flock, s: Sheep, dir: Dir): boolean {
  const farm = farmBeside(f, s, dir);
  if (!s.alive || !farm || farm.owner !== s.id) return false;
  removeFarm(f, farm);
  s.gold += Math.floor(FARMS[farm.kind].cost / 2);
  return true;
}

/** A wolf bites the first farm in its way (one bite; a farm with no bites left falls). */
function bite(f: Flock, wolf: Wolf, dir: Dir): boolean {
  if (f.t < wolf.nextBite || f.t < wolf.stunUntil) return false;
  const [dx, dy] = DV[dir];
  const tiles = dx ? [[wolf.x + (dx > 0 ? 2 : -1), wolf.y], [wolf.x + (dx > 0 ? 2 : -1), wolf.y + 1]] : [[wolf.x, wolf.y + (dy > 0 ? 2 : -1)], [wolf.x + 1, wolf.y + (dy > 0 ? 2 : -1)]];
  for (const [x, y] of tiles) {
    if (!inside(f, x, y)) continue;
    const id = f.farmAt[idx(f, x, y)];
    if (id < 0) continue;
    const farm = f.farms.get(id)!;
    farm.hp--;
    wolf.nextBite = f.t + WOLF_BITE;
    wolf.ready = Math.max(wolf.ready, f.t + WOLF_BITE * 0.6);
    if (farm.hp <= 0) {
      removeFarm(f, farm);
      wolf.broken++;
      const stun = FARMS[farm.kind].stun;
      if (stun) {
        wolf.stunUntil = f.t + stun;
        if (wolf.player) say(f, "Ouch, thorns! Stung for a moment.", false);
      }
    }
    return true;
  }
  return false;
}

// --- Moving -------------------------------------------------------------------------------------

function stepTo(f: Flock, m: Mover, x: number, y: number, wait: number) {
  m.px = m.x;
  m.py = m.y;
  m.x = x;
  m.y = y;
  m.movedAt = f.t;
  m.ready = f.t + wait;
}

const slow = (f: Flock, x: number, y: number) => f.ground[idx(f, x, y)] === GROUND.slow;

/** A sheep steps one tile (if the tile's open). Onto a penned sheep, it sets it free. */
function sheepStep(f: Flock, s: Sheep, dir: Dir): boolean {
  if (!s.alive || f.t < s.ready) return false;
  const [dx, dy] = DV[dir];
  const nx = s.x + dx;
  const ny = s.y + dy;
  if (!open(f, nx, ny)) return false;
  stepTo(f, s, nx, ny, SHEEP_STEP * (slow(f, nx, ny) ? SLOW_PACE : 1));
  for (const c of f.sheep) if (!c.alive && c.x === nx && c.y === ny) free(f, c, s);
  catches(f);
  return true;
}

/** A penned sheep set free by another. */
function free(f: Flock, c: Sheep, by: Sheep) {
  c.alive = true;
  c.safeUntil = f.t + FREED_SAFE;
  c.ready = f.t + 0.2;
  c.rescuing = -1;
  by.rescues++;
  if (by.rescuing === c.id) by.rescuing = -1;
  if (c.player) say(f, "Set free! Run for it.", true);
  else if (by.player) say(f, "You set a sheep free!", true);
  else if (f.side === "wolf") say(f, "A sheep was let out of a pen!", false);
  else say(f, "A sheep was set free from a pen.", true);
}

/** A wolf steps one tile, or bites what's in the way. */
function wolfStep(f: Flock, wolf: Wolf, dir: Dir): boolean {
  if (!awake(f) || f.t < wolf.ready || f.t < wolf.stunUntil) return false;
  const [dx, dy] = DV[dir];
  const nx = wolf.x + dx;
  const ny = wolf.y + dy;
  if (nx < 0 || ny < 0 || nx + 1 >= f.w || ny + 1 >= f.h) return false;
  if (!wolfFits(f, nx, ny)) return bite(f, wolf, dir);
  const deep = slow(f, nx, ny) || slow(f, nx + 1, ny) || slow(f, nx, ny + 1) || slow(f, nx + 1, ny + 1);
  stepTo(f, wolf, nx, ny, WOLF_STEP * (f.t < wolf.sprintUntil ? SPRINT_PACE : 1) * (deep ? SLOW_PACE : 1));
  catches(f);
  return true;
}

/** A free spot in a wolf's pen (not on another penned sheep). */
function penSpot(f: Flock, wolf: Wolf): { x: number; y: number } {
  const { x: px, y: py } = wolf.pen;
  const spots: [number, number][] = [];
  for (let y = py; y < py + 4; y++) for (let x = px; x < px + 4; x++) if (inside(f, x, y) && !f.rock[idx(f, x, y)]) spots.push([x, y]);
  // The middle of the pen last (that's where the wolf lies).
  spots.sort((a, b) => Math.abs(b[0] - px - 1.5) + Math.abs(b[1] - py - 1.5) - (Math.abs(a[0] - px - 1.5) + Math.abs(a[1] - py - 1.5)));
  const empty = spots.find(([x, y]) => !f.sheep.some((s) => !s.alive && s.x === x && s.y === y) && f.farmAt[idx(f, x, y)] < 0);
  const [x, y] = empty ?? spots[0] ?? [px, py];
  return { x, y };
}

/** Any sheep a wolf is on, or right beside, is caught and dragged to that wolf's pen. */
function catches(f: Flock) {
  if (!awake(f)) return;
  for (const s of f.sheep) {
    if (!s.alive || f.t < s.safeUntil) continue;
    const wolf = f.wolves.find((w) => gap(w, s.x, s.y) <= 1);
    if (!wolf) continue;
    s.alive = false;
    s.caughtAt = f.t;
    s.rescuing = -1;
    const at = penSpot(f, wolf);
    Object.assign(s, { x: at.x, y: at.y, px: at.x, py: at.y, movedAt: f.t });
    wolf.caught++;
    const left = f.sheep.filter((o) => o.alive).length;
    if (s.player) say(f, "Caught! You're in a wolf's pen: wait for a friend to set you free.", false);
    else if (wolf.player) say(f, `Caught one! ${left} left.`, true);
    else say(f, `A sheep was caught: ${left} left.`, f.side === "wolf");
  }
}

// --- The computer's maps ------------------------------------------------------------------------

/** How many steps it would take a wolf to reach (or snap at) each tile, walking only where wolves fit. */
function mapReach(f: Flock) {
  const { w, h } = f;
  const dist = new Int16Array(w * h).fill(FAR);
  const queue: number[] = [];
  for (const wolf of f.wolves) {
    const k = idx(f, wolf.x, wolf.y);
    const extra = awake(f) ? 0 : Math.min(FAR - 100, Math.ceil((RELEASE - f.t) / WOLF_STEP));
    if (dist[k] > extra) {
      dist[k] = extra;
      queue.push(k);
    }
  }
  queue.sort((a, b) => dist[a] - dist[b]);
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of Object.values(DV)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx + 1 >= w || ny + 1 >= h) continue;
      const nk = idx(f, nx, ny);
      if (dist[nk] <= dist[k] + 1 || !wolfFits(f, nx, ny)) continue;
      dist[nk] = dist[k] + 1;
      queue.push(nk);
    }
  }
  // A tile is reached when a wolf can stand on it or right beside it.
  f.reach.fill(FAR);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = FAR;
      for (const [ox, oy] of NEAR) {
        const px = x + ox;
        const py = y + oy;
        if (px >= 0 && py >= 0 && px + 1 < w && py + 1 < h) best = Math.min(best, dist[idx(f, px, py)]);
      }
      f.reach[idx(f, x, y)] = best;
    }
}

/** What it costs a wolf to move onto a spot: a step, and bites for any farms there (rocks, water, lava: never). */
function spotCost(f: Flock, x: number, y: number): number {
  if (x < 0 || y < 0 || x + 1 >= f.w || y + 1 >= f.h) return Infinity;
  let c = 1;
  let first = -1;
  for (let yy = y; yy < y + 2; yy++)
    for (let xx = x; xx < x + 2; xx++) {
      const k = idx(f, xx, yy);
      if (f.rock[k]) return Infinity;
      if (f.ground[k] === GROUND.slow) c += 0.35;
      const id = f.farmAt[k];
      if (id >= 0 && id !== first) {
        const farm = f.farms.get(id)!;
        c += farm.hp * 4 + (FARMS[farm.kind].stun ? 6 : 0);
        if (first < 0) first = id;
      }
    }
  return c;
}

/** How dear it is for a wolf to get from each spot to a free sheep (farms cost bites), counted back from the sheep. */
function mapChase(f: Flock) {
  const { w, h } = f;
  const cost = (x: number, y: number) => spotCost(f, x, y);
  const dist = f.chase;
  dist.fill(Infinity);
  const heap: [number, number][] = [];
  const push = (d: number, k: number) => {
    heap.push([d, k]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const s of f.sheep) {
    if (!s.alive) continue;
    for (const [ox, oy] of NEAR) {
      const x = s.x + ox;
      const y = s.y + oy;
      if (x < 0 || y < 0 || x + 1 >= w || y + 1 >= h) continue;
      const c = cost(x, y);
      if (c === Infinity) continue;
      const k = idx(f, x, y);
      if (c - 1 < dist[k]) {
        dist[k] = c - 1;
        push(c - 1, k);
      }
    }
  }
  while (heap.length) {
    const [d, k] = pop();
    if (d > dist[k]) continue;
    const x = k % w;
    const y = (k - x) / w;
    // Moving from a neighbour onto this spot cost what this spot costs.
    const here = cost(x, y);
    for (const [dx, dy] of Object.values(DV)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx + 1 >= w || ny + 1 >= h) continue;
      const nk = idx(f, nx, ny);
      const nd = d + here;
      if (nd < dist[nk] && cost(nx, ny) !== Infinity) {
        dist[nk] = nd;
        push(nd, nk);
      }
    }
  }
}

// --- The computer's sheep -----------------------------------------------------------------------

export interface WallSpot {
  x: number;
  y: number;
  /** 2: the inner ring (a 5 × 5 square's edge); 3: the outer (7 × 7). */
  ring: 2 | 3;
  /** Where a sheep can stand to build it, and which way it faces. */
  from: { x: number; y: number; dir: Dir }[];
}

const FLIP: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

/**
 * The computer's plan for a home: two rings of farms round it, each with a
 * one-tile door on the same side (so the way in is a corridor too narrow
 * for wolves). The rings' corners stay open; they're cut off anyway.
 */
export function wallOf(s: Sheep): WallSpot[] {
  const { x: hx, y: hy, door } = s.home;
  // Never stand in a ring's corner to build: once its neighbours are up it's a trap.
  const corner = (x: number, y: number) => Math.abs(x) === Math.abs(y) && Math.abs(x) >= 2;
  const out: WallSpot[] = [];
  for (const ring of [2, 3] as const)
    for (let k = -(ring - 1); k <= ring - 1; k++)
      for (const side of DIRS) {
        if (side === door && k === 0) continue;
        const [sx, sy] = DV[side];
        const ox = sx ? sx * ring : k;
        const oy = sy ? sy * ring : k;
        const from: WallSpot["from"] = [];
        if (!corner(ox - sx, oy - sy)) from.push({ x: hx + ox - sx, y: hy + oy - sy, dir: side });
        if (!corner(ox + sx, oy + sy)) from.push({ x: hx + ox + sx, y: hy + oy + sy, dir: FLIP[side] });
        out.push({ x: hx + ox, y: hy + oy, ring, from });
      }
  return out;
}

/** Steps from a sheep to every tile it can walk to (keeping clear of wolves if asked). */
function paths(f: Flock, s: Sheep, avoid: boolean): { dist: Int16Array; prev: Int32Array } {
  const { w, h } = f;
  const dist = new Int16Array(w * h).fill(FAR);
  const prev = new Int32Array(w * h).fill(-1);
  const start = idx(f, s.x, s.y);
  dist[start] = 0;
  prev[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % w;
    const y = (k - x) / w;
    for (const d of DIRS) {
      const nx = x + DV[d][0];
      const ny = y + DV[d][1];
      if (!open(f, nx, ny)) continue;
      const nk = idx(f, nx, ny);
      if (prev[nk] >= 0) continue;
      if (avoid && f.reach[nk] <= 2) continue;
      prev[nk] = k;
      dist[nk] = dist[k] + 1;
      queue.push(nk);
    }
  }
  return { dist, prev };
}

/** The first step toward a tile, from what paths() found (or null). */
function firstStep(f: Flock, s: Sheep, prev: Int32Array, tx: number, ty: number): Dir | null {
  const start = idx(f, s.x, s.y);
  let k = idx(f, tx, ty);
  if (k === start || prev[k] < 0) return null;
  while (prev[k] !== start) k = prev[k];
  const nx = k % f.w;
  const ny = (k - nx) / f.w;
  return DIRS.find((d) => s.x + DV[d][0] === nx && s.y + DV[d][1] === ny) ?? null;
}

function farmFor(f: Flock, s: Sheep, spot: WallSpot): FarmId {
  if (!awake(f)) {
    const clovers = [...f.farms.values()].filter((farm) => farm.owner === s.id && farm.kind === "small").length;
    // Before the wolves wake: clover on the outside (it pays), hay on the inside.
    return spot.ring === 3 && clovers < 5 && s.gold >= FARMS.small.cost + 2 ? "small" : "medium";
  }
  if (s.gold >= FARMS.stone.cost + 6 && spot.ring === 2) return "stone";
  if (s.gold >= FARMS.thorn.cost + 2 && spot.ring === 3) return "thorn";
  if (s.gold >= FARMS.hard.cost) return "hard";
  return "medium";
}

/** Somewhere a wolf can't get to before the sheep does, as safe as can be (the first step there, or null). */
function escape(f: Flock, s: Sheep): Dir | null {
  const { w, h } = f;
  const dist = new Int16Array(w * h).fill(FAR);
  const prev = new Int32Array(w * h).fill(-1);
  const start = idx(f, s.x, s.y);
  dist[start] = 0;
  prev[start] = start;
  const queue = [start];
  let best = start;
  let bestScore = f.reach[start] * 2;
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % w;
    const y = (k - x) / w;
    for (const d of DIRS) {
      const nx = x + DV[d][0];
      const ny = y + DV[d][1];
      if (!open(f, nx, ny)) continue;
      const nk = idx(f, nx, ny);
      if (prev[nk] >= 0) continue;
      // Only where the sheep gets first, with a little to spare.
      if ((dist[k] + 1) * SHEEP_STEP + 0.25 >= f.reach[nk] * WOLF_STEP * SPRINT_PACE) continue;
      prev[nk] = k;
      dist[nk] = dist[k] + 1;
      queue.push(nk);
      const score = Math.min(f.reach[nk], 60) * 2 - dist[nk];
      if (score > bestScore) {
        best = nk;
        bestScore = score;
      }
    }
  }
  if (best === start) return null;
  let k = best;
  while (prev[k] !== start) k = prev[k];
  const nx = k % w;
  const ny = (k - nx) / w;
  return DIRS.find((d) => s.x + DV[d][0] === nx && s.y + DV[d][1] === ny) ?? null;
}

/** A wolf is awake and within so many tiles of this sheep's home. */
const wolfWithin = (f: Flock, s: Sheep, r: number) => awake(f) && f.wolves.some((wolf) => Math.max(Math.abs(wolf.x + 0.5 - s.home.x), Math.abs(wolf.y + 0.5 - s.home.y)) <= r);
const besieged = (f: Flock, s: Sheep) => wolfWithin(f, s, 7);

/** A penned sheep this one could reach well before any wolf (and no one else is already going for). */
function rescueTarget(f: Flock, s: Sheep, dist: Int16Array): Sheep | null {
  let best: Sheep | null = null;
  let bestD = FAR;
  for (const c of f.sheep) {
    if (c.alive || c === s) continue;
    if (c.id !== s.rescuing && f.sheep.some((o) => o !== s && o.alive && o.rescuing === c.id)) continue;
    const k = idx(f, c.x, c.y);
    const d = dist[k];
    if (d >= FAR || d > 50) continue;
    if (f.reach[k] * WOLF_STEP * SPRINT_PACE < d * SHEEP_STEP + 0.6) continue;
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

function thinkSheep(f: Flock, s: Sheep, random: () => number) {
  if (!s.alive || f.t < s.ready) return;
  const here = f.reach[idx(f, s.x, s.y)];
  // Danger: a wolf could be here in a few steps. Block its way if it's right there, else run somewhere safer.
  if (here <= 5 && f.t >= s.safeUntil) {
    s.rescuing = -1;
    for (const d of DIRS) {
      const [dx, dy] = DV[d];
      const nx = s.x + dx;
      const ny = s.y + dy;
      if (open(f, nx, ny) && f.reach[idx(f, nx, ny)] < here) {
        const kind: FarmId = s.gold >= FARMS.thorn.cost && random() < 0.4 ? "thorn" : s.gold >= FARMS.hard.cost ? "hard" : "medium";
        if (build(f, s, d, kind) || build(f, s, d, "medium")) {
          s.ready = f.t + 0.05;
          return;
        }
      }
    }
    let best = escape(f, s);
    if (!best) {
      let bestReach = here;
      for (const d of DIRS) {
        const [dx, dy] = DV[d];
        const nx = s.x + dx;
        const ny = s.y + dy;
        if (!open(f, nx, ny)) continue;
        const r = f.reach[idx(f, nx, ny)];
        if (r > bestReach || (r === bestReach && random() < 0.3)) {
          best = d;
          bestReach = r;
        }
      }
    }
    if (best) sheepStep(f, s, best);
    return;
  }
  const { x: hx, y: hy, door } = s.home;
  const atHome = Math.max(Math.abs(s.x - hx), Math.abs(s.y - hy)) <= 1;
  // A wolf's about and the sheep's in: shut the door (it can't be got through then without two bites a ring).
  if (atHome && besieged(f, s)) {
    const [dx, dy] = DV[door];
    const fx = hx + dx;
    const fy = hy + dy;
    if (open(f, fx + dx, fy + dy)) {
      if (s.x === fx && s.y === fy) {
        if (f.t >= s.buildReady && !build(f, s, door, s.gold >= FARMS.hard.cost ? "hard" : "medium")) build(f, s, door, "medium");
        return;
      }
      const { prev } = paths(f, s, false);
      const d = firstStep(f, s, prev, fx, fy);
      if (d) {
        sheepStep(f, s, d);
        return;
      }
    }
  }
  // The wolves have gone well away: open the door again (so it can get out to mend, or to help a friend).
  if (atHome && !wolfWithin(f, s, 13)) {
    const [dx, dy] = DV[door];
    const fx = hx + dx;
    const fy = hy + dy;
    const plug = inside(f, fx + dx, fy + dy) ? f.farms.get(f.farmAt[idx(f, fx + dx, fy + dy)]) : undefined;
    if (plug && plug.owner === s.id && plug.size === 1) {
      if (s.x === fx && s.y === fy) {
        clearFarm(f, s, door);
        s.ready = f.t + 0.2;
        return;
      }
      const { prev } = paths(f, s, false);
      const d = firstStep(f, s, prev, fx, fy);
      if (d) {
        sheepStep(f, s, d);
        return;
      }
    }
  }
  const { dist, prev } = paths(f, s, awake(f));
  // A friend in a pen, and the way's clear: go and set it free.
  if (awake(f) && !besieged(f, s)) {
    const c = rescueTarget(f, s, dist);
    s.rescuing = c ? c.id : -1;
    if (c) {
      const d = firstStep(f, s, prev, c.x, c.y);
      if (d) {
        sheepStep(f, s, d);
        return;
      }
    }
  }
  // Build (and mend) the rings round home, the nearest gap first, from inside where it can.
  let pick: { spot: WallSpot; at: WallSpot["from"][number]; cost: number } | null = null;
  for (const spot of wallOf(s)) {
    if (!open(f, spot.x, spot.y)) continue;
    for (const at of spot.from) {
      if (!inside(f, at.x, at.y)) continue;
      const d = dist[idx(f, at.x, at.y)];
      if (d >= FAR) continue;
      const outside = Math.max(Math.abs(at.x - hx), Math.abs(at.y - hy)) >= 4;
      // Out past the walls only while the wolves are well away.
      if (outside && f.reach[idx(f, at.x, at.y)] < 14) continue;
      const cost = d + (outside ? 8 : 0) + (spot.ring === 3 ? 0.5 : 0);
      if (!pick || cost < pick.cost) pick = { spot, at, cost };
    }
  }
  if (pick) {
    if (s.x === pick.at.x && s.y === pick.at.y) {
      if (f.t < s.buildReady) return;
      if (!build(f, s, pick.at.dir, farmFor(f, s, pick.spot)) && !build(f, s, pick.at.dir, "medium")) s.ready = f.t + 0.3;
      return;
    }
    const d = firstStep(f, s, prev, pick.at.x, pick.at.y);
    if (d) sheepStep(f, s, d);
    else s.ready = f.t + 0.3;
    return;
  }
  // Home and walled in: stay in the middle.
  const d = firstStep(f, s, prev, hx, hy);
  if (d) sheepStep(f, s, d);
  else s.ready = f.t + 0.25;
}

// --- The computer's wolves ----------------------------------------------------------------------

function thinkWolf(f: Flock, wolf: Wolf, random: () => number) {
  if (!awake(f) || f.t < wolf.ready || f.t < wolf.stunUntil) return;
  const here = f.chase[idx(f, wolf.x, wolf.y)];
  // The way that costs least from here to a sheep (stepping, and biting through farms).
  let best: Dir | null = null;
  let bestD = Infinity;
  for (const d of DIRS) {
    const [dx, dy] = DV[d];
    const nx = wolf.x + dx;
    const ny = wolf.y + dy;
    const c = spotCost(f, nx, ny);
    if (c === Infinity) continue;
    // Shy of standing right on another wolf, so the pack comes at a sheep from more than one side.
    const crowd = f.wolves.some((o) => o !== wolf && Math.abs(o.x - nx) < 2 && Math.abs(o.y - ny) < 2) ? 2 : 0;
    const v = c + crowd + f.chase[idx(f, nx, ny)];
    if (v < bestD - 1e-6 || (Math.abs(v - bestD) < 1e-6 && random() < 0.5)) {
      best = d;
      bestD = v;
    }
  }
  if (best && bestD < Infinity) wolfStep(f, wolf, best);
  else wolf.ready = f.t + 0.2;
  // Sprint now and then when a sheep's close and out in the open.
  if (f.t >= wolf.sprintReady && here < 8) {
    wolf.sprintUntil = f.t + SPRINT_TIME;
    wolf.sprintReady = f.t + SPRINT_WAIT;
  }
}

// --- Time passing -------------------------------------------------------------------------------

/** The player's sheep presses a build key: build there, or (tapped twice at one of its own farms) clear that farm. */
function sheepAct(f: Flock, s: Sheep, input: FlockInput) {
  const dir = input.act!;
  const farm = farmBeside(f, s, dir);
  if (farm) {
    input.act = null;
    if (farm.owner !== s.id) {
      say(f, "That's another sheep's farm.", false);
      return;
    }
    if (f.tap && f.tap.farm === farm.id && f.tap.dir === dir && f.t - f.tap.t <= TAP_GAP) {
      f.tap = null;
      const back = Math.floor(FARMS[farm.kind].cost / 2);
      clearFarm(f, s, dir);
      say(f, `Cleared your ${FARMS[farm.kind].name.toLowerCase()}${back ? ` (+${back} gold)` : ""}.`, true);
    } else {
      f.tap = { dir, farm: farm.id, t: f.t };
      if (!(f.events.at(-1)?.text.startsWith("Tap again") && f.t - f.events.at(-1)!.t < 1)) say(f, "Tap again to clear your farm.", true);
    }
    return;
  }
  if (f.t < s.buildReady) return; // Waits (and builds when it can).
  const why = whyNotBuild(f, s, dir, input.farm);
  if (why) say(f, why, false);
  else build(f, s, dir, input.farm);
  input.act = null;
}

/** Move the game on by dt seconds, with what the player's pressing. */
export function stepFlock(f: Flock, dt: number, input: FlockInput, random: () => number): Flock {
  if (f.over) return f;
  let left = Math.min(dt, 1);
  while (left > 0 && !f.over) {
    const d = Math.min(0.05, left);
    left -= d;
    f.t += d;
    // Gold, and time free.
    for (const s of f.sheep) {
      if (!s.alive) continue;
      s.gold += BASE_GOLD * d;
      s.earned += BASE_GOLD * d;
      s.freeTime += d;
    }
    for (const farm of f.farms.values()) {
      const earns = FARMS[farm.kind].earns;
      const s = earns ? f.sheep[farm.owner] : null;
      if (s?.alive) {
        s.gold += earns! * d;
        s.earned += earns! * d;
      }
    }
    // The player.
    const me = f.side === "sheep" ? f.sheep.find((s) => s.player) : f.wolves.find((w) => w.player);
    if (me && f.side === "sheep") {
      const s = me as Sheep;
      if (!s.alive) input.act = null;
      else if (input.act) sheepAct(f, s, input);
      if (input.move) sheepStep(f, s, input.move);
    } else if (me) {
      const wolf = me as Wolf;
      if (input.sprint && f.t >= wolf.sprintReady && awake(f)) {
        wolf.sprintUntil = f.t + SPRINT_TIME;
        wolf.sprintReady = f.t + SPRINT_WAIT;
      }
      input.sprint = false;
      if (input.act) {
        bite(f, wolf, input.act);
        input.act = null;
      }
      if (input.move) wolfStep(f, wolf, input.move);
    }
    // The computer's turn (its maps redone four times a second).
    if (f.t >= f.thinkAt) {
      mapReach(f);
      mapChase(f);
      f.thinkAt = f.t + 0.25;
    }
    for (const s of f.sheep) if (!s.player) thinkSheep(f, s, random);
    for (const wolf of f.wolves) if (!wolf.player) thinkWolf(f, wolf, random);
    // A sheep that stood still can be caught too (a wolf came up beside it).
    catches(f);
    // The end.
    const free = f.sheep.filter((s) => s.alive).length;
    if (free === 0) {
      f.over = true;
      f.won = f.side === "wolf";
      say(f, "Every sheep penned: the wolves win.", f.side === "wolf");
    } else if (f.t >= f.length) {
      f.over = true;
      f.won = f.side === "sheep";
      say(f, `Time's up: ${free} sheep still free. The flock wins.`, f.side === "sheep");
    }
  }
  return f;
}

/**
 * How hard the round is for the player's side: 1 for 10 sheep against 4
 * wolves, more with the odds against you, less with them for you.
 */
export function flockOdds(side: "sheep" | "wolf", sheep: number, wolves: number): number {
  const ratio = side === "sheep" ? wolves / sheep / 0.4 : sheep / wolves / 2.5;
  return Math.max(0.3, Math.min(2, ratio));
}

/** The player's score: about 10 for a decent round (times the odds). */
export function flockScore(f: Flock): number {
  const free = f.sheep.filter((s) => s.alive).length;
  const odds = flockOdds(f.side, f.sheep.length, f.wolves.length);
  if (f.side === "sheep") {
    const me = f.sheep.find((s) => s.player) ?? f.sheep[0];
    return Math.round((me.freeTime / 15 + (me.alive && f.over ? 4 : 0) + (free / f.sheep.length) * 4 + me.earned / 40 + me.rescues * 1.5) * odds);
  }
  const me = f.wolves.find((w) => w.player) ?? f.wolves[0];
  const all = free === 0;
  return Math.round((me.caught * 2.5 + (f.sheep.length - free) * 0.4 + me.broken * 0.2 + (all ? 3 + Math.max(0, f.length - f.t) / 30 : 0)) * odds);
}

/** Seconds left. */
export const timeLeft = (f: Flock) => Math.max(0, f.length - f.t);

/**
 * Flock & Fangs: a game of sheep and wolves on a meadow. The sheep (10 by
 * default) build farms to wall themselves in; the wolves (4 by default) hunt
 * them. A sheep is one tile and slips through a one-tile gap; a wolf is two
 * tiles by two and only fits through gaps two wide, so a wall with a
 * one-tile door keeps wolves out while sheep come and go. Wolves break farms
 * by charging into them. The sheep win if any of them is still free when the
 * time is up; the wolves win by catching them all.
 *
 * Farms: medium (free), small (cheap, and earns its owner gold), hard (two
 * hits), thorn (stings the wolf that breaks it, which stops for a moment),
 * stone (four hits) and large (a 2 × 2 barn, three hits). Sheep earn gold
 * slowly all the time.
 *
 * Play either side; everyone else is played by the computer. The rules are
 * here (no drawing); the screen is components/adventure/FlockGame.tsx.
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

export const FLOCK_W = 44;
export const FLOCK_H = 32;
/** Seconds a step takes. Sheep are a little quicker, until a wolf sprints. */
export const SHEEP_STEP = 0.15;
export const WOLF_STEP = 0.17;
/** A sprinting wolf's step, against a walking one's. */
export const SPRINT_PACE = 0.55;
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
  alive: boolean;
  caughtAt: number | null;
  gold: number;
  earned: number;
  built: number;
  /** When it can build again. */
  buildReady: number;
  /** The computer's plan: where it lives and the side its door's on. */
  home: { x: number; y: number; door: Dir };
}

export interface Wolf extends Mover {
  stunUntil: number;
  sprintUntil: number;
  sprintReady: number;
  nextBite: number;
  caught: number;
  broken: number;
}

export interface FlockOptions {
  sheep: number;
  wolves: number;
  side: "sheep" | "wolf";
  /** Minutes the round lasts. */
  minutes: number;
  /** Everyone played by the computer (for testing the balance). */
  watch?: boolean;
}

export interface Flock {
  w: number;
  h: number;
  t: number;
  length: number;
  side: "sheep" | "wolf";
  rock: Uint8Array;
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
  /** The computer's maps (redone a few times a second). */
  reach: Int16Array;
  chase: Float32Array;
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

/** A tile is open ground: no rock, no farm. */
export const open = (f: Flock, x: number, y: number) => inside(f, x, y) && !f.rock[idx(f, x, y)] && f.farmAt[idx(f, x, y)] < 0;

/** Can a wolf stand with its top-left corner here (all four tiles open)? */
export const wolfFits = (f: Flock, x: number, y: number) => open(f, x, y) && open(f, x + 1, y) && open(f, x, y + 1) && open(f, x + 1, y + 1);

const covers = (w: { x: number; y: number }, x: number, y: number) => x >= w.x && x <= w.x + 1 && y >= w.y && y <= w.y + 1;
const awake = (f: Flock) => f.t >= RELEASE;

function say(f: Flock, text: string, good: boolean) {
  f.events.push({ t: f.t, text, good });
  if (f.events.length > 4) f.events.shift();
}

// --- Setting up ---------------------------------------------------------------------------------

export function createFlock(opts: FlockOptions, random: () => number): Flock {
  const w = FLOCK_W;
  const h = FLOCK_H;
  const f: Flock = {
    w,
    h,
    t: 0,
    length: Math.max(1, opts.minutes) * 60,
    side: opts.side,
    rock: new Uint8Array(w * h),
    farmAt: new Int32Array(w * h).fill(-1),
    farms: new Map(),
    nextFarm: 1,
    sheep: [],
    wolves: [],
    over: false,
    won: null,
    events: [],
    reach: new Int16Array(w * h).fill(FAR),
    chase: new Float32Array(w * h).fill(FAR),
    thinkAt: 0,
  };
  const corners: [number, number][] = [
    [1, 1],
    [w - 3, h - 3],
    [w - 3, 1],
    [1, h - 3],
    [Math.floor(w / 2) - 1, 1],
    [Math.floor(w / 2) - 1, h - 3],
  ];
  const nearDen = (x: number, y: number, d: number) => corners.some(([cx, cy]) => Math.abs(cx - x) < d && Math.abs(cy - y) < d);
  // Rocks and trees in little clumps, away from the dens and the middle.
  for (let k = 0; k < 16; k++) {
    const cx = 2 + Math.floor(random() * (w - 4));
    const cy = 2 + Math.floor(random() * (h - 4));
    if (nearDen(cx, cy, 6) || (Math.abs(cx - w / 2) < 5 && Math.abs(cy - h / 2) < 4)) continue;
    const n = 1 + Math.floor(random() * 4);
    for (let i = 0; i < n; i++) {
      const x = cx + Math.floor(random() * 3) - 1;
      const y = cy + Math.floor(random() * 3) - 1;
      if (inside(f, x, y)) f.rock[idx(f, x, y)] = 1;
    }
  }
  // Homes for the sheep, spread out, away from the dens.
  const sheepCount = Math.max(1, Math.min(16, Math.floor(opts.sheep)));
  const homes: { x: number; y: number }[] = [];
  for (let tries = 0; homes.length < sheepCount && tries < 4000; tries++) {
    const x = 3 + Math.floor(random() * (w - 6));
    const y = 3 + Math.floor(random() * (h - 6));
    const gap = tries < 2000 ? 8 : tries < 3200 ? 6 : tries < 3800 ? 4 : 2;
    if (nearDen(x, y, 9) || homes.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.y - y) < gap)) continue;
    homes.push({ x, y });
  }
  while (homes.length < sheepCount) homes.push({ x: Math.floor(w / 2), y: Math.floor(h / 2) });
  // Clear the rocks from every home (its 5 × 5, and the way out of its door) and from the middle, where the flock starts.
  const doors = homes.map(() => DIRS[Math.floor(random() * 4)]);
  homes.forEach((hm, i) => {
    for (let y = hm.y - 2; y <= hm.y + 2; y++) for (let x = hm.x - 2; x <= hm.x + 2; x++) if (inside(f, x, y)) f.rock[idx(f, x, y)] = 0;
    const [dx, dy] = DV[doors[i]];
    for (let r = 3; r <= 4; r++) if (inside(f, hm.x + dx * r, hm.y + dy * r)) f.rock[idx(f, hm.x + dx * r, hm.y + dy * r)] = 0;
  });
  for (let i = 0; i < sheepCount; i++) {
    const sx = Math.floor(w / 2) - 2 + (i % 5);
    const sy = Math.floor(h / 2) - 1 + Math.floor(i / 5);
    f.rock[idx(f, sx, sy)] = 0;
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
      gold: START_GOLD,
      earned: 0,
      built: 0,
      buildReady: 0,
      home: { ...homes[i], door: doors[i] },
    });
  }
  const wolfCount = Math.max(1, Math.min(corners.length, Math.floor(opts.wolves)));
  for (let i = 0; i < wolfCount; i++) {
    const [x, y] = corners[i];
    for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 2; xx++) f.rock[idx(f, xx, yy)] = 0;
    f.wolves.push({ id: i, x, y, px: x, py: y, movedAt: -1, ready: RELEASE, player: !opts.watch && opts.side === "wolf" && i === 0, stunUntil: 0, sprintUntil: 0, sprintReady: RELEASE, nextBite: 0, caught: 0, broken: 0 });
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
      if (f.sheep.some((o) => o.alive && o.x === x && o.y === y)) return "A sheep's there";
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

/** A wolf bites the first farm in its way (one bite; a farm with no hits left falls). */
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

/** A sheep steps one tile (if the tile's open; into a wolf is being caught). */
function sheepStep(f: Flock, s: Sheep, dir: Dir): boolean {
  if (!s.alive || f.t < s.ready) return false;
  const [dx, dy] = DV[dir];
  const nx = s.x + dx;
  const ny = s.y + dy;
  if (!open(f, nx, ny)) return false;
  stepTo(f, s, nx, ny, SHEEP_STEP);
  catches(f);
  return true;
}

/** A wolf steps one tile, or bites what's in the way. */
function wolfStep(f: Flock, wolf: Wolf, dir: Dir): boolean {
  if (!awake(f) || f.t < wolf.ready || f.t < wolf.stunUntil) return false;
  const [dx, dy] = DV[dir];
  const nx = wolf.x + dx;
  const ny = wolf.y + dy;
  if (nx < 0 || ny < 0 || nx + 1 >= f.w || ny + 1 >= f.h) return false;
  if (!wolfFits(f, nx, ny)) return bite(f, wolf, dir);
  stepTo(f, wolf, nx, ny, WOLF_STEP * (f.t < wolf.sprintUntil ? SPRINT_PACE : 1));
  catches(f);
  return true;
}

function catches(f: Flock) {
  if (!awake(f)) return;
  for (const s of f.sheep) {
    if (!s.alive) continue;
    const wolf = f.wolves.find((w) => covers(w, s.x, s.y));
    if (!wolf) continue;
    s.alive = false;
    s.caughtAt = f.t;
    wolf.caught++;
    const left = f.sheep.filter((o) => o.alive).length;
    if (s.player) say(f, "Caught! The flock carries on without you.", false);
    else if (wolf.player) say(f, `Caught one! ${left} left.`, true);
    else say(f, `A sheep was caught: ${left} left.`, f.side === "wolf");
  }
}

// --- The computer's maps ------------------------------------------------------------------------

/** How many steps it would take a wolf to reach each tile, walking only where wolves fit. */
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
  // A tile is reached when any of the four wolf spots covering it is.
  f.reach.fill(FAR);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = FAR;
      for (const [ox, oy] of [
        [0, 0],
        [-1, 0],
        [0, -1],
        [-1, -1],
      ]) {
        const px = x + ox;
        const py = y + oy;
        if (px >= 0 && py >= 0 && px + 1 < w && py + 1 < h) best = Math.min(best, dist[idx(f, px, py)]);
      }
      f.reach[idx(f, x, y)] = best;
    }
}

/** What it costs a wolf to move onto a spot: a step, and bites for any farms there (rocks: never). */
function spotCost(f: Flock, x: number, y: number): number {
  if (x < 0 || y < 0 || x + 1 >= f.w || y + 1 >= f.h) return Infinity;
  let c = 1;
  let first = -1;
  for (let yy = y; yy < y + 2; yy++)
    for (let xx = x; xx < x + 2; xx++) {
      const k = idx(f, xx, yy);
      if (f.rock[k]) return Infinity;
      const id = f.farmAt[k];
      if (id >= 0 && id !== first) {
        const farm = f.farms.get(id)!;
        c += farm.hp * 4 + (FARMS[farm.kind].stun ? 6 : 0);
        if (first < 0) first = id;
      }
    }
  return c;
}

/** How dear it is for a wolf to get from each spot to a sheep (farms cost bites), counted back from the sheep. */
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
    for (const [ox, oy] of [
      [0, 0],
      [-1, 0],
      [0, -1],
      [-1, -1],
    ]) {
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
  void h;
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

/** A wolf is awake and close to this sheep's home. */
const besieged = (f: Flock, s: Sheep) => awake(f) && f.wolves.some((wolf) => Math.max(Math.abs(wolf.x + 0.5 - s.home.x), Math.abs(wolf.y + 0.5 - s.home.y)) <= 7);

function thinkSheep(f: Flock, s: Sheep, random: () => number) {
  if (!s.alive || f.t < s.ready) return;
  const here = f.reach[idx(f, s.x, s.y)];
  // Danger: a wolf could be here in a few steps. Block its way if it's right there, else run somewhere safer.
  if (here <= 5) {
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
  // Build (and mend) the rings round home, the nearest gap first, from inside where it can.
  const { dist, prev } = paths(f, s, awake(f));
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

/** Move the game on by dt seconds, with what the player's pressing. */
export function stepFlock(f: Flock, dt: number, input: FlockInput, random: () => number): Flock {
  if (f.over) return f;
  let left = Math.min(dt, 1);
  while (left > 0 && !f.over) {
    const d = Math.min(0.05, left);
    left -= d;
    f.t += d;
    // Gold.
    for (const s of f.sheep) {
      if (!s.alive) continue;
      s.gold += BASE_GOLD * d;
      s.earned += BASE_GOLD * d;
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
      if (input.act && s.alive && f.t >= s.buildReady) {
        const why = whyNotBuild(f, s, input.act, input.farm);
        if (why) say(f, why, false);
        else build(f, s, input.act, input.farm);
        input.act = null;
      }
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
    // The end.
    const free = f.sheep.filter((s) => s.alive).length;
    if (free === 0) {
      f.over = true;
      f.won = f.side === "wolf";
      say(f, "Every sheep caught: the wolves win.", f.side === "wolf");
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
    const lasted = me.caughtAt ?? Math.min(f.t, f.length);
    return Math.round((lasted / 15 + (me.alive && f.over ? 4 : 0) + (free / f.sheep.length) * 4 + me.earned / 40) * odds);
  }
  const me = f.wolves.find((w) => w.player) ?? f.wolves[0];
  const all = free === 0;
  return Math.round((me.caught * 2.5 + (f.sheep.length - free) * 0.4 + me.broken * 0.2 + (all ? 3 + Math.max(0, f.length - f.t) / 30 : 0)) * odds);
}

/** Seconds left. */
export const timeLeft = (f: Flock) => Math.max(0, f.length - f.t);

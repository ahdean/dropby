/**
 * Tower defense, a training game, on five maps (each opened by winning the
 * one before: more waves, tougher monsters, new kinds). Monsters come in waves from the entrance
 * on the left and walk to the village gate on the right, passing every
 * waypoint (1, 2, 3) in order on the way. They always take the shortest way
 * around whatever's in their path, so towers placed on the grass make a maze
 * for them; the route can't be blocked completely. Towers cost gold, which
 * comes from defeating monsters (and a bonus for each wave cleared). Every
 * monster that reaches the gate costs lives. Twenty waves; a boss every fifth.
 *
 * Towers: pebble (cheap, a little damage), arrow (steady damage), frost
 * (slows), shock (a chance to stun), fire (burns for a while), cannon (splash
 * damage), gust (pushes monsters back along their way), and barracks
 * (soldiers who stand in the way and fight, holding monsters up). Each can be
 * raised twice, and sold for most of what it cost.
 *
 * Game logic only (the screen is components/adventure/DefenseGame.tsx).
 * Positions are in cells (0.5 = the middle of the first cell).
 */
import { randomFrom } from "./arena";

export const COLS = 24;
export const ROWS = 15;

/**
 * The map: "." grass (towers can go here), "T" trees and "#" rocks and "~"
 * water (nothing passes), "S" the entrance, "1"–"3" the waypoints, "E" the
 * village gate.
 */
export const MAP = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T......#.......~~......T",
  "T.....1#......~~.....3.T",
  "T......#.......~.......T",
  "T.........##...........T",
  "T......................T",
  "T...~~.........#.......T",
  "S...~~.........#.......E",
  "T..............#.......T",
  "T........##............T",
  "T......................T",
  "T.....#.........~~.....T",
  "T.....#.....2...~~.....T",
  "T......................T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];

const RIVER = [
    "TTTTTTTTTTTTTTTTTTTTTTTT",
    "T..........~~..........T",
    "T...1......~~..........T",
    "T......................T",
    "T.~~.......~~.......#..T",
    "T......#...~~..........T",
    "T......#...~~.~~.......T",
    "S..........~~..........E",
    "T..........~~...#......T",
    "T..#.......~~...#....~~T",
    "T.......#..~~..........T",
    "T......................T",
    "T....3.....~~......2...T",
    "T..........~~..........T",
    "TTTTTTTTTTTTTTTTTTTTTTTT",
  ];
const PASS = [
    "TTTTTTTTTTTTTTTTTTTTTTTT",
    "T.....#...........#....T",
    "T..1..#........3..#....E",
    "T.....#..#........#....T",
    "T.....#.....#.....#....T",
    "T.....#.....#.....#..#.T",
    "T.....#...#.#.....#.#..T",
    "T.#...#.....#.....#....T",
    "T..#..#.....#.....#....T",
    "T.....#.....#..#..#....T",
    "T.....#.....#.....#....T",
    "T...........#.#........T",
    "S........2..#........4.T",
    "T...........#..........T",
    "TTTTTTTTTTTTTTTTTTTTTTTT",
  ];
const MARSH = [
    "TTTTTTTTTTTTTTTTTTTTTTTT",
    "T....................3.T",
    "T..~~~..T.1....~~~.....T",
    "T..~~~......T..~~~...T.T",
    "S......................T",
    "T........~~~.....T.....T",
    "T.T......~~~...........T",
    "T.............T....~~..T",
    "T......T...........~~..T",
    "T...~~~............~~..T",
    "T...~~~......~~~~......E",
    "T...~~~......~~~~......T",
    "T..2....~~........T....T",
    "T......................T",
    "TTTTTTTTTTTTTTTTTTTTTTTT",
  ];
const KEEP = [
    "TTTTTTTTTTTTTTTTTTTTTTTT",
    "T.....~................T",
    "T..2................3..T",
    "T.......###.####.......T",
    "T.......#......#.......T",
    "T.......#.####.#.......T",
    "T....#..#.####.#..#....T",
    "S..........1##.#.......T",
    "T.......#.####.#.......T",
    "T..#....#.####.#...#...T",
    "T.......#......#.......T",
    "T.......####.###.......T",
    "T...4...............#..T",
    "T................~.....E",
    "TTTTTTTTTTTTTTTTTTTTTTTT",
  ];

export type Cell = { x: number; y: number };

/** A map to defend: its ground, its waves, and how hard they hit. */
export interface TDMap {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
  grid: string[];
  waves: number;
  /** Monsters' hit points are multiplied by this. */
  tough: number;
  /** The score is multiplied by this. */
  worth: number;
  /** Gold to start with. */
  gold: number;
  /** The kinds of monster that join the waves here (beyond the usual), and from which wave flyers come. */
  extras: MonsterKind[];
  flyersFrom: number;
  start: Cell;
  goal: Cell;
  /** Where the monsters must go, in order: the waypoints… */
  waypoints: Cell[];
  /** …then the gate. */
  legs: Cell[];
}

function makeMap(m: Omit<TDMap, "start" | "goal" | "waypoints" | "legs">): TDMap {
  const find = (ch: string): Cell | null => {
    for (let y = 0; y < ROWS; y++) {
      const x = m.grid[y].indexOf(ch);
      if (x >= 0) return { x, y };
    }
    return null;
  };
  const waypoints = ["1", "2", "3", "4", "5"].map(find).filter((c): c is Cell => c !== null);
  const goal = find("E")!;
  return { ...m, start: find("S")!, goal, waypoints, legs: [...waypoints, goal] };
}

/** The maps, each opened by winning the one before. */
export const MAPS: TDMap[] = [
  makeMap({ id: "meadow", name: "Meadow", emoji: "🌼", blurb: "Twenty waves across open grass.", grid: MAP, waves: 20, tough: 1, gold: 80, worth: 1, extras: [], flyersFrom: 99 }),
  makeMap({ id: "river", name: "River Crossing", emoji: "🌊", blurb: "Twenty-five waves crossing and recrossing a river by two fords. Flyers come too: they fly straight over your maze.", grid: RIVER, waves: 25, tough: 1.5, gold: 100, worth: 1.5, extras: ["flyer"], flyersFrom: 6 }),
  makeMap({ id: "pass", name: "Mountain Pass", emoji: "⛰️", blurb: "Thirty waves through narrow gaps in rocky ridges, four waypoints, flyers and armoured ironclads.", grid: PASS, waves: 30, tough: 2.1, gold: 120, worth: 2, extras: ["flyer", "ironclad"], flyersFrom: 5 }),
  makeMap({ id: "marsh", name: "Haunted Marsh", emoji: "🕯️", blurb: "Thirty waves among pools and dead trees, with healers that mend the monsters round them and splitters that burst into swarms.", grid: MARSH, waves: 30, tough: 2.4, gold: 140, worth: 2.5, extras: ["flyer", "healer", "splitter"], flyersFrom: 5 }),
  makeMap({ id: "keep", name: "Dragon's Keep", emoji: "🐉", blurb: "Thirty-five waves of everything, into the heart of a walled keep and out again.", grid: KEEP, waves: 35, tough: 2.6, gold: 170, worth: 3, extras: ["flyer", "healer", "splitter", "ironclad"], flyersFrom: 4 }),
];

/** The first map's entrance, waypoints and gate. */
export const START = MAPS[0].start;
export const GOAL = MAPS[0].goal;
export const WAYPOINTS: Cell[] = MAPS[0].waypoints;

export const isWalkableGround = (x: number, y: number, map: TDMap = MAPS[0]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !"T#~".includes(map.grid[y][x]);
export const isGrass = (x: number, y: number, map: TDMap = MAPS[0]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && map.grid[y][x] === ".";

// --- Towers ---------------------------------------------------------------------------

export type TowerKind = "pebble" | "arrow" | "frost" | "shock" | "fire" | "cannon" | "gust" | "barracks" | "ballista";

export interface TowerDef {
  name: string;
  emoji: string;
  cost: number;
  blurb: string;
  damage: number;
  range: number;
  /** Seconds between shots. */
  every: number;
  slow?: { amount: number; seconds: number };
  stun?: { chance: number; seconds: number };
  burn?: { perSecond: number; seconds: number };
  splash?: number;
  push?: number;
  /** Goes straight through armour. */
  pierce?: boolean;
  soldiers?: { count: number; hp: number; perSecond: number; respawn: number };
}

export const TOWERS: Record<TowerKind, TowerDef> = {
  pebble: { name: "Pebble", emoji: "🪨", cost: 5, blurb: "Cheap, a little damage. Good for building mazes.", damage: 3, range: 2, every: 0.8 },
  arrow: { name: "Arrow", emoji: "🏹", cost: 15, blurb: "Steady damage, a long way.", damage: 8, range: 3.2, every: 0.7 },
  frost: { name: "Frost", emoji: "❄️", cost: 25, blurb: "Slows monsters down.", damage: 3, range: 2.6, every: 1, slow: { amount: 0.45, seconds: 2 } },
  shock: { name: "Shock", emoji: "⚡", cost: 30, blurb: "A chance to stun.", damage: 7, range: 2.8, every: 1.1, stun: { chance: 0.3, seconds: 0.9 } },
  fire: { name: "Fire", emoji: "🔥", cost: 30, blurb: "Sets monsters burning for a while.", damage: 3, range: 2.4, every: 0.9, burn: { perSecond: 6, seconds: 3 } },
  cannon: { name: "Cannon", emoji: "💣", cost: 45, blurb: "Splash damage to monsters close together (but it can't hit flyers).", damage: 14, range: 3, every: 1.6, splash: 1.2 },
  gust: { name: "Gust", emoji: "🌬️", cost: 35, blurb: "Pushes monsters back along their way.", damage: 1, range: 2.4, every: 2.5, push: 1.5 },
  barracks: { name: "Barracks", emoji: "🛡️", cost: 50, blurb: "Soldiers who stand in the way and fight (not flyers).", damage: 0, range: 2.5, every: 99, soldiers: { count: 2, hp: 50, perSecond: 8, respawn: 6 } },
  ballista: { name: "Ballista", emoji: "🎯", cost: 60, blurb: "Huge bolts that go straight through armour, from far away.", damage: 34, range: 4.4, every: 2.2, pierce: true },
};
export const TOWER_KINDS = Object.keys(TOWERS) as TowerKind[];
export const MAX_TOWER_LEVEL = 3;

/** What raising a tower to `level` costs. */
export const upgradeCost = (kind: TowerKind, level: number) => Math.round(TOWERS[kind].cost * (level === 2 ? 0.8 : 1.4));

export interface Tower {
  id: number;
  kind: TowerKind;
  x: number;
  y: number;
  level: number;
  /** Seconds until it can shoot again. */
  wait: number;
  /** Gold spent on it (selling gives back 70%). */
  spent: number;
}

/** A tower's numbers at its level: more damage and reach, quicker, stronger effects. */
export function towerStats(t: Pick<Tower, "kind" | "level">): TowerDef {
  const d = TOWERS[t.kind];
  const up = t.level - 1;
  return {
    ...d,
    damage: d.damage * (1 + 0.5 * up),
    range: d.range + 0.3 * up,
    every: d.every * 0.9 ** up,
    slow: d.slow && { amount: Math.min(0.75, d.slow.amount + 0.1 * up), seconds: d.slow.seconds },
    stun: d.stun && { chance: Math.min(0.6, d.stun.chance + 0.1 * up), seconds: d.stun.seconds },
    burn: d.burn && { perSecond: d.burn.perSecond * (1 + 0.5 * up), seconds: d.burn.seconds },
    splash: d.splash && d.splash + 0.2 * up,
    pierce: d.pierce,
    push: d.push && d.push + 0.5 * up,
    soldiers: d.soldiers && { ...d.soldiers, hp: d.soldiers.hp * 1.4 ** up, perSecond: d.soldiers.perSecond * 1.4 ** up },
  };
}

// --- Monsters -------------------------------------------------------------------------

export type MonsterKind = "critter" | "runner" | "brute" | "swarm" | "boss" | "flyer" | "healer" | "splitter" | "ironclad";

export const MONSTERS: Record<MonsterKind, { name: string; hp: number; speed: number; armor: number; gold: number; lives: number; bite: number; size: number; color: string; flies?: boolean }> = {
  critter: { name: "Critter", hp: 26, speed: 1.6, armor: 0, gold: 2, lives: 1, bite: 4, size: 0.32, color: "#7fbf59" },
  runner: { name: "Runner", hp: 18, speed: 2.8, armor: 0, gold: 2, lives: 1, bite: 3, size: 0.28, color: "#e9b949" },
  brute: { name: "Brute", hp: 110, speed: 1, armor: 3, gold: 6, lives: 2, bite: 8, size: 0.42, color: "#a86a4a" },
  swarm: { name: "Swarmling", hp: 10, speed: 2, armor: 0, gold: 1, lives: 1, bite: 2, size: 0.22, color: "#b07ad6" },
  boss: { name: "Boss", hp: 600, speed: 0.8, armor: 4, gold: 40, lives: 5, bite: 14, size: 0.5, color: "#d6453a" },
  // Flyers go straight from waypoint to waypoint, over the maze; cannons and soldiers can't touch them.
  flyer: { name: "Flyer", hp: 22, speed: 2.1, armor: 0, gold: 3, lives: 1, bite: 0, size: 0.28, color: "#8ac8f0", flies: true },
  // Healers mend the monsters around them.
  healer: { name: "Healer", hp: 50, speed: 1.3, armor: 1, gold: 5, lives: 1, bite: 3, size: 0.33, color: "#6be0a0" },
  // Splitters burst into two swarmlings when beaten.
  splitter: { name: "Splitter", hp: 70, speed: 1.5, armor: 0, gold: 3, lives: 1, bite: 4, size: 0.36, color: "#d68ae0" },
  // Ironclads: so much armour that only big hits (or a ballista, fire, soldiers) get through.
  ironclad: { name: "Ironclad", hp: 170, speed: 0.9, armor: 9, gold: 8, lives: 2, bite: 10, size: 0.42, color: "#8a8a9a" },
};

export interface Monster {
  id: number;
  kind: MonsterKind;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  /** The cells still to walk through, to the gate. */
  path: Cell[];
  /** How many waypoints it has passed. */
  leg: number;
  slowUntil: number;
  slowAmount: number;
  stunUntil: number;
  burnUntil: number;
  burnPerSecond: number;
  /** The soldier holding it up, if one is. */
  heldBy: number | null;
}

export interface Soldier {
  id: number;
  tower: number;
  x: number;
  y: number;
  hp: number;
  /** Down until this time (then back at its post). */
  downUntil: number;
  fighting: number | null;
}

export interface Effect {
  kind: "shot" | "boom" | "zap" | "frost" | "fire" | "gust" | "bolt" | "heal";
  from: { x: number; y: number };
  to: { x: number; y: number };
  until: number;
  radius?: number;
}

export interface Defense {
  /** The map being defended. */
  map: TDMap;
  towers: Tower[];
  monsters: Monster[];
  soldiers: Soldier[];
  effects: Effect[];
  gold: number;
  lives: number;
  /** The wave under way (or last cleared); 0 before the first. */
  wave: number;
  /** Monsters still to come out this wave, and when the next does. */
  queue: MonsterKind[];
  nextSpawn: number;
  t: number;
  over: "won" | "lost" | null;
  kills: number;
  nextId: number;
  random: () => number;
  /** The way from the entrance through the waypoints to the gate, as things stand. */
  route: Cell[];
}

export const WAVES = 20;
export const START_GOLD = 80;
export const START_LIVES = 20;

// --- The way through --------------------------------------------------------------------

const key = (x: number, y: number) => y * COLS + x;

/** The shortest way from one cell to another, around the blocked cells (none: null). */
export function shortestWay(from: Cell, to: Cell, blocked: Set<number>, map: TDMap = MAPS[0]): Cell[] | null {
  if (from.x === to.x && from.y === to.y) return [from];
  const prev = new Map<number, number>();
  const seen = new Set([key(from.x, from.y)]);
  const queue: Cell[] = [from];
  while (queue.length) {
    const c = queue.shift()!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const k = key(nx, ny);
      if (seen.has(k) || !isWalkableGround(nx, ny, map) || blocked.has(k)) continue;
      seen.add(k);
      prev.set(k, key(c.x, c.y));
      if (nx === to.x && ny === to.y) {
        const way: Cell[] = [{ x: nx, y: ny }];
        let at = prev.get(k)!;
        while (at !== key(from.x, from.y)) {
          way.unshift({ x: at % COLS, y: Math.floor(at / COLS) });
          at = prev.get(at)!;
        }
        way.unshift(from);
        return way;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

/** The way from a cell through the waypoints still to visit (from leg `leg`) to the gate. */
export function wayFrom(from: Cell, leg: number, blocked: Set<number>, map: TDMap = MAPS[0]): Cell[] | null {
  let at = from;
  const way: Cell[] = [from];
  for (let i = leg; i < map.legs.length; i++) {
    const part = shortestWay(at, map.legs[i], blocked, map);
    if (!part) return null;
    way.push(...part.slice(1));
    at = map.legs[i];
  }
  return way;
}

/** A flyer's way: straight from waypoint to waypoint. */
const flightFrom = (map: TDMap, leg: number): Cell[] => map.legs.slice(leg);
const flies = (m: Pick<Monster, "kind">) => Boolean(MONSTERS[m.kind].flies);

const blockedBy = (towers: Tower[]) => new Set(towers.map((t) => key(t.x, t.y)));

// --- Playing ------------------------------------------------------------------------

export function createDefense(seed: number, mapIndex = 0): Defense {
  const map = MAPS[Math.max(0, Math.min(MAPS.length - 1, mapIndex))];
  return {
    map,
    towers: [],
    monsters: [],
    soldiers: [],
    effects: [],
    gold: map.gold,
    lives: START_LIVES,
    wave: 0,
    queue: [],
    nextSpawn: 0,
    t: 0,
    over: null,
    kills: 0,
    nextId: 1,
    random: randomFrom(seed),
    route: wayFrom(map.start, 0, new Set(), map)!,
  };
}

/** Why a tower can't go on a cell, or null if it can. */
export function whyNotBuild(d: Defense, kind: TowerKind, x: number, y: number): string | null {
  if (!isGrass(x, y, d.map)) return "Towers go on the grass.";
  if (d.towers.some((t) => t.x === x && t.y === y)) return "There's a tower there already.";
  if (d.gold < TOWERS[kind].cost) return `A ${TOWERS[kind].name.toLowerCase()} tower costs ${TOWERS[kind].cost} gold.`;
  if (d.monsters.some((m) => Math.floor(m.x) === x && Math.floor(m.y) === y)) return "A monster is standing there.";
  const blocked = blockedBy(d.towers);
  blocked.add(key(x, y));
  if (!wayFrom(d.map.start, 0, blocked, d.map)) return "That would block the way completely.";
  if (d.monsters.some((m) => !flies(m) && !wayFrom(cellOf(m), m.leg, blocked, d.map))) return "That would trap a monster.";
  return null;
}

const cellOf = (m: Pick<Monster, "x" | "y">): Cell => ({ x: Math.max(0, Math.min(COLS - 1, Math.floor(m.x))), y: Math.max(0, Math.min(ROWS - 1, Math.floor(m.y))) });

/** Every monster takes the new shortest way (after towers change). */
function reroute(d: Defense) {
  const blocked = blockedBy(d.towers);
  d.route = wayFrom(d.map.start, 0, blocked, d.map) ?? d.route;
  for (const m of d.monsters) {
    if (flies(m)) continue;
    const way = wayFrom(cellOf(m), m.leg, blocked, d.map);
    if (way) m.path = way.slice(1);
  }
  placeSoldiers(d);
}

export function build(d: Defense, kind: TowerKind, x: number, y: number): boolean {
  if (whyNotBuild(d, kind, x, y)) return false;
  const tower: Tower = { id: d.nextId++, kind, x, y, level: 1, wait: 0, spent: TOWERS[kind].cost };
  d.gold -= TOWERS[kind].cost;
  d.towers.push(tower);
  const soldiers = TOWERS[kind].soldiers;
  if (soldiers) for (let i = 0; i < soldiers.count; i++) d.soldiers.push({ id: d.nextId++, tower: tower.id, x: x + 0.5, y: y + 0.5, hp: soldiers.hp, downUntil: 0, fighting: null });
  reroute(d);
  return true;
}

export function upgrade(d: Defense, id: number): boolean {
  const t = d.towers.find((x) => x.id === id);
  if (!t || t.level >= MAX_TOWER_LEVEL) return false;
  const cost = upgradeCost(t.kind, t.level + 1);
  if (d.gold < cost) return false;
  d.gold -= cost;
  t.spent += cost;
  t.level += 1;
  const s = towerStats(t).soldiers;
  if (s) for (const soldier of d.soldiers) if (soldier.tower === t.id && soldier.downUntil <= d.t) soldier.hp = s.hp;
  return true;
}

/** Sell a tower for 70% of what was spent on it. */
export function sell(d: Defense, id: number): boolean {
  const t = d.towers.find((x) => x.id === id);
  if (!t) return false;
  d.gold += Math.floor(t.spent * 0.7);
  d.towers = d.towers.filter((x) => x.id !== id);
  for (const s of d.soldiers) if (s.tower === id && s.fighting !== null) release(d, s);
  d.soldiers = d.soldiers.filter((s) => s.tower !== id);
  reroute(d);
  return true;
}

/** The monsters of a wave, in the order they come out. */
export function waveMonsters(wave: number, map: TDMap = MAPS[0]): MonsterKind[] {
  const out: MonsterKind[] = [];
  const count = Math.round(8 + wave * 1.5);
  const has = (k: MonsterKind) => map.extras.includes(k);
  for (let i = 0; i < count; i++) {
    if (has("ironclad") && wave >= 8 && i % 7 === 6) out.push("ironclad");
    else if (has("healer") && wave >= 5 && i % 9 === 8) out.push("healer");
    else if (has("splitter") && wave >= 4 && i % 6 === 5) out.push("splitter");
    else if (has("flyer") && wave >= map.flyersFrom && i % 4 === 1) out.push("flyer");
    else if (wave >= 6 && i % 4 === 3) out.push("swarm", "swarm");
    else if (wave >= 4 && i % 5 === 4) out.push("brute");
    else if (wave >= 3 && i % 3 === 2) out.push("runner");
    else out.push("critter");
  }
  if (wave % 5 === 0) out.push("boss");
  return out;
}

/** How tough monsters are in a wave (their hit points are multiplied by this). */
export const toughness = (wave: number) => (1 + 0.16 * (wave - 1)) ** 1.25;

/** Send the next wave (now, even if the last is still going: a little gold for being brave). */
export function startWave(d: Defense): boolean {
  if (d.over || d.wave >= d.map.waves) return false;
  if (d.queue.length || d.monsters.length) d.gold += 5;
  d.wave += 1;
  d.queue.push(...waveMonsters(d.wave, d.map));
  d.nextSpawn = d.t;
  return true;
}

/** Is a wave under way (monsters still to come or on the map)? */
export const waveGoing = (d: Defense) => d.queue.length > 0 || d.monsters.length > 0;

function spawn(d: Defense, kind: MonsterKind, at?: Pick<Monster, "x" | "y" | "path" | "leg">) {
  const m = MONSTERS[kind];
  const hp = Math.round(m.hp * toughness(d.wave) * d.map.tough);
  const way = m.flies ? [d.map.start, ...flightFrom(d.map, 0)] : (wayFrom(d.map.start, 0, blockedBy(d.towers), d.map) ?? d.route);
  d.monsters.push({
    id: d.nextId++,
    kind,
    hp,
    maxHp: hp,
    x: at ? at.x : d.map.start.x + 0.5,
    y: at ? at.y : d.map.start.y + 0.5,
    path: at ? at.path.map((c) => ({ ...c })) : way.slice(1),
    leg: at ? at.leg : 0,
    slowUntil: 0,
    slowAmount: 0,
    stunUntil: 0,
    burnUntil: 0,
    burnPerSecond: 0,
    heldBy: null,
  });
}

/** How far along the way a monster is (for "first" targeting): more is further. */
const progress = (m: Monster) => m.leg * 1000 - m.path.length;

function hurt(d: Defense, m: Monster, amount: number, pierce = false) {
  const dealt = pierce ? amount : Math.max(1, amount - MONSTERS[m.kind].armor);
  m.hp -= dealt;
}

/** A soldier's post: the nearest cell of the way, within reach of its barracks. */
function placeSoldiers(d: Defense) {
  for (const t of d.towers) {
    if (t.kind !== "barracks") continue;
    const reach = towerStats(t).range;
    const spots = d.route
      .filter((c) => Math.hypot(c.x - t.x, c.y - t.y) <= reach)
      .sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
    const mine = d.soldiers.filter((s) => s.tower === t.id);
    mine.forEach((s, i) => {
      const spot = spots[Math.min(i, spots.length - 1)];
      if (spot && s.fighting === null) {
        s.x = spot.x + 0.5 + (i % 2 ? 0.2 : -0.2);
        s.y = spot.y + 0.5;
      }
    });
  }
}

function release(d: Defense, s: Soldier) {
  const m = d.monsters.find((x) => x.id === s.fighting);
  if (m) m.heldBy = null;
  s.fighting = null;
}

/** Move the game on by `dt` seconds. */
export function step(d: Defense, dt: number): Defense {
  if (d.over) return d;
  d.t += dt;
  const now = d.t;

  // Monsters come out one after another.
  while (d.queue.length && now >= d.nextSpawn) {
    const kind = d.queue.shift()!;
    spawn(d, kind);
    d.nextSpawn = now + (kind === "swarm" ? 0.35 : kind === "boss" ? 1.5 : 0.8);
  }

  // Soldiers come back to their posts after being knocked down.
  for (const s of d.soldiers) {
    if (s.downUntil && now >= s.downUntil) {
      const t = d.towers.find((x) => x.id === s.tower);
      s.downUntil = 0;
      s.hp = t ? towerStats(t).soldiers!.hp : 50;
      placeSoldiers(d);
    }
  }

  // Monsters walk (unless held up, stunned), burn, and fight soldiers in their way.
  for (const m of d.monsters) {
    if (m.burnUntil > now) hurt(d, m, m.burnPerSecond * dt, true);
    if (m.heldBy !== null) {
      const s = d.soldiers.find((x) => x.id === m.heldBy);
      if (!s || s.downUntil) {
        m.heldBy = null;
      } else {
        s.hp -= MONSTERS[m.kind].bite * dt;
        if (s.hp <= 0) {
          release(d, s);
          const t = d.towers.find((x) => x.id === s.tower);
          s.downUntil = now + (t ? towerStats(t).soldiers!.respawn : 6);
        }
        continue;
      }
    }
    if (m.stunUntil > now) continue;
    let move = MONSTERS[m.kind].speed * (m.slowUntil > now ? 1 - m.slowAmount : 1) * dt;
    while (move > 0 && m.path.length) {
      const next = m.path[0];
      const tx = next.x + 0.5;
      const ty = next.y + 0.5;
      const dist = Math.hypot(tx - m.x, ty - m.y);
      if (dist <= move) {
        m.x = tx;
        m.y = ty;
        move -= dist;
        m.path.shift();
        if (m.leg < d.map.legs.length && next.x === d.map.legs[m.leg].x && next.y === d.map.legs[m.leg].y) m.leg += 1;
      } else {
        m.x += ((tx - m.x) / dist) * move;
        m.y += ((ty - m.y) / dist) * move;
        move = 0;
      }
    }
    // A free soldier close by steps in front of it (not in front of a flyer).
    if (flies(m)) continue;
    const soldier = d.soldiers.find((s) => !s.downUntil && s.fighting === null && Math.hypot(s.x - m.x, s.y - m.y) < 0.6);
    if (soldier) {
      soldier.fighting = m.id;
      m.heldBy = soldier.id;
    }
  }

  // Healers mend the monsters round them.
  for (const h of d.monsters) {
    if (h.kind !== "healer" || h.hp <= 0) continue;
    // (Not themselves: pick off the healers first.)
    for (const m of d.monsters) if (m !== h && m.hp > 0 && Math.hypot(m.x - h.x, m.y - h.y) < 1.6) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.04 * dt);
    if (Math.floor(now * 2) !== Math.floor((now - dt) * 2)) d.effects.push({ kind: "heal", from: { x: h.x, y: h.y }, to: { x: h.x, y: h.y }, until: now + 0.3, radius: 1.6 });
  }

  // Soldiers hit the monster they're holding.
  for (const s of d.soldiers) {
    if (s.fighting === null || s.downUntil) continue;
    const m = d.monsters.find((x) => x.id === s.fighting);
    const t = d.towers.find((x) => x.id === s.tower);
    if (!m || !t) {
      s.fighting = null;
      continue;
    }
    hurt(d, m, towerStats(t).soldiers!.perSecond * dt, true);
  }

  // Towers shoot at the monster furthest along within reach.
  for (const t of d.towers) {
    const st = towerStats(t);
    if (st.soldiers) continue;
    t.wait -= dt;
    if (t.wait > 0) continue;
    const cx = t.x + 0.5;
    const cy = t.y + 0.5;
    const inReach = d.monsters.filter((m) => m.hp > 0 && Math.hypot(m.x - cx, m.y - cy) <= st.range && !(st.splash && flies(m)));
    if (!inReach.length) continue;
    const target = inReach.reduce((a, b) => (progress(b) > progress(a) ? b : a));
    t.wait = st.every;
    const from = { x: cx, y: cy };
    const to = { x: target.x, y: target.y };
    if (st.splash) {
      for (const m of d.monsters) {
        const r = Math.hypot(m.x - target.x, m.y - target.y);
        if (r <= st.splash && !flies(m)) hurt(d, m, m === target ? st.damage : st.damage * 0.6);
      }
      d.effects.push({ kind: "boom", from, to, until: now + 0.25, radius: st.splash });
    } else {
      hurt(d, target, st.damage, st.pierce);
    }
    if (st.slow) {
      target.slowUntil = now + st.slow.seconds;
      target.slowAmount = Math.max(target.slowUntil > now ? target.slowAmount : 0, st.slow.amount);
    }
    if (st.stun && d.random() < st.stun.chance) target.stunUntil = now + st.stun.seconds * (target.kind === "boss" ? 0.5 : 1);
    if (st.burn) {
      target.burnUntil = now + st.burn.seconds;
      target.burnPerSecond = Math.max(target.burnPerSecond, st.burn.perSecond);
    }
    if (st.push && target.heldBy === null && !flies(target)) pushBack(d, target, target.kind === "boss" ? st.push / 2 : st.push);
    if (!st.splash) {
      const kind = st.pierce ? "bolt" : st.slow ? "frost" : st.stun ? "zap" : st.burn ? "fire" : st.push ? "gust" : "shot";
      d.effects.push({ kind, from, to, until: now + 0.15 });
    }
  }

  // The defeated drop gold; those at the gate cost lives.
  for (const m of d.monsters) {
    if (m.hp <= 0) {
      d.gold += Math.round(MONSTERS[m.kind].gold * (1 + (d.map.tough - 1) * 0.35));
      d.kills += 1;
      if (m.kind === "splitter") for (let i = 0; i < 2; i++) spawn(d, "swarm", { x: m.x + (i ? 0.15 : -0.15), y: m.y, path: m.path, leg: m.leg });
      if (m.heldBy !== null) {
        const s = d.soldiers.find((x) => x.id === m.heldBy);
        if (s) s.fighting = null;
      }
    } else if (!m.path.length) {
      d.lives -= MONSTERS[m.kind].lives;
      if (m.heldBy !== null) {
        const s = d.soldiers.find((x) => x.id === m.heldBy);
        if (s) s.fighting = null;
      }
    }
  }
  const before = d.monsters.length;
  d.monsters = d.monsters.filter((m) => m.hp > 0 && m.path.length > 0);
  d.effects = d.effects.filter((e) => e.until > now);

  if (d.lives <= 0) {
    d.lives = 0;
    d.over = "lost";
  } else if (before > 0 && !waveGoing(d)) {
    // A wave cleared: a bonus, and the end after the last.
    d.gold += 5 + d.wave;
    if (d.wave >= d.map.waves) d.over = "won";
  }
  return d;
}

/** Walk a monster back along the way it came (towards its last waypoint). */
function pushBack(d: Defense, m: Monster, cells: number) {
  const blocked = blockedBy(d.towers);
  const behind = m.leg === 0 ? d.map.start : d.map.legs[m.leg - 1];
  const back = shortestWay(cellOf(m), behind, blocked, d.map);
  if (!back || back.length < 2) return;
  const steps = Math.min(back.length - 1, Math.round(cells));
  const spot = back[steps];
  m.x = spot.x + 0.5;
  m.y = spot.y + 0.5;
  m.path = (wayFrom(spot, m.leg, blocked, d.map) ?? []).slice(1);
}

/** How the game went, for training: waves cleared (all 20 on a win) and lives left. */
export function defenseScore(d: Defense): { waves: number; score: number } {
  const waves = d.over === "won" ? d.map.waves : Math.max(0, d.wave - (waveGoing(d) || d.over === "lost" ? 1 : 0));
  return { waves, score: Math.round((waves + (d.over === "won" ? Math.floor(d.lives / 4) : 0)) * d.map.worth) };
}

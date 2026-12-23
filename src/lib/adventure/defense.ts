/**
 * Tower defense, a training game, on fifteen maps in two rounds (each opened
 * by winning the one before: more waves, tougher monsters, new kinds). Round 2's
 * ten maps build with ten towers of their own (ROUND_TOWERS). Monsters come in waves from the entrance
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
 * raised to level 3, then turned into one of two kinds of its own (level 4)
 * and raised to level 6, and once turned it can learn three special
 * abilities (TOWER_PATHS); sold for most of what went into it.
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

// Round 2.
const FROST_LAKE = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T......................T",
  "T..1.................3.T",
  "T......................T",
  "T.......~~~~~~~~.......T",
  "T......~~~~~~~~~~......T",
  "T.....~~~~~~~~~~~~.....T",
  "S.....~~~~~~~~~~~~.....E",
  "T.....~~~~~~~~~~~~.....T",
  "T......~~~~~~~~~~......T",
  "T.......~~~~~~~~.......T",
  "T......................T",
  "T..2...............4...T",
  "T......................T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const RUINS = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T....#.......#.......4.T",
  "T.1..#...#...#...#.....T",
  "T....#...#.......#.....T",
  "T........#...#...#..#..T",
  "T..#.....#...#.........T",
  "T..#..#......#....#....T",
  "S.....#..#.......#.....E",
  "T..#..#..#...#...#.....T",
  "T..#.....#...#.........T",
  "T........#...#...#..#..T",
  "T....#.......#...#.....T",
  "T....#..2#...#3..#.....T",
  "T....#.........#.......T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const TWIN = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T......~~......~~......T",
  "T..1...~~......~~...4..T",
  "T......~~......~~......T",
  "T......~~..2...~~......T",
  "T......................T",
  "T......~~......~~......T",
  "S......~~......~~......E",
  "T......~~......~~......T",
  "T......................T",
  "T......~~..3...~~......T",
  "T......~~......~~......T",
  "T......~~......~~......T",
  "T......~~......~~......T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const SPIDER = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T...TT......TT......T..T",
  "T.1.TT..TT..TT..TT..T..T",
  "T...TT..TT......TT..3..T",
  "T.......TT..TT..TT.....T",
  "TTT..T..TT..TT......TT.T",
  "S....T......TT..TT.....T",
  "T....T..TT......TT..T..T",
  "T.TT.T..TT..TT..TT..T..E",
  "T.TT....TT..TT.........T",
  "T....TT.....TT..TT..TT.T",
  "T.2..TT..TT.....TT.....T",
  "T........TT..TT....4...T",
  "T............TT........T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const VOLCANO = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T.........3............T",
  "T......................T",
  "T.....~~~~~~~~~~~~.....T",
  "T....~~..........~~....T",
  "T....~...######...~....T",
  "S....~...#....#...~....T",
  "T....~...#.1..#...~....T",
  "T....~...#....#...~....E",
  "T....~...###.##...~....T",
  "T....~~..........~~....T",
  "T.....~~~~~..~~~~~.....T",
  "T......................T",
  "T.2.................4..T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const SKY = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T~~~~~~~~~~~~~~~~~~~~~~T",
  "T~.1....~~~~~~~...3..~~T",
  "T~......~~~~~~~......~~T",
  "T~..~~..........~~...~~T",
  "T~..~~~~~~~~~~~~~~...~~T",
  "T~..~~~~~~~~~~~~~~...~~T",
  "S...~~~~~~~~~~~~~~.....E",
  "T~..~~~~~~~~~~~~~~...~~T",
  "T~..~~~~~~~~~~~~~~...~~T",
  "T~..~~..........~~...~~T",
  "T~......~~~~~~~......~~T",
  "T~..2...~~~~~~~...4..~~T",
  "T~~~~~~~~~~~~~~~~~~~~~~T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const CAVES = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T.........#............T",
  "T.1.......#.......3....T",
  "T....###..#..###.......T",
  "T....#....#....#..###..T",
  "T....#..####...#....#..T",
  "S....#.........#....#..T",
  "T....####..#####....#..E",
  "T..........#........#..T",
  "T..###.....#..####..#..T",
  "T....#..2..#.....#.....T",
  "T....#.....#..4..#.....T",
  "T....#####.#.....###...T",
  "T..........#...........T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const SUNKEN = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T.....~.....~.....~....T",
  "T..1..~.....~..3..~....T",
  "T.....~.....~.....~....T",
  "T......................T",
  "T~~.~~~~.~~~~~~.~~~~.~~T",
  "T.....~.....~.....~....T",
  "S.....~..2..~.....~..5.E",
  "T.....~.....~.....~....T",
  "T~~.~~~~.~~~~~~.~~~~.~~T",
  "T..........~~~.........T",
  "T.....~.....~.....~....T",
  "T.....~.....~..4..~....T",
  "T.....~.....~.....~....T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const PEAK = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T...................3..T",
  "T.##################...T",
  "T.#................#...T",
  "T.#.##############.#...T",
  "T.#.#............#.#...T",
  "T.#.#.##########.#.#...T",
  "S.#.#.#....1...#.#.#...E",
  "T.#.#.#.########.#.#...T",
  "T.#.#.#..........#.#...T",
  "T...#.############.#...T",
  "T.#.#..............#...T",
  "T.#.################...T",
  "T.#.........2..........T",
  "TTTTTTTTTTTTTTTTTTTTTTTT",
];
const LAST_GATE = [
  "TTTTTTTTTTTTTTTTTTTTTTTT",
  "T...1.......#.......4..T",
  "T...........#..........T",
  "T..#####....#....#####.T",
  "T..#...#.........#...#.T",
  "T..#.3.#...###...#.5.#.T",
  "T..#...#...#.#...#...#.T",
  "S..##.##...#2#...##.##.E",
  "T..........#.#.........T",
  "T......................T",
  "T....~~~...........~~~.T",
  "T....~~~.....#.....~~~.T",
  "T............#.........T",
  "T............#.........T",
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
  /** Round 1 or 2: each round builds with its own towers. */
  round: 1 | 2;
  flyersFrom: number;
  start: Cell;
  goal: Cell;
  /** Where the monsters must go, in order: the waypoints… */
  waypoints: Cell[];
  /** …then the gate. */
  legs: Cell[];
}

function makeMap(m: Omit<TDMap, "start" | "goal" | "waypoints" | "legs" | "round"> & { round?: 1 | 2 }): TDMap {
  const find = (ch: string): Cell | null => {
    for (let y = 0; y < ROWS; y++) {
      const x = m.grid[y].indexOf(ch);
      if (x >= 0) return { x, y };
    }
    return null;
  };
  const waypoints = ["1", "2", "3", "4", "5"].map(find).filter((c): c is Cell => c !== null);
  const goal = find("E")!;
  return { ...m, round: m.round ?? 1, start: find("S")!, goal, waypoints, legs: [...waypoints, goal] };
}

/** The maps, each opened by winning the one before: round 1's five, then round 2's ten (with their own towers). */
export const MAPS: TDMap[] = [
  makeMap({ id: "meadow", name: "Meadow", emoji: "🌼", blurb: "Sixteen waves across open grass.", grid: MAP, waves: 16, tough: 1, gold: 80, worth: 1, extras: [], flyersFrom: 99 }),
  makeMap({ id: "river", name: "River Crossing", emoji: "🌊", blurb: "Twenty-one waves crossing and recrossing a river by two fords. Flyers come too: they fly straight over your maze.", grid: RIVER, waves: 21, tough: 1.5, gold: 100, worth: 1.5, extras: ["flyer"], flyersFrom: 6 }),
  makeMap({ id: "pass", name: "Mountain Pass", emoji: "⛰️", blurb: "Twenty-five waves through narrow gaps in rocky ridges, four waypoints, flyers and armoured ironclads.", grid: PASS, waves: 25, tough: 2.1, gold: 120, worth: 2, extras: ["flyer", "ironclad"], flyersFrom: 5 }),
  makeMap({ id: "marsh", name: "Haunted Marsh", emoji: "🕯️", blurb: "Twenty-five waves among pools and dead trees, with healers that mend the monsters round them and splitters that burst into swarms.", grid: MARSH, waves: 25, tough: 2.4, gold: 140, worth: 2.5, extras: ["flyer", "healer", "splitter"], flyersFrom: 5 }),
  makeMap({ id: "keep", name: "Dragon's Keep", emoji: "🐉", blurb: "Thirty waves of everything, into the heart of a walled keep and out again.", grid: KEEP, waves: 30, tough: 2.6, gold: 170, worth: 3, extras: ["flyer", "healer", "splitter", "ironclad"], flyersFrom: 4 }),
  makeMap({ id: "frost", name: "Frost Lake", emoji: "❄️", blurb: "Round 2 begins: thirty waves round a frozen lake, with flyers.", grid: FROST_LAKE, waves: 30, tough: 2.8, gold: 160, worth: 3.2, extras: ["flyer"], flyersFrom: 5, round: 2 }),
  makeMap({ id: "ruins", name: "Desert Ruins", emoji: "🏜️", blurb: "Thirty-one waves through broken walls, with splitters that burst into swarms.", grid: RUINS, waves: 31, tough: 3.0, gold: 170, worth: 3.4, extras: ["flyer", "splitter"], flyersFrom: 4, round: 2 }),
  makeMap({ id: "twin", name: "Twin Rivers", emoji: "🌉", blurb: "Thirty-four waves back and forth over two rivers, with healers.", grid: TWIN, waves: 34, tough: 3.2, gold: 180, worth: 3.6, extras: ["flyer", "healer"], flyersFrom: 4, round: 2 }),
  makeMap({ id: "spider", name: "Spider Woods", emoji: "🕸️", blurb: "Thirty-six waves weaving through thick woods: splitters and healers, no flyers.", grid: SPIDER, waves: 36, tough: 3.4, gold: 180, worth: 3.8, extras: ["splitter", "healer"], flyersFrom: 99, round: 2 }),
  makeMap({ id: "volcano", name: "Volcano Rim", emoji: "🌋", blurb: "Thirty-eight waves round a ring of lava and into the crater, with ironclads.", grid: VOLCANO, waves: 38, tough: 3.6, gold: 190, worth: 4, extras: ["flyer", "ironclad"], flyersFrom: 4, round: 2 }),
  makeMap({ id: "sky", name: "Sky Bridges", emoji: "☁️", blurb: "Thirty-eight waves over narrow bridges in the clouds: little room to build.", grid: SKY, waves: 38, tough: 3.8, gold: 200, worth: 4.2, extras: ["flyer", "healer", "splitter"], flyersFrom: 3, round: 2 }),
  makeMap({ id: "caves", name: "Crystal Caves", emoji: "💎", blurb: "Forty waves through crystal tunnels: ironclads, splitters and healers.", grid: CAVES, waves: 40, tough: 4.0, gold: 210, worth: 4.4, extras: ["ironclad", "splitter", "healer"], flyersFrom: 99, round: 2 }),
  makeMap({ id: "sunken", name: "Sunken City", emoji: "🏛️", blurb: "Forty waves across canals and bridges, five flags, everything.", grid: SUNKEN, waves: 40, tough: 4.2, gold: 220, worth: 4.6, extras: ["flyer", "healer", "splitter", "ironclad"], flyersFrom: 4, round: 2 }),
  makeMap({ id: "peak", name: "Thunder Peak", emoji: "⛈️", blurb: "Forty-two waves spiralling up the mountain and down again.", grid: PEAK, waves: 42, tough: 4.4, gold: 230, worth: 4.8, extras: ["flyer", "healer", "splitter", "ironclad"], flyersFrom: 3, round: 2 }),
  makeMap({ id: "lastgate", name: "The Last Gate", emoji: "🏯", blurb: "Forty-five waves through two fortresses, five flags: the hardest of all.", grid: LAST_GATE, waves: 45, tough: 4.7, gold: 250, worth: 5, extras: ["flyer", "healer", "splitter", "ironclad"], flyersFrom: 3, round: 2 }),
];

/** The first map's entrance, waypoints and gate. */
export const START = MAPS[0].start;
export const GOAL = MAPS[0].goal;
export const WAYPOINTS: Cell[] = MAPS[0].waypoints;

export const isWalkableGround = (x: number, y: number, map: TDMap = MAPS[0]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && !"T#~".includes(map.grid[y][x]);
export const isGrass = (x: number, y: number, map: TDMap = MAPS[0]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && map.grid[y][x] === ".";

// --- Towers ---------------------------------------------------------------------------

export type TowerKind =
  | "pebble"
  | "arrow"
  | "frost"
  | "shock"
  | "fire"
  | "cannon"
  | "gust"
  | "barracks"
  | "ballista"
  // Round 2's towers.
  | "dart"
  | "harpoon"
  | "sunbeam"
  | "storm"
  | "vortex"
  | "venom"
  | "mortar"
  | "lodge"
  | "totem"
  | "goldmine";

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
  /** A beam this wide (cells) from the tower out to its reach, through the monster it aims at: it hits everything in it. */
  beam?: number;
  /** Lightning that jumps on from the monster hit to this many more, each within `reach`, each hit this much of the last. */
  chain?: { hops: number; reach: number; falloff: number };
  /** No shots: everything within reach is slowed this much, all the time. */
  aura?: number;
  /** No shots: the towers in the eight cells round it hit this much harder. */
  boost?: number;
  /** Monsters beaten within its reach drop this much more gold. */
  bounty?: number;
  // From its kind's path and abilities (levels 4 to 6):
  /** Shoots this many different monsters at once. */
  targets?: number;
  /** A chance of a hit this many times as hard. */
  crit?: { chance: number; mult: number };
  /** Takes this much off a monster's armour for 3 seconds. */
  shred?: number;
  /** Finishes off any monster (not a boss) left below this share of its health. */
  execute?: number;
  /** Times as hard on flyers, and on bosses and ironclads. */
  vsFlyers?: number;
  vsBig?: number;
  /** A splash that hits flyers too. */
  antiAir?: boolean;
  /** An aura that also hurts everything in it, this much a second (through armour). */
  auraDamage?: number;
  /** A totem's boost reaches this many cells round it, and makes them shoot this much quicker. */
  boostReach?: number;
  haste?: number;
  /** Gold each time a wave is cleared. */
  goldPerWave?: number;
  /** How much its level multiplies damage (so a kind that starts shooting or hurting at level 4 grows with its levels too). */
  grow?: number;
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
  // Round 2.
  dart: { name: "Dart", emoji: "🪡", cost: 6, blurb: "Cheap and quick: little darts, fast. Good for building mazes.", damage: 4, range: 2.2, every: 0.45 },
  harpoon: { name: "Harpoon", emoji: "🔱", cost: 24, blurb: "Heavy harpoons through armour, a long way.", damage: 22, range: 3.6, every: 1.3, pierce: true },
  sunbeam: { name: "Sunbeam", emoji: "☀️", cost: 45, blurb: "A beam of sunlight: everything in a line takes the hit.", damage: 16, range: 3.4, every: 1.3, beam: 0.45 },
  storm: { name: "Storm", emoji: "⛈️", cost: 50, blurb: "Lightning that jumps on to three more monsters (one more each level).", damage: 20, range: 3, every: 1.4, chain: { hops: 3, reach: 1.8, falloff: 0.8 } },
  vortex: { name: "Vortex", emoji: "🌀", cost: 40, blurb: "No shots: everything within reach is slowed, all the time (flyers too).", damage: 0, range: 2.2, every: 99, aura: 0.35 },
  venom: { name: "Venom", emoji: "🧪", cost: 32, blurb: "Poison that eats away for six seconds and slows a little; straight through armour.", damage: 3, range: 2.6, every: 1, burn: { perSecond: 9, seconds: 6 }, slow: { amount: 0.2, seconds: 2 } },
  mortar: { name: "Mortar", emoji: "🌋", cost: 60, blurb: "Lobs fireballs far, splashing wide (but it can't hit flyers).", damage: 30, range: 4.4, every: 2.4, splash: 1.6 },
  lodge: { name: "Lodge", emoji: "🪓", cost: 55, blurb: "Three woodcutters who stand in the way and fight (not flyers).", damage: 0, range: 2.5, every: 99, soldiers: { count: 3, hp: 70, perSecond: 12, respawn: 5 } },
  totem: { name: "Totem", emoji: "🗿", cost: 45, blurb: "No shots: the towers in the eight squares round it hit 30% harder (more each level).", damage: 0, range: 1.5, every: 99, boost: 0.3 },
  goldmine: { name: "Gold mine", emoji: "💰", cost: 50, blurb: "A little damage, and monsters beaten within its reach drop half as much gold again.", damage: 5, range: 2.6, every: 1, bounty: 0.5 },
};
export const TOWER_KINDS = Object.keys(TOWERS) as TowerKind[];
/** The towers each round builds with. */
export const ROUND_TOWERS: Record<1 | 2, TowerKind[]> = {
  1: ["pebble", "arrow", "frost", "shock", "fire", "cannon", "gust", "barracks", "ballista"],
  2: ["dart", "harpoon", "sunbeam", "storm", "vortex", "venom", "mortar", "lodge", "totem", "goldmine"],
};
/** The highest level: 3 as built and raised, then 4 (turned into one of its two kinds), 5 and 6. */
export const MAX_TOWER_LEVEL = 6;
/** The level at which a tower turns into one of its two kinds. */
export const PATH_LEVEL = 4;

/** What raising a tower to `level` costs (level 4 is turning it into one of its kinds). */
export const upgradeCost = (kind: TowerKind, level: number) => Math.round(TOWERS[kind].cost * ([0, 0, 0.8, 1.4, 2.5, 3.5, 5][level] ?? 5));
/** What each of a kind's three abilities costs (times the tower's own price). */
const PERK_PRICE = [1.6, 2.4, 3.2];
export const perkCost = (kind: TowerKind, i: number) => Math.round(TOWERS[kind].cost * PERK_PRICE[i]);

/** One of the two kinds a tower can turn into, or one of a kind's abilities: what it does to the tower's numbers. */
export interface TowerMod {
  name: string;
  emoji: string;
  blurb: string;
  apply: (s: TowerDef) => TowerDef;
}
export interface TowerPath extends TowerMod {
  perks: [TowerMod, TowerMod, TowerMod];
}
const mod = (name: string, emoji: string, blurb: string, apply: (s: TowerDef) => TowerDef): TowerMod => ({ name, emoji, blurb, apply });
const path = (name: string, emoji: string, blurb: string, apply: (s: TowerDef) => TowerDef, perks: [TowerMod, TowerMod, TowerMod]): TowerPath => ({ name, emoji, blurb, apply, perks });
const addCrit = (s: TowerDef, chance: number, mult: number): TowerDef => ({ ...s, crit: { chance: Math.min(0.6, (s.crit?.chance ?? 0) + chance), mult: Math.max(s.crit?.mult ?? 0, mult) } });
const addBurn = (s: TowerDef, perSecond: number, seconds: number): TowerDef => ({ ...s, burn: { perSecond: (s.burn?.perSecond ?? 0) + perSecond, seconds: Math.max(s.burn?.seconds ?? 0, seconds) } });
const addStun = (s: TowerDef, chance: number, seconds: number): TowerDef => ({ ...s, stun: { chance: Math.min(0.7, (s.stun?.chance ?? 0) + chance), seconds: Math.max(s.stun?.seconds ?? 0, seconds) } });
const addSlow = (s: TowerDef, amount: number, seconds = 2): TowerDef => ({ ...s, slow: { amount: Math.min(0.85, (s.slow?.amount ?? 0) + amount), seconds: Math.max(s.slow?.seconds ?? 0, seconds) } });
const addChain = (s: TowerDef, hops: number, reach = 1.7, falloff = 0.8): TowerDef => ({ ...s, chain: { hops: (s.chain?.hops ?? 0) + hops, reach: Math.max(s.chain?.reach ?? 0, reach), falloff: Math.max(s.chain?.falloff ?? 0, falloff) } });

/**
 * Each tower's two kinds (it turns into one at level 4) and each kind's
 * three abilities (bought once each, after it's turned). They change the
 * tower's numbers on top of its level.
 */
export const TOWER_PATHS: Record<TowerKind, [TowerPath, TowerPath]> = {
  pebble: [
    path("Slingshot", "🪃", "Hard stones, further.", (s) => ({ ...s, damage: s.damage * 2.5, range: s.range + 0.6 }), [
      mod("Double shot", "✌️", "Two monsters at once.", (s) => ({ ...s, targets: 2 })),
      mod("Sharp stones", "🔪", "Chips 2 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 2 })),
      mod("Lucky throw", "🍀", "One stone in five hits three times as hard.", (s) => addCrit(s, 0.2, 3)),
    ]),
    path("Rockfall", "🏔️", "Rocks that splash (not flyers), a little slower.", (s) => ({ ...s, damage: s.damage * 2, splash: 0.8, every: s.every * 1.2 }), [
      mod("Boulders", "🪨", "A wider splash.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.5 })),
      mod("Stunning rocks", "💫", "A chance to stun everything hit.", (s) => addStun(s, 0.15, 0.6)),
      mod("Landslide", "⛰️", "Knocks everything hit back a cell.", (s) => ({ ...s, push: (s.push ?? 0) + 1 })),
    ]),
  ],
  arrow: [
    path("Longbow", "🏹", "Much further, harder arrows.", (s) => ({ ...s, range: s.range + 1.2, damage: s.damage * 1.8 }), [
      mod("Eagle eye", "🦅", "Twice as hard on flyers.", (s) => ({ ...s, vsFlyers: 2 })),
      mod("Bodkin points", "📌", "Straight through armour.", (s) => ({ ...s, pierce: true })),
      mod("Headshot", "🎯", "One arrow in four hits three times as hard.", (s) => addCrit(s, 0.25, 3)),
    ]),
    path("Rapid bow", "🏹", "Shoots twice as quick.", (s) => ({ ...s, every: s.every * 0.5 }), [
      mod("Volley", "🎆", "Three monsters at once.", (s) => ({ ...s, targets: 3 })),
      mod("Barbed arrows", "🪝", "Chips 2 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 2 })),
      mod("Fire arrows", "🔥", "Sets what it hits burning.", (s) => addBurn(s, 6, 2)),
    ]),
  ],
  frost: [
    path("Glacier", "🧊", "Slows harder and hits harder.", (s) => addSlow({ ...s, damage: s.damage * 2 }, 0.15), [
      mod("Deep freeze", "🥶", "A chance to freeze a monster solid.", (s) => addStun(s, 0.2, 1)),
      mod("Brittle", "💔", "Frozen armour cracks: 3 off.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
      mod("Frost nova", "❄️", "Slows everything round what it hits (and flyers).", (s) => ({ ...s, splash: (s.splash ?? 0) + 1, antiAir: true })),
    ]),
    path("Blizzard", "🌨️", "No shots: slows and nips everything within reach, all the time.", (s) => ({ ...s, aura: 0.4, auraDamage: 2 * (s.grow ?? 1), damage: 0, every: 99 }), [
      mod("Whiteout", "🌫️", "Reaches further.", (s) => ({ ...s, range: s.range + 0.8 })),
      mod("Frostbite", "🩸", "Nips two and a half times as hard.", (s) => ({ ...s, auraDamage: (s.auraDamage ?? 0) * 2.5 })),
      mod("Ice age", "🧊", "Slows even more.", (s) => ({ ...s, aura: Math.min(0.75, (s.aura ?? 0) + 0.15) })),
    ]),
  ],
  shock: [
    path("Tesla coil", "⚡", "Lightning that jumps on to two more.", (s) => addChain({ ...s, damage: s.damage * 1.6 }, 2, 1.6, 0.75), [
      mod("Overload", "🔋", "Jumps to two more again.", (s) => addChain(s, 2)),
      mod("Static", "⚡", "More stuns.", (s) => addStun(s, 0.15, 0.9)),
      mod("Arc burn", "🔥", "Sets what it hits burning.", (s) => addBurn(s, 8, 2)),
    ]),
    path("Thunder", "🌩️", "Big, slow bolts that stun longer.", (s) => addStun({ ...s, damage: s.damage * 2.5, every: s.every * 1.3 }, 0, 1.5), [
      mod("Thunderclap", "💥", "Splashes everything round what it hits.", (s) => ({ ...s, splash: (s.splash ?? 0) + 1, antiAir: true })),
      mod("Paralyse", "😵", "Stuns more often.", (s) => addStun(s, 0.2, 1.5)),
      mod("Lightning rod", "📍", "Straight through armour.", (s) => ({ ...s, pierce: true })),
    ]),
  ],
  fire: [
    path("Inferno", "🔥", "Burns twice as hard and two seconds longer.", (s) => ({ ...s, burn: { perSecond: (s.burn?.perSecond ?? 0) * 2.2, seconds: (s.burn?.seconds ?? 0) + 2 } }), [
      mod("Wildfire", "🌋", "Sets everything round what it hits burning.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.9, antiAir: true })),
      mod("White heat", "⚪", "Its flames go straight through armour.", (s) => ({ ...s, pierce: true })),
      mod("Melt armour", "🫠", "Melts 3 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
    ]),
    path("Flamethrower", "🐲", "A jet of flame: everything in a line burns.", (s) => ({ ...s, beam: 0.4, damage: s.damage * 2, every: s.every * 0.7, range: s.range - 0.4 }), [
      mod("Long flame", "📏", "A longer jet.", (s) => ({ ...s, range: s.range + 1 })),
      mod("Scorch", "♨️", "Burns half as hard again.", (s) => ({ ...s, burn: s.burn && { ...s.burn, perSecond: s.burn.perSecond * 1.5 } })),
      mod("Hellfire", "😈", "Hits harder.", (s) => ({ ...s, damage: s.damage * 1.6 })),
    ]),
  ],
  cannon: [
    path("Big Bertha", "💣", "Huge shells, a wide splash, a little slower.", (s) => ({ ...s, damage: s.damage * 2.2, splash: (s.splash ?? 0) + 0.6, every: s.every * 1.25 }), [
      mod("Shrapnel", "🔩", "Strips 3 off the armour of everything hit.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
      mod("Concussion", "💫", "A chance to stun everything hit.", (s) => addStun(s, 0.2, 0.6)),
      mod("Cluster bombs", "🎇", "A wider splash still.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.6 })),
    ]),
    path("Flak gun", "🎆", "Quick bursts that hit flyers too.", (s) => ({ ...s, antiAir: true, every: s.every * 0.6 }), [
      mod("Air burst", "✈️", "Twice as hard on flyers.", (s) => ({ ...s, vsFlyers: 2 })),
      mod("Rapid fire", "⏩", "Quicker still.", (s) => ({ ...s, every: s.every * 0.75 })),
      mod("Incendiary", "🔥", "Sets everything hit burning.", (s) => addBurn(s, 8, 2)),
    ]),
  ],
  gust: [
    path("Hurricane", "🌪️", "Blows everything round what it hits further back.", (s) => ({ ...s, push: (s.push ?? 0) + 1.5, splash: 1, antiAir: true }), [
      mod("Gale", "💨", "Blows more often.", (s) => ({ ...s, every: s.every * 0.7 })),
      mod("Uplift", "🌀", "A chance to toss what it hits off its feet.", (s) => addStun(s, 0.25, 0.5)),
      mod("Tempest", "⛈️", "A wider blast.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.6 })),
    ]),
    path("Wind chimes", "🎐", "No shots: slows and nicks everything within reach, all the time.", (s) => ({ ...s, aura: 0.3, auraDamage: 1 * (s.grow ?? 1), damage: 0, every: 99, push: undefined }), [
      mod("Crosswind", "🧭", "Reaches further.", (s) => ({ ...s, range: s.range + 0.8 })),
      mod("Downdraft", "⬇️", "Slows even more.", (s) => ({ ...s, aura: Math.min(0.75, (s.aura ?? 0) + 0.15) })),
      mod("Razor wind", "🗡️", "Cuts three times as hard.", (s) => ({ ...s, auraDamage: (s.auraDamage ?? 0) * 3 })),
    ]),
  ],
  barracks: [
    path("Knights", "🛡️", "Armoured soldiers: twice the health, harder blows.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, hp: s.soldiers.hp * 2.2, perSecond: s.soldiers.perSecond * 1.5 } }), [
      mod("Shield wall", "🧱", "One more knight.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, count: s.soldiers.count + 1 } })),
      mod("Heavy armour", "🦺", "Half as much health again.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, hp: s.soldiers.hp * 1.5 } })),
      mod("Rally", "📯", "Back on their feet twice as quick.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, respawn: s.soldiers.respawn * 0.5 } })),
    ]),
    path("Rangers", "🏹", "Its soldiers stay, and archers on the roof shoot too.", (s) => ({ ...s, damage: 7 * (s.grow ?? 1), every: 0.8, range: 3 }), [
      mod("Volley", "🎆", "Two monsters at once.", (s) => ({ ...s, targets: 2 })),
      mod("Hunters", "🦅", "Twice as hard on flyers.", (s) => ({ ...s, vsFlyers: 2 })),
      mod("Ambush", "🎯", "One arrow in four hits two and a half times as hard.", (s) => addCrit(s, 0.25, 2.5)),
    ]),
  ],
  ballista: [
    path("Siege bow", "🎯", "Bolts twice as hard that go through everything in a line.", (s) => ({ ...s, damage: s.damage * 2, beam: 0.25 }), [
      mod("Impaler", "📌", "Finishes off any monster (not a boss) under an eighth of its health.", (s) => ({ ...s, execute: 0.12 })),
      mod("Long reach", "📏", "Further.", (s) => ({ ...s, range: s.range + 1.2 })),
      mod("Giant slayer", "🗡️", "Twice as hard on bosses and ironclads.", (s) => ({ ...s, vsBig: 2 })),
    ]),
    path("Repeater", "🔁", "Bolts more than twice as often, a little lighter.", (s) => ({ ...s, every: s.every * 0.45, damage: s.damage * 0.8 }), [
      mod("Twin bolts", "✌️", "Two monsters at once.", (s) => ({ ...s, targets: 2 })),
      mod("Barbed bolts", "🪝", "Chips 3 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
      mod("Sky hunter", "🦅", "Twice as hard on flyers.", (s) => ({ ...s, vsFlyers: 2 })),
    ]),
  ],
  dart: [
    path("Blowgun", "🎋", "Poison darts that eat away and slow a little.", (s) => addSlow(addBurn(s, 5, 3), 0.15), [
      mod("Toxin", "☠️", "Poison twice as strong.", (s) => ({ ...s, burn: s.burn && { ...s.burn, perSecond: s.burn.perSecond * 2 } })),
      mod("Numbing", "😶", "Slows more.", (s) => addSlow(s, 0.15)),
      mod("Spread", "✌️", "Two monsters at once.", (s) => ({ ...s, targets: 2 })),
    ]),
    path("Needle storm", "🪡", "Three monsters at once, quicker.", (s) => ({ ...s, targets: 3, every: s.every * 0.8 }), [
      mod("Fan of needles", "🪭", "Five monsters at once.", (s) => ({ ...s, targets: 5 })),
      mod("Sharp tips", "📌", "Chips 2 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 2 })),
      mod("Swift", "⏩", "Quicker still.", (s) => ({ ...s, every: s.every * 0.7 })),
    ]),
  ],
  harpoon: [
    path("Whaler", "🐋", "Twice as hard, and hauls what it hits back a cell.", (s) => ({ ...s, damage: s.damage * 2, push: (s.push ?? 0) + 1 }), [
      mod("Reel in", "🎣", "Hauls it back further.", (s) => ({ ...s, push: (s.push ?? 0) + 1 })),
      mod("Giant slayer", "🗡️", "Twice as hard on bosses and ironclads.", (s) => ({ ...s, vsBig: 2 })),
      mod("Barbs", "🩸", "Leaves what it hits bleeding.", (s) => addBurn(s, 10, 3)),
    ]),
    path("Chain harpoon", "⛓️", "A chained harpoon that jumps on to two more.", (s) => addChain(s, 2, 1.6, 0.8), [
      mod("Longer chain", "🔗", "Jumps to two more again.", (s) => addChain(s, 2)),
      mod("Hook", "🪝", "A chance to stop what it hits.", (s) => addStun(s, 0.2, 0.6)),
      mod("Rapid winch", "⏩", "Throws more often.", (s) => ({ ...s, every: s.every * 0.7 })),
    ]),
  ],
  sunbeam: [
    path("Solar lance", "🔆", "A beam twice as hot and wider.", (s) => ({ ...s, damage: s.damage * 2, beam: (s.beam ?? 0) + 0.2 }), [
      mod("Sear", "♨️", "Sets everything in the beam burning.", (s) => addBurn(s, 8, 2)),
      mod("Focus", "🔍", "One beam in five hits three times as hard.", (s) => addCrit(s, 0.2, 3)),
      mod("Long ray", "📏", "Further.", (s) => ({ ...s, range: s.range + 1.2 })),
    ]),
    path("Moonbeam", "🌙", "A cold beam that slows everything in it.", (s) => addSlow({ ...s, damage: s.damage * 1.3 }, 0.35), [
      mod("Moonlight", "🌕", "Slows more.", (s) => addSlow(s, 0.15)),
      mod("Eclipse", "🌑", "A chance to stun everything in the beam.", (s) => addStun(s, 0.15, 0.6)),
      mod("Lunar flare", "⏩", "Shines more often.", (s) => ({ ...s, every: s.every * 0.7 })),
    ]),
  ],
  storm: [
    path("Tempest", "🌩️", "Lightning that jumps to three more, and loses less each jump.", (s) => addChain(s, 3, 1.8, 0.9), [
      mod("Supercell", "🌪️", "Jumps to three more again.", (s) => addChain(s, 3)),
      mod("Shock", "⚡", "A chance to stun everything struck.", (s) => addStun(s, 0.15, 0.5)),
      mod("Overcharge", "🔋", "Hits harder.", (s) => ({ ...s, damage: s.damage * 1.6 })),
    ]),
    path("Hailstorm", "🧊", "Hail that splashes (flyers too) and slows.", (s) => addSlow({ ...s, chain: undefined, splash: 1.2, antiAir: true }, 0.3), [
      mod("Big hail", "🧊", "Hits harder.", (s) => ({ ...s, damage: s.damage * 1.8 })),
      mod("Frozen", "🥶", "Slows more.", (s) => addSlow(s, 0.2)),
      mod("Wide storm", "🌧️", "A wider splash.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.6 })),
    ]),
  ],
  vortex: [
    path("Black hole", "🕳️", "Slows harder and crushes everything within reach.", (s) => ({ ...s, aura: Math.min(0.75, (s.aura ?? 0) + 0.15), auraDamage: 3 * (s.grow ?? 1) }), [
      mod("Event horizon", "⭕", "Reaches further.", (s) => ({ ...s, range: s.range + 0.8 })),
      mod("Crush", "🗜️", "Crushes two and a half times as hard.", (s) => ({ ...s, auraDamage: (s.auraDamage ?? 0) * 2.5 })),
      mod("Time warp", "⏳", "Slows even more.", (s) => ({ ...s, aura: Math.min(0.8, (s.aura ?? 0) + 0.1) })),
    ]),
    path("Sandstorm", "🏜️", "Sand that scours everything within reach and strips 3 armour.", (s) => ({ ...s, auraDamage: 1.5 * (s.grow ?? 1), shred: 3 }), [
      mod("Grit", "🪨", "Scours two and a half times as hard.", (s) => ({ ...s, auraDamage: (s.auraDamage ?? 0) * 2.5 })),
      mod("Engulf", "⭕", "Reaches further.", (s) => ({ ...s, range: s.range + 0.8 })),
      mod("Strip", "🔩", "Strips 3 more armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
    ]),
  ],
  venom: [
    path("Plague", "☣️", "Poison that splashes everything round what it hits (flyers too).", (s) => ({ ...s, splash: 1, antiAir: true }), [
      mod("Epidemic", "🦠", "A wider splash.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.5 })),
      mod("Virulent", "☠️", "Poison nearly twice as strong.", (s) => ({ ...s, burn: s.burn && { ...s.burn, perSecond: s.burn.perSecond * 1.8 } })),
      mod("Weakness", "💔", "Eats 3 off a monster's armour.", (s) => ({ ...s, shred: (s.shred ?? 0) + 3 })),
    ]),
    path("Viper", "🐍", "Fangs four times as hard, and one bite in five three times that.", (s) => addCrit({ ...s, damage: s.damage * 4 }, 0.2, 3), [
      mod("Neurotoxin", "😵", "A chance to stop what it bites.", (s) => addStun(s, 0.2, 0.8)),
      mod("Deadly", "💀", "Finishes off any monster (not a boss) under a tenth of its health.", (s) => ({ ...s, execute: 0.1 })),
      mod("Strike twice", "✌️", "Two monsters at once.", (s) => ({ ...s, targets: 2 })),
    ]),
  ],
  mortar: [
    path("Volcano", "🌋", "Lava shells: everything splashed burns.", (s) => addBurn({ ...s, damage: s.damage * 1.5 }, 12, 3), [
      mod("Magma", "🔥", "Burns nearly twice as hard.", (s) => ({ ...s, burn: s.burn && { ...s.burn, perSecond: s.burn.perSecond * 1.8 } })),
      mod("Eruption", "💥", "A wider splash.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.6 })),
      mod("Quake", "🫨", "A chance to stun everything hit.", (s) => addStun(s, 0.2, 0.5)),
    ]),
    path("Howitzer", "🎇", "Much further and harder, a little slower.", (s) => ({ ...s, range: s.range + 2, damage: s.damage * 2.4, every: s.every * 1.3 }), [
      mod("Shell shock", "💫", "A chance to stun everything hit.", (s) => addStun(s, 0.15, 0.8)),
      mod("Armour piercing", "📌", "Straight through armour.", (s) => ({ ...s, pierce: true })),
      mod("Giant slayer", "🗡️", "Twice as hard on bosses and ironclads.", (s) => ({ ...s, vsBig: 2 })),
    ]),
  ],
  lodge: [
    path("Bear lodge", "🐻", "Bears in place of woodcutters: three times the health, twice the bite.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, hp: s.soldiers.hp * 3, perSecond: s.soldiers.perSecond * 2 } }), [
      mod("Den", "🕳️", "One more bear.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, count: s.soldiers.count + 1 } })),
      mod("Thick fur", "🧥", "Half as much health again.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, hp: s.soldiers.hp * 1.5 } })),
      mod("Maul", "🐾", "Bites harder.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, perSecond: s.soldiers.perSecond * 1.6 } })),
    ]),
    path("Axe throwers", "🪓", "Its woodcutters stay, and throw axes at two monsters at once.", (s) => ({ ...s, damage: 12 * (s.grow ?? 1), every: 1, range: 3, targets: 2 }), [
      mod("Spinning axes", "🌀", "Three monsters at once.", (s) => ({ ...s, targets: 3 })),
      mod("Cleave", "🪓", "Each axe splashes round what it hits.", (s) => ({ ...s, splash: (s.splash ?? 0) + 0.7 })),
      mod("Woodsmen", "🧔", "One more woodcutter.", (s) => ({ ...s, soldiers: s.soldiers && { ...s.soldiers, count: s.soldiers.count + 1 } })),
    ]),
  ],
  totem: [
    path("War totem", "🗿", "The towers round it hit harder still.", (s) => ({ ...s, boost: (s.boost ?? 0) + 0.3 }), [
      mod("Great totem", "⬛", "Its boost reaches two cells round it.", (s) => ({ ...s, boostReach: 2 })),
      mod("Fury", "😤", "The towers round it shoot a fifth quicker.", (s) => ({ ...s, haste: (s.haste ?? 0) + 0.2 })),
      mod("Spirit", "👻", "A bigger boost.", (s) => ({ ...s, boost: (s.boost ?? 0) + 0.2 })),
    ]),
    path("Thunder totem", "⚡", "Keeps its boost, and calls down lightning that jumps to two more.", (s) => addChain({ ...s, damage: 12 * (s.grow ?? 1), every: 1.1, range: 2.6 }, 2), [
      mod("Storm call", "🌩️", "Jumps to two more again.", (s) => addChain(s, 2)),
      mod("Spirit link", "🔗", "A bigger boost.", (s) => ({ ...s, boost: (s.boost ?? 0) + 0.2 })),
      mod("Charged", "🔋", "Hits harder.", (s) => ({ ...s, damage: s.damage * 1.6 })),
    ]),
  ],
  goldmine: [
    path("Bank", "🏦", "Pays 15 gold every wave cleared, and a bigger bounty.", (s) => ({ ...s, goldPerWave: 15, bounty: (s.bounty ?? 0) + 0.25 }), [
      mod("Interest", "📈", "15 more gold every wave.", (s) => ({ ...s, goldPerWave: (s.goldPerWave ?? 0) + 15 })),
      mod("Vault", "🔐", "A bounty half as big again.", (s) => ({ ...s, bounty: (s.bounty ?? 0) + 0.5 })),
      mod("Investors", "🤝", "25 more gold every wave.", (s) => ({ ...s, goldPerWave: (s.goldPerWave ?? 0) + 25 })),
    ]),
    path("Golden gun", "🔫", "Gold coins fired five times as hard, a little further.", (s) => ({ ...s, damage: s.damage * 5, range: s.range + 0.6 }), [
      mod("Midas touch", "✨", "Finishes off any monster (not a boss) under a twelfth of its health.", (s) => ({ ...s, execute: 0.08 })),
      mod("Jackpot", "🎰", "One coin in seven hits four times as hard.", (s) => addCrit(s, 0.15, 4)),
      mod("Gold rush", "💰", "A bounty half as big again.", (s) => ({ ...s, bounty: (s.bounty ?? 0) + 0.5 })),
    ]),
  ],
};

/** Why this tower can't be raised (or turned, at level 3) now: null if it can. */
export function whyNotUpgrade(d: Pick<Defense, "gold">, t: Pick<Tower, "kind" | "level" | "path">, pick?: 0 | 1): string | null {
  if (t.level >= MAX_TOWER_LEVEL) return "At the top level";
  if (t.level + 1 === PATH_LEVEL && pick === undefined) return "Pick one of its two kinds";
  const cost = upgradeCost(t.kind, t.level + 1);
  return d.gold < cost ? `Needs ${cost} gold` : null;
}

/** Why this ability can't be learnt now: null if it can. */
export function whyNotPerk(d: Pick<Defense, "gold">, t: Pick<Tower, "kind" | "level" | "path" | "perks">, i: number): string | null {
  if (t.path === null || t.level < PATH_LEVEL) return `Turn it into one of its kinds first (level ${PATH_LEVEL})`;
  if (t.perks.includes(i)) return "Learnt";
  const cost = perkCost(t.kind, i);
  return d.gold < cost ? `Needs ${cost} gold` : null;
}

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
  /** Which of its two kinds it turned into at level 4 (null: not yet). */
  path: 0 | 1 | null;
  /** The abilities it has learnt (0–2, of its kind's three). */
  perks: number[];
}

/** A tower's numbers at its level (more damage and reach, quicker, stronger effects), then its kind's and its abilities'. */
export function towerStats(t: Pick<Tower, "kind" | "level"> & { path?: 0 | 1 | null; perks?: number[] }): TowerDef {
  let s = levelStats(t);
  if (t.path === 0 || t.path === 1) {
    const p = TOWER_PATHS[t.kind][t.path];
    s = p.apply(s);
    for (const i of [...(t.perks ?? [])].sort()) if (p.perks[i]) s = p.perks[i].apply(s);
  }
  return s;
}

/** A tower's numbers at its level alone. Past level 3 each level adds a little less damage. */
function levelStats(t: Pick<Tower, "kind" | "level">): TowerDef {
  const d = TOWERS[t.kind];
  const up = t.level - 1;
  const grow = 1 + 0.5 * Math.min(2, up) + 0.4 * Math.max(0, up - 2);
  return {
    ...d,
    grow,
    damage: d.damage * grow,
    range: d.range + 0.3 * up,
    every: d.every * 0.9 ** up,
    slow: d.slow && { amount: Math.min(0.75, d.slow.amount + 0.1 * up), seconds: d.slow.seconds },
    stun: d.stun && { chance: Math.min(0.6, d.stun.chance + 0.1 * up), seconds: d.stun.seconds },
    burn: d.burn && { perSecond: d.burn.perSecond * (1 + 0.5 * up), seconds: d.burn.seconds },
    splash: d.splash && d.splash + 0.2 * up,
    pierce: d.pierce,
    push: d.push && d.push + 0.5 * up,
    soldiers: d.soldiers && { ...d.soldiers, hp: d.soldiers.hp * 1.4 ** up, perSecond: d.soldiers.perSecond * 1.4 ** up },
    beam: d.beam && d.beam + 0.1 * up,
    chain: d.chain && { ...d.chain, hops: d.chain.hops + up },
    aura: d.aura && Math.min(0.7, d.aura + 0.1 * up),
    boost: d.boost && d.boost + 0.15 * up,
    bounty: d.bounty && d.bounty + 0.25 * up,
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
  /** Armour taken off it, till when. */
  shredUntil: number;
  shred: number;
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
  kind: "shot" | "boom" | "zap" | "frost" | "fire" | "gust" | "bolt" | "heal" | "beam" | "chain" | "vortex" | "poison";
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
  if (!ROUND_TOWERS[d.map.round].includes(kind)) return `The ${TOWERS[kind].name.toLowerCase()} tower isn't built in round ${d.map.round}.`;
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
  const tower: Tower = { id: d.nextId++, kind, x, y, level: 1, wait: 0, spent: TOWERS[kind].cost, path: null, perks: [] };
  d.gold -= TOWERS[kind].cost;
  d.towers.push(tower);
  const soldiers = TOWERS[kind].soldiers;
  if (soldiers) for (let i = 0; i < soldiers.count; i++) d.soldiers.push({ id: d.nextId++, tower: tower.id, x: x + 0.5, y: y + 0.5, hp: soldiers.hp, downUntil: 0, fighting: null });
  reroute(d);
  return true;
}

/** Raise a tower a level; at level 3, `pick` says which of its two kinds it turns into. */
export function upgrade(d: Defense, id: number, pick?: 0 | 1): boolean {
  const t = d.towers.find((x) => x.id === id);
  if (!t || whyNotUpgrade(d, t, pick)) return false;
  const cost = upgradeCost(t.kind, t.level + 1);
  d.gold -= cost;
  t.spent += cost;
  t.level += 1;
  if (t.level === PATH_LEVEL) t.path = pick ?? 0;
  refitSoldiers(d, t);
  return true;
}

/** Learn one of a tower's kind's three abilities. */
export function learnPerk(d: Defense, id: number, i: number): boolean {
  const t = d.towers.find((x) => x.id === id);
  if (!t || whyNotPerk(d, t, i)) return false;
  const cost = perkCost(t.kind, i);
  d.gold -= cost;
  t.spent += cost;
  t.perks.push(i);
  refitSoldiers(d, t);
  return true;
}

/** A barracks or lodge raised: its soldiers mended, and as many as it now has. */
function refitSoldiers(d: Defense, t: Tower) {
  const s = towerStats(t).soldiers;
  if (!s) return;
  for (const soldier of d.soldiers) if (soldier.tower === t.id && soldier.downUntil <= d.t) soldier.hp = s.hp;
  const have = d.soldiers.filter((x) => x.tower === t.id).length;
  for (let i = have; i < s.count; i++) d.soldiers.push({ id: d.nextId++, tower: t.id, x: t.x + 0.5, y: t.y + 0.5, hp: s.hp, downUntil: 0, fighting: null });
  if (have < s.count) placeSoldiers(d);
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
  if (wave % 5 === 0 || wave === map.waves) out.push("boss");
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
    shredUntil: 0,
    shred: 0,
    heldBy: null,
  });
}

/** How far along the way a monster is (for "first" targeting): more is further. */
const progress = (m: Monster) => m.leg * 1000 - m.path.length;

function hurt(d: Defense, m: Monster, amount: number, pierce = false) {
  const armor = Math.max(0, MONSTERS[m.kind].armor - (m.shredUntil > d.t ? m.shred : 0));
  const dealt = pierce ? amount : Math.max(1, amount - armor);
  m.hp -= dealt;
}

/** A soldier's post: the nearest cell of the way, within reach of its barracks. */
function placeSoldiers(d: Defense) {
  for (const t of d.towers) {
    if (!TOWERS[t.kind].soldiers) continue;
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

  // Vortexes slow everything within reach, all the time.
  for (const t of d.towers) {
    const st = towerStats(t);
    if (!st.aura) continue;
    for (const m of d.monsters)
      if (m.hp > 0 && Math.hypot(m.x - t.x - 0.5, m.y - t.y - 0.5) <= st.range) {
        m.slowUntil = Math.max(m.slowUntil, now + 0.2);
        m.slowAmount = Math.max(m.slowUntil > now ? m.slowAmount : 0, st.aura);
        if (st.auraDamage) hurt(d, m, st.auraDamage * boostAt(d, t) * dt, true);
        if (st.shred) {
          m.shred = Math.max(m.shredUntil > now ? m.shred : 0, st.shred);
          m.shredUntil = now + 0.3;
        }
      }
    if (Math.floor(now * 1.5) !== Math.floor((now - dt) * 1.5)) d.effects.push({ kind: "vortex", from: { x: t.x + 0.5, y: t.y + 0.5 }, to: { x: t.x + 0.5, y: t.y + 0.5 }, until: now + 0.4, radius: st.range });
  }

  // Towers shoot at the monster furthest along within reach (a tower that shoots several, at the furthest few).
  for (const t of d.towers) {
    const st = towerStats(t);
    if (!st.damage || st.every >= 99 || st.aura) continue;
    t.wait -= dt;
    if (t.wait > 0) continue;
    const cx = t.x + 0.5;
    const cy = t.y + 0.5;
    const groundOnly = st.splash && !st.antiAir;
    const inReach = d.monsters.filter((m) => m.hp > 0 && Math.hypot(m.x - cx, m.y - cy) <= st.range && !(groundOnly && flies(m)));
    if (!inReach.length) continue;
    inReach.sort((a, b) => progress(b) - progress(a));
    t.wait = st.every / hasteAt(d, t);
    const from = { x: cx, y: cy };
    // Totems next to it: harder.
    const base = st.damage * boostAt(d, t);
    const crit = st.crit && d.random() < st.crit.chance ? st.crit.mult : 1;
    const strike = (m: Monster, amount: number, pierce = false) => {
      let a = amount * crit;
      if (st.vsFlyers && flies(m)) a *= st.vsFlyers;
      if (st.vsBig && (m.kind === "boss" || m.kind === "ironclad")) a *= st.vsBig;
      hurt(d, m, a, pierce);
      hit.add(m);
    };
    const hit = new Set<Monster>();
    for (const target of inReach.slice(0, Math.max(1, st.targets ?? 1))) {
      const to = { x: target.x, y: target.y };
      if (st.beam) {
        // Everything within the beam, from the tower out to its reach through the target.
        const len = Math.hypot(target.x - cx, target.y - cy) || 1;
        const ux = (target.x - cx) / len;
        const uy = (target.y - cy) / len;
        for (const m of d.monsters) {
          const along = (m.x - cx) * ux + (m.y - cy) * uy;
          const off = Math.abs((m.x - cx) * uy - (m.y - cy) * ux);
          if (m.hp > 0 && along >= 0 && along <= st.range && off <= st.beam + MONSTERS[m.kind].size) strike(m, base, st.pierce);
        }
        d.effects.push({ kind: "beam", from, to: { x: cx + ux * st.range, y: cy + uy * st.range }, until: now + 0.2, radius: st.beam });
      } else if (st.chain) {
        // Lightning: the target, then on to the nearest not yet struck, again and again.
        let at = target;
        let amount = base;
        const struck = new Set<Monster>([target]);
        strike(target, amount, st.pierce);
        d.effects.push({ kind: "chain", from, to, until: now + 0.2 });
        for (let i = 0; i < st.chain.hops; i++) {
          amount *= st.chain.falloff;
          let next: Monster | null = null;
          let nd = st.chain.reach;
          for (const m of d.monsters) {
            const r = Math.hypot(m.x - at.x, m.y - at.y);
            if (m.hp > 0 && !struck.has(m) && r <= nd) {
              nd = r;
              next = m;
            }
          }
          if (!next) break;
          struck.add(next);
          strike(next, amount, st.pierce);
          d.effects.push({ kind: "chain", from: { x: at.x, y: at.y }, to: { x: next.x, y: next.y }, until: now + 0.2 });
          at = next;
        }
      } else if (st.splash) {
        for (const m of d.monsters) {
          const r = Math.hypot(m.x - target.x, m.y - target.y);
          if (m.hp > 0 && r <= st.splash && (st.antiAir || !flies(m))) strike(m, m === target ? base : base * 0.6, st.pierce);
        }
        d.effects.push({ kind: "boom", from, to, until: now + 0.25, radius: st.splash });
      } else {
        strike(target, base, st.pierce || Boolean(st.burn && st.slow));
        const kind = st.pierce ? "bolt" : st.burn && st.slow ? "poison" : st.slow ? "frost" : st.stun ? "zap" : st.burn ? "fire" : st.push ? "gust" : "shot";
        d.effects.push({ kind, from, to, until: now + 0.15 });
      }
    }
    // What it does besides, to everything it hit.
    for (const m of hit) {
      if (m.hp <= 0) continue;
      if (st.execute && m.kind !== "boss" && m.hp < m.maxHp * st.execute) m.hp = 0;
      if (st.slow) {
        m.slowAmount = Math.max(m.slowUntil > now ? m.slowAmount : 0, st.slow.amount);
        m.slowUntil = Math.max(m.slowUntil, now + st.slow.seconds);
      }
      if (st.stun && d.random() < st.stun.chance) m.stunUntil = now + st.stun.seconds * (m.kind === "boss" ? 0.5 : 1);
      if (st.burn) {
        m.burnPerSecond = Math.max(m.burnUntil > now ? m.burnPerSecond : 0, st.burn.perSecond);
        m.burnUntil = now + st.burn.seconds;
      }
      if (st.shred) {
        m.shred = Math.max(m.shredUntil > now ? m.shred : 0, st.shred);
        m.shredUntil = now + 3;
      }
      if (st.push && m.heldBy === null && !flies(m) && m.hp > 0) pushBack(d, m, m.kind === "boss" ? st.push / 2 : st.push);
    }
  }

  // The defeated drop gold; those at the gate cost lives.
  for (const m of d.monsters) {
    if (m.hp <= 0) {
      d.gold += Math.round(MONSTERS[m.kind].gold * (1 + (d.map.tough - 1) * 0.35) * (1 + bountyAt(d, m)));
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
    // A wave cleared: a bonus (and what the banks pay), and the end after the last.
    d.gold += 5 + d.wave;
    for (const t of d.towers) d.gold += towerStats(t).goldPerWave ?? 0;
    if (d.wave >= d.map.waves) d.over = "won";
  }
  return d;
}

/** The totems whose boost reaches this tower. */
function totemsAt(d: Defense, t: Tower): TowerDef[] {
  const out: TowerDef[] = [];
  for (const o of d.towers) {
    if (o === t || !TOWERS[o.kind].boost) continue;
    const st = towerStats(o);
    const r = st.boostReach ?? 1;
    if (Math.abs(o.x - t.x) <= r && Math.abs(o.y - t.y) <= r) out.push(st);
  }
  return out;
}

/** How much harder a tower hits for the totems round it. */
function boostAt(d: Defense, t: Tower): number {
  return 1 + totemsAt(d, t).reduce((n, st) => n + (st.boost ?? 0), 0);
}

/** How much quicker a tower shoots for the totems round it. */
function hasteAt(d: Defense, t: Tower): number {
  return 1 + totemsAt(d, t).reduce((n, st) => n + (st.haste ?? 0), 0);
}

/** How much more gold a monster beaten here drops (the best gold mine within reach). */
function bountyAt(d: Defense, m: Pick<Monster, "x" | "y">): number {
  let best = 0;
  for (const t of d.towers) {
    const st = towerStats(t);
    if (st.bounty && Math.hypot(m.x - t.x - 0.5, m.y - t.y - 0.5) <= st.range) best = Math.max(best, st.bounty);
  }
  return best;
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

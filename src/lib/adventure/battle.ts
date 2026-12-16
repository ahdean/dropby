/**
 * Flock & Fangs: Battle. Two sides and two bases, in the spirit of lane
 * battle games (but all our own): the Flock, whose heroes are sheep, and
 * the Fangs, whose heroes are wolves, bears and dragons. Each base has a
 * core (the Flock's Great Barn, the Fangs' Great Den), a pen for each lane
 * that sends out a wave of fighters every half minute (rams and slingers
 * with a bull now and then; cubs and crows with a boar), and towers down
 * each lane. The waves fight their way along the lanes; heroes fight with
 * them. Knock down the other side's core to win.
 *
 * Hunters are strong from the start and grow stronger as they gain
 * experience (levels up to 12), with two moves each. Sheep start weak and
 * buy their strength at their base: things to hold that attack on their own
 * (a sling, a bell, a box of bees, a lightning rod, a coat of thorns),
 * thicker wool, quicker hooves, and building know-how. A sheep builds where
 * it stands, as in the chase game: fences and walls that block the Fangs
 * (the Flock walks through its own), and towers that shoot.
 *
 * Up to five heroes a side. Everyone nobody plays is played by the
 * computer. Pure rules: the screen is components/adventure/BattleGame.tsx.
 */

import { GROUND, type Dir, type Terrain } from "./flock";

// --- Sides, heroes and fighters ------------------------------------------------------------------

export type Team = 0 | 1;
export const FLOCK = 0 as const;
export const FANGS = 1 as const;
export const SIDE_NAME: Record<Team, string> = { 0: "the Flock", 1: "the Fangs" };
export const SIDE_EMOJI: Record<Team, string> = { 0: "🐑", 1: "🐺" };

export type HeroKind = "sheep" | "wolf" | "bear" | "dragon";
export const HERO_KINDS: HeroKind[] = ["sheep", "wolf", "bear", "dragon"];
export const HUNTER_HEROES: HeroKind[] = ["wolf", "bear", "dragon"];
export const teamOf = (k: HeroKind): Team => (k === "sheep" ? FLOCK : FANGS);
/** The most heroes on a side. */
export const SIDE_MAX = 5;

export type MinionKind = "ram" | "slinger" | "bull" | "cub" | "crow" | "boar";
export type UnitKind = HeroKind | MinionKind;

/** What a strike looks like on screen. */
export type ShotKind = "bump" | "bite" | "claw" | "fire" | "pebble" | "peck" | "horn" | "tusk" | "bolt" | "bee" | "zap" | "ring" | "breath" | "howl" | "roar" | "heal" | "soar";
export const SHOT_KINDS: ShotKind[] = ["bump", "bite", "claw", "fire", "pebble", "peck", "horn", "tusk", "bolt", "bee", "zap", "ring", "breath", "howl", "roar", "heal", "soar"];

export interface UnitDef {
  name: string;
  emoji: string;
  hp: number;
  dmg: number;
  /** Reach in tiles, edge to edge: 0.5 is right beside. */
  range: number;
  /** Seconds between strikes. */
  cd: number;
  /** Seconds a step takes. */
  step: number;
  size: 1 | 2;
  /** Gold (and experience) for the other side's heroes nearby when it falls. */
  bounty: number;
  /** The share of each hit it shrugs off. */
  armor: number;
  /** Damage to buildings, times. */
  vsBuild: number;
  shot: ShotKind;
  flies?: boolean;
  /** Its strikes also hit everything this close to what it strikes. */
  splash?: number;
  blurb: string;
}

export const UNITS: Record<UnitKind, UnitDef> = {
  sheep: { name: "Sheep", emoji: "🐑", hp: 420, dmg: 14, range: 0.5, cd: 1, step: 0.16, size: 1, bounty: 0, armor: 0, vsBuild: 1, shot: "bump", blurb: "Weak at first, but quick, and fits through a gap one tile wide. Buys things to hold that attack on their own, and builds fences, walls and towers." },
  wolf: { name: "Wolf", emoji: "🐺", hp: 680, dmg: 36, range: 0.5, cd: 0.85, step: 0.17, size: 2, bounty: 0, armor: 0.05, vsBuild: 1, shot: "bite", blurb: "Quick and fierce: sprints (Space) and, from level 4, howls (E) to make everyone near it bite harder." },
  bear: { name: "Bear", emoji: "🐻", hp: 950, dmg: 46, range: 0.5, cd: 1.1, step: 0.23, size: 2, bounty: 0, armor: 0.15, vsBuild: 2.5, shot: "claw", blurb: "Slow and tough, and tears through buildings. Mauls (Space: the next swipe stuns) and, from level 4, roars (E) to stun everything round it." },
  dragon: { name: "Dragon", emoji: "🐉", hp: 740, dmg: 32, range: 2, cd: 1, step: 0.19, size: 2, bounty: 0, armor: 0.05, vsBuild: 1.5, shot: "fire", flies: true, splash: 1, blurb: "Flies over rocks, water, lava and open sky, and its fire reaches two tiles. Breathes a cone of flame (Space) and, from level 4, soars (E) six tiles over anything." },
  ram: { name: "Ram", emoji: "🐏", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.3, size: 1, bounty: 18, armor: 0, vsBuild: 1, shot: "horn", blurb: "The Flock's fighters: they butt whatever's in front of them." },
  slinger: { name: "Slinger", emoji: "🐑", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.3, size: 1, bounty: 22, armor: 0, vsBuild: 1, shot: "pebble", blurb: "Lambs with slings, four tiles' reach." },
  bull: { name: "Bull", emoji: "🐂", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.36, size: 1, bounty: 45, armor: 0.2, vsBuild: 3, shot: "horn", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
  cub: { name: "Cub", emoji: "🐺", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.3, size: 1, bounty: 18, armor: 0, vsBuild: 1, shot: "bite", blurb: "The Fangs' fighters: wolf cubs that bite whatever's in front of them." },
  crow: { name: "Crow", emoji: "🐦‍⬛", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.3, size: 1, bounty: 22, armor: 0, vsBuild: 1, shot: "peck", blurb: "Crows that drop stones from four tiles off." },
  boar: { name: "Boar", emoji: "🐗", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.36, size: 1, bounty: 45, armor: 0.2, vsBuild: 3, shot: "tusk", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
};

/** Each side's wave: three fighters up front and two that shoot from behind, and every third wave a big one. */
export const WAVE: Record<Team, { melee: MinionKind; ranged: MinionKind; siege: MinionKind }> = {
  0: { melee: "ram", ranged: "slinger", siege: "bull" },
  1: { melee: "cub", ranged: "crow", siege: "boar" },
};

// --- Timing and money ----------------------------------------------------------------------------

/** The first wave, then one every this many seconds. */
export const WAVE_FIRST = 6;
export const WAVE_EVERY = 30;
/** Waves grow this much stronger each time (up to WAVE_MOST times as strong). */
export const WAVE_GROWTH = 0.06;
export const WAVE_MOST = 3;
/** A lane's waves are this much stronger once the other side's pen there has fallen. */
export const MEGA = 1.5;
/** Gold to start with, and every hero's own gold a second: sheep live by what they buy, so they get more. */
export const START_GOLD: Record<Team, number> = { 0: 260, 1: 200 };
export const GOLD_RATE: Record<Team, number> = { 0: 1.35, 1: 1.3 };
/** The share of a fallen enemy's gold each side's heroes get (hunters grow by experience instead). */
export const BOUNTY_SHARE: Record<Team, number> = { 0: 1.1, 1: 0.85 };
/** Heroes this near a fallen enemy share its gold and experience (a little more in all the more there are). */
export const SHARE_R = 10;
export const KILL_GOLD = 120;
export const ASSIST_GOLD = 60;
export const TOWER_GOLD = 130;
export const PEN_GOLD = 160;
/** Within this of your own fountain, you can shop. */
export const SHOP_R = 9;
/** The fountain heals friends and burns enemies this near it. */
export const FOUNTAIN_R = 4;
export const RECALL_TIME = 3;
export const HUNTER_MAX_LEVEL = 12;
/** Experience from one level to the next. */
export const xpToNext = (level: number) => 120 + 60 * level;
/** Seconds to come back after falling: longer as the game goes on. */
export const respawnTime = (t: number) => Math.round(5 + Math.min(23, (t / 60) * 1.6));
/** A sheep can hold this many things that attack. */
export const HELD_MAX = 3;
/** Most towers, and most fences, walls and patches, one sheep can have up at once. */
export const TOWER_MAX = 8;
export const WALL_MAX = 24;
export const BUILD_WAIT = 0.35;
/** The longest gap between two taps that clear one of your buildings. */
export const TAP_GAP = 0.45;
/** Sheep can't build this near the other side's towers, pens and core. */
export const BUILD_CLEAR = 7;
/** How far fighters notice an enemy. */
const AGGRO = 5;

// --- The shop ------------------------------------------------------------------------------------

export type ItemId = "sling" | "bell" | "bees" | "rod" | "coat" | "wool" | "hooves" | "luck" | "masonry" | "apiary" | "tesla" | "sharp" | "fangs" | "hide" | "paws" | "moon";

export interface ItemDef {
  name: string;
  emoji: string;
  team: Team;
  /** held: a sheep holds it and it attacks on its own (three at most); self: makes the hero stronger; build: building know-how; trophy: the Fangs' charms. */
  group: "held" | "self" | "build" | "trophy";
  /** What each level costs. */
  costs: number[];
  /** What each level gives. */
  levels: string[];
}

export const SLING = { dmg: [22, 36, 55], range: [4, 4.5, 5], cd: 1, targets: [1, 1, 2] };
export const BELL = { dmg: [18, 32, 52], radius: [2.2, 2.6, 3], cd: 1.8, slow: [0, 0, 1] };
export const BEES = { bees: [1, 2, 3], dmg: [24, 26, 30], range: 6, cd: 1.6 };
export const ROD = { dmg: [40, 60, 85], chain: [1, 2, 3], range: 5, cd: 2.5, stun: [0, 0, 0.3] };
export const COAT = { hp: [120, 220, 350], reflect: [0.2, 0.3, 0.4] };
/** Held things hit buildings this much less hard. */
const HELD_VS_BUILD = 0.6;

export const ITEMS: Record<ItemId, ItemDef> = {
  sling: { name: "Sling", emoji: "🪃", team: 0, group: "held", costs: [150, 250, 550], levels: ["Slings a stone at the nearest enemy every second: 22 damage, 4 tiles.", "36 damage, 4½ tiles.", "55 damage, 5 tiles, two stones at once."] },
  bell: { name: "Bell", emoji: "🔔", team: 0, group: "held", costs: [200, 300, 600], levels: ["Rings every 1.8 s: 18 damage to every enemy within 2 tiles.", "32 damage, 2½ tiles.", "52 damage, 3 tiles, and slows them."] },
  bees: { name: "Bee box", emoji: "🐝", team: 0, group: "held", costs: [250, 300, 600], levels: ["A bee every 1.6 s finds an enemy within 6 tiles: 24 damage.", "Two bees at a time.", "Three bees, 30 damage each."] },
  rod: { name: "Lightning rod", emoji: "⚡", team: 0, group: "held", costs: [300, 400, 650], levels: ["Every 2.5 s, a bolt at the nearest enemy within 5 tiles that jumps to one more: 40 damage.", "60 damage, jumps to two more.", "85 damage, jumps to three more and stuns them."] },
  coat: { name: "Thorn coat", emoji: "🌵", team: 0, group: "held", costs: [200, 300, 500], levels: ["+120 health, and whatever bites you takes a fifth of it back.", "+220 health; 30% back.", "+350 health; 40% back."] },
  wool: { name: "Thick wool", emoji: "🧶", team: 0, group: "self", costs: [175, 225, 275, 325, 375], levels: ["+180 health.", "+180 health.", "+180 health.", "+180 health.", "+180 health."] },
  hooves: { name: "Swift hooves", emoji: "👟", team: 0, group: "self", costs: [175, 275], levels: ["10% quicker.", "Another 10% quicker."] },
  luck: { name: "Four-leaf clover", emoji: "🍀", team: 0, group: "self", costs: [200, 250, 300], levels: ["Heal 2 a second and earn ½ a gold more a second.", "Another 2 and ½.", "Another 2 and ½."] },
  masonry: { name: "Masonry", emoji: "🧱", team: 0, group: "build", costs: [220], levels: ["Build 🪨 stone walls, and all your buildings get 30% more health."] },
  apiary: { name: "Apiary", emoji: "🍯", team: 0, group: "build", costs: [250], levels: ["Build 🐝 hive towers: they send out bees."] },
  tesla: { name: "Tesla coil", emoji: "🔌", team: 0, group: "build", costs: [380], levels: ["Build ⚡ zap towers: bolts that jump and stun."] },
  sharp: { name: "Sharp stones", emoji: "🔨", team: 0, group: "build", costs: [180, 300, 450], levels: ["Your towers hit 25% harder.", "50% harder.", "75% harder."] },
  fangs: { name: "Sharp fangs", emoji: "🦷", team: 1, group: "trophy", costs: [200, 350, 500], levels: ["Bite 15% harder.", "30% harder.", "45% harder."] },
  hide: { name: "Thick hide", emoji: "🛡️", team: 1, group: "trophy", costs: [200, 350, 500], levels: ["15% more health; shrug off 4% more.", "30% and 8%.", "45% and 12%."] },
  paws: { name: "Swift paws", emoji: "🐾", team: 1, group: "trophy", costs: [250, 400], levels: ["8% quicker.", "16% quicker."] },
  moon: { name: "Moon charm", emoji: "🌕", team: 1, group: "trophy", costs: [300, 500], levels: ["Heal by 12% of the damage you do.", "24%."] },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const HELD_IDS = ITEM_IDS.filter((i) => ITEMS[i].group === "held");

// --- Buildings -----------------------------------------------------------------------------------

export type BuildId = "hay" | "stone" | "bramble" | "slingtower" | "beehive" | "zapper" | "clover";
export type StructKind = "core" | "pen" | "tower";
export type BuildingKind = StructKind | BuildId;

export interface BuildDef {
  name: string;
  emoji: string;
  cost: number;
  hp: number;
  /** Needs this bought first. */
  needs?: ItemId;
  tower?: { dmg: number; range: number; cd: number; shot: ShotKind; bees?: number; chain?: number; stun?: number };
  /** Gold a second it earns whoever built it. */
  earns?: number;
  /** Stings (and slows) whatever bites it. */
  thorns?: number;
  blurb: string;
}

export const BUILDS: Record<BuildId, BuildDef> = {
  hay: { name: "Hay fence", emoji: "🌾", cost: 10, hp: 260, blurb: "Blocks the Fangs; the Flock walks through it." },
  stone: { name: "Stone wall", emoji: "🪨", cost: 30, hp: 900, needs: "masonry", blurb: "A wall that takes a lot of breaking." },
  bramble: { name: "Bramble", emoji: "🌵", cost: 25, hp: 320, thorns: 15, blurb: "Stings and slows whatever bites it." },
  slingtower: { name: "Sling tower", emoji: "🏹", cost: 80, hp: 520, tower: { dmg: 30, range: 5.5, cd: 1, shot: "pebble" }, blurb: "Slings a stone a second at an enemy within 5½ tiles." },
  beehive: { name: "Hive tower", emoji: "🐝", cost: 130, hp: 560, needs: "apiary", tower: { dmg: 24, range: 6, cd: 1.5, shot: "bee", bees: 2 }, blurb: "Sends two bees at a time after enemies within 6 tiles." },
  zapper: { name: "Zap tower", emoji: "⚡", cost: 180, hp: 620, needs: "tesla", tower: { dmg: 70, range: 4.5, cd: 2, shot: "zap", chain: 2, stun: 0.6 }, blurb: "A bolt that jumps to two more enemies and stuns them." },
  clover: { name: "Clover patch", emoji: "🌱", cost: 40, hp: 160, earns: 0.7, blurb: "Earns you 0.7 gold a second while it stands." },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];

/** The bases' own buildings: health (a tower's by tier: outer, inner, at the core), and a tower's sling. */
export const STRUCT = {
  core: { hp: 3500, size: 4 },
  pen: { hp: 1600, size: 3 },
  tower: { hp: [1300, 1600, 2000], size: 2, dmg: 70, range: 6, cd: 1 },
};
export const STRUCT_NAME: Record<Team, Record<StructKind, [string, string]>> = {
  0: { core: ["Great Barn", "🏠"], pen: ["Sheep fold", "🐏"], tower: ["Watchtower", "🗼"] },
  1: { core: ["Great Den", "💀"], pen: ["Burrow", "🕳️"], tower: ["Howling rock", "🗿"] },
};
/** Tiers: which order a lane's buildings fall in. */
export const TIER = { outer: 0, inner: 1, pen: 2, base: 3, core: 4 } as const;

// --- Maps ----------------------------------------------------------------------------------------

export type BattleMapId = "valley" | "bridges" | "pass" | "rift" | "sky";

export interface BattleMapDef {
  name: string;
  emoji: string;
  /** The look (the chase game's ground, rocks and trees). */
  terrain: Terrain;
  w: number;
  h: number;
  blurb: string;
  /** Each lane, as a line of points from the Flock's core to the Fangs'. */
  lanes: [number, number][][];
  laneNames: string[];
  laneWide: number;
  /** What's between the lanes. */
  wild: "woods" | "lava" | "snowfield" | "sky";
  /** A river across the map: fords three wide anyone can cross, planks one wide only sheep (and the fighters) can. */
  river?: { path: [number, number][]; wide: number; fords: number[]; planks: number[]; lava?: boolean };
}

const CORNER_LANES = (a: number, b: number, m: number): [number, number][][] => [
  [
    [a, b],
    [a, a + 5],
    [a + 5, a],
    [b, a],
  ],
  [
    [a, b],
    [b, a],
  ],
  [
    [a, b],
    [b - 5, b],
    [b, b - 5],
    [b, a],
  ],
].map((lane) => lane.map(([x, y]) => [Math.min(m, x), Math.min(m, y)] as [number, number]));

export const BATTLE_MAPS: Record<BattleMapId, BattleMapDef> = {
  valley: {
    name: "Green Valley",
    emoji: "🌳",
    terrain: "plains",
    w: 76,
    h: 76,
    blurb: "The classic: three lanes, oak woods between them, and a river across the middle with fords (and plank bridges only sheep fit over).",
    lanes: CORNER_LANES(10, 66, 76),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 5,
    wild: "woods",
    river: { path: [[13, 13], [63, 63]], wide: 3, fords: [0.25, 0.75], planks: [0.38, 0.62] },
  },
  bridges: {
    name: "Twin Bridges",
    emoji: "🏞️",
    terrain: "forest",
    w: 88,
    h: 48,
    blurb: "Two lanes through pine woods, and a river down the middle: bridges on the lanes, a ford in the middle, planks only sheep fit over.",
    lanes: [
      [
        [7, 24],
        [13, 8],
        [75, 8],
        [81, 24],
      ],
      [
        [7, 24],
        [13, 40],
        [75, 40],
        [81, 24],
      ],
    ],
    laneNames: ["top", "bottom"],
    laneWide: 5,
    wild: "woods",
    river: { path: [[44, 1], [44, 47]], wide: 4, fords: [0.5], planks: [0.31, 0.69] },
  },
  pass: {
    name: "Frost Pass",
    emoji: "❄️",
    terrain: "snow",
    w: 96,
    h: 36,
    blurb: "One wide lane through a snowy pass: quick, close fights. Deep snow at the sides: light sheep wade through it, heavy hunters sink in (dragons fly over).",
    lanes: [
      [
        [8, 18],
        [88, 18],
      ],
    ],
    laneNames: ["the pass"],
    laneWide: 7,
    wild: "snowfield",
  },
  rift: {
    name: "Ember Rift",
    emoji: "🌋",
    terrain: "volcano",
    w: 76,
    h: 76,
    blurb: "Three lanes over black rock, with pools of lava between them and a river of lava across the middle (dragons fly over it).",
    lanes: CORNER_LANES(10, 66, 76),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 5,
    wild: "lava",
    river: { path: [[13, 13], [63, 63]], wide: 3, fords: [0.25, 0.75], planks: [0.38, 0.62], lava: true },
  },
  sky: {
    name: "Sky Fortress",
    emoji: "☁️",
    terrain: "clouds",
    w: 72,
    h: 72,
    blurb: "Three cloud lanes over open sky, and little cloud islands between them joined by bridges one tile wide: sheep can use them, dragons fly anywhere.",
    lanes: CORNER_LANES(9, 63, 72),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 5,
    wild: "sky",
  },
};
export const BATTLE_MAP_IDS = Object.keys(BATTLE_MAPS) as BattleMapId[];
/** The base round each core (a clearing). */
export const BASE_R = 11;

// --- The state of a game -------------------------------------------------------------------------

export interface Pt {
  x: number;
  y: number;
}

/** A lane as a line of points half a tile apart, each with its distance from the Flock's core. */
export interface LanePath {
  pts: Pt[];
  len: number[];
  total: number;
}

export interface HeroState {
  /** Who plays it: "me" on your own, a person's id online, null the computer. */
  pilot: string | null;
  name: string;
  gold: number;
  earned: number;
  items: Partial<Record<ItemId, number>>;
  /** When each held thing can strike again. */
  itemReady: Partial<Record<ItemId, number>>;
  xp: number;
  level: number;
  kills: number;
  deaths: number;
  assists: number;
  /** Enemy fighters that fell near it. */
  minions: number;
  /** Towers, pens and cores it knocked down. */
  structures: number;
  /** Fallen: when it comes back (0: it's up). */
  respawnAt: number;
  /** When its moves (Space, E) are ready. */
  aReady: number;
  bReady: number;
  sprintUntil: number;
  /** Roared: takes less damage till then. */
  guardUntil: number;
  /** Mauling: the next swipe (till then) stuns. */
  maulUntil: number;
  /** Scattering: takes half damage till then. */
  dodgeUntil: number;
  /** Soaring: can't be struck till then. */
  soarUntil: number;
  /** Going home: when it gets there (0: not). */
  recallAt: number;
  /** Who struck it last, and when (for assists and kills). */
  hitBy: Record<number, number>;
  /** When it last struck an enemy hero (towers go for heroes that do). */
  aggroAt: number;
  /** A target picked with I J K L (or by walking into a building), till when. */
  force: number;
  forceUntil: number;
  buildReady: number;
  built: number;
  /** The lane the computer plays it in. */
  lane: number;
  ai: HeroAI | null;
}

export interface BUnit {
  id: number;
  kind: UnitKind;
  team: Team;
  size: 1 | 2;
  x: number;
  y: number;
  /** Where it stepped from, and when (for drawing it on its way). */
  px: number;
  py: number;
  movedAt: number;
  /** When it can step again. */
  ready: number;
  /** The way it last faced (a step's way). */
  fx: number;
  fy: number;
  hp: number;
  maxHp: number;
  dmg: number;
  nextAttack: number;
  /** When it last struck (for drawing it). */
  struckAt: number;
  target: number;
  retargetAt: number;
  lane: number;
  stunUntil: number;
  slowUntil: number;
  /** Howled at: strikes harder till then. */
  buffUntil: number;
  /** A fallen hero, waiting to come back (fighters are taken away). */
  dead: boolean;
  hero: HeroState | null;
}

export interface BBuilding {
  id: number;
  kind: BuildingKind;
  team: Team;
  x: number;
  y: number;
  size: number;
  hp: number;
  maxHp: number;
  /** A base building's lane (-1: at the core). */
  lane: number;
  /** A base building's tier (TIER); a sheep's building: -1. */
  tier: number;
  /** The sheep (hero id) that built it; -1: a base building. */
  owner: number;
  spent: number;
  nextAttack: number;
  target: number;
  struckAt: number;
  /** Knocked down (base buildings stay as rubble; a sheep's are taken away). */
  dead: boolean;
}

/** A strike in flight (drawn for a moment). */
export interface Shot {
  kind: ShotKind;
  team: Team;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  at: number;
  /** A ring's (or a cone's) size. */
  r?: number;
}

/** What just happened: `tone` says whose good news it is; `to`, a message for one person only. */
export interface BattleEvent {
  t: number;
  text: string;
  tone: Team | "info";
  to?: string;
}

export interface Battle {
  map: BattleMapId;
  terrain: Terrain;
  w: number;
  h: number;
  t: number;
  length: number;
  over: boolean;
  /** Who won (null when it's over: a draw, or the host left). */
  winner: Team | null;
  ground: Uint8Array;
  /** 1: blocked on foot (water, lava, rocks, trees, open sky). */
  land: Uint8Array;
  /** The lane a tile is on (-2: a base; -1: neither). */
  laneOf: Int8Array;
  /** How far a tile is from the nearest lane's middle (capped). */
  laneDist: Float32Array;
  bAt: Int32Array;
  lanes: LanePath[];
  laneNames: string[];
  laneWide: number;
  cores: [Pt, Pt];
  fountains: [Pt, Pt];
  units: BUnit[];
  buildings: Map<number, BBuilding>;
  nextId: number;
  /** Goes up when a building goes up or comes down (the ways round change; online, when to send them again). */
  wallVersion: number;
  wave: number;
  nextWave: number;
  shots: Shot[];
  events: BattleEvent[];
  kills: [number, number];
  /** Each person's last tap at one of their own buildings (a second tap soon after clears it). */
  taps: Record<string, { dir: Dir; id: number; t: number }>;
  /** The fighters' ways down each lane: [team][lane], how far each tile is from the other side's core. */
  fields: Float64Array[][];
  fieldsVersion: number;
  fieldsAt: number;
  /** Rebuilt each step: who's where, in squares of 6 tiles. */
  grid: number[][];
  gridW: number;
  byId: Map<number, BUnit>;
}

export interface BattleOptions {
  map: BattleMapId;
  minutes: number;
  /** Every hero, and who plays it ("me" on your own; a person's id online; null the computer). */
  heroes: { kind: HeroKind; pilot: string | null; name?: string }[];
}

/** What a person presses (a guest's screen sends it to the host). One-off presses are used up. */
export interface BattleInput {
  /** The way held to walk: -1, 0 or 1 across and down. */
  move: [number, number] | null;
  /** Build (a sheep) or strike (a hunter) this way, once. */
  act: Dir | null;
  build: BuildId;
  /** A move: 1 Space, 2 E. Once. */
  ability: 0 | 1 | 2;
  /** Go home, once. */
  recall: boolean;
  /** Buy this, once. */
  buy: ItemId | null;
}

export const noInput = (build: BuildId = "slingtower"): BattleInput => ({ move: null, act: null, build, ability: 0, recall: false, buy: null });

interface HeroAI {
  input: BattleInput;
  thinkAt: number;
  goal: number;
  field: Float64Array | null;
  fieldGoal: number;
  fieldAt: number;
  plan: ItemId[];
  step: number;
  style: "sling" | "bell" | "builder" | "hunter";
  retreating: boolean;
}

// --- Little helpers ------------------------------------------------------------------------------

const DIR8: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
export const DIRV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DIRS: Dir[] = ["up", "left", "down", "right"];
const CELL = 6;

const idx = (b: Pick<Battle, "w">, x: number, y: number) => y * b.w + x;
const inside = (b: Pick<Battle, "w" | "h">, x: number, y: number) => x >= 0 && y >= 0 && x < b.w && y < b.h;
const blocksFoot = (g: number) => g === GROUND.water || g === GROUND.lava || g === GROUND.obstacle || g === GROUND.void;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const isUnit = (e: BUnit | BBuilding): e is BUnit => "hero" in e;
export const isHero = (u: BUnit): u is BUnit & { hero: HeroState } => u.hero !== null;
export const isSheepBuilt = (s: BBuilding) => s.owner >= 0;
const flies = (u: BUnit) => UNITS[u.kind].flies === true;

/** The middle of something (a unit or a building). */
export const centre = (e: { x: number; y: number; size: number }): Pt => ({ x: e.x + e.size / 2, y: e.y + e.size / 2 });

/** How far apart two things are, edge to edge (0: touching). */
export function gapOf(a: { x: number; y: number; size: number }, b: { x: number; y: number; size: number }): number {
  const dx = Math.max(0, Math.abs(a.x + a.size / 2 - (b.x + b.size / 2)) - (a.size + b.size) / 2);
  const dy = Math.max(0, Math.abs(a.y + a.size / 2 - (b.y + b.size / 2)) - (a.size + b.size) / 2);
  return Math.hypot(dx, dy);
}

/** A tiny heap for the ways round the map. */
class Heap {
  keys: number[] = [];
  vals: number[] = [];
  get size() {
    return this.keys.length;
  }
  push(k: number, v: number) {
    const { keys, vals } = this;
    keys.push(k);
    vals.push(v);
    let i = keys.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (vals[p] <= vals[i]) break;
      [keys[p], keys[i]] = [keys[i], keys[p]];
      [vals[p], vals[i]] = [vals[i], vals[p]];
      i = p;
    }
  }
  pop(): [number, number] {
    const { keys, vals } = this;
    const top: [number, number] = [keys[0], vals[0]];
    const lk = keys.pop()!;
    const lv = vals.pop()!;
    if (keys.length) {
      keys[0] = lk;
      vals[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < keys.length && vals[l] < vals[m]) m = l;
        if (r < keys.length && vals[r] < vals[m]) m = r;
        if (m === i) break;
        [keys[m], keys[i]] = [keys[i], keys[m]];
        [vals[m], vals[i]] = [vals[i], vals[m]];
        i = m;
      }
    }
    return top;
  }
}

function say(b: Battle, text: string, tone: BattleEvent["tone"], to?: string) {
  b.events.push({ t: b.t, text, tone, to });
  if (b.events.length > 8) b.events.shift();
}

/** Good news for a side? */
export const eventGoodFor = (e: Pick<BattleEvent, "tone">, team: Team) => e.tone === team;

// --- Making a map --------------------------------------------------------------------------------

function densify(points: [number, number][]): LanePath {
  const pts: Pt[] = [];
  const len: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(d / 0.5));
    for (let k = 0; k < n; k++) {
      pts.push({ x: ax + ((bx - ax) * k) / n, y: ay + ((by - ay) * k) / n });
      len.push(total + (d * k) / n);
    }
    total += d;
  }
  const [lx, ly] = points[points.length - 1];
  pts.push({ x: lx, y: ly });
  len.push(total);
  return { pts, len, total };
}

/** The point a distance along a lane from the Flock's core, and the way the lane runs there. */
export function laneAt(p: LanePath, d: number): { x: number; y: number; dx: number; dy: number } {
  const dd = clamp(d, 0, p.total);
  let i = 0;
  while (i < p.len.length - 2 && p.len[i + 1] < dd) i++;
  const a = p.pts[i];
  const c = p.pts[Math.min(p.pts.length - 1, i + 1)];
  const seg = p.len[i + 1] - p.len[i] || 1;
  const k = (dd - p.len[i]) / seg;
  const l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
  return { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, dx: (c.x - a.x) / l, dy: (c.y - a.y) / l };
}

/** Each tile's distance to the nearest point of a line (capped at `cap`), and which line. */
function stampDistance(w: number, h: number, paths: LanePath[], cap: number): { dist: Float32Array; which: Int8Array } {
  const dist = new Float32Array(w * h).fill(99);
  const which = new Int8Array(w * h).fill(-1);
  paths.forEach((p, li) => {
    for (const q of p.pts) {
      const x0 = Math.max(0, Math.floor(q.x - cap));
      const x1 = Math.min(w - 1, Math.ceil(q.x + cap));
      const y0 = Math.max(0, Math.floor(q.y - cap));
      const y1 = Math.min(h - 1, Math.ceil(q.y + cap));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y);
          const k = y * w + x;
          if (d < dist[k]) {
            dist[k] = d;
            which[k] = li;
          }
        }
    }
  });
  return { dist, which };
}

function fillDisc(b: Battle, cx: number, cy: number, r: number, fn: (k: number, x: number, y: number) => void) {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(b.h - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(b.w - 1, Math.ceil(cx + r)); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) fn(idx(b, x, y), x, y);
}

/** A rough blob: a disc with a ragged edge. */
function blob(b: Battle, cx: number, cy: number, r: number, random: () => number, fn: (k: number) => void) {
  const wob = Array.from({ length: 8 }, () => 0.75 + random() * 0.5);
  fillDisc(b, cx, cy, r * 1.3, (k, x, y) => {
    const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
    const s = (((a + Math.PI) / (Math.PI * 2)) * 8) % 8;
    const i = Math.floor(s);
    const f = s - i;
    const rr = r * (wob[i] * (1 - f) + wob[(i + 1) % 8] * f);
    if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rr) fn(k);
  });
}

/** A line of tiles from one point to another, each touching the last along an edge (so a sheep can walk it). */
function line4(b: Battle, x0: number, y0: number, x1: number, y1: number, fn: (k: number) => void) {
  let x = Math.floor(x0);
  let y = Math.floor(y0);
  const tx = Math.floor(x1);
  const ty = Math.floor(y1);
  const sx = Math.sign(tx - x);
  const sy = Math.sign(ty - y);
  const dx = Math.abs(x1 - x0) || 1e-9;
  const dy = Math.abs(y1 - y0) || 1e-9;
  if (inside(b, x, y)) fn(idx(b, x, y));
  for (let guard = 0; (x !== tx || y !== ty) && guard < 999; guard++) {
    // Step along whichever way the line is further behind.
    const along = Math.abs((x + 0.5 - x0) / dx) <= Math.abs((y + 0.5 - y0) / dy);
    if ((along && x !== tx) || y === ty) x += sx;
    else y += sy;
    if (inside(b, x, y)) fn(idx(b, x, y));
  }
}

/** A path between two points, `wide` tiles across, with a bend in the middle. */
function carvePath(b: Battle, ax: number, ay: number, bx: number, by: number, wide: number, random: () => number, fn: (k: number) => void) {
  const mx = (ax + bx) / 2 + (random() - 0.5) * 4;
  const my = (ay + by) / 2 + (random() - 0.5) * 4;
  const legs: [number, number, number, number][] = [
    [ax, ay, mx, my],
    [mx, my, bx, by],
  ];
  for (const [x0, y0, x1, y1] of legs) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n && wide > 1; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      if (wide > 1) fillDisc(b, x, y, wide / 2, (k) => fn(k));
    }
    if (wide <= 1) line4(b, x0, y0, x1, y1, fn);
  }
}

function genMap(b: Battle, def: BattleMapDef, random: () => number) {
  const { w, h } = b;
  const sky = def.wild === "sky";
  const half = def.laneWide / 2;
  const lane = stampDistance(w, h, b.lanes, 14);
  b.laneDist = lane.dist;
  const coreD = (x: number, y: number) => Math.min(...b.cores.map((c) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y)));
  const river = def.river ? densify(def.river.path) : null;
  const riv = river ? stampDistance(w, h, [river], 8) : null;
  const g = b.ground;

  // 1. The wild between the lanes.
  if (def.wild === "woods" || def.wild === "lava") {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = idx(b, x, y);
        if (lane.dist[k] > half + 1.5 && coreD(x, y) > BASE_R + 1) g[k] = GROUND.obstacle;
      }
    // Clearings in the woods, joined to the lanes (and each other) by paths: some two or three wide, some only one (sheep only).
    const spots: Pt[] = [];
    for (let tries = 0; tries < 600 && spots.length < Math.round((w * h) / 230); tries++) {
      const x = 2 + Math.floor(random() * (w - 4));
      const y = 2 + Math.floor(random() * (h - 4));
      const k = idx(b, x, y);
      if (lane.dist[k] < 6 || coreD(x, y) < BASE_R + 4) continue;
      if (riv && riv.dist[k] < (def.river?.wide ?? 0) / 2 + 3) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      spots.push({ x: x + 0.5, y: y + 0.5 });
    }
    for (const s of spots) {
      const r = 1.8 + random() * 1.4;
      blob(b, s.x, s.y, r, random, (k) => (g[k] = GROUND.grass));
      if (def.wild === "lava" && random() < 0.4) fillDisc(b, s.x, s.y, Math.max(1, r - 1.6), (k) => (g[k] = GROUND.lava));
      else if (def.wild === "lava" && random() < 0.5) blob(b, s.x + 1, s.y, 1.6, random, (k) => g[k] === GROUND.grass && (g[k] = GROUND.slow));
      // To the nearest lane.
      let best = { x: s.x, y: s.y, d: Infinity };
      for (const p of b.lanes) for (const q of p.pts) {
        const d = Math.hypot(q.x - s.x, q.y - s.y);
        if (d < best.d) best = { x: q.x, y: q.y, d };
      }
      const wide = random() < 0.3 ? 1 : random() < 0.6 ? 2 : 3;
      carvePath(b, s.x, s.y, best.x, best.y, wide, random, (k) => g[k] === GROUND.obstacle && (g[k] = GROUND.grass));
      // And to its nearest neighbour.
      const near = spots.filter((o) => o !== s).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0];
      if (near && Math.hypot(near.x - s.x, near.y - s.y) < 14) carvePath(b, s.x, s.y, near.x, near.y, random() < 0.4 ? 1 : 2, random, (k) => g[k] === GROUND.obstacle && (g[k] = GROUND.grass));
    }
  } else if (def.wild === "snowfield") {
    // Rocky walls along the edges, then boulders, frozen ponds and deep snow off the lane.
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = idx(b, x, y);
        const edge = Math.min(y, h - 1 - y);
        if (edge < 2 || (edge < 3 && random() < 0.5)) g[k] = GROUND.obstacle;
      }
    for (let i = 0; i < Math.round((w * h) / 70); i++) {
      const x = 2 + random() * (w - 4);
      const y = 2 + random() * (h - 4);
      const k = idx(b, Math.floor(x), Math.floor(y));
      if (coreD(Math.floor(x), Math.floor(y)) < BASE_R + 2) continue;
      const roll = random();
      if (lane.dist[k] > half + 2 && roll < 0.35) blob(b, x, y, 0.8 + random() * 1.2, random, (kk) => (g[kk] = GROUND.obstacle));
      else if (lane.dist[k] > half + 3 && roll < 0.5) blob(b, x, y, 1.5 + random(), random, (kk) => g[kk] !== GROUND.obstacle && (g[kk] = GROUND.water));
      else if (lane.dist[k] > half) blob(b, x, y, 2 + random() * 2, random, (kk) => g[kk] === GROUND.grass && (g[kk] = GROUND.slow));
    }
  } else if (sky) {
    g.fill(GROUND.void);
    const spots: Pt[] = [];
    for (let tries = 0; tries < 500 && spots.length < Math.round((w * h) / 260); tries++) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = 3 + Math.floor(random() * (h - 6));
      if (lane.dist[idx(b, x, y)] < 8 || coreD(x, y) < BASE_R + 4 || spots.some((s) => Math.hypot(s.x - x, s.y - y) < 9)) continue;
      spots.push({ x: x + 0.5, y: y + 0.5 });
    }
    for (const s of spots) {
      blob(b, s.x, s.y, 2.5 + random() * 2, random, (k) => (g[k] = GROUND.grass));
      let best = { x: s.x, y: s.y, d: Infinity };
      for (const p of b.lanes) for (const q of p.pts) {
        const d = Math.hypot(q.x - s.x, q.y - s.y);
        if (d < best.d) best = { x: q.x, y: q.y, d };
      }
      carvePath(b, s.x, s.y, best.x, best.y, random() < 0.7 ? 1 : 3, random, (k) => g[k] === GROUND.void && (g[k] = GROUND.sand));
    }
  }

  // 2. The river, with a walk along each bank.
  if (def.river && river && riv) {
    const rw = def.river.wide / 2;
    for (let k = 0; k < w * h; k++) {
      if (riv.dist[k] <= rw) g[k] = def.river.lava ? GROUND.lava : GROUND.water;
      else if (riv.dist[k] <= rw + 2 && !sky) g[k] = GROUND.grass;
    }
    const deck = def.river.lava ? GROUND.dirt : GROUND.bridge;
    const wet = (k: number) => g[k] === GROUND.water || g[k] === GROUND.lava;
    for (const f of def.river.fords) {
      // A ford three wide.
      const p = laneAt(river, f * river.total);
      for (let k = 0; k < w * h; k++) {
        if (riv.dist[k] > rw + 0.5) continue;
        const along = ((k % w) + 0.5 - p.x) * p.dx + (Math.floor(k / w) + 0.5 - p.y) * p.dy;
        if (Math.abs(along) <= 1.5 && wet(k)) g[k] = deck;
      }
    }
    for (const f of def.river.planks) {
      // Planks one tile wide, straight across: a sheep fits over them, a hunter doesn't.
      const p = laneAt(river, f * river.total);
      const reach = rw + 1.5;
      line4(b, p.x + p.dy * reach, p.y - p.dx * reach, p.x - p.dy * reach, p.y + p.dx * reach, (k) => wet(k) && (g[k] = deck));
    }
  }

  // 3. The lanes (bridges where they cross water).
  for (let k = 0; k < w * h; k++) {
    if (lane.dist[k] > half) continue;
    if (g[k] === GROUND.water) g[k] = GROUND.bridge;
    else if (g[k] === GROUND.lava) g[k] = GROUND.dirt;
    else if (g[k] !== GROUND.bridge) g[k] = sky ? GROUND.sand : GROUND.dirt;
  }
  // 4. The bases: clearings round the cores.
  for (const c of b.cores)
    fillDisc(b, c.x, c.y, BASE_R, (k) => {
      if (lane.dist[k] > half || g[k] !== GROUND.dirt) g[k] = GROUND.grass;
    });
  // 5. Every lane and base marked.
  for (let k = 0; k < w * h; k++) {
    const x = k % w;
    const y = Math.floor(k / w);
    b.laneOf[k] = coreD(x, y) <= BASE_R ? -2 : lane.dist[k] <= half + 0.5 ? lane.which[k] : -1;
  }
  // A wall round the edge.
  for (let x = 0; x < w; x++) {
    g[x] = sky ? GROUND.void : GROUND.obstacle;
    g[(h - 1) * w + x] = sky ? GROUND.void : GROUND.obstacle;
  }
  for (let y = 0; y < h; y++) {
    g[y * w] = sky ? GROUND.void : GROUND.obstacle;
    g[y * w + w - 1] = sky ? GROUND.void : GROUND.obstacle;
  }
  for (let k = 0; k < w * h; k++) b.land[k] = blocksFoot(g[k]) ? 1 : 0;
}

/** Fill in anywhere a sheep can't walk to from its base (so nothing's out of reach). */
function fillPockets(b: Battle) {
  const seen = new Uint8Array(b.w * b.h);
  const start = idx(b, Math.floor(b.fountains[0].x), Math.floor(b.fountains[0].y));
  const queue = [start];
  seen[start] = 1;
  while (queue.length) {
    const k = queue.pop()!;
    const x = k % b.w;
    const y = Math.floor(k / b.w);
    for (const [dx, dy] of DIR8) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inside(b, nx, ny)) continue;
      const n = idx(b, nx, ny);
      if (seen[n] || b.land[n]) continue;
      if (dx && dy && (b.land[idx(b, x + dx, y)] || b.land[idx(b, x, y + dy)])) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  const sky = b.terrain === "clouds";
  for (let k = 0; k < b.w * b.h; k++)
    if (!seen[k] && !b.land[k]) {
      b.ground[k] = sky ? GROUND.void : GROUND.obstacle;
      b.land[k] = 1;
    }
}

function addBuilding(b: Battle, kind: BuildingKind, team: Team, x: number, y: number, size: number, hp: number, lane: number, tier: number, owner: number, spent = 0): BBuilding {
  const s: BBuilding = { id: b.nextId++, kind, team, x, y, size, hp, maxHp: hp, lane, tier, owner, spent, nextAttack: 0, target: -1, struckAt: -9, dead: false };
  b.buildings.set(s.id, s);
  for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) if (inside(b, xx, yy)) b.bAt[idx(b, xx, yy)] = s.id;
  b.wallVersion++;
  return s;
}

/** Put a base building of `size` at the best of these middles: clear of the lanes and of other buildings. */
function placeStruct(b: Battle, size: number, middles: { x: number; y: number; bonus?: number }[], clear: number): { x: number; y: number } {
  let best = { x: Math.round(middles[0].x - size / 2), y: Math.round(middles[0].y - size / 2), score: -Infinity };
  for (const m of middles) {
    const x = Math.round(m.x - size / 2);
    const y = Math.round(m.y - size / 2);
    if (x < 2 || y < 2 || x + size > b.w - 2 || y + size > b.h - 2) continue;
    let near = Infinity;
    let taken = false;
    for (let yy = y - 1; yy <= y + size; yy++)
      for (let xx = x - 1; xx <= x + size; xx++) {
        if (!inside(b, xx, yy)) continue;
        const k = idx(b, xx, yy);
        if (b.bAt[k] >= 0) taken = true;
        if (xx >= x && yy >= y && xx < x + size && yy < y + size) near = Math.min(near, b.laneDist[k]);
      }
    if (taken) continue;
    const score = Math.min(near, clear) + (m.bonus ?? 0);
    if (score > best.score) best = { x, y, score };
  }
  // Clear the ground under it (and a step round it).
  for (let yy = best.y - 1; yy <= best.y + size; yy++)
    for (let xx = best.x - 1; xx <= best.x + size; xx++) {
      if (!inside(b, xx, yy) || xx === 0 || yy === 0 || xx === b.w - 1 || yy === b.h - 1) continue;
      const k = idx(b, xx, yy);
      if (b.land[k]) {
        b.ground[k] = b.terrain === "clouds" ? GROUND.grass : GROUND.grass;
        b.land[k] = 0;
      }
    }
  return { x: best.x, y: best.y };
}

function placeStructures(b: Battle) {
  const half = b.laneWide / 2;
  const mid = { x: b.w / 2, y: b.h / 2 };
  for (const team of [FLOCK, FANGS] as Team[]) {
    const core = b.cores[team];
    const toMid = { x: mid.x - core.x, y: mid.y - core.y };
    const ml = Math.hypot(toMid.x, toMid.y) || 1;
    const m = { x: toMid.x / ml, y: toMid.y / ml };
    addBuilding(b, "core", team, Math.round(core.x - 2), Math.round(core.y - 2), 4, STRUCT.core.hp, -1, TIER.core, -1);
    // Two towers guarding the core, between the lanes (with one lane, either side of it).
    const laneAngles = b.lanes.map((p) => {
      const q = laneAt(p, team === FLOCK ? 8 : p.total - 8);
      return Math.atan2(q.y - core.y, q.x - core.x);
    });
    const base = Math.atan2(m.y, m.x);
    const rel = laneAngles.map((a) => Math.atan2(Math.sin(a - base), Math.cos(a - base)));
    const [lo, hi] = rel.length > 1 ? [Math.min(...rel), Math.max(...rel)] : [rel[0] - (50 * Math.PI) / 180, rel[0] + (50 * Math.PI) / 180];
    const angles: { x: number; y: number }[] = [];
    for (let r = 8; r <= 10.5; r += 0.5)
      for (let a = lo; a <= hi + 1e-6; a += (3 * Math.PI) / 180) angles.push({ x: core.x + Math.cos(base + a) * r, y: core.y + Math.sin(base + a) * r });
    const first = placeStruct(b, 2, angles, half + 1.5);
    addBuilding(b, "tower", team, first.x, first.y, 2, STRUCT.tower.hp[2], -1, TIER.base, -1);
    const second = placeStruct(
      b,
      2,
      angles.filter((p) => Math.hypot(p.x - (first.x + 1), p.y - (first.y + 1)) >= 6),
      half + 1.5,
    );
    addBuilding(b, "tower", team, second.x, second.y, 2, STRUCT.tower.hp[2], -1, TIER.base, -1);
    // Down each lane: a pen at the edge of the base, then the inner and outer towers.
    b.lanes.forEach((path, li) => {
      const along = (d: number) => (team === FLOCK ? d : path.total - d);
      const spots = (d: number, off: number, spread: number) => {
        const out: { x: number; y: number; bonus: number }[] = [];
        for (let dd = d - spread; dd <= d + spread; dd += 0.5) {
          const p = laneAt(path, along(dd));
          const n = { x: -p.dy, y: p.dx };
          for (const side of [1, -1])
            for (let o = off; o <= off + 1.5; o += 0.5) {
              const c = { x: p.x + n.x * side * o, y: p.y + n.y * side * o };
              const toward = (mid.x - c.x) * n.x * side + (mid.y - c.y) * n.y * side;
              out.push({ ...c, bonus: toward > 0 ? 0.3 : 0 });
            }
        }
        return out;
      };
      const pen = placeStruct(b, 3, spots(BASE_R + 1, half + 2, 1.5), half + 2);
      addBuilding(b, "pen", team, pen.x, pen.y, 3, STRUCT.pen.hp, li, TIER.pen, -1);
      const inner = placeStruct(b, 2, spots(Math.max(BASE_R + 6, path.total * 0.21), half + 1.2, 2), half + 1);
      addBuilding(b, "tower", team, inner.x, inner.y, 2, STRUCT.tower.hp[1], li, TIER.inner, -1);
      const outer = placeStruct(b, 2, spots(path.total * 0.37, half + 1.2, 2), half + 1);
      addBuilding(b, "tower", team, outer.x, outer.y, 2, STRUCT.tower.hp[0], li, TIER.outer, -1);
    });
  }
}

const SHEEP_NAMES = ["Clover", "Nutmeg", "Pebble", "Willow", "Barley", "Daisy", "Puffin", "Biscuit", "Maple", "Tansy"];
const HUNTER_NAMES: Record<HeroKind, string[]> = {
  sheep: SHEEP_NAMES,
  wolf: ["Ash", "Shadow", "Flint", "Howl", "Grey"],
  bear: ["Bruno", "Thistle", "Boulder", "Moss", "Ursa"],
  dragon: ["Ember", "Cinder", "Scorch", "Blaze", "Pyra"],
};

export function createBattle(opts: BattleOptions, random: () => number): Battle {
  const def = BATTLE_MAPS[opts.map];
  const { w, h } = def;
  const lanes = def.lanes.map(densify);
  const a = def.lanes[0][0];
  const z = def.lanes[0][def.lanes[0].length - 1];
  const b: Battle = {
    map: opts.map,
    terrain: def.terrain,
    w,
    h,
    t: 0,
    length: Math.max(1, opts.minutes) * 60,
    over: false,
    winner: null,
    ground: new Uint8Array(w * h),
    land: new Uint8Array(w * h),
    laneOf: new Int8Array(w * h).fill(-1),
    laneDist: new Float32Array(w * h),
    bAt: new Int32Array(w * h).fill(-1),
    lanes,
    laneNames: def.laneNames,
    laneWide: def.laneWide,
    cores: [
      { x: a[0], y: a[1] },
      { x: z[0], y: z[1] },
    ],
    fountains: [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    units: [],
    buildings: new Map(),
    nextId: 1,
    wallVersion: 0,
    wave: 0,
    nextWave: WAVE_FIRST,
    shots: [],
    events: [],
    kills: [0, 0],
    taps: {},
    fields: [[], []],
    fieldsVersion: -1,
    fieldsAt: -9,
    grid: [],
    gridW: Math.ceil(w / CELL),
    byId: new Map(),
  };
  // Fountains behind each core.
  for (const team of [FLOCK, FANGS] as Team[]) {
    const c = b.cores[team];
    const mx = w / 2 - c.x;
    const my = h / 2 - c.y;
    const l = Math.hypot(mx, my) || 1;
    b.fountains[team] = { x: clamp(c.x - (mx / l) * 6, 4, w - 4), y: clamp(c.y - (my / l) * 6, 4, h - 4) };
  }
  genMap(b, def, random);
  fillPockets(b);
  placeStructures(b);
  // The heroes, at their fountains.
  const counts: Record<Team, number> = { 0: 0, 1: 0 };
  const names = new Set<string>();
  opts.heroes.forEach((spec) => {
    const team = teamOf(spec.kind);
    const nth = counts[team]++;
    if (nth >= SIDE_MAX) return;
    const pool = HUNTER_NAMES[spec.kind].filter((n) => !names.has(n));
    const name = spec.name ?? pool[Math.floor(random() * pool.length)] ?? UNITS[spec.kind].name;
    names.add(name);
    const u = makeUnit(b, spec.kind, team, 0, 0, laneFor(b.lanes.length, nth));
    u.hero = { ...blankHero(laneFor(b.lanes.length, nth)), pilot: spec.pilot, name, gold: START_GOLD[team] };
    const spot = spawnSpot(b, u, b.fountains[team], nth);
    u.x = u.px = spot.x;
    u.y = u.py = spot.y;
    refreshHero(b, u);
    u.hp = u.maxHp;
  });
  refreshFields(b);
  return b;
}

/** Which lane the nth hero of a side plays in: the middle first, then the sides. */
function laneFor(lanes: number, nth: number): number {
  if (lanes === 3) return [1, 2, 0, 2, 0][nth % 5];
  if (lanes === 2) return nth % 2;
  return 0;
}

function makeUnit(b: Battle, kind: UnitKind, team: Team, x: number, y: number, lane: number): BUnit {
  const d = UNITS[kind];
  const u: BUnit = {
    id: b.nextId++,
    kind,
    team,
    size: d.size,
    x,
    y,
    px: x,
    py: y,
    movedAt: b.t,
    ready: b.t,
    fx: team === FLOCK ? 1 : -1,
    fy: 0,
    hp: d.hp,
    maxHp: d.hp,
    dmg: d.dmg,
    nextAttack: b.t + 0.3,
    struckAt: -9,
    target: -1,
    retargetAt: 0,
    lane,
    stunUntil: 0,
    slowUntil: 0,
    buffUntil: 0,
    dead: false,
    hero: null,
  };
  b.units.push(u);
  b.byId.set(u.id, u);
  return u;
}

/** A free spot near a point for a unit (the nth of a group spreads out). */
function spawnSpot(b: Battle, u: BUnit, p: Pt, nth = 0): { x: number; y: number } {
  const cands: { x: number; y: number; d: number }[] = [];
  for (let r = 0; r <= 6; r++)
    for (let y = Math.floor(p.y) - r; y <= Math.floor(p.y) + r; y++)
      for (let x = Math.floor(p.x) - r; x <= Math.floor(p.x) + r; x++) {
        if (Math.max(Math.abs(x - Math.floor(p.x)), Math.abs(y - Math.floor(p.y))) !== r) continue;
        if (fits(b, u, x, y)) cands.push({ x, y, d: Math.hypot(x - p.x, y - p.y) });
      }
  if (!cands.length) return { x: Math.floor(p.x), y: Math.floor(p.y) };
  cands.sort((m, n) => m.d - n.d);
  return cands[Math.min(cands.length - 1, nth * (u.size === 2 ? 3 : 1))];
}

// --- Getting about -------------------------------------------------------------------------------

/** Can this unit stand on this one tile? (Its own side's sheep-built things it walks through.) */
function tileOk(b: Battle, u: BUnit, x: number, y: number): boolean {
  if (!inside(b, x, y)) return false;
  const k = idx(b, x, y);
  if (b.land[k] && !flies(u)) return false;
  const id = b.bAt[k];
  if (id >= 0) {
    const s = b.buildings.get(id);
    if (s && !s.dead && !(isSheepBuilt(s) && s.team === u.team)) return false;
  }
  return true;
}

/** Can this unit stand with its top-left corner here? */
export function fits(b: Battle, u: BUnit, x: number, y: number): boolean {
  for (let yy = y; yy < y + u.size; yy++) for (let xx = x; xx < x + u.size; xx++) if (!tileOk(b, u, xx, yy)) return false;
  return true;
}

/** Can it step this way (no cutting corners)? */
function canStep(b: Battle, u: BUnit, dx: number, dy: number): boolean {
  if (!fits(b, u, u.x + dx, u.y + dy)) return false;
  if (dx && dy && (!fits(b, u, u.x + dx, u.y) || !fits(b, u, u.x, u.y + dy))) return false;
  return true;
}

/** Seconds a step takes it just now. */
export function stepTime(b: Pick<Battle, "t" | "ground" | "w">, u: BUnit, diagonal = false): number {
  let s = UNITS[u.kind].step;
  const hero = u.hero;
  if (hero) {
    s *= 1 - 0.1 * (hero.items.hooves ?? 0);
    s *= 1 - 0.08 * (hero.items.paws ?? 0);
    if (b.t < hero.sprintUntil) s *= 0.55;
  }
  if (b.t < u.slowUntil) s *= 1.5;
  // Deep snow and ash: light sheep wade through; heavy hunters sink in.
  if (!UNITS[u.kind].flies && b.ground[u.y * b.w + u.x] === GROUND.slow) s *= u.kind === "sheep" ? 1.2 : u.size === 2 ? 1.9 : 1.6;
  return diagonal ? s * 1.41 : s;
}

function stepTo(b: Battle, u: BUnit, dx: number, dy: number) {
  u.px = u.x;
  u.py = u.y;
  u.x += dx;
  u.y += dy;
  u.movedAt = b.t;
  u.ready = b.t + stepTime(b, u, dx !== 0 && dy !== 0);
  u.fx = dx;
  u.fy = dy;
}

/** The building in the way of a step, if it's the other side's. */
function blockerAt(b: Battle, u: BUnit, dx: number, dy: number): BBuilding | null {
  for (let yy = u.y + dy; yy < u.y + dy + u.size; yy++)
    for (let xx = u.x + dx; xx < u.x + dx + u.size; xx++) {
      if (!inside(b, xx, yy)) continue;
      const id = b.bAt[idx(b, xx, yy)];
      if (id < 0) continue;
      const s = b.buildings.get(id);
      if (s && !s.dead && s.team !== u.team && vulnerable(b, s)) return s;
    }
  return null;
}

/** The fighters' ways down each lane: how far every tile is from the other side's core (walls cost extra to get through). */
function refreshFields(b: Battle) {
  b.fieldsVersion = b.wallVersion;
  b.fieldsAt = b.t;
  for (const team of [FLOCK, FANGS] as Team[]) {
    const foe = (1 - team) as Team;
    const core = [...b.buildings.values()].find((s) => s.kind === "core" && s.team === foe)!;
    b.fields[team] = b.lanes.map((_, li) => {
      const out = new Float64Array(b.w * b.h).fill(Infinity);
      const heap = new Heap();
      for (let y = core.y - 1; y <= core.y + core.size; y++)
        for (let x = core.x - 1; x <= core.x + core.size; x++) {
          if (!inside(b, x, y) || b.land[idx(b, x, y)]) continue;
          if (x >= core.x && y >= core.y && x < core.x + core.size && y < core.y + core.size) continue;
          out[idx(b, x, y)] = 0;
          heap.push(idx(b, x, y), 0);
        }
      while (heap.size) {
        const [k, d] = heap.pop();
        if (d > out[k]) continue;
        const x = k % b.w;
        const y = (k - x) / b.w;
        for (const [dx, dy] of DIR8) {
          const nx = x + dx;
          const ny = y + dy;
          if (!inside(b, nx, ny)) continue;
          const n = idx(b, nx, ny);
          if (b.land[n]) continue;
          if (dx && dy && (b.land[idx(b, x + dx, y)] || b.land[idx(b, x, y + dy)])) continue;
          let c = b.laneOf[n] === li || b.laneOf[n] === -2 ? 1 : 5;
          const id = b.bAt[n];
          if (id >= 0) {
            const s = b.buildings.get(id)!;
            if (!s.dead) {
              if (!isSheepBuilt(s)) continue;
              if (s.team !== team) c += 12;
            }
          }
          if (b.ground[n] === GROUND.slow) c *= 1.6;
          const nd = d + c * (dx && dy ? 1.41 : 1);
          if (nd < out[n]) {
            out[n] = nd;
            heap.push(n, nd);
          }
        }
      }
      return out;
    });
  }
}

/**
 * How far every spot is from a goal for this unit (its size; fliers over
 * anything but buildings; the other side's sheep-built things cost extra:
 * they can be broken).
 */
function fieldTo(b: Battle, u: BUnit, goal: number, limit = 400): Float64Array {
  const out = new Float64Array(b.w * b.h).fill(Infinity);
  const heap = new Heap();
  const gx = goal % b.w;
  const gy = (goal - gx) / b.w;
  // Start from spots round the goal the unit fits in.
  for (let y = gy - u.size; y <= gy + 1; y++)
    for (let x = gx - u.size; x <= gx + 1; x++) {
      if (!inside(b, x, y)) continue;
      const c = spotCost(b, u, x, y);
      if (c === Infinity) continue;
      const k = idx(b, x, y);
      out[k] = 0;
      heap.push(k, 0);
    }
  while (heap.size) {
    const [k, d] = heap.pop();
    if (d > out[k] || d > limit) continue;
    const x = k % b.w;
    const y = (k - x) / b.w;
    for (const [dx, dy] of DIR8) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inside(b, nx, ny)) continue;
      const c = spotCost(b, u, nx, ny);
      if (c === Infinity) continue;
      if (dx && dy && (spotCost(b, u, x + dx, y) === Infinity || spotCost(b, u, x, y + dy) === Infinity)) continue;
      const n = idx(b, nx, ny);
      const nd = d + c * (dx && dy ? 1.41 : 1);
      if (nd < out[n]) {
        out[n] = nd;
        heap.push(n, nd);
      }
    }
  }
  return out;
}

/** What it costs a unit to stand with its corner here (Infinity: it can't). */
function spotCost(b: Battle, u: BUnit, x: number, y: number): number {
  let c = 1;
  const fly = flies(u);
  for (let yy = y; yy < y + u.size; yy++)
    for (let xx = x; xx < x + u.size; xx++) {
      if (!inside(b, xx, yy)) return Infinity;
      const k = idx(b, xx, yy);
      if (b.land[k] && !fly) return Infinity;
      const id = b.bAt[k];
      if (id >= 0) {
        const s = b.buildings.get(id)!;
        if (!s.dead) {
          if (!isSheepBuilt(s)) return Infinity;
          if (s.team !== u.team) c += 8;
        }
      }
      if (!fly && b.ground[k] === GROUND.slow) c += 0.15;
    }
  return c;
}

// --- Finding enemies -----------------------------------------------------------------------------

function rebuildGrid(b: Battle) {
  const cols = b.gridW;
  const rows = Math.ceil(b.h / CELL);
  if (b.grid.length !== cols * rows) b.grid = Array.from({ length: cols * rows }, () => []);
  for (const cell of b.grid) cell.length = 0;
  b.units.forEach((u, i) => {
    if (u.dead) return;
    b.grid[Math.floor(u.y / CELL) * cols + Math.floor(u.x / CELL)]?.push(i);
  });
}

/** Every unit within reach of a point (roughly: callers check the exact gap). */
function unitsNear(b: Battle, x: number, y: number, r: number, fn: (u: BUnit) => void) {
  const cols = b.gridW;
  const rows = Math.ceil(b.h / CELL);
  if (b.grid.length !== cols * rows) rebuildGrid(b);
  const c0 = clamp(Math.floor((x - r - 2) / CELL), 0, cols - 1);
  const c1 = clamp(Math.floor((x + r + 2) / CELL), 0, cols - 1);
  const r0 = clamp(Math.floor((y - r - 2) / CELL), 0, rows - 1);
  const r1 = clamp(Math.floor((y + r + 2) / CELL), 0, rows - 1);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) for (const i of b.grid[cy * cols + cx]) fn(b.units[i]);
}

/** Can it be struck just now? */
function targetable(b: Battle, e: BUnit | BBuilding): boolean {
  if (e.dead) return false;
  if (isUnit(e)) return !(e.hero && b.t < e.hero.soarUntil);
  return vulnerable(b, e);
}

/** Can this base building be hurt yet? A lane's outer tower first, then its inner one, then its pen; the core's towers once an inner tower's down; the core once both of those are. */
export function vulnerable(b: Battle, s: BBuilding): boolean {
  if (s.dead) return false;
  if (isSheepBuilt(s) || s.tier === TIER.outer) return true;
  const cache = vulnCache.get(b);
  if (cache && cache.version === b.wallVersion) return cache.open.has(s.id);
  const open = new Set<number>();
  const all = [...b.buildings.values()].filter((o) => !isSheepBuilt(o));
  const fell = (team: Team, tier: number, lane?: number) => all.some((o) => o.team === team && o.tier === tier && o.dead && (lane === undefined || o.lane === lane));
  for (const o of all) {
    if (o.dead) continue;
    const ok =
      o.tier === TIER.outer ||
      (o.tier === TIER.inner && fell(o.team, TIER.outer, o.lane)) ||
      (o.tier === TIER.pen && fell(o.team, TIER.inner, o.lane)) ||
      (o.tier === TIER.base && fell(o.team, TIER.inner)) ||
      (o.tier === TIER.core && all.filter((q) => q.team === o.team && q.tier === TIER.base).every((q) => q.dead));
    if (ok) open.add(o.id);
  }
  vulnCache.set(b, { version: b.wallVersion, open });
  return open.has(s.id);
}
const vulnCache = new WeakMap<Battle, { version: number; open: Set<number> }>();

type Who = { x: number; y: number; size: number };

/**
 * The enemy to strike (or go for) within reach: heroes first if `heroesFirst`,
 * otherwise the fighters first; buildings last.
 */
function pickTarget(b: Battle, me: Who & { team: Team }, reach: number, order: "heroes" | "fighters" | "towers"): BUnit | BBuilding | null {
  let best: BUnit | BBuilding | null = null;
  let bestScore = Infinity;
  const c = centre(me);
  unitsNear(b, c.x, c.y, reach + 2, (u) => {
    if (u.team === me.team || !targetable(b, u)) return;
    const g = gapOf(me, u);
    if (g > reach) return;
    let score = g;
    if (order === "heroes") score += u.hero ? 0 : 50;
    else if (order === "fighters") score += u.hero ? 50 : 0;
    else score += u.hero ? (u.hero.aggroAt > b.t - 2 ? -20 : 50) : 0;
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  });
  if (best) return best;
  for (const s of b.buildings.values()) {
    if (s.team === me.team || !targetable(b, s)) continue;
    const g = gapOf(me, s);
    if (g > reach) continue;
    const score = g + (isSheepBuilt(s) ? 0 : 5);
    if (score < bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

export function entity(b: Battle, id: number): BUnit | BBuilding | undefined {
  return b.byId.get(id) ?? b.buildings.get(id);
}

// --- Fighting ------------------------------------------------------------------------------------

function heroDamage(b: Battle, u: BUnit): number {
  const h = u.hero;
  let d = UNITS[u.kind].dmg;
  if (h) {
    if (u.kind !== "sheep") d *= 1 + 0.08 * (h.level - 1);
    d *= 1 + 0.15 * (h.items.fangs ?? 0);
  }
  if (b.t < u.buffUntil) d *= 1.35;
  return d;
}

/** A hero's health and strength, after its level and what it's bought. */
function refreshHero(b: Battle, u: BUnit) {
  const h = u.hero;
  if (!h) return;
  const def = UNITS[u.kind];
  let hp = def.hp;
  if (u.kind === "sheep") {
    hp += 180 * (h.items.wool ?? 0);
    const coat = h.items.coat ?? 0;
    if (coat) hp += COAT.hp[coat - 1];
  } else {
    hp *= 1 + 0.1 * (h.level - 1);
    hp *= 1 + 0.15 * (h.items.hide ?? 0);
  }
  hp = Math.round(hp);
  if (hp > u.maxHp) u.hp += hp - u.maxHp;
  u.maxHp = hp;
  u.hp = Math.min(u.hp, u.maxHp);
  u.dmg = heroDamage(b, u);
}

function armorOf(u: BUnit): number {
  return UNITS[u.kind].armor + 0.04 * (u.hero?.items.hide ?? 0);
}

function shot(b: Battle, kind: ShotKind, team: Team, from: Pt, to: Pt, r?: number) {
  b.shots.push({ kind, team, x0: from.x, y0: from.y, x1: to.x, y1: to.y, at: b.t, r });
}

/** The hero that should get the credit for a fall (it, or the last enemy hero to hit it lately). */
function creditFor(b: Battle, victim: BUnit | BBuilding, from: BUnit | BBuilding | null): (BUnit & { hero: HeroState }) | null {
  if (from && isUnit(from) && isHero(from)) return from;
  if (isUnit(victim) && victim.hero) {
    let best: number | null = null;
    let at = b.t - 6;
    for (const [id, t] of Object.entries(victim.hero.hitBy))
      if (t > at) {
        at = t;
        best = Number(id);
      }
    const u = best !== null ? b.byId.get(best) : undefined;
    return u && isHero(u) ? u : null;
  }
  return null;
}

function heroesNear(b: Battle, team: Team, p: Pt, r: number): (BUnit & { hero: HeroState })[] {
  return b.units.filter((u): u is BUnit & { hero: HeroState } => isHero(u) && !u.dead && u.team === team && Math.hypot(u.x + u.size / 2 - p.x, u.y + u.size / 2 - p.y) <= r);
}

function giveXp(b: Battle, u: BUnit & { hero: HeroState }, xp: number) {
  const h = u.hero;
  if (u.kind === "sheep" || h.level >= HUNTER_MAX_LEVEL) return;
  h.xp += xp;
  let up = false;
  while (h.level < HUNTER_MAX_LEVEL && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    up = true;
  }
  if (h.level >= HUNTER_MAX_LEVEL) h.xp = 0;
  if (up) {
    refreshHero(b, u);
    if (h.pilot) say(b, h.level === 4 ? `Level 4! Your second move (E) is ready.` : `Level ${h.level}!`, u.team, h.pilot);
  }
}

/** A base building's damage from a hero with none of its fighters near, times. */
export const GUARDED = 0.25;

/** Are any of a side's fighters near a building (within its towers' reach)? */
export function fightersNear(b: Battle, team: Team, s: BBuilding): boolean {
  const c = centre(s);
  let any = false;
  unitsNear(b, c.x, c.y, 9, (o) => {
    if (!any && !o.hero && !o.dead && o.team === team && gapOf(o, s) <= 8) any = true;
  });
  return any;
}

/** Hurt something (armour, guards and charms counted); it falls at no health. */
function hurt(b: Battle, target: BUnit | BBuilding, amount: number, from: BUnit | BBuilding | null, melee = false) {
  if (target.dead || amount <= 0) return;
  let dmg = amount;
  if (isUnit(target)) {
    dmg *= 1 - armorOf(target);
    const h = target.hero;
    if (h) {
      if (b.t < h.guardUntil) dmg *= 0.6;
      if (b.t < h.dodgeUntil) dmg *= 0.5;
      if (b.t < h.soarUntil) return;
      if (from && isUnit(from) && from.hero) {
        h.hitBy[from.id] = b.t;
        from.hero.aggroAt = b.t;
      }
      if (h.recallAt && from) h.recallAt = 0;
      // A thorn coat bites back.
      const coat = h.items.coat ?? 0;
      if (coat && melee && from && isUnit(from)) hurt(b, from, dmg * COAT.reflect[coat - 1], null);
    }
  } else {
    // A base's buildings shrug off heroes that come without their fighters.
    if (!isSheepBuilt(target) && from && isUnit(from) && from.hero && !fightersNear(b, from.team, target)) dmg *= GUARDED;
    const thorns = isSheepBuilt(target) ? BUILDS[target.kind as BuildId].thorns : undefined;
    if (thorns && melee && from && isUnit(from)) {
      hurt(b, from, thorns, null);
      from.slowUntil = b.t + 1;
    }
    target.struckAt = b.t;
  }
  // A moon charm heals the biter.
  if (from && isUnit(from) && from.hero?.items.moon) from.hp = Math.min(from.maxHp, from.hp + dmg * 0.12 * from.hero.items.moon);
  target.hp -= dmg;
  if (target.hp <= 0) fall(b, target, from);
}

function fall(b: Battle, target: BUnit | BBuilding, from: BUnit | BBuilding | null) {
  target.hp = 0;
  target.dead = true;
  const foe = (1 - target.team) as Team;
  const at = centre(target);
  const credit = creditFor(b, target, from);
  if (isUnit(target)) {
    if (!target.hero) {
      // A fighter: its gold and experience to the other side's heroes nearby.
      const bounty = UNITS[target.kind].bounty;
      const near = heroesNear(b, foe, at, SHARE_R);
      const each = (1 + 0.5 * (near.length - 1)) / Math.max(1, near.length);
      for (const hu of near) {
        const gold = bounty * BOUNTY_SHARE[foe] * each;
        hu.hero.gold += gold;
        hu.hero.earned += gold;
        hu.hero.minions++;
        // (Bigger waves on maps with fewer lanes: the same experience a minute.)
        giveXp(b, hu, (bounty * 2 * each) / waveSize(b));
      }
      b.byId.delete(target.id);
      return;
    }
    // A hero.
    const h = target.hero;
    h.deaths++;
    h.respawnAt = b.t + respawnTime(b.t);
    h.recallAt = 0;
    b.kills[foe]++;
    const worth = KILL_GOLD + (target.kind === "sheep" ? 12 * Object.values(h.items).reduce((n, v) => n + (v ?? 0), 0) : 10 * h.level);
    if (credit) {
      credit.hero.kills++;
      credit.hero.gold += worth;
      credit.hero.earned += worth;
    }
    for (const [id, t] of Object.entries(h.hitBy)) {
      const u = b.byId.get(Number(id));
      if (!u || !isHero(u) || u === credit || t < b.t - 10) continue;
      u.hero.assists++;
      u.hero.gold += ASSIST_GOLD;
      u.hero.earned += ASSIST_GOLD;
    }
    for (const hu of heroesNear(b, foe, at, SHARE_R)) giveXp(b, hu, 50 + 10 * (target.kind === "sheep" ? 3 : h.level));
    if (credit) giveXp(b, credit, 30);
    h.hitBy = {};
    const name = `${UNITS[target.kind].emoji} ${h.name}`;
    const text = credit ? `${UNITS[credit.kind].emoji} ${credit.hero.name} caught ${name}.` : `${name} fell.`;
    say(b, b.kills[0] + b.kills[1] === 1 ? `First blood! ${text}` : text, foe);
    if (h.pilot) say(b, `You were caught: back in ${respawnTime(b.t)} s.`, foe, h.pilot);
    return;
  }
  // A building.
  b.wallVersion++;
  if (isSheepBuilt(target)) {
    b.buildings.delete(target.id);
    for (let yy = target.y; yy < target.y + target.size; yy++) for (let xx = target.x; xx < target.x + target.size; xx++) if (b.bAt[idx(b, xx, yy)] === target.id) b.bAt[idx(b, xx, yy)] = -1;
    return;
  }
  const [name, emoji] = STRUCT_NAME[target.team][target.kind as StructKind];
  const gold = target.kind === "tower" ? TOWER_GOLD : target.kind === "pen" ? PEN_GOLD : 0;
  for (const u of b.units)
    if (isHero(u) && u.team === foe) {
      u.hero.gold += gold;
      u.hero.earned += gold;
      giveXp(b, u, 100);
    }
  if (credit && credit.team === foe) credit.hero.structures++;
  const where = target.lane >= 0 ? ` (${b.laneNames[target.lane]}${b.lanes.length > 1 ? " lane" : ""})` : "";
  if (target.kind === "core") {
    finish(b, foe, `${emoji} ${cap(sides(target.team))} ${name} falls! ${cap(SIDE_NAME[foe])} win.`);
    return;
  }
  say(b, `${emoji} ${cap(SIDE_NAME[target.team])} lost a ${name.toLowerCase()}${where}.`, foe);
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "the Flock's", "the Fangs'". */
export const sides = (team: Team) => (team === FLOCK ? "the Flock's" : "the Fangs'");

function finish(b: Battle, winner: Team | null, text: string) {
  b.over = true;
  b.winner = winner;
  say(b, text, winner ?? "info");
}

/** A unit strikes something (a fighter's or a hunter's own blow). */
function strike(b: Battle, u: BUnit, target: BUnit | BBuilding) {
  const def = UNITS[u.kind];
  let dmg = u.hero ? heroDamage(b, u) : u.dmg * (b.t < u.buffUntil ? 1.35 : 1);
  if (!isUnit(target)) dmg *= def.vsBuild;
  // Hunters bite through fences and walls (as in the chase game).
  if (u.hero && !isUnit(target) && isSheepBuilt(target) && !isTowerBuild(target.kind)) dmg *= 2;
  const h = u.hero;
  let stun = 0;
  if (h && b.t < h.maulUntil) {
    dmg *= 2.5;
    stun = 1.2;
    h.maulUntil = 0;
  }
  const from = centre(u);
  const to = centre(target);
  u.fx = Math.sign(Math.round(to.x - from.x));
  u.fy = Math.sign(Math.round(to.y - from.y));
  shot(b, def.shot, u.team, from, to);
  u.struckAt = b.t;
  u.nextAttack = b.t + def.cd;
  hurt(b, target, dmg, u, def.range < 1);
  if (stun && isUnit(target)) target.stunUntil = Math.max(target.stunUntil, b.t + stun);
  if (def.splash)
    unitsNear(b, to.x, to.y, def.splash + 2, (o) => {
      if (o === target || o.team === u.team || !targetable(b, o)) return;
      if (Math.hypot(o.x + o.size / 2 - to.x, o.y + o.size / 2 - to.y) <= def.splash! + o.size / 2) hurt(b, o, dmg * 0.6, u);
    });
}

// --- The shop ------------------------------------------------------------------------------------

/** Is a hero near enough its fountain to shop? */
export const atShop = (b: Battle, u: BUnit) => !u.dead && Math.hypot(u.x + u.size / 2 - b.fountains[u.team].x, u.y + u.size / 2 - b.fountains[u.team].y) <= SHOP_R;

export const heldCount = (h: HeroState) => HELD_IDS.filter((i) => (h.items[i] ?? 0) > 0).length;
/** Held things that attack (a thorn coat only bites back). */
export const armedWith = (h: HeroState) => HELD_IDS.filter((i) => i !== "coat" && (h.items[i] ?? 0) > 0).length;

/** Why a hero can't buy this just now (null: it can). */
export function whyNotBuy(b: Battle, u: BUnit, item: ItemId): string | null {
  const h = u.hero;
  if (!h) return "Only heroes shop.";
  const def = ITEMS[item];
  if (def.team !== u.team) return u.team === FLOCK ? "That's for the Fangs." : "That's for the Flock.";
  const level = h.items[item] ?? 0;
  if (level >= def.costs.length) return "You have the best of it.";
  if (u.dead) return "You're out till you come back.";
  if (!atShop(b, u)) return "Go home to shop (H).";
  if (def.group === "held" && level === 0 && heldCount(h) >= HELD_MAX) return `A sheep can hold ${HELD_MAX} things.`;
  if (h.gold < def.costs[level]) return `It costs ${def.costs[level]} gold.`;
  return null;
}

export function buy(b: Battle, u: BUnit, item: ItemId): boolean {
  if (whyNotBuy(b, u, item)) return false;
  const h = u.hero!;
  const level = h.items[item] ?? 0;
  h.gold -= ITEMS[item].costs[level];
  h.items[item] = level + 1;
  refreshHero(b, u);
  // Masonry toughens the sheep's buildings that are already up.
  if (item === "masonry")
    for (const s of b.buildings.values())
      if (s.owner === u.id) {
        const more = Math.round(s.maxHp * 0.3);
        s.maxHp += more;
        s.hp += more;
      }
  return true;
}

// --- Building ------------------------------------------------------------------------------------

/** Where a building would go: the tile next to the sheep that way. */
export const buildSpot = (u: { x: number; y: number }, dir: Dir) => ({ x: u.x + DIRV[dir][0], y: u.y + DIRV[dir][1] });

const isTowerBuild = (id: BuildingKind) => Boolean((BUILDS as Partial<Record<BuildingKind, BuildDef>>)[id]?.tower);

/** Why a sheep can't build this that way just now (null: it can). */
export function whyNotBuild(b: Battle, u: BUnit, dir: Dir, id: BuildId): string | null {
  const h = u.hero;
  if (!h || u.kind !== "sheep") return "Only sheep build.";
  if (u.dead) return "You're out.";
  const def = BUILDS[id];
  if (def.needs && !h.items[def.needs]) return `Buy ${ITEMS[def.needs].emoji} ${ITEMS[def.needs].name} first.`;
  if (h.gold < def.cost) return `It costs ${def.cost} gold.`;
  const mine = [...b.buildings.values()].filter((s) => s.owner === u.id);
  if (isTowerBuild(id) && mine.filter((s) => isTowerBuild(s.kind as BuildId)).length >= TOWER_MAX) return `You have ${TOWER_MAX} towers up.`;
  if (!isTowerBuild(id) && mine.filter((s) => !isTowerBuild(s.kind as BuildId)).length >= WALL_MAX) return `You have ${WALL_MAX} up.`;
  const { x, y } = buildSpot(u, dir);
  if (!inside(b, x, y) || b.land[idx(b, x, y)]) return "Nowhere to build there.";
  if (b.bAt[idx(b, x, y)] >= 0 && !b.buildings.get(b.bAt[idx(b, x, y)])?.dead) return "Something's there.";
  const spot = { x, y, size: 1 };
  for (const s of b.buildings.values()) if (!s.dead && s.team !== u.team && !isSheepBuilt(s) && gapOf(spot, s) < BUILD_CLEAR) return "Too near their towers.";
  if (Math.hypot(x + 0.5 - b.fountains[1 - u.team].x, y + 0.5 - b.fountains[1 - u.team].y) < BASE_R) return "Not in their base.";
  let enemy = false;
  unitsNear(b, x, y, 2, (o) => {
    if (o.team !== u.team && !o.dead && x >= o.x && y >= o.y && x < o.x + o.size && y < o.y + o.size) enemy = true;
  });
  if (enemy) return "Someone's in the way.";
  return null;
}

function towerBoost(b: Battle, owner: number): number {
  const u = b.byId.get(owner);
  return 1 + 0.25 * (u?.hero?.items.sharp ?? 0);
}

export function buildAt(b: Battle, u: BUnit, dir: Dir, id: BuildId): boolean {
  if (whyNotBuild(b, u, dir, id)) return false;
  const h = u.hero!;
  const def = BUILDS[id];
  const { x, y } = buildSpot(u, dir);
  h.gold -= def.cost;
  h.built++;
  h.buildReady = b.t + BUILD_WAIT;
  const hp = Math.round(def.hp * (h.items.masonry ? 1.3 : 1));
  addBuilding(b, id, u.team, x, y, 1, hp, -1, -1, u.id, def.cost);
  return true;
}

/** Take down one of your own buildings: half what went into it comes back. */
export function clearBuilding(b: Battle, u: BUnit, s: BBuilding) {
  if (s.owner !== u.id || !u.hero) return false;
  u.hero.gold += Math.floor(s.spent / 2);
  s.dead = true;
  b.buildings.delete(s.id);
  b.bAt[idx(b, s.x, s.y)] = -1;
  b.wallVersion++;
  return true;
}

/** A sheep's I J K L: build that way, or (two quick taps at one of your own) clear it. */
function sheepAct(b: Battle, u: BUnit, dir: Dir, id: BuildId) {
  const h = u.hero!;
  const { x, y } = buildSpot(u, dir);
  const there = inside(b, x, y) ? b.buildings.get(b.bAt[idx(b, x, y)]) : undefined;
  const who = h.pilot ?? `ai${u.id}`;
  if (there && !there.dead) {
    if (there.owner !== u.id) {
      if (h.pilot) say(b, there.team === u.team ? "That's another sheep's." : "Something's there.", "info", h.pilot);
      return;
    }
    const tap = b.taps[who];
    if (tap && tap.id === there.id && b.t - tap.t <= TAP_GAP) {
      delete b.taps[who];
      clearBuilding(b, u, there);
      return;
    }
    b.taps[who] = { dir, id: there.id, t: b.t };
    if (h.pilot) say(b, "Tap again to take it down (half back).", "info", h.pilot);
    return;
  }
  if (b.t < h.buildReady) return;
  const why = whyNotBuild(b, u, dir, id);
  if (why) {
    if (h.pilot) say(b, why, "info", h.pilot);
    return;
  }
  buildAt(b, u, dir, id);
}

// --- Moves ---------------------------------------------------------------------------------------

export interface AbilityDef {
  name: string;
  emoji: string;
  cd: number;
  /** The level it opens at. */
  level: number;
  blurb: string;
}

export const ABILITIES: Record<HeroKind, [AbilityDef, AbilityDef | null]> = {
  sheep: [{ name: "Scatter", emoji: "💨", cd: 12, level: 1, blurb: "Dash off quickly, taking half damage for a second." }, null],
  wolf: [
    { name: "Sprint", emoji: "💨", cd: 10, level: 1, blurb: "Run much faster for 2½ seconds." },
    { name: "Howl", emoji: "🌕", cd: 20, level: 4, blurb: "Everyone on your side within 7 tiles strikes 35% harder for 5 seconds." },
  ],
  bear: [
    { name: "Maul", emoji: "🐾", cd: 9, level: 1, blurb: "Your next swipe does 2½ times the damage and stuns." },
    { name: "Roar", emoji: "📢", cd: 22, level: 4, blurb: "Stun every enemy within 3 tiles, and take less damage for 4 seconds." },
  ],
  dragon: [
    { name: "Fire breath", emoji: "🔥", cd: 8, level: 1, blurb: "A cone of fire 5 tiles long the way you face." },
    { name: "Soar", emoji: "🪽", cd: 16, level: 4, blurb: "Fly 6 tiles the way you face, over anything; nothing can strike you in the air." },
  ],
};

/** Use a move (1: Space, 2: E). */
export function castMove(b: Battle, u: BUnit, which: 1 | 2): boolean {
  const h = u.hero;
  if (!h || u.dead || b.t < u.stunUntil) return false;
  const def = ABILITIES[u.kind as HeroKind][which - 1];
  if (!def) return false;
  const level = u.kind === "sheep" ? HUNTER_MAX_LEVEL : h.level;
  if (level < def.level) {
    if (h.pilot) say(b, `${def.name} opens at level ${def.level}.`, "info", h.pilot);
    return false;
  }
  const ready = which === 1 ? h.aReady : h.bReady;
  if (b.t < ready) return false;
  if (which === 1) h.aReady = b.t + def.cd;
  else h.bReady = b.t + def.cd;
  const c = centre(u);
  switch (`${u.kind}${which}`) {
    case "sheep1":
      h.sprintUntil = b.t + 1.6;
      h.dodgeUntil = b.t + 1;
      shot(b, "soar", u.team, c, c, 1);
      break;
    case "wolf1":
      h.sprintUntil = b.t + 2.5;
      break;
    case "wolf2":
      // Everyone on your side near enough to hear it (heroes and fighters) strikes harder for a while.
      for (const o of b.units) if (o.team === u.team && !o.dead && Math.hypot(o.x + o.size / 2 - c.x, o.y + o.size / 2 - c.y) <= 7) o.buffUntil = b.t + 5;
      shot(b, "howl", u.team, c, c, 7);
      break;
    case "bear1":
      h.maulUntil = b.t + 4;
      break;
    case "bear2":
      unitsNear(b, c.x, c.y, 5, (o) => {
        if (o.team !== u.team && !o.dead && gapOf(u, o) <= 3) o.stunUntil = Math.max(o.stunUntil, b.t + 1.1);
      });
      h.guardUntil = b.t + 4;
      shot(b, "roar", u.team, c, c, 3.5);
      break;
    case "dragon1": {
      const fl = Math.hypot(u.fx, u.fy) || 1;
      const [fx, fy] = [u.fx / fl || 0, u.fy / fl || 1];
      const dmg = 110 + 18 * (h.level - 1);
      const inCone = (p: Pt, size: number) => {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const d = Math.hypot(dx, dy);
        if (d - size / 2 > 5.5) return false;
        if (d < 1.5) return true;
        return (dx * fx + dy * fy) / d >= Math.cos((38 * Math.PI) / 180);
      };
      unitsNear(b, c.x, c.y, 8, (o) => {
        if (o.team !== u.team && targetable(b, o) && inCone(centre(o), o.size)) hurt(b, o, dmg, u);
      });
      for (const s of [...b.buildings.values()]) if (s.team !== u.team && targetable(b, s) && inCone(centre(s), s.size)) hurt(b, s, dmg, u);
      shot(b, "breath", u.team, c, { x: c.x + fx * 5.5, y: c.y + fy * 5.5 }, 5.5);
      break;
    }
    case "dragon2": {
      const fl = Math.hypot(u.fx, u.fy) || 1;
      const [fx, fy] = [u.fx / fl || 0, u.fy / fl || 1];
      for (let d = 6; d >= 1; d--) {
        const nx = Math.round(u.x + fx * d);
        const ny = Math.round(u.y + fy * d);
        if (fits(b, u, nx, ny)) {
          u.px = u.x;
          u.py = u.y;
          u.x = nx;
          u.y = ny;
          u.movedAt = b.t;
          u.ready = b.t + 0.3;
          break;
        }
      }
      h.soarUntil = b.t + 0.6;
      shot(b, "soar", u.team, c, centre(u), 1);
      break;
    }
    default:
      return false;
  }
  return true;
}

// --- Each step -----------------------------------------------------------------------------------

/** A hero acts on what's pressed (or what the computer chose). */
function heroAct(b: Battle, u: BUnit, inp: BattleInput) {
  const h = u.hero!;
  if (inp.buy) {
    const why = whyNotBuy(b, u, inp.buy);
    if (why && h.pilot) say(b, why, "info", h.pilot);
    else buy(b, u, inp.buy);
    inp.buy = null;
  }
  if (u.dead) {
    inp.act = null;
    inp.ability = 0;
    inp.recall = false;
    return;
  }
  if (inp.recall) {
    inp.recall = false;
    if (!h.recallAt && !atShop(b, u)) {
      h.recallAt = b.t + RECALL_TIME;
      if (h.pilot) say(b, `Going home in ${RECALL_TIME} s: keep still.`, "info", h.pilot);
    }
  }
  const stunned = b.t < u.stunUntil;
  if (inp.ability) {
    if (!stunned) castMove(b, u, inp.ability);
    inp.ability = 0;
  }
  if (inp.act) {
    if (!stunned) {
      if (u.kind === "sheep") sheepAct(b, u, inp.act, inp.build);
      else aimAt(b, u, inp.act);
    }
    inp.act = null;
  }
  if (inp.move && (inp.move[0] || inp.move[1]) && !stunned && b.t >= u.ready) {
    h.recallAt = 0;
    const [dx, dy] = inp.move;
    if (canStep(b, u, dx, dy)) stepTo(b, u, dx, dy);
    else if (dx && dy && canStep(b, u, dx, 0)) stepTo(b, u, dx, 0);
    else if (dx && dy && canStep(b, u, 0, dy)) stepTo(b, u, 0, dy);
    else {
      // Walking into the other side's building: strike it.
      const s = blockerAt(b, u, dx, dy) ?? (dx && dy ? (blockerAt(b, u, dx, 0) ?? blockerAt(b, u, 0, dy)) : null);
      if (s && u.kind !== "sheep") {
        h.force = s.id;
        h.forceUntil = b.t + 1.5;
      }
      u.fx = dx;
      u.fy = dy;
    }
  }
}

/** A hunter's I J K L: go for whatever's nearest that way. */
function aimAt(b: Battle, u: BUnit, dir: Dir) {
  const h = u.hero!;
  const [dx, dy] = DIRV[dir];
  u.fx = dx;
  u.fy = dy;
  const reach = UNITS[u.kind].range + 1.5;
  const c = centre(u);
  let best: BUnit | BBuilding | null = null;
  let bestD = Infinity;
  const consider = (e: BUnit | BBuilding) => {
    if (e.team === u.team || !targetable(b, e)) return;
    const g = gapOf(u, e);
    if (g > reach) return;
    const p = centre(e);
    const along = (p.x - c.x) * dx + (p.y - c.y) * dy;
    if (along <= 0) return;
    if (g < bestD) {
      bestD = g;
      best = e;
    }
  };
  unitsNear(b, c.x, c.y, reach + 2, consider);
  for (const s of b.buildings.values()) consider(s);
  if (best) {
    h.force = (best as BUnit | BBuilding).id;
    h.forceUntil = b.t + 2;
  }
}

/** A hero's own blows: a hunter's bite (or fire), a sheep's headbutt (when it holds nothing), a sheep's held things. */
function heroStrikes(b: Battle, u: BUnit) {
  const h = u.hero!;
  if (b.t < u.stunUntil || b.t < h.soarUntil) return;
  const def = UNITS[u.kind];
  if (u.kind === "sheep") {
    sheepHeld(b, u);
    if (armedWith(h) > 0) return;
  }
  if (b.t < u.nextAttack) return;
  let target: BUnit | BBuilding | null = null;
  const forced = h.force >= 0 && b.t < h.forceUntil ? entity(b, h.force) : undefined;
  if (forced && targetable(b, forced) && gapOf(u, forced) <= def.range) target = forced;
  if (!target) target = pickTarget(b, u, def.range, "heroes");
  if (target) {
    strike(b, u, target);
    if (target === forced && target.dead) h.force = -1;
  }
}

function sheepHeld(b: Battle, u: BUnit) {
  const h = u.hero!;
  const c = centre(u);
  for (const id of HELD_IDS) {
    const level = h.items[id] ?? 0;
    if (!level || id === "coat") continue;
    if (b.t < (h.itemReady[id] ?? 0)) continue;
    const L = level - 1;
    const hit = (e: BUnit | BBuilding, dmg: number) => hurt(b, e, isUnit(e) ? dmg : dmg * HELD_VS_BUILD, u);
    if (id === "sling") {
      const targets: (BUnit | BBuilding)[] = [];
      for (let n = 0; n < SLING.targets[L]; n++) {
        const t = pickNot(b, u, SLING.range[L], targets);
        if (t) targets.push(t);
      }
      if (!targets.length) {
        h.itemReady[id] = b.t + 0.2;
        continue;
      }
      for (const t of targets) {
        shot(b, "pebble", u.team, c, centre(t));
        hit(t, SLING.dmg[L]);
      }
      h.itemReady[id] = b.t + SLING.cd;
      u.struckAt = b.t;
    } else if (id === "bell") {
      const r = BELL.radius[L];
      const struck: (BUnit | BBuilding)[] = [];
      unitsNear(b, c.x, c.y, r + 2, (o) => {
        if (o.team !== u.team && targetable(b, o) && gapOf(u, o) <= r) struck.push(o);
      });
      for (const s of b.buildings.values()) if (s.team !== u.team && targetable(b, s) && gapOf(u, s) <= r) struck.push(s);
      if (!struck.length) {
        h.itemReady[id] = b.t + 0.2;
        continue;
      }
      for (const o of struck) {
        hit(o, BELL.dmg[L]);
        if (BELL.slow[L] && isUnit(o)) o.slowUntil = b.t + 1;
      }
      shot(b, "ring", u.team, c, c, r + 0.5);
      h.itemReady[id] = b.t + BELL.cd;
    } else if (id === "bees") {
      const near: BUnit[] = [];
      unitsNear(b, c.x, c.y, BEES.range + 2, (o) => {
        if (o.team !== u.team && targetable(b, o) && gapOf(u, o) <= BEES.range) near.push(o);
      });
      if (!near.length) {
        h.itemReady[id] = b.t + 0.25;
        continue;
      }
      near.sort((p, q) => Number(Boolean(q.hero)) - Number(Boolean(p.hero)) || gapOf(u, p) - gapOf(u, q));
      for (let n = 0; n < BEES.bees[L]; n++) {
        const t = near[n % near.length];
        shot(b, "bee", u.team, c, centre(t));
        hit(t, BEES.dmg[L]);
      }
      h.itemReady[id] = b.t + BEES.cd;
    } else if (id === "rod") {
      const first = pickTarget(b, u, ROD.range, "heroes");
      if (!first) {
        h.itemReady[id] = b.t + 0.25;
        continue;
      }
      chainBolt(b, u, first, ROD.dmg[L], ROD.chain[L], ROD.stun[L], (e, d) => hit(e, d));
      h.itemReady[id] = b.t + ROD.cd;
    }
  }
}

/** The best target within reach that isn't one of these already. */
function pickNot(b: Battle, me: BUnit, reach: number, not: (BUnit | BBuilding)[]): BUnit | BBuilding | null {
  let best: BUnit | BBuilding | null = null;
  let bestScore = Infinity;
  const c = centre(me);
  unitsNear(b, c.x, c.y, reach + 2, (o) => {
    if (o.team === me.team || !targetable(b, o) || not.includes(o)) return;
    const g = gapOf(me, o);
    if (g > reach) return;
    const score = g + (o.hero ? 0 : 8);
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  });
  if (best) return best;
  for (const s of b.buildings.values()) {
    if (s.team === me.team || !targetable(b, s) || not.includes(s)) continue;
    const g = gapOf(me, s);
    if (g <= reach && g < bestScore) {
      bestScore = g;
      best = s;
    }
  }
  return best;
}

/** A bolt that jumps from enemy to enemy. */
function chainBolt(b: Battle, from: BUnit | BBuilding, first: BUnit | BBuilding, dmg: number, jumps: number, stun: number, hit: (e: BUnit | BBuilding, dmg: number) => void) {
  const struck: (BUnit | BBuilding)[] = [first];
  let at = first;
  shot(b, "zap", from.team, centre(from), centre(first));
  for (let j = 0; j < jumps; j++) {
    let next: BUnit | null = null;
    let nd = 3.5;
    const p = centre(at);
    unitsNear(b, p.x, p.y, 5, (o) => {
      if (o.team === from.team || !targetable(b, o) || struck.includes(o)) return;
      const g = gapOf(at, o);
      if (g < nd) {
        nd = g;
        next = o;
      }
    });
    if (!next) break;
    shot(b, "zap", from.team, p, centre(next));
    struck.push(next);
    at = next;
  }
  for (const e of struck) {
    hit(e, dmg);
    if (stun && isUnit(e)) e.stunUntil = Math.max(e.stunUntil, b.t + stun);
  }
}

/** A fighter (not a hero): go down its lane, and fight what it meets. */
function fighterStep(b: Battle, u: BUnit, random: () => number) {
  if (b.t < u.stunUntil) return;
  const def = UNITS[u.kind];
  let target = u.target >= 0 ? entity(b, u.target) : undefined;
  if (target && (!targetable(b, target) || gapOf(u, target) > AGGRO + 2)) target = undefined;
  if (!target || b.t >= u.retargetAt) {
    u.retargetAt = b.t + 0.4 + random() * 0.2;
    const near = pickTarget(b, u, AGGRO, "fighters");
    if (near && (!target || gapOf(u, near) + 0.5 < gapOf(u, target))) target = near;
  }
  u.target = target ? target.id : -1;
  if (target && gapOf(u, target) <= def.range) {
    if (b.t >= u.nextAttack) strike(b, u, target);
    return;
  }
  if (b.t < u.ready) return;
  if (target) {
    // Toward it, round anything in the way.
    const p = centre(target);
    let best: [number, number] | null = null;
    let bestD = gapOf(u, target);
    for (const [dx, dy] of DIR8) {
      if (!canStep(b, u, dx, dy)) continue;
      const d = gapOf({ x: u.x + dx, y: u.y + dy, size: u.size }, target) + (dx && dy ? 0.05 : 0);
      if (d < bestD - 0.01) {
        bestD = d;
        best = [dx, dy];
      }
    }
    if (best) {
      stepTo(b, u, best[0], best[1]);
      return;
    }
    // Stuck: break what's in the way, or follow the lane.
    const sx = Math.sign(Math.round(p.x - (u.x + 0.5)));
    const sy = Math.sign(Math.round(p.y - (u.y + 0.5)));
    const wall = blockerAt(b, u, sx, sy);
    if (wall) {
      u.target = wall.id;
      return;
    }
  }
  // Down the lane: the next tile nearer the other side's core (a little extra for crowded tiles).
  const field = b.fields[u.team][u.lane];
  if (!field) return;
  const here = field[idx(b, u.x, u.y)];
  let best: { dx: number; dy: number; v: number; wall: BBuilding | null } | null = null;
  for (const [dx, dy] of DIR8) {
    const nx = u.x + dx;
    const ny = u.y + dy;
    if (!inside(b, nx, ny)) continue;
    const v = field[idx(b, nx, ny)];
    if (v === Infinity) continue;
    const ok = canStep(b, u, dx, dy);
    const wall = ok ? null : blockerAt(b, u, dx, dy);
    if (!ok && !wall) continue;
    const score = v + crowd(b, nx, ny) * 0.6 + random() * 0.3;
    if (!best || score < best.v) best = { dx, dy, v: score, wall };
  }
  if (!best || field[idx(b, u.x + best.dx, u.y + best.dy)] > here + 2) return;
  if (best.wall) {
    u.target = best.wall.id;
    return;
  }
  stepTo(b, u, best.dx, best.dy);
}

function crowd(b: Battle, x: number, y: number): number {
  let n = 0;
  const cell = b.grid[Math.floor(y / CELL) * b.gridW + Math.floor(x / CELL)];
  if (!cell) return 0;
  for (const i of cell) {
    const o = b.units[i];
    if (!o.dead && x >= o.x && y >= o.y && x < o.x + o.size && y < o.y + o.size) n++;
  }
  return n;
}

/** Towers (the bases' and the sheep's) shoot. */
function buildingStrikes(b: Battle) {
  for (const s of b.buildings.values()) {
    if (s.dead || b.t < s.nextAttack) continue;
    if (s.kind === "tower") {
      let target: BUnit | BBuilding | null | undefined = s.target >= 0 ? entity(b, s.target) : undefined;
      if (target && (!targetable(b, target) || gapOf(s, target) > STRUCT.tower.range)) target = undefined;
      // A hero that strikes a hero under a tower gets the tower's attention.
      const angry = pickTarget(b, s, STRUCT.tower.range, "towers");
      if (angry && isUnit(angry) && angry.hero && angry.hero.aggroAt > b.t - 2) target = angry;
      if (!target) target = angry;
      s.target = target ? target.id : -1;
      if (!target) {
        s.nextAttack = b.t + 0.2;
        continue;
      }
      shot(b, s.team === FLOCK ? "pebble" : "bolt", s.team, centre(s), centre(target));
      hurt(b, target, STRUCT.tower.dmg, s);
      s.nextAttack = b.t + STRUCT.tower.cd;
      s.struckAt = b.t;
      continue;
    }
    const tw = isSheepBuilt(s) ? BUILDS[s.kind as BuildId].tower : undefined;
    if (!tw) continue;
    const boost = towerBoost(b, s.owner);
    const target = pickTarget(b, s, tw.range, "heroes");
    if (!target) {
      s.nextAttack = b.t + 0.25;
      continue;
    }
    const hit = (e: BUnit | BBuilding, d: number) => hurt(b, e, isUnit(e) ? d : d * HELD_VS_BUILD, s);
    if (tw.chain) chainBolt(b, s, target, tw.dmg * boost, tw.chain, tw.stun ?? 0, hit);
    else if (tw.bees) {
      const near: BUnit[] = [];
      const c = centre(s);
      unitsNear(b, c.x, c.y, tw.range + 2, (o) => {
        if (o.team !== s.team && targetable(b, o) && gapOf(s, o) <= tw.range) near.push(o);
      });
      const pool = near.length ? near : [target];
      for (let n = 0; n < tw.bees; n++) {
        const t = pool[n % pool.length];
        shot(b, "bee", s.team, c, centre(t));
        hit(t, tw.dmg * boost);
      }
    } else {
      shot(b, tw.shot, s.team, centre(s), centre(target));
      hit(target, tw.dmg * boost);
    }
    s.nextAttack = b.t + tw.cd;
    s.struckAt = b.t;
  }
}

/** How many times the usual wave a map's pens send (fewer lanes, bigger waves). */
const waveSize = (b: Battle) => Math.min(2, 3 / b.lanes.length);

/** A wave from each side's pens. */
function sendWave(b: Battle) {
  b.wave++;
  const grow = Math.min(WAVE_MOST, 1 + WAVE_GROWTH * (b.wave - 1));
  if (b.units.length > 260) return;
  for (const s of [...b.buildings.values()]) {
    if (s.kind !== "pen" || s.dead) continue;
    const team = s.team;
    const w = WAVE[team];
    // Every map sends about as many fighters a minute: fewer lanes, bigger waves.
    const size = waveSize(b);
    const kinds: MinionKind[] = [...Array(Math.round(3 * size)).fill(w.melee), ...Array(Math.round(2 * size)).fill(w.ranged)];
    if (b.wave % 3 === 0) kinds.push(...Array(Math.round(size)).fill(w.siege));
    const path = b.lanes[s.lane];
    const at = laneAt(path, team === FLOCK ? BASE_R + 1 : path.total - BASE_R - 1);
    // Their pen in this lane is down: these come stronger.
    const mega = [...b.buildings.values()].some((o) => o.kind === "pen" && o.team !== team && o.lane === s.lane && o.dead) ? MEGA : 1;
    kinds.forEach((k, n) => {
      const u = makeUnit(b, k, team, 0, 0, s.lane);
      const spot = spawnSpot(b, u, at, n);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.maxHp = u.hp = Math.round(UNITS[k].hp * grow * mega);
      u.dmg = UNITS[k].dmg * grow * mega;
      u.ready = b.t + n * 0.15;
    });
  }
}

/**
 * Move the game on by `dt` seconds. Each person's input is by their pilot
 * id ("me" on your own); everyone else is the computer.
 */
export function stepBattle(b: Battle, dt: number, inputs: Record<string, BattleInput>, random: () => number): Battle {
  if (b.over) return b;
  let left = dt;
  while (left > 1e-6 && !b.over) {
    const step = Math.min(0.05, left);
    left -= step;
    tick(b, step, inputs, random);
  }
  return b;
}

function tick(b: Battle, dt: number, inputs: Record<string, BattleInput>, random: () => number) {
  b.t += dt;
  rebuildGrid(b);
  if (b.wallVersion !== b.fieldsVersion && b.t - b.fieldsAt > 0.75) refreshFields(b);
  if (b.t >= b.nextWave) {
    sendWave(b);
    if (b.wave === 1) say(b, "The first waves are out!", "info");
    b.nextWave += WAVE_EVERY;
  }
  // Gold all the time (and from clover).
  for (const u of b.units) {
    const h = u.hero;
    if (!h) continue;
    const g = (GOLD_RATE[u.team] + 0.5 * (h.items.luck ?? 0)) * dt;
    h.gold += g;
    h.earned += g;
    if (!u.dead && h.items.luck) u.hp = Math.min(u.maxHp, u.hp + 2 * h.items.luck * dt);
    if (!u.dead && u.kind === "sheep") u.hp = Math.min(u.maxHp, u.hp + 1.5 * dt);
  }
  for (const s of b.buildings.values()) {
    const earns = isSheepBuilt(s) ? BUILDS[s.kind as BuildId].earns : undefined;
    const owner = earns ? b.byId.get(s.owner)?.hero : undefined;
    if (earns && owner) {
      owner.gold += earns * dt;
      owner.earned += earns * dt;
    }
  }
  // Heroes: come back, go home, act, strike.
  for (const u of b.units) {
    const h = u.hero;
    if (!h) continue;
    if (u.dead) {
      if (b.t >= h.respawnAt) {
        u.dead = false;
        u.hp = u.maxHp;
        u.stunUntil = 0;
        u.slowUntil = 0;
        const spot = spawnSpot(b, u, b.fountains[u.team]);
        u.x = u.px = spot.x;
        u.y = u.py = spot.y;
        u.movedAt = b.t;
        u.ready = b.t;
        if (h.pilot) say(b, "You're back.", "info", h.pilot);
      }
    }
    if (!u.dead && h.recallAt && b.t >= h.recallAt) {
      h.recallAt = 0;
      const spot = spawnSpot(b, u, b.fountains[u.team]);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.movedAt = b.t;
      shot(b, "heal", u.team, centre(u), centre(u), 1);
    }
    // A person's hero with nothing pressed yet stands still; the computer plays the rest.
    const inp = h.pilot ? (inputs[h.pilot] ?? noInput()) : thinkHero(b, u, random);
    heroAct(b, u, inp);
    if (!u.dead) heroStrikes(b, u);
  }
  // Fighters.
  for (const u of b.units) if (!u.hero && !u.dead) fighterStep(b, u, random);
  buildingStrikes(b);
  // Fountains.
  for (const team of [FLOCK, FANGS] as Team[]) {
    const f = b.fountains[team];
    unitsNear(b, f.x, f.y, FOUNTAIN_R + 2, (o) => {
      if (o.dead || Math.hypot(o.x + o.size / 2 - f.x, o.y + o.size / 2 - f.y) > FOUNTAIN_R + o.size / 2) return;
      if (o.team === team) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08 * dt);
      else hurt(b, o, 300 * dt, null);
    });
  }
  // Fallen fighters go.
  if (b.units.some((u) => u.dead && !u.hero)) b.units = b.units.filter((u) => !u.dead || u.hero);
  if (b.shots.length) b.shots = b.shots.filter((s) => b.t - s.at < 0.6);
  if (!b.over && b.t >= b.length) timeUp(b);
}

/** Time's up: the side with more of its base standing wins (the core counts most). */
export function standing(b: Battle, team: Team): number {
  let n = 0;
  for (const s of b.buildings.values()) {
    if (s.team !== team || isSheepBuilt(s) || s.dead) continue;
    if (s.kind === "core") n += 6 * (s.hp / s.maxHp);
    else if (s.kind === "pen") n += 2;
    else n += 1 + s.hp / s.maxHp;
  }
  return n;
}

function timeUp(b: Battle) {
  const [a, z] = [standing(b, FLOCK), standing(b, FANGS)];
  if (Math.abs(a - z) < 0.5) finish(b, null, "Time's up: too close to call. A draw!");
  else {
    const w: Team = a > z ? FLOCK : FANGS;
    finish(b, w, `Time's up: ${SIDE_NAME[w]} have more of their base standing, and win.`);
  }
}

// --- The computer's heroes -----------------------------------------------------------------------

const PLANS: Record<HeroAI["style"], ItemId[]> = {
  sling: ["sling", "wool", "sling", "luck", "sling", "rod", "wool", "rod", "wool", "rod", "coat", "wool", "coat", "hooves", "wool", "coat", "hooves", "luck", "luck", "sharp"],
  bell: ["bell", "wool", "sling", "bell", "wool", "bell", "coat", "wool", "coat", "sling", "wool", "coat", "sling", "hooves", "wool", "luck", "hooves", "luck"],
  builder: ["sling", "masonry", "sharp", "wool", "apiary", "sharp", "sling", "tesla", "wool", "sharp", "sling", "wool", "rod", "rod", "rod", "wool"],
  hunter: ["fangs", "hide", "fangs", "moon", "hide", "paws", "fangs", "hide", "moon", "paws"],
};

function aiOf(b: Battle, u: BUnit): HeroAI {
  const h = u.hero!;
  if (!h.ai) {
    const mates = b.units.filter((o) => o.hero && o.team === u.team);
    const nth = mates.indexOf(u);
    const style: HeroAI["style"] = u.kind === "sheep" ? (["sling", "builder", "bell", "sling", "builder"] as const)[nth % 5] : "hunter";
    h.ai = { input: noInput(), thinkAt: 0, goal: -1, field: null, fieldGoal: -1, fieldAt: -9, plan: PLANS[style], step: 0, style, retreating: false };
  }
  return h.ai;
}

/** The furthest of a side's fighters down a lane (null: none). */
function frontOf(b: Battle, team: Team, lane: number): BUnit | null {
  const field = b.fields[team][lane];
  let best: BUnit | null = null;
  let bestV = Infinity;
  for (const u of b.units) {
    if (u.hero || u.dead || u.team !== team || u.lane !== lane) continue;
    const v = field[idx(b, u.x, u.y)];
    if (v < bestV) {
      bestV = v;
      best = u;
    }
  }
  return best;
}

/** Walk back along a lane from a tile: toward your own core, `steps` tiles. */
function backFrom(b: Battle, team: Team, lane: number, k: number, steps: number): number {
  const home = b.fields[1 - team][lane];
  let at = k;
  for (let s = 0; s < steps; s++) {
    const x = at % b.w;
    const y = (at - x) / b.w;
    let best = at;
    for (const [dx, dy] of DIR8) {
      if (!inside(b, x + dx, y + dy)) continue;
      const n = idx(b, x + dx, y + dy);
      if (home[n] < home[best]) best = n;
    }
    if (best === at) break;
    at = best;
  }
  return at;
}

/** Would this spot be under one of the other side's towers with none of your fighters there to take the shots? */
function towerDanger(b: Battle, u: BUnit, x: number, y: number): BBuilding | null {
  const me = { x, y, size: u.size };
  for (const s of b.buildings.values()) {
    if (s.dead || s.team === u.team || s.kind !== "tower") continue;
    if (gapOf(me, s) > STRUCT.tower.range + 0.6) continue;
    let cover = 0;
    const c = centre(s);
    unitsNear(b, c.x, c.y, STRUCT.tower.range + 1, (o) => {
      if (o !== u && !o.dead && o.team === u.team && gapOf(o, s) <= STRUCT.tower.range) cover += o.hero ? 1.5 : 1;
    });
    if (cover < 2 || s.hp / s.maxHp > 0.15 + 0.1 * cover) {
      if (cover >= 2 && s.hp / s.maxHp < 0.5) continue;
      if (cover >= 3) continue;
      return s;
    }
  }
  return null;
}

/** The computer decides what a hero does next. */
function thinkHero(b: Battle, u: BUnit, random: () => number): BattleInput {
  const ai = aiOf(b, u);
  const inp = ai.input;
  if (b.t < ai.thinkAt) {
    // Keep going the way it was (re-aimed each step along its way).
    if (ai.field && !u.dead) inp.move = nextStep(b, u, ai.field);
    return inp;
  }
  ai.thinkAt = b.t + 0.25 + random() * 0.1;
  const h = u.hero!;
  inp.move = null;
  if (u.dead) {
    shopFor(b, u, ai, inp);
    return inp;
  }
  const foe = (1 - u.team) as Team;
  const hpr = u.hp / u.maxHp;
  const c = centre(u);
  const home = atShop(b, u);
  // Shopping (one thing a think) and healing at home.
  if (home) shopFor(b, u, ai, inp);
  if (home && hpr < 0.9 && !ai.retreating) ai.retreating = true;
  if (ai.retreating && home && hpr >= 0.9) ai.retreating = false;
  if (!ai.retreating && (hpr < 0.3 || (hpr < 0.45 && enemyHeroesNear(b, u, 6) > 0))) ai.retreating = true;
  // Enough gold for the next thing: go and buy it when it's quiet.
  const next = ai.plan[ai.step];
  const nextCost = next ? (ITEMS[next].costs[h.items[next] ?? 0] ?? Infinity) : Infinity;
  if (!ai.retreating && !home && h.gold >= nextCost + (u.kind === "sheep" ? 0 : 150) && enemyHeroesNear(b, u, 8) === 0 && (hpr < 0.75 || h.gold >= nextCost + 250)) ai.retreating = true;

  if (ai.retreating) {
    const danger = enemyHeroesNear(b, u, 5);
    if (danger) escapeMove(b, u, inp);
    if (!home && !h.recallAt && !danger && !anyEnemyNear(b, u, 5)) {
      inp.recall = true;
      return inp;
    }
    if (h.recallAt) return inp;
    goTo(b, u, ai, idx(b, Math.floor(b.fountains[u.team].x), Math.floor(b.fountains[u.team].y)));
    inp.move = ai.field ? nextStep(b, u, ai.field) : null;
    return inp;
  }

  // A sheep keeps hunters at arm's length: step back from one right beside it (dashing off if it's hurt).
  if (u.kind === "sheep") {
    let threat: BUnit | null = null;
    for (const o of b.units) if (o.hero && !o.dead && o.team !== u.team && gapOf(u, o) <= 1.5 && (!threat || gapOf(u, o) < gapOf(u, threat))) threat = o;
    if (threat) {
      if (hpr < 0.6 && b.t >= h.aReady) inp.ability = 1;
      const tc = centre(threat);
      const away = idx(b, clamp(Math.round(c.x + Math.sign(c.x - tc.x) * 4), 1, b.w - 2), clamp(Math.round(c.y + Math.sign(c.y - tc.y) * 4), 1, b.h - 2));
      goTo(b, u, ai, b.land[away] ? backFrom(b, u.team, h.lane, idx(b, u.x, u.y), 4) : away);
      inp.move = ai.field ? nextStep(b, u, ai.field) : null;
      return inp;
    }
  }
  // A hero worth fighting?
  const prey = preyFor(b, u, hpr);
  if (prey) {
    fightMoves(b, u, prey, inp);
    const pc = centre(prey);
    const want = u.kind === "sheep" ? Math.max(1.5, heldReach(u) - 1) : UNITS[u.kind].range;
    const g = gapOf(u, prey);
    if (u.kind === "sheep" && g < want - 1.5) {
      // Too close for a sheep: back off a little.
      const away = idx(b, clamp(Math.round(c.x + (c.x - pc.x) * 2), 1, b.w - 2), clamp(Math.round(c.y + (c.y - pc.y) * 2), 1, b.h - 2));
      goTo(b, u, ai, away);
    } else if (g > want) goTo(b, u, ai, idx(b, Math.floor(pc.x), Math.floor(pc.y)));
    else {
      ai.field = null;
      return inp;
    }
    inp.move = ai.field ? nextStep(b, u, ai.field) : null;
    return inp;
  }

  // Home under attack: back to defend it (going home with H if it's far).
  const defend = defendGoal(b, u);
  if (defend) {
    const dx = (defend.goal % b.w) - u.x;
    const dy = Math.floor(defend.goal / b.w) - u.y;
    if (defend.home && Math.hypot(dx, dy) > 28 && !h.recallAt && !anyEnemyNear(b, u, 6)) {
      inp.recall = true;
      return inp;
    }
    if (h.recallAt) return inp;
    if (u.kind === "sheep") aiBuild(b, u, ai, inp, foe);
    goTo(b, u, ai, defend.goal);
    inp.move = ai.field ? nextStep(b, u, ai.field) : null;
    return inp;
  }
  // Lane: with the front of your fighters (a sheep a little behind), clear of the other side's towers.
  // Later on the side's heroes group up and push one lane together.
  const lane = pushLane(b, u.team) ?? h.lane;
  const front = frontOf(b, u.team, lane);
  let goal: number;
  if (front) {
    const fk = idx(b, front.x, front.y);
    goal = u.kind === "sheep" ? backFrom(b, u.team, lane, fk, 3) : fk;
  } else {
    // No fighters out: wait by your furthest tower in the lane.
    const towers = [...b.buildings.values()].filter((s) => s.team === u.team && !s.dead && s.kind === "tower" && s.lane === lane).sort((p, q) => p.tier - q.tier);
    const t = towers[0] ?? [...b.buildings.values()].find((s) => s.team === u.team && s.kind === "core")!;
    const p = laneAt(b.lanes[lane], u.team === FLOCK ? distAlong(b, lane, t) + 3 : distAlong(b, lane, t) - 3);
    goal = idx(b, clamp(Math.floor(p.x), 1, b.w - 2), clamp(Math.floor(p.y), 1, b.h - 2));
  }
  // Not under their towers without cover.
  for (let n = 0; n < 14; n++) {
    const gx = goal % b.w;
    const gy = (goal - gx) / b.w;
    if (!towerDanger(b, u, gx, gy)) break;
    goal = backFrom(b, u.team, lane, goal, 2);
  }
  if (towerDanger(b, u, u.x, u.y)) goal = backFrom(b, u.team, lane, idx(b, u.x, u.y), 6);
  // Sheep build towers near the front (builders most of all).
  if (u.kind === "sheep") aiBuild(b, u, ai, inp, foe);
  goTo(b, u, ai, goal);
  inp.move = ai.field ? nextStep(b, u, ai.field) : null;
  return inp;
}

/**
 * A building of ours under attack that this hero should go and defend: the
 * pens, the core's towers and the core itself call everyone home; a lane's
 * towers call that lane's heroes. The goal is the enemy nearest it.
 */
function defendGoal(b: Battle, u: BUnit): { goal: number; home: boolean } | null {
  const h = u.hero!;
  const lane = pushLane(b, u.team) ?? h.lane;
  let best: { goal: number; home: boolean; tier: number } | null = null;
  for (const s of b.buildings.values()) {
    if (s.dead || s.team !== u.team || isSheepBuilt(s) || !vulnerable(b, s)) continue;
    const home = s.tier >= TIER.pen;
    // An outer tower calls its own lane's heroes; an inner one in trouble, everyone.
    if (!home && s.lane !== lane && !(s.tier === TIER.inner && s.hp / s.maxHp < 0.6)) continue;
    if (best && best.tier >= s.tier) continue;
    let foe: BUnit | null = null;
    let fg = 8;
    const c = centre(s);
    unitsNear(b, c.x, c.y, 10, (o) => {
      if (o.dead || o.team === u.team) return;
      const g = gapOf(o, s);
      if (g < fg) {
        fg = g;
        foe = o;
      }
    });
    // A lane tower needs help once it's being hurt.
    if (!foe || (!home && s.hp / s.maxHp > 0.85)) continue;
    const f = foe as BUnit;
    best = { goal: idx(b, f.x, f.y), home, tier: s.tier };
  }
  return best ? { goal: best.goal, home: best.home } : null;
}

/** After the first few minutes, the lane a side's computer heroes push together (null: each keeps to its own). The pack hunts together early; the flock waits till it's strong. */
const PUSH_AFTER: Record<Team, number> = { 0: 480, 1: 240 };
const pushPlans = new WeakMap<Battle, [{ lane: number; until: number } | null, { lane: number; until: number } | null]>();
function pushLane(b: Battle, team: Team): number | null {
  if (b.t < PUSH_AFTER[team] || b.lanes.length === 1) return null;
  const plans = pushPlans.get(b) ?? [null, null];
  pushPlans.set(b, plans);
  const plan = plans[team];
  if (plan && b.t < plan.until) return plan.lane;
  // The lane where the other side has least left standing (and where our fighters are furthest along).
  const foe = (1 - team) as Team;
  let best = 0;
  let bestScore = Infinity;
  b.lanes.forEach((_, li) => {
    const left = [...b.buildings.values()].filter((s) => s.team === foe && s.lane === li && !s.dead && !isSheepBuilt(s)).length;
    const front = frontOf(b, team, li);
    const along = front ? b.fields[team][li][idx(b, front.x, front.y)] / 100 : 1;
    const score = left * 2 + along;
    if (score < bestScore) {
      bestScore = score;
      best = li;
    }
  });
  plans[team] = { lane: best, until: b.t + 45 };
  return best;
}

function distAlong(b: Battle, lane: number, s: { x: number; y: number; size: number }): number {
  const p = b.lanes[lane];
  const c = centre(s);
  let best = 0;
  let bd = Infinity;
  p.pts.forEach((q, i) => {
    const d = Math.hypot(q.x - c.x, q.y - c.y);
    if (d < bd) {
      bd = d;
      best = p.len[i];
    }
  });
  return best;
}

function heldReach(u: BUnit): number {
  const h = u.hero!;
  let r = 0.5;
  if (h.items.sling) r = Math.max(r, SLING.range[h.items.sling - 1]);
  if (h.items.rod) r = Math.max(r, ROD.range);
  if (h.items.bees) r = Math.max(r, BEES.range - 1);
  if (h.items.bell) r = Math.max(r, BELL.radius[h.items.bell - 1]);
  return r;
}

function enemyHeroesNear(b: Battle, u: BUnit, r: number): number {
  let n = 0;
  for (const o of b.units) if (o.hero && !o.dead && o.team !== u.team && gapOf(u, o) <= r) n++;
  return n;
}

function anyEnemyNear(b: Battle, u: BUnit, r: number): boolean {
  let any = false;
  const c = centre(u);
  unitsNear(b, c.x, c.y, r + 1, (o) => {
    if (!o.dead && o.team !== u.team && gapOf(u, o) <= r) any = true;
  });
  return any || towerDanger(b, u, u.x, u.y) !== null;
}

/** An enemy hero this one should go for (null: none, or not worth it). */
function preyFor(b: Battle, u: BUnit, hpr: number): BUnit | null {
  if (hpr < 0.45) return null;
  const sheep = u.kind === "sheep";
  // A sheep with nothing to fight with keeps out of it.
  if (sheep && armedWith(u.hero!) === 0) return null;
  let best: BUnit | null = null;
  let bestScore = Infinity;
  for (const o of b.units) {
    if (!o.hero || o.dead || o.team === u.team || b.t < o.hero.soarUntil) continue;
    const g = gapOf(u, o);
    if (g > (sheep ? 6 : 7)) continue;
    if (towerDanger(b, u, o.x, o.y) && o.hp / o.maxHp > 0.25) continue;
    const mates = b.units.filter((m) => m.hero && !m.dead && m.team === u.team && gapOf(m, o) <= 8).length;
    const theirs = b.units.filter((m) => m.hero && !m.dead && m.team === o.team && gapOf(m, o) <= 8).length;
    const mine = u.hp * heroDamage(b, u) * (sheep ? 1.2 + 1.5 * armedWith(u.hero!) : 1);
    const them = o.hp * heroDamage(b, o) * (o.kind === "sheep" ? 1.2 + 1.5 * armedWith(o.hero!) : 1);
    if (mates < theirs && mine < them * 1.2) continue;
    if (mates === theirs && mine < them * 0.75) continue;
    const score = g + (o.hp / o.maxHp) * 4;
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  }
  return best;
}

/** Moves the computer uses in a fight. */
function fightMoves(b: Battle, u: BUnit, prey: BUnit, inp: BattleInput) {
  const h = u.hero!;
  const g = gapOf(u, prey);
  const pc = centre(prey);
  const c = centre(u);
  if (u.kind === "wolf") {
    if (b.t >= h.aReady && g > 1.5 && g < 6) inp.ability = 1;
    else if (h.level >= 4 && b.t >= h.bReady && g < 3) inp.ability = 2;
  } else if (u.kind === "bear") {
    if (b.t >= h.aReady && g < 1.5) inp.ability = 1;
    else if (h.level >= 4 && b.t >= h.bReady && g < 2.5) inp.ability = 2;
  } else if (u.kind === "dragon") {
    if (b.t >= h.aReady && g < 4.5) {
      u.fx = Math.sign(Math.round(pc.x - c.x));
      u.fy = Math.sign(Math.round(pc.y - c.y));
      inp.ability = 1;
    }
  }
}

/** Running away: the quick move if there is one. */
function escapeMove(b: Battle, u: BUnit, inp: BattleInput) {
  const h = u.hero!;
  if (b.t < h.aReady) return;
  if (u.kind === "sheep" || u.kind === "wolf") inp.ability = 1;
  else if (u.kind === "dragon" && h.level >= 4 && b.t >= h.bReady) {
    const f = b.fountains[u.team];
    u.fx = Math.sign(Math.round(f.x - u.x));
    u.fy = Math.sign(Math.round(f.y - u.y));
    inp.ability = 2;
  } else if (u.kind === "bear" && h.level >= 4 && b.t >= h.bReady) inp.ability = 2;
}

/** Buy the next thing on the plan, if there's gold for it. */
function shopFor(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput) {
  const h = u.hero!;
  if (!atShop(b, u)) return;
  for (let guard = 0; guard < 4 && ai.step < ai.plan.length; guard++) {
    const item = ai.plan[ai.step];
    const level = h.items[item] ?? 0;
    if (level >= ITEMS[item].costs.length || (ITEMS[item].group === "held" && level === 0 && heldCount(h) >= HELD_MAX)) {
      ai.step++;
      continue;
    }
    if (h.gold >= ITEMS[item].costs[level]) {
      inp.buy = item;
      ai.step++;
    }
    return;
  }
}

/** A computer sheep puts up a tower now and then (a builder, often): by its own side's towers, or where the fighting is. In front of its towers, with the other side's fighters coming, it fences the lane. */
function aiBuild(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, foe: Team) {
  const h = u.hero!;
  if (b.t < h.buildReady) return;
  if (aiFence(b, u, ai, inp, foe)) return;
  const mine = [...b.buildings.values()].filter((s) => s.owner === u.id && isTowerBuild(s.kind as BuildId));
  const kind: BuildId = h.items.tesla ? "zapper" : h.items.apiary ? "beehive" : "slingtower";
  const cost = BUILDS[kind].cost;
  const builder = ai.style === "builder";
  if (mine.length >= (builder ? 5 : 1) || h.gold < cost + (builder ? 0 : 150)) return;
  // Spread out, and only where it helps.
  if (mine.some((s) => gapOf(u, s) < 2.5)) return;
  const byOurs = [...b.buildings.values()].some((s) => s.team === u.team && s.kind === "tower" && !s.dead && gapOf(u, s) < 7);
  if (!byOurs && !anyEnemyNear(b, u, 9) && !b.units.some((o) => o.team === foe && !o.dead && gapOf(u, o) < 12)) return;
  for (const dir of DIRS) {
    const { x, y } = buildSpot(u, dir);
    if (!inside(b, x, y) || b.laneDist[idx(b, x, y)] < 1.2) continue;
    if (!whyNotBuild(b, u, dir, kind)) {
      inp.act = dir;
      inp.build = kind;
      return;
    }
  }
}

/** Hay fences across the lane between our tower and their fighters (they stop to break them while the tower shoots). */
function aiFence(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, foe: Team): boolean {
  const h = u.hero!;
  const fences = [...b.buildings.values()].filter((s) => s.owner === u.id && !isTowerBuild(s.kind as BuildId)).length;
  if (fences >= (ai.style === "builder" ? 14 : 5) || h.gold < BUILDS.hay.cost + (ai.style === "builder" ? 0 : 60)) return false;
  const tower = [...b.buildings.values()].find((s) => s.team === u.team && !s.dead && (s.kind === "tower" || isTowerBuild(s.kind as BuildId)) && gapOf(u, s) < 6);
  if (!tower) return false;
  // A few fences by each tower is plenty.
  if ([...b.buildings.values()].filter((s) => s.team === u.team && isSheepBuilt(s) && !isTowerBuild(s.kind) && gapOf(s, tower) < 6).length >= 4) return false;
  let coming = false;
  unitsNear(b, u.x, u.y, 12, (o) => {
    if (!o.dead && o.team === foe && gapOf(u, o) < 12 && gapOf(u, o) > 2) coming = true;
  });
  if (!coming) return false;
  // Toward them along the lane: the spot nearest their core that's on a lane.
  const lane = h.lane;
  const field = b.fields[u.team][lane];
  let best: Dir | null = null;
  let bestV = field[idx(b, u.x, u.y)];
  for (const dir of DIRS) {
    const { x, y } = buildSpot(u, dir);
    if (!inside(b, x, y) || b.laneOf[idx(b, x, y)] < 0) continue;
    const v = field[idx(b, x, y)];
    if (v < bestV && !whyNotBuild(b, u, dir, "hay")) {
      bestV = v;
      best = dir;
    }
  }
  if (!best) return false;
  inp.act = best;
  inp.build = "hay";
  return true;
}

/** Head for a goal (the way round is worked out again now and then). */
function goTo(b: Battle, u: BUnit, ai: HeroAI, goal: number) {
  const gx = goal % b.w;
  const gy = (goal - gx) / b.w;
  const ox = ai.fieldGoal % b.w;
  const oy = (ai.fieldGoal - ox) / b.w;
  if (ai.field && ai.fieldGoal >= 0 && Math.hypot(gx - ox, gy - oy) <= 2 && b.t - ai.fieldAt < 1.5) return;
  ai.field = fieldTo(b, u, goal, Math.max(40, 2.2 * Math.hypot(gx - u.x, gy - u.y) + 24));
  ai.fieldGoal = goal;
  ai.fieldAt = b.t;
}

/** The next step along a field (or a strike at a wall in the way). */
function nextStep(b: Battle, u: BUnit, field: Float64Array): [number, number] | null {
  const here = field[idx(b, u.x, u.y)];
  if (here === 0) return null;
  let best: [number, number] | null = null;
  let bestV = here === Infinity ? Infinity : here - 0.01;
  let wall: BBuilding | null = null;
  for (const [dx, dy] of DIR8) {
    const nx = u.x + dx;
    const ny = u.y + dy;
    if (!inside(b, nx, ny)) continue;
    const v = field[idx(b, nx, ny)];
    if (v >= bestV) continue;
    if (canStep(b, u, dx, dy)) {
      bestV = v;
      best = [dx, dy];
      wall = null;
    } else {
      const s = blockerAt(b, u, dx, dy);
      if (s && v < bestV) {
        bestV = v;
        best = [dx, dy];
        wall = s;
      }
    }
  }
  if (wall && u.hero) {
    u.hero.force = wall.id;
    u.hero.forceUntil = b.t + 1;
    return null;
  }
  return best;
}

// --- Scores, and who's who -----------------------------------------------------------------------

/** The hero a person plays ("me" on your own). */
export function heroOf(b: Battle, pilot = "me"): (BUnit & { hero: HeroState }) | null {
  return (b.units.find((u) => isHero(u) && u.hero.pilot === pilot) as (BUnit & { hero: HeroState }) | undefined) ?? null;
}

export const heroesOf = (b: Battle, team: Team) => b.units.filter((u): u is BUnit & { hero: HeroState } => isHero(u) && u.team === team);

/** How hard it was: more with fewer heroes on your side than theirs. */
export function battleOdds(b: Battle, team: Team): number {
  const mine = heroesOf(b, team).length || 1;
  const theirs = heroesOf(b, (1 - team) as Team).length || 1;
  return clamp(Math.pow(theirs / mine, 0.7), 0.5, 2);
}

/** A person's score: about 10 for a decent game (times the odds). */
export function battleScore(b: Battle, pilot = "me"): number {
  const u = heroOf(b, pilot);
  if (!u) return 0;
  const h = u.hero;
  const won = b.over && b.winner === u.team;
  const draw = b.over && b.winner === null;
  const raw = h.kills * 1.5 + h.assists * 0.75 + h.earned / 500 + h.structures + (won ? 4 : draw ? 1.5 : 0);
  return Math.round(raw * battleOdds(b, u.team));
}

export const timeLeft = (b: Battle) => Math.max(0, b.length - b.t);

// --- Online: snapshots ---------------------------------------------------------------------------

/** What the host sends the others a few times a second. */
export interface BattleSnapshot {
  t: number;
  over: boolean;
  winner: Team | null;
  wave: number;
  nextWave: number;
  kills: [number, number];
  /** Every unit: id, kind, team, x, y, px, py, movedAt, hp, maxHp, dead, fx, fy, struckAt, stunUntil, lane, buffUntil, slowUntil. */
  units: number[][];
  /** Each hero's own numbers (see HERO_FIELDS). */
  heroes: (number | string | null)[][];
  /** All the buildings (when one has gone up or come down, and every few seconds): id, kind, team, x, y, size, hp, maxHp, lane, tier, owner, dead, struckAt. */
  buildings?: number[][];
  /** Every building's health and when it was last struck: id, hp, struckAt, … */
  bhp: number[];
  wallVersion: number;
  /** Strikes since the last snapshot: kind, team, x0, y0, x1, y1, at, r. */
  shots: number[][];
  events: BattleEvent[];
}

const KINDS: UnitKind[] = ["sheep", "wolf", "bear", "dragon", "ram", "slinger", "bull", "cub", "crow", "boar"];
const BKINDS: BuildingKind[] = ["core", "pen", "tower", ...BUILD_IDS];
const r2 = (n: number) => Math.round(n * 100) / 100;
/** A hero's numbers, in the order a snapshot sends them. */
const HERO_FIELDS = ["gold", "earned", "xp", "level", "kills", "deaths", "assists", "minions", "structures", "respawnAt", "aReady", "bReady", "sprintUntil", "guardUntil", "maulUntil", "dodgeUntil", "soarUntil", "recallAt", "built"] as const;

export function snapshotOf(b: Battle, withBuildings: boolean, since: number): BattleSnapshot {
  const bhp: number[] = [];
  for (const s of b.buildings.values()) if (!s.dead) bhp.push(s.id, Math.round(s.hp), r2(s.struckAt));
  const snap: BattleSnapshot = {
    t: r2(b.t),
    over: b.over,
    winner: b.winner,
    wave: b.wave,
    nextWave: b.nextWave,
    kills: [b.kills[0], b.kills[1]],
    units: b.units.map((u) => [u.id, KINDS.indexOf(u.kind), u.team, u.x, u.y, u.px, u.py, r2(u.movedAt), Math.round(u.hp), Math.round(u.maxHp), u.dead ? 1 : 0, u.fx, u.fy, r2(u.struckAt), r2(u.stunUntil), u.lane, r2(u.buffUntil), r2(u.slowUntil)]),
    heroes: b.units.filter(isHero).map((u) => [u.id, u.hero.pilot, u.hero.name, JSON.stringify(u.hero.items), ...HERO_FIELDS.map((f) => r2(u.hero[f]))]),
    bhp,
    wallVersion: b.wallVersion,
    shots: b.shots.filter((s) => s.at > since).map((s) => [SHOT_KINDS.indexOf(s.kind), s.team, r2(s.x0), r2(s.y0), r2(s.x1), r2(s.y1), r2(s.at), r2(s.r ?? 0)]),
    events: b.events,
  };
  if (withBuildings) snap.buildings = [...b.buildings.values()].map((s) => [s.id, BKINDS.indexOf(s.kind), s.team, s.x, s.y, s.size, Math.round(s.hp), s.maxHp, s.lane, s.tier, s.owner, s.dead ? 1 : 0, r2(s.struckAt)]);
  return snap;
}

function blankHero(lane: number): HeroState {
  return {
    pilot: null,
    name: "",
    gold: 0,
    earned: 0,
    items: {},
    itemReady: {},
    xp: 0,
    level: 1,
    kills: 0,
    deaths: 0,
    assists: 0,
    minions: 0,
    structures: 0,
    respawnAt: 0,
    aReady: 0,
    bReady: 0,
    sprintUntil: 0,
    guardUntil: 0,
    maulUntil: 0,
    dodgeUntil: 0,
    soarUntil: 0,
    recallAt: 0,
    hitBy: {},
    aggroAt: -9,
    force: -1,
    forceUntil: 0,
    buildReady: 0,
    built: 0,
    lane,
    ai: null,
  };
}

/** On a guest's screen: bring the game up to the host's snapshot (the rules aren't run there). */
export function applySnapshot(b: Battle, snap: BattleSnapshot) {
  b.t = snap.t;
  b.over = snap.over;
  b.winner = snap.winner;
  b.wave = snap.wave;
  b.nextWave = snap.nextWave;
  b.kills = [snap.kills[0], snap.kills[1]];
  b.events = snap.events;
  const old = b.byId;
  const units: BUnit[] = [];
  const byId = new Map<number, BUnit>();
  for (const v of snap.units) {
    const [id, kind, team, x, y, px, py, movedAt, hp, maxHp, dead, fx, fy, struckAt, stunUntil, lane, buffUntil, slowUntil] = v;
    const k = KINDS[kind] ?? "ram";
    const u: BUnit = old.get(id) ?? { ...makeBlank(k), id, team: team === 1 ? 1 : 0 };
    Object.assign(u, { x, y, px, py, movedAt, hp, maxHp, dead: dead === 1, fx, fy, struckAt, stunUntil, lane, buffUntil: buffUntil ?? 0, slowUntil: slowUntil ?? 0 });
    units.push(u);
    byId.set(id, u);
  }
  for (const v of snap.heroes) {
    const u = byId.get(Number(v[0]));
    if (!u) continue;
    const h = u.hero ?? blankHero(u.lane);
    h.pilot = (v[1] as string | null) ?? null;
    h.name = String(v[2]);
    try {
      h.items = JSON.parse(String(v[3])) as HeroState["items"];
    } catch {
      h.items = {};
    }
    HERO_FIELDS.forEach((f, i) => (h[f] = Number(v[4 + i]) || 0));
    u.hero = h;
  }
  b.units = units;
  b.byId = byId;
  rebuildGrid(b);
  if (snap.buildings) {
    b.buildings.clear();
    b.bAt.fill(-1);
    for (const [id, kind, team, x, y, size, hp, maxHp, lane, tier, owner, dead, struckAt] of snap.buildings) {
      const s: BBuilding = { id, kind: BKINDS[kind] ?? "hay", team: team === 1 ? 1 : 0, x, y, size, hp, maxHp, lane, tier, owner, spent: 0, nextAttack: 0, target: -1, struckAt, dead: dead === 1 };
      b.buildings.set(id, s);
      for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) if (inside(b, xx, yy)) b.bAt[idx(b, xx, yy)] = id;
    }
    b.wallVersion = snap.wallVersion;
  }
  for (let i = 0; i + 2 < snap.bhp.length; i += 3) {
    const s = b.buildings.get(snap.bhp[i]);
    if (s) {
      s.hp = snap.bhp[i + 1];
      s.struckAt = snap.bhp[i + 2];
    }
  }
  for (const [kind, team, x0, y0, x1, y1, at, r] of snap.shots) if (!b.shots.some((s) => s.at === at && s.x0 === x0 && s.y0 === y0 && s.x1 === x1 && s.y1 === y1)) b.shots.push({ kind: SHOT_KINDS[kind] ?? "pebble", team: team === 1 ? 1 : 0, x0, y0, x1, y1, at, r: r || undefined });
  b.shots = b.shots.filter((s) => b.t - s.at < 0.6);
}

function makeBlank(kind: UnitKind): BUnit {
  const d = UNITS[kind];
  return { id: 0, kind, team: 0, size: d.size, x: 0, y: 0, px: 0, py: 0, movedAt: 0, ready: 0, fx: 0, fy: 1, hp: d.hp, maxHp: d.hp, dmg: d.dmg, nextAttack: 0, struckAt: -9, target: -1, retargetAt: 0, lane: 0, stunUntil: 0, slowUntil: 0, buffUntil: 0, dead: false, hero: null };
}

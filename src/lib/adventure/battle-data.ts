/**
 * Flock & Fangs: Battle: the numbers. Heroes, fighters, buildings, items,
 * powerups, the hunters' skills and the maps. The rules that use them are in
 * battle.ts (which passes all of this on).
 */

import type { Terrain } from "./flock";

// --- Sides and heroes ----------------------------------------------------------------------------

export type Team = 0 | 1;
export const SUN = 0 as const;
export const MOON = 1 as const;
export const SIDE_NAME: Record<Team, string> = { 0: "Team Sun", 1: "Team Moon" };
export const SIDE_EMOJI: Record<Team, string> = { 0: "☀️", 1: "🌙" };

/** Any hero can play for either side. */
export type HeroKind = "sheep" | "wolf" | "bear" | "dragon";
export const HERO_KINDS: HeroKind[] = ["sheep", "wolf", "bear", "dragon"];
export type HunterKind = Exclude<HeroKind, "sheep">;
export const HUNTER_HEROES: HunterKind[] = ["wolf", "bear", "dragon"];
export const isHunterKind = (k: string): k is HunterKind => k === "wolf" || k === "bear" || k === "dragon";
/** The most heroes on a side. */
export const SIDE_MAX = 5;

export type MinionKind = "ram" | "slinger" | "bull" | "cub" | "crow" | "boar";
export type UnitKind = HeroKind | MinionKind;

/** What a strike or a move looks like on screen. */
export type ShotKind =
  | "bump"
  | "bite"
  | "claw"
  | "fire"
  | "pebble"
  | "peck"
  | "horn"
  | "tusk"
  | "bolt"
  | "bee"
  | "zap"
  | "ring"
  | "breath"
  | "howl"
  | "roar"
  | "heal"
  | "soar"
  | "dash"
  | "quake"
  | "boom"
  | "boulder"
  | "stampede"
  | "frost"
  | "star"
  | "arrow"
  | "flask"
  | "boomerang"
  | "crit"
  | "summon"
  | "gold"
  | "rock";
export const SHOT_KINDS: ShotKind[] = [
  "bump",
  "bite",
  "claw",
  "fire",
  "pebble",
  "peck",
  "horn",
  "tusk",
  "bolt",
  "bee",
  "zap",
  "ring",
  "breath",
  "howl",
  "roar",
  "heal",
  "soar",
  "dash",
  "quake",
  "boom",
  "boulder",
  "stampede",
  "frost",
  "star",
  "arrow",
  "flask",
  "boomerang",
  "crit",
  "summon",
  "gold",
  "rock",
];

export interface UnitDef {
  name: string;
  emoji: string;
  hp: number;
  dmg: number;
  /** Reach in tiles, edge to edge: 0.5 is right beside. */
  range: number;
  cd: number;
  /** Seconds a step takes. */
  step: number;
  size: 1 | 2;
  /** Trophies for the other side's heroes nearby when it falls (fighters only). */
  bounty: number;
  armor: number;
  /** Damage to buildings, times. */
  vsBuild: number;
  shot: ShotKind;
  flies?: boolean;
  splash?: number;
  blurb: string;
}

export const UNITS: Record<UnitKind, UnitDef> = {
  sheep: { name: "Sheep", emoji: "🐑", hp: 450, dmg: 16, range: 3.5, cd: 1, step: 0.15, size: 1, bounty: 0, armor: 0, vsBuild: 1, shot: "pebble", blurb: "Quick, one tile across (it fits gaps hunters can't), flicks a pebble at anything within 3½ tiles, and builds: free hay fences, money farms and towers. Gets its strength from what it holds." },
  wolf: { name: "Wolf", emoji: "🐺", hp: 700, dmg: 38, range: 0.5, cd: 0.85, step: 0.16, size: 2, bounty: 0, armor: 0.05, vsBuild: 1, shot: "bite", blurb: "Quick and fierce. Skills: pounce, bouncing bites, howls, a whirl that flattens fences, and calling the pack." },
  bear: { name: "Bear", emoji: "🐻", hp: 980, dmg: 48, range: 0.5, cd: 1.1, step: 0.22, size: 2, bounty: 0, armor: 0.15, vsBuild: 2, shot: "claw", blurb: "Slow, tough and hard on buildings. Skills: maul, charge, roar, earthquakes, thrown boulders and rampage." },
  dragon: { name: "Dragon", emoji: "🐉", hp: 760, dmg: 34, range: 2, cd: 1, step: 0.18, size: 2, bounty: 0, armor: 0.05, vsBuild: 1.5, shot: "fire", flies: true, splash: 1, blurb: "Flies over rocks, water, lava and open sky; its fire reaches two tiles and splashes. Skills: fire breath, soaring, chain flames, meteors and firestorms." },
  ram: { name: "Ram", emoji: "🐏", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "horn", blurb: "Team Sun's fighters: they butt whatever's in front of them." },
  slinger: { name: "Slinger", emoji: "🐑", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "pebble", blurb: "Lambs with slings, four tiles' reach." },
  bull: { name: "Bull", emoji: "🐂", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.28, size: 1, bounty: 5, armor: 0.2, vsBuild: 3, shot: "horn", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
  cub: { name: "Cub", emoji: "🐺", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "bite", blurb: "Team Moon's fighters: wolf cubs that bite whatever's in front of them." },
  crow: { name: "Crow", emoji: "🐦‍⬛", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "peck", blurb: "Crows that drop stones from four tiles off." },
  boar: { name: "Boar", emoji: "🐗", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.28, size: 1, bounty: 5, armor: 0.2, vsBuild: 3, shot: "tusk", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
};

/** Each side's fighters. */
export const WAVE: Record<Team, { melee: MinionKind; ranged: MinionKind; siege: MinionKind }> = {
  0: { melee: "ram", ranged: "slinger", siege: "bull" },
  1: { melee: "cub", ranged: "crow", siege: "boar" },
};

/** Hunters hit sheep this much harder (as in the chase game: a hunter is a sheep's worst fear). */
export const HUNTER_VS_SHEEP = 2.5;
export const HUNTER_MAX_LEVEL = 20;
/** Experience from one level to the next. */
export const xpToNext = (level: number) => 110 + 55 * level;
/** A hunter's health and bite grow this much a level. */
export const LEVEL_HP = 0.07;
export const LEVEL_DMG = 0.06;
/** Skills open at these levels, tier by tier, once this many points are spent. */
export const TIER_LEVEL: Record<1 | 2 | 3, number> = { 1: 1, 2: 5, 3: 10 };
export const TIER_SPENT: Record<1 | 2 | 3, number> = { 1: 0, 2: 2, 3: 6 };
/** Moves on hotkeys 1–6. */
export const SLOTS = 6;

// --- Items (bought with trophies from what you knock out) ----------------------------------------

export type ItemId =
  | "sling"
  | "bell"
  | "bees"
  | "rod"
  | "coat"
  | "flask"
  | "frost"
  | "crossbow"
  | "wand"
  | "boomerang"
  | "wool"
  | "hooves"
  | "cloak"
  | "horn"
  | "luck"
  | "fangs"
  | "hide"
  | "paws"
  | "moon"
  | "rage"
  | "wreck"
  | "tooth"
  | "totem";

export interface ItemDef {
  name: string;
  emoji: string;
  /** held: a sheep holds it and it attacks by itself; sheep: for sheep; hunter: for hunters; any: anyone. */
  group: "held" | "sheep" | "hunter" | "any";
  /** Trophies for each level. */
  costs: number[];
  levels: string[];
}

/** A sheep holds this many things that attack. */
export const HELD_MAX = 4;

export const SLING = { dmg: [20, 34, 52, 75], range: [4, 4.5, 5, 5.5], cd: 1, targets: [1, 1, 2, 2] };
export const BELL = { dmg: [16, 28, 44, 64], radius: [2.2, 2.6, 3, 3.4], cd: 1.8, slow: [0, 0, 1, 1] };
export const BEES = { bees: [1, 2, 3, 4], dmg: [22, 24, 28, 34], range: 6, cd: 1.6 };
export const ROD = { dmg: [36, 55, 80, 110], chain: [1, 2, 3, 4], range: 5, cd: 2.5, stun: [0, 0, 0.3, 0.4] };
export const COAT = { hp: [120, 220, 350, 500], reflect: [0.2, 0.3, 0.4, 0.5] };
export const FLASK = { dmg: [26, 40, 60, 85], burn: [8, 13, 20, 28], range: 5, r: 1.5, cd: 2.2 };
export const FROST = { dmg: [12, 20, 30, 42], r: [2.6, 2.9, 3.2, 3.6], cd: 2 };
export const CROSSBOW = { dmg: [40, 62, 90, 125], range: [7, 7.5, 8, 9], pierce: [2, 3, 3, 4], cd: 2 };
export const WAND = { dmg: [30, 48, 72, 100], range: 6, cd: 1.4 };
export const BOOMERANG = { dmg: [24, 36, 52, 72], hops: [3, 4, 5, 6], range: 4, cd: 1.8 };

const W = [10, 18, 30, 48];
export const ITEMS: Record<ItemId, ItemDef> = {
  sling: { name: "Sling", emoji: "🪃", group: "held", costs: W, levels: ["A stone a second at the nearest enemy: 20 damage, 4 tiles.", "34 damage, 4½ tiles.", "52 damage, 5 tiles, two stones at once.", "75 damage, 5½ tiles."] },
  bell: { name: "Bell", emoji: "🔔", group: "held", costs: W, levels: ["Rings every 1.8 s: 16 damage to every enemy within 2 tiles.", "28 damage, 2½ tiles.", "44 damage, 3 tiles, and slows them.", "64 damage, 3½ tiles."] },
  bees: { name: "Bee box", emoji: "🐝", group: "held", costs: W, levels: ["A bee every 1.6 s finds an enemy within 6 tiles: 22 damage.", "Two bees at a time.", "Three bees, 28 damage.", "Four bees, 34 damage."] },
  rod: { name: "Lightning rod", emoji: "⚡", group: "held", costs: W, levels: ["Every 2.5 s a bolt that jumps to one more enemy: 36 damage.", "55 damage, jumps to two more.", "80 damage, three more, and stuns.", "110 damage, four more."] },
  coat: { name: "Thorn coat", emoji: "🌵", group: "held", costs: W, levels: ["+120 health; whatever bites you takes a fifth back.", "+220 health; 30% back.", "+350 health; 40% back.", "+500 health; half back."] },
  flask: { name: "Fire flask", emoji: "🧪", group: "held", costs: W, levels: ["Every 2.2 s, a flask of fire at an enemy within 5 tiles: 26 damage, and the ground burns.", "40 damage, hotter flames.", "60 damage.", "85 damage, fierce flames."] },
  frost: { name: "Frost charm", emoji: "❄️", group: "held", costs: W, levels: ["Every 2 s, a chill on every enemy within 2½ tiles: 12 damage and slowed.", "20 damage, 3 tiles.", "30 damage.", "42 damage, 3½ tiles."] },
  crossbow: { name: "Crossbow", emoji: "🏹", group: "held", costs: W, levels: ["Every 2 s, a bolt 7 tiles long that goes through 2 enemies: 40 damage.", "62 damage, through 3.", "90 damage, 8 tiles.", "125 damage, 9 tiles, through 4."] },
  wand: { name: "Star wand", emoji: "🌟", group: "held", costs: W, levels: ["A star at the weakest enemy within 6 tiles every 1.4 s: 30 damage.", "48 damage.", "72 damage.", "100 damage."] },
  boomerang: { name: "Boomerang", emoji: "🪀", group: "held", costs: W, levels: ["Every 1.8 s, bounces between 3 enemies: 24 damage each.", "36 damage, 4 enemies.", "52 damage, 5.", "72 damage, 6."] },
  wool: { name: "Thick wool", emoji: "🧶", group: "sheep", costs: [8, 12, 16, 20, 26], levels: ["+200 health.", "+200 health.", "+200 health.", "+200 health.", "+200 health."] },
  hooves: { name: "Swift hooves", emoji: "👟", group: "sheep", costs: [10, 16, 24], levels: ["10% quicker.", "20% quicker.", "30% quicker."] },
  cloak: { name: "Shepherd's cloak", emoji: "🧣", group: "sheep", costs: [10, 16, 24], levels: ["Shrug off 8% of every hit.", "16%.", "24%."] },
  horn: { name: "Herding horn", emoji: "📯", group: "sheep", costs: [14, 24], levels: ["Your side's fighters within 6 tiles hit 25% harder.", "50% harder."] },
  luck: { name: "Four-leaf clover", emoji: "🍀", group: "any", costs: [12, 18, 26], levels: ["Heal 2 a second, and ½ a gold more a second.", "4 and 1.", "6 and 1½."] },
  fangs: { name: "Sharp fangs", emoji: "🦷", group: "hunter", costs: [10, 16, 24, 34, 46], levels: ["Bite 15% harder.", "30%.", "45%.", "60%.", "75%."] },
  hide: { name: "Thick hide", emoji: "🛡️", group: "hunter", costs: [10, 16, 24, 34, 46], levels: ["15% more health; shrug off 4% more.", "30% and 8%.", "45% and 12%.", "60% and 16%.", "75% and 20%."] },
  paws: { name: "Swift paws", emoji: "🐾", group: "hunter", costs: [12, 18, 26], levels: ["8% quicker.", "16%.", "24%."] },
  moon: { name: "Moon charm", emoji: "🌕", group: "hunter", costs: [16, 26, 40], levels: ["Heal by 12% of the damage you do.", "24%.", "36%."] },
  rage: { name: "Rage stone", emoji: "💢", group: "hunter", costs: [12, 20, 30, 44], levels: ["Strike 12% faster.", "24%.", "36%.", "48%."] },
  wreck: { name: "Wrecking claws", emoji: "🔨", group: "hunter", costs: [10, 18, 28, 40], levels: ["40% harder on buildings.", "80%.", "120%.", "160%."] },
  tooth: { name: "Lucky tooth", emoji: "🎲", group: "hunter", costs: [14, 24, 36], levels: ["A 10% chance of a double-damage bite.", "20%.", "30%."] },
  totem: { name: "Spirit totem", emoji: "🔮", group: "hunter", costs: [16, 26, 40], levels: ["Skills ready 10% sooner.", "20%.", "30%."] },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const HELD_IDS = ITEM_IDS.filter((i) => ITEMS[i].group === "held");

// --- Know-how and powerups (bought with gold) ----------------------------------------------------

export type TechId = "masonry" | "apiary" | "tesla" | "siege" | "mining" | "sharp";
export interface TechDef {
  name: string;
  emoji: string;
  costs: number[];
  levels: string[];
}
export const TECH: Record<TechId, TechDef> = {
  masonry: { name: "Masonry", emoji: "🧱", costs: [150, 300], levels: ["Build 🪨 stone walls; your buildings get 30% more health.", "60% more health."] },
  mining: { name: "Mining", emoji: "⛏️", costs: [250], levels: ["Upgrade 🌱 clover farms into 💰 gold mines."] },
  apiary: { name: "Apiary", emoji: "🍯", costs: [200], levels: ["Build 🐝 hive towers."] },
  tesla: { name: "Tesla coil", emoji: "🔌", costs: [300], levels: ["Build ⚡ zap towers."] },
  siege: { name: "Siegecraft", emoji: "🏗️", costs: [350], levels: ["Build 🪨 catapults: long-range towers that batter buildings."] },
  sharp: { name: "Sharp stones", emoji: "🔪", costs: [120, 220, 360], levels: ["Your towers hit 25% harder.", "50%.", "75%."] },
};
export const TECH_IDS = Object.keys(TECH) as TechId[];

export type PowerupId = "meat" | "bomb" | "firejar" | "stampede" | "drum";
export interface PowerupDef {
  name: string;
  emoji: string;
  cost: number;
  /** Only hunters carry it. */
  hunters: boolean;
  blurb: string;
}
/** At most this many of each powerup in your pouch. */
export const POUCH_MAX = 5;
export const POWERUPS: Record<PowerupId, PowerupDef> = {
  meat: { name: "Meat", emoji: "🍖", cost: 40, hunters: false, blurb: "Heal half your health at once." },
  bomb: { name: "Boulder bomb", emoji: "💣", cost: 60, hunters: true, blurb: "Lob it 5 tiles ahead: it smashes every fence, wall and farm within 3 tiles, and hurts the rest." },
  firejar: { name: "Fire jar", emoji: "🏺", cost: 80, hunters: true, blurb: "Smash it 4 tiles ahead: the ground burns for 6 seconds, burning buildings twice as fast." },
  stampede: { name: "Stampede horn", emoji: "🐗", cost: 140, hunters: true, blurb: "A stampede of boars charges 16 tiles the way you face, flattening every building in its path." },
  drum: { name: "Thunder drum", emoji: "🥁", cost: 100, hunters: true, blurb: "Stuns every enemy within 4 tiles and shakes down every fence and wall there." },
};
export const POWERUP_IDS = Object.keys(POWERUPS) as PowerupId[];

// --- Buildings (bought with gold) ----------------------------------------------------------------

export type BuildId = "hay" | "bramble" | "stone" | "clover" | "goldmine" | "slingtower" | "beehive" | "zapper" | "catapult";
export type StructKind = "core" | "pen" | "tower";
export type BuildingKind = StructKind | BuildId;

export interface TowerDef {
  dmg: number;
  range: number;
  cd: number;
  shot: ShotKind;
  bees?: number;
  chain?: number;
  stun?: number;
  /** Times as hard on buildings. */
  vsBuild?: number;
  splash?: number;
}

export interface BuildDef {
  name: string;
  emoji: string;
  cost: number;
  hp: number;
  /** wall: a "regular farm" (50 each at most; the oldest goes); money: earns gold; tower: shoots. */
  role: "wall" | "money" | "tower";
  needs?: TechId;
  /** Made only by upgrading another (with ⬆). */
  upgradeOnly?: boolean;
  tower?: TowerDef;
  earns?: number;
  thorns?: number;
  /** ⬆: what it becomes (and for how much gold, and what that needs). A tower goes up a level instead. */
  upgrade?: { to: BuildId; cost: number; needs?: TechId };
  /** Gold for whoever knocks it down (money farms). */
  bounty?: number;
  blurb: string;
}

export const BUILDS: Record<BuildId, BuildDef> = {
  hay: { name: "Hay fence", emoji: "🌾", cost: 0, hp: 220, role: "wall", upgrade: { to: "stone", cost: 20, needs: "masonry" }, blurb: "Free. Blocks the other side; yours walks through it." },
  bramble: { name: "Bramble", emoji: "🌵", cost: 12, hp: 320, role: "wall", thorns: 15, blurb: "Stings and slows whatever bites it." },
  stone: { name: "Stone wall", emoji: "🪨", cost: 20, hp: 900, role: "wall", needs: "masonry", blurb: "A wall that takes a lot of breaking." },
  clover: { name: "Clover farm", emoji: "🌱", cost: 30, hp: 220, role: "money", earns: 0.4, bounty: 50, upgrade: { to: "goldmine", cost: 100, needs: "mining" }, blurb: "Earns 0.4 gold a second. Knocking down someone else's pays 50." },
  goldmine: { name: "Gold mine", emoji: "💰", cost: 0, hp: 520, role: "money", earns: 1.1, bounty: 150, upgradeOnly: true, blurb: "A clover farm dug for gold: 1.1 gold a second. Knocking down someone else's pays 150." },
  slingtower: { name: "Sling tower", emoji: "🏹", cost: 60, hp: 500, role: "tower", tower: { dmg: 28, range: 5.5, cd: 1, shot: "pebble" }, blurb: "A stone a second at an enemy within 5½ tiles." },
  beehive: { name: "Hive tower", emoji: "🐝", cost: 110, hp: 540, role: "tower", needs: "apiary", tower: { dmg: 22, range: 6, cd: 1.5, shot: "bee", bees: 2 }, blurb: "Two bees at a time after enemies within 6 tiles." },
  zapper: { name: "Zap tower", emoji: "⚡", cost: 160, hp: 600, role: "tower", needs: "tesla", tower: { dmg: 65, range: 4.5, cd: 2, shot: "zap", chain: 2, stun: 0.5 }, blurb: "A bolt that jumps to two more enemies and stuns them." },
  catapult: { name: "Catapult", emoji: "🪨", cost: 220, hp: 650, role: "tower", needs: "siege", tower: { dmg: 60, range: 9, cd: 2.5, shot: "rock", vsBuild: 3, splash: 1.2 }, blurb: "Hurls rocks 9 tiles, three times as hard on buildings: put it up by their towers." },
};
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];
/** What a sheep can pick to build (the ⬆ upgrade is the last choice). */
export const BUILD_CHOICES: (BuildId | "upgrade")[] = ["hay", "bramble", "stone", "clover", "slingtower", "beehive", "zapper", "catapult", "upgrade"];
/** Most of each a sheep can have up: regular farms (the oldest goes for a new one), money farms, towers. */
export const WALL_MAX = 50;
export const MONEY_MAX = 12;
export const TOWER_MAX = 16;
/** A tower's levels (⬆): each costs this much of the tower's price and makes it stronger. */
export const TOWER_LEVELS = 3;
export const towerUpCost = (id: BuildId, level: number) => Math.round(BUILDS[id].cost * (level === 1 ? 0.8 : 1.3));
export const TOWER_LEVEL_DMG = 0.6;
export const TOWER_LEVEL_HP = 0.5;

/** The bases' buildings, by tier: the nearer the core, the stronger. */
export const TIER = { outer: 0, mid: 1, inner: 2, pen: 3, base: 4, core: 5 } as const;
export const STRUCT_STATS: Record<number, { hp: number; dmg: number; range: number; cd: number; size: number }> = {
  [TIER.outer]: { hp: 1300, dmg: 55, range: 6, cd: 1, size: 2 },
  [TIER.mid]: { hp: 1800, dmg: 75, range: 6.5, cd: 1, size: 2 },
  [TIER.inner]: { hp: 2400, dmg: 100, range: 7, cd: 1, size: 2 },
  [TIER.pen]: { hp: 2000, dmg: 0, range: 0, cd: 1, size: 3 },
  [TIER.base]: { hp: 3200, dmg: 130, range: 7.5, cd: 1, size: 2 },
  [TIER.core]: { hp: 6000, dmg: 120, range: 8, cd: 1.2, size: 4 },
};
export const STRUCT_NAME: Record<Team, Record<StructKind, [string, string]>> = {
  0: { core: ["Sun Barn", "🏠"], pen: ["Sheep fold", "🐏"], tower: ["Watchtower", "🗼"] },
  1: { core: ["Moon Den", "💀"], pen: ["Burrow", "🕳️"], tower: ["Howling rock", "🗿"] },
};

// --- Hunters' skills -----------------------------------------------------------------------------

export type Effect =
  | { type: "dash"; dist: number[]; dmg?: number[]; stun?: number[]; breaks?: number[]; fly?: boolean; bite?: number }
  | { type: "nova"; r: number[]; dmg: number[]; vsBuild?: number; stun?: number[]; slow?: number; guard?: number }
  | { type: "cone"; len: number; dmg: number[]; vsBuild?: number }
  | { type: "bounce"; hops: number[]; dmg: number[]; range: number; vsBuild?: number; shot: ShotKind }
  | { type: "line"; len: number; dmg: number[]; vsBuild?: number }
  | { type: "rain"; ahead: number; r: number; dmg: number[]; delay: number; vsBuild?: number }
  | { type: "zone"; r: number; dps: number[]; dur: number; vsBuild?: number }
  | { type: "buff"; dur: number[]; speed?: number[]; haste?: number[]; dmg?: number[]; guard?: number[] }
  | { type: "heal"; pct: number[] }
  | { type: "team"; r: number; dur: number; dmg: number[] }
  | { type: "summon"; n: number[]; dur: number }
  | { type: "quake"; r: number[]; dmgBuild: number[]; dmgUnit: number[] }
  | { type: "maul"; mult: number[]; stun: number }
  | { type: "passive"; hp?: number; dmg?: number; armor?: number; lifesteal?: number; vsBuild?: number; cleave?: number; splash?: number; burn?: number };

export interface SkillDef {
  name: string;
  emoji: string;
  /** Who learns it. */
  kind: HunterKind | "any";
  tier: 1 | 2 | 3;
  /** Ranks. */
  max: number;
  /** An active skill's wait, rank by rank (none: always on). */
  cd?: number[];
  effect: Effect;
  blurb: string;
}

export type SkillId =
  | "sprint"
  | "lick"
  | "brute"
  | "keen"
  | "smash"
  | "shockwave"
  | "pounce"
  | "bounce"
  | "howl"
  | "frenzy"
  | "cleave"
  | "pack"
  | "whirl"
  | "bloodlust"
  | "maul"
  | "charge"
  | "roar"
  | "quake"
  | "ironfur"
  | "boulder"
  | "demolish"
  | "rampage"
  | "breath"
  | "soar"
  | "chain"
  | "meteor"
  | "scales"
  | "inferno"
  | "firestorm"
  | "gust";

export const SKILLS: Record<SkillId, SkillDef> = {
  // Any hunter.
  sprint: { name: "Sprint", emoji: "💨", kind: "any", tier: 1, max: 3, cd: [12, 11, 10], effect: { type: "buff", dur: [2.5, 3, 3.5], speed: [1.6, 1.75, 1.9] }, blurb: "Run 60/75/90% faster for 2½/3/3½ s." },
  lick: { name: "Lick wounds", emoji: "👅", kind: "any", tier: 1, max: 3, cd: [22, 20, 18], effect: { type: "heal", pct: [0.25, 0.35, 0.45] }, blurb: "Heal 25/35/45% of your health over 3 s." },
  brute: { name: "Brute", emoji: "💪", kind: "any", tier: 1, max: 3, effect: { type: "passive", hp: 0.08 }, blurb: "8% more health a rank." },
  keen: { name: "Keen", emoji: "🗡️", kind: "any", tier: 1, max: 3, effect: { type: "passive", dmg: 0.08 }, blurb: "8% harder bites a rank." },
  smash: { name: "Smashing blows", emoji: "🔨", kind: "any", tier: 2, max: 3, effect: { type: "passive", vsBuild: 0.35 }, blurb: "35% harder on buildings a rank." },
  shockwave: { name: "Shockwave", emoji: "💥", kind: "any", tier: 2, max: 3, cd: [12, 11, 10], effect: { type: "nova", r: [2.5, 3, 3.5], dmg: [80, 120, 160], vsBuild: 3 }, blurb: "Slam the ground: 80/120/160 damage to everything within 2½/3/3½ tiles, three times as much to fences and farms." },
  // Wolf.
  pounce: { name: "Pounce", emoji: "🐺", kind: "wolf", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "dash", dist: [5, 5, 6], bite: 1.6, stun: [0.5, 0.7, 0.9] }, blurb: "Leap up to 5–6 tiles and bite: 160% damage, stunning." },
  bounce: { name: "Bouncing bite", emoji: "🦷", kind: "wolf", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "bounce", hops: [3, 4, 5], dmg: [70, 95, 125], range: 3, vsBuild: 1.5, shot: "bite" }, blurb: "A bite that bounces to 3/4/5 more enemies or buildings: 70/95/125 each." },
  howl: { name: "Howl", emoji: "🌕", kind: "wolf", tier: 2, max: 3, cd: [22, 20, 18], effect: { type: "team", r: 8, dur: 6, dmg: [0.3, 0.4, 0.5] }, blurb: "Everyone on your side within 8 tiles hits 30/40/50% harder for 6 s." },
  frenzy: { name: "Frenzy", emoji: "🌀", kind: "wolf", tier: 2, max: 3, cd: [16, 15, 14], effect: { type: "buff", dur: [5, 5, 6], haste: [1.5, 1.65, 1.8] }, blurb: "Bite 50/65/80% faster for 5–6 s." },
  cleave: { name: "Cleave", emoji: "⚔️", kind: "wolf", tier: 2, max: 3, effect: { type: "passive", cleave: 0.35 }, blurb: "Every bite also hits everything right round what you bite (35/70/100%): fences fall in rows." },
  pack: { name: "Call the pack", emoji: "🐾", kind: "wolf", tier: 3, max: 3, cd: [30, 28, 26], effect: { type: "summon", n: [2, 3, 4], dur: 20 }, blurb: "2/3/4 wolf cubs fight beside you for 20 s." },
  whirl: { name: "Whirl", emoji: "🌪️", kind: "wolf", tier: 3, max: 3, cd: [10, 9, 8], effect: { type: "nova", r: [2.5, 3, 3.5], dmg: [120, 170, 230], vsBuild: 3 }, blurb: "Spin and snap at everything within 2½–3½ tiles: 120/170/230, three times as much to buildings." },
  bloodlust: { name: "Bloodlust", emoji: "🩸", kind: "wolf", tier: 3, max: 3, effect: { type: "passive", lifesteal: 0.08 }, blurb: "Heal by 8% of the damage you do a rank." },
  // Bear.
  maul: { name: "Maul", emoji: "🐾", kind: "bear", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "maul", mult: [2.5, 2.8, 3.1], stun: 1.2 }, blurb: "Your next swipe does 2½–3 times the damage and stuns." },
  charge: { name: "Charge", emoji: "🐃", kind: "bear", tier: 1, max: 3, cd: [12, 11, 10], effect: { type: "dash", dist: [7, 8, 9], dmg: [120, 160, 200], breaks: [250, 350, 450] }, blurb: "Charge 7–9 tiles, smashing through fences and farms (250/350/450 damage) and knocking enemies aside (120/160/200)." },
  roar: { name: "Roar", emoji: "📢", kind: "bear", tier: 2, max: 3, cd: [22, 20, 18], effect: { type: "nova", r: [3.5, 3.5, 4], dmg: [40, 60, 80], stun: [1, 1.2, 1.4], guard: 4 }, blurb: "Stun everything within 3½–4 tiles for 1–1½ s, and take 40% less damage for 4 s." },
  quake: { name: "Earthquake", emoji: "🌍", kind: "bear", tier: 2, max: 3, cd: [18, 17, 16], effect: { type: "quake", r: [4, 5, 6], dmgBuild: [350, 500, 700], dmgUnit: [100, 140, 180] }, blurb: "Shake the ground: every enemy building within 4/5/6 tiles takes 350/500/700, everyone 100/140/180 and slowed." },
  ironfur: { name: "Iron fur", emoji: "🛡️", kind: "bear", tier: 2, max: 3, effect: { type: "passive", armor: 0.06 }, blurb: "Shrug off 6% more of every hit a rank." },
  boulder: { name: "Boulder throw", emoji: "🪨", kind: "bear", tier: 3, max: 3, cd: [10, 9, 8], effect: { type: "line", len: 9, dmg: [160, 220, 290], vsBuild: 2 }, blurb: "Hurl a boulder 9 tiles, through everything in its way: 160/220/290, twice that to buildings." },
  demolish: { name: "Demolisher", emoji: "🏚️", kind: "bear", tier: 3, max: 3, effect: { type: "passive", vsBuild: 0.4 }, blurb: "40% harder on buildings a rank." },
  rampage: { name: "Rampage", emoji: "😤", kind: "bear", tier: 3, max: 3, cd: [25, 23, 21], effect: { type: "buff", dur: [6, 6, 7], dmg: [1.4, 1.5, 1.6], guard: [0.7, 0.7, 0.65] }, blurb: "For 6–7 s: 40/50/60% harder hits and 30–35% less damage taken." },
  // Dragon.
  breath: { name: "Fire breath", emoji: "🔥", kind: "dragon", tier: 1, max: 3, cd: [8, 7, 6], effect: { type: "cone", len: 5.5, dmg: [110, 160, 220], vsBuild: 1.5 }, blurb: "A cone of fire 5½ tiles long: 110/160/220." },
  soar: { name: "Soar", emoji: "🪽", kind: "dragon", tier: 1, max: 3, cd: [16, 14, 12], effect: { type: "dash", dist: [7, 7, 8], fly: true }, blurb: "Fly 7–8 tiles over anything; nothing can strike you in the air." },
  chain: { name: "Chain flame", emoji: "⛓️", kind: "dragon", tier: 2, max: 3, cd: [10, 9, 8], effect: { type: "bounce", hops: [4, 5, 6], dmg: [90, 120, 150], range: 3.5, vsBuild: 1.5, shot: "fire" }, blurb: "A fireball that bounces between 4/5/6 enemies and buildings: 90/120/150 each." },
  meteor: { name: "Meteor", emoji: "☄️", kind: "dragon", tier: 2, max: 3, cd: [18, 17, 16], effect: { type: "rain", ahead: 6, r: 3, dmg: [260, 360, 480], delay: 1, vsBuild: 2 }, blurb: "Call down a meteor 6 tiles ahead: 260/360/480 within 3 tiles, twice that to buildings." },
  scales: { name: "Wyrm scales", emoji: "🐉", kind: "dragon", tier: 2, max: 3, effect: { type: "passive", hp: 0.1 }, blurb: "10% more health a rank." },
  inferno: { name: "Inferno", emoji: "🌋", kind: "dragon", tier: 3, max: 3, effect: { type: "passive", splash: 0.5, burn: 12 }, blurb: "Your fire splashes half a tile wider and leaves the ground burning a rank." },
  firestorm: { name: "Firestorm", emoji: "🔥", kind: "dragon", tier: 3, max: 3, cd: [25, 23, 21], effect: { type: "zone", r: 4, dps: [50, 70, 95], dur: 5, vsBuild: 2 }, blurb: "Set the ground within 4 tiles ablaze for 5 s: 50/70/95 a second, double to buildings." },
  gust: { name: "Wing gust", emoji: "🌬️", kind: "dragon", tier: 3, max: 3, cd: [12, 11, 10], effect: { type: "nova", r: [3, 3.5, 4], dmg: [90, 130, 170], vsBuild: 4, stun: [0.5, 0.6, 0.7] }, blurb: "Beat your wings: 90/130/170 to everything within 3–4 tiles, four times as much to fences and farms, and a short stun." },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const skillsFor = (kind: HeroKind): SkillId[] => (kind === "sheep" ? [] : SKILL_IDS.filter((s) => SKILLS[s].kind === "any" || SKILLS[s].kind === kind));
export const isActive = (s: SkillId) => SKILLS[s].effect.type !== "passive";

// --- Maps ----------------------------------------------------------------------------------------

export type BattleMapId = "valley" | "bridges" | "pass" | "rift" | "sky";

export interface BattleMapDef {
  name: string;
  emoji: string;
  terrain: Terrain;
  w: number;
  h: number;
  blurb: string;
  /** The main lanes (towers and pens down them; full waves), each a line of points from Team Sun's core to Team Moon's. */
  lanes: [number, number][][];
  laneNames: string[];
  laneWide: number;
  /** Side lanes: narrow ways through the wild that small squads take now and then. */
  sides: [number, number][][];
  wild: "woods" | "lava" | "snowfield" | "sky";
  river?: { path: [number, number][]; wide: number; fords: number[]; planks: number[]; lava?: boolean };
}

/** Three main lanes for a square map with the cores in opposite corners: round two edges and straight across. */
function cornerLanes(a: number, b: number): [number, number][][] {
  return [
    [
      [a, b],
      [a, a + 10],
      [a + 10, a],
      [b, a],
    ],
    [
      [a, b],
      [b, a],
    ],
    [
      [a, b],
      [b - 10, b],
      [b, b - 10],
      [b, a],
    ],
  ];
}

/** A lane from one core to the other bowed out sideways by `bow` tiles in the middle (a side lane). */
function bowed(from: [number, number], to: [number, number], bow: number, wiggle = 0): [number, number][] {
  const [ax, ay] = from;
  const [bx, by] = to;
  const l = Math.hypot(bx - ax, by - ay) || 1;
  const [nx, ny] = [-(by - ay) / l, (bx - ax) / l];
  const out: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const s = Math.sin(Math.PI * t) * bow + Math.sin(Math.PI * t * 3) * wiggle;
    out.push([Math.round((ax + (bx - ax) * t + nx * s) * 10) / 10, Math.round((ay + (by - ay) * t + ny * s) * 10) / 10]);
  }
  return out;
}

export const BATTLE_MAPS: Record<BattleMapId, BattleMapDef> = {
  valley: {
    name: "Green Valley",
    emoji: "🌳",
    terrain: "plains",
    w: 152,
    h: 152,
    blurb: "Three main lanes and four winding side lanes through oak woods, and a river across the middle with fords (and plank bridges only sheep fit over).",
    lanes: cornerLanes(20, 132),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 7,
    sides: [-50, -24, 24, 50].map((bow) => bowed([20, 132], [132, 20], bow, 4)),
    wild: "woods",
    river: { path: [[24, 24], [128, 128]], wide: 5, fords: [0.2, 0.8], planks: [0.34, 0.66] },
  },
  bridges: {
    name: "Twin Bridges",
    emoji: "🏞️",
    terrain: "forest",
    w: 176,
    h: 96,
    blurb: "Two main lanes and three side lanes through pine woods, and a river down the middle: bridges on the lanes, fords, and planks only sheep fit over.",
    lanes: [
      [
        [14, 48],
        [26, 16],
        [150, 16],
        [162, 48],
      ],
      [
        [14, 48],
        [26, 80],
        [150, 80],
        [162, 48],
      ],
    ],
    laneNames: ["top", "bottom"],
    laneWide: 7,
    sides: [bowed([14, 48], [162, 48], 0, 6), bowed([14, 48], [162, 48], -17, 3), bowed([14, 48], [162, 48], 17, 3)],
    wild: "woods",
    river: { path: [[88, 2], [88, 94]], wide: 6, fords: [0.27, 0.73], planks: [0.4, 0.6] },
  },
  pass: {
    name: "Frost Pass",
    emoji: "❄️",
    terrain: "snow",
    w: 192,
    h: 72,
    blurb: "One wide main lane through a snowy pass and four side trails. Deep snow: light sheep wade through it, heavy hunters sink in (dragons fly over).",
    lanes: [
      [
        [16, 36],
        [176, 36],
      ],
    ],
    laneNames: ["the pass"],
    laneWide: 9,
    sides: [-26, -14, 14, 26].map((bow) => bowed([16, 36], [176, 36], bow, 2)),
    wild: "snowfield",
  },
  rift: {
    name: "Ember Rift",
    emoji: "🌋",
    terrain: "volcano",
    w: 152,
    h: 152,
    blurb: "Three main lanes and four side lanes over black rock, lava pools between them, and a river of lava across the middle (dragons fly over it).",
    lanes: cornerLanes(20, 132),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 7,
    sides: [-50, -24, 24, 50].map((bow) => bowed([20, 132], [132, 20], bow, 5)),
    wild: "lava",
    river: { path: [[24, 24], [128, 128]], wide: 5, fords: [0.2, 0.8], planks: [0.34, 0.66], lava: true },
  },
  sky: {
    name: "Sky Fortress",
    emoji: "☁️",
    terrain: "clouds",
    w: 144,
    h: 144,
    blurb: "Three cloud lanes and four narrow cloud paths over open sky, little islands between them: dragons fly anywhere.",
    lanes: cornerLanes(18, 126),
    laneNames: ["top", "middle", "bottom"],
    laneWide: 7,
    sides: [-46, -22, 22, 46].map((bow) => bowed([18, 126], [126, 18], bow, 3)),
    wild: "sky",
  },
};
export const BATTLE_MAP_IDS = Object.keys(BATTLE_MAPS) as BattleMapId[];
/** The base round each core (a clearing). */
export const BASE_R = 16;
/** Side lanes' width. */
export const SIDE_WIDE = 3;

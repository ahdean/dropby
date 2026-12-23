/**
 * Flock & Fangs: a game of sheep and hunters. The sheep build farms to wall
 * themselves in; the hunters hunt them. A sheep is one tile and slips
 * through a one-tile gap; a hunter is two tiles by two and only fits through
 * gaps two wide, so a wall with a one-tile door keeps them out while sheep
 * come and go.
 *
 * Three kinds of hunter:
 * - wolves: quick, sprint now and then, bite through farms;
 * - bears: slow, but tear through farms (triple damage, three bites a
 *   second), and hunt down a sheep that camps in one spot;
 * - sharks: only in the sea, quick there, and snap up a sheep right at the
 *   water's edge. They don't bite farms.
 * A hunter catches a sheep it runs over or one right beside it, and drags
 * it to its den, a fenced pen; any free
 * sheep that walks onto it there sets it free. The sheep win if any of them
 * is still free when the time is up; the hunters win by penning them all.
 *
 * Farms: medium (free), small (cheap, and earns its owner gold), hard (two
 * bites), thorn (stings the hunter that breaks it), stone (four bites),
 * large (a 2 × 2 barn, three bites) and a workshop. While a sheep's
 * workshop stands it can upgrade its farms, each into the next kind along
 * its line: hay → hedge → stone → fortress, thorns → electric fence (every
 * bite stuns the biter), clover → gold mine, barn → stronghold. Sheep earn
 * gold slowly all the time. A person's sheep can clear any farm (half what
 * went into it back to whoever built it); a caught sheep's farms vanish.
 *
 * Eight terrains, each its own size, from the meadow to the Great Plains;
 * Two Rivers, Shark Bay and the Archipelago have water for sharks. The
 * levels are played as a sheep, with more (and worse) hunters as they go;
 * free play sets it all up, either side. Everyone without a person playing
 * them is played by the computer. With friends online, each person "pilots"
 * one animal: the host's game runs the rules and sends snapshots
 * (snapshotOf / applySnapshot) to the others. The screen is
 * components/adventure/FlockGame.tsx.
 */

export type Dir = "up" | "down" | "left" | "right";
export const DIRS: Dir[] = ["up", "down", "left", "right"];
export const DV: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export type FarmId = "medium" | "small" | "hard" | "thorn" | "stone" | "large" | "workshop" | "fortress" | "electric" | "goldmine" | "stronghold";

export interface FarmKind {
  name: string;
  emoji: string;
  /** Gold to build it (upgrade-only kinds: 0). */
  cost: number;
  hp: number;
  /** Tiles across (and down). */
  size: 1 | 2;
  blurb: string;
  /** Gold a second it earns whoever built it. */
  earns?: number;
  /** Seconds a hunter stops for when it breaks this. */
  stun?: number;
  /** Seconds a hunter stops for every time it bites this (an electric fence). */
  shock?: number;
  /** Only made by upgrading another farm, never built from scratch. */
  upgradeOnly?: boolean;
  /** What upgrading it turns it into, and for how much gold (needs a workshop standing). */
  upgrade?: { to: FarmId; cost: number };
}

/** Seconds an electric fence stuns a hunter for, every bite. */
export const SHOCK_STUN = 2.5;

export const FARMS: Record<FarmId, FarmKind> = {
  medium: { name: "Medium farm", emoji: "🌾", cost: 0, hp: 1, size: 1, blurb: "A hay field that blocks the way. One bite breaks it.", upgrade: { to: "hard", cost: 6 } },
  small: { name: "Small farm", emoji: "🌱", cost: 3, hp: 1, size: 1, blurb: "A clover patch that earns you gold while it stands.", earns: 0.34, upgrade: { to: "goldmine", cost: 40 } },
  hard: { name: "Hard farm", emoji: "🧱", cost: 6, hp: 2, size: 1, blurb: "A thick hedge: takes two bites.", upgrade: { to: "stone", cost: 14 } },
  thorn: { name: "Thorn farm", emoji: "🌵", cost: 8, hp: 1, size: 1, blurb: "Brambles: the hunter that breaks it stops, stung, for two seconds.", stun: 2, upgrade: { to: "electric", cost: 30 } },
  stone: { name: "Stone farm", emoji: "🪨", cost: 16, hp: 4, size: 1, blurb: "A stone fold: takes four bites.", upgrade: { to: "fortress", cost: 30 } },
  large: { name: "Large farm", emoji: "🏚️", cost: 12, hp: 3, size: 2, blurb: "A barn two tiles by two: blocks a lot at once, takes three bites.", upgrade: { to: "stronghold", cost: 35 } },
  workshop: { name: "Workshop", emoji: "🔨", cost: 20, hp: 3, size: 1, blurb: "Unlocks upgrades: while one of your workshops stands, ⬆ Upgrade turns the farm you face into a stronger kind. Takes three bites." },
  fortress: { name: "Fortress", emoji: "🏰", cost: 0, hp: 8, size: 1, upgradeOnly: true, blurb: "A stone fold made a fortress: takes eight bites." },
  electric: { name: "Electric fence", emoji: "⚡", cost: 0, hp: 4, size: 1, upgradeOnly: true, shock: SHOCK_STUN, blurb: `Wired-up brambles: every bite stuns the biter for ${SHOCK_STUN} seconds. Takes four. Bears hate it.` },
  goldmine: { name: "Gold mine", emoji: "💰", cost: 0, hp: 2, size: 1, upgradeOnly: true, earns: 1, blurb: "Clover dug for gold: earns you a gold a second while it stands. Takes two bites." },
  stronghold: { name: "Stronghold", emoji: "🏯", cost: 0, hp: 9, size: 2, upgradeOnly: true, blurb: "A barn walled in stone, two tiles by two: takes nine bites." },
};
/** Every kind of farm (the order is fixed: online snapshots send farms by their place in it). */
export const FARM_IDS = Object.keys(FARMS) as FarmId[];
/** The farms that can be built from scratch. */
export const BUILDABLE = FARM_IDS.filter((id) => !FARMS[id].upgradeOnly);

/** What the build key does: build a farm, or upgrade the one you face. */
export type BuildId = FarmId | "upgrade";
export const BUILD_IDS: BuildId[] = [...BUILDABLE, "upgrade"];
export const isUpgrade = (id: BuildId): id is "upgrade" => id === "upgrade";

/** Seconds a step takes. Sheep are a little quicker, until a wolf sprints. */
export const SHEEP_STEP = 0.15;
export const WOLF_STEP = 0.17;
/** A sprinting hunter's step, against a walking one's. */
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
/** Seconds before the hunters wake. */
export const RELEASE = 12;
/** Seconds a sheep just set free can't be caught. */
export const FREED_SAFE = 2;
/** The longest gap between two taps that clear a farm. */
export const TAP_GAP = 0.45;
/** The most hunters a round can have (one den each). */
export const MAX_HUNTERS = 8;

// --- Hunters ------------------------------------------------------------------------------------

export type HunterKind = "wolf" | "bear" | "shark" | "dragon";

export interface HunterKindDef {
  name: string;
  emoji: string;
  /** Seconds a step takes. */
  step: number;
  /** Seconds between bites. */
  bite: number;
  /** Bites taken off a farm with each bite (0: it doesn't bite farms). */
  damage: number;
  /** How far it catches: 1, right beside it; 2, a leap. */
  reach: number;
  /** Only in the water. */
  swims: boolean;
  /** Flies over rocks, trees, water, lava and open sky (never over a farm). */
  flies?: boolean;
  /** How far ahead its bite reaches farms (1: right in front; a dragon's fire, 2). */
  range?: number;
  /** Goes after sheep that camp in one place. */
  campers?: boolean;
  sprints: boolean;
  blurb: string;
  /** How much harder a round is with one of these (a wolf is 1), for scores. */
  strength: number;
}

export const HUNTERS: Record<HunterKind, HunterKindDef> = {
  wolf: { name: "Wolf", emoji: "🐺", step: WOLF_STEP, bite: WOLF_BITE, damage: 1, reach: 1, swims: false, sprints: true, strength: 1, blurb: "Quick, sprints now and then, and bites through farms." },
  bear: {
    name: "Bear",
    emoji: "🐻",
    step: 0.25,
    bite: 0.3,
    damage: 3,
    reach: 1,
    swims: false,
    sprints: false,
    campers: true,
    strength: 2,
    blurb: "Slow, but tears through farms (three bites' worth, three times a second), and hunts down any sheep that camps in one spot. Only an electric fence slows it.",
  },
  shark: {
    name: "Shark",
    emoji: "🦈",
    step: 0.15,
    bite: 1,
    damage: 0,
    reach: 1,
    swims: true,
    sprints: true,
    strength: 0.8,
    blurb: "Only in the water, but quick there, and it snaps up any sheep right at the water's edge (or on a bridge it's under). It can't get past a farm built on a bridge.",
  },
  dragon: {
    name: "Dragon",
    emoji: "🐉",
    step: 0.19,
    bite: 0.3,
    damage: 4,
    reach: 1,
    swims: false,
    flies: true,
    range: 2,
    campers: true,
    sprints: false,
    strength: 3,
    blurb: "A mystical beast, worse than any bear: it flies over rocks, water, lava and open sky, its fire burns farms two tiles off (four bites' worth, three times a second), and it hunts down campers. Only farms stop it, and an electric fence stuns it.",
  },
};
export const HUNTER_KINDS = Object.keys(HUNTERS) as HunterKind[];

// --- Terrains and levels ------------------------------------------------------------------------

export type Terrain = "meadow" | "forest" | "river" | "snow" | "volcano" | "coast" | "plains" | "islands" | "clouds" | "summit" | "rainbow" | "goldmtn" | "crystal" | "moon" | "lair";

export interface TerrainKind {
  name: string;
  emoji: string;
  w: number;
  h: number;
  blurb: string;
  /** Has water a shark can swim in. */
  sea?: boolean;
}

export const TERRAINS: Record<Terrain, TerrainKind> = {
  meadow: { name: "Meadow", emoji: "🌼", w: 44, h: 32, blurb: "Open grass and a few rocks." },
  forest: { name: "Pine Wood", emoji: "🌲", w: 46, h: 34, blurb: "Stands of pines, and narrow ways between them." },
  river: { name: "Two Rivers", emoji: "🏞️", w: 52, h: 36, blurb: "Wolves can't swim: plank bridges one tile wide are for sheep only; fords two wide let wolves across." },
  snow: { name: "Snowbound Hills", emoji: "❄️", w: 54, h: 38, blurb: "Frozen ponds, ice boulders, and deep snow that slows everyone down." },
  volcano: { name: "Ember Badlands", emoji: "🌋", w: 60, h: 40, blurb: "Rivers of lava, black rock, and ash that slows everyone down." },
  coast: { name: "Shark Bay", emoji: "🦈", w: 64, h: 44, sea: true, blurb: "A coast with a deep bay and an inlet: sharks patrol the water and snap at sheep on the shore." },
  plains: { name: "Great Plains", emoji: "🌾", w: 80, h: 56, blurb: "The biggest map: rolling grass, groves and ponds, and a long way to run." },
  islands: { name: "Archipelago", emoji: "🏝️", w: 72, h: 50, sea: true, blurb: "Islands in a shark sea, joined by plank walks three wide (sharks swim under them)." },
  // Round 4's worlds.
  clouds: { name: "Cloud Kingdom", emoji: "☁️", w: 70, h: 48, blurb: "Cloud islands high in the sky, joined by cloud bridges three wide. Only fliers can cross the open sky." },
  summit: { name: "Mountain Summit", emoji: "🏔️", w: 66, h: 46, blurb: "The snowy top of a mountain: sheer drops all round, crevasses with ice bridges, rocky outcrops and deep snow." },
  rainbow: { name: "Rainbow Road", emoji: "🌈", w: 72, h: 50, blurb: "Rainbows arch between cloud platforms over the open sky: stay on the colours." },
  goldmtn: { name: "Gold Mountain", emoji: "🪙", w: 66, h: 46, blurb: "Golden crags, a canyon with bridges, and gold nuggets lying about: step on one for 5 gold." },
  crystal: { name: "Crystal Caverns", emoji: "💎", w: 64, h: 44, blurb: "Winding caves lit by glowing crystals, with underground lakes and muddy pools." },
  moon: { name: "Moon Craters", emoji: "🌙", w: 70, h: 48, blurb: "Grey moon dust, crater rims to shelter behind, and a deep rille across the plain." },
  lair: { name: "Dragon's Lair", emoji: "🐉", w: 72, h: 50, blurb: "A dragon's hoard of gold in the middle, ringed by a lava moat with four crossings." },
};
export const TERRAIN_IDS = Object.keys(TERRAINS) as Terrain[];

/** The levels: played as a sheep, each harder than the last (more hunters, worse ones, or fewer sheep). */
export interface FlockLevel {
  terrain: Terrain;
  /** A name of its own (otherwise the terrain's). */
  name?: string;
  emoji?: string;
  sheep: number;
  wolves: number;
  bears?: number;
  sharks?: number;
  dragons?: number;
  minutes: number;
  /** Which round: 1, the harder rounds 2 and 3 (the same nine again), then round 4 on new maps. */
  round: number;
}

/** The nine levels of the first round. */
const ROUND_ONE: Omit<FlockLevel, "round">[] = [
  { terrain: "meadow", sheep: 10, wolves: 2, minutes: 3 },
  { terrain: "forest", sheep: 9, wolves: 3, minutes: 3 },
  { terrain: "river", sheep: 9, wolves: 4, minutes: 3 },
  { terrain: "snow", sheep: 8, wolves: 4, minutes: 3 },
  { terrain: "volcano", sheep: 7, wolves: 5, minutes: 3 },
  { terrain: "forest", name: "Bear Woods", emoji: "🐻", sheep: 9, wolves: 2, bears: 1, minutes: 3 },
  { terrain: "coast", sheep: 9, wolves: 3, sharks: 2, minutes: 3 },
  { terrain: "plains", sheep: 9, wolves: 4, bears: 1, minutes: 3 },
  { terrain: "islands", sheep: 9, wolves: 3, bears: 1, sharks: 2, minutes: 3 },
];
/** Levels in a round. */
export const ROUND_LENGTH = ROUND_ONE.length;
/** The fewest sheep a level has. */
const LEAST_SHEEP = 3;

/**
 * A level made harder for a later round: in round 2, a wolf more and a
 * sheep fewer; in round 3, two hunters more (the second one the level's own
 * kind: a bear in the bear levels, a shark in the shark ones) and two sheep
 * fewer. Never more than eight hunters: past that, a sheep fewer instead.
 */
export function harderLevel(l: Omit<FlockLevel, "round">, round: number): FlockLevel {
  const extra = round - 1;
  let wolves = l.wolves;
  let bears = l.bears ?? 0;
  let sharks = l.sharks ?? 0;
  let sheep = l.sheep - extra;
  for (let k = 0; k < extra; k++) {
    if (k === 1 && bears) bears++;
    else if (k === 1 && sharks) sharks++;
    else wolves++;
  }
  while (wolves + bears + sharks > MAX_HUNTERS && wolves > 1) {
    wolves--;
    sheep--;
  }
  return { ...l, sheep: Math.max(LEAST_SHEEP, sheep), wolves, bears, sharks, round };
}

/** Round 4: new worlds, harder again, with dragons. */
const ROUND_FOUR: FlockLevel[] = [
  { terrain: "clouds", sheep: 7, wolves: 4, dragons: 1, minutes: 3, round: 4 },
  { terrain: "summit", sheep: 7, wolves: 4, bears: 2, minutes: 3, round: 4 },
  { terrain: "rainbow", sheep: 7, wolves: 5, dragons: 1, minutes: 3, round: 4 },
  { terrain: "goldmtn", sheep: 6, wolves: 4, bears: 2, dragons: 1, minutes: 3, round: 4 },
  { terrain: "crystal", sheep: 6, wolves: 5, bears: 2, minutes: 3, round: 4 },
  { terrain: "moon", sheep: 6, wolves: 4, bears: 1, dragons: 2, minutes: 3, round: 4 },
  { terrain: "lair", sheep: 5, wolves: 3, bears: 1, dragons: 3, minutes: 3, round: 4 },
];

/** All the levels: the nine, then the nine again harder (round 2), then harder still (round 3), then round 4's new worlds. */
export const FLOCK_LEVELS: readonly FlockLevel[] = [...[1, 2, 3].flatMap((round) => ROUND_ONE.map((l) => harderLevel(l, round))), ...ROUND_FOUR];
export const FLOCK_ROUNDS = [...new Set(FLOCK_LEVELS.map((l) => l.round))];

/** A level's place in its round (from 1). */
export const levelNumber = (i: number) => i - FLOCK_LEVELS.findIndex((l) => l.round === FLOCK_LEVELS[i].round) + 1;
export const levelRound = (i: number) => FLOCK_LEVELS[i].round;
export const levelName = (i: number) => {
  const l = FLOCK_LEVELS[i];
  const base = l.name ?? TERRAINS[l.terrain].name;
  return l.round > 1 ? `${base} (round ${l.round})` : base;
};
export const levelEmoji = (i: number) => FLOCK_LEVELS[i].emoji ?? TERRAINS[FLOCK_LEVELS[i].terrain].emoji;

/** The options for playing a level. */
export function levelOptions(i: number): FlockOptions {
  const l = FLOCK_LEVELS[i];
  return { side: "sheep", sheep: l.sheep, wolves: l.wolves, bears: l.bears ?? 0, sharks: l.sharks ?? 0, dragons: l.dragons ?? 0, minutes: l.minutes, terrain: l.terrain, level: i };
}

// --- Quests: levels with goals ------------------------------------------------------------------

/** Things to carry in the quests: where each goes, and whether it slows you. */
export type QuestItemId = "bell" | "churn" | "letter" | "lantern" | "egg";
export const QUEST_ITEMS: Record<QuestItemId, { name: string; emoji: string; drop: string; dropName: string; heavy?: boolean }> = {
  bell: { name: "the lost bell", emoji: "🔔", drop: "🏠", dropName: "the barn" },
  churn: { name: "a milk churn", emoji: "🥛", drop: "🏠", dropName: "the barn" },
  letter: { name: "a letter", emoji: "✉️", drop: "📮", dropName: "its mailbox" },
  lantern: { name: "a lantern", emoji: "🏮", drop: "⛺", dropName: "the camp" },
  egg: { name: "a golden egg", emoji: "🥚", drop: "🪺", dropName: "the nest", heavy: true },
};
/** A heavy thing carried makes each step this much slower. */
export const HEAVY_PACE = 1.35;
/** In a quest, your sheep slips out of a pen by itself after this long (if nobody frees it first). */
export const QUEST_ESCAPE = 10;

/**
 * One part of a quest. Flags: walk to each (in any order, or numbered in
 * order). Fetch: pick things up (one at a time) and carry each where it
 * goes: back to where the flock started, to one place out on the map, or
 * each to its own place.
 */
export type QuestGoal = { kind: "flags"; n: number; ordered?: boolean } | { kind: "fetch"; n: number; item: QuestItemId; to: "start" | "one" | "own" };

/** A quest level: played as a sheep, with goals to finish before time runs out. */
export interface FlockQuest {
  name: string;
  emoji: string;
  terrain: Terrain;
  sheep: number;
  wolves: number;
  bears?: number;
  sharks?: number;
  dragons?: number;
  minutes: number;
  /** Done one after another (everything in one goal before the next opens). */
  goals: QuestGoal[];
  blurb: string;
}

/** The ten quests, each harder than the last: more hunters, more to do, further to go. */
export const FLOCK_QUESTS: readonly FlockQuest[] = [
  { name: "First Flag", emoji: "🚩", terrain: "meadow", sheep: 6, wolves: 1, minutes: 2, goals: [{ kind: "flags", n: 1 }], blurb: "Run to the flag across the meadow before the wolf gets you." },
  { name: "Over the River", emoji: "🏞️", terrain: "river", sheep: 6, wolves: 2, minutes: 2, goals: [{ kind: "flags", n: 2 }], blurb: "Two flags across the rivers. Plank bridges are for sheep only; wolves need a ford." },
  { name: "The Lost Bell", emoji: "🔔", terrain: "forest", sheep: 6, wolves: 2, minutes: 3, goals: [{ kind: "fetch", n: 1, item: "bell", to: "start" }], blurb: "The flock's bell is lost in the pines: find it and bring it back to the barn." },
  { name: "Flag Trail", emoji: "❄️", terrain: "snow", sheep: 7, wolves: 2, minutes: 3, goals: [{ kind: "flags", n: 4, ordered: true }], blurb: "Four flags in order, 1 to 4, through deep snow that slows everyone." },
  { name: "Milk Run", emoji: "🥛", terrain: "volcano", sheep: 7, wolves: 2, minutes: 3, goals: [{ kind: "fetch", n: 2, item: "churn", to: "one" }], blurb: "Carry two milk churns, one at a time, to the barn across the badlands." },
  { name: "Lanterns on the Shore", emoji: "🏮", terrain: "coast", sheep: 7, wolves: 2, sharks: 1, minutes: 3, goals: [{ kind: "flags", n: 3 }, { kind: "fetch", n: 1, item: "lantern", to: "one" }], blurb: "Reach three flags on the shore, then carry a lantern to the camp. Sharks snap at the water's edge." },
  { name: "Five Flags", emoji: "🌾", terrain: "plains", sheep: 8, wolves: 4, minutes: 4, goals: [{ kind: "flags", n: 5 }], blurb: "Five flags spread over the biggest map. Run!" },
  { name: "Island Post", emoji: "✉️", terrain: "islands", sheep: 8, wolves: 2, sharks: 2, minutes: 4, goals: [{ kind: "fetch", n: 3, item: "letter", to: "own" }], blurb: "Three letters, each to its own mailbox (the same number), across islands in a shark sea." },
  { name: "Summit Relay", emoji: "🏔️", terrain: "summit", sheep: 8, wolves: 3, bears: 1, minutes: 4, goals: [{ kind: "flags", n: 3, ordered: true }, { kind: "fetch", n: 2, item: "bell", to: "start" }], blurb: "Three flags in order over the mountain top, then two bells back to the barn." },
  { name: "Dragon's Hoard", emoji: "🐉", terrain: "lair", sheep: 8, wolves: 2, bears: 1, dragons: 1, minutes: 4, goals: [{ kind: "fetch", n: 3, item: "egg", to: "start" }], blurb: "Bring three golden eggs back to the nest in the hoard. They're heavy (you walk slower with one), and a dragon flies over the lava." },
];

/** The options for playing a quest. */
export function questOptions(i: number): FlockOptions {
  const q = FLOCK_QUESTS[i];
  return { side: "sheep", sheep: q.sheep, wolves: q.wolves, bears: q.bears ?? 0, sharks: q.sharks ?? 0, dragons: q.dragons ?? 0, minutes: q.minutes, terrain: q.terrain, level: null, quest: i };
}

/** A place in a quest: a flag, something to pick up, or where to take it. */
export interface QuestSpot {
  x: number;
  y: number;
  kind: "flag" | "item" | "drop";
  /** Open once every spot of an earlier stage is done. */
  stage: number;
  /** A flag's number (in order) or which pair an item and its drop are (a drop for every item: -1). */
  n: number;
  item?: QuestItemId;
  done: boolean;
  /** An item being carried (it goes where its carrier goes). */
  held?: boolean;
  /** A drop: how many it takes, and how many it has. */
  need?: number;
  got?: number;
}

export interface QuestState {
  index: number;
  spots: QuestSpot[];
  /** Flags in order show their numbers. */
  ordered: boolean;
  /** The item your sheep carries (its spot), or -1. */
  carrying: number;
}

/** What the ground is, tile by tile. Water, lava and obstacles (rocks, pines, boulders) block the way on land. */
export const GROUND = { grass: 0, water: 1, lava: 2, slow: 3, bridge: 4, dirt: 5, obstacle: 6, sand: 7, void: 8, gold: 9 } as const;
const blocks = (g: number) => g === GROUND.water || g === GROUND.lava || g === GROUND.obstacle || g === GROUND.void;
/** Gold a sheep picks up from a nugget. */
export const NUGGET = 5;

export interface Farm {
  id: number;
  kind: FarmId;
  x: number;
  y: number;
  size: 1 | 2;
  hp: number;
  /** Bites it takes when whole. */
  maxHp: number;
  owner: number;
  /** Gold put into it, building and upgrading (half comes back when it's cleared). */
  spent: number;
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
  /** Played by a person (not the computer). */
  player: boolean;
  /** Which person ("me" on your own; their id online). */
  pilot: string | null;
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
  /** Where it has stayed (within three tiles) since when: bears go for sheep that camp. */
  camp: { x: number; y: number; since: number };
}

/** A hunter (the name is from when they were all wolves). */
export interface Wolf extends Mover {
  kind: HunterKind;
  stunUntil: number;
  sprintUntil: number;
  sprintReady: number;
  nextBite: number;
  caught: number;
  broken: number;
  /** Its den, where it drags the sheep it catches: a pen of 4 × 4 tiles from here. */
  pen: { x: number; y: number };
}
export type Hunter = Wolf;

export interface FlockOptions {
  sheep: number;
  wolves: number;
  bears?: number;
  sharks?: number;
  dragons?: number;
  /** Your side: the sheep, or the hunters ("wolf"). */
  side: "sheep" | "wolf";
  /** On the hunters' side, which kind you are (a wolf if not given). */
  as?: HunterKind;
  /** Minutes the round lasts. */
  minutes: number;
  terrain?: Terrain;
  /** Which level this is (none: free play). */
  level?: number | null;
  /** Which quest this is (none: not a quest). */
  quest?: number | null;
  /** Everyone played by the computer (for testing the balance). */
  watch?: boolean;
  /** Online: who plays which animal ("s0" the first sheep, "h2" the third hunter), by their id. Everyone else is the computer. */
  pilots?: Record<string, string>;
}

/** What just happened: `tone` says whose good news it is; `to`, a message for one person only. */
export interface FlockEvent {
  t: number;
  text: string;
  /** Good news from your side's point of view (on your own). */
  good: boolean;
  tone: "sheep" | "hunters" | "good" | "bad";
  to?: string;
}

export interface Flock {
  w: number;
  h: number;
  t: number;
  length: number;
  side: "sheep" | "wolf";
  terrain: Terrain;
  level: number | null;
  /** Ground the way's blocked by on land (water, lava, rocks and trees). */
  rock: Uint8Array;
  ground: Uint8Array;
  farmAt: Int32Array;
  farms: Map<number, Farm>;
  nextFarm: number;
  /** Goes up whenever a farm is built, bitten, upgraded or cleared, or a nugget picked up (online: when to send them again). */
  farmsVersion: number;
  /** The gold nuggets picked up so far (tiles). */
  picked: number[];
  sheep: Sheep[];
  /** The hunters: wolves, bears and sharks. */
  wolves: Wolf[];
  over: boolean;
  winner: "sheep" | "hunters" | null;
  /** Did your side win? */
  won: boolean | null;
  /** What just happened, newest last (a few). */
  events: FlockEvent[];
  /** Each person's last tap at one of their own farms (a second tap soon after clears it). */
  taps: Record<string, { dir: Dir; farm: number; t: number }>;
  /** A quest's goals (null: not a quest). */
  quest: QuestState | null;
  /** The computer's maps (redone a few times a second). */
  reach: Int16Array;
  chase: Partial<Record<HunterKind, Float64Array>>;
  thinkAt: number;
}

export interface FlockInput {
  /** The way the player is holding to walk. */
  move: Dir | null;
  /** Build (a sheep) or bite (a hunter) this way, once. */
  act: Dir | null;
  farm: BuildId;
  /** A sprint, once. */
  sprint?: boolean;
}

const FAR = 9999;
const idx = (f: Flock, x: number, y: number) => y * f.w + x;
const inside = (f: Flock, x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h;

/** A tile is open: no water, lava, rock or tree, and no farm. */
export const open = (f: Flock, x: number, y: number) => inside(f, x, y) && !f.rock[idx(f, x, y)] && f.farmAt[idx(f, x, y)] < 0;

/** Can a land hunter stand with its top-left corner here (all four tiles open)? */
export const wolfFits = (f: Flock, x: number, y: number) => open(f, x, y) && open(f, x + 1, y) && open(f, x, y + 1) && open(f, x + 1, y + 1);

const wet = (f: Flock, x: number, y: number) => inside(f, x, y) && f.ground[idx(f, x, y)] === GROUND.water;
/** Water a shark can swim in: open water, and under plank bridges, but not under a farm built on a bridge. */
const swim = (f: Flock, x: number, y: number) => inside(f, x, y) && (f.ground[idx(f, x, y)] === GROUND.water || f.ground[idx(f, x, y)] === GROUND.bridge) && f.farmAt[idx(f, x, y)] < 0;
/** Can a shark be here (all four tiles water, or bridges over it with no farm on them)? */
export const seaFits = (f: Flock, x: number, y: number) => swim(f, x, y) && swim(f, x + 1, y) && swim(f, x, y + 1) && swim(f, x + 1, y + 1);

/** Can a flier be here (all four tiles on the map, none with a farm)? */
export const skyFits = (f: Flock, x: number, y: number) => {
  for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 2; xx++) if (!inside(f, xx, yy) || f.farmAt[idx(f, xx, yy)] >= 0) return false;
  return true;
};

type Way = "land" | "sea" | "air";
const wayOf = (kind: HunterKind): Way => (HUNTERS[kind].swims ? "sea" : HUNTERS[kind].flies ? "air" : "land");
const FITS: Record<Way, (f: Flock, x: number, y: number) => boolean> = { land: wolfFits, sea: seaFits, air: skyFits };
const fits = (f: Flock, kind: HunterKind, x: number, y: number) => FITS[wayOf(kind)](f, x, y);

/** Steps a hunter is from a tile: 0 standing on it, 1 right beside it, 2 a leap away. */
function gap(w: { x: number; y: number }, x: number, y: number) {
  const dx = x < w.x ? w.x - x : x > w.x + 1 ? x - w.x - 1 : 0;
  const dy = y < w.y ? w.y - y : y > w.y + 1 ? y - w.y - 1 : 0;
  return dx + dy;
}
const covers = (w: { x: number; y: number }, x: number, y: number) => gap(w, x, y) === 0;

/** Where a hunter can stand (top-left corners, from a tile) to be within so many steps of it. */
function nearSpots(reach: number): [number, number][] {
  const out: [number, number][] = [];
  for (let oy = -reach - 1; oy <= reach; oy++) for (let ox = -reach - 1; ox <= reach; ox++) if (gap({ x: ox, y: oy }, 0, 0) <= reach) out.push([ox, oy]);
  return out;
}
const NEAR = nearSpots(1);
const NEAR2 = nearSpots(2);

const awake = (f: Flock) => f.t >= RELEASE;
const pilotOf = (m: Mover) => m.pilot ?? "me";

function say(f: Flock, text: string, tone: FlockEvent["tone"], to?: string) {
  const good = tone === "good" || (tone === "sheep" ? f.side === "sheep" : tone === "hunters" ? f.side === "wolf" : false);
  f.events.push(to ? { t: f.t, text, good, tone, to } : { t: f.t, text, good, tone });
  if (f.events.length > 6) f.events.shift();
}

/** Is this news good for someone on this side? */
export const eventGood = (e: Pick<FlockEvent, "tone">, side: "sheep" | "wolf") => e.tone === "good" || (side === "sheep" ? e.tone === "sheep" : e.tone === "hunters");

const touchFarms = (f: Flock) => {
  f.farmsVersion++;
};

// --- Making the land ----------------------------------------------------------------------------

function setGround(f: Flock, x: number, y: number, g: number) {
  if (!inside(f, x, y)) return;
  const k = idx(f, x, y);
  // Nothing in the way is ever put on a bridge: a crossing always stays a crossing.
  if (g === GROUND.obstacle && f.ground[k] === GROUND.bridge) return;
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

/** Little clumps of rocks (or trees, or boulders), on land only. */
function clumps(f: Flock, count: number, most: number, random: () => number) {
  for (let k = 0; k < count; k++) {
    const cx = 2 + Math.floor(random() * (f.w - 4));
    const cy = 2 + Math.floor(random() * (f.h - 4));
    const n = 1 + Math.floor(random() * most);
    for (let i = 0; i < n; i++) {
      const x = cx + Math.floor(random() * 3) - 1;
      const y = cy + Math.floor(random() * 3) - 1;
      const g = inside(f, x, y) ? f.ground[idx(f, x, y)] : -1;
      if (g === GROUND.grass || g === GROUND.sand || g === GROUND.slow) setGround(f, x, y, GROUND.obstacle);
    }
  }
}

/** A winding band of water or lava across the map, two tiles thick (or more); returns where it runs. */
function river(f: Flock, across: boolean, at: number, from: number, to: number, g: number, random: () => number, thick = 2): [number, number][] {
  const phase = random() * 6;
  const sway = 2 + random() * 2;
  const run: [number, number][] = [];
  for (let i = from; i <= to; i++) {
    const c = Math.round(at + Math.sin(i / 5 + phase) * sway);
    for (let j = 0; j < thick; j++) {
      const [x, y] = across ? [i, c + j] : [c + j, i];
      setGround(f, x, y, g);
    }
    run.push(across ? [i, c] : [c, i]);
  }
  return run;
}

/** Crossings over a river: planks one tile wide (sheep only) unless said, or fords three wide (wolves too). */
function crossings(f: Flock, run: [number, number][], across: boolean, planks: number, fords: number, plank: number, ford: number, random: () => number, thick = 2, plankWide = 1) {
  const n = run.length;
  const spots: number[] = [];
  for (let i = 0; i < planks + fords; i++) spots.push(Math.floor(((i + 0.5 + (random() - 0.5) * 0.5) / (planks + fords)) * n));
  // Mix the fords in among the planks.
  const fordAt = new Set<number>();
  for (let i = 0; i < fords; i++) fordAt.add(Math.floor(((i + 0.5) / fords) * (planks + fords)));
  spots.forEach((s, i) => {
    const width = fordAt.has(i) ? 3 : plankWide;
    for (let w = 0; w < width; w++) {
      const p = run[Math.max(0, Math.min(n - 1, s + w))];
      if (!p) continue;
      for (let j = -1; j < thick + 1; j++) {
        const [x, y] = across ? [p[0], p[1] + j] : [p[0] + j, p[1]];
        if (inside(f, x, y) && blocks(f.ground[idx(f, x, y)]) && f.ground[idx(f, x, y)] !== GROUND.obstacle) setGround(f, x, y, width > 1 ? ford : plank);
      }
    }
  });
}

/** Sand along every shore (land within `width` tiles of the water). */
function beaches(f: Flock, width: number) {
  const near = new Uint8Array(f.w * f.h);
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      if (!wet(f, x, y)) continue;
      for (let yy = y - width; yy <= y + width; yy++) for (let xx = x - width; xx <= x + width; xx++) if (inside(f, xx, yy)) near[idx(f, xx, yy)] = 1;
    }
  for (let k = 0; k < near.length; k++) if (near[k] && f.ground[k] === GROUND.grass) f.ground[k] = GROUND.sand;
}

/** Where the dens go on each terrain (on land): the corners first, then the middles of the edges. */
function denSlots(terrain: Terrain, w: number, h: number): [number, number][] {
  const mx = Math.floor(w / 2) - 1;
  const my = Math.floor(h / 2) - 1;
  if (terrain === "coast") {
    // The sea is on the right: dens along the land.
    const a = Math.floor(w * 0.22);
    const b = Math.floor(w * 0.42);
    return [[1, 1], [1, h - 3], [a, 1], [a, h - 3], [1, my], [b, 1], [b, h - 3], [a, my]];
  }
  // On each outer island (or cloud, or rainbow platform), toward the map's edge (leaving the inner side for homes).
  const layout = terrain === "islands" ? ISLANDS : terrain === "clouds" ? CLOUD_ISLES : terrain === "rainbow" ? RAINBOW_PADS : null;
  if (terrain === "summit") return [[4, 4], [w - 6, h - 6], [w - 6, 4], [4, h - 6], [mx, 3], [mx, h - 5], [3, my], [w - 5, my]];
  if (layout)
    return layout.slice(0, 8).map(([x, y]) => [
      Math.max(1, Math.min(w - 3, Math.round(x * w) - 1 + Math.sign(x - 0.5) * 4)),
      Math.max(1, Math.min(h - 3, Math.round(y * h) - 1 + Math.sign(y - 0.5) * 3)),
    ] as [number, number]);
  return [[1, 1], [w - 3, h - 3], [w - 3, 1], [1, h - 3], [mx, 1], [mx, h - 3], [1, my], [w - 3, my]];
}

/** Cloud Kingdom's islands: like the Archipelago's, but looser and of more varied sizes. */
const CLOUD_ISLES: [number, number, number][] = [
  [0.14, 0.2, 0.13],
  [0.86, 0.8, 0.13],
  [0.85, 0.19, 0.12],
  [0.15, 0.8, 0.12],
  [0.4, 0.13, 0.1],
  [0.6, 0.87, 0.1],
  [0.1, 0.5, 0.1],
  [0.9, 0.5, 0.11],
  [0.5, 0.5, 0.2],
];

/** Rainbow Road's cloud platforms: eight in a ring, one in the middle. */
const RAINBOW_PADS: [number, number, number][] = [
  [0.12, 0.16, 0.09],
  [0.88, 0.84, 0.09],
  [0.88, 0.16, 0.09],
  [0.12, 0.84, 0.09],
  [0.5, 0.1, 0.085],
  [0.5, 0.9, 0.085],
  [0.08, 0.5, 0.085],
  [0.92, 0.5, 0.085],
  [0.5, 0.5, 0.15],
];

/** The Archipelago's islands (as fractions of the map): eight round the edge, each with a den, and the big one in the middle. */
const ISLANDS: [number, number, number][] = [
  [0.13, 0.18, 0.14],
  [0.87, 0.82, 0.14],
  [0.87, 0.18, 0.14],
  [0.13, 0.82, 0.14],
  [0.5, 0.14, 0.12],
  [0.5, 0.86, 0.12],
  [0.11, 0.5, 0.12],
  [0.89, 0.5, 0.12],
  [0.5, 0.5, 0.22],
];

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
    case "coast": {
      // The sea on the right, with a wavy shore; a deep bay into the land, and an inlet (with crossings) across it.
      const phase = random() * 6;
      for (let y = 0; y < h; y++) {
        const shore = Math.round(w * 0.64 + Math.sin(y / 6 + phase) * 3 + Math.sin(y / 2.3) * 1);
        for (let x = shore; x < w; x++) setGround(f, x, y, GROUND.water);
      }
      blob(f, w * 0.6, h * (0.4 + random() * 0.2), 7, 5, GROUND.water, random);
      // The inlet is wide enough for a shark: it swims right up under the crossings (three wide, so they're never a dead end).
      const inlet = river(f, true, h * (0.22 + random() * 0.1), Math.floor(w * 0.3), Math.floor(w * 0.66), GROUND.water, random, 4);
      crossings(f, inlet, true, 2, 1, GROUND.bridge, GROUND.bridge, random, 4, 3);
      beaches(f, 2);
      clumps(f, Math.round(area / 130), 3, random);
      for (let k = 0; k < 6; k++) blob(f, 3 + random() * w * 0.5, 3 + random() * (h - 6), 1.2 + random() * 1.8, 1.2 + random() * 1.8, GROUND.obstacle, random, 0.55);
      break;
    }
    case "plains":
      for (let k = 0; k < Math.round(area / 260); k++) blob(f, 3 + random() * (w - 6), 3 + random() * (h - 6), 1.5 + random() * 2.5, 1.5 + random() * 2.5, GROUND.obstacle, random, 0.55);
      for (let k = 0; k < 4; k++) blob(f, 6 + random() * (w - 12), 6 + random() * (h - 12), 2 + random() * 2.5, 1.5 + random() * 2, GROUND.water, random);
      for (let k = 0; k < 6; k++) blob(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 3 + random() * 4, 2 + random() * 3, GROUND.slow, random, 0.8);
      clumps(f, Math.round(area / 120), 3, random);
      break;
    case "islands": {
      // Sea everywhere, the islands on it, then plank walks three wide between them: some to the middle, and a ring round the edge.
      for (let k = 0; k < area; k++) {
        f.ground[k] = GROUND.water;
        f.rock[k] = 1;
      }
      const isles = ISLANDS.map(([x, y, r]) => [Math.round(x * w), Math.round(y * h), r * Math.min(w, h)] as [number, number, number]);
      for (const [x, y, r] of isles) blob(f, x, y, r * 1.25, r, GROUND.grass, random);
      const [cx, cy] = isles[8];
      for (let i = 0; i < 8; i++) {
        const [x, y] = isles[i];
        if (i % 2 === 0 || i >= 4) bar(f, x, y, cx, cy, 3);
      }
      const ring = [0, 4, 2, 7, 1, 5, 3, 6];
      for (let i = 0; i < ring.length; i++) {
        const [ax, ay] = isles[ring[i]];
        const [bx, by] = isles[ring[(i + 1) % ring.length]];
        bar(f, ax, ay, bx, by, 3);
      }
      beaches(f, 1);
      clumps(f, Math.round(area / 220), 3, random);
      break;
    }
    case "clouds": {
      // Open sky; cloud islands on it, fluffier in places; cloud bridges three wide between them; a few storm clouds.
      fillGround(f, GROUND.void);
      const isles = CLOUD_ISLES.map(([x, y, r]) => [Math.round(x * w), Math.round(y * h), r * Math.min(w, h)] as [number, number, number]);
      for (const [x, y, r] of isles) blob(f, x, y, r * 1.35, r, GROUND.grass, random);
      const [cx, cy] = isles[8];
      for (let i = 0; i < 8; i++) if (i % 2 === 1 || i >= 6) bar(f, isles[i][0], isles[i][1], cx, cy, 3);
      const ring = [0, 4, 2, 7, 1, 5, 3, 6];
      for (let i = 0; i < ring.length; i++) if (i !== 5) bar(f, isles[ring[i]][0], isles[ring[i]][1], isles[ring[(i + 1) % 8]][0], isles[ring[(i + 1) % 8]][1], 3);
      for (const [x, y, r] of isles) if (random() < 0.7) blobOn(f, x + (random() - 0.5) * r, y + (random() - 0.5) * r, r * 0.45, r * 0.35, GROUND.slow, GROUND.grass, random);
      clumps(f, Math.round(area / 260), 2, random);
      break;
    }
    case "summit": {
      // The flat top of a mountain: a drop to the sky all round (rounded at the corners), crevasses across it with ice bridges, rocky outcrops and drifts of deep snow.
      const R = 7;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const edge = 1 + Math.round(1 + Math.sin(x * 0.55 + y * 0.31) + Math.sin(x * 0.17 - y * 0.43));
          const dx = Math.max(0, R - x, x - (w - 1 - R));
          const dy = Math.max(0, R - y, y - (h - 1 - R));
          const out = Math.min(x, y, w - 1 - x, h - 1 - y) < edge || Math.hypot(dx, dy) > R;
          setGround(f, x, y, out ? GROUND.void : GROUND.grass);
        }
      for (let k = 0; k < 2; k++) {
        const across = k === 0;
        const run = river(f, across, across ? h * (0.3 + random() * 0.1) : w * (0.62 + random() * 0.1), across ? 3 : 3, across ? w - 4 : h - 4, GROUND.void, random);
        crossings(f, run, across, 3, 1, GROUND.bridge, GROUND.bridge, random, 2, 3);
      }
      for (let k = 0; k < Math.round(area / 170); k++) blobOn(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 1 + random() * 2.2, 1 + random() * 1.8, GROUND.obstacle, GROUND.grass, random, 0.7);
      for (let k = 0; k < 8; k++) blobOn(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 2 + random() * 3.5, 1.5 + random() * 2.5, GROUND.slow, GROUND.grass, random, 0.85);
      break;
    }
    case "rainbow": {
      // Open sky; cloud platforms in a ring and one in the middle; rainbows five wide arching between them.
      fillGround(f, GROUND.void);
      const pads = RAINBOW_PADS.map(([x, y, r]) => [Math.round(x * w), Math.round(y * h), r * Math.min(w, h)] as [number, number, number]);
      const arc = (a: [number, number, number], b: [number, number, number], bulge: number) => {
        const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // Bow outward, away from the middle of the map.
        let [px, py] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        if (px * (mx - w / 2) + py * (my - h / 2) < 0) [px, py] = [-px, -py];
        const [qx, qy] = [mx + px * len * bulge, my + py * len * bulge];
        for (let t = 0; t <= 1; t += 0.5 / len) {
          const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * qx + t * t * b[0];
          const y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * qy + t * t * b[1];
          for (let yy = Math.floor(y - 2.5); yy <= y + 2.5; yy++) for (let xx = Math.floor(x - 2.5); xx <= x + 2.5; xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= 6.5) setGround(f, xx, yy, GROUND.grass);
        }
      };
      const ring = [0, 4, 2, 7, 1, 5, 3, 6];
      for (let i = 0; i < 8; i++) arc(pads[ring[i]], pads[ring[(i + 1) % 8]], 0.28);
      for (const i of [4, 5, 6, 7]) arc(pads[i], pads[8], 0.12);
      for (const [x, y, r] of pads) blob(f, x, y, r * 1.3, r, GROUND.sand, random);
      break;
    }
    case "goldmtn": {
      // Golden gravel, big crags, a canyon (to the sky below) with three bridges, scree, and nuggets.
      for (let k = 0; k < Math.round(area / 120); k++) blob(f, 3 + random() * (w - 6), 3 + random() * (h - 6), 1.5 + random() * 2.8, 1.2 + random() * 2.2, GROUND.obstacle, random, 0.65);
      const canyon = river(f, false, w * (0.42 + random() * 0.16), 0, h - 1, GROUND.void, random, 3);
      crossings(f, canyon, false, 2, 1, GROUND.bridge, GROUND.bridge, random, 3, 3);
      for (let k = 0; k < 7; k++) blobOn(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 2 + random() * 3, 1.5 + random() * 2.5, GROUND.slow, GROUND.grass, random, 0.8);
      nuggets(f, Math.round(area / 55), random);
      break;
    }
    case "crystal": {
      // Caves grown like a living thing: start random, then each tile copies most of its neighbours (cellular automaton).
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) setGround(f, x, y, x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || random() < 0.42 ? GROUND.obstacle : GROUND.grass);
      for (let round = 0; round < 4; round++) {
        const walls = f.ground.map((g, k) => {
          const x = k % w;
          const y = (k - x) / w;
          let n = 0;
          for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (!inside(f, xx, yy) || f.ground[idx(f, xx, yy)] === GROUND.obstacle) n++;
          return n >= 5 ? 1 : 0;
        });
        walls.forEach((wall, k) => setGround(f, k % w, (k - (k % w)) / w, wall ? GROUND.obstacle : GROUND.grass));
      }
      for (let k = 0; k < 3; k++) blobOn(f, 6 + random() * (w - 12), 6 + random() * (h - 12), 2 + random() * 2.5, 1.5 + random() * 2, GROUND.water, GROUND.grass, random);
      for (let k = 0; k < 6; k++) blobOn(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 1.5 + random() * 2.5, 1.5 + random() * 2, GROUND.slow, GROUND.grass, random, 0.8);
      break;
    }
    case "moon": {
      // Dust, craters (a rim with a way in, and soft dust inside), a rille (a deep trench) with bridges, and boulders.
      for (let k = 0; k < Math.round(area / 330); k++) {
        const cx = 6 + random() * (w - 12);
        const cy = 6 + random() * (h - 12);
        const r = 3 + random() * 3;
        const gap = random() * Math.PI * 2;
        blobOn(f, cx, cy, r - 0.8, r - 0.8, GROUND.slow, GROUND.grass, random, 0.9);
        for (let a = 0; a < Math.PI * 2; a += 0.5 / r) {
          const off = Math.abs(((a - gap + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (off < 0.55 || Math.abs(off - Math.PI) < 0.4) continue;
          setGround(f, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), GROUND.obstacle);
        }
      }
      const rille = river(f, true, h * (0.62 + random() * 0.12), 0, w - 1, GROUND.void, random);
      crossings(f, rille, true, 3, 1, GROUND.bridge, GROUND.bridge, random, 2, 3);
      clumps(f, Math.round(area / 140), 3, random);
      break;
    }
    case "lair": {
      // Dark rock; a lava moat round the hoard in the middle (four crossings); lava streams, ash and black rocks outside; gold in the hoard.
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.27;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = Math.hypot((x - cx) / 1.3, y - cy);
          if (d >= R && d < R + 2.6) setGround(f, x, y, GROUND.lava);
        }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        for (let t = R - 2; t < R + 4; t++) for (let j = -1; j <= 1; j++) setGround(f, Math.round(cx + dx * t * 1.3 + (dy ? j : 0)), Math.round(cy + dy * t + (dx ? j : 0)), GROUND.dirt);
      for (let k = 0; k < 2; k++) {
        const run = river(f, false, k ? w * 0.12 : w * 0.88, 0, h - 1, GROUND.lava, random);
        crossings(f, run, false, 0, 3, GROUND.dirt, GROUND.dirt, random);
      }
      for (let k = 0; k < 8; k++) blobOn(f, 4 + random() * (w - 8), 4 + random() * (h - 8), 2 + random() * 3, 1.5 + random() * 2.5, GROUND.slow, GROUND.grass, random, 0.8);
      clumps(f, Math.round(area / 110), 4, random);
      // The hoard.
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) if (Math.hypot((x - cx) / 1.3, y - cy) < R - 2 && f.ground[idx(f, x, y)] === GROUND.grass && random() < 0.16) setGround(f, x, y, GROUND.gold);
      break;
    }
  }
}

/** Every tile one kind of ground. */
function fillGround(f: Flock, g: number) {
  for (let k = 0; k < f.ground.length; k++) {
    f.ground[k] = g;
    f.rock[k] = blocks(g) ? 1 : 0;
  }
}

/** Like blob, but only over one kind of ground (deep snow only on snow, a lake only on the cave floor). */
function blobOn(f: Flock, cx: number, cy: number, rx: number, ry: number, g: number, on: number, random: () => number, fill = 1) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (inside(f, x, y) && f.ground[idx(f, x, y)] === on && d <= 1 - random() * 0.25 && random() < fill) setGround(f, x, y, g);
    }
}

/** Gold nuggets scattered on open ground. */
function nuggets(f: Flock, count: number, random: () => number) {
  for (let n = 0, tries = 0; n < count && tries < count * 40; tries++) {
    const x = 2 + Math.floor(random() * (f.w - 4));
    const y = 2 + Math.floor(random() * (f.h - 4));
    if (f.ground[idx(f, x, y)] !== GROUND.grass) continue;
    setGround(f, x, y, GROUND.gold);
    n++;
  }
}

/** A plank walk across the water, so wide, from one place to another (an L shape): sharks swim under it. */
function bar(f: Flock, ax: number, ay: number, bx: number, by: number, wide: number) {
  const lay = (x: number, y: number) => {
    if (inside(f, x, y) && (wet(f, x, y) || f.ground[idx(f, x, y)] === GROUND.void)) setGround(f, x, y, GROUND.bridge);
  };
  const sx = Math.sign(bx - ax);
  for (let x = ax; x !== bx + sx && sx !== 0; x += sx) for (let j = 0; j < wide; j++) lay(x, ay + j);
  const sy = Math.sign(by - ay);
  for (let y = ay; y !== by + sy && sy !== 0; y += sy) for (let j = 0; j < wide; j++) lay(bx + j, y);
}

/** Open the way, two tiles wide, from one place to another (water becomes a ford, lava cools, rocks go). */
function carve(f: Flock, ax: number, ay: number, bx: number, by: number, wide: number) {
  const clear = (x: number, y: number) => {
    if (!inside(f, x, y) || !f.rock[idx(f, x, y)]) return;
    const g = f.ground[idx(f, x, y)];
    setGround(f, x, y, g === GROUND.water || g === GROUND.void ? GROUND.bridge : g === GROUND.lava ? GROUND.dirt : GROUND.grass);
  };
  const sx = Math.sign(bx - ax);
  for (let x = ax; x !== bx + sx && sx !== 0; x += sx) for (let j = 0; j < wide; j++) clear(x, ay + j);
  const sy = Math.sign(by - ay);
  for (let y = ay; y !== by + sy && sy !== 0; y += sy) for (let j = 0; j < wide; j++) clear(bx + j, y);
}

/** Where land hunters can stand, walking from a spot (before any farms). */
function wolfLand(f: Flock, from: [number, number]): Uint8Array {
  const seen = new Uint8Array(f.w * f.h);
  const queue = [idx(f, from[0], from[1])];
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

/** Tiles no land hunter could ever stand on or beside: there are none, so nowhere's a perfect hiding place. */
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

/** Make sure every den, home and open tile can be reached by the land hunters (from the first den). */
function joinUp(f: Flock, dens: [number, number][]) {
  const cx = Math.floor(f.w / 2) - 1;
  const cy = Math.floor(f.h / 2) - 1;
  const first = dens[0];
  for (let round = 0; round < 8; round++) {
    let land = wolfLand(f, first);
    let changed = false;
    // Every den joined to the middle, and the middle to the first den.
    if (!land[idx(f, cx, cy)]) {
      carve(f, first[0], first[1], cx, cy, 2);
      changed = true;
      land = wolfLand(f, first);
    }
    for (const [x, y] of dens)
      if (!land[idx(f, x, y)]) {
        carve(f, x, y, cx, cy, 2);
        changed = true;
      }
    if (changed) land = wolfLand(f, first);
    // Pockets no hunter can get near: little ones are filled in, bigger ones get a way in.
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
  for (const k of hidingPlaces(f, wolfLand(f, first))) setGround(f, k % f.w, (k - (k % f.w)) / f.w, GROUND.obstacle);
}

/** The water spot (for a shark) nearest a place, or null if there's no water a shark fits in. */
/** The biggest stretch of water a shark can swim all round (where it can be, by top-left corner). */
function mainSea(f: Flock): Uint8Array {
  const region = new Int32Array(f.w * f.h).fill(-1);
  let best = -1;
  let bestSize = 0;
  for (let k = 0; k < region.length; k++) {
    const x0 = k % f.w;
    const y0 = (k - x0) / f.w;
    if (region[k] >= 0 || !seaFits(f, x0, y0)) continue;
    const q = [k];
    region[k] = k;
    for (let i = 0; i < q.length; i++) {
      const x = q[i] % f.w;
      const y = (q[i] - x) / f.w;
      for (const [dx, dy] of DIRS.map((d) => DV[d])) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inside(f, nx, ny) || region[idx(f, nx, ny)] >= 0 || !seaFits(f, nx, ny)) continue;
        region[idx(f, nx, ny)] = k;
        q.push(idx(f, nx, ny));
      }
    }
    if (q.length > bestSize) {
      bestSize = q.length;
      best = k;
    }
  }
  return Uint8Array.from(region, (r) => (r === best && best >= 0 ? 1 : 0));
}

function nearestSea(f: Flock, x0: number, y0: number, taken: { x: number; y: number }[], sea: Uint8Array): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestD = Infinity;
  for (let y = 0; y + 1 < f.h; y++)
    for (let x = 0; x + 1 < f.w; x++) {
      if (!sea[idx(f, x, y)] || taken.some((t) => Math.abs(t.x - x) < 3 && Math.abs(t.y - y) < 3)) continue;
      const d = Math.abs(x - x0) + Math.abs(y - y0);
      if (d < bestD) {
        best = { x, y };
        bestD = d;
      }
    }
  return best;
}

/** How many hunters of each kind a round will have (no sharks without water; at most eight in all; at least one). */
export function hunterCounts(opts: Pick<FlockOptions, "wolves" | "bears" | "sharks" | "dragons" | "terrain">): Record<HunterKind, number> {
  const sea = TERRAINS[opts.terrain ?? "meadow"].sea === true;
  const clamp = (n: number | undefined) => Math.max(0, Math.floor(n ?? 0));
  let wolves = clamp(opts.wolves);
  let bears = clamp(opts.bears);
  let sharks = sea ? clamp(opts.sharks) : 0;
  let dragons = clamp(opts.dragons);
  if (wolves + bears + sharks + dragons === 0) wolves = 1;
  // Too many: fewest sharks first, then bears, then dragons, then wolves.
  while (wolves + bears + sharks + dragons > MAX_HUNTERS) {
    if (sharks > 0) sharks--;
    else if (bears > 0) bears--;
    else if (dragons > 0) dragons--;
    else wolves--;
  }
  // A round with sharks still needs a hunter that can go inland.
  if (wolves + bears + dragons === 0 && sharks > 0) {
    wolves = 1;
    if (sharks + 1 > MAX_HUNTERS) sharks--;
  }
  return { wolf: wolves, bear: bears, shark: sharks, dragon: dragons };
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
    farmsVersion: 0,
    picked: [],
    sheep: [],
    wolves: [],
    over: false,
    winner: null,
    won: null,
    events: [],
    taps: {},
    quest: null,
    reach: new Int16Array(w * h).fill(FAR),
    chase: {},
    thinkAt: 0,
  };
  makeTerrain(f, random);
  const counts = hunterCounts(opts);
  const kinds: HunterKind[] = [...Array(counts.wolf).fill("wolf"), ...Array(counts.bear).fill("bear"), ...Array(counts.shark).fill("shark"), ...Array(counts.dragon).fill("dragon")];
  // The dens: one for each hunter (a pen of 4 × 4, on bare earth). Only the dens in use are cleared, so a river isn't cut short by an empty one.
  const dens = denSlots(terrain, w, h).slice(0, kinds.length);
  dens.forEach(([dx, dy]) => {
    for (let y = dy - 2; y <= dy + 3; y++) for (let x = dx - 2; x <= dx + 3; x++) setGround(f, x, y, x >= dx - 1 && x <= dx + 2 && y >= dy - 1 && y <= dy + 2 ? GROUND.dirt : GROUND.grass);
  });
  const allDens = denSlots(terrain, w, h);
  const nearDen = (x: number, y: number, d: number) => allDens.some(([cx, cy]) => Math.abs(cx - x) < d && Math.abs(cy - y) < d);
  // On the islands there's less room: homes may be nearer the dens and the shore.
  const denGap = terrain === "islands" ? 6 : 9;
  const shoreGap = 3;
  // The middle, where the flock starts, is clear.
  const mx = Math.floor(w / 2);
  const my = Math.floor(h / 2);
  for (let y = my - 2; y <= my + 2; y++) for (let x = mx - 4; x <= mx + 4; x++) setGround(f, x, y, terrain === "islands" ? GROUND.sand : GROUND.grass);
  // Homes for the sheep, spread out, away from the dens, on dry land (rocks and trees are cleared from them); away from the water too, with sharks about.
  const sheepCount = Math.max(1, Math.min(16, Math.floor(opts.sheep)));
  const homes: { x: number; y: number; door: Dir }[] = [];
  const damp = (x: number, y: number) => !inside(f, x, y) || [GROUND.water, GROUND.lava, GROUND.dirt, GROUND.void].includes(f.ground[idx(f, x, y)] as 1 | 2 | 5 | 8);
  const waterNear = (x: number, y: number, r: number) => {
    for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (wet(f, xx, yy)) return true;
    return false;
  };
  for (let tries = 0; homes.length < sheepCount && tries < 6000; tries++) {
    const x = 4 + Math.floor(random() * (w - 8));
    const y = 4 + Math.floor(random() * (h - 8));
    const spread = tries < 2000 ? 8 : tries < 3200 ? 6 : tries < 4200 ? 4 : 2;
    if (nearDen(x, y, denGap) || homes.some((o) => Math.abs(o.x - x) < spread && Math.abs(o.y - y) < spread)) continue;
    let dry = true;
    for (let yy = y - 2; yy <= y + 2 && dry; yy++) for (let xx = x - 2; xx <= x + 2 && dry; xx++) if (damp(xx, yy)) dry = false;
    const door = DIRS[Math.floor(random() * 4)];
    const [dx, dy] = DV[door];
    if (!dry || damp(x + dx * 3, y + dy * 3) || damp(x + dx * 4, y + dy * 4)) continue;
    if (counts.shark > 0 && tries < 4500 && waterNear(x, y, shoreGap)) continue;
    homes.push({ x, y, door });
  }
  while (homes.length < sheepCount) homes.push({ x: mx, y: my, door: DIRS[homes.length % 4] });
  for (const hm of homes) {
    for (let y = hm.y - 2; y <= hm.y + 2; y++) for (let x = hm.x - 2; x <= hm.x + 2; x++) setGround(f, x, y, GROUND.grass);
    const [dx, dy] = DV[hm.door];
    for (let r = 3; r <= 4; r++) setGround(f, hm.x + dx * r, hm.y + dy * r, GROUND.grass);
  }
  joinUp(f, allDens.slice(0, Math.max(1, dens.length)));

  // Who plays what: online, the pilots; on your own, you're the first sheep, or the first hunter of your kind.
  const pilots = opts.pilots;
  const mine = opts.side === "wolf" ? Math.max(0, kinds.indexOf(opts.as ?? "wolf")) : -1;
  const pilotFor = (key: string, isMine: boolean): string | null => (pilots ? (pilots[key] ?? null) : !opts.watch && isMine ? "me" : null);

  // The hunters: land ones in their dens, sharks in the water nearest theirs.
  const taken: { x: number; y: number }[] = [];
  const sea = counts.shark > 0 ? mainSea(f) : null;
  kinds.forEach((kind, i) => {
    const [dx, dy] = dens[i];
    let at = { x: dx, y: dy };
    if (kind === "shark") {
      const spot = sea && nearestSea(f, dx, dy, taken, sea);
      if (!spot) return;
      at = spot;
      taken.push(spot);
    }
    const pilot = pilotFor(`h${f.wolves.length}`, i === mine);
    f.wolves.push({
      id: f.wolves.length,
      kind,
      x: at.x,
      y: at.y,
      px: at.x,
      py: at.y,
      movedAt: -1,
      ready: RELEASE,
      player: pilot !== null,
      pilot,
      stunUntil: 0,
      sprintUntil: 0,
      sprintReady: RELEASE,
      nextBite: 0,
      caught: 0,
      broken: 0,
      pen: { x: dx - 1, y: dy - 1 },
    });
  });
  for (let i = 0; i < sheepCount; i++) {
    const sx = mx - 2 + (i % 5);
    const sy = my - 1 + Math.floor(i / 5);
    const pilot = pilotFor(`s${i}`, opts.side === "sheep" && i === 0);
    f.sheep.push({
      id: i,
      x: sx,
      y: sy,
      px: sx,
      py: sy,
      movedAt: -1,
      ready: 0,
      player: pilot !== null,
      pilot,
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
      camp: { x: sx, y: sy, since: 0 },
    });
  }
  if (typeof opts.quest === "number" && FLOCK_QUESTS[opts.quest]) f.quest = setupQuest(f, opts.quest, mx, my, random);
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
  if (def.upgradeOnly) return `A ${def.name.toLowerCase()} is made by upgrading`;
  if (s.gold < def.cost) return `Needs ${def.cost} gold`;
  const at = farmSpot(s.x, s.y, dir, def.size);
  for (let y = at.y; y < at.y + def.size; y++)
    for (let x = at.x; x < at.x + def.size; x++) {
      if (!open(f, x, y)) return "No room";
      if (f.sheep.some((o) => o.x === x && o.y === y)) return "A sheep's there";
      if (f.wolves.some((o) => covers(o, x, y))) return "A hunter's there";
      if (f.quest?.spots.some((sp) => !sp.done && Math.abs(sp.x - x) <= 1 && Math.abs(sp.y - y) <= 1)) return "Keep the quest spot clear";
    }
  return null;
}

export function build(f: Flock, s: Sheep, dir: Dir, kind: FarmId): boolean {
  if (f.t < s.buildReady || whyNotBuild(f, s, dir, kind)) return false;
  const def = FARMS[kind];
  const at = farmSpot(s.x, s.y, dir, def.size);
  const farm: Farm = { id: f.nextFarm++, kind, x: at.x, y: at.y, size: def.size, hp: def.hp, maxHp: def.hp, owner: s.id, spent: def.cost };
  f.farms.set(farm.id, farm);
  for (let y = at.y; y < at.y + def.size; y++) for (let x = at.x; x < at.x + def.size; x++) f.farmAt[idx(f, x, y)] = farm.id;
  s.gold -= def.cost;
  s.built++;
  s.buildReady = f.t + BUILD_WAIT;
  touchFarms(f);
  return true;
}

function removeFarm(f: Flock, farm: Farm) {
  for (let y = farm.y; y < farm.y + farm.size; y++) for (let x = farm.x; x < farm.x + farm.size; x++) f.farmAt[idx(f, x, y)] = -1;
  f.farms.delete(farm.id);
  touchFarms(f);
}

/** The farm right next to a sheep, that way (if any). */
export function farmBeside(f: Flock, s: Sheep, dir: Dir): Farm | null {
  const [dx, dy] = DV[dir];
  if (!inside(f, s.x + dx, s.y + dy)) return null;
  const id = f.farmAt[idx(f, s.x + dx, s.y + dy)];
  return id >= 0 ? (f.farms.get(id) ?? null) : null;
}

/**
 * A sheep clears a farm next to it that way: its own, or (a person's sheep)
 * anyone's. Half the gold put into it goes back to whoever built it.
 */
export function clearFarm(f: Flock, s: Sheep, dir: Dir, anyone = false): boolean {
  const farm = farmBeside(f, s, dir);
  if (!s.alive || !farm || (farm.owner !== s.id && !anyone)) return false;
  removeFarm(f, farm);
  const owner = f.sheep[farm.owner];
  if (owner) owner.gold += Math.floor(farm.spent / 2);
  return true;
}

/** Does this sheep have a workshop standing (so it can upgrade)? */
export const hasWorkshop = (f: Flock, s: Sheep) => [...f.farms.values()].some((m) => m.owner === s.id && m.kind === "workshop");

/** Why a sheep can't upgrade the farm beside it that way (null: it can). */
export function whyNotUpgrade(f: Flock, s: Sheep, dir: Dir): string | null {
  if (!s.alive) return "Caught";
  const farm = farmBeside(f, s, dir);
  if (!farm) return "Upgrades go on one of your farms: face it and press again";
  if (farm.owner !== s.id) return "That's another sheep's farm";
  const up = FARMS[farm.kind].upgrade;
  if (!up) return `A ${FARMS[farm.kind].name.toLowerCase()} can't be upgraded`;
  if (!hasWorkshop(f, s)) return "Build a 🔨 workshop first: it unlocks upgrades";
  if (s.gold < up.cost) return `Needs ${up.cost} gold for a ${FARMS[up.to].name.toLowerCase()}`;
  return null;
}

/** A sheep upgrades its farm beside it that way: it becomes the next kind (whole again). */
export function upgradeFarm(f: Flock, s: Sheep, dir: Dir): boolean {
  if (whyNotUpgrade(f, s, dir)) return false;
  const farm = farmBeside(f, s, dir)!;
  const up = FARMS[farm.kind].upgrade!;
  farm.kind = up.to;
  farm.hp = FARMS[up.to].hp;
  farm.maxHp = FARMS[up.to].hp;
  farm.spent += up.cost;
  s.gold -= up.cost;
  s.buildReady = f.t + BUILD_WAIT;
  touchFarms(f);
  return true;
}

/** A hunter bites the first farm in its way (a farm with no bites left falls). Sharks don't bite. */
function bite(f: Flock, wolf: Wolf, dir: Dir): boolean {
  const kind = HUNTERS[wolf.kind];
  if (kind.damage === 0 || f.t < wolf.nextBite || f.t < wolf.stunUntil) return false;
  const [dx, dy] = DV[dir];
  // The tiles in front of it, nearest first (a dragon's fire reaches further).
  const tiles: number[][] = [];
  for (let d = 1; d <= (kind.range ?? 1); d++) {
    const ax = dx > 0 ? wolf.x + 1 + d : wolf.x - d;
    const ay = dy > 0 ? wolf.y + 1 + d : wolf.y - d;
    if (dx) tiles.push([ax, wolf.y], [ax, wolf.y + 1]);
    else tiles.push([wolf.x, ay], [wolf.x + 1, ay]);
  }
  for (const [x, y] of tiles) {
    if (!inside(f, x, y)) continue;
    const id = f.farmAt[idx(f, x, y)];
    if (id < 0) continue;
    const farm = f.farms.get(id)!;
    farm.hp -= kind.damage;
    touchFarms(f);
    wolf.nextBite = f.t + kind.bite;
    wolf.ready = Math.max(wolf.ready, f.t + kind.bite * 0.6);
    const shock = FARMS[farm.kind].shock;
    if (shock) {
      wolf.stunUntil = f.t + shock;
      if (wolf.player) say(f, "Zap! An electric fence.", "bad", pilotOf(wolf));
    }
    if (farm.hp <= 0) {
      removeFarm(f, farm);
      wolf.broken++;
      const stun = FARMS[farm.kind].stun;
      if (stun) {
        wolf.stunUntil = Math.max(wolf.stunUntil, f.t + stun);
        if (wolf.player) say(f, "Ouch, thorns! Stung for a moment.", "bad", pilotOf(wolf));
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
  stepTo(f, s, nx, ny, SHEEP_STEP * (slow(f, nx, ny) ? SLOW_PACE : 1) * (carriesHeavy(f, s) ? HEAVY_PACE : 1));
  // A gold nugget: picked up on the way.
  const k = idx(f, nx, ny);
  if (f.ground[k] === GROUND.gold) {
    f.ground[k] = GROUND.grass;
    f.picked.push(k);
    s.gold += NUGGET;
    s.earned += NUGGET;
    touchFarms(f);
    if (s.player) say(f, `A gold nugget! +${NUGGET} gold.`, "good", pilotOf(s));
  }
  // Gone more than three tiles from where it was staying: it isn't camping there any more.
  if (Math.max(Math.abs(nx - s.camp.x), Math.abs(ny - s.camp.y)) > 3) s.camp = { x: nx, y: ny, since: f.t };
  for (const c of f.sheep) if (!c.alive && c.x === nx && c.y === ny) free(f, c, s);
  catches(f);
  return true;
}

/** A penned sheep set free by another. */
function free(f: Flock, c: Sheep, by: Sheep) {
  c.alive = true;
  c.camp = { x: c.x, y: c.y, since: f.t };
  c.safeUntil = f.t + FREED_SAFE;
  c.ready = f.t + 0.2;
  c.rescuing = -1;
  by.rescues++;
  if (by.rescuing === c.id) by.rescuing = -1;
  if (c.player) say(f, "Set free! Run for it.", "good", pilotOf(c));
  if (by.player) say(f, "You set a sheep free!", "good", pilotOf(by));
  if (!c.player && !by.player) say(f, "A sheep was set free from a pen.", "sheep");
}

/** A hunter steps one tile, or (on land) bites what's in the way. */
function wolfStep(f: Flock, wolf: Wolf, dir: Dir): boolean {
  if (!awake(f) || f.t < wolf.ready || f.t < wolf.stunUntil) return false;
  const kind = HUNTERS[wolf.kind];
  const [dx, dy] = DV[dir];
  const nx = wolf.x + dx;
  const ny = wolf.y + dy;
  if (nx < 0 || ny < 0 || nx + 1 >= f.w || ny + 1 >= f.h) return false;
  if (!fits(f, wolf.kind, nx, ny)) return kind.swims ? false : bite(f, wolf, dir);
  const deep = wayOf(wolf.kind) === "land" && (slow(f, nx, ny) || slow(f, nx + 1, ny) || slow(f, nx, ny + 1) || slow(f, nx + 1, ny + 1));
  stepTo(f, wolf, nx, ny, kind.step * (f.t < wolf.sprintUntil ? SPRINT_PACE : 1) * (deep ? SLOW_PACE : 1));
  catches(f);
  return true;
}

/** A free spot in a hunter's pen (not on another penned sheep). */
function penSpot(f: Flock, wolf: Wolf): { x: number; y: number } {
  const { x: px, y: py } = wolf.pen;
  const spots: [number, number][] = [];
  for (let y = py; y < py + 4; y++) for (let x = px; x < px + 4; x++) if (inside(f, x, y) && !f.rock[idx(f, x, y)]) spots.push([x, y]);
  // The middle of the pen last (that's where the hunter lies).
  spots.sort((a, b) => Math.abs(b[0] - px - 1.5) + Math.abs(b[1] - py - 1.5) - (Math.abs(a[0] - px - 1.5) + Math.abs(a[1] - py - 1.5)));
  const empty = spots.find(([x, y]) => !f.sheep.some((s) => !s.alive && s.x === x && s.y === y) && f.farmAt[idx(f, x, y)] < 0);
  const [x, y] = empty ?? spots[0] ?? [px, py];
  return { x, y };
}

/** Any sheep a hunter is on or right beside is caught and dragged to that hunter's pen. */
function catches(f: Flock) {
  if (!awake(f)) return;
  for (const s of f.sheep) {
    if (!s.alive || f.t < s.safeUntil) continue;
    const wolf = f.wolves.find((w) => gap(w, s.x, s.y) <= HUNTERS[w.kind].reach);
    if (!wolf) continue;
    dropCarried(f, s);
    s.alive = false;
    s.caughtAt = f.t;
    s.rescuing = -1;
    const at = penSpot(f, wolf);
    Object.assign(s, { x: at.x, y: at.y, px: at.x, py: at.y, movedAt: f.t });
    wolf.caught++;
    // A caught sheep's farms go with it.
    for (const farm of [...f.farms.values()]) if (farm.owner === s.id) removeFarm(f, farm);
    const left = f.sheep.filter((o) => o.alive).length;
    const by = HUNTERS[wolf.kind].name.toLowerCase();
    if (s.player) say(f, `Caught by a ${by}! You're in its pen: wait for a friend to set you free.`, "hunters", pilotOf(s));
    if (wolf.player) say(f, `Caught one! ${left} left.`, "good", pilotOf(wolf));
    say(f, `A ${by} caught a sheep: ${left} left.`, "hunters");
  }
}

// --- The computer's maps ------------------------------------------------------------------------

/** Steps from each kind of hunter (land ones walking where they fit, sharks swimming) to every spot. */
function spotSteps(f: Flock, way: Way): Int16Array {
  const { w, h } = f;
  const dist = new Int16Array(w * h).fill(FAR);
  const queue: number[] = [];
  for (const wolf of f.wolves) {
    if (wayOf(wolf.kind) !== way) continue;
    const k = idx(f, wolf.x, wolf.y);
    const extra = awake(f) ? 0 : Math.min(FAR - 100, Math.ceil((RELEASE - f.t) / HUNTERS[wolf.kind].step));
    if (dist[k] > extra) {
      dist[k] = extra;
      queue.push(k);
    }
  }
  queue.sort((a, b) => dist[a] - dist[b]);
  const ok = FITS[way];
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q];
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of Object.values(DV)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx + 1 >= w || ny + 1 >= h) continue;
      const nk = idx(f, nx, ny);
      if (dist[nk] <= dist[k] + 1 || !ok(f, nx, ny)) continue;
      dist[nk] = dist[k] + 1;
      queue.push(nk);
    }
  }
  return dist;
}

/** How many steps it would take a hunter to reach (or catch from) each tile: walking where land hunters fit, or swimming. */
function mapReach(f: Flock) {
  const { w, h } = f;
  const land = spotSteps(f, "land");
  const sea = f.wolves.some((wolf) => wayOf(wolf.kind) === "sea") ? spotSteps(f, "sea") : null;
  const air = f.wolves.some((wolf) => wayOf(wolf.kind) === "air") ? spotSteps(f, "air") : null;
  f.reach.fill(FAR);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = FAR;
      for (const [ox, oy] of NEAR) {
        const px = x + ox;
        const py = y + oy;
        if (px >= 0 && py >= 0 && px + 1 < w && py + 1 < h) best = Math.min(best, land[idx(f, px, py)]);
      }
      for (const more of [sea, air])
        if (more)
          for (const [ox, oy] of NEAR) {
            const px = x + ox;
            const py = y + oy;
            if (px >= 0 && py >= 0 && px + 1 < w && py + 1 < h) best = Math.min(best, more[idx(f, px, py)]);
          }
      f.reach[idx(f, x, y)] = best;
    }
}

/**
 * What it costs a hunter of a kind to move onto a spot: a step, and for a
 * land hunter, bites for any farms there (a bear, which smashes them, minds
 * them much less). Rocks, water and lava: never on land; anything but water:
 * never for a shark.
 */
function spotCost(f: Flock, x: number, y: number, kind: HunterKind): number {
  if (x < 0 || y < 0 || x + 1 >= f.w || y + 1 >= f.h) return Infinity;
  if (HUNTERS[kind].swims) return seaFits(f, x, y) ? 1 : Infinity;
  const flies = HUNTERS[kind].flies === true;
  let c = 1;
  let first = -1;
  for (let yy = y; yy < y + 2; yy++)
    for (let xx = x; xx < x + 2; xx++) {
      const k = idx(f, xx, yy);
      if (f.rock[k] && !flies) return Infinity;
      if (f.ground[k] === GROUND.slow && !flies) c += 0.35;
      const id = f.farmAt[k];
      if (id >= 0 && id !== first) {
        const farm = f.farms.get(id)!;
        const shock = FARMS[farm.kind].shock ? 1 : 0;
        const bites = Math.ceil(farm.hp / HUNTERS[kind].damage);
        c +=
          HUNTERS[kind].damage >= 3
            ? bites * 0.6 + (FARMS[farm.kind].stun ? 2 : 0) + shock * bites * 8
            : bites * 4 + (FARMS[farm.kind].stun ? 6 : 0) + shock * bites * 10;
        if (first < 0) first = id;
      }
    }
  return c;
}

/**
 * How dear it is for a hunter of a kind to get from each spot to a free
 * sheep it could catch, counted back from the sheep. A bear's map leans
 * toward sheep that have sat in one spot a while (the longer, the more).
 */
function mapChase(f: Flock, kind: HunterKind): Float64Array {
  const { w, h } = f;
  const cost = (x: number, y: number) => spotCost(f, x, y, kind);
  const dist = new Float64Array(w * h).fill(Infinity);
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
  const near = HUNTERS[kind].reach >= 2 ? NEAR2 : NEAR;
  for (const s of f.sheep) {
    if (!s.alive) continue;
    // A bear hunts down the campers: a sheep that has stayed in one place 20 seconds is as good as one 20 steps nearer.
    const lure = HUNTERS[kind].campers ? 20 - Math.min(20, Math.max(0, f.t - Math.max(s.camp.since, RELEASE))) : 0;
    for (const [ox, oy] of near) {
      const x = s.x + ox;
      const y = s.y + oy;
      if (x < 0 || y < 0 || x + 1 >= w || y + 1 >= h) continue;
      const c = cost(x, y);
      if (c === Infinity) continue;
      const k = idx(f, x, y);
      const d = c - 1 + lure;
      if (d < dist[k]) {
        dist[k] = d;
        push(d, k);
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
  return dist;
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
 * for hunters). The rings' corners stay open; they're cut off anyway.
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

/** Steps from a sheep to every tile it can walk to (keeping clear of hunters if asked). */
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
    // Before the hunters wake: clover on the outside (it pays), hay on the inside.
    return spot.ring === 3 && clovers < 5 && s.gold >= FARMS.small.cost + 2 ? "small" : "medium";
  }
  if (s.gold >= FARMS.stone.cost + 6 && spot.ring === 2) return "stone";
  if (s.gold >= FARMS.thorn.cost + 2 && spot.ring === 3) return "thorn";
  if (s.gold >= FARMS.hard.cost) return "hard";
  return "medium";
}

/** Somewhere a hunter can't get to before the sheep does, as safe as can be (the first step there, or null). */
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

/** A hunter is awake and within so many tiles of this sheep's home. */
const wolfWithin = (f: Flock, s: Sheep, r: number) => awake(f) && f.wolves.some((wolf) => Math.max(Math.abs(wolf.x + 0.5 - s.home.x), Math.abs(wolf.y + 0.5 - s.home.y)) <= r);
const besieged = (f: Flock, s: Sheep) => wolfWithin(f, s, 7);

/** A penned sheep this one could reach well before any hunter (and no one else is already going for). */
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

/**
 * With gold to spare and the walls up: first a workshop in the middle of
 * home (built from the doorway; with a farm there no hunter fits inside),
 * then, while it stands, walk to the inside of its weakest inner-ring farm
 * that can be upgraded and upgrade it. Returns whether it did something.
 */
function upgradeWalls(f: Flock, s: Sheep, dist: Int16Array, prev: Int32Array): boolean {
  if (!awake(f)) return false;
  const { x: hx, y: hy, door } = s.home;
  if (!hasWorkshop(f, s)) {
    if (s.gold < FARMS.workshop.cost + 2 || !open(f, hx, hy)) return false;
    const [dx, dy] = DV[door];
    const at = { x: hx + dx, y: hy + dy };
    const back = DIRS.find((d) => DV[d][0] === -dx && DV[d][1] === -dy)!;
    if (s.x === at.x && s.y === at.y) return f.t >= s.buildReady && build(f, s, back, "workshop");
    if (!inside(f, at.x, at.y) || dist[idx(f, at.x, at.y)] >= FAR) return false;
    const step = firstStep(f, s, prev, at.x, at.y);
    return step ? sheepStep(f, s, step) : false;
  }
  let pick: { x: number; y: number; dir: Dir; score: number } | null = null;
  for (const spot of wallOf(s)) {
    if (spot.ring !== 2) continue;
    const farm = inside(f, spot.x, spot.y) ? f.farms.get(f.farmAt[idx(f, spot.x, spot.y)]) : undefined;
    const up = farm ? FARMS[farm.kind].upgrade : undefined;
    if (!farm || farm.owner !== s.id || !up || s.gold < up.cost + 4) continue;
    for (const at of spot.from) {
      if (!inside(f, at.x, at.y)) continue;
      const d = dist[idx(f, at.x, at.y)];
      if (Math.max(Math.abs(at.x - hx), Math.abs(at.y - hy)) > 1 || d >= FAR) continue;
      const score = farm.hp * 10 + d;
      if (!pick || score < pick.score) pick = { x: at.x, y: at.y, dir: at.dir, score };
    }
  }
  if (!pick) return false;
  if (s.x === pick.x && s.y === pick.y) return f.t >= s.buildReady && upgradeFarm(f, s, pick.dir);
  const step = firstStep(f, s, prev, pick.x, pick.y);
  return step ? sheepStep(f, s, step) : false;
}

function thinkSheep(f: Flock, s: Sheep, random: () => number) {
  if (!s.alive || f.t < s.ready) return;
  const here = f.reach[idx(f, s.x, s.y)];
  // Danger: a hunter could be here in a few steps. Block its way if it's right there, else run somewhere safer.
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
  // A hunter's about and the sheep's in: shut the door (it can't be got through then without two bites a ring).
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
  // The hunters have gone well away: open the door again (so it can get out to mend, or to help a friend).
  if (atHome && !wolfWithin(f, s, 13)) {
    const [dx, dy] = DV[door];
    const fx = hx + dx;
    const fy = hy + dy;
    const plug = inside(f, fx + dx, fy + dy) ? f.farms.get(f.farmAt[idx(f, fx + dx, fy + dy)]) : undefined;
    if (plug && plug.owner === s.id && (plug.kind === "medium" || plug.kind === "hard")) {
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
      // Out past the walls only while the hunters are well away.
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
  // Home and walled in: gold to spare goes on upgrading the walls; otherwise stay in the middle.
  if (upgradeWalls(f, s, dist, prev)) return;
  const d = firstStep(f, s, prev, hx, hy);
  if (d) sheepStep(f, s, d);
  else s.ready = f.t + 0.25;
}

// --- The computer's hunters ---------------------------------------------------------------------

function thinkWolf(f: Flock, wolf: Wolf, random: () => number) {
  if (!awake(f) || f.t < wolf.ready || f.t < wolf.stunUntil) return;
  const chase = f.chase[wolf.kind];
  if (!chase) return;
  const here = chase[idx(f, wolf.x, wolf.y)];
  // The way that costs least from here to a sheep (stepping, and biting through farms).
  let best: Dir | null = null;
  let bestD = Infinity;
  for (const d of DIRS) {
    const [dx, dy] = DV[d];
    const nx = wolf.x + dx;
    const ny = wolf.y + dy;
    const c = spotCost(f, nx, ny, wolf.kind);
    if (c === Infinity) continue;
    // Shy of standing right on another hunter, so the pack comes at a sheep from more than one side.
    const crowd = f.wolves.some((o) => o !== wolf && Math.abs(o.x - nx) < 2 && Math.abs(o.y - ny) < 2) ? 2 : 0;
    const v = c + crowd + chase[idx(f, nx, ny)];
    if (v < bestD - 1e-6 || (Math.abs(v - bestD) < 1e-6 && random() < 0.5)) {
      best = d;
      bestD = v;
    }
  }
  if (best && bestD < Infinity) wolfStep(f, wolf, best);
  else if (HUNTERS[wolf.kind].swims) {
    // A shark with no sheep in reach of its water cruises about.
    const ways = DIRS.filter((d) => seaFits(f, wolf.x + DV[d][0], wolf.y + DV[d][1]));
    if (ways.length) wolfStep(f, wolf, ways[Math.floor(random() * ways.length)]);
    else wolf.ready = f.t + 0.3;
  } else wolf.ready = f.t + 0.2;
  // Sprint now and then when a sheep's close and out in the open.
  if (HUNTERS[wolf.kind].sprints && f.t >= wolf.sprintReady && here < 8) {
    wolf.sprintUntil = f.t + SPRINT_TIME;
    wolf.sprintReady = f.t + SPRINT_WAIT;
  }
}

// --- Time passing -------------------------------------------------------------------------------

/** A person's sheep presses a build key: build there, upgrade the farm there, or (tapped twice at one of its own farms) clear it. */
function sheepAct(f: Flock, s: Sheep, input: FlockInput) {
  const dir = input.act!;
  const who = pilotOf(s);
  const choice = input.farm;
  if (isUpgrade(choice)) {
    input.act = null;
    const farm = farmBeside(f, s, dir);
    const why = whyNotUpgrade(f, s, dir);
    if (why) say(f, why, "bad", who);
    else if (farm && upgradeFarm(f, s, dir)) say(f, `${FARMS[farm.kind].emoji} Now a ${FARMS[farm.kind].name.toLowerCase()}.`, "good", who);
    return;
  }
  const farm = farmBeside(f, s, dir);
  if (farm) {
    input.act = null;
    const mine = farm.owner === s.id;
    const tap = f.taps[who];
    if (tap && tap.farm === farm.id && tap.dir === dir && f.t - tap.t <= TAP_GAP) {
      delete f.taps[who];
      const back = Math.floor(farm.spent / 2);
      clearFarm(f, s, dir, true);
      const name = FARMS[farm.kind].name.toLowerCase();
      say(f, mine ? `Cleared your ${name}${back ? ` (+${back} gold)` : ""}.` : `Cleared another sheep's ${name}${back ? ` (${back} gold back to them)` : ""}.`, "good", who);
    } else {
      f.taps[who] = { dir, farm: farm.id, t: f.t };
      const last = f.events.at(-1);
      if (!(last?.text.startsWith("Tap again") && f.t - last.t < 1)) say(f, mine ? "Tap again to clear your farm." : "Tap again to clear this sheep's farm.", "good", who);
    }
    return;
  }
  if (f.t < s.buildReady) return; // Waits (and builds when it can).
  const why = whyNotBuild(f, s, dir, choice);
  if (why) say(f, why, "bad", who);
  else build(f, s, dir, choice);
  input.act = null;
}

/** Move the game on by dt seconds, with what the player (or, online, each person) is pressing. */
export function stepFlock(f: Flock, dt: number, input: FlockInput | Record<string, FlockInput>, random: () => number): Flock {
  if (f.over) return f;
  const inputs: Record<string, FlockInput> = "move" in input && "farm" in input ? { me: input as FlockInput } : (input as Record<string, FlockInput>);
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
      const earns = FARMS[farm.kind].earns ?? 0;
      const s = earns ? f.sheep[farm.owner] : null;
      if (s?.alive) {
        s.gold += earns * d;
        s.earned += earns * d;
      }
    }
    // The people playing.
    for (const s of f.sheep) {
      if (!s.player) continue;
      const inp = inputs[pilotOf(s)];
      if (!inp) continue;
      if (!s.alive) inp.act = null;
      else if (inp.act) sheepAct(f, s, inp);
      if (inp.move) sheepStep(f, s, inp.move);
    }
    for (const wolf of f.wolves) {
      if (!wolf.player) continue;
      const inp = inputs[pilotOf(wolf)];
      if (!inp) continue;
      if (inp.sprint && HUNTERS[wolf.kind].sprints && f.t >= wolf.sprintReady && awake(f)) {
        wolf.sprintUntil = f.t + SPRINT_TIME;
        wolf.sprintReady = f.t + SPRINT_WAIT;
      }
      inp.sprint = false;
      if (inp.act) {
        bite(f, wolf, inp.act);
        inp.act = null;
      }
      if (inp.move) wolfStep(f, wolf, inp.move);
    }
    // The computer's turn (its maps redone four times a second).
    if (f.t >= f.thinkAt) {
      mapReach(f);
      f.chase = {};
      for (const kind of new Set(f.wolves.filter((w) => !w.player).map((w) => w.kind))) f.chase[kind] = mapChase(f, kind);
      f.thinkAt = f.t + 0.25;
    }
    for (const s of f.sheep) if (!s.player) thinkSheep(f, s, random);
    for (const wolf of f.wolves) if (!wolf.player) thinkWolf(f, wolf, random);
    // A sheep that stood still can be caught too (a hunter came up beside it).
    catches(f);
    if (f.quest) questStep(f);
    if (f.over) break;
    // The end.
    const free = f.sheep.filter((s) => s.alive).length;
    if (free === 0) finish(f, "hunters", "Every sheep penned: the hunters win.");
    else if (f.t >= f.length) {
      if (f.quest) finish(f, "hunters", "Time's up: the quest isn't done.");
      else finish(f, "sheep", `Time's up: ${free} sheep still free. The flock wins.`);
    }
  }
  return f;
}

function finish(f: Flock, winner: "sheep" | "hunters", text: string) {
  f.over = true;
  f.winner = winner;
  f.won = (winner === "sheep") === (f.side === "sheep");
  say(f, text, winner);
}

// --- Quests: the rules -----------------------------------------------------------------------

/** The sheep doing the quest: yours (on your own, the first). */
const questSheep = (f: Flock): Sheep | undefined => f.sheep.find((s) => s.player) ?? f.sheep[0];

function carriesHeavy(f: Flock, s: Sheep): boolean {
  const q = f.quest;
  if (!q || q.carrying < 0 || questSheep(f) !== s) return false;
  const item = q.spots[q.carrying].item;
  return Boolean(item && QUEST_ITEMS[item].heavy);
}

/** Caught: what it carried falls where it was caught (to be picked up again). */
function dropCarried(f: Flock, s: Sheep) {
  const q = f.quest;
  if (!q || q.carrying < 0 || questSheep(f) !== s) return;
  const sp = q.spots[q.carrying];
  sp.held = false;
  sp.x = s.x;
  sp.y = s.y;
  q.carrying = -1;
  say(f, `You dropped ${QUEST_ITEMS[sp.item ?? "bell"].name}: go back for it once you're free.`, "hunters");
}

/** The stage open now (the earliest with anything left to do). */
export function questStage(q: QuestState): number {
  let stage = Infinity;
  for (const sp of q.spots) if (!sp.done) stage = Math.min(stage, sp.stage);
  return stage;
}

/** Is this spot one to go to now? (A drop only once you carry something for it; an item only with your hands free.) */
export function questLive(q: QuestState, i: number): boolean {
  const sp = q.spots[i];
  if (sp.done || sp.held || sp.stage !== questStage(q)) return false;
  if (sp.kind === "drop") return q.carrying >= 0 && (sp.n < 0 || q.spots[q.carrying].n === sp.n);
  if (sp.kind === "item") return q.carrying < 0;
  return true;
}

/** How much of the quest is done: [done, all] (a flag is one, each thing delivered one). */
export function questProgress(q: QuestState): [number, number] {
  const parts = q.spots.filter((sp) => sp.kind !== "drop");
  return [parts.filter((sp) => sp.done).length, parts.length];
}

/** What to do next, in a few words. */
export function questNext(q: QuestState): string {
  if (q.carrying >= 0) {
    const sp = q.spots[q.carrying];
    const def = QUEST_ITEMS[sp.item ?? "bell"];
    return `Carry ${def.emoji} to ${def.drop}${sp.n >= 0 && q.spots.some((d) => d.kind === "drop" && d.n === sp.n) ? ` ${sp.n + 1}` : ""}`;
  }
  const live = q.spots.filter((_, i) => questLive(q, i));
  if (!live.length) return "";
  const first = live[0];
  if (first.kind === "flag") return q.ordered && live.length === 1 && first.n >= 0 ? `Run to flag ${first.n + 1}` : `Reach the flags (${live.length} left)`;
  const def = QUEST_ITEMS[first.item ?? "bell"];
  return `Pick up ${def.emoji} ${def.name}`;
}

/** Each moment of a quest: your sheep reaches flags, picks things up and delivers them; all done, the quest's won. */
function questStep(f: Flock) {
  const q = f.quest!;
  const s = questSheep(f);
  if (!s) return;
  if (q.carrying >= 0) {
    const held = q.spots[q.carrying];
    held.x = s.x;
    held.y = s.y;
  }
  if (!s.alive) {
    if (s.caughtAt !== null && f.t - s.caughtAt >= QUEST_ESCAPE) {
      s.alive = true;
      s.camp = { x: s.x, y: s.y, since: f.t };
      s.safeUntil = f.t + FREED_SAFE + 1;
      s.ready = f.t + 0.2;
      say(f, "You slipped out of the pen! Run for it.", "good", pilotOf(s));
    }
    return;
  }
  for (let i = 0; i < q.spots.length; i++) {
    if (!questLive(q, i)) continue;
    const sp = q.spots[i];
    if (Math.abs(sp.x - s.x) > 1 || Math.abs(sp.y - s.y) > 1) continue;
    if (sp.kind === "flag") {
      sp.done = true;
      const [done, all] = questProgress(q);
      say(f, `🚩 ${q.ordered && sp.n >= 0 ? `Flag ${sp.n + 1}` : "A flag"} reached (${done} of ${all}).`, "sheep");
    } else if (sp.kind === "item") {
      sp.held = true;
      q.carrying = i;
      const def = QUEST_ITEMS[sp.item ?? "bell"];
      say(f, `${def.emoji} Got ${def.name}: take it to ${def.dropName}${def.heavy ? " (it's heavy: you walk slower)" : ""}.`, "sheep");
    } else {
      const carried = q.spots[q.carrying];
      carried.held = false;
      carried.done = true;
      carried.x = sp.x;
      carried.y = sp.y;
      q.carrying = -1;
      sp.got = (sp.got ?? 0) + 1;
      if (sp.got >= (sp.need ?? 1)) sp.done = true;
      const [done, all] = questProgress(q);
      say(f, `${QUEST_ITEMS[carried.item ?? "bell"].emoji} Delivered (${done} of ${all}).`, "sheep");
    }
    break;
  }
  if (q.spots.every((sp) => sp.done)) finish(f, "sheep", `${FLOCK_QUESTS[q.index].emoji} Quest done with ${clockOf(timeLeft(f))} to spare!`);
}

const clockOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** A quest's score: for what's done, more for finishing (and for time to spare), times the odds. */
function questScore(f: Flock): number {
  const q = f.quest!;
  const [done, all] = questProgress(q);
  const odds = flockOdds("sheep", f.sheep.length, hunterStrength(f));
  const won = f.over && f.won === true;
  return Math.round((2 + (8 * done) / Math.max(1, all) + (won ? 4 + timeLeft(f) / 15 : 0)) * odds);
}

/**
 * Lay out a quest's spots: on ground your sheep can walk to from the start,
 * away from the dens, spread out and well away (further the more there are
 * to find), each stage after the last.
 */
function setupQuest(f: Flock, index: number, sx: number, sy: number, random: () => number): QuestState {
  const def = FLOCK_QUESTS[index];
  const { w, h } = f;
  // Steps from the start to everywhere a sheep can walk.
  const dist = new Int32Array(w * h).fill(-1);
  const queue = [idx(f, sx, sy)];
  dist[queue[0]] = 0;
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi];
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of Object.values(DV)) {
      const nx = x + dx;
      const ny = y + dy;
      if (!open(f, nx, ny)) continue;
      const n = idx(f, nx, ny);
      if (dist[n] >= 0) continue;
      dist[n] = dist[k] + 1;
      queue.push(n);
    }
  }
  const dens = f.wolves.map((wf) => wf.pen);
  const ok = (k: number) => {
    const x = k % w;
    const y = (k - x) / w;
    if (x < 3 || y < 3 || x >= w - 3 || y >= h - 3 || dist[k] < 0) return false;
    const g = f.ground[k];
    if (g === GROUND.bridge || g === GROUND.dirt) return false;
    if (dens.some((p) => x >= p.x - 3 && x <= p.x + 6 && y >= p.y - 3 && y <= p.y + 6)) return false;
    // Room round it (not squeezed against rocks or water).
    let room = 0;
    for (const [dx, dy] of Object.values(DV)) if (open(f, x + dx, y + dy)) room++;
    return room >= 3;
  };
  const cands = queue.filter(ok);
  const most = Math.max(1, ...cands.map((k) => dist[k]));
  const placed: { x: number; y: number }[] = [{ x: sx, y: sy }];
  /** A spot at least `far` of the furthest walk from the start, and `gap` tiles from the others (asking less if there's none). */
  const pick = (far: number, gap: number, from?: { x: number; y: number }, fromGap = 0): { x: number; y: number } => {
    for (let relax = 0; relax < 8; relax++) {
      const f2 = far * 0.85 ** relax;
      const g2 = gap * 0.85 ** relax;
      const fg = fromGap * 0.85 ** relax;
      const fits = cands.filter((k) => {
        if (dist[k] < f2 * most) return false;
        const x = k % w;
        const y = (k - x) / w;
        if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < g2)) return false;
        return !from || Math.hypot(from.x - x, from.y - y) >= fg;
      });
      if (fits.length) {
        const k = fits[Math.floor(random() * fits.length)];
        const at = { x: k % w, y: Math.floor(k / w) };
        placed.push(at);
        return at;
      }
    }
    const k = cands[Math.floor(random() * cands.length)] ?? idx(f, sx, sy);
    const at = { x: k % w, y: Math.floor(k / w) };
    placed.push(at);
    return at;
  };
  const span = Math.hypot(w, h);
  const spots: QuestSpot[] = [];
  let stage = 0;
  let ordered = false;
  for (const goal of def.goals) {
    if (goal.kind === "flags") {
      ordered ||= goal.ordered === true;
      let last = { x: sx, y: sy };
      for (let i = 0; i < goal.n; i++) {
        const at = pick(goal.n === 1 ? 0.7 : 0.4, span * (goal.n > 3 ? 0.16 : 0.22), goal.ordered ? last : undefined, goal.ordered ? span * 0.2 : 0);
        spots.push({ ...at, kind: "flag", stage: goal.ordered ? stage + i : stage, n: goal.ordered ? i : -1, done: false });
        last = at;
      }
      stage += goal.ordered ? goal.n : 1;
    } else {
      const items: { x: number; y: number }[] = [];
      for (let i = 0; i < goal.n; i++) {
        const at = pick(0.5, span * 0.18);
        items.push(at);
        spots.push({ ...at, kind: "item", stage, n: goal.to === "own" ? i : -1, item: goal.item, done: false });
      }
      if (goal.to === "start") spots.push({ x: sx, y: sy, kind: "drop", stage, n: -1, item: goal.item, done: false, need: goal.n, got: 0 });
      else if (goal.to === "one") {
        // Well away from the things to carry.
        const at = pick(0.45, span * 0.25);
        spots.push({ ...at, kind: "drop", stage, n: -1, item: goal.item, done: false, need: goal.n, got: 0 });
      } else
        items.forEach((it, i) => {
          const at = pick(0.3, span * 0.12, it, span * 0.3);
          spots.push({ ...at, kind: "drop", stage, n: i, item: goal.item, done: false, need: 1, got: 0 });
        });
      stage++;
    }
  }
  return { index, spots, ordered, carrying: -1 };
}

/** How strong a round's hunters are, counted in wolves (a bear is more, a shark a little less). */
export function hunterStrength(f: Pick<Flock, "wolves">): number {
  return f.wolves.reduce((n, w) => n + HUNTERS[w.kind].strength, 0);
}

/**
 * How hard the round is for the player's side: 1 for 10 sheep against 4
 * wolves, more with the odds against you, less with them for you. `wolves`
 * is the hunters' strength in wolves.
 */
export function flockOdds(side: "sheep" | "wolf", sheep: number, wolves: number): number {
  const ratio = side === "sheep" ? wolves / sheep / 0.4 : sheep / wolves / 2.5;
  return Math.max(0.3, Math.min(2, ratio));
}

/** A person's animal (yours on your own: the one played by "me"). */
export function pilotsAnimal(f: Flock, pilot = "me"): { sheep: Sheep } | { hunter: Wolf } | null {
  const sheep = f.sheep.find((s) => s.player && pilotOf(s) === pilot);
  if (sheep) return { sheep };
  const hunter = f.wolves.find((w) => w.player && pilotOf(w) === pilot);
  return hunter ? { hunter } : null;
}

/** A player's score: about 10 for a decent round (times the odds). */
export function flockScore(f: Flock, pilot = "me"): number {
  if (f.quest) return questScore(f);
  const free = f.sheep.filter((s) => s.alive).length;
  const mine = pilotsAnimal(f, pilot);
  const side = mine ? ("sheep" in mine ? "sheep" : "wolf") : f.side;
  const odds = flockOdds(side, f.sheep.length, hunterStrength(f));
  if (side === "sheep") {
    const me = mine && "sheep" in mine ? mine.sheep : f.sheep[0];
    return Math.round((me.freeTime / 15 + (me.alive && f.over ? 4 : 0) + (free / f.sheep.length) * 4 + me.earned / 40 + me.rescues * 1.5) * odds);
  }
  const me = mine && "hunter" in mine ? mine.hunter : f.wolves[0];
  const all = free === 0;
  return Math.round((me.caught * 2.5 + (f.sheep.length - free) * 0.4 + me.broken * 0.2 + (all ? 3 + Math.max(0, f.length - f.t) / 30 : 0)) * odds);
}

/** Seconds left. */
export const timeLeft = (f: Flock) => Math.max(0, f.length - f.t);

// --- Online: snapshots --------------------------------------------------------------------------

/** What the host sends the others a few times a second: where everyone is, the farms (when they've changed), and the news. */
export interface FlockSnapshot {
  t: number;
  over: boolean;
  winner: "sheep" | "hunters" | null;
  sheep: number[][];
  hunters: number[][];
  farms?: number[][];
  /** Nuggets picked up so far (sent with the farms). */
  picked?: number[];
  farmsVersion: number;
  events: FlockEvent[];
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function snapshotOf(f: Flock, withFarms: boolean): FlockSnapshot {
  const snap: FlockSnapshot = {
    t: r2(f.t),
    over: f.over,
    winner: f.winner,
    sheep: f.sheep.map((s) => [s.x, s.y, s.px, s.py, r2(s.movedAt), s.alive ? 1 : 0, r2(s.safeUntil), r2(s.gold), r2(s.earned), s.built, r2(s.freeTime), s.rescues, s.caughtAt === null ? -1 : r2(s.caughtAt), r2(s.buildReady)]),
    hunters: f.wolves.map((w) => [w.x, w.y, w.px, w.py, r2(w.movedAt), r2(w.stunUntil), r2(w.sprintUntil), r2(w.sprintReady), r2(w.nextBite), w.caught, w.broken]),
    farmsVersion: f.farmsVersion,
    events: f.events,
  };
  if (withFarms) snap.picked = [...f.picked];
  if (withFarms)
    snap.farms = [...f.farms.values()].map((m) => [m.id, FARM_IDS.indexOf(m.kind), m.x, m.y, m.size, m.hp, m.maxHp, m.owner, m.spent]);
  return snap;
}

/** On a guest's screen: bring the game up to the host's snapshot (the rules aren't run there). */
export function applySnapshot(f: Flock, snap: FlockSnapshot) {
  f.t = snap.t;
  f.over = snap.over;
  f.winner = snap.winner;
  f.won = snap.winner === null ? null : (snap.winner === "sheep") === (f.side === "sheep");
  f.events = snap.events;
  snap.sheep.forEach((v, i) => {
    const s = f.sheep[i];
    if (!s) return;
    [s.x, s.y, s.px, s.py, s.movedAt] = v;
    s.alive = v[5] === 1;
    [s.safeUntil, s.gold, s.earned, s.built, s.freeTime, s.rescues] = v.slice(6, 12);
    s.caughtAt = v[12] < 0 ? null : v[12];
    s.buildReady = v[13];
  });
  snap.hunters.forEach((v, i) => {
    const w = f.wolves[i];
    if (!w) return;
    [w.x, w.y, w.px, w.py, w.movedAt, w.stunUntil, w.sprintUntil, w.sprintReady, w.nextBite, w.caught, w.broken] = v;
  });
  for (const k of snap.picked ?? [])
    if (f.ground[k] === GROUND.gold) {
      f.ground[k] = GROUND.grass;
      if (!f.picked.includes(k)) f.picked.push(k);
    }
  if (snap.farms) {
    f.farms.clear();
    f.farmAt.fill(-1);
    for (const [id, kind, x, y, size, hp, maxHp, owner, spent] of snap.farms) {
      const farm: Farm = { id, kind: FARM_IDS[kind] ?? "medium", x, y, size: size === 2 ? 2 : 1, hp, maxHp, owner, spent: spent ?? 0 };
      f.farms.set(id, farm);
      for (let yy = y; yy < y + farm.size; yy++) for (let xx = x; xx < x + farm.size; xx++) if (inside(f, xx, yy)) f.farmAt[idx(f, xx, yy)] = id;
    }
    f.farmsVersion = snap.farmsVersion;
  }
}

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
/** The wild animals' side: they leave everyone alone till someone picks a fight. */
export const NEUTRAL = 2 as const;
/** Whose a unit is: a team's, or the wild's. */
export type Side = Team | typeof NEUTRAL;

/** Any hero can play for either side. */
export type HeroKind = "sheep" | "wolf" | "bear" | "dragon" | "cheetah" | "orangutan";
export const HERO_KINDS: HeroKind[] = ["sheep", "wolf", "bear", "dragon", "cheetah", "orangutan"];
export type HunterKind = Exclude<HeroKind, "sheep">;
export const HUNTER_HEROES: HunterKind[] = ["wolf", "bear", "dragon", "cheetah", "orangutan"];
export const isHunterKind = (k: string): k is HunterKind => k === "wolf" || k === "bear" || k === "dragon" || k === "cheetah" || k === "orangutan";
/** The most heroes on a side. */
export const SIDE_MAX = 7;

export type MinionKind = "ram" | "slinger" | "bull" | "dog" | "llama" | "cub" | "crow" | "boar" | "bat" | "adder" | "knight" | "archer" | "golem";
/** The wild animals in their camps, and the great beast that turns up now and then. */
export type WildKind = "fox" | "badger" | "stag" | "silverback" | "rhino" | "croc" | "mammoth";
/** A sheep's copy (from a mirror flock): it runs off and goes at a touch. */
export type DecoyKind = "decoy";
/**
 * An orangutan's: the trees it plants (they stand still and call out
 * creatures), the monkeys they call (fighters and banana throwers) and what
 * its money oasis powers them up into (golden monkeys, apes, fire monkeys).
 */
export type GroveKind = "tree" | "monkey" | "bananamonkey" | "ape" | "goldmonkey" | "firemonkey";
/** An orangutan's troop: monkeys, banana monkeys and what they've been powered up into. */
export const TROOP_KINDS: GroveKind[] = ["monkey", "bananamonkey", "ape", "goldmonkey", "firemonkey"];
export type UnitKind = HeroKind | MinionKind | WildKind | DecoyKind | GroveKind;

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
  | "rock"
  | "spit"
  | "trophy"
  | "shock"
  | "magic"
  | "ice"
  | "miss"
  | "puff"
  | "blink"
  | "fruit"
  | "vine"
  | "leaf";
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
  "spit",
  "trophy",
  "shock",
  "magic",
  "ice",
  "miss",
  "puff",
  "blink",
  "fruit",
  "vine",
  "leaf",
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
  /** Trophies for the other side's heroes nearby when it falls (fighters and wild animals). */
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
  sheep: { name: "Sheep", emoji: "🐑", hp: 450, dmg: 26, range: 3.5, cd: 1, step: 0.15, size: 1, bounty: 0, armor: 0, vsBuild: 1, shot: "pebble", blurb: "Quick, one tile across (it fits gaps hunters can't), flicks a pebble at anything within 3½ tiles, and builds: free hay fences, money farms and towers. Gets its strength from what it holds." },
  wolf: { name: "Wolf", emoji: "🐺", hp: 700, dmg: 38, range: 0.5, cd: 0.85, step: 0.16, size: 2, bounty: 0, armor: 0.05, vsBuild: 1, shot: "bite", blurb: "Quick and fierce. Skills: pounce, bouncing bites, howls, a whirl that flattens fences, and calling the pack." },
  bear: { name: "Bear", emoji: "🐻", hp: 980, dmg: 48, range: 0.5, cd: 1.1, step: 0.22, size: 2, bounty: 0, armor: 0.15, vsBuild: 2, shot: "claw", blurb: "Slow, tough and hard on buildings. Skills: maul, charge, roar, earthquakes, thrown boulders and rampage." },
  dragon: { name: "Dragon", emoji: "🐉", hp: 760, dmg: 34, range: 2, cd: 1, step: 0.18, size: 2, bounty: 0, armor: 0.05, vsBuild: 1.5, shot: "fire", flies: true, splash: 1, blurb: "Flies over rocks, water, lava and open sky; its fire reaches two tiles and splashes. Skills: fire breath, soaring, chain flames, meteors and firestorms." },
  cheetah: { name: "Cheetah", emoji: "🐆", hp: 610, dmg: 50, range: 0.5, cd: 0.75, step: 0.125, size: 2, bounty: 0, armor: 0.03, vsBuild: 1.3, shot: "claw", blurb: "The fastest hero, with the hardest bite, but less health than any other hunter. Skills: sprints, lunges, a flurry of claws, killing bites and a blitz through everything in its way." },
  orangutan: { name: "Orangutan", emoji: "🦧", hp: 1050, dmg: 18, range: 3, cd: 1.1, step: 0.17, size: 2, bounty: 0, armor: 0.15, vsBuild: 0.6, shot: "fruit", blurb: "Swings over fences, farms, walls, rocks, trees and cliffs (not water, lava or open sky), and Swings (Space) further. Tough against heroes (it takes 45% less from them). It hardly fights itself (it throws fruit): its trees call out a troop of monkeys that it steers with I J K L, it drops vine posts whose vines hurt and slow the other side, and a money oasis powers its monkeys up." },
  tree: { name: "Calling tree", emoji: "🌳", hp: 400, dmg: 0, range: 0, cd: 99, step: 99, size: 2, bounty: 3, armor: 0.2, vsBuild: 0, shot: "leaf", blurb: "Planted by an orangutan: it stands where it was planted and calls out monkeys (or apes) for its side every few seconds till it wilts." },
  monkey: { name: "Monkey", emoji: "🐒", hp: 200, dmg: 14, range: 0.5, cd: 0.7, step: 0.17, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "bite", blurb: "Called out by an orangutan's tree: it runs to its orangutan's troop and fights whatever it meets." },
  bananamonkey: { name: "Banana monkey", emoji: "🍌", hp: 170, dmg: 16, range: 4, cd: 1.2, step: 0.18, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "fruit", blurb: "Called out by an orangutan's tree: throws bananas four tiles." },
  ape: { name: "Ape", emoji: "🦍", hp: 900, dmg: 42, range: 0.5, cd: 1.2, step: 0.26, size: 2, bounty: 6, armor: 0.2, vsBuild: 2, shot: "claw", blurb: "Called out by an orangutan's ancient tree, or a monkey powered up at its money oasis: big, tough and hard on buildings." },
  goldmonkey: { name: "Golden monkey", emoji: "✨", hp: 480, dmg: 36, range: 0.5, cd: 0.55, step: 0.13, size: 1, bounty: 4, armor: 0.1, vsBuild: 1, shot: "claw", blurb: "A monkey powered up at a money oasis: very quick, and it hits hard." },
  firemonkey: { name: "Fire monkey", emoji: "🔥", hp: 360, dmg: 34, range: 4.5, cd: 1.4, step: 0.18, size: 1, bounty: 4, armor: 0.05, vsBuild: 1.5, shot: "fire", splash: 1.2, blurb: "A banana monkey powered up at a money oasis: flaming fruit that splashes everything round what it hits." },
  dog: { name: "Sheepdog", emoji: "🐕", hp: 240, dmg: 13, range: 0.5, cd: 0.7, step: 0.17, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "bite", blurb: "Team Sun's sheepdogs: quick, and first into a fight." },
  llama: { name: "Llama", emoji: "🦙", hp: 420, dmg: 22, range: 3, cd: 1.8, step: 0.26, size: 1, bounty: 3, armor: 0.05, vsBuild: 1, shot: "spit", splash: 1, blurb: "Spits three tiles; the spit splashes everything round what it hits." },
  bat: { name: "Bat", emoji: "🦇", hp: 200, dmg: 12, range: 0.5, cd: 0.7, step: 0.17, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "bite", flies: true, blurb: "Team Moon's bats: quick, and they fly." },
  adder: { name: "Adder", emoji: "🐍", hp: 400, dmg: 22, range: 3, cd: 1.8, step: 0.26, size: 1, bounty: 3, armor: 0.05, vsBuild: 1, shot: "spit", splash: 1, blurb: "Spits venom three tiles; it splashes everything round what it hits." },
  fox: { name: "Fox", emoji: "🦊", hp: 380, dmg: 16, range: 0.5, cd: 0.9, step: 0.2, size: 1, bounty: 4, armor: 0, vsBuild: 1, shot: "bite", blurb: "Wild: three to a den. Leave them be and they leave you be." },
  badger: { name: "Badger", emoji: "🦡", hp: 720, dmg: 26, range: 0.5, cd: 1.1, step: 0.26, size: 1, bounty: 6, armor: 0.2, vsBuild: 1, shot: "claw", blurb: "Wild: two to a sett, tough-skinned." },
  stag: { name: "Stag", emoji: "🦌", hp: 950, dmg: 36, range: 0.5, cd: 1.3, step: 0.22, size: 1, bounty: 9, armor: 0.05, vsBuild: 1, shot: "horn", blurb: "Wild: two to a glade, and they hit hard." },
  silverback: { name: "Silverback", emoji: "🦍", hp: 4200, dmg: 70, range: 0.5, cd: 1.3, step: 0.24, size: 2, bounty: 25, armor: 0.15, vsBuild: 1, shot: "claw", splash: 1.2, blurb: "A great beast of the wild: a silverback gorilla whose blows hit everything round it. 25 trophies for each hero near when it falls; back 2½ minutes later." },
  rhino: { name: "Ironhide", emoji: "🦏", hp: 5200, dmg: 85, range: 0.5, cd: 1.6, step: 0.26, size: 2, bounty: 30, armor: 0.35, vsBuild: 1, shot: "horn", blurb: "A great beast of the wild: a rhino with a hide like iron. 30 trophies for each hero near when it falls; back 2½ minutes later." },
  croc: { name: "Old Snapper", emoji: "🐊", hp: 3800, dmg: 95, range: 0.5, cd: 1.5, step: 0.28, size: 2, bounty: 25, armor: 0.25, vsBuild: 1, shot: "bite", blurb: "A great beast of the wild: a crocodile with a terrible bite. 25 trophies for each hero near when it falls; back 2½ minutes later." },
  mammoth: { name: "Old Tusk", emoji: "🦣", hp: 9000, dmg: 90, range: 0.5, cd: 1.8, step: 0.3, size: 2, bounty: 60, armor: 0.25, vsBuild: 1, shot: "tusk", splash: 2, blurb: "A great woolly mammoth that wakes in the middle of the map now and then. Its stamps hit everything round it. Worth 60 trophies to each hero near when it falls (20 to the rest of the side), and gold." },
  knight: { name: "Knight", emoji: "🛡️", hp: 900, dmg: 40, range: 0.5, cd: 1.1, step: 0.3, size: 1, bounty: 5, armor: 0.3, vsBuild: 1.5, shot: "claw", blurb: "Recruited at a knights' keep you hold: armoured, and hard to stop." },
  archer: { name: "Archer", emoji: "🏹", hp: 330, dmg: 28, range: 6, cd: 1.4, step: 0.26, size: 1, bounty: 4, armor: 0, vsBuild: 1, shot: "arrow", blurb: "Recruited at an archery range you hold: arrows six tiles off." },
  decoy: { name: "Copy", emoji: "🐑", hp: 1, dmg: 0, range: 0, cd: 9, step: 0.15, size: 1, bounty: 0, armor: 0, vsBuild: 0, shot: "pebble", blurb: "A sheep's copy from a mirror flock: it runs off one way and is gone at a touch." },
  golem: { name: "Golem", emoji: "🗿", hp: 1800, dmg: 60, range: 0.5, cd: 1.8, step: 0.4, size: 1, bounty: 8, armor: 0.35, vsBuild: 4, shot: "rock", blurb: "Recruited at a forge you hold: slow stone giants, four times as hard on buildings." },
  ram: { name: "Ram", emoji: "🐏", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "horn", blurb: "Team Sun's fighters: they butt whatever's in front of them." },
  slinger: { name: "Slinger", emoji: "🐑", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "pebble", blurb: "Lambs with slings, four tiles' reach." },
  bull: { name: "Bull", emoji: "🐂", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.28, size: 1, bounty: 5, armor: 0.2, vsBuild: 3, shot: "horn", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
  cub: { name: "Cub", emoji: "🐺", hp: 300, dmg: 15, range: 0.5, cd: 1, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "bite", blurb: "Team Moon's fighters: wolf cubs that bite whatever's in front of them." },
  crow: { name: "Crow", emoji: "🐦‍⬛", hp: 200, dmg: 17, range: 4, cd: 1.3, step: 0.24, size: 1, bounty: 2, armor: 0, vsBuild: 1, shot: "peck", blurb: "Crows that drop stones from four tiles off." },
  boar: { name: "Boar", emoji: "🐗", hp: 650, dmg: 32, range: 0.5, cd: 1.6, step: 0.28, size: 1, bounty: 5, armor: 0.2, vsBuild: 3, shot: "tusk", blurb: "Every third wave: slow, tough, and three times as hard on buildings." },
};

/** Each side's fighters. */
export const WAVE: Record<Team, { melee: MinionKind; ranged: MinionKind; siege: MinionKind; fast: MinionKind; spit: MinionKind }> = {
  0: { melee: "ram", ranged: "slinger", siege: "bull", fast: "dog", spit: "llama" },
  1: { melee: "cub", ranged: "crow", siege: "boar", fast: "bat", spit: "adder" },
};
/** Every fifth wave is a great wave: twice the size, with siege beasts, and squads down every side trail. */
export const GREAT_WAVE = 5;

// --- The wild ------------------------------------------------------------------------------------

/** Wild camps: foxes, badgers and stags, a few on each side's half of the map (mirrored, so it's fair). */
export const CAMP_KINDS: { kind: WildKind; n: number; name: string }[] = [
  { kind: "fox", n: 3, name: "fox den" },
  { kind: "badger", n: 2, name: "badger sett" },
  { kind: "stag", n: 2, name: "stag glade" },
];
/** Great beasts, one to a lair, a few about the map (mirrored): they come at BEAST_FIRST and back BEAST_RESPAWN after they fall. */
export const BEAST_KINDS: WildKind[] = ["silverback", "rhino", "croc"];
export const BEAST_FIRST = 150;
export const BEAST_RESPAWN = 150;
export const BEAST_GOLD = 40;
/** Camps fill at this time, and come back this long after they're cleared. */
export const CAMP_FIRST = 30;
export const CAMP_RESPAWN = 75;
/** A wild animal chases no further than this from home. */
export const LEASH = 9;
/** A wild animal only mends once nothing has hurt it for this long (seconds). */
export const WILD_MEND_AFTER = 4;
/** Old Tusk: when it first wakes, and how long after it falls before it's back (like clockwork). */
export const BOSS_FIRST = 420;
export const BOSS_AGAIN = 240;
export const BOSS_NEAR_TROPHIES = 60;
export const BOSS_SIDE_TROPHIES = 20;
export const BOSS_GOLD = 150;

/** Hunters hit sheep this much harder (as in the chase game: a hunter is a sheep's worst fear). */
export const HUNTER_VS_SHEEP = 2.5;
/** A hunter's skills (spells) on a sheep: this much of their damage (not the bite bonus). */
export const SPELL_VS_SHEEP = 0.7;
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
  | "fleece"
  | "crook"
  | "crown"
  | "boots"
  | "eye"
  | "claw"
  | "heart"
  | "sunheart"
  | "stormcloak"
  | "pipes"
  | "aegis"
  | "dragonfang"
  | "comet"
  | "bolas"
  | "mirror"
  | "seeds"
  | "honey"
  | "magnet"
  | "lantern"
  | "gloves"
  | "beads"
  | "satchel"
  | "tools"
  | "axe"
  | "bloodstone"
  | "stride"
  | "nighteye"
  | "ember"
  | "whirlstone"
  | "feather"
  | "compass"
  | "ring"
  | "tonic"
  | "hamsa"
  | "hourglass"
  | "hammer"
  | "rainbow"
  | "helm"
  | "volcano"
  | "mushroom"
  | "sabre"
  | "pearl"
  | "charter"
  | "starcrown"
  | "stormhammer"
  | "starfleece"
  | "phoenix"
  | "eclipse"
  | "mountain"
  | "fangs"
  | "hide"
  | "paws"
  | "moon"
  | "rage"
  | "wreck"
  | "tooth"
  | "totem"
  | "vanish"
  | "decoy"
  | "shell"
  | "blink";

export interface ItemDef {
  name: string;
  emoji: string;
  /** held: a sheep holds it and it attacks by itself; sheep: for sheep; hunter: for hunters; any: anyone. */
  group: "held" | "sheep" | "hunter" | "any";
  /** Trophies for each level. */
  costs: number[];
  levels: string[];
  /** A treasure: dear, and much stronger. */
  treasure?: boolean;
  /** A legend: very dear, and very strong. */
  legend?: boolean;
  /** Mythic: above even the legends. */
  mythic?: boolean;
  /** For items that just add numbers: what each level gives. */
  stats?: ItemStats[];
  /** A sheep's defence: used on its key (Z X C V, or tapped), then a wait till it's ready again. */
  defence?: true;
}

/** What an item can add to a hero (each a plain amount, or a fraction more). */
export interface ItemStats {
  /** Health: flat, and a fraction more. */
  hp?: number;
  hpPct?: number;
  /** Everything it does hits this fraction harder. */
  dmgPct?: number;
  /** Flat damage on each bite (hunters). */
  bite?: number;
  armor?: number;
  /** Steps take this many times as long (less is quicker). */
  step?: number;
  regen?: number;
  /** Strikes this fraction faster. */
  haste?: number;
  cdr?: number;
  crit?: number;
  lifesteal?: number;
  /** This fraction harder on buildings. */
  vsBuild?: number;
  cleave?: number;
  burn?: number;
  reflect?: number;
  /** A sheep's held things: harder, and sooner (fractions). */
  heldDmg?: number;
  heldHaste?: number;
  skillDmg?: number;
  /** Gold a second. */
  goldRate?: number;
  /** A sheep's buildings: this fraction more health; its towers this fraction harder; its money farms this fraction more gold. */
  buildHp?: number;
  towerDmg?: number;
  mineGold?: number;
  /** Home this fraction sooner. */
  recall?: number;
}

/** Every hero has six item slots: each different item takes one (levelling it up doesn't). */
export const ITEM_SLOTS = 6;
/** Everything a sheep holds that attacks (slings, bells, bees, lightning, fire, frost, crossbows, wands, boomerangs…) hits this many times as hard as its listed numbers. */
export const SHEEP_SHOTS = 1.6;

export const SLING = { dmg: [28, 45, 66, 90], range: [4, 4.5, 5, 5.5], cd: 1, targets: [1, 1, 2, 2] };
export const BELL = { dmg: [22, 37, 55, 78], radius: [2.2, 2.6, 3, 3.4], cd: 1.8, slow: [0, 0, 1, 1] };
export const BEES = { bees: [1, 2, 3, 4], dmg: [30, 32, 35, 41], range: 6, cd: 1.6 };
export const ROD = { dmg: [49, 72, 101, 132], chain: [1, 2, 3, 4], range: 5, cd: 2.5, stun: [0, 0, 0.3, 0.4] };
export const COAT = { hp: [140, 250, 400, 575], reflect: [0.2, 0.3, 0.4, 0.5] };
export const FLASK = { dmg: [36, 53, 76, 103], burn: [11, 17, 25, 34], range: 5, r: 1.5, cd: 2.2 };
export const FROST = { dmg: [17, 26, 37, 50], r: [2.6, 2.9, 3.2, 3.6], cd: 2 };
export const CROSSBOW = { dmg: [55, 82, 113, 151], range: [7, 7.5, 8, 9], pierce: [2, 3, 3, 4], cd: 2 };
export const WAND = { dmg: [42, 63, 91, 121], range: 6, cd: 1.4 };
export const BOOMERANG = { dmg: [34, 47, 66, 87], hops: [3, 4, 5, 6], range: 4, cd: 1.8 };
/** The treasures' numbers, level by level. */
export const FLEECE = { hp: [700, 1200], regen: [6, 12] };
export const CROOK = { dmg: [0.3, 0.6], haste: [0.15, 0.3] };
export const CROWN = { hp: [0.25, 0.45], dmg: [0.25, 0.45] };
export const BOOTS = { step: [0.8, 0.71] };
export const EYE = { armor: [0.15, 0.25] };
export const CLAW = { bite: [30, 60], cleave: [0.5, 0.8] };
export const HEART = { hp: [0.4, 0.75], regen: [8, 16] };
/** The legends' numbers, level by level. */
export const SUNHEART = { hp: [0.5, 0.9], dmg: [0.4, 0.7], regen: [20, 35] };
export const STORMCLOAK = { armor: [0.3, 0.4], step: [0.77, 0.69] };
export const PIPES = { dmg: [0.5, 1], haste: [1, 1.5] };
export const AEGIS = { hp: [2000, 3500], reflect: [0.4, 0.7] };
export const DRAGONFANG = { bite: [100, 180], crit: [0.25, 0.4], lifesteal: [0.2, 0.3] };
export const COMET = { cdr: [0.35, 0.5], power: [0.6, 1] };

/** The new things to hold, level by level. */
export const BOLAS = { dmg: [24, 37, 53, 74], stun: [0.6, 0.8, 1, 1.2], range: 5, cd: 2 };
export const MIRROR = { dmg: [36, 55, 77, 103], range: 6, cd: 2.4 };
export const SEEDS = { dps: [17, 25, 35, 47], range: 5, r: 1.5, cd: 3 };
export const HONEY = { dmg: [12, 18, 26, 36], r: [2.5, 2.8, 3.1, 3.5], cd: 2.5 };
export const MAGNET = { r: [4, 6, 8, 10] };
export const LANTERN = { dmg: [11, 16, 22, 29], r: [1.8, 2.1, 2.4, 2.8], cd: 1 };
/** A sheep's defences, level by level (dur: seconds; cd: seconds till it's ready again). */
export const VANISH = { dur: [4, 6, 8], cd: [30, 26, 22], speed: 1.3 };
export const DECOY = { n: [4, 6, 8], dur: [6, 7, 8], cd: [30, 26, 22] };
export const SHELL = { mult: [0.5, 0.35, 0.2], dur: [4, 5, 6], cd: [24, 21, 18] };
export const BLINK = { range: [8, 11, 14], cd: [16, 13, 10] };
/** The defences in key order: Z X C V (a sheep's moves 2–5; Scatter is 1). */
export const DEFENCES = ["vanish", "decoy", "shell", "blink"] as const;
export type DefenceId = (typeof DEFENCES)[number];
export const DEFENCE_KEY: Record<DefenceId, string> = { vanish: "z", decoy: "x", shell: "c", blink: "v" };

/** The mythic items' own powers. */
export const STORMHAMMER = { hops: [4, 6] };
export const PHOENIX = { every: [90, 60] };

/** Every hero heals by itself: this much a second (hunters a little more each level). */
export const REGEN = { sheep: 4, hunter: 4, perLevel: 0.5 };

const W = [10, 18, 30, 48];
export const ITEMS: Record<ItemId, ItemDef> = {
  sling: { name: "Sling", emoji: "🪃", group: "held", costs: W, levels: ["A stone a second at the nearest enemy: 28 damage, 4 tiles.", "45 damage, 4½ tiles.", "66 damage, 5 tiles, two stones at once.", "90 damage, 5½ tiles."] },
  bell: { name: "Bell", emoji: "🔔", group: "held", costs: W, levels: ["Rings every 1.8 s: 22 damage to every enemy within 2 tiles.", "37 damage, 2½ tiles.", "55 damage, 3 tiles, and slows them.", "78 damage, 3½ tiles."] },
  bees: { name: "Bee box", emoji: "🐝", group: "held", costs: W, levels: ["A bee every 1.6 s finds an enemy within 6 tiles: 30 damage.", "Two bees at a time, 32 damage.", "Three bees, 35 damage.", "Four bees, 41 damage."] },
  rod: { name: "Lightning rod", emoji: "⚡", group: "held", costs: W, levels: ["Every 2.5 s a bolt that jumps to one more enemy: 49 damage.", "72 damage, jumps to two more.", "101 damage, three more, and stuns.", "132 damage, four more."] },
  coat: { name: "Thorn coat", emoji: "🌵", group: "held", costs: W, levels: ["+140 health; whatever bites you takes a fifth back.", "+250 health; 30% back.", "+400 health; 40% back.", "+575 health; half back."] },
  flask: { name: "Fire flask", emoji: "🧪", group: "held", costs: W, levels: ["Every 2.2 s, a flask of fire at an enemy within 5 tiles: 36 damage, and the ground burns.", "53 damage, hotter flames.", "76 damage.", "103 damage, fierce flames."] },
  frost: { name: "Frost charm", emoji: "❄️", group: "held", costs: W, levels: ["Every 2 s, a chill on every enemy within 2½ tiles: 17 damage and slowed.", "26 damage, 3 tiles.", "37 damage.", "50 damage, 3½ tiles."] },
  crossbow: { name: "Crossbow", emoji: "🏹", group: "held", costs: W, levels: ["Every 2 s, a bolt 7 tiles long that goes through 2 enemies: 55 damage.", "82 damage, through 3.", "113 damage, 8 tiles.", "151 damage, 9 tiles, through 4."] },
  wand: { name: "Star wand", emoji: "🌟", group: "held", costs: W, levels: ["A star at the weakest enemy within 6 tiles every 1.4 s: 42 damage.", "63 damage.", "91 damage.", "121 damage."] },
  boomerang: { name: "Boomerang", emoji: "🪀", group: "held", costs: W, levels: ["Every 1.8 s, bounces between 3 enemies: 34 damage each.", "47 damage, 4 enemies.", "66 damage, 5.", "87 damage, 6."] },
  wool: { name: "Thick wool", emoji: "🧶", group: "sheep", costs: [8, 12, 16, 20, 26], levels: ["+230 health.", "+230 health.", "+230 health.", "+230 health.", "+230 health."] },
  hooves: { name: "Swift hooves", emoji: "👟", group: "sheep", costs: [10, 16, 24], levels: ["11% quicker.", "22% quicker.", "33% quicker."] },
  cloak: { name: "Shepherd's cloak", emoji: "🧣", group: "sheep", costs: [10, 16, 24], levels: ["Shrug off 9% of every hit.", "18%.", "27%."] },
  horn: { name: "Herding horn", emoji: "📯", group: "sheep", costs: [14, 24], levels: ["Your side's fighters within 6 tiles hit 30% harder.", "60% harder."] },
  luck: { name: "Four-leaf clover", emoji: "🍀", group: "any", costs: [12, 18, 26], levels: ["Heal 2½ a second, and 0.6 gold more a second.", "5 and 1.2.", "7½ and 1.8."] },
  fleece: { name: "Golden fleece", emoji: "✨", group: "sheep", treasure: true, costs: [45, 80], levels: ["+700 health, and heal 6 a second.", "+1200 health, and heal 12 a second."] },
  crook: { name: "Shepherd's crook", emoji: "🦯", group: "sheep", treasure: true, costs: [55, 90], levels: ["Your pebbles and everything you hold hit 30% harder and come 15% sooner.", "60% harder, 30% sooner."] },
  crown: { name: "Sun crown", emoji: "👑", group: "any", treasure: true, costs: [60, 110], levels: ["25% more health, and everything you do hits 25% harder.", "45% and 45%."] },
  boots: { name: "Wind boots", emoji: "🪽", group: "any", treasure: true, costs: [35, 70], levels: ["25% quicker.", "40% quicker."] },
  eye: { name: "Evil eye", emoji: "🧿", group: "any", treasure: true, costs: [40, 75], levels: ["Shrug off 15% of every hit.", "25%."] },
  claw: { name: "Titan claw", emoji: "🦴", group: "hunter", treasure: true, costs: [55, 95], levels: ["+30 to every bite, and each bite also hits everything right round what you bite (half as hard).", "+60, and 80% as hard."] },
  heart: { name: "Beast heart", emoji: "❤️‍🔥", group: "hunter", treasure: true, costs: [55, 95], levels: ["40% more health, and heal 8 a second.", "75% more health, and heal 16 a second."] },
  sunheart: { name: "Heart of the Sun", emoji: "🌞", group: "any", legend: true, costs: [140, 240], levels: ["50% more health, everything you do 40% harder, and heal 20 a second.", "90% more health, 70% harder, heal 35 a second."] },
  stormcloak: { name: "Storm cloak", emoji: "🌪️", group: "any", legend: true, costs: [120, 210], levels: ["Shrug off 30% of every hit, and 30% quicker.", "40%, and 45% quicker."] },
  pipes: { name: "Shepherd's pipes", emoji: "🪈", group: "sheep", legend: true, costs: [130, 230], levels: ["Everything you hold attacks twice as often and hits 50% harder.", "Two and a half times as often, and twice as hard."] },
  aegis: { name: "Aegis fleece", emoji: "🧥", group: "sheep", legend: true, costs: [120, 210], levels: ["+2000 health, and whatever hits you takes 40% of it back.", "+3500 health, and 70% back."] },
  dragonfang: { name: "Dragon fang", emoji: "🐲", group: "hunter", legend: true, costs: [140, 240], levels: ["+100 to every bite; a 25% chance of a bite three times as hard; heal by 20% of the damage you do.", "+180; 40%; 30%."] },
  comet: { name: "Comet horn", emoji: "☄️", group: "hunter", legend: true, costs: [130, 220], levels: ["Skills ready 35% sooner, and they hit 60% harder.", "50% sooner, and twice as hard."] },
  // More things to hold.
  bolas: { name: "Bolas", emoji: "🪢", group: "held", costs: W, levels: ["Every 2 s, snares an enemy within 5 tiles: 24 damage and held still 0.6 s.", "37 damage, 0.8 s.", "53 damage, 1 s.", "74 damage, 1.2 s."] },
  mirror: { name: "Sun mirror", emoji: "🪞", group: "held", costs: W, levels: ["Every 2.4 s, a beam of sunlight 6 tiles long through everything in it: 36 damage.", "55 damage.", "77 damage.", "103 damage."] },
  seeds: { name: "Thorn seeds", emoji: "🌰", group: "held", costs: W, levels: ["Every 3 s, thorns spring up under an enemy within 5 tiles: 17 a second for 3 s to everything there.", "25 a second.", "35 a second.", "47 a second."] },
  honey: { name: "Honey pot", emoji: "🍯", group: "held", costs: W, levels: ["Every 2.5 s, sticky honey on everything within 2½ tiles: 12 damage and slowed.", "18 damage, nearly 3 tiles.", "26 damage, 3 tiles.", "36 damage, 3½ tiles."] },
  magnet: { name: "Gold magnet", emoji: "🧲", group: "held", costs: W, levels: ["Gold lying within 4 tiles flies to you.", "6 tiles.", "8 tiles.", "10 tiles."] },
  lantern: { name: "Fire lantern", emoji: "🏮", group: "held", costs: W, levels: ["Every second, scorches every enemy within 2 tiles: 11 damage.", "16 damage.", "22 damage, 2½ tiles.", "29 damage, nearly 3 tiles."] },
  // More for sheep, hunters and anyone.
  gloves: { name: "Shepherd's gloves", emoji: "🧤", group: "sheep", costs: [12, 18, 26], levels: ["Everything you hold hits 12% harder.", "24%.", "36%."], stats: [{ heldDmg: 0.12 }, { heldDmg: 0.24 }, { heldDmg: 0.36 }] },
  beads: { name: "Prayer beads", emoji: "📿", group: "sheep", costs: [10, 16, 24], levels: ["Heal 3 more a second.", "6.", "9."], stats: [{ regen: 3 }, { regen: 6 }, { regen: 9 }] },
  satchel: { name: "Merchant's satchel", emoji: "🎒", group: "sheep", costs: [12, 20, 30], levels: ["Half a gold more a second.", "1 more.", "1½ more."], stats: [{ goldRate: 0.5 }, { goldRate: 1 }, { goldRate: 1.5 }] },
  tools: { name: "Builder's tools", emoji: "🛠️", group: "sheep", costs: [12, 20, 30], levels: ["Your buildings 15% tougher, your towers 10% harder.", "30% and 20%.", "45% and 30%."], stats: [{ buildHp: 0.15, towerDmg: 0.1 }, { buildHp: 0.3, towerDmg: 0.2 }, { buildHp: 0.45, towerDmg: 0.3 }] },
  axe: { name: "Bone axe", emoji: "🪓", group: "hunter", costs: [10, 16, 24], levels: ["30% harder on buildings, +6 a bite.", "60%, +12.", "90%, +18."], stats: [{ vsBuild: 0.3, bite: 6 }, { vsBuild: 0.6, bite: 12 }, { vsBuild: 0.9, bite: 18 }] },
  bloodstone: { name: "Blood stone", emoji: "🩸", group: "hunter", costs: [12, 20, 30], levels: ["Heal by 6% of the damage you do.", "12%.", "18%."], stats: [{ lifesteal: 0.06 }, { lifesteal: 0.12 }, { lifesteal: 0.18 }] },
  stride: { name: "Hunter's stride", emoji: "🦶", group: "hunter", costs: [10, 16, 24], levels: ["7% quicker.", "13%.", "19%."], stats: [{ step: 0.93 }, { step: 0.87 }, { step: 0.81 }] },
  nighteye: { name: "Night eye", emoji: "👁️", group: "hunter", costs: [12, 20, 30], levels: ["An 8% chance of a double-damage bite.", "16%.", "24%."], stats: [{ crit: 0.08 }, { crit: 0.16 }, { crit: 0.24 }] },
  ember: { name: "Ember collar", emoji: "🔥", group: "hunter", costs: [12, 20, 30], levels: ["Your bites leave the ground burning: 8 a second.", "14.", "20."], stats: [{ burn: 8 }, { burn: 14 }, { burn: 20 }] },
  whirlstone: { name: "Whirl stone", emoji: "🌀", group: "hunter", costs: [12, 20, 30], levels: ["Every bite also hits everything right round it (20%).", "35%.", "50%."], stats: [{ cleave: 0.2 }, { cleave: 0.35 }, { cleave: 0.5 }] },
  feather: { name: "Feather charm", emoji: "🪶", group: "hunter", costs: [10, 16, 24], levels: ["Shrug off 5% of every hit, 4% quicker.", "10%, 8%.", "15%, 12%."], stats: [{ armor: 0.05, step: 0.96 }, { armor: 0.1, step: 0.92 }, { armor: 0.15, step: 0.88 }] },
  compass: { name: "Compass", emoji: "🧭", group: "any", costs: [8, 14], levels: ["Home 30% sooner, and 3% quicker.", "60% sooner, 6% quicker."], stats: [{ recall: 0.3, step: 0.97 }, { recall: 0.6, step: 0.94 }] },
  ring: { name: "Gold ring", emoji: "💍", group: "any", costs: [14, 24, 36], levels: ["0.8 gold more a second.", "1.6.", "2.4."], stats: [{ goldRate: 0.8 }, { goldRate: 1.6 }, { goldRate: 2.4 }] },
  tonic: { name: "Vigor tonic", emoji: "🧃", group: "any", costs: [10, 16, 24], levels: ["+150 health, heal 1 more a second.", "+300, 2.", "+450, 3."], stats: [{ hp: 150, regen: 1 }, { hp: 300, regen: 2 }, { hp: 450, regen: 3 }] },
  hamsa: { name: "Hamsa", emoji: "🪬", group: "any", costs: [12, 20, 30], levels: ["Shrug off 6% of every hit.", "12%.", "18%."], stats: [{ armor: 0.06 }, { armor: 0.12 }, { armor: 0.18 }] },
  hourglass: { name: "Hourglass", emoji: "⏳", group: "any", costs: [12, 20, 30], levels: ["Skills and held things ready 8% sooner.", "16%.", "24%."], stats: [{ cdr: 0.08, heldHaste: 0.08 }, { cdr: 0.16, heldHaste: 0.16 }, { cdr: 0.24, heldHaste: 0.24 }] },
  // More treasures.
  hammer: { name: "Master's hammer", emoji: "⚒️", group: "sheep", treasure: true, costs: [50, 90], levels: ["Your buildings 50% tougher, your towers 30% harder.", "90% and 60%."], stats: [{ buildHp: 0.5, towerDmg: 0.3 }, { buildHp: 0.9, towerDmg: 0.6 }] },
  rainbow: { name: "Rainbow fleece", emoji: "🌈", group: "sheep", treasure: true, costs: [50, 90], levels: ["+900 health, and everything you hold 25% harder.", "+1500 and 45%."], stats: [{ hp: 900, heldDmg: 0.25 }, { hp: 1500, heldDmg: 0.45 }] },
  helm: { name: "War helm", emoji: "🪖", group: "hunter", treasure: true, costs: [55, 95], levels: ["35% more health, 20% harder hits.", "60% and 35%."], stats: [{ hpPct: 0.35, dmgPct: 0.2 }, { hpPct: 0.6, dmgPct: 0.35 }] },
  volcano: { name: "Volcano heart", emoji: "🌋", group: "hunter", treasure: true, costs: [55, 95], levels: ["Skills 25% harder and 15% sooner.", "45% and 25%."], stats: [{ skillDmg: 0.25, cdr: 0.15 }, { skillDmg: 0.45, cdr: 0.25 }] },
  mushroom: { name: "Giant mushroom", emoji: "🍄", group: "any", treasure: true, costs: [45, 85], levels: ["60% more health.", "Twice the health."], stats: [{ hpPct: 0.6 }, { hpPct: 1 }] },
  sabre: { name: "Sabre tooth", emoji: "🐯", group: "hunter", treasure: true, costs: [50, 90], levels: ["+25 a bite, and a 25% chance of a double-damage bite.", "+50 and 40%."], stats: [{ bite: 25, crit: 0.25 }, { bite: 50, crit: 0.4 }] },
  // More legends.
  pearl: { name: "Tide pearl", emoji: "🦪", group: "any", legend: true, costs: [140, 240], levels: ["Heal 40 a second, and by a quarter of the damage you do.", "70 a second, and 35%."], stats: [{ regen: 40, lifesteal: 0.25 }, { regen: 70, lifesteal: 0.35 }] },
  charter: { name: "Castle charter", emoji: "🏯", group: "sheep", legend: true, costs: [130, 230], levels: ["Your buildings twice as tough, towers 60% harder, money farms 50% more gold.", "2.6 times as tough, towers twice as hard, 80% more gold."], stats: [{ buildHp: 1, towerDmg: 0.6, mineGold: 0.5 }, { buildHp: 1.6, towerDmg: 1, mineGold: 0.8 }] },
  // Mythic: above even the legends.
  starcrown: { name: "Starforged crown", emoji: "🌌", group: "any", mythic: true, costs: [300, 500], levels: ["2.2 times the health, everything twice as hard, and heal 50 a second.", "Three times the health, 2.6 times as hard, heal 90 a second."], stats: [{ hpPct: 1.2, dmgPct: 1, regen: 50 }, { hpPct: 2, dmgPct: 1.6, regen: 90 }] },
  stormhammer: { name: "Storm hammer", emoji: "🌩️", group: "hunter", mythic: true, costs: [300, 500], levels: ["+200 a bite, and every bite sends lightning on to 4 more enemies.", "+350, and on to 6."], stats: [{ bite: 200 }, { bite: 350 }] },
  starfleece: { name: "Starlight fleece", emoji: "💫", group: "sheep", mythic: true, costs: [300, 500], levels: ["Everything you hold attacks three times as often and three times as hard.", "Four times as often, four times as hard."], stats: [{ heldHaste: 2, heldDmg: 2 }, { heldHaste: 3, heldDmg: 3 }] },
  phoenix: { name: "Phoenix feather", emoji: "🕊️", group: "any", mythic: true, costs: [300, 500], levels: ["When you'd fall, you rise again on the spot with full health (once every 90 s); heal 20 a second.", "Once every 60 s; heal 40 a second."], stats: [{ regen: 20 }, { regen: 40 }] },
  eclipse: { name: "Eclipse cloak", emoji: "🌑", group: "any", mythic: true, costs: [300, 500], levels: ["Shrug off 45% of every hit, and 30% quicker.", "55%, and 40% quicker."], stats: [{ armor: 0.45, step: 0.77 }, { armor: 0.55, step: 0.71 }] },
  mountain: { name: "Mountain heart", emoji: "🏔️", group: "hunter", mythic: true, costs: [300, 500], levels: ["+3000 health, heal 60 a second, and 30% of every hit back.", "+5000, 100 a second, half back."], stats: [{ hp: 3000, regen: 60, reflect: 0.3 }, { hp: 5000, regen: 100, reflect: 0.5 }] },
  fangs: { name: "Sharp fangs", emoji: "🦷", group: "hunter", costs: [10, 16, 24, 34, 46], levels: ["Bite 17% harder.", "34%.", "51%.", "68%.", "85%."] },
  hide: { name: "Thick hide", emoji: "🛡️", group: "hunter", costs: [10, 16, 24, 34, 46], levels: ["17% more health; shrug off 5% more.", "34% and 10%.", "51% and 15%.", "68% and 20%.", "85% and 25%."] },
  paws: { name: "Swift paws", emoji: "🐾", group: "hunter", costs: [12, 18, 26], levels: ["9% quicker.", "18%.", "27%."] },
  moon: { name: "Moon charm", emoji: "🌕", group: "hunter", costs: [16, 26, 40], levels: ["Heal by 14% of the damage you do.", "28%.", "42%."] },
  rage: { name: "Rage stone", emoji: "💢", group: "hunter", costs: [12, 20, 30, 44], levels: ["Strike 14% faster.", "28%.", "42%.", "56%."] },
  wreck: { name: "Wrecking claws", emoji: "🔨", group: "hunter", costs: [10, 18, 28, 40], levels: ["46% harder on buildings.", "92%.", "138%.", "184%."] },
  tooth: { name: "Lucky tooth", emoji: "🎲", group: "hunter", costs: [14, 24, 36], levels: ["A 12% chance of a double-damage bite.", "24%.", "36%."] },
  vanish: { name: "Ghost veil", emoji: "👻", group: "sheep", defence: true, costs: [20, 35, 55], levels: ["Z: vanish for 4 s: nothing can see or hit you, and you're 30% quicker (you don't attack while hidden). Ready again in 30 s.", "6 s; every 26 s.", "8 s; every 22 s."] },
  decoy: { name: "Mirror flock", emoji: "👥", group: "sheep", defence: true, costs: [20, 35, 55], levels: ["X: four copies of you burst out and run every way for 6 s; whoever's after you may chase a copy instead. A copy goes at a touch. Ready again in 30 s.", "Six copies, 7 s; every 26 s.", "Eight copies, 8 s; every 22 s."] },
  shell: { name: "Tortoise shell", emoji: "🐢", group: "sheep", defence: true, costs: [20, 35, 55], levels: ["C: grow a tough skin and take half the damage for 4 s. Ready again in 24 s.", "65% less for 5 s; every 21 s.", "80% less for 6 s; every 18 s."] },
  blink: { name: "Blink charm", emoji: "🌠", group: "sheep", defence: true, costs: [20, 35, 55], levels: ["V: jump to a spot up to 8 tiles the way you're facing, there and then, over anything. Ready again in 16 s.", "11 tiles; every 13 s.", "14 tiles; every 10 s."] },
  totem: { name: "Spirit totem", emoji: "🔮", group: "hunter", costs: [16, 26, 40], levels: ["Skills ready 11% sooner.", "22%.", "33%."] },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const HELD_IDS = ITEM_IDS.filter((i) => ITEMS[i].group === "held");

// --- Know-how and powerups (bought with gold) ----------------------------------------------------

export type TechId = "masonry" | "mining" | "deeds" | "garrison" | "frostlore" | "tesla" | "wizardry" | "siege" | "sharp";
export interface TechDef {
  name: string;
  emoji: string;
  costs: number[];
  levels: string[];
}
export const TECH: Record<TechId, TechDef> = {
  masonry: { name: "Masonry", emoji: "🧱", costs: [150, 300], levels: ["Build 🪨 stone walls; your buildings get 35% more health.", "70% more health."] },
  mining: { name: "Mining", emoji: "⛏️", costs: [250, 400, 600, 850], levels: ["⬆ 🌱 clover farms into 💰 gold mines.", "⬆ 💰 gold mines into 💎 gem mines.", "⬆ 💎 gem mines into 🔮 crystal mines.", "⬆ 🔮 crystal mines into 👑 crown mines."] },
  deeds: { name: "Land deeds", emoji: "📜", costs: [120, 240, 400], levels: ["Room for 4 more money farms (16).", "4 more (20).", "4 more (24)."] },
  garrison: { name: "Garrison", emoji: "🏰", costs: [150, 300, 500], levels: ["Room for 4 more attack towers (20).", "4 more (24).", "4 more (28)."] },
  frostlore: { name: "Frost lore", emoji: "🧊", costs: [200], levels: ["Build 🧊 frost towers: they chill and slow everything round what they hit."] },
  tesla: { name: "Tesla coil", emoji: "🔌", costs: [300], levels: ["Build ⚡ zap towers."] },
  wizardry: { name: "Wizardry", emoji: "🪄", costs: [300], levels: ["⬆ a top-level 🏹 sling tower into a 🧙 wizard tower: magic bolts that jump between enemies."] },
  siege: { name: "Siegecraft", emoji: "🏗️", costs: [350], levels: ["Build 🪨 catapults: long-range towers that batter buildings."] },
  sharp: { name: "Sharp stones", emoji: "🔪", costs: [120, 220, 360], levels: ["Your towers hit 30% harder.", "60%.", "90%."] },
};
export const TECH_IDS = Object.keys(TECH) as TechId[];

/** Tower paints: stand next to one of your towers and pick a colour (🎨); it's painted on the spot, for gold. */
export type PaintId = "red" | "blue" | "green" | "gold" | "purple";
export interface PaintDef {
  name: string;
  emoji: string;
  colour: string;
  cost: number;
  blurb: string;
}
export const PAINTS: Record<PaintId, PaintDef> = {
  red: { name: "Red", emoji: "🟥", colour: "#e2453c", cost: 80, blurb: "Hits 35% harder." },
  blue: { name: "Blue", emoji: "🟦", colour: "#3f86e8", cost: 80, blurb: "Reaches 2 tiles further." },
  green: { name: "Green", emoji: "🟩", colour: "#3faa4a", cost: 80, blurb: "60% more health, and mends itself." },
  gold: { name: "Gold", emoji: "🟨", colour: "#e8c22f", cost: 120, blurb: "Shoots 40% faster." },
  purple: { name: "Purple", emoji: "🟪", colour: "#9a5ae0", cost: 120, blurb: "Slows what it hits, and hits buildings twice as hard." },
};
export const PAINT_IDS = Object.keys(PAINTS) as PaintId[];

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

export type BuildId = "hay" | "bramble" | "stone" | "post" | "clover" | "goldmine" | "gemmine" | "crystalmine" | "crownmine" | "slingtower" | "icetower" | "zapper" | "catapult" | "wizard" | "vine" | "oasis";
export type StructKind = "core" | "pen" | "tower";
/**
 * Neutral strongholds out on the map: knock one down to take it; it then
 * fights (and recruits) for you, till it's taken back. The last five are
 * objectives: holding one opens its gates (bridges, causeways, stairs,
 * tunnels or drawbridges) for your side only.
 */
export type CastleKind = "keep" | "range" | "forge" | "shrine" | "prism" | "gong" | "beacon" | "heart" | "winch";
export type BuildingKind = StructKind | CastleKind | BuildId;

export interface CastleDef {
  name: string;
  emoji: string;
  /** What it recruits (and how many every RECRUIT_EVERY seconds); a shrine recruits nothing. */
  recruit?: MinionKind;
  n?: number;
  blurb: string;
  /** An objective: what holding it opens for your side, said when it's taken ("…: {opens}"). */
  opens?: string;
}
export const CASTLES: Record<CastleKind, CastleDef> = {
  keep: { name: "Knights' keep", emoji: "🏰", recruit: "knight", n: 2, blurb: "Take it and it sends two armoured knights down the nearest lane every 25 seconds." },
  range: { name: "Archery range", emoji: "🎯", recruit: "archer", n: 3, blurb: "Take it and it sends three archers down the nearest lane every 25 seconds." },
  forge: { name: "Giants' forge", emoji: "⚒️", recruit: "golem", n: 1, blurb: "Take it and it sends a stone golem, four times as hard on buildings, every 25 seconds." },
  shrine: { name: "Sun-and-moon shrine", emoji: "⛩️", blurb: "Hold it and every hero of your side hits 20% harder, heals 5 more a second and earns 1 more gold a second." },
  prism: { name: "Sky prism", emoji: "🔮", blurb: "Take it and its rainbow bridges light up in your colour: short cuts over the sky that only your side can walk.", opens: "its rainbow bridges light up for them, and only them" },
  gong: { name: "Dragon's gong", emoji: "🐲", blurb: "Ring it (knock it down) and the lava channels from the hoard cool into causeways straight to both bases, for your side only.", opens: "the lava cools into causeways for them, straight to both bases" },
  beacon: { name: "Summit beacon", emoji: "🔥", blurb: "Light it and the goat stairs open: straight down two faces of the mountain, for your side only.", opens: "the goat stairs open for them, straight down the mountain" },
  heart: { name: "Crystal heart", emoji: "💎", blurb: "Take it and the crystals open tunnels through the rock to both bases' flanks, for your side only.", opens: "tunnels open for them through the rock to both bases" },
  winch: { name: "Drawbridge winch", emoji: "⚙️", blurb: "Take it and its drawbridges come down across the lake, for your side only.", opens: "its drawbridges come down for them across the lake" },
};
/** The objectives (castles that open gates). */
export const SWITCH_KINDS: CastleKind[] = ["prism", "gong", "beacon", "heart", "winch"];
export const isSwitch = (k: string) => (SWITCH_KINDS as string[]).includes(k);
export const CASTLE_KINDS = Object.keys(CASTLES) as CastleKind[];
/** Once a castle (or shrine) changes hands, nobody can attack or take it for this long (seconds). */
export const CASTLE_LOCK = 30;
export const RECRUIT_EVERY = 25;
/** Taking one: trophies and gold for each hero of the side near. */
export const CASTLE_TROPHIES = 10;
export const CASTLE_GOLD = 100;
export const SHRINE = { dmg: 0.2, regen: 5, gold: 1 };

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
  /** Slows what it hits (and everything in its splash) this long. */
  slow?: number;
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
  upgrade?: { to: BuildId; cost: number; needs?: TechId; level?: number };
  /** An electric fence post: shocks what passes between two of them. */
  shock?: { dmg: number; reach: number; stun: number; cd: number };
  /** A vine post: what passes over a vine between two of them is stung and slowed (seconds). */
  vine?: { dmg: number; reach: number; slow: number; cd: number };
  /** Built by an orangutan (sheep don't build these, nor it a sheep's). */
  orangutan?: boolean;
  /** Gold for whoever knocks it down (money farms). */
  bounty?: number;
  blurb: string;
}

export const BUILDS: Record<BuildId, BuildDef> = {
  hay: { name: "Hay fence", emoji: "🌾", cost: 0, hp: 220, role: "wall", upgrade: { to: "stone", cost: 20, needs: "masonry" }, blurb: "Free. Nobody gets through it, your side included: leave yourselves a way round." },
  bramble: { name: "Bramble", emoji: "🌵", cost: 12, hp: 320, role: "wall", thorns: 15, blurb: "Stings and slows whatever bites it." },
  stone: { name: "Stone wall", emoji: "🪨", cost: 20, hp: 900, role: "wall", needs: "masonry", blurb: "A wall that takes a lot of breaking." },
  post: { name: "Shock post", emoji: "🔱", cost: 20, hp: 300, role: "wall", shock: { dmg: 40, reach: 8, stun: 0.35, cd: 1 }, blurb: "An electric fence: anything of theirs that passes between two of your posts (up to 8 tiles apart) gets a shock, 40 damage and a jolt." },
  clover: { name: "Clover farm", emoji: "🌱", cost: 30, hp: 220, role: "money", earns: 0.45, bounty: 50, upgrade: { to: "goldmine", cost: 100, needs: "mining", level: 1 }, blurb: "Earns 0.45 gold a second, more the further toward their base it is: five zones, ×1 at home up to ×5 by their base. Knocking down someone else's pays 50." },
  goldmine: { name: "Gold mine", emoji: "💰", cost: 0, hp: 520, role: "money", earns: 1.25, bounty: 150, upgradeOnly: true, upgrade: { to: "gemmine", cost: 200, needs: "mining", level: 2 }, blurb: "A clover farm dug for gold: 1.25 gold a second. Knocking down someone else's pays 150." },
  gemmine: { name: "Gem mine", emoji: "💎", cost: 0, hp: 800, role: "money", earns: 2.1, bounty: 250, upgradeOnly: true, upgrade: { to: "crystalmine", cost: 350, needs: "mining", level: 3 }, blurb: "A gold mine dug deeper: 2.1 gold a second. Knocking down someone else's pays 250." },
  crystalmine: { name: "Crystal mine", emoji: "🔮", cost: 0, hp: 1100, role: "money", earns: 3, bounty: 380, upgradeOnly: true, upgrade: { to: "crownmine", cost: 550, needs: "mining", level: 4 }, blurb: "Deeper still: 3 gold a second. Knocking down someone else's pays 380." },
  crownmine: { name: "Crown mine", emoji: "👑", cost: 0, hp: 1500, role: "money", earns: 4, bounty: 520, upgradeOnly: true, blurb: "The deepest: 4 gold a second. Knocking down someone else's pays 520." },
  slingtower: { name: "Sling tower", emoji: "🏹", cost: 60, hp: 500, role: "tower", tower: { dmg: 28, range: 5.5, cd: 1, shot: "pebble" }, upgrade: { to: "wizard", cost: 250, needs: "wizardry" }, blurb: "A stone a second at an enemy within 5½ tiles. At its top level, ⬆ makes it a 🧙 wizard tower (with Wizardry)." },
  icetower: { name: "Frost tower", emoji: "🧊", cost: 100, hp: 520, role: "tower", needs: "frostlore", tower: { dmg: 24, range: 5, cd: 1.2, shot: "ice", slow: 2, splash: 1.5 }, blurb: "Ice that chills everything round what it hits, slowing them for 2 seconds." },
  zapper: { name: "Zap tower", emoji: "⚡", cost: 160, hp: 600, role: "tower", needs: "tesla", tower: { dmg: 65, range: 4.5, cd: 2, shot: "zap", chain: 2, stun: 0.5 }, blurb: "A bolt that jumps to two more enemies and stuns them." },
  catapult: { name: "Catapult", emoji: "🪨", cost: 220, hp: 650, role: "tower", needs: "siege", tower: { dmg: 60, range: 9, cd: 2.5, shot: "rock", vsBuild: 3, splash: 1.2 }, blurb: "Hurls rocks 9 tiles, three times as hard on buildings: put it up by their towers." },
  wizard: { name: "Wizard tower", emoji: "🧙", cost: 260, hp: 850, role: "tower", upgradeOnly: true, tower: { dmg: 72, range: 7, cd: 1.5, shot: "magic", chain: 2 }, blurb: "Magic bolts that reach 7 tiles and jump to two more enemies." },
  // An orangutan's.
  vine: { name: "Vine post", emoji: "🌿", cost: 0, hp: 280, role: "wall", orangutan: true, vine: { dmg: 32, reach: 7, slow: 2.5, cd: 1 }, blurb: "Free: vines run between your posts up to 7 tiles apart; anything of theirs that crosses one is stung (32) and slowed. You swing across your own vines: crossing one gives you another Swing at once. 50 posts at most, the oldest goes." },
  oasis: { name: "Money oasis", emoji: "🌴", cost: 120, hp: 800, role: "money", orangutan: true, earns: 0.3, bounty: 60, blurb: "A pool under palms that earns a little gold. Steer your monkeys into it and, for 20 gold each, it powers them up: a monkey into a ✨ golden monkey or a 🦍 ape (turn about), a banana monkey into a 🔥 fire monkey. Two at most." },
};
/** What an orangutan can pick for I J K L: steer its troop, drop a vine post, or make a money oasis. */
export type ApeChoice = "troop" | "vine" | "oasis";
export const APE_CHOICES: ApeChoice[] = ["troop", "vine", "oasis"];
/** The orangutan's own move (Space): swing on a vine over anything in the way, landing up to `dist` tiles off; crossing your own vines gives you another at once. */
export const SWING = { name: "Swing", emoji: "🌿", cd: 7, dist: 6, blurb: "Swing on a vine up to 6 tiles the way you face, over fences, buildings, rocks and cliffs, taking half damage meanwhile. Cross one of your own vines and you swing again straight away." };
/** An orangutan's troop: each I J K L tap moves where it gathers this many tiles that way from the orangutan (no further than `max`); most monkeys it can have; how long a monkey lasts. */
export const TROOP = { step: 3, max: 15, cap: 10, life: 60 };
/** A money oasis: how near a monkey must come, and what powering one up costs its orangutan. */
export const OASIS = { r: 4.5, cost: 20, max: 2 };
/** An orangutan takes this share of the damage enemy heroes do it. */
export const APE_VS_HEROES = 0.55;
export const BUILD_IDS = Object.keys(BUILDS) as BuildId[];
/** What a sheep can pick to build, or ⬆ upgrade what's there (and an orangutan's: steer its troop). */
export type BuildChoice = BuildId | "upgrade" | "troop";
export const BUILD_CHOICES: (BuildId | "upgrade")[] = ["hay", "clover", "slingtower", "post", "upgrade", "bramble", "stone", "icetower", "zapper", "catapult"];
/** Most of each a sheep can have up: regular farms (fences, walls and posts; the oldest goes for a new one), money farms (more with land deeds), towers. */
export const WALL_MAX = 50;
export const MONEY_MAX = 12;
export const DEED_FARMS = 4;
export const TOWER_MAX = 16;
/** Each level of garrison: room for this many more attack towers. */
export const GARRISON_TOWERS = 4;
/** A tower's levels (⬆): each costs this much of the tower's price and makes it stronger. */
export const TOWER_LEVELS = 3;
export const towerUpCost = (id: BuildId, level: number) => Math.round(BUILDS[id].cost * (level === 1 ? 0.8 : 1.3));
export const TOWER_LEVEL_DMG = 0.7;
export const TOWER_LEVEL_HP = 0.6;
/**
 * A money farm earns more the further toward the other side's base it is,
 * in five zones from your core to theirs (each a fifth of the way): home,
 * your side, the middle, their side, their base.
 */
export const FARM_ZONES = [1, 1.5, 2.25, 3.25, 5];
export const FARM_ZONE_NAMES = ["home", "your side", "the middle", "their side", "their base"];

/** The bases' buildings, by tier: the nearer the core, the stronger. */
export const TIER = { outer: 0, mid: 1, inner: 2, pen: 3, base: 4, core: 5, castle: 6 } as const;
export const STRUCT_STATS: Record<number, { hp: number; dmg: number; range: number; cd: number; size: number }> = {
  [TIER.outer]: { hp: 1300, dmg: 55, range: 6, cd: 1, size: 2 },
  [TIER.mid]: { hp: 2000, dmg: 88, range: 6.5, cd: 1, size: 2 },
  [TIER.inner]: { hp: 2900, dmg: 125, range: 7, cd: 1, size: 2 },
  [TIER.pen]: { hp: 2000, dmg: 0, range: 0, cd: 1, size: 3 },
  [TIER.base]: { hp: 4000, dmg: 165, range: 7.5, cd: 1, size: 2 },
  [TIER.core]: { hp: 7200, dmg: 160, range: 8, cd: 1.2, size: 4 },
  [TIER.castle]: { hp: 1600, dmg: 30, range: 6, cd: 1.2, size: 3 },
};
/** How many enemies a base's tower shoots at once: one at the outer towers, more the nearer the core (five from the core itself). */
export const STRUCT_TARGETS: Record<number, number> = { [TIER.outer]: 1, [TIER.mid]: 2, [TIER.inner]: 3, [TIER.pen]: 0, [TIER.base]: 4, [TIER.core]: 5, [TIER.castle]: 1 };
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
  | { type: "heal"; pct: number[]; over?: number; guard?: number[] }
  | { type: "team"; r: number; dur: number; dmg: number[] }
  | { type: "summon"; n: number[]; dur: number }
  | { type: "quake"; r: number[]; dmgBuild: number[]; dmgUnit: number[] }
  | { type: "maul"; mult: number[]; stun: number }
  /** Plant trees (one, or a ring of them) ahead that call out creatures every few seconds till they wilt. */
  | { type: "plant"; trees: number; hp: number[]; every: number; n: number[]; dur: number[]; call?: "ape" }
  /** Wrap the nearest enemy hero in reach in vines: held fast a moment, then slowed. */
  | { type: "vines"; range: number; dmg: number[]; root: number[]; slow: number[] }
  /** Mend your side's towers and buildings round you, this share of their health. */
  | { type: "mend"; r: number; pct: number[] }

  | { type: "passive"; hp?: number; dmg?: number; armor?: number; lifesteal?: number; vsBuild?: number; cleave?: number; splash?: number; burn?: number; regen?: number; speed?: number; crit?: number };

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
  | "lope"
  | "lick"
  | "snarl"
  | "keenfangs"
  | "gnaw"
  | "leanmuscle"
  | "hibernate"
  | "thickfat"
  | "honeyfeast"
  | "heavypaws"
  | "smash"
  | "shockwave"
  | "glide"
  | "kindle"
  | "searing"
  | "tailsweep"
  | "melt"
  | "wyrmfury"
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
  | "gust"
  // Cheetah.
  | "sprint"
  | "lunge"
  | "groom"
  | "swiftpaws"
  | "flurry"
  | "killbite"
  | "predator"
  | "blur"
  | "blitz"
  | "rend"
  | "apex"
  | "stamina"
  // Orangutan.
  | "seedtree"
  | "vinewrap"
  | "banana"
  | "longarms"
  | "mend"
  | "junglecall"
  | "grove"
  | "canopy"
  | "strangle"
  | "ancient"
  | "jungle"
  | "thicket";

export const SKILLS: Record<SkillId, SkillDef> = {
  // Wolf: quick, many bites, the pack.
  lope: { name: "Lope", emoji: "💨", kind: "wolf", tier: 1, max: 3, cd: [11, 10, 9], effect: { type: "buff", dur: [3, 3.5, 4], speed: [1.7, 1.85, 2] }, blurb: "Run 70/85/100% faster for 3–4 s." },
  lick: { name: "Lick wounds", emoji: "👅", kind: "wolf", tier: 1, max: 3, cd: [20, 18, 16], effect: { type: "heal", pct: [0.2, 0.28, 0.36] }, blurb: "Heal 20/28/36% of your health over 3 s." },
  snarl: { name: "Snarl", emoji: "😾", kind: "wolf", tier: 2, max: 3, cd: [12, 11, 10], effect: { type: "nova", r: [3, 3.5, 4], dmg: [50, 80, 110], slow: 2 }, blurb: "Snarl at everything within 3–4 tiles: 50/80/110 damage, and they're slowed." },
  keenfangs: { name: "Keen fangs", emoji: "🗡️", kind: "wolf", tier: 2, max: 3, effect: { type: "passive", crit: 0.08 }, blurb: "An 8% better chance of a double bite a rank." },
  gnaw: { name: "Gnaw", emoji: "🦴", kind: "wolf", tier: 3, max: 3, effect: { type: "passive", vsBuild: 0.3 }, blurb: "30% harder on buildings a rank." },
  leanmuscle: { name: "Lean muscle", emoji: "🏃", kind: "wolf", tier: 3, max: 3, effect: { type: "passive", speed: 0.06, dmg: 0.05 }, blurb: "6% quicker and 5% harder bites a rank." },
  pounce: { name: "Pounce", emoji: "🐺", kind: "wolf", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "dash", dist: [5, 5, 6], bite: 1.6, stun: [0.5, 0.7, 0.9] }, blurb: "Leap up to 5–6 tiles and bite: 160% damage, stunning." },
  bounce: { name: "Bouncing bite", emoji: "🦷", kind: "wolf", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "bounce", hops: [3, 4, 5], dmg: [70, 95, 125], range: 3, vsBuild: 1.5, shot: "bite" }, blurb: "A bite that bounces to 3/4/5 more enemies or buildings: 70/95/125 each." },
  howl: { name: "Howl", emoji: "🌕", kind: "wolf", tier: 2, max: 3, cd: [22, 20, 18], effect: { type: "team", r: 8, dur: 6, dmg: [0.3, 0.4, 0.5] }, blurb: "Everyone on your side within 8 tiles hits 30/40/50% harder for 6 s." },
  frenzy: { name: "Frenzy", emoji: "🌀", kind: "wolf", tier: 2, max: 3, cd: [16, 15, 14], effect: { type: "buff", dur: [5, 5, 6], haste: [1.5, 1.65, 1.8] }, blurb: "Bite 50/65/80% faster for 5–6 s." },
  cleave: { name: "Cleave", emoji: "⚔️", kind: "wolf", tier: 2, max: 3, effect: { type: "passive", cleave: 0.4 }, blurb: "Every bite also hits everything right round what you bite (40/80/100%): fences fall in rows." },
  pack: { name: "Call the pack", emoji: "🐾", kind: "wolf", tier: 3, max: 3, cd: [30, 28, 26], effect: { type: "summon", n: [2, 3, 4], dur: 20 }, blurb: "2/3/4 wolf cubs fight beside you for 20 s." },
  whirl: { name: "Whirl", emoji: "🌪️", kind: "wolf", tier: 3, max: 3, cd: [10, 9, 8], effect: { type: "nova", r: [2.5, 3, 3.5], dmg: [120, 170, 230], vsBuild: 3 }, blurb: "Spin and snap at everything within 2½–3½ tiles: 120/170/230, three times as much to buildings." },
  bloodlust: { name: "Bloodlust", emoji: "🩸", kind: "wolf", tier: 3, max: 3, effect: { type: "passive", lifesteal: 0.09 }, blurb: "Heal by 9% of the damage you do a rank." },
  // Bear: tough, slow, heals itself, wrecks buildings.
  hibernate: { name: "Hibernate", emoji: "💤", kind: "bear", tier: 1, max: 3, cd: [24, 22, 20], effect: { type: "heal", pct: [0.4, 0.55, 0.7], over: 4, guard: [0.6, 0.55, 0.5] }, blurb: "Curl up: heal 40/55/70% of your health over 4 s, taking 40–50% less damage meanwhile." },
  thickfat: { name: "Thick fat", emoji: "🍖", kind: "bear", tier: 1, max: 3, effect: { type: "passive", hp: 0.1, regen: 3 }, blurb: "10% more health and heal 3 more a second, a rank." },
  honeyfeast: { name: "Honey feast", emoji: "🍯", kind: "bear", tier: 2, max: 3, cd: [16, 15, 14], effect: { type: "heal", pct: [0.25, 0.35, 0.45], over: 0.5 }, blurb: "Gulp down honey: heal 25/35/45% of your health at once." },
  heavypaws: { name: "Heavy paws", emoji: "🦾", kind: "bear", tier: 3, max: 3, effect: { type: "passive", dmg: 0.09 }, blurb: "9% harder swipes a rank." },
  smash: { name: "Smashing blows", emoji: "🔨", kind: "bear", tier: 3, max: 3, effect: { type: "passive", vsBuild: 0.4 }, blurb: "40% harder on buildings a rank." },
  shockwave: { name: "Shockwave", emoji: "💥", kind: "bear", tier: 2, max: 3, cd: [12, 11, 10], effect: { type: "nova", r: [2.5, 3, 3.5], dmg: [80, 120, 160], vsBuild: 3 }, blurb: "Slam the ground: 80/120/160 damage to everything within 2½/3/3½ tiles, three times as much to fences and farms." },
  maul: { name: "Maul", emoji: "🐾", kind: "bear", tier: 1, max: 3, cd: [9, 8, 7], effect: { type: "maul", mult: [2.5, 2.8, 3.1], stun: 1.2 }, blurb: "Your next swipe does 2½–3 times the damage and stuns." },
  charge: { name: "Charge", emoji: "🐃", kind: "bear", tier: 1, max: 3, cd: [12, 11, 10], effect: { type: "dash", dist: [7, 8, 9], dmg: [120, 160, 200], breaks: [250, 350, 450] }, blurb: "Charge 7–9 tiles, smashing through fences and farms (250/350/450 damage) and knocking enemies aside (120/160/200)." },
  roar: { name: "Roar", emoji: "📢", kind: "bear", tier: 2, max: 3, cd: [22, 20, 18], effect: { type: "nova", r: [3.5, 3.5, 4], dmg: [40, 60, 80], stun: [1, 1.2, 1.4], guard: 4 }, blurb: "Stun everything within 3½–4 tiles for 1–1½ s, and take 40% less damage for 4 s." },
  quake: { name: "Earthquake", emoji: "🌍", kind: "bear", tier: 2, max: 3, cd: [18, 17, 16], effect: { type: "quake", r: [4, 5, 6], dmgBuild: [350, 500, 700], dmgUnit: [100, 140, 180] }, blurb: "Shake the ground: every enemy building within 4/5/6 tiles takes 350/500/700, everyone 100/140/180 and slowed." },
  ironfur: { name: "Iron fur", emoji: "🛡️", kind: "bear", tier: 2, max: 3, effect: { type: "passive", armor: 0.07, regen: 2 }, blurb: "Shrug off 7% more of every hit, and heal 2 more a second, a rank." },
  boulder: { name: "Boulder throw", emoji: "🪨", kind: "bear", tier: 3, max: 3, cd: [10, 9, 8], effect: { type: "line", len: 9, dmg: [160, 220, 290], vsBuild: 2 }, blurb: "Hurl a boulder 9 tiles, through everything in its way: 160/220/290, twice that to buildings." },
  demolish: { name: "Demolisher", emoji: "🏚️", kind: "bear", tier: 3, max: 3, effect: { type: "passive", vsBuild: 0.46 }, blurb: "46% harder on buildings a rank." },
  rampage: { name: "Rampage", emoji: "😤", kind: "bear", tier: 3, max: 3, cd: [25, 23, 21], effect: { type: "buff", dur: [6, 6, 7], dmg: [1.4, 1.5, 1.6], guard: [0.7, 0.7, 0.65] }, blurb: "For 6–7 s: 40/50/60% harder hits and 30–35% less damage taken." },
  // Dragon: fire from afar, flight, burning ground.
  glide: { name: "Glide", emoji: "🪂", kind: "dragon", tier: 1, max: 3, cd: [12, 11, 10], effect: { type: "buff", dur: [3, 3.5, 4], speed: [1.5, 1.6, 1.7], dmg: [1.1, 1.15, 1.2] }, blurb: "Glide 50–70% faster for 3–4 s, your fire 10–20% hotter." },
  kindle: { name: "Kindle", emoji: "🕯️", kind: "dragon", tier: 1, max: 3, cd: [20, 18, 16], effect: { type: "heal", pct: [0.25, 0.35, 0.45] }, blurb: "Stoke your inner fire: heal 25/35/45% of your health over 3 s." },
  searing: { name: "Searing", emoji: "♨️", kind: "dragon", tier: 2, max: 3, effect: { type: "passive", burn: 6 }, blurb: "Everything you breathe on burns 6 a second more a rank." },
  tailsweep: { name: "Tail sweep", emoji: "🦎", kind: "dragon", tier: 2, max: 3, cd: [11, 10, 9], effect: { type: "nova", r: [3, 3, 3.5], dmg: [70, 100, 140], vsBuild: 2, stun: [0.4, 0.5, 0.6] }, blurb: "Sweep your tail round: 70/100/140 to everything within 3–3½ tiles, twice to buildings, and a short stun." },
  melt: { name: "Melt", emoji: "🫠", kind: "dragon", tier: 3, max: 3, effect: { type: "passive", vsBuild: 0.35 }, blurb: "35% harder on buildings a rank." },
  wyrmfury: { name: "Wyrm fury", emoji: "🌡️", kind: "dragon", tier: 3, max: 3, effect: { type: "passive", dmg: 0.09 }, blurb: "9% hotter fire a rank." },
  breath: { name: "Fire breath", emoji: "🔥", kind: "dragon", tier: 1, max: 3, cd: [8, 7, 6], effect: { type: "cone", len: 5.5, dmg: [110, 160, 220], vsBuild: 1.5 }, blurb: "A cone of fire 5½ tiles long: 110/160/220." },
  soar: { name: "Soar", emoji: "🪽", kind: "dragon", tier: 1, max: 3, cd: [16, 14, 12], effect: { type: "dash", dist: [7, 7, 8], fly: true }, blurb: "Fly 7–8 tiles over anything; nothing can strike you in the air." },
  chain: { name: "Chain flame", emoji: "⛓️", kind: "dragon", tier: 2, max: 3, cd: [10, 9, 8], effect: { type: "bounce", hops: [4, 5, 6], dmg: [90, 120, 150], range: 3.5, vsBuild: 1.5, shot: "fire" }, blurb: "A fireball that bounces between 4/5/6 enemies and buildings: 90/120/150 each." },
  meteor: { name: "Meteor", emoji: "☄️", kind: "dragon", tier: 2, max: 3, cd: [18, 17, 16], effect: { type: "rain", ahead: 6, r: 3, dmg: [260, 360, 480], delay: 1, vsBuild: 2 }, blurb: "Call down a meteor 6 tiles ahead: 260/360/480 within 3 tiles, twice that to buildings." },
  scales: { name: "Wyrm scales", emoji: "🐉", kind: "dragon", tier: 2, max: 3, effect: { type: "passive", hp: 0.11 }, blurb: "11% more health a rank." },
  inferno: { name: "Inferno", emoji: "🌋", kind: "dragon", tier: 3, max: 3, effect: { type: "passive", splash: 0.5, burn: 12 }, blurb: "Your fire splashes half a tile wider and leaves the ground burning a rank." },
  firestorm: { name: "Firestorm", emoji: "🔥", kind: "dragon", tier: 3, max: 3, cd: [25, 23, 21], effect: { type: "zone", r: 4, dps: [50, 70, 95], dur: 5, vsBuild: 2 }, blurb: "Set the ground within 4 tiles ablaze for 5 s: 50/70/95 a second, double to buildings." },
  gust: { name: "Wing gust", emoji: "🌬️", kind: "dragon", tier: 3, max: 3, cd: [12, 11, 10], effect: { type: "nova", r: [3, 3.5, 4], dmg: [90, 130, 170], vsBuild: 4, stun: [0.5, 0.6, 0.7] }, blurb: "Beat your wings: 90/130/170 to everything within 3–4 tiles, four times as much to fences and farms, and a short stun." },
  // Cheetah: speed and big bites, little to fall back on.
  sprint: { name: "Sprint", emoji: "💨", kind: "cheetah", tier: 1, max: 3, cd: [11, 10, 9], effect: { type: "buff", dur: [3, 3.5, 4], speed: [1.9, 2.1, 2.3] }, blurb: "Run 90/110/130% faster for 3–4 s." },
  lunge: { name: "Lunge", emoji: "🐆", kind: "cheetah", tier: 1, max: 3, cd: [8, 7, 6], effect: { type: "dash", dist: [5, 6, 7], bite: 1.9, stun: [0.3, 0.4, 0.5] }, blurb: "Spring up to 5–7 tiles and bite: 190% damage, and a short stun." },
  groom: { name: "Groom", emoji: "👅", kind: "cheetah", tier: 1, max: 3, cd: [20, 18, 16], effect: { type: "heal", pct: [0.2, 0.28, 0.36] }, blurb: "Heal 20/28/36% of your health over 3 s." },
  swiftpaws: { name: "Swift paws", emoji: "🐾", kind: "cheetah", tier: 1, max: 3, effect: { type: "passive", speed: 0.05, crit: 0.03 }, blurb: "5% quicker and a 3% better chance of a double bite a rank." },
  flurry: { name: "Claw flurry", emoji: "🌀", kind: "cheetah", tier: 2, max: 3, cd: [15, 14, 13], effect: { type: "buff", dur: [4, 4.5, 5], haste: [1.6, 1.8, 2] }, blurb: "Strike 60/80/100% faster for 4–5 s." },
  killbite: { name: "Killing bite", emoji: "🦷", kind: "cheetah", tier: 2, max: 3, cd: [9, 8, 7], effect: { type: "maul", mult: [2.6, 3, 3.4], stun: 0.6 }, blurb: "Your next bite does 2.6–3.4 times the damage and stuns." },
  predator: { name: "Predator", emoji: "🎯", kind: "cheetah", tier: 2, max: 3, effect: { type: "passive", crit: 0.08 }, blurb: "An 8% better chance of a double bite a rank." },
  blur: { name: "Blur", emoji: "👤", kind: "cheetah", tier: 2, max: 3, cd: [16, 15, 14], effect: { type: "buff", dur: [2, 2.5, 3], speed: [1.4, 1.5, 1.6], guard: [0.55, 0.5, 0.45] }, blurb: "Too quick to hit: take 45–55% less damage and run 40–60% faster for 2–3 s." },
  blitz: { name: "Blitz", emoji: "⚡", kind: "cheetah", tier: 3, max: 3, cd: [14, 13, 12], effect: { type: "dash", dist: [9, 10, 11], dmg: [160, 220, 290] }, blurb: "Tear 9–11 tiles in a line, knocking everything in the way aside: 160/220/290." },
  rend: { name: "Rend", emoji: "🩸", kind: "cheetah", tier: 3, max: 3, cd: [9, 8, 7], effect: { type: "bounce", hops: [2, 3, 4], dmg: [100, 140, 180], range: 3, shot: "claw" }, blurb: "A raking strike that leaps to 2/3/4 more enemies: 100/140/180 each." },
  apex: { name: "Apex hunter", emoji: "👑", kind: "cheetah", tier: 3, max: 3, effect: { type: "passive", dmg: 0.09 }, blurb: "9% harder bites a rank." },
  stamina: { name: "Stamina", emoji: "🫀", kind: "cheetah", tier: 3, max: 3, effect: { type: "passive", hp: 0.06, lifesteal: 0.05 }, blurb: "6% more health, and heal by 5% of the damage you do, a rank." },
  // Orangutan: trees, vines and towers, hardly a fighter itself.
  seedtree: { name: "Calling tree", emoji: "🌳", kind: "orangutan", tier: 1, max: 3, cd: [16, 14, 12], effect: { type: "plant", trees: 1, hp: [350, 450, 550], every: 6, n: [1, 2, 3], dur: [18, 20, 22] }, blurb: "Plant a tree ahead that calls out 1/2/3 monkeys every 6 s for 18–22 s (every third a banana monkey); they run to your troop." },
  vinewrap: { name: "Vine wrap", emoji: "🌿", kind: "orangutan", tier: 1, max: 3, cd: [10, 9, 8], effect: { type: "vines", range: 7, dmg: [40, 60, 80], root: [0.6, 0.8, 1], slow: [3, 3.5, 4] }, blurb: "Wrap the nearest enemy hero within 7 tiles in vines: 40/60/80, held fast for ½–1 s, then slowed for 3–4 s." },
  banana: { name: "Banana", emoji: "🍌", kind: "orangutan", tier: 1, max: 3, cd: [18, 16, 14], effect: { type: "heal", pct: [0.25, 0.35, 0.45] }, blurb: "Eat a banana: heal 25/35/45% of your health over 3 s." },
  longarms: { name: "Long arms", emoji: "🦾", kind: "orangutan", tier: 1, max: 3, effect: { type: "passive", hp: 0.07, speed: 0.04 }, blurb: "7% more health and 4% quicker a rank." },
  mend: { name: "Mend", emoji: "🔧", kind: "orangutan", tier: 2, max: 3, cd: [18, 16, 14], effect: { type: "mend", r: 6, pct: [0.2, 0.27, 0.34] }, blurb: "Mend every tower and building of your side within 6 tiles by 20/27/34% of its health." },
  junglecall: { name: "Jungle call", emoji: "📯", kind: "orangutan", tier: 2, max: 3, cd: [20, 18, 16], effect: { type: "team", r: 10, dur: 6, dmg: [0.3, 0.45, 0.6] }, blurb: "Everything of your side within 10 tiles (your troop too) hits 30/45/60% harder for 6 s." },
  grove: { name: "Grove keeper", emoji: "🌲", kind: "orangutan", tier: 2, max: 3, effect: { type: "passive", regen: 2 }, blurb: "Your trees stand 25% longer with 25% more health, and you heal 2 more a second, a rank." },
  canopy: { name: "Canopy", emoji: "🍃", kind: "orangutan", tier: 2, max: 3, effect: { type: "passive", armor: 0.06, regen: 2 }, blurb: "Shrug off 6% more of every hit and heal 2 more a second, a rank." },
  strangle: { name: "Strangling vines", emoji: "🪢", kind: "orangutan", tier: 3, max: 3, cd: [20, 18, 16], effect: { type: "nova", r: [3.5, 4, 4.5], dmg: [80, 120, 160], stun: [0.8, 1, 1.2], slow: 3 }, blurb: "Vines burst up all round you: 80/120/160 to everything within 3½–4½ tiles, held fast ¾–1 s, then slowed." },
  ancient: { name: "Ancient tree", emoji: "🌴", kind: "orangutan", tier: 3, max: 3, cd: [34, 30, 26], effect: { type: "plant", trees: 1, hp: [900, 1200, 1500], every: 9, n: [1, 1, 2], dur: [24, 28, 32], call: "ape" }, blurb: "Plant an ancient tree that calls out an ape (two at rank 3) every 9 s for 24–32 s: big, tough and hard on buildings." },
  jungle: { name: "Jungle", emoji: "🌴", kind: "orangutan", tier: 3, max: 3, cd: [28, 25, 22], effect: { type: "plant", trees: 3, hp: [300, 380, 460], every: 7, n: [1, 1, 2], dur: [16, 18, 20] }, blurb: "A ring of three calling trees round you, each calling 1/1/2 monkeys every 7 s for 16–20 s." },
  thicket: { name: "Thicket", emoji: "🌾", kind: "orangutan", tier: 3, max: 3, effect: { type: "passive", hp: 0.08, armor: 0.04 }, blurb: "8% more health and shrug off 4% more of every hit a rank." },
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const skillsFor = (kind: HeroKind): SkillId[] => (kind === "sheep" ? [] : SKILL_IDS.filter((s) => SKILLS[s].kind === "any" || SKILLS[s].kind === kind).sort((p, q) => SKILLS[p].tier - SKILLS[q].tier));
export const isActive = (s: SkillId) => SKILLS[s].effect.type !== "passive";

// --- Maps ----------------------------------------------------------------------------------------

export type BattleMapId = "valley" | "bridges" | "pass" | "rift" | "sky" | "crater" | "serpent" | "crossroads" | "highlands" | "archipelago" | "rainbow" | "lair" | "spiral" | "caverns" | "moat";

/** What an objective's gates look like, open: rainbow bridges, cooled lava, stone stairs, crystal tunnels or drawbridges. */
export type GateLook = "rainbow" | "crust" | "stairs" | "tunnel" | "planks";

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
  wild: "woods" | "lava" | "snowfield" | "sky" | "sea";
  river?: { path: [number, number][]; wide: number; fords: number[]; planks: number[]; lava?: boolean };
  /** Castles to take (pairs, one on each half) and whether there's a shrine near the middle. */
  castles: CastleKind[];
  shrine: boolean;
  /** How hilly (0 flat … 1 very). */
  hills: number;
  /** Objectives: where each stands (its top-left tile; a pair mirror each other, one alone stands in the middle). */
  switches?: { kind: CastleKind; at: [number, number] }[];
  /** Each objective's gates: lines (tile centres) three tiles wide, on Team Sun's half's objective; each is copied, turned round the middle, for the objective there. */
  gates?: { from: [number, number]; to: [number, number]; sw: number }[];
  gateLook?: GateLook;
  /** A hand-made shape over the usual ground: the mountain's spiral, the lair's moat and channels, the caverns' rock, the lake. */
  shape?: "rainbow" | "lair" | "spiral" | "caverns" | "moat";
}

/** The spiral mountain: the middle of Spiral Peak, its terraces (outer edge of each, from the summit out) and how high each stands. */
export const SPIRAL = { cx: 90.5, cy: 90.5, edges: [6, 15, 24, 33, 42] };

/** The high road up Spiral Peak: from Team Sun's core round the mountain, a terrace higher each quarter turn, to the summit, and down the same way turned round to Team Moon's. */
function spiralLane(): [number, number][] {
  const { cx, cy, edges } = SPIRAL;
  const at = (r: number, deg: number): [number, number] => [Math.round((cx + r * Math.cos((deg * Math.PI) / 180)) * 10) / 10, Math.round((cy + r * Math.sin((deg * Math.PI) / 180)) * 10) / 10];
  const half: [number, number][] = [[22, 159], at(edges[4] + 4, 135)];
  // Terrace by terrace (outermost first), a quarter turn each, then in to the next.
  let deg = 135;
  for (let ring = 4; ring >= 1; ring--) {
    const r = (edges[ring] + edges[ring - 1]) / 2;
    for (let k = 0; k <= 9; k++) half.push(at(r, deg - k * 10));
    deg -= 90;
  }
  half.push(at(3, deg));
  half.push([cx, cy]);
  const back = half
    .slice(0, -1)
    .reverse()
    .map(([x, y]) => [Math.round((181 - x) * 10) / 10, Math.round((181 - y) * 10) / 10] as [number, number]);
  return [...half, ...back];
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
    castles: ["keep"],
    shrine: false,
    hills: 0.35,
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
    castles: ["range"],
    shrine: false,
    hills: 0.3,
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
    castles: ["forge"],
    shrine: false,
    hills: 0.7,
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
    castles: ["forge"],
    shrine: false,
    hills: 0.35,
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
    castles: ["range"],
    shrine: false,
    hills: 0.25,
  },
  crater: {
    name: "Crater Lake",
    emoji: "🌊",
    terrain: "coast",
    w: 200,
    h: 200,
    blurb: "A great lake in an old crater: main lanes round each shore and a long bridge straight over, side trails through the woods, castles on both shores and a shrine by the water.",
    lanes: [bowed([24, 100], [176, 100], -62, 4), [[24, 100], [176, 100]], bowed([24, 100], [176, 100], 62, 4)],
    laneNames: ["north shore", "the bridge", "south shore"],
    laneWide: 7,
    sides: [-86, -34, 34, 86].map((bow) => bowed([24, 100], [176, 100], bow, 5)),
    wild: "woods",
    river: { path: [[100, 72], [100, 128]], wide: 46, fords: [], planks: [0.5] },
    castles: ["keep", "range"],
    shrine: true,
    hills: 0.5,
  },
  serpent: {
    name: "Serpent Canyon",
    emoji: "🐍",
    terrain: "summit",
    w: 260,
    h: 110,
    blurb: "Two main lanes snaking through a long canyon, crossing in the middle at a shrine; terraces of high ground all along, and a castle of each kind to fight over.",
    lanes: [
      [
        [20, 55],
        [50, 18],
        [95, 18],
        [130, 55],
        [165, 92],
        [210, 92],
        [240, 55],
      ],
      [
        [20, 55],
        [50, 92],
        [95, 92],
        [130, 55],
        [165, 18],
        [210, 18],
        [240, 55],
      ],
    ],
    laneNames: ["north", "south"],
    laneWide: 7,
    sides: [bowed([20, 55], [240, 55], 0, 10), bowed([20, 55], [240, 55], -46, 4), bowed([20, 55], [240, 55], 46, 4)],
    wild: "woods",
    castles: ["keep", "range", "forge"],
    shrine: true,
    hills: 0.8,
  },
  crossroads: {
    name: "Crossroads",
    emoji: "✚",
    terrain: "meadow",
    w: 220,
    h: 220,
    blurb: "Meadows and copses round a great crossroads in the middle, with a shrine at its heart: three main lanes, four side trails, and castles on every quarter.",
    lanes: [
      [
        [28, 110],
        [60, 36],
        [160, 36],
        [192, 110],
      ],
      [
        [28, 110],
        [192, 110],
      ],
      [
        [28, 110],
        [60, 184],
        [160, 184],
        [192, 110],
      ],
    ],
    laneNames: ["north", "middle", "south"],
    laneWide: 7,
    sides: [-50, -24, 24, 50].map((bow) => bowed([28, 110], [192, 110], bow, 8)),
    wild: "woods",
    castles: ["keep", "forge", "range"],
    shrine: true,
    hills: 0.5,
  },
  highlands: {
    name: "The Highlands",
    emoji: "⛰️",
    terrain: "goldmtn",
    w: 180,
    h: 260,
    blurb: "A tall map of hills and terraces with ramps up and down: the high ground shoots further, shots up the hill miss. Three lanes north to south, castles on the heights.",
    lanes: [
      [
        [90, 24],
        [30, 64],
        [30, 196],
        [90, 236],
      ],
      [
        [90, 24],
        [90, 236],
      ],
      [
        [90, 24],
        [150, 64],
        [150, 196],
        [90, 236],
      ],
    ],
    laneNames: ["west", "middle", "east"],
    laneWide: 7,
    sides: [-40, -20, 20, 40].map((bow) => bowed([90, 24], [90, 236], bow, 6)),
    wild: "woods",
    castles: ["keep", "range"],
    shrine: true,
    hills: 1,
  },
  archipelago: {
    name: "Archipelago",
    emoji: "🏝️",
    terrain: "islands",
    w: 240,
    h: 160,
    blurb: "Islands in a warm sea, the lanes long bridges between them: castles on the islands, a shrine in the middle, and dragons free to fly anywhere.",
    lanes: [
      [
        [24, 80],
        [60, 24],
        [180, 24],
        [216, 80],
      ],
      [
        [24, 80],
        [216, 80],
      ],
      [
        [24, 80],
        [60, 136],
        [180, 136],
        [216, 80],
      ],
    ],
    laneNames: ["north", "middle", "south"],
    laneWide: 7,
    sides: [-32, 32].map((bow) => bowed([24, 80], [216, 80], bow, 6)),
    wild: "sea",
    castles: ["keep", "forge"],
    shrine: true,
    hills: 0.8,
  },
  rainbow: {
    name: "Rainbow Road",
    emoji: "🌈",
    terrain: "rainbow",
    w: 200,
    h: 140,
    blurb: "Rainbow lanes arch over open sky between cloud islands. Take a 🔮 sky prism (north or south) and its rainbow bridges light up in your colour: short cuts that land behind both sides' middle towers, for your side only (the other side can't set foot on them).",
    lanes: [
      [
        [22, 70],
        [46, 24],
        [154, 24],
        [178, 70],
      ],
      [
        [22, 70],
        [178, 70],
      ],
      [
        [22, 70],
        [46, 116],
        [154, 116],
        [178, 70],
      ],
    ],
    laneNames: ["north arc", "middle", "south arc"],
    laneWide: 7,
    sides: [-18, 18].map((bow) => bowed([22, 70], [178, 70], bow, 3)),
    wild: "sky",
    castles: [],
    shrine: false,
    hills: 0,
    switches: [
      { kind: "prism", at: [99, 39] },
      { kind: "prism", at: [98, 98] },
    ],
    gates: [
      { from: [100.5, 40.5], to: [44, 70], sw: 0 },
      { from: [100.5, 40.5], to: [156, 70], sw: 0 },
    ],
    gateLook: "rainbow",
    shape: "rainbow",
  },
  lair: {
    name: "Dragon's Lair",
    emoji: "🐉",
    terrain: "lair",
    w: 171,
    h: 171,
    blurb: "Two lanes round the edges of a dragon's den, and a hoard of gold in the middle ringed by a lava moat. Ring the 🐲 dragon's gong on the hoard and the lava channels cool into causeways straight to both bases, for your side only.",
    lanes: [
      [
        [20, 151],
        [20, 30],
        [30, 20],
        [151, 20],
      ],
      [
        [20, 151],
        [141, 151],
        [151, 141],
        [151, 20],
      ],
    ],
    laneNames: ["north-west", "south-east"],
    laneWide: 7,
    sides: [-62, -34, 34, 62].map((bow) => bowed([20, 151], [151, 20], bow, 4)),
    wild: "lava",
    castles: ["forge"],
    shrine: false,
    hills: 0.3,
    switches: [{ kind: "gong", at: [84, 84] }],
    gates: [{ from: [77, 94], to: [31, 140], sw: 0 }],
    gateLook: "crust",
    shape: "lair",
  },
  spiral: {
    name: "Spiral Peak",
    emoji: "🏔️",
    terrain: "summit",
    w: 181,
    h: 181,
    blurb: "A mountain in the middle, five terraces high: the high road curls round it, a terrace up every quarter turn, over the summit and down the other side; two lanes go round the foot. Light the 🔥 summit beacon and the goat stairs open straight down two faces, for your side only. From up high you shoot further.",
    lanes: [
      [
        [22, 159],
        [22, 32],
        [32, 22],
        [159, 22],
      ],
      spiralLane(),
      [
        [22, 159],
        [149, 159],
        [159, 149],
        [159, 22],
      ],
    ],
    laneNames: ["north-west", "the high road", "south-east"],
    laneWide: 7,
    sides: [-52, 52].map((bow) => bowed([22, 159], [159, 22], bow, 3)),
    wild: "woods",
    castles: ["keep"],
    shrine: false,
    hills: 0,
    switches: [{ kind: "beacon", at: [89, 89] }],
    gates: [{ from: [90.5, 95.5], to: [90.5, 134], sw: 0 }],
    gateLook: "stairs",
    shape: "spiral",
  },
  caverns: {
    name: "Crystal Caverns",
    emoji: "💎",
    terrain: "crystal",
    w: 200,
    h: 150,
    blurb: "Three lanes through dark caves lit by crystals. Take a 💎 crystal heart (north or south) and tunnels open through the rock to both bases' flanks, behind their towers, for your side only.",
    lanes: [
      [
        [22, 75],
        [48, 26],
        [152, 26],
        [178, 75],
      ],
      [
        [22, 75],
        [178, 75],
      ],
      [
        [22, 75],
        [48, 124],
        [152, 124],
        [178, 75],
      ],
    ],
    laneNames: ["north", "middle", "south"],
    laneWide: 7,
    sides: [-24, 24].map((bow) => bowed([22, 75], [178, 75], bow, 5)),
    wild: "woods",
    castles: ["range"],
    shrine: false,
    hills: 0.3,
    switches: [
      { kind: "heart", at: [98, 36] },
      { kind: "heart", at: [99, 111] },
    ],
    gates: [
      { from: [99.5, 37.5], to: [36.7, 64.7], sw: 0 },
      { from: [99.5, 37.5], to: [163.3, 64.7], sw: 0 },
    ],
    gateLook: "tunnel",
    shape: "caverns",
  },
  moat: {
    name: "Drawbridge Lake",
    emoji: "🏰",
    terrain: "river",
    w: 200,
    h: 150,
    blurb: "A wide lake down the middle, crossed by the three lanes' bridges and the side trails, with an island in the north and one in the south. Take an island's ⚙️ drawbridge winch and its drawbridges come down to both shores, for your side only.",
    lanes: [
      [
        [22, 75],
        [48, 26],
        [152, 26],
        [178, 75],
      ],
      [
        [22, 75],
        [178, 75],
      ],
      [
        [22, 75],
        [48, 124],
        [152, 124],
        [178, 75],
      ],
    ],
    laneNames: ["north", "middle", "south"],
    laneWide: 7,
    sides: [-26, 26].map((bow) => bowed([22, 75], [178, 75], bow, 3)),
    wild: "woods",
    river: { path: [[100, 2], [100, 148]], wide: 26, fords: [], planks: [] },
    castles: ["keep", "range"],
    shrine: false,
    hills: 0.3,
    switches: [
      { kind: "winch", at: [98, 58] },
      { kind: "winch", at: [99, 89] },
    ],
    gates: [
      { from: [99.5, 59.5], to: [85, 59.5], sw: 0 },
      { from: [99.5, 59.5], to: [115, 59.5], sw: 0 },
    ],
    gateLook: "planks",
    shape: "moat",
  },
};
export const BATTLE_MAP_IDS = Object.keys(BATTLE_MAPS) as BattleMapId[];

/**
 * Battle levels, played on your own for ☀️ Team Sun, each harder than the
 * last: more heroes against you and fewer with you. Winning one opens the
 * next.
 */
export interface BattleLevel {
  name: string;
  map: BattleMapId;
  /** Heroes on your side (you among them) and on theirs. */
  friends: number;
  foes: number;
  minutes: number;
  blurb: string;
}
export const BATTLE_LEVELS: readonly BattleLevel[] = [
  { name: "First Blood", map: "valley", friends: 5, foes: 2, minutes: 15, blurb: "Four friends with you against two: learn the lanes, the towers and the shop." },
  { name: "Bridge Battle", map: "bridges", friends: 5, foes: 3, minutes: 15, blurb: "Two lanes over a river, three heroes against your five." },
  { name: "Holding the Pass", map: "pass", friends: 4, foes: 3, minutes: 15, blurb: "One wide lane through the snow: four of you, three of them." },
  { name: "Over the Rainbow", map: "rainbow", friends: 4, foes: 4, minutes: 18, blurb: "Even sides on Rainbow Road. Take a 🔮 sky prism and its rainbow bridges carry your side past their towers." },
  { name: "Ember Rift", map: "rift", friends: 4, foes: 5, minutes: 18, blurb: "Lava between the lanes, and one more hero against you." },
  { name: "The Hoard", map: "lair", friends: 3, foes: 4, minutes: 18, blurb: "Three against four in the Dragon's Lair. Ring the 🐲 gong on the hoard and the lava cools into causeways to their base." },
  { name: "Sky Fortress", map: "sky", friends: 3, foes: 5, minutes: 20, blurb: "Cloud lanes over open sky: three of you against five." },
  { name: "Crystal Dark", map: "caverns", friends: 3, foes: 5, minutes: 20, blurb: "Three against five in the Crystal Caverns. A 💎 crystal heart opens tunnels to their flanks." },
  { name: "Crater Lake", map: "crater", friends: 3, foes: 6, minutes: 20, blurb: "Round the lake and over the bridge: three against six." },
  { name: "The Long Climb", map: "spiral", friends: 2, foes: 6, minutes: 20, blurb: "Two against six on Spiral Peak: the high road curls up the mountain and down. Light the 🔥 summit beacon to open the goat stairs." },
  { name: "Drawbridges", map: "moat", friends: 2, foes: 6, minutes: 20, blurb: "Two against six on Drawbridge Lake. Hold a ⚙️ winch and its drawbridges are yours." },
  { name: "Last Stand", map: "serpent", friends: 2, foes: 7, minutes: 20, blurb: "You and one friend against seven." },
];
/** High ground: from a hill you shoot further (per level up); shooting up a hill misses more often (per level). */
export const HILL_REACH = 1.5;
export const HILL_MISS = 0.25;

/** The base round each core (a clearing). */
export const BASE_R = 16;
/** Side lanes' width. */
export const SIDE_WIDE = 3;

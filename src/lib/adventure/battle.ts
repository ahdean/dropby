/**
 * Flock & Fangs: Battle. Two sides, ☀️ Team Sun and 🌙 Team Moon, each a
 * base at one end of a big map, in the spirit of lane battle games (but all
 * our own). Either side can field sheep and hunters (wolves, bears and
 * dragons), up to five heroes a side; the computer plays everyone nobody
 * does. Each base has a core, a pen down each main lane that sends out a
 * wave of fighters every half minute (and now and then a little squad down
 * the side lanes), towers down each main lane (stronger the nearer the
 * core), and a fountain. Knock down the other side's core to win.
 *
 * Two kinds of money. 🏆 Trophies come from knocking out fighters and heroes
 * (and towers): they buy items. 💰 Gold comes in slowly, from money farms,
 * from gold lying about the map and from knocking down the other side's
 * money farms and towers: sheep build with it (hay fences are free; money
 * farms earn more; towers shoot, catapults batter buildings), and hunters
 * buy powerups that smash farms by the dozen.
 *
 * Sheep get their strength from what they hold: things that attack by
 * themselves (a sling, a bell, bees, a lightning rod, fire, frost, a
 * crossbow, a star wand, a boomerang, a thorn coat), on top of their own
 * flicked pebbles. Hunters level up to 20 and spend a point a level on a
 * tree of skills (bouncing bites, slams, charges, earthquakes, meteors, fire
 * storms…) used with the number keys; and they hit sheep very hard. Every
 * hero has six item slots, and treasures that make it much stronger.
 *
 * The wild: camps of foxes, badgers and stags off the lanes, worth trophies
 * to whoever clears them, and now and then Old Tusk, a great mammoth in the
 * middle of the map worth a lot more. Wild animals are a third side
 * (NEUTRAL): they leave everyone be till someone picks a fight.
 *
 * The numbers are in battle-data.ts; the screen is
 * components/adventure/BattleGame.tsx.
 */

import { GROUND, type Dir, type Terrain } from "./flock";
import {
  BASE_R,
  BATTLE_MAPS,
  BEES,
  BELL,
  BOOMERANG,
  BUILDS,
  BUILD_IDS,
  COAT,
  CROSSBOW,
  FLASK,
  FROST,
  BOOTS,
  BOSS_AGAIN,
  BOSS_FIRST,
  BOSS_GOLD,
  BOSS_NEAR_TROPHIES,
  BOSS_SIDE_TROPHIES,
  CAMP_FIRST,
  CAMP_KINDS,
  CAMP_RESPAWN,
  CLAW,
  CROOK,
  CROWN,
  DEED_FARMS,
  EYE,
  AEGIS,
  CASTLES,
  CASTLE_GOLD,
  CASTLE_TROPHIES,
  GARRISON_TOWERS,
  HILL_MISS,
  HILL_REACH,
  RECRUIT_EVERY,
  SHRINE,
  SHEEP_SHOTS,
  SPELL_VS_SHEEP,
  BEAST_FIRST,
  BEAST_GOLD,
  BEAST_KINDS,
  BEAST_RESPAWN,
  BOLAS,
  HONEY,
  LANTERN,
  MAGNET,
  MIRROR,
  PHOENIX,
  SEEDS,
  STORMHAMMER,
  COMET,
  DRAGONFANG,
  FARM_ZONES,
  PIPES,
  REGEN,
  STORMCLOAK,
  SUNHEART,
  FLEECE,
  GREAT_WAVE,
  HEART,
  HELD_IDS,
  HUNTER_MAX_LEVEL,
  ITEM_SLOTS,
  LEASH,
  CASTLE_LOCK,
  ITEM_IDS,
  TECH_IDS,
  POWERUP_IDS,
  BLINK,
  DECOY,
  DEFENCES,
  SHELL,
  VANISH,
  type DefenceId,
  WILD_MEND_AFTER,
  NEUTRAL,
  PAINTS,
  PAINT_IDS,
  HUNTER_VS_SHEEP,
  ITEMS,
  LEVEL_DMG,
  LEVEL_HP,
  MONEY_MAX,
  MOON,
  POUCH_MAX,
  POWERUPS,
  ROD,
  SHOT_KINDS,
  SIDE_MAX,
  STRUCT_TARGETS,
  SIDE_NAME,
  SIDE_WIDE,
  SKILLS,
  SLING,
  SLOTS,
  STRUCT_NAME,
  STRUCT_STATS,
  SUN,
  TECH,
  TIER,
  TIER_LEVEL,
  TIER_SPENT,
  TOWER_LEVELS,
  TOWER_LEVEL_DMG,
  TOWER_LEVEL_HP,
  TOWER_MAX,
  UNITS,
  WALL_MAX,
  WAND,
  WAVE,
  SPIRAL,
  SWING,
  TROOP,
  TROOP_KINDS,
  OASIS,
  APE_VS_HEROES,
  isActive,
  isSwitch,
  isHunterKind,
  towerUpCost,
  xpToNext,
  type BattleMapDef,
  type BattleMapId,
  type BuildChoice,
  type BuildId,
  type BuildingKind,
  type CastleKind,
  type Effect,
  type HeroKind,
  type HunterKind,
  type ItemId,
  type ItemStats,
  type MinionKind,
  type PaintId,
  type PowerupId,
  type ShotKind,
  type SkillId,
  type Side,
  type StructKind,
  type Team,
  type TechId,
  type UnitKind,
  type WildKind,
} from "./battle-data";

export * from "./battle-data";

// --- Timing and money ----------------------------------------------------------------------------

/** The first wave, then one every this many seconds. */
/** The first waves set out after this long: time to shop. */
export const WAVE_FIRST = 20;
export const WAVE_EVERY = 30;
export const WAVE_GROWTH = 0.06;
export const WAVE_MOST = 3.2;
/** A lane's waves are this much stronger once the other side's pen there has fallen. */
export const MEGA = 1.5;
/** Each of the other side's folds down: your fighters this much stronger, in every lane. */
export const FOLD_BOOST = 0.25;
export const START_GOLD = 150;
export const START_TROPHIES = 10;
/** Every hero's own gold a second. */
export const GOLD_RATE = 1;
/** Heroes this near a fallen enemy share its trophies (and hunters its experience). */
export const SHARE_R = 10;
export const KILL_TROPHIES = 12;
export const ASSIST_TROPHIES = 5;
/** Every hero on a side when it knocks down one of the other side's towers or pens. */
export const STRUCT_GOLD = 100;
export const STRUCT_TROPHIES = 6;
/** Within this of your own fountain, you can shop. */
export const SHOP_R = 12;
export const FOUNTAIN_R = 5;
export const RECALL_TIME = 3;
export const respawnTime = (t: number) => Math.round(5 + Math.min(30, (t / 60) * 1.5));
export const BUILD_WAIT = 0.3;
export const TAP_GAP = 0.45;
/** Nobody builds this near the other side's fountain. */
export const FOUNTAIN_CLEAR = FOUNTAIN_R + 1;
/** A base building's damage from a hero with none of its fighters near, times. */
export const GUARDED = 0.25;
/** Gold lying about: a new nugget this often (up to a number set by the map's size). */
export const DROP_EVERY = 5;
const AGGRO = 5;
/** A sheep's own move (Space): a quick dash that halves the damage it takes for a second. */
export const SCATTER = { name: "Scatter", emoji: "💨", cd: 12, blurb: "Dash off quickly, taking half damage for a second." };

// --- The state of a game -------------------------------------------------------------------------

export interface Pt {
  x: number;
  y: number;
}

/** A lane as a line of points half a tile apart, each with its distance from Team Sun's core. */
export interface LanePath {
  pts: Pt[];
  len: number[];
  total: number;
  /** A main lane (towers, pens, full waves); otherwise a side lane. */
  main: boolean;
  half: number;
}

export interface Buff {
  mult: number;
  until: number;
}

/** What a hero's level, items and skills add up to. */
export interface HeroStats {
  dmg: number;
  armor: number;
  lifesteal: number;
  vsBuild: number;
  cleave: number;
  splash: number;
  burn: number;
  haste: number;
  crit: number;
  cdr: number;
  speed: number;
  /** Healing a second (treasures). */
  regen: number;
  /** A sheep's held things: how much harder they hit, and how much sooner they're ready. */
  heldDmg: number;
  heldHaste: number;
  /** Skills: how much harder (comet horn). */
  skillDmg: number;
  /** Whatever hits it takes this much back (thorn coat, aegis fleece; the coat's only from up close). */
  reflect: number;
  /** A chance of a bite three times as hard (dragon fang). */
  crush: number;
  /** Gold a second more; a sheep's buildings' health, towers' damage and farms' gold, times; home this much sooner. */
  goldRate: number;
  buildHp: number;
  towerDmg: number;
  mineGold: number;
  recall: number;
}

export interface HeroState {
  /** Who plays it: "me" on your own, a person's id online, null the computer. */
  pilot: string | null;
  /** An orangutan's troop: where it gathers, from the orangutan (tiles). */
  troop: { x: number; y: number };
  name: string;
  gold: number;
  trophies: number;
  /** Gold and trophies earned in all (for the score). */
  earned: number;
  items: Partial<Record<ItemId, number>>;
  tech: Partial<Record<TechId, number>>;
  pouch: Partial<Record<PowerupId, number>>;
  itemReady: Partial<Record<ItemId, number>>;
  xp: number;
  level: number;
  /** Skill points not yet spent. */
  points: number;
  skills: Partial<Record<SkillId, number>>;
  /** Active skills on keys 1–6, in the order learned. */
  slots: SkillId[];
  ready: Partial<Record<SkillId, number>>;
  /** A sheep's Scatter. */
  moveReady: number;
  kills: number;
  deaths: number;
  assists: number;
  minions: number;
  structures: number;
  farmsBroken: number;
  respawnAt: number;
  speed: Buff;
  haste: Buff;
  power: Buff;
  guard: Buff;
  /** Healing a second, till when. */
  hot: Buff;
  maulUntil: number;
  maulMult: number;
  dodgeUntil: number;
  /** In the air (soaring): can't be struck till then. */
  soarUntil: number;
  /** A phoenix feather can bring it back again from then. */
  phoenixAt: number;
  /** A sheep's defences: hidden (ghost veil) till then; a tough skin (tortoise shell) till then, taking this much of each hit. */
  vanishUntil: number;
  shellUntil: number;
  shellMult: number;
  recallAt: number;
  /** Since when it's been in its own base, without a break (-1: it isn't): cooped up there long enough, the other side's fighters it knocks out earn it nothing. */
  homeSince: number;
  hitBy: Record<number, number>;
  aggroAt: number;
  force: number;
  forceUntil: number;
  buildReady: number;
  built: number;
  lane: number;
  stat: HeroStats;
  ai: HeroAI | null;
}

export interface BUnit {
  id: number;
  kind: UnitKind;
  /** A tree an orangutan planted: what it calls out, how many, how often, and how strong (its planter's level). */
  grow?: { call: "monkey" | "ape"; n: number; every: number; level: number };
  /** Its side: a team's, or the wild's (NEUTRAL). */
  team: Side;
  size: 1 | 2;
  x: number;
  y: number;
  px: number;
  py: number;
  movedAt: number;
  ready: number;
  fx: number;
  fy: number;
  hp: number;
  maxHp: number;
  dmg: number;
  nextAttack: number;
  struckAt: number;
  /** When it was last hurt (a wild animal only mends when it's been left alone a while). */
  hurtAt: number;
  target: number;
  retargetAt: number;
  lane: number;
  stunUntil: number;
  slowUntil: number;
  /** Howled at (or herded): hits harder till then. */
  buffUntil: number;
  buffMul: number;
  /** Called up by a hero (a summoned cub): its id, and when it goes. */
  owner: number;
  expires: number;
  /** A wild animal's camp (b.camps; -1: none) and the tile it goes back to (-1: none). */
  camp: number;
  /** A fighter's strength, times its kind's (waves grow; a fallen fold makes the other side's stronger). */
  power: number;
  /** A fighter's way into the other side's base: 0 head on, down its lane; 1–4 round to a flank of the core (b.flanks). */
  flank: number;
  home: number;
  dead: boolean;
  hero: HeroState | null;
}

export interface BBuilding {
  id: number;
  kind: BuildingKind;
  /** Its side (a castle no one holds yet: the wild's). */
  team: Side;
  x: number;
  y: number;
  size: number;
  hp: number;
  maxHp: number;
  lane: number;
  /** A base building's tier (TIER); a sheep's building: -1. */
  tier: number;
  /** The sheep (hero id) that built it; -1: a base building. */
  owner: number;
  spent: number;
  /** A tower's level (1–3). */
  level: number;
  /** A castle held: when it next sends out recruits. */
  recruitAt: number;
  /** A castle just taken: nobody can attack it (or take it back) till then. */
  lockedUntil: number;
  /** A sheep's tower's paint (null: none). */
  paint: PaintId | null;
  /** When it went up (the oldest fence goes first). */
  born: number;
  nextAttack: number;
  target: number;
  struckAt: number;
  dead: boolean;
}

export interface Shot {
  kind: ShotKind;
  team: Side;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  at: number;
  r?: number;
  /** For one hero's eyes only (trophies it earned): its id. */
  who?: number;
}

/** A wild camp: where it is, what lives there, and when it fills again. */
export interface Camp {
  x: number;
  y: number;
  kind: WildKind;
  /** Whose half of the map it's on. */
  half: Team;
  respawnAt: number;
  ids: number[];
}

/** Burning ground. */
export interface Zone {
  /** From a hunter's skill (it does less to sheep). */
  spell?: boolean;
  x: number;
  y: number;
  r: number;
  until: number;
  dps: number;
  vsBuild: number;
  team: Team;
  owner: number;
}

/** Something about to land: a meteor or a bomb. */
export interface Pending {
  spell?: boolean;
  at: number;
  x: number;
  y: number;
  r: number;
  dmg: number;
  vsBuild: number;
  team: Team;
  owner: number;
  /** A bomb smashes fences and farms outright. */
  smash: boolean;
}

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
  winner: Team | null;
  ground: Uint8Array;
  land: Uint8Array;
  laneOf: Int8Array;
  /** How far a tile is from the edge of the nearest lane (less than 0: on it). */
  laneDist: Float32Array;
  /** High ground: each tile's height (0 low … 2 high), and ramps (a ramp joins its height to the next). */
  height: Uint8Array;
  ramp: Uint8Array;
  bAt: Int32Array;
  lanes: LanePath[];
  /** How many of the lanes are main lanes (they come first). */
  mains: number;
  laneNames: string[];
  cores: [Pt, Pt];
  fountains: [Pt, Pt];
  units: BUnit[];
  buildings: Map<number, BBuilding>;
  nextId: number;
  /** Goes up when a building goes up or comes down. */
  wallVersion: number;
  wave: number;
  nextWave: number;
  /** Gold lying about: tile → how much. */
  drops: Map<number, number>;
  nextDrop: number;
  dropMax: number;
  zones: Zone[];
  pending: Pending[];
  shots: Shot[];
  events: BattleEvent[];
  kills: [number, number];
  camps: Camp[];
  /** Castles and shrines (ids), and how many shrines each side holds. */
  castles: number[];
  shrines: [number, number];
  /** Old Tusk: where it wakes (null: nowhere on this map), and when it next can. */
  boss: { spot: Pt | null; nextAt: number };
  taps: Record<string, { dir: Dir; id: number; t: number }>;
  /** The fighters' ways down each lane: [team][lane], how far each tile is from the other side's core. */
  fields: Float64Array[][];
  /** Each side's ways into the other's base round to the core's flanks (left and right, then further round), for fighters that don't come at it head on. */
  flanks: Float64Array[][];
  grid: number[][];
  gridW: number;
  byId: Map<number, BUnit>;
  /** Objectives' gates: which objective each tile's gate belongs to (-1: none). A gate is shut ground (sky, lava, rock, water) its objective's holder can walk. */
  gate: Int8Array;
  /** Which side holds each objective (-1: no one, its gates shut to all). */
  gateOwner: number[];
  /** The objectives (building ids), in the map's order. */
  switches: number[];
  /** Goes up whenever a gate opens or changes sides. */
  gateVersion: number;
}

export interface BattleOptions {
  map: BattleMapId;
  minutes: number;
  /** Every hero: what it is, its side, and who plays it ("me" on your own; a person's id online; null the computer). */
  heroes: { kind: HeroKind; team: Team; pilot: string | null; name?: string }[];
}

/** Anything for sale: items (trophies), know-how and powerups (gold). */
export type ShopId = ItemId | TechId | PowerupId;

/** What a person presses (a guest's screen sends it to the host). One-off presses are used up. */
export interface BattleInput {
  move: [number, number] | null;
  /** Build (a sheep) or go for (a hunter) this way, once. */
  act: Dir | null;
  build: BuildChoice;
  /** A move, once: a sheep's Scatter is 1; a hunter's skills are 1–6 (the keys). */
  ability: number;
  recall: boolean;
  buy: ShopId | null;
  /** Use a powerup, once. */
  use: PowerupId | null;
  /** Spend a skill point, once. */
  learn: SkillId | null;
  /** Sell an item back (half its trophies), once. */
  sell: ItemId | null;
  /** A sheep paints a tower this colour, once: the one it picked (tintAt), or the nearest of its own. */
  tint: PaintId | null;
  tintAt: number;
  /** Go for this (a unit's or building's id: a tap or click on it), once; -1: nothing new. */
  target: number;
}

export const noInput = (build: BuildChoice = "hay"): BattleInput => ({ move: null, act: null, build, ability: 0, recall: false, buy: null, use: null, learn: null, sell: null, tint: null, tintAt: -1, target: -1 });

interface HeroAI {
  input: BattleInput;
  thinkAt: number;
  field: Float64Array | null;
  fieldGoal: number;
  fieldAt: number;
  items: ItemId[];
  tech: TechId[];
  skills: SkillId[];
  style: "builder" | "fighter" | "siege" | "hunter";
  retreating: boolean;
  /** Where its money farms go, and since when it's been heading there. */
  farmAt: number;
  farmSince: number;
  /** No more farming till then (it couldn't get there). */
  farmRest: number;
  /** The wild animal it's gone after (-1: none), and since when. */
  prey: number;
  preySince: number;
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

/** Can something go from tile a to tile b (next to each other)? Same height, or a ramp at either end (or, hopping down, a wolf). */
function climbOk(b: Pick<Battle, "height" | "ramp">, a: number, c: number, hopDown = false): boolean {
  const ha = b.height[a];
  const hc = b.height[c];
  return ha === hc || b.ramp[a] === 1 || b.ramp[c] === 1 || (hopDown && ha > hc);
}
/** The same for something `size` tiles across stepping from (x, y) by (dx, dy). */
function climbFoot(b: Pick<Battle, "height" | "ramp" | "w" | "h">, x: number, y: number, dx: number, dy: number, size: number, hopDown = false): boolean {
  for (let yy = y; yy < y + size; yy++)
    for (let xx = x; xx < x + size; xx++) {
      const nx = xx + dx;
      const ny = yy + dy;
      if (nx < 0 || ny < 0 || nx >= b.w || ny >= b.h) continue;
      if (!climbOk(b, yy * b.w + xx, ny * b.w + nx, hopDown)) return false;
    }
  return true;
}
/** How high something stands (at its middle). */
export function heightOf(b: Pick<Battle, "height" | "w" | "h">, e: { x: number; y: number; size: number }): number {
  const x = Math.min(b.w - 1, Math.floor(e.x + e.size / 2 - 0.01));
  const y = Math.min(b.h - 1, Math.floor(e.y + e.size / 2 - 0.01));
  return b.height[y * b.w + x];
}
const DIRS: Dir[] = ["up", "left", "down", "right"];
const CELL = 8;

const idx = (b: Pick<Battle, "w">, x: number, y: number) => y * b.w + x;
const inside = (b: Pick<Battle, "w" | "h">, x: number, y: number) => x >= 0 && y >= 0 && x < b.w && y < b.h;
const blocksFoot = (g: number) => g === GROUND.water || g === GROUND.lava || g === GROUND.obstacle || g === GROUND.void;
/** Is the way shut here for this side? Sky, lava, rock and water shut everyone out, but an objective's gate lets the side holding it through. */
export const shutFor = (b: Pick<Battle, "land" | "gate" | "gateOwner">, k: number, team: Side) => b.land[k] === 1 && !(b.gate[k] >= 0 && b.gateOwner[b.gate[k]] === team);
/** How much high ground counts (the mountain's terraces go up to 5; more than 2 up counts as 2). */
const hillLift = (h: number) => Math.min(2, h);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const isUnit = (e: BUnit | BBuilding): e is BUnit => "hero" in e;
export const isHero = (u: BUnit): u is BUnit & { hero: HeroState } => u.hero !== null;
export const isSheepBuilt = (s: BBuilding) => s.owner >= 0;
export const isHunter = (u: BUnit) => u.hero !== null && isHunterKind(u.kind);
export const isWild = (u: { team: Side }) => u.team === NEUTRAL;
/** A hero's, fighter's or building's team (never the wild's). */
const tm = (u: { team: Side }): Team => (u.team === MOON ? MOON : SUN);
/** A wild animal minding its own business: nothing picks on it by itself (only on purpose). */
const idle = (e: BUnit | BBuilding) => isUnit(e) && e.team === NEUTRAL && e.target < 0;
const flies = (u: BUnit) => UNITS[u.kind].flies === true;
export const roleOf = (s: BBuilding) => (isSheepBuilt(s) ? BUILDS[s.kind as BuildId].role : null);

export const centre = (e: { x: number; y: number; size: number }): Pt => ({ x: e.x + e.size / 2, y: e.y + e.size / 2 });

/** How far apart two things are, edge to edge (0: touching). */
export function gapOf(a: { x: number; y: number; size: number }, b: { x: number; y: number; size: number }): number {
  const dx = Math.max(0, Math.abs(a.x + a.size / 2 - (b.x + b.size / 2)) - (a.size + b.size) / 2);
  const dy = Math.max(0, Math.abs(a.y + a.size / 2 - (b.y + b.size / 2)) - (a.size + b.size) / 2);
  return Math.hypot(dx, dy);
}
const distTo = (e: { x: number; y: number; size: number }, p: Pt) => Math.max(0, Math.hypot(e.x + e.size / 2 - p.x, e.y + e.size / 2 - p.y) - e.size / 2);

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
  if (b.events.length > 10) b.events.shift();
}

export const eventGoodFor = (e: Pick<BattleEvent, "tone">, team: Team) => e.tone === team;

// --- Making a map --------------------------------------------------------------------------------

function densify(points: [number, number][], main: boolean, half: number): LanePath {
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
  return { pts, len, total, main, half };
}

/** The point a distance along a lane from Team Sun's core, and the way the lane runs there. */
export function laneAt(p: LanePath, d: number): { x: number; y: number; dx: number; dy: number } {
  const dd = clamp(d, 0, p.total);
  let lo = 0;
  let hi = p.len.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (p.len[mid] <= dd) lo = mid;
    else hi = mid;
  }
  const a = p.pts[lo];
  const c = p.pts[hi];
  const seg = p.len[hi] - p.len[lo] || 1;
  const k = (dd - p.len[lo]) / seg;
  const l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
  return { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k, dx: (c.x - a.x) / l, dy: (c.y - a.y) / l };
}

/** Each tile's distance to the nearest line, past that line's own half-width (capped), and which line. */
function stampDistance(w: number, h: number, paths: LanePath[], capAt: number, edge = true): { dist: Float32Array; which: Int8Array } {
  const dist = new Float32Array(w * h).fill(99);
  const which = new Int8Array(w * h).fill(-1);
  paths.forEach((p, li) => {
    const off = edge ? p.half : 0;
    for (const q of p.pts) {
      const x0 = Math.max(0, Math.floor(q.x - capAt));
      const x1 = Math.min(w - 1, Math.ceil(q.x + capAt));
      const y0 = Math.max(0, Math.floor(q.y - capAt));
      const y1 = Math.min(h - 1, Math.ceil(q.y + capAt));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) - off;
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

function fillDisc(b: Pick<Battle, "w" | "h">, cx: number, cy: number, r: number, fn: (k: number, x: number, y: number) => void) {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(b.h - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(b.w - 1, Math.ceil(cx + r)); x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) fn(y * b.w + x, x, y);
}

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
    const onX = Math.abs((x + 0.5 - x0) / dx) <= Math.abs((y + 0.5 - y0) / dy);
    if ((onX && x !== tx) || y === ty) x += sx;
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
    if (wide <= 1) {
      line4(b, x0, y0, x1, y1, fn);
      continue;
    }
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let i = 0; i <= n; i++) fillDisc(b, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, wide / 2, (k) => fn(k));
  }
}

function genMap(b: Battle, def: BattleMapDef, random: () => number) {
  const { w, h } = b;
  const sky = def.wild === "sky";
  const lane = stampDistance(w, h, b.lanes, 16);
  b.laneDist = lane.dist;
  const coreD = (x: number, y: number) => Math.min(...b.cores.map((c) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y)));
  const river = def.river ? densify(def.river.path, false, 0) : null;
  const riv = river ? stampDistance(w, h, [river], 10, false) : null;
  const g = b.ground;
  const nearestLane = (x: number, y: number) => {
    let best = { x, y, d: Infinity };
    for (const p of b.lanes)
      for (let i = 0; i < p.pts.length; i += 2) {
        const q = p.pts[i];
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < best.d) best = { x: q.x, y: q.y, d };
      }
    return best;
  };

  // 1. The wild between the lanes.
  if (def.wild === "woods" || def.wild === "lava") {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = idx(b, x, y);
        if (lane.dist[k] > 1.5 && coreD(x, y) > BASE_R + 1) g[k] = GROUND.obstacle;
      }
    // Clearings, joined to the lanes and each other by paths (some only one tile wide: sheep only).
    const spots: Pt[] = [];
    for (let tries = 0; tries < 3000 && spots.length < Math.round((w * h) / 260); tries++) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = 3 + Math.floor(random() * (h - 6));
      const k = idx(b, x, y);
      if (lane.dist[k] < 5 || coreD(x, y) < BASE_R + 4) continue;
      if (riv && riv.dist[k] < (def.river?.wide ?? 0) / 2 + 3) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 8)) continue;
      spots.push({ x: x + 0.5, y: y + 0.5 });
    }
    for (const s of spots) {
      const r = 1.8 + random() * 1.4;
      blob(b, s.x, s.y, r, random, (k) => (g[k] = GROUND.grass));
      if (def.wild === "lava" && random() < 0.4) fillDisc(b, s.x, s.y, Math.max(1, r - 1.6), (k) => (g[k] = GROUND.lava));
      else if (def.wild === "lava" && random() < 0.5) blob(b, s.x + 1, s.y, 1.6, random, (k) => g[k] === GROUND.grass && (g[k] = GROUND.slow));
      const best = nearestLane(s.x, s.y);
      const wide = random() < 0.3 ? 1 : random() < 0.6 ? 2 : 3;
      carvePath(b, s.x, s.y, best.x, best.y, wide, random, (k) => g[k] === GROUND.obstacle && (g[k] = GROUND.grass));
      const near = spots.filter((o) => o !== s).sort((p, q) => Math.hypot(p.x - s.x, p.y - s.y) - Math.hypot(q.x - s.x, q.y - s.y))[0];
      if (near && Math.hypot(near.x - s.x, near.y - s.y) < 14) carvePath(b, s.x, s.y, near.x, near.y, random() < 0.4 ? 1 : 2, random, (k) => g[k] === GROUND.obstacle && (g[k] = GROUND.grass));
    }
  } else if (def.wild === "snowfield") {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = idx(b, x, y);
        const edge = Math.min(y, h - 1 - y);
        if (edge < 2 || (edge < 3 && random() < 0.5)) g[k] = GROUND.obstacle;
      }
    for (let i = 0; i < Math.round((w * h) / 60); i++) {
      const x = 2 + random() * (w - 4);
      const y = 2 + random() * (h - 4);
      const k = idx(b, Math.floor(x), Math.floor(y));
      if (coreD(Math.floor(x), Math.floor(y)) < BASE_R + 2) continue;
      const roll = random();
      if (lane.dist[k] > 2 && roll < 0.35) blob(b, x, y, 0.8 + random() * 1.4, random, (kk) => (g[kk] = GROUND.obstacle));
      else if (lane.dist[k] > 3 && roll < 0.5) blob(b, x, y, 1.5 + random() * 1.5, random, (kk) => g[kk] !== GROUND.obstacle && (g[kk] = GROUND.water));
      else if (lane.dist[k] > 0) blob(b, x, y, 2 + random() * 2.5, random, (kk) => g[kk] === GROUND.grass && (g[kk] = GROUND.slow));
    }
  } else if (def.wild === "sea") {
    g.fill(GROUND.water);
    const spots: Pt[] = [];
    for (let tries = 0; tries < 4000 && spots.length < Math.round((w * h) / 280); tries++) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = 3 + Math.floor(random() * (h - 6));
      if (lane.dist[idx(b, x, y)] < 4 || coreD(x, y) < BASE_R + 3 || spots.some((s) => Math.hypot(s.x - x, s.y - y) < 10)) continue;
      spots.push({ x: x + 0.5, y: y + 0.5 });
    }
    for (const s of spots) {
      blob(b, s.x, s.y, 3 + random() * 3, random, (k) => (g[k] = random() < 0.12 ? GROUND.obstacle : GROUND.grass));
      blob(b, s.x, s.y, 4.5 + random() * 2.5, random, (k) => g[k] === GROUND.water && (g[k] = GROUND.sand));
      const best = nearestLane(s.x, s.y);
      carvePath(b, s.x, s.y, best.x, best.y, random() < 0.5 ? 1 : 3, random, (k) => g[k] === GROUND.water && (g[k] = GROUND.bridge));
    }
    // The lanes' own shores.
    for (let k = 0; k < w * h; k++) if (lane.dist[k] > 0 && lane.dist[k] <= 1.5 && g[k] === GROUND.water && random() < 0.5) g[k] = GROUND.sand;
  } else if (sky) {
    g.fill(GROUND.void);
    const spots: Pt[] = [];
    for (let tries = 0; tries < 3000 && spots.length < Math.round((w * h) / 320); tries++) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = 3 + Math.floor(random() * (h - 6));
      if (lane.dist[idx(b, x, y)] < 6 || coreD(x, y) < BASE_R + 4 || spots.some((s) => Math.hypot(s.x - x, s.y - y) < 9)) continue;
      spots.push({ x: x + 0.5, y: y + 0.5 });
    }
    for (const s of spots) {
      blob(b, s.x, s.y, 2.5 + random() * 2, random, (k) => (g[k] = GROUND.grass));
      const best = nearestLane(s.x, s.y);
      carvePath(b, s.x, s.y, best.x, best.y, random() < 0.7 ? 1 : 3, random, (k) => g[k] === GROUND.void && (g[k] = GROUND.sand));
    }
  }

  // 1b. Paths across between the lanes.
  if (def.wild === "woods" || def.wild === "lava" || sky || def.wild === "sea")
    crossPaths(b, random, sky ? (k) => g[k] === GROUND.void && (g[k] = GROUND.sand) : def.wild === "sea" ? (k) => g[k] === GROUND.water && (g[k] = GROUND.bridge) : (k) => g[k] === GROUND.obstacle && (g[k] = GROUND.grass));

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
      const p = laneAt(river, f * river.total);
      for (let k = 0; k < w * h; k++) {
        if (riv.dist[k] > rw + 0.5) continue;
        const a = ((k % w) + 0.5 - p.x) * p.dx + (Math.floor(k / w) + 0.5 - p.y) * p.dy;
        if (Math.abs(a) <= 2 && wet(k)) g[k] = deck;
      }
    }
    for (const f of def.river.planks) {
      const p = laneAt(river, f * river.total);
      const reach = rw + 1.5;
      line4(b, p.x + p.dy * reach, p.y - p.dx * reach, p.x - p.dy * reach, p.y + p.dx * reach, (k) => wet(k) && (g[k] = deck));
    }
  }

  // 3. The lanes (bridges where they cross water): main lanes as dirt, side lanes as lighter trails.
  for (let k = 0; k < w * h; k++) {
    if (lane.dist[k] > 0) continue;
    if (g[k] === GROUND.water) g[k] = GROUND.bridge;
    else if (g[k] === GROUND.lava) g[k] = GROUND.dirt;
    else if (g[k] !== GROUND.bridge) g[k] = sky || !b.lanes[lane.which[k]]?.main ? GROUND.sand : GROUND.dirt;
  }
  // 3b. Hills beside the lanes: raised ground with cliffs round it and ramps up (and higher still in the middle of the big ones).
  // Made on Team Sun's half and mirrored onto Team Moon's, so neither side has the better high ground.
  if (def.hills > 0) {
    const want = Math.round((def.hills * w * h) / 3000);
    const sunSide = (x: number, y: number) => Math.hypot(x - b.cores[0].x, y - b.cores[0].y) < Math.hypot(x - b.cores[1].x, y - b.cores[1].y);
    const mirrorK = (k: number) => {
      const x = k % w;
      return idx(b, w - 1 - x, h - 1 - (k - x) / w);
    };
    const tops: Pt[] = [];
    for (let tries = 0; tries < want * 30 && tops.length < want; tries++) {
      const x = 3 + Math.floor(random() * (w - 6));
      const y = 3 + Math.floor(random() * (h - 6));
      const k = idx(b, x, y);
      if (!sunSide(x + 0.5, y + 0.5)) continue;
      if (lane.dist[k] < 2 || lane.dist[k] > 8 || coreD(x, y) < BASE_R + 8 || tops.some((t) => Math.hypot(t.x - x, t.y - y) < 12)) continue;
      if (g[k] === GROUND.water || g[k] === GROUND.lava || g[k] === GROUND.bridge) continue;
      tops.push({ x: x + 0.5, y: y + 0.5 });
    }
    const raise = (k: number, to: number) => {
      if (lane.dist[k] <= 0.8 || g[k] === GROUND.water || g[k] === GROUND.lava || g[k] === GROUND.bridge) return;
      const x = k % w;
      const y = (k - x) / w;
      if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2 || coreD(x, y) < BASE_R + 3) return;
      b.height[k] = Math.max(b.height[k], to);
      if (g[k] === GROUND.obstacle || g[k] === GROUND.void) g[k] = random() < 0.06 ? GROUND.obstacle : GROUND.grass;
    };
    for (const t of tops) {
      const r = 3 + random() * 4.5;
      blob(b, t.x, t.y, r, random, (k) => {
        raise(k, 1);
        raise(mirrorK(k), 1);
      });
      if (r > 5.5 && random() < 0.6)
        blob(b, t.x, t.y, r - 2.6, random, (k) => {
          if (b.height[k] >= 1) raise(k, 2);
          if (b.height[mirrorK(k)] >= 1) raise(mirrorK(k), 2);
        });
    }
    // Ramps: three tiles wide where a hill's edge meets walkable lower ground, every few tiles round it.
    const ramps: Pt[] = [];
    const putRamp = (k: number, side: readonly [number, number]) => {
      const x = k % w;
      const y = (k - x) / w;
      // Along the edge (across the way down), three tiles.
      const [ax, ay] = side[0] ? [0, 1] : [1, 0];
      for (let i = -1; i <= 1; i++) {
        const rx = x + ax * i;
        const ry = y + ay * i;
        if (!inside(b, rx, ry)) continue;
        const rk = idx(b, rx, ry);
        if (b.height[rk] === b.height[k]) {
          b.ramp[rk] = 1;
          if (blocksFoot(g[rk])) g[rk] = GROUND.grass;
        }
        // And the low tile below it, so wide things can step off.
        const lk = idx(b, rx + side[0], ry + side[1]);
        if (inside(b, rx + side[0], ry + side[1]) && blocksFoot(g[lk]) && g[lk] === GROUND.obstacle) g[lk] = GROUND.grass;
      }
    };
    // Lower ground that way, open or only trees (cleared for it).
    const lowOpen = (k: number, dx: number, dy: number) => {
      const x = k % w;
      const y = (k - x) / w;
      if (!inside(b, x + dx, y + dy)) return false;
      const n = idx(b, x + dx, y + dy);
      return b.height[n] < b.height[k] && (!blocksFoot(g[n]) || g[n] === GROUND.obstacle);
    };
    for (let k = 0; k < w * h; k++) {
      if (!b.height[k] || (blocksFoot(g[k]) && g[k] !== GROUND.obstacle)) continue;
      const x = k % w;
      const y = (k - x) / w;
      if (!sunSide(x + 0.5, y + 0.5)) continue;
      // The same ramp on the other half, facing the other way, so it has to work there too.
      const m = mirrorK(k);
      if (b.height[m] !== b.height[k] || (blocksFoot(g[m]) && g[m] !== GROUND.obstacle)) continue;
      const side = DIR8.slice(0, 4).find(([dx, dy]) => lowOpen(k, dx, dy) && lowOpen(m, -dx, -dy));
      if (!side) continue;
      if (ramps.some((r) => Math.max(Math.abs(r.x - x), Math.abs(r.y - y)) < 7)) continue;
      ramps.push({ x, y });
      putRamp(k, side);
      putRamp(m, [-side[0], -side[1]]);
    }
  }

  // 4. The bases.
  for (const c of b.cores)
    fillDisc(b, c.x, c.y, BASE_R, (k) => {
      if (lane.dist[k] > 0 || g[k] !== GROUND.dirt) g[k] = GROUND.grass;
    });
  for (let k = 0; k < w * h; k++) {
    const x = k % w;
    const y = Math.floor(k / w);
    b.laneOf[k] = coreD(x, y) <= BASE_R ? -2 : lane.dist[k] <= 0.5 ? lane.which[k] : -1;
  }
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

/**
 * Paths across the wild from lane to lane (and lane to side trail): a few
 * between each pair that run close, every other one three tiles wide
 * (hunters fit) and the rest one tile (sheep only), each with its mirror
 * image on the other half.
 */
function crossPaths(b: Battle, random: () => number, fn: (k: number) => void) {
  const { w, h } = b;
  const nearBase = (x: number, y: number) => b.cores.some((c) => Math.hypot(x - c.x, y - c.y) < BASE_R + 8);
  let n = 0;
  for (let i = 0; i < b.lanes.length; i++)
    for (let j = i + 1; j < b.lanes.length; j++) {
      const A = b.lanes[i];
      const B = b.lanes[j];
      const made: Pt[] = [];
      for (let k = 20; k < A.pts.length - 20; k += 30) {
        const p = A.pts[k];
        // Only Team Sun's half; the mirror does the other.
        if (Math.hypot(p.x - b.cores[0].x, p.y - b.cores[0].y) > Math.hypot(p.x - b.cores[1].x, p.y - b.cores[1].y) || nearBase(p.x, p.y)) continue;
        let q = B.pts[0];
        let d = Infinity;
        for (let m = 0; m < B.pts.length; m += 2) {
          const r = Math.hypot(B.pts[m].x - p.x, B.pts[m].y - p.y);
          if (r < d) {
            d = r;
            q = B.pts[m];
          }
        }
        if (d < 8 || d > 38 || nearBase(q.x, q.y) || made.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 26)) continue;
        if (random() < 0.35) continue;
        made.push(p);
        const wide = n++ % 2 === 0 ? 3 : 1;
        carvePath(b, p.x, p.y, q.x, q.y, wide, random, fn);
        carvePath(b, w - p.x, h - p.y, w - q.x, h - q.y, wide, random, fn);
        if (made.length >= 3) break;
      }
    }
}

/** Make the hills and ramps the same on both halves (mirrored through the middle); true if anything changed. */
function evenHills(b: Battle): boolean {
  let changed = false;
  for (let k = 0; k < b.w * b.h; k++) {
    const x = k % b.w;
    const m = idx(b, b.w - 1 - x, b.h - 1 - (k - x) / b.w);
    if (m <= k) continue;
    const lo = Math.min(b.height[k], b.height[m]);
    const ramp = lo && b.ramp[k] && b.ramp[m] ? 1 : 0;
    if (b.height[k] !== lo || b.height[m] !== lo || b.ramp[k] !== ramp || b.ramp[m] !== ramp) changed = true;
    b.height[k] = b.height[m] = lo;
    b.ramp[k] = b.ramp[m] = ramp;
  }
  return changed;
}

/** Fill in anywhere a sheep can't walk to from its base. */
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
      if (!climbOk(b, k, n)) continue;
      seen[n] = 1;
      queue.push(n);
    }
  }
  const sky = b.terrain === "clouds";
  const sea = b.terrain === "islands";
  for (let k = 0; k < b.w * b.h; k++)
    if (!seen[k] && !b.land[k]) {
      b.ground[k] = sky ? GROUND.void : sea ? GROUND.water : GROUND.obstacle;
      b.land[k] = 1;
      b.height[k] = 0;
      b.ramp[k] = 0;
    }
}

// --- Objective maps -----------------------------------------------------------------------------

/** Tiles within `r` of the line from a to z (tile centres). */
function nearLine(b: Pick<Battle, "w" | "h">, ax: number, ay: number, zx: number, zy: number, r: number, fn: (k: number, x: number, y: number) => void) {
  const dx = zx - ax;
  const dy = zy - ay;
  const l2 = dx * dx + dy * dy || 1;
  const x0 = Math.max(0, Math.floor(Math.min(ax, zx) - r - 1));
  const x1 = Math.min(b.w - 1, Math.ceil(Math.max(ax, zx) + r + 1));
  const y0 = Math.max(0, Math.floor(Math.min(ay, zy) - r - 1));
  const y1 = Math.min(b.h - 1, Math.ceil(Math.max(ay, zy) + r + 1));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const t = clamp(((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / l2, 0, 1);
      if (Math.hypot(x + 0.5 - ax - t * dx, y + 0.5 - ay - t * dy) <= r) fn(y * b.w + x, x, y);
    }
}

/** The mirror image of a point, turned round the middle of the map (Team Moon's half is Team Sun's turned round). */
const mirrorPt = (b: Pick<Battle, "w" | "h">, p: [number, number]): [number, number] => [b.w - p[0], b.h - p[1]];

/** Which objective stands where this one's mirror image would (itself, for one in the middle). */
function mirrorSwitch(def: BattleMapDef, i: number): number {
  const sw = def.switches ?? [];
  const [x, y] = sw[i].at;
  const j = sw.findIndex((o) => o.at[0] === def.w - 3 - x && o.at[1] === def.h - 3 - y);
  return j >= 0 ? j : i;
}

/**
 * The objective maps' own ground, over the usual: Rainbow Road's lanes in
 * rainbow colours and cloud islands for its prisms; the Dragon's Lair's
 * hoard, lava moat (with two crossings) and lava channels to both bases;
 * Spiral Peak's mountain, five terraces with ramps where the high road
 * climbs, and the goat stairs' rock; Drawbridge Lake's islands.
 */
function shapeMap(b: Battle, def: BattleMapDef, random: () => number) {
  const { w, h } = b;
  const g = b.ground;
  const onLane = (k: number) => b.laneDist[k] <= 0;
  const inBase = (x: number, y: number) => b.cores.some((c) => Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) <= BASE_R + 1);
  const centres = (def.switches ?? []).map((sw) => ({ x: sw.at[0] + 1.5, y: sw.at[1] + 1.5 }));
  if (def.shape === "rainbow") {
    for (let k = 0; k < w * h; k++) if (b.laneOf[k] >= 0 && b.laneOf[k] < b.mains && g[k] === GROUND.sand) g[k] = GROUND.grass;
    for (const c of centres) blob(b, c.x, c.y, 6, random, (k) => g[k] === GROUND.void && (g[k] = GROUND.sand));
  } else if (def.shape === "moat") {
    for (const c of centres) blob(b, c.x, c.y, 6, random, (k) => (g[k] === GROUND.water || g[k] === GROUND.obstacle) && (g[k] = GROUND.grass));
  } else if (def.shape === "lair") {
    const cx = w / 2;
    const cy = h / 2;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = idx(b, x, y);
        if (onLane(k)) continue;
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (r < 13) g[k] = GROUND.sand;
        else if (r < 20) g[k] = GROUND.lava;
      }
    // Two crossings over the moat, out to the side trails (across the way between the bases).
    for (const deg of [45, 225]) {
      const a = (deg * Math.PI) / 180;
      nearLine(b, cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, 1.6, (k) => {
        if (g[k] === GROUND.lava || g[k] === GROUND.obstacle || g[k] === GROUND.water) g[k] = GROUND.dirt;
      });
    }
    // Lava channels from the hoard toward each base (the gong's causeways cross them).
    for (const gt of def.gates ?? []) {
      for (const [from, to] of [
        [gt.from, gt.to],
        [mirrorPt(b, gt.from), mirrorPt(b, gt.to)],
      ]) {
        nearLine(b, from[0], from[1], to[0], to[1], 2.6, (k, x, y) => {
          if (!onLane(k) && !inBase(x, y) && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) >= 12) g[k] = GROUND.lava;
        });
      }
    }
  } else if (def.shape === "spiral") {
    const { cx, cy, edges } = SPIRAL;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const k = idx(b, x, y);
        b.height[k] = r < edges[0] ? 5 : r < edges[1] ? 4 : r < edges[2] ? 3 : r < edges[3] ? 2 : r < edges[4] ? 1 : 0;
        b.ramp[k] = 0;
      }
    // Ramps where the high road climbs: onto the mountain, then a terrace up each quarter turn (Team Sun's way, and Team Moon's turned round).
    const climbs: [number, number][] = [
      [135, edges[4]],
      [45, edges[3]],
      [-45, edges[2]],
      [-135, edges[1]],
      [-225, edges[0]],
    ];
    for (const [deg, rb] of [...climbs, ...climbs.map(([d, r]) => [d + 180, r] as [number, number])]) {
      const a = (deg * Math.PI) / 180;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const r = Math.hypot(dx, dy);
          if (Math.abs(r - rb) > 2.5) continue;
          const off = Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a));
          if (Math.abs(off) * r > 4.5) continue;
          const k = idx(b, x, y);
          b.ramp[k] = 1;
          if (blocksFoot(g[k])) g[k] = GROUND.grass;
        }
    }
    // The goat stairs: rock till the beacon's holder walks them (lanes they cross stay as they are); a way on from the foot.
    for (const gt of def.gates ?? []) {
      for (const [from, to] of [
        [gt.from, gt.to],
        [mirrorPt(b, gt.from), mirrorPt(b, gt.to)],
      ]) {
        nearLine(b, from[0], from[1], to[0], to[1], 1.6, (k) => {
          if (onLane(k)) return;
          g[k] = GROUND.obstacle;
          b.ramp[k] = 1;
        });
        // From the foot of the stairs to the nearest lane or trail, open to everyone.
        let q: Pt = { x: to[0], y: to[1] };
        let qd = Infinity;
        for (const p of b.lanes)
          for (let i = 0; i < p.pts.length; i += 2) {
            const d = Math.hypot(p.pts[i].x - to[0], p.pts[i].y - to[1]);
            if (d < qd && Math.hypot(p.pts[i].x - cx, p.pts[i].y - cy) > edges[4] + 2) {
              qd = d;
              q = p.pts[i];
            }
          }
        carvePath(b, to[0], to[1], q.x, q.y, 3, random, (k) => {
          if (b.height[k] === 0 && blocksFoot(g[k])) g[k] = GROUND.grass;
        });
      }
    }
  }
}

/** Open a way three tiles wide from each objective straight to the nearest lane (over water a bridge, over sky a cloud path), the same on both halves. */
function joinObjectives(b: Battle, def: BattleMapDef) {
  const g = b.ground;
  for (const sw of def.switches ?? []) {
    const c = { x: sw.at[0] + 1.5, y: sw.at[1] + 1.5 };
    let q: Pt = c;
    let qd = Infinity;
    for (const p of b.lanes)
      for (const pt of p.pts) {
        const d = Math.hypot(pt.x - c.x, pt.y - c.y);
        if (d < qd) {
          qd = d;
          q = pt;
        }
      }
    nearLine(b, c.x, c.y, q.x, q.y, 1.6, (k) => {
      if (g[k] === GROUND.water) g[k] = GROUND.bridge;
      else if (g[k] === GROUND.void) g[k] = GROUND.sand;
      else if (g[k] === GROUND.lava) g[k] = GROUND.dirt;
      else if (g[k] === GROUND.obstacle) g[k] = GROUND.grass;
    });
  }
}

/** Mark each objective's gates: shut ground along its lines (and their mirror images, for the objective there). */
function carveGates(b: Battle, def: BattleMapDef) {
  for (const gt of def.gates ?? []) {
    const pairs: [[number, number], [number, number], number][] = [
      [gt.from, gt.to, gt.sw],
      [mirrorPt(b, gt.from), mirrorPt(b, gt.to), mirrorSwitch(def, gt.sw)],
    ];
    for (const [from, to, sw] of pairs)
      nearLine(b, from[0], from[1], to[0], to[1], 1.6, (k) => {
        if (b.land[k] && b.bAt[k] < 0) b.gate[k] = sw;
      });
  }
}

/** Gates follow their objectives: open for the side holding each (shut while no one does). True if any changed. */
export function syncGates(b: Battle): boolean {
  let changed = false;
  b.switches.forEach((id, i) => {
    const s = b.buildings.get(id);
    const owner = s && s.team !== NEUTRAL ? s.team : -1;
    if (b.gateOwner[i] !== owner) {
      b.gateOwner[i] = owner;
      changed = true;
    }
  });
  if (changed) b.gateVersion++;
  return changed;
}

/** Anyone left standing on a gate that's just shut to them is put on the nearest ground they can stand on. */
function unstick(b: Battle) {
  for (const u of b.units) {
    if (u.dead || flies(u) || fits(b, u, u.x, u.y)) continue;
    let best: { x: number; y: number } | null = null;
    for (let r = 1; r <= 30 && !best; r++)
      for (let y = u.y - r; y <= u.y + r && !best; y++)
        for (let x = u.x - r; x <= u.x + r && !best; x++) if (Math.max(Math.abs(x - u.x), Math.abs(y - u.y)) === r && fits(b, u, x, y)) best = { x, y };
    if (!best) continue;
    u.x = u.px = best.x;
    u.y = u.py = best.y;
    u.movedAt = b.t;
  }
}

function addBuilding(b: Battle, kind: BuildingKind, team: Side, x: number, y: number, size: number, hp: number, lane: number, tier: number, owner: number, spent = 0): BBuilding {
  const s: BBuilding = { id: b.nextId++, kind, team, x, y, size, hp, maxHp: hp, lane, tier, owner, spent, level: 1, recruitAt: 0, lockedUntil: 0, paint: null, born: b.t, nextAttack: 0, target: -1, struckAt: -9, dead: false };
  b.buildings.set(s.id, s);
  for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) if (inside(b, xx, yy)) b.bAt[idx(b, xx, yy)] = s.id;
  b.wallVersion++;
  return s;
}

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
  for (let yy = best.y - 1; yy <= best.y + size; yy++)
    for (let xx = best.x - 1; xx <= best.x + size; xx++) {
      if (!inside(b, xx, yy) || xx === 0 || yy === 0 || xx === b.w - 1 || yy === b.h - 1) continue;
      const k = idx(b, xx, yy);
      if (b.land[k]) {
        b.ground[k] = GROUND.grass;
        b.land[k] = 0;
        b.gate[k] = -1;
      }
    }
  return { x: best.x, y: best.y };
}

function placeStructures(b: Battle) {
  const mid = { x: b.w / 2, y: b.h / 2 };
  const mains = b.lanes.slice(0, b.mains);
  for (const team of [SUN, MOON] as Team[]) {
    const core = b.cores[team];
    const toMid = { x: mid.x - core.x, y: mid.y - core.y };
    const ml = Math.hypot(toMid.x, toMid.y) || 1;
    const m = { x: toMid.x / ml, y: toMid.y / ml };
    const cs = STRUCT_STATS[TIER.core];
    addBuilding(b, "core", team, Math.round(core.x - cs.size / 2), Math.round(core.y - cs.size / 2), cs.size, cs.hp, -1, TIER.core, -1);
    // Two towers guarding the core, between the main lanes (with one lane, either side of it).
    const laneAngles = mains.map((p) => {
      const q = laneAt(p, team === SUN ? 10 : p.total - 10);
      return Math.atan2(q.y - core.y, q.x - core.x);
    });
    const base = Math.atan2(m.y, m.x);
    const rel = laneAngles.map((a) => Math.atan2(Math.sin(a - base), Math.cos(a - base)));
    const [lo, hi] = rel.length > 1 ? [Math.min(...rel), Math.max(...rel)] : [rel[0] - (55 * Math.PI) / 180, rel[0] + (55 * Math.PI) / 180];
    const angles: { x: number; y: number }[] = [];
    for (let r = 11; r <= 14; r += 0.5) for (let a = lo; a <= hi + 1e-6; a += (3 * Math.PI) / 180) angles.push({ x: core.x + Math.cos(base + a) * r, y: core.y + Math.sin(base + a) * r });
    const bs = STRUCT_STATS[TIER.base];
    const first = placeStruct(b, bs.size, angles, 4);
    addBuilding(b, "tower", team, first.x, first.y, bs.size, bs.hp, -1, TIER.base, -1);
    const second = placeStruct(
      b,
      bs.size,
      angles.filter((p) => Math.hypot(p.x - (first.x + 1), p.y - (first.y + 1)) >= 8),
      4,
    );
    addBuilding(b, "tower", team, second.x, second.y, bs.size, bs.hp, -1, TIER.base, -1);
    // Down each main lane: a pen at the edge of the base, then the inner, middle and outer towers.
    mains.forEach((path, li) => {
      const along = (d: number) => (team === SUN ? d : path.total - d);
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
      const half = path.half;
      const pen = placeStruct(b, 3, spots(BASE_R + 2, half + 2, 2), 2);
      addBuilding(b, "pen", team, pen.x, pen.y, 3, STRUCT_STATS[TIER.pen].hp, li, TIER.pen, -1);
      for (const [tier, frac] of [
        [TIER.inner, 0.2],
        [TIER.mid, 0.29],
        [TIER.outer, 0.38],
      ] as const) {
        const st = STRUCT_STATS[tier];
        const at = placeStruct(b, st.size, spots(Math.max(BASE_R + 7, path.total * frac), half + 1.2, 2), 1);
        addBuilding(b, "tower", team, at.x, at.y, st.size, st.hp, li, tier, -1);
      }
    });
  }
}

const NAMES: Record<HeroKind, string[]> = {
  sheep: ["Clover", "Nutmeg", "Pebble", "Willow", "Barley", "Daisy", "Puffin", "Biscuit", "Maple", "Tansy", "Fern", "Honey", "Juniper", "Pippin", "Sorrel", "Wren"],
  wolf: ["Ash", "Shadow", "Flint", "Howl", "Grey", "Storm", "Fang", "Slate", "Frost", "Rook", "Dusk", "Vesper", "Hollow", "Rune"],
  bear: ["Bruno", "Thistle", "Boulder", "Moss", "Ursa", "Bramble", "Timber", "Burdock", "Granite", "Hazel", "Oakley", "Bramwell", "Clay", "Pinecone"],
  dragon: ["Ember", "Cinder", "Scorch", "Blaze", "Pyra", "Smoke", "Sear", "Flare", "Ignis", "Vulcan", "Kiln", "Soot", "Pyrrhus", "Tinder"],
  cheetah: ["Dash", "Zephyr", "Streak", "Amber", "Swift", "Bolt", "Saffron", "Spot", "Gale", "Rush", "Flicker", "Tawny", "Arrow", "Sprite"],
  orangutan: ["Mango", "Rusty", "Maple", "Kemiri", "Fig", "Bramble", "Tamarind", "Liana", "Copper", "Durian", "Sumatra", "Rambutan", "Kenari", "Ginger"],
};

/** Which main lane the nth hero of a side plays in: the middle first, then the sides. */
function laneFor(mains: number, nth: number): number {
  if (mains === 3) return [1, 2, 0, 2, 0][nth % 5];
  if (mains === 2) return nth % 2;
  return 0;
}

function blankStats(): HeroStats {
  return { dmg: 1, armor: 0, lifesteal: 0, vsBuild: 1, cleave: 0, splash: 0, burn: 0, haste: 1, crit: 0, cdr: 0, speed: 1, regen: 0, heldDmg: 1, heldHaste: 1, skillDmg: 1, reflect: 0, crush: 0, goldRate: 0, buildHp: 1, towerDmg: 1, mineGold: 1, recall: 0 };
}

function blankHero(lane: number): HeroState {
  return {
    pilot: null,
    name: "",
    gold: 0,
    trophies: 0,
    earned: 0,
    items: {},
    tech: {},
    pouch: {},
    itemReady: {},
    xp: 0,
    level: 1,
    points: 0,
    skills: {},
    slots: [],
    ready: {},
    moveReady: 0,
    vanishUntil: 0,
    shellUntil: 0,
    shellMult: 1,
    kills: 0,
    deaths: 0,
    assists: 0,
    minions: 0,
    structures: 0,
    farmsBroken: 0,
    respawnAt: 0,
    speed: { mult: 1, until: 0 },
    haste: { mult: 1, until: 0 },
    power: { mult: 1, until: 0 },
    guard: { mult: 1, until: 0 },
    hot: { mult: 0, until: 0 },
    maulUntil: 0,
    maulMult: 1,
    dodgeUntil: 0,
    soarUntil: 0,
    phoenixAt: 0,
    recallAt: 0,
    homeSince: -1,
    hitBy: {},
    aggroAt: -9,
    force: -1,
    forceUntil: 0,
    buildReady: 0,
    built: 0,
    lane,
    stat: blankStats(),
    ai: null,
    troop: { x: 0, y: 0 },
  };
}

export function createBattle(opts: BattleOptions, random: () => number): Battle {
  const def = BATTLE_MAPS[opts.map];
  const { w, h } = def;
  const lanes = [...def.lanes.map((l) => densify(l, true, def.laneWide / 2)), ...def.sides.map((l) => densify(l, false, SIDE_WIDE / 2))];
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
    height: new Uint8Array(w * h),
    ramp: new Uint8Array(w * h),
    bAt: new Int32Array(w * h).fill(-1),
    lanes,
    mains: def.lanes.length,
    laneNames: def.laneNames,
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
    drops: new Map(),
    nextDrop: 3,
    dropMax: Math.round((w * h) / 700),
    zones: [],
    pending: [],
    shots: [],
    events: [],
    kills: [0, 0],
    camps: [],
    castles: [],
    shrines: [0, 0],
    boss: { spot: null, nextAt: Infinity },
    taps: {},
    fields: [[], []],
    flanks: [[], []],
    grid: [],
    gridW: Math.ceil(w / CELL),
    byId: new Map(),
    gate: new Int8Array(w * h).fill(-1),
    gateOwner: (def.switches ?? []).map(() => -1),
    switches: [],
    gateVersion: 0,
  };
  for (const team of [SUN, MOON] as Team[]) {
    const c = b.cores[team];
    const mx = w / 2 - c.x;
    const my = h / 2 - c.y;
    const l = Math.hypot(mx, my) || 1;
    b.fountains[team] = { x: clamp(c.x - (mx / l) * 8, 6, w - 6), y: clamp(c.y - (my / l) * 8, 6, h - 6) };
  }
  genMap(b, def, random);
  if (def.shape) {
    shapeMap(b, def, random);
    joinObjectives(b, def);
    for (let k = 0; k < w * h; k++) b.land[k] = blocksFoot(b.ground[k]) ? 1 : 0;
  }
  fillPockets(b);
  // The same high ground on both halves: where one half's hill lost a piece (no way up), the other's goes too.
  if (evenHills(b)) {
    fillPockets(b);
    evenHills(b);
  }
  placeStructures(b);
  const counts: Record<Team, number> = { 0: 0, 1: 0 };
  const names = new Set<string>();
  opts.heroes.forEach((spec) => {
    const team = spec.team;
    const nth = counts[team]++;
    if (nth >= SIDE_MAX) return;
    const pool = NAMES[spec.kind].filter((n) => !names.has(n));
    const name = spec.name ?? pool[Math.floor(random() * pool.length)] ?? UNITS[spec.kind].name;
    names.add(name);
    const lane = laneFor(b.mains, nth);
    const u = makeUnit(b, spec.kind, team, 0, 0, lane);
    u.hero = { ...blankHero(lane), pilot: spec.pilot, name, gold: START_GOLD, trophies: START_TROPHIES, points: isHunterKind(spec.kind) ? 1 : 0 };
    const spot = spawnSpot(b, u, b.fountains[team], nth);
    u.x = u.px = spot.x;
    u.y = u.py = spot.y;
    refreshHero(b, u);
    u.hp = u.maxHp;
  });
  placeCamps(b, random);
  carveGates(b, def);
  refreshFields(b);
  say(b, `🛒 ${WAVE_FIRST} seconds to shop before the first waves set out.`, "info");
  if (b.boss.spot) b.boss.nextAt = BOSS_FIRST + Math.floor(random() * 120);
  return b;
}

/**
 * The wild: camps a hero can walk to, well off the lanes and away from the
 * bases, on Team Sun's half and mirrored onto Team Moon's (so it's fair);
 * and the spot nearest the middle where Old Tusk wakes.
 */
function placeCamps(b: Battle, random: () => number) {
  const { w, h } = b;
  const open2 = (x: number, y: number) => x >= 1 && y >= 1 && x + 2 < w && y + 2 < h && !b.land[idx(b, x, y)] && !b.land[idx(b, x + 1, y)] && !b.land[idx(b, x, y + 1)] && !b.land[idx(b, x + 1, y + 1)];
  // Where something two tiles across can walk from Team Sun's fountain.
  const reach = new Uint8Array(w * h);
  const f = b.fountains[SUN];
  let start = -1;
  for (let r = 0; r < 8 && start < 0; r++)
    for (let y = Math.floor(f.y) - r; y <= Math.floor(f.y) + r && start < 0; y++) for (let x = Math.floor(f.x) - r; x <= Math.floor(f.x) + r && start < 0; x++) if (open2(x, y)) start = idx(b, x, y);
  if (start < 0) return;
  const queue = [start];
  reach[start] = 1;
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi];
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of DIR8.slice(0, 4)) {
      const nx = x + dx;
      const ny = y + dy;
      if (!open2(nx, ny) || !climbFoot(b, x, y, dx, dy, 2)) continue;
      const n = idx(b, nx, ny);
      if (reach[n]) continue;
      reach[n] = 1;
      queue.push(n);
    }
  }
  const [sun, moon] = b.cores;
  const fits3 = (x: number, y: number) => {
    for (let yy = y - 1; yy <= y + 2; yy++) for (let xx = x - 1; xx <= x + 2; xx++) if (!inside(b, xx, yy) || b.land[idx(b, xx, yy)]) return false;
    return true;
  };
  const objectives = (BATTLE_MAPS[b.map].switches ?? []).map((sw) => ({ x: sw.at[0], y: sw.at[1] }));
  const good = (x: number, y: number, far: number) => {
    if (!inside(b, x, y) || !reach[idx(b, x, y)] || b.laneDist[idx(b, x, y)] < far || !fits3(x, y)) return false;
    if (objectives.some((o) => Math.hypot(o.x - x, o.y - y) < 12)) return false;
    return Math.min(Math.hypot(x - sun.x, y - sun.y), Math.hypot(x - moon.x, y - moon.y)) >= BASE_R + 8;
  };
  // The spot for Old Tusk: the nearest good one to the middle.
  let best: Pt | null = null;
  let bd = Infinity;
  for (let y = 2; y < h - 3; y++)
    for (let x = 2; x < w - 3; x++) {
      const d = Math.hypot(x + 1 - w / 2, y + 1 - h / 2);
      if (d < bd && good(x, y, 4)) {
        bd = d;
        best = { x, y };
      }
    }
  b.boss.spot = best;
  // Camps on Team Sun's half, each mirrored for Team Moon.
  const cands: Pt[] = [];
  for (let y = 2; y < h - 3; y++)
    for (let x = 2; x < w - 3; x++) if (good(x, y, 6) && Math.hypot(x - sun.x, y - sun.y) < Math.hypot(x - moon.x, y - moon.y) - 6 && (!best || Math.hypot(x - best.x, y - best.y) > 14)) cands.push({ x, y });
  const want = clamp(Math.round((w * h) / 7000), 2, 4);
  const mirrorOf = (p: Pt): Pt | null => {
    const mx = w - 2 - p.x;
    const my = h - 2 - p.y;
    for (let r = 0; r <= 6; r++)
      for (let y = my - r; y <= my + r; y++)
        for (let x = mx - r; x <= mx + r; x++) if (Math.max(Math.abs(x - mx), Math.abs(y - my)) === r && good(x, y, 5)) return { x, y };
    return null;
  };
  const chosen: [Pt, Pt][] = [];
  for (let tries = 0; tries < 300 && chosen.length < want && cands.length; tries++) {
    const c = cands[Math.floor(random() * cands.length)];
    if (chosen.some(([p]) => Math.hypot(p.x - c.x, p.y - c.y) < 22)) continue;
    const m = mirrorOf(c);
    if (m) chosen.push([c, m]);
  }
  chosen.forEach(([p, m], i) => {
    const kind = CAMP_KINDS[i % CAMP_KINDS.length].kind;
    b.camps.push({ x: p.x, y: p.y, kind, half: SUN, respawnAt: CAMP_FIRST, ids: [] });
    b.camps.push({ x: m.x, y: m.y, kind, half: MOON, respawnAt: CAMP_FIRST, ids: [] });
  });
  // Great beasts' lairs, deeper in the wild, away from the camps.
  const lairs: [Pt, Pt][] = [];
  const beasts = clamp(Math.round((w * h) / 11000), 1, 3);
  for (let tries = 0; tries < 400 && lairs.length < beasts && cands.length; tries++) {
    const c = cands[Math.floor(random() * cands.length)];
    if (!good(c.x, c.y, 7)) continue;
    if (chosen.some(([p, m]) => Math.hypot(p.x - c.x, p.y - c.y) < 16 || Math.hypot(m.x - c.x, m.y - c.y) < 16)) continue;
    if (lairs.some(([p]) => Math.hypot(p.x - c.x, p.y - c.y) < 24)) continue;
    const m = mirrorOf(c);
    if (m) lairs.push([c, m]);
  }
  lairs.forEach(([p, m], i) => {
    const kind = BEAST_KINDS[i % BEAST_KINDS.length];
    b.camps.push({ x: p.x, y: p.y, kind, half: SUN, respawnAt: BEAST_FIRST, ids: [] });
    b.camps.push({ x: m.x, y: m.y, kind, half: MOON, respawnAt: BEAST_FIRST, ids: [] });
  });
  // Castles to take: a pair of each kind the map has, beside a lane, a third to half the way over; and a shrine near the middle.
  const def = BATTLE_MAPS[b.map];
  const taken: Pt[] = [...b.camps.map((c) => ({ x: c.x, y: c.y })), ...(best ? [best] : [])];
  // A site: low, dry ground (trees are cleared), with nothing built on it.
  const castleOk = (x: number, y: number) => {
    if (x < 4 || y < 4 || x + 6 >= w || y + 6 >= h) return false;
    for (let yy = y - 2; yy <= y + 4; yy++)
      for (let xx = x - 2; xx <= x + 4; xx++) {
        const k = idx(b, xx, yy);
        const g = b.ground[k];
        if (b.bAt[k] >= 0 || b.height[k] > 0 || g === GROUND.water || g === GROUND.lava || g === GROUND.bridge) return false;
      }
    return true;
  };
  // Clear it, and cut a way three tiles wide from it to the nearest lane (up and down hills as ramps, over water as a bridge).
  const clearSite = (x: number, y: number) => {
    const open = (k: number) => {
      const g = b.ground[k];
      if (g === GROUND.obstacle) b.ground[k] = GROUND.grass;
      else if (g === GROUND.void) b.ground[k] = GROUND.sand;
      else if (g === GROUND.water) b.ground[k] = GROUND.bridge;
      else if (g === GROUND.lava) b.ground[k] = GROUND.dirt;
      if (b.height[k] > 0) b.ramp[k] = 1;
      b.land[k] = blocksFoot(b.ground[k]) ? 1 : 0;
      b.gate[k] = -1;
    };
    for (let yy = y - 2; yy <= y + 4; yy++) for (let xx = x - 2; xx <= x + 4; xx++) open(idx(b, xx, yy));
    let q: Pt = { x: x + 1.5, y: y + 1.5 };
    let qd = Infinity;
    for (const p of b.lanes)
      for (let i = 0; i < p.pts.length; i += 2) {
        const d = Math.hypot(p.pts[i].x - x - 1.5, p.pts[i].y - y - 1.5);
        if (d < qd) {
          qd = d;
          q = p.pts[i];
        }
      }
    carvePath(b, x + 1.5, y + 1.5, q.x, q.y, 3, random, open);
  };
  const nearestMain = (x: number, y: number) => {
    let li = 0;
    let ld = Infinity;
    for (let i = 0; i < b.mains; i++)
      for (let k = 0; k < b.lanes[i].pts.length; k += 4) {
        const q = b.lanes[i].pts[k];
        const d = Math.hypot(q.x - x, q.y - y);
        if (d < ld) {
          ld = d;
          li = i;
        }
      }
    return li;
  };
  const castleAt = (kind: CastleKind, x: number, y: number) => {
    const s = addBuilding(b, kind, NEUTRAL, x, y, 3, STRUCT_STATS[TIER.castle].hp * (kind === "shrine" ? 1.3 : 1), nearestMain(x + 1.5, y + 1.5), TIER.castle, -1);
    b.castles.push(s.id);
    taken.push({ x, y });
  };
  // The objectives, where the map puts them (each with a way to the nearest lane).
  (def.switches ?? []).forEach((sw, i) => {
    const [x, y] = sw.at;
    clearSite(x, y);
    const s = addBuilding(b, sw.kind, NEUTRAL, x, y, 3, Math.round(STRUCT_STATS[TIER.castle].hp * 0.8), nearestMain(x + 1.5, y + 1.5), TIER.castle, -1);
    b.castles.push(s.id);
    b.switches[i] = s.id;
    taken.push({ x, y });
  });
  const spots: Pt[] = [];
  for (let y = 4; y < h - 6; y += 2)
    for (let x = 4; x < w - 6; x += 2) {
      const k = idx(b, x + 1, y + 1);
      if (b.laneDist[k] < 2.5 || b.laneDist[k] > 12) continue;
      const a = Math.hypot(x + 1.5 - sun.x, y + 1.5 - sun.y);
      const z = Math.hypot(x + 1.5 - moon.x, y + 1.5 - moon.y);
      const way = a / (a + z);
      if (way < 0.25 || way > 0.47 || Math.min(a, z) < BASE_R + 10) continue;
      spots.push({ x, y });
    }
  for (const kind of def.castles) {
    for (let tries = 0; tries < 800 && spots.length; tries++) {
      const c = spots[Math.floor(random() * spots.length)];
      if (taken.some((t) => Math.hypot(t.x - c.x, t.y - c.y) < 12) || !castleOk(c.x, c.y)) continue;
      // Its mirror on the other half.
      let m: Pt | null = null;
      for (let r = 0; r <= 6 && !m; r++)
        for (let yy = h - 3 - c.y - r; yy <= h - 3 - c.y + r && !m; yy++)
          for (let xx = w - 3 - c.x - r; xx <= w - 3 - c.x + r && !m; xx++) if (castleOk(xx, yy) && !taken.some((t) => Math.hypot(t.x - xx, t.y - yy) < 12)) m = { x: xx, y: yy };
      if (!m) continue;
      clearSite(c.x, c.y);
      clearSite(m.x, m.y);
      castleAt(kind, c.x, c.y);
      castleAt(kind, m.x, m.y);
      break;
    }
  }
  if (def.shrine) {
    // As near the middle as it can be, and as far from one base as from the other (round a lake, on its shore).
    let sp: Pt | null = null;
    let sd = Infinity;
    const [sun, moon] = b.cores;
    for (const fair of [3, Infinity]) {
      if (sp) break;
      for (let y = 4; y < h - 6; y++)
        for (let x = 4; x < w - 6; x++) {
          const d = Math.hypot(x + 1.5 - w / 2, y + 1.5 - h / 2);
          if (d >= sd || taken.some((t) => Math.hypot(t.x - x, t.y - y) < 10) || b.laneDist[idx(b, x + 1, y + 1)] < 2) continue;
          if (Math.abs(Math.hypot(x + 1.5 - sun.x, y + 1.5 - sun.y) - Math.hypot(x + 1.5 - moon.x, y + 1.5 - moon.y)) > fair) continue;
          if (castleOk(x, y)) {
            sd = d;
            sp = { x, y };
          }
        }
    }
    if (sp) {
      clearSite(sp.x, sp.y);
      castleAt("shrine", sp.x, sp.y);
    }
  }
}

/** A castle knocked down changes hands: it's the side's that knocked it down (half mended), and pays the heroes there. */
function takeCastle(b: Battle, s: BBuilding, from: BUnit | BBuilding | null) {
  const by = heroBehind(b, from) ?? (from && isUnit(from) ? from : null);
  const side: Team | null = by && by.team !== NEUTRAL ? tm(by) : from && !isUnit(from) && from.team !== NEUTRAL ? tm(from) : null;
  s.dead = false;
  s.target = -1;
  if (side === null || side === s.team) {
    s.hp = s.maxHp * 0.3;
    return;
  }
  s.team = side;
  s.hp = s.maxHp * 0.6;
  s.recruitAt = b.t + 4;
  s.lockedUntil = b.t + CASTLE_LOCK;
  // It's theirs now: nobody of theirs keeps going for it.
  for (const o of b.units) if (o.hero && o.team === side && o.hero.force === s.id) o.hero.force = -1;
  b.wallVersion++;
  const at = centre(s);
  for (const hu of heroesNear(b, side, at, SHARE_R * 1.3)) reward(b, hu, at, CASTLE_TROPHIES, CASTLE_GOLD);
  const def = CASTLES[s.kind as CastleKind];
  if (isSwitch(s.kind)) {
    syncGates(b);
    refreshFields(b);
    unstick(b);
    say(b, `${def.emoji} ${SIDE_NAME[side]} took the ${def.name.toLowerCase()} (safe for ${CASTLE_LOCK} s): ${def.opens}.`, side);
    return;
  }
  say(b, `${def.emoji} ${SIDE_NAME[side]} took the ${def.name.toLowerCase()} (safe for ${CASTLE_LOCK} s)${def.recruit ? `: ${UNITS[def.recruit].emoji} ${UNITS[def.recruit].name.toLowerCase()}s will march for them` : `: their heroes hit harder, heal faster and earn more`}.`, side);
}

/** Castles held send out recruits; shrines held power their side's heroes. */
function castleLife(b: Battle) {
  b.shrines = [0, 0];
  for (const id of b.castles) {
    const s = b.buildings.get(id);
    if (!s || s.dead || s.team === NEUTRAL) continue;
    const team = tm(s);
    const def = CASTLES[s.kind as CastleKind];
    if (s.kind === "shrine") {
      b.shrines[team]++;
      continue;
    }
    if (!def.recruit || b.t < s.recruitAt || b.units.length > 520) continue;
    s.recruitAt = b.t + RECRUIT_EVERY;
    const grow = Math.min(WAVE_MOST, 1 + WAVE_GROWTH * Math.max(0, b.wave - 1));
    for (let n = 0; n < (def.n ?? 1); n++) {
      const u = makeUnit(b, def.recruit, team, 0, 0, s.lane);
      const spot = spawnSpot(b, u, centre(s), n + 2);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.maxHp = u.hp = Math.round(UNITS[def.recruit].hp * grow);
      u.dmg = UNITS[def.recruit].dmg * grow;
      u.power = Math.round(grow * 100) / 100;
      u.flank = (n + 1) % 5;
    }
  }
}

function makeUnit(b: Battle, kind: UnitKind, team: Side, x: number, y: number, lane: number): BUnit {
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
    fx: team === SUN ? 1 : -1,
    fy: 0,
    hp: d.hp,
    maxHp: d.hp,
    dmg: d.dmg,
    nextAttack: b.t + 0.3,
    struckAt: -9,
    hurtAt: -9,
    target: -1,
    retargetAt: 0,
    lane,
    stunUntil: 0,
    slowUntil: 0,
    buffUntil: 0,
    buffMul: 1,
    owner: -1,
    expires: 0,
    camp: -1,
    home: -1,
    power: 1,
    flank: 0,
    dead: false,
    hero: null,
  };
  b.units.push(u);
  b.byId.set(u.id, u);
  return u;
}

function spawnSpot(b: Battle, u: BUnit, p: Pt, nth = 0): { x: number; y: number } {
  const cands: { x: number; y: number; d: number }[] = [];
  for (let r = 0; r <= 7; r++)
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

/** An orangutan swings over fences, farms, buildings, rocks, trees and cliffs (not water, lava or open sky). */
export const swings = (u: { kind: UnitKind }) => u.kind === "orangutan";

function tileOk(b: Battle, u: BUnit, x: number, y: number): boolean {
  if (!inside(b, x, y)) return false;
  const k = idx(b, x, y);
  const swing = swings(u);
  if (!flies(u) && shutFor(b, k, u.team) && !(swing && b.ground[k] === GROUND.obstacle)) return false;
  const id = b.bAt[k];
  if (id >= 0 && !swing) {
    const s = b.buildings.get(id);
    if (s && !s.dead) return false;
  }
  return true;
}

/** Can this unit stand with its top-left corner here? (Nobody goes through a building, whoever's it is.) */
export function fits(b: Battle, u: BUnit, x: number, y: number): boolean {
  for (let yy = y; yy < y + u.size; yy++) for (let xx = x; xx < x + u.size; xx++) if (!tileOk(b, u, xx, yy)) return false;
  return true;
}

function canStep(b: Battle, u: BUnit, dx: number, dy: number): boolean {
  if (!fits(b, u, u.x + dx, u.y + dy)) return false;
  if (dx && dy && (!fits(b, u, u.x + dx, u.y) || !fits(b, u, u.x, u.y + dy))) return false;
  // Up and down only by ramps (a wolf hops down anywhere; fliers don't care).
  if (!flies(u) && !swings(u) && !climbFoot(b, u.x, u.y, dx, dy, u.size, u.kind === "wolf")) return false;
  return true;
}

/** Seconds a step takes it just now. */
export function stepTime(b: Pick<Battle, "t" | "ground" | "w">, u: BUnit, diagonal = false): number {
  let s = UNITS[u.kind].step;
  const h = u.hero;
  if (h) {
    s *= h.stat.speed;
    if (b.t < h.speed.until) s /= h.speed.mult;
  }
  if (b.t < u.slowUntil) s *= 1.5;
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
  // An orangutan stepping over one of its own vines: its Swing comes back, and off it goes.
  if (u.kind === "orangutan" && u.hero && b.t - (autoSwung.get(u) ?? -9) > 0.4) {
    const a = { x: u.px + u.size / 2, y: u.py + u.size / 2 };
    if (crossesOwnVine(b, u, a, centre(u))) {
      autoSwung.set(u, b.t);
      u.hero.moveReady = b.t;
      swing(b, u);
    }
  }
}
const autoSwung = new WeakMap<BUnit, number>();

function blockerAt(b: Battle, u: BUnit, dx: number, dy: number): BBuilding | null {
  for (let yy = u.y + dy; yy < u.y + dy + u.size; yy++)
    for (let xx = u.x + dx; xx < u.x + dx + u.size; xx++) {
      if (!inside(b, xx, yy)) continue;
      const id = b.bAt[idx(b, xx, yy)];
      if (id < 0) continue;
      const s = b.buildings.get(id);
      if (s && !s.dead && s.team !== u.team && (s.team !== NEUTRAL || u.hero) && vulnerable(b, s)) return s;
    }
  return null;
}

/** The fighters' ways down each lane, worked out once a game (fences in the way get broken through). */
function refreshFields(b: Battle) {
  for (const team of [SUN, MOON] as Team[]) {
    const foe = (1 - team) as Team;
    const core = [...b.buildings.values()].find((s) => s.kind === "core" && s.team === foe)!;
    b.fields[team] = b.lanes.map((_, li) => {
      const out = new Float64Array(b.w * b.h).fill(Infinity);
      const heap = new Heap();
      for (let y = core.y - 1; y <= core.y + core.size; y++)
        for (let x = core.x - 1; x <= core.x + core.size; x++) {
          if (!inside(b, x, y) || shutFor(b, idx(b, x, y), team)) continue;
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
          if (shutFor(b, n, team)) continue;
          if (dx && dy && (shutFor(b, idx(b, x + dx, y), team) || shutFor(b, idx(b, x, y + dy), team))) continue;
          if (!climbOk(b, k, n)) continue;
          const id = b.bAt[n];
          if (id >= 0 && !b.buildings.get(id)!.dead) continue;
          let c = b.laneOf[n] === li || b.laneOf[n] === -2 ? 1 : b.laneOf[n] >= 0 ? 4 : 6;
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
    b.flanks[team] = flankFields(b, team, core);
  }
}

/** How far round from straight on (toward the middle of the map) each flank comes at the other side's core: either side, then further round toward the back. */
export const FLANK_ANGLES = [80, -80, 125, -125];

/**
 * A side's ways in to the flanks of the other side's core: the goal is the
 * ground right beside the core on that flank (not too near the fountain
 * behind it, which would burn them), and any way there costs much the same,
 * so fighters coming in down a lane walk round the core to come at it from
 * the side or the back.
 */
function flankFields(b: Battle, team: Team, core: BBuilding): Float64Array[] {
  const foe = (1 - team) as Team;
  const cx = core.x + core.size / 2;
  const cy = core.y + core.size / 2;
  const front = Math.atan2(b.h / 2 - cy, b.w / 2 - cx);
  const fountain = b.fountains[foe];
  const burns = (x: number, y: number) => Math.hypot(x + 0.5 - fountain.x, y + 0.5 - fountain.y) <= FOUNTAIN_R + 1.5;
  return FLANK_ANGLES.map((deg) => {
    const want = front + (deg * Math.PI) / 180;
    const out = new Float64Array(b.w * b.h).fill(Infinity);
    const heap = new Heap();
    // The goal: the ring of ground round the core, on this flank.
    const ring: number[] = [];
    for (let y = core.y - 2; y <= core.y + core.size + 1; y++)
      for (let x = core.x - 2; x <= core.x + core.size + 1; x++) {
        if (!inside(b, x, y) || shutFor(b, idx(b, x, y), team) || burns(x, y)) continue;
        if (x >= core.x && y >= core.y && x < core.x + core.size && y < core.y + core.size) continue;
        const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx);
        if (Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))) <= (40 * Math.PI) / 180) ring.push(idx(b, x, y));
      }
    for (const k of ring) {
      out[k] = 0;
      heap.push(k, 0);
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
        if (shutFor(b, n, team) || burns(nx, ny)) continue;
        if (dx && dy && (shutFor(b, idx(b, x + dx, y), team) || shutFor(b, idx(b, x, y + dy), team))) continue;
        if (!climbOk(b, k, n)) continue;
        const id = b.bAt[n];
        if (id >= 0 && !b.buildings.get(id)!.dead) continue;
        let c = b.laneOf[n] === -2 ? 1 : b.laneOf[n] >= 0 ? 2 : 5;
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

/** What it costs a unit to stand with its corner here (Infinity: it can't), for a unit of this size, side and flight. */
function makeSpotCost(b: Battle, size: number, team: Team, fly: boolean, swing = false) {
  const { land, bAt, ground, w, h, buildings, gate, gateOwner } = b;
  return (x: number, y: number): number => {
    let c = 1;
    for (let yy = y; yy < y + size; yy++)
      for (let xx = x; xx < x + size; xx++) {
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) return Infinity;
        const k = yy * w + xx;
        if (land[k] && !fly && !(gate[k] >= 0 && gateOwner[gate[k]] === team) && !(swing && ground[k] === GROUND.obstacle)) return Infinity;
        const id = bAt[k];
        if (id >= 0 && swing) c += 0.5;
        else if (id >= 0) {
          const s = buildings.get(id)!;
          // Your own side's buildings can't be got through; the other side's can be broken.
          if (!s.dead) {
            if (s.owner < 0 || s.team === team) return Infinity;
            c += 6;
          }
        }
        if (!fly && ground[k] === GROUND.slow) c += 0.15;
      }
    return c;
  };
}

/** How far every spot (up to a limit) is from a goal for this unit. */
function fieldTo(b: Battle, u: BUnit, goal: number, limit = 400, exact = false): Float64Array {
  const out = new Float64Array(b.w * b.h).fill(Infinity);
  const done = new Uint8Array(b.w * b.h);
  const heap = new Heap();
  const fly = flies(u);
  const swing = swings(u);
  const cost = makeSpotCost(b, u.size, tm(u), fly, swing);
  const w = b.w;
  const gx = goal % w;
  const gy = (goal - gx) / w;
  // Searching out from the goal toward where it stands (A*): it stops once it gets there.
  const sx = u.x;
  const sy = u.y;
  const start = sy * w + sx;
  const guess = (x: number, y: number) => {
    const ax = Math.abs(x - sx);
    const ay = Math.abs(y - sy);
    return Math.max(ax, ay) + 0.41 * Math.min(ax, ay);
  };
  // Ends: anywhere beside the goal, or (exact) standing on it.
  const [lo, hi] = exact ? [1 - u.size, 0] : [-u.size, 1];
  for (let y = gy + lo; y <= gy + hi; y++)
    for (let x = gx + lo; x <= gx + hi; x++) {
      if (!inside(b, x, y) || cost(x, y) === Infinity) continue;
      const k = y * w + x;
      out[k] = 0;
      heap.push(k, guess(x, y));
    }
  while (heap.size) {
    const [k] = heap.pop();
    if (done[k]) continue;
    done[k] = 1;
    const d = out[k];
    if (k === start) break;
    if (d > limit) continue;
    const x = k % w;
    const y = (k - x) / w;
    for (const [dx, dy] of DIR8) {
      const nx = x + dx;
      const ny = y + dy;
      const c = cost(nx, ny);
      if (c === Infinity) continue;
      if (dx && dy && (cost(x + dx, y) === Infinity || cost(x, y + dy) === Infinity)) continue;
      if (!fly && !swing && !climbFoot(b, x, y, dx, dy, u.size)) continue;
      const n = ny * w + nx;
      const nd = d + c * (dx && dy ? 1.41 : 1);
      if (nd < out[n]) {
        out[n] = nd;
        heap.push(n, nd + guess(nx, ny));
      }
    }
  }
  return out;
}

// --- Finding things ------------------------------------------------------------------------------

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

function unitsNear(b: Battle, x: number, y: number, r: number, fn: (u: BUnit) => void) {
  const cols = b.gridW;
  const rows = Math.ceil(b.h / CELL);
  if (b.grid.length !== cols * rows) rebuildGrid(b);
  const c0 = clamp(Math.floor((x - r - 2) / CELL), 0, cols - 1);
  const c1 = clamp(Math.floor((x + r + 2) / CELL), 0, cols - 1);
  const r0 = clamp(Math.floor((y - r - 2) / CELL), 0, rows - 1);
  const r1 = clamp(Math.floor((y + r + 2) / CELL), 0, rows - 1);
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) for (const i of b.grid[cy * cols + cx]) if (b.units[i]) fn(b.units[i]);
}

/** The buildings in squares of the map (rebuilt when one goes up or comes down). */
const bgrids = new WeakMap<Battle, { version: number; cells: BBuilding[][] }>();
function buildingsNear(b: Battle, x: number, y: number, r: number, fn: (s: BBuilding) => void) {
  const cols = b.gridW;
  const rows = Math.ceil(b.h / CELL);
  let g = bgrids.get(b);
  if (!g || g.version !== b.wallVersion || g.cells.length !== cols * rows) {
    const cells: BBuilding[][] = Array.from({ length: cols * rows }, () => []);
    for (const s of b.buildings.values()) {
      if (s.dead) continue;
      for (let cy = Math.floor(s.y / CELL); cy <= Math.floor((s.y + s.size - 1) / CELL); cy++) for (let cx = Math.floor(s.x / CELL); cx <= Math.floor((s.x + s.size - 1) / CELL); cx++) cells[cy * cols + cx]?.push(s);
    }
    g = { version: b.wallVersion, cells };
    bgrids.set(b, g);
  }
  const seen = new Set<number>();
  const c0 = clamp(Math.floor((x - r - 2) / CELL), 0, cols - 1);
  const c1 = clamp(Math.floor((x + r + 2) / CELL), 0, cols - 1);
  const r0 = clamp(Math.floor((y - r - 2) / CELL), 0, rows - 1);
  const r1 = clamp(Math.floor((y + r + 2) / CELL), 0, rows - 1);
  for (let cy = r0; cy <= r1; cy++)
    for (let cx = c0; cx <= c1; cx++)
      for (const s of g.cells[cy * cols + cx]) {
        if (s.dead || seen.has(s.id)) continue;
        seen.add(s.id);
        fn(s);
      }
}

function targetable(b: Battle, e: BUnit | BBuilding): boolean {
  if (e.dead) return false;
  if (isUnit(e)) return !(e.hero && (b.t < e.hero.soarUntil || b.t < e.hero.vanishUntil));
  return vulnerable(b, e);
}

const vulnCache = new WeakMap<Battle, { version: number; open: Set<number> }>();
/**
 * Can this base building be hurt yet? Down each main lane the outer tower
 * first, then the middle, then the inner, then the pen; the core's towers
 * once an inner tower's down; the core once both of those are.
 */
export function vulnerable(b: Battle, s: BBuilding): boolean {
  if (s.dead) return false;
  // A castle just taken: nobody can touch it for a while.
  if (s.tier === TIER.castle) return b.t >= s.lockedUntil;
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
      (o.tier === TIER.mid && fell(tm(o), TIER.outer, o.lane)) ||
      (o.tier === TIER.inner && fell(tm(o), TIER.mid, o.lane)) ||
      (o.tier === TIER.pen && fell(tm(o), TIER.inner, o.lane)) ||
      (o.tier === TIER.base && fell(tm(o), TIER.inner)) ||
      (o.tier === TIER.core && all.filter((q) => q.team === o.team && q.tier === TIER.base).every((q) => q.dead));
    if (ok) open.add(o.id);
  }
  vulnCache.set(b, { version: b.wallVersion, open });
  return open.has(s.id);
}

type Who = { x: number; y: number; size: number; team: Side };

/**
 * The enemy to strike within reach. `heroes`: heroes first; `fighters`:
 * fighters first; `towers`: fighters first unless a hero has just struck a
 * hero; `buildings`: buildings first.
 */
function pickTarget(b: Battle, me: Who, reach: number, order: "heroes" | "fighters" | "towers" | "buildings"): BUnit | BBuilding | null {
  let best: BUnit | BBuilding | null = null;
  let bestScore = Infinity;
  const c = centre(me);
  // Heroes and a sheep's towers take on wild animals; fighters and base towers only those going for their side (and leave castles no one holds be).
  const hero = "hero" in me && (me as BUnit).hero !== null;
  const sheepTower = !("hero" in me) && (me as BBuilding).owner >= 0;
  // A sheep's towers leave the other side's fountain be (heroes come back there), but go for their base buildings before their fighters.
  const pool = me.team === NEUTRAL ? null : b.fountains[1 - tm(me)];
  unitsNear(b, c.x, c.y, reach + 2, (u) => {
    if (u.team === me.team || !targetable(b, u)) return;
    if (sheepTower && pool && Math.hypot(u.x + u.size / 2 - pool.x, u.y + u.size / 2 - pool.y) < FOUNTAIN_R + 1) return;
    if (u.team === NEUTRAL && !hero && !sheepTower && !(u.target >= 0 && entity(b, u.target)?.team === me.team)) return;
    const g = gapOf(me, u);
    if (g > reach) return;
    let score = g;
    const heroLike = u.hero !== null || u.kind === "decoy";
    if (order === "heroes") score += heroLike ? 0 : 50;
    else if (order === "fighters") score += heroLike ? 50 : 0;
    else if (order === "towers") score += u.hero ? (u.hero.aggroAt > b.t - 2 ? -20 : 50) : 0;
    else score += 200;
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  });
  buildingsNear(b, c.x, c.y, reach + 4, (s) => {
    if (s.team === me.team || !targetable(b, s)) return;
    if (s.team === NEUTRAL && !hero && !sheepTower) return;
    const g = gapOf(me, s);
    if (g > reach) return;
    const score = g + (order === "buildings" ? 0 : sheepTower && !isSheepBuilt(s) ? 20 : 100) + (isSheepBuilt(s) ? 0 : 5);
    if (score < bestScore) {
      bestScore = score;
      best = s;
    }
  });
  return best;
}

export function entity(b: Battle, id: number): BUnit | BBuilding | undefined {
  return b.byId.get(id) ?? b.buildings.get(id);
}

/** Everything of the other side's (units and buildings) within `r` of a point, edge-on. */
function enemiesAround(b: Battle, team: Side, p: Pt, r: number): (BUnit | BBuilding)[] {
  const out: (BUnit | BBuilding)[] = [];
  unitsNear(b, p.x, p.y, r + 2, (o) => {
    if (o.team !== team && targetable(b, o) && distTo(o, p) <= r) out.push(o);
  });
  buildingsNear(b, p.x, p.y, r + 3, (s) => {
    if (s.team !== team && targetable(b, s) && distTo(s, p) <= r) out.push(s);
  });
  return out;
}

// --- Heroes' numbers -----------------------------------------------------------------------------

/** A hero's health and strength, after its level, items and skills. */
export function refreshHero(b: Battle, u: BUnit) {
  const h = u.hero;
  if (!h) return;
  const def = UNITS[u.kind];
  const st = blankStats();
  const it = h.items;
  let hp = def.hp;
  const lv = (n: number | undefined) => (n ? n - 1 : -1);
  const crown = lv(it.crown);
  const eye = lv(it.eye);
  if (u.kind === "sheep") {
    hp += 230 * (it.wool ?? 0);
    if (it.coat) hp += COAT.hp[it.coat - 1];
    const fleece = lv(it.fleece);
    if (fleece >= 0) {
      hp += FLEECE.hp[fleece];
      st.regen += FLEECE.regen[fleece];
    }
    if (crown >= 0) hp *= 1 + CROWN.hp[crown];
    st.armor = 0.09 * (it.cloak ?? 0) + (eye >= 0 ? EYE.armor[eye] : 0);
    st.speed = heroStep(u.kind, it);
    const crook = lv(it.crook);
    st.dmg = (crown >= 0 ? 1 + CROWN.dmg[crown] : 1) * (crook >= 0 ? 1 + CROOK.dmg[crook] : 1);
    const pipes = lv(it.pipes);
    st.heldDmg = SHEEP_SHOTS * st.dmg * (pipes >= 0 ? 1 + PIPES.dmg[pipes] : 1);
    st.heldHaste = (crook >= 0 ? 1 + CROOK.haste[crook] : 1) * (pipes >= 0 ? 1 + PIPES.haste[pipes] : 1);
    st.haste = crook >= 0 ? 1 + CROOK.haste[crook] : 1;
    const aegis = lv(it.aegis);
    if (aegis >= 0) {
      hp += AEGIS.hp[aegis];
      st.reflect = AEGIS.reflect[aegis];
    }
    st.regen += REGEN.sheep;
  } else {
    const passive = (key: "hp" | "dmg" | "armor" | "lifesteal" | "vsBuild" | "cleave" | "splash" | "burn" | "regen" | "speed" | "crit") => {
      let n = 0;
      for (const [id, rank] of Object.entries(h.skills) as [SkillId, number][]) {
        const e = SKILLS[id].effect;
        if (e.type === "passive" && e[key]) n += (e[key] ?? 0) * rank;
      }
      return n;
    };
    const heart = lv(it.heart);
    const claw = lv(it.claw);
    hp *= (1 + LEVEL_HP * (h.level - 1)) * (1 + 0.17 * (it.hide ?? 0)) * (1 + passive("hp")) * (heart >= 0 ? 1 + HEART.hp[heart] : 1) * (crown >= 0 ? 1 + CROWN.hp[crown] : 1);
    st.dmg = (1 + LEVEL_DMG * (h.level - 1)) * (1 + 0.17 * (it.fangs ?? 0)) * (1 + passive("dmg")) * (crown >= 0 ? 1 + CROWN.dmg[crown] : 1);
    st.armor = def.armor + 0.05 * (it.hide ?? 0) + passive("armor") + (eye >= 0 ? EYE.armor[eye] : 0);
    st.lifesteal = 0.14 * (it.moon ?? 0) + passive("lifesteal");
    st.vsBuild = def.vsBuild * (1 + 0.46 * (it.wreck ?? 0) + passive("vsBuild"));
    st.cleave = Math.max(passive("cleave"), claw >= 0 ? CLAW.cleave[claw] : 0);
    st.splash = (def.splash ?? 0) + passive("splash");
    st.burn = passive("burn");
    st.haste = 1 + 0.14 * (it.rage ?? 0);
    st.crit = 0.12 * (it.tooth ?? 0);
    st.cdr = 0.11 * (it.totem ?? 0);
    st.speed = heroStep(u.kind, it);
    st.regen = (heart >= 0 ? HEART.regen[heart] : 0) + REGEN.hunter + REGEN.perLevel * (h.level - 1) + passive("regen");
    st.speed *= 1 - passive("speed");
    st.crit += passive("crit");
    const fang = lv(it.dragonfang);
    if (fang >= 0) {
      st.crush = DRAGONFANG.crit[fang];
      st.lifesteal += DRAGONFANG.lifesteal[fang];
    }
    const comet = lv(it.comet);
    if (comet >= 0) {
      st.cdr += COMET.cdr[comet];
      st.skillDmg = 1 + COMET.power[comet];
    }
  }
  // Legends anyone can have.
  const sun = lv(it.sunheart);
  if (sun >= 0) {
    hp *= 1 + SUNHEART.hp[sun];
    st.dmg *= 1 + SUNHEART.dmg[sun];
    st.heldDmg *= 1 + SUNHEART.dmg[sun];
    st.regen += SUNHEART.regen[sun];
  }
  const storm = lv(it.stormcloak);
  if (storm >= 0) st.armor += STORMCLOAK.armor[storm];
  // Items that just add numbers.
  const g: Required<ItemStats> = { hp: 0, hpPct: 0, dmgPct: 0, bite: 0, armor: 0, step: 1, regen: 0, haste: 0, cdr: 0, crit: 0, lifesteal: 0, vsBuild: 0, cleave: 0, burn: 0, reflect: 0, heldDmg: 0, heldHaste: 0, skillDmg: 0, goldRate: 0, buildHp: 0, towerDmg: 0, mineGold: 0, recall: 0 };
  for (const [id, level] of Object.entries(it) as [ItemId, number][]) {
    const add = level ? ITEMS[id].stats?.[level - 1] : undefined;
    if (!add) continue;
    for (const [k, v] of Object.entries(add) as [keyof ItemStats, number][]) {
      if (k === "step") g.step *= v;
      else g[k] += v;
    }
  }
  hp = (hp + g.hp) * (1 + g.hpPct);
  st.dmg *= 1 + g.dmgPct;
  st.heldDmg *= (1 + g.dmgPct) * (1 + g.heldDmg);
  st.heldHaste *= 1 + g.heldHaste;
  st.armor += g.armor;
  st.speed *= g.step;
  st.regen += g.regen;
  st.haste *= 1 + g.haste;
  st.cdr += g.cdr;
  st.crit += g.crit;
  st.lifesteal += g.lifesteal;
  st.vsBuild *= 1 + g.vsBuild;
  st.cleave = Math.max(st.cleave, g.cleave);
  st.burn += g.burn;
  st.reflect += g.reflect;
  st.skillDmg *= 1 + g.skillDmg;
  st.goldRate = g.goldRate;
  st.buildHp = 1 + g.buildHp;
  st.towerDmg = 1 + g.towerDmg;
  st.mineGold = 1 + g.mineGold;
  st.recall = Math.min(0.8, g.recall);
  st.cdr = Math.min(0.6, st.cdr);
  st.armor = Math.min(0.7, st.armor);
  h.stat = st;
  hp = Math.round(hp);
  if (hp > u.maxHp) u.hp += hp - u.maxHp;
  u.maxHp = hp;
  u.hp = Math.min(u.hp, u.maxHp);
  u.dmg = (def.dmg + (u.kind !== "sheep" ? g.bite + (it.claw ? CLAW.bite[it.claw - 1] : 0) + (it.dragonfang ? DRAGONFANG.bite[it.dragonfang - 1] : 0) : 0)) * st.dmg;
}

/** How long a hero's steps take, times (quicker hooves, paws and boots). */
export function heroStep(kind: UnitKind, it: Partial<Record<ItemId, number>>): number {
  const boots = it.boots ? BOOTS.step[it.boots - 1] : 1;
  const storm = it.stormcloak ? STORMCLOAK.step[it.stormcloak - 1] : 1;
  return (kind === "sheep" ? 1 - 0.11 * (it.hooves ?? 0) : 1 - 0.09 * (it.paws ?? 0)) * boots * storm;
}

/** The hero behind something (a hero, a summoned cub's master, a sheep's tower or fire). */
function heroBehind(b: Battle, e: BUnit | BBuilding | null): (BUnit & { hero: HeroState }) | null {
  if (!e) return null;
  if (isUnit(e) && isHero(e)) return e;
  if (e.owner >= 0) {
    const o = b.byId.get(e.owner);
    return o && isHero(o) ? o : null;
  }
  return null;
}

function heroesNear(b: Battle, team: Team, p: Pt, r: number): (BUnit & { hero: HeroState })[] {
  return b.units.filter((u): u is BUnit & { hero: HeroState } => isHero(u) && !u.dead && u.team === team && Math.hypot(u.x + u.size / 2 - p.x, u.y + u.size / 2 - p.y) <= r);
}

function giveXp(b: Battle, u: BUnit & { hero: HeroState }, xp: number) {
  const h = u.hero;
  if (!isHunterKind(u.kind) || h.level >= HUNTER_MAX_LEVEL) return;
  h.xp += xp;
  let up = 0;
  while (h.level < HUNTER_MAX_LEVEL && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    h.points++;
    up++;
  }
  if (h.level >= HUNTER_MAX_LEVEL) h.xp = 0;
  if (up) {
    refreshHero(b, u);
    if (h.pilot) say(b, `Level ${h.level}! A skill point to spend (🌟).`, tm(u), h.pilot);
  }
}

/** A hero is cooped up once it's stayed in its own base this long without a break: the other side's fighters it knocks out there earn it nothing. */
export const COOPED_AFTER = 30;
export const coopedUp = (b: Pick<Battle, "t">, u: BUnit) => !!u.hero && u.hero.homeSince >= 0 && b.t - u.hero.homeSince >= COOPED_AFTER;

function pay(h: HeroState, gold: number, trophies = 0) {
  h.gold += gold;
  h.trophies += trophies;
  h.earned += gold + trophies * 10;
}

// --- Fighting ------------------------------------------------------------------------------------

/** How much harder than its kind's own bite a unit hits just now (level, items, howls, rampages). */
function powerOf(b: Battle, u: BUnit): number {
  const h = u.hero;
  let p = u.dmg / UNITS[u.kind].dmg;
  if (h && b.t < h.power.until) p *= h.power.mult;
  if (h) p *= 1 + SHRINE.dmg * b.shrines[tm(u)];
  if (b.t < u.buffUntil) p *= u.buffMul;
  return p;
}

function shot(b: Battle, kind: ShotKind, team: Side, from: Pt, to: Pt, r?: number, who?: number) {
  b.shots.push({ kind, team, x0: from.x, y0: from.y, x1: to.x, y1: to.y, at: b.t, r, who });
}

/** Pay a hero trophies (and gold), with a "+N 🏆" over where they were won, for its eyes. */
function reward(b: Battle, hu: BUnit & { hero: HeroState }, at: Pt, trophies: number, gold = 0) {
  pay(hu.hero, gold, trophies);
  if (trophies > 0) shot(b, "trophy", hu.team, at, at, Math.round(trophies * 10) / 10, hu.id);
}

/** Hurt something (armour, guards and charms counted); it falls at no health. */
function hurt(b: Battle, target: BUnit | BBuilding, amount: number, from: BUnit | BBuilding | null, melee = false) {
  if (target.dead || amount <= 0) return;
  // Nobody knocks down their own side's buildings (a castle just taken, say), and a castle just taken can't be hurt at all.
  if (from && !isUnit(target) && from.team === target.team) return;
  if (!isUnit(target) && target.tier === TIER.castle && b.t < target.lockedUntil) return;
  // A sheep's copy: gone at a touch (and worth nothing).
  if (isUnit(target) && target.kind === "decoy") {
    target.dead = true;
    b.byId.delete(target.id);
    shot(b, "puff", target.team, centre(target), centre(target), 0.6);
    return;
  }
  // Shooting up a hill: a miss now and then (more, the higher it is).
  if (from && !melee && !casting && !areaHit) {
    const up = Math.min(2, heightOf(b, target) - heightOf(b, from));
    if (up > 0 && ((Math.floor(b.t * 1013) + from.id * 7 + target.id * 13) % 100) / 100 < HILL_MISS * up) {
      shot(b, "miss", from.team, centre(from), centre(target));
      return;
    }
  }
  let dmg = amount;
  const attacker = from && isUnit(from) ? from : null;
  if (isUnit(target)) {
    const h = target.hero;
    if (h) {
      if (b.t < h.soarUntil) return;
      // A hunter is a sheep's worst fear.
      if (attacker && isHunter(attacker) && target.kind === "sheep") dmg *= casting ? SPELL_VS_SHEEP : HUNTER_VS_SHEEP;
      dmg *= 1 - h.stat.armor;
      if (b.t < h.guard.until) dmg *= h.guard.mult;
      if (b.t < h.shellUntil) dmg *= h.shellMult;
      if (b.t < h.dodgeUntil) dmg *= 0.5;
      const who = heroBehind(b, from);
      // An orangutan shrugs off much of what enemy heroes do to it.
      if (target.kind === "orangutan" && who && who.team !== target.team) dmg *= APE_VS_HEROES;
      if (who && who.team !== target.team) {
        h.hitBy[who.id] = b.t;
        who.hero.aggroAt = b.t;
      }
      if (h.recallAt && from) h.recallAt = 0;
      const coat = h.items.coat ?? 0;
      const back = (coat && melee ? COAT.reflect[coat - 1] : 0) + h.stat.reflect;
      if (back && attacker && attacker.team !== target.team) hurt(b, attacker, dmg * back, null);
    } else dmg *= 1 - UNITS[target.kind].armor;
  } else {
    if (!isSheepBuilt(target) && attacker?.hero && !fightersNear(b, tm(attacker), target)) dmg *= GUARDED;
    const thorns = isSheepBuilt(target) ? BUILDS[target.kind as BuildId].thorns : undefined;
    if (thorns && melee && attacker) {
      hurt(b, attacker, thorns, null);
      attacker.slowUntil = b.t + 1;
    }
    target.struckAt = b.t;
  }
  if (attacker?.hero && attacker.hero.stat.lifesteal) attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * attacker.hero.stat.lifesteal);
  if (isUnit(target) && target.team === NEUTRAL) {
    // Stung by a sheep's tower, it goes for the tower (not the sheep, who may be miles off).
    const foe = from && !isUnit(from) ? from : (heroBehind(b, from) ?? attacker);
    if (foe && foe.team !== NEUTRAL) {
      if (target.target < 0) target.target = foe.id;
      if (target.camp >= 0) for (const id of b.camps[target.camp]?.ids ?? []) {
        const m = b.byId.get(id);
        if (m && !m.dead && m.target < 0) m.target = foe.id;
      }
    }
  }
  target.hp -= dmg;
  if (isUnit(target)) target.hurtAt = b.t;
  if (target.hp <= 0) {
    const h = isUnit(target) ? target.hero : null;
    if (h && h.items.phoenix && b.t >= h.phoenixAt) {
      h.phoenixAt = b.t + PHOENIX.every[h.items.phoenix - 1];
      target.hp = target.maxHp;
      shot(b, "heal", target.team, centre(target), centre(target), 2);
      if (h.pilot) say(b, "🕊️ Your phoenix feather brings you back!", "info", h.pilot);
      return;
    }
    fall(b, target, from);
  }
}

/** Are any of a side's fighters near a building? */
export function fightersNear(b: Battle, team: Team, s: BBuilding): boolean {
  const c = centre(s);
  let any = false;
  unitsNear(b, c.x, c.y, 9, (o) => {
    if (!any && !o.hero && !o.dead && o.team === team && gapOf(o, s) <= 8) any = true;
  });
  return any;
}

function creditFor(b: Battle, victim: BUnit | BBuilding, from: BUnit | BBuilding | null): (BUnit & { hero: HeroState }) | null {
  const direct = heroBehind(b, from);
  if (direct && direct.team !== victim.team) return direct;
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

function fall(b: Battle, target: BUnit | BBuilding, from: BUnit | BBuilding | null) {
  target.hp = 0;
  target.dead = true;
  const at = centre(target);
  if (isUnit(target) && target.team === NEUTRAL) {
    wildFall(b, target, from, at);
    return;
  }
  const foe = (1 - target.team) as Team;
  const credit = creditFor(b, target, from);
  if (isUnit(target)) {
    if (!target.hero) {
      // A fighter: trophies (and experience) for the other side's heroes nearby, shared out.
      const bounty = target.owner >= 0 ? 1 : UNITS[target.kind].bounty;
      const near = heroesNear(b, foe, at, SHARE_R);
      const each = (1 + 0.5 * (near.length - 1)) / Math.max(1, near.length);
      for (const hu of near) {
        hu.hero.minions++;
        // Cooped up in its own base: nothing for it (go out and meet them).
        if (coopedUp(b, hu)) continue;
        reward(b, hu, at, bounty * each);
        giveXp(b, hu, (bounty * 12 * each) / waveSize(b));
      }
      b.byId.delete(target.id);
      return;
    }
    const h = target.hero;
    h.deaths++;
    h.respawnAt = b.t + respawnTime(b.t);
    h.recallAt = 0;
    b.kills[foe]++;
    const worth = KILL_TROPHIES + Math.round((isHunterKind(target.kind) ? h.level : Object.values(h.items).reduce((n, v) => n + (v ?? 0), 0)) / 2);
    if (credit) {
      credit.hero.kills++;
      reward(b, credit, at, worth);
    }
    for (const [id, t] of Object.entries(h.hitBy)) {
      const u = b.byId.get(Number(id));
      if (!u || !isHero(u) || u === credit || t < b.t - 10) continue;
      u.hero.assists++;
      reward(b, u, at, ASSIST_TROPHIES);
    }
    for (const hu of heroesNear(b, foe, at, SHARE_R)) giveXp(b, hu, 60 + 12 * h.level);
    h.hitBy = {};
    const name = `${UNITS[target.kind].emoji} ${h.name}`;
    const text = credit ? `${UNITS[credit.kind].emoji} ${credit.hero.name} knocked out ${name}.` : `${name} was knocked out.`;
    say(b, b.kills[0] + b.kills[1] === 1 ? `First blood! ${text}` : text, foe);
    if (h.pilot) say(b, `Knocked out: back in ${respawnTime(b.t)} s.`, foe, h.pilot);
    return;
  }
  if (!isUnit(target) && target.tier === TIER.castle) {
    takeCastle(b, target, from);
    return;
  }
  if (isSheepBuilt(target)) {
    removeBuilding(b, target);
    const def = BUILDS[target.kind as BuildId];
    // Knocking down someone else's money farm pays; so does a tower.
    if (credit && credit.team === foe) {
      if (def.bounty) {
        reward(b, credit, at, 2, def.bounty);
        shot(b, "gold", foe, at, { x: at.x, y: at.y - 1 }, def.bounty);
        credit.hero.farmsBroken++;
        if (credit.hero.pilot) say(b, `${def.emoji} +${def.bounty} gold for their ${def.name.toLowerCase()}.`, foe, credit.hero.pilot);
      } else if (def.role === "tower") reward(b, credit, at, 3, 20);
      else credit.hero.farmsBroken++;
    }
    return;
  }
  b.wallVersion++;
  const [name, emoji] = STRUCT_NAME[tm(target)][target.kind as StructKind];
  for (const u of b.units)
    if (isHero(u) && u.team === foe) {
      if (target.kind !== "core") reward(b, u, at, STRUCT_TROPHIES, STRUCT_GOLD);
      giveXp(b, u, 120);
    }
  if (credit && credit.team === foe) credit.hero.structures++;
  const where = target.lane >= 0 ? ` (${b.laneNames[target.lane]}${b.mains > 1 ? " lane" : ""})` : "";
  if (target.kind === "core") {
    finish(b, foe, `${emoji} ${SIDE_NAME[tm(target)]}'s ${name} falls! ${SIDE_NAME[foe]} wins.`);
    return;
  }
  if (target.kind === "pen") say(b, `${emoji} ${SIDE_NAME[tm(target)]} lost a ${name.toLowerCase()}${where}: ${SIDE_NAME[foe]}'s fighters grow stronger (+${Math.round(FOLD_BOOST * 100)}% everywhere, and +${Math.round((MEGA - 1) * 100)}% more down that lane).`, foe);
  else say(b, `${emoji} ${SIDE_NAME[tm(target)]} lost a ${name.toLowerCase()}${where}.`, foe);
}

/** A wild animal falls: trophies for the side that took it, shared between the heroes near (Old Tusk: lots, for everyone). */
function wildFall(b: Battle, target: BUnit, from: BUnit | BBuilding | null, at: Pt) {
  b.byId.delete(target.id);
  const by = heroBehind(b, from) ?? (from && isUnit(from) ? from : null);
  const side: Team | null = by && by.team !== NEUTRAL ? (by.team as Team) : null;
  const bounty = UNITS[target.kind].bounty;
  if (target.kind === "mammoth") {
    b.boss.nextAt = b.t + BOSS_AGAIN;
    if (side === null) {
      say(b, "🦣 Old Tusk has fallen.", "info");
      return;
    }
    for (const u of b.units)
      if (isHero(u) && u.team === side) {
        const near = !u.dead && Math.hypot(u.x + u.size / 2 - at.x, u.y + u.size / 2 - at.y) <= SHARE_R * 1.5;
        reward(b, u, near ? at : centre(u), near ? BOSS_NEAR_TROPHIES : BOSS_SIDE_TROPHIES, BOSS_GOLD);
        if (near) {
          giveXp(b, u, 600);
          u.hero.minions++;
        }
      }
    say(b, `🦣 ${SIDE_NAME[side]} brought down Old Tusk! ${BOSS_NEAR_TROPHIES} 🏆 for each hero there, ${BOSS_SIDE_TROPHIES} for the rest, and ${BOSS_GOLD} gold each.`, side);
    return;
  }
  if (side === null) return;
  // A great beast: the full bounty and gold for every hero of that side near.
  // The hero behind the blow that felled it (its tower's sheep, say) counts as there, however far off.
  const withKiller = (near: (BUnit & { hero: HeroState })[]) => (by && isHero(by) && !by.dead && !near.includes(by) ? [...near, by] : near);
  if (BEAST_KINDS.includes(target.kind as WildKind)) {
    const near = withKiller(heroesNear(b, side, at, SHARE_R * 1.2));
    for (const hu of near) {
      reward(b, hu, at, bounty, BEAST_GOLD);
      giveXp(b, hu, 300);
      hu.hero.minions++;
    }
    say(b, `${UNITS[target.kind].emoji} ${SIDE_NAME[side]} brought down ${UNITS[target.kind].name}: ${bounty} 🏆 and ${BEAST_GOLD} gold for each hero there.`, side);
    return;
  }
  const near = withKiller(heroesNear(b, side, at, SHARE_R));
  const each = (1 + 0.5 * (near.length - 1)) / Math.max(1, near.length);
  for (const hu of near) {
    reward(b, hu, at, bounty * each);
    giveXp(b, hu, bounty * 15 * each);
    hu.hero.minions++;
  }
}

function removeBuilding(b: Battle, s: BBuilding) {
  s.dead = true;
  b.buildings.delete(s.id);
  for (let yy = s.y; yy < s.y + s.size; yy++) for (let xx = s.x; xx < s.x + s.size; xx++) if (inside(b, xx, yy) && b.bAt[idx(b, xx, yy)] === s.id) b.bAt[idx(b, xx, yy)] = -1;
  b.wallVersion++;
}

function finish(b: Battle, winner: Team | null, text: string) {
  b.over = true;
  b.winner = winner;
  say(b, text, winner ?? "info");
}

/** A unit's own blow (a fighter's, or a hero's bite, swipe, fire or pebble). */
function strike(b: Battle, u: BUnit, target: BUnit | BBuilding) {
  const def = UNITS[u.kind];
  const h = u.hero;
  let base = u.dmg * (b.t < u.buffUntil ? u.buffMul : 1);
  if (h && b.t < h.power.until) base *= h.power.mult;
  if (h) base *= 1 + SHRINE.dmg * b.shrines[tm(u)];
  let stun = 0;
  if (h && b.t < h.maulUntil) {
    base *= h.maulMult;
    stun = 1.2;
    h.maulUntil = 0;
  }
  let crit = false;
  const roll = ((Math.floor(b.t * 997) + u.id * 31) % 100) / 100;
  if (h && h.stat.crush && roll < h.stat.crush) {
    base *= 3;
    crit = true;
  } else if (h && h.stat.crit && roll < h.stat.crit + h.stat.crush) {
    base *= 2;
    crit = true;
  }
  const vb = h ? h.stat.vsBuild : def.vsBuild;
  const from = centre(u);
  const to = centre(target);
  u.fx = Math.sign(Math.round(to.x - from.x));
  u.fy = Math.sign(Math.round(to.y - from.y));
  shot(b, crit ? "crit" : def.shot, u.team, from, to);
  u.struckAt = b.t;
  const haste = h ? h.stat.haste * (b.t < h.haste.until ? h.haste.mult : 1) : 1;
  u.nextAttack = b.t + def.cd / haste;
  hurt(b, target, isUnit(target) ? base : base * vb, u, def.range < 1);
  if (stun && isUnit(target)) target.stunUntil = Math.max(target.stunUntil, b.t + stun);
  // Cleave: everything right round what was bitten; splash: fire spreading.
  const around = h ? Math.max(h.stat.cleave ? 1.2 : 0, h.stat.splash) : (def.splash ?? 0);
  if (around > 0) {
    const share = h?.stat.cleave ? Math.min(1, h.stat.cleave) : 0.6;
    for (const o of enemiesAround(b, u.team, to, around)) if (o !== target && (u.team !== NEUTRAL || isUnit(o))) hurt(b, o, (isUnit(o) ? base : base * vb) * share, u);
  }
  if (h && h.stat.burn) b.zones.push({ x: to.x, y: to.y, r: 1, until: b.t + 2, dps: h.stat.burn, vsBuild: 1.5, team: tm(u), owner: u.id });
  if (h && h.items.stormhammer && !target.dead) bounceFrom(b, u, target, STORMHAMMER.hops[h.items.stormhammer - 1], 3.5, (o) => o !== target && hurt(b, o, base * 0.5, u), "zap");
}

// --- The shop ------------------------------------------------------------------------------------

export const atShop = (b: Battle, u: BUnit) => !u.dead && Math.hypot(u.x + u.size / 2 - b.fountains[tm(u)].x, u.y + u.size / 2 - b.fountains[tm(u)].y) <= SHOP_R;

/** Item slots in use: one for each different item. */
export const slotsUsed = (h: HeroState) => Object.values(h.items).filter((n) => (n ?? 0) > 0).length;
export const armedWith = (h: HeroState) => HELD_IDS.filter((i) => i !== "coat" && (h.items[i] ?? 0) > 0).length;
/** Trophies back for selling an item: half of what it cost. */
export const sellValue = (h: HeroState, id: ItemId) => Math.floor(ITEMS[id].costs.slice(0, h.items[id] ?? 0).reduce((n, c) => n + c, 0) / 2);

export const isItem = (id: ShopId): id is ItemId => id in ITEMS;
export const isTech = (id: ShopId): id is TechId => id in TECH;

/** What something costs (and in what) at a hero's next level of it; null: there's no more. */
export function priceOf(u: BUnit, id: ShopId): { cost: number; in: "trophies" | "gold" } | null {
  const h = u.hero;
  if (!h) return null;
  if (isItem(id)) {
    const level = h.items[id] ?? 0;
    return level < ITEMS[id].costs.length ? { cost: ITEMS[id].costs[level], in: "trophies" } : null;
  }
  if (isTech(id)) {
    const level = h.tech[id] ?? 0;
    return level < TECH[id].costs.length ? { cost: TECH[id].costs[level], in: "gold" } : null;
  }
  return (h.pouch[id] ?? 0) < POUCH_MAX ? { cost: POWERUPS[id].cost, in: "gold" } : null;
}

/** Why a hero can't buy this just now (null: it can). */
export function whyNotBuy(b: Battle, u: BUnit, id: ShopId): string | null {
  const h = u.hero;
  if (!h) return "Only heroes shop.";
  const sheep = u.kind === "sheep";
  if (isItem(id)) {
    const g = ITEMS[id].group;
    if ((g === "held" || g === "sheep") && !sheep) return "That's for sheep.";
    if (g === "hunter" && sheep) return "That's for hunters.";
  } else if (isTech(id)) {
    if (!sheep) return "That's for sheep: they build.";
  } else if (POWERUPS[id].hunters && sheep) return "That's for hunters.";
  const price = priceOf(u, id);
  if (!price) return isItem(id) || isTech(id) ? "You have the best of it." : `Your pouch holds ${POUCH_MAX}.`;
  if (u.dead) return "You're out till you come back.";
  if (!atShop(b, u)) return "Go home to shop (H).";
  if (isItem(id) && !h.items[id] && slotsUsed(h) >= ITEM_SLOTS) return `Your ${ITEM_SLOTS} item slots are full: sell one first.`;
  if (price.in === "trophies" && h.trophies < price.cost) return `It costs ${price.cost} trophies.`;
  if (price.in === "gold" && h.gold < price.cost) return `It costs ${price.cost} gold.`;
  return null;
}

export function buy(b: Battle, u: BUnit, id: ShopId): boolean {
  if (whyNotBuy(b, u, id)) return false;
  const h = u.hero!;
  const price = priceOf(u, id)!;
  if (price.in === "trophies") h.trophies -= price.cost;
  else h.gold -= price.cost;
  if (isItem(id)) h.items[id] = (h.items[id] ?? 0) + 1;
  else if (isTech(id)) {
    h.tech[id] = (h.tech[id] ?? 0) + 1;
    // Masonry toughens the sheep's buildings already up.
    if (id === "masonry") {
      const k = (1 + 0.3 * h.tech.masonry!) / (1 + 0.3 * (h.tech.masonry! - 1));
      for (const s of b.buildings.values())
        if (s.owner === u.id) {
          const more = Math.round(s.maxHp * (k - 1));
          s.maxHp += more;
          s.hp += more;
        }
    }
  } else h.pouch[id] = (h.pouch[id] ?? 0) + 1;
  refreshHero(b, u);
  return true;
}

/** Sell an item back (anywhere), for half its trophies, to free a slot. */
export function sellItem(b: Battle, u: BUnit, id: ItemId): boolean {
  const h = u.hero;
  if (!h || !h.items[id] || u.dead) return false;
  h.trophies += sellValue(h, id);
  delete h.items[id];
  delete h.itemReady[id];
  refreshHero(b, u);
  return true;
}

// --- Building ------------------------------------------------------------------------------------

/** How many attack towers a sheep may have (more with a garrison); another takes the oldest away. */
export const towerMax = (h: HeroState) => TOWER_MAX + GARRISON_TOWERS * (h.tech.garrison ?? 0);

/** How many money farms a sheep may have (more with land deeds). */
export const moneyMax = (h: HeroState) => MONEY_MAX + DEED_FARMS * (h.tech.deeds ?? 0);

/** Which of the five zones (0 home … 4 their base) a spot is in for a side: by how far it is from its core toward theirs. */
export function farmZone(b: Pick<Battle, "cores">, team: Team, x: number, y: number): number {
  const own = b.cores[team];
  const theirs = b.cores[1 - team];
  const a = Math.hypot(x + 0.5 - own.x, y + 0.5 - own.y);
  const z = Math.hypot(x + 0.5 - theirs.x, y + 0.5 - theirs.y);
  return clamp(Math.floor((a / Math.max(1, a + z)) * FARM_ZONES.length), 0, FARM_ZONES.length - 1);
}

/** How much more a money farm earns here than at home (×1 up to ×5). */
export const farmBonus = (b: Pick<Battle, "cores">, team: Team, x: number, y: number) => FARM_ZONES[farmZone(b, team, x, y)];

/** The tile beside a hero that way (just past its body: a hero two tiles across builds beyond it going down or right). */
export const buildSpot = (u: { x: number; y: number; size?: number }, dir: Dir) => {
  const [dx, dy] = DIRV[dir];
  const size = u.size ?? 1;
  return { x: u.x + (dx > 0 ? size : dx), y: u.y + (dy > 0 ? size : dy) };
};

export const mineOf = (b: Battle, u: BUnit, role: "wall" | "money" | "tower") => [...b.buildings.values()].filter((s) => s.owner === u.id && roleOf(s) === role);

/** Why a sheep can't build this that way just now (null: it can). */
export function whyNotBuild(b: Battle, u: BUnit, dir: Dir, id: BuildId): string | null {
  const h = u.hero;
  const ape = u.kind === "orangutan";
  if (!h || (u.kind !== "sheep" && !ape)) return "Only sheep (and orangutans) build.";
  if (u.dead) return "You're out.";
  const def = BUILDS[id];
  if (ape && !def.orangutan) return "An orangutan drops vine posts and makes money oases.";
  if (!ape && def.orangutan) return "Only an orangutan makes that.";
  if (id === "oasis" && [...b.buildings.values()].filter((s) => !s.dead && s.owner === u.id && s.kind === "oasis").length >= OASIS.max) return `You have ${OASIS.max} money oases.`;
  if (def.upgradeOnly) return `Made by upgrading (⬆) a ${BUILDS[BUILD_IDS.find((k) => BUILDS[k].upgrade?.to === id)!].name.toLowerCase()}.`;
  if (def.needs && !h.tech[def.needs]) return `Buy ${TECH[def.needs].emoji} ${TECH[def.needs].name} first.`;
  if (h.gold < def.cost) return `It costs ${def.cost} gold.`;

  if (def.role === "money" && mineOf(b, u, "money").length >= moneyMax(h)) return `You have ${moneyMax(h)} money farms${(h.tech.deeds ?? 0) < TECH.deeds.costs.length ? ": land deeds make room for more" : ""}.`;
  const { x, y } = buildSpot(u, dir);
  if (!inside(b, x, y) || b.land[idx(b, x, y)]) return "Nowhere to build there.";
  if (b.bAt[idx(b, x, y)] >= 0 && !b.buildings.get(b.bAt[idx(b, x, y)])?.dead) return "Something's there.";
  const theirs = b.fountains[1 - u.team];
  if (Math.hypot(x + 0.5 - theirs.x, y + 0.5 - theirs.y) < FOUNTAIN_CLEAR) return "Not by their fountain.";
  // Your own fountain's pool stays clear: heroes come back there.
  const own = b.fountains[tm(u)];
  if (Math.hypot(x + 0.5 - own.x, y + 0.5 - own.y) < 2.5) return "Not in your fountain.";
  let someone = false;
  unitsNear(b, x, y, 2, (o) => {
    if (!o.dead && x >= o.x && y >= o.y && x < o.x + o.size && y < o.y + o.size) someone = true;
  });
  if (someone) return "Someone's in the way.";
  // An orangutan swings over its own posts.
  if (ape) return null;
  // Nobody gets through buildings, so don't shut yourself in.
  let ways = 0;
  for (const [dx, dy] of DIR8.slice(0, 4)) {
    const nx = u.x + dx;
    const ny = u.y + dy;
    if ((nx !== x || ny !== y) && fits(b, u, nx, ny)) ways++;
  }
  if (!ways) return "That would wall you in.";
  return null;
}

function towerBoost(b: Battle, owner: number): number {
  const h = b.byId.get(owner)?.hero;
  return (1 + 0.3 * (h?.tech.sharp ?? 0)) * (h?.stat.towerDmg ?? 1);
}
const buildHp = (h: HeroState, id: BuildId, level = 1, paint: PaintId | null = null) => Math.round(BUILDS[id].hp * (1 + 0.35 * (h.tech.masonry ?? 0)) * (1 + TOWER_LEVEL_HP * (level - 1)) * (paint === "green" ? 1.6 : 1) * h.stat.buildHp);

export function buildAt(b: Battle, u: BUnit, dir: Dir, id: BuildId): boolean {
  if (whyNotBuild(b, u, dir, id)) return false;
  const h = u.hero!;
  const def = BUILDS[id];
  const { x, y } = buildSpot(u, dir);
  // Regular farms: fifty at most; the oldest goes. Towers the same (with half what went into it back).
  if (def.role === "wall") {
    const walls = mineOf(b, u, "wall");
    if (walls.length >= WALL_MAX) removeBuilding(b, walls.reduce((o, s) => (s.born < o.born ? s : o)));
  }
  if (def.role === "tower") {
    const towers = mineOf(b, u, "tower");
    if (towers.length >= towerMax(h)) {
      const old = towers.reduce((o, s) => (s.born < o.born ? s : o));
      h.gold += Math.floor(old.spent / 2);
      removeBuilding(b, old);
      if (h.pilot) say(b, `Your oldest tower came down to make room (${towerMax(h)} at most: a garrison makes room for more).`, "info", h.pilot);
    }
  }
  h.gold -= def.cost;
  h.built++;
  h.buildReady = b.t + BUILD_WAIT;
  addBuilding(b, id, tm(u), x, y, 1, buildHp(h, id), -1, -1, u.id, def.cost);
  return true;
}

/** What ⬆ would do to your building that way: what it becomes, its cost, and why not (null: it can). */
export function upgradeOf(b: Battle, u: BUnit, dir: Dir): { s: BBuilding; to: string; cost: number; why: string | null } | null {
  const h = u.hero;
  if (!h || u.kind !== "sheep") return null;
  const { x, y } = buildSpot(u, dir);
  if (!inside(b, x, y)) return null;
  const s = b.buildings.get(b.bAt[idx(b, x, y)]);
  if (!s || s.dead || s.owner !== u.id) return null;
  const def = BUILDS[s.kind as BuildId];
  let to: string;
  let cost: number;
  let why: string | null = null;
  if (def.role === "tower") {
    if (s.level < TOWER_LEVELS) {
      to = `${def.emoji}${s.level + 1}`;
      cost = towerUpCost(s.kind as BuildId, s.level);
    } else if (def.upgrade) {
      // A top-level sling tower becomes a wizard tower.
      to = BUILDS[def.upgrade.to].emoji;
      cost = def.upgrade.cost;
      if (def.upgrade.needs && !h.tech[def.upgrade.needs]) why = `Buy ${TECH[def.upgrade.needs].emoji} ${TECH[def.upgrade.needs].name} first.`;
    } else return { s, to: def.emoji, cost: 0, why: "It's as strong as it gets." };
  } else if (def.upgrade) {
    to = BUILDS[def.upgrade.to].emoji;
    cost = def.upgrade.cost;
    const need = def.upgrade.needs;
    const level = def.upgrade.level ?? 1;
    if (need && (h.tech[need] ?? 0) < level) why = `Buy ${TECH[need].emoji} ${TECH[need].name}${level > 1 ? ` ${level}` : ""} first.`;
  } else return { s, to: def.emoji, cost: 0, why: "It doesn't upgrade." };
  if (!why && h.gold < cost) why = `It costs ${cost} gold.`;
  return { s, to, cost, why };
}

export function upgradeAt(b: Battle, u: BUnit, dir: Dir): boolean {
  const up = upgradeOf(b, u, dir);
  if (!up || up.why) return false;
  const h = u.hero!;
  const s = up.s;
  const def = BUILDS[s.kind as BuildId];
  h.gold -= up.cost;
  s.spent += up.cost;
  if (def.role === "tower" && s.level < TOWER_LEVELS) {
    s.level++;
    const hp = buildHp(h, s.kind as BuildId, s.level, s.paint);
    s.hp += hp - s.maxHp;
    s.maxHp = hp;
  } else if (def.role === "tower" && def.upgrade) {
    s.kind = def.upgrade.to;
    s.level = 1;
    s.maxHp = s.hp = buildHp(h, def.upgrade.to, 1, s.paint);
    b.wallVersion++;
  } else if (def.upgrade) {
    s.kind = def.upgrade.to;
    s.maxHp = s.hp = buildHp(h, def.upgrade.to);
    b.wallVersion++;
  }
  h.buildReady = b.t + BUILD_WAIT;
  return true;
}

/** The tower of yours right beside you that 🎨 would paint (the nearest), if any. */
export function paintTarget(b: Battle, u: BUnit, at = -1): BBuilding | null {
  if (at >= 0) {
    const s = b.buildings.get(at);
    return s && !s.dead && s.owner === u.id && roleOf(s) === "tower" ? s : null;
  }
  let best: BBuilding | null = null;
  let bd = 3;
  buildingsNear(b, u.x, u.y, 3, (s) => {
    if (s.dead || s.owner !== u.id || roleOf(s) !== "tower") return;
    const g = gapOf(u, s);
    if (g < bd) {
      bd = g;
      best = s;
    }
  });
  return best;
}

/** Why 🎨 can't paint this colour just now (null: it can). */
export function whyNotPaint(b: Battle, u: BUnit, paint: PaintId, at = -1): string | null {
  const h = u.hero;
  if (!h || u.kind !== "sheep") return "Only sheep paint.";
  if (u.dead) return "You're out.";
  const s = paintTarget(b, u, at);
  if (!s) return "Tap one of your towers (or stand by one) to paint it.";
  if (s.paint === paint) return `It's ${PAINTS[paint].name.toLowerCase()} already.`;
  if (h.gold < PAINTS[paint].cost) return `${PAINTS[paint].name} paint costs ${PAINTS[paint].cost} gold.`;
  return null;
}

export function paintAt(b: Battle, u: BUnit, paint: PaintId, at = -1): boolean {
  if (whyNotPaint(b, u, paint, at)) return false;
  const h = u.hero!;
  const s = paintTarget(b, u, at)!;
  h.gold -= PAINTS[paint].cost;
  s.spent += PAINTS[paint].cost;
  const before = s.maxHp;
  s.paint = paint;
  s.maxHp = buildHp(h, s.kind as BuildId, s.level, paint);
  s.hp = Math.max(1, Math.round((s.hp * s.maxHp) / before));
  h.buildReady = b.t + BUILD_WAIT;
  b.wallVersion++;
  return true;
}

export function clearBuilding(b: Battle, u: BUnit, s: BBuilding) {
  if (s.owner !== u.id || !u.hero) return false;
  u.hero.gold += Math.floor(s.spent / 2);
  removeBuilding(b, s);
  return true;
}

/** A sheep's I J K L: build that way (or ⬆ upgrade), or (two quick taps at one of your own) take it down. */
function sheepAct(b: Battle, u: BUnit, dir: Dir, choice: BuildChoice) {
  const h = u.hero!;
  if (choice === "troop") return;
  if (b.t < h.buildReady) return;
  if (choice === "upgrade") {
    const up = upgradeOf(b, u, dir);
    if (!up) {
      if (h.pilot) say(b, "Face one of your own buildings to upgrade it.", "info", h.pilot);
    } else if (up.why) {
      if (h.pilot) say(b, up.why, "info", h.pilot);
    } else upgradeAt(b, u, dir);
    return;
  }
  const { x, y } = buildSpot(u, dir);
  const there = inside(b, x, y) ? b.buildings.get(b.bAt[idx(b, x, y)]) : undefined;
  const who = h.pilot ?? `ai${u.id}`;
  if (there && !there.dead) {
    if (there.owner !== u.id) {
      if (h.pilot) say(b, there.team === u.team ? "That's someone else's." : "Something's there.", "info", h.pilot);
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
  const why = whyNotBuild(b, u, dir, choice);
  if (why) {
    if (h.pilot) say(b, why, "info", h.pilot);
    return;
  }
  buildAt(b, u, dir, choice);
}

// --- Skills and powerups -------------------------------------------------------------------------

/** Why a hunter can't put a point into this skill (null: it can). */
export function whyNotLearn(u: BUnit, id: SkillId): string | null {
  const h = u.hero;
  if (!h || !isHunterKind(u.kind)) return "Only hunters have skills.";
  const s = SKILLS[id];
  if (s.kind !== "any" && s.kind !== u.kind) return `That's a ${s.kind}'s skill.`;
  const rank = h.skills[id] ?? 0;
  if (rank >= s.max) return "It's at its best.";
  if (h.points <= 0) return "No skill points: level up first.";
  if (h.level < TIER_LEVEL[s.tier]) return `Opens at level ${TIER_LEVEL[s.tier]}.`;
  const spent = Object.values(h.skills).reduce((n, v) => n + (v ?? 0), 0);
  if (spent < TIER_SPENT[s.tier]) return `Spend ${TIER_SPENT[s.tier]} points first.`;
  if (!rank && isActive(id) && h.slots.length >= SLOTS) return `Your ${SLOTS} keys are full.`;
  return null;
}

export function learnSkill(b: Battle, u: BUnit, id: SkillId): boolean {
  if (whyNotLearn(u, id)) return false;
  const h = u.hero!;
  h.points--;
  h.skills[id] = (h.skills[id] ?? 0) + 1;
  if (h.skills[id] === 1 && isActive(id)) h.slots.push(id);
  refreshHero(b, u);
  return true;
}

const facingOf = (u: BUnit): [number, number] => {
  const l = Math.hypot(u.fx, u.fy);
  return l ? [u.fx / l, u.fy / l] : [0, 1];
};

/** Fly or dash the way it faces. */
function dashBy(b: Battle, u: BUnit, dist: number, e: Extract<Effect, { type: "dash" }>, rank: number, power: number) {
  const [fx, fy] = facingOf(u);
  const start = centre(u);
  const sx = Math.sign(Math.round(fx * 2));
  const sy = Math.sign(Math.round(fy * 2));
  if (e.fly) {
    // Not over buildings (anyone's): it stops short of the first.
    let far = Math.round(dist);
    for (let d = 1; d <= far; d++) {
      const nx = Math.round(u.x + fx * d);
      const ny = Math.round(u.y + fy * d);
      let blocked = false;
      for (let yy = ny; yy < ny + u.size && !blocked; yy++)
        for (let xx = nx; xx < nx + u.size && !blocked; xx++) {
          const s = inside(b, xx, yy) ? b.buildings.get(b.bAt[idx(b, xx, yy)]) : undefined;
          if (s && !s.dead) blocked = true;
        }
      if (blocked) far = d - 1;
    }
    for (let d = far; d >= 1; d--) {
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
    u.hero!.soarUntil = b.t + 0.6;
    shot(b, "soar", u.team, start, centre(u), 1);
    return;
  }
  const hit = new Set<BUnit | BBuilding>();
  // In the air it goes over trees, rocks and water; it lands at the furthest spot it fits.
  let ax = u.x;
  let ay = u.y;
  let landX = u.x;
  let landY = u.y;
  for (let n = 0; n < Math.round(dist); n++) {
    if (!sx && !sy) break;
    const nx = ax + sx;
    const ny = ay + sy;
    if (!inside(b, nx, ny) || !inside(b, nx + u.size - 1, ny + u.size - 1)) break;
    // A building in the way: a charge smashes it; anything still standing stops it.
    const walls = new Set<BBuilding>();
    for (let yy = ny; yy < ny + u.size; yy++)
      for (let xx = nx; xx < nx + u.size; xx++) {
        const s = b.buildings.get(b.bAt[idx(b, xx, yy)]);
        if (s && !s.dead) walls.add(s);
      }
    if (walls.size && e.breaks)
      for (const s of walls)
        if (s.team !== u.team && targetable(b, s) && !hit.has(s)) {
          hit.add(s);
          hurt(b, s, e.breaks[rank - 1] * power, u);
        }
    if ([...walls].some((s) => !s.dead)) break;
    ax = nx;
    ay = ny;
    if (fits(b, u, ax, ay)) {
      landX = ax;
      landY = ay;
    }
    if (e.dmg)
      for (const o of enemiesAround(b, u.team, { x: ax + u.size / 2, y: ay + u.size / 2 }, 1.2))
        if (isUnit(o) && !hit.has(o)) {
          hit.add(o);
          hurt(b, o, e.dmg[rank - 1] * power, u);
        }
  }
  u.x = landX;
  u.y = landY;
  u.px = Math.round(start.x - u.size / 2);
  u.py = Math.round(start.y - u.size / 2);
  u.movedAt = b.t;
  u.ready = b.t + 0.25;
  shot(b, "dash", u.team, start, centre(u), u.size);
  if (e.bite) {
    const t = pickTarget(b, u, 1.5, "heroes");
    if (t) {
      hurt(b, t, u.dmg * e.bite * power, u, true);
      if (isUnit(t) && e.stun) t.stunUntil = Math.max(t.stunUntil, b.t + e.stun[rank - 1]);
      shot(b, "bite", u.team, centre(u), centre(t));
    }
  }
}

/** Things in a cone (or along a line) the way a unit faces. */
function inFront(b: Battle, u: BUnit, len: number, width: number, cone: boolean): (BUnit | BBuilding)[] {
  const c = centre(u);
  const [fx, fy] = facingOf(u);
  return enemiesAround(b, u.team, c, len + 1).filter((o) => {
    const p = centre(o);
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const a = dx * fx + dy * fy;
    if (a < -0.5 || a > len + o.size / 2) return false;
    const side = Math.abs(dx * -fy + dy * fx);
    if (cone) return Math.hypot(dx, dy) < 1.5 || side <= Math.max(0.8, a * Math.tan((38 * Math.PI) / 180)) + o.size / 2;
    return side <= width / 2 + o.size / 2;
  });
}

/** Bounce from enemy to enemy (and building to building). */
function bounceFrom(b: Battle, from: BUnit | BBuilding, first: BUnit | BBuilding, hops: number, range: number, hitFor: (e: BUnit | BBuilding) => void, kind: ShotKind) {
  const struck = new Set<BUnit | BBuilding>([first]);
  let at = first;
  shot(b, kind, from.team, centre(from), centre(first));
  hitFor(first);
  for (let j = 0; j < hops; j++) {
    const p = centre(at);
    let next: BUnit | BBuilding | null = null;
    let nd = range;
    for (const o of enemiesAround(b, from.team, p, range)) {
      if (struck.has(o) || (!isUnit(from) && !isSheepBuilt(from) && idle(o))) continue;
      const g = gapOf(at, o);
      if (g <= nd) {
        nd = g;
        next = o;
      }
    }
    if (!next) break;
    shot(b, kind, from.team, p, centre(next));
    struck.add(next);
    hitFor(next);
    at = next;
  }
}

/** Use a move: a hunter's skill on key `slot` (1–6), or a sheep's Scatter (1). */
export function castSlot(b: Battle, u: BUnit, slot: number): boolean {
  const h = u.hero;
  if (!h || u.dead || b.t < u.stunUntil) return false;
  if (u.kind === "sheep") {
    if (slot >= 2 && slot <= 1 + DEFENCES.length) return raiseDefence(b, u, DEFENCES[slot - 2]);
    if (slot !== 1 || b.t < h.moveReady) return false;
    h.moveReady = b.t + SCATTER.cd;
    h.speed = { mult: 1.8, until: b.t + 1.6 };
    h.dodgeUntil = b.t + 1;
    shot(b, "soar", u.team, centre(u), centre(u), 1);
    return true;
  }
  if (u.kind === "orangutan" && slot === SWING_SLOT) return swing(b, u);
  const id = h.slots[slot - 1];
  return id ? castSkill(b, u, id) : false;
}

/** The move number an orangutan's Swing goes by (its skills are 1–6). */
export const SWING_SLOT = 9;

/** An orangutan's I J K L: steer its troop that way (further from it each tap), or drop a vine post or make a money oasis there. */
function apeAct(b: Battle, u: BUnit, dir: Dir, choice: BuildChoice) {
  const h = u.hero!;
  if (choice === "vine" || choice === "oasis") {
    sheepAct(b, u, dir, choice);
    return;
  }
  // Anything else picked (the computer's heroes go for things this way): go for whatever's that way.
  if (choice !== "troop") {
    aimAt(b, u, dir);
    return;
  }
  {
    const [dx, dy] = DIRV[dir];
    let x = h.troop.x + dx * TROOP.step;
    let y = h.troop.y + dy * TROOP.step;
    const l = Math.hypot(x, y);
    if (l > TROOP.max) {
      x = (x / l) * TROOP.max;
      y = (y / l) * TROOP.max;
    }
    h.troop = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  }
}

/**
 * An orangutan's Swing: off on a vine the way it faces, landing as far as it
 * can up to SWING.dist tiles (over fences, buildings, rocks and cliffs; not
 * water, lava, sky or their fountain), half damage meanwhile. Crossing one of
 * its own vines on the way, or walking over one, sets it off again at once.
 */
export function swing(b: Battle, u: BUnit, chain = 0): boolean {
  const h = u.hero;
  if (!h || u.dead || b.t < u.stunUntil || u.kind !== "orangutan") return false;
  if (b.t < h.moveReady && chain === 0) return false;
  const dx = Math.sign(u.fx);
  const dy = Math.sign(u.fy) || (dx ? 0 : 1);
  const per = dx && dy ? Math.SQRT1_2 : 1;
  const foe = b.fountains[1 - tm(u)];
  let to: Pt | null = null;
  for (let k = Math.floor(SWING.dist * per); k >= 1 && !to; k--) {
    const x = u.x + dx * k;
    const y = u.y + dy * k;
    if (fits(b, u, x, y) && Math.hypot(x + 1 - foe.x, y + 1 - foe.y) > FOUNTAIN_R + 1.5) to = { x, y };
  }
  if (!to) {
    if (h.pilot && chain === 0) say(b, "Nowhere to swing to that way.", "info", h.pilot);
    return false;
  }
  const from = centre(u);
  u.px = u.x;
  u.py = u.y;
  u.x = to.x;
  u.y = to.y;
  u.movedAt = b.t;
  u.ready = b.t + 0.18;
  h.recallAt = 0;
  h.moveReady = b.t + SWING.cd;
  h.dodgeUntil = Math.max(h.dodgeUntil, b.t + 0.6);
  const land = centre(u);
  shot(b, "vine", u.team, from, land);
  // Over one of its own vines: straight off again (a few times at most in a row).
  if (chain < 5 && crossesOwnVine(b, u, from, land)) {
    h.moveReady = b.t;
    swing(b, u, chain + 1);
  }
  return true;
}

/** Does the way from a to z cross one of this orangutan's own vines? */
function crossesOwnVine(b: Battle, u: BUnit, a: Pt, z: Pt): boolean {
  for (const [p, q] of vinePairs(b)) {
    if (p.owner !== u.id) continue;
    if (segmentsCross(a, z, centre(p), centre(q))) return true;
  }
  return false;
}

function segmentsCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const cross = (o: Pt, p: Pt, q: Pt) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Why a sheep can't use one of its defences just now (null: it can). */
export function whyNotDefend(b: Battle, u: BUnit, id: DefenceId): string | null {
  const h = u.hero;
  if (!h || u.kind !== "sheep") return "Only sheep have those.";
  if (u.dead) return "You're out.";
  if (!h.items[id]) return `Buy ${ITEMS[id].emoji} ${ITEMS[id].name} at home first.`;
  const wait = (h.itemReady[id] ?? 0) - b.t;
  if (wait > 0) return `${ITEMS[id].emoji} ${ITEMS[id].name} is ready in ${Math.ceil(wait)} s.`;
  return null;
}

/** Everything of the other side's going for this hero: pointed elsewhere (or nowhere). */
function loseTrack(b: Battle, u: BUnit, to: (o: BUnit | BBuilding) => number) {
  for (const o of b.units) {
    if (o.dead || o.team === u.team) continue;
    if (o.target === u.id) o.target = to(o);
    if (o.hero && o.hero.force === u.id) o.hero.force = to(o);
  }
  for (const s of b.buildings.values()) if (s.target === u.id) s.target = to(s);
}

/** A sheep's defence, on its key: vanish, copies, a tough skin or a jump. */
export function raiseDefence(b: Battle, u: BUnit, id: DefenceId): boolean {
  const why = whyNotDefend(b, u, id);
  const h = u.hero;
  if (why || !h) {
    if (why && h?.pilot && h.items[id]) say(b, why, "info", h.pilot);
    return false;
  }
  const r = (h.items[id] ?? 1) - 1;
  const c = centre(u);
  if (id === "vanish") {
    h.vanishUntil = b.t + VANISH.dur[r];
    if (!(b.t < h.speed.until && h.speed.mult >= VANISH.speed)) h.speed = { mult: VANISH.speed, until: h.vanishUntil };
    h.itemReady[id] = b.t + VANISH.cd[r];
    h.recallAt = 0;
    loseTrack(b, u, () => -1);
    shot(b, "puff", u.team, c, c, 1.2);
  } else if (id === "decoy") {
    const n = DECOY.n[r];
    const start = Math.floor(b.t * 7 + u.id) % 8;
    const copies: BUnit[] = [];
    for (let i = 0; i < n; i++) {
      // Spread round all eight ways (every other one first).
      const k = (start + (i < 4 ? i * 2 : (i - 4) * 2 + 1)) % 8;
      const d = makeUnit(b, "decoy", u.team, u.x, u.y, u.lane);
      d.owner = u.id;
      d.expires = b.t + DECOY.dur[r];
      d.hp = u.hp;
      d.maxHp = u.maxHp;
      d.fx = DIR8[k][0];
      d.fy = DIR8[k][1];
      d.ready = b.t;
      copies.push(d);
    }
    h.itemReady[id] = b.t + DECOY.cd[r];
    // Whoever was after it: most likely after a copy now.
    loseTrack(b, u, (o) => {
      const pick = (o.id * 7 + Math.floor(b.t * 13)) % (n + 1);
      return pick < n ? copies[pick].id : u.id;
    });
    shot(b, "puff", u.team, c, c, 1.5);
  } else if (id === "shell") {
    h.shellUntil = b.t + SHELL.dur[r];
    h.shellMult = SHELL.mult[r];
    h.itemReady[id] = b.t + SHELL.cd[r];
    shot(b, "heal", u.team, c, c, 1);
  } else {
    // The way it's facing (straight down if it's never moved), as far as it can land.
    const dx = Math.sign(u.fx);
    const dy = Math.sign(u.fy) || (dx ? 0 : 1);
    const per = dx && dy ? Math.SQRT1_2 : 1;
    const foe = b.fountains[1 - tm(u)];
    let to: Pt | null = null;
    for (let k = Math.floor(BLINK.range[r] * per); k >= 1 && !to; k--) {
      const x = u.x + dx * k;
      const y = u.y + dy * k;
      if (fits(b, u, x, y) && Math.hypot(x + 0.5 - foe.x, y + 0.5 - foe.y) > FOUNTAIN_R + 1) to = { x, y };
    }
    if (!to) {
      if (h.pilot) say(b, "Nowhere to land that way.", "info", h.pilot);
      return false;
    }
    u.x = u.px = to.x;
    u.y = u.py = to.y;
    u.movedAt = b.t;
    u.ready = b.t + 0.1;
    h.recallAt = 0;
    h.itemReady[id] = b.t + BLINK.cd[r];
    shot(b, "blink", u.team, c, centre(u), 1);
  }
  return true;
}

/** A copy from a mirror flock: off one way, round what's in the way, till it's gone. */
function decoyStep(b: Battle, u: BUnit) {
  const owner = b.byId.get(u.owner);
  if (b.t >= u.expires || !owner || owner.dead) {
    u.dead = true;
    b.byId.delete(u.id);
    shot(b, "puff", u.team, centre(u), centre(u), 0.6);
    return;
  }
  // It looks like its sheep: the same health showing.
  u.hp = owner.hp;
  u.maxHp = owner.maxHp;
  if (b.t < u.ready) return;
  const k = DIR8.findIndex(([dx, dy]) => dx === Math.sign(u.fx) && dy === Math.sign(u.fy));
  for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const [dx, dy] = DIR8[(((k < 0 ? 0 : k) + turn) % 8 + 8) % 8];
    if (canStep(b, u, dx, dy)) {
      stepTo(b, u, dx, dy);
      return;
    }
  }
}

/** While a skill (spell) or a spell's fire or meteor is hurting things; and while burning ground or a landing hurts (no misses). */
let casting = false;
let areaHit = false;

export function castSkill(b: Battle, u: BUnit, id: SkillId): boolean {
  casting = true;
  try {
    return castSkillNow(b, u, id);
  } finally {
    casting = false;
  }
}

function castSkillNow(b: Battle, u: BUnit, id: SkillId): boolean {
  const h = u.hero;
  if (!h || u.dead || b.t < u.stunUntil) return false;
  const rank = h.skills[id] ?? 0;
  const def = SKILLS[id];
  if (!rank || !def.cd || b.t < (h.ready[id] ?? 0)) return false;
  h.ready[id] = b.t + def.cd[rank - 1] * (1 - h.stat.cdr);
  const e = def.effect;
  const r = rank - 1;
  const c = centre(u);
  const power = powerOf(b, u) * h.stat.skillDmg;
  // How much more than its kind's own a hero's buildings bonus is (wrecking claws, smashing blows).
  const buildBonus = h.stat.vsBuild / UNITS[u.kind].vsBuild;
  const hitAll = (list: (BUnit | BBuilding)[], dmg: number, vsBuild = 1) => {
    for (const o of list) hurt(b, o, isUnit(o) ? dmg : dmg * vsBuild * buildBonus, u);
  };
  switch (e.type) {
    case "buff":
      if (e.speed) h.speed = { mult: e.speed[r], until: b.t + e.dur[r] };
      if (e.haste) h.haste = { mult: e.haste[r], until: b.t + e.dur[r] };
      if (e.dmg) h.power = { mult: e.dmg[r], until: b.t + e.dur[r] };
      if (e.guard) h.guard = { mult: e.guard[r], until: b.t + e.dur[r] };
      shot(b, "howl", u.team, c, c, 1.5);
      break;
    case "heal": {
      const over = e.over ?? 3;
      if (over <= 0.5) u.hp = Math.min(u.maxHp, u.hp + e.pct[r] * u.maxHp);
      else h.hot = { mult: (e.pct[r] * u.maxHp) / over, until: b.t + over };
      if (e.guard) h.guard = { mult: e.guard[r], until: b.t + over };
      shot(b, "heal", u.team, c, c, 1);
      break;
    }
    case "team":
      for (const o of b.units)
        if (o.team === u.team && !o.dead && Math.hypot(o.x + o.size / 2 - c.x, o.y + o.size / 2 - c.y) <= e.r) {
          o.buffMul = Math.max(b.t < o.buffUntil ? o.buffMul : 1, 1 + e.dmg[r]);
          o.buffUntil = b.t + e.dur;
        }
      shot(b, "howl", u.team, c, c, e.r);
      break;
    case "summon":
      for (let n = 0; n < e.n[r]; n++) {
        const m = makeUnit(b, "cub", u.team, 0, 0, h.lane);
        const spot = spawnSpot(b, m, c, n + 1);
        m.x = m.px = spot.x;
        m.y = m.py = spot.y;
        m.owner = u.id;
        m.expires = b.t + e.dur;
        m.maxHp = m.hp = 250 + 30 * h.level;
        m.dmg = 12 + 2.5 * h.level;
      }
      shot(b, "summon", u.team, c, c, 2);
      break;
    case "maul":
      h.maulUntil = b.t + 4;
      h.maulMult = e.mult[r];
      break;
    case "plant": {
      // One tree two tiles ahead, or a ring of them round you.
      const lasting = 1 + 0.25 * (h.skills.grove ?? 0);
      const fx = Math.sign(u.fx);
      const fy = Math.sign(u.fy) || (fx ? 0 : 1);
      const spots: Pt[] =
        e.trees === 1
          ? [{ x: c.x + fx * 2.5, y: c.y + fy * 2.5 }]
          : Array.from({ length: e.trees }, (_, i) => {
              const a = (i / e.trees) * Math.PI * 2 + Math.atan2(fy, fx);
              return { x: c.x + Math.cos(a) * 3, y: c.y + Math.sin(a) * 3 };
            });
      for (const p of spots) {
        const t = makeUnit(b, "tree", u.team, 0, 0, nearestMainLane(b, p));
        const spot = spawnSpot(b, t, p, 0);
        t.x = t.px = spot.x;
        t.y = t.py = spot.y;
        t.owner = u.id;
        t.expires = b.t + e.dur[r] * lasting;
        t.maxHp = t.hp = Math.round(e.hp[r] * lasting * (1 + 0.04 * h.level));
        t.grow = { call: e.call ?? "monkey", n: e.n[r], every: e.every, level: h.level };
        t.nextAttack = b.t + 1;
        shot(b, "leaf", u.team, c, centre(t), 1);
      }
      break;
    }
    case "vines": {
      let best: BUnit | null = null;
      for (const o of b.units)
        if (o.hero && !o.dead && o.team !== u.team && o.team !== NEUTRAL && targetable(b, o) && gapOf(u, o) <= e.range && (!best || gapOf(u, o) < gapOf(u, best))) best = o;
      if (!best) {
        h.ready[id] = 0;
        if (h.pilot) say(b, "No enemy hero near enough to wrap.", "info", h.pilot);
        return false;
      }
      hurt(b, best, e.dmg[r] * power, u);
      best.stunUntil = Math.max(best.stunUntil, b.t + e.root[r]);
      best.slowUntil = Math.max(best.slowUntil, b.t + e.root[r] + e.slow[r]);
      shot(b, "vine", u.team, c, centre(best));
      break;
    }
    case "mend": {
      let mended = 0;
      buildingsNear(b, c.x, c.y, e.r + 2, (s) => {
        if (s.dead || s.team !== u.team || s.hp >= s.maxHp || distTo(s, c) > e.r) return;
        s.hp = Math.min(s.maxHp, s.hp + s.maxHp * e.pct[r]);
        mended++;
      });
      if (!mended && h.pilot) say(b, "Nothing of yours near needs mending.", "info", h.pilot);
      shot(b, "heal", u.team, c, c, e.r);
      break;
    }
    case "nova": {
      const list = enemiesAround(b, u.team, c, e.r[r] + u.size / 2);
      hitAll(list, e.dmg[r] * power, e.vsBuild ?? 1);
      for (const o of list)
        if (isUnit(o)) {
          if (e.stun) o.stunUntil = Math.max(o.stunUntil, b.t + e.stun[r]);
          if (e.slow) o.slowUntil = b.t + e.slow;
        }
      if (e.guard) h.guard = { mult: 0.6, until: b.t + e.guard };
      shot(b, e.stun && !e.vsBuild ? "roar" : "quake", u.team, c, c, e.r[r] + u.size / 2);
      break;
    }
    case "quake": {
      for (const o of enemiesAround(b, u.team, c, e.r[r])) {
        if (isUnit(o)) {
          hurt(b, o, e.dmgUnit[r] * power, u);
          o.slowUntil = b.t + 1.5;
        } else hurt(b, o, e.dmgBuild[r] * power * buildBonus, u);
      }
      shot(b, "quake", u.team, c, c, e.r[r]);
      break;
    }
    case "cone": {
      hitAll(inFront(b, u, e.len, 0, true), e.dmg[r] * power, e.vsBuild ?? 1);
      const [fx, fy] = facingOf(u);
      shot(b, "breath", u.team, c, { x: c.x + fx * e.len, y: c.y + fy * e.len }, e.len);
      break;
    }
    case "line": {
      hitAll(inFront(b, u, e.len, 1.6, false), e.dmg[r] * power, e.vsBuild ?? 1);
      const [fx, fy] = facingOf(u);
      shot(b, "boulder", u.team, c, { x: c.x + fx * e.len, y: c.y + fy * e.len });
      break;
    }
    case "bounce": {
      const first = pickTarget(b, u, UNITS[u.kind].range + 2.5, "heroes");
      if (!first) {
        h.ready[id] = b.t + 0.5;
        return false;
      }
      bounceFrom(b, u, first, e.hops[r], e.range, (o) => hurt(b, o, isUnit(o) ? e.dmg[r] * power : e.dmg[r] * power * (e.vsBuild ?? 1) * buildBonus, u), e.shot);
      break;
    }
    case "rain": {
      const [fx, fy] = facingOf(u);
      const at = { x: clamp(c.x + fx * e.ahead, 1, b.w - 1), y: clamp(c.y + fy * e.ahead, 1, b.h - 1) };
      b.pending.push({ at: b.t + e.delay, x: at.x, y: at.y, r: e.r, dmg: e.dmg[r] * power, vsBuild: (e.vsBuild ?? 1) * buildBonus, team: tm(u), owner: u.id, smash: false, spell: true });
      break;
    }
    case "zone":
      b.zones.push({ x: c.x, y: c.y, r: e.r, until: b.t + e.dur, dps: e.dps[r] * power, vsBuild: (e.vsBuild ?? 1) * buildBonus, team: tm(u), owner: u.id, spell: true });
      break;
    case "dash":
      dashBy(b, u, e.dist[r], e, rank, power);
      break;
    default:
      return false;
  }
  return true;
}

/** Use a powerup from the pouch. */
export function firePowerup(b: Battle, u: BUnit, id: PowerupId): boolean {
  const h = u.hero;
  if (!h || u.dead || !(h.pouch[id] ?? 0)) return false;
  if (POWERUPS[id].hunters && u.kind === "sheep") return false;
  h.pouch[id] = (h.pouch[id] ?? 1) - 1;
  const c = centre(u);
  const [fx, fy] = facingOf(u);
  const ahead = (d: number) => ({ x: clamp(c.x + fx * d, 1, b.w - 1), y: clamp(c.y + fy * d, 1, b.h - 1) });
  switch (id) {
    case "meat":
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.5);
      shot(b, "heal", u.team, c, c, 1);
      break;
    case "bomb": {
      const at = ahead(5);
      b.pending.push({ at: b.t + 0.6, x: at.x, y: at.y, r: 3, dmg: 200, vsBuild: 1.5, team: tm(u), owner: u.id, smash: true });
      shot(b, "flask", u.team, c, at);
      break;
    }
    case "firejar": {
      const at = ahead(4);
      b.zones.push({ x: at.x, y: at.y, r: 2.5, until: b.t + 6, dps: 60, vsBuild: 2, team: tm(u), owner: u.id });
      shot(b, "flask", u.team, c, at);
      break;
    }
    case "stampede": {
      for (const o of inFront(b, u, 16, 2.2, false)) {
        if (isUnit(o)) hurt(b, o, 150, u);
        else if (isSheepBuilt(o) && roleOf(o) !== "tower") hurt(b, o, o.hp + 1, u);
        else hurt(b, o, 400, u);
      }
      shot(b, "stampede", u.team, c, ahead(16));
      break;
    }
    case "drum":
      for (const o of enemiesAround(b, u.team, c, 4)) {
        if (isUnit(o)) {
          o.stunUntil = Math.max(o.stunUntil, b.t + 1.5);
          hurt(b, o, 60, u);
        } else if (isSheepBuilt(o) && roleOf(o) === "wall") hurt(b, o, o.hp + 1, u);
      }
      shot(b, "roar", u.team, c, c, 4);
      break;
  }
  return true;
}

// --- Each step -----------------------------------------------------------------------------------

function heroAct(b: Battle, u: BUnit, inp: BattleInput) {
  const h = u.hero!;
  if (inp.buy) {
    const why = whyNotBuy(b, u, inp.buy);
    if (why && h.pilot) say(b, why, "info", h.pilot);
    else buy(b, u, inp.buy);
    inp.buy = null;
  }
  if (inp.sell) {
    sellItem(b, u, inp.sell);
    inp.sell = null;
  }
  if (inp.tint) {
    const why = whyNotPaint(b, u, inp.tint, inp.tintAt);
    if (why) {
      if (h.pilot) say(b, why, "info", h.pilot);
    } else paintAt(b, u, inp.tint, inp.tintAt);
    inp.tint = null;
  }
  if (inp.target >= 0) {
    const e = entity(b, inp.target);
    if (e && !e.dead && e.team !== u.team) {
      if (targetable(b, e)) {
        h.force = e.id;
        h.forceUntil = b.t + 60;
      } else if (h.pilot) say(b, "That can't be hurt yet: knock down what's in front of it first.", "info", h.pilot);
    }
    inp.target = -1;
  }
  if (inp.learn) {
    const why = whyNotLearn(u, inp.learn);
    if (why && h.pilot) say(b, why, "info", h.pilot);
    else learnSkill(b, u, inp.learn);
    inp.learn = null;
  }
  if (u.dead) {
    inp.act = null;
    inp.ability = 0;
    inp.recall = false;
    inp.use = null;
    return;
  }
  if (inp.recall) {
    inp.recall = false;
    if (!h.recallAt && !atShop(b, u)) {
      const wait = Math.round(RECALL_TIME * (1 - h.stat.recall) * 10) / 10;
      h.recallAt = b.t + wait;
      if (h.pilot) say(b, `Going home in ${wait} s: keep still.`, "info", h.pilot);
    }
  }
  const stunned = b.t < u.stunUntil;
  if (inp.ability) {
    if (!stunned) castSlot(b, u, inp.ability);
    inp.ability = 0;
  }
  if (inp.use) {
    if (!stunned) firePowerup(b, u, inp.use);
    inp.use = null;
  }
  if (inp.act) {
    if (!stunned) {
      if (u.kind === "sheep") sheepAct(b, u, inp.act, inp.build);
      else if (u.kind === "orangutan") apeAct(b, u, inp.act, inp.build);
      else aimAt(b, u, inp.act);
    }
    inp.act = null;
  }
  // A person's hero with something to go for and no way held: it walks there by itself.
  const goal = h.pilot && h.force >= 0 && b.t < h.forceUntil ? entity(b, h.force) : undefined;
  if (goal && (goal.dead || goal.team === u.team || !targetable(b, goal) || gapOf(u, goal) > 16)) h.force = -1;
  else if (goal && !inp.move && !stunned && b.t >= u.ready && !h.recallAt) {
    const reach = u.kind === "sheep" ? UNITS.sheep.range : UNITS[u.kind].range;
    if (gapOf(u, goal) > reach) {
      // The way there, round trees, water and buildings (worked out again each second).
      const gk = idx(b, Math.floor(goal.x), Math.floor(goal.y));
      let way = chaseWays.get(u);
      if (!way || way.goal !== gk || b.t - way.at > 1) {
        way = { field: fieldTo(b, u, gk, Math.max(40, 2.5 * gapOf(u, goal) + 20)), goal: gk, at: b.t };
        chaseWays.set(u, way);
      }
      let best: [number, number] | null = null;
      let bv = way.field[idx(b, u.x, u.y)];
      for (const [dx, dy] of DIR8) {
        if (!inside(b, u.x + dx, u.y + dy) || !canStep(b, u, dx, dy)) continue;
        const v = way.field[idx(b, u.x + dx, u.y + dy)];
        if (v < bv - 0.01) {
          bv = v;
          best = [dx, dy];
        }
      }
      // No way found: straight at it.
      if (!best) {
        let bd = gapOf(u, goal);
        for (const [dx, dy] of DIR8) {
          if (!canStep(b, u, dx, dy)) continue;
          const d = gapOf({ x: u.x + dx, y: u.y + dy, size: u.size }, goal) + (dx && dy ? 0.05 : 0);
          if (d < bd - 0.01) {
            bd = d;
            best = [dx, dy];
          }
        }
      }
      if (best) stepTo(b, u, best[0], best[1]);
    }
  }
  if (inp.move && (inp.move[0] || inp.move[1]) && !stunned && b.t >= u.ready) {
    h.recallAt = 0;
    const [dx, dy] = inp.move;
    if (canStep(b, u, dx, dy)) stepTo(b, u, dx, dy);
    else if (dx && dy && canStep(b, u, dx, 0)) stepTo(b, u, dx, 0);
    else if (dx && dy && canStep(b, u, 0, dy)) stepTo(b, u, 0, dy);
    else {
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

/** A person's hero walking to what it's going for: its way there. */
const chaseWays = new WeakMap<BUnit, { field: Float64Array; goal: number; at: number }>();

function aimAt(b: Battle, u: BUnit, dir: Dir) {
  const h = u.hero!;
  const [dx, dy] = DIRV[dir];
  u.fx = dx;
  u.fy = dy;
  const reach = UNITS[u.kind].range + 3;
  const c = centre(u);
  let best: BUnit | BBuilding | null = null;
  let bestD = Infinity;
  for (const e of enemiesAround(b, u.team, c, reach + 1)) {
    const g = gapOf(u, e);
    if (g > reach) continue;
    const p = centre(e);
    if ((p.x - c.x) * dx + (p.y - c.y) * dy <= 0) continue;
    if (g < bestD) {
      bestD = g;
      best = e;
    }
  }
  if (best) {
    h.force = (best as BUnit | BBuilding).id;
    h.forceUntil = b.t + (h.pilot ? 60 : 2);
  }
}

/** A hero's own blows: a hunter's bite (or fire), a sheep's pebbles and what it holds. */
function heroStrikes(b: Battle, u: BUnit) {
  const h = u.hero!;
  if (b.t < u.stunUntil || b.t < h.soarUntil || b.t < h.vanishUntil) return;
  const def = UNITS[u.kind];
  if (u.kind === "sheep") sheepHeld(b, u);
  if (b.t < u.nextAttack) return;
  let target: BUnit | BBuilding | null = null;
  const forced = h.force >= 0 && b.t < h.forceUntil ? entity(b, h.force) : undefined;
  const reach = def.range + (def.range >= 1.5 ? HILL_REACH * hillLift(heightOf(b, u)) : 0);
  if (forced && forced.team !== u.team && targetable(b, forced) && gapOf(u, forced) <= reach) target = forced;
  if (!target) target = pickTarget(b, u, reach, "heroes");
  // The computer's heroes: all on the weakest hero in reach (before a building, unless that's nearly down).
  if (!h.pilot) {
    const weak = weakestHero(b, u, reach);
    const heroLike = (e: BUnit | BBuilding | null) => Boolean(e && isUnit(e) && (e.hero || e.kind === "decoy"));
    if (weak && !(target && !isUnit(target) && target.hp < target.maxHp * 0.1) && (!heroLike(target) || weak.hp < target!.hp)) target = weak;
  }
  if (target) {
    strike(b, u, target);
    if (target === forced && target.dead) h.force = -1;
  } else u.nextAttack = b.t + 0.1;
}

/** The nearest (or weakest) enemy within reach that isn't one of these. */
function pickNot(b: Battle, me: BUnit, reach: number, not: Set<BUnit | BBuilding>, weakest = false): BUnit | BBuilding | null {
  let best: BUnit | BBuilding | null = null;
  let bestScore = Infinity;
  for (const o of enemiesAround(b, me.team, centre(me), reach + me.size / 2)) {
    if (not.has(o)) continue;
    const g = gapOf(me, o);
    if (g > reach) continue;
    const score = (weakest ? o.hp / 50 : g) + (isUnit(o) ? (o.hero ? 0 : 8) : 30);
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  }
  return best;
}

function sheepHeld(b: Battle, u: BUnit) {
  const h = u.hero!;
  const c = centre(u);
  for (const id of HELD_IDS) {
    const level = h.items[id] ?? 0;
    if (!level || id === "coat") continue;
    if (b.t < (h.itemReady[id] ?? 0)) continue;
    const L = level - 1;
    const boost = h.stat.heldDmg;
    const hit = (e: BUnit | BBuilding, dmg: number) => hurt(b, e, (isUnit(e) ? dmg : dmg * 0.6) * boost, u);
    const wait = (s: number) => (h.itemReady[id] = b.t + (s >= 0.5 ? s / h.stat.heldHaste : s));
    switch (id) {
      case "sling": {
        const got = new Set<BUnit | BBuilding>();
        for (let n = 0; n < SLING.targets[L]; n++) {
          const t = pickNot(b, u, SLING.range[L], got);
          if (t) got.add(t);
        }
        if (!got.size) {
          wait(0.2);
          break;
        }
        for (const t of got) {
          shot(b, "pebble", u.team, c, centre(t));
          hit(t, SLING.dmg[L]);
        }
        wait(SLING.cd);
        break;
      }
      case "bell": {
        const list = enemiesAround(b, u.team, c, BELL.radius[L] + 0.5);
        if (!list.length) {
          wait(0.2);
          break;
        }
        for (const o of list) {
          hit(o, BELL.dmg[L]);
          if (BELL.slow[L] && isUnit(o)) o.slowUntil = b.t + 1;
        }
        shot(b, "ring", u.team, c, c, BELL.radius[L] + 0.5);
        wait(BELL.cd);
        break;
      }
      case "bees": {
        const near = enemiesAround(b, u.team, c, BEES.range).filter(isUnit);
        if (!near.length) {
          wait(0.25);
          break;
        }
        near.sort((p, q) => Number(Boolean(q.hero)) - Number(Boolean(p.hero)) || gapOf(u, p) - gapOf(u, q));
        for (let n = 0; n < BEES.bees[L]; n++) {
          const t = near[n % near.length];
          shot(b, "bee", u.team, c, centre(t));
          hit(t, BEES.dmg[L]);
        }
        wait(BEES.cd);
        break;
      }
      case "rod": {
        const first = pickTarget(b, u, ROD.range, "heroes");
        if (!first) {
          wait(0.25);
          break;
        }
        bounceFrom(
          b,
          u,
          first,
          ROD.chain[L],
          3.5,
          (o) => {
            hit(o, ROD.dmg[L]);
            if (ROD.stun[L] && isUnit(o)) o.stunUntil = Math.max(o.stunUntil, b.t + ROD.stun[L]);
          },
          "zap",
        );
        wait(ROD.cd);
        break;
      }
      case "flask": {
        const t = pickNot(b, u, FLASK.range, new Set());
        if (!t) {
          wait(0.25);
          break;
        }
        const p = centre(t);
        for (const o of enemiesAround(b, u.team, p, FLASK.r)) hit(o, FLASK.dmg[L]);
        b.zones.push({ x: p.x, y: p.y, r: FLASK.r, until: b.t + 3, dps: FLASK.burn[L], vsBuild: 0.6, team: tm(u), owner: u.id });
        shot(b, "flask", u.team, c, p);
        wait(FLASK.cd);
        break;
      }
      case "frost": {
        const list = enemiesAround(b, u.team, c, FROST.r[L]).filter(isUnit);
        if (!list.length) {
          wait(0.2);
          break;
        }
        for (const o of list) {
          hit(o, FROST.dmg[L]);
          o.slowUntil = b.t + 1.5;
        }
        shot(b, "frost", u.team, c, c, FROST.r[L]);
        wait(FROST.cd);
        break;
      }
      case "crossbow": {
        const t = pickTarget(b, u, CROSSBOW.range[L], "heroes");
        if (!t) {
          wait(0.25);
          break;
        }
        const p = centre(t);
        const l = Math.hypot(p.x - c.x, p.y - c.y) || 1;
        const [fx, fy] = [(p.x - c.x) / l, (p.y - c.y) / l];
        const end = { x: c.x + fx * CROSSBOW.range[L], y: c.y + fy * CROSSBOW.range[L] };
        const inLine = enemiesAround(b, u.team, c, CROSSBOW.range[L] + 1)
          .filter((o) => {
            const q = centre(o);
            const a = (q.x - c.x) * fx + (q.y - c.y) * fy;
            return a > 0 && Math.abs((q.x - c.x) * -fy + (q.y - c.y) * fx) <= 0.6 + o.size / 2;
          })
          .sort((m, n) => gapOf(u, m) - gapOf(u, n))
          .slice(0, CROSSBOW.pierce[L]);
        for (const o of inLine) hit(o, CROSSBOW.dmg[L]);
        shot(b, "arrow", u.team, c, end);
        wait(CROSSBOW.cd);
        break;
      }
      case "wand": {
        const t = pickNot(b, u, WAND.range, new Set(), true);
        if (!t) {
          wait(0.2);
          break;
        }
        shot(b, "star", u.team, c, centre(t));
        hit(t, WAND.dmg[L]);
        wait(WAND.cd);
        break;
      }
      case "boomerang": {
        const first = pickNot(b, u, BOOMERANG.range, new Set());
        if (!first) {
          wait(0.2);
          break;
        }
        bounceFrom(b, u, first, BOOMERANG.hops[L] - 1, 3, (o) => hit(o, BOOMERANG.dmg[L]), "boomerang");
        wait(BOOMERANG.cd);
        break;
      }
      case "bolas": {
        const t = pickTarget(b, u, BOLAS.range, "heroes");
        if (!t) {
          wait(0.25);
          break;
        }
        shot(b, "boomerang", u.team, c, centre(t));
        hit(t, BOLAS.dmg[L]);
        if (isUnit(t)) t.stunUntil = Math.max(t.stunUntil, b.t + BOLAS.stun[L]);
        wait(BOLAS.cd);
        break;
      }
      case "mirror": {
        const t = pickTarget(b, u, MIRROR.range, "heroes");
        if (!t) {
          wait(0.25);
          break;
        }
        const p = centre(t);
        const l = Math.hypot(p.x - c.x, p.y - c.y) || 1;
        const [fx, fy] = [(p.x - c.x) / l, (p.y - c.y) / l];
        for (const o of enemiesAround(b, u.team, c, MIRROR.range + 1)) {
          const q = centre(o);
          const a = (q.x - c.x) * fx + (q.y - c.y) * fy;
          if (a > 0 && a <= MIRROR.range + o.size / 2 && Math.abs((q.x - c.x) * -fy + (q.y - c.y) * fx) <= 0.7 + o.size / 2) hit(o, MIRROR.dmg[L]);
        }
        shot(b, "magic", u.team, c, { x: c.x + fx * MIRROR.range, y: c.y + fy * MIRROR.range });
        wait(MIRROR.cd);
        break;
      }
      case "seeds": {
        const t = pickNot(b, u, SEEDS.range, new Set());
        if (!t) {
          wait(0.25);
          break;
        }
        const p = centre(t);
        b.zones.push({ x: p.x, y: p.y, r: SEEDS.r, until: b.t + 3, dps: SEEDS.dps[L] * h.stat.heldDmg, vsBuild: 0.6, team: tm(u), owner: u.id });
        shot(b, "flask", u.team, c, p);
        wait(SEEDS.cd);
        break;
      }
      case "honey": {
        const list = enemiesAround(b, u.team, c, HONEY.r[L]).filter(isUnit);
        if (!list.length) {
          wait(0.2);
          break;
        }
        for (const o of list) {
          hit(o, HONEY.dmg[L]);
          o.slowUntil = Math.max(o.slowUntil, b.t + 2);
        }
        shot(b, "ring", u.team, c, c, HONEY.r[L]);
        wait(HONEY.cd);
        break;
      }
      case "magnet": {
        const r = MAGNET.r[L];
        for (const [k, v] of [...b.drops]) {
          const x = k % b.w;
          const y = (k - x) / b.w;
          if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) > r) continue;
          b.drops.delete(k);
          pay(h, v);
          shot(b, "gold", u.team, { x: x + 0.5, y: y + 0.5 }, c, v);
        }
        wait(1);
        break;
      }
      case "lantern": {
        const list = enemiesAround(b, u.team, c, LANTERN.r[L]);
        if (!list.length) {
          wait(0.2);
          break;
        }
        for (const o of list) hit(o, LANTERN.dmg[L]);
        shot(b, "ring", u.team, c, c, LANTERN.r[L]);
        wait(LANTERN.cd);
        break;
      }
    }
  }
}

/** A tree an orangutan planted calls out its creatures every so often; they go down the nearest lane (and wilt in time). */
function treeCalls(b: Battle, t: BUnit) {
  const g = t.grow!;
  if (b.t < t.nextAttack || b.units.length > 540) return;
  t.nextAttack = b.t + g.every;
  const c = centre(t);
  // Its orangutan's troop is full: nothing more for now.
  const ape = b.byId.get(t.owner);
  const troop = ape && !ape.dead ? b.units.filter((m) => !m.dead && m.owner === ape.id && TROOP_KINDS.includes(m.kind as (typeof TROOP_KINDS)[number])).length : 0;
  for (let n = 0; n < g.n && troop + n < TROOP.cap; n++) {
    // Every third a banana monkey.
    const called = treeCount.get(t) ?? 0;
    treeCount.set(t, called + 1);
    const kind = g.call === "ape" ? "ape" : called % 3 === 2 ? "bananamonkey" : "monkey";
    const m = makeUnit(b, kind, t.team, 0, 0, t.lane);
    const spot = spawnSpot(b, m, c, n + 1);
    m.x = m.px = spot.x;
    m.y = m.py = spot.y;
    m.owner = ape && !ape.dead ? ape.id : -1;
    m.expires = b.t + TROOP.life;
    m.maxHp = m.hp = Math.round(UNITS[kind].hp * (1 + 0.06 * g.level));
    m.dmg = UNITS[kind].dmg * (1 + 0.05 * g.level);
    m.flank = (m.id % 5) as number;
  }
  shot(b, "leaf", t.team, c, c, 1.2);
}
const treeCount = new WeakMap<BUnit, number>();

/** Each orangutan's troop map: steps from every tile near to where its troop gathers (worked out again twice a second, or when it moves). */
const troopFields = new WeakMap<BUnit, { at: number; goal: number; dist: Int16Array }>();
function troopField(b: Battle, ape: BUnit, rally: Pt): Int16Array {
  const open = (k: number) => !shutFor(b, k, ape.team) && !(b.bAt[k] >= 0 && !b.buildings.get(b.bAt[k])?.dead);
  let gx = clamp(Math.floor(rally.x), 1, b.w - 2);
  let gy = clamp(Math.floor(rally.y), 1, b.h - 2);
  // Gathering somewhere they can't stand (in the trees, say): the nearest open ground to it.
  if (!open(idx(b, gx, gy)))
    search: for (let r = 1; r <= 6; r++)
      for (let y = gy - r; y <= gy + r; y++)
        for (let x = gx - r; x <= gx + r; x++)
          if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) === r && inside(b, x, y) && open(idx(b, x, y))) {
            gx = x;
            gy = y;
            break search;
          }
  const goal = idx(b, gx, gy);
  const kept = troopFields.get(ape);
  if (kept && kept.goal === goal && b.t - kept.at < 0.5) return kept.dist;
  const dist = kept?.dist ?? new Int16Array(b.w * b.h);
  dist.fill(-1);
  dist[goal] = 0;
  const queue = [goal];
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi];
    if (dist[k] >= 60) continue;
    const x = k % b.w;
    const y = (k - x) / b.w;
    for (const [dx, dy] of DIR8) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inside(b, nx, ny)) continue;
      const n = idx(b, nx, ny);
      if (dist[n] >= 0 || !open(n)) continue;
      if (dx && dy && (!open(idx(b, x + dx, y)) || !open(idx(b, x, y + dy)))) continue;
      if (!climbOk(b, k, n)) continue;
      dist[n] = dist[k] + 1;
      queue.push(n);
    }
  }
  troopFields.set(ape, { at: b.t, goal, dist });
  return dist;
}

/** The main lane nearest a spot. */
function nearestMainLane(b: Battle, p: Pt): number {
  let best = 0;
  let bd = Infinity;
  for (let i = 0; i < b.mains; i++)
    for (let k = 0; k < b.lanes[i].pts.length; k += 4) {
      const q = b.lanes[i].pts[k];
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
  return best;
}

/** How many times the usual wave a map's pens send (fewer lanes, bigger waves). */
const waveSize = (b: Battle) => Math.min(2, 3 / b.mains);

function fighterStep(b: Battle, u: BUnit, random: () => number) {
  if (u.expires && b.t >= u.expires) {
    u.dead = true;
    b.byId.delete(u.id);
    return;
  }
  if (u.grow) {
    treeCalls(b, u);
    return;
  }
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
  if (target && gapOf(u, target) <= def.range + (def.range >= 1.5 ? HILL_REACH * hillLift(heightOf(b, u)) : 0)) {
    if (b.t >= u.nextAttack) strike(b, u, target);
    return;
  }
  if (b.t < u.ready) return;
  // A summoned cub with nothing to fight sticks by its master.
  const master = u.owner >= 0 ? b.byId.get(u.owner) : undefined;
  // An orangutan's troop gathers where it's steered (round the orangutan, or off that way) and goes round and round there.
  if (!target && master && !master.dead && master.kind === "orangutan" && master.hero) {
    const mc = centre(master);
    const rally = { x: mc.x + master.hero.troop.x, y: mc.y + master.hero.troop.y };
    const slot = (u.id % 12) / 12;
    const ring = 2.4 + (u.id % 3) * 0.8;
    const a = slot * Math.PI * 2 + b.t * 0.7;
    const goal = { x: rally.x + Math.cos(a) * ring, y: rally.y + Math.sin(a) * ring };
    const here = Math.hypot(u.x + u.size / 2 - goal.x, u.y + u.size / 2 - goal.y);
    if (here <= 0.8) return;
    // Still a way off: round trees, rocks and buildings by its orangutan's troop map.
    if (Math.hypot(u.x + u.size / 2 - rally.x, u.y + u.size / 2 - rally.y) > ring + 2) {
      const field = troopField(b, master, rally);
      const v = field[idx(b, u.x, u.y)];
      let way: [number, number] | null = null;
      let wv = v < 0 ? 1e9 : v;
      for (const [dx, dy] of DIR8) {
        if (!inside(b, u.x + dx, u.y + dy) || !canStep(b, u, dx, dy)) continue;
        const nv = field[idx(b, u.x + dx, u.y + dy)];
        if (nv >= 0 && nv < wv) {
          wv = nv;
          way = [dx, dy];
        }
      }
      if (way) {
        stepTo(b, u, way[0], way[1]);
        return;
      }
    }
    let best: [number, number] | null = null;
    let bestD = here;
    for (const [dx, dy] of DIR8) {
      if (!canStep(b, u, dx, dy)) continue;
      const d = Math.hypot(u.x + dx + u.size / 2 - goal.x, u.y + dy + u.size / 2 - goal.y) + (dx && dy ? 0.05 : 0);
      if (d < bestD - 0.01) {
        bestD = d;
        best = [dx, dy];
      }
    }
    // Stuck behind something: try a sidestep.
    if (!best) {
      const side = DIR8[(u.id + Math.floor(b.t)) % 8];
      if (canStep(b, u, side[0], side[1])) best = side;
    }
    if (best) stepTo(b, u, best[0], best[1]);
    return;
  }
  if (!target && master && !master.dead) {
    if (gapOf(u, master) <= 2) return;
    let best: [number, number] | null = null;
    let bestD = gapOf(u, master);
    for (const [dx, dy] of DIR8) {
      if (!canStep(b, u, dx, dy)) continue;
      const d = gapOf({ x: u.x + dx, y: u.y + dy, size: u.size }, master);
      if (d < bestD - 0.01) {
        bestD = d;
        best = [dx, dy];
      }
    }
    if (best) stepTo(b, u, best[0], best[1]);
    return;
  }
  if (target) {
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
    const wall = blockerAt(b, u, Math.sign(Math.round(p.x - (u.x + 0.5))), Math.sign(Math.round(p.y - (u.y + 0.5))));
    if (wall) {
      u.target = wall.id;
      return;
    }
  }
  // Into the other side's base, most fighters go round to a flank of the core rather than straight at it.
  const foeCore = b.cores[1 - u.team];
  const flanking = u.flank > 0 && Math.hypot(u.x + u.size / 2 - foeCore.x, u.y + u.size / 2 - foeCore.y) <= BASE_R + 10;
  const field = (flanking ? b.flanks[u.team]?.[u.flank - 1] : null) ?? b.fields[u.team][u.lane];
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
    // Sliding along something in the way: keep going the way it was going.
    const score = v + crowd(b, nx, ny) * 0.6 + random() * 0.3 - (dx === u.fx && dy === u.fy ? 0.6 : 0);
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
    if (o && !o.dead && x >= o.x && y >= o.y && x < o.x + o.size && y < o.y + o.size) n++;
  }
  return n;
}

/** Towers shoot: the bases' (and their cores), and the sheep's. */
function buildingStrikes(b: Battle) {
  for (const s of b.buildings.values()) {
    if (s.dead || b.t < s.nextAttack) continue;
    if (!isSheepBuilt(s)) {
      if (s.kind === "pen" || s.kind === "shrine") continue;
      const st = { ...STRUCT_STATS[s.tier], range: STRUCT_STATS[s.tier].range + HILL_REACH * hillLift(heightOf(b, s)) };
      // Raised by an orangutan's graft: a quarter harder a level.
      if (s.level > 1) st.dmg *= 1 + 0.25 * (s.level - 1);
      // A castle no one holds: it shoots at heroes who come near.
      if (s.team === NEUTRAL) {
        let hero: BUnit | null = null;
        let hd = st.range;
        unitsNear(b, s.x + 1.5, s.y + 1.5, st.range + 3, (o) => {
          const g = o.hero && !o.dead && targetable(b, o) ? gapOf(s, o) : Infinity;
          if (g <= hd) {
            hd = g;
            hero = o;
          }
        });
        if (!hero) {
          s.nextAttack = b.t + 0.3;
          continue;
        }
        shot(b, "bolt", NEUTRAL, centre(s), centre(hero));
        hurt(b, hero, st.dmg, s);
        s.nextAttack = b.t + st.cd;
        s.struckAt = b.t;
        continue;
      }
      let target: BUnit | BBuilding | null | undefined = s.target >= 0 ? entity(b, s.target) : undefined;
      if (target && (!targetable(b, target) || gapOf(s, target) > st.range)) target = undefined;
      const angry = pickTarget(b, s, st.range, "towers");
      if (angry && isUnit(angry) && angry.hero && angry.hero.aggroAt > b.t - 2) target = angry;
      if (!target) target = angry;
      s.target = target ? target.id : -1;
      if (!target) {
        s.nextAttack = b.t + 0.2;
        continue;
      }
      shot(b, s.team === SUN ? "pebble" : "bolt", s.team, centre(s), centre(target));
      hurt(b, target, st.dmg, s);
      // The nearer the core, the more it shoots at once: the next nearest enemies in reach, heroes first.
      const more = (STRUCT_TARGETS[s.tier] ?? 1) - 1;
      if (more > 0) {
        const first = target;
        const others = enemiesAround(b, s.team, centre(s), st.range)
          .filter((o) => o !== first && o.team !== NEUTRAL && !o.dead)
          .sort((p, q) => (isUnit(q) && q.hero ? 1 : 0) - (isUnit(p) && p.hero ? 1 : 0) || gapOf(s, p) - gapOf(s, q))
          .slice(0, more);
        for (const o of others) {
          shot(b, s.team === SUN ? "pebble" : "bolt", s.team, centre(s), centre(o));
          hurt(b, o, st.dmg, s);
        }
      }
      s.nextAttack = b.t + st.cd;
      s.struckAt = b.t;
      continue;
    }
    const tw = BUILDS[s.kind as BuildId].tower;
    if (!tw) continue;
    const paint = s.paint;
    const boost = towerBoost(b, s.owner) * (1 + TOWER_LEVEL_DMG * (s.level - 1)) * (paint === "red" ? 1.35 : 1);
    const range = tw.range + (paint === "blue" ? 2 : 0) + HILL_REACH * hillLift(heightOf(b, s));
    // Whatever its sheep has picked out (tapped), if it's in reach; else its own pick.
    const sheep = b.byId.get(s.owner)?.hero;
    const focus = sheep && sheep.force >= 0 && b.t < sheep.forceUntil ? entity(b, sheep.force) : undefined;
    const target = focus && focus.team !== s.team && targetable(b, focus) && gapOf(s, focus) <= range ? focus : pickTarget(b, s, range, tw.vsBuild ? "buildings" : "heroes");
    if (!target) {
      s.nextAttack = b.t + 0.25;
      continue;
    }
    const dmg = tw.dmg * boost;
    const vsBuild = (tw.vsBuild ?? 0.6) * (paint === "purple" ? 2 : 1);
    const slow = Math.max(tw.slow ?? 0, paint === "purple" ? 1.5 : 0);
    const hit = (e: BUnit | BBuilding, d: number) => {
      hurt(b, e, isUnit(e) ? d : d * vsBuild, s);
      if (slow && isUnit(e)) e.slowUntil = Math.max(e.slowUntil, b.t + slow);
    };
    if (tw.chain)
      bounceFrom(
        b,
        s,
        target,
        tw.chain,
        3.5,
        (o) => {
          hit(o, dmg);
          if (tw.stun && isUnit(o)) o.stunUntil = Math.max(o.stunUntil, b.t + tw.stun);
        },
        tw.shot,
      );
    else {
      shot(b, tw.shot, s.team, centre(s), centre(target), tw.splash);
      hit(target, dmg);
      if (tw.splash) for (const o of enemiesAround(b, s.team, centre(target), tw.splash)) if (o !== target && !(!isUnit(o) && o.team === NEUTRAL)) hit(o, dmg * 0.5);
    }
    s.nextAttack = b.t + tw.cd * (paint === "gold" ? 0.71 : 1);
    s.struckAt = b.t;
  }
}

function sendWave(b: Battle) {
  b.wave++;
  const grow = Math.min(WAVE_MOST, 1 + WAVE_GROWTH * (b.wave - 1));
  if (b.units.length > 520) return;
  const size = waveSize(b);
  // Each of the other side's folds knocked down: your fighters a quarter stronger everywhere.
  const folds = (team: Team) => [...b.buildings.values()].filter((o) => o.kind === "pen" && o.team !== team && o.dead).length;
  const spawn = (team: Team, li: number, kinds: MinionKind[], mega: number) => {
    mega *= 1 + FOLD_BOOST * folds(team);
    const path = b.lanes[li];
    const at = laneAt(path, team === SUN ? BASE_R + 2 : path.total - BASE_R - 2);
    kinds.forEach((k, n) => {
      const u = makeUnit(b, k, team, 0, 0, li);
      const spot = spawnSpot(b, u, at, n);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.maxHp = u.hp = Math.round(UNITS[k].hp * grow * mega);
      u.dmg = UNITS[k].dmg * grow * mega;
      u.power = Math.round(mega * 100) / 100;
      u.ready = b.t + n * 0.15;
      // Four in five go round to a flank of the core once they reach the base; one in five comes at it head on.
      u.flank = (n + b.wave) % 5;
    });
  };
  // Every fifth wave is a great one: twice the size, siege beasts, and squads down every side trail.
  const great = b.wave % GREAT_WAVE === 0;
  const n = (k: number) => Math.round(k * size * (great ? 2 : 1));
  // Full waves down the main lanes, from their pens.
  for (const s of [...b.buildings.values()]) {
    if (s.kind !== "pen" || s.dead) continue;
    const w = WAVE[tm(s)];
    const kinds: MinionKind[] = [...Array(n(3)).fill(w.melee), ...Array(n(2)).fill(w.ranged)];
    if (b.wave >= 2) kinds.push(...Array(n(1)).fill(w.fast));
    if (b.wave % 2 === 0) kinds.push(...Array(n(1)).fill(w.spit));
    if (b.wave % 3 === 0 || great) kinds.push(...Array(n(1)).fill(w.siege));
    const mega = [...b.buildings.values()].some((o) => o.kind === "pen" && o.team !== s.team && o.lane === s.lane && o.dead) ? MEGA : 1;
    spawn(tm(s), s.lane, kinds, mega);
  }
  // Squads down the side trails: half of them each wave (taking turns), all of them in a great wave.
  for (let li = b.mains; li < b.lanes.length; li++) {
    if (!great && (b.wave + li) % 2 !== 0) continue;
    for (const team of [SUN, MOON] as Team[]) {
      const w = WAVE[team];
      const squad: MinionKind[] = great ? [w.melee, w.melee, w.fast, w.fast, w.ranged, w.spit] : b.wave % 4 < 2 ? [w.melee, w.melee, w.ranged, w.fast] : [w.fast, w.fast, w.spit, w.melee];
      spawn(team, li, squad, 1);
    }
  }
  if (great) say(b, "🌊 A great wave! Twice the fighters, down every lane and trail.", "info");
}

// --- The wild ------------------------------------------------------------------------------------

/** Camps fill (and fill again once cleared); Old Tusk wakes now and then. */
function wildLife(b: Battle) {
  b.camps.forEach((camp, ci) => {
    if (camp.ids.length) {
      if (camp.ids.some((id) => b.byId.get(id) && !b.byId.get(id)!.dead)) return;
      camp.ids = [];
      camp.respawnAt = b.t + (BEAST_KINDS.includes(camp.kind) ? BEAST_RESPAWN : CAMP_RESPAWN);
      return;
    }
    if (b.t < camp.respawnAt) return;
    const many = CAMP_KINDS.find((c) => c.kind === camp.kind)?.n ?? 1;
    for (let n = 0; n < many; n++) {
      const u = makeUnit(b, camp.kind, NEUTRAL, 0, 0, -1);
      const spot = spawnSpot(b, u, { x: camp.x + 1, y: camp.y + 1 }, n);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.camp = ci;
      u.home = idx(b, spot.x, spot.y);
      u.fx = 0;
      u.fy = 1;
      camp.ids.push(u.id);
    }
    camp.respawnAt = Infinity;
  });
  const spot = b.boss.spot;
  if (spot && b.t >= b.boss.nextAt && !b.units.some((u) => u.kind === "mammoth" && !u.dead)) {
    const u = makeUnit(b, "mammoth", NEUTRAL, spot.x, spot.y, -1);
    u.home = idx(b, spot.x, spot.y);
    u.fy = 1;
    u.fx = 0;
    b.boss.nextAt = Infinity;
    say(b, `🦣 Old Tusk the mammoth has woken in the middle of the map: ${BOSS_NEAR_TROPHIES} 🏆 for each hero who helps bring it down!`, "info");
  }
}

/** A wild animal: home till something hurts it, then after that, but never far from home. */
function wildStep(b: Battle, u: BUnit, dt: number) {
  if (b.t < u.stunUntil) return;
  const def = UNITS[u.kind];
  const hx = u.home % b.w;
  const hy = (u.home - hx) / b.w;
  let target = u.target >= 0 ? entity(b, u.target) : undefined;
  if (target && (!targetable(b, target) || target.team === NEUTRAL || Math.hypot(target.x - hx, target.y - hy) > LEASH || Math.hypot(u.x - hx, u.y - hy) > LEASH + 2)) {
    target = undefined;
    u.target = -1;
  }
  if (!target) {
    // Back home, mending (once nothing's hurt it for a while: a tower out of its reach still wears it down).
    if (b.t - u.hurtAt > WILD_MEND_AFTER) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.12 * dt);
    if (b.t < u.ready || (u.x === hx && u.y === hy)) return;
    let best: [number, number] | null = null;
    let bd = Math.hypot(u.x - hx, u.y - hy);
    for (const [dx, dy] of DIR8) {
      if (!canStep(b, u, dx, dy)) continue;
      const d = Math.hypot(u.x + dx - hx, u.y + dy - hy) + (dx && dy ? 0.05 : 0);
      if (d < bd - 0.01) {
        bd = d;
        best = [dx, dy];
      }
    }
    if (best) stepTo(b, u, best[0], best[1]);
    return;
  }
  if (gapOf(u, target) <= def.range) {
    if (b.t >= u.nextAttack) strike(b, u, target);
    return;
  }
  if (b.t < u.ready) return;
  let best: [number, number] | null = null;
  let bd = gapOf(u, target);
  for (const [dx, dy] of DIR8) {
    if (!canStep(b, u, dx, dy)) continue;
    const d = gapOf({ x: u.x + dx, y: u.y + dy, size: u.size }, target) + (dx && dy ? 0.05 : 0);
    if (d < bd - 0.01) {
      bd = d;
      best = [dx, dy];
    }
  }
  if (best) stepTo(b, u, best[0], best[1]);
}

/** Pairs of a sheep's shock posts close enough to make an electric fence (worked out when buildings change). */
const pairCache = new WeakMap<Battle, { version: number; pairs: [BBuilding, BBuilding][] }>();
export function shockPairs(b: Battle): [BBuilding, BBuilding][] {
  const kept = pairCache.get(b);
  if (kept && kept.version === b.wallVersion) return kept.pairs;
  const posts = [...b.buildings.values()].filter((s) => !s.dead && s.kind === "post");
  const reach = BUILDS.post.shock!.reach;
  const pairs: [BBuilding, BBuilding][] = [];
  for (let i = 0; i < posts.length; i++)
    for (let j = i + 1; j < posts.length; j++) {
      const p = posts[i];
      const q = posts[j];
      if (p.owner !== q.owner) continue;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d > 1.5 && d <= reach) pairs.push([p, q]);
    }
  pairCache.set(b, { version: b.wallVersion, pairs });
  return pairs;
}

/** Vines between an orangutan's posts (each two of its posts within reach). */
const vineCache = new WeakMap<Battle, { version: number; pairs: [BBuilding, BBuilding][] }>();
export function vinePairs(b: Battle): [BBuilding, BBuilding][] {
  const kept = vineCache.get(b);
  if (kept && kept.version === b.wallVersion) return kept.pairs;
  const posts = [...b.buildings.values()].filter((s) => !s.dead && s.kind === "vine");
  const reach = BUILDS.vine.vine!.reach;
  const pairs: [BBuilding, BBuilding][] = [];
  for (let i = 0; i < posts.length; i++)
    for (let j = i + 1; j < posts.length; j++) {
      const p = posts[i];
      const q = posts[j];
      if (p.owner !== q.owner) continue;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d > 1.5 && d <= reach) pairs.push([p, q]);
    }
  vineCache.set(b, { version: b.wallVersion, pairs });
  return pairs;
}

/** The other side crossing an orangutan's vine is stung and slowed (once a second at most). */
const stungAt = new WeakMap<BUnit, number>();
function vineFences(b: Battle) {
  const vn = BUILDS.vine.vine!;
  for (const [p, q] of vinePairs(b)) {
    const a = centre(p);
    const z = centre(q);
    const mx = (a.x + z.x) / 2;
    const my = (a.y + z.y) / 2;
    const len = Math.hypot(z.x - a.x, z.y - a.y);
    unitsNear(b, mx, my, len / 2 + 2, (o) => {
      if (o.dead || o.team === p.team || o.team === NEUTRAL || !targetable(b, o) || flies(o)) return;
      const c = centre(o);
      const t = ((c.x - a.x) * (z.x - a.x) + (c.y - a.y) * (z.y - a.y)) / (len * len);
      if (t < 0 || t > 1) return;
      const off = Math.hypot(a.x + (z.x - a.x) * t - c.x, a.y + (z.y - a.y) * t - c.y);
      if (off > 0.45 + o.size / 2) return;
      if (b.t - (stungAt.get(o) ?? -9) < vn.cd) return;
      stungAt.set(o, b.t);
      hurt(b, o, vn.dmg, p);
      if (!o.dead) o.slowUntil = Math.max(o.slowUntil, b.t + vn.slow);
      shot(b, "vine", p.team, a, z);
    });
  }
}

/**
 * Money oases: an orangutan's monkey that comes within reach of one of its
 * oases is powered up there, for its orangutan's gold: a monkey into a golden
 * monkey or an ape (turn about), a banana monkey into a fire monkey.
 */
const oasisTurn = new WeakMap<BBuilding, number>();
function oasisLife(b: Battle) {
  for (const s of b.buildings.values()) {
    if (s.dead || s.kind !== "oasis" || b.t < s.nextAttack) continue;
    const ape = b.byId.get(s.owner);
    const h = ape?.hero;
    if (!ape || !h) continue;
    const c = centre(s);
    let done = false;
    unitsNear(b, c.x, c.y, OASIS.r + 2, (m) => {
      if (done || m.dead || m.owner !== ape.id || (m.kind !== "monkey" && m.kind !== "bananamonkey") || distTo(m, c) > OASIS.r) return;
      if (h.gold < OASIS.cost) return;
      const turn = oasisTurn.get(s) ?? 0;
      const to = m.kind === "bananamonkey" ? "firemonkey" : turn % 2 ? "ape" : "goldmonkey";
      if (m.kind === "monkey") oasisTurn.set(s, turn + 1);
      h.gold -= OASIS.cost;
      const d = UNITS[to];
      const share = m.hp / m.maxHp;
      m.kind = to;
      m.size = d.size;
      m.maxHp = Math.round(d.hp * (1 + 0.04 * h.level));
      m.hp = Math.max(1, Math.round(m.maxHp * Math.max(0.6, share)));
      m.dmg = d.dmg * (1 + 0.04 * h.level);
      m.expires = b.t + TROOP.life;
      shot(b, "heal", s.team, c, centre(m), 1.2);
      done = true;
    });
    s.nextAttack = b.t + 0.5;
  }
}

/** The other side passing between two of a sheep's posts gets a shock (once a second at most). */
const shockedAt = new WeakMap<BUnit, number>();
function shockFences(b: Battle) {
  const sh = BUILDS.post.shock!;
  for (const [p, q] of shockPairs(b)) {
    const a = centre(p);
    const z = centre(q);
    const mx = (a.x + z.x) / 2;
    const my = (a.y + z.y) / 2;
    const len = Math.hypot(z.x - a.x, z.y - a.y);
    const boost = towerBoost(b, p.owner);
    unitsNear(b, mx, my, len / 2 + 2, (o) => {
      if (o.dead || o.team === p.team || o.team === NEUTRAL || !targetable(b, o)) return;
      const c = centre(o);
      // How far along the fence it is, and how far off it.
      const t = ((c.x - a.x) * (z.x - a.x) + (c.y - a.y) * (z.y - a.y)) / (len * len);
      if (t < 0 || t > 1) return;
      const off = Math.hypot(a.x + (z.x - a.x) * t - c.x, a.y + (z.y - a.y) * t - c.y);
      if (off > 0.45 + o.size / 2) return;
      if (b.t - (shockedAt.get(o) ?? -9) < sh.cd) return;
      shockedAt.set(o, b.t);
      hurt(b, o, sh.dmg * boost, p);
      if (!o.dead) o.stunUntil = Math.max(o.stunUntil, b.t + sh.stun);
      shot(b, "shock", p.team, a, z);
    });
  }
}

/** Gold turns up somewhere on the map now and then. */
function dropGold(b: Battle, random: () => number) {
  if (b.drops.size >= b.dropMax) return;
  for (let tries = 0; tries < 30; tries++) {
    const x = 2 + Math.floor(random() * (b.w - 4));
    const y = 2 + Math.floor(random() * (b.h - 4));
    const k = idx(b, x, y);
    if (b.land[k] || b.bAt[k] >= 0 || b.laneOf[k] === -2 || b.drops.has(k)) continue;
    const wild = b.laneDist[k] > 4;
    b.drops.set(k, 20 + Math.floor(random() * 25) + (wild ? 20 : 0));
    return;
  }
}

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
  if (b.t >= b.nextWave) {
    sendWave(b);
    if (b.wave === 1) say(b, "The first waves are out!", "info");
    b.nextWave += WAVE_EVERY;
  }
  if (b.t >= b.nextDrop) {
    dropGold(b, random);
    b.nextDrop = b.t + DROP_EVERY;
  }
  wildLife(b);
  castleLife(b);
  // Gold all the time, from money farms, and healing.
  for (const u of b.units) {
    const h = u.hero;
    if (!h) continue;
    const shrines = b.shrines[tm(u)];
    pay(h, (GOLD_RATE + 0.6 * (h.items.luck ?? 0) + h.stat.goldRate + SHRINE.gold * shrines) * dt);
    if (u.dead) continue;
    const regen = 2.5 * (h.items.luck ?? 0) + h.stat.regen + SHRINE.regen * shrines + (b.t < h.hot.until ? h.hot.mult : 0);
    if (regen) u.hp = Math.min(u.maxHp, u.hp + regen * dt);
    // A herding horn: your side's fighters near you hit harder.
    const horn = h.items.horn ?? 0;
    if (horn)
      unitsNear(b, u.x, u.y, 7, (o) => {
        if (o.hero || o.team !== u.team || o.dead || gapOf(u, o) > 6) return;
        if (b.t >= o.buffUntil) o.buffMul = 1;
        o.buffMul = Math.max(o.buffMul, 1 + 0.3 * horn);
        o.buffUntil = Math.max(o.buffUntil, b.t + 0.3);
      });
  }
  for (const s of b.buildings.values()) {
    if (!isSheepBuilt(s) || s.dead) continue;
    const earns = BUILDS[s.kind as BuildId].earns;
    const owner = earns ? b.byId.get(s.owner)?.hero : undefined;
    if (earns && owner) pay(owner, earns * farmBonus(b, tm(s), s.x, s.y) * owner.stat.mineGold * dt);
    // Green paint mends a tower.
    if (s.paint === "green" && s.hp < s.maxHp && b.t - s.struckAt > 2) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.015 * dt);
  }
  // Heroes: come back, go home, pick up gold, act, strike.
  for (const u of b.units) {
    const h = u.hero;
    if (!h) continue;
    if (u.dead && b.t >= h.respawnAt) {
      u.dead = false;
      u.hp = u.maxHp;
      u.stunUntil = 0;
      u.slowUntil = 0;
      const spot = spawnSpot(b, u, b.fountains[tm(u)]);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.movedAt = b.t;
      u.ready = b.t;
      if (h.pilot) say(b, "You're back.", "info", h.pilot);
    }
    if (!u.dead && h.recallAt && b.t >= h.recallAt) {
      h.recallAt = 0;
      const spot = spawnSpot(b, u, b.fountains[tm(u)]);
      u.x = u.px = spot.x;
      u.y = u.py = spot.y;
      u.movedAt = b.t;
      shot(b, "heal", u.team, centre(u), centre(u), 1);
    }
    // In its own base (outside its fountain's shop, where it buys and heals): how long without a break.
    const home = b.cores[tm(u)];
    const inBase = !u.dead && Math.hypot(u.x + u.size / 2 - home.x, u.y + u.size / 2 - home.y) <= BASE_R;
    if (!inBase) h.homeSince = -1;
    else if (h.homeSince < 0) h.homeSince = b.t;
    if (!u.dead && b.drops.size)
      for (let yy = u.y; yy < u.y + u.size; yy++)
        for (let xx = u.x; xx < u.x + u.size; xx++) {
          const k = idx(b, xx, yy);
          const v = b.drops.get(k);
          if (v === undefined) continue;
          b.drops.delete(k);
          pay(h, v);
          shot(b, "gold", u.team, { x: xx + 0.5, y: yy + 0.5 }, { x: xx + 0.5, y: yy - 1 }, v);
        }
    const inp = h.pilot ? (inputs[h.pilot] ?? noInput()) : thinkHero(b, u, random);
    heroAct(b, u, inp);
    if (!u.dead) heroStrikes(b, u);
  }
  for (const u of b.units) {
    if (u.hero || u.dead) continue;
    if (u.kind === "decoy") decoyStep(b, u);
    else if (u.team === NEUTRAL) wildStep(b, u, dt);
    else fighterStep(b, u, random);
  }
  buildingStrikes(b);
  shockFences(b);
  vineFences(b);
  oasisLife(b);
  // Burning ground, and things landing.
  if (b.zones.length) {
    areaHit = true;
    for (const z of b.zones) {
      const owner = b.byId.get(z.owner) ?? null;
      casting = z.spell === true;
      for (const o of enemiesAround(b, z.team, z, z.r)) hurt(b, o, (isUnit(o) ? z.dps : z.dps * z.vsBuild) * dt, owner);
    }
    casting = areaHit = false;
    b.zones = b.zones.filter((z) => z.until > b.t);
  }
  if (b.pending.length) {
    const now = b.pending.filter((p) => p.at <= b.t);
    b.pending = b.pending.filter((p) => p.at > b.t);
    for (const p of now) {
      const owner = b.byId.get(p.owner) ?? null;
      casting = p.spell === true;
      areaHit = true;
      for (const o of enemiesAround(b, p.team, p, p.r)) {
        if (!isUnit(o) && p.smash && isSheepBuilt(o) && roleOf(o) !== "tower") hurt(b, o, o.hp + 1, owner);
        else hurt(b, o, isUnit(o) ? p.dmg : p.dmg * p.vsBuild, owner);
      }
      shot(b, "boom", p.team, p, p, p.r);
      casting = areaHit = false;
    }
  }
  // Fountains.
  for (const team of [SUN, MOON] as Team[]) {
    const f = b.fountains[team];
    unitsNear(b, f.x, f.y, FOUNTAIN_R + 2, (o) => {
      if (o.dead || Math.hypot(o.x + o.size / 2 - f.x, o.y + o.size / 2 - f.y) > FOUNTAIN_R + o.size / 2) return;
      if (o.team === team) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08 * dt);
      else hurt(b, o, 400 * dt, null);
    });
  }
  if (b.units.some((u) => u.dead && !u.hero)) b.units = b.units.filter((u) => !u.dead || u.hero);
  if (b.shots.length) b.shots = b.shots.filter((s) => b.t - s.at < 0.8);
  if (!b.over && b.t >= b.length) timeUp(b);
}

/** Time's up: the side with more of its base standing wins (the core counts most). */
export function standing(b: Battle, team: Team): number {
  let n = 0;
  for (const s of b.buildings.values()) {
    if (s.team !== team || isSheepBuilt(s) || s.dead || s.tier === TIER.castle) continue;
    if (s.kind === "core") n += 6 * (s.hp / s.maxHp);
    else if (s.kind === "pen") n += 2;
    else n += 1 + s.hp / s.maxHp;
  }
  return n;
}

function timeUp(b: Battle) {
  const [a, z] = [standing(b, SUN), standing(b, MOON)];
  if (Math.abs(a - z) < 0.5) finish(b, null, "Time's up: too close to call. A draw!");
  else {
    const w: Team = a > z ? SUN : MOON;
    finish(b, w, `Time's up: ${SIDE_NAME[w]} has more of its base standing, and wins.`);
  }
}

// --- The computer's heroes -----------------------------------------------------------------------

/** An enemy hero it can see (not hidden by a ghost veil). */
const seenFoe = (b: Battle, u: BUnit, o: BUnit) => o.hero !== null && !o.dead && o.team !== u.team && b.t >= o.hero.vanishUntil;

/** The weakest enemy hero (or what looks like one: a sheep's copy) within reach. */
function weakestHero(b: Battle, u: BUnit, reach: number): BUnit | null {
  let best: BUnit | null = null;
  let bh = Infinity;
  const c = centre(u);
  unitsNear(b, c.x, c.y, reach + 2, (o) => {
    if (o.dead || o.team === u.team || o.team === NEUTRAL || !(o.hero || o.kind === "decoy") || !targetable(b, o) || gapOf(u, o) > reach) return;
    const hp = o.hp / (1 - (o.hero ? o.hero.stat.armor : 0) || 1);
    if (hp < bh) {
      bh = hp;
      best = o;
    }
  });
  return best;
}

/** How the heroes near stack up: ours (it among them) against theirs, by health and bite as they are now (over 1: ours stronger). */
function fightOdds(b: Battle, u: BUnit, r: number): number {
  let ours = 0;
  let theirs = 0;
  for (const o of b.units) {
    if (!o.hero || o.dead) continue;
    if (o.team === u.team) {
      if (gapOf(u, o) <= r) ours += heroThreat(o) * (isHunter(o) ? 1 : 0.6);
    } else if (seenFoe(b, u, o) && gapOf(u, o) <= r) theirs += heroThreat(o) * (isHunter(o) ? 1 : 0.6);
  }
  if (!theirs) return 9;
  // Their fighters near bite too.
  const c = centre(u);
  unitsNear(b, c.x, c.y, 5, (o) => {
    if (!o.hero && !o.dead && o.team !== u.team && o.team !== NEUTRAL && o.kind !== "decoy" && gapOf(u, o) <= 4) theirs += o.hp * o.dmg * 0.5;
  });
  return ours / theirs;
}

/** An enemy hero near that's nearly down (worth chasing). */
function weakFoe(b: Battle, u: BUnit, r: number): BUnit | null {
  let best: BUnit | null = null;
  for (const o of b.units) if (seenFoe(b, u, o) && o.hp / o.maxHp < 0.35 && gapOf(u, o) <= r && !towerDanger(b, u, o.x, o.y) && (!best || o.hp < best.hp)) best = o;
  return best;
}

/** A computer sheep in trouble: its defences (a shell, vanishing, copies, a jump home). */
function aiDefend(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, hpr: number): boolean {
  const h = u.hero!;
  if (u.kind !== "sheep" || inp.ability) return false;
  const ready = (id: DefenceId) => (h.items[id] ?? 0) > 0 && b.t >= (h.itemReady[id] ?? 0);
  const slot = (id: DefenceId) => 2 + DEFENCES.indexOf(id);
  let close = 0;
  for (const o of b.units) if (o.hero && isHunter(o) && seenFoe(b, u, o) && gapOf(u, o) <= 4) close++;
  if (!close) return false;
  if (hpr < 0.6 && ready("shell")) inp.ability = slot("shell");
  else if (hpr < 0.45 && ready("vanish")) inp.ability = slot("vanish");
  else if ((close >= 2 || hpr < 0.5) && ready("decoy")) inp.ability = slot("decoy");
  else if (hpr < 0.5 && ready("blink")) {
    face(u, b.fountains[tm(u)]);
    inp.ability = slot("blink");
  } else return false;
  if (hpr < 0.5) ai.retreating = true;
  return true;
}

/** What the computer's heroes buy, item by item (six different ones at most: the slots). */
const ITEM_PLANS: Record<"builder" | "fighter" | "siege" | HunterKind, ItemId[]> = {
  builder: ["sling", "wool", "bees", "sling", "wool", "bees", "crossbow", "fleece", "wool", "sling", "crossbow", "bees", "blink", "fleece", "crossbow", "sling", "bees", "blink", "wool", "crossbow"],
  fighter: ["rod", "wool", "bell", "rod", "wool", "shell", "bell", "fleece", "rod", "shell", "crook", "bell", "rod", "fleece", "shell", "crook", "wool", "wool", "bell"],
  siege: ["wand", "wool", "flask", "wand", "boomerang", "flask", "crook", "wand", "boomerang", "wool", "vanish", "flask", "crook", "wand", "boomerang", "vanish", "wool"],
  wolf: ["fangs", "hide", "rage", "fangs", "claw", "hide", "rage", "fangs", "heart", "claw", "moon", "rage", "fangs", "heart", "hide", "moon", "fangs", "hide", "rage", "moon"],
  bear: ["hide", "wreck", "fangs", "hide", "heart", "wreck", "fangs", "claw", "hide", "heart", "wreck", "crown", "fangs", "claw", "hide", "wreck", "crown", "fangs"],
  dragon: ["fangs", "totem", "hide", "fangs", "crown", "totem", "hide", "heart", "fangs", "crown", "totem", "hide", "heart", "boots", "fangs", "hide", "boots"],
  cheetah: ["fangs", "boots", "rage", "fangs", "claw", "rage", "heart", "fangs", "boots", "claw", "moon", "rage", "fangs", "heart", "boots", "moon", "fangs", "rage"],
  orangutan: ["hide", "heart", "totem", "hide", "crown", "heart", "boots", "hide", "totem", "crown", "heart", "boots", "hide", "totem", "heart", "crown"],
};
const TECH_PLANS: Record<HeroAI["style"], TechId[]> = {
  builder: ["mining", "masonry", "deeds", "sharp", "mining", "frostlore", "deeds", "wizardry", "sharp", "mining", "deeds", "tesla", "siege", "mining", "sharp", "masonry"],
  fighter: ["mining", "deeds", "sharp", "frostlore", "mining", "deeds", "tesla", "mining", "sharp", "deeds", "mining"],
  siege: ["mining", "siege", "deeds", "sharp", "mining", "deeds", "mining", "sharp", "deeds", "mining"],
  hunter: [],
};
/** The paints each kind of computer sheep likes best. */
const PAINT_PLANS: Record<HeroAI["style"], PaintId[]> = {
  builder: ["red", "gold", "blue", "green", "purple"],
  fighter: ["blue", "green", "red", "gold", "purple"],
  siege: ["purple", "red", "gold", "blue", "green"],
  hunter: [],
};
const SKILL_PLANS: Record<HunterKind, SkillId[]> = {
  wolf: ["pounce", "bounce", "lope", "bounce", "pounce", "cleave", "howl", "cleave", "snarl", "bounce", "whirl", "pack", "whirl", "cleave", "bloodlust", "whirl", "pack", "keenfangs", "bloodlust", "lick"],
  bear: ["maul", "charge", "hibernate", "charge", "quake", "roar", "quake", "honeyfeast", "thickfat", "boulder", "quake", "rampage", "demolish", "boulder", "hibernate", "boulder", "rampage", "ironfur", "thickfat", "shockwave"],
  dragon: ["breath", "soar", "breath", "chain", "breath", "meteor", "chain", "tailsweep", "meteor", "firestorm", "chain", "inferno", "meteor", "gust", "firestorm", "inferno", "kindle", "gust", "firestorm", "searing"],
  cheetah: ["lunge", "sprint", "lunge", "swiftpaws", "lunge", "killbite", "flurry", "killbite", "flurry", "blitz", "killbite", "rend", "blitz", "flurry", "apex", "blitz", "rend", "apex", "stamina", "rend"],
  orangutan: ["seedtree", "vinewrap", "seedtree", "banana", "seedtree", "mend", "junglecall", "mend", "vinewrap", "ancient", "mend", "strangle", "ancient", "junglecall", "jungle", "ancient", "strangle", "jungle", "grove", "canopy"],
}

function aiOf(b: Battle, u: BUnit): HeroAI {
  const h = u.hero!;
  if (!h.ai) {
    const mates = b.units.filter((o) => o.hero && o.team === u.team && o.kind === "sheep");
    const nth = mates.indexOf(u);
    const style: HeroAI["style"] = u.kind === "sheep" ? (["builder", "fighter", "siege", "builder", "fighter"] as const)[Math.max(0, nth) % 5] : "hunter";
    h.ai = {
      input: noInput(),
      thinkAt: 0,
      field: null,
      fieldGoal: -1,
      fieldAt: -9,
      items: [...ITEM_PLANS[isHunterKind(u.kind) ? u.kind : (style as "builder" | "fighter" | "siege")]],
      tech: [...TECH_PLANS[style]],
      skills: isHunterKind(u.kind) ? [...SKILL_PLANS[u.kind]] : [],
      style,
      retreating: false,
      farmAt: -1,
      farmSince: 0,
      farmRest: 0,
      prey: -1,
      preySince: 0,
    };
  }
  return h.ai;
}

function frontOf(b: Battle, team: Team, lane: number): BUnit | null {
  const field = b.fields[team][lane];
  let best: BUnit | null = null;
  let bestV = Infinity;
  for (const u of b.units) {
    if (u.hero || u.dead || u.team !== team || u.lane !== lane || u.owner >= 0) continue;
    const v = field[idx(b, u.x, u.y)];
    if (v < bestV) {
      bestV = v;
      best = u;
    }
  }
  return best;
}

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

function towerDanger(b: Battle, u: BUnit, x: number, y: number): BBuilding | null {
  const me = { x, y, size: u.size };
  let danger: BBuilding | null = null;
  buildingsNear(b, x, y, 10, (s) => {
    if (danger || s.dead || s.team === u.team || isSheepBuilt(s) || s.kind === "pen" || s.kind === "shrine") return;
    const st = STRUCT_STATS[s.tier];
    if (gapOf(me, s) > st.range + 0.6) return;
    let cover = 0;
    const c = centre(s);
    unitsNear(b, c.x, c.y, st.range + 1, (o) => {
      if (o !== u && !o.dead && o.team === u.team && gapOf(o, s) <= st.range) cover += o.hero ? 1.5 : 1;
    });
    const bold = aheadBy(b, tm(u)) > 0;
    if (cover >= (bold ? 1 : 2) || (cover >= 1 && s.hp / s.maxHp < 0.6)) return;
    danger = s;
  });
  return danger;
}

function face(u: BUnit, p: Pt) {
  const c = centre(u);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const l = Math.hypot(dx, dy) || 1;
  u.fx = Math.round(dx / l);
  u.fy = Math.round(dy / l);
  if (!u.fx && !u.fy) u.fy = 1;
}

function thinkHero(b: Battle, u: BUnit, random: () => number): BattleInput {
  const ai = aiOf(b, u);
  const inp = ai.input;
  if (b.t < ai.thinkAt) {
    if (ai.field && !u.dead) inp.move = nextStep(b, u, ai.field);
    return inp;
  }
  ai.thinkAt = b.t + 0.25 + random() * 0.1;
  const h = u.hero!;
  inp.move = null;
  // Spend skill points as they come.
  if (h.points > 0) {
    // The plan, point by point: the first step not taken yet that can be.
    const seen: Partial<Record<SkillId, number>> = {};
    const planned = ai.skills.find((s) => {
      seen[s] = (seen[s] ?? 0) + 1;
      return (h.skills[s] ?? 0) < seen[s]! && !whyNotLearn(u, s);
    });
    const next = planned ?? (Object.keys(SKILLS) as SkillId[]).find((s) => !whyNotLearn(u, s));
    if (next) inp.learn = next;
  }
  if (u.dead) {
    shopFor(b, u, ai, inp);
    return inp;
  }
  const foe = (1 - u.team) as Team;
  const hpr = u.hp / u.maxHp;
  const c = centre(u);
  const home = atShop(b, u);
  if (home) shopFor(b, u, ai, inp);
  if (home && hpr < 0.9 && !ai.retreating) ai.retreating = true;
  if (ai.retreating && home && hpr >= 0.9) ai.retreating = false;
  // Weigh the fight up (both sides' heroes near, as they are now) before running, and turn back to finish one that's nearly down.
  // Under their tower with no cover, nothing's worth staying for.
  const odds = towerDanger(b, u, u.x, u.y) ? 0 : fightOdds(b, u, 9);
  if (!ai.retreating && (hpr < (u.kind === "sheep" ? 0.35 : 0.22) || (hpr < 0.5 && odds < 0.9) || (hpr < 0.35 && odds < 1.5))) ai.retreating = true;
  else if (ai.retreating && !home && !h.recallAt && hpr > 0.3 && odds > 1.6 && weakFoe(b, u, 7)) ai.retreating = false;
  if (hpr < 0.4 && (h.pouch.meat ?? 0) > 0) inp.use = "meat";
  aiDefend(b, u, ai, inp, hpr);
  // Rich enough for the next thing: go and buy it when it's quiet.
  const wants = nextWant(u, ai);
  if (!ai.retreating && !home && wants && enemyHeroesNear(b, u, 9) === 0 && (hpr < 0.75 || wants.rich)) ai.retreating = true;

  if (ai.retreating) {
    const danger = enemyHeroesNear(b, u, 5);
    if (danger) escapeMove(b, u, inp);
    if (!home && !h.recallAt && !danger && !anyEnemyNear(b, u, 6)) {
      inp.recall = true;
      return inp;
    }
    if (h.recallAt) return inp;
    goTo(b, u, ai, idx(b, Math.floor(b.fountains[tm(u)].x), Math.floor(b.fountains[tm(u)].y)));
    inp.move = ai.field ? nextStep(b, u, ai.field) : null;
    return inp;
  }
  // A sheep keeps hunters at arm's length.
  if (u.kind === "sheep") {
    let threat: BUnit | null = null;
    for (const o of b.units) if (o.hero && isHunter(o) && seenFoe(b, u, o) && gapOf(u, o) <= 2 && (!threat || gapOf(u, o) < gapOf(u, threat))) threat = o;
    if (threat) {
      if (hpr < 0.7 && b.t >= h.moveReady && !inp.ability) inp.ability = 1;
      const tc = centre(threat);
      const away = idx(b, clamp(Math.round(c.x + Math.sign(c.x - tc.x) * 5), 1, b.w - 2), clamp(Math.round(c.y + Math.sign(c.y - tc.y) * 5), 1, b.h - 2));
      goTo(b, u, ai, shutFor(b, away, u.team) ? backFrom(b, tm(u), h.lane, idx(b, u.x, u.y), 5) : away);
      inp.move = ai.field ? nextStep(b, u, ai.field) : null;
      return inp;
    }
  }
  if (isHunterKind(u.kind)) aiSkills(b, u, inp);
  const prey = preyFor(b, u, hpr);
  if (prey) {
    const pc = centre(prey);
    const want = u.kind === "sheep" ? Math.max(2, heldReach(u) - 1) : UNITS[u.kind].range;
    const g = gapOf(u, prey);
    if (u.kind === "sheep" && g < want - 1.5) {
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
  const defend = defendGoal(b, u);
  if (defend) {
    const dx = (defend.goal % b.w) - u.x;
    const dy = Math.floor(defend.goal / b.w) - u.y;
    if (defend.home && Math.hypot(dx, dy) > 40 && !h.recallAt && !anyEnemyNear(b, u, 6)) {
      inp.recall = true;
      return inp;
    }
    if (h.recallAt) return inp;
    if (u.kind === "sheep") aiBuild(b, u, ai, inp, foe);
    goTo(b, u, ai, defend.goal);
    inp.move = ai.field ? nextStep(b, u, ai.field) : null;
    return inp;
  }
  if (aiDrops(b, u, ai, inp)) return inp;
  if (u.kind === "sheep" && (aiFarms(b, u, ai, inp) || aiUpgrades(b, u, ai, inp))) return inp;
  if (aiCastle(b, u, ai, inp, hpr) || aiWild(b, u, ai, inp, hpr)) return inp;
  if (isHunterKind(u.kind)) {
    const farm = raidTarget(b, u);
    if (farm) {
      h.force = farm.id;
      h.forceUntil = b.t + 1;
      goTo(b, u, ai, idx(b, farm.x, farm.y));
      inp.move = gapOf(u, farm) <= UNITS[u.kind].range ? null : ai.field ? nextStep(b, u, ai.field) : null;
      return inp;
    }
  }
  if (aiSiege(b, u, ai, inp, hpr)) return inp;
  // The lane: with the front of your fighters (a sheep a little behind), clear of their towers.
  const lane = pushLane(b, tm(u)) ?? h.lane;
  const front = frontOf(b, tm(u), lane);
  let goal: number;
  if (front) {
    const fk = idx(b, front.x, front.y);
    goal = u.kind === "sheep" ? backFrom(b, tm(u), lane, fk, 3) : fk;
  } else {
    const towers = [...b.buildings.values()].filter((s) => s.team === u.team && !s.dead && s.kind === "tower" && s.lane === lane).sort((p, q) => p.tier - q.tier);
    const t = towers[0] ?? [...b.buildings.values()].find((s) => s.team === u.team && s.kind === "core")!;
    const p = laneAt(b.lanes[lane], u.team === SUN ? distAlong(b, lane, t) + 3 : distAlong(b, lane, t) - 3);
    goal = idx(b, clamp(Math.floor(p.x), 1, b.w - 2), clamp(Math.floor(p.y), 1, b.h - 2));
  }
  for (let n = 0; n < 14; n++) {
    const gx = goal % b.w;
    const gy = (goal - gx) / b.w;
    if (!towerDanger(b, u, gx, gy)) break;
    goal = backFrom(b, tm(u), lane, goal, 2);
  }
  if (towerDanger(b, u, u.x, u.y)) goal = backFrom(b, tm(u), lane, idx(b, u.x, u.y), 6);
  if (u.kind === "sheep") aiBuild(b, u, ai, inp, foe);
  goTo(b, u, ai, goal);
  inp.move = ai.field ? nextStep(b, u, ai.field) : null;
  return inp;
}

function nextWant(u: BUnit, ai: HeroAI): { rich: boolean } | null {
  const h = u.hero!;
  const item = ai.items.find((i) => priceOf(u, i));
  const ip = item ? priceOf(u, item) : null;
  if (ip && h.trophies >= ip.cost) return { rich: h.trophies >= ip.cost * 2 };
  const tech = ai.tech.find((t) => priceOf(u, t));
  const tp = tech ? priceOf(u, tech) : null;
  if (tp && h.gold >= tp.cost + 100) return { rich: h.gold >= tp.cost + 400 };
  return null;
}

function shopFor(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput) {
  const h = u.hero!;
  if (!atShop(b, u)) return;
  ai.items = ai.items.filter((i) => priceOf(u, i) && !(!h.items[i] && slotsUsed(h) >= ITEM_SLOTS));
  const item = ai.items[0];
  if (item && !whyNotBuy(b, u, item)) {
    inp.buy = item;
    ai.items.shift();
    return;
  }
  ai.tech = ai.tech.filter((t) => priceOf(u, t));
  const tech = ai.tech[0];
  if (tech && h.gold >= TECH[tech].costs[h.tech[tech] ?? 0] + 60 && !whyNotBuy(b, u, tech)) {
    inp.buy = tech;
    ai.tech.shift();
    return;
  }
  if (isHunterKind(u.kind)) {
    for (const p of ["bomb", "meat", "drum", "stampede", "firejar"] as PowerupId[]) {
      const want = p === "bomb" ? 2 : 1;
      if ((h.pouch[p] ?? 0) < want && !whyNotBuy(b, u, p)) {
        inp.buy = p;
        return;
      }
    }
  } else if ((h.pouch.meat ?? 0) < 1 && h.gold > 250 && !whyNotBuy(b, u, "meat")) inp.buy = "meat";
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
  let r = UNITS.sheep.range;
  if (h.items.sling) r = Math.max(r, SLING.range[h.items.sling - 1]);
  if (h.items.crossbow) r = Math.max(r, CROSSBOW.range[h.items.crossbow - 1] - 1);
  if (h.items.rod) r = Math.max(r, ROD.range);
  if (h.items.wand) r = Math.max(r, WAND.range);
  return r;
}

function enemyHeroesNear(b: Battle, u: BUnit, r: number): number {
  let n = 0;
  for (const o of b.units) if (seenFoe(b, u, o) && gapOf(u, o) <= r) n++;
  return n;
}

function anyEnemyNear(b: Battle, u: BUnit, r: number): boolean {
  let any = false;
  const c = centre(u);
  unitsNear(b, c.x, c.y, r + 1, (o) => {
    if (!o.dead && o.team !== u.team && (o.team !== NEUTRAL || o.target === u.id) && gapOf(u, o) <= r) any = true;
  });
  return any || towerDanger(b, u, u.x, u.y) !== null;
}

/** Roughly how dangerous a hero is (for deciding fights). */
function heroThreat(o: BUnit): number {
  const h = o.hero!;
  if (o.kind === "sheep") return o.hp * (UNITS.sheep.dmg + 22 * armedWith(h) + 6 * Object.values(h.items).reduce((n, v) => n + (v ?? 0), 0));
  return o.hp * o.dmg * (1 + 0.15 * h.slots.length);
}

function preyFor(b: Battle, u: BUnit, hpr: number): BUnit | null {
  if (hpr < 0.45) return null;
  const sheep = u.kind === "sheep";
  let best: BUnit | null = null;
  let bestScore = Infinity;
  for (const o of b.units) {
    if (!seenFoe(b, u, o) || b.t < o.hero!.soarUntil) continue;
    const g = gapOf(u, o);
    // A hunter comes further to join a fight a mate's already in, or to finish one that's nearly down.
    const joining = !sheep && b.units.some((m) => m !== u && m.hero && !m.dead && m.team === u.team && gapOf(m, o) <= 4);
    const fleeing = !sheep && o.hp / o.maxHp < 0.35;
    if (g > (sheep ? 6 : joining || fleeing ? 13 : 8)) continue;
    if (sheep && isHunter(o) && g < 3) continue;
    if (towerDanger(b, u, o.x, o.y) && o.hp / o.maxHp > 0.25) continue;
    const mates = b.units.filter((m) => m.hero && !m.dead && m.team === u.team && gapOf(m, o) <= 9).length;
    const theirs = b.units.filter((m) => m.hero && !m.dead && m.team === o.team && gapOf(m, o) <= 9).length;
    let mine = heroThreat(u);
    let them = heroThreat(o);
    if (isHunter(u) && o.kind === "sheep") mine *= HUNTER_VS_SHEEP;
    if (isHunter(o) && u.kind === "sheep") them *= HUNTER_VS_SHEEP;
    // Nearly down: worth finishing off.
    const low = o.hp / o.maxHp < 0.3 && mates >= theirs;
    if (!low && mates < theirs && mine < them * 1.15) continue;
    if (!low && mates === theirs && mine < them * 0.65) continue;
    const score = g + (o.hp / o.maxHp) * 4;
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  }
  return best;
}

/** The computer's hunter casts whatever would pay off just now (and uses its powerups). */
function aiSkills(b: Battle, u: BUnit, inp: BattleInput) {
  const h = u.hero!;
  const c = centre(u);
  const hpr = u.hp / u.maxHp;
  const near = (r: number) => enemiesAround(b, u.team, c, r + u.size / 2);
  const heroIn = (list: (BUnit | BBuilding)[]) => list.some((o) => isUnit(o) && o.hero);
  const unitsIn = (list: (BUnit | BBuilding)[]) => list.filter(isUnit).length;
  const builtIn = (list: (BUnit | BBuilding)[]) => list.filter((o) => !isUnit(o)).length;
  let foe: BUnit | null = null;
  for (const o of b.units) if (seenFoe(b, u, o) && gapOf(u, o) <= 9 && (!foe || gapOf(u, o) < gapOf(u, foe))) foe = o;
  const aimAtCluster = (r: number): BUnit | BBuilding | null => {
    const list = near(r);
    if (!list.length) return null;
    return list.find((o) => isUnit(o) && o.hero) ?? list.sort((p, q) => gapOf(u, p) - gapOf(u, q))[0];
  };
  for (let slot = 0; slot < h.slots.length; slot++) {
    const id = h.slots[slot];
    const rank = h.skills[id] ?? 0;
    if (!rank || b.t < (h.ready[id] ?? 0)) continue;
    const e = SKILLS[id].effect;
    const r = rank - 1;
    let go = false;
    switch (e.type) {
      case "buff":
        go = e.speed ? Boolean(foe && gapOf(u, foe) > 2 && gapOf(u, foe) < 7) : near(2.5).length > 0;
        break;
      case "heal":
        go = hpr < 0.5;
        break;
      case "team":
        go = near(4).length >= 2;
        break;
      case "summon":
        go = near(6).length >= 2 || Boolean(foe && gapOf(u, foe) < 5);
        break;
      case "maul":
        go = Boolean(foe && gapOf(u, foe) < 1.5) || near(1.5).length >= 1;
        break;
      case "plant":
        go = near(9).length >= 1 || Boolean(foe && gapOf(u, foe) < 9);
        break;
      case "vines":
        go = b.units.some((o) => o.hero && !o.dead && o.team !== u.team && o.team !== NEUTRAL && seenFoe(b, u, o) && gapOf(u, o) <= e.range);
        break;
      case "mend": {
        let hurtNear = 0;
        buildingsNear(b, c.x, c.y, e.r + 2, (s) => {
          if (!s.dead && s.team === u.team && s.hp < s.maxHp * 0.7 && distTo(s, c) <= e.r) hurtNear++;
        });
        go = hurtNear >= 1;
        break;
      }
      case "nova": {
        const list = near(e.r[r]);
        go = heroIn(list) || unitsIn(list) >= 3 || builtIn(list) >= 3;
        break;
      }
      case "quake": {
        const list = near(e.r[r]);
        go = builtIn(list) >= 3 || unitsIn(list) >= 4 || heroIn(list);
        break;
      }
      case "zone": {
        const list = near(e.r);
        go = builtIn(list) >= 3 || unitsIn(list) >= 3 || heroIn(list);
        break;
      }
      case "bounce":
        go = near(UNITS[u.kind].range + 2.5).length >= 2 || Boolean(foe && gapOf(u, foe) < UNITS[u.kind].range + 2);
        break;
      case "cone":
      case "line":
      case "rain": {
        const reach = e.type === "rain" ? e.ahead + e.r : e.len;
        const t = aimAtCluster(reach);
        if (t && (isUnit(t) ? t.hero || near(reach).length >= 3 : near(reach).length >= 2)) {
          face(u, centre(t));
          go = true;
        }
        break;
      }
      case "dash":
        if (e.fly) go = hpr < 0.35 && Boolean(foe && gapOf(u, foe) < 4);
        else if (foe && gapOf(u, foe) > 2 && gapOf(u, foe) < e.dist[r]) {
          face(u, centre(foe));
          go = true;
        } else if (e.breaks && builtIn(near(3)) >= 2) {
          const t = aimAtCluster(3);
          if (t) {
            face(u, centre(t));
            go = true;
          }
        }
        break;
    }
    if (go) {
      inp.ability = slot + 1;
      return;
    }
  }
  const ahead = near(7);
  const built = ahead.filter((o) => !isUnit(o) && isSheepBuilt(o));
  if ((h.pouch.bomb ?? 0) > 0 && built.length >= 4) {
    face(u, centre(built[0]));
    inp.use = "bomb";
  } else if ((h.pouch.drum ?? 0) > 0 && (unitsIn(near(4)) >= 4 || built.filter((o) => gapOf(u, o) < 4).length >= 4)) inp.use = "drum";
  else if ((h.pouch.stampede ?? 0) > 0 && built.length >= 6) {
    face(u, centre(built[0]));
    inp.use = "stampede";
  } else if ((h.pouch.firejar ?? 0) > 0 && built.length >= 3) {
    face(u, centre(built[0]));
    inp.use = "firejar";
  }
}

function escapeMove(b: Battle, u: BUnit, inp: BattleInput) {
  const h = u.hero!;
  if (inp.ability) return;
  if (u.kind === "sheep") {
    if (b.t >= h.moveReady) inp.ability = 1;
    return;
  }
  if (u.kind === "orangutan" && b.t >= h.moveReady) {
    face(u, b.fountains[tm(u)]);
    inp.ability = SWING_SLOT;
    return;
  }
  for (let slot = 0; slot < h.slots.length; slot++) {
    const id = h.slots[slot];
    if (b.t < (h.ready[id] ?? 0)) continue;
    const e = SKILLS[id].effect;
    if ((e.type === "buff" && e.speed) || (e.type === "dash" && e.fly) || e.type === "heal") {
      face(u, b.fountains[tm(u)]);
      inp.ability = slot + 1;
      return;
    }
  }
}

/** The other side's money farm nearest this hunter, if nobody's guarding it. */
function raidTarget(b: Battle, u: BUnit): BBuilding | null {
  if (u.hp / u.maxHp < 0.5) return null;
  let best: BBuilding | null = null;
  let bd = 14;
  buildingsNear(b, u.x, u.y, 16, (s) => {
    if (s.team === u.team || roleOf(s) !== "money") return;
    const g = gapOf(u, s);
    if (g < bd && !towerDanger(b, u, s.x, s.y)) {
      bd = g;
      best = s;
    }
  });
  if (!best) return null;
  const farm = best as BBuilding;
  return b.units.some((o) => o.hero && !o.dead && o.team !== u.team && gapOf(o, farm) < 7) ? null : farm;
}

/** The cheapest ⬆ one of a sheep's money farms can take just now (a clover farm into a gold mine, a mine deeper). */
function farmToDig(b: Battle, u: BUnit): { s: BBuilding; cost: number } | null {
  const h = u.hero!;
  let best: { s: BBuilding; cost: number } | null = null;
  for (const s of mineOf(b, u, "money")) {
    const up = BUILDS[s.kind as BuildId].upgrade;
    if (!up || (up.needs && (h.tech[up.needs] ?? 0) < (up.level ?? 1)) || h.gold < up.cost + 20) continue;
    if (!best || up.cost < best.cost) best = { s, cost: up.cost };
  }
  return best;
}

/** A computer sheep's money farms: clover near home first, then out by its towers (they earn more there), and mines dug deeper. */
function aiFarms(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput): boolean {
  const h = u.hero!;
  if (b.t < ai.farmRest || b.t < h.buildReady) return false;
  const farms = mineOf(b, u, "money");
  const want = Math.min(moneyMax(h), 4 + Math.floor(b.t / 50));
  const dig = farmToDig(b, u);
  const canPlant = farms.length < want && h.gold >= BUILDS.clover.cost;
  if (!canPlant && !dig) return false;
  if (ai.farmAt < 0) {
    ai.farmAt = canPlant ? farmSpot(b, u, farms.length) : idx(b, dig!.s.x, dig!.s.y);
    ai.farmSince = b.t;
  }
  if (ai.farmAt < 0) return false;
  // Couldn't get there in time: give up for a while.
  if (b.t - ai.farmSince > 25) {
    ai.farmAt = -1;
    ai.farmRest = b.t + 30;
    return false;
  }
  const gx = ai.farmAt % b.w;
  const gy = (ai.farmAt - gx) / b.w;
  if (Math.hypot(gx - u.x, gy - u.y) > 2.5) {
    goTo(b, u, ai, ai.farmAt);
    if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) {
      ai.farmAt = -1;
      ai.farmRest = b.t + 20;
      return false;
    }
    inp.move = nextStep(b, u, ai.field);
    return true;
  }
  if (dig)
    for (const dir of DIRS) {
      const up = upgradeOf(b, u, dir);
      if (up && !up.why && roleOf(up.s) === "money") {
        inp.build = "upgrade";
        inp.act = dir;
        return true;
      }
    }
  if (canPlant)
    for (const dir of DIRS) {
      const { x, y } = buildSpot(u, dir);
      if (!inside(b, x, y) || b.laneOf[idx(b, x, y)] >= 0) continue;
      if (!whyNotBuild(b, u, dir, "clover")) {
        inp.build = "clover";
        inp.act = dir;
        return true;
      }
    }
  // Nothing more to do here: on to the next spot.
  ai.farmAt = -1;
  return canPlant || Boolean(dig);
}

/** A castle (or shrine) that isn't ours, not too far: go and take it (two of a side at most at once). */
function aiCastle(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, hpr: number): boolean {
  const h = u.hero!;
  if (hpr < 0.5 || !b.castles.length || enemyHeroesNear(b, u, 10) > 1) return false;
  const strong = u.kind === "sheep" ? armedWith(h) >= 2 : h.level >= 3;
  if (!strong) return false;
  const team = tm(u);
  let best: BBuilding | null = null;
  let bd = 60;
  for (const id of b.castles) {
    const s = b.buildings.get(id);
    if (!s || s.dead || s.team === team || b.t < s.lockedUntil) continue;
    const g = gapOf(u, s) - (s.team === NEUTRAL ? 8 : 0) - (isSwitch(s.kind) ? 14 : 0);
    if (g >= bd) continue;
    const busy = b.units.filter((o) => o !== u && o.hero && !o.dead && o.team === team && o.hero.force === s.id).length;
    if (busy >= 3) continue;
    bd = g;
    best = s;
  }
  if (!best) return false;
  h.force = best.id;
  h.forceUntil = b.t + 1.5;
  const reach = u.kind === "sheep" ? 3 : UNITS[u.kind].range;
  if (gapOf(u, best) <= reach) {
    ai.field = null;
    return true;
  }
  goTo(b, u, ai, idx(b, best.x + 1, best.y + 1));
  if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) return false;
  inp.move = nextStep(b, u, ai.field);
  return true;
}

/** The wild: clear a camp that's near and that it can take, or (strong enough) go after Old Tusk with the others. */
function aiWild(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, hpr: number): boolean {
  const h = u.hero!;
  if (hpr < 0.6 || enemyHeroesNear(b, u, 12) > 0) {
    ai.prey = -1;
    return false;
  }
  const sheep = u.kind === "sheep";
  const power = sheep ? armedWith(h) + (h.items.crook ? 2 : 0) + (h.items.crown ? 2 : 0) : h.level / 2 + (h.items.claw ? 2 : 0) + (h.items.crown ? 2 : 0);
  let prey = ai.prey >= 0 ? b.byId.get(ai.prey) : undefined;
  if (prey && (prey.dead || b.t - ai.preySince > 40)) {
    prey = undefined;
    ai.prey = -1;
  }
  if (!prey) {
    let bd = Infinity;
    for (const o of b.units) {
      if (o.dead || o.team !== NEUTRAL) continue;
      const g = gapOf(u, o);
      const boss = o.kind === "mammoth";
      const beast = BEAST_KINDS.includes(o.kind as WildKind);
      const need = boss ? 5 : beast ? 3.5 : o.kind === "stag" ? 2.5 : o.kind === "badger" ? 1.5 : 0.5;
      if (power < need || g > (boss ? 60 : 22)) continue;
      if (boss && b.units.filter((m) => m.hero && !m.dead && m.team === u.team && gapOf(m, o) < 20).length < 2 && o.hp / o.maxHp > 0.6 && g > 20) continue;
      if (towerDanger(b, u, o.x, o.y)) continue;
      const score = g - (boss ? 25 : 0);
      if (score < bd) {
        bd = score;
        prey = o;
      }
    }
    if (!prey) return false;
    ai.prey = prey.id;
    ai.preySince = b.t;
  }
  h.force = prey.id;
  h.forceUntil = b.t + 1;
  const reach = sheep ? 3 : UNITS[u.kind].range;
  if (gapOf(u, prey) <= reach) {
    ai.field = null;
    return true;
  }
  goTo(b, u, ai, idx(b, prey.x, prey.y));
  if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) {
    ai.prey = -1;
    return false;
  }
  inp.move = nextStep(b, u, ai.field);
  return true;
}

/** Gold lying near: go and get it when it's safe. */
function aiDrops(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput): boolean {
  if (!b.drops.size || u.hp / u.maxHp < 0.5 || anyEnemyNear(b, u, 7)) return false;
  let best = -1;
  let bd = 7;
  for (const k of b.drops.keys()) {
    const x = k % b.w;
    const y = (k - x) / b.w;
    const d = Math.max(Math.abs(x - u.x), Math.abs(y - u.y));
    if (d < bd && !towerDanger(b, u, x, y)) {
      bd = d;
      best = k;
    }
  }
  if (best < 0) return false;
  goTo(b, u, ai, best, true);
  if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) return false;
  inp.move = nextStep(b, u, ai.field);
  return Boolean(inp.move);
}

/** What a computer sheep would do to one of its towers next: a level, a wizard, or paint. */
function towerWork(u: BUnit, s: BBuilding, style: HeroAI["style"]): { build: "upgrade" | "paint"; paint?: PaintId; cost: number } | null {
  const h = u.hero!;
  const def = BUILDS[s.kind as BuildId];
  if (s.level < TOWER_LEVELS) return { build: "upgrade", cost: towerUpCost(s.kind as BuildId, s.level) };
  if (def.upgrade && (!def.upgrade.needs || h.tech[def.upgrade.needs])) return { build: "upgrade", cost: def.upgrade.cost };
  if (!s.paint) {
    const paint = PAINT_PLANS[style][(s.id + u.id) % 2];
    if (paint) return { build: "paint", paint, cost: PAINTS[paint].cost };
  }
  return null;
}

/** A sheep with gold to spare walks to one of its towers and makes it stronger (a level, a wizard, a coat of paint). */
function aiUpgrades(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput): boolean {
  const h = u.hero!;
  if (h.gold < 400 || b.t < h.buildReady) return false;
  let best: BBuilding | null = null;
  let work: ReturnType<typeof towerWork> = null;
  let bd = 45;
  for (const s of mineOf(b, u, "tower")) {
    const w = towerWork(u, s, ai.style);
    if (!w || h.gold < w.cost + 150) continue;
    const d = gapOf(u, s);
    if (d < bd && !towerDanger(b, u, s.x, s.y)) {
      bd = d;
      best = s;
      work = w;
    }
  }
  if (!best || !work) return false;
  if (work.paint && gapOf(u, best) < 1.5) {
    inp.tint = work.paint;
    return true;
  }
  for (const dir of DIRS) {
    if (work.paint) break;
    const { x, y } = buildSpot(u, dir);
    if (!inside(b, x, y) || b.bAt[idx(b, x, y)] !== best.id) continue;
    inp.build = "upgrade";
    inp.act = dir;
    return true;
  }
  for (const [dx, dy] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ] as const) {
    const x = best.x + dx;
    const y = best.y + dy;
    if (!inside(b, x, y) || !fits(b, u, x, y)) continue;
    goTo(b, u, ai, idx(b, x, y));
    if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) continue;
    inp.move = nextStep(b, u, ai.field);
    return true;
  }
  return false;
}

/** A free spot near your own base, off the lanes, for money farms (the nth spreads them round). */
function farmSpot(b: Battle, u: BUnit, nth: number): number {
  const core = b.cores[tm(u)];
  const f = b.fountains[tm(u)];
  const cands: number[] = [];
  if (nth >= 4) {
    // Out by our own lane towers, off the lane, on our side of them: the further up, the more each earns.
    const towers = [...b.buildings.values()].filter((s) => s.team === u.team && !s.dead && s.kind === "tower" && s.tier <= TIER.inner);
    const out: { k: number; bonus: number }[] = [];
    for (const t of towers) {
      const tc = centre(t);
      for (let dy = -7; dy <= 7; dy++)
        for (let dx = -7; dx <= 7; dx++) {
          const x = Math.round(tc.x + dx);
          const y = Math.round(tc.y + dy);
          if (!inside(b, x, y) || Math.hypot(dx, dy) < 2.5) continue;
          const k = idx(b, x, y);
          if (b.land[k] || b.bAt[k] >= 0 || b.laneDist[k] < 1.5 || b.laneDist[k] > 6) continue;
          if (Math.hypot(x - core.x, y - core.y) > Math.hypot(tc.x - core.x, tc.y - core.y) + 1) continue;
          out.push({ k, bonus: farmBonus(b, tm(u), x, y) });
        }
    }
    if (out.length) {
      out.sort((p, q) => q.bonus - p.bonus);
      const top = out.slice(0, Math.min(out.length, 40));
      return top[(u.id * 7 + nth * 5) % top.length].k;
    }
  }
  for (let r = 6; r <= BASE_R - 2; r++)
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      const x = Math.round(core.x + Math.cos(ang) * r);
      const y = Math.round(core.y + Math.sin(ang) * r);
      if (!inside(b, x, y)) continue;
      const k = idx(b, x, y);
      if (b.land[k] || b.bAt[k] >= 0 || b.laneDist[k] < 1.5) continue;
      if (Math.hypot(x - f.x, y - f.y) < FOUNTAIN_R + 1) continue;
      let room = 0;
      for (const [dx, dy] of DIR8) if (inside(b, x + dx, y + dy) && !b.land[idx(b, x + dx, y + dy)] && b.bAt[idx(b, x + dx, y + dy)] < 0) room++;
      if (room >= 6) cands.push(k);
    }
  if (!cands.length) return -1;
  return cands[(u.id * 7 + nth * 5) % cands.length];
}

/** A computer sheep puts up towers (by its own, at the fighting, and catapults by theirs) and fences. */
function aiBuild(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, foe: Team) {
  const h = u.hero!;
  if (b.t < h.buildReady) return;
  // (Fences across the lane would block our own fighters now: posts at its edges instead.)
  if (aiPosts(b, u, ai, inp)) return;
  const mine = mineOf(b, u, "tower");
  if (h.tech.siege && h.gold >= BUILDS.catapult.cost + 40 && mine.filter((s) => s.kind === "catapult").length < 4) {
    let theirs: BBuilding | null = null;
    buildingsNear(b, u.x, u.y, 11, (s) => {
      if (!theirs && s.team === foe && !isSheepBuilt(s) && vulnerable(b, s) && gapOf(u, s) <= 8.5) theirs = s;
    });
    if (theirs && fightersNear(b, tm(u), theirs))
      for (const dir of DIRS)
        if (!whyNotBuild(b, u, dir, "catapult")) {
          inp.act = dir;
          inp.build = "catapult";
          return;
        }
  }
  if (h.gold > 300)
    for (const dir of DIRS) {
      const up = upgradeOf(b, u, dir);
      if (up && !up.why && roleOf(up.s) === "tower") {
        inp.build = "upgrade";
        inp.act = dir;
        return;
      }
    }
  const kind: BuildId = h.tech.tesla && h.gold > 200 ? "zapper" : h.tech.frostlore && h.gold > 140 ? "icetower" : "slingtower";
  // Towers right by their base buildings (the core too) while our fighters are at them.
  if (mine.length < towerMax(h) && h.gold >= BUILDS[kind].cost + 20) {
    let theirs: BBuilding | null = null;
    buildingsNear(b, u.x, u.y, 12, (s) => {
      if (!theirs && s.team === foe && !isSheepBuilt(s) && s.tier >= TIER.inner && s.tier <= TIER.core && vulnerable(b, s) && gapOf(u, s) <= 7) theirs = s;
    });
    const t = theirs as BBuilding | null;
    if (t && fightersNear(b, tm(u), t) && !mine.some((m) => gapOf(u, m) < 1.5))
      for (const dir of DIRS) {
        const spot = buildSpot(u, dir);
        if (gapOf({ x: spot.x, y: spot.y, size: 1 }, t) > (BUILDS[kind].tower?.range ?? 5) - 0.5) continue;
        if (!whyNotBuild(b, u, dir, kind)) {
          inp.act = dir;
          inp.build = kind;
          return;
        }
      }
  }
  const builder = ai.style === "builder";
  if (mine.length >= (builder ? towerMax(h) : 6) || h.gold < BUILDS[kind].cost + (builder ? 0 : 120)) return;
  if (mine.some((s) => gapOf(u, s) < 2.5)) return;
  const byOurs = [...b.buildings.values()].some((s) => s.team === u.team && s.kind === "tower" && !s.dead && gapOf(u, s) < 8);
  if (!byOurs && !anyEnemyNear(b, u, 9)) return;
  for (const dir of DIRS) {
    const { x, y } = buildSpot(u, dir);
    if (!inside(b, x, y) || b.laneDist[idx(b, x, y)] < 0) continue;
    if (!whyNotBuild(b, u, dir, kind)) {
      inp.act = dir;
      inp.build = kind;
      return;
    }
  }
}

/** Shock posts at the edges of the lane by our towers: their fighters walk between them. */
function aiPosts(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput): boolean {
  const h = u.hero!;
  if (ai.style === "siege" || h.gold < 60 || anyEnemyNear(b, u, 5)) return false;
  const tower = [...b.buildings.values()].find((s) => s.team === u.team && !s.dead && s.kind === "tower" && gapOf(u, s) < 8);
  if (!tower) return false;
  let posts = 0;
  buildingsNear(b, tower.x, tower.y, 12, (s) => {
    if (s.owner === u.id && s.kind === "post" && gapOf(s, tower) < 11) posts++;
  });
  if (posts >= (ai.style === "builder" ? 4 : 2)) return false;
  for (const dir of DIRS) {
    const { x, y } = buildSpot(u, dir);
    if (!inside(b, x, y)) continue;
    const d = b.laneDist[idx(b, x, y)];
    if (d < 0 || d > 1.2) continue;
    let near = false;
    buildingsNear(b, x, y, 3, (s) => {
      if (s.kind === "post" && s.owner === u.id && Math.hypot(s.x - x, s.y - y) < 3) near = true;
    });
    if (near || whyNotBuild(b, u, dir, "post")) continue;
    inp.act = dir;
    inp.build = "post";
    return true;
  }
  return false;
}

function defendGoal(b: Battle, u: BUnit): { goal: number; home: boolean } | null {
  const h = u.hero!;
  const lane = pushLane(b, tm(u)) ?? h.lane;
  let best: { goal: number; home: boolean; tier: number } | null = null;
  for (const s of b.buildings.values()) {
    if (s.dead || s.team !== u.team || isSheepBuilt(s) || !vulnerable(b, s)) continue;
    const home = s.tier >= TIER.pen;
    if (!home && s.lane !== lane && !(s.tier === TIER.inner && s.hp / s.maxHp < 0.6)) continue;
    if (best && best.tier >= s.tier) continue;
    let foe: BUnit | null = null;
    let fg = 9;
    const c = centre(s);
    unitsNear(b, c.x, c.y, 11, (o) => {
      if (o.dead || o.team === u.team) return;
      const g = gapOf(o, s);
      if (g < fg) {
        fg = g;
        foe = o;
      }
    });
    if (!foe || (!home && s.hp / s.maxHp > 0.85)) continue;
    const f = foe as BUnit;
    best = { goal: idx(b, f.x, f.y), home, tier: s.tier };
  }
  if (!best)
    for (const id of b.castles) {
      const s = b.buildings.get(id);
      if (!s || s.dead || s.team !== u.team || s.hp / s.maxHp > 0.8 || gapOf(u, s) > 45) continue;
      let foe: BUnit | null = null;
      const c = centre(s);
      unitsNear(b, c.x, c.y, 9, (o) => {
        if (!foe && !o.dead && o.team !== u.team && o.team !== NEUTRAL && gapOf(o, s) < 7) foe = o;
      });
      if (foe) return { goal: idx(b, (foe as BUnit).x, (foe as BUnit).y), home: false };
    }
  return best ? { goal: best.goal, home: best.home } : null;
}

const PUSH_AFTER = 150;

/** How far a side is ahead (heroes caught and base standing; below 0: behind). */
function aheadBy(b: Battle, team: Team): number {
  const foe = (1 - team) as Team;
  return (b.kills[team] - b.kills[foe]) / 3 + (standing(b, team) - standing(b, foe)) / 2;
}
const pushPlans = new WeakMap<Battle, [{ lane: number; until: number } | null, { lane: number; until: number } | null]>();
function pushLane(b: Battle, team: Team): number | null {
  if ((b.t < PUSH_AFTER && aheadBy(b, team) < 1) || b.mains === 1) return null;
  const plans = pushPlans.get(b) ?? [null, null];
  pushPlans.set(b, plans);
  const plan = plans[team];
  if (plan && b.t < plan.until) return plan.lane;
  const foe = (1 - team) as Team;
  let best = 0;
  let bestScore = Infinity;
  for (let li = 0; li < b.mains; li++) {
    const left = [...b.buildings.values()].filter((s) => s.team === foe && s.lane === li && !s.dead && !isSheepBuilt(s)).length;
    const front = frontOf(b, team, li);
    const far = front ? b.fields[team][li][idx(b, front.x, front.y)] / 100 : 1;
    const score = left * 2 + far;
    if (score < bestScore) {
      bestScore = score;
      best = li;
    }
  }
  plans[team] = { lane: best, until: b.t + 45 };
  return best;
}

/** Our fighters are at one of their buildings (or we're well ahead): go and knock it down with them. */
function aiSiege(b: Battle, u: BUnit, ai: HeroAI, inp: BattleInput, hpr: number): boolean {
  const h = u.hero!;
  if (hpr < 0.5) return false;
  const team = tm(u);
  const up = (t: Side) => b.units.filter((o) => o.hero && !o.dead && o.team === t).length;
  const bold = aheadBy(b, team) >= 1 || up(team) - up((1 - team) as Team) >= 2;
  let best: BBuilding | null = null;
  let bd = bold ? 40 : 26;
  for (const s of b.buildings.values()) {
    if (s.dead || s.team === team || isSheepBuilt(s) || s.kind === "core" || !vulnerable(b, s)) continue;
    const g = gapOf(u, s);
    if (g >= bd) continue;
    if (!fightersNear(b, team, s) && !(bold && s.hp / s.maxHp < 0.5)) continue;
    bd = g;
    best = s;
  }
  // The core too, when it can be hurt and our fighters are there.
  const core = [...b.buildings.values()].find((s) => s.kind === "core" && s.team !== team && !s.dead);
  if (!best && core && vulnerable(b, core) && fightersNear(b, team, core) && gapOf(u, core) < 40) best = core;
  if (!best) return false;
  h.force = best.id;
  h.forceUntil = b.t + 1.5;
  const reach = u.kind === "sheep" ? 3 : UNITS[u.kind].range;
  if (gapOf(u, best) <= reach) {
    ai.field = null;
    return true;
  }
  goTo(b, u, ai, idx(b, best.x, best.y));
  if (!ai.field || ai.field[idx(b, u.x, u.y)] === Infinity) return false;
  inp.move = nextStep(b, u, ai.field);
  return true;
}

function goTo(b: Battle, u: BUnit, ai: HeroAI, goal: number, exact = false) {
  const gx = goal % b.w;
  const gy = (goal - gx) / b.w;
  const ox = ai.fieldGoal % b.w;
  const oy = (ai.fieldGoal - ox) / b.w;
  // The way worked out before still does (it's on it, and the goal hasn't moved much).
  if (ai.field && ai.fieldGoal >= 0 && (exact ? goal === ai.fieldGoal : Math.hypot(gx - ox, gy - oy) <= 4) && b.t - ai.fieldAt < 3 && ai.field[idx(b, u.x, u.y)] !== Infinity) return;
  ai.field = fieldTo(b, u, goal, Math.max(30, 1.7 * Math.hypot(gx - u.x, gy - u.y) + 18), exact);
  ai.fieldGoal = goal;
  ai.fieldAt = b.t;
}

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
      if (s) {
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

/** What a hero has, all told, in gold: gold in hand, trophies (and the items they bought) at 10 gold each, know-how, powerups, and its buildings standing. */
export const TROPHY_GOLD = 10;
export function netWorth(b: Battle, u: BUnit): number {
  const h = u.hero;
  if (!h) return 0;
  let n = h.gold + h.trophies * TROPHY_GOLD;
  for (const id of ITEM_IDS) for (let i = 0; i < (h.items[id] ?? 0); i++) n += (ITEMS[id].costs[i] ?? 0) * TROPHY_GOLD;
  for (const id of TECH_IDS) for (let i = 0; i < (h.tech[id] ?? 0); i++) n += TECH[id].costs[i] ?? 0;
  for (const id of POWERUP_IDS) n += (h.pouch[id] ?? 0) * POWERUPS[id].cost;
  for (const s of b.buildings.values()) if (s.owner === u.id && !s.dead) n += s.spent;
  return Math.round(n);
}

/** What a hero has in trophies: trophies in hand, and what the items it holds cost in trophies. */
export function trophyWorth(u: BUnit): number {
  const h = u.hero;
  if (!h) return 0;
  let n = h.trophies;
  for (const id of ITEM_IDS) for (let i = 0; i < (h.items[id] ?? 0); i++) n += ITEMS[id].costs[i] ?? 0;
  return Math.round(n);
}

export function heroOf(b: Battle, pilot = "me"): (BUnit & { hero: HeroState }) | null {
  return (b.units.find((u) => isHero(u) && u.hero.pilot === pilot) as (BUnit & { hero: HeroState }) | undefined) ?? null;
}

export const heroesOf = (b: Battle, team: Team) => b.units.filter((u): u is BUnit & { hero: HeroState } => isHero(u) && u.team === team);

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
  // What it earned counts, but less and less (gold mines earn a lot).
  const raw = h.kills * 1.5 + h.assists * 0.75 + Math.sqrt(h.earned) / 25 + h.structures + h.farmsBroken * 0.1 + (won ? 4 : draw ? 1.5 : 0);
  return Math.round(raw * battleOdds(b, tm(u)));
}

export const timeLeft = (b: Battle) => Math.max(0, b.length - b.t);

// --- Online: snapshots ---------------------------------------------------------------------------

export interface BattleSnapshot {
  t: number;
  over: boolean;
  winner: Team | null;
  wave: number;
  nextWave: number;
  kills: [number, number];
  /** Every unit: id, kind, team, x, y, px, py, movedAt, hp, maxHp, dead, fx, fy, struckAt, stunUntil, lane, buffUntil, slowUntil, owner, target, power. */
  units: number[][];
  heroes: (number | string | null)[][];
  buildings?: number[][];
  /** Every building's health, when it was last struck, its level and paint: id, hp, struckAt, level, paint (-1: none), … */
  bhp: number[];
  wallVersion: number;
  /** Gold lying about: tile, value, … */
  drops: number[];
  /** Burning ground: x, y, r, until, team. */
  zones: number[][];
  /** Things about to land: x, y, r, at, team. */
  pending: number[][];
  shots: number[][];
  events: BattleEvent[];
}

const KINDS: UnitKind[] = ["sheep", "wolf", "bear", "dragon", "ram", "slinger", "bull", "cub", "crow", "boar", "dog", "llama", "bat", "adder", "fox", "badger", "stag", "mammoth", "silverback", "rhino", "croc", "knight", "archer", "golem", "decoy", "cheetah", "orangutan", "tree", "monkey", "ape", "bananamonkey", "goldmonkey", "firemonkey"];
const sideIn = (n: number): Side => (n === 1 ? MOON : n === 2 ? NEUTRAL : SUN);
const BKINDS: BuildingKind[] = ["core", "pen", "tower", ...BUILD_IDS, "keep", "range", "forge", "shrine"];
const r2 = (n: number) => Math.round(n * 100) / 100;
const HERO_NUMBERS = ["gold", "trophies", "earned", "xp", "level", "points", "kills", "deaths", "assists", "minions", "structures", "farmsBroken", "respawnAt", "recallAt", "soarUntil", "maulUntil", "dodgeUntil", "moveReady", "built", "force", "forceUntil", "phoenixAt", "vanishUntil", "shellUntil", "homeSince"] as const;
const HERO_JSON = ["items", "tech", "pouch", "skills", "slots", "ready", "speed", "haste", "power", "guard", "itemReady", "troop"] as const;

export function snapshotOf(b: Battle, withBuildings: boolean, since: number): BattleSnapshot {
  const bhp: number[] = [];
  for (const s of b.buildings.values()) if (!s.dead) bhp.push(s.id, Math.round(s.hp), r2(s.struckAt), s.level, s.paint ? PAINT_IDS.indexOf(s.paint) : -1);
  const drops: number[] = [];
  for (const [k, v] of b.drops) drops.push(k, v);
  const snap: BattleSnapshot = {
    t: r2(b.t),
    over: b.over,
    winner: b.winner,
    wave: b.wave,
    nextWave: b.nextWave,
    kills: [b.kills[0], b.kills[1]],
    units: b.units.map((u) => [u.id, KINDS.indexOf(u.kind), u.team, u.x, u.y, u.px, u.py, r2(u.movedAt), Math.round(u.hp), Math.round(u.maxHp), u.dead ? 1 : 0, u.fx, u.fy, r2(u.struckAt), r2(u.stunUntil), u.lane, r2(u.buffUntil), r2(u.slowUntil), u.owner, u.target, u.power]),
    heroes: b.units.filter(isHero).map((u) => [u.id, u.hero.pilot, u.hero.name, ...HERO_JSON.map((f) => JSON.stringify(u.hero[f])), ...HERO_NUMBERS.map((f) => r2(u.hero[f]))]),
    bhp,
    wallVersion: b.wallVersion,
    drops,
    zones: b.zones.map((z) => [r2(z.x), r2(z.y), z.r, r2(z.until), z.team]),
    pending: b.pending.map((p) => [r2(p.x), r2(p.y), p.r, r2(p.at), p.team]),
    shots: b.shots.filter((s) => s.at > since).map((s) => [SHOT_KINDS.indexOf(s.kind), s.team, r2(s.x0), r2(s.y0), r2(s.x1), r2(s.y1), r2(s.at), r2(s.r ?? 0), s.who ?? -1]),
    events: b.events,
  };
  if (withBuildings) snap.buildings = [...b.buildings.values()].map((s) => [s.id, BKINDS.indexOf(s.kind), s.team, s.x, s.y, s.size, Math.round(s.hp), s.maxHp, s.lane, s.tier, s.owner, s.dead ? 1 : 0, r2(s.struckAt), s.level, s.paint ? PAINT_IDS.indexOf(s.paint) : -1, r2(s.lockedUntil)]);
  return snap;
}

function makeBlank(kind: UnitKind): BUnit {
  const d = UNITS[kind];
  return { id: 0, kind, team: 0, size: d.size, x: 0, y: 0, px: 0, py: 0, movedAt: 0, ready: 0, fx: 0, fy: 1, hp: d.hp, maxHp: d.hp, dmg: d.dmg, nextAttack: 0, struckAt: -9, hurtAt: -9, target: -1, retargetAt: 0, lane: 0, stunUntil: 0, slowUntil: 0, buffUntil: 0, buffMul: 1, owner: -1, expires: 0, camp: -1, home: -1, power: 1, flank: 0, dead: false, hero: null };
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
    const [id, kind, team, x, y, px, py, movedAt, hp, maxHp, dead, fx, fy, struckAt, stunUntil, lane, buffUntil, slowUntil, owner, target, power] = v;
    const k = KINDS[kind] ?? "ram";
    const u: BUnit = old.get(id) ?? { ...makeBlank(k), id, team: sideIn(team) };
    Object.assign(u, { x, y, px, py, movedAt, hp, maxHp, dead: dead === 1, fx, fy, struckAt, stunUntil, lane, buffUntil: buffUntil ?? 0, slowUntil: slowUntil ?? 0, owner: owner ?? -1, target: target ?? -1, power: power ?? 1 });
    units.push(u);
    byId.set(id, u);
  }
  for (const v of snap.heroes) {
    const u = byId.get(Number(v[0]));
    if (!u) continue;
    const h = u.hero ?? blankHero(u.lane);
    h.pilot = (v[1] as string | null) ?? null;
    h.name = String(v[2]);
    HERO_JSON.forEach((f, i) => {
      try {
        (h as unknown as Record<string, unknown>)[f] = JSON.parse(String(v[3 + i]));
      } catch {
        // Keep what it had.
      }
    });
    HERO_NUMBERS.forEach((f, i) => (h[f] = Number(v[3 + HERO_JSON.length + i]) || 0));
    const it = h.items;
    h.stat = { ...blankStats(), speed: heroStep(u.kind, it) };
    u.hero = h;
  }
  b.units = units;
  b.byId = byId;
  rebuildGrid(b);
  if (snap.buildings) {
    b.buildings.clear();
    b.bAt.fill(-1);
    for (const [id, kind, team, x, y, size, hp, maxHp, lane, tier, owner, dead, struckAt, level, paint, lockedUntil] of snap.buildings) {
      const s: BBuilding = { id, kind: BKINDS[kind] ?? "hay", team: sideIn(team), x, y, size, hp, maxHp, lane, tier, owner, spent: 0, level: level ?? 1, recruitAt: 0, lockedUntil: lockedUntil ?? 0, paint: PAINT_IDS[paint ?? -1] ?? null, born: 0, nextAttack: 0, target: -1, struckAt, dead: dead === 1 };
      b.buildings.set(id, s);
      for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) if (inside(b, xx, yy)) b.bAt[idx(b, xx, yy)] = id;
    }
    b.wallVersion = snap.wallVersion;
    b.castles = [...b.buildings.values()].filter((s) => s.tier === TIER.castle).map((s) => s.id);
    syncGates(b);
  }
  for (let i = 0; i + 4 < snap.bhp.length; i += 5) {
    const s = b.buildings.get(snap.bhp[i]);
    if (s) {
      s.hp = snap.bhp[i + 1];
      s.struckAt = snap.bhp[i + 2];
      s.level = snap.bhp[i + 3];
      s.paint = PAINT_IDS[snap.bhp[i + 4]] ?? null;
    }
  }
  b.drops = new Map();
  for (let i = 0; i + 1 < snap.drops.length; i += 2) b.drops.set(snap.drops[i], snap.drops[i + 1]);
  b.zones = snap.zones.map(([x, y, r, until, team]) => ({ x, y, r, until, dps: 0, vsBuild: 1, team: team === 1 ? 1 : 0, owner: -1 }));
  b.pending = snap.pending.map(([x, y, r, at, team]) => ({ x, y, r, at, dmg: 0, vsBuild: 1, team: team === 1 ? 1 : 0, owner: -1, smash: false }));
  for (const [kind, team, x0, y0, x1, y1, at, r, who] of snap.shots)
    if (!b.shots.some((s) => s.at === at && s.x0 === x0 && s.y0 === y0 && s.x1 === x1 && s.y1 === y1 && s.kind === SHOT_KINDS[kind])) b.shots.push({ kind: SHOT_KINDS[kind] ?? "pebble", team: sideIn(team), x0, y0, x1, y1, at, r: r || undefined, who: who !== undefined && who >= 0 ? who : undefined });
  b.shots = b.shots.filter((s) => b.t - s.at < 0.8);
}

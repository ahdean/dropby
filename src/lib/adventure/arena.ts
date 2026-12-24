/**
 * The arena: heroes start on stone platforms in a ring. At "Go!" they all run
 * for the critters wandering about the middle; touching one catches it.
 * Skills help: running faster, catching from further, luring, trapping,
 * digging pits, stunning and pushing rivals, helping your partner. After a
 * minute, whoever caught the most wins.
 *
 * There are two arenas. The Stone Ring: twenty heroes on sand. The Jungle
 * (opened by winning in the Stone Ring): twenty-five heroes in an arena half
 * as wide again, with trees and boulders in the way, mud and a stream that
 * slow you down, tall grass that hides critters, and jungle creatures worth
 * more: frogs that hop, beetles, parrots and monkeys (two each) and the rare
 * golden lizard (three).
 *
 * You steer your own hero; the others are run by the computer, including
 * your partner's hero using their own skills. This file is the whole game
 * without any drawing: the screen (components/adventure/ArenaGame) calls
 * `step` many times a second with what the player is pressing, and draws the
 * result. Randomness comes from a seed, so a match can be replayed.
 */
import { changeAttributes, effectiveAttributes, flatAttributes, type AttributeChange, type Attributes } from "./attributes";
import { HEROES, heroAttributes, type HeroId } from "./heroes";
import { armed, cooldownOf, lasting, power, randomBuild, rank, reaching, skill, type SkillId, type SkillRanks } from "./skills";

export type ArenaKind = "stone" | "jungle" | "caves" | "volcano" | "sky";

export interface ArenaSpec {
  kind: ArenaKind;
  name: string;
  emoji: string;
  radius: number;
  /** How far out the platforms stand. */
  platform: number;
  runners: number;
  maxCritters: number;
  spawnEvery: number;
  /** Rivals are this many levels above you. */
  rivalLevels: number;
  /** How far up the ladder of arenas (0: the Stone Ring); winning one opens the next. */
  tier: number;
  /** The creatures that come out, and how often (out of 100). */
  mix: [CritterKind, number][];
  blurb: string;
}

export const ARENAS: Record<ArenaKind, ArenaSpec> = {
  stone: { kind: "stone", tier: 0, name: "Stone Ring", emoji: "🏟️", radius: 170, platform: 150, runners: 20, maxCritters: 12, spawnEvery: 0.45, rivalLevels: 0, mix: [["blob", 100]], blurb: "Sand in a stone ring." },
  jungle: {
    kind: "jungle",
    tier: 1,
    name: "Jungle",
    emoji: "🌴",
    radius: 255,
    platform: 228,
    runners: 25,
    maxCritters: 18,
    spawnEvery: 0.34,
    rivalLevels: 3,
    mix: [
      ["beetle", 30],
      ["frog", 28],
      ["parrot", 15],
      ["monkey", 19],
      ["lizard", 8],
    ],
    blurb: "Trees and boulders in the way, mud and a stream to slow you, tall grass that hides critters.",
  },
  caves: {
    kind: "caves",
    tier: 2,
    name: "Frozen Caves",
    emoji: "🧊",
    radius: 300,
    platform: 268,
    runners: 30,
    maxCritters: 22,
    spawnEvery: 0.3,
    rivalLevels: 6,
    mix: [
      ["penguin", 40],
      ["snowhare", 38],
      ["crystalbat", 22],
    ],
    blurb: "Slippery ice you slide on (hard to stop and turn), icicles in the way, penguins, snow hares and crystal bats.",
  },
  volcano: {
    kind: "volcano",
    tier: 3,
    name: "Volcano",
    emoji: "🌋",
    radius: 340,
    platform: 304,
    runners: 35,
    maxCritters: 26,
    spawnEvery: 0.27,
    rivalLevels: 9,
    mix: [
      ["firebeetle", 45],
      ["salamander", 45],
      ["phoenix", 10],
    ],
    blurb: "Lava that burns and throws you back, geysers that erupt and stun, fire beetles, salamanders and the rare phoenix chick.",
  },
  sky: {
    kind: "sky",
    tier: 4,
    name: "Sky Isles",
    emoji: "☁️",
    radius: 380,
    platform: 340,
    runners: 40,
    maxCritters: 30,
    spawnEvery: 0.25,
    rivalLevels: 12,
    mix: [
      ["cloudsheep", 50],
      ["stormbird", 44],
      ["skywhale", 6],
    ],
    blurb: "Islands in the clouds: gaps to fall through, gusts of wind that push you, cloud sheep, storm birds and the rare sky whale.",
  },
};

/** The arenas in order, from the Stone Ring up. */
export const ARENA_LADDER = (Object.values(ARENAS) as ArenaSpec[]).sort((a, b) => a.tier - b.tier).map((a) => a.kind);

/** The Stone Ring's size and number of heroes. */
export const ARENA_RADIUS = ARENAS.stone.radius;
export const PLATFORM_RADIUS = ARENAS.stone.platform;
export const RUNNERS = ARENAS.stone.runners;
export const MATCH_SECONDS = 60;
export const COUNTDOWN = 3;

export interface ArenaHero {
  name: string;
  heroId: HeroId;
  attributes: Attributes;
  skills: SkillRanks;
}

export interface Runner {
  id: number;
  name: string;
  heroId: HeroId;
  you: boolean;
  partner: boolean;
  x: number;
  y: number;
  /** Where its platform is. */
  homeX: number;
  homeY: number;
  facing: 1 | -1;
  captures: number;
  stunnedUntil: number;
  /** It was stunned, and hasn't had its Second Wind yet. */
  wasStunned: boolean;
  shieldUntil: number;
  /** Shield (the passive): when it will block a stun again. */
  guardReadyAt: number;
  dashUntil: number;
  /** A burst of speed (Slipstream, Rally, Cheer, Second Wind) until this time, and how much. */
  boostUntil: number;
  boost: number;
  /** Sidestep: the next stun misses until this time. */
  dodgeUntil: number;
  /** Camouflage: hidden until this time. */
  hiddenUntil: number;
  /** Charge: rushing until this time, in this direction, and who it has knocked aside. */
  chargeUntil: number;
  chargeDir: { x: number; y: number };
  chargeHit: number[];
  titanUntil: number;
  togetherUntil: number;
  doubleUntil: number;
  /** A computer runner chasing a decoy until this time. */
  chaseUntil: number;
  /** How it's moving (it slides on ice), and when lava, a geyser or a fall last got it. */
  vx: number;
  vy: number;
  hurtAt: number;
  /** When each active skill is ready again. */
  readyAt: Partial<Record<SkillId, number>>;
  skills: SkillRanks;
  attributes: Attributes;
  /** The computer's plan for this runner: where it's heading, and when it next thinks. */
  aim: { x: number; y: number } | null;
  thinkAt: number;
  catchCount: number;
}

export type CritterKind =
  | "blob"
  | "beetle"
  | "frog"
  | "parrot"
  | "monkey"
  | "lizard"
  | "penguin"
  | "snowhare"
  | "crystalbat"
  | "firebeetle"
  | "salamander"
  | "phoenix"
  | "cloudsheep"
  | "stormbird"
  | "skywhale";

export const CRITTERS: Record<CritterKind, { name: string; worth: number; speed: number; flee: number; flies?: boolean; hops?: boolean }> = {
  blob: { name: "Critter", worth: 1, speed: 30, flee: 48 },
  beetle: { name: "Beetle", worth: 1, speed: 20, flee: 34 },
  frog: { name: "Frog", worth: 1, speed: 0, flee: 95, hops: true },
  parrot: { name: "Parrot", worth: 2, speed: 52, flee: 70, flies: true },
  monkey: { name: "Monkey", worth: 2, speed: 40, flee: 78 },
  lizard: { name: "Golden lizard", worth: 3, speed: 62, flee: 100 },
  penguin: { name: "Penguin", worth: 1, speed: 18, flee: 30 },
  snowhare: { name: "Snow hare", worth: 2, speed: 50, flee: 92, hops: true },
  crystalbat: { name: "Crystal bat", worth: 3, speed: 70, flee: 90, flies: true },
  firebeetle: { name: "Fire beetle", worth: 1, speed: 26, flee: 40 },
  salamander: { name: "Salamander", worth: 2, speed: 44, flee: 70 },
  phoenix: { name: "Phoenix chick", worth: 4, speed: 80, flee: 110, flies: true },
  cloudsheep: { name: "Cloud sheep", worth: 1, speed: 16, flee: 34, flies: true },
  stormbird: { name: "Storm bird", worth: 2, speed: 66, flee: 95, flies: true },
  skywhale: { name: "Sky whale", worth: 6, speed: 14, flee: 22, flies: true },
};

export interface Critter {
  id: number;
  kind: CritterKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turnAt: number;
  /** Drawn toward a runner (Lure, Shepherd) or a place (a bait cage) until this time. */
  lureTo: number | null;
  lurePoint: { x: number; y: number } | null;
  lureUntil: number;
  /** Frozen in fright (Roar) until this time. */
  frozenUntil: number;
  caughtBy: number | null;
  /** A little variety in looks (0–2). */
  look: number;
}

export interface Trap {
  x: number;
  y: number;
  owner: number;
  armedAt: number;
  until: number;
}

/** A pit (Pitfall) or a baited cage: critters that wander in are caught for its owner. */
export interface Pit {
  x: number;
  y: number;
  r: number;
  owner: number;
  until: number;
  /** How many more it can hold. */
  left: number;
  bait: boolean;
}

export type ObstacleKind = "tree" | "rock" | "mud" | "stream" | "grass" | "ice" | "icicle" | "lava" | "geyser" | "gap" | "wind";
export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  y: number;
  r: number;
  /** A geyser's timing (seconds into its cycle at the start); wind's direction (radians). */
  phase?: number;
  angle?: number;
}
const SOLID: ObstacleKind[] = ["tree", "rock", "icicle"];
/** A geyser erupts for this long, every this many seconds. */
export const GEYSER_EVERY = 6;
export const GEYSER_BURST = 0.8;
export const erupting = (o: Obstacle, t: number) => o.kind === "geyser" && (((t + (o.phase ?? 0)) % GEYSER_EVERY) + GEYSER_EVERY) % GEYSER_EVERY < GEYSER_BURST;

/** Something to show briefly: "+1", "Stunned!", a skill's name. */
export interface ArenaEvent {
  t: number;
  x: number;
  y: number;
  text: string;
  tone: "good" | "bad" | "skill";
}

export interface Arena {
  kind: ArenaKind;
  radius: number;
  /** Seconds since "Go!" (negative during the countdown). */
  t: number;
  runners: Runner[];
  critters: Critter[];
  traps: Trap[];
  pits: Pit[];
  /** Afterimages: they catch the critters they touch. */
  ghosts: { x: number; y: number; owner: number; heroId: HeroId; until: number }[];
  /** Decoys (rivals chase them) and spider webs (rivals crawl through them). */
  decoys: { x: number; y: number; owner: number; until: number }[];
  webs: { x: number; y: number; r: number; owner: number; until: number }[];
  /** Time Slip: everyone but its owner (and their partner) runs at half speed until then. */
  slip: { owner: number; until: number } | null;
  obstacles: Obstacle[];
  events: ArenaEvent[];
  over: boolean;
  /** Effects to draw: a ring at a place, until a time; a line (a thrown boulder). */
  rings: { x: number; y: number; r: number; until: number; tone: "stun" | "net" | "lure" | "push" }[];
  bolts: { x1: number; y1: number; x2: number; y2: number; until: number }[];
  nextCritterId: number;
  spawnAt: number;
  seed: number;
  /** For the results: stuns your hero put on your partner's, and help given to it. */
  stunnedPartner: number;
  helpedPartner: number;
}

export interface ArenaInput {
  /** A direction to run in (keyboard), length up to 1. */
  dir?: { x: number; y: number } | null;
  /** A place to run to (tap or pointer). */
  to?: { x: number; y: number } | null;
  /** An active skill to use now. */
  use?: SkillId | null;
}

/** A small, fast random number source that gives the same numbers for the same seed. */
export function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The computer rivals' names: people from round the lake (dressed as one of the ten townsfolk). */
const RIVAL_NAMES = [
  "Alma", "Bea", "Cal", "Dot", "Eli", "Fern", "Gus", "Hazel", "Ivy", "Jonah",
  "Kit", "Lena", "Milo", "Nora", "Otto", "Pia", "Ravi", "Sage", "Tess", "Uma",
  "Vic", "Wes", "Yara", "Zeke", "Noor",
];

/** A computer rival: someone dressed as one of the townsfolk, with skills along a random path up the tree. */
function rivalHero(random: () => number, index: number, level: number): ArenaHero {
  const h = HEROES[Math.floor(random() * HEROES.length)];
  const jitter: AttributeChange = {};
  for (const id of Object.keys(flatAttributes(0)) as (keyof Attributes)[]) jitter[id] = Math.floor(random() * 3) - 1 + Math.floor(level / 4);
  const attributes = changeAttributes(heroAttributes(), jitter);
  return { name: RIVAL_NAMES[index % RIVAL_NAMES.length], heroId: h.id, attributes, skills: armed(randomBuild(random, level, attributes)) };
}

function makeRunner(id: number, hero: ArenaHero, angle: number, platform: number, flags: { you?: boolean; partner?: boolean }): Runner {
  const homeX = Math.cos(angle) * platform;
  const homeY = Math.sin(angle) * platform;
  return {
    id,
    name: hero.name,
    heroId: hero.heroId,
    you: Boolean(flags.you),
    partner: Boolean(flags.partner),
    x: homeX,
    y: homeY,
    homeX,
    homeY,
    facing: homeX > 0 ? -1 : 1,
    captures: 0,
    stunnedUntil: -Infinity,
    wasStunned: false,
    shieldUntil: -Infinity,
    guardReadyAt: -Infinity,
    dashUntil: -Infinity,
    boostUntil: -Infinity,
    boost: 0,
    dodgeUntil: -Infinity,
    hiddenUntil: -Infinity,
    chargeUntil: -Infinity,
    chargeDir: { x: 0, y: 0 },
    chargeHit: [],
    titanUntil: -Infinity,
    togetherUntil: -Infinity,
    doubleUntil: -Infinity,
    chaseUntil: -Infinity,
    vx: 0,
    vy: 0,
    hurtAt: -Infinity,
    readyAt: {},
    skills: hero.skills,
    // Past 20, attribute points count for less and less.
    attributes: effectiveAttributes(hero.attributes),
    aim: null,
    thinkAt: 0,
    catchCount: 0,
  };
}

/** An arena's ground: trees and boulders, mud and streams, ice, lava, gaps… (the same for the same seed). */
function arenaObstacles(random: () => number, spec: ArenaSpec): Obstacle[] {
  const out: Obstacle[] = [];
  if (spec.kind === "stone") return out;
  const fits = (x: number, y: number, r: number, gap: number) => {
    const d = Math.hypot(x, y);
    if (d + r > spec.platform - 26 || d - r < 28) return false;
    return out.every((o) => (SOLID.includes(o.kind) || o.kind === "gap" || o.kind === "lava" ? Math.hypot(o.x - x, o.y - y) > o.r + r + gap : true));
  };
  const place = (kind: ObstacleKind, count: number, rMin: number, rMax: number, gap: number, extra: () => Partial<Obstacle> = () => ({})) => {
    for (let n = 0, tries = 0; n < count && tries < 600; tries++) {
      const a = random() * Math.PI * 2;
      const d = 40 + random() * (spec.platform - 80);
      const r = rMin + random() * (rMax - rMin);
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      const blocking = SOLID.includes(kind) || kind === "gap" || kind === "lava" || kind === "geyser";
      if (blocking ? fits(x, y, r, gap) : Math.hypot(x, y) + r < spec.platform - 20) {
        out.push({ kind, x, y, r, ...extra() });
        n++;
      }
    }
  };
  /** A winding chain of round pools across the arena (a stream, or a river of lava). */
  const river = (kind: ObstacleKind, r: number) => {
    const a = random() * Math.PI;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    for (let s = -spec.platform + 40; s <= spec.platform - 40; s += r * 1.1) {
      const wobble = Math.sin(s / 38) * 34;
      out.push({ kind, x: cx * s - cy * wobble, y: cy * s + cx * wobble, r });
    }
  };
  const scale = spec.radius / 255;
  if (spec.kind === "jungle") {
    river("stream", 12);
    place("mud", 4, 22, 32, 0);
    place("grass", 6, 24, 36, 0);
    place("tree", 11, 11, 16, 26);
    place("rock", 6, 8, 12, 24);
  } else if (spec.kind === "caves") {
    place("ice", 8, 34 * scale, 52 * scale, 0);
    place("icicle", 16, 9, 15, 26);
    place("rock", 6, 9, 13, 24);
  } else if (spec.kind === "volcano") {
    place("lava", 7, 18, 30, 30);
    place("geyser", 6, 14, 18, 30, () => ({ phase: random() * GEYSER_EVERY }));
    place("rock", 12, 9, 15, 26);
  } else if (spec.kind === "sky") {
    place("gap", 9, 20, 34, 34);
    place("wind", 6, 40, 60, 0, () => ({ angle: random() * Math.PI * 2 }));
    place("grass", 5, 22, 30, 0);
  }
  return out;
}

/**
 * A new match. `partner` is your partner's hero (null if they haven't chosen
 * one); `borrow` is what each hero borrows from the other through their bond.
 */
export function createArena(opts: { you: ArenaHero; partner: ArenaHero | null; seed: number; level: number; kind?: ArenaKind; borrow?: { you?: AttributeChange; partner?: AttributeChange } }): Arena {
  const spec = ARENAS[opts.kind ?? "stone"];
  const random = randomFrom(opts.seed);
  const runners: Runner[] = [];
  // You at the bottom of the ring, your partner beside you, rivals all around.
  const angleFor = (i: number) => Math.PI / 2 + (i * 2 * Math.PI) / spec.runners;
  const you = { ...opts.you, attributes: changeAttributes(opts.you.attributes, opts.borrow?.you) };
  runners.push(makeRunner(0, you, angleFor(0), spec.platform, { you: true }));
  let next = 1;
  if (opts.partner) {
    const partner = { ...opts.partner, attributes: changeAttributes(opts.partner.attributes, opts.borrow?.partner) };
    runners.push(makeRunner(next, partner, angleFor(next), spec.platform, { partner: true }));
    next++;
  }
  for (; next < spec.runners; next++) runners.push(makeRunner(next, rivalHero(random, next, opts.level + spec.rivalLevels), angleFor(next), spec.platform, {}));
  return {
    kind: spec.kind,
    radius: spec.radius,
    t: -COUNTDOWN,
    runners,
    critters: [],
    traps: [],
    pits: [],
    ghosts: [],
    decoys: [],
    webs: [],
    slip: null,
    obstacles: arenaObstacles(random, spec),
    events: [],
    over: false,
    rings: [],
    bolts: [],
    nextCritterId: 1,
    spawnAt: 0,
    seed: Math.floor(random() * 2 ** 31),
    stunnedPartner: 0,
    helpedPartner: 0,
  };
}

// --- what a runner's attributes and skills come to ---------------------------

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Are these two on the same side (you and your partner)? */
function friends(a: Runner, b: Runner): boolean {
  return (a.you && b.partner) || (a.partner && b.you);
}

const partnerOf = (arena: Arena, r: Runner) => arena.runners.find((o) => friends(r, o));

/** The ground under a point slows by this much (1 = not at all). */
function terrain(arena: Arena, p: { x: number; y: number }): number {
  let f = 1;
  for (const o of arena.obstacles) {
    if (o.kind === "mud" && dist(o, p) < o.r) f = Math.min(f, 0.5);
    else if (o.kind === "stream" && dist(o, p) < o.r) f = Math.min(f, 0.62);
  }
  return f;
}

/** Is a critter hidden in tall grass? */
export function inGrass(arena: Arena, c: { x: number; y: number }): boolean {
  return arena.obstacles.some((o) => o.kind === "grass" && dist(o, c) < o.r);
}

export function speedOf(r: Runner, arena: Arena): number {
  let speed = 52 + r.attributes.fast * 2.6;
  speed *= 1 + 0.02 * power(r.skills, "quickFeet");
  const partner = partnerOf(arena, r);
  if (partner && rank(r.skills, "kindred") > 0 && dist(r, partner) < 90) speed *= 1 + 0.015 * power(r.skills, "kindred");
  if (partner) speed *= 1 + 0.015 * power(partner.skills, "tailwind");
  if (arena.t < r.boostUntil) speed *= 1 + r.boost;
  if (arena.t < r.dashUntil) speed *= 2;
  if (arena.t < r.chargeUntil) speed *= 2.4;
  if (arena.t < r.togetherUntil) speed *= 1.5;
  // Mud and streams (Light Step takes 5% off the slowing for each point).
  const ground = terrain(arena, r);
  if (ground < 1) speed *= 1 - (1 - ground) * Math.max(0.05, 1 - 0.05 * power(r.skills, "lightStep"));
  // Rivals' webs, Time Slip, and bumping into a Sturdy rival.
  if (arena.webs.some((w) => w.owner !== r.id && dist(w, r) < w.r && !friendsById(arena, w.owner, r))) speed *= 0.3;
  if (arena.slip && arena.t < arena.slip.until && arena.slip.owner !== r.id && !friendsById(arena, arena.slip.owner, r)) speed *= 0.5;
  for (const o of arena.runners) {
    const sturdy = Math.min(15, power(o.skills, "sturdy"));
    if (sturdy > 0 && o.id !== r.id && !friends(o, r) && dist(o, r) < 16) speed *= 1 - 0.03 * sturdy;
  }
  return speed;
}

const friendsById = (arena: Arena, id: number, r: Runner) => {
  const o = arena.runners.find((x) => x.id === id);
  return o ? friends(o, r) : false;
};

export function catchRadiusOf(r: Runner, arena?: Arena): number {
  let radius = 9 + 0.7 * power(r.skills, "keenEye") + r.attributes.inventive * 0.15;
  if (arena) {
    const partner = partnerOf(arena, r);
    if (partner && (rank(r.skills, "teamwork") > 0 || rank(partner.skills, "teamwork") > 0) && dist(r, partner) < 90) radius += 5;
    if (arena.t < r.titanUntil || arena.t < r.togetherUntil) radius *= 2;
  }
  return radius;
}

export function stunSecondsFor(r: Runner, base: number): number {
  return base * Math.max(0.15, 1 - 0.04 * power(r.skills, "ironWill")) * (1 - Math.min(0.3, r.attributes.resilient * 0.015));
}

function say(arena: Arena, at: { x: number; y: number }, text: string, tone: ArenaEvent["tone"]) {
  arena.events.push({ t: arena.t, x: at.x, y: at.y - 14, text, tone });
}

/** A roll of the dice for a passive skill (the same in the same moment for the same runner, so a match replays the same). */
function chance(arena: Arena, r: Runner, salt: number, p: number): boolean {
  if (p <= 0) return false;
  const v = Math.sin((arena.t * 1000 + r.id * 97 + salt * 31 + arena.seed) * 12.9898) * 43758.5453;
  return v - Math.floor(v) < p;
}

/** Stun a runner (unless shielded, already stunned, dodging or hidden from a rival; passives can turn it aside or shorten it). */
function stun(arena: Arena, by: Runner, target: Runner, base: number, opts: { trap?: boolean; back?: boolean } = {}) {
  if (arena.t < target.shieldUntil || arena.t < target.stunnedUntil) return;
  const rival = !friends(by, target) && by.id !== target.id;
  if (arena.t < target.dodgeUntil) {
    target.dodgeUntil = -Infinity;
    say(arena, target, "Dodged!", "skill");
    return;
  }
  if (rival && arena.t < target.hiddenUntil && !opts.trap) return;
  // Shield: blocks a stun, then recharges.
  if (rank(target.skills, "shield") > 0 && arena.t >= target.guardReadyAt) {
    target.guardReadyAt = arena.t + Math.max(4, 16 - power(target.skills, "shield"));
    say(arena, target, "Blocked!", "skill");
    return;
  }
  // Sidestep (and Camouflage, against rivals): sometimes it just misses.
  if (chance(arena, target, 1, 0.03 * power(target.skills, "sidestep")) || (rival && !opts.trap && chance(arena, target, 2, 0.02 * power(target.skills, "camouflage")))) {
    say(arena, target, "Missed!", "skill");
    return;
  }
  // Mend (yours or your partner's): sometimes shaken off at once.
  const mate = partnerOf(arena, target);
  if (chance(arena, target, 3, 0.04 * Math.max(power(target.skills, "mend"), mate ? power(mate.skills, "mend") : 0))) {
    say(arena, target, "Mended!", "skill");
    return;
  }
  let seconds = stunSecondsFor(target, base);
  if (opts.trap) seconds *= Math.max(0.05, 1 - 0.05 * power(target.skills, "lightStep"));
  // Bulwark (yours or your partner's): shorter while you're together.
  if (mate && dist(mate, target) < 90) seconds *= 1 - Math.min(0.5, 0.05 * Math.max(power(target.skills, "bulwark"), power(mate.skills, "bulwark")));
  target.stunnedUntil = arena.t + seconds;
  target.wasStunned = true;
  say(arena, target, "Stunned!", target.you ? "bad" : "skill");
  if (by.you && target.partner) arena.stunnedPartner += 1;
  // Pickpocket: take one of their catches.
  if (rival && rank(by.skills, "pickpocket") > 0 && target.captures > 0) {
    target.captures -= 1;
    by.captures += 1;
    say(arena, by, "+1 pinched", by.you ? "good" : "skill");
  }
  // Guardian: whoever stuns your partner gets stunned back.
  const guard = partnerOf(arena, target);
  if (rival && !opts.back && guard && rank(guard.skills, "guardian") > 0 && by.id !== guard.id) {
    stun(arena, guard, by, 1.2, { back: true });
    if (guard.you) arena.helpedPartner += 1;
  }
}

/** Push a runner away from a point (Sturdy ones barely move). */
function push(arena: Arena, r: Runner, from: { x: number; y: number }, amount: number) {
  const d = Math.max(1, dist(r, from));
  const k = amount * Math.max(0.05, 1 - 0.06 * power(r.skills, "sturdy"));
  r.x += ((r.x - from.x) / d) * k;
  r.y += ((r.y - from.y) / d) * k;
  keepInside(arena, r);
}

const freeCritters = (arena: Arena) => arena.critters.filter((c) => c.caughtBy === null);

/** Which way a runner is heading (where it's aiming, or the way it faces). */
function heading(r: Runner): { x: number; y: number } {
  if (r.aim) {
    const d = dist(r, r.aim);
    if (d > 2) return { x: (r.aim.x - r.x) / d, y: (r.aim.y - r.y) / d };
  }
  return { x: r.facing, y: 0 };
}

// --- skills -----------------------------------------------------------------

/** Use an active skill now, if the runner has it and it's ready (and it would do something). True if it was used. */
export function triggerSkill(arena: Arena, r: Runner, id: SkillId, random: () => number = Math.random): boolean {
  const s = skill(id);
  if (s.kind !== "active" || rank(r.skills, id) < 1) return false;
  if (arena.t < 0 || arena.t < r.stunnedUntil || arena.t < (r.readyAt[id] ?? -Infinity)) return false;
  const partner = partnerOf(arena, r);
  const t = arena.t;
  const luck = Math.round(power(r.skills, "trappersLuck") / 3);
  // Each rank past the first: lasts longer, reaches further.
  const L = lasting(r.skills, id);
  const F = reaching(r.skills, id);
  switch (id) {
    // Swift
    case "dash":
      r.dashUntil = t + 1.5 * L;
      break;
    case "blink": {
      const h = heading(r);
      const jump = r.aim ? Math.min(60 * F, Math.max(1, dist(r, r.aim))) : 40 * F;
      r.x += h.x * jump;
      r.y += h.y * jump;
      keepInside(arena, r);
      break;
    }
    case "pounce": {
      const target = freeCritters(arena)
        .filter((c) => dist(c, r) < 85 * F)
        .sort((a, b) => dist(a, r) - dist(b, r))[0];
      if (!target) return false;
      r.x = target.x;
      r.y = target.y;
      catchCritter(arena, r, target, random);
      break;
    }
    case "afterimage":
      arena.ghosts.push({ x: r.x, y: r.y, owner: r.id, heroId: r.heroId, until: t + 4 * L });
      break;
    case "whirlwind":
      for (const c of freeCritters(arena)) {
        if (dist(c, r) < 75 * F) {
          c.lureTo = r.id;
          c.lurePoint = null;
          c.lureUntil = t + 1.6 * L;
        }
      }
      for (const o of arena.runners) if (o.id !== r.id && !friends(r, o) && dist(o, r) < 55 * F) push(arena, o, r, 38);
      arena.rings.push({ x: r.x, y: r.y, r: 75 * F, until: t + 0.6, tone: "push" });
      break;
    case "timeSlip":
      arena.slip = { owner: r.id, until: t + 3 * L };
      break;
    // Cunning
    case "lure":
      for (const c of freeCritters(arena)) {
        if (dist(c, r) < 130 * F) {
          c.lureTo = r.id;
          c.lurePoint = null;
          c.lureUntil = t + 3 * L;
        }
      }
      arena.rings.push({ x: r.x, y: r.y, r: 130 * F, until: t + 0.6, tone: "lure" });
      break;
    case "pitfall":
      arena.pits.push({ x: r.x, y: r.y, r: 14 * F, owner: r.id, until: t + 12 * L, left: 3 + luck, bait: false });
      break;
    case "decoy": {
      const h = heading(r);
      const decoy = { x: r.x + h.x * 30, y: r.y + h.y * 30, owner: r.id, until: t + 3 * L };
      keepInside(arena, decoy);
      arena.decoys.push(decoy);
      for (const o of arena.runners) {
        if (o.you || o.id === r.id || friends(r, o) || dist(o, r) > 150 * F) continue;
        o.chaseUntil = t + 3 * L;
        o.aim = { x: decoy.x, y: decoy.y };
      }
      break;
    }
    case "cage":
      arena.pits.push({ x: r.x, y: r.y, r: 15 * F, owner: r.id, until: t + 10 * L, left: 4 + luck, bait: true });
      break;
    case "web":
      arena.webs.push({ x: r.x, y: r.y, r: 45 * F, owner: r.id, until: t + 6 * L });
      break;
    case "grandLure":
      for (const c of freeCritters(arena)) {
        c.lureTo = r.id;
        c.lurePoint = null;
        c.lureUntil = t + 3 * L;
      }
      arena.rings.push({ x: r.x, y: r.y, r: arena.radius, until: t + 0.8, tone: "lure" });
      break;
    // Might
    case "shout":
    case "quake": {
      const radius = (id === "shout" ? 45 + r.attributes.strong : 95) * F;
      for (const o of arena.runners) {
        if (o.id === r.id || dist(o, r) > radius) continue;
        // The computer never stuns its own partner; you can (it costs you).
        if (!r.you && friends(r, o)) continue;
        stun(arena, r, o, (id === "shout" ? 1.3 : 1.9) * L);
      }
      arena.rings.push({ x: r.x, y: r.y, r: radius, until: t + 0.5, tone: "stun" });
      break;
    }
    case "charge":
      r.chargeUntil = t + 1 * L;
      r.chargeDir = heading(r);
      r.chargeHit = [];
      break;
    case "roar":
      for (const o of arena.runners) if (o.id !== r.id && !friends(r, o) && dist(o, r) < 70 * F) push(arena, o, r, 45);
      for (const c of freeCritters(arena)) if (dist(c, r) < 70 * F) c.frozenUntil = t + 1.5 * L;
      arena.rings.push({ x: r.x, y: r.y, r: 70 * F, until: t + 0.5, tone: "push" });
      break;
    case "boulder": {
      const h = heading(r);
      const rivals = arena.runners.filter((o) => o.id !== r.id && !friends(r, o) && arena.t >= o.stunnedUntil && dist(o, r) < 170);
      const ahead = rivals.filter((o) => ((o.x - r.x) * h.x + (o.y - r.y) * h.y) / Math.max(1, dist(o, r)) > 0.5);
      const target = (ahead.length ? ahead : rivals.filter((o) => dist(o, r) < 110)).sort((a, b) => dist(a, r) - dist(b, r))[0];
      if (!target) return false;
      arena.bolts.push({ x1: r.x, y1: r.y, x2: target.x, y2: target.y, until: t + 0.35 });
      stun(arena, r, target, 2.4 * L);
      break;
    }
    case "titan":
      r.titanUntil = t + 5 * L;
      break;
    // Heart
    case "rally":
      for (const who of [r, partner]) {
        if (!who) continue;
        who.boostUntil = t + 3 * L;
        who.boost = Math.max(who.boost, 0.4);
      }
      if (r.you && partner) arena.helpedPartner += 1;
      break;
    case "tether": {
      if (!partner) return false;
      [r.x, r.y, partner.x, partner.y] = [partner.x, partner.y, r.x, r.y];
      break;
    }
    case "inspire":
      if (!partner) return false;
      partner.readyAt = {};
      if (r.you) arena.helpedPartner += 1;
      break;
    case "doubleTeam":
      if (!partner) return false;
      r.doubleUntil = t + 5 * L;
      break;
    case "shepherd":
      if (!partner) return false;
      for (const c of freeCritters(arena)) {
        if (dist(c, r) < 95 * F) {
          c.lureTo = partner.id;
          c.lurePoint = null;
          c.lureUntil = t + 3 * L;
        }
      }
      if (r.you) arena.helpedPartner += 1;
      arena.rings.push({ x: r.x, y: r.y, r: 95 * F, until: t + 0.6, tone: "lure" });
      break;
    case "together":
      r.togetherUntil = t + 6 * L;
      if (partner) {
        partner.togetherUntil = t + 6 * L;
        if (r.you) arena.helpedPartner += 1;
      }
      break;
    default:
      return false;
  }
  r.readyAt[id] = t + cooldownOf(s, r.skills);
  say(arena, r, s.name, "skill");
  return true;
}

function catchCritter(arena: Arena, r: Runner, c: Critter, random: () => number, netted = false) {
  c.caughtBy = r.id;
  let worth = CRITTERS[c.kind].worth;
  // Strong Arms: sometimes a catch counts twice.
  const arms = power(r.skills, "strongArms");
  if (arms > 0 && random() < Math.min(0.6, 0.05 * arms)) worth *= 2;
  // Snare: sometimes a catch leaves a trap behind.
  if (rank(r.skills, "snare") > 0 && random() < Math.min(0.6, 0.04 * power(r.skills, "snare"))) arena.traps.push({ x: c.x, y: c.y, owner: r.id, armedAt: arena.t + 0.6, until: arena.t + 15 });
  // Net Throw: sometimes another critter close by comes too.
  if (!netted && rank(r.skills, "net") > 0 && random() < Math.min(0.6, 0.04 * power(r.skills, "net"))) {
    const other = freeCritters(arena).find((o) => o.id !== c.id && dist(o, c) < 34);
    if (other) {
      catchCritter(arena, r, other, random, true);
      arena.rings.push({ x: c.x, y: c.y, r: 34, until: arena.t + 0.5, tone: "net" });
    }
  }
  r.captures += worth;
  r.catchCount += 1;
  say(arena, c, `+${worth}`, r.you ? "good" : "skill");
  if (rank(r.skills, "slipstream") > 0) {
    r.boostUntil = arena.t + 1.5;
    r.boost = Math.max(arena.t < r.boostUntil ? r.boost : 0, 0.3);
  }
  const partner = partnerOf(arena, r);
  if (!partner) return;
  // Share: every fourth catch also counts for your partner. Double Team: every catch does, for a while.
  const shared = (rank(r.skills, "share") > 0 && r.catchCount % 4 === 0) || arena.t < r.doubleUntil;
  if (shared) {
    partner.captures += worth;
    say(arena, partner, `+${worth} shared`, "good");
    if (r.you) arena.helpedPartner += 1;
  }
  // Cheer: your partner's catches speed you up.
  const cheer = power(partner.skills, "cheer");
  if (cheer > 0) {
    partner.boostUntil = Math.max(partner.boostUntil, arena.t + 0.12 * cheer);
    partner.boost = Math.max(partner.boost, 0.3);
  }
}

/** Keep something inside the arena (and out of trees and boulders). */
function keepInside(arena: Arena, p: { x: number; y: number }, radius = arena.radius - 8, solid = true) {
  const d = Math.hypot(p.x, p.y);
  if (d > radius) {
    p.x = (p.x / d) * radius;
    p.y = (p.y / d) * radius;
  }
  if (!solid) return;
  for (const o of arena.obstacles) {
    if (!SOLID.includes(o.kind)) continue;
    const gap = o.r + 7;
    const e = dist(p, o);
    if (e < gap) {
      const k = e < 0.01 ? 1 : gap / e;
      p.x = o.x + (e < 0.01 ? gap : (p.x - o.x) * k);
      p.y = o.y + (e < 0.01 ? 0 : (p.y - o.y) * k);
    }
  }
}

// --- the computer's runners ---------------------------------------------------

function think(arena: Arena, r: Runner, random: () => number) {
  // Clever runners think more often, and pick better targets.
  r.thinkAt = arena.t + 0.45 - Math.min(0.3, r.attributes.clever * 0.015) + random() * 0.15;
  // Chasing a decoy: keep at it until it's gone.
  if (arena.t < r.chaseUntil && r.aim) return;
  const sharp = rank(r.skills, "keenEye") > 0;
  const free = freeCritters(arena).filter((c) => sharp || !inGrass(arena, c) || dist(c, r) < 40);
  if (free.length === 0) {
    r.aim = { x: r.x * 0.6, y: r.y * 0.6 };
  } else {
    // Worth more counts for more, near counts for more.
    const nearest = [...free].sort((a, b) => dist(a, r) / CRITTERS[a.kind].worth - dist(b, r) / CRITTERS[b.kind].worth).slice(0, 3);
    const pick = nearest[random() < 0.5 + r.attributes.clever * 0.02 ? 0 : Math.floor(random() * nearest.length)];
    // Aim a little ahead of where it's going.
    r.aim = { x: pick.x + pick.vx * 0.3, y: pick.y + pick.vy * 0.3 };
  }
  // Skills, when they make sense.
  const rivalsNear = (radius: number) => arena.runners.filter((o) => o.id !== r.id && !friends(r, o) && dist(o, r) < radius && arena.t >= o.stunnedUntil).length;
  const crittersNear = (radius: number) => free.filter((c) => dist(c, r) < radius).length;
  const partner = partnerOf(arena, r);
  const far = Boolean(r.aim) && dist(r, r.aim!) > 60;
  const tries: [SkillId, boolean][] = [
    ["timeSlip", rivalsNear(160) >= 4],
    ["grandLure", free.length >= 6 && random() < 0.4],
    ["titan", rivalsNear(60) >= 2 || crittersNear(60) >= 2],
    ["together", Boolean(partner) && random() < 0.3],
    ["quake", rivalsNear(95) >= 2],
    ["boulder", rivalsNear(170) >= 1 && random() < 0.35],
    ["shout", rivalsNear(45 + r.attributes.strong) >= 1 && random() < 0.6],
    ["charge", rivalsNear(45) >= 1 && random() < 0.4],
    ["roar", rivalsNear(70) >= 2 || crittersNear(70) >= 3],
    ["whirlwind", crittersNear(75) >= 3],
    ["cage", crittersNear(90) >= 3 && random() < 0.5],
    ["pitfall", crittersNear(60) >= 2 && random() < 0.4],
    ["web", rivalsNear(45) >= 2],
    ["lure", crittersNear(130) >= 3 && random() < 0.5],
    ["pounce", crittersNear(85) >= 1 && random() < 0.6],
    ["afterimage", crittersNear(40) >= 2],
    ["dash", far],
    ["blink", Boolean(r.aim) && dist(r, r.aim!) > 70],
    ["decoy", rivalsNear(110) >= 2 && random() < 0.3],
    ["doubleTeam", Boolean(partner) && crittersNear(60) >= 2],
    ["shepherd", Boolean(partner) && crittersNear(95) >= 3 && dist(r, partner!) > 60],
    ["tether", Boolean(partner) && random() < 0.04],
    ["rally", Boolean(partner) && random() < 0.3],
    ["inspire", Boolean(partner) && random() < 0.1],
  ];
  for (const [id, sensible] of tries) {
    if (sensible && rank(r.skills, id) > 0 && triggerSkill(arena, r, id, random)) break;
  }
}

// --- critters -----------------------------------------------------------------

function spawn(arena: Arena, random: () => number) {
  const spec = ARENAS[arena.kind];
  let kind: CritterKind = spec.mix[0][0];
  let roll = random() * 100;
  for (const [k, n] of spec.mix) {
    if (roll < n) {
      kind = k;
      break;
    }
    roll -= n;
  }
  for (let tries = 0; tries < 12; tries++) {
    const angle = random() * Math.PI * 2;
    const at = random() * (spec.platform * 0.6);
    const p = { x: Math.cos(angle) * at, y: Math.sin(angle) * at };
    if (arena.obstacles.some((o) => (SOLID.includes(o.kind) || o.kind === "gap" || o.kind === "lava") && dist(o, p) < o.r + 6)) continue;
    arena.critters.push({ id: arena.nextCritterId++, kind, ...p, vx: 0, vy: 0, turnAt: arena.t, lureTo: null, lurePoint: null, lureUntil: 0, frozenUntil: 0, caughtBy: null, look: Math.floor(random() * 3) });
    return;
  }
}

function moveCritter(arena: Arena, c: Critter, dt: number, random: () => number) {
  const kind = CRITTERS[c.kind];
  const spec = ARENAS[arena.kind];
  if (arena.t < c.frozenUntil) return;
  const lurer = c.lureTo !== null && arena.t < c.lureUntil ? arena.runners.find((r) => r.id === c.lureTo) : undefined;
  const bait = !lurer ? arena.pits.find((p) => p.bait && p.left > 0 && dist(p, c) < 95) : undefined;
  const toward = lurer ?? bait;
  if (toward) {
    const d = Math.max(1, dist(c, toward));
    c.vx = ((toward.x - c.x) / d) * 45;
    c.vy = ((toward.y - c.y) / d) * 45;
  } else {
    // Shy of anyone close who isn't hidden; Heavy Step freezes them instead.
    const near = arena.runners.find((r) => dist(r, c) < 38 - 1.5 * power(r.skills, "camouflage") && arena.t >= r.hiddenUntil);
    if (near && rank(near.skills, "heavyStep") > 0 && dist(near, c) < 32) {
      c.vx = 0;
      c.vy = 0;
      return;
    }
    if (near) {
      const d = Math.max(1, dist(c, near));
      const speed = kind.hops ? (arena.t >= c.turnAt ? kind.flee : 0) : kind.flee;
      if (kind.hops && arena.t >= c.turnAt) c.turnAt = arena.t + 0.55;
      if (!kind.hops || speed > 0) {
        c.vx = ((c.x - near.x) / d) * speed;
        c.vy = ((c.y - near.y) / d) * speed;
      }
    } else if (arena.t >= c.turnAt) {
      const a = random() * Math.PI * 2;
      if (kind.hops) {
        // A frog sits, then hops.
        const hop = random() < 0.5;
        c.vx = hop ? Math.cos(a) * 80 : 0;
        c.vy = hop ? Math.sin(a) * 80 : 0;
        c.turnAt = arena.t + (hop ? 0.3 : 0.7 + random() * 0.6);
      } else {
        c.vx = Math.cos(a) * kind.speed;
        c.vy = Math.sin(a) * kind.speed;
        c.turnAt = arena.t + 0.6 + random() * (c.kind === "monkey" ? 0.5 : 1);
      }
    } else if (kind.hops && arena.t >= c.turnAt - 0.4 && Math.hypot(c.vx, c.vy) > 60) {
      // The end of a hop.
      c.vx *= 0.5;
      c.vy *= 0.5;
    }
  }
  if (!kind.flies) {
    for (const o of arena.obstacles) {
      if (o.kind !== "lava" && o.kind !== "gap") continue;
      const d = dist(o, c);
      if (d < o.r + 5) {
        const away = Math.max(1, d);
        c.x = o.x + ((c.x - o.x) / away) * (o.r + 5);
        c.y = o.y + ((c.y - o.y) / away) * (o.r + 5);
        c.vx = -c.vx;
        c.vy = -c.vy;
      }
    }
  }
  const slow = kind.flies ? 1 : terrain(arena, c);
  c.x += c.vx * dt * slow;
  c.y += c.vy * dt * slow;
  if (Math.hypot(c.x, c.y) > spec.platform - 20) {
    keepInside(arena, c, spec.platform - 20, !kind.flies);
    c.vx = -c.vx;
    c.vy = -c.vy;
  } else if (!kind.flies) keepInside(arena, c, arena.radius, true);
}

// --- one tick ---------------------------------------------------------------

/** Lava burns (a stun, and thrown back out), an erupting geyser blasts you away, and a gap drops you back to your platform. */
function hazards(arena: Arena, r: Runner) {
  const t = arena.t;
  for (const o of arena.obstacles) {
    const d = dist(o, r);
    if (o.kind === "gap" && d < o.r * 0.85) {
      r.x = r.homeX;
      r.y = r.homeY;
      r.vx = 0;
      r.vy = 0;
      r.stunnedUntil = t + 1.5;
      r.wasStunned = true;
      say(arena, r, "Fell!", r.you ? "bad" : "skill");
      return;
    }
    if (t - r.hurtAt < 1.2) continue;
    const blast = o.kind === "lava" ? d < o.r : erupting(o, t) && d < o.r + 18;
    if (!blast) continue;
    r.hurtAt = t;
    const out = o.r + (o.kind === "geyser" ? 34 : 10);
    // Thrown out the way it came in (or toward its platform, from the very middle).
    const [ux, uy] = d > 0.5 ? [(r.x - o.x) / d, (r.y - o.y) / d] : [(r.homeX - o.x) / Math.max(1, dist(o, { x: r.homeX, y: r.homeY })), (r.homeY - o.y) / Math.max(1, dist(o, { x: r.homeX, y: r.homeY }))];
    r.x = o.x + ux * out;
    r.y = o.y + uy * out;
    r.vx = 0;
    r.vy = 0;
    keepInside(arena, r);
    say(arena, r, o.kind === "lava" ? "Burned!" : "Blasted!", r.you ? "bad" : "skill");
    stun(arena, r, r, o.kind === "lava" ? 1 : 1.2, { trap: true });
  }
}

/** A computer runner's way, turned aside if it's about to walk into lava, a gap or an erupting geyser. */
function steerClear(arena: Arena, r: Runner, dx: number, dy: number): [number, number] {
  const len = Math.hypot(dx, dy) || 1;
  const ahead = { x: r.x + (dx / len) * 22, y: r.y + (dy / len) * 22 };
  const danger = arena.obstacles.find((o) => (o.kind === "lava" || o.kind === "gap" || (o.kind === "geyser" && erupting(o, arena.t + 0.4))) && dist(o, ahead) < o.r + 8);
  if (!danger) return [dx, dy];
  // Go round it, on whichever side the way already leans.
  const side = (ahead.x - danger.x) * dy - (ahead.y - danger.y) * dx >= 0 ? 1 : -1;
  return [-dy * side, dx * side];
}

/** Move the match on by `dt` seconds, with what the player is pressing. */
export function step(arena: Arena, dt: number, input: ArenaInput = {}): Arena {
  if (arena.over) return arena;
  const spec = ARENAS[arena.kind];
  const random = randomFrom(arena.seed + Math.floor((arena.t + COUNTDOWN) * 1000));
  arena.t += dt;
  if (arena.t >= MATCH_SECONDS) {
    arena.t = MATCH_SECONDS;
    arena.over = true;
    return arena;
  }
  const t = arena.t;
  // Old effects and messages fade.
  arena.events = arena.events.filter((e) => t - e.t < 1.2);
  arena.rings = arena.rings.filter((g) => g.until > t);
  arena.bolts = arena.bolts.filter((b) => b.until > t);
  arena.traps = arena.traps.filter((tr) => tr.until > t);
  arena.pits = arena.pits.filter((p) => p.until > t && p.left > 0);
  arena.ghosts = arena.ghosts.filter((g) => g.until > t);
  arena.decoys = arena.decoys.filter((d) => d.until > t);
  arena.webs = arena.webs.filter((w) => w.until > t);
  if (arena.slip && arena.slip.until <= t) arena.slip = null;
  if (t < 0) return arena; // still counting down

  // New critters come out from the middle.
  if (t >= arena.spawnAt && freeCritters(arena).length < spec.maxCritters) {
    spawn(arena, random);
    arena.spawnAt = t + spec.spawnEvery;
  }

  // Critters wander, shy away from anyone close, follow a lure, or fall in a pit.
  for (const c of arena.critters) {
    if (c.caughtBy !== null) continue;
    moveCritter(arena, c, dt, random);
    const pit = arena.pits.find((p) => p.left > 0 && dist(p, c) < p.r);
    const owner = pit && arena.runners.find((r) => r.id === pit.owner);
    if (pit && owner) {
      pit.left -= 1;
      catchCritter(arena, owner, c, random);
      continue;
    }
    const ghost = arena.ghosts.find((g) => dist(g, c) < 13);
    const ghostOwner = ghost && arena.runners.find((r) => r.id === ghost.owner);
    if (ghostOwner) catchCritter(arena, ghostOwner, c, random);
  }

  // Runners: the player's from the input, the rest from the computer.
  for (const r of arena.runners) {
    if (r.you && input.use) triggerSkill(arena, r, input.use, random);
    if (!r.you && t >= r.thinkAt) think(arena, r, random);
    if (t < r.stunnedUntil) continue;
    // Second Wind: back on your feet with a burst of speed.
    if (r.wasStunned) {
      r.wasStunned = false;
      if (rank(r.skills, "secondWind") > 0) {
        r.boostUntil = t + 2;
        r.boost = Math.max(r.boost, 0.5);
        say(arena, r, "Second Wind", "skill");
      }
    }
    let dx = 0;
    let dy = 0;
    if (t < r.chargeUntil) {
      dx = r.chargeDir.x;
      dy = r.chargeDir.y;
    } else if (r.you) {
      if (input.dir && (input.dir.x || input.dir.y)) {
        dx = input.dir.x;
        dy = input.dir.y;
        r.aim = { x: r.x + dx * 40, y: r.y + dy * 40 };
      } else if (input.to) {
        r.aim = input.to;
        const d = dist(r, input.to);
        if (d > 3) {
          dx = (input.to.x - r.x) / d;
          dy = (input.to.y - r.y) / d;
        }
      }
    } else if (r.aim) {
      const d = dist(r, r.aim);
      if (d > 3) {
        dx = (r.aim.x - r.x) / d;
        dy = (r.aim.y - r.y) / d;
      }
    }
    // The computer steers round lava, gaps and erupting geysers.
    if (!r.you && (dx || dy)) [dx, dy] = steerClear(arena, r, dx, dy);
    const len = Math.hypot(dx, dy);
    let mvx = 0;
    let mvy = 0;
    if (len > 0) {
      const speed = speedOf(r, arena) * Math.min(1, len);
      mvx = (dx / len) * speed;
      mvy = (dy / len) * speed;
      if (Math.abs(dx) > 0.2) r.facing = dx > 0 ? 1 : -1;
    }
    // On ice you slide: speed builds up and dies away slowly, and turning is hard.
    if (arena.obstacles.some((o) => o.kind === "ice" && dist(o, r) < o.r)) {
      const k = Math.min(1, dt * 2.2);
      r.vx += (mvx * 1.25 - r.vx) * k;
      r.vy += (mvy * 1.25 - r.vy) * k;
    } else {
      r.vx = mvx;
      r.vy = mvy;
    }
    // Wind pushes everyone caught in it.
    for (const o of arena.obstacles) {
      if (o.kind !== "wind" || dist(o, r) > o.r) continue;
      r.x += Math.cos(o.angle ?? 0) * 45 * dt;
      r.y += Math.sin(o.angle ?? 0) * 45 * dt;
    }
    r.x += r.vx * dt;
    r.y += r.vy * dt;
    keepInside(arena, r);
    hazards(arena, r);
    // Charging or a Titan: knock aside (and stun) rivals in the way.
    if (t < r.chargeUntil || t < r.titanUntil) {
      for (const o of arena.runners) {
        if (o.id === r.id || friends(r, o) || dist(o, r) > (t < r.titanUntil ? 22 : 16) || (t < r.chargeUntil && r.chargeHit.includes(o.id))) continue;
        if (t < r.chargeUntil) {
          r.chargeHit.push(o.id);
          push(arena, o, r, 30);
        }
        stun(arena, r, o, t < r.chargeUntil ? 0.8 : 1);
      }
    }
    // Catch any critter within reach.
    const reach = catchRadiusOf(r, arena);
    for (const c of arena.critters) if (c.caughtBy === null && dist(c, r) < reach) catchCritter(arena, r, c, random);
    // Step into someone else's trap: stunned.
    for (const tr of arena.traps) {
      if (tr.owner !== r.id && t >= tr.armedAt && dist(tr, r) < 12) {
        const owner = arena.runners.find((o) => o.id === tr.owner)!;
        if (!owner.you && friends(owner, r)) continue;
        stun(arena, owner, r, 2 + power(owner.skills, "trappersLuck") / 3, { trap: true });
        tr.until = t;
      }
    }
  }
  return arena;
}

export interface ArenaResult {
  kind: ArenaKind;
  /** Everyone, most catches first. */
  standings: { name: string; heroId: HeroId; captures: number; you: boolean; partner: boolean }[];
  place: number;
  captures: number;
  partnerCaptures: number;
  stunnedPartner: number;
  helpedPartner: number;
}

export function results(arena: Arena): ArenaResult {
  const standings = [...arena.runners]
    .sort((a, b) => b.captures - a.captures || Number(b.you) - Number(a.you) || a.id - b.id)
    .map((r) => ({ name: r.name, heroId: r.heroId, captures: r.captures, you: r.you, partner: r.partner }));
  const you = arena.runners.find((r) => r.you)!;
  return {
    kind: arena.kind,
    standings,
    place: standings.findIndex((s) => s.you) + 1,
    captures: you.captures,
    partnerCaptures: arena.runners.find((r) => r.partner)?.captures ?? 0,
    stunnedPartner: arena.stunnedPartner,
    helpedPartner: arena.helpedPartner,
  };
}

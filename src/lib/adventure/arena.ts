/**
 * The arena: twenty heroes start on stone platforms in a ring. At "Go!" they
 * all run for the critters wandering about the middle; touching one catches
 * it. Skills help: running faster, catching from further, luring, trapping
 * and stunning rivals. After a minute, whoever caught the most wins.
 *
 * You steer your own hero; the other nineteen are run by the computer,
 * including your partner's hero using their own skills. This file is the
 * whole game without any drawing: the screen (components/adventure/Arena)
 * calls `step` many times a second with what the player is pressing, and
 * draws the result. Randomness comes from a seed, so a match can be replayed.
 */
import { changeAttributes, flatAttributes, type AttributeChange, type Attributes } from "./attributes";
import { HEROES, heroAttributes, type HeroId } from "./heroes";
import { SKILLS, rank, skill, type SkillId, type SkillRanks } from "./skills";

export const ARENA_RADIUS = 170;
export const PLATFORM_RADIUS = 150;
export const RUNNERS = 20;
export const MATCH_SECONDS = 60;
export const COUNTDOWN = 3;
const MAX_CRITTERS = 12;
const SPAWN_EVERY = 0.45;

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
  shieldUntil: number;
  dashUntil: number;
  /** A burst of speed (Slipstream, Rally) until this time, and how much. */
  boostUntil: number;
  boost: number;
  /** When each active skill is ready again. */
  readyAt: Partial<Record<SkillId, number>>;
  skills: SkillRanks;
  attributes: Attributes;
  /** The computer's plan for this runner: where it's heading, and when it next thinks. */
  aim: { x: number; y: number } | null;
  thinkAt: number;
  catchCount: number;
}

export interface Critter {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turnAt: number;
  /** Drawn toward a runner (Lure) until this time. */
  lureTo: number | null;
  lureUntil: number;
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

/** Something to show briefly: "+1", "Stunned!", a skill's name. */
export interface ArenaEvent {
  t: number;
  x: number;
  y: number;
  text: string;
  tone: "good" | "bad" | "skill";
}

export interface Arena {
  /** Seconds since "Go!" (negative during the countdown). */
  t: number;
  runners: Runner[];
  critters: Critter[];
  traps: Trap[];
  events: ArenaEvent[];
  over: boolean;
  /** Effects, ripples and so on to draw: a ring at a place, until a time. */
  rings: { x: number; y: number; r: number; until: number; tone: "stun" | "net" | "lure" }[];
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

const RIVAL_NAMES = [
  "Bramble", "Juniper", "Moss", "Cinder", "Pip", "Thistle", "Clover", "Nettle", "Ember", "Willow",
  "Pebble", "Hazel", "Rook", "Sorrel", "Tansy", "Flint", "Fennel", "Marigold", "Burdock", "Wren",
];

/** A computer rival: a random hero, a few random skills from one branch. */
function rivalHero(random: () => number, index: number, level: number): ArenaHero {
  const h = HEROES[Math.floor(random() * HEROES.length)];
  const jitter: AttributeChange = {};
  for (const id of Object.keys(flatAttributes(0)) as (keyof Attributes)[]) jitter[id] = Math.floor(random() * 3) - 1 + Math.floor(level / 4);
  const branchSkills = SKILLS.filter((s) => s.branch === (["swift", "cunning", "might", "heart"] as const)[Math.floor(random() * 4)]);
  const depth = 1 + Math.floor(random() * Math.min(4, 1 + Math.floor(level / 2)));
  const skills: SkillRanks = {};
  branchSkills.slice(0, depth).forEach((s) => (skills[s.id] = 1));
  return { name: `${RIVAL_NAMES[index % RIVAL_NAMES.length]} the ${h.animal}`, heroId: h.id, attributes: changeAttributes(heroAttributes(h), jitter), skills };
}

function makeRunner(id: number, hero: ArenaHero, angle: number, flags: { you?: boolean; partner?: boolean }): Runner {
  const homeX = Math.cos(angle) * PLATFORM_RADIUS;
  const homeY = Math.sin(angle) * PLATFORM_RADIUS;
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
    shieldUntil: -Infinity,
    dashUntil: -Infinity,
    boostUntil: -Infinity,
    boost: 0,
    readyAt: {},
    skills: hero.skills,
    attributes: hero.attributes,
    aim: null,
    thinkAt: 0,
    catchCount: 0,
  };
}

/**
 * A new match. `partner` is your partner's hero (null if they haven't chosen
 * one); `borrow` is what each hero borrows from the other through their bond.
 */
export function createArena(opts: { you: ArenaHero; partner: ArenaHero | null; seed: number; level: number; borrow?: { you?: AttributeChange; partner?: AttributeChange } }): Arena {
  const random = randomFrom(opts.seed);
  const runners: Runner[] = [];
  // You at the bottom of the ring, your partner beside you, rivals all around.
  const angleFor = (i: number) => Math.PI / 2 + (i * 2 * Math.PI) / RUNNERS;
  const you = { ...opts.you, attributes: changeAttributes(opts.you.attributes, opts.borrow?.you) };
  runners.push(makeRunner(0, you, angleFor(0), { you: true }));
  let next = 1;
  if (opts.partner) {
    const partner = { ...opts.partner, attributes: changeAttributes(opts.partner.attributes, opts.borrow?.partner) };
    runners.push(makeRunner(next, partner, angleFor(next), { partner: true }));
    next++;
  }
  for (; next < RUNNERS; next++) runners.push(makeRunner(next, rivalHero(random, next, opts.level), angleFor(next), {}));
  return {
    t: -COUNTDOWN,
    runners,
    critters: [],
    traps: [],
    events: [],
    over: false,
    rings: [],
    nextCritterId: 1,
    spawnAt: 0,
    seed: Math.floor(random() * 2 ** 31),
    stunnedPartner: 0,
    helpedPartner: 0,
  };
}

// --- what a runner's attributes and skills come to ---------------------------

export function speedOf(r: Runner, arena: Arena): number {
  let speed = 52 + r.attributes.fast * 2.6;
  speed *= 1 + 0.08 * rank(r.skills, "quickFeet");
  const partner = arena.runners.find((o) => o.id !== r.id && ((r.you && o.partner) || (r.partner && o.you)));
  if (partner && rank(r.skills, "kindred") > 0 && dist(r, partner) < 90) speed *= 1 + 0.06 * rank(r.skills, "kindred");
  if (arena.t < r.boostUntil) speed *= 1 + r.boost;
  if (arena.t < r.dashUntil) speed *= 2;
  return speed;
}

export function catchRadiusOf(r: Runner): number {
  return 9 + 3 * rank(r.skills, "keenEye") + r.attributes.inventive * 0.15;
}

export function stunSecondsFor(r: Runner, base: number): number {
  return base * (1 - 0.2 * rank(r.skills, "ironWill")) * (1 - Math.min(0.3, r.attributes.resilient * 0.015));
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Are these two on the same side (you and your partner)? */
function friends(a: Runner, b: Runner): boolean {
  return (a.you && b.partner) || (a.partner && b.you);
}

function say(arena: Arena, at: { x: number; y: number }, text: string, tone: ArenaEvent["tone"]) {
  arena.events.push({ t: arena.t, x: at.x, y: at.y - 14, text, tone });
}

function stun(arena: Arena, by: Runner, target: Runner, base: number) {
  if (arena.t < target.shieldUntil || arena.t < target.stunnedUntil) return;
  target.stunnedUntil = arena.t + stunSecondsFor(target, base);
  say(arena, target, "Stunned!", target.you ? "bad" : "skill");
  if (by.you && target.partner) arena.stunnedPartner += 1;
}

// --- skills -----------------------------------------------------------------

/** Use an active skill now, if the runner has it and it's ready. True if it was used. */
export function triggerSkill(arena: Arena, r: Runner, id: SkillId): boolean {
  const s = skill(id);
  if (s.kind !== "active" || rank(r.skills, id) < 1) return false;
  if (arena.t < 0 || arena.t < r.stunnedUntil || arena.t < (r.readyAt[id] ?? -Infinity)) return false;
  r.readyAt[id] = arena.t + (s.cooldown ?? 10);
  const partner = arena.runners.find((o) => friends(r, o));
  switch (id) {
    case "dash":
      r.dashUntil = arena.t + 1.5;
      break;
    case "blink": {
      const aim = r.aim ?? { x: r.x + r.facing * 10, y: r.y };
      const d = Math.max(1, dist(r, aim));
      const jump = Math.min(60, d);
      r.x += ((aim.x - r.x) / d) * jump;
      r.y += ((aim.y - r.y) / d) * jump;
      keepInside(r);
      break;
    }
    case "lure":
      for (const c of arena.critters) {
        if (c.caughtBy === null && dist(c, r) < 130) {
          c.lureTo = r.id;
          c.lureUntil = arena.t + 3;
        }
      }
      arena.rings.push({ x: r.x, y: r.y, r: 130, until: arena.t + 0.6, tone: "lure" });
      break;
    case "snare":
      arena.traps.push({ x: r.x, y: r.y, owner: r.id, armedAt: arena.t + 0.6, until: arena.t + 15 });
      break;
    case "net": {
      const radius = 50;
      for (const c of arena.critters) if (c.caughtBy === null && dist(c, r) < radius) catchCritter(arena, r, c);
      arena.rings.push({ x: r.x, y: r.y, r: radius, until: arena.t + 0.5, tone: "net" });
      break;
    }
    case "shout":
    case "quake": {
      const radius = id === "shout" ? 45 + r.attributes.strong : 95;
      for (const o of arena.runners) {
        if (o.id === r.id || dist(o, r) > radius) continue;
        // The computer never stuns its own partner; you can (it costs you).
        if (!r.you && friends(r, o)) continue;
        stun(arena, r, o, id === "shout" ? 1.3 : 1.9);
      }
      arena.rings.push({ x: r.x, y: r.y, r: radius, until: arena.t + 0.5, tone: "stun" });
      break;
    }
    case "shield":
      r.shieldUntil = arena.t + 4;
      break;
    case "rally":
      for (const who of [r, partner]) {
        if (!who) continue;
        who.boostUntil = arena.t + 3;
        who.boost = Math.max(who.boost, 0.4);
      }
      if (r.you && partner) arena.helpedPartner += 1;
      break;
    case "inspire":
      if (partner) {
        partner.readyAt = {};
        if (r.you) arena.helpedPartner += 1;
      }
      break;
    default:
      return false;
  }
  say(arena, r, s.name, "skill");
  return true;
}

function catchCritter(arena: Arena, r: Runner, c: Critter) {
  c.caughtBy = r.id;
  r.captures += 1;
  r.catchCount += 1;
  say(arena, c, "+1", r.you ? "good" : "skill");
  if (rank(r.skills, "slipstream") > 0) {
    r.boostUntil = arena.t + 1.5;
    r.boost = Math.max(arena.t < r.boostUntil ? r.boost : 0, 0.3);
  }
  // Share: every fourth catch also counts for your partner.
  if (rank(r.skills, "share") > 0 && r.catchCount % 4 === 0) {
    const partner = arena.runners.find((o) => friends(r, o));
    if (partner) {
      partner.captures += 1;
      say(arena, partner, "+1 shared", "good");
      if (r.you) arena.helpedPartner += 1;
    }
  }
}

function keepInside(p: { x: number; y: number }, radius = ARENA_RADIUS - 8) {
  const d = Math.hypot(p.x, p.y);
  if (d > radius) {
    p.x = (p.x / d) * radius;
    p.y = (p.y / d) * radius;
  }
}

// --- the computer's runners ---------------------------------------------------

function think(arena: Arena, r: Runner, random: () => number) {
  // Clever runners think more often, and pick better targets.
  r.thinkAt = arena.t + 0.45 - Math.min(0.3, r.attributes.clever * 0.015) + random() * 0.15;
  const free = arena.critters.filter((c) => c.caughtBy === null);
  if (free.length === 0) {
    r.aim = { x: r.x * 0.6, y: r.y * 0.6 };
  } else {
    const nearest = [...free].sort((a, b) => dist(a, r) - dist(b, r)).slice(0, 3);
    const pick = nearest[random() < 0.5 + r.attributes.clever * 0.02 ? 0 : Math.floor(random() * nearest.length)];
    // Aim a little ahead of where it's going.
    r.aim = { x: pick.x + pick.vx * 0.3, y: pick.y + pick.vy * 0.3 };
  }
  // Skills, when they make sense.
  const rivalsNear = (radius: number) => arena.runners.filter((o) => o.id !== r.id && !friends(r, o) && dist(o, r) < radius && arena.t >= o.stunnedUntil).length;
  const crittersNear = (radius: number) => free.filter((c) => dist(c, r) < radius).length;
  const target = r.aim;
  const tries: [SkillId, boolean][] = [
    ["quake", rivalsNear(95) >= 2],
    ["shout", rivalsNear(45 + r.attributes.strong) >= 1 && random() < 0.6],
    ["net", crittersNear(50) >= 2],
    ["lure", crittersNear(130) >= 3 && random() < 0.5],
    ["dash", Boolean(target) && dist(r, target!) > 60],
    ["blink", Boolean(target) && dist(r, target!) > 70],
    ["snare", rivalsNear(60) >= 1 && random() < 0.3],
    ["shield", arena.t - r.stunnedUntil < 2 && random() < 0.5],
    ["rally", r.partner && random() < 0.3],
    ["inspire", r.partner && random() < 0.1],
  ];
  for (const [id, sensible] of tries) {
    if (sensible && triggerSkill(arena, r, id)) break;
  }
}

// --- one tick ---------------------------------------------------------------

/** Move the match on by `dt` seconds, with what the player is pressing. */
export function step(arena: Arena, dt: number, input: ArenaInput = {}): Arena {
  if (arena.over) return arena;
  const random = randomFrom(arena.seed + Math.floor((arena.t + COUNTDOWN) * 1000));
  arena.t += dt;
  if (arena.t >= MATCH_SECONDS) {
    arena.t = MATCH_SECONDS;
    arena.over = true;
    return arena;
  }
  // Old effects and messages fade.
  arena.events = arena.events.filter((e) => arena.t - e.t < 1.2);
  arena.rings = arena.rings.filter((g) => g.until > arena.t);
  arena.traps = arena.traps.filter((tr) => tr.until > arena.t);
  if (arena.t < 0) return arena; // still counting down

  // New critters come out from the middle.
  if (arena.t >= arena.spawnAt && arena.critters.filter((c) => c.caughtBy === null).length < MAX_CRITTERS) {
    const angle = random() * Math.PI * 2;
    const at = random() * 90;
    arena.critters.push({
      id: arena.nextCritterId++,
      x: Math.cos(angle) * at,
      y: Math.sin(angle) * at,
      vx: 0,
      vy: 0,
      turnAt: arena.t,
      lureTo: null,
      lureUntil: 0,
      caughtBy: null,
      look: Math.floor(random() * 3),
    });
    arena.spawnAt = arena.t + SPAWN_EVERY;
  }

  // Critters wander, shy away from anyone close, or follow a lure.
  for (const c of arena.critters) {
    if (c.caughtBy !== null) continue;
    const lurer = c.lureTo !== null && arena.t < c.lureUntil ? arena.runners.find((r) => r.id === c.lureTo) : undefined;
    if (lurer) {
      const d = Math.max(1, dist(c, lurer));
      c.vx = ((lurer.x - c.x) / d) * 45;
      c.vy = ((lurer.y - c.y) / d) * 45;
    } else {
      const near = arena.runners.find((r) => dist(r, c) < 38);
      if (near) {
        const d = Math.max(1, dist(c, near));
        c.vx = ((c.x - near.x) / d) * 48;
        c.vy = ((c.y - near.y) / d) * 48;
      } else if (arena.t >= c.turnAt) {
        const a = random() * Math.PI * 2;
        c.vx = Math.cos(a) * 30;
        c.vy = Math.sin(a) * 30;
        c.turnAt = arena.t + 0.6 + random();
      }
    }
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (Math.hypot(c.x, c.y) > PLATFORM_RADIUS - 20) {
      keepInside(c, PLATFORM_RADIUS - 20);
      c.vx = -c.vx;
      c.vy = -c.vy;
    }
  }

  // Runners: the player's from the input, the rest from the computer.
  for (const r of arena.runners) {
    if (r.you && input.use) triggerSkill(arena, r, input.use);
    if (!r.you && arena.t >= r.thinkAt) think(arena, r, random);
    if (arena.t < r.stunnedUntil) continue;
    let dx = 0;
    let dy = 0;
    if (r.you) {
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
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      const speed = speedOf(r, arena) * Math.min(1, len);
      r.x += (dx / len) * speed * dt;
      r.y += (dy / len) * speed * dt;
      if (Math.abs(dx) > 0.2) r.facing = dx > 0 ? 1 : -1;
      keepInside(r);
    }
    // Catch any critter within reach.
    for (const c of arena.critters) if (c.caughtBy === null && dist(c, r) < catchRadiusOf(r)) catchCritter(arena, r, c);
    // Step into someone else's trap: stunned.
    for (const tr of arena.traps) {
      if (tr.owner !== r.id && arena.t >= tr.armedAt && dist(tr, r) < 12) {
        const owner = arena.runners.find((o) => o.id === tr.owner)!;
        if (!owner.you && friends(owner, r)) continue;
        stun(arena, owner, r, 2);
        tr.until = arena.t;
      }
    }
  }
  return arena;
}

export interface ArenaResult {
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
    standings,
    place: standings.findIndex((s) => s.you) + 1,
    captures: you.captures,
    partnerCaptures: arena.runners.find((r) => r.partner)?.captures ?? 0,
    stunnedPartner: arena.stunnedPartner,
    helpedPartner: arena.helpedPartner,
  };
}

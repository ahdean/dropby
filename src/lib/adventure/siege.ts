/**
 * Siege Smash: a physics training game. Pull back the sling and let fly at
 * towers built of blocks, knocking out the critters hiding in them. Every
 * level has a new theme (a sand castle full of crabs, a snow fort of
 * snowmen, a candy tower, a robot works, a haunted tower…), with its own
 * materials: sand crumbles, ice slides, metal is heavy and hard to break.
 *
 * This file builds the levels and keeps score; the physics (matter-js) and
 * drawing are in components/adventure/SiegeGame.
 */

export const WORLD_W = 900;
export const WORLD_H = 450;
/** The top of the ground. */
export const GROUND_Y = 420;
/** Where the sling holds the rock. */
export const SLING = { x: 120, y: 318 };
export const MAX_PULL = 120;
/** Launch speed (units a physics step) for each unit of pull: a full pull reaches the far side. */
export const LAUNCH = 0.13;
/** How much gravity adds to the speed each physics step (matter-js: 0.001 × a 16.7 ms step²). */
export const GRAVITY_STEP = 0.001 * (1000 / 60) ** 2;
export const ROCK_R = 11;

export interface Theme {
  id: string;
  name: string;
  sky: [string, string];
  ground: string;
  /** The blocks' colour and edge, and how they behave. */
  block: string;
  edge: string;
  friction: number;
  density: number;
  /** Blocks break when hit faster than this (Infinity: never). */
  breaks: number;
  target: string;
  targets: string;
  scenery: string[];
}

export const THEMES: Theme[] = [
  { id: "sand", name: "Sand Castle", sky: ["#8fd0f6", "#e6f6ff"], ground: "#e8d49a", block: "#e0c07a", edge: "#a8864a", friction: 0.8, density: 0.0015, breaks: 6, target: "🦀", targets: "crabs", scenery: ["☀️", "🌊", "🐚"] },
  { id: "snow", name: "Snow Fort", sky: ["#bcd4ea", "#f4f8fc"], ground: "#f4f8fc", block: "#cfe8f6", edge: "#7aa6c8", friction: 0.03, density: 0.0016, breaks: 8, target: "☃️", targets: "snowmen", scenery: ["❄️", "🌲", "❄️"] },
  { id: "candy", name: "Candy Tower", sky: ["#f6c8e0", "#fff0f8"], ground: "#a8e0a0", block: "#f28ab8", edge: "#b04a7a", friction: 0.6, density: 0.0012, breaks: 7, target: "🍬", targets: "sweets", scenery: ["🍭", "🧁", "🍩"] },
  { id: "robot", name: "Robot Works", sky: ["#7a8a9a", "#c8d0d8"], ground: "#5a5a62", block: "#a3a8b4", edge: "#55555e", friction: 0.5, density: 0.004, breaks: Infinity, target: "🤖", targets: "robots", scenery: ["⚙️", "🏭", "🔩"] },
  { id: "haunted", name: "Haunted Tower", sky: ["#2a2440", "#5a4a7a"], ground: "#3a3448", block: "#8a8a94", edge: "#4a4a54", friction: 0.7, density: 0.0025, breaks: 11, target: "👻", targets: "ghosts", scenery: ["🌕", "🦇", "🕸️"] },
  { id: "tree", name: "Treehouse", sky: ["#a8dcf0", "#e8f6e0"], ground: "#6a9a4a", block: "#a8743f", edge: "#6a4428", friction: 0.7, density: 0.0018, breaks: 9, target: "🦝", targets: "raccoons", scenery: ["🌳", "🍃", "🐿️"] },
  { id: "pirate", name: "Pirate Fort", sky: ["#f2b87a", "#fbe0b8"], ground: "#d8c49a", block: "#8a5a3a", edge: "#4a2a1a", friction: 0.6, density: 0.002, breaks: 10, target: "🦜", targets: "parrots", scenery: ["🏴‍☠️", "⚓", "🌴"] },
  { id: "cheese", name: "Cheese Castle", sky: ["#b8e0f0", "#fff8d8"], ground: "#c8a86a", block: "#f2c94c", edge: "#b08a1a", friction: 0.6, density: 0.0014, breaks: 7, target: "🐭", targets: "mice", scenery: ["🧀", "🌻", "🧀"] },
];

export interface BlockSpec {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TargetSpec {
  x: number;
  y: number;
  r: number;
}

export interface SiegeLevel {
  level: number;
  theme: Theme;
  blocks: BlockSpec[];
  targets: TargetSpec[];
  rocks: number;
}

type Random = () => number;
const POST_W = 14;
const POST_H = 56;
const BEAM_H = 14;
const TARGET_R = 13;

/**
 * A level: one to three towers of floors (two posts and a beam each), with
 * critters inside and on top. Higher levels: more towers, more floors.
 */
export function buildLevel(level: number, random: Random): SiegeLevel {
  const theme = THEMES[(level - 1) % THEMES.length];
  const towers = Math.min(3, 1 + Math.floor((level - 1) / 2));
  const blocks: BlockSpec[] = [];
  const targets: TargetSpec[] = [];
  const left = 440;
  const span = WORLD_W - 40 - left;
  const slot = span / towers;
  for (let t = 0; t < towers; t++) {
    const width = 86 + Math.floor(random() * 44);
    const floors = Math.min(5, 2 + Math.floor(random() * Math.min(4, 1 + Math.floor(level / 2))));
    const cx = left + slot * t + slot / 2 + (random() - 0.5) * Math.max(0, slot - width - 10) * 0.5;
    let base = GROUND_Y;
    for (let f = 0; f < floors; f++) {
      const w = width - f * 6;
      // Two posts, and a beam across them.
      blocks.push({ x: cx - w / 2 + POST_W / 2, y: base - POST_H / 2, w: POST_W, h: POST_H });
      blocks.push({ x: cx + w / 2 - POST_W / 2, y: base - POST_H / 2, w: POST_W, h: POST_H });
      // A critter inside, now and then.
      if (random() < 0.55) targets.push({ x: cx + (random() - 0.5) * (w - POST_W * 2 - TARGET_R * 2) * 0.5, y: base - TARGET_R, r: TARGET_R });
      blocks.push({ x: cx, y: base - POST_H - BEAM_H / 2, w: w + 8, h: BEAM_H });
      base -= POST_H + BEAM_H;
    }
    // One on the roof of every tower.
    targets.push({ x: cx, y: base - TARGET_R, r: TARGET_R });
  }
  return { level, theme, blocks, targets, rocks: 3 + towers + Math.floor(targets.length / 3) };
}

/** Points: 3 for each critter knocked out; clearing a level adds 2 for each rock left, and the level. */
export const TARGET_POINTS = 3;
export const clearBonus = (level: number, rocksLeft: number) => level + rocksLeft * 2;

/** Where a rock launched with this pull will be after some physics steps (ignoring the air and bumps): for the aiming dots. */
export function flightAt(pull: { x: number; y: number }, steps: number): { x: number; y: number } {
  return { x: SLING.x + pull.x * LAUNCH * steps, y: SLING.y + pull.y * LAUNCH * steps + 0.5 * GRAVITY_STEP * steps * steps };
}

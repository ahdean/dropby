/**
 * Training games, played alone to raise particular attributes:
 * - Snake (Fast, Hard-working): steer, eat, grow, don't bite yourself.
 * - Dual N-Back (Clever, Inventive): spot when a square or a spoken letter is
 *   the same as n turns ago; n goes up as you get better.
 * Each is game logic only; the screens are in components/adventure.
 *
 * Adding a game: write its logic here, a screen for it, and give it a
 * "training" result in state.ts (which attributes it trains).
 */
import { randomFrom } from "./arena";

// --- Snake ------------------------------------------------------------------

export const SNAKE_SIZE = 14;
export type Dir = "up" | "down" | "left" | "right";
type Cell = { x: number; y: number };

export interface Snake {
  body: Cell[];
  dir: Dir;
  /** Turns pressed but not yet made (one per step, so quick double-presses work). */
  queue: Dir[];
  food: Cell;
  score: number;
  over: boolean;
  seed: number;
  steps: number;
}

const MOVE: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

function placeFood(body: Cell[], seed: number, steps: number): Cell {
  const random = randomFrom(seed + steps * 7919);
  const free: Cell[] = [];
  for (let y = 0; y < SNAKE_SIZE; y++) for (let x = 0; x < SNAKE_SIZE; x++) if (!body.some((b) => b.x === x && b.y === y)) free.push({ x, y });
  return free[Math.floor(random() * free.length)] ?? { x: 0, y: 0 };
}

export function createSnake(seed: number): Snake {
  const mid = Math.floor(SNAKE_SIZE / 2);
  const body = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ];
  return { body, dir: "right", queue: [], food: placeFood(body, seed, 0), score: 0, over: false, seed, steps: 0 };
}

/** A turn pressed: queued, unless it would double back on itself. */
export function turn(snake: Snake, dir: Dir): Snake {
  const last = snake.queue[snake.queue.length - 1] ?? snake.dir;
  if (dir === last || dir === OPPOSITE[last] || snake.queue.length >= 3) return snake;
  return { ...snake, queue: [...snake.queue, dir] };
}

/** One step forward: eat, grow, or crash. */
export function advance(snake: Snake): Snake {
  if (snake.over) return snake;
  const [dir, ...queue] = snake.queue.length ? snake.queue : [snake.dir];
  const head = snake.body[0];
  const next = { x: head.x + MOVE[dir].x, y: head.y + MOVE[dir].y };
  const eats = next.x === snake.food.x && next.y === snake.food.y;
  const body = [next, ...(eats ? snake.body : snake.body.slice(0, -1))];
  const outside = next.x < 0 || next.y < 0 || next.x >= SNAKE_SIZE || next.y >= SNAKE_SIZE;
  const bites = body.slice(1).some((b) => b.x === next.x && b.y === next.y);
  if (outside || bites) return { ...snake, queue: [], over: true };
  const steps = snake.steps + 1;
  return {
    ...snake,
    body,
    dir,
    queue: snake.queue.length ? queue : [],
    food: eats ? placeFood(body, snake.seed, steps) : snake.food,
    score: snake.score + (eats ? 1 : 0),
    steps,
  };
}

/** Milliseconds between steps: quicker as the snake grows. */
export function snakeDelay(score: number): number {
  return Math.max(70, 160 - score * 5);
}

// --- Dual N-Back --------------------------------------------------------------

/**
 * Dual N-Back: every three seconds a square lights up somewhere on a 3 × 3
 * grid (never the middle) while a letter is said out loud. Press "Position"
 * when the square is where it was n turns ago, and "Sound" when the letter is
 * the one said n turns ago: sometimes both, often neither. A round is 20 + n
 * turns, with six matches of each kind. Everyone starts at 2-back (1-back is
 * open too); the levels above open one at a time: score the pass mark (80%)
 * at your highest level to open the next. Under 50%, the next round suggested is one closer.
 */
export const NBACK_LETTERS = ["C", "H", "K", "L", "Q", "R", "S", "T"] as const;
/** The squares a light can be in: the grid's eight around the middle. */
export const NBACK_POSITIONS = 8;
export const NBACK_MATCHES = 6;
export const NBACK_TURN_MS = 3000;
export const NBACK_MIN = 1;
export const NBACK_MAX = 9;
/** The percent that passes a level (and, at your highest level, opens the next). */
export const NBACK_PASS = 80;
/** Where everyone starts: 2-back (and 1-back) open from the beginning. */
export const NBACK_START = 2;

/**
 * How each letter is said: spelled out, so voices say "see" rather than
 * "capital C" (some read a lone capital letter that way).
 */
const SPOKEN: Record<string, string> = { C: "see", H: "aitch", K: "kay", L: "el", Q: "queue", R: "are", S: "ess", T: "tee" };

export function spokenLetter(letter: string): string {
  return SPOKEN[letter] ?? letter.toLowerCase();
}

export type NBackKind = "position" | "letter";

export interface NBackTurn {
  position: number;
  letter: string;
  /** Is it the same as n turns ago? */
  match: Record<NBackKind, boolean>;
}

export interface NBack {
  n: number;
  turns: NBackTurn[];
  /** The turn showing now (-1 before the first). */
  index: number;
  /** What was pressed on each turn. */
  pressed: Record<NBackKind, boolean>[];
  over: boolean;
}

export function createNBack(seed: number, n: number): NBack {
  const random = randomFrom(seed);
  const count = 20 + n;
  // Which turns match, of those that have a turn n before them.
  const matching = () => {
    const pool = Array.from({ length: count - n }, (_, i) => i + n);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return new Set(pool.slice(0, NBACK_MATCHES));
  };
  const positions = matching();
  const letters = matching();
  const turns: NBackTurn[] = [];
  for (let i = 0; i < count; i++) {
    const back = turns[i - n];
    let position = back && positions.has(i) ? back.position : Math.floor(random() * NBACK_POSITIONS);
    while (back && !positions.has(i) && position === back.position) position = Math.floor(random() * NBACK_POSITIONS);
    let letter: string = back && letters.has(i) ? back.letter : NBACK_LETTERS[Math.floor(random() * NBACK_LETTERS.length)];
    while (back && !letters.has(i) && letter === back.letter) letter = NBACK_LETTERS[Math.floor(random() * NBACK_LETTERS.length)];
    turns.push({ position, letter, match: { position: positions.has(i), letter: letters.has(i) } });
  }
  return { n, turns, index: -1, pressed: turns.map(() => ({ position: false, letter: false })), over: false };
}

/** On to the next turn (the round is over after the last). */
export function nextTurn(game: NBack): NBack {
  if (game.over) return game;
  const index = game.index + 1;
  return { ...game, index: Math.min(index, game.turns.length - 1), over: index >= game.turns.length };
}

/** Press a button for the turn showing now (once per turn). */
export function press(game: NBack, kind: NBackKind): NBack {
  if (game.over || game.index < 0 || game.pressed[game.index][kind]) return game;
  return { ...game, pressed: game.pressed.map((p, i) => (i === game.index ? { ...p, [kind]: true } : p)) };
}

export interface NBackResult {
  hits: Record<NBackKind, number>;
  misses: number;
  wrong: number;
  /** Matches caught, out of matches caught, missed and wrong presses. */
  percent: number;
  /** For training: matches caught, less wrong presses, times n. */
  score: number;
  /** The pass mark reached. */
  passed: boolean;
  /** The level for the next round (one up after a pass, if it's open). */
  next: number;
}

export function nbackResult(game: NBack): NBackResult {
  const hits = { position: 0, letter: 0 };
  let misses = 0;
  let wrong = 0;
  game.turns.forEach((t, i) => {
    for (const kind of ["position", "letter"] as const) {
      const pressed = game.pressed[i][kind];
      if (t.match[kind] && pressed) hits[kind] += 1;
      else if (t.match[kind]) misses += 1;
      else if (pressed) wrong += 1;
    }
  });
  const caught = hits.position + hits.letter;
  const percent = caught + misses + wrong === 0 ? 0 : Math.round((100 * caught) / (caught + misses + wrong));
  const passed = percent >= NBACK_PASS;
  const next = passed ? Math.min(NBACK_MAX, game.n + 1) : percent < 50 ? Math.max(NBACK_MIN, game.n - 1) : game.n;
  return { hits, misses, wrong, percent, score: Math.max(0, caught - wrong) * game.n, passed, next };
}

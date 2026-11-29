/**
 * Training games, played alone to raise particular attributes:
 * - Snake (Fast, Hard-working): steer, eat, grow, don't bite yourself.
 * - Memory (Clever, Inventive): turn over cards two at a time to find pairs.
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

// --- Memory -----------------------------------------------------------------

export interface MemoryCard {
  face: string;
  open: boolean;
  matched: boolean;
}

export interface Memory {
  cards: MemoryCard[];
  /** Pairs turned over so far. */
  tries: number;
  over: boolean;
}

/** The faces: one of each pair. */
const FACES = ["🧠", "💨", "💪", "👑", "💗", "🔥", "⚙️", "🛡️"];

export function createMemory(seed: number, pairs = 6): Memory {
  const random = randomFrom(seed);
  const faces = FACES.slice(0, pairs).flatMap((f) => [f, f]);
  for (let i = faces.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  return { cards: faces.map((face) => ({ face, open: false, matched: false })), tries: 0, over: false };
}

/** Turn a card over. Two unmatched open cards are turned back when the next card is turned. */
export function flip(game: Memory, index: number): Memory {
  const card = game.cards[index];
  if (!card || card.open || card.matched || game.over) return game;
  let cards = game.cards.map((c) => (c.open && !c.matched && game.cards.filter((o) => o.open && !o.matched).length >= 2 ? { ...c, open: false } : c));
  cards = cards.map((c, i) => (i === index ? { ...c, open: true } : c));
  const open = cards.map((c, i) => ({ c, i })).filter(({ c }) => c.open && !c.matched);
  let tries = game.tries;
  if (open.length === 2) {
    tries += 1;
    if (open[0].c.face === open[1].c.face) cards = cards.map((c, i) => (i === open[0].i || i === open[1].i ? { ...c, matched: true } : c));
  }
  return { cards, tries, over: cards.every((c) => c.matched) };
}

/** The score: 24 for a perfect game (every pair found first time), 2 fewer for each extra try, at least 2. */
export function memoryScore(game: Memory): number {
  const pairs = game.cards.length / 2;
  return Math.max(2, 24 - (game.tries - pairs) * 2);
}

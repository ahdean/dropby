/**
 * Number Crunch: a maths training game. A grid of numbers (or sums, or
 * fractions) and a rule at the top: "Multiples of 3", "Prime numbers",
 * "Equal to 12"… Walk your hero round the grid and gobble every number that
 * fits the rule. A wrong gobble costs a life (and tells you why); so does
 * meeting a Grumble, the grid's grumpy wanderers (some chase you). Clear
 * every fitting number to go up a level: harder rules, faster Grumbles.
 *
 * This file is the game without drawing; components/adventure/CrunchGame
 * draws it.
 */

export const CRUNCH_COLS = 6;
export const CRUNCH_ROWS = 5;
export const CRUNCH_LIVES = 3;

export interface CrunchCell {
  label: string;
  good: boolean;
  /** Why it does or doesn't fit ("21 = 3 × 7"). */
  why: string;
  eaten: boolean;
}

export interface Grumble {
  id: number;
  x: number;
  y: number;
  chases: boolean;
  /** When it next steps. */
  moveAt: number;
}

export interface Crunch {
  level: number;
  rule: string;
  cells: CrunchCell[];
  x: number;
  y: number;
  lives: number;
  score: number;
  grumbles: Grumble[];
  /** Seconds played on this level. */
  t: number;
  nextGrumbleAt: number;
  nextId: number;
  over: boolean;
  /** Something to say for a moment: "Yum!", "15 isn't prime: 3 × 5". */
  message: { text: string; good: boolean; until: number } | null;
  /** Can't be caught again until this time (just lost a life). */
  safeUntil: number;
}

type Random = () => number;
const pick = <T,>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)];
const int = (lo: number, hi: number, random: Random) => lo + Math.floor(random() * (hi - lo + 1));

const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
const factorsText = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return `${n} = ${i} × ${n / i}`;
  return `${n} is only 1 × ${n}`;
};

interface RuleMaker {
  /** The first level it can come up on. */
  from: number;
  make: (random: Random) => { rule: string; cell: (good: boolean) => Omit<CrunchCell, "eaten"> };
}

/** A number in a range that does (or doesn't) pass a test. */
function numberRule(rule: string, lo: number, hi: number, test: (n: number) => boolean, why: (n: number, ok: boolean) => string) {
  return (random: Random) => ({
    rule,
    cell: (good: boolean) => {
      for (let tries = 0; tries < 200; tries++) {
        const n = int(lo, hi, random);
        if (test(n) === good) return { label: String(n), good, why: why(n, good) };
      }
      throw new Error(`No number for ${rule}`);
    },
  });
}

const RULES: RuleMaker[] = [
  { from: 1, make: numberRule("Even numbers", 1, 40, (n) => n % 2 === 0, (n, ok) => (ok ? `${n} = 2 × ${n / 2}` : `${n} is odd`)) },
  { from: 1, make: numberRule("Odd numbers", 1, 40, (n) => n % 2 === 1, (n, ok) => (ok ? `${n} is odd` : `${n} = 2 × ${n / 2}, so it's even`)) },
  { from: 1, make: numberRule("Multiples of 5", 1, 60, (n) => n % 5 === 0, (n, ok) => (ok ? `${n} = 5 × ${n / 5}` : `${n} isn't in the 5 times table`)) },
  { from: 1, make: numberRule("Bigger than 25", 1, 50, (n) => n > 25, (n, ok) => (ok ? `${n} > 25` : `${n} isn't bigger than 25`)) },
  { from: 2, make: numberRule("Multiples of 3", 1, 45, (n) => n % 3 === 0, (n, ok) => (ok ? `${n} = 3 × ${n / 3}` : `${n} isn't in the 3 times table`)) },
  { from: 2, make: numberRule("Multiples of 4", 1, 48, (n) => n % 4 === 0, (n, ok) => (ok ? `${n} = 4 × ${n / 4}` : `${n} isn't in the 4 times table`)) },
  { from: 3, make: numberRule("Multiples of 6", 1, 72, (n) => n % 6 === 0, (n, ok) => (ok ? `${n} = 6 × ${n / 6}` : `${n} isn't in the 6 times table`)) },
  { from: 3, make: numberRule("Multiples of 7", 1, 84, (n) => n % 7 === 0, (n, ok) => (ok ? `${n} = 7 × ${n / 7}` : `${n} isn't in the 7 times table`)) },
  { from: 3, make: numberRule("Factors of 24", 1, 30, (n) => 24 % n === 0, (n, ok) => (ok ? `24 = ${n} × ${24 / n}` : `24 ÷ ${n} doesn't come out even`)) },
  { from: 4, make: numberRule("Factors of 36", 1, 40, (n) => 36 % n === 0, (n, ok) => (ok ? `36 = ${n} × ${36 / n}` : `36 ÷ ${n} doesn't come out even`)) },
  { from: 4, make: numberRule("Multiples of 9", 1, 108, (n) => n % 9 === 0, (n, ok) => (ok ? `${n} = 9 × ${n / 9}` : `${n} isn't in the 9 times table`)) },
  { from: 4, make: numberRule("Prime numbers", 2, 50, isPrime, (n, ok) => (ok ? `${n} is only 1 × ${n}` : factorsText(n))) },
  { from: 5, make: numberRule("Square numbers", 1, 100, (n) => Number.isInteger(Math.sqrt(n)), (n, ok) => (ok ? `${n} = ${Math.sqrt(n)} × ${Math.sqrt(n)}` : `${n} isn't a whole number times itself`)) },
  {
    from: 2,
    make: (random) => {
      const target = int(8, 15, random);
      return {
        rule: `Sums equal to ${target}`,
        cell: (good) => {
          const total = good ? target : pick([target - 2, target - 1, target + 1, target + 2, target + 3], random);
          const a = int(1, total - 1, random);
          return { label: `${a}+${total - a}`, good, why: `${a} + ${total - a} = ${total}` };
        },
      };
    },
  },
  {
    from: 3,
    make: (random) => {
      const target = pick([12, 18, 20, 24, 30, 36], random);
      const pairs = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0 && i > 1 && i < n).map((i) => [i, n / i]);
      return {
        rule: `Products equal to ${target}`,
        cell: (good) => {
          const total = good ? target : pick([target - 2, target + 2, target + 4, target - 4, target + 6].filter((n) => pairs(n).length > 0), random);
          const [a, b] = pick(pairs(total), random);
          return { label: `${a}×${b}`, good, why: `${a} × ${b} = ${total}` };
        },
      };
    },
  },
  {
    from: 4,
    make: (random) => {
      const target = int(3, 9, random);
      return {
        rule: `Differences equal to ${target}`,
        cell: (good) => {
          const d = good ? target : pick([target - 1, target + 1, target + 2, target - 2].filter((x) => x > 0), random);
          const a = int(d + 1, d + 15, random);
          return { label: `${a}−${a - d}`, good, why: `${a} − ${a - d} = ${d}` };
        },
      };
    },
  },
  {
    from: 5,
    make: (random) => ({
      rule: "Fractions equal to ½",
      cell: (good) => {
        const bottom = pick([4, 6, 8, 10, 12, 14, 16, 20], random);
        const top = good ? bottom / 2 : pick([bottom / 2 - 1, bottom / 2 + 1, bottom / 4, bottom - 1].filter((x) => Number.isInteger(x) && x > 0 && x * 2 !== bottom), random);
        return { label: `${top}/${bottom}`, good, why: good ? `${top}/${bottom}: ${top} is half of ${bottom}` : `${top}/${bottom} isn't a half: half of ${bottom} is ${bottom / 2}` };
      },
    }),
  },
];

/** A fresh grid for a level: a rule that suits it, with a third to a half of the numbers fitting. */
export function newLevel(level: number, random: Random): { rule: string; cells: CrunchCell[] } {
  const open = RULES.filter((r) => r.from <= level);
  // Later levels lean toward the newest rules.
  const pool = level >= 3 ? open.filter((r) => r.from >= Math.min(level, 5) - 2) : open;
  const { rule, cell } = pick(pool.length ? pool : open, random).make(random);
  const total = CRUNCH_COLS * CRUNCH_ROWS;
  const goodCount = int(Math.round(total * 0.33), Math.round(total * 0.45), random);
  const flags = Array.from({ length: total }, (_, i) => i < goodCount);
  for (let i = flags.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [flags[i], flags[j]] = [flags[j], flags[i]];
  }
  return { rule, cells: flags.map((good) => ({ ...cell(good), eaten: false })) };
}

export function createCrunch(random: Random, level = 1): Crunch {
  const { rule, cells } = newLevel(level, random);
  return {
    level,
    rule,
    cells,
    x: Math.floor(CRUNCH_COLS / 2),
    y: Math.floor(CRUNCH_ROWS / 2),
    lives: CRUNCH_LIVES,
    score: 0,
    grumbles: [],
    t: 0,
    nextGrumbleAt: 6,
    nextId: 1,
    over: false,
    message: null,
    safeUntil: 0,
  };
}

export const cellAt = (c: Crunch, x: number, y: number) => c.cells[y * CRUNCH_COLS + x];
export const goodLeft = (c: Crunch) => c.cells.filter((cell) => cell.good && !cell.eaten).length;

/** Step one square (if there's room). */
export function move(c: Crunch, dx: number, dy: number): Crunch {
  if (c.over) return c;
  const x = Math.max(0, Math.min(CRUNCH_COLS - 1, c.x + dx));
  const y = Math.max(0, Math.min(CRUNCH_ROWS - 1, c.y + dy));
  return caught({ ...c, x, y });
}

/** Gobble the number you're standing on. */
export function gobble(c: Crunch, random: Random): Crunch {
  if (c.over) return c;
  const i = c.y * CRUNCH_COLS + c.x;
  const cell = c.cells[i];
  if (cell.eaten) return c;
  const cells = c.cells.map((x, k) => (k === i ? { ...x, eaten: true } : x));
  if (!cell.good) {
    const lives = c.lives - 1;
    return { ...c, cells, lives, over: lives <= 0, message: { text: `Oops! ${cell.why}.`, good: false, until: c.t + 2.5 } };
  }
  let next: Crunch = { ...c, cells, score: c.score + 1, message: { text: `Yum! ${cell.why}`, good: true, until: c.t + 1.5 } };
  if (goodLeft(next) === 0) {
    // Level cleared: a bonus, then the next grid.
    const level = c.level + 1;
    const fresh = newLevel(level, random);
    next = { ...next, level, rule: fresh.rule, cells: fresh.cells, score: next.score + c.level * 2, grumbles: [], t: 0, nextGrumbleAt: 5, message: { text: `Level ${level}! +${c.level * 2} bonus`, good: true, until: 2 } };
  }
  return next;
}

/** If a Grumble is on your square, you lose a life (then a moment to get away). */
function caught(c: Crunch): Crunch {
  if (c.t < c.safeUntil || !c.grumbles.some((g) => g.x === c.x && g.y === c.y)) return c;
  const lives = c.lives - 1;
  return {
    ...c,
    lives,
    over: lives <= 0,
    // The Grumble that got you wanders off.
    grumbles: c.grumbles.filter((g) => !(g.x === c.x && g.y === c.y)),
    safeUntil: c.t + 2,
    message: { text: "A Grumble got you!", good: false, until: c.t + 2 },
  };
}

/** How long a Grumble waits between steps on a level. */
export const grumbleStep = (level: number) => Math.max(0.45, 1.25 - level * 0.1);

/** Move time on: Grumbles come out from the edges and step about. */
export function tick(c: Crunch, dt: number, random: Random): Crunch {
  if (c.over) return c;
  const t = c.t + dt;
  let { grumbles, nextGrumbleAt, nextId } = c;
  const most = Math.min(4, 1 + Math.floor(c.level / 2));
  if (t >= nextGrumbleAt && grumbles.length < most) {
    const side = Math.floor(random() * 4);
    const x = side === 0 ? 0 : side === 1 ? CRUNCH_COLS - 1 : int(0, CRUNCH_COLS - 1, random);
    const y = side === 2 ? 0 : side === 3 ? CRUNCH_ROWS - 1 : int(0, CRUNCH_ROWS - 1, random);
    if (Math.abs(x - c.x) + Math.abs(y - c.y) > 2) grumbles = [...grumbles, { id: nextId++, x, y, chases: c.level >= 2 && random() < 0.5, moveAt: t + grumbleStep(c.level) }];
    nextGrumbleAt = t + Math.max(4, 9 - c.level);
  }
  grumbles = grumbles.map((g) => {
    if (t < g.moveAt) return g;
    let dx = 0;
    let dy = 0;
    if (g.chases && random() < 0.75) {
      if (Math.abs(c.x - g.x) > Math.abs(c.y - g.y)) dx = Math.sign(c.x - g.x);
      else dy = Math.sign(c.y - g.y);
    } else {
      const d = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ][Math.floor(random() * 4)];
      [dx, dy] = d;
    }
    return { ...g, x: Math.max(0, Math.min(CRUNCH_COLS - 1, g.x + dx)), y: Math.max(0, Math.min(CRUNCH_ROWS - 1, g.y + dy)), moveAt: t + grumbleStep(c.level) };
  });
  const message = c.message && t > c.message.until ? null : c.message;
  return caught({ ...c, t, grumbles, nextGrumbleAt, nextId, message });
}

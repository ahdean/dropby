/**
 * Walking about the village: its streets (the strip of road round every lot
 * that's open), people strolling along them by themselves, and your own hero
 * going where the keys or a tap send them, up to a building's door. Places
 * are in tiles (metres) from the village's corner, as the map has them.
 */
import { LOT_H, LOT_W } from "./home";
import { MOVE, longOf, type MotionId } from "./motions";

/** How wide the roads between lots are, in tiles… */
export const GAP = 4;
/** …and how far it is from one lot to the next. */
export const PITCH_X = LOT_W + GAP;
export const PITCH_Y = LOT_H + GAP;

const WALK = 3.2; // tiles a second
const RUN = 7;
const STROLL = 1.55;
/** How near a lot's edge people keep. */
const EDGE = 0.3;

export interface Door {
  plot: number;
  name: string;
  emoji: string;
  r: number;
  c: number;
}
/** The village's streets: which cells are open, and the buildings that can be gone into. */
export interface Streets {
  open: ReadonlySet<string>;
  doors: readonly Door[];
}
type Point = readonly [number, number];

export interface Stroller {
  key: string;
  name: string;
  mine: boolean;
  x: number;
  y: number;
  /** The way they face. */
  dir: [number, number];
  /** 0 standing, 1 walking, 2 running. */
  pace: number;
  /** How far they've gone (tiles), for their steps. */
  gone: number;
  /** Where they're going, corner by corner. */
  way: Point[];
  /** The building they go into when they get there. */
  goal: number | null;
  /** Something they do standing still. */
  act: { motion: MotionId; t: number; secs: number } | null;
  says: { text: string; left: number } | null;
  rest: number;
  /** Which part of the road they keep to. */
  lane: Point;
  /** Seconds until they'll say hello again. */
  shy: number;
}

export const newStroller = (key: string, name: string, mine: boolean, x: number, y: number, lane: Point = [0, 0]): Stroller => ({ key, name, mine, x, y, dir: [0, 1], pace: 0, gone: 0, way: [], goal: null, act: null, says: null, rest: 1, lane, shy: 0 });

const cellOf = (x: number, y: number): [number, number] => [Math.floor(y / PITCH_Y), Math.floor(x / PITCH_X)];

/** Whether a point is on a street (not on a lot, nor on land that isn't the village's yet). */
export function onStreet(s: Streets, x: number, y: number): boolean {
  const [r, c] = cellOf(x, y);
  if (!s.open.has(`${r},${c}`)) return false;
  const lx = x - c * PITCH_X - GAP / 2;
  const ly = y - r * PITCH_Y - GAP / 2;
  return lx < -EDGE || ly < -EDGE || lx > LOT_W + EDGE || ly > LOT_H + EDGE;
}
/** Whether there's a clear way straight from one point to another. */
function clear(s: Streets, a: Point, b: Point): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1));
  for (let i = 0; i <= n; i++) if (!onStreet(s, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false;
  return true;
}

/** How far from the middle of the road, on its own side, each lot's corner of a crossing is. */
const SIDE = 0.7;
/** The four corners of a cell's own streets, just inside it (so they're the village's land), and which cells meet it there: down or up, right or left. */
const CORNERS = [
  { u: 0, v: 0, up: -1, left: -1 },
  { u: 1, v: 0, up: -1, left: 1 },
  { u: 0, v: 1, up: 1, left: -1 },
  { u: 1, v: 1, up: 1, left: 1 },
] as const;

interface Corner {
  at: Point;
  next: string[];
}
const maps = new WeakMap<Streets, Map<string, Corner>>();
/** The corners of the streets (four to a cell), and which lead to which: along the cell's sides, and across the road to the cell over it. */
export function corners(s: Streets): Map<string, Corner> {
  let m = maps.get(s);
  if (m) return m;
  m = new Map();
  for (const key of s.open) {
    const [r, c] = key.split(",").map(Number);
    CORNERS.forEach(({ u, v, up, left }, i) => {
      const next = [`${key},${i ^ 1}`, `${key},${i ^ 2}`];
      if (s.open.has(`${r + up},${c}`)) next.push(`${r + up},${c},${i ^ 2}`);
      if (s.open.has(`${r},${c + left}`)) next.push(`${r},${c + left},${i ^ 1}`);
      m!.set(`${key},${i}`, { at: [(c + u) * PITCH_X + (u ? -SIDE : SIDE), (r + v) * PITCH_Y + (v ? -SIDE : SIDE)], next });
    });
  }
  maps.set(s, m);
  return m;
}

/** The way from one point of the streets to another, corner by corner (null if there isn't one). */
export function wayTo(s: Streets, from: Point, to: Point): Point[] | null {
  if (!onStreet(s, to[0], to[1])) return null;
  if (clear(s, from, to)) return [to];
  const m = corners(s);
  const near = (p: Point) => [...m].filter(([, c]) => Math.abs(c.at[0] - p[0]) <= PITCH_X && Math.abs(c.at[1] - p[1]) <= PITCH_Y && clear(s, p, c.at)).map(([id]) => id);
  const ends = new Set(near(to));
  if (!ends.size) return null;
  const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const best = new Map<string, { d: number; from: string | null }>();
  const open = new Set<string>();
  for (const id of near(from)) {
    best.set(id, { d: far(from, m.get(id)!.at), from: null });
    open.add(id);
  }
  while (open.size) {
    const id = [...open].reduce((a, b) => (best.get(a)!.d <= best.get(b)!.d ? a : b));
    open.delete(id);
    const here = m.get(id)!;
    for (const n of here.next) {
      const d = best.get(id)!.d + far(here.at, m.get(n)!.at);
      if (d < (best.get(n)?.d ?? Infinity)) {
        best.set(n, { d, from: id });
        open.add(n);
      }
    }
  }
  const end = [...ends].filter((id) => best.has(id)).sort((a, b) => best.get(a)!.d + far(m.get(a)!.at, to) - (best.get(b)!.d + far(m.get(b)!.at, to)))[0];
  if (!end) return null;
  const way: Point[] = [to];
  for (let id: string | null = end; id; id = best.get(id)!.from) way.unshift(m.get(id)!.at);
  return way;
}

/** Where a building's path meets the street. */
export const doorAt = (d: Pick<Door, "r" | "c">): Point => [d.c * PITCH_X + GAP / 2 + 11.5, (d.r + 1) * PITCH_Y - 1.1];

/** The building whose lot is right beside a point of the street, if there is one (between two, the one with its front there). */
export function doorNear(s: Streets, x: number, y: number, reach = 3.6): Door | null {
  let best: Door | null = null;
  let near = reach;
  for (const d of s.doors) {
    const x0 = d.c * PITCH_X + GAP / 2;
    const y0 = d.r * PITCH_Y + GAP / 2;
    const away = Math.hypot(Math.max(x0 - x, 0, x - x0 - LOT_W), Math.max(y0 - y, 0, y - y0 - LOT_H));
    if (away >= reach) continue;
    const score = away - (y > y0 + LOT_H ? reach : 0);
    if (score < near) [best, near] = [d, score];
  }
  return best;
}

export interface Steer {
  x: number;
  y: number;
  run: boolean;
}
export type StreetEvent = { type: "arrived"; plot: number };

function step(a: Stroller, dx: number, dy: number) {
  a.x += dx;
  a.y += dy;
  a.gone += Math.hypot(dx, dy);
}

/** Move everyone on by `dt` seconds; `steer` is where the keys push your own hero. */
export function stroll(s: Streets, people: readonly Stroller[], dt: number, steer: Steer | null, random: () => number = Math.random): StreetEvent[] {
  const out: StreetEvent[] = [];
  for (const a of people) {
    if (a.says && (a.says.left -= dt) <= 0) a.says = null;
    a.shy = Math.max(0, a.shy - dt);
    const pushed = a.mine && steer && (steer.x || steer.y) ? steer : null;
    if (pushed) {
      [a.way, a.goal, a.act] = [[], null, null];
      const len = Math.hypot(pushed.x, pushed.y);
      const speed = (pushed.run ? RUN : WALK) * Math.min(1, len) * dt;
      const [dx, dy] = [(pushed.x / len) * speed, (pushed.y / len) * speed];
      a.dir = [pushed.x / len, pushed.y / len];
      // (along the edge of a lot when they push into it)
      if (onStreet(s, a.x + dx, a.y + dy)) step(a, dx, dy);
      else if (Math.abs(dx) > 1e-6 && onStreet(s, a.x + dx, a.y)) step(a, dx, 0);
      else if (Math.abs(dy) > 1e-6 && onStreet(s, a.x, a.y + dy)) step(a, 0, dy);
      else {
        a.pace = 0;
        continue;
      }
      a.pace = pushed.run ? 2 : 1;
      continue;
    }
    if (a.act) {
      a.pace = 0;
      if ((a.act.t += dt) >= a.act.secs) a.act = null;
      continue;
    }
    if (a.way.length) {
      const long = a.mine && (a.pace === 2 || a.way.length > 1 || Math.hypot(a.way[0][0] - a.x, a.way[0][1] - a.y) > 9);
      a.pace = long ? 2 : 1;
      let left = (a.mine ? (long ? RUN : WALK) : STROLL) * dt;
      while (a.way.length && left > 0) {
        const [dx, dy] = [a.way[0][0] - a.x, a.way[0][1] - a.y];
        const d = Math.hypot(dx, dy);
        if (d > 0.02) a.dir = [dx / d, dy / d];
        const go = Math.min(d, left);
        if (d > 0) step(a, (dx / d) * go, (dy / d) * go);
        left -= go;
        if (go >= d - 1e-6) a.way = a.way.slice(1);
      }
      if (!a.way.length) {
        a.pace = 0;
        a.rest = 0.5 + random() * 3;
        if (a.goal !== null) out.push({ type: "arrived", plot: a.goal });
        a.goal = null;
      }
      if (!a.mine) meet(a, people);
      continue;
    }
    a.pace = 0;
    if (a.mine) continue;
    a.rest -= dt;
    if (a.rest <= 0) wander(s, a, random);
  }
  return out;
}

/** People who pass each other say hello. */
function meet(a: Stroller, people: readonly Stroller[]) {
  if (a.shy > 0) return;
  const o = people.find((b) => b !== a && b.shy <= 0 && Math.hypot(b.x - a.x, b.y - a.y) < 1.7);
  if (!o) return;
  a.shy = 25;
  a.says = { text: "👋", left: 1.8 };
  if (o.mine) return;
  o.shy = 25;
  o.says = { text: "👋", left: 1.8 };
}

const PAUSES: MotionId[] = ["look", "wave", "talk", "look", "think", "laugh", "stretch", "dance", "stepClap", "hipStep"];
/** Where someone strolling goes next: a corner or two on, now and then stopping for a look round. */
function wander(s: Streets, a: Stroller, random: () => number) {
  a.rest = 1;
  if (random() < 0.22) {
    const motion = PAUSES[Math.floor(random() * PAUSES.length)];
    a.act = { motion, t: 0, secs: 2.5 + random() * 3 };
    return;
  }
  const m = corners(s);
  const here = [...m].reduce<[string, number] | null>((best, [id, c]) => {
    const d = Math.hypot(c.at[0] - a.x, c.at[1] - a.y);
    return !best || d < best[1] ? [id, d] : best;
  }, null);
  if (!here) return;
  const way: Point[] = [];
  let id = here[0];
  let was = "";
  for (let i = 0, n = 1 + Math.floor(random() * 5); i < n; i++) {
    const on = m.get(id)!.next.filter((x) => x !== was);
    [was, id] = [id, on[Math.floor(random() * on.length)]];
    const [x, y] = m.get(id)!.at;
    // (their own side of the road, where it's the village's)
    const mine: Point = [x + a.lane[0], y + a.lane[1]];
    way.push(onStreet(s, ...mine) ? mine : [x, y]);
  }
  a.way = clearWay(s, [a.x, a.y], way);
}
/** A way, through the corners themselves where keeping to one side would cut across a lot. */
function clearWay(s: Streets, from: Point, way: Point[]): Point[] {
  const out: Point[] = [];
  let at = from;
  for (const p of way) {
    if (!clear(s, at, p)) {
      const round = wayTo(s, at, p);
      if (!round) return out;
      out.push(...round);
    } else out.push(p);
    at = p;
  }
  return out;
}

/** Send your hero somewhere (into a building, with `goal`). False if there's no way. */
export function sendTo(s: Streets, a: Stroller, to: Point, goal: number | null = null): boolean {
  const way = wayTo(s, [a.x, a.y], to);
  if (!way) return false;
  [a.way, a.goal, a.act, a.pace] = [way, goal, null, 0];
  return true;
}

/** Someone to say hello to. */
export const friendNear = (people: readonly Stroller[], a: Stroller): Stroller | null => people.filter((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 2.6).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0] ?? null;

/** Two people stop and wave to each other. */
export function greet(a: Stroller, o: Stroller) {
  for (const [p, q, late] of [[a, o, 0], [o, a, 0.35]] as const) {
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    p.dir = [(q.x - p.x) / d, (q.y - p.y) / d];
    p.act = { motion: "wave", t: -late, secs: 2.4 };
    p.says = { text: "👋", left: 2.4 };
    p.shy = 25;
    p.pace = 0;
  }
}

/** How near people are who join in. */
const JOIN = 7;

/** Your hero dances, or shows how they feel, facing us; people near who aren't busy with something of their own join in a dance. */
export function perform(a: Stroller, people: readonly Stroller[], id: MotionId, random: () => number = Math.random) {
  const secs = longOf(id);
  [a.way, a.goal, a.pace, a.dir] = [[], null, 0, [Math.SQRT1_2, Math.SQRT1_2]];
  a.act = { motion: id, t: 0, secs };
  a.says = { text: MOVE[id]?.emoji ?? "🎶", left: 2 };
  if (secs !== Infinity) return;
  for (const o of people) {
    if (o === a || o.mine || o.act || Math.hypot(o.x - a.x, o.y - a.y) > JOIN || random() > 0.6) continue;
    [o.way, o.goal, o.pace, o.dir] = [[], null, 0, [...a.dir]];
    // (a moment behind, and not for ever)
    o.act = { motion: id, t: -0.3 - random() * 0.6, secs: 6 + random() * 6 };
  }
}

/** When the village changes: anyone no longer on a street goes to the nearest corner. */
export function settleStreets(s: Streets, people: readonly Stroller[]) {
  for (const a of people) {
    if (onStreet(s, a.x, a.y)) continue;
    const near = [...corners(s).values()].sort((p, q) => Math.hypot(p.at[0] - a.x, p.at[1] - a.y) - Math.hypot(q.at[0] - a.x, q.at[1] - a.y))[0];
    if (near) [a.x, a.y] = near.at;
    [a.way, a.goal, a.act] = [[], null, null];
  }
}

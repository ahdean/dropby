/**
 * Living in a building: people walking about it (along a way, or pushed by
 * the movement keys, stopped by walls and furniture), going up and down
 * stairs, and using things (acts.ts). Nothing here draws or keeps time: the
 * screen calls `tick` with the seconds since the last picture.
 */
import { actsOf, frontOf, placesFor, pointOn, type Act, type Place } from "./acts";
import { ITEM, LOT_H, LOT_W, blockedTiles, canStep, edgeBetween, findPath, footprint, inLot, spotsBeside, stairLinks, standable, tileId, tilesOf, type Grid, type ItemId, type PlacedItem, type Spot } from "./home";
import type { MotionId } from "./motions";

/** Height units from one floor to the next (as drawn: components/adventure/lot/iso.ts). */
const FLOOR_UP = 22;
export const WALK = 2.7; // tiles a second
export const RUN = 4.8;
/** How far someone's middle stays from walls and furniture. */
const GAP = 0.27;
/** How long getting on and off things takes (seconds). */
const HOP = 0.32;

/** The building as people move through it. */
export interface World {
  grid: Grid;
  blocked: Set<string>;
  links: { from: Spot; to: Spot }[];
  things: Map<string, PlacedItem>;
  /** The stairs on each tile ("level:tile"). */
  steps: Map<string, PlacedItem>;
}

export function makeWorld(grid: Grid): World {
  const blocked = blockedTiles(grid);
  const steps = new Map<string, PlacedItem>();
  for (const p of grid.items) if (ITEM[p.item].stairs) for (const t of tilesOf(p)) steps.set(`${p.lv}:${t}`, p);
  return { grid, blocked, links: stairLinks(grid).filter((l) => standable(grid, l.to.lv, l.to.x, l.to.y, blocked)), things: new Map(grid.items.map((p) => [p.uid, p])), steps };
}

/** Something to do: an act with a thing, and the seat for it if one was chosen. */
export interface Choice {
  uid: string;
  act: Act;
  on?: { uid: string; place: number };
}

/** Someone doing something with a thing. */
export interface Use extends Choice {
  /** What's drawn (standing when there was no seat). */
  motion: MotionId;
  /** They're on this thing (drawn in among its parts), in this one of its places. */
  spot: Place | null;
  /** Where they stood before, and go back to. */
  from: { x: number; y: number };
  /** For how long so far (seconds). */
  t: number;
}

export interface Actor {
  key: string;
  /** The player's own (it does nothing by itself). */
  mine: boolean;
  lv: number;
  x: number;
  y: number;
  /** How high above their floor (height units): stairs, seats, beds. */
  z: number;
  /** The way they face (tiles right and down). */
  dir: [number, number];
  /** Still, walking or running, and how far they've gone (tiles), for their steps. */
  pace: 0 | 1 | 2;
  gone: number;
  path: Spot[] | null;
  /** What they'll do when they get there. */
  next: Use | null;
  use: Use | null;
  /** Getting on or off something: from where, and how far along (0–1). */
  hop: { x: number; y: number; z: number; t: number; /** A step, not a hop. */ step?: boolean } | null;
  /** A word or a picture over their head (seconds left). */
  says: { text: string; left: number } | null;
  /** How long until the computer thinks of something to do. */
  rest: number;
  /** What they did last, so they do something else next. */
  last: string;
}

export const newActor = (key: string, at: Spot, mine: boolean): Actor => ({ key, mine, lv: at.lv, x: at.x + 0.5, y: at.y + 0.5, z: 0, dir: [0, 1], pace: 0, gone: 0, path: null, next: null, use: null, hop: null, says: null, rest: 1.5, last: "" });

export const spotOf = (a: Pick<Actor, "lv" | "x" | "y">): Spot => ({ lv: a.lv, x: Math.floor(a.x), y: Math.floor(a.y) });

const canStand = (w: World, lv: number, x: number, y: number) => standable(w.grid, lv, x, y, w.blocked);
const open = (w: World, lv: number, x1: number, y1: number, x2: number, y2: number) => canStand(w, lv, x2, y2) && canStep(w.grid, lv, x1, y1, x2, y2);

/** How high the ground is at a point: up the stairs. */
export function groundZ(w: World, lv: number, x: number, y: number): number {
  const p = w.steps.get(`${lv}:${tileId(Math.floor(x), Math.floor(y))}`);
  if (!p) return 0;
  const def = ITEM[p.item];
  if (def.w === 1) {
    // straight stairs climb towards their back
    const [bx, by] = pointOn(p, 4, 0);
    const d = Math.abs(p.r && p.r % 2 ? x - bx : y - by);
    return FLOOR_UP * Math.max(0, Math.min(1, 1 - (d - 0.1) / (def.h - 0.2)));
  }
  const [tx, ty] = pointOn(p, 4, 4);
  return FLOOR_UP * Math.max(0, 1 - Math.hypot(x - tx, y - ty) / 1.7);
}

// --- Walking ------------------------------------------------------------------------------------

/** Push someone along by the movement keys: they slide along what's in their way, and are helped through doorways. Says whether they moved. */
export function push(w: World, a: Actor, dx: number, dy: number): boolean {
  const [x0, y0] = [a.x, a.y];
  const go = (axis: "x" | "y", d: number) => {
    if (!d) return;
    const tx = Math.floor(a.x);
    const ty = Math.floor(a.y);
    const s = d > 0 ? 1 : -1;
    const [nx, ny] = axis === "x" ? [tx + s, ty] : [tx, ty + s];
    const to = a[axis] + d;
    if (open(w, a.lv, tx, ty, nx, ny)) {
      a[axis] = to;
      return;
    }
    const wall = (axis === "x" ? tx : ty) + (s > 0 ? 1 - GAP : GAP);
    const stop = s > 0 ? Math.max(Math.min(to, wall), Math.min(a[axis], wall)) : Math.min(Math.max(to, wall), Math.max(a[axis], wall));
    a[axis] = stop;
    // a doorway (or a gap) just to one side: slip towards it
    const other = axis === "x" ? "y" : "x";
    const f = a[other] - Math.floor(a[other]);
    for (const side of [-1, 1]) {
      const near = side < 0 ? f : 1 - f;
      if (near > 0.5) continue;
      const [ax, ay] = axis === "x" ? [tx, ty + side] : [tx + side, ty];
      const [bx, by] = axis === "x" ? [tx + s, ty + side] : [tx + side, ty + s];
      if (open(w, a.lv, tx, ty, ax, ay) && open(w, a.lv, ax, ay, bx, by)) a[other] += side * Math.min(near + GAP, Math.abs(d) * 0.8);
    }
  };
  go("x", dx);
  go("y", dy);
  // keep clear of what's beside them now
  const tx = Math.floor(a.x);
  const ty = Math.floor(a.y);
  const room = Math.hypot(dx, dy) + 0.01;
  const keep = (axis: "x" | "y", t: number, low: boolean, high: boolean) => {
    if (!low && a[axis] < t + GAP) a[axis] = Math.min(t + GAP, a[axis] + room);
    else if (!high && a[axis] > t + 1 - GAP) a[axis] = Math.max(t + 1 - GAP, a[axis] - room);
  };
  keep("x", tx, open(w, a.lv, tx, ty, tx - 1, ty), open(w, a.lv, tx, ty, tx + 1, ty));
  keep("y", ty, open(w, a.lv, tx, ty, tx, ty - 1), open(w, a.lv, tx, ty, tx, ty + 1));
  return Math.hypot(a.x - x0, a.y - y0) > Math.hypot(dx, dy) * 0.12;
}

/** The stairs someone is at the top (or the bottom) of, if they go that way. */
function stairsAhead(w: World, a: Actor, dx: number, dy: number): Spot | null {
  const at = spotOf(a);
  for (const l of w.links)
    for (const [from, to] of [[l.from, l.to], [l.to, l.from]]) {
      if (from.lv !== at.lv || from.x !== at.x || from.y !== at.y) continue;
      if ((to.x - from.x) * dx + (to.y - from.y) * dy > 0.5 * Math.hypot(dx, dy)) return to;
    }
  return null;
}

/** Go along the way towards a place; true when they're there. */
function follow(w: World, a: Actor, step: number): boolean {
  while (a.path && a.path.length) {
    const n = a.path[0];
    const dx = n.x + 0.5 - a.x;
    const dy = n.y + 0.5 - a.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.02) a.dir = [dx / d, dy / d];
    if (d > step) {
      a.x += (dx / d) * step;
      a.y += (dy / d) * step;
      a.gone += step;
      // (over the last step of the stairs they're on the next floor)
      if (n.lv !== a.lv && d < 0.62) changeFloor(a, n.lv);
      return false;
    }
    a.x += dx;
    a.y += dy;
    a.gone += d;
    if (n.lv !== a.lv) changeFloor(a, n.lv);
    step -= d;
    a.path.shift();
  }
  a.path = null;
  return true;
}
function changeFloor(a: Actor, lv: number) {
  a.z -= (lv - a.lv) * FLOOR_UP;
  a.lv = lv;
}

// --- What there is to do ------------------------------------------------------------------------

const middle = (p: PlacedItem): [number, number] => {
  const def = ITEM[p.item];
  if (def.layer === "wall") return p.e === "v" ? [p.x, p.y + def.w / 2] : [p.x + def.w / 2, p.y];
  const { w, h } = footprint(def, p.r);
  return [p.x + w / 2, p.y + h / 2];
};

/** Windows are looked out of from indoors, whichever side they were put up from. */
const WINDOWS: ReadonlySet<string> = new Set<ItemId>(["window", "wideWindow", "curtains"]);
const outsides = new WeakMap<World, Map<number, Set<number>>>();
/** The tiles of a level that are outdoors: reached from the edge of the lot without crossing a wall (doors and all). */
function outdoors(w: World, lv: number): Set<number> {
  const levels = outsides.get(w) ?? new Map<number, Set<number>>();
  outsides.set(w, levels);
  let out = levels.get(lv);
  if (out) return out;
  out = new Set<number>();
  const next: [number, number][] = [];
  const reach = (x: number, y: number) => {
    if (!inLot(x, y) || out!.has(tileId(x, y))) return;
    out!.add(tileId(x, y));
    next.push([x, y]);
  };
  for (let x = 0; x < LOT_W; x++) for (const y of [0, LOT_H - 1]) reach(x, y);
  for (let y = 0; y < LOT_H; y++) for (const x of [0, LOT_W - 1]) reach(x, y);
  while (next.length) {
    const [x, y] = next.pop()!;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const e = edgeBetween(x, y, nx, ny);
      if (e !== null && !w.grid.walls[lv][e]) reach(nx, ny);
    }
  }
  levels.set(lv, out);
  return out;
}

/** Tiles to stand on to use a thing that hangs on a wall. */
function spotsUnder(w: World, p: PlacedItem): Spot[] {
  if (WINDOWS.has(p.item)) {
    const out = outdoors(w, p.lv);
    const both = [0, -1].flatMap((side) => Array.from({ length: ITEM[p.item].w }, (_, i) => (p.e === "v" ? { lv: p.lv, x: p.x + side, y: p.y + i } : { lv: p.lv, x: p.x + i, y: p.y + side })));
    return both.filter((s) => !out.has(tileId(s.x, s.y)) && canStand(w, s.lv, s.x, s.y));
  }
  const [fx, fy] = frontOf(p);
  return Array.from({ length: ITEM[p.item].w }, (_, i) => (p.e === "v" ? { lv: p.lv, x: p.x + (fx < 0 ? -1 : 0), y: p.y + i } : { lv: p.lv, x: p.x + i, y: p.y + (fy < 0 ? -1 : 0) })).filter((s) => canStand(w, s.lv, s.x, s.y));
}
/** Tiles to stand on to use a thing, those at its front first. */
export function spotsFor(w: World, p: PlacedItem): Spot[] {
  const def = ITEM[p.item];
  if (def.layer === "wall") return spotsUnder(w, p);
  if (def.layer === "rug") return tilesOf(p).map((t) => ({ lv: p.lv, x: t % LOT_W, y: Math.floor(t / LOT_W) })).filter((s) => canStand(w, s.lv, s.x, s.y));
  const [fx, fy] = frontOf(p);
  const [mx, my] = middle(p);
  const { w: fw, h: fh } = footprint(def, p.r);
  const ahead = (s: Spot) => ((s.x + 0.5 - mx) * fx + (s.y + 0.5 - my) * fy > (fx ? fw : fh) / 2 ? 0 : 1);
  return spotsBeside(w.grid, p).sort((a, b) => ahead(a) - ahead(b));
}
const inFront = (p: PlacedItem, s: Spot) => {
  if (ITEM[p.item].layer !== "floor") return true;
  const [fx, fy] = frontOf(p);
  const tiles = new Set(tilesOf(p));
  return inLot(s.x - fx, s.y - fy) && tiles.has(tileId(s.x - fx, s.y - fy));
};

/** How far a seat may be from what's looked at from it (tiles between their middles). */
const REACH: Record<string, number> = { tv: 9, coffeeTable: 2.3, table: 2, roundTable: 1.5, piano: 1.6, desk: 1.7, studyDesk: 1.7, chessTable: 1.5 };

/** Whether someone sitting there looks at a thing (at its front, for screens and desks). */
export function looksAt(seat: PlacedItem, place: Place, p: PlacedItem): boolean {
  if (seat.lv !== p.lv || seat.uid === p.uid) return false;
  const [sx, sy] = pointOn(seat, place.x, place.y);
  const [fx, fy] = frontOf(seat, place.turn ?? 0);
  const [mx, my] = middle(p);
  const { w, h } = footprint(ITEM[p.item], p.r);
  // (the nearest of a long thing, for a chair at a table's corner)
  const nx = Math.max(p.x + 0.4, Math.min(p.x + w - 0.4, sx)) * 0.7 + mx * 0.3;
  const ny = Math.max(p.y + 0.4, Math.min(p.y + h - 0.4, sy)) * 0.7 + my * 0.3;
  const d = Math.hypot(nx - sx, ny - sy);
  if (d > (REACH[p.item] ?? 2) || (nx - sx) * fx + (ny - sy) * fy < d * 0.72) return false;
  if (!["tv", "piano", "desk", "studyDesk"].includes(p.item)) return true;
  const [px, py] = frontOf(p);
  return (sx - mx) * px + (sy - my) * py > 0;
}

/** Whether a wall (without a doorway) is between two points of a floor. */
function walled(g: Grid, lv: number, x1: number, y1: number, x2: number, y2: number): boolean {
  const n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 4);
  let [tx, ty] = [Math.floor(x1), Math.floor(y1)];
  for (let i = 1; i <= n; i++) {
    const [nx, ny] = [Math.floor(x1 + ((x2 - x1) * i) / n), Math.floor(y1 + ((y2 - y1) * i) / n)];
    if (nx === tx && ny === ty) continue;
    if (nx !== tx && ny !== ty ? !canStep(g, lv, tx, ty, nx, ty) || !canStep(g, lv, nx, ty, nx, ny) : !canStep(g, lv, tx, ty, nx, ny)) return true;
    [tx, ty] = [nx, ny];
  }
  return false;
}

const seatsIn = (w: World): { p: PlacedItem; place: Place; i: number }[] =>
  w.grid.items.flatMap((p) => (actsOf(p.item).some((a) => a.at === "on" && !a.places && a.motion.startsWith("sit")) ? placesFor(p.item, { places: undefined } as Act).map((place, i) => ({ p, place, i })) : []));

const taken = (others: readonly Actor[], uid: string, place: number) => others.some((o) => [o.use, o.next].some((u) => u?.on?.uid === uid && u.on.place === place));

/** Everything that can be done with a thing, the usual first: from a seat, what it looks at comes before just sitting. */
export function choicesFor(w: World, p: PlacedItem): Choice[] {
  const own = actsOf(p.item).map((act): Choice => ({ uid: p.uid, act }));
  const seats = seatsIn(w).filter((s) => s.p.uid === p.uid);
  if (!seats.length || p.item === "readingChair") return own;
  const seen: Choice[] = [];
  for (const q of w.grid.items)
    for (const act of actsOf(q.item)) {
      if (act.at !== "seat" || act.anySeat) continue;
      const s = seats.find((x) => looksAt(p, x.place, q) && !walled(w.grid, p.lv, ...pointOn(p, x.place.x, x.place.y), ...middle(q)));
      if (s) seen.push({ uid: q.uid, act, on: { uid: p.uid, place: s.i } });
    }
  return [...seen.slice(0, 3), ...own];
}

/** The things within reach of someone, nearest (and most in front) first. */
export function around(w: World, a: Pick<Actor, "lv" | "x" | "y" | "dir">): PlacedItem[] {
  const at = spotOf(a);
  const list: { p: PlacedItem; rank: number }[] = [];
  for (const p of w.grid.items) {
    if (p.lv !== a.lv || !actsOf(p.item).length) continue;
    const def = ITEM[p.item];
    let [dx, dy] = [0, 0];
    if (def.layer === "wall") {
      const [mx, my] = middle(p);
      if (!spotsUnder(w, p).some((s) => s.x === at.x && s.y === at.y)) continue;
      [dx, dy] = [mx - a.x, my - a.y];
      // (a wall's picture gives way to furniture)
      const d = Math.hypot(dx, dy);
      list.push({ p, rank: d + 0.35 - (dx * a.dir[0] + dy * a.dir[1]) / Math.max(d, 0.1) / 2 });
      continue;
    }
    const { w: fw, h: fh } = footprint(def, p.r);
    const nx = Math.max(p.x, Math.min(p.x + fw, a.x));
    const ny = Math.max(p.y, Math.min(p.y + fh, a.y));
    [dx, dy] = [nx - a.x, ny - a.y];
    const d = Math.hypot(dx, dy);
    if (d > 0.95) continue;
    if (def.layer === "floor" && walled(w.grid, a.lv, a.x, a.y, Math.max(p.x + 0.2, Math.min(p.x + fw - 0.2, a.x)), Math.max(p.y + 0.2, Math.min(p.y + fh - 0.2, a.y)))) continue;
    list.push({ p, rank: d === 0 ? 0.55 : d - (dx * a.dir[0] + dy * a.dir[1]) / d / 2 });
  }
  return list.sort((x, y) => x.rank - y.rank).map((x) => x.p);
}

/** Set someone off to do something. False if they can't get to it (or it's taken). */
export function begin(w: World, a: Actor, c: Choice, others: readonly Actor[], limit = 4000): boolean {
  const p = w.things.get(c.uid);
  if (!p) return false;
  getOff(a);
  const start = spotOf(a);
  const go = (spots: Spot[], next: Omit<Use, "from" | "t">): boolean => {
    if (!spots.length) return false;
    const keys = new Set(spots.map((s) => `${s.lv}:${s.x}:${s.y}`));
    const path = findPath(w.grid, start, (s) => keys.has(`${s.lv}:${s.x}:${s.y}`), limit);
    if (!path) return false;
    a.path = path.length > 1 ? path.slice(1) : path;
    a.next = { ...next, from: { x: 0, y: 0 }, t: 0 };
    a.says = null;
    return true;
  };
  const on = (q: PlacedItem, place: Place, i: number) => go(spotsFor(w, q), { uid: c.uid, act: c.act, on: { uid: q.uid, place: i }, motion: c.act.motion, spot: place });
  const beside = (motion: MotionId) => {
    const spots = spotsFor(w, p);
    const front = spots.filter((s) => inFront(p, s));
    const free = (list: Spot[]) => list.filter((s) => !others.some((o) => (o.use || o.next) && Math.floor(o.x) === s.x && Math.floor(o.y) === s.y && o.lv === s.lv));
    const next = { uid: c.uid, act: c.act, motion, spot: null };
    return go(free(front), next) || go(free(spots), next) || go(spots, next);
  };
  if (c.act.at === "by") return beside(c.act.motion);
  if (c.on) {
    const q = w.things.get(c.on.uid);
    const place = q && placesFor(q.item, { places: undefined } as Act)[c.on.place];
    if (q && place && !taken(others, c.on.uid, c.on.place) && on(q, place, c.on.place)) return true;
  }
  if (c.act.at === "on") {
    const places = placesFor(p.item, c.act);
    // (the nearest of its places)
    const order = places.map((place, i) => ({ place, i, d: Math.hypot(...(pointOn(p, place.x, place.y).map((v, k) => v - (k ? a.y : a.x)) as [number, number])) })).sort((x, y) => x.d - y.d);
    return order.some(({ place, i }) => !taken(others, p.uid, i) && on(p, place, i));
  }
  // a seat that looks at it (or any near by, for a book)
  const seats = seatsIn(w)
    .filter((s) => !taken(others, s.p.uid, s.i) && (c.act.anySeat ? s.p.lv === p.lv && Math.hypot(s.p.x - p.x, s.p.y - p.y) < 9 : looksAt(s.p, s.place, p)))
    .filter((s) => !walled(w.grid, p.lv, ...pointOn(s.p, s.place.x, s.place.y), ...middle(p)))
    .map((s) => ({ ...s, d: Math.hypot(...(pointOn(s.p, s.place.x, s.place.y).map((v, k) => v - (k ? a.y : a.x)) as [number, number])) }))
    .sort((x, y) => x.d - y.d);
  return seats.slice(0, 4).some((s) => on(s.p, s.place, s.i)) || beside(c.act.stand ?? c.act.motion);
}

/** Walk to a tile. */
export function walkTo(w: World, a: Actor, to: Spot): boolean {
  const path = findPath(w.grid, a.use ? { lv: a.lv, x: Math.floor(a.use.from.x), y: Math.floor(a.use.from.y) } : spotOf(a), to);
  if (!path) return false;
  getOff(a);
  a.path = path.length > 1 ? path.slice(1) : path;
  a.next = null;
  a.says = null;
  return true;
}

/** Stop using something: back on their feet where they were. */
export function getOff(a: Actor) {
  a.next = null;
  a.path = null;
  if (!a.use) return;
  if (a.use.spot) {
    a.hop = { x: a.x, y: a.y, z: a.z, t: 0 };
    a.x = a.use.from.x;
    a.y = a.use.from.y;
    a.z = 0;
  }
  a.use = null;
  a.rest = 1 + Math.random() * 2;
}

/** How far from a thing (its edge, in tiles) people stand for what they do there, when it isn't the usual 0.3. */
const GAPS: Partial<Record<MotionId, number>> = { look: 0.5, wave: 0.5, talk: 0.45, dance: 0.6, floorSit: 0.42, punch: 0.36, curl: 0.5, hug: 0.05, climb: 0.2 };

function getOn(w: World, a: Actor, u: Use) {
  const p = w.things.get(u.on?.uid ?? u.uid);
  a.next = null;
  if (!p) return;
  u.from = { x: a.x, y: a.y };
  u.t = 0;
  a.use = u;
  a.pace = 0;
  if (u.spot) {
    const [x, y] = pointOn(p, u.spot.x, u.spot.y);
    a.hop = { x: a.x, y: a.y, z: a.z, t: 0 };
    a.x = x;
    a.y = y;
    a.z = u.spot.z;
    a.dir = frontOf(p, u.spot.turn ?? 0);
    return;
  }
  // up close to it, facing it
  const def = ITEM[p.item];
  const [mx, my] = middle(p);
  const at = { x: a.x, y: a.y };
  let edge = def.layer === "wall" ? 0.5 : 0;
  if (def.layer === "wall") {
    const [fx, fy] = frontOf(p);
    a.dir = [-fx, -fy];
  } else {
    const { w: fw, h: fh } = footprint(def, p.r);
    const dx = Math.max(p.x, Math.min(p.x + fw, a.x)) - a.x;
    const dy = Math.max(p.y, Math.min(p.y + fh, a.y)) - a.y;
    if (dx || dy) a.dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    edge = Math.max(Math.abs(dx), Math.abs(dy));
  }
  // …and in the middle of it, as near as their tile allows
  if (edge > 0) {
    const on = edge - (GAPS[u.motion] ?? 0.3);
    const across = (v: number, to: number) => Math.max(Math.floor(v) + 0.06, Math.min(Math.floor(v) + 0.94, to));
    if (a.dir[0]) [a.x, a.y] = [at.x + a.dir[0] * on, across(at.y, my)];
    else [a.x, a.y] = [across(at.x, mx), at.y + a.dir[1] * on];
    a.hop = { ...at, z: a.z, t: 0, step: true };
  }
  if (u.act.z) a.z = u.act.z;
}

// --- Time going by --------------------------------------------------------------------------------

export interface Push {
  /** The way the keys point, on the lot (tiles right and down; any length up to 1). */
  x: number;
  y: number;
  run: boolean;
}
export type LiveEvent = { type: "start"; key: string; use: Use } | { type: "floor"; key: string; lv: number };

/** Move everyone on by `dt` seconds. */
export function tick(w: World, actors: Actor[], dt: number, keys: Push | null, random: () => number = Math.random): LiveEvent[] {
  const out: LiveEvent[] = [];
  for (const a of actors) {
    const lv = a.lv;
    if (a.says && (a.says.left -= dt) <= 0) a.says = null;
    if (a.hop && (a.hop.t += dt / HOP) >= 1) a.hop = null;
    const pushed = a.mine && keys && (keys.x || keys.y) ? keys : null;
    if (pushed) {
      if (a.use) getOff(a);
      if (a.next || (a.path && !onStairs(a))) [a.next, a.path] = [null, null];
    }
    if (a.path) {
      const long = a.path.length > 7;
      a.pace = (a.mine && (long || pushed?.run)) ? 2 : 1;
      if (follow(w, a, (a.pace === 2 ? RUN : WALK) * dt) && a.next) {
        const u = a.next;
        if (a.use === null) getOn(w, a, u);
        if (a.use) out.push({ type: "start", key: a.key, use: u });
      }
      if (!a.path) a.pace = 0;
    } else if (pushed) {
      const len = Math.hypot(pushed.x, pushed.y);
      const speed = (pushed.run ? RUN : WALK) * Math.min(1, len) * dt;
      const [dx, dy] = [(pushed.x / len) * speed, (pushed.y / len) * speed];
      a.dir = [pushed.x / len, pushed.y / len];
      const up = stairsAhead(w, a, dx, dy);
      if (up) a.path = [up];
      else {
        const was = [a.x, a.y];
        const moved = push(w, a, dx, dy);
        a.pace = moved ? (pushed.run ? 2 : 1) : 0;
        a.gone += Math.hypot(a.x - was[0], a.y - was[1]);
      }
    } else a.pace = 0;
    if (!a.use) {
      const z = groundZ(w, a.lv, a.x, a.y);
      const d = z - a.z;
      a.z += Math.sign(d) * Math.min(Math.abs(d), Math.max(30 * dt, Math.abs(d) * dt * 12));
    } else a.use.t += dt;
    if (a.lv !== lv) out.push({ type: "floor", key: a.key, lv: a.lv });
    if (!a.mine) think(w, a, actors, dt, random);
  }
  return out;
}
const onStairs = (a: Actor) => a.path?.length === 1 && a.path[0].lv !== a.lv;

/** What the computer's people do: use things, or wander, with a rest between. */
function think(w: World, a: Actor, actors: readonly Actor[], dt: number, random: () => number) {
  if (a.use) {
    if (a.use.t > a.use.act.secs) getOff(a);
    return;
  }
  if (a.path) return;
  a.rest -= dt;
  if (a.rest > 0) return;
  a.rest = 1.5 + random() * 2.5;
  const others = actors.filter((o) => o !== a);
  const things = w.grid.items.filter((p) => actsOf(p.item).some((x) => !x.rare) && `${p.uid}` !== a.last);
  if (things.length && random() < 0.86) {
    const p = things[Math.floor(random() * things.length)];
    const list = choicesFor(w, p).filter((c) => !c.act.rare);
    const c = list[Math.floor(random() * random() * list.length)];
    if (c && begin(w, a, c, others)) {
      a.last = p.uid;
      return;
    }
  }
  const at = spotOf(a);
  for (let i = 0; i < 8; i++) {
    const to = { lv: at.lv, x: Math.max(0, Math.min(LOT_W - 1, at.x + Math.round(random() * 10 - 5))), y: Math.max(0, Math.min(LOT_H - 1, at.y + Math.round(random() * 10 - 5))) };
    if (!canStand(w, to.lv, to.x, to.y)) continue;
    const path = findPath(w.grid, at, to, 600);
    if (path && path.length > 1) {
      a.path = path.slice(1);
      return;
    }
  }
}

/** When the building changes under them: off things that are gone, and out of the way of what's new. */
export function settle(w: World, a: Actor) {
  if (a.use && !w.things.has(a.use.uid)) getOff(a);
  if (a.use?.on) {
    const p = w.things.get(a.use.on.uid);
    if (!p) getOff(a);
    else if (a.use.spot) {
      const [x, y] = pointOn(p, a.use.spot.x, a.use.spot.y);
      if (Math.hypot(x - a.x, y - a.y) > 0.01 || p.lv !== a.lv) getOff(a);
    }
  }
  if (a.use?.spot) return;
  [a.path, a.next] = [null, null];
  const at = spotOf(a);
  if (canStand(w, a.lv, at.x, at.y)) return;
  let best: Spot | null = null;
  let near = Infinity;
  for (let y = 0; y < LOT_H; y++)
    for (let x = 0; x < LOT_W; x++) {
      const d = Math.hypot(x - at.x, y - at.y);
      if (d < near && canStand(w, a.lv, x, y)) [best, near] = [{ lv: a.lv, x, y }, d];
    }
  if (best) [a.x, a.y, a.hop] = [best.x + 0.5, best.y + 0.5, null];
}

/** Where someone is drawn: along the hop on or off a thing. */
export function whereIs(a: Actor): { x: number; y: number; z: number } {
  if (!a.hop) return { x: a.x, y: a.y, z: a.z };
  const t = a.hop.t;
  const k = t * t * (3 - 2 * t);
  return { x: a.hop.x + (a.x - a.hop.x) * k, y: a.hop.y + (a.y - a.hop.y) * k, z: a.hop.z + (a.z - a.hop.z) * k + (a.hop.step ? 0 : Math.sin(t * Math.PI) * 1.6) };
}

/** How someone moves about on what they're using: along the way they face (tiles), up (height units), and turned back. */
export function drift(a: Actor): { ahead: number; up: number; back: boolean } {
  const still = { ahead: 0, up: 0, back: false };
  if (!a.use || a.hop) return still;
  const t = a.use.t;
  const turn = (secs: number) => Math.sin((t / secs) * Math.PI * 2);
  switch (`${a.use.act.id}.${a.use.motion}`) {
    case "swing.swing": {
      const k = turn(1.8);
      return { ahead: (k * 3) / 8, up: k * k * 1.2, back: false };
    }
    case "ride.swing":
      return { ahead: turn(1.8) * 0.06, up: Math.abs(turn(1.8)) * 0.3, back: false };
    case "row.row":
      return { ahead: -((1 - Math.cos((t / 1.6) * Math.PI * 2)) / 2) * 0.3, up: 0, back: false };
    case "climb.climb":
      return { ahead: 0, up: -2 + 4 * (1 - Math.cos((t / 7) * Math.PI * 2)) / 2, back: false };
    case "balance.balance": {
      // along the beam and back
      const k = (t % 8) / 8;
      return { ahead: k < 0.5 ? -1 + k * 4 : 1 - (k - 0.5) * 4, up: 0, back: k >= 0.5 };
    }
    case "slide.swing": {
      // down, a moment at the bottom, and up again
      const k = Math.max(0, Math.min(1, ((t % 3.4) - 0.5) / 1.1));
      return { ahead: k * k * 1.2, up: -9.2 * k * k, back: false };
    }
    default:
      return still;
  }
}

/** Someone's steps, by how far they've gone (null standing still). */
export const gait = (pace: number, gone: number): { id: MotionId; t: number } | null => (pace === 2 ? { id: "run", t: (gone / 2.3) % 1 } : pace ? { id: "walk", t: (gone / 1.35) % 1 } : null);

/** What someone is doing, for their picture: the motion, and how far through it (0–1; steps by how far they've gone). */
export function motionOf(a: Actor, seconds: number, cycle: (id: MotionId) => number): { id: MotionId; t: number } {
  const steps = gait(a.pace, a.gone);
  if (steps) return steps;
  if (a.use && !(a.hop && a.hop.t < 0.6)) return { id: a.use.motion, t: (a.use.t / cycle(a.use.motion)) % 1 };
  return { id: "stand", t: (seconds / cycle("stand")) % 1 };
}

/** The things people are using, for how they look meanwhile: the act, for how long, and which of their places are taken. */
export function inUse(actors: readonly Actor[]): Map<string, { act: string; t: number; places: number[] }> {
  const m = new Map<string, { act: string; t: number; places: number[] }>();
  for (const a of actors) {
    if (!a.use || (a.hop && a.hop.t < 0.5)) continue;
    const had = m.get(a.use.uid);
    const places = [...(had?.places ?? []), ...(a.use.on?.uid === a.use.uid ? [a.use.on.place] : [])];
    m.set(a.use.uid, had ? { ...had, places } : { act: a.use.act.id, t: a.use.t, places });
  }
  return m;
}

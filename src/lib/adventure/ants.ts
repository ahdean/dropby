/**
 * Ant Hill: a nature training game. Run an ant colony for a season (three
 * minutes). The queen lays eggs while there's food and room; nurses help
 * them hatch. You choose how the colony splits its work: foragers fetch food
 * from the surface, diggers dig new chambers (room for more ants), nurses
 * raise the young, and soldiers guard the entrance from red ant raids. Tap
 * a food pile to send foragers there first. Score: the colony's size, its
 * food, and raiders driven off.
 *
 * This file is the simulation without drawing (components/adventure/AntGame).
 */

export const ANT_W = 600;
export const ANT_H = 400;
/** The ground's surface, where ants walk above ground, and the nest's entrance. */
export const SURFACE = 110;
export const WALK_Y = SURFACE - 6;
export const ENTRANCE = { x: 150, y: SURFACE };
export const SEASON = 180;

export type Role = "forage" | "dig" | "nurse" | "guard";
export const ROLES: { id: Role; name: string; emoji: string; blurb: string }[] = [
  { id: "forage", name: "Foragers", emoji: "🍪", blurb: "Fetch food from the surface." },
  { id: "dig", name: "Diggers", emoji: "⛏️", blurb: "Dig new chambers: room for more ants." },
  { id: "nurse", name: "Nurses", emoji: "🥚", blurb: "Look after the eggs, so they hatch sooner." },
  { id: "guard", name: "Soldiers", emoji: "🛡️", blurb: "Guard the entrance against red ants." },
];

export interface Point {
  x: number;
  y: number;
}

export interface Ant extends Point {
  id: number;
  role: Role;
  hp: number;
  /** Where it's going, one point after another. */
  path: Point[];
  carrying: boolean;
  /** A forager's errand: the food pile it's heading for. */
  pile: number | null;
  /** Fighting this red ant. */
  foe: number | null;
}

export interface RedAnt extends Point {
  id: number;
  hp: number;
  /** Heading for the nest, or home with what it stole. */
  leaving: boolean;
  foe: number | null;
}

export interface FoodPile extends Point {
  id: number;
  amount: number;
  kind: "crumb" | "apple" | "cake";
}

export interface Chamber extends Point {
  rx: number;
  ry: number;
}

export interface Colony {
  t: number;
  ants: Ant[];
  reds: RedAnt[];
  piles: FoodPile[];
  /** When each egg hatches. */
  eggs: number[];
  food: number;
  chambers: Chamber[];
  /** Progress on the chamber being dug (0–1). */
  digging: number;
  /** How the colony splits its work (weights, 0–10 each). */
  split: Record<Role, number>;
  marked: number | null;
  defeated: number;
  nextId: number;
  nextPileAt: number;
  nextRaidAt: number;
  raids: number;
  layAt: number;
  eatAt: number;
  over: boolean;
  /** Something to say for a moment. */
  news: { text: string; until: number } | null;
}

type Random = () => number;
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Where new chambers are dug, in order: further down and out from the entrance. */
const CHAMBER_SPOTS: Chamber[] = [
  { x: 150, y: 175, rx: 34, ry: 16 },
  { x: 255, y: 200, rx: 32, ry: 15 },
  { x: 70, y: 240, rx: 30, ry: 15 },
  { x: 200, y: 270, rx: 34, ry: 15 },
  { x: 330, y: 250, rx: 32, ry: 15 },
  { x: 110, y: 320, rx: 32, ry: 15 },
  { x: 280, y: 330, rx: 34, ry: 15 },
  { x: 420, y: 300, rx: 32, ry: 15 },
  { x: 40, y: 360, rx: 26, ry: 14 },
  { x: 400, y: 365, rx: 34, ry: 14 },
];
/** Ants each chamber has room for. */
export const ROOM = 7;

export const capacity = (c: Colony) => c.chambers.length * ROOM;
export const count = (c: Colony, role: Role) => c.ants.filter((a) => a.role === role).length;

/** The way from the entrance down to a chamber (through the chambers dug before it). */
function tunnelTo(index: number): Point[] {
  const path: Point[] = [{ x: ENTRANCE.x, y: SURFACE + 4 }];
  // Each chamber joins the nearest one dug before it (the first joins the entrance).
  const chain: number[] = [];
  for (let i = index; i > 0; ) {
    chain.unshift(i);
    i = parentOf(i);
  }
  chain.unshift(0);
  for (const i of chain) path.push({ x: CHAMBER_SPOTS[i].x, y: CHAMBER_SPOTS[i].y });
  return path;
}
export function parentOf(i: number): number {
  let best = 0;
  for (let j = 0; j < i; j++) if (dist(CHAMBER_SPOTS[j], CHAMBER_SPOTS[i]) < dist(CHAMBER_SPOTS[best], CHAMBER_SPOTS[i])) best = j;
  return best;
}
/** The tunnels to draw: each chamber to the one it joins (and the first to the entrance). */
export function tunnels(c: Colony): [Point, Point][] {
  return c.chambers.map((ch, i) => [i === 0 ? ENTRANCE : CHAMBER_SPOTS[parentOf(i)], ch]);
}

const home = (c: Colony, random: Random): Point => {
  const i = Math.floor(random() * c.chambers.length);
  const ch = c.chambers[i];
  return { x: ch.x + (random() - 0.5) * ch.rx, y: ch.y + (random() - 0.5) * ch.ry * 0.6 };
};

function newAnt(c: Colony, role: Role, at: Point): Ant {
  return { id: c.nextId++, role, x: at.x, y: at.y, hp: role === "guard" ? 5 : 3, path: [], carrying: false, pile: null, foe: null };
}

export function createColony(): Colony {
  const c: Colony = {
    t: 0,
    ants: [],
    reds: [],
    piles: [],
    eggs: [],
    food: 12,
    chambers: CHAMBER_SPOTS.slice(0, 2),
    digging: 0,
    split: { forage: 5, dig: 2, nurse: 2, guard: 1 },
    marked: null,
    defeated: 0,
    nextId: 1,
    nextPileAt: 0,
    nextRaidAt: 40,
    raids: 0,
    layAt: 2,
    eatAt: 20,
    over: false,
    news: null,
  };
  const roles: Role[] = ["forage", "forage", "forage", "dig", "nurse", "guard"];
  c.ants = roles.map((r, i) => newAnt(c, r, { x: CHAMBER_SPOTS[i % 2].x + (i - 3) * 6, y: CHAMBER_SPOTS[i % 2].y }));
  return c;
}

/** How many ants each role should have, from the split. */
export function wanted(c: Colony): Record<Role, number> {
  const total = c.ants.length;
  const weight = ROLES.reduce((s, r) => s + c.split[r.id], 0) || 1;
  const out = {} as Record<Role, number>;
  let given = 0;
  for (const r of ROLES) {
    out[r.id] = Math.floor((total * c.split[r.id]) / weight);
    given += out[r.id];
  }
  // The ants left over go to the roles with the biggest share.
  const order = [...ROLES].sort((a, b) => c.split[b.id] - c.split[a.id]);
  for (let i = 0; given < total; i++, given++) out[order[i % order.length].id]++;
  return out;
}

export const setSplit = (c: Colony, role: Role, value: number): Colony => ({ ...c, split: { ...c.split, [role]: Math.max(0, Math.min(10, value)) } });

/** Tap a food pile: foragers go there first. */
export const markPile = (c: Colony, id: number | null): Colony => ({ ...c, marked: c.marked === id ? null : id });

function walk(p: Point & { path: Point[] }, speed: number, dt: number) {
  let left = speed * dt;
  while (left > 0 && p.path.length) {
    const target = p.path[0];
    const d = dist(p, target);
    if (d <= left) {
      p.x = target.x;
      p.y = target.y;
      p.path.shift();
      left -= d;
    } else {
      p.x += ((target.x - p.x) / d) * left;
      p.y += ((target.y - p.y) / d) * left;
      left = 0;
    }
  }
}

const say = (c: Colony, text: string) => (c.news = { text, until: c.t + 3 });

/** Move the colony on by dt seconds. */
export function stepColony(prev: Colony, dt: number, random: Random): Colony {
  if (prev.over) return prev;
  // A working copy (the ants are changed in place).
  const c: Colony = { ...prev, ants: prev.ants.map((a) => ({ ...a, path: [...a.path] })), reds: prev.reds.map((r) => ({ ...r })), piles: prev.piles.map((p) => ({ ...p })), eggs: [...prev.eggs] };
  c.t += dt;
  if (c.news && c.t > c.news.until) c.news = null;

  // Food turns up on the surface now and then.
  if (c.t >= c.nextPileAt && c.piles.length < 4) {
    const kind = random() < 0.55 ? "crumb" : random() < 0.7 ? "apple" : "cake";
    c.piles.push({ id: c.nextId++, x: 230 + random() * (ANT_W - 300), y: WALK_Y, amount: kind === "crumb" ? 6 : kind === "apple" ? 12 : 20, kind });
    c.nextPileAt = c.t + 7 + random() * 5;
  }

  // Red ants raid from the right, more each time.
  if (c.t >= c.nextRaidAt) {
    c.raids += 1;
    const n = 1 + c.raids;
    for (let i = 0; i < n; i++) c.reds.push({ id: c.nextId++, x: ANT_W + 10 + i * 14, y: WALK_Y, hp: 3, leaving: false, foe: null });
    c.nextRaidAt = c.t + 30 + random() * 10;
    say(c, `Red ants! A raid of ${n} is coming.`);
  }

  // The queen lays while there's food and room; eggs hatch sooner with nurses.
  if (c.t >= c.layAt) {
    c.layAt = c.t + 3;
    // She keeps the last of the food for the workers.
    if (c.food >= 3 && c.ants.length + c.eggs.length < capacity(c)) {
      c.food -= 1;
      c.eggs.push(c.t + 12 / (1 + count(c, "nurse") * 0.35));
    }
  }
  const hatched = c.eggs.filter((e) => e <= c.t).length;
  if (hatched) {
    c.eggs = c.eggs.filter((e) => e > c.t);
    for (let i = 0; i < hatched; i++) c.ants.push(newAnt(c, "forage", { x: CHAMBER_SPOTS[0].x + (random() - 0.5) * 30, y: CHAMBER_SPOTS[0].y }));
  }

  // Everyone eats a little now and then; without food, ants starve.
  if (c.t >= c.eatAt) {
    c.eatAt = c.t + 20;
    const meal = Math.ceil(c.ants.length / 4);
    if (c.food >= meal) c.food -= meal;
    else {
      const hungry = meal - c.food;
      c.food = 0;
      const starve = Math.min(c.ants.length, Math.ceil(hungry / 2));
      c.ants.splice(c.ants.length - starve, starve);
      if (starve) say(c, `${starve} ant${starve === 1 ? "" : "s"} starved: send out more foragers!`);
    }
  }

  // Jobs: ants without an errand take the roles the split asks for.
  const want = wanted(c);
  for (const r of ROLES) {
    let extra = count(c, r.id) - want[r.id];
    for (const a of c.ants) {
      if (extra <= 0) break;
      if (a.role !== r.id || a.carrying || a.foe !== null) continue;
      const need = ROLES.find((x) => count(c, x.id) < want[x.id]);
      if (!need) break;
      a.role = need.id;
      a.path = [];
      a.pile = null;
      extra--;
    }
  }

  // Digging: the more diggers, the sooner a new chamber.
  const diggers = count(c, "dig");
  if (c.chambers.length < CHAMBER_SPOTS.length && diggers > 0) {
    c.digging += (dt * diggers) / 40;
    if (c.digging >= 1) {
      c.digging = 0;
      c.chambers = [...c.chambers, CHAMBER_SPOTS[c.chambers.length]];
      say(c, `A new chamber! Room for ${capacity(c)} ants.`);
    }
  }

  for (const a of c.ants) {
    if (a.foe !== null) continue;
    const above = a.y < SURFACE;
    if (a.role === "forage") {
      if (a.path.length === 0) {
        if (a.carrying) {
          // Home: the food goes in the store.
          if (!above) {
            a.carrying = false;
            c.food += 1;
          }
        }
        if (!a.carrying) {
          const piles = c.piles.filter((p) => p.amount > 0);
          const pile = piles.find((p) => p.id === c.marked) ?? piles.sort((p, q) => dist(p, ENTRANCE) - dist(q, ENTRANCE))[Math.floor(random() * Math.min(2, piles.length))];
          if (pile && above && dist(a, pile) < 6) {
            pile.amount -= 1;
            a.carrying = true;
            a.path = [{ x: ENTRANCE.x, y: WALK_Y }, ...tunnelTo(1)];
          } else if (pile) {
            a.pile = pile.id;
            a.path = above ? [{ x: pile.x, y: WALK_Y }] : [...tunnelTo(0).reverse(), { x: ENTRANCE.x, y: WALK_Y }, { x: pile.x, y: WALK_Y }];
          } else if (!above) a.path = [home(c, random)];
          else a.path = [{ x: ENTRANCE.x, y: WALK_Y }, ...tunnelTo(0)];
        }
      }
      walk(a, 55, dt);
    } else if (a.role === "guard") {
      // Patrol outside the entrance; go for any red ant close by.
      const red = c.reds.filter((r) => !r.leaving && dist(r, ENTRANCE) < 200).sort((p, q) => dist(p, a) - dist(q, a))[0];
      if (red) a.path = above ? [{ x: red.x, y: WALK_Y }] : [...tunnelTo(0).reverse(), { x: red.x, y: WALK_Y }];
      else if (a.path.length === 0) a.path = above ? [{ x: ENTRANCE.x - 40 + random() * 100, y: WALK_Y }] : [...tunnelTo(0).reverse(), { x: ENTRANCE.x + 20, y: WALK_Y }];
      walk(a, 50, dt);
    } else {
      // Diggers go to where the next chamber will be; nurses stay by the eggs.
      if (a.path.length === 0) {
        const spot = a.role === "dig" && c.chambers.length < CHAMBER_SPOTS.length ? CHAMBER_SPOTS[c.chambers.length] : CHAMBER_SPOTS[0];
        const there = { x: spot.x + (random() - 0.5) * 30, y: spot.y + (random() - 0.5) * 8 };
        a.path = above ? [{ x: ENTRANCE.x, y: WALK_Y }, ...tunnelTo(0), there] : [there];
      }
      walk(a, 35, dt);
    }
  }
  c.piles = c.piles.filter((p) => p.amount > 0);
  if (c.marked !== null && !c.piles.some((p) => p.id === c.marked)) c.marked = null;

  // Red ants march on the nest, fight any ant in the way, steal food and go.
  for (const r of c.reds) {
    const foe = c.ants.find((a) => a.id === r.foe) ?? c.ants.find((a) => a.y < SURFACE + 4 && dist(a, r) < 10);
    if (foe && !r.leaving) {
      r.foe = foe.id;
      foe.foe = r.id;
      // Soldiers bite harder.
      r.hp -= dt * (foe.role === "guard" ? 1.4 : 0.6);
      foe.hp -= dt * 0.9;
      continue;
    }
    r.foe = null;
    const goal = r.leaving ? { x: ANT_W + 30, y: WALK_Y } : { x: ENTRANCE.x, y: WALK_Y };
    const d = dist(r, goal);
    const step = Math.min(d, 42 * dt);
    if (d > 0.5) r.x += ((goal.x - r.x) / d) * step;
    if (!r.leaving && dist(r, goal) < 4) {
      const stolen = Math.min(3, c.food);
      c.food -= stolen;
      r.leaving = true;
      if (stolen) say(c, `A red ant stole ${stolen} food!`);
    }
  }
  for (const r of c.reds) if (r.hp <= 0) c.defeated += 1;
  c.reds = c.reds.filter((r) => r.hp > 0 && r.x < ANT_W + 25);
  const fallen = c.ants.filter((a) => a.hp <= 0).length;
  c.ants = c.ants.filter((a) => a.hp > 0);
  for (const a of c.ants) if (a.foe !== null && !c.reds.some((r) => r.id === a.foe)) a.foe = null;
  if (fallen) say(c, `${fallen} ant${fallen === 1 ? "" : "s"} lost fighting.`);

  if (c.t >= SEASON || (c.ants.length === 0 && c.eggs.length === 0)) c.over = true;
  return c;
}

/** The season's score: every ant, a point for every three food, and two for each raider beaten. */
export const colonyScore = (c: Colony) => c.ants.length + Math.floor(c.food / 3) + c.defeated * 2;

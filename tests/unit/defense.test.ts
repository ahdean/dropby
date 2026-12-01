/**
 * Tower defense (src/lib/adventure/defense.ts).
 */
import { describe, expect, it } from "vitest";
import {
  GOAL,
  MAP,
  MAPS,
  MONSTERS,
  START,
  START_GOLD,
  START_LIVES,
  TOWERS,
  WAYPOINTS,
  build,
  createDefense,
  defenseScore,
  sell,
  startWave,
  step,
  towerStats,
  upgrade,
  upgradeCost,
  waveMonsters,
  wayFrom,
  whyNotBuild,
  type Defense,
  type MonsterKind,
} from "@/lib/adventure/defense";

const run = (d: Defense, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) step(d, 0.05);
  return d;
};
const passes = (route: { x: number; y: number }[], c: { x: number; y: number }) => route.some((r) => r.x === c.x && r.y === c.y);

describe("tower defense", () => {
  it("has a way from the entrance through every waypoint, in order, to the gate", () => {
    expect(MAP.every((row) => row.length === MAP[0].length)).toBe(true);
    const d = createDefense(1);
    expect(d.route[0]).toEqual(START);
    expect(d.route.at(-1)).toEqual(GOAL);
    const at = WAYPOINTS.map((w) => d.route.findIndex((c) => c.x === w.x && c.y === w.y));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("builds on grass with gold, never blocking the way completely, and the monsters go round", () => {
    const d = createDefense(1);
    const before = d.route.length;
    const onRoute = d.route.find((c, i) => i > 4 && MAP[c.y][c.x] === ".")!;
    expect(build(d, "pebble", onRoute.x, onRoute.y)).toBe(true);
    expect(d.gold).toBe(START_GOLD - TOWERS.pebble.cost);
    expect(passes(d.route, onRoute)).toBe(false);
    expect(d.route.length).toBeGreaterThanOrEqual(before);
    expect(whyNotBuild(d, "pebble", 0, 0)).toMatch(/grass/);
    expect(whyNotBuild(d, "pebble", onRoute.x, onRoute.y)).toMatch(/already/);
    // Walling off the entrance is refused.
    const e = createDefense(2);
    e.gold = 999;
    build(e, "pebble", START.x + 1, START.y - 1);
    build(e, "pebble", START.x + 1, START.y + 1);
    expect(whyNotBuild(e, "pebble", START.x + 1, START.y)).toMatch(/block the way/);
  });

  it("sends waves that get tougher, with a boss every fifth; defeated monsters drop gold", () => {
    expect(waveMonsters(1).every((k) => k === "critter")).toBe(true);
    expect(waveMonsters(5)).toContain("boss");
    expect(waveMonsters(6)).toContain("swarm");
    const d = createDefense(3);
    d.gold = 999;
    // A line of arrow towers along the way near the start.
    let built = 0;
    for (const c of d.route.slice(2, 40)) {
      for (const [dx, dy] of [
        [0, -1],
        [0, 1],
      ]) {
        if (built < 8 && build(d, "arrow", c.x + dx, c.y + dy)) built++;
      }
    }
    expect(built).toBe(8);
    startWave(d);
    run(d, 40);
    expect(d.kills).toBe(waveMonsters(1).length);
    expect(d.lives).toBe(START_LIVES);
    expect(d.monsters).toHaveLength(0);
    expect(defenseScore(d).waves).toBe(1);
  });

  it("costs lives for monsters that reach the gate, and ends when they run out", () => {
    const d = createDefense(4);
    startWave(d);
    run(d, 60);
    expect(d.lives).toBe(START_LIVES - waveMonsters(1).length);
    d.lives = 1;
    startWave(d);
    run(d, 60);
    expect(d.over).toBe("lost");
    expect(defenseScore(d).waves).toBe(1);
  });

  it("slows, stuns, burns, splashes and pushes back; raising and selling", () => {
    expect(towerStats({ kind: "frost", level: 3 }).slow!.amount).toBeCloseTo(0.65);
    expect(towerStats({ kind: "arrow", level: 2 }).damage).toBe(12);
    const d = createDefense(5);
    d.gold = 999;
    const spot = d.route.find((c, i) => i > 3 && MAP[c.y - 1]?.[c.x] === ".")!;
    expect(build(d, "frost", spot.x, spot.y - 1)).toBe(true);
    const frost = d.towers[0];
    expect(upgrade(d, frost.id)).toBe(true);
    expect(frost.level).toBe(2);
    expect(frost.spent).toBe(TOWERS.frost.cost + upgradeCost("frost", 2));
    const gold = d.gold;
    expect(sell(d, frost.id)).toBe(true);
    expect(d.gold).toBe(gold + Math.floor(frost.spent * 0.7));
    // A frost tower slows a passing critter.
    build(d, "frost", spot.x, spot.y - 1);
    startWave(d);
    let slowed = false;
    for (let i = 0; i < 400 && !slowed; i++) {
      step(d, 0.05);
      slowed = d.monsters.some((m) => m.slowUntil > d.t);
    }
    expect(slowed).toBe(true);
  });

  it("puts barracks soldiers in the way to hold monsters up", () => {
    const d = createDefense(6);
    d.gold = 999;
    const spot = d.route.find((c, i) => i > 4 && MAP[c.y - 1]?.[c.x] === ".")!;
    expect(build(d, "barracks", spot.x, spot.y - 1)).toBe(true);
    expect(d.soldiers).toHaveLength(2);
    startWave(d);
    let held = false;
    for (let i = 0; i < 600 && !held; i++) {
      step(d, 0.05);
      held = d.monsters.some((m) => m.heldBy !== null);
    }
    expect(held).toBe(true);
  });

  it("has five maps, each with a way through every waypoint, harder and longer as they go", () => {
    expect(MAPS.map((m) => m.id)).toEqual(["meadow", "river", "pass", "marsh", "keep"]);
    for (const [i, m] of MAPS.entries()) {
      expect(m.grid).toHaveLength(MAP.length);
      expect(m.grid.every((row) => row.length === MAP[0].length)).toBe(true);
      expect(m.waypoints.length).toBeGreaterThanOrEqual(3);
      const way = wayFrom(m.start, 0, new Set(), m)!;
      expect(way.at(-1)).toEqual(m.goal);
      for (const w of m.waypoints) expect(passes(way, w)).toBe(true);
      if (i > 0) {
        expect(m.tough).toBeGreaterThan(MAPS[i - 1].tough);
        expect(m.waves).toBeGreaterThanOrEqual(MAPS[i - 1].waves);
      }
      const d = createDefense(1, i);
      expect(d.map).toBe(m);
      expect(d.gold).toBe(m.gold);
    }
    // The new kinds only come on the maps that have them.
    const kinds = (map: number, wave: number) => new Set(waveMonsters(wave, MAPS[map]));
    expect([...kinds(0, 12)].some((k) => ["flyer", "healer", "splitter", "ironclad"].includes(k))).toBe(false);
    expect(kinds(1, 8).has("flyer")).toBe(true);
    expect(kinds(2, 12).has("ironclad")).toBe(true);
    expect(kinds(3, 12).has("healer") && kinds(3, 12).has("splitter")).toBe(true);
    // Tougher monsters on the harder maps.
    const hp = (map: number) => {
      const d = createDefense(1, map);
      startWave(d);
      run(d, 1);
      return d.monsters[0].maxHp;
    };
    expect(hp(4)).toBeGreaterThan(hp(0) * 2);
  });

  /** A defense on a map with one monster of a kind at the entrance (and nothing else coming). */
  const withMonster = (kind: MonsterKind, map = 4) => {
    const d = createDefense(3, map);
    d.gold = 9999;
    d.wave = 1;
    d.queue = [kind];
    d.nextSpawn = 0;
    step(d, 0.05);
    d.queue = [];
    return d;
  };

  it("sends flyers straight over the maze, out of the cannons' and soldiers' reach", () => {
    const d = withMonster("flyer");
    const f = d.monsters[0];
    expect(MONSTERS.flyer.flies).toBe(true);
    // Straight from flag to flag, not along the way round.
    expect(f.path).toEqual(d.map.legs);
    const before = f.path.length;
    // A tower in the walkers' way doesn't change the flyer's.
    const spot = d.route.find((c, i) => i > 3 && d.map.grid[c.y][c.x] === ".")!;
    build(d, "pebble", spot.x, spot.y);
    expect(f.path).toHaveLength(before);
    // A cannon right beside it doesn't fire.
    const e = withMonster("flyer", 1);
    const m = e.monsters[0];
    const near = [...Array(3)].flatMap((_, dy) => [...Array(3)].map((_, dx) => ({ x: Math.floor(m.x) + dx - 1, y: Math.floor(m.y) + dy - 1 }))).find((c) => !whyNotBuild(e, "cannon", c.x, c.y))!;
    build(e, "cannon", near.x, near.y);
    const hpBefore = m.hp;
    step(e, 0.05);
    expect(m.hp).toBe(hpBefore);
  });

  it("heals the monsters round a healer (not itself), bursts splitters, and only big hits get through an ironclad", () => {
    const d = withMonster("healer");
    const h = d.monsters[0];
    d.queue = ["critter"];
    d.nextSpawn = 0;
    step(d, 0.05);
    const c = d.monsters[1];
    c.x = h.x;
    c.y = h.y;
    c.hp = c.maxHp / 2;
    h.hp = h.maxHp / 2;
    step(d, 1);
    expect(c.hp).toBeGreaterThan(c.maxHp / 2);
    expect(h.hp).toBe(h.maxHp / 2);

    const s = withMonster("splitter");
    s.monsters[0].hp = 0.5;
    s.monsters[0].burnUntil = s.t + 5;
    s.monsters[0].burnPerSecond = 50;
    for (let i = 0; i < 5 && s.monsters.some((m) => m.kind === "splitter"); i++) step(s, 0.05);
    expect(s.monsters.filter((m) => m.kind === "swarm")).toHaveLength(2);

    // An arrow barely scratches an ironclad; a ballista goes straight through.
    expect(towerStats({ kind: "ballista", level: 1 }).pierce).toBe(true);
    const shoot = (kind: "arrow" | "ballista") => {
      const e = withMonster("ironclad");
      const m = e.monsters[0];
      const spot = [...Array(5)].flatMap((_, dy) => [...Array(5)].map((_, dx) => ({ x: Math.floor(m.x) + dx - 2, y: Math.floor(m.y) + dy - 2 }))).find((c) => !whyNotBuild(e, kind, c.x, c.y))!;
      build(e, kind, spot.x, spot.y);
      const before = m.hp;
      for (let i = 0; i < 4; i++) step(e, 0.05);
      return before - m.hp;
    };
    expect(shoot("arrow")).toBe(1);
    expect(shoot("ballista")).toBe(TOWERS.ballista.damage);
  });

  it("scores harder maps higher", () => {
    const d = createDefense(1, 2);
    d.wave = d.map.waves;
    d.over = "won";
    expect(defenseScore(d)).toEqual({ waves: 30, score: Math.round((30 + Math.floor(START_LIVES / 4)) * 2) });
  });
});

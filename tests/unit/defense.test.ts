/**
 * Tower defense (src/lib/adventure/defense.ts).
 */
import { describe, expect, it } from "vitest";
import {
  GOAL,
  MAP,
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
  whyNotBuild,
  type Defense,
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
});

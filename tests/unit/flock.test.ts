import { describe, expect, it } from "vitest";
import {
  BASE_GOLD,
  FARMS,
  RELEASE,
  START_GOLD,
  build,
  createFlock,
  flockOdds,
  flockScore,
  open,
  stepFlock,
  wallOf,
  whyNotBuild,
  wolfFits,
  type Flock,
  type FlockInput,
} from "@/lib/adventure/flock";
import { GAMES } from "@/lib/adventure/games";

/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const idle = (): FlockInput => ({ move: null, act: null, farm: "medium" });

/** A cleared meadow with just your sheep and one wolf, both placed by hand. */
function bare(side: "sheep" | "wolf" = "sheep"): Flock {
  const f = createFlock({ sheep: 1, wolves: 1, side, minutes: 3 }, seeded(5));
  f.rock.fill(0);
  return f;
}

/** Put a free farm on a tile, as if a sheep had built it. */
function hay(f: Flock, x: number, y: number) {
  const id = f.nextFarm++;
  f.farms.set(id, { id, kind: "medium", x, y, size: 1, hp: 1, owner: 0 });
  f.farmAt[y * f.w + x] = id;
}

describe("Flock & Fangs", () => {
  it("is a training game", () => {
    expect(GAMES.some((g) => g.id === "flock" && g.name === "Flock & Fangs")).toBe(true);
  });

  it("lets a sheep through a one-tile gap, but not a wolf", () => {
    const f = bare();
    // A wall across x = 20 with a gap one tile wide at y = 10.
    for (let y = 0; y < f.h; y++) if (y !== 10) hay(f, 20, y);
    expect(open(f, 20, 10)).toBe(true);
    expect(wolfFits(f, 20, 9)).toBe(false);
    expect(wolfFits(f, 20, 10)).toBe(false);
    // Your sheep walks through.
    const s = f.sheep[0];
    Object.assign(s, { x: 19, y: 10, px: 19, py: 10, ready: 0 });
    stepFlock(f, 0.4, { ...idle(), move: "right" }, seeded(1));
    expect(s.x).toBeGreaterThanOrEqual(21);
    // Widen it to two and a wolf fits.
    const k = 11 * f.w + 20;
    f.farms.delete(f.farmAt[k]);
    f.farmAt[k] = -1;
    expect(wolfFits(f, 20, 10)).toBe(true);
  });

  it("charges for farms, and the tough ones take more bites", () => {
    const f = bare();
    const s = f.sheep[0];
    Object.assign(s, { x: 10, y: 10, gold: START_GOLD });
    expect(whyNotBuild(f, s, "up", "stone")).toBe(`Needs ${FARMS.stone.cost} gold`);
    expect(build(f, s, "right", "hard")).toBe(true);
    expect(s.gold).toBe(START_GOLD - FARMS.hard.cost);
    // Too soon for another.
    expect(build(f, s, "left", "medium")).toBe(false);
    // A wolf, awake, bites the hedge: two bites to break it.
    f.t = RELEASE + 1;
    const w = f.wolves[0];
    Object.assign(w, { x: 12, y: 9, px: 12, py: 9, ready: 0, nextBite: 0, player: true });
    f.side = "wolf";
    f.sheep[0].player = false;
    stepFlock(f, 0.05, { ...idle(), act: "left" }, seeded(1));
    const hedge = [...f.farms.values()].find((x) => x.kind === "hard")!;
    expect(hedge.hp).toBe(1);
    w.nextBite = 0;
    stepFlock(f, 0.05, { ...idle(), act: "left" }, seeded(1));
    expect(f.farms.has(hedge.id)).toBe(false);
    expect(w.broken).toBe(1);
  });

  it("builds a big barn two tiles by two", () => {
    const f = bare();
    const s = f.sheep[0];
    Object.assign(s, { x: 10, y: 10, gold: 20 });
    expect(build(f, s, "down", "large")).toBe(true);
    for (const [x, y] of [[10, 11], [11, 11], [10, 12], [11, 12]]) expect(open(f, x, y)).toBe(false);
  });

  it("pays for clover, a little all the time and more for each patch", () => {
    const f = bare();
    const s = f.sheep[0];
    Object.assign(s, { x: 10, y: 10 });
    build(f, s, "up", "small");
    const after = s.gold;
    // Hold everyone else still: no wolves awake yet, and your sheep stands where it is.
    stepFlock(f, 5, idle(), seeded(2));
    // dt is taken a second at a time at most.
    for (let i = 0; i < 4; i++) stepFlock(f, 1, idle(), seeded(2));
    expect(s.gold - after).toBeCloseTo((BASE_GOLD + FARMS.small.earns!) * 5, 1);
  });

  it("stings a wolf that breaks brambles", () => {
    const f = bare("wolf");
    const s = f.sheep[0];
    Object.assign(s, { x: 10, y: 10, gold: 20, player: false });
    build(f, s, "right", "thorn");
    f.t = RELEASE + 1;
    const w = f.wolves[0];
    Object.assign(w, { x: 12, y: 9, px: 12, py: 9, ready: 0, nextBite: 0 });
    stepFlock(f, 0.05, { ...idle(), act: "left" }, seeded(1));
    expect(w.stunUntil).toBeGreaterThan(f.t + 1.5);
  });

  it("catches a sheep a wolf runs over, and ends when the flock is gone", () => {
    const f = bare("wolf");
    const s = f.sheep[0];
    s.player = false;
    f.t = RELEASE + 1;
    const w = f.wolves[0];
    Object.assign(s, { x: 14, y: 10, px: 14, py: 10, ready: 99 });
    Object.assign(w, { x: 12, y: 10, px: 12, py: 10, ready: 0 });
    stepFlock(f, 0.05, { ...idle(), move: "right" }, seeded(1));
    expect(s.alive).toBe(false);
    expect(w.caught).toBe(1);
    expect(f.over).toBe(true);
    expect(f.won).toBe(true);
    expect(flockScore(f)).toBeGreaterThan(4);
  });

  it("scores harder setups higher", () => {
    expect(flockOdds("sheep", 10, 4)).toBeCloseTo(1);
    expect(flockOdds("wolf", 10, 4)).toBeCloseTo(1);
    expect(flockOdds("sheep", 6, 6)).toBeGreaterThan(1);
    expect(flockOdds("wolf", 1, 6)).toBeLessThan(0.5);
  });

  it("lets the flock win when time runs out", () => {
    const f = createFlock({ sheep: 3, wolves: 1, side: "sheep", minutes: 1 }, seeded(3));
    // Nobody can reach anyone: rocks all round the wolf.
    const w = f.wolves[0];
    for (let y = w.y - 1; y <= w.y + 2; y++) for (let x = w.x - 1; x <= w.x + 2; x++) if ((x < w.x || x > w.x + 1 || y < w.y || y > w.y + 1) && x >= 0 && y >= 0) f.rock[y * f.w + x] = 1;
    for (let i = 0; i < 70; i++) stepFlock(f, 1, idle(), seeded(i));
    expect(f.over).toBe(true);
    expect(f.won).toBe(true);
    expect(f.sheep.every((s) => s.alive)).toBe(true);
  });

  it("plans two rings round a home with a door in each, never asking a sheep to stand in a corner", () => {
    const f = createFlock({ sheep: 4, wolves: 2, side: "sheep", minutes: 3 }, seeded(9));
    const s = f.sheep[1];
    const spots = wallOf(s);
    expect(spots.filter((p) => p.ring === 2)).toHaveLength(11);
    expect(spots.filter((p) => p.ring === 3)).toHaveLength(19);
    for (const p of spots)
      for (const at of p.from) {
        const dx = Math.abs(at.x - s.home.x);
        const dy = Math.abs(at.y - s.home.y);
        expect(dx === dy && dx >= 2, `${at.x},${at.y}`).toBe(false);
      }
  });

  it("plays a whole round by itself: sheep wall themselves in, wolves hunt", () => {
    const random = seeded(11);
    const f = createFlock({ sheep: 10, wolves: 4, side: "sheep", minutes: 2, watch: true }, random);
    while (f.t < RELEASE) stepFlock(f, 0.05, idle(), random);
    // By the time the wolves wake, every sheep has started its walls.
    expect(f.sheep.every((s) => s.built >= 6)).toBe(true);
    while (!f.over) stepFlock(f, 0.05, idle(), random);
    expect(f.t).toBeLessThanOrEqual(120.05);
    expect(f.wolves.reduce((n, w) => n + w.broken, 0)).toBeGreaterThan(0);
    expect(Number.isFinite(flockScore(f))).toBe(true);
  });
});

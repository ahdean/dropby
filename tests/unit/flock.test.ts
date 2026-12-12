import { describe, expect, it } from "vitest";
import {
  BASE_GOLD,
  FARMS,
  FLOCK_LEVELS,
  FREED_SAFE,
  GROUND,
  HUNTERS,
  MAX_HUNTERS,
  RELEASE,
  ROUND_LENGTH,
  SHOCK_STUN,
  START_GOLD,
  TERRAINS,
  TERRAIN_IDS,
  BUILD_IDS,
  applySnapshot,
  build,
  clearFarm,
  createFlock,
  harderLevel,
  hasWorkshop,
  hunterCounts,
  NUGGET,
  skyFits,
  levelName,
  levelNumber,
  levelOptions,
  levelRound,
  flockOdds,
  flockScore,
  open,
  seaFits,
  snapshotOf,
  stepFlock,
  upgradeFarm,
  wallOf,
  whyNotBuild,
  whyNotUpgrade,
  wolfFits,
  type FarmId,
  type Flock,
  type FlockInput,
  type FlockLevel,
  type Terrain,
} from "@/lib/adventure/flock";
import { cleanRoomCode, newRoomCode, planRound, seeded as roomSeeded, sideIn, type FlockRole } from "@/lib/adventure/flock-room";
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

/** Put a farm on a tile, as if a sheep (the first, unless said) had built it. */
function hay(f: Flock, x: number, y: number, kind: FarmId = "medium", owner = 0) {
  const id = f.nextFarm++;
  const hp = FARMS[kind].hp;
  f.farms.set(id, { id, kind, x, y, size: 1, hp, maxHp: hp, owner, spent: FARMS[kind].cost });
  f.farmAt[y * f.w + x] = id;
  return f.farms.get(id)!;
}

/** Put an animal somewhere, standing still. */
const place = (m: { x: number; y: number; px: number; py: number; ready: number }, x: number, y: number, ready = 0) => Object.assign(m, { x, y, px: x, py: y, ready });

/** A cleared map with a pool (10–19 across, 5–14 down): you're the shark in it; a wolf and a sheep stand well away. */
function pool(): Flock {
  const f = createFlock({ sheep: 1, wolves: 1, sharks: 1, side: "wolf", as: "shark", minutes: 3, terrain: "coast" }, seeded(5));
  f.rock.fill(0);
  f.ground.fill(GROUND.grass);
  for (let y = 5; y < 15; y++)
    for (let x = 10; x < 20; x++) {
      f.ground[y * f.w + x] = GROUND.water;
      f.rock[y * f.w + x] = 1;
    }
  place(f.wolves.find((w) => w.kind === "wolf")!, 40, 30, 999);
  f.sheep[0].player = false;
  f.sheep[0].pilot = null;
  place(f.sheep[0], 40, 5, 999);
  f.sheep[0].buildReady = 999;
  f.t = RELEASE + 1;
  return f;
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

  it("clears your own farm when you tap twice at it, and gives half its cost back", () => {
    const f = bare();
    const s = f.sheep[0];
    Object.assign(s, { x: 10, y: 10, gold: 20 });
    // One tap builds (nothing was there)...
    stepFlock(f, 0.05, { ...idle(), act: "right", farm: "hard" }, seeded(1));
    expect(f.farmAt[10 * f.w + 11]).toBeGreaterThan(0);
    expect(s.gold).toBeCloseTo(20 - FARMS.hard.cost, 0);
    // ...the next tap at it only asks, and a tap soon after clears it.
    stepFlock(f, 0.3, { ...idle(), act: "right" }, seeded(1));
    expect(f.farmAt[10 * f.w + 11]).toBeGreaterThan(0);
    const before = s.gold;
    stepFlock(f, 0.05, { ...idle(), act: "right" }, seeded(1));
    expect(f.farmAt[10 * f.w + 11]).toBe(-1);
    expect(s.gold - before).toBeCloseTo(Math.floor(FARMS.hard.cost / 2), 0);
    // Taps too far apart don't clear.
    build(f, s, "left", "medium");
    f.t += 1;
    stepFlock(f, 0.05, { ...idle(), act: "left" }, seeded(1));
    stepFlock(f, 1, idle(), seeded(1));
    stepFlock(f, 0.05, { ...idle(), act: "left" }, seeded(1));
    expect(f.farmAt[10 * f.w + 9]).toBeGreaterThan(0);
  });

  it("lets your sheep clear another sheep's farm too (half back to whoever built it); the computer's sheep don't", () => {
    const f = createFlock({ sheep: 2, wolves: 1, side: "sheep", minutes: 3 }, seeded(5));
    f.rock.fill(0);
    const [s, other] = f.sheep;
    place(s, 10, 10);
    place(other, 30, 20, 999);
    other.gold = 0;
    hay(f, 10, 9, "hard", 1);
    expect(clearFarm(f, s, "up")).toBe(false);
    stepFlock(f, 0.05, { ...idle(), act: "up" }, seeded(1));
    expect(f.events.at(-1)?.text).toMatch(/Tap again to clear this sheep's farm/);
    stepFlock(f, 0.05, { ...idle(), act: "up" }, seeded(1));
    expect(f.farmAt[9 * f.w + 10]).toBe(-1);
    expect(other.gold).toBeGreaterThanOrEqual(Math.floor(FARMS.hard.cost / 2));
    expect(f.events.at(-1)?.text).toMatch(/Cleared another sheep's hard farm/);
  });

  it("takes a caught sheep's farms away with it", () => {
    const f = createFlock({ sheep: 2, wolves: 1, side: "wolf", minutes: 3 }, seeded(5));
    f.rock.fill(0);
    f.t = RELEASE + 1;
    const [a, b] = f.sheep;
    a.player = b.player = false;
    place(a, 14, 10, 999);
    place(b, 30, 20, 999);
    a.buildReady = b.buildReady = 999;
    hay(f, 20, 5, "stone", 0);
    hay(f, 21, 5, "medium", 0);
    hay(f, 30, 25, "hard", 1);
    place(f.wolves[0], 12, 10);
    stepFlock(f, 0.05, { ...idle(), move: "right" }, seeded(1));
    expect(a.alive).toBe(false);
    expect([...f.farms.values()].map((m) => m.owner)).toEqual([1]);
  });

  it("drags a caught sheep to the wolf's pen, where another sheep can set it free", () => {
    const f = createFlock({ sheep: 2, wolves: 1, side: "sheep", minutes: 3 }, seeded(4));
    f.rock.fill(0);
    f.t = RELEASE + 1;
    const [me, friend] = f.sheep;
    const w = f.wolves[0];
    // A wolf snaps at a sheep right beside it.
    Object.assign(friend, { x: 21, y: 12, px: 21, py: 12, ready: 99 });
    Object.assign(w, { x: 22, y: 12, px: 22, py: 12, ready: 99 });
    stepFlock(f, 0.05, idle(), seeded(1));
    expect(friend.alive).toBe(false);
    expect(friend.x).toBeGreaterThanOrEqual(w.pen.x);
    expect(friend.x).toBeLessThan(w.pen.x + 4);
    expect(friend.y).toBeGreaterThanOrEqual(w.pen.y);
    expect(friend.y).toBeLessThan(w.pen.y + 4);
    expect(f.over).toBe(false);
    // You walk onto it in the pen: it's free (and safe for a moment).
    Object.assign(me, { x: friend.x - 1, y: friend.y, px: friend.x - 1, py: friend.y, ready: 0 });
    if (friend.x === 0) Object.assign(me, { x: friend.x + 1, px: friend.x + 1 });
    stepFlock(f, 0.05, { ...idle(), move: friend.x > me.x ? "right" : "left" }, seeded(1));
    expect(friend.alive).toBe(true);
    expect(friend.safeUntil).toBeCloseTo(f.t + FREED_SAFE, 0);
    expect(me.rescues).toBe(1);
    expect(f.events.some((e) => /set a sheep free/.test(e.text))).toBe(true);
  });

  it("makes every map its own size, and leaves nowhere a wolf can't get at", () => {
    for (const terrain of TERRAIN_IDS)
      for (const seed of [1, 2, 3]) {
        const f = createFlock({ sheep: 10, wolves: 6, side: "sheep", minutes: 3, terrain }, seeded(seed));
        expect([f.w, f.h]).toEqual([TERRAINS[terrain].w, TERRAINS[terrain].h]);
        // Where wolves can stand, walking from the first den.
        const land = new Uint8Array(f.w * f.h);
        const q = [f.wolves[0].y * f.w + f.wolves[0].x];
        land[q[0]] = 1;
        for (let i = 0; i < q.length; i++) {
          const x = q[i] % f.w;
          const y = (q[i] - x) / f.w;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx + 1 >= f.w || ny + 1 >= f.h || land[ny * f.w + nx] || !wolfFits(f, nx, ny)) continue;
            land[ny * f.w + nx] = 1;
            q.push(ny * f.w + nx);
          }
        }
        // Every open tile is somewhere a wolf can stand on or beside.
        for (let y = 0; y < f.h; y++)
          for (let x = 0; x < f.w; x++) {
            if (!open(f, x, y)) continue;
            const near = [[0, 0], [-1, 0], [0, -1], [-1, -1], [1, 0], [1, -1], [-2, 0], [-2, -1], [0, 1], [-1, 1], [0, -2], [-1, -2]].some(([ox, oy]) => {
              const px = x + ox;
              const py = y + oy;
              return px >= 0 && py >= 0 && px + 1 < f.w && py + 1 < f.h && land[py * f.w + px];
            });
            expect(near, `${terrain} ${seed} ${x},${y}`).toBe(true);
          }
        // Every den joins up, and every home stands on dry ground.
        for (const w of f.wolves) expect(land[w.y * f.w + w.x], `${terrain} den`).toBe(1);
        for (const s of f.sheep) expect(f.ground[s.home.y * f.w + s.home.x], `${terrain} home`).toBe(GROUND.grass);
      }
    const count = (terrain: (typeof TERRAIN_IDS)[number], g: number) => createFlock({ sheep: 8, wolves: 4, side: "sheep", minutes: 3, terrain }, seeded(5)).ground.filter((x) => x === g).length;
    expect(count("river", GROUND.water)).toBeGreaterThan(60);
    expect(count("river", GROUND.bridge)).toBeGreaterThan(4);
    expect(count("volcano", GROUND.lava)).toBeGreaterThan(80);
    expect(count("snow", GROUND.slow)).toBeGreaterThan(40);
    expect(count("forest", GROUND.obstacle)).toBeGreaterThan(count("meadow", GROUND.obstacle) * 2);
  });

  it("makes the same map from the same seed", () => {
    const a = createFlock({ sheep: 8, wolves: 4, side: "sheep", minutes: 3, terrain: "river" }, seeded(8));
    const b = createFlock({ sheep: 8, wolves: 4, side: "sheep", minutes: 3, terrain: "river" }, seeded(8));
    expect([...a.ground]).toEqual([...b.ground]);
  });

  it("has nine levels: five with more wolves or fewer sheep, then bears and sharks on new, bigger maps; then two harder rounds of the same", () => {
    expect(FLOCK_LEVELS).toHaveLength(34);
    const area = (t: Terrain) => TERRAINS[t].w * TERRAINS[t].h;
    for (let i = 1; i < 5; i++) {
      const [a, b] = [FLOCK_LEVELS[i - 1], FLOCK_LEVELS[i]];
      expect(b.wolves >= a.wolves && b.sheep <= a.sheep && (b.wolves > a.wolves || b.sheep < a.sheep)).toBe(true);
      expect(area(b.terrain)).toBeGreaterThan(area(a.terrain));
    }
    // From the sixth on: bears or sharks (sharks only at sea), and the last has the worst odds of all.
    const odds = (l: FlockLevel) => (l.wolves + (l.bears ?? 0) * HUNTERS.bear.strength + (l.sharks ?? 0) * HUNTERS.shark.strength + (l.dragons ?? 0) * HUNTERS.dragon.strength) / l.sheep;
    for (let i = 5; i < ROUND_LENGTH; i++) {
      const l = FLOCK_LEVELS[i];
      expect((l.bears ?? 0) + (l.sharks ?? 0)).toBeGreaterThan(0);
      if (l.sharks) expect(TERRAINS[l.terrain].sea).toBe(true);
    }
    // Rounds 2 and 3: the same places, each with worse odds than the round before, at most eight hunters.
    for (let i = ROUND_LENGTH; i < ROUND_LENGTH * 3; i++) {
      const [l, before] = [FLOCK_LEVELS[i], FLOCK_LEVELS[i - ROUND_LENGTH]];
      expect(l.terrain).toBe(before.terrain);
      expect(l.round).toBe(before.round + 1);
      expect(odds(l)).toBeGreaterThan(odds(before));
      expect(l.sheep).toBeLessThan(before.sheep);
      expect(l.wolves + (l.bears ?? 0) + (l.sharks ?? 0)).toBeLessThanOrEqual(MAX_HUNTERS);
    }
    expect([levelName(9), levelNumber(9), levelRound(9)]).toEqual(["Meadow (round 2)", 1, 2]);
    // Round 4: seven new worlds, none used before, with dragons, and harder on average than round 3; its last is the hardest level of all.
    const four = FLOCK_LEVELS.filter((l) => l.round === 4);
    const three = FLOCK_LEVELS.filter((l) => l.round === 3);
    expect(four.map((l) => l.terrain)).toEqual(["clouds", "summit", "rainbow", "goldmtn", "crystal", "moon", "lair"]);
    expect(four.some((l) => (l.dragons ?? 0) > 0)).toBe(true);
    const mean = (ls: FlockLevel[]) => ls.reduce((n, l) => n + odds(l), 0) / ls.length;
    expect(mean(four)).toBeGreaterThan(mean(three));
    for (const l of FLOCK_LEVELS.slice(0, -1)) expect(odds(l)).toBeLessThan(odds(FLOCK_LEVELS[FLOCK_LEVELS.length - 1]));
    expect([levelNumber(27), levelRound(27), levelNumber(33)]).toEqual([1, 4, 7]);
    expect(harderLevel({ terrain: "islands", sheep: 8, wolves: 4, bears: 1, sharks: 2, minutes: 3 }, 3)).toMatchObject({ sheep: 5, wolves: 4, bears: 2, sharks: 2, round: 3 });
    expect(harderLevel(FLOCK_LEVELS[8], 2)).toMatchObject({ sheep: FLOCK_LEVELS[8].sheep - 1, wolves: FLOCK_LEVELS[8].wolves + 1, round: 2 });
    const lastOdds = odds(FLOCK_LEVELS[ROUND_LENGTH - 1]);
    for (const l of FLOCK_LEVELS.slice(0, ROUND_LENGTH - 1)) expect(odds(l)).toBeLessThan(lastOdds);
    for (const t of ["coast", "plains", "islands"] as const) expect(area(t)).toBeGreaterThan(area("volcano"));
    const o = levelOptions(2);
    expect(o).toMatchObject({ side: "sheep", level: 2, terrain: FLOCK_LEVELS[2].terrain, wolves: FLOCK_LEVELS[2].wolves });
    expect(createFlock(o, seeded(1)).level).toBe(2);
    const last = createFlock(levelOptions(8), seeded(1));
    expect(last.wolves.map((w) => w.kind).sort()).toEqual(["bear", "shark", "shark", "wolf", "wolf", "wolf"]);
    expect(createFlock(levelOptions(6), seeded(1)).wolves.filter((w) => w.kind === "shark")).toHaveLength(FLOCK_LEVELS[6].sharks!);
  });

  it("has bears: slower than wolves, but they tear through farms", () => {
    expect(HUNTERS.bear.step).toBeGreaterThan(HUNTERS.wolf.step);
    expect(HUNTERS.bear.damage).toBe(3 * HUNTERS.wolf.damage);
    expect(HUNTERS.bear.bite).toBeLessThan(HUNTERS.wolf.bite / 3 + 0.01);
    const f = createFlock({ sheep: 1, wolves: 0, bears: 1, side: "wolf", as: "bear", minutes: 3 }, seeded(5));
    f.rock.fill(0);
    f.t = RELEASE + 1;
    const bear = f.wolves[0];
    expect(bear).toMatchObject({ kind: "bear", player: true });
    place(f.sheep[0], 40, 28, 999);
    f.sheep[0].buildReady = 999;
    // A hedge takes a wolf two bites; a bear, one.
    place(bear, 10, 10);
    hay(f, 12, 10, "hard");
    stepFlock(f, 0.05, { ...idle(), act: "right" }, seeded(1));
    expect(f.farmAt[10 * f.w + 12]).toBe(-1);
    expect(bear.broken).toBe(1);
    // A stone fold (four bites for a wolf) goes in two, a third of a second apart.
    hay(f, 12, 10, "stone");
    for (let i = 0; i < 15; i++) stepFlock(f, 0.05, { ...idle(), act: "right" }, seeded(2 + i));
    expect(f.farmAt[10 * f.w + 12]).toBe(-1);
    expect(bear.broken).toBe(2);
    const g = bare("wolf");
    g.t = RELEASE + 1;
    place(g.wolves[0], 10, 10);
    place(g.sheep[0], 40, 28, 999);
    const hedge = hay(g, 12, 10, "hard");
    stepFlock(g, 0.05, { ...idle(), act: "right" }, seeded(1));
    expect(hedge.hp).toBe(1);
    // Over two seconds on open grass, the wolf gets further.
    const run = (fl: Flock) => {
      const h = fl.wolves[0];
      place(h, 4, 20);
      for (let i = 0; i < 40; i++) stepFlock(fl, 0.05, { ...idle(), move: "right" }, seeded(i));
      return h.x - 4;
    };
    expect(run(g)).toBeGreaterThan(run(f));
  });

  it("sends the computer's bears after a sheep that camps in one place", () => {
    const f = createFlock({ sheep: 2, wolves: 0, bears: 1, side: "sheep", minutes: 5, watch: true }, seeded(5));
    f.rock.fill(0);
    f.t = RELEASE + 30;
    f.thinkAt = 0;
    const bear = f.wolves[0];
    place(bear, 25, 10);
    const [camper, mover] = f.sheep;
    // The camper is further off (20 steps against 12), but has sat still all along.
    place(camper, 4, 10, 999);
    camper.camp = { x: 4, y: 10, since: 0 };
    place(mover, 38, 10, 999);
    mover.camp = { x: 38, y: 10, since: f.t };
    camper.buildReady = mover.buildReady = 999;
    stepFlock(f, 0.05, idle(), seeded(1));
    expect(bear.x).toBe(24);
  });

  it("keeps a shark in the water, and it catches a sheep right at the water's edge", () => {
    const f = pool();
    const shark = f.wolves.find((w) => w.kind === "shark")!;
    expect(shark.player).toBe(true);
    expect(HUNTERS.shark.reach).toBe(1);
    // At the pool's edge: it won't go ashore.
    place(shark, 18, 8);
    stepFlock(f, 0.05, { ...idle(), move: "right" }, seeded(1));
    expect(shark.x).toBe(18);
    expect(seaFits(f, shark.x, shark.y)).toBe(true);
    // A sheep a step back from the water's edge is safe; at the edge, right beside it, it's caught.
    const s = f.sheep[0];
    place(s, 21, 8, 999);
    stepFlock(f, 0.05, idle(), seeded(2));
    expect(s.alive).toBe(true);
    place(s, 20, 8, 999);
    stepFlock(f, 0.05, idle(), seeded(3));
    expect(s.alive).toBe(false);
    expect(shark.caught).toBe(1);
    // A wolf only catches right beside it.
    const g = bare("wolf");
    g.t = RELEASE + 1;
    place(g.wolves[0], 10, 10);
    g.sheep[0].player = false;
    place(g.sheep[0], 13, 10, 999);
    stepFlock(g, 0.05, idle(), seeded(1));
    expect(g.sheep[0].alive).toBe(true);
  });

  it("stops a shark at a farm built on a bridge (it swims under bare planks)", () => {
    const f = pool();
    const shark = f.wolves.find((w) => w.kind === "shark")!;
    // Planks across the pool, on row 9.
    for (let x = 10; x < 20; x++) {
      f.ground[9 * f.w + x] = GROUND.bridge;
      f.rock[9 * f.w + x] = 0;
    }
    place(shark, 14, 7);
    const farm = hay(f, 15, 9);
    expect(seaFits(f, 14, 8)).toBe(false);
    stepFlock(f, 0.05, { ...idle(), move: "down" }, seeded(1));
    expect(shark.y).toBe(7);
    // With the farm gone, it swims on under the planks.
    f.farms.delete(farm.id);
    f.farmAt[9 * f.w + 15] = -1;
    stepFlock(f, 0.05, { ...idle(), move: "down" }, seeded(2));
    expect(shark.y).toBe(8);
    // The computer's sharks can't get past a bridge lined with farms either.
    const g = pool();
    const s2 = g.wolves.find((w) => w.kind === "shark")!;
    Object.assign(s2, { player: false, pilot: null });
    for (let x = 10; x < 20; x++) {
      g.ground[9 * g.w + x] = GROUND.bridge;
      g.rock[9 * g.w + x] = 0;
      hay(g, x, 9);
    }
    place(s2, 14, 5);
    // A sheep at the water's edge below the bridge.
    place(g.sheep[0], 14, 15, 999);
    for (let i = 0; i < 200; i++) stepFlock(g, 0.05, idle(), seeded(i + 1));
    expect(s2.y).toBeLessThanOrEqual(7);
    expect(g.sheep[0].alive).toBe(true);
  });

  it("has dragons: they fly over rocks, water and open sky (never farms) and their fire burns farms two tiles off", () => {
    const f = createFlock({ sheep: 1, wolves: 0, dragons: 1, side: "wolf", as: "dragon", minutes: 3 }, seeded(5));
    f.rock.fill(0);
    f.ground.fill(GROUND.grass);
    f.t = RELEASE + 1;
    const dragon = f.wolves[0];
    expect(dragon).toMatchObject({ kind: "dragon", player: true });
    place(f.sheep[0], 40, 28, 999);
    f.sheep[0].buildReady = 999;
    // A rock, a pond and a strip of sky in its way: it flies straight over.
    f.ground[10 * f.w + 13] = GROUND.obstacle;
    f.rock[10 * f.w + 13] = 1;
    f.ground[11 * f.w + 15] = GROUND.water;
    f.rock[11 * f.w + 15] = 1;
    f.ground[10 * f.w + 17] = GROUND.void;
    f.rock[10 * f.w + 17] = 1;
    place(dragon, 10, 10);
    for (let i = 0; i < 40; i++) stepFlock(f, 0.05, { ...idle(), move: "right" }, seeded(i + 1));
    expect(dragon.x).toBeGreaterThanOrEqual(18);
    // But a farm stops it, and its fire reaches one two tiles off: a stone fold (4 bites) in one breath.
    const g = createFlock({ sheep: 1, wolves: 0, dragons: 1, side: "wolf", as: "dragon", minutes: 3 }, seeded(5));
    g.rock.fill(0);
    g.t = RELEASE + 1;
    const d2 = g.wolves[0];
    place(g.sheep[0], 40, 28, 999);
    g.sheep[0].buildReady = 999;
    place(d2, 10, 10);
    const stone = hay(g, 13, 10, "stone");
    stepFlock(g, 0.05, { ...idle(), act: "right" }, seeded(1));
    expect(g.farmAt[10 * g.w + 13]).toBe(-1);
    expect(stone.hp).toBe(0);
    hay(g, 12, 10, "hard");
    expect(skyFits(g, 11, 10)).toBe(false);
    stepFlock(g, 0.05, { ...idle(), move: "right" }, seeded(2));
    expect(d2.x).toBe(10);
    expect(HUNTERS.dragon.strength).toBeGreaterThan(HUNTERS.bear.strength);
  });

  it("gives a sheep 5 gold for stepping on a gold nugget, once, and tells the other screens", () => {
    const f = bare();
    const s = f.sheep[0];
    place(s, 10, 10);
    f.ground[10 * f.w + 11] = GROUND.gold;
    const before = s.gold;
    stepFlock(f, 0.05, { ...idle(), move: "right" }, seeded(1));
    expect(s.x).toBe(11);
    expect(s.gold - before).toBeGreaterThanOrEqual(NUGGET);
    expect(f.ground[10 * f.w + 11]).toBe(GROUND.grass);
    expect(f.picked).toEqual([10 * f.w + 11]);
    // A guest's copy of the map gets the nugget taken away too.
    const guest = bare();
    guest.ground[10 * guest.w + 11] = GROUND.gold;
    applySnapshot(guest, snapshotOf(f, true));
    expect(guest.ground[10 * guest.w + 11]).toBe(GROUND.grass);
    // Gold Mountain and the Dragon's Lair have plenty of them.
    for (const terrain of ["goldmtn", "lair"] as const) expect(createFlock({ sheep: 6, wolves: 4, side: "sheep", minutes: 3, terrain }, seeded(3)).ground.filter((g) => g === GROUND.gold).length, terrain).toBeGreaterThan(20);
  });

  it("counts the hunters: no sharks without water, eight at most, always one on land", () => {
    expect(hunterCounts({ wolves: 2, sharks: 3, terrain: "meadow" })).toEqual({ wolf: 2, bear: 0, shark: 0, dragon: 0 });
    expect(hunterCounts({ wolves: 0, sharks: 3, terrain: "coast" })).toEqual({ wolf: 1, bear: 0, shark: 3, dragon: 0 });
    expect(hunterCounts({ wolves: 6, bears: 4, sharks: 4, terrain: "islands" })).toEqual({ wolf: 6, bear: 2, shark: 0, dragon: 0 });
    expect(hunterCounts({ wolves: 0, terrain: "meadow" })).toEqual({ wolf: 1, bear: 0, shark: 0, dragon: 0 });
    // Dragons go after the sharks and bears when there are too many, and count as getting inland.
    expect(hunterCounts({ wolves: 4, bears: 2, dragons: 4, terrain: "lair" })).toEqual({ wolf: 4, bear: 0, shark: 0, dragon: 4 });
    expect(hunterCounts({ wolves: 0, sharks: 2, dragons: 1, terrain: "coast" })).toEqual({ wolf: 0, bear: 0, shark: 2, dragon: 1 });
  });

  it("puts sharks in the sea, with room to swim, on every map with water", () => {
    for (const terrain of TERRAIN_IDS.filter((t) => TERRAINS[t].sea))
      for (const seed of [1, 2]) {
        const f = createFlock({ sheep: 8, wolves: 2, sharks: 3, side: "sheep", minutes: 3, terrain }, seeded(seed));
        const sharks = f.wolves.filter((w) => w.kind === "shark");
        expect(sharks, terrain).toHaveLength(3);
        for (const w of sharks) {
          expect(seaFits(f, w.x, w.y), terrain).toBe(true);
          // Where it can swim from there.
          const seen = new Set([w.y * f.w + w.x]);
          const q = [[w.x, w.y]];
          for (let i = 0; i < q.length && seen.size < 200; i++)
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const [x, y] = [q[i][0] + dx, q[i][1] + dy];
              if (seen.has(y * f.w + x) || !seaFits(f, x, y)) continue;
              seen.add(y * f.w + x);
              q.push([x, y]);
            }
          expect(seen.size, terrain).toBeGreaterThanOrEqual(50);
        }
      }
  });

  it("joins every island to every other with plank walks three wide, never blocked, for sheep and hunters alike", () => {
    // The islands' middles, as fractions of the map (as in the engine).
    const middles = [[0.13, 0.18], [0.87, 0.82], [0.87, 0.18], [0.13, 0.82], [0.5, 0.14], [0.5, 0.86], [0.11, 0.5], [0.89, 0.5], [0.5, 0.5]];
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const f = createFlock({ sheep: 8, wolves: 4, bears: 1, sharks: 2, side: "sheep", minutes: 3, terrain: "islands" }, seeded(seed));
      // Where a sheep can walk, and where a land hunter can stand, from the middle island.
      const walk = (fits: (x: number, y: number) => boolean) => {
        const seen = new Uint8Array(f.w * f.h);
        const start = [Math.floor(f.w / 2), Math.floor(f.h / 2)];
        const q = [start];
        seen[start[1] * f.w + start[0]] = 1;
        for (let i = 0; i < q.length; i++)
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const [x, y] = [q[i][0] + dx, q[i][1] + dy];
            if (x < 0 || y < 0 || x >= f.w || y >= f.h || seen[y * f.w + x] || !fits(x, y)) continue;
            seen[y * f.w + x] = 1;
            q.push([x, y]);
          }
        return seen;
      };
      const sheep = walk((x, y) => open(f, x, y));
      const hunters = walk((x, y) => wolfFits(f, x, y));
      for (const [mx, my] of middles) {
        const near = (seen: Uint8Array) => {
          for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (seen[(Math.round(my * f.h) + dy) * f.w + Math.round(mx * f.w) + dx]) return true;
          return false;
        };
        expect(near(sheep), `sheep, seed ${seed}, island ${mx},${my}`).toBe(true);
        expect(near(hunters), `hunters, seed ${seed}, island ${mx},${my}`).toBe(true);
      }
    }
  });

  it("plays a round on the islands by itself, sharks staying in the water", () => {
    const f = createFlock({ ...levelOptions(8), watch: true }, seeded(11));
    for (let i = 0; i < 1200 && !f.over; i++) {
      stepFlock(f, 0.05, idle(), seeded(i));
      for (const w of f.wolves) if (w.kind === "shark") expect(seaFits(f, w.x, w.y)).toBe(true);
    }
    expect(f.wolves.reduce((n, w) => n + w.caught, 0) + f.sheep.filter((s) => s.alive).length).toBeGreaterThan(0);
  });

  it("opens upgrades with a workshop, and upgrades each farm into the next kind along its line", () => {
    expect(BUILD_IDS).toEqual(["medium", "small", "hard", "thorn", "stone", "large", "workshop", "upgrade"]);
    const f = bare();
    const s = f.sheep[0];
    place(s, 10, 10);
    s.gold = 200;
    const go = (dir: "up" | "down" | "left" | "right", kind: FarmId) => {
      s.buildReady = 0;
      return build(f, s, dir, kind);
    };
    expect(go("right", "medium")).toBe(true);
    const farm = f.farms.get(f.farmAt[10 * f.w + 11])!;
    expect(whyNotUpgrade(f, s, "right")).toMatch(/workshop first/);
    expect(go("down", "workshop")).toBe(true);
    expect(hasWorkshop(f, s)).toBe(true);
    expect(whyNotUpgrade(f, s, "left")).toMatch(/one of your farms/);
    // Hay → hedge → stone → fortress, and no further.
    for (const [kind, hp] of [["hard", 2], ["stone", 4], ["fortress", 8]] as const) {
      s.buildReady = 0;
      expect(upgradeFarm(f, s, "right")).toBe(true);
      expect([farm.kind, farm.hp, farm.maxHp]).toEqual([kind, hp, hp]);
    }
    expect(whyNotUpgrade(f, s, "right")).toMatch(/can't be upgraded/);
    expect(s.gold).toBe(200 - FARMS.workshop.cost - FARMS.medium.upgrade!.cost - FARMS.hard.upgrade!.cost - FARMS.stone.upgrade!.cost);
    expect(whyNotBuild(f, s, "up", "fortress")).toMatch(/made by upgrading/);
    // Thorns → an electric fence; clover → a gold mine.
    expect(go("up", "thorn")).toBe(true);
    s.buildReady = 0;
    expect(upgradeFarm(f, s, "up")).toBe(true);
    const fence = f.farms.get(f.farmAt[9 * f.w + 10])!;
    expect([fence.kind, fence.hp]).toEqual(["electric", FARMS.electric.hp]);
    expect(go("left", "small")).toBe(true);
    s.buildReady = 0;
    s.gold = 10;
    expect(whyNotUpgrade(f, s, "left")).toMatch(/Needs 40 gold/);
    s.gold = 100;
    expect(upgradeFarm(f, s, "left")).toBe(true);
    expect(f.farms.get(f.farmAt[10 * f.w + 9])!.kind).toBe("goldmine");
    const before = s.gold;
    stepFlock(f, 1, idle(), seeded(1));
    expect(s.gold - before).toBeCloseTo(BASE_GOLD + FARMS.goldmine.earns!, 5);
    // Not another sheep's farm.
    fence.owner = 1;
    expect(whyNotUpgrade(f, s, "up")).toMatch(/another sheep/);
    fence.owner = 0;
    // A bite at the electric fence stuns the biter.
    f.t = RELEASE + 1;
    const w = f.wolves[0];
    place(w, 10, 7);
    Object.assign(w, { player: true, pilot: "w" });
    stepFlock(f, 0.05, { me: idle(), w: { ...idle(), act: "down" } }, seeded(2));
    expect(fence.hp).toBe(FARMS.electric.hp - 1);
    expect(w.stunUntil).toBeGreaterThan(f.t + SHOCK_STUN - 0.2);
    expect(s.alive).toBe(true);
    // With the workshop gone, upgrades close again.
    s.buildReady = 0;
    expect(clearFarm(f, s, "down")).toBe(true);
    expect(go("down", "medium")).toBe(true);
    expect(whyNotUpgrade(f, s, "down")).toMatch(/workshop first/);
  });

  it("upgrades the farm you face with one press when Upgrade is picked", () => {
    const f = bare();
    const s = f.sheep[0];
    place(s, 10, 10);
    s.gold = 100;
    build(f, s, "down", "workshop");
    f.t += 1;
    stepFlock(f, 0.05, { ...idle(), act: "up" }, seeded(1));
    const farm = f.farms.get(f.farmAt[9 * f.w + 10])!;
    expect(farm.kind).toBe("medium");
    f.t += 1;
    stepFlock(f, 0.05, { ...idle(), act: "up", farm: "upgrade" }, seeded(2));
    expect(farm.kind).toBe("hard");
    expect(f.farms.size).toBe(2);
    expect(f.events.at(-1)?.text).toMatch(/Now a hard farm/);
  });

  it("sends a round from the host's screen to the others", () => {
    const opts = { sheep: 6, wolves: 2, bears: 1, sharks: 1, minutes: 3, terrain: "coast" as const, pilots: { s0: "ann", h1: "bob" } };
    const host = createFlock({ ...opts, side: "sheep" }, seeded(4));
    const guest = createFlock({ ...opts, side: "wolf" }, seeded(4));
    expect([...guest.ground]).toEqual([...host.ground]);
    expect(host.sheep[0]).toMatchObject({ pilot: "ann", player: true });
    expect(host.wolves[1]).toMatchObject({ pilot: "bob", player: true });
    expect(host.sheep[1].player).toBe(false);
    for (let i = 0; i < 500; i++) stepFlock(host, 0.05, { ann: idle(), bob: idle() }, seeded(i));
    expect(host.farms.size).toBeGreaterThan(0);
    applySnapshot(guest, JSON.parse(JSON.stringify(snapshotOf(host, true))));
    expect(guest.t).toBeCloseTo(host.t, 1);
    expect(guest.sheep.map((s) => [s.x, s.y, s.alive, s.built])).toEqual(host.sheep.map((s) => [s.x, s.y, s.alive, s.built]));
    expect(guest.wolves.map((w) => [w.x, w.y, w.caught])).toEqual(host.wolves.map((w) => [w.x, w.y, w.caught]));
    expect([...guest.farmAt]).toEqual([...host.farmAt]);
    expect([...guest.farms.values()]).toEqual([...host.farms.values()]);
    expect(Math.abs(flockScore(guest, "bob") - flockScore(host, "bob"))).toBeLessThanOrEqual(1);
    // Without the farms, the guest keeps the ones it has.
    applySnapshot(guest, snapshotOf(host, false));
    expect(guest.farms.size).toBe(host.farms.size);
  });

  it("plans an online round: everyone plays what they picked, the computer the rest", () => {
    const people: { id: string; name: string; role: FlockRole }[] = [
      { id: "a", name: "Ann", role: "sheep" },
      { id: "b", name: "Bo", role: "bear" },
      { id: "c", name: "Cy", role: "shark" },
      { id: "d", name: "Di", role: "sheep" },
    ];
    const setup = { sheep: 1, wolves: 2, bears: 0, sharks: 0, minutes: 3, terrain: "coast" as const };
    const g = planRound(people, setup, 42, 1);
    expect(g.options).toMatchObject({ sheep: 2, wolves: 2, bears: 1, sharks: 1, terrain: "coast", level: null });
    expect(g.options.pilots).toEqual({ s0: "a", s1: "d", h2: "b", h3: "c" });
    expect(g.names).toMatchObject({ a: "Ann", b: "Bo" });
    expect([sideIn(g, "a"), sideIn(g, "c"), sideIn(g, "zz")]).toEqual(["sheep", "wolf", null]);
    const f = createFlock({ ...g.options, side: "wolf" }, roomSeeded(g.seed));
    expect(f.wolves[2]).toMatchObject({ kind: "bear", pilot: "b" });
    expect(f.wolves[3]).toMatchObject({ kind: "shark", pilot: "c" });
    // No water: whoever wanted a shark plays a wolf.
    const dry = planRound(people, { ...setup, terrain: "meadow" }, 1, 2);
    expect(dry.options).toMatchObject({ wolves: 2, bears: 1, sharks: 0 });
    expect(dry.options.pilots).toEqual({ s0: "a", s1: "d", h0: "c", h2: "b" });
    // Eight hunters at most, keeping everyone's.
    const many = planRound(people, { ...setup, wolves: 8, bears: 4, sharks: 4, terrain: "islands" }, 1, 3);
    expect(many.options).toMatchObject({ wolves: 6, bears: 1, sharks: 1 });
    expect(hunterCounts(many.options)).toEqual({ wolf: 6, bear: 1, shark: 1, dragon: 0 });
    // Codes, and the same numbers from the same seed.
    expect(cleanRoomCode(" ab-cd ")).toBe("ABCD");
    expect(cleanRoomCode("abc")).toBeNull();
    expect(newRoomCode()).toMatch(/^[A-HJ-NP-Z]{4}$/);
    const [r1, r2] = [roomSeeded(7), roomSeeded(7)];
    expect([r1(), r1(), r1()]).toEqual([r2(), r2(), r2()]);
  });
});

import { ART, COLOURS, DRAGON_FLAP, asleepOf } from "@/components/adventure/flock-draw";

describe("the hunters' pictures", () => {
  it("are square, every dot has a colour (awake or asleep), and the dragon flaps its wings", () => {
    for (const kind of Object.keys(ART) as (keyof typeof ART)[]) {
      const frames = kind === "dragon" ? [ART[kind], DRAGON_FLAP] : [ART[kind]];
      for (const art of frames) {
        // 16 dots across at two pixels a dot, or 32 at one: either way, 32 pixels.
        expect([16, 32], kind).toContain(art.length);
        for (const row of art) {
          expect(row, kind).toHaveLength(art.length);
          for (const ch of row.replace(/\./g, "")) {
            expect(COLOURS[kind][ch], `${kind} '${ch}'`).toBeTruthy();
            expect(asleepOf(COLOURS[kind], kind)[ch], `${kind} asleep '${ch}'`).toBeTruthy();
          }
        }
      }
    }
    // The dragon is drawn in twice the detail of the others, wings spread nearly edge to edge, and drawn in on the other beat.
    expect(ART.dragon).toHaveLength(32);
    expect(DRAGON_FLAP).toHaveLength(32);
    const span = (art: string[]) =>
      Math.max(
        ...art.map((r) => {
          const filled = [...r].flatMap((ch, x) => (ch === "." ? [] : [x]));
          return filled.length ? filled[filled.length - 1] - filled[0] + 1 : 0;
        }),
      );
    expect(span(ART.dragon)).toBeGreaterThanOrEqual(30);
    expect(span(DRAGON_FLAP)).toBeLessThan(span(ART.dragon));
  });
});

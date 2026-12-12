/**
 * The newer training games' rules: Number Crunch, Lake Life, The Long Road,
 * Siege Smash and Ant Hill.
 */
import { describe, expect, it } from "vitest";
import { randomFrom } from "@/lib/adventure/arena";
import { CRUNCH_COLS, CRUNCH_LIVES, CRUNCH_ROWS, cellAt, createCrunch, gobble, goodLeft, move, newLevel, tick } from "@/lib/adventure/crunch";

describe("Number Crunch", () => {
  it("deals grids where a third to a half of the numbers fit the rule, and each says why", () => {
    const random = randomFrom(9);
    for (let level = 1; level <= 8; level++) {
      for (let i = 0; i < 10; i++) {
        const { rule, cells } = newLevel(level, random);
        expect(cells).toHaveLength(CRUNCH_COLS * CRUNCH_ROWS);
        const good = cells.filter((c) => c.good).length;
        expect(good, rule).toBeGreaterThanOrEqual(10);
        expect(good, rule).toBeLessThanOrEqual(14);
        for (const c of cells) expect(c.why.length, `${rule}: ${c.label}`).toBeGreaterThan(2);
      }
    }
    // The rules' answers are right.
    const evens = newLevel(1, randomFrom(1));
    if (evens.rule === "Even numbers") for (const c of evens.cells) expect(Number(c.label) % 2 === 0).toBe(c.good);
  });

  it("scores right gobbles, costs a life for wrong ones, and goes up a level when the grid is clear", () => {
    const random = randomFrom(3);
    let c = createCrunch(random);
    expect(c.lives).toBe(CRUNCH_LIVES);
    // Walk to a wrong number and gobble it.
    const wrong = c.cells.findIndex((x) => !x.good);
    c = { ...c, x: wrong % CRUNCH_COLS, y: Math.floor(wrong / CRUNCH_COLS) };
    c = gobble(c, random);
    expect(c.lives).toBe(CRUNCH_LIVES - 1);
    expect(c.message?.good).toBe(false);
    // Gobble every right one.
    c.cells.forEach((cell, i) => {
      if (!cell.good || cell.eaten) return;
      c = gobble({ ...c, x: i % CRUNCH_COLS, y: Math.floor(i / CRUNCH_COLS) }, random);
    });
    expect(c.level).toBe(2);
    expect(c.score).toBeGreaterThanOrEqual(12); // each right one, and a bonus
    expect(goodLeft(c)).toBeGreaterThan(0);
    // Walls stop you.
    expect(move({ ...c, x: 0, y: 0 }, -1, 0)).toMatchObject({ x: 0, y: 0 });
    expect(cellAt(c, 0, 0)).toBe(c.cells[0]);
  });

  it("sends out Grumbles that cost a life when they reach you, then a moment to get away", () => {
    const random = randomFrom(5);
    let c = createCrunch(random, 3);
    for (let i = 0; i < 200 && c.grumbles.length === 0; i++) c = tick(c, 0.1, random);
    expect(c.grumbles.length).toBeGreaterThan(0);
    const g = c.grumbles[0];
    c = move({ ...c, x: g.x, y: g.y }, 0, 0);
    expect(c.lives).toBe(CRUNCH_LIVES - 1);
    expect(c.safeUntil).toBeGreaterThan(c.t);
    // Lives run out: the game is over.
    expect(gobble({ ...c, lives: 1, cells: c.cells.map((x) => ({ ...x, good: false, eaten: false })) }, random).over).toBe(true);
  });
});

import { ENCOUNTERS, HABITATS, WILD_LIVES, createWild, decide, isGroup, moveOn as carryOn, nextThing, rightChoice, type HabitatId } from "@/lib/adventure/wild";
import { SCENE_H, SCENE_W, paintBackdrop, paintMotion } from "@/components/adventure/wild-scene";

describe("Wild Life", () => {
  const habitats = Object.keys(HABITATS) as HabitatId[];

  it("has six real habitats, then six wilder ones (round 2), each with animals that have food and dangers", () => {
    expect(habitats).toEqual(["lake", "jungle", "mountains", "plains", "ice", "desert", "reef", "packs", "bugs", "lostworld", "rivals", "myth"]);
    expect(habitats.filter((h) => HABITATS[h].round === 2)).toEqual(["reef", "packs", "bugs", "lostworld", "rivals", "myth"]);
    for (const h of habitats) {
      const hab = HABITATS[h];
      if (hab.round === 2) expect(hab.animals.length, h).toBeGreaterThanOrEqual(4);
      else expect(hab.animals, h).toHaveLength(4);
      const ids = Object.keys(hab.things);
      expect(ids.length, h).toBeGreaterThanOrEqual(17);
      for (const a of hab.animals) {
        expect(ids.filter((t) => t !== a.id && rightChoice(h, a.id, t) === "eat").length, `${h} ${a.id} food`).toBeGreaterThanOrEqual(4);
        expect(ids.filter((t) => t !== a.id && rightChoice(h, a.id, t) === "flee").length, `${h} ${a.id} dangers`).toBeGreaterThanOrEqual(1);
      }
      // Everything named in a food chain is one of the habitat's animals.
      for (const [id, th] of Object.entries(hab.things)) {
        for (const a of [...th.food, ...(th.hunts === "all" ? [] : th.hunts)]) expect(hab.animals.some((x) => x.id === a), `${h}: ${id} → ${a}`).toBe(true);
        expect(th.fact.length, `${h}: ${id}`).toBeGreaterThan(30);
      }
    }
  });

  it("has groups, unlikely rivals, prehistory and myth in round 2, with food chains that make sense", () => {
    // Groups you play as.
    expect(HABITATS.reef.animals.map((a) => a.id)).toContain("sardines");
    expect(HABITATS.bugs.animals.map((a) => a.id)).toEqual(expect.arrayContaining(["honeybees", "armyants", "locusts"]));
    expect(rightChoice("reef", "sardines", "dolphins")).toBe("flee");
    expect(rightChoice("reef", "octopus", "crab")).toBe("eat");
    expect(rightChoice("reef", "mantisshrimp", "octopus")).toBe("flee");
    expect(rightChoice("reef", "turtle", "plastic")).toBe("ignore"); // a bag, not a jellyfish
    expect(rightChoice("packs", "wolfpack", "bison")).toBe("eat");
    expect(rightChoice("packs", "ravens", "wolfpack")).toBe("ignore"); // ravens follow wolves
    expect(rightChoice("packs", "beavers", "otter")).toBe("flee");
    expect(rightChoice("bugs", "honeybees", "hornet")).toBe("flee");
    expect(rightChoice("bugs", "mantis", "honeybees")).toBe("eat");
    expect(rightChoice("bugs", "bombardier", "toad")).toBe("flee");
    // Animals that would never meet.
    expect(rightChoice("lostworld", "triceratops", "trex")).toBe("flee");
    expect(rightChoice("lostworld", "mammoth", "trex")).toBe("flee");
    expect(rightChoice("lostworld", "smilodon", "calf")).toBe("eat");
    expect(rightChoice("rivals", "penguins", "polarbear")).toBe("flee");
    expect(rightChoice("rivals", "honeybadger", "cobra")).toBe("eat");
    expect(rightChoice("rivals", "komodo", "bigkomodo")).toBe("flee");
    // Myth.
    expect(rightChoice("myth", "phoenix", "frankincense")).toBe("eat");
    expect(rightChoice("myth", "pixies", "goblins")).toBe("flee");
    expect(rightChoice("myth", "griffin", "horse")).toBe("eat");
    expect(rightChoice("myth", "kraken", "basilisk")).toBe("flee");
    // A whole round can be played in each.
    for (const h of habitats.filter((id) => HABITATS[id].round === 2))
      for (const a of HABITATS[h].animals) {
        let seed = 7;
        const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        let w = createWild(h, a.id, rand);
        for (let i = 0; i < ENCOUNTERS * 2 && !w.over; i++) w = w.last ? carryOn(w, rand) : decide(w, rightChoice(h, a.id, w.thing));
        expect(w.survived, `${h} ${a.id}`).toBe(true);
      }
  });

  it("follows real food chains", () => {
    expect(rightChoice("lake", "minnow", "dragonfly")).toBe("flee"); // dragonfly nymphs eat tiny fish
    expect(rightChoice("lake", "pike", "heron")).toBe("ignore"); // too big for a heron
    expect(rightChoice("jungle", "capuchin", "dartfrog")).toBe("ignore"); // poisonous
    expect(rightChoice("jungle", "dartfrog", "firesnake")).toBe("flee"); // resistant to the poison
    expect(rightChoice("jungle", "jaguar", "caiman")).toBe("eat");
    expect(rightChoice("mountains", "cougar", "wolves")).toBe("flee");
    expect(rightChoice("mountains", "goat", "lichen")).toBe("eat");
    expect(rightChoice("plains", "meerkat", "scorpion")).toBe("eat");
    expect(rightChoice("plains", "cheetah", "zebra")).toBe("ignore"); // too big
    expect(rightChoice("plains", "cheetah", "lion")).toBe("flee");
    expect(rightChoice("ice", "fox", "leftovers")).toBe("eat"); // foxes follow polar bears
    expect(rightChoice("ice", "seal", "orca")).toBe("flee");
    expect(rightChoice("desert", "roadrunner", "rattlesnake")).toBe("eat");
    expect(rightChoice("desert", "kangaroorat", "rattlesnake")).toBe("flee");
    for (const h of habitats) for (const a of HABITATS[h].animals) for (const fire of ["fire", "flood", "rockslide"]) if (HABITATS[h].things[fire]) expect(rightChoice(h, a.id, fire)).toBe("flee");
  });

  it("feeds you for eating food, costs a life for meeting a hunter or eating poison, and ends after twenty", () => {
    const random = randomFrom(8);
    let w = { ...createWild("lake", "bluegill", random), thing: "snail" };
    w = decide(w, "eat");
    expect(w.last).toMatchObject({ right: true, lost: false });
    expect(w.energy).toBe(9); // 6, −1 for the time, +4 for the snail
    expect(w.score).toBe(1);
    expect(decide(w, "flee")).toBe(w); // one choice per encounter
    w = { ...carryOn(w, random), thing: "bass" };
    w = decide(w, "ignore");
    expect(w.lives).toBe(WILD_LIVES - 1);
    expect(w.last?.text).toMatch(/^A bass caught you!/);
    let j = { ...createWild("jungle", "capuchin", random), thing: "dartfrog" };
    j = decide(j, "eat");
    expect(j.last?.text).toMatch(/^Poisoned!/);
    expect(j.lives).toBe(WILD_LIVES - 1);
    let d = { ...createWild("desert", "tortoise", random), thing: "flood" };
    d = decide(d, "flee");
    expect(d.last?.text).toMatch(/^Out of the way!/);
    // Twenty encounters survived: a bonus.
    for (const h of habitats) {
      const animal = HABITATS[h].animals[3].id;
      let safe = createWild(h, animal, random);
      for (let i = 0; i < ENCOUNTERS; i++) {
        expect(safe.thing).not.toBe(animal); // nobody meets itself
        safe = decide({ ...safe, energy: 10 }, rightChoice(h, animal, safe.thing));
        safe = carryOn(safe, random);
      }
      expect(safe.over && safe.survived, h).toBe(true);
      expect(safe.score).toBeGreaterThanOrEqual(ENCOUNTERS + 5);
    }
    // Encounters mix food, danger and the rest.
    const seen = new Set(Array.from({ length: 200 }, () => rightChoice("plains", "meerkat", nextThing("plains", "meerkat", random))));
    expect([...seen].sort()).toEqual(["eat", "flee", "ignore"]);
  });
});

import { JOURNEYS, buy, choose, createTrail, forage, moveOn, rest, setRations, trailScore, travel, type JourneyId } from "@/lib/adventure/trail";

describe("The Long Road", () => {
  it("has three journeys with landmarks in order, from start to end, each with a fact", () => {
    for (const j of Object.values(JOURNEYS)) {
      expect(j.landmarks[0].at).toBe(0);
      expect(j.landmarks.at(-1)!.at).toBe(j.total);
      for (let i = 1; i < j.landmarks.length; i++) expect(j.landmarks[i].at).toBeGreaterThan(j.landmarks[i - 1].at);
      for (const m of j.landmarks) expect(m.fact.length).toBeGreaterThan(40);
      expect(j.events.length).toBeGreaterThanOrEqual(6);
      for (const e of j.events) expect(e.choices.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("can be travelled end to end by a careful player, stopping at every landmark", () => {
    for (const id of Object.keys(JOURNEYS) as JourneyId[]) {
      const random = randomFrom(id.length * 7);
      let t = moveOn(createTrail(id));
      let landmarks = 0;
      for (let turn = 0; turn < 400 && !t.over; turn++) {
        if (t.landmark) {
          landmarks++;
          // Stock up where you can.
          while (t.food < 40 && buy(t, 10) !== t) t = buy(t, 10);
          t = moveOn(t);
        } else if (t.event) t = choose(t, 0, random);
        else if (t.health < 50) t = rest(t);
        else if ((t.food < 12 || (JOURNEYS[id].water && id === "silk" && t.water < 12)) && JOURNEYS[id].forage.max > 0) t = forage(t, random);
        else t = travel(t, random);
      }
      expect(t.over, id).toBe(true);
      expect(t.arrived, `${id}: day ${t.day}, ${t.distance} of ${JOURNEYS[id].total}, health ${t.health}, food ${t.food}, water ${t.water}`).toBe(true);
      expect(landmarks).toBe(JOURNEYS[id].landmarks.length - 1);
      expect(trailScore(t)).toBeGreaterThanOrEqual(20);
    }
  });

  it("uses up supplies each day, and hunger hurts", () => {
    let t = moveOn(createTrail("oregon"));
    t = { ...t, food: 0 };
    t = travel(t, () => 0.99);
    expect(t.health).toBeLessThan(100);
    expect(t.log.some((l) => /Out of food/.test(l))).toBe(true);
    const half = setRations(moveOn(createTrail("silk")), "half");
    const after = travel(half, () => 0.99);
    expect(after.food).toBeGreaterThan(half.food - 5);
  });
});

import { GROUND_Y, SLING, THEMES, WORLD_W, buildLevel, clearBonus, flightAt } from "@/lib/adventure/siege";

describe("Siege Smash", () => {
  it("builds towers on the ground, inside the world, a new theme every level, with critters in them", () => {
    const random = randomFrom(4);
    const themes = new Set<string>();
    for (let level = 1; level <= 10; level++) {
      const l = buildLevel(level, random);
      themes.add(l.theme.id);
      expect(l.targets.length, `level ${level}`).toBeGreaterThanOrEqual(1);
      expect(l.rocks).toBeGreaterThanOrEqual(3);
      for (const b of [...l.blocks, ...l.targets.map((t) => ({ x: t.x, y: t.y, w: t.r * 2, h: t.r * 2 }))]) {
        expect(b.x - b.w / 2).toBeGreaterThan(SLING.x + 150);
        expect(b.x + b.w / 2).toBeLessThan(WORLD_W);
        expect(b.y + b.h / 2).toBeLessThanOrEqual(GROUND_Y + 0.01);
        expect(b.y - b.h / 2).toBeGreaterThan(0);
      }
      // The lowest blocks stand on the ground.
      expect(Math.max(...l.blocks.map((b) => b.y + b.h / 2))).toBeCloseTo(GROUND_Y);
    }
    expect(themes.size).toBe(THEMES.length);
    // Later levels have more towers.
    expect(buildLevel(5, random).blocks.length).toBeGreaterThan(buildLevel(1, random).blocks.length);
    expect(clearBonus(3, 2)).toBe(7);
  });

  it("can reach every tower with a full pull", () => {
    // Flat out at 45°, the rock comes back down to the ground beyond the furthest tower.
    const pull = { x: 120 / Math.SQRT2, y: -120 / Math.SQRT2 };
    let steps = 1;
    while (flightAt(pull, steps).y < GROUND_Y) steps++;
    expect(flightAt(pull, steps).x).toBeGreaterThan(WORLD_W - 60);
  });
});

import {
  ANT_LEVELS,
  FORAGE_RANGE,
  LOG,
  NEST_COST,
  ROCK,
  ROOM,
  WATER,
  capacity,
  colonyScore,
  count,
  createWorld,
  foundNest,
  heightAt,
  inReach,
  markFood,
  passable,
  reachable,
  sendHero,
  setSplit,
  spawnEnemy,
  step as stepAnts,
  wanted,
  whyNotNest,
  type World,
} from "@/lib/adventure/ants";

describe("Ant Hill", () => {
  const run = (w: World, seconds: number) => {
    for (let t = 0; t < seconds * 10 && !w.over; t++) stepAnts(w, 0.1);
    return w;
  };
  const far = (w: World, from: { x: number; y: number }, min: number) => {
    for (let r = min; r < w.size; r++)
      for (let k = 0; k < 64; k++) {
        const a = (k / 64) * Math.PI * 2;
        const x = Math.floor(from.x + Math.cos(a) * r);
        const y = Math.floor(from.y + Math.sin(a) * r);
        if (passable(w, x, y) && reachable(w, x, y)) return { x: x + 0.5, y: y + 0.5 };
      }
    throw new Error("nowhere");
  };

  it("makes a big 3D ground for each level, with water, rocks and logs, and everything reachable", () => {
    expect(ANT_LEVELS.map((l) => l.size)).toEqual([48, 64, 80, 96]);
    for (const [i, l] of ANT_LEVELS.entries()) {
      const w = createWorld(i, 7);
      expect(w.tiles).toHaveLength(l.size * l.size);
      expect(w.heights).toHaveLength((l.size + 1) ** 2);
      const kinds = new Set(w.tiles);
      expect(kinds.has(WATER) && kinds.has(ROCK)).toBe(true);
      if (l.logs) expect(kinds.has(LOG)).toBe(true);
      // Hills: the ground isn't flat.
      expect(Math.max(...w.heights) - Math.min(...w.heights)).toBeGreaterThan(1);
      const home = w.nests[0];
      expect(heightAt(w, home.x, home.y)).toBeGreaterThanOrEqual(0);
      for (const p of [...w.spawns, ...w.foods]) expect(reachable(w, p.x, p.y)).toBe(true);
      // Some food close by, plenty more out of reach.
      expect(w.foods.filter((f) => inReach(w, f)).length).toBeGreaterThanOrEqual(5);
      expect(w.foods.filter((f) => !inReach(w, f)).length).toBeGreaterThan(5);
    }
  });

  it("hands out jobs as real ant counts: never more than the ants there are, and the rest forage", () => {
    const w = createWorld(0, 1);
    expect(wanted(w)).toEqual({ forage: 3, dig: 1, nurse: 1, guard: 1 });
    expect(Object.values(wanted(w)).reduce((a, b) => a + b, 0)).toBe(w.ants.length);
    setSplit(w, "dig", 0);
    setSplit(w, "nurse", 0);
    setSplit(w, "guard", 0);
    expect(wanted(w)).toEqual({ forage: w.ants.length, dig: 0, nurse: 0, guard: 0 });
    stepAnts(w, 0.1);
    expect(count(w, "forage")).toBe(w.ants.length);
    // Only the ants you have: 6 ants, so asking for 99 diggers gives 6, and then there's no one left for soldiers.
    setSplit(w, "dig", 99);
    expect(w.split.dig).toBe(w.ants.length);
    expect(w.split.forage).toBe(0);
    setSplit(w, "guard", 2);
    expect(w.split.guard).toBe(0);
    setSplit(w, "dig", 3);
    setSplit(w, "guard", 2);
    expect(wanted(w)).toEqual({ forage: 1, dig: 3, nurse: 0, guard: 2 });
    // Foragers can't be set: they're everyone else.
    setSplit(w, "forage", 5);
    expect(w.split.forage).toBe(1);
    // Ants lost: the biggest jobs shrink to fit.
    w.ants.splice(0, 3);
    stepAnts(w, 0.1);
    expect(w.split.dig + w.split.guard + w.split.nurse).toBeLessThanOrEqual(w.ants.length);
    expect(w.split.forage).toBe(w.ants.length - w.split.dig - w.split.nurse - w.split.guard);
    expect(w.split.dig).toBeLessThan(3);
  });

  it("grows over a season: food comes in, the queen lays, diggers make room, soldiers fight raids", () => {
    const w = createWorld(0, 12);
    run(w, 40);
    expect(w.gathered).toBeGreaterThan(0);
    expect(w.ants.length + w.eggs.length).toBeGreaterThan(6);
    run(w, ANT_LEVELS[0].season);
    expect(w.over).toBe(true);
    expect(w.nests[0].chambers).toBeGreaterThan(2);
    expect(capacity(w)).toBeGreaterThanOrEqual(w.ants.length);
    expect(w.raids).toBeGreaterThanOrEqual(3);
    expect(w.defeated).toBeGreaterThan(0);
    expect(w.won).toBe(w.ants.length >= ANT_LEVELS[0].goal);
    expect(colonyScore(w)).toBe(w.ants.length + Math.floor(w.store / 3) + w.defeated * 2);
  });

  it("forages only near a nest; a new nest brings food further out in reach", () => {
    const w = createWorld(1, 5);
    const home = w.nests[0];
    const food = w.foods.filter((f) => !inReach(w, f) && Math.hypot(f.x - home.x, f.y - home.y) < FORAGE_RANGE + 12)[0];
    expect(food).toBeTruthy();
    // Where a nest can't go.
    expect(whyNotNest(w, home.x + 2, home.y)).toMatch(/Too close/);
    const spot = [...Array(200)].map((_, i) => ({ x: food.x + ((i % 15) - 7), y: food.y + (Math.floor(i / 15) - 7) })).find((p) => {
      w.store = 99;
      w.ants.push(...w.ants.slice(0, 3).map((a) => ({ ...a, id: w.nextId++ })));
      return !whyNotNest(w, p.x, p.y) && Math.hypot(p.x - food.x, p.y - food.y) <= FORAGE_RANGE;
    })!;
    expect(spot).toBeTruthy();
    w.store = NEST_COST - 1;
    expect(whyNotNest(w, spot.x, spot.y)).toMatch(/costs/);
    w.store = 40;
    const room = capacity(w);
    expect(foundNest(w, spot.x, spot.y)).toBe(true);
    expect(w.store).toBe(40 - NEST_COST);
    expect(capacity(w)).toBe(room + ROOM);
    expect(inReach(w, food)).toBe(true);
    // Foragers go for marked food first.
    markFood(w, food.id);
    run(w, 6);
    expect(w.ants.some((a) => a.food === food.id || a.carrying)).toBe(true);
  });

  it("sends the hero where you tap, and it beats raiders it finds", () => {
    const w = createWorld(0, 3);
    const home = w.nests[0];
    const there = far(w, home, 6);
    expect(sendHero(w, there.x, there.y)).toBe(true);
    run(w, 6);
    expect(Math.hypot(w.hero.x - there.x, w.hero.y - there.y)).toBeLessThan(0.5);
    const rock = w.tiles.findIndex((t) => t === ROCK);
    expect(sendHero(w, (rock % w.size) + 0.5, Math.floor(rock / w.size) + 0.5)).toBe(false);
    spawnEnemy(w, "fire", { x: w.hero.x + 0.4, y: w.hero.y }, w.spawns[0], home.id);
    run(w, 3);
    expect(w.defeated).toBe(1);
  });

  it("raiders steal food (dropped again if beaten); amazon ants steal eggs", () => {
    const w = createWorld(2, 4);
    const home = w.nests[0];
    w.store = 10;
    const raider = spawnEnemy(w, "fire", { x: home.x, y: home.y }, w.spawns[0], home.id);
    stepAnts(w, 0.05);
    expect(raider.loot).toBe(3);
    expect(w.store).toBe(7);
    expect(raider.state).toBe("leaving");
    raider.hp = 0;
    stepAnts(w, 0.05);
    expect(w.store).toBe(10);
    expect(w.defeated).toBe(1);
    w.eggs = [999, 999, 999];
    const amazon = spawnEnemy(w, "amazon", { x: home.x, y: home.y }, w.spawns[0], home.id);
    stepAnts(w, 0.05);
    expect(amazon.loot).toBe(2);
    expect(w.eggs).toHaveLength(1);
  });

  it("wasps carry off workers left alone, and wolf spiders pounce", () => {
    const w = createWorld(1, 6);
    const lone = far(w, w.nests[0], 12);
    const ant = w.ants.find((a) => a.role === "forage")!;
    Object.assign(ant, { inside: null, x: lone.x, y: lone.y });
    spawnEnemy(w, "wasp", { x: lone.x, y: lone.y }, { x: 0.5, y: 0.5 }, null);
    stepAnts(w, 0.05);
    expect(ant.held).toBe(true);
    run(w, 2);
    expect(w.ants.includes(ant)).toBe(false);
    expect(w.losses.wasps).toBe(1);

    const v = createWorld(2, 6);
    const spot = far(v, v.nests[0], 12);
    const prey = v.ants.find((a) => a.role === "forage")!;
    Object.assign(prey, { inside: null, x: spot.x, y: spot.y });
    spawnEnemy(v, "spider", { x: spot.x + 0.3, y: spot.y }, v.spawns[0], null);
    stepAnts(v, 0.05);
    expect(v.losses.spiders).toBe(1);
  });
});

import { positionOn } from "@/components/adventure/TrailMap";
import { LAND_PATH } from "@/lib/adventure/world-land";

describe("The Long Road's map", () => {
  it("puts every landmark in the world, and the traveller between the landmarks either side", () => {
    for (const j of Object.values(JOURNEYS)) for (const m of j.landmarks) {
      expect(Math.abs(m.lat), m.name).toBeLessThanOrEqual(90);
      expect(Math.abs(m.lon), m.name).toBeLessThanOrEqual(180);
    }
    // Halfway between Fort Kearny (320) and Chimney Rock (560): halfway between them on the map.
    const [x, y] = positionOn("oregon", 440);
    expect(x).toBeCloseTo((((-99.0 + -103.35) / 2) + 180) * 3);
    expect(y).toBeCloseTo((90 - (40.64 + 41.7) / 2) * 3);
    // The coastline: no line across the whole world (shapes crossing the date line are split).
    for (const piece of LAND_PATH.split("M").slice(1)) {
      const xs = piece.split(/[LZ]/).filter(Boolean).map((p) => Number(p.split(" ")[0]));
      for (let i = 1; i < xs.length; i++) expect(Math.abs(xs[i] - xs[i - 1])).toBeLessThan(540);
    }
  });
});

/** A stand-in for a canvas: records which dots get solid paint, and anything drawn out of bounds. */
function paperFor(w: number, h: number) {
  const solid = new Uint8Array(w * h);
  let outside = 0;
  const c = {
    fillStyle: "",
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    fillRect(x: number, y: number, rw: number, rh: number) {
      for (let yy = y; yy < y + rh; yy++)
        for (let xx = x; xx < x + rw; xx++) {
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) {
            outside++;
            continue;
          }
          if (c.globalAlpha === 1 && !/rgba|#[0-9a-f]{8}$/i.test(String(c.fillStyle))) solid[yy * w + xx] = 1;
        }
    },
  };
  return { c, solid, outside: () => outside };
}

describe("Wild Life's look", () => {
  it("paints every dot of every habitat's backdrop (no gaps showing through)", () => {
    for (const id of Object.keys(HABITATS) as HabitatId[]) {
      const paper = paperFor(SCENE_W, SCENE_H);
      paintBackdrop(paper.c as unknown as CanvasRenderingContext2D, id);
      const gaps = paper.solid.reduce((n, v) => n + (v ? 0 : 1), 0);
      expect(gaps, id).toBe(0);
      // And the moving things draw without trouble at any moment.
      for (const t of [0, 1.7, 33.3]) paintMotion(paper.c as unknown as CanvasRenderingContext2D, id, t);
    }
  });

  it("knows a group (drawn as several together) from a lone animal", () => {
    const names = Object.values(HABITATS).flatMap((h) => h.animals.map((a) => a.name));
    for (const group of ["school of sardines", "wolf pack", "bison herd", "army ant swarm", "penguin colony", "chimpanzee troop", "unkindness of ravens", "swarm of pixies"]) {
      expect(names, group).toContain(group);
      expect(isGroup(group), group).toBe(true);
    }
    for (const lone of ["pike", "jaguar", "polar bear", "octopus", "unicorn", "woolly mammoth"]) expect(isGroup(lone), lone).toBe(false);
    // Words that only contain a group word don't count.
    expect(isGroup("a packed burrow")).toBe(false);
  });
});

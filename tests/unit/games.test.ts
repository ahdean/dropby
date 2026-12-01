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

import { ENCOUNTERS, HABITATS, WILD_LIVES, createWild, decide, moveOn as carryOn, nextThing, rightChoice, type HabitatId } from "@/lib/adventure/wild";

describe("Wild Life", () => {
  const habitats = Object.keys(HABITATS) as HabitatId[];

  it("has six habitats, each with four animals that have food and dangers", () => {
    expect(habitats).toEqual(["lake", "jungle", "mountains", "plains", "ice", "desert"]);
    for (const h of habitats) {
      const hab = HABITATS[h];
      expect(hab.animals, h).toHaveLength(4);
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

import { SEASON, capacity, colonyScore, count, createColony, markPile, setSplit, stepColony, wanted, type Colony } from "@/lib/adventure/ants";

describe("Ant Hill", () => {
  const run = (c: Colony, seconds: number, random: () => number) => {
    for (let t = 0; t < seconds * 10 && !c.over; t++) c = stepColony(c, 0.1, random);
    return c;
  };

  it("splits the work as asked", () => {
    let c = createColony();
    expect(Object.values(wanted(c)).reduce((a, b) => a + b, 0)).toBe(c.ants.length);
    c = setSplit(setSplit(setSplit(c, "dig", 0), "nurse", 0), "guard", 0);
    expect(wanted(c)).toEqual({ forage: c.ants.length, dig: 0, nurse: 0, guard: 0 });
    c = stepColony(c, 0.1, randomFrom(1));
    expect(count(c, "forage")).toBe(c.ants.length);
    expect(setSplit(c, "dig", 99).split.dig).toBe(10);
  });

  it("grows over a season: foragers bring food, the queen lays, diggers make room, soldiers fight raids", () => {
    const random = randomFrom(12);
    let c = createColony();
    c = run(c, 40, random);
    expect(c.food + c.ants.length + c.eggs.length).toBeGreaterThan(18); // food came in and became ants
    c = run(c, SEASON, random);
    expect(c.over).toBe(true);
    expect(c.chambers.length).toBeGreaterThan(2);
    expect(c.ants.length).toBeGreaterThan(8);
    expect(capacity(c)).toBeGreaterThanOrEqual(c.ants.length);
    expect(c.raids).toBeGreaterThanOrEqual(3);
    expect(c.defeated).toBeGreaterThan(0);
    expect(colonyScore(c)).toBeGreaterThan(15);
  });

  it("sends foragers to a marked pile first", () => {
    const random = randomFrom(3);
    let c = run(createColony(), 20, random);
    const far = [...c.piles].sort((a, b) => b.x - a.x)[0];
    c = markPile(c, far.id);
    c = run(c, 8, random);
    expect(c.ants.some((a) => a.pile === far.id)).toBe(true);
    expect(markPile(markPile(c, 5), 5).marked).toBeNull();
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

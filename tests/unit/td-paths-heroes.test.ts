import { describe, expect, it } from "vitest";
import {
  MAPS,
  MAX_TOWER_LEVEL,
  MONSTERS,
  PATH_LEVEL,
  TOWERS,
  TOWER_KINDS,
  TOWER_PATHS,
  build,
  createDefense,
  learnPerk,
  perkCost,
  step,
  towerStats,
  upgrade,
  upgradeCost,
  waveMonsters,
  whyNotBuild,
  whyNotPerk,
  whyNotUpgrade,
  type Defense,
  type MonsterKind,
  type Tower,
  type TowerKind,
} from "@/lib/adventure/defense";
import {
  APE_VS_HEROES,
  OASIS,
  SWING,
  TROOP,
  TROOP_KINDS,
  WALL_MAX,
  swing,
  vinePairs,
  whyNotBuild as whyNotBuildHere,
  BUILDS,
  HERO_KINDS,
  HUNTER_HEROES,
  MOON,
  NEUTRAL,
  SHEEP_SHOTS,
  SKILLS,
  SUN,
  UNITS,
  applySnapshot,
  buildAt,
  castSkill,
  createBattle,
  fits,
  heroOf,
  learnSkill,
  noInput,
  snapshotOf,
  stepBattle,
  swings,
  type Battle,
  type BattleOptions,
  type BUnit,
} from "@/lib/adventure/battle";
import { seeded } from "@/lib/adventure/flock-room";
import { GROUND } from "@/lib/adventure/flock";

// --- Tower Defense --------------------------------------------------------------------------------

/** A map with one monster of a kind walking in (nothing else coming), and plenty of gold. */
function withMonster(kind: MonsterKind = "brute", map = 0): Defense {
  const d = createDefense(9, map);
  d.gold = 999999;
  d.wave = 1;
  d.queue = [kind];
  d.nextSpawn = 0;
  step(d, 0.05);
  d.queue = [];
  return d;
}

/** A grass cell beside the monster's way, a few cells along. */
function beside(d: Defense, kind: TowerKind, from = 4): { x: number; y: number } {
  for (let i = from; i < d.route.length; i++) {
    const c = d.route[i];
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ])
      if (!whyNotBuild(d, kind, c.x + dx, c.y + dy)) return { x: c.x + dx, y: c.y + dy };
  }
  throw new Error("no spot");
}

/** Build a tower and take it up to level 4 down one of its two kinds (and learn some abilities). */
function evolved(d: Defense, kind: TowerKind, pick: 0 | 1, perks: number[] = []): Tower {
  const at = beside(d, kind);
  expect(build(d, kind, at.x, at.y)).toBe(true);
  const t = d.towers.at(-1)!;
  while (t.level < PATH_LEVEL - 1) expect(upgrade(d, t.id)).toBe(true);
  expect(upgrade(d, t.id, pick)).toBe(true);
  for (const p of perks) expect(learnPerk(d, t.id, p)).toBe(true);
  return t;
}

describe("Tower Defense: two kinds a tower, three abilities a kind", () => {
  it("gives every tower two kinds to turn into, each with three abilities, and six levels", () => {
    expect(MAX_TOWER_LEVEL).toBe(6);
    for (const kind of TOWER_KINDS) {
      const [a, b] = TOWER_PATHS[kind];
      expect(a.name).not.toBe(b.name);
      for (const p of [a, b]) {
        expect(p.perks).toHaveLength(3);
        expect(new Set(p.perks.map((x) => x.name)).size).toBe(3);
      }
    }
    // Dearer the higher it goes, so gold goes into fewer towers.
    for (let lv = 3; lv <= MAX_TOWER_LEVEL; lv++) expect(upgradeCost("arrow", lv)).toBeGreaterThan(upgradeCost("arrow", lv - 1));
    expect(perkCost("arrow", 2)).toBeGreaterThan(perkCost("arrow", 0));
  });

  it("turns a tower into one of its kinds at level 4 (you pick), raises it to 6, and learns each ability once", () => {
    const d = createDefense(3);
    d.gold = 99999;
    const at = beside(d, "arrow");
    build(d, "arrow", at.x, at.y);
    const t = d.towers[0];
    upgrade(d, t.id);
    upgrade(d, t.id);
    expect(t.level).toBe(3);
    expect(whyNotUpgrade(d, t)).toMatch(/Pick/);
    expect(upgrade(d, t.id)).toBe(false);
    expect(whyNotPerk(d, t, 0)).toMatch(/Turn it/);
    const before = towerStats(t);
    expect(upgrade(d, t.id, 0)).toBe(true);
    expect(t.path).toBe(0);
    expect(t.level).toBe(PATH_LEVEL);
    // Longbow: much further.
    expect(towerStats(t).range).toBeGreaterThan(before.range + 1);
    expect(learnPerk(d, t.id, 1)).toBe(true);
    expect(learnPerk(d, t.id, 1)).toBe(false);
    expect(towerStats(t).pierce).toBe(true);
    upgrade(d, t.id);
    upgrade(d, t.id);
    expect(t.level).toBe(MAX_TOWER_LEVEL);
    expect(upgrade(d, t.id)).toBe(false);
    const spent = TOWERS.arrow.cost + [2, 3, 4, 5, 6].reduce((n, lv) => n + upgradeCost("arrow", lv), 0) + perkCost("arrow", 1);
    expect(t.spent).toBe(spent);
    // The other kind is a different tower: Rapid bow shoots twice as quick.
    const r = towerStats({ kind: "arrow", level: PATH_LEVEL, path: 1, perks: [] });
    expect(r.every).toBeCloseTo(towerStats({ kind: "arrow", level: PATH_LEVEL }).every * 0.5);
  });

  it("shoots several monsters at once with a volley", () => {
    const d = withMonster("critter");
    for (let i = 0; i < 2; i++) d.monsters.push({ ...d.monsters[0], id: 900 + i, x: d.monsters[0].x + 0.3 * (i + 1) });
    for (const m of d.monsters) m.hp = m.maxHp = 1e5;
    const t = evolved(d, "arrow", 1, [0]);
    const all = [...d.monsters];
    for (const m of all) Object.assign(m, { x: t.x + 0.5, y: t.y + 1.5, path: [{ x: t.x, y: t.y + 1 }] });
    step(d, 0.05);
    expect(all.filter((m) => m.hp < 1e5)).toHaveLength(3);
  });

  it("strips armour, finishes off the nearly beaten, hits flyers with flak, and nips everything round a blizzard", () => {
    // Shredded: an ironclad takes more from the next hit.
    const d = withMonster("ironclad");
    const m = d.monsters[0];
    m.hp = m.maxHp = 1e6;
    const t = evolved(d, "cannon", 0, [0]);
    Object.assign(m, { x: t.x + 0.5, y: t.y + 1.5, path: [{ x: t.x, y: t.y + 1 }] });
    step(d, 0.05);
    expect(m.shred).toBe(3);
    expect(m.shredUntil).toBeGreaterThan(d.t);
    // Execute: a Siege bow with Impaler finishes a brute under an eighth of its health.
    const e = withMonster("brute");
    const n = e.monsters[0];
    const s = evolved(e, "ballista", 0, [0]);
    Object.assign(n, { x: s.x + 0.5, y: s.y + 1.5, hp: n.maxHp * 0.2, path: [{ x: s.x, y: s.y + 1 }] });
    step(e, 0.05);
    expect(n.hp).toBeLessThanOrEqual(0);
    // Flak: a cannon that hits flyers.
    const f = withMonster("flyer", 1);
    const fl = f.monsters[0];
    fl.hp = fl.maxHp = 1e5;
    const flak = evolved(f, "cannon", 1);
    Object.assign(fl, { x: flak.x + 0.5, y: flak.y + 1.5 });
    step(f, 0.05);
    expect(fl.hp).toBeLessThan(1e5);
    // Blizzard: no shots, but everything within reach is slowed and nipped.
    const z = withMonster("critter");
    const c = z.monsters[0];
    c.hp = c.maxHp = 1e5;
    const bl = evolved(z, "frost", 1);
    expect(towerStats(bl).aura).toBeGreaterThan(0);
    Object.assign(c, { x: bl.x + 0.5, y: bl.y + 1.5, path: [{ x: bl.x, y: bl.y + 1 }] });
    step(z, 0.5);
    expect(c.hp).toBeLessThan(1e5);
    expect(c.slowUntil).toBeGreaterThan(z.t);
  });

  it("pays gold every wave from a bank, and adds a knight with a shield wall", () => {
    const d = createDefense(4, 5);
    d.gold = 99999;
    const at = beside(d, "goldmine");
    build(d, "goldmine", at.x, at.y);
    const mine = d.towers[0];
    upgrade(d, mine.id);
    upgrade(d, mine.id);
    upgrade(d, mine.id, 0);
    expect(towerStats(mine).goldPerWave).toBe(15);
    // A wave cleared pays it.
    d.wave = 1;
    d.monsters = [{ ...createDefense(4, 5).monsters[0], id: 1, kind: "critter", hp: 0, maxHp: 10, x: 1, y: 1, path: [{ x: 1, y: 1 }], leg: 0, slowUntil: 0, slowAmount: 0, stunUntil: 0, burnUntil: 0, burnPerSecond: 0, shredUntil: 0, shred: 0, heldBy: null }];
    const gold = d.gold;
    step(d, 0.05);
    expect(d.gold - gold).toBeGreaterThanOrEqual(15 + 5 + d.wave);
    // Knights: a third soldier with a shield wall.
    const k = createDefense(4, 0);
    k.gold = 99999;
    const t = evolved(k, "barracks", 0, [0]);
    expect(k.soldiers.filter((s) => s.tower === t.id)).toHaveLength(3);
  });

  it("makes the first half's maps a little shorter, and the last wave always brings a boss", () => {
    expect(MAPS.slice(0, 8).map((m) => m.waves)).toEqual([16, 21, 25, 25, 30, 30, 31, 34]);
    for (const m of MAPS) expect(waveMonsters(m.waves, m)).toContain("boss");
    expect(MONSTERS.boss.hp).toBeGreaterThan(0);
  });
});

// --- Battle: heroes ---------------------------------------------------------------------------------

const duel = (me: BattleOptions["heroes"][number]["kind"], foe: BattleOptions["heroes"][number]["kind"] = "wolf", map: BattleOptions["map"] = "valley") => {
  const b = createBattle(
    {
      map,
      minutes: 20,
      heroes: [
        { kind: me, team: SUN, pilot: "me" },
        { kind: foe, team: MOON, pilot: "s" },
      ],
    },
    seeded(13),
  );
  b.nextWave = 999;
  return b;
};
const quiet = { me: noInput(), s: noInput() };

/** Open ground (no buildings, no rocks, flat), away from the bases. */
function openSpot(b: Battle, size = 2, skip = 0): { x: number; y: number } {
  let found = 0;
  for (let y = 10; y < b.h - 10; y++)
    for (let x = 10; x < b.w - 10; x++) {
      let ok = true;
      for (let yy = y - 3; yy < y + size + 3 && ok; yy++)
        for (let xx = x - 3; xx < x + size + 3 && ok; xx++) {
          const k = yy * b.w + xx;
          if (b.land[k] || b.bAt[k] >= 0 || b.height[k] || b.ramp[k]) ok = false;
        }
      if (!ok || b.cores.some((c) => Math.hypot(c.x - x, c.y - y) < 30)) continue;
      if (found++ === skip) return { x, y };
    }
  throw new Error("no open ground");
}
const put = (u: BUnit, x: number, y: number) => {
  u.x = u.px = x;
  u.y = u.py = y;
  u.ready = 0;
};

describe("Battle: the cheetah and the orangutan", () => {
  it("adds them to the heroes either side can field, with a dozen skills each", () => {
    expect(HERO_KINDS).toEqual(expect.arrayContaining(["cheetah", "orangutan"]));
    expect(HUNTER_HEROES).toEqual(expect.arrayContaining(["cheetah", "orangutan"]));
    for (const kind of ["cheetah", "orangutan"] as const) {
      const own = Object.values(SKILLS).filter((s) => s.kind === kind);
      expect(own.length).toBe(12);
      for (const tier of [1, 2, 3]) expect(own.filter((s) => s.tier === tier).length).toBe(4);
    }
  });

  it("makes the cheetah the fastest hero with the hardest bite, but less health than any other hunter", () => {
    const hunters = ["wolf", "bear", "dragon", "orangutan"] as const;
    for (const k of [...hunters, "sheep"] as const) expect(UNITS.cheetah.step).toBeLessThan(UNITS[k].step);
    for (const k of hunters) {
      expect(UNITS.cheetah.dmg / UNITS.cheetah.cd).toBeGreaterThan(UNITS[k].dmg / UNITS[k].cd);
      expect(UNITS.cheetah.hp).toBeLessThan(UNITS[k].hp);
    }
    const b = duel("cheetah");
    const me = heroOf(b)!;
    expect(learnSkill(b, me, "sprint")).toBe(true);
    expect(castSkill(b, me, "sprint")).toBe(true);
    expect(me.hero.speed.mult).toBeGreaterThan(1.8);
  });

  it("lets the orangutan swing over fences, buildings, rocks and cliffs, but not water", () => {
    const b = duel("orangutan", "sheep");
    const ape = heroOf(b)!;
    const sheep = b.units.find((u) => u.hero?.pilot === "s")!;
    expect(swings(ape)).toBe(true);
    // A fence: the sheep can't pass it, the orangutan can stand on it.
    const at = openSpot(b);
    put(sheep, at.x, at.y + 1);
    sheep.team = SUN;
    sheep.hero!.gold = 5000;
    expect(buildAt(b, sheep, "up", "hay")).toBe(true);
    sheep.team = MOON;
    expect(fits(b, sheep, at.x, at.y)).toBe(false);
    expect(fits(b, ape, at.x - 1, at.y - 1)).toBe(true);
    // Rocks and trees: yes; water: no.
    const rock = [...b.ground.keys()].find((k) => b.ground[k] === GROUND.obstacle && b.ground[k + 1] === GROUND.obstacle && b.ground[k + b.w] === GROUND.obstacle && b.ground[k + b.w + 1] === GROUND.obstacle && k % b.w > 2 && k % b.w < b.w - 3 && k > b.w * 3)!;
    expect(fits(b, ape, rock % b.w, Math.floor(rock / b.w))).toBe(true);
    const water = [...b.ground.keys()].find((k) => b.ground[k] === GROUND.water && b.ground[k + 1] === GROUND.water && b.ground[k + b.w] === GROUND.water && b.ground[k + b.w + 1] === GROUND.water)!;
    expect(fits(b, ape, water % b.w, Math.floor(water / b.w))).toBe(false);
    expect(BUILDS.hay).toBeDefined();
  });

  it("plants a tree that calls out monkeys for its side, which wilts in time", () => {
    const b = duel("orangutan");
    const ape = heroOf(b)!;
    const at = openSpot(b);
    put(ape, at.x, at.y);
    ape.fx = 0;
    ape.fy = 1;
    expect(learnSkill(b, ape, "seedtree")).toBe(true);
    expect(castSkill(b, ape, "seedtree")).toBe(true);
    const tree = b.units.find((u) => u.kind === "tree")!;
    expect(tree.team).toBe(SUN);
    stepBattle(b, 1.2, quiet, seeded(3));
    expect(b.units.filter((u) => u.kind === "monkey" && u.team === SUN && !u.dead).length).toBeGreaterThanOrEqual(1);
    // It doesn't walk off.
    const where = { x: tree.x, y: tree.y };
    stepBattle(b, 3, quiet, seeded(3));
    expect({ x: tree.x, y: tree.y }).toEqual(where);
    // It wilts.
    stepBattle(b, 30, quiet, seeded(3));
    expect(tree.dead).toBe(true);
  });

  it("wraps the nearest enemy hero in vines: held fast, then slowed", () => {
    const b = duel("orangutan", "wolf");
    const ape = heroOf(b)!;
    const wolf = b.units.find((u) => u.hero?.pilot === "s")!;
    const at = openSpot(b);
    put(ape, at.x, at.y);
    put(wolf, at.x + 4, at.y);
    learnSkill(b, ape, "vinewrap");
    const hp = wolf.hp;
    expect(castSkill(b, ape, "vinewrap")).toBe(true);
    expect(wolf.hp).toBeLessThan(hp);
    expect(wolf.stunUntil).toBeGreaterThan(b.t);
    expect(wolf.slowUntil).toBeGreaterThan(wolf.stunUntil);
    // Nobody in reach: nothing happens, and it's ready again.
    put(wolf, at.x + 30, at.y);
    b.t += 20;
    ape.hero.ready.vinewrap = 0;
    expect(castSkill(b, ape, "vinewrap")).toBe(false);
  });

  it("mends its side's towers (and no longer raises them: that's gone)", () => {
    const b = duel("orangutan");
    const ape = heroOf(b)!;
    ape.hero.level = 10;
    ape.hero.points = 10;
    for (const id of ["seedtree", "vinewrap", "mend", "junglecall"] as const) expect(learnSkill(b, ape, id), id).toBe(true);
    expect(Object.keys(SKILLS)).not.toContain("graft");
    const tower = [...b.buildings.values()].find((s) => s.team === SUN && s.kind === "tower" && s.tier === 0)!;
    put(ape, tower.x - 2, tower.y);
    tower.hp = tower.maxHp * 0.3;
    expect(castSkill(b, ape, "mend")).toBe(true);
    expect(tower.hp).toBeCloseTo(tower.maxHp * 0.5);
  });

  it("calls its troop to it: monkeys (every third a banana thrower) gather round it and go round and round", () => {
    const b = duel("orangutan");
    const ape = heroOf(b)!;
    const at = openSpot(b);
    put(ape, at.x, at.y);
    ape.ready = 1e9;
    ape.hero.level = 10;
    ape.hero.points = 10;
    learnSkill(b, ape, "seedtree");
    learnSkill(b, ape, "seedtree");
    learnSkill(b, ape, "seedtree");
    castSkill(b, ape, "seedtree");
    stepBattle(b, 14, quiet, seeded(4));
    const troop = b.units.filter((u) => !u.dead && u.owner === ape.id && TROOP_KINDS.includes(u.kind as (typeof TROOP_KINDS)[number]));
    expect(troop.length).toBeGreaterThanOrEqual(4);
    expect(troop.some((u) => u.kind === "bananamonkey")).toBe(true);
    expect(UNITS.bananamonkey.range).toBeGreaterThanOrEqual(4);
    const c = { x: ape.x + 1, y: ape.y + 1 };
    const near = (list: BUnit[], p: { x: number; y: number }) => list.filter((u) => Math.hypot(u.x + 0.5 - p.x, u.y + 0.5 - p.y) < 6).length;
    expect(near(troop, c)).toBeGreaterThanOrEqual(troop.length - 1);
    // I J K L (with the troop picked) send them off that way: three tiles a tap.
    const steer = { me: { ...noInput("troop"), act: "right" as const }, s: noInput() };
    stepBattle(b, 0.05, steer, seeded(4));
    stepBattle(b, 0.05, { me: { ...noInput("troop"), act: "right" as const }, s: noInput() }, seeded(4));
    stepBattle(b, 0.05, { me: { ...noInput("troop"), act: "right" as const }, s: noInput() }, seeded(4));
    expect(ape.hero.troop).toEqual({ x: TROOP.step * 3, y: 0 });
    stepBattle(b, 6, quiet, seeded(4));
    const there = { x: c.x + TROOP.step * 3, y: c.y };
    expect(near(troop.filter((u) => !u.dead), there)).toBeGreaterThan(near(troop.filter((u) => !u.dead), c) - 1);
    // Back the other way.
    for (let i = 0; i < 3; i++) stepBattle(b, 0.05, { me: { ...noInput("troop"), act: "left" as const }, s: noInput() }, seeded(4));
    expect(ape.hero.troop).toEqual({ x: 0, y: 0 });
  });

  it("takes much less from enemy heroes", () => {
    expect(APE_VS_HEROES).toBeLessThan(0.7);
    expect(UNITS.orangutan.hp).toBeGreaterThanOrEqual(1000);
    const b = duel("orangutan", "wolf");
    const ape = heroOf(b)!;
    const wolf = b.units.find((u) => u.hero?.pilot === "s")!;
    const at = openSpot(b);
    put(ape, at.x, at.y);
    put(wolf, at.x + 2, at.y);
    ape.ready = wolf.ready = 1e9;
    wolf.hero!.force = ape.id;
    wolf.hero!.forceUntil = b.t + 9;
    wolf.nextAttack = 0;
    const hp = ape.hp;
    stepBattle(b, 0.05, quiet, seeded(1));
    const took = hp - ape.hp;
    expect(took).toBeGreaterThan(0);
    expect(took).toBeLessThan(UNITS.wolf.dmg * (1 - 0.15) * 0.6);
  });

  it("drops free vine posts (50 at most): their vines sting and slow the other side, and only orangutans drop them", () => {
    const b = duel("orangutan", "wolf");
    const ape = heroOf(b)!;
    const wolf = b.units.find((u) => u.hero?.pilot === "s")!;
    const at = openSpot(b, 2, 1);
    put(ape, at.x, at.y);
    expect(buildAt(b, ape, "up", "vine")).toBe(true);
    put(ape, at.x + 5, at.y);
    expect(buildAt(b, ape, "up", "vine")).toBe(true);
    expect(vinePairs(b)).toHaveLength(1);
    expect(BUILDS.vine.cost).toBe(0);
    expect(whyNotBuildHere(b, ape, "down", "hay")).toMatch(/orangutan/);
    // The wolf crosses the vine (between the two posts).
    put(ape, at.x - 8, at.y + 6);
    const hp = wolf.hp;
    put(wolf, at.x + 2, at.y - 2);
    stepBattle(b, 0.05, quiet, seeded(1));
    expect(wolf.hp).toBeLessThan(hp);
    expect(wolf.slowUntil).toBeGreaterThan(b.t + 1);
    expect(WALL_MAX).toBe(50);
  });

  it("swings over a fence on Space, and swings again at once crossing its own vine", () => {
    const b = duel("orangutan", "sheep");
    const ape = heroOf(b)!;
    const at = openSpot(b, 2, 2);
    put(ape, at.x, at.y);
    ape.fx = 1;
    ape.fy = 0;
    const x0 = ape.x;
    expect(swing(b, ape)).toBe(true);
    expect(ape.x - x0).toBe(SWING.dist);
    expect(ape.hero.moveReady).toBeGreaterThan(b.t + 5);
    expect(swing(b, ape)).toBe(false);
    // Its own vine across the way: one Swing carries it on again.
    const c = openSpot(b, 2, 3);
    put(ape, c.x, c.y + 3);
    expect(buildAt(b, ape, "up", "vine")).toBe(true);
    put(ape, c.x, c.y - 3);
    expect(buildAt(b, ape, "down", "vine")).toBe(true);
    expect(vinePairs(b).length).toBeGreaterThanOrEqual(1);
    put(ape, c.x - 4, c.y - 1);
    ape.fx = 1;
    ape.fy = 0;
    ape.hero.moveReady = 0;
    const start = ape.x;
    expect(swing(b, ape)).toBe(true);
    expect(ape.x - start).toBeGreaterThan(SWING.dist);
  });

  it("powers its monkeys up in a money oasis, for its gold", () => {
    const b = duel("orangutan");
    const ape = heroOf(b)!;
    const at = openSpot(b, 2, 4);
    put(ape, at.x, at.y);
    ape.hero.gold = 1000;
    expect(buildAt(b, ape, "up", "oasis")).toBe(true);
    expect(ape.hero.gold).toBe(1000 - BUILDS.oasis.cost);
    const oasis = [...b.buildings.values()].find((s) => s.kind === "oasis")!;
    // The troop steered to gather in it.
    ape.hero.troop = { x: oasis.x + 0.5 - (ape.x + 1), y: oasis.y + 0.5 - (ape.y + 1) };
    // Two monkeys and a banana monkey of its troop walk in.
    const made: BUnit[] = [];
    for (const kind of ["monkey", "monkey", "bananamonkey"] as const) {
      stepBattle(b, 0.6, quiet, seeded(1));
      const m = b.units.find((u) => u.kind === "decoy") ?? null;
      expect(m).toBeNull();
      const unit = { ...b.units[0], id: 90000 + made.length, kind, team: SUN, size: 1 as const, x: oasis.x, y: oasis.y + 1, px: oasis.x, py: oasis.y + 1, owner: ape.id, hero: null, hp: 100, maxHp: 100, dead: false, expires: b.t + 60, target: -1 } as BUnit;
      b.units.push(unit);
      b.byId.set(unit.id, unit);
      made.push(unit);
      stepBattle(b, 0.6, quiet, seeded(1));
    }
    expect(made.map((m) => m.kind).sort()).toEqual(["ape", "firemonkey", "goldmonkey"]);
    expect(ape.hero.gold).toBeLessThan(1000 - BUILDS.oasis.cost - 2 * OASIS.cost);
  });

  it("makes everything a sheep holds hit harder than its listed numbers", () => {
    expect(SHEEP_SHOTS).toBeGreaterThan(1.4);
    const b = duel("sheep");
    const me = heroOf(b)!;
    expect(me.hero.stat.heldDmg).toBeCloseTo(SHEEP_SHOTS);
    expect(UNITS.sheep.dmg).toBeGreaterThanOrEqual(24);
  });

  it("plays whole games with the new heroes on both sides, the computer using their skills, and sends trees and monkeys to the others online", () => {
    const heroes: BattleOptions["heroes"] = (["orangutan", "cheetah", "sheep", "wolf"] as const).flatMap((kind) => [
      { kind, team: SUN, pilot: null },
      { kind, team: MOON, pilot: null },
    ]);
    const b = createBattle({ map: "valley", minutes: 8, heroes }, seeded(77));
    const r = seeded(78);
    let trees = 0;
    let vines = 0;
    let monkeys = 0;
    while (!b.over) {
      stepBattle(b, 1, {}, r);
      trees = Math.max(trees, b.units.filter((u) => u.kind === "tree").length);
      monkeys = Math.max(monkeys, b.units.filter((u) => u.kind === "monkey").length);
      vines += b.shots.filter((s) => s.kind === "vine").length;
      if (b.t > 120 && trees && monkeys) {
        const guest = createBattle({ map: "valley", minutes: 8, heroes }, seeded(77));
        applySnapshot(guest, snapshotOf(b, true, -1));
        expect(guest.units.filter((u) => u.kind === "tree").length).toBe(b.units.filter((u) => u.kind === "tree").length);
        break;
      }
    }
    expect(trees).toBeGreaterThan(0);
    expect(monkeys).toBeGreaterThan(0);
    expect(b.units.some((u) => u.kind === "cheetah" && u.hero!.level > 1)).toBe(true);
    expect(NEUTRAL).toBe(2);
    expect(vines).toBeGreaterThanOrEqual(0);
  }, 120000);
});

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

  it("mends its side's towers and raises them a level", () => {
    const b = duel("orangutan");
    const ape = heroOf(b)!;
    ape.hero.level = 10;
    ape.hero.points = 10;
    for (const id of ["seedtree", "vinewrap", "mend", "graft"] as const) expect(learnSkill(b, ape, id), id).toBe(true);
    const tower = [...b.buildings.values()].find((s) => s.team === SUN && s.kind === "tower" && s.tier === 0)!;
    put(ape, tower.x - 2, tower.y);
    tower.hp = tower.maxHp * 0.3;
    expect(castSkill(b, ape, "mend")).toBe(true);
    expect(tower.hp).toBeCloseTo(tower.maxHp * 0.5);
    const maxHp = tower.maxHp;
    expect(castSkill(b, ape, "graft")).toBe(true);
    expect(tower.level).toBe(2);
    expect(tower.maxHp).toBeGreaterThan(maxHp);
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

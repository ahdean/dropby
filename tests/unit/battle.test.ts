import { describe, expect, it } from "vitest";
import {
  BASE_R,
  SIDE_MAX,
  BATTLE_MAPS,
  BATTLE_MAP_IDS,
  BOSS_FIRST,
  BOSS_GOLD,
  BOSS_NEAR_TROPHIES,
  BOSS_SIDE_TROPHIES,
  BEAST_FIRST,
  BLINK,
  CASTLES,
  CASTLE_LOCK,
  DECOY,
  DEFENCES,
  SHELL,
  VANISH,
  WILD_MEND_AFTER,
  GARRISON_TOWERS,
  HILL_REACH,
  SPELL_VS_SHEEP,
  TOWER_MAX,
  BEAST_KINDS,
  FOLD_BOOST,
  ITEM_IDS,
  MEGA,
  BUILDS,
  CAMP_FIRST,
  CAMP_KINDS,
  CAMP_RESPAWN,
  DEED_FARMS,
  FARM_ZONES,
  FOUNTAIN_CLEAR,
  FOUNTAIN_R,
  GREAT_WAVE,
  GUARDED,
  HUNTER_VS_SHEEP,
  ITEMS,
  ITEM_SLOTS,
  KILL_TROPHIES,
  MONEY_MAX,
  MOON,
  NEUTRAL,
  PAINTS,
  REGEN,
  SKILLS,
  SLOTS,
  START_GOLD,
  START_TROPHIES,
  STRUCT_STATS,
  SUN,
  TIER,
  UNITS,
  WALL_MAX,
  WAVE_EVERY,
  WAVE_FIRST,
  applySnapshot,
  battleScore,
  buildAt,
  buy,
  castSkill,
  castSlot,
  createBattle,
  farmBonus,
  farmZone,
  heightOf,
  towerMax,
  whyNotDefend,
  netWorth,
  TROPHY_GOLD,
  firePowerup,
  fits,
  heroOf,
  isSheepBuilt,
  learnSkill,
  mineOf,
  moneyMax,
  noInput,
  refreshHero,
  paintAt,
  sellValue,
  shockPairs,
  slotsUsed,
  snapshotOf,
  stepBattle,
  upgradeAt,
  upgradeOf,
  vulnerable,
  whyNotBuild,
  whyNotBuy,
  whyNotLearn,
  whyNotPaint,
  type Battle,
  type BattleOptions,
  type BBuilding,
  type BUnit,
  type HeroKind,
  type Team,
} from "@/lib/adventure/battle";
import { battleSideIn, computerHeroes, mergeBattleInput, planBattle } from "@/lib/adventure/battle-room";
import { seeded } from "@/lib/adventure/flock-room";
import { GROUND } from "@/lib/adventure/flock";

/** Five a side, sheep and hunters on both. */
const side = (team: Team): BattleOptions["heroes"] => (["sheep", "wolf", "sheep", "bear", "dragon"] as HeroKind[]).map((kind) => ({ kind, team, pilot: null }));
const TEN: BattleOptions["heroes"] = [...side(SUN), ...side(MOON)];

const game = (map: BattleOptions["map"] = "valley", heroes: BattleOptions["heroes"] = TEN, seed = 11) => createBattle({ map, minutes: 20, heroes }, seeded(seed));

/** Put a hero somewhere (and stop it moving for a while). */
function place(b: Battle, u: BUnit, x: number, y: number) {
  u.x = u.px = x;
  u.y = u.py = y;
  u.ready = b.t + 99;
}

const structs = (b: Battle, team: number) => [...b.buildings.values()].filter((s) => s.team === team && !isSheepBuilt(s));

/** A patch of open ground w × h, well away from both fountains and the base buildings. */
function openPatch(b: Battle, w: number, h: number, skip = 0): { x: number; y: number } {
  const free = (x: number, y: number) => x > 1 && y > 1 && x < b.w - 2 && y < b.h - 2 && !b.land[y * b.w + x] && b.bAt[y * b.w + x] < 0 && !b.height[y * b.w + x] && !b.ramp[y * b.w + x];
  let found = 0;
  for (let y = Math.floor(b.h / 2) - 20; y < b.h - h - 2; y++)
    for (let x = 4; x < b.w - w - 4; x++) {
      let ok = true;
      for (let yy = y - 2; yy < y + h + 2 && ok; yy++) for (let xx = x - 2; xx < x + w + 2 && ok; xx++) if (!free(xx, yy)) ok = false;
      if (!ok) continue;
      if (b.fountains.some((f) => Math.hypot(f.x - x, f.y - y) < FOUNTAIN_CLEAR + 11)) continue;
      if (found++ === skip) return { x, y };
    }
  throw new Error("No open ground");
}

/** Keep only these heroes (no one else about, and no waves for a while). */
function alone(b: Battle, ...keep: BUnit[]) {
  b.units = b.units.filter((u) => keep.includes(u));
  b.byId = new Map(keep.map((u) => [u.id, u]));
  b.nextWave = 999;
  b.nextDrop = 999;
}

/** A sheep's building at (x, y): it stands just below and builds up. */
function put(b: Battle, sheep: BUnit, x: number, y: number, id: Parameters<typeof buildAt>[3]): BBuilding {
  place(b, sheep, x, y + 1);
  sheep.hero!.gold = Math.max(sheep.hero!.gold, 5000);
  expect(buildAt(b, sheep, "up", id), whyNotBuild(b, sheep, "up", id) ?? "").toBe(true);
  return b.buildings.get(b.bAt[y * b.w + x])!;
}

describe("Flock & Fangs: Battle", () => {
  it("makes five big maps, each with main lanes, side trails and two bases: a core, its two towers, and a fold and three towers down each main lane", () => {
    expect(BATTLE_MAP_IDS).toHaveLength(10);
    for (const id of BATTLE_MAP_IDS) {
      const def = BATTLE_MAPS[id];
      expect(Math.max(def.w, def.h), id).toBeGreaterThanOrEqual(144);
      expect(def.sides.length, id).toBeGreaterThanOrEqual(2);
      const b = game(id);
      const mains = def.lanes.length;
      expect(b.mains).toBe(mains);
      expect(b.lanes).toHaveLength(mains + def.sides.length);
      for (const team of [SUN, MOON]) {
        const mine = structs(b, team);
        expect(mine.filter((s) => s.kind === "core")).toHaveLength(1);
        expect(mine.filter((s) => s.kind === "pen")).toHaveLength(mains);
        expect(mine.filter((s) => s.kind === "tower")).toHaveLength(3 * mains + 2);
        for (const tier of [TIER.outer, TIER.mid, TIER.inner]) expect(mine.filter((s) => s.tier === tier)).toHaveLength(mains);
        // Nothing sits on water, lava, rock or open sky.
        for (const s of mine)
          for (let y = s.y; y < s.y + s.size; y++) for (let x = s.x; x < s.x + s.size; x++) expect(b.land[y * b.w + x], `${id} ${s.kind}`).toBe(0);
      }
      // The two bases mirror each other across the map.
      expect(b.cores[0].x + b.cores[1].x).toBeCloseTo(b.w, -1);
    }
  });

  it("joins up every map: fighters can walk every lane and trail to the other core, and a bear can get there too", () => {
    for (const id of BATTLE_MAP_IDS) {
      const b = game(id);
      for (const team of [SUN, MOON] as Team[]) {
        b.lanes.forEach((path, li) => {
          const start = path.pts[team === SUN ? 0 : path.pts.length - 1];
          // Somewhere near where the lane leaves home leads to the other side's core.
          let best = Infinity;
          for (let y = Math.floor(start.y) - 3; y <= Math.floor(start.y) + 3; y++)
            for (let x = Math.floor(start.x) - 3; x <= Math.floor(start.x) + 3; x++) if (x >= 0 && y >= 0 && x < b.w && y < b.h) best = Math.min(best, b.fields[team][li][y * b.w + x]);
          expect(best, `${id} team ${team} lane ${li}`).toBeLessThan(Infinity);
        });
      }
      // A bear (two tiles across, on foot) can walk from Team Moon's fountain to Team Sun's core.
      const bear = b.units.find((u) => u.kind === "bear" && u.team === MOON)!;
      const seen = new Set<number>();
      const start = bear.y * b.w + bear.x;
      const queue = [start];
      seen.add(start);
      let reached = false;
      const core = structs(b, SUN).find((s) => s.kind === "core")!;
      while (queue.length && !reached) {
        const k = queue.shift()!;
        const x = k % b.w;
        const y = (k - x) / b.w;
        if (Math.abs(x - core.x) <= 5 && Math.abs(y - core.y) <= 5) reached = true;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const n = (y + dy) * b.w + x + dx;
          if (seen.has(n) || !fits(b, bear, x + dx, y + dy)) continue;
          seen.add(n);
          queue.push(n);
        }
      }
      expect(reached, id).toBe(true);
    }
  });

  it("makes the same map from the same seed", () => {
    const a = game("sky", TEN, 3);
    const c = game("sky", TEN, 3);
    expect(Array.from(a.ground)).toEqual(Array.from(c.ground));
  });

  it("puts plank bridges one tile wide over the rivers: a sheep fits over them, a hunter doesn't", () => {
    for (const id of ["valley", "bridges"] as const) {
      const b = game(id);
      const sheep = b.units.find((u) => u.kind === "sheep")!;
      const wolf = b.units.find((u) => u.kind === "wolf")!;
      const planks: number[] = [];
      for (let k = 0; k < b.w * b.h; k++) if (b.ground[k] === GROUND.bridge && b.laneOf[k] === -1) planks.push(k);
      expect(planks.length, id).toBeGreaterThan(0);
      const narrow = planks.filter((k) => {
        const x = k % b.w;
        const y = (k - x) / b.w;
        return fits(b, sheep, x, y) && [0, 1].every((ox) => [0, 1].every((oy) => !fits(b, wolf, x - ox, y - oy)));
      });
      expect(narrow.length, id).toBeGreaterThan(0);
    }
  });

  it("puts sheep and hunters on both sides", () => {
    const b = game();
    for (const team of [SUN, MOON]) {
      const kinds = b.units.filter((u) => u.hero && u.team === team).map((u) => u.kind);
      expect(kinds).toContain("sheep");
      expect(kinds.filter((k) => k !== "sheep").length).toBeGreaterThan(0);
    }
    // The computer fills a side with about two sheep to three hunters, each kind of hunter.
    const five = computerHeroes([], 5);
    expect(five.filter((k) => k === "sheep")).toHaveLength(2);
    expect(new Set(five.filter((k) => k !== "sheep"))).toEqual(new Set(["wolf", "bear", "dragon"]));
    expect(computerHeroes(["wolf", "wolf"], 4).filter((k) => k === "sheep").length).toBeGreaterThan(0);
  });

  it("makes towers stronger the nearer they are to the base, and the core shoots back", () => {
    const order = [TIER.outer, TIER.mid, TIER.inner, TIER.base];
    for (let i = 1; i < order.length; i++) {
      expect(STRUCT_STATS[order[i]].hp).toBeGreaterThan(STRUCT_STATS[order[i - 1]].hp);
      expect(STRUCT_STATS[order[i]].dmg).toBeGreaterThan(STRUCT_STATS[order[i - 1]].dmg);
    }
    expect(STRUCT_STATS[TIER.core].dmg).toBeGreaterThan(0);
    const b = game();
    for (const s of structs(b, SUN)) expect(s.maxHp).toBe(STRUCT_STATS[s.tier].hp);
  });

  it("knocks a base down in order: outer, middle and inner towers, then the fold; the base towers after an inner one; the core last", () => {
    const b = game();
    const lane0 = structs(b, MOON).filter((s) => s.lane === 0);
    const [outer, mid, inner, pen] = [TIER.outer, TIER.mid, TIER.inner, TIER.pen].map((t) => lane0.find((s) => s.tier === t)!);
    const bases = structs(b, MOON).filter((s) => s.tier === TIER.base);
    const core = structs(b, MOON).find((s) => s.tier === TIER.core)!;
    expect([vulnerable(b, outer), vulnerable(b, mid), vulnerable(b, inner), vulnerable(b, pen), vulnerable(b, bases[0]), vulnerable(b, core)]).toEqual([true, false, false, false, false, false]);
    const knock = (s: BBuilding) => {
      s.dead = true;
      s.hp = 0;
      b.wallVersion++;
    };
    knock(outer);
    expect([vulnerable(b, mid), vulnerable(b, inner)]).toEqual([true, false]);
    knock(mid);
    expect([vulnerable(b, inner), vulnerable(b, pen)]).toEqual([true, false]);
    knock(inner);
    expect([vulnerable(b, pen), vulnerable(b, bases[0]), vulnerable(b, core)]).toEqual([true, true, false]);
    knock(bases[0]);
    expect(vulnerable(b, core)).toBe(false);
    knock(bases[1]);
    expect(vulnerable(b, core)).toBe(true);
  });

  it("lets a base's buildings shrug off a hero who comes without fighters", () => {
    const b = game("pass", [
      { kind: "sheep", team: SUN, pilot: null },
      { kind: "bear", team: MOON, pilot: "me" },
    ]);
    const bear = heroOf(b)!;
    const tower = structs(b, SUN).find((s) => s.tier === TIER.outer)!;
    place(b, bear, tower.x + tower.size, tower.y);
    alone(b, bear);
    const before = tower.hp;
    bear.nextAttack = 0;
    stepBattle(b, 0.05, { me: noInput() }, seeded(1));
    const dealt = before - tower.hp;
    expect(dealt).toBeGreaterThan(0);
    expect(dealt).toBeCloseTo(UNITS.bear.dmg * UNITS.bear.vsBuild * GUARDED, 0);
  });

  it("sends a wave from each fold every half minute, and now and then a squad down each side trail", () => {
    const b = game("valley");
    b.units.forEach((u) => (u.ready = 1e9));
    stepBattle(b, WAVE_FIRST + 0.1, {}, seeded(2));
    const fighters = b.units.filter((u) => !u.hero);
    for (const team of [SUN, MOON] as Team[]) {
      const mine = fighters.filter((u) => u.team === team);
      for (let li = 0; li < b.mains; li++) expect(mine.filter((u) => u.lane === li).length).toBeGreaterThanOrEqual(5);
      // Side trails take turns: a squad of four down half of them each wave.
      for (let li = b.mains; li < b.lanes.length; li++) expect(mine.filter((u) => u.lane === li)).toHaveLength((1 + li) % 2 === 0 ? 4 : 0);
    }
    expect(new Set(fighters.filter((u) => u.team === SUN).map((u) => u.kind))).toEqual(new Set(["ram", "slinger", "dog"]));
    expect(new Set(fighters.filter((u) => u.team === MOON).map((u) => u.kind))).toEqual(new Set(["cub", "crow", "bat"]));
    // One main lane: bigger waves.
    const p = game("pass");
    stepBattle(p, WAVE_FIRST + 0.1, {}, seeded(2));
    expect(p.units.filter((u) => !u.hero && u.team === MOON && u.lane === 0)).toHaveLength(10);
    expect(p.nextWave).toBeCloseTo(WAVE_FIRST + WAVE_EVERY, 5);
  });

  it("gives sheep a pebble that hits whatever's near, and hunters 2½ times the bite on sheep", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
      { kind: "wolf", team: SUN, pilot: "w2" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    const mate = heroOf(b, "w2")!;
    const at = openPatch(b, 8, 4);
    alone(b, sheep, wolf, mate);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 3, at.y);
    place(b, mate, at.x + 30, at.y + 30);
    sheep.nextAttack = 0;
    wolf.nextAttack = 99;
    const hp = wolf.hp;
    stepBattle(b, 0.05, {}, seeded(3));
    expect(hp - wolf.hp).toBeCloseTo(UNITS.sheep.dmg * (1 - UNITS.wolf.armor), 0);
    // The wolf right beside the sheep.
    place(b, wolf, at.x + 1, at.y);
    wolf.nextAttack = 0;
    sheep.nextAttack = 99;
    const before = sheep.hp;
    stepBattle(b, 0.05, {}, seeded(3));
    expect(before - sheep.hp).toBeGreaterThan(UNITS.wolf.dmg * (HUNTER_VS_SHEEP - 0.1));
    expect(before - sheep.hp).toBeLessThan(UNITS.wolf.dmg * (HUNTER_VS_SHEEP + 0.1));
  });

  it("sells items for trophies and know-how and powerups for gold, at home only", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    expect([sheep.hero.gold, sheep.hero.trophies]).toEqual([START_GOLD, START_TROPHIES]);
    expect(whyNotBuy(b, sheep, "sling")).toBeNull();
    expect(buy(b, sheep, "sling")).toBe(true);
    expect(sheep.hero.items.sling).toBe(1);
    expect([sheep.hero.gold, sheep.hero.trophies]).toEqual([START_GOLD, START_TROPHIES - ITEMS.sling.costs[0]]);
    expect(whyNotBuy(b, sheep, "bell")).toMatch(/trophies/);
    expect(whyNotBuy(b, wolf, "sling")).toMatch(/sheep/);
    expect(whyNotBuy(b, sheep, "fangs")).toMatch(/hunters/);
    expect(whyNotBuy(b, sheep, "bomb")).toMatch(/hunters/);
    expect(whyNotBuy(b, wolf, "masonry")).toMatch(/sheep/);
    // Know-how costs gold.
    expect(buy(b, sheep, "masonry")).toBe(true);
    expect(sheep.hero.tech.masonry).toBe(1);
    expect(sheep.hero.gold).toBe(0);
    sheep.hero.trophies = 5000;
    const hp = sheep.maxHp;
    buy(b, sheep, "wool");
    expect(sheep.maxHp).toBe(hp + 230);
    // A hunter's powerups, five to a pouch.
    wolf.hero.gold = 5000;
    for (let i = 0; i < 5; i++) expect(buy(b, wolf, "bomb")).toBe(true);
    expect(whyNotBuy(b, wolf, "bomb")).toMatch(/pouch/);
    // Away from home, no shop.
    place(b, sheep, Math.floor(b.w / 2), Math.floor(b.h / 2));
    expect(whyNotBuy(b, sheep, "wool")).toMatch(/home/);
  });

  it("lets a sheep build free hay fences nobody walks through (its own side neither), 50 at most (the oldest goes)", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: SUN, pilot: "mate" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const mate = heroOf(b, "mate")!;
    const wolf = heroOf(b, "w")!;
    const at = openPatch(b, 4, 3);
    place(b, sheep, at.x, at.y + 1);
    sheep.hero.gold = 0;
    expect(whyNotBuild(b, sheep, "up", "hay")).toBeNull();
    expect(whyNotBuild(b, sheep, "up", "stone")).toMatch(/Masonry/);
    stepBattle(b, 0.05, { me: { ...noInput("hay"), act: "up" }, mate: noInput(), w: noInput() }, seeded(3));
    const fence = b.buildings.get(b.bAt[at.y * b.w + at.x])!;
    expect(fence.kind).toBe("hay");
    expect(Math.floor(sheep.hero.gold)).toBe(0);
    // Nobody gets through: its own side neither.
    expect(fits(b, mate, at.x, at.y - 1)).toBe(false);
    expect(fits(b, wolf, at.x, at.y - 1)).toBe(false);
    expect(fits(b, sheep, at.x, at.y)).toBe(false);
    // Fifty at most: the next one takes the oldest away.
    let made = 1;
    for (let skip = 1; made < WALL_MAX + 1; skip++) {
      const p = openPatch(b, 1, 2, skip * 3);
      if (b.bAt[p.y * b.w + p.x] >= 0) continue;
      b.t += 0.01;
      put(b, sheep, p.x, p.y, "hay");
      made++;
    }
    expect(mineOf(b, sheep, "wall")).toHaveLength(WALL_MAX);
    expect(fence.dead).toBe(true);
  });

  it("lets a sheep put towers up right by the other side's towers (but not by their fountain), once it knows how", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    sheep.hero.gold = 5000;
    const theirs = structs(b, MOON).find((s) => s.tier === TIER.outer)!;
    let ok = false;
    for (let dx = -3; dx <= 3 && !ok; dx++)
      for (let dy = -3; dy <= 3 && !ok; dy++) {
        const x = theirs.x + dx;
        const y = theirs.y + dy;
        if (b.land[y * b.w + x] || b.bAt[y * b.w + x] >= 0 || b.land[(y - 1) * b.w + x] || b.bAt[(y - 1) * b.w + x] >= 0) continue;
        place(b, sheep, x, y);
        expect(whyNotBuild(b, sheep, "up", "catapult")).toMatch(/Siegecraft/);
        sheep.hero.tech.siege = 1;
        expect(whyNotBuild(b, sheep, "up", "catapult")).toBeNull();
        expect(buildAt(b, sheep, "up", "catapult")).toBe(true);
        ok = true;
      }
    expect(ok).toBe(true);
    expect(BUILDS.catapult.tower!.range).toBeGreaterThanOrEqual(9);
    // Not by their fountain.
    const f = b.fountains[MOON];
    place(b, sheep, Math.round(f.x) + 2, Math.round(f.y) + 2);
    expect(whyNotBuild(b, sheep, "up", "hay")).toMatch(/fountain/);
    // Nor in your own fountain's pool.
    const mine = b.fountains[SUN];
    place(b, sheep, Math.floor(mine.x), Math.floor(mine.y) + 1);
    expect(whyNotBuild(b, sheep, "up", "hay")).toMatch(/fountain/);
  });

  it("earns gold from money farms, upgrades a clover farm to a gold mine, and pays whoever knocks one down", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 4, 4);
    const farm = put(b, sheep, at.x, at.y, "clover");
    expect(farm.kind).toBe("clover");
    expect(sheep.hero.gold).toBe(5000 - BUILDS.clover.cost);
    const gold = sheep.hero.gold;
    stepBattle(b, 10, {}, seeded(4));
    expect(sheep.hero.gold - gold).toBeCloseTo(10 * (1 + BUILDS.clover.earns! * farmBonus(b, SUN, at.x, at.y)), 0);
    // ⬆: into a gold mine, with Mining.
    expect(upgradeOf(b, sheep, "up")!.why).toMatch(/Mining/);
    sheep.hero.tech.mining = 1;
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect(farm.kind).toBe("goldmine");
    // A wolf knocks it down: 150 gold.
    place(b, sheep, at.x + 30, at.y + 30);
    place(b, wolf, at.x + 1, at.y);
    farm.hp = 1;
    wolf.nextAttack = 0;
    const wolfGold = wolf.hero.gold;
    stepBattle(b, 0.05, {}, seeded(4));
    expect(farm.dead).toBe(true);
    expect(wolf.hero.gold - wolfGold).toBeGreaterThan(BUILDS.goldmine.bounty!);
    expect(wolf.hero.farmsBroken).toBe(1);
  });

  it("levels a tower up with ⬆ (three levels), then makes a top sling tower a wizard tower (with Wizardry)", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    const at = openPatch(b, 2, 2);
    const tower = put(b, sheep, at.x, at.y, "slingtower");
    const hp = tower.maxHp;
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect(tower.level).toBe(3);
    expect(tower.maxHp).toBeGreaterThan(hp);
    expect(upgradeOf(b, sheep, "up")!.why).toMatch(/Wizardry/);
    sheep.hero.tech.wizardry = 1;
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect([tower.kind, tower.level]).toEqual(["wizard", 1]);
    expect(BUILDS.wizard.tower!.dmg).toBeGreaterThan(BUILDS.slingtower.tower!.dmg * 2);
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect(tower.level).toBe(2);
  });

  it("brings a fallen hero back at its fountain, and gives whoever caught it trophies", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 4, 4);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 1, at.y);
    sheep.hp = 5;
    wolf.nextAttack = 0;
    const trophies = wolf.hero.trophies;
    stepBattle(b, 0.05, { me: noInput(), w: noInput() }, seeded(4));
    expect(sheep.dead).toBe(true);
    expect(wolf.hero.kills).toBe(1);
    expect(wolf.hero.trophies - trophies).toBe(KILL_TROPHIES);
    expect(b.kills[MOON]).toBe(1);
    stepBattle(b, sheep.hero.respawnAt - b.t + 0.1, { me: noInput(), w: noInput() }, seeded(4));
    expect(sheep.dead).toBe(false);
    expect(Math.hypot(sheep.x - b.fountains[SUN].x, sheep.y - b.fountains[SUN].y)).toBeLessThan(BASE_R);
    expect(sheep.hp).toBe(sheep.maxHp);
  });

  it("gives hunters skill trees: a point a level, tiers that open as they go, active skills on keys 1–6", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const wolf = heroOf(b)!;
    expect(wolf.hero.points).toBe(1);
    expect(whyNotLearn(wolf, "maul")).toMatch(/bear/);
    expect(whyNotLearn(wolf, "howl")).toMatch(/level 5/);
    expect(learnSkill(b, wolf, "pounce")).toBe(true);
    expect(wolf.hero.slots).toEqual(["pounce"]);
    expect(whyNotLearn(wolf, "lope")).toMatch(/points/);
    // Its key casts it, then it waits.
    expect(castSlot(b, wolf, 1)).toBe(true);
    expect(castSlot(b, wolf, 1)).toBe(false);
    expect(wolf.hero.ready.pounce).toBeGreaterThan(b.t);
    // Level 5: the second tier, once two points are spent.
    wolf.hero.level = 5;
    wolf.hero.points = 6;
    expect(whyNotLearn(wolf, "howl")).toMatch(/Spend 2/);
    expect(learnSkill(b, wolf, "lope")).toBe(true);
    expect(learnSkill(b, wolf, "howl")).toBe(true);
    expect(wolf.hero.slots).toEqual(["pounce", "lope", "howl"]);
    // A passive skill makes you stronger without taking a key.
    const crit = wolf.hero.stat.crit;
    expect(learnSkill(b, wolf, "keenfangs")).toBe(true);
    expect(wolf.hero.stat.crit).toBeGreaterThan(crit);
    expect(wolf.hero.slots).toEqual(["pounce", "lope", "howl"]);
    // Number keys cast through the game's input.
    const at = openPatch(b, 4, 4);
    place(b, wolf, at.x, at.y);
    stepBattle(b, 0.05, { me: { ...noInput(), ability: 3 }, s: noInput() }, seeded(5));
    expect(wolf.hero.ready.howl).toBeGreaterThan(b.t);
    // Lots of skills to choose from, every one a hunter's own (none shared): some active, some always on.
    expect(Object.values(SKILLS).every((s) => s.kind !== "any")).toBe(true);
    for (const kind of ["wolf", "bear", "dragon"] as const) {
      const own = Object.values(SKILLS).filter((s) => s.kind === kind);
      expect(own.length).toBeGreaterThanOrEqual(14);
      expect(own.some((s) => s.effect.type === "passive")).toBe(true);
      expect(new Set(own.map((s) => s.effect.type)).size).toBeGreaterThanOrEqual(5);
    }
    expect(SLOTS).toBe(6);
  });

  it("gives hunters powerups that knock down many farms and fences at once", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "bear", team: MOON, pilot: "b" },
    ]);
    const sheep = heroOf(b)!;
    const bear = heroOf(b, "b")!;
    alone(b, sheep, bear);
    const at = openPatch(b, 12, 8);
    // A row of fences and a clover farm five tiles ahead of the bear.
    const row = [0, 1, 2].map((dy) => put(b, sheep, at.x + 7, at.y + 1 + dy * 2, dy === 1 ? "clover" : "hay"));
    place(b, sheep, at.x + 40, at.y + 30);
    place(b, bear, at.x, at.y + 2);
    bear.fx = 1;
    bear.fy = 0;
    expect(firePowerup(b, bear, "bomb")).toBe(false);
    bear.hero.pouch.bomb = 1;
    expect(firePowerup(b, bear, "bomb")).toBe(true);
    stepBattle(b, 1, {}, seeded(6));
    expect(row.every((s) => s.dead)).toBe(true);
    expect(bear.hero.pouch.bomb).toBe(0);
    // A sheep can't use a hunter's powerups; meat heals anyone.
    sheep.hero.pouch.bomb = 1;
    expect(firePowerup(b, sheep, "bomb")).toBe(false);
    sheep.hp = 10;
    sheep.hero.pouch.meat = 1;
    expect(firePowerup(b, sheep, "meat")).toBe(true);
    expect(sheep.hp).toBeGreaterThan(sheep.maxHp / 2);
  });

  it("drops gold about the map for whoever walks over it", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    stepBattle(b, 30, { me: noInput(), w: noInput() }, seeded(7));
    expect(b.drops.size).toBeGreaterThan(0);
    expect(b.drops.size).toBeLessThanOrEqual(b.dropMax);
    const sheep = heroOf(b)!;
    const [k, v] = [...b.drops][0];
    const gold = sheep.hero.gold;
    place(b, sheep, k % b.w, Math.floor(k / b.w));
    stepBattle(b, 0.05, { me: noInput(), w: noInput() }, seeded(7));
    expect(b.drops.has(k)).toBe(false);
    expect(sheep.hero.gold - gold).toBeGreaterThanOrEqual(v);
  });

  it("levels hunters up and spends their points; sheep buy and build", () => {
    const b = game();
    stepBattle(b, 240, {}, seeded(6));
    const hunters = b.units.filter((u) => u.hero && u.kind !== "sheep");
    const sheep = b.units.filter((u) => u.hero && u.kind === "sheep");
    expect(Math.max(...hunters.map((u) => u.hero!.level))).toBeGreaterThan(2);
    expect(hunters.some((u) => u.hero!.slots.length > 1)).toBe(true);
    expect(sheep.every((u) => u.hero!.level === 1)).toBe(true);
    expect(sheep.some((u) => Object.keys(u.hero!.items).length > 1)).toBe(true);
    expect([...b.buildings.values()].some((s) => s.kind === "clover" || s.kind === "goldmine")).toBe(true);
  }, 60000);

  it("plays a whole game by itself on every map, to a winner or a draw", () => {
    for (const id of BATTLE_MAP_IDS) {
      const b = createBattle({ map: id, minutes: 5, heroes: TEN }, seeded(21));
      const runner = seeded(22);
      while (!b.over) stepBattle(b, 0.25, {}, runner);
      expect(b.t, id).toBeLessThanOrEqual(5 * 60 + 0.3);
      expect(b.kills[0] + b.kills[1] + b.units.reduce((n, u) => n + (u.hero?.minions ?? 0), 0), id).toBeGreaterThan(0);
      expect(b.events.at(-1)!.text, id).toMatch(/win|draw/i);
    }
  }, 180000);

  it("plays the same game twice from the same seed", () => {
    const run = () => {
      const b = createBattle({ map: "bridges", minutes: 15, heroes: TEN }, seeded(31));
      stepBattle(b, 120, {}, seeded(32));
      return [b.kills.join(), b.units.length, b.units.map((u) => `${u.x},${u.y},${Math.round(u.hp)}`).join(";")];
    };
    expect(run()).toEqual(run());
  }, 60000);

  it("scores a winning game higher", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: null },
    ]);
    b.over = true;
    b.winner = SUN;
    const won = battleScore(b);
    b.winner = MOON;
    expect(won).toBeGreaterThan(battleScore(b));
  });

  it("sends the game from the host's screen to the others", () => {
    const host = game();
    const guest = game();
    stepBattle(host, 90, {}, seeded(41));
    expect(host.units.some((u) => u.team === NEUTRAL)).toBe(true);
    [...host.buildings.values()][0].paint = "gold";
    applySnapshot(guest, JSON.parse(JSON.stringify(snapshotOf(host, true, 0))));
    expect(guest.t).toBeCloseTo(host.t, 1);
    expect(guest.units.map((u) => [u.id, u.kind, u.team, u.x, u.y, Math.round(u.hp)])).toEqual(host.units.map((u) => [u.id, u.kind, u.team, u.x, u.y, Math.round(u.hp)]));
    const heroBits = (b: Battle) => b.units.filter((u) => u.hero).map((u) => [u.hero!.name, Math.round(u.hero!.gold), Math.round(u.hero!.trophies), u.hero!.level, JSON.stringify(u.hero!.items), u.hero!.slots.join()]);
    expect(heroBits(guest)).toEqual(heroBits(host));
    expect([...guest.buildings.values()].map((s) => [s.id, s.kind, Math.round(s.hp), s.dead, s.level, s.paint])).toEqual([...host.buildings.values()].map((s) => [s.id, s.kind, Math.round(s.hp), s.dead, s.level, s.paint]));
    expect([...guest.drops]).toEqual([...host.drops]);
  }, 30000);

  it("plans an online game: everyone plays the side and hero they picked, seven a side at most, the computer the rest", () => {
    expect(SIDE_MAX).toBe(7);
    const people = [
      { id: "a", name: "Ann", role: { kind: "sheep" as HeroKind, team: MOON as Team } },
      { id: "b", name: "Bo", role: { kind: "wolf" as HeroKind, team: SUN as Team } },
      ...Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, role: { kind: "bear" as HeroKind, team: SUN as Team } })),
    ];
    const g = planBattle(people, { map: "rift", sun: 3, moon: 2, minutes: 15 }, 7, 1);
    const sun = g.options.heroes.filter((h) => h.team === SUN);
    const moon = g.options.heroes.filter((h) => h.team === MOON);
    expect(sun).toHaveLength(7);
    expect(sun.every((h) => h.pilot)).toBe(true);
    // The eighth and ninth to pick Sun play for Moon.
    expect(moon.filter((h) => h.pilot)).toHaveLength(3);
    expect(battleSideIn(g, "a")).toBe(MOON);
    expect(battleSideIn(g, "b")).toBe(SUN);
    expect(battleSideIn(g, "nobody")).toBeNull();
    const b = createBattle(g.options, seeded(g.seed));
    expect(heroOf(b, "a")!.hero.name).toBe("Ann");
    expect(heroOf(b, "a")!.team).toBe(MOON);
    // The computer fills up with a mix.
    const few = planBattle([{ id: "a", name: "Ann", role: { kind: "sheep", team: SUN } }], { map: "valley", sun: 5, moon: 5, minutes: 20 }, 1, 1);
    for (const team of [SUN, MOON]) {
      const kinds = few.options.heroes.filter((h) => h.team === team).map((h) => h.kind);
      expect(kinds).toHaveLength(5);
      expect(kinds).toContain("sheep");
      expect(kinds.filter((k) => k !== "sheep").length).toBeGreaterThanOrEqual(2);
    }
    // The host keeps a guest's one-off presses till the game uses them.
    const held = noInput();
    mergeBattleInput(held, { id: "x", move: [1, 0], act: "up", build: "hay", ability: 2, recall: false, buy: "sling", use: "bomb", learn: "pounce", sell: "wool", tint: "blue", tintAt: 7, target: 42 });
    mergeBattleInput(held, { id: "x", move: null, act: null, build: "upgrade", ability: 0, recall: false, buy: null, use: null, learn: null, sell: null, tint: null, tintAt: -1, target: -1 });
    expect([held.move, held.act, held.build, held.ability, held.buy, held.use, held.learn, held.sell, held.tint, held.tintAt, held.target]).toEqual([null, "up", "upgrade", 2, "sling", "bomb", "pounce", "wool", "blue", 7, 42]);
  });

  it("gives every hero six item slots: a seventh item needs one sold first, for half its trophies back", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    sheep.hero.trophies = 5000;
    for (const id of ["sling", "bell", "bees", "rod", "flask", "wool"] as const) expect(buy(b, sheep, id)).toBe(true);
    expect(slotsUsed(sheep.hero)).toBe(ITEM_SLOTS);
    expect(whyNotBuy(b, sheep, "crown")).toMatch(/slots/);
    // Levelling up what you have takes no more room.
    expect(buy(b, sheep, "sling")).toBe(true);
    const back = sellValue(sheep.hero, "sling");
    expect(back).toBe(Math.floor((ITEMS.sling.costs[0] + ITEMS.sling.costs[1]) / 2));
    const trophies = sheep.hero.trophies;
    stepBattle(b, 0.05, { me: { ...noInput(), sell: "sling" }, w: noInput() }, seeded(8));
    expect(sheep.hero.items.sling).toBeUndefined();
    expect(Math.round(sheep.hero.trophies - trophies)).toBe(back);
    expect(buy(b, sheep, "crown")).toBe(true);
  });

  it("makes treasures much stronger than everyday items", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const wolf = heroOf(b)!;
    const sheep = heroOf(b, "s")!;
    wolf.hero.trophies = sheep.hero.trophies = 5000;
    const [hp, dmg] = [wolf.maxHp, wolf.dmg];
    buy(b, wolf, "crown");
    expect(wolf.maxHp).toBeCloseTo(hp * 1.25, 0);
    expect(wolf.dmg).toBeCloseTo(dmg * 1.25, 5);
    buy(b, wolf, "claw");
    expect(wolf.dmg).toBeCloseTo((UNITS.wolf.dmg + 30) * 1.25, 5);
    expect(wolf.hero.stat.cleave).toBeGreaterThanOrEqual(0.5);
    const shp = sheep.maxHp;
    buy(b, sheep, "fleece");
    expect(sheep.maxHp).toBe(shp + 700);
    expect(sheep.hero.stat.regen).toBe(REGEN.sheep + 6);
    for (const id of ["fleece", "crook", "crown", "boots", "eye", "claw", "heart"] as const) {
      expect(ITEMS[id].treasure).toBe(true);
      expect(ITEMS[id].costs[0]).toBeGreaterThan(30);
    }
  });

  it("pays more for money farms further toward the other side's base, in five zones up to ×5, and land deeds make room for more", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    const [sun, moon] = b.cores;
    expect(FARM_ZONES).toHaveLength(5);
    expect(FARM_ZONES[4]).toBe(5);
    // Walking from our core to theirs passes through all five, each paying more.
    const seen: number[] = [];
    for (let k = 0; k <= 20; k++) {
      const x = Math.round(sun.x + ((moon.x - sun.x) * k) / 20);
      const y = Math.round(sun.y + ((moon.y - sun.y) * k) / 20);
      const z = farmZone(b, SUN, x, y);
      if (seen.at(-1) !== z) seen.push(z);
      expect(farmBonus(b, SUN, x, y)).toBe(FARM_ZONES[z]);
    }
    expect(seen).toEqual([0, 1, 2, 3, 4]);
    expect(farmBonus(b, SUN, Math.round(sun.x), Math.round(sun.y))).toBe(1);
    expect(farmBonus(b, SUN, Math.round(moon.x), Math.round(moon.y))).toBe(5);
    expect(farmBonus(b, MOON, Math.round(sun.x), Math.round(sun.y))).toBe(5);
    expect(moneyMax(sheep.hero)).toBe(MONEY_MAX);
    sheep.hero.gold = 5000;
    for (let i = 1; i <= 3; i++) {
      expect(buy(b, sheep, "deeds")).toBe(true);
      expect(moneyMax(sheep.hero)).toBe(MONEY_MAX + i * DEED_FARMS);
    }
  });

  it("digs a gold mine deeper: gem, crystal and crown mines, each with more Mining", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    const at = openPatch(b, 2, 2);
    const farm = put(b, sheep, at.x, at.y, "clover");
    sheep.hero.tech.mining = 1;
    expect(upgradeAt(b, sheep, "up")).toBe(true);
    expect(farm.kind).toBe("goldmine");
    expect(upgradeOf(b, sheep, "up")!.why).toMatch(/Mining 2/);
    let earns = BUILDS.goldmine.earns!;
    for (const [level, kind] of [
      [2, "gemmine"],
      [3, "crystalmine"],
      [4, "crownmine"],
    ] as const) {
      sheep.hero.tech.mining = level;
      expect(upgradeAt(b, sheep, "up")).toBe(true);
      expect(farm.kind).toBe(kind);
      expect(BUILDS[kind].earns!).toBeGreaterThan(earns);
      earns = BUILDS[kind].earns!;
    }
    expect(upgradeOf(b, sheep, "up")!.why).toMatch(/doesn't upgrade/);
    expect(BUILDS.crownmine.bounty!).toBeGreaterThan(BUILDS.goldmine.bounty!);
  });

  it("has frost towers that slow (with Frost lore) in place of hive towers", () => {
    expect("beehive" in BUILDS).toBe(false);
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 8, 4);
    place(b, sheep, at.x, at.y + 1);
    expect(whyNotBuild(b, sheep, "up", "icetower")).toMatch(/Frost lore/);
    sheep.hero.tech.frostlore = 1;
    const tower = put(b, sheep, at.x, at.y, "icetower");
    place(b, sheep, at.x + 40, at.y + 30);
    place(b, wolf, at.x + 3, at.y);
    tower.nextAttack = 0;
    wolf.nextAttack = 99;
    stepBattle(b, 0.05, {}, seeded(9));
    expect(wolf.slowUntil).toBeGreaterThan(b.t + 1);
  });

  it("paints the tower right beside a sheep in one go, for gold: red hits harder, green is tougher", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 8, 4);
    // Nothing beside it: nothing to paint.
    place(b, sheep, at.x + 3, at.y + 3);
    expect(whyNotPaint(b, sheep, "red")).toMatch(/Tap one of your towers/);
    const tower = put(b, sheep, at.x, at.y, "slingtower");
    sheep.hero.buildReady = 0;
    const gold = sheep.hero.gold;
    stepBattle(b, 0.05, { me: { ...noInput(), tint: "red" }, w: noInput() }, seeded(10));
    expect(tower.paint).toBe("red");
    expect(sheep.hero.gold).toBeLessThan(gold - PAINTS.red.cost + 1);
    expect(whyNotPaint(b, sheep, "red")).toMatch(/already/);
    // Red: 35% harder.
    place(b, sheep, at.x + 40, at.y + 30);
    place(b, wolf, at.x + 3, at.y);
    tower.nextAttack = 0;
    wolf.nextAttack = 99;
    const hp = wolf.hp;
    stepBattle(b, 0.05, { me: noInput(), w: noInput() }, seeded(10));
    expect(hp - wolf.hp).toBeCloseTo(BUILDS.slingtower.tower!.dmg * 1.35 * (1 - wolf.hero.stat.armor), 0);
    // Green: much tougher (standing at its side this time).
    sheep.hero.buildReady = 0;
    place(b, sheep, at.x + 1, at.y);
    const max = tower.maxHp;
    expect(paintAt(b, sheep, "green")).toBe(true);
    expect(tower.maxHp).toBe(Math.round(max * 1.6));
    // Short of gold: not painted.
    sheep.hero.gold = 10;
    expect(whyNotPaint(b, sheep, "gold")).toMatch(/costs/);
  });

  it("shocks the other side passing between two of a sheep's shock posts, but not its own side", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
      { kind: "wolf", team: SUN, pilot: "mate" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    const mate = heroOf(b, "mate")!;
    alone(b, sheep, wolf, mate);
    const at = openPatch(b, 10, 6);
    put(b, sheep, at.x, at.y, "post");
    put(b, sheep, at.x + 6, at.y, "post");
    expect(shockPairs(b)).toHaveLength(1);
    place(b, sheep, at.x + 40, at.y + 30);
    place(b, wolf, at.x + 3, at.y);
    place(b, mate, at.x + 1, at.y - 1);
    wolf.nextAttack = mate.nextAttack = 99;
    const [hw, hm] = [wolf.hp, mate.hp];
    stepBattle(b, 0.05, {}, seeded(11));
    expect(hw - wolf.hp).toBeGreaterThan(30);
    expect(wolf.stunUntil).toBeGreaterThan(b.t);
    expect(mate.hp).toBe(hm);
    // Once a second at most.
    const h2 = wolf.hp;
    stepBattle(b, 0.3, {}, seeded(11));
    expect(h2 - wolf.hp).toBeLessThan(1);
  });

  it("lets nobody walk or soar through a sheep's fences and farms", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
      { kind: "dragon", team: MOON, pilot: "d" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    const dragon = heroOf(b, "d")!;
    alone(b, sheep, wolf, dragon);
    const at = openPatch(b, 12, 9);
    // A line of fences and clover farms across the way.
    for (let y = at.y; y < at.y + 9; y++) {
      const s = put(b, sheep, at.x + 6, y, y % 3 === 0 ? "clover" : "hay");
      s.hp = s.maxHp = 1e6;
    }
    place(b, sheep, at.x + 40, at.y + 30);
    place(b, wolf, at.x + 2, at.y + 2);
    wolf.ready = 0;
    const onFence = () => [0, 1].some((dx) => [0, 1].some((dy) => b.bAt[(wolf.y + dy) * b.w + wolf.x + dx] >= 0));
    for (let i = 0; i < 20; i++) {
      stepBattle(b, 0.25, { w: { ...noInput(), move: [1, 0] }, d: noInput(), me: noInput() }, seeded(12));
      expect(onFence()).toBe(false);
    }
    expect(wolf.x + wolf.size - 1).toBeLessThan(at.x + 6);
    // Slantwise it slides along them (and round the end), never through.
    for (let i = 0; i < 16; i++) {
      stepBattle(b, 0.25, { w: { ...noInput(), move: [1, 1] }, d: noInput(), me: noInput() }, seeded(12));
      expect(onFence()).toBe(false);
      if (wolf.y <= at.y + 7) expect(wolf.x + wolf.size - 1).toBeLessThan(at.x + 6);
    }
    // Soaring stops short of them.
    place(b, dragon, at.x + 1, at.y + 5);
    dragon.fx = 1;
    dragon.fy = 0;
    dragon.hero.skills.soar = 1;
    expect(castSkill(b, dragon, "soar")).toBe(true);
    expect(dragon.x + dragon.size - 1).toBeLessThan(at.x + 6);
  });

  it("fills wild camps, mirrored on both halves, that leave passers-by alone, fight back, pay trophies and come back", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const quiet = { me: noInput(), s: noInput() };
    expect(b.camps.length).toBeGreaterThanOrEqual(4);
    expect(b.camps.filter((c) => c.half === SUN).length).toBe(b.camps.filter((c) => c.half === MOON).length);
    b.nextWave = 999;
    stepBattle(b, CAMP_FIRST + 0.1, quiet, seeded(13));
    const camp = b.camps[0];
    const animals = camp.ids.map((id) => b.byId.get(id)!);
    expect(animals).toHaveLength(CAMP_KINDS.find((c) => c.kind === camp.kind)!.n);
    expect(animals.every((a) => a.team === NEUTRAL && a.kind === camp.kind)).toBe(true);
    // Left alone they leave you alone; but a hero right by them goes for them by itself, like any enemy, and the whole camp turns on it.
    const wolf = heroOf(b)!;
    const first = animals[0];
    expect(animals.every((a) => a.target < 0)).toBe(true);
    place(b, wolf, first.x + 1, first.y);
    wolf.nextAttack = 0;
    stepBattle(b, 1, quiet, seeded(13));
    expect(animals.some((a) => a.hp < a.maxHp)).toBe(true);
    expect(animals.every((a) => a.dead || a.target === wolf.id)).toBe(true);
    // Go for one in particular (I J K L or a tap).
    wolf.hero.force = first.id;
    wolf.hero.forceUntil = b.t + 10;
    wolf.nextAttack = 0;
    const hp = first.hp;
    stepBattle(b, 0.05, quiet, seeded(13));
    expect(first.hp).toBeLessThan(hp);
    expect(animals.every((a) => a.target === wolf.id)).toBe(true);
    // Knock it out: trophies, shown over it for the wolf's eyes.
    first.hp = 1;
    wolf.nextAttack = 0;
    const trophies = wolf.hero.trophies;
    stepBattle(b, 0.05, quiet, seeded(13));
    expect(first.dead).toBe(true);
    expect(wolf.hero.trophies - trophies).toBeCloseTo(UNITS[first.kind].bounty, 5);
    expect(b.shots.some((s) => s.kind === "trophy" && s.who === wolf.id)).toBe(true);
    // Cleared, it comes back a while later.
    for (const a of animals) a.dead = true;
    stepBattle(b, 0.05, quiet, seeded(13));
    expect(camp.ids).toHaveLength(0);
    expect(camp.respawnAt).toBeCloseTo(b.t + CAMP_RESPAWN, 0);
    stepBattle(b, CAMP_RESPAWN + 0.2, quiet, seeded(13));
    expect(camp.ids.length).toBe(animals.length);
  });

  it("wakes Old Tusk now and then in the middle, worth a lot to the side that brings it down", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "wolf", team: SUN, pilot: "mate" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const quiet = { me: noInput(), mate: noInput(), s: noInput() };
    expect(b.boss.spot).not.toBeNull();
    expect(b.boss.nextAt).toBeGreaterThanOrEqual(BOSS_FIRST);
    b.boss.nextAt = 0.05;
    stepBattle(b, 0.1, quiet, seeded(14));
    const boss = b.units.find((u) => u.kind === "mammoth")!;
    expect(boss.team).toBe(NEUTRAL);
    expect(b.events.some((e) => /Old Tusk/.test(e.text))).toBe(true);
    const wolf = heroOf(b)!;
    const mate = heroOf(b, "mate")!;
    place(b, wolf, boss.x + 2, boss.y);
    place(b, mate, boss.x + 40, boss.y + 30);
    wolf.hero.force = boss.id;
    wolf.hero.forceUntil = b.t + 5;
    wolf.nextAttack = 0;
    boss.hp = 1;
    const [t1, t2, g1] = [wolf.hero.trophies, mate.hero.trophies, wolf.hero.gold];
    stepBattle(b, 0.05, quiet, seeded(14));
    expect(boss.dead).toBe(true);
    expect(wolf.hero.trophies - t1).toBe(BOSS_NEAR_TROPHIES);
    expect(mate.hero.trophies - t2).toBe(BOSS_SIDE_TROPHIES);
    expect(wolf.hero.gold - g1).toBeGreaterThan(BOSS_GOLD);
    expect(b.boss.nextAt).toBeGreaterThan(b.t);
  });

  it("sends a great wave every fifth wave: twice the fighters, and squads down every side trail", () => {
    const b = game("valley");
    b.units.forEach((u) => (u.ready = 1e9));
    const at = WAVE_FIRST + WAVE_EVERY * (GREAT_WAVE - 1);
    stepBattle(b, at - 0.2, {}, seeded(15));
    const before = b.nextId;
    stepBattle(b, 0.3, {}, seeded(15));
    expect(b.wave).toBe(GREAT_WAVE);
    const fresh = b.units.filter((u) => !u.hero && u.id >= before && u.team !== NEUTRAL);
    for (const team of [SUN, MOON]) {
      for (let li = 0; li < b.mains; li++) expect(fresh.filter((u) => u.team === team && u.lane === li).length).toBeGreaterThanOrEqual(12);
      for (let li = b.mains; li < b.lanes.length; li++) expect(fresh.filter((u) => u.team === team && u.lane === li)).toHaveLength(6);
    }
    expect(b.events.some((e) => /great wave/i.test(e.text))).toBe(true);
  });

  it("has legends, stronger still than treasures", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const wolf = heroOf(b)!;
    const sheep = heroOf(b, "s")!;
    wolf.hero.trophies = sheep.hero.trophies = 5000;
    for (const id of ["sunheart", "stormcloak", "pipes", "aegis", "dragonfang", "comet"] as const) {
      expect(ITEMS[id].legend).toBe(true);
      expect(ITEMS[id].costs[0]).toBeGreaterThan(Math.max(...ITEMS.crown.costs));
    }
    const [hp, dmg] = [wolf.maxHp, wolf.dmg];
    buy(b, wolf, "sunheart");
    expect(wolf.maxHp).toBeCloseTo(hp * 1.5, 0);
    expect(wolf.dmg).toBeCloseTo(dmg * 1.4, 5);
    buy(b, wolf, "dragonfang");
    expect(wolf.dmg).toBeCloseTo((UNITS.wolf.dmg + 100) * 1.4, 5);
    buy(b, wolf, "comet");
    expect(wolf.hero.stat.skillDmg).toBeCloseTo(1.6, 5);
    expect(wolf.hero.stat.cdr).toBeCloseTo(0.35, 5);
    // Shepherd's pipes: everything held comes twice as often.
    const haste = sheep.hero.stat.heldHaste;
    expect(buy(b, sheep, "pipes")).toBe(true);
    expect(sheep.hero.stat.heldHaste).toBeCloseTo(haste * 2, 5);
    // A wolf biting a sheep in an aegis fleece gets 40% of it back.
    expect(buy(b, sheep, "aegis")).toBe(true);
    expect(sheep.hero.stat.reflect).toBe(0.4);
    alone(b, wolf, sheep);
    const at = openPatch(b, 6, 4);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 1, at.y);
    wolf.hero.stat.crit = wolf.hero.stat.crush = wolf.hero.stat.lifesteal = 0;
    wolf.nextAttack = 0;
    sheep.nextAttack = 99;
    const [whp, shp] = [wolf.hp, sheep.hp];
    stepBattle(b, 0.05, {}, seeded(16));
    const dealt = shp - sheep.hp;
    expect(dealt).toBeGreaterThan(0);
    expect(whp - wolf.hp).toBeGreaterThan(dealt * 0.4 * 0.5);
  });

  it("lets every hero heal by itself, hunters more as they level up", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 10, 4);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 8, at.y);
    sheep.hp -= 200;
    wolf.hp -= 200;
    const [s0, w0] = [sheep.hp, wolf.hp];
    stepBattle(b, 10, {}, seeded(17));
    expect(sheep.hp - s0).toBeCloseTo(10 * REGEN.sheep, 0);
    expect(wolf.hp - w0).toBeCloseTo(10 * REGEN.hunter, 0);
    wolf.hero.level = 11;
    refreshHero(b, wolf);
    expect(wolf.hero.stat.regen).toBeCloseTo(REGEN.hunter + 10 * REGEN.perLevel, 5);
  });

  it("goes for whatever a person taps (Old Tusk too): the hero walks over and keeps at it", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    b.boss.nextAt = 0.05;
    b.nextWave = 999;
    stepBattle(b, 0.1, { me: noInput(), s: noInput() }, seeded(18));
    const boss = b.units.find((u) => u.kind === "mammoth")!;
    const wolf = heroOf(b)!;
    // Six tiles off, on open ground.
    let spot: { x: number; y: number } | null = null;
    for (let dx = 4; dx <= 10 && !spot; dx++)
      for (const sx of [1, -1])
        if (!spot && fits(b, wolf, boss.x + sx * dx, boss.y)) spot = { x: boss.x + sx * dx, y: boss.y };
    expect(spot).not.toBeNull();
    place(b, wolf, spot!.x, spot!.y);
    wolf.ready = 0;
    stepBattle(b, 0.05, { me: { ...noInput(), target: boss.id }, s: noInput() }, seeded(18));
    expect(wolf.hero.force).toBe(boss.id);
    for (let i = 0; i < 16; i++) stepBattle(b, 0.25, { me: noInput(), s: noInput() }, seeded(18));
    expect(boss.hp).toBeLessThan(boss.maxHp);
    expect(boss.target).toBe(wolf.id);
    // Targets that can't be hurt yet are refused.
    const core = [...b.buildings.values()].find((s) => s.kind === "core" && s.team === MOON)!;
    stepBattle(b, 0.05, { me: { ...noInput(), target: core.id }, s: noInput() }, seeded(18));
    expect(wolf.hero.force).not.toBe(core.id);
  });

  it("won't let a sheep wall itself in", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    const at = openPatch(b, 5, 5);
    place(b, sheep, at.x + 2, at.y + 2);
    sheep.hero.gold = 5000;
    expect(buildAt(b, sheep, "up", "hay")).toBe(true);
    expect(buildAt(b, sheep, "left", "hay")).toBe(true);
    expect(buildAt(b, sheep, "right", "hay")).toBe(true);
    expect(whyNotBuild(b, sheep, "down", "hay")).toMatch(/wall you in/);
  });

  it("has twice the items it had, with a mythic tier above the legends", () => {
    expect(ITEM_IDS.length).toBeGreaterThanOrEqual(72);
    const mythic = ITEM_IDS.filter((i) => ITEMS[i].mythic);
    expect(mythic.length).toBeGreaterThanOrEqual(6);
    const dearestLegend = Math.max(...ITEM_IDS.filter((i) => ITEMS[i].legend).map((i) => ITEMS[i].costs[0]));
    for (const id of mythic) expect(ITEMS[id].costs[0]).toBeGreaterThan(dearestLegend);
    for (const id of ITEM_IDS) {
      expect(ITEMS[id].levels).toHaveLength(ITEMS[id].costs.length);
      if (ITEMS[id].stats) expect(ITEMS[id].stats).toHaveLength(ITEMS[id].costs.length);
    }
    expect(new Set(ITEM_IDS.map((i) => ITEMS[i].emoji)).size).toBe(ITEM_IDS.length);
    // Items that just add numbers do what they say.
    const b = game("valley", [{ kind: "wolf", team: SUN, pilot: "me" }]);
    const wolf = heroOf(b)!;
    wolf.hero.trophies = 99999;
    const [hp, armor] = [wolf.maxHp, wolf.hero.stat.armor];
    buy(b, wolf, "tonic");
    expect(wolf.maxHp).toBe(hp + 150);
    buy(b, wolf, "hamsa");
    expect(wolf.hero.stat.armor).toBeCloseTo(armor + 0.06, 5);
    buy(b, wolf, "ring");
    expect(wolf.hero.stat.goldRate).toBeCloseTo(0.8, 5);
    const dmg = wolf.dmg;
    buy(b, wolf, "starcrown");
    expect(wolf.dmg).toBeCloseTo(dmg * 2, 5);
  });

  it("brings a hero with a phoenix feather back on the spot, once in a while", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    sheep.hero.trophies = 99999;
    expect(buy(b, sheep, "phoenix")).toBe(true);
    alone(b, sheep, wolf);
    const at = openPatch(b, 6, 4);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 1, at.y);
    sheep.hp = 5;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, {}, seeded(19));
    expect(sheep.dead).toBe(false);
    expect(sheep.hp).toBeGreaterThan(sheep.maxHp * 0.9);
    expect(sheep.hero.phoenixAt).toBeGreaterThan(b.t + 80);
    // Not again so soon.
    sheep.hp = 5;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, {}, seeded(19));
    expect(sheep.dead).toBe(true);
  });

  it("lets anyone sell an item anywhere, for half its trophies", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    sheep.hero.trophies = 500;
    buy(b, sheep, "honey");
    place(b, sheep, Math.floor(b.w / 2), Math.floor(b.h / 2));
    const t = sheep.hero.trophies;
    stepBattle(b, 0.05, { me: { ...noInput(), sell: "honey" } }, seeded(20));
    expect(sheep.hero.items.honey).toBeUndefined();
    expect(Math.round(sheep.hero.trophies - t)).toBe(Math.floor(ITEMS.honey.costs[0] / 2));
  });

  it("gives each hunter its own skills, and bears more ways to heal", () => {
    const b = game("valley", [
      { kind: "bear", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const bear = heroOf(b)!;
    const kinds = (k: string) => new Set(Object.keys(SKILLS).filter((id) => SKILLS[id as keyof typeof SKILLS].kind === k));
    const [wolf, bears, dragon] = [kinds("wolf"), kinds("bear"), kinds("dragon")];
    for (const id of bears) expect(wolf.has(id) || dragon.has(id)).toBe(false);
    // Hibernate: a big heal over 4 s, taking less damage meanwhile.
    bear.hero.skills.hibernate = 1;
    bear.hp = bear.maxHp / 2;
    expect(castSkill(b, bear, "hibernate")).toBe(true);
    expect(bear.hero.guard.until).toBeGreaterThan(b.t + 3);
    const hp = bear.hp;
    alone(b, bear);
    stepBattle(b, 4, { me: noInput() }, seeded(21));
    expect(bear.hp - hp).toBeGreaterThan(bear.maxHp * 0.4 - 1);
    // Thick fat: health and healing all the time.
    const regen = bear.hero.stat.regen;
    bear.hero.skills.thickfat = 2;
    refreshHero(b, bear);
    expect(bear.hero.stat.regen).toBeCloseTo(regen + 6, 5);
  });

  it("lets a charge or a pounce bound over trees, rocks and water (but never through buildings)", () => {
    const b = game("valley", [
      { kind: "bear", team: SUN, pilot: "me" },
      { kind: "sheep", team: SUN, pilot: "s" },
    ]);
    const bear = heroOf(b)!;
    const sheep = heroOf(b, "s")!;
    alone(b, bear, sheep);
    const at = openPatch(b, 14, 4);
    // A wall of rock across the way, two tiles thick.
    for (const x of [at.x + 4, at.x + 5]) for (let y = at.y - 2; y < at.y + 4; y++) b.land[y * b.w + x] = 1;
    place(b, bear, at.x, at.y);
    bear.fx = 1;
    bear.fy = 0;
    bear.hero.skills.charge = 1;
    expect(castSkill(b, bear, "charge")).toBe(true);
    expect(bear.x).toBeGreaterThan(at.x + 5);
    // A building stops it.
    for (let y = at.y - 2; y < at.y + 4; y++) b.land[y * b.w + at.x + 4] = b.land[y * b.w + at.x + 5] = 0;
    for (let y = at.y; y < at.y + 2; y++) {
      const s = put(b, sheep, at.x + 12, y, "hay");
      s.hp = s.maxHp = 1e6;
    }
    place(b, bear, at.x + 3, at.y);
    bear.hero.ready.charge = 0;
    expect(castSkill(b, bear, "charge")).toBe(true);
    expect(bear.x + bear.size - 1).toBeLessThan(at.x + 12);
  });

  it("puts great beasts in lairs about the map, back on a clock after they fall, worth trophies to every hero there", () => {
    const b = game("valley", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "wolf", team: SUN, pilot: "mate" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const quiet = { me: noInput(), mate: noInput(), s: noInput() };
    const lairs = b.camps.filter((c) => BEAST_KINDS.includes(c.kind));
    expect(lairs.length).toBeGreaterThanOrEqual(2);
    expect(lairs.filter((c) => c.half === SUN)).toHaveLength(lairs.filter((c) => c.half === MOON).length);
    b.nextWave = 999;
    stepBattle(b, BEAST_FIRST + 0.1, quiet, seeded(22));
    const lair = lairs[0];
    const beast = b.byId.get(lair.ids[0])!;
    expect(beast.size).toBe(2);
    expect(beast.team).toBe(NEUTRAL);
    // Two wolves by it: both get the full bounty.
    const wolf = heroOf(b)!;
    const mate = heroOf(b, "mate")!;
    place(b, wolf, beast.x + 2, beast.y);
    place(b, mate, beast.x - 2, beast.y);
    beast.hp = 1;
    wolf.nextAttack = 0;
    mate.nextAttack = 99;
    const [t1, t2] = [wolf.hero.trophies, mate.hero.trophies];
    stepBattle(b, 0.05, quiet, seeded(22));
    expect(beast.dead).toBe(true);
    expect(wolf.hero.trophies - t1).toBe(UNITS[beast.kind].bounty);
    expect(mate.hero.trophies - t2).toBe(UNITS[beast.kind].bounty);
    // Back on the clock.
    stepBattle(b, 0.05, quiet, seeded(22));
    expect(lair.respawnAt).toBeGreaterThan(b.t + 100);
    stepBattle(b, lair.respawnAt - b.t + 0.1, quiet, seeded(22));
    expect(lair.ids).toHaveLength(1);
  });

  it("cuts paths across the wild between lanes: wide ones and one-tile ones", () => {
    for (const id of ["valley", "rift"] as const) {
      const b = game(id);
      // Open ground well off the lanes, reachable on foot.
      let open = 0;
      for (let k = 0; k < b.w * b.h; k++) if (b.laneDist[k] > 5 && !b.land[k]) open++;
      expect(open, id).toBeGreaterThan(400);
    }
  });

  it("makes a side's fighters stronger everywhere for each fold of theirs it knocks down", () => {
    const b = game("valley");
    b.units.forEach((u) => (u.ready = 1e9));
    const pen = structs(b, MOON).find((s) => s.kind === "pen" && s.lane === 0)!;
    pen.dead = true;
    pen.hp = 0;
    b.wallVersion++;
    stepBattle(b, WAVE_FIRST + 0.1, {}, seeded(23));
    const sun = b.units.filter((u) => !u.hero && u.team === SUN);
    const moon = b.units.filter((u) => !u.hero && u.team === MOON);
    expect(sun.filter((u) => u.lane === 1).every((u) => u.power === 1 + FOLD_BOOST)).toBe(true);
    expect(sun.filter((u) => u.lane === 0).every((u) => Math.abs(u.power - MEGA * (1 + FOLD_BOOST)) < 0.01)).toBe(true);
    expect(moon.every((u) => u.power === 1)).toBe(true);
  });

  it("makes a sheep's towers shoot wild animals too", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    b.nextWave = 999;
    stepBattle(b, CAMP_FIRST + 0.1, { me: noInput() }, seeded(30));
    const camp = b.camps.find((c) => c.ids.length)!;
    const animal = b.byId.get(camp.ids[0])!;
    // A sling tower put up right by it.
    let tower: BBuilding | null = null;
    for (let dx = -4; dx <= 4 && !tower; dx++)
      for (let dy = -4; dy <= 4 && !tower; dy++) {
        const x = animal.x + dx;
        const y = animal.y + dy;
        if (Math.hypot(dx, dy) < 2 || !fits(b, sheep, x, y + 1) || b.land[y * b.w + x] || b.bAt[y * b.w + x] >= 0) continue;
        place(b, sheep, x, y + 1);
        sheep.hero.gold = 5000;
        if (!whyNotBuild(b, sheep, "up", "slingtower")) {
          buildAt(b, sheep, "up", "slingtower");
          tower = b.buildings.get(b.bAt[y * b.w + x])!;
        }
      }
    expect(tower).not.toBeNull();
    place(b, sheep, sheep.x + 40, sheep.y);
    tower!.nextAttack = 0;
    const pack = camp.ids.map((id) => b.byId.get(id)!);
    const hp = pack.reduce((n, u) => n + u.hp, 0);
    stepBattle(b, 0.3, { me: noInput() }, seeded(30));
    expect(pack.reduce((n, u) => n + u.hp, 0)).toBeLessThan(hp);
    // Stung, they go for the tower rather than the sheep far away.
    expect(pack.every((u) => u.target === tower!.id)).toBe(true);
    // And when the tower brings one down, its sheep gets the trophies, however far off it is.
    const trophies = sheep.hero.trophies;
    for (const u of pack) u.hp = 1;
    tower!.nextAttack = 0;
    stepBattle(b, 0.3, { me: noInput() }, seeded(30));
    expect(pack.some((u) => u.dead)).toBe(true);
    expect(sheep.hero.trophies).toBeGreaterThan(trophies);
  });

  it("lets a sheep buy a bigger garrison, and a new tower past the limit takes the oldest down (half its gold back)", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    sheep.hero.gold = 99999;
    expect(towerMax(sheep.hero)).toBe(TOWER_MAX);
    for (let i = 1; i <= 3; i++) {
      expect(buy(b, sheep, "garrison")).toBe(true);
      expect(towerMax(sheep.hero)).toBe(TOWER_MAX + i * GARRISON_TOWERS);
    }
    sheep.hero.tech.garrison = 0;
    const towers: BBuilding[] = [];
    for (let skip = 0; towers.length < TOWER_MAX; skip++) {
      const p = openPatch(b, 1, 2, skip * 3);
      b.t += 0.01;
      towers.push(put(b, sheep, p.x, p.y, "slingtower"));
    }
    expect(mineOf(b, sheep, "tower")).toHaveLength(TOWER_MAX);
    const gold = sheep.hero.gold;
    const p = openPatch(b, 1, 2, 999);
    b.t += 0.01;
    put(b, sheep, p.x, p.y, "slingtower");
    expect(mineOf(b, sheep, "tower")).toHaveLength(TOWER_MAX);
    expect(towers[0].dead).toBe(true);
    expect(sheep.hero.gold).toBe(gold - BUILDS.slingtower.cost + Math.floor(BUILDS.slingtower.cost / 2));
  });

  it("lets a hunter's skills do less to sheep than its bites", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 6, 4);
    place(b, sheep, at.x, at.y);
    place(b, wolf, at.x + 1, at.y);
    wolf.hero.skills.snarl = 1;
    sheep.nextAttack = 99;
    const hp = sheep.hp;
    expect(castSkill(b, wolf, "snarl")).toBe(true);
    expect(hp - sheep.hp).toBeCloseTo(50 * SPELL_VS_SHEEP, 0);
  });

  it("raises hills with cliffs and ramps: up and down only by ramps (wolves hop down), further shots from the top, misses shooting up", () => {
    const hilly = game("highlands");
    let tops = 0;
    let ramps = 0;
    for (let k = 0; k < hilly.w * hilly.h; k++) {
      if (hilly.height[k]) tops++;
      if (hilly.ramp[k]) ramps++;
    }
    expect(tops).toBeGreaterThan(1000);
    expect(ramps).toBeGreaterThan(50);
    // A hill made by hand on open ground: a step up, no ramp.
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    const at = openPatch(b, 12, 6);
    for (let y = at.y; y < at.y + 6; y++) for (let x = at.x + 5; x < at.x + 12; x++) b.height[y * b.w + x] = 1;
    place(b, sheep, at.x + 4, at.y + 2);
    sheep.ready = 0;
    stepBattle(b, 0.4, { me: { ...noInput(), move: [1, 0] }, w: noInput() }, seeded(31));
    expect(sheep.x).toBe(at.x + 4);
    // A ramp, and up it goes.
    for (let y = at.y; y < at.y + 6; y++) b.ramp[y * b.w + at.x + 5] = 1;
    stepBattle(b, 0.4, { me: { ...noInput(), move: [1, 0] }, w: noInput() }, seeded(31));
    expect(sheep.x).toBeGreaterThan(at.x + 4);
    for (let y = at.y; y < at.y + 6; y++) b.ramp[y * b.w + at.x + 5] = 0;
    // A wolf on top hops straight down; it can't come back up.
    place(b, wolf, at.x + 6, at.y + 1);
    wolf.ready = 0;
    stepBattle(b, 0.6, { me: noInput(), w: { ...noInput(), move: [-1, 0] } }, seeded(31));
    expect(wolf.x).toBeLessThan(at.x + 5);
    const x = wolf.x;
    stepBattle(b, 0.6, { me: noInput(), w: { ...noInput(), move: [1, 0] } }, seeded(31));
    expect(wolf.x + 1).toBeLessThan(at.x + 5);
    expect(wolf.x).toBeGreaterThanOrEqual(x);
    // From the top a sheep's pebble reaches further.
    place(b, sheep, at.x + 10, at.y + 2);
    expect(heightOf(b, sheep)).toBe(1);
    place(b, wolf, at.x + 10 - 1 - Math.floor(UNITS.sheep.range + HILL_REACH) + 1, at.y + 2);
    wolf.nextAttack = 99;
    sheep.nextAttack = 0;
    const hp = wolf.hp;
    stepBattle(b, 0.05, { me: noInput(), w: noInput() }, seeded(31));
    expect(wolf.hp).toBeLessThan(hp);
    // Shooting up from below: some shots miss.
    place(b, sheep, at.x + 3, at.y + 2);
    place(b, wolf, at.x + 6, at.y + 2);
    wolf.hp = wolf.maxHp = 1e6;
    let hits = 0;
    let shots = 0;
    for (let i = 0; i < 60; i++) {
      const before = wolf.hp;
      sheep.nextAttack = 0;
      wolf.nextAttack = 99;
      stepBattle(b, 0.05 + (i % 7) * 0.013, { me: noInput(), w: noInput() }, seeded(31));
      shots++;
      if (wolf.hp < before) hits++;
    }
    expect(hits).toBeGreaterThan(shots * 0.5);
    expect(hits).toBeLessThan(shots);
  });

  it("puts castles on the maps to take: they change hands when knocked down, recruit for their side, and a shrine powers its side's heroes", () => {
    for (const id of ["crater", "serpent", "crossroads", "highlands", "archipelago"] as const) {
      const def = BATTLE_MAPS[id];
      expect(def.w * def.h, id).toBeGreaterThan(BATTLE_MAPS.valley.w * BATTLE_MAPS.valley.h);
      const m = game(id);
      expect(m.castles.length, id).toBeGreaterThanOrEqual(def.castles.length * 2);
      if (def.shrine) expect(m.castles.some((c) => m.buildings.get(c)!.kind === "shrine"), id).toBe(true);
    }
    const b = game("serpent", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "sheep", team: MOON, pilot: "s" },
    ]);
    const quiet = { me: noInput(), s: noInput() };
    b.nextWave = 999;
    const keep = b.castles.map((c) => b.buildings.get(c)!).find((s) => s.kind === "keep")!;
    expect(keep.team).toBe(NEUTRAL);
    const wolf = heroOf(b)!;
    // It shoots heroes who come near.
    place(b, wolf, keep.x + 3, keep.y);
    wolf.nextAttack = 99;
    const hp = wolf.hp;
    stepBattle(b, 1.5, quiet, seeded(32));
    expect(wolf.hp).toBeLessThan(hp);
    // Knocked down: Team Sun's, and knights march out.
    keep.hp = 1;
    wolf.hero.force = keep.id;
    wolf.hero.forceUntil = b.t + 5;
    wolf.nextAttack = 0;
    const trophies = wolf.hero.trophies;
    stepBattle(b, 0.05, quiet, seeded(32));
    expect(keep.team).toBe(SUN);
    expect(keep.dead).toBe(false);
    expect(wolf.hero.trophies - trophies).toBeGreaterThanOrEqual(10);
    stepBattle(b, 5, quiet, seeded(32));
    expect(b.units.filter((u) => u.kind === "knight" && u.team === SUN)).toHaveLength(CASTLES.keep.n!);
    // The shrine: Team Sun's heroes hit harder while it's theirs.
    const shrine = b.castles.map((c) => b.buildings.get(c)!).find((s) => s.kind === "shrine")!;
    shrine.team = SUN;
    stepBattle(b, 0.05, quiet, seeded(32));
    expect(b.shrines[SUN]).toBe(1);
  });

  it("paints a tower a sheep has picked, wherever it is", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    const at = openPatch(b, 2, 2);
    const tower = put(b, sheep, at.x, at.y, "slingtower");
    place(b, sheep, at.x + 30, at.y + 20);
    sheep.hero.buildReady = 0;
    expect(whyNotPaint(b, sheep, "gold")).toMatch(/Tap one of your towers/);
    stepBattle(b, 0.05, { me: { ...noInput(), tint: "gold", tintAt: tower.id } }, seeded(33));
    expect(tower.paint).toBe("gold");
  });

  it("never lets a side knock down its own castle: once it's theirs, nobody of theirs keeps hitting it", () => {
    const b = game("serpent", [{ kind: "wolf", team: SUN, pilot: "me" }]);
    b.nextWave = 999;
    const keep = b.castles.map((c) => b.buildings.get(c)!).find((s) => s.kind === "keep")!;
    const wolf = heroOf(b)!;
    place(b, wolf, keep.x + 3, keep.y);
    keep.hp = 1;
    wolf.hero.force = keep.id;
    wolf.hero.forceUntil = b.t + 60;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, { me: noInput() }, seeded(40));
    expect(keep.team).toBe(SUN);
    expect(wolf.hero.force).toBe(-1);
    // Even still set on it (from a tap before), it doesn't hurt it.
    const hp = keep.hp;
    for (let i = 0; i < 20; i++) {
      wolf.hero.force = keep.id;
      wolf.nextAttack = 0;
      stepBattle(b, 0.1, { me: noInput() }, seeded(40));
    }
    expect(keep.hp).toBeGreaterThanOrEqual(hp);
    expect(keep.team).toBe(SUN);
  });

  it("lets wild animals mend only once nothing has hurt them for a while", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    b.nextWave = 999;
    stepBattle(b, CAMP_FIRST + 0.1, { me: noInput() }, seeded(41));
    const fox = b.byId.get(b.camps.find((c) => c.ids.length)!.ids[0])!;
    fox.hp = fox.maxHp / 2;
    fox.hurtAt = b.t;
    stepBattle(b, WILD_MEND_AFTER - 0.5, { me: noInput() }, seeded(41));
    expect(fox.hp).toBe(fox.maxHp / 2);
    stepBattle(b, 2, { me: noInput() }, seeded(41));
    expect(fox.hp).toBeGreaterThan(fox.maxHp / 2);
  });

  it("makes a sheep's towers shoot what it has picked out (tapped), if it's in reach", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
      { kind: "bear", team: MOON, pilot: "b" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    const bear = heroOf(b, "b")!;
    alone(b, sheep, wolf, bear);
    const at = openPatch(b, 12, 4);
    const tower = put(b, sheep, at.x + 2, at.y + 1, "slingtower");
    place(b, wolf, at.x + 3, at.y + 1);
    place(b, bear, at.x + 6, at.y);
    place(b, sheep, at.x + 2, at.y + 9);
    wolf.nextAttack = bear.nextAttack = sheep.nextAttack = 99;
    for (const s of structs(b, SUN)) s.nextAttack = 999;
    const quiet = { me: noInput(), w: noInput(), b: noInput() };
    // On its own it goes for the nearest hero; told, it goes for the bear.
    sheep.hero.force = bear.id;
    sheep.hero.forceUntil = b.t + 60;
    const [wh, bh] = [wolf.hp, bear.hp];
    tower.nextAttack = 0;
    stepBattle(b, 0.05, quiet, seeded(42));
    expect(bear.hp).toBeLessThan(bh);
    expect(wolf.hp).toBeGreaterThanOrEqual(wh);
  });

  it("gives sheep defences on Z X C V: a tortoise shell, a ghost veil, a mirror flock and a blink charm", () => {
    const b = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    alone(b, sheep, wolf);
    // (The bases' towers kept quiet: the defences are what's being tried.)
    for (const s of b.buildings.values()) s.nextAttack = Infinity;
    const quiet = { me: noInput(), w: noInput() };
    const at = openPatch(b, 16, 5);
    place(b, sheep, at.x + 6, at.y + 2);
    place(b, wolf, at.x + 7, at.y + 2);
    sheep.hp = sheep.maxHp = 1e5;
    sheep.nextAttack = 99;
    expect(DEFENCES.every((id) => ITEMS[id].defence && ITEMS[id].group === "sheep")).toBe(true);
    expect(whyNotDefend(b, sheep, "shell")).toMatch(/Buy/);
    expect(castSlot(b, sheep, 4)).toBe(false);
    for (const id of DEFENCES) sheep.hero.items[id] = 1;
    // A bite, then a bite in the shell: the shell's share of it.
    let hp = sheep.hp;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, quiet, seeded(43));
    const bite = hp - sheep.hp;
    expect(bite).toBeGreaterThan(20);
    expect(castSlot(b, sheep, 4)).toBe(true);
    expect(whyNotDefend(b, sheep, "shell")).toMatch(/ready in/);
    hp = sheep.hp;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, quiet, seeded(43));
    expect((hp - sheep.hp) / bite).toBeCloseTo(SHELL.mult[0], 1);
    // The ghost veil: the wolf loses it and can't touch it; it doesn't attack either.
    wolf.hero.force = sheep.id;
    wolf.hero.forceUntil = b.t + 60;
    expect(castSlot(b, sheep, 2)).toBe(true);
    expect(wolf.hero.force).toBe(-1);
    hp = sheep.hp;
    const whp = wolf.hp;
    wolf.nextAttack = 0;
    sheep.nextAttack = 0;
    stepBattle(b, 0.05, quiet, seeded(43));
    expect(sheep.hp).toBeGreaterThanOrEqual(hp);
    expect(wolf.hp).toBeGreaterThanOrEqual(whp);
    stepBattle(b, VANISH.dur[0], quiet, seeded(43));
    expect(b.t).toBeGreaterThan(sheep.hero.vanishUntil);
    // The mirror flock: copies run every way, go at a touch, and are gone in a while.
    place(b, wolf, at.x + 6, at.y - 30);
    sheep.ready = 0;
    expect(castSlot(b, sheep, 3)).toBe(true);
    const copies = b.units.filter((u) => u.kind === "decoy");
    expect(copies).toHaveLength(DECOY.n[0]);
    expect(copies.every((c) => c.owner === sheep.id)).toBe(true);
    stepBattle(b, 1, quiet, seeded(43));
    expect(copies.filter((c) => Math.hypot(c.x - sheep.x, c.y - sheep.y) >= 3).length).toBeGreaterThanOrEqual(2);
    const copy = copies[0];
    place(b, wolf, copy.x + 1, copy.y);
    wolf.hero.force = copy.id;
    wolf.hero.forceUntil = b.t + 5;
    wolf.nextAttack = 0;
    stepBattle(b, 0.05, quiet, seeded(43));
    expect(copy.dead).toBe(true);
    stepBattle(b, DECOY.dur[0], quiet, seeded(43));
    expect(b.units.some((u) => u.kind === "decoy")).toBe(false);
    // The blink charm: straight the way it's facing, there and then.
    place(b, wolf, at.x + 6, at.y - 30);
    place(b, sheep, at.x + 4, at.y + 2);
    sheep.fx = 1;
    sheep.fy = 0;
    expect(castSlot(b, sheep, 5)).toBe(true);
    expect(sheep.x - (at.x + 4)).toBeGreaterThan(2);
    expect(sheep.x - (at.x + 4)).toBeLessThanOrEqual(BLINK.range[0]);
    expect(sheep.y).toBe(at.y + 2);
    expect(castSlot(b, sheep, 5)).toBe(false);
  });

  it("lets a sheep build towers close enough to knock down their core", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    alone(b, sheep);
    for (const s of structs(b, MOON))
      if (s.kind !== "core") {
        s.dead = true;
        s.hp = 0;
      }
    b.wallVersion++;
    const core = structs(b, MOON).find((s) => s.kind === "core")!;
    const f = b.fountains[MOON];
    let tower: BBuilding | null = null;
    for (let dx = -3; dx <= core.size + 2 && !tower; dx++)
      for (let dy = -3; dy <= core.size + 2 && !tower; dy++) {
        const x = core.x + dx;
        const y = core.y + dy;
        if (Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) >= FOUNTAIN_R + 4 || b.land[y * b.w + x] || b.bAt[y * b.w + x] >= 0 || b.land[(y + 1) * b.w + x]) continue;
        place(b, sheep, x, y + 1);
        sheep.hero.gold = 5000;
        if (!whyNotBuild(b, sheep, "up", "slingtower") && buildAt(b, sheep, "up", "slingtower")) tower = b.buildings.get(b.bAt[y * b.w + x])!;
      }
    // (Nearer their fountain than anyone could build before.)
    expect(tower).not.toBeNull();
    place(b, sheep, sheep.x - 30, sheep.y);
    const hp = core.hp;
    tower!.nextAttack = 0;
    stepBattle(b, 0.3, { me: noInput() }, seeded(44));
    expect(core.hp).toBeLessThan(hp);
  });

  it("sends what a ghost veil, a shell and a mirror flock look like to the other screens", () => {
    const host = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    const sheep = heroOf(host)!;
    for (const id of DEFENCES) sheep.hero.items[id] = 1;
    castSlot(host, sheep, 2);
    castSlot(host, sheep, 3);
    castSlot(host, sheep, 4);
    const guest = game("valley", [
      { kind: "sheep", team: SUN, pilot: "me" },
      { kind: "wolf", team: MOON, pilot: "w" },
    ]);
    applySnapshot(guest, JSON.parse(JSON.stringify(snapshotOf(host, true, 0))));
    const g = heroOf(guest)!;
    expect(g.hero.vanishUntil).toBeCloseTo(sheep.hero.vanishUntil, 1);
    expect(g.hero.shellUntil).toBeCloseTo(sheep.hero.shellUntil, 1);
    expect(g.hero.itemReady.decoy).toBeCloseTo(sheep.hero.itemReady.decoy!, 1);
    expect(guest.units.filter((u) => u.kind === "decoy").map((u) => u.owner)).toEqual(host.units.filter((u) => u.kind === "decoy").map((u) => u.owner));
  });

  it("keeps a castle just taken safe for a while: nobody can attack it or take it back", () => {
    const b = game("serpent", [
      { kind: "wolf", team: SUN, pilot: "me" },
      { kind: "bear", team: MOON, pilot: "m" },
    ]);
    const quiet = { me: noInput(), m: noInput() };
    b.nextWave = 999;
    const keep = b.castles.map((c) => b.buildings.get(c)!).find((s) => s.kind === "keep")!;
    const wolf = heroOf(b)!;
    const bear = heroOf(b, "m")!;
    alone(b, wolf, bear);
    place(b, wolf, keep.x + 3, keep.y);
    keep.hp = 1;
    wolf.nextAttack = 0;
    wolf.hero.force = keep.id;
    wolf.hero.forceUntil = b.t + 2;
    stepBattle(b, 0.05, quiet, seeded(50));
    expect(keep.team).toBe(SUN);
    expect(keep.lockedUntil).toBeCloseTo(b.t + CASTLE_LOCK, 0);
    // Team Moon's bear right by it can't touch it…
    place(b, wolf, keep.x - 30, keep.y);
    place(b, bear, keep.x + 3, keep.y);
    const hp = keep.hp;
    for (let i = 0; i < 20; i++) {
      bear.nextAttack = 0;
      bear.hero.force = keep.id;
      bear.hero.forceUntil = b.t + 2;
      stepBattle(b, 0.1, quiet, seeded(50));
    }
    expect(keep.hp).toBeGreaterThanOrEqual(hp);
    expect(keep.team).toBe(SUN);
    // …till the lock wears off.
    stepBattle(b, CASTLE_LOCK, quiet, seeded(50));
    const later = keep.hp;
    place(b, bear, keep.x + 3, keep.y);
    bear.nextAttack = 0;
    bear.hero.force = keep.id;
    bear.hero.forceUntil = b.t + 2;
    stepBattle(b, 0.1, quiet, seeded(50));
    expect(keep.hp).toBeLessThan(later);
  });

  it("lets a sheep's towers knock down a castle no one holds, and take it for their side", () => {
    const b = game("serpent", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    b.nextWave = 999;
    const sheep = heroOf(b)!;
    alone(b, sheep);
    const keep = b.castles.map((c) => b.buildings.get(c)!).find((s) => s.kind === "keep")!;
    let tower: BBuilding | null = null;
    for (let dx = -3; dx <= 5 && !tower; dx++)
      for (let dy = -3; dy <= 5 && !tower; dy++) {
        const x = keep.x + dx;
        const y = keep.y + dy;
        if (b.land[y * b.w + x] || b.bAt[y * b.w + x] >= 0 || b.land[(y + 1) * b.w + x] || b.bAt[(y + 1) * b.w + x] >= 0) continue;
        place(b, sheep, x, y + 1);
        sheep.hero.gold = 5000;
        if (!whyNotBuild(b, sheep, "up", "slingtower") && buildAt(b, sheep, "up", "slingtower")) tower = b.buildings.get(b.bAt[y * b.w + x])!;
      }
    expect(tower).not.toBeNull();
    place(b, sheep, keep.x - 30, keep.y);
    keep.hp = 1;
    tower!.nextAttack = 0;
    stepBattle(b, 0.3, { me: noInput() }, seeded(51));
    expect(keep.team).toBe(SUN);
  });

  it("counts what each hero is worth, and the creeps it knocked out", () => {
    const b = game("valley", [{ kind: "sheep", team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    alone(b, sheep);
    sheep.hero.gold = 100;
    sheep.hero.trophies = 5;
    sheep.hero.items = {};
    sheep.hero.tech = {};
    sheep.hero.pouch = {};
    expect(netWorth(b, sheep)).toBe(100 + 5 * TROPHY_GOLD);
    sheep.hero.items.sling = 2;
    expect(netWorth(b, sheep)).toBe(100 + 5 * TROPHY_GOLD + (ITEMS.sling.costs[0] + ITEMS.sling.costs[1]) * TROPHY_GOLD);
    const at = openPatch(b, 2, 2);
    const tower = put(b, sheep, at.x, at.y, "slingtower");
    expect(netWorth(b, sheep)).toBeGreaterThanOrEqual(tower.spent);
    // A fox knocked out next to it counts as a creep.
    stepBattle(b, CAMP_FIRST + 0.1, { me: noInput() }, seeded(52));
    const fox = b.byId.get(b.camps.find((c) => c.ids.length)!.ids[0])!;
    place(b, sheep, fox.x + 2, fox.y);
    const creeps = sheep.hero.minions;
    fox.hp = 1;
    for (let i = 0; i < 30 && !fox.dead; i++) {
      fox.hp = Math.min(fox.hp, 1);
      sheep.nextAttack = 0;
      stepBattle(b, 0.1, { me: noInput() }, seeded(52));
    }
    expect(fox.dead).toBe(true);
    expect(sheep.hero.minions).toBeGreaterThan(creeps);
  });
});

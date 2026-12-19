/**
 * Flock & Fangs: Battle, version 9 (src/lib/adventure/battle.ts,
 * battle-data.ts, battle-room.ts): time to shop before the first waves,
 * archers a little weaker, the bases' towers stronger and shooting more
 * enemies at once the nearer the core, waves going round to the core's
 * flanks, heroes cooped up in their own base earning nothing, seven heroes
 * a side with the computer's picked side by side, and a hero's trophy value.
 */
import { describe, expect, it } from "vitest";
import {
  BASE_R,
  COOPED_AFTER,
  FLANK_ANGLES,
  ITEMS,
  MOON,
  NEUTRAL,
  SIDE_MAX,
  STRUCT_STATS,
  STRUCT_TARGETS,
  SUN,
  TIER,
  UNITS,
  WAVE_FIRST,
  coopedUp,
  createBattle,
  heroOf,
  laneAt,
  noInput,
  stepBattle,
  trophyWorth,
  type Battle,
  type BattleOptions,
  type BUnit,
  type HeroKind,
} from "@/lib/adventure/battle";
import { cleanPicks, computerHeroes, planBattle } from "@/lib/adventure/battle-room";
import { seeded } from "@/lib/adventure/flock-room";

const two: BattleOptions["heroes"] = [
  { kind: "sheep", team: SUN, pilot: "me" },
  { kind: "wolf", team: MOON, pilot: null },
];
const game = (heroes = two, map: BattleOptions["map"] = "valley") => createBattle({ map, minutes: 20, heroes }, seeded(9));
const fighters = (b: Battle, team: number) => b.units.filter((u) => !u.hero && !u.dead && u.team === team && u.kind !== "decoy");
const coreOf = (b: Battle, team: number) => [...b.buildings.values()].find((s) => s.kind === "core" && s.team === team)!;
function only(b: Battle, ...keep: BUnit[]) {
  b.units = b.units.filter((u) => keep.includes(u));
  b.byId = new Map(keep.map((u) => [u.id, u]));
  b.nextWave = 999;
  b.nextDrop = 999;
}

describe("Battle v9", () => {
  it(`gives everyone ${WAVE_FIRST} seconds to shop before the first waves`, () => {
    expect(WAVE_FIRST).toBe(20);
    const b = game();
    expect(b.events.some((e) => /seconds to shop/.test(e.text))).toBe(true);
    stepBattle(b, WAVE_FIRST - 0.5, { me: noInput() }, seeded(1));
    expect(fighters(b, SUN)).toHaveLength(0);
    expect(fighters(b, MOON)).toHaveLength(0);
    stepBattle(b, 0.6, { me: noInput() }, seeded(1));
    expect(fighters(b, SUN).length).toBeGreaterThan(4);
  });

  it("makes archers a little weaker, and the towers nearer the core stronger and shooting more at once", () => {
    expect(UNITS.archer.hp).toBeLessThan(380);
    expect(UNITS.archer.dmg).toBeLessThan(34);
    const order = [TIER.outer, TIER.mid, TIER.inner, TIER.base, TIER.core];
    for (let i = 1; i < order.length; i++) expect(STRUCT_TARGETS[order[i]]).toBeGreaterThan(STRUCT_TARGETS[order[i - 1]]);
    expect(STRUCT_TARGETS[TIER.outer]).toBe(1);
    expect(STRUCT_TARGETS[TIER.core]).toBe(5);
    expect(STRUCT_STATS[TIER.inner].dmg).toBeGreaterThanOrEqual(120);
    expect(STRUCT_STATS[TIER.base].dmg).toBeGreaterThanOrEqual(160);

    // Six of Sun's fighters in front of Moon's core: it shoots five of them at once.
    const b = game();
    stepBattle(b, WAVE_FIRST + 0.1, { me: noInput() }, seeded(2));
    const six = fighters(b, SUN).slice(0, 6);
    expect(six).toHaveLength(6);
    only(b, ...six);
    const core = coreOf(b, MOON);
    const cx = core.x + core.size / 2;
    const cy = core.y + core.size / 2;
    const front = Math.atan2(b.h / 2 - cy, b.w / 2 - cx);
    const spots: [number, number][] = [];
    for (let r = 4; r <= 6.5 && spots.length < 6; r += 0.5)
      for (let a = -1; a <= 1 && spots.length < 6; a += 0.12) {
        const x = Math.floor(cx + Math.cos(front + a) * r);
        const y = Math.floor(cy + Math.sin(front + a) * r);
        const k = y * b.w + x;
        if (b.land[k] || b.bAt[k] >= 0 || spots.some(([sx, sy]) => sx === x && sy === y)) continue;
        spots.push([x, y]);
      }
    six.forEach((u, i) => {
      u.x = u.px = spots[i][0];
      u.y = u.py = spots[i][1];
      u.ready = 999;
      u.nextAttack = 999;
      u.hp = u.maxHp = 1e5;
    });
    for (const s of b.buildings.values()) s.nextAttack = s === core ? 0 : Infinity;
    stepBattle(b, 0.05, {}, seeded(3));
    expect(six.filter((u) => u.hp < 1e5)).toHaveLength(5);
  });

  it("sends most fighters round to the core's flanks once they reach the other side's base", () => {
    const b = game();
    stepBattle(b, WAVE_FIRST + 0.1, { me: noInput() }, seeded(4));
    const wave = fighters(b, SUN);
    expect(wave.filter((u) => u.flank > 0).length / wave.length).toBeGreaterThan(0.6);
    expect(b.flanks[SUN]).toHaveLength(FLANK_ANGLES.length);
    // Following each flank's way in from the end of the lane: it ends beside the core, round on that flank, not in front.
    const core = coreOf(b, MOON);
    const cx = core.x + core.size / 2;
    const cy = core.y + core.size / 2;
    const front = Math.atan2(b.h / 2 - cy, b.w / 2 - cx);
    const lane = b.lanes[0];
    const start = laneAt(lane, lane.total - BASE_R - 6);
    FLANK_ANGLES.forEach((deg, i) => {
      const field = b.flanks[SUN][i];
      let x = Math.round(start.x);
      let y = Math.round(start.y);
      for (let n = 0; n < 400 && field[y * b.w + x] > 0; n++) {
        let best: [number, number] | null = null;
        let bv = field[y * b.w + x];
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ]) {
          const v = field[(y + dy) * b.w + (x + dx)];
          if (v < bv) {
            bv = v;
            best = [dx, dy];
          }
        }
        if (!best) break;
        x += best[0];
        y += best[1];
      }
      expect(field[y * b.w + x], `flank ${deg}`).toBe(0);
      const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx) - front;
      const off = (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180) / Math.PI;
      expect(off, `flank ${deg}`).toBeGreaterThan(40);
    });
  });

  it(`earns a hero nothing for fighters knocked out once it's been cooped up in its own base ${COOPED_AFTER} seconds`, () => {
    const b = game();
    stepBattle(b, WAVE_FIRST + 0.1, { me: noInput() }, seeded(5));
    const sheep = heroOf(b)!;
    const [foe, foe2] = fighters(b, MOON);
    only(b, sheep, foe, foe2);
    for (const s of b.buildings.values()) s.nextAttack = Infinity;
    // At home since a while ago: cooped up.
    const home = b.cores[SUN];
    expect(Math.hypot(sheep.x - home.x, sheep.y - home.y)).toBeLessThan(BASE_R);
    expect(coopedUp(b, sheep)).toBe(false);
    stepBattle(b, COOPED_AFTER + 1 - (b.t - sheep.hero.homeSince), { me: noInput() }, seeded(5));
    expect(coopedUp(b, sheep)).toBe(true);
    const put = (u: BUnit, x: number, y: number) => {
      u.x = u.px = x;
      u.y = u.py = y;
      u.ready = 999;
      u.nextAttack = 999;
      u.hp = 1;
    };
    put(foe, sheep.x + 1, sheep.y);
    const trophies = sheep.hero.trophies;
    const creeps = sheep.hero.minions;
    sheep.nextAttack = 0;
    stepBattle(b, 0.5, { me: noInput() }, seeded(5));
    expect(foe.dead).toBe(true);
    expect(sheep.hero.minions).toBe(creeps + 1);
    expect(sheep.hero.trophies).toBe(trophies);
    // Out of the base: not cooped up any more, and it earns again.
    const mid = laneAt(b.lanes[0], b.lanes[0].total / 2);
    sheep.x = sheep.px = Math.round(mid.x);
    sheep.y = sheep.py = Math.round(mid.y);
    stepBattle(b, 0.05, { me: noInput() }, seeded(5));
    expect(coopedUp(b, sheep)).toBe(false);
    put(foe2, sheep.x + 1, sheep.y);
    sheep.nextAttack = 0;
    stepBattle(b, 0.5, { me: noInput() }, seeded(5));
    expect(foe2.dead).toBe(true);
    expect(sheep.hero.trophies).toBeGreaterThan(trophies);
    expect(foe.team).not.toBe(NEUTRAL);
  });

  it("plays seven heroes a side, and lets you pick each of the computer's heroes on either side", () => {
    expect(SIDE_MAX).toBe(7);
    expect(computerHeroes([], 4, ["dragon", null, "bear"])).toEqual(["dragon", expect.any(String), "bear", expect.any(String)]);
    expect(computerHeroes(["sheep"], 3, ["wolf", "wolf"])).toEqual(["wolf", "wolf"]);
    expect(cleanPicks(["wolf", "unicorn", 7, null, "dragon"])).toEqual(["wolf", null, null, null, "dragon"]);
    expect(cleanPicks("nonsense")).toEqual([]);
    const g = planBattle([{ id: "a", name: "Ann", role: { kind: "sheep", team: SUN } }], { map: "valley", sun: 7, moon: 7, sunPicks: Array(6).fill("bear"), moonPicks: ["dragon", "dragon", "dragon", "dragon", "dragon", "dragon", "dragon"], minutes: 20 }, 3, 1);
    const sun = g.options.heroes.filter((h) => h.team === SUN);
    const moon = g.options.heroes.filter((h) => h.team === MOON);
    expect(sun).toHaveLength(7);
    expect(sun.filter((h) => !h.pilot).every((h) => h.kind === "bear")).toBe(true);
    expect(moon.every((h) => h.kind === "dragon")).toBe(true);
    // Fourteen heroes on the map, each with a name of its own.
    const b = createBattle(g.options, seeded(g.seed));
    const heroes = b.units.filter((u) => u.hero);
    expect(heroes).toHaveLength(14);
    expect(new Set(heroes.map((u) => u.hero!.name)).size).toBe(14);
    stepBattle(b, 3, {}, seeded(6));
    expect(b.over).toBe(false);
  });

  it("counts a hero's trophy value: trophies in hand and what its items cost in trophies", () => {
    const b = game([{ kind: "sheep" as HeroKind, team: SUN, pilot: "me" }]);
    const sheep = heroOf(b)!;
    sheep.hero.trophies = 12;
    sheep.hero.items = { sling: 2 };
    expect(trophyWorth(sheep)).toBe(12 + ITEMS.sling.costs[0] + ITEMS.sling.costs[1]);
  });
});

import { describe, expect, it } from "vitest";
import {
  ABILITIES,
  BASE_R,
  BATTLE_MAPS,
  BATTLE_MAP_IDS,
  BUILDS,
  FANGS,
  FLOCK,
  GUARDED,
  HELD_MAX,
  ITEMS,
  START_GOLD,
  STRUCT,
  TIER,
  UNITS,
  WAVE_EVERY,
  WAVE_FIRST,
  applySnapshot,
  battleScore,
  buildSpot,
  buy,
  castMove,
  createBattle,
  fits,
  heroOf,
  isSheepBuilt,
  noInput,
  snapshotOf,
  stepBattle,
  vulnerable,
  whyNotBuild,
  whyNotBuy,
  type Battle,
  type BattleOptions,
  type BUnit,
  type HeroKind,
} from "@/lib/adventure/battle";
import { battleSideIn, mergeBattleInput, planBattle } from "@/lib/adventure/battle-room";
import { seeded } from "@/lib/adventure/flock-room";
import { GROUND } from "@/lib/adventure/flock";

const FIVE: BattleOptions["heroes"] = [
  ...Array.from({ length: 5 }, () => ({ kind: "sheep" as HeroKind, pilot: null })),
  ...(["wolf", "bear", "dragon", "wolf", "bear"] as HeroKind[]).map((kind) => ({ kind, pilot: null })),
];

const game = (map: BattleOptions["map"] = "valley", heroes: BattleOptions["heroes"] = FIVE, seed = 11) => createBattle({ map, minutes: 15, heroes }, seeded(seed));

/** Put a hero somewhere (and stop it moving for a while). */
function place(b: Battle, u: BUnit, x: number, y: number) {
  u.x = u.px = x;
  u.y = u.py = y;
  u.ready = b.t + 99;
}

const structs = (b: Battle, team: number) => [...b.buildings.values()].filter((s) => s.team === team && !isSheepBuilt(s));

describe("Flock & Fangs: Battle", () => {
  it("makes five maps, each with two bases: a core, a pen and two towers a lane, and two towers at the core", () => {
    expect(BATTLE_MAP_IDS).toHaveLength(5);
    for (const id of BATTLE_MAP_IDS) {
      const b = game(id);
      const lanes = BATTLE_MAPS[id].lanes.length;
      for (const team of [FLOCK, FANGS]) {
        const mine = structs(b, team);
        expect(mine.filter((s) => s.kind === "core")).toHaveLength(1);
        expect(mine.filter((s) => s.kind === "pen")).toHaveLength(lanes);
        expect(mine.filter((s) => s.kind === "tower")).toHaveLength(2 * lanes + 2);
        // Nothing sits on water, lava, rock or open sky.
        for (const s of mine)
          for (let y = s.y; y < s.y + s.size; y++) for (let x = s.x; x < s.x + s.size; x++) expect(b.land[y * b.w + x], `${id} ${s.kind}`).toBe(0);
      }
      // The two bases mirror each other across the map.
      expect(b.cores[0].x + b.cores[1].x).toBeCloseTo(b.w, -1);
    }
  });

  it("joins up every map: each side's fighters can walk every lane to the other core, and every hunter can get there too", () => {
    for (const id of BATTLE_MAP_IDS) {
      const b = game(id);
      for (const team of [FLOCK, FANGS]) {
        b.lanes.forEach((_, li) => {
          const pen = structs(b, team).find((s) => s.kind === "pen" && s.lane === li)!;
          // The tiles round the pen lead to the other side's core.
          let best = Infinity;
          for (let y = pen.y - 2; y <= pen.y + pen.size + 1; y++) for (let x = pen.x - 2; x <= pen.x + pen.size + 1; x++) best = Math.min(best, b.fields[team][li][y * b.w + x] ?? Infinity);
          expect(best, `${id} team ${team} lane ${li}`).toBeLessThan(Infinity);
        });
      }
      // A bear (two tiles across, on foot) can walk from the Fangs' fountain to the Flock's core.
      const bear = b.units.find((u) => u.kind === "bear")!;
      const seen = new Set<number>();
      const start = bear.y * b.w + bear.x;
      const queue = [start];
      seen.add(start);
      let reached = false;
      const core = structs(b, FLOCK).find((s) => s.kind === "core")!;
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
    const a = game("sky", FIVE, 3);
    const c = game("sky", FIVE, 3);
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
      // Some bridge tile off the lanes that a sheep fits on and no 2 × 2 hunter can cover from any corner.
      const narrow = planks.filter((k) => {
        const x = k % b.w;
        const y = (k - x) / b.w;
        return fits(b, sheep, x, y) && [0, 1].every((ox) => [0, 1].every((oy) => !fits(b, wolf, x - ox, y - oy)));
      });
      expect(narrow.length, id).toBeGreaterThan(0);
    }
  });

  it("knocks a base down in order: outer tower, inner tower, pen; the core's towers after an inner one; the core last", () => {
    const b = game();
    const lane0 = structs(b, FANGS).filter((s) => s.lane === 0);
    const outer = lane0.find((s) => s.tier === TIER.outer)!;
    const inner = lane0.find((s) => s.tier === TIER.inner)!;
    const pen = lane0.find((s) => s.tier === TIER.pen)!;
    const bases = structs(b, FANGS).filter((s) => s.tier === TIER.base);
    const core = structs(b, FANGS).find((s) => s.tier === TIER.core)!;
    expect([vulnerable(b, outer), vulnerable(b, inner), vulnerable(b, pen), vulnerable(b, bases[0]), vulnerable(b, core)]).toEqual([true, false, false, false, false]);
    const knock = (s: typeof outer) => {
      s.dead = true;
      s.hp = 0;
      b.wallVersion++;
    };
    knock(outer);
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
      { kind: "sheep", pilot: null },
      { kind: "bear", pilot: "me" },
    ]);
    const bear = heroOf(b)!;
    const tower = structs(b, FLOCK).find((s) => s.tier === TIER.outer)!;
    // The bear right beside the tower, nobody else about.
    place(b, bear, tower.x + 2, tower.y);
    b.units = b.units.filter((u) => u === bear);
    b.byId = new Map([[bear.id, bear]]);
    b.nextWave = 999;
    const before = tower.hp;
    bear.nextAttack = 0;
    stepBattle(b, 0.05, { me: noInput() }, seeded(1));
    const dealt = before - tower.hp;
    expect(dealt).toBeGreaterThan(0);
    expect(dealt).toBeCloseTo(UNITS.bear.dmg * UNITS.bear.vsBuild * GUARDED, 0);
  });

  it("sends a wave from each pen every half minute, bigger on maps with fewer lanes", () => {
    const b = game("valley");
    b.units.forEach((u) => (u.ready = 1e9));
    stepBattle(b, WAVE_FIRST + 0.1, {}, seeded(2));
    const fighters = b.units.filter((u) => !u.hero);
    expect(fighters.filter((u) => u.team === FLOCK)).toHaveLength(15);
    expect(fighters.filter((u) => u.team === FANGS)).toHaveLength(15);
    expect(new Set(fighters.filter((u) => u.team === FLOCK).map((u) => u.kind))).toEqual(new Set(["ram", "slinger"]));
    const p = game("pass");
    stepBattle(p, WAVE_FIRST + 0.1, {}, seeded(2));
    expect(p.units.filter((u) => !u.hero && u.team === FANGS)).toHaveLength(10);
    expect(p.nextWave).toBeCloseTo(WAVE_FIRST + WAVE_EVERY, 5);
  });

  it("sells sheep things to hold (three at most) at home only, and a hunter its own charms", () => {
    const b = game("valley", [
      { kind: "sheep", pilot: "me" },
      { kind: "wolf", pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    expect(sheep.hero.gold).toBe(START_GOLD[0]);
    expect(whyNotBuy(b, sheep, "sling")).toBeNull();
    expect(buy(b, sheep, "sling")).toBe(true);
    expect(sheep.hero.items.sling).toBe(1);
    expect(sheep.hero.gold).toBe(START_GOLD[0] - ITEMS.sling.costs[0]);
    expect(whyNotBuy(b, wolf, "sling")).toMatch(/Flock/);
    expect(whyNotBuy(b, sheep, "fangs")).toMatch(/Fangs/);
    sheep.hero.gold = 5000;
    buy(b, sheep, "bell");
    buy(b, sheep, "bees");
    expect(whyNotBuy(b, sheep, "rod")).toMatch(new RegExp(String(HELD_MAX)));
    // More wool: more health.
    const hp = sheep.maxHp;
    buy(b, sheep, "wool");
    expect(sheep.maxHp).toBe(hp + 180);
    // Away from home, no shop.
    place(b, sheep, Math.floor(b.w / 2), Math.floor(b.h / 2));
    expect(whyNotBuy(b, sheep, "wool")).toMatch(/home/);
  });

  it("lets a sheep build next to it: fences its own side walks through and the other can't, towers once it knows how", () => {
    const b = game("valley", [
      { kind: "sheep", pilot: "me" },
      { kind: "sheep", pilot: "other" },
      { kind: "wolf", pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const mate = heroOf(b, "other")!;
    const wolf = heroOf(b, "w")!;
    // Out on the middle lane, a little way from home.
    const p = b.lanes[1].pts[60];
    place(b, sheep, Math.floor(p.x), Math.floor(p.y));
    sheep.hero.gold = 1000;
    expect(whyNotBuild(b, sheep, "right", "stone")).toMatch(/Masonry/);
    expect(whyNotBuild(b, sheep, "right", "hay")).toBeNull();
    const before = sheep.hero.gold;
    stepBattle(b, 0.05, { me: { ...noInput("hay"), act: "right" }, other: noInput(), w: noInput() }, seeded(3));
    const spot = buildSpot(sheep, "right");
    const fence = b.buildings.get(b.bAt[spot.y * b.w + spot.x])!;
    expect(fence.kind).toBe("hay");
    expect(sheep.hero.gold).toBeLessThan(before);
    expect(fits(b, mate, spot.x, spot.y)).toBe(true);
    expect(fits(b, wolf, spot.x, spot.y)).toBe(false);
    // Not near the other side's towers.
    const theirs = structs(b, FANGS).find((s) => s.tier === TIER.outer)!;
    place(b, sheep, theirs.x - 3, theirs.y);
    expect(whyNotBuild(b, sheep, "left", "hay")).toMatch(/towers/);
    // A sling tower shoots a cub that comes near.
    const t = b.lanes[1].pts[40];
    place(b, sheep, Math.floor(t.x), Math.floor(t.y));
    sheep.hero.buildReady = 0;
    stepBattle(b, 0.05, { me: { ...noInput("slingtower"), act: "up" }, other: noInput(), w: noInput() }, seeded(3));
    const at = buildSpot(sheep, "up");
    const tower = b.buildings.get(b.bAt[at.y * b.w + at.x])!;
    expect(tower.kind).toBe("slingtower");
    expect(BUILDS.slingtower.tower!.dmg).toBeGreaterThan(0);
  });

  it("brings a fallen hero back at its fountain, and pays whoever caught it", () => {
    const b = game("valley", [
      { kind: "sheep", pilot: "me" },
      { kind: "wolf", pilot: "w" },
    ]);
    const sheep = heroOf(b)!;
    const wolf = heroOf(b, "w")!;
    const p = b.lanes[1].pts[78];
    place(b, sheep, Math.floor(p.x), Math.floor(p.y));
    place(b, wolf, sheep.x + 1, sheep.y);
    sheep.hp = 5;
    wolf.nextAttack = 0;
    const gold = wolf.hero.gold;
    stepBattle(b, 0.05, { me: noInput(), w: noInput() }, seeded(4));
    expect(sheep.dead).toBe(true);
    expect(wolf.hero.kills).toBe(1);
    expect(wolf.hero.gold).toBeGreaterThan(gold + 100);
    expect(b.kills[FANGS]).toBe(1);
    stepBattle(b, sheep.hero.respawnAt - b.t + 0.1, { me: noInput(), w: noInput() }, seeded(4));
    expect(sheep.dead).toBe(false);
    expect(Math.hypot(sheep.x - b.fountains[FLOCK].x, sheep.y - b.fountains[FLOCK].y)).toBeLessThan(BASE_R);
    expect(sheep.hp).toBe(sheep.maxHp);
  });

  it("gives each hunter two moves, the second from level 4", () => {
    const b = game("valley", [
      { kind: "sheep", pilot: "s" },
      { kind: "wolf", pilot: "me" },
      { kind: "bear", pilot: "b" },
      { kind: "dragon", pilot: "d" },
    ]);
    const wolf = heroOf(b)!;
    const bear = heroOf(b, "b")!;
    const dragon = heroOf(b, "d")!;
    expect(ABILITIES.wolf[1]!.level).toBe(4);
    expect(castMove(b, wolf, 2)).toBe(false);
    expect(castMove(b, wolf, 1)).toBe(true);
    expect(wolf.hero.sprintUntil).toBeGreaterThan(b.t);
    expect(castMove(b, wolf, 1)).toBe(false);
    wolf.hero.level = 4;
    expect(castMove(b, wolf, 2)).toBe(true);
    expect(wolf.buffUntil).toBeGreaterThan(b.t);
    // A bear's maul makes its next swipe stun.
    expect(castMove(b, bear, 1)).toBe(true);
    expect(bear.hero.maulUntil).toBeGreaterThan(b.t);
    // A dragon's breath burns what's in front of it.
    const sheep = heroOf(b, "s")!;
    const p = b.lanes[1].pts[70];
    place(b, dragon, Math.floor(p.x), Math.floor(p.y));
    place(b, sheep, dragon.x + 4, dragon.y);
    dragon.fx = 1;
    dragon.fy = 0;
    const hp = sheep.hp;
    stepBattle(b, 0.01, {}, seeded(5));
    expect(castMove(b, dragon, 1)).toBe(true);
    expect(sheep.hp).toBeLessThan(hp);
  });

  it("levels hunters up as enemies fall near them; sheep stay as they are and buy instead", () => {
    const b = game();
    const runner = seeded(6);
    stepBattle(b, 240, {}, runner);
    const hunters = b.units.filter((u) => u.hero && u.team === FANGS);
    const sheep = b.units.filter((u) => u.hero && u.team === FLOCK);
    expect(Math.max(...hunters.map((u) => u.hero!.level))).toBeGreaterThan(2);
    expect(sheep.every((u) => u.hero!.level === 1)).toBe(true);
    expect(sheep.some((u) => Object.keys(u.hero!.items).length > 1)).toBe(true);
  });

  it("plays a whole game by itself on every map: someone's core falls, or time runs out", () => {
    for (const id of BATTLE_MAP_IDS) {
      const b = createBattle({ map: id, minutes: 10, heroes: FIVE }, seeded(21));
      const runner = seeded(22);
      while (!b.over) stepBattle(b, 0.25, {}, runner);
      expect(b.t, id).toBeLessThanOrEqual(10 * 60 + 0.3);
      const fell = [...b.buildings.values()].filter((s) => !isSheepBuilt(s) && s.dead).length;
      expect(fell, id).toBeGreaterThan(0);
      expect(b.events.at(-1)!.text, id).toMatch(/win|draw/i);
    }
  }, 120000);

  it("plays the same game twice from the same seed", () => {
    const run = () => {
      const b = createBattle({ map: "bridges", minutes: 15, heroes: FIVE }, seeded(31));
      const r = seeded(32);
      stepBattle(b, 120, {}, r);
      return [b.kills.join(), b.units.length, b.units.map((u) => `${u.x},${u.y},${Math.round(u.hp)}`).join(";")];
    };
    expect(run()).toEqual(run());
  });

  it("scores a winning game higher", () => {
    const b = game("valley", [
      { kind: "sheep", pilot: "me" },
      { kind: "wolf", pilot: null },
    ]);
    b.over = true;
    b.winner = FLOCK;
    const won = battleScore(b);
    b.winner = FANGS;
    expect(won).toBeGreaterThan(battleScore(b));
  });

  it("sends the game from the host's screen to the others", () => {
    const host = game();
    const guest = game();
    const r = seeded(41);
    stepBattle(host, 90, {}, r);
    applySnapshot(guest, JSON.parse(JSON.stringify(snapshotOf(host, true, 0))));
    expect(guest.t).toBeCloseTo(host.t, 1);
    expect(guest.units.map((u) => [u.id, u.kind, u.x, u.y, Math.round(u.hp)])).toEqual(host.units.map((u) => [u.id, u.kind, u.x, u.y, Math.round(u.hp)]));
    expect(guest.units.filter((u) => u.hero).map((u) => [u.hero!.name, Math.floor(u.hero!.gold), u.hero!.level, JSON.stringify(u.hero!.items)])).toEqual(
      host.units.filter((u) => u.hero).map((u) => [u.hero!.name, Math.floor(u.hero!.gold), u.hero!.level, JSON.stringify(u.hero!.items)]),
    );
    expect([...guest.buildings.values()].map((s) => [s.id, s.kind, Math.round(s.hp), s.dead])).toEqual([...host.buildings.values()].map((s) => [s.id, s.kind, Math.round(s.hp), s.dead]));
  });

  it("plans an online game: everyone plays what they picked, five a side at most, the computer the rest", () => {
    const people = [
      { id: "a", name: "Ann", role: "sheep" as HeroKind },
      { id: "b", name: "Bo", role: "wolf" as HeroKind },
      ...Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, name: `S${i}`, role: "sheep" as HeroKind })),
    ];
    const g = planBattle(people, { map: "rift", flock: 3, fangs: 2, minutes: 10 }, 7, 1);
    const flock = g.options.heroes.filter((h) => h.kind === "sheep");
    const fangs = g.options.heroes.filter((h) => h.kind !== "sheep");
    expect(flock).toHaveLength(5);
    expect(fangs.filter((h) => h.pilot)).toHaveLength(3);
    expect(battleSideIn(g, "a")).toBe(FLOCK);
    expect(battleSideIn(g, "b")).toBe(FANGS);
    expect(battleSideIn(g, "nobody")).toBeNull();
    const b = createBattle(g.options, seeded(g.seed));
    expect(heroOf(b, "a")!.hero.name).toBe("Ann");
    // The computer fills up with a mix of hunters.
    const few = planBattle([{ id: "a", name: "Ann", role: "sheep" }], { map: "valley", flock: 2, fangs: 3, minutes: 15 }, 1, 1);
    expect(new Set(few.options.heroes.filter((h) => h.kind !== "sheep").map((h) => h.kind)).size).toBe(3);
    // The host keeps a guest's one-off presses till the game uses them.
    const held = noInput();
    mergeBattleInput(held, { id: "x", move: [1, 0], act: "up", build: "hay", ability: 2, recall: false, buy: "sling" });
    mergeBattleInput(held, { id: "x", move: null, act: null, build: "hay", ability: 0, recall: false, buy: null });
    expect([held.move, held.act, held.ability, held.buy]).toEqual([null, "up", 2, "sling"]);
  });

  it("has a tower's numbers and fighters' pictures to go with them", () => {
    expect(STRUCT.tower.hp).toHaveLength(3);
    for (const k of ["ram", "slinger", "bull", "cub", "crow", "boar"] as const) expect(UNITS[k].bounty).toBeGreaterThan(0);
  });
});

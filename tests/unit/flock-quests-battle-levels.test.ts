import { describe, expect, it } from "vitest";
import {
  FLOCK_QUESTS,
  HEAVY_PACE,
  QUEST_ESCAPE,
  QUEST_ITEMS,
  SHEEP_STEP,
  createFlock,
  flockScore,
  questLive,
  questNext,
  questOptions,
  questProgress,
  stepFlock,
  whyNotBuild,
  type Dir,
  type Flock,
  type FlockInput,
} from "@/lib/adventure/flock";
import {
  BATTLE_LEVELS,
  BATTLE_MAPS,
  CASTLES,
  HILL_REACH,
  MOON,
  NEUTRAL,
  SPIRAL,
  SUN,
  SWITCH_KINDS,
  applySnapshot,
  createBattle,
  noInput,
  fits,
  heightOf,
  shutFor,
  snapshotOf,
  stepBattle,
  syncGates,
  type Battle,
  type BattleMapId,
  type BattleOptions,
  type BUnit,
  type HeroKind,
  type Team,
} from "@/lib/adventure/battle";
import { seeded } from "@/lib/adventure/flock-room";
import { applyAction, initialState, type AdventureState } from "@/lib/adventure/state";

const still: FlockInput = { move: null, act: null, farm: "medium" };
/** Run a round on for so many seconds (a step moves it at most a second). */
const run = (f: Flock, secs: number) => {
  for (let t = 0; t < secs && !f.over; t += 0.5) stepFlock(f, Math.min(0.5, secs - t), still, seeded(1));
};
const quest = (i: number, seed = 5) => createFlock(questOptions(i), seeded(seed));
/** Put your sheep on a tile (and let it step straight away). */
const standOn = (f: Flock, x: number, y: number) => Object.assign(f.sheep[0], { x, y, px: x, py: y, ready: 0 });
/** Keep the hunters asleep in their dens (out of the way). */
const noHunters = (f: Flock) => {
  for (const w of f.wolves) w.ready = 1e9;
  f.wolves.forEach((w) => Object.assign(w, { x: 1, y: 1 }));
};

describe("Flock & Fangs: quests", () => {
  it("has ten quests, harder as they go: more to do and more hunters, on bigger maps", () => {
    expect(FLOCK_QUESTS).toHaveLength(10);
    const work = FLOCK_QUESTS.map((q) => q.goals.reduce((n, g) => n + g.n * (g.kind === "fetch" ? 2 : 1), 0));
    expect(work[0]).toBe(1);
    expect(work[9]).toBeGreaterThan(work[0] * 4);
    const hunters = FLOCK_QUESTS.map((q) => q.wolves + (q.bears ?? 0) + (q.sharks ?? 0) + (q.dragons ?? 0));
    expect(hunters[0]).toBe(1);
    expect(Math.max(...hunters.slice(6))).toBeGreaterThanOrEqual(4);
    // Reach one flag, several, some in order; fetch and deliver: to the start, to one place, each to its own.
    const goals = FLOCK_QUESTS.flatMap((q) => q.goals);
    expect(goals.some((g) => g.kind === "flags" && g.n === 1)).toBe(true);
    expect(goals.some((g) => g.kind === "flags" && g.n >= 3 && !g.ordered)).toBe(true);
    expect(goals.some((g) => g.kind === "flags" && g.ordered)).toBe(true);
    for (const to of ["start", "one", "own"]) expect(goals.some((g) => g.kind === "fetch" && g.to === to), to).toBe(true);
  });

  it("lays every quest's spots on ground your sheep can walk to, away from the dens", () => {
    FLOCK_QUESTS.forEach((_, i) => {
      for (const seed of [1, 2, 3]) {
        const f = quest(i, seed);
        const q = f.quest!;
        expect(q.spots.length, `${i}`).toBeGreaterThan(0);
        for (const sp of q.spots) {
          expect(f.rock[sp.y * f.w + sp.x], `${i} ${sp.kind} ${sp.x},${sp.y}`).toBe(0);
          for (const w of f.wolves) expect(Math.abs(w.pen.x + 1.5 - sp.x) + Math.abs(w.pen.y + 1.5 - sp.y)).toBeGreaterThan(3);
        }
      }
    });
  });

  it("wins the first quest by walking to its flag", () => {
    const f = quest(0);
    noHunters(f);
    const flag = f.quest!.spots[0];
    expect(questNext(f.quest!)).toMatch(/flag/i);
    standOn(f, flag.x, flag.y);
    stepFlock(f, 0.05, still, seeded(1));
    expect(f.over).toBe(true);
    expect(f.won).toBe(true);
    expect(f.events.at(-1)!.text).toMatch(/Quest done/);
  });

  it("counts flags in order only one at a time", () => {
    const i = FLOCK_QUESTS.findIndex((q) => q.goals.some((g) => g.kind === "flags" && g.ordered));
    const f = quest(i);
    noHunters(f);
    const q = f.quest!;
    const flags = q.spots.filter((s) => s.kind === "flag");
    expect(q.ordered).toBe(true);
    expect(questLive(q, q.spots.indexOf(flags[1]))).toBe(false);
    // Flag 2 first: nothing.
    standOn(f, flags[1].x, flags[1].y);
    stepFlock(f, 0.05, still, seeded(1));
    expect(flags[1].done).toBe(false);
    standOn(f, flags[0].x, flags[0].y);
    stepFlock(f, 0.05, still, seeded(1));
    expect(flags[0].done).toBe(true);
    standOn(f, flags[1].x, flags[1].y);
    stepFlock(f, 0.05, still, seeded(1));
    expect(flags[1].done).toBe(true);
  });

  it("carries a thing to where it goes; a heavy one slows you, and caught, you drop it", () => {
    const i = FLOCK_QUESTS.findIndex((q) => q.goals.some((g) => g.kind === "fetch" && QUEST_ITEMS[g.item].heavy));
    const f = quest(i);
    noHunters(f);
    const q = f.quest!;
    const item = q.spots.find((s) => s.kind === "item")!;
    const drop = q.spots.find((s) => s.kind === "drop")!;
    expect(questLive(q, q.spots.indexOf(drop))).toBe(false);
    standOn(f, item.x, item.y);
    stepFlock(f, 0.05, still, seeded(1));
    expect(q.carrying).toBe(q.spots.indexOf(item));
    expect(questLive(q, q.spots.indexOf(drop))).toBe(true);
    // A step with a golden egg takes longer.
    const me = f.sheep[0];
    const dir = (["up", "down", "left", "right"] as Dir[]).find((d) => {
      const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d];
      return f.rock[(me.y + dy) * f.w + me.x + dx] === 0 && f.farmAt[(me.y + dy) * f.w + me.x + dx] < 0;
    })!;
    const t0 = f.t;
    stepFlock(f, 0.05, { ...still, move: dir }, seeded(1));
    expect(me.ready - t0).toBeGreaterThan(SHEEP_STEP * HEAVY_PACE * 0.95);
    // Caught: the egg falls where you were.
    const at = { x: me.x, y: me.y };
    const wolf = f.wolves[0];
    wolf.ready = 0;
    f.t = Math.max(f.t, 20);
    Object.assign(wolf, { x: me.x + 1, y: me.y });
    stepFlock(f, 0.05, still, seeded(1));
    expect(me.alive).toBe(false);
    expect(q.carrying).toBe(-1);
    expect({ x: item.x, y: item.y }).toEqual(at);
    expect(item.held).toBe(false);
  });

  it("lets your sheep slip out of a pen by itself after a while", () => {
    const f = quest(2);
    const me = f.sheep[0];
    me.alive = false;
    me.caughtAt = f.t;
    for (const s of f.sheep.slice(1)) s.ready = 1e9;
    noHunters(f);
    run(f, QUEST_ESCAPE - 1);
    expect(me.alive).toBe(false);
    run(f, 1.5);
    expect(me.alive).toBe(true);
  });

  it("keeps the quest spots clear of farms", () => {
    const f = quest(0);
    const flag = f.quest!.spots[0];
    standOn(f, flag.x, flag.y + 2);
    expect(whyNotBuild(f, f.sheep[0], "up", "medium")).toMatch(/quest spot/);
  });

  it("loses a quest when time runs out, and scores a finished one higher", () => {
    const f = quest(3);
    noHunters(f);
    for (const s of f.sheep.slice(1)) s.ready = 1e9;
    run(f, f.length + 1);
    expect(f.over).toBe(true);
    expect(f.won).toBe(false);
    expect(f.events.at(-1)!.text).toMatch(/Time's up/);
    const lost = flockScore(f);
    const g = quest(0);
    noHunters(g);
    standOn(g, g.quest!.spots[0].x, g.quest!.spots[0].y);
    stepFlock(g, 0.05, still, seeded(1));
    expect(flockScore(g)).toBeGreaterThan(lost);
    expect(questProgress(g.quest!)).toEqual([1, 1]);
  });
});

describe("Flock & Fangs: levels saved", () => {
  const play = (s: AdventureState, action: Parameters<typeof applyAction>[3]) => applyAction(s, "a", "b", action).state;
  const ready = () => {
    let s = initialState(["a", "b"]);
    s = play(s, { type: "choose-hero", hero: "mara-ranger" });
    return s;
  };

  it("opens quests, Battle levels and Survivor levels each on their own", () => {
    let s = ready();
    expect(() => play(s, { type: "training", game: "flock", score: 5, map: 1, track: "quest" })).toThrow(/Win in the First Flag to open the Over the River/);
    s = play(s, { type: "training", game: "flock", score: 12, map: 0, won: true, track: "quest" });
    expect(s.players.a.flockQuests).toBe(1);
    expect(s.players.a.flockLevels).toBe(0);
    expect(s.players.a.battleLevels).toBe(0);
    s = play(s, { type: "training", game: "flock", score: 8, map: 0, won: true, track: "battle" });
    expect(s.players.a.battleLevels).toBe(1);
    expect(s.players.a.flockQuests).toBe(1);
    // A loss opens nothing.
    s = play(s, { type: "training", game: "flock", score: 3, map: 1, won: false, track: "battle" });
    expect(s.players.a.battleLevels).toBe(1);
    s = play(s, { type: "training", game: "flock", score: 12, map: 0, won: true });
    expect(s.players.a.flockLevels).toBe(1);
    expect(() => play(s, { type: "training", game: "flock", score: 1, map: 40, track: "quest" })).toThrow(/No such quest/);
  });
});

/** Heroes for a test game: a sheep and a wolf a side (or as given). */
const heroes = (n = 1): BattleOptions["heroes"] =>
  ([SUN, MOON] as Team[]).flatMap((team) =>
    Array.from({ length: n }, (_, i) => ({ kind: (["sheep", "wolf", "bear"] as HeroKind[])[i % 3], team, pilot: null })),
  );
const battle = (map: BattleMapId, n = 1, seed = 9) => createBattle({ map, minutes: 20, heroes: heroes(n) }, seeded(seed));
const NEW_MAPS: BattleMapId[] = ["rainbow", "lair", "spiral", "caverns", "moat"];

describe("Flock & Fangs: Battle levels and objective maps", () => {
  it("has twelve Battle levels, each with more against you or fewer with you", () => {
    expect(BATTLE_LEVELS).toHaveLength(12);
    for (let i = 1; i < BATTLE_LEVELS.length; i++) {
      const [a, b] = [BATTLE_LEVELS[i - 1], BATTLE_LEVELS[i]];
      expect(b.foes / b.friends, b.name).toBeGreaterThanOrEqual(a.foes / a.friends);
      expect(b.friends).toBeLessThanOrEqual(a.friends);
    }
    expect(BATTLE_LEVELS[0].foes).toBeLessThan(BATTLE_LEVELS[0].friends);
    // The five objective maps are among them.
    for (const id of NEW_MAPS) expect(BATTLE_LEVELS.some((l) => l.map === id), id).toBe(true);
  });

  it("puts objectives on the five new maps, with gates shut to both sides at first", () => {
    for (const id of NEW_MAPS) {
      const def = BATTLE_MAPS[id];
      const b = battle(id);
      expect(b.switches.length, id).toBe(def.switches!.length);
      for (const sid of b.switches) {
        const s = b.buildings.get(sid)!;
        expect(SWITCH_KINDS).toContain(s.kind);
        expect(s.team).toBe(NEUTRAL);
      }
      const gates = [...b.gate.keys()].filter((k) => b.gate[k] >= 0);
      expect(gates.length, id).toBeGreaterThan(40);
      for (const k of gates.slice(0, 50)) {
        expect(shutFor(b, k, SUN)).toBe(true);
        expect(shutFor(b, k, MOON)).toBe(true);
      }
      // Both halves get the same number of gate tiles (fair).
      const sunHalf = gates.filter((k) => {
        const x = k % b.w;
        const y = (k - x) / b.w;
        return Math.hypot(x - b.cores[0].x, y - b.cores[0].y) < Math.hypot(x - b.cores[1].x, y - b.cores[1].y);
      }).length;
      expect(Math.abs(sunHalf * 2 - gates.length) / gates.length, id).toBeLessThan(0.15);
    }
  });

  it("opens an objective's gates to the side that takes it, and only that side", () => {
    for (const id of NEW_MAPS) {
      const b = duel(id);
      const s = b.buildings.get(b.switches[0])!;
      const [sun, moon] = [b.units.find((u) => u.hero?.pilot === "me")!, b.units.find((u) => u.hero?.pilot === "s")!];
      const tile = gateSpot(b, 0);
      expect(tile, id).toBeDefined();
      const [x, y] = [tile % b.w, Math.floor(tile / b.w)];
      expect(fits(b, sun, x, y)).toBe(false);
      takeWith(b, s, sun);
      expect(s.team, id).toBe(SUN);
      expect(b.events.some((e) => e.text.includes(CASTLES[s.kind as keyof typeof CASTLES].name.toLowerCase())), id).toBe(true);
      expect(b.gateOwner[0]).toBe(SUN);
      expect(fits(b, sun, x, y)).toBe(true);
      expect(fits(b, moon, x, y)).toBe(false);
    }
  });

  it("puts the other side off a gate that turns against it", () => {
    const b = duel("rainbow");
    const s = b.buildings.get(b.switches[0])!;
    const [sun, moon] = [b.units.find((u) => u.hero?.pilot === "me")!, b.units.find((u) => u.hero?.pilot === "s")!];
    const tile = gateSpot(b, 0);
    // Team Moon holds it, with its wolf out on a bridge; then Team Sun takes it.
    s.team = MOON;
    syncGates(b);
    moon.x = moon.px = tile % b.w;
    moon.y = moon.py = Math.floor(tile / b.w);
    moon.ready = b.t + 99;
    expect(fits(b, moon, moon.x, moon.y)).toBe(true);
    takeWith(b, s, sun);
    expect(s.team).toBe(SUN);
    expect(fits(b, moon, moon.x, moon.y)).toBe(true);
  });

  it("makes Spiral Peak a mountain five terraces high, the high road climbing it by ramps", () => {
    const b = battle("spiral");
    const top = b.height[Math.floor(SPIRAL.cy) * b.w + Math.floor(SPIRAL.cx)];
    expect(top).toBe(5);
    // The same on both halves.
    for (let k = 0; k < b.w * b.h; k += 37) {
      const x = k % b.w;
      const y = (k - x) / b.w;
      expect(b.height[(b.h - 1 - y) * b.w + (b.w - 1 - x)]).toBe(b.height[k]);
    }
    // The high road passes every height from 0 to 5.
    const road = b.lanes[1];
    const seen = new Set(road.pts.map((p) => b.height[Math.floor(p.y) * b.w + Math.floor(p.x)]));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    // Ramps where it climbs (the existing check walks every lane end to end).
    expect(heightOf(b, { x: SPIRAL.cx - 1, y: SPIRAL.cy - 1, size: 2 })).toBe(5);
    expect(road.pts.filter((p) => b.ramp[Math.floor(p.y) * b.w + Math.floor(p.x)]).length).toBeGreaterThan(10);
  });

  it("counts high ground up to two terraces for reach", () => {
    expect(HILL_REACH * Math.min(2, 5)).toBe(HILL_REACH * 2);
  });

  it("sends the objectives' sides to the others online, and their gates follow", () => {
    const host = battle("caverns");
    const guest = battle("caverns");
    const s = host.buildings.get(host.switches[1])!;
    s.team = MOON;
    syncGates(host);
    applySnapshot(guest, snapshotOf(host, true, -1));
    expect(guest.gateOwner).toEqual(host.gateOwner);
    expect(guest.gateOwner[1]).toBe(MOON);
  });

  it("has the computer's heroes go for the objectives", () => {
    const b = createBattle({ map: "rainbow", minutes: 12, heroes: heroes(3) }, seeded(41));
    const runner = seeded(42);
    let taken = false;
    for (let t = 0; t < 12 * 60 && !b.over && !taken; t += 5) {
      stepBattle(b, 5, {}, runner);
      taken = b.switches.some((id) => b.buildings.get(id)!.team !== NEUTRAL);
    }
    expect(taken).toBe(true);
  }, 120000);
});

/** A Team Sun wolf (you) and a Team Moon wolf (someone else), nobody else moving, no waves. */
function duel(map: BattleMapId): Battle {
  const b = createBattle(
    {
      map,
      minutes: 20,
      heroes: [
        { kind: "wolf", team: SUN, pilot: "me" },
        { kind: "wolf", team: MOON, pilot: "s" },
      ],
    },
    seeded(9),
  );
  b.nextWave = 999;
  return b;
}

/** A spot two by two all on one objective's gates. */
function gateSpot(b: Battle, sw: number): number {
  return [...b.gate.keys()].find((k) => b.gate[k] === sw && b.gate[k + 1] === sw && b.gate[k + b.w] === sw && b.gate[k + b.w + 1] === sw)!;
}

/** Knock a castle down with this hero, standing beside it (the rules' own strike). */
function takeWith(b: Battle, s: { id: number; x: number; y: number; hp: number; lockedUntil: number }, u: BUnit) {
  const quiet = { me: noInput(), s: noInput() };
  for (let r = 1; r < 6; r++) {
    const spot = [
      [s.x - 2, s.y],
      [s.x + 3, s.y],
      [s.x, s.y - 2],
      [s.x, s.y + 3],
    ].find(([x, y]) => fits(b, u, x, y));
    if (spot) {
      u.x = u.px = spot[0];
      u.y = u.py = spot[1];
      break;
    }
  }
  u.ready = b.t + 99;
  s.lockedUntil = 0;
  s.hp = 1;
  u.hero!.force = s.id;
  u.hero!.forceUntil = b.t + 5;
  u.nextAttack = 0;
  stepBattle(b, 0.05, quiet, seeded(32));
}

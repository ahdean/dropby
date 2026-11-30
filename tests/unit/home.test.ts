/**
 * Inside the village's buildings (src/lib/adventure/home.ts): lots, walls,
 * ground, things to put in, what a home needs, improvements and workouts.
 */
import { describe, expect, it } from "vitest";
import { ATTRIBUTE_IDS } from "@/lib/adventure/attributes";
import {
  CATEGORIES,
  COLORS,
  ITEM,
  ITEM_IDS,
  LOT_TILES,
  LOT_W,
  NEED_COMFORT,
  WORKOUT_HOURS,
  buildWalls,
  canPlace,
  defaultLot,
  eraseWalls,
  footprint,
  groundAt,
  groundCode,
  hasWall,
  homesComfort,
  houseFromRooms,
  improvements,
  justForLooks,
  lotComfort,
  normalizeLot,
  wallAt,
  wallCode,
  type Lot,
} from "@/lib/adventure/home";
import { applyAction, initialState, trainingMultiplier, type AdventureState } from "@/lib/adventure/state";
import { BUILDINGS, PLOTS, isBuildingId, type BuildingId } from "@/lib/adventure/town";
import { capacity, homeBoost, rates } from "@/lib/adventure/village";
import { hasArt } from "@/components/adventure/lot/art";

const A = "player-a";
const B = "player-b";
const at = (x: number, y: number) => y * LOT_W + x;
const town = (...pairs: [number, BuildingId][]) => {
  const t: (BuildingId | null)[] = Array.from({ length: PLOTS }, () => null);
  for (const [plot, b] of pairs) t[plot] = b;
  return t;
};
const withItems = (lot: Lot, ...items: Omit<Lot["items"][number], "uid">[]): Lot => ({ ...lot, items: [...lot.items, ...items.map((p, i) => ({ uid: `t${i}`, ...p }))] });

describe("the catalogue", () => {
  it("has well over a hundred things, each with a picture, a kind, a size and a price", () => {
    expect(ITEM_IDS.length).toBeGreaterThan(120);
    for (const id of ITEM_IDS) {
      const def = ITEM[id];
      expect(hasArt(id), id).toBe(true);
      expect(CATEGORIES.some((c) => c.id === def.cat), id).toBe(true);
      expect(def.w * def.h, id).toBeGreaterThan(0);
      if (def.layer === "wall") expect(def.h, id).toBe(1);
      if (def.tint !== undefined) expect(COLORS[def.tint], id).toBeDefined();
      if (def.workout) expect(ATTRIBUTE_IDS).toContain(def.workout.attribute);
      if (def.improve) expect(isBuildingId(def.improve.building) && def.improve.building !== "house", id).toBe(true);
    }
  });

  it("keeps the things that are just for looks cheap", () => {
    const looks = ITEM_IDS.filter((id) => justForLooks(ITEM[id]));
    expect(looks.length).toBeGreaterThanOrEqual(40);
    for (const id of looks) {
      const total = Object.values(ITEM[id].cost).reduce((sum, v) => sum + (v ?? 0), 0);
      expect(total, id).toBeLessThanOrEqual(5);
    }
  });

  it("has exercise for the body and the mind, and improvements for every building but houses", () => {
    const trained = new Set(ITEM_IDS.map((id) => ITEM[id].workout?.attribute).filter(Boolean));
    for (const a of ["strong", "fast", "resilient", "hardWorking", "fearless", "clever", "inventive"]) expect(trained.has(a as never), a).toBe(true);
    for (const b of BUILDINGS) if (b.id !== "house") expect(ITEM_IDS.some((id) => ITEM[id].improve?.building === b.id), b.id).toBe(true);
  });
});

describe("lots", () => {
  it("start as the building in the middle of a lawn, with doors and windows on its walls", () => {
    for (const b of BUILDINGS) {
      const lot = defaultLot(b.id);
      expect(lot.ground).toHaveLength(LOT_TILES * 2);
      expect(lot.walls).toHaveLength(LOT_TILES * 2);
      expect(groundAt(lot, 0).id).toBe("grass");
      expect(lot.items.some((p) => p.item === "door"), b.id).toBe(true);
      for (const p of lot.items) expect(canPlace(lot, p.item, p.x, p.y, p.r ?? 0, p.uid), `${b.id} ${p.item}`).toBe(true);
      expect(lot.items.every((p) => p.free)).toBe(true);
      // Stored and read back, it's the same.
      expect(normalizeLot(JSON.parse(JSON.stringify(lot)), b.id)).toEqual(lot);
    }
    const house = defaultLot("house");
    expect(wallAt(house, at(2, 1))).toEqual({ id: "brick", color: 5 });
    expect(groundAt(house, at(5, 7))).toEqual({ id: "planks", color: 16 });
    expect(groundAt(house, at(6, 12)).id).toBe("gravel"); // the path to the door
  });

  it("puts wall things on walls, everything else off them, rugs under furniture, and turns things round", () => {
    const lot = defaultLot("house");
    expect(canPlace(lot, "window", 5, 1)).toBe(true);
    expect(canPlace(lot, "window", 5, 3)).toBe(false); // not a wall
    expect(canPlace(lot, "window", 4, 1)).toBe(false); // a window's already there
    expect(canPlace(lot, "wideWindow", 16, 1)).toBe(true); // both tiles on the wall
    expect(canPlace(lot, "wideWindow", 17, 2)).toBe(false); // the second tile isn't wall
    expect(canPlace(lot, "chair", 2, 4)).toBe(false); // on the wall
    expect(canPlace(lot, "tree", 0, 11)).toBe(true); // in the yard
    expect(canPlace(lot, "tree", 19, 12)).toBe(false); // off the lot
    const bed = withItems(lot, { item: "bed", x: 3, y: 2 });
    expect(canPlace(bed, "nightstand", 4, 3)).toBe(false); // on the bed
    expect(canPlace(bed, "rug", 3, 2)).toBe(true); // a rug goes under it
    expect(canPlace(bed, "nightstand", 5, 2)).toBe(true);
    // A sofa is 3 × 1; turned, 1 × 3.
    expect(footprint(ITEM.sofa, 1)).toEqual({ w: 1, h: 3 });
    expect(canPlace(lot, "sofa", 3, 6, 1)).toBe(true);
    expect(canPlace(lot, "sofa", 3, 8, 1)).toBe(false); // runs into the wall below
    expect(footprint(ITEM.window, 1)).toEqual({ w: 1, h: 1 }); // wall things don't turn
  });

  it("builds walls round furniture, and takes down what hangs on walls with them", () => {
    let lot = withItems(defaultLot("house"), { item: "chair", x: 4, y: 12 });
    const built = buildWalls(lot, [at(3, 12), at(4, 12), at(5, 12), at(2, 1)], wallCode("hedge", 0));
    expect(built.added).toBe(2); // the chair's tile is skipped; (2, 1) was already a wall: repainted
    expect(built.skipped).toBe(1);
    expect(hasWall(built.lot, at(4, 12))).toBe(false);
    expect(wallAt(built.lot, at(2, 1))?.id).toBe("hedge");
    lot = built.lot;
    const erased = eraseWalls(lot, [at(4, 1), at(5, 1)]);
    expect(hasWall(erased.lot, at(4, 1))).toBe(false);
    expect(erased.removed.map((p) => p.item)).toEqual(["window"]);
  });

  it("keeps stored lots in shape: anything broken, misplaced or in the wrong building is left out", () => {
    const lot = defaultLot("house");
    const broken = { ...lot, ground: "nonsense", items: [...lot.items, { uid: "x", item: "unicorn", x: 1, y: 1 }, { uid: "y", item: "shelves", x: 4, y: 7 }, { uid: "z", item: "chair", x: 2, y: 4 }] };
    const fixed = normalizeLot(broken, "house")!;
    expect(fixed.ground).toBe(lot.ground);
    expect(fixed.items).toHaveLength(lot.items.length);
    expect(normalizeLot(lot, "forge")).toBeNull(); // a different building
  });

  it("moves an old three-room house's furniture into the new house", () => {
    const { lot, refund } = houseFromRooms([
      { floor: "stone", items: [{ item: "sofa" }, { item: "fireplace" }, { item: "painting" }] },
      { items: [{ item: "stove" }, { item: "fridge" }] },
      { items: [{ item: "bed" }, { item: "nonsense" }] },
    ]);
    expect(refund).toEqual([]);
    const placed = (id: string) => lot.items.find((p) => p.item === id)!;
    expect(placed("sofa").y).toBeGreaterThanOrEqual(6); // the living room
    expect(placed("stove").x).toBeGreaterThanOrEqual(11); // the kitchen
    expect(placed("bed").y).toBeLessThanOrEqual(4); // the bedroom
    expect(hasWall(lot, at(placed("painting").x, placed("painting").y))).toBe(true);
    expect(groundAt(lot, at(4, 7)).id).toBe("stone");
  });
});

describe("what lots do", () => {
  it("makes homes comfier with furniture and with what a home needs", () => {
    const empty = defaultLot("house");
    expect(lotComfort(empty)).toEqual({ items: 0, needs: [], total: 0 });
    const lot = withItems(
      empty,
      { item: "bed", x: 3, y: 2 },
      { item: "stove", x: 11, y: 6 },
      { item: "fridge", x: 12, y: 6 },
      { item: "counter", x: 13, y: 6 },
      { item: "plant", x: 9, y: 9 },
      { item: "tree", x: 0, y: 11 },
    );
    const c = lotComfort(lot);
    expect(c.needs).toEqual(["sleep", "cook", "garden"]);
    expect(c.items).toBe(5 + 2 + 2 + 1); // the plant and the tree are just for looks
    expect(c.total).toBe(c.items + 3 * NEED_COMFORT);
    // Only homes count, and only for the house standing there.
    const t = town([5, "house"], [6, "forge"]);
    expect(homesComfort({ "5": lot, "6": { ...lot, b: "forge" } }, t)).toBe(c.total);
    expect(homesComfort({ "5": lot }, town([5, "forge"]))).toBe(0);
    expect(homeBoost({ lots: { "5": lot } }, t)).toBeCloseTo(1 + Math.floor(c.total / 10) * 0.02);
  });

  it("adds up the buildings' improvements, each counting up to its most", () => {
    const t = town([0, "warehouse"], [1, "sawmill"], [2, "forge"]);
    const store = withItems(defaultLot("warehouse"), ...[0, 2, 4, 6, 8].map((i) => ({ item: "shelves" as const, x: 6 + (i % 8), y: 3 + Math.floor(i / 8) })));
    const mill = withItems(defaultLot("sawmill"), { item: "sawBench", x: 6, y: 3 });
    const forge = withItems(defaultLot("forge"), { item: "anvil", x: 6, y: 3 });
    const lots = { "0": store, "1": mill, "2": forge };
    const imp = improvements(lots, t);
    expect(imp.storage).toBe(4 * 75); // five shelves, but four count
    expect(imp.boost.timber).toBeCloseTo(0.1);
    expect(imp.trains.strong).toBeCloseTo(0.1);
    const village = { levels: { warehouse: 1 }, lots };
    expect(capacity(village, t)).toBe(300 + 300 + 300);
    const v = { ...initialState([A, B]).village, lots };
    expect(rates(v, t).timber).toBeCloseTo(8 * (1 + 0.25 + 0.1));
  });
});

describe("playing on a lot", () => {
  const play = (state: AdventureState, who: string, action: Parameters<typeof applyAction>[3], now?: number) => applyAction(state, who, who === A ? B : A, action, now);
  const start = () => {
    let s = initialState([A, B]);
    s = play(s, A, { type: "choose-hero", hero: "mara-ranger" }).state;
    s = play(s, B, { type: "choose-hero", hero: "fox-tinkerer" }).state;
    s = { ...s, coins: 500, village: { ...s.village, resources: { timber: 900, wool: 900, honey: 900, crystal: 900 } } };
    return play(s, A, { type: "build", building: "house", plot: 5 }).state;
  };

  it("puts things in, turns, moves, recolours and takes them away, getting back what they cost", () => {
    let s = start();
    const { timber, wool } = s.village.resources;
    const r = play(s, B, { type: "furnish", plot: 5, item: "bed", x: 3, y: 2, c: 4 });
    expect(r.summary).toBe("{me} put a double bed in House 1.");
    expect(r.quiet).toBe(true);
    s = r.state;
    const bed = s.village.lots["5"].items.at(-1)!;
    expect(bed).toMatchObject({ item: "bed", x: 3, y: 2, c: 4 });
    expect(s.village.resources).toMatchObject({ timber: timber - 8, wool: wool - 8 });
    expect(() => play(s, A, { type: "furnish", plot: 5, item: "chair", x: 2, y: 4 })).toThrow(/doesn't fit/);
    expect(() => play(s, A, { type: "furnish", plot: 5, item: "window", x: 6, y: 3 })).toThrow(/goes on a wall/);
    expect(() => play(s, A, { type: "furnish", plot: 3, item: "chair", x: 1, y: 1 })).toThrow(/no building/);
    s = play(s, A, { type: "furnish", plot: 5, item: "sofa", x: 3, y: 6, r: 1 }).state;
    const sofa = s.village.lots["5"].items.at(-1)!;
    expect(sofa.r).toBe(1);
    s = play(s, A, { type: "move-item", plot: 5, uid: sofa.uid, x: 4, y: 6, r: 0 }).state;
    expect(s.village.lots["5"].items.at(-1)).toMatchObject({ x: 4, y: 6, r: 0 });
    s = play(s, A, { type: "recolor", plot: 5, uid: bed.uid, c: 12 }).state;
    expect(s.village.lots["5"].items.find((p) => p.uid === bed.uid)!.c).toBe(12);
    expect(() => play(s, A, { type: "recolor", plot: 5, uid: s.village.lots["5"].items.find((p) => p.item === "door")!.uid, c: 99 })).toThrow(/colours/);
    s = play(s, A, { type: "remove-item", plot: 5, uid: bed.uid }).state;
    expect(s.village.resources.wool).toBe(wool - 8); // the sofa's wool; the bed's came back
    // Things that came with the house give nothing back.
    const door = s.village.lots["5"].items.find((p) => p.item === "door")!;
    const before = s.village.resources.timber;
    s = play(s, A, { type: "remove-item", plot: 5, uid: door.uid }).state;
    expect(s.village.resources.timber).toBe(before);
  });

  it("lays ground for free, and builds walls for a timber a tile (taking them down gives nothing back)", () => {
    let s = start();
    const timber = s.village.resources.timber;
    s = play(s, A, { type: "paint", plot: 5, tool: "ground", tiles: [at(0, 13), at(1, 13)], style: groundCode("water", 0) }).state;
    expect(groundAt(s.village.lots["5"], at(1, 13)).id).toBe("water");
    expect(s.village.resources.timber).toBe(timber);
    const w = play(s, A, { type: "paint", plot: 5, tool: "wall", tiles: [0, 1, 2, 3].map((x) => at(x, 12)), style: wallCode("fence", 1) });
    expect(w.quiet).toBe(true);
    s = w.state;
    expect(s.village.resources.timber).toBe(timber - 4);
    s = play(s, A, { type: "paint", plot: 5, tool: "erase", tiles: [at(0, 12), at(4, 1)] }).state;
    expect(hasWall(s.village.lots["5"], at(0, 12))).toBe(false);
    expect(s.village.lots["5"].items.some((p) => p.x === 4 && p.y === 1)).toBe(false); // the window came down with the wall
    expect(s.village.resources.timber).toBe(timber - 4);
    expect(() => play(s, A, { type: "paint", plot: 5, tool: "ground", tiles: [LOT_TILES], style: groundCode("sand", 0) })).toThrow(/aren't on the lot/);
    expect(() => play(s, A, { type: "paint", plot: 5, tool: "wall", tiles: [at(0, 0)], style: "zz" })).toThrow(/No such wall/);
  });

  it("improves buildings with their own improvements only, up to their most, and logs them", () => {
    let s = start();
    s = play(s, A, { type: "build", building: "warehouse", plot: 0 }).state;
    const r = play(s, A, { type: "furnish", plot: 0, item: "shelves", x: 6, y: 3 });
    expect(r.quiet).toBeFalsy();
    expect(r.summary).toBe("{me} improved the Storehouse (tall shelves): The storehouse keeps 75 more of everything.");
    s = r.state;
    expect(capacity(s.village, s.town)).toBe(300 + 300 + 75);
    expect(() => play(s, A, { type: "furnish", plot: 5, item: "shelves", x: 4, y: 7 })).toThrow(/belongs in the Storehouse/);
    for (const x of [8, 10, 12]) s = play(s, A, { type: "furnish", plot: 0, item: "shelves", x, y: 3 }).state;
    expect(() => play(s, A, { type: "furnish", plot: 0, item: "shelves", x: 6, y: 5 })).toThrow(/Only 4/);
    s = play(s, A, { type: "build", building: "forge", plot: 1 }).state;
    s = play(s, A, { type: "furnish", plot: 1, item: "anvil", x: 6, y: 3 }).state;
    expect(trainingMultiplier(s, "strong")).toBeCloseTo(1.6);
  });

  it("works out on exercise things once every few hours, for each player", () => {
    let s = start();
    s = play(s, A, { type: "furnish", plot: 5, item: "dumbbells", x: 1, y: 12 }).state;
    const uid = s.village.lots["5"].items.at(-1)!.uid;
    const now = 1_000_000_000_000;
    const r = play(s, A, { type: "use", plot: 5, uid }, now);
    expect(r.summary).toBe("{me} lifted dumbbells.");
    expect(r.quiet).toBeFalsy();
    s = r.state;
    expect(s.players[A].training.strong).toBe(20);
    expect(s.players[A].xp).toBeGreaterThan(0);
    expect(() => play(s, A, { type: "use", plot: 5, uid }, now + 60_000)).toThrow(/Have a rest first.*2h 59m/);
    s = play(s, B, { type: "use", plot: 5, uid }, now + 60_000).state; // the other player can
    s = play(s, A, { type: "use", plot: 5, uid }, now + WORKOUT_HOURS * 3_600_000).state;
    expect(s.players[A].training.strong).toBe(40);
    const bed = play(s, A, { type: "furnish", plot: 5, item: "bed", x: 3, y: 2 }).state;
    expect(() => play(bed, A, { type: "use", plot: 5, uid: bed.village.lots["5"].items.at(-1)!.uid })).toThrow(/isn't for exercise/);
  });
});

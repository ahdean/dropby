/**
 * Inside the village's buildings (src/lib/adventure/home.ts): lots on four
 * levels, walls on the lines between tiles, rooms, things to put in, what a
 * home needs, improvements, walking about, and workouts.
 */
import { describe, expect, it } from "vitest";
import { ATTRIBUTE_IDS } from "@/lib/adventure/attributes";
import {
  CATEGORIES,
  COLORS,
  EDGES,
  GROUND,
  ITEM,
  ITEM_IDS,
  LEVELS,
  LOT_H,
  LOT_TILES,
  LOT_W,
  NEEDS,
  NEED_COMFORT,
  WORKOUT_HOURS,
  blockedTiles,
  buildWalls,
  canHang,
  canPlace,
  canStep,
  closeLot,
  defaultLot,
  eraseWalls,
  findPath,
  fits,
  footprint,
  groundCode,
  groundOf,
  hEdge,
  homesComfort,
  houseFromRooms,
  improvements,
  justForLooks,
  layFloor,
  lotComfort,
  newLot,
  normalizeLot,
  openLot,
  perimeter,
  rle,
  stairLinks,
  tileId,
  tilesOf,
  unrle,
  vEdge,
  wallCode,
  wallOf,
  type Grid,
  type Lot,
  type PlacedItem,
} from "@/lib/adventure/home";
import { applyAction, initialState, trainingMultiplier, type AdventureState } from "@/lib/adventure/state";
import { BUILDINGS, PLOTS, isBuildingId, type BuildingId } from "@/lib/adventure/town";
import { capacity, homeBoost, normalizeVillage, rates } from "@/lib/adventure/village";
import { MODELS, WALL_ART, missingArt, prims } from "@/components/adventure/lot/models";

const A = "player-a";
const B = "player-b";
const town = (...pairs: [number, BuildingId][]) => {
  const t: (BuildingId | null)[] = Array.from({ length: PLOTS }, () => null);
  for (const [plot, b] of pairs) t[plot] = b;
  return t;
};
const house = () => openLot(defaultLot("house"));
const withItems = (g: Grid, ...items: Omit<PlacedItem, "uid">[]): Grid => ({ ...g, items: [...g.items, ...items.map((p, i) => ({ uid: `t${i}`, ...p }))] });
const G = GROUND;

describe("the catalogue", () => {
  it("has well over a hundred things, each with a kind, a size and a price", () => {
    expect(ITEM_IDS.length).toBeGreaterThan(130);
    for (const id of ITEM_IDS) {
      const def = ITEM[id];
      expect(CATEGORIES.some((c) => c.id === def.cat), id).toBe(true);
      expect(def.w * def.h, id).toBeGreaterThan(0);
      if (def.layer === "wall") expect(def.h, id).toBe(1);
      if (def.tint !== undefined) expect(COLORS[def.tint], id).toBeDefined();
      if (def.workout) expect(ATTRIBUTE_IDS).toContain(def.workout.attribute);
      if (def.improve) expect(isBuildingId(def.improve.building) && def.improve.building !== "house", id).toBe(true);
    }
  });

  it("has a 3D model for every thing on the floor and a picture for every thing on a wall", () => {
    expect(missingArt((id) => ITEM[id].layer === "wall")).toEqual([]);
    for (const id of ITEM_IDS) if (ITEM[id].layer !== "wall") expect(prims(id).length, id).toBeGreaterThan(0);
    expect(Object.keys(MODELS).every((id) => ITEM_IDS.includes(id as never))).toBe(true);
    expect(Object.keys(WALL_ART).every((id) => ITEM_IDS.includes(id as never))).toBe(true);
  });

  it("keeps the things that are just for looks cheap", () => {
    const looks = ITEM_IDS.filter((id) => justForLooks(ITEM[id]));
    expect(looks.length).toBeGreaterThanOrEqual(40);
    for (const id of looks) expect(Object.values(ITEM[id].cost).reduce((sum, v) => sum + (v ?? 0), 0), id).toBeLessThanOrEqual(5);
  });

  it("has exercise for the body and the mind, and improvements for every building but houses", () => {
    const trained = new Set(ITEM_IDS.map((id) => ITEM[id].workout?.attribute));
    for (const a of ["strong", "fast", "resilient", "hardWorking", "fearless", "clever", "inventive"]) expect(trained.has(a as never), a).toBe(true);
    for (const b of BUILDINGS) if (b.id !== "house") expect(ITEM_IDS.some((id) => ITEM[id].improve?.building === b.id), b.id).toBe(true);
  });
});

describe("lots", () => {
  it("are stored compactly and open up the same", () => {
    expect(rle(["g0", "g0", "g0", "P5", "", ""])).toBe("g03P5..2");
    expect(unrle("g03P5..2", 6)).toEqual(["g0", "g0", "g0", "P5", "", ""]);
    expect(unrle("g03", 4)).toBeNull(); // too short
    expect(unrle("3g", 1)).toBeNull();
    const lot = defaultLot("house");
    expect(JSON.stringify(lot).length).toBeLessThan(4000);
    const g = openLot(lot);
    expect(g.floor).toHaveLength(LEVELS.length);
    expect(g.floor[G]).toHaveLength(LOT_TILES);
    expect(g.walls[G]).toHaveLength(EDGES);
    expect(openLot(closeLot(g))).toEqual(g);
  });

  it("come furnished when a house is built: everything a home needs, nothing in the way, and nothing to give back for it", () => {
    const lot = newLot("house");
    const g = openLot(lot);
    const own = g.items.slice(openLot(defaultLot("house")).items.length);
    expect(own.length).toBeGreaterThan(20);
    expect(g.items.every((p) => p.free)).toBe(true);
    expect(new Set(g.items.map((p) => p.uid)).size).toBe(g.items.length);
    for (const p of own) expect(fits({ ...g, items: g.items.filter((q) => q !== p) }, p), p.item).toBe(true);
    expect(lotComfort(lot).needs).toHaveLength(NEEDS.length);
    // from the front door to beside every thing in the house
    const blocked = blockedTiles(g);
    const seen = new Set([tileId(11, 14)]);
    const todo: [number, number][] = [[11, 14]];
    for (let at = todo.pop(); at; at = todo.pop())
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [x, y] = [at[0] + dx, at[1] + dy];
        const id = tileId(x, y);
        if (x < 0 || y < 0 || x >= LOT_W || y >= LOT_H || seen.has(id) || blocked.has(`${G}:${id}`) || !canStep(g, G, at[0], at[1], x, y)) continue;
        seen.add(id);
        todo.push([x, y]);
      }
    for (const p of own.filter((q) => ITEM[q.item].layer === "floor")) {
      const near = tilesOf(p).flatMap((t) => [t - 1, t + 1, t - LOT_W, t + LOT_W]);
      expect(near.some((t) => seen.has(t)), p.item).toBe(true);
    }
    expect(normalizeLot(JSON.parse(JSON.stringify(lot)), "house")!.lot).toEqual(lot);
    expect(newLot("bakery")).toEqual(defaultLot("bakery"));
  });

  it("start as the building on a lawn, a path to the door, walls joined into rooms, and empty upstairs and basement", () => {
    for (const b of BUILDINGS) {
      const lot = defaultLot(b.id);
      const g = openLot(lot);
      expect(groundOf(g.floor[G][0]).id).toBe("grass");
      expect(g.floor[0].every((c) => c === "")).toBe(true);
      expect(g.floor[2].every((c) => c === "")).toBe(true);
      expect(g.items.some((p) => ITEM[p.item].through === "door"), b.id).toBe(true);
      for (const p of g.items) expect(canHang({ ...g, items: g.items.filter((q) => q !== p) }, p.item, p.lv, p.e!, p.x, p.y, p.s), `${b.id} ${p.item}`).toBe(true);
      expect(normalizeLot(JSON.parse(JSON.stringify(lot)), b.id)!.lot).toEqual(lot);
    }
    const g = house();
    expect(wallOf(g.walls[G][hEdge(8, 5)])).toEqual({ id: "brick", color: 5 }); // the outside
    expect(wallOf(g.walls[G][vEdge(15, 12)]).id).toBe("plain"); // between the living room and kitchen
    expect(groundOf(g.floor[G][tileId(10, 12)]).id).toBe("planks");
    expect(groundOf(g.floor[G][tileId(11, 20)]).id).toBe("gravel");
  });

  it("puts wall things on walls, through them or on one side, and floor things on floors, uncut by walls", () => {
    const g = house();
    expect(canHang(g, "window", G, "h", 10, 5)).toBe(true);
    expect(canHang(g, "window", G, "h", 9, 5)).toBe(false); // a window's there already
    expect(canHang(g, "window", G, "h", 10, 7)).toBe(false); // no wall there
    expect(canHang(g, "painting", G, "h", 13, 10, 1)).toBe(true);
    const art = withItems(g, { item: "painting", lv: G, x: 13, y: 10, e: "h", s: 1 });
    expect(canHang(art, "painting", G, "h", 13, 10, -1)).toBe(true); // the other side of the wall
    expect(canHang(art, "painting", G, "h", 13, 10, 1)).toBe(false);
    expect(canHang(art, "window", G, "h", 13, 10)).toBe(false); // a window goes through both sides
    expect(canHang(g, "wideWindow", G, "h", 21, 5)).toBe(false); // runs off the wall
    expect(canPlace(g, "tree", G, 0, 0)).toBe(true);
    expect(canPlace(g, "tree", G, LOT_W - 1, 0)).toBe(false); // off the lot
    expect(canPlace(g, "sofa", G, 13, 12)).toBe(false); // the wall between living room and kitchen cuts it
    expect(canPlace(g, "sofa", G, 9, 12)).toBe(true);
    expect(canPlace(g, "chair", 2, 9, 12)).toBe(false); // no floor upstairs yet
    expect(canPlace(g, "chair", 0, 9, 12)).toBe(false); // nor in the basement
    const bed = withItems(g, { item: "bed", lv: G, x: 8, y: 5 });
    expect(canPlace(bed, "rug", G, 8, 5)).toBe(true); // under it
    expect(canPlace(bed, "nightstand", G, 9, 6)).toBe(false);
    expect(footprint(ITEM.sofa, 1)).toEqual({ w: 1, h: 3 });
    expect(canPlace(g, "sofa", G, 9, 10, 1)).toBe(true);
    expect(canPlace(g, "stairs", 3, 9, 10)).toBe(false); // no stairs from the top floor
  });

  it("builds floors upstairs only over rooms, digs out the basement anywhere, and makes rooms with walls all round", () => {
    const g = house();
    const tiles = [tileId(9, 11), tileId(10, 11), tileId(3, 3)];
    const up = layFloor(g, 2, tiles, groundCode("planks", 16));
    expect(up.skipped).toBe(1); // (3, 3) is lawn below
    expect(up.grid.floor[2][tileId(9, 11)]).toBe(groundCode("planks", 16));
    expect(layFloor(up.grid, 3, [tileId(9, 11), tileId(10, 12)], groundCode("tiles", 0)).skipped).toBe(1); // only over the second floor
    expect(layFloor(g, 0, [tileId(3, 3)], groundCode("stone", 15)).skipped).toBe(0);
    // A room's walls go round its tiles.
    const room = [tileId(2, 2), tileId(3, 2), tileId(2, 3), tileId(3, 3)];
    expect(perimeter(room).sort((a, b) => a - b)).toEqual([hEdge(2, 2), hEdge(3, 2), hEdge(2, 4), hEdge(3, 4), vEdge(2, 2), vEdge(2, 3), vEdge(4, 2), vEdge(4, 3)].sort((a, b) => a - b));
  });

  it("builds walls round furniture, and takes down what hangs on walls with them", () => {
    const g = withItems(house(), { item: "sofa", lv: G, x: 2, y: 18 });
    const built = buildWalls(g, G, [vEdge(3, 18), hEdge(2, 18), hEdge(8, 5)], wallCode("hedge", 0));
    expect(built.skipped).toBe(1); // through the sofa
    expect(built.added).toBe(1); // (8, 5) was a wall already: repainted
    expect(wallOf(built.grid.walls[G][hEdge(8, 5)]).id).toBe("hedge");
    const erased = eraseWalls(house(), G, [hEdge(9, 5), hEdge(10, 5)]);
    expect(erased.grid.walls[G][hEdge(9, 5)]).toBe("");
    expect(erased.removed.map((p) => p.item)).toEqual(["window"]);
  });

  it("finds the way round walls, through doors, and up stairs", () => {
    const g = house();
    // From the path outside to the bedroom: in the front door, through the living room door.
    const path = findPath(g, { lv: G, x: 11, y: 20 }, { lv: G, x: 9, y: 6 })!;
    expect(path[0]).toEqual({ lv: G, x: 11, y: 20 });
    expect(path.at(-1)).toEqual({ lv: G, x: 9, y: 6 });
    expect(path.some((s) => s.x === 11 && s.y === 15)).toBe(true); // the front door step
    expect(path.some((s) => s.x === 10 && s.y === 9)).toBe(true); // through the bedroom door
    // With the doors gone, there's no way in.
    const shut = { ...g, items: [] };
    expect(findPath(shut, { lv: G, x: 11, y: 20 }, { lv: G, x: 9, y: 6 })).toBeNull();
    // Stairs in the living room up to a second floor.
    let up = layFloor(g, 2, [tileId(9, 10), tileId(9, 11), tileId(10, 10)], groundCode("planks", 16)).grid;
    up = withItems(up, { item: "stairs", lv: G, x: 9, y: 11 });
    // (on at the front or beside the first step, off straight ahead: beside the last step there's no floor upstairs)
    const ways = stairLinks(up);
    expect(ways.map((l) => l.to)).toEqual(ways.map(() => ({ lv: 2, x: 9, y: 10 })));
    expect(ways[0].from).toEqual({ lv: G, x: 9, y: 14 });
    expect(ways.map((l) => l.from)).toContainEqual({ lv: G, x: 10, y: 13 });
    const climb = findPath(up, { lv: G, x: 12, y: 13 }, { lv: 2, x: 10, y: 10 })!;
    expect(climb.at(-1)).toEqual({ lv: 2, x: 10, y: 10 });
    // …up from the foot of the stairs, never through their side
    expect(climb.some((s) => s.lv === G && s.x === 9 && s.y >= 11 && s.y <= 13)).toBe(false);
    expect(climb.filter((s) => s.lv === G).at(-1)!.y).toBeGreaterThanOrEqual(13);
    // Nothing stands over a stairwell upstairs.
    expect(canPlace(up, "chair", 2, 9, 10)).toBe(true);
    expect(canPlace(up, "chair", 2, 9, 11)).toBe(false);
    // Furniture is in the way.
    const blocked = withItems(g, { item: "bed", lv: G, x: 11, y: 16 });
    expect(findPath(blocked, { lv: G, x: 11, y: 20 }, { lv: G, x: 11, y: 16 })).toBeNull();
  });

  it("moves an old lot's things (and an old three-room house's) into a new lot, handing back what doesn't fit", () => {
    const old = { b: "house", ground: "g0".repeat(280), walls: "..".repeat(280), items: [{ uid: "1", item: "door", x: 6, y: 10, free: true }, { uid: "20", item: "sofa", x: 3, y: 6, c: 4 }, { uid: "21", item: "tree", x: 0, y: 11 }, { uid: "22", item: "painting", x: 4, y: 1 }] };
    const moved = normalizeLot(old, "house")!;
    expect(moved.refund).toEqual([]);
    const items = moved.lot.items.filter((p) => !p.free);
    expect(items.map((p) => p.item).sort()).toEqual(["painting", "sofa", "tree"]);
    expect(items.find((p) => p.item === "sofa")!.c).toBe(4);
    expect(items.find((p) => p.item === "tree")!.y).toBeGreaterThan(14); // in the yard
    const rooms = houseFromRooms([{ floor: "stone", items: [{ item: "sofa" }] }, { items: [{ item: "stove" }] }, { items: [{ item: "bed" }, { item: "nonsense" }] }]);
    const placed = (id: string) => rooms.lot.items.find((p) => p.item === id)!;
    expect(placed("sofa").y).toBeGreaterThanOrEqual(10); // the living room
    expect(placed("stove").x).toBeGreaterThanOrEqual(15); // the kitchen
    expect(placed("bed").y).toBeLessThanOrEqual(9); // the bedroom
    expect(groundOf(openLot(rooms.lot).floor[G][tileId(10, 12)]).id).toBe("stone");
    // Villages hand back what didn't fit.
    const t = town([2, "house"]);
    const v = normalizeVillage({ resources: { timber: 0, wool: 0, honey: 0, crystal: 0 }, lots: { "2": old } }, t);
    expect(v.lots["2"].v).toBe(2);
  });

  it("keeps stored lots in shape: anything broken, misplaced or in the wrong building is left out", () => {
    const lot = defaultLot("house");
    const broken = { ...lot, items: [...lot.items, { uid: "x", item: "unicorn", lv: G, x: 1, y: 1 }, { uid: "y", item: "shelves", lv: G, x: 4, y: 17 }, { uid: "z", item: "chair", lv: 2, x: 2, y: 4 }] };
    expect(normalizeLot(broken, "house")!.lot.items).toHaveLength(lot.items.length);
    expect(normalizeLot(lot, "forge")).toBeNull();
    expect(normalizeLot({ ...lot, levels: lot.levels.slice(0, 2) }, "house")).toBeNull();
  });
});

describe("what lots do", () => {
  it("makes homes comfier with furniture and with what a home needs, upstairs too", () => {
    const empty = house();
    expect(lotComfort(empty)).toEqual({ items: 0, needs: [], total: 0 });
    const g = withItems(empty, { item: "bed", lv: 2, x: 9, y: 11 }, { item: "stove", lv: G, x: 15, y: 10 }, { item: "fridge", lv: G, x: 16, y: 10 }, { item: "counter", lv: G, x: 17, y: 10 }, { item: "plant", lv: G, x: 9, y: 13 }, { item: "tree", lv: G, x: 0, y: 0 });
    const c = lotComfort(g);
    expect(c.needs).toEqual(["sleep", "cook", "garden"]);
    expect(c.items).toBe(5 + 2 + 2 + 1);
    expect(c.total).toBe(c.items + 3 * NEED_COMFORT);
    const lot = closeLot(g);
    const t = town([5, "house"], [6, "forge"]);
    expect(homesComfort({ "5": lot, "6": { ...lot, b: "forge" } }, t)).toBe(c.total);
    expect(homeBoost({ lots: { "5": lot } }, t)).toBeCloseTo(1 + Math.floor(c.total / 10) * 0.02);
  });

  it("adds up the buildings' improvements, each counting up to its most", () => {
    const t = town([0, "warehouse"], [1, "sawmill"], [2, "forge"]);
    const store = closeLot(withItems(openLot(defaultLot("warehouse")), ...[10, 12, 14, 16, 18].map((x) => ({ item: "shelves" as const, lv: G, x, y: 8 }))));
    const mill = closeLot(withItems(openLot(defaultLot("sawmill")), { item: "sawBench", lv: G, x: 10, y: 8 }));
    const forge = closeLot(withItems(openLot(defaultLot("forge")), { item: "anvil", lv: G, x: 10, y: 8 }));
    const lots = { "0": store, "1": mill, "2": forge };
    const imp = improvements(lots, t);
    expect(imp.storage).toBe(4 * 75);
    expect(imp.boost.timber).toBeCloseTo(0.1);
    expect(imp.trains.strong).toBeCloseTo(0.1);
    expect(capacity({ levels: { warehouse: 1 }, lots }, t)).toBe(900);
    expect(rates({ ...initialState([A, B]).village, lots }, t).timber).toBeCloseTo(8 * (1 + 0.25 + 0.1));
  });
});

describe("playing on a lot", () => {
  const play = (state: AdventureState, who: string, action: Parameters<typeof applyAction>[3], now?: number) => applyAction(state, who, who === A ? B : A, action, now);
  /** With a house from before starter furniture on plot 5: empty, and not stored. */
  const start = () => {
    let s = initialState([A, B]);
    s = play(s, A, { type: "choose-hero", hero: "june" }).state;
    s = play(s, B, { type: "choose-hero", hero: "rosa" }).state;
    s = { ...s, coins: 500, village: { ...s.village, resources: { timber: 900, wool: 900, honey: 900, crystal: 900 } } };
    s = play(s, A, { type: "build", building: "house", plot: 5 }).state;
    return { ...s, village: { ...s.village, lots: {} } } as AdventureState;
  };
  const grid = (s: AdventureState, plot = 5) => openLot(s.village.lots[String(plot)]);

  it("puts things in on any level, turns, moves, recolours and takes them away, getting back what they cost", () => {
    let s = start();
    const { timber, wool } = s.village.resources;
    const r = play(s, B, { type: "furnish", plot: 5, level: G, item: "bed", x: 8, y: 5, c: 4 });
    expect(r.summary).toBe("{me} put a double bed in House 1.");
    expect(r.quiet).toBe(true);
    s = r.state;
    const bed = grid(s).items.at(-1)!;
    expect(bed).toMatchObject({ item: "bed", lv: G, x: 8, y: 5, c: 4 });
    expect(s.village.resources).toMatchObject({ timber: timber - 8, wool: wool - 8 });
    expect(() => play(s, A, { type: "furnish", plot: 5, level: G, item: "sofa", x: 13, y: 12 })).toThrow(/doesn't fit/);
    expect(() => play(s, A, { type: "furnish", plot: 5, level: G, item: "window", x: 12, y: 12, e: "h" })).toThrow(/goes on a wall/);
    expect(() => play(s, A, { type: "furnish", plot: 3, level: G, item: "chair", x: 1, y: 1 })).toThrow(/no building/);
    s = play(s, A, { type: "furnish", plot: 5, level: G, item: "painting", x: 13, y: 10, e: "h", s: -1 }).state;
    expect(grid(s).items.at(-1)).toMatchObject({ e: "h", s: -1 });
    s = play(s, A, { type: "furnish", plot: 5, level: G, item: "sofa", x: 9, y: 10, r: 1 }).state;
    const sofa = grid(s).items.at(-1)!;
    expect(sofa.r).toBe(1);
    s = play(s, A, { type: "move-item", plot: 5, uid: sofa.uid, x: 9, y: 13, r: 0 }).state;
    expect(grid(s).items.find((p) => p.uid === sofa.uid)).toMatchObject({ x: 9, y: 13 });
    expect(grid(s).items.find((p) => p.uid === sofa.uid)!.r).toBeUndefined();
    s = play(s, A, { type: "recolor", plot: 5, uid: bed.uid, c: 12 }).state;
    expect(grid(s).items.find((p) => p.uid === bed.uid)!.c).toBe(12);
    s = play(s, A, { type: "remove-item", plot: 5, uid: bed.uid }).state;
    expect(s.village.resources.wool).toBe(wool - 8); // the sofa's wool; the bed's came back
    const door = grid(s).items.find((p) => p.item === "door")!;
    const before = s.village.resources.timber;
    s = play(s, A, { type: "remove-item", plot: 5, uid: door.uid }).state;
    expect(s.village.resources.timber).toBe(before); // it came with the house
  });

  it("lays floors, builds rooms, walls and upper floors, and digs out a basement", () => {
    let s = start();
    const timber = s.village.resources.timber;
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "floor", tiles: [tileId(0, 23), tileId(1, 23)], style: groundCode("water", 0) }).state;
    expect(groundOf(grid(s).floor[G][tileId(1, 23)]).id).toBe("water");
    expect(s.village.resources.timber).toBe(timber);
    // A 3 × 2 shed in the yard: floor and 10 pieces of wall.
    const shed = [0, 1, 2].flatMap((x) => [tileId(1 + x, 1), tileId(1 + x, 2)]);
    const r = play(s, A, { type: "paint", plot: 5, level: G, tool: "room", tiles: shed, style: groundCode("planks", 17), wall: wallCode("logs", 17) });
    s = r.state;
    expect(s.village.resources.timber).toBe(timber - 10);
    expect(grid(s).walls[G][hEdge(1, 1)]).toBe(wallCode("logs", 17));
    // An upper floor over the house, not over the lawn.
    expect(() => play(s, A, { type: "paint", plot: 5, level: 2, tool: "floor", tiles: [tileId(3, 20)], style: groundCode("planks", 16) })).toThrow(/rooms .* below/);
    expect(() => play(s, A, { type: "paint", plot: 5, level: 2, tool: "floor", tiles: [tileId(9, 11)], style: groundCode("grass", 0) })).toThrow(/for the yard/);
    s = play(s, A, { type: "paint", plot: 5, level: 2, tool: "room", tiles: [tileId(9, 11), tileId(10, 11)], style: groundCode("planks", 16), wall: wallCode("plain", 0) }).state;
    expect(grid(s).floor[2][tileId(10, 11)]).toBe(groundCode("planks", 16));
    s = play(s, A, { type: "paint", plot: 5, level: 0, tool: "floor", tiles: [tileId(3, 3)], style: groundCode("stone", 15) }).state;
    expect(grid(s).floor[0][tileId(3, 3)]).toBe(groundCode("stone", 15));
    s = play(s, A, { type: "paint", plot: 5, level: 0, tool: "unfloor", tiles: [tileId(3, 3)] }).state;
    expect(grid(s).floor[0][tileId(3, 3)]).toBe("");
    expect(() => play(s, A, { type: "paint", plot: 5, level: G, tool: "unfloor", tiles: [tileId(3, 3)] })).toThrow(/always there/);
    // Walls by their lines; taking them down takes down what hangs there, and gives nothing back.
    const t2 = s.village.resources.timber;
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "wall", edges: [hEdge(0, 22), hEdge(1, 22)], style: wallCode("fence", 1) }).state;
    expect(s.village.resources.timber).toBe(t2 - 2);
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "erase", edges: [hEdge(0, 22), hEdge(9, 5)] }).state;
    expect(grid(s).walls[G][hEdge(0, 22)]).toBe("");
    expect(grid(s).items.some((p) => p.item === "window" && p.x === 9 && p.y === 5)).toBe(false);
    expect(s.village.resources.timber).toBe(t2 - 2);
    expect(() => play(s, A, { type: "paint", plot: 5, level: 7, tool: "floor", tiles: [0], style: groundCode("sand", 0) })).toThrow(/no such floor/);
    expect(() => play(s, A, { type: "paint", plot: 5, level: G, tool: "wall", edges: [EDGES], style: wallCode("plain", 0) })).toThrow(/aren't on the lot/);
    expect(LOT_H).toBe(24);
  });

  it("improves buildings with their own improvements only, up to their most, and logs them", () => {
    let s = start();
    s = play(s, A, { type: "build", building: "warehouse", plot: 0 }).state;
    const r = play(s, A, { type: "furnish", plot: 0, level: G, item: "shelves", x: 10, y: 8 });
    expect(r.quiet).toBeFalsy();
    expect(r.summary).toBe("{me} improved the Storehouse (tall shelves): The storehouse keeps 75 more of everything.");
    s = r.state;
    expect(capacity(s.village, s.town)).toBe(675);
    expect(() => play(s, A, { type: "furnish", plot: 5, level: G, item: "shelves", x: 9, y: 12 })).toThrow(/belongs in the Storehouse/);
    for (const x of [12, 14, 16]) s = play(s, A, { type: "furnish", plot: 0, level: G, item: "shelves", x, y: 8 }).state;
    expect(() => play(s, A, { type: "furnish", plot: 0, level: G, item: "shelves", x: 10, y: 10 })).toThrow(/Only 4/);
    s = play(s, A, { type: "build", building: "forge", plot: 1 }).state;
    s = play(s, A, { type: "furnish", plot: 1, level: G, item: "anvil", x: 10, y: 8 }).state;
    expect(trainingMultiplier(s, "strong")).toBeCloseTo(1.6);
  });

  it("works out on exercise things once every few hours, for each player", () => {
    let s = start();
    s = play(s, A, { type: "furnish", plot: 5, level: G, item: "dumbbells", x: 1, y: 20 }).state;
    const uid = grid(s).items.at(-1)!.uid;
    const now = 1_000_000_000_000;
    const r = play(s, A, { type: "use", plot: 5, uid }, now);
    expect(r.summary).toBe("{me} lifted dumbbells.");
    s = r.state;
    expect(s.players[A].training.strong).toBe(20);
    expect(() => play(s, A, { type: "use", plot: 5, uid }, now + 60_000)).toThrow(/Have a rest first.*2h 59m/);
    s = play(s, B, { type: "use", plot: 5, uid }, now + 60_000).state;
    s = play(s, A, { type: "use", plot: 5, uid }, now + WORKOUT_HOURS * 3_600_000).state;
    expect(s.players[A].training.strong).toBe(40);
  });

  it("opens a house nobody has changed since before starter furniture as it was: empty, with its doors and windows", () => {
    const s = start();
    expect(s.village.lots["5"]).toBeUndefined();
    const lot: Lot = defaultLot("house");
    expect(openLot(lot).items.length).toBeGreaterThan(10);
    expect(lotComfort(lot).total).toBe(0);
  });
});

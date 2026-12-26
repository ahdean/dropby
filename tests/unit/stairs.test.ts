/** Going up and down stairs: walking to them, pushing onto them, turning back on them, and where they come out. */
import { describe, expect, it } from "vitest";
import { FLOOR_UP, blockedTiles, defaultLot, groundCode, layFloor, layLanding, missingLanding, openLot, stairLinks, tileId, type Grid, type ItemId, type PlacedItem } from "@/lib/adventure/home";
import { floorOf, makeWorld, newActor, settle, stairsBy, takeStairs, tick, walkTo, type Actor, type World } from "@/lib/adventure/live";

const G = 1;
const rect = (x0: number, y0: number, x1: number, y1: number) => {
  const out: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push(tileId(x, y));
  return out;
};
/** The starting house with stairs in its living room (8–14, 10–14) and a floor over it. */
function house(item: ItemId, x: number, y: number, r = 0, up = rect(8, 10, 13, 14)): Grid {
  const g = openLot(defaultLot("house"));
  return { ...layFloor(g, 2, up, groundCode("planks", 16)).grid, items: [...g.items, { uid: "s", item, lv: G, x, y, r } as PlacedItem] };
}
/** Time going by, with the keys pushed one way (or not), noting how high they are all along. */
function go(w: World, a: Actor, secs: number, keys: [number, number] | null = null) {
  const heights: number[] = [];
  const floors: number[] = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    const before = [a.x, a.y, a.lv * FLOOR_UP + a.z];
    for (const e of tick(w, [a], 1 / 60, keys && { x: keys[0], y: keys[1], run: false })) if (e.type === "floor") floors.push(e.lv);
    const after = [a.x, a.y, a.lv * FLOOR_UP + a.z];
    // never a jump: not across the floor, nor up or down
    expect(Math.hypot(after[0] - before[0], after[1] - before[1])).toBeLessThan(0.1);
    expect(Math.abs(after[2] - before[2])).toBeLessThan(2.6);
    heights.push(after[2]);
    if (!a.climb) expect(w.blocked.has(`${a.lv}:${tileId(Math.floor(a.x), Math.floor(a.y))}`), `${a.x},${a.y} on ${a.lv}`).toBe(false);
  }
  return { heights, floors };
}

describe("stairs", () => {
  for (const [item, x, y, r] of [["stairs", 9, 11, 0], ["stairs", 9, 12, 1], ["stairs", 9, 11, 2], ["stairs", 9, 12, 3], ["spiralStairs", 10, 12, 0], ["spiralStairs", 10, 12, 1], ["spiralStairs", 10, 12, 2], ["spiralStairs", 10, 12, 3]] as [ItemId, number, number, number][])
    it(`${item} turned ${r}: up to the next floor and down again, without a jump`, () => {
      const w = makeWorld(house(item, x, y, r));
      const a = newActor("a", { lv: G, x: 13, y: 14 }, true);
      expect(walkTo(w, a, { lv: 2, x: 13, y: 10 })).toBe(true);
      const up = go(w, a, 14);
      expect([a.lv, Math.floor(a.x), Math.floor(a.y), a.z]).toEqual([2, 13, 10, 0]);
      expect(up.floors).toEqual([2]);
      // (steadily up)
      expect(up.heights.every((h, i) => i === 0 || h >= up.heights[i - 1] - 1e-9)).toBe(true);
      expect(walkTo(w, a, { lv: G, x: 13, y: 14 })).toBe(true);
      const down = go(w, a, 14);
      expect([a.lv, Math.floor(a.x), Math.floor(a.y), a.z]).toEqual([G, 13, 14, 0]);
      expect(down.floors).toEqual([G]);
    });

  it("are climbed by pushing up against the first step, and walked off at the top with the keys still held", () => {
    const w = makeWorld(house("stairs", 9, 11));
    const a = newActor("a", { lv: G, x: 9, y: 14 }, true);
    const { floors } = go(w, a, 3.2, [0, -1]);
    expect(floors).toEqual([2]);
    expect(a.lv).toBe(2);
    expect(a.climb).toBeNull();
    // down again the other way, onto the ground
    expect(go(w, a, 3.2, [0, 1]).floors).toEqual([G]);
    expect(a.lv).toBe(G);
  });

  it("can't be walked onto from the side, nor from behind", () => {
    const w = makeWorld(house("stairs", 10, 11));
    for (const [x, y, dx, dy] of [[9, 11, 1, 0], [11, 11, -1, 0], [9, 12, 1, 0], [10, 10, 0, 1]]) {
      const a = newActor("a", { lv: G, x, y }, true);
      go(w, a, 1.5, [dx, dy]);
      expect([a.lv, a.z, a.climb]).toEqual([G, 0, null]);
    }
  });

  it("let you turn back half way, and go on by themselves when the keys are let go", () => {
    const w = makeWorld(house("stairs", 9, 11));
    const a = newActor("a", { lv: G, x: 9, y: 14 }, true);
    go(w, a, 0.9, [0, -1]);
    expect(a.climb).not.toBeNull();
    go(w, a, 1.6, [0, 1]);
    expect([a.lv, a.z, a.climb]).toEqual([G, 0, null]);
    go(w, a, 1, [0, -1]);
    expect(a.climb).not.toBeNull();
    go(w, a, 3);
    expect([a.lv, a.climb]).toEqual([2, null]);
    // asked to go somewhere downstairs while on the way up, they turn round
    go(w, a, 0.6, [0, 1]);
    expect(a.climb).not.toBeNull();
    expect(walkTo(w, a, { lv: 2, x: 13, y: 10 })).toBe(true);
    go(w, a, 6);
    expect([a.lv, Math.floor(a.x)]).toEqual([2, 13]);
  });

  it("with their back to a wall come out beside it", () => {
    // the living room's back wall is at y 10
    const g = house("stairs", 9, 10);
    expect(stairLinks(g).length).toBeGreaterThan(0);
    expect(stairLinks(g).every((l) => l.to.x !== 9)).toBe(true);
    const w = makeWorld(g);
    const a = newActor("a", { lv: G, x: 9, y: 13 }, true);
    // …and with the key still held they aren't taken straight down again
    go(w, a, 6, [Math.SQRT1_2, -Math.SQRT1_2]);
    expect(a.lv).toBe(2);
  });

  it("with no floor to come out on get some laid at the top, where a room below holds it up", () => {
    const g = house("stairs", 9, 11, 0, []);
    const p = g.items.at(-1)!;
    expect(stairLinks(g)).toEqual([]);
    expect(missingLanding(g, p)).toContain(tileId(9, 10));
    const laid = layLanding(g, p);
    expect(stairLinks(laid).length).toBeGreaterThan(0);
    expect(missingLanding(laid, p)).toEqual([]);
    expect(layLanding(laid, p)).toBe(laid);
    // (nothing is over the stairs themselves)
    expect(blockedTiles(laid).has(`2:${tileId(9, 11)}`)).toBe(true);
    // out in the yard there's nothing to hold a floor up
    const yard = house("stairs", 3, 16, 0, []);
    expect(missingLanding(yard, yard.items.at(-1)!)).toEqual([]);
  });

  it("are offered from beside them, up or down, and taken from there", () => {
    const w = makeWorld(house("stairs", 9, 11));
    const a = newActor("a", { lv: G, x: 10, y: 12 }, true);
    expect(stairsBy(w, a)).toMatchObject({ up: true, ways: true });
    expect(takeStairs(w, a, "s", true)).toBe(true);
    go(w, a, 8);
    expect([a.lv, floorOf(a)]).toEqual([2, 2]);
    expect(stairsBy(w, a)).toMatchObject({ up: false, ways: true });
    expect(takeStairs(w, a, "s", false)).toBe(true);
    go(w, a, 0.8);
    // taken away while they're on them: down on the nearest floor
    const bare = makeWorld({ ...w.grid, items: w.grid.items.filter((p) => p.uid !== "s") });
    settle(bare, a);
    expect([a.climb, a.z]).toEqual([null, 0]);
  });
});

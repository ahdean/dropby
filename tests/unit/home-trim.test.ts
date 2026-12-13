/**
 * Mouldings on walls and the village's own wall and floor patterns, made at
 * a workbench (src/lib/adventure/home.ts, the "paint" and "style" moves).
 */
import { describe, expect, it } from "vitest";
import {
  EDGES,
  GROUND,
  MAX_STYLES,
  STYLE_STARTS,
  TRIMS,
  buildWalls,
  cleanStyle,
  closeLot,
  defaultLot,
  eraseWalls,
  groundCode,
  hEdge,
  normalizeLot,
  openLot,
  setTrim,
  tileId,
  trimCode,
  trimOf,
  validGround,
  validTrim,
  validWall,
  wallCode,
  type CustomStyle,
} from "@/lib/adventure/home";
import { applyAction, initialState, type AdventureState } from "@/lib/adventure/state";
import { normalizeVillage } from "@/lib/adventure/village";

const A = "player-a";
const B = "player-b";
const G = GROUND;

describe("mouldings", () => {
  it("go on walls (not fences or hedges), are kept with the lot, and come down with their walls", () => {
    const g = openLot(defaultLot("house"));
    const wall = hEdge(9, 5);
    expect(g.walls[G][wall]).toBeTruthy();
    const lawn = hEdge(2, 2);
    expect(g.walls[G][lawn]).toBe("");
    const code = trimCode("wainscot", 1);
    expect(validTrim(code)).toBe(true);
    expect(trimOf(code)).toEqual({ id: "wainscot", color: 1 });
    expect(validTrim("z1")).toBe(false);
    const put = setTrim(g, G, [wall, lawn], code);
    expect(put).toMatchObject({ added: 1, skipped: 1 });
    expect(put.grid.trim![G][wall]).toBe(code);
    // Stored and opened again; an untouched lot has no mouldings stored at all.
    const lot = closeLot(put.grid);
    expect(lot.levels[G].trim).toBeTruthy();
    expect(closeLot(g).levels.every((l) => l.trim === undefined)).toBe(true);
    expect(openLot(JSON.parse(JSON.stringify(lot))).trim![G][wall]).toBe(code);
    expect(normalizeLot(JSON.parse(JSON.stringify(lot)), "house")!.lot.levels[G].trim).toBe(lot.levels[G].trim);
    // Restyling isn't a new piece; a fence where the wall was loses it; taking the wall down takes it too.
    expect(setTrim(put.grid, G, [wall], trimCode("crown", 3)).added).toBe(0);
    expect(buildWalls(put.grid, G, [wall], wallCode("fence", 1)).grid.trim![G][wall]).toBe("");
    expect(eraseWalls(put.grid, G, [wall]).grid.trim![G][wall]).toBe("");
    // A stored moulding with no wall under it is dropped.
    const bad = { ...lot, levels: lot.levels.map((l, i) => (i === G ? { ...l, trim: `..${lawn}${code}..${wall - lawn - 1}${code}..${EDGES - wall - 1}` } : l)) };
    const fixed = normalizeLot(JSON.parse(JSON.stringify(bad)), "house")!;
    expect(openLot(fixed.lot).trim![G][lawn]).toBe("");
    expect(openLot(fixed.lot).trim![G][wall]).toBe(code);
    expect(Object.keys(TRIMS)).toHaveLength(7);
  });
});

describe("patterns of your own", () => {
  it("are 8 × 8 dots in three colours, with a name, and the starting patterns are all sound", () => {
    for (const st of STYLE_STARTS) expect(cleanStyle({ kind: "wall", name: st.name, colors: [0, 1, 2], cells: st.cells }), st.name).not.toBeNull();
    expect(cleanStyle({ kind: "floor", name: "  Mine  ", colors: [0, 1, 2], cells: "0".repeat(64) })?.name).toBe("Mine");
    expect(cleanStyle({ kind: "roof", name: "x", colors: [0, 1, 2], cells: "0".repeat(64) })).toBeNull();
    expect(cleanStyle({ kind: "wall", name: "", colors: [0, 1, 2], cells: "0".repeat(64) })).toBeNull();
    expect(cleanStyle({ kind: "wall", name: "x", colors: [0, 1, 99], cells: "0".repeat(64) })).toBeNull();
    expect(cleanStyle({ kind: "wall", name: "x", colors: [0, 1, 2], cells: "3".repeat(64) })).toBeNull();
    // Walls and floors name a pattern by its place in the village's list.
    expect(validWall(wallCode("custom", 5))).toBe(true);
    expect(validGround(groundCode("custom", MAX_STYLES - 1))).toBe(true);
  });

  const play = (state: AdventureState, who: string, action: Parameters<typeof applyAction>[3]) => applyAction(state, who, who === A ? B : A, action);
  const start = () => {
    let s = initialState([A, B]);
    s = play(s, A, { type: "choose-hero", hero: "mara-ranger" }).state;
    s = play(s, B, { type: "choose-hero", hero: "fox-tinkerer" }).state;
    s = { ...s, coins: 500, village: { ...s.village, resources: { timber: 900, wool: 900, honey: 900, crystal: 900 } } };
    return play(s, A, { type: "build", building: "house", plot: 5 }).state;
  };
  const mine: CustomStyle = { kind: "wall", name: "Diamonds", colors: [0, 12, 1], cells: STYLE_STARTS[3].cells };

  it("are made at a workbench, kept for the village, and used on walls and floors; mouldings cost timber", () => {
    let s = start();
    expect(() => play(s, A, { type: "style", style: mine })).toThrow(/workbench/);
    s = play(s, A, { type: "furnish", plot: 5, level: G, item: "workbench", x: 15, y: 6 }).state;
    const { timber, crystal } = s.village.resources;
    const made = play(s, A, { type: "style", style: mine });
    expect(made.summary).toMatch(/new wall pattern at the workbench: "Diamonds"/);
    s = made.state;
    expect(s.village.styles).toEqual([mine]);
    expect(s.village.resources).toMatchObject({ timber: timber - 3, crystal: crystal - 1 });
    // Changed in place (free); it stays a wall pattern.
    s = play(s, B, { type: "style", style: { ...mine, name: "Blue diamonds" }, slot: 0 }).state;
    expect(s.village.styles[0].name).toBe("Blue diamonds");
    expect(() => play(s, A, { type: "style", style: { ...mine, kind: "floor" }, slot: 0 })).toThrow(/stays a wall/);
    expect(() => play(s, A, { type: "style", style: { ...mine, cells: "x" } })).toThrow(/isn't finished/);
    // On a wall; but not as a floor (it's a wall pattern), and not one that doesn't exist.
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "wall", edges: [hEdge(9, 5)], style: wallCode("custom", 0) }).state;
    expect(openLot(s.village.lots["5"]).walls[G][hEdge(9, 5)]).toBe(wallCode("custom", 0));
    expect(() => play(s, A, { type: "paint", plot: 5, level: G, tool: "floor", tiles: [tileId(10, 10)], style: groundCode("custom", 0) })).toThrow(/No such floor pattern/);
    expect(() => play(s, A, { type: "paint", plot: 5, level: G, tool: "wall", edges: [hEdge(9, 5)], style: wallCode("custom", 3) })).toThrow(/No such wall pattern/);
    // Mouldings: a timber a new piece, nothing to restyle.
    const before = s.village.resources.timber;
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "trim", edges: [hEdge(9, 5), hEdge(10, 5), hEdge(2, 2)], style: trimCode("full", 1) }).state;
    expect(s.village.resources.timber).toBe(before - 2);
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "trim", edges: [hEdge(9, 5)], style: trimCode("crown", 4) }).state;
    expect(s.village.resources.timber).toBe(before - 2);
    expect(() => play(s, A, { type: "paint", plot: 5, level: G, tool: "trim", edges: [hEdge(2, 2)], style: trimCode("full", 1) })).toThrow(/Mouldings go on walls/);
    s = play(s, A, { type: "paint", plot: 5, level: G, tool: "untrim", edges: [hEdge(9, 5)] }).state;
    expect(openLot(s.village.lots["5"]).trim![G][hEdge(9, 5)]).toBe("");
    expect(openLot(s.village.lots["5"]).trim![G][hEdge(10, 5)]).toBe(trimCode("full", 1));
    // The patterns survive a save and load, in their places.
    const again = normalizeVillage(JSON.parse(JSON.stringify(s.village)), s.town);
    expect(again.styles[0].name).toBe("Blue diamonds");
    expect(normalizeVillage({ ...JSON.parse(JSON.stringify(s.village)), styles: [{ junk: 1 }, mine] }, s.town).styles.map((p) => p.name)).toEqual(["Pattern 1", "Diamonds"]);
  });
});

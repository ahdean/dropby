import { describe, expect, it } from "vitest";
import { GROUND, ITEM, LOT_H, LOT_W, defaultLot, openLot } from "@/lib/adventure/home";
import { BUILDINGS } from "@/lib/adventure/town";
import { FIELDS, type FieldKind } from "@/lib/adventure/village";
import { built, cellPicture, startingLot } from "@/components/adventure/village-scene";

describe("village map at true scale", () => {
  it("draws a plot from its own lot, so the map matches inside", () => {
    const lot = defaultLot("house");
    const pic = cellPicture({ kind: "lot", lot }, true);
    expect(pic.grid).toBe(openLot(lot));
    // The house stands in its yard; the label sits over it, above its walls.
    expect(built(pic.grid, 14, 10)).toBe(true);
    expect(built(pic.grid, 1, 1)).toBe(false);
    expect(pic.peak!.x).toBeGreaterThan(8);
    expect(pic.peak!.x).toBeLessThan(22);
    expect(pic.peak!.z).toBeGreaterThan(20);
  });

  it("keeps one starting lot per kind of building (so its picture is kept too)", () => {
    expect(startingLot("library")).toBe(startingLot("library"));
    for (const b of BUILDINGS) expect(startingLot(b.id).b).toBe(b.id);
  });

  it("makes every field, at every level, from lot-sized ground", () => {
    for (const kind of Object.keys(FIELDS) as FieldKind[])
      for (const level of [1, 2, 3]) {
        const pic = cellPicture({ kind: "field", field: kind, level, seed: 7 }, true);
        expect(pic.grid.floor[GROUND]).toHaveLength(LOT_W * LOT_H);
        expect(pic.grid.floor[GROUND].every(Boolean), `${kind} ${level}`).toBe(true);
        // Everything put down fits on the lot.
        for (const p of pic.grid.items) {
          const def = ITEM[p.item];
          if (def.layer === "wall") continue;
          expect(p.x + def.w, `${kind} ${p.item}`).toBeLessThanOrEqual(LOT_W);
          expect(p.y + def.h, `${kind} ${p.item}`).toBeLessThanOrEqual(LOT_H);
        }
      }
    const trees = (level: number) => cellPicture({ kind: "field", field: "grove", level, seed: 3 }, true).grid.items.filter((p) => ITEM[p.item].cat === "garden" && /ree/.test(p.item)).length;
    expect(trees(3)).toBeGreaterThan(trees(1));
    expect(trees(1)).toBeGreaterThan(20);
  });

  it("makes the same wild land from the same seed, and different land from another", () => {
    const a = cellPicture({ kind: "wild", seed: 41 }, true).grid.items.map((p) => `${p.item}${p.x},${p.y}`);
    const b = cellPicture({ kind: "wild", seed: 41 }, true).grid.items.map((p) => `${p.item}${p.x},${p.y}`);
    const c = cellPicture({ kind: "wild", seed: 42 }, true).grid.items.map((p) => `${p.item}${p.x},${p.y}`);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(cellPicture({ kind: "emptyPlot", seed: 1 }, true).grid.floor[GROUND].some((code) => code.startsWith("s"))).toBe(true);
  });
});

describe("San Francisco round the village", () => {
  it("draws every landmark, water with its beach or seawall, and the dunes, from lot-sized ground", () => {
    const kinds = ["ocean", "bay", "lake", "goldenGate", "bayBridge", "alcatraz", "treasureIsland", "yerbaBuena", "presidio", "landsEnd", "windmill", "parkLawn", "stowLake", "woods", "alamoSquare", "doloresPark", "twinPeaks", "mountSutro", "mountDavidson", "bernal", "potrero", "telegraph", "nobHill", "russianHill", "bayview", "dunes"] as const;
    for (const place of kinds) {
      const pic = cellPicture({ kind: "place", place, seed: 11, shore: 5 }, true);
      expect(pic.grid.floor[GROUND]).toHaveLength(LOT_W * LOT_H);
      expect(pic.grid.floor[GROUND].every(Boolean), place).toBe(true);
    }
    // A beach along the north side of the ocean beside the land, water in the middle.
    const sea = cellPicture({ kind: "place", place: "ocean", seed: 3, shore: 1 }, true).grid.floor[GROUND];
    expect(sea[0]).toBe("d0");
    expect(sea[LOT_W * 12 + 15]).toBe("w0");
  });
});

import { describe, expect, it } from "vitest";
import { LANDMARKS, MAP_H, MAP_W, VILLAGE, at, coverAt, describe as whatsHere, groundZ, heightAt, isLand } from "@/lib/adventure/sf";
import { BLOCKS_X, BLOCKS_Y, VILLAGE_HOLE, blockAt, cityCounts } from "@/components/adventure/city/gen";
import { MAX_LEVEL, MIN_LEVEL, detailFor, groundUnder, sx, sy } from "@/components/adventure/city/render";

const here = (lon: number, lat: number) => at(lon, lat);
const height = (lon: number, lat: number) => heightAt(...here(lon, lat));
const cover = (lon: number, lat: number) => coverAt(...here(lon, lat));
const blockHere = (lon: number, lat: number) => {
  const [x, y] = here(lon, lat);
  return blockAt(Math.floor(x / 120), Math.floor(y / 90));
};

describe("San Francisco's ground", () => {
  it("has its hills at their real heights, and the Bay shore and the Mission low", () => {
    expect(height(-122.4476, 37.754)).toBeGreaterThan(260); // Twin Peaks
    expect(height(-122.454, 37.7385)).toBeGreaterThan(260); // Mount Davidson
    expect(height(-122.4058, 37.8024)).toBeGreaterThan(60); // Telegraph Hill
    expect(height(-122.4194, 37.7599)).toBeLessThan(40); // the Mission
    expect(height(-122.3934, 37.7955)).toBeLessThan(15); // the Embarcadero
    expect(height(-122.37, 37.79)).toBe(0); // the Bay
  });

  it("knows the water, the parks and the islands", () => {
    expect(isLand(...here(-122.37, 37.79))).toBe(false);
    expect(isLand(...here(-122.55, 37.76))).toBe(false);
    expect(isLand(...here(-122.4229, 37.8268))).toBe(true); // Alcatraz
    expect(cover(-122.48, 37.769)).toBe("park"); // Golden Gate Park
    expect(cover(-122.465, 37.798)).toBe("forest"); // the Presidio
    expect(cover(-122.4935, 37.7265)).toBe("golf"); // round Lake Merced
    expect(cover(-122.5095, 37.76)).toBe("beach"); // Ocean Beach
    expect(cover(-122.4229, 37.8268)).toBe("grass"); // Alcatraz: no houses
    expect(cover(-122.49, 37.75)).toBe("city"); // the Outer Sunset
    expect(coverAt(VILLAGE.x + 10, VILLAGE.y + 10)).toBe("village");
  });

  it("says what's at a point", () => {
    expect(whatsHere(...here(-122.3934, 37.7955)).name).toBe("The Ferry Building");
    expect(whatsHere(...here(-122.48, 37.769)).name).toBe("Golden Gate Park");
    expect(whatsHere(...here(-122.55, 37.76)).name).toBe("The Pacific Ocean");
    expect(whatsHere(...here(-122.433, 37.751)).name).toBe("Noe Valley");
    for (const l of LANDMARKS) {
      expect(l.x > 0 && l.x < MAP_W && l.y > 0 && l.y < MAP_H, l.id).toBe(true);
      expect(whatsHere(l.x, l.y).name, l.id).toBe(l.name);
    }
  });

  it("stands the village on flat ground in the Mission", () => {
    const hs: number[] = [];
    for (let x = VILLAGE.x; x <= VILLAGE.x + VILLAGE.w; x += 20) for (let y = VILLAGE.y; y <= VILLAGE.y + VILLAGE.h; y += 20) hs.push(heightAt(x, y));
    expect(Math.max(...hs) - Math.min(...hs)).toBeLessThan(0.5);
    expect(whatsHere(VILLAGE.x + VILLAGE.w + 60, VILLAGE.y + 100).name).toBe("The Mission");
  });
});

describe("the city's buildings", () => {
  it("has as many buildings as San Francisco, and trees in its parks and gardens", () => {
    const n = cityCounts();
    expect(n.buildings).toBeGreaterThan(120_000);
    expect(n.trees).toBeGreaterThan(80_000);
    expect(n.blocks).toBeGreaterThan(6_000);
  });

  it("builds each neighbourhood its own way, the same every time", () => {
    const mission = blockHere(-122.415, 37.755)!;
    expect(mission.cover).toBe("city");
    expect(mission.buildings.length).toBeGreaterThan(14);
    expect(Math.max(...mission.buildings.map((b) => b.storeys))).toBeLessThanOrEqual(4);
    const sunset = blockHere(-122.49, 37.75)!;
    expect(sunset.buildings.length).toBeGreaterThan(18);
    expect(sunset.buildings.every((b) => b.storeys === 2)).toBe(true);
    const downtown = blockHere(-122.3995, 37.7918)!;
    expect(Math.max(...downtown.buildings.map((b) => b.storeys))).toBeGreaterThan(25);
    // A park's block is trees, no houses.
    const park = blockHere(-122.48, 37.769)!;
    expect(park.cover).toBe("park");
    expect(park.buildings).toHaveLength(0);
    expect(park.trees.length).toBeGreaterThan(5);
    // Made again from scratch, a block is the same.
    const again = JSON.stringify(blockHere(-122.415, 37.755));
    expect(again).toBe(JSON.stringify(mission));
  });

  it("leaves the village and a street round it clear", () => {
    const [hx0, hy0, hx1, hy1] = VILLAGE_HOLE;
    for (let i = Math.floor(hx0 / 120) - 1; i <= Math.ceil(hx1 / 120) + 1; i++)
      for (let j = Math.floor(hy0 / 90) - 1; j <= Math.ceil(hy1 / 90) + 1; j++) {
        const b = blockAt(i, j);
        if (!b) continue;
        for (const bd of b.buildings) expect(bd.x1 <= hx0 || bd.x0 >= hx1 || bd.y1 <= hy0 || bd.y0 >= hy1).toBe(true);
        for (const r of b.pave) expect(r[2] <= hx0 || r[0] >= hx1 || r[3] <= hy0 || r[1] >= hy1).toBe(true);
      }
    expect(BLOCKS_X * 120).toBeGreaterThanOrEqual(MAP_W);
    expect(BLOCKS_Y * 90).toBeGreaterThanOrEqual(MAP_H);
  });
});

describe("drawing the city", () => {
  it("finds the ground under a point on screen, hills and all", () => {
    for (const [lon, lat] of [
      [-122.49, 37.75],
      [-122.444, 37.7505],
      [-122.4194, 37.7599],
    ]) {
      const [x, y] = here(lon, lat);
      const g = groundUnder(sx(x, y), sy(x, y, groundZ(x, y)));
      expect(Math.hypot(g.x - x, g.y - y)).toBeLessThan(3);
    }
  });

  it("draws more the nearer it gets", () => {
    let last = -1;
    for (let lv = MIN_LEVEL; lv <= MAX_LEVEL; lv++) {
      expect(detailFor(lv)).toBeGreaterThanOrEqual(last);
      last = detailFor(lv);
    }
    expect(detailFor(MIN_LEVEL)).toBe(0);
    expect(detailFor(MAX_LEVEL)).toBe(5);
  });
});

/**
 * San Francisco round the village, as it really is: the measured ground
 * (lib/adventure/sf.ts), the lots, buildings and trees from the public
 * record (components/adventure/city/data.ts, made by scripts/sf-city.py into
 * public/sf-city/), the homes joined to their lots (public/sf-homes/), and
 * drawing them (city/render.ts).
 */
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import { LANDMARKS, MAP_H, MAP_W, VILLAGE, at, coverAt, describe as whatsHere, groundZ, heightAt, installGround, isLand } from "@/lib/adventure/sf";
import { DATA_TILE, VILLAGE_HOLE, inRing, parseGround, parseTile, ringArea, type CityTile, type TileJson } from "@/components/adventure/city/data";
import { MAX_LEVEL, MIN_LEVEL, cutStrip, detailFor, groundUnder, sx, sy } from "@/components/adventure/city/render";

const here = (lon: number, lat: number) => at(lon, lat);
const height = (lon: number, lat: number) => heightAt(...here(lon, lat));
const cover = (lon: number, lat: number) => coverAt(...here(lon, lat));
const dir = "public/sf-city";
const index = () => JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) as { tile: number; tiles: string[]; counts: { lots: number; buildings: number; trees: number; homes: number } };
const tileAt = (x: number, y: number): CityTile => {
  const tx = Math.floor(x / DATA_TILE);
  const ty = Math.floor(y / DATA_TILE);
  return parseTile(JSON.parse(readFileSync(`${dir}/t/${tx}_${ty}.json`, "utf8")) as TileJson, tx, ty);
};

beforeAll(() => {
  installGround(parseGround(new Uint8Array(gunzipSync(readFileSync(`${dir}/base.bin.gz`)))));
});

describe("San Francisco's ground, as measured", () => {
  it("has its hills at their real heights, and the Bay shore and the Mission low", () => {
    expect(height(-122.4476, 37.7544)).toBeGreaterThan(240); // Twin Peaks
    expect(height(-122.454, 37.7383)).toBeGreaterThan(260); // Mount Davidson
    expect(height(-122.40585, 37.80243)).toBeGreaterThan(80); // Telegraph Hill
    expect(height(-122.4194, 37.7599)).toBeLessThan(25); // the Mission
    expect(height(-122.3934, 37.7955)).toBeLessThan(8); // the Embarcadero
    expect(height(-122.37, 37.79)).toBe(0); // the Bay
  });

  it("knows the water, the lakes, the parks and the islands", () => {
    expect(isLand(...here(-122.37, 37.79))).toBe(false);
    expect(isLand(...here(-122.55, 37.76))).toBe(false);
    expect(isLand(...here(-122.4229, 37.8268))).toBe(true); // Alcatraz
    expect(cover(-122.4752, 37.7688)).toBe("water"); // Stow Lake
    expect(cover(-122.487, 37.7105)).toBe("water"); // Lake Merced
    expect(cover(-122.48, 37.769)).toBe("park"); // Golden Gate Park
    expect(cover(-122.5105, 37.76)).toBe("beach"); // Ocean Beach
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

  it("stands the village on flat ground in the Mission, at the height the Mission has there", () => {
    const hs: number[] = [];
    for (let x = VILLAGE.x; x <= VILLAGE.x + VILLAGE.w; x += 20) for (let y = VILLAGE.y; y <= VILLAGE.y + VILLAGE.h; y += 20) hs.push(heightAt(x, y));
    expect(Math.max(...hs) - Math.min(...hs)).toBeLessThan(0.5);
    expect(hs[0]).toBeGreaterThan(8);
    expect(hs[0]).toBeLessThan(20);
    expect(whatsHere(VILLAGE.x + VILLAGE.w + 60, VILLAGE.y + 100).name).toBe("The Mission");
  });
});

describe("the city's lots, buildings and trees", () => {
  it("has every lot, building and street tree on the public record", () => {
    const i = index();
    expect(i.tile).toBe(DATA_TILE);
    expect(i.counts.lots).toBeGreaterThan(150_000);
    expect(i.counts.buildings).toBeGreaterThan(165_000);
    expect(i.counts.trees).toBeGreaterThan(130_000);
    expect(i.counts.homes).toBeGreaterThan(185_000);
    expect(readdirSync(`${dir}/t`)).toHaveLength(i.tiles.length);
  });

  it("stands each building on its lot, at its measured height, with its homes", () => {
    // 652 Guerrero St: flats of 1923 on block 3587, lot 009.
    const [x, y] = here(-122.42391, 37.76051);
    const t = tileAt(x, y);
    const lot = t.lots.find((l) => l.id === "3587009")!;
    expect(lot).toBeDefined();
    expect(lot.address).toMatch(/Guerrero St/);
    expect(lot.kind).toBe("r");
    expect(lot.homes).toBeGreaterThan(0);
    expect(Math.abs(ringArea(lot.parts[0]))).toBeGreaterThan(150);
    const house = t.buildings.find((b) => b.lot === lot)!;
    expect(house).toBeDefined();
    expect(house.h).toBeGreaterThan(6);
    expect(house.h).toBeLessThan(16);
    // The building stands on its lot.
    const [cx, cy] = [(house.x0 + house.x1) / 2, (house.y0 + house.y1) / 2];
    expect(inRing(lot.parts[0], cx, cy)).toBe(true);
    // Its homes are in the homes square of the same name, by its lot.
    const homes = (JSON.parse(readFileSync(`public/sf-homes/${lot.tile}.json`, "utf8")) as unknown[][]).filter((r) => r[15] === "3587009");
    expect(homes.some((r) => String(r[3]).includes("Guerrero St"))).toBe(true);
    // Its land's worth: the land under its homes, together.
    expect(lot.land).toBe(homes.reduce((n, r) => n + Number(r[18]), 0));
    expect(lot.land).toBeGreaterThan(500_000);
    // Every building's outline goes the same way round (so the renderer knows which walls face us).
    for (const b of t.buildings) expect(ringArea(b.pts)).toBeGreaterThan(0);
  });

  it("puts downtown's towers at their real heights, and lets the landmarks stand in for theirs", () => {
    const [x, y] = here(-122.3995, 37.7918);
    const t = tileAt(x, y);
    expect(Math.max(...t.buildings.map((b) => b.h))).toBeGreaterThan(150);
    // City Hall's outline is there but hidden: the landmark (dome and all) is drawn in its place.
    const hall = LANDMARKS.find((l) => l.id === "cityHall")!;
    const th = tileAt(hall.x, hall.y);
    const under = th.buildings.filter((b) => inRing(b.pts, hall.x, hall.y));
    expect(under.length).toBeGreaterThan(0);
    expect(under.every((b) => b.hidden)).toBe(true);
  });

  it("leaves the village and a street round it clear: no real building or lot under it", () => {
    const [hx0, hy0, hx1, hy1] = VILLAGE_HOLE;
    for (let tx = Math.floor(hx0 / DATA_TILE) - 1; tx <= Math.floor(hx1 / DATA_TILE) + 1; tx++)
      for (let ty = Math.floor(hy0 / DATA_TILE) - 1; ty <= Math.floor(hy1 / DATA_TILE) + 1; ty++) {
        const t = tileAt(tx * DATA_TILE + 1, ty * DATA_TILE + 1);
        for (const b of t.buildings) if (!b.hidden) expect(b.x1 <= VILLAGE.x || b.x0 >= VILLAGE.x + VILLAGE.w || b.y1 <= VILLAGE.y || b.y0 >= VILLAGE.y + VILLAGE.h).toBe(true);
        for (const l of t.lots) if (!l.hidden) expect(l.x1 <= VILLAGE.x || l.x0 >= VILLAGE.x + VILLAGE.w || l.y1 <= VILLAGE.y || l.y0 >= VILLAGE.y + VILLAGE.h).toBe(true);
        // The village's edges run down streets: barely any real building is cut off at them.
        const cut = t.buildings.filter((b) => b.hidden && !b.lot?.hidden && b.x1 > hx0 && b.x0 < hx1 && b.y1 > hy0 && b.y0 < hy1);
        expect(cut.length).toBeLessThan(12);
      }
  });

  it("joins every home on the Assessor's roll to a real lot", () => {
    const lots = new Set<string>();
    for (const f of readdirSync(`${dir}/t`)) for (const l of (JSON.parse(readFileSync(`${dir}/t/${f}`, "utf8")) as TileJson).lots) lots.add(l[0]);
    let homes = 0;
    let missing = 0;
    for (const f of readdirSync("public/sf-homes")) {
      if (f === "index.json") continue;
      for (const r of JSON.parse(readFileSync(`public/sf-homes/${f}`, "utf8")) as unknown[][]) {
        homes++;
        if (!lots.has(String(r[15]))) missing++;
      }
    }
    expect(homes).toBeGreaterThan(185_000);
    expect(missing / homes).toBeLessThan(0.001);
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

  it("cuts a lot or a building into strips across the view that cover it exactly", () => {
    // An L-shaped building: 20 × 20 with a 10 × 10 corner gone.
    const L = new Float64Array([0, 0, 20, 0, 20, 10, 10, 10, 10, 20, 0, 20]);
    expect(ringArea(L)).toBe(300);
    let total = 0;
    for (let k = 0; k * 8 < 40; k++) {
      const s = cutStrip(L, k * 8, (k + 1) * 8);
      if (!s) continue;
      const pts = new Float64Array(s.xs.flatMap((x, i) => [x, s.ys[i]]));
      total += ringArea(pts);
      // No seam is drawn across the gap the L leaves.
      s.seam.forEach((seam, i) => {
        if (!seam) return;
        const j = (i + 1) % s.xs.length;
        expect(inRing(L, (s.xs[i] + s.xs[j]) / 2, (s.ys[i] + s.ys[j]) / 2)).toBe(true);
      });
    }
    expect(total).toBeCloseTo(300, 6);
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

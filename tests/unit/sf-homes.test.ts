/**
 * San Francisco homes to buy (sf-homes.ts, the public-record tiles in
 * public/sf-homes/), and the adventure's money in dollars (money.ts).
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOLLARS_PER_COIN, dollarText, dollars, unitsFor } from "@/lib/adventure/money";
import { homeOf, monthText, sameSpot } from "@/lib/adventure/sf-homes";
import { applyAction, initialState, normalizeState, RuleError } from "@/lib/adventure/state";
import { describeCost } from "@/lib/adventure/village";

const A = "a";
const B = "b";
const dir = "public/sf-homes";

describe("San Francisco homes", () => {
  it("shows the village's money in dollars", () => {
    expect(DOLLARS_PER_COIN).toBe(10_000);
    expect(dollars(25)).toBe("$250k");
    expect(dollarText(1_535_000)).toBe("$1.53M");
    expect(dollarText(12_345_678)).toBe("$12.3M");
    expect(unitsFor(1_500_001)).toBe(151);
    expect(describeCost({ coins: 20, timber: 60 })).toContain("💵 $200k");
  });

  it("has every home on the public record in tiles: an address, its numbers and a price", () => {
    const index = JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) as { neighbourhoods: string[]; tiles: string[]; count: number; roll: number; zillowMonth: string; redfinMonth: string; landYear: number };
    expect(index.roll).toBe(2025);
    expect(index.zillowMonth).toMatch(/^20\d\d-\d\d$/);
    expect(index.zillowMonth >= "2025-01").toBe(true);
    expect(index.redfinMonth).toMatch(/^20\d\d-\d\d$/);
    expect(index.redfinMonth >= "2025-01").toBe(true);
    expect(index.landYear).toBeGreaterThanOrEqual(2022);
    expect(index.count).toBeGreaterThan(180_000);
    expect(readdirSync(dir).filter((f) => f !== "index.json")).toHaveLength(index.tiles.length);
    const rows = JSON.parse(readFileSync(`${dir}/${index.tiles[Math.floor(index.tiles.length / 2)]}.json`, "utf8"));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows.slice(0, 50)) {
      const h = homeOf(row, index.neighbourhoods);
      expect(h.address).toMatch(/[A-Za-z]/);
      expect(h.estimate).toBeGreaterThanOrEqual(h.assessed);
      expect(h.estimate).toBeGreaterThan(0);
      expect(["house", "condo", "flats", "apartments"]).toContain(h.kind);
      expect(h.neighbourhood).not.toBe("");
      // Each on its lot of the parcel map (a block and lot number).
      expect(h.lot).toMatch(/^\d{4}[A-Z]?\d{3}[A-Z]?$/);
      // Its ZIP code, a second price from Zillow's index (only if it sold since 2000, when the index starts), and the land under it.
      expect(h.zip).toMatch(/^941\d\d$/);
      if (h.zillow) expect(h.lastSale >= "2000-01").toBe(true);
      expect(h.land).toBeGreaterThanOrEqual(0);
      expect(h.land).toBeLessThanOrEqual(h.estimate);
      // Owners' names aren't on the public roll, and aren't here.
      expect(Object.keys(h)).not.toContain("owner");
    }
    expect(monthText("2019-03")).toBe("March 2019");
    expect(sameSpot([homeOf(rows[0], index.neighbourhoods)])).toHaveLength(1);
  });

  it("prices a home four ways: the estimate, Zillow's index, Redfin's prices, and the land under it", () => {
    const index = JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) as { neighbourhoods: string[]; tiles: string[] };
    const all = index.tiles.flatMap((t) => (JSON.parse(readFileSync(`${dir}/${t}.json`, "utf8")) as Parameters<typeof homeOf>[0][]).map((r) => homeOf(r, index.neighbourhoods)));
    const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    // Zillow's index lands near the estimate, home for home (sold since 2000).
    const withIndex = all.filter((h) => h.zillow);
    expect(withIndex.length).toBeGreaterThan(90_000);
    expect(median(withIndex.map((h) => h.zillow / h.estimate))).toBeGreaterThan(0.85);
    expect(median(withIndex.map((h) => h.zillow / h.estimate))).toBeLessThan(1.2);
    // Redfin's price a square foot by ZIP code lands near the estimate too (none for buildings of five homes or more).
    const withRedfin = all.filter((h) => h.redfin);
    expect(withRedfin.length).toBeGreaterThan(120_000);
    expect(withRedfin.every((h) => h.sqft >= 200 && !(h.kind === "apartments" && h.units > 4))).toBe(true);
    expect(median(withRedfin.map((h) => h.redfin / h.estimate))).toBeGreaterThan(0.8);
    expect(median(withRedfin.map((h) => h.redfin / h.estimate))).toBeLessThan(1.25);
    // A house's land is most of its price in San Francisco (FHFA: about 70%); a condo's share of its building's lot is less.
    const share = (kind: string) => median(all.filter((h) => h.kind === kind && h.land).map((h) => h.land / h.estimate));
    expect(share("house")).toBeGreaterThan(0.6);
    expect(share("house")).toBeLessThan(0.8);
    expect(share("condo")).toBeLessThan(share("house"));
    // 652 Guerrero St (flats, 1923): all three.
    const g = all.find((h) => h.address === "652 Guerrero St")!;
    expect(g.zip).toBe("94110");
    expect(g.zillow).toBeGreaterThan(1_000_000);
    expect(g.redfin).toBeGreaterThan(1_000_000);
    expect(g.land / g.estimate).toBeGreaterThan(0.5);
    expect(g.land / g.estimate).toBeLessThan(0.8);
  });

  it("buys a home for its price in dollars from the village's money, and sells it back", () => {
    let s = initialState([A, B]);
    s.coins = 200;
    const home = { type: "buy-home" as const, parcel: "0501052", address: "1380 Greenwich St #207", x: 8460, y: 3780, price: 1_235_000 };
    const r = applyAction(s, A, B, home);
    expect(r.state.coins).toBe(200 - 124);
    expect(r.state.homes).toHaveLength(1);
    expect(r.state.homes[0]).toMatchObject({ parcel: "0501052", price: 1_235_000, by: A });
    expect(r.summary).toMatch(/bought 1380 Greenwich St #207, San Francisco, for \$1.24M/);
    expect(() => applyAction(r.state, B, A, home)).toThrow(/own it already/);
    // Too dear.
    s = initialState([A, B]);
    expect(() => applyAction(s, A, B, home)).toThrow(RuleError);
    expect(() => applyAction(s, A, B, { ...home, price: -5 })).toThrow(/price/);
    // Sold back: the money comes back.
    const sold = applyAction(r.state, B, A, { type: "sell-home", parcel: "0501052" });
    expect(sold.state.coins).toBe(200);
    expect(sold.state.homes).toHaveLength(0);
    // Kept through saving and loading (and junk dropped).
    const back = normalizeState(JSON.parse(JSON.stringify({ ...r.state, homes: [...r.state.homes, { parcel: 5 }, r.state.homes[0]] })), [A, B]);
    expect(back.homes).toEqual(r.state.homes);
    expect(normalizeState({}, [A, B]).homes).toEqual([]);
  });
});

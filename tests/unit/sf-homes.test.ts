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
    const index = JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) as { neighbourhoods: string[]; tiles: string[]; count: number; roll: number };
    expect(index.roll).toBe(2025);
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
      // Owners' names aren't on the public roll, and aren't here.
      expect(Object.keys(h)).not.toContain("owner");
    }
    expect(monthText("2019-03")).toBe("March 2019");
    expect(sameSpot([homeOf(rows[0], index.neighbourhoods)])).toHaveLength(1);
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

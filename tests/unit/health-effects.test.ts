import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { effects, riskWords, rrFromOr } from "@/lib/health/effects";
import { HEALTH_SHEETS, healthSheet } from "@/lib/health/study-sheets";

describe("the effect measures' demo", () => {
  it("works out RR, OR, HR and the risk difference for two groups", () => {
    const e = effects(0.6, 0.3);
    expect(e.rr).toBeCloseTo(2, 10);
    expect(e.or).toBeCloseTo(3.5, 10);
    expect(e.hr).toBeCloseTo(2.569, 3);
    expect(e.rd).toBeCloseTo(0.3, 10);
    // when it's rare they all but agree
    const rare = effects(0.002, 0.001);
    expect(rare.or).toBeCloseTo(rare.rr, 2);
    expect(rare.hr).toBeCloseTo(rare.rr, 2);
    // no difference: 1 for the ratios, 0 for the difference
    expect(effects(0.2, 0.2)).toEqual({ rr: 1, or: 1, hr: 1, rd: 0 });
    // always RR, then HR, then OR away from 1, on either side of it
    for (const [a, b] of [[0.6, 0.3], [0.9, 0.5], [0.05, 0.1], [0.3, 0.7]]) {
      const x = effects(a, b);
      const far = [x.rr, x.hr, x.or].map((r) => Math.abs(Math.log(r)));
      expect(far[0]).toBeLessThan(far[1]);
      expect(far[1]).toBeLessThan(far[2]);
      expect(rrFromOr(x.or, b)).toBeCloseTo(x.rr, 10);
    }
  });

  it("says a ratio in words", () => {
    expect(riskWords(2)).toBe("2 times as likely (100% higher)");
    expect(riskWords(1.17)).toBe("17% more likely");
    expect(riskWords(0.5)).toBe("50% less likely");
    expect(riskWords(1)).toBe("Equally likely");
  });
});

describe("the introductory sheets", () => {
  it("come first, and their own sums are right", () => {
    expect(HEALTH_SHEETS.slice(0, 2).map((h) => h.id)).toEqual(["healthbasics", "healthratios"]);
    const basics = healthSheet("healthbasics")!.source;
    const ratios = healthSheet("healthratios")!.source;
    // Snow's cholera counts, as CDC prints them
    expect((1000 * 419) / 98862).toBeCloseTo(4.2, 1);
    expect((1000 * 80) / 154615).toBeCloseTo(0.5, 1);
    expect(419 / 98862 / (80 / 154615)).toBeCloseTo(8.2, 1);
    for (const n of ["98,862", "154,615", "419", "≈ 8"]) expect(basics).toContain(n);
    // the prison outbreak
    expect(28 / 157 / (4 / 137)).toBeCloseTo(6.1, 1);
    expect((28 * 133) / (129 * 4)).toBeCloseTo(7.2, 1);
    for (const n of ["= 6.1", "= 7.2 (worked out here)"]) expect(ratios).toContain(n);
    // the table of what an OR of 2 means
    for (const [p, rr] of [[0.01, 1.98], [0.1, 1.82], [0.2, 1.67], [0.5, 1.33]]) {
      expect(rrFromOr(2, p)).toBeCloseTo(rr, 2);
      expect(ratios).toContain(`| ${p * 100}% | ${rr}`);
    }
  });

  it("quote papers' results just as the checked evidence has them", () => {
    const { rows } = JSON.parse(readFileSync("public/health/nutrition/evidence.json", "utf8")) as { rows: { pmid: string; out: string; m: string; v: string; lo: string; hi: string }[] };
    const ratios = healthSheet("healthratios")!.source.replace(/−/g, "-");
    for (const [pmid, out, words] of [
      ["29210053", "crc", "RR 1.17, 95% CI 1.10, 1.23"],
      ["34670754", "fracture", "hazard ratio 0.67, 95% confidence interval 0.48 to 0.93"],
      ["38418082", "t2d", "odds ratio 1.40, 1.23 to 1.59"],
      ["30764511", "sbp", "MD -5.2 mmHg (95% CI -7.0 to -3.4)"],
      ["18997197", "chd", "HR 1.04 [95% CI 0.87–1.24]"],
    ]) {
      expect(ratios).toContain(words);
      const row = rows.find((r) => r.pmid === pmid && r.out === out && words.includes(r.v));
      expect(row, pmid).toBeTruthy();
      for (const n of [row!.v, row!.lo, row!.hi]) expect(words).toContain(n);
    }
  });
});

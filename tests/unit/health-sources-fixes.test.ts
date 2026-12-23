/**
 * The fixes to made-up numbers and large assumptions (docs/health-methods-log.md, H1–H7): centring on survey data, Lu 2014
 * for weight, Zhao 2023 for alcohol, family history against none, diabetes deaths only in people with diabetes, no floor,
 * and years lived with illness only from relative risks for getting a disease.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { burdenByFactor, healthyLife, type Burden } from "@/lib/health/burden";
import { BMI_BANDS_US, DIET_US, DRINKS_US, EXERCISE_US, SMOKING, SYSTOLIC_US } from "@/lib/health/survey-data";
import { OUTCOMES, allCause, effects, heroRate, typicalHero, type Baseline, type HeroHealth } from "@/lib/health/risk";

const base = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const b = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const outcome = (id: string) => OUTCOMES.find((o) => o.id === id)!;
const fx = (id: string, h: HeroHealth, factor: string, age = h.age + 0.5) => effects(outcome(id), h, age).find((e) => e.factor === factor);
const sum = (xs: number[]) => xs.reduce((a, c) => a + c, 0);

describe("the survey data behind the centring", () => {
  it("has shares that add up, and figures like the published ones", () => {
    for (const s of ["F", "M"] as const) {
      for (const bands of BMI_BANDS_US[s]) expect(sum(bands.map(([, p]) => p))).toBeCloseTo(1, 2);
      for (const bands of EXERCISE_US[s]) expect(sum(bands.map(([, p]) => p))).toBeCloseTo(1, 2);
      expect(sum(Object.values(DRINKS_US[s].zhao))).toBeCloseTo(1, 2);
      for (const slices of SYSTOLIC_US[s]) expect(slices).toHaveLength(9);
      // NCI tables: mean then seven percentiles, rising.
      for (const row of DIET_US.wholeGrains[s]) for (let i = 2; i < 8; i++) expect(row[i]).toBeGreaterThanOrEqual(row[i - 1]);
    }
    // NHIS 2019: about 14% of adults smoked (men more than women).
    expect(SMOKING.M[1][0]).toBeGreaterThan(SMOKING.F[1][0]);
    expect(SMOKING.M[1][0]).toBeGreaterThan(0.12);
    expect(SMOKING.M[1][0]).toBeLessThan(0.25);
    // NHANES 2017–2020: obesity (BMI 30+) in about 4 of 10 adults aged 40–59.
    const obese = sum(BMI_BANDS_US.M[1].slice(6).map(([, p]) => p));
    expect(obese).toBeGreaterThan(0.35);
    expect(obese).toBeLessThan(0.55);
  });
});

describe("the fixes", () => {
  const man = (over: Partial<HeroHealth> = {}): HeroHealth => ({ ...typicalHero("M", 55), ...over });

  it("H1: weight's heart disease risk leaves out its part through blood pressure, and dying of any cause takes it off", () => {
    const heavy = man({ weightKg: 115 }); // BMI ~37
    const w = fx("ihd", heavy, "Weight")!;
    expect(w.source.label).toMatch(/Lu et al., Lancet 2014/);
    expect(w.value).toMatch(/apart from its effect through blood pressure/);
    const all = allCause(base, heavy, 55.5);
    expect(all.through.find((e) => e.factor === "Weight, through blood pressure")!.rr).toBeLessThan(1);
    // The burden weight causes still counts all of it (total hazard ratios), as GBD counts each factor's.
    const weight = burdenByFactor(b, "all", undefined, "Weight")[0];
    const ihd = weight.byCause.find((c) => c.id === "ihd")!;
    expect(ihd.daly).toBeGreaterThan(0);
  });

  it("H2: alcohol and dying of any cause is Zhao 2023's relative risk for the hero's group, as reported", () => {
    const none = fx("all", man({ drinks: 0 }), "Alcohol");
    const heavy = fx("all", man({ drinks: 30 }), "Alcohol")!; // 60 g a day: 45–65 g, 1.15 for men
    const avgMen = sum(Object.entries(DRINKS_US.M.zhao).map(([g, p]) => p * { never: 1, former: 1.26, occasional: 0.96, low: 0.94, medium: 1.01, high: 1.15, higher: 1.34 }[g]!));
    expect(heavy.rr).toBeCloseTo(1.15 / avgMen, 9);
    expect(heavy.source.label).toMatch(/Zhao/);
    expect(none?.rr ?? 1).toBeCloseTo(1 / avgMen, 9);
  });

  it("H4: family history is its study's relative risk against none, not centred on a made-up prevalence", () => {
    expect(fx("colorectal", man({ family: { heart: false, breast: 0, colorectal: true, prostate: 0 } }), "Family")!.rr).toBe(2.24);
    expect(fx("colorectal", man(), "Family")).toBeUndefined();
  });

  it("H5: deaths from diabetes happen only in people with it", () => {
    const young = { ...typicalHero("F", 30), weightKg: 55, diabetes: false };
    expect(heroRate(base, outcome("diabetes"), young, 30.5).rate).toBeLessThan(heroRate(base, outcome("diabetes"), { ...young, diabetes: true }, 30.5).rate / 20);
    const withIt = fx("diabetes", { ...young, diabetes: true }, "Diabetes")!;
    expect(withIt.value).toMatch(/only in people who have it/);
  });

  it("H7: years lived with heart disease don't follow a relative risk for dying of it", () => {
    const smoker = man({ smoking: "current" });
    const never = man({ smoking: "never" });
    // Healthy life differs (deaths), but less than life does: illness years only move with cancer and diabetes risks.
    const a = healthyLife(base, b, smoker);
    const c = healthyLife(base, b, never);
    expect(c.life - a.life).toBeGreaterThan(c.healthy - a.healthy - 0.5);
  });
});

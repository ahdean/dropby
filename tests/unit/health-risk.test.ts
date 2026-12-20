/**
 * The hero's risks (src/lib/health/risk.ts, with the average person's rates in public/health/baseline.json made by
 * scripts/health-baselines.py): checked against what's known about the United States, and each factor's effect.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVERAGE_HERO, OUTCOMES, cleanHero, effects, heroRate, lifeExpectancy, randomHero, rateAt, risks, type Baseline, type HeroHealth } from "@/lib/health/risk";

const b = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const woman = (over: Partial<HeroHealth> = {}): HeroHealth => ({ ...AVERAGE_HERO, ...over });
const man = (over: Partial<HeroHealth> = {}): HeroHealth => ({ ...AVERAGE_HERO, sex: "M", heightCm: 176, weightKg: 90, ...over });
const outcome = (id: string) => OUTCOMES.find((o) => o.id === id)!;
const risk = (h: HeroHealth, id: string) => risks(b, h).find((r) => r.outcome.id === id)!;

describe("the average person's rates", () => {
  it("has deaths by cause and new cancers, by age group and sex", () => {
    expect(b.deaths.source).toMatch(/CDC WONDER.*2019/);
    expect(b.cancers.source).toMatch(/U\.S\. Cancer Statistics/);
    for (const id of ["all", "ihd", "stroke", "copd", "diabetes", "alzheimer", "kidney", "liver", "accidents", "suicide"]) {
      expect(b.deaths.rates[id].F).toHaveLength(b.deaths.ages.length);
      expect(b.deaths.rates[id].M).toHaveLength(b.deaths.ages.length);
    }
    expect(b.cancers.rates.breast.F).toHaveLength(b.cancers.ages.length);
    expect(b.cancers.rates.breast.M).toBeUndefined();
    expect(b.cancers.rates.prostate.M).toBeDefined();
    // Men die younger than women at every adult age.
    for (let i = 3; i < b.deaths.ages.length; i++) expect(b.deaths.rates.all.M![i]).toBeGreaterThan(b.deaths.rates.all.F![i]);
    // Rates in between age groups are in between theirs.
    const r = rateAt(b.deaths.ages, b.deaths.rates.all.F!, b.per, 55);
    expect(r).toBeGreaterThan(b.deaths.rates.all.F![6] / b.per);
    expect(r).toBeLessThan(b.deaths.rates.all.F![7] / b.per);
  });

  it("gives the average person the US's known lifetime risks and life expectancy", () => {
    const w = risks(b, woman({ age: 20 }));
    const m = risks(b, man({ age: 20 }));
    const life = (rs: typeof w, id: string) => rs.find((r) => r.outcome.id === id)!.avgLifetime;
    // About one woman in eight gets breast cancer (NCI: 12.9%); one man in eight prostate cancer; about 4% bowel cancer; about 6% lung cancer.
    expect(life(w, "breast")).toBeGreaterThan(0.11);
    expect(life(w, "breast")).toBeLessThan(0.15);
    expect(life(m, "prostate")).toBeGreaterThan(0.1);
    expect(life(m, "prostate")).toBeLessThan(0.14);
    expect(life(w, "colorectal")).toBeGreaterThan(0.03);
    expect(life(w, "colorectal")).toBeLessThan(0.05);
    expect(life(m, "lung")).toBeGreaterThan(0.05);
    expect(life(m, "lung")).toBeLessThan(0.08);
    // Life expectancy at 20 in 2019: about 62 more years for women, 57 for men.
    expect(lifeExpectancy(b, woman({ age: 20 })).average).toBeGreaterThan(61);
    expect(lifeExpectancy(b, woman({ age: 20 })).average).toBeLessThan(64);
    expect(lifeExpectancy(b, man({ age: 20 })).average).toBeGreaterThan(56);
    expect(lifeExpectancy(b, man({ age: 20 })).average).toBeLessThan(59);
  });
});

describe("the hero's risk factors", () => {
  it("takes each factor's relative risk from its study, set against the average person", () => {
    const rr = (h: HeroHealth, id: string, factor: string) => effects(outcome(id), h).find((e) => e.factor === factor)?.rr ?? 1;
    // Smoking: lung cancer about 25 times a never smoker's (Thun 2013), heart disease 2.5 for men.
    expect(rr(man({ age: 60, smoking: "current" }), "lung", "Smoking") / rr(man({ age: 60 }), "lung", "Smoking")).toBeCloseTo(24.97, 2);
    expect(rr(man({ age: 60, smoking: "current" }), "ihd", "Smoking") / rr(man({ age: 60 }), "ihd", "Smoking")).toBeCloseTo(2.5, 2);
    // Diabetes doubles heart disease (ERFC 2010); a first-degree relative with breast cancer, ×1.80 (CGHFBC 2001); prostate, ×2.48.
    expect(rr(woman({ diabetes: true }), "ihd", "Diabetes") / rr(woman(), "ihd", "Diabetes")).toBeCloseTo(2.0, 5);
    expect(rr(woman({ family: { ...AVERAGE_HERO.family, breast: 1 } }), "breast", "Family") / rr(woman(), "breast", "Family")).toBeCloseTo(1.8, 5);
    expect(rr(man({ family: { ...AVERAGE_HERO.family, prostate: 1 } }), "prostate", "Family") / rr(man(), "prostate", "Family")).toBeCloseTo(2.48, 5);
    // Blood pressure: 20 mmHg higher doubles heart disease at 40–49 (Lewington 2002: HR 0.49 for 20 lower).
    expect(rr(woman({ age: 45, systolic: 140 }), "ihd", "Blood pressure") / rr(woman({ age: 45, systolic: 120 }), "ihd", "Blood pressure")).toBeCloseTo(1 / 0.49, 3);
    // Alcohol and breast cancer: 7.1% per 10 g a day (Hamajima 2002): 5 drinks a week is 10 g a day.
    expect(rr(woman({ drinks: 5 }), "breast", "Alcohol") / rr(woman({ drinks: 0 }), "breast", "Alcohol")).toBeCloseTo(1.071, 3);
    // Every effect says where it came from.
    for (const r of risks(b, man({ age: 55, smoking: "current", diabetes: true }))) for (const e of r.effects) expect(e.source.url).toMatch(/^https:\/\//);
  });

  it("makes a smoker's and a BRCA1 carrier's risks what the studies say", () => {
    const smoker = man({ age: 60, smoking: "current", systolic: 150, exercise: 0 });
    expect(risk(smoker, "lung").rr).toBeGreaterThan(2);
    expect(risk(smoker, "all").rr).toBeGreaterThan(1.5);
    expect(lifeExpectancy(b, smoker).hero).toBeLessThan(lifeExpectancy(b, smoker).average);
    // A BRCA1 carrier at 35: about 2–3% a year (24–28 per 1,000), around 70% over her life (Kuchenbaecker 2017: 72% by 80).
    const carrier = woman({ age: 35, drinks: 0, genes: { brca1: true, brca2: false } });
    const breast = risk(carrier, "breast");
    expect(breast.year).toBeGreaterThan(0.02);
    expect(breast.year).toBeLessThan(0.03);
    expect(breast.lifetime).toBeGreaterThan(0.6);
    expect(breast.lifetime).toBeLessThan(0.8);
    expect(breast.rr).toBeGreaterThan(20);
    expect(risk(carrier, "ovary").lifetime).toBeGreaterThan(0.3);
    // The odds ratio is near the relative risk for rare things.
    const heart = risk(woman({ age: 50, systolic: 160 }), "ihd");
    expect(heart.oddsRatio / heart.rr).toBeCloseTo(1, 2);
  });

  it("keeps every chance between 0 and 1, ten years within a lifetime, and allows for dying of something else", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) {
      const h = randomHero(rand);
      expect(cleanHero(h)).toEqual(h);
      for (const r of risks(b, h)) {
        for (const p of [r.year, r.tenYears, r.lifetime, r.avgYear, r.avgTenYears, r.avgLifetime]) {
          expect(p).toBeGreaterThanOrEqual(0);
          expect(p).toBeLessThanOrEqual(1);
        }
        expect(r.tenYears).toBeLessThanOrEqual(r.lifetime + 1e-12);
        if (r.outcome.sex) expect(r.outcome.sex).toBe(h.sex);
      }
    }
    // A healthier hero lives longer, so more of them live to get diseases of old age.
    const healthy = woman({ age: 40, weightKg: 60, exercise: 300, systolic: 110 });
    expect(risk(healthy, "alzheimer").lifetime).toBeGreaterThan(risk(healthy, "alzheimer").avgLifetime);
    expect(heroRate(b, outcome("all"), healthy, 50).rr).toBeLessThan(1);
  });

  it("cleans up a saved profile", () => {
    expect(cleanHero(null)).toEqual(AVERAGE_HERO);
    const c = cleanHero({ age: 300, sex: "M", smoking: "lots", drinks: -4, genes: { brca1: true, brca2: true }, family: { breast: 9 } });
    expect(c.age).toBe(99);
    expect(c.sex).toBe("M");
    expect(c.smoking).toBe("never");
    expect(c.drinks).toBe(0);
    expect(c.genes).toEqual({ brca1: true, brca2: false });
    expect(c.family.breast).toBe(3);
  });
});

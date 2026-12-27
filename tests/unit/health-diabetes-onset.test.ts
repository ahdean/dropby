/**
 * Getting diabetes (src/lib/health/risk.ts): a hero without diabetes gets it at the US rate of new cases for their age
 * (CDC), raised or lowered by their weight, exercise, smoking, sugary drinks and food; their later years carry the chance
 * they have it by then. And its share of the burden by risk factor (burden.ts).
 */
import { describe, expect, it } from "vitest";
import { readPacked } from "../packed";
import { burdenByFactor, healthyLife, type Burden } from "@/lib/health/burden";
import { OUTCOMES, SOURCES, diabetesState, effects, lifeExpectancy, onsetRate, risks, typicalHero, type Baseline, type HeroHealth } from "@/lib/health/risk";

const base = readPacked<Baseline>("public/health/baseline.json");
const b = readPacked<Burden>("public/health/burden.json");
const onset = OUTCOMES.find((o) => o.id === "getdiabetes")!;
const rrOf = (factor: string, h: HeroHealth) => effects(onset, h, h.age + 0.5).find((e) => e.factor === factor)?.rr ?? 1;
const woman = (x: Partial<HeroHealth> = {}): HeroHealth => ({ ...typicalHero("F", 45), ...x });
const atBmi = (h: HeroHealth, bmi: number) => ({ ...h, weightKg: bmi * (h.heightCm / 100) ** 2 });

describe("the yearly chance of getting diabetes", () => {
  it("starts from CDC's new cases a year (2017–2018): 4.3, 9.9 and 8.8 per 1,000 at 18–44, 45–64 and 65 and over", () => {
    const both = (age: number) => (onsetRate("F", age) + onsetRate("M", age)) / 2;
    expect(1000 * both(31.5)).toBeCloseTo(4.3 * (6.6 + 7.3) / (2 * 6.9), 2);
    expect(1000 * both(55)).toBeCloseTo(9.9 * (6.6 + 7.3) / (2 * 6.9), 2);
    expect(onsetRate("M", 55) / onsetRate("F", 55)).toBeCloseTo(7.3 / 6.6, 6);
  });

  it("gives an average person about a three-in-ten chance from 40 on (CDC's figure from birth, counting undiagnosed, is about four in ten)", () => {
    for (const sex of ["F", "M"] as const) {
      const r = risks(base, typicalHero(sex, 40)).find((x) => x.outcome.id === "getdiabetes")!;
      expect(r.avgLifetime).toBeGreaterThan(0.2);
      expect(r.avgLifetime).toBeLessThan(0.45);
    }
  });

  it("rises with weight (Guh 2009: obese women 12.4 times a healthy weight's) and falls with exercise and whole grains", () => {
    expect(rrOf("Weight", atBmi(woman(), 35)) / rrOf("Weight", atBmi(woman(), 22.5))).toBeCloseTo(12.41, 2);
    expect(rrOf("Weight", atBmi(woman(), 45))).toBeCloseTo(rrOf("Weight", atBmi(woman(), 35)), 10);
    expect(rrOf("Exercise", woman({ exercise: 150 })) / rrOf("Exercise", woman({ exercise: 0 }))).toBeCloseTo(0.74, 3);
    expect(rrOf("Smoking", woman({ smoking: "current" })) / rrOf("Smoking", woman({ smoking: "never" }))).toBeCloseTo(1.44, 3);
    expect(rrOf("Whole grains", woman({ wholeGrains: 1 })) / rrOf("Whole grains", woman({ wholeGrains: 0 }))).toBeCloseTo(0.78, 3);
    // Li 2024: 1.15 per 50 g a day of processed meat (seven servings a week), 1.10 per 100 g a day of red meat; no more past 100 g and 200 g.
    const against = (f: string, h: Partial<HeroHealth>, none: Partial<HeroHealth>) => rrOf(f, woman(h)) / rrOf(f, woman(none));
    expect(against("Processed meat", { processedMeat: 7 }, { processedMeat: 0 })).toBeCloseTo(1.15, 6);
    expect(against("Red meat", { redMeat: 7 }, { redMeat: 0 })).toBeCloseTo(1.1, 6);
    expect(against("Processed meat", { processedMeat: 30 }, { processedMeat: 14 })).toBeCloseTo(1, 10);
    expect(against("Red meat", { redMeat: 40 }, { redMeat: 14 })).toBeCloseTo(1, 10);
    expect(SOURCES.li24.url).toContain("39174161");
  });

  it("isn't shown for a hero who already has diabetes", () => {
    expect(risks(base, woman({ diabetes: true })).some((r) => r.outcome.id === "getdiabetes")).toBe(false);
    expect(risks(base, woman()).some((r) => r.outcome.id === "getdiabetes")).toBe(true);
  });
});

describe("the chance of having it later", () => {
  it("starts at whether they have it now and rises with age", () => {
    const h = woman();
    expect(diabetesState(base, h, h.age + 0.5).hero).toBe(0);
    const later = [55, 65, 75, 85].map((a) => diabetesState(base, h, a + 0.5).hero);
    for (let i = 1; i < later.length; i++) expect(later[i]).toBeGreaterThan(later[i - 1]);
    expect(later[3]).toBeLessThan(0.5);
    expect(diabetesState(base, woman({ diabetes: true }), 80.5).hero).toBe(1);
    expect(diabetesState(base, atBmi(woman(), 35), 70.5).hero).toBeGreaterThan(2 * diabetesState(base, atBmi(woman(), 22.5), 70.5).hero);
  });

  it("makes sugary drinks cost years, through the diabetes they bring", () => {
    const h = woman({ sugaryDrinks: 0 });
    const many = { ...h, sugaryDrinks: 3 };
    expect(diabetesState(base, many, 70.5).hero).toBeGreaterThan(diabetesState(base, h, 70.5).hero);
    expect(lifeExpectancy(base, many).hero).toBeLessThan(lifeExpectancy(base, h).hero - 0.1);
    expect(healthyLife(base, b, many).healthy).toBeLessThan(healthyLife(base, b, h).healthy - 0.1);
  });

  it("doesn't count weight twice: its diabetes is set against someone of the same weight", () => {
    const ihd = OUTCOMES.find((o) => o.id === "ihd")!;
    const diab = (h: HeroHealth, age: number) => effects(ihd, h, age, diabetesState(base, h, age)).find((e) => e.factor === "Diabetes")!.rr;
    const heavy = atBmi(woman(), 35);
    const light = atBmi(woman(), 22.5);
    expect(diab(heavy, 70.5) / diab(light, 70.5)).toBeGreaterThan(0.85);
    expect(diab(heavy, 70.5) / diab(light, 70.5)).toBeLessThan(1.15);
    // Having diabetes still doubles heart disease against not having it (ERFC 2010).
    expect(diab(woman({ diabetes: true }), 45.5) / diab(woman(), 45.5)).toBeCloseTo(2, 6);
  });
});

describe("the burden", () => {
  const factors = burdenByFactor(b);
  const f = (name: string) => factors.find((x) => x.factor === name)!;
  it("gives weight, exercise and food a share of diabetes by their share of new cases", () => {
    const people = [...b.population.F, ...b.population.M].reduce((s, x) => s + x, 0);
    const diabetes = b.causes.find((c) => c.code === 800)!;
    const all = (1e5 * [2, 3, 4, 5, 6].reduce((s, i) => s + diabetes.daly.F[i] + diabetes.daly.M[i], 0)) / people;
    const weight = f("Weight").byCause.find((c) => c.id === "diabetes")!.daly;
    expect(weight / all).toBeGreaterThan(0.5);
    expect(weight / all).toBeLessThan(0.9);
    for (const name of ["Exercise", "Whole grains", "Processed meat", "Red meat", "Sugary drinks"]) expect(f(name).byCause.some((c) => c.id === "diabetes")).toBe(true);
    expect(f("Nuts").byCause.some((c) => c.id === "diabetes")).toBe(false);
  });

  it("gives sugary drinks the heart disease and stroke their diabetes brings, and leaves the diabetes factor's own share as it was", () => {
    expect(f("Sugary drinks").byCause.map((c) => c.id).sort()).toEqual(["diabetes", "ihd", "stroke"]);
    expect(f("Diabetes").share).toBeGreaterThan(0.015);
    expect(f("Diabetes").share).toBeLessThan(0.03);
  });
});

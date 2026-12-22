/**
 * Each state's own risk factors (BRFSS 2019, age-standardised; EPA air; overdose deaths for drugs): the population the
 * risk model centres on in a state (populationFrom), the burden by risk factor in a state, and the hero's "where they live",
 * which is only the part of a state's difference its people's habits don't explain (placeShare).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { burdenByFactor, populationOf, stateExposure, type Burden, type StateData } from "@/lib/health/burden";
import { OUTCOMES, US_POPULATION, contextEffects, lifeExpectancy, placeShare, risks, typicalHero, type Baseline } from "@/lib/health/risk";

const b = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const d = JSON.parse(readFileSync("public/health/states.json", "utf8")) as StateData;
const base = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const outcome = (id: string) => OUTCOMES.find((o) => o.id === id)!;
const share = (factor: string, state?: string) => burdenByFactor(b, "all", state ? { data: d, state } : undefined, factor)[0];

describe("the states' risk factors", () => {
  it("has twelve BRFSS shares and air for the states, with the country's own shares", () => {
    const keys = ["smoking", "former", "underweight", "overweight", "obese", "inactive", "active", "highbp", "highchol", "heavydrink", "lowfruit", "lowveg"];
    expect(Object.keys(d.exposures!).sort()).toEqual([...keys, "pm25"].sort());
    // New Jersey didn't collect enough answers to meet BRFSS's standards in 2019, so it takes the country's.
    for (const k of keys) expect(Object.keys(d.exposures![k]).sort()).toEqual(d.states.filter((s) => s !== "New Jersey"));
    // BRFSS 2019, age-standardised to the country's adults: about 15% smoke, 31% obese, 26% inactive.
    expect(d.us["exposure:smoking"]).toBeGreaterThan(13);
    expect(d.us["exposure:smoking"]).toBeLessThan(18);
    expect(d.us["exposure:obese"]).toBeGreaterThan(28);
    expect(d.us["exposure:obese"]).toBeLessThan(34);
    expect(d.exposures!.smoking["West Virginia"]).toBeGreaterThan(1.4);
    expect(d.exposures!.smoking.Utah).toBeLessThan(0.7);
    expect(d.exposures!.obese.Mississippi).toBeGreaterThan(1.2);
    expect(d.exposures!.obese.Colorado).toBeLessThan(0.85);
    // The hero's baseline carries the same, for comparing with a state's people.
    expect(base.places?.people?.exposures?.smoking["West Virginia"]).toBe(d.exposures!.smoking["West Virginia"]);
  });

  it("turns them into a population: more smokers, heavier, less active, higher blood pressure in West Virginia; leaner and more active in Colorado", () => {
    const wv = populationOf(d, "West Virginia");
    expect(wv.smoking.current).toBeGreaterThan(1.4);
    expect(wv.bmi[wv.bmi.length - 1]).toBeGreaterThan(1.1);
    expect(wv.met[0]).toBeGreaterThan(1.05);
    expect(wv.systolic).toBeGreaterThan(1);
    expect(wv.drugs).toBeGreaterThan(2);
    const co = populationOf(d, "Colorado");
    expect(co.bmi[co.bmi.length - 1]).toBeLessThan(0.85);
    expect(co.met[co.met.length - 1]).toBeGreaterThan(1.05);
    expect(co.systolic).toBeLessThan(0);
    // A state missing a figure (Hawaii's air) takes the country's.
    expect(populationOf(d, "Hawaii").pm25).toBe(d.us["exposure:pm25"]);
    expect(US_POPULATION.smoking.current).toBe(1);
  });

  it("says what a state's own figures are", () => {
    expect(stateExposure(d, "West Virginia", "Smoking")).toMatch(/^Adults who smoke: 2\d\.\d% here against 1\d\.\d% in the country/);
    expect(stateExposure(d, "Mississippi", "Exercise")).toMatch(/no exercise outside work/);
    expect(stateExposure(d, "Hawaii", "Air pollution")).toMatch(/^No state air figures/);
    expect(stateExposure(d, "Ohio", "Salt")).toBeNull();
  });
});

describe("burden by risk factor in a state", () => {
  it("leaves the country's unchanged", () => {
    expect(share("Smoking").share).toBeGreaterThan(0.07);
    expect(share("Smoking").share).toBeLessThan(0.09);
  });

  it("follows each state's own risk factors", () => {
    expect(share("Smoking", "West Virginia").share).toBeGreaterThan(share("Smoking").share * 1.15);
    expect(share("Smoking", "Utah").share).toBeLessThan(share("Smoking").share * 0.75);
    expect(share("Weight", "Mississippi").share).toBeGreaterThan(share("Weight", "Colorado").share * 1.4);
    expect(share("Drugs", "West Virginia").daly).toBeGreaterThan(share("Drugs").daly * 1.5);
    expect(share("Exercise", "Mississippi").daly).toBeGreaterThan(share("Exercise", "Minnesota").daly * 2);
  });

  it("ranks the states for a factor with the right ones on top", () => {
    const rank = (factor: string) =>
      d.states
        .map((s) => [s, share(factor, s).daly] as const)
        .sort((x, y) => y[1] - x[1])
        .map(([s]) => s);
    expect(rank("Smoking").slice(0, 5)).toEqual(expect.arrayContaining(["West Virginia", "Kentucky"]));
    expect(rank("Smoking").slice(-3)).toContain("Utah");
    expect(rank("Weight").slice(0, 3)).toContain("Mississippi");
  });
});

describe("the hero in a state", () => {
  it("adds only what the state's people's habits don't explain, kept between 1 and the state's own ratio", () => {
    for (const place of ["West Virginia", "Mississippi", "Colorado", "California", "New York", "Hawaii"]) {
      const h = { ...typicalHero("M", 55), place };
      for (const o of OUTCOMES.filter((x) => !x.sex || x.sex === "M")) {
        const s = placeShare(base, o, h, 55.5);
        expect(s.left).toBeGreaterThanOrEqual(Math.min(1, s.observed) - 1e-9);
        expect(s.left).toBeLessThanOrEqual(Math.max(1, s.observed) + 1e-9);
      }
    }
    // West Virginia's higher death rate is explained by how its people live (more smoking, weight, inactivity, overdoses).
    const wv = placeShare(base, outcome("all"), { ...typicalHero("M", 55), place: "West Virginia" }, 55.5);
    expect(wv.observed).toBeGreaterThan(1.2);
    expect(wv.explained).toBeGreaterThan(1.2);
    expect(wv.left).toBeLessThan(1.1);
    // Mississippi's kidney disease deaths are mostly not.
    const ms = placeShare(base, outcome("kidney"), { ...typicalHero("M", 55), place: "Mississippi" }, 55.5);
    expect(ms.left).toBeGreaterThan(1.3);
  });

  it("doesn't count a state's smoking on top of the hero's own: a smoker loses about the same years anywhere", () => {
    const years = (place: string, smoking: "never" | "current") => lifeExpectancy(base, { ...typicalHero("M", 45), place, smoking }).hero;
    const lost = (place: string) => years(place, "never") - years(place, "current");
    expect(Math.abs(lost("West Virginia") - lost(""))).toBeLessThan(1);
    // And someone with the same habits lives about as long in West Virginia as in the country.
    expect(Math.abs(years("West Virginia", "never") - years("", "never"))).toBeLessThan(1.5);
  });

  it("shows it as 'Where they live' with the sums", () => {
    const h = { ...typicalHero("F", 50), place: "Mississippi" };
    const kidney = contextEffects(base, outcome("kidney"), h, 50.5, 0.001).find((e) => e.factor === "Where they live");
    expect(kidney?.value).toMatch(/its rate is ×1\.\d\d the country's; its people's habits alone would make it ×1\.\d\d/);
    const all = risks(base, { ...typicalHero("M", 55), place: "West Virginia" }).find((r) => r.outcome.id === "all")!;
    expect(all.effects.find((e) => e.factor === "Where they live")?.value).toMatch(/habits explain all of it/);
  });
});

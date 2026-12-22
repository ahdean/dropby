/**
 * Food, drugs and air in the hero's risks (src/lib/health/risk.ts) and in the burden by risk factor (burden.ts): fruit and
 * vegetables, whole grains, nuts, processed and red meat, sugary drinks and salt; regular drug use; and fine particles
 * (PM2.5) where they live.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { burdenByFactor, habitCosts, healthyLife, healthyTwin, type Burden } from "@/lib/health/burden";
import { AIR_US, AVERAGE_HERO, DRUGS, OUTCOMES, SODIUM_GUIDELINE, US_SODIUM, cleanHero, effects, lifeExpectancy, randomHero, risks, saltSlope, typicalHero, withSodium, type Baseline, type HeroHealth } from "@/lib/health/risk";

const base = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const b = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const outcome = (id: string) => OUTCOMES.find((o) => o.id === id)!;
const rrOf = (id: string, factor: string, h: HeroHealth, age = h.age + 0.5) => effects(outcome(id), h, age).find((e) => e.factor === factor)?.rr ?? 1;
const hero = (x: Partial<HeroHealth> = {}): HeroHealth => ({ ...AVERAGE_HERO, age: 40, ...x });
const healthyLifeOf = (h: HeroHealth) => healthyLife(base, b, h);

describe("food", () => {
  it("puts someone who eats like most Americans close to average", () => {
    for (const sex of ["F", "M"] as const)
      for (const age of [30, 45, 65]) {
        const h = typicalHero(sex, age);
        for (const [id, factor] of [
          ["all", "Fruit and vegetables"],
          ["ihd", "Whole grains"],
          ["ihd", "Processed meat"],
          ["colorectal", "Processed meat"],
          ["colorectal", "Red meat"],
          ["all", "Nuts"],
          ["diabetes", "Sugary drinks"],
        ] as const)
          expect(Math.abs(Math.log(rrOf(id, factor, h, age)))).toBeLessThan(0.1);
      }
  });

  it("lowers deaths and heart disease with nuts (Aune 2016, per 28 g a day: 0.78 and 0.71), up to 20 g a day", () => {
    const at = (id: string, n: number) => rrOf(id, "Nuts", hero({ nuts: n }));
    expect(at("all", 7) / at("all", 0)).toBeCloseTo(0.78 ** (20 / 28), 3);
    expect(at("ihd", 3) / at("ihd", 0)).toBeCloseTo(0.71 ** (12 / 28), 3);
    expect(at("all", 10)).toBeCloseTo(at("all", 5), 10);
  });

  it("raises bowel cancer with red meat (Chan 2011: 1.17 per 100 g a day) and nothing else", () => {
    const at = (n: number) => rrOf("colorectal", "Red meat", hero({ redMeat: n }));
    expect(at(7) / at(0)).toBeCloseTo(1.17, 3);
    for (const o of OUTCOMES) if (o.id !== "colorectal") expect(effects(o, hero({ redMeat: 14 })).some((e) => e.factor === "Red meat")).toBe(false);
  });

  it("raises the chance of getting diabetes with sugary drinks (Imamura 2015, allowing for weight: 1.13 a drink a day), so dying of it, unless the hero already has it", () => {
    const at = (n: number, diabetes = false) => rrOf("diabetes", "Sugary drinks", hero({ sugaryDrinks: n, diabetes }));
    expect(at(2) / at(0)).toBeCloseTo(1.13 ** 2, 6);
    expect(at(2, true)).toBe(1);
    // On dying of any cause it counts through diabetes deaths: small, for someone without diabetes yet.
    const h = hero({ age: 60 });
    expect(lifeExpectancy(base, { ...h, sugaryDrinks: 4 }).hero).toBeLessThan(lifeExpectancy(base, h).hero);
  });

  it("follows Aune 2017's curve for fruit and vegetables, levelling off at 800 g (10 servings) a day", () => {
    const at = (n: number) => rrOf("all", "Fruit and vegetables", hero({ fruitVeg: n }));
    expect(at(0)).toBeGreaterThan(at(5));
    expect(at(5)).toBeGreaterThan(at(10));
    expect(at(15)).toBeCloseTo(at(10), 10);
    // 0 g against 500 g and 800 g a day: the paper's 0.73 and 0.69 for all causes.
    expect(at(6.25) / at(0)).toBeCloseTo(0.73, 3);
    expect(at(10) / at(0)).toBeCloseTo(0.69, 3);
    expect(rrOf("stroke", "Fruit and vegetables", hero({ fruitVeg: 10 })) / rrOf("stroke", "Fruit and vegetables", hero({ fruitVeg: 0 }))).toBeCloseTo(0.67, 3);
  });

  it("lowers heart disease by Aune 2016's 0.81 for each three servings of whole grains, up to seven", () => {
    const at = (n: number) => rrOf("ihd", "Whole grains", hero({ wholeGrains: n }));
    expect(at(3) / at(0)).toBeCloseTo(0.81, 3);
    expect(at(10)).toBeCloseTo(at(7), 10);
  });

  it("raises heart disease and bowel cancer for processed meat (per 50 g a day: 1.42, Micha 2010; 1.18, Chan 2011)", () => {
    const at = (id: string, n: number) => rrOf(id, "Processed meat", hero({ processedMeat: n }));
    expect(at("ihd", 7) / at("ihd", 0)).toBeCloseTo(1.42, 3);
    expect(at("colorectal", 7) / at("colorectal", 0)).toBeCloseTo(1.18, 3);
    // Its effect on dying of any cause is through heart disease.
    const r = risks(base, hero({ processedMeat: 14 })).find((x) => x.outcome.id === "all")!;
    expect(r.effects.some((e) => e.factor === "Processed meat" && e.rr > 1)).toBe(true);
  });
});

describe("salt", () => {
  it("moves blood pressure by what the trials found (He 2013: 4.18 mmHg for 1.7 g of sodium; 5.39 with high blood pressure, 2.42 without)", () => {
    const h = hero({ systolic: 125, sodium: 3.725 });
    expect(withSodium(h, 2).systolic).toBeCloseTo(125 - 2.42, 1);
    const high = hero({ systolic: 150, sodium: 3.725 });
    expect(withSodium(high, 2).systolic).toBeCloseTo(150 - 5.39, 1);
    expect(withSodium(h, 5.45).systolic).toBeCloseTo(125 + 2.42, 1);
    expect(saltSlope()).toBeCloseTo(4.18 / 1.725, 6);
  });

  it("changes risks only through blood pressure", () => {
    for (const o of OUTCOMES) expect(effects(o, hero({ sodium: 6 })).some((e) => e.factor === "Salt")).toBe(false);
    const h = typicalHero("M", 55);
    expect(rrOf("stroke", "Blood pressure", withSodium(h, SODIUM_GUIDELINE))).toBeLessThan(rrOf("stroke", "Blood pressure", h));
    expect(lifeExpectancy(base, withSodium(h, SODIUM_GUIDELINE)).hero).toBeGreaterThan(lifeExpectancy(base, h).hero);
  });
});

describe("drugs", () => {
  it("multiplies a user's death rate by the studies' mortality ratio against a non-user", () => {
    for (const d of DRUGS) {
      const ratio = rrOf("all", "Drugs", hero({ drugs: d.id })) / rrOf("all", "Drugs", hero());
      expect(ratio).toBeCloseTo(d.smr.all, 6);
    }
  });

  it("counts overdoses in accidents: opioid users' accidents are mostly overdoses at 40", () => {
    const ratio = rrOf("accidents", "Drugs", hero({ drugs: "opioids" })) / rrOf("accidents", "Drugs", hero());
    expect(ratio).toBeGreaterThan(30);
    expect(ratio).toBeLessThan(58.43);
  });

  it("makes not using them a little better than average where many do, and says when a drug has no figure", () => {
    expect(rrOf("all", "Drugs", hero({ age: 35 }))).toBeLessThan(0.95);
    expect(rrOf("all", "Drugs", hero({ age: 80 }))).toBeGreaterThan(0.99);
    const cocaineHeart = effects(outcome("ihd"), hero({ drugs: "cocaine" })).find((e) => e.factor === "Drugs")!;
    expect(cocaineHeart.value).toMatch(/no figure/);
  });

  it("takes many years off a young regular user's life", () => {
    const h = hero({ age: 30 });
    const none = lifeExpectancy(base, h).hero;
    for (const d of DRUGS) expect(none - lifeExpectancy(base, { ...h, drugs: d.id }).hero).toBeGreaterThan(10);
  });
});

describe("air", () => {
  it("has each state's fine particles, 2019, around the country's 8 µg/m³", () => {
    expect(base.air?.us).toBeCloseTo(AIR_US, 1);
    expect(Object.keys(base.air!.states).length).toBeGreaterThanOrEqual(48);
    for (const v of Object.values(base.air!.states)) {
      expect(v).toBeGreaterThan(2);
      expect(v).toBeLessThan(15);
    }
  });

  it("raises deaths by Chen and Hoek's 1.08 for each 10 µg/m³, and heart disease and stroke by Alexeeff's 1.23 and 1.24", () => {
    const per10 = (id: string) => rrOf(id, "Air pollution", hero({ pm25: 20 })) / rrOf(id, "Air pollution", hero({ pm25: 10 }));
    expect(per10("all")).toBeCloseTo(1.08, 3);
    expect(per10("ihd")).toBeCloseTo(1.23, 3);
    expect(per10("stroke")).toBeCloseTo(1.24, 3);
    expect(rrOf("all", "Air pollution", hero({ pm25: AIR_US }))).toBeCloseTo(1, 2);
  });
});

describe("the burden and the healthy twin", () => {
  const people = [...b.population.F, ...b.population.M].slice(0).reduce((s, x) => s + x, 0);
  const factors = burdenByFactor(b);
  const f = (name: string) => factors.find((x) => x.factor === name)!;

  it("counts drug and alcohol use disorders wholly to drugs and alcohol, as GBD does", () => {
    const adults = (code: number) => {
      const c = b.causes.find((x) => x.code === code)!;
      return (1e5 * [2, 3, 4, 5, 6].reduce((s, i) => s + c.daly.F[i] + c.daly.M[i], 0)) / people;
    };
    expect(f("Drugs").byCause.find((c) => c.id === "who-870")!.daly).toBeCloseTo(adults(870), 6);
    expect(f("Alcohol").byCause.find((c) => c.id === "who-860")!.daly).toBeCloseTo(adults(860), 6);
    expect(f("Drugs").byCause.some((c) => c.id === "accidents")).toBe(false);
  });

  it("counts salt by the blood pressure it adds: heart disease and stroke only", () => {
    const salt = f("Salt");
    expect(salt.byCause.map((c) => c.id).sort()).toEqual(["ihd", "stroke"]);
    expect(salt.share).toBeGreaterThan(0.005);
    expect(salt.share).toBeLessThan(f("Blood pressure").share);
    // Men eat more of it (US: about 4.0 g against 2.9 g a day).
    expect(US_SODIUM.M).toBeGreaterThan(US_SODIUM.F);
    expect(burdenByFactor(b, "M").find((x) => x.factor === "Salt")!.daly).toBeGreaterThan(burdenByFactor(b, "F").find((x) => x.factor === "Salt")!.daly);
  });

  it("gives each new factor a plausible share of US DALYs", () => {
    expect(f("Drugs").share).toBeGreaterThan(0.03);
    expect(f("Drugs").share).toBeLessThan(0.1);
    for (const name of ["Sugary drinks", "Red meat"]) {
      expect(f(name).share).toBeGreaterThan(0);
      expect(f(name).share).toBeLessThan(0.01);
    }
    for (const name of ["Fruit and vegetables", "Whole grains", "Nuts", "Processed meat", "Air pollution"]) {
      expect(f(name).share).toBeGreaterThan(0.003);
      expect(f(name).share).toBeLessThan(0.04);
    }
  });

  it("lists what drugs, food and air cost a hero, and gives the twin a healthy diet and no drugs (but the same air)", () => {
    const h = hero({ drugs: "meth", fruitVeg: 1, wholeGrains: 0, nuts: 0, processedMeat: 14, redMeat: 7, sugaryDrinks: 2, sodium: 5, pm25: 12 });
    const costs = habitCosts(base, b, h).map((c) => c.factor);
    for (const name of ["Drugs", "Fruit and vegetables", "Whole grains", "Nuts", "Salt", "Air pollution"]) expect(costs).toContain(name);
    expect(costs[0]).toBe("Drugs");
    const twin = healthyTwin(h);
    expect(twin).toMatchObject({ drugs: "none", processedMeat: 0, redMeat: 0, sugaryDrinks: 0, fruitVeg: 10, wholeGrains: 3, nuts: 5, sodium: 2, pm25: 12 });
  });
});

describe("saved heroes", () => {
  it("fills in food, drugs and air for a profile saved before they existed, and checks them", () => {
    const old = { ...AVERAGE_HERO } as Partial<HeroHealth>;
    delete old.fruitVeg;
    delete old.drugs;
    delete old.pm25;
    delete old.sodium;
    delete old.nuts;
    expect(cleanHero(old)).toMatchObject({ fruitVeg: AVERAGE_HERO.fruitVeg, drugs: "none", pm25: AVERAGE_HERO.pm25, sodium: AVERAGE_HERO.sodium, nuts: AVERAGE_HERO.nuts });
    expect(cleanHero({ ...AVERAGE_HERO, drugs: "glue", pm25: 500, processedMeat: -3 })).toMatchObject({ drugs: "none", pm25: 60, processedMeat: 0 });
    for (let i = 0; i < 50; i++) {
      const r = randomHero();
      expect(cleanHero(r)).toEqual(r);
    }
  });
});

describe("drugs and healthy years", () => {
  it("raise deaths, not years lived with injuries: a user's years with illness stay near a non-user's", () => {
    const h = hero({ age: 40 });
    const user = { ...h, drugs: "opioids" };
    const none = healthyLifeOf(h);
    const mine = healthyLifeOf(user);
    expect(mine.life).toBeLessThan(none.life - 10);
    // Fewer years alive, so fewer years with illness too; never more of them in all.
    expect(mine.life - mine.healthy).toBeLessThanOrEqual(none.life - none.healthy + 0.5);
    expect(mine.healthy / mine.life).toBeGreaterThan(0.6);
  });
});

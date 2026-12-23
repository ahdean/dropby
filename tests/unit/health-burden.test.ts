/**
 * Burden of disease (src/lib/health/burden.ts, with WHO's estimates in public/health/burden.json made by
 * scripts/health-baselines.py): the United States' DALYs by cause, and the hero's healthy years.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONDITION_CAUSES, OUTCOME_CAUSE, burdenByFactor, causeName, conditionBurden, habitCosts, healthyLife, healthyTwin, heroBurden, usBurden, type Burden } from "@/lib/health/burden";
import { AVERAGE_HERO, type Baseline, type HeroHealth } from "@/lib/health/risk";
import type { TrialsIndex } from "@/lib/health/trials";

const b = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const base = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

describe("the United States' burden of disease", () => {
  it("has WHO's DALYs and YLDs for every cause, by age group and sex", () => {
    expect(b.source).toMatch(/WHO Global Health Estimates/);
    expect(b.year).toBe(2019);
    expect(b.ages).toHaveLength(7);
    const all = b.causes.find((c) => c.code === 0)!;
    const total = sum(all.daly.F) + sum(all.daly.M);
    // About 116 million DALYs among about 330 million people.
    expect(total).toBeGreaterThan(100_000);
    expect(total).toBeLessThan(130_000);
    expect(sum(b.population.F) + sum(b.population.M)).toBeGreaterThan(320_000);
    // The most detailed causes add up to all causes.
    const leaves = b.causes.filter((c) => c.leaf && c.code !== 0);
    expect(sum(leaves.map((c) => sum(c.daly.F) + sum(c.daly.M))) / total).toBeCloseTo(1, 2);
    for (const c of b.causes) for (const s of ["F", "M"] as const) c.yld[s].forEach((y, i) => expect(y).toBeLessThanOrEqual(c.daly[s][i] + 1e-6));
  });

  it("ranks the causes: heart disease first overall, opioids first for young men", () => {
    const all = usBurden(b);
    expect(all[0].cause.code).toBe(1130);
    expect(causeName(all[0].cause)).toBe("Coronary heart disease");
    expect(sum(all.map((c) => c.daly))).toBeGreaterThan(30_000);
    for (const c of all) expect(c.yll + c.yld).toBeCloseTo(c.daly, 6);
    // Back pain is nearly all years lived with it; lung cancer nearly all years lost to dying.
    const back = all.find((c) => c.cause.code === 1380)!;
    expect(back.yld / back.daly).toBeGreaterThan(0.95);
    const lung = all.find((c) => c.cause.code === 680)!;
    expect(lung.yll / lung.daly).toBeGreaterThan(0.9);
    expect(usBurden(b, "M", 2)[0].cause.code).toBe(871);
  });

  it("links the trials' conditions and the hero's risks to WHO's causes", () => {
    const index = JSON.parse(readFileSync("public/health/trials/index.json", "utf8")) as TrialsIndex;
    const ids = new Set(index.areas.map((a) => a.id));
    const codes = new Set(b.causes.map((c) => c.code));
    for (const [id, cs] of Object.entries(CONDITION_CAUSES)) {
      expect(ids.has(id)).toBe(true);
      for (const c of cs) expect(codes.has(c)).toBe(true);
    }
    for (const c of Object.values(OUTCOME_CAUSE)) expect(codes.has(c)).toBe(true);
    expect(conditionBurden(b, "heart")).toBeGreaterThan(2000);
    expect(conditionBurden(b, "heart-failure")).toBeNull();
  });
});

describe("the hero's healthy years", () => {
  const man = (over: Partial<HeroHealth> = {}): HeroHealth => ({ ...AVERAGE_HERO, sex: "M", heightCm: 176, weightKg: 90, ...over });
  const unhealthy = man({ age: 40, weightKg: 110, smoking: "current", systolic: 150, cholesterol: 240, exercise: 0, drinks: 21 });

  it("counts healthy life expectancy: the average person's, a healthy twin's, and the hero's", () => {
    const avg = healthyLife(base, b, { ...AVERAGE_HERO, age: 20 }, true);
    // US healthy life expectancy at 20 is a little under 50 years (WHO: about 66 at birth).
    expect(avg.healthy).toBeGreaterThan(44);
    expect(avg.healthy).toBeLessThan(53);
    expect(avg.healthy).toBeLessThan(avg.life);
    const mine = healthyLife(base, b, unhealthy);
    const twin = healthyLife(base, b, healthyTwin(unhealthy));
    expect(mine.healthy).toBeLessThan(healthyLife(base, b, unhealthy, true).healthy);
    expect(twin.healthy).toBeGreaterThan(mine.healthy + 15);
  });

  it("says what each habit costs, in healthy years", () => {
    const costs = habitCosts(base, b, unhealthy);
    const smoking = costs.find((c) => c.factor === "Smoking")!;
    // Healthy years: only relative risks for getting a disease change years lived with it, so quitting gains fewer healthy
    // years than years of life.
    expect(smoking.healthy).toBeGreaterThan(3);
    expect(smoking.years).toBeGreaterThan(5);
    expect(costs.find((c) => c.factor === "Blood pressure")!.years).toBeGreaterThan(0.5);
    for (let i = 1; i < costs.length; i++) expect(costs[i - 1].healthy).toBeGreaterThanOrEqual(costs[i].healthy);
    // The twin lives where the hero does: only the air is left to gain.
    expect(habitCosts(base, b, healthyTwin(unhealthy)).map((c) => c.factor)).toEqual(unhealthy.pm25 > 5 ? ["Air pollution"] : []);
    expect(habitCosts(base, b, { ...healthyTwin(unhealthy), pm25: 5 })).toHaveLength(0);
  });

  it("counts this year's DALYs by cause, the hero's relative risks applied", () => {
    const y = heroBurden(base, b, unhealthy);
    expect(y.total).toBeGreaterThan(y.average);
    expect(y.byCause.find((r) => r.id === "ihd")!.hero).toBeGreaterThan(3 * y.byCause.find((r) => r.id === "ihd")!.average);
    const other = y.byCause.find((r) => r.id === "other")!;
    expect(other.hero).toBe(other.average);
    expect(y.total).toBeCloseTo(sum(y.byCause.map((r) => r.hero)), 9);
  });
});

describe("the burden of each risk factor", () => {
  it("works out each factor's share of the United States' DALYs, disease by disease", () => {
    const all = burdenByFactor(b);
    const by = (f: string) => all.find((x) => x.factor === f)!;
    // Weight, smoking, drugs and blood pressure take the most here (GBD 2021 puts blood pressure, blood sugar, tobacco and
    // weight at the top for deaths, and drug use first at 15–49).
    expect(all.slice(0, 4).map((f) => f.factor).sort()).toEqual(["Blood pressure", "Drugs", "Smoking", "Weight"]);
    for (const f of all) {
      expect(f.share).toBeGreaterThan(0);
      expect(f.share).toBeLessThan(0.15);
      expect(f.daly).toBeCloseTo(sum(f.byCause.map((c) => c.daly)), 6);
    }
    // Most lung cancer and COPD is from smoking (CDC: 80–90% of lung cancer deaths).
    const lungAll = usBurden(b).find((c) => c.cause.code === 680)!.daly;
    const lungSmoking = by("Smoking").byCause.find((c) => c.id === "lung")!.daly;
    expect(lungSmoking / lungAll).toBeGreaterThan(0.7);
    expect(lungSmoking / lungAll).toBeLessThan(0.95);
    // Cholesterol only through heart disease; diabetes not counted as causing itself; weight not blamed for accidents.
    expect(by("Cholesterol").byCause.map((c) => c.id)).toEqual(["ihd"]);
    expect(by("Diabetes").byCause.some((c) => c.id === "diabetes")).toBe(false);
    expect(by("Weight").byCause.some((c) => c.id === "accidents")).toBe(false);
    // Men carry more of it than women, a year per 100,000.
    expect(burdenByFactor(b, "M").find((x) => x.factor === "Smoking")!.daly).toBeGreaterThan(burdenByFactor(b, "F").find((x) => x.factor === "Smoking")!.daly);
  });
});

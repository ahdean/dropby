/**
 * Where the hero lives and what they do (src/lib/health/risk.ts): each state's death and cancer rates against the whole
 * country's (public/health/baseline.json), and a job's extra deaths from work injuries (US Bureau of Labor Statistics).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AVERAGE_HERO, AVERAGE_WORKER, JOBS, OUTCOMES, cleanHero, heroRate, jobExtra, lifeExpectancy, placeRatio,
  placeShare, risks, type Baseline, type HeroHealth } from "@/lib/health/risk";
import { habitCosts, type Burden } from "@/lib/health/burden";

const b = JSON.parse(readFileSync("public/health/baseline.json", "utf8")) as Baseline;
const burden = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const man = (over: Partial<HeroHealth> = {}): HeroHealth => ({ ...AVERAGE_HERO, sex: "M", age: 35, heightCm: 176, weightKg: 85, ...over });
const outcome = (id: string) => OUTCOMES.find((o) => o.id === id)!;

describe("where the hero lives", () => {
  it("has every state's death rates by cause, and new-cancer rates by site and sex, against the country's", () => {
    const p = b.places!;
    expect(Object.keys(p.deaths)).toHaveLength(51);
    expect(Object.keys(p.cancers).length).toBeGreaterThanOrEqual(49);
    for (const st of Object.keys(p.deaths))
      for (const v of Object.values(p.deaths[st])) {
        expect(v).toBeGreaterThan(0.2);
        expect(v).toBeLessThan(3);
      }
    // West Virginia dies of accidents far more than the country, Hawaii of COPD far less; Kentucky gets lung cancer far more, Utah far less.
    expect(p.deaths["West Virginia"].accidents).toBeGreaterThan(1.5);
    expect(p.deaths.Hawaii.copd).toBeLessThan(0.6);
    expect(p.cancers.Kentucky.lung!.M).toBeGreaterThan(1.4);
    expect(p.cancers.Utah.lung!.F).toBeLessThan(0.6);
  });

  it("raises or lowers each outcome by the state's ratio", () => {
    expect(placeRatio(b, outcome("all"), man({ place: "California" }))).toBe(b.places!.deaths.California.all);
    expect(placeRatio(b, outcome("lung"), man({ place: "Kentucky" }))).toBe(b.places!.cancers.Kentucky.lung!.M);
    expect(placeRatio(b, outcome("lung"), man())).toBe(1);
    expect(placeRatio(b, outcome("liver"), man({ place: "Kentucky" }))).toBe(1);
    // Only the part of the state's ratio its people's habits don't explain is added (tests/unit/health-state-factors.test.ts).
    const here = heroRate(b, outcome("lung"), man({ place: "Kentucky" }), 60).rate;
    const there = heroRate(b, outcome("lung"), man(), 60).rate;
    const left = placeShare(b, outcome("lung"), man({ place: "Kentucky" }), 60).left;
    expect(here / there).toBeCloseTo(left, 6);
    expect(left).toBeGreaterThan(1);
    expect(left).toBeLessThanOrEqual(b.places!.cancers.Kentucky.lung!.M!);
    expect(lifeExpectancy(b, man({ place: "West Virginia" })).hero).toBeLessThan(lifeExpectancy(b, man({ place: "Hawaii" })).hero);
    // It shows among what makes up the risk, with its source.
    const fx = risks(b, man({ place: "West Virginia" })).find((r) => r.outcome.id === "accidents")!.effects.find((e) => e.factor === "Where they live")!;
    expect(fx.rr).toBeCloseTo(placeShare(b, outcome("accidents"), man({ place: "West Virginia" }), man().age + 0.5).left, 9);
    expect(fx.rr).toBeGreaterThan(1.2);
    expect(fx.source.url).toMatch(/^https:\/\//);
  });
});

describe("what the hero does", () => {
  it("adds a job's work injury deaths over the average worker's", () => {
    expect(JOBS[0].id).toBe("most");
    expect(JOBS.find((j) => j.id === "refuse")!.rate).toBe(41.4);
    expect(jobExtra(man({ job: "most" }), 40)).toBe(0);
    expect(jobExtra(man({ job: "refuse" }), 40)).toBeCloseTo((41.4 - AVERAGE_WORKER) / 1e5, 12);
    expect(jobExtra(man({ job: "refuse" }), 75)).toBe(0);
    const risky = heroRate(b, outcome("accidents"), man({ job: "farming" }), 40).rate;
    const safe = heroRate(b, outcome("accidents"), man(), 40).rate;
    expect(risky - safe).toBeCloseTo((24.4 - AVERAGE_WORKER) / 1e5, 9);
    expect(heroRate(b, outcome("all"), man({ job: "farming" }), 40).rate).toBeGreaterThan(heroRate(b, outcome("all"), man(), 40).rate);
    const cost = habitCosts(b, burden, man({ job: "refuse" })).find((c) => c.factor === "Job")!;
    expect(cost.years).toBeGreaterThan(0.3);
    expect(cleanHero({ job: "astronaut" }).job).toBe("most");
  });
});

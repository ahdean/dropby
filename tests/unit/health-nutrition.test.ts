/**
 * The food section of the Health tab (src/lib/health/nutrition.ts) and its data in public/health/nutrition:
 * evidence.json (checked against the papers by scripts/nutrition/check.py), the deep-dive files made by
 * scripts/nutrition/dive.py, and the NHANES numbers made by scripts/nutrition/surveys.py.
 */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPacked } from "../packed";
import {
  CONTRASTS,
  DESIGNS,
  EXPOSURES,
  FOODS,
  OUTCOMES,
  PRONE,
  TRIAL_KINDS,
  attenuation,
  certaintyDots,
  confounded,
  daysNeeded,
  eValue,
  eValueLimit,
  foodOf,
  isVersus,
  lead,
  leftOver,
  lower,
  resultText,
  rowName,
  seen,
  seenByTenths,
  side,
  type Evidence,
  type FoodFile,
  type Nhanes,
} from "@/lib/health/nutrition";

const DIR = "public/health/nutrition/";
const read = <T,>(path: string) => readPacked<T>(DIR + path);
const ev = read<Evidence>("evidence.json");
const nhanes = read<Nhanes>("nhanes.json");
const index = read<Record<string, number[]>>("foods/index.json");
const files = Object.fromEntries(FOODS.map((f) => [f.id, read<FoodFile>(`foods/${f.id}.json`)]));

describe("the checked evidence", () => {
  it("labels every food, disease and design it uses", () => {
    expect(ev.rows.length).toBeGreaterThan(250);
    for (const r of ev.rows) {
      expect(OUTCOMES[r.out], r.out).toBeTruthy();
      expect(DESIGNS[r.design], r.design).toBeTruthy();
      expect(rowName(r), r.exp).not.toMatch(/undefined/);
    }
  });

  it("keeps numbers as the paper printed them, with the paper's own words and an interval that holds the estimate", () => {
    for (const r of ev.rows) {
      const at = `${r.author} ${r.year} ${r.exp} ${r.out}`;
      for (const n of [r.v, r.lo, r.hi]) {
        expect(typeof n, at).toBe("string");
        expect(Number.isFinite(Number(n)), at).toBe(true);
      }
      expect(Number(r.lo), at).toBeLessThanOrEqual(Number(r.v));
      expect(Number(r.hi), at).toBeGreaterThanOrEqual(Number(r.v));
      expect(r.quote.length, at).toBeGreaterThan(10);
      expect(r.quote.replace(/[·⋅]/g, "."), at).toContain(r.v.replace(/^-/, ""));
      expect(resultText(r), at).toContain(r.v);
    }
    // The hazard ratio printed with one decimal stays that way.
    expect(ev.rows.find((r) => r.exp === "med" && r.out === "death" && r.design === "trial")!.v).toBe("1.0");
  });

  it("says who was studied, how, and what could bias it, for every paper", () => {
    for (const id of new Set(ev.rows.map((r) => r.pmid))) {
      const s = ev.studies[id];
      expect(s, id).toBeTruthy();
      for (const part of [s.type, s.pop, s.size, s.how]) expect(part, id).toBeTruthy();
      expect(s.prone.length, id).toBeGreaterThan(0);
      for (const p of s.prone) expect(PRONE[p], `${id} ${p}`).toBeTruthy();
    }
  });

  it("has dose curves that start at no difference and rise in dose", () => {
    expect(ev.curves).toHaveLength(13);
    for (const c of ev.curves) {
      const at = `${c.exp} ${c.out} ${c.pmid}`;
      const x = c.p.map((p) => p[0]);
      expect([...x].sort((a, b) => a - b), at).toEqual(x);
      expect(Number(c.p.find((p) => p[0] === c.ref)?.[1] ?? 1), at).toBe(1);
      for (const [, v, lo, hi] of c.p) if (lo) expect(Number(lo) <= Number(v) && Number(v) <= Number(hi), at).toBe(true);
    }
  });

  it("puts one lead cohort result in each cell of the map, and most are small", () => {
    const cells = FOODS.filter((f) => f.group !== "Whole diets").flatMap((f) => f.exps.flatMap((e) => ["death", "cvd", "chd", "stroke", "t2d", "htn", "cancer", "crc", "breast", "obesity"].map((o) => lead(ev.rows, e, o)))).filter((r) => r !== undefined);
    expect(cells.length).toBeGreaterThan(100);
    for (const r of cells) expect(r.design).toBe("cohorts");
    expect(cells.filter((r) => Number(r.v) >= 0.85 && Number(r.v) <= 1.18).length / cells.length).toBeGreaterThan(0.8);
  });

  it("reads the side of 1 from the whole interval", () => {
    expect(side({ lo: "0.80", hi: "0.99" })).toBe("lower");
    expect(side({ lo: "1.01", hi: "1.40" })).toBe("higher");
    expect(side({ lo: "1.00", hi: "1.40" })).toBe("unclear");
    expect(side({ lo: "0.90", hi: "1.00" })).toBe("unclear");
    expect([certaintyDots("high"), certaintyDots("very low"), certaintyDots(undefined)]).toEqual([4, 1, 0]);
  });

  it("keeps the names that need capitals inside a sentence", () => {
    expect(["Mediterranean diet", "DASH diet", "MIND diet", "Vitamin C", "Whole grains"].map(lower)).toEqual(["Mediterranean diet", "DASH diet", "MIND diet", "vitamin C", "whole grains"]);
  });
});

describe("the deep dive", () => {
  it("has a file for every food, and the counts on the page match it", () => {
    expect(readdirSync(`${DIR}foods`).filter((f) => f !== "index.json.gz").sort()).toEqual(FOODS.map((f) => `${f.id}.json.gz`).sort());
    expect(Object.keys(index).sort()).toEqual(FOODS.map((f) => f.id).sort());
    for (const f of FOODS) {
      const d = files[f.id];
      expect(index[f.id].slice(0, 4), f.id).toEqual([d.reviews.length, d.cohorts.length, d.trials.length, d.genes.length]);
      for (const e of f.exps) {
        expect(EXPOSURES[e], e).toBeTruthy();
        // Linoleic acid is on two pages (seed oils, and fats); its link goes to the first.
        expect(foodOf(e)?.exps, e).toContain(e);
      }
      if (f.eaters) expect(nhanes.groups[f.eaters], f.id).toBeTruthy();
    }
  });

  it("labels everything it read, never lists a paper twice, and leaves out study plans and retracted papers", () => {
    for (const f of FOODS) {
      const d = files[f.id];
      for (const e of [...d.reviews.flatMap((r) => r[5]), ...d.cohorts.flatMap((r) => r[7])]) {
        expect(OUTCOMES[e[0]], e[0]).toBeTruthy();
        expect(CONTRASTS[e[1]], e[1]).toBeTruthy();
        expect(Number(e[4]) <= Number(e[3]) && Number(e[3]) <= Number(e[5]), `${f.id} ${e.join(" ")}`).toBe(true);
      }
      for (const t of d.trials) for (const k of t[7]) expect(TRIAL_KINDS[k], k).toBeTruthy();
      for (const list of [d.reviews, d.cohorts, d.trials, d.genes]) {
        const ids = list.map((r) => r[0]);
        expect(new Set(ids).size, f.id).toBe(ids.length);
        for (const r of list) expect(r[3], `${f.id} ${r[0]}`).not.toMatch(/study protocol|retracted/i);
      }
    }
  });

  it("gives hand-checked trial results their own place, and never lists a trial among the cohorts too", () => {
    let n = 0;
    for (const f of FOODS) {
      const d = files[f.id];
      const cohorts = new Set(d.cohorts.map((r) => r[0]));
      for (const t of d.trials) {
        expect(cohorts.has(t[0]), `${f.id} ${t[0]}`).toBe(false);
        for (const [out, way, m, v, lo, hi, what, had] of t[9] ?? []) {
          const at = `${f.id} ${t[0]} ${out}`;
          n += 1;
          expect(OUTCOMES[out], at).toBeTruthy();
          expect(["more", "less"], at).toContain(way);
          expect(["HR", "RR", "OR", "IRR"], at).toContain(m);
          expect(Number(lo) <= Number(v) && Number(v) <= Number(hi) && Number(lo) > 0, at).toBe(true);
          expect(what, at).toBeTruthy();
          expect([undefined, 1], at).toContain(had);
        }
      }
    }
    expect(n).toBeGreaterThan(100);
    const predimed = files.med.trials.find((t) => t[0] === 29897866)!;
    expect(predimed.slice(5, 7)).toEqual([7447, 250]);
    expect(predimed[9]![0].slice(0, 6)).toEqual(["cvd", "more", "HR", "0.69", "0.53", "0.91"]);
  });

  it("leaves out studies from China, and says how many", () => {
    // Before they were left out, titles said so of 600 or so; the few left are of people elsewhere, or reviews of several countries.
    const titles = FOODS.flatMap((f) => [...files[f.id].cohorts, ...files[f.id].trials].map((r) => `${r[0]} ${r[3]}`));
    expect(titles.filter((t) => /\bin China\b|\bShanghai\b|\bGuangzhou\b|\bBeijing\b|China Kadoorie|\bHong Kong\b/i.test(t))).toEqual([]);
    for (const f of FOODS) expect(files[f.id].left.china, f.id).toBeGreaterThanOrEqual(0);
    expect(FOODS.reduce((n, f) => n + files[f.id].left.china, 0)).toBeGreaterThan(1500);
    expect(ev.rows.filter((r) => /china|chinese/i.test(ev.studies[r.pmid].pop)).map((r) => ev.studies[r.pmid].pop).filter((p) => /^(chinese|(adults|women|men|people) in china(?!, | and ))/i.test(p))).toEqual([]);
  });

  it("marks results that compare set amounts with none, apart from per serving and highest against lowest", () => {
    const at = (exp: string, out: string) => lead(ev.rows, exp, out)!;
    expect(isVersus(at("alcohol", "breast"))).toBe(true);
    expect(isVersus(at("nuts", "chd"))).toBe(false);
  });
});

describe("the sums behind “Why food evidence is hard”", () => {
  it("works out E-values as VanderWeele and Ding do", () => {
    // Their own example: a risk ratio of 3.9 (1.8 to 8.7) has E-values of 7.26 and 3.0.
    expect(eValue(3.9)).toBeCloseTo(7.26, 2);
    expect(eValueLimit(1.8, 8.7)).toBeCloseTo(3.0, 2);
    expect(eValue(0.5)).toBeCloseTo(eValue(2), 10);
    expect(eValueLimit(0.9, 1.2)).toBe(1);
  });

  it("makes a false link only when the habit differs and matters", () => {
    expect(confounded(0.2, 0.2, 2.8)).toBe(1);
    expect(confounded(0.1, 0.3, 1)).toBe(1);
    expect(confounded(0.1, 0.2, 2.8)).toBeCloseTo(1.18 / 1.36, 10);
    expect(leftOver(0.8, 1)).toBe(1);
    expect(leftOver(0.8, 0)).toBeCloseTo(0.8, 10);
  });

  it("weakens a true link as measuring gets worse, and more days help", () => {
    expect(attenuation(1)).toBe(1);
    expect(attenuation(0.25, 3)).toBeCloseTo(0.5, 10);
    expect(seen(2, 0.5)).toBeCloseTo(Math.SQRT2, 10);
    // With that many days, the mean's correlation with the usual amount is what was asked for.
    const days = daysNeeded(0.2, 0.9);
    expect(Math.sqrt(attenuation(0.2, days))).toBeCloseTo(0.9, 10);
  });

  it("flattens every true curve in the simulation, the same way each time", () => {
    for (const shape of ["straight", "threshold", "jcurve"] as const) {
      const well = seenByTenths(shape, 0.95);
      const badly = seenByTenths(shape, 0.15);
      expect(well).toHaveLength(10);
      expect(seenByTenths(shape, 0.15)).toEqual(badly);
      expect(Math.max(...badly) - Math.min(...badly)).toBeLessThan(Math.max(...well) - Math.min(...well));
    }
  });

  it("has survey numbers for every trait and food shown", () => {
    expect(nhanes.n).toBeGreaterThan(6000);
    expect(JSON.stringify(nhanes)).not.toMatch(/NaN|null/);
  });
});

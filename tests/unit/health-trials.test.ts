/**
 * The Health tab's clinical trials (src/lib/health/trials.ts and the
 * standardised results in public/health/trials/, made by scripts/trials.py):
 * the maths of odds ratios and pooling, and the data's shape.
 */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { axisRange } from "@/components/adventure/health/ForestPlot";
import { countedRows, normalQuantile, oddsRatio, pool, ratioText, reported, reportedRows, riskRatio, treatments, type Trial, type TrialsIndex } from "@/lib/health/trials";

const dir = "public/health/trials";

describe("the maths", () => {
  it("works out an odds ratio and its 95% interval from two groups' counts (Woolf)", () => {
    // 10 of 100 on the treatment, 20 of 100 on placebo: odds 10/90 against 20/80.
    const e = oddsRatio([10, 100, 20, 100])!;
    expect(e.est).toBeCloseTo(0.4444, 4);
    expect(e.variance).toBeCloseTo(1 / 10 + 1 / 90 + 1 / 20 + 1 / 80, 10);
    expect(e.lo).toBeCloseTo(0.1964, 3);
    expect(e.hi).toBeCloseTo(1.0057, 3);
    // A zero adds a half to every cell.
    expect(oddsRatio([0, 50, 5, 50])!.est).toBeCloseTo((0.5 * 45.5) / (50.5 * 5.5), 6);
    // Nobody (or everybody) in both groups: nothing to say.
    expect(oddsRatio([0, 50, 0, 60])).toBeNull();
    expect(oddsRatio([50, 50, 60, 60])).toBeNull();
    expect(oddsRatio([5, 0, 1, 10])).toBeNull();
    const rr = riskRatio([10, 100, 20, 100])!;
    expect(rr.rr).toBeCloseTo(0.5, 10);
    expect(rr.rd).toBeCloseTo(-10, 10);
  });

  it("turns a reported ratio and its interval back into a log variance", () => {
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.95)).toBeCloseTo(1.644854, 5);
    const r = reported(0.85, [0.75, 0.96, 95]);
    expect(r.lo).toBeCloseTo(0.75, 1);
    expect(r.hi).toBeCloseTo(0.96, 1);
    expect(r.variance).toBeGreaterThan(0);
    // A 90% interval is widened to a 95% one.
    const r90 = reported(1, [0.8, 1.25, 90]);
    expect(r90.lo).toBeLessThan(0.8);
    expect(r90.hi).toBeGreaterThan(1.25);
    expect(reported(2).variance).toBeUndefined();
  });

  it("pools trials with random effects (DerSimonian–Laird)", () => {
    const a = oddsRatio([10, 100, 20, 100])!;
    const same = pool([a, a])!;
    expect(same.est).toBeCloseTo(a.est, 10);
    expect(same.tau2).toBe(0);
    expect(same.i2).toBe(0);
    expect(same.weights).toEqual([0.5, 0.5]);
    // Two precise trials that disagree: a lot of real difference (I² high), a wide pooled interval, the estimate between them.
    const lo = oddsRatio([100, 1000, 300, 1000])!;
    const hi = oddsRatio([300, 1000, 100, 1000])!;
    const p = pool([lo, hi])!;
    expect(p.i2).toBeGreaterThan(90);
    expect(p.est).toBeGreaterThan(lo.est);
    expect(p.est).toBeLessThan(hi.est);
    expect(p.hi / p.lo).toBeGreaterThan(hi.hi / hi.lo);
    // Fewer than two with a variance: nothing pooled.
    expect(pool([a])).toBeNull();
    expect(pool([a, reported(2)])).toBeNull();
    expect(ratioText(0.4444)).toBe("0.44");
    expect(ratioText(14.83)).toBe("14.8");
    expect(ratioText(0.0123)).toBe("0.012");
    expect(axisRange([{ lo: 0.3, hi: 1.4 }])).toEqual([0.2, 2]);
    expect(axisRange([{ lo: 0.004, hi: 300 }])).toEqual([0.01, 100]);
  });

  it("puts one row a randomised trial on a plot, several doses against one placebo combined", () => {
    const trial = (over: Partial<Trial>): Trial => ({ id: "NCT0", t: "", ph: "3", r: 1, x: 0, mk: 2, pp: "treatment", n: 300, y: 2020, sp: "", sc: "industry", cd: [], iv: [], gn: ["Low dose", "High dose", "Placebo"], e: [], ...over });
    const sae = (g0: number, n: [number, number, number, number]) => ({ o: "Serious adverse events", k: "sae" as const, c: "harm" as const, g: [g0, 2] as [number, number], dr: "x", cmp: "placebo" as const, n });
    const t = trial({ id: "NCT1", e: [sae(0, [5, 100, 6, 100]), sae(1, [7, 100, 6, 100])] });
    const rows = countedRows([t, trial({ id: "NCT2", r: 0, e: t.e }), trial({ id: "NCT3", x: 1, e: t.e })], (e) => e.k === "sae");
    expect(rows).toHaveLength(1);
    expect(rows[0].counts).toEqual([12, 200, 6, 100]);
    expect(rows[0].arms).toBe(2);
    expect(treatments([t])).toEqual([["x", 1, 2020, 2020]]);
    const rep = trial({ id: "NCT4", e: [{ o: "Death", k: "p", c: "death", g: [0, 2], dr: "x", cmp: "placebo", m: "HR", v: 0.8, ci: [0.7, 0.92, 95] }] });
    expect(reportedRows([rep], () => true)[0].est.est).toBe(0.8);
    expect(reportedRows([rep], () => true, "active")).toHaveLength(0);
  });
});

describe("the trials' data", () => {
  const index = JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) as TrialsIndex;
  const load = (id: string) => (JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8")) as { trials: Trial[] }).trials;

  it("has every interventional trial with posted results, sorted into the leading conditions", () => {
    expect(index.source).toBe("ClinicalTrials.gov");
    expect(index.retrieved).toMatch(/^20\d\d-\d\d-\d\d$/);
    expect(index.trials).toBeGreaterThan(70_000);
    expect(index.randomised).toBeGreaterThan(40_000);
    expect(index.effects).toBeGreaterThan(150_000);
    expect(index.areas.length).toBeGreaterThanOrEqual(100);
    expect(readdirSync(dir)).toHaveLength(index.areas.length + 1);
    // The ten biggest causes of lost healthy years in the United States come first.
    expect(index.areas.slice(0, 10).map((a) => a.id)).toEqual(["heart", "stroke", "diabetes", "lung-cancer", "copd", "breast-cancer", "depression", "dementia", "ckd", "back-pain"]);
    for (const a of index.areas) expect(a.trials).toBeGreaterThan(10);
  });

  it("standardises each trial and its effects, saying where every number came from", () => {
    for (const id of ["heart", "depression", "breast-cancer"]) {
      const trials = load(id);
      expect(trials.length).toBe(index.areas.find((a) => a.id === id)!.trials);
      for (const t of trials.slice(0, 200)) {
        expect(t.id).toMatch(/^NCT\d{8}$/);
        expect([1, 0, -1]).toContain(t.r);
        for (const e of t.e) {
          // Counted (four counts, each group's people with it no more than those counted) or reported (a ratio).
          if (e.n) {
            expect(e.n[0]).toBeLessThanOrEqual(e.n[1]);
            expect(e.n[2]).toBeLessThanOrEqual(e.n[3]);
          } else {
            expect(["OR", "RR", "HR", "IRR"]).toContain(e.m);
            expect(e.v).toBeGreaterThan(0);
          }
          expect(["placebo", "none", "active", "unclear"]).toContain(e.cmp);
          expect(t.gn[e.g[0]]).toBeDefined();
          expect(t.gn[e.g[1]]).toBeDefined();
        }
      }
      // Randomised trials first.
      const firstNot = trials.findIndex((t) => t.r !== 1);
      if (firstNot >= 0) expect(trials.slice(firstNot).every((t) => t.r !== 1)).toBe(true);
    }
  });

  it("has SIGNIFY's deaths, ivabradine against placebo, as counted", () => {
    const t = load("heart").find((x) => x.id === "NCT02446990")!;
    expect(t.ac).toBe("SIGNIFY");
    expect(t.r).toBe(1);
    const deaths = t.e.find((e) => /all-cause mortality/i.test(e.o))!;
    expect(deaths.n).toEqual([485, 9550, 458, 9552]);
    expect(deaths.cmp).toBe("placebo");
    expect(deaths.dr).toBe("ivabradine");
    expect(deaths.c).toBe("death");
    const or = oddsRatio(deaths.n!)!;
    expect(or.est).toBeGreaterThan(1);
    expect(or.lo).toBeLessThan(1);
    // Its serious side effects too, from the adverse events every trial reports.
    expect(t.e.some((e) => e.k === "sae" && e.n && e.cmp === "placebo")).toBe(true);
  });
});

/**
 * The Health tab's clinical trials (src/lib/health/trials.ts and the
 * standardised results in public/health/trials/, made by scripts/trials.py):
 * the maths of odds ratios and pooling, and the data's shape.
 */
import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readPacked } from "../packed";
import { axisRange } from "@/components/adventure/health/ForestPlot";
import {
  FAMILIES,
  countedRows,
  mantelHaenszel,
  measuredRows,
  normalQuantile,
  oddsRatio,
  pool,
  poolDifferences,
  randomEffects,
  ratioText,
  remlTau2,
  reported,
  reportedRows,
  riskRatio,
  riskRatioEstimate,
  isTimeToEvent,
  tQuantile,
  treatments,
  valueText,
  type Trial,
  type TrialsIndex,
} from "@/lib/health/trials";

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
    // Posted intervals are never changed: a 90% interval stays exactly as posted, marked as 90%; only its standard error (for
    // pooling) is worked out at that level.
    const r90 = reported(1, [0.8, 1.25, 90]);
    expect([r90.lo, r90.hi, r90.level]).toEqual([0.8, 1.25, 90]);
    expect(Math.sqrt(r90.variance!)).toBeCloseTo(Math.log(1.25 / 0.8) / (2 * 1.644854), 5);
    expect(reported(0.85, [0.75, 0.96, 95])).toMatchObject({ est: 0.85, lo: 0.75, hi: 0.96, level: undefined });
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
  const index = readPacked<TrialsIndex>(`${dir}/index.json`);
  const load = (id: string) => readPacked<{ trials: Trial[] }>(`${dir}/${id}.json`).trials;

  it("has every interventional trial with posted results, sorted into the leading conditions", () => {
    expect(index.source).toBe("ClinicalTrials.gov");
    expect(index.retrieved).toMatch(/^20\d\d-\d\d-\d\d$/);
    expect(index.trials).toBeGreaterThan(70_000);
    expect(index.randomised).toBeGreaterThan(40_000);
    // Trials run only in China are left out, and counted on screen.
    expect(index.leftOutChina).toBeGreaterThan(1_000);
    expect(index.trials + index.leftOutChina).toBe(76_772);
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
          // Counted (four counts, each group's people with it no more than those counted), measured (each group's value and
          // people), or reported (a ratio).
          if (e.n) {
            expect(e.n[0]).toBeLessThanOrEqual(e.n[1]);
            expect(e.n[2]).toBeLessThanOrEqual(e.n[3]);
          } else if (e.mv) {
            expect(e.mv).toHaveLength(2);
            expect(e.nn![0]).toBeGreaterThan(0);
            expect(["mean", "ls", "median"]).toContain(e.pt);
            if (e.md) expect(e.md[1]).toBeLessThanOrEqual(e.md[2]);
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

describe("measured outcomes (a mean a group, not people counted)", () => {
  const trial = (e: Trial["e"]): Trial => ({ id: "NCT1", t: "", ph: "3", r: 1, x: 0, mk: 2, pp: "treatment", n: 300, y: 2020, sp: "", sc: "industry", cd: [], iv: [], gn: ["Low", "High", "Placebo"], e });
  const hba1c = (g0: number, mv: [number, number], over: Partial<Trial["e"][number]> = {}) => ({
    o: "Change in HbA1c",
    k: "p" as const,
    c: "event" as const,
    g: [g0, 2] as [number, number],
    dr: "x",
    cmp: "placebo" as const,
    pt: "ls" as const,
    u: "%",
    ch: 1 as const,
    mv,
    se: [0.1, 0.1] as [number, number],
    nn: [100, 100] as [number, number],
    f: "hba1c",
    ...over,
  });

  it("takes the trial's own difference for one treatment group, and works one out from the groups' errors otherwise", () => {
    const one = measuredRows([trial([hba1c(0, [-1.2, -0.3], { md: [-0.85, -1.1, -0.6] })])], () => true);
    expect(one).toHaveLength(1);
    expect(one[0]).toMatchObject({ treated: -1.2, compared: -0.3, diff: -0.85, lo: -1.1, hi: -0.6, from: "trial", arms: 1 });
    // Posted as comparison minus treatment, at 90%: shown exactly as posted; turned round only for pooling.
    const back = measuredRows([trial([hba1c(0, [-1.2, -0.3], { md: [0.85, 0.65, 1.05], mdr: 1, mdl: 90 })])], () => true)[0];
    expect(back.posted).toEqual({ d: 0.85, lo: 0.65, hi: 1.05, level: 90, reversed: true });
    expect(back.diff).toBe(-0.85);
    expect(back.variance).toBeCloseTo(((1.05 - 0.65) / (2 * 1.644854)) ** 2, 6);
    const own = measuredRows([trial([hba1c(0, [-1.2, -0.3])])], () => true)[0];
    expect(own.diff).toBeCloseTo(-0.9, 9);
    expect(own.from).toBe("groups");
    expect(own.hi! - own.lo!).toBeCloseTo(2 * 1.959964 * Math.sqrt(0.02), 6);
    // Two doses against one placebo: combined (weighted by people), so the placebo group counts once.
    const two = measuredRows([trial([hba1c(0, [-1, -0.2], { nn: [100, 80] }), hba1c(1, [-1.6, -0.2], { nn: [300, 80] })])], () => true);
    expect(two).toHaveLength(1);
    expect(two[0].treated).toBeCloseTo(-1.45, 9);
    expect(two[0].people).toEqual([400, 80]);
    expect(two[0].arms).toBe(2);
    // Medians: shown, but no interval, so not pooled.
    expect(measuredRows([trial([hba1c(0, [-1, -0.2], { pt: "median", se: undefined })])], () => true)[0].from).toBe("none");
    // Not randomised, or crossover: left out.
    expect(measuredRows([{ ...trial([hba1c(0, [-1, 0])]), r: 0 }], () => true)).toHaveLength(0);
  });

  it("pools mean differences, where no difference is 0", () => {
    const p = poolDifferences([
      { diff: -1, variance: 0.01 },
      { diff: -1, variance: 0.04 },
    ])!;
    expect(p.est).toBeCloseTo(-1, 9);
    expect(p.i2).toBe(0);
    expect(p.hi).toBeLessThan(0);
    expect(poolDifferences([{ diff: -1, variance: 0.01 }])).toBeNull();
    expect(valueText(-1.234)).toBe("−1.23");
    expect(valueText(12.34)).toBe("12.3");
  });

  it("has the diabetes trials' HbA1c: semaglutide lowers it against placebo, by about 1–1.5 points pooled", () => {
    const trials = readPacked<{ trials: Trial[] }>("public/health/trials/diabetes.json").trials;
    // Trials that posted HbA1c in mmol/mol keep their own unit (never converted) and are charted apart.
    const rows = measuredRows(trials, (e) => e.dr === "semaglutide" && e.f === "hba1c" && !e.fx && e.ch === 1 && e.k === "p");
    const mmol = measuredRows(trials, (e) => e.f === "hba1c" && !!e.fx && e.k === "p");
    expect(mmol.length).toBeGreaterThan(0);
    for (const r of mmol) expect(r.effect.u!.toLowerCase()).toContain("mmol");
    expect(rows.length).toBeGreaterThan(5);
    const p = poolDifferences(rows)!;
    expect(p.est).toBeLessThan(-0.8);
    expect(p.est).toBeGreaterThan(-2);
    expect(p.hi).toBeLessThan(0);
    expect(FAMILIES.hba1c.better).toBe("lower");
    // The percentage-point trials' changes are a few points.
    for (const r of rows) expect(Math.abs(r.treated)).toBeLessThan(5);
  });
});

describe("pooling methods, checked against independent implementations (scipy, statsmodels)", () => {
  // BCG vaccine trials (Colditz 1994; metafor's dat.bcg), log risk ratios: REML τ² 0.3132 and μ −0.7145, as metafor gives.
  const ys = [-0.88931133392, -1.585388657201, -1.3480731483, -1.441551190021, -0.217547322211, -0.786115585819, -1.620898223598, 0.011952333524, -0.469417648738, -1.371344803473, -0.339358828338, 0.445913400571, -0.017313948217];
  const vs = [0.325584765004, 0.194581121398, 0.415367965368, 0.020010031902, 0.05121017217, 0.006905618456, 0.223017247572, 0.003961579298, 0.056434210463, 0.073024793613, 0.012412213972, 0.5325058452, 0.071404659684];

  it("has Student's t quantiles", () => {
    expect(tQuantile(0.975, 1)).toBeCloseTo(12.706204736, 6);
    expect(tQuantile(0.975, 2)).toBeCloseTo(4.302652730, 6);
    expect(tQuantile(0.975, 3)).toBeCloseTo(3.182446305, 6);
    expect(tQuantile(0.975, 5)).toBeCloseTo(2.570581836, 6);
    expect(tQuantile(0.975, 10)).toBeCloseTo(2.228138852, 6);
    expect(tQuantile(0.975, 30)).toBeCloseTo(2.042272456, 6);
    expect(tQuantile(0.975, 100)).toBeCloseTo(1.983971519, 6);
  });

  it("estimates τ² by REML, the interval by Hartung–Knapp–Sidik–Jonkman, and a prediction interval", () => {
    expect(remlTau2(ys, vs)).toBeCloseTo(0.3132432611, 6);
    const re = randomEffects(ys, vs)!;
    expect(re.mu).toBeCloseTo(-0.7145323424, 6);
    expect(re.lo).toBeCloseTo(-1.1084437141, 5);
    expect(re.hi).toBeCloseTo(-0.3206209708, 5);
    expect(re.pi![0]).toBeCloseTo(-2.0090576563, 5);
    expect(re.pi![1]).toBeCloseTo(0.5799929714, 5);
    expect(re.i2).toBeCloseTo(92.11734685, 4);
    expect(re.method).toBe("hksj");
    // Two trials: the standard interval (HKSJ's single degree of freedom would make it uselessly wide), and no prediction interval.
    const two = randomEffects(ys.slice(0, 2), vs.slice(0, 2))!;
    expect(two.method).toBe("wald");
    expect(two.pi).toBeUndefined();
    // Identical trials: τ² 0, and an interval no narrower than the standard one.
    const same = randomEffects([0.1, 0.1, 0.1], [0.01, 0.01, 0.01])!;
    expect(same.tau2).toBe(0);
    expect(same.hi - same.lo).toBeGreaterThanOrEqual(2 * 1.959964 * Math.sqrt(0.01 / 3) - 1e-12);
  });

  it("pools sparse counts by Mantel–Haenszel without adding ½ to empty cells (Robins–Breslow–Greenland interval)", () => {
    const mh = mantelHaenszel([[3, 120, 1, 118], [0, 200, 2, 100], [5, 400, 9, 390], [0, 50, 0, 52], [12, 1000, 20, 1010]])!;
    expect(mh.est).toBeCloseTo(0.6063856195, 8);
    expect(mh.lo).toBeCloseTo(0.3464651060, 8);
    expect(mh.hi).toBeCloseTo(1.0613002960, 8);
    // The trial with no events in either group adds nothing.
    expect(mh.k).toBe(4);
    expect(mh.none).toBe(1);
    expect(mantelHaenszel([[0, 100, 0, 100]])).toBeNull();
  });
});

describe("risk ratios for counted main results, and timed outcomes left to hazard ratios", () => {
  it("works out a risk ratio and Katz's interval from the counts", () => {
    const r = riskRatioEstimate([10, 100, 20, 100])!;
    expect(r.est).toBeCloseTo(0.5, 12);
    const se = Math.sqrt(1 / 10 - 1 / 100 + 1 / 20 - 1 / 100);
    expect(r.lo).toBeCloseTo(0.5 * Math.exp(-1.959964 * se), 9);
    expect(r.hi).toBeCloseTo(0.5 * Math.exp(1.959964 * se), 9);
    expect(riskRatioEstimate([0, 50, 0, 50])).toBeNull();
    expect(riskRatioEstimate([0, 50, 3, 50])!.est).toBeCloseTo(0.5 / 51 / (3.5 / 51), 12);
  });

  it("knows an outcome timed to an event", () => {
    expect(isTimeToEvent("Time to First Occurrence of a MACE")).toBe(true);
    expect(isTimeToEvent("Number of Participants From Randomization to First Occurrence of a Kidney Event")).toBe(true);
    expect(isTimeToEvent("Number of Participants With HbA1c < 7%")).toBe(false);
  });
});

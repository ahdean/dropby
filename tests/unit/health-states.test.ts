/**
 * The burden of disease by state (src/lib/health/burden.ts, with public/health/states.json made by
 * scripts/health-baselines.py): each state's deaths by cause (NCHS Stats of the States, 2019), cancer deaths by site and sex
 * (U.S. Cancer Statistics) and long-term conditions (BRFSS 2019), applied to WHO's US burden.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { stateRatios, stateTotals, usBurden, type Burden, type StateData } from "@/lib/health/burden";

const b = JSON.parse(readFileSync("public/health/burden.json", "utf8")) as Burden;
const d = JSON.parse(readFileSync("public/health/states.json", "utf8")) as StateData;
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);

describe("the states' data", () => {
  it("has the 50 states and DC: 16 causes of death, 25 cancer sites, 8 long-term conditions", () => {
    expect(d.states).toHaveLength(51);
    expect(d.states).toContain("District of Columbia");
    expect(Object.keys(d.deaths)).toHaveLength(16);
    expect(Object.keys(d.cancers.ratios).length).toBeGreaterThanOrEqual(24);
    expect(Object.keys(d.illness).sort()).toEqual(["arthritis", "asthma", "chd", "copd", "depression", "diabetes", "kidney", "stroke"]);
    for (const key of Object.keys(d.deaths)) expect(Object.keys(d.deaths[key]).length).toBeGreaterThanOrEqual(45);
  });

  it("makes the country's rates the states' population-weighted average, close to NCHS's own for 2019", () => {
    // NCHS, Deaths: final data for 2019: heart disease 161.5, drug overdoses 21.6, infant deaths 5.58 per 1,000 births.
    expect(d.us["heart-disease"]).toBeGreaterThan(161.5 * 0.97);
    expect(d.us["heart-disease"]).toBeLessThan(161.5 * 1.03);
    expect(d.us["drug-overdose"]).toBeGreaterThan(21.6 * 0.95);
    expect(d.us["drug-overdose"]).toBeLessThan(21.6 * 1.05);
    expect(d.us["infant-mortality"]).toBeCloseTo(5.58, 0);
  });

  it("has sensible ratios: West Virginia's overdose deaths over twice the country's, Hawaii's heart disease below", () => {
    expect(d.deaths["drug-overdose"]["West Virginia"]).toBeGreaterThan(2);
    expect(d.deaths["heart-disease"].Hawaii).toBeLessThan(1);
    const all = (group: Record<string, Record<string, number>>) => Object.values(group).flatMap((byState) => Object.values(byState));
    expect(Math.min(...all(d.deaths))).toBeGreaterThan(0.1);
    expect(Math.max(...all(d.deaths))).toBeLessThan(6);
    expect(Math.min(...all(d.illness))).toBeGreaterThan(0.3);
    expect(Math.max(...all(d.illness))).toBeLessThan(3);
  });
});

describe("a state's burden", () => {
  it("takes each cause's deaths and illness from the right state figures", () => {
    const ihd = stateRatios(d, "Mississippi", 1130, "F");
    expect(ihd.yll).toBe(d.deaths["heart-disease"].Mississippi);
    expect(ihd.yld).toBe(d.illness.chd.Mississippi);
    const lung = stateRatios(d, "Kentucky", 680, "M");
    expect(lung.yll).toBe(d.cancers.ratios["Lung and Bronchus"].Kentucky.M);
    expect(lung.deathsFrom).toMatch(/lung/);
    expect(stateRatios(d, "Utah", 1380, "F")).toEqual({ yll: 1, yld: 1, deathsFrom: null, illnessFrom: null });
    expect(stateRatios(d, "Ohio", 871, "M").illnessFrom).toMatch(/stand-in/);
  });

  it("keeps causes with no state figures at the country's, and adds up", () => {
    const us = usBurden(b);
    const wv = usBurden(b, "all", "all", { data: d, state: "West Virginia" });
    const back = (rows: typeof us) => rows.find((r) => r.cause.code === 1380)!;
    expect(back(wv).daly).toBeCloseTo(back(us).daly, 6);
    for (const r of wv) expect(r.daly).toBeCloseTo(r.yll + r.yld, 6);
    expect(wv.find((r) => r.cause.code === 871)!.daly).toBeGreaterThan(2 * us.find((r) => r.cause.code === 871)!.daly);
  });

  it("ranks the states: West Virginia and the Deep South worst, Hawaii, New York, Minnesota and California best; around the country's on average", () => {
    const totals = stateTotals(b, d);
    expect(totals).toHaveLength(51);
    for (let i = 1; i < totals.length; i++) expect(totals[i - 1].daly).toBeGreaterThanOrEqual(totals[i].daly);
    const top = totals.slice(0, 6).map((t) => t.state);
    const bottom = totals.slice(-6).map((t) => t.state);
    expect(top).toContain("West Virginia");
    expect(top).toContain("Mississippi");
    for (const s of ["Hawaii", "New York", "Minnesota", "California"]) expect(bottom).toContain(s);
    const usTotal = sum(usBurden(b).map((r) => r.daly));
    const mean = sum(totals.map((t) => t.daly)) / totals.length;
    expect(mean / usTotal).toBeGreaterThan(0.95);
    expect(mean / usTotal).toBeLessThan(1.08);
    // Men and women, and one age group, work too.
    expect(stateTotals(b, d, "M", 2)[0].daly).toBeGreaterThan(stateTotals(b, d, "M", 2)[50].daly);
  });
});

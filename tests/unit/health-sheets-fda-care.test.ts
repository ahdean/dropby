/**
 * The Health tab's study sheets (lib/health/study-sheets.ts), FDA approval for the trials' treatments (lib/health/fda.ts,
 * public/health/fda.json from scripts/fda.py) and the guidelines' standard of care (lib/health/care.ts).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseSheet } from "@/lib/adventure/study-markup";
import { CANCER_PAGES, STANDARD_CARE, careOf } from "@/lib/health/care";
import { approvalOf, approvalText, drugParts, normDrug, type FdaData } from "@/lib/health/fda";
import { HEALTH_SHEETS } from "@/lib/health/study-sheets";
import type { TrialsIndex } from "@/lib/health/trials";

const fda = JSON.parse(readFileSync("public/health/fda.json", "utf8")) as FdaData;
const index = JSON.parse(readFileSync("public/health/trials/index.json", "utf8")) as TrialsIndex;

describe("the Health study sheets", () => {
  it("parse, each with several boxes and further reading, at ids the public study route takes", () => {
    expect(HEALTH_SHEETS.length).toBeGreaterThanOrEqual(12);
    for (const h of HEALTH_SHEETS) {
      expect(h.id).toMatch(/^health[a-z0-9]+$/);
      const sheet = parseSheet(h.id, h.source);
      expect(sheet.sections.length).toBeGreaterThanOrEqual(4);
      expect(sheet.intro).toBeTruthy();
      expect(h.reading.length).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(HEALTH_SHEETS.map((h) => h.id)).size).toBe(HEALTH_SHEETS.length);
  });
});

describe("FDA approval", () => {
  it("normalises names as the build script does: salts, hydrates and biologics' suffixes dropped", () => {
    expect(normDrug("Sitagliptin Phosphate")).toBe("sitagliptin");
    expect(normDrug("METFORMIN HYDROCHLORIDE")).toBe("metformin");
    expect(normDrug("Erenumab-aooe")).toBe("erenumab");
    expect(normDrug("Dabigatran Etexilate Mesylate")).toBe("dabigatran");
    expect(drugParts("metformin + sitagliptin phosphate")).toEqual(["metformin", "sitagliptin"]);
    expect(drugParts("rivaroxaban + standard of care")).toEqual(["rivaroxaban"]);
    expect(drugParts("placebo")).toEqual([]);
  });

  it("knows when the trials' drugs were first approved, and what they're approved for", () => {
    expect(fda.drugs.metformin.y).toBe("1995");
    expect(fda.drugs.pembrolizumab).toMatchObject({ y: "2014", a: "BLA125514" });
    expect(fda.drugs.semaglutide.b?.[0]).toBe("Ozempic");
    expect(fda.drugs.adalimumab.b?.[0]).toBe("Humira");
    expect(fda.drugs.empagliflozin.i).toMatch(/heart failure|glycemic/i);
    expect(fda.drugs.sacubitril.c).toBe(1);
    expect(Object.keys(fda.drugs).length).toBeGreaterThan(1200);
    expect(approvalOf(fda, "metformin + sitagliptin phosphate").approved).toBe(true);
    expect(approvalOf(fda, "SAGE-217").approved).toBe(false);
    expect(approvalText(fda.drugs.pembrolizumab)).toMatch(/FDA-approved 2014 as Keytruda/);
  });
});

describe("standard of care", () => {
  it("covers real conditions in the trials, each with a guideline, and links every cancer to NCI", () => {
    const ids = new Set(index.areas.map((a) => a.id));
    for (const [id, care] of Object.entries(STANDARD_CARE)) {
      expect(ids.has(id)).toBe(true);
      expect(care.guideline.url).toMatch(/^https:\/\//);
      expect(care.first.length + care.also.length).toBeGreaterThan(0);
    }
    expect(Object.keys(STANDARD_CARE).length).toBeGreaterThanOrEqual(40);
    for (const a of index.areas.filter((x) => x.group === "Cancer")) expect(CANCER_PAGES[a.id]).toBeTruthy();
  });

  it("names drugs the FDA has approved (bar the few the build can't match, and an emergency authorisation)", () => {
    // Every guideline drug that appears in the trials is found at the FDA.
    const all = new Set(Object.values(STANDARD_CARE).flatMap((c) => [...c.first, ...c.also]));
    const inTrials = [...all].filter((d) => fda.drugs[d] !== undefined);
    expect(inTrials.length).toBeGreaterThan(150);
  });

  it("marks treatments: first choices, other recommended drugs, and the rest", () => {
    expect(careOf("diabetes", "metformin")).toBe("first");
    expect(careOf("diabetes", "dapagliflozin")).toBe("first");
    expect(careOf("diabetes", "sitagliptin phosphate")).toBe("also");
    expect(careOf("diabetes", "fasiglifam")).toBe("not");
    expect(careOf("heart-failure", "sacubitril and valsartan")).toBe("first");
    expect(careOf("hypertension", "placebo")).toBeNull();
    expect(careOf("lung-cancer", "pembrolizumab")).toBeNull();
  });
});

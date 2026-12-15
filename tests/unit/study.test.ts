import { describe, expect, it } from "vitest";
import { DECKS } from "@/lib/adventure/wisdom";
import { STUDY_SHEETS } from "@/lib/adventure/study-sheets";
import { SHEET_DECKS, accentFor, sheetFor } from "@/lib/adventure/study";
import { compile, parseSheet, studyUrl } from "@/lib/adventure/study-markup";
import { parseFormula } from "@/components/study/Formula";

describe("study sheets", () => {
  it("has a sheet for every deck, and every sheet reads cleanly", () => {
    expect(SHEET_DECKS).toHaveLength(DECKS.length);
    for (const d of DECKS) {
      const sheet = sheetFor(d.id);
      expect(sheet, d.id).not.toBeNull();
      const items = sheet!.sections.reduce((n, s) => n + s.items.length, 0);
      expect(sheet!.sections.length, d.id).toBeGreaterThanOrEqual(3);
      expect(items, d.id).toBeGreaterThanOrEqual(5);
      for (const s of sheet!.sections) expect(s.items.length, `${d.id}: ${s.title}`).toBeGreaterThan(0);
    }
  });

  it("covers the answers to its deck's questions", () => {
    // A rough check: most answers' words (or the answer itself) appear on the deck's sheet.
    const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[⟦⟧*{}_^\\]/g, "");
    let found = 0;
    let total = 0;
    for (const d of DECKS) {
      const text = norm(STUDY_SHEETS[d.id]!);
      for (const c of d.cards) {
        total++;
        const words = norm(c.answer)
          .split(/[^a-z0-9α-ω]+/)
          .filter((w) => w.length >= 4);
        const hit = words.length ? words.filter((w) => text.includes(w.length >= 6 ? w.slice(0, -2) : w)).length / words.length >= 0.6 : text.includes(norm(c.answer).trim());
        if (hit) found++;
      }
    }
    expect(found / total).toBeGreaterThan(0.8);
  });

  it("draws every plot", () => {
    for (const d of DECKS)
      for (const s of sheetFor(d.id)!.sections)
        for (const item of s.items) {
          if (item.kind !== "plot") continue;
          for (const curve of item.curves) {
            const f = compile(curve);
            const ys = Array.from({ length: 50 }, (_, i) => f(item.x[0] + ((item.x[1] - item.x[0]) * i) / 49));
            expect(ys.some(Number.isFinite), `${d.id}: ${curve}`).toBe(true);
          }
        }
  });

  it("reads the markup's pieces", () => {
    const sheet = parseSheet("gk1", "# A line under the title\n## Box\nf: x^2 | a note\nt: Term :: what it is\n- a point\n> a tip\n| A | B\n| ln|x| + C | |\nline: 1066 Hastings; 1215 Magna Carta\nbars: one 1; two 2\nkeys: C E G\nvenn: A; B; a; both; b\nsome text");
    expect(sheet.intro).toBe("A line under the title");
    expect(sheet.sections[0].items.map((i) => i.kind)).toEqual(["formula", "term", "bullet", "tip", "table", "timeline", "bars", "keys", "venn", "text"]);
    const table = sheet.sections[0].items[4];
    expect(table.kind === "table" && table.rows).toEqual([
      ["A", "B"],
      ["ln|x| + C", ""],
    ]);
    expect(() => parseSheet("gk1", "## Box\npic: nothing")).toThrow(/no picture/);
    expect(() => parseSheet("gk1", "## Box\nplot: wobble(x)")).toThrow(/can't read the curve/);
  });

  it("works out plot expressions", () => {
    expect(compile("2x + 1")(3)).toBe(7);
    expect(compile("x^2 - 3x")(4)).toBe(4);
    expect(compile("3(x+1)")(1)).toBe(6);
    expect(compile("sin(pi/2)")(0)).toBeCloseTo(1);
    expect(compile("-x^2")(3)).toBe(-9);
    expect(compile("exp(-x)")(0)).toBe(1);
  });

  it("sets formulas: powers, fractions, roots and matrices", () => {
    expect(parseFormula("x^2")).toEqual(["x", { sup: ["2"] }]);
    expect(parseFormula("{a // b}")).toEqual([{ frac: [["a"], ["b"]] }]);
    expect(parseFormula("∫_a^b")).toEqual(["∫", { both: [["b"], ["a"]] }]);
    expect(parseFormula("√{x + 1}")).toEqual([{ sqrt: ["x + 1"] }]);
    expect(parseFormula("[[1, 2; 3, 4]]")).toEqual([{ matrix: [[["1"], ["2"]], [["3"], ["4"]]] }]);
    expect(parseFormula("\\{1, 2\\}")).toEqual(["{1, 2}"]);
  });

  it("gives every topic a colour, and every deck a page", () => {
    expect(accentFor("calculus")[0]).toMatch(/^#/);
    expect(studyUrl("calculus2")).toBe("/study/calculus2");
    for (const d of DECKS) expect(/^\/study\/[a-z0-9]+$/.test(studyUrl(d.id)), d.id).toBe(true);
  });
});

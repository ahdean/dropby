/**
 * The owl's and the alpaca's questions (src/lib/personality): the question
 * banks, the alignment chart, the four letters, the Enneagram, and which
 * question comes next.
 */
import { describe, expect, it } from "vitest";
import { ENNEA_ANSWERS, ENNEA_STATEMENTS, OWL_QUESTIONS, TYPE_QUESTIONS } from "@/lib/personality/questions";
import { ALIGNMENT_BLURBS, AXES, ENNEA_NAMES, TYPE_BLURBS, alignment, cleanAnswers, enneagram, fourLetters, neighbours, nextAlpacaQuestion, nextOwlQuestion, noAnswers, progress, type Answers } from "@/lib/personality/score";

const unique = (ids: string[]) => new Set(ids).size === ids.length;
/** A seeded random, so "random" picks are the same every run. */
const seeded = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

describe("the question banks", () => {
  it("have unique ids, and every answer leans somewhere sensible", () => {
    expect(OWL_QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(unique([...OWL_QUESTIONS.map((q) => q.id), ...TYPE_QUESTIONS.map((q) => q.id), ...ENNEA_STATEMENTS.map((s) => s.id)])).toBe(true);
    for (const q of OWL_QUESTIONS) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
      for (const o of q.options) {
        expect(Math.abs(o.law), q.id).toBeLessThanOrEqual(1);
        expect(Math.abs(o.good), q.id).toBeLessThanOrEqual(1);
      }
    }
    // The owl's answers can lead anywhere on the chart.
    const leans = OWL_QUESTIONS.flatMap((q) => q.options);
    expect(leans.some((o) => o.law === 1) && leans.some((o) => o.law === -1) && leans.some((o) => o.good === 1) && leans.some((o) => o.good === -1)).toBe(true);
  });

  it("ask the same number of questions on each pair of letters, and of each Enneagram type, both ways round", () => {
    for (const { axis, letters } of AXES) {
      const qs = TYPE_QUESTIONS.filter((q) => q.axis === axis);
      expect(qs.length, axis).toBe(8);
      for (const q of qs) expect(q.options.map((o) => o.letter).sort(), q.id).toEqual([...letters].sort());
    }
    for (let t = 1; t <= 9; t++) expect(ENNEA_STATEMENTS.filter((s) => s.type === t).length).toBe(4);
    expect(Object.keys(TYPE_BLURBS)).toHaveLength(16);
    expect(Object.keys(ALIGNMENT_BLURBS)).toHaveLength(9);
    expect(Object.keys(ENNEA_NAMES)).toHaveLength(9);
  });
});

describe("the alignment chart", () => {
  it("averages the answers' leanings into one of nine places", () => {
    expect(alignment(noAnswers())).toMatchObject({ name: "True Neutral", count: 0 });
    const lawfulGood: Answers = { ...noAnswers(), owl: { door: 1, robin: 1, promise: 0 } }; // law 1,1,1; good 1,0.5,0.5
    expect(alignment(lawfulGood)).toMatchObject({ order: "Lawful", morals: "Good", name: "Lawful Good", count: 3 });
    const chaoticEvil: Answers = { ...noAnswers(), owl: { ring: 3, revenge: 2, orchard: 2 } };
    expect(alignment(chaoticEvil).name).toBe("Chaotic Evil");
    const chaoticNeutral: Answers = { ...noAnswers(), owl: { fate: 1, goodlife: 1 } };
    expect(alignment(chaoticNeutral).name).toBe("Chaotic Neutral");
    const a = alignment(lawfulGood);
    expect(a.law).toBeCloseTo(1);
    expect(a.good).toBeCloseTo(2 / 3);
  });
});

describe("the four letters", () => {
  it("take the letter most answers lean to on each pair, with a ? until a pair has an answer", () => {
    expect(fourLetters(noAnswers()).type).toBe("????");
    const a: Answers = { ...noAnswers(), type: { "ei-week": 0, "ei-party": 0, "ei-idea": 1, "sn-trust": 1, "tf-problem": 1, "jp-room": 1 } };
    const f = fourLetters(a);
    expect(f.type).toBe("ENFP");
    expect(f.axes.EI.first).toBeCloseTo(2 / 3);
    expect(f.count).toBe(6);
    // A tie goes to the second letter.
    expect(fourLetters({ ...noAnswers(), type: { "ei-week": 0, "ei-party": 1 } }).type[0]).toBe("I");
  });
});

describe("the Enneagram", () => {
  it("finds the strongest type and its wing (the stronger neighbour, 9 and 1 being neighbours)", () => {
    expect(enneagram(noAnswers()).type).toBeNull();
    expect(neighbours(1)).toEqual([9, 2]);
    expect(neighbours(9)).toEqual([8, 1]);
    const a: Answers = { ...noAnswers(), ennea: { "7-forward": 0, "7-new": 0, "8-straight": 1, "6-loyal": 2, "1-hard": 2 } };
    const e = enneagram(a);
    expect(e.type).toBe(7);
    expect(e.wing).toBe(8);
    expect(e.scores[7]).toBeCloseTo(1);
    expect(e.scores[6]).toBe(0);
    expect(ENNEA_ANSWERS.map((x) => x.weight)).toEqual([2, 1, 0]);
    // Between equal shares, more answers behind it wins.
    expect(enneagram({ ...noAnswers(), ennea: { "1-hard": 0, "4-deep": 0, "4-myself": 0 } }).type).toBe(4);
  });
});

describe("what comes next", () => {
  it("the owl asks each question once, in a random order", () => {
    const a = noAnswers();
    const seen = new Set<string>();
    const rand = seeded(3);
    for (let i = 0; i < OWL_QUESTIONS.length; i++) {
      const q = nextOwlQuestion(a, rand)!;
      expect(seen.has(q.id)).toBe(false);
      seen.add(q.id);
      a.owl[q.id] = 0;
    }
    expect(nextOwlQuestion(a)).toBeNull();
  });

  it("the alpaca fills in every part evenly: both sets, every pair of letters and every type", () => {
    const a = noAnswers();
    const rand = seeded(7);
    for (let i = 0; i < 26; i++) {
      const next = nextAlpacaQuestion(a, rand)!;
      if (next.kind === "type") a.type[next.q.id] = 0;
      else a.ennea[next.q.id] = 1;
    }
    const f = fourLetters(a);
    for (const { axis } of AXES) expect(f.axes[axis].count).toBeGreaterThanOrEqual(1);
    expect(enneagram(a).count).toBeGreaterThanOrEqual(9);
    for (let t = 1; t <= 9; t++) expect(ENNEA_STATEMENTS.some((s) => s.type === t && a.ennea[s.id] !== undefined), `type ${t}`).toBe(true);
    // To the end, then nothing more to ask.
    for (let i = 0; i < 100; i++) {
      const next = nextAlpacaQuestion(a, rand);
      if (!next) break;
      if (next.kind === "type") a.type[next.q.id] = 1;
      else a.ennea[next.q.id] = 2;
    }
    expect(nextAlpacaQuestion(a)).toBeNull();
    expect(progress(a).alpaca).toEqual({ done: TYPE_QUESTIONS.length + ENNEA_STATEMENTS.length, of: TYPE_QUESTIONS.length + ENNEA_STATEMENTS.length });
  });

  it("keeps stored answers tidy: unknown questions and impossible answers are dropped", () => {
    expect(cleanAnswers({ owl: { trolley: 1, nope: 0, robin: 9 }, type: { "ei-week": 1, "ei-party": 2 }, ennea: { "7-new": 2, "7-bored": "lots" } })).toEqual({ owl: { trolley: 1 }, type: { "ei-week": 1 }, ennea: { "7-new": 2 } });
    expect(cleanAnswers(null)).toEqual(noAnswers());
  });
});

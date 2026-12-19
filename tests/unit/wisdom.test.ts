/**
 * Wisdom Cards (src/lib/adventure/wisdom.ts): the topics, their three levels
 * of deck and the tree they make,
 * dealing a round, and saving a round through the training move.
 */
import { describe, expect, it } from "vitest";
import { randomFrom } from "@/lib/adventure/arena";
import { applyAction, initialState } from "@/lib/adventure/state";
import { DECKS, MASTERY, ROUND, TOPICS, choices, dealRound, deck, discovered, mastered, nextDeck, readMore, roundScore, topic, topicOf, topicTree, whyLocked, type DeckBests } from "@/lib/adventure/wisdom";
import { COURSES, coursesFor } from "@/lib/adventure/wisdom-courses";
import { CARD_PICS, PIC_IDS } from "@/lib/adventure/wisdom-pics";
import { CARD_MORE } from "@/lib/adventure/wisdom-more";
import { CARD_WHY } from "@/lib/adventure/wisdom-why";

const A = "player-a";
const B = "player-b";

describe("the decks", () => {
  it("are topics, each with three levels, growing from general knowledge out to ever more specialist ones", () => {
    expect(TOPICS).toHaveLength(56);
    expect(DECKS).toHaveLength(168);
    expect(TOPICS.slice(0, 4).map((t) => t.id)).toEqual(["gk", "maths", "science", "geography"]);
    for (const t of TOPICS) {
      expect(t.decks.map((d) => d.level), t.id).toEqual([1, 2, 3]);
      expect(t.decks.map((d) => d.name), t.id).toEqual([`${t.name} I`, `${t.name} II`, `${t.name} III`]);
      expect(t.decks.map((d) => topicOf(d.id)), t.id).toEqual([t.id, t.id, t.id]);
      expect(topic(t.id)).toBe(t);
      // Level I needs what the topic needs; each level after that needs the one before.
      expect(t.decks[0].needs).toEqual(t.needs);
      expect(t.decks[1].needs).toEqual([t.decks[0].id]);
      expect(t.decks[2].needs).toEqual([t.decks[1].id]);
      // A topic sits one column past the furthest topic it grows from.
      if (t.id !== "gk") expect(t.tier, t.id).toBe(Math.max(...t.needs.map((n) => topic(topicOf(n)).tier)) + 1);
      for (const d of t.decks) {
        expect(d.tier).toBe(t.tier);
        // Harder levels are worth half a column more each.
        expect(d.worth, d.id).toBe(t.tier + (d.level - 1) / 2);
        expect(d.cards.length, d.id).toBeGreaterThanOrEqual(d.level === 1 ? 16 : 12);
        // The new levels all link to a page to read more.
        if (d.level > 1 && t.id !== "gk") for (const c of d.cards) expect(c.look, c.id).toBeTruthy();
      }
    }
    expect(deck("gk1").id).toBe("gk1");
    expect(deck("maths").name).toBe("Maths I");
    expect(deck("calculus3").name).toBe("Calculus III");
    // General Knowledge III opens every first branch.
    expect(TOPICS.filter((t) => t.needs.includes("gk3")).map((t) => t.id)).toEqual(["maths", "science", "geography", "history", "philosophy", "novels", "film", "music", "art"]);
    expect(topic("physics").needs.sort()).toEqual(["maths", "science"]);
    expect(topic("worldlit").needs.sort()).toEqual(["drama", "poetry"]);
    // The more advanced topics need a level II.
    expect(topic("calculus").needs).toEqual(["algebra2"]);
    expect(topic("linalg").needs.sort()).toEqual(["algebra2", "geometry"]);
    expect(topic("organic").needs).toEqual(["chemistry2"]);
    expect(topic("ml").needs.sort()).toEqual(["calculus2", "probability2"]);
    expect(topic("llms").needs).toEqual(["ml2"]);
    expect(topic("quantum").needs).toEqual(["modern2"]);
    expect(topic("cosmology").needs.sort()).toEqual(["modern2", "space2"]);
    expect(topic("pharmacology").needs.sort()).toEqual(["biochem2", "physiology2"]);
    // Six columns deep, Language Models III at the top worth 7.
    expect(Math.max(...TOPICS.map((t) => t.tier))).toBe(6);
    expect(deck("gk1").worth).toBe(1);
    expect(deck("gk3").worth).toBe(2);
    expect(deck("llms3").worth).toBe(7);
  });

  it("has well-formed cards: a question, four different answers, unique ids", () => {
    const ids = DECKS.flatMap((d) => d.cards.map((c) => c.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DECKS) {
      for (const c of d.cards) {
        expect(c.question.trim().length, c.id).toBeGreaterThan(3);
        const all = [c.answer, ...c.wrong].map((x) => x.trim().toLowerCase());
        expect(new Set(all).size, `${c.id}: ${all.join(" / ")}`).toBe(4);
        expect(all.every(Boolean), c.id).toBe(true);
      }
      // No two questions the same within a deck.
      expect(new Set(d.cards.map((c) => c.question)).size, d.id).toBe(d.cards.length);
      // Every card explains itself on the back.
      for (const c of d.cards) expect(c.why?.length ?? 0, c.id).toBeGreaterThan(10);
    }
  });

  it("has pictures on some cards, a longer explanation on many, and somewhere to read more on every one", () => {
    const all = DECKS.flatMap((d) => d.cards);
    // Every picture named is a real one, and every one is used somewhere.
    for (const c of all) if (c.pic) expect(PIC_IDS, c.id).toContain(c.pic);
    expect(new Set(all.map((c) => c.pic).filter(Boolean)).size).toBe(PIC_IDS.length);
    expect(all.filter((c) => c.pic).length).toBeGreaterThan(100);
    expect(all.filter((c) => c.more).length).toBeGreaterThanOrEqual(25);
    // Pictures for the older cards point at cards that exist.
    for (const id of [...Object.keys(CARD_PICS), ...Object.keys(CARD_WHY)]) expect(all.some((c) => c.id === id), id).toBe(true);
    for (const c of all) expect(readMore(c), c.id).toMatch(/^https:\/\/en\.wikipedia\.org\//);
    expect(readMore(deck("ml").cards[3])).toBe("https://en.wikipedia.org/wiki/Overfitting");
    expect(readMore(deck("stats").cards[0])).toBe("https://en.wikipedia.org/w/index.php?search=Median");
    expect(readMore(deck("maths").cards[0])).toContain("search=7%20%C3%97%208%20%3D");
  });

  it("has a fuller note on every card that adds to the answer rather than repeating it", () => {
    const all = DECKS.flatMap((d) => d.cards);
    const ids = new Set(all.map((c) => c.id));
    for (const id of Object.keys(CARD_MORE)) expect(ids.has(id), id).toBe(true);
    for (const c of all) {
      const more = c.more ?? CARD_MORE[c.id];
      expect(more, c.id).toBeTruthy();
      expect(more.length, c.id).toBeGreaterThan(60);
      expect(more.trim(), c.id).not.toBe(c.why?.trim());
      expect(more.trim(), c.id).not.toBe(c.answer.trim());
    }
    // One note per card: none written twice, none shadowed by a card's own.
    expect(new Set(Object.values(CARD_MORE)).size).toBe(Object.keys(CARD_MORE).length);
    for (const c of all) if (c.more) expect(CARD_MORE[c.id], c.id).toBeUndefined();
  });

  it("points every deck past General Knowledge to free courses that suit its level", () => {
    for (const d of DECKS) {
      if (d.topic === "gk") continue;
      const list = coursesFor(d);
      expect(list.length, d.id).toBeGreaterThan(0);
      expect(list.length, d.id).toBeLessThanOrEqual(3);
      for (const c of list) {
        expect(c.url, c.name).toMatch(/^https:\/\//);
        if (c.levels) expect(c.levels, `${d.id}: ${c.name}`).toContain(d.level);
      }
    }
    expect(coursesFor(deck("linalg")).map((c) => c.by)).toContain("MIT");
    expect(coursesFor(deck("llms3")).some((c) => c.name.startsWith("CS324"))).toBe(true);
    // Every course is named, and the same course isn't listed twice for a topic.
    for (const [id, list] of Object.entries(COURSES)) {
      expect(new Set(list!.map((c) => c.url)).size, id).toBe(list!.length);
      for (const c of list!) expect(c.by && c.name, id).toBeTruthy();
    }
  });

  it("opens a deck once everything it grows from is mastered, and keeps a played deck open", () => {
    expect(whyLocked(deck("gk1"), {})).toBeNull();
    expect(whyLocked(deck("gk2"), { gk1: MASTERY - 1 })).toBe("Master General Knowledge I first (8 of 10 right).");
    expect(whyLocked(deck("gk2"), { gk1: MASTERY })).toBeNull();
    expect(whyLocked(deck("maths"), { gk1: 9, gk2: 9 })).toBe("Master General Knowledge III first (8 of 10 right).");
    expect(whyLocked(deck("physics"), { maths: 9 })).toBe("Master Science I first (8 of 10 right).");
    expect(whyLocked(deck("physics"), {})).toBe("Master Maths I and Science I first (8 of 10 right).");
    expect(whyLocked(deck("calculus"), { algebra: 9 })).toBe("Master Algebra II first (8 of 10 right).");
    expect(whyLocked(deck("maths2"), { maths: 9 })).toBeNull();
    // Played before the tree grew round it: still open.
    expect(whyLocked(deck("calculus"), { calculus: 4 })).toBeNull();
    expect(roundScore(deck("gk2"), 7)).toBe(11); // 7 × 1.5, rounded
    expect(roundScore(deck("anatomy"), 99)).toBe(30);
    expect(roundScore(deck("anatomy3"), 10)).toBe(40);
  });

  it("shows only the next locked layer of the tree, and finds the deck to play next", () => {
    const shown = (bests: DeckBests) => TOPICS.filter((t) => discovered(t, bests)).map((t) => t.id);
    // A new player sees General Knowledge alone.
    expect(shown({})).toEqual(["gk"]);
    expect(shown({ gk1: 9 })).toEqual(["gk"]);
    // With General Knowledge III open, the first branches show (still locked).
    expect(shown({ gk1: 9, gk2: 8 })).toEqual(["gk", "maths", "science", "geography", "history", "philosophy", "novels", "film", "music", "art"]);
    // Mastering it opens them, and the layer after shows: Statistics, but not yet Calculus (which needs Algebra II).
    const after = shown({ gk1: 9, gk2: 8, gk3: 8 });
    expect(after).toHaveLength(27);
    expect(after).toContain("stats");
    expect(after).not.toContain("calculus");
    expect(shown({ gk1: 9, gk2: 8, gk3: 8, maths: 9, algebra: 9 })).toContain("calculus");
    // A topic once played always shows, and stays open, so the layer after it shows too.
    expect(shown({ stats: 3 })).toEqual(["gk", "stats", "probability", "biostat"]);
    expect(TOPICS.every((t) => discovered(t, Object.fromEntries(DECKS.map((d) => [d.id, 10]))))).toBe(true);

    expect(nextDeck(topic("gk"), {})?.id).toBe("gk1");
    expect(nextDeck(topic("gk"), { gk1: 9 })?.id).toBe("gk2");
    expect(nextDeck(topic("gk"), { gk1: 9, gk2: 5 })?.id).toBe("gk2");
    expect(nextDeck(topic("gk"), { gk1: 9, gk2: 9, gk3: 9 })?.id).toBe("gk3");
    expect(nextDeck(topic("maths"), {})).toBeNull();
    expect(mastered({ gk1: MASTERY }, "gk1")).toBe(true);
  });
});

describe("a round", () => {
  it("deals ten different cards, bringing back the ones missed last time", () => {
    const d = deck("science");
    const missed = [d.cards[3].id, d.cards[17].id];
    const round = dealRound(d, randomFrom(4), { missed, seen: d.cards.slice(0, 10).map((c) => c.id) });
    expect(round).toHaveLength(ROUND);
    expect(new Set(round.map((c) => c.id)).size).toBe(ROUND);
    for (const id of missed) expect(round.some((c) => c.id === id)).toBe(true);
    // Unseen cards come before ones seen before.
    const unseen = round.filter((c) => !missed.includes(c.id) && Number(c.id.split("-")[1]) > 10);
    expect(unseen.length).toBe(8);
    const options = choices(d.cards[0], randomFrom(1));
    expect(options.sort()).toEqual([d.cards[0].answer, ...d.cards[0].wrong].sort());
  });

  it("is saved through training: the score from the deck, the best kept, and mastering opens the next decks", () => {
    let s = initialState([A, B]);
    s = applyAction(s, A, B, { type: "choose-hero", hero: "owl-sage" }).state;
    s = applyAction(s, B, A, { type: "choose-hero", hero: "fox-tinkerer" }).state;
    expect(() => applyAction(s, A, B, { type: "training", game: "cards", score: 999, deck: "stats", right: 10 })).toThrow(/Master Maths I first/);
    expect(() => applyAction(s, A, B, { type: "training", game: "cards", score: 5 })).toThrow(/Choose a deck/);
    const first = applyAction(s, A, B, { type: "training", game: "cards", score: 999, deck: "gk1", right: 6 });
    expect(first.summary).toMatch(/^\{me\} answered 6 of 10 Wisdom Cards on General Knowledge I \(score 6\)/);
    s = first.state;
    expect(s.players[A].decks).toEqual({ gk1: 6 });
    expect(s.players[A].best.cards).toBe(6);
    const second = applyAction(s, A, B, { type: "training", game: "cards", score: 0, deck: "gk1", right: 9 });
    expect(second.summary).toMatch(/Mastered General Knowledge I! Opened General Knowledge II\./);
    s = second.state;
    expect(s.players[A].decks.gk1).toBe(9);
    s = applyAction(s, A, B, { type: "training", game: "cards", score: 0, deck: "gk1", right: 3 }).state;
    expect(s.players[A].decks.gk1).toBe(9); // the best is kept
    const third = applyAction(s, A, B, { type: "training", game: "cards", score: 0, deck: "gk2", right: 8 });
    expect(third.summary).toMatch(/Mastered General Knowledge II! Opened General Knowledge III\. /);
    expect(applyAction(third.state, A, B, { type: "training", game: "cards", score: 0, deck: "gk3", right: 8 }).summary).toMatch(
      /Opened Maths I, Science I, Geography I, World History I, Philosophy I, Classic Novels I, Film I, Music I, Art History I\./,
    );
  });
});

describe("the topic tree on screen", () => {
  const { spots, cols, rows } = topicTree();

  it("puts each column of topics in its own column, every topic to the right of the topics it needs", () => {
    expect(cols).toBe(6);
    for (const t of TOPICS) {
      expect(spots[t.id], t.id).toBeTruthy();
      expect(spots[t.id].col, t.id).toBe(t.tier - 1);
      for (const n of t.needs) expect(spots[topicOf(n)].col, `${t.id} after ${n}`).toBeLessThan(spots[t.id].col);
    }
  });

  it("keeps topics in a column a row apart, and the whole tree a sensible height", () => {
    for (let c = 0; c < cols; c++) {
      const here = TOPICS.filter((t) => spots[t.id].col === c)
        .map((t) => spots[t.id].row)
        .sort((a, b) => a - b);
      for (let i = 1; i < here.length; i++) expect(here[i] - here[i - 1]).toBeGreaterThanOrEqual(1 - 1e-9);
      for (const r of here) expect(r).toBeGreaterThanOrEqual(-1e-9);
    }
    const tallest = Math.max(...Array.from({ length: cols }, (_, c) => TOPICS.filter((t) => spots[t.id].col === c).length));
    expect(rows).toBeGreaterThanOrEqual(tallest);
    expect(rows).toBeLessThan(tallest * 1.6);
  });

  it("keeps each branch together, in order: maths, science, the wider world, then the arts", () => {
    const order = (col: number) =>
      TOPICS.filter((t) => spots[t.id].col === col)
        .sort((a, b) => spots[a.id].row - spots[b.id].row)
        .map((t) => t.id);
    expect(order(1)).toEqual(["maths", "science", "geography", "history", "philosophy", "novels", "film", "music", "art"]);
    // A topic sits within its branch: Algebra above Chemistry above Economics above Poetry.
    const third = order(2);
    expect(third.indexOf("algebra")).toBeLessThan(third.indexOf("chemistry"));
    expect(third.indexOf("chemistry")).toBeLessThan(third.indexOf("economics"));
    expect(third.indexOf("economics")).toBeLessThan(third.indexOf("poetry"));
    // The root sits level with the middle of the tree, like a trunk.
    expect(spots.gk.row).toBeGreaterThan(rows * 0.3);
    expect(spots.gk.row).toBeLessThan(rows * 0.7);
  });

  it("lays out just the topics found so far, each in the column it will always have", () => {
    const found = TOPICS.filter((t) => discovered(t, { gk1: 9, gk2: 8, gk3: 8 }));
    const part = topicTree(found);
    expect(part.cols).toBe(3);
    expect(Object.keys(part.spots).sort()).toEqual(found.map((t) => t.id).sort());
    for (const t of found) expect(part.spots[t.id].col, t.id).toBe(spots[t.id].col);
    expect(topicTree(TOPICS.filter((t) => discovered(t, {}))).spots.gk).toEqual({ col: 0, row: 0 });
  });
});

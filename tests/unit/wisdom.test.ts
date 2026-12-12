/**
 * Wisdom Cards (src/lib/adventure/wisdom.ts): the decks and their tree,
 * dealing a round, and saving a round through the training move.
 */
import { describe, expect, it } from "vitest";
import { randomFrom } from "@/lib/adventure/arena";
import { applyAction, initialState } from "@/lib/adventure/state";
import { DECKS, MASTERY, ROUND, choices, dealRound, deck, deckTree, readMore, roundScore, whyLocked } from "@/lib/adventure/wisdom";
import { CARD_PICS, PIC_IDS } from "@/lib/adventure/wisdom-pics";
import { CARD_WHY } from "@/lib/adventure/wisdom-why";

const A = "player-a";
const B = "player-b";

describe("the decks", () => {
  it("are a tree from general knowledge out to maths, science and ever more specialist decks", () => {
    expect(DECKS).toHaveLength(58);
    expect(DECKS.slice(0, 9).map((d) => d.id)).toEqual(["gk1", "gk2", "gk3", "maths", "science", "stats", "physics", "molbio", "anatomy"]);
    for (const d of DECKS) {
      for (const n of d.needs) expect(deck(n).tier, `${d.id} needs ${n}`).toBeLessThan(d.tier);
      expect(d.cards.length, d.id).toBeGreaterThanOrEqual(16);
    }
    // Every deck can be reached from the first, and the tree goes seven deep (language models at the top).
    expect(Math.max(...DECKS.map((d) => d.tier))).toBe(7);
    expect(deck("llms").needs).toEqual(["ml"]);
    expect(deck("ml").needs.sort()).toEqual(["calculus", "probability"]);
    expect(deck("epidemiology").needs).toEqual(["biostat"]);
    expect(deck("worldlit").needs.sort()).toEqual(["drama", "poetry"]);
    expect(deck("biochem").needs.sort()).toEqual(["cells", "organic"]);
    expect(deck("physics").needs.sort()).toEqual(["maths", "science"]);
    // The deeper science decks.
    expect(deck("quantum").needs).toEqual(["modern"]);
    expect(deck("climate").needs.sort()).toEqual(["geology", "thermo"]);
    expect(deck("evolution").needs).toEqual(["genetics"]);
    for (const id of ["mechanics", "thermo", "quantum", "cosmology", "geology", "climate", "materials", "evolution", "ecology", "microbio"] as const) {
      expect(deck(id).cards.length, id).toBeGreaterThanOrEqual(16);
      expect(deck(id).tier, id).toBeGreaterThanOrEqual(5);
      for (const c of deck(id).cards) expect(c.look, c.id).toBeTruthy();
    }
    // Ten more, filling out the branches.
    expect(deck("art").needs).toEqual(["gk2"]);
    expect(deck("architecture").needs).toEqual(["art"]);
    expect(deck("theory").needs).toEqual(["music"]);
    expect(deck("cs").needs).toEqual(["maths"]);
    expect(deck("linalg").needs.sort()).toEqual(["algebra", "geometry"]);
    expect(deck("economics").needs).toEqual(["history"]);
    expect(deck("psychology").needs).toEqual(["philosophy"]);
    expect(deck("mythology").needs).toEqual(["history"]);
    expect(deck("oceanography").needs.sort()).toEqual(["geography", "geology"]);
    expect(deck("pharmacology").needs.sort()).toEqual(["biochem", "physiology"]);
    for (const id of ["art", "architecture", "theory", "cs", "linalg", "economics", "psychology", "mythology", "oceanography", "pharmacology"] as const) {
      expect(deck(id).cards.length, id).toBeGreaterThanOrEqual(16);
      for (const c of deck(id).cards) expect(c.look, c.id).toBeTruthy();
      // Each sits one tier past the furthest deck it needs, and is worth what that tier is worth.
      expect(deck(id).tier, id).toBe(Math.max(...deck(id).needs.map((n) => deck(n).tier)) + 1);
      expect(deck(id).worth, id).toBe(DECKS.find((d) => d.tier === deck(id).tier && d.id !== id)!.worth);
    }
    // Harder decks are worth more.
    expect(deck("gk1").worth).toBeLessThan(deck("gk3").worth);
    expect(deck("gk3").worth).toBeLessThan(deck("molbio").worth);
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
      // At least 16 cards, and every card explains itself on the back.
      expect(d.cards.length, d.id).toBeGreaterThanOrEqual(16);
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

  it("opens a deck once everything it grows from is mastered", () => {
    expect(whyLocked(deck("gk1"), {})).toBeNull();
    expect(whyLocked(deck("gk2"), { gk1: MASTERY - 1 })).toBe("Master General Knowledge I first (8 of 10 right).");
    expect(whyLocked(deck("gk2"), { gk1: MASTERY })).toBeNull();
    expect(whyLocked(deck("physics"), { maths: 9 })).toBe("Master Science first (8 of 10 right).");
    expect(whyLocked(deck("physics"), {})).toBe("Master Maths and Science first (8 of 10 right).");
    expect(roundScore(deck("gk2"), 7)).toBe(11); // 7 × 1.5, rounded
    expect(roundScore(deck("anatomy"), 99)).toBe(30);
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
    expect(() => applyAction(s, A, B, { type: "training", game: "cards", score: 999, deck: "stats", right: 10 })).toThrow(/Master Maths first/);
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
    expect(applyAction(s, A, B, { type: "training", game: "cards", score: 0, deck: "gk2", right: 8 }).summary).toMatch(/Opened General Knowledge III, Maths, Science, Classic Novels, Film, Music, Art History\./);
  });
});

describe("the deck tree on screen", () => {
  const { spots, cols, rows } = deckTree();

  it("puts each tier in its own column, every deck to the right of the decks it needs", () => {
    expect(cols).toBe(7);
    for (const d of DECKS) {
      expect(spots[d.id], d.id).toBeTruthy();
      for (const n of d.needs) expect(spots[n].col, `${d.id} after ${n}`).toBeLessThan(spots[d.id].col);
    }
    // Same tier, same column.
    for (const a of DECKS) for (const b of DECKS) if (a.tier === b.tier) expect(spots[a.id].col).toBe(spots[b.id].col);
  });

  it("keeps decks in a column a row apart, and the whole tree a sensible height", () => {
    for (let c = 0; c < cols; c++) {
      const here = DECKS.filter((d) => spots[d.id].col === c)
        .map((d) => spots[d.id].row)
        .sort((a, b) => a - b);
      for (let i = 1; i < here.length; i++) expect(here[i] - here[i - 1]).toBeGreaterThanOrEqual(1 - 1e-9);
      for (const r of here) expect(r).toBeGreaterThanOrEqual(-1e-9);
    }
    const tallest = Math.max(...Array.from({ length: cols }, (_, c) => DECKS.filter((d) => spots[d.id].col === c).length));
    expect(rows).toBeGreaterThanOrEqual(tallest);
    expect(rows).toBeLessThan(tallest * 1.6);
  });

  it("keeps each branch together, in order: maths, science, the wider world, then the arts", () => {
    const order = (col: number) =>
      DECKS.filter((d) => spots[d.id].col === col)
        .sort((a, b) => spots[a.id].row - spots[b.id].row)
        .map((d) => d.id);
    expect(order(2)).toEqual(["maths", "science", "gk3", "novels", "film", "music", "art"]);
    // A deck sits within its branch: Algebra above Chemistry above History above Poetry.
    const tier4 = order(3);
    expect(tier4.indexOf("algebra")).toBeLessThan(tier4.indexOf("chemistry"));
    expect(tier4.indexOf("chemistry")).toBeLessThan(tier4.indexOf("history"));
    expect(tier4.indexOf("history")).toBeLessThan(tier4.indexOf("poetry"));
    // The root sits level with the middle of the tree, like a trunk.
    expect(spots.gk1.row).toBeGreaterThan(rows * 0.3);
    expect(spots.gk1.row).toBeLessThan(rows * 0.7);
  });
});

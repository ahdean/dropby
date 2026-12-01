/**
 * Wisdom Cards: a training game of flashcards, like a quiz book. Pick a
 * deck, answer ten cards (four answers each), and turn each card over to see
 * the answer and a line about it. Eight or more right masters a deck, which
 * opens the decks that grow from it: general knowledge first, then routes
 * into maths and statistics, and science into physics, molecular biology
 * and anatomy. Harder decks are worth more.
 *
 * The questions are in wisdom-decks.ts. Adding a deck: add its cards there
 * and its place in the tree here.
 */
import { ANATOMY, GK1, GK2, GK3, MATHS, MOLBIO, PHYSICS, SCIENCE, STATS, type RawCard } from "./wisdom-decks";

export type DeckId = "gk1" | "gk2" | "gk3" | "maths" | "science" | "stats" | "physics" | "molbio" | "anatomy";

export interface Card {
  id: string;
  question: string;
  answer: string;
  wrong: [string, string, string];
  /** What the back of the card says. */
  why?: string;
}

export interface Deck {
  id: DeckId;
  name: string;
  emoji: string;
  blurb: string;
  /** How far along the tree (1 = the start); decks are drawn in rows by tier. */
  tier: number;
  /** Decks that must all be mastered first. */
  needs: DeckId[];
  /** Points for each right answer. */
  worth: number;
  cards: Card[];
}

/** Cards in a round, and how many right masters a deck. */
export const ROUND = 10;
export const MASTERY = 8;

const cards = (deck: DeckId, raw: RawCard[]): Card[] => raw.map(([question, answer, w1, w2, w3, why], i) => ({ id: `${deck}-${i + 1}`, question, answer, wrong: [w1, w2, w3], why }));

export const DECKS: readonly Deck[] = [
  { id: "gk1", name: "General Knowledge I", emoji: "🌱", blurb: "Animals, colours, the world and the sky: the basics.", tier: 1, needs: [], worth: 1, cards: cards("gk1", GK1) },
  { id: "gk2", name: "General Knowledge II", emoji: "🌿", blurb: "Capitals, famous books and paintings, planets and more.", tier: 2, needs: ["gk1"], worth: 1.5, cards: cards("gk2", GK2) },
  { id: "gk3", name: "General Knowledge III", emoji: "🌳", blurb: "Harder questions from all over: history, science, the world.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("gk3", GK3) },
  { id: "maths", name: "Maths", emoji: "➗", blurb: "Sums, fractions, algebra, shapes and a taste of calculus.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("maths", MATHS) },
  { id: "science", name: "Science", emoji: "🔬", blurb: "Atoms, cells, rocks, weather and the solar system.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("science", SCIENCE) },
  { id: "stats", name: "Statistics", emoji: "📊", blurb: "Averages, chance, spread and what data can (and can't) tell you.", tier: 4, needs: ["maths"], worth: 3, cards: cards("stats", STATS) },
  { id: "physics", name: "Physics", emoji: "⚛️", blurb: "Forces, energy, waves and light.", tier: 4, needs: ["maths", "science"], worth: 3, cards: cards("physics", PHYSICS) },
  { id: "molbio", name: "Molecular Biology", emoji: "🧬", blurb: "DNA, RNA, proteins and how cells read their genes.", tier: 4, needs: ["science"], worth: 3, cards: cards("molbio", MOLBIO) },
  { id: "anatomy", name: "Anatomy", emoji: "🫀", blurb: "Bones, muscles, organs and how the body fits together.", tier: 4, needs: ["science"], worth: 3, cards: cards("anatomy", ANATOMY) },
];

export const isDeckId = (v: unknown): v is DeckId => typeof v === "string" && DECKS.some((d) => d.id === v);
export const deck = (id: DeckId) => DECKS.find((d) => d.id === id)!;

/** Best scores so far (right answers out of ROUND), by deck. */
export type DeckBests = Partial<Record<DeckId, number>>;

export const mastered = (bests: DeckBests, id: DeckId) => (bests[id] ?? 0) >= MASTERY;

/** Why a deck isn't open yet, or null when it is. */
export function whyLocked(d: Deck, bests: DeckBests): string | null {
  const missing = d.needs.filter((id) => !mastered(bests, id));
  return missing.length ? `Master ${missing.map((id) => deck(id).name).join(" and ")} first (${MASTERY} of ${ROUND} right).` : null;
}

/** What a round is worth: the right answers, times the deck's worth. */
export const roundScore = (d: Deck, right: number) => Math.round(Math.max(0, Math.min(ROUND, right)) * d.worth);

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Ten cards for a round: cards you missed last time come back first (up to
 * four of them), then ones you haven't seen, then the rest, shuffled.
 */
export function dealRound(d: Deck, random: () => number, history: { missed?: readonly string[]; seen?: readonly string[] } = {}): Card[] {
  const missed = new Set(history.missed ?? []);
  const seen = new Set(history.seen ?? []);
  const again = shuffle(
    d.cards.filter((c) => missed.has(c.id)),
    random,
  ).slice(0, 4);
  const rest = d.cards.filter((c) => !again.includes(c));
  const fresh = shuffle(
    rest.filter((c) => !seen.has(c.id)),
    random,
  );
  const old = shuffle(
    rest.filter((c) => seen.has(c.id)),
    random,
  );
  return shuffle([...again, ...fresh, ...old].slice(0, ROUND), random);
}

/** A card's four answers in a random order. */
export const choices = (card: Card, random: () => number) => shuffle([card.answer, ...card.wrong], random);

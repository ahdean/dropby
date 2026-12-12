/**
 * Wisdom Cards: a training game of flashcards, like a quiz book. Pick a
 * deck, answer ten cards (four answers each), and turn each card over to see
 * the answer and a line about it (with a picture on some, and a longer
 * explanation and a link to read more). Eight or more right masters a deck.
 *
 * The decks grow on a tree of topics. Each topic has three decks, I, II and
 * III, each opening the next. General Knowledge is the trunk; its third deck
 * opens the first branches (maths, science, geography, history, philosophy,
 * novels, film, music and art), and mastering a topic's first deck (or, for
 * the more advanced topics, its second) opens the topics that grow from it.
 * Further along the tree, and higher up a topic, decks are worth more.
 *
 * Questions: each topic's first deck in wisdom-decks.ts to wisdom-decks-4.ts
 * (with lines for the older cards in wisdom-why.ts and their pictures in
 * wisdom-pics.ts), its second and third in wisdom-levels-1.ts to -10.ts.
 * Adding a topic: add its id to TOPIC_IDS and its place in TOPIC_DEFS, its
 * first deck's cards, and its next two decks in a levels file.
 */
import {
  ALGEBRA,
  ANATOMY,
  BIOCHEM,
  CALCULUS,
  CELLS,
  CHEMISTRY,
  ELECTRO,
  GENETICS,
  GEOGRAPHY,
  GEOMETRY,
  GK1,
  GK2,
  GK3,
  HISTORY,
  INFERENCE,
  MATHS,
  MODERN,
  MOLBIO,
  NEURO,
  ORGANIC,
  PHYSICS,
  PHYSIOLOGY,
  PROBABILITY,
  SCIENCE,
  SPACE,
  STATS,
  type NextLevels,
  type RawCard,
} from "./wisdom-decks";
import { BIOSTAT, DRAMA, EPIDEMIOLOGY, FILM, IMMUNOLOGY, LLMS, ML, MUSIC, NOVELS, PHILOSOPHY, POETRY, WORLDLIT } from "./wisdom-decks-2";
import { CLIMATE, COSMOLOGY, ECOLOGY, EVOLUTION, GEOLOGY, MATERIALS, MECHANICS, MICROBIO, QUANTUM, THERMO } from "./wisdom-decks-3";
import { ARCHITECTURE, ART, CS, ECONOMICS, LINALG, MYTHOLOGY, OCEANOGRAPHY, PHARMACOLOGY, PSYCHOLOGY, THEORY } from "./wisdom-decks-4";
import { LEVELS_1 } from "./wisdom-levels-1";
import { LEVELS_2 } from "./wisdom-levels-2";
import { LEVELS_3 } from "./wisdom-levels-3";
import { LEVELS_4 } from "./wisdom-levels-4";
import { LEVELS_5 } from "./wisdom-levels-5";
import { LEVELS_6 } from "./wisdom-levels-6";
import { LEVELS_7 } from "./wisdom-levels-7";
import { LEVELS_8 } from "./wisdom-levels-8";
import { LEVELS_9 } from "./wisdom-levels-9";
import { LEVELS_10 } from "./wisdom-levels-10";
import { CARD_PICS, type PicId } from "./wisdom-pics";
import { CARD_WHY } from "./wisdom-why";

/**
 * The tree's topics. Each holds three decks, I, II and III, and each deck
 * opens the next; a topic's first deck opens once what it grows from is
 * mastered.
 */
export const TOPIC_IDS = [
  "gk",
  "maths",
  "science",
  "geography",
  "history",
  "philosophy",
  "novels",
  "film",
  "music",
  "art",
  "stats",
  "algebra",
  "geometry",
  "cs",
  "physics",
  "chemistry",
  "space",
  "molbio",
  "anatomy",
  "ecology",
  "economics",
  "mythology",
  "psychology",
  "poetry",
  "drama",
  "theory",
  "architecture",
  "calculus",
  "linalg",
  "probability",
  "biostat",
  "electro",
  "thermo",
  "materials",
  "organic",
  "geology",
  "genetics",
  "cells",
  "physiology",
  "worldlit",
  "inference",
  "ml",
  "mechanics",
  "modern",
  "climate",
  "oceanography",
  "biochem",
  "neuro",
  "epidemiology",
  "immunology",
  "evolution",
  "microbio",
  "llms",
  "quantum",
  "cosmology",
  "pharmacology",
] as const;
export type TopicId = (typeof TOPIC_IDS)[number];
type Leveled = Exclude<TopicId, "gk">;
export type Level = 1 | 2 | 3;
/** A deck: a topic at a level. General Knowledge's are gk1 to gk3; any other topic's first deck has the topic's id, then id2 and id3. */
export type DeckId = `gk${Level}` | Leveled | `${Leveled}${2 | 3}`;
export const deckIdOf = (topic: TopicId, level: Level): DeckId => (topic === "gk" ? `gk${level}` : level === 1 ? topic : (`${topic}${level}` as DeckId));
/** The topic a deck belongs to. */
export const topicOf = (id: DeckId): TopicId => id.replace(/\d$/, "") as TopicId;

export interface Card {
  id: string;
  question: string;
  answer: string;
  wrong: [string, string, string];
  /** What the back of the card says. */
  why?: string;
  /** A longer explanation, for anyone who wants to know more. */
  more?: string;
  /** A picture for the back of the card. */
  pic?: PicId;
  /** The Wikipedia article to read further (otherwise a search). */
  look?: string;
}

export interface Deck {
  id: DeckId;
  /** Its topic, and which of the topic's three decks it is. */
  topic: TopicId;
  level: Level;
  name: string;
  emoji: string;
  /** What this deck covers. */
  blurb: string;
  /** How far along the tree its topic is (1 = the start): one column of the tree per tier. */
  tier: number;
  /** Decks that must all be mastered first: for a first deck, what its topic grows from; after that, the deck before. */
  needs: DeckId[];
  /** Points for each right answer. */
  worth: number;
  cards: Card[];
}

/** A topic on the tree: up to three decks, one after another. */
export interface Topic {
  id: TopicId;
  name: string;
  emoji: string;
  blurb: string;
  tier: number;
  /** What opens its first deck. */
  needs: DeckId[];
  decks: Deck[];
}

/** Cards in a round, and how many right masters a deck. */
export const ROUND = 10;
export const MASTERY = 8;

const cards = (deck: DeckId, raw: RawCard[]): Card[] =>
  raw.map(([question, answer, w1, w2, w3, why, extras], i) => {
    const id = `${deck}-${i + 1}`;
    return { id, question, answer, wrong: [w1, w2, w3], why: why ?? CARD_WHY[id], more: extras?.more, pic: extras?.pic ?? CARD_PICS[id], look: extras?.look };
  });

/** A topic's name, picture, what it's about, what it grows from, and its first deck's cards. */
type TopicDef = [name: string, emoji: string, blurb: string, needs: DeckId[], first: RawCard[]];

/**
 * The tree. General Knowledge is the trunk, and its third deck opens every
 * first branch. Most topics need only the first deck of what they grow
 * from; the more advanced need the second (Calculus needs Algebra II,
 * Quantum Mechanics needs Modern Physics II, Language Models need Machine
 * Learning II).
 */
const TOPIC_DEFS: Record<TopicId, TopicDef> = {
  gk: ["General Knowledge", "🌳", "The trunk of the tree: the basics first, then harder questions from all over.", [], GK1],
  maths: ["Maths", "➗", "Sums, fractions, algebra, shapes and a taste of calculus.", ["gk3"], MATHS],
  science: ["Science", "🔬", "Atoms, cells, rocks, weather and the solar system.", ["gk3"], SCIENCE],
  geography: ["Geography", "🗺️", "Rivers, mountains, deserts, capitals and the lines on the globe.", ["gk3"], GEOGRAPHY],
  history: ["World History", "🏛️", "From the first writing to the fall of the Berlin Wall.", ["gk3"], HISTORY],
  philosophy: ["Philosophy", "🤔", "Socrates to Sartre: knowledge, right and wrong, and the big questions.", ["gk3"], PHILOSOPHY],
  novels: ["Classic Novels", "📚", "Austen, Dickens, Tolstoy, Orwell and more.", ["gk3"], NOVELS],
  film: ["Film", "🎬", "Great directors, classic films and how movies are made.", ["gk3"], FILM],
  music: ["Music", "🎵", "Notes, scales, instruments and great composers.", ["gk3"], MUSIC],
  art: ["Art History", "🎨", "Cave paintings to Pop Art: the great painters, movements and masterpieces (after Smarthistory's free course).", ["gk3"], ART],
  stats: ["Statistics", "📊", "Averages, chance, spread and what data can (and can't) tell you.", ["maths"], STATS],
  algebra: ["Algebra", "🔣", "Equations, factoring, slopes and functions.", ["maths"], ALGEBRA],
  geometry: ["Geometry", "📐", "Angles, areas, volumes and Pythagoras.", ["maths"], GEOMETRY],
  cs: ["Computer Science", "💻", "Binary, algorithms, data structures and what computers can't do (after Harvard's CS50).", ["maths"], CS],
  physics: ["Physics", "⚛️", "Forces, energy, waves and light.", ["maths", "science"], PHYSICS],
  chemistry: ["Chemistry", "⚗️", "Elements, bonds, acids and reactions.", ["science"], CHEMISTRY],
  space: ["Earth & Space", "🔭", "Planets, stars, galaxies and the age of everything.", ["science"], SPACE],
  molbio: ["Molecular Biology", "🧬", "DNA, RNA, proteins and how cells read their genes.", ["science"], MOLBIO],
  anatomy: ["Anatomy", "🫀", "Bones, muscles, organs and how the body fits together.", ["science"], ANATOMY],
  ecology: ["Ecology", "🐝", "Food webs, populations, niches and ecosystems (after Yale's open course on evolution and ecology).", ["science", "geography"], ECOLOGY],
  economics: ["Economics", "💰", "Supply and demand, money, trade and game theory (after MIT's 14.01 and 14.02).", ["history"], ECONOMICS],
  mythology: ["Myths & Legends", "🔱", "Gods, heroes and monsters of Greek, Norse, Egyptian and other myths (after Harvard's The Ancient Greek Hero).", ["history"], MYTHOLOGY],
  psychology: ["Psychology", "💭", "Learning, memory, biases and how minds grow (after Yale's open Introduction to Psychology).", ["philosophy"], PSYCHOLOGY],
  poetry: ["Poetry", "🪶", "Sonnets, haiku, metre and the poets who made them.", ["novels"], POETRY],
  drama: ["Plays & Drama", "🎭", "From the Greeks and Shakespeare to Ibsen, Beckett and Miller.", ["novels"], DRAMA],
  theory: ["Music Theory", "🎼", "Scales, intervals, chords, keys and rhythm: how music works (after MIT's 21M.051).", ["music"], THEORY],
  architecture: ["Architecture", "🏗️", "Columns, arches, domes and skyscrapers, and who built them (after MIT's A Global History of Architecture).", ["art"], ARCHITECTURE],
  calculus: ["Calculus", "∫", "Derivatives, integrals and limits.", ["algebra2"], CALCULUS],
  linalg: ["Linear Algebra", "🧮", "Vectors, matrices, determinants and eigenvalues (after MIT's 18.06 with Gilbert Strang).", ["algebra2", "geometry"], LINALG],
  probability: ["Probability", "🎲", "Dice, cards, counting and Bayes.", ["stats"], PROBABILITY],
  biostat: ["Biostatistics", "🩺", "Tests, trials, survival curves and the numbers behind medicine.", ["stats"], BIOSTAT],
  electro: ["Electricity & Magnetism", "⚡", "Circuits, magnets, motors and induction.", ["physics"], ELECTRO],
  thermo: ["Thermodynamics", "🔥", "Heat, entropy, engines and the statistics of atoms (after MIT's 8.044).", ["physics", "chemistry"], THERMO],
  materials: ["Materials Science", "🔩", "Metals, semiconductors, crystals and polymers (after MIT's 3.091).", ["chemistry", "physics"], MATERIALS],
  organic: ["Organic Chemistry", "🧪", "Carbon's chains and rings: alcohols, acids, polymers.", ["chemistry2"], ORGANIC],
  geology: ["Geology", "🌋", "Plate tectonics, rocks, earthquakes and deep time (after MIT's 12.001).", ["space", "chemistry"], GEOLOGY],
  genetics: ["Genetics", "🧬", "Genes, alleles, inheritance and mutation.", ["molbio"], GENETICS],
  cells: ["Cell Biology", "🦠", "Organelles, membranes and how cells live and die.", ["molbio"], CELLS],
  physiology: ["Physiology", "❤️", "How the body works: blood, hormones, breathing and digestion.", ["anatomy"], PHYSIOLOGY],
  worldlit: ["World Literature", "🌏", "Epics and novels from every corner of the world.", ["poetry", "drama"], WORLDLIT],
  inference: ["Statistical Inference", "📈", "Confidence intervals, tests, errors and experiments.", ["probability2"], INFERENCE],
  ml: ["Machine Learning", "🤖", "Training, testing, overfitting and neural networks.", ["probability2", "calculus2"], ML],
  mechanics: ["Classical Mechanics", "⚙️", "Newton's laws, energy, momentum, orbits and beyond (after MIT's 8.01).", ["physics2", "calculus"], MECHANICS],
  modern: ["Modern Physics", "⚛️", "Relativity, quanta and the nucleus.", ["electro2"], MODERN],
  climate: ["Climate Science", "🌡️", "The greenhouse effect, feedbacks, oceans and ice ages (after MIT's Global Warming Science).", ["geology", "thermo2"], CLIMATE],
  oceanography: ["Oceanography", "🌊", "Tides, currents, the deep sea and a warming ocean (after MIT's courses on the oceans).", ["geology", "geography2"], OCEANOGRAPHY],
  biochem: ["Biochemistry", "🧫", "Enzymes, energy and the molecules of life.", ["organic2", "cells"], BIOCHEM],
  neuro: ["Neuroscience", "🧠", "Neurons, synapses and the brain.", ["physiology2"], NEURO],
  epidemiology: ["Epidemiology", "😷", "How diseases spread, and how we track down their causes.", ["biostat2"], EPIDEMIOLOGY],
  immunology: ["Immunology", "💉", "Antibodies, T cells, vaccines and allergies.", ["cells2"], IMMUNOLOGY],
  evolution: ["Evolution", "🦕", "Natural selection, drift, speciation and the tree of life (after Yale's open course on evolution).", ["genetics"], EVOLUTION],
  microbio: ["Microbiology", "🦠", "Bacteria, viruses, antibiotics and the microbes living in us.", ["cells"], MICROBIO],
  llms: ["Language Models", "💬", "Tokens, transformers, attention: how chatbots (LLMs) work.", ["ml2"], LLMS],
  quantum: ["Quantum Mechanics", "🌀", "Wavefunctions, uncertainty, tunnelling and entanglement (after MIT's 8.04).", ["modern2"], QUANTUM],
  cosmology: ["Cosmology", "🌌", "The Big Bang, the cosmic background, dark matter and dark energy (after MIT's 8.286).", ["space2", "modern2"], COSMOLOGY],
  pharmacology: ["Pharmacology", "💊", "How medicines work: receptors, doses, half-lives and interactions (after Harvard and MIT's HST.151).", ["biochem2", "physiology2"], PHARMACOLOGY],
};

/** Every topic's second and third decks. */
const NEXT_LEVELS: Record<string, NextLevels> = { ...LEVELS_1, ...LEVELS_2, ...LEVELS_3, ...LEVELS_4, ...LEVELS_5, ...LEVELS_6, ...LEVELS_7, ...LEVELS_8, ...LEVELS_9, ...LEVELS_10 };
/** General Knowledge already had three decks. */
const GK_LEVELS: NextLevels = [
  ["Capitals, famous books and paintings, planets and more.", GK2],
  ["Harder questions from all over: history, science, the world.", GK3],
];

const ROMAN = ["I", "II", "III"];

/** A topic's column on the tree: one past the furthest topic it needs (General Knowledge is 0). */
const columns = new Map<TopicId, number>();
function columnOf(id: TopicId): number {
  const known = columns.get(id);
  if (known !== undefined) return known;
  const needs = TOPIC_DEFS[id][3];
  const col = needs.length ? 1 + Math.max(...needs.map((n) => columnOf(topicOf(n)))) : 0;
  columns.set(id, col);
  return col;
}

/**
 * The topics and their decks. A deck is worth one point a right answer more
 * for each column along the tree, and half a point more for each level up
 * (General Knowledge I is worth 1, II 1.5 and III 2; Language Models III, 7).
 */
export const TOPICS: readonly Topic[] = TOPIC_IDS.map((id) => {
  const [name, emoji, blurb, needs, first] = TOPIC_DEFS[id];
  const tier = columnOf(id) + 1;
  const levels: [string, RawCard[]][] = [[id === "gk" ? "Animals, colours, the world and the sky: the basics." : blurb, first], ...(id === "gk" ? GK_LEVELS : (NEXT_LEVELS[id] ?? []))];
  const decks: Deck[] = levels.map(([about, raw], i) => {
    const level = (i + 1) as Level;
    const did = deckIdOf(id, level);
    return { id: did, topic: id, level, name: `${name} ${ROMAN[i]}`, emoji, blurb: about, tier, needs: level === 1 ? needs : [deckIdOf(id, (level - 1) as Level)], worth: tier + 0.5 * i, cards: cards(did, raw) };
  });
  return { id, name, emoji, blurb, tier, needs, decks };
});

export const DECKS: readonly Deck[] = TOPICS.flatMap((t) => t.decks);
const DECK_BY_ID = new Map<string, Deck>(DECKS.map((d) => [d.id, d]));
export const isDeckId = (v: unknown): v is DeckId => typeof v === "string" && DECK_BY_ID.has(v);
export const deck = (id: DeckId) => DECK_BY_ID.get(id)!;
export const topic = (id: TopicId) => TOPICS.find((t) => t.id === id)!;

/** Where a topic sits in the tree: its column (by tier) and its row (may be fractional). */
export interface TreeSpot {
  col: number;
  row: number;
}

/**
 * The tree's main branches, top to bottom. A topic belongs to the branch its
 * first need grows from (Physics, from Maths and Science, is on the Maths
 * branch, next to Science).
 */
const BRANCHES: string[] = ["maths", "science", "geography", "history", "philosophy", "novels", "film", "music", "art"];
/** Extra room between two branches, in rows. */
const BRANCH_GAP = 0.4;

/**
 * Lays topics out as a tree growing left to right: one column per tier,
 * each branch kept together, and each topic between the topics it grows
 * from and the ones that grow from it (centred on its branches, like a
 * tree), a row apart at least. Rows settle over repeated sweeps; each
 * column is spread out as little as it can be. Given just the topics found
 * so far, it lays out the tree for those alone.
 */
export function topicTree(topics: readonly Topic[] = TOPICS): { spots: Record<string, TreeSpot>; cols: number; rows: number } {
  // Each topic, with the topics it grows from (among these).
  const here = new Set<string>(topics.map((t) => t.id));
  const decks = topics.map((t) => ({ id: t.id as string, tier: t.tier, needs: [...new Set(t.needs.map(topicOf))].filter((n) => here.has(n)) as string[] }));
  const byId = new Map(decks.map((d) => [d.id, d]));
  const tiers = [...new Set(decks.map((d) => d.tier))].sort((a, b) => a - b);
  const columns = tiers.map((t) => decks.filter((d) => d.tier === t));
  const kids = new Map<string, string[]>();
  for (const d of decks) for (const n of d.needs) kids.set(n, [...(kids.get(n) ?? []), d.id]);
  // Each deck's branch: follow first needs back to one of the main branches (the trunk is -1).
  const branch = new Map<string, number>();
  const branchOf = (id: string): number => {
    const known = branch.get(id);
    if (known !== undefined) return known;
    const at = BRANCHES.indexOf(id);
    const first = byId.get(id)?.needs[0];
    const b = at >= 0 ? at : first ? branchOf(first) : -1;
    branch.set(id, b);
    return b;
  };
  const row = new Map<string, number>();
  columns.forEach((col) => col.forEach((d, i) => row.set(d.id, i)));
  const mean = (ids: string[]) => ids.reduce((sum, id) => sum + (row.get(id) ?? 0), 0) / ids.length;
  for (let pass = 0; pass < 40; pass++) {
    for (const col of pass % 2 === 0 ? columns : [...columns].reverse()) {
      const wants = col.map((d, i) => {
        const up = d.needs.length ? mean(d.needs) : null;
        const below = kids.get(d.id);
        const down = below?.length ? mean(below) : null;
        return { d, i, b: branchOf(d.id), want: up === null ? (down ?? row.get(d.id)!) : down === null ? up : up * 0.35 + down * 0.65 };
      });
      wants.sort((a, b) => a.b - b.b || a.want - b.want || a.i - b.i);
      const placed = spreadOut(
        wants.map((w) => w.want),
        wants.map((w, i) => (i > 0 && wants[i - 1].b !== w.b ? 1 + BRANCH_GAP : 1)),
      );
      wants.forEach((w, i) => {
        col[i] = w.d;
        row.set(w.d.id, placed[i]);
      });
    }
  }
  const low = Math.min(...row.values());
  const spots: Record<string, TreeSpot> = {};
  // Columns stay put by tier, even while later ones are still hidden.
  columns.forEach((col) => col.forEach((d) => (spots[d.id] = { col: d.tier - 1, row: row.get(d.id)! - low })));
  return { spots, cols: Math.max(...decks.map((d) => d.tier)), rows: Math.max(...Object.values(spots).map((s) => s.row)) + 1 };
}

/**
 * The rows closest to those wanted (in this order) with at least `gap[i]`
 * between row i - 1 and row i: least squares under that rule, by pooling
 * neighbours that collide.
 */
function spreadOut(want: number[], gap: number[]): number[] {
  // Measured from where each would sit if packed tight (z = row - offset), the rule is just that z never goes down.
  const offset: number[] = [];
  gap.forEach((g, i) => offset.push(i === 0 ? 0 : offset[i - 1] + g));
  const blocks: { sum: number; n: number }[] = [];
  want.forEach((w, i) => {
    blocks.push({ sum: w - offset[i], n: 1 });
    while (blocks.length > 1 && blocks[blocks.length - 2].sum / blocks[blocks.length - 2].n > blocks[blocks.length - 1].sum / blocks[blocks.length - 1].n) {
      const last = blocks.pop()!;
      blocks[blocks.length - 1].sum += last.sum;
      blocks[blocks.length - 1].n += last.n;
    }
  });
  const out: number[] = [];
  for (const b of blocks) for (let k = 0; k < b.n; k++) out.push(b.sum / b.n + offset[out.length]);
  return out;
}

/** Best scores so far (right answers out of ROUND), by deck. */
export type DeckBests = Partial<Record<DeckId, number>>;

export const mastered = (bests: DeckBests, id: DeckId) => (bests[id] ?? 0) >= MASTERY;

/** Why a deck isn't open yet, or null when it is. */
export function whyLocked(d: Deck, bests: DeckBests): string | null {
  // A deck already played stays open, even if the tree has grown round it since.
  if (bests[d.id] !== undefined) return null;
  const missing = d.needs.filter((id) => !mastered(bests, id));
  return missing.length ? `Master ${missing.map((id) => deck(id).name).join(" and ")} first (${MASTERY} of ${ROUND} right).` : null;
}

/**
 * Whether a topic shows on the tree yet: once everything it grows from is
 * open (so the next locked layer shows, but nothing further), or once any of
 * its decks has been played. The rest of the tree stays hidden until then.
 */
export function discovered(t: Topic, bests: DeckBests): boolean {
  return t.decks.some((d) => bests[d.id] !== undefined) || t.needs.every((id) => !whyLocked(deck(id), bests));
}

/** The deck a tap on a topic plays: the first open one not yet mastered, else the last one open (null: none is open). */
export function nextDeck(t: Topic, bests: DeckBests): Deck | null {
  const open = t.decks.filter((d) => !whyLocked(d, bests));
  return open.find((d) => !mastered(bests, d.id)) ?? open[open.length - 1] ?? null;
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

/** Where to read more about a card: its Wikipedia article, or a search for its answer (or question). */
export function readMore(card: Card): string {
  if (card.look) return `https://en.wikipedia.org/wiki/${encodeURIComponent(card.look.replace(/ /g, "_"))}`;
  const wordy = /[a-z]/i.test(card.answer) && !/^[\d−-]/.test(card.answer) && card.answer.split(/\s+/).length <= 6;
  const query = wordy ? card.answer : card.question.replace(/[…?]/g, "").trim();
  return `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`;
}

/** A card's four answers in a random order. */
export const choices = (card: Card, random: () => number) => shuffle([card.answer, ...card.wrong], random);

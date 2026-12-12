/**
 * Wisdom Cards: a training game of flashcards, like a quiz book. Pick a
 * deck, answer ten cards (four answers each), and turn each card over to see
 * the answer and a line about it (with a picture on some, and a longer
 * explanation and a link to read more). Eight or more right masters a deck,
 * which opens the decks that grow from it: general knowledge first, then
 * routes into maths, statistics, medicine and machine learning, science into
 * physics, biology and immunology, and the arts into literature, film,
 * music and philosophy. Deeper down, ten science decks after free university
 * courses (MIT OpenCourseWare, Yale): classical mechanics, thermodynamics,
 * quantum mechanics, cosmology, geology, climate, materials, evolution,
 * ecology and microbiology. Harder decks are worth more.
 *
 * The questions are in wisdom-decks.ts, wisdom-decks-2.ts and wisdom-decks-3.ts (with lines for
 * the older cards in wisdom-why.ts and their pictures in wisdom-pics.ts).
 * Adding a deck: add its cards there and its place in the tree here.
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
  type RawCard,
} from "./wisdom-decks";
import { BIOSTAT, DRAMA, EPIDEMIOLOGY, FILM, IMMUNOLOGY, LLMS, ML, MUSIC, NOVELS, PHILOSOPHY, POETRY, WORLDLIT } from "./wisdom-decks-2";
import { CLIMATE, COSMOLOGY, ECOLOGY, EVOLUTION, GEOLOGY, MATERIALS, MECHANICS, MICROBIO, QUANTUM, THERMO } from "./wisdom-decks-3";
import { ARCHITECTURE, ART, CS, ECONOMICS, LINALG, MYTHOLOGY, OCEANOGRAPHY, PHARMACOLOGY, PSYCHOLOGY, THEORY } from "./wisdom-decks-4";
import { CARD_PICS, type PicId } from "./wisdom-pics";
import { CARD_WHY } from "./wisdom-why";

export type DeckId =
  | "gk1"
  | "gk2"
  | "gk3"
  | "maths"
  | "science"
  | "stats"
  | "physics"
  | "molbio"
  | "anatomy"
  | "geography"
  | "history"
  | "algebra"
  | "geometry"
  | "chemistry"
  | "space"
  | "calculus"
  | "probability"
  | "organic"
  | "electro"
  | "genetics"
  | "cells"
  | "physiology"
  | "inference"
  | "modern"
  | "biochem"
  | "neuro"
  | "biostat"
  | "epidemiology"
  | "immunology"
  | "ml"
  | "llms"
  | "novels"
  | "poetry"
  | "drama"
  | "worldlit"
  | "film"
  | "philosophy"
  | "music"
  | "mechanics"
  | "thermo"
  | "quantum"
  | "cosmology"
  | "geology"
  | "climate"
  | "materials"
  | "evolution"
  | "ecology"
  | "microbio"
  | "art"
  | "architecture"
  | "theory"
  | "cs"
  | "linalg"
  | "economics"
  | "psychology"
  | "mythology"
  | "oceanography"
  | "pharmacology";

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

const cards = (deck: DeckId, raw: RawCard[]): Card[] =>
  raw.map(([question, answer, w1, w2, w3, why, extras], i) => {
    const id = `${deck}-${i + 1}`;
    return { id, question, answer, wrong: [w1, w2, w3], why: why ?? CARD_WHY[id], more: extras?.more, pic: extras?.pic ?? CARD_PICS[id], look: extras?.look };
  });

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
  { id: "geography", name: "Geography", emoji: "🗺️", blurb: "Rivers, mountains, deserts, capitals and the lines on the globe.", tier: 4, needs: ["gk3"], worth: 3, cards: cards("geography", GEOGRAPHY) },
  { id: "history", name: "World History", emoji: "🏛️", blurb: "From the first writing to the fall of the Berlin Wall.", tier: 4, needs: ["gk3"], worth: 3, cards: cards("history", HISTORY) },
  { id: "algebra", name: "Algebra", emoji: "🔣", blurb: "Equations, factoring, slopes and functions.", tier: 4, needs: ["maths"], worth: 3, cards: cards("algebra", ALGEBRA) },
  { id: "geometry", name: "Geometry", emoji: "📐", blurb: "Angles, areas, volumes and Pythagoras.", tier: 4, needs: ["maths"], worth: 3, cards: cards("geometry", GEOMETRY) },
  { id: "chemistry", name: "Chemistry", emoji: "⚗️", blurb: "Elements, bonds, acids and reactions.", tier: 4, needs: ["science"], worth: 3, cards: cards("chemistry", CHEMISTRY) },
  { id: "space", name: "Earth & Space", emoji: "🔭", blurb: "Planets, stars, galaxies and the age of everything.", tier: 4, needs: ["science"], worth: 3, cards: cards("space", SPACE) },
  { id: "calculus", name: "Calculus", emoji: "∫", blurb: "Derivatives, integrals and limits.", tier: 5, needs: ["algebra"], worth: 4, cards: cards("calculus", CALCULUS) },
  { id: "probability", name: "Probability", emoji: "🎲", blurb: "Dice, cards, counting and Bayes.", tier: 5, needs: ["stats"], worth: 4, cards: cards("probability", PROBABILITY) },
  { id: "organic", name: "Organic Chemistry", emoji: "🧪", blurb: "Carbon's chains and rings: alcohols, acids, polymers.", tier: 5, needs: ["chemistry"], worth: 4, cards: cards("organic", ORGANIC) },
  { id: "electro", name: "Electricity & Magnetism", emoji: "⚡", blurb: "Circuits, magnets, motors and induction.", tier: 5, needs: ["physics"], worth: 4, cards: cards("electro", ELECTRO) },
  { id: "genetics", name: "Genetics", emoji: "🧬", blurb: "Genes, alleles, inheritance and mutation.", tier: 5, needs: ["molbio"], worth: 4, cards: cards("genetics", GENETICS) },
  { id: "cells", name: "Cell Biology", emoji: "🦠", blurb: "Organelles, membranes and how cells live and die.", tier: 5, needs: ["molbio"], worth: 4, cards: cards("cells", CELLS) },
  { id: "physiology", name: "Physiology", emoji: "❤️", blurb: "How the body works: blood, hormones, breathing and digestion.", tier: 5, needs: ["anatomy"], worth: 4, cards: cards("physiology", PHYSIOLOGY) },
  { id: "inference", name: "Statistical Inference", emoji: "📈", blurb: "Confidence intervals, tests, errors and experiments.", tier: 6, needs: ["probability"], worth: 5, cards: cards("inference", INFERENCE) },
  { id: "modern", name: "Modern Physics", emoji: "⚛️", blurb: "Relativity, quanta and the nucleus.", tier: 6, needs: ["electro"], worth: 5, cards: cards("modern", MODERN) },
  { id: "biochem", name: "Biochemistry", emoji: "🧫", blurb: "Enzymes, energy and the molecules of life.", tier: 6, needs: ["organic", "cells"], worth: 5, cards: cards("biochem", BIOCHEM) },
  { id: "neuro", name: "Neuroscience", emoji: "🧠", blurb: "Neurons, synapses and the brain.", tier: 6, needs: ["physiology"], worth: 5, cards: cards("neuro", NEURO) },
  // Medicine and data.
  { id: "biostat", name: "Biostatistics", emoji: "🩺", blurb: "Tests, trials, survival curves and the numbers behind medicine.", tier: 5, needs: ["stats"], worth: 4, cards: cards("biostat", BIOSTAT) },
  { id: "epidemiology", name: "Epidemiology", emoji: "😷", blurb: "How diseases spread, and how we track down their causes.", tier: 6, needs: ["biostat"], worth: 5, cards: cards("epidemiology", EPIDEMIOLOGY) },
  { id: "immunology", name: "Immunology", emoji: "💉", blurb: "Antibodies, T cells, vaccines and allergies.", tier: 6, needs: ["cells"], worth: 5, cards: cards("immunology", IMMUNOLOGY) },
  // Machine learning.
  { id: "ml", name: "Machine Learning", emoji: "🤖", blurb: "Training, testing, overfitting and neural networks.", tier: 6, needs: ["probability", "calculus"], worth: 5, cards: cards("ml", ML) },
  { id: "llms", name: "Language Models", emoji: "💬", blurb: "Tokens, transformers, attention: how chatbots (LLMs) work.", tier: 7, needs: ["ml"], worth: 6, cards: cards("llms", LLMS) },
  // The arts.
  { id: "novels", name: "Classic Novels", emoji: "📚", blurb: "Austen, Dickens, Tolstoy, Orwell and more.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("novels", NOVELS) },
  { id: "film", name: "Film", emoji: "🎬", blurb: "Great directors, classic films and how movies are made.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("film", FILM) },
  { id: "music", name: "Music", emoji: "🎵", blurb: "Notes, scales, instruments and great composers.", tier: 3, needs: ["gk2"], worth: 2, cards: cards("music", MUSIC) },
  { id: "poetry", name: "Poetry", emoji: "🪶", blurb: "Sonnets, haiku, metre and the poets who made them.", tier: 4, needs: ["novels"], worth: 3, cards: cards("poetry", POETRY) },
  { id: "drama", name: "Plays & Drama", emoji: "🎭", blurb: "From the Greeks and Shakespeare to Ibsen, Beckett and Miller.", tier: 4, needs: ["novels"], worth: 3, cards: cards("drama", DRAMA) },
  { id: "philosophy", name: "Philosophy", emoji: "🤔", blurb: "Socrates to Sartre: knowledge, right and wrong, and the big questions.", tier: 4, needs: ["gk3"], worth: 3, cards: cards("philosophy", PHILOSOPHY) },
  { id: "worldlit", name: "World Literature", emoji: "🌏", blurb: "Epics and novels from every corner of the world.", tier: 5, needs: ["poetry", "drama"], worth: 4, cards: cards("worldlit", WORLDLIT) },
  // Deeper science, after free university courses.
  { id: "thermo", name: "Thermodynamics", emoji: "🔥", blurb: "Heat, entropy, engines and the statistics of atoms (after MIT's 8.044).", tier: 5, needs: ["physics", "chemistry"], worth: 4, cards: cards("thermo", THERMO) },
  { id: "materials", name: "Materials Science", emoji: "🔩", blurb: "Metals, semiconductors, crystals and polymers (after MIT's 3.091).", tier: 5, needs: ["chemistry", "physics"], worth: 4, cards: cards("materials", MATERIALS) },
  { id: "geology", name: "Geology", emoji: "🌋", blurb: "Plate tectonics, rocks, earthquakes and deep time (after MIT's 12.001).", tier: 5, needs: ["space", "chemistry"], worth: 4, cards: cards("geology", GEOLOGY) },
  { id: "ecology", name: "Ecology", emoji: "🐝", blurb: "Food webs, populations, niches and ecosystems (after Yale's open course on evolution and ecology).", tier: 5, needs: ["science", "geography"], worth: 4, cards: cards("ecology", ECOLOGY) },
  { id: "mechanics", name: "Classical Mechanics", emoji: "⚙️", blurb: "Newton's laws, energy, momentum, orbits and beyond (after MIT's 8.01).", tier: 6, needs: ["physics", "calculus"], worth: 5, cards: cards("mechanics", MECHANICS) },
  { id: "climate", name: "Climate Science", emoji: "🌡️", blurb: "The greenhouse effect, feedbacks, oceans and ice ages (after MIT's Global Warming Science).", tier: 6, needs: ["geology", "thermo"], worth: 5, cards: cards("climate", CLIMATE) },
  { id: "evolution", name: "Evolution", emoji: "🦕", blurb: "Natural selection, drift, speciation and the tree of life (after Yale's open course on evolution).", tier: 6, needs: ["genetics"], worth: 5, cards: cards("evolution", EVOLUTION) },
  { id: "microbio", name: "Microbiology", emoji: "🦠", blurb: "Bacteria, viruses, antibiotics and the microbes living in us.", tier: 6, needs: ["cells"], worth: 5, cards: cards("microbio", MICROBIO) },
  { id: "quantum", name: "Quantum Mechanics", emoji: "🌀", blurb: "Wavefunctions, uncertainty, tunnelling and entanglement (after MIT's 8.04).", tier: 7, needs: ["modern"], worth: 6, cards: cards("quantum", QUANTUM) },
  { id: "cosmology", name: "Cosmology", emoji: "🌌", blurb: "The Big Bang, the cosmic background, dark matter and dark energy (after MIT's 8.286).", tier: 7, needs: ["space", "modern"], worth: 6, cards: cards("cosmology", COSMOLOGY) },
  // Ten more, filling out the branches.
  { id: "art", name: "Art History", emoji: "🎨", blurb: "Cave paintings to Pop Art: the great painters, movements and masterpieces (after Smarthistory's free course).", tier: 3, needs: ["gk2"], worth: 2, cards: cards("art", ART) },
  { id: "architecture", name: "Architecture", emoji: "🏗️", blurb: "Columns, arches, domes and skyscrapers, and who built them (after MIT's A Global History of Architecture).", tier: 4, needs: ["art"], worth: 3, cards: cards("architecture", ARCHITECTURE) },
  { id: "theory", name: "Music Theory", emoji: "🎼", blurb: "Scales, intervals, chords, keys and rhythm: how music works (after MIT's 21M.051).", tier: 4, needs: ["music"], worth: 3, cards: cards("theory", THEORY) },
  { id: "cs", name: "Computer Science", emoji: "💻", blurb: "Binary, algorithms, data structures and what computers can't do (after Harvard's CS50).", tier: 4, needs: ["maths"], worth: 3, cards: cards("cs", CS) },
  { id: "linalg", name: "Linear Algebra", emoji: "🧮", blurb: "Vectors, matrices, determinants and eigenvalues (after MIT's 18.06 with Gilbert Strang).", tier: 5, needs: ["algebra", "geometry"], worth: 4, cards: cards("linalg", LINALG) },
  { id: "economics", name: "Economics", emoji: "💰", blurb: "Supply and demand, money, trade and game theory (after MIT's 14.01 and 14.02).", tier: 5, needs: ["history"], worth: 4, cards: cards("economics", ECONOMICS) },
  { id: "psychology", name: "Psychology", emoji: "💭", blurb: "Learning, memory, biases and how minds grow (after Yale's open Introduction to Psychology).", tier: 5, needs: ["philosophy"], worth: 4, cards: cards("psychology", PSYCHOLOGY) },
  { id: "mythology", name: "Myths & Legends", emoji: "🔱", blurb: "Gods, heroes and monsters of Greek, Norse, Egyptian and other myths (after Harvard's The Ancient Greek Hero).", tier: 5, needs: ["history"], worth: 4, cards: cards("mythology", MYTHOLOGY) },
  { id: "oceanography", name: "Oceanography", emoji: "🌊", blurb: "Tides, currents, the deep sea and a warming ocean (after MIT's courses on the oceans).", tier: 6, needs: ["geology", "geography"], worth: 5, cards: cards("oceanography", OCEANOGRAPHY) },
  { id: "pharmacology", name: "Pharmacology", emoji: "💊", blurb: "How medicines work: receptors, doses, half-lives and interactions (after Harvard and MIT's HST.151).", tier: 7, needs: ["biochem", "physiology"], worth: 6, cards: cards("pharmacology", PHARMACOLOGY) },
];

export const isDeckId = (v: unknown): v is DeckId => typeof v === "string" && DECKS.some((d) => d.id === v);
export const deck = (id: DeckId) => DECKS.find((d) => d.id === id)!;

/** Where a deck sits in the tree: its column (by tier) and its row (may be fractional). */
export interface TreeSpot {
  col: number;
  row: number;
}

/**
 * The tree's main branches, top to bottom. A deck belongs to the branch its
 * first need grows from (Physics, from Maths and Science, is on the Maths
 * branch, next to Science).
 */
const BRANCHES: string[] = ["maths", "science", "gk3", "novels", "film", "music", "art"];
/** Extra room between two branches, in rows. */
const BRANCH_GAP = 0.4;

/**
 * Lays the decks out as a tree growing left to right: one column per tier,
 * each branch kept together, and each deck between the decks it grows from
 * and the ones that grow from it (centred on its branches, like a tree), a
 * row apart at least. Rows
 * settle over repeated sweeps; each column is spread out as little as it
 * can be.
 */
export function deckTree(decks: readonly Deck[] = DECKS): { spots: Record<string, TreeSpot>; cols: number; rows: number } {
  const byId = new Map(decks.map((d) => [d.id as string, d]));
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
  columns.forEach((col, c) => col.forEach((d) => (spots[d.id] = { col: c, row: row.get(d.id)! - low })));
  return { spots, cols: columns.length, rows: Math.max(...Object.values(spots).map((s) => s.row)) + 1 };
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

/** Where to read more about a card: its Wikipedia article, or a search for its answer (or question). */
export function readMore(card: Card): string {
  if (card.look) return `https://en.wikipedia.org/wiki/${encodeURIComponent(card.look.replace(/ /g, "_"))}`;
  const wordy = /[a-z]/i.test(card.answer) && !/^[\d−-]/.test(card.answer) && card.answer.split(/\s+/).length <= 6;
  const query = wordy ? card.answer : card.question.replace(/[…?]/g, "").trim();
  return `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(query)}`;
}

/** A card's four answers in a random order. */
export const choices = (card: Card, random: () => number) => shuffle([card.answer, ...card.wrong], random);

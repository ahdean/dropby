/**
 * What the owl and the alpaca make of your answers: where you sit on the
 * alignment chart, your four-letter type, and your Enneagram type and wing.
 * Also which question each asks next.
 *
 * Answers are kept by question id: `owl` and `type` hold the chosen
 * option's index, `ennea` the index into ENNEA_ANSWERS.
 */
import { ENNEA_ANSWERS, ENNEA_STATEMENTS, OWL_QUESTIONS, TYPE_QUESTIONS, type Axis, type EnneaType, type Letter, type OwlQuestion, type TypeQuestion, type EnneaStatement } from "./questions";

export interface Answers {
  owl: Record<string, number>;
  type: Record<string, number>;
  ennea: Record<string, number>;
}

export const noAnswers = (): Answers => ({ owl: {}, type: {}, ennea: {} });

/** Stored answers made whole (unknown questions and impossible answers dropped). */
export function cleanAnswers(raw: unknown): Answers {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Answers, Record<string, unknown>>>;
  const pick = (part: Record<string, unknown> | undefined, valid: (id: string, v: number) => boolean) =>
    Object.fromEntries(Object.entries(part ?? {}).filter(([id, v]) => typeof v === "number" && Number.isInteger(v) && valid(id, v))) as Record<string, number>;
  return {
    owl: pick(r.owl, (id, v) => v >= 0 && v < (OWL_QUESTIONS.find((q) => q.id === id)?.options.length ?? 0)),
    type: pick(r.type, (id, v) => (v === 0 || v === 1) && TYPE_QUESTIONS.some((q) => q.id === id)),
    ennea: pick(r.ennea, (id, v) => v >= 0 && v < ENNEA_ANSWERS.length && ENNEA_STATEMENTS.some((s) => s.id === id)),
  };
}

// --- The alignment chart ------------------------------------------------------------------

export type Order = "Lawful" | "Neutral" | "Chaotic";
export type Morals = "Good" | "Neutral" | "Evil";

export interface Alignment {
  /** −1 (chaotic) to 1 (lawful). */
  law: number;
  /** −1 (evil) to 1 (good). */
  good: number;
  order: Order;
  morals: Morals;
  /** "Lawful Good", "True Neutral", "Chaotic Evil"… */
  name: string;
  count: number;
}

/** Leaning further than this either way puts you off the middle. */
const EDGE = 0.25;

export function alignment(a: Answers): Alignment {
  let law = 0;
  let good = 0;
  let count = 0;
  for (const q of OWL_QUESTIONS) {
    const i = a.owl[q.id];
    if (i === undefined) continue;
    law += q.options[i].law;
    good += q.options[i].good;
    count++;
  }
  law = count ? law / count : 0;
  good = count ? good / count : 0;
  const order: Order = law >= EDGE ? "Lawful" : law <= -EDGE ? "Chaotic" : "Neutral";
  const morals: Morals = good >= EDGE ? "Good" : good <= -EDGE ? "Evil" : "Neutral";
  const name = order === "Neutral" && morals === "Neutral" ? "True Neutral" : `${order} ${morals}`;
  return { law, good, order, morals, name, count };
}

export const ALIGNMENT_BLURBS: Record<string, string> = {
  "Lawful Good": "Does the right thing, the right way. Keeps promises and protects the weak.",
  "Neutral Good": "Does good, by whatever path works best. Kind first, rules second.",
  "Chaotic Good": "A kind heart that follows its conscience, not the rulebook.",
  "Lawful Neutral": "Believes in order, duty and fairness above all.",
  "True Neutral": "Balanced: weighs each case on its own, without taking sides.",
  "Chaotic Neutral": "Free as the wind. Goes where curiosity leads.",
  "Lawful Evil": "Plays by the rules, and makes the rules work for them.",
  "Neutral Evil": "Looks after number one, whatever it takes.",
  "Chaotic Evil": "Does as they please, and the consequences be hanged.",
};

// --- The four letters ------------------------------------------------------------------------

export const AXES: { axis: Axis; letters: [Letter, Letter]; names: [string, string] }[] = [
  { axis: "EI", letters: ["E", "I"], names: ["Extravert", "Introvert"] },
  { axis: "SN", letters: ["S", "N"], names: ["Sensing", "Intuition"] },
  { axis: "TF", letters: ["T", "F"], names: ["Thinking", "Feeling"] },
  { axis: "JP", letters: ["J", "P"], names: ["Judging", "Perceiving"] },
];

export interface FourLetters {
  /** "ENFP"; a "?" for an axis with no answers yet. */
  type: string;
  /** For each axis, the share of answers for its first letter (0–1), and how many answers. */
  axes: Record<Axis, { first: number; count: number }>;
  count: number;
}

export function fourLetters(a: Answers): FourLetters {
  const axes = {} as FourLetters["axes"];
  let type = "";
  let count = 0;
  for (const { axis, letters } of AXES) {
    let first = 0;
    let n = 0;
    for (const q of TYPE_QUESTIONS.filter((x) => x.axis === axis)) {
      const i = a.type[q.id];
      if (i === undefined) continue;
      n++;
      if (q.options[i].letter === letters[0]) first++;
    }
    axes[axis] = { first: n ? first / n : 0.5, count: n };
    count += n;
    // A tie goes to the second letter (I, N, F or P).
    type += n === 0 ? "?" : first / n > 0.5 ? letters[0] : letters[1];
  }
  return { type, axes, count };
}

export const TYPE_BLURBS: Record<string, [string, string]> = {
  ISTJ: ["the Keeper", "Dependable and thorough. Keeps promises and keeps things running."],
  ISFJ: ["the Carer", "Quietly looks after everyone, and remembers what matters to them."],
  INFJ: ["the Seer", "A deep idealist who sees what people could become."],
  INTJ: ["the Strategist", "Long plans, high standards, and a mind always working."],
  ISTP: ["the Fixer", "Hands-on and calm in a crisis. Takes things apart to see how they work."],
  ISFP: ["the Artist", "Gentle and easygoing, living by their own values."],
  INFP: ["the Dreamer", "Guided by heart and ideals; full of quiet imagination."],
  INTP: ["the Puzzler", "Loves ideas for their own sake, and a good puzzle most of all."],
  ESTP: ["the Daredevil", "Quick, bold and in the moment. First to jump in."],
  ESFP: ["the Entertainer", "Brings the fun, the music and the snacks."],
  ENFP: ["the Spark", "Enthusiastic, warm and bursting with ideas."],
  ENTP: ["the Debater", "Loves a challenge, a new idea, and arguing the other side."],
  ESTJ: ["the Organiser", "Gets everyone moving and the job done properly."],
  ESFJ: ["the Host", "Brings people together and makes sure everyone's looked after."],
  ENFJ: ["the Mentor", "Inspires and encourages; sees the best in people."],
  ENTJ: ["the Commander", "Takes charge, makes plans, and gets results."],
};

// --- The Enneagram ---------------------------------------------------------------------------

export const ENNEA_NAMES: Record<EnneaType, [string, string]> = {
  1: ["the Reformer", "Principled and purposeful, wanting things to be right."],
  2: ["the Helper", "Caring and generous, wanting to be needed and loved."],
  3: ["the Achiever", "Driven and adaptable, wanting to succeed and shine."],
  4: ["the Individualist", "Expressive and sensitive, wanting to be truly themselves."],
  5: ["the Investigator", "Curious and private, wanting to understand everything."],
  6: ["the Loyalist", "Committed and careful, wanting safety and people to trust."],
  7: ["the Enthusiast", "Lively and spontaneous, wanting fun and freedom."],
  8: ["the Challenger", "Strong and direct, wanting to be in control of their own life."],
  9: ["the Peacemaker", "Easygoing and accepting, wanting peace inside and out."],
};

export interface Enneagram {
  /** Their type (null before any answers), and their wing (the stronger of the two types beside it). */
  type: EnneaType | null;
  wing: EnneaType | null;
  /** How strongly each type came out (0–1, its share of the most it could have scored so far). */
  scores: Record<EnneaType, number>;
  count: number;
}

const TYPES: EnneaType[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const neighbours = (t: EnneaType): [EnneaType, EnneaType] => [(t === 1 ? 9 : t - 1) as EnneaType, (t === 9 ? 1 : t + 1) as EnneaType];

export function enneagram(a: Answers): Enneagram {
  const scores = {} as Record<EnneaType, number>;
  const points = {} as Record<EnneaType, number>;
  let count = 0;
  for (const t of TYPES) {
    let got = 0;
    let most = 0;
    for (const s of ENNEA_STATEMENTS.filter((x) => x.type === t)) {
      const i = a.ennea[s.id];
      if (i === undefined) continue;
      got += ENNEA_ANSWERS[i].weight;
      most += 2;
      count++;
    }
    scores[t] = most ? got / most : 0;
    points[t] = got;
  }
  if (count === 0) return { type: null, wing: null, scores, count };
  // The strongest type; between equals, the one with more answers behind it.
  const type = TYPES.reduce((best, t) => (scores[t] > scores[best] || (scores[t] === scores[best] && points[t] > points[best]) ? t : best), 1 as EnneaType);
  const [left, right] = neighbours(type);
  const wing = scores[left] >= scores[right] ? left : right;
  return { type, wing, scores, count };
}

// --- What to ask next ---------------------------------------------------------------------------

const shuffled = <T,>(list: T[], rand: () => number) =>
  list
    .map((x) => ({ x, k: rand() }))
    .sort((a, b) => a.k - b.k)
    .map((p) => p.x);

/** The owl's next question (one not answered yet), or null when they're all answered. */
export function nextOwlQuestion(a: Answers, rand: () => number = Math.random): OwlQuestion | null {
  return shuffled(
    OWL_QUESTIONS.filter((q) => a.owl[q.id] === undefined),
    rand,
  )[0] ?? null;
}

export type AlpacaQuestion = { kind: "type"; q: TypeQuestion } | { kind: "ennea"; q: EnneaStatement };

/**
 * The alpaca's next question: from whichever of the two sets is less far
 * along, and within it from the letter pair (or Enneagram type) with the
 * fewest answers, so every part of the results fills in evenly.
 */
export function nextAlpacaQuestion(a: Answers, rand: () => number = Math.random): AlpacaQuestion | null {
  const typeLeft = TYPE_QUESTIONS.filter((q) => a.type[q.id] === undefined);
  const enneaLeft = ENNEA_STATEMENTS.filter((s) => a.ennea[s.id] === undefined);
  if (!typeLeft.length && !enneaLeft.length) return null;
  const typeDone = 1 - typeLeft.length / TYPE_QUESTIONS.length;
  const enneaDone = 1 - enneaLeft.length / ENNEA_STATEMENTS.length;
  if (typeLeft.length && (!enneaLeft.length || typeDone <= enneaDone)) {
    const answered = (axis: Axis) => TYPE_QUESTIONS.filter((q) => q.axis === axis && a.type[q.id] !== undefined).length;
    const axis = AXES.map((x) => x.axis)
      .filter((ax) => typeLeft.some((q) => q.axis === ax))
      .sort((p, q) => answered(p) - answered(q))[0];
    return { kind: "type", q: shuffled(typeLeft.filter((q) => q.axis === axis), rand)[0] };
  }
  const answered = (t: EnneaType) => ENNEA_STATEMENTS.filter((s) => s.type === t && a.ennea[s.id] !== undefined).length;
  const type = TYPES.filter((t) => enneaLeft.some((s) => s.type === t)).sort((p, q) => answered(p) - answered(q))[0];
  return { kind: "ennea", q: shuffled(enneaLeft.filter((s) => s.type === type), rand)[0] };
}

/** How many questions each visitor has asked, and has left. */
export function progress(a: Answers) {
  return {
    owl: { done: Object.keys(a.owl).length, of: OWL_QUESTIONS.length },
    alpaca: { done: Object.keys(a.type).length + Object.keys(a.ennea).length, of: TYPE_QUESTIONS.length + ENNEA_STATEMENTS.length },
  };
}

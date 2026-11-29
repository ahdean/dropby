/**
 * The bond between two heroes: what makes each pair's game its own. It has a
 * name ("The Swift Lantern"), and in the arena each hero borrows a little of
 * the other's best attribute. The story also offers some choices only to
 * pairs who are strong enough together (see story.ts, `together`).
 */
import type { AttributeChange, AttributeId, Attributes } from "./attributes";
import type { Hero } from "./heroes";

const ADJECTIVE: Record<AttributeId, string> = {
  clever: "Clever",
  fast: "Swift",
  strong: "Iron",
  noble: "Noble",
  compassion: "Gentle",
  fearless: "Bold",
  inventive: "Tinkering",
  resilient: "Unbroken",
  hardWorking: "Tireless",
  honesty: "True",
  selflessness: "Giving",
  ambition: "Rising",
};

const NOUN: Record<AttributeId, string> = {
  clever: "Riddle",
  fast: "Wind",
  strong: "Anvil",
  noble: "Crown",
  compassion: "Hearth",
  fearless: "Flame",
  inventive: "Spark",
  resilient: "Mountain",
  hardWorking: "Plough",
  honesty: "Lantern",
  selflessness: "Bridge",
  ambition: "Star",
};

export interface Bond {
  name: string;
  /** What it means, in a sentence. */
  blurb: string;
  /** In the arena, each hero borrows from the other: +2 in the other hero's best attribute. */
  borrow: (forHero: Hero, otherHero: Hero) => AttributeChange;
}

/** The pair's bond. The same two heroes always make the same bond, whoever started the adventure. */
export function bondOf(a: Hero, b: Hero): Bond {
  const [first, second] = a.id <= b.id ? [a, b] : [b, a];
  const name = `The ${ADJECTIVE[first.primary[0]]} ${NOUN[second.primary[0]]}`;
  return {
    name,
    blurb: `${first.animal} and ${second.animal}: in the arena each borrows a little of the other's ${labelOf(second.primary[0])} and ${labelOf(first.primary[0])}.`,
    borrow: (_forHero, otherHero) => ({ [otherHero.primary[0]]: 2 }),
  };
}

function labelOf(id: AttributeId): string {
  return id === "hardWorking" ? "hard work" : id;
}

/** The two heroes' attributes added together (for choices that need the pair to be strong enough together). */
export function together(a: Attributes, b: Attributes): Attributes {
  const sum = { ...a };
  for (const id of Object.keys(sum) as AttributeId[]) sum[id] = a[id] + b[id];
  return sum;
}

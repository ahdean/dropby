/**
 * The two friends' team name: what makes each pair's adventure its own
 * ("The Sunny Oven", from Kai and Priya). It is just a name now: the people
 * have no special strengths for each other to borrow. The story also offers
 * some choices only to pairs who are strong enough together (see story.ts,
 * `together`), from what they've done, not who they are.
 */
import type { AttributeChange, AttributeId, Attributes } from "./attributes";
import type { Hero } from "./heroes";

export interface Bond {
  name: string;
  /** What it means, in a sentence. */
  blurb: string;
  /** Kept for the arena: nothing is borrowed any more. */
  borrow: (forHero: Hero, otherHero: Hero) => AttributeChange;
}

/** The pair's team name. The same two people always make the same name, whoever started the adventure. */
export function bondOf(a: Hero, b: Hero): Bond {
  const [first, second] = a.id <= b.id ? [a, b] : [b, a];
  const name = first.id === second.id ? `The Two ${first.name}s` : `The ${first.words[0]} ${second.words[1]}`;
  return {
    name,
    blurb: `${first.name} and ${second.name}'s team.`,
    borrow: () => ({}),
  };
}

/** The two heroes' attributes added together (for choices that need the pair to be strong enough together). */
export function together(a: Attributes, b: Attributes): Attributes {
  const sum = { ...a };
  for (const id of Object.keys(sum) as AttributeId[]) sum[id] = a[id] + b[id];
  return sum;
}

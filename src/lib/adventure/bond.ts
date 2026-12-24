/**
 * The two friends' team name ("The Merry Lanterns"): what makes each pair's
 * adventure its own. It comes from the two players, so it stays the same
 * however they change how they look, and it's the same for both of them.
 * The story also offers some choices only to pairs who are strong enough
 * together (see story.ts, `together`), from what they've done.
 */
import type { AttributeId, Attributes } from "./attributes";

export interface Bond {
  name: string;
  /** What it means, in a sentence. */
  blurb: string;
}

const ADJECTIVES = [
  "Merry", "Brave", "Sunny", "Gentle", "Lucky", "Golden", "Starry", "Misty", "Bold", "Clever", "Kind", "Jolly",
  "Breezy", "Cozy", "Sparkling", "Wandering", "Daring", "Quiet", "Swift", "Rosy", "Silver", "Wild", "Bright", "Sleepy",
];
const NOUNS = [
  "Lanterns", "Sparrows", "Otters", "Comets", "Pines", "Kettles", "Acorns", "Wrens", "Pebbles", "Ferns", "Fireflies", "Sails",
  "Willows", "Tides", "Larks", "Embers", "Puddles", "Meadows", "Biscuits", "Lighthouses", "Teacups", "Clovers", "Paddles", "Moonbeams",
];

/** A number from a text, the same every time. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The pair's team name, from the two players (the same whoever started the adventure). */
export function bondOf(a: string, b: string): Bond {
  const key = [a, b].sort().join("+");
  const h = hash(key);
  const name = `The ${ADJECTIVES[h % ADJECTIVES.length]} ${NOUNS[Math.floor(h / ADJECTIVES.length) % NOUNS.length]}`;
  return { name, blurb: "Your team's name." };
}

/** The two heroes' attributes added together (for choices that need the pair to be strong enough together). */
export function together(a: Attributes, b: Attributes): Attributes {
  const sum = { ...a };
  for (const id of Object.keys(sum) as AttributeId[]) sum[id] = a[id] + b[id];
  return sum;
}

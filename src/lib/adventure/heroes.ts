/**
 * The people a player can be: ten townsfolk of the lake town, men and women,
 * each just a person (a name, a line about them, what they like), with no
 * class, role or special strengths: everyone starts the same, and everything
 * after that comes from playing. Their pixel pictures are in
 * components/adventure/hero-art.ts.
 *
 * (The code still calls them heroes, as the game around them does.)
 */
import { flatAttributes, type Attributes } from "./attributes";

export type HeroId = "june" | "theo" | "priya" | "marcus" | "sofia" | "ezra" | "mei" | "hank" | "rosa" | "kai";

export interface Hero {
  id: HeroId;
  /** Their first name. */
  name: string;
  /** Their whole name. */
  fullName: string;
  pronoun: "she" | "he";
  /** A line about them. */
  blurb: string;
  likes: string;
  /** Two words for the pair's team name ("The Sunny Oven"): the first one's adjective, the second one's noun. */
  words: [string, string];
}

export const HEROES: readonly Hero[] = [
  {
    id: "june",
    name: "June",
    fullName: "June Alder",
    pronoun: "she",
    blurb: "Runs the community garden and hums while she weeds.",
    likes: "Sunflowers, rainy mornings, saving seeds",
    words: ["Green", "Garden"],
  },
  {
    id: "theo",
    name: "Theo",
    fullName: "Theo Marsh",
    pronoun: "he",
    blurb: "Fixes bikes and boats down by the dock, a wrench always in his pocket.",
    likes: "Old engines, fishing at dawn, strong coffee",
    words: ["Rusty", "Wrench"],
  },
  {
    id: "priya",
    name: "Priya",
    fullName: "Priya Raman",
    pronoun: "she",
    blurb: "Bakes before sunrise and knows everyone's order by heart.",
    likes: "Cardamom buns, crosswords, early walks",
    words: ["Warm", "Oven"],
  },
  {
    id: "marcus",
    name: "Marcus",
    fullName: "Marcus Bell",
    pronoun: "he",
    blurb: "Builds furniture and treehouses, and laughs loudest in any room.",
    likes: "Cedar shavings, barbecues, terrible puns",
    words: ["Sturdy", "Beam"],
  },
  {
    id: "sofia",
    name: "Sofia",
    fullName: "Sofia Reyes",
    pronoun: "she",
    blurb: "Plays guitar at the café on Fridays and writes songs about the lake.",
    likes: "Late-night jams, thrift shops, mango",
    words: ["Merry", "Song"],
  },
  {
    id: "ezra",
    name: "Ezra",
    fullName: "Ezra Quinn",
    pronoun: "he",
    blurb: "Reads on the library steps and is terrible at hiding snacks.",
    likes: "Mystery novels, star maps, apple pie",
    words: ["Quiet", "Page"],
  },
  {
    id: "mei",
    name: "Mei",
    fullName: "Mei Lin",
    pronoun: "she",
    blurb: "Delivers the mail by bike, the fastest in town, rain or shine.",
    likes: "Shortcuts, dumplings, postcards from far away",
    words: ["Swift", "Bell"],
  },
  {
    id: "hank",
    name: "Hank",
    fullName: "Hank Okafor",
    pronoun: "he",
    blurb: "A retired sailor with exactly three stories, told often and well.",
    likes: "Knots, chess in the park, the first warm day",
    words: ["Salty", "Anchor"],
  },
  {
    id: "rosa",
    name: "Rosa",
    fullName: "Rosa Duarte",
    pronoun: "she",
    blurb: "Mechanic with grease on her nose, bringing old cars back to life.",
    likes: "Loud music, road trips, a job done right",
    words: ["Bright", "Spark"],
  },
  {
    id: "kai",
    name: "Kai",
    fullName: "Kai Kealoha",
    pronoun: "he",
    blurb: "Lifeguard and swim teacher, sunburned nose every summer.",
    likes: "Big waves, ukulele, shave ice",
    words: ["Sunny", "Wave"],
  },
];

/** Heroes from before they were people (animals): each became one of the townsfolk, so adventures carry on. */
export const LEGACY_HEROES: Readonly<Record<string, HeroId>> = {
  "mara-ranger": "june",
  "bulldog-knight": "marcus",
  "alpaca-healer": "priya",
  "owl-sage": "ezra",
  "fox-tinkerer": "rosa",
  "tortoise-guardian": "hank",
  "rabbit-scout": "mei",
  "raccoon-rogue": "theo",
};

/** A stored hero id as one of today's people (an old animal id becomes its person). */
export function personId(id: string | null | undefined): HeroId | null {
  if (!id) return null;
  if (HEROES.some((h) => h.id === id)) return id as HeroId;
  return LEGACY_HEROES[id] ?? null;
}

export function hero(id: string | null | undefined): Hero | undefined {
  const person = personId(id);
  return person ? HEROES.find((h) => h.id === person) : undefined;
}

/** One of today's people (for choosing). */
export function isHeroId(value: unknown): value is HeroId {
  return HEROES.some((h) => h.id === value);
}

/** Where everyone's attributes start: the same for all, 3 in everything. */
export function heroAttributes(): Attributes {
  return flatAttributes(3);
}

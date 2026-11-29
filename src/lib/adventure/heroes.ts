/**
 * The heroes a player can choose: animals of wheet's world, each with a role.
 * A hero sets where a player's attributes start; everything after that comes
 * from playing. Their pixel pictures are in components/adventure/hero-art.ts.
 */
import { flatAttributes, type AttributeId, type Attributes } from "./attributes";

export type HeroId = "mara-ranger" | "bulldog-knight" | "alpaca-healer" | "owl-sage" | "fox-tinkerer" | "tortoise-guardian" | "rabbit-scout" | "raccoon-rogue";

export interface Hero {
  id: HeroId;
  name: string;
  animal: string;
  role: string;
  blurb: string;
  /** Much stronger in these two (+4)… */
  primary: [AttributeId, AttributeId];
  /** …stronger in these (+2)… */
  secondary: [AttributeId, AttributeId];
  /** …and a little weaker in this one (−1). */
  weakness: AttributeId;
}

export const HEROES: readonly Hero[] = [
  {
    id: "mara-ranger",
    name: "Mara Ranger",
    animal: "Mara",
    role: "Ranger",
    blurb: "A long-legged scout from the grasslands, first to spot anything.",
    primary: ["fast", "clever"],
    secondary: ["fearless", "honesty"],
    weakness: "strong",
  },
  {
    id: "bulldog-knight",
    name: "Bulldog Knight",
    animal: "Bulldog",
    role: "Knight",
    blurb: "Stubborn, loyal and very hard to knock over.",
    primary: ["strong", "noble"],
    secondary: ["fearless", "resilient"],
    weakness: "fast",
  },
  {
    id: "alpaca-healer",
    name: "Alpaca Healer",
    animal: "Alpaca",
    role: "Healer",
    blurb: "Calm, warm and always carrying a spare blanket.",
    primary: ["compassion", "selflessness"],
    secondary: ["resilient", "honesty"],
    weakness: "ambition",
  },
  {
    id: "owl-sage",
    name: "Owl Sage",
    animal: "Owl",
    role: "Sage",
    blurb: "Has read every book in the valley, some twice.",
    primary: ["clever", "honesty"],
    secondary: ["noble", "inventive"],
    weakness: "fast",
  },
  {
    id: "fox-tinkerer",
    name: "Fox Tinkerer",
    animal: "Fox",
    role: "Tinkerer",
    blurb: "Builds gadgets from whatever is lying around.",
    primary: ["inventive", "ambition"],
    secondary: ["clever", "fast"],
    weakness: "honesty",
  },
  {
    id: "tortoise-guardian",
    name: "Tortoise Guardian",
    animal: "Tortoise",
    role: "Guardian",
    blurb: "Slow and steady, and never, ever gives up.",
    primary: ["resilient", "hardWorking"],
    secondary: ["strong", "selflessness"],
    weakness: "fast",
  },
  {
    id: "rabbit-scout",
    name: "Rabbit Scout",
    animal: "Rabbit",
    role: "Scout",
    blurb: "Quick, kind and always looking out for the others.",
    primary: ["fast", "selflessness"],
    secondary: ["compassion", "fearless"],
    weakness: "strong",
  },
  {
    id: "raccoon-rogue",
    name: "Raccoon Rogue",
    animal: "Raccoon",
    role: "Rogue",
    blurb: "Charming, daring and a little too good with locks.",
    primary: ["ambition", "fearless"],
    secondary: ["fast", "inventive"],
    weakness: "honesty",
  },
];

export function hero(id: HeroId | null | undefined): Hero | undefined {
  return HEROES.find((h) => h.id === id);
}

export function isHeroId(value: unknown): value is HeroId {
  return HEROES.some((h) => h.id === value);
}

/** Where a hero's attributes start: 3 in everything, +4, +2, −1. */
export function heroAttributes(h: Hero): Attributes {
  const attributes = flatAttributes(3);
  for (const id of h.primary) attributes[id] += 4;
  for (const id of h.secondary) attributes[id] += 2;
  attributes[h.weakness] -= 1;
  return attributes;
}

/**
 * The training games: what each is called, what kind of game it is, which
 * attributes a score trains, and what it brings the village. A score of
 * about 10 is a decent round in every game; scores are capped at 500.
 *
 * Adding a game: add it here, and its screen in components/adventure/Training.tsx.
 */
import type { AttributeId } from "./attributes";
import type { Resource } from "./town";

export type GameId = "snake" | "nback" | "td" | "cards" | "crunch" | "lake" | "trail" | "siege" | "ants" | "flock";

export type GameKind = "Agility" | "Memory" | "Strategy" | "Wisdom" | "Maths" | "Nature" | "History" | "Physics";

export interface TrainingGame {
  id: GameId;
  name: string;
  emoji: string;
  kind: GameKind;
  blurb: string;
  /** Training points per point of score, for each attribute it trains. */
  trains: Partial<Record<AttributeId, number>>;
  /** What each point of score brings the village (fractions add up). */
  brings: Partial<Record<Resource, number>>;
}

export const GAMES: readonly TrainingGame[] = [
  { id: "snake", name: "Snake", emoji: "🐍", kind: "Agility", blurb: "Eat, grow, don't bite your tail.", trains: { fast: 6, hardWorking: 3 }, brings: { timber: 0.5 } },
  { id: "nback", name: "Dual N-Back", emoji: "🧠", kind: "Memory", blurb: "Where was the square, what was the letter, n turns ago?", trains: { clever: 6, inventive: 3 }, brings: { crystal: 0.25 } },
  { id: "td", name: "Tower Defense", emoji: "🏰", kind: "Strategy", blurb: "Build a maze of towers to hold back the monsters.", trains: { inventive: 6, resilient: 4 }, brings: { timber: 0.35, crystal: 0.15 } },
  { id: "cards", name: "Wisdom Cards", emoji: "🃏", kind: "Wisdom", blurb: "Flashcards: general knowledge first, then maths, science and more.", trains: { clever: 6, honesty: 2 }, brings: { honey: 0.3, crystal: 0.1 } },
  { id: "crunch", name: "Number Crunch", emoji: "🔢", kind: "Maths", blurb: "Gobble the numbers that fit the rule; dodge the Grumbles.", trains: { clever: 4, fast: 3 }, brings: { crystal: 0.2 } },
  { id: "lake", name: "Wild Life", emoji: "🦊", kind: "Nature", blurb: "Be a real animal in a lake, jungle, mountains, plains, Arctic ice or desert: eat, flee or ignore what comes by.", trains: { fearless: 4, clever: 3 }, brings: { honey: 0.3, wool: 0.2 } },
  { id: "trail", name: "The Long Road", emoji: "🐪", kind: "History", blurb: "Lead a journey through history: supplies, choices, and what you learn on the way.", trains: { resilient: 5, ambition: 3 }, brings: { wool: 0.4 } },
  { id: "siege", name: "Siege Smash", emoji: "🪨", kind: "Physics", blurb: "Fling rocks to topple towers: a new theme every level.", trains: { strong: 5, inventive: 3 }, brings: { timber: 0.4, crystal: 0.1 } },
  { id: "flock", name: "Flock & Fangs", emoji: "🐑", kind: "Strategy", blurb: "Sheep against wolves: wall yourself in with farms (wolves can't fit through a one-tile gap), or be a wolf and bite your way in. Or battle base against base, up to five heroes a side.", trains: { inventive: 4, fearless: 4 }, brings: { wool: 0.4, timber: 0.1 } },
  { id: "ants", name: "Ant Hill", emoji: "🐜", kind: "Nature", blurb: "Grow an ant colony: dig, forage, and hold off the red ants.", trains: { hardWorking: 5, selflessness: 3 }, brings: { honey: 0.3, timber: 0.2 } },
];

export const isGameId = (v: unknown): v is GameId => typeof v === "string" && GAMES.some((g) => g.id === v);
export const game = (id: GameId) => GAMES.find((g) => g.id === id)!;

/** What a score brings the village (whole units). */
export function gameResources(id: GameId, score: number): Partial<Record<Resource, number>> {
  return Object.fromEntries(Object.entries(game(id).brings).map(([r, per]) => [r, Math.floor(score * (per ?? 0))]).filter(([, n]) => (n as number) > 0));
}

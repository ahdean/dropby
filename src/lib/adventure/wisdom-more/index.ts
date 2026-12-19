/**
 * Wisdom Cards: a fuller explanation for each card, by card id, shown under
 * “📖 More about this” once it's answered. Not the answer again, but what
 * fills in the topic round it: how it works, where it came from, what it
 * connects to, a famous example, a common mix-up. Kept apart from the cards
 * (wisdom.ts) and loaded only by the card screen when a round starts, so the
 * rest of the game doesn't carry it. (Cards with their own `more` keep it.)
 */
import { MORE as P01 } from "./p01";
import { MORE as P02 } from "./p02";
import { MORE as P03 } from "./p03";
import { MORE as P04 } from "./p04";
import { MORE as P05 } from "./p05";

export const CARD_MORE: Record<string, string> = { ...P01, ...P02, ...P03, ...P04, ...P05 };

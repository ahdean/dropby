/**
 * Every deck's study sheet, in the sheets' markup (lib/adventure/study-markup.ts),
 * a file a topic.
 */
import type { DeckId } from "../wisdom";
import calculus from "./calculus";

export const STUDY_SHEETS: Partial<Record<DeckId, string>> = {
  ...calculus,
};

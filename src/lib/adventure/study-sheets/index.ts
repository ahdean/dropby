/**
 * Every deck's study sheet, in the sheets' markup (lib/adventure/study-markup.ts),
 * a file a topic.
 */
import type { DeckId } from "../wisdom";
import calculus from "./calculus";
import film from "./film";
import geography from "./geography";
import gk from "./gk";
import history from "./history";
import maths from "./maths";
import music from "./music";
import novels from "./novels";
import science from "./science";

export const STUDY_SHEETS: Partial<Record<DeckId, string>> = {
  ...gk,
  ...maths,
  ...science,
  ...calculus,
  ...geography,
  ...history,
  ...novels,
  ...film,
  ...music,
};

/**
 * Every deck's study sheet, in the sheets' markup (lib/adventure/study-markup.ts),
 * a file a topic.
 */
import type { DeckId } from "../wisdom";
import algebra from "./algebra";
import anatomy from "./anatomy";
import architecture from "./architecture";
import calculus from "./calculus";
import cells from "./cells";
import chemistry from "./chemistry";
import cs from "./cs";
import drama from "./drama";
import economics from "./economics";
import electro from "./electro";
import film from "./film";
import geography from "./geography";
import geology from "./geology";
import geometry from "./geometry";
import gk from "./gk";
import history from "./history";
import immunology from "./immunology";
import materials from "./materials";
import maths from "./maths";
import microbio from "./microbio";
import ml from "./ml";
import modern from "./modern";
import music from "./music";
import neuro from "./neuro";
import novels from "./novels";
import oceanography from "./oceanography";
import pharmacology from "./pharmacology";
import physics from "./physics";
import probability from "./probability";
import psychology from "./psychology";
import quantum from "./quantum";
import science from "./science";
import space from "./space";
import stats from "./stats";
import worldlit from "./worldlit";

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
  ...stats,
  ...algebra,
  ...geometry,
  ...cs,
  ...physics,
  ...chemistry,
  ...anatomy,
  ...economics,
  ...psychology,
  ...drama,
  ...architecture,
  ...probability,
  ...electro,
  ...materials,
  ...geology,
  ...cells,
  ...worldlit,
  ...ml,
  ...modern,
  ...oceanography,
  ...neuro,
  ...immunology,
  ...microbio,
  ...quantum,
  ...pharmacology,
  ...space,
};

/**
 * The study sheets themselves (lib/adventure/study-sheets/, a file a
 * topic), read from their markup (study-markup.ts) when they're asked for.
 * Only the study pages use this, so the game's own code doesn't carry every
 * sheet.
 */
import { DECKS, type DeckId } from "./wisdom";
import { parseSheet, type Sheet } from "./study-markup";
import { STUDY_SHEETS } from "./study-sheets";

// --- The sheets ---------------------------------------------------------------------------------

const parsed = new Map<DeckId, Sheet>();

/** A deck's study sheet (null if it hasn't one). */
export function sheetFor(deck: DeckId): Sheet | null {
  const known = parsed.get(deck);
  if (known) return known;
  const src = STUDY_SHEETS[deck];
  if (!src) return null;
  const sheet = parseSheet(deck, src);
  parsed.set(deck, sheet);
  return sheet;
}

/** Decks with a sheet. */
export const SHEET_DECKS: DeckId[] = DECKS.map((d) => d.id).filter((id) => Boolean(STUDY_SHEETS[id]));

/** Each family of topics has its colour on the sheets (a colour, and a darker one for text). */
const FAMILIES: [string[], string, string][] = [
  [["maths", "stats", "algebra", "geometry", "calculus", "linalg", "probability", "inference", "cs", "ml", "llms"], "#2f6fd0", "#1b4c99"],
  [["science", "physics", "electro", "thermo", "mechanics", "modern", "quantum", "materials"], "#5b4fcf", "#3a2f9a"],
  [["chemistry", "organic", "biochem", "pharmacology"], "#0f8a7e", "#0a5e56"],
  [["space", "cosmology"], "#3d4f9f", "#263470"],
  [["molbio", "anatomy", "genetics", "cells", "physiology", "neuro", "immunology", "evolution", "microbio", "ecology", "biostat", "epidemiology"], "#2f9a52", "#1d6a37"],
  [["geography", "geology", "climate", "oceanography"], "#13859a", "#0b5c6b"],
  [["history", "economics", "mythology", "philosophy", "psychology"], "#b5651d", "#7a420f"],
  [["novels", "poetry", "drama", "worldlit"], "#b8323b", "#7d1f26"],
  [["film", "music", "theory", "art", "architecture"], "#b0457f", "#7a2c57"],
];

export function accentFor(topic: string): [string, string] {
  const f = FAMILIES.find(([ids]) => ids.includes(topic));
  return f ? [f[1], f[2]] : ["#4b5563", "#2b323c"];
}

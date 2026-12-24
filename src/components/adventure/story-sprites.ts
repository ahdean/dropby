/**
 * Pixel art for the story's films (film/world.tsx): the animals and
 * things in Chapter 1 (the people, Rook and Gran included, are in hero-art.ts). Each is rows of letters, one per
 * pixel, with its own palette ("." is see-through).
 */
import { sprite } from "@/components/mara/sprites";

/** The goose, facing right: wings down, and wings up. */
export const GOOSE_DOWN = sprite([
  "...........kkk....",
  "..........kwwwk...",
  "..........kwkwwoo.",
  "..........kwwwkoo.",
  "...........kwwk...",
  "...........kwwk...",
  "..........kwwk....",
  "..kkkkkkkkkwwk....",
  ".kwwwwwwwwwwwk....",
  "kwwwggggwwwwwk....",
  "kwwwwggggwwwk.....",
  ".kwwwwwwwwwk......",
  "..kkkkkkkkk.......",
  "....oo...oo.......",
]);
export const GOOSE_UP = sprite([
  "...........kkk....",
  "..........kwwwk...",
  "..........kwkwwoo.",
  "..........kwwwkoo.",
  "...........kwwk...",
  "...gg......kwwk...",
  "...kggg...kwwk....",
  "..kkkgggkkkwwk....",
  ".kwwwwwwwwwwwk....",
  "kwwwwwwwwwwwwk....",
  "kwwwwwwwwwwwk.....",
  ".kwwwwwwwwwk......",
  "..kkkkkkkkk.......",
  "....oo...oo.......",
]);
export const GOOSE_PALETTE = { k: "#2b2321", w: "#ffffff", g: "#c8c8d0", o: "#f08a2a" };

/** A fish, facing right. */
export const FISH = sprite([".kkkk.k", "kbbwbkk", "kbbbbkk", ".kkkk.k"]);
export const FISH_PALETTE = { k: "#2b3a4a", b: "#7fb0d0", w: "#ffffff" };

/** A phone. */
export const PHONE = sprite(["kkk", "kbk", "kbk", "kkk"]);
export const PHONE_PALETTE = { k: "#1a1a22", b: "#7fd0ff" };

/** A sharp shell in the sand. */
export const SHELL = sprite(["...k..", "..kwk.", ".kwpwk", "kkkkkk"]);
export const SHELL_PALETTE = { k: "#5a4a3a", w: "#f4ede0", p: "#e8a0a0" };

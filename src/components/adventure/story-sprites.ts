/**
 * Pixel art for the story's comic panels (StoryArt.tsx): the people and
 * things in Chapter 1 that aren't heroes. Each is rows of letters, one per
 * pixel, with its own palette ("." is see-through).
 */
import { sprite } from "@/components/mara/sprites";

/** Rook: a young crow in a red cap. */
export const ROOK = sprite([
  "....rrrrrrrr....",
  "...rrrrrrrrrr...",
  "..RRRRRRRRRRRR..",
  "...kbbbbbbbbk...",
  "..kbwkbbbbkwbk..",
  "..kbwwbbbbwwbk..",
  "..kbbbbyybbbbk..",
  "..kbbbyyyybbbk..",
  "...kbbbyybbbk...",
  "....kbbbbbbk....",
  "...kssssssssk...",
  "..kbsssssssbk...",
  ".kbbsssssssbbk..",
  ".kbbsssssssbbk..",
  "...kssssssssk...",
  "....yy....yy....",
]);
export const ROOK_PALETTE = { k: "#1a1a22", b: "#30303c", w: "#ffffff", y: "#e9b949", r: "#c9453b", R: "#8f2a22", s: "#4a78c2" };

/** Gran: in her yellow sou'wester and raincoat. */
export const GRAN = sprite([
  "....kkkkkkkk....",
  "...khhhhhhhhk...",
  "..khhhhhhhhhhk..",
  ".kkkkkkkkkkkkkk.",
  "..kwffffffffwk..",
  "..kwfeffffefwk..",
  "..kwffffffffwk..",
  "...kffmmmmffk...",
  "....kffffffk....",
  "...kcccccccck...",
  "..kcccccccccck..",
  ".kccccckkccccck.",
  ".kccccckkccccck.",
  ".kffccckkcccffk.",
  "..kcccckkcccck..",
  "...kkk....kkk...",
]);
export const GRAN_PALETTE = { k: "#2b2321", h: "#f2c230", c: "#e9b52a", w: "#f0f0f0", f: "#e8c4a0", e: "#2b2321", m: "#b5443b" };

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

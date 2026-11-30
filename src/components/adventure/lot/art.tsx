"use client";

import { memo, type ReactNode } from "react";
import { COLORS, GROUNDS, ITEM, LOT_H, LOT_W, WALLS, footprint, groundAt, hasWall, wallAt, type GroundId, type ItemId, type Lot, type PlacedItem, type WallId } from "@/lib/adventure/home";

/**
 * The pixel pictures of a lot: its ground, its walls and everything on it,
 * seen from above. Each tile is T × T units.
 *
 * Things are drawn from short lists of shapes (ART), in their own tiles,
 * unturned: "r x y w h colour" a rectangle, "c cx cy r colour" a circle,
 * "e cx cy rx ry colour" an ellipse, "p x,y x,y … colour" a polygon and
 * "l x1 y1 x2 y2 colour width" a line, separated by "|". Colours: T is the
 * thing's own colour (D darker, L lighter), the letters in INK, or #hex.
 */
export const T = 8;

const INK: Record<string, string> = {
  k: "#2b2321",
  o: "#fffaf0",
  w: "#a8743f",
  W: "#6a4428",
  l: "#c89a62",
  m: "#9a9aa2",
  M: "#55555e",
  g: "#bfe6ff",
  G: "#4f9a3a",
  H: "#6bbf59",
  s: "#00000030",
  y: "#f2c94c",
  r: "#c9453b",
  b: "#4a78c2",
  p: "#f2a8c0",
  e: "#c8c8d0",
};

/** A colour a little darker (amount < 0) or lighter. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const ch = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

const ART: Record<ItemId, string> = {
  sofa: "r 0.5 1 23 7 s|r 0.5 0.5 23 6.5 D|r 0.5 0.5 23 2.5 T|r 3 3 8.5 3.5 L|r 12.5 3 8.5 3.5 L|r 0.5 1 2.5 6 D|r 21 1 2.5 6 D",
  loveseat: "r 0.5 1 15 7 s|r 0.5 0.5 15 6.5 D|r 0.5 0.5 15 2.5 T|r 3 3 4.8 3.5 L|r 8.2 3 4.8 3.5 L|r 0.5 1 2.5 6 D|r 13 1 2.5 6 D",
  armchair: "r 0.5 1 7 7 s|r 0.5 0.5 7 7 D|r 0.5 0.5 7 2.5 T|r 2 3 4 3.5 L|r 0.5 1 1.5 6.5 D|r 6 1 1.5 6.5 D",
  beanbag: "e 4 5.2 3.4 2.6 s|e 4 4.8 3.4 2.8 D|e 4 4.2 3 2.4 T|e 3 3.4 1.2 0.8 L",
  coffeeTable: "r 1.5 2 13 5 s|r 1 1.5 14 4.5 D|r 1 1.5 14 3.6 T|r 3 2.3 3 1.8 o|c 11 3.2 1 b",
  sideTable: "r 1.5 2 5 5 s|r 1.5 1.5 5 5 D|r 1.5 1.5 5 4.2 T|c 4 3.6 1 y",
  tv: "r 1 4.5 14 3 W|r 1 4.5 14 0.8 w|r 2 0.5 12 4.5 k|r 2.6 1 10.8 3.4 #3a6aa8|r 3 1.3 4 1 #8cc6f2",
  bookshelf:
    "r 0.5 0.5 15 7 D|r 1 1 14 3 T|r 1 4.5 14 2.5 T|r 1.5 1.2 1.4 2.6 r|r 3.1 1.5 1.2 2.3 b|r 4.5 1.2 1.6 2.6 y|r 6.3 1.4 1.2 2.4 G|r 9 1.2 1.4 2.6 #8a5a9e|r 10.6 1.6 1.4 2.2 r|r 1.6 4.7 1.4 2.1 #e8823a|r 3.2 4.9 1.2 1.9 b|r 7 4.7 1.6 2.1 y|r 10 4.8 1.4 2 G|r 12 4.7 1.4 2.1 r",
  piano: "r 0.5 0.5 15 5 k|r 1 1 14 4 #3a2a2a|r 0.5 5 15 2.5 o|r 2.3 5 0.8 1.4 k|r 3.8 5 0.8 1.4 k|r 6.8 5 0.8 1.4 k|r 8.3 5 0.8 1.4 k|r 9.8 5 0.8 1.4 k|r 12.8 5 0.8 1.4 k|r 0.5 7.5 15 0.5 s",
  recordPlayer: "r 0.5 1.5 7 6 W|r 1 2 6 5 w|c 3.6 4.5 2.1 k|c 3.6 4.5 0.6 r|r 5.6 2.6 0.5 3 m",
  fireplace: "r 0.5 0.5 15 7 D|r 0.5 0.5 15 2 T|r 0.5 0.5 3 7 T|r 12.5 0.5 3 7 T|r 4 2.5 8 5 k|r 5.5 4.5 5 3 #f08a2a|r 6.5 5.5 3 2 y",
  aquarium: "r 0.5 4.5 15 3 W|r 1 0.5 14 5 #2a6a9a|r 1.5 1 13 4 #5ab0e0|r 4 2 2 1 #f08a2a|r 9 3 2 1 y|r 2 4 1 1 G|r 12 3.5 1 1.5 G|r 1 0.5 14 0.5 o",
  counter: "r 0.5 0.5 7 7 #d8d4cc|r 0.5 0.5 7 0.7 #b8b4ac|r 0.5 5.6 7 1.9 T|r 3.3 6.2 1.4 0.5 M",
  island: "r 0.5 0.5 15 7 #d8d4cc|r 0.5 5.5 15 2 T|r 3 6 1.4 0.5 M|r 11.6 6 1.4 0.5 M|c 5 3 1.2 y|c 6.8 2.6 1 #e8823a",
  sink: "r 0.5 0.5 7 7 #d8d4cc|r 1.5 1.5 5 3.6 m|r 2 2 4 2.6 g|r 3.6 0.8 0.8 1.4 M|r 0.5 5.6 7 1.9 T",
  stove: "r 0.5 0.5 7 7 #6a6a72|r 1 1 6 6 #8a8a92|c 2.5 2.5 1.1 #2b2b33|c 5.5 2.5 1.1 #2b2b33|c 2.5 5.5 1.1 #2b2b33|c 5.5 5.5 1.1 #2b2b33",
  oven: "r 0.5 0.5 7 7 D|r 1 1 6 1.4 T|r 1.5 3 5 3.6 k|r 2 3.4 4 2.6 #f0a050|r 1.5 2.6 5 0.4 m",
  fridge: "r 1 0.5 6 7 T|r 1 3.5 6 0.5 D|r 5.5 1.5 0.8 1.5 M|r 5.5 4.5 0.8 1.5 M|r 1 7 6 0.5 s",
  dishwasher: "r 0.5 0.5 7 7 #d8d4cc|r 1 2 6 5 e|r 1 2 6 0.8 m|r 3 2.2 2 0.4 M",
  coffeeMaker: "r 2 2 4 5 T|r 2 2 4 1.2 D|r 3 4.5 2 2 k|r 3.3 5 1.4 1.3 W|r 2 6.6 4 0.6 s",
  table: "r 1 13 14 2 s|r 1 1 14 12 D|r 1 1 14 11 T|c 5 6 2 o|c 11 8 2 o|c 5 6 1 #e8823a|c 11 8 1 G",
  roundTable: "c 4 4.6 3.4 s|c 4 4 3.4 D|c 4 3.7 3.1 T|c 4 3.7 1 p",
  chair: "r 1.5 1 5 2 D|r 1.5 3 5 4 T|r 1.5 7 1 0.8 W|r 5.5 7 1 0.8 W",
  stool: "c 4 4.6 2.6 s|c 4 4 2.6 D|c 4 3.8 2.2 T",
  pantry: "r 1 0.5 6 7 D|r 1.4 1 2.4 6 T|r 4.2 1 2.4 6 T|r 3.2 3.5 0.5 1 y|r 4.4 3.5 0.5 1 y",
  fruitBowl: "e 4 5 3 1.6 W|e 4 4.6 2.8 1.4 l|c 3 4 1.1 r|c 5 4 1.1 y|c 4 3.2 1.1 H",
  toilet: "r 2 0.5 4 2.5 e|r 2.3 0.8 3.4 1.9 o|e 4 5.2 2.7 2.5 e|e 4 5.1 2.3 2.1 o|e 4 5.2 1.4 1.2 g",
  basin: "r 1 1 6 4 e|r 1.3 1.3 5.4 3.4 o|e 4 3 2 1.2 g|r 3.6 0.5 0.8 1.4 m|r 3 5 2 2.5 e",
  bath: "r 0.5 0.5 15 7 D|r 0.5 0.5 15 6.5 T|r 2 2 12 4 #7fc3e8|r 3 2.5 3 0.6 g|r 13 1 1.5 1 m",
  shower: "r 0.5 0.5 7 7 e|r 1 1 6 6 #d8eef8|c 4 4 0.6 m|r 1 1 0.5 6 g|r 0.5 0.5 7 0.6 m|c 4 1.8 1 m",
  washer: "r 0.5 0.5 7 7 o|r 0.5 0.5 7 1.6 e|c 4 4.6 2.4 m|c 4 4.6 1.8 #8cc6f2|r 1.2 0.9 1 0.6 b",
  laundry: "r 1.5 2 5 5.5 D|r 1.5 2 5 1 T|r 2 3.5 4 3.5 T|r 2.5 1.2 2.5 1.2 o|r 4 1 1.6 1.4 p",
  bathMat: "r 0.5 1 7 6 T|r 1.2 1.7 5.6 4.6 L",
  mirror: "r 1.5 0.8 5 6.4 #c9a24a|r 2 1.3 4 5.4 #d8eef8|r 2.6 1.8 1 3 o",
  towels: "r 0.8 1.2 6.4 0.7 m|r 1.5 1.6 2.4 5 T|r 4.2 1.6 2.2 4 L",
  bed: "r 0.5 0.5 15 23 W|r 1.5 1.5 13 21 o|r 2.5 2.5 5 4 #ffffff|r 8.5 2.5 5 4 #ffffff|r 2.5 2.5 5 0.6 e|r 8.5 2.5 5 0.6 e|r 1.5 8 13 14.5 T|r 1.5 8 13 1.5 L",
  singleBed: "r 0.5 0.5 7 15 W|r 1.2 1.2 5.6 13.6 o|r 2 2 4 3 e|r 2 2.3 4 2.4 o|r 1.2 6 5.6 9 T|r 1.2 6 5.6 1.2 L",
  bunkBed: "r 0.5 0.5 7 15 W|r 1.2 1.2 5.6 13.6 T|r 2 2 4 2.6 o|r 1.2 6.5 5.6 1 D|r 0.5 0.5 1 15 w|r 6.5 0.5 1 15 w|r 6.5 3 1 0.6 W|r 6.5 6 1 0.6 W|r 6.5 9 1 0.6 W|r 6.5 12 1 0.6 W",
  wardrobe: "r 0.5 0.5 15 7 D|r 1 1 6.8 6.5 T|r 8.2 1 6.8 6.5 T|r 7 3.5 0.6 1.6 y|r 8.4 3.5 0.6 1.6 y",
  dresser: "r 0.5 1 7 6.5 D|r 1 1.5 6 1.6 T|r 1 3.5 6 1.6 T|r 1 5.5 6 1.6 T|r 3.6 2 0.8 0.5 y|r 3.6 4 0.8 0.5 y|r 3.6 6 0.8 0.5 y",
  nightstand: "r 1 1.5 6 6 D|r 1 1.5 6 4 T|r 3.5 3.8 1 0.5 y|c 5 2.8 0.9 #ffe08a",
  desk: "r 0.5 1 15 6 D|r 0.5 1 15 5 T|r 9 2.5 5 3 W|r 10.8 3.7 1.4 0.6 y|r 2 2 4 3 o",
  officeChair: "c 4 6.5 2.5 M|c 4 4.5 2.6 T|r 1.6 1 4.8 2 D",
  vanity: "r 0.5 2 7 5.5 D|r 0.5 2 7 4.5 T|r 2 0.5 4 3 #c9a24a|r 2.5 0.8 3 2.4 #d8eef8|c 6 4.5 0.6 p",
  lamp: "c 4 4 3.6 #ffe08a55|r 3.5 4 1 3 W|r 2 6.5 4 1 #3a2a1a|c 4 3 2.2 T",
  tableLamp: "r 1.5 3.5 5 4 W|r 1.5 3.5 5 0.8 w|c 4 3 2.6 #ffe08a44|p 2.5,3.5 5.5,3.5 5,1 3,1 T",
  candles: "c 4 4.5 3 #ffe08a44|r 2 3.5 1.2 3 o|r 4 2.5 1.2 4 o|r 5.6 4 1.2 2.5 o|r 2.2 2.7 0.8 0.9 #f08a2a|r 4.2 1.7 0.8 0.9 #f08a2a|r 5.8 3.2 0.8 0.9 #f08a2a",
  lantern: "c 4 4 3.4 #ffe08a44|r 2.5 2.5 3 4.5 M|r 3 3 2 3.4 y|r 3.5 1.2 1 1.4 M",
  lampPost: "c 4 2.8 3.6 #ffe08a44|r 3.5 2.5 1 5 T|r 2.5 6.8 3 1 T|c 4 2.5 1.8 y|r 2.6 0.5 2.8 0.8 T",
  sconce: "c 4 4 3.4 #ffe08a55|r 3.4 3.5 1.2 3 T|p 2.2,3.6 5.8,3.6 5,1.2 3,1.2 #ffe08a",
  fairyLights: "l 0 2 16 2.6 k 0.3|c 1.5 2.5 0.8 r|c 4 3 0.8 y|c 6.5 3.2 0.8 H|c 9 3.2 0.8 b|c 11.5 3 0.8 p|c 14 2.5 0.8 #e8823a",
  plant: "r 2.5 5 3 2.5 T|c 4 3.5 2.6 G|c 2.5 2.5 1.4 H|c 5.5 3 1.4 H",
  bigPlant: "r 2 5 4 2.5 T|c 4 3 3.3 #3f8a32|c 2.5 2 1.6 H|c 5.5 2.4 1.6 H|c 4 1.2 1.2 H",
  vase: "r 3 4.5 2 3 #8cc6f2|r 3.8 3 0.4 1.6 G|c 2.6 3 1.1 T|c 5.4 3 1.1 T|c 4 2 1.1 T",
  rug: "r 0.5 0.5 23 15 D|r 2 2 20 12 T|r 4 4 16 8 D|r 6 6 12 4 y",
  roundRug: "c 8 8 7.5 D|c 8 8 6 T|c 8 8 4 L|c 8 8 2 T",
  runner: "r 1 0.5 6 23 D|r 1.8 1.5 4.4 21 T|r 3.4 3 1.2 18 L",
  cushions: "r 0.8 0.8 4 4 T|r 3.2 3.2 4 4 D|r 3.6 3.6 3.2 3.2 L",
  globe: "r 2.5 6.4 3 1 W|r 3.6 5 0.8 1.6 W|c 4 3.5 2.6 #4a8ac8|r 2.5 2.5 1.6 1 H|r 4.4 3.8 1.4 1.2 H",
  statue: "r 2 5.5 4 2 e|r 3 1.5 2 4 #d8d8dc|c 4 1.4 1.2 #d8d8dc|r 2.4 2.6 3.2 0.8 #d8d8dc",
  petBed: "e 4 4.6 3.5 2.8 D|e 4 4.4 2.8 2.2 T|e 4 4.3 2 1.5 #e8823a|c 5.4 3.6 0.9 #e8823a|r 2 4.5 1.5 0.5 #e8823a",
  fishBowl: "c 4 4.3 3 g|c 4 4.6 2.6 #7fc3e8|r 3 3.5 1.6 1 #f08a2a|r 2 1.3 4 0.6 #d8eef8",
  coatStand: "c 4 6.6 1.6 s|r 3.6 1 0.8 6 T|r 2 1 4 0.8 T|r 1.5 2 2 2.5 r|r 4.6 2 2 2 b",
  chest: "r 1 2 6 5.5 D|r 1 2 6 2 T|r 1 4.5 6 3 T|r 1 4.3 6 0.5 y|r 3.5 4 1 1.2 y",
  window: "r 1 1 6 6 T|r 1.8 1.8 4.4 4.4 g|r 3.6 1.8 0.8 4.4 T|r 1.8 3.6 4.4 0.8 T",
  wideWindow: "r 1 1 14 6 T|r 1.8 1.8 12.4 4.4 g|r 7.6 1.8 0.8 4.4 T|r 1.8 3.6 12.4 0.8 T|r 3 2.2 2 1 o",
  curtains: "r 1 1 6 6 o|r 1.8 1.8 4.4 4.4 g|r 0.5 0.8 2 6.6 T|r 5.5 0.8 2 6.6 T|r 0.5 0.6 7 0.8 W",
  door: "r 0.5 0 7 8 #4a3420|r 1.2 0.6 5.6 7.4 T|r 1.2 0.6 5.6 0.8 D|r 2 1.8 4 2 L|r 5.3 4 0.9 0.9 y",
  painting: "r 1 1.5 6 5 #c9a24a|r 1.8 2.3 4.4 3.4 #9fd4f5|r 1.8 4.3 4.4 1.4 #5c8a3a|c 5 3.2 0.7 #ffe08a",
  poster: "r 1.5 1 5 6 o|r 2 1.5 4 3 T|c 4 3 1 y|r 2 5 4 0.6 k|r 2 6 2.8 0.5 k",
  photos: "r 0.8 1.2 3 3.5 #c9a24a|r 1.2 1.6 2.2 2.7 #8cc6f2|r 4.2 2.5 3 3.5 W|r 4.6 2.9 2.2 2.7 p|r 2 5 2.6 2 #c9a24a|r 2.3 5.3 2 1.4 H",
  clock: "c 4 4 3 #a8743f|c 4 4 2.3 #fffaf0|r 3.8 2.3 0.4 1.9 k|r 3.8 3.8 1.5 0.4 k",
  shelf: "r 0.5 4.5 15 1.2 T|r 0.5 5.7 15 0.6 D|r 2 1.6 1.4 2.9 r|r 3.6 1.9 1.2 2.6 b|r 5 1.6 1.4 2.9 y|c 10 3.4 1.2 G|r 9.2 3.6 1.6 1 #c06a3a|r 13 2.5 1.6 2 o",
  hangingPlant: "r 3.8 0 0.4 2 W|r 2.5 2 3 2.4 #c06a3a|c 4 2.4 2.2 G|r 2 4 0.8 2.6 H|r 5.2 4 0.8 3 H|r 3.6 4.2 0.8 2 H",
  tapestry: "r 1.5 0.5 5 0.6 W|r 2 1 4 6 T|r 2.6 1.6 2.8 2 L|c 4 5 1 y|r 2 7 0.6 0.8 T|r 3.4 7 0.6 0.8 T|r 4.8 7 0.6 0.8 T",
  toybox: "r 1 2 6 5 T|r 1 2 6 1.5 y|c 3 1.6 1 #b07a4a|c 5 1.6 1 #b07a4a",
  rockingHorse: "p 1,7 7,7 6.5,6.2 1.5,6.2 W|r 2 3.5 4 2.6 T|c 5.8 3 1.4 T|r 2.4 6 0.6 0.4 W|r 4.8 6 0.6 0.4 W|r 2 3 1.6 0.8 W|c 6.2 2.6 0.3 k",
  dollhouse: "r 1.5 3.5 5 4 T|p 1,3.6 4,0.8 7,3.6 D|r 3.4 5.4 1.2 2.1 W|r 2 4.2 1 1 g|r 5 4.2 1 1 g",
  easel: "l 2 7.5 4 0.5 W 0.6|l 6 7.5 4 0.5 W 0.6|r 1.6 1.5 4.8 3.8 o|r 2.2 2 1.6 1.4 H|c 5 2.6 0.8 r|r 2.2 3.6 3.6 1.2 b",
  crib: "r 0.8 0.8 6.4 6.4 T|r 1.6 1.6 4.8 4.8 o|r 2.4 2.4 1.6 1.4 #e8f0f8|r 2 4 4 2 p|r 0.8 0.8 6.4 0.6 D|r 0.8 6.6 6.4 0.6 D",
  teddy: "c 4 5 2.2 T|c 4 2.5 1.8 T|c 2.6 1.2 0.8 T|c 5.4 1.2 0.8 T|c 4 3 0.7 L|c 3.4 2.3 0.3 k|c 4.6 2.3 0.3 k",
  playMat: "r 0.5 0.5 15 15 T|r 1.5 1.5 6 6 y|r 8.5 1.5 6 6 #8cc6f2|r 1.5 8.5 6 6 p|r 8.5 8.5 6 6 L",
  dumbbells: "r 0.8 2 6.4 0.8 m|r 0.8 1 1.4 2.8 M|r 5.8 1 1.4 2.8 M|r 0.8 5 6.4 0.8 m|r 0.8 4 1.4 2.8 M|r 5.8 4 1.4 2.8 M",
  weightBench: "r 4 3 9 2.6 #3a3a44|r 4 3 9 0.8 M|r 0.5 1 15 0.8 m|r 0.5 0 2 2.8 M|r 13.5 0 2 2.8 M|r 5 5.6 1 2 M|r 11 5.6 1 2 M",
  jumpRope: "l 1.5 2 4 6.5 T 0.5|l 4 6.5 6.5 2 T 0.5|r 1 0.8 1 2.2 W|r 6 0.8 1 2.2 W",
  treadmill: "r 0.5 0.5 7 15 #3a3a44|r 1.5 4 5 11 #22222a|r 1.5 5 5 0.4 M|r 1.5 8 5 0.4 M|r 1.5 11 5 0.4 M|r 0.5 0.5 7 3 M|r 2 1.2 4 1.4 #8cc6f2",
  bike: "r 2 6 4 1.2 M|r 3.4 2 1.2 4.5 T|r 1.6 1.2 4.8 1.4 #22222a|c 4 6.4 1.4 T|r 2.4 4.6 3.2 0.8 #22222a",
  rower: "r 0.5 3.4 15 1.2 m|r 0.5 2 3 4 #3a3a44|c 2 4 1.6 M|r 7 2.6 3 2.8 #22222a|r 12.5 2.5 3 1 M|r 12.5 4.5 3 1 M",
  punchingBag: "c 4 4.6 3 s|c 4 4 3 D|c 4 3.8 2.6 T|r 2.8 2.4 2.4 0.6 L|r 3.6 0.2 0.8 1.6 M",
  yogaMat: "r 1 0.5 6 15 D|r 1.4 0.9 5.2 14.2 T|r 1 13.5 6 2 L",
  climbingWall: "r 0.5 0.5 15 7 #c89a62|c 3 2 0.9 r|c 7 4 0.9 y|c 11 2.5 0.9 b|c 13.5 5.5 0.9 H|c 4.5 6 0.9 p|c 9 6.2 0.8 #e8823a",
  balanceBeam: "r 2 5 1.5 2.5 W|r 20.5 5 1.5 2.5 W|r 0.5 3 23 2 l|r 0.5 3 23 0.6 #e0b880",
  trampoline: "c 8 8.6 7.4 s|c 8 8 7.4 T|c 8 8 6 #22222a|c 8 8 2 #3a3a44",
  chessTable: "r 0.8 0.8 6.4 6.4 W|r 1.4 1.4 5.2 5.2 o|r 1.4 1.4 1.3 1.3 k|r 4 1.4 1.3 1.3 k|r 2.7 2.7 1.3 1.3 k|r 5.3 2.7 1.3 1.3 k|r 1.4 4 1.3 1.3 k|r 4 4 1.3 1.3 k|r 2.7 5.3 1.3 1.3 k|r 5.3 5.3 1.3 1.3 k",
  readingChair: "r 0.5 1 7 7 s|r 0.5 0.5 7 7 D|r 0.5 0.5 7 2.5 T|r 2 3 4 3.5 L|r 0.5 1 1.5 6.5 D|r 6 1 1.5 6.5 D|r 2.6 4 2.8 1.8 b|r 3.9 4 0.2 1.8 o",
  workbench: "r 0.5 1 15 6.5 W|r 0.5 1 15 1.5 w|r 2 3 3 2 m|r 6.5 2.5 0.8 3.5 #8a5a2b|r 6 2.2 1.8 1.2 M|r 10 3 4 3 l|r 11 4 2 0.6 W",
  tree: "e 8 14.5 6 1.5 s|r 7 10 2 5 W|c 8 7 6.5 #3f7a32|c 5 5 3.5 G|c 11 6 3 G|c 8 3.5 2.6 H",
  pineTree: "e 4 7.4 3 0.8 s|r 3.4 6 1.2 1.6 W|p 4,0.3 7.4,6.4 0.6,6.4 #2f5a2a|p 4,0.3 1.8,4 4,4 #3f7236",
  appleTree: "e 8 14.5 6 1.5 s|r 7 10 2 5 W|c 8 7 6.5 #3f7a32|c 5 5 3.5 G|c 11 6 3 G|c 8 3.5 2.6 H|c 5 6 0.9 r|c 10 4.5 0.9 r|c 9 9 0.9 r|c 12 8 0.9 r|c 6 9.5 0.9 r",
  bush: "e 4 6.8 3.2 1 s|c 4 4.4 3 #3f7a32|c 2.8 3.6 1.6 G|c 5.4 4 1.4 H",
  flowerBed:
    "r 0.5 1.5 15 6 #7a5236|r 0.5 1.5 15 0.8 #8a6a4a|r 2.3 4.6 0.4 1.4 G|r 5.3 6 0.4 1.2 G|r 8.3 4.4 0.4 1.4 G|r 11.3 6 0.4 1.2 G|r 13.8 4.6 0.4 1.4 G|c 2.5 3.8 1.2 T|c 5.5 5.2 1.2 L|c 8.5 3.6 1.2 T|c 11.5 5.2 1.2 L|c 14 3.8 1.1 T|c 2.5 3.8 0.4 y|c 8.5 3.6 0.4 y|c 14 3.8 0.4 y",
  flowers: "r 3 6 2 1 G|r 1.8 4 0.4 3 G|r 3.8 3 0.4 4 G|r 5.8 4.5 0.4 2.5 G|c 2 3.6 1.1 T|c 4 2.6 1.1 T|c 6 4.1 1.1 T|c 2 3.6 0.4 y|c 4 2.6 0.4 y|c 6 4.1 0.4 y",
  veggies:
    "r 0.5 0.5 15 15 #7a5236|r 0.5 3.6 15 0.8 #694530|r 0.5 7.6 15 0.8 #694530|r 0.5 11.6 15 0.8 #694530|c 3 1.9 1.3 H|c 7 1.9 1.3 H|c 11 1.9 1.3 H|c 14 1.9 1.1 H|r 2.6 5.4 0.8 1.6 #e8823a|r 6.6 5.4 0.8 1.6 #e8823a|r 10.6 5.4 0.8 1.6 #e8823a|r 2.4 4.8 1.2 0.6 G|r 6.4 4.8 1.2 0.6 G|r 10.4 4.8 1.2 0.6 G|c 3 9.8 1.6 #8ac06a|c 7.5 9.8 1.6 #8ac06a|c 12 9.8 1.6 #8ac06a|c 3 13.8 1 r|c 6 13.6 1 r|c 9 13.8 1 r|c 12 13.6 1 r",
  rock: "e 4 6.4 3.2 1 s|e 4 4.6 3.2 2.4 #8a8a92|e 3.4 4 1.8 1.2 #a8a8b0",
  logPile: "r 0.8 4.5 6.4 2.6 W|c 2 5 1.3 l|c 4.6 5 1.3 l|c 3.3 3 1.3 l|c 2 5 0.5 W|c 4.6 5 0.5 W|c 3.3 3 0.5 W",
  bench: "r 1 1 14 2 D|r 1 3.4 14 3 T|r 1 3.4 14 0.6 L|r 1.5 6.4 1 1.2 #3a3a44|r 13.5 6.4 1 1.2 #3a3a44",
  picnicTable: "r 1 1 14 3 T|r 1 4 14 0.6 D|r 1 5 14 6 D|r 1 5 14 5 T|r 1 12 14 3 T|r 1 15 14 0.6 D|c 5 7.5 1.3 o|c 11 8 1.3 o",
  hammock: "r 0.5 0.5 1.4 7 W|r 14.1 0.5 1.4 7 W|p 1.9,3 14.1,3 12,6 4,6 T|p 1.9,3 14.1,3 12,4 4,4 L",
  grill: "c 4 4.8 3 s|c 4 4 3 #22222a|c 4 4 2.4 #3a3a44|r 2 3 4 0.4 m|r 2 4.4 4 0.4 m|r 3 2.8 1.2 0.8 #f08a2a",
  swing: "r 0.5 0.5 15 1.2 T|r 0.5 0.5 1.2 7 T|r 14.3 0.5 1.2 7 T|r 4.5 1.7 0.3 3.6 k|r 7 1.7 0.3 3.6 k|r 4 5.3 3.6 1 #8a5a2b|r 9.5 1.7 0.3 3.6 k|r 12 1.7 0.3 3.6 k|r 9 5.3 3.6 1 #8a5a2b",
  slide: "r 1 0.5 6 3 m|r 1.5 1 5 2 #a8a8b0|r 2 3.5 4 11.5 T|r 2.6 3.5 2.8 11.5 L|r 1 14.5 6 1 s",
  sandbox: "r 0.5 0.5 15 15 #c08a55|r 1.8 1.8 12.4 12.4 #e8d49a|r 3 9 3 2 r|c 11 5 1.6 b|r 10.5 3 0.6 2 W",
  fountain: "c 8 8.6 7.4 s|c 8 8 7.4 #b8b4ac|c 8 8 6 #5aa0d8|c 8 8 2.2 #b8b4ac|c 8 6.5 1.4 g|c 5 9 0.6 g|c 11 9 0.6 g",
  birdbath: "e 4 6.8 2.6 0.9 s|r 3.4 4 1.2 3 #b8b4ac|e 4 3.4 3.2 1.6 #b8b4ac|e 4 3.2 2.4 1.1 #5aa0d8|c 5.5 2.2 0.8 #8a5a2b",
  gnome: "e 4 7 2.4 0.7 s|r 2.6 4.6 2.8 2.6 b|c 4 4 1.4 #f2c8a8|p 2.4,3.6 5.6,3.6 4,0.4 T|p 2.8,4.4 5.2,4.4 4,6.4 o",
  mailbox: "r 3.6 4 0.8 3.5 W|r 1.8 1.4 4.4 3 T|r 1.8 1.4 4.4 0.8 L|r 5.4 1 0.6 2 r",
  doghouse: "r 1.2 3.6 5.6 3.9 #c08a55|p 0.6,3.8 4,0.6 7.4,3.8 T|r 3 5 2 2.5 k",
  scarecrow: "r 3.6 2 0.8 5.6 W|r 1 3.4 6 0.8 W|r 2.4 3.6 3.2 2.6 b|c 4 2 1.4 #e8d49a|r 2.4 0.6 3.2 0.9 #8a5a2b|r 2.9 0 2.2 0.8 #8a5a2b",
  hive: "r 1 1 6 1.2 W|r 1.5 2 5 5.5 T|r 1.5 2 5 0.8 D|r 1.5 4 5 0.5 D|r 1.5 5.8 5 0.5 D|r 3.5 6.4 1 0.8 k|c 6.4 3 0.4 k",
  shelves: "r 0.5 0.5 15 7 W|r 1 1 14 1.8 w|r 1 3.4 14 1.8 w|r 1 5.8 14 1.4 w|r 1.6 1.2 3 1.4 #c08a55|r 5 1.2 2.4 1.4 #e8d49a|r 9 3.6 4 1.4 #c08a55|r 2 3.6 2 1.4 m|r 11 1.2 2.6 1.4 #e8d49a",
  sawBench: "r 0.5 2 15 4.5 W|r 0.5 2 15 1 w|r 1 3 5 2 l|r 11 3 4 2 l|c 8 4 2.6 #a8a8b0|c 8 4 0.6 M",
  spinningWheel: "r 5.6 5 2 2.4 W|c 3.6 3.6 2.8 W|c 3.6 3.6 2.2 l|c 3.6 3.6 0.6 W|r 3.4 1 0.4 5.2 W|r 1 3.4 5.2 0.4 W|c 6.6 5.4 0.9 #f3e6c8",
  hiveFrames: "r 1 1 6 6 W|r 1.6 1.6 4.8 4.8 y|c 2.6 2.6 0.5 #e9a830|c 4 2.6 0.5 #e9a830|c 5.4 2.6 0.5 #e9a830|c 3.3 4 0.5 #e9a830|c 4.7 4 0.5 #e9a830|c 2.6 5.4 0.5 #e9a830|c 4 5.4 0.5 #e9a830",
  polisher: "r 1 4 6 3.5 #6a6a72|c 4 3.4 2.4 #a8a8b0|c 4 3.4 0.6 M|r 5.6 1.4 1.4 1.4 #8cc6f2",
  featherBed: "r 0.5 0.5 15 15 #c9a24a|r 1.5 1.5 13 13 o|r 2.5 2.5 5 3 #ffffff|r 8.5 2.5 5 3 #ffffff|r 2.5 2.5 5 0.6 e|r 8.5 2.5 5 0.6 e|r 1.5 6.5 13 8 #f2e0f0|r 1.5 6.5 13 1 #ffffff",
  pulley: "r 0.5 0.5 1.2 7 W|r 6.3 0.5 1.2 7 W|r 0.5 0.5 7 1 W|c 4 2 1.2 M|r 3.8 2 0.4 3 #c8b08a|r 2.8 5 2.4 2.4 #8a5a2b|r 2.8 5 2.4 0.6 W",
  pottingBench: "r 0.5 2 15 5 W|r 0.5 2 15 1 w|r 2 0.5 3 2.5 #c06a3a|c 3.5 0.8 1.4 G|r 7 1 3 2 #c06a3a|c 8.5 1 1.2 H|r 11.5 3.5 3 2.5 #7a5236",
  studyDesk: "r 0.5 1 15 6.5 W|r 0.5 1 15 5.5 #8a5a2b|r 2 2 5 3.5 o|r 4.4 2 0.2 3.5 e|r 9 2 2 3 r|r 11.5 2.5 2 2.5 b|c 14 3 1 y",
  telescope: "l 1.5 7 4 4.5 W 0.6|l 6.5 7 4 4.5 W 0.6|l 4 7.4 4 4.5 W 0.6|l 1.5 5 6.5 1 #c9a24a 1.6|c 6.6 1 0.8 #8cc6f2",
  hurdles: "r 1 1 1 6 o|r 6 1 1 6 o|r 1 2 6 1.6 r|r 9 1 1 6 o|r 14 1 1 6 o|r 9 2 6 1.6 r",
  dummy: "r 3.6 4 0.8 3.5 W|r 2.4 6.8 3.2 0.8 W|r 2.5 2.6 3 2.6 #c8a06a|c 4 1.8 1.4 #c8a06a|r 1 2.8 6 0.8 #c8a06a|c 4 3.8 0.8 r",
  anvil: "r 2.4 4.6 3.2 2.8 #3a3a44|p 0.6,2 7,2 6,3.6 5.6,4.6 2.4,4.6 2,3.6 M|r 0.6 2 6.4 0.6 m",
  bellows: "p 1,2 6,3 6,5 1,6 #8a5a2b|r 1.4 2.6 4 2.8 W|r 6 3.5 1.6 1 M",
  spyglass: "l 1.5 7 4 4 W 0.6|l 6.5 7 4 4 W 0.6|l 2 5 7 2 #c9a24a 1.2|c 7 2 0.7 #8cc6f2",
  banner: "r 1 0.6 6 0.7 #c9a24a|p 1.8,1.2 6.2,1.2 6.2,7.4 4,6 1.8,7.4 T|c 4 3.4 1 y",
  candleStand: "c 4 3.6 3.4 #ffe08a44|r 1.5 6 5 1.5 #c9a24a|r 3.6 3 0.8 3 #c9a24a|r 1.5 3 5 0.6 #c9a24a|r 1.4 1.5 1 1.6 o|r 3.5 1 1 2 o|r 5.6 1.5 1 1.6 o|r 1.6 0.8 0.6 0.8 #f08a2a|r 3.7 0.3 0.6 0.8 #f08a2a|r 5.8 0.8 0.6 0.8 #f08a2a",
  bell: "r 1 0.5 1 7 W|r 6 0.5 1 7 W|r 1 0.5 6 1 W|p 2.4,6 5.6,6 5,2 3,2 #c9a24a|c 4 6.3 0.6 #8a6a2a",
  stall: "r 0.5 3 15 4.5 w|r 0.5 0.5 15 2.5 r|r 2.5 0.5 2.5 2.5 o|r 7.5 0.5 2.5 2.5 o|r 12.5 0.5 2.5 2.5 o|c 3 4.5 1 r|c 5.5 5 1 y|c 9 4.6 1 H|r 11 4 3 2 #e8d49a",
  scales: "r 3.6 2 0.8 5 #c9a24a|r 2 7 4 0.8 #c9a24a|r 0.6 2 6.8 0.6 #c9a24a|l 1.6 2.4 1.6 4 #c9a24a 0.3|l 6.4 2.4 6.4 4 #c9a24a 0.3|e 1.6 4 1.4 0.6 #c9a24a|e 6.4 4 1.4 0.6 #c9a24a",
};

/** Every thing has a picture (checked by the tests). */
export const hasArt = (id: ItemId) => Boolean(ART[id]);

type Shape = { kind: string; nums: number[]; points?: string; color: string; width?: number };
const parsed = new Map<ItemId, Shape[]>();
function shapes(id: ItemId): Shape[] {
  let out = parsed.get(id);
  if (out) return out;
  out = ART[id].split("|").map((part) => {
    const [kind, ...rest] = part.trim().split(/\s+/);
    if (kind === "p") return { kind, nums: [], points: rest.slice(0, -1).join(" "), color: rest.at(-1)! };
    if (kind === "l") return { kind, nums: rest.slice(0, 4).map(Number), color: rest[4], width: Number(rest[5] ?? 0.5) };
    return { kind, nums: rest.slice(0, -1).map(Number), color: rest.at(-1)! };
  });
  parsed.set(id, out);
  return out;
}

/** A thing drawn in its own tiles from (0, 0), unturned, in its colour. */
export function ItemPicture({ item, color }: { item: ItemId; color?: number }) {
  const def = ITEM[item];
  const tint = COLORS[color ?? def.tint ?? 0]?.hex ?? COLORS[0].hex;
  const paint = (c: string) => (c === "T" ? tint : c === "D" ? shade(tint, -0.28) : c === "L" ? shade(tint, 0.32) : (INK[c] ?? c));
  return (
    <>
      {shapes(item).map((s, i) => {
        const fill = paint(s.color);
        const [a, b, c, d] = s.nums;
        if (s.kind === "r") return <rect key={i} x={a} y={b} width={c} height={d} fill={fill} />;
        if (s.kind === "c") return <circle key={i} cx={a} cy={b} r={c} fill={fill} />;
        if (s.kind === "e") return <ellipse key={i} cx={a} cy={b} rx={c} ry={d} fill={fill} />;
        if (s.kind === "p") return <polygon key={i} points={s.points} fill={fill} />;
        return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke={fill} strokeWidth={s.width} />;
      })}
    </>
  );
}

/** A placed thing, in place on the lot (turned as it is). */
export function Placed({ p }: { p: Pick<PlacedItem, "item" | "x" | "y" | "r" | "c"> }) {
  const def = ITEM[p.item];
  const r = def.layer === "wall" ? 0 : (p.r ?? 0);
  const { w, h } = footprint(def, r);
  const transform = r
    ? `translate(${p.x * T + (w * T) / 2} ${p.y * T + (h * T) / 2}) rotate(${r * 90}) translate(${(-def.w * T) / 2} ${(-def.h * T) / 2})`
    : `translate(${p.x * T} ${p.y * T})`;
  return (
    <g transform={transform}>
      <ItemPicture item={p.item} color={p.c} />
    </g>
  );
}

// --- Ground ----------------------------------------------------------------------------

const hash = (x: number, y: number) => (x * 73856093) ^ (y * 19349663);

/** One tile of ground. */
export function GroundTile({ id, color, x, y }: { id: GroundId; color: number; x: number; y: number }) {
  const X = x * T;
  const Y = y * T;
  const h = Math.abs(hash(x, y));
  const c = COLORS[color]?.hex ?? COLORS[0].hex;
  const d = shade(c, -0.14);
  const base = (fill: string) => <rect x={X} y={Y} width={T} height={T} fill={fill} />;
  const dot = (dx: number, dy: number, fill: string, s = 1) => <rect x={X + dx} y={Y + dy} width={s} height={s} fill={fill} />;
  switch (id) {
    case "grass":
      return (
        <>
          {base("#7fb35a")}
          {dot(1 + (h % 5), 2 + (h % 3), "#6a9e48")}
          {dot(4 + ((h >> 3) % 3), 5 + ((h >> 5) % 2), "#6a9e48")}
        </>
      );
    case "meadow":
      return (
        <>
          {base("#86b85e")}
          {dot(1 + (h % 5), 1 + ((h >> 2) % 5), ["#ffffff", "#f2c94c", "#e89ab0", "#b8a8e0"][h % 4], 1.2)}
          {dot(4 + ((h >> 3) % 3), 4 + ((h >> 5) % 3), ["#f2c94c", "#ffffff", "#e8823a", "#e89ab0"][(h >> 4) % 4], 1.2)}
          {dot(2 + ((h >> 6) % 4), 6, "#6a9e48")}
        </>
      );
    case "gravel":
      return (
        <>
          {base("#cbb88e")}
          {dot(1 + (h % 4), 1 + ((h >> 2) % 3), "#a8946a")}
          {dot(4 + ((h >> 4) % 3), 4 + ((h >> 6) % 3), "#a8946a")}
          {dot(2 + ((h >> 8) % 4), 6, "#e0d0a8")}
        </>
      );
    case "paving":
      return (
        <>
          {base("#bdb8ae")}
          <rect x={X} y={Y} width={T} height={0.5} fill="#9a958c" />
          <rect x={X + (y % 2 ? 4 : 0)} y={Y} width={0.5} height={T} fill="#9a958c" />
        </>
      );
    case "soil":
      return (
        <>
          {base("#7a5236")}
          <rect x={X} y={Y + 2} width={T} height={0.8} fill="#694530" />
          <rect x={X} y={Y + 6} width={T} height={0.8} fill="#694530" />
        </>
      );
    case "sand":
      return (
        <>
          {base("#e8d49a")}
          {dot(1 + (h % 5), 2 + ((h >> 2) % 3), "#d4bc80")}
          {dot(4 + ((h >> 4) % 3), 5, "#d4bc80")}
        </>
      );
    case "water":
      return (
        <>
          {base("#5aa0d8")}
          <rect x={X + 1 + (h % 3)} y={Y + 2 + ((h >> 2) % 2)} width={3} height={0.6} fill="#8cc4ef" />
          <rect x={X + 3 + ((h >> 4) % 2)} y={Y + 5.5} width={2.4} height={0.6} fill="#8cc4ef" />
        </>
      );
    case "deck":
      return (
        <>
          {base("#b08050")}
          <rect x={X} y={Y + 2.6} width={T} height={0.5} fill="#8a6038" />
          <rect x={X} y={Y + 5.3} width={T} height={0.5} fill="#8a6038" />
          <rect x={X + ((x * 3) % 8)} y={Y} width={0.5} height={2.6} fill="#8a6038" />
        </>
      );
    case "planks":
      return (
        <>
          {base(c)}
          <rect x={X} y={Y + 3.7} width={T} height={0.5} fill={d} />
          <rect x={X} y={Y + 7.7} width={T} height={0.3} fill={d} />
          <rect x={X + ((x * 3 + y * 5) % 8)} y={Y} width={0.5} height={3.7} fill={d} />
          <rect x={X + ((x * 5 + y * 3 + 4) % 8)} y={Y + 4} width={0.5} height={4} fill={d} />
        </>
      );
    case "parquet":
      return (
        <>
          {base(c)}
          <rect x={X + ((x + y) % 2 ? 0 : 4)} y={Y} width={4} height={4} fill={d} />
          <rect x={X + ((x + y) % 2 ? 4 : 0)} y={Y + 4} width={4} height={4} fill={d} />
          <rect x={X} y={Y + 2} width={T} height={0.3} fill={shade(c, -0.25)} />
          <rect x={X} y={Y + 6} width={T} height={0.3} fill={shade(c, -0.25)} />
        </>
      );
    case "tiles":
      return (
        <>
          {base(c)}
          <rect x={X} y={Y} width={T} height={0.5} fill={shade(c, -0.18)} />
          <rect x={X} y={Y} width={0.5} height={T} fill={shade(c, -0.18)} />
        </>
      );
    case "checks":
      return base((x + y) % 2 ? c : shade(c, 0.85));
    case "carpet":
      return (
        <>
          {base(c)}
          {dot(1 + (h % 5), 2 + ((h >> 2) % 4), d, 0.8)}
          {dot(4 + ((h >> 4) % 3), 5 + ((h >> 6) % 2), d, 0.8)}
        </>
      );
    case "stone":
      return (
        <>
          {base(c)}
          <rect x={X} y={Y + (x % 2 ? 3 : 5)} width={T} height={0.5} fill={shade(c, -0.25)} />
          <rect x={X + (y % 2 ? 2 : 5)} y={Y} width={0.5} height={T} fill={shade(c, -0.25)} />
        </>
      );
    case "marble":
      return (
        <>
          {base(c)}
          <polyline points={`${X},${Y + 2 + (h % 3)} ${X + 3},${Y + 4} ${X + 5},${Y + 3} ${X + 8},${Y + 6 - (h % 2)}`} fill="none" stroke={shade(c, -0.18)} strokeWidth={0.4} />
          <rect x={X} y={Y} width={T} height={0.3} fill={shade(c, -0.1)} />
        </>
      );
    case "terrazzo":
      return (
        <>
          {base(c)}
          {dot(1 + (h % 5), 1 + ((h >> 2) % 5), "#2b2321", 0.8)}
          {dot(4 + ((h >> 4) % 3), 4 + ((h >> 6) % 3), "#ffffff", 0.9)}
          {dot(2 + ((h >> 7) % 4), 5 + ((h >> 9) % 2), shade(c, -0.35), 0.9)}
        </>
      );
  }
}

// --- Walls -------------------------------------------------------------------------------

/** One tile of wall, with edges where it ends (its neighbours decide). */
export function WallTile({ id, color, x, y, n, e, s, w }: { id: WallId; color: number; x: number; y: number; n: boolean; e: boolean; s: boolean; w: boolean }) {
  const X = x * T;
  const Y = y * T;
  const c = id === "hedge" ? "#3f7a32" : (COLORS[color]?.hex ?? COLORS[0].hex);
  const d = shade(c, -0.25);
  const l = shade(c, 0.3);
  const k = "#2b2321";
  const parts: ReactNode[] = [];
  const rr = (dx: number, dy: number, ww: number, hh: number, fill: string) => parts.push(<rect key={parts.length} x={X + dx} y={Y + dy} width={ww} height={hh} fill={fill} />);
  if (id === "fence") {
    // Pickets and rails over the ground.
    rr(0, 2.5, T, 1, c);
    rr(0, 5.5, T, 1, c);
    for (const px of [1, 4.5]) {
      rr(px, 1, 2, 6.5, c);
      rr(px, 1, 2, 0.6, l);
      rr(px + 1.6, 1.2, 0.4, 6.3, d);
    }
    return <>{parts}</>;
  }
  rr(0, 0, T, T, c);
  switch (id) {
    case "stripes":
      rr(0.5, 0, 1.5, T, d);
      rr(4.5, 0, 1.5, T, d);
      break;
    case "dots":
      rr(1.5, 1.5, 1.2, 1.2, d);
      rr(5, 5, 1.2, 1.2, d);
      rr(5, 1.5, 1.2, 1.2, l);
      rr(1.5, 5, 1.2, 1.2, l);
      break;
    case "flowers":
      rr(1.5, 1.5, 1.6, 1.6, d);
      rr(5, 4.8, 1.6, 1.6, d);
      rr(2, 2, 0.6, 0.6, "#f2c94c");
      rr(5.5, 5.3, 0.6, 0.6, "#f2c94c");
      break;
    case "panels":
      rr(2.6, 0, 0.5, T, d);
      rr(5.6, 0, 0.5, T, d);
      break;
    case "brick":
      rr(0, 2.5, T, 0.5, l);
      rr(0, 5.5, T, 0.5, l);
      rr(3 + (y % 2) * 2, 0, 0.5, 2.5, l);
      rr(1 + (y % 2) * 3, 3, 0.5, 2.5, l);
      rr(5 + (y % 2), 6, 0.5, 2, l);
      break;
    case "stone":
      rr(0, 3.5, T, 0.6, d);
      rr(2 + (x % 2) * 2, 0, 0.6, 3.5, d);
      rr(5 - (x % 2), 4, 0.6, 4, d);
      rr(0.6, 0.6, 1.4, 0.8, l);
      break;
    case "logs":
      rr(0, 2.6, T, 0.6, d);
      rr(0, 5.4, T, 0.6, d);
      rr(0, 0, T, 0.8, l);
      break;
    case "hedge":
      for (const [cx, cy] of [
        [2, 2],
        [6, 2.5],
        [3.5, 5.5],
        [6.5, 6],
      ])
        parts.push(<circle key={parts.length} cx={X + cx} cy={Y + cy} r={2.2} fill="#4f9a3a" />);
      parts.push(<circle key={parts.length} cx={X + 2.5} cy={Y + 1.8} r={0.9} fill="#6bbf59" />);
      break;
    default:
      rr(0, 0, T, 1.2, l);
  }
  // A light top, and dark edges where the wall ends, so walls read as solid lines.
  if (!n) rr(0, 0, T, 1, l);
  if (!n) rr(0, 0, T, 0.4, k);
  if (!s) rr(0, T - 0.6, T, 0.6, k);
  if (!w) rr(0, 0, 0.5, T, k);
  if (!e) rr(T - 0.5, 0, 0.5, T, k);
  return <>{parts}</>;
}

// --- The lot ----------------------------------------------------------------------------

/** All the ground, with soft shadows below walls. */
export const GroundLayer = memo(function GroundLayer({ ground, walls }: { ground: string; walls: string }) {
  const lot = { ground, walls } as Lot;
  const out: ReactNode[] = [];
  for (let y = 0; y < LOT_H; y++)
    for (let x = 0; x < LOT_W; x++) {
      const g = groundAt(lot, y * LOT_W + x);
      out.push(<GroundTile key={`g${x}-${y}`} id={g.id} color={g.color} x={x} y={y} />);
      if (y > 0 && hasWall(lot, (y - 1) * LOT_W + x) && !hasWall(lot, y * LOT_W + x) && wallAt(lot, (y - 1) * LOT_W + x)?.id !== "fence")
        out.push(<rect key={`s${x}-${y}`} x={x * T} y={y * T} width={T} height={2} fill="#00000026" />);
    }
  return <>{out}</>;
});

/** All the walls. */
export const WallLayer = memo(function WallLayer({ walls }: { walls: string }) {
  const lot = { walls } as Lot;
  const out: ReactNode[] = [];
  const wall = (x: number, y: number) => x >= 0 && y >= 0 && x < LOT_W && y < LOT_H && hasWall(lot, y * LOT_W + x);
  for (let y = 0; y < LOT_H; y++)
    for (let x = 0; x < LOT_W; x++) {
      const v = wallAt(lot, y * LOT_W + x);
      if (v) out.push(<WallTile key={`${x}-${y}`} id={v.id} color={v.color} x={x} y={y} n={wall(x, y - 1)} e={wall(x + 1, y)} s={wall(x, y + 1)} w={wall(x - 1, y)} />);
    }
  return <>{out}</>;
});

/** Rugs, then walls' things, then furniture (further back first). */
export function sortForDrawing(items: PlacedItem[]): PlacedItem[] {
  const order = (p: PlacedItem) => (ITEM[p.item].layer === "rug" ? 0 : ITEM[p.item].layer === "wall" ? 1 : 2);
  return [...items].sort((a, b) => order(a) - order(b) || a.y + footprint(ITEM[a.item], a.r).h - (b.y + footprint(ITEM[b.item], b.r).h) || a.x - b.x);
}

/** A little picture of a ground or wall style, for pickers. */
export function GroundSwatch({ id, color }: { id: GroundId; color: number }) {
  return (
    <svg viewBox={`0 0 ${T * 2} ${T * 2}`} className="block h-full w-full" shapeRendering="crispEdges" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <GroundTile key={i} id={id} color={color} x={i % 2} y={Math.floor(i / 2)} />
      ))}
    </svg>
  );
}

export function WallSwatch({ id, color }: { id: WallId; color: number }) {
  return (
    <svg viewBox={`0 0 ${T * 2} ${T * 2}`} className="block h-full w-full" shapeRendering="crispEdges" aria-hidden="true">
      <rect width={T * 2} height={T * 2} fill={id === "fence" ? "#7fb35a" : "#d9c08a"} />
      <WallTile id={id} color={color} x={0} y={0} n={false} e s={false} w={false} />
      <WallTile id={id} color={color} x={1} y={0} n={false} e={false} s w />
      <WallTile id={id} color={color} x={1} y={1} n e={false} s={false} w={false} />
    </svg>
  );
}

export const groundName = (id: GroundId) => GROUNDS[id].name;
export const wallName = (id: WallId) => WALLS[id].name;

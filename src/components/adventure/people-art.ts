/**
 * People in 8-bit: small full-body pixel sprites (16 × 24) in the cozy
 * farming-game style, built from parts: a round head, a hair style, a top,
 * trousers, a skirt or a dress, and extras (a hat, glasses, a beard, a
 * flower…). After the parts are laid down, the hair gets a darker edge where
 * it meets the face and the whole figure a dark outline, as hand-drawn pixel
 * art has. Each letter in the result is one of the person's colours
 * (`palette`); "." is see-through.
 *
 * Layout (x across 0–15, y down 0–23): hair and hats from the top, the face
 * on rows 2–11 (eyes on rows 7–8), the neck on 12, the top on 13–18 with the
 * arms beside it, legs on 19–21 and shoes on 22.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";

export type HairStyle = "short" | "messy" | "fade" | "bob" | "long" | "curly" | "bun" | "ponytail" | "braid" | "halfbun" | "bald";
export type TopStyle = "tee" | "long" | "overalls" | "cardigan" | "flannel" | "floral" | "coat" | "jacket" | "dress";
export type BottomStyle = "pants" | "shorts" | "skirt";
export type HatStyle = "beanie" | "bucket" | "cap" | "souwester" | "bandana";

export interface Look {
  skin: [string, string];
  hair: [string, string];
  hairStyle: HairStyle;
  top: [string, string];
  topStyle: TopStyle;
  /** Buttons, a belt, a pattern, an inner shirt. */
  detail?: string;
  bottom: [string, string];
  bottomStyle: BottomStyle;
  shoes: string;
  hat?: { style: HatStyle; colour: [string, string] };
  glasses?: string;
  beard?: "full" | "stubble" | "moustache";
  /** A beard of a different colour than the hair (grey, say). */
  beardColour?: string;
  apron?: string;
  flower?: [string, string];
  earrings?: string;
  freckles?: boolean;
}

const W = 16;
const H = 24;

class Grid {
  cells: string[][] = Array.from({ length: H }, () => Array(W).fill("."));
  set(x: number, y: number, c: string) {
    if (x >= 0 && y >= 0 && x < W && y < H) this.cells[y][x] = c;
  }
  get(x: number, y: number) {
    return x >= 0 && y >= 0 && x < W && y < H ? this.cells[y][x] : ".";
  }
  rect(x0: number, y0: number, x1: number, y1: number, c: string) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  /** Only where something is already drawn (to pattern a shape). */
  over(x: number, y: number, c: string) {
    if (this.get(x, y) !== ".") this.set(x, y, c);
  }
}

/** Hair that hangs behind the head and shoulders (drawn first, so the body covers it). */
function backHair(g: Grid, style: HairStyle) {
  switch (style) {
    case "bob":
      g.rect(3, 3, 12, 10, "h");
      break;
    case "long":
    case "halfbun":
      g.rect(3, 3, 12, 10, "h");
      g.rect(2, 6, 13, 16, "h");
      break;
    case "curly":
      g.rect(2, 4, 13, 12, "h");
      break;
    case "ponytail":
      g.rect(12, 4, 13, 12, "h");
      g.set(13, 13, "h");
      break;
    default:
  }
}

/** The body: legs and shoes, the top with its arms, hands, neck. */
function body(g: Grid, look: Look) {
  const skirt = look.bottomStyle === "skirt" || look.topStyle === "dress";
  const bottom = look.topStyle === "dress" ? "c" : "p";
  // legs and shoes
  if (skirt) {
    g.rect(4, 18, 11, 19, bottom);
    g.rect(3, 20, 12, 20, bottom);
    g.rect(5, 21, 6, 21, "s");
    g.rect(9, 21, 10, 21, "s");
  } else if (look.bottomStyle === "shorts") {
    g.rect(5, 19, 10, 20, "p");
    g.rect(5, 21, 6, 21, "s");
    g.rect(9, 21, 10, 21, "s");
  } else {
    g.rect(5, 19, 10, 20, "p");
    g.rect(5, 21, 6, 21, "p");
    g.rect(9, 21, 10, 21, "p");
    g.set(7, 20, "P");
    g.set(8, 20, "P");
  }
  g.rect(4, 22, 6, 22, "b");
  g.rect(9, 22, 11, 22, "b");
  // the top
  g.rect(5, 13, 10, 13, "c");
  g.rect(4, 14, 11, 18, "c");
  for (let y = 14; y <= 18; y++) g.set(11, y, "C");
  // arms: sleeves, and skin below short ones
  const short = look.topStyle === "tee" || look.topStyle === "overalls" || look.topStyle === "floral" || look.topStyle === "dress";
  for (const x of [3, 12]) {
    g.rect(x, 14, x, short ? 15 : 17, "C");
    if (short) g.rect(x, 16, x, 17, "s");
    g.set(x, 18, "s");
  }
  // neck
  g.rect(7, 12, 8, 12, "s");
  // the top's own touches
  switch (look.topStyle) {
    case "overalls":
      g.rect(5, 15, 10, 18, "p");
      g.rect(5, 13, 5, 14, "p");
      g.rect(10, 13, 10, 14, "p");
      g.set(5, 15, "d");
      g.set(10, 15, "d");
      if (!skirt) g.rect(5, 19, 10, 20, "p");
      break;
    case "cardigan":
      g.rect(7, 13, 8, 18, "d");
      g.set(6, 15, "C");
      g.set(6, 17, "C");
      break;
    case "jacket":
      g.rect(7, 13, 8, 13, "d");
      g.rect(7, 14, 7, 18, "C");
      break;
    case "flannel":
      for (let y = 13; y <= 18; y++) for (let x = 3; x <= 12; x++) if ((x + y) % 3 === 0) g.over(x, y, g.get(x, y) === "s" ? "s" : "d");
      g.rect(4, 18, 11, 18, "a");
      break;
    case "floral":
      for (const [x, y] of [[5, 14], [9, 15], [6, 17], [10, 17], [7, 15]]) g.set(x, y, "d");
      break;
    case "coat":
      g.rect(4, 19, 11, 20, "c");
      g.rect(7, 13, 8, 20, "C");
      g.set(6, 15, "d");
      g.set(6, 17, "d");
      break;
    case "dress":
      g.rect(4, 17, 11, 17, "d");
      break;
    default:
      if (look.detail) g.rect(4, 18, 11, 18, "d");
  }
  if (look.apron) {
    g.rect(5, 15, 10, 20, "w");
    g.rect(5, 15, 10, 15, "w");
    g.set(4, 16, "w");
    g.set(11, 16, "w");
  }
}

/** The round face, with eyes, a smile and cheeks. */
function face(g: Grid, look: Look) {
  g.rect(4, 3, 11, 10, "s");
  g.rect(5, 2, 10, 2, "s");
  g.rect(5, 11, 10, 11, "s");
  for (const y of [3, 4, 5]) g.set(11, y, "S");
  g.rect(6, 7, 6, 8, "e");
  g.rect(9, 7, 9, 8, "e");
  g.rect(7, 10, 8, 10, "m");
  if (look.freckles) {
    g.set(5, 9, "S");
    g.set(10, 9, "S");
    g.set(6, 9, "S");
  } else {
    g.set(5, 9, "r");
    g.set(10, 9, "r");
  }
}

/** Hair over the forehead and down the sides. */
function frontHair(g: Grid, style: HairStyle) {
  const top = () => {
    g.rect(5, 1, 10, 1, "h");
    g.rect(4, 2, 11, 2, "h");
    g.rect(3, 3, 12, 4, "h");
  };
  switch (style) {
    case "short":
      top();
      g.rect(3, 5, 5, 5, "h");
      g.rect(8, 5, 12, 5, "h");
      g.set(3, 6, "h");
      g.set(12, 6, "h");
      break;
    case "messy":
      top();
      for (const x of [4, 7, 9, 11]) g.set(x, 0, "h");
      g.rect(3, 5, 4, 5, "h");
      g.rect(6, 5, 7, 5, "h");
      g.rect(9, 5, 12, 5, "h");
      g.set(3, 6, "h");
      g.set(12, 6, "h");
      break;
    case "fade":
      g.rect(5, 1, 10, 1, "h");
      g.rect(4, 2, 11, 3, "h");
      g.set(4, 4, "H");
      g.set(11, 4, "H");
      break;
    case "bob":
    case "long":
      top();
      g.rect(3, 5, 7, 5, "h");
      g.rect(9, 5, 12, 5, "h");
      g.rect(3, 6, 3, 10, "h");
      g.rect(12, 6, 12, 10, "h");
      break;
    case "halfbun":
      top();
      g.rect(6, 0, 9, 0, "h");
      g.rect(3, 5, 5, 5, "h");
      g.rect(10, 5, 12, 5, "h");
      g.rect(3, 6, 3, 10, "h");
      g.rect(12, 6, 12, 10, "h");
      break;
    case "curly":
      g.rect(5, 0, 10, 0, "h");
      g.rect(3, 1, 12, 1, "h");
      g.rect(2, 2, 13, 5, "h");
      g.rect(2, 6, 3, 9, "h");
      g.rect(12, 6, 13, 9, "h");
      for (const [x, y] of [[4, 2], [8, 1], [11, 3], [6, 4], [3, 7], [12, 8], [9, 3]]) g.set(x, y, "H");
      g.set(5, 5, "s");
      g.set(10, 5, "s");
      break;
    case "bun":
      top();
      g.rect(6, -1, 9, 0, "h");
      g.rect(6, 0, 9, 0, "h");
      g.rect(3, 5, 4, 5, "h");
      g.rect(11, 5, 12, 5, "h");
      g.rect(3, 6, 3, 8, "h");
      g.rect(12, 6, 12, 8, "h");
      break;
    case "ponytail":
      top();
      g.rect(3, 5, 6, 5, "h");
      g.rect(10, 5, 12, 5, "h");
      g.set(3, 6, "h");
      break;
    case "braid":
      top();
      g.rect(3, 5, 5, 5, "h");
      g.rect(8, 5, 12, 5, "h");
      g.rect(3, 6, 3, 9, "h");
      g.rect(12, 6, 12, 9, "h");
      // the braid over the shoulder
      for (let y = 10; y <= 17; y++) {
        g.set(11, y, y % 2 ? "h" : "H");
        g.set(12, y, y % 2 ? "H" : "h");
      }
      g.rect(11, 18, 12, 18, "a");
      break;
    case "bald":
      g.set(6, 2, "S");
      g.set(9, 2, "S");
      break;
  }
}

function hat(g: Grid, style: HatStyle) {
  switch (style) {
    case "beanie":
      g.rect(6, 0, 9, 0, "a");
      g.rect(4, 1, 11, 1, "a");
      g.rect(3, 2, 12, 3, "a");
      g.rect(3, 4, 12, 4, "A");
      for (const x of [4, 6, 8, 10]) g.set(x, 2, "A");
      break;
    case "bucket":
      g.rect(5, 0, 10, 0, "a");
      g.rect(4, 1, 11, 3, "a");
      g.rect(2, 4, 13, 4, "A");
      g.rect(4, 3, 11, 3, "A");
      break;
    case "cap":
      g.rect(5, 1, 10, 1, "a");
      g.rect(4, 2, 11, 3, "a");
      g.rect(3, 4, 12, 4, "A");
      g.set(7, 2, "w");
      g.set(8, 2, "w");
      break;
    case "souwester":
      g.rect(5, 0, 10, 0, "a");
      g.rect(4, 1, 11, 2, "a");
      g.rect(2, 3, 13, 3, "A");
      g.rect(1, 4, 14, 4, "A");
      break;
    case "bandana":
      g.rect(3, 3, 12, 4, "a");
      g.set(4, 3, "A");
      g.set(8, 4, "A");
      g.rect(13, 4, 13, 5, "a");
      break;
  }
}

function extras(g: Grid, look: Look) {
  if (look.beard === "full") {
    g.rect(4, 9, 11, 11, "B");
    g.rect(5, 12, 10, 12, "B");
    g.rect(7, 10, 8, 10, "m");
    g.set(4, 8, "B");
    g.set(11, 8, "B");
  } else if (look.beard === "moustache") {
    g.rect(6, 9, 9, 9, "B");
  } else if (look.beard === "stubble") {
    for (const [x, y] of [[5, 10], [6, 11], [9, 11], [10, 10], [7, 11], [8, 11]]) g.set(x, y, "S");
  }
  if (look.glasses) {
    // thin rims round each eye, a bridge between, and a glint in each lens
    g.rect(5, 6, 7, 6, "g");
    g.rect(8, 6, 10, 6, "g");
    for (const x of [5, 7, 8, 10]) g.rect(x, 7, x, 8, "g");
    g.set(6, 7, "e");
    g.set(9, 7, "e");
    g.set(6, 8, "w");
    g.set(9, 8, "w");
  }
  if (look.earrings) {
    g.set(3, 9, "j");
    g.set(12, 9, "j");
  }
  if (look.flower) {
    for (const [x, y] of [[12, 2], [11, 3], [13, 3], [12, 4]]) g.set(x, y, "f");
    g.set(12, 3, "y");
  }
}

/** A darker edge on hair where it meets the face, and the dark outline round the whole figure. */
function finish(g: Grid) {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) === "h" && (g.get(x, y + 1) === "s" || g.get(x, y + 1) === "e")) g.set(x, y, "H");
    }
  const outline: [number, number][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) !== ".") continue;
      const near = [g.get(x - 1, y), g.get(x + 1, y), g.get(x, y - 1), g.get(x, y + 1)].some((c) => c !== "." && c !== "k");
      if (near) outline.push([x, y]);
    }
  for (const [x, y] of outline) g.set(x, y, "k");
}

/** A person's 16 × 24 sprite. */
export function personSprite(look: Look): Sprite {
  const g = new Grid();
  backHair(g, look.hairStyle);
  body(g, look);
  face(g, look);
  frontHair(g, look.hairStyle);
  if (look.hat) hat(g, look.hat.style);
  extras(g, look);
  finish(g);
  return sprite(g.cells.map((row) => row.join("")));
}

/** The colours for a person's letters. */
export function personPalette(look: Look): Record<string, string> {
  return {
    k: "#2b2321",
    s: look.skin[0],
    S: look.skin[1],
    h: look.hair[0],
    H: look.hair[1],
    B: look.beardColour ?? look.hair[0],
    e: "#2b2321",
    m: "#a8433a",
    r: "#ef9a8a",
    c: look.top[0],
    C: look.top[1],
    d: look.detail ?? look.top[1],
    p: look.bottom[0],
    P: look.bottom[1],
    b: look.shoes,
    a: look.hat?.colour[0] ?? look.apron ?? look.detail ?? "#c9453b",
    A: look.hat?.colour[1] ?? "#8f2a22",
    g: look.glasses ?? "#2b2321",
    w: look.apron ?? (look.glasses ? "#dff3ff" : "#ffffff"),
    j: look.earrings ?? "#e9b949",
    f: look.flower?.[0] ?? "#ff8fb1",
    y: look.flower?.[1] ?? "#ffd23f",
  };
}

/** The head and shoulders (the top 17 rows), for portraits. */
export function bust(art: Sprite): Sprite {
  return sprite(art.rows.slice(0, 17));
}

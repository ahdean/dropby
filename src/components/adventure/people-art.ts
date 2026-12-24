/**
 * People in 8-bit: full-body pixel sprites (22 × 32) built from the parts of
 * a look (src/lib/adventure/looks.ts): hair behind, the body and clothes, the
 * face (eyes with a glint, a mouth, cheeks), a beard, hair in front, a hat,
 * glasses and jewellery. Then the hair is shaded where it falls over the
 * face and down its right side, and the whole figure gets an outline in a
 * dark shade of whatever it edges (dark brown round skin, dark hair round
 * hair, a deep shade of each piece of clothing), as hand-drawn pixel art has.
 * Each letter in the result is one of the person's colours (`personPalette`);
 * "." is see-through.
 *
 * Layout (x across 0–21, the middle between 10 and 11; y down 0–31): hair
 * and hats from the top, the face on rows 3–13 (eyes on 8–10, the mouth on
 * 12), the neck on 14, the top on 15–22 with the arms beside it and the hands
 * at 22–23, legs on 23–29 and shoes on 30–31.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";
import { CLOTH_COLOURS, EYE_COLOURS, HAIR_COLOURS, SKINS, choiceId, lookKey, type Look } from "@/lib/adventure/looks";

export const PERSON_W = 22;
export const PERSON_H = 32;
const W = PERSON_W;
const H = PERSON_H;
/** The column mirroring x across the middle. */
const mx = (x: number) => W - 1 - x;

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
  /** A rectangle and its mirror image across the middle. */
  sym(x0: number, y0: number, x1: number, y1: number, c: string) {
    this.rect(x0, y0, x1, y1, c);
    this.rect(mx(x1), y0, mx(x0), y1, c);
  }
  /** A pixel and its mirror. */
  pair(x: number, y: number, c: string) {
    this.set(x, y, c);
    this.set(mx(x), y, c);
  }
  /** Only where something is already drawn. */
  over(x: number, y: number, c: string) {
    if (this.get(x, y) !== ".") this.set(x, y, c);
  }
  /** Only where it's empty. */
  under(x: number, y: number, c: string) {
    if (this.get(x, y) === ".") this.set(x, y, c);
  }
}

const SKIN = new Set(["s", "S", "r", "t", "T", "q"]);
const FACE = new Set([...SKIN, "e", "v", "w", "m", "M", "n", "L"]);

// --- Hair -------------------------------------------------------------------------------------
// "h" is hair, "i" its shine; hair behind the head is drawn darker ("H"). Rows 1–4 are the top of
// the head; the forehead starts at row 5.

function cap(g: Grid) {
  g.rect(8, 1, 13, 1, "h");
  g.rect(6, 2, 15, 2, "h");
  g.rect(5, 3, 16, 3, "h");
  g.rect(4, 4, 17, 4, "h");
}

/** A shine across the top of the hair. */
function shine(g: Grid, y = 3, from = 7) {
  for (const [x, dy] of [[from, 0], [from + 1, 0], [from + 2, -1], [from + 5, -1], [from + 6, -1]] as const) g.over(x, y + dy, "i");
}

/** Long hair down both sides, in front of the shoulders, ending at `end`. */
function sideLocks(g: Grid, end: number, wave = false) {
  for (let y = 5; y <= end; y++) {
    const off = wave ? [0, 0, -1, -1, 0, 0, 1, 1][(y - 5) % 8] : 0;
    const tip = y >= end - 1;
    g.rect(3 + off + (tip ? 1 : 0), y, 5 + off, y, "h");
    g.rect(16 - off, y, 18 - off - (tip ? 1 : 0), y, "h");
  }
}

function hairBack(g: Grid, style: string) {
  switch (style) {
    case "bob":
      g.rect(4, 5, 17, 13, "H");
      break;
    case "long":
    case "halfUp":
      g.rect(3, 5, 18, 21, "H");
      break;
    case "waves":
      g.rect(2, 5, 19, 22, "H");
      break;
    case "curls":
      g.rect(2, 5, 19, 22, "H");
      break;
    case "braid":
    case "shoulder":
      g.rect(4, 5, 17, 14, "H");
      break;
    case "afro":
      g.rect(2, 4, 19, 12, "H");
      break;
    case "ponytail":
      g.rect(16, 3, 18, 5, "H");
      g.rect(17, 6, 19, 13, "H");
      g.rect(18, 14, 19, 17, "H");
      g.set(19, 18, "H");
      break;
    case "twin":
      for (const x0 of [1, 18]) {
        g.rect(x0, 4, x0 + 2, 15, "H");
        g.rect(x0 + (x0 === 1 ? 1 : 0), 16, x0 + (x0 === 1 ? 2 : 1), 17, "H");
      }
      break;
    default:
  }
}

function hairFront(g: Grid, style: string) {
  switch (style) {
    case "side":
      cap(g);
      shine(g);
      g.rect(4, 5, 5, 5, "h");
      g.rect(10, 5, 17, 5, "h");
      g.rect(13, 6, 17, 6, "h");
      g.rect(16, 7, 17, 7, "h");
      g.rect(4, 6, 4, 7, "h");
      break;
    case "quiff":
      g.rect(9, 0, 14, 0, "h");
      cap(g);
      g.rect(12, 1, 15, 1, "h");
      shine(g, 2, 8);
      g.rect(4, 5, 6, 5, "h");
      g.rect(14, 5, 17, 5, "h");
      g.rect(4, 6, 4, 7, "h");
      g.rect(17, 6, 17, 7, "h");
      break;
    case "messy":
      cap(g);
      for (const x of [6, 9, 12, 15]) g.set(x, 1, "h");
      for (const x of [8, 11, 14]) g.set(x, 0, "h");
      shine(g);
      g.rect(4, 5, 17, 5, "h");
      for (const x of [8, 12]) g.set(x, 5, ".");
      g.rect(4, 6, 6, 6, "h");
      g.rect(9, 6, 10, 6, "h");
      g.rect(14, 6, 17, 6, "h");
      g.set(4, 7, "h");
      g.rect(16, 7, 17, 7, "h");
      break;
    case "buzz":
      g.rect(8, 1, 13, 1, "h");
      g.rect(6, 2, 15, 2, "h");
      g.rect(5, 3, 16, 4, "h");
      g.pair(5, 5, "h");
      for (let y = 1; y <= 5; y++) for (let x = 5; x <= 16; x++) if ((x + y) % 2 === 0) g.over(x, y, "H");
      break;
    case "curlyShort":
      cap(g);
      for (const x of [6, 7, 10, 11, 14, 15]) g.set(x, 0, "h");
      g.rect(5, 1, 16, 1, "h");
      g.rect(4, 2, 17, 3, "h");
      g.rect(4, 5, 17, 5, "h");
      for (const x of [7, 11, 14]) g.set(x, 5, ".");
      for (const x of [4, 5, 9, 10, 16, 17]) g.set(x, 6, "h");
      g.pair(4, 7, "h");
      for (const [x, y] of [[6, 1], [10, 0], [9, 2]]) g.set(x, y, "i");
      for (const [x, y] of [[7, 2], [11, 2], [15, 3], [6, 4], [12, 4], [10, 3]]) g.set(x, y, "H");
      break;
    case "pixie":
      cap(g);
      shine(g);
      g.rect(4, 5, 14, 5, "h");
      g.rect(4, 6, 5, 6, "h");
      g.rect(8, 6, 13, 6, "h");
      g.rect(11, 7, 12, 7, "h");
      g.set(4, 7, "h");
      g.rect(16, 5, 17, 6, "h");
      break;
    case "bob":
      cap(g);
      shine(g);
      g.rect(4, 5, 17, 6, "h");
      for (const x of [8, 13]) g.set(x, 6, ".");
      g.rect(3, 5, 5, 12, "h");
      g.rect(16, 5, 18, 12, "h");
      g.rect(4, 13, 6, 13, "h");
      g.rect(15, 13, 17, 13, "h");
      break;
    case "long":
      cap(g);
      shine(g);
      g.rect(4, 5, 17, 5, "h");
      g.rect(6, 5, 8, 5, ".");
      g.rect(9, 6, 17, 6, "h");
      g.rect(13, 7, 17, 7, "h");
      sideLocks(g, 20);
      break;
    case "waves":
      cap(g);
      shine(g);
      g.rect(4, 5, 9, 5, "h");
      g.rect(12, 5, 17, 5, "h");
      g.rect(4, 6, 7, 6, "h");
      g.rect(14, 6, 17, 6, "h");
      g.pair(5, 7, "h");
      sideLocks(g, 21, true);
      for (const y of [9, 13, 17]) {
        g.over(4, y, "i");
        g.over(17, y + 2, "i");
      }
      break;
    case "ponytail":
      cap(g);
      shine(g);
      g.rect(4, 5, 7, 5, "h");
      g.rect(12, 5, 17, 5, "h");
      g.rect(4, 6, 5, 6, "h");
      g.rect(15, 6, 17, 6, "h");
      g.set(4, 7, "h");
      g.set(17, 7, "h");
      g.rect(17, 3, 18, 4, "a");
      break;
    case "bun":
      g.rect(9, 0, 12, 0, "h");
      g.rect(8, 1, 13, 1, "h");
      g.set(10, 0, "i");
      g.rect(6, 2, 15, 2, "h");
      g.rect(8, 2, 13, 2, "H");
      g.rect(5, 3, 16, 3, "h");
      g.rect(4, 4, 17, 4, "h");
      shine(g, 3, 6);
      g.rect(4, 5, 6, 5, "h");
      g.rect(15, 5, 17, 5, "h");
      g.pair(4, 6, "h");
      g.pair(5, 7, "h");
      g.pair(5, 8, "h");
      break;
    case "twin":
      cap(g);
      shine(g);
      g.rect(4, 5, 17, 5, "h");
      g.rect(4, 6, 7, 6, "h");
      g.rect(10, 6, 11, 6, "h");
      g.rect(14, 6, 17, 6, "h");
      g.pair(4, 7, "h");
      // ties round each tail, where it leaves the head
      g.rect(1, 6, 3, 6, "a");
      g.rect(18, 6, 20, 6, "a");
      break;
    case "braid":
      cap(g);
      shine(g);
      g.rect(4, 5, 17, 5, "h");
      g.rect(6, 5, 8, 5, ".");
      g.rect(9, 6, 17, 6, "h");
      g.rect(13, 7, 17, 7, "h");
      g.rect(4, 6, 4, 9, "h");
      g.rect(16, 7, 17, 13, "h");
      for (let y = 14; y <= 21; y++) {
        const odd = y % 2 === 1;
        g.rect(15, y, 17, y, "h");
        g.set(odd ? 17 : 15, y, "H");
      }
      g.rect(15, 22, 17, 22, "a");
      g.rect(15, 23, 17, 23, "h");
      g.set(16, 24, "h");
      break;
    case "halfUp":
      cap(g);
      shine(g);
      g.rect(13, 0, 15, 0, "h");
      g.rect(13, 1, 16, 1, "h");
      g.set(14, 0, "i");
      g.rect(4, 5, 9, 5, "h");
      g.rect(13, 5, 17, 5, "h");
      g.rect(4, 6, 6, 6, "h");
      g.rect(15, 6, 17, 6, "h");
      sideLocks(g, 19);
      break;
    case "afro":
      g.rect(7, 0, 14, 0, "h");
      g.rect(5, 1, 16, 1, "h");
      g.rect(3, 2, 18, 2, "h");
      g.rect(2, 3, 19, 4, "h");
      g.rect(2, 5, 5, 9, "h");
      g.rect(16, 5, 19, 9, "h");
      g.rect(3, 10, 4, 11, "h");
      g.rect(17, 10, 18, 11, "h");
      g.pair(5, 5, "h");
      for (const [x, y] of [[6, 1], [9, 0], [8, 2], [4, 3]]) g.set(x, y, "i");
      for (const [x, y] of [[7, 3], [12, 2], [16, 4], [10, 1], [3, 4], [5, 7], [18, 7], [17, 10], [14, 4]]) g.set(x, y, "H");
      break;
    case "curls":
      cap(g);
      for (const x of [6, 7, 10, 11, 14, 15]) g.set(x, 0, "h");
      g.rect(5, 1, 16, 1, "h");
      g.rect(3, 3, 18, 4, "h");
      shine(g);
      g.rect(4, 5, 8, 5, "h");
      g.rect(12, 5, 17, 5, "h");
      g.rect(4, 6, 6, 6, "h");
      g.rect(15, 6, 17, 6, "h");
      // curls in clumps of four rows, each a little wider in its middle
      for (let y = 5; y <= 21; y++) {
        const bump = y % 4 === 1 || y % 4 === 2 ? 1 : 0;
        const end = y >= 20;
        g.rect(3 - bump + (end ? 1 : 0), y, 5, y, "h");
        g.rect(16, y, 18 + bump - (end ? 1 : 0), y, "h");
        if (y % 4 === 1) {
          g.set(3, y, "i");
          g.set(4, y + 1, "i");
        }
        if (y % 4 === 3) g.rect(16, y, 18, y, "H");
      }
      break;
    case "shoulder":
      cap(g);
      shine(g);
      g.rect(4, 5, 9, 5, "h");
      g.rect(12, 5, 17, 5, "h");
      g.rect(4, 6, 6, 6, "h");
      g.rect(15, 6, 17, 6, "h");
      g.rect(3, 5, 4, 13, "h");
      g.rect(17, 5, 18, 13, "h");
      g.pair(5, 7, "h");
      g.rect(4, 14, 5, 14, "h");
      g.rect(16, 14, 17, 14, "h");
      break;
    case "bald":
      g.rect(8, 1, 13, 1, "s");
      g.rect(6, 2, 15, 2, "s");
      g.rect(5, 3, 16, 4, "s");
      g.set(8, 2, "t");
      g.set(7, 3, "t");
      g.rect(16, 3, 16, 4, "S");
      g.set(15, 2, "S");
      break;
  }
}

// --- Body and clothes ---------------------------------------------------------------------------

function legs(g: Grid, look: Look) {
  const top = choiceId(look, "top");
  const bottom = choiceId(look, "bottom");
  const dress = top === "sundress" || top === "dress";
  const skirt = dress ? (bottom === "long" ? "long" : "short") : bottom === "skirt" ? "short" : bottom === "long" ? "long" : null;
  const fill = dress ? "c" : "p";
  const fold = dress ? "C" : "P";
  if (skirt === "short") {
    g.rect(7, 23, 14, 23, fill);
    g.rect(6, 24, 15, 25, fill);
    g.rect(5, 26, 16, 26, fill);
    for (const x of [8, 13]) g.rect(x, 24, x, 26, fold);
    g.rect(5, 26, 16, 26, fold);
    g.rect(8, 27, 9, 29, "s");
    g.rect(12, 27, 13, 29, "s");
    g.rect(13, 27, 13, 29, "S");
  } else if (skirt === "long") {
    g.rect(7, 23, 14, 23, fill);
    g.rect(6, 24, 15, 25, fill);
    g.rect(5, 26, 16, 27, fill);
    g.rect(4, 28, 17, 29, fill);
    for (const [x, y0] of [[8, 25], [13, 25], [6, 28], [11, 27]] as const) g.rect(x, y0, x, 29, fold);
    g.rect(4, 29, 17, 29, fold);
  } else if (bottom === "shorts") {
    g.rect(7, 23, 14, 25, "p");
    g.rect(10, 25, 11, 25, "P");
    g.rect(14, 23, 14, 25, "P");
    g.rect(8, 26, 9, 29, "s");
    g.rect(12, 26, 13, 29, "s");
    g.rect(13, 26, 13, 29, "S");
  } else {
    g.rect(7, 23, 14, 25, "p");
    g.rect(7, 26, 9, 29, "p");
    g.rect(12, 26, 14, 29, "p");
    g.rect(14, 23, 14, 29, "P");
    g.rect(9, 27, 9, 29, "P");
    g.rect(10, 25, 11, 25, "P");
  }
  // shoes
  const shoes = choiceId(look, "shoes");
  if (shoes === "boots") {
    g.rect(7, 27, 9, 30, "b");
    g.rect(12, 27, 14, 30, "b");
    g.rect(6, 31, 9, 31, "B");
    g.rect(12, 31, 15, 31, "B");
    g.set(7, 27, "N");
    g.set(12, 27, "N");
    g.rect(7, 27, 9, 27, "B");
    g.rect(12, 27, 14, 27, "B");
  } else if (shoes === "flats") {
    if (!skirt && bottom !== "shorts") {
      g.rect(7, 30, 9, 30, "b");
      g.rect(12, 30, 14, 30, "b");
    } else {
      g.rect(8, 30, 9, 30, "s");
      g.rect(12, 30, 13, 30, "s");
      g.set(13, 30, "S");
    }
    g.rect(7, 31, 9, 31, "b");
    g.rect(12, 31, 14, 31, "b");
    g.set(7, 31, "B");
    g.set(14, 31, "B");
  } else {
    g.rect(7, 30, 9, 30, "b");
    g.rect(12, 30, 14, 30, "b");
    g.rect(6, 31, 9, 31, "N");
    g.rect(12, 31, 15, 31, "N");
    g.set(8, 30, "B");
    g.set(13, 30, "B");
  }
}

function top(g: Grid, look: Look) {
  const style = choiceId(look, "top");
  const sleeves =
    style === "tank" || style === "sundress" ? "none" : style === "tee" || style === "striped" || style === "blouse" || style === "overalls" || style === "dress" ? "short" : "long";
  // torso
  g.rect(5, 15, 16, 15, "c");
  g.rect(6, 16, 15, 22, "c");
  // arms (with a shade on the inside, against the body) and hands
  for (const [outer, inner] of [[4, 5], [17, 16]] as const) {
    const lo = Math.min(outer, inner);
    if (sleeves === "long") {
      g.rect(lo, 16, lo + 1, 21, "c");
      g.rect(inner, 16, inner, 21, "C");
      g.rect(lo, 21, lo + 1, 21, "C");
    } else if (sleeves === "short") {
      g.rect(lo, 16, lo + 1, 18, "c");
      g.rect(inner, 16, inner, 18, "C");
      g.rect(lo, 19, lo + 1, 21, "s");
      g.rect(inner, 19, inner, 21, "S");
    } else {
      g.rect(lo, 15, lo + 1, 21, "s");
      g.rect(inner, 16, inner, 21, "S");
    }
    g.rect(lo, 22, lo + 1, 23, "s");
    g.set(inner, 22, "S");
  }
  g.rect(6, 22, 15, 22, "C");
  // the neck, and the neckline
  g.rect(9, 14, 12, 14, "S");
  g.rect(9, 15, 12, 15, "S");
  const collar = () => {
    g.rect(8, 15, 9, 15, "d");
    g.rect(12, 15, 13, 15, "d");
    g.pair(9, 16, "d");
  };
  switch (style) {
    case "tee":
      break;
    case "striped":
      for (const y of [17, 19, 21]) {
        g.rect(6, y, 15, y, "d");
        if (y < 19) g.sym(4, y, 5, y, "d");
      }
      break;
    case "tank":
    case "sundress":
      g.rect(5, 15, 16, 15, "s");
      g.rect(9, 16, 12, 16, "s");
      g.rect(10, 17, 11, 17, "s");
      g.pair(8, 15, "c");
      g.rect(6, 16, 6, 16, "c");
      if (style === "sundress") g.rect(6, 22, 15, 22, "d");
      break;
    case "blouse":
      collar();
      g.pair(3, 16, "c");
      g.pair(3, 17, "C");
      g.sym(4, 18, 5, 18, "C");
      g.set(10, 18, "d");
      g.set(10, 20, "d");
      break;
    case "shirt":
      collar();
      g.rect(11, 17, 11, 22, "C");
      for (const y of [17, 19, 21]) g.set(10, y, "d");
      g.rect(13, 17, 14, 18, "C");
      break;
    case "hoodie":
      g.pair(7, 14, "c");
      g.pair(8, 14, "c");
      g.pair(8, 15, "C");
      g.pair(9, 16, "u");
      g.pair(9, 17, "u");
      g.rect(8, 20, 13, 21, "C");
      g.rect(9, 20, 12, 20, "c");
      break;
    case "sweater":
      g.pair(8, 15, "C");
      for (let x = 6; x <= 15; x++) if (x % 2 === 0) g.set(x, 18, "d");
      for (let x = 7; x <= 15; x += 2) g.set(x, 19, "d");
      g.rect(6, 22, 15, 22, "C");
      break;
    case "cardigan":
      g.rect(9, 15, 12, 22, "u");
      g.rect(10, 15, 11, 15, "S");
      g.rect(12, 16, 12, 22, "U");
      g.rect(8, 15, 8, 22, "C");
      g.rect(13, 15, 13, 22, "C");
      for (const y of [17, 19, 21]) g.set(8, y, "d");
      g.rect(6, 20, 7, 20, "C");
      g.rect(14, 20, 15, 20, "C");
      break;
    case "plaid":
      for (let y = 15; y <= 22; y++)
        for (let x = 4; x <= 17; x++) {
          const c = g.get(x, y);
          if (c !== "c" && c !== "C") continue;
          if (x % 3 === 1) g.set(x, y, "C");
          else if (y % 3 === 1) g.set(x, y, "d");
        }
      collar();
      break;
    case "jacket":
      g.rect(9, 15, 12, 22, "u");
      g.rect(10, 15, 11, 15, "S");
      g.rect(12, 16, 12, 22, "U");
      g.rect(8, 15, 8, 18, "C");
      g.rect(13, 15, 13, 18, "C");
      g.set(7, 15, "C");
      g.set(14, 15, "C");
      g.rect(6, 20, 7, 20, "C");
      g.rect(14, 20, 15, 20, "C");
      break;
    case "overalls":
      g.rect(8, 17, 13, 22, "p");
      g.pair(8, 15, "p");
      g.pair(8, 16, "p");
      g.pair(8, 17, "j");
      g.rect(10, 19, 11, 20, "P");
      g.rect(13, 18, 13, 22, "P");
      break;
    case "dress":
      collar();
      g.rect(6, 21, 15, 21, "C");
      g.set(10, 18, "d");
      g.set(11, 18, "d");
      break;
    case "coat":
      g.sym(7, 15, 8, 16, "C");
      for (const y of [17, 19, 21]) g.pair(8, y, "d");
      g.rect(6, 23, 15, 26, "c");
      g.rect(10, 23, 11, 26, "C");
      g.rect(15, 23, 15, 26, "C");
      g.rect(6, 21, 15, 21, "C");
      g.pair(8, 21, "d");
      break;
  }
}

// --- Face ---------------------------------------------------------------------------------------

function face(g: Grid, look: Look) {
  g.rect(7, 3, 14, 3, "s");
  g.rect(6, 4, 15, 4, "s");
  g.rect(5, 5, 16, 11, "s");
  g.rect(6, 12, 15, 12, "s");
  g.rect(8, 13, 13, 13, "s");
  // ears
  g.rect(4, 8, 4, 10, "s");
  g.rect(17, 8, 17, 10, "s");
  g.set(4, 9, "S");
  g.set(17, 9, "S");
  // a little shade down the right
  g.rect(16, 6, 16, 11, "S");
  g.set(15, 12, "S");
  g.set(13, 13, "S");
  // brows
  for (const x of [7, 8, 13, 14]) g.set(x, 6, "I");
  // eyes
  const eyes = choiceId(look, "eyes");
  for (const x of [7, 13]) {
    if (eyes === "gentle" || eyes === "sleepy") {
      if (eyes === "sleepy") g.rect(x, 8, x + 1, 8, "S");
      g.rect(x, 9, x + 1, 9, "e");
      g.set(x, 10, "v");
      g.set(x + 1, 10, eyes === "gentle" ? "v" : "e");
      if (eyes === "gentle") g.set(x, 9, "w");
    } else {
      g.rect(x, 8, x + 1, 8, "e");
      g.set(x, 9, "w");
      g.set(x + 1, 9, "e");
      g.rect(x, 10, x + 1, 10, "v");
      if (eyes === "sparkly") g.set(x + 1, 10, "w");
      if (eyes === "lashes") {
        g.set(x === 7 ? 6 : 15, 8, "e");
        g.set(x === 7 ? 6 : 15, 7, "e");
      }
    }
  }
  // cheeks
  const cheeks = choiceId(look, "cheeks");
  if (cheeks === "blush" || cheeks === "both") g.sym(6, 11, 7, 11, "r");
  if (cheeks === "rosy") {
    g.sym(5, 11, 7, 11, "r");
    g.pair(6, 10, "r");
  }
  if (cheeks === "freckles" || cheeks === "both") {
    for (const [x, y] of [[6, 11], [8, 11], [7, 12]]) {
      g.set(x, y, "S");
      g.set(mx(x), y, "S");
    }
  }
  if (cheeks === "mark") g.set(14, 12, "q");
  // a nose, just a shadow
  g.set(11, 11, "S");
  // mouth
  switch (choiceId(look, "mouth")) {
    case "big":
      g.rect(10, 12, 11, 12, "m");
      g.set(9, 11, "m");
      g.set(12, 11, "m");
      break;
    case "grin":
      g.rect(9, 12, 12, 12, "m");
      g.rect(10, 12, 11, 12, "n");
      break;
    case "open":
      g.rect(10, 12, 11, 12, "M");
      g.rect(10, 13, 11, 13, "r");
      break;
    case "calm":
      g.rect(10, 12, 11, 12, "S");
      break;
    case "lips":
      g.rect(10, 12, 11, 12, "L");
      g.pair(9, 12, "r");
      break;
    default:
      g.rect(10, 12, 11, 12, "m");
  }
}

function beard(g: Grid, look: Look) {
  switch (choiceId(look, "facialHair")) {
    case "stubble":
      for (const [x, y] of [[5, 11], [6, 12], [7, 12], [8, 13], [9, 13], [12, 13], [13, 13], [14, 12], [15, 12], [16, 11], [8, 12], [13, 12], [10, 13], [11, 13]]) g.set(x, y, "T");
      g.rect(9, 11, 12, 11, "T");
      break;
    case "moustache":
      g.rect(9, 11, 12, 11, "h");
      g.pair(8, 12, "h");
      break;
    case "short":
      g.rect(5, 10, 5, 11, "h");
      g.rect(16, 10, 16, 11, "h");
      g.rect(6, 12, 9, 12, "h");
      g.rect(12, 12, 15, 12, "h");
      g.rect(8, 13, 13, 13, "h");
      g.rect(9, 11, 12, 11, "h");
      g.rect(10, 13, 11, 13, "H");
      break;
    case "full":
      g.rect(5, 9, 5, 11, "h");
      g.rect(16, 9, 16, 11, "h");
      g.rect(6, 11, 8, 11, "h");
      g.rect(13, 11, 15, 11, "h");
      g.rect(9, 11, 12, 11, "h");
      g.rect(6, 12, 15, 12, "h");
      g.rect(7, 13, 14, 13, "h");
      g.rect(8, 14, 13, 14, "h");
      g.rect(9, 15, 12, 15, "h");
      g.rect(10, 12, 11, 12, "m");
      g.set(8, 13, "i");
      g.set(13, 14, "H");
      break;
  }
}

// --- Hats, glasses, jewellery ----------------------------------------------------------------

function hat(g: Grid, style: string) {
  switch (style) {
    case "beanie":
      g.rect(10, 0, 11, 0, "A");
      g.rect(7, 1, 14, 1, "a");
      g.rect(5, 2, 16, 3, "a");
      g.rect(4, 4, 17, 5, "A");
      for (let x = 5; x <= 16; x += 2) g.set(x, 4, "a");
      g.set(8, 2, "u");
      break;
    case "cap":
      g.rect(8, 1, 13, 1, "a");
      g.rect(6, 2, 15, 3, "a");
      g.rect(5, 4, 16, 4, "a");
      g.rect(4, 5, 17, 5, "A");
      g.rect(9, 6, 15, 6, "A");
      g.rect(10, 2, 11, 3, "u");
      break;
    case "sun":
      g.rect(8, 0, 13, 0, "a");
      g.rect(6, 1, 15, 3, "a");
      g.rect(6, 3, 15, 3, "f");
      g.rect(2, 4, 19, 4, "a");
      g.rect(1, 5, 20, 5, "A");
      break;
    case "beret":
      g.set(12, 0, "a");
      g.rect(6, 1, 15, 1, "a");
      g.rect(4, 2, 17, 3, "a");
      g.rect(5, 4, 16, 4, "A");
      break;
    case "bucket":
      g.rect(7, 0, 14, 0, "a");
      g.rect(6, 1, 15, 3, "a");
      g.rect(6, 3, 15, 3, "A");
      g.rect(3, 4, 18, 4, "a");
      g.rect(2, 5, 19, 5, "A");
      break;
    case "bandana":
      g.rect(6, 2, 15, 2, "a");
      g.rect(5, 3, 16, 4, "a");
      g.rect(4, 5, 17, 5, "A");
      for (const [x, y] of [[7, 3], [11, 4], [14, 3], [9, 2]]) g.set(x, y, "u");
      g.rect(18, 5, 19, 5, "a");
      g.set(19, 6, "A");
      break;
    case "headband":
      g.rect(5, 3, 16, 3, "a");
      g.pair(4, 4, "a");
      g.rect(6, 3, 8, 3, "u");
      break;
    case "bow":
      g.rect(13, 1, 14, 3, "a");
      g.rect(17, 1, 18, 3, "a");
      g.rect(15, 2, 16, 2, "A");
      g.set(14, 1, "u");
      break;
    case "crown":
      for (let x = 4; x <= 17; x++) {
        const k = (x - 4) % 3;
        g.set(x, 3, k === 1 ? "y" : k === 0 ? "f" : "F");
        g.set(x, 2, k === 1 ? "f" : ".");
      }
      for (let x = 4; x <= 17; x += 3) g.set(x, 4, "F");
      break;
    case "flower":
      for (const [x, y] of [[16, 2], [15, 3], [17, 3], [16, 4]]) g.set(x, y, "f");
      g.set(16, 3, "y");
      g.set(14, 4, "F");
      break;
  }
}

function glasses(g: Grid, style: string) {
  if (style === "none") return;
  for (const x of [7, 13]) {
    if (style === "sun") {
      g.rect(x - 1, 8, x + 2, 10, "G");
      g.set(x, 8, "w");
      g.rect(x - 1, 7, x + 2, 7, "g");
    } else {
      // thin rims: round ones leave the corners open, square ones close them
      g.rect(x, 7, x + 1, 7, "g");
      g.rect(x, 11, x + 1, 11, "g");
      g.rect(x - 1, 8, x - 1, 10, "g");
      g.rect(x + 2, 8, x + 2, 10, "g");
      if (style === "square") {
        g.set(x - 1, 7, "g");
        g.set(x + 2, 7, "g");
      }
    }
  }
  g.rect(10, 8, 11, 8, "g");
}

function jewellery(g: Grid, style: string) {
  if (style === "earrings" || style === "both") {
    g.set(4, 11, "j");
    g.set(17, 11, "j");
  }
  if (style === "necklace" || style === "both") {
    g.pair(8, 15, "j");
    g.pair(9, 16, "j");
    g.rect(10, 17, 11, 17, "j");
  }
}

// --- Finishing ----------------------------------------------------------------------------------

/** Which outline colour edges each kind of colour (hair, hat, clothes, skin, else dark). */
const EDGE: Record<string, string> = {
  h: "I", H: "I", i: "I", I: "I",
  a: "z", A: "z", f: "z", y: "z", F: "z",
  c: "D", C: "D", d: "D", u: "D", U: "D",
  p: "O", P: "O",
  s: "q", S: "q", r: "q", t: "q", T: "q", q: "q",
};
const EDGE_ORDER = ["I", "z", "D", "O", "q", "k"];

function finish(g: Grid) {
  // hair shaded where it falls over the face and down its right side
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) !== "h") continue;
      if (FACE.has(g.get(x, y + 1)) || g.get(x + 1, y) === "." || (FACE.has(g.get(x + 1, y)) && x >= 15)) g.set(x, y, "H");
    }
  // the outline, each piece edged in its own dark
  const outline: [number, number, string][] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) !== ".") continue;
      const near = [g.get(x - 1, y), g.get(x + 1, y), g.get(x, y - 1), g.get(x, y + 1)].filter((c) => c !== ".");
      if (!near.length) continue;
      const edges = near.map((c) => EDGE[c] ?? "k");
      outline.push([x, y, EDGE_ORDER.find((e) => edges.includes(e)) ?? "k"]);
    }
  for (const [x, y, c] of outline) g.set(x, y, c);
}

function build(look: Look): Sprite {
  const g = new Grid();
  const hairStyle = choiceId(look, "hair");
  hairBack(g, hairStyle);
  legs(g, look);
  top(g, look);
  face(g, look);
  beard(g, look);
  hairFront(g, hairStyle);
  hat(g, choiceId(look, "hat"));
  glasses(g, choiceId(look, "glasses"));
  jewellery(g, choiceId(look, "jewellery"));
  finish(g);
  return sprite(g.cells.map((row) => row.join("")));
}

// --- Colours ------------------------------------------------------------------------------------

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hex([r, g, b]: [number, number, number]): string {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
}
/** Between two colours (t = 0 the first, 1 the second). */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}
/** Darker, toward a deep plum rather than grey (shadows look warmer). */
const darken = (c: string, t: number) => mix(c, "#24131f", t);
const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
const light = (c: string) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

function buildPalette(look: Look): Record<string, string> {
  const skin = SKINS[look.skin] ?? SKINS[0];
  const hair = HAIR_COLOURS[look.hairColour]?.hex ?? HAIR_COLOURS[0].hex;
  const topC = CLOTH_COLOURS[look.topColour]?.hex ?? CLOTH_COLOURS[0].hex;
  const bottomC = CLOTH_COLOURS[look.bottomColour]?.hex ?? CLOTH_COLOURS[0].hex;
  const shoeC = CLOTH_COLOURS[look.shoeColour]?.hex ?? CLOTH_COLOURS[0].hex;
  const hatC = CLOTH_COLOURS[look.hatColour]?.hex ?? CLOTH_COLOURS[0].hex;
  return {
    k: "#2a1c24",
    s: skin.hex,
    S: skin.shade,
    q: darken(skin.shade, 0.55),
    r: mix(skin.hex, "#ff6f86", light(skin.hex) > 0.6 ? 0.38 : 0.3),
    t: lighten(skin.hex, 0.45),
    T: mix(skin.shade, hair, 0.45),
    h: hair,
    H: darken(hair, 0.25),
    i: lighten(hair, light(hair) > 0.6 ? 0.45 : 0.26),
    I: darken(hair, light(hair) > 0.6 ? 0.5 : 0.6),
    e: "#2a1c24",
    v: EYE_COLOURS[look.eyeColour]?.hex ?? EYE_COLOURS[0].hex,
    w: "#ffffff",
    m: mix(darken(skin.shade, 0.35), "#b8344c", 0.45),
    M: "#5c1f2c",
    n: "#ffffff",
    L: mix("#d9475e", skin.shade, 0.15),
    c: topC,
    C: darken(topC, 0.2),
    D: darken(topC, 0.55),
    d: light(topC) > 0.72 ? darken(topC, 0.3) : lighten(topC, 0.5),
    u: "#f7f2e8",
    U: "#ddd3c2",
    p: bottomC,
    P: darken(bottomC, 0.2),
    O: darken(bottomC, 0.55),
    b: shoeC,
    B: darken(shoeC, 0.3),
    N: light(shoeC) > 0.8 ? "#c9c3b8" : "#f4f0e8",
    a: hatC,
    A: darken(hatC, 0.22),
    z: darken(hatC, 0.55),
    f: "#ff8fb4",
    y: "#ffd84a",
    F: "#5aa75c",
    g: "#6a4a3e",
    G: "#2b2a3d",
    j: "#f3c24f",
  };
}

const CACHE = new Map<string, { art: Sprite; palette: Record<string, string>; bust: Sprite }>();

function cached(look: Look) {
  const key = lookKey(look);
  let hit = CACHE.get(key);
  if (!hit) {
    const art = build(look);
    hit = { art, palette: buildPalette(look), bust: sprite(art.rows.slice(0, 20)) };
    if (CACHE.size > 400) CACHE.clear();
    CACHE.set(key, hit);
  }
  return hit;
}

/** A person's 22 × 32 sprite. */
export function personSprite(look: Look): Sprite {
  return cached(look).art;
}

/** The colours for a person's letters. */
export function personPalette(look: Look): Record<string, string> {
  return cached(look).palette;
}

/** The head and shoulders (the top 20 rows), for portraits. */
export function personBust(look: Look): Sprite {
  return cached(look).bust;
}

/** Every letter in grey, for someone not made yet. */
export function greyPalette(palette: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(palette).map(([k, v]) => {
    const l = light(v);
    return [k, mix("#6f6f78", "#d4d4da", l)];
  }));
}

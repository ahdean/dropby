/**
 * People in pixels: full-body sprites (44 × 68) built from a look's parts
 * (src/lib/adventure/looks.ts). Women and men have their own body shapes.
 * The parts are laid down in order: hair behind, the body, bottoms, shoes,
 * the top, neckwear, the head and face (eyes and mouth from small pixel maps),
 * a beard, hair in front, a hat, glasses and earrings. Then each piece is
 * shaded down its right side and along its lower edge (hair also where it
 * falls over the face), and the whole figure gets an outline in a dark shade
 * of whatever it edges. Each letter in the result is one of the person's
 * colours (`personPalette`); "." is see-through.
 *
 * Layout: x across 0–43 (the middle between 21 and 22), y down from −4 (room
 * for tall hats) to 63: the top of the head at 2, the face on rows 6–28 (brows
 * 12–13, eyes 15–19, the mouth 23–26), the neck 27–30, the top from 31, the
 * hips 43–49, legs 50–59 and shoes 60–63.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";
import {
  CLOTH_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  SKINS,
  choiceOf,
  lookKey,
  type BeardP,
  type BottomP,
  type Choice,
  type ColourChoice,
  type EyeP,
  type FaceP,
  type GlassesP,
  type HairP,
  type HatP,
  type JewelP,
  type Look,
  type MouthP,
  type Sex,
  type ShoeP,
  type TopP,
} from "@/lib/adventure/looks";

export const PERSON_W = 44;
export const PERSON_H = 68;
const W = PERSON_W;
/** Rows above y = 0, for tall hats. */
const TOP = 4;
const H = PERSON_H;
/** The column mirroring x across the middle. */
const mx = (x: number) => W - 1 - x;

type P<T> = Choice & { p: T };

class Grid {
  cells: string[][] = Array.from({ length: H }, () => Array(W).fill("."));
  set(x: number, y: number, c: string) {
    const r = y + TOP;
    if (x >= 0 && r >= 0 && x < W && r < H) this.cells[r][x] = c;
  }
  get(x: number, y: number) {
    const r = y + TOP;
    return x >= 0 && r >= 0 && x < W && r < H ? this.cells[r][x] : ".";
  }
  rect(x0: number, y0: number, x1: number, y1: number, c: string) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  /** A rectangle and its mirror image across the middle. */
  sym(x0: number, y0: number, x1: number, y1: number, c: string) {
    this.rect(x0, y0, x1, y1, c);
    this.rect(mx(x1), y0, mx(x0), y1, c);
  }
  pair(x: number, y: number, c: string) {
    this.set(x, y, c);
    this.set(mx(x), y, c);
  }
  /** A row from the middle out: `w` either side. */
  half(y: number, w: number, c: string) {
    this.rect(22 - w, y, 21 + w, y, c);
  }
  /** A filled ellipse (pixel centres inside), optionally only where `keep` says. */
  ell(cx: number, cy: number, rx: number, ry: number, c: string, keep: (x: number, y: number) => boolean = () => true) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && keep(x, y)) this.set(x, y, c);
      }
  }
  /** The rim of an ellipse, one pixel thick. */
  ring(cx: number, cy: number, rx: number, ry: number, c: string) {
    const inside = (x: number, y: number, a: number, b: number) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (inside(x, y, rx, ry) && !inside(x, y, rx - 1, ry - 1)) this.set(x, y, c);
  }
  /** A filled polygon. */
  poly(pts: [number, number][], c: string) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++) this.set(x, y, c);
    }
  }
  /** Change pixels whose letter is in `from`. */
  recolor(x0: number, y0: number, x1: number, y1: number, from: string, to: string | ((x: number, y: number) => string | null)) {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!from.includes(this.get(x, y))) continue;
        const c = typeof to === "string" ? to : to(x, y);
        if (c) this.set(x, y, c);
      }
  }
  over(x: number, y: number, c: string) {
    if (this.get(x, y) !== ".") this.set(x, y, c);
  }
  /** Draw small pixel rows at (x0, y0): "." leaves what's there; `map` turns letters into colours. */
  stamp(x0: number, y0: number, rows: string[], map: Record<string, string> = {}, mirror = false) {
    rows.forEach((row, dy) => {
      [...row].forEach((ch, dx) => {
        if (ch === ".") return;
        const x = mirror ? mx(x0 + dx) : x0 + dx;
        this.set(x, y0 + dy, map[ch] ?? ch);
      });
    });
  }
}

// --- Bodies ----------------------------------------------------------------------------------

interface Body {
  sex: Sex;
  /** The face's half-width on each row. */
  face: Record<number, number>;
  neck: number;
  /** The body's half-width on each row from the shoulders to the hips. */
  torso: (y: number) => number;
  /** The left arm's columns (outer, inner). */
  arm: [number, number];
  hand: [number, number];
  /** The left leg's columns on a row (under trousers). */
  leg: (y: number) => [number, number];
  /** The left bare leg (thinner). */
  bare: (y: number) => [number, number];
  /** The left foot's columns on rows 60–63. */
  foot: [number, number][];
}

const FACE_TOP: Record<number, number> = { 6: 6, 7: 8, 8: 9, 9: 10, 10: 11 };
for (let y = 11; y <= 20; y++) FACE_TOP[y] = 12;

const FACE_TOP_F: Record<number, number> = { 6: 6, 7: 8, 8: 9, 9: 10, 10: 11 };
for (let y = 11; y <= 20; y++) FACE_TOP_F[y] = 11;

const WOMAN: Body = {
  sex: "f",
  face: { ...FACE_TOP_F, 21: 11, 22: 10, 23: 10, 24: 9, 25: 8, 26: 7, 27: 5, 28: 3 },
  neck: 3,
  torso: (y) => ({ 31: 7, 32: 9, 33: 10, 34: 10, 35: 10, 36: 10, 37: 9, 38: 9, 39: 8, 40: 8, 41: 8, 42: 8 })[y] ?? 9,
  arm: [9, 11],
  hand: [44, 46],
  leg: (y) => (y <= 53 ? [14, 20] : y <= 57 ? [15, 20] : [16, 19]),
  bare: (y) => (y <= 55 ? [15, 19] : [16, 19]),
  foot: [
    [16, 20],
    [15, 20],
    [14, 20],
    [14, 20],
  ],
};

const MAN: Body = {
  sex: "m",
  face: { ...FACE_TOP, 21: 12, 22: 12, 23: 12, 24: 11, 25: 10, 26: 9, 27: 7, 28: 5 },
  neck: 4,
  torso: (y) => (y === 31 ? 9 : y === 32 ? 11 : y <= 45 ? 12 : 11),
  arm: [6, 9],
  hand: [44, 47],
  leg: (y) => (y <= 55 ? [13, 20] : [14, 20]),
  bare: (y) => (y <= 55 ? [14, 19] : [15, 19]),
  foot: [
    [14, 20],
    [13, 20],
    [12, 20],
    [12, 20],
  ],
};

const inFace = (B: Body, x: number, y: number) => {
  const w = B.face[y];
  return w !== undefined && x >= 22 - w && x <= 21 + w;
};

// --- Hair -------------------------------------------------------------------------------------

interface HairShape {
  crown: NonNullable<HairP["crown"]>;
  fringe: NonNullable<HairP["fringe"]>;
  length: NonNullable<HairP["length"]>;
  texture: NonNullable<HairP["texture"]>;
  vol: number;
}

const LENGTH_END = { crop: 15, ear: 22, chin: 27, shoulder: 34, chest: 42, waist: 52 } as const;

function shapeOf(p: HairP): HairShape {
  return { crown: p.crown ?? "round", fringe: p.fringe ?? "open", length: p.length ?? "crop", texture: p.texture ?? "straight", vol: p.vol ?? 0 };
}

/** The first row below the hair in front, at a column over the face. */
function fringeY(f: HairShape["fringe"], x: number): number {
  const d = Math.abs(x - 21.5);
  switch (f) {
    case "blunt":
      return 12 + (x % 5 === 2 ? 1 : 0);
    case "side":
      return x <= 14 ? 8 : Math.min(15, Math.round(8 + (x - 14) * 0.36)) + (x === 30 || x === 31 ? 1 : 0);
    case "curtain":
      return Math.round(7 + d * 0.5);
    case "middle":
      return Math.round(6 + d * 0.38);
    case "wispy":
      return x % 3 === 0 ? 10 : 12;
    case "longSide":
      return x <= 14 ? 8 : Math.min(20, Math.round(8 + (x - 14) * 0.62));
    case "short":
      return 9 + (x % 3 === 0 ? 1 : 0);
    case "parted":
      return x < 16 ? 8 : 10 + (x > 28 ? 1 : 0);
    case "slick":
      return 7;
    case "receding":
      return d > 8 ? 11 : 9;
    case "none":
      return 0;
    default:
      return 8 + Math.round((d / 12) ** 2 * 2);
  }
}

function hairBack(g: Grid, p: HairP) {
  const s = shapeOf(p);
  const end = LENGTH_END[s.length];
  const wide = s.texture === "curly" ? 2 : s.texture === "wavy" ? 1 : 0;
  if (s.crown === "coily") {
    g.ell(21.5, 13, 17 + s.vol, 15 + s.vol * 0.6, "H");
  } else if (end > 22 && s.crown !== "bald" && s.crown !== "buzz" && s.crown !== "fade") {
    // long hair falls behind the shoulders
    for (let y = 8; y <= end; y++) {
      const taper = y > end - 3 ? end - y - 2 : 0;
      const wave = s.texture === "wavy" ? [0, 0, 1, 1, 0, 0, -1, -1][y % 8] : 0;
      const w = Math.min(17 + wide, 13 + Math.floor((y - 8) / 2)) + taper + wave;
      g.half(y, Math.max(4, w), "H");
    }
  }
  const tie = p.tie;
  if (tie === "ponyHigh") {
    g.ell(32, 3, 3, 2.5, "H");
    for (let y = 4; y <= 32; y++) {
      const w = y < 26 ? 3 : y < 30 ? 2 : 1;
      const x = 35 + Math.round(Math.sin(y / 5) * 1.2);
      g.rect(x - w, y, x + w, y, "H");
    }
  } else if (tie === "ponyLow" || tie === "mullet") {
    const end2 = tie === "mullet" ? 34 : 40;
    for (let y = 18; y <= end2; y++) {
      if (tie === "mullet") g.half(y, Math.min(14, 11 + Math.floor((y - 18) / 4)), "H");
      else g.rect(31 + (y > 30 ? 1 : 0), y, 35 - (y > 36 ? 1 : 0), y, "H");
    }
  } else if (tie === "twin" || tie === "twinLow") {
    const y0 = tie === "twin" ? 5 : 18;
    for (let y = y0; y <= y0 + 28; y++) {
      const w = y > y0 + 24 ? 1 : 3;
      const x = 5 + Math.round(Math.sin((y - y0) / 6) * 1);
      g.rect(x - w, y, x + w, y, "H");
      g.rect(mx(x + w), y, mx(x - w), y, "H");
    }
  } else if (tie === "halfUp") {
    g.ell(28, 0, 3.5, 3, "H");
  } else if (tie === "bunLow") {
    g.ell(31, 21, 4, 4, "H");
  }
}

function hairFront(g: Grid, p: HairP) {
  const s = shapeOf(p);
  const v = s.vol;
  if (s.crown === "bald" || s.crown === "balding") {
    if (s.crown === "balding") {
      for (const x0 of [8, 32]) g.rect(x0, 9, x0 + 3, 18, "h");
      g.rect(9, 8, 11, 8, "h");
      g.rect(32, 8, 34, 8, "h");
    }
    return;
  }
  // the top of the head
  const cy = 14.5;
  const below = (x: number, y: number) => {
    if (x >= 10 && x <= 33) return y < fringeY(s.fringe, x);
    return y < (s.length === "crop" ? 12 : 14);
  };
  if (s.crown === "buzz" || s.crown === "fade" || s.crown === "mohawk") {
    // close-cropped: stubble over the skull
    g.ell(21.5, cy, 12.6, 12.4, "h", (x, y) => y < (x >= 11 && x <= 32 ? 9 : 15) && (x + y) % 2 === 0);
    g.ell(21.5, cy, 12.6, 12.4, "H", (x, y) => y < (x >= 11 && x <= 32 ? 9 : 15) && (x + y) % 2 === 1);
    if (s.crown === "fade") {
      g.ell(21.5, 12.5, 11.5 + v * 0.5, 10.5 + v * 0.5, "h", (x, y) => y < 9 && (x >= 12 && x <= 31));
      if (s.texture === "curly") for (let x = 12; x <= 31; x += 3) g.ell(x + 0.5, 3, 2, 2, "h");
      if (s.fringe === "side") g.poly([[12, 6], [33, 5], [33, 10], [20, 9]], "h");
    }
    if (s.crown === "mohawk") {
      for (let x = 18; x <= 25; x++) for (let y = Math.abs(x - 21.5) > 2.5 ? -1 : -3; y <= 8; y++) g.set(x, y, "h");
      for (const x of [18, 21, 24]) g.set(x, -4, "h");
    }
    if (s.fringe === "slick") g.rect(12, 6, 31, 8, "h");
  } else if (s.crown === "coily") {
    g.ell(21.5, 12, 16 + v, 13.5 + v * 0.6, "h", (x, y) => (x >= 11 && x <= 32 ? y < 9 : y < 22));
  } else {
    const rx = 13 + (s.crown === "volume" ? 1 : 0) + (s.crown === "flat" ? -0.4 : 0) + v * 0.6 + (s.texture === "curly" ? 0.8 : 0);
    const ry = 12.5 + (s.crown === "volume" ? 1.5 : 0) + (s.crown === "flat" ? -0.6 : 0) + v * 0.5 + (s.texture === "curly" ? 0.8 : 0);
    g.ell(21.5, cy, rx, ry, "h", below);
    // the fringe below the ellipse at the sides of the face
    for (let x = 10; x <= 33; x++) for (let y = 6; y < fringeY(s.fringe, x); y++) if (g.get(x, y) !== "h" && y > 8) g.set(x, y, "h");
  }
  // shapes on top
  switch (s.crown) {
    case "quiff":
      g.ell(24, 2.5, 8, 4.5, "h", (x, y) => y < 7);
      g.ell(26, 0.5, 4, 2.5, "h");
      break;
    case "pomp":
      g.ell(22, 1.5, 11, 5.5, "h", (x, y) => y < 8);
      break;
    case "messy":
      for (const [x, y, w] of [[12, 3, 2], [17, 0, 2], [23, -1, 3], [29, 1, 2], [33, 5, 1.5]] as const) g.poly([[x - w, y + 3], [x + 0.5, y], [x + w, y + 3]], "h");
      break;
    case "spiky":
      for (const [x, y] of [[10, 2], [14, -2], [19, -4], [24, -4], [29, -2], [33, 2]] as const) g.poly([[x - 3, y + 5], [x, y - 1], [x + 3, y + 5]], "h");
      break;
    case "fauxhawk":
      g.poly([[16, 5], [18, -1], [21, -2], [23, -2], [26, -1], [28, 5]], "h");
      break;
    case "curly":
      for (let i = 0; i < 13; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        g.ell(21.5 + Math.cos(a) * (13.5 + v * 0.5), 14 + Math.sin(a) * (13 + v * 0.5), 2.6, 2.6, "h", (x, y) => y < 15);
      }
      break;
  }
  // the sides
  const end = LENGTH_END[s.length];
  if (s.crown !== "coily" && s.crown !== "buzz" && s.crown !== "fade" && s.crown !== "mohawk") {
    if (s.length === "crop") {
      g.rect(9, 10, 10, 16, "h");
      g.rect(33, 10, 34, 16, "h");
    } else {
      const curly = s.texture === "curly" ? 1 : 0;
      for (let y = 9; y <= end; y++) {
        const wave = s.texture === "wavy" ? [0, 0, -1, -1, 0, 0, 1, 1][y % 8] : 0;
        const bump = curly && y % 4 < 2 ? 1 : 0;
        const tip = y >= end - 1 ? 1 : 0;
        const outer = 7 - curly - bump + wave + tip + (s.length === "ear" ? 1 : 0) - (y > 24 ? Math.min(2, Math.floor((y - 24) / 7)) : 0);
        const inner = 11 + (y > 28 ? 0 : 0) - (y >= end ? 1 : 0);
        g.rect(outer, y, inner, y, "h");
        g.rect(mx(inner), y, mx(outer), y, "h");
      }
      if (s.length === "chin") {
        g.rect(9, end + 1, 13, end + 1, "h");
        g.rect(30, end + 1, 34, end + 1, "h");
      }
    }
  }
  // ties in front
  switch (p.tie) {
    case "bunTop":
      g.ell(21.5, -0.5, 5, 4.2, "h");
      g.rect(18, 3, 25, 3, "x");
      break;
    case "manBun":
      g.ell(22, -0.5, 4, 3.5, "h");
      g.rect(19, 2, 25, 2, "x");
      break;
    case "topKnot":
      g.ell(22, -1, 3.2, 3, "h");
      g.rect(20, 1, 24, 1, "x");
      break;
    case "spaceBuns":
      g.ell(11.5, 1.5, 4.5, 4.2, "h");
      g.ell(31.5, 1.5, 4.5, 4.2, "h");
      break;
    case "puff":
      g.ell(21.5, -1, 8.5, 5.5, "h");
      g.rect(14, 4, 29, 5, "x");
      break;
    case "ponyHigh":
      g.rect(30, 2, 33, 3, "x");
      break;
    case "ponySide":
      for (let y = 14; y <= 36; y++) {
        const w = y < 30 ? 2 : 1;
        const x = 34 + Math.round(Math.sin(y / 5));
        g.rect(x - w, y, x + w, y, "h");
      }
      g.rect(32, 15, 36, 16, "x");
      break;
    case "twin":
      g.rect(2, 6, 7, 7, "x");
      g.rect(36, 6, 41, 7, "x");
      break;
    case "twinLow":
      g.rect(3, 19, 7, 20, "x");
      g.rect(36, 19, 40, 20, "x");
      break;
    case "braidSide":
      braid(g, 32, 16, 44);
      break;
    case "braids":
      braid(g, 9, 18, 42);
      braid(g, 34, 18, 42);
      break;
  }
  // texture
  hairTexture(g, s);
}

/** A braid hanging from (x, y0) to y1: crossed strands, a tie and a tuft. */
function braid(g: Grid, x: number, y0: number, y1: number) {
  for (let y = y0; y <= y1; y++) {
    const k = (y - y0) % 4;
    g.rect(x - 2, y, x + 2, y, "h");
    if (k === 0) g.rect(x - 2, y, x, y, "H");
    if (k === 2) g.rect(x, y, x + 2, y, "H");
  }
  g.rect(x - 1, y1 + 1, x + 1, y1 + 2, "x");
  g.rect(x - 2, y1 + 3, x + 2, y1 + 5, "h");
  g.set(x, y1 + 6, "h");
}

function hairTexture(g: Grid, s: HairShape) {
  for (let y = -4; y < 60; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) !== "h") continue;
      if (s.texture === "curly" || s.texture === "coily") {
        if ((x * 7 + y * 13) % 23 === 0) g.set(x, y, "i");
        else if ((x * 5 + y * 3) % 7 === 0) g.set(x, y, "H");
      } else if (s.texture === "locs") {
        if (x % 3 === 0) g.set(x, y, "H");
      }
    }
  // a shine across the top
  if (s.texture !== "coily" && s.crown !== "buzz" && s.crown !== "fade") {
    const top = s.crown === "pomp" ? -3 : s.crown === "quiff" ? -1 : 2;
    for (const [x0, x1, dy] of [[13, 17, 4], [12, 14, 5], [25, 28, 3], [27, 29, 4]] as const)
      for (let x = x0; x <= x1; x++) if (g.get(x, top + dy) === "h") g.set(x, top + dy, "i");
  }
}

// --- The body and clothes --------------------------------------------------------------------

function skin(g: Grid, B: Body) {
  // neck
  g.rect(22 - B.neck, 26, 21 + B.neck, 30, "S");
  // shoulders and body (under the clothes)
  for (let y = 31; y <= 49; y++) g.half(y, B.torso(y), "s");
  // arms and hands
  const [a0, a1] = B.arm;
  g.rect(a0, 33, a1, 43, "s");
  g.rect(mx(a1), 33, mx(a0), 43, "s");
  g.rect(a0 + 1, 32, a1, 32, "s");
  g.rect(mx(a1), 32, mx(a0 + 1), 32, "s");
  g.set(a1, 33, "S");
  g.set(mx(a1), 33, "S");
  for (let y = B.hand[0]; y <= B.hand[1]; y++) {
    const cut = y === B.hand[1] ? 1 : 0;
    g.rect(a0 + cut, y, a1, y, "s");
    g.rect(mx(a1), y, mx(a0 + cut), y, "s");
  }
  // legs
  for (let y = 48; y <= 59; y++) {
    const [l0, l1] = B.bare(y);
    g.rect(l0, y, l1, y, "s");
    g.rect(mx(l1), y, mx(l0), y, "s");
  }
}

function bottoms(g: Grid, look: Look, B: Body) {
  const p = choiceOf<P<BottomP>>(look, "bottom").p;
  if (p.kind === "skirt") {
    const hem = p.hem ?? 55;
    for (let y = 43; y <= hem; y++) {
      const k = y - 43;
      const flare = p.style === "pencil" || p.style === "denim" ? Math.floor(k / 5) : p.style === "pleated" ? Math.floor(k / 2.2) : p.style === "tiered" ? Math.floor(k / 4) * 2 + 1 : Math.floor(k / 2.6);
      g.half(y, B.torso(Math.min(y, 49)) + flare, "b");
    }
    g.half(43, B.torso(43), "B");
    if (p.style === "pleated") for (let y = 46; y <= hem; y++) for (let x = 0; x < W; x++) if (g.get(x, y) === "b" && Math.abs(x - 21.5) % 3 < 1) g.set(x, y, "B");
    if (p.style === "tiered") for (const y of [48, 53]) if (y < hem) g.recolor(0, y, W - 1, y, "b", "B");
    if (p.style === "denim") {
      g.rect(21, 44, 21, hem, "B");
      g.set(22, 44, "j");
      g.rect(15, 46, 17, 47, "B");
      g.rect(26, 46, 28, 47, "B");
    }
    g.recolor(0, hem, W - 1, hem, "b", "B");
    return;
  }
  // trousers and shorts
  for (let y = 43; y <= 49; y++) g.half(y, B.torso(y), "b");
  g.rect(21, 47, 22, 49, "B");
  const end = p.kind === "shorts" ? (p.hem ?? 52) : p.cut === "culottes" ? 55 : 59;
  for (let y = 50; y <= end; y++) {
    let [l0, l1] = B.leg(y);
    if (p.cut === "wide" || p.cut === "culottes" || p.cut === "cargo") l0 -= y > 52 ? 1 : 0;
    if (p.cut === "flare") l0 -= y >= 57 ? 2 : y >= 55 ? 1 : 0;
    if (p.cut === "leggings") [l0, l1] = B.bare(y);
    if (p.kind === "shorts") l0 -= 1;
    g.rect(l0, y, l1, y, "b");
    g.rect(mx(l1), y, mx(l0), y, "b");
    g.set(l1, y, "B");
  }
  if (p.cut === "jogger") {
    g.recolor(0, 57, W - 1, 59, "b", "B");
  }
  if (p.cut === "rolled") g.recolor(0, 57, W - 1, 58, "bB", "Q");
  if (p.cut === "ripped") {
    for (const [x, y] of [[16, 53], [17, 53], [16, 54], [27, 52], [26, 52]] as const) g.set(x, y, "s");
    g.set(17, 54, "Q");
    g.set(27, 53, "Q");
  }
  if (p.cut === "suit") {
    const c = Math.round((B.leg(52)[0] + B.leg(52)[1]) / 2);
    g.rect(c, 50, c, 59, "B");
    g.rect(mx(c), 50, mx(c), 59, "B");
  }
  if (p.cut === "cargo") {
    const [l0] = B.leg(52);
    g.rect(l0, 51, l0 + 2, 54, "B");
    g.rect(mx(l0 + 2), 51, mx(l0), 54, "B");
    g.rect(l0, 51, l0 + 2, 51, "Q");
    g.rect(mx(l0 + 2), 51, mx(l0), 51, "Q");
  }
  if (p.cut === "board") {
    const [l0] = B.leg(52);
    g.rect(l0 - 1, 50, l0 - 1, end, "x");
    g.rect(mx(l0 - 1), 50, mx(l0 - 1), end, "x");
  }
  if (p.kind === "shorts") g.recolor(0, end, W - 1, end, "b", "B");
  // pockets and a seam at the waist
  g.half(43, B.torso(43), "B");
}

function shoes(g: Grid, look: Look, B: Body) {
  const kind = choiceOf<P<ShoeP>>(look, "shoes").p.kind;
  const foot = (rows: [number, number][], y0: number, c: string | ((i: number) => string)) => {
    rows.forEach(([x0, x1], i) => {
      const col = typeof c === "string" ? c : c(i);
      g.rect(x0, y0 + i, x1, y0 + i, col);
      g.rect(mx(x1), y0 + i, mx(x0), y0 + i, col);
    });
  };
  const shaft = (from: number, c: string) => {
    for (let y = from; y <= 59; y++) {
      const [l0, l1] = B.bare(y);
      g.rect(l0 - 1, y, l1, y, c);
      g.rect(mx(l1), y, mx(l0 - 1), y, c);
    }
  };
  const F = B.foot;
  switch (kind) {
    case "flats":
    case "maryjanes":
    case "loafers":
      foot(F.slice(1), 61, (i) => (i === 2 ? "F" : "f"));
      g.rect(F[0][0], 60, F[0][1] - 1, 60, "s");
      g.rect(mx(F[0][1] - 1), 60, mx(F[0][0]), 60, "s");
      if (kind === "maryjanes") {
        g.rect(F[1][0] + 1, 60, F[1][1] - 1, 60, "F");
        g.rect(mx(F[1][1] - 1), 60, mx(F[1][0] + 1), 60, "F");
      }
      if (kind === "loafers") foot([[F[1][0] + 2, F[1][1] - 1]], 61, "F");
      break;
    case "sandals":
      foot(F, 60, (i) => (i === 3 ? "F" : "s"));
      foot([[F[1][0], F[1][1]]], 61, "f");
      foot([[F[0][0] + 1, F[0][0] + 2]], 60, "f");
      break;
    case "heels":
      foot([F[0], F[1], [F[2][0], F[2][1] - 2]], 60, "f");
      g.rect(F[3][1] - 1, 63, F[3][1], 63, "F");
      g.rect(mx(F[3][1]), 63, mx(F[3][1] - 1), 63, "F");
      g.rect(F[2][0], 63, F[2][0] + 1, 63, "F");
      g.rect(mx(F[2][0] + 1), 63, mx(F[2][0]), 63, "F");
      break;
    case "ankleboots":
    case "boots":
      shaft(55, "f");
      foot(F, 60, (i) => (i === 3 ? "F" : "f"));
      g.recolor(0, 55, W - 1, 55, "f", "F");
      break;
    case "kneeboots":
      shaft(50, "f");
      foot(F, 60, (i) => (i === 3 ? "F" : "f"));
      g.recolor(0, 50, W - 1, 50, "f", "F");
      break;
    case "workboots":
      shaft(54, "f");
      foot(F, 60, (i) => (i === 3 ? "F" : "f"));
      for (const y of [56, 58]) {
        const [l0, l1] = B.bare(y);
        const c = Math.round((l0 + l1) / 2);
        g.set(c, y, "j");
        g.set(mx(c), y, "j");
      }
      break;
    case "hightops":
      shaft(56, "f");
      foot(F, 60, (i) => (i === 3 ? "N" : "f"));
      g.recolor(0, 56, W - 1, 56, "f", "N");
      break;
    case "dress":
      foot(F.slice(1), 61, (i) => (i === 2 ? "F" : "f"));
      g.rect(F[0][0], 60, F[0][1] - 1, 60, "b");
      g.rect(mx(F[0][1] - 1), 60, mx(F[0][0]), 60, "b");
      g.set(F[2][0] + 1, 62, "w");
      g.set(mx(F[2][0] + 1), 62, "w");
      break;
    default: {
      // sneakers and slip-ons
      foot(F, 60, (i) => (i === 3 ? "N" : "f"));
      if (kind === "sneakers") {
        const c = Math.round((F[0][0] + F[0][1]) / 2);
        for (const [x, y] of [[c - 1, 60], [c + 1, 60], [c, 61]] as const) {
          g.set(x, y, "N");
          g.set(mx(x), y, "N");
        }
      }
    }
  }
}

function top(g: Grid, look: Look, B: Body) {
  const p = choiceOf<P<TopP>>(look, "top").p;
  const ex = new Set(p.extras ?? []);
  const end = { crop: 39, waist: 43, hip: 46, tunic: 49, dress: 54, midi: 57, maxi: 59, coat: 54, longcoat: 57 }[p.len];
  const dress = p.len === "dress" || p.len === "midi" || p.len === "maxi";
  const coat = p.len === "coat" || p.len === "longcoat";
  const puffy = p.pattern === "quilted" ? 1 : 0;
  // the body of it
  for (let y = 31; y <= end; y++) {
    let w = B.torso(Math.min(y, 49)) + puffy + (coat && y >= 33 ? 1 : 0);
    if ((dress || coat) && y >= 44) w += Math.floor(((y - 43) * (p.flare ?? 1)) / 5);
    g.half(y, w, "c");
  }
  if (coat) g.rect(21, 44, 22, end, "C");
  // sleeves (or bare arms and shoulders)
  const [a0, a1] = B.arm;
  const sleeveEnd = { none: 0, straps: 0, cap: 35, short: 37, elbow: 39, long: 43, puff: 36, rolled: 40, offShoulder: 38 }[p.sleeves];
  const sleeve = ex.has("sleevesInner") ? "u" : p.pattern === "raglan" ? "x" : "c";
  const sleeveShade = sleeve === "u" ? "U" : sleeve === "x" ? "X" : "C";
  if (p.sleeves === "none" || p.sleeves === "straps" || p.sleeves === "offShoulder") {
    g.half(31, B.torso(31), "s");
    g.half(32, B.torso(32), "s");
    if (p.sleeves === "offShoulder") for (const y of [33, 34]) g.half(y, B.torso(y), "s");
  }
  if (sleeveEnd) {
    const y0 = p.sleeves === "offShoulder" ? 35 : 32;
    for (let y = y0; y <= sleeveEnd; y++) {
      const out = p.sleeves === "puff" && y >= 33 && y <= 35 ? 1 : 0;
      const x0 = (y === 32 ? a0 + 1 : a0) - out - puffy;
      g.rect(x0, y, a1, y, sleeve);
      g.rect(mx(a1), y, mx(x0), y, sleeve);
      g.set(a1, y, sleeveShade);
      g.set(mx(a1), y, sleeveShade);
    }
    if (p.pattern === "raglan") {
      for (let y = 31; y <= 34; y++) {
        const w = B.torso(y);
        g.rect(22 - w, y, 22 - w + (34 - y), y, "x");
        g.rect(21 + w - (34 - y), y, 21 + w, y, "x");
      }
    }
    if (p.sleeves === "rolled") {
      g.rect(a0 - puffy, sleeveEnd - 1, a1, sleeveEnd, "d");
      g.rect(mx(a1), sleeveEnd - 1, mx(a0 - puffy), sleeveEnd, "d");
    }
    if (ex.has("cuffs") && sleeveEnd === 43) {
      g.rect(a0 - puffy, 42, a1, 43, sleeveShade);
      g.rect(mx(a1), 42, mx(a0 - puffy), 43, sleeveShade);
    }
    if (p.sleeves === "puff" || p.sleeves === "offShoulder") {
      g.rect(a0 - 1, sleeveEnd, a1, sleeveEnd, sleeveShade);
      g.rect(mx(a1), sleeveEnd, mx(a0 - 1), sleeveEnd, sleeveShade);
    }
  }
  if (p.sleeves === "straps") {
    g.rect(16, 31, 16, 33, "c");
    g.rect(27, 31, 27, 33, "c");
  }
  // the neckline
  const neckSkin = (rows: [number, number, number][]) => rows.forEach(([y, x0, x1]) => g.rect(x0, y, x1, y, y === rows[0][0] ? "S" : "s"));
  const n = B.neck;
  switch (p.neck) {
    case "v":
    case "wrap":
      neckSkin([
        [31, 21 - n, 22 + n],
        [32, 22 - n, 21 + n],
        [33, 23 - n, 20 + n],
        [34, 21, 22],
      ]);
      if (p.neck === "wrap") g.poly([[25, 33], [26, 33], [16, 44], [15, 44]], "C");
      break;
    case "scoop":
      neckSkin([
        [31, 16, 27],
        [32, 17, 26],
        [33, 18, 25],
        [34, 20, 23],
      ]);
      break;
    case "square":
      neckSkin([
        [31, 16, 27],
        [32, 16, 27],
        [33, 16, 27],
        [34, 16, 27],
      ]);
      break;
    case "boat":
      neckSkin([
        [31, 15, 28],
        [32, 18, 25],
      ]);
      break;
    case "turtle":
      g.rect(22 - n - 1, 26, 21 + n + 1, 31, "c");
      for (let x = 22 - n - 1; x <= 21 + n + 1; x += 2) g.rect(x, 26, x, 30, "C");
      break;
    case "hood":
      g.rect(14, 29, 18, 32, "c");
      g.rect(25, 29, 29, 32, "c");
      g.rect(17, 30, 18, 32, "C");
      g.rect(25, 30, 26, 32, "C");
      neckSkin([[31, 22 - n, 21 + n]]);
      break;
    case "sailor":
      for (let y = 31; y <= 35; y++) {
        const w = B.torso(y);
        g.rect(22 - w, y, 22 - w + 2, y, "x");
        g.rect(21 + w - 2, y, 21 + w, y, "x");
      }
      g.half(35, B.torso(35), "x");
      g.half(34, B.torso(34) - 3, "u");
      neckSkin([
        [31, 21 - n, 22 + n],
        [32, 22 - n, 21 + n],
        [33, 21, 22],
      ]);
      break;
    default:
      neckSkin([[31, 22 - n, 21 + n]]);
  }
  if (p.neck === "collar" || p.neck === "polo") {
    const col = p.pattern ? "u" : "d";
    for (const [x, y] of [[22 - n - 2, 31], [22 - n - 1, 31], [22 - n, 31], [22 - n - 1, 32], [22 - n, 32], [22 - n + 1, 32], [22 - n, 33], [22 - n + 1, 33]] as const) g.pair(x, y, col);
    if (p.neck === "polo") {
      g.rect(21, 32, 21, 36, "C");
      g.set(22, 33, "d");
      g.set(22, 35, "d");
    }
  }
  if (p.neck === "henley") {
    g.rect(21, 32, 21, 37, "C");
    for (const y of [33, 35, 37]) g.set(22, y, "d");
  }
  // patterns
  const pat = (fn: (x: number, y: number) => string | null) => g.recolor(0, 26, W - 1, end, "c", fn);
  switch (p.pattern) {
    case "stripes":
      pat((x, y) => (Math.floor((y - 31) / 2) % 2 === 1 ? "x" : null));
      break;
    case "thin":
      pat((x, y) => (y % 3 === 0 ? "x" : null));
      break;
    case "plaid":
      pat((x, y) => (x % 4 === 0 ? "C" : y % 4 === 2 ? "d" : null));
      break;
    case "gingham":
      pat((x, y) => ((Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 1 ? "d" : null));
      break;
    case "dots":
      pat((x, y) => ((x + (Math.floor(y / 3) % 2) * 3) % 6 === 1 && y % 3 === 1 ? "u" : null));
      break;
    case "floral":
      pat((x, y) => {
        const cx = (x + (Math.floor(y / 5) % 2) * 4) % 8;
        const cy = y % 5;
        if (cx === 3 && cy === 2) return "u";
        if ((Math.abs(cx - 3) === 1 && cy === 2) || (cx === 3 && Math.abs(cy - 2) === 1)) return "x";
        return null;
      });
      break;
    case "cable":
      pat((x, y) => {
        const d = Math.abs(x - 21.5);
        return (Math.abs(d - 4.5) < 1 && (y % 4 < 2 ? x % 2 === 0 : x % 2 === 1)) || Math.abs(d - 8.5) < 0.6 ? "C" : y % 4 === 0 && Math.abs(d - 4.5) < 1.6 ? "d" : null;
      });
      break;
    case "quilted":
      pat((x, y) => (y % 3 === 0 ? "C" : null));
      break;
    case "denim":
      pat((x, y) => (y === 35 ? "C" : null));
      break;
    case "tiers":
      pat((x, y) => (y === 47 || y === 52 ? "C" : null));
      break;
    case "rib":
      pat((x) => (x % 3 === 0 ? "C" : null));
      break;
  }
  // open fronts
  const inner = ex.has("innerAccent") ? "x" : "u";
  const innerShade = inner === "x" ? "X" : "U";
  const strip = (x0: number, x1: number, y0: number, y1: number) => {
    g.rect(x0, y0, x1, y1, inner);
    g.rect(x1, y0 + 1, x1, y1, innerShade);
  };
  const frontEnd = Math.min(end, coat ? 49 : end);
  switch (p.open) {
    case "cardigan":
      strip(22 - n, 21 + n, 31, frontEnd);
      g.rect(21 - n, 31, 21 - n, frontEnd, "C");
      g.rect(22 + n, 31, 22 + n, frontEnd, "C");
      neckSkin([[31, 22 - n + 1, 21 + n - 1]]);
      break;
    case "jacket":
    case "shirt":
      strip(22 - n, 21 + n, 31, frontEnd);
      neckSkin([[31, 22 - n + 1, 21 + n - 1]]);
      g.rect(21 - n, 31, 21 - n, frontEnd, "C");
      g.rect(22 + n, 31, 22 + n, frontEnd, "C");
      break;
    case "zip":
      g.rect(21, 32, 22, end, "C");
      g.rect(21, 33, 22, 33, "j");
      break;
    case "blazer":
      for (let y = 31; y <= 40; y++) {
        const w = Math.max(0, n + 1 - Math.floor((y - 31) / 3));
        if (w > 0) {
          g.half(y, w, "u");
          g.rect(22 + w - 1, y, 21 + w, y, "U");
        }
      }
      neckSkin([[31, 22 - n + 1, 21 + n - 1]]);
      break;
  }
  if (ex.has("lapels")) {
    for (let y = 31; y <= 37; y++) {
      const k = y - 31;
      const x = 22 - n - 2 + Math.floor(k / 2);
      g.rect(x - 1, y, x, y, "C");
      g.rect(mx(x), y, mx(x - 1), y, "C");
    }
  }
  // extras
  if (ex.has("buttons") && p.open !== "cardigan") for (let y = 34; y <= Math.min(end, 46); y += 3) g.set(21, y, "d");
  if (ex.has("buttons") && p.open === "cardigan") for (let y = 34; y <= Math.min(end, 46); y += 3) g.set(21 - n, y, "d");
  if (ex.has("doubleButtons")) for (let y = 34; y <= Math.min(end, 46); y += 3) g.pair(17, y, "d");
  if (ex.has("pocket")) {
    const x0 = 22 - B.torso(35) + 2;
    g.rect(x0, 35, x0 + 3, 35, "C");
    g.rect(x0, 36, x0, 38, "C");
    g.rect(x0 + 3, 36, x0 + 3, 38, "C");
  }
  if (ex.has("pockets")) {
    const x0 = 22 - B.torso(35) + 2;
    for (const xx of [x0, mx(x0 + 3)]) {
      g.rect(xx, 35, xx + 3, 36, "C");
      g.set(xx + 1, 36, "d");
    }
  }
  if (ex.has("belt") || ex.has("sash")) {
    const y = B.sex === "f" ? 41 : 43;
    g.recolor(0, y, W - 1, y + 1, "cCdux", "x");
    if (ex.has("belt")) g.rect(21, y, 22, y + 1, "j");
    else {
      g.rect(25, y + 2, 26, y + 5, "x");
      g.rect(27, y + 2, 27, y + 4, "X");
    }
  }
  if (ex.has("bow")) {
    g.rect(19, 32, 20, 33, "x");
    g.rect(23, 32, 24, 33, "x");
    g.rect(21, 32, 22, 33, "X");
  }
  if (ex.has("tie")) {
    g.rect(21, 31, 22, 32, "X");
    for (let y = 33; y <= 41; y++) g.rect(y < 40 ? 20 : 21, y, y < 40 ? 23 : 22, y, "x");
    g.rect(23, 33, 23, 39, "X");
  }
  if (ex.has("ruffle")) {
    const y = p.sleeves === "offShoulder" ? 35 : 31;
    for (let x = 0; x < W; x++) if ("cC".includes(g.get(x, y)) && x % 2 === 0) g.set(x, y, "d");
    for (let x = 0; x < W; x++) if (g.get(x, end) === "c" && x % 2 === 1) g.set(x, end, "d");
  }
  if (ex.has("hem")) g.recolor(0, end - 1, W - 1, end, "cd", p.pattern === "cable" || p.len === "hip" ? "C" : "x");
  if (ex.has("bib")) {
    const bib = p.len === "dress" ? "c" : "b";
    const bibShade = bib === "b" ? "B" : "C";
    if (bib === "c") {
      // a pinafore: the blouse underneath, the dress over it
      g.recolor(0, 31, W - 1, 35, "cCd", "u");
    }
    const w = B.sex === "f" ? 5 : 6;
    g.rect(22 - w, 36, 21 + w, Math.max(43, end > 43 ? 43 : end), bib);
    g.rect(21 + w, 37, 21 + w, 43, bibShade);
    g.rect(22 - w, 31, 23 - w, 35, bib);
    g.rect(20 + w, 31, 21 + w, 35, bib);
    g.set(22 - w, 36, "j");
    g.set(21 + w, 36, "j");
    g.rect(20, 38, 23, 40, bibShade);
  }
  if (ex.has("apron")) {
    const y1 = dress ? end - 2 : B.sex === "m" ? 52 : 47;
    const w = B.sex === "f" ? 6 : 7;
    g.rect(22 - w, 37, 21 + w, y1, "u");
    g.rect(21 + w, 38, 21 + w, y1, "U");
    g.rect(19, 32, 24, 36, "u");
    g.rect(22 - w, 37, 21 + w, 37, "U");
    g.rect(19, 40, 24, 42, "U");
  }
  if (ex.has("vest")) {
    // the sweater vest over a shirt: sleeves (already) and a collar of the shirt
    g.pair(18, 31, "u");
    g.pair(19, 31, "u");
    g.pair(19, 32, "u");
  }
  if (ex.has("star")) {
    g.stamp(19, 35, ["..x..", ".xxx.", "xxxxx", ".xxx.", ".x.x."], { x: "x" });
  }
  if (ex.has("laces")) {
    for (let y = 33; y <= 42; y++) {
      const k = (y - 33) % 3;
      g.set(20 + k, y, "x");
      g.set(23 - k, y, "x");
    }
  }
  if (ex.has("drawstrings")) {
    g.rect(19, 32, 19, 36, "u");
    g.rect(24, 32, 24, 36, "u");
  }
  if (ex.has("patch")) {
    const x0 = 22 - B.torso(35) + 2;
    g.rect(x0, 35, x0 + 3, 38, "x");
    g.rect(x0 + 1, 36, x0 + 2, 37, "u");
  }
}

function neckwear(g: Grid, look: Look, B: Body) {
  const j = choiceOf<P<JewelP>>(look, "jewellery").p;
  const n = B.neck;
  switch (j.neck) {
    case "necklace":
    case "pearls":
    case "chain":
    case "pendant":
    case "dogtags": {
      const dot = j.neck === "pearls" ? "Z" : "j";
      const deep = j.neck === "pendant" || j.neck === "dogtags" ? 1 : 0;
      const pts: [number, number][] = [
        [22 - n - 2, 30],
        [22 - n - 1, 31],
        [22 - n, 32 + deep],
        [21, 33 + deep],
      ];
      for (const [x, y] of pts) {
        g.pair(x, y, j.neck === "pearls" && (x + y) % 2 ? "J" : dot);
        if (j.neck === "chain") g.pair(x, y + 1, "J");
      }
      if (j.neck === "pendant") g.stamp(20, 35, [".jj.", "jxxj", ".jj."]);
      if (j.neck === "necklace") g.rect(21, 34, 22, 34, "j");
      if (j.neck === "dogtags") g.stamp(20, 35, ["ZZ..", "ZZZZ", "ZZZZ", "..ZZ"]);
      break;
    }
    case "choker":
      g.rect(22 - n, 28, 21 + n, 29, "k");
      g.rect(21, 30, 22, 30, "j");
      break;
    case "neckerchief":
      g.poly([[16, 30], [27, 30], [21.5, 37]], "x");
      g.rect(20, 30, 23, 31, "X");
      break;
    case "bowtie":
      g.stamp(18, 30, ["xx....xx", "xxxXXxxx", "xx....xx"]);
      break;
    case "scarf":
      for (let y = 27; y <= 32; y++) g.half(y, n + 3 + (y > 29 ? 1 : 0), y % 2 ? "x" : "X");
      g.rect(24, 33, 28, 44, "x");
      for (let y = 34; y <= 44; y += 3) g.rect(24, y, 28, y, "X");
      g.rect(24, 45, 28, 45, "X");
      break;
  }
  if (j.wrist === "watch") {
    const [a0, a1] = B.arm;
    g.rect(a0, 42, a1, 43, "k");
    g.rect(a0 + 1, 42, a1, 43, "Z");
  }
}

// --- The head and face ------------------------------------------------------------------------

function head(g: Grid, B: Body) {
  // the skull (seen where there's no hair on top), then the face
  g.ell(21.5, 14.5, 12.6, 12.4, "s", (x, y) => y < 10);
  for (const [y, w] of Object.entries(B.face)) g.half(Number(y), w, "s");
  // ears
  const w = B.face[18];
  for (const right of [false, true]) {
    const inner = right ? 22 + w : 21 - w;
    const outer = right ? inner + 1 : inner - 1;
    g.rect(inner, 16, inner, 21, "s");
    g.rect(outer, 17, outer, 20, "s");
    g.rect(inner, 18, inner, 19, "S");
  }
  // the nose: a shadow
  g.set(22, 22, "S");
  if (B.sex === "m") g.set(22, 21, "S");
}

function face(g: Grid, look: Look) {
  const eye = choiceOf<P<EyeP>>(look, "eyes").p;
  const map = { b: "I" };
  g.stamp(11, 11, eye.rows, map);
  g.stamp(11, 11, eye.right ?? eye.rows, map, true);
  const marks = new Set(choiceOf<P<FaceP>>(look, "face").p.marks);
  if (marks.has("blush")) {
    g.rect(13, 20, 16, 21, "r");
    g.rect(27, 20, 30, 21, "r");
  }
  if (marks.has("rosy")) {
    g.ell(14.5, 21, 3, 1.6, "r");
    g.ell(28.5, 21, 3, 1.6, "r");
  }
  if (marks.has("sun")) g.rect(14, 20, 29, 20, "r");
  if (marks.has("freckles"))
    for (const [x, y] of [[13, 21], [15, 20], [16, 22], [14, 22], [17, 21]] as const) {
      g.set(x, y, "S");
      g.set(mx(x), y, "S");
    }
  if (marks.has("noseFreckles")) for (const [x, y] of [[19, 20], [20, 21], [18, 21], [23, 21], [24, 20], [25, 21]] as const) g.set(x, y, "S");
  if (marks.has("mark")) g.set(28, 23, "q");
  if (marks.has("markLow")) g.set(25, 24, "q");
  if (marks.has("dimples")) {
    g.set(17, 25, "S");
    g.set(26, 25, "S");
  }
  if (marks.has("heart")) g.stamp(28, 19, ["r.r", "rrr", ".r."]);
  if (marks.has("scar")) for (const [x, y] of [[30, 16], [29, 17], [30, 18], [29, 19]] as const) g.set(x, y, "q");
  if (marks.has("bandaid")) {
    g.rect(28, 20, 32, 21, "u");
    g.set(29, 20, "U");
    g.set(31, 21, "U");
  }
  const mouth = choiceOf<P<MouthP>>(look, "mouth").p;
  g.stamp(17, 22, mouth.rows);
}

const MOUTH = new Set(["m", "M", "n", "T", "L", "l"]);

function beard(g: Grid, look: Look, B: Body) {
  const kind = choiceOf<P<BeardP>>(look, "facialHair").p.kind;
  if (kind === "none") return;
  const put = (x: number, y: number, c = "h") => {
    if (!MOUTH.has(g.get(x, y))) g.set(x, y, c);
  };
  const jaw = (x: number, y: number) => inFace(B, x, y) && (y >= 24 || (y >= 22 && (x <= 13 || x >= 30)));
  const moustache = (thick = 2) => {
    for (let y = 22; y < 22 + thick; y++) for (let x = 17; x <= 26; x++) if (y === 22 || x <= 18 || x >= 25) put(x, y);
  };
  const region = (pred: (x: number, y: number) => boolean, c = "h") => {
    for (let y = 12; y <= 44; y++) for (let x = 0; x < W; x++) if (pred(x, y)) put(x, y, c);
  };
  const below = (to: number, round = true) => {
    for (let y = 29; y <= to; y++) {
      const w = round ? Math.max(1, 7 - Math.floor(((y - 28) * 6) / Math.max(1, to - 28))) : 6;
      g.half(y, w, "h");
    }
  };
  switch (kind) {
    case "stubbleLight":
      region((x, y) => jaw(x, y) && (x + y) % 2 === 0, "E");
      break;
    case "stubble":
      region(jaw, "E");
      break;
    case "stubbleHeavy":
      region(jaw, "E");
      for (let x = 18; x <= 25; x++) put(x, 22, "E");
      break;
    case "moustache":
      moustache();
      break;
    case "pencil":
      for (let x = 18; x <= 25; x++) if (x !== 21 && x !== 22) put(x, 22);
      break;
    case "handlebar":
      moustache(1);
      for (const [x, y] of [[16, 21], [15, 20], [16, 20]] as const) {
        put(x, y);
        put(mx(x), y);
      }
      break;
    case "chevron":
      for (let y = 21; y <= 22; y++) for (let x = 17; x <= 26; x++) put(x, y);
      break;
    case "horseshoe":
      moustache();
      region((x, y) => y >= 23 && y <= 28 && (x === 17 || x === 18 || x === 25 || x === 26) && inFace(B, x, y));
      break;
    case "goatee":
      moustache();
      region((x, y) => y >= 25 && y <= 29 && x >= 18 && x <= 25 && (inFace(B, x, y) || y === 29));
      break;
    case "soulpatch":
      g.rect(21, 26, 22, 27, "h");
      break;
    case "chinstrap":
      region((x, y) => inFace(B, x, y) && y >= 17 && (!inFace(B, x - 2, y) || !inFace(B, x + 2, y) || !inFace(B, x, y + 2)));
      break;
    case "short":
    case "boxed":
      region((x, y) => inFace(B, x, y) && (y >= 24 || (y >= (kind === "boxed" ? 20 : 18) && (x <= 12 || x >= 31))));
      moustache();
      break;
    case "full":
    case "lumberjack":
    case "long":
    case "braided":
      region((x, y) => inFace(B, x, y) && (y >= 24 || (y >= (kind === "lumberjack" ? 15 : 17) && (x <= 13 || x >= 30)) || (y >= 21 && (x <= 15 || x >= 28))));
      moustache();
      below(kind === "long" ? 38 : kind === "braided" ? 34 : kind === "lumberjack" ? 33 : 31);
      if (kind === "braided") braid(g, 21, 35, 40);
      if (kind === "lumberjack") for (let y = 20; y <= 30; y++) for (const x of [9, 34]) if (g.get(x, y) !== ".") put(x, y);
      break;
    case "mutton":
      region((x, y) => inFace(B, x, y) && y >= 14 && y <= 27 && (x <= 14 || x >= 29));
      moustache();
      break;
    case "sideburns":
      region((x, y) => inFace(B, x, y) && y >= 13 && y <= 22 && (x <= 11 || x >= 32));
      break;
    case "anchor":
      moustache(1);
      region((x, y) => y >= 26 && y <= 29 && Math.abs(x - 21.5) <= (y === 26 ? 4 : 30 - y) && (inFace(B, x, y) || y === 29));
      break;
    case "vandyke":
      moustache(1);
      region((x, y) => y >= 26 && y <= 31 && Math.abs(x - 21.5) <= Math.max(0.5, 3.5 - (y - 26) * 0.6));
      break;
    case "circle":
      moustache();
      region((x, y) => y >= 23 && y <= 28 && inFace(B, x, y) && (Math.abs(x - 21.5) >= 3.5 ? Math.abs(x - 21.5) <= 4.5 : y >= 26));
      break;
  }
}

// --- Hats, glasses and earrings --------------------------------------------------------------

/** Hats that sit over the top of the head, hiding the hair above this row. */
const COVERS: Record<string, number> = {
  beanie: 8, pom: 8, watchcap: 8, cap: 8, backcap: 7, bucket: 7, cloche: 9, bandana: 8, headscarf: 9, fedora: 6, flatcap: 7, newsboy: 7, cowboy: 6,
  captain: 6, chef: 4, hardhat: 7, tophat: 5, trapper: 8, witch: 6, wizard: 6, sun: 6, straw: 6, floppy: 6, boater: 5, beret: 3,
};

function hatOn(g: Grid, look: Look) {
  const kind = choiceOf<P<HatP>>(look, "hat").p.kind;
  const cover = COVERS[kind];
  if (cover !== undefined) g.recolor(3, -4, 40, cover, "hHiIx", ".");
  const dome = (cy: number, rx: number, ry: number, upTo: number, c = "a") => g.ell(21.5, cy, rx, ry, c, (x, y) => y <= upTo);
  const flower = (x: number, y: number) => {
    g.stamp(x - 1, y - 1, [".p.", "pyp", ".p."]);
    g.set(x + 2, y + 1, "K");
  };
  switch (kind) {
    case "beanie":
    case "pom":
    case "watchcap":
      dome(kind === "watchcap" ? 9.5 : 9, 13.6, kind === "watchcap" ? 7 : 10, 9);
      g.rect(8, 7, 35, 10, "A");
      for (let x = 9; x <= 34; x += 2) g.rect(x, 7, x, 10, "a");
      if (kind === "pom") g.ell(21.5, -2, 3.2, 3, "x");
      break;
    case "beret":
      g.ell(19.5, 4, 14.5, 4.5, "a");
      g.rect(9, 7, 32, 8, "A");
      g.rect(20, -1, 21, 0, "A");
      break;
    case "sun":
    case "straw":
    case "floppy":
    case "boater":
      dome(6, 10.6, 6.5, 7);
      if (kind === "boater") g.rect(12, 0, 31, 6, "a");
      g.rect(11, 5, 32, 6, "x");
      g.ell(21.5, 8.5, kind === "floppy" ? 22 : 20, 2.6, "A");
      if (kind === "floppy") {
        g.rect(0, 9, 5, 12, "A");
        g.rect(38, 9, 43, 12, "A");
      }
      if (kind === "straw" || kind === "boater") g.recolor(0, -4, W - 1, 12, "aA", (x, y) => ((x + y) % 3 === 0 ? "z" : null));
      if (kind === "sun") flower(30, 5);
      break;
    case "cap":
      dome(8.5, 12.8, 8.5, 8);
      g.rect(8, 8, 35, 9, "A");
      g.rect(10, 10, 33, 10, "z");
      g.rect(20, 3, 23, 5, "u");
      g.rect(21, 0, 22, 0, "A");
      break;
    case "backcap":
      dome(8.5, 12.8, 8.5, 8);
      g.rect(17, 5, 26, 8, "h");
      g.rect(17, 7, 26, 8, "A");
      g.rect(8, 8, 16, 8, "A");
      g.rect(27, 8, 35, 8, "A");
      break;
    case "bucket":
      g.poly([[13, 0], [30, 0], [32, 7], [11, 7]], "a");
      g.rect(12, 5, 31, 6, "A");
      g.poly([[10, 7], [33, 7], [37, 10], [6, 10]], "A");
      break;
    case "cloche":
      dome(9.5, 13.8, 10, 10);
      g.rect(8, 9, 35, 10, "A");
      flower(30, 7);
      break;
    case "headband":
    case "knotband":
    case "ribbon":
      for (let x = 9; x <= 34; x++) {
        const y = Math.round(3 + ((x - 21.5) / 12.5) ** 2 * 4);
        g.set(x, y, "a");
        if (kind !== "ribbon") g.set(x, y + 1, "a");
      }
      if (kind === "knotband") g.ell(21.5, 2.5, 3, 2.5, "A");
      if (kind === "ribbon") g.stamp(30, 2, ["aa.aa", ".aAa.", "aa.aa"]);
      break;
    case "bow":
      g.stamp(25, 0, ["aaa...aaa", "aaaaAaaaa", "aaaaAaaaa", "aaa...aaa", "..a...a.."]);
      break;
    case "bigbow":
      g.stamp(12, -3, ["aaaa..........aaaa", "aaaaaa......aaaaaa", "aaaaaaaAAAAaaaaaaa", "aaaaaaaAAAAaaaaaaa", "aaaaaa......aaaaaa", "aaaa..........aaaa"]);
      break;
    case "clips":
      g.rect(12, 8, 16, 8, "a");
      g.rect(13, 10, 17, 10, "a");
      g.set(13, 8, "u");
      break;
    case "starclips":
      g.stamp(11, 6, [".j.", "jjj", ".j."]);
      g.stamp(15, 8, [".j.", "jjj", ".j."]);
      break;
    case "flowercrown":
      for (let i = 0; i < 6; i++) {
        const x = 11 + i * 4;
        flower(x, Math.round(3 + ((x - 21.5) / 12.5) ** 2 * 4));
      }
      break;
    case "flower":
      flower(31, 6);
      break;
    case "flowers":
      flower(31, 6);
      flower(12, 7);
      break;
    case "bandana":
      dome(14, 13.4, 12.6, 9);
      g.recolor(0, -4, W - 1, 9, "a", (x, y) => ((x + y * 2) % 5 === 0 ? "u" : null));
      g.rect(8, 9, 35, 9, "A");
      g.rect(35, 8, 37, 10, "A");
      g.rect(36, 11, 37, 14, "a");
      break;
    case "headscarf":
      dome(14, 13.8, 13, 10);
      for (let y = 10; y <= 26; y++) {
        g.rect(7, y, 10, y, "a");
        g.rect(33, y, 36, y, "a");
      }
      g.recolor(0, -4, W - 1, 26, "a", (x, y) => ((x + y * 2) % 5 === 0 ? "u" : null));
      g.rect(8, 9, 35, 9, "A");
      break;
    case "tiara":
      g.rect(14, 4, 29, 4, "j");
      for (const x of [15, 21, 22, 28]) g.rect(x, x === 21 || x === 22 ? 0 : 2, x, 3, "j");
      g.set(21, 2, "p");
      g.set(22, 2, "p");
      break;
    case "catears":
      for (let x = 9; x <= 34; x++) g.set(x, Math.round(3 + ((x - 21.5) / 12.5) ** 2 * 4), "a");
      g.poly([[9, 4], [11, -3], [16, 2]], "a");
      g.poly([[34, 4], [32, -3], [27, 2]], "a");
      g.poly([[11, 2], [11.5, -1], [14, 2]], "p");
      g.poly([[32, 2], [31.5, -1], [29, 2]], "p");
      break;
    case "earmuffs":
    case "headphones":
      for (let x = 9; x <= 34; x++) g.set(x, Math.round(0 + ((x - 21.5) / 12.5) ** 2 * 10), "A");
      g.ell(8, 18, 3.4, 4, kind === "earmuffs" ? "a" : "A");
      g.ell(35, 18, 3.4, 4, kind === "earmuffs" ? "a" : "A");
      if (kind === "headphones") {
        g.ell(8.5, 18, 1.6, 2.4, "x");
        g.ell(34.5, 18, 1.6, 2.4, "x");
      }
      break;
    case "visor":
    case "sweatband":
      g.rect(8, 6, 35, kind === "visor" ? 7 : 8, kind === "visor" ? "a" : "u");
      if (kind === "visor") g.rect(10, 8, 33, 9, "A");
      else g.rect(8, 7, 35, 7, "x");
      break;
    case "witch":
    case "wizard":
      g.poly([[10, 7], [33, 7], [25, -4], [23, -4]], "a");
      g.rect(12, 5, 31, 6, kind === "witch" ? "x" : "a");
      g.ell(21.5, 8, 20, 2.2, "A");
      if (kind === "wizard") for (const [x, y] of [[18, 2], [25, -1], [22, 4]] as const) g.set(x, y, "j");
      break;
    case "fedora":
      g.poly([[13, 6], [14, -1], [20, 0], [23, 0], [29, -1], [30, 6]], "a");
      g.rect(13, 4, 30, 5, "x");
      g.ell(21.5, 7, 17, 2.2, "A");
      break;
    case "flatcap":
    case "newsboy":
      g.ell(22.5, 5, kind === "newsboy" ? 15 : 14, kind === "newsboy" ? 5.5 : 4.5, "a", (x, y) => y <= 8);
      g.rect(10, 8, 34, 9, "A");
      if (kind === "newsboy") {
        g.rect(22, -1, 23, -1, "A");
        for (const x of [16, 22, 28]) g.rect(x, 1, x, 7, "A");
      }
      break;
    case "cowboy":
      g.poly([[13, 6], [14, -2], [18, -3], [21, -1], [22, -1], [25, -3], [29, -2], [30, 6]], "a");
      g.rect(13, 4, 30, 5, "x");
      g.poly([[1, 4], [6, 7], [37, 7], [42, 4], [42, 6], [36, 9], [7, 9], [1, 6]], "A");
      break;
    case "captain":
      g.ell(21.5, 2.5, 15, 3.5, "u");
      g.rect(10, 4, 33, 7, "a");
      g.rect(10, 8, 33, 9, "z");
      g.stamp(20, 4, [".jj.", "jjjj", ".jj."]);
      break;
    case "chef":
      g.ell(21.5, -0.5, 12, 5.5, "a");
      g.ell(16, -1.5, 5, 3.5, "a");
      g.ell(27, -1.5, 5, 3.5, "a");
      g.rect(10, 3, 33, 8, "a");
      g.rect(10, 7, 33, 8, "A");
      break;
    case "hardhat":
      dome(8, 14, 8.5, 7);
      g.rect(21, 0, 22, 7, "A");
      g.rect(5, 7, 38, 8, "A");
      break;
    case "tophat":
      g.rect(14, -4, 29, 5, "a");
      g.rect(14, 3, 29, 5, "x");
      g.ell(21.5, 6.5, 14, 1.8, "A");
      break;
    case "trapper":
      dome(9, 13.8, 10, 9);
      g.rect(8, 7, 35, 9, "u");
      for (let y = 10; y <= 22; y++) {
        g.rect(6, y, 10, y, "a");
        g.rect(33, y, 37, y, "a");
      }
      g.rect(6, 10, 10, 22, "a");
      g.rect(6, 20, 10, 22, "u");
      g.rect(33, 20, 37, 22, "u");
      break;
    case "crown":
      g.rect(11, 3, 32, 6, "j");
      for (const x0 of [11, 20, 30]) g.poly([[x0, 3], [x0 + 1, -2], [x0 + 2, 3]], "j");
      for (const x of [15, 21, 22, 28]) g.set(x, 5, "p");
      g.rect(11, 6, 32, 6, "J");
      break;
  }
}

function glassesOn(g: Grid, look: Look) {
  const gl = choiceOf<P<GlassesP | null>>(look, "glasses").p;
  if (!gl) return;
  const lens = gl.lens ? "G" : null;
  const both = (fn: (mirror: boolean) => void) => {
    fn(false);
    fn(true);
  };
  const set = (x: number, y: number, c: string, m: boolean) => g.set(m ? mx(x) : x, y, c);
  const rectM = (x0: number, y0: number, x1: number, y1: number, c: string, m: boolean) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c, m);
  };
  const ringM = (cx: number, cy: number, rx: number, ry: number, m: boolean, fill: string | null) => {
    if (fill) g.ell(m ? 43 - cx : cx, cy, rx - 0.5, ry - 0.5, fill);
    g.ring(m ? 43 - cx : cx, cy, rx, ry, "g");
  };
  switch (gl.kind) {
    case "round":
      both((m) => ringM(16, 17, 4.2, 3.8, m, lens));
      break;
    case "oval":
      both((m) => ringM(16, 17, 4.8, 3.3, m, lens));
      break;
    case "biground":
      both((m) => ringM(16, 17, 5, 4.6, m, lens));
      break;
    case "square":
    case "rect":
    case "thick":
    case "wayfarers":
    case "cateye":
    case "halfrim":
    case "rimless": {
      const [x0, y0, x1, y1] = gl.kind === "rect" ? [11, 15, 20, 19] : [12, 13, 20, 20];
      both((m) => {
        if (lens) rectM(x0, y0, x1, y1, lens, m);
        if (gl.kind === "rimless") {
          set(x0, y0, "Y", m);
          set(x1, y1, "Y", m);
          return;
        }
        rectM(x0, y0, x1, y0, "g", m);
        if (gl.kind !== "halfrim") {
          rectM(x0, y1, x1, y1, "g", m);
          rectM(x0, y0, x0, y1, "g", m);
          rectM(x1, y0, x1, y1, "g", m);
        } else {
          rectM(x0, y0, x0, y0 + 2, "g", m);
          rectM(x1, y0, x1, y0 + 2, "g", m);
        }
        if (gl.kind === "thick" || gl.kind === "wayfarers") rectM(x0, y0 + 1, x1, y0 + 1, "g", m);
        if (gl.kind === "cateye") {
          set(x0 - 1, y0 - 1, "g", m);
          set(x0 - 1, y0, "g", m);
          set(x0, y0 - 1, "g", m);
        }
      });
      break;
    }
    case "aviators":
      both((m) => {
        g.ell(m ? 43 - 16 : 16, 17.5, 4.4, 3.6, "G");
        g.ring(m ? 43 - 16 : 16, 17.5, 4.4, 3.6, "g");
        rectM(12, 14, 20, 14, "g", m);
      });
      break;
    case "heart":
      both((m) => g.stamp(12, 14, [".GGG.GGG.", "GGGGGGGGG", "GGGGGGGGG", ".GGGGGGG.", "..GGGGG..", "...GGG...", "....G...."], {}, m));
      break;
    case "sport":
      g.rect(11, 15, 32, 19, "G");
      g.rect(11, 14, 32, 14, "g");
      break;
    case "monocle":
      ringM(16, 17, 4.2, 3.8, true, null);
      for (let y = 21; y <= 30; y++) g.set(30 + Math.floor((y - 21) / 3), y, "j");
      return;
  }
  if (gl.kind !== "sport") g.rect(20, 16, 23, 16, "g");
  if (lens) {
    g.set(13, 15, "Y");
    g.set(mx(13), 15, "Y");
  }
}

function earrings(g: Grid, look: Look) {
  const j = choiceOf<P<JewelP>>(look, "jewellery").p;
  for (const m of [false, true]) {
    const x = m ? 34 : 9;
    switch (j.ears) {
      case "studs":
        g.set(x, 22, "j");
        break;
      case "pearls":
        g.set(x, 22, "Z");
        break;
      case "hoops":
        g.ring(x, 23.5, 1.8, 1.8, "j");
        break;
      case "drops":
        g.rect(x, 22, x, 23, "j");
        g.rect(x, 24, x, 25, "x");
        break;
    }
  }
}

// --- Finishing --------------------------------------------------------------------------------

const GROUP: Record<string, string> = {
  s: "skin", S: "skin", t: "skin", r: "skin", E: "skin", q: "skin",
  h: "hair", H: "hair", i: "hair", I: "hair",
  c: "top", C: "top", d: "top",
  u: "inner", U: "inner",
  x: "acc", X: "acc",
  b: "bot", B: "bot", Q: "bot",
  f: "shoe", F: "shoe", N: "shoe",
  a: "hat", A: "hat",
};
const SHADE: Record<string, string> = { s: "S", h: "H", c: "C", u: "U", x: "X", b: "B", f: "F", a: "A" };
const CLOTH = new Set(["c", "u", "x", "b", "f", "a"]);
const EDGE: Record<string, string> = { hair: "I", hat: "z", top: "D", acc: "D", inner: "D", bot: "O", skin: "q" };
const EDGE_ORDER = ["I", "z", "D", "O", "q", "k"];

function finish(g: Grid) {
  const snap = g.cells.map((r) => [...r]);
  const at = (x: number, y: number) => (x >= 0 && y >= -TOP && x < W && y + TOP < H ? snap[y + TOP][x] : ".");
  for (let y = -TOP; y < H - TOP; y++)
    for (let x = 0; x < W; x++) {
      const c = at(x, y);
      const shade = SHADE[c];
      if (!shade) continue;
      const grp = GROUP[c];
      const right = GROUP[at(x + 1, y)];
      const down = GROUP[at(x, y + 1)];
      const up = GROUP[at(x, y - 1)];
      if (right !== grp) g.set(x, y, shade);
      else if (CLOTH.has(c) && down !== grp && down !== undefined) g.set(x, y, shade);
      else if (c === "h" && (down === "skin" || at(x, y + 1) === "e")) g.set(x, y, shade);
      else if (c === "s" && (up === "hair" || up === "hat")) g.set(x, y, "S");
    }
  // the outline, each piece edged in its own dark
  const out: [number, number, string][] = [];
  for (let y = -TOP; y < H - TOP; y++)
    for (let x = 0; x < W; x++) {
      if (g.get(x, y) !== ".") continue;
      const near = [g.get(x - 1, y), g.get(x + 1, y), g.get(x, y - 1), g.get(x, y + 1)].filter((c) => c !== ".");
      if (!near.length) continue;
      const edges = near.map((c) => EDGE[GROUP[c] ?? ""] ?? "k");
      out.push([x, y, EDGE_ORDER.find((e) => edges.includes(e)) ?? "k"]);
    }
  for (const [x, y, c] of out) g.set(x, y, c);
}

function build(look: Look): Sprite {
  const B = look.body === "m" ? MAN : WOMAN;
  const g = new Grid();
  const hair = choiceOf<P<HairP>>(look, "hair").p;
  const topP = choiceOf<P<TopP>>(look, "top").p;
  hairBack(g, hair);
  if (topP.neck === "hood") g.ell(21.5, 22, 14, 9, "C", (x, y) => y >= 18);
  skin(g, B);
  bottoms(g, look, B);
  shoes(g, look, B);
  top(g, look, B);
  neckwear(g, look, B);
  head(g, B);
  face(g, look);
  beard(g, look, B);
  hairFront(g, hair);
  hatOn(g, look);
  glassesOn(g, look);
  earrings(g, look);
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

const colourOf = (list: ColourChoice[], id: string) => (list.find((c) => c.id === id) ?? list[0]).hex;

function buildPalette(look: Look): Record<string, string> {
  const skin = SKINS.find((s) => s.id === look.skin) ?? SKINS[0];
  const hair = colourOf(HAIR_COLOURS, look.hairColour);
  const topC = colourOf(CLOTH_COLOURS, look.topColour);
  const acc = colourOf(CLOTH_COLOURS, look.accentColour);
  const bottomC = colourOf(CLOTH_COLOURS, look.bottomColour);
  const shoeC = colourOf(CLOTH_COLOURS, look.shoeColour);
  const hatC = colourOf(CLOTH_COLOURS, look.hatColour);
  const eye = colourOf(EYE_COLOURS, look.eyeColour);
  const mouth = choiceOf<P<MouthP>>(look, "mouth").p;
  const gl = choiceOf<P<GlassesP | null>>(look, "glasses").p;
  const lip = mouth.lip ?? mix(skin.shade, "#c8485e", 0.55);
  return {
    k: "#2a1c24",
    s: skin.hex,
    S: skin.shade,
    t: lighten(skin.hex, 0.45),
    q: darken(skin.shade, 0.55),
    r: mix(skin.hex, "#ff6f86", light(skin.hex) > 0.6 ? 0.36 : 0.28),
    E: mix(skin.shade, hair, 0.22),
    h: hair,
    H: darken(hair, 0.22),
    i: lighten(hair, light(hair) > 0.6 ? 0.45 : 0.28),
    I: darken(hair, light(hair) > 0.6 ? 0.5 : 0.58),
    e: "#2a1c24",
    v: eye,
    V: darken(eye, 0.35),
    o: lighten(eye, 0.35),
    w: "#ffffff",
    W: "#f4f1f6",
    m: mix(darken(skin.shade, 0.35), "#b8344c", 0.45),
    M: "#5c1f2c",
    n: "#ffffff",
    T: "#ee7d8e",
    L: lip,
    l: lighten(lip, 0.25),
    c: topC,
    C: darken(topC, 0.2),
    D: darken(topC, 0.55),
    d: light(topC) > 0.72 ? darken(topC, 0.3) : lighten(topC, 0.45),
    u: "#f7f2e8",
    U: "#ddd3c2",
    x: acc,
    X: darken(acc, 0.22),
    b: bottomC,
    B: darken(bottomC, 0.2),
    O: darken(bottomC, 0.55),
    Q: lighten(bottomC, 0.35),
    f: shoeC,
    F: darken(shoeC, 0.3),
    N: light(shoeC) > 0.8 ? "#c9c3b8" : "#f4f0e8",
    a: hatC,
    A: darken(hatC, 0.2),
    z: darken(hatC, 0.55),
    g: gl?.frame ?? "#2b2230",
    G: gl?.lens ?? "#2b2a3d",
    Y: "#e8f4ff",
    j: "#f3c24f",
    J: "#b98a2a",
    Z: "#f6f1ea",
    p: "#ff8fb4",
    P: "#d9638d",
    y: "#ffd84a",
    K: "#5aa75c",
  };
}

// --- Small versions, for the story's films ---------------------------------------------------

/** Half the size: each 2 × 2 block becomes its most common colour (or see-through if it's mostly empty). */
function halve(art: Sprite): Sprite {
  const rows: string[] = [];
  for (let y = 0; y + 1 < art.height; y += 2) {
    let row = "";
    for (let x = 0; x + 1 < art.width; x += 2) {
      const block = [art.rows[y][x], art.rows[y][x + 1], art.rows[y + 1][x], art.rows[y + 1][x + 1]].filter((c) => c !== ".");
      if (block.length < 2) {
        row += ".";
        continue;
      }
      const count = new Map<string, number>();
      for (const c of block) count.set(c, (count.get(c) ?? 0) + 1);
      row += [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
    }
    rows.push(row);
  }
  return sprite(rows);
}

const CACHE = new Map<string, { art: Sprite; palette: Record<string, string>; bust: Sprite; small?: Sprite }>();

function cached(look: Look) {
  const key = lookKey(look);
  let hit = CACHE.get(key);
  if (!hit) {
    const art = build(look);
    hit = { art, palette: buildPalette(look), bust: sprite(art.rows.slice(0, 44)) };
    if (CACHE.size > 600) CACHE.clear();
    CACHE.set(key, hit);
  }
  return hit;
}

/** A person's 44 × 68 sprite. */
export function personSprite(look: Look): Sprite {
  return cached(look).art;
}

/** The colours for a person's letters. */
export function personPalette(look: Look): Record<string, string> {
  return cached(look).palette;
}

/** The head and shoulders (the top 44 rows), for portraits. */
export function personBust(look: Look): Sprite {
  return cached(look).bust;
}

/** Half size (22 × 34), for small pictures such as the films. */
export function personSmall(look: Look): Sprite {
  const hit = cached(look);
  hit.small ??= halve(hit.art);
  return hit.small;
}

/** Every letter in grey, for someone not made yet. */
export function greyPalette(palette: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, mix("#6f6f78", "#d4d4da", light(v))]));
}

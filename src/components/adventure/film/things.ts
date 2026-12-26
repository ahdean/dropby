/**
 * The things people made in the story's scenery (tents, boats, houses, the
 * dock) and what they find, catch or run from there (a goose, fish, a
 * phone…), painted in code (paint.ts).
 */
import { clear, cloudy, curve, dice, hash, lerp, mixInk, Pic, plain, step, through, tone, type Ink, type Lit, type Pt } from "./paint";
import { log } from "./nature";

/** Tones of one colour, from its shadow to its shine. */
export const shades = (l: Lit, hex: string): Ink[] => {
  const c = l.c(hex);
  const [dark, light] = [l.c("#241a3a"), l.c("#fff6dc")];
  return [mixInk(c, dark, 0.62), mixInk(c, dark, 0.4), mixInk(c, dark, 0.2), c, mixInk(c, light, 0.22), mixInk(c, light, 0.46)];
};
const INKY = "#20162c";

// --- The camp -------------------------------------------------------------------------------------

/** A ridge tent standing at (cx, foot), its door to us, its side going back to the left (−1) or the right. `lit`: a lamp on inside. */
export function tent(p: Pic, l: Lit, cx: number, foot: number, w: number, h: number, colour: string, back: -1 | 1, lit = false) {
  const cloth = lit ? plain("#8a3a20", "#c25a28", "#ea8a3c", "#f9b458", "#ffd98a").map((c, i) => mixInk(c, shades(l, colour)[Math.min(5, i + 1)], 0.42)) : shades(l, colour);
  const line = l.c(INKY);
  const half = w * 0.36;
  const top: Pt = [cx, foot - h];
  const [a, b]: Pt[] = [[cx - half, foot], [cx + half, foot]];
  const off: Pt = [back * w * 0.42, -h * 0.13];
  const far: Pt = back > 0 ? b : a;
  p.oval(cx + back * w * 0.2, foot + 1, w * 0.62, 7, clear(l.c("#1c2418"), 0.42));
  // guy ropes and pegs
  const rope = l.c("#e8dcc0");
  p.line(top, [cx - back * w * 0.6, foot + 4], rope);
  p.line([top[0] + off[0], top[1] + off[1]], [cx + back * w * 1.02, foot - 6], rope);
  p.box(cx - back * w * 0.6 - 1, foot + 2, 2, 5, line);
  p.box(cx + back * w * 1.02 - 1, foot - 8, 2, 5, line);
  // the side, sagging a little between the ridge and the ground
  const sag = curve([top, [top[0] + off[0] / 2, top[1] + off[1] / 2 + 3], [top[0] + off[0], top[1] + off[1]]], 6);
  const side: Pt[] = [...sag, [far[0] + off[0], far[1] + off[1]], far];
  const fold = (x: number, y: number) => Math.sin((x * back - y * 0.32) / 7.5) * 0.09 + (cloudy(x / 12, y / 20, 4) - 0.5) * 0.26;
  p.poly(side, (x, y) => {
    const v = (y - top[1]) / h;
    return tone(cloth, (lit ? 0.62 : back > 0 ? 0.36 : 0.62) + fold(x, y) - v * 0.16 + (lit ? 0.2 * v : 0), x, y, 0.3);
  });
  p.path([...side, side[0]], line);
  // a seam and a strip along the ridge
  p.line([lerp(top[0], far[0], 0.52), lerp(top[1], far[1], 0.52)], [lerp(top[0], far[0], 0.52) + off[0], lerp(top[1], far[1], 0.52) + off[1]], cloth[1]);
  // the front, its flaps tied back
  p.poly([top, a, b], (x, y) => tone(cloth, (lit ? 0.8 : back > 0 ? 0.76 : 0.52) - ((x - cx) / half) * (back > 0 ? 0.14 : 0.08) + fold(x * 0.7, y) - ((y - top[1]) / h) * 0.08, x, y, 0.3));
  const door: Pt[] = [[cx, foot - h * 0.8], [cx - half * 0.46, foot], [cx + half * 0.46, foot]];
  const inside = lit ? plain("#b8541f", "#e8862c", "#ffb84a", "#ffe08c") : shades(l, "#33263a").slice(0, 4);
  p.poly(door, (x, y) => tone(inside, lit ? 0.96 - Math.hypot(x - cx, y - foot + h * 0.26) / (h * 0.62) : 0.35 + ((foot - y) / h) * 0.12 + ((y - foot + h * 0.8) / h) * 0.26, x, y, 0.5));
  if (!lit) p.poly([[cx - half * 0.3, foot], [cx - half * 0.2, foot - 7], [cx + half * 0.34, foot - 6], [cx + half * 0.44, foot]], (x, y) => tone(shades(l, "#4a6ab0"), 0.5 - (y - foot + 6) * 0.05 + ((x >> 2) & 1) * 0.12));
  for (const s of [-1, 1]) {
    const flap: Pt[] = [[cx, foot - h * 0.8], [cx + s * half * 0.46, foot], [cx + s * half * 0.62, foot], [cx + s * half * 0.4, foot - h * 0.36]];
    p.poly(flap, (x, y) => tone(cloth, (s < 0 ? 0.92 : 0.6) + fold(x * 2, y), x, y, 0.2));
    p.path([flap[0], flap[3], flap[2]], cloth[0]);
    p.box(cx + s * half * 0.44 - 2, foot - h * 0.36, 4, 2, rope);
  }
  p.path([a, top, b], line);
  p.line(a, b, line);
  p.line(top, [top[0], top[1] - 6], line, 2);
  p.oval(top[0], top[1] - 7, 2, 2, l.c("#f0d48a"));
}

/** A log to sit on, seen from its long side. */
export function seatLog(p: Pic, l: Lit, cx: number, foot: number, w: number, seed: number) {
  p.oval(cx, foot + 1, w * 0.56, 6, clear(l.c("#1c1a14"), 0.4));
  log(p, l, [cx - w / 2, foot - 17], [cx + w / 2 - 8, foot - 17], 34, seed);
  for (const [k, s] of [[-0.3, 9], [0.16, 6]]) p.oval(cx + w * k, foot - 19, s * 0.7, s * 0.5, (x, y) => tone(l.ramp("#2c1d18", "#5e3f2c", "#8a6040"), Math.hypot((x - cx - w * k) / s, (y - foot + 19) / s) * 1.6));
}

export function crate(p: Pic, l: Lit, x: number, foot: number, w: number, h: number) {
  const wood = shades(l, "#b07c48");
  p.oval(x + w / 2, foot, w * 0.6, 3, clear(l.c("#1c1a14"), 0.4));
  p.box(x, foot - h, w, h, (i, j) => tone(wood, 0.62 - ((i - x) / w) * 0.24 + (cloudy(i / 7, j / 1.5, 3) - 0.5) * 0.4 - ((j - foot + h) % 6 === 0 ? 0.4 : 0)));
  p.box(x, foot - h, 3, h, wood[4]);
  p.box(x + w - 3, foot - h, 3, h, wood[2]);
  // a lamp on it
  const cx = x + w / 2;
  p.box(cx - 4, foot - h - 11, 8, 9, (i) => tone(plain("#c98a2c", "#f5c95a", "#fff0b0"), 1 - Math.abs(i - cx) / 5));
  p.box(cx - 5, foot - h - 3, 10, 3, l.c("#3c3a48"));
  p.box(cx - 4, foot - h - 13, 8, 2, l.c("#3c3a48"));
  p.path([[cx - 4, foot - h - 13], [cx, foot - h - 18], [cx + 4, foot - h - 13]], l.c("#3c3a48"));
}

export function rucksack(p: Pic, l: Lit, x: number, foot: number) {
  const red = shades(l, "#b8473f");
  const tan = shades(l, "#c89a5a");
  p.oval(x + 11, foot, 15, 3, clear(l.c("#1c1a14"), 0.4));
  p.oval(x + 11, foot - 26, 10, 4, tone(shades(l, "#4a6ab0"), 0.6));
  p.poly([[x + 1, foot], [x, foot - 16], [x + 4, foot - 25], [x + 18, foot - 25], [x + 22, foot - 16], [x + 21, foot]], (i, j) => tone(red, 0.72 - ((i - x) / 22) * 0.4 + (cloudy(i / 5, j / 5, 2) - 0.5) * 0.3));
  p.poly([[x + 1, foot - 14], [x + 3, foot - 25], [x + 19, foot - 25], [x + 21, foot - 14]], (i) => tone(red, 0.94 - ((i - x) / 22) * 0.4));
  p.box(x + 5, foot - 10, 12, 8, (i, j) => tone(red, 0.66 - (j - foot + 10) * 0.05));
  for (const k of [6, 14]) p.box(x + k, foot - 17, 2, 7, tan[3]);
  p.path([[x + 1, foot], [x, foot - 16], [x + 4, foot - 25], [x + 18, foot - 25], [x + 22, foot - 16], [x + 21, foot], [x + 1, foot]], l.c(INKY));
}

// --- Town -------------------------------------------------------------------------------------------

export interface HouseLook { wall: string; roof: string; door: string; trim?: string; shop?: string; w: number; h: number; gable?: boolean }

export function lamp(p: Pic, l: Lit, x: number, foot: number, h: number) {
  const iron = shades(l, "#34424c");
  p.box(x - 4, foot - 5, 8, 5, (i) => tone(iron, 0.8 - (i - x + 4) * 0.08));
  p.box(x - 1, foot - h, 3, h, (i) => iron[i < x ? 4 : i > x ? 1 : 3]);
  p.box(x - 5, foot - h - 1, 11, 2, iron[3]);
  p.poly([[x - 5, foot - h - 3], [x - 7, foot - h - 16], [x + 8, foot - h - 16], [x + 6, foot - h - 3]], (i) => tone(plain("#e8c878", "#fbe6a8", "#fffbe0"), 1 - Math.abs(i - x) / 8));
  p.poly([[x - 8, foot - h - 16], [x + 0.5, foot - h - 23], [x + 9, foot - h - 16]], iron[2]);
}

/** A house front standing at `foot`, from x to the right. */
export function house(p: Pic, l: Lit, x: number, foot: number, o: HouseLook, seed: number) {
  const { w, h } = o;
  const wall = shades(l, o.wall);
  const roof = shades(l, o.roof);
  const trim = shades(l, o.trim ?? "#f6f0e2");
  const line = l.c(INKY);
  const eaves = foot - h;
  const boards = (i: number, j: number) => tone(wall, 0.7 - ((i - x) / w) * 0.14 - ((j - eaves) % 7 === 0 ? 0.22 : (j - eaves) % 7 === 1 ? -0.1 : 0) - 0.24 * step(eaves + 12, eaves, j) + (cloudy(i / 16, j / 5, seed) - 0.5) * 0.12, i, j, 0.2);
  p.box(x, eaves, w, h, boards);
  const tiles = (i: number, j: number) => {
    const row = Math.floor((j - eaves) / 6);
    const col = (i + (row & 1) * 5) % 10;
    return tone(roof, 0.62 - ((((j - eaves) % 6) + 6) % 6) * 0.05 - (col === 0 ? 0.26 : 0) + (hash(Math.floor((i + (row & 1) * 5) / 10), row, seed) - 0.5) * 0.24);
  };
  if (o.gable) {
    const top = eaves - w * 0.42;
    p.poly([[x, eaves], [x + w / 2, top], [x + w, eaves]], boards);
    p.poly([[x - 7, eaves + 6], [x - 7, eaves - 3], [x + w / 2, top - 11], [x + w / 2, top + 3]], tiles);
    p.poly([[x + w + 7, eaves + 6], [x + w + 7, eaves - 3], [x + w / 2, top - 11], [x + w / 2, top + 3]], (i, j) => mixInk(tiles(i, j), roof[0], 0.3));
    p.path([[x - 7, eaves - 3], [x + w / 2, top - 11], [x + w + 7, eaves - 3]], line);
    p.path([[x - 7, eaves + 6], [x + w / 2, top + 3], [x + w + 7, eaves + 6]], line);
    pane(p, l, x + w / 2 - 9, eaves - w * 0.16 - 8, 18, 20, trim, seed);
  } else {
    p.poly([[x - 7, eaves + 3], [x + 9, eaves - 34], [x + w - 9, eaves - 34], [x + w + 7, eaves + 3]], tiles);
    p.path([[x - 7, eaves + 3], [x + 9, eaves - 34], [x + w - 9, eaves - 34], [x + w + 7, eaves + 3], [x - 7, eaves + 3]], line);
  }
  // a chimney
  const cx = x + w * 0.76;
  p.box(cx, eaves - (o.gable ? 44 : 50), 13, 26, (i, j) => tone(shades(l, "#a85a48"), 0.7 - (i - cx) * 0.035 - ((j - eaves) % 4 === 0 ? 0.3 : 0)));
  p.box(cx - 2, eaves - (o.gable ? 47 : 53), 17, 4, trim[3]);
  // upstairs windows
  const n = Math.max(1, Math.round(w / 56));
  if (h > 96) for (let i = 0; i < n; i++) pane(p, l, x + (w * (i + 0.5)) / n - 11, eaves + 16, 22, 28, trim, seed + i, true);
  const dw = 24;
  const dx = o.shop ? x + w - dw - 12 : x + w / 2 - dw / 2;
  // the door
  p.box(dx - 3, foot - 53, dw + 6, 53, trim[3]);
  p.box(dx, foot - 50, dw, 50, (i, j) => tone(shades(l, o.door), 0.68 - ((i - dx) / dw) * 0.26 - ((j - foot + 50) % 23 === 4 || (i - dx) % 11 === 2 ? 0.2 : 0)));
  p.box(dx + 5, foot - 45, dw - 10, 13, (i, j) => tone(shades(l, "#8fc0d8"), 0.7 - (i - dx - j + foot - 45) * 0.03));
  p.oval(dx + dw - 5, foot - 24, 1.8, 1.8, l.c("#f3cf62"));
  p.box(dx - 5, foot - 4, dw + 10, 4, shades(l, "#a9a4a0")[4]);
  if (o.shop) {
    // a shop window under an awning
    const sw = w - dw - 40;
    p.box(x + 12, foot - 52, sw, 40, trim[3]);
    p.box(x + 15, foot - 49, sw - 6, 34, (i, j) => tone(shades(l, "#ffe2a0"), 0.78 - (j - foot + 49) * 0.012 - ((i + j) % 34 < 5 ? -0.2 : 0)));
    const d = dice(seed);
    for (let i = x + 20; i < x + sw; i += 13) {
      const goods = shades(l, ["#d6594a", "#e8b04a", "#5a9a6a", "#7a6ac0", "#e08aa0"][Math.floor(d() * 5)]);
      const t = 6 + d() * 8;
      p.oval(i + 4, foot - 17 - t / 2, 5, t / 2 + 1, (a, b) => tone(goods, 0.72 - (a - i - 4) * 0.06 - (b - foot + 20) * 0.03));
      p.box(i - 1, foot - 17, 10, 2, shades(l, "#9a6a3c")[2]);
    }
    p.box(x + 12, foot - 12, sw, 12, (_i, j) => tone(shades(l, o.trim ?? "#c9b48c"), 0.55 - (j - foot + 12) * 0.03));
    const cloth = [shades(l, o.shop), shades(l, "#fbf3e2")];
    for (let i = 0; i < sw + 10; i++) {
      const s = cloth[Math.floor(i / 11) & 1];
      const drop = 17 + (Math.floor(i / 11) & 1 ? 0 : 1) + 3 * Math.sin(((i % 11) / 11) * Math.PI);
      for (let j = 0; j < drop; j++) p.put(x + 7 + i, foot - 70 + j, tone(s, 0.86 - j * 0.016 - (j > 14 ? 0.16 : 0)));
    }
    p.box(x + 7, foot - 71, sw + 10, 1, line);
  } else for (const s of [0, 1]) {
    const wx = s ? x + w - 12 - 24 : x + 12;
    if (w > 92) {
      pane(p, l, wx, foot - 48, 24, 28, trim, seed + 9 + s);
      flowerBox(p, l, wx - 3, foot - 19, 30, seed + s);
    }
  }
  p.path([[x, eaves], [x, foot]], line);
  p.path([[x + w, eaves], [x + w, foot]], line);
}
function pane(p: Pic, l: Lit, x: number, y: number, w: number, h: number, trim: Ink[], seed: number, box = false) {
  p.box(x - 3, y - 3, w + 6, h + 6, trim[3]);
  p.box(x - 3, y + h + 2, w + 6, 2, trim[1]);
  const glass = shades(l, "#7fb2cc");
  p.box(x, y, w, h, (i, j) => tone(glass, 0.42 + ((i - x + (y + h - j)) % 19 < 5 ? 0.42 : 0) - ((j - y) / h) * 0.12));
  const lace = shades(l, "#fbf4e6");
  for (const s of [0, 1]) p.poly(s ? [[x + w, y], [x + w * 0.62, y], [x + w * 0.8, y + h * 0.7], [x + w, y + h * 0.8]] : [[x, y], [x + w * 0.38, y], [x + w * 0.2, y + h * 0.7], [x, y + h * 0.8]], (i) => tone(lace, 0.62 + 0.2 * Math.sin(i * 1.7)));
  p.box(x + w / 2 - 1, y, 2, h, trim[3]);
  p.box(x, y + h / 2 - 1, w, 2, trim[3]);
  if (box) flowerBox(p, l, x - 3, y + h + 4, w + 6, seed);
}
function flowerBox(p: Pic, l: Lit, x: number, y: number, w: number, seed: number) {
  const leaf = l.ramp("#2f5a2e", "#4a7c38", "#79a64c");
  const petal = l.ramp(...[["#d6453f", "#f07a62"], ["#e07aa6", "#ffb8cc"], ["#f0b43c", "#ffe07a"]][seed % 3]);
  for (let i = 0; i < w; i++) for (let j = 0; j < 4 + 4 * hash(i >> 1, 0, seed); j++) p.put(x + i, y - j, hash(i >> 1, j >> 1, seed + 1) > 0.6 ? petal[(i + j) & 1] : tone(leaf, hash(i, j, seed)));
  p.box(x, y, w, 5, (_i, j) => tone(shades(l, "#8a5a3a"), 0.7 - (j - y) * 0.1));
}

/** The dock, going out to the right over the water: planks on posts. */
export function dock(p: Pic, l: Lit, x0: number, x1: number, y: number, deep: number) {
  const wood = shades(l, "#a8784a");
  for (let x = x1 - 9; x > x0; x -= 62) for (const back of [1, 0]) p.box(x - (back ? 9 : 0), y - (back ? 6 : 14), back ? 6 : 9, deep, (i, j) => tone(wood, (back ? 0.26 : 0.56) - ((i - x) / 9) * 0.3 + (cloudy(i / 2, j / 12, x) - 0.5) * 0.5 - 0.5 * step(y + deep - 40, y + deep - 14, j)));
  p.poly([[x0, y - 7], [x1 + 5, y - 7], [x1, y + 5], [x0, y + 5]], (i, j) => {
    const plank = Math.floor((i + (j - y) * 0.45) / 13);
    return tone(wood, 0.72 + (hash(plank, 0, 4) - 0.5) * 0.3 + (cloudy(i / 3, j / 3, plank) - 0.5) * 0.24 - (Math.abs((((i + (j - y) * 0.45) % 13) + 13) % 13) < 1 ? 0.45 : 0));
  });
  p.box(x0, y + 5, x1 - x0, 6, (i, j) => tone(wood, 0.34 - (j - y - 5) * 0.05 + (cloudy(i / 14, j / 2, 7) - 0.5) * 0.3));
  for (let x = x1 - 9; x > x0; x -= 62) {
    p.box(x, y - 16, 9, 22, (i, j) => tone(wood, 0.7 - ((i - x) / 9) * 0.4 + (cloudy(i / 2, j / 9, x) - 0.5) * 0.4));
    p.box(x - 1, y - 18, 11, 3, wood[4]);
    p.box(x - 1, y - 8, 11, 3, shades(l, "#e8dcc0")[3]);
  }
}

// --- Boats -------------------------------------------------------------------------------------------

export interface BoatPics {
  /** The mast, the sails and the far side: behind whoever's aboard. */
  back: Pic;
  /** The near side of the hull: in front of their legs. */
  hull: Pic;
  /** Where the middle of the boat at the water is, in both pictures. */
  x: number;
  y: number;
  /** How high the seats are above the water. */
  seat: number;
}
/** A little wooden sailing boat seen from the side, its bow to the right, with the wind behind it. Rook's is varnished with a red stripe; Gran's is bigger, navy blue, with a yellow sail. */
export function boat(l: Lit, kind: "rook" | "gran", puff = 0): BoatPics {
  const big = kind === "gran";
  const long = big ? 288 : 236;
  const [w, h] = [long + 40, big ? 300 : 264];
  const [cx, water] = [Math.round(w / 2), h - 16];
  const wood = shades(l, big ? "#34507e" : "#b5713c");
  const rail = shades(l, big ? "#f0e4c4" : "#dca566");
  const spar = shades(l, "#c08a54");
  const line = l.c(INKY);
  const back = new Pic(w, h);
  const hull = new Pic(w, h);
  const [stern, bow] = [cx - long / 2 + 8, cx + long / 2];
  const gunwale = through([stern, water - 40], [cx, water - 33], [bow - 30, water - 42], [bow, water - 54]);
  const keel = through([stern, water - 4], [stern + 14, water + 9], [cx, water + 12], [bow - 46, water + 7], [bow - 14, water - 16], [bow, water - 50]);
  // the far side, and the inside of the boat
  back.fill((x) => gunwale(x) - 6, (x) => gunwale(x) + 8, (x, y) => tone(shades(l, big ? "#5a6f94" : "#8a5a34"), 0.24 + (y - gunwale(x) + 6) * 0.02), stern + 4, bow - 8);
  back.fill((x) => gunwale(x) - 8, (x) => gunwale(x) - 5, rail[2], stern + 3, bow - 6);
  // the mast, the boom, and the sails full of wind
  const mast = cx + (big ? 34 : 26);
  const top = 12;
  const boom = water - (big ? 118 : 104);
  const cloth = shades(l, big ? "#f2be3e" : "#f6f0e2");
  const main: Pt[] = curve([[mast - 4, top + 8], [mast - (big ? 68 : 58), lerp(top, boom, 0.52)], [mast - (big ? 128 : 104), boom - 4]], 14);
  const foot = curve([[mast - (big ? 128 : 104), boom - 4], [mast - (big ? 62 : 52), boom + 7 + puff], [mast - 4, boom]], 10);
  const shape = [...main, ...foot];
  const sail = (x: number, y: number) => {
    const u = (mast - x) / (big ? 128 : 104);
    const v = (y - top) / (boom - top);
    const fold = Math.sin((v * 5 + u * 2.4 + puff * 0.2) * 1.9) * 0.07;
    return 0.86 - 0.42 * Math.abs(u / Math.max(0.12, v) - 0.44) + fold - 0.12 * v + (cloudy(x / 18, y / 26, 3) - 0.5) * 0.12;
  };
  back.line([bow - 8, water - 54], [mast, top + 4], l.c("#6a5a50"));
  back.line([stern + 6, water - 42], [mast, top + 4], l.c("#6a5a50"));
  // (each sail's line is drawn round what's been filled, so the two always meet)
  const front = new Pic(w, h);
  const behind = new Pic(w, h);
  front.poly(shape, (x, y) => {
    const v = (y - top) / (boom - top);
    const seam = Math.abs((v * 6 + ((mast - x) / 128) * 0.25) % 1) < 0.022;
    if (!big && v > 0.6 && v < 0.71) return tone(shades(l, "#d6453a"), sail(x, y) - 0.06, x, y, 0.2);
    return tone(cloth, sail(x, y) - (seam ? 0.2 : 0), x, y, 0.3);
  });
  const jib = big ? [...curve([[mast + 7, top + 22], [mast + 34, lerp(top, boom, 0.6)], [bow - 12, water - 66]], 12), ...curve([[bow - 12, water - 66], [mast + 48, water - 74 + puff], [mast + 12, water - 88]], 8)] : [];
  if (big) {
    behind.poly(jib, (x, y) => tone(shades(l, "#f6eedc"), 0.8 - (x - mast) / 240 + Math.sin(y / 11 + puff * 0.3) * 0.06, x, y, 0.3));
    back.stamp(behind.outline(line), 0, 0);
  }
  back.stamp(front.outline(line), 0, 0);
  back.box(mast - 3, top, 6, water - top - 20, (x) => tone(spar, 0.85 - (x - mast + 3) * 0.12));
  back.path([[mast - 4, top], [mast - 4, water - 24]], line);
  back.path([[mast + 3, top], [mast + 3, water - 24]], line);
  back.line([mast, boom + 3], [mast - (big ? 134 : 110), boom + 1], (_x, y) => tone(spar, y < boom + 2 ? 0.9 : 0.4), 5);
  // a pennant
  const flag = l.c(big ? "#e07a3a" : "#3f7fc8");
  back.poly([[mast, top - 9], [mast + 22, top - 5 + puff * 0.6], [mast, top + 1]], flag);
  back.box(mast - 1, top - 10, 2, 11, line);
  // the near side: planks, a stripe, the rail
  hull.fill(gunwale, keel, (x, y) => {
    const u = (y - gunwale(x)) / Math.max(1, keel(x) - gunwale(x));
    const plank = (u * 5) % 1;
    const n = (cloudy(x / 22, Math.floor(u * 5) * 3, 5) - 0.5) * 0.22;
    if (u > 0.16 && u < 0.32) return tone(shades(l, big ? "#f0e4c4" : "#d6453a"), 0.68 - u * 0.4 + n * 0.5);
    return tone(wood, 0.86 - u * 0.62 + n - (plank < 0.12 ? 0.22 : 0) - 0.18 * step(bow - 60, bow, x));
  }, stern, bow);
  hull.fill((x) => gunwale(x) - 4, (x) => gunwale(x) + 2, (x, y) => tone(rail, 0.96 - (y - gunwale(x) + 4) * 0.11), stern - 3, bow + 3);
  hull.path(Array.from({ length: bow - stern + 7 }, (_, i) => [stern - 3 + i, Math.round(gunwale(stern - 3 + i)) - 5] as Pt), line);
  hull.path(Array.from({ length: bow - stern + 7 }, (_, i) => [stern - 3 + i, Math.round(gunwale(stern - 3 + i)) + 2] as Pt), wood[0]);
  hull.path(Array.from({ length: bow - stern }, (_, i) => [stern + i, keel(stern + i)] as Pt), line);
  hull.line([stern - 1, gunwale(stern) - 4], [stern - 1, keel(stern) - 2], line);
  // the rudder and its tiller
  hull.poly([[stern - 12, water - 34], [stern - 1, water - 36], [stern - 1, water + 12], [stern - 13, water + 12]], (x) => tone(wood, 0.6 - (stern - x) * 0.03));
  hull.path([[stern - 1, water - 36], [stern - 12, water - 34], [stern - 13, water + 12]], line);
  // below the water it's only a shape
  hull.each((c, x, y) => (y > water + 1 ? clear(mixInk(c, l.c("#2f6ea8"), 0.7), 0.42) : c));
  return { back, hull, x: cx, y: water, seat: 30 };
}

// --- Creatures and finds -------------------------------------------------------------------------------

/** An enormous goose, facing left: 0 and 1 running with its wings up and down, 2 sitting, 3 standing and hissing. */
export function goose(l: Lit, turn: 0 | 1 | 2 | 3): Pic {
  const p = new Pic(150, 128);
  const white = l.ramp("#7f86a4", "#aeb3c6", "#d5d8de", "#f2f1ec", "#ffffff");
  const grey = l.ramp("#4d5368", "#6b7186", "#8c92a2", "#aeb3bd", "#cfd2d4");
  const orange = l.ramp("#a84c1c", "#d9702a", "#f59a3e", "#ffc06a");
  const ink = l.c("#20162c");
  const run = turn < 2;
  const sit = turn === 2;
  const [bx, by] = [88, sit ? 92 : 78];
  // legs first
  if (!sit) for (const s of [0, 1]) {
    const f = run ? (turn === s ? -13 : 13) : s * 12 - 5;
    const [hx, hy] = [bx + 2 + s * 5, by + 19];
    const lift = run && turn !== s ? 5 : 0;
    p.line([hx, hy], [hx + f * 0.5 + 2, hy + 12 - lift / 2], orange[s ? 1 : 2], 4, 3);
    p.line([hx + f * 0.5 + 2, hy + 12 - lift / 2], [hx + f, hy + 25 - lift], orange[s ? 1 : 2], 3);
    p.poly([[hx + f + 4, hy + 23 - lift], [hx + f - 13, hy + 27 - lift], [hx + f - 11, hy + 29 - lift], [hx + f + 5, hy + 28 - lift]], orange[s ? 0 : 2]);
  }
  const feather = (x: number, y: number) => (cloudy(x / 5, y / 3, 4) - 0.5) * 0.24;
  // the far wing
  if (turn === 0) p.poly(curve([[bx - 8, by - 8], [bx + 6, by - 44], [bx + 34, by - 66], [bx + 34, by - 40], [bx + 24, by - 8]], 6), (x, y) => tone(grey, 0.36 + feather(x, y)));
  // the tail, the body
  p.poly([[bx + 26, by - 8], [bx + 56, by - 21], [bx + 50, by - 8], [bx + 55, by - 3], [bx + 28, by + 10]], (x, y) => tone(white, 0.72 + feather(x, y) - (y - by + 20) * 0.02));
  p.oval(bx, by, 38, 21, (x, y) => tone(white, 0.9 - ((y - by) / 21) * 0.44 - ((x - bx) / 38) * 0.1 + feather(x, y)));
  p.oval(bx - 20, by - 1, 20, 19, (x, y) => tone(white, 0.94 - ((y - by) / 19) * 0.4 + feather(x, y)));
  // the neck: stretched low and forward to hiss, up when it sits
  const neck: Pt[] = sit ? curve([[bx - 27, by - 4], [bx - 36, by - 24], [bx - 27, by - 44], [bx - 33, by - 62]], 9) : curve([[bx - 26, by - 6], [bx - 42, by - 17], [bx - 50, by - 23], [bx - 63, by - 27]], 9);
  neck.forEach(([x, y], i) => p.oval(x, y, lerp(12, 7.4, i / neck.length), lerp(12, 7.4, i / neck.length), (a, b) => tone(white, 0.86 - (b - y) * 0.03 - (sit ? (a - x) * 0.03 : 0) + feather(a, b) * 0.6)));
  const [hx, hy] = neck[neck.length - 1];
  p.oval(hx - 3, hy - 1, 10, 8.4, (x, y) => tone(white, 0.94 - (y - hy) * 0.045));
  // the beak: open when it's cross
  if (sit) p.poly([[hx - 11, hy - 5], [hx - 26, hy + 1], [hx - 25, hy + 4], [hx - 10, hy + 4]], (_x, y) => tone(orange, 0.9 - (y - hy + 5) * 0.09));
  else {
    p.poly([[hx - 10, hy - 7], [hx - 28, hy - 7], [hx - 27, hy - 4], [hx - 11, hy]], (_x, y) => tone(orange, 1 - (y - hy + 7) * 0.08));
    p.poly([[hx - 10, hy + 1], [hx - 25, hy + 6], [hx - 22, hy + 8], [hx - 9, hy + 5]], orange[1]);
    p.poly([[hx - 11, hy - 1], [hx - 23, hy + 1], [hx - 11, hy + 3]], l.c("#c2475a"));
  }
  p.oval(hx - 5, hy - 3, 2, 2.4, ink);
  p.put(hx - 6, hy - 5, l.c("#ffffff"));
  if (!sit) p.line([hx - 9, hy - 8], [hx - 2, hy - 6], ink, 1);
  // the near wing
  const wing: Pt[] = turn === 0 ? curve([[bx - 14, by - 2], [bx - 8, by - 40], [bx + 22, by - 74], [bx + 28, by - 58], [bx + 38, by - 52], [bx + 34, by - 40], [bx + 42, by - 32], [bx + 30, by - 2]], 5)
    : turn === 1 ? curve([[bx - 16, by - 8], [bx + 10, by - 14], [bx + 40, by + 8], [bx + 56, by + 30], [bx + 42, by + 30], [bx + 36, by + 36], [bx + 26, by + 28], [bx + 14, by + 28], [bx - 6, by + 10]], 5)
    : turn === 3 ? curve([[bx - 16, by - 4], [bx - 2, by - 34], [bx + 30, by - 46], [bx + 34, by - 34], [bx + 44, by - 26], [bx + 36, by - 18], [bx + 40, by - 8], [bx + 22, by + 4]], 5)
    : curve([[bx - 16, by - 8], [bx + 8, by - 15], [bx + 38, by - 8], [bx + 52, by - 2], [bx + 34, by + 9], [bx + 2, by + 11]], 5);
  p.poly(wing, (x, y) => {
    const d = Math.hypot(x - bx + 14, y - by + 4);
    return tone(d > 34 ? grey : white, (d > 34 ? 0.66 : 0.82) - ((d % 11) < 1.6 ? 0.3 : 0) + feather(x, y) - (turn === 1 ? 0 : (y - by) * 0.004));
  });
  p.path([...wing, wing[0]], grey[1]);
  return p.outline(ink);
}

/** A lake trout, its head to the left. */
export function fish(l: Lit): Pic {
  const p = new Pic(48, 24);
  const back = l.ramp("#38584e", "#4f7a66", "#77a083", "#b5c8a4", "#ece8cf", "#fbf6e8");
  p.poly([[34, 11], [46, 3], [43, 11], [46, 20]], (_x, y) => tone(back, 0.4 - Math.abs(y - 11) * 0.02));
  p.poly(curve([[3, 12], [12, 6], [23, 5], [36, 10], [36, 13], [23, 18], [12, 18]], 5), (x, y) => {
    const v = (y - 5) / 13;
    if (v < 0.52 && hash(x >> 1, y >> 1, 3) > 0.8) return back[0];
    if (Math.abs(v - 0.55) < 0.1) return l.c("#dd8c82");
    return tone(back, 0.12 + v * 0.95);
  });
  p.poly([[19, 6], [25, 1], [29, 6]], back[1]);
  p.poly([[17, 17], [22, 22], [24, 17]], back[2]);
  p.path([[13, 8], [14, 12], [13, 16]], back[0]);
  p.oval(8.5, 10.5, 1.9, 1.9, l.c("#f7f3dc"));
  p.box(8, 10, 2, 2, l.c("#20162c"));
  return p.outline(l.c("#20162c"));
}

/** A shell with a sharp edge, half out of the sand. */
export function shell(l: Lit): Pic {
  const p = new Pic(24, 18);
  const pink = shades(l, "#efa98e");
  p.poly(curve([[2, 14], [4, 6], [11, 2], [18, 5], [21, 14]], 6), (x, y) => tone(pink, 0.8 - (y - 2) * 0.02 - (Math.abs(((Math.atan2(y - 17, x - 11) * 8) % 1) + 1) % 1 < 0.3 ? 0.36 : 0)));
  p.box(8, 13, 7, 3, pink[2]);
  return p.outline(l.c("#4a2434"));
}

/** A phone, its screen lit. */
export function phone(l: Lit): Pic {
  const p = new Pic(13, 20);
  p.box(1, 1, 11, 18, l.c("#2a2a36"));
  p.box(3, 3, 7, 12, (x, y) => tone(plain("#5aa8e6", "#8ccaf4", "#d4eefc"), 1 - (x + y - 6) / 18));
  p.box(6, 16, 1, 1, l.c("#8a8a98"));
  return p;
}

/** The nest in the reeds with its eggs. */
export function nest(p: Pic, l: Lit, cx: number, foot: number) {
  const straw = l.ramp("#5e4522", "#86652f", "#b28d45", "#d9bb6c");
  p.oval(cx, foot, 46, 7, clear(l.c("#1c2418"), 0.42));
  for (let i = 0; i < 460; i++) {
    const [a, k, s] = [hash(i, 0, 5) * Math.PI * 2, hash(i, 1, 5), hash(i, 2, 5)];
    const x = cx + Math.cos(a) * 38 * k ** 0.5;
    const y = foot - 8 + Math.sin(a) * 9 * k ** 0.5;
    p.line([x, y], [x + (s - 0.5) * 20, y + (hash(i, 3, 5) - 0.5) * 6], tone(straw, 0.75 - (y - foot + 17) * 0.028 + (s - 0.5) * 0.5));
  }
  p.oval(cx, foot - 13, 26, 5, straw[0]);
  const egg = l.ramp("#a89c86", "#d2c8b2", "#f2ead8", "#fffaf0");
  for (const [dx, dy] of [[-13, -15], [11, -15], [-1, -13]]) p.oval(cx + dx, foot + dy, 7.4, 5.4, (x, y) => tone(egg, 0.7 - (x - cx - dx) * 0.05 - (y - foot - dy) * 0.08));
  for (let i = 0; i < 90; i++) {
    const x = cx + (hash(i, 6, 5) - 0.5) * 70;
    p.line([x, foot - 5 + hash(i, 7, 5) * 5], [x + (hash(i, 8, 5) - 0.5) * 22, foot - 8 + hash(i, 9, 5) * 7], tone(straw, 0.4 + 0.5 * hash(i, 10, 5)));
  }
}

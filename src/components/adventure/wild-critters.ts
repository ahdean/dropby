import type { HabitatId } from "@/lib/adventure/wild";

/**
 * Wild Life's animals drawn whole, side on, the way each one really looks:
 * the zebra's stripes and the lion's mane, the pika's round ears, the pike's
 * long snout, a triceratops' frill and horns, a Komodo dragon's heavy tail,
 * a griffin's wings. Each is painted with simple shapes on a 100 × 100
 * square (facing left, feet on y = 90) and then turned into pixel art
 * (PixelEmoji.tsx), so they sit alongside the emoji-drawn things.
 *
 * Adding one: add a painter to CRITTERS and say who it draws in DRAWS.
 */

type C = CanvasRenderingContext2D;
export type Painter = (c: C) => void;

// --- Shapes -------------------------------------------------------------------------------

const ell = (x: number, y: number, rx: number, ry: number, rot = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  return p;
};
const poly = (...pts: number[]) => {
  const p = new Path2D();
  p.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  p.closePath();
  return p;
};
/** A smooth closed shape through the points (each corner rounded off). */
const blob = (...pts: number[]) => {
  const n = pts.length / 2;
  const at = (i: number) => [pts[((i + n) % n) * 2], pts[((i + n) % n) * 2 + 1]];
  const mid = (i: number) => {
    const [a, b] = [at(i), at(i + 1)];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  const p = new Path2D();
  const s = mid(n - 1);
  p.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const [x, y] = at(i);
    const m = mid(i);
    p.quadraticCurveTo(x, y, m[0], m[1]);
  }
  p.closePath();
  return p;
};
/** A limb: a tapering band from (x1, y1) to (x2, y2), rounded at both ends. */
const limb = (x1: number, y1: number, x2: number, y2: number, w1: number, w2 = w1) => {
  const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
  const [cx, cy] = [Math.cos(a), Math.sin(a)];
  const p = poly(x1 + (cx * w1) / 2, y1 + (cy * w1) / 2, x2 + (cx * w2) / 2, y2 + (cy * w2) / 2, x2 - (cx * w2) / 2, y2 - (cy * w2) / 2, x1 - (cx * w1) / 2, y1 - (cy * w1) / 2);
  p.addPath(ell(x1, y1, w1 / 2, w1 / 2));
  p.addPath(ell(x2, y2, w2 / 2, w2 / 2));
  return p;
};
const join = (...parts: Path2D[]) => {
  const p = new Path2D();
  for (const q of parts) p.addPath(q);
  return p;
};
const fill = (c: C, p: Path2D, col: string) => {
  c.fillStyle = col;
  c.fill(p);
};
const stroke = (c: C, col: string, w: number, ...pts: number[]) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
};
/** Draw inside a shape only (stripes, spots, a paler belly). */
const within = (c: C, p: Path2D, draw: () => void) => {
  c.save();
  c.clip(p);
  draw();
  c.restore();
};
const eye = (c: C, x: number, y: number, r = 2.2, col = "#111") => fill(c, ell(x, y, r, r), col);

/** Lighten (k > 0) or darken (k < 0) a colour. */
function tone(hex: string, k: number): string {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const out = v.map((x) => Math.round(k >= 0 ? x + (255 - x) * k : x * (1 + k)));
  return `#${out.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, "0")).join("")}`;
}

// --- Four legs ------------------------------------------------------------------------------

interface Legs {
  /** Where the legs join the body (front, back) and how far down they go. */
  front: number;
  back: number;
  top: number;
  foot?: number;
  w: number;
  /** Hooves, paws or nothing at the bottom. */
  end?: "hoof" | "paw";
  endCol?: string;
  /** How far apart the near and far legs stand. */
  spread?: number;
  /** Back legs bent like a dog's or a cat's. */
  hock?: boolean;
}

function legs(c: C, L: Legs, near: string, far: string, which: "far" | "near") {
  const foot = L.foot ?? 90;
  const s = L.spread ?? 5;
  const list = which === "far" ? [L.front + s, L.back + s] : [L.front, L.back];
  const col = which === "far" ? far : near;
  list.forEach((x, i) => {
    const back = i === 1;
    if (back && L.hock) {
      const knee = L.top + (foot - L.top) * 0.55;
      fill(c, join(limb(x, L.top, x + L.w * 0.6, knee, L.w * 1.3, L.w * 0.9), limb(x + L.w * 0.6, knee, x - L.w * 0.2, foot - 1, L.w * 0.9, L.w * 0.8)), col);
    } else fill(c, limb(x, L.top, x - (back ? 0 : 1), foot - 1, L.w, L.w * 0.85), col);
    const fx = back && L.hock ? x - L.w * 0.2 : x - (back ? 0 : 1);
    if (L.end === "hoof") fill(c, poly(fx - L.w * 0.55, foot - 3, fx + L.w * 0.55, foot - 3, fx + L.w * 0.6, foot + 0.5, fx - L.w * 0.7, foot + 0.5), L.endCol ?? "#2a2420");
    if (L.end === "paw") fill(c, ell(fx - 1.2, foot - 0.8, L.w * 0.75, 2.2), L.endCol ?? col);
  });
}

// --- Horses (zebra, unicorn, centaur), cattle and antelope -------------------------------------

function horseShape(o: { neckUp?: number } = {}) {
  const up = o.neckUp ?? 0;
  const body = blob(36, 46, 46, 41, 62, 42, 76, 43, 82, 50, 80, 60, 70, 64, 52, 64, 40, 62, 34, 56);
  const neck = poly(34, 54, 42, 44, 33, 22 - up, 24, 24 - up, 27, 36 - up);
  const head = join(ell(21, 31 - up, 6, 6.5), limb(20, 31 - up, 10, 41 - up, 9, 6.5));
  return { body, neck, head, all: join(body, neck, head) };
}

const zebra: Painter = (c) => {
  const W = "#f4f1ea";
  const K = "#1b1a1c";
  const L: Legs = { front: 40, back: 72, top: 58, w: 6, end: "hoof", endCol: K, spread: 4 };
  legs(c, L, W, "#d9d4c9", "far");
  stroke(c, K, 2, 82, 50, 87, 58, 86, 70);
  fill(c, ell(86, 72, 2.4, 4), K);
  const h = horseShape();
  fill(c, h.all, W);
  legs(c, L, W, W, "near");
  // Stripes everywhere but the belly, the muzzle black.
  within(c, join(h.all), () => {
    for (let x = 30; x <= 84; x += 5.5) stroke(c, K, 2.4, x + 2, 36, x - 1, 52, x + 1.5, 64);
    for (let i = 0; i < 5; i++) stroke(c, K, 2.2, 22 + i * 3, 24 + i * 5.5, 34 + i * 2.5, 30 + i * 6);
    stroke(c, K, 2, 16, 30, 24, 28);
    fill(c, limb(14, 37, 9, 42, 6, 5), K);
  });
  within(c, join(limb(40, 60, 39, 88, 6), limb(72, 60, 72, 88, 6)), () => {
    for (let y = 64; y <= 86; y += 4.5) stroke(c, K, 1.8, 30, y, 80, y + 1);
  });
  // Mane: a black-and-white brush along the neck.
  stroke(c, K, 3.2, 25, 20, 36, 30, 42, 42);
  eye(c, 21, 30, 1.8);
  fill(c, poly(23, 22, 26, 13, 28, 23), W);
  fill(c, poly(24.5, 20, 26, 15, 27, 21), K);
};

const unicorn: Painter = (c) => {
  const W = "#f7f4fb";
  const M = ["#f6a6c9", "#b49cf0", "#8fd3f4"];
  const L: Legs = { front: 40, back: 72, top: 58, w: 6, end: "hoof", endCol: "#d8b44a", spread: 4 };
  legs(c, L, W, "#ddd6e6", "far");
  // Rainbow tail.
  M.forEach((col, i) => stroke(c, col, 3.5, 81, 48 + i * 2, 92, 58 + i * 3, 88, 76 - i * 3));
  const h = horseShape({ neckUp: 2 });
  fill(c, h.all, W);
  legs(c, L, W, W, "near");
  within(c, h.body, () => fill(c, ell(60, 66, 24, 6), "#e6e0ee"));
  // Mane down the neck, in pastel locks.
  M.forEach((col, i) => stroke(c, col, 3.2, 24 + i * 2, 18 + i * 2, 33 + i * 3, 26 + i * 4, 38 + i * 2, 40 + i * 2));
  // The horn: gold, with its spiral.
  fill(c, poly(19, 25, 23, 24, 14, 4), "#e8c34e");
  for (let i = 0; i < 3; i++) stroke(c, "#b88f22", 1.2, 21 - i * 2.2, 20 - i * 5, 18.5 - i * 2.2, 21 - i * 5);
  fill(c, poly(25, 21, 28, 13, 29, 22), W);
  eye(c, 20, 28, 1.8, "#3a2a5a");
  fill(c, ell(11, 38, 1.2, 1), "#c9b6d6");
};

const centaur: Painter = (c) => {
  const B = "#8a5a32";
  const S = "#e2b48a";
  const L: Legs = { front: 42, back: 74, top: 60, w: 6, end: "hoof", spread: 4 };
  legs(c, L, B, tone(B, -0.25), "far");
  stroke(c, "#3a2414", 3, 84, 52, 90, 62, 88, 74);
  fill(c, blob(38, 50, 48, 46, 64, 46, 78, 46, 84, 53, 82, 62, 72, 66, 54, 66, 42, 64, 36, 58), B);
  legs(c, L, B, B, "near");
  // The rider's half: a man from the waist up, holding a bow.
  fill(c, poly(33, 52, 45, 52, 43, 30, 34, 30), S);
  fill(c, poly(32, 44, 46, 44, 45, 52, 33, 52), "#4a6a3a");
  fill(c, ell(38.5, 22, 6, 6.5), S);
  fill(c, blob(32, 20, 36, 14, 43, 15, 45, 21, 43, 19, 34, 21), "#3a2414");
  eye(c, 35, 22, 1.2);
  fill(c, limb(36, 32, 22, 32, 4, 3.5), S);
  stroke(c, "#6a4020", 1.8, 22, 16, 14, 32, 22, 48);
  stroke(c, "#e8e0d0", 0.8, 22, 16, 22, 48);
};

const wildebeest: Painter = (c) => {
  const B = "#6e6e76";
  const K = "#26262a";
  const L: Legs = { front: 36, back: 70, top: 60, w: 5.5, end: "hoof", endCol: K, spread: 4 };
  legs(c, L, B, tone(B, -0.3), "far");
  stroke(c, K, 2.5, 80, 50, 86, 62);
  fill(c, poly(84, 60, 89, 62, 87, 74, 83, 72), K);
  const body = blob(30, 46, 42, 36, 58, 40, 76, 44, 82, 52, 76, 64, 56, 66, 40, 64, 30, 56);
  fill(c, body, B);
  legs(c, L, B, B, "near");
  within(c, body, () => {
    for (let x = 38; x < 80; x += 5) stroke(c, tone(B, -0.25), 1.6, x, 40, x - 2, 58);
  });
  // Neck down to a long, dark, blocky face.
  fill(c, join(limb(34, 48, 22, 42, 16, 12), limb(20, 42, 12, 62, 12, 9)), B);
  fill(c, limb(18, 46, 11, 62, 7, 6), K);
  fill(c, ell(11, 63, 5, 3.5), K);
  stroke(c, K, 4, 22, 36, 42, 38);
  stroke(c, K, 3, 22, 56, 26, 68);
  // Horns: out sideways, then up.
  stroke(c, "#4a4038", 2.6, 22, 40, 12, 38, 14, 30);
  stroke(c, "#4a4038", 2.6, 25, 39, 32, 36, 30, 29);
  eye(c, 19, 48, 1.5);
};

const antelope = (col: string, horns: "lyre" | "spike", side?: string): Painter => (c) => {
  const L: Legs = { front: 38, back: 68, top: 58, w: 4.8, end: "hoof", spread: 4 };
  legs(c, L, col, tone(col, -0.3), "far");
  stroke(c, "#222", 2, 78, 48, 81, 56);
  fill(c, join(blob(30, 50, 44, 41, 62, 41, 77, 43, 81, 52, 75, 62, 56, 64, 40, 62, 32, 58), limb(34, 50, 24, 32, 9, 6.5), ell(19, 31, 5.5, 5.5), limb(19, 32, 10, 37, 7.5, 5)), col);
  legs(c, L, col, col, "near");
  within(c, ell(56, 52, 24, 10), () => {
    fill(c, ell(56, 63, 24, 6), "#f2ece0");
    if (side) stroke(c, side, 3, 36, 56, 76, 56);
  });
  if (horns === "lyre") {
    stroke(c, "#3a2a20", 2.2, 21, 27, 14, 14, 20, 4);
    stroke(c, "#3a2a20", 2.2, 23, 27, 20, 14, 26, 5);
  } else {
    stroke(c, "#3a2a20", 2, 21, 27, 22, 14, 26, 6);
    stroke(c, "#3a2a20", 2, 23, 27, 25, 15, 29, 8);
  }
  fill(c, poly(24, 27, 30, 22, 28, 30), col);
  eye(c, 18, 30, 1.5);
  fill(c, ell(10, 37, 1.6, 1.4), "#222");
};

const elk: Painter = (c) => {
  const B = "#8a5c36";
  const L: Legs = { front: 38, back: 70, top: 58, w: 5, end: "hoof", spread: 4 };
  legs(c, L, "#4a3020", "#2e1e14", "far");
  fill(c, join(blob(32, 46, 46, 40, 64, 40, 78, 44, 82, 52, 76, 62, 56, 64, 40, 62, 33, 56), limb(34, 48, 24, 30, 11, 8), ell(19, 30, 5.5, 5.5), limb(19, 31, 9, 37, 8, 5.5)), B);
  legs(c, L, "#4a3020", "#4a3020", "near");
  fill(c, limb(34, 50, 24, 32, 11, 8), "#4a3020");
  fill(c, ell(78, 50, 5, 7), "#e8d8b0");
  // Antlers: a beam back over the shoulders, with tines.
  stroke(c, "#d8c8a0", 2.4, 22, 26, 30, 12, 46, 6);
  for (const [x, y] of [
    [28, 15],
    [34, 10],
    [40, 7],
  ])
    stroke(c, "#d8c8a0", 2, x, y, x - 3, y - 8);
  eye(c, 18, 29, 1.6);
  fill(c, ell(9, 37, 1.6, 1.4), "#222");
};

// --- Big cats -------------------------------------------------------------------------------

interface Cat {
  col: string;
  belly: string;
  /** spots, rosettes, plain */
  coat: "spots" | "rosettes" | "plain";
  mane?: string;
  sabre?: boolean;
  slim?: boolean;
  tail?: "long" | "bob";
  tear?: boolean;
  wings?: string;
  sting?: string;
}

const bigCat = (o: Cat): Painter => (c) => {
  const s = o.slim ? 0.8 : 1;
  const L: Legs = { front: 34, back: 70, top: 58, w: 7 * s, end: "paw", spread: 4, hock: true };
  if (o.wings) {
    fill(c, poly(46, 44, 64, 10, 72, 16, 78, 8, 82, 18, 90, 14, 84, 30, 70, 46), tone(o.wings, -0.2));
    for (const [x, y] of [
      [72, 16],
      [82, 18],
    ])
      stroke(c, tone(o.wings, -0.45), 1.6, 58, 40, x, y);
  }
  legs(c, L, o.col, tone(o.col, -0.28), "far");
  // Tail.
  if (o.sting) {
    stroke(c, o.sting, 5, 80, 52, 94, 44, 90, 22);
    fill(c, poly(86, 22, 94, 18, 88, 12), "#2a1a10");
  } else if (o.tail === "bob") stroke(c, o.col, 5, 80, 52, 84, 56);
  else {
    stroke(c, o.col, 4, 80, 52, 94, 60, 92, 76);
    if (o.mane) fill(c, ell(92, 78, 3, 4), o.mane);
    else if (o.coat === "spots") stroke(c, "#2a2018", 4, 92, 72, 92, 77);
  }
  const body = blob(30, 48, 46, 42, 66, 42, 80, 46, 84, 54, 78, 64, 56, 66, 38, 64, 28, 58);
  const head = join(ell(22, 44, 11 * s, 10 * s), ell(14, 49, 7 * s, 5.5 * s));
  fill(c, body, o.col);
  legs(c, L, o.col, o.col, "near");
  within(c, body, () => fill(c, ell(56, 68, 28, 8), o.belly));
  if (o.coat !== "plain") {
    within(c, join(body, limb(34, 58, 33, 89, 7 * s), limb(70, 58, 74, 76, 9 * s)), () => {
      for (let i = 0; i < 36; i++) {
        const x = 28 + ((i * 37) % 58);
        const y = 44 + ((i * 23) % 40);
        if (o.coat === "spots") fill(c, ell(x, y, 1.4, 1.4), "#2a2018");
        else {
          fill(c, ell(x, y, 2.6, 2.2), "#3a2818");
          fill(c, ell(x, y, 1.2, 1), tone(o.col, -0.15));
        }
      }
    });
  }
  if (o.mane) {
    fill(c, blob(18, 28, 26, 24, 36, 28, 42, 40, 40, 56, 32, 62, 24, 60, 30, 50, 18, 56, 14, 44, 12, 34), o.mane);
    fill(c, blob(10, 40, 16, 32, 26, 34, 30, 44, 26, 54, 16, 56), tone(o.mane, -0.2));
  }
  fill(c, head, o.col);
  fill(c, ell(13, 52, 6 * s, 3), o.belly);
  // Ears, eye, nose.
  fill(c, poly(22, 36, 26, 30, 30, 37), o.col);
  fill(c, ell(25.5, 35, 1.4, 1.6), tone(o.col, -0.5));
  eye(c, 17, 42, 1.8, o.coat === "plain" && !o.mane ? "#3a3a10" : "#2a1a08");
  fill(c, ell(9, 47, 2, 1.6), "#3a2420");
  if (o.tear) stroke(c, "#2a2018", 1.4, 16, 44, 12, 52);
  if (o.sabre) {
    fill(c, poly(10, 52, 13, 52, 12, 63), "#f4eee0");
    fill(c, poly(14, 52, 16.5, 52, 15.5, 61), "#f4eee0");
  }
};

// --- Dogs, foxes, bears, boars ----------------------------------------------------------------

interface Dog {
  col: string;
  belly: string;
  back?: string;
  slim?: boolean;
  fox?: boolean;
  hyena?: boolean;
  spots?: string;
}

const canine = (o: Dog): Painter => (c) => {
  const L: Legs = { front: 34, back: 68, top: 60, w: o.fox ? 5 : 6, end: "paw", spread: 4, hock: true };
  legs(c, L, o.col, tone(o.col, -0.28), "far");
  // Tail: a fox's big brush, a wolf's held low, a hyena's short.
  if (o.fox) {
    fill(c, blob(76, 54, 88, 54, 97, 64, 95, 76, 88, 74, 84, 64), o.col);
    fill(c, ell(94, 74, 3.5, 3.5), o.belly);
  } else if (o.hyena) stroke(c, tone(o.col, -0.3), 4, 78, 58, 84, 70);
  else fill(c, blob(76, 54, 86, 58, 90, 70, 88, 80, 84, 76, 80, 64), o.col);
  const body = o.hyena ? blob(28, 50, 40, 40, 56, 44, 74, 54, 80, 60, 72, 68, 52, 68, 36, 66, 28, 60) : blob(30, 52, 44, 46, 62, 48, 76, 50, 80, 58, 74, 66, 54, 68, 38, 66, 30, 60);
  fill(c, body, o.col);
  legs(c, L, o.col, o.col, "near");
  within(c, body, () => {
    fill(c, ell(54, 70, 26, 6), o.belly);
    if (o.back) fill(c, ell(56, 42, 26, 8), o.back);
    if (o.spots) for (let i = 0; i < 14; i++) fill(c, ell(34 + ((i * 29) % 44), 50 + ((i * 17) % 14), 2, 1.8), o.spots);
  });
  // Neck, head and snout (a hyena's blunter), ears up.
  const hy = o.hyena ? 48 : 43;
  fill(c, join(limb(34, 56, 22, hy + 2, 15, 12), ell(19, hy, 10, 9), limb(15, hy + 3, o.hyena ? 6 : 3, hy + 7, 9, o.hyena ? 7 : 5.5)), o.col);
  fill(c, limb(15, hy + 6, o.hyena ? 7 : 4, hy + 8, 5, 3.5), o.belly);
  const ear = o.fox ? 11 : o.hyena ? 6 : 9;
  if (o.hyena) fill(c, ell(24, hy - 8, 3.6, 4.2), o.col);
  else {
    fill(c, poly(24, hy - 6, 28, hy - 6 - ear, 31, hy - 5), tone(o.col, -0.2));
    fill(c, poly(16, hy - 7, 20, hy - 7 - ear, 25, hy - 6), o.col);
    fill(c, poly(18.5, hy - 7, 20.5, hy - 4 - ear * 0.7, 23, hy - 6.5), tone(o.col, -0.45));
  }
  eye(c, 15, hy - 1, 1.8, "#2a1a08");
  fill(c, ell(o.hyena ? 5.5 : 2.5, hy + 5.5, 2, 1.7), "#1a1410");
};

interface Bear {
  col: string;
  hump?: boolean;
  tall?: boolean;
}
const bear = (o: Bear): Painter => (c) => {
  const top = o.tall ? 54 : 58;
  const L: Legs = { front: 32, back: 68, top, w: 9, end: "paw", endCol: tone(o.col, -0.35), spread: 4 };
  legs(c, L, o.col, tone(o.col, -0.28), "far");
  const body = blob(26, 52, 34, 38, 46, o.hump ? 30 : 36, 62, 36, 78, 40, 84, 52, 80, 64, 60, 68, 38, 66, 26, 60);
  fill(c, body, o.col);
  legs(c, L, o.col, o.col, "near");
  within(c, body, () => fill(c, ell(70, 40, 16, 8), tone(o.col, 0.12)));
  fill(c, join(limb(30, 52, 20, 48, 16, 14), ell(16, 46, 12, 10.5), limb(12, 50, 2, 53, 10, 8)), o.col);
  fill(c, ell(5, 53, 4.4, 3.4), tone(o.col, 0.25));
  fill(c, ell(21, 35, 4, 4), o.col);
  fill(c, ell(21, 35, 2, 2), tone(o.col, -0.4));
  eye(c, 11, 44, 1.8);
  fill(c, ell(1.8, 51, 2.2, 2), "#1a1410");
};

interface Boar {
  col: string;
  tusks?: boolean;
  warts?: boolean;
  collar?: string;
  mane?: string;
  big?: boolean;
}
const boar = (o: Boar): Painter => (c) => {
  const L: Legs = { front: 34, back: 68, top: 60, w: 5.5, end: "hoof", spread: 4 };
  legs(c, L, o.col, tone(o.col, -0.3), "far");
  stroke(c, o.col, 2, 80, 50, 86, o.warts ? 36 : 58);
  if (o.warts) fill(c, ell(86, 34, 2, 3), "#2a2020");
  const body = blob(26, 50, 36, 38, 52, 34, 70, 38, 82, 46, 82, 60, 70, 66, 46, 68, 30, 64);
  fill(c, body, o.col);
  legs(c, L, o.col, o.col, "near");
  if (o.mane) stroke(c, o.mane, 4, 28, 40, 46, 33, 66, 37);
  if (o.collar) within(c, body, () => stroke(c, o.collar!, 4, 32, 40, 36, 62));
  // Head, low and long, with a flat snout.
  fill(c, join(blob(30, 42, 32, 58, 22, 62, 10, 58, 4, 52, 8, 46, 18, 40), ell(4.5, 52, 2.8, 4.6)), o.col);
  fill(c, ell(4.5, 52, 2.2, 4), tone(o.col, 0.3));
  if (o.warts) fill(c, ell(14, 50, 2.2, 1.8), tone(o.col, -0.2));
  if (o.tusks) {
    stroke(c, "#f2ead6", 2.2, 9, 56, 5, 50);
    if (o.big || o.warts) stroke(c, "#f2ead6", 2.4, 13, 55, 9, 46);
  }
  fill(c, poly(22, 42, 27, 32, 30, 42), o.col);
  eye(c, 18, 46, 1.5);
};

// --- Small mammals ---------------------------------------------------------------------------

const pika: Painter = (c) => {
  const B = "#9a8068";
  const D = "#6e5848";
  // A round little body, no tail to see, round ears and a sprig of flowers in its mouth.
  fill(c, ell(60, 84, 10, 4), D);
  fill(c, blob(24, 70, 30, 56, 46, 50, 64, 52, 76, 62, 78, 76, 70, 86, 48, 88, 30, 86, 22, 80), B);
  fill(c, ell(30, 86, 6, 3.5), D);
  fill(c, ell(28, 62, 3.6, 4.4), B);
  fill(c, ell(38, 52, 6, 6.5), B);
  fill(c, ell(38, 52, 3.6, 4.2), "#d8b8a0");
  within(c, blob(24, 70, 30, 56, 46, 50, 64, 52, 76, 62, 78, 76, 70, 86, 48, 88, 30, 86, 22, 80), () => {
    fill(c, ell(40, 86, 18, 7), "#c8b098");
    fill(c, ell(66, 56, 12, 6), tone(B, 0.15));
  });
  eye(c, 30, 64, 2.2);
  fill(c, ell(22, 72, 1.8, 1.6), "#3a2a20");
  stroke(c, "#4a8a3a", 1.4, 21, 74, 12, 70);
  stroke(c, "#4a8a3a", 1.4, 21, 74, 14, 80);
  fill(c, ell(11, 69, 2.6, 2.6), "#e86aa0");
  fill(c, ell(13, 81, 2.4, 2.4), "#f2d04a");
  fill(c, ell(9, 75, 2, 2), "#ffffff");
};

const rodent = (o: { col: string; belly: string; ears: number; tail: number; hop?: boolean; tuft?: string; long?: boolean }): Painter => (c) => {
  const body = o.long ? blob(30, 74, 40, 58, 62, 54, 80, 62, 84, 76, 76, 88, 46, 88, 30, 84) : blob(30, 72, 38, 58, 56, 54, 72, 60, 78, 74, 70, 88, 44, 88, 30, 84);
  if (o.tail) {
    stroke(c, tone(o.col, -0.1), 2.2, 74, 82, 74 + o.tail * 0.6, 90, 74 + o.tail, 78);
    if (o.tuft) fill(c, ell(74 + o.tail, 77, 3.5, 3), o.tuft);
  }
  if (o.hop) fill(c, join(ell(64, 80, 10, 9), limb(62, 86, 48, 90, 5, 4)), tone(o.col, -0.1));
  fill(c, body, o.col);
  within(c, body, () => fill(c, ell(50, 90, 24, 8), o.belly));
  fill(c, ell(28, 68, 11, 10), o.col);
  fill(c, ell(31, 74, 6, 4), o.belly);
  fill(c, ell(34, 58 - o.ears * 0.2, o.ears * 0.5 + 1, o.ears * 0.6 + 1), o.col);
  fill(c, ell(34, 58 - o.ears * 0.2, o.ears * 0.3, o.ears * 0.4), "#e0b0a8");
  eye(c, 25, 65, 2);
  fill(c, ell(17.5, 70, 1.8, 1.5), "#2a1a18");
  if (!o.hop) fill(c, limb(38, 84, 34, 90, 4, 3.5), tone(o.col, -0.2));
};

const capybara: Painter = (c) => {
  const B = "#8a6440";
  const L: Legs = { front: 32, back: 66, top: 66, w: 6, end: "paw", endCol: "#4a3020", spread: 4 };
  legs(c, L, B, tone(B, -0.3), "far");
  fill(c, blob(26, 56, 36, 44, 56, 42, 74, 46, 82, 58, 78, 72, 56, 76, 36, 74, 26, 68), B);
  legs(c, L, B, B, "near");
  fill(c, blob(30, 50, 26, 44, 14, 46, 6, 52, 6, 62, 14, 66, 28, 66), B);
  fill(c, ell(25, 44, 3, 2.5), tone(B, -0.3));
  eye(c, 19, 50, 1.6);
  fill(c, ell(6.5, 56, 1.8, 2.4), "#2a1a10");
};

const meerkat: Painter = (c) => {
  const B = "#c8a77c";
  const D = "#6e5638";
  // Standing up on its back legs, keeping watch.
  stroke(c, B, 3.4, 54, 82, 66, 88, 70, 80);
  fill(c, blob(40, 88, 40, 70, 42, 50, 50, 42, 58, 50, 60, 70, 60, 88), B);
  within(c, blob(40, 88, 40, 70, 42, 50, 50, 42, 58, 50, 60, 70, 60, 88), () => fill(c, ell(46, 70, 6, 20), "#e8d4b0"));
  fill(c, ell(44, 89, 5, 2.5), D);
  fill(c, ell(56, 89, 5, 2.5), D);
  fill(c, limb(46, 56, 42, 66, 4, 3), B);
  fill(c, join(ell(48, 34, 8, 8), limb(46, 36, 36, 39, 7, 4.5)), B);
  fill(c, ell(46, 34, 3.4, 2.4), D);
  eye(c, 45, 33.5, 1.4, "#111");
  fill(c, ell(53.5, 32, 2, 2.4), D);
  fill(c, ell(35.5, 39, 1.6, 1.4), "#1a1410");
  stroke(c, D, 3.6, 70, 80, 70, 82);
};

const lemming: Painter = (c) => {
  // Round as a ball of fur, ears hidden, hardly any tail; a dark saddle down the back.
  const B = "#c08a4a";
  const body = blob(24, 76, 30, 60, 48, 54, 68, 58, 78, 72, 72, 86, 48, 88, 28, 86);
  fill(c, body, B);
  within(c, body, () => {
    fill(c, ell(56, 54, 20, 9), "#3a2a20");
    fill(c, ell(46, 92, 26, 8), "#f0dcb0");
  });
  fill(c, ell(24, 72, 10, 9), B);
  fill(c, ell(26, 64, 7, 4), "#3a2a20");
  eye(c, 21, 70, 1.8);
  fill(c, ell(14.5, 74, 1.8, 1.5), "#2a1a18");
  fill(c, ell(30, 88, 4.5, 2.4), "#8a6a48");
  fill(c, ell(64, 88, 4.5, 2.4), "#8a6a48");
};

const vole: Painter = rodent({ col: "#7a6048", belly: "#a89078", ears: 4, tail: 8 });

const kangarooRat: Painter = (c) => {
  // Big hind feet for hopping, a long tufted tail, big eyes.
  const B = "#d0a870";
  const W = "#f4ead8";
  stroke(c, B, 2.4, 66, 76, 84, 82, 94, 62);
  fill(c, ell(95, 59, 3.4, 4.6), "#4a3a2a");
  fill(c, ell(95, 56, 2.6, 2.8), W);
  fill(c, join(ell(56, 76, 11, 11), limb(56, 84, 40, 89, 6, 5)), tone(B, -0.08));
  const body = blob(24, 70, 32, 58, 50, 56, 64, 62, 68, 76, 58, 86, 38, 84, 26, 80);
  fill(c, body, B);
  within(c, body, () => fill(c, ell(44, 88, 20, 8), W));
  stroke(c, W, 2.4, 60, 70, 66, 78);
  fill(c, ell(24, 66, 11, 10), B);
  fill(c, ell(27, 73, 6, 3.6), W);
  fill(c, ell(31, 54, 4.2, 5.4), B);
  fill(c, ell(31, 54, 2.4, 3.4), "#e0b0a8");
  eye(c, 20, 63, 2.6);
  fill(c, ell(13, 69, 1.6, 1.4), "#2a1a18");
  fill(c, limb(32, 76, 30, 82, 3, 2.4), B);
};

const marmot: Painter = (c) => {
  // Sitting up on a rock, keeping watch: chunky, grizzled, with a short bushy tail.
  const B = "#8a6440";
  const G = "#b8a890";
  fill(c, blob(26, 92, 34, 82, 66, 80, 80, 92), "#8a8a8e");
  fill(c, blob(62, 80, 74, 74, 80, 82, 72, 86), tone(B, -0.2));
  const body = blob(36, 82, 34, 62, 40, 44, 52, 38, 62, 46, 66, 64, 64, 82);
  fill(c, body, B);
  within(c, body, () => {
    fill(c, ell(62, 44, 10, 20), G);
    fill(c, ell(42, 66, 6, 14), "#c89a68");
  });
  fill(c, limb(42, 52, 36, 60, 5, 4), tone(B, -0.15));
  fill(c, ell(48, 30, 10, 9), B);
  fill(c, ell(42, 33, 5, 3.6), "#e8e0d0");
  fill(c, ell(53, 23, 2.8, 2.6), tone(B, -0.3));
  eye(c, 45, 28, 1.6);
  fill(c, ell(38, 31, 1.8, 1.4), "#1a1410");
};

const weasel: Painter = (c) => {
  const B = "#8a5a32";
  fill(c, limb(82, 74, 94, 62, 4, 3), B);
  fill(c, ell(94, 61, 2.6, 2.6), "#1a1410");
  fill(c, blob(26, 72, 40, 64, 60, 64, 80, 68, 86, 76, 78, 82, 56, 82, 36, 82), B);
  fill(c, ell(54, 82, 30, 3), "#f2e6c8");
  fill(c, limb(36, 78, 34, 89, 4.5), B);
  fill(c, limb(76, 78, 78, 89, 4.5), B);
  fill(c, join(ell(22, 68, 8, 7), limb(20, 70, 10, 72, 6, 4)), B);
  fill(c, limb(20, 74, 10, 73, 4, 3), "#f2e6c8");
  fill(c, ell(25, 61, 3, 3), B);
  eye(c, 18, 66, 1.4);
  fill(c, ell(9.5, 71.5, 1.5, 1.3), "#1a1410");
};

const honeyBadger: Painter = (c) => {
  const K = "#1f1c1a";
  const S = "#d8d4c8";
  const L: Legs = { front: 30, back: 66, top: 64, w: 7, end: "paw", spread: 4 };
  legs(c, L, K, "#111", "far");
  stroke(c, K, 4, 78, 62, 86, 58);
  const body = blob(22, 66, 34, 56, 56, 52, 76, 56, 84, 66, 78, 80, 52, 82, 30, 80, 20, 74);
  fill(c, body, K);
  legs(c, L, K, K, "near");
  // The silver-white back, from the crown to the tail.
  within(c, body, () => fill(c, ell(54, 52, 34, 10), S));
  fill(c, join(ell(16, 66, 9, 8), limb(14, 70, 4, 72, 6, 4.5)), K);
  within(c, ell(16, 66, 9, 8), () => fill(c, ell(20, 59, 10, 5), S));
  eye(c, 13, 66, 1.3, "#555");
};

const chimp: Painter = (c) => {
  const B = "#2e2622";
  const F = "#c8a888";
  // Knuckle-walking, no tail.
  fill(c, limb(64, 60, 70, 89, 7, 6), tone(B, -0.3));
  fill(c, limb(34, 50, 30, 89, 7, 6), tone(B, -0.3));
  fill(c, blob(30, 50, 40, 40, 58, 42, 72, 50, 74, 62, 64, 70, 46, 66, 34, 60), B);
  fill(c, limb(60, 60, 64, 89, 7, 6), B);
  fill(c, limb(38, 52, 38, 89, 7, 6), B);
  fill(c, ell(64, 89, 5, 2.4), F);
  fill(c, ell(36, 89, 4, 2.4), tone(B, 0.2));
  fill(c, ell(26, 40, 10, 10), B);
  fill(c, blob(16, 38, 22, 34, 28, 38, 26, 48, 16, 50, 12, 44), F);
  fill(c, ell(31, 34, 3.4, 4), F);
  eye(c, 20, 40, 1.5);
  stroke(c, "#6a4a30", 1.4, 15, 46, 20, 47);
};

// --- Frogs ------------------------------------------------------------------------------------

const frog = (o: { col: string; belly: string; spots?: string; eye?: string; warts?: boolean; toes?: string }): Painter => (c) => {
  const body = blob(22, 70, 30, 56, 50, 52, 70, 60, 78, 76, 66, 86, 40, 88, 24, 84);
  // Back leg folded under, front leg propping it up.
  fill(c, ell(66, 78, 14, 9, -0.3), tone(o.col, -0.15));
  fill(c, limb(70, 86, 50, 89, 5, 4), tone(o.col, -0.15));
  fill(c, body, o.col);
  within(c, body, () => {
    fill(c, ell(46, 90, 26, 8), o.belly);
    if (o.spots) for (let i = 0; i < 9; i++) fill(c, ell(34 + ((i * 17) % 38), 58 + ((i * 11) % 18), 3, 2.6), o.spots);
    if (o.warts) for (let i = 0; i < 12; i++) fill(c, ell(30 + ((i * 19) % 44), 58 + ((i * 13) % 20), 1.6, 1.6), tone(o.col, -0.25));
  });
  fill(c, limb(34, 76, 30, 89, 5, 4), o.col);
  if (o.toes) for (const x of [26, 30, 34]) fill(c, ell(x, 89.5, 1.8, 1.6), o.toes);
  // A big bulging eye on top of the head.
  fill(c, ell(32, 56, 7, 7), o.col);
  fill(c, ell(31, 55, 4.4, 4.4), o.eye ?? "#d8b040");
  fill(c, ell(30.5, 55, 3.6, 1.8), "#111");
  stroke(c, tone(o.col, -0.45), 1.2, 22, 70, 38, 72);
};

// --- Fish and pond life -----------------------------------------------------------------------

interface Fish {
  len: number;
  depth: number;
  back: string;
  side: string;
  belly: string;
  fin: string;
  marks?: "stripe" | "bars" | "blotch" | "beans";
  snout?: "duck" | "big";
  dorsal?: "spiny" | "aft" | "two";
  ear?: boolean;
}
const fish = (o: Fish): Painter => (c) => {
  const x0 = 50 - o.len / 2;
  const x1 = 50 + o.len / 2;
  const cy = 60;
  const h = o.depth / 2;
  const body = o.snout === "duck" ? blob(x0, cy + 1, x0 + 6, cy - h * 0.6, x0 + o.len * 0.35, cy - h, x1 - 10, cy - h * 0.8, x1 - 2, cy, x1 - 10, cy + h * 0.8, x0 + o.len * 0.35, cy + h, x0 + 6, cy + h * 0.6) : blob(x0, cy, x0 + o.len * 0.15, cy - h * 0.9, x0 + o.len * 0.45, cy - h, x1 - 8, cy - h * 0.6, x1 - 2, cy, x1 - 8, cy + h * 0.6, x0 + o.len * 0.45, cy + h, x0 + o.len * 0.15, cy + h * 0.9);
  // Tail fin, forked.
  fill(c, poly(x1 - 4, cy, x1 + 9, cy - h * 0.9 - 3, x1 + 6, cy, x1 + 9, cy + h * 0.9 + 3), o.fin);
  // Fins on the back.
  if (o.dorsal === "aft") fill(c, poly(x1 - 18, cy - h * 0.7, x1 - 12, cy - h - 6, x1 - 6, cy - h * 0.5), o.fin);
  else if (o.dorsal === "spiny") {
    fill(c, poly(x0 + o.len * 0.3, cy - h * 0.95, x0 + o.len * 0.4, cy - h - 8, x0 + o.len * 0.75, cy - h - 6, x1 - 8, cy - h * 0.5), o.fin);
    for (let i = 0; i < 5; i++) stroke(c, tone(o.fin, -0.4), 1, x0 + o.len * (0.35 + i * 0.08), cy - h, x0 + o.len * (0.37 + i * 0.08), cy - h - 7);
  } else if (o.dorsal === "two") {
    fill(c, poly(x0 + o.len * 0.3, cy - h * 0.9, x0 + o.len * 0.38, cy - h - 7, x0 + o.len * 0.5, cy - h * 0.95), o.fin);
    fill(c, poly(x0 + o.len * 0.52, cy - h * 0.95, x0 + o.len * 0.58, cy - h - 6, x0 + o.len * 0.75, cy - h * 0.7), o.fin);
  } else fill(c, poly(x0 + o.len * 0.4, cy - h * 0.9, x0 + o.len * 0.5, cy - h - 5, x0 + o.len * 0.62, cy - h * 0.8), o.fin);
  fill(c, poly(x0 + o.len * 0.45, cy + h * 0.9, x0 + o.len * 0.52, cy + h + 5, x0 + o.len * 0.6, cy + h * 0.8), o.fin);
  fill(c, body, o.side);
  within(c, body, () => {
    fill(c, ell(50, cy - h - 2, o.len * 0.6, h * 0.75), o.back);
    fill(c, ell(50, cy + h + 2, o.len * 0.55, h * 0.6), o.belly);
    if (o.marks === "stripe") stroke(c, tone(o.back, -0.3), Math.max(2, h * 0.3), x0 + 6, cy, x1, cy);
    if (o.marks === "bars") for (let x = x0 + o.len * 0.3; x < x1 - 6; x += 6) stroke(c, tone(o.back, -0.25), 2.6, x, cy - h, x - 1, cy + h * 0.5);
    if (o.marks === "blotch") for (let x = x0 + o.len * 0.25; x < x1 - 4; x += 5) fill(c, ell(x, cy + ((x * 7) % 3) - 1, 3, 2.4), tone(o.back, -0.35));
    if (o.marks === "beans") for (let i = 0; i < 18; i++) fill(c, ell(x0 + 10 + ((i * 23) % (o.len - 16)), cy - h * 0.6 + ((i * 7) % (h * 1.4)), 2.2, 1.2), "#e8eab0");
  });
  // Head: an eye, the mouth line, the gill cover.
  const ex = x0 + (o.snout === "duck" ? 11 : o.len * 0.14);
  eye(c, ex, cy - h * 0.25, Math.max(1.6, h * 0.22), "#111");
  fill(c, ell(ex - 0.6, cy - h * 0.3, Math.max(0.6, h * 0.08), Math.max(0.6, h * 0.08)), "#ffffff");
  stroke(c, tone(o.side, -0.4), 1.2, x0 + o.len * 0.2, cy - h * 0.5, x0 + o.len * 0.24, cy, x0 + o.len * 0.2, cy + h * 0.5);
  if (o.ear) fill(c, ell(x0 + o.len * 0.22, cy - h * 0.15, 2.6, 2.2), "#1a2030");
  if (o.snout === "big") stroke(c, tone(o.side, -0.5), 1.6, x0 + 1, cy + 1, x0 + o.len * 0.16, cy + h * 0.15);
  if (o.snout === "duck") stroke(c, tone(o.side, -0.5), 1, x0 + 1, cy + 1.2, x0 + 9, cy + 1.6);
};

const tadpole: Painter = (c) => {
  stroke(c, "#3a3a32", 3, 46, 60, 62, 56, 78, 62);
  stroke(c, "#3a3a32", 1.6, 78, 62, 88, 58);
  fill(c, ell(38, 60, 11, 9), "#2a2a26");
  fill(c, ell(36, 64, 7, 4), "#4a4a40");
  eye(c, 32, 57, 1.8, "#d8d0a0");
};

const waterFlea: Painter = (c) => {
  // Daphnia: a see-through shell, a dark eye, branched antennae, a green gut.
  fill(c, blob(36, 46, 52, 40, 66, 50, 66, 68, 58, 80, 46, 78, 38, 66), "#c8e0d8");
  stroke(c, "#4a8a3a", 2.4, 44, 52, 56, 60, 52, 74);
  fill(c, ell(36, 46, 5, 5), "#c8e0d8");
  eye(c, 34, 45, 2.6);
  stroke(c, "#6a8a80", 1.8, 38, 50, 24, 40, 14, 44);
  stroke(c, "#6a8a80", 1.8, 24, 40, 20, 30);
  stroke(c, "#6a8a80", 1.4, 58, 80, 64, 86);
};

const nymph = (o: { col: string; tails: number; wide?: boolean }): Painter => (c) => {
  const D = tone(o.col, -0.3);
  for (let i = 0; i < 3; i++) stroke(c, D, 1.6, 40 + i * 9, 62, 34 + i * 10, 72);
  for (let i = 0; i < o.tails; i++) stroke(c, D, 1.4, 80, 60, 92, 54 + i * 6);
  fill(c, blob(30, 58, 40, 52, 60, 54, o.wide ? 82 : 78, o.wide ? 58 : 58, o.wide ? 82 : 78, 62, 60, 66, 40, 66), o.col);
  within(c, blob(30, 58, 40, 52, 60, 54, 82, 58, 82, 62, 60, 66, 40, 66), () => {
    for (let x = 52; x < 82; x += 5) stroke(c, D, 1, x, 52, x, 66);
  });
  fill(c, ell(28, 59, 7, 6), o.col);
  eye(c, 24, 56, 2.2, "#2a2a1a");
  stroke(c, D, 1.2, 24, 54, 16, 48);
  for (let i = 0; i < 3; i++) stroke(c, D, 1.6, 42 + i * 9, 58, 46 + i * 10, 70);
};

const mosquitoLarva: Painter = (c) => {
  // Hanging head-down below the surface, breathing through its tail tube.
  stroke(c, "#5a5040", 3.2, 52, 22, 54, 40, 50, 60);
  for (let y = 28; y < 58; y += 6) {
    stroke(c, "#8a8070", 0.9, 46, y, 58, y);
  }
  stroke(c, "#5a5040", 1.6, 52, 22, 60, 14);
  fill(c, ell(49, 66, 5.5, 5), "#3a3428");
  eye(c, 47, 67, 1.4, "#111");
  stroke(c, "#8ac0e0", 1, 20, 12, 80, 12);
};

const heron: Painter = (c) => {
  const G = "#8a96a4";
  const D = "#4a5260";
  // Long legs, a hunched body, an S-shaped neck and a dagger bill.
  stroke(c, "#b8902a", 2.4, 58, 60, 56, 89);
  stroke(c, "#b8902a", 2.4, 62, 60, 66, 89);
  stroke(c, "#b8902a", 1.6, 52, 89, 60, 89);
  stroke(c, "#b8902a", 1.6, 62, 89, 70, 89);
  fill(c, blob(46, 44, 60, 36, 76, 42, 86, 58, 74, 62, 56, 62, 46, 54), G);
  fill(c, blob(58, 40, 74, 42, 84, 56, 70, 52), D);
  fill(c, limb(48, 46, 40, 34, 7, 5), "#d8dce2");
  fill(c, limb(40, 34, 44, 22, 5, 5), "#d8dce2");
  fill(c, ell(42, 20, 5, 4.4), "#e8ecf0");
  stroke(c, "#1a1a20", 1.8, 44, 17, 54, 16);
  fill(c, poly(38, 18.5, 38, 22, 20, 21), "#e0b040");
  eye(c, 41, 19, 1.2);
  stroke(c, "#4a5260", 1.4, 42, 30, 44, 40);
};

// --- Penguins, seals, whales --------------------------------------------------------------------

const penguin: Painter = (c) => {
  // An emperor penguin standing: black back, white front, gold at the neck.
  fill(c, ell(54, 89, 13, 3), "#e0a030");
  fill(c, blob(46, 20, 58, 18, 66, 34, 70, 60, 66, 82, 54, 90, 42, 86, 36, 64, 40, 36), "#1e2228");
  fill(c, blob(44, 34, 52, 32, 56, 46, 56, 70, 52, 86, 42, 82, 38, 62, 40, 44), "#f6f4ee");
  fill(c, ell(48, 33, 5, 5), "#f2b23a");
  fill(c, blob(44, 38, 50, 36, 52, 44, 48, 48, 44, 44), "#f8dc8a");
  fill(c, limb(62, 40, 68, 66, 7, 4), "#151820");
  fill(c, poly(38, 24, 26, 28, 38, 28), "#1e2228");
  stroke(c, "#e07a3a", 1.4, 30, 27, 38, 27);
  eye(c, 44, 23, 1.4, "#ccc");
};

const leopardSeal: Painter = (c) => {
  const B = "#7a828c";
  const body = blob(14, 60, 24, 50, 46, 50, 70, 58, 86, 70, 94, 78, 86, 84, 60, 84, 34, 80, 18, 72);
  fill(c, poly(86, 78, 98, 70, 96, 86), tone(B, -0.2));
  fill(c, body, B);
  within(c, body, () => {
    fill(c, ell(54, 86, 40, 8), "#c8ccd0");
    for (let i = 0; i < 16; i++) fill(c, ell(24 + ((i * 31) % 62), 60 + ((i * 13) % 18), 1.8, 1.4), "#3a3e46");
  });
  fill(c, ell(40, 82, 9, 4, 0.3), tone(B, -0.15));
  // A long, almost reptile-like head, mouth open.
  fill(c, blob(4, 60, 10, 52, 22, 50, 28, 60, 20, 66, 8, 66), B);
  stroke(c, "#8a2a2a", 1.6, 6, 62, 20, 62);
  eye(c, 14, 55, 1.6);
};

const orca: Painter = (c) => {
  const K = "#14161c";
  const body = blob(8, 58, 20, 48, 46, 46, 72, 52, 88, 60, 72, 66, 44, 70, 18, 68);
  fill(c, poly(86, 58, 98, 48, 94, 60, 98, 70), K);
  fill(c, poly(44, 48, 50, 22, 56, 50), K);
  fill(c, body, K);
  within(c, body, () => {
    fill(c, ell(36, 72, 28, 7), "#f4f6f8");
    fill(c, ell(66, 66, 12, 4), "#f4f6f8");
    fill(c, ell(28, 54, 6, 2.6, -0.2), "#f4f6f8");
    fill(c, ell(58, 52, 8, 3), "#5a606a");
  });
  fill(c, ell(36, 70, 8, 4, 0.5), K);
  eye(c, 22, 57, 1.2, "#444");
};

// --- Lizards and dinosaurs ----------------------------------------------------------------------

const komodo = (big = false): Painter => (c) => {
  const B = big ? "#6a6450" : "#7a7058";
  const D = tone(B, -0.3);
  // Low and heavy: sprawled legs, a long thick tail, a big head with a forked tongue.
  fill(c, limb(36, 68, 30, 84, 6, 5), D);
  fill(c, limb(62, 68, 70, 84, 6, 5), D);
  const body = join(blob(24, 64, 34, 56, 56, 54, 70, 58, 92, 74, 98, 82, 80, 78, 64, 76, 40, 76, 26, 72), ell(18, 66, 11, 7));
  fill(c, body, B);
  within(c, body, () => {
    for (let i = 0; i < 26; i++) fill(c, ell(22 + ((i * 29) % 70), 58 + ((i * 11) % 18), 1.4, 1.2), tone(B, 0.2));
    fill(c, ell(50, 80, 36, 5), tone(B, 0.25));
  });
  fill(c, limb(30, 70, 22, 86, 6, 5), B);
  fill(c, limb(58, 72, 52, 87, 6, 5), B);
  for (const x of [20, 50]) stroke(c, "#3a3428", 1.2, x - 2, 87, x - 6, 89);
  fill(c, limb(20, 64, 6, 68, 10, 7), B);
  eye(c, 16, 62, 1.4, "#c8a040");
  stroke(c, "#e8c430", 1.2, 4, 69, -2, 67);
  stroke(c, "#e8c430", 1.2, 4, 69, -2, 72);
  stroke(c, D, 1.2, 6, 69, 16, 69);
};

const raptor: Painter = (c) => {
  // Deinonychus: feathered, with a stiff tail, a sickle claw and feathered arms.
  const B = "#8a5a3a";
  const D = "#4a2e1e";
  stroke(c, B, 4, 56, 56, 92, 48);
  fill(c, poly(70, 50, 96, 44, 92, 52), D);
  fill(c, join(limb(58, 60, 66, 74, 8, 6), limb(66, 74, 60, 89, 5, 4)), tone(B, -0.25));
  fill(c, blob(34, 48, 46, 42, 60, 46, 66, 56, 56, 64, 42, 62, 34, 56), B);
  within(c, blob(34, 48, 46, 42, 60, 46, 66, 56, 56, 64, 42, 62, 34, 56), () => {
    for (let x = 40; x < 66; x += 5) stroke(c, D, 1.6, x, 42, x - 3, 52);
  });
  fill(c, join(limb(50, 58, 54, 74, 8, 6), limb(54, 74, 48, 89, 5, 4)), B);
  stroke(c, "#e8e0d0", 1.6, 48, 86, 44, 82);
  // Neck, head and jaws.
  fill(c, limb(38, 48, 28, 32, 7, 6), B);
  fill(c, blob(18, 28, 30, 26, 34, 32, 30, 36, 16, 38, 10, 34), B);
  stroke(c, "#f4eee0", 1, 12, 35, 26, 35);
  eye(c, 25, 30, 1.4, "#e8c030");
  // A feathered arm, folded like a wing.
  fill(c, blob(36, 50, 44, 52, 46, 62, 40, 66, 34, 60), D);
  stroke(c, "#e8e0d0", 1.2, 36, 62, 32, 66);
};

const trex: Painter = (c) => {
  const B = "#5a6a3a";
  const D = tone(B, -0.3);
  stroke(c, B, 8, 60, 50, 94, 60);
  fill(c, join(limb(60, 56, 70, 72, 12, 8), limb(70, 72, 62, 89, 7, 6)), D);
  fill(c, blob(30, 44, 48, 36, 66, 42, 72, 54, 60, 64, 42, 64, 30, 56), B);
  fill(c, join(limb(50, 56, 58, 72, 12, 8), limb(58, 72, 50, 89, 7, 6)), B);
  fill(c, ell(50, 89, 5, 2), D);
  // The huge head and tiny arms.
  fill(c, blob(4, 34, 10, 22, 28, 20, 38, 30, 34, 42, 18, 44, 6, 42), B);
  fill(c, poly(6, 38, 30, 38, 30, 44, 8, 44), "#3a1a1a");
  for (let x = 8; x < 28; x += 4) fill(c, poly(x, 38, x + 2, 38, x + 1, 41), "#f4eee0");
  eye(c, 24, 27, 1.6, "#e8a030");
  stroke(c, B, 3, 36, 50, 30, 56, 28, 54);
  within(c, blob(30, 44, 48, 36, 66, 42, 72, 54, 60, 64, 42, 64, 30, 56), () => fill(c, ell(48, 66, 22, 8), tone(B, 0.25)));
};

const triceratops: Painter = (c) => {
  const B = "#7a8a5a";
  const D = tone(B, -0.3);
  const L: Legs = { front: 34, back: 66, top: 62, w: 9, end: "paw", endCol: D, spread: 5 };
  legs(c, L, B, D, "far");
  fill(c, poly(76, 56, 98, 66, 78, 70), B);
  const body = blob(30, 56, 42, 42, 60, 40, 76, 48, 82, 60, 74, 72, 50, 74, 32, 70);
  fill(c, body, B);
  legs(c, L, B, B, "near");
  within(c, body, () => fill(c, ell(54, 76, 28, 7), tone(B, 0.25)));
  // The frill, then the head with its beak and three horns.
  fill(c, blob(26, 30, 36, 26, 44, 40, 40, 58, 30, 62, 24, 50), "#c86a3a");
  within(c, blob(26, 30, 36, 26, 44, 40, 40, 58, 30, 62, 24, 50), () => {
    for (let i = 0; i < 5; i++) fill(c, ell(38 + (i % 2) * 2, 32 + i * 6, 2, 2), "#f2d08a");
  });
  fill(c, blob(8, 52, 14, 44, 28, 42, 34, 52, 28, 62, 14, 62), B);
  fill(c, poly(4, 56, 10, 50, 12, 60), "#4a4030");
  fill(c, poly(10, 48, 4, 40, 13, 46), "#f0e6cc");
  fill(c, poly(20, 44, 10, 26, 24, 42), "#f0e6cc");
  fill(c, poly(26, 44, 20, 26, 29, 42), "#f0e6cc");
  eye(c, 22, 50, 1.6);
};

const protoceratops: Painter = (c) => {
  const B = "#b8a070";
  const D = tone(B, -0.3);
  const L: Legs = { front: 34, back: 62, top: 66, w: 7, end: "paw", endCol: D, spread: 4 };
  legs(c, L, B, D, "far");
  fill(c, poly(72, 64, 96, 66, 74, 74), B);
  fill(c, blob(30, 62, 42, 52, 58, 50, 74, 58, 76, 70, 62, 78, 42, 78, 30, 74), B);
  legs(c, L, B, B, "near");
  fill(c, blob(28, 44, 36, 40, 42, 52, 38, 64, 30, 66, 26, 56), "#a87850");
  fill(c, blob(10, 60, 16, 52, 28, 50, 34, 58, 28, 68, 14, 68), B);
  fill(c, poly(6, 62, 12, 56, 13, 66), "#4a4030");
  eye(c, 22, 57, 1.6);
};

const tenontosaurus: Painter = (c) => {
  const B = "#8a7a5a";
  const D = tone(B, -0.3);
  stroke(c, B, 7, 66, 58, 98, 66);
  fill(c, join(limb(64, 64, 70, 76, 10, 7), limb(70, 76, 64, 89, 6, 5)), D);
  fill(c, blob(26, 56, 40, 48, 60, 50, 72, 58, 66, 70, 44, 72, 30, 66), B);
  fill(c, join(limb(54, 64, 60, 76, 10, 7), limb(60, 76, 54, 89, 6, 5)), B);
  fill(c, limb(32, 64, 28, 89, 5, 4), B);
  fill(c, limb(30, 58, 16, 46, 7, 6), B);
  fill(c, blob(4, 46, 8, 40, 18, 40, 22, 46, 16, 50, 6, 50), B);
  eye(c, 14, 44, 1.4);
  within(c, blob(26, 56, 40, 48, 60, 50, 72, 58, 66, 70, 44, 72, 30, 66), () => {
    for (let x = 34; x < 70; x += 6) stroke(c, D, 1.4, x, 50, x - 2, 58);
  });
};

const pterosaur = (o: { col: string; crest: boolean; standing?: boolean }): Painter => (c) => {
  const W = tone(o.col, -0.15);
  if (o.standing) {
    // Quetzalcoatlus walking on all fours with wings folded: as tall as a giraffe.
    fill(c, limb(58, 62, 66, 89, 4, 3), tone(o.col, -0.3));
    fill(c, limb(44, 62, 40, 89, 4, 3), tone(o.col, -0.3));
    fill(c, blob(40, 56, 54, 50, 66, 56, 62, 66, 46, 66), o.col);
    fill(c, limb(62, 62, 70, 89, 5, 3), o.col);
    fill(c, limb(48, 60, 50, 89, 5, 3), W);
    fill(c, limb(44, 54, 30, 20, 5, 4), o.col);
    fill(c, blob(30, 12, 36, 18, 30, 24, 24, 22), o.col);
    fill(c, poly(26, 18, 4, 30, 28, 22), "#d8c090");
    fill(c, poly(34, 14, 40, 6, 36, 18), "#d84a3a");
    eye(c, 30, 17, 1.2);
    return;
  }
  // Flying, seen from the side: wide skin wings, a long beak and a crest behind.
  fill(c, poly(44, 44, 20, 20, 8, 30, 40, 52), W);
  fill(c, poly(52, 46, 74, 14, 96, 30, 60, 54), o.col);
  stroke(c, tone(o.col, -0.4), 1.4, 52, 46, 74, 14);
  fill(c, blob(38, 46, 50, 42, 62, 48, 58, 54, 44, 54), tone(o.col, 0.15));
  fill(c, ell(34, 44, 5, 4.4), o.col);
  fill(c, poly(32, 42, 6, 50, 32, 47), "#e0c080");
  if (o.crest) fill(c, poly(36, 41, 54, 34, 38, 45), "#d86a3a");
  eye(c, 33, 43, 1.2);
  stroke(c, tone(o.col, -0.4), 1.2, 52, 54, 56, 62);
};

const mosasaur: Painter = (c) => {
  const B = "#3e5a6a";
  const body = blob(6, 54, 18, 46, 42, 46, 66, 52, 86, 58, 96, 52, 92, 64, 66, 64, 40, 64, 16, 62);
  fill(c, poly(88, 56, 98, 42, 96, 60, 98, 72), tone(B, -0.2));
  fill(c, ell(40, 68, 9, 4, 0.5), tone(B, -0.2));
  fill(c, ell(70, 66, 7, 3, 0.4), tone(B, -0.2));
  fill(c, body, B);
  within(c, body, () => fill(c, ell(44, 66, 34, 6), "#c8d4d0"));
  stroke(c, "#2a1a1a", 1.6, 6, 55, 22, 56);
  for (let x = 8; x < 22; x += 3) fill(c, poly(x, 55, x + 1.5, 55, x + 0.8, 57.5), "#f4eee0");
  eye(c, 20, 50, 1.4, "#e8c030");
};

const mammoth = (calf = false): Painter => (c) => {
  const B = calf ? "#a06a3a" : "#7a4a28";
  const D = tone(B, -0.3);
  const L: Legs = { front: 32, back: 66, top: 58, w: 10, end: "paw", endCol: "#3a2414", spread: 5 };
  legs(c, L, B, D, "far");
  const body = blob(26, 50, 32, 30, 46, 24, 64, 30, 80, 42, 82, 58, 72, 66, 46, 68, 28, 64);
  fill(c, body, B);
  legs(c, L, B, B, "near");
  // Shaggy hair hanging below the belly.
  within(c, join(body, limb(32, 60, 31, 88, 10), limb(66, 60, 66, 88, 10)), () => {
    for (let x = 26; x < 84; x += 3.5) stroke(c, D, 1.4, x, 40, x - 1, 70);
  });
  fill(c, join(ell(22, 36, 12, 13), ell(24, 24, 8, 7)), B);
  fill(c, ell(30, 40, 6, 9), D);
  // Trunk and great curving tusks.
  stroke(c, B, 6, 14, 42, 8, 62, 14, 78);
  if (!calf) {
    stroke(c, "#f2ead0", 3.6, 18, 48, 0, 66, 14, 58);
  }
  eye(c, 17, 34, 1.4);
};

const groundSloth: Painter = (c) => {
  const B = "#8a6e4e";
  // Standing up on its back legs and tail, reaching with huge claws.
  stroke(c, B, 8, 64, 78, 84, 88);
  fill(c, blob(44, 30, 56, 24, 66, 34, 70, 60, 66, 84, 50, 88, 40, 80, 38, 54), B);
  within(c, blob(44, 30, 56, 24, 66, 34, 70, 60, 66, 84, 50, 88, 40, 80, 38, 54), () => {
    for (let x = 40; x < 70; x += 4) stroke(c, tone(B, -0.2), 1.2, x, 30, x - 2, 86);
  });
  fill(c, limb(46, 40, 30, 30, 8, 6), B);
  for (let i = 0; i < 3; i++) stroke(c, "#f0e6cc", 1.6, 28, 28 + i * 2, 20, 26 + i * 4);
  fill(c, ell(46, 22, 8, 7), B);
  fill(c, ell(40, 25, 5, 4), tone(B, 0.2));
  eye(c, 44, 20, 1.4);
  fill(c, limb(48, 82, 44, 89, 7, 6), tone(B, -0.25));
  fill(c, limb(60, 82, 62, 89, 7, 6), tone(B, -0.25));
};

// --- Creatures of myth ------------------------------------------------------------------------------

const griffin: Painter = (c) => {
  const G = "#d8a648";
  const F = "#7a5230";
  const W = "#f4f0e6";
  const L: Legs = { front: 36, back: 70, top: 58, w: 6, end: "paw", spread: 4, hock: true };
  // A wing raised behind.
  fill(c, poly(46, 44, 54, 6, 66, 10, 78, 4, 82, 16, 92, 16, 80, 34, 66, 46), tone(F, -0.2));
  legs(c, L, G, tone(G, -0.3), "far");
  stroke(c, G, 3, 82, 52, 94, 60, 92, 76);
  fill(c, ell(92, 78, 3, 4), F);
  fill(c, blob(34, 46, 46, 40, 66, 42, 80, 46, 84, 56, 78, 64, 56, 66, 40, 64, 32, 58), G);
  // Eagle half: feathered chest and front legs with talons, white head, hooked beak.
  fill(c, blob(26, 40, 36, 34, 46, 42, 48, 58, 40, 66, 30, 62, 26, 52), F);
  fill(c, limb(70, 58, 74, 76, 9, 6), G);
  fill(c, limb(36, 60, 34, 88, 5, 4), "#e0b040");
  for (const d of [-3, 0, 3]) stroke(c, "#3a2a1a", 1.2, 34, 88, 30 + d, 90);
  fill(c, poly(44, 42, 58, 14, 70, 18, 64, 34, 56, 46), F);
  for (const [x, y] of [
    [58, 18],
    [64, 22],
    [66, 30],
  ])
    stroke(c, tone(F, -0.4), 1.4, 50, 42, x, y);
  fill(c, ell(24, 32, 9, 8), W);
  fill(c, poly(17, 30, 8, 34, 12, 40, 18, 36), "#e8b030");
  eye(c, 22, 30, 1.4);
};

const phoenix: Painter = (c) => {
  // A bird of fire: flame wings, a long streaming tail, a crest.
  const R = "#e0402a";
  const O = "#f28a2a";
  const Y = "#f8d84a";
  for (let i = 0; i < 4; i++) stroke(c, [R, O, Y, O][i], 3, 56, 56, 74 + i * 3, 74 + i * 3, 92, 64 + i * 7);
  fill(c, poly(44, 48, 50, 14, 62, 6, 64, 18, 76, 10, 72, 30, 60, 50), R);
  fill(c, poly(48, 44, 54, 18, 62, 12, 60, 28, 68, 20, 64, 36, 56, 48), O);
  fill(c, blob(30, 50, 42, 42, 58, 48, 62, 58, 50, 64, 36, 60), O);
  fill(c, ell(28, 40, 7, 6.5), R);
  fill(c, poly(22, 39, 14, 43, 22, 44), Y);
  for (let i = 0; i < 3; i++) stroke(c, [Y, O, R][i], 1.8, 30, 35, 32 + i * 4, 24 - i * 2);
  eye(c, 26, 39, 1.3);
  stroke(c, "#a83020", 1.4, 44, 62, 42, 72);
};

const pixie: Painter = (c) => {
  // A tiny winged fairy with a glow.
  fill(c, blob(52, 40, 68, 20, 80, 26, 70, 44), "#bfe8f8");
  fill(c, blob(52, 46, 72, 48, 76, 62, 62, 60), "#d8c8f8");
  fill(c, blob(50, 40, 64, 30, 70, 36, 60, 46), "#e0f4fc");
  fill(c, poly(42, 46, 54, 46, 58, 70, 38, 70), "#6ac06a");
  fill(c, ell(48, 38, 6, 6.5), "#f4d0b0");
  fill(c, blob(42, 36, 44, 30, 52, 30, 56, 36, 54, 34, 44, 38), "#e8a8d0");
  eye(c, 45, 38, 1);
  stroke(c, "#f4d0b0", 2, 44, 70, 42, 80);
  stroke(c, "#f4d0b0", 2, 52, 70, 54, 80);
  stroke(c, "#a86a3a", 1.2, 40, 50, 30, 44);
  fill(c, ell(29, 43, 2, 2), "#fff8b0");
};

const kraken = (giant = false): Painter => (c) => {
  // A giant squid: long mantle with fins, big eye, arms curling.
  const R = giant ? "#c86a5a" : "#a83a4a";
  const D = tone(R, -0.3);
  for (let i = 0; i < 6; i++) {
    const y = 48 + i * 5;
    stroke(c, i % 2 ? D : R, 3.4, 34, y, 18, y + (i - 2.5) * 6, 6 + (i % 3) * 3, y + (i % 2 ? 14 : -8));
  }
  stroke(c, R, 2.4, 34, 58, 10, 80, 20, 92);
  stroke(c, R, 2.4, 34, 54, 6, 40, 16, 24);
  fill(c, blob(32, 46, 50, 38, 80, 42, 94, 54, 80, 66, 50, 70, 32, 62), R);
  fill(c, poly(84, 44, 98, 38, 92, 56), D);
  fill(c, poly(84, 64, 98, 70, 92, 54), D);
  within(c, blob(32, 46, 50, 38, 80, 42, 94, 54, 80, 66, 50, 70, 32, 62), () => {
    for (let i = 0; i < 10; i++) fill(c, ell(46 + ((i * 17) % 40), 46 + ((i * 7) % 18), 1.8, 1.4), D);
  });
  fill(c, ell(40, 52, 5, 5), "#f4e8c0");
  eye(c, 39, 52, 2.6);
};

const dragon: Painter = (c) => {
  const G = "#3a8a4a";
  const D = tone(G, -0.3);
  const L: Legs = { front: 36, back: 66, top: 60, w: 7, end: "paw", endCol: "#2a2a20", spread: 4, hock: true };
  fill(c, poly(46, 46, 52, 8, 62, 18, 70, 6, 76, 20, 86, 16, 78, 36, 62, 48), tone(G, -0.2));
  legs(c, L, G, D, "far");
  stroke(c, G, 5, 76, 56, 92, 70, 84, 84);
  fill(c, poly(80, 82, 90, 80, 86, 90), "#c84a3a");
  const body = blob(32, 52, 44, 44, 62, 44, 76, 50, 80, 60, 70, 68, 48, 68, 34, 64);
  fill(c, body, G);
  within(c, body, () => {
    fill(c, ell(54, 70, 24, 7), "#d8c87a");
    for (let x = 36; x < 76; x += 5) stroke(c, tone("#d8c87a", -0.2), 1, x, 63, x, 70);
  });
  legs(c, L, G, G, "near");
  // Spines down the back.
  for (let x = 30; x < 80; x += 6) fill(c, poly(x, 44 + (x > 60 ? (x - 60) / 4 : 0), x + 3, 38 + (x > 60 ? (x - 60) / 4 : 0), x + 6, 45 + (x > 60 ? (x - 60) / 4 : 0)), "#c84a3a");
  fill(c, poly(50, 46, 58, 14, 68, 22, 74, 12, 76, 28, 66, 44), tone(G, 0.12));
  stroke(c, D, 1.4, 54, 44, 58, 14);
  stroke(c, D, 1.4, 58, 44, 74, 12);
  fill(c, limb(36, 54, 24, 36, 10, 8), G);
  fill(c, blob(8, 34, 14, 28, 26, 28, 30, 34, 24, 40, 10, 40), G);
  fill(c, poly(22, 28, 26, 16, 28, 29), "#e8dcc0");
  stroke(c, "#f28a2a", 2.4, 8, 38, 0, 44);
  eye(c, 20, 32, 1.4, "#f2c030");
};

const hydra: Painter = (c) => {
  const G = "#4a7a5a";
  const D = tone(G, -0.3);
  // One heavy body, five snake necks.
  fill(c, blob(40, 66, 52, 58, 72, 60, 86, 70, 80, 84, 56, 88, 40, 84), G);
  stroke(c, G, 5, 80, 80, 96, 86, 94, 72);
  const heads: [number, number, number, number][] = [
    [46, 62, 14, 30],
    [52, 60, 26, 14],
    [58, 60, 44, 8],
    [62, 60, 62, 14],
    [44, 66, 8, 50],
  ];
  for (const [x, y, hx, hy] of heads) {
    stroke(c, G, 5, x, y, (x + hx) / 2 + 6, (y + hy) / 2, hx, hy);
    fill(c, ell(hx - 1, hy, 5, 4), G);
    eye(c, hx - 2, hy - 1, 1, "#f2c030");
    stroke(c, "#c84a3a", 1, hx - 6, hy + 1, hx - 9, hy + 2);
  }
  within(c, blob(40, 66, 52, 58, 72, 60, 86, 70, 80, 84, 56, 88, 40, 84), () => fill(c, ell(60, 88, 24, 6), tone(G, 0.3)));
  fill(c, limb(50, 82, 48, 90, 6, 5), D);
  fill(c, limb(72, 82, 74, 90, 6, 5), D);
};

const seaSerpent: Painter = (c) => {
  // Leviathan: coils rising out of the waves.
  const B = "#2e5a7a";
  const D = tone(B, -0.3);
  fill(c, blob(0, 84, 12, 79, 24, 83, 36, 79, 48, 83, 60, 79, 72, 83, 84, 79, 98, 83, 98, 94, 0, 94), "#3a7ab8");
  for (const [x, w] of [
    [44, 14],
    [70, 12],
  ]) {
    fill(c, blob(x - w, 82, x - w * 0.8, 64, x, 56, x + w * 0.8, 64, x + w, 82, x + w * 0.5, 82, x, 66, x - w * 0.5, 82), B);
    fill(c, poly(x - 3, 58, x, 48, x + 3, 58), "#c84a3a");
  }
  fill(c, limb(24, 82, 18, 46, 10, 8), B);
  fill(c, blob(4, 40, 10, 32, 24, 32, 28, 40, 22, 48, 8, 48), B);
  fill(c, poly(18, 34, 26, 20, 26, 36), "#c84a3a");
  fill(c, poly(4, 44, 22, 46, 6, 50), "#2a1a1a");
  eye(c, 18, 38, 1.6, "#f2e040");
  stroke(c, D, 1.2, 20, 60, 26, 60);
  stroke(c, "#e8f4fc", 1.6, 6, 80, 16, 78, 26, 80);
  stroke(c, "#e8f4fc", 1.6, 60, 80, 70, 78, 80, 80);
};

const basilisk: Painter = (c) => {
  const G = "#6a8a2a";
  // A serpent king with a crown-shaped crest.
  stroke(c, G, 7, 90, 84, 60, 88, 50, 74);
  stroke(c, G, 7, 50, 74, 40, 58, 50, 46);
  fill(c, blob(34, 34, 46, 30, 56, 36, 52, 46, 40, 46, 30, 42), G);
  for (const x of [38, 44, 50]) fill(c, poly(x - 2.5, 32, x, 22, x + 2.5, 32), "#e8c030");
  fill(c, poly(30, 40, 22, 42, 30, 44), "#c84a3a");
  eye(c, 38, 37, 1.6, "#f2f060");
  within(c, ell(70, 86, 24, 4), () => fill(c, ell(70, 88, 24, 2), tone(G, 0.3)));
};

const frostGiant: Painter = (c) => {
  const S = "#9ec8e0";
  const D = tone(S, -0.3);
  const H = "#f4fbff";
  fill(c, limb(42, 64, 40, 89, 9, 8), D);
  fill(c, limb(56, 64, 60, 89, 9, 8), S);
  fill(c, blob(36, 34, 50, 28, 64, 34, 66, 52, 62, 68, 38, 68, 34, 52), "#5a6e8a");
  fill(c, limb(38, 36, 26, 60, 8, 7), S);
  fill(c, limb(64, 36, 74, 58, 8, 7), D);
  stroke(c, "#8a6a4a", 3, 74, 30, 76, 86);
  fill(c, ell(50, 20, 10, 10), S);
  fill(c, blob(40, 22, 44, 30, 50, 40, 56, 30, 60, 22, 56, 28, 50, 30, 44, 28), H);
  fill(c, blob(40, 16, 44, 8, 56, 8, 60, 16, 54, 12, 46, 12), H);
  eye(c, 46, 18, 1.4, "#1a3a5a");
  eye(c, 54, 18, 1.4, "#1a3a5a");
};

const goblin: Painter = (c) => {
  const G = "#7aa84a";
  const D = tone(G, -0.3);
  fill(c, limb(44, 70, 42, 89, 5, 5), D);
  fill(c, limb(54, 70, 56, 89, 5, 5), G);
  fill(c, blob(40, 52, 50, 48, 60, 52, 60, 72, 40, 72), "#6a4a2a");
  fill(c, limb(42, 56, 30, 64, 5, 4), G);
  stroke(c, "#5a3a1e", 4, 28, 70, 32, 50);
  fill(c, ell(32, 50, 4, 4), "#5a3a1e");
  fill(c, ell(50, 40, 10, 9), G);
  fill(c, poly(40, 38, 26, 30, 40, 44), G);
  fill(c, poly(60, 38, 72, 30, 60, 44), G);
  fill(c, poly(42, 42, 36, 46, 44, 46), D);
  eye(c, 46, 38, 1.6, "#f2e030");
  eye(c, 54, 38, 1.6, "#f2e030");
  stroke(c, "#2a1a10", 1.2, 46, 46, 54, 46);
};

const roc: Painter = (c) => {
  // A bird so big it carries off elephants.
  const B = "#6a4a2a";
  fill(c, poly(40, 44, 20, 8, 10, 20, 34, 52), tone(B, -0.2));
  fill(c, poly(50, 44, 72, 4, 98, 18, 62, 52), B);
  for (const [x, y] of [
    [80, 10],
    [90, 16],
    [72, 6],
  ])
    stroke(c, tone(B, -0.4), 1.2, 56, 48, x, y);
  fill(c, blob(34, 46, 48, 40, 64, 46, 70, 56, 56, 62, 38, 58), B);
  fill(c, poly(68, 52, 90, 56, 70, 60), tone(B, -0.2));
  fill(c, ell(30, 42, 7, 6.5), "#e8dcc0");
  fill(c, poly(24, 40, 16, 44, 20, 48, 26, 46), "#e8b030");
  eye(c, 28, 40, 1.3);
  stroke(c, "#e8b030", 2, 48, 60, 46, 70);
  stroke(c, "#3a2a1a", 1.2, 46, 70, 42, 72);
};

const manticore: Painter = bigCat({ col: "#c8743a", belly: "#e8b07a", coat: "plain", mane: "#8a3a1a", tail: "long", wings: "#6a3a3a", sting: "#5a3a2a" });

// --- Who's drawn with which -----------------------------------------------------------------------

const lion = bigCat({ col: "#d8a656", belly: "#f0d8a6", coat: "plain", mane: "#9a5a22" });
const wolf = canine({ col: "#8a8a8e", belly: "#d8d8d4", back: "#5a5a60" });

export const CRITTERS: Record<string, Painter> = {
  zebra,
  lion,
  cheetah: bigCat({ col: "#e0b868", belly: "#f4e6c4", coat: "spots", slim: true, tear: true }),
  cougar: bigCat({ col: "#c89a6a", belly: "#efe0c8", coat: "plain" }),
  jaguar: bigCat({ col: "#e0a848", belly: "#f4e2c0", coat: "rosettes" }),
  leopard: bigCat({ col: "#e4b860", belly: "#f6e8c8", coat: "rosettes", slim: true }),
  smilodon: bigCat({ col: "#c8a070", belly: "#eedcbc", coat: "plain", sabre: true, tail: "bob" }),
  manticore,
  wolf,
  arcticWolf: canine({ col: "#e8e8e6", belly: "#ffffff", back: "#c8c8cc" }),
  direWolf: canine({ col: "#5a5658", belly: "#9a9490", back: "#3a3638" }),
  coyote: canine({ col: "#b8986e", belly: "#ece0cc", back: "#7a6a58" }),
  dingo: canine({ col: "#d89a52", belly: "#f6e8d0" }),
  jackal: canine({ col: "#c89a5a", belly: "#f0e0c4", back: "#3a3430" }),
  hyena: canine({ col: "#b8a070", belly: "#d8c8a0", hyena: true, spots: "#3a2e22" }),
  arcticFox: canine({ col: "#f2f2f0", belly: "#ffffff", fox: true }),
  kitFox: canine({ col: "#c8a878", belly: "#f4ead8", fox: true }),
  grizzly: bear({ col: "#7a5434", hump: true }),
  polarBear: bear({ col: "#f2eee0" }),
  shortFacedBear: bear({ col: "#5a3a24", tall: true }),
  boar: boar({ col: "#5a4a40", tusks: true, mane: "#3a2e28" }),
  warthog: boar({ col: "#7a7068", tusks: true, warts: true, mane: "#4a3a30" }),
  peccary: boar({ col: "#4a4440", collar: "#d8d0c0", mane: "#2a2420" }),
  giantBoar: boar({ col: "#4a3a34", tusks: true, mane: "#2a1e1a", big: true }),
  pika,
  lemming,
  vole,
  kangarooRat,
  marmot,
  capybara,
  meerkat,
  weasel,
  honeyBadger,
  chimp,
  wildebeest,
  gazelle: antelope("#c89a5a", "lyre", "#5a3a22"),
  impala: antelope("#b87a48", "lyre"),
  elk,
  frog: frog({ col: "#5a9a3a", belly: "#e8e0a8", spots: "#3a6a2a" }),
  dartFrog: frog({ col: "#2a7ad8", belly: "#1a3a7a", spots: "#101418", eye: "#101418", toes: "#101418" }),
  treeFrog: frog({ col: "#6ad04a", belly: "#f4f0c8", eye: "#e8302a", toes: "#f2a030" }),
  toad: frog({ col: "#8a7448", belly: "#d8c8a0", warts: true }),
  minnow: fish({ len: 46, depth: 13, back: "#7a8a8a", side: "#c8d0d0", belly: "#eef2f2", fin: "#a8b4b4", marks: "stripe" }),
  bluegill: fish({ len: 44, depth: 32, back: "#3a6a6a", side: "#5a8a7a", belly: "#f0a84a", fin: "#4a6a6a", marks: "bars", dorsal: "spiny", ear: true }),
  bass: fish({ len: 64, depth: 24, back: "#3a5a2a", side: "#7a9a4a", belly: "#ece4b8", fin: "#5a7a3a", marks: "blotch", snout: "big", dorsal: "two" }),
  pike: fish({ len: 84, depth: 15, back: "#2e4a26", side: "#5a7a3a", belly: "#e8e8c0", fin: "#6a5a3a", marks: "beans", snout: "duck", dorsal: "aft" }),
  tadpole,
  waterFlea,
  dragonflyNymph: nymph({ col: "#6a6a3a", tails: 0, wide: true }),
  mayflyNymph: nymph({ col: "#8a7a5a", tails: 3 }),
  mosquitoLarva,
  heron,
  penguin,
  leopardSeal,
  orca,
  komodo: komodo(),
  bigKomodo: komodo(true),
  raptor,
  trex,
  triceratops,
  protoceratops,
  tenontosaurus,
  pteranodon: pterosaur({ col: "#9a8a7a", crest: true }),
  quetzalcoatlus: pterosaur({ col: "#a89888", crest: true, standing: true }),
  mosasaur,
  mammoth: mammoth(),
  mammothCalf: mammoth(true),
  groundSloth,
  unicorn,
  griffin,
  kraken: kraken(),
  giantSquid: kraken(true),
  phoenix,
  pixie,
  dragon,
  hydra,
  seaSerpent,
  basilisk,
  frostGiant,
  goblin,
  centaur,
  roc,
};

/**
 * Which drawing each animal and thing gets, by habitat (an id not listed
 * keeps its emoji). Most of these replace an emoji that's only a face.
 */
export const DRAWS: Partial<Record<HabitatId, Record<string, string>>> = {
  lake: { minnow: "minnow", bluegill: "bluegill", bass: "bass", pike: "pike", tadpole: "tadpole", frog: "frog", heron: "heron", waterflea: "waterFlea", dragonfly: "dragonflyNymph", mayfly: "mayflyNymph", mosquito: "mosquitoLarva" },
  jungle: { dartfrog: "dartFrog", treefrog: "treeFrog", capybara: "capybara", peccary: "peccary", jaguar: "jaguar" },
  mountains: { pika: "pika", cougar: "cougar", grizzly: "grizzly", wolves: "wolf", marmot: "marmot", weasel: "weasel", elk: "elk" },
  plains: { zebra: "zebra", lion: "lion", cheetah: "cheetah", meerkat: "meerkat", warthog: "warthog", jackal: "jackal", hyenas: "hyena", wildebeest: "wildebeest", gazelle: "gazelle", impala: "impala" },
  ice: { fox: "arcticFox", bear: "polarBear", wolf: "arcticWolf", lemming: "lemming", vole: "vole", orca: "orca" },
  desert: { kangaroorat: "kangarooRat", coyote: "coyote", kitfox: "kitFox", puma: "cougar" },
  packs: { wolfpack: "wolf", rivals: "wolf", grizzly: "grizzly", cougar: "cougar", mice: "vole" },
  bugs: { toad: "toad" },
  lostworld: {
    raptors: "raptor",
    trex: "trex",
    triceratops: "triceratops",
    protoceratops: "protoceratops",
    tenontosaurus: "tenontosaurus",
    pteranodon: "pteranodon",
    quetzal: "quetzalcoatlus",
    mosasaur: "mosasaur",
    mammoth: "mammoth",
    calf: "mammothCalf",
    smilodon: "smilodon",
    direwolves: "direWolf",
    bear: "shortFacedBear",
    sloth: "groundSloth",
  },
  rivals: {
    penguins: "penguin",
    komodo: "komodo",
    bigkomodo: "bigKomodo",
    lion: "lion",
    leopard: "leopard",
    dingoes: "dingo",
    polarbear: "polarBear",
    leopardseal: "leopardSeal",
    orca: "orca",
    honeybadger: "honeyBadger",
    chimps: "chimp",
    boar: "boar",
  },
  myth: {
    unicorn: "unicorn",
    griffin: "griffin",
    kraken: "kraken",
    giantsquid: "giantSquid",
    phoenix: "phoenix",
    pixies: "pixie",
    dragon: "dragon",
    manticore: "manticore",
    roc: "roc",
    hydra: "hydra",
    leviathan: "seaSerpent",
    basilisk: "basilisk",
    frostgiant: "frostGiant",
    goblins: "goblin",
    centaur: "centaur",
    boar: "giantBoar",
  },
};

/** The drawing for an animal or thing in a habitat, if it has one (otherwise it's drawn from its emoji). */
export function critterOf(habitat: HabitatId, id: string): string | null {
  const name = DRAWS[habitat]?.[id];
  return name && CRITTERS[name] ? name : null;
}

/** Paint a critter on a square canvas `size` pixels across. */
export function paintCritter(c: C, name: string, size: number) {
  c.save();
  c.scale(size / 100, size / 100);
  CRITTERS[name](c);
  c.restore();
}

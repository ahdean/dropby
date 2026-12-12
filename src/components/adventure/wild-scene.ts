import type { HabitatId } from "@/lib/adventure/wild";

/**
 * Wild Life's backdrops: each habitat painted as a small pixel picture
 * (160 by 64 dots, scaled up), with a few things that move: clouds, bubbles,
 * snow, sparkles, embers, steam. All of it is drawn from a seed, so a
 * habitat always looks the same.
 */
export const SCENE_W = 160;
export const SCENE_H = 64;

type C = CanvasRenderingContext2D;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

function rect(c: C, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
const dot = (c: C, x: number, y: number, col: string) => rect(c, x, y, 1, 1, col);

/** A 4×4 ordered-dither threshold, for the stepped blends of old pixel art. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bayer = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

/** Rows from y0 to y1 blending through the colours, dithered where they meet. */
function bands(c: C, y0: number, y1: number, cols: string[], x0 = 0, x1 = SCENE_W) {
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (cols.length - 1);
    const i = Math.min(cols.length - 2, Math.floor(t));
    const f = t - i;
    if (cols.length === 1 || f < 0.06 || f > 0.94) {
      rect(c, x0, y, x1 - x0, 1, cols[f > 0.94 ? i + 1 : i]);
      continue;
    }
    for (let x = x0; x < x1; x++) dot(c, x, y, f > bayer(x, y) ? cols[i + 1] : cols[i]);
  }
}

function disc(c: C, cx: number, cy: number, r: number, col: string) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) dot(c, x, y, col);
}
function oval(c: C, cx: number, cy: number, rx: number, ry: number, col: string) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) dot(c, x, y, col);
}

/** A skyline: hills or peaks (sharper with `jag`), filled down to `to`, with snow on the tops if asked. */
function ridge(c: C, rnd: () => number, base: number, amp: number, col: string, o: { jag?: number; freq?: number; to?: number; snow?: string; snowLine?: number; light?: string; from?: number } = {}) {
  const waves = [0, 1, 2].map((i) => ({ f: (o.freq ?? 0.05) * (1 + i * 1.7) * (0.8 + rnd() * 0.4), p: rnd() * 7, a: amp / (1 + i * 1.6) }));
  const to = o.to ?? SCENE_H;
  let prev = 0;
  for (let x = o.from ?? 0; x < SCENE_W; x++) {
    let h = 0;
    for (const w of waves) h += w.a * (o.jag ? 1 - Math.abs(Math.sin(x * w.f + w.p)) * 1.6 : Math.sin(x * w.f + w.p));
    const top = Math.round(base - Math.abs(h));
    rect(c, x, top, 1, to - top, col);
    // Light on the slopes that face the sun (rising to the right).
    if (o.light && x > 0 && top < prev) rect(c, x, top, 1, Math.min(3, to - top), o.light);
    if (o.snow && top < (o.snowLine ?? base - amp * 0.55)) rect(c, x, top, 1, Math.max(1, Math.round((o.snowLine ?? base - amp * 0.55) - top) * 0.7), o.snow);
    prev = top;
  }
}

function pine(c: C, x: number, base: number, h: number, col: string, snow?: string) {
  rect(c, x, base - 2, 1, 2, "#3b2a1a");
  for (let r = 0; r < h; r++) {
    const hw = Math.floor((r % Math.max(3, Math.round(h / 3))) * 0.8 + r * 0.22);
    rect(c, x - hw, base - 2 - h + r, hw * 2 + 1, 1, col);
    if (snow && r % Math.max(3, Math.round(h / 3)) === 0) rect(c, x - hw, base - 2 - h + r, hw * 2 + 1, 1, snow);
  }
}
function roundTree(c: C, x: number, base: number, h: number, leaf: string, dark: string, trunk = "#5a3a22") {
  rect(c, x, base - Math.ceil(h * 0.45), 2, Math.ceil(h * 0.45), trunk);
  const r = h * 0.36;
  disc(c, x + 1, base - h + r, r, dark);
  disc(c, x + 0.5, base - h + r - 0.6, r - 0.8, leaf);
}
function acacia(c: C, x: number, base: number, h: number, col: string) {
  rect(c, x, base - h + 2, 1, h - 2, col);
  for (let i = 0; i < 4; i++) {
    dot(c, x - 1 - i, base - h + 3 - Math.floor(i / 2), col);
    dot(c, x + 1 + i, base - h + 3 - Math.floor(i / 2), col);
  }
  oval(c, x + 0.5, base - h + 1, 8, 1.8, col);
}
function palm(c: C, x: number, base: number, h: number, trunk: string, leaf: string) {
  for (let i = 0; i < h; i++) dot(c, x + Math.round(Math.sin(i / h) * 3), base - i, trunk);
  const tx = x + Math.round(Math.sin(1) * 3);
  const ty = base - h;
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [-0.8, 0.5],
    [0.8, 0.5],
    [0, -0.6],
  ])
    for (let i = 1; i < 7; i++) dot(c, tx + dx * i, ty + dy * i + (i * i) / 14, leaf);
  disc(c, tx, ty, 1.2, leaf);
}
function cactus(c: C, x: number, base: number, h: number, col: string, light: string) {
  rect(c, x, base - h, 3, h, col);
  rect(c, x + 1, base - h, 1, h, light);
  const arm = Math.round(h * 0.45);
  rect(c, x - 3, base - arm - 1, 3, 2, col);
  rect(c, x - 3, base - arm - 5, 2, 5, col);
  rect(c, x + 3, base - arm + 1, 3, 2, col);
  rect(c, x + 4, base - arm - 3, 2, 5, col);
}
function cloud(c: C, x: number, y: number, w: number, col: string, shade: string) {
  for (let i = 0; i < w; i += 4) disc(c, x + i + 2, y - ((i / 4) % 2) - 1, 2.6 + ((i / 4) % 2), col);
  rect(c, x, y, w + 3, 2, col);
  rect(c, x + 1, y + 2, w + 1, 1, shade);
}
function tuft(c: C, x: number, base: number, col: string, tall = 3) {
  for (let i = 0; i < tall; i++) {
    dot(c, x, base - i, col);
    if (i > 0) {
      dot(c, x - 1 - Math.floor(i / 2), base - i, col);
      dot(c, x + 1 + Math.floor(i / 2), base - i, col);
    }
  }
}
function rock(c: C, x: number, base: number, w: number, col: string, shade: string, light?: string) {
  oval(c, x + w / 2, base - w * 0.25, w / 2, w * 0.35, shade);
  oval(c, x + w / 2 - 0.5, base - w * 0.3, w / 2 - 0.7, w * 0.3, col);
  if (light) rect(c, x + w * 0.3, base - w * 0.5, Math.max(1, w * 0.3), 1, light);
}
function speckle(c: C, rnd: () => number, y0: number, y1: number, cols: string[], n: number) {
  for (let i = 0; i < n; i++) dot(c, rnd() * SCENE_W, y0 + rnd() * (y1 - y0), cols[Math.floor(rnd() * cols.length)]);
}
function flower(c: C, x: number, y: number, col: string, mid = "#f7d64a") {
  dot(c, x, y - 1, col);
  dot(c, x - 1, y, col);
  dot(c, x + 1, y, col);
  dot(c, x, y + 1, col);
  dot(c, x, y, mid);
}
function seaweed(c: C, x: number, base: number, h: number, col: string, phase: number) {
  for (let i = 0; i < h; i++) rect(c, x + Math.round(Math.sin(i / 2.4 + phase) * 1.2), base - i, 2, 1, col);
}
function volcano(c: C, x: number, base: number, w: number, h: number, col: string, light: string) {
  for (let i = 0; i < h; i++) {
    const hw = 3 + (i / h) * w;
    rect(c, x - hw, base - h + i, hw * 2, 1, col);
    rect(c, x - hw + hw * 1.2, base - h + i, Math.max(1, hw * 0.5), 1, light);
  }
  rect(c, x - 3, base - h, 6, 1, "#ff9a3c");
  rect(c, x - 1, base - h + 1, 2, 3, "#e2531d");
}
function castle(c: C, x: number, base: number, col: string, win: string) {
  rect(c, x, base - 9, 14, 9, col);
  rect(c, x - 3, base - 15, 5, 15, col);
  rect(c, x + 12, base - 13, 5, 13, col);
  rect(c, x + 5, base - 13, 4, 4, col);
  for (const [tx, ty, w] of [
    [x - 3, base - 15, 5],
    [x + 12, base - 13, 5],
    [x + 5, base - 13, 4],
  ]) {
    for (let i = 0; i < w; i += 2) dot(c, tx + i, ty - 1, col);
    dot(c, tx + Math.floor(w / 2), ty - 4, col);
    rect(c, tx + Math.floor(w / 2), ty - 3, 1, 2, col);
  }
  dot(c, x - 1, base - 11, win);
  dot(c, x + 14, base - 9, win);
  dot(c, x + 7, base - 11, win);
  dot(c, x + 4, base - 5, win);
  dot(c, x + 9, base - 5, win);
  rect(c, x + 6, base - 4, 2, 4, "#1a1030");
}
function fern(c: C, x: number, base: number, h: number, col: string, dir = 1) {
  for (let i = 0; i < h; i++) {
    const fx = x + dir * Math.round((i * i) / (h * 1.6));
    dot(c, fx, base - i, col);
    if (i % 2 === 0 && i > 1) {
      dot(c, fx - 1, base - i + 1, col);
      dot(c, fx + 1, base - i + 1, col);
    }
  }
}
function treeFern(c: C, x: number, base: number, h: number, trunk: string, leaf: string) {
  rect(c, x, base - h, 2, h, trunk);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 8; i++) dot(c, x + d * i + (d > 0 ? 1 : 0), base - h - 2 + Math.round((i * i) / 10), leaf);
    for (let i = 0; i < 6; i++) dot(c, x + d * i + (d > 0 ? 1 : 0), base - h - 4 + Math.round((i * i) / 6), leaf);
  }
  rect(c, x - 1, base - h - 3, 4, 2, leaf);
}
function iceberg(c: C, x: number, base: number, w: number, h: number, col: string, shade: string) {
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const l = Math.round(x + w * 0.5 - (w * 0.5 * (0.35 + t * 0.65)) + Math.sin(i) * 0.6);
    const r = Math.round(x + w * 0.5 + w * 0.5 * (0.3 + t * 0.7));
    rect(c, l, base - h + i, r - l, 1, col);
    rect(c, Math.round((l + r) / 2) + 1, base - h + i, Math.max(1, Math.round((r - l) / 2.5)), 1, shade);
  }
}
function coralBranch(c: C, x: number, base: number, h: number, col: string, rnd: () => number) {
  rect(c, x, base - h, 1, h, col);
  for (let y = base - h + 2; y < base - 2; y += 3) {
    const d = rnd() < 0.5 ? -1 : 1;
    const len = 2 + Math.floor(rnd() * 3);
    rect(c, d < 0 ? x - len : x + 1, y, len, 1, col);
    rect(c, d < 0 ? x - len : x + len, y - 2, 1, 2, col);
  }
}
function coralFan(c: C, x: number, base: number, r: number, col: string, gap: string) {
  for (let y = 0; y <= r; y++)
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, y);
      if (d <= r && y > 0) dot(c, x + dx, base - y, (dx + y) % 3 === 0 && d < r - 1 ? gap : col);
    }
  rect(c, x, base - 1, 1, 2, col);
}
function brainCoral(c: C, x: number, base: number, r: number, col: string, line: string) {
  oval(c, x, base - r * 0.55, r, r * 0.6, col);
  for (let i = -r + 1; i < r - 1; i += 2) for (let j = 0; j < r * 0.8; j += 2) dot(c, x + i + (j % 4 ? 1 : 0), base - r * 0.15 - j * 0.55, line);
}
function blade(c: C, x: number, base: number, h: number, lean: number, col: string, edge: string) {
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const cx = x + lean * t * t * h * 0.5;
    const w = Math.max(1, Math.round(4 * (1 - t)));
    rect(c, cx - w / 2, base - i, w, 1, col);
    dot(c, cx - w / 2, base - i, edge);
  }
}
function daisy(c: C, x: number, y: number, r: number, petal: string, mid: string, stem: string, base: number) {
  rect(c, x, y, 2, base - y, stem);
  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    for (let i = r * 0.4; i < r; i += 0.7) dot(c, x + 1 + Math.cos(ang) * i, y + Math.sin(ang) * i * 0.6, petal);
  }
  oval(c, x + 1, y, r * 0.38, r * 0.3, mid);
}
function mushroom(c: C, x: number, base: number, h: number, cap: string, spot: string) {
  rect(c, x - 1, base - h, 3, h, "#efe3c6");
  oval(c, x + 0.5, base - h, h * 0.75, h * 0.42, cap);
  rect(c, x - h * 0.7, base - h, h * 1.4 + 1, 1, "#00000030");
  dot(c, x - 2, base - h - 2, spot);
  dot(c, x + 2, base - h - 1, spot);
  dot(c, x, base - h - 3, spot);
}

/** The habitat's still picture. */
const PAINT: Record<HabitatId, (c: C, rnd: () => number) => void> = {
  lake(c, rnd) {
    bands(c, 0, 16, ["#8cc8f0", "#b4dcf6", "#d6eefa"]);
    cloud(c, 104, 5, 14, "#ffffff", "#d8e8f2");
    ridge(c, rnd, 15, 4, "#5c8a52", { freq: 0.08, to: 17 });
    for (let x = 2; x < SCENE_W; x += 7 + Math.floor(rnd() * 6)) pine(c, x, 16, 5 + Math.floor(rnd() * 4), "#3f6b3e");
    // The water: lighter by the surface, darker down deep, with light on the surface.
    bands(c, 16, 54, ["#5fa6d6", "#3f86ba", "#2c6894", "#1f4f74"]);
    for (let i = 0; i < 26; i++) rect(c, rnd() * SCENE_W, 17 + rnd() * 3, 3 + rnd() * 5, 1, "#a6d4f0");
    // Light shafts.
    c.globalAlpha = 0.12;
    for (let i = 0; i < 5; i++) {
      const x = 12 + i * 34 + rnd() * 10;
      for (let y = 17; y < 54; y++) rect(c, x + (y - 17) * 0.5, y, 4, 1, "#ffffff");
    }
    c.globalAlpha = 1;
    // Weeds, reeds and the muddy bottom.
    bands(c, 54, 64, ["#4a3f2a", "#3a3020"]);
    speckle(c, rnd, 55, 64, ["#5e5038", "#2e2618", "#6a6048"], 90);
    for (let i = 0; i < 9; i++) seaweed(c, 4 + i * 18 + rnd() * 8, 56, 10 + rnd() * 14, i % 2 ? "#3f7a3a" : "#2f6430", rnd() * 6);
    for (let i = 0; i < 6; i++) rock(c, rnd() * SCENE_W, 60 + rnd() * 3, 4 + rnd() * 5, "#7a7468", "#4a453c", "#9a9488");
    for (let x = 0; x < 12; x += 2) {
      rect(c, x, 9 + (x % 4), 1, 8 - (x % 4), "#6b8a3a");
      dot(c, x, 8 + (x % 4), "#8a5a2a");
    }
    for (let x = 150; x < SCENE_W; x += 2) rect(c, x, 10 + (x % 3), 1, 7 - (x % 3), "#6b8a3a");
  },

  jungle(c, rnd) {
    bands(c, 0, 64, ["#2c4a24", "#3d6a32", "#4a7a3a", "#3a5a2a", "#2f3f1f"]);
    // Far trunks in the haze, then near trunks.
    for (let i = 0; i < 12; i++) rect(c, rnd() * SCENE_W, 8, 2 + rnd() * 2, 50, "#46683a");
    c.globalAlpha = 0.25;
    rect(c, 0, 20, SCENE_W, 26, "#a8d6a0");
    c.globalAlpha = 1;
    for (const x of [16, 58, 112, 146]) {
      rect(c, x, 6, 5, 52, "#4a3520");
      rect(c, x + 1, 6, 1, 52, "#5e4630");
      rect(c, x - 2, 54, 9, 4, "#4a3520");
    }
    // The canopy: heaps of leaves, light coming through.
    for (let i = 0; i < 70; i++) disc(c, rnd() * SCENE_W, rnd() * 12 - 1, 2 + rnd() * 4, ["#1f3a18", "#2f5a24", "#3f7a30", "#4f8a3a"][Math.floor(rnd() * 4)]);
    for (let i = 0; i < 14; i++) dot(c, rnd() * SCENE_W, 2 + rnd() * 9, "#c8f0a0");
    // Vines.
    for (let i = 0; i < 10; i++) {
      const x = rnd() * SCENE_W;
      const len = 10 + rnd() * 22;
      for (let y = 6; y < 6 + len; y++) dot(c, x + Math.round(Math.sin(y / 3) * 0.8), y, "#2f6a28");
      dot(c, x, 6 + len, "#e85a8a");
    }
    // The forest floor.
    bands(c, 52, 64, ["#3a2e1a", "#2a2010"]);
    speckle(c, rnd, 52, 64, ["#5a4024", "#8a5a2a", "#2a4a1a"], 80);
    for (let i = 0; i < 16; i++) fern(c, rnd() * SCENE_W, 58 + rnd() * 5, 6 + rnd() * 6, i % 2 ? "#3f8a30" : "#2f6a24", rnd() < 0.5 ? -1 : 1);
    for (let i = 0; i < 4; i++) flower(c, rnd() * SCENE_W, 54 + rnd() * 6, "#e8427a");
  },

  mountains(c, rnd) {
    bands(c, 0, 26, ["#5a9ad6", "#8cc4ec", "#c8e4f6"]);
    disc(c, 22, 7, 4, "#fff6cc");
    ridge(c, rnd, 24, 16, "#9a9ec8", { jag: 1, freq: 0.04, snow: "#f0f4fa", light: "#b0b4d8" });
    ridge(c, rnd, 30, 12, "#6a7894", { jag: 1, freq: 0.05, snow: "#e8eef6", light: "#7e8ca8" });
    for (let x = 0; x < SCENE_W; x += 3 + Math.floor(rnd() * 3)) pine(c, x, 34 + rnd() * 2, 6 + Math.floor(rnd() * 5), "#2f5a3a");
    bands(c, 34, 64, ["#6a9a4a", "#5e8a40", "#4f7a36"]);
    for (let i = 0; i < 26; i++) tuft(c, rnd() * SCENE_W, 40 + rnd() * 24, "#3f6a2a", 2 + Math.floor(rnd() * 2));
    for (let i = 0; i < 18; i++) flower(c, rnd() * SCENE_W, 44 + rnd() * 18, ["#e8e0ff", "#f2c14e", "#d878c8"][i % 3]);
    rock(c, 8, 62, 14, "#8a8a8a", "#5a5a5e", "#b0b0b4");
    rock(c, 136, 63, 16, "#8a8a8a", "#5a5a5e", "#b0b0b4");
  },

  plains(c, rnd) {
    bands(c, 0, 24, ["#f2d8a0", "#f6e2b0", "#fbe9c0"]);
    disc(c, 118, 14, 7, "#ffe8a0");
    disc(c, 118, 14, 5, "#fff6d8");
    ridge(c, rnd, 22, 4, "#d8b880", { freq: 0.03, to: 24 });
    bands(c, 23, 64, ["#d8b45a", "#cca44a", "#b8943a", "#a88430"]);
    // Stripes of drier grass, wider nearer.
    for (let y = 26; y < 64; y += 3 + Math.floor((y - 26) / 8)) for (let x = 0; x < SCENE_W; x += 2) if (rnd() < 0.4) dot(c, x, y, "#c89a3c");
    acacia(c, 30, 26, 11, "#4a3a22");
    acacia(c, 78, 24, 7, "#6a5634");
    acacia(c, 140, 27, 13, "#4a3a22");
    for (let i = 0; i < 50; i++) tuft(c, rnd() * SCENE_W, 50 + rnd() * 14, ["#e8c86a", "#a8842a"][i % 2], 3 + Math.floor(rnd() * 3));
  },

  ice(c, rnd) {
    bands(c, 0, 22, ["#1c2a4a", "#2c4a6a", "#6a9ac0", "#bcd8ee"]);
    // The northern lights.
    c.globalAlpha = 0.5;
    for (let x = 0; x < SCENE_W; x++) {
      const y = 6 + Math.sin(x / 13) * 3 + Math.sin(x / 5) * 1;
      rect(c, x, y, 1, 4, "#5af0a8");
      rect(c, x, y + 4, 1, 2, "#3ac0a0");
    }
    c.globalAlpha = 1;
    speckle(c, rnd, 0, 8, ["#ffffff", "#cde"], 24);
    iceberg(c, 12, 24, 22, 12, "#e8f4fc", "#b8d4ea");
    iceberg(c, 96, 24, 34, 16, "#f4faff", "#c0dcef");
    // Dark open sea, then the ice shelf.
    bands(c, 22, 38, ["#2c5a7a", "#1f4560"]);
    for (let i = 0; i < 20; i++) rect(c, rnd() * SCENE_W, 23 + rnd() * 14, 3 + rnd() * 4, 1, "#4a7a9a");
    for (let i = 0; i < 5; i++) oval(c, 10 + i * 34 + rnd() * 10, 30 + rnd() * 6, 5 + rnd() * 5, 1.6, "#dceaf6");
    bands(c, 38, 64, ["#d6e8f6", "#eaf4fc", "#f8fcff"]);
    rect(c, 0, 38, SCENE_W, 1, "#a8c8e0");
    for (let i = 0; i < 8; i++) {
      let x = rnd() * SCENE_W;
      for (let y = 40 + rnd() * 6; y < 64; y += 1) dot(c, (x += rnd() < 0.5 ? -1 : 1), y, "#b8d4ea");
    }
    speckle(c, rnd, 40, 64, ["#ffffff", "#c8dcec"], 50);
  },

  desert(c, rnd) {
    bands(c, 0, 30, ["#3a8ad0", "#7ab8e6", "#cfe6f2", "#f8e6c4"]);
    disc(c, 34, 7, 4, "#fffbe8");
    // Mesas.
    for (const [x, w, h] of [
      [96, 26, 11],
      [128, 14, 8],
      [8, 18, 7],
    ]) {
      rect(c, x, 24 - h, w, h, "#c8643a");
      rect(c, x + 2, 24 - h, w - 4, 1, "#e08a5a");
      rect(c, x + w - 5, 24 - h + 1, 5, h - 1, "#a8502e");
      rect(c, x - 3, 21, w + 6, 3, "#c8643a");
    }
    ridge(c, rnd, 28, 4, "#e8b070", { freq: 0.05, to: 34 });
    bands(c, 30, 64, ["#f2c48a", "#e8b478", "#dca468"]);
    for (let y = 34; y < 64; y += 4 + Math.floor((y - 34) / 9)) for (let x = 0; x < SCENE_W; x++) if (Math.sin(x / 6 + y) > 0.6) dot(c, x, y + Math.round(Math.sin(x / 9) * 1), "#d49a5c");
    cactus(c, 22, 44, 16, "#3f7a3a", "#5a9a4a");
    cactus(c, 128, 40, 12, "#3f7a3a", "#5a9a4a");
    cactus(c, 70, 30, 6, "#5a8a4a", "#6a9a5a");
    for (let i = 0; i < 6; i++) rock(c, rnd() * SCENE_W, 54 + rnd() * 9, 4 + rnd() * 5, "#b07a50", "#80563a", "#c89670");
    for (let i = 0; i < 10; i++) tuft(c, rnd() * SCENE_W, 50 + rnd() * 14, "#9a9a4a", 2);
  },

  reef(c, rnd) {
    bands(c, 0, 54, ["#8ae0f2", "#3ab4d6", "#1f8ab8", "#1a6a9a", "#16557e"]);
    // Ripples of the surface, and light shafts down through the water.
    for (let i = 0; i < 30; i++) rect(c, rnd() * SCENE_W, rnd() * 4, 4 + rnd() * 6, 1, "#c8f4fc");
    c.globalAlpha = 0.14;
    for (let i = 0; i < 6; i++) {
      const x = i * 30 + rnd() * 10;
      for (let y = 0; y < 54; y++) rect(c, x + y * 0.35, y, 5, 1, "#ffffff");
    }
    c.globalAlpha = 1;
    // A far reef in the blue.
    ridge(c, rnd, 48, 6, "#1f6a8a", { freq: 0.07, to: 54 });
    bands(c, 52, 64, ["#e8d6a0", "#d8c48a"]);
    speckle(c, rnd, 53, 64, ["#f4e6b8", "#c8b078", "#ffffff"], 80);
    coralBranch(c, 10, 56, 14, "#f26a8a", rnd);
    coralFan(c, 30, 57, 8, "#a85ad6", "#d8b0f0");
    brainCoral(c, 50, 59, 6, "#e8b04a", "#b8802a");
    for (let i = 0; i < 6; i++) seaweed(c, 64 + i * 4, 60, 8 + rnd() * 8, "#3a9a5a", rnd() * 6);
    coralBranch(c, 112, 57, 12, "#ff8a5a", rnd);
    coralFan(c, 134, 58, 9, "#e84a6a", "#f8a8b8");
    brainCoral(c, 152, 60, 7, "#8ad06a", "#5a9a3a");
    coralBranch(c, 98, 59, 7, "#ffd86a", rnd);
    for (let i = 0; i < 5; i++) rock(c, rnd() * SCENE_W, 62 + rnd() * 2, 3 + rnd() * 3, "#c8b0a0", "#8a7a6a");
  },

  packs(c, rnd) {
    bands(c, 0, 24, ["#9ab4cc", "#c0d0de", "#e2eaf2"]);
    ridge(c, rnd, 22, 12, "#7f90ac", { jag: 1, freq: 0.045, snow: "#f6f9fc", light: "#97a6be" });
    for (let x = 0; x < SCENE_W; x += 4 + Math.floor(rnd() * 3)) pine(c, x, 25, 7 + Math.floor(rnd() * 4), "#5a7080", "#e8eef4");
    for (let x = 2; x < SCENE_W; x += 9 + Math.floor(rnd() * 8)) pine(c, x, 29, 10 + Math.floor(rnd() * 5), "#2f4a40", "#f0f4f8");
    bands(c, 27, 64, ["#e6eef6", "#f2f6fa", "#fbfdff"]);
    // A steaming hot spring, ringed with orange and green.
    oval(c, 116, 46, 16, 4.6, "#d88a3a");
    oval(c, 116, 46, 13.5, 3.6, "#8ac0a0");
    oval(c, 116, 46, 10, 2.6, "#4ab0d0");
    oval(c, 116, 46, 6, 1.4, "#2a8ac0");
    // Tracks in the snow.
    for (let x = 6; x < 90; x += 5) {
      dot(c, x, 56 + Math.round(Math.sin(x / 9) * 2), "#b8c8d8");
      dot(c, x + 2, 58 + Math.round(Math.sin(x / 9) * 2), "#b8c8d8");
    }
    speckle(c, rnd, 30, 64, ["#d0dce8", "#ffffff"], 60);
    for (let i = 0; i < 8; i++) tuft(c, rnd() * SCENE_W, 40 + rnd() * 24, "#a89a6a", 2);
    pine(c, 6, 64, 30, "#243e36", "#f0f4f8");
    pine(c, 152, 64, 26, "#243e36", "#f0f4f8");
    rect(c, 52, 60, 18, 3, "#6a4a32");
    rect(c, 52, 60, 18, 1, "#f4f8fc");
    oval(c, 70, 61.5, 1.5, 1.5, "#a07a58");
  },

  bugs(c, rnd) {
    bands(c, 0, 64, ["#d8f0c0", "#bfe4a0", "#9ccc7a", "#7fb35a"]);
    // Out-of-focus light in the distance.
    c.globalAlpha = 0.35;
    for (let i = 0; i < 12; i++) disc(c, rnd() * SCENE_W, rnd() * 30, 2 + rnd() * 4, "#ffffff");
    c.globalAlpha = 1;
    // Flowers as tall as trees.
    daisy(c, 24, 10, 11, "#ffffff", "#f2c14e", "#4f8a2f", 58);
    daisy(c, 128, 6, 9, "#f2a0c8", "#f7d64a", "#4f8a2f", 58);
    daisy(c, 84, 16, 7, "#f7d64a", "#c87a2a", "#5a9a3a", 58);
    // Grass blades like tree trunks.
    for (let i = 0; i < 22; i++) blade(c, rnd() * SCENE_W, 64, 20 + rnd() * 40, (rnd() - 0.5) * 0.9, i % 3 ? "#4f9a34" : "#3a7a28", "#2f6020");
    mushroom(c, 58, 60, 7, "#d84a3a", "#ffffff");
    bands(c, 58, 64, ["#6a4a2a", "#4a3218"]);
    speckle(c, rnd, 58, 64, ["#8a6a42", "#3a2814", "#a08060"], 60);
    rock(c, 100, 64, 12, "#9a948a", "#6a645a", "#c0bab0");
    // Dew drops.
    for (let i = 0; i < 6; i++) dot(c, rnd() * SCENE_W, 20 + rnd() * 30, "#eaffff");
  },

  lostworld(c, rnd) {
    bands(c, 0, 26, ["#e8885a", "#f2a86a", "#f6c88a", "#f2d8a0"]);
    disc(c, 30, 10, 5, "#ffe0a0");
    volcano(c, 112, 24, 22, 15, "#5a3a3a", "#7a4a42");
    ridge(c, rnd, 25, 4, "#7a7a4a", { freq: 0.06, to: 28 });
    for (let x = 4; x < SCENE_W; x += 8 + Math.floor(rnd() * 18)) treeFern(c, x, 28, 7 + Math.floor(rnd() * 5), "#4a3a2a", "#3a5a2a");
    bands(c, 27, 64, ["#9aa860", "#8a9850", "#6a7a3a", "#5a4a2a"]);
    speckle(c, rnd, 30, 64, ["#7a8a42", "#a8b46a", "#6a5a32"], 120);
    // A swamp pool.
    oval(c, 46, 44, 18, 3, "#4a6a5a");
    oval(c, 46, 44, 15, 2, "#5a8a7a");
    for (let i = 0; i < 10; i++) fern(c, rnd() * SCENE_W, 60 + rnd() * 4, 7 + rnd() * 6, i % 2 ? "#3f6a2a" : "#5a7a30", rnd() < 0.5 ? -1 : 1);
    treeFern(c, 150, 62, 14, "#3a2a1a", "#2f5a24");
    treeFern(c, 6, 62, 16, "#3a2a1a", "#2f5a24");
    // An old bone in the mud.
    rect(c, 92, 58, 8, 1, "#efe3c6");
    dot(c, 91, 57, "#efe3c6");
    dot(c, 91, 59, "#efe3c6");
    dot(c, 100, 57, "#efe3c6");
    dot(c, 100, 59, "#efe3c6");
  },

  rivals(c, rnd) {
    bands(c, 0, 24, ["#6aa8e0", "#a8d0f0", "#e0eef8"]);
    disc(c, 20, 8, 4, "#fff6cc");
    // A world tour on one horizon: desert mesa, savanna, jungle, snowy peaks.
    rect(c, 6, 16, 18, 8, "#c8643a");
    rect(c, 4, 21, 22, 3, "#c8643a");
    rect(c, 8, 16, 14, 1, "#e08a5a");
    acacia(c, 46, 24, 8, "#6a5634");
    for (let x = 66; x < 96; x += 6) palm(c, x, 24, 8 + (x % 3), "#6a4a2a", "#3a7a3a");
    ridge(c, rnd, 24, 10, "#a8b4c8", { jag: 1, freq: 0.06, to: 24, snow: "#ffffff", from: 104 });
    // The ground goes sand, then grass, then snow.
    for (let y = 23; y < 64; y++)
      for (let x = 0; x < SCENE_W; x++) {
        const t = x / SCENE_W + (bayer(x, y) - 0.5) * 0.05 + Math.sin(y / 4) * 0.025;
        dot(c, x, y, t < 0.3 ? (y % 9 === 0 && x % 3 ? "#e0a868" : "#ecbe84") : t < 0.66 ? (y % 7 === 0 && x % 2 ? "#6a9a3a" : "#7aaa4a") : y % 8 === 0 && x % 3 ? "#d8e6f2" : "#eef4fa");
      }
    cactus(c, 16, 50, 12, "#3f7a3a", "#5a9a4a");
    for (let i = 0; i < 16; i++) tuft(c, 52 + rnd() * 52, 30 + rnd() * 34, "#4f7a2a", 3);
    iceberg(c, 128, 52, 18, 10, "#ffffff", "#c8dcec");
    for (let i = 0; i < 12; i++) dot(c, 110 + rnd() * 50, 30 + rnd() * 34, "#c0d0e0");
  },

  myth(c, rnd) {
    bands(c, 0, 30, ["#1a1240", "#3a2470", "#7a4a9a", "#c890c8"]);
    speckle(c, rnd, 0, 18, ["#ffffff", "#ffe8a0", "#c8d8ff"], 40);
    disc(c, 128, 10, 7, "#fff4d0");
    disc(c, 131, 8, 6, "#3a2470");
    // A floating island, and a castle on a far isle.
    oval(c, 34, 12, 14, 2.6, "#5a8a5a");
    for (let i = 0; i < 6; i++) rect(c, 24 + i * 3, 13, 3, 4 - Math.abs(i - 2.5), "#6a4a5a");
    roundTree(c, 30, 11, 7, "#6ac080", "#3a8a5a");
    ridge(c, rnd, 30, 5, "#4a3a70", { freq: 0.05, to: 32 });
    castle(c, 70, 28, "#2a1e50", "#ffd86a");
    // The sea, with the moon's path on it.
    bands(c, 30, 48, ["#4a3a8a", "#2a2060"]);
    for (let y = 31; y < 44; y += 2) rect(c, 124 + Math.sin(y) * 3, y, 8 - (y - 31) * 0.3, 1, "#d8c8ff");
    for (let i = 0; i < 14; i++) rect(c, rnd() * SCENE_W, 31 + rnd() * 12, 3 + rnd() * 4, 1, "#6a5aa8");
    // The near shore: a glowing meadow.
    ridge(c, rnd, 46, 3, "#3a6a5a", { freq: 0.08 });
    bands(c, 46, 64, ["#3a6a5a", "#2a5048", "#1e3a3a"]);
    for (let i = 0; i < 26; i++) tuft(c, rnd() * SCENE_W, 48 + rnd() * 16, "#4a8a6a", 2 + Math.floor(rnd() * 2));
    for (let i = 0; i < 16; i++) flower(c, rnd() * SCENE_W, 48 + rnd() * 15, ["#b0f0ff", "#ffb0f0", "#fff0a0"][i % 3], "#ffffff");
    for (let i = 0; i < 4; i++) {
      const x = 8 + rnd() * 140;
      rect(c, x, 52, 2, 10, "#8a7ab0");
      rect(c, x - 1, 50, 4, 3, "#b8a8e0");
    }
  },
};

/** What moves in each habitat. */
type Motion = "clouds" | "bubbles" | "snow" | "sparkle" | "leaves" | "embers" | "pollen" | "steam" | "birds" | "waves" | "fireflies";
const MOTION: Record<HabitatId, Motion[]> = {
  lake: ["clouds", "bubbles", "waves"],
  jungle: ["leaves", "fireflies"],
  mountains: ["clouds", "birds"],
  plains: ["birds", "pollen"],
  ice: ["snow", "waves"],
  desert: ["birds", "pollen"],
  reef: ["bubbles", "sparkle"],
  packs: ["snow", "steam"],
  bugs: ["pollen", "sparkle"],
  lostworld: ["embers", "birds"],
  rivals: ["clouds", "birds"],
  myth: ["sparkle", "fireflies", "waves"],
};

/** A number from 0 to 1 that's the same for the same i and salt. */
const r1 = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const wrap = (v: number, m: number) => ((v % m) + m) % m;

export function paintMotion(c: C, id: HabitatId, t: number) {
  for (const m of MOTION[id]) {
    if (m === "clouds") {
      for (let i = 0; i < 3; i++) {
        const x = wrap(r1(i, 1) * 200 + t * (1.2 + i * 0.5), 200) - 30;
        cloud(c, x, 4 + i * 4 + r1(i, 2) * 3, 8 + Math.round(r1(i, 3) * 8), "#ffffff", id === "lake" ? "#d8e8f2" : "#e0ecf6");
      }
    } else if (m === "bubbles") {
      const [top, bottom] = id === "lake" ? [18, 56] : [2, 58];
      for (let i = 0; i < 14; i++) {
        const span = bottom - top;
        const y = bottom - wrap(t * (4 + r1(i, 4) * 5) + r1(i, 5) * span, span);
        const x = r1(i, 6) * SCENE_W + Math.sin(t * 2 + i) * 1.2;
        c.fillStyle = "rgba(230,250,255,0.75)";
        if (r1(i, 7) > 0.6) {
          c.fillRect(Math.round(x) - 1, Math.round(y), 1, 1);
          c.fillRect(Math.round(x) + 1, Math.round(y), 1, 1);
          c.fillRect(Math.round(x), Math.round(y) - 1, 1, 1);
          c.fillRect(Math.round(x), Math.round(y) + 1, 1, 1);
        } else c.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else if (m === "snow") {
      for (let i = 0; i < 46; i++) {
        const y = wrap(t * (5 + r1(i, 8) * 6) + r1(i, 9) * 70, 70) - 4;
        const x = wrap(r1(i, 10) * SCENE_W + Math.sin(t * 0.8 + i) * 3 - t * 2, SCENE_W);
        c.fillStyle = r1(i, 11) > 0.7 ? "#ffffff" : "rgba(255,255,255,0.7)";
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else if (m === "sparkle") {
      for (let i = 0; i < 16; i++) {
        const phase = wrap(t * (0.7 + r1(i, 12)) + r1(i, 13), 1);
        if (phase > 0.4) continue;
        const x = Math.round(r1(i, 14) * SCENE_W);
        const y = Math.round(r1(i, 15) * (id === "reef" ? 50 : 60));
        const col = id === "myth" ? ["#fff0a0", "#ffb0f0", "#b0f0ff"][i % 3] : "#ffffff";
        dot(c, x, y, col);
        if (phase < 0.2) {
          dot(c, x - 1, y, col);
          dot(c, x + 1, y, col);
          dot(c, x, y - 1, col);
          dot(c, x, y + 1, col);
        }
      }
    } else if (m === "leaves") {
      for (let i = 0; i < 9; i++) {
        const y = wrap(t * (4 + r1(i, 16) * 3) + r1(i, 17) * 70, 70) - 4;
        const x = wrap(r1(i, 18) * SCENE_W + Math.sin(t * 1.5 + i) * 4 + t * 2, SCENE_W);
        const col = ["#6aa83a", "#a8c84a", "#c8a03a"][i % 3];
        dot(c, x, y, col);
        dot(c, x + (Math.sin(t * 3 + i) > 0 ? 1 : -1), y + 1, col);
      }
    } else if (m === "fireflies") {
      for (let i = 0; i < 10; i++) {
        if (Math.sin(t * (2 + r1(i, 19) * 2) + i * 3) < 0.2) continue;
        const x = r1(i, 20) * SCENE_W + Math.sin(t * 0.7 + i) * 5;
        const y = 20 + r1(i, 21) * 40 + Math.cos(t * 0.5 + i) * 3;
        dot(c, x, y, id === "myth" ? "#d0fff0" : "#f0ff8a");
      }
    } else if (m === "embers") {
      for (let i = 0; i < 12; i++) {
        const y = 22 - wrap(t * (3 + r1(i, 22) * 3) + r1(i, 23) * 22, 22);
        const x = 112 + Math.sin(t + i) * 2 + (22 - y) * (r1(i, 24) - 0.3) * 0.8;
        const fade = y / 22;
        c.fillStyle = fade > 0.5 ? "#ff9a3c" : "rgba(120,110,110,0.55)";
        c.fillRect(Math.round(x), Math.round(y), fade > 0.5 ? 1 : 2, fade > 0.5 ? 1 : 2);
      }
    } else if (m === "pollen") {
      for (let i = 0; i < 12; i++) {
        const x = wrap(r1(i, 25) * SCENE_W + t * (2 + r1(i, 26) * 2), SCENE_W);
        const y = 20 + r1(i, 27) * 36 + Math.sin(t * 1.3 + i) * 3;
        c.fillStyle = id === "bugs" ? "rgba(255,240,150,0.9)" : "rgba(255,250,220,0.6)";
        c.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    } else if (m === "steam") {
      for (let i = 0; i < 10; i++) {
        const life = wrap(t * 0.35 + r1(i, 28), 1);
        const x = 106 + r1(i, 29) * 20 + Math.sin(t + i) * 2;
        const y = 44 - life * 26;
        c.fillStyle = `rgba(255,255,255,${(0.55 * (1 - life)).toFixed(2)})`;
        c.fillRect(Math.round(x), Math.round(y), 2 + Math.round(life * 3), 2);
      }
    } else if (m === "birds") {
      for (let i = 0; i < 3; i++) {
        const x = wrap(r1(i, 30) * 220 + t * (5 + i * 2), 220) - 30;
        const y = 4 + r1(i, 31) * 10 + Math.sin(t + i) * 1.5;
        const up = Math.floor(t * 4 + i) % 2 === 0;
        const col = id === "lostworld" ? "#5a3a3a" : "#3a3a4a";
        dot(c, x, y, col);
        dot(c, x - 1, y - (up ? 1 : 0), col);
        dot(c, x + 1, y - (up ? 1 : 0), col);
        dot(c, x - 2, y - (up ? 2 : 0), col);
        dot(c, x + 2, y - (up ? 2 : 0), col);
      }
    } else if (m === "waves") {
      const [y0, y1, col] = id === "lake" ? [17, 21, "#d6f0ff"] : id === "ice" ? [23, 37, "#7aaac8"] : [31, 43, "#a898e0"];
      for (let i = 0; i < 10; i++) {
        const x = wrap(r1(i, 32) * SCENE_W + t * (2 + r1(i, 33) * 2), SCENE_W);
        const y = y0 + r1(i, 34) * (y1 - y0);
        c.fillStyle = col;
        c.fillRect(Math.round(x), Math.round(y), 2 + Math.round(r1(i, 35) * 3), 1);
      }
    }
  }
}

/** Paints a habitat's still picture (the same every time). */
export function paintBackdrop(c: C, id: HabitatId) {
  PAINT[id](c, seeded(hash(id)));
}

const painted = new Map<HabitatId, HTMLCanvasElement>();

/** The habitat's still picture, painted once and kept. */
function backdrop(id: HabitatId): HTMLCanvasElement {
  const kept = painted.get(id);
  if (kept) return kept;
  const b = document.createElement("canvas");
  b.width = SCENE_W;
  b.height = SCENE_H;
  paintBackdrop(b.getContext("2d")!, id);
  painted.set(id, b);
  return b;
}

/** The scene at a moment (in seconds); still if `t` is null. */
export function paintScene(c: C, id: HabitatId, t: number | null) {
  c.imageSmoothingEnabled = false;
  c.drawImage(backdrop(id), 0, 0);
  if (t !== null) paintMotion(c, id, t);
}

#!/usr/bin/env node
/**
 * Picture backgrounds for event pages: small seamless pixel tiles, repeated
 * across the page (src/lib/event-style.ts lists them, with the colour under
 * each). Drawn here, so there is nothing to license. Each tile wraps at its
 * edges, so the repeats join up.
 *
 *   node scripts/event-backgrounds.mjs
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = "public/event-backgrounds";
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A square tile; drawing off one edge comes back on the other. */
class Tile {
  constructor(size, background) {
    this.n = size;
    this.d = Buffer.alloc(size * size * 4);
    const c = hex(background);
    for (let i = 0; i < size * size; i++) {
      this.d[i * 4] = c[0];
      this.d[i * 4 + 1] = c[1];
      this.d[i * 4 + 2] = c[2];
      this.d[i * 4 + 3] = 255;
    }
  }
  px(x, y, colour) {
    const n = this.n;
    x = ((Math.round(x) % n) + n) % n;
    y = ((Math.round(y) % n) + n) % n;
    const c = typeof colour === "string" ? hex(colour) : colour;
    const i = (y * n + x) * 4;
    this.d[i] = c[0];
    this.d[i + 1] = c[1];
    this.d[i + 2] = c[2];
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
  }
  disc(cx, cy, r, c) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.px(x, y, c);
  }
  sprite(rows, x, y, colours) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => colours[ch] && this.px(x + i, y + j, colours[ch])));
  }
}

const PARTY = ["#ff5d8f", "#ffd23f", "#3bceac", "#5e9bff", "#ff8c42", "#c77dff", "#ffffff"];

const PATTERNS = {
  confetti() {
    const t = new Tile(32, "#3b1d5e");
    const r = mulberry32(4);
    for (let i = 0; i < 16; i++) {
      const c = PARTY[i % PARTY.length];
      const x = r() * 32;
      const y = r() * 32;
      if (i % 3 === 0) t.rect(x, y, 3, 2, c);
      else if (i % 3 === 1) t.rect(x, y, 2, 3, c);
      else t.rect(x, y, 2, 2, c);
    }
    return t;
  },
  sprinkles() {
    const t = new Tile(32, "#fde4ec");
    const r = mulberry32(8);
    for (let i = 0; i < 20; i++) {
      const c = PARTY[i % 6];
      const x = r() * 32;
      const y = r() * 32;
      if (r() < 0.5) t.rect(x, y, 3, 1, c);
      else t.rect(x, y, 1, 3, c);
    }
    return t;
  },
  polka() {
    const t = new Tile(16, "#ffd6e0");
    t.disc(4, 4, 2.4, "#ffffff");
    t.disc(12, 12, 2.4, "#ffffff");
    return t;
  },
  checks() {
    const t = new Tile(16, "#f4f4f4");
    t.rect(0, 0, 8, 8, "#b8e0ff");
    t.rect(8, 8, 8, 8, "#b8e0ff");
    return t;
  },
  gingham() {
    const t = new Tile(16, "#fbe3e3");
    t.rect(0, 0, 16, 6, "#f3a6a6");
    t.rect(0, 0, 6, 16, "#f3a6a6");
    t.rect(0, 0, 6, 6, "#e05d5d");
    return t;
  },
  stars() {
    const t = new Tile(32, "#141a3d");
    const STAR = ["..W..", "..W..", "WWYWW", "..W..", "..W.."];
    t.sprite(STAR, 4, 5, { W: "#ffffff", Y: "#fff6a8" });
    t.sprite(STAR, 20, 20, { W: "#ffe08a", Y: "#ffffff" });
    for (const [x, y] of [[14, 3], [27, 9], [9, 18], [24, 30], [2, 27], [17, 13]]) t.px(x, y, "#ffffff");
    for (const [x, y] of [[29, 2], [11, 28], [6, 12]]) t.px(x, y, "#8f9bd9");
    return t;
  },
  hearts() {
    const t = new Tile(24, "#ffc9d9");
    const HEART = [".RR.RR.", "RWRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."];
    t.sprite(HEART, 3, 3, { R: "#ff4f7f", W: "#ffffff" });
    t.sprite(HEART, 15, 15, { R: "#ff86a8", W: "#ffffff" });
    return t;
  },
  waves() {
    const t = new Tile(32, "#bfe6f6");
    for (let x = 0; x < 32; x++) {
      const y = Math.round(Math.sin((x / 32) * Math.PI * 2) * 2.5);
      t.px(x, 8 + y, "#5aaee0");
      t.px(x, 9 + y, "#ffffff");
      t.px(x + 16, 24 + y, "#5aaee0");
      t.px(x + 16, 25 + y, "#ffffff");
    }
    return t;
  },
  zigzag() {
    const t = new Tile(16, "#fff0c2");
    for (let x = 0; x < 16; x++) {
      const y = x < 8 ? x : 16 - x;
      t.rect(x, 4 + Math.floor(y / 2), 1, 2, "#ff9f43");
      t.rect(x, 12 + Math.floor(y / 2), 1, 1, "#ffc56b");
    }
    return t;
  },
  flowers() {
    const t = new Tile(32, "#dff0d0");
    const FLOWER = [".P.", "PYP", ".P.", ".G."];
    t.sprite(FLOWER, 5, 4, { P: "#ff8fb1", Y: "#ffd23f", G: "#5fa35a" });
    t.sprite(FLOWER, 21, 18, { P: "#ffffff", Y: "#ffd23f", G: "#5fa35a" });
    t.sprite(FLOWER, 12, 26, { P: "#b48cff", Y: "#ffe08a", G: "#5fa35a" });
    for (const [x, y] of [[28, 6], [3, 20], [16, 12]]) t.rect(x, y, 2, 1, "#8fc27a");
    return t;
  },
};

mkdirSync(OUT, { recursive: true });
for (const [id, draw] of Object.entries(PATTERNS)) {
  const tile = draw();
  await sharp(tile.d, { raw: { width: tile.n, height: tile.n, channels: 4 } }).png({ palette: true }).toFile(`${OUT}/${id}.png`);
  console.log(`${OUT}/${id}.png`);
}

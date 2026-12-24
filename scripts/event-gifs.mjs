#!/usr/bin/env node
/**
 * Animated event pictures: small pixel-art GIFs drawn here, frame by frame
 * (no outside pictures, so there is nothing to license). Each scene is drawn
 * at 120 × 80, doubled to 240 × 160 and saved as a looping GIF in
 * public/event-presets/anim/<id>.gif; the app shows them with sharp pixels
 * at any size. Every motion repeats exactly every FRAMES frames, so the loop
 * has no jump. The list is written to src/lib/event-gifs.ts.
 *
 *   node scripts/event-gifs.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const W = 120;
const H = 80;
const FRAMES = 24;
const DELAY = 90; // ms per frame: about two seconds a loop
const SCALE = 2;
const OUT = "public/event-presets/anim";
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Drawing on a plain RGBA buffer
// ---------------------------------------------------------------------------

const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Canvas {
  constructor() {
    this.d = new Uint8ClampedArray(W * H * 4);
  }
  px(x, y, c, a = 1) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 4;
    const d = this.d;
    if (a >= 1) {
      d[i] = c[0];
      d[i + 1] = c[1];
      d[i + 2] = c[2];
    } else {
      d[i] = d[i] + (c[0] - d[i]) * a;
      d[i + 1] = d[i + 1] + (c[1] - d[i + 1]) * a;
      d[i + 2] = d[i + 2] + (c[2] - d[i + 2]) * a;
    }
    d[i + 3] = 255;
  }
  rect(x, y, w, h, c, a = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a);
  }
  disc(cx, cy, r, c, a = 1) {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.px(x, y, c, a);
  }
  /** A soft glow: rings of fading colour. */
  glow(cx, cy, r, c, strength = 0.35) {
    for (let k = r; k > 0; k -= 1) this.disc(cx, cy, k, c, (strength * (1 - k / r)) / 2 + 0.02);
  }
  ellipse(cx, cy, rx, ry, c, a = 1) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, c, a);
  }
  line(x0, y0, x1, y1, c, a = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, a);
  }
  /** A sky in flat bands, the pixel-art way. */
  bands(top, bottom, from = 0, to = H, steps = 8) {
    const a = hex(top);
    const b = hex(bottom);
    const h = to - from;
    for (let y = from; y < to; y++) {
      const band = Math.floor(((y - from) / h) * steps) / (steps - 1);
      const c = mix(a, b, Math.min(1, band));
      for (let x = 0; x < W; x++) this.px(x, y, c);
    }
  }
  /** A small sprite from rows of letters; `colours` maps each letter. */
  sprite(rows, x, y, colours, a = 1, scale = 1) {
    rows.forEach((row, j) =>
      [...row].forEach((ch, i) => colours[ch] && this.rect(Math.round(x) + i * scale, Math.round(y) + j * scale, scale, scale, colours[ch], a)),
    );
  }
}

const wrap = (v, m) => ((v % m) + m) % m;
const phase = (t, k = 1, offset = 0) => Math.sin(TAU * (k * t) / FRAMES + offset);

// ---------------------------------------------------------------------------
// Scenes. Each gets the frame number t (0…FRAMES-1) and draws one frame.
// ---------------------------------------------------------------------------

const PARTY = ["#ff5d8f", "#ffd23f", "#3bceac", "#5e9bff", "#ff8c42", "#c77dff", "#ffffff"].map(hex);

function confetti() {
  const r = mulberry32(11);
  const bits = Array.from({ length: 90 }, () => ({
    x: r() * W,
    y: r() * H,
    k: r() < 0.5 ? 1 : 2, // times down the picture per loop
    c: PARTY[Math.floor(r() * PARTY.length)],
    sway: 1 + r() * 3,
    p: r() * TAU,
    spin: Math.floor(r() * 4),
  }));
  return (g, t) => {
    g.bands("#2b1055", "#7a2a8a");
    for (const b of bits) {
      const y = wrap(b.y + (t * H * b.k) / FRAMES, H);
      const x = wrap(b.x + phase(t, 1, b.p) * b.sway, W);
      // tumbling: the piece shows its edge or its face
      const s = (b.spin + Math.floor(t / 3)) % 4;
      if (s === 0) g.rect(x, y, 3, 2, b.c);
      else if (s === 1) g.rect(x, y, 1, 2, b.c);
      else if (s === 2) g.rect(x, y, 2, 3, b.c);
      else g.rect(x, y, 2, 1, b.c);
    }
  };
}

function skyline(g, r, base, colour, lit) {
  let x = 0;
  while (x < W) {
    const w = 6 + Math.floor(r() * 10);
    const h = 8 + Math.floor(r() * 18);
    g.rect(x, base - h, w, h, colour);
    for (let wy = base - h + 2; wy < base - 2; wy += 3)
      for (let wx = x + 1; wx < x + w - 1; wx += 2) if (r() < 0.3) g.px(wx, wy, lit);
    x += w + (r() < 0.3 ? 1 : 0);
  }
}

function fireworks() {
  const r = mulberry32(7);
  const stars = Array.from({ length: 40 }, () => ({ x: r() * W, y: r() * 45, p: r() * TAU }));
  const bursts = [
    { x: 30, y: 22, start: 0, c: PARTY[0] },
    { x: 84, y: 18, start: 8, c: PARTY[1] },
    { x: 58, y: 32, start: 16, c: PARTY[2] },
  ];
  return (g, t) => {
    g.bands("#050816", "#262a63");
    for (const s of stars) g.px(s.x, s.y, hex("#ffffff"), 0.4 + 0.4 * phase(t, 2, s.p));
    for (const b of bursts) {
      const age = wrap(t - b.start, FRAMES);
      if (age >= FRAMES - 5) {
        // the rocket going up
        const k = (age - (FRAMES - 5)) / 5;
        const y = H - 10 - (H - 10 - b.y) * k;
        g.rect(b.x, y, 1, 2, hex("#ffe8a3"));
        g.px(b.x, y + 3, hex("#ff8c42"), 0.6);
      } else if (age < 15) {
        const radius = 2 + age * 1.9;
        const fade = Math.min(1, 1.25 - age / 15);
        const light = mix(b.c, [255, 255, 255], 0.45);
        for (let i = 0; i < 24; i++) {
          const angle = (i / 24) * TAU;
          const drop = age * age * 0.035; // sparks fall a little
          for (const [back, a] of [[0, 1], [1.5, 0.75], [3.5, 0.4], [6, 0.2]]) {
            if (radius - back < 1) continue;
            g.px(b.x + Math.cos(angle) * (radius - back), b.y + Math.sin(angle) * (radius - back) + drop, back ? b.c : light, fade * a);
          }
        }
        if (age < 4) g.glow(b.x, b.y, 8, light, 0.7);
      }
    }
    skyline(g, mulberry32(3), H, hex("#0b0d1f"), hex("#ffd166"));
  };
}

const BALLOON = ["..XXX..", ".XXXXX.", "XWXXXXX", "XWXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...D..."];

function balloons() {
  const r = mulberry32(5);
  const list = Array.from({ length: 10 }, (_, i) => ({
    x: 6 + (i * W) / 10 + r() * 4,
    y: r() * (H + 40),
    c: PARTY[i % 6],
    p: r() * TAU,
    big: i % 2 === 0,
  }));
  return (g, t) => {
    g.bands("#7cc8ff", "#e0f4ff");
    // a couple of still clouds
    for (const [cx, cy] of [[20, 14], [92, 26]]) {
      g.ellipse(cx, cy, 10, 3, hex("#ffffff"));
      g.ellipse(cx + 5, cy - 2, 6, 3, hex("#ffffff"));
    }
    for (const b of list) {
      const k = b.big ? 2 : 1;
      const y = wrap(b.y - (t * (H + 40)) / FRAMES, H + 40) - 24;
      const x = b.x + phase(t, 1, b.p) * 2;
      const dark = mix(b.c, [0, 0, 0], 0.35);
      g.sprite(BALLOON, x - 3 * k, y, { X: b.c, W: hex("#ffffff"), D: dark }, 1, k);
      for (let s = 0; s < 9 * k; s++) g.px(x + Math.round(Math.sin(s / 2 + (TAU * t) / FRAMES) * 0.8), y + 8 * k + s, hex("#8a8a8a"));
    }
  };
}

function discoBall() {
  const r = mulberry32(9);
  const spots = Array.from({ length: 14 }, () => ({ a: r() * TAU, d: 20 + r() * 40, c: PARTY[Math.floor(r() * 6)], k: r() < 0.5 ? 1 : -1 }));
  return (g, t) => {
    g.bands("#12002b", "#3d0a5b");
    const cx = W / 2;
    const cy = 22;
    // light spots sweeping round the room
    for (const s of spots) {
      const a = s.a + (s.k * TAU * t) / FRAMES;
      g.disc(cx + Math.cos(a) * s.d * 1.3, cy + 26 + Math.sin(a) * s.d * 0.45, 2.5, s.c, 0.8);
    }
    // beams
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + (TAU * t) / FRAMES;
      g.line(cx, cy, cx + Math.cos(a) * 90, cy + Math.abs(Math.sin(a)) * 70 + 10, PARTY[i], 0.18);
    }
    g.line(cx, 0, cx, cy - 13, hex("#cccccc"));
    // the ball: tiles that turn as it spins
    for (let y = -12; y <= 12; y++)
      for (let x = -12; x <= 12; x++) {
        if (x * x + y * y > 144) continue;
        const col = Math.floor((x + 12) / 3);
        const row = Math.floor((y + 12) / 3);
        const shade = (col + row + Math.floor(t / 2)) % 4;
        const base = [hex("#f4f4f8"), hex("#b9bcc8"), hex("#8a8ea0"), hex("#dfe2ea")][shade];
        const edge = (x + 12) % 3 === 0 || (y + 12) % 3 === 0;
        g.px(cx + x, cy + y, edge ? hex("#5b5f70") : base);
      }
    // glints
    for (let i = 0; i < 3; i++) {
      if ((t + i * 8) % FRAMES < 4) {
        const gx = cx - 6 + i * 6;
        const gy = cy - 5 + (i % 2) * 7;
        g.px(gx, gy, hex("#ffffff"));
        g.px(gx - 1, gy, hex("#ffffff"), 0.7);
        g.px(gx + 1, gy, hex("#ffffff"), 0.7);
        g.px(gx, gy - 1, hex("#ffffff"), 0.7);
        g.px(gx, gy + 1, hex("#ffffff"), 0.7);
      }
    }
  };
}

function cake() {
  const r = mulberry32(13);
  const dots = Array.from({ length: 30 }, () => ({ x: r() * W, y: r() * 50 }));
  const sparkles = Array.from({ length: 10 }, () => ({ x: r() * W, y: 4 + r() * 40, p: Math.floor(r() * FRAMES) }));
  return (g, t) => {
    g.bands("#ffc2d4", "#ff8fab");
    for (const d of dots) g.rect(d.x, d.y, 2, 2, hex("#ffffff"), 0.35);
    // table and plate
    g.rect(0, 68, W, 12, hex("#8c4a2f"));
    g.rect(0, 68, W, 1, hex("#a9603f"));
    g.ellipse(60, 68, 40, 4, hex("#f6f6f6"));
    // the cake
    g.rect(28, 46, 64, 21, hex("#7b3f26"));
    g.rect(28, 54, 64, 3, hex("#ff9eb7"));
    g.rect(28, 44, 64, 5, hex("#fff3e6"));
    for (let x = 30; x < 92; x += 6) g.rect(x, 49, 3, 2 + ((x / 6) % 3), hex("#fff3e6"));
    for (let x = 32; x < 90; x += 8) g.px(x, 60, PARTY[(x / 8) % 5 | 0]);
    // candles with flickering flames
    for (let i = 0; i < 5; i++) {
      const x = 36 + i * 12;
      g.rect(x, 34, 3, 10, hex("#ffffff"));
      for (let y = 34; y < 44; y += 3) g.rect(x, y, 3, 1, PARTY[i]);
      const flick = phase(t, 3, i * 1.7);
      const fh = 4 + Math.round(flick * 1.5);
      g.glow(x + 1, 30, 7, hex("#ffd166"), 0.35);
      g.rect(x + 1, 33 - fh, 1, fh, hex("#ff8c42"));
      g.rect(x, 33 - fh + 1, 3, fh - 2, hex("#ffb347"));
      g.rect(x + 1, 32 - Math.max(1, fh - 2), 1, Math.max(1, fh - 2), hex("#fff3b0"));
    }
    for (const s of sparkles) {
      const age = wrap(t - s.p, FRAMES);
      if (age < 6) {
        const a = 1 - Math.abs(age - 3) / 3;
        g.px(s.x, s.y, hex("#ffffff"), a);
        if (age > 1 && age < 5) {
          g.px(s.x - 1, s.y, hex("#ffffff"), a * 0.6);
          g.px(s.x + 1, s.y, hex("#ffffff"), a * 0.6);
          g.px(s.x, s.y - 1, hex("#ffffff"), a * 0.6);
          g.px(s.x, s.y + 1, hex("#ffffff"), a * 0.6);
        }
      }
    }
  };
}

function starryNight() {
  const r = mulberry32(17);
  const stars = Array.from({ length: 80 }, () => ({ x: r() * W, y: r() * 58, p: r() * TAU, big: r() < 0.12 }));
  return (g, t) => {
    g.bands("#070b24", "#2c2d63", 0, H, 10);
    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * phase(t, 2, s.p));
      g.px(s.x, s.y, hex("#ffffff"), a);
      if (s.big && a > 0.8) {
        g.px(s.x - 1, s.y, hex("#ffffff"), 0.5);
        g.px(s.x + 1, s.y, hex("#ffffff"), 0.5);
        g.px(s.x, s.y - 1, hex("#ffffff"), 0.5);
        g.px(s.x, s.y + 1, hex("#ffffff"), 0.5);
      }
    }
    // the moon
    g.disc(96, 16, 7, hex("#fff6c7"));
    g.disc(99, 14, 6, hex("#1a1d47"));
    // a shooting star in the middle of the loop
    if (t >= 6 && t < 14) {
      const k = (t - 6) / 8;
      const x = 100 - k * 70;
      const y = 6 + k * 22;
      for (let i = 0; i < 9; i++) g.px(x + i, y - i * 0.32, hex("#ffffff"), 1 - i / 9);
    }
    // hills
    for (let x = 0; x < W; x++) {
      const h = 10 + Math.round(Math.sin(x / 13) * 4 + Math.sin(x / 5.3) * 1.5);
      g.rect(x, H - h, 1, h, hex("#0d1030"));
    }
  };
}

function partyLights() {
  const r = mulberry32(21);
  const bokeh = Array.from({ length: 14 }, () => ({ x: r() * W, y: 30 + r() * 50, c: PARTY[Math.floor(r() * 6)], s: 3 + r() * 4, p: r() * TAU }));
  return (g, t) => {
    g.bands("#141a3a", "#2a1846");
    for (const b of bokeh) g.disc(b.x, b.y, b.s, b.c, 0.12 + 0.06 * phase(t, 1, b.p));
    // two strings of lights, sagging
    for (const [y0, sag, offset] of [[8, 14, 0], [30, 12, 1]]) {
      const pts = [];
      for (let x = 0; x <= W; x++) pts.push([x, y0 + sag * (1 - ((x - W / 2) / (W / 2)) ** 2)]);
      for (const [x, y] of pts) g.px(x, y, hex("#3b3b3b"));
      for (let i = 0; i < 15; i++) {
        const x = 4 + i * 8 + offset * 4;
        const y = y0 + sag * (1 - ((x - W / 2) / (W / 2)) ** 2);
        const c = PARTY[(i + offset) % 6];
        // chasing: one bulb in three is bright, and the bright ones move along
        const on = (i + Math.floor(t / 2)) % 3 === 0;
        g.rect(x, y + 1, 1, 1, hex("#555555"));
        if (on) g.glow(x, y + 4, 6, c, 0.5);
        g.ellipse(x, y + 4, 1.5, 2.2, on ? mix(c, [255, 255, 255], 0.35) : mix(c, [0, 0, 0], 0.45));
      }
    }
    // pennants
    for (let i = 0; i < 12; i++) {
      const x = 2 + i * 10;
      const y = 56 + Math.round(phase(t, 1, i) * 1);
      const c = PARTY[i % 6];
      for (let j = 0; j < 6; j++) g.rect(x + j / 2, y + j, 6 - j, 1, c);
    }
    g.line(0, 56, W, 56, hex("#dddddd"), 0.6);
  };
}

function glass(g, x, y, liquid) {
  const rim = hex("#e8f4ff");
  // a tall flute: narrow at the foot of the bowl, wider at the top
  for (let j = 0; j < 26; j++) {
    const half = 7 - Math.floor(j / 6);
    g.px(x - half, y + j, rim, 0.95);
    g.px(x + half, y + j, rim, 0.95);
    if (j > 5) g.rect(x - half + 1, y + j, half * 2 - 1, 1, liquid, 0.9);
    if (j > 5 && j < 20) g.px(x - half + 2, y + j, hex("#fffbe6"), 0.6);
  }
  g.rect(x - 3, y + 26, 7, 1, rim);
  g.rect(x, y + 27, 1, 10, rim);
  g.rect(x - 6, y + 37, 13, 2, rim);
}

function cheers() {
  const r = mulberry32(23);
  const bubbles = Array.from({ length: 20 }, () => ({ side: r() < 0.5 ? 0 : 1, dx: Math.floor(r() * 7) - 3, y: r() * 16, k: r() < 0.5 ? 1 : 2 }));
  const bokeh = Array.from({ length: 12 }, () => ({ x: r() * W, y: r() * H, s: 3 + r() * 5 }));
  const sparks = Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * TAU }));
  return (g, t) => {
    g.bands("#2b1240", "#7a3b63");
    // they meet in the middle of the loop, then part again
    for (const b of bokeh) g.disc(b.x, b.y, b.s, hex("#ffd36b"), 0.1);
    const gap = 2 + 22 * (0.5 + 0.5 * Math.cos((TAU * t) / FRAMES));
    const lx = 60 - gap / 2 - 7;
    const rx = 60 + gap / 2 + 7;
    const gold = hex("#ffd36b");
    glass(g, lx, 20, gold);
    glass(g, rx, 20, gold);
    for (const b of bubbles) {
      const x = (b.side ? rx : lx) + b.dx;
      const y = 44 - wrap(b.y + (t * 16 * b.k) / FRAMES, 16);
      g.px(x, y, hex("#fffbe6"));
    }
    if (gap < 8) {
      for (const s of sparks) {
        const d = 7 + (8 - gap) * 1.4;
        g.px(60 + Math.cos(s.a) * d, 22 + Math.sin(s.a) * d * 0.7, hex("#ffffff"));
        g.px(60 + Math.cos(s.a) * (d - 2), 22 + Math.sin(s.a) * (d - 2) * 0.7, hex("#fff3b0"), 0.6);
      }
      g.glow(60, 22, 10, hex("#fff3b0"), 0.7);
    }
  };
}

function campfire() {
  const r = mulberry32(29);
  const stars = Array.from({ length: 35 }, () => ({ x: r() * W, y: r() * 36, p: r() * TAU }));
  const sparks = Array.from({ length: 14 }, () => ({ x: 52 + r() * 16, y: r() * 40, k: r() < 0.5 ? 1 : 2, p: r() * TAU }));
  return (g, t) => {
    g.bands("#0a0f2a", "#1f2a4f", 0, 60);
    for (const s of stars) g.px(s.x, s.y, hex("#ffffff"), 0.3 + 0.3 * phase(t, 1, s.p));
    // pines
    for (const [x, h] of [[8, 26], [20, 20], [100, 24], [112, 30]]) {
      for (let j = 0; j < h; j++) g.rect(x - Math.floor(j / 3), 60 - h + j, Math.floor(j / 3) * 2 + 1, 1, hex("#0c1f1a"));
    }
    g.rect(0, 60, W, 20, hex("#1b1410"));
    g.glow(60, 64, 22, hex("#ff8c42"), 0.45 + 0.1 * phase(t, 3));
    // logs
    g.line(44, 70, 76, 64, hex("#6b3f22"));
    g.line(44, 71, 76, 65, hex("#4a2a15"));
    g.line(44, 64, 76, 70, hex("#7a4a28"));
    g.line(44, 65, 76, 71, hex("#4a2a15"));
    // flames: columns whose height wobbles
    for (let x = 48; x <= 72; x++) {
      const d = 1 - Math.abs(x - 60) / 13;
      const h = Math.max(0, d * 20 + phase(t, 4, x * 0.9) * 3 + phase(t, 2, x * 0.37) * 2);
      for (let j = 0; j < h; j++) {
        const k = j / h;
        const c = k < 0.4 ? hex("#ffe066") : k < 0.75 ? hex("#ff9f1c") : hex("#e63946");
        g.px(x, 66 - j, c);
      }
    }
    for (const s of sparks) {
      const y = 60 - wrap(s.y + (t * 40 * s.k) / FRAMES, 40);
      g.px(s.x + phase(t, 2, s.p) * 2, y, hex("#ffd166"), y > 30 ? 1 : 0.5);
    }
  };
}

function beach() {
  return (g, t) => {
    g.bands("#ff7e5f", "#feb47b", 0, 40, 6);
    // the sun, half sunk
    g.disc(60, 40, 12, hex("#fff1a8"));
    g.bands("#2a6f97", "#3c9ad1", 40, 62, 4);
    // the sun's path on the water, shimmering
    for (let y = 41; y < 62; y += 2) {
      const w = 14 - (y - 41) * 0.35;
      const shift = Math.round(phase(t, 2, y) * 2);
      g.rect(60 - w / 2 + shift, y, w, 1, hex("#ffe29a"), 0.7);
    }
    // sand, and a wave washing in and out
    g.rect(0, 62, W, 18, hex("#f2d49b"));
    const reach = 4 + 3 * (0.5 + 0.5 * Math.sin((TAU * t) / FRAMES));
    for (let x = 0; x < W; x++) {
      const edge = 62 + reach + Math.round(Math.sin(x / 6 + (TAU * t) / FRAMES) * 1.2);
      g.rect(x, 62, 1, edge - 62, hex("#e9f7ff"), 0.85);
    }
    // palm tree
    g.line(14, 80, 20, 40, hex("#3b2414"));
    g.line(15, 80, 21, 40, hex("#3b2414"));
    for (const [dx, dy] of [[-14, 6], [-10, -2], [12, -1], [14, 7], [2, -6]]) {
      const sway = phase(t, 1) * 1.2;
      g.line(20, 40, 20 + dx + sway, 40 + dy, hex("#1e4d2b"));
      g.line(20, 41, 20 + dx + sway, 41 + dy, hex("#1e4d2b"));
    }
  };
}

function snowfall() {
  const r = mulberry32(31);
  const flakes = Array.from({ length: 70 }, () => ({ x: r() * W, y: r() * H, k: r() < 0.6 ? 1 : 2, p: r() * TAU, big: r() < 0.2 }));
  return (g, t) => {
    g.bands("#8fb8e0", "#e3f0ff");
    // hills
    for (let x = 0; x < W; x++) {
      const h = 18 + Math.round(Math.sin(x / 17) * 5);
      g.rect(x, H - h, 1, h, hex("#f7fbff"));
      g.px(x, H - h, hex("#c9dcf0"));
    }
    // pines with snow on them
    for (const [x, h] of [[18, 30], [32, 22], [88, 26], [104, 34]]) {
      const base = H - 16;
      g.rect(x, base, 2, 4, hex("#5a3a22"));
      for (let j = 0; j < h; j++) {
        const half = Math.floor(j / 2.6);
        g.rect(x - half, base - h + j, half * 2 + 2, 1, hex("#1d5c3a"));
        if (j % 6 === 5) g.rect(x - half, base - h + j, half * 2 + 2, 1, hex("#ffffff"));
      }
    }
    // a cabin with a warm window
    g.rect(54, 50, 18, 14, hex("#7a4a2a"));
    for (let j = 0; j < 7; j++) g.rect(52 + j, 49 - j, 22 - j * 2, 1, hex("#ffffff"));
    g.rect(60, 54, 5, 5, hex("#ffd166"));
    g.glow(62, 56, 6, hex("#ffd166"), 0.25 + 0.05 * phase(t, 2));
    for (const f of flakes) {
      const y = wrap(f.y + (t * H * f.k) / FRAMES, H);
      const x = wrap(f.x + phase(t, 1, f.p) * 2, W);
      g.px(x, y, hex("#ffffff"));
      if (f.big) {
        g.px(x + 1, y, hex("#ffffff"), 0.7);
        g.px(x, y + 1, hex("#ffffff"), 0.7);
      }
    }
  };
}

const HEART = [".XX.XX.", "XWXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
const HEART_SMALL = ["X.X", "XXX", ".X."];

function hearts() {
  const r = mulberry32(37);
  const list = Array.from({ length: 24 }, () => ({
    x: r() * W,
    y: r() * (H + 10),
    big: r() < 0.45,
    c: [hex("#ff3e6c"), hex("#ff7aa2"), hex("#ffffff"), hex("#d61f69")][Math.floor(r() * 4)],
    p: r() * TAU,
    k: r() < 0.5 ? 1 : 2,
  }));
  return (g, t) => {
    g.bands("#ff9ebd", "#ffd6e3");
    for (const h of list) {
      const y = wrap(h.y - (t * (H + 10) * h.k) / FRAMES, H + 10) - 6;
      const x = wrap(h.x + phase(t, 1, h.p) * 3, W);
      if (h.big) g.sprite(HEART, x, y, { X: h.c, W: hex("#ffffff") });
      else g.sprite(HEART_SMALL, x, y, { X: h.c });
    }
  };
}

function danceFloor() {
  return (g, t) => {
    g.bands("#0d0221", "#26074a", 0, 40);
    const step = Math.floor(t / 3);
    // the floor: lit tiles in a pattern that changes every few frames
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 10; col++) {
        const lit = (row * 3 + col * 7 + step * 5) % 4 === 0 || (row + col + step) % 5 === 0;
        const c = PARTY[(row + col + step) % 6];
        g.rect(col * 12 + 1, 40 + row * 8 + 1, 10, 6, lit ? c : mix(c, [10, 5, 30], 0.82));
      }
    // beams from the top corners
    for (const [x0, k] of [[0, 1], [W, -1]]) {
      const a = Math.PI / 2 + k * (0.5 + 0.35 * Math.sin((TAU * t) / FRAMES));
      for (let w = -1; w <= 1; w++) g.line(x0 + w, 0, x0 + Math.cos(a) * 100 * -k + w, Math.sin(a) * 100, PARTY[k > 0 ? 5 : 2], 0.25);
    }
    // a small disco ball
    g.line(60, 0, 60, 6, hex("#aaaaaa"));
    for (let y = -6; y <= 6; y++)
      for (let x = -6; x <= 6; x++)
        if (x * x + y * y <= 36) g.px(60 + x, 12 + y, ((x + y + step) & 3) === 0 ? hex("#ffffff") : hex("#a7adc2"));
  };
}

function equalizer() {
  return (g, t) => {
    g.bands("#05010f", "#160a33");
    for (let x = 0; x < W; x += 10) g.line(x, 0, x, H, hex("#3a1d6e"), 0.35);
    for (let y = 0; y < H; y += 10) g.line(0, y, W, y, hex("#3a1d6e"), 0.35);
    const bars = 14;
    for (let i = 0; i < bars; i++) {
      const level = 0.5 + 0.28 * phase(t, 2, i * 0.9) + 0.18 * phase(t, 3, i * 2.1);
      const h = Math.round(6 + level * 50);
      const x = 6 + i * 8;
      for (let j = 0; j < h; j += 3) {
        const k = j / 56;
        const c = k < 0.5 ? hex("#3bceac") : k < 0.8 ? hex("#ffd23f") : hex("#ff5d8f");
        g.rect(x, H - 8 - j, 6, 2, c);
      }
      g.rect(x, H - 8 - h - 3, 6, 1, hex("#ffffff"));
    }
    // a note floating up
    const ny = 28 - ((t * 20) / FRAMES);
    const nx = 96 + Math.round(phase(t, 1) * 2);
    g.rect(nx, ny, 1, 8, hex("#ffffff"));
    g.rect(nx + 1, ny, 3, 1, hex("#ffffff"));
    g.rect(nx + 3, ny + 1, 1, 2, hex("#ffffff"));
    g.ellipse(nx - 1, ny + 8, 2, 1.4, hex("#ffffff"));
  };
}

const SCENES = [
  ["confetti-fall", "Confetti", confetti],
  ["fireworks-show", "Fireworks show", fireworks],
  ["balloons-up", "Balloons", balloons],
  ["disco-ball", "Disco ball", discoBall],
  ["birthday-cake", "Birthday cake", cake],
  ["starry-night", "Starry night", starryNight],
  ["party-lights", "Party lights", partyLights],
  ["cheers-glasses", "Cheers", cheers],
  ["campfire-night", "Campfire", campfire],
  ["beach-sunset", "Beach sunset", beach],
  ["snowfall", "Snowfall", snowfall],
  ["hearts", "Hearts", hearts],
  ["dance-floor", "Dance floor", danceFloor],
  ["equalizer", "Music", equalizer],
];

/** Each pixel doubled, so the GIF still looks sharp where it isn't drawn pixelated. */
function upscale(d) {
  const out = Buffer.alloc(W * SCALE * H * SCALE * 4);
  for (let y = 0; y < H * SCALE; y++)
    for (let x = 0; x < W * SCALE; x++) {
      const i = (Math.floor(y / SCALE) * W + Math.floor(x / SCALE)) * 4;
      const o = (y * W * SCALE + x) * 4;
      out[o] = d[i];
      out[o + 1] = d[i + 1];
      out[o + 2] = d[i + 2];
      out[o + 3] = 255;
    }
  return out;
}

mkdirSync(OUT, { recursive: true });
const list = [];
for (const [id, label, make] of SCENES) {
  const draw = make();
  const frames = [];
  for (let t = 0; t < FRAMES; t++) {
    const g = new Canvas();
    draw(g, t);
    frames.push(upscale(g.d));
  }
  const tall = Buffer.concat(frames);
  const file = `${OUT}/${id}.gif`;
  await sharp(tall, { raw: { width: W * SCALE, height: H * SCALE * FRAMES, channels: 4, pageHeight: H * SCALE } })
    .gif({ delay: DELAY, loop: 0, dither: 0, colours: 96, effort: 10, interFrameMaxError: 0, interPaletteMaxError: 6 })
    .toFile(file);
  list.push({ id, label });
  console.log(file);
}

writeFileSync(
  "src/lib/event-gifs.ts",
  `/**
 * Animated event pictures (made by scripts/event-gifs.mjs): pixel-art GIFs
 * drawn by the script itself, 240 × 160, looping, in
 * public/event-presets/anim/<id>.gif. Original work, nothing to license.
 */
export const EVENT_GIFS: readonly { id: string; label: string }[] = ${JSON.stringify(list, null, 2)};
`,
);
console.log(`${list.length} animated pictures.`);

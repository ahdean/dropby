/**
 * The wild things in the story's scenery, painted in code (paint.ts): skies,
 * clouds, mountains, water, woods, trees, rocks, sand and grass. The light
 * comes from the upper left.
 */
import { clamp, clear, cloudy, dice, hash, lerp, mixInk, Pic, plain, rough, step, tone, wavy, type Ink, type Lit, type Pt, type Time } from "./paint";

// --- The sky ------------------------------------------------------------------------------

const SKY: Record<Time, string[]> = {
  day: ["#3f8fdb", "#559fe2", "#6eb0e9", "#89c1ee", "#a6d2f3", "#c3e2f7", "#dceff9"],
  morning: ["#6aa6de", "#86b9e6", "#a4cbec", "#c3dcee", "#dfe8e6", "#f3ead2", "#fbe6bd"],
  afternoon: ["#4f93d2", "#70a8da", "#95bddd", "#bcd0d8", "#dfd8c4", "#f2d3a2", "#f8c583"],
  sunset: ["#2d2d68", "#4a3a7e", "#74498c", "#a85a88", "#d9707a", "#f1935f", "#fbbf68"],
  night: ["#070b20", "#0a112b", "#0f1938", "#152247", "#1c2d57", "#253967", "#304676"],
  dawn: ["#2b3270", "#454487", "#6c5595", "#9c6a9a", "#d08492", "#f0a87f", "#fdd08a"],
};
/** The colour the far distance fades into. */
export const HAZE: Record<Time, string> = { day: "#cfe6f4", morning: "#eee6d4", afternoon: "#f0d3a8", sunset: "#e58a6c", night: "#26396a", dawn: "#e5a08c" };

/** The sky down to the horizon, with the sun or the moon where it's asked for. */
export function sky(p: Pic, time: Time, horizon: number, disc?: { x: number; y: number; r?: number }) {
  const ramp = plain(...SKY[time]);
  p.fill(0, horizon, (x, y) => tone(ramp, y / horizon + (cloudy(x / 90, y / 14, 5) - 0.5) * 0.07, x, y, 0.75));
  if (!disc) return;
  const { x: cx, y: cy, r = 17 } = disc;
  const moon = time === "night";
  const halo = plain(moon ? "#8fa6d8" : time === "day" ? "#fff8d0" : "#ffe9a8")[0];
  p.oval(cx, cy, r * 5, r * 5, (x, y) => {
    const d = Math.hypot(x - cx, y - cy) / r;
    const k = clamp((5 - d) / 4) ** 2 * (moon ? 0.3 : 0.5);
    // (in rings, the way a small palette would)
    return clear(halo, Math.round(k * 9 + (hash(x, y, 3) - 0.5) * 0.5) / 9);
  });
  if (moon) {
    const face = plain("#aab4c8", "#ccd2dc", "#e8e8e0", "#f8f4e2");
    p.oval(cx, cy, r, r, (x, y) => tone(face, 0.95 - Math.hypot(x - cx + r * 0.35, y - cy + r * 0.35) / (r * 3.2) - (rough(x / 7, y / 7, 8, 2) > 0.62 ? 0.32 : 0), x, y, 0.4));
  } else {
    const face = plain(...(time === "sunset" ? ["#ffb052", "#ffcf6a", "#ffe79a"] : time === "dawn" ? ["#ffc46a", "#ffdf8c", "#fff3bc"] : ["#ffe27a", "#fff0a4", "#fffbe0"]));
    p.oval(cx, cy, r, r, (x, y) => tone(face, 1.15 - Math.hypot(x - cx, y - cy) / r, x, y, 0.5));
  }
}

/** Where the stars are, for the stage to make some of them twinkle: x, y, brightness. */
export function starsIn(w: number, h: number, n: number, seed = 4): [number, number, number][] {
  const d = dice(seed);
  return Array.from({ length: n }, () => [Math.floor(d() * w), Math.floor(d() ** 1.25 * h), d()] as [number, number, number]);
}

const CLOUD: Record<Time, string[]> = {
  day: ["#a9c9e2", "#c5dcec", "#e2eef6", "#f6fafc", "#ffffff"],
  morning: ["#b4bfd6", "#d4d2dc", "#f0e2d8", "#fbf0e0", "#fffaf0"],
  afternoon: ["#b2a6b8", "#d6bab8", "#f0d2b6", "#fbe6c4", "#fff5de"],
  sunset: ["#5a3c78", "#8a4a80", "#c4627c", "#ee8a6c", "#ffc07c"],
  night: ["#121c3c", "#182548", "#1f2e56", "#283964", "#344672"],
  dawn: ["#5c4a86", "#8a6296", "#c07f98", "#eea48c", "#ffd0a0"],
};
/** A heap of cloud, flat underneath, this wide. */
export function cloud(w: number, time: Time, seed = 1): Pic {
  const h = Math.round(w * 0.42);
  const p = new Pic(w, h);
  const ramp = plain(...CLOUD[time]);
  const d = dice(seed);
  const puffs: [number, number, number][] = [];
  const n = 5 + Math.round(w / 26);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const r = h * (0.2 + 0.3 * Math.sin(Math.PI * u) ** 0.8 * (0.65 + 0.5 * d()));
    puffs.push([r + u * (w - 2 * r), Math.max(r + 1, h - r * (0.72 + 0.8 * Math.sin(Math.PI * u) * d())), r]);
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = -1;
      for (const [cx, cy, r] of puffs) {
        const [u, v] = [(x - cx) / r, (y - cy) / r];
        const dd = u * u + v * v;
        const lump = 1 - 0.2 * rough(x / 9, y / 7, seed + 3, 2);
        if (dd > lump) continue;
        best = Math.max(best, 0.62 - v * 0.42 - u * 0.16 - dd * 0.12);
      }
      if (best < 0 || y > h - 2 - 2 * wavy(x / 11, seed)) continue;
      // under the sun the tops catch it; at dusk it lights them from below
      const from = time === "sunset" || time === "dawn" ? lerp(best, 1.05 - best * 0.75, step(0.35, 1, y / h) * 0.8) : best - 0.35 * step(0.62, 1, y / h);
      p.put(x, y, tone(ramp, from + (rough(x / 8, y / 5, seed, 2) - 0.5) * 0.22, x, y, 0.35));
    }
  return p;
}

// --- Far away --------------------------------------------------------------------------------

/** A range of mountains standing on `base`, as high as `high`; `far` (0–1) is how much the air hides them. */
export function mountains(p: Pic, l: Lit, base: number, high: number, seed: number, far: number, snow = 0.42) {
  const haze = plain(HAZE[l.time])[0];
  const fade = (list: Ink[], k: number) => list.map((c) => mixInk(c, haze, k));
  const rock = l.ramp("#3f4a66", "#52607c", "#6b7a92", "#8a97a8", "#a9b2ba");
  const ice = l.ramp("#8ea6c8", "#b4c6dc", "#dbe6f0", "#ffffff");
  const teeth = (x: number, s: number) => 1 - Math.abs(2 * wavy(x, s) - 1);
  const ridge = (x: number) => base - high * (0.18 + 0.52 * teeth(x / 88 + seed, seed) + 0.2 * teeth(x / 34 + 3, seed + 1) + 0.07 * teeth(x / 12, seed + 2) + 0.03 * hash(x >> 1, 1, seed));
  for (let x = 0; x < p.w; x++) {
    const top = ridge(x);
    const slope = ridge(x + 3) - ridge(x - 3);
    for (let y = Math.max(0, Math.round(top)); y < base; y++) {
      const d = y - top;
      // spurs run down from the ridge, lit on the side towards the light
      const spur = rough((x + d * 0.55) / 26, (y - x * 0.18) / 34, seed + 5, 3) - rough((x + 7 + d * 0.55) / 26, (y - x * 0.18) / 34, seed + 5, 3);
      const lit = clamp(0.48 - slope * 0.035 + spur * 2.6 - d * 0.0016);
      const cap = high * snow * (0.35 + 0.9 * rough(x / 15, y / 30, seed + 9, 2)) * step(base - high * 0.45, base - high * 0.85, top);
      const k = far + (1 - far) * 0.55 * step(0.25, 1, (y - (base - high)) / high);
      p.put(x, y, d < cap ? tone(fade(ice, k * 0.8), lit * 1.1 + 0.1, x, y, 0.3) : tone(fade(rock, k), lit, x, y, 0.3));
    }
  }
}

/** Low hills with woods on them, far enough away to be one soft colour. */
export function hills(p: Pic, l: Lit, base: number, high: number, seed: number, far: number, colours = ["#2f4a3a", "#3d5f44", "#4f7550", "#6a8d5e"]) {
  const haze = plain(HAZE[l.time])[0];
  const ramp = l.ramp(...colours).map((c) => mixInk(c, haze, far));
  const top = (x: number) => base - high * (0.35 + 0.65 * rough(x / 120 + seed, 0, seed, 3)) - 3 * hash(x >> 1, 0, seed) - (x % 5 < 2 ? 2 : 0);
  p.fill(top, base, (x, y) => tone(ramp, 0.86 - (y - top(x)) / (high * 1.1) + (rough(x / 7, y / 4, seed + 2, 2) - 0.5) * 0.7, x, y, 0.3));
}

/** A row of pines in the distance, standing on `base`. */
export function woods(p: Pic, l: Lit, base: number | ((x: number) => number), high: number, seed: number, far: number, x0 = 0, x1 = p.w, gap = 0.45) {
  const haze = plain(HAZE[l.time])[0];
  const ramp = l.ramp("#16302a", "#1f4032", "#2b5239", "#3b6841", "#55834b").map((c) => mixInk(c, haze, far));
  const foot = typeof base === "number" ? () => base : base;
  const d = dice(seed);
  const row: [number, number][] = [];
  for (let x = x0; x < x1; x += high * gap * (0.35 + d() * 0.55)) row.push([x, high * (0.55 + 0.45 * d()) * (0.8 + 0.4 * wavy(x / (high * 3), seed))]);
  // (the shortest in front)
  for (const [cx, h] of row.sort((a, b) => b[1] - a[1])) {
    const b = foot(cx);
    const w = h * 0.24;
    for (let y = 0; y < h; y++) {
      const u = y / h;
      const saw = ((y * 7) / h) % 1;
      const half = w * (0.1 + u * 0.9) * (0.62 + 0.42 * saw);
      for (let x = -half; x <= half; x++) p.put(cx + x, b - h + y, tone(ramp, 0.62 - (x / (w + 0.1)) * 0.36 - saw * 0.34 + (hash(Math.round(cx + x), y, seed) - 0.5) * 0.24, 0, 0));
    }
  }
}

/**
 * Noise over flat ground (or water) seen from a little above: broad and low
 * near us, finer and closer towards the horizon. `near` is 0 at the horizon
 * and 1 at our feet; `wide` how long the patches are for their height.
 */
export function flat(x: number, y: number, near: number, seed: number, small: number, big: number, wide: number, shift = 0): number {
  // (the size goes up in steps, each fading into the next, so nothing fans out from one side)
  const at = Math.log2(Math.max(1, (small + (big - small) * clamp(near)) / small));
  const i = Math.floor(at);
  const one = (k: number) => cloudy(x / (small * 2 ** k * wide) + k * 9.7 + shift, y / (small * 2 ** k), seed + k * 5);
  return lerp(one(i), one(i + 1), at - i);
}

// --- Water --------------------------------------------------------------------------------------

const WATER: Record<Time, { deep: string[]; glint: string }> = {
  day: { deep: ["#1f5f9c", "#2a70ae", "#3a84c0", "#5299ce", "#73b1dc", "#9ccbe9"], glint: "#e8f6ff" },
  morning: { deep: ["#3a719f", "#4b84b0", "#6299c0", "#82b0cc", "#a9c8d4", "#d5dcd2"], glint: "#fff6dc" },
  afternoon: { deep: ["#2f638f", "#42779f", "#5f8dab", "#8aa5ae", "#bdb9a4", "#e6c795"], glint: "#fff0c4" },
  sunset: { deep: ["#27275c", "#3b3370", "#5c4180", "#8a5284", "#c06a7c", "#ec956c"], glint: "#ffd890" },
  night: { deep: ["#081126", "#0c1833", "#112041", "#182b51", "#213862", "#2d4774"], glint: "#a8bfe8" },
  dawn: { deep: ["#2c3468", "#40467e", "#605890", "#8d6d98", "#c48a96", "#f0b48c"], glint: "#ffe6b0" },
};
export const glintOf = (time: Time) => plain(WATER[time].glint)[0];

/** The lake from the horizon down to `foot`, as a few pictures to show in turn. `sun`: where on it the sun or the moon glitters. */
export function water(w: number, h: number, time: Time, seed: number, sun?: number, shore?: string): Pic[] {
  const ramp = plain(...WATER[time].deep);
  const glint = glintOf(time);
  const dark = shore ? plain(shore)[0] : 0;
  const TURNS = 4;
  return Array.from({ length: TURNS }, (_, turn) => {
    const p = new Pic(w, h);
    const a = (turn / TURNS) * Math.PI * 2;
    const [ox, oy] = [Math.cos(a) * 0.45, Math.sin(a) * 0.45];
    for (let y = 0; y < h; y++) {
      // (ripples are smaller and closer the further off they are)
      const near = y / h;
      for (let x = 0; x < w; x++) {
        const n = flat(x, y + oy * 3, near, seed, 1.5, 6.5, 6.4, ox * 0.6) * 0.58 + flat(x, y - oy * 2, near, seed + 7, 0.9, 3.4, 5, -ox * 0.7) * 0.42;
        const v = 0.92 - 0.8 * near ** 0.62 + (n - 0.5) * (0.42 + 0.3 * near);
        let c = tone(ramp, v, x, y, 0.4);
        // the far shore, upside down
        if (dark && y < 15) c = mixInk(c, dark, clamp(0.72 - y / 17 + (n - 0.5) * 1.1) > 0.36 ? 0.55 : 0);
        if (sun !== undefined) {
          const wide = 9 + near * 58;
          const k = 1 - Math.abs(x - sun + (n - 0.5) * 16) / wide;
          if (k > 0 && n > 0.86 - k * 0.42) c = mixInk(c, glint, 0.45 + 0.5 * k);
        } else if (n > 0.86) c = mixInk(c, glint, 0.55);
        p.put(x, y, c);
      }
    }
    return p;
  });
}

// --- Trees ----------------------------------------------------------------------------------------

const PINE = ["#10271f", "#17362a", "#1f4731", "#2d5c39", "#437641", "#6a9750"];
const BARK = ["#2c1d18", "#432c21", "#5e3f2c", "#7d583c", "#9c7450"];

/** A pine `h` high standing at (cx, foot). `far`: how much the air hides it. */
export function pine(p: Pic, l: Lit, cx: number, foot: number, h: number, seed: number, far = 0) {
  const haze = plain(HAZE[l.time])[0];
  const green = l.ramp(...PINE).map((c) => mixInk(c, haze, far));
  const bark = l.ramp(...BARK).map((c) => mixInk(c, haze, far));
  const trunk = Math.max(2, h * 0.034);
  p.fill(() => foot - h * 0.55, (x) => foot + (Math.abs(x - cx) < trunk ? 1 : 2), (x, y) => tone(bark, 0.62 - ((x - cx) / trunk) * 0.34 + (cloudy(x / 1.6, y / 9, seed) - 0.5) * 0.7 - 0.4 * step(foot - h * 0.2, foot - h * 0.3, y)), cx - trunk, cx + trunk);
  const tiers = Math.max(6, Math.round(7 + h / 26));
  const lean = (hash(1, 0, seed) - 0.5) * h * 0.04;
  // from the lowest boughs up, each shading the ones below
  for (let i = tiers - 1; i >= 0; i--) {
    const u = i / (tiers - 1);
    const top = foot - h + h * 0.8 * (i / tiers);
    const tall = h * (0.12 + 0.075 * u);
    const mid = cx + lean * (1 - u);
    for (const side of [-1, 1]) {
      const w = h * (0.03 + 0.215 * u ** 0.86) * (0.82 + 0.34 * hash(i, side, seed));
      const drop = tall * (0.52 + 0.3 * hash(i, side + 3, seed));
      for (let dx = 0; dx <= w; dx++) {
        const k = dx / w;
        const x = mid + side * dx;
        // the bough hangs down, its tip turning up a little; needles hang from it in tufts
        const mainY = top + drop * k ** 0.8 - tall * 0.16 * step(0.72, 1, k);
        const tuft = 0.55 + 0.45 * Math.abs(Math.sin((dx / (2.6 + h * 0.012) + i * 1.7) * 1.3)) + 0.25 * (hash(Math.round(x), i, seed) - 0.5);
        const deep = Math.max(1.5, tall * (1.02 - 0.72 * k ** 1.4) * tuft);
        for (let y = 0; y < deep; y++) {
          const v = 0.74 - (y / deep) * 0.62 - (side > 0 ? 0.17 * k + 0.05 : -0.06) + (hash(Math.round(x), Math.round((mainY + y) / 2), seed + 1) - 0.5) * 0.3 + (y < 1.2 && k > 0.25 ? 0.14 : 0);
          p.put(x, mainY + y, tone(green, v));
        }
      }
    }
  }
  p.line([cx + lean, foot - h - 2], [cx + lean, foot - h + 4], green[3], 1);
}

/** Leaves in a heap: clumps lit from the upper left. */
export function leaves(p: Pic, ramp: readonly Ink[], clumps: readonly (readonly [number, number, number])[], seed: number, coarse = 2.4) {
  for (const [cx, cy, r] of clumps)
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const [u, v] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r];
        const d = Math.hypot(u, v);
        const n = cloudy(x / coarse, y / coarse, seed) * 0.6 + hash(x >> 1, y >> 1, seed + 1) * 0.4;
        if (d > 0.78 + 0.34 * n) continue;
        p.put(x, y, tone(ramp, 0.5 - u * 0.24 - v * 0.38 - 0.16 * d + (n - 0.5) * 0.62));
      }
}
const heap = (cx: number, cy: number, rx: number, ry: number, n: number, seed: number): [number, number, number][] => {
  const d = dice(seed);
  // (the ones at the back, higher up, first)
  return Array.from({ length: n }, () => {
    const a = d() * Math.PI * 2;
    const k = d() ** 0.6;
    return [cx + Math.cos(a) * rx * k * 0.72, cy + Math.sin(a) * ry * k * 0.72, Math.min(rx, ry) * (0.34 + 0.24 * d())] as [number, number, number];
  }).sort((a, b) => a[1] - b[1]);
};

const BIRCH = ["#2f5a2c", "#457634", "#62933f", "#86b04f", "#b2cc6c"];
/** A birch `h` high: white bark with its dark marks, light leaves. */
export function birch(p: Pic, l: Lit, cx: number, foot: number, h: number, seed: number, far = 0) {
  const haze = plain(HAZE[l.time])[0];
  const mix = (list: Ink[]) => list.map((c) => mixInk(c, haze, far));
  const bark = mix(l.ramp("#8d8a92", "#b9b6b8", "#dcd9d4", "#f6f2ea"));
  const mark = mix(l.ramp("#3a3230"))[0];
  const green = mix(l.ramp(...BIRCH));
  const thick = Math.max(3, h * 0.034);
  const lean = (hash(2, 0, seed) - 0.5) * h * 0.1;
  const crown = heap(cx + lean, foot - h * 0.72, h * 0.27, h * 0.3, 16, seed);
  leaves(p, green.map((c) => mixInk(c, l.c("#15301f"), 0.4)), crown.slice(0, 7), seed + 5);
  const mid = (k: number) => cx + lean * k ** 1.3;
  for (let y = 0; y < h * 0.7; y++) {
    const k = y / h;
    const half = (thick / 2) * (1.25 - k * 0.9);
    for (let x = -half; x < half; x++) {
      const m = hash(y >> 1, Math.round(x / 3), seed + 2) > 0.86 && hash(y, 3, seed) > 0.3;
      p.put(mid(k) + x, foot - y, m ? mark : tone(bark, 0.78 - (x / half) * 0.42));
    }
  }
  for (const [k, s] of [[0.5, -1], [0.56, 1], [0.62, -1]] as const) p.line([mid(k), foot - h * k], [mid(k) + s * h * 0.13, foot - h * (k + 0.13)], bark[1], thick * 0.4, 1);
  leaves(p, green, crown.slice(7), seed);
}

const BUSH = ["#1d3f26", "#2b5630", "#3f703a", "#5c8d45", "#82ab57"];
/** A bush, with berries if there are any. */
export function bush(p: Pic, l: Lit, cx: number, foot: number, w: number, h: number, seed: number, berries?: string) {
  const clumps = heap(cx, foot - h * 0.42, w * 0.56, h * 0.62, 12, seed);
  const q = new Pic(p.w, p.h);
  leaves(q, l.ramp(...BUSH), clumps, seed);
  q.fill(foot, p.h, 0);
  for (let y = 0; y < p.h; y++) for (let x = Math.max(0, Math.floor(cx - w)); x < Math.min(p.w, cx + w); x++) if (y < foot + (hash(x, 0, seed) > 0.5 ? 1 : 0)) p.put(x, y, q.px[y * q.w + x]);
  if (!berries) return;
  const [dark, bright, shine] = [l.c(berries), mixInk(l.c(berries), l.c("#ffffff"), 0.18), l.c("#ffe8e0")];
  const d = dice(seed + 40);
  for (let i = 0; i < w / 4; i++) {
    const [x, y] = [cx + (d() - 0.5) * w * 0.9, foot - h * (0.15 + 0.65 * d())];
    if (!q.at(x, y)) continue;
    p.box(x, y, 3, 3, dark);
    p.box(x, y, 2, 2, bright);
    p.put(x, y, shine);
  }
}

/** Ferns: fronds arching out from one place. */
export function fern(p: Pic, l: Lit, cx: number, foot: number, r: number, seed: number, dark = 0) {
  const ramp = l.ramp("#1c3f26", "#2f5f32", "#4a8240", "#72a653").map((c) => mixInk(c, l.c("#0d1a18"), dark));
  const d = dice(seed);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = lerp(-1.25, 1.25, (i + 0.3 * d()) / (n - 1));
    const long = r * (0.75 + 0.35 * d());
    for (let k = 0; k <= 1; k += 1 / long) {
      const x = cx + Math.sin(a) * long * k;
      const y = foot - Math.cos(a) * long * k * (1.25 - 0.62 * k * k) + Math.abs(Math.sin(a)) * long * 0.5 * k * k;
      const leaf = r * 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.92));
      for (let j = -leaf; j <= leaf; j++) if ((Math.round(k * long) + (j > 0 ? 1 : 0)) % 2 === 0 || Math.abs(j) < 1) p.put(x + j * 0.25 * Math.cos(a), y + Math.abs(j) * 0.55 + (j * Math.sin(a)) / 2, tone(ramp, 0.62 - (j / (leaf + 0.1)) * 0.2 + k * 0.18 - (a > 0 ? 0.16 : 0)));
    }
  }
}

// --- Ground ---------------------------------------------------------------------------------------

const GRASS = ["#2f5a2e", "#3f7036", "#52853d", "#689a46", "#83ae52", "#a4c266"];
/** A grassy ground below a line, with tufts; `worn` (0–1) is how bare it's been trodden at a place. */
export function meadow(p: Pic, l: Lit, top: (x: number) => number, seed: number, worn?: (x: number, y: number) => number, x0 = 0, x1 = p.w) {
  const green = l.ramp(...GRASS);
  const earth = l.ramp("#5c4630", "#76593a", "#917047", "#ab8957", "#c2a46d");
  const bare = (x: number, y: number) => (worn ? worn(x, y) + (rough(x / 13, y / 5, seed + 4, 2) - 0.5) * 0.9 : 0);
  p.fill(top, p.h, (x, y) => {
    const d = y - top(x);
    const n = flat(x, y, d / 130, seed, 5, 20, 3.4) * 0.6 + flat(x, y, d / 130, seed + 3, 2, 8, 3) * 0.4;
    if (bare(x, y) > 0.5) return tone(earth, 0.62 + (n - 0.5) * 1.1 - d * 0.0012, x, y, 0.35);
    return tone(green, 0.66 + (n - 0.5) * 1.15 - 0.22 * step(0, 90, d) - (d < 3 ? 0.12 : 0), x, y, 0.25);
  }, x0, x1);
  const d = dice(seed + 8);
  const many = ((x1 - x0) * (p.h - top((x0 + x1) / 2))) / 74;
  const tufts = Array.from({ length: many }, () => {
    const x = lerp(x0, x1, d());
    const y = top(x) + d() * (p.h - top(x));
    return [x, y, d()] as const;
  }).sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of tufts) {
    if (bare(x, y) > 0.42 - k * 0.12) continue;
    const near = clamp((y - top(x)) / 110);
    const tall = 2 + near * 5 * (0.6 + 0.6 * k);
    const blades = 2 + Math.round(near * 3);
    for (let i = 0; i < blades; i++) {
      const lean = (i - (blades - 1) / 2) * 0.55 + (hash(Math.round(x), i, seed) - 0.5) * 0.5;
      for (let j = 0; j < tall; j++) p.put(x + i * 1.4 + lean * j * 0.45, y - j, tone(green, 0.22 + 0.72 * (j / tall) + 0.12 * k));
    }
  }
}

/** Little flowers scattered in the grass. */
export function flowers(p: Pic, l: Lit, top: (x: number) => number, n: number, seed: number, ok: (x: number, y: number) => boolean = () => true) {
  const d = dice(seed);
  const kinds = [["#ffffff", "#f3c93f"], ["#f6cf46", "#c7842a"], ["#e98bb0", "#fff0c0"], ["#9a8be0", "#fff0c0"], ["#ec6a5a", "#ffd86a"]];
  for (let i = 0; i < n; i++) {
    const x = d() * p.w;
    const y = top(x) + 8 + d() * (p.h - top(x) - 12);
    const [petal, eye] = l.ramp(...kinds[Math.floor(d() * kinds.length)]);
    if (!ok(x, y)) continue;
    const big = y - top(x) > 45;
    p.line([x + 1, y + (big ? 6 : 3)], [x + 1, y + 1], l.c("#3f7036"));
    if (big) {
      p.box(x, y - 1, 3, 1, petal);
      p.box(x - 1, y, 5, 1, petal);
      p.box(x, y + 1, 3, 1, petal);
      p.put(x + 1, y, eye);
    } else p.box(x, y, 2, 2, petal);
  }
}

const SAND = ["#b08a58", "#c59f68", "#d8b67c", "#e7ca92", "#f2dcab", "#faebc6"];
/** Sand, everywhere `in` says, damp where it's near the water (`wet` 0–1). */
export function sand(p: Pic, l: Lit, inside: (x: number, y: number) => boolean, wet: (x: number, y: number) => number, seed: number) {
  const dry = l.ramp(...SAND);
  const damp = l.ramp("#7d6348", "#8f7453", "#a28661", "#b59a72");
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (!inside(x, y)) continue;
      const near = clamp((y - 180) / 140);
      const ripple = flat(x + 5 * Math.sin(y / 9), y + x * 0.05, near, seed, 2.4, 8, 5);
      const n = ripple * 0.7 + hash(x, y, seed) * 0.16 + rough(x / 60, y / 22, seed + 3, 2) * 0.34;
      const w = wet(x, y) + (ripple - 0.5) * 0.2;
      p.put(x, y, w > 0.5 ? tone(damp, 0.2 + n * 0.9, x, y, 0.3) : tone(dry, 0.16 + n * 0.86, x, y, 0.3));
    }
  // pebbles, bits of shell
  const d = dice(seed + 2);
  const grey = l.ramp("#6f6a6c", "#96918f", "#c3bdb4");
  for (let i = 0; i < (p.w * p.h) / 2600; i++) {
    const [x, y] = [d() * p.w, 185 + d() * (p.h - 190)];
    const r = 1 + d() * 2.6 * clamp((y - 170) / 120);
    if (!inside(x, y) || !inside(x - 6, y) || r < 1.2) continue;
    p.oval(x, y + 1, r + 0.6, r * 0.5, clear(l.c("#6b5238"), 0.5));
    p.oval(x, y, r, r * 0.62, (i, j) => tone(grey, 0.6 - (i - x) / (r * 3) - (j - y) / (r * 1.6)));
  }
}

const STONE = ["#3c3b48", "#52515e", "#6c6b75", "#89888d", "#a7a6a6", "#c8c6c0"];
/** A boulder standing at (cx, foot), in flat faces with moss on top if there is any. */
export function rock(p: Pic, l: Lit, cx: number, foot: number, w: number, h: number, seed: number, moss = 0) {
  const grey = l.ramp(...STONE);
  const green = l.ramp("#3a5a30", "#557a3a", "#789a48");
  const n = 11;
  const pts: Pt[] = Array.from({ length: n }, (_, i) => {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const k = 0.84 + 0.3 * hash(i, 0, seed);
    return [cx + Math.cos(a) * (w / 2) * k, foot + Math.sin(a) * h * k * (i === 0 || i === n - 1 ? 0 : 1)] as Pt;
  });
  // (settled into the ground: its foot is uneven and curves up at both ends)
  const sunk = Math.min(5, h * 0.12);
  for (let i = 1; i < 8; i++) pts.push([lerp(pts[n - 1][0], pts[0][0], i / 8), foot + Math.sin((i / 8) * Math.PI) * sunk + (hash(i, 5, seed) - 0.5) * sunk * 0.8]);
  const faces = Array.from({ length: 5 + Math.round((w * h) / 420) }, (_, i) => [cx + (hash(i, 1, seed) - 0.5) * w, foot - hash(i, 2, seed) * h, hash(i, 3, seed)] as const);
  p.poly(pts, (x, y) => {
    let [best, next, lit] = [1e9, 1e9, 0];
    for (const [fx, fy, v] of faces) {
      const d = Math.hypot(x - fx, (y - fy) * 1.4) + 3 * cloudy(x / 5, y / 5, seed);
      if (d < best) [next, best, lit] = [best, d, v];
      else if (d < next) next = d;
    }
    const [u, v] = [(x - cx) / (w / 2), (foot - y) / h];
    const high = v > 0.62 - 0.3 * rough(x / 6, y / 6, seed, 2) - moss * 0.3 && rough(x / 5, y / 4, seed + 6, 2) < moss;
    if (high) return tone(green, 0.5 + (hash(x, y, seed) - 0.5) * 0.7 - u * 0.3);
    return tone(grey, 0.44 - u * 0.24 + v * 0.26 + (lit - 0.5) * 0.42 - (next - best < 1.2 ? 0.24 : 0) + (hash(x, y, seed) - 0.5) * 0.12);
  });
}

/** Bare rock with nobody's hand in it: tall broken faces between ledges, cracks running down. `lift` lightens it (a top catching the sky). */
export function crag(l: Lit, seed: number, tall = 1) {
  const grey = l.ramp("#32313f", "#454453", "#5c5b68", "#77757e", "#939195", "#b2afad", "#cfccc4");
  const cells = new Map<string, [number, number, number, number]>();
  const cell = (i: number, j: number) => {
    const k = `${i},${j}`;
    let c = cells.get(k);
    if (!c) cells.set(k, (c = [(i + 0.1 + 0.8 * hash(i, j, seed)) * 58, (j + 0.1 + 0.8 * hash(i, j, seed + 1)) * 66 * tall, hash(i, j, seed + 2), hash(i, j, seed + 3) - 0.5]));
    return c;
  };
  return (x: number, y: number, lift = 0): Ink => {
    // (the faces' edges wander)
    const u = x + 26 * (rough(x / 34, y / 44, seed + 5, 3) - 0.5) + y * 0.16;
    const v = y + 30 * (rough(x / 40, y / 30, seed + 6, 3) - 0.5);
    let [best, next, lit, tip, cx] = [1e9, 1e9, 0, 0, 0];
    const [ci, cj] = [Math.floor(u / 58), Math.floor(v / (66 * tall))];
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      const [px, py, shade, lean] = cell(i, j);
      const d = Math.abs(u - px) * 1.25 + Math.abs(v - py) / tall;
      if (d < best) [next, best, lit, tip, cx] = [best, d, shade, lean, px];
      else if (d < next) next = d;
    }
    const edge = next - best;
    // each face is a plane: lighter towards the light, with smaller breaks in it
    const plane = -(u - cx) * (0.0052 + tip * 0.005) + (lit - 0.5) * 0.24;
    const breaks = (Math.round(rough((x + y * 0.3) / 11, y / 17, seed + 9, 3) * 5) / 5 - 0.5) * 0.42;
    const crack = edge < 1.7 && rough(x / 24, y / 24, seed + 12, 2) > 0.44 ? 0.3 : 0;
    const rim = edge > 1.7 && edge < 4.6 && u < cx ? 0.09 : 0;
    return tone(grey, 0.5 + lift + plane + breaks - crack + rim, x, y, 0.22);
  };
}

/** Reeds with their brown heads, growing at `foot`. */
export function reeds(p: Pic, l: Lit, x0: number, x1: number, foot: number, h: number, seed: number, thick = 0.3) {
  const green = l.ramp("#2c4a26", "#456a30", "#66893c", "#90a84e", "#b8c068");
  const head = l.ramp("#4a2c1c", "#6b4226", "#8e5c34");
  const d = dice(seed);
  for (let x = x0; x < x1; x += 1 / thick / (0.6 + 0.8 * d())) {
    const tall = h * (0.6 + 0.5 * d());
    const lean = (d() - 0.45) * 0.34;
    const f = foot + d() * 5;
    const shade = d() * 0.4;
    const w = 1 + (h > 60 ? 1 : 0);
    for (let j = 0; j < tall; j++) {
      const bend = lean * j + lean * 0.004 * j * j;
      p.box(x + bend, f - j, j < tall * 0.6 ? w : 1, 1, tone(green, 0.2 + shade + 0.45 * (j / tall)));
    }
    const top: Pt = [x + lean * tall + lean * 0.004 * tall * tall, f - tall];
    if (d() > 0.55) p.poly([[top[0] - 1.5, top[1] - 1], [top[0] + 2, top[1] - 1], [top[0] + 2, top[1] + h * 0.13], [top[0] - 1.5, top[1] + h * 0.13]], (q) => tone(head, q < top[0] ? 1 : 0.3));
    // a long leaf bending over
    if (d() > 0.4) {
      const [s, k] = [d() > 0.5 ? 1 : -1, 0.3 + 0.4 * d()];
      const from: Pt = [x + lean * tall * k, f - tall * k];
      p.path([from, [from[0] + s * h * 0.1, from[1] - h * 0.2], [from[0] + s * h * 0.24, from[1] - h * 0.16]], tone(green, 0.45 + shade), w, 1);
    }
  }
}

/** A fallen branch or a log lying from one place to another. */
export function log(p: Pic, l: Lit, a: Pt, b: Pt, thick: number, seed: number, cut = true, colours = BARK) {
  const bark = l.ramp(...colours);
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  const [ux, uy] = [dx / long, dy / long];
  for (let i = 0; i <= long; i += 0.5)
    for (let j = -thick / 2; j <= thick / 2; j += 0.5) {
      // (its far end is round too)
      if (i < thick * 0.28 * (1 - Math.sqrt(Math.max(0, 1 - (j / (thick / 2 + 0.5)) ** 2)))) continue;
      const v = 0.72 - (j / thick) * 0.9 + (cloudy(i / 14, j / 1.7, seed) - 0.5) * 0.75;
      p.put(a[0] + ux * i - uy * j, a[1] + uy * i + ux * j, tone(bark, v));
    }
  if (!cut) return;
  const wood = l.ramp("#8a6238", "#b98a52", "#dcb478", "#efd09a");
  p.oval(b[0], b[1], thick * 0.3, thick * 0.5, (x, y) => tone(wood, 0.95 - (Math.round(Math.hypot((x - b[0]) / 0.6, y - b[1])) % 3 === 0 ? 0.45 : 0.1)));
}

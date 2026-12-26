/**
 * Where the story happens: painted scenes, in layers from the far sky to what
 * stands right in front of us. The view is 640 × 320 pixels; a scene may be
 * wider (or taller), for the camera to pan along. Layers further off move
 * less with it.
 */
import { clear, cloudy, dice, hash, lightOf, mixInk, Pic, plain, rough, step, through, tone, type Ink, type Lit, type Time } from "./paint";
import { birch, bush, cloud, crag, fern, flowers, HAZE, hills, log, meadow, mountains, pine, reeds, rock, sand, sky, starsIn, water, woods } from "./nature";
import { crate, dock, house, lamp, nest, rucksack, tent, type HouseLook } from "./things";

export const W = 640;
export const H = 320;
/** Where people's feet are, unless a film says otherwise. */
export const FLOOR = 264;

export interface Layer {
  /** What's painted: one picture, or several shown in turn. */
  pics: Pic[];
  /** Turns a second. */
  rate?: number;
  /** Where its top left corner is when the camera's at 0, 0. */
  x: number;
  y: number;
  /** How far it moves when the camera does: 0 the sky, 1 where people walk, more in front of them. */
  depth: number;
  /** Clouds: pixels a second, coming round again. */
  drift?: number;
  /** In front of the people. */
  front?: boolean;
}
export interface Place {
  time: Time;
  /** How wide and tall the ground is. */
  w: number;
  h: number;
  layers: Layer[];
  /** Stars to twinkle: x, y, brightness. */
  stars?: [number, number, number][];
}

const layer = (pics: Pic | Pic[], depth: number, o: Partial<Layer> = {}): Layer => ({ pics: Array.isArray(pics) ? pics : [pics], depth, x: 0, y: 0, ...o });
const paint = (w: number, h: number, f: (p: Pic) => void): Pic => {
  const p = new Pic(w, h);
  f(p);
  return p;
};
/** How wide a layer must be to fill the view all the way along a scene. */
const across = (w: number, depth: number) => Math.ceil(W + (w - W) * depth) + 2;

const SUN: Record<Time, { x: number; y: number; r?: number } | undefined> = {
  day: undefined,
  morning: { x: 470, y: 62, r: 15 },
  afternoon: { x: 150, y: 74, r: 16 },
  sunset: { x: 196, y: 128, r: 22 },
  night: { x: 420, y: 46, r: 15 },
  dawn: { x: 440, y: 132, r: 21 },
};
const cloudsOf = (time: Time, at: [number, number, number][]): Layer[] => (time === "night" ? at.slice(0, 1) : at).map(([x, y, w], i) => layer(cloud(w, time, i * 7 + 3), 0.04 + 0.02 * i, { x, y, drift: 1.6 + i * 0.7 }));

/** The sky, clouds, mountains and the far shore, which most places have behind them. */
function distance(time: Time, w: number, horizon: number, o: { sun?: { x: number; y: number; r?: number } | null; seed?: number; high?: number } = {}): Layer[] {
  const l = lightOf(time);
  const sun = o.sun === null ? undefined : (o.sun ?? SUN[time]);
  const { seed = 3, high = 62 } = o;
  return [
    layer(paint(W, horizon, (p) => sky(p, time, horizon, sun)), 0),
    ...cloudsOf(time, [[60, 18, 150], [400, 34, 120], [250, 62, 84], [560, 12, 100]]),
    layer(paint(across(w, 0.06), horizon, (p) => {
      mountains(p, l, horizon, high, seed, 0.5);
    }), 0.06),
    layer(paint(across(w, 0.12), horizon, (p) => {
      hills(p, l, horizon, 24, seed + 4, 0.34);
      woods(p, l, horizon, 13, seed + 6, 0.24);
    }), 0.12),
  ];
}
const SHORE = { day: "#2f5a4a", morning: "#4a6a62", afternoon: "#5a6254", sunset: "#3c2c54", night: "#0b1a26", dawn: "#4a4070" } as const;
const lake = (time: Time, w: number, horizon: number, foot: number, seed: number, depth: number, sun: number | null | undefined = SUN[time]?.x) =>
  layer(water(across(w, depth), foot - horizon, time, seed, sun ?? undefined, SHORE[time]), depth, { y: horizon, rate: 2.2 });

/** Dark branches and leaves at the edges, close to us. */
function frame(l: Lit, w: number, h: number, f: (p: Pic, dark: Ink[]) => void): Pic {
  return paint(w, h, (p) => f(p, l.ramp("#0c1a18", "#12251f", "#1a3427", "#254530")));
}
/** A pine bough reaching into the picture from (x, y): a stem with twigs on both sides, needles all along them. */
function bough(p: Pic, dark: Ink[], x: number, y: number, long: number, side: -1 | 1, seed: number) {
  const d = dice(seed * 31 + 7);
  const twig = (x0: number, y0: number, len: number, up: number, wide: number) => {
    const at = (i: number): [number, number] => [x0 + side * Math.cos(up) * i, y0 + Math.sin(up) * i + 0.14 * len * (i / len) ** 2];
    for (let i = 0; i < len; i += 0.9) {
      const k = i / len;
      const [px, py] = at(i);
      for (const s of [-1, 1]) {
        const n = wide * (0.45 + 0.55 * Math.sin(Math.PI * (0.25 + 0.7 * k))) * (0.7 + 0.55 * d());
        const a = up + s * (0.75 + 0.3 * d());
        p.line([px, py], [px + side * Math.cos(a) * n, py + Math.sin(a) * n + n * 0.16], tone(dark, (s < 0 ? 0.86 : 0.4) + (d() - 0.5) * 0.5));
      }
    }
    for (let i = 0; i < len; i++) p.put(...at(i), dark[0]);
    return at;
  };
  const wide = 5 + long * 0.045;
  const stem = twig(x, y, long, 0.12, wide);
  for (let i = 0; i < 7; i++) {
    const k = 0.06 + i * 0.125 + 0.03 * d();
    for (const s of [-1, 1]) twig(...stem(long * k), long * (0.36 - 0.3 * k) * (0.85 + 0.3 * d()), 0.12 + s * (0.5 + 0.16 * d()), wide * 0.85);
  }
}

// --- The island ----------------------------------------------------------------------------------

/** The beach in the cove: the lake on the left, sand, and the pines behind it. */
function beach(time: Time): Place {
  const l = lightOf(time);
  const w = 900;
  const horizon = 150;
  // where the water's edge is, at each height
  const edge = (y: number) => 356 - (y - 184) * 1.62 + 9 * Math.sin(y / 17) + 5 * Math.sin(y / 7.3);
  const back = through([330, 190], [420, 186], [560, 182], [w, 176]);
  return {
    time, w, h: H,
    layers: [
      ...distance(time, w, horizon),
      lake(time, w, horizon, H, 11, 1, SUN[time] ? SUN[time]!.x - 40 : null),
      layer(paint(w, H, (p) => {
        // the point across the cove, then the woods behind the beach
        const point = through([296, 176], [360, 172], [470, 166], [w, 158]);
        woods(p, l, (x) => point(x) + 6, 58, 21, 0.3, 372, w, 0.32);
        woods(p, l, (x) => back(x) + 3, 84, 22, 0.12, 440, w, 0.3);
        sand(p, l, (x, y) => y > back(x) && x > edge(y), (x, y) => 1 - (x - edge(y)) / 26, 5);
        meadow(p, l, (x) => back(x) - 5 + 3 * Math.sin(x / 13), 31, undefined, 452, w);
        // sand again below the grass
        const dune = through([452, 188], [540, 198], [660, 206], [780, 203], [w, 210]);
        sand(p, l, (x, y) => x > 440 && y > dune(x) + 4 * rough(x / 9, 0, 6, 2), () => 0, 5);
        for (const [x, y, h, s] of [[506, 192, 118, 2], [600, 196, 150, 3], [664, 192, 122, 8], [738, 197, 168, 4], [812, 193, 128, 9], [876, 199, 158, 5]]) pine(p, l, x, y, h, s, 0.02);
        for (const [x, y, bw, bh, s] of [[552, 200, 44, 24, 3], [700, 204, 54, 28, 4], [842, 206, 48, 26, 6]]) bush(p, l, x, y, bw, bh, s, "#d8453c");
        rock(p, l, 474, 200, 46, 26, 4, 0.2);
        rock(p, l, 500, 204, 24, 13, 7);
        const d = dice(5);
        for (let i = 0; i < 26; i++) {
          const x = 500 + d() * 390;
          const y = dune(x) + 2 + d() * 7;
          for (let j = 0; j < 5; j++) p.line([x + j, y], [x + j * 2.1 - 4, y - 7 - d() * 6], tone(l.ramp("#5c7a3c", "#87a04c", "#b5bf66"), d()));
        }
        rock(p, l, 598, 268, 84, 46, 14, 0.12);
        log(p, l, [676, 246], [762, 236], 11, 6, true, ["#5c5048", "#7d7066", "#a09386", "#c4b9a8", "#ddd4c2"]);
        log(p, l, [724, 240], [740, 222], 4, 7, false, ["#5c5048", "#7d7066", "#a09386", "#c4b9a8"]);
      }), 1),
      // the edge of the water: foam going up the sand and back
      layer(Array.from({ length: 6 }, (_, i) => paint(420, H, (p) => {
        const out = 5 * Math.sin((i / 6) * Math.PI * 2);
        const foam = plain("#ffffff")[0];
        for (let y = 182; y < H; y++) {
          const near = (y - 182) / 138;
          const x = edge(y) + out * (0.3 + near);
          const n = rough(y / 6, i * 0.4, 9, 2);
          p.box(x - 1, y, 1.6 + 3 * near * n, 1, mixInk(foam, l.c("#ffffff"), 0.8));
          if (n > 0.42) p.box(x - 10 - 16 * near * n, y, 3 + 6 * near, 1, clear(l.c("#ffffff"), 0.5));
          p.box(edge(y) + out * (0.3 + near) - 26 * near - 8, y, 26 * near + 8, 1, clear(l.c("#bfe6e2"), 0.16));
        }
      })), 1, { rate: 3 }),
      layer(frame(l, across(w, 1.25), H, (p, dark) => {
        bough(p, dark, across(w, 1.25), 6, 150, -1, 3);
        bough(p, dark, across(w, 1.25), 34, 104, -1, 5);
      }), 1.25, { front: true }),
    ],
  };
}

/** The same seen the other way round: left for right. */
function turned(p: Place): Place {
  const flip = (a: Pic): Pic => {
    const b = new Pic(a.w, a.h);
    b.stamp(a, 0, 0, true);
    return b;
  };
  return { ...p, layers: p.layers.map((l) => ({ ...l, pics: l.pics.map(flip), x: W - l.x - l.pics[0].w + Math.round((p.w - W) * l.depth) })) };
}

/** The camp in its clearing: tents among the pines, logs round the fire, the lake through a gap in the trees. */
function camp(time: Time, tents: "both" | "one" | "lit"): Place {
  const l = lightOf(time);
  const w = 760;
  const horizon = 150;
  const back = through([0, 198], [140, 190], [260, 184], [380, 183], [520, 189], [w, 198]);
  const lit = tents === "lit";
  return {
    time, w, h: H,
    stars: time === "night" ? starsIn(W, 120, 70) : undefined,
    layers: [
      ...distance(time, w, horizon, { sun: time === "night" ? { x: 336, y: 46, r: 13 } : time === "sunset" ? { x: 322, y: 134, r: 20 } : undefined }),
      lake(time, w, horizon, 190, 12, 0.4, time === "sunset" || time === "night" ? 330 : null),
      layer(paint(across(w, 0.7), H, (p) => {
        woods(p, l, (x) => 188 + 5 * Math.sin(x / 40), 96, 31, 0.3, -20, 262, 0.26);
        woods(p, l, (x) => 188 + 5 * Math.sin(x / 40), 96, 32, 0.3, 432, p.w, 0.26);
        for (const [x, y, h, s] of [[22, 200, 168, 1], [92, 196, 148, 2], [158, 194, 176, 3], [226, 192, 130, 4], [474, 193, 138, 5], [538, 196, 180, 6], [604, 199, 156, 7], [676, 201, 178, 8]]) pine(p, l, x, y, h, s, 0.16);
      }), 0.7),
      layer(paint(w, H, (p) => {
        const worn = (x: number, y: number) => 1.12 - Math.hypot((x - 380) / 232, (y - 258) / 40);
        meadow(p, l, back, 41, worn);
        for (const [x, y, h, s] of [[64, 214, 226, 11], [668, 216, 236, 12], [738, 226, 204, 13]]) pine(p, l, x, y, h, s);
        birch(p, l, 130, 212, 168, 3);
        bush(p, l, 178, 212, 46, 24, 6);
        bush(p, l, 604, 214, 52, 28, 7, "#d8453c");
        fern(p, l, 34, 238, 30, 2);
        fern(p, l, 708, 246, 34, 3);
        rock(p, l, 642, 240, 44, 26, 9, 0.35);
        tent(p, l, 250, 232, 118, 82, "#e07a3a", 1, lit);
        if (tents !== "one") tent(p, l, 526, 232, 112, 78, "#2f9a8c", -1, lit);
        crate(p, l, 326, 226, 24, 17);
        rucksack(p, l, 164, 236);
        flowers(p, l, back, 54, 8, (x, y) => worn(x, y) < -0.05);
        // stones round the fire
        for (let i = 0; i < 13; i++) {
          const a = (i / 13) * Math.PI * 2 + 0.2;
          if (Math.sin(a) < 0.1) rock(p, l, 381 + Math.cos(a) * 32, 266 + Math.sin(a) * 7, 13, 8, 20 + i);
        }
        p.oval(381, 267, 28, 6, clear(l.c("#2a201c"), 0.75));
        for (let i = 0; i < 13; i++) {
          const a = (i / 13) * Math.PI * 2 + 0.2;
          if (Math.sin(a) >= 0.1) rock(p, l, 381 + Math.cos(a) * 32, 268 + Math.sin(a) * 7, 14, 9, 20 + i);
        }
      }), 1),
      layer(frame(l, across(w, 1.3), H, (p, dark) => {
        bough(p, dark, 0, 10, 156, 1, 3);
        bough(p, dark, 0, 46, 92, 1, 4);
        bough(p, dark, p.w, 4, 168, -1, 5);
        bough(p, dark, p.w, 44, 100, -1, 6);
        fern(p, l, 6, 326, 44, 5, 0.55);
        fern(p, l, p.w - 10, 328, 50, 6, 0.55);
      }), 1.3, { front: true }),
    ],
  };
}

// --- On the water ----------------------------------------------------------------------------------

/** The town along the far shore, small: houses, the church, trees. */
function farTown(p: Pic, l: Lit, x0: number, x1: number, foot: number, seed: number) {
  const d = dice(seed);
  const haze = plain(HAZE[l.time])[0];
  const c = (hex: string) => mixInk(l.c(hex), haze, 0.12);
  woods(p, l, foot - 4, 24, seed, 0.2, x0 - 40, x1 + 40, 0.4);
  p.fill((x) => foot - 7 + 4 * rough(x / 30, 0, seed, 2) + 8 * step(x1 - 10, x1 + 50, x) + 8 * step(x0 + 10, x0 - 50, x), foot, (x, y) => tone(l.ramp("#4c7a3a", "#6a9a48", "#8ab458"), rough(x / 9, y / 3, seed, 2)), x0 - 50, x1 + 50);
  const window = l.time === "night" || l.time === "dawn" ? plain("#ffd878")[0] : c("#5f8098");
  const one = (x: number, w: number, h: number, wall: string, roof: string) => {
    const y = foot - 5;
    p.box(x, y - h, w, h, (i) => mixInk(c(wall), l.c("#3a2a50"), i > x + w * 0.7 ? 0.22 : 0));
    p.poly([[x - 2, y - h + 1], [x + w * 0.2, y - h - w * 0.36], [x + w * 0.8, y - h - w * 0.36], [x + w + 2, y - h + 1]], (_i, j) => mixInk(c(roof), l.c("#3a2a50"), j > y - h - 2 ? 0.3 : 0));
    for (let i = x + 3; i < x + w - 4; i += 6) for (let j = y - h + 4; j < y - 4; j += 8) p.box(i, j, 3, 4, window);
    p.box(x + w * 0.62, y - h - w * 0.36 - 4, 3, 5, c("#9a5a4a"));
  };
  const walls = ["#ecd9b4", "#bdd3dc", "#e4b8a4", "#f2ead6", "#cfdcae", "#e6cf8c"];
  const roofs = ["#a8483c", "#4a5a7c", "#6a4a5a", "#b5663a", "#5a6a5a"];
  const church = x0 + (x1 - x0) * 0.56;
  for (let x = x0; x < x1; ) {
    const w = 17 + d() * 12;
    if (Math.abs(x + w / 2 - church) > 18) one(x, w, 13 + d() * 11, walls[Math.floor(d() * walls.length)], roofs[Math.floor(d() * roofs.length)]);
    x += w + 1 + d() * 7;
  }
  p.box(church - 6, foot - 40, 12, 36, (i) => mixInk(c("#efe6d2"), l.c("#3a2a50"), i > church + 2 ? 0.24 : 0));
  p.poly([[church - 8, foot - 40], [church, foot - 66], [church + 8, foot - 40]], (i) => mixInk(c("#5a6a86"), l.c("#241a3a"), i > church ? 0.3 : 0));
  p.oval(church, foot - 33, 3, 3, c("#f0c850"));
  p.box(church - 2, foot - 18, 4, 7, window);
}

/** The island seen from across the lake: its beach, its pines, and the rocky hill standing out of them. */
function island(p: Pic, l: Lit, x0: number, x1: number, foot: number, high: number, seed: number, far = 0.1) {
  const w = x1 - x0;
  const haze = plain(HAZE[l.time])[0];
  const mound = (x: number) => foot - 5 - high * 0.16 * Math.sin(Math.PI * clampTo((x - x0) / w)) ** 0.7;
  const grey = l.ramp("#454456", "#5d5c6c", "#7b7a84", "#9a989c", "#b9b6b2").map((c) => mixInk(c, haze, far));
  const px = x0 + w * 0.7;
  const peak = through([px - w * 0.15, foot], [px - w * 0.1, foot - high * 0.5], [px - w * 0.045, foot - high * 0.72], [px - w * 0.012, foot - high], [px + w * 0.018, foot - high * 0.97], [px + w * 0.055, foot - high * 0.62], [px + w * 0.1, foot - high * 0.42], [px + w * 0.16, foot]);
  p.fill(peak, foot, (x, y) => {
    const n = rough((x + (y - foot) * 0.4) / 9, y / 16, seed, 3) - rough((x + 4 + (y - foot) * 0.4) / 9, y / 16, seed, 3);
    return tone(grey, 0.55 + n * 2.4 - (x - px) / (w * 0.32), x, y, 0.3);
  }, px - w * 0.15, px + w * 0.16);
  woods(p, l, (x) => mound(x) + 1, high * 0.36, seed, far + 0.1, x0 + w * 0.06, x1 - w * 0.05, 0.2);
  woods(p, l, (x) => mound(x) + 3, high * 0.28, seed + 1, far, x0 + w * 0.05, x1 - w * 0.06, 0.24);
  p.fill((x) => mound(x) + 1, foot - 3, (x, y) => tone(l.ramp("#3c6a34", "#558540", "#76a24c").map((c) => mixInk(c, haze, far)), rough(x / 8, y / 3, seed, 2)), x0 + w * 0.03, x1 - w * 0.03);
  p.fill((x) => foot - 5 + 3 * rough(x / 24, 0, seed, 2), foot, (x, y) => tone(l.ramp("#c79f68", "#e2c288", "#f4deb0").map((c) => mixInk(c, haze, far)), rough(x / 7, y / 2, seed + 3, 2)), x0 + 3, x1 - 3);
  p.fill(foot, foot + 1, clear(l.c("#ffffff"), 0.6), x0 + 1, x1 - 1);
}
const clampTo = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** Something standing at the water, upside down in it. */
function mirrored(src: Pic, foot: number, h: number, w: number, dark: Ink): Pic {
  return paint(w, h, (p) => {
    for (let y = 0; y < h; y++) {
      const from = foot - 1 - Math.floor(y * 1.3);
      const slip = Math.round(Math.sin(y * 1.3) * (0.6 + y / 16) + (hash(y, 0, 4) - 0.5) * 2);
      for (let x = 0; x < w; x++) {
        const c = src.at(x + slip, from);
        if (c >>> 24 > 200 && hash(x >> 3, y, 7) > (y / h) * 0.75) p.put(x, y, clear(mixInk(c, dark, 0.42), 0.62 - (0.4 * y) / h));
      }
    }
  });
}

/** Out on the lake, with the town (or nothing) on the far shore; `isle` is where the island is ahead. */
function open(time: Time, o: { town?: [number, number]; isle?: [number, number]; high?: number; w?: number }): Place {
  const l = lightOf(time);
  const w = o.w ?? 1000;
  const horizon = 162;
  const far = across(w, 0.3);
  const shore = paint(far, horizon + 3, (p) => {
    if (o.town) farTown(p, l, o.town[0], o.town[1], horizon + 2, 5);
    if (o.isle) island(p, l, o.isle[0], o.isle[1], horizon + 3, o.high ?? 96, 9);
  });
  return {
    time, w, h: H,
    stars: time === "night" ? starsIn(W, 140, 90) : time === "dawn" ? starsIn(W, 60, 24) : undefined,
    layers: [
      ...distance(time, w, horizon, { high: 58, seed: 6 }),
      lake(time, w, horizon, H, 13, 0.6),
      layer(shore, 0.3),
      layer(mirrored(shore, horizon + 2, 40, far, l.c(SHORE[time])), 0.3, { y: horizon + 3 }),
    ],
  };
}

/** The dock at home: planks out over the water, boats, the town behind. */
function harbour(time: Time): Place {
  const p0 = open(time, { town: [60, 620], w: 900 });
  const l = lightOf(time);
  return {
    ...p0,
    layers: [
      ...p0.layers,
      layer(paint(900, H, (p) => {
        dock(p, l, -10, 236, 250, 74);
        // coiled rope, a barrel, a lamp
        const wood = l.ramp("#5a3a26", "#7d5434", "#a07044", "#c4925c");
        p.poly([[26, 244], [22, 230], [26, 214], [48, 214], [52, 230], [48, 244]], (x, y) => tone(wood, 0.95 - (x - 22) / 34 - (Math.abs(x % 6) < 1 ? 0.25 : 0) + (y % 40 === 0 ? 0.1 : 0)));
        for (const y of [219, 237]) p.box(24, y, 27, 3, l.c("#4a4a58"));
        p.oval(37, 214, 11, 3, l.c("#3c2a20"));
        lamp(p, l, 82, 246, 92);
      }), 1),
    ],
  };
}

// --- Up in the island --------------------------------------------------------------------------------

/** A path through the pines, long enough to walk along. */
function forest(time: Time): Place {
  const l = lightOf(time);
  const w = 1360;
  const back = through([0, 196], [200, 190], [420, 196], [700, 188], [980, 195], [w, 190]);
  const glow = plain(HAZE[time])[0];
  const d = dice(9);
  const spots: [number, number, number, number, "pine" | "birch"][] = [];
  for (let x = 30, i = 0; x < w; x += 62 + d() * 74, i++) spots.push([x, 206 + d() * 14, 200 + d() * 90, i + 3, d() > 0.66 ? "birch" : "pine"]);
  return {
    time, w, h: H,
    layers: [
      layer(paint(W, H, (p) => {
        sky(p, time, 200);
        // light coming down between the trees
        p.fill(0, 210, (x, y) => clear(glow, 0.5 * step(0, 200, y)));
      }), 0),
      layer(paint(across(w, 0.2), 214, (p) => {
        woods(p, l, 212, 190, 5, 0.66, 0, p.w, 0.2);
      }), 0.2),
      layer(paint(across(w, 0.42), 214, (p) => {
        woods(p, l, 212, 172, 6, 0.44, 0, p.w, 0.26);
        const e = dice(3);
        for (let x = 20; x < p.w; x += 60 + e() * 90) birch(p, l, x, 212, 150 + e() * 40, Math.round(x), 0.5);
      }), 0.42),
      layer(paint(across(w, 0.7), 216, (p) => {
        const e = dice(4);
        for (let x = 10, i = 0; x < p.w; x += 70 + e() * 80, i++) pine(p, l, x, 214, 180 + e() * 60, i + 20, 0.22);
        for (let x = 40, i = 0; x < p.w; x += 90 + e() * 110, i++) bush(p, l, x, 215, 50, 26, i + 4);
      }), 0.7),
      layer(paint(w, H, (p) => {
        const path = through([0, 262], [240, 268], [520, 258], [800, 268], [1100, 260], [w, 266]);
        meadow(p, l, back, 21, (x, y) => 1.3 - Math.abs(y - path(x)) / 24);
        for (const [x, y, h, s, kind] of spots) (kind === "birch" ? birch : pine)(p, l, x, y, kind === "birch" ? h * 0.78 : h, s);
        for (let i = 0; i < 16; i++) fern(p, l, 20 + d() * w, 226 + d() * 12, 18 + d() * 14, i);
        for (let i = 0; i < 7; i++) rock(p, l, 60 + d() * (w - 100), 226 + d() * 8, 26 + d() * 26, 14 + d() * 12, i + 30, 0.6);
        for (const x of [330, 344, 902, 1180, 1192]) {
          // red toadstools
          const y = 288 + (x % 7);
          p.box(x - 1, y - 6, 4, 7, l.c("#f2ead8"));
          p.oval(x + 1, y - 7, 6, 4, (i, j) => (j > y - 6 ? 0 : hash(i >> 1, j >> 1, x) > 0.8 ? l.c("#fff6e6") : l.c("#cf4038")));
        }
        flowers(p, l, back, 70, 12, (x, y) => Math.abs(y - path(x)) > 28);
        log(p, l, [560, 306], [668, 298], 16, 8);
      }), 1),
      // shafts of light
      ...(time === "night" ? [] : [layer(paint(across(w, 0.85), H, (p) => {
        const e = dice(7);
        for (let x = 40; x < p.w; x += 120 + e() * 130) {
          const [a, b] = [26 + e() * 30, 64];
          p.poly([[x + b + 40, 0], [x + b + 40 + a, 0], [x + a - 70, 250], [x - 100, 250]], (_x, y) => clear(plain("#fff4c4")[0], 0.17 * step(250, 60, y)));
        }
      }), 0.85)]),
      layer(frame(l, across(w, 1.45), H, (p, dark) => {
        const e = dice(6);
        for (let x = 120, i = 0; x < p.w; x += 330 + e() * 260, i++) {
          const t = 26 + e() * 14;
          p.fill(0, H, (a, y) => tone(dark, 0.55 - ((a - x) / t) * 0.4 + (cloudy(a / 3, y / 16, i) - 0.5) * 0.5), x - t / 2, x + t / 2);
          fern(p, l, x + 30, 330, 52, i, 0.55);
          fern(p, l, x - 36, 332, 44, i + 4, 0.55);
          // (its lowest boughs reach down into view)
          bough(p, dark, x - 4, 4 + e() * 16, 92 + e() * 34, -1, i * 2 + 1);
          bough(p, dark, x + 4, -4 + e() * 16, 92 + e() * 34, 1, i * 2 + 2);
        }
      }), 1.45, { front: true }),
    ],
  };
}

/** The side of the rocky hill, to climb: taller than the view. */
function cliff(time: Time): Place {
  const l = lightOf(time);
  const [w, h] = [W, 700];
  const left = (y: number) => 196 - (y / h) * 90 + 22 * (rough(y / 46, 1, 5, 3) - 0.5) + 10 * Math.sin(y / 60);
  const right = (y: number) => 500 + (y / h) * 110 + 26 * (rough(y / 40, 7, 5, 3) - 0.5);
  // the top is round and uneven, in steps of rock
  const crown = (x: number) => 14 + 74 * Math.abs((x - 340) / 165) ** 2.6 + 22 * (rough(x / 34, 11, 5, 3) - 0.5) + 5 * Math.round(2 * rough(x / 19, 3, 9, 2));
  return {
    time, w, h,
    layers: [
      layer(paint(W, H, (p) => sky(p, time, H, SUN[time])), 0),
      ...cloudsOf(time, [[20, 40, 160], [470, 70, 150], [250, 150, 110]]),
      layer(paint(W, 330, (p) => {
        mountains(p, l, 300, 90, 5, 0.5);
        hills(p, l, 330, 44, 8, 0.36);
      }), 0.12, { y: 60 }),
      layer(paint(W, 420, (p) => {
        for (const [x, y, t, s] of [[40, 420, 210, 2], [110, 420, 180, 3], [560, 420, 230, 4], [620, 420, 190, 5]]) pine(p, l, x, y, t, s, 0.24);
      }), 0.6, { y: 130 }),
      layer(paint(w, h, (p) => {
        const grey = l.ramp("#393847", "#4e4d5b", "#676670", "#848389", "#a3a1a1", "#c6c3bc");
        const stone = crag(l, 4, 1.35);
        const green = l.ramp("#35592c", "#567d3a", "#83a84e");
        for (let y = 0; y < h; y++)
          for (let x = Math.round(left(y)); x < right(y); x++) {
            const under = y - crown(x);
            if (under < 0) continue;
            const u = (x - left(y)) / (right(y) - left(y));
            p.put(x, y, stone(x, y, 0.1 - u * 0.26 - 0.2 * step(0.9, 1, u) + 0.1 * step(0.06, 0, u) + 0.16 * step(7, 0, under)));
          }
        // grass along the top, thicker in the hollows
        for (let x = 200; x < 490; x++) {
          const y = Math.round(crown(x));
          const tall = 5 * rough(x / 22, 5, 9, 2) * (0.5 + hash(x, 2, 3));
          for (let j = -2; j < tall - 1; j++) p.put(x, y - j, tone(green, 0.25 + 0.6 * hash(x, j + 9, 5)));
        }
        // the foot of it: grass and boulders
        const ground = through([0, 640], [160, 632], [320, 640], [480, 634], [w, 642]);
        meadow(p, l, ground, 14);
        for (const [x, y, a, b, s] of [[150, 648, 74, 42, 3], [500, 652, 88, 46, 5], [90, 660, 40, 22, 6]]) rock(p, l, x, y, a, b, s, 0.4);
        // ledges with grass, small bushes and a little pine
        for (const [x, y, a] of [[250, 520, 60], [410, 440, 70], [240, 340, 58], [420, 250, 66], [260, 160, 56]]) {
          p.poly([[x - a / 2, y], [x + a / 2, y - 4], [x + a / 2 - 6, y + 9], [x - a / 2 + 8, y + 11]], (i, j) => tone(grey, 0.78 - (j - y) * 0.06 - (i - x) / 200));
          for (let i = -a / 2; i < a / 2; i++) for (let j = 0; j < 3 + 6 * hash(x + i, 0, 3); j++) p.put(x + i, y - j + 1, tone(green, hash(x + i, j, 5)));
        }
        pine(p, l, 440, 247, 62, 9);
        bush(p, l, 228, 340, 34, 20, 4, "#d8453c");
        bush(p, l, 434, 438, 36, 20, 6);
        pine(p, l, 245, 157, 54, 7);
      }), 1),
    ],
  };
}

/** The top of the rock, with the whole lake below and mountains all round. */
function peak(time: Time): Place {
  const l = lightOf(time);
  const w = 900;
  const horizon = 138;
  const top = through([0, 420], [240, 400], [312, 330], [352, 288], [404, 274], [470, 270], [540, 276], [588, 296], [640, 344], [700, 400], [w, 420]);
  return {
    time, w, h: H,
    layers: [
      ...distance(time, w, horizon, { high: 74, seed: 8 }),
      layer(water(across(w, 0.35), H - horizon, time, 17, undefined, SHORE[time]), 0.35, { y: horizon, rate: 1.6 }),
      layer(paint(across(w, 0.5), H, (p) => {
        // the island's edge and the tops of its pines, far below
        const coast = through([0, 268], [120, 240], [260, 226], [420, 222], [580, 228], [p.w, 250]);
        p.fill((x) => coast(x) - 4 + 4 * rough(x / 12, 0, 3, 2), (x) => coast(x) + 30, (x, y) => tone(l.ramp("#c79f68", "#e2c288", "#f4deb0"), rough(x / 8, y / 3, 3, 2)));
        p.fill((x) => coast(x) - 6 + 4 * rough(x / 12, 0, 3, 2), (x) => coast(x) - 4 + 4 * rough(x / 12, 0, 3, 2), clear(l.c("#ffffff"), 0.6));
        p.fill((x) => coast(x) + 22, H, l.c("#335f4e"));
        for (let i = 0; i < 5; i++) woods(p, l, (x) => coast(x) + 26 + i * 18, 34 + i * 6, 40 + i, 0.3 - i * 0.05, 0, p.w, 0.26);
      }), 0.5),
      layer(paint(w, H, (p) => {
        const stone = crag(l, 9, 0.7);
        const brow = (x: number) => top(x) + 5 * (rough(x / 11, 0, 4, 2) - 0.5);
        p.fill(brow, H, (x, y) => stone(x, y, 0.12 - (x - 470) / 900 + 0.26 * step(11, 0, y - brow(x))), 230, 712);
        for (const x of [386, 398, 540, 552, 561]) for (let j = 0; j < 9; j++) for (let i = -4; i < 5; i += 2) p.put(x + i + (i * j) / 9, top(x) + 2 - j * (1 - Math.abs(i) / 8), tone(l.ramp("#4c6a34", "#74923f", "#a9ba5c"), j / 9));
      }), 1),
    ],
  };
}

export const NEST = { x: 1330, y: 276 };
/** The reeds along the south shore, with the goose's nest at the far end: long enough for a chase. */
function marsh(time: Time): Place {
  const l = lightOf(time);
  const w = 1500;
  const horizon = 150;
  const back = through([0, 206], [300, 200], [620, 204], [900, 196], [1200, 202], [w, 198]);
  return {
    time, w, h: H,
    layers: [
      ...distance(time, w, horizon, { seed: 11 }),
      lake(time, w, horizon, 216, 15, 0.5, null),
      layer(paint(w, H, (p) => {
        reeds(p, l, 0, w, 206, 46, 3, 0.16);
        const path = through([0, 268], [400, 262], [800, 268], [1200, 262], [w, 266]);
        meadow(p, l, back, 51, (x, y) => (1.12 - Math.abs(y - path(x)) / 25) * step(1240, 1100, x));
        for (const [x, y, a, s] of [[90, 214, 44, 3], [404, 212, 52, 5], [700, 214, 40, 6], [1010, 212, 46, 7]]) bush(p, l, x, y, a, 26, s, s % 2 ? "#d8453c" : undefined);
        for (const [x, y, t, s] of [[230, 212, 170, 4], [566, 212, 190, 5], [856, 208, 160, 6]]) pine(p, l, x, y, t, s);
        birch(p, l, 318, 212, 150, 4);
        for (const [x, a, s] of [[160, 34, 3], [506, 44, 4], [930, 30, 8]]) rock(p, l, x, 222, a, a * 0.55, s, 0.4);
        flowers(p, l, back, 90, 17, (x, y) => Math.abs(y - path(x)) > 28);
        for (const [a, b, s] of [[1020, 1140, 5], [1150, 1290, 6], [1390, w, 7]]) reeds(p, l, a, b, 226, 104, s, 0.26);
        nest(p, l, NEST.x, NEST.y);
      }), 1),
      layer(paint(across(w, 1.3), H, (p) => {
        for (const [a, b, s] of [[60, 150, 8], [560, 640, 9], [1130, 1230, 10], [1400, 1560, 11], [1690, 1760, 12]]) reeds(p, lightOf(time), a, b, 336, 120, s, 0.2);
        const dusk = l.c("#10241c");
        p.each((c) => mixInk(c, dusk, 0.42));
      }), 1.3, { front: true }),
    ],
  };
}

// --- Home -------------------------------------------------------------------------------------------

/** The street at home: shops and houses, lamps, the church behind. */
function street(time: Time): Place {
  const l = lightOf(time);
  const w = 1280;
  const homes: HouseLook[] = [
    { wall: "#e8d2a8", roof: "#a8483c", door: "#3a6a8a", w: 128, h: 118 },
    { wall: "#b9d2dc", roof: "#4a5a7c", door: "#c25a4a", w: 116, h: 112, gable: true },
    { wall: "#e6b9a4", roof: "#6a4a5a", door: "#4a7a5a", shop: "#c8473e", w: 176, h: 116 },
    { wall: "#f2ead6", roof: "#b5663a", door: "#7a4a8a", w: 112, h: 122 },
    { wall: "#cfdcae", roof: "#5a6a5a", door: "#a8583a", shop: "#3a7a8c", w: 168, h: 110, gable: true },
    { wall: "#e6cf8c", roof: "#8a3f3a", door: "#2f5f7a", w: 126, h: 120 },
    { wall: "#d8c4dc", roof: "#5a4a72", door: "#c8803a", w: 110, h: 112, gable: true },
    { wall: "#c4dcd4", roof: "#7c4a3a", door: "#a83a4a", shop: "#e0a03a", w: 170, h: 116 },
  ];
  return {
    time, w, h: H,
    layers: [
      layer(paint(W, 230, (p) => sky(p, time, 230, SUN[time])), 0),
      ...cloudsOf(time, [[60, 14, 150], [420, 30, 120], [250, 52, 84]]),
      layer(paint(across(w, 0.15), 230, (p) => mountains(p, l, 230, 130, 12, 0.5)), 0.15),
      layer(paint(across(w, 0.4), 230, (p) => {
        hills(p, l, 230, 118, 14, 0.24, ["#3c6a3c", "#55884a", "#77a85a", "#9cc470"]);
        for (const x of [70, 300, 520, 760]) woods(p, l, 186, 40, x, 0.2, x, x + 90, 0.3);
      }), 0.4),
      layer(paint(w, H, (p) => {
        let x = 14;
        homes.forEach((o, i) => {
          for (const [dx, s] of [[-9, i + 2]] as const) bush(p, l, x + dx, 226, 30, 34, s);
          house(p, l, x, 226, o, i * 3 + 2);
          x += o.w + 24;
        });
        // the pavement, the kerb, the street
        const slab = l.ramp("#8f8a90", "#a8a3a4", "#c0bab4", "#d6d0c4");
        p.fill(226, 288, (i, j) => {
          const row = Math.floor((j - 226) / (7 + (j - 226) * 0.12));
          const long = 30 + row * 4;
          const col = (((i + row * 17) % long) + long) % long;
          return tone(slab, 0.72 + (hash(Math.floor((i + row * 17) / long), row, 6) - 0.5) * 0.3 - (col < 1 ? 0.35 : 0) + (hash(i, j, 3) - 0.5) * 0.14 - (j < 230 ? 0.3 : 0));
        });
        p.fill(288, 296, (i, j) => tone(slab, (j < 290 ? 1 : 0.32) - (i % 46 < 1 ? 0.3 : 0)));
        const cobble = l.ramp("#5c5866", "#726e7a", "#8a868c", "#a29d9c");
        p.fill(296, H, (i, j) => {
          const row = Math.floor((j - 296) / 6);
          const col = (i + row * 6) % 12;
          return tone(cobble, 0.62 + (hash(Math.floor((i + row * 6) / 12), row, 2) - 0.5) * 0.5 - (col < 1 || (j - 296) % 6 < 1 ? 0.45 : 0) + ((j - 296) % 6 === 1 ? 0.16 : 0));
        });
        for (const lx of [160, 498, 836, 1174]) lamp(p, l, lx, 236, 112);
        // a bench, tubs of flowers, a post box
        const wood = l.ramp("#5a3a26", "#84583a", "#ad7a4c", "#d0a068");
        for (const bx of [560, 1010]) {
          for (const y of [208, 214, 221]) p.box(bx, y, 62, 4, (i, j) => tone(wood, 0.85 - (j - y) * 0.16 + (cloudy(i / 9, y, 2) - 0.5) * 0.3));
          for (const k of [5, 54]) p.box(bx + k, 206, 3, 30, l.c("#34424c"));
        }
        p.box(716, 200, 20, 34, (i) => tone(l.ramp("#8a2a2a", "#b83a34", "#d8564a"), 1 - (i - 716) / 22));
        p.oval(726, 200, 10, 6, l.c("#d8564a"));
        p.box(720, 207, 12, 2, l.c("#2a1420"));
        for (const tx of [286, 940]) {
          bush(p, l, tx, 224, 34, 22, tx, "#e07aa6");
          p.poly([[tx - 14, 218], [tx + 14, 218], [tx + 10, 236], [tx - 10, 236]], (i) => tone(l.ramp("#8a4a34", "#b0633f", "#cf8558"), 0.95 - (i - tx + 14) / 34));
        }
      }), 1),
    ],
  };
}

export const PLACES = {
  beach,
  /** The beach on the other side, where Gran lands: the lake on the right. */
  eastBeach: (t: Time) => turned(beach(t)),
  camp: (t: Time) => camp(t, "both"),
  campLit: (t: Time) => camp(t, "lit"),
  campOne: (t: Time) => camp(t, "one"),
  harbour,
  /** Sailing out: the town behind. */
  outbound: (t: Time) => open(t, { town: [40, 420] }),
  /** The island ahead across the water. */
  isle: (t: Time) => open(t, { isle: [300, 640], high: 104 }),
  /** Close enough to see the beach. */
  shore: (t: Time) => open(t, { isle: [170, 900], high: 138 }),
  /** Nothing but water and the far shore. */
  lake: (t: Time) => open(t, {}),
  forest,
  cliff,
  peak,
  marsh,
  street,
} satisfies Record<string, (t: Time) => Place>;
export type PlaceId = keyof typeof PLACES;

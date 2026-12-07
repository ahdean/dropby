"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import {
  DV,
  FARMS,
  FARM_IDS,
  FLOCK_LEVELS,
  GROUND,
  RELEASE,
  TERRAINS,
  TERRAIN_IDS,
  SHEEP_STEP,
  SPRINT_PACE,
  SPRINT_TIME,
  WOLF_BITE,
  WOLF_STEP,
  createFlock,
  farmSpot,
  flockOdds,
  flockScore,
  levelName,
  levelOptions,
  stepFlock,
  timeLeft,
  whyNotBuild,
  type Dir,
  type FarmId,
  type Farm,
  type Flock,
  type FlockInput,
  type FlockOptions,
  type Sheep,
  type Terrain,
  type Wolf,
} from "@/lib/adventure/flock";

/** Pixels a tile on the canvas (the page scales it). */
const T = 16;
/** On a phone: the window of tiles round you. */
const NARROW_W = 20;
const NARROW_H = 15;

const MOVE_KEYS: Record<string, Dir> = { w: "up", a: "left", s: "down", d: "right", ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right" };
const ACT_KEYS: Record<string, Dir> = { i: "up", j: "left", k: "down", l: "right" };
const ACT_LETTER: Record<Dir, string> = { up: "I", left: "J", down: "K", right: "L" };
const ARROW: Record<Dir, string> = { up: "▲", left: "◀", down: "▼", right: "▶" };

interface Hud {
  w: number;
  h: number;
  level: number | null;
  terrain: Terrain;
  /** Sheep in the wolves' pens. */
  penned: number;
  rescues: number;
  t: number;
  left: number;
  free: number;
  total: number;
  gold: number;
  built: number;
  caught: number;
  broken: number;
  meAlive: boolean;
  sprint: number;
  events: { text: string; good: boolean; key: string }[];
  over: boolean;
  won: boolean | null;
  score: number;
}

function hudOf(f: Flock): Hud {
  const me = f.side === "sheep" ? (f.sheep.find((s) => s.player) ?? f.sheep[0]) : null;
  const wolf = f.side === "wolf" ? (f.wolves.find((w) => w.player) ?? f.wolves[0]) : null;
  return {
    w: f.w,
    h: f.h,
    level: f.level,
    terrain: f.terrain,
    penned: f.sheep.filter((s) => !s.alive).length,
    rescues: me?.rescues ?? 0,
    t: f.t,
    left: timeLeft(f),
    free: f.sheep.filter((s) => s.alive).length,
    total: f.sheep.length,
    gold: me ? Math.floor(me.gold) : 0,
    built: me?.built ?? 0,
    caught: wolf?.caught ?? 0,
    broken: wolf?.broken ?? 0,
    meAlive: me ? me.alive : true,
    sprint: wolf ? Math.max(0, Math.ceil(wolf.sprintReady - f.t)) : 0,
    events: f.events.filter((e) => f.t - e.t < 4).map((e) => ({ text: e.text, good: e.good, key: `${e.t}${e.text}` })),
    over: f.over,
    won: f.won,
    score: flockScore(f),
  };
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// --- Drawing --------------------------------------------------------------------------------------

/** Each terrain's colours: its grass (two shades and a fleck), deep ground (snow, ash), and what's in the way. */
const LOOK: Record<Terrain, { a: string; b: string; fleck: string; bloom: [string, string] | null; slow: [string, string, string]; water: [string, string, string] }> = {
  meadow: { a: "#7fb35a", b: "#78ac53", fleck: "#679a45", bloom: ["#f4f1ea", "#f2d04a"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"] },
  forest: { a: "#5f9447", b: "#5a8d43", fleck: "#4a7a36", bloom: ["#c9a46a", "#9a6b3f"], slow: ["#6b5a40", "#65553c", "#54462f"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"] },
  river: { a: "#7db85c", b: "#76b056", fleck: "#5f9a45", bloom: ["#f4f1ea", "#9ad0f0"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#3f7fc4", "#3a76b8", "#7fb4e6"] },
  snow: { a: "#e3eaf0", b: "#dde5ec", fleck: "#c3d1de", bloom: null, slow: ["#fdfeff", "#f8fbfe", "#a9bfd3"], water: ["#a9cfe8", "#a1c8e3", "#e8f4fc"] },
  volcano: { a: "#4c403b", b: "#473c37", fleck: "#3a302c", bloom: ["#6b5a52", "#e2531d"], slow: ["#8a817c", "#837a75", "#a8a09a"], water: ["#d8461b", "#cc3f18", "#f59a23"] },
};

/** The ground, the pens and what's in the way: drawn once a round. */
function drawGround(f: Flock): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = f.w * T;
  c.height = f.h * T;
  const ctx = c.getContext("2d")!;
  const look = LOOK[f.terrain];
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const g = f.ground[y * f.w + x];
      const px = x * T;
      const py = y * T;
      const fleck = (colour: string, n: number) => {
        ctx.fillStyle = colour;
        if (hash % n === 0) ctx.fillRect(px + (hash % 11), py + ((hash >> 4) % 11) + 2, 2, 3);
        if (hash % (n + 2) === 0) ctx.fillRect(px + ((hash >> 3) % 12) + 1, py + ((hash >> 7) % 12), 1, 3);
      };
      if (g === GROUND.water) {
        // Water (or a frozen pond).
        ctx.fillStyle = (x + y) % 2 ? look.water[0] : look.water[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = look.water[2];
        ctx.fillRect(px + ((hash >> 2) % 8) + 2, py + ((hash >> 5) % 10) + 3, 5, 1);
        if (hash % 3 === 0) ctx.fillRect(px + ((hash >> 6) % 8) + 1, py + ((hash >> 9) % 8) + 2, 3, 1);
      } else if (g === GROUND.lava) {
        ctx.fillStyle = (x + y) % 2 ? "#d8461b" : "#cf4019";
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = "#f59a23";
        ctx.fillRect(px + ((hash >> 2) % 9) + 1, py + ((hash >> 5) % 9) + 2, 5, 3);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(px + ((hash >> 4) % 11) + 2, py + ((hash >> 8) % 11) + 2, 2, 2);
      } else if (g === GROUND.bridge) {
        // Planks across the water.
        ctx.fillStyle = look.water[0];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = "#6e4a2a";
        ctx.fillRect(px + 1, py, T - 2, T);
        ctx.fillStyle = "#a8774a";
        for (let i = 0; i < 4; i++) ctx.fillRect(px + 2, py + i * 4 + 1, T - 4, 3);
      } else if (g === GROUND.dirt) {
        ctx.fillStyle = (x + y) % 2 ? "#6b5a44" : "#665540";
        ctx.fillRect(px, py, T, T);
        fleck("#57482f", 3);
      } else if (g === GROUND.slow) {
        // Deep snow, or ash.
        ctx.fillStyle = (x + y) % 2 ? look.slow[0] : look.slow[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = look.slow[2];
        ctx.fillRect(px + 2, py + 10 + (hash % 3), 9, 1);
        ctx.fillRect(px + 6, py + 4 + (hash % 3), 7, 1);
      } else {
        ctx.fillStyle = (x + y) % 2 ? look.a : look.b;
        ctx.fillRect(px, py, T, T);
        fleck(look.fleck, 5);
        if (look.bloom && hash % 31 === 0) {
          ctx.fillStyle = hash % 2 ? look.bloom[0] : look.bloom[1];
          ctx.fillRect(px + ((hash >> 2) % 12) + 2, py + ((hash >> 5) % 12) + 2, 2, 2);
        }
      }
      if (g === GROUND.obstacle) drawObstacle(ctx, f.terrain, px, py, hash);
    }
  // The wolves' dens: fenced pens, where caught sheep are kept.
  for (const w of f.wolves) {
    const x0 = w.pen.x * T;
    const y0 = w.pen.y * T;
    const size = 4 * T;
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x0, y0 + 2, size, 2);
    ctx.fillRect(x0, y0 + size - 4, size, 2);
    ctx.fillRect(x0 + 2, y0, 2, size);
    ctx.fillRect(x0 + size - 4, y0, 2, size);
    ctx.fillStyle = "#5a3a1b";
    for (let i = 0; i <= 4; i++) {
      for (const [px, py] of [
        [x0 + i * T - (i === 4 ? 6 : 0), y0],
        [x0 + i * T - (i === 4 ? 6 : 0), y0 + size - 6],
        [x0, y0 + i * T - (i === 4 ? 6 : 0)],
        [x0 + size - 6, y0 + i * T - (i === 4 ? 6 : 0)],
      ])
        ctx.fillRect(px + 1, py, 4, 6);
    }
    // Bones in the den.
    ctx.fillStyle = "#e8e0cc";
    ctx.fillRect(w.x * T + 3, w.y * T + 25, 8, 2);
    ctx.fillRect(w.x * T + 2, w.y * T + 24, 2, 4);
    ctx.fillRect(w.x * T + 10, w.y * T + 24, 2, 4);
  }
  return c;
}

/** A rock, a pine, an ice boulder or black rock, by terrain. */
function drawObstacle(ctx: CanvasRenderingContext2D, terrain: Terrain, px: number, py: number, hash: number) {
  if (terrain === "forest") {
    // A pine from above: a round crown of needles, darker at the rim, a lighter tip in the middle.
    const rows = [4, 8, 10, 12, 12, 14, 14, 14, 14, 12, 12, 10, 8, 4];
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 3, w, 1));
    ctx.fillStyle = "#183d1d";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2, py + i + 1, w, 1));
    ctx.fillStyle = "#2a6230";
    rows.slice(2, -2).forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 3, w - 4, 1));
    ctx.fillStyle = "#3f8a44";
    for (const [a, b] of [[7, 3], [4, 6], [10, 6], [3, 10], [11, 10], [7, 12]]) ctx.fillRect(px + a, py + b, 2, 2);
    ctx.fillStyle = "#6bb86a";
    ctx.fillRect(px + 7, py + 7, 2, 2);
    if (hash % 3 === 0) {
      ctx.fillStyle = "#5aa65a";
      ctx.fillRect(px + 5, py + 4, 1, 1);
    }
    return;
  }
  const [dark, mid, light, low] =
    terrain === "snow" ? ["#5b7488", "#a9c3d6", "#e3f0f9", "#7f9bb0"] : terrain === "volcano" ? ["#121012", "#2e2a2c", "#4a4547", "#1f1c1e"] : ["#3d4045", "#8a8f96", "#b5bac0", "#62676d"];
  ctx.fillStyle = dark;
  ctx.fillRect(px + 1, py + 2, T - 2, T - 3);
  ctx.fillStyle = mid;
  ctx.fillRect(px + 2, py + 3, T - 4, T - 5);
  ctx.fillStyle = light;
  ctx.fillRect(px + 3, py + 4, 6, 3);
  ctx.fillStyle = low;
  ctx.fillRect(px + 2, py + T - 5, T - 4, 2);
  ctx.fillRect(px + T - 5, py + 6, 2, T - 9);
  if (terrain === "volcano" && hash % 2 === 0) {
    ctx.fillStyle = "#e2531d";
    ctx.fillRect(px + 5, py + 8, 4, 1);
    ctx.fillRect(px + 8, py + 9, 1, 2);
  }
}

function drawFarm(ctx: CanvasRenderingContext2D, farm: Farm, mine: boolean) {
  const x = farm.x * T;
  const y = farm.y * T;
  const s = farm.size * T;
  const def = FARMS[farm.kind];
  switch (farm.kind) {
    case "medium": // A hay field: golden, in rows.
      ctx.fillStyle = "#8a6a1e";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#e2c15a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#b8952e";
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 2, y + 3 + i * 3, s - 4, 1);
      break;
    case "small": // Clover, with a coin (it pays).
      ctx.fillStyle = "#24521f";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#3f8f3a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#8fd17a";
      for (const [a, b] of [[3, 3], [9, 4], [5, 9], [11, 11], [2, 12]]) ctx.fillRect(x + a, y + b, 2, 2);
      ctx.fillStyle = "#f2d04a";
      ctx.fillRect(x + 10, y + 2, 4, 4);
      ctx.fillStyle = "#c79a1e";
      ctx.fillRect(x + 11, y + 3, 2, 2);
      break;
    case "hard": // A thick hedge.
      ctx.fillStyle = "#1d401b";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#2f6b2c";
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = "#4a9a44";
      for (const [a, b] of [[3, 3], [8, 4], [4, 9], [10, 9]]) ctx.fillRect(x + a, y + b, 3, 3);
      break;
    case "thorn": // Brambles.
      ctx.fillStyle = "#3b2418";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#6b4a3a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#e6d6b0";
      for (const [a, b] of [[2, 2], [7, 3], [12, 2], [4, 7], [10, 8], [2, 12], [8, 12], [13, 13]]) {
        ctx.fillRect(x + a, y + b, 1, 2);
        ctx.fillRect(x + a - 1, y + b + 1, 3, 1);
      }
      ctx.fillStyle = "#8a3b8a";
      for (const [a, b] of [[5, 4], [11, 5], [6, 11]]) ctx.fillRect(x + a, y + b, 2, 2);
      break;
    case "stone": // A stone fold.
      ctx.fillStyle = "#4b5056";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#9aa0a6";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#6d7379";
      ctx.fillRect(x + 1, y + 5, s - 2, 1);
      ctx.fillRect(x + 1, y + 10, s - 2, 1);
      ctx.fillRect(x + 7, y + 1, 1, 4);
      ctx.fillRect(x + 4, y + 6, 1, 4);
      ctx.fillRect(x + 11, y + 6, 1, 4);
      ctx.fillRect(x + 8, y + 11, 1, 4);
      ctx.fillStyle = "#c4c9ce";
      ctx.fillRect(x + 2, y + 2, 4, 1);
      break;
    case "large": // A red barn, seen from above: its roof, ridge and a white trim.
      ctx.fillStyle = "#5a1e18";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#c0503f";
      ctx.fillRect(x + 1, y + 1, s - 2, s / 2 - 1);
      ctx.fillStyle = "#93372b";
      ctx.fillRect(x + 1, y + s / 2, s - 2, s / 2 - 1);
      ctx.fillStyle = "#e8e0cc";
      ctx.fillRect(x + 1, y + s / 2 - 1, s - 2, 2);
      ctx.fillStyle = "#a8402f";
      for (let i = 4; i < s - 2; i += 5) {
        ctx.fillRect(x + i, y + 2, 1, s / 2 - 4);
        ctx.fillRect(x + i, y + s / 2 + 2, 1, s / 2 - 4);
      }
      break;
  }
  // Bitten: cracks, and what's left of it in pips.
  if (farm.hp < def.hp) {
    ctx.fillStyle = "rgba(20,10,0,0.7)";
    ctx.fillRect(x + s / 2 - 1, y + 2, 1, s / 2);
    ctx.fillRect(x + s / 2, y + s / 2, 3, 1);
    ctx.fillRect(x + s / 2 + 2, y + s / 2, 1, s / 3);
  }
  if (def.hp > 1) {
    for (let i = 0; i < def.hp; i++) {
      ctx.fillStyle = i < farm.hp ? "#ffffff" : "rgba(0,0,0,0.5)";
      ctx.fillRect(x + 2 + i * 3, y + s - 3, 2, 2);
    }
  }
  if (mine) {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + s - 3, y + s - 3, 2, 2);
  }
}

/** Where a walker is drawn: partway from its last tile to this one. */
function placeOf(m: { x: number; y: number; px: number; py: number; movedAt: number }, t: number, step: number): [number, number] {
  const k = Math.max(0, Math.min(1, (t - m.movedAt) / step));
  return [m.px + (m.x - m.px) * k, m.py + (m.y - m.py) * k];
}

function facing(m: { x: number; y: number; px: number; py: number }): Dir {
  if (m.x > m.px) return "right";
  if (m.x < m.px) return "left";
  if (m.y < m.py) return "up";
  return "down";
}

function drawSheep(ctx: CanvasRenderingContext2D, s: Sheep, t: number) {
  const [fx, fy] = placeOf(s, t, SHEEP_STEP);
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const dir = s.alive ? facing(s) : "down";
  // Just set free: it flickers while it can't be caught.
  if (s.alive && t < s.safeUntil && Math.floor(t * 8) % 2 === 0) return;
  // Legs, then the fleece (a lumpy white cloud), then the dark face toward where it's going.
  ctx.fillStyle = "#2c2622";
  ctx.fillRect(x + 4, y + 12, 2, 3);
  ctx.fillRect(x + 10, y + 12, 2, 3);
  ctx.fillStyle = "#5b5348";
  ctx.fillRect(x + 2, y + 3, 12, 10);
  ctx.fillRect(x + 3, y + 2, 10, 12);
  ctx.fillStyle = s.alive ? "#f4f1ea" : "#b9b3a8";
  ctx.fillRect(x + 3, y + 3, 10, 10);
  ctx.fillRect(x + 4, y + 2, 8, 1);
  ctx.fillStyle = s.alive ? "#ddd6c8" : "#9d978c";
  ctx.fillRect(x + 4, y + 10, 8, 2);
  ctx.fillStyle = s.alive ? "#ffffff" : "#cdc7bc";
  ctx.fillRect(x + 5, y + 4, 3, 2);
  const [hx, hy] = dir === "left" ? [0, 5] : dir === "right" ? [11, 5] : dir === "up" ? [6, 0] : [6, 10];
  ctx.fillStyle = "#3a3330";
  ctx.fillRect(x + hx, y + hy, 5, 5);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + hx + 1, y + hy + 1, 1, 1);
  ctx.fillRect(x + hx + 3, y + hy + 1, 1, 1);
  if (!s.alive) {
    // Penned: a rope round it, and now and then a call for help.
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x + 2, y + 7, 12, 2);
    if (Math.floor(t * 1.5 + s.id) % 3 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 11, y - 7, 6, 8);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(x + 13, y - 6, 2, 4);
      ctx.fillRect(x + 13, y - 1, 2, 1);
    }
  }
  if (s.player) {
    // A yellow marker over your sheep.
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(x + 4, y - 7, 9, 2);
    ctx.fillRect(x + 6, y - 5, 5, 2);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + 5, y - 7, 7, 1);
    ctx.fillRect(x + 7, y - 5, 3, 1);
    ctx.fillRect(x + 8, y - 4, 1, 1);
  }
}

/** A wolf from above, facing down (its tail at the top): two canvas pixels a dot. */
const WOLF_ART = [
  "................",
  ".......kk.......",
  "......kllk......",
  "......kggk......",
  "......kddk......",
  "....kkkddkkk....",
  "...kgggddgggk...",
  "..kkgggddgggkk..",
  "..kgkggddggkgk..",
  "...kgggddgggk...",
  "...kgggddgggk...",
  "..kkgggddgggkk..",
  "..kdk.kggk.kdk..",
  "...kkgeggegkk...",
  "....kgllllgk....",
  ".....klnnlk.....",
];
const WOLF_COLOURS = { k: "#25282c", g: "#858b92", d: "#5a6067", l: "#d0d3d6", e: "#ffd23f", n: "#111111" };
const WOLF_ASLEEP = { ...WOLF_COLOURS, g: "#646a71", d: "#474c52", l: "#a7abb0", e: "#25282c" };
const wolfSprites = new Map<string, HTMLCanvasElement>();

/** The wolf turned to face a way (drawn once and kept). */
function wolfSprite(dir: Dir, asleep: boolean): HTMLCanvasElement {
  const key = dir + (asleep ? "z" : "");
  const kept = wolfSprites.get(key);
  if (kept) return kept;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  const colours: Record<string, string> = asleep ? WOLF_ASLEEP : WOLF_COLOURS;
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      // Which dot of the facing-down drawing lands here.
      const [row, col] = dir === "down" ? [y, x] : dir === "up" ? [15 - y, x] : dir === "right" ? [x, y] : [15 - x, y];
      const ch = WOLF_ART[row][col];
      if (ch === ".") continue;
      ctx.fillStyle = colours[ch];
      ctx.fillRect(x * 2, y * 2, 2, 2);
    }
  wolfSprites.set(key, c);
  return c;
}

function drawWolf(ctx: CanvasRenderingContext2D, w: Wolf, f: Flock) {
  const sprinting = f.t < w.sprintUntil;
  const [fx, fy] = placeOf(w, f.t, WOLF_STEP * (sprinting ? SPRINT_PACE : 1));
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const dir = facing(w);
  const asleep = f.t < RELEASE;
  const across = dir === "left" || dir === "right";
  const [dx, dy] = DV[dir];
  // Speed lines behind a sprinting wolf.
  if (sprinting) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (let i = 0; i < 3; i++) {
      if (across) ctx.fillRect(x + (dx > 0 ? -7 : 2 * T + 1), y + 9 + i * 6, 6, 1);
      else ctx.fillRect(x + 9 + i * 6, y + (dy > 0 ? -7 : 2 * T + 1), 1, 6);
    }
  }
  // A shadow, then the wolf.
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(x + 6, y + 6, 22, 22);
  ctx.drawImage(wolfSprite(dir, asleep), x, y);
  // A bite: a white snap in front of it.
  if (f.t < w.nextBite - WOLF_BITE + 0.18) {
    ctx.fillStyle = "#ffffff";
    const bx = across ? (dx > 0 ? x + 2 * T : x - 5) : x + 10;
    const by = across ? y + 10 : dy > 0 ? y + 2 * T : y - 5;
    for (let i = 0; i < 3; i++) ctx.fillRect(across ? bx + (i % 2) * 2 : bx + i * 4, across ? by + i * 4 : by + (i % 2) * 2, 3, 3);
  }
  // Asleep: z's; stung: stars.
  ctx.font = "bold 10px monospace";
  if (asleep) {
    ctx.fillStyle = "#ffffff";
    ctx.fillText("z", x + 24, y + 6 - ((f.t * 4) % 4));
  }
  if (f.t < w.stunUntil) {
    ctx.fillStyle = "#ffd23f";
    for (let i = 0; i < 3; i++) {
      const a = f.t * 6 + (i * Math.PI * 2) / 3;
      ctx.fillRect(x + T + Math.cos(a) * 12 - 1, y + 2 + Math.sin(a) * 4, 3, 3);
    }
  }
  if (w.player) {
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(x + 11, y - 8, 11, 2);
    ctx.fillRect(x + 13, y - 6, 7, 2);
    ctx.fillStyle = "#ff6b4a";
    ctx.fillRect(x + 12, y - 8, 9, 1);
    ctx.fillRect(x + 14, y - 6, 5, 1);
    ctx.fillRect(x + 16, y - 5, 1, 1);
  }
}

function drawFlock(ctx: CanvasRenderingContext2D, f: Flock, ground: HTMLCanvasElement, cam: { x: number; y: number }, farm: FarmId, keys: boolean) {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  ctx.drawImage(ground, 0, 0);
  // Lava glows, a few bright spots moving about.
  if (f.terrain === "volcano") {
    const beat = Math.floor(f.t * 3);
    ctx.fillStyle = "#ffe08a";
    for (let k = 0; k < f.ground.length; k++) {
      if (f.ground[k] !== GROUND.lava || (k * 7 + beat) % 11 !== 0) continue;
      const x = k % f.w;
      ctx.fillRect(x * T + ((k + beat) % 10) + 3, ((k - x) / f.w) * T + ((k * 3 + beat) % 10) + 3, 2, 2);
    }
  }
  for (const fm of f.farms.values()) drawFarm(ctx, fm, f.side === "sheep" && f.sheep[fm.owner]?.player);
  // Where your farm would go, for each of I J K L.
  const me = f.side === "sheep" ? f.sheep.find((s) => s.player) : null;
  if (me?.alive) {
    const size = FARMS[farm].size;
    ctx.font = "bold 9px monospace";
    for (const dir of ["up", "left", "down", "right"] as Dir[]) {
      const at = farmSpot(me.x, me.y, dir, size);
      const ok = !whyNotBuild(f, me, dir, farm);
      ctx.strokeStyle = ok ? "rgba(255,255,255,0.55)" : "rgba(160,30,20,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(at.x * T + 1.5, at.y * T + 1.5, size * T - 3, size * T - 3);
      if (keys && ok) {
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.fillText(ACT_LETTER[dir], at.x * T + (size * T) / 2 - 3, at.y * T + (size * T) / 2 + 3);
      }
    }
  }
  for (const s of f.sheep) if (!s.alive) drawSheep(ctx, s, f.t);
  for (const s of f.sheep) if (s.alive) drawSheep(ctx, s, f.t);
  for (const w of f.wolves) drawWolf(ctx, w, f);
  ctx.restore();
}

// --- The screen -----------------------------------------------------------------------------------

const subscribeNarrow = (cb: () => void) => {
  const m = window.matchMedia("(max-width: 639px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const narrowNow = () => window.matchMedia("(max-width: 639px)").matches;
const subscribeCoarse = (cb: () => void) => {
  const m = window.matchMedia("(pointer: coarse)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const coarseNow = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * Flock & Fangs on screen. Pick a level (played as a sheep; winning opens
 * the next) or set up free play (which side, how many sheep and wolves, the
 * map, how long), then play: a sheep walks with WASD and builds with IJKL
 * (1–6 picks the farm; tap twice at one of your farms to clear it); a wolf
 * runs with WASD, bites with IJKL (or by running into a farm) and sprints
 * with Space. On a phone: hold the arrows to walk and tap the build (or
 * bite) pad. Everyone else is the computer.
 */
export function FlockGame({
  opened,
  onDone,
  onBack,
  note,
  busy,
}: {
  /** How many levels past the first are open. */
  opened: number;
  /** The score, the level played (null: free play) and whether the player's side won. */
  onDone: (score: number, level: number | null, won: boolean) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const flock = useRef<Flock | null>(null);
  const ground = useRef<HTMLCanvasElement | null>(null);
  const input = useRef<FlockInput>({ move: null, act: null, farm: "medium", sprint: false });
  const held = useRef<Dir[]>([]);
  const reported = useRef(false);
  const narrow = useSyncExternalStore(subscribeNarrow, narrowNow, () => false);
  const coarse = useSyncExternalStore(subscribeCoarse, coarseNow, () => false);
  const [opts, setOpts] = useState<FlockOptions>({ side: "sheep", sheep: 10, wolves: 4, minutes: 3, terrain: "meadow" });
  /** Free play's own settings (kept while levels are played). */
  const [free, setFree] = useState<FlockOptions>({ side: "sheep", sheep: 10, wolves: 4, minutes: 3, terrain: "meadow" });
  const [mode, setMode] = useState<"levels" | "free">("levels");
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [farm, setFarm] = useState<FarmId>("medium");
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const viewW = narrow ? NARROW_W * T : (hud?.w ?? 44) * T;
  const viewH = narrow ? NARROW_H * T : (hud?.h ?? 32) * T;
  const playing = Boolean(round && hud && !hud.over);
  const side = opts.side;

  const pickFarm = (id: FarmId) => {
    setFarm(id);
    input.current.farm = id;
  };

  // The game loop: move on, draw, and now and then refresh the numbers.
  useEffect(() => {
    if (!round) return;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const frame = (now: number) => {
      const f = flock.current;
      const g = ground.current;
      const ctx = canvas.current?.getContext("2d");
      if (!f || !g || !ctx) return;
      const dt = Math.min(0.1, (now - last) / 1000) * speed;
      last = now;
      if (!paused) stepFlock(f, dt, input.current, Math.random);
      // The camera: the whole meadow, or (on a phone) the bit round you.
      const me = f.side === "sheep" ? f.sheep.find((s) => s.player) : f.wolves.find((w) => w.player);
      let cam = { x: 0, y: 0 };
      if (narrow && me) {
        const [fx, fy] = placeOf(me, f.t, f.side === "sheep" ? SHEEP_STEP : WOLF_STEP);
        const cx = (fx + (f.side === "wolf" ? 1 : 0.5)) * T - ctx.canvas.width / 2;
        const cy = (fy + (f.side === "wolf" ? 1 : 0.5)) * T - ctx.canvas.height / 2;
        cam = { x: Math.max(0, Math.min(f.w * T - ctx.canvas.width, cx)), y: Math.max(0, Math.min(f.h * T - ctx.canvas.height, cy)) };
      }
      drawFlock(ctx, f, g, cam, input.current.farm, !coarse);
      if (now - lastHud > 150 || f.over) {
        lastHud = now;
        setHud(hudOf(f));
      }
      if (f.over) {
        if (!reported.current) {
          reported.current = true;
          onDone(flockScore(f), f.level, f.won === true);
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round, speed, paused, narrow, coarse, onDone]);

  // Switching away pauses the game.
  useEffect(() => {
    if (!round) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round]);

  // Keys: WASD (or arrows) to walk, IJKL to build or bite, 1–6 for the farm, Space to sprint.
  useEffect(() => {
    if (!playing) return;
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const move = MOVE_KEYS[key];
      const act = ACT_KEYS[key];
      if (move) {
        e.preventDefault();
        held.current = [...held.current.filter((d) => d !== move), move];
        input.current.move = move;
      } else if (act) {
        e.preventDefault();
        // A held key repeats: only a real press builds (two quick presses at your own farm clear it).
        if (!e.repeat) input.current.act = act;
      } else if (key >= "1" && key <= "6" && flock.current?.side === "sheep") {
        e.preventDefault();
        const id = FARM_IDS[Number(key) - 1];
        setFarm(id);
        input.current.farm = id;
      } else if (key === " ") {
        e.preventDefault();
        input.current.sprint = true;
      } else if (key === "p") {
        setPaused((p) => !p);
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const move = MOVE_KEYS[key];
      if (!move) return;
      held.current = held.current.filter((d) => d !== move);
      input.current.move = held.current.at(-1) ?? null;
    };
    const blur = () => {
      held.current = [];
      input.current.move = null;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [playing]);

  const begin = (o: FlockOptions) => {
    const f = createFlock(o, Math.random);
    flock.current = f;
    ground.current = drawGround(f);
    input.current = { move: null, act: null, farm, sprint: false };
    held.current = [];
    reported.current = false;
    setOpts(o);
    setSpeed(1);
    setPaused(false);
    setHud(hudOf(f));
    setRound((r) => r + 1);
    // On a phone, bring the whole game (map and pads) into view.
    if (narrow) requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  // Touch: hold an arrow to walk; tap the build pad.
  const holdMove = (dir: Dir) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    held.current = [...held.current.filter((d) => d !== dir), dir];
    input.current.move = dir;
  };
  const letGo = (dir: Dir) => () => {
    held.current = held.current.filter((d) => d !== dir);
    input.current.move = held.current.at(-1) ?? null;
  };
  const act = (dir: Dir) => {
    input.current.act = dir;
  };

  const sheepSide = side === "sheep";
  const set = (patch: Partial<FlockOptions>) => setFree((o) => ({ ...o, ...patch }));

  // Setting up.
  if (!round || !hud) {
    const count = (label: string, value: number, min: number, max: number, onChange: (n: number) => void, emoji: string) => (
      <div className="flex items-center gap-2">
        <span className="w-24 text-ink">
          {emoji} {label}
        </span>
        <Button size="sm" variant="dark" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}>
          −
        </Button>
        <span className="w-8 text-center text-ink" aria-live="polite">
          {value}
        </span>
        <Button size="sm" variant="dark" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}>
          +
        </Button>
      </div>
    );
    const keysHelp = (asSheep: boolean) => (
      <div className="text-[15px] text-ink-dim">
        {asSheep ? (
          <p>
            <b className="text-ink">Keys:</b> WASD to walk · I J K L to build a farm up, left, down or right (tap twice at one of your own farms to clear it, half the cost back) · 1–6 to pick the farm. <b className="text-ink">Phone:</b> hold the arrows to walk; tap the build pad.
          </p>
        ) : (
          <p>
            <b className="text-ink">Keys:</b> WASD to run · I J K L to bite (running into a farm bites it too) · Space to sprint for {SPRINT_TIME} seconds. <b className="text-ink">Phone:</b> hold the arrows; tap the bite pad and Sprint.
          </p>
        )}
      </div>
    );
    return (
      <div className="space-y-3">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <div className="slot space-y-3 p-3">
          <p className="font-display text-[12px] text-ink">🐑 Flock & Fangs 🐺</p>
          <p className="text-[16px] text-ink-dim">
            Sheep build farms to wall themselves in; wolves hunt them. A sheep slips through a gap one tile wide, but a wolf is two tiles across and needs a gap of two, so leave yourself a one-tile door. Wolves break farms by biting them, and catch a sheep they run over or snap at one right beside them. Caught sheep are dragged to the wolves&apos; pens: walk onto one there to set it free. The wolves wake after {RELEASE} seconds; the flock wins if any sheep is still free when time runs out.
          </p>
          <div className="flex gap-2" role="tablist" aria-label="How to play">
            {(
              [
                ["levels", "🏆 Levels"],
                ["free", "🎲 Free play"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`tile px-3 py-2 ${mode === id ? "tile-locked" : "tile-dark"}`}>
                {label}
              </button>
            ))}
          </div>
          {mode === "levels" ? (
            <>
              <p className="text-[15px] text-ink-dim">Play as a sheep. Each level is a new place, with more wolves and fewer sheep; keep the flock free till time&apos;s up to open the next.</p>
              <ul className="grid gap-2" aria-label="Levels">
                {FLOCK_LEVELS.map((l, i) => {
                  const t = TERRAINS[l.terrain];
                  const locked = i > opened;
                  return (
                    <li key={i}>
                      <button type="button" disabled={locked} onClick={() => begin(levelOptions(i))} className={`slot flex w-full items-center gap-3 px-3 py-2 text-left ${locked ? "opacity-55" : "hover:bg-panel-3"}`}>
                        <span className="text-[28px]" aria-hidden="true">
                          {locked ? "🔒" : t.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-ink">
                            {i + 1}. {t.name}
                          </span>
                          <span className="block text-[14px] text-ink-dim">
                            🐑 {l.sheep} against 🐺 {l.wolves} · {l.minutes} min · {t.w} × {t.h}
                          </span>
                          <span className="block text-[14px] text-ink-faint">{locked ? `Win ${levelName(i - 1)} to open it.` : t.blurb}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {keysHelp(true)}
            </>
          ) : (
            <>
              <div>
                <div className="label">Play as</div>
                <div className="flex gap-2">
                  {(["sheep", "wolf"] as const).map((sd) => (
                    <button key={sd} type="button" aria-pressed={free.side === sd} onClick={() => set({ side: sd })} className={`tile px-3 py-2 ${free.side === sd ? "tile-locked" : "tile-dark"}`}>
                      {sd === "sheep" ? "🐑 A sheep" : "🐺 A wolf"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                {count("Sheep", free.sheep, 1, 16, (n) => set({ sheep: n }), "🐑")}
                {count("Wolves", free.wolves, 1, 6, (n) => set({ wolves: n }), "🐺")}
              </div>
              <div>
                <div className="label">Map</div>
                <div className="flex flex-wrap gap-2">
                  {TERRAIN_IDS.map((id) => (
                    <button key={id} type="button" aria-pressed={(free.terrain ?? "meadow") === id} title={TERRAINS[id].blurb} onClick={() => set({ terrain: id })} className={`tile px-3 py-1 ${(free.terrain ?? "meadow") === id ? "tile-locked" : "tile-dark"}`}>
                      {TERRAINS[id].emoji} {TERRAINS[id].name}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[14px] text-ink-faint">{TERRAINS[free.terrain ?? "meadow"].blurb}</p>
              </div>
              <div>
                <div className="label">Round</div>
                <div className="flex gap-2">
                  {[2, 3, 5].map((m) => (
                    <button key={m} type="button" aria-pressed={free.minutes === m} onClick={() => set({ minutes: m })} className={`tile px-3 py-1 ${free.minutes === m ? "tile-locked" : "tile-dark"}`}>
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
              {keysHelp(free.side === "sheep")}
              <Button variant="join" onClick={() => begin({ ...free, level: null })}>
                Start
              </Button>
            </>
          )}
          <ul className="grid gap-1 text-[14px] text-ink-dim sm:grid-cols-2" aria-label="Farms">
            {FARM_IDS.map((id) => (
              <li key={id}>
                {FARMS[id].emoji} <span className="text-ink">{FARMS[id].name}</span> · {FARMS[id].cost ? `${FARMS[id].cost} gold` : "free"}: {FARMS[id].blurb}
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  const awakeIn = Math.max(0, Math.ceil(RELEASE - hud.t));
  return (
    <div ref={top} className="scroll-mt-24 space-y-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        {hud.level !== null && (
          <span className="text-ink-dim" title={`Level ${hud.level + 1}: ${TERRAINS[hud.terrain].name}`}>
            {TERRAINS[hud.terrain].emoji} {hud.level + 1}
            <span className="hidden sm:inline">. {TERRAINS[hud.terrain].name}</span>
          </span>
        )}
        <span>⏱ {clock(hud.left)}</span>
        <span title="Sheep still free">
          🐑 {hud.free}/{hud.total}
        </span>
        {hud.penned > 0 && <span title="Sheep in the wolves' pens">⛓ {hud.penned}</span>}
        {sheepSide ? (
          <>
            <span title="Your gold">💰 {hud.gold}</span>
            <span title="Farms you've built">🌾 {hud.built}</span>
          </>
        ) : (
          <>
            <span title="Sheep you've caught">🐺 {hud.caught}</span>
            <span title="Sprint (Space)">{hud.sprint > 0 ? `💨 ${hud.sprint}s` : "💨 ready"}</span>
          </>
        )}
        {awakeIn > 0 && !hud.over && (
          <span className="text-[#c0392b]" title="Wolves wake in">
            <span className="sm:hidden">💤 {awakeIn}s</span>
            <span className="hidden sm:inline">Wolves wake in {awakeIn}s</span>
          </span>
        )}
        {!hud.over && (
          <span className="ml-auto flex gap-1">
            {(!hud.meAlive || speed > 1) && (
              <Button size="sm" variant="dark" onClick={() => setSpeed((s) => (s > 1 ? 1 : 4))} aria-pressed={speed > 1}>
                {speed > 1 ? "×1" : "⏩ ×4"}
              </Button>
            )}
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
              {paused ? "▶" : "❚❚"}
            </Button>
            <Button size="sm" variant="dark" onClick={() => begin(opts)} aria-label="Restart" title="Start this round again">
              ↺
            </Button>
          </span>
        )}
      </div>

      {sheepSide && (
        <div className="flex gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="radiogroup" aria-label="Farm to build">
          {FARM_IDS.map((id, i) => {
            const def = FARMS[id];
            const can = hud.gold >= def.cost;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={farm === id}
                onClick={() => pickFarm(id)}
                title={def.blurb}
                className={`tile shrink-0 px-2 py-1 text-[14px] ${farm === id ? "tile-locked" : "tile-dark"} ${can ? "" : "opacity-50"}`}
              >
                <span className="hidden text-ink-faint sm:inline">{i + 1} </span>
                {def.emoji} {def.name.replace(" farm", "")} {def.cost ? `${def.cost}💰` : "free"}
              </button>
            );
          })}
        </div>
      )}

      <div className="relative mx-auto w-full" style={{ maxWidth: narrow ? 480 : 900 }}>
        <canvas
          ref={canvas}
          width={viewW}
          height={viewH}
          className="block w-full touch-none border-4 border-black bg-[#4f7a38]"
          style={{ imageRendering: "pixelated" }}
          aria-label={`${TERRAINS[hud.terrain].name}: ${sheepSide ? "your sheep has the yellow marker" : "your wolf has the red marker"}`}
        />
        {/* What just happened: over the top of the map (on a phone, under it, so it never hides you). */}
        {!narrow && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex flex-col items-center gap-1" role="status">
            {hud.events.slice(-2).map((e) => (
              <span key={e.key} className={`bg-black/70 px-2 py-0.5 text-[15px] ${e.good ? "text-[#bff0a8]" : "text-[#ffc2b8]"}`}>
                {e.text}
              </span>
            ))}
          </div>
        )}
        {paused && !hud.over && (
          <button type="button" className="absolute inset-0 flex items-center justify-center bg-black/50 font-display text-[12px] text-white" onClick={() => setPaused(false)}>
            Paused: tap to carry on
          </button>
        )}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-auto bg-black/65 p-4 text-center text-white">
            <p className="font-display text-[12px]">
              {hud.level !== null && hud.won ? `${levelName(hud.level)} passed!` : hud.won ? (sheepSide ? "The flock survives!" : "Every sheep penned!") : sheepSide ? "The wolves penned everyone." : "Some sheep got away."}
            </p>
            <p className="text-[16px]">
              {hud.free} of {hud.total} sheep free ·{" "}
              {sheepSide ? `${hud.meAlive ? "you made it" : "you were penned"} · ${hud.built} farms built${hud.rescues ? ` · ${hud.rescues} set free` : ""}` : `you caught ${hud.caught} · broke ${hud.broken} farms`} · score {hud.score}
              {flockOdds(sheepSide ? "sheep" : "wolf", hud.total, opts.wolves) !== 1 ? ` (×${flockOdds(sheepSide ? "sheep" : "wolf", hud.total, opts.wolves).toFixed(1)} for the odds)` : ""}
            </p>
            <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {hud.level !== null && hud.won && hud.level + 1 < FLOCK_LEVELS.length && hud.level + 1 <= opened && (
                <Button variant="join" icon="right" onClick={() => begin(levelOptions(hud.level! + 1))}>
                  {TERRAINS[FLOCK_LEVELS[hud.level + 1].terrain].emoji} Level {hud.level + 2}: {levelName(hud.level + 1)}
                </Button>
              )}
              <Button variant={hud.level !== null && hud.won && hud.level + 1 <= opened && hud.level + 1 < FLOCK_LEVELS.length ? "dark" : "join"} onClick={() => begin(opts)}>
                {hud.won ? "Play again" : "Try again"}
              </Button>
              <Button variant="dark" onClick={() => setRound(0)}>
                {hud.level !== null ? "Levels" : "Change setup"}
              </Button>
            </div>
          </div>
        )}
      </div>
      {narrow && (
        <p className={`min-h-[1.3em] truncate text-center text-[14px] ${hud.events.at(-1)?.good === false ? "text-[#c0392b]" : "text-ink-dim"}`} role="status">
          {hud.events.at(-1)?.text ?? (!hud.meAlive && sheepSide ? "In a pen: wait for a friend, or ⏩" : "")}
        </p>
      )}
      {sheepSide && <p className="hidden text-center text-[14px] text-ink-faint sm:block">{FARMS[farm].emoji} {FARMS[farm].blurb}</p>}

      {/* Touch controls. */}
      {!hud.over && (coarse || narrow) && (
        <div className="flex items-start justify-between gap-3 px-1 select-none">
          <div className="grid grid-cols-3 gap-1" aria-label="Walk">
            {(["", "up", "", "left", "", "right", "", "down", ""] as (Dir | "")[]).map((d, i) =>
              d ? (
                <button
                  key={i}
                  type="button"
                  aria-label={`Walk ${d}`}
                  className="tile tile-dark h-12 w-12 touch-none text-[18px]"
                  onPointerDown={holdMove(d)}
                  onPointerUp={letGo(d)}
                  onPointerCancel={letGo(d)}
                  onPointerLeave={letGo(d)}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {ARROW[d]}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="text-[13px] text-ink-dim">{sheepSide ? `Build ${FARMS[farm].emoji}` : "Bite"}</span>
            <div className="grid grid-cols-3 gap-1" aria-label={sheepSide ? "Build" : "Bite"}>
              {(["", "up", "", "left", "", "right", "", "down", ""] as (Dir | "")[]).map((d, i) =>
                d ? (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${sheepSide ? "Build" : "Bite"} ${d}`}
                    className="tile tile-locked h-11 w-11 touch-none text-[15px]"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      act(d);
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    {ARROW[d]}
                  </button>
                ) : i === 4 && !sheepSide ? (
                  <button
                    key={i}
                    type="button"
                    aria-label="Sprint"
                    className="tile tile-dark h-11 w-11 touch-none text-[17px]"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      input.current.sprint = true;
                    }}
                  >
                    💨
                  </button>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>
          </div>
        </div>
      )}
      {!coarse && !narrow && !hud.over && (
        <p className="text-center text-[14px] text-ink-faint">
          {sheepSide ? "WASD walk · IJKL build · 1–6 farm · P pause" : "WASD run · IJKL bite · Space sprint · P pause"}
        </p>
      )}
    </div>
  );
}

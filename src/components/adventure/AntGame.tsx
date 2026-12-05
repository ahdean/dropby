"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import {
  ANT_LEVELS,
  CHAMBER_SPOTS,
  DIRT,
  ENEMIES,
  FOODS,
  FORAGE_RANGE,
  HERO_HP,
  LOG,
  MAX_CHAMBERS,
  NEST_COST,
  NEST_REACH,
  ROCK,
  ROLES,
  UG_ENTRANCE,
  UG_H,
  UG_TOP,
  UG_W,
  WATER,
  capacity,
  colonyScore,
  count,
  createWorld,
  foundNest,
  heightAt,
  inReach,
  markFood,
  sendHero,
  setSplit,
  step,
  tunnels,
  whyNotNest,
  type Food,
  type Nest,
  type Point,
  type Role,
  type World,
} from "@/lib/adventure/ants";

type Ctx = CanvasRenderingContext2D;

/** A tile on the picture of the ground, and a unit of height. */
const TW = 24;
const TH = 12;
const HZ = 9;
/** How deep the soil under the ground goes (seen along the front edges). */
const BASE = -1.6;
/** The surface view's size (it's scaled to fit the page). */
const VIEW_W = 720;
const VIEW_H = 480;

/** Each level's colours: grass (two shades), bare earth, water, and the little things growing. */
const LOOKS: Record<string, { grass: [string, string]; dirt: string; water: string; bank: string; deco: string[]; decoKind: "flowers" | "leaves" | "ferns"; decoEvery: number }> = {
  garden: { grass: ["#7cc05a", "#74b852"], dirt: "#a8865a", water: "#4f8fd0", bank: "#6a5034", deco: ["#f2c94c", "#e0584a", "#ffffff", "#c86ad0"], decoKind: "flowers", decoEvery: 13 },
  meadow: { grass: ["#9acd5a", "#90c452"], dirt: "#b0905e", water: "#4f8fd0", bank: "#6a5034", deco: ["#f2c94c", "#8a6ad8", "#ffffff", "#e87aa0", "#f08a2a"], decoKind: "flowers", decoEvery: 4 },
  woods: { grass: ["#6a8a3a", "#62823a"], dirt: "#8a6a42", water: "#3f7ab0", bank: "#4a3420", deco: ["#b8742a", "#d89a3a", "#8a4a22", "#c8a040"], decoKind: "leaves", decoEvery: 3 },
  jungle: { grass: ["#3f8a3a", "#3a8034"], dirt: "#6a5232", water: "#3a7a8a", bank: "#3a2a1a", deco: ["#2a6a2a", "#5ab04a", "#7ad05a"], decoKind: "ferns", decoEvery: 3 },
};

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/** The ground drawn once (it doesn't change), and where its top is. */
interface Ground {
  canvas: HTMLCanvasElement;
  top: number;
}

function project(w: World, top: number, x: number, y: number, lift = 0): [number, number] {
  return [((x - y) * TW) / 2 + (w.size * TW) / 2, ((x + y) * TH) / 2 - (heightAt(w, x, y) + lift) * HZ + top];
}

/** A point on the picture back to the ground (allowing for the hills). */
function toWorld(w: World, top: number, bx: number, by: number): Point {
  let h = 0;
  let x = 0;
  let y = 0;
  for (let i = 0; i < 4; i++) {
    const u = (bx - (w.size * TW) / 2) / (TW / 2);
    const v = (by - top + h * HZ) / (TH / 2);
    x = (u + v) / 2;
    y = (v - u) / 2;
    h = heightAt(w, x, y);
  }
  return { x, y };
}

function drawGround(w: World): Ground {
  const S = w.size;
  const V = S + 1;
  let maxH = 0;
  for (const h of w.heights) maxH = Math.max(maxH, h);
  const top = Math.ceil((maxH + 2) * HZ) + 6;
  const canvas = document.createElement("canvas");
  canvas.width = S * TW;
  canvas.height = S * TH + top + Math.ceil(-BASE * HZ) + 10;
  const ctx = canvas.getContext("2d")!;
  const look = LOOKS[w.level.id] ?? LOOKS.garden;
  const P = (x: number, y: number, h: number): [number, number] => [((x - y) * TW) / 2 + (S * TW) / 2, ((x + y) * TH) / 2 - h * HZ + top];
  const H = (x: number, y: number) => w.heights[y * V + x];
  const tileOf = (x: number, y: number) => (x >= 0 && y >= 0 && x < S && y < S ? w.tiles[y * S + x] : -1);
  const quad = (pts: [number, number][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    for (const p of pts.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  // Back to front, so nearer hills cover what's behind them.
  for (let s = 0; s <= 2 * (S - 1); s++)
    for (let x = Math.max(0, s - S + 1); x <= Math.min(S - 1, s); x++) {
      const y = s - x;
      const tile = w.tiles[y * S + x];
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      let [h00, h10, h11, h01] = [H(x, y), H(x + 1, y), H(x + 1, y + 1), H(x, y + 1)];
      // The soil walls along the front edges, so the ground looks like a block cut out of the earth.
      if (x === S - 1) quad([P(S, y, h10), P(S, y + 1, h11), P(S, y + 1, BASE), P(S, y, BASE)], "#4a321e");
      if (y === S - 1) quad([P(x, S, h01), P(x + 1, S, h11), P(x + 1, S, BASE), P(x, S, BASE)], "#5e4028");
      if (tile === WATER) {
        // The bank under the water shows where the water sits lower than the land.
        quad([P(x, y, h00), P(x + 1, y, h10), P(x + 1, y + 1, h11), P(x, y + 1, h01)], look.bank);
        h00 = h10 = h11 = h01 = w.waterLevel;
      }
      // Light from the top left: slopes facing it are brighter, slopes facing away darker.
      const dx = (h10 + h11 - h00 - h01) / 2;
      const dy = (h01 + h11 - h00 - h10) / 2;
      const k = Math.max(0.62, Math.min(1.35, 1 - 0.9 * dx - 0.45 * dy));
      const base = tile === WATER ? look.water : tile === DIRT || tile === ROCK ? look.dirt : look.grass[hash % 2];
      const corners = [P(x, y, h00), P(x + 1, y, h10), P(x + 1, y + 1, h11), P(x, y + 1, h01)];
      quad(corners, tile === WATER ? base : shade(base, k));
      const [cx, cy] = P(x + 0.5, y + 0.5, (h00 + h10 + h11 + h01) / 4);
      if (tile === WATER) {
        if (hash % 3 === 0) {
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(cx - 4, cy - 1, 6, 1);
        }
      } else if (tile === ROCK) {
        // A boulder.
        ctx.fillStyle = "#5a5a62";
        ctx.beginPath();
        ctx.ellipse(cx, cy - HZ * 0.55, TW * 0.42, TH * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#8a8a94";
        ctx.beginPath();
        ctx.ellipse(cx - 2, cy - HZ * 0.75, TW * 0.32, TH * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#b0b0ba";
        ctx.fillRect(cx - 6, cy - HZ * 1.1, 4, 2);
      } else if (tile === LOG) {
        // A fallen log, along x or y.
        const alongX = tileOf(x - 1, y) === LOG || tileOf(x + 1, y) === LOG;
        const h = (h00 + h10 + h11 + h01) / 4 + 0.55;
        const [ax, ay] = alongX ? P(x, y + 0.5, h) : P(x + 0.5, y, h);
        const [bx, by] = alongX ? P(x + 1, y + 0.5, h) : P(x + 0.5, y + 1, h);
        ctx.lineCap = "butt";
        ctx.strokeStyle = "#5a3a22";
        ctx.lineWidth = TH * 1.05;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.strokeStyle = "#8a5a32";
        ctx.lineWidth = TH * 0.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay - 2);
        ctx.lineTo(bx, by - 2);
        ctx.stroke();
        const end = alongX ? tileOf(x + 1, y) !== LOG : tileOf(x, y + 1) !== LOG;
        if (end) {
          ctx.fillStyle = "#c8a070";
          ctx.beginPath();
          ctx.ellipse(bx, by, TH * 0.4, TH * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#8a6a42";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(bx, by, TH * 0.2, TH * 0.25, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile !== DIRT) {
        // Grass tufts, and the level's flowers, leaves or ferns.
        if (hash % 5 === 0) {
          ctx.fillStyle = shade(look.grass[0], 0.75);
          ctx.fillRect(cx - 3, cy - 3, 1, 3);
          ctx.fillRect(cx - 1, cy - 4, 1, 4);
          ctx.fillRect(cx + 1, cy - 3, 1, 3);
        }
        if (hash % look.decoEvery === 1) {
          const colour = look.deco[(hash >> 4) % look.deco.length];
          const ox = ((hash >> 8) % 9) - 4;
          const oy = ((hash >> 12) % 5) - 2;
          if (look.decoKind === "flowers") {
            ctx.fillStyle = shade(look.grass[0], 0.7);
            ctx.fillRect(cx + ox, cy + oy - 3, 1, 3);
            ctx.fillStyle = colour;
            ctx.fillRect(cx + ox - 1, cy + oy - 5, 3, 2);
          } else if (look.decoKind === "leaves") {
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.ellipse(cx + ox, cy + oy, 3, 1.6, ((hash >> 5) % 6) * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 1;
            for (const a of [-0.9, -0.4, 0, 0.4, 0.9]) {
              ctx.beginPath();
              ctx.moveTo(cx + ox, cy + oy);
              ctx.lineTo(cx + ox + Math.sin(a) * 6, cy + oy - Math.cos(a) * 5);
              ctx.stroke();
            }
          }
        }
      }
    }
  return { canvas, top };
}

/** An ant seen from above at an angle: abdomen, thorax, head, and six legs. */
function drawAnt(ctx: Ctx, x: number, y: number, facing: number, size: number, color: string, t: number, id: number) {
  let dx = Math.cos(facing) - Math.sin(facing);
  let dy = (Math.cos(facing) + Math.sin(facing)) / 2;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const px = -dy;
  const py = dx;
  const seg = 1.7 * size;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.6, 0.5 * size);
  for (const k of [-1, 0, 1]) {
    const wig = Math.sin(t * 22 + id + k * 2) * 0.7 * size;
    const bx = x + dx * k * seg * 0.45;
    const by = y + dy * k * seg * 0.45;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + px * side * 2.4 * size + dx * wig * side, by + py * side * 1.6 * size + dy * wig * side + 0.6 * size);
      ctx.stroke();
    }
  }
  ctx.fillStyle = color;
  for (const [k, r] of [
    [-1, 1.35],
    [0, 0.85],
    [0.95, 1],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * seg * k, y + dy * seg * k - 0.5 * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWasp(ctx: Ctx, x: number, y: number, facing: number, t: number) {
  const dx = Math.cos(facing) - Math.sin(facing) >= 0 ? 1 : -1;
  // Wings.
  const flap = Math.sin(t * 40) * 2;
  ctx.fillStyle = "rgba(230, 244, 255, 0.85)";
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 4 - flap, 4, 2.4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 2, y - 4 + flap, 4, 2.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Striped body, head.
  ctx.fillStyle = "#f2c230";
  ctx.beginPath();
  ctx.ellipse(x - dx * 3, y, 4, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(x - dx * 3 - 1, y - 2.3, 1.4, 4.6);
  ctx.fillRect(x - dx * 5 - 0.5, y - 1.8, 1.2, 3.6);
  ctx.beginPath();
  ctx.arc(x + dx * 1.5, y - 0.5, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2c230";
  ctx.beginPath();
  ctx.arc(x + dx * 3.6, y - 0.8, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawSpider(ctx: Ctx, x: number, y: number, t: number) {
  ctx.strokeStyle = "#3a2a1a";
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++)
    for (const side of [-1, 1]) {
      const a = (i - 1.5) * 0.45;
      const wig = Math.sin(t * 12 + i * 1.7) * 0.8;
      const kx = x + side * (5 + Math.cos(a) * 3);
      const ky = y - 3 + Math.sin(a) * 3 + wig;
      ctx.beginPath();
      ctx.moveTo(x + side * 2, y - 1 + (i - 1.5));
      ctx.lineTo(kx, ky);
      ctx.lineTo(kx + side * 3, y + 2 + (i - 1.5) * 1.5);
      ctx.stroke();
    }
  ctx.fillStyle = "#6a5238";
  ctx.beginPath();
  ctx.ellipse(x - 3, y - 1, 4.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a3828";
  ctx.beginPath();
  ctx.ellipse(x + 2.5, y - 1, 3, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d8c8a0";
  ctx.fillRect(x - 5, y - 2, 4, 1);
  ctx.fillStyle = "#1a1a1a";
  ctx.fillRect(x + 4, y - 2, 1, 1);
}

function drawFood(ctx: Ctx, f: Food, x: number, y: number) {
  const c = FOODS[f.kind].color;
  const full = Math.max(0.35, Math.min(1, f.amount / FOODS[f.kind].amount));
  ctx.fillStyle = c;
  if (f.kind === "crumbs" || f.kind === "seeds") {
    const n = Math.ceil(5 * full);
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.ellipse(x - 4 + ((i * 5) % 9), y - 1 - (i % 2) * 2, f.kind === "seeds" ? 1.6 : 2, f.kind === "seeds" ? 1 : 1.6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.kind === "berries") {
    for (let i = 0; i < Math.ceil(4 * full); i++) {
      ctx.beginPath();
      ctx.arc(x - 3 + (i % 2) * 4, y - 2 - Math.floor(i / 2) * 3, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.kind === "apple") {
    const r = 3 + 3 * full;
    ctx.beginPath();
    ctx.arc(x, y - r, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff9a8a";
    ctx.fillRect(x - r / 2, y - r * 1.5, 2, 2);
    ctx.fillStyle = "#4a8a2a";
    ctx.fillRect(x, y - r * 2 - 2, 3, 2);
  } else if (f.kind === "beetle") {
    ctx.strokeStyle = c;
    ctx.lineWidth = 1;
    for (const s of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 3, y - 2);
      ctx.lineTo(x + s * 4, y + 1);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(x, y - 3, 5.5 * Math.sqrt(full), 3.5 * Math.sqrt(full), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a6a8a";
    ctx.fillRect(x - 2, y - 5, 3, 1);
  } else {
    // A stalk with aphids on it, and drops of honeydew.
    ctx.strokeStyle = "#3a7a2a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 12);
    ctx.stroke();
    ctx.fillStyle = "#4a9a3a";
    ctx.beginPath();
    ctx.ellipse(x + 3, y - 9, 3, 1.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    for (let i = 0; i < Math.ceil(6 * full); i++) ctx.fillRect(x - 2 + (i % 2) * 3, y - 3 - i * 1.6, 2, 2);
  }
}

function hpBar(ctx: Ctx, x: number, y: number, frac: number, width = 10) {
  ctx.fillStyle = "#2b2321";
  ctx.fillRect(x - width / 2, y, width, 2);
  ctx.fillStyle = frac > 0.4 ? "#6bbf59" : "#d6453a";
  ctx.fillRect(x - width / 2, y, width * Math.max(0, frac), 2);
}

type Mode = "hero" | "food" | "nest";

/** The surface: the ground, nests and their reach, food, ants, enemies and the hero. */
function drawSurface(ctx: Ctx, w: World, g: Ground, cam: { x: number; y: number; zoom: number }, mode: Mode, selected: number | null) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#1e2a1e";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, -cam.x * cam.zoom, -cam.y * cam.zoom);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(g.canvas, 0, 0);
  const P = (x: number, y: number, lift = 0) => project(w, g.top, x, y, lift);
  const t = w.t;

  // How far foragers go from each nest.
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1;
  for (const n of w.nests) {
    const [x, y] = P(n.x, n.y);
    ctx.strokeStyle = mode === "hero" ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(x, y, (FORAGE_RANGE * TW) / Math.SQRT2, (FORAGE_RANGE * TH) / Math.SQRT2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Everything else, back to front.
  type Thing = { depth: number; draw: () => void };
  const things: Thing[] = [];
  for (const n of w.nests)
    things.push({
      depth: n.x + n.y,
      draw: () => {
        const [x, y] = P(n.x, n.y);
        const r = n.home ? 1.25 : 1;
        if (n.id === selected) {
          ctx.strokeStyle = "#ffd84d";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(x, y, TW * 0.75 * r, TH * 0.75 * r, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#8a6440";
        ctx.beginPath();
        ctx.ellipse(x, y, TW * 0.55 * r, TH * 0.5 * r, 0, Math.PI, 0);
        ctx.ellipse(x, y, TW * 0.55 * r, TH * 0.32 * r, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = "#a8805a";
        ctx.beginPath();
        ctx.ellipse(x - 2, y - TH * 0.3 * r, TW * 0.3 * r, TH * 0.22 * r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1e120a";
        ctx.beginPath();
        ctx.ellipse(x, y - TH * 0.42 * r, 2.6 * r, 1.6 * r, 0, 0, Math.PI * 2);
        ctx.fill();
        if (n.home) {
          // The queen's nest: a little crown.
          ctx.fillStyle = "#f2c94c";
          ctx.fillRect(x - 3, y - TH * 1.25, 7, 2);
          ctx.fillRect(x - 3, y - TH * 1.25 - 2, 1, 2);
          ctx.fillRect(x, y - TH * 1.25 - 3, 1, 3);
          ctx.fillRect(x + 3, y - TH * 1.25 - 2, 1, 2);
        }
      },
    });
  for (const f of w.foods)
    things.push({
      depth: f.x + f.y,
      draw: () => {
        const [x, y] = P(f.x, f.y);
        ctx.globalAlpha = inReach(w, f) ? 1 : 0.55;
        drawFood(ctx, f, x, y);
        ctx.globalAlpha = 1;
        if (f.id === w.marked) {
          ctx.fillStyle = "#2b2321";
          ctx.fillRect(x + 4, y - 18, 1, 16);
          ctx.fillStyle = "#ffd84d";
          ctx.fillRect(x + 5, y - 18, 7, 5);
        }
      },
    });
  for (const a of w.ants) {
    if (a.inside !== null) continue;
    things.push({
      depth: a.x + a.y,
      draw: () => {
        const [x, y] = P(a.x, a.y);
        const soldier = a.role === "guard";
        drawAnt(ctx, x, y, a.facing, soldier ? 1.45 : 1.15, soldier ? "#141420" : "#2b1a12", a.foe !== null || a.held ? t * 2 : t, a.id);
        if (a.carrying) {
          ctx.fillStyle = "#e8c070";
          ctx.fillRect(x + Math.cos(a.facing - Math.PI / 4) * 3 - 1.5, y - 3, 3, 2);
        }
      },
    });
  }
  for (const e of w.enemies)
    things.push({
      depth: e.x + e.y + (ENEMIES[e.kind].flies ? 3 : 0),
      draw: () => {
        const [x, y] = P(e.x, e.y);
        if (e.kind === "wasp") {
          const lift = e.state === "grabbing" ? 1.2 : 3;
          ctx.fillStyle = "rgba(0,0,0,0.2)";
          ctx.beginPath();
          ctx.ellipse(x, y, 4, 2, 0, 0, Math.PI * 2);
          ctx.fill();
          drawWasp(ctx, x, y - lift * HZ, e.facing, t);
          if (e.hp < e.maxHp) hpBar(ctx, x, y - lift * HZ - 9, e.hp / e.maxHp);
        } else if (e.kind === "spider") {
          drawSpider(ctx, x, y, t);
          if (e.hp < e.maxHp) hpBar(ctx, x, y - 10, e.hp / e.maxHp, 14);
        } else {
          const def = ENEMIES[e.kind];
          drawAnt(ctx, x, y, e.facing, def.size * 1.2, def.color, t, e.id);
          if (e.loot) {
            ctx.fillStyle = def.steals === "eggs" ? "#f4ead6" : "#e8c070";
            ctx.fillRect(x - 1.5, y - 4 - def.size * 2, 3, 2);
          }
          if (e.hp < e.maxHp) hpBar(ctx, x, y - 6 - def.size * 3, e.hp / e.maxHp, def.size > 1.3 ? 12 : 8);
        }
      },
    });
  const h = w.hero;
  if (!h.downUntil)
    things.push({
      depth: h.x + h.y,
      draw: () => {
        const [x, y] = P(h.x, h.y);
        ctx.strokeStyle = "#ffd84d";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x, y, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawAnt(ctx, x, y, h.facing, 2.2, "#8a3a1a", h.fighting ? t * 2 : t, 0);
        ctx.fillStyle = "#ffd84d";
        ctx.fillRect(x - 2, y - 9, 4, 2);
        hpBar(ctx, x, y - 13, h.hp / HERO_HP, 14);
        if (h.goal) {
          const [gx, gy] = P(h.goal.x, h.goal.y);
          ctx.strokeStyle = "rgba(255, 216, 77, 0.8)";
          ctx.beginPath();
          ctx.moveTo(gx - 3, gy - 3);
          ctx.lineTo(gx + 3, gy + 3);
          ctx.moveTo(gx + 3, gy - 3);
          ctx.lineTo(gx - 3, gy + 3);
          ctx.stroke();
        }
      },
    });
  things.sort((a, b) => a.depth - b.depth);
  for (const th of things) th.draw();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/** An ant from the side (underground). */
function drawSideAnt(ctx: Ctx, x: number, y: number, color: string, size: number, facing: number, t: number) {
  const stepping = Math.sin(t * 18 + x) * 1.2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (const dx of [-2, 0, 2]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * size * 0.5, y);
    ctx.lineTo(x + dx * size * 0.5 + stepping * (dx === 0 ? -1 : 1), y + 3 * size);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  for (const [dx, r] of [
    [-2.6, 1.7],
    [0, 1.2],
    [2.3, 1.4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * size * facing, y, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A nest from the side: its tunnels and chambers, the queen and eggs, the store, and the ants inside. */
function drawUnder(ctx: Ctx, w: World, nest: Nest) {
  const sky = ctx.createLinearGradient(0, 0, 0, UG_TOP);
  sky.addColorStop(0, "#9fd2f2");
  sky.addColorStop(1, "#dff1fb");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, UG_W, UG_TOP);
  ctx.fillStyle = "#7a5638";
  ctx.fillRect(0, UG_TOP, UG_W, UG_H - UG_TOP);
  for (let i = 0; i < 200; i++) {
    ctx.fillStyle = i % 3 ? "#6a4a2e" : "#8a6644";
    ctx.fillRect((i * 97) % UG_W, UG_TOP + 6 + ((i * 53) % (UG_H - UG_TOP - 8)), 3, 2);
  }
  ctx.fillStyle = "#5aa64a";
  ctx.fillRect(0, UG_TOP - 3, UG_W, 6);
  // The chamber being dug, faintly.
  if (nest.chambers < MAX_CHAMBERS) {
    const next = CHAMBER_SPOTS[nest.chambers];
    ctx.strokeStyle = `rgba(42, 26, 14, ${0.25 + nest.digging * 0.6})`;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(next.x, next.y, next.rx * Math.max(0.2, nest.digging), next.ry * Math.max(0.2, nest.digging), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = "#3a2618";
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  for (const [a, b] of tunnels(nest)) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.fillStyle = "#3a2618";
  for (const ch of CHAMBER_SPOTS.slice(0, nest.chambers)) {
    ctx.beginPath();
    ctx.ellipse(ch.x, ch.y, ch.rx, ch.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#9a7450";
  ctx.beginPath();
  ctx.ellipse(UG_ENTRANCE.x, UG_TOP, 20, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#2a1a0e";
  ctx.beginPath();
  ctx.ellipse(UG_ENTRANCE.x, UG_TOP - 1, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (nest.home) {
    const royal = CHAMBER_SPOTS[0];
    ctx.fillStyle = "#f4ead6";
    w.eggs.slice(0, 24).forEach((_, i) => {
      ctx.beginPath();
      ctx.ellipse(royal.x - 22 + (i % 8) * 6, royal.y + 6 - Math.floor(i / 8) * 4, 2.2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    drawSideAnt(ctx, royal.x + 12, royal.y - 2, "#2b1a12", 1.6, -1, 0);
    ctx.fillStyle = "#f2c94c";
    ctx.fillRect(royal.x + 8, royal.y - 13, 9, 3);
    const store = CHAMBER_SPOTS[nest.chambers > 1 ? 1 : 0];
    for (let i = 0; i < Math.min(27, Math.ceil(w.store / 3)); i++) {
      ctx.fillStyle = "#d8a85a";
      ctx.fillRect(store.x - 20 + (i % 9) * 5, store.y + 5 - Math.floor(i / 9) * 4, 4, 3);
    }
  }
  for (const a of w.ants) {
    if (a.inside !== nest.id) continue;
    const next = a.upath[0];
    drawSideAnt(ctx, a.ux, a.uy, a.role === "guard" ? "#141420" : "#2b1a12", a.role === "guard" ? 1.2 : 1, next && next.x < a.ux ? -1 : 1, w.t);
    if (a.carrying) {
      ctx.fillStyle = "#e8c070";
      ctx.fillRect(a.ux - 2, a.uy - 6, 4, 3);
    }
  }
}

/** What the page around the game shows (copied from the game a few times a second). */
interface Hud {
  level: number;
  t: number;
  ants: number;
  capacity: number;
  eggs: number;
  store: number;
  defeated: number;
  lost: number;
  losses: World["losses"];
  nests: Pick<Nest, "id" | "home" | "chambers">[];
  roles: Record<Role, number>;
  split: Record<Role, number>;
  heroHp: number;
  heroDown: number;
  news: string | null;
  over: boolean;
  won: boolean;
  score: number;
}
const hudOf = (w: World): Hud => ({
  level: w.levelIndex,
  t: w.t,
  ants: w.ants.length,
  capacity: capacity(w),
  eggs: w.eggs.length,
  store: Math.floor(w.store),
  defeated: w.defeated,
  lost: w.lost,
  losses: { ...w.losses },
  nests: w.nests.map(({ id, home, chambers }) => ({ id, home, chambers })),
  roles: Object.fromEntries(ROLES.map((r) => [r.id, count(w, r.id)])) as Record<Role, number>,
  split: { ...w.split },
  heroHp: Math.ceil(w.hero.hp),
  heroDown: w.hero.downUntil ? Math.ceil(w.hero.downUntil - w.t) : 0,
  news: w.news?.text ?? null,
  over: w.over,
  won: w.won,
  score: colonyScore(w),
});

const newSeed = () => Math.floor(Math.random() * 1e9);
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Ant Hill on screen: the ground in 3D (drag to look around, pinch or the
 * buttons to zoom), the chosen nest underground below it, and the colony's
 * work split. Tap to send your hero, mark food, or found a nest.
 */
export function AntGame({
  opened,
  onDone,
  onBack,
  note,
  busy,
}: {
  /** How many levels past the first are open. */
  opened: number;
  onDone: (score: number, level: number, won: boolean) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const surface = useRef<HTMLCanvasElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const ground = useRef<Ground | null>(null);
  const cam = useRef({ x: 0, y: 0, zoom: 2 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: number; pinch: number | null } | null>(null);
  const reported = useRef(false);
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [mode, setMode] = useState<Mode>("hero");
  const [selected, setSelected] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const modeRef = useRef(mode);
  const selectedRef = useRef(selected);
  useEffect(() => {
    modeRef.current = mode;
    selectedRef.current = selected;
  }, [mode, selected]);

  // The game loop: move on (unless paused), draw both views, and now and then refresh the numbers.
  useEffect(() => {
    if (!round) return;
    let raf = 0;
    let last = performance.now();
    let lastHud = 0;
    const frame = (now: number) => {
      const w = world.current;
      const g = ground.current;
      const ctx = surface.current?.getContext("2d");
      if (!w || !g || !ctx) return;
      let dt = Math.min(0.1, (now - last) / 1000) * speed;
      last = now;
      if (!paused)
        while (dt > 0) {
          step(w, Math.min(0.05, dt));
          dt -= 0.05;
        }
      drawSurface(ctx, w, g, cam.current, modeRef.current, selectedRef.current);
      const uctx = under.current?.getContext("2d");
      const nest = w.nests.find((n) => n.id === selectedRef.current) ?? w.nests[0];
      if (uctx) drawUnder(uctx, w, nest);
      if (now - lastHud > 150 || w.over) {
        lastHud = now;
        setHud(hudOf(w));
      }
      if (w.over && !reported.current) {
        reported.current = true;
        onDone(colonyScore(w), w.levelIndex, w.won);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round, speed, paused, onDone]);

  // Switching away pauses the game.
  useEffect(() => {
    if (!round) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round]);

  /** Zoom about a point on the view (keeping it in place). */
  const zoomAt = (factor: number, vx = VIEW_W / 2, vy = VIEW_H / 2) => {
    const c = cam.current;
    const zoom = Math.max(0.6, Math.min(4, c.zoom * factor));
    const bx = c.x + vx / c.zoom;
    const by = c.y + vy / c.zoom;
    cam.current = { zoom, x: bx - vx / zoom, y: by - vy / zoom };
  };
  const centreOn = (p: Point) => {
    const w = world.current;
    const g = ground.current;
    if (!w || !g) return;
    const [bx, by] = project(w, g.top, p.x, p.y);
    cam.current = { ...cam.current, x: bx - VIEW_W / 2 / cam.current.zoom, y: by - VIEW_H / 2 / cam.current.zoom };
  };

  // Wheel to zoom (not scrolling the page).
  useEffect(() => {
    const el = surface.current;
    if (!round || !el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, ((e.clientX - r.left) / r.width) * VIEW_W, ((e.clientY - r.top) / r.height) * VIEW_H);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [round]);

  const begin = (levelIndex: number) => {
    const w = createWorld(levelIndex, newSeed());
    world.current = w;
    ground.current = drawGround(w);
    cam.current = { x: 0, y: 0, zoom: 2.6 };
    centreOn(w.nests[0]);
    reported.current = false;
    setSelected(w.nests[0].id);
    setMode("hero");
    setMessage(null);
    setPaused(false);
    setHud(hudOf(w));
    setRound((r) => r + 1);
  };

  const viewPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW_W, y: ((e.clientY - r.top) / r.height) * VIEW_H };
  };

  const tap = (vx: number, vy: number) => {
    const w = world.current;
    const g = ground.current;
    if (!w || !g || w.over) return;
    const c = cam.current;
    const p = toWorld(w, g.top, c.x + vx / c.zoom, c.y + vy / c.zoom);
    const nest = w.nests.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 1);
    if (nest) setSelected(nest.id);
    if (mode === "hero") {
      if (sendHero(w, p.x, p.y)) setMessage(null);
      else setMessage(w.hero.downUntil ? "Your hero is down; it'll be back soon." : "Your hero can't get there.");
    } else if (mode === "food") {
      const food = [...w.foods].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (!food || Math.hypot(food.x - p.x, food.y - p.y) > 1.5) setMessage("Tap some food to send the foragers there first.");
      else if (!inReach(w, food)) setMessage("That's too far from your nests: start a nest nearer to it.");
      else {
        markFood(w, food.id);
        setMessage(w.marked === food.id ? `Foragers will go for the ${FOODS[food.kind].name.toLowerCase()} first.` : null);
      }
    } else if (!nest) {
      const why = whyNotNest(w, p.x, p.y);
      if (why) setMessage(why);
      else {
        foundNest(w, p.x, p.y);
        setSelected(w.nests[w.nests.length - 1].id);
        setMode("hero");
        setMessage(null);
      }
    }
    setHud(hudOf(w));
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, viewPoint(e));
    drag.current = { moved: 0, pinch: null };
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const before = pointers.current.get(e.pointerId);
    if (!before || !drag.current) return;
    const now = viewPoint(e);
    pointers.current.set(e.pointerId, now);
    const all = [...pointers.current.values()];
    if (all.length >= 2) {
      // Pinch to zoom.
      const d = Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y);
      if (drag.current.pinch) zoomAt(d / drag.current.pinch, (all[0].x + all[1].x) / 2, (all[0].y + all[1].y) / 2);
      drag.current.pinch = d;
      drag.current.moved += 99;
      return;
    }
    const dx = now.x - before.x;
    const dy = now.y - before.y;
    drag.current.moved += Math.hypot(dx, dy);
    if (drag.current.moved > 6) {
      const c = cam.current;
      cam.current = { ...c, x: c.x - dx / c.zoom, y: c.y - dy / c.zoom };
    }
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const at = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (drag.current && drag.current.moved <= 6 && at && pointers.current.size === 0) tap(at.x, at.y);
    if (pointers.current.size === 0) drag.current = null;
  };

  const back = (
    <Button size="sm" variant="dark" icon="left" onClick={onBack}>
      Training
    </Button>
  );

  // First, choose a level.
  if (!round || !hud) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {back}
          <span className="ml-auto text-[16px] text-ink-dim">🐜 Ant Hill</span>
        </div>
        <p className="text-ink-dim">
          Grow an ant colony for a season. Choose how many ants do each job, start new nests to reach more food, and send your hero ant to fight off raiders. End the season with
          enough ants to open the next level.
        </p>
        <ul className="grid gap-2" aria-label="Levels">
          {ANT_LEVELS.map((l, i) => {
            const locked = i > opened;
            const enemies = [...l.raiders, ...l.hunters];
            return (
              <li key={l.id}>
                <button type="button" disabled={locked} onClick={() => begin(i)} className={`slot flex w-full items-start gap-3 px-3 py-2 text-left ${locked ? "opacity-60" : "hover:bg-panel-3"}`}>
                  <span className="text-[30px] leading-none" aria-hidden="true">
                    {l.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-ink">
                      {l.name}{" "}
                      <span className="text-[15px] text-ink-dim">
                        · {l.size}×{l.size} · {l.season / 60} min · goal {l.goal} ants{l.worth > 1 ? ` · score ×${l.worth}` : ""}
                      </span>
                    </span>
                    <span className="block text-[15px] text-ink-dim">{locked ? `🔒 Win in the ${ANT_LEVELS[i - 1].name} to open it.` : l.blurb}</span>
                    {!locked && (
                      <span className="block text-[14px] text-ink-faint">
                        {enemies.map((k, j) => (
                          <span key={k}>
                            {j ? " · " : "Enemies: "}
                            {ENEMIES[k].name} (<i>{ENEMIES[k].species}</i>)
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const level = ANT_LEVELS[hud.level];
  const next = hud.level + 1 < ANT_LEVELS.length && hud.level + 1 <= opened ? hud.level + 1 : null;
  const nestIndex = Math.max(0, hud.nests.findIndex((n) => n.id === selected));
  const shown = hud.nests[nestIndex];
  const modes: { id: Mode; label: string }[] = [
    { id: "hero", label: "🦸 Send hero" },
    { id: "food", label: "🚩 Mark food" },
    { id: "nest", label: `🏠 New nest · ${NEST_COST} 🍪` },
  ];
  const hint =
    mode === "hero"
      ? "Tap the ground to send your hero there; it fights whatever it finds. Drag to look around."
      : mode === "food"
        ? "Tap food inside the dotted rings for the foragers to fetch first."
        : `Tap open ground at least a few steps from your nests (and no more than ${NEST_REACH} from one) to start a nest there.`;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {back}
        <span className="text-ink">
          {level.emoji} {level.name}
        </span>
        <span className="ml-auto text-ink">⏱ {clock(Math.max(0, level.season - hud.t))}</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[16px] text-ink">
        <span title="Ants, room for, and the goal">
          🐜 {hud.ants}/{hud.capacity} <span className="text-ink-dim">(goal {level.goal})</span>
        </span>
        <span>🥚 {hud.eggs}</span>
        <span>🍪 {hud.store}</span>
        <span>⚔️ {hud.defeated}</span>
        <span>
          🏠 {hud.nests.length}/{level.maxNests}
        </span>
        <span>{hud.heroDown ? `🦸 down ${hud.heroDown}s` : `🦸 ❤️ ${hud.heroHp}`}</span>
        {!hud.over && (
          <span className="ml-auto flex gap-1">
            <Button size="sm" variant="dark" onClick={() => setSpeed((s) => (s >= 3 ? 1 : s + 1))}>
              ×{speed}
            </Button>
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
              {paused ? "▶" : "❚❚"}
            </Button>
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {modes.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => {
              setMode(m.id);
              setMessage(null);
            }} className={`tile px-2 py-1 text-[15px] ${mode === m.id ? "tile-locked" : "tile-dark"}`}>
            {m.label}
          </button>
        ))}
        <span className="ml-auto flex gap-1">
          <IconButton icon="minus" label="Zoom out" onClick={() => zoomAt(1 / 1.3)} />
          <IconButton icon="plus" label="Zoom in" onClick={() => zoomAt(1.3)} />
          <Button size="sm" variant="dark" onClick={() => world.current && centreOn(world.current.hero.downUntil ? world.current.nests[0] : world.current.hero)}>
            🦸 Find
          </Button>
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-[900px]">
        <canvas
          ref={surface}
          width={VIEW_W}
          height={VIEW_H}
          className="block w-full touch-none border-4 border-black bg-[#1e2a1e]"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-label="The ground around the colony"
        />
        {hud.news && !hud.over && (
          <div className="pointer-events-none absolute inset-x-0 top-2 text-center">
            <span className="bg-black/65 px-2 py-1 text-[15px] text-white">{hud.news}</span>
          </div>
        )}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-auto bg-black/65 p-4 text-center text-white">
            <p className="font-display text-[12px]">{hud.won ? "A thriving colony!" : "The season's over."}</p>
            <p className="text-[16px]">
              {hud.ants} ants (goal {level.goal}) · {hud.store} food · {hud.defeated} enemies beaten · {hud.nests.length} nest{hud.nests.length === 1 ? "" : "s"} · score {hud.score}
            </p>
            {hud.lost > 0 && (
              <p className="text-[15px] text-white/80">
                Lost {hud.lost}: {hud.losses.fighting} fighting, {hud.losses.starved} starved, {hud.losses.wasps} to wasps, {hud.losses.spiders} to spiders
              </p>
            )}
            <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {next !== null && (
                <Button variant="join" icon="right" onClick={() => begin(next)}>
                  {ANT_LEVELS[next].emoji} {ANT_LEVELS[next].name}
                </Button>
              )}
              <Button variant={next !== null ? "dark" : "join"} onClick={() => begin(hud.level)}>
                Play again
              </Button>
              <Button variant="dark" onClick={() => setRound(0)}>
                Levels
              </Button>
            </div>
          </div>
        )}
      </div>
      <p className="min-h-[1.4em] text-center text-[15px] text-ink-dim" role="status">
        {message ?? hint}
      </p>

      {/* Underground. */}
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-[15px] text-ink-dim">Underground:</span>
        {hud.nests.map((n, i) => (
          <button
            key={n.id}
            type="button"
            aria-pressed={n.id === shown?.id}
            onClick={() => {
              setSelected(n.id);
              const nest = world.current?.nests.find((x) => x.id === n.id);
              if (nest) centreOn(nest);
            }}
            className={`tile px-2 text-[14px] ${n.id === shown?.id ? "tile-locked" : "tile-dark"}`}
          >
            {n.home ? "👑 Home" : `Nest ${i + 1}`} · {n.chambers}/{MAX_CHAMBERS}
          </button>
        ))}
      </div>
      <div className="mx-auto w-full max-w-[640px]">
        <canvas ref={under} width={UG_W} height={UG_H} className="block w-full border-4 border-black" aria-label={`Inside ${shown?.home ? "the home nest" : "an outer nest"}`} />
      </div>

      {/* Jobs: how many of your ants do each one (you can only hand out the ants you have; the rest forage). */}
      <p className="text-[14px] text-ink-dim">
        Jobs for your {hud.ants} ants: the rest forage{hud.split.forage === 0 ? " (none left: take some off a job first)" : ""}.
      </p>
      <ul className="grid gap-2 sm:grid-cols-2" aria-label="Jobs">
        {ROLES.map((r) => (
          <li key={r.id} className="slot flex items-center gap-2 px-2 py-1.5">
            <span className="text-[22px]" aria-hidden="true">
              {r.emoji}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-ink">
                {r.name}
                {hud.roles[r.id] !== hud.split[r.id] && <span className="text-ink-dim"> · {hud.roles[r.id]} now</span>}
              </span>
              <span className="block text-[14px] text-ink-faint">{r.id === "forage" ? "Everyone not on another job. " : ""}{r.blurb}</span>
            </span>
            {r.id === "forage" ? (
              <span className="w-[120px] text-center text-ink" aria-label={`${r.name}: ${hud.split[r.id]}`}>
                {hud.split[r.id]}
              </span>
            ) : (
              <>
                <IconButton
                  icon="minus"
                  label={`Fewer ${r.name.toLowerCase()}`}
                  onClick={() => {
                    if (!world.current) return;
                    setSplit(world.current, r.id, world.current.split[r.id] - 1);
                    setHud(hudOf(world.current));
                  }}
                  disabled={hud.split[r.id] <= 0}
                />
                <span className="w-6 text-center text-ink" aria-label={`${r.name}: ${hud.split[r.id]}`}>
                  {hud.split[r.id]}
                </span>
                <IconButton
                  icon="plus"
                  label={`More ${r.name.toLowerCase()}`}
                  onClick={() => {
                    if (!world.current) return;
                    setSplit(world.current, r.id, world.current.split[r.id] + 1);
                    setHud(hudOf(world.current));
                  }}
                  disabled={hud.split.forage <= 0}
                />
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}


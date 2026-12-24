"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { spriteRuns } from "@/components/mara/sprites";
import {
  ARENAS,
  ARENA_LADDER,
  COUNTDOWN,
  erupting,
  MATCH_SECONDS,
  createArena,
  results,
  step,
  type Arena,
  type ArenaHero,
  type ArenaInput,
  type ArenaKind,
  type ArenaResult,
  type CritterKind,
} from "@/lib/adventure/arena";
import { lookKey, type Look } from "@/lib/adventure/looks";
import { activeSkills, type SkillId } from "@/lib/adventure/skills";
import { lookPalette, lookSprite } from "./hero-art";
import { HeroPortrait } from "./HeroPortrait";

/** The canvas is this many pixels across, whichever arena. */
const SIZE = 680;

/** Each person's picture drawn once onto a small canvas, to stamp into the arena. */
const STAMPS = new Map<string, HTMLCanvasElement>();

function stampOf(look: Look): HTMLCanvasElement {
  const key = lookKey(look);
  let c = STAMPS.get(key);
  if (!c) {
    const art = lookSprite(look);
    c = document.createElement("canvas");
    c.width = art.width;
    c.height = art.height;
    const ctx = c.getContext("2d")!;
    for (const run of spriteRuns(art, lookPalette(look))) {
      ctx.fillStyle = run.fill;
      ctx.fillRect(run.x, run.y, run.w, 1);
    }
    STAMPS.set(key, c);
  }
  return c;
}

/** People are 44 × 68 pixels: drawn this many canvas pixels to one, standing a little below their spot. */
const STAMP_SCALE = 0.55;
const STAMP_W = 44 * STAMP_SCALE;
const STAMP_H = 68 * STAMP_SCALE;

const CRITTER_COLOURS = ["#6bbf59", "#e9b949", "#7fb3e0"];
type Ctx = CanvasRenderingContext2D;

/** A critter of each kind, as chunky pixels round (x, y); `s` is the size of a pixel. */
function drawCritter(ctx: Ctx, kind: CritterKind, look: number, x: number, y: number, s: number, t: number) {
  const px = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx * s, y + dy * s, w * s, h * s);
  };
  const eyes = (dx: number, dy: number, gap: number) => {
    px(dx, dy, 2, 2, "#ffffff");
    px(dx + gap, dy, 2, 2, "#ffffff");
    px(dx + 1, dy + 1, 1, 1, "#2b2321");
    px(dx + gap + 1, dy + 1, 1, 1, "#2b2321");
  };
  const k = "#2b2321";
  switch (kind) {
    case "blob":
      px(-4.5, -3.5, 9, 7, k);
      px(-4, -5.5, 2.5, 2.5, k);
      px(1.5, -5.5, 2.5, 2.5, k);
      px(-3.5, -2.5, 7, 5, CRITTER_COLOURS[look]);
      px(-3.5, -4.5, 1.5, 2, CRITTER_COLOURS[look]);
      px(2, -4.5, 1.5, 2, CRITTER_COLOURS[look]);
      eyes(-2.5, -1.5, 3);
      px(-3, 3.5, 2, 1, k);
      px(1, 3.5, 2, 1, k);
      return;
    case "beetle":
      px(-3.5, -4, 7, 8, k);
      px(-2.5, -3, 5, 6, ["#3a6ab0", "#3a8a4a", "#8a3a8a"][look]);
      px(-0.25, -3, 0.5, 6, k);
      px(-1.5, -5, 3, 1.5, k);
      px(-4.5, -1, 1, 1, k);
      px(3.5, -1, 1, 1, k);
      px(-4.5, 2, 1, 1, k);
      px(3.5, 2, 1, 1, k);
      px(-1.5, -2, 1, 1, "#ffffff88");
      return;
    case "frog": {
      const up = Math.sin(t * 9 + look) > 0.6 ? -1 : 0;
      px(-4.5, -3 + up, 9, 6, k);
      px(-3.5, -2 + up, 7, 4, ["#5ab84a", "#7ac83a", "#3aa86a"][look]);
      px(-4, -4.5 + up, 3, 2.5, k);
      px(1, -4.5 + up, 3, 2.5, k);
      eyes(-3.5, -4 + up, 4.5);
      px(-5, 2 + up, 2.5, 1.5, k);
      px(2.5, 2 + up, 2.5, 1.5, k);
      return;
    }
    case "parrot": {
      const flap = Math.sin(t * 20 + look) > 0 ? -2 : 0;
      px(-2.5, -4.5, 5, 9, k);
      px(-1.5, -3.5, 3, 7, look === 1 ? "#3a8ae0" : "#e04a3a");
      px(-5, -1 + flap, 3, 3, look === 1 ? "#f2c94c" : "#3a8ae0");
      px(2, -1 + flap, 3, 3, look === 1 ? "#f2c94c" : "#3a8ae0");
      px(-1, -3, 1, 1, "#ffffff");
      px(0.5, -2.5, 1.5, 1, "#f2c94c");
      px(-1, 3.5, 2, 2, "#6bbf59");
      return;
    }
    case "monkey":
      px(-4, -4, 8, 8, k);
      px(-3, -3, 6, 6, "#8a5a3a");
      px(-2, -1, 4, 3, "#d8b08a");
      px(-5, -3, 1.5, 2, "#8a5a3a");
      px(3.5, -3, 1.5, 2, "#8a5a3a");
      eyes(-2, -2.5, 2.5);
      px(4, 1, 1, 1, k);
      px(5, 0, 1, 1, k);
      px(6, -1, 1, 1, k);
      return;
    case "lizard":
      px(-5, -2, 10, 4, k);
      px(-4, -1, 8, 2, "#f2c94c");
      px(4, -1.5, 2.5, 3, "#f2c94c");
      px(-7, -0.5, 2, 1, "#e0a83a");
      px(-3, -3, 1, 1, k);
      px(-3, 2, 1, 1, k);
      px(2, -3, 1, 1, k);
      px(2, 2, 1, 1, k);
      px(5, -1, 1, 1, "#2b2321");
      px(-2, -1, 1, 1, "#fff4b0");
      return;
    case "penguin":
      px(-3, -5, 6, 10, k);
      px(-2, -4, 4, 8, "#1f2a3a");
      px(-1.5, -2, 3, 6, "#f4f4f8");
      px(-1, -4, 0.8, 0.8, "#ffffff");
      px(0.5, -3, 1.5, 1, "#f2a43a");
      px(-2.5, 4.5, 2, 1, "#f2a43a");
      px(0.5, 4.5, 2, 1, "#f2a43a");
      return;
    case "snowhare": {
      const up = Math.sin(t * 10 + look) > 0.5 ? -1 : 0;
      px(-4, -2 + up, 8, 5, k);
      px(-3, -1 + up, 6, 3, "#f4f8fc");
      px(1, -6 + up, 1.5, 4, k);
      px(2.5, -6 + up, 1.5, 4, k);
      px(1.3, -5.5 + up, 0.9, 3, "#f4f8fc");
      px(2.8, -5.5 + up, 0.9, 3, "#f4f8fc");
      px(2.5, -0.5 + up, 1, 1, "#2b2321");
      return;
    }
    case "crystalbat": {
      const flap = Math.sin(t * 22 + look) > 0 ? -2 : 1;
      px(-1.5, -2, 3, 4, k);
      px(-1, -1.5, 2, 3, "#7ae0f0");
      px(-6, -1 + flap, 4.5, 2, "#4ab0d0");
      px(1.5, -1 + flap, 4.5, 2, "#4ab0d0");
      px(-0.5, -1, 1, 1, "#ffffff");
      return;
    }
    case "firebeetle":
      px(-3.5, -3, 7, 6, k);
      px(-2.5, -2, 5, 4, "#e0582a");
      px(-0.25, -2, 0.5, 4, "#f2c94c");
      px(-1.5, -4, 3, 1, k);
      return;
    case "salamander":
      px(-5, -1.5, 10, 3, k);
      px(-4, -1, 8, 2, "#f2702a");
      px(-3, -1, 1, 1, "#2b2321");
      px(1, -1, 1, 1, "#2b2321");
      px(4, -1.5, 2, 3, "#f2702a");
      px(-7, -0.5, 2, 1, "#c8481a");
      return;
    case "phoenix": {
      const flap = Math.sin(t * 18 + look) > 0 ? -2 : 0;
      px(-2, -3, 4, 6, k);
      px(-1.5, -2.5, 3, 5, "#f2a43a");
      px(-6, -1 + flap, 4, 2, "#e0402a");
      px(2, -1 + flap, 4, 2, "#e0402a");
      px(-1, 3, 2, 3, "#f2c94c");
      px(0, -2, 1, 1, "#ffffff");
      return;
    }
    case "cloudsheep":
      px(-4.5, -3, 9, 6, "#c8d8e8");
      px(-4, -2.5, 8, 5, "#ffffff");
      px(3, -1.5, 2.5, 2.5, "#5a5a6a");
      px(3.8, -1, 0.8, 0.8, "#ffffff");
      return;
    case "stormbird": {
      const flap = Math.sin(t * 20 + look) > 0 ? -2 : 1;
      px(-2, -1.5, 5, 3, k);
      px(-1.5, -1, 4, 2, "#3a4a7a");
      px(-6, -0.5 + flap, 4.5, 1.5, "#5a6aa0");
      px(2, -0.5 + flap, 4.5, 1.5, "#5a6aa0");
      px(2.5, -1, 1, 1, "#f2c94c");
      return;
    }
    case "skywhale":
      px(-9, -4, 18, 8, k);
      px(-8, -3, 16, 6, "#7a9ac8");
      px(-8, 0, 16, 3, "#c8d8f0");
      px(5, -2, 1.2, 1.2, "#ffffff");
      px(-12, -3, 3, 2, "#7a9ac8");
      px(-12, 1, 3, 2, "#7a9ac8");
      return;
  }
}

function drawGround(ctx: Ctx, arena: Arena, W: (v: number) => number, scale: number) {
  const R = arena.radius;
  if (arena.kind === "stone") {
    // Sand in a stone ring.
    ctx.fillStyle = "#6b5a3e";
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, R * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d8c49a";
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, (R - 6) * scale, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const floors: Partial<Record<Arena["kind"], { rim: string; floor: string; specks: [string, string] }>> = {
    caves: { rim: "#2a3442", floor: "#5a6e82", specks: ["#4a5c70", "#6e849a"] },
    volcano: { rim: "#1e1414", floor: "#3e2a26", specks: ["#2e1e1a", "#5a3a2e"] },
    sky: { rim: "#c8d8e8", floor: "#e8f2fa", specks: ["#d8e6f2", "#ffffff"] },
  };
  const look = floors[arena.kind];
  if (look) {
    if (arena.kind === "sky") {
      // The isles float in open sky.
      ctx.fillStyle = "#7ab0e0";
      ctx.fillRect(0, 0, SIZE, SIZE);
    }
    ctx.fillStyle = look.rim;
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, R * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.floor;
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, (R - 7) * scale, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 200; i++) {
      const a = (i * 137.5 * Math.PI) / 180;
      const d = Math.sqrt(i / 200) * (R - 12);
      ctx.fillStyle = look.specks[i % 2];
      ctx.fillRect(W(Math.cos(a) * d) - 2, W(Math.sin(a) * d) - 1, 4, 2);
    }
    for (const o of arena.obstacles) {
      const x = W(o.x);
      const y = W(o.y);
      const r = o.r * scale;
      if (o.kind === "ice") {
        ctx.fillStyle = "rgba(190,236,255,0.8)";
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(x - r * 0.4, y - r * 0.3, r * 0.5, 2);
        ctx.fillRect(x - r * 0.1, y + r * 0.1, r * 0.4, 2);
      } else if (o.kind === "lava") {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "#fff0a0");
        g.addColorStop(0.4, "#f2902a");
        g.addColorStop(1, "#c0301a");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === "geyser") {
        ctx.fillStyle = "#1a1010";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#7a4a2a";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (erupting(o, arena.t)) {
          ctx.fillStyle = "rgba(255,240,200,0.75)";
          ctx.beginPath();
          ctx.arc(x, y, (o.r + 18) * scale, 0, Math.PI * 2);
          ctx.fill();
        } else if (erupting(o, arena.t + 0.8)) {
          // About to blow: a warning glow.
          ctx.strokeStyle = "#f2902a";
          ctx.beginPath();
          ctx.arc(x, y, (o.r + 18) * scale, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (o.kind === "gap") {
        ctx.fillStyle = "#4a7ab0";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2a4a80";
        ctx.beginPath();
        ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === "wind") {
        ctx.strokeStyle = "rgba(120,160,200,0.6)";
        ctx.lineWidth = 2;
        const [cx, cy] = [Math.cos(o.angle ?? 0), Math.sin(o.angle ?? 0)];
        for (let i = -2; i <= 2; i++) {
          const off = ((arena.t * 40 + i * 13) % (o.r * 1.6)) - o.r * 0.8;
          const sx = x + (-cy * i * r) / 3 + cx * off * scale;
          const sy = y + (cx * i * r) / 3 + cy * off * scale;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + cx * 14, sy + cy * 14);
          ctx.stroke();
        }
      }
    }
    return;
  }
  // The jungle floor: a ring of vines, dark earth and leaves.
  ctx.fillStyle = "#2f4a22";
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, R * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a7a3a";
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, (R - 7) * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 160; i++) {
    const a = (i * 137.5 * Math.PI) / 180;
    const d = Math.sqrt(i / 160) * (R - 12);
    ctx.fillStyle = i % 3 ? "#4f6e32" : "#6b8a44";
    ctx.fillRect(W(Math.cos(a) * d) - 2, W(Math.sin(a) * d) - 1, 4, 2);
  }
  // Mud, then the stream.
  for (const o of arena.obstacles) {
    if (o.kind !== "mud") continue;
    ctx.fillStyle = "#6a4a2a";
    ctx.beginPath();
    ctx.ellipse(W(o.x), W(o.y), o.r * scale, o.r * scale * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7d5a36";
    ctx.beginPath();
    ctx.ellipse(W(o.x) - 4, W(o.y) - 3, o.r * scale * 0.5, o.r * scale * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [fill, grow] of [
    ["#3a7ab0", 2],
    ["#5aa6dc", 0],
  ] as const) {
    ctx.fillStyle = fill;
    for (const o of arena.obstacles) {
      if (o.kind !== "stream") continue;
      ctx.beginPath();
      ctx.arc(W(o.x), W(o.y), (o.r + grow) * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = "#9fd2f2";
  for (const o of arena.obstacles) if (o.kind === "stream") ctx.fillRect(W(o.x) - 3, W(o.y) - 1, 6, 2);
}

/** Trees, boulders, and the tall grass that hides critters (drawn over them). */
function drawCover(ctx: Ctx, arena: Arena, W: (v: number) => number, scale: number, layer: "low" | "high") {
  for (const o of arena.obstacles) {
    const x = W(o.x);
    const y = W(o.y);
    const r = o.r * scale;
    if (layer === "high" && o.kind === "grass" && arena.kind === "sky") {
      for (const [dx, dy, k] of [
        [0, 0, 1],
        [-0.5, 0.2, 0.7],
        [0.5, 0.25, 0.7],
      ] as const) {
        ctx.fillStyle = "rgba(255,255,255,0.88)";
        ctx.beginPath();
        ctx.arc(x + dx * r, y + dy * r, r * k, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }
    if (layer === "low" && o.kind === "icicle") {
      ctx.fillStyle = "#bfe6ff";
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.4);
      ctx.lineTo(x + r, y + r * 0.6);
      ctx.lineTo(x - r, y + r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#7ab0d0";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      continue;
    }
    if (layer === "high" && o.kind === "grass") {
      ctx.fillStyle = "rgba(70,120,40,0.78)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#8ab84a";
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const gx = x + Math.cos(a) * r * 0.75 * ((i % 4) / 4 + 0.25);
        const gy = y + Math.sin(a) * r * 0.75 * ((i % 4) / 4 + 0.25);
        ctx.beginPath();
        ctx.moveTo(gx, gy + 5);
        ctx.lineTo(gx + (i % 2 ? 3 : -3), gy - 6);
        ctx.stroke();
      }
    }
    if (layer === "low" && o.kind === "rock") {
      ctx.fillStyle = arena.kind === "volcano" ? "#2a1a16" : "#5a5a62";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8a8a94";
      ctx.beginPath();
      ctx.arc(x - r * 0.2, y - r * 0.25, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#b4b4bc";
      ctx.fillRect(x - r * 0.45, y - r * 0.5, r * 0.4, r * 0.25);
    }
    if (layer === "high" && o.kind === "tree") {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(x + 4, y + 5, r * 1.15, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5a3a22";
      ctx.fillRect(x - 3, y - 2, 6, 10);
      for (const [dx, dy, k, c] of [
        [0, 0, 1.15, "#2f6a2a"],
        [-0.45, 0.1, 0.75, "#3f8a32"],
        [0.45, 0.15, 0.7, "#3f8a32"],
        [0.05, -0.45, 0.6, "#5aa64a"],
      ] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + dx * r, y - 4 + dy * r, r * k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function draw(ctx: Ctx, arena: Arena) {
  const scale = SIZE / (arena.radius * 2);
  const W = (v: number) => (v + arena.radius) * scale;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);
  drawGround(ctx, arena, W, scale);
  // The platforms where everyone started.
  const pw = Math.round(13 * Math.min(1, scale / 2) * 2);
  for (const r of arena.runners) {
    ctx.fillStyle = "#3a3a42";
    ctx.fillRect(W(r.homeX) - pw, W(r.homeY) - pw * 0.7, pw * 2, pw * 1.4);
    ctx.fillStyle = arena.kind === "stone" ? "#9a9aa6" : "#8a8a74";
    ctx.fillRect(W(r.homeX) - pw + 2, W(r.homeY) - pw * 0.7 + 2, pw * 2 - 4, pw * 1.4 - 4);
  }
  // Webs, pits and cages, snares.
  for (const w of arena.webs) {
    const x = W(w.x);
    const y = W(w.y);
    ctx.strokeStyle = "rgba(240,240,255,0.75)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * w.r * scale, y + Math.sin(a) * w.r * scale);
      ctx.stroke();
    }
    for (const k of [0.35, 0.65, 0.95]) {
      ctx.beginPath();
      ctx.arc(x, y, w.r * scale * k, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  for (const p of arena.pits) {
    const x = W(p.x);
    const y = W(p.y);
    const r = p.r * scale;
    if (p.bait) {
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(x - r, y - r * 0.8, r * 2, r * 1.6);
      ctx.fillStyle = "#c89a62";
      for (let i = 0; i < 5; i++) ctx.fillRect(x - r + 2 + i * ((r * 2 - 6) / 4), y - r * 0.8, 2, r * 1.6);
      ctx.fillStyle = "#f2c94c";
      ctx.fillRect(x - 3, y - 2, 6, 4);
    } else {
      ctx.fillStyle = "#3a2a1a";
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1a120a";
      ctx.beginPath();
      ctx.ellipse(x, y + 2, r * 0.7, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(p.left), x, y - r - 3);
  }
  for (const tr of arena.traps) {
    ctx.strokeStyle = arena.t >= tr.armedAt ? "#5a3a22" : "#a98a62";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W(tr.x) - 7, W(tr.y) - 7);
    ctx.lineTo(W(tr.x) + 7, W(tr.y) + 7);
    ctx.moveTo(W(tr.x) + 7, W(tr.y) - 7);
    ctx.lineTo(W(tr.x) - 7, W(tr.y) + 7);
    ctx.stroke();
  }
  drawCover(ctx, arena, W, scale, "low");
  // Effects.
  for (const g of arena.rings) {
    ctx.strokeStyle = g.tone === "stun" ? "#f2c94c" : g.tone === "net" ? "#ffffff" : g.tone === "push" ? "#bfe6ff" : "#e89a9a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W(g.x), W(g.y), g.r * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Critters, and decoys (which look like critters).
  const pixel = arena.kind === "stone" ? 2 : 1.6;
  for (const c of arena.critters) if (c.caughtBy === null) drawCritter(ctx, c.kind, c.look, Math.round(W(c.x)), Math.round(W(c.y)), pixel, arena.t);
  for (const d of arena.decoys) {
    ctx.globalAlpha = 0.85;
    drawCritter(ctx, ARENAS[arena.kind].mix[0][0], 1, Math.round(W(d.x)), Math.round(W(d.y)), pixel, arena.t);
    ctx.globalAlpha = 1;
  }
  // Afterimages: faint copies that catch.
  for (const g of arena.ghosts) {
    ctx.globalAlpha = 0.4;
    ctx.drawImage(stampOf(g.look), W(g.x) - STAMP_W / 2, W(g.y) - STAMP_H * 0.62, STAMP_W, STAMP_H);
    ctx.globalAlpha = 1;
  }
  // Runners: their hero's picture, you and your partner ringed.
  for (const r of [...arena.runners].sort((a, b) => a.y - b.y)) {
    const x = Math.round(W(r.x));
    const y = Math.round(W(r.y));
    const big = arena.t < r.titanUntil ? 2 : 1;
    if (r.you || r.partner) {
      ctx.strokeStyle = r.you ? "#f2c94c" : "#4caf50";
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 18 * big, y - 18 * big, 36 * big, 36 * big);
    }
    if (arena.t < r.shieldUntil || arena.t < r.dodgeUntil) {
      ctx.strokeStyle = arena.t < r.shieldUntil ? "#7fb3e0" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 22 * big, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (arena.t < r.togetherUntil) {
      ctx.strokeStyle = "#f2a8c0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    if (r.facing < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = arena.t < r.stunnedUntil ? 0.55 : arena.t < r.hiddenUntil ? (r.you || r.partner ? 0.45 : 0.15) : 1;
    ctx.drawImage(stampOf(r.look), (-STAMP_W / 2) * big, -STAMP_H * 0.62 * big, STAMP_W * big, STAMP_H * big);
    ctx.restore();
    if (arena.t < r.stunnedUntil) {
      ctx.fillStyle = "#f2c94c";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("✦ ✦", x, y - 20 * big);
    }
    if (r.you || r.partner) {
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = arena.kind === "stone" || arena.kind === "sky" ? "#2b2321" : "#ffffff";
      ctx.fillText(r.you ? "You" : r.name.split(" ")[0], x, y + 31 * big);
    }
  }
  drawCover(ctx, arena, W, scale, "high");
  // Thrown boulders.
  for (const b of arena.bolts) {
    const k = 1 - (b.until - arena.t) / 0.35;
    ctx.fillStyle = "#7a7a82";
    ctx.beginPath();
    ctx.arc(W(b.x1 + (b.x2 - b.x1) * k), W(b.y1 + (b.y2 - b.y1) * k), 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Time Slip: the world goes blue and slow.
  if (arena.slip && arena.t < arena.slip.until) {
    ctx.fillStyle = "rgba(90,110,220,0.14)";
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // Pop-up words: +1, Stunned!, skill names.
  for (const e of arena.events) {
    const age = arena.t - e.t;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.2);
    const dark = arena.kind === "jungle" || arena.kind === "caves" || arena.kind === "volcano";
    ctx.fillStyle = e.tone === "good" ? (dark ? "#b8ffb0" : "#2e7d32") : e.tone === "bad" ? "#ff6a5a" : dark ? "#fff0c0" : "#5d4037";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(e.text, W(e.x), W(e.y) - age * 20);
    ctx.globalAlpha = 1;
  }
  // The countdown.
  if (arena.t < 0.6) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, SIZE / 2 - 40, SIZE, 80);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px monospace";
    ctx.textAlign = "center";
    ctx.fillText(arena.t < 0 ? String(Math.ceil(-arena.t)) : "Go!", SIZE / 2, SIZE / 2 + 16);
  }
}

const KEY_DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

interface Hud {
  t: number;
  captures: number;
  place: number;
  ready: Partial<Record<SkillId, number>>;
}

/**
 * The arena on screen. Steer with the arrow keys (or WASD), or press and hold
 * where you want to run (on a phone, touch and drag). Skills: the buttons
 * under the arena, or the number keys.
 */
export function ArenaGame({
  you,
  partner,
  level,
  opened,
  borrow,
  onFinish,
  busy,
  note,
}: {
  you: ArenaHero;
  partner: ArenaHero | null;
  level: number;
  /** How far up the ladder of arenas this hero has opened (0: the Stone Ring only). */
  opened: number;
  borrow: { you?: Record<string, number>; partner?: Record<string, number> };
  onFinish: (result: ArenaResult) => void;
  busy: boolean;
  note: string | null;
}) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [hud, setHud] = useState<Hud>({ t: -COUNTDOWN, captures: 0, place: 1, ready: {} });
  const [result, setResult] = useState<ArenaResult | null>(null);
  const [kind, setKind] = useState<ArenaKind>(ARENA_LADDER[Math.min(opened, ARENA_LADDER.length - 1)]);
  const spec = ARENAS[kind];
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<Arena | null>(null);
  const keys = useRef(new Set<string>());
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const pending = useRef<SkillId | null>(null);
  const skills = activeSkills(you.skills);

  useEffect(() => {
    if (phase !== "play") return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    arena.current = createArena({ you, partner, level, kind, seed: Math.floor(Math.random() * 2 ** 31), borrow });
    let last = performance.now();
    let lastHud = 0;
    let frame = 0;
    const loop = (now: number) => {
      const a = arena.current!;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const d = KEY_DIRS[k];
        if (d) {
          dx += d[0];
          dy += d[1];
        }
      }
      const input: ArenaInput = { dir: dx || dy ? { x: dx, y: dy } : null, to: pointer.current, use: pending.current };
      pending.current = null;
      step(a, dt, input);
      draw(ctx, a);
      if (now - lastHud > 200 || a.over) {
        lastHud = now;
        const me = a.runners.find((r) => r.you)!;
        const place = 1 + a.runners.filter((r) => r.captures > me.captures).length;
        setHud({ t: a.t, captures: me.captures, place, ready: { ...me.readyAt } });
      }
      if (a.over) {
        const r = results(a);
        setResult(r);
        setPhase("done");
        onFinish(r);
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      if (KEY_DIRS[event.key]) {
        event.preventDefault();
        keys.current.add(event.key);
      }
      const n = Number(event.key);
      if (n >= 1 && n <= skills.length) pending.current = skills[n - 1].id;
    };
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.key);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    const held = keys.current;
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      held.clear();
    };
    // The match is set up once each time play starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const toWorld = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * spec.radius * 2 - spec.radius,
      y: ((e.clientY - rect.top) / rect.height) * spec.radius * 2 - spec.radius,
    };
  };

  if (phase === "intro") {
    return (
      <div className="space-y-3">
        <div className="slot flex items-center gap-3 px-3 py-3">
          <HeroPortrait look={you.look} size={48} />
          <div className="min-w-0 flex-1 text-ink-dim">
            {spec.runners} players in the {spec.name}. {spec.blurb} At &ldquo;Go!&rdquo;, catch as many critters as you can in a minute.
            {spec.tier > 0 && ` Rivals are tougher here, and everything pays ${1 + spec.tier / 2}× as much.`}{" "}
            Your partner is in there too, playing by their skills; the rest are rivals.
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Which arena">
          {ARENA_LADDER.map((k) => {
            const locked = ARENAS[k].tier > opened;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                disabled={locked}
                onClick={() => setKind(k)}
                className={`tile px-3 py-2 text-left ${kind === k ? "tile-locked" : "tile-dark"} ${locked ? "opacity-60" : ""}`}
              >
                <span className="text-ink">
                  {ARENAS[k].emoji} {ARENAS[k].name}
                </span>
                <span className="block text-[14px] text-ink-dim">{locked ? `🔒 Win in the ${ARENAS[ARENA_LADDER[ARENAS[k].tier - 1]].name} to open it` : `${ARENAS[k].runners} heroes`}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[16px] text-ink-faint">
          Steer with the arrow keys or WASD, or press where you want to run (touch and drag on a phone). Skills: the buttons under the arena, or keys 1–
          {Math.max(1, skills.length)}.
          {skills.length === 0 && " You have no button skills yet: learn some in the People tab, under Training &amp; skills."}
        </p>
        <Button variant="join" icon="right" onClick={() => setPhase("play")}>
          Enter the arena
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 text-ink">
        <span>⏱ {Math.max(0, Math.ceil(hud.t < 0 ? MATCH_SECONDS : MATCH_SECONDS - hud.t))}s</span>
        <span>Caught {hud.captures}</span>
        <span className="text-ink-dim">
          Place {hud.place} of {spec.runners}
        </span>
      </div>
      <div className="relative mx-auto w-full max-w-[560px]">
        <canvas
          ref={canvas}
          width={SIZE}
          height={SIZE}
          className="pixelated block aspect-square w-full touch-none select-none"
          aria-label="The arena"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = toWorld(e);
          }}
          onPointerMove={(e) => {
            if (pointer.current) pointer.current = toWorld(e);
          }}
          onPointerUp={() => (pointer.current = null)}
          onPointerCancel={() => (pointer.current = null)}
        />
        {phase === "done" && result && (
          <div className="absolute inset-0 overflow-y-auto bg-black/70 p-3 text-white">
            <p className="text-center font-display text-[12px]">
              {result.place === 1 ? (spec.tier === opened && ARENA_LADDER[spec.tier + 1] ? `You won! The ${ARENAS[ARENA_LADDER[spec.tier + 1]].name} is open.` : "You won!") : `You finished ${result.place} of ${spec.runners}`} · {result.captures} caught
            </p>
            <p className="mt-1 text-center text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <ol className="mx-auto mt-2 max-w-xs space-y-[2px] text-[15px]">
              {result.standings.map((s, i) => (
                <li key={i} className={`flex justify-between gap-3 ${s.you ? "text-[#f2c94c]" : s.partner ? "text-[#8fd694]" : ""}`}>
                  <span className="truncate">
                    {i + 1}. {s.you ? "You" : s.name}
                    {s.partner ? " (partner)" : ""}
                  </span>
                  <span>{s.captures}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 text-center">
              <Button variant="join" onClick={() => setPhase("play")} disabled={busy}>
                Again
              </Button>
            </div>
          </div>
        )}
      </div>
      {skills.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Skills">
          {skills.map((s, i) => {
            const wait = Math.max(0, (hud.ready[s.id] ?? -Infinity) - hud.t);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`btn btn-sm tile ${wait > 0 ? "tile-dark opacity-60" : "tile-locked"}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pending.current = s.id;
                  }}
                  aria-label={`${s.name} (key ${i + 1})`}
                >
                  <span aria-hidden="true">{s.emoji}</span>
                  {s.name}
                  <span className="text-[13px] opacity-80">{wait > 0 ? `${Math.ceil(wait)}s` : i + 1}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

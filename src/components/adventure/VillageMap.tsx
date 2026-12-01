"use client";

import { useEffect, useRef, useState } from "react";
import { project } from "./lot/iso";
import { drawModel, modelTop, shade } from "./lot/render";

export type MapTile = { kind: "field"; index: number } | { kind: "plot"; index: number } | { kind: "wild"; row: number; col: number };

export interface MapCell {
  r: number;
  c: number;
  tile: MapTile;
  /** Its picture (village-art.ts). */
  src: string;
  /** What a screen reader says for it. */
  label: string;
  /** Land the village hasn't grown into yet… */
  locked?: boolean;
  /** …and how many stages away it is (1: next; 2: after that, darker). */
  dark?: number;
  /** Its colour group, and the group's colour (an outline on the map). */
  group?: string;
  color?: string;
  /** An emoji in a little bubble above it (a field with a harvest waiting). */
  bubble?: string;
  /** The bubble is full. */
  full?: boolean;
}

/** A map tile is two view tiles across. */
const T = 2;
/** How deep the land's earth edge is (height units). */
const SLAB = 7;
const sameTile = (a: MapTile | null, b: MapTile) =>
  a !== null && a.kind === b.kind && (a.kind === "wild" ? b.kind === "wild" && a.row === b.row && a.col === b.col : a.index === (b as { index: number }).index);

const GROUND = { plot: "#d9c9a3", field: "#8fc46a", wild: "#5f8a45" };
/** Two colours mixed (k of the second). */
function mix(a: string, b: string, k: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}
const hash = (r: number, c: number) => Math.abs((r * 73856093) ^ (c * 19349663)) % 1000;

type Ctx = CanvasRenderingContext2D;

function diamond(ctx: Ctx, x: number, y: number, w: number, z = 0) {
  const pts = [project(x, y, z), project(x + w, y, z), project(x + w, y + w, z), project(x, y + w, z)];
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
}

/**
 * The outline of a tile and what stands on it (as tall as h), for knowing
 * what was tapped: the whole tile at the ground, narrowing towards the top
 * (buildings stand in the middle of their tiles), so the ground showing
 * behind a building still belongs to the tile behind.
 */
function silhouette(r: number, c: number, h: number): [number, number][] {
  const x0 = c * T;
  const y0 = r * T;
  const i = h > 4 ? 0.45 : 0;
  const pts = [project(x0, y0, 0), project(x0 + T, y0, 0), project(x0 + T, y0 + T, 0), project(x0, y0 + T, 0), project(x0 + i, y0 + i, h), project(x0 + T - i, y0 + i, h), project(x0 + T - i, y0 + T - i, h), project(x0 + i, y0 + T - i, h)];
  return hull(pts);
}

/** The convex hull of some points (monotone chain). */
function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: [number, number][] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function inside(pt: [number, number], poly: [number, number][]) {
  let yes = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}

/** The screen box the map fills. */
function bounds(rows: number, cols: number, top: number) {
  return { x0: -rows * T * 16 - 4, x1: cols * T * 16 + 4, y0: -top * 2 - 6, y1: (rows + cols) * T * 8 + SLAB * 2 + 4 };
}

function drawMap(ctx: Ctx, cells: MapCell[], rows: number, cols: number, selected: MapTile | null, hover: MapTile | null, scale: number, focus: string | null) {
  const R = rows * T;
  const Cn = cols * T;
  // The land's earth edges, then the ground of every tile.
  const face = (pts: [number, number][], fill: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  face([project(0, R, 0), project(Cn, R, 0), project(Cn, R, -SLAB), project(0, R, -SLAB)], "#9a7450");
  face([project(Cn, 0, 0), project(Cn, R, 0), project(Cn, R, -SLAB), project(Cn, 0, -SLAB)], "#7a5838");
  face([project(0, R, -SLAB * 0.45), project(Cn, R, -SLAB * 0.45), project(Cn, R, -SLAB * 0.55), project(0, R, -SLAB * 0.55)], "#86643f");
  face([project(Cn, 0, -SLAB * 0.45), project(Cn, R, -SLAB * 0.45), project(Cn, R, -SLAB * 0.55), project(Cn, 0, -SLAB * 0.55)], "#694a2f");
  for (const cell of cells) {
    const base = cell.tile.kind === "plot" && cell.color ? mix(GROUND.plot, cell.color, 0.35) : GROUND[cell.tile.kind];
    diamond(ctx, cell.c * T, cell.r * T, T);
    ctx.fillStyle = shade(base, (hash(cell.r, cell.c) % 7) / 100 - 0.03 - (cell.dark ?? 0) * 0.12);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,30,20,0.18)";
    ctx.lineWidth = 0.6;
    ctx.stroke();
    // A few specks of texture.
    ctx.fillStyle = shade(base, 0.12);
    for (let i = 0; i < 5; i++) {
      const k = hash(cell.r * 7 + i, cell.c * 3 + i);
      const [sx, sy] = project(cell.c * T + 0.2 + ((k % 97) / 97) * 1.6, cell.r * T + 0.2 + ((k % 89) / 89) * 1.6, 0);
      ctx.fillRect(sx, sy, 1.4, 0.8);
    }
  }
  // Each tile's colour, as a band round its edge (dimmed when another group is picked out).
  for (const cell of cells) {
    if (!cell.color) continue;
    diamond(ctx, cell.c * T + 0.1, cell.r * T + 0.1, T - 0.2);
    ctx.strokeStyle = cell.color;
    ctx.globalAlpha = focus && cell.group !== focus ? 0.25 : 0.95;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // What stands on each tile, back to front; land not yet yours in the dark.
  const order = [...cells].sort((a, b) => a.r + a.c - (b.r + b.c) || a.c - b.c);
  for (const cell of order) {
    ctx.globalAlpha = cell.locked ? (cell.dark === 1 ? 0.55 : 0.35) : focus && cell.group !== focus ? 0.35 : 1;
    drawModel(ctx, cell.src, cell.c * T, cell.r * T);
    ctx.globalAlpha = 1;
    if (cell.locked) {
      // A veil of dark over land not yet open (darker the further off it is).
      diamond(ctx, cell.c * T, cell.r * T, T);
      ctx.fillStyle = cell.dark === 1 ? "rgba(10,20,10,0.32)" : "rgba(5,10,15,0.55)";
      ctx.fill();
    }
  }
  // Hovered and chosen tiles, outlined on the ground.
  for (const [tile, color, width] of [
    [hover, "rgba(255,255,255,0.55)", 1.5],
    [selected, "#ffffff", 2.5],
  ] as const) {
    const cell = tile && cells.find((x) => sameTile(tile, x.tile));
    if (!cell) continue;
    diamond(ctx, cell.c * T + 0.06, cell.r * T + 0.06, T - 0.12);
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = (width + 1.5) / scale;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width / scale;
    ctx.stroke();
  }
  // Harvests waiting, in bubbles; and a marker over the chosen tile.
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const cell of order) {
    if (!cell.bubble) continue;
    const [x, y] = project(cell.c * T + T / 2, cell.r * T + T / 2, Math.min(18, modelTop(cell.src)) + 5);
    ctx.fillStyle = cell.full ? "#fff7d6" : "rgba(255,255,255,0.85)";
    ctx.strokeStyle = cell.full ? "#c08a1a" : "rgba(0,0,0,0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - 7, y - 7, 14, 13, 4);
    ctx.moveTo(x - 2, y + 6);
    ctx.lineTo(x, y + 9);
    ctx.lineTo(x + 2, y + 6);
    ctx.fill();
    ctx.stroke();
    ctx.font = "9px sans-serif";
    ctx.fillStyle = "#000";
    ctx.fillText(cell.bubble, x, y);
  }
  const chosen = selected && cells.find((x) => sameTile(selected, x.tile));
  if (chosen) {
    const [x, y] = project(chosen.c * T + T / 2, chosen.r * T + T / 2, Math.min(24, modelTop(chosen.src)) + (chosen.bubble ? 14 : 5));
    ctx.beginPath();
    ctx.moveTo(x - 4.5, y - 7);
    ctx.lineTo(x + 4.5, y - 7);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * The village map at an angle: every field and building as a little 3D
 * picture on its tile, the land's earth edge below. Tap (or click) a tile to
 * choose it; screen readers and keyboards get a list of buttons instead.
 */
export function VillageMap({
  cells,
  rows,
  cols,
  selected,
  onSelect,
  focus = null,
}: {
  cells: MapCell[];
  rows: number;
  cols: number;
  selected: MapTile | null;
  onSelect: (tile: MapTile | null) => void;
  /** A colour group to pick out (the rest are dimmed). */
  focus?: string | null;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<MapTile | null>(null);
  const top = Math.max(26, ...cells.map((c) => Math.min(30, modelTop(c.src)) + 12));
  const b = bounds(rows, cols, top);
  const bw = b.x1 - b.x0;
  const bh = b.y1 - b.y0;
  // On narrow screens the map is drawn wider than the screen (it scrolls sideways), so tiles are big enough to tap.
  const drawW = width ? Math.round(Math.max(width, Math.min(bw * 0.9, 600))) : 0;
  const height = drawW ? Math.round((drawW * bh) / bw) : 0;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start a wide map in the middle.
  useEffect(() => {
    const el = wrap.current;
    if (el && drawW > width) el.scrollLeft = (drawW - width) / 2;
  }, [drawW, width]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !drawW) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(drawW * dpr);
    el.height = Math.round(height * dpr);
    const scale = (drawW * dpr) / bw;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.setTransform(scale, 0, 0, scale, -b.x0 * scale, -b.y0 * scale);
    drawMap(ctx, cells, rows, cols, selected, hover, scale / dpr, focus);
  }, [cells, rows, cols, selected, hover, drawW, height, bw, b.x0, b.y0, focus]);

  /** The tile under a point on the canvas (the front-most whose picture is there). */
  const tileAt = (clientX: number, clientY: number): MapTile | null => {
    const el = canvas.current;
    if (!el || !drawW) return null;
    const rect = el.getBoundingClientRect();
    const s = drawW / bw;
    const pt: [number, number] = [(clientX - rect.left) / s + b.x0, (clientY - rect.top) / s + b.y0];
    const order = [...cells].sort((p, q) => q.r + q.c - (p.r + p.c) || q.c - p.c);
    const hit = order.find((cell) => inside(pt, silhouette(cell.r, cell.c, Math.min(24, modelTop(cell.src)))));
    return hit?.tile ?? null;
  };

  return (
    <div ref={wrap} className="relative mx-auto w-full max-w-[760px] overflow-x-auto">
      <canvas
        ref={canvas}
        style={{ width: drawW || "100%", height }}
        className="block cursor-pointer touch-manipulation"
        aria-hidden="true"
        onClick={(e) => {
          const t = tileAt(e.clientX, e.clientY);
          onSelect(t && !sameTile(selected, t) ? t : null);
        }}
        onMouseMove={(e) => {
          const t = tileAt(e.clientX, e.clientY);
          if (!(t === hover || (t && sameTile(hover, t)))) setHover(t);
        }}
        onMouseLeave={() => setHover(null)}
      />
      <ul className="sr-only" aria-label="Fields and village">
        {cells.map((cell) => (
          <li key={`${cell.r}-${cell.c}`}>
            <button type="button" aria-pressed={sameTile(selected, cell.tile)} onClick={() => onSelect(sameTile(selected, cell.tile) ? null : cell.tile)}>
              {cell.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One building's or field's picture on its own, standing on its bit of ground. */
export function TilePicture({ src, size = 88, ground = "#8fc46a" }: { src: string; size?: number; ground?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(size * dpr);
    el.height = Math.round(size * dpr);
    const top = Math.max(12, modelTop(src) + 2);
    const x0 = -T * 16 - 2;
    const x1 = T * 16 + 2;
    const y0 = -top * 2;
    const y1 = T * 16 + SLAB * 0.6 * 2 + 2;
    const scale = (size * dpr) / Math.max(x1 - x0, y1 - y0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.setTransform(scale, 0, 0, scale, (size * dpr - (x1 - x0) * scale) / 2 - x0 * scale, (size * dpr - (y1 - y0) * scale) / 2 - y0 * scale);
    // A little block of land.
    const d = SLAB * 0.6;
    const face = (pts: [number, number][], fill: string) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    face([project(0, T, 0), project(T, T, 0), project(T, T, -d), project(0, T, -d)], "#9a7450");
    face([project(T, 0, 0), project(T, T, 0), project(T, T, -d), project(T, 0, -d)], "#7a5838");
    diamond(ctx, 0, 0, T);
    ctx.fillStyle = ground;
    ctx.fill();
    drawModel(ctx, src, 0, 0);
  }, [src, size, ground]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="shrink-0" aria-hidden="true" />;
}

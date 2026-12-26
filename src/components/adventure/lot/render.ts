/**
 * Drawing a lot on a canvas, at an angle like The Sims: the ground and
 * floors textured, walls on the lines between tiles with their patterns
 * (cut down in front of rooms so you can see in, or all down, or all up)
 * and their mouldings on the room side, the village's own patterns (from
 * the workbench) where they're used,
 * things as shaded little 3D models (models.ts), heroes as their pixel
 * sprites, and the editing marks (what's being placed, chosen or drawn).
 *
 * Everything on a level is drawn back to front: walls, things and heroes
 * are sorted so whatever is behind is drawn first (sortDrawables). Levels
 * are drawn bottom up; looking at an upper floor shows the floors below.
 */
import {
  COLORS,
  EDGES,
  GROUND,
  GROUNDS,
  ITEM,
  LOT_H,
  LOT_W,
  edgeAt,
  edgeBetween,
  footprint,
  groundOf,
  hEdge,
  inLot,
  TRIMS,
  stairLinks,
  stairwell,
  tileId,
  tilesOf,
  trimOf,
  vEdge,
  wallOf,
  type CustomStyle,
  type Grid,
  type GroundId,
  type PlacedItem,
  type WallId,
} from "@/lib/adventure/home";
import type { Whole } from "@/lib/adventure/motions";
import { CUT_H, LEVEL_H, TH, TW, WALL_H, fromView, levelZ, project, toView, turnVector, viewSize, type Rot } from "./iso";
import { INK, WALL_ART, parseModel, prims, type Prim } from "./models";
import { busyLook } from "./busy";

export type WallsMode = "up" | "cut" | "down";

// --- The village's own patterns ------------------------------------------------------------

let OWN: readonly CustomStyle[] = [];
/** The patterns the village has made at the workbench, for drawing walls and floors that use them. */
export function setOwnStyles(list: readonly CustomStyle[] | undefined) {
  OWN = list ?? [];
}
/** Something that changes whenever the patterns do (for keeping pictures of lots). */
export const ownStylesKey = () => OWN.map((p) => p.colors.join(".") + p.cells).join("|");
const own = (slot: number) => OWN[slot] ?? null;
const ownImages = new Map<string, HTMLCanvasElement | null>();
/** A pattern as a little 8 × 8 picture (kept), or null where there's no canvas (tests). */
function ownImage(p: CustomStyle): HTMLCanvasElement | null {
  const key = p.colors.join(".") + p.cells;
  if (ownImages.has(key)) return ownImages.get(key)!;
  let img: HTMLCanvasElement | null = null;
  if (typeof document !== "undefined") {
    img = document.createElement("canvas");
    img.width = 8;
    img.height = 8;
    const c = img.getContext("2d");
    if (c)
      for (let i = 0; i < 64; i++) {
        c.fillStyle = COLORS[p.colors[Number(p.cells[i])]]?.hex ?? COLORS[0].hex;
        c.fillRect(i % 8, Math.floor(i / 8), 1, 1);
      }
  }
  if (ownImages.size > 200) ownImages.clear();
  ownImages.set(key, img);
  return img;
}
/** Fill an area (from 0, 0) with a pattern, a dot a unit, repeating every 8. */
function fillOwn(ctx: Ctx, p: CustomStyle, w: number, h: number) {
  const img = ownImage(p);
  if (!img) return;
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  for (let v = 0; v < h; v += 8) for (let u = 0; u < w; u += 8) ctx.drawImage(img, 0, 0, Math.min(8, w - u), Math.min(8, h - v), u - 0.02, v - 0.02, Math.min(8, w - u) + 0.04, Math.min(8, h - v) + 0.04);
  ctx.imageSmoothingEnabled = smooth;
}

/** A colour a little darker (amount < 0) or lighter, keeping any see-through. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const ch = (v: number) => Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}${hex.slice(7, 9)}`;
}

const OUTLINE = "rgba(30,22,20,0.42)";
const SQ2 = Math.SQRT2;

// --- Boxes in view space, and sorting them ---------------------------------------------------

/** A box in view space: x, y in tiles, z in height units. */
export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

const EPS = 0.0001;

/** Must a be drawn before b? (-1 yes, 1 no) */
function compare(a: Box, b: Box): number {
  if (a.x1 <= b.x0 + EPS) return -1;
  if (b.x1 <= a.x0 + EPS) return 1;
  if (a.y1 <= b.y0 + EPS) return -1;
  if (b.y1 <= a.y0 + EPS) return 1;
  if (a.z1 <= b.z0 + EPS) return -1;
  if (b.z1 <= a.z0 + EPS) return 1;
  const da = a.x0 + a.x1 + a.y0 + a.y1;
  const db = b.x0 + b.x1 + b.y0 + b.y1;
  return da === db ? a.z0 - b.z0 : da - db;
}

/** Where a box lands on screen (a rough rectangle), to know which boxes could overlap. */
function screenRect(b: Box): [number, number, number, number] {
  const xs = [project(b.x0, b.y1, 0)[0], project(b.x1, b.y0, 0)[0]];
  const top = project(b.x0, b.y0, b.z1)[1];
  const bottom = project(b.x1, b.y1, b.z0)[1];
  return [Math.min(...xs), top, Math.max(...xs), bottom];
}

/** Boxes in drawing order (back to front), by which must come before which where they overlap. */
export function sortBoxes<T extends { box: Box }>(items: T[]): T[] {
  const n = items.length;
  if (n < 2) return items;
  const rects = items.map((it) => screenRect(it.box));
  const after: number[][] = items.map(() => []);
  const need = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const a = rects[i];
    for (let j = i + 1; j < n; j++) {
      const b = rects[j];
      if (a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]) continue;
      if (compare(items[i].box, items[j].box) < 0) {
        after[i].push(j);
        need[j]++;
      } else {
        after[j].push(i);
        need[i]++;
      }
    }
  }
  const depth = (k: number) => {
    const b = items[k].box;
    return b.x0 + b.x1 + b.y0 + b.y1 + b.z0 * 0.001;
  };
  const ready = items.map((_, k) => k).filter((k) => need[k] === 0);
  const out: T[] = [];
  const done = new Array<boolean>(n).fill(false);
  while (out.length < n) {
    if (ready.length === 0) {
      // A cycle (boxes that cross): take the furthest back of what's left.
      let best = -1;
      for (let k = 0; k < n; k++) if (!done[k] && (best < 0 || depth(k) < depth(best))) best = k;
      ready.push(best);
      need[best] = 0;
    }
    let pick = 0;
    for (let r = 1; r < ready.length; r++) if (depth(ready[r]) < depth(ready[pick])) pick = r;
    const k = ready.splice(pick, 1)[0];
    if (done[k]) continue;
    done[k] = true;
    out.push(items[k]);
    for (const j of after[k]) if (--need[j] === 0 && !done[j]) ready.push(j);
  }
  return out;
}

// --- Things: models turned into view space ----------------------------------------------------

type V = [number, number];
type V3 = [number, number, number];

/** A model's shape, placed in view space. */
type Shape =
  | { k: "b"; box: Box; c: string }
  | { k: "c" | "k"; box: Box; cx: number; cy: number; r: number; c: string }
  | { k: "s"; box: Box; cx: number; cy: number; cz: number; r: number; c: string }
  | { k: "e"; box: Box; cx: number; cy: number; z: number; rx: number; ry: number; c: string }
  | { k: "p"; box: Box; pts: V[]; z: number; c: string }
  | { k: "q"; box: Box; pts: V3[]; c: string }
  | { k: "l"; box: Box; a: V3; b: V3; c: string; w: number }
  | { k: "f"; box: Box; a: V; b: V; z0: number; z1: number; c: string; round: boolean }
  | { k: "*"; box: Box; cx: number; cy: number; cz: number; r: number };

/** A function from a thing's own units to view tiles, for its place and turn. */
function placer(p: Pick<PlacedItem, "item" | "x" | "y" | "r">, rot: Rot) {
  const def = ITEM[p.item];
  const r = ((p.r ?? 0) % 4 + 4) % 4;
  const W8 = def.w * 8;
  const D8 = def.h * 8;
  return (ux: number, uy: number): V => {
    let X = ux;
    let Y = uy;
    if (r === 1) [X, Y] = [D8 - uy, ux];
    else if (r === 2) [X, Y] = [W8 - ux, D8 - uy];
    else if (r === 3) [X, Y] = [uy, W8 - ux];
    return toView(p.x + X / 8, p.y + Y / 8, rot);
  };
}

const boxOf = (pts: V[], z0: number, z1: number): Box => ({
  x0: Math.min(...pts.map((q) => q[0])),
  x1: Math.max(...pts.map((q) => q[0])),
  y0: Math.min(...pts.map((q) => q[1])),
  y1: Math.max(...pts.map((q) => q[1])),
  z0,
  z1,
});

function placeShape(s: Prim, at: (ux: number, uy: number) => V, quarter: number, z: number): Shape | null {
  switch (s.k) {
    case "b":
      return { k: "b", box: boxOf([at(s.x, s.y), at(s.x + s.w, s.y + s.d)], z + s.z, z + s.z + s.h), c: s.c };
    case "c":
    case "k": {
      const [cx, cy] = at(s.x, s.y);
      const r = s.r / 8;
      return { k: s.k, box: { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r, z0: z + s.z, z1: z + s.z + s.h }, cx, cy, r, c: s.c };
    }
    case "s": {
      const [cx, cy] = at(s.x, s.y);
      const r = s.r / 8;
      return { k: "s", box: { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r, z0: z + s.z - s.r, z1: z + s.z + s.r }, cx, cy, cz: z + s.z, r: s.r, c: s.c };
    }
    case "e": {
      const [cx, cy] = at(s.x, s.y);
      const [rx, ry] = quarter % 2 ? [s.ry / 8, s.rx / 8] : [s.rx / 8, s.ry / 8];
      return { k: "e", box: { x0: cx - rx, x1: cx + rx, y0: cy - ry, y1: cy + ry, z0: z + s.z, z1: z + s.z }, cx, cy, z: z + s.z, rx, ry, c: s.c };
    }
    case "p": {
      const pts = s.pts.map(([x, y]) => at(x, y));
      return { k: "p", box: boxOf(pts, z + s.z, z + s.z), pts, z: z + s.z, c: s.c };
    }
    case "q": {
      const pts = s.pts.map(([x, y, zz]): V3 => [...at(x, y), z + zz]);
      return { k: "q", box: { ...boxOf(pts.map((q) => [q[0], q[1]]), Math.min(...pts.map((q) => q[2])), Math.max(...pts.map((q) => q[2]))) }, pts, c: s.c };
    }
    case "l": {
      const a: V3 = [...at(s.a[0], s.a[1]), z + s.a[2]];
      const b: V3 = [...at(s.b[0], s.b[1]), z + s.b[2]];
      return { k: "l", box: boxOf([[a[0], a[1]], [b[0], b[1]]], Math.min(a[2], b[2]), Math.max(a[2], b[2])), a, b, c: s.c, w: s.w };
    }
    case "f":
    case "fe":
    case "g": {
      // A flat picture standing up: only seen if it faces the camera.
      const [nx, ny] = turnVector(s.k === "g" ? 1 : 0, s.k === "g" ? 0 : 1, quarter);
      if (!((nx === 1 && ny === 0) || (nx === 0 && ny === 1))) return null;
      const a = s.k === "g" ? at(s.x, s.y) : at(s.x, s.y);
      const b = s.k === "g" ? at(s.x, s.y + s.d) : at(s.x + s.w, s.y);
      return { k: "f", box: boxOf([a, b], z + s.z, z + s.z + s.h), a, b, z0: z + s.z, z1: z + s.z + s.h, c: s.c, round: s.k === "fe" };
    }
    case "*": {
      const [cx, cy] = at(s.x, s.y);
      return { k: "*", box: { x0: cx, x1: cx, y0: cy, y1: cy, z0: z + 999, z1: z + 999 }, cx, cy, cz: z + s.z, r: s.r };
    }
  }
}

const orderCache = new Map<string, number[]>();

/** A thing's shapes in view space, in drawing order. */
export function placedShapes(p: Pick<PlacedItem, "item" | "x" | "y" | "r" | "lv">, rot: Rot): Shape[] {
  const quarter = ((p.r ?? 0) + rot) % 4;
  const at = placer(p, rot);
  const z = levelZ(p.lv);
  const all = prims(p.item).map((s) => placeShape(s, at, quarter, z));
  const key = `${p.item}|${quarter}`;
  let order = orderCache.get(key);
  if (!order) {
    const indexed = all.map((s, i) => ({ s, i })).filter((x): x is { s: Shape; i: number } => x.s !== null);
    const glows = indexed.filter((x) => x.s.k === "*");
    const solid = indexed.filter((x) => x.s.k !== "*").map((x) => ({ box: x.s.box, i: x.i }));
    order = [...sortBoxes(solid).map((x) => x.i), ...glows.map((x) => x.i)];
    orderCache.set(key, order);
  }
  return order.map((i) => all[i]).filter((s): s is Shape => s !== null);
}

/** Shapes from a model's source in the place of a thing, in drawing order (for things in use: busy.ts). */
function shapesOf(src: string, p: Pick<PlacedItem, "item" | "x" | "y" | "r" | "lv">, rot: Rot): Shape[] {
  const quarter = ((p.r ?? 0) + rot) % 4;
  const at = placer(p, rot);
  const z = levelZ(p.lv);
  const all = parseModel(src, p.item, false).map((s) => placeShape(s, at, quarter, z)).filter((s): s is Shape => s !== null);
  return [...sortBoxes(all.filter((s) => s.k !== "*")), ...all.filter((s) => s.k === "*")];
}

/** How tall a thing's model is (height units). */
const heights = new Map<string, number>();
export const modelHeight = (id: PlacedItem["item"]): number => primsHeight(id, prims(id));

/** How tall a model is (height units), from its source. */
export const modelTop = (src: string): number => primsHeight(src, parseModel(src));

/**
 * A model from its source, standing with its back corner at a view point
 * (8 units a view tile), unturned, and drawn in the order it's written:
 * for pictures that never turn, such as the village map's (village-art.ts),
 * whose models are written back to front.
 */
export function drawModel(ctx: Ctx, src: string, vx: number, vy: number, tint = "#c89a62") {
  const at = (ux: number, uy: number): V => [vx + ux / 8, vy + uy / 8];
  for (const prim of parseModel(src)) {
    const shape = placeShape(prim, at, 0, 0);
    if (shape) drawShape(ctx, shape, tint);
  }
}

function primsHeight(key: string, list: Prim[]): number {
  let h = heights.get(key);
  if (h === undefined) {
    h = 1;
    for (const s of list) {
      if (s.k === "b") h = Math.max(h, s.z + s.h);
      else if (s.k === "c" || s.k === "k") h = Math.max(h, s.z + s.h);
      else if (s.k === "s") h = Math.max(h, s.z + s.r);
      else if (s.k === "q") h = Math.max(h, ...s.pts.map((q) => q[2]));
      else if (s.k === "l") h = Math.max(h, s.a[2], s.b[2]);
      else if (s.k === "f" || s.k === "fe" || s.k === "g") h = Math.max(h, s.z + s.h);
    }
    heights.set(key, h);
  }
  return h;
}

// --- Drawing shapes --------------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;

function paint(c: string, tint: string): string {
  if (c === "T") return tint;
  if (c === "D") return shade(tint, -0.28);
  if (c === "L") return shade(tint, 0.3);
  return INK[c] ?? c;
}

function poly(ctx: Ctx, pts: V[], fill: string, stroke = true) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) ctx.stroke();
}

const P = (x: number, y: number, z: number): V => project(x, y, z);

/** A box: its top, its front (+y) and its right (+x). */
export function drawBox(ctx: Ctx, b: Box, color: string, outline = true) {
  const { x0, x1, y0, y1, z0, z1 } = b;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.5;
  if (z1 > z0 && x1 > x0) poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], color, outline);
  if (z1 > z0 && y1 > y0) poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], shade(color, -0.22), outline);
  if (x1 > x0 && y1 > y0) poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], shade(color, 0.16), outline);
}

const RX = (TW / 2) * SQ2;
const RY = (TH / 2) * SQ2;

function drawShape(ctx: Ctx, s: Shape, tint: string) {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.5;
  switch (s.k) {
    case "b":
      drawBox(ctx, s.box, paint(s.c, tint));
      return;
    case "c":
    case "k": {
      const color = paint(s.c, tint);
      const [bx, by] = P(s.cx, s.cy, s.box.z0);
      const [tx, ty] = P(s.cx, s.cy, s.box.z1);
      const rx = s.r * RX;
      const ry = s.r * RY;
      const grad = ctx.createLinearGradient(bx - rx, 0, bx + rx, 0);
      grad.addColorStop(0, shade(color, 0.12));
      grad.addColorStop(0.55, color);
      grad.addColorStop(1, shade(color, -0.3));
      ctx.beginPath();
      if (s.k === "c") {
        ctx.moveTo(tx - rx, ty);
        ctx.lineTo(bx - rx, by);
        ctx.ellipse(bx, by, rx, ry, 0, Math.PI, 0, true);
        ctx.lineTo(tx + rx, ty);
        ctx.closePath();
      } else {
        ctx.moveTo(tx, ty);
        ctx.lineTo(bx - rx, by);
        ctx.ellipse(bx, by, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.stroke();
      if (s.k === "c" && s.box.z1 > s.box.z0 - 0.01) {
        ctx.beginPath();
        ctx.ellipse(tx, ty, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = shade(color, 0.16);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }
    case "s": {
      const color = paint(s.c, tint);
      const [x, y] = P(s.cx, s.cy, s.cz);
      const r = s.r * 2.5;
      const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      grad.addColorStop(0, shade(color, 0.3));
      grad.addColorStop(0.6, color);
      grad.addColorStop(1, shade(color, -0.25));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      // (steam and smoke have no edge)
      if (color.length < 9 || color[7] > "8") ctx.stroke();
      return;
    }
    case "e": {
      const color = paint(s.c, tint);
      if (Math.abs(s.rx - s.ry) < 1e-6) {
        const [x, y] = P(s.cx, s.cy, s.z);
        ctx.beginPath();
        ctx.ellipse(x, y, s.rx * RX, s.rx * RY, 0, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      } else {
        const pts: V[] = Array.from({ length: 20 }, (_, i) => {
          const a = (i / 20) * Math.PI * 2;
          return P(s.cx + Math.cos(a) * s.rx, s.cy + Math.sin(a) * s.ry, s.z);
        });
        poly(ctx, pts, color, false);
      }
      return;
    }
    case "p":
      poly(
        ctx,
        s.pts.map(([x, y]) => P(x, y, s.z)),
        paint(s.c, tint),
        false,
      );
      return;
    case "q": {
      const color = paint(s.c, tint);
      const [a, b, c] = s.pts;
      // Shade by which way it faces: up is lighter, right darker.
      const ux = b[0] - a[0];
      const uy = b[1] - a[1];
      const uz = (b[2] - a[2]) / 8;
      const vx = c[0] - a[0];
      const vy = c[1] - a[1];
      const vz = (c[2] - a[2]) / 8;
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const up = Math.abs(n[2]) > Math.abs(n[0]) && Math.abs(n[2]) > Math.abs(n[1]);
      const right = !up && Math.abs(n[0]) > Math.abs(n[1]);
      poly(
        ctx,
        s.pts.map(([x, y, z]) => P(x, y, z)),
        up ? shade(color, 0.12) : right ? shade(color, -0.2) : color,
      );
      return;
    }
    case "l": {
      const [ax, ay] = P(...s.a);
      const [bx, by] = P(...s.b);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = paint(s.c, tint);
      ctx.lineWidth = s.w * 1.6;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.lineCap = "butt";
      return;
    }
    case "f": {
      const color = paint(s.c, tint);
      if (!s.round) {
        poly(ctx, [P(s.a[0], s.a[1], s.z0), P(s.b[0], s.b[1], s.z0), P(s.b[0], s.b[1], s.z1), P(s.a[0], s.a[1], s.z1)], color, false);
      } else {
        const pts: V[] = Array.from({ length: 16 }, (_, i) => {
          const t = (i / 16) * Math.PI * 2;
          const u = 0.5 + Math.cos(t) / 2;
          const v = 0.5 + Math.sin(t) / 2;
          return P(s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u, s.z0 + (s.z1 - s.z0) * v);
        });
        poly(ctx, pts, color, false);
      }
      return;
    }
    case "*": {
      const [x, y] = P(s.cx, s.cy, s.cz);
      const r = s.r * 3;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(255,224,140,0.45)");
      grad.addColorStop(1, "rgba(255,224,140,0)");
      const old = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = old;
      return;
    }
  }
}

export function tintOf(p: Pick<PlacedItem, "item" | "c">): string {
  return COLORS[p.c ?? ITEM[p.item].tint ?? 0]?.hex ?? COLORS[0].hex;
}

/** A thing on the floor, drawn in place. */
export function drawThing(ctx: Ctx, p: Pick<PlacedItem, "item" | "x" | "y" | "r" | "c" | "lv">, rot: Rot) {
  const tint = tintOf(p);
  for (const s of placedShapes(p, rot)) drawShape(ctx, s, tint);
}

/** The view box a thing on the floor stands in. */
export function thingBox(p: Pick<PlacedItem, "item" | "x" | "y" | "r" | "lv">, rot: Rot): Box {
  const { w, h } = footprint(ITEM[p.item], p.r);
  const a = toView(p.x, p.y, rot);
  const b = toView(p.x + w, p.y + h, rot);
  const z = levelZ(p.lv);
  return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]), z0: z, z1: z + modelHeight(p.item) };
}

// --- Ground and floors ------------------------------------------------------------------------

const hash = (x: number, y: number) => Math.abs((x * 73856093) ^ (y * 19349663));

/** One tile of ground or floor, its pattern drawn in the tile's own 8 × 8 units. */
function drawFloorTile(ctx: Ctx, code: string, vx: number, vy: number, z: number, wx: number, wy: number) {
  const { id, color } = groundOf(code);
  const c = COLORS[color]?.hex ?? COLORS[0].hex;
  const [ox, oy] = P(vx, vy, z);
  ctx.save();
  ctx.transform(TW / 16, TH / 16, -TW / 16, TH / 16, ox, oy);
  const h = hash(wx, wy);
  const R = (x: number, y: number, w: number, hh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, hh);
  };
  const base = (fill: string) => R(-0.05, -0.05, 8.1, 8.1, fill);
  switch (id) {
    case "custom": {
      const p = own(color);
      if (p) fillOwn(ctx, p, 8, 8);
      else base(COLORS[0].hex);
      break;
    }
    case "grass":
      base(h % 7 === 0 ? "#79ad55" : "#7fb35a");
      R(1 + (h % 5), 2 + ((h >> 3) % 4), 0.8, 1.6, "#689c46");
      R(4 + ((h >> 4) % 3), 5 + ((h >> 6) % 2), 0.8, 1.6, "#689c46");
      R(2 + ((h >> 8) % 5), 1 + ((h >> 10) % 5), 0.8, 0.8, "#94c66c");
      break;
    case "meadow":
      base("#86b85e");
      R(1 + (h % 5), 1 + ((h >> 2) % 5), 1.3, 1.3, ["#ffffff", "#f2c94c", "#e89ab0", "#b8a8e0"][h % 4]);
      R(4 + ((h >> 3) % 3), 4 + ((h >> 5) % 3), 1.3, 1.3, ["#f2c94c", "#ffffff", "#e8823a", "#e89ab0"][(h >> 4) % 4]);
      R(2 + ((h >> 6) % 4), 6, 0.8, 1.4, "#6a9e48");
      break;
    case "gravel":
      base("#cbb88e");
      for (let k = 0; k < 4; k++) R(((h >> (k * 3)) % 7) + 0.3, ((h >> (k * 3 + 2)) % 7) + 0.3, 1, 0.9, k % 2 ? "#a8946a" : "#e0d0a8");
      break;
    case "paving":
      base("#bdb8ae");
      R(0, 0, 8, 0.5, "#9a958c");
      R((wy % 2) * 4, 0, 0.5, 8, "#9a958c");
      R(0, 4, 8, 0.4, "#a8a39a");
      break;
    case "soil":
      base("#7a5236");
      R(0, 2, 8, 0.9, "#694530");
      R(0, 6, 8, 0.9, "#694530");
      break;
    case "sand":
      base("#e8d49a");
      R(1 + (h % 5), 2 + ((h >> 2) % 3), 0.8, 0.8, "#d4bc80");
      R(4 + ((h >> 4) % 3), 5, 0.8, 0.8, "#d4bc80");
      break;
    case "water":
      base("#4f98d4");
      R(1 + (h % 3), 2 + ((h >> 2) % 2), 3.4, 0.6, "#8cc4ef");
      R(3 + ((h >> 4) % 2), 5.5, 2.6, 0.6, "#8cc4ef");
      break;
    case "deck":
      base("#b08050");
      R(0, 2.6, 8, 0.5, "#8a6038");
      R(0, 5.3, 8, 0.5, "#8a6038");
      R((wx * 3) % 8, 0, 0.5, 2.6, "#8a6038");
      break;
    case "planks": {
      base(c);
      const d = shade(c, -0.16);
      R(0, 2.6, 8, 0.4, d);
      R(0, 5.3, 8, 0.4, d);
      R(0, 7.8, 8, 0.3, d);
      R((wx * 3 + wy * 5) % 8, 0, 0.4, 2.6, d);
      R((wx * 5 + wy * 3 + 4) % 8, 3, 0.4, 2.3, d);
      R((wx * 7 + wy) % 8, 5.7, 0.4, 2.1, d);
      R(1 + (h % 5), 1, 1.6, 0.3, shade(c, 0.1));
      break;
    }
    case "parquet": {
      base(c);
      const d = shade(c, -0.14);
      R((wx + wy) % 2 ? 0 : 4, 0, 4, 4, d);
      R((wx + wy) % 2 ? 4 : 0, 4, 4, 4, d);
      for (const k of [1, 2, 3]) {
        R(k * 2 - (((wx + wy) % 2) ? 0 : 0), 0, 0.25, 4, shade(c, -0.24));
        R(0, 4 + k, 4, 0.25, shade(c, -0.24));
      }
      break;
    }
    case "tiles":
      base(c);
      R(0, 0, 8, 0.45, shade(c, -0.18));
      R(0, 0, 0.45, 8, shade(c, -0.18));
      R(0.8, 0.8, 2.5, 0.5, shade(c, 0.25));
      break;
    case "checks": {
      const alt = (wx + wy) % 2 ? c : shade(c, 0.85);
      base(alt);
      R(0, 0, 8, 0.3, shade(alt, -0.1));
      break;
    }
    case "carpet":
      base(c);
      R(1 + (h % 5), 2 + ((h >> 2) % 4), 0.8, 0.8, shade(c, -0.12));
      R(4 + ((h >> 4) % 3), 5 + ((h >> 6) % 2), 0.8, 0.8, shade(c, -0.12));
      R(2 + ((h >> 7) % 4), 1 + ((h >> 9) % 3), 0.8, 0.8, shade(c, 0.08));
      break;
    case "stone":
      base(c);
      R(0, wx % 2 ? 3 : 5, 8, 0.5, shade(c, -0.25));
      R(wy % 2 ? 2 : 5, 0, 0.5, 8, shade(c, -0.25));
      R(0.6, 0.6, 1.4, 0.8, shade(c, 0.18));
      break;
    case "marble":
      base(c);
      ctx.strokeStyle = shade(c, -0.18);
      ctx.lineWidth = 0.35;
      ctx.beginPath();
      ctx.moveTo(0, 2 + (h % 3));
      ctx.lineTo(3, 4);
      ctx.lineTo(5, 3);
      ctx.lineTo(8, 6 - (h % 2));
      ctx.stroke();
      R(0, 0, 8, 0.3, shade(c, -0.1));
      break;
    case "terrazzo":
      base(c);
      R(1 + (h % 5), 1 + ((h >> 2) % 5), 0.8, 0.8, "#2b2321");
      R(4 + ((h >> 4) % 3), 4 + ((h >> 6) % 3), 0.9, 0.9, "#ffffff");
      R(2 + ((h >> 7) % 4), 5 + ((h >> 9) % 2), 0.9, 0.9, shade(c, -0.35));
      break;
  }
  ctx.restore();
}

/** A tile's diamond at a height. */
const diamond = (vx: number, vy: number, z: number): V[] => [P(vx, vy, z), P(vx + 1, vy, z), P(vx + 1, vy + 1, z), P(vx, vy + 1, z)];

/** The world tile a view tile shows. */
function worldTile(vx: number, vy: number, rot: Rot): [number, number] {
  const [x, y] = fromView(vx + 0.5, vy + 0.5, rot);
  return [Math.floor(x), Math.floor(y)];
}

/** Is a tile indoors (a floor that isn't a yard surface, or any floor off the ground floor)? */
function indoors(g: Grid, lv: number, x: number, y: number): boolean {
  if (!inLot(x, y)) return false;
  const code = g.floor[lv][tileId(x, y)];
  if (!code) return false;
  return lv !== GROUND || !GROUNDS[groundOf(code).id].outdoor;
}

// --- Walls ----------------------------------------------------------------------------------

const T_WALL = 0.14;
const FENCE_H = 9;
const HEDGE_H = 11;

/** A wall piece in view space. */
export interface WallPiece {
  id: number;
  lv: number;
  /** Along view x (a line across) or view y. */
  along: "x" | "y";
  /** Where it runs: along x from a to a + 1 at y = c; along y from a to a + 1 at x = c. */
  a: number;
  c: number;
  style: WallId;
  color: string;
  height: number;
  cut: boolean;
  /** Which of the village's own patterns (for "custom"). */
  slot?: number;
  /** Its moulding, if it has one and there's a room on the side we see. */
  trim?: string;
}

function wallPieces(g: Grid, lv: number, rot: Rot, mode: WallsMode, viewing: boolean, earthWalls: boolean): WallPiece[] {
  const out: WallPiece[] = [];
  const add = (id: number, code: string | null) => {
    const at = edgeAt(id);
    const [p0, p1] = at.e === "h" ? [toView(at.x, at.y, rot), toView(at.x + 1, at.y, rot)] : [toView(at.x, at.y, rot), toView(at.x, at.y + 1, rot)];
    const along: "x" | "y" = Math.abs(p0[1] - p1[1]) < 1e-9 ? "x" : "y";
    const a = along === "x" ? Math.min(p0[0], p1[0]) : Math.min(p0[1], p1[1]);
    const c = along === "x" ? p0[1] : p0[0];
    const w = code ? wallOf(code) : { id: "stone" as WallId, color: 18 };
    const style = w.id;
    // The tile behind the wall (away from the camera): cut the wall down if it hides a room.
    const [bx, by] = along === "x" ? worldTile(a, c - 1, rot) : worldTile(c - 1, a, rot);
    const hides = indoors(g, lv, bx, by);
    const cut = viewing && (mode === "down" || (mode === "cut" && hides));
    const full = style === "fence" ? FENCE_H : style === "hedge" ? HEDGE_H : WALL_H;
    const base = style === "custom" ? COLORS[own(w.color)?.colors[0] ?? 0]?.hex : style === "hedge" ? "#3f7a32" : COLORS[w.color]?.hex;
    // Mouldings show on the face we see when there's a room on that side.
    const [fx, fy] = along === "x" ? worldTile(a, c, rot) : worldTile(c, a, rot);
    const trim = code && g.trim?.[lv]?.[id] && indoors(g, lv, fx, fy) ? g.trim[lv][id] : undefined;
    out.push({ id, lv, along, a, c, style, color: code ? (base ?? COLORS[0].hex) : "#4a3424", height: cut ? Math.min(CUT_H, full) : full, cut, ...(style === "custom" ? { slot: w.color } : {}), ...(trim ? { trim } : {}) });
  };
  for (let id = 0; id < EDGES; id++) if (g.walls[lv][id]) add(id, g.walls[lv][id]);
  if (earthWalls) {
    // The basement: earth stands where nothing has been dug out.
    const dug = (x: number, y: number) => inLot(x, y) && Boolean(g.floor[lv][tileId(x, y)]);
    for (let y = 0; y <= LOT_H; y++)
      for (let x = 0; x < LOT_W; x++) if (dug(x, y) !== dug(x, y - 1) && !g.walls[lv][hEdge(x, y)]) add(hEdge(x, y), null);
    for (let y = 0; y < LOT_H; y++)
      for (let x = 0; x <= LOT_W; x++) if (dug(x, y) !== dug(x - 1, y) && !g.walls[lv][vEdge(x, y)]) add(vEdge(x, y), null);
  }
  return out;
}

/** A wall piece's box for sorting (no thickness, so things either side sort right). */
const pieceSortBox = (w: WallPiece): Box => {
  const z = levelZ(w.lv);
  return w.along === "x" ? { x0: w.a, x1: w.a + 1, y0: w.c, y1: w.c, z0: z, z1: z + w.height } : { x0: w.c, x1: w.c, y0: w.a, y1: w.a + 1, z0: z, z1: z + w.height };
};

/** The face we see of a wall piece: its four corners, and a frame for drawing on it (u across 0–8, v down 0–height). */
function faceOf(w: WallPiece): { pts: V[]; frame: [number, number, number, number, number, number] } {
  const z0 = levelZ(w.lv);
  const z1 = z0 + w.height;
  const t = T_WALL / 2;
  let tl: V, tr: V, bl: V;
  if (w.along === "x") {
    tl = P(w.a, w.c + t, z1);
    tr = P(w.a + 1, w.c + t, z1);
    bl = P(w.a, w.c + t, z0);
  } else {
    tl = P(w.c + t, w.a + 1, z1);
    tr = P(w.c + t, w.a, z1);
    bl = P(w.c + t, w.a + 1, z0);
  }
  const br: V = [bl[0] + tr[0] - tl[0], bl[1] + tr[1] - tl[1]];
  return { pts: [tl, tr, br, bl], frame: [(tr[0] - tl[0]) / 8, (tr[1] - tl[1]) / 8, (bl[0] - tl[0]) / w.height, (bl[1] - tl[1]) / w.height, tl[0], tl[1]] };
}

/** A wall's pattern on its face (u across 0–8, v down 0–h). */
function drawWallPattern(ctx: Ctx, style: WallId, c: string, h: number, wx: number, slot?: number) {
  const R = (x: number, y: number, w: number, hh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, hh);
  };
  if (style === "custom") {
    const p = own(slot ?? 0);
    // A tile's width of wall is one repeat across, so a long wall's pattern runs on.
    if (p) fillOwn(ctx, p, 8, h);
    return;
  }
  const d = shade(c, -0.18);
  const l = shade(c, 0.22);
  switch (style) {
    case "stripes":
      for (const u of [0.6, 4.6]) R(u, 0, 1.6, h, d);
      break;
    case "dots":
      for (let v = 1.5; v < h - 2; v += 3) for (let u = (v / 3) % 2 ? 1 : 3; u < 8; u += 4) R(u, v, 1, 1, d);
      break;
    case "flowers":
      for (let v = 2; v < h - 2; v += 4)
        for (let u = (v / 4) % 2 ? 1 : 3.5; u < 8; u += 5) {
          R(u, v, 1.6, 1.6, shade(c, -0.25));
          R(u + 0.5, v + 0.5, 0.6, 0.6, "#f2c94c");
        }
      break;
    case "panels":
      for (const u of [2.6, 5.3]) R(u, 0, 0.45, h, d);
      R(0, h * 0.55, 8, 0.6, l);
      break;
    case "brick":
      for (let v = 0, row = 0; v < h; v += 2.5, row++) {
        R(0, v, 8, 0.45, l);
        R(((row + wx) % 2) * 4 + 1, v, 0.45, 2.5, l);
        R(((row + wx) % 2) * 4 + 5, v, 0.45, 2.5, l);
      }
      break;
    case "stone":
      for (let v = 0, row = 0; v < h; v += 4, row++) {
        R(0, v, 8, 0.55, d);
        R(row % 2 ? 2 : 5, v, 0.55, 4, d);
        R(row % 2 ? 0.6 : 3, v + 1, 1.6, 0.8, l);
      }
      break;
    case "logs":
      for (let v = 0; v < h; v += 3.3) {
        R(0, v, 8, 0.6, d);
        R(0, v + 0.8, 8, 0.6, l);
      }
      break;
    case "hedge":
      for (let v = 1; v < h; v += 3) for (let u = (v % 2) + 0.5; u < 8; u += 2.6) R(u, v, 1.6, 1.4, "#4f9a3a");
      R(1 + (wx % 4), 2, 1.2, 1.2, "#6bbf59");
      break;
    default:
      break;
  }
  if (style !== "hedge" && style !== "logs" && style !== "stone" && style !== "brick" && h > 6) {
    R(0, 0, 8, 0.6, l);
    R(0, h - 1.4, 8, 1.4, shade(c, -0.3));
  }
}

/**
 * A wall's mouldings on its face (u across 0–8, v down 0–h): a skirting
 * board at the foot, a chair rail at hip height, a picture rail near the
 * top, a crown moulding under the ceiling, and wainscoting's panels below
 * the chair rail. A wall cut down shows only its skirting.
 */
function drawTrim(ctx: Ctx, code: string, h: number, cut: boolean) {
  const { id, color } = trimOf(code);
  const c = COLORS[color]?.hex ?? COLORS[1].hex;
  const l = shade(c, 0.3);
  const d = shade(c, -0.25);
  const shadow = "rgba(20,14,10,0.28)";
  const R = (x: number, y: number, w: number, hh: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, hh);
  };
  const has = (part: (typeof TRIMS)[keyof typeof TRIMS]["parts"][number]) => TRIMS[id].parts.includes(part);
  if (has("skirting")) {
    const t = Math.min(2.6, h * 0.85);
    R(0, h - t - 0.35, 8, 0.35, shadow);
    R(0, h - t, 8, t, c);
    R(0, h - t, 8, 0.5, l);
    R(0, h - 0.5, 8, 0.5, d);
  }
  if (cut) return;
  const rail = h * 0.55;
  if (has("panels")) {
    const top = rail + 1.4;
    const bottom = h - 3;
    R(0, top, 8, bottom - top, shade(c, -0.06));
    for (const u0 of [0.6, 4.4]) {
      R(u0, top + 0.7, 3, 0.4, d);
      R(u0, top + 0.7, 0.4, bottom - top - 1.4, d);
      R(u0, bottom - 1.1, 3, 0.4, l);
      R(u0 + 2.6, top + 0.7, 0.4, bottom - top - 1.4, l);
    }
  }
  if (has("chair")) {
    R(0, rail, 8, 1.3, c);
    R(0, rail, 8, 0.45, l);
    R(0, rail + 1.3, 8, 0.35, shadow);
  }
  if (has("picture")) {
    R(0, h * 0.2, 8, 0.75, c);
    R(0, h * 0.2 + 0.75, 8, 0.3, shadow);
  }
  if (has("crown")) {
    R(0, 0, 8, 2.2, c);
    R(0, 0.6, 8, 0.5, l);
    for (let u = 0.4; u < 8; u += 1.6) R(u, 1.4, 0.7, 0.6, d);
    R(0, 2.2, 8, 0.45, shadow);
  }
}

/** Things on walls, drawn flat on the face (u across from the art's left edge, v down from the wall's top). */
function drawWallArt(ctx: Ctx, art: string, tint: string) {
  for (const part of art.split("|")) {
    const [k, ...rest] = part.trim().split(/\s+/);
    if (k !== "r") continue;
    const [x, y, w, h] = rest.slice(0, 4).map(Number);
    ctx.fillStyle = paint(rest[4], tint);
    ctx.fillRect(x, y, w, h);
  }
}

interface WallThing {
  p: PlacedItem;
  /** Where its art starts, in view coordinates along the wall, and how far it runs (tiles). */
  start: number;
  len: number;
}

/** A wall piece, with whatever hangs on its face. */
function drawWallPiece(ctx: Ctx, w: WallPiece, things: WallThing[], wx: number) {
  const z0 = levelZ(w.lv);
  const t = T_WALL / 2;
  const box: Box = w.along === "x" ? { x0: w.a - t, x1: w.a + 1 + t, y0: w.c - t, y1: w.c + t, z0, z1: z0 + w.height } : { x0: w.c - t, x1: w.c + t, y0: w.a - t, y1: w.a + 1 + t, z0, z1: z0 + w.height };
  if (w.style === "fence") {
    // Pickets and rails, the ground showing between.
    const face = faceOf(w);
    ctx.save();
    ctx.transform(...face.frame);
    ctx.fillStyle = w.color;
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 0.3;
    for (const u of [0.4, 3.1, 5.8]) {
      ctx.fillRect(u, w.cut ? 0 : 0.8, 1.6, w.height - (w.cut ? 0 : 0.8));
      ctx.strokeRect(u, w.cut ? 0 : 0.8, 1.6, w.height - (w.cut ? 0 : 0.8));
    }
    if (!w.cut) {
      ctx.fillRect(0, 2.6, 8, 1);
      ctx.fillRect(0, 6, 8, 1);
    }
    ctx.restore();
    return;
  }
  drawBox(ctx, box, w.color);
  const face = faceOf(w);
  ctx.save();
  ctx.beginPath();
  face.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();
  ctx.transform(...face.frame);
  if (!w.cut) drawWallPattern(ctx, w.style, w.color, w.height, wx, w.slot);
  if (w.trim) drawTrim(ctx, w.trim, w.height, w.cut);
  for (const th of things) {
    const def = ITEM[th.p.item];
    const art = WALL_ART[th.p.item];
    if (!art) continue;
    if (w.cut && def.through !== "door") continue;
    ctx.save();
    // The art's left edge on this piece's face (u = 0 at the piece's left end as seen).
    const offset = w.along === "x" ? (th.start - w.a) * 8 : (w.a + 1 - (th.start + th.len)) * 8;
    ctx.translate(offset, 0);
    if (w.cut) {
      ctx.fillStyle = shade(tintOf(th.p), -0.2);
      ctx.fillRect(0.6, 0, def.w * 8 - 1.2, w.height);
    } else drawWallArt(ctx, art, tintOf(th.p));
    ctx.restore();
  }
  ctx.restore();
  // The wall's top, outlined, so walls read as solid lines from above.
  ctx.strokeStyle = "rgba(30,22,20,0.55)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  face.pts.slice(0, 2).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

/** Which wall things show on a piece's face: doors and windows always; pictures if they face the camera. */
function thingsOn(g: Grid, w: WallPiece, rot: Rot): WallThing[] {
  const out: WallThing[] = [];
  for (const p of g.items) {
    const def = ITEM[p.item];
    if (p.lv !== w.lv || def.layer !== "wall" || !p.e) continue;
    const edges = Array.from({ length: def.w }, (_, i) => (p.e === "v" ? vEdge(p.x, p.y + i) : hEdge(p.x + i, p.y)));
    if (!edges.includes(w.id)) continue;
    if (!def.through) {
      const normal = p.e === "h" ? [0, p.s ?? 1] : [p.s ?? 1, 0];
      const [nx, ny] = turnVector(normal[0], normal[1], rot);
      if (!(w.along === "x" ? ny === 1 : nx === 1)) continue;
    }
    // Where the thing runs, in view coordinates along this wall.
    const a = p.e === "h" ? toView(p.x, p.y, rot) : toView(p.x, p.y, rot);
    const b = p.e === "h" ? toView(p.x + def.w, p.y, rot) : toView(p.x, p.y + def.w, rot);
    const k = w.along === "x" ? 0 : 1;
    out.push({ p, start: Math.min(a[k], b[k]), len: def.w });
  }
  return out;
}

// --- Heroes --------------------------------------------------------------------------------------

/** Someone's picture: which part of it is where (in its pixels). */
export interface PersonSprite {
  canvas: HTMLCanvasElement;
  /** Its size, and all that follows, in the coarsest picture's pixels (seen close it has 2 or 4 times as many). */
  w: number;
  h: number;
  /** Turned round, left for right. */
  mirror: boolean;
  /** The middle of the hips, the ground, the underside of the lap, the top of the head and the chin. */
  x: number;
  ground: number;
  seat: number;
  crown: number;
  chin: number;
  /** With their back to us: where the lap ends (what's below is behind the seat). */
  lap: readonly [number, number] | null;
  /** Their right hand and their left, the middle of the face, and their left ankle. */
  hands: readonly [readonly [number, number], readonly [number, number]];
  face: readonly [number, number];
  ankle: readonly [number, number];
  /** Tipped over, lifted or moved as it's put down (dancing). */
  whole?: Whole | null;
}

/** Pixels of the coarsest picture to a unit of the drawing. */
const UNIT = 0.5;
/** How far to the side of where they stand someone is, just now (in world pixels). */
export const asideOf = (s: PersonSprite | null): number => (s?.whole?.aside ?? 0) * UNIT * PERSON * (s?.mirror ? -1 : 1);
/** Put someone's picture down with one of its rows at a height, tipped and lifted as they dance (sideways moves are the caller's, for the shadow goes too). */
export function stampPerson(ctx: Ctx, s: PersonSprite, row: number) {
  const { lift = 0, tilt = 0 } = s.whole ?? {};
  if (lift) ctx.translate(0, -lift * UNIT);
  if (tilt) {
    const hips = row - (s.seat - 12 * UNIT);
    ctx.translate(0, -hips);
    ctx.rotate((tilt * Math.PI) / 180);
    ctx.translate(0, hips);
  }
  ctx.drawImage(s.canvas, -s.x, -row, s.w, s.h);
}

export interface Walker {
  key: string;
  sprite: PersonSprite | null;
  lv: number;
  /** World tile coordinates (the middle of a tile is x + 0.5). */
  x: number;
  y: number;
  /** How high above their floor (height units). */
  z?: number;
  /** What holds them up: their feet, a seat, their back (lying, feet towards `dir`), or water up to the chin. */
  rests?: "feet" | "seat" | "back" | "water";
  dir?: readonly [number, number];
  /** On this thing: drawn in among its parts. */
  on?: string;
  /** Going up or down the stairs they're on: what's above the floor upstairs is drawn among what's there. */
  climbs?: boolean;
  emote?: string;
  /** Your own hero: drawn with a marker. */
  mine?: boolean;
}

/** World pixels to a pixel of a person's picture: someone is about 29 high. */
export const PERSON = 0.17;

function walkerBox(h: Walker, rot: Rot): Box {
  const [vx, vy] = toView(h.x, h.y, rot);
  const z = levelZ(h.lv) + (h.z ?? 0);
  // (a little over what they rest on, so it's drawn first)
  return { x0: vx - 0.15, x1: vx + 0.15, y0: vy - 0.15, y1: vy + 0.15, z0: z + 0.35, z1: z + 13 };
}

/** Draw someone where they are. `lap`: only down to their knees (the rest is behind what they sit on). */
function drawWalker(ctx: Ctx, h: Walker, rot: Rot, lap = false) {
  const [vx, vy] = toView(h.x, h.y, rot);
  const [x0, y] = P(vx, vy, levelZ(h.lv) + (h.z ?? 0));
  const s = h.sprite;
  const x = x0 + asideOf(s);
  const rests = h.rests ?? "feet";
  if (rests === "feet") {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y, 6.4, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!s) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "medium";
  if (rests === "back") {
    // lying down: the picture laid along the way they lie
    const [dx, dy] = turnVector(...(h.dir ?? [0, 1]), rot);
    const [fx, fy] = P(dx, dy, 0);
    ctx.rotate(Math.atan2(-fx, fy));
    ctx.scale(PERSON, PERSON);
    ctx.drawImage(s.canvas, -s.x, -(s.crown + s.ground) / 2, s.w, s.h);
    ctx.restore();
    return;
  }
  ctx.scale(s.mirror ? -PERSON : PERSON, PERSON);
  const row = rests === "seat" ? s.seat : rests === "water" ? s.chin : s.ground;
  if (rests === "water") {
    ctx.beginPath();
    ctx.rect(-200, -400, 400, 400 + 16);
    ctx.clip();
  } else if (lap && s.lap) {
    const [kx, ky] = s.lap;
    ctx.beginPath();
    ctx.moveTo(-200, -400);
    ctx.lineTo(200, -400);
    ctx.lineTo(200, ky - row);
    ctx.lineTo(kx - s.x, ky - row);
    ctx.lineTo(0, 6);
    ctx.lineTo(-200, 6);
    ctx.clip();
  }
  stampPerson(ctx, s, row);
  ctx.restore();
}

/** What floats over someone: the marker of your own hero, and what they're saying or doing. */
function drawOverhead(ctx: Ctx, h: Walker, rot: Rot) {
  const [vx, vy] = toView(h.x, h.y, rot);
  const [x, base] = P(vx, vy, levelZ(h.lv) + (h.z ?? 0));
  const s = h.sprite;
  const rests = h.rests ?? "feet";
  const row = !s ? 0 : rests === "seat" ? s.seat : rests === "water" ? s.chin : s.ground;
  // (the marker and what's said grow no more once the picture is close)
  const n = Math.min(1, 6 / Math.abs(ctx.getTransform().a || 1));
  const over = base - (rests === "back" ? 12 : s ? (row - s.crown) * PERSON + 2 : 30);
  ctx.save();
  ctx.translate(x, over);
  ctx.scale(n, n);
  ctx.translate(-x, 0);
  const top = 0;
  if (h.mine) {
    ctx.fillStyle = "#f2c94c";
    ctx.strokeStyle = "rgba(60,40,10,0.6)";
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(x - 2.6, top - 4);
    ctx.lineTo(x + 2.6, top - 4);
    ctx.lineTo(x, top - 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (h.emote) {
    const by = top - (h.mine ? 14 : 10);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#2b2321";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.roundRect(x - 7, by - 6.6, 14, 12, 3.6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 1.8, by + 5.2);
    ctx.lineTo(x + 1.8, by + 5.2);
    ctx.lineTo(x, by + 7.8);
    ctx.closePath();
    ctx.fill();
    ctx.font = "8px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#2b2321";
    ctx.fillText(h.emote, x, by - 0.2);
  }
  ctx.restore();
}

/** A thing with people on it, or being used: people go in among its parts, by which are in front of them. */
function drawUsed(ctx: Ctx, p: PlacedItem, rot: Rot, scene: Scene) {
  const busy = scene.busy?.get(p.uid);
  const people = scene.walkers.filter((h) => h.on === p.uid);
  const look = busy ? busyLook(p.item, busy.act, busy.t, busy.places) : null;
  const tint = tintOf(p);
  const dark = scene.off?.has(p.uid);
  const shapes = (look?.model === undefined ? placedShapes(p, rot) : look.model ? shapesOf(look.model, p, rot) : []).filter((s) => !dark || s.k !== "*");
  let list: Drawable[] = shapes.map((s) => ({ box: s.box, draw: (c) => drawShape(c, s, tint) }));
  // facing away, their legs go out beyond the seat
  for (const h of people) if (h.sprite?.lap && h.rests === "seat") drawWalker(ctx, h, rot);
  for (const h of people) {
    const box = walkerBox(h, rot);
    let at = 0;
    if (h.rests === "back" || h.rests === "water") {
      // on top of all but what's well above them (the upper bunk)
      const z = levelZ(h.lv) + (h.z ?? 0);
      list.forEach((d, i) => { if (d.box.z0 < z + 3) at = i + 1; });
    } else {
      const [hx0, hy0, hx1, hy1] = screenRect(box);
      list.forEach((d, i) => {
        const r = screenRect(d.box);
        if (r[2] <= hx0 || hx1 <= r[0] || r[3] <= hy0 || hy1 <= r[1]) return;
        if (compare(d.box, box) < 0) at = i + 1;
      });
    }
    list = [...list.slice(0, at), { box, draw: (c) => drawWalker(c, h, rot, true) }, ...list.slice(at)];
  }
  for (const d of list) d.draw(ctx);
  if (look?.over) for (const s of shapesOf(look.over, p, rot)) drawShape(ctx, s, tint);
}

// --- The scene ----------------------------------------------------------------------------------

export interface Overlay {
  /** Something being placed or moved (on the floor or a wall), and whether it fits. */
  ghost?: { p: PlacedItem; ok: boolean };
  selected?: PlacedItem;
  tiles?: { lv: number; ids: number[]; color: string };
  edges?: { lv: number; ids: number[]; color: string };
  hover?: { lv: number; x: number; y: number };
  /** The thing under the pointer that can be used. */
  aim?: PlacedItem;
}

export interface Scene {
  grid: Grid;
  level: number;
  rot: Rot;
  walls: WallsMode;
  walkers: Walker[];
  overlay: Overlay;
  /** Things being used: the act, for how long (seconds), and which of their places are taken. */
  busy?: Map<string, { act: string; t: number; places: number[] }>;
  /** Lights that are switched off. */
  off?: Set<string>;
  /** Leave off the earth under the lot (when it sits in the village map). */
  bare?: boolean;
  /** Plain floors without their patterns (quicker, for small pictures). */
  plain?: boolean;
}

/** Something drawn in its turn: its box (for sorting) and how to draw it. */
export type Drawable = { box: Box; draw: (ctx: Ctx) => void; p?: PlacedItem; wall?: { piece: WallPiece; things: WallThing[] } };

/** Grounds' plain colours (those that can be any colour take theirs). */
const PLAIN: Partial<Record<GroundId, string>> = { grass: "#7fb35a", meadow: "#86b85e", gravel: "#cbb88e", paving: "#bdb8ae", soil: "#7a5236", sand: "#e8d49a", water: "#4f98d4", deck: "#b08050" };

/** A floor's colour, without its pattern. */
export function floorColor(code: string): string {
  const { id, color } = groundOf(code);
  if (id === "custom") return COLORS[own(color)?.colors[0] ?? 0]?.hex ?? COLORS[0].hex;
  const c = COLORS[color]?.hex ?? COLORS[0].hex;
  return PLAIN[id] ?? (id === "checks" ? shade(c, 0.4) : c);
}

/** The level's walls and things, sorted back to front (worth keeping between frames). */
export function levelDrawables(g: Grid, lv: number, rot: Rot, mode: WallsMode, viewing: boolean): Drawable[] {
  const list: Drawable[] = [];
  const earth = lv === 0;
  for (const w of wallPieces(g, lv, rot, mode, viewing, earth)) {
    const things = thingsOn(g, w, rot);
    const at = edgeAt(w.id);
    list.push({ box: pieceSortBox(w), draw: (ctx) => drawWallPiece(ctx, w, things, at.x + at.y), wall: { piece: w, things } });
  }
  for (const p of g.items) {
    if (p.lv !== lv || ITEM[p.item].layer !== "floor") continue;
    list.push({ box: thingBox(p, rot), draw: (ctx) => drawThing(ctx, p, rot), p });
  }
  if (lv > 0) list.push(...railings(g, lv, rot));
  return sortBoxes(list);
}

let probe: CanvasRenderingContext2D | null = null;
/**
 * What's seen at a point of the picture (before zoom), going by what's drawn
 * there: a thing (on the floor, or hanging on the wall there), or a bare
 * wall, with the tile at its foot on the side we see. Null for open floor.
 */
export function seenAt(list: readonly Drawable[], rot: Rot, sx: number, sy: number): { uid: string } | { foot: { x: number; y: number } } | null {
  if (!probe) {
    const el = document.createElement("canvas");
    el.width = el.height = 1;
    probe = el.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return null;
  for (let i = list.length - 1; i >= 0; i--) {
    const { box, draw, p, wall } = list[i];
    const r = screenRect(box);
    if (sx < r[0] - 6 || sx > r[2] + 6 || sy < r[1] - 8 || sy > r[3] + 6) continue;
    probe.setTransform(1, 0, 0, 1, 0, 0);
    probe.clearRect(0, 0, 1, 1);
    probe.setTransform(4, 0, 0, 4, 0.5 - sx * 4, 0.5 - sy * 4);
    draw(probe);
    // (a glow or a shadow isn't the thing itself)
    if (probe.getImageData(0, 0, 1, 1).data[3] < 160) continue;
    if (p) return { uid: p.uid };
    if (!wall) continue;
    const { piece: w, things } = wall;
    // (how far across its face: its sides are upright)
    const { frame } = faceOf(w);
    const u = (sx - frame[4]) / frame[0];
    const at = w.along === "x" ? w.a + u / 8 : w.a + 1 - u / 8;
    const hung = things.find((t) => at >= t.start && at <= t.start + t.len);
    if (hung) return { uid: hung.p.uid };
    const [x, y] = w.along === "x" ? worldTile(w.a, w.c, rot) : worldTile(w.c, w.a, rot);
    return { foot: { x, y } };
  }
  return null;
}

/** Draw what shows of someone on the stairs above the floor they lead to. */
function drawRising(ctx: Ctx, h: Walker, rot: Rot) {
  const [, floor] = P(...toView(h.x, h.y, rot), levelZ(h.lv + 1));
  ctx.save();
  ctx.beginPath();
  ctx.rect(-4000, floor - 4000, 8000, 4000);
  ctx.clip();
  drawWalker(ctx, h, rot);
  ctx.restore();
}

/** Put walkers into an already sorted list, each after everything that must come before it. `rising`: they're coming up from the floor below. */
function withWalkers(sorted: Drawable[], walkers: Walker[], rot: Rot, rising = false): Drawable[] {
  let out = sorted;
  for (const h of walkers) {
    const box = walkerBox(h, rot);
    if (rising) box.z0 = Math.max(box.z0, levelZ(h.lv + 1) + 0.35);
    const [hx0, hy0, hx1, hy1] = screenRect(box);
    let at = 0;
    for (let i = 0; i < out.length; i++) {
      const r = screenRect(out[i].box);
      if (r[2] <= hx0 || hx1 <= r[0] || r[3] <= hy0 || hy1 <= r[1]) continue;
      if (compare(out[i].box, box) < 0) at = i + 1;
    }
    out = [...out.slice(0, at), { box, draw: (ctx) => (rising ? drawRising : drawWalker)(ctx, h, rot) }, ...out.slice(at)];
  }
  return out;
}

/** The levels to show, bottom up, when looking at one. */
export const visibleLevels = (level: number) => (level === 0 ? [0] : Array.from({ length: level }, (_, i) => i + 1));

/** Whether someone shows when looking at a level: on a floor that's drawn, or coming up the stairs to it. */
export const showsOn = (h: Pick<Walker, "lv" | "climbs">, level: number) => visibleLevels(level).includes(h.lv) || (Boolean(h.climbs) && h.lv + 1 === level);

/** Where people can step off the stairs that come up to a level: the tile lines left without a railing. */
const waysOff = (g: Grid, lv: number) =>
  new Set(
    stairLinks(g)
      .filter((l) => l.to.lv === lv)
      .flatMap(({ uid, to }) => {
        const p = g.items.find((q) => q.uid === uid)!;
        const mine = new Set(tilesOf(p));
        return [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => (inLot(to.x + dx, to.y + dy) && mine.has(tileId(to.x + dx, to.y + dy)) ? [edgeBetween(to.x, to.y, to.x + dx, to.y + dy)!] : []));
      }),
  );

const RAIL_H = 7;
/** The railings round the open floor above stairs. */
function railings(g: Grid, lv: number, rot: Rot): Drawable[] {
  const well = stairwell(g, lv);
  if (!well.size) return [];
  const open = waysOff(g, lv);
  const z = levelZ(lv);
  const out: Drawable[] = [];
  for (const t of well) {
    const [x, y] = [t % LOT_W, Math.floor(t / LOT_W)];
    const stairs = g.items.find((p) => p.lv === lv - 1 && ITEM[p.item].stairs && tilesOf(p).includes(t));
    const wood = shade(stairs ? tintOf(stairs) : "#8a5a34", -0.12);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [nx, ny] = [x + dx, y + dy];
      const e = edgeBetween(x, y, nx, ny);
      if (e === null || well.has(tileId(nx, ny)) || !g.floor[lv][tileId(nx, ny)] || g.walls[lv][e] || open.has(e)) continue;
      const at = edgeAt(e);
      const a = toView(at.x, at.y, rot);
      const b = at.e === "h" ? toView(at.x + 1, at.y, rot) : toView(at.x, at.y + 1, rot);
      const [x0, x1, y0, y1] = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])];
      const box: Box = { x0: x0 - 0.02, x1: x1 + 0.02, y0: y0 - 0.02, y1: y1 + 0.02, z0: z, z1: z + RAIL_H };
      out.push({
        box,
        draw: (ctx) => {
          const line = (u0: number, z0: number, u1: number, z1: number, w: number, color: string) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(...P(x0 + (x1 - x0) * u0, y0 + (y1 - y0) * u0, z + z0));
            ctx.lineTo(...P(x0 + (x1 - x0) * u1, y0 + (y1 - y0) * u1, z + z1));
            ctx.stroke();
          };
          for (const u of [0.02, 0.26, 0.5, 0.74, 0.98]) line(u, 0, u, RAIL_H, 0.9, wood);
          line(0, RAIL_H, 1, RAIL_H, 2.4, OUTLINE);
          line(0, RAIL_H, 1, RAIL_H, 1.6, shade(wood, 0.25));
        },
      });
    }
  }
  return out;
}

/** The hole over stairs whose own floor isn't shown (the basement's, from the ground floor): dark, with the steps going down. */
function drawPit(ctx: Ctx, scene: Scene, lv: number) {
  const { grid: g, rot } = scene;
  const z = levelZ(lv);
  for (const p of g.items) {
    if (p.lv !== lv - 1 || !ITEM[p.item].stairs) continue;
    const { x0, y0, x1, y1 } = thingBox(p, rot);
    const hole = [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
    ctx.save();
    ctx.beginPath();
    hole.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.clip();
    poly(ctx, hole, "#231a14", false);
    poly(ctx, [P(x0, y0, z), P(x1, y0, z), P(x1, y0, z - LEVEL_H), P(x0, y0, z - LEVEL_H)], "#5a4434", false);
    poly(ctx, [P(x0, y0, z), P(x0, y1, z), P(x0, y1, z - LEVEL_H), P(x0, y0, z - LEVEL_H)], "#483628", false);
    drawUsed(ctx, p, rot, scene);
    ctx.restore();
  }
}

/** Draw everything (the canvas's transform already set to the camera). */
export function drawScene(ctx: Ctx, scene: Scene, cache: (lv: number) => Drawable[]) {
  const { grid: g, level, rot } = scene;
  const [W, H] = viewSize(rot);
  const levels = visibleLevels(level);

  // The lot's edges: earth under the lawn.
  const base = levelZ(level === 0 ? 0 : GROUND);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 0.6;
  if (!scene.bare) {
    poly(ctx, [P(W, 0, base), P(W, H, base), P(W, H, base - 10), P(W, 0, base - 10)], "#5a3e2a");
    poly(ctx, [P(0, H, base), P(W, H, base), P(W, H, base - 10), P(0, H, base - 10)], "#6e4c33");
  }

  for (const lv of levels) {
    const z = levelZ(lv);
    const well = stairwell(g, lv);
    // Floors (open above stairs coming up from below).
    if (scene.plain) drawPlainFloors(ctx, g, lv, rot, z, well);
    else
      for (let vy = 0; vy < H; vy++)
        for (let vx = 0; vx < W; vx++) {
          const [x, y] = worldTile(vx, vy, rot);
          if (well.has(tileId(x, y))) continue;
          const code = g.floor[lv][tileId(x, y)];
          if (code) drawFloorTile(ctx, code, vx, vy, z, x, y);
          else if (lv === 0) poly(ctx, diamond(vx, vy, z), (x + y) % 2 ? "#3e2c20" : "#3a291e", false);
        }
    if (lv > GROUND) {
      // The edge of an upper floor, where it stops.
      ctx.strokeStyle = OUTLINE;
      for (let vy = 0; vy < H; vy++)
        for (let vx = 0; vx < W; vx++) {
          const [x, y] = worldTile(vx, vy, rot);
          if (!g.floor[lv][tileId(x, y)] || well.has(tileId(x, y))) continue;
          const has = (dx: number, dy: number) => {
            if (vx + dx >= W || vy + dy >= H) return false;
            const [nx, ny] = worldTile(vx + dx, vy + dy, rot);
            return Boolean(g.floor[lv][tileId(nx, ny)]) && !well.has(tileId(nx, ny));
          };
          if (!has(0, 1)) poly(ctx, [P(vx, vy + 1, z), P(vx + 1, vy + 1, z), P(vx + 1, vy + 1, z - 2.5), P(vx, vy + 1, z - 2.5)], "#d8c8a8");
          if (!has(1, 0)) poly(ctx, [P(vx + 1, vy, z), P(vx + 1, vy + 1, z), P(vx + 1, vy + 1, z - 2.5), P(vx + 1, vy, z - 2.5)], "#b8a888");
        }
    }
    if (!levels.includes(lv - 1)) drawPit(ctx, scene, lv);
    // Rugs, under everything.
    for (const p of g.items) if (p.lv === lv && ITEM[p.item].layer === "rug") drawThing(ctx, p, rot);
    // Walls, things and heroes, back to front.
    const here = scene.walkers.filter((h) => h.lv === lv);
    const used = new Set([...(scene.busy?.keys() ?? []), ...(scene.off ?? []), ...here.flatMap((h) => h.on ?? [])]);
    // (and whoever is coming up the stairs, as far as they're above this floor)
    const rising = scene.walkers.filter((h) => h.climbs && h.lv === lv - 1);
    for (const d of withWalkers(withWalkers(cache(lv), here.filter((h) => !h.on), rot), rising, rot, true)) {
      if (d.p && used.has(d.p.uid)) drawUsed(ctx, d.p, rot, scene);
      else d.draw(ctx);
    }
  }
  for (const h of scene.walkers) if (h.emote || h.mine) drawOverhead(ctx, h, rot);

  drawOverlay(ctx, scene);
}

/** A level's floors in plain colours, a run of the same colour at a time. */
function drawPlainFloors(ctx: Ctx, g: Grid, lv: number, rot: Rot, z: number, well: Set<number>) {
  const [W, H] = viewSize(rot);
  for (let vy = 0; vy < H; vy++) {
    let start = 0;
    let run = "";
    const flush = (end: number) => {
      if (run) poly(ctx, [P(start, vy, z), P(end, vy, z), P(end, vy + 1, z), P(start, vy + 1, z)], run, false);
    };
    for (let vx = 0; vx <= W; vx++) {
      let color = "";
      if (vx < W) {
        const [x, y] = worldTile(vx, vy, rot);
        const code = well.has(tileId(x, y)) ? "" : g.floor[lv][tileId(x, y)];
        color = code ? floorColor(code) : lv === 0 ? "#3a291e" : "";
      }
      if (color !== run) {
        flush(vx);
        start = vx;
        run = color;
      }
    }
  }
}

function drawOverlay(ctx: Ctx, scene: Scene) {
  const { overlay: o, rot } = scene;
  const tileMark = (lv: number, x: number, y: number, fill: string | null, stroke: string) => {
    const [vx, vy] = toView(x, y, rot);
    const [ax, ay] = toView(x + 1, y + 1, rot);
    const pts = diamond(Math.min(vx, ax), Math.min(vy, ay), levelZ(lv) + 0.2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    poly(ctx, pts, fill ?? "rgba(0,0,0,0)", true);
  };
  const edgeMark = (lv: number, id: number, color: string, lineWidth: number) => {
    const at = edgeAt(id);
    const a = toView(at.x, at.y, rot);
    const b = at.e === "h" ? toView(at.x + 1, at.y, rot) : toView(at.x, at.y + 1, rot);
    const z = levelZ(lv);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    poly(ctx, [P(a[0], a[1], z), P(b[0], b[1], z), P(b[0], b[1], z + WALL_H), P(a[0], a[1], z + WALL_H)], color, false);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(...P(a[0], a[1], z));
    ctx.lineTo(...P(b[0], b[1], z));
    ctx.stroke();
  };
  if (o.hover) tileMark(o.hover.lv, o.hover.x, o.hover.y, null, "rgba(255,255,255,0.7)");
  if (o.tiles) for (const id of o.tiles.ids) tileMark(o.tiles.lv, id % LOT_W, Math.floor(id / LOT_W), o.tiles.color + "66", o.tiles.color);
  if (o.edges) for (const id of o.edges.ids) edgeMark(o.edges.lv, id, o.edges.color, 2);
  const mark = (p: PlacedItem, color: string) => {
    const def = ITEM[p.item];
    if (def.layer === "wall") {
      for (let i = 0; i < def.w; i++) edgeMark(p.lv, p.e === "v" ? vEdge(p.x, p.y + i) : hEdge(p.x + i, p.y), color, 2.4);
      return;
    }
    const { w, h } = footprint(def, p.r);
    for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) if (inLot(x, y)) tileMark(p.lv, x, y, null, color);
  };
  if (o.aim) mark(o.aim, "rgba(255,255,255,0.85)");
  if (o.selected) mark(o.selected, "#f2c94c");
  if (o.ghost) {
    const { p, ok } = o.ghost;
    if (ITEM[p.item].layer !== "wall") {
      ctx.globalAlpha = 0.72;
      drawThing(ctx, p, rot);
      ctx.globalAlpha = 1;
    }
    mark(p, ok ? "#4caf50" : "#d6453a");
  }
}

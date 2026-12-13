"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { LOT_H, LOT_W, type Lot } from "@/lib/adventure/home";
import { project, unproject } from "./lot/iso";
import { drawModel, modelTop as modelTopOf, ownStylesKey, shade } from "./lot/render";
import { CELL_TOP, GAP, PITCH_X, PITCH_Y, built, cellPicture, type CellArt, type CellPicture } from "./village-scene";

export type MapTile = { kind: "field"; index: number } | { kind: "plot"; index: number } | { kind: "wild"; row: number; col: number };

export interface MapCell {
  r: number;
  c: number;
  tile: MapTile;
  /** What stands on it (village-scene.ts). */
  art: CellArt;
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
  /** A building's emoji, shown over its roof. */
  emoji?: string;
  /** The colour of the ground round it (grass if not given): water round water, sand round dunes… */
  ground?: string;
  /** Its edges with land beside (1 north, 2 east, 4 south, 8 west), drawn in this colour (a beach, a seawall). */
  edge?: { mask: number; color: string };
  /** Water: no grid lines on it. */
  water?: boolean;
}

const sameTile = (a: MapTile | null, b: MapTile | undefined) =>
  Boolean(a && b) && a!.kind === b!.kind && (a!.kind === "wild" ? b!.kind === "wild" && a!.row === b!.row && a!.col === b!.col : a!.index === (b as { index: number }).index);

/** Land and water shown round the edge, past the map (it fades into the fog). */
const APRON = 2;
const BG = "#c3ccd0";
const GRASS = "#7fb35a";
const ROAD = "#bdb8ae";
const MIN_BUCKET = 1 / 32;
const MAX_BUCKET = 2;
const MAX_ZOOM = 1.6;
/** How many pixels of cached pictures to keep at most. */
const BUDGET = 24_000_000;

function mix(a: string, b: string, k: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}

/** A short fingerprint of some text. */
const hashText = (t: string) => [...t].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;

/** Where a cell's lot starts (view tiles). */
const origin = (r: number, c: number): [number, number] => [c * PITCH_X + GAP / 2, r * PITCH_Y + GAP / 2];

/** A cell's picture box relative to its corner on screen (before zoom). */
/** (Room round the lot for anything that reaches over the roads, like a bridge's deck.) */
const BOX = { x0: -LOT_H * 16 - 40, x1: LOT_W * 16 + 40, y0: -CELL_TOP * 2 - 8, y1: (LOT_W + LOT_H) * 8 + 30 };

interface Camera {
  cx: number;
  cy: number;
  zoom: number;
}

/** Every cell drawn: the village's (tappable) and the wild land round it. */
interface Spot extends MapCell {
  key: string;
  fade: number;
  apron: boolean;
}

const lotIds = new WeakMap<Lot, number>();
let nextLotId = 1;
function artKey(art: CellArt): string {
  switch (art.kind) {
    case "lot": {
      let id = lotIds.get(art.lot);
      if (!id) {
        id = nextLotId++;
        lotIds.set(art.lot, id);
      }
      return `L${id}`;
    }
    case "field":
      return `F${art.field}${art.level}:${art.seed}`;
    default:
      return `${art.kind}:${art.seed}`;
  }
}

/** Screen box (before zoom) of a rectangle of view tiles. */
function areaBounds(r0: number, c0: number, r1: number, c1: number, up: number) {
  const [x0, y0] = [c0 * PITCH_X, r0 * PITCH_Y];
  const [x1, y1] = [c1 * PITCH_X, r1 * PITCH_Y];
  return { x0: project(x0, y1, 0)[0], x1: project(x1, y0, 0)[0], y0: project(x0, y0, up)[1], y1: project(x1, y1, 0)[1] };
}

function fitTo(b: { x0: number; x1: number; y0: number; y1: number }, w: number, h: number): Camera {
  return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, zoom: Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0)) * 0.96 };
}

/**
 * The village map: every lot, field and bit of wild land at true scale, at
 * an angle, with roads between the plots and wild land past the edge. Drag
 * to look about, pinch or scroll (or the buttons) to zoom, tap a plot or a
 * field to choose it. Pictures of each cell are drawn once for each zoom and
 * kept, so moving about stays quick. Screen readers and keyboards get a list
 * of buttons instead.
 */
export function VillageMap({
  cells,
  rows,
  cols,
  open,
  selected,
  onSelect,
  focus = null,
  around,
}: {
  cells: MapCell[];
  rows: number;
  cols: number;
  /** The land open now (the rows and columns it spans, inclusive), to show with the button. */
  open: { r0: number; c0: number; r1: number; c1: number };
  selected: MapTile | null;
  onSelect: (tile: MapTile | null) => void;
  /** A colour group to pick out (the rest are dimmed). */
  focus?: string | null;
  /** What's past the edge of the map (wild land if not given). */
  around?: (r: number, c: number) => MapCell;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camera | null>(null);
  const camRef = useRef<Camera | null>(null);
  const [hover, setHover] = useState<MapTile | null>(null);
  const [roofs, setRoofs] = useState(true);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    camRef.current = cam;
  }, [cam]);

  // All the cells drawn, the village's and the wild land round it.
  const spots = useMemo(() => {
    const at = new Map(cells.map((c) => [`${c.r},${c.c}`, c]));
    const out: Spot[] = [];
    for (let r = -APRON; r < rows + APRON; r++)
      for (let c = -APRON; c < cols + APRON; c++) {
        const ring = Math.max(0, -r, -c, r - rows + 1, c - cols + 1);
        const cell = at.get(`${r},${c}`) ?? (ring > 0 && around ? around(r, c) : undefined);
        if (cell && ring === 0) out.push({ ...cell, key: `${artKey(cell.art)}|${cell.dark ?? 0}`, fade: 0, apron: false });
        else if (cell) {
          const fade = Math.min(0.85, ring * 0.36);
          out.push({ ...cell, r, c, key: `${artKey(cell.art)}|f${ring}`, fade, apron: true });
        } else {
          const seed = Math.abs((r + 50) * 7919 + (c + 50) * 104729) % 100000;
          const art: CellArt = { kind: "wild", seed };
          out.push({ r, c, tile: { kind: "wild", row: r, col: c }, art, label: "Wild land", key: `${artKey(art)}|f${ring}`, fade: Math.min(0.85, ring * 0.32), apron: true });
        }
      }
    return out.sort((a, b) => a.r + a.c - (b.r + b.c) || a.c - b.c);
  }, [cells, rows, cols, around]);
  const spotsRef = useRef(spots);
  useEffect(() => {
    spotsRef.current = spots;
  }, [spots]);

  const world = useMemo(() => areaBounds(-APRON, -APRON, rows + APRON, cols + APRON, CELL_TOP * 0.4), [rows, cols]);
  const minZoom = size.w ? fitTo(world, size.w, size.h).zoom * 0.9 : 0.01;

  // Size the canvas to its box.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = Math.round(Math.min(Math.max(280, w * 0.72), window.innerHeight * 0.62));
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // At first, show the plots (the village itself); the button shows all the land that's open.
  const fitHere = () => fitTo(areaBounds(open.r0 - 0.15, open.c0 - 0.15, open.r1 + 1.15, open.c1 + 1.15, 40), size.w, size.h);
  const plots = cells.filter((c) => c.tile.kind === "plot" && !c.locked);
  const home = plots.length ? { r0: Math.min(...plots.map((c) => c.r)), c0: Math.min(...plots.map((c) => c.c)), r1: Math.max(...plots.map((c) => c.r)) + 1, c1: Math.max(...plots.map((c) => c.c)) + 1 } : { r0: open.r0, c0: open.c0, r1: open.r1 + 1, c1: open.c1 + 1 };
  const fitHome = () => fitTo(areaBounds(home.r0 - 0.1, home.c0 - 0.1, home.r1 + 0.1, home.c1 + 0.1, 50), size.w, size.h);
  const [fitFor, setFitFor] = useState("");
  const fitKey = `${size.w}x${size.h}:${open.r0},${open.c0},${open.r1},${open.c1}`;
  if (size.w > 0 && fitFor !== fitKey) {
    setFitFor(fitKey);
    setCam(fitHome());
  }

  const clamp = (c: Camera): Camera => {
    const zoom = Math.max(minZoom, Math.min(MAX_ZOOM, c.zoom));
    return { zoom, cx: Math.max(world.x0, Math.min(world.x1, c.cx)), cy: Math.max(world.y0, Math.min(world.y1, c.cy)) };
  };

  // --- Pictures of cells, kept for each zoom (a bucket: a power of two) --------------------------

  const pictures = useRef(new Map<string, CellPicture>());
  const bitmaps = useRef(new Map<string, { canvas: HTMLCanvasElement; used: number; px: number }>());
  const pixels = useRef(0);
  const queue = useRef<{ spot: Spot; bucket: number }[]>([]);

  // Throw away pictures drawn with or without roofs when that changes.
  // Pictures are kept for a look: roofs on or off, and the village's own patterns as they are now.
  const patterns = ownStylesKey();
  const roofsKey = `${roofs ? "R" : "N"}${patterns ? hashText(patterns) : ""}`;
  useEffect(() => {
    for (const [, b] of bitmaps.current) b.canvas.width = 0;
    bitmaps.current.clear();
    pixels.current = 0;
    pictures.current.clear();
  }, [roofsKey]);

  const pictureOf = (spot: Spot): CellPicture => {
    const k = `${artKey(spot.art)}${roofsKey}`;
    let p = pictures.current.get(k);
    if (!p) {
      p = cellPicture(spot.art, roofs);
      pictures.current.set(k, p);
      if (pictures.current.size > 400) pictures.current.delete(pictures.current.keys().next().value!);
    }
    return p;
  };

  const render = (spot: Spot, bucket: number) => {
    const w = Math.max(1, Math.ceil((BOX.x1 - BOX.x0) * bucket));
    const h = Math.max(1, Math.ceil((BOX.y1 - BOX.y0) * bucket));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(bucket, 0, 0, bucket, -BOX.x0 * bucket, -BOX.y0 * bucket);
    pictureOf(spot).draw(ctx, bucket <= 0.25);
    // Land not yet open, in the dark; wild land past the edge fading away.
    const veil = spot.apron ? (spot.fade > 0 ? `rgba(195,204,208,${spot.fade})` : null) : spot.dark === 1 ? "rgba(10,20,10,0.32)" : spot.dark ? "rgba(5,10,15,0.55)" : null;
    if (veil) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
    }
    const key = `${spot.key}${roofsKey}@${bucket}`;
    bitmaps.current.set(key, { canvas: c, used: performance.now(), px: w * h });
    pixels.current += w * h;
    // Keep within the budget: drop the least recently used.
    if (pixels.current > BUDGET) {
      const list = [...bitmaps.current.entries()].sort((a, b) => a[1].used - b[1].used);
      for (const [k, b] of list) {
        if (pixels.current <= BUDGET * 0.8) break;
        if (k === key) continue;
        b.canvas.width = 0;
        bitmaps.current.delete(k);
        pixels.current -= b.px;
      }
    }
  };

  // Draw the map (and keep drawing pictures that aren't ready yet, a few a frame).
  useEffect(() => {
    const el = canvas.current;
    if (!el || !cam || size.w === 0) return;
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== Math.round(size.w * dpr)) el.width = Math.round(size.w * dpr);
    if (el.height !== Math.round(size.h * dpr)) el.height = Math.round(size.h * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const bucket = Math.min(MAX_BUCKET, Math.max(MIN_BUCKET, 2 ** Math.ceil(Math.log2(cam.zoom * dpr))));
    const view = { x0: cam.cx - size.w / 2 / cam.zoom, x1: cam.cx + size.w / 2 / cam.zoom, y0: cam.cy - size.h / 2 / cam.zoom, y1: cam.cy + size.h / 2 / cam.zoom };
    const list = spotsRef.current;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (size.w / 2 - cam.cx * cam.zoom), dpr * (size.h / 2 - cam.cy * cam.zoom));
    const quadAt = (x0: number, y0: number, x1: number, y1: number, fill: string) => {
      const pts = [project(x0, y0, 0), project(x1, y0, 0), project(x1, y1, 0), project(x0, y1, 0)];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    // The ground between the cells (fading into the fog past the edge), beaches and seawalls along the shore, and roads round the plots.
    const h = GAP / 2;
    for (const s of list) {
      const [ox, oy] = origin(s.r, s.c);
      const g = s.ground ?? GRASS;
      quadAt(ox - h, oy - h, ox + LOT_W + h, oy + LOT_H + h, s.apron ? mix(g, BG, s.fade) : s.locked ? shade(g, -0.25 * (s.dark ?? 1)) : g);
      if (s.edge) {
        const e = s.apron ? mix(s.edge.color, BG, s.fade) : s.edge.color;
        if (s.edge.mask & 1) quadAt(ox - h, oy - h, ox + LOT_W + h, oy, e);
        if (s.edge.mask & 2) quadAt(ox + LOT_W, oy - h, ox + LOT_W + h, oy + LOT_H + h, e);
        if (s.edge.mask & 4) quadAt(ox - h, oy + LOT_H, ox + LOT_W + h, oy + LOT_H + h, e);
        if (s.edge.mask & 8) quadAt(ox - h, oy - h, ox, oy + LOT_H + h, e);
      }
    }
    for (const s of list) {
      if (s.tile.kind !== "plot" || s.locked) continue;
      const [ox, oy] = origin(s.r, s.c);
      quadAt(ox - GAP / 2, oy - GAP / 2, ox + LOT_W + GAP / 2, oy + LOT_H + GAP / 2, ROAD);
    }
    // The grid, on the land (not over the water).
    ctx.strokeStyle = "rgba(40,50,30,0.16)";
    ctx.lineWidth = 1 / cam.zoom;
    ctx.beginPath();
    for (const s of list) {
      if (s.water || s.apron) continue;
      const pts = [project(s.c * PITCH_X, s.r * PITCH_Y, 0), project((s.c + 1) * PITCH_X, s.r * PITCH_Y, 0), project((s.c + 1) * PITCH_X, (s.r + 1) * PITCH_Y, 0), project(s.c * PITCH_X, (s.r + 1) * PITCH_Y, 0)];
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const q of [...pts.slice(1), pts[0]]) ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();

    // Each cell's picture, back to front (the best one ready, while the right one is drawn).
    const wanted: { spot: Spot; bucket: number }[] = [];
    const now = performance.now();
    for (const s of list) {
      const [ox, oy] = origin(s.r, s.c);
      const [sx, sy] = project(ox, oy, 0);
      if (sx + BOX.x1 < view.x0 || sx + BOX.x0 > view.x1 || sy + BOX.y1 < view.y0 || sy + BOX.y0 > view.y1) continue;
      const exact = bitmaps.current.get(`${s.key}${roofsKey}@${bucket}`);
      let pic = exact;
      if (!pic) {
        wanted.push({ spot: s, bucket });
        for (let b = MAX_BUCKET; b >= MIN_BUCKET && !pic; b /= 2) pic = bitmaps.current.get(`${s.key}${roofsKey}@${b}`);
      }
      if (!pic) continue;
      pic.used = now;
      ctx.globalAlpha = focus && !s.apron && s.group !== focus ? 0.35 : 1;
      ctx.drawImage(pic.canvas, sx + BOX.x0, sy + BOX.y0, BOX.x1 - BOX.x0, BOX.y1 - BOX.y0);
      ctx.globalAlpha = 1;
    }

    // Each plot's and field's colour, as a band round its edge.
    const ring = (s: Spot, inset: number, color: string, width: number) => {
      const [ox, oy] = origin(s.r, s.c);
      const pts = [project(ox + inset, oy + inset, 0), project(ox + LOT_W - inset, oy + inset, 0), project(ox + LOT_W - inset, oy + LOT_H - inset, 0), project(ox + inset, oy + LOT_H - inset, 0)];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width / cam.zoom;
      ctx.stroke();
    };
    for (const s of list) {
      if (!s.color || s.locked) continue;
      ctx.globalAlpha = focus && s.group !== focus ? 0.25 : 0.9;
      ring(s, 0.2, s.color, Math.max(2, Math.min(5, cam.zoom * 16)));
      ctx.globalAlpha = 1;
    }
    const hov = hover && list.find((s) => !s.apron && sameTile(hover, s.tile));
    if (hov) ring(hov, 0.05, "rgba(255,255,255,0.7)", 2);
    const sel = selected && list.find((s) => !s.apron && sameTile(selected, s.tile));
    if (sel) {
      ring(sel, 0.05, "rgba(0,0,0,0.6)", 4.5);
      ring(sel, 0.05, "#ffffff", 2.5);
    }

    // Labels, bubbles and the marker: the same size whatever the zoom.
    const toCanvas = (vx: number, vy: number, z: number): [number, number] => {
      const [x, y] = project(vx, vy, z);
      return [(x - cam.cx) * cam.zoom + size.w / 2, (y - cam.cy) * cam.zoom + size.h / 2];
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Buildings' labels only once lots are big enough for them not to pile up.
    const roomy = (LOT_W + LOT_H) * 16 * cam.zoom > 52;
    for (const s of list) {
      if (s.apron || (!s.bubble && !(s.emoji && roomy))) continue;
      const [ox, oy] = origin(s.r, s.c);
      const peak = s.emoji ? pictureOf(s).peak : null;
      const [x, y] = peak ? toCanvas(ox + peak.x, oy + peak.y, peak.z) : toCanvas(ox + LOT_W / 2, oy + LOT_H / 2, 16);
      if (x < -20 || y < -20 || x > size.w + 20 || y > size.h + 20) continue;
      const text = s.bubble ?? s.emoji!;
      const r = s.bubble ? 11 : 9;
      ctx.globalAlpha = focus && s.group !== focus ? 0.35 : s.locked ? 0.5 : 1;
      ctx.fillStyle = s.bubble ? (s.full ? "#fff7d6" : "rgba(255,255,255,0.92)") : "rgba(255,255,255,0.85)";
      ctx.strokeStyle = s.full ? "#c08a1a" : "rgba(0,0,0,0.55)";
      ctx.lineWidth = s.full ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(x - r, y - r, r * 2, r * 2 - 1, 5);
      if (s.bubble) {
        ctx.moveTo(x - 3, y + r - 1);
        ctx.lineTo(x, y + r + 4);
        ctx.lineTo(x + 3, y + r - 1);
      }
      ctx.fill();
      ctx.stroke();
      ctx.font = `${s.bubble ? 13 : 11}px sans-serif`;
      ctx.fillStyle = "#000";
      ctx.fillText(text, x, y);
      ctx.globalAlpha = 1;
    }
    if (sel) {
      const [ox, oy] = origin(sel.r, sel.c);
      const peak = sel.emoji ? pictureOf(sel).peak : null;
      const [x, y0] = peak ? toCanvas(ox + peak.x, oy + peak.y, peak.z) : toCanvas(ox + LOT_W / 2, oy + LOT_H / 2, 16);
      const y = y0 - (sel.emoji || sel.bubble ? 16 : 0);
      ctx.beginPath();
      ctx.moveTo(x - 7, y - 11);
      ctx.lineTo(x + 7, y - 11);
      ctx.lineTo(x, y - 1);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
    }

    // Draw what's missing, nearest the middle first, a little at a time.
    wanted.sort((a, b) => {
      const d = (s: Spot) => {
        const [ox, oy] = origin(s.r, s.c);
        const [x, y] = project(ox + LOT_W / 2, oy + LOT_H / 2, 0);
        return Math.hypot(x - cam.cx, y - cam.cy);
      };
      return d(a.spot) - d(b.spot);
    });
    queue.current = wanted;
    if (wanted.length === 0) return;
    const raf = requestAnimationFrame(() => {
      const start = performance.now();
      while (queue.current.length && performance.now() - start < 14) {
        const job = queue.current.shift()!;
        render(job.spot, job.bucket);
      }
      setFrame((f) => f + 1);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam, size, spots, selected, hover, focus, roofsKey, frame]);

  // --- Pointers ---------------------------------------------------------------------------------

  /** The village's cell under a point (a building's walls and roof count as its own). */
  const tileAt = (px: number, py: number): MapTile | null => {
    const c = camRef.current;
    if (!c) return null;
    const sx = (px - size.w / 2) / c.zoom + c.cx;
    const sy = (py - size.h / 2) / c.zoom + c.cy;
    const byPlace = new Map(spotsRef.current.filter((s) => !s.apron).map((s) => [`${s.r},${s.c}`, s]));
    for (const z of [60, 44, 30, 16, 0]) {
      const [vx, vy] = unproject(sx, sy, z);
      const cc = Math.floor(vx / PITCH_X);
      const rr = Math.floor(vy / PITCH_Y);
      const lx = vx - cc * PITCH_X - GAP / 2;
      const ly = vy - rr * PITCH_Y - GAP / 2;
      if (lx < 0 || ly < 0 || lx >= LOT_W || ly >= LOT_H) continue;
      const s = byPlace.get(`${rr},${cc}`);
      if (!s) continue;
      if (z === 0 || (s.art.kind === "lot" && built(pictureOf(s).grid, Math.floor(lx), Math.floor(ly)))) return s.tile;
    }
    return null;
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ kind: "tap"; x: number; y: number; cam: Camera; moved: boolean } | { kind: "pinch"; dist: number; mid: { x: number; y: number }; cam: Camera } | { kind: "pan"; x: number; y: number; cam: Camera } | null>(null);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const zoomAt = (c: Camera, factor: number, px: number, py: number): Camera => {
    const zoom = Math.max(minZoom, Math.min(MAX_ZOOM, c.zoom * factor));
    const sx = (px - size.w / 2) / c.zoom + c.cx;
    const sy = (py - size.h / 2) / c.zoom + c.cy;
    return clamp({ zoom, cx: sx - (px - size.w / 2) / zoom, cy: sy - (py - size.h / 2) / zoom });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!camRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: camRef.current };
    } else if (pointers.current.size === 1) gesture.current = { kind: "tap", x: p.x, y: p.y, cam: camRef.current, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) {
      if (e.pointerType === "mouse") {
        const t = tileAt(p.x, p.y);
        if (!(t === hover || (t && sameTile(hover, t)))) setHover(t);
      }
      return;
    }
    if (g.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const zoomed = zoomAt(g.cam, Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, g.dist), g.mid.x, g.mid.y);
      setCam(clamp({ ...zoomed, cx: zoomed.cx - (mid.x - g.mid.x) / zoomed.zoom, cy: zoomed.cy - (mid.y - g.mid.y) / zoomed.zoom }));
    } else if (g.kind === "pan" || (g.kind === "tap" && (g.moved || Math.hypot(p.x - g.x, p.y - g.y) > 6))) {
      if (g.kind === "tap") g.moved = true;
      setCam(clamp({ ...g.cam, cx: g.cam.cx - (p.x - g.x) / g.cam.zoom, cy: g.cam.cy - (p.y - g.y) / g.cam.zoom }));
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.kind === "tap" && !g.moved) {
      const t = tileAt(p.x, p.y);
      onSelect(t && !sameTile(selected, t) ? t : null);
    }
    if (pointers.current.size === 0) gesture.current = null;
    else if (g?.kind === "pinch") {
      const [rest] = [...pointers.current.values()];
      gesture.current = { kind: "pan", x: rest.x, y: rest.y, cam: camRef.current! };
    }
  };
  const onPointerCancel = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
  };

  // The mouse wheel zooms.
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheelRef.current = (e: WheelEvent) => {
      const c = camRef.current;
      const el = canvas.current;
      if (!c || !el) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setCam(zoomAt(c, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top));
    };
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => wheelRef.current(e);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const zoomBy = (f: number) => cam && setCam(zoomAt(cam, f, size.w / 2, size.h / 2));
  /** Bring a cell to the middle (for choosing from the list, with a keyboard or a screen reader). */
  const centerOn = (cell: MapCell) => {
    const [ox, oy] = origin(cell.r, cell.c);
    const [x, y] = project(ox + LOT_W / 2, oy + LOT_H / 2, 10);
    setCam((c) => clamp({ cx: x, cy: y, zoom: Math.max(c?.zoom ?? 0.2, 0.2) }));
  };
  const tappable = cells.filter((c) => c.tile.kind !== "wild" || c.locked);

  return (
    <div ref={wrap} className="relative w-full select-none overflow-hidden border-4 border-black" style={{ height: size.h || 300, background: BG }}>
      <canvas
        ref={canvas}
        className="block cursor-pointer"
        style={{ width: size.w, height: size.h, touchAction: "none" }}
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="absolute right-1 top-1 flex flex-col gap-1">
        {(
          [
            ["＋", "Zoom in", () => zoomBy(1.4)],
            ["−", "Zoom out", () => zoomBy(1 / 1.4)],
            ["⌂", "Show the village", () => setCam(fitHome())],
            ["⤢", "Show all the land", () => setCam(fitHere())],
          ] as [string, string, () => void][]
        ).map(([text, title, act]) => (
          <button key={title} type="button" title={title} aria-label={title} onClick={act} className="h-8 w-8 border-2 border-black bg-panel text-[18px] leading-none text-ink hover:bg-panel-2">
            {text}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={roofs}
        onClick={() => setRoofs((v) => !v)}
        title={roofs ? "Take the roofs off to see inside" : "Put the roofs back on"}
        className={`absolute left-1 top-1 border-2 border-black px-2 py-0.5 text-[14px] ${roofs ? "bg-panel text-ink" : "bg-panel-3 text-ink"}`}
      >
        {roofs ? "🏠 Roofs on" : "🪟 Roofs off"}
      </button>
      <p className="pointer-events-none absolute bottom-1 left-1 bg-panel/80 px-1 text-[12px] text-ink-faint">Drag to look about · pinch, scroll or ＋/− to zoom</p>
      <ul className="sr-only" aria-label="Fields and village">
        {tappable.map((cell) => (
          <li key={`${cell.r}-${cell.c}`}>
            <button
              type="button"
              aria-pressed={sameTile(selected, cell.tile)}
              onClick={() => {
                if (!sameTile(selected, cell.tile)) centerOn(cell);
                onSelect(sameTile(selected, cell.tile) ? null : cell.tile);
              }}
            >
              {cell.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// --- A single building's or field's picture (for the sheets under the map) ---------------------

/** A map tile in the little pictures is two view tiles across. */
const T = 2;
const SLAB = 7;

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const pts = [project(x, y, 0), project(x + w, y, 0), project(x + w, y + w, 0), project(x, y + w, 0)];
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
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
    const top = Math.max(12, modelTopOf(src) + 2);
    const x0 = -T * 16 - 2;
    const x1 = T * 16 + 2;
    const y0 = -top * 2;
    const y1 = T * 16 + SLAB * 0.6 * 2 + 2;
    const scale = (size * dpr) / Math.max(x1 - x0, y1 - y0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.setTransform(scale, 0, 0, scale, (size * dpr - (x1 - x0) * scale) / 2 - x0 * scale, (size * dpr - (y1 - y0) * scale) / 2 - y0 * scale);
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

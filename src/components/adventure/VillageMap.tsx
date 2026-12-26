"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { LOT_H, LOT_W, type Lot } from "@/lib/adventure/home";
import { MAP_H, MAP_W, VILLAGE, groundZ } from "@/lib/adventure/sf";
import { project, unproject } from "./lot/iso";
import { drawModel, modelTop as modelTopOf, ownStylesKey, shade } from "./lot/render";
import { PEOPLE_ZOOM, type StreetGame, type StreetHud as Hud } from "./street-game";
import { useFullWindow } from "./useFullWindow";
import { useNoteOnLeaving, useRecalled } from "@/lib/remember";
import { MovesPanel } from "./MovesMenu";
import { PictureButtons, WalkStick, useTouch, useWalkKeys } from "./WalkControls";
import { CELL_TOP, GAP, PITCH_X, PITCH_Y, built, cellPicture, type CellArt, type CellPicture } from "./village-scene";
import { buildingsNear, groundSettled, loadGround, lotAt, lotById, onCityData } from "./city/data";
import { LAND_BOX, MAP_BOX, MAX_LEVEL, MIN_LEVEL, TILE, WATER, drawTile, groundUnder, onBuilding, tileBounds, tileReady, type Piece } from "./city/render";

/** What can be tapped: a plot or a field of the village, land it hasn't grown into yet, or a point of the city round it (metres), with the real lot there (its block and lot number), if any. */
export type MapTile = { kind: "field"; index: number } | { kind: "plot"; index: number } | { kind: "wild"; row: number; col: number } | { kind: "city"; x: number; y: number; lot?: string };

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
  /** The colour of the ground round it (grass if not given). */
  ground?: string;
}

export const sameTile = (a: MapTile | null, b: MapTile | null | undefined): boolean => {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "wild") return b.kind === "wild" && a.row === b.row && a.col === b.col;
  if (a.kind === "city") return b.kind === "city" && a.x === b.x && a.y === b.y;
  return a.index === (b as { index: number }).index;
};

const GRASS = "#7fb35a";
const ROAD = "#bdb8ae";
const MAX_ZOOM = 9;
/** How close the map is when you walk about. */
const WALK_ZOOM = 1.7;
/** The lots in front of people are kept in squares this size (map units before zoom), drawn at twice that (more, seen close). */
const PATCH = 128;
const KEEP_PATCHES = 96;
/** How many tiles of the map to keep (each a TILE × TILE canvas). */
const KEEP = 56;
/** How long a frame may spend drawing tiles (ms). */
const BUDGET = 11;

/** The time now (ms), for keeping each frame's work short. */
const clock = () => performance.now();

/** A short fingerprint of some text. */
const hashText = (t: string) => [...t].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;

/** Where a cell's lot starts (view tiles, from the village's corner). */
const origin = (r: number, c: number): [number, number] => [c * PITCH_X + GAP / 2, r * PITCH_Y + GAP / 2];

/** The village's corner on screen (zoom 1): its lots are drawn from here, on its flat ground. */
const VO = project(VILLAGE.x, VILLAGE.y, VILLAGE.z);

/** A cell's picture box relative to its lot's corner on screen (before zoom), with room round the lot. */
const BOX = { x0: -LOT_H * 16 - 40, x1: LOT_W * 16 + 40, y0: -CELL_TOP * 2 - 8, y1: (LOT_W + LOT_H) * 8 + 30 };

interface Camera {
  cx: number;
  cy: number;
  zoom: number;
}

interface Spot extends MapCell {
  key: string;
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

/** Screen box (before zoom) of a rectangle of the village's cells. */
function areaBounds(r0: number, c0: number, r1: number, c1: number, up: number) {
  const [x0, y0] = [c0 * PITCH_X, r0 * PITCH_Y];
  const [x1, y1] = [c1 * PITCH_X, r1 * PITCH_Y];
  return { x0: VO[0] + project(x0, y1, 0)[0], x1: VO[0] + project(x1, y0, 0)[0], y0: VO[1] + project(x0, y0, up)[1], y1: VO[1] + project(x1, y1, 0)[1] };
}

const readCamera = (saved: unknown): Camera | undefined => {
  const c = saved as Camera;
  return [c?.cx, c?.cy, c?.zoom].every(Number.isFinite) && c.zoom > 0 ? c : undefined;
};
function fitTo(b: { x0: number; x1: number; y0: number; y1: number }, w: number, h: number): Camera {
  return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, zoom: Math.min(w / (b.x1 - b.x0), h / (b.y1 - b.y0)) * 0.96 };
}

/** A canvas for drawing a lot on its own before it goes on a tile (to darken it or fade it). */
let scratch: HTMLCanvasElement | null = null;

interface Kept {
  canvas: HTMLCanvasElement;
  /** The last frame it was shown in. */
  used: number;
  /** The look of the village it was drawn with (null: the village isn't in it). */
  vkey: string | null;
}

interface Job {
  key: string;
  canvas: HTMLCanvasElement;
  steps: Generator<void, void, void>;
  vkey: string | null;
}

const tileKey = (level: number, tx: number, ty: number) => `${level}/${tx}/${ty}`;

/**
 * The village map: San Francisco, every street of it, with the village in
 * the Mission, its lots, fields and buildings at true scale, at an angle.
 * Drag to look about, pinch or scroll (or the buttons) to zoom, tap a plot
 * or a field to choose it, or anywhere in the city to see what's there.
 *
 * The map is drawn in tiles, a set for each zoom, and kept; tiles still
 * being drawn show the nearest zoom's tiles in their place, and tiles on
 * screen are never thrown away, so zooming never blanks the map. Screen
 * readers and keyboards get a list of buttons instead.
 */
export function VillageMap({
  cells,
  open,
  selected,
  onSelect,
  focus = null,
  pins = [],
  street,
  startFull = false,
  onFull,
}: {
  cells: MapCell[];
  /** The land open now (the rows and columns it spans, inclusive). */
  open: { r0: number; c0: number; r1: number; c1: number };
  selected: MapTile | null;
  onSelect: (tile: MapTile | null) => void;
  /** A colour group to pick out (the rest are dimmed). */
  focus?: string | null;
  /** Points of the city to mark with a gold house (homes the two of them own). */
  pins?: { x: number; y: number }[];
  /** The people about, and your hero to walk. */
  street: StreetGame;
  /** Full screen from the start (coming out of a building that was), and hearing when that changes. */
  startFull?: boolean;
  onFull?: (full: boolean) => void;
}) {
  const { box: wrap, full, toggle: toggleFull } = useFullWindow<HTMLDivElement>(startFull, onFull);
  const hud = useSyncExternalStore(street.subscribe, street.snapshot, street.snapshot);
  const touch = useTouch();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camera | null>(null);
  const camRef = useRef<Camera | null>(null);
  const [hover, setHover] = useState<MapTile | null>(null);
  const [roofs, setRoofs] = useState(true);
  useEffect(() => {
    camRef.current = cam;
  }, [cam]);
  // The real city loads in pieces: the ground first, then each square of lots and buildings as the map needs it; draw again as each arrives.
  const [dataTick, setDataTick] = useState(0);
  useEffect(() => {
    void loadGround();
    return onCityData(() => setDataTick((n) => n + 1));
  }, []);

  const spots = useMemo(() => cells.map((c): Spot => ({ ...c, key: `${artKey(c.art)}|${c.dark ?? 0}` })), [cells]);
  const spotsRef = useRef(spots);
  const pinsRef = useRef(pins);
  useEffect(() => {
    pinsRef.current = pins;
  }, [pins]);
  useEffect(() => {
    spotsRef.current = spots;
  }, [spots]);

  const minZoom = size.w ? fitTo(LAND_BOX, size.w, size.h).zoom * 0.85 : 0.0005;

  // Size the canvas to its box.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      // (taller on a phone while you walk, for the stick and the buttons)
      const h = full ? window.innerHeight : Math.round(Math.min(Math.max(280, w * (hud.walking && w < 520 ? 1.2 : 0.72)), window.innerHeight * 0.62));
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [wrap, full, hud.walking]);

  const clamp = (c: Camera): Camera => {
    const zoom = Math.max(minZoom, Math.min(MAX_ZOOM, c.zoom));
    return { zoom, cx: Math.max(Math.max(MAP_BOX.x0, LAND_BOX.x0), Math.min(Math.min(MAP_BOX.x1, LAND_BOX.x1), c.cx)), cy: Math.max(LAND_BOX.y0, Math.min(LAND_BOX.y1, c.cy)) };
  };

  // At first, show the plots (the village itself); a button shows the whole city.
  const plots = cells.filter((c) => c.tile.kind === "plot" && !c.locked);
  const home = plots.length ? { r0: Math.min(...plots.map((c) => c.r)), c0: Math.min(...plots.map((c) => c.c)), r1: Math.max(...plots.map((c) => c.r)) + 1, c1: Math.max(...plots.map((c) => c.c)) + 1 } : { r0: open.r0, c0: open.c0, r1: open.r1 + 1, c1: open.c1 + 1 };
  const fitHome = () => fitTo(areaBounds(home.r0 - 0.1, home.c0 - 0.1, home.r1 + 0.1, home.c1 + 0.1, 50), size.w, size.h);
  const fitCity = () => fitTo(LAND_BOX, size.w, size.h);
  const [fitFor, setFitFor] = useState("");
  const before = useRecalled("village.camera", readCamera);
  useNoteOnLeaving("village.camera", () => camRef.current);
  const fitKey = `${size.w}x${size.h}:${open.r0},${open.c0},${open.r1},${open.c1}`;
  if (size.w > 0 && fitFor !== fitKey) {
    setFitFor(fitKey);
    // (walking, the camera's with your hero)
    // (at first, after a refresh, where it was)
    if (!fitFor && before) setCam(clamp(before));
    else if (!hud.walking || !cam) setCam(fitHome());
  }

  // --- The village's lots, drawn on the map's tiles --------------------------------------------------

  const pictures = useRef(new Map<string, CellPicture>());
  // Pictures are kept for a look: roofs on or off, and the village's own patterns as they are now.
  const patterns = ownStylesKey();
  const roofsKey = `${roofs ? "R" : "N"}${patterns ? hashText(patterns) : ""}`;
  useEffect(() => {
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

  /** The village as it looks now (when it changes, the tiles with it in are drawn again). */
  const vkey = useMemo(() => String(hashText(`${spots.map((s) => s.key).join(",")}${roofsKey}${focus ?? ""}`)), [spots, roofsKey, focus]);

  // Each lot of the village, drawn in its turn among the city's blocks.
  const pieces = useMemo((): Piece[] => {
    return spots.map((s) => {
      const [ox, oy] = origin(s.r, s.c);
      const [px, py] = project(ox, oy, 0);
      const X = VO[0] + px;
      const Y = VO[1] + py;
      return {
        front: VILLAGE.x + (s.c + 1) * PITCH_X + VILLAGE.y + (s.r + 1) * PITCH_Y,
        x0: X + BOX.x0 - 80,
        x1: X + BOX.x1 + 80,
        y0: Y + BOX.y0,
        y1: Y + BOX.y1 + 40,
        draw: (c, level) => drawLot(c, level, s),
      };
    });
    // The pictures go with the look (roofsKey).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spots, roofsKey, focus]);
  const villageBox = useMemo(() => ({ x0: Math.min(...pieces.map((p) => p.x0)), x1: Math.max(...pieces.map((p) => p.x1)), y0: Math.min(...pieces.map((p) => p.y0)), y1: Math.max(...pieces.map((p) => p.y1)) }), [pieces]);

  // --- The people about ------------------------------------------------------------------------------

  const patches = useRef(new Map<string, HTMLCanvasElement>());
  useEffect(() => {
    const kept = patches.current;
    return () => kept.clear();
  }, [vkey]);
  /** How long this frame may still spend on patches. */
  const patchTime = useRef(0);
  /** Part of a lot's picture on its own (a PATCH square of it), for what's in front of people. */
  const patchOf = (s: Spot, px: number, py: number, fine: number): HTMLCanvasElement | null => {
    const key = `${s.r},${s.c}|${px},${py}|${fine}`;
    const kept = patches.current.get(key);
    if (kept) {
      patches.current.delete(key);
      patches.current.set(key, kept);
      return kept;
    }
    if (patchTime.current <= 0) return null;
    const start = clock();
    const el = document.createElement("canvas");
    el.width = PATCH * fine;
    el.height = PATCH * fine;
    const c = el.getContext("2d");
    if (!c) return null;
    const [lx, ly] = project(...origin(s.r, s.c), 0);
    c.setTransform(fine, 0, 0, fine, fine * (lx - px * PATCH), fine * (ly - py * PATCH));
    pictureOf(s).draw(c, false);
    // (fewer of the fine ones: they're nine times the size, and fewer are in sight)
    while (patches.current.size >= (fine > 2 ? KEEP_PATCHES / 6 : KEEP_PATCHES)) patches.current.delete(patches.current.keys().next().value!);
    patches.current.set(key, el);
    patchTime.current -= clock() - start;
    return el;
  };
  /** Put the lots in front of someone (at a point of the village, in tiles) over a canvas showing `box` of the map. */
  const cover = (c: CanvasRenderingContext2D, at: { x: number; y: number }, box: { x0: number; y0: number; x1: number; y1: number }, k: number): boolean => {
    let any = false;
    const [b0, b1, b2, b3] = [box.x0 - VO[0], box.y0 - VO[1], box.x1 - VO[0], box.y1 - VO[1]];
    for (const s of spotsRef.current) {
      const [ox, oy] = origin(s.r, s.c);
      // only the lots next to them, on the near side
      if (ox > at.x + PITCH_X || oy > at.y + PITCH_Y || ox + LOT_W < at.x || oy + LOT_H < at.y || (ox < at.x && oy < at.y)) continue;
      const [lx, ly] = project(ox, oy, 0);
      if (lx + BOX.x1 < b0 || lx + BOX.x0 > b2 || ly + BOX.y1 < b1 || ly + BOX.y0 > b3) continue;
      for (let py = Math.floor(b1 / PATCH); py <= Math.floor(b3 / PATCH); py++)
        for (let px = Math.floor(b0 / PATCH); px <= Math.floor(b2 / PATCH); px++) {
          const p = patchOf(s, px, py, k > 3.4 ? 6 : 2);
          if (!p) continue;
          any = true;
          c.drawImage(p, (px * PATCH - b0) * k, (py * PATCH - b1) * k, PATCH * k, PATCH * k);
        }
    }
    return any;
  };

  /** One lot: its ground and the road round it, its picture (darkened if it's not open yet, faded if another group is picked out). */
  function drawLot(c: CanvasRenderingContext2D, level: number, s: Spot) {
    const s1 = 2 ** level;
    const [ox, oy] = origin(s.r, s.c);
    const h = GAP / 2;
    const quad = (x0: number, y0: number, x1: number, y1: number) => {
      const pts = [project(x0, y0, 0), project(x1, y0, 0), project(x1, y1, 0), project(x0, y1, 0)];
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
      c.closePath();
    };
    c.save();
    c.translate(VO[0], VO[1]);
    const g = s.ground ?? GRASS;
    quad(ox - h, oy - h, ox + LOT_W + h, oy + LOT_H + h);
    c.fillStyle = s.tile.kind === "plot" && !s.locked ? ROAD : s.locked ? shade(g, -0.25 * (s.dark ?? 1)) : g;
    c.fill();
    c.strokeStyle = "rgba(40,50,30,0.16)";
    c.lineWidth = 1 / s1;
    quad(ox - h, oy - h, ox + LOT_W + h, oy + LOT_H + h);
    c.stroke();
    const [px, py] = project(ox, oy, 0);
    c.translate(px, py);
    const plain = level <= -2;
    const veil = s.dark === 1 ? "rgba(10,20,10,0.32)" : s.dark ? "rgba(5,10,15,0.55)" : null;
    const alpha = focus && s.group !== focus ? 0.35 : 1;
    if (!veil && alpha === 1) {
      pictureOf(s).draw(c, plain);
      c.restore();
      return;
    }
    // Drawn on its own first (only the part on this tile), darkened or faded, then put on the tile.
    const t = c.getTransform();
    const bx0 = Math.max(0, Math.floor(t.a * BOX.x0 + t.e));
    const by0 = Math.max(0, Math.floor(t.d * BOX.y0 + t.f));
    const bx1 = Math.min(TILE, Math.ceil(t.a * BOX.x1 + t.e));
    const by1 = Math.min(TILE, Math.ceil(t.d * BOX.y1 + t.f));
    if (bx1 <= bx0 || by1 <= by0) {
      c.restore();
      return;
    }
    scratch ??= document.createElement("canvas");
    if (scratch.width !== TILE) {
      scratch.width = TILE;
      scratch.height = TILE;
    }
    const sc = scratch.getContext("2d");
    if (!sc) {
      c.restore();
      return;
    }
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.clearRect(0, 0, TILE, TILE);
    sc.setTransform(t.a, 0, 0, t.d, t.e - bx0, t.f - by0);
    pictureOf(s).draw(sc, plain);
    if (veil) {
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "source-atop";
      sc.fillStyle = veil;
      sc.fillRect(0, 0, bx1 - bx0, by1 - by0);
      sc.globalCompositeOperation = "source-over";
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = alpha;
    c.drawImage(scratch, 0, 0, bx1 - bx0, by1 - by0, bx0, by0, bx1 - bx0, by1 - by0);
    c.restore();
  }

  // --- Tiles ---------------------------------------------------------------------------------------

  const tiles = useRef(new Map<string, Kept>());
  const job = useRef<Job | null>(null);
  const frameNo = useRef(0);
  const touchesVillage = (level: number, tx: number, ty: number) => {
    const b = tileBounds(level, tx, ty);
    return b.x1 > villageBox.x0 && b.x0 < villageBox.x1 && b.y1 > villageBox.y0 && b.y0 < villageBox.y1;
  };

  /** Draw a frame: the tiles, the village's outlines and labels; then draw tiles that are missing, for a little while. Says whether there's more to do. */
  const drawFrame = (): boolean => {
    const el = canvas.current;
    const cm = camRef.current;
    if (!el || !cm || size.w === 0) return false;
    const dpr = window.devicePixelRatio || 1;
    if (el.width !== Math.round(size.w * dpr)) el.width = Math.round(size.w * dpr);
    if (el.height !== Math.round(size.h * dpr)) el.height = Math.round(size.h * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return false;
    const frame = ++frameNo.current;
    const k = cm.zoom * dpr;
    const level = Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(Math.log2(k))));
    const view = { x0: cm.cx - size.w / 2 / cm.zoom, x1: cm.cx + size.w / 2 / cm.zoom, y0: cm.cy - size.h / 2 / cm.zoom, y1: cm.cy + size.h / 2 / cm.zoom };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = WATER;
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const put = (kept: Kept, lv: number, tx: number, ty: number) => {
      const b = tileBounds(lv, tx, ty);
      const X0 = Math.round((b.x0 - cm.cx) * k + el.width / 2);
      const X1 = Math.round((b.x1 - cm.cx) * k + el.width / 2);
      const Y0 = Math.round((b.y0 - cm.cy) * k + el.height / 2);
      const Y1 = Math.round((b.y1 - cm.cy) * k + el.height / 2);
      ctx.drawImage(kept.canvas, X0, Y0, X1 - X0, Y1 - Y0);
      kept.used = frame;
    };
    const span = TILE / 2 ** level;
    const tx0 = Math.floor(view.x0 / span);
    const tx1 = Math.floor(view.x1 / span);
    const ty0 = Math.floor(view.y0 / span);
    const ty1 = Math.floor(view.y1 / span);
    // Coarser tiles under the missing ones, finer ones (from zooming out) over them, then the tiles for this zoom.
    const under = new Map<string, [Kept, number, number, number]>();
    const over = new Map<string, [Kept, number, number, number]>();
    const want: { level: number; tx: number; ty: number; d: number }[] = [];
    const exact: [Kept, number, number][] = [];
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const kept = tiles.current.get(tileKey(level, tx, ty));
        const vk = touchesVillage(level, tx, ty) ? vkey : null;
        const d = Math.hypot((tx + 0.5) * span - cm.cx, (ty + 0.5) * span - cm.cy);
        if (kept) {
          exact.push([kept, tx, ty]);
          if (kept.vkey !== vk) want.push({ level, tx, ty, d });
          continue;
        }
        want.push({ level, tx, ty, d });
        for (let up = 1; level - up >= MIN_LEVEL; up++) {
          const f = 2 ** up;
          const key = tileKey(level - up, Math.floor(tx / f), Math.floor(ty / f));
          const p = tiles.current.get(key);
          if (p) {
            under.set(key, [p, level - up, Math.floor(tx / f), Math.floor(ty / f)]);
            break;
          }
        }
        for (let dy = 0; dy < 2; dy++)
          for (let dx = 0; dx < 2; dx++) {
            const key = tileKey(level + 1, tx * 2 + dx, ty * 2 + dy);
            const p = tiles.current.get(key);
            if (p) over.set(key, [p, level + 1, tx * 2 + dx, ty * 2 + dy]);
          }
      }
    for (const [p, lv, tx, ty] of [...under.values()].sort((a, b) => a[1] - b[1])) put(p, lv, tx, ty);
    for (const [p, lv, tx, ty] of over.values()) put(p, lv, tx, ty);
    for (const [p, tx, ty] of exact) put(p, level, tx, ty);

    drawOutlines(ctx, cm, dpr);
    patchTime.current = 7;
    street.draw(ctx, VO, (x, y) => [(x - cm.cx) * k + el.width / 2, (y - cm.cy) * k + el.height / 2], k, cm.zoom, dpr, focus ? null : cover);
    drawOverlays(ctx, cm, dpr, !groundSettled() || want.some((w) => !tiles.current.has(tileKey(w.level, w.tx, w.ty)) && !tileReady(w.level, w.tx, w.ty)));

    // The coarsest tiles first (they stand in for everything else), then the rest from the middle out.
    const rootSpan = TILE / 2 ** MIN_LEVEL;
    const roots: typeof want = [];
    for (let ty = Math.floor(view.y0 / rootSpan); ty <= Math.floor(view.y1 / rootSpan); ty++)
      for (let tx = Math.floor(view.x0 / rootSpan); tx <= Math.floor(view.x1 / rootSpan); tx++) if (!tiles.current.has(tileKey(MIN_LEVEL, tx, ty))) roots.push({ level: MIN_LEVEL, tx, ty, d: 0 });
    const queue = [...roots, ...want.sort((a, b) => a.d - b.d)];
    const wanted = new Set(queue.map((w) => tileKey(w.level, w.tx, w.ty)));
    if (job.current && !wanted.has(job.current.key)) job.current = null;
    const start = clock();
    let finished = false;
    while (clock() - start < BUDGET) {
      if (!job.current) {
        // The next tile to draw whose city has loaded (the rest wait for theirs: a redraw comes when it arrives).
        const next = queue.find((w) => (!tiles.current.has(tileKey(w.level, w.tx, w.ty)) || tiles.current.get(tileKey(w.level, w.tx, w.ty))!.vkey !== (touchesVillage(w.level, w.tx, w.ty) ? vkey : null)) && tileReady(w.level, w.tx, w.ty));
        if (!next) break;
        queue.splice(queue.indexOf(next), 1);
        const tc = document.createElement("canvas");
        tc.width = TILE;
        tc.height = TILE;
        const c2 = tc.getContext("2d");
        if (!c2) break;
        const vk = touchesVillage(next.level, next.tx, next.ty) ? vkey : null;
        job.current = { key: tileKey(next.level, next.tx, next.ty), canvas: tc, steps: drawTile(c2, next.level, next.tx, next.ty, vk ? pieces : []), vkey: vk };
      }
      const j = job.current;
      if (j.steps.next().done) {
        const old = tiles.current.get(j.key);
        if (old && old.canvas !== j.canvas) old.canvas.width = 0;
        tiles.current.set(j.key, { canvas: j.canvas, used: frame, vkey: j.vkey });
        job.current = null;
        finished = true;
        // Keep within bounds: drop the tiles shown least lately (never the ones on screen now).
        if (tiles.current.size > KEEP) {
          const old = [...tiles.current.entries()].filter(([, t]) => t.used < frame).sort((a, b) => a[1].used - b[1].used);
          for (const [key, t] of old) {
            if (tiles.current.size <= KEEP) break;
            if (key.startsWith(`${MIN_LEVEL}/`)) continue;
            t.canvas.width = 0;
            tiles.current.delete(key);
          }
        }
      }
    }
    return finished || job.current !== null || queue.some((w) => tileReady(w.level, w.tx, w.ty));
  };

  // The lots' outlines, over the tiles and under the people (drawn every frame, so they stay sharp).
  function drawOutlines(ctx: CanvasRenderingContext2D, cm: Camera, dpr: number) {
    const list = spotsRef.current;
    ctx.setTransform(dpr * cm.zoom, 0, 0, dpr * cm.zoom, dpr * (size.w / 2 - cm.cx * cm.zoom), dpr * (size.h / 2 - cm.cy * cm.zoom));
    ctx.translate(VO[0], VO[1]);
    // Each plot's and field's colour, as a band round its edge.
    const ring = (s: Spot, inset: number, color: string, width: number) => {
      const [ox, oy] = origin(s.r, s.c);
      const pts = [project(ox + inset, oy + inset, 0), project(ox + LOT_W - inset, oy + inset, 0), project(ox + LOT_W - inset, oy + LOT_H - inset, 0), project(ox + inset, oy + LOT_H - inset, 0)];
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width / cm.zoom;
      ctx.stroke();
    };
    for (const s of list) {
      if (!s.color || s.locked || street.isWalking) continue;
      ctx.globalAlpha = focus && s.group !== focus ? 0.25 : 0.9;
      ring(s, 0.2, s.color, Math.max(1, Math.min(5, cm.zoom * 16)));
      ctx.globalAlpha = 1;
    }
    const hov = hover && list.find((s) => sameTile(hover, s.tile));
    if (hov) ring(hov, 0.05, "rgba(255,255,255,0.7)", 2);
    const sel = selected && list.find((s) => sameTile(selected, s.tile));
    if (sel) {
      ring(sel, 0.05, "rgba(0,0,0,0.6)", 4.5);
      ring(sel, 0.05, "#ffffff", 2.5);
    }
  }

  // Labels and the marker, over everything.
  function drawOverlays(ctx: CanvasRenderingContext2D, cm: Camera, dpr: number, loading: boolean) {
    const list = spotsRef.current;
    const sel = selected && list.find((s) => sameTile(selected, s.tile));
    // Labels, bubbles and the marker: the same size whatever the zoom.
    const toCanvas = (x: number, y: number): [number, number] => [(x - cm.cx) * cm.zoom + size.w / 2, (y - cm.cy) * cm.zoom + size.h / 2];
    const inVillage = (vx: number, vy: number, z: number) => {
      const [x, y] = project(vx, vy, z);
      return toCanvas(VO[0] + x, VO[1] + y);
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Buildings' labels only once lots are big enough for them not to pile up.
    const roomy = (LOT_W + LOT_H) * 16 * cm.zoom > 52;
    const small = (LOT_W + LOT_H) * 16 * cm.zoom < 8;
    for (const s of list) {
      if (small || (!s.bubble && !(s.emoji && roomy))) continue;
      const [ox, oy] = origin(s.r, s.c);
      const peak = s.emoji ? pictureOf(s).peak : null;
      const [x, y] = peak ? inVillage(ox + peak.x, oy + peak.y, peak.z) : inVillage(ox + LOT_W / 2, oy + LOT_H / 2, 16);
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
    // The real lot picked: its outline, white on dark.
    const lot = selected?.kind === "city" && selected.lot ? lotById(selected.lot) : null;
    if (lot) {
      ctx.save();
      ctx.beginPath();
      for (const part of lot.parts) {
        for (let i = 0; i < part.length; i += 2) {
          const [px, py] = project(part[i], part[i + 1], groundZ(part[i], part[i + 1]));
          const [x, y] = toCanvas(px, py);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      }
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(0,0,0,0.65)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fill("evenodd");
      ctx.restore();
    }
    if (loading) {
      ctx.font = "12px sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      const text = "Loading San Francisco…";
      const w = ctx.measureText(text).width + 8;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.fillRect(size.w - w - 4, size.h - 22, w, 18);
      ctx.fillStyle = "#000";
      ctx.fillText(text, size.w - 8, size.h - 8);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
    }
    // Homes they own: a gold house over each.
    for (const p of pinsRef.current) {
      const [px, py] = project(p.x, p.y, groundZ(p.x, p.y));
      const [x, y] = toCanvas(px, py);
      if (x < -20 || y < -20 || x > ctx.canvas.width + 20 || y > ctx.canvas.height + 20) continue;
      ctx.fillStyle = "#ffd23f";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x + 7, y - 9);
      ctx.lineTo(x + 5, y - 9);
      ctx.lineTo(x + 5, y - 2);
      ctx.lineTo(x - 5, y - 2);
      ctx.lineTo(x - 5, y - 9);
      ctx.lineTo(x - 7, y - 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    let mark: [number, number] | null = null;
    if (sel) {
      const [ox, oy] = origin(sel.r, sel.c);
      const peak = sel.emoji ? pictureOf(sel).peak : null;
      const [x, y0] = peak ? inVillage(ox + peak.x, oy + peak.y, peak.z) : inVillage(ox + LOT_W / 2, oy + LOT_H / 2, 16);
      mark = [x, y0 - (sel.emoji || sel.bubble ? 16 : 0)];
    } else if (selected?.kind === "city") {
      const [x, y] = project(selected.x, selected.y, groundZ(selected.x, selected.y));
      mark = toCanvas(x, y);
    }
    if (mark) {
      const [x, y] = mark;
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
  }

  // Draw when anything changes, and keep drawing (a frame at a time) while tiles are missing.
  const drawRef = useRef<() => boolean>(() => false);
  const raf = useRef(0);
  useEffect(() => {
    drawRef.current = drawFrame;
  });
  /** People are moving, so it's drawn all the time anyway. */
  const lively = useRef(false);
  useEffect(() => {
    if (lively.current) return;
    const tick = () => {
      raf.current = 0;
      if (lively.current) return;
      if (drawRef.current()) raf.current = requestAnimationFrame(tick);
    };
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [cam, size, pieces, vkey, selected, hover, focus, pins, dataTick]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      for (const t of tiles.current.values()) t.canvas.width = 0;
      tiles.current.clear();
      job.current = null;
    },
    [],
  );

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ kind: "tap"; x: number; y: number; cam: Camera; moved: boolean } | { kind: "pinch"; dist: number; mid: { x: number; y: number }; cam: Camera } | { kind: "pan"; x: number; y: number; cam: Camera } | null>(null);
  // The people about: while the map's on screen and near enough to see them, time goes by.
  const walking = hud.walking;
  const near = (cam?.zoom ?? 0) >= PEOPLE_ZOOM;
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver((list) => setSeen(list[list.length - 1].isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [wrap]);
  useEffect(() => {
    if (!seen || (!walking && (!near || window.matchMedia("(prefers-reduced-motion: reduce)").matches))) return;
    let id = 0;
    let before = performance.now();
    let drawn = 0;
    lively.current = true;
    if (walking && (camRef.current?.zoom ?? 0) < 1) street.comeClose(true);
    const frame = (now: number) => {
      id = requestAnimationFrame(frame);
      const c = camRef.current;
      // (seen from far off, a few pictures a second will do)
      if (!walking && now - drawn < ((c?.zoom ?? 0) > 0.45 ? 30 : 80) && !job.current) return;
      const dt = Math.min(0.15, (now - before) / 1000);
      before = now;
      drawn = now;
      street.step(dt);
      if (c && street.isFollowing && !gesture.current) {
        const [px, py] = project(street.me.x, street.me.y, 0);
        const ease = 1 - Math.exp(-dt * (c.zoom < 0.6 ? 3 : 5));
        const zoom = street.closing ? c.zoom * (WALK_ZOOM / c.zoom) ** Math.min(1, dt * 3.2) : c.zoom;
        if (zoom > WALK_ZOOM * 0.97) street.comeClose(false);
        camRef.current = { cx: c.cx + (VO[0] + px - c.cx) * ease, cy: c.cy + (VO[1] + py - 14 - c.cy) * ease, zoom };
      }
      drawRef.current();
    };
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      lively.current = false;
      // (the camera as the walk left it)
      setCam((c) => (camRef.current && c ? { ...camRef.current } : c));
    };
  }, [seen, near, walking, street]);
  const startWalk = () => {
    street.comeClose(true);
    onSelect(null);
    street.walk(true);
  };
  /** The dances and gestures are out to choose from. */
  const [moves, setMoves] = useState(false);
  useWalkKeys(true, wrap, {
    move: (code, down) => {
      // WASD sets off by itself; the arrows still scroll the page until you're walking
      if (!street.isWalking && down) startWalk();
      street.keys.press(code, down);
    },
    run: (down) => street.keys.run(down),
    use: () => (hud.doing ? street.stop() : street.use()),
    moves: () => street.isWalking && setMoves((m) => !m),
    clear: () => street.keys.clear(),
    leave: () => street.walk(false),
    ready: (code) => street.isWalking || code.startsWith("Key"),
  });

  // --- Pointers ---------------------------------------------------------------------------------

  /** What's under a point: a cell of the village (a building's walls and roof count as its own), or a point of the city. */
  const tileAt = (px: number, py: number): MapTile | null => {
    const c = camRef.current;
    if (!c) return null;
    const wx = (px - size.w / 2) / c.zoom + c.cx;
    const wy = (py - size.h / 2) / c.zoom + c.cy;
    const byPlace = new Map(spotsRef.current.map((s) => [`${s.r},${s.c}`, s]));
    for (const z of [60, 44, 30, 16, 0]) {
      const [vx, vy] = unproject(wx - VO[0], wy - VO[1], z);
      const cc = Math.floor(vx / PITCH_X);
      const rr = Math.floor(vy / PITCH_Y);
      const lx = vx - cc * PITCH_X - GAP / 2;
      const ly = vy - rr * PITCH_Y - GAP / 2;
      if (lx < 0 || ly < 0 || lx >= LOT_W || ly >= LOT_H) continue;
      const s = byPlace.get(`${rr},${cc}`);
      if (!s) continue;
      if (z === 0 || (s.art.kind === "lot" && built(pictureOf(s).grid, Math.floor(lx), Math.floor(ly)))) return s.tile;
    }
    // The roads of the village: nothing.
    const [vx, vy] = unproject(wx - VO[0], wy - VO[1], 0);
    if (vx >= 0 && vy >= 0 && vx <= VILLAGE.w && vy <= VILLAGE.h) return null;
    const g = groundUnder(wx, wy);
    if (g.x < 0 || g.y < 0 || g.x > MAP_W || g.y > MAP_H) return null;
    // A building's walls or roof (the frontmost one there: a tall one's roof stands over ground well behind it), else the lot on the ground.
    const hit = buildingsNear(g.x + 130, g.y + 130, 220)
      .filter((b) => onBuilding(b, wx, wy))
      .sort((a, b) => b.front - a.front)[0];
    const lot = hit?.lot ?? lotAt(g.x, g.y)?.lot ?? null;
    const at = hit ? { x: (hit.x0 + hit.x1) / 2, y: (hit.y0 + hit.y1) / 2 } : g;
    return { kind: "city", x: Math.round(at.x), y: Math.round(at.y), ...(lot ? { lot: lot.id } : {}) };
  };

  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const zoomAt = (c: Camera, factor: number, px: number, py: number): Camera => {
    street.comeClose(false);
    const zoom = Math.max(minZoom, Math.min(MAX_ZOOM, c.zoom * factor));
    const wx = (px - size.w / 2) / c.zoom + c.cx;
    const wy = (py - size.h / 2) / c.zoom + c.cy;
    return clamp({ zoom, cx: wx - (px - size.w / 2) / zoom, cy: wy - (py - size.h / 2) / zoom });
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
        const h = t && t.kind !== "city" ? t : null;
        if (!(h === hover || (h && sameTile(hover, h)))) setHover(h);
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
      street.watch(false);
      setCam(clamp({ ...g.cam, cx: g.cam.cx - (p.x - g.x) / g.cam.zoom, cy: g.cam.cy - (p.y - g.y) / g.cam.zoom }));
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.kind === "tap" && !g.moved) {
      const t = tileAt(p.x, p.y);
      if (street.isWalking) {
        // Walking: tap a building to go into it, or a street to go there.
        const c = camRef.current!;
        const [vx, vy] = unproject((p.x - size.w / 2) / c.zoom + c.cx - VO[0], (p.y - size.h / 2) / c.zoom + c.cy - VO[1], 0);
        if (!(t?.kind === "plot" && street.enter(t.index))) street.goTo(vx, vy);
      } else onSelect(t && !sameTile(selected, t) ? t : null);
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

  const zoomBy = (f: number) => camRef.current && setCam(zoomAt(camRef.current, f, size.w / 2, size.h / 2));
  /** Bring a cell to the middle (for choosing from the list, with a keyboard or a screen reader). */
  const centerOn = (cell: MapCell) => {
    const [ox, oy] = origin(cell.r, cell.c);
    const [x, y] = project(ox + LOT_W / 2, oy + LOT_H / 2, 10);
    setCam((c) => clamp({ cx: VO[0] + x, cy: VO[1] + y, zoom: Math.max(c?.zoom ?? 0.2, 0.2) }));
  };
  const tappable = cells.filter((c) => c.tile.kind !== "wild" || c.locked);

  return (
    <div ref={wrap} className={`w-full select-none overflow-hidden ${full ? "fixed inset-0 z-[100]" : "relative border-4 border-black"}`} style={{ height: full ? "100dvh" : size.h || 300, background: WATER }}>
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
      <PictureButtons
        buttons={[
          ["＋", "Zoom in", () => zoomBy(1.4)],
          ["−", "Zoom out", () => zoomBy(1 / 1.4)],
          ["⌂", "Show the village", () => (street.watch(false), setCam(fitHome()))],
          ["⤢", "Show the whole city", () => (street.watch(false), setCam(fitCity()))],
          [full ? "✕" : "⛶", full ? "Leave full screen" : "Full screen", toggleFull],
        ]}
      />
      <button
        type="button"
        aria-pressed={roofs}
        onClick={() => setRoofs((v) => !v)}
        title={roofs ? "Take the roofs off to see inside" : "Put the roofs back on"}
        className={`absolute left-1 top-1 border-2 border-black px-2 py-0.5 text-[14px] ${roofs ? "bg-panel text-ink" : "bg-panel-3 text-ink"}`}
      >
        {roofs ? "🏠 Roofs on" : "🪟 Roofs off"}
      </button>
      <StreetHud street={street} hud={hud} touch={touch} moves={moves} onMoves={() => setMoves(!moves)} onWalk={startWalk} />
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

/** Over the map: the button to walk about, and while you do, what's here to do (and a stick on a touch screen). */
function StreetHud({ street, hud, touch, moves, onMoves, onWalk }: { street: StreetGame; hud: Hud; touch: boolean; moves: boolean; onMoves: () => void; onWalk: () => void }) {
  const chip = "pointer-events-auto border-2 border-black px-2 py-1 text-[15px] leading-tight text-ink";
  const key = (k: string) => !touch && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">{k}</kbd>;
  if (!hud.walking) {
    return (
      <div className="pointer-events-none absolute inset-x-1 bottom-1 flex flex-wrap items-end justify-between gap-1">
        <p className="bg-panel/80 px-1 text-[12px] text-ink-faint">Drag to look about · pinch, scroll or ＋/− to zoom</p>
        <button type="button" className={`${chip} tile-locked`} onClick={onWalk} title="Walk round the village as your hero">
          🚶 Walk about
        </button>
      </div>
    );
  }
  const panel = moves && <MovesPanel under touch={touch} now={hud.doing?.id} onPick={(id) => street.perform(id)} />;
  return (
    <>
      {panel}
      <div className={`pointer-events-none absolute inset-x-0 bottom-1 flex flex-wrap items-center justify-center gap-1 px-1 ${touch ? "pl-[124px]" : ""}`} role="group" aria-label="What you can do here">
        {hud.doing && (
          <span className="flex items-center gap-1 border-2 border-black bg-panel px-2 py-1 text-[15px] leading-tight text-ink" aria-live="polite">
            {hud.doing.emote} You&apos;re {hud.doing.text}
            <button type="button" className="pointer-events-auto border-2 border-black bg-panel-2 px-1.5 text-[14px]" onClick={() => street.stop()}>
              {touch ? "Stop" : "Stop (E)"}
            </button>
          </span>
        )}
        {hud.going && <span className={`${chip} bg-panel`}>On the way…</span>}
        {hud.door && (
          <button type="button" className={`${chip} tile-locked`} onClick={() => street.enter(hud.door!.plot)}>
            {!hud.doing && key("E")}
            {hud.door.emoji} Go in: {hud.door.name}
          </button>
        )}
        {hud.friend && (
          <button type="button" className={`${chip} bg-panel hover:bg-panel-2`} onClick={() => street.hello()}>
            {!hud.door && !hud.doing && key("E")}👋 Say hello to {hud.friend}
          </button>
        )}
        {!hud.door && !hud.friend && !hud.going && !hud.doing && !moves && (
          <span className="bg-panel/85 px-2 py-0.5 text-[14px] text-ink-dim">{touch ? "Push the stick to walk, or tap a building to go in" : "Arrow keys or WASD walk, Shift runs; click a building to go in"}</span>
        )}
        <button type="button" aria-expanded={moves} className={`${chip} ${moves ? "tile-join" : "bg-panel hover:bg-panel-2"}`} onClick={onMoves}>
          {key("M")}💃 Dance
        </button>
        <button type="button" className={`${chip} bg-panel hover:bg-panel-2`} onClick={() => street.walk(false)}>
          {key("Esc")}Stop walking
        </button>
      </div>
      {touch && <WalkStick className="absolute bottom-2 left-2" onTilt={(x, y) => street.keys.tilt(x, y)} />}
    </>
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

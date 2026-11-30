"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { spriteRuns } from "@/components/mara/sprites";
import { LOT_H, LOT_W, inLot, type Grid, type Spot } from "@/lib/adventure/home";
import type { HeroId } from "@/lib/adventure/heroes";
import { HERO_PALETTES, heroSprite } from "../hero-art";
import { MAX_ZOOM, MIN_ZOOM, fitCamera, fromCanvas, fromView, levelZ, unproject, type Camera, type Rot } from "./iso";
import { drawScene, levelDrawables, visibleLevels, type Overlay, type Walker, type WallsMode } from "./render";

/** Where a pointer is on the lot. */
export interface LotPoint {
  /** The tile under it (may be off the lot: check `inside`). */
  x: number;
  y: number;
  inside: boolean;
  /** The nearest corner of tiles (for drawing walls). */
  cx: number;
  cy: number;
  /** The nearest wall line of the tile, and which side of it the pointer is. */
  edge: { e: "h" | "v"; x: number; y: number; s: 1 | -1 };
}

/** Someone walking about: where they are, and the way they're going (started at `since`, ms). */
export interface WalkPlan {
  key: string;
  hero: HeroId | null;
  at: Spot;
  path: Spot[] | null;
  since: number;
  emote?: string;
  emoteUntil?: number;
  mine?: boolean;
}

const SPEED = 3.4; // tiles a second
const GREY = { k: "#2b2321", a: "#9a9a9a", b: "#cfcfcf", p: "#bdbdbd", c: "#8a8a8a", d: "#6a6a6a", w: "#eeeeee", y: "#bdbdbd" };

/** Where a walker is now, along their way. */
export function walkerAt(w: WalkPlan, now: number): { spot: Spot; x: number; y: number; moving: boolean; step: number } {
  if (!w.path || w.path.length < 2) return { spot: w.at, x: w.at.x + 0.5, y: w.at.y + 0.5, moving: false, step: 0 };
  const t = ((now - w.since) / 1000) * SPEED;
  const i = Math.min(w.path.length - 1, Math.floor(t));
  if (i >= w.path.length - 1) {
    const end = w.path[w.path.length - 1];
    return { spot: end, x: end.x + 0.5, y: end.y + 0.5, moving: false, step: 0 };
  }
  const a = w.path[i];
  const b = w.path[i + 1];
  const f = t - i;
  return { spot: f < 0.5 ? a : b, x: a.x + 0.5 + (b.x - a.x) * f, y: a.y + 0.5 + (b.y - a.y) * f, moving: true, step: t };
}

function spriteCanvas(hero: HeroId | null): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const art = heroSprite(hero ?? "mara-ranger");
  const c = document.createElement("canvas");
  c.width = art.width;
  c.height = art.height;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  for (const run of spriteRuns(art, hero ? HERO_PALETTES[hero] : GREY)) {
    ctx.fillStyle = run.fill;
    ctx.fillRect(run.x, run.y, run.w, 1);
  }
  return c;
}

const SPRITES = new Map<string, HTMLCanvasElement | null>();
/** A hero's picture as a little canvas (made once). */
function spriteFor(hero: HeroId | null): HTMLCanvasElement | null {
  const k = hero ?? "none";
  if (!SPRITES.has(k)) SPRITES.set(k, spriteCanvas(hero));
  return SPRITES.get(k) ?? null;
}

/**
 * The lot, drawn at an angle on a canvas that can be zoomed (pinch, the
 * mouse wheel or the buttons) and moved about (two fingers, the right mouse
 * button, or one finger when `drag` is "pan"). Pointer moves come back as
 * tiles, corners and wall lines; with `drag` "pan" a tap comes back as
 * `onTap`, otherwise presses, drags and lifts as onDown/onMove/onUp.
 */
export function LotCanvas({
  grid,
  level,
  rot,
  walls,
  overlay,
  walkers,
  drag,
  onTap,
  onDown,
  onMove,
  onUp,
  onHover,
  onCancel,
  onArrive,
  label,
}: {
  grid: Grid;
  level: number;
  rot: Rot;
  walls: WallsMode;
  overlay: Overlay;
  walkers: WalkPlan[];
  drag: "pan" | "draw";
  onTap?: (p: LotPoint) => void;
  onDown?: (p: LotPoint) => void;
  onMove?: (p: LotPoint) => void;
  onUp?: (p: LotPoint) => void;
  onHover?: (p: LotPoint | null) => void;
  onCancel?: () => void;
  onArrive?: (key: string, at: Spot) => void;
  label: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Camera | null>(null);
  const camRef = useRef<Camera | null>(null);
  useEffect(() => {
    camRef.current = cam;
  }, [cam]);

  // Size the canvas to its box.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = Math.round(Math.min(Math.max(240, w * 0.66), (typeof window !== "undefined" ? window.innerHeight : 800) * 0.56));
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fit the whole lot when the size or the turn changes.
  const [fitFor, setFitFor] = useState("");
  const fitKey = `${size.w}x${size.h}:${rot}`;
  if (size.w > 0 && fitFor !== fitKey) {
    setFitFor(fitKey);
    setCam(fitCamera(rot, size.w, size.h));
  }

  // The walls and things of each level, sorted (only redone when something changes).
  const drawables = useMemo(() => {
    const m = new Map<number, ReturnType<typeof levelDrawables>>();
    for (const lv of visibleLevels(level)) m.set(lv, levelDrawables(grid, lv, rot, walls, lv === level));
    return m;
  }, [grid, level, rot, walls]);

  const arrived = useRef(new Set<string>());
  const props = useRef({ grid, level, rot, walls, overlay, walkers, onArrive });
  useEffect(() => {
    props.current = { grid, level, rot, walls, overlay, walkers, onArrive };
  });

  // Draw (and keep drawing while anyone walks or speaks).
  useEffect(() => {
    const el = canvas.current;
    if (!el || !cam || size.w === 0) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(size.w * dpr);
    el.height = Math.round(size.h * dpr);
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const frame = () => {
      const now = performance.now();
      const p = props.current;
      let busy = false;
      const list: Walker[] = p.walkers.map((w) => {
        const pos = walkerAt(w, now);
        if (pos.moving) busy = true;
        else if (w.path && !arrived.current.has(`${w.key}:${w.since}`)) {
          arrived.current.add(`${w.key}:${w.since}`);
          queueMicrotask(() => p.onArrive?.(w.key, pos.spot));
        }
        const talking = Boolean(w.emote && (w.emoteUntil ?? 0) > now);
        if (talking) busy = true;
        return { key: w.key, sprite: spriteFor(w.hero), lv: pos.spot.lv, x: pos.x, y: pos.y, bob: pos.moving ? Math.abs(Math.sin(pos.step * Math.PI)) * 2 : 0, emote: talking ? w.emote : undefined, mine: w.mine };
      });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = p.level === 0 ? "#1e1814" : "#a9c9a0";
      ctx.fillRect(0, 0, el.width, el.height);
      ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (size.w / 2 - cam.cx * cam.zoom), dpr * (size.h / 2 - cam.cy * cam.zoom));
      drawScene(ctx, { grid: p.grid, level: p.level, rot: p.rot, walls: p.walls, walkers: list.filter((w) => w.lv <= p.level || p.level === 0), overlay: p.overlay }, (lv) => drawables.get(lv) ?? []);
      if (busy) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [cam, size, drawables, overlay, walkers, grid, level, rot, walls]);

  // --- Pointers ---------------------------------------------------------------------------------

  const pointAt = (px: number, py: number): LotPoint => {
    const c = camRef.current!;
    const [sx, sy] = fromCanvas(c, size.w, size.h, px, py);
    const [vx, vy] = unproject(sx, sy, levelZ(level));
    const [fx, fy] = fromView(vx, vy, rot);
    const x = Math.floor(fx);
    const y = Math.floor(fy);
    const u = fx - x;
    const v = fy - y;
    const d = [v, 1 - v, u, 1 - u];
    const k = d.indexOf(Math.min(...d));
    const edge: LotPoint["edge"] = k === 0 ? { e: "h", x, y, s: 1 } : k === 1 ? { e: "h", x, y: y + 1, s: -1 } : k === 2 ? { e: "v", x, y, s: 1 } : { e: "v", x: x + 1, y, s: -1 };
    return { x, y, inside: inLot(x, y), cx: Math.max(0, Math.min(LOT_W, Math.round(fx))), cy: Math.max(0, Math.min(LOT_H, Math.round(fy))), edge };
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { kind: "draw" }
    | { kind: "tap"; x: number; y: number; cam: Camera; moved: boolean }
    | { kind: "pan"; x: number; y: number; cam: Camera }
    | { kind: "pinch"; dist: number; mid: { x: number; y: number }; cam: Camera }
    | null
  >(null);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const zoomAt = (c: Camera, factor: number, px: number, py: number): Camera => {
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, c.zoom * factor));
    const [sx, sy] = fromCanvas(c, size.w, size.h, px, py);
    return { zoom, cx: sx - (px - size.w / 2) / zoom, cy: sy - (py - size.h / 2) / zoom };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!camRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      if (gesture.current?.kind === "draw") onCancel?.();
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: camRef.current };
      return;
    }
    if (pointers.current.size > 2) return;
    if (e.button === 1 || e.button === 2 || e.shiftKey) gesture.current = { kind: "pan", x: p.x, y: p.y, cam: camRef.current };
    else if (drag === "pan") gesture.current = { kind: "tap", x: p.x, y: p.y, cam: camRef.current, moved: false };
    else {
      gesture.current = { kind: "draw" };
      onDown?.(pointAt(p.x, p.y));
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!camRef.current) return;
    const p = local(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) {
      if (e.pointerType === "mouse") onHover?.(pointAt(p.x, p.y));
      return;
    }
    if (g.kind === "pinch" && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const zoomed = zoomAt(g.cam, dist / Math.max(1, g.dist), g.mid.x, g.mid.y);
      setCam({ ...zoomed, cx: zoomed.cx - (mid.x - g.mid.x) / zoomed.zoom, cy: zoomed.cy - (mid.y - g.mid.y) / zoomed.zoom });
    } else if (g.kind === "pan" || (g.kind === "tap" && (g.moved || Math.hypot(p.x - g.x, p.y - g.y) > 6))) {
      if (g.kind === "tap") g.moved = true;
      setCam({ ...g.cam, cx: g.cam.cx - (p.x - g.x) / g.cam.zoom, cy: g.cam.cy - (p.y - g.y) / g.cam.zoom });
    } else if (g.kind === "draw") {
      onMove?.(pointAt(p.x, p.y));
      if (e.pointerType === "mouse") onHover?.(pointAt(p.x, p.y));
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = local(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.kind === "draw") onUp?.(pointAt(p.x, p.y));
    if (g?.kind === "tap" && !g.moved) onTap?.(pointAt(p.x, p.y));
    if (pointers.current.size === 0) gesture.current = null;
    else if (g?.kind === "pinch") {
      const [rest] = [...pointers.current.values()];
      gesture.current = { kind: "pan", x: rest.x, y: rest.y, cam: camRef.current! };
    }
  };

  const onPointerCancel = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (gesture.current?.kind === "draw") onCancel?.();
    if (pointers.current.size === 0) gesture.current = null;
  };

  // The mouse wheel zooms (a listener that can stop the page scrolling).
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      if (!camRef.current) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setCam(zoomAt(camRef.current, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  const zoomBy = (f: number) => cam && setCam(zoomAt(cam, f, size.w / 2, size.h / 2));

  return (
    <div ref={wrap} className="relative w-full select-none overflow-hidden border-4 border-black" style={{ height: size.h || 260 }}>
      <canvas
        ref={canvas}
        className="block cursor-pointer"
        style={{ width: size.w, height: size.h, touchAction: "none" }}
        role="img"
        aria-label={label}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={(e) => e.pointerType === "mouse" && !gesture.current && onHover?.(null)}
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="absolute right-1 top-1 flex flex-col gap-1">
        {(
          [
            ["＋", "Zoom in", () => zoomBy(1.3)],
            ["−", "Zoom out", () => zoomBy(1 / 1.3)],
            ["⤢", "Show the whole lot", () => setCam(fitCamera(rot, size.w, size.h))],
          ] as [string, string, () => void][]
        ).map(([text, title, act]) => (
          <button key={title} type="button" title={title} aria-label={title} onClick={act} className="h-8 w-8 border-2 border-black bg-panel text-[18px] leading-none text-ink hover:bg-panel-2">
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

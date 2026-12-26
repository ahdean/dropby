"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { LOT_H, LOT_W, inLot, type Grid } from "@/lib/adventure/home";
import { MAX_ZOOM, MIN_ZOOM, fitCamera, fromCanvas, fromView, levelZ, project, toView, unproject, type Camera, type Rot } from "./iso";
import { PictureButtons } from "../WalkControls";
import type { LiveGame } from "./live-game";
import { drawScene, levelDrawables, seenAt, showsOn, visibleLevels, type Overlay, type WallsMode } from "./render";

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
  /** What's drawn there (things stand up in front of the floor behind them): a thing, or a wall with the tile at its foot. */
  seen: { uid: string } | { foot: { x: number; y: number } } | null;
}

/** How close the camera is when it goes along with your hero. */
const CLOSE = 2.5;

/**
 * The lot, drawn at an angle on a canvas that can be zoomed (pinch, the
 * mouse wheel or the buttons) and moved about (two fingers, the right mouse
 * button, or one finger when `drag` is "pan"). Pointer moves come back as
 * tiles, corners and wall lines; with `drag` "pan" a tap comes back as
 * `onTap`, otherwise presses, drags and lifts as onDown/onMove/onUp. While
 * the game is playing it's drawn again and again, and the camera goes with
 * your hero until it's moved by hand.
 */
export function LotCanvas({
  grid,
  level,
  rot,
  walls,
  overlay,
  game,
  playing,
  fill,
  drag,
  onTap,
  onDown,
  onMove,
  onUp,
  onHover,
  onCancel,
  label,
  children,
}: {
  grid: Grid;
  level: number;
  rot: Rot;
  walls: WallsMode;
  overlay: Overlay;
  game: LiveGame;
  /** Live mode: time goes by. */
  playing: boolean;
  /** Fill the space there is (in full screen). */
  fill?: boolean;
  drag: "pan" | "draw";
  onTap?: (p: LotPoint) => void;
  onDown?: (p: LotPoint) => void;
  onMove?: (p: LotPoint) => void;
  onUp?: (p: LotPoint) => void;
  onHover?: (p: LotPoint | null) => void;
  onCancel?: () => void;
  label: string;
  /** What goes over the picture. */
  children?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { kind: "draw" }
    | { kind: "tap"; x: number; y: number; cam: Camera; moved: boolean }
    | { kind: "pan"; x: number; y: number; cam: Camera }
    | { kind: "pinch"; dist: number; mid: { x: number; y: number }; cam: Camera }
    | null
  >(null);
  /** The camera: moved by hand, or (while playing) by your hero; every picture reads it afresh. */
  const cam = useRef<Camera | null>(null);

  // Size the canvas to its box.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = fill ? (el.parentElement?.clientHeight ?? window.innerHeight) : Math.round(Math.min(Math.max(240, w * (playing && w < 520 ? 0.95 : 0.66)), window.innerHeight * 0.56));
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(fill && el.parentElement ? el.parentElement : el);
    return () => ro.disconnect();
  }, [fill, playing]);

  // The walls and things of each level, sorted (only redone when something changes).
  const drawables = useMemo(() => {
    const m = new Map<number, ReturnType<typeof levelDrawables>>();
    for (const lv of visibleLevels(level)) m.set(lv, levelDrawables(grid, lv, rot, walls, lv === level));
    return m;
  }, [grid, level, rot, walls]);

  const paint = useCallback(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    const c = cam.current;
    if (!el || !ctx || !c || size.w === 0) return;
    const dpr = el.width / size.w;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = level === 0 ? "#1e1814" : "#a9c9a0";
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.setTransform(dpr * c.zoom, 0, 0, dpr * c.zoom, dpr * (size.w / 2 - c.cx * c.zoom), dpr * (size.h / 2 - c.cy * c.zoom));
    const walkers = game.walkers(rot, dpr * c.zoom).filter((w) => showsOn(w, level));
    drawScene(ctx, { grid, level, rot, walls, walkers, overlay, busy: game.busy(), off: game.off }, (lv) => drawables.get(lv) ?? []);
  }, [size, grid, level, rot, walls, overlay, drawables, game]);
  const latest = useRef(paint);
  useLayoutEffect(() => {
    latest.current = paint;
  });

  /** Where your hero is on screen (before zoom). */
  const heroAt = useCallback((): [number, number] => {
    const [x, y, up] = game.eye();
    const [sx, sy] = project(...toView(x, y, rot), levelZ(game.me.lv) + up);
    return [sx, sy - 14];
  }, [game, rot]);

  // Fit the whole lot (or your hero, while playing) when the size or the turn changes.
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el || size.w === 0) return;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    el.width = Math.round(size.w * dpr);
    el.height = Math.round(size.h * dpr);
    if (game.playing && game.follow && cam.current) {
      const [cx, cy] = heroAt();
      cam.current = { cx, cy, zoom: cam.current.zoom };
    } else cam.current = fitCamera(rot, size.w, size.h);
    latest.current();
  }, [size, rot, game, heroAt]);

  // Draw whenever something changes, and all the time while playing.
  useEffect(() => {
    if (playing) return;
    // (once more a little later, when people's pictures are ready)
    const raf = requestAnimationFrame(() => latest.current());
    const again = [250, 900, 2500].map((ms) => window.setTimeout(() => latest.current(), ms));
    return () => {
      cancelAnimationFrame(raf);
      again.forEach((t) => window.clearTimeout(t));
    };
  }, [playing, paint]);
  useEffect(() => {
    if (!playing || size.w === 0) return;
    let raf = 0;
    let before = performance.now();
    game.watch(true);
    // coming in close when play starts, or when your hero sets off after a look at the whole lot
    game.comeClose(true);
    let followed = true;
    const frame = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - before) / 1000));
      before = now;
      game.step(dt, rot);
      const c = cam.current;
      if (c && game.follow && !followed && c.zoom < 1) game.comeClose(true);
      followed = game.follow;
      if (c && game.follow && !gesture.current) {
        const [hx, hy] = heroAt();
        const k = 1 - Math.exp(-dt * 4.5);
        if (c.zoom >= CLOSE * 0.99) game.comeClose(false);
        const zoom = game.closing ? c.zoom + (CLOSE - c.zoom) * Math.min(1, dt * 2.6) : c.zoom;
        cam.current = { cx: c.cx + (hx - c.cx) * k, cy: c.cy + (hy - c.cy) * k, zoom };
      }
      latest.current();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, game, rot, size.w, heroAt]);

  const look = (c: Camera) => {
    cam.current = c;
    if (!playing) requestAnimationFrame(() => latest.current());
  };

  // --- Pointers ---------------------------------------------------------------------------------

  const pointAt = (px: number, py: number): LotPoint => {
    const c = cam.current!;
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
    return { x, y, inside: inLot(x, y), cx: Math.max(0, Math.min(LOT_W, Math.round(fx))), cy: Math.max(0, Math.min(LOT_H, Math.round(fy))), edge, seen: seenAt(drawables.get(level) ?? [], rot, sx, sy) };
  };


  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const zoomAt = (c: Camera, factor: number, px: number, py: number): Camera => {
    game.comeClose(false);
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, c.zoom * factor));
    const [sx, sy] = fromCanvas(c, size.w, size.h, px, py);
    return { zoom, cx: sx - (px - size.w / 2) / zoom, cy: sy - (py - size.h / 2) / zoom };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!cam.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    if (pointers.current.size === 2) {
      if (gesture.current?.kind === "draw") onCancel?.();
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: cam.current };
      return;
    }
    if (pointers.current.size > 2) return;
    if (e.button === 1 || e.button === 2 || e.shiftKey) gesture.current = { kind: "pan", x: p.x, y: p.y, cam: cam.current };
    else if (drag === "pan") gesture.current = { kind: "tap", x: p.x, y: p.y, cam: cam.current, moved: false };
    else {
      gesture.current = { kind: "draw" };
      onDown?.(pointAt(p.x, p.y));
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!cam.current) return;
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
      look({ ...zoomed, cx: zoomed.cx - (mid.x - g.mid.x) / zoomed.zoom, cy: zoomed.cy - (mid.y - g.mid.y) / zoomed.zoom });
    } else if (g.kind === "pan" || (g.kind === "tap" && (g.moved || Math.hypot(p.x - g.x, p.y - g.y) > 6))) {
      if (g.kind === "tap") g.moved = true;
      // (looking round by hand: the camera stays until your hero moves again)
      game.watch(false);
      look({ ...g.cam, cx: g.cam.cx - (p.x - g.x) / g.cam.zoom, cy: g.cam.cy - (p.y - g.y) / g.cam.zoom });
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
      gesture.current = { kind: "pan", x: rest.x, y: rest.y, cam: cam.current! };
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
      if (!cam.current) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      look(zoomAt(cam.current, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size]);

  const zoomBy = (f: number) => cam.current && look(zoomAt(cam.current, f, size.w / 2, size.h / 2));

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
      <PictureButtons
        buttons={[
          ["＋", "Zoom in", () => zoomBy(1.3)],
          ["−", "Zoom out", () => zoomBy(1 / 1.3)],
          [
            "⤢",
            "Show the whole lot",
            () => {
              game.watch(false);
              look(fitCamera(rot, size.w, size.h));
            },
          ],
        ]}
      />
      {children}
    </div>
  );
}

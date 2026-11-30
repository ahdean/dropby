/**
 * The angled view of a lot: an isometric projection (2:1, like most pixel
 * life-sim games), which can be turned in quarter turns. Coordinates:
 *
 * - world: tiles across (x) and down (y) the lot, as the rules use them;
 * - view: the same, turned for the camera (so x goes down-right on screen
 *   and y down-left, and the faces we see are the tops and those facing +x
 *   and +y);
 * - screen: pixels, before the camera's pan and zoom. Heights (z) are in
 *   units of 2 pixels; a wall is 20 units high and a level 22.
 */
import { GROUND, LOT_H, LOT_W } from "@/lib/adventure/home";

export const TW = 32;
export const TH = 16;
/** Pixels per unit of height. */
export const ZU = 2;
export const WALL_H = 20;
export const CUT_H = 3;
export const LEVEL_H = 22;
export type Rot = 0 | 1 | 2 | 3;

export const levelZ = (lv: number) => (lv - GROUND) * LEVEL_H;

/** A point of the lot (continuous tile coordinates) in view coordinates. */
export function toView(x: number, y: number, rot: Rot): [number, number] {
  switch (rot) {
    case 1:
      return [LOT_H - y, x];
    case 2:
      return [LOT_W - x, LOT_H - y];
    case 3:
      return [y, LOT_W - x];
    default:
      return [x, y];
  }
}

export function fromView(vx: number, vy: number, rot: Rot): [number, number] {
  switch (rot) {
    case 1:
      return [vy, LOT_H - vx];
    case 2:
      return [LOT_W - vx, LOT_H - vy];
    case 3:
      return [LOT_W - vy, vx];
    default:
      return [vx, vy];
  }
}

/** A direction (not a point) turned for the camera. */
export function turnVector(nx: number, ny: number, quarter: number): [number, number] {
  let a = nx;
  let b = ny;
  for (let i = 0; i < ((quarter % 4) + 4) % 4; i++) [a, b] = [-b, a];
  return [a, b];
}

/** The size of the lot in view tiles. */
export const viewSize = (rot: Rot): [number, number] => (rot % 2 ? [LOT_H, LOT_W] : [LOT_W, LOT_H]);

/** A view point at a height (units) on screen. */
export function project(vx: number, vy: number, z: number): [number, number] {
  return [((vx - vy) * TW) / 2, ((vx + vy) * TH) / 2 - z * ZU];
}

/** The view point at a height under a screen point. */
export function unproject(sx: number, sy: number, z: number): [number, number] {
  const a = sx / (TW / 2);
  const b = (sy + z * ZU) / (TH / 2);
  return [(a + b) / 2, (b - a) / 2];
}

/** The screen box the lot fills (with room for walls and three floors up). */
export function lotBounds(rot: Rot): { x0: number; y0: number; x1: number; y1: number } {
  const [w, h] = viewSize(rot);
  return { x0: (-h * TW) / 2, x1: (w * TW) / 2, y0: -(LEVEL_H * 2 + WALL_H) * ZU - 10, y1: ((w + h) * TH) / 2 + LEVEL_H * ZU + 10 };
}

export interface Camera {
  /** The screen point (before zoom) at the middle of the canvas. */
  cx: number;
  cy: number;
  zoom: number;
}

export const MIN_ZOOM = 0.3;
export const MAX_ZOOM = 4;

/** The camera that shows the whole lot in a canvas of this size. */
export function fitCamera(rot: Rot, width: number, height: number): Camera {
  const b = lotBounds(rot);
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.min(width / (b.x1 - b.x0), height / (b.y1 - b.y0)) * 0.98));
  return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 + 20, zoom };
}

/** Canvas pixel → screen point (before zoom), and back. */
export const fromCanvas = (cam: Camera, w: number, h: number, px: number, py: number): [number, number] => [(px - w / 2) / cam.zoom + cam.cx, (py - h / 2) / cam.zoom + cam.cy];
export const toCanvas = (cam: Camera, w: number, h: number, sx: number, sy: number): [number, number] => [(sx - cam.cx) * cam.zoom + w / 2, (sy - cam.cy) * cam.zoom + h / 2];

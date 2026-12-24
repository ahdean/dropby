/**
 * Pictures of people for every screen: a look in (src/lib/adventure/looks.ts),
 * an image out (drawn by people-art.ts, made once per look): the full body or
 * the portrait, in full detail or smaller, and tiny versions for the films.
 * Someone who hasn't made their character yet shows as a grey figure. Rook
 * and Gran, from the story, are people too.
 */
import type { Sprite } from "@/components/mara/sprites";
import { EXAMPLES, GRAN_LOOK, ROOK_LOOK, type Look } from "@/lib/adventure/looks";
import { LOW, VIEWS, personRaster, personSmall, type Raster, type ViewName } from "./people-art";

/** The figure shown for someone not made yet (in grey). */
const NOBODY = EXAMPLES[5].look;

export type Quality = "high" | "low";

/** A person's picture: the full body or the portrait, in full detail or smaller. */
export function lookRaster(look: Look | null, view: ViewName = "full", quality: Quality = "high"): Raster {
  return look ? personRaster(look, view, quality) : personRaster(NOBODY, view, quality, true);
}

/** The size in pixels of a picture. */
export function rasterSize(view: ViewName, quality: Quality): [number, number] {
  const v = VIEWS[view];
  const k = v.scale * (quality === "low" ? LOW : 1);
  return [Math.round(v.w * k), Math.round(v.h * k)];
}

/** A part of a picture, in its pixels. */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The part of full-body pictures with people in it, the same for all of them (so they keep their sizes next to each other), with a little room round it. */
export function figureCrop(looks: Look[], quality: Quality = "high"): Crop {
  const [w, h] = rasterSize("full", quality);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (const look of looks) {
    const { data } = lookRaster(look, "full", quality);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
  }
  if (x1 < x0) return { x: 0, y: 0, w, h };
  const room = 4;
  // the same room on both sides of the middle, so everyone stands in the middle of their tile
  const half = Math.min(w / 2, Math.max(w / 2 - x0, x1 + 1 - w / 2) + room);
  const top = Math.max(0, y0 - room);
  return { x: Math.floor(w / 2 - half), y: top, w: Math.ceil(half * 2), h: Math.min(h, y1 + 1 + room) - top };
}

/** A person tiny (29 × 53), as pixel rows and colours, for the films. */
export function lookSmall(look: Look | null): { art: Sprite; palette: Record<string, string> } {
  return look ? personSmall(look) : personSmall(NOBODY, true);
}

/** Rook and Gran, tiny, for the films. */
export const rookSmall = () => personSmall(ROOK_LOOK);
export const granSmall = () => personSmall(GRAN_LOOK);

/** A picture as a canvas (in the browser), to stamp into a game. */
export function rasterCanvas(r: Raster): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = r.w;
  c.height = r.h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), 0, 0);
  return c;
}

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

"use client";

import { useEffect, useRef } from "react";
import { lookKey, type Look } from "@/lib/adventure/looks";
import { lookRaster, rasterSize } from "./hero-art";
import type { ViewName } from "./people-art";

/**
 * A person's picture: the full body or the portrait (chest up), drawn into a
 * canvas. Big pictures use every pixel; small ones a lighter version. `size`
 * is the width; someone not made yet shows in grey.
 */
export function PersonPicture({
  look,
  view = "full",
  size,
  fluid = false,
  title,
  className = "",
}: {
  look: Look | null;
  view?: ViewName;
  /** The width it's shown at (or about, with `fluid`). */
  size: number;
  /** Fill the width of what it's in. */
  fluid?: boolean;
  title?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const quality = size <= 96 ? "low" : "high";
  const [w, h] = rasterSize(view, quality);
  const key = look ? lookKey(look) : "nobody";
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const r = lookRaster(look, view, quality);
    c.width = r.w;
    c.height = r.h;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), 0, 0);
    // crisp pixels when shown bigger than drawn, smooth when shown smaller
    c.style.imageRendering = size * (window.devicePixelRatio || 1) >= r.w * 0.95 ? "pixelated" : "auto";
    // the look is known by its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, view, quality, size]);
  return <canvas ref={ref} width={w} height={h} role="img" aria-label={title ?? "A character"} title={title} className={`block shrink-0 ${className}`} style={fluid ? { width: "100%", height: "auto" } : { width: size, height: (size * h) / w }} />;
}

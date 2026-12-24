"use client";

import { useEffect, useRef } from "react";
import { lookKey, type Look } from "@/lib/adventure/looks";
import { lookRaster, lookReady, rasterCanvas, rasterSize, type Crop } from "./hero-art";
import type { ViewName } from "./people-art";

/** Fine pictures still to be drawn: one at a time, once nothing has changed for a moment, so sliders stay quick. */
const waiting = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
function whenQuiet(job: () => void): () => void {
  const next = () => {
    const first = waiting.values().next().value;
    if (!first) return;
    waiting.delete(first);
    first();
    if (waiting.size) timer = setTimeout(next, 20);
  };
  waiting.add(job);
  clearTimeout(timer);
  timer = setTimeout(next, 140);
  return () => waiting.delete(job);
}

/**
 * A person's picture: the full body or the portrait (chest up), drawn into a
 * canvas. Big pictures use every pixel (a full body in half as many first,
 * until the fine one is drawn); small ones a lighter version. `size`
 * is the width; someone not made yet shows in grey.
 */
export function PersonPicture({
  look,
  view = "full",
  size,
  fluid = false,
  crop,
  title,
  className = "",
}: {
  look: Look | null;
  view?: ViewName;
  /** The width it's shown at (or about, with `fluid`). */
  size: number;
  /** Fill the width of what it's in. */
  fluid?: boolean;
  /** Only this part of it, in the picture's own pixels. */
  crop?: Crop;
  title?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const quality = size <= 96 ? "low" : "high";
  const [fullW, fullH] = rasterSize(view, quality);
  const { x, y, w, h } = crop ?? { x: 0, y: 0, w: fullW, h: fullH };
  const key = look ? lookKey(look) : "nobody";
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.width = w;
    c.height = h;
    // crisp pixels when shown bigger than drawn, smooth when shown smaller
    c.style.imageRendering = size * (window.devicePixelRatio || 1) >= w * 0.95 ? "pixelated" : "auto";
    const show = () => {
      const r = lookRaster(look, view, quality);
      ctx.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), -x, -y);
    };
    if (quality !== "high" || view !== "full" || lookReady(look, view, quality)) {
      show();
      return;
    }
    const rough = rasterCanvas(lookRaster(look, view, "mid"));
    if (rough) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(rough, -x, -y, fullW, fullH);
    }
    const drop = whenQuiet(show);
    return () => {
      drop();
    };
    // the look is known by its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, view, quality, size, x, y, w, h, fullW, fullH]);
  return <canvas ref={ref} width={w} height={h} role="img" aria-label={title ?? "A character"} title={title} className={`block shrink-0 ${className}`} style={fluid ? { width: "100%", height: "auto" } : { width: size, height: (size * h) / w }} />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { lookKey, type Look } from "@/lib/adventure/looks";
import { lookRaster, lookReady, rasterCanvas, rasterSize, type Crop } from "./hero-art";
import type { ViewName } from "./people-art";
import { askStill } from "./person-sprites";

/**
 * A person's picture: the full body or the portrait (chest up), drawn into a
 * canvas. Big pictures use every pixel, and are only ever shown sharp: while
 * one is being drawn (a worker does it) whoever was there before stays. Small
 * ones are a lighter version. `size` is the width (with `fit`, it fills the
 * box it's in instead, as big as goes); someone not made yet shows in grey.
 */
export function PersonPicture({
  look,
  view = "full",
  size,
  fluid = false,
  fit = false,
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
  /** As big as fits in the box it's in (which has its own height). */
  fit?: boolean;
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
  // the canvas's own size is set as each picture goes in (setting it wipes it), so this is only for the start
  const [first] = useState({ w, h });
  /** Which picture was asked for last, and which is showing. */
  const asked = useRef(0);
  const showing = useRef({ n: 0, view });
  useEffect(() => () => void (asked.current = -1), []);
  // how many times over each pixel is drawn, so a picture that's blown up by an odd amount keeps its pixels even
  const [times, setTimes] = useState(1);
  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!fit || !box) return;
    const measure = () => {
      const k = Math.min(box.clientWidth / w, box.clientHeight / h) * (window.devicePixelRatio || 1);
      setTimes(k > 0 ? Math.min(4, Math.max(1, Math.ceil(k))) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [fit, w, h]);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const n = (asked.current = Math.max(0, asked.current) + 1);
    const show = () => {
      // (gone from the page by now, or someone newer is there already)
      if (asked.current < 0 || showing.current.n > n) return;
      showing.current = { n, view };
      c.width = w * times;
      c.height = h * times;
      // crisp pixels when shown bigger than drawn, smooth when shown smaller
      c.style.imageRendering = !fit && size * (window.devicePixelRatio || 1) >= w * 0.95 ? "pixelated" : "auto";
      const r = lookRaster(look, view, quality);
      const fine = times > 1 ? rasterCanvas(r) : null;
      if (fine) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fine, -x * times, -y * times, r.w * times, r.h * times);
      } else ctx.putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), -x, -y);
    };
    if (quality !== "high" || lookReady(look, view, quality)) return show();
    // (a full body isn't left where a portrait goes)
    if (showing.current.view !== view) ctx.clearRect(0, 0, c.width, c.height);
    return askStill(look, view, quality, true, show);
    // the look is known by its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, view, quality, size, x, y, w, h, fullW, fullH, fit, times]);
  return <canvas ref={ref} width={first.w} height={first.h} role="img" aria-label={title ?? "A character"} title={title} className={`block shrink-0 ${className}`} style={fit ? { width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom" } : fluid ? { width: "100%", height: "auto", aspectRatio: `${w} / ${h}` } : { width: size, height: (size * h) / w }} />;
}

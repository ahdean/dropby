"use client";

import { useEffect, useRef } from "react";

const OUTLINE = "#1a120c";
const kept = new Map<string, HTMLCanvasElement>();

/**
 * An emoji redrawn as pixel art: painted large, then each dot takes the
 * average colour of its patch (kept only if the patch is mostly filled),
 * the colours are stepped like an old palette, and a dark outline goes round
 * the shape. The result is `dots` + 2 pixels square.
 */
function pixelate(emoji: string, dots: number): HTMLCanvasElement {
  const key = `${emoji}|${dots}`;
  const done = kept.get(key);
  if (done) return done;
  const big = 4;
  const n = dots * big;
  const src = document.createElement("canvas");
  src.width = n;
  src.height = n;
  const s = src.getContext("2d", { willReadFrequently: true })!;
  s.textAlign = "center";
  s.textBaseline = "middle";
  s.font = `${Math.round(n * 0.86)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  s.fillText(emoji, n / 2, n / 2 + n * 0.05);
  const data = s.getImageData(0, 0, n, n).data;
  const cells: ([number, number, number] | null)[] = [];
  for (let cy = 0; cy < dots; cy++)
    for (let cx = 0; cx < dots; cx++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let y = 0; y < big; y++)
        for (let x = 0; x < big; x++) {
          const i = ((cy * big + y) * n + cx * big + x) * 4;
          const al = data[i + 3] / 255;
          r += data[i] * al;
          g += data[i + 1] * al;
          b += data[i + 2] * al;
          a += al;
        }
      cells.push(a / (big * big) > 0.45 ? [r / a, g / a, b / a] : null);
    }
  const out = document.createElement("canvas");
  out.width = dots + 2;
  out.height = dots + 2;
  const o = out.getContext("2d")!;
  const step = (v: number) => Math.min(255, Math.round(v / 24) * 24);
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < dots && y < dots ? cells[y * dots + x] : null);
  for (let y = -1; y <= dots; y++)
    for (let x = -1; x <= dots; x++) {
      const p = at(x, y);
      if (p) o.fillStyle = `rgb(${step(p[0])},${step(p[1])},${step(p[2])})`;
      else if (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) o.fillStyle = OUTLINE;
      else continue;
      o.fillRect(x + 1, y + 1, 1, 1);
    }
  kept.set(key, out);
  return out;
}

/** An emoji as a pixel-art sprite, `size` pixels square (turned round with `flip`). */
export function PixelEmoji({ emoji, size, dots = 24, flip = false, label, className = "" }: { emoji: string; size: number; dots?: number; flip?: boolean; label?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, dots + 2, dots + 2);
    c.drawImage(pixelate(emoji, dots), 0, 0);
  }, [emoji, dots]);
  return (
    <canvas
      ref={ref}
      width={dots + 2}
      height={dots + 2}
      className={`block ${className}`}
      style={{ width: size, height: size, imageRendering: "pixelated", transform: flip ? "scaleX(-1)" : undefined }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

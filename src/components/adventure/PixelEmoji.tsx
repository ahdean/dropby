"use client";

import { useEffect, useRef } from "react";
import { toPixels } from "./pixel-paint";
import { paintCritter } from "./wild-critters";

const kept = new Map<string, HTMLCanvasElement>();

/** An emoji, or one of Wild Life's drawn critters (wild-critters.ts), as pixel art `dots` across (kept once made). */
function pixelate(emoji: string, critter: string | null | undefined, dots: number): HTMLCanvasElement {
  const key = `${critter ?? emoji}|${dots}`;
  const done = kept.get(key);
  if (done) return done;
  const out = critter
    ? toPixels((c, n) => paintCritter(c, critter, n), dots, "main")
    : toPixels(
        (s, n) => {
          s.textAlign = "center";
          s.textBaseline = "middle";
          s.font = `${Math.round(n * 0.86)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
          s.fillText(emoji, n / 2, n / 2 + n * 0.05);
        },
        dots,
        "average",
      );
  kept.set(key, out);
  return out;
}

/**
 * An emoji redrawn as pixel art (or, given `critter`, a whole animal drawn
 * for Wild Life), `size` pixels square, turned round with `flip`. A drawn
 * critter gets as many dots as fit evenly: one screen pixel a dot when
 * small, two when big.
 */
export function PixelEmoji({
  emoji,
  critter,
  size,
  dots: wanted,
  flip = false,
  label,
  className = "",
}: {
  emoji: string;
  critter?: string | null;
  size: number;
  dots?: number;
  flip?: boolean;
  label?: string;
  className?: string;
}) {
  const dots = wanted ?? (critter ? (size >= 70 ? Math.round(size / 2) - 2 : Math.round(size) - 2) : 24);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, dots + 2, dots + 2);
    c.drawImage(pixelate(emoji, critter, dots), 0, 0);
  }, [emoji, critter, dots]);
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

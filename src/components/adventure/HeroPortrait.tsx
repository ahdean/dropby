"use client";

import { PixelArt } from "@/components/mara/PixelArt";
import type { Look } from "@/lib/adventure/looks";
import { lookBust, lookPalette, lookSprite } from "./hero-art";

/**
 * A person's pixel picture: head and shoulders (or the whole of them, with
 * `full`), or an empty dashed box while they haven't made their character.
 * `size` is the width.
 */
export function HeroPortrait({ look, size = 48, full = false, title, className = "" }: { look: Look | null; size?: number; full?: boolean; title?: string; className?: string }) {
  if (!look) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border-2 border-dashed border-current text-ink-faint ${className}`}
        style={{ width: size, height: Math.round((size * (full ? 32 : 20)) / 22) }}
        aria-label="Not made yet"
      >
        ?
      </span>
    );
  }
  return <PixelArt art={full ? lookSprite(look) : lookBust(look)} palette={lookPalette(look)} size={size} title={title} className={`pixelated ${className}`} />;
}

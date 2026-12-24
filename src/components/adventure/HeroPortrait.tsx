"use client";

import { PixelArt } from "@/components/mara/PixelArt";
import { hero } from "@/lib/adventure/heroes";
import { heroBust, heroPalette, heroSprite } from "./hero-art";

/**
 * A person's pixel picture: head and shoulders (or the whole of them, with
 * `full`), or an empty dashed square while none is chosen. `size` is the
 * width; an old animal hero's id shows the person it became.
 */
export function HeroPortrait({ id, size = 48, full = false, className = "" }: { id: string | null; size?: number; full?: boolean; className?: string }) {
  const h = hero(id);
  if (!h) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border-2 border-dashed border-current text-ink-faint ${className}`}
        style={{ width: size, height: size }}
        aria-label="Nobody chosen yet"
      >
        ?
      </span>
    );
  }
  return <PixelArt art={full ? heroSprite(h.id) : heroBust(h.id)} palette={heroPalette(h.id)} size={size} title={h.fullName} className={`pixelated ${className}`} />;
}

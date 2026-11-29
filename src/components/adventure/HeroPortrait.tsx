"use client";

import { PixelArt } from "@/components/mara/PixelArt";
import { hero, type HeroId } from "@/lib/adventure/heroes";
import { HERO_PALETTES, heroSprite } from "./hero-art";

/** A hero's pixel picture, or an empty dashed square while none is chosen. */
export function HeroPortrait({ id, size = 48, className = "" }: { id: HeroId | null; size?: number; className?: string }) {
  const h = hero(id);
  if (!h) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border-2 border-dashed border-current text-ink-faint ${className}`}
        style={{ width: size, height: size }}
        aria-label="No hero yet"
      >
        ?
      </span>
    );
  }
  return <PixelArt art={heroSprite(h.id)} palette={HERO_PALETTES[h.id]} size={size} title={h.name} className={`pixelated ${className}`} />;
}

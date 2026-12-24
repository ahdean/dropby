"use client";

import type { Look } from "@/lib/adventure/looks";
import { PersonPicture } from "./PersonPicture";

/**
 * A person's picture: the portrait, chest up (or the whole of them, with
 * `full`), or an empty dashed box while they haven't made their character.
 * `size` is the width.
 */
export function HeroPortrait({ look, size = 48, full = false, title, className = "" }: { look: Look | null; size?: number; full?: boolean; title?: string; className?: string }) {
  if (!look) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border-2 border-dashed border-current text-ink-faint ${className}`}
        style={{ width: size, height: Math.round(size * (full ? 374 / 200 : 1)) }}
        aria-label="Not made yet"
      >
        ?
      </span>
    );
  }
  return <PersonPicture look={look} view={full ? "full" : "portrait"} size={size} title={title} className={className} />;
}

/**
 * Pictures of people for every screen: a look in (src/lib/adventure/looks.ts),
 * its pixel sprite and colours out (drawn by people-art.ts, made once per
 * look). Someone who hasn't made their character yet shows as a grey figure.
 * Rook and Gran, from the story, are people too.
 */
import type { Sprite } from "@/components/mara/sprites";
import { EXAMPLES, GRAN_LOOK, ROOK_LOOK, type Look } from "@/lib/adventure/looks";
import { greyPalette, personBust, personPalette, personSmall, personSprite } from "./people-art";

/** The figure shown for someone not made yet (in grey). */
const NOBODY = EXAMPLES[5].look;
const NOBODY_PALETTE = greyPalette(personPalette(NOBODY));

/** A person's full-body sprite (44 × 68), or a grey figure for nobody yet. */
export function lookSprite(look: Look | null): Sprite {
  return personSprite(look ?? NOBODY);
}

/** A person at half size (22 × 34), for small pictures (the films). */
export function lookSmall(look: Look | null): Sprite {
  return personSmall(look ?? NOBODY);
}

/** A person's head and shoulders (44 × 44). */
export function lookBust(look: Look | null): Sprite {
  return personBust(look ?? NOBODY);
}

/** The colours for a person's sprite. */
export function lookPalette(look: Look | null): Record<string, string> {
  return look ? personPalette(look) : NOBODY_PALETTE;
}

/** Rook and Gran at half size, for the films. */
export const ROOK = personSmall(ROOK_LOOK);
export const ROOK_PALETTE = personPalette(ROOK_LOOK);
export const GRAN = personSmall(GRAN_LOOK);
export const GRAN_PALETTE = personPalette(GRAN_LOOK);

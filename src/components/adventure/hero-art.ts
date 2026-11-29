/**
 * The heroes' pixel pictures (16 × 16), drawn in rows of letters like the
 * app's other pixel art: "." is empty, "k" the outline, and the other letters
 * are each hero's own colours (below). The lower body is shared; each animal
 * has its own head.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";
import type { HeroId } from "@/lib/adventure/heroes";

/** A cloak or robe over the body: c is the cloth, d the trim or belt. */
const BODY = [
  "...kkbbbbbbkk...",
  "..kcckbbbbkcck..",
  ".kcccckkkkcccck.",
  ".kccccddddcccck.",
  "..kcckk..kkcck..",
  "..kkk......kkk..",
];

/** A shield on the arm (the knight). */
const KNIGHT_BODY = [
  "...kkbbbbbbkk...",
  "..kcckbbbbkcckk.",
  ".kcccckkkkckddk.",
  ".kccccddddckddk.",
  "..kcckk..kkckk..",
  "..kkk......kkk..",
];

/** A shell instead of a cloak (the tortoise). */
const SHELL_BODY = [
  ".kddddkkkkddddk.",
  "kdcdcdcdcdcdcdck",
  "kddcddcddcddcddk",
  ".kdddddddddddk..",
  "..kaak....kaak..",
  "..kkk......kkk..",
];

const HEADS: Record<HeroId, string[]> = {
  "mara-ranger": [
    "..kk........kk..",
    ".kaak......kaak.",
    ".kabk......kbak.",
    ".kabk......kbak.",
    "..kak......kak..",
    "..kaakkkkkkaak..",
    ".kaaaaaaaaaaaak.",
    ".kaakaaaaaakaak.",
    ".kaaaaabbaaaaak.",
    "..kaaabppbaaak..",
  ],
  "bulldog-knight": [
    "................",
    "...kkkkkkkkkk...",
    "..kaaaaaaaaaak..",
    ".kkaaaaaaaaaakk.",
    ".kakaaaaaaaakak.",
    ".kkaakaaaakaakk.",
    "..kaaaaaaaaaak..",
    "..kabbbkkbbbak..",
    "..kbbbbbbbbbbk..",
    "..kbkbbbbbbkbk..",
  ],
  "alpaca-healer": [
    "....kk....kk....",
    "....kak..kak....",
    "...kkbbkkbbkk...",
    "..kbbbbbbbbbbk..",
    "..kbaaaaaaaabk..",
    "..kaakaaaakaak..",
    "..kaaaaaaaaaak..",
    "...kaaappaaak...",
    "....kaaaaaak....",
    "....kaaaaaak....",
  ],
  "owl-sage": [
    "..k..........k..",
    "..kk........kk..",
    "..kakkkkkkkkak..",
    ".kaaaaaaaaaaaak.",
    ".kawwwaaaawwwak.",
    ".kawkwaaaawkwak.",
    ".kawwwayyawwwak.",
    ".kaaaaayyaaaaak.",
    "..kabbbbbbbbak..",
    "..kbbbbbbbbbbk..",
  ],
  "fox-tinkerer": [
    ".k............k.",
    ".kk..........kk.",
    ".kak........kak.",
    ".kaak......kaak.",
    ".kaaakkkkkkaaak.",
    ".kaaaaaaaaaaaak.",
    ".kaakaaaaaakaak.",
    "..kaaaaaaaaaak..",
    "..kbbbbkkbbbbk..",
    "...kbbbbbbbbk...",
  ],
  "tortoise-guardian": [
    "................",
    "................",
    ".....kkkkkk.....",
    "....kaaaaaak....",
    "...kaaaaaaaak...",
    "...kakaaaakak...",
    "...kaaaaaaaak...",
    "...kaabbbbaak...",
    "....kaaaaaak....",
    ".....kaaaak.....",
  ],
  "rabbit-scout": [
    "...kk......kk...",
    "..kabk....kbak..",
    "..kabk....kbak..",
    "..kabk....kbak..",
    "..kabk....kbak..",
    "...kak....kak...",
    "..kkaakkkkaakk..",
    ".kaaaaaaaaaaaak.",
    ".kaakaaaaaakaak.",
    "..kaaaabpbaaak..",
  ],
  "raccoon-rogue": [
    "................",
    "..kk........kk..",
    ".kaak......kaak.",
    ".kaakkkkkkkkaak.",
    ".kaaaaaaaaaaaak.",
    ".kdddddaadddddk.",
    ".kddkddaaddkddk.",
    ".kaaaaaaaaaaaak.",
    "..kbbbbkkbbbbk..",
    "...kbbbbbbbbk...",
  ],
};

const BODIES: Partial<Record<HeroId, string[]>> = {
  "bulldog-knight": KNIGHT_BODY,
  "tortoise-guardian": SHELL_BODY,
};

/** Each hero's colours for its letters. */
export const HERO_PALETTES: Record<HeroId, Record<string, string>> = {
  "mara-ranger": { k: "#2b2321", a: "#b07a4a", b: "#e8cfa6", p: "#e89a9a", c: "#4f8a4b", d: "#8a5a2b" },
  "bulldog-knight": { k: "#2b2321", a: "#d9a066", b: "#f3e2c4", c: "#a7adb8", d: "#b5443b" },
  "alpaca-healer": { k: "#2b2321", a: "#f3ead8", b: "#fffaf0", p: "#e89a9a", c: "#e2ddea", d: "#d65b7a" },
  "owl-sage": { k: "#2b2321", a: "#8a6a4a", b: "#c9a77c", w: "#fffaf0", y: "#e9b949", c: "#6a5a9e", d: "#e9b949" },
  "fox-tinkerer": { k: "#2b2321", a: "#e07b39", b: "#fff3e0", c: "#4a78b5", d: "#6b4a2b" },
  "tortoise-guardian": { k: "#2b2321", a: "#7fae5b", b: "#c9e0a6", c: "#a87a4a", d: "#6b4a2b" },
  "rabbit-scout": { k: "#2b2321", a: "#a9a9b3", b: "#f2f2f5", p: "#e89a9a", c: "#c9453b", d: "#5a5a66" },
  "raccoon-rogue": { k: "#2b2321", a: "#8d8d96", b: "#e6e6ea", c: "#4a4a55", d: "#3a3a42" },
};

const SPRITES = Object.fromEntries(
  (Object.keys(HEADS) as HeroId[]).map((id) => [id, sprite([...HEADS[id], ...(BODIES[id] ?? BODY)])]),
) as Record<HeroId, Sprite>;

export function heroSprite(id: HeroId): Sprite {
  return SPRITES[id];
}

/**
 * The people's pixel pictures: each person's look (skin, hair, clothes,
 * extras), drawn by people-art.ts as a 16 × 24 sprite. Also Rook and Gran
 * from the story, and a plain grey stand-in for someone not chosen yet.
 */
import type { Sprite } from "@/components/mara/sprites";
import { personId, type HeroId } from "@/lib/adventure/heroes";
import { bust, personPalette, personSprite, type Look } from "./people-art";

const SKIN = {
  light: ["#f7d6bd", "#e2b394"],
  peach: ["#f0c19e", "#d89e77"],
  tan: ["#d9a272", "#ba8352"],
  brown: ["#a8704a", "#8a5634"],
  deep: ["#76482d", "#5b351f"],
} satisfies Record<string, [string, string]>;

export const LOOKS: Record<HeroId, Look> = {
  june: {
    skin: SKIN.light,
    freckles: true,
    hair: ["#b5502c", "#86361c"],
    hairStyle: "long",
    flower: ["#ff8fb1", "#ffd23f"],
    top: ["#f3ead2", "#d8ccae"],
    topStyle: "overalls",
    bottom: ["#5f9b4f", "#467a3a"],
    bottomStyle: "pants",
    detail: "#e9b949",
    shoes: "#6b4a2b",
  },
  theo: {
    skin: SKIN.tan,
    hair: ["#4a3020", "#33200f"],
    hairStyle: "messy",
    hat: { style: "beanie", colour: ["#e2a93b", "#b98320"] },
    beard: "stubble",
    top: ["#2f4f7f", "#22395e"],
    topStyle: "long",
    bottom: ["#5b6f8f", "#465873"],
    bottomStyle: "pants",
    shoes: "#3a2a20",
  },
  priya: {
    skin: SKIN.brown,
    hair: ["#241c22", "#120d10"],
    hairStyle: "braid",
    top: ["#e8735a", "#c85a44"],
    topStyle: "long",
    apron: "#fbf6ea",
    bottom: ["#5a4a6a", "#463857"],
    bottomStyle: "pants",
    earrings: "#e9b949",
    shoes: "#7a4a2a",
  },
  marcus: {
    skin: SKIN.deep,
    hair: ["#1c1718", "#0e0b0c"],
    hairStyle: "fade",
    beard: "full",
    top: ["#c23b32", "#962a23"],
    topStyle: "flannel",
    detail: "#3a1a18",
    bottom: ["#b89a6a", "#9a7e52"],
    bottomStyle: "pants",
    shoes: "#4a2f1d",
  },
  sofia: {
    skin: SKIN.tan,
    hair: ["#3a2418", "#24150c"],
    hairStyle: "curly",
    top: ["#7a4fb0", "#5c3a8a"],
    topStyle: "jacket",
    detail: "#f0e0ff",
    bottom: ["#2e2a3a", "#201d29"],
    bottomStyle: "skirt",
    earrings: "#e9b949",
    shoes: "#c9453b",
  },
  ezra: {
    skin: SKIN.light,
    hair: ["#e8c25a", "#c49a32"],
    hairStyle: "messy",
    glasses: "#7a4a2a",
    top: ["#5f8f5a", "#477043"],
    topStyle: "cardigan",
    detail: "#f2ead6",
    bottom: ["#6b5a4a", "#55473a"],
    bottomStyle: "pants",
    shoes: "#3a2a20",
  },
  mei: {
    skin: SKIN.peach,
    hair: ["#1f1a22", "#0f0c12"],
    hairStyle: "bob",
    top: ["#2fa3a0", "#1f7c7a"],
    topStyle: "jacket",
    detail: "#e9f7f6",
    bottom: ["#2b3a5a", "#1f2b45"],
    bottomStyle: "shorts",
    shoes: "#f2f2f2",
  },
  hank: {
    skin: SKIN.deep,
    hair: ["#e8e8ec", "#bdbdc4"],
    hairStyle: "bald",
    beard: "full",
    beardColour: "#ececf0",
    hat: { style: "bucket", colour: ["#8a8f98", "#6a6f78"] },
    top: ["#2a3550", "#1d2539"],
    topStyle: "coat",
    detail: "#e9b949",
    bottom: ["#5a5a62", "#45454c"],
    bottomStyle: "pants",
    shoes: "#2b2321",
  },
  rosa: {
    skin: SKIN.tan,
    freckles: true,
    hair: ["#3b2316", "#25150b"],
    hairStyle: "ponytail",
    hat: { style: "bandana", colour: ["#d0413a", "#a22e28"] },
    top: ["#f2f2f2", "#d6d6d6"],
    topStyle: "overalls",
    bottom: ["#3f6fb5", "#2f5590"],
    bottomStyle: "pants",
    detail: "#e9b949",
    shoes: "#3a2a20",
  },
  kai: {
    skin: SKIN.brown,
    hair: ["#4a2e1c", "#311c10"],
    hairStyle: "halfbun",
    top: ["#3bb5a6", "#2a8f82"],
    topStyle: "floral",
    detail: "#ffffff",
    bottom: ["#d8b67a", "#b8955a"],
    bottomStyle: "shorts",
    shoes: "#c9a06a",
  },
};

/** Rook, the friend in the story who sails off: a kid in a red cap. */
export const ROOK_LOOK: Look = {
  skin: SKIN.peach,
  hair: ["#2b2321", "#18130f"],
  hairStyle: "short",
  hat: { style: "cap", colour: ["#d0413a", "#a22e28"] },
  top: ["#4a78c2", "#365c99"],
  topStyle: "tee",
  bottom: ["#8a6a4a", "#6b5038"],
  bottomStyle: "shorts",
  shoes: "#f2f2f2",
};

/** Gran, who comes for them in her boat: yellow sou'wester and raincoat. */
export const GRAN_LOOK: Look = {
  skin: SKIN.light,
  hair: ["#d8d8de", "#b0b0b8"],
  hairStyle: "bob",
  hat: { style: "souwester", colour: ["#f2c230", "#c99a18"] },
  glasses: "#b07a2a",
  top: ["#e9b52a", "#c4911a"],
  topStyle: "coat",
  detail: "#8a6a2a",
  bottom: ["#3a4a5a", "#2b3846"],
  bottomStyle: "pants",
  shoes: "#2b2321",
};

/** Someone not chosen yet: a plain grey figure. */
const NOBODY: Look = {
  skin: ["#cfcfcf", "#b5b5b5"],
  hair: ["#9a9a9a", "#7a7a7a"],
  hairStyle: "short",
  top: ["#8a8a8a", "#6a6a6a"],
  topStyle: "tee",
  bottom: ["#7a7a7a", "#5e5e5e"],
  bottomStyle: "pants",
  shoes: "#5a5a5a",
};

const SPRITES = Object.fromEntries((Object.keys(LOOKS) as HeroId[]).map((id) => [id, personSprite(LOOKS[id])])) as Record<HeroId, Sprite>;
export const HERO_PALETTES = Object.fromEntries((Object.keys(LOOKS) as HeroId[]).map((id) => [id, personPalette(LOOKS[id])])) as Record<HeroId, Record<string, string>>;

export const ROOK = personSprite(ROOK_LOOK);
export const ROOK_PALETTE = personPalette(ROOK_LOOK);
export const GRAN = personSprite(GRAN_LOOK);
export const GRAN_PALETTE = personPalette(GRAN_LOOK);
const NOBODY_SPRITE = personSprite(NOBODY);
export const NOBODY_PALETTE = personPalette(NOBODY);

/** A person's full-body sprite (16 × 24); an old animal hero's id gives the person it became; none gives a grey figure. */
export function heroSprite(id: string | null | undefined): Sprite {
  const person = personId(id);
  return person ? SPRITES[person] : NOBODY_SPRITE;
}

/** A person's colours (grey for nobody). */
export function heroPalette(id: string | null | undefined): Record<string, string> {
  const person = personId(id);
  return person ? HERO_PALETTES[person] : NOBODY_PALETTE;
}

/** A person's head and shoulders, for portraits. */
export function heroBust(id: string | null | undefined): Sprite {
  return bust(heroSprite(id));
}

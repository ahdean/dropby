/**
 * How a player looks: a pixel person built from parts, each chosen from a
 * list (a skin tone, eyes, a mouth, a hair style and colour, a top, a
 * bottom, shoes, a hat, glasses, jewellery…). A look is just the number of
 * each choice, so it saves small and can be checked on the server; the
 * drawing is in src/components/adventure/people-art.ts.
 *
 * There are 50 example people (EXAMPLES) to start from: the ten townsfolk
 * first (the animal heroes of old adventures became them), then forty more.
 */
import { personId, type HeroId } from "./heroes";

export interface Choice {
  id: string;
  name: string;
}

export interface ColourChoice extends Choice {
  hex: string;
}

export interface SkinChoice extends Choice {
  hex: string;
  shade: string;
}

const choices = <T extends string>(names: Record<T, string>): (Choice & { id: T })[] => (Object.entries(names) as [T, string][]).map(([id, name]) => ({ id, name }));

export const SKINS: SkinChoice[] = [
  { id: "porcelain", name: "Porcelain", hex: "#ffe7d8", shade: "#f2c4ab" },
  { id: "fair", name: "Fair", hex: "#fdd9c0", shade: "#eab496" },
  { id: "light", name: "Light", hex: "#f6caa6", shade: "#e0a47f" },
  { id: "beige", name: "Beige", hex: "#ecb98f", shade: "#d1956b" },
  { id: "honey", name: "Honey", hex: "#dca473", shade: "#bc8053" },
  { id: "golden", name: "Golden", hex: "#cb915f", shade: "#a87044" },
  { id: "bronze", name: "Bronze", hex: "#b57b4d", shade: "#925c37" },
  { id: "brown", name: "Brown", hex: "#98623d", shade: "#77472a" },
  { id: "deep", name: "Deep", hex: "#7a4a2d", shade: "#5d3520" },
  { id: "ebony", name: "Ebony", hex: "#5e3923", shade: "#452818" },
];

export const EYES = choices({ bright: "Bright", lashes: "Lashes", sparkly: "Sparkly", gentle: "Gentle", sleepy: "Sleepy" });

export const EYE_COLOURS: ColourChoice[] = [
  { id: "brown", name: "Brown", hex: "#7a4326" },
  { id: "dark", name: "Dark", hex: "#3a2622" },
  { id: "hazel", name: "Hazel", hex: "#9a7430" },
  { id: "green", name: "Green", hex: "#3f9a5a" },
  { id: "blue", name: "Blue", hex: "#3f86d8" },
  { id: "grey", name: "Grey", hex: "#7f8fa3" },
  { id: "violet", name: "Violet", hex: "#8463d6" },
];

export const MOUTHS = choices({ smile: "Smile", big: "Big smile", grin: "Grin", open: "Open", calm: "Calm", lips: "Rosy lips" });

export const CHEEKS = choices({ plain: "Plain", blush: "Blush", freckles: "Freckles", both: "Freckles & blush", mark: "Beauty mark", rosy: "Rosy" });

export const HAIRS = choices({
  side: "Side part",
  quiff: "Quiff",
  messy: "Messy",
  buzz: "Buzz cut",
  curlyShort: "Short curls",
  pixie: "Pixie",
  bob: "Bob",
  long: "Long",
  waves: "Long waves",
  ponytail: "Ponytail",
  bun: "Top bun",
  twin: "Twin tails",
  braid: "Side braid",
  halfUp: "Half up",
  afro: "Afro",
  curls: "Long curls",
  shoulder: "Shoulder length",
  bald: "Bald",
});

export const HAIR_COLOURS: ColourChoice[] = [
  { id: "black", name: "Black", hex: "#2f2a33" },
  { id: "espresso", name: "Espresso", hex: "#4c3027" },
  { id: "brown", name: "Brown", hex: "#6e4530" },
  { id: "chestnut", name: "Chestnut", hex: "#8c4f2b" },
  { id: "auburn", name: "Auburn", hex: "#a8432c" },
  { id: "ginger", name: "Ginger", hex: "#d66d2e" },
  { id: "strawberry", name: "Strawberry", hex: "#e2a074" },
  { id: "honey", name: "Honey blonde", hex: "#e6b95e" },
  { id: "platinum", name: "Platinum", hex: "#f1e5c5" },
  { id: "silver", name: "Silver", hex: "#c8c8d2" },
  { id: "pink", name: "Pink", hex: "#f39bbb" },
  { id: "lavender", name: "Lavender", hex: "#b79ce8" },
  { id: "blue", name: "Blue", hex: "#6fa8e6" },
  { id: "mint", name: "Mint", hex: "#86d4b0" },
];

export const FACIAL_HAIR = choices({ none: "None", stubble: "Stubble", moustache: "Moustache", short: "Short beard", full: "Full beard" });

export const TOPS = choices({
  tee: "T-shirt",
  striped: "Striped tee",
  tank: "Tank top",
  blouse: "Blouse",
  shirt: "Button-up",
  hoodie: "Hoodie",
  sweater: "Sweater",
  cardigan: "Cardigan",
  plaid: "Plaid shirt",
  jacket: "Jacket",
  overalls: "Overalls",
  sundress: "Sundress",
  dress: "Dress",
  coat: "Coat",
});

export const BOTTOMS = choices({ trousers: "Trousers", shorts: "Shorts", skirt: "Skirt", long: "Long skirt" });

export const SHOES = choices({ sneakers: "Sneakers", boots: "Boots", flats: "Flats" });

export const HATS = choices({
  none: "None",
  beanie: "Beanie",
  cap: "Cap",
  sun: "Sun hat",
  beret: "Beret",
  bucket: "Bucket hat",
  bandana: "Bandana",
  headband: "Headband",
  bow: "Bow",
  crown: "Flower crown",
  flower: "Flower",
});

export const GLASSES = choices({ none: "None", round: "Round", square: "Square", sun: "Sunglasses" });

export const JEWELLERY = choices({ none: "None", earrings: "Earrings", necklace: "Necklace", both: "Both" });

/** Colours for clothes, shoes and hats. */
export const CLOTH_COLOURS: ColourChoice[] = [
  { id: "white", name: "White", hex: "#f3f0ea" },
  { id: "cream", name: "Cream", hex: "#efdfbd" },
  { id: "black", name: "Black", hex: "#35313b" },
  { id: "grey", name: "Grey", hex: "#8e939e" },
  { id: "navy", name: "Navy", hex: "#2f406f" },
  { id: "denim", name: "Denim", hex: "#4f76b4" },
  { id: "sky", name: "Sky", hex: "#8cc4ee" },
  { id: "teal", name: "Teal", hex: "#2f9c96" },
  { id: "mint", name: "Mint", hex: "#9fe2c4" },
  { id: "forest", name: "Forest", hex: "#3f7c47" },
  { id: "olive", name: "Olive", hex: "#8b9146" },
  { id: "mustard", name: "Mustard", hex: "#e3b43d" },
  { id: "peach", name: "Peach", hex: "#f8b892" },
  { id: "coral", name: "Coral", hex: "#ef705f" },
  { id: "red", name: "Red", hex: "#cc373d" },
  { id: "rose", name: "Rose", hex: "#f290b3" },
  { id: "lilac", name: "Lilac", hex: "#c6a8ec" },
  { id: "purple", name: "Purple", hex: "#7b4cb2" },
  { id: "brown", name: "Brown", hex: "#8a5a3a" },
  { id: "tan", name: "Tan", hex: "#cba57d" },
];

/** Each part of a look, the list it's chosen from, and what the creator calls it. */
export const LOOK_PARTS = {
  skin: { label: "Skin", list: SKINS },
  eyes: { label: "Eyes", list: EYES },
  eyeColour: { label: "Eye colour", list: EYE_COLOURS },
  mouth: { label: "Mouth", list: MOUTHS },
  cheeks: { label: "Cheeks", list: CHEEKS },
  hair: { label: "Hair", list: HAIRS },
  hairColour: { label: "Hair colour", list: HAIR_COLOURS },
  facialHair: { label: "Beard", list: FACIAL_HAIR },
  top: { label: "Top", list: TOPS },
  topColour: { label: "Top colour", list: CLOTH_COLOURS },
  bottom: { label: "Bottom", list: BOTTOMS },
  bottomColour: { label: "Bottom colour", list: CLOTH_COLOURS },
  shoes: { label: "Shoes", list: SHOES },
  shoeColour: { label: "Shoe colour", list: CLOTH_COLOURS },
  hat: { label: "Hat", list: HATS },
  hatColour: { label: "Hat colour", list: CLOTH_COLOURS },
  glasses: { label: "Glasses", list: GLASSES },
  jewellery: { label: "Jewellery", list: JEWELLERY },
} as const;

export type LookPart = keyof typeof LOOK_PARTS;
export const LOOK_PART_IDS = Object.keys(LOOK_PARTS) as LookPart[];

/** A look: which of each part's list (by its place in the list). */
export type Look = Record<LookPart, number>;

/** A look from anything (saved or sent): every part a whole number in range, anything else the first choice. */
export function normalizeLook(raw: unknown): Look {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = {} as Look;
  for (const part of LOOK_PART_IDS) {
    const n = r[part];
    const max = LOOK_PARTS[part].list.length - 1;
    out[part] = typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0;
  }
  return out;
}

/** A short text for a look, the same for the same look (to cache its picture). */
export function lookKey(look: Look): string {
  return LOOK_PART_IDS.map((p) => look[p].toString(36)).join(".");
}

/** The id of the choice a look has for a part ("long", "red"…). */
export function choiceId(look: Look, part: LookPart): string {
  return LOOK_PARTS[part].list[look[part]]?.id ?? LOOK_PARTS[part].list[0].id;
}

type Spec = Partial<Record<LookPart, string>>;

const DEFAULTS: Spec = {
  eyes: "bright",
  eyeColour: "brown",
  mouth: "smile",
  cheeks: "blush",
  facialHair: "none",
  bottom: "trousers",
  bottomColour: "denim",
  shoes: "sneakers",
  shoeColour: "brown",
  hat: "none",
  hatColour: "red",
  glasses: "none",
  jewellery: "none",
};

/** A look from choice ids ({ hair: "bob", hairColour: "black" … }); unknown ids are an error (so the examples can't go wrong quietly). */
export function lookOfIds(spec: Spec): Look {
  const out = {} as Look;
  const all = { ...DEFAULTS, ...spec };
  for (const part of LOOK_PART_IDS) {
    const id = all[part];
    const i = id === undefined ? 0 : LOOK_PARTS[part].list.findIndex((c) => c.id === id);
    if (i < 0) throw new Error(`No ${part} called "${id}"`);
    out[part] = i;
  }
  return out;
}

export interface Example {
  name: string;
  look: Look;
}

const ex = (name: string, spec: Spec): Example => ({ name, look: lookOfIds(spec) });

/**
 * Fifty people to start from: the ten townsfolk, then forty more, women and
 * men, of every skin tone, each dressed with colours that go together.
 */
export const EXAMPLES: Example[] = [
  // the ten townsfolk (the old animal heroes' people)
  ex("June", { skin: "fair", eyes: "lashes", eyeColour: "green", cheeks: "both", hair: "waves", hairColour: "auburn", top: "overalls", topColour: "cream", bottomColour: "forest", hat: "flower", hatColour: "rose", shoeColour: "brown" }),
  ex("Theo", { skin: "light", eyeColour: "hazel", cheeks: "plain", facialHair: "stubble", hair: "messy", hairColour: "chestnut", hat: "beanie", hatColour: "mustard", top: "sweater", topColour: "navy", bottomColour: "denim", shoes: "boots", shoeColour: "brown" }),
  ex("Priya", { skin: "golden", eyes: "lashes", eyeColour: "dark", mouth: "lips", hair: "braid", hairColour: "espresso", top: "blouse", topColour: "coral", bottom: "long", bottomColour: "cream", shoes: "flats", shoeColour: "mustard", jewellery: "earrings" }),
  ex("Marcus", { skin: "deep", eyeColour: "dark", cheeks: "plain", mouth: "big", facialHair: "full", hair: "buzz", hairColour: "black", top: "plaid", topColour: "red", bottomColour: "tan", shoes: "boots", shoeColour: "brown" }),
  ex("Sofia", { skin: "honey", eyes: "lashes", eyeColour: "brown", mouth: "big", hair: "curls", hairColour: "espresso", top: "jacket", topColour: "purple", bottom: "skirt", bottomColour: "black", shoes: "flats", shoeColour: "red", jewellery: "earrings" }),
  ex("Ezra", { skin: "fair", eyes: "gentle", eyeColour: "blue", cheeks: "plain", hair: "messy", hairColour: "honey", glasses: "round", top: "cardigan", topColour: "forest", bottomColour: "brown", shoeColour: "tan" }),
  ex("Mei", { skin: "light", eyes: "sparkly", eyeColour: "dark", hair: "bob", hairColour: "black", top: "hoodie", topColour: "teal", bottom: "shorts", bottomColour: "denim", shoeColour: "white" }),
  ex("Hank", { skin: "bronze", eyes: "gentle", eyeColour: "brown", cheeks: "plain", mouth: "calm", facialHair: "full", hair: "bald", hairColour: "silver", hat: "bucket", hatColour: "grey", top: "coat", topColour: "navy", bottomColour: "grey", shoes: "boots", shoeColour: "black" }),
  ex("Rosa", { skin: "beige", eyeColour: "brown", mouth: "grin", cheeks: "freckles", hair: "ponytail", hairColour: "chestnut", hat: "bandana", hatColour: "red", top: "overalls", topColour: "white", bottomColour: "denim", shoes: "boots", shoeColour: "brown" }),
  ex("Kai", { skin: "bronze", eyeColour: "dark", cheeks: "plain", mouth: "big", hair: "halfUp", hairColour: "black", top: "shirt", topColour: "sky", bottom: "shorts", bottomColour: "tan", shoeColour: "white", jewellery: "necklace" }),
  // forty more
  ex("Lila", { skin: "porcelain", eyes: "lashes", eyeColour: "blue", cheeks: "rosy", hair: "long", hairColour: "platinum", top: "sundress", topColour: "sky", shoes: "flats", shoeColour: "white", hat: "headband", hatColour: "white" }),
  ex("Omar", { skin: "brown", eyeColour: "dark", cheeks: "plain", facialHair: "short", hair: "side", hairColour: "black", top: "jacket", topColour: "olive", bottomColour: "black", shoeColour: "white" }),
  ex("Hana", { skin: "fair", eyes: "sparkly", eyeColour: "brown", hair: "twin", hairColour: "pink", hatColour: "white", top: "striped", topColour: "rose", bottom: "skirt", bottomColour: "white", shoes: "flats", shoeColour: "rose" }),
  ex("Felix", { skin: "light", eyeColour: "green", cheeks: "freckles", hair: "quiff", hairColour: "ginger", top: "tee", topColour: "mustard", bottomColour: "denim", shoeColour: "white" }),
  ex("Zara", { skin: "deep", eyes: "lashes", eyeColour: "brown", mouth: "lips", hair: "afro", hairColour: "black", top: "tank", topColour: "mustard", bottom: "long", bottomColour: "teal", shoes: "flats", shoeColour: "tan", jewellery: "both" }),
  ex("Leo", { skin: "honey", eyeColour: "hazel", cheeks: "plain", mouth: "grin", hair: "curlyShort", hairColour: "brown", top: "hoodie", topColour: "red", bottomColour: "grey", shoeColour: "black" }),
  ex("Nia", { skin: "ebony", eyes: "sparkly", eyeColour: "dark", mouth: "big", hair: "bun", hairColour: "black", top: "dress", topColour: "coral", shoes: "flats", shoeColour: "cream", jewellery: "earrings" }),
  ex("Ben", { skin: "fair", eyes: "gentle", eyeColour: "grey", cheeks: "plain", facialHair: "short", hair: "side", hairColour: "brown", top: "sweater", topColour: "cream", bottomColour: "navy", shoes: "boots", shoeColour: "brown" }),
  ex("Ava", { skin: "light", eyes: "lashes", eyeColour: "hazel", hair: "waves", hairColour: "honey", top: "cardigan", topColour: "lilac", bottom: "skirt", bottomColour: "cream", shoes: "flats", shoeColour: "brown", hat: "bow", hatColour: "lilac" }),
  ex("Sam", { skin: "beige", eyeColour: "brown", cheeks: "plain", hair: "messy", hairColour: "black", top: "tee", topColour: "teal", bottom: "shorts", bottomColour: "olive", shoeColour: "white", hat: "cap", hatColour: "navy" }),
  ex("Iris", { skin: "porcelain", eyes: "gentle", eyeColour: "violet", hair: "pixie", hairColour: "lavender", top: "blouse", topColour: "white", bottom: "trousers", bottomColour: "purple", shoes: "flats", shoeColour: "black", jewellery: "earrings" }),
  ex("Jonah", { skin: "golden", eyeColour: "dark", cheeks: "plain", mouth: "big", hair: "shoulder", hairColour: "espresso", top: "plaid", topColour: "forest", bottomColour: "denim", shoes: "boots", shoeColour: "tan" }),
  ex("Maya", { skin: "bronze", eyes: "lashes", eyeColour: "brown", cheeks: "rosy", hair: "long", hairColour: "espresso", top: "striped", topColour: "navy", bottom: "skirt", bottomColour: "red", shoes: "flats", shoeColour: "navy" }),
  ex("Luca", { skin: "light", eyeColour: "brown", cheeks: "plain", facialHair: "stubble", hair: "quiff", hairColour: "espresso", top: "shirt", topColour: "white", bottomColour: "navy", shoes: "boots", shoeColour: "brown" }),
  ex("Elena", { skin: "beige", eyes: "lashes", eyeColour: "green", mouth: "lips", hair: "halfUp", hairColour: "auburn", top: "sweater", topColour: "mustard", bottom: "long", bottomColour: "brown", shoes: "boots", shoeColour: "brown" }),
  ex("Diego", { skin: "golden", eyeColour: "brown", cheeks: "plain", mouth: "grin", facialHair: "moustache", hair: "side", hairColour: "black", top: "tee", topColour: "coral", bottomColour: "tan", shoeColour: "white" }),
  ex("Chloe", { skin: "fair", eyes: "sparkly", eyeColour: "blue", cheeks: "both", hair: "ponytail", hairColour: "strawberry", hatColour: "mint", top: "hoodie", topColour: "mint", bottom: "skirt", bottomColour: "navy", shoeColour: "white" }),
  ex("Ari", { skin: "honey", eyes: "gentle", eyeColour: "hazel", cheeks: "plain", hair: "curlyShort", hairColour: "black", glasses: "square", top: "cardigan", topColour: "grey", bottomColour: "black", shoeColour: "brown" }),
  ex("Noor", { skin: "brown", eyes: "lashes", eyeColour: "dark", mouth: "lips", cheeks: "mark", hair: "long", hairColour: "black", top: "dress", topColour: "teal", shoes: "flats", shoeColour: "mustard", jewellery: "both" }),
  ex("Finn", { skin: "porcelain", eyeColour: "blue", cheeks: "freckles", hair: "messy", hairColour: "ginger", top: "striped", topColour: "navy", bottomColour: "tan", shoeColour: "navy", hat: "beanie", hatColour: "red" }),
  ex("Ruby", { skin: "light", eyes: "lashes", eyeColour: "brown", mouth: "lips", hair: "bob", hairColour: "auburn", top: "coat", topColour: "red", bottomColour: "black", shoes: "boots", shoeColour: "black", hat: "beret", hatColour: "black" }),
  ex("Mateo", { skin: "bronze", eyeColour: "dark", cheeks: "plain", mouth: "big", hair: "curlyShort", hairColour: "espresso", top: "jacket", topColour: "denim", bottomColour: "black", shoeColour: "white" }),
  ex("Yuki", { skin: "porcelain", eyes: "sparkly", eyeColour: "dark", cheeks: "rosy", hair: "bun", hairColour: "black", top: "sweater", topColour: "rose", bottom: "skirt", bottomColour: "grey", shoes: "flats", shoeColour: "white" }),
  ex("Oscar", { skin: "fair", eyes: "gentle", eyeColour: "green", cheeks: "plain", facialHair: "full", hair: "shoulder", hairColour: "strawberry", top: "plaid", topColour: "teal", bottomColour: "brown", shoes: "boots", shoeColour: "brown" }),
  ex("Amara", { skin: "deep", eyes: "lashes", eyeColour: "brown", mouth: "big", hair: "curls", hairColour: "black", top: "blouse", topColour: "mustard", bottom: "trousers", bottomColour: "white", shoes: "flats", shoeColour: "coral", jewellery: "earrings" }),
  ex("Jude", { skin: "ebony", eyeColour: "dark", cheeks: "plain", mouth: "grin", hair: "buzz", hairColour: "black", top: "hoodie", topColour: "grey", bottomColour: "black", shoeColour: "red" }),
  ex("Tess", { skin: "fair", eyes: "lashes", eyeColour: "grey", cheeks: "both", hair: "braid", hairColour: "honey", top: "overalls", topColour: "rose", bottom: "skirt", bottomColour: "denim", shoes: "boots", shoeColour: "brown", hat: "sun", hatColour: "cream" }),
  ex("Rafael", { skin: "honey", eyeColour: "brown", cheeks: "plain", facialHair: "short", hair: "quiff", hairColour: "brown", top: "shirt", topColour: "coral", bottomColour: "cream", shoes: "flats", shoeColour: "brown" }),
  ex("Lucy", { skin: "light", eyes: "sparkly", eyeColour: "green", hair: "twin", hairColour: "brown", hatColour: "red", top: "dress", topColour: "red", shoes: "flats", shoeColour: "black", hat: "bow" }),
  ex("Sven", { skin: "porcelain", eyes: "gentle", eyeColour: "blue", cheeks: "plain", facialHair: "full", hair: "long", hairColour: "platinum", top: "sweater", topColour: "grey", bottomColour: "navy", shoes: "boots", shoeColour: "brown" }),
  ex("Maeve", { skin: "porcelain", eyes: "lashes", eyeColour: "green", cheeks: "freckles", hair: "curls", hairColour: "ginger", top: "cardigan", topColour: "forest", bottom: "long", bottomColour: "cream", shoes: "boots", shoeColour: "brown", hat: "crown" }),
  ex("Kofi", { skin: "deep", eyeColour: "dark", cheeks: "plain", mouth: "big", facialHair: "stubble", hair: "curlyShort", hairColour: "black", top: "striped", topColour: "mustard", bottomColour: "navy", shoeColour: "white" }),
  ex("Isla", { skin: "fair", eyes: "sparkly", eyeColour: "blue", cheeks: "rosy", hair: "waves", hairColour: "blue", top: "tank", topColour: "white", bottom: "skirt", bottomColour: "sky", shoes: "flats", shoeColour: "white", jewellery: "necklace" }),
  ex("Tomas", { skin: "beige", eyes: "gentle", eyeColour: "brown", cheeks: "plain", hair: "side", hairColour: "chestnut", glasses: "round", top: "shirt", topColour: "olive", bottomColour: "tan", shoeColour: "brown" }),
  ex("Esme", { skin: "golden", eyes: "lashes", eyeColour: "hazel", mouth: "lips", hair: "pixie", hairColour: "black", top: "jacket", topColour: "black", bottom: "skirt", bottomColour: "rose", shoes: "boots", shoeColour: "black", jewellery: "earrings", glasses: "sun" }),
  ex("Hugo", { skin: "light", eyeColour: "hazel", cheeks: "plain", hair: "messy", hairColour: "mint", top: "tee", topColour: "black", bottomColour: "grey", shoeColour: "mint" }),
  ex("Leila", { skin: "beige", eyes: "lashes", eyeColour: "brown", cheeks: "mark", hair: "ponytail", hairColour: "espresso", hatColour: "mustard", top: "sundress", topColour: "mustard", shoes: "flats", shoeColour: "tan", jewellery: "earrings" }),
  ex("Wes", { skin: "brown", eyeColour: "brown", cheeks: "plain", mouth: "calm", facialHair: "moustache", hair: "side", hairColour: "espresso", top: "coat", topColour: "tan", bottomColour: "brown", shoes: "boots", shoeColour: "black", hat: "bucket", hatColour: "olive" }),
  ex("Cora", { skin: "honey", eyes: "sparkly", eyeColour: "green", cheeks: "both", hair: "afro", hairColour: "chestnut", top: "tee", topColour: "lilac", bottom: "shorts", bottomColour: "denim", shoeColour: "white", hat: "headband", hatColour: "mustard" }),
  ex("Arjun", { skin: "golden", eyeColour: "dark", cheeks: "plain", mouth: "big", facialHair: "short", hair: "quiff", hairColour: "black", top: "sweater", topColour: "teal", bottomColour: "cream", shoeColour: "brown" }),
];

/** The ten townsfolk, by the hero id an adventure may have saved (old animal ids included). */
const TOWNSFOLK: Record<HeroId, number> = { june: 0, theo: 1, priya: 2, marcus: 3, sofia: 4, ezra: 5, mei: 6, hank: 7, rosa: 8, kai: 9 };

/** The look of a townsperson chosen before there were custom looks. */
export function townsfolkLook(id: HeroId): Look {
  return EXAMPLES[TOWNSFOLK[id] ?? 0].look;
}

/** Rook, the kid from the story: a red cap and a sky-blue tee. */
export const ROOK_LOOK = lookOfIds({ skin: "light", eyeColour: "brown", cheeks: "blush", mouth: "big", hair: "messy", hairColour: "brown", hat: "cap", hatColour: "red", top: "tee", topColour: "sky", bottom: "shorts", bottomColour: "tan", shoeColour: "white" });

/** Gran, who sails: a silver bob, round glasses and yellow oilskins. */
export const GRAN_LOOK = lookOfIds({ skin: "fair", eyes: "gentle", eyeColour: "blue", mouth: "smile", hair: "bob", hairColour: "silver", glasses: "round", hat: "bucket", hatColour: "mustard", top: "coat", topColour: "mustard", bottomColour: "navy", shoes: "boots", shoeColour: "navy" });

/** How a player looks: the look they made, or the townsperson they chose in an older adventure; null before either. */
export function lookOf(p: { look?: Look | null; hero?: string | null } | null | undefined): Look | null {
  if (!p) return null;
  if (p.look) return p.look;
  const id = personId(p.hero ?? null);
  return id ? townsfolkLook(id) : null;
}

/** A random look: a random choice of every part (the creator's "Surprise me"). */
export function randomLook(random: () => number = Math.random): Look {
  const out = {} as Look;
  for (const part of LOOK_PART_IDS) out[part] = Math.floor(random() * LOOK_PARTS[part].list.length);
  // mostly no hat, glasses or beard, so a surprise still looks like someone
  if (random() < 0.6) out.hat = 0;
  if (random() < 0.7) out.glasses = 0;
  if (random() < 0.65) out.facialHair = 0;
  return out;
}

/**
 * How a character looks: a pixel person built from parts, each chosen from a
 * list (a body, a skin tone, eyes, a mouth, a hair style and colour, a top, a
 * bottom, shoes, a hat, glasses, jewellery…). Most lists have separate
 * choices for women and men (`for`); the creator shows only the ones for the
 * chosen body. A look is the id of each choice, so it saves small, survives
 * new choices being added, and can be checked on the server. The drawing is
 * in src/components/adventure/people-art.ts, from each choice's `p`.
 *
 * There are 50 example people (EXAMPLES): the ten townsfolk first (the animal
 * heroes of old adventures became them), then forty more.
 */
import { personId, type HeroId } from "./heroes";

export type Sex = "f" | "m";

export interface Choice {
  id: string;
  name: string;
  /** Only for this body (both when missing). */
  for?: Sex;
}

export interface ColourChoice extends Choice {
  hex: string;
}

export interface SkinChoice extends Choice {
  hex: string;
  shade: string;
}

// --- What the drawing needs to know about each choice ------------------------------------------

export interface HairP {
  crown?: "round" | "volume" | "flat" | "spiky" | "quiff" | "pomp" | "messy" | "curly" | "coily" | "buzz" | "bald" | "slick" | "mohawk" | "fauxhawk" | "fade" | "balding";
  fringe?: "open" | "blunt" | "side" | "curtain" | "middle" | "wispy" | "longSide" | "short" | "parted" | "slick" | "receding" | "none";
  length?: "crop" | "ear" | "chin" | "shoulder" | "chest" | "waist";
  texture?: "straight" | "wavy" | "curly" | "coily" | "locs";
  tie?: "ponyHigh" | "ponyLow" | "ponySide" | "bunTop" | "bunLow" | "spaceBuns" | "twin" | "twinLow" | "braidSide" | "braids" | "halfUp" | "manBun" | "topKnot" | "puff" | "mullet";
  /** Smaller or bigger than usual. */
  vol?: number;
}

export interface EyeP {
  shape?: "round" | "almond" | "narrow";
  /** Bigger or smaller than usual (1). */
  size?: number;
  /** The iris, against the white of the eye (1 usual). */
  iris?: number;
  /** How heavy the lashes are (0 none, 1 usual, 2 long). */
  lash?: number;
  /** A flick of lashes, or a winged line, at the outer corner. */
  flick?: "lash" | "wing";
  /** How far the upper lid comes down (0 open, 0.5 half shut). */
  lid?: number;
  /** Shut, smiling (^ ^). */
  closed?: boolean;
  /** The right eye shut. */
  wink?: boolean;
  glints?: "one" | "two" | "star" | "many";
  /** Lashes under the eye. */
  lower?: boolean;
  /** Tired shadows under the eyes. */
  bags?: boolean;
  brow?: "soft" | "straight" | "angled" | "raised" | "thick";
}

export interface MouthP {
  kind: "smile" | "wide" | "grin" | "open" | "laugh" | "o" | "smirk" | "pout" | "calm" | "soft" | "tongue" | "lips" | "kiss" | "toothy" | "side" | "content" | "cheeky" | "whistle";
  /** Wider or narrower than usual (1). */
  w?: number;
  lip?: string;
}

export interface TopP {
  sleeves: "none" | "straps" | "cap" | "short" | "elbow" | "long" | "puff" | "rolled" | "offShoulder";
  neck: "crew" | "v" | "scoop" | "square" | "collar" | "turtle" | "hood" | "boat" | "henley" | "polo" | "wrap" | "sailor";
  len: "crop" | "waist" | "hip" | "tunic" | "dress" | "midi" | "maxi" | "coat" | "longcoat";
  open?: "cardigan" | "jacket" | "zip" | "blazer" | "shirt";
  pattern?: "stripes" | "thin" | "plaid" | "gingham" | "dots" | "floral" | "hearts" | "stars" | "cable" | "raglan" | "quilted" | "denim" | "tiers" | "rib";
  extras?: ("buttons" | "pocket" | "pockets" | "belt" | "bow" | "tie" | "ruffle" | "apron" | "bib" | "vest" | "star" | "laces" | "drawstrings" | "doubleButtons" | "cuffs" | "hem" | "sash" | "patch" | "lapels" | "innerAccent" | "sleevesInner")[];
  /** How much a dress or coat spreads out below the waist. */
  flare?: number;
}

export interface BottomP {
  kind: "trousers" | "shorts" | "skirt";
  cut?: "slim" | "straight" | "wide" | "flare" | "leggings" | "jogger" | "cargo" | "suit" | "rolled" | "ripped" | "culottes" | "board";
  /** The hem of a skirt or shorts (a row). */
  hem?: number;
  style?: "aline" | "pleated" | "tiered" | "pencil" | "denim";
}

export interface ShoeP {
  kind: "sneakers" | "flats" | "maryjanes" | "ankleboots" | "kneeboots" | "sandals" | "heels" | "slipons" | "hightops" | "boots" | "workboots" | "loafers" | "dress";
}

export interface HatP {
  kind: string;
}

export interface GlassesP {
  kind: "round" | "oval" | "cateye" | "biground" | "square" | "rect" | "rimless" | "halfrim" | "thick" | "aviators" | "wayfarers" | "heart" | "sport" | "monocle";
  frame: string;
  /** Dark lenses (sunglasses), in this colour. */
  lens?: string;
}

export interface JewelP {
  ears?: "studs" | "hoops" | "drops" | "pearls";
  neck?: "necklace" | "pearls" | "choker" | "pendant" | "chain" | "dogtags" | "neckerchief" | "bowtie" | "scarf";
  wrist?: "watch";
}

export interface FaceP {
  marks: ("blush" | "rosy" | "freckles" | "noseFreckles" | "mark" | "markLow" | "dimples" | "heart" | "scar" | "bandaid" | "sun")[];
}

export interface BeardP {
  kind: string;
}

type With<P> = Choice & { p: P };

const c = <P>(id: string, name: string, forSex: Sex | undefined, p: P): With<P> => ({ id, name, ...(forSex ? { for: forSex } : {}), p });

// --- The lists -------------------------------------------------------------------------------

export const BODIES: Choice[] = [
  { id: "f", name: "Woman" },
  { id: "m", name: "Man" },
];

export const SKINS: SkinChoice[] = [
  { id: "porcelain", name: "Porcelain", hex: "#ffe9dc", shade: "#f3c7b0" },
  { id: "ivory", name: "Ivory", hex: "#fde0cb", shade: "#edbb9e" },
  { id: "fair", name: "Fair", hex: "#fcd6bb", shade: "#e8b192" },
  { id: "light", name: "Light", hex: "#f6caa6", shade: "#e0a47f" },
  { id: "peach", name: "Peach", hex: "#f3c09a", shade: "#db9a71" },
  { id: "beige", name: "Beige", hex: "#ecb98f", shade: "#d1956b" },
  { id: "honey", name: "Honey", hex: "#dea676", shade: "#bf8256" },
  { id: "golden", name: "Golden", hex: "#cf9562", shade: "#ad7347" },
  { id: "olive", name: "Olive", hex: "#c4935f", shade: "#a07245" },
  { id: "tan", name: "Tan", hex: "#b98553", shade: "#97653b" },
  { id: "bronze", name: "Bronze", hex: "#a8714a", shade: "#875535" },
  { id: "brown", name: "Brown", hex: "#93603c", shade: "#73462a" },
  { id: "deep", name: "Deep", hex: "#784a2d", shade: "#5c3520" },
  { id: "ebony", name: "Ebony", hex: "#5c3823", shade: "#432817" },
];

// Eyes, each drawn from a few settings (see EyeP); brows go with them.
export const EYES: With<EyeP>[] = [
  c("f.doe", "Doe", "f", { size: 1.05, lash: 1.2, flick: "lash", glints: "two", brow: "soft" }),
  c("f.bright", "Bright", "f", { lash: 1, glints: "one", brow: "soft" }),
  c("f.sparkle", "Sparkly", "f", { lash: 1.1, flick: "lash", glints: "many", brow: "soft" }),
  c("f.lashes", "Long lashes", "f", { lash: 2, flick: "lash", lower: true, glints: "two", brow: "soft" }),
  c("f.almond", "Almond", "f", { shape: "almond", lash: 1.2, flick: "lash", glints: "two", brow: "soft" }),
  c("f.cat", "Winged", "f", { shape: "almond", lash: 1.4, flick: "wing", glints: "two", brow: "angled" }),
  c("f.sleepy", "Sleepy", "f", { lid: 0.42, lash: 1.2, glints: "one", brow: "soft" }),
  c("f.gentle", "Gentle", "f", { size: 0.88, iris: 0.9, lash: 0.9, glints: "one", brow: "raised" }),
  c("f.happy", "Happy", "f", { closed: true, lash: 1.2, brow: "raised" }),
  c("f.wink", "Wink", "f", { wink: true, lash: 1.2, flick: "lash", glints: "two", brow: "soft" }),
  c("f.starry", "Starry", "f", { size: 1.05, lash: 1.1, flick: "lash", glints: "star", brow: "soft" }),
  c("f.soft", "Soft", "f", { lash: 1, lower: true, glints: "one", brow: "raised" }),
  c("f.dreamy", "Dreamy", "f", { lid: 0.2, iris: 1.08, lash: 1.3, flick: "lash", glints: "many", brow: "soft" }),
  c("m.bright", "Bright", "m", { lash: 0.6, glints: "one", brow: "thick" }),
  c("m.calm", "Calm", "m", { lid: 0.18, lash: 0.5, glints: "one", brow: "straight" }),
  c("m.sharp", "Sharp", "m", { shape: "narrow", lash: 0.6, glints: "one", brow: "angled" }),
  c("m.sleepy", "Sleepy", "m", { lid: 0.42, lash: 0.5, glints: "one", brow: "straight" }),
  c("m.kind", "Kind", "m", { lash: 0.5, glints: "two", lower: true, brow: "raised" }),
  c("m.wide", "Wide", "m", { iris: 0.72, lash: 0.5, glints: "one", brow: "raised" }),
  c("m.happy", "Happy", "m", { closed: true, lash: 0.6, brow: "raised" }),
  c("m.wink", "Wink", "m", { wink: true, lash: 0.6, glints: "one", brow: "thick" }),
  c("m.determined", "Determined", "m", { shape: "narrow", lash: 0.7, glints: "one", brow: "angled" }),
  c("m.almond", "Almond", "m", { shape: "almond", lash: 0.6, glints: "one", brow: "straight" }),
  c("m.round", "Round", "m", { size: 1.08, lash: 0.5, glints: "two", brow: "thick" }),
  c("m.tired", "Tired", "m", { lid: 0.15, lash: 0.5, glints: "one", bags: true, brow: "straight" }),
];

export const EYE_COLOURS: ColourChoice[] = [
  { id: "brown", name: "Brown", hex: "#7a4326" },
  { id: "dark", name: "Dark", hex: "#3a2622" },
  { id: "amber", name: "Amber", hex: "#c07a2a" },
  { id: "hazel", name: "Hazel", hex: "#9a7430" },
  { id: "green", name: "Green", hex: "#3f9a5a" },
  { id: "teal", name: "Teal", hex: "#2a9a9a" },
  { id: "blue", name: "Blue", hex: "#3f86d8" },
  { id: "sky", name: "Sky", hex: "#6fb6ee" },
  { id: "grey", name: "Grey", hex: "#7f8fa3" },
  { id: "violet", name: "Violet", hex: "#8463d6" },
  { id: "pink", name: "Pink", hex: "#e0679a" },
  { id: "gold", name: "Gold", hex: "#d6a92f" },
];

const mo = (kind: MouthP["kind"], w?: number, lip?: string): MouthP => ({ kind, ...(w ? { w } : {}), ...(lip ? { lip } : {}) });
export const MOUTHS: With<MouthP>[] = [
  c("f.smile", "Smile", "f", mo("smile")),
  c("f.wide", "Wide smile", "f", mo("wide")),
  c("f.grin", "Grin", "f", mo("grin")),
  c("f.open", "Open smile", "f", mo("open")),
  c("f.laugh", "Laugh", "f", mo("laugh")),
  c("f.o", "Oh!", "f", mo("o")),
  c("f.smirk", "Smirk", "f", mo("smirk")),
  c("f.pout", "Pout", "f", mo("pout")),
  c("f.calm", "Calm", "f", mo("calm")),
  c("f.soft", "Soft smile", "f", mo("soft")),
  c("f.tongue", "Tongue out", "f", mo("tongue")),
  c("f.red", "Red lips", "f", mo("lips", 1, "#d23c4e")),
  c("f.pink", "Pink lips", "f", mo("lips", 1, "#ef7a9c")),
  c("f.berry", "Berry lips", "f", mo("lips", 1, "#9c2f5c")),
  c("f.kiss", "Kiss", "f", mo("kiss")),
  c("m.smile", "Smile", "m", mo("smile")),
  c("m.wide", "Big smile", "m", mo("wide", 1.15)),
  c("m.grin", "Grin", "m", mo("grin")),
  c("m.toothy", "Toothy", "m", mo("toothy", 1.15)),
  c("m.open", "Open smile", "m", mo("open")),
  c("m.laugh", "Laugh", "m", mo("laugh")),
  c("m.o", "Oh!", "m", mo("o")),
  c("m.smirk", "Smirk", "m", mo("smirk")),
  c("m.side", "Side smile", "m", mo("side")),
  c("m.calm", "Calm", "m", mo("calm")),
  c("m.soft", "Soft smile", "m", mo("soft")),
  c("m.content", "Content", "m", mo("content")),
  c("m.tongue", "Tongue out", "m", mo("tongue")),
  c("m.cheeky", "Cheeky", "m", mo("cheeky")),
  c("m.whistle", "Whistle", "m", mo("whistle")),
];

export const FACES: With<FaceP>[] = [
  c("f.plain", "Plain", "f", { marks: [] }),
  c("f.blush", "Blush", "f", { marks: ["blush"] }),
  c("f.rosy", "Rosy", "f", { marks: ["rosy"] }),
  c("f.freckles", "Freckles", "f", { marks: ["freckles"] }),
  c("f.both", "Freckles & blush", "f", { marks: ["blush", "freckles"] }),
  c("f.nose", "Nose freckles", "f", { marks: ["noseFreckles", "blush"] }),
  c("f.mark", "Beauty mark", "f", { marks: ["blush", "mark"] }),
  c("f.markLow", "Beauty mark (lip)", "f", { marks: ["blush", "markLow"] }),
  c("f.dimples", "Dimples", "f", { marks: ["blush", "dimples"] }),
  c("f.heart", "Heart sticker", "f", { marks: ["blush", "heart"] }),
  c("m.plain", "Plain", "m", { marks: [] }),
  c("m.blush", "Blush", "m", { marks: ["blush"] }),
  c("m.freckles", "Freckles", "m", { marks: ["freckles"] }),
  c("m.nose", "Nose freckles", "m", { marks: ["noseFreckles"] }),
  c("m.mark", "Beauty mark", "m", { marks: ["mark"] }),
  c("m.dimples", "Dimples", "m", { marks: ["dimples"] }),
  c("m.scar", "Scar", "m", { marks: ["scar"] }),
  c("m.bandaid", "Plaster", "m", { marks: ["bandaid"] }),
  c("m.rosy", "Rosy", "m", { marks: ["rosy"] }),
  c("m.sun", "Sun-kissed", "m", { marks: ["sun"] }),
];

const h = (p: HairP) => p;
export const HAIRS: With<HairP>[] = [
  // women
  c("f.bob", "Bob", "f", h({ length: "chin", fringe: "blunt" })),
  c("f.bob-side", "Side-swept bob", "f", h({ length: "chin", fringe: "side" })),
  c("f.bob-curtain", "Bob, curtain bangs", "f", h({ length: "chin", fringe: "curtain" })),
  c("f.bob-sleek", "Sleek bob", "f", h({ length: "chin", fringe: "middle" })),
  c("f.bob-wavy", "Wavy bob", "f", h({ length: "chin", fringe: "side", texture: "wavy" })),
  c("f.bob-curly", "Curly bob", "f", h({ length: "chin", fringe: "curtain", texture: "curly", crown: "curly" })),
  c("f.lob", "Shoulder length", "f", h({ length: "shoulder", fringe: "side" })),
  c("f.lob-curtain", "Shoulder, curtain bangs", "f", h({ length: "shoulder", fringe: "curtain" })),
  c("f.lob-blunt", "Shoulder, bangs", "f", h({ length: "shoulder", fringe: "blunt" })),
  c("f.lob-wispy", "Shoulder, wispy bangs", "f", h({ length: "shoulder", fringe: "wispy" })),
  c("f.lob-wavy", "Shoulder waves", "f", h({ length: "shoulder", fringe: "side", texture: "wavy" })),
  c("f.lob-curly", "Shoulder curls", "f", h({ length: "shoulder", fringe: "curtain", texture: "curly", crown: "curly" })),
  c("f.long", "Long", "f", h({ length: "chest", fringe: "side" })),
  c("f.long-curtain", "Long, curtain bangs", "f", h({ length: "chest", fringe: "curtain" })),
  c("f.long-blunt", "Long, bangs", "f", h({ length: "chest", fringe: "blunt" })),
  c("f.long-middle", "Long, middle part", "f", h({ length: "chest", fringe: "middle" })),
  c("f.long-wispy", "Long, wispy bangs", "f", h({ length: "chest", fringe: "wispy" })),
  c("f.long-peek", "Long, over one eye", "f", h({ length: "chest", fringe: "longSide" })),
  c("f.waves", "Long waves", "f", h({ length: "chest", fringe: "side", texture: "wavy" })),
  c("f.waves-curtain", "Waves, curtain bangs", "f", h({ length: "chest", fringe: "curtain", texture: "wavy" })),
  c("f.waves-middle", "Waves, middle part", "f", h({ length: "chest", fringe: "middle", texture: "wavy" })),
  c("f.verylong", "Very long", "f", h({ length: "waist", fringe: "side" })),
  c("f.verylong-blunt", "Very long, bangs", "f", h({ length: "waist", fringe: "blunt" })),
  c("f.verylong-waves", "Very long waves", "f", h({ length: "waist", fringe: "curtain", texture: "wavy" })),
  c("f.curls", "Long curls", "f", h({ length: "chest", fringe: "curtain", texture: "curly", crown: "curly" })),
  c("f.curls-middle", "Curls, middle part", "f", h({ length: "chest", fringe: "middle", texture: "curly", crown: "curly" })),
  c("f.pixie", "Pixie", "f", h({ length: "crop", fringe: "side" })),
  c("f.pixie-wispy", "Wispy pixie", "f", h({ length: "crop", fringe: "wispy" })),
  c("f.pixie-messy", "Messy pixie", "f", h({ length: "crop", fringe: "short", crown: "messy" })),
  c("f.short-curls", "Short curls", "f", h({ length: "ear", fringe: "short", crown: "curly", texture: "curly" })),
  c("f.afro", "Afro", "f", h({ crown: "coily", texture: "coily" })),
  c("f.puff", "Afro puff", "f", h({ crown: "flat", fringe: "open", texture: "coily", tie: "puff" })),
  c("f.pony", "High ponytail", "f", h({ length: "crop", fringe: "side", tie: "ponyHigh" })),
  c("f.pony-blunt", "Ponytail with bangs", "f", h({ length: "crop", fringe: "blunt", tie: "ponyHigh" })),
  c("f.pony-sleek", "Sleek ponytail", "f", h({ length: "crop", fringe: "slick", crown: "slick", tie: "ponyHigh" })),
  c("f.pony-low", "Low ponytail", "f", h({ length: "crop", fringe: "curtain", tie: "ponyLow" })),
  c("f.pony-side", "Side ponytail", "f", h({ length: "crop", fringe: "side", tie: "ponySide" })),
  c("f.bun", "Top bun", "f", h({ length: "crop", fringe: "wispy", tie: "bunTop" })),
  c("f.bun-low", "Low bun", "f", h({ length: "crop", fringe: "curtain", tie: "bunLow" })),
  c("f.space-buns", "Space buns", "f", h({ length: "crop", fringe: "blunt", tie: "spaceBuns" })),
  c("f.twin", "Twin tails", "f", h({ length: "crop", fringe: "blunt", tie: "twin" })),
  c("f.twin-low", "Low twin tails", "f", h({ length: "crop", fringe: "side", tie: "twinLow" })),
  c("f.braid", "Side braid", "f", h({ length: "ear", fringe: "side", tie: "braidSide" })),
  c("f.braids", "Two braids", "f", h({ length: "ear", fringe: "middle", tie: "braids" })),
  c("f.half-up", "Half up", "f", h({ length: "chest", fringe: "side", tie: "halfUp" })),
  // men
  c("m.side", "Side part", "m", h({ length: "crop", fringe: "parted" })),
  c("m.side-wavy", "Wavy side part", "m", h({ length: "crop", fringe: "parted", texture: "wavy", vol: 1 })),
  c("m.slick", "Slicked back", "m", h({ length: "crop", crown: "slick", fringe: "slick" })),
  c("m.crew", "Crew cut", "m", h({ length: "crop", crown: "flat", fringe: "short" })),
  c("m.buzz", "Buzz cut", "m", h({ crown: "buzz", fringe: "open" })),
  c("m.fade", "Fade", "m", h({ crown: "fade", fringe: "open" })),
  c("m.fade-curly", "Curly fade", "m", h({ crown: "fade", fringe: "short", texture: "curly" })),
  c("m.quiff", "Quiff", "m", h({ length: "crop", crown: "quiff", fringe: "open" })),
  c("m.pomp", "Pompadour", "m", h({ length: "crop", crown: "pomp", fringe: "slick" })),
  c("m.messy", "Messy", "m", h({ length: "crop", crown: "messy", fringe: "short" })),
  c("m.messy-fringe", "Messy fringe", "m", h({ length: "crop", crown: "messy", fringe: "wispy" })),
  c("m.spiky", "Spiky", "m", h({ length: "crop", crown: "spiky", fringe: "short" })),
  c("m.fringe", "Short fringe", "m", h({ length: "crop", crown: "flat", fringe: "blunt" })),
  c("m.swept", "Swept fringe", "m", h({ length: "crop", fringe: "side" })),
  c("m.long-fringe", "Long fringe", "m", h({ length: "ear", fringe: "longSide" })),
  c("m.curly-top", "Curly top", "m", h({ length: "crop", crown: "curly", fringe: "short", texture: "curly" })),
  c("m.short-curls", "Short curls", "m", h({ length: "crop", crown: "curly", fringe: "open", texture: "curly", vol: -1 })),
  c("m.afro", "Afro", "m", h({ crown: "coily", texture: "coily" })),
  c("m.afro-small", "Short afro", "m", h({ crown: "coily", texture: "coily", vol: -3 })),
  c("m.twists", "Twists", "m", h({ crown: "coily", texture: "locs", vol: -2 })),
  c("m.locs", "Locs", "m", h({ length: "shoulder", fringe: "middle", texture: "locs" })),
  c("m.locs-up", "Locs, tied up", "m", h({ length: "crop", fringe: "slick", texture: "locs", tie: "topKnot" })),
  c("m.mohawk", "Mohawk", "m", h({ crown: "mohawk", fringe: "open" })),
  c("m.fauxhawk", "Faux hawk", "m", h({ crown: "fauxhawk", fringe: "open" })),
  c("m.bowl", "Bowl cut", "m", h({ length: "ear", fringe: "blunt" })),
  c("m.curtains", "Curtains", "m", h({ length: "ear", fringe: "curtain" })),
  c("m.ear", "Ear length", "m", h({ length: "ear", fringe: "side" })),
  c("m.surfer", "Surfer", "m", h({ length: "shoulder", fringe: "side", texture: "wavy" })),
  c("m.shoulder", "Shoulder length", "m", h({ length: "shoulder", fringe: "middle" })),
  c("m.long", "Long", "m", h({ length: "chest", fringe: "middle" })),
  c("m.long-wavy", "Long waves", "m", h({ length: "chest", fringe: "middle", texture: "wavy" })),
  c("m.manbun", "Man bun", "m", h({ length: "crop", fringe: "slick", crown: "slick", tie: "manBun" })),
  c("m.topknot", "Top knot", "m", h({ crown: "fade", fringe: "slick", tie: "topKnot" })),
  c("m.pony", "Low ponytail", "m", h({ length: "crop", fringe: "slick", crown: "slick", tie: "ponyLow" })),
  c("m.mullet", "Mullet", "m", h({ length: "crop", fringe: "short", crown: "messy", tie: "mullet" })),
  c("m.undercut", "Undercut", "m", h({ crown: "fade", fringe: "side", vol: 1 })),
  c("m.ivy", "Ivy league", "m", h({ length: "crop", crown: "flat", fringe: "parted" })),
  c("m.textured", "Textured crop", "m", h({ length: "crop", crown: "messy", fringe: "blunt" })),
  c("m.wavy", "Wavy crop", "m", h({ length: "crop", fringe: "side", texture: "wavy" })),
  c("m.shaggy", "Shaggy", "m", h({ length: "ear", crown: "messy", fringe: "wispy" })),
  c("m.receding", "Receding", "m", h({ length: "crop", crown: "flat", fringe: "receding" })),
  c("m.balding", "Balding", "m", h({ crown: "balding" })),
  c("m.bald", "Bald", "m", h({ crown: "bald" })),
  c("m.shaved", "Shaved", "m", h({ crown: "buzz", fringe: "open", vol: -1 })),
  c("m.half-up", "Half up", "m", h({ length: "shoulder", fringe: "middle", tie: "halfUp" })),
];

export const HAIR_COLOURS: ColourChoice[] = [
  { id: "black", name: "Black", hex: "#2b262f" },
  { id: "softblack", name: "Soft black", hex: "#3b3340" },
  { id: "espresso", name: "Espresso", hex: "#4c3027" },
  { id: "darkbrown", name: "Dark brown", hex: "#5c3a2a" },
  { id: "brown", name: "Brown", hex: "#6e4530" },
  { id: "chestnut", name: "Chestnut", hex: "#8c4f2b" },
  { id: "caramel", name: "Caramel", hex: "#a8693a" },
  { id: "auburn", name: "Auburn", hex: "#a8432c" },
  { id: "copper", name: "Copper", hex: "#c4592a" },
  { id: "ginger", name: "Ginger", hex: "#d96f2e" },
  { id: "strawberry", name: "Strawberry", hex: "#e2a074" },
  { id: "honey", name: "Honey blonde", hex: "#e6b95e" },
  { id: "golden", name: "Golden", hex: "#f0cc6a" },
  { id: "ash", name: "Ash blonde", hex: "#d8c7a0" },
  { id: "platinum", name: "Platinum", hex: "#f2e8cc" },
  { id: "white", name: "White", hex: "#f4f2ee" },
  { id: "silver", name: "Silver", hex: "#c8c8d2" },
  { id: "grey", name: "Grey", hex: "#8e8e98" },
  { id: "pink", name: "Pink", hex: "#f39bbb" },
  { id: "rose", name: "Rose", hex: "#d9738f" },
  { id: "lavender", name: "Lavender", hex: "#b79ce8" },
  { id: "blue", name: "Blue", hex: "#6fa8e6" },
  { id: "teal", name: "Teal", hex: "#3fa6a0" },
  { id: "mint", name: "Mint", hex: "#86d4b0" },
];

const beard = (kind: string): BeardP => ({ kind });
export const FACIAL_HAIR: With<BeardP>[] = [
  c("none", "None", undefined, beard("none")),
  c("m.stubble-light", "Light stubble", "m", beard("stubbleLight")),
  c("m.stubble", "Stubble", "m", beard("stubble")),
  c("m.stubble-heavy", "Heavy stubble", "m", beard("stubbleHeavy")),
  c("m.moustache", "Moustache", "m", beard("moustache")),
  c("m.pencil", "Thin moustache", "m", beard("pencil")),
  c("m.handlebar", "Handlebar", "m", beard("handlebar")),
  c("m.chevron", "Chevron", "m", beard("chevron")),
  c("m.horseshoe", "Horseshoe", "m", beard("horseshoe")),
  c("m.goatee", "Goatee", "m", beard("goatee")),
  c("m.soulpatch", "Soul patch", "m", beard("soulpatch")),
  c("m.chinstrap", "Chin strap", "m", beard("chinstrap")),
  c("m.short", "Short beard", "m", beard("short")),
  c("m.boxed", "Boxed beard", "m", beard("boxed")),
  c("m.full", "Full beard", "m", beard("full")),
  c("m.long", "Long beard", "m", beard("long")),
  c("m.braided", "Braided beard", "m", beard("braided")),
  c("m.lumberjack", "Lumberjack", "m", beard("lumberjack")),
  c("m.mutton", "Mutton chops", "m", beard("mutton")),
  c("m.sideburns", "Sideburns", "m", beard("sideburns")),
  c("m.anchor", "Anchor", "m", beard("anchor")),
  c("m.vandyke", "Van Dyke", "m", beard("vandyke")),
  c("m.circle", "Circle beard", "m", beard("circle")),
];

const t = (p: TopP) => p;
export const TOPS: With<TopP>[] = [
  // women
  c("f.tee", "T-shirt", "f", t({ sleeves: "short", neck: "crew", len: "waist" })),
  c("f.vtee", "V-neck tee", "f", t({ sleeves: "short", neck: "v", len: "waist" })),
  c("f.striped", "Striped tee", "f", t({ sleeves: "short", neck: "boat", len: "waist", pattern: "stripes" })),
  c("f.crop", "Crop top", "f", t({ sleeves: "short", neck: "crew", len: "crop" })),
  c("f.tank", "Tank top", "f", t({ sleeves: "none", neck: "scoop", len: "waist" })),
  c("f.cami", "Camisole", "f", t({ sleeves: "straps", neck: "v", len: "waist", extras: ["hem"] })),
  c("f.blouse", "Blouse", "f", t({ sleeves: "puff", neck: "collar", len: "waist", extras: ["buttons"] })),
  c("f.ruffle", "Ruffle blouse", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["ruffle"] })),
  c("f.peasant", "Peasant top", "f", t({ sleeves: "elbow", neck: "square", len: "waist", extras: ["hem", "bow"] })),
  c("f.offshoulder", "Off-shoulder top", "f", t({ sleeves: "offShoulder", neck: "boat", len: "waist", extras: ["ruffle"] })),
  c("f.shirt", "Button-up", "f", t({ sleeves: "long", neck: "collar", len: "waist", extras: ["buttons", "cuffs"] })),
  c("f.gingham", "Gingham shirt", "f", t({ sleeves: "rolled", neck: "collar", len: "waist", pattern: "gingham", extras: ["buttons"] })),
  c("f.turtle", "Turtleneck", "f", t({ sleeves: "long", neck: "turtle", len: "waist", pattern: "rib" })),
  c("f.sweater", "Sweater", "f", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"] })),
  c("f.cable", "Cable knit", "f", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "cable", extras: ["cuffs", "hem"] })),
  c("f.cardigan", "Cardigan", "f", t({ sleeves: "long", neck: "crew", len: "hip", open: "cardigan", extras: ["buttons", "cuffs"] })),
  c("f.crop-cardigan", "Cropped cardigan", "f", t({ sleeves: "long", neck: "v", len: "waist", open: "cardigan", extras: ["buttons", "innerAccent"] })),
  c("f.hoodie", "Hoodie", "f", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs"] })),
  c("f.denim", "Denim jacket", "f", t({ sleeves: "long", neck: "collar", len: "waist", open: "jacket", pattern: "denim", extras: ["pockets", "innerAccent"] })),
  c("f.blazer", "Blazer", "f", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "buttons"] })),
  c("f.trench", "Trench coat", "f", t({ sleeves: "long", neck: "collar", len: "coat", extras: ["belt", "doubleButtons", "lapels"], flare: 1 })),
  c("f.raincoat", "Raincoat", "f", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["buttons", "pockets"], flare: 1 })),
  c("f.puffer", "Puffer jacket", "f", t({ sleeves: "long", neck: "turtle", len: "hip", open: "zip", pattern: "quilted" })),
  c("f.overalls", "Overalls", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["bib"] })),
  c("f.pinafore", "Pinafore dress", "f", t({ sleeves: "short", neck: "crew", len: "dress", extras: ["bib", "sleevesInner"], flare: 2 })),
  c("f.sundress", "Sundress", "f", t({ sleeves: "straps", neck: "scoop", len: "dress", extras: ["sash"], flare: 3 })),
  c("f.floral", "Floral dress", "f", t({ sleeves: "short", neck: "scoop", len: "dress", pattern: "floral", flare: 3 })),
  c("f.dots", "Polka-dot dress", "f", t({ sleeves: "puff", neck: "collar", len: "dress", pattern: "dots", extras: ["belt"], flare: 3 })),
  c("f.wrap", "Wrap dress", "f", t({ sleeves: "elbow", neck: "wrap", len: "midi", extras: ["sash"], flare: 2 })),
  c("f.sweaterdress", "Sweater dress", "f", t({ sleeves: "long", neck: "turtle", len: "dress", pattern: "rib", flare: 1 })),
  c("f.maxi", "Maxi dress", "f", t({ sleeves: "straps", neck: "v", len: "maxi", flare: 3 })),
  c("f.tiered", "Tiered dress", "f", t({ sleeves: "puff", neck: "square", len: "midi", pattern: "tiers", flare: 3 })),
  c("f.sailor", "Sailor top", "f", t({ sleeves: "short", neck: "sailor", len: "waist", extras: ["bow"] })),
  c("f.bodice", "Laced bodice", "f", t({ sleeves: "puff", neck: "square", len: "waist", extras: ["laces", "sleevesInner"] })),
  c("f.apron", "Apron dress", "f", t({ sleeves: "short", neck: "crew", len: "dress", extras: ["apron"], flare: 2 })),
  // men
  c("m.tee", "T-shirt", "m", t({ sleeves: "short", neck: "crew", len: "hip" })),
  c("m.vtee", "V-neck tee", "m", t({ sleeves: "short", neck: "v", len: "hip" })),
  c("m.striped", "Striped tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", pattern: "stripes" })),
  c("m.henley", "Henley", "m", t({ sleeves: "long", neck: "henley", len: "hip", extras: ["cuffs"] })),
  c("m.polo", "Polo shirt", "m", t({ sleeves: "short", neck: "polo", len: "hip" })),
  c("m.tank", "Tank top", "m", t({ sleeves: "none", neck: "scoop", len: "hip" })),
  c("m.raglan", "Baseball tee", "m", t({ sleeves: "elbow", neck: "crew", len: "hip", pattern: "raglan" })),
  c("m.graphic", "Graphic tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["star"] })),
  c("m.shirt", "Button-up", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["buttons", "cuffs"] })),
  c("m.rolled", "Rolled-sleeve shirt", "m", t({ sleeves: "rolled", neck: "collar", len: "hip", extras: ["buttons", "pocket"] })),
  c("m.plaid", "Plaid shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "plaid", extras: ["buttons", "pockets"] })),
  c("m.denimshirt", "Denim shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "denim", extras: ["buttons", "pockets"] })),
  c("m.hawaiian", "Hawaiian shirt", "m", t({ sleeves: "short", neck: "v", len: "hip", pattern: "floral", extras: ["buttons"] })),
  c("m.hoodie", "Hoodie", "m", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs"] })),
  c("m.ziphoodie", "Zip hoodie", "m", t({ sleeves: "long", neck: "hood", len: "hip", open: "zip", extras: ["drawstrings", "cuffs"] })),
  c("m.sweater", "Sweater", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"] })),
  c("m.turtle", "Turtleneck", "m", t({ sleeves: "long", neck: "turtle", len: "hip", pattern: "rib" })),
  c("m.sweatervest", "Sweater vest", "m", t({ sleeves: "long", neck: "v", len: "hip", extras: ["vest", "sleevesInner"] })),
  c("m.cardigan", "Cardigan", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "cardigan", extras: ["buttons", "pockets"] })),
  c("m.bomber", "Bomber jacket", "m", t({ sleeves: "long", neck: "crew", len: "hip", open: "zip", extras: ["cuffs", "hem", "pockets"] })),
  c("m.denim", "Denim jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", pattern: "denim", extras: ["pockets", "innerAccent"] })),
  c("m.leather", "Leather jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", extras: ["lapels", "pockets", "innerAccent"] })),
  c("m.varsity", "Varsity jacket", "m", t({ sleeves: "long", neck: "crew", len: "hip", open: "jacket", pattern: "raglan", extras: ["patch", "cuffs", "hem", "innerAccent"] })),
  c("m.blazer", "Blazer", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "buttons"] })),
  c("m.suit", "Suit & tie", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "tie"] })),
  c("m.waistcoat", "Waistcoat", "m", t({ sleeves: "rolled", neck: "v", len: "hip", extras: ["vest", "sleevesInner", "buttons"] })),
  c("m.peacoat", "Peacoat", "m", t({ sleeves: "long", neck: "collar", len: "coat", extras: ["doubleButtons", "lapels"] })),
  c("m.trench", "Trench coat", "m", t({ sleeves: "long", neck: "collar", len: "longcoat", extras: ["belt", "doubleButtons", "lapels"] })),
  c("m.raincoat", "Raincoat", "m", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["buttons", "pockets"] })),
  c("m.puffer", "Puffer jacket", "m", t({ sleeves: "long", neck: "turtle", len: "hip", open: "zip", pattern: "quilted" })),
  c("m.overalls", "Overalls", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["bib"] })),
  c("m.apron", "Work apron", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["apron"] })),
  c("m.flannel", "Open flannel", "m", t({ sleeves: "rolled", neck: "collar", len: "hip", open: "shirt", pattern: "plaid", extras: ["innerAccent"] })),
  c("m.rugby", "Rugby shirt", "m", t({ sleeves: "long", neck: "polo", len: "hip", pattern: "stripes", extras: ["cuffs"] })),
  c("m.fisherman", "Fisherman sweater", "m", t({ sleeves: "long", neck: "turtle", len: "hip", pattern: "cable", extras: ["cuffs", "hem"] })),
];

const b = (p: BottomP) => p;
export const BOTTOMS: With<BottomP>[] = [
  c("f.skirt", "Skirt", "f", b({ kind: "skirt", hem: 55, style: "aline" })),
  c("f.pleated", "Pleated skirt", "f", b({ kind: "skirt", hem: 54, style: "pleated" })),
  c("f.denimskirt", "Denim skirt", "f", b({ kind: "skirt", hem: 52, style: "denim" })),
  c("f.longskirt", "Long skirt", "f", b({ kind: "skirt", hem: 60, style: "aline" })),
  c("f.tieredskirt", "Tiered skirt", "f", b({ kind: "skirt", hem: 57, style: "tiered" })),
  c("f.jeans", "Jeans", "f", b({ kind: "trousers", cut: "slim" })),
  c("f.flares", "Flared trousers", "f", b({ kind: "trousers", cut: "flare" })),
  c("f.leggings", "Leggings", "f", b({ kind: "trousers", cut: "leggings" })),
  c("f.shorts", "Shorts", "f", b({ kind: "shorts", hem: 51 })),
  c("f.culottes", "Culottes", "f", b({ kind: "trousers", cut: "culottes" })),
  c("m.jeans", "Jeans", "m", b({ kind: "trousers", cut: "straight" })),
  c("m.chinos", "Chinos", "m", b({ kind: "trousers", cut: "slim" })),
  c("m.cargo", "Cargo trousers", "m", b({ kind: "trousers", cut: "cargo" })),
  c("m.joggers", "Joggers", "m", b({ kind: "trousers", cut: "jogger" })),
  c("m.suit", "Suit trousers", "m", b({ kind: "trousers", cut: "suit" })),
  c("m.rolled", "Rolled jeans", "m", b({ kind: "trousers", cut: "rolled" })),
  c("m.ripped", "Ripped jeans", "m", b({ kind: "trousers", cut: "ripped" })),
  c("m.shorts", "Shorts", "m", b({ kind: "shorts", hem: 53 })),
  c("m.cargoshorts", "Cargo shorts", "m", b({ kind: "shorts", hem: 54, cut: "cargo" })),
  c("m.boardshorts", "Board shorts", "m", b({ kind: "shorts", hem: 54, cut: "board" })),
];

const s = (kind: ShoeP["kind"]): ShoeP => ({ kind });
export const SHOES: With<ShoeP>[] = [
  c("f.sneakers", "Sneakers", "f", s("sneakers")),
  c("f.flats", "Flats", "f", s("flats")),
  c("f.maryjanes", "Mary Janes", "f", s("maryjanes")),
  c("f.ankleboots", "Ankle boots", "f", s("ankleboots")),
  c("f.kneeboots", "Knee boots", "f", s("kneeboots")),
  c("f.sandals", "Sandals", "f", s("sandals")),
  c("f.heels", "Heels", "f", s("heels")),
  c("f.slipons", "Slip-ons", "f", s("slipons")),
  c("m.sneakers", "Sneakers", "m", s("sneakers")),
  c("m.hightops", "High-tops", "m", s("hightops")),
  c("m.boots", "Boots", "m", s("boots")),
  c("m.workboots", "Work boots", "m", s("workboots")),
  c("m.loafers", "Loafers", "m", s("loafers")),
  c("m.sandals", "Sandals", "m", s("sandals")),
  c("m.dress", "Dress shoes", "m", s("dress")),
];

const hat = (kind: string): HatP => ({ kind });
export const HATS: With<HatP>[] = [
  c("none", "None", undefined, hat("none")),
  c("f.beanie", "Beanie", "f", hat("beanie")),
  c("f.pom", "Pom-pom beanie", "f", hat("pom")),
  c("f.beret", "Beret", "f", hat("beret")),
  c("f.sun", "Sun hat", "f", hat("sun")),
  c("f.straw", "Straw hat", "f", hat("straw")),
  c("f.floppy", "Floppy hat", "f", hat("floppy")),
  c("f.cap", "Cap", "f", hat("cap")),
  c("f.bucket", "Bucket hat", "f", hat("bucket")),
  c("f.cloche", "Cloche", "f", hat("cloche")),
  c("f.headband", "Headband", "f", hat("headband")),
  c("f.knotband", "Knotted headband", "f", hat("knotband")),
  c("f.bow", "Bow", "f", hat("bow")),
  c("f.bigbow", "Big bow", "f", hat("bigbow")),
  c("f.clips", "Hair clips", "f", hat("clips")),
  c("f.starclips", "Star clips", "f", hat("starclips")),
  c("f.crown", "Flower crown", "f", hat("flowercrown")),
  c("f.flower", "Flower", "f", hat("flower")),
  c("f.flowers", "Two flowers", "f", hat("flowers")),
  c("f.bandana", "Bandana", "f", hat("bandana")),
  c("f.headscarf", "Headscarf", "f", hat("headscarf")),
  c("f.ribbon", "Ribbon", "f", hat("ribbon")),
  c("f.tiara", "Tiara", "f", hat("tiara")),
  c("f.catears", "Cat ears", "f", hat("catears")),
  c("f.earmuffs", "Earmuffs", "f", hat("earmuffs")),
  c("f.visor", "Sun visor", "f", hat("visor")),
  c("f.witch", "Witch hat", "f", hat("witch")),
  c("m.beanie", "Beanie", "m", hat("beanie")),
  c("m.pom", "Pom-pom beanie", "m", hat("pom")),
  c("m.cap", "Cap", "m", hat("cap")),
  c("m.backcap", "Backwards cap", "m", hat("backcap")),
  c("m.bucket", "Bucket hat", "m", hat("bucket")),
  c("m.fedora", "Fedora", "m", hat("fedora")),
  c("m.flatcap", "Flat cap", "m", hat("flatcap")),
  c("m.newsboy", "Newsboy cap", "m", hat("newsboy")),
  c("m.cowboy", "Cowboy hat", "m", hat("cowboy")),
  c("m.straw", "Straw hat", "m", hat("straw")),
  c("m.visor", "Sun visor", "m", hat("visor")),
  c("m.bandana", "Bandana", "m", hat("bandana")),
  c("m.headband", "Headband", "m", hat("headband")),
  c("m.sweatband", "Sweatband", "m", hat("sweatband")),
  c("m.beret", "Beret", "m", hat("beret")),
  c("m.captain", "Captain's hat", "m", hat("captain")),
  c("m.chef", "Chef's hat", "m", hat("chef")),
  c("m.hardhat", "Hard hat", "m", hat("hardhat")),
  c("m.tophat", "Top hat", "m", hat("tophat")),
  c("m.watchcap", "Watch cap", "m", hat("watchcap")),
  c("m.earmuffs", "Earmuffs", "m", hat("earmuffs")),
  c("m.headphones", "Headphones", "m", hat("headphones")),
  c("m.trapper", "Trapper hat", "m", hat("trapper")),
  c("m.boater", "Boater", "m", hat("boater")),
  c("m.crown", "Crown", "m", hat("crown")),
  c("m.wizard", "Wizard hat", "m", hat("wizard")),
];

const BLACK = "#2b2230";
const TORT = "#7a4a2a";
const GOLD = "#d4a63a";
const SILVER = "#aeb4c0";
export const GLASSES: With<GlassesP | null>[] = [
  c("none", "None", undefined, null),
  c("f.round", "Round", "f", { kind: "round", frame: GOLD }),
  c("f.oval", "Oval", "f", { kind: "oval", frame: TORT }),
  c("f.cateye", "Cat-eye", "f", { kind: "cateye", frame: BLACK }),
  c("f.biground", "Big round", "f", { kind: "biground", frame: TORT }),
  c("f.square", "Square", "f", { kind: "square", frame: BLACK }),
  c("f.rimless", "Rimless", "f", { kind: "rimless", frame: SILVER }),
  c("f.heart", "Heart sunglasses", "f", { kind: "heart", frame: "#d64b7a", lens: "#e2557f" }),
  c("f.roundsun", "Round sunglasses", "f", { kind: "biground", frame: GOLD, lens: "#3b3040" }),
  c("f.catsun", "Cat-eye sunglasses", "f", { kind: "cateye", frame: BLACK, lens: "#2f2a38" }),
  c("m.round", "Round", "m", { kind: "round", frame: BLACK }),
  c("m.square", "Square", "m", { kind: "square", frame: TORT }),
  c("m.rect", "Rectangle", "m", { kind: "rect", frame: BLACK }),
  c("m.halfrim", "Half-rim", "m", { kind: "halfrim", frame: BLACK }),
  c("m.thick", "Thick frames", "m", { kind: "thick", frame: BLACK }),
  c("m.aviators", "Aviators", "m", { kind: "aviators", frame: GOLD, lens: "#4a4038" }),
  c("m.wayfarers", "Sunglasses", "m", { kind: "wayfarers", frame: BLACK, lens: "#25222c" }),
  c("m.sport", "Sport shades", "m", { kind: "sport", frame: "#3a4a6a", lens: "#3f6fb0" }),
  c("m.monocle", "Monocle", "m", { kind: "monocle", frame: GOLD }),
];

export const JEWELLERY: With<JewelP>[] = [
  c("none", "None", undefined, {}),
  c("f.studs", "Stud earrings", "f", { ears: "studs" }),
  c("f.hoops", "Hoop earrings", "f", { ears: "hoops" }),
  c("f.drops", "Drop earrings", "f", { ears: "drops" }),
  c("f.pearls", "Pearl earrings", "f", { ears: "pearls" }),
  c("f.necklace", "Necklace", "f", { neck: "necklace" }),
  c("f.pearlnecklace", "Pearl necklace", "f", { neck: "pearls", ears: "pearls" }),
  c("f.choker", "Choker", "f", { neck: "choker", ears: "studs" }),
  c("f.pendant", "Pendant", "f", { neck: "pendant" }),
  c("f.hoopsnecklace", "Hoops & necklace", "f", { ears: "hoops", neck: "necklace" }),
  c("f.scarf", "Scarf", "f", { neck: "scarf" }),
  c("m.stud", "Stud earring", "m", { ears: "studs" }),
  c("m.hoop", "Hoop earring", "m", { ears: "hoops" }),
  c("m.chain", "Chain", "m", { neck: "chain" }),
  c("m.pendant", "Pendant", "m", { neck: "pendant" }),
  c("m.dogtags", "Dog tags", "m", { neck: "dogtags" }),
  c("m.watch", "Watch", "m", { wrist: "watch" }),
  c("m.neckerchief", "Neckerchief", "m", { neck: "neckerchief" }),
  c("m.bowtie", "Bow tie", "m", { neck: "bowtie" }),
  c("m.scarf", "Scarf", "m", { neck: "scarf" }),
];

/** Colours for clothes, shoes, hats and trims. */
export const CLOTH_COLOURS: ColourChoice[] = [
  { id: "white", name: "White", hex: "#f3f0ea" },
  { id: "cream", name: "Cream", hex: "#efdfbd" },
  { id: "black", name: "Black", hex: "#35313b" },
  { id: "charcoal", name: "Charcoal", hex: "#55525e" },
  { id: "grey", name: "Grey", hex: "#8e939e" },
  { id: "silver", name: "Silver", hex: "#c3c7cf" },
  { id: "navy", name: "Navy", hex: "#2f406f" },
  { id: "denim", name: "Denim", hex: "#4f76b4" },
  { id: "royal", name: "Royal blue", hex: "#3a5fd0" },
  { id: "sky", name: "Sky", hex: "#8cc4ee" },
  { id: "powder", name: "Powder blue", hex: "#b9d6f2" },
  { id: "teal", name: "Teal", hex: "#2f9c96" },
  { id: "turquoise", name: "Turquoise", hex: "#45c2c0" },
  { id: "mint", name: "Mint", hex: "#9fe2c4" },
  { id: "sage", name: "Sage", hex: "#a3b98e" },
  { id: "forest", name: "Forest", hex: "#3f7c47" },
  { id: "olive", name: "Olive", hex: "#8b9146" },
  { id: "lime", name: "Lime", hex: "#b6d65a" },
  { id: "mustard", name: "Mustard", hex: "#e3b43d" },
  { id: "yellow", name: "Yellow", hex: "#f5dc6a" },
  { id: "peach", name: "Peach", hex: "#f8b892" },
  { id: "orange", name: "Orange", hex: "#ee8a3c" },
  { id: "coral", name: "Coral", hex: "#ef705f" },
  { id: "red", name: "Red", hex: "#cc373d" },
  { id: "burgundy", name: "Burgundy", hex: "#7d2a3c" },
  { id: "rose", name: "Rose", hex: "#f290b3" },
  { id: "blush", name: "Blush", hex: "#f6c3cf" },
  { id: "hotpink", name: "Hot pink", hex: "#e2508f" },
  { id: "lilac", name: "Lilac", hex: "#c6a8ec" },
  { id: "lavender", name: "Lavender", hex: "#d9cdf3" },
  { id: "purple", name: "Purple", hex: "#7b4cb2" },
  { id: "plum", name: "Plum", hex: "#5b2f5e" },
  { id: "brown", name: "Brown", hex: "#8a5a3a" },
  { id: "chocolate", name: "Chocolate", hex: "#5c3a28" },
  { id: "tan", name: "Tan", hex: "#cba57d" },
  { id: "khaki", name: "Khaki", hex: "#bfae7a" },
];

/** Each part of a look, the list it's chosen from, and what the creator calls it. */
export const LOOK_PARTS = {
  body: { label: "Body", list: BODIES as Choice[] },
  skin: { label: "Skin", list: SKINS as Choice[] },
  eyes: { label: "Eyes", list: EYES as Choice[] },
  eyeColour: { label: "Eye colour", list: EYE_COLOURS as Choice[] },
  mouth: { label: "Mouth", list: MOUTHS as Choice[] },
  face: { label: "Face", list: FACES as Choice[] },
  hair: { label: "Hair", list: HAIRS as Choice[] },
  hairColour: { label: "Hair colour", list: HAIR_COLOURS as Choice[] },
  facialHair: { label: "Beard", list: FACIAL_HAIR as Choice[] },
  top: { label: "Top", list: TOPS as Choice[] },
  topColour: { label: "Top colour", list: CLOTH_COLOURS as Choice[] },
  accentColour: { label: "Trim colour", list: CLOTH_COLOURS as Choice[] },
  bottom: { label: "Bottom", list: BOTTOMS as Choice[] },
  bottomColour: { label: "Bottom colour", list: CLOTH_COLOURS as Choice[] },
  shoes: { label: "Shoes", list: SHOES as Choice[] },
  shoeColour: { label: "Shoe colour", list: CLOTH_COLOURS as Choice[] },
  hat: { label: "Hat", list: HATS as Choice[] },
  hatColour: { label: "Hat colour", list: CLOTH_COLOURS as Choice[] },
  glasses: { label: "Glasses", list: GLASSES as Choice[] },
  jewellery: { label: "Jewellery", list: JEWELLERY as Choice[] },
} as const;

export type LookPart = keyof typeof LOOK_PARTS;
export const LOOK_PART_IDS = Object.keys(LOOK_PARTS) as LookPart[];

/** A look: the id of the choice for each part. */
export type Look = { v: 2 } & Record<LookPart, string>;

const BY_ID = Object.fromEntries(LOOK_PART_IDS.map((p) => [p, new Map(LOOK_PARTS[p].list.map((ch) => [ch.id, ch]))])) as Record<LookPart, Map<string, Choice>>;

/** A part's choices for a body (those for both, and those for it alone). */
export function choicesFor(part: LookPart, body: Sex): Choice[] {
  return LOOK_PARTS[part].list.filter((ch) => !ch.for || ch.for === body);
}

/** The choice a look has for a part (its parameters for drawing). */
export function choiceOf<T extends Choice = Choice>(look: Look, part: LookPart): T {
  return (BY_ID[part].get(look[part]) ?? LOOK_PARTS[part].list[0]) as T;
}

const DEFAULT_IDS: Record<Sex, Partial<Record<LookPart, string>>> = {
  f: { skin: "fair", eyes: "f.doe", eyeColour: "brown", mouth: "f.smile", face: "f.blush", hair: "f.long", hairColour: "brown", facialHair: "none", top: "f.tee", topColour: "coral", accentColour: "white", bottom: "f.jeans", bottomColour: "denim", shoes: "f.sneakers", shoeColour: "white", hat: "none", hatColour: "red", glasses: "none", jewellery: "none" },
  m: { skin: "light", eyes: "m.bright", eyeColour: "brown", mouth: "m.smile", face: "m.plain", hair: "m.side", hairColour: "brown", facialHair: "none", top: "m.tee", topColour: "teal", accentColour: "white", bottom: "m.jeans", bottomColour: "denim", shoes: "m.sneakers", shoeColour: "white", hat: "none", hatColour: "navy", glasses: "none", jewellery: "none" },
};

/** The same kind of thing for the other body (a woman's T-shirt for a man's), if there is one. */
function counterpart(part: LookPart, id: string, body: Sex): string | null {
  const m = /^[fm]\.(.+)$/.exec(id);
  if (!m) return null;
  const other = `${body}.${m[1]}`;
  return BY_ID[part].has(other) ? other : null;
}

/** Keep a choice if it suits the body; otherwise the same kind for that body, or the body's usual. */
function fit(part: LookPart, id: unknown, body: Sex): string {
  if (typeof id === "string") {
    const ch = BY_ID[part].get(id);
    if (ch && (!ch.for || ch.for === body)) return id;
    const twin = counterpart(part, id, body);
    if (twin) return twin;
  }
  return DEFAULT_IDS[body][part] ?? choicesFor(part, body)[0].id;
}

/** A look for a body, with every part kept or made to suit it. */
export function withBody(look: Look, body: Sex): Look {
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) if (part !== "body") out[part] = fit(part, look[part], body);
  return out;
}

/** A look from anything (saved or sent): every part a real choice for its body; looks from before (numbers) are turned into this kind. */
export function normalizeLook(raw: unknown): Look {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (r.v !== 2 && typeof r.hair === "number") return fromV1(r);
  const body: Sex = r.body === "m" ? "m" : "f";
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) if (part !== "body") out[part] = fit(part, r[part], body);
  return out;
}

/** A short text for a look, the same for the same look (to cache its picture). */
export function lookKey(look: Look): string {
  return LOOK_PART_IDS.map((p) => look[p]).join("|");
}

/** The look made from choice ids for a body; a short id ("long-waves") means the body's own. Unknown ids are an error. */
export function lookOfIds(body: Sex, spec: Partial<Record<LookPart, string>>): Look {
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) {
    if (part === "body") continue;
    const want = spec[part];
    if (want === undefined) {
      out[part] = DEFAULT_IDS[body][part] ?? choicesFor(part, body)[0].id;
      continue;
    }
    const id = BY_ID[part].has(`${body}.${want}`) ? `${body}.${want}` : want;
    const ch = BY_ID[part].get(id);
    if (!ch || (ch.for && ch.for !== body)) throw new Error(`No ${part} called "${want}" for ${body}`);
    out[part] = id;
  }
  return out;
}

// --- Looks from before (numbers into the first lists) -------------------------------------------

const V1: Partial<Record<LookPart, string[]>> = {
  skin: ["porcelain", "fair", "light", "beige", "honey", "golden", "bronze", "brown", "deep", "ebony"],
  eyes: ["bright", "lashes", "sparkle", "gentle", "sleepy"],
  eyeColour: ["brown", "dark", "hazel", "green", "blue", "grey", "violet"],
  mouth: ["smile", "wide", "grin", "open", "calm", "red"],
  face: ["plain", "blush", "freckles", "both", "mark", "rosy"],
  hair: ["side", "quiff", "messy", "buzz", "short-curls", "pixie", "bob", "long", "waves", "pony", "bun", "twin", "braid", "half-up", "afro", "curls", "shoulder", "bald"],
  hairColour: ["black", "espresso", "brown", "chestnut", "auburn", "ginger", "strawberry", "honey", "platinum", "silver", "pink", "lavender", "blue", "mint"],
  facialHair: ["none", "stubble", "moustache", "short", "full"],
  top: ["tee", "striped", "tank", "blouse", "shirt", "hoodie", "sweater", "cardigan", "plaid", "denim", "overalls", "sundress", "floral", "trench"],
  bottom: ["jeans", "shorts", "skirt", "longskirt"],
  shoes: ["sneakers", "boots", "flats"],
  hat: ["none", "beanie", "cap", "sun", "beret", "bucket", "bandana", "headband", "bow", "crown", "flower"],
  glasses: ["none", "round", "square", "roundsun"],
  jewellery: ["none", "studs", "necklace", "hoopsnecklace"],
};
const V1_CLOTH = ["white", "cream", "black", "grey", "navy", "denim", "sky", "teal", "mint", "forest", "olive", "mustard", "peach", "coral", "red", "rose", "lilac", "purple", "brown", "tan"];

function fromV1(r: Record<string, unknown>): Look {
  const at = (part: LookPart) => {
    const n = r[part];
    return typeof n === "number" ? (V1[part]?.[Math.max(0, Math.floor(n))] ?? undefined) : undefined;
  };
  const hairId = at("hair") ?? "";
  const herHair = ["pixie", "bob", "long", "waves", "pony", "bun", "twin", "braid", "half-up", "curls"].includes(hairId);
  const herTop = ["blouse", "tank", "sundress", "floral"].includes(at("top") ?? "");
  const herBottom = ["skirt", "longskirt"].includes(at("bottom") ?? "");
  const his = (at("facialHair") ?? "none") !== "none" || ["side", "quiff", "buzz", "bald"].includes(hairId);
  const body: Sex = his && !herTop && !herBottom ? "m" : herHair || herTop || herBottom ? "f" : "m";
  const ids: Record<string, unknown> = { body };
  for (const part of Object.keys(V1) as LookPart[]) {
    const id = at(part);
    if (!id) continue;
    ids[part] = BY_ID[part].has(id) ? id : `${body}.${id}`;
  }
  for (const [part, from] of [["topColour", "topColour"], ["bottomColour", "bottomColour"], ["shoeColour", "shoeColour"], ["hatColour", "hatColour"]] as const) {
    const n = r[from];
    if (typeof n === "number") ids[part] = V1_CLOTH[Math.floor(n)];
  }
  ids.v = 2;
  return normalizeLook(ids);
}

// --- Names ----------------------------------------------------------------------------------

export const NAMES: Record<Sex, string[]> = {
  f: [
    "Ada", "Alma", "Amara", "Anya", "Ava", "Bea", "Bella", "Cleo", "Chloe", "Clara", "Cora", "Daisy", "Delia", "Eden", "Elena", "Eliza", "Elsie", "Ember", "Esme", "Eva",
    "Fern", "Freya", "Gemma", "Gwen", "Hana", "Hazel", "Ines", "Iris", "Isla", "Ivy", "Jade", "June", "Kira", "Lana", "Leila", "Lila", "Lina", "Lucy", "Luna", "Lydia",
    "Mabel", "Maeve", "Maya", "Mei", "Mila", "Mira", "Nadia", "Nia", "Nina", "Noor", "Nora", "Olive", "Opal", "Pearl", "Pia", "Poppy", "Priya", "Rosa", "Rose", "Ruby",
    "Sadie", "Sage", "Sofia", "Stella", "Suki", "Tara", "Tess", "Thea", "Uma", "Vera", "Wren", "Yara", "Yuki", "Zara", "Zoe",
  ],
  m: [
    "Aaron", "Abe", "Adam", "Ari", "Arjun", "Arlo", "Ben", "Caleb", "Cal", "Dante", "Dev", "Diego", "Eli", "Emil", "Ezra", "Felix", "Finn", "Gabe", "Gus", "Hank",
    "Henry", "Hugo", "Ian", "Ike", "Jack", "Jonah", "Jude", "Kai", "Kenji", "Kofi", "Leo", "Levi", "Liam", "Luca", "Marcus", "Mateo", "Max", "Milo", "Nate", "Nico",
    "Noah", "Omar", "Oscar", "Otto", "Owen", "Pablo", "Quinn", "Rafael", "Ravi", "Rex", "Ryan", "Sam", "Sami", "Sean", "Silas", "Sol", "Sven", "Theo", "Tomas", "Tobi",
    "Victor", "Wes", "Will", "Yusuf", "Zane", "Zeke",
  ],
};

/** A random name for a body. */
export function randomName(body: Sex, random: () => number = Math.random): string {
  const list = NAMES[body];
  return list[Math.floor(random() * list.length)];
}

// --- The examples ----------------------------------------------------------------------------

export interface Example {
  name: string;
  look: Look;
}

const ex = (name: string, body: Sex, spec: Partial<Record<LookPart, string>>): Example => ({ name, look: lookOfIds(body, spec) });

/** Fifty people to start from: the ten townsfolk, then forty more, women and men, of every skin tone, dressed with colours that go together. */
export const EXAMPLES: Example[] = [
  // the ten townsfolk (the old animal heroes' people)
  ex("June", "f", { skin: "fair", eyes: "lashes", eyeColour: "green", face: "both", hair: "waves-curtain", hairColour: "auburn", top: "overalls", topColour: "cream", bottomColour: "forest", hat: "flower", hatColour: "rose", bottom: "jeans", shoes: "sneakers", shoeColour: "white" }),
  ex("Theo", "m", { skin: "light", eyeColour: "hazel", facialHair: "stubble", hair: "messy", hairColour: "chestnut", hat: "beanie", hatColour: "mustard", top: "fisherman", topColour: "navy", bottom: "jeans", bottomColour: "denim", shoes: "boots", shoeColour: "brown" }),
  ex("Priya", "f", { skin: "golden", eyes: "cat", eyeColour: "dark", mouth: "berry", hair: "braid", hairColour: "espresso", top: "peasant", topColour: "coral", accentColour: "mustard", bottom: "longskirt", bottomColour: "cream", shoes: "flats", shoeColour: "mustard", jewellery: "hoops" }),
  ex("Marcus", "m", { skin: "deep", eyeColour: "dark", mouth: "wide", facialHair: "full", hair: "fade", hairColour: "black", top: "plaid", topColour: "red", bottom: "chinos", bottomColour: "khaki", shoes: "workboots", shoeColour: "brown" }),
  ex("Sofia", "f", { skin: "honey", eyes: "doe", eyeColour: "brown", mouth: "wide", hair: "curls", hairColour: "espresso", top: "denim", topColour: "purple", accentColour: "white", bottom: "pleated", bottomColour: "black", shoes: "maryjanes", shoeColour: "red", jewellery: "hoops" }),
  ex("Ezra", "m", { skin: "fair", eyes: "kind", eyeColour: "blue", hair: "messy-fringe", hairColour: "honey", glasses: "round", top: "cardigan", topColour: "forest", bottom: "chinos", bottomColour: "brown", shoes: "loafers", shoeColour: "tan" }),
  ex("Mei", "f", { skin: "ivory", eyes: "sparkle", eyeColour: "dark", hair: "bob", hairColour: "black", top: "hoodie", topColour: "teal", bottom: "shorts", bottomColour: "denim", shoes: "sneakers", shoeColour: "white" }),
  ex("Hank", "m", { skin: "bronze", eyes: "kind", eyeColour: "brown", mouth: "content", facialHair: "full", hair: "balding", hairColour: "silver", hat: "captain", hatColour: "navy", top: "peacoat", topColour: "navy", bottom: "suit", bottomColour: "charcoal", shoes: "boots", shoeColour: "black" }),
  ex("Rosa", "f", { skin: "beige", eyeColour: "brown", mouth: "grin", face: "freckles", hair: "pony", hairColour: "chestnut", hat: "bandana", hatColour: "red", top: "overalls", topColour: "white", bottomColour: "denim", shoes: "ankleboots", shoeColour: "brown" }),
  ex("Kai", "m", { skin: "tan", eyeColour: "dark", mouth: "wide", hair: "half-up", hairColour: "black", top: "hawaiian", topColour: "teal", accentColour: "cream", bottom: "boardshorts", bottomColour: "tan", shoes: "sandals", shoeColour: "brown", jewellery: "pendant" }),
  // forty more
  ex("Lila", "f", { skin: "porcelain", eyes: "dreamy", eyeColour: "sky", face: "rosy", hair: "verylong", hairColour: "platinum", top: "sundress", topColour: "powder", accentColour: "white", shoes: "sandals", shoeColour: "white", hat: "ribbon", hatColour: "white" }),
  ex("Omar", "m", { skin: "brown", eyeColour: "dark", facialHair: "short", hair: "side", hairColour: "black", top: "bomber", topColour: "olive", bottom: "joggers", bottomColour: "black", shoes: "sneakers", shoeColour: "white" }),
  ex("Hana", "f", { skin: "fair", eyes: "starry", eyeColour: "pink", mouth: "open", hair: "twin", hairColour: "pink", hatColour: "white", hat: "bow", top: "sailor", topColour: "white", accentColour: "navy", bottom: "pleated", bottomColour: "navy", shoes: "maryjanes", shoeColour: "black" }),
  ex("Felix", "m", { skin: "light", eyeColour: "green", face: "freckles", hair: "quiff", hairColour: "ginger", top: "graphic", topColour: "mustard", bottom: "rolled", bottomColour: "denim", shoes: "hightops", shoeColour: "red" }),
  ex("Zara", "f", { skin: "deep", eyes: "cat", eyeColour: "amber", mouth: "red", hair: "afro", hairColour: "black", top: "offshoulder", topColour: "mustard", bottom: "longskirt", bottomColour: "teal", shoes: "sandals", shoeColour: "tan", jewellery: "hoopsnecklace" }),
  ex("Leo", "m", { skin: "honey", eyeColour: "hazel", mouth: "grin", hair: "curly-top", hairColour: "brown", top: "hoodie", topColour: "red", bottom: "joggers", bottomColour: "grey", shoes: "sneakers", shoeColour: "black" }),
  ex("Nia", "f", { skin: "ebony", eyes: "sparkle", eyeColour: "dark", mouth: "wide", hair: "puff", hairColour: "black", top: "floral", topColour: "coral", accentColour: "yellow", shoes: "flats", shoeColour: "cream", jewellery: "studs" }),
  ex("Ben", "m", { skin: "fair", eyes: "calm", eyeColour: "grey", facialHair: "boxed", hair: "ivy", hairColour: "brown", top: "sweater", topColour: "cream", bottom: "chinos", bottomColour: "navy", shoes: "boots", shoeColour: "brown" }),
  ex("Ava", "f", { skin: "light", eyes: "lashes", eyeColour: "hazel", hair: "waves", hairColour: "honey", top: "crop-cardigan", topColour: "lilac", accentColour: "white", bottom: "skirt", bottomColour: "cream", shoes: "flats", shoeColour: "brown", hat: "bigbow", hatColour: "lilac" }),
  ex("Sam", "m", { skin: "peach", eyeColour: "brown", hair: "messy", hairColour: "black", top: "raglan", topColour: "white", accentColour: "navy", bottom: "shorts", bottomColour: "olive", shoes: "sneakers", shoeColour: "white", hat: "backcap", hatColour: "navy" }),
  ex("Iris", "f", { skin: "porcelain", eyes: "gentle", eyeColour: "violet", hair: "pixie", hairColour: "lavender", top: "blouse", topColour: "white", bottom: "culottes", bottomColour: "purple", shoes: "flats", shoeColour: "black", jewellery: "pearls" }),
  ex("Jonah", "m", { skin: "golden", eyeColour: "dark", mouth: "wide", hair: "surfer", hairColour: "darkbrown", top: "flannel", topColour: "forest", accentColour: "white", bottom: "jeans", bottomColour: "denim", shoes: "boots", shoeColour: "tan" }),
  ex("Maya", "f", { skin: "bronze", eyes: "doe", eyeColour: "brown", face: "rosy", hair: "long-middle", hairColour: "espresso", top: "striped", topColour: "navy", accentColour: "white", bottom: "denimskirt", bottomColour: "red", shoes: "sneakers", shoeColour: "navy" }),
  ex("Luca", "m", { skin: "light", eyeColour: "brown", facialHair: "stubble", hair: "slick", hairColour: "espresso", top: "suit", topColour: "navy", accentColour: "burgundy", bottom: "suit", bottomColour: "navy", shoes: "dress", shoeColour: "black" }),
  ex("Elena", "f", { skin: "beige", eyes: "almond", eyeColour: "green", mouth: "pink", hair: "half-up", hairColour: "auburn", top: "cable", topColour: "mustard", bottom: "longskirt", bottomColour: "brown", shoes: "kneeboots", shoeColour: "brown" }),
  ex("Diego", "m", { skin: "olive", eyeColour: "brown", mouth: "grin", facialHair: "moustache", hair: "wavy", hairColour: "black", top: "polo", topColour: "coral", bottom: "chinos", bottomColour: "tan", shoes: "loafers", shoeColour: "brown" }),
  ex("Chloe", "f", { skin: "fair", eyes: "sparkle", eyeColour: "blue", face: "both", hair: "pony-blunt", hairColour: "strawberry", hatColour: "mint", top: "tee", topColour: "mint", bottom: "pleated", bottomColour: "navy", shoes: "sneakers", shoeColour: "white" }),
  ex("Ari", "m", { skin: "honey", eyes: "calm", eyeColour: "hazel", hair: "short-curls", hairColour: "black", glasses: "thick", top: "sweatervest", topColour: "sage", bottom: "chinos", bottomColour: "charcoal", shoes: "loafers", shoeColour: "brown" }),
  ex("Noor", "f", { skin: "brown", eyes: "cat", eyeColour: "dark", mouth: "berry", face: "mark", hair: "long", hairColour: "black", top: "wrap", topColour: "teal", accentColour: "mustard", shoes: "heels", shoeColour: "mustard", jewellery: "drops" }),
  ex("Finn", "m", { skin: "porcelain", eyeColour: "blue", face: "freckles", hair: "shaggy", hairColour: "ginger", top: "rugby", topColour: "navy", accentColour: "white", bottom: "chinos", bottomColour: "tan", shoes: "sneakers", shoeColour: "navy", hat: "beanie", hatColour: "red" }),
  ex("Ruby", "f", { skin: "light", eyes: "cat", eyeColour: "brown", mouth: "red", hair: "bob-sleek", hairColour: "auburn", top: "trench", topColour: "red", bottom: "leggings", bottomColour: "black", shoes: "ankleboots", shoeColour: "black", hat: "beret", hatColour: "black" }),
  ex("Mateo", "m", { skin: "bronze", eyeColour: "dark", mouth: "wide", hair: "curly-top", hairColour: "espresso", top: "denim", topColour: "denim", accentColour: "white", bottom: "jeans", bottomColour: "black", shoes: "sneakers", shoeColour: "white" }),
  ex("Yuki", "f", { skin: "porcelain", eyes: "sparkle", eyeColour: "dark", face: "rosy", hair: "bun", hairColour: "black", top: "sweater", topColour: "rose", bottom: "pleated", bottomColour: "grey", shoes: "maryjanes", shoeColour: "white" }),
  ex("Oscar", "m", { skin: "fair", eyes: "kind", eyeColour: "green", facialHair: "lumberjack", hair: "shoulder", hairColour: "strawberry", top: "plaid", topColour: "teal", bottom: "jeans", bottomColour: "brown", shoes: "workboots", shoeColour: "brown" }),
  ex("Amara", "f", { skin: "deep", eyes: "doe", eyeColour: "brown", mouth: "wide", hair: "curls-middle", hairColour: "black", top: "dots", topColour: "mustard", accentColour: "white", shoes: "heels", shoeColour: "coral", jewellery: "studs" }),
  ex("Jude", "m", { skin: "ebony", eyeColour: "dark", mouth: "grin", hair: "twists", hairColour: "black", top: "ziphoodie", topColour: "grey", bottom: "joggers", bottomColour: "black", shoes: "hightops", shoeColour: "red" }),
  ex("Tess", "f", { skin: "fair", eyes: "lashes", eyeColour: "grey", face: "both", hair: "braids", hairColour: "honey", top: "pinafore", topColour: "rose", accentColour: "white", shoes: "kneeboots", shoeColour: "brown", hat: "straw", hatColour: "cream" }),
  ex("Rafael", "m", { skin: "honey", eyeColour: "brown", facialHair: "vandyke", hair: "pomp", hairColour: "brown", top: "rolled", topColour: "coral", bottom: "chinos", bottomColour: "cream", shoes: "loafers", shoeColour: "brown" }),
  ex("Lucy", "f", { skin: "light", eyes: "starry", eyeColour: "green", hair: "space-buns", hairColour: "brown", hatColour: "red", top: "tiered", topColour: "red", shoes: "maryjanes", shoeColour: "black" }),
  ex("Sven", "m", { skin: "porcelain", eyes: "calm", eyeColour: "blue", facialHair: "braided", hair: "long", hairColour: "platinum", top: "fisherman", topColour: "grey", bottom: "jeans", bottomColour: "navy", shoes: "boots", shoeColour: "brown" }),
  ex("Maeve", "f", { skin: "porcelain", eyes: "doe", eyeColour: "green", face: "freckles", hair: "curls", hairColour: "ginger", top: "cardigan", topColour: "forest", accentColour: "cream", bottom: "longskirt", bottomColour: "cream", shoes: "ankleboots", shoeColour: "brown", hat: "crown" }),
  ex("Kofi", "m", { skin: "deep", eyeColour: "dark", mouth: "wide", facialHair: "stubble", hair: "fade-curly", hairColour: "black", top: "striped", topColour: "mustard", accentColour: "navy", bottom: "cargo", bottomColour: "navy", shoes: "sneakers", shoeColour: "white" }),
  ex("Isla", "f", { skin: "fair", eyes: "dreamy", eyeColour: "blue", face: "rosy", hair: "verylong-waves", hairColour: "blue", top: "maxi", topColour: "powder", shoes: "sandals", shoeColour: "white", jewellery: "necklace" }),
  ex("Tomas", "m", { skin: "beige", eyes: "kind", eyeColour: "brown", hair: "curtains", hairColour: "chestnut", glasses: "square", top: "shirt", topColour: "olive", bottom: "chinos", bottomColour: "tan", shoes: "loafers", shoeColour: "brown" }),
  ex("Esme", "f", { skin: "golden", eyes: "cat", eyeColour: "hazel", mouth: "red", hair: "pixie", hairColour: "black", top: "blazer", topColour: "black", accentColour: "white", bottom: "denimskirt", bottomColour: "rose", shoes: "ankleboots", shoeColour: "black", jewellery: "studs", glasses: "catsun" }),
  ex("Hugo", "m", { skin: "light", eyeColour: "hazel", hair: "fauxhawk", hairColour: "mint", top: "leather", topColour: "black", accentColour: "white", bottom: "ripped", bottomColour: "grey", shoes: "boots", shoeColour: "black", jewellery: "chain" }),
  ex("Leila", "f", { skin: "olive", eyes: "lashes", eyeColour: "brown", face: "mark", hair: "pony-low", hairColour: "darkbrown", top: "cami", topColour: "mustard", bottom: "flares", bottomColour: "denim", shoes: "sandals", shoeColour: "tan", jewellery: "drops" }),
  ex("Wes", "m", { skin: "brown", eyeColour: "brown", mouth: "calm", facialHair: "horseshoe", hair: "receding", hairColour: "espresso", top: "trench", topColour: "tan", bottom: "suit", bottomColour: "brown", shoes: "dress", shoeColour: "black", hat: "fedora", hatColour: "olive" }),
  ex("Cora", "f", { skin: "honey", eyes: "sparkle", eyeColour: "green", face: "both", hair: "short-curls", hairColour: "chestnut", top: "crop", topColour: "lilac", bottom: "shorts", bottomColour: "denim", shoes: "sneakers", shoeColour: "white", hat: "headband", hatColour: "mustard" }),
  ex("Arjun", "m", { skin: "golden", eyeColour: "dark", mouth: "wide", facialHair: "short", hair: "undercut", hairColour: "black", top: "henley", topColour: "teal", bottom: "chinos", bottomColour: "cream", shoes: "sneakers", shoeColour: "brown" }),
];

/** The ten townsfolk, by the hero id an adventure may have saved (old animal ids included). */
const TOWNSFOLK: Record<HeroId, number> = { june: 0, theo: 1, priya: 2, marcus: 3, sofia: 4, ezra: 5, mei: 6, hank: 7, rosa: 8, kai: 9 };

/** The look of a townsperson chosen before there were custom looks. */
export function townsfolkLook(id: HeroId): Look {
  return EXAMPLES[TOWNSFOLK[id] ?? 0].look;
}

/** Rook, the kid from the story: a red cap and a sky-blue tee. */
export const ROOK_LOOK = lookOfIds("m", { skin: "light", eyeColour: "brown", face: "freckles", mouth: "wide", hair: "messy", hairColour: "brown", hat: "cap", hatColour: "red", top: "tee", topColour: "sky", bottom: "shorts", bottomColour: "tan", shoes: "sneakers", shoeColour: "white" });

/** Gran, who sails: a silver bob, round glasses and yellow oilskins. */
export const GRAN_LOOK = lookOfIds("f", { skin: "fair", eyes: "gentle", eyeColour: "blue", mouth: "smile", hair: "bob-sleek", hairColour: "silver", glasses: "round", hat: "bucket", hatColour: "mustard", top: "raincoat", topColour: "mustard", bottom: "jeans", bottomColour: "navy", shoes: "ankleboots", shoeColour: "navy" });

/** How a player looks: the look they made, or the townsperson they chose in an older adventure; null before either. */
export function lookOf(p: { look?: Look | null; hero?: string | null } | null | undefined): Look | null {
  if (!p) return null;
  if (p.look) return p.look;
  const id = personId(p.hero ?? null);
  return id ? townsfolkLook(id) : null;
}

/** A random look for a body (the creator's "Surprise me"): mostly no hat, glasses or beard, so it still looks like someone. */
export function randomLook(body: Sex, random: () => number = Math.random): Look {
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) {
    if (part === "body") continue;
    const list = choicesFor(part, body);
    out[part] = list[Math.floor(random() * list.length)].id;
  }
  if (random() < 0.6) out.hat = "none";
  if (random() < 0.7) out.glasses = "none";
  if (random() < 0.6) out.facialHair = "none";
  if (random() < 0.5) out.jewellery = "none";
  return out;
}

// --- Saved characters -------------------------------------------------------------------------

export interface SavedCharacter {
  id: string;
  name: string;
  look: Look;
}

/** The most characters a player can keep. */
export const MAX_CHARACTERS = 40;

/** A saved character from anything (checked on the server), or null if it isn't one. */
export function normalizeCharacter(raw: unknown): SavedCharacter | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" && /^[a-z0-9-]{1,40}$/.test(r.id) ? r.id : null;
  if (!id) return null;
  const name = typeof r.name === "string" ? r.name.trim().slice(0, 30) : "";
  return { id, name: name || "Someone", look: normalizeLook(r.look) };
}

// --- Pick from five: narrowing down by choosing ----------------------------------------------

/** What a round of picking changes: one area at a time, or the areas in turn ("any"). */
export type Focus = "any" | "hair" | "face" | "clothes" | "extras";

export const FOCUS_PARTS: Record<Exclude<Focus, "any">, LookPart[]> = {
  hair: ["hair", "hairColour", "facialHair"],
  face: ["skin", "eyes", "eyeColour", "mouth", "face"],
  clothes: ["top", "topColour", "accentColour", "bottom", "bottomColour", "shoes", "shoeColour"],
  extras: ["hat", "hatColour", "glasses", "jewellery"],
};

export const FOCUS_NAMES: Record<Focus, string> = { any: "A bit of everything", hair: "Hair", face: "Face", clothes: "Clothes", extras: "Hat, glasses & jewellery" };

/** With "any", the areas take turns, round by round. */
const TURNS: Exclude<Focus, "any">[] = ["hair", "clothes", "face", "extras"];

/** The area a round changes. */
export function focusOf(focus: Focus, round: number): Exclude<Focus, "any"> {
  return focus === "any" ? TURNS[(Math.max(1, round) - 1) % TURNS.length] : focus;
}

/** How likely a part outside the round's area is to change too: less each round, as the look settles. */
export function driftOf(round: number): number {
  return Math.max(0.01, 0.06 * Math.pow(0.7, Math.max(1, round) - 1));
}

/** Another choice of a part for a body (a random one, not the one it has). */
function another(part: LookPart, body: Sex, current: string, random: () => number): string {
  const list = choicesFor(part, body).filter((c) => c.id !== current);
  return list.length ? list[Math.floor(random() * list.length)].id : current;
}

/** Five people to start from: all different, all of the body. */
export function firstPicks(body: Sex, count = 5, random: () => number = Math.random): Look[] {
  const out: Look[] = [];
  const seen = new Set<string>();
  for (let tries = 0; out.length < count && tries < count * 20; tries++) {
    const look = randomLook(body, random);
    if (!seen.has(lookKey(look))) {
      seen.add(lookKey(look));
      out.push(look);
    }
  }
  return out;
}

/**
 * People like the one picked: each changes one to three things in the round's
 * area (so the picks show real choices there), and, now and then, something
 * else (less often each round). All different from each other and from it.
 */
export function variations(parent: Look, round: number, focus: Focus = "any", count = 5, random: () => number = Math.random): Look[] {
  const body = parent.body as Sex;
  const area = FOCUS_PARTS[focusOf(focus, round)].filter((part) => choicesFor(part, body).length > 1);
  const drift = driftOf(round);
  const out: Look[] = [];
  const seen = new Set([lookKey(parent)]);
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const child = { ...parent } as Look;
    const order = [...area].sort(() => random() - 0.5);
    const n = 1 + Math.floor(random() * Math.min(3, order.length));
    for (const part of order.slice(0, n)) child[part] = another(part, body, child[part], random);
    for (const part of LOOK_PART_IDS) if (part !== "body" && !area.includes(part) && random() < drift) child[part] = another(part, body, child[part], random);
    const look = normalizeLook(child);
    const key = lookKey(look);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(look);
    }
  }
  return out;
}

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
import { ARMS, BUILDS, CHESTS, LEGS, SHAPE_PARTS, SHOULDERS, WAISTS, type ShapePart } from "./shapes";

export { BUILDS, SHAPE_PARTS, type ShapePart };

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

/** Haircuts drawn one by one (people/cuts.ts). */
export type CutId =
  | "side" | "sideWavy" | "ivy" | "slick" | "slickFade" | "combOver" | "quiff" | "pomp" | "undercut" | "sideShave" | "twoBlock"
  | "frenchCrop" | "textured" | "fringeFade" | "messyFringe" | "fringe" | "bowl" | "ear" | "shaggy" | "choppy" | "wolf" | "longShaggy"
  | "mullet" | "topKnot" | "sweptBack" | "waves" | "cornrows";

export interface HairP {
  /** One of the cuts drawn by hand: it replaces the crown, fringe and sides (which still say how it looks from behind and under a hat). */
  style?: CutId;
  crown?: "round" | "volume" | "flat" | "spiky" | "quiff" | "pomp" | "messy" | "curly" | "coily" | "buzz" | "bald" | "slick" | "mohawk" | "fauxhawk" | "fade" | "balding";
  fringe?: "open" | "blunt" | "side" | "curtain" | "middle" | "wispy" | "longSide" | "short" | "parted" | "slick" | "receding" | "choppy" | "none";
  length?: "crop" | "ear" | "chin" | "shoulder" | "chest" | "waist";
  texture?: "straight" | "wavy" | "curly" | "coily" | "locs";
  tie?: "ponyHigh" | "ponyLow" | "ponySide" | "bunTop" | "bunLow" | "spaceBuns" | "twin" | "twinLow" | "braidSide" | "braids" | "halfUp" | "manBun" | "topKnot" | "puff" | "mullet" | "bubble" | "ponyBraid" | "claw" | "crownBraid" | "bantu";
  /** Smaller or bigger than usual. */
  vol?: number;
  /**
   * How it's cut: uneven points, straight cheek-length sides, layers that flick
   * out, level ends, or tucked behind an ear; box: small plaits instead of
   * locs; lines: a pattern shaved into the sides; cornrows, brushed waves, or a
   * flat top.
   */
  cut?: "choppy" | "hime" | "layers" | "blunt" | "tucked" | "box" | "lines" | "cornrows" | "waves" | "flattop";
  /** Long hair in front of the shoulders (usual), behind both of them, or one of each. */
  drape?: "front" | "back" | "one";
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

/** What's printed on cloth, or woven or knitted into it (drawn by prints.ts), or how it's cut and sewn (the first four). */
export type Print =
  | "raglan" | "quilted" | "denim" | "tiers"
  | "stripes" | "thin" | "broad" | "ticking" | "pinstripe" | "plaid" | "gingham" | "windowpane" | "checker" | "houndstooth" | "argyle"
  | "dots" | "bigdots" | "geo" | "chevron" | "waves" | "floral" | "palms" | "hearts" | "stars" | "flakes" | "leopard" | "zebra" | "camo" | "tiedye" | "dip"
  | "fairisle" | "blanket" | "patchwork" | "tweed" | "cable" | "rib" | "waffle" | "cord" | "eyelet" | "diamond" | "vquilt";

export interface TopP {
  sleeves: "none" | "straps" | "cap" | "short" | "elbow" | "threequarter" | "long" | "puff" | "rolled" | "offShoulder" | "flutter" | "bell" | "balloon";
  neck: "halter" | "oneshoulder" | "funnel" | "camp" | "peterpan" | "stand" | "strap" | "cowl" | "crew" | "v" | "scoop" | "square" | "collar" | "turtle" | "hood" | "boat" | "henley" | "polo" | "wrap" | "sailor";
  len: "crop" | "waist" | "hip" | "tunic" | "dress" | "midi" | "maxi" | "coat" | "longcoat";
  open?: "cardigan" | "jacket" | "zip" | "blazer" | "shirt";
  pattern?: Print;
  extras?: ("halfZip" | "thumbholes" | "panels" | "strap" | "glow" | "wrapSash" | "cape" | "shawl" | "furCollar" | "bracers" | "tuck" | "racer" | "colourBlock" | "buttons" | "pocket" | "pockets" | "belt" | "bow" | "tie" | "ruffle" | "apron" | "bib" | "vest" | "star" | "laces" | "drawstrings" | "doubleButtons" | "cuffs" | "hem" | "sash" | "patch" | "lapels" | "innerAccent" | "sleevesInner"
    // colours in blocks, and figures
    | "racing" | "vyoke" | "bands" | "split" | "ringer" | "cricket" | "sunset" | "ridge" | "swell" | "number"
    // how it's closed and held
    | "asymzip" | "toggles" | "cinch" | "chestzip" | "anorak" | "utility" | "flapchest" | "epaulettes" | "braces"
    // its shape
    | "peplum" | "asymhem" | "keyhole" | "crossback" | "lowback" | "twist" | "tails" | "waistseam"
    // sewn into it, or on it
    | "pintucks" | "frills" | "smock" | "elbows" | "sherpa" | "gilet" | "furHood" | "furCuffs")[];
  /** Trousers in one piece with it (a ski suit, a jumpsuit), in its own colour: what's chosen for the legs isn't seen then. */
  legs?: BottomP;
  /** How much a dress or coat spreads out below the waist. */
  flare?: number;
  /** How close it's cut. */
  fit?: "fitted" | "regular" | "relaxed" | "oversized";
  /** What it's made of: how it folds, shines and what its surface is like. */
  fabric?: Fabric;
  /** The colour of what's worn under it, when it isn't the trim colour. */
  inner?: string;
}

export type Fabric = "jersey" | "heather" | "fleece" | "knit" | "denim" | "woven" | "linen" | "nylon" | "leather" | "wool" | "twill";

export interface BottomP {
  kind: "trousers" | "shorts" | "skirt";
  cut?: "capri" | "ski" | "flareleg" | "barrel" | "harem" | "palazzo" | "carpenter" | "insulated" | "slouchy" | "performance" | "tech" | "track" | "wrapped" | "slim" | "straight" | "wide" | "flare" | "leggings" | "jogger" | "cargo" | "suit" | "rolled" | "ripped" | "culottes" | "board";
  /** Where the hem is: of a skirt, from the top of the legs (0) to the ankle (1); of shorts, from the hip (0) to the knee (1). */
  hem?: number;
  style?: "aline" | "pleated" | "tiered" | "pencil" | "denim" | "tennis" | "wrap" | "asym" | "bubble" | "ruffled" | "slip" | "mermaid" | "kilt" | "tulle" | "quilted" | "knit" | "buttoned";
  fabric?: Fabric;
  pattern?: Print;
  extras?: ("sidestripe" | "ziphem" | "knees" | "snaps" | "paperbag" | "pleats" | "crease" | "seams" | "sash" | "worklegs" | "turnup" | "rawhem" | "slits" | "calfmesh" | "thighpocket")[];
}

export type ShoeKind =
  | "sneakers" | "canvas" | "hightops" | "slipons" | "skate" | "runners" | "chunky" | "basketball"
  | "loafers" | "tassels" | "platformloafers" | "boat" | "espadrilles" | "clogs" | "slippers" | "mules"
  | "dress" | "brogues" | "monks" | "flats" | "pointflats" | "maryjanes"
  | "heels" | "kittenheels" | "slingbacks" | "strappyheels" | "blockheels" | "tbars" | "platforms" | "wedges" | "jutewedges"
  | "sandals" | "slides" | "flipflops" | "corksandals" | "gladiators" | "tallgladiators" | "sportsandals" | "wooden"
  | "ankleboots" | "chelsea" | "desert" | "boots" | "workboots" | "moctoes" | "hiking" | "sheepskin" | "cowboy"
  | "combat" | "platformboots" | "rain" | "snow" | "kneeboots" | "heeledboots" | "thighboots" | "wraps" | "techboots"
  | "court" | "retrorunners" | "trail" | "knitsock" | "platformsneakers" | "training" | "climbing" | "cycling" | "rollerskates"
  | "iceskates" | "skiboots" | "puffboots" | "watershoes" | "boxing" | "studs" | "splittoe" | "derbies" | "crepe"
  | "drivers" | "moccasins" | "woven" | "loafermules" | "gardenclogs" | "suedeclogs" | "velvetslippers" | "strawflats" | "ribbonflats"
  | "balletslippers" | "meshflats" | "cutouts" | "fisherman" | "jellies" | "fluffyslides" | "puffslides" | "toeloops" | "crossed"
  | "platformsandals" | "spectators" | "creepers" | "singlemonk" | "spats" | "oxfordheels" | "peeptoes" | "anklestraps" | "coneheels"
  | "strappymules" | "bowheels" | "tieheels" | "furhikers" | "strapboots" | "zipboots" | "engineer" | "logger" | "duck"
  | "westernankle" | "anklerain" | "chunkychelsea" | "slouch" | "sockboots" | "gogo" | "buttoned";

export interface ShoeP {
  kind: ShoeKind;
}

export interface HatP {
  kind: string;
}

export interface GlassesP {
  kind: "round" | "oval" | "cateye" | "biground" | "square" | "rect" | "rimless" | "halfrim" | "thick" | "aviators" | "wayfarers" | "heart" | "sport" | "monocle" | "visor" | "browline" | "octagon" | "hexagon" | "shield" | "tinyoval" | "oversized" | "pilot" | "flattop" | "butterfly" | "halfmoon";
  frame: string;
  /** Dark lenses (sunglasses), in this colour. */
  lens?: string;
  /** The lenses are only tinted: the eyes show through. */
  tint?: true;
}

export interface JewelP {
  ears?: "studs" | "hoops" | "drops" | "pearls" | "long" | "huggies" | "bighoops" | "cluster" | "stars" | "shells" | "chandelier" | "tassels" | "cuffs";
  neck?: "necklace" | "pearls" | "choker" | "pendant" | "chain" | "dogtags" | "neckerchief" | "bowtie" | "scarf" | "stone" | "layers" | "curb" | "beads" | "bib" | "locket" | "lariat" | "shell" | "arrowhead" | "whistle" | "camera" | "bolo" | "tie" | "silkscarf" | "neckphones";
  wrist?: "watch" | "wraps" | "bangles" | "cuff" | "beads" | "links" | "strap" | "smart" | "sweatbands" | "corsage";
}

export interface FaceP {
  marks: ("blush" | "dimples" | "heart" | "scar" | "bandaid" | "sun" | "strokes" | "dots" | "band" | "seams")[];
}

export interface BeardP {
  kind: string;
}

/** A way of standing: angles are degrees from straight down, outwards; the left of the picture first. */
export interface PoseP {
  shoulders?: number;
  hips?: number;
  leanX?: number;
  hipX?: number;
  headRoll?: number;
  headX?: number;
  /** Turned a little, as people stand (−1 … 1). */
  turn?: number;
  /** Turned round, in degrees (90: seen from the side, facing right; 180: from behind), and the shoulders further than the hips. */
  body?: number;
  twist?: number;
  /** Long hair swinging (see sway.ts). */
  hair?: { mid: number; tip: number; out: number; near: number };
  /** Worked out in the round instead (STILLS in motions.ts), but for a portrait. */
  still?: string;
  arms: [ArmPose, ArmPose];
  legs: [LegPose, LegPose];
}
export interface ArmPose {
  up: number;
  fore: number;
  kUp?: number;
  kFore?: number;
  front?: boolean;
  raised?: boolean;
  hand: "relaxed" | "fist" | "hip" | "pocket" | "open" | "peace" | "behind" | "tucked" | "clasp" | "under" | "grip";
  handTurn?: number;
  /** Where the hand goes on the body, whatever its shape (then `up` and `fore` don't matter). */
  to?: "pocket" | "hip" | "behind" | "crown" | "chin" | "clasp" | "back" | "across" | "under" | "tuck" | "guard" | "strap";
}
export interface LegPose {
  up: number;
  low: number;
  kUp?: number;
  kLow?: number;
  front?: boolean;
  foot?: number;
  lift?: number;
  drop?: number;
}

/** How far the body is turned (degrees: 90 with its left side to us, facing the right of the page; 180 from behind), and the shoulders further than the hips. Nothing: as the pose has it. */
export interface TurnP {
  body?: number;
  twist?: number;
}

/** Which way the head looks: turned (−1 left … 1 right), tilted (degrees), up or down (−1 … 1). */
export interface AngleP {
  yaw?: number;
  roll?: number;
  pitch?: number;
}

type With<P> = Choice & { p: P };

const c = <P>(id: string, name: string, forSex: Sex | undefined, p: P): With<P> => ({ id, name, ...(forSex ? { for: forSex } : {}), p });

// --- The lists -------------------------------------------------------------------------------

export const BODIES: Choice[] = [
  { id: "f", name: "Woman" },
  { id: "m", name: "Man" },
];

// Someone standing puts their weight on one leg: that hip goes out and up, the shoulder over it comes down,
// the other knee loosens. (Tilts: + the left of the picture is higher.)
const hang: ArmPose = { up: 10, fore: 0, hand: "relaxed" };
const loose: ArmPose = { up: 11, fore: -3, hand: "relaxed" };
const onHip: ArmPose = { up: 41, fore: -54, kFore: 0.9, hand: "hip", handTurn: -24, front: true, to: "hip" };
const inPocket: ArmPose = { up: 21, fore: -21, hand: "pocket", handTurn: -9, front: true, to: "pocket" };
const weightLeft: [LegPose, LegPose] = [{ up: -2.5, low: -1.5, foot: 0.4 }, { up: 10, low: 2.5, foot: 0.78 }];
const weightRight: [LegPose, LegPose] = [{ up: 10, low: 2.5, foot: 0.78 }, { up: -2.5, low: -1.5, foot: 0.4 }];
const apart: [LegPose, LegPose] = [{ up: 7, low: 3, foot: 0.62 }, { up: 7, low: 3, foot: 0.62 }];
const wide: [LegPose, LegPose] = [{ up: 13, low: 5, foot: 0.75 }, { up: 13, low: 5, foot: 0.75 }];
const left = { shoulders: -2.2, hips: 3.4, hipX: -3.6, leanX: 0.6 };
const right = { shoulders: 2.2, hips: -3.4, hipX: 3.6, leanX: -0.6 };
export const POSES: With<PoseP>[] = [
  c("relaxed", "Relaxed", undefined, { ...left, arms: [hang, loose], legs: weightLeft }),
  c("hip", "Hand on hip", undefined, { ...right, shoulders: 3, hips: -4.4, arms: [loose, onHip], legs: weightRight }),
  c("hips", "Hands on hips", undefined, { shoulders: -1, hips: 1.6, hipX: -1.4, arms: [onHip, onHip], legs: apart }),
  c("pockets", "Hands in pockets", undefined, { ...left, shoulders: -1.4, arms: [inPocket, inPocket], legs: weightLeft }),
  c("pocket", "One hand in pocket", undefined, { ...left, arms: [inPocket, loose], legs: weightLeft }),
  c("clasp", "Hands together", undefined, { ...left, hips: 2.4, hipX: -2.4, arms: [{ up: 20, fore: -30, kFore: 0.94, hand: "under", front: true, to: "clasp" }, { up: 20, fore: -30, kFore: 0.94, hand: "clasp", front: true, to: "clasp" }], legs: weightLeft }),
  c("back", "Hands behind back", undefined, { ...right, arms: [{ up: 20, fore: -30, kUp: 0.96, kFore: 0.86, hand: "behind", front: false, to: "back" }, { up: 20, fore: -30, kUp: 0.96, kFore: 0.86, hand: "behind", front: false, to: "back" }], legs: weightRight }),
  c("hold", "Holding one arm", undefined, { ...left, headRoll: -2, arms: [{ up: 8, fore: 1, hand: "relaxed" }, { up: 13, fore: -97, kUp: 0.9, kFore: 1, hand: "tucked", front: true, to: "across" }], legs: weightLeft }),
  c("crossed", "Arms crossed", undefined, { ...left, hips: 2.6, hipX: -2.8, arms: [{ up: 13, fore: -101, kUp: 0.84, kFore: 1, hand: "behind", front: true, to: "under" }, { up: 13, fore: -97, kUp: 0.8, kFore: 1, hand: "tucked", front: true, to: "tuck" }], legs: weightLeft }),
  c("chin", "Thinking", undefined, { ...left, headRoll: 3, arms: [{ up: 13, fore: -101, kUp: 0.86, kFore: 0.96, hand: "tucked", front: true, to: "guard" }, { up: 20, fore: -160, kUp: 0.86, kFore: 0.94, hand: "fist", front: true, raised: true, to: "chin" }], legs: weightLeft }),
  c("strap", "Hand on lapel", undefined, { ...right, arms: [loose, { up: 24, fore: -150, kUp: 0.8, kFore: 0.8, hand: "grip", front: true, to: "strap" }], legs: weightRight }),
  c("wave", "Waving", undefined, { ...left, shoulders: -3.4, headRoll: 2, arms: [hang, { up: 32, fore: 160, kFore: 0.96, hand: "open", handTurn: 170, front: true, raised: true }], legs: weightLeft }),
  c("peace", "Peace sign", undefined, { ...left, shoulders: -3, headRoll: 3, arms: [onHip, { up: 24, fore: 164, kFore: 0.9, hand: "peace", handTurn: 176, front: true, raised: true }], legs: weightLeft }),
  c("behind", "Hand behind head", undefined, { ...left, shoulders: -4.6, headRoll: -3, arms: [inPocket, { up: 128, fore: -110, kUp: 0.92, kFore: 0.95, hand: "behind", front: false, raised: true, to: "behind" }], legs: weightLeft }),
  c("overhead", "Hands behind head", undefined, { ...right, shoulders: 1.4, headRoll: 2, arms: [{ up: 128, fore: -110, kUp: 0.96, kFore: 0.96, hand: "behind", front: false, raised: true, to: "behind" }, { up: 128, fore: -110, kUp: 0.96, kFore: 0.96, hand: "behind", front: false, raised: true, to: "behind" }], legs: weightRight }),
  c("walk", "Walking", undefined, { shoulders: -2, hips: 3, hipX: -1, arms: [{ up: 20, fore: 8, hand: "relaxed" }, { up: 13, fore: -9, kFore: 0.94, hand: "relaxed", front: true }], legs: [{ up: -2, low: 1, foot: 0.35 }, { up: 9, low: 9, foot: 0.72, lift: 3 }] }),
  c("power", "Power stance", undefined, { arms: [{ up: 27, fore: 3, hand: "fist", handTurn: 2 }, { up: 27, fore: 3, hand: "fist", handTurn: 2 }], legs: wide }),
  c("ready", "Ready stance", undefined, { shoulders: 2, hips: 1, hipX: 1, arms: [{ up: 33, fore: -113, kFore: 0.96, hand: "fist", front: true }, { up: 34, fore: 142, kUp: 0.92, kFore: 0.82, hand: "fist", front: true }], legs: [{ up: 17, low: -2, foot: 0.8 }, { up: 18, low: 2, foot: 0.85 }] }),
  c("guard", "On guard", undefined, { shoulders: -5, hips: 2, hipX: -2, leanX: 1, headRoll: 2, arms: [{ up: 30, fore: -80, kUp: 0.94, hand: "fist", front: true, to: "guard" }, { up: 62, fore: 158, kUp: 0.8, kFore: 0.94, hand: "open", handTurn: 162, front: true, raised: true }], legs: [{ up: 6, low: 10, foot: 0.8 }, { up: 17, low: -3, foot: 0.8 }] }),
  c("cast", "Casting", undefined, { shoulders: 6, hips: -3, hipX: 4, leanX: 3, headRoll: 2, arms: [{ up: 96, fore: 152, kUp: 0.76, kFore: 0.8, hand: "open", handTurn: 146, front: false, raised: true }, { up: 52, fore: 84, kUp: 0.72, kFore: 0.56, hand: "open", handTurn: 156, front: true, raised: true }], legs: [{ up: 20, low: 24, foot: 0.8 }, { up: 25, low: -5, foot: 0.85 }] }),
  // turned from us (in the round: see STILLS in motions.ts)
  c("strut", "Strutting", undefined, { still: "strut", ...left, arms: [hang, loose], legs: weightLeft }),
  c("lookback", "Looking back", undefined, { still: "lookback", ...left, arms: [hang, loose], legs: weightLeft }),
  c("sideon", "Side on", undefined, { still: "sideon", ...left, arms: [hang, loose], legs: weightLeft }),
  c("backhips", "Back turned, hands on hips", undefined, { still: "backhips", ...left, arms: [hang, loose], legs: weightLeft }),
  c("shoulder", "Over one shoulder", undefined, { still: "shoulder", ...left, arms: [hang, loose], legs: weightLeft }),
  c("toss", "Hair toss", undefined, { still: "toss", ...left, arms: [hang, loose], legs: weightLeft }),
  c("groove", "Mid-dance", undefined, { still: "groove", ...left, arms: [hang, loose], legs: weightLeft }),
  c("twirl", "Twirling", undefined, { still: "twirl", ...left, arms: [hang, loose], legs: weightLeft }),
  c("dash", "Running past", undefined, { still: "dash", ...left, arms: [hang, loose], legs: weightLeft }),
  c("lunge", "Long lunge", undefined, { still: "lunge", ...left, arms: [hang, loose], legs: weightLeft }),
  c("reach", "Reaching up", undefined, { still: "reach", ...left, arms: [hang, loose], legs: weightLeft }),
  c("lean", "Leaning back", undefined, { still: "lean", ...left, arms: [hang, loose], legs: weightLeft }),
  c("stroll", "Strolling off", undefined, { still: "stroll", ...left, arms: [hang, loose], legs: weightLeft }),
  c("salsa", "Salsa step", undefined, { still: "salsa", ...left, arms: [hang, loose], legs: weightLeft }),
];

export const BODY_TURNS: With<TurnP>[] = [
  c("own", "As the pose has it", undefined, {}),
  c("front", "Straight on", undefined, { body: 0 }),
  c("right-little", "A little right", undefined, { body: 26 }),
  c("left-little", "A little left", undefined, { body: -26 }),
  c("right", "Three-quarter right", undefined, { body: 50 }),
  c("left", "Three-quarter left", undefined, { body: -50 }),
  c("right-twist", "Hips right, shoulders to us", undefined, { body: 62, twist: -46 }),
  c("left-twist", "Hips left, shoulders to us", undefined, { body: -62, twist: 46 }),
  c("right-side", "Side on, facing right", undefined, { body: 90 }),
  c("left-side", "Side on, facing left", undefined, { body: -90 }),
  c("right-away", "Turned away, to the right", undefined, { body: 138 }),
  c("left-away", "Turned away, to the left", undefined, { body: -138 }),
  c("away", "From behind", undefined, { body: 180 }),
];

export const ANGLES: With<AngleP>[] = [
  c("right", "Turned a little right", undefined, { yaw: 0.5 }),
  c("left", "Turned a little left", undefined, { yaw: -0.5 }),
  c("front", "Straight on", undefined, {}),
  c("right-more", "Three-quarter right", undefined, { yaw: 1 }),
  c("left-more", "Three-quarter left", undefined, { yaw: -1 }),
  c("right-tilt", "Right, head tilted", undefined, { yaw: 0.65, roll: 7 }),
  c("left-tilt", "Left, head tilted", undefined, { yaw: -0.65, roll: -7 }),
  c("right-up", "Right, chin up", undefined, { yaw: 0.8, pitch: -0.8, roll: -3 }),
  c("left-up", "Left, chin up", undefined, { yaw: -0.8, pitch: -0.8, roll: 3 }),
  c("right-down", "Right, looking down", undefined, { yaw: 0.6, pitch: 0.8, roll: 3 }),
  c("left-down", "Left, looking down", undefined, { yaw: -0.6, pitch: 0.8, roll: -3 }),
];

/** The light someone stands in (its colours are in people/colours.ts). */
export interface LightChoice extends Choice {
  light: string;
}
export const LIGHTINGS: LightChoice[] = [
  { id: "day", name: "Daylight", light: "day" },
  { id: "golden", name: "Golden hour", light: "golden" },
  { id: "forest", name: "Forest", light: "forest" },
  { id: "sunset", name: "Sunset", light: "sunset" },
  { id: "moon", name: "Moonlight", light: "moon" },
  { id: "neon", name: "Neon city", light: "neon" },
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
  c("f.dimples", "Dimples", "f", { marks: ["blush", "dimples"] }),
  c("f.heart", "Heart sticker", "f", { marks: ["blush", "heart"] }),
  c("f.strokes", "Brush strokes", "f", { marks: ["strokes"] }),
  c("f.dots", "Painted dots", "f", { marks: ["dots"] }),
  c("f.band", "Painted band", "f", { marks: ["band"] }),
  c("f.seams", "Glowing seams", "f", { marks: ["seams"] }),
  c("m.plain", "Plain", "m", { marks: [] }),
  c("m.blush", "Blush", "m", { marks: ["blush"] }),
  c("m.dimples", "Dimples", "m", { marks: ["dimples"] }),
  c("m.scar", "Scar", "m", { marks: ["scar"] }),
  c("m.bandaid", "Plaster", "m", { marks: ["bandaid"] }),
  c("m.sun", "Sun-kissed", "m", { marks: ["sun"] }),
  c("m.strokes", "Brush strokes", "m", { marks: ["strokes"] }),
  c("m.dots", "Painted dots", "m", { marks: ["dots"] }),
  c("m.band", "Painted band", "m", { marks: ["band"] }),
  c("m.seams", "Glowing seams", "m", { marks: ["seams"] }),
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
  c("f.bob-choppy", "Choppy bob", "f", h({ length: "chin", fringe: "choppy", cut: "choppy" })),
  c("f.pixie-choppy", "Choppy pixie", "f", h({ length: "ear", fringe: "choppy", crown: "messy", cut: "choppy" })),
  c("f.wolf", "Wolf cut", "f", h({ style: "wolf", length: "shoulder", fringe: "choppy", crown: "messy", cut: "layers" })),
  c("f.layers", "Long layers", "f", h({ length: "chest", fringe: "curtain", cut: "layers" })),
  c("f.layers-blunt", "Long layers, full bangs", "f", h({ length: "chest", fringe: "blunt", cut: "layers" })),
  c("f.hime", "Straight, cheek-length sides", "f", h({ length: "waist", fringe: "blunt", cut: "hime" })),
  c("f.box-braids", "Box braids", "f", h({ length: "chest", fringe: "middle", texture: "locs", cut: "box" })),
  c("f.box-bun", "Box braids, tied up", "f", h({ length: "crop", fringe: "slick", texture: "locs", cut: "box", tie: "bunTop" })),
  c("f.topknot", "Warrior's topknot", "f", h({ length: "chest", fringe: "wispy", tie: "halfUp", cut: "choppy" })),
  c("f.sideshave", "Shaved sides", "f", h({ style: "sideShave", crown: "fade", fringe: "longSide", vol: 1 })),
  c("f.sidelines", "Shaved side with lines", "f", h({ style: "sideShave", crown: "fade", fringe: "side", vol: 1, cut: "lines" })),
  c("f.long-shaggy", "Long & shaggy", "f", h({ style: "longShaggy", length: "waist", fringe: "choppy", crown: "messy", cut: "layers" })),
  c("f.blowout", "Big blowout", "f", h({ length: "chest", fringe: "curtain", crown: "volume", texture: "wavy", cut: "layers", vol: 2 })),
  c("f.tucked", "Tucked behind the ears", "f", h({ length: "shoulder", fringe: "middle", cut: "tucked" })),
  c("f.one-shoulder", "Over one shoulder", "f", h({ length: "chest", fringe: "side", texture: "wavy", drape: "one" })),
  c("f.long-behind", "Long, behind the shoulders", "f", h({ length: "waist", fringe: "curtain", drape: "back" })),
  c("f.bob-blunt", "Blunt bob", "f", h({ length: "chin", fringe: "middle", cut: "blunt" })),
  c("f.deep-waves", "Deep side waves", "f", h({ length: "shoulder", fringe: "longSide", texture: "wavy", vol: 1 })),
  c("f.bubble", "Bubble ponytail", "f", h({ length: "crop", fringe: "slick", crown: "slick", tie: "bubble" })),
  c("f.pony-braid", "Braided ponytail", "f", h({ length: "crop", fringe: "slick", crown: "slick", tie: "ponyBraid" })),
  c("f.pony-curly", "Curly ponytail", "f", h({ length: "crop", fringe: "slick", crown: "slick", texture: "coily", tie: "ponyHigh" })),
  c("f.bun-messy", "Messy bun", "f", h({ length: "crop", fringe: "curtain", tie: "bunTop", cut: "choppy" })),
  c("f.crown-braid", "Braid crown", "f", h({ length: "crop", fringe: "side", tie: "crownBraid" })),
  c("f.claw", "Claw clip", "f", h({ length: "crop", fringe: "curtain", tie: "claw" })),
  c("f.cornrows", "Cornrows", "f", h({ style: "cornrows", crown: "fade", fringe: "open", cut: "cornrows" })),
  c("f.twists", "Short twists", "f", h({ crown: "coily", texture: "locs", vol: -2 })),
  c("f.bantu", "Bantu knots", "f", h({ length: "crop", crown: "flat", fringe: "slick", tie: "bantu" })),
  // men
  c("m.side", "Side part", "m", h({ style: "side", length: "crop", fringe: "parted" })),
  c("m.side-wavy", "Wavy side part", "m", h({ style: "sideWavy", length: "crop", fringe: "parted", texture: "wavy", vol: 1 })),
  c("m.slick", "Slicked back", "m", h({ style: "slick", length: "crop", crown: "slick", fringe: "slick" })),
  c("m.crew", "Crew cut", "m", h({ length: "crop", crown: "flat", fringe: "short" })),
  c("m.buzz", "Buzz cut", "m", h({ crown: "buzz", fringe: "open" })),
  c("m.fade", "Fade", "m", h({ crown: "fade", fringe: "open" })),
  c("m.fade-curly", "Curly fade", "m", h({ crown: "fade", fringe: "short", texture: "curly" })),
  c("m.quiff", "Quiff", "m", h({ style: "quiff", length: "crop", crown: "quiff", fringe: "open" })),
  c("m.pomp", "Pompadour", "m", h({ style: "pomp", length: "crop", crown: "pomp", fringe: "slick" })),
  c("m.messy", "Messy", "m", h({ length: "crop", crown: "messy", fringe: "short" })),
  c("m.messy-fringe", "Messy fringe", "m", h({ style: "messyFringe", length: "crop", crown: "messy", fringe: "wispy" })),
  c("m.spiky", "Spiky", "m", h({ length: "crop", crown: "spiky", fringe: "short" })),
  c("m.fringe", "Short fringe", "m", h({ style: "fringe", length: "crop", crown: "flat", fringe: "blunt" })),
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
  c("m.bowl", "Bowl cut", "m", h({ style: "bowl", length: "ear", fringe: "blunt" })),
  c("m.curtains", "Curtains", "m", h({ length: "ear", fringe: "curtain" })),
  c("m.ear", "Ear length", "m", h({ style: "ear", length: "ear", fringe: "side" })),
  c("m.surfer", "Surfer", "m", h({ length: "shoulder", fringe: "side", texture: "wavy" })),
  c("m.shoulder", "Shoulder length", "m", h({ length: "shoulder", fringe: "middle" })),
  c("m.long", "Long", "m", h({ length: "chest", fringe: "middle" })),
  c("m.long-wavy", "Long waves", "m", h({ length: "chest", fringe: "middle", texture: "wavy" })),
  c("m.manbun", "Man bun", "m", h({ length: "crop", fringe: "slick", crown: "slick", tie: "manBun" })),
  c("m.topknot", "Top knot", "m", h({ style: "topKnot", crown: "fade", fringe: "slick", tie: "topKnot" })),
  c("m.pony", "Low ponytail", "m", h({ length: "crop", fringe: "slick", crown: "slick", tie: "ponyLow" })),
  c("m.mullet", "Mullet", "m", h({ style: "mullet", length: "crop", fringe: "short", crown: "messy", tie: "mullet" })),
  c("m.undercut", "Undercut", "m", h({ style: "undercut", crown: "fade", fringe: "side", vol: 1 })),
  c("m.ivy", "Ivy league", "m", h({ style: "ivy", length: "crop", crown: "flat", fringe: "parted" })),
  c("m.textured", "Textured crop", "m", h({ style: "textured", length: "crop", crown: "messy", fringe: "blunt" })),
  c("m.wavy", "Wavy crop", "m", h({ length: "crop", fringe: "side", texture: "wavy" })),
  c("m.shaggy", "Shaggy", "m", h({ style: "shaggy", length: "ear", crown: "messy", fringe: "wispy" })),
  c("m.receding", "Receding", "m", h({ length: "crop", crown: "flat", fringe: "receding" })),
  c("m.balding", "Balding", "m", h({ crown: "balding" })),
  c("m.bald", "Bald", "m", h({ crown: "bald" })),
  c("m.shaved", "Shaved", "m", h({ crown: "buzz", fringe: "open", vol: -1 })),
  c("m.half-up", "Half up", "m", h({ length: "shoulder", fringe: "middle", tie: "halfUp" })),
  c("m.choppy", "Choppy", "m", h({ style: "choppy", length: "ear", fringe: "choppy", crown: "messy", cut: "choppy" })),
  c("m.wolf", "Wolf cut", "m", h({ style: "wolf", length: "shoulder", fringe: "choppy", crown: "messy", cut: "layers" })),
  c("m.sideshave", "Shaved sides, long top", "m", h({ style: "sideShave", crown: "fade", fringe: "longSide", vol: 1 })),
  c("m.box-braids", "Box braids", "m", h({ length: "shoulder", fringe: "middle", texture: "locs", cut: "box" })),
  c("m.box-up", "Box braids, tied up", "m", h({ length: "crop", fringe: "slick", texture: "locs", cut: "box", tie: "topKnot" })),
  c("m.undercut-lines", "Undercut with lines", "m", h({ style: "undercut", crown: "fade", fringe: "side", vol: 1, cut: "lines" })),
  c("m.long-shaggy", "Long & shaggy", "m", h({ style: "longShaggy", length: "chest", fringe: "choppy", crown: "messy", cut: "layers" })),
  c("m.long-tied", "Warrior's half knot", "m", h({ length: "chest", fringe: "middle", tie: "halfUp", cut: "choppy" })),
  c("m.two-block", "Two-block", "m", h({ style: "twoBlock", crown: "fade", fringe: "curtain", vol: 1 })),
  c("m.french-crop", "French crop", "m", h({ style: "frenchCrop", crown: "fade", fringe: "short" })),
  c("m.fringe-fade", "Fringe with a fade", "m", h({ style: "fringeFade", crown: "fade", fringe: "wispy", vol: 1 })),
  c("m.slick-fade", "Slick back with a fade", "m", h({ style: "slickFade", crown: "fade", fringe: "slick", vol: 1 })),
  c("m.comb-over", "Comb-over fade", "m", h({ style: "combOver", crown: "fade", fringe: "parted", vol: 1 })),
  c("m.flattop", "High-top fade", "m", h({ crown: "fade", fringe: "open", texture: "coily", cut: "flattop" })),
  c("m.waves", "Brushed waves", "m", h({ style: "waves", crown: "buzz", fringe: "open", cut: "waves" })),
  c("m.cornrows", "Cornrows", "m", h({ style: "cornrows", crown: "fade", fringe: "open", cut: "cornrows" })),
  c("m.flow", "Flow", "m", h({ length: "ear", fringe: "curtain", texture: "wavy", vol: 2 })),
  c("m.long-curls", "Shoulder curls", "m", h({ length: "shoulder", fringe: "middle", texture: "curly", crown: "curly" })),
  c("m.swept-back", "Long, swept back", "m", h({ style: "sweptBack", length: "chest", fringe: "slick", crown: "slick", drape: "back" })),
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

/** A second colour for the ends of the hair, or a band round the middle of it. */
export const HAIR_TIPS: ColourChoice[] = [
  { id: "none", name: "None", hex: "" },
  ...HAIR_COLOURS,
  { id: "cyan", name: "Neon cyan", hex: "#3fe0e8" },
  { id: "magenta", name: "Neon pink", hex: "#ff4fa8" },
  { id: "acid", name: "Acid green", hex: "#b8ec4a" },
  { id: "ultraviolet", name: "Ultraviolet", hex: "#7d5cf0" },
];

/** Where the middle colour goes: round the head, lower down, or both. */
export interface HairBandP {
  band: "ring" | "two" | "low" | "wide";
}
export const HAIR_BANDS: With<HairBandP>[] = [
  c("ring", "Ring round the head", undefined, { band: "ring" }),
  c("two", "Two rings", undefined, { band: "two" }),
  c("low", "Lower down", undefined, { band: "low" }),
  c("wide", "Wide", undefined, { band: "wide" }),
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
  c("f.tee", "T-shirt", "f", t({ sleeves: "short", neck: "crew", len: "waist", fit: "regular" })),
  c("f.vtee", "V-neck tee", "f", t({ sleeves: "short", neck: "v", len: "waist", fit: "fitted" })),
  c("f.striped", "Striped tee", "f", t({ sleeves: "short", neck: "boat", len: "waist", pattern: "stripes", fit: "regular" })),
  c("f.crop", "Crop top", "f", t({ sleeves: "short", neck: "crew", len: "crop", fit: "fitted" })),
  c("f.tank", "Tank top", "f", t({ sleeves: "none", neck: "scoop", len: "waist", fit: "fitted", fabric: "heather" })),
  c("f.cami", "Camisole", "f", t({ sleeves: "straps", neck: "v", len: "waist", extras: ["hem"], fit: "fitted", fabric: "nylon" })),
  c("f.blouse", "Blouse", "f", t({ sleeves: "puff", neck: "collar", len: "waist", extras: ["buttons"], fabric: "woven" })),
  c("f.ruffle", "Ruffle blouse", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["ruffle"], fabric: "woven" })),
  c("f.peasant", "Peasant top", "f", t({ sleeves: "elbow", neck: "square", len: "waist", extras: ["hem", "bow"], fit: "relaxed", fabric: "linen" })),
  c("f.offshoulder", "Off-shoulder top", "f", t({ sleeves: "offShoulder", neck: "boat", len: "waist", extras: ["ruffle"], fabric: "woven" })),
  c("f.shirt", "Button-up", "f", t({ sleeves: "long", neck: "collar", len: "waist", extras: ["buttons", "cuffs"], fabric: "woven" })),
  c("f.gingham", "Gingham shirt", "f", t({ sleeves: "rolled", neck: "collar", len: "waist", pattern: "gingham", extras: ["buttons"], fit: "relaxed", fabric: "woven" })),
  c("f.turtle", "Turtleneck", "f", t({ sleeves: "long", neck: "turtle", len: "waist", pattern: "rib", fit: "fitted", fabric: "jersey" })),
  c("f.sweater", "Sweater", "f", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "wool" })),
  c("f.cable", "Cable knit", "f", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "cable", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("f.cardigan", "Cardigan", "f", t({ sleeves: "long", neck: "crew", len: "hip", open: "cardigan", extras: ["buttons", "cuffs"], fit: "relaxed", fabric: "knit" })),
  c("f.crop-cardigan", "Cropped cardigan", "f", t({ sleeves: "long", neck: "v", len: "waist", open: "cardigan", extras: ["buttons", "innerAccent"], fabric: "knit" })),
  c("f.hoodie", "Hoodie", "f", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs"], fit: "relaxed", fabric: "fleece" })),
  c("f.denim", "Denim jacket", "f", t({ sleeves: "long", neck: "collar", len: "waist", open: "jacket", pattern: "denim", extras: ["pockets", "innerAccent"], fabric: "denim" })),
  c("f.blazer", "Blazer", "f", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "buttons"], fabric: "wool" })),
  c("f.trench", "Trench coat", "f", t({ sleeves: "long", neck: "collar", len: "coat", extras: ["belt", "doubleButtons", "lapels"], flare: 1, fabric: "twill" })),
  c("f.raincoat", "Raincoat", "f", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["buttons", "pockets"], flare: 1, fabric: "nylon" })),
  c("f.puffer", "Puffer jacket", "f", t({ sleeves: "long", neck: "turtle", len: "hip", open: "zip", pattern: "quilted", fabric: "nylon" })),
  c("f.overalls", "Overalls", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["bib"] })),
  c("f.pinafore", "Pinafore dress", "f", t({ sleeves: "short", neck: "crew", len: "dress", extras: ["bib", "sleevesInner"], flare: 2, fabric: "twill" })),
  c("f.sundress", "Sundress", "f", t({ sleeves: "straps", neck: "scoop", len: "dress", extras: ["sash"], flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.floral", "Floral dress", "f", t({ sleeves: "short", neck: "scoop", len: "dress", pattern: "floral", flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.dots", "Polka-dot dress", "f", t({ sleeves: "puff", neck: "collar", len: "dress", pattern: "dots", extras: ["belt"], flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.wrap", "Wrap dress", "f", t({ sleeves: "elbow", neck: "wrap", len: "midi", extras: ["sash"], flare: 2, fabric: "woven" })),
  c("f.sweaterdress", "Sweater dress", "f", t({ sleeves: "long", neck: "turtle", len: "dress", pattern: "rib", flare: 1, fabric: "jersey" })),
  c("f.maxi", "Maxi dress", "f", t({ sleeves: "straps", neck: "v", len: "maxi", flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.tiered", "Tiered dress", "f", t({ sleeves: "puff", neck: "square", len: "midi", pattern: "tiers", flare: 3, fabric: "linen" })),
  c("f.sailor", "Sailor top", "f", t({ sleeves: "short", neck: "sailor", len: "waist", extras: ["bow"] })),
  c("f.bodice", "Laced bodice", "f", t({ sleeves: "puff", neck: "square", len: "waist", extras: ["laces", "sleevesInner"], fabric: "linen" })),
  c("f.apron", "Apron dress", "f", t({ sleeves: "short", neck: "crew", len: "dress", extras: ["apron"], flare: 2, fabric: "linen" })),
  c("f.perf-tee", "Performance tee", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["panels"], fit: "fitted", fabric: "heather" })),
  c("f.perf-long", "Performance long-sleeve", "f", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["thumbholes", "panels"], fit: "fitted", fabric: "heather" })),
  c("f.racer", "Training tank", "f", t({ sleeves: "none", neck: "scoop", len: "hip", extras: ["racer", "panels"], fit: "fitted", fabric: "heather" })),
  c("f.halfzip", "Half-zip", "f", t({ sleeves: "long", neck: "turtle", len: "hip", extras: ["halfZip", "panels", "thumbholes"], fit: "regular", fabric: "heather" })),
  c("f.softhoodie", "Soft lounge hoodie", "f", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs", "hem"], fit: "oversized", fabric: "heather" })),
  c("f.crewneck", "Oversized sweatshirt", "f", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"], fit: "oversized", fabric: "fleece" })),
  c("f.linen", "Linen shirt", "f", t({ sleeves: "rolled", neck: "collar", len: "hip", extras: ["buttons", "pocket"], fit: "relaxed", fabric: "linen" })),
  c("f.overshirt", "Overshirt", "f", t({ sleeves: "long", neck: "collar", len: "hip", open: "shirt", extras: ["pockets", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("f.tunic", "Wrap tunic", "f", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers"], flare: 1, fit: "regular", fabric: "linen" })),
  c("f.robe", "Wide-sleeved robe", "f", t({ sleeves: "elbow", neck: "wrap", len: "coat", extras: ["wrapSash"], flare: 1, fit: "relaxed", fabric: "linen" })),
  c("f.wrapvest", "Sleeveless wrap", "f", t({ sleeves: "none", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers"], flare: 1, fit: "regular", fabric: "linen" })),
  c("f.shawl", "Shawl over one shoulder", "f", t({ sleeves: "elbow", neck: "wrap", len: "tunic", extras: ["wrapSash", "shawl"], flare: 1, fit: "relaxed", fabric: "linen" })),
  c("f.collarjacket", "High-collar jacket", "f", t({ sleeves: "long", neck: "stand", len: "crop", open: "jacket", extras: ["panels", "hem", "cuffs"], fit: "relaxed", fabric: "leather" })),
  c("f.cloak", "Travelling cloak", "f", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "cape"], flare: 1, fit: "regular", fabric: "linen" })),
  c("f.furcloak", "Fur-collared cloak", "f", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers", "cape", "furCollar"], flare: 1, fit: "regular", fabric: "wool" })),
  c("f.tech", "Tech jacket", "f", t({ sleeves: "long", neck: "stand", len: "waist", open: "jacket", extras: ["glow", "panels"], fit: "relaxed", fabric: "nylon", inner: "#2f2d3a" })),
  c("f.techcoat", "Long tech coat", "f", t({ sleeves: "long", neck: "stand", len: "longcoat", open: "jacket", extras: ["panels", "strap"], flare: 1, fit: "regular", fabric: "nylon", inner: "#2f2d3a" })),
  c("f.harness", "Strapped top", "f", t({ sleeves: "long", neck: "turtle", len: "hip", extras: ["strap", "panels", "thumbholes"], fit: "fitted", fabric: "nylon" })),
  c("f.leather", "Leather jacket", "f", t({ sleeves: "long", neck: "collar", len: "waist", open: "jacket", extras: ["lapels", "pockets"], fit: "regular", fabric: "leather" })),
  c("f.mockneck", "Mock-neck crop", "f", t({ sleeves: "none", neck: "turtle", len: "crop", pattern: "rib", fit: "fitted" })),
  c("f.slip", "Slip dress", "f", t({ sleeves: "straps", neck: "v", len: "midi", flare: 1, fit: "fitted", fabric: "nylon" })),
  c("f.varsity", "Varsity jacket", "f", t({ sleeves: "long", neck: "crew", len: "waist", open: "jacket", pattern: "raglan", extras: ["patch", "cuffs", "hem"], fit: "relaxed", fabric: "wool" })),
  c("f.skijacket", "Belted ski jacket", "f", t({ sleeves: "long", neck: "funnel", len: "hip", open: "zip", pattern: "vquilt", extras: ["belt", "racing"], fit: "fitted", fabric: "nylon" })),
  c("f.furski", "Fur-hood ski jacket", "f", t({ sleeves: "long", neck: "hood", len: "hip", open: "zip", pattern: "quilted", extras: ["furHood", "belt"], fit: "fitted", fabric: "nylon" })),
  c("f.skisuit", "Ski suit", "f", t({ sleeves: "long", neck: "funnel", len: "waist", open: "zip", extras: ["racing", "belt"], fit: "fitted", fabric: "nylon", legs: { kind: "trousers", cut: "ski", extras: ["sidestripe"] } })),
  c("f.retrosuit", "Retro ski suit", "f", t({ sleeves: "long", neck: "funnel", len: "waist", open: "zip", extras: ["bands", "belt"], fit: "regular", fabric: "nylon", legs: { kind: "trousers", cut: "insulated" } })),
  c("f.fairisle", "Fair Isle sweater", "f", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "fairisle", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("f.flakes", "Snowflake roll-neck", "f", t({ sleeves: "long", neck: "turtle", len: "waist", pattern: "flakes", extras: ["cuffs", "hem"], fit: "regular", fabric: "knit" })),
  c("f.baselayer", "Racing base layer", "f", t({ sleeves: "long", neck: "turtle", len: "waist", extras: ["halfZip", "racing", "thumbholes"], fit: "fitted", fabric: "nylon" })),
  c("f.downgilet", "Down gilet", "f", t({ sleeves: "long", neck: "funnel", len: "waist", open: "zip", pattern: "quilted", extras: ["gilet"], fit: "regular", fabric: "nylon" })),
  c("f.longdown", "Long down coat", "f", t({ sleeves: "long", neck: "hood", len: "coat", open: "zip", pattern: "quilted", extras: ["furHood", "belt"], flare: 1, fit: "regular", fabric: "nylon" })),
  c("f.croppuffer", "Two-tone short puffer", "f", t({ sleeves: "long", neck: "funnel", len: "waist", open: "zip", pattern: "quilted", extras: ["vyoke"], fit: "relaxed", fabric: "nylon" })),
  c("f.shell", "Colour-block shell", "f", t({ sleeves: "long", neck: "hood", len: "hip", open: "zip", extras: ["vyoke", "pockets", "chestzip"], fit: "relaxed", fabric: "nylon" })),
  c("f.fleece", "Fleece half-zip", "f", t({ sleeves: "long", neck: "funnel", len: "hip", extras: ["halfZip", "flapchest", "ringer", "cuffs"], fit: "relaxed", fabric: "fleece" })),
  c("f.shearling", "Shearling-collar jacket", "f", t({ sleeves: "long", neck: "collar", len: "waist", open: "jacket", pattern: "cord", extras: ["sherpa", "pockets", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("f.roundcollar", "Round-collar shirt", "f", t({ sleeves: "long", neck: "peterpan", len: "waist", extras: ["buttons", "cuffs"], fabric: "woven" })),
  c("f.frills", "Frilled blouse", "f", t({ sleeves: "long", neck: "crew", len: "waist", extras: ["frills"], fabric: "woven" })),
  c("f.twotone", "Two-tone shirt", "f", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["split", "buttons", "cuffs"], fit: "relaxed", fabric: "woven" })),
  c("f.slanthem", "Slanted-hem jacket", "f", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["asymhem", "buttons", "flapchest"], fit: "relaxed", fabric: "wool" })),
  c("f.bigdots", "Big-spot top", "f", t({ sleeves: "threequarter", neck: "boat", len: "hip", pattern: "bigdots", fit: "relaxed", fabric: "woven" })),
  c("f.patchdress", "Patchwork dress", "f", t({ sleeves: "elbow", neck: "crew", len: "midi", pattern: "patchwork", flare: 2, fit: "relaxed", fabric: "woven" })),
  c("f.peplum", "Peplum jacket", "f", t({ sleeves: "long", neck: "peterpan", len: "hip", extras: ["peplum", "buttons"], fit: "fitted", fabric: "wool" })),
  c("f.houndstooth", "Houndstooth coat", "f", t({ sleeves: "long", neck: "collar", len: "coat", pattern: "houndstooth", extras: ["lapels", "doubleButtons"], flare: 1, fabric: "woven" })),
  c("f.layered", "Sweater over a long shirt", "f", t({ sleeves: "long", neck: "crew", len: "waist", pattern: "checker", extras: ["tails", "cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("f.studiotank", "Studio crop tank", "f", t({ sleeves: "none", neck: "scoop", len: "crop", extras: ["lowback"], fit: "fitted", fabric: "jersey" })),
  c("f.crossback", "Cross-back tank", "f", t({ sleeves: "none", neck: "scoop", len: "waist", extras: ["crossback", "racer"], fit: "fitted", fabric: "jersey" })),
  c("f.studiojacket", "Zip studio jacket", "f", t({ sleeves: "long", neck: "turtle", len: "waist", open: "zip", extras: ["panels", "thumbholes"], fit: "fitted", fabric: "nylon" })),
  c("f.sportscrop", "Strappy sports crop", "f", t({ sleeves: "straps", neck: "scoop", len: "crop", extras: ["crossback"], fit: "fitted", fabric: "jersey" })),
  c("f.halter", "Halter top", "f", t({ sleeves: "straps", neck: "halter", len: "waist", fit: "fitted", fabric: "jersey" })),
  c("f.ballet", "Ballet wrap top", "f", t({ sleeves: "long", neck: "wrap", len: "waist", extras: ["sash"], fit: "fitted", fabric: "jersey" })),
  c("f.twist", "Twist-front crop", "f", t({ sleeves: "short", neck: "crew", len: "crop", extras: ["twist"], fit: "fitted", fabric: "jersey" })),
  c("f.unitard", "Studio one-piece", "f", t({ sleeves: "none", neck: "scoop", len: "waist", extras: ["lowback"], fit: "fitted", fabric: "jersey", legs: { kind: "trousers", cut: "leggings", extras: ["seams"] } })),
  c("f.tennisdress", "Tennis dress", "f", t({ sleeves: "none", neck: "polo", len: "dress", extras: ["ringer", "cricket"], flare: 2, fit: "fitted", fabric: "twill" })),
  c("f.windbreaker", "Windbreaker", "f", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["anorak", "cinch", "drawstrings"], fit: "relaxed", fabric: "nylon" })),
  c("f.waffle", "Waffle henley", "f", t({ sleeves: "long", neck: "henley", len: "hip", pattern: "waffle", extras: ["cuffs"], fit: "regular", fabric: "jersey" })),
  c("f.ringer", "Ringer tee", "f", t({ sleeves: "short", neck: "crew", len: "waist", extras: ["ringer"], fit: "regular" })),
  c("f.muscle", "Sleeveless sweatshirt", "f", t({ sleeves: "none", neck: "crew", len: "waist", extras: ["hem"], fit: "relaxed", fabric: "fleece" })),
  c("f.funnelknit", "Half-zip knit", "f", t({ sleeves: "long", neck: "funnel", len: "hip", extras: ["halfZip", "cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("f.quiltgilet", "Quilted gilet", "f", t({ sleeves: "long", neck: "stand", len: "hip", open: "jacket", pattern: "diamond", extras: ["gilet", "pockets"], fit: "regular", fabric: "woven" })),
  c("f.quiltjacket", "Quilted jacket", "f", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "diamond", extras: ["buttons", "pockets"], fit: "relaxed", fabric: "woven" })),
  c("f.clubknit", "Club sweater", "f", t({ sleeves: "long", neck: "v", len: "hip", pattern: "cable", extras: ["cricket", "cuffs"], fit: "relaxed", fabric: "knit" })),
  c("f.rugbyknit", "Striped rugby knit", "f", t({ sleeves: "long", neck: "polo", len: "hip", pattern: "broad", extras: ["cuffs"], fit: "relaxed", fabric: "wool" })),
  c("f.knitpolo", "Knitted polo", "f", t({ sleeves: "short", neck: "polo", len: "waist", pattern: "rib", extras: ["ringer"], fit: "fitted", fabric: "jersey" })),
  c("f.argyle", "Argyle knit vest", "f", t({ sleeves: "none", neck: "v", len: "waist", pattern: "argyle", extras: ["hem", "ringer"], fit: "regular", fabric: "jersey" })),
  c("f.longcardigan", "Long cardigan", "f", t({ sleeves: "long", neck: "v", len: "coat", open: "cardigan", extras: ["pockets", "cuffs"], fit: "relaxed", fabric: "knit" })),
  c("f.blanketcoat", "Blanket coat", "f", t({ sleeves: "long", neck: "collar", len: "coat", pattern: "blanket", extras: ["lapels", "belt"], flare: 1, fit: "relaxed", fabric: "wool" })),
  c("f.bellknit", "Bell-sleeve knit", "f", t({ sleeves: "bell", neck: "v", len: "waist", extras: ["hem"], fit: "regular", fabric: "knit" })),
  c("f.balloon", "Balloon-sleeve blouse", "f", t({ sleeves: "balloon", neck: "v", len: "waist", extras: ["buttons"], fit: "regular", fabric: "woven" })),
  c("f.funnelcoat", "Funnel-neck coat", "f", t({ sleeves: "long", neck: "funnel", len: "longcoat", extras: ["buttons", "pockets"], flare: 1, fit: "relaxed", fabric: "wool" })),
  c("f.tweed", "Tweed jacket", "f", t({ sleeves: "long", neck: "crew", len: "waist", pattern: "tweed", extras: ["ringer", "buttons", "pockets"], fit: "regular", fabric: "woven" })),
  c("f.moto", "Slant-zip moto jacket", "f", t({ sleeves: "long", neck: "collar", len: "waist", extras: ["asymzip", "epaulettes", "belt"], fit: "regular", fabric: "leather" })),
  c("f.duffle", "Duffle coat", "f", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["toggles", "pockets"], flare: 1, fit: "relaxed", fabric: "wool" })),
  c("f.smockdress", "Smocked dress", "f", t({ sleeves: "puff", neck: "square", len: "dress", extras: ["smock"], flare: 3, fit: "fitted", fabric: "linen" })),
  c("f.eyelet", "Eyelet dress", "f", t({ sleeves: "flutter", neck: "v", len: "midi", pattern: "eyelet", extras: ["sash"], flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.shirtdress", "Striped shirt dress", "f", t({ sleeves: "rolled", neck: "collar", len: "dress", pattern: "ticking", extras: ["buttons", "belt"], flare: 2, fit: "regular", fabric: "woven" })),
  c("f.oneshoulder", "One-shoulder top", "f", t({ sleeves: "none", neck: "oneshoulder", len: "waist", fit: "fitted", fabric: "jersey" })),
  c("f.oneshoulderdress", "One-shoulder dress", "f", t({ sleeves: "none", neck: "oneshoulder", len: "midi", extras: ["asymhem"], flare: 1, fit: "fitted", fabric: "nylon" })),
  c("f.ginghamdress", "Gingham sundress", "f", t({ sleeves: "straps", neck: "scoop", len: "dress", pattern: "gingham", extras: ["smock"], flare: 3, fit: "fitted", fabric: "woven" })),
  c("f.leafmaxi", "Leaf-print maxi", "f", t({ sleeves: "straps", neck: "halter", len: "maxi", pattern: "palms", extras: ["sash"], flare: 2, fit: "fitted", fabric: "woven" })),
  c("f.jumpsuit", "Jumpsuit", "f", t({ sleeves: "short", neck: "v", len: "waist", extras: ["belt"], fit: "regular", fabric: "woven", legs: { kind: "trousers", cut: "wide", fabric: "woven" } })),
  c("f.playsuit", "Playsuit", "f", t({ sleeves: "short", neck: "camp", len: "waist", pattern: "palms", extras: ["buttons", "waistseam"], fit: "regular", fabric: "woven", legs: { kind: "shorts", hem: 0.42, fabric: "woven", pattern: "palms" } })),
  c("f.coverall", "Utility coverall", "f", t({ sleeves: "rolled", neck: "collar", len: "waist", extras: ["buttons", "flapchest", "belt"], fit: "regular", fabric: "twill", legs: { kind: "trousers", cut: "carpenter", fabric: "twill", extras: ["worklegs"] } })),
  c("f.tiedye", "Tie-dye tee", "f", t({ sleeves: "short", neck: "crew", len: "waist", pattern: "tiedye", fit: "relaxed" })),
  c("f.leopard", "Leopard blouse", "f", t({ sleeves: "balloon", neck: "collar", len: "waist", pattern: "leopard", extras: ["buttons"], fabric: "woven" })),
  c("f.flutter", "Flutter-sleeve top", "f", t({ sleeves: "flutter", neck: "square", len: "waist", fit: "fitted", fabric: "woven" })),
  c("f.keyhole", "Keyhole top", "f", t({ sleeves: "cap", neck: "crew", len: "waist", extras: ["keyhole"], fit: "fitted", fabric: "nylon" })),
  // men
  c("m.tee", "T-shirt", "m", t({ sleeves: "short", neck: "crew", len: "hip", fit: "regular" })),
  c("m.vtee", "V-neck tee", "m", t({ sleeves: "short", neck: "v", len: "hip", fit: "fitted" })),
  c("m.striped", "Striped tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", pattern: "stripes" })),
  c("m.henley", "Henley", "m", t({ sleeves: "long", neck: "henley", len: "hip", extras: ["cuffs"], fabric: "heather" })),
  c("m.polo", "Polo shirt", "m", t({ sleeves: "short", neck: "polo", len: "hip", fabric: "twill" })),
  c("m.tank", "Tank top", "m", t({ sleeves: "none", neck: "scoop", len: "hip", fabric: "heather" })),
  c("m.raglan", "Baseball tee", "m", t({ sleeves: "elbow", neck: "crew", len: "hip", pattern: "raglan" })),
  c("m.graphic", "Graphic tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["star"] })),
  c("m.shirt", "Button-up", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["buttons", "cuffs"], fabric: "woven" })),
  c("m.rolled", "Rolled-sleeve shirt", "m", t({ sleeves: "rolled", neck: "collar", len: "hip", extras: ["buttons", "pocket"], fabric: "woven" })),
  c("m.plaid", "Plaid shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "plaid", extras: ["buttons", "pockets"], fabric: "woven" })),
  c("m.denimshirt", "Denim shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "denim", extras: ["buttons", "pockets"], fabric: "denim" })),
  c("m.hawaiian", "Hawaiian shirt", "m", t({ sleeves: "short", neck: "v", len: "hip", pattern: "floral", extras: ["buttons"], fit: "relaxed", fabric: "woven" })),
  c("m.hoodie", "Hoodie", "m", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs"], fit: "relaxed", fabric: "fleece" })),
  c("m.ziphoodie", "Zip hoodie", "m", t({ sleeves: "long", neck: "hood", len: "hip", open: "zip", extras: ["drawstrings", "cuffs"], fit: "relaxed", fabric: "fleece" })),
  c("m.sweater", "Sweater", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "wool" })),
  c("m.turtle", "Turtleneck", "m", t({ sleeves: "long", neck: "turtle", len: "hip", pattern: "rib", fit: "fitted", fabric: "jersey" })),
  c("m.sweatervest", "Sweater vest", "m", t({ sleeves: "long", neck: "v", len: "hip", extras: ["vest", "sleevesInner"], fabric: "knit" })),
  c("m.cardigan", "Cardigan", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "cardigan", extras: ["buttons", "pockets"], fit: "relaxed", fabric: "knit" })),
  c("m.bomber", "Bomber jacket", "m", t({ sleeves: "long", neck: "crew", len: "hip", open: "zip", extras: ["cuffs", "hem", "pockets"], fit: "relaxed", fabric: "nylon" })),
  c("m.denim", "Denim jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", pattern: "denim", extras: ["pockets", "innerAccent"], fabric: "denim" })),
  c("m.leather", "Leather jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", extras: ["lapels", "pockets", "innerAccent"], fabric: "leather" })),
  c("m.varsity", "Varsity jacket", "m", t({ sleeves: "long", neck: "crew", len: "hip", open: "jacket", pattern: "raglan", extras: ["patch", "cuffs", "hem", "innerAccent"], fit: "relaxed", fabric: "wool" })),
  c("m.blazer", "Blazer", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "buttons"], fabric: "wool" })),
  c("m.suit", "Suit & tie", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", extras: ["lapels", "tie"], fabric: "wool" })),
  c("m.waistcoat", "Waistcoat", "m", t({ sleeves: "rolled", neck: "v", len: "hip", extras: ["vest", "sleevesInner", "buttons"], fabric: "wool" })),
  c("m.peacoat", "Peacoat", "m", t({ sleeves: "long", neck: "collar", len: "coat", extras: ["doubleButtons", "lapels"], fabric: "wool" })),
  c("m.trench", "Trench coat", "m", t({ sleeves: "long", neck: "collar", len: "longcoat", extras: ["belt", "doubleButtons", "lapels"], fabric: "twill" })),
  c("m.raincoat", "Raincoat", "m", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["buttons", "pockets"], fabric: "nylon" })),
  c("m.puffer", "Puffer jacket", "m", t({ sleeves: "long", neck: "turtle", len: "hip", open: "zip", pattern: "quilted", fabric: "nylon" })),
  c("m.overalls", "Overalls", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["bib"] })),
  c("m.apron", "Work apron", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["apron"], fabric: "jersey" })),
  c("m.flannel", "Open flannel", "m", t({ sleeves: "rolled", neck: "collar", len: "hip", open: "shirt", pattern: "plaid", extras: ["innerAccent"], fit: "relaxed", fabric: "woven" })),
  c("m.rugby", "Rugby shirt", "m", t({ sleeves: "long", neck: "polo", len: "hip", pattern: "stripes", extras: ["cuffs"], fit: "relaxed", fabric: "twill" })),
  c("m.fisherman", "Fisherman sweater", "m", t({ sleeves: "long", neck: "turtle", len: "hip", pattern: "cable", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("m.perf-tee", "Performance tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["panels"], fit: "fitted", fabric: "heather" })),
  c("m.perf-long", "Performance long-sleeve", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["thumbholes", "panels"], fit: "fitted", fabric: "heather" })),
  c("m.racer", "Training tank", "m", t({ sleeves: "none", neck: "scoop", len: "hip", extras: ["racer", "panels"], fit: "fitted", fabric: "heather" })),
  c("m.halfzip", "Half-zip", "m", t({ sleeves: "long", neck: "turtle", len: "hip", extras: ["halfZip", "panels", "thumbholes"], fit: "regular", fabric: "heather" })),
  c("m.softhoodie", "Soft lounge hoodie", "m", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["drawstrings", "pocket", "cuffs", "hem"], fit: "oversized", fabric: "heather" })),
  c("m.crewneck", "Oversized sweatshirt", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["cuffs", "hem"], fit: "oversized", fabric: "fleece" })),
  c("m.linen", "Linen shirt", "m", t({ sleeves: "rolled", neck: "collar", len: "hip", extras: ["buttons", "pocket"], fit: "relaxed", fabric: "linen" })),
  c("m.overshirt", "Overshirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "shirt", extras: ["pockets", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("m.tunic", "Wrap tunic", "m", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers"], flare: 1, fit: "regular", fabric: "linen" })),
  c("m.robe", "Wide-sleeved robe", "m", t({ sleeves: "elbow", neck: "wrap", len: "coat", extras: ["wrapSash"], flare: 1, fit: "relaxed", fabric: "linen" })),
  c("m.wrapvest", "Sleeveless wrap", "m", t({ sleeves: "none", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers"], flare: 1, fit: "regular", fabric: "linen" })),
  c("m.shawl", "Shawl over one shoulder", "m", t({ sleeves: "elbow", neck: "wrap", len: "tunic", extras: ["wrapSash", "shawl"], flare: 1, fit: "relaxed", fabric: "linen" })),
  c("m.collarjacket", "High-collar jacket", "m", t({ sleeves: "long", neck: "stand", len: "waist", open: "jacket", extras: ["panels", "hem", "cuffs"], fit: "relaxed", fabric: "leather" })),
  c("m.cloak", "Travelling cloak", "m", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "cape"], flare: 1, fit: "regular", fabric: "linen" })),
  c("m.furcloak", "Fur-collared cloak", "m", t({ sleeves: "long", neck: "wrap", len: "tunic", extras: ["wrapSash", "bracers", "cape", "furCollar"], flare: 1, fit: "regular", fabric: "wool" })),
  c("m.tech", "Tech jacket", "m", t({ sleeves: "long", neck: "stand", len: "waist", open: "jacket", extras: ["glow", "panels"], fit: "relaxed", fabric: "nylon", inner: "#2f2d3a" })),
  c("m.techcoat", "Long tech coat", "m", t({ sleeves: "long", neck: "stand", len: "longcoat", open: "jacket", extras: ["panels", "strap"], flare: 1, fit: "regular", fabric: "nylon", inner: "#2f2d3a" })),
  c("m.harness", "Strapped top", "m", t({ sleeves: "long", neck: "turtle", len: "hip", extras: ["strap", "panels", "thumbholes"], fit: "fitted", fabric: "nylon" })),
  c("m.field", "Field jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", extras: ["pockets", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("m.quarterzip", "Fleece quarter-zip", "m", t({ sleeves: "long", neck: "funnel", len: "hip", extras: ["halfZip", "flapchest", "ringer", "cuffs"], fit: "relaxed", fabric: "fleece" })),
  c("m.windbreaker", "Windbreaker", "m", t({ sleeves: "long", neck: "hood", len: "hip", extras: ["anorak", "drawstrings", "cuffs"], fit: "relaxed", fabric: "nylon" })),
  c("m.coach", "Coach jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["buttons", "pockets"], fit: "relaxed", fabric: "nylon" })),
  c("m.muscle", "Sleeveless training tee", "m", t({ sleeves: "none", neck: "crew", len: "hip", fit: "relaxed", fabric: "heather" })),
  c("m.sleevelesshoodie", "Sleeveless hoodie", "m", t({ sleeves: "none", neck: "hood", len: "hip", extras: ["drawstrings", "pocket"], fit: "regular", fabric: "fleece" })),
  c("m.waffle", "Waffle henley", "m", t({ sleeves: "long", neck: "henley", len: "hip", pattern: "waffle", extras: ["cuffs"], fabric: "jersey" })),
  c("m.ringer", "Ringer tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["ringer"] })),
  c("m.baselayer", "Racing base layer", "m", t({ sleeves: "long", neck: "turtle", len: "hip", extras: ["halfZip", "racing", "thumbholes"], fit: "fitted", fabric: "nylon" })),
  c("m.rungilet", "Running gilet", "m", t({ sleeves: "long", neck: "stand", len: "hip", open: "jacket", extras: ["gilet", "racing"], fit: "regular", fabric: "nylon" })),
  c("m.trackjacket", "Track jacket", "m", t({ sleeves: "long", neck: "turtle", len: "hip", open: "zip", extras: ["racing", "cuffs", "hem"], fit: "regular", fabric: "nylon" })),
  c("m.fadedtee", "Sun-faded pocket tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", pattern: "dip", extras: ["pocket"] })),
  c("m.sunset", "Sunset tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["sunset"], fit: "relaxed" })),
  c("m.swell", "Wave tee", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["swell"], fit: "relaxed" })),
  c("m.ridge", "Mountain tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", extras: ["ridge"], fabric: "heather" })),
  c("m.cordshirt", "Corduroy shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "cord", extras: ["buttons", "flapchest", "cuffs"], fit: "relaxed", fabric: "woven" })),
  c("m.stripedknit", "Striped knit crew", "m", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "broad", extras: ["cuffs", "hem"], fit: "regular", fabric: "knit" })),
  c("m.cabana", "Cabana shirt", "m", t({ sleeves: "short", neck: "camp", len: "hip", pattern: "ticking", extras: ["buttons"], fit: "relaxed", fabric: "woven" })),
  c("m.palms", "Palm-leaf shirt", "m", t({ sleeves: "short", neck: "camp", len: "hip", pattern: "palms", extras: ["buttons", "pocket"], fit: "relaxed", fabric: "woven" })),
  c("m.terrypolo", "Towelling polo", "m", t({ sleeves: "short", neck: "polo", len: "hip", extras: ["ringer"], fit: "regular", fabric: "fleece" })),
  c("m.rashguard", "Surf long-sleeve", "m", t({ sleeves: "long", neck: "turtle", len: "hip", pattern: "raglan", fit: "fitted", fabric: "nylon" })),
  c("m.wetsuit", "Wetsuit", "m", t({ sleeves: "long", neck: "turtle", len: "waist", extras: ["panels", "vyoke"], fit: "fitted", fabric: "nylon", legs: { kind: "trousers", cut: "leggings", extras: ["knees", "seams"] } })),
  c("m.breton", "Striped boat-neck", "m", t({ sleeves: "threequarter", neck: "boat", len: "hip", pattern: "thin", fit: "regular" })),
  c("m.linenpopover", "Linen popover", "m", t({ sleeves: "rolled", neck: "polo", len: "hip", extras: ["pocket"], fit: "relaxed", fabric: "linen" })),
  c("m.bandcollar", "Band-collar shirt", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["buttons", "cuffs"], fabric: "linen" })),
  c("m.knitshirt", "Knitted shirt", "m", t({ sleeves: "short", neck: "camp", len: "hip", pattern: "waves", extras: ["buttons", "hem"], fit: "relaxed", fabric: "knit" })),
  c("m.blanketjacket", "Blanket jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "blanket", extras: ["buttons", "flapchest", "pockets"], fit: "relaxed", fabric: "wool" })),
  c("m.cordjacket", "Shearling-collar jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", open: "jacket", pattern: "cord", extras: ["sherpa", "pockets", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("m.shawlcardigan", "Shawl-collar cardigan", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "cardigan", pattern: "rib", extras: ["lapels", "buttons", "elbows", "cuffs"], fit: "relaxed", fabric: "wool" })),
  c("m.fairisle", "Fair Isle sweater", "m", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "fairisle", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("m.clubknit", "Club sweater", "m", t({ sleeves: "long", neck: "v", len: "hip", pattern: "cable", extras: ["cricket", "cuffs"], fit: "relaxed", fabric: "knit" })),
  c("m.argyle", "Argyle sweater", "m", t({ sleeves: "long", neck: "v", len: "hip", pattern: "argyle", extras: ["cuffs", "hem"], fit: "regular", fabric: "jersey" })),
  c("m.merino", "Fine knit over a shirt", "m", t({ sleeves: "long", neck: "crew", len: "hip", extras: ["tails", "cuffs", "hem"], fit: "fitted", fabric: "heather" })),
  c("m.utilityvest", "Utility vest", "m", t({ sleeves: "short", neck: "stand", len: "hip", open: "jacket", extras: ["gilet", "utility"], fit: "regular", fabric: "twill" })),
  c("m.downgilet", "Down gilet", "m", t({ sleeves: "long", neck: "funnel", len: "hip", open: "zip", pattern: "quilted", extras: ["gilet"], fit: "regular", fabric: "nylon" })),
  c("m.quiltjacket", "Quilted jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "diamond", extras: ["buttons", "pockets"], fit: "regular", fabric: "woven" })),
  c("m.patchwork", "Patchwork shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "patchwork", extras: ["buttons", "cuffs"], fit: "relaxed", fabric: "woven" })),
  c("m.twotone", "Two-tone shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["split", "buttons", "cuffs"], fit: "relaxed", fabric: "woven" })),
  c("m.slanthem", "Slanted-hem shirt", "m", t({ sleeves: "long", neck: "crew", len: "tunic", extras: ["asymhem", "buttons"], fit: "relaxed", fabric: "woven" })),
  c("m.checker", "Checkerboard knit", "m", t({ sleeves: "long", neck: "crew", len: "hip", pattern: "checker", extras: ["cuffs", "hem"], fit: "relaxed", fabric: "knit" })),
  c("m.pintuck", "Pleated-front shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["pintucks", "buttons", "cuffs"], fabric: "woven" })),
  c("m.dots", "Polka-dot shirt", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "dots", extras: ["buttons", "cuffs"], fabric: "woven" })),
  c("m.longshirt", "Long shirt", "m", t({ sleeves: "long", neck: "collar", len: "coat", pattern: "windowpane", extras: ["buttons", "pocket"], fit: "relaxed", fabric: "woven" })),
  c("m.moto", "Slant-zip moto jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["asymzip", "epaulettes"], fit: "regular", fabric: "leather" })),
  c("m.waxed", "Waxed jacket", "m", t({ sleeves: "long", neck: "collar", len: "coat", extras: ["buttons", "utility"], fit: "regular", fabric: "nylon" })),
  c("m.tweedblazer", "Tweed blazer", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", pattern: "tweed", extras: ["lapels", "buttons", "elbows"], fabric: "wool" })),
  c("m.pinstripe", "Pinstripe suit", "m", t({ sleeves: "long", neck: "v", len: "hip", open: "blazer", pattern: "pinstripe", extras: ["lapels", "tie"], fabric: "wool" })),
  c("m.doublebreasted", "Double-breasted jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", extras: ["lapels", "doubleButtons", "pockets"], fit: "regular", fabric: "wool" })),
  c("m.topcoat", "Checked topcoat", "m", t({ sleeves: "long", neck: "collar", len: "longcoat", pattern: "houndstooth", extras: ["lapels", "buttons"], fit: "regular", fabric: "woven" })),
  c("m.braces", "Shirt & braces", "m", t({ sleeves: "rolled", neck: "collar", len: "waist", extras: ["buttons", "braces", "tuck"], fabric: "woven" })),
  c("m.duffle", "Duffle coat", "m", t({ sleeves: "long", neck: "hood", len: "coat", extras: ["toggles", "pockets"], fit: "relaxed", fabric: "wool" })),
  c("m.parka", "Fur-hood parka", "m", t({ sleeves: "long", neck: "hood", len: "coat", open: "zip", extras: ["furHood", "utility", "cuffs"], fit: "relaxed", fabric: "twill" })),
  c("m.hoodpuffer", "Hooded puffer", "m", t({ sleeves: "long", neck: "hood", len: "hip", open: "zip", pattern: "quilted", extras: ["vyoke"], fit: "relaxed", fabric: "nylon" })),
  c("m.skijacket", "Ski jacket", "m", t({ sleeves: "long", neck: "funnel", len: "hip", open: "zip", extras: ["vyoke", "pockets", "chestzip"], fit: "relaxed", fabric: "nylon" })),
  c("m.skisuit", "Retro ski suit", "m", t({ sleeves: "long", neck: "funnel", len: "waist", open: "zip", extras: ["bands", "belt"], fit: "regular", fabric: "nylon", legs: { kind: "trousers", cut: "insulated" } })),
  c("m.fleecejacket", "Fleece jacket", "m", t({ sleeves: "long", neck: "funnel", len: "hip", open: "zip", extras: ["flapchest", "cuffs"], fit: "relaxed", fabric: "wool" })),
  c("m.camo", "Camouflage jacket", "m", t({ sleeves: "long", neck: "collar", len: "hip", pattern: "camo", extras: ["buttons", "utility"], fit: "relaxed", fabric: "twill" })),
  c("m.coverall", "Work coverall", "m", t({ sleeves: "long", neck: "collar", len: "waist", extras: ["buttons", "flapchest", "waistseam", "cuffs"], fit: "relaxed", fabric: "denim", legs: { kind: "trousers", cut: "carpenter", extras: ["worklegs"] } })),
  c("m.flightsuit", "Flight suit", "m", t({ sleeves: "long", neck: "collar", len: "waist", open: "zip", extras: ["chestzip", "epaulettes", "waistseam", "cuffs"], fit: "relaxed", fabric: "twill", legs: { kind: "trousers", cut: "cargo", extras: ["ziphem"] } })),
  c("m.tiedye", "Tie-dye tee", "m", t({ sleeves: "short", neck: "crew", len: "hip", pattern: "tiedye", fit: "relaxed" })),
  c("m.jersey", "Team jersey", "m", t({ sleeves: "short", neck: "v", len: "hip", extras: ["number", "ringer"], fit: "relaxed", fabric: "jersey" })),
];

const b = (p: BottomP) => p;
export const BOTTOMS: With<BottomP>[] = [
  c("f.skirt", "Skirt", "f", b({ kind: "skirt", hem: 0.36, style: "aline" })),
  c("f.pleated", "Pleated skirt", "f", b({ kind: "skirt", hem: 0.27, style: "pleated" })),
  c("f.denimskirt", "Denim skirt", "f", b({ kind: "skirt", hem: 0.18, style: "denim" })),
  c("f.longskirt", "Long skirt", "f", b({ kind: "skirt", hem: 0.86, style: "aline" })),
  c("f.tieredskirt", "Tiered skirt", "f", b({ kind: "skirt", hem: 0.6, style: "tiered" })),
  c("f.jeans", "Jeans", "f", b({ kind: "trousers", cut: "slim" })),
  c("f.flares", "Flared trousers", "f", b({ kind: "trousers", cut: "flare" })),
  c("f.leggings", "Leggings", "f", b({ kind: "trousers", cut: "leggings" })),
  c("f.shorts", "Shorts", "f", b({ kind: "shorts", hem: 0.44 })),
  c("f.culottes", "Culottes", "f", b({ kind: "trousers", cut: "culottes" })),
  c("f.straight", "Straight jeans", "f", b({ kind: "trousers", cut: "straight" })),
  c("f.wide", "Wide-leg trousers", "f", b({ kind: "trousers", cut: "wide" })),
  c("f.suit", "Tailored trousers", "f", b({ kind: "trousers", cut: "suit" })),
  c("f.perf", "Stretch joggers", "f", b({ kind: "trousers", cut: "performance" })),
  c("f.joggers", "Sweatpants", "f", b({ kind: "trousers", cut: "jogger" })),
  c("f.track", "Track pants", "f", b({ kind: "trousers", cut: "track" })),
  c("f.runshorts", "Running shorts", "f", b({ kind: "shorts", hem: 0.36, fabric: "nylon" })),
  c("f.tennis", "Tennis skirt", "f", b({ kind: "skirt", hem: 0.16, style: "tennis" })),
  c("f.pencil", "Pencil skirt", "f", b({ kind: "skirt", hem: 0.46, style: "pencil", fabric: "wool" })),
  c("f.cargo", "Cargo trousers", "f", b({ kind: "trousers", cut: "cargo" })),
  c("f.ripped", "Ripped jeans", "f", b({ kind: "trousers", cut: "ripped" })),
  c("f.tech", "Tech trousers", "f", b({ kind: "trousers", cut: "tech" })),
  c("f.wrapped", "Wrapped trousers", "f", b({ kind: "trousers", cut: "wrapped" })),
  c("f.biker", "Bike shorts", "f", b({ kind: "shorts", cut: "leggings", hem: 0.76 })),
  c("f.capri", "Capri leggings", "f", b({ kind: "trousers", cut: "capri", extras: ["seams"] })),
  c("f.panelled", "Panelled leggings", "f", b({ kind: "trousers", cut: "leggings", extras: ["seams", "thighpocket"] })),
  c("f.mesh", "Mesh-panel leggings", "f", b({ kind: "trousers", cut: "leggings", extras: ["calfmesh"] })),
  c("f.flareleg", "Flared leggings", "f", b({ kind: "trousers", cut: "flareleg" })),
  c("f.skipants", "Ski pants", "f", b({ kind: "trousers", cut: "ski", extras: ["crease", "sidestripe"] })),
  c("f.snowpants", "Snow trousers", "f", b({ kind: "trousers", cut: "insulated", extras: ["ziphem", "worklegs"] })),
  c("f.sidestripe", "Side-stripe trousers", "f", b({ kind: "trousers", cut: "slouchy", fabric: "jersey", extras: ["sidestripe"] })),
  c("f.barrel", "Barrel-leg jeans", "f", b({ kind: "trousers", cut: "barrel" })),
  c("f.dropcrotch", "Drop-crotch trousers", "f", b({ kind: "trousers", cut: "harem" })),
  c("f.palazzo", "Palazzo trousers", "f", b({ kind: "trousers", cut: "palazzo" })),
  c("f.paperbag", "Paper-bag trousers", "f", b({ kind: "trousers", cut: "suit", fabric: "linen", extras: ["paperbag", "pleats"] })),
  c("f.pleatwide", "Pleated wide trousers", "f", b({ kind: "trousers", cut: "slouchy", extras: ["pleats", "crease"] })),
  c("f.checked", "Checked trousers", "f", b({ kind: "trousers", cut: "suit", pattern: "plaid" })),
  c("f.houndstooth", "Houndstooth trousers", "f", b({ kind: "trousers", cut: "slouchy", pattern: "houndstooth", extras: ["turnup"] })),
  c("f.leather", "Leather trousers", "f", b({ kind: "trousers", cut: "slim", fabric: "leather" })),
  c("f.moto", "Moto jeans", "f", b({ kind: "trousers", cut: "slim", fabric: "denim", extras: ["knees", "ziphem"] })),
  c("f.cordflares", "Corduroy flares", "f", b({ kind: "trousers", cut: "flare", fabric: "twill", pattern: "cord" })),
  c("f.rawhem", "Raw-hem flares", "f", b({ kind: "trousers", cut: "flare", extras: ["rawhem", "slits"] })),
  c("f.patchjeans", "Patchwork jeans", "f", b({ kind: "trousers", cut: "straight", pattern: "patchwork" })),
  c("f.pajama", "Striped lounge trousers", "f", b({ kind: "trousers", cut: "wide", fabric: "woven", pattern: "ticking", extras: ["sash"] })),
  c("f.tailoredshorts", "Tailored shorts", "f", b({ kind: "shorts", cut: "suit", hem: 0.62, extras: ["pleats", "turnup"] })),
  c("f.paperbagshorts", "Paper-bag shorts", "f", b({ kind: "shorts", hem: 0.46, fabric: "linen", extras: ["paperbag"] })),
  c("f.wrapskirt", "Wrap skirt", "f", b({ kind: "skirt", hem: 0.62, style: "wrap", pattern: "floral" })),
  c("f.slantskirt", "Slanted-hem skirt", "f", b({ kind: "skirt", hem: 0.6, style: "asym" })),
  c("f.bubble", "Bubble skirt", "f", b({ kind: "skirt", hem: 0.28, style: "bubble" })),
  c("f.frillskirt", "Frill-hem skirt", "f", b({ kind: "skirt", hem: 0.3, style: "ruffled", pattern: "dots" })),
  c("f.slipskirt", "Slip skirt", "f", b({ kind: "skirt", hem: 0.7, style: "slip" })),
  c("f.leopardskirt", "Leopard midi skirt", "f", b({ kind: "skirt", hem: 0.66, style: "slip", pattern: "leopard" })),
  c("f.mermaid", "Fishtail skirt", "f", b({ kind: "skirt", hem: 0.9, style: "mermaid" })),
  c("f.kilt", "Kilt", "f", b({ kind: "skirt", hem: 0.34, style: "kilt", pattern: "plaid" })),
  c("f.tulle", "Tulle skirt", "f", b({ kind: "skirt", hem: 0.58, style: "tulle" })),
  c("f.quiltskirt", "Quilted skirt", "f", b({ kind: "skirt", hem: 0.22, style: "quilted" })),
  c("f.knitskirt", "Ribbed knit skirt", "f", b({ kind: "skirt", hem: 0.68, style: "knit" })),
  c("f.buttonskirt", "Button-front skirt", "f", b({ kind: "skirt", hem: 0.56, style: "buttoned" })),
  c("m.jeans", "Jeans", "m", b({ kind: "trousers", cut: "straight" })),
  c("m.chinos", "Chinos", "m", b({ kind: "trousers", cut: "slim" })),
  c("m.cargo", "Cargo trousers", "m", b({ kind: "trousers", cut: "cargo" })),
  c("m.joggers", "Joggers", "m", b({ kind: "trousers", cut: "jogger" })),
  c("m.suit", "Suit trousers", "m", b({ kind: "trousers", cut: "suit" })),
  c("m.rolled", "Rolled jeans", "m", b({ kind: "trousers", cut: "rolled" })),
  c("m.ripped", "Ripped jeans", "m", b({ kind: "trousers", cut: "ripped" })),
  c("m.shorts", "Shorts", "m", b({ kind: "shorts", hem: 0.8 })),
  c("m.cargoshorts", "Cargo shorts", "m", b({ kind: "shorts", hem: 0.88, cut: "cargo" })),
  c("m.boardshorts", "Board shorts", "m", b({ kind: "shorts", hem: 0.9, cut: "board" })),
  c("m.perf", "Stretch joggers", "m", b({ kind: "trousers", cut: "performance" })),
  c("m.track", "Track pants", "m", b({ kind: "trousers", cut: "track" })),
  c("m.runshorts", "Training shorts", "m", b({ kind: "shorts", hem: 0.66, fabric: "nylon" })),
  c("m.wide", "Wide-leg trousers", "m", b({ kind: "trousers", cut: "wide" })),
  c("m.tech", "Tech trousers", "m", b({ kind: "trousers", cut: "tech" })),
  c("m.wrapped", "Wrapped trousers", "m", b({ kind: "trousers", cut: "wrapped" })),
  c("m.hybrid", "Hybrid shorts", "m", b({ kind: "shorts", hem: 0.72, fabric: "nylon", extras: ["sidestripe"] })),
  c("m.cord", "Corduroy trousers", "m", b({ kind: "trousers", cut: "straight", fabric: "twill", pattern: "cord" })),
  c("m.cordshorts", "Corduroy shorts", "m", b({ kind: "shorts", hem: 0.6, fabric: "twill", pattern: "cord" })),
  c("m.slimjeans", "Slim jeans", "m", b({ kind: "trousers", cut: "slim", fabric: "denim" })),
  c("m.carpenter", "Carpenter jeans", "m", b({ kind: "trousers", cut: "carpenter", extras: ["worklegs"] })),
  c("m.baggy", "Baggy jeans", "m", b({ kind: "trousers", cut: "slouchy", fabric: "denim", extras: ["turnup"] })),
  c("m.moto", "Moto jeans", "m", b({ kind: "trousers", cut: "slim", fabric: "denim", extras: ["knees", "ziphem"] })),
  c("m.leather", "Leather trousers", "m", b({ kind: "trousers", cut: "slim", fabric: "leather" })),
  c("m.linen", "Drawstring linen trousers", "m", b({ kind: "trousers", cut: "wide", fabric: "linen", extras: ["sash"] })),
  c("m.pleated", "Pleated trousers", "m", b({ kind: "trousers", cut: "slouchy", extras: ["pleats", "crease", "turnup"] })),
  c("m.checked", "Checked trousers", "m", b({ kind: "trousers", cut: "suit", pattern: "plaid" })),
  c("m.pinstripe", "Pinstripe trousers", "m", b({ kind: "trousers", cut: "suit", pattern: "pinstripe" })),
  c("m.tweed", "Tweed trousers", "m", b({ kind: "trousers", cut: "suit", pattern: "tweed", extras: ["turnup"] })),
  c("m.snaps", "Popper track pants", "m", b({ kind: "trousers", cut: "track", fabric: "jersey", extras: ["snaps"] })),
  c("m.stripejoggers", "Side-stripe joggers", "m", b({ kind: "trousers", cut: "jogger", extras: ["sidestripe"] })),
  c("m.dropcrotch", "Drop-crotch trousers", "m", b({ kind: "trousers", cut: "harem" })),
  c("m.snowpants", "Snow trousers", "m", b({ kind: "trousers", cut: "insulated", extras: ["ziphem", "worklegs"] })),
  c("m.tights", "Running tights", "m", b({ kind: "trousers", cut: "leggings", extras: ["seams", "calfmesh"] })),
  c("m.camo", "Camouflage cargos", "m", b({ kind: "trousers", cut: "cargo", pattern: "camo" })),
  c("m.patchwork", "Patchwork trousers", "m", b({ kind: "trousers", cut: "straight", fabric: "twill", pattern: "patchwork" })),
  c("m.swim", "Palm swim shorts", "m", b({ kind: "shorts", cut: "board", hem: 0.66, pattern: "palms" })),
  c("m.stripeshorts", "Striped smart shorts", "m", b({ kind: "shorts", cut: "suit", hem: 0.76, fabric: "woven", pattern: "ticking", extras: ["turnup"] })),
  c("m.kilt", "Kilt", "m", b({ kind: "skirt", hem: 0.4, style: "kilt", pattern: "plaid" })),
];

const s = (kind: ShoeKind): ShoeP => ({ kind });
export const SHOES: With<ShoeP>[] = [
  c("f.sneakers", "Sneakers", "f", s("sneakers")),
  c("f.canvas", "Canvas shoes", "f", s("canvas")),
  c("f.hightops", "Canvas high-tops", "f", s("hightops")),
  c("f.slipons", "Slip-ons", "f", s("slipons")),
  c("f.skate", "Skate shoes", "f", s("skate")),
  c("f.runners", "Running shoes", "f", s("runners")),
  c("f.chunky", "Chunky trainers", "f", s("chunky")),
  c("f.basketball", "Basketball shoes", "f", s("basketball")),
  c("f.flats", "Ballet flats", "f", s("flats")),
  c("f.pointflats", "Pointed flats", "f", s("pointflats")),
  c("f.maryjanes", "Mary Janes", "f", s("maryjanes")),
  c("f.loafers", "Loafers", "f", s("loafers")),
  c("f.platformloafers", "Platform loafers", "f", s("platformloafers")),
  c("f.brogues", "Brogues", "f", s("brogues")),
  c("f.boat", "Boat shoes", "f", s("boat")),
  c("f.espadrilles", "Espadrilles", "f", s("espadrilles")),
  c("f.clogs", "Clogs", "f", s("clogs")),
  c("f.mules", "Mules", "f", s("mules")),
  c("f.slippers", "Slippers", "f", s("slippers")),
  c("f.heels", "High heels", "f", s("heels")),
  c("f.kittenheels", "Kitten heels", "f", s("kittenheels")),
  c("f.slingbacks", "Slingbacks", "f", s("slingbacks")),
  c("f.strappyheels", "Strappy heels", "f", s("strappyheels")),
  c("f.blockheels", "Block heels", "f", s("blockheels")),
  c("f.tbars", "T-bar heels", "f", s("tbars")),
  c("f.platforms", "Platform heels", "f", s("platforms")),
  c("f.wedges", "Wedges", "f", s("wedges")),
  c("f.jutewedges", "Rope wedges", "f", s("jutewedges")),
  c("f.sandals", "Sandals", "f", s("sandals")),
  c("f.corksandals", "Cork sandals", "f", s("corksandals")),
  c("f.gladiators", "Gladiator sandals", "f", s("gladiators")),
  c("f.tallgladiators", "Tall gladiators", "f", s("tallgladiators")),
  c("f.slides", "Slides", "f", s("slides")),
  c("f.flipflops", "Flip-flops", "f", s("flipflops")),
  c("f.sportsandals", "Walking sandals", "f", s("sportsandals")),
  c("f.wooden", "Wooden sandals", "f", s("wooden")),
  c("f.ankleboots", "Heeled ankle boots", "f", s("ankleboots")),
  c("f.chelsea", "Chelsea boots", "f", s("chelsea")),
  c("f.desert", "Desert boots", "f", s("desert")),
  c("f.boots", "Lace-up boots", "f", s("boots")),
  c("f.workboots", "Work boots", "f", s("workboots")),
  c("f.moctoes", "Moc-toe boots", "f", s("moctoes")),
  c("f.hiking", "Hiking boots", "f", s("hiking")),
  c("f.sheepskin", "Sheepskin boots", "f", s("sheepskin")),
  c("f.cowboy", "Cowboy boots", "f", s("cowboy")),
  c("f.combat", "Combat boots", "f", s("combat")),
  c("f.platformboots", "Platform boots", "f", s("platformboots")),
  c("f.rain", "Rain boots", "f", s("rain")),
  c("f.snow", "Snow boots", "f", s("snow")),
  c("f.kneeboots", "Riding boots", "f", s("kneeboots")),
  c("f.heeledboots", "Heeled knee boots", "f", s("heeledboots")),
  c("f.thighboots", "Over-the-knee boots", "f", s("thighboots")),
  c("f.wraps", "Wrapped boots", "f", s("wraps")),
  c("f.techboots", "Tech boots", "f", s("techboots")),
  c("f.court", "Court trainers", "f", s("court")),
  c("f.retrorunners", "Retro runners", "f", s("retrorunners")),
  c("f.trail", "Trail runners", "f", s("trail")),
  c("f.knitsock", "Knitted sock trainers", "f", s("knitsock")),
  c("f.platformsneakers", "Platform sneakers", "f", s("platformsneakers")),
  c("f.training", "Training shoes", "f", s("training")),
  c("f.climbing", "Climbing shoes", "f", s("climbing")),
  c("f.cycling", "Cycling shoes", "f", s("cycling")),
  c("f.rollerskates", "Roller skates", "f", s("rollerskates")),
  c("f.iceskates", "Ice skates", "f", s("iceskates")),
  c("f.skiboots", "Ski boots", "f", s("skiboots")),
  c("f.puffboots", "Puffy snow boots", "f", s("puffboots")),
  c("f.watershoes", "Water shoes", "f", s("watershoes")),
  c("f.boxing", "Boxing boots", "f", s("boxing")),
  c("f.splittoe", "Split-toe boots", "f", s("splittoe")),
  c("f.derbies", "Thick-sole derbies", "f", s("derbies")),
  c("f.crepe", "Crepe-sole moccasins", "f", s("crepe")),
  c("f.drivers", "Driving shoes", "f", s("drivers")),
  c("f.moccasins", "Fringed moccasins", "f", s("moccasins")),
  c("f.woven", "Woven slip-ons", "f", s("woven")),
  c("f.loafermules", "Backless loafers", "f", s("loafermules")),
  c("f.gardenclogs", "Rubber clogs", "f", s("gardenclogs")),
  c("f.suedeclogs", "Suede clogs", "f", s("suedeclogs")),
  c("f.velvetslippers", "Velvet slippers", "f", s("velvetslippers")),
  c("f.strawflats", "Straw flats", "f", s("strawflats")),
  c("f.ribbonflats", "Ribbon-tie flats", "f", s("ribbonflats")),
  c("f.balletslippers", "Ballet slippers", "f", s("balletslippers")),
  c("f.meshflats", "Mesh flats", "f", s("meshflats")),
  c("f.cutouts", "Cut-away flats", "f", s("cutouts")),
  c("f.fisherman", "Fisherman sandals", "f", s("fisherman")),
  c("f.jellies", "Jelly sandals", "f", s("jellies")),
  c("f.fluffyslides", "Fluffy slides", "f", s("fluffyslides")),
  c("f.puffslides", "Padded slides", "f", s("puffslides")),
  c("f.toeloops", "Toe-loop sandals", "f", s("toeloops")),
  c("f.crossed", "Crossover sandals", "f", s("crossed")),
  c("f.platformsandals", "Platform sandals", "f", s("platformsandals")),
  c("f.spectators", "Two-tone brogues", "f", s("spectators")),
  c("f.creepers", "Creepers", "f", s("creepers")),
  c("f.oxfordheels", "Heeled lace-ups", "f", s("oxfordheels")),
  c("f.peeptoes", "Peep-toe heels", "f", s("peeptoes")),
  c("f.anklestraps", "Ankle-strap heels", "f", s("anklestraps")),
  c("f.coneheels", "Cone heels", "f", s("coneheels")),
  c("f.strappymules", "Strappy mules", "f", s("strappymules")),
  c("f.bowheels", "Big-bow heels", "f", s("bowheels")),
  c("f.tieheels", "Tie-up heels", "f", s("tieheels")),
  c("f.furhikers", "Fleece-lined hikers", "f", s("furhikers")),
  c("f.strapboots", "Strap ankle boots", "f", s("strapboots")),
  c("f.duck", "Duck boots", "f", s("duck")),
  c("f.westernankle", "Short western boots", "f", s("westernankle")),
  c("f.anklerain", "Short rain boots", "f", s("anklerain")),
  c("f.chunkychelsea", "Chunky Chelsea boots", "f", s("chunkychelsea")),
  c("f.slouch", "Slouch boots", "f", s("slouch")),
  c("f.sockboots", "Sock boots", "f", s("sockboots")),
  c("f.gogo", "Go-go boots", "f", s("gogo")),
  c("f.buttoned", "Buttoned boots", "f", s("buttoned")),
  c("m.sneakers", "Sneakers", "m", s("sneakers")),
  c("m.canvas", "Canvas shoes", "m", s("canvas")),
  c("m.hightops", "Canvas high-tops", "m", s("hightops")),
  c("m.slipons", "Slip-ons", "m", s("slipons")),
  c("m.skate", "Skate shoes", "m", s("skate")),
  c("m.runners", "Running shoes", "m", s("runners")),
  c("m.chunky", "Chunky trainers", "m", s("chunky")),
  c("m.basketball", "Basketball shoes", "m", s("basketball")),
  c("m.loafers", "Loafers", "m", s("loafers")),
  c("m.tassels", "Tassel loafers", "m", s("tassels")),
  c("m.boat", "Boat shoes", "m", s("boat")),
  c("m.dress", "Dress shoes", "m", s("dress")),
  c("m.brogues", "Brogues", "m", s("brogues")),
  c("m.monks", "Buckled dress shoes", "m", s("monks")),
  c("m.espadrilles", "Espadrilles", "m", s("espadrilles")),
  c("m.clogs", "Clogs", "m", s("clogs")),
  c("m.slippers", "Slippers", "m", s("slippers")),
  c("m.sandals", "Sandals", "m", s("sandals")),
  c("m.corksandals", "Cork sandals", "m", s("corksandals")),
  c("m.gladiators", "Gladiator sandals", "m", s("gladiators")),
  c("m.slides", "Slides", "m", s("slides")),
  c("m.flipflops", "Flip-flops", "m", s("flipflops")),
  c("m.sportsandals", "Walking sandals", "m", s("sportsandals")),
  c("m.wooden", "Wooden sandals", "m", s("wooden")),
  c("m.chelsea", "Chelsea boots", "m", s("chelsea")),
  c("m.desert", "Desert boots", "m", s("desert")),
  c("m.boots", "Lace-up boots", "m", s("boots")),
  c("m.workboots", "Work boots", "m", s("workboots")),
  c("m.moctoes", "Moc-toe boots", "m", s("moctoes")),
  c("m.hiking", "Hiking boots", "m", s("hiking")),
  c("m.cowboy", "Cowboy boots", "m", s("cowboy")),
  c("m.combat", "Combat boots", "m", s("combat")),
  c("m.platformboots", "Platform boots", "m", s("platformboots")),
  c("m.rain", "Rain boots", "m", s("rain")),
  c("m.snow", "Snow boots", "m", s("snow")),
  c("m.kneeboots", "Riding boots", "m", s("kneeboots")),
  c("m.wraps", "Wrapped boots", "m", s("wraps")),
  c("m.techboots", "Tech boots", "m", s("techboots")),
  c("m.court", "Court trainers", "m", s("court")),
  c("m.retrorunners", "Retro runners", "m", s("retrorunners")),
  c("m.trail", "Trail runners", "m", s("trail")),
  c("m.knitsock", "Knitted sock trainers", "m", s("knitsock")),
  c("m.training", "Training shoes", "m", s("training")),
  c("m.climbing", "Climbing shoes", "m", s("climbing")),
  c("m.cycling", "Cycling shoes", "m", s("cycling")),
  c("m.rollerskates", "Roller skates", "m", s("rollerskates")),
  c("m.iceskates", "Ice skates", "m", s("iceskates")),
  c("m.skiboots", "Ski boots", "m", s("skiboots")),
  c("m.puffboots", "Puffy snow boots", "m", s("puffboots")),
  c("m.watershoes", "Water shoes", "m", s("watershoes")),
  c("m.boxing", "Boxing boots", "m", s("boxing")),
  c("m.studs", "Football boots", "m", s("studs")),
  c("m.splittoe", "Split-toe boots", "m", s("splittoe")),
  c("m.derbies", "Thick-sole derbies", "m", s("derbies")),
  c("m.crepe", "Crepe-sole moccasins", "m", s("crepe")),
  c("m.drivers", "Driving shoes", "m", s("drivers")),
  c("m.moccasins", "Fringed moccasins", "m", s("moccasins")),
  c("m.woven", "Woven slip-ons", "m", s("woven")),
  c("m.loafermules", "Backless loafers", "m", s("loafermules")),
  c("m.gardenclogs", "Rubber clogs", "m", s("gardenclogs")),
  c("m.suedeclogs", "Suede clogs", "m", s("suedeclogs")),
  c("m.velvetslippers", "Velvet slippers", "m", s("velvetslippers")),
  c("m.fisherman", "Fisherman sandals", "m", s("fisherman")),
  c("m.puffslides", "Padded slides", "m", s("puffslides")),
  c("m.toeloops", "Toe-loop sandals", "m", s("toeloops")),
  c("m.spectators", "Two-tone brogues", "m", s("spectators")),
  c("m.creepers", "Creepers", "m", s("creepers")),
  c("m.singlemonk", "Single-buckle shoes", "m", s("singlemonk")),
  c("m.spats", "Spats", "m", s("spats")),
  c("m.furhikers", "Fleece-lined hikers", "m", s("furhikers")),
  c("m.strapboots", "Strap ankle boots", "m", s("strapboots")),
  c("m.zipboots", "Side-zip boots", "m", s("zipboots")),
  c("m.engineer", "Engineer boots", "m", s("engineer")),
  c("m.logger", "Logger boots", "m", s("logger")),
  c("m.duck", "Duck boots", "m", s("duck")),
  c("m.westernankle", "Short western boots", "m", s("westernankle")),
  c("m.anklerain", "Short rain boots", "m", s("anklerain")),
  c("m.chunkychelsea", "Chunky Chelsea boots", "m", s("chunkychelsea")),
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
  c("f.conical", "Traveller's straw hat", "f", hat("conical")),
  c("f.goggles", "Goggles", "f", hat("goggles")),
  c("f.headset", "Headset", "f", hat("headset")),
  c("f.headphones", "Headphones", "f", hat("headphones")),
  c("f.slouchy", "Slouchy beanie", "f", hat("slouchy")),
  c("f.stripedbeanie", "Striped beanie", "f", hat("stripedbeanie")),
  c("f.fairisle", "Patterned bobble hat", "f", hat("fairisle")),
  c("f.earflap", "Ear-flap knit hat", "f", hat("earflap")),
  c("f.knitband", "Knitted ear warmer", "f", hat("knitband")),
  c("f.furband", "Fluffy headband", "f", hat("furband")),
  c("f.furbucket", "Fluffy bucket hat", "f", hat("furbucket")),
  c("f.furhat", "Tall fur hat", "f", hat("furhat")),
  c("f.skihelmet", "Ski helmet & goggles", "f", hat("skihelmet")),
  c("f.skigoggles", "Ski goggles", "f", hat("skigoggles")),
  c("f.bikehelmet", "Bike helmet", "f", hat("bikehelmet")),
  c("f.balaclava", "Knitted balaclava", "f", hat("balaclava")),
  c("f.trucker", "Trucker cap", "f", hat("trucker")),
  c("f.fivepanel", "Five-panel cap", "f", hat("fivepanel")),
  c("f.cordcap", "Corduroy cap", "f", hat("cordcap")),
  c("f.panama", "Panama hat", "f", hat("panama")),
  c("f.flatbrim", "Wide flat-brim hat", "f", hat("flatbrim")),
  c("f.turban", "Turban", "f", hat("turban")),
  c("f.hijab", "Hijab", "f", hat("hijab")),
  c("f.partyhat", "Party hat", "f", hat("partyhat")),
  c("f.mortarboard", "Graduation cap", "f", hat("mortarboard")),
  c("f.bunnyears", "Bunny ears", "f", hat("bunnyears")),
  c("f.laurel", "Laurel wreath", "f", hat("laurel")),
  c("f.jewelband", "Jewelled band & feathers", "f", hat("jewelband")),
  c("f.pillbox", "Pillbox hat & net", "f", hat("pillbox")),
  c("f.fascinator", "Fascinator", "f", hat("fascinator")),
  c("f.silkband", "Silk scarf headband", "f", hat("silkband")),
  c("f.padband", "Padded pearl headband", "f", hat("padband")),
  c("f.goldbands", "Triple gold band", "f", hat("goldbands")),
  c("f.pearlclips", "Pearl clips", "f", hat("pearlclips")),
  c("f.clawclip", "Claw clip", "f", hat("clawclip")),
  c("f.scrunchie", "Scrunchie", "f", hat("scrunchie")),
  c("f.butterflyclips", "Butterfly clips", "f", hat("butterflyclips")),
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
  c("m.conical", "Traveller's straw hat", "m", hat("conical")),
  c("m.goggles", "Goggles", "m", hat("goggles")),
  c("m.headset", "Headset", "m", hat("headset")),
  c("m.slouchy", "Slouchy beanie", "m", hat("slouchy")),
  c("m.stripedbeanie", "Striped beanie", "m", hat("stripedbeanie")),
  c("m.fairisle", "Patterned bobble hat", "m", hat("fairisle")),
  c("m.earflap", "Ear-flap knit hat", "m", hat("earflap")),
  c("m.knitband", "Knitted ear warmer", "m", hat("knitband")),
  c("m.furbucket", "Fluffy bucket hat", "m", hat("furbucket")),
  c("m.furhat", "Tall fur hat", "m", hat("furhat")),
  c("m.skihelmet", "Ski helmet & goggles", "m", hat("skihelmet")),
  c("m.skigoggles", "Ski goggles", "m", hat("skigoggles")),
  c("m.bikehelmet", "Bike helmet", "m", hat("bikehelmet")),
  c("m.headlamp", "Head torch", "m", hat("headlamp")),
  c("m.balaclava", "Knitted balaclava", "m", hat("balaclava")),
  c("m.sunflap", "Trail cap with neck flap", "m", hat("sunflap")),
  c("m.trucker", "Trucker cap", "m", hat("trucker")),
  c("m.fivepanel", "Five-panel cap", "m", hat("fivepanel")),
  c("m.cordcap", "Corduroy cap", "m", hat("cordcap")),
  c("m.railcap", "Railway cap", "m", hat("railcap")),
  c("m.harbourcap", "Harbour cap", "m", hat("harbourcap")),
  c("m.sailorcap", "Sailor hat", "m", hat("sailorcap")),
  c("m.roundcap", "Embroidered round cap", "m", hat("roundcap")),
  c("m.boonie", "Boonie hat", "m", hat("boonie")),
  c("m.panama", "Panama hat", "m", hat("panama")),
  c("m.flatbrim", "Wide flat-brim hat", "m", hat("flatbrim")),
  c("m.porkpie", "Porkpie hat", "m", hat("porkpie")),
  c("m.trilby", "Checked trilby", "m", hat("trilby")),
  c("m.bowler", "Bowler hat", "m", hat("bowler")),
  c("m.pirate", "Three-cornered hat", "m", hat("pirate")),
  c("m.turban", "Turban", "m", hat("turban")),
  c("m.flyingcap", "Flying cap", "m", hat("flyingcap")),
  c("m.helm", "Knight's helmet", "m", hat("helm")),
  c("m.partyhat", "Party hat", "m", hat("partyhat")),
  c("m.mortarboard", "Graduation cap", "m", hat("mortarboard")),
  c("m.laurel", "Laurel wreath", "m", hat("laurel")),
];

const BLACK = "#2b2230";
const TORT = "#7a4a2a";
const CLEAR = "#e9dcd4";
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
  c("f.visor", "Glowing visor", "f", { kind: "visor", frame: "#2f2d3a", lens: "#48e4ec" }),
  c("f.browline", "Browline", "f", { kind: "browline", frame: TORT }),
  c("f.octagon", "Eight-sided", "f", { kind: "octagon", frame: GOLD }),
  c("f.oversized", "Big clear frames", "f", { kind: "oversized", frame: CLEAR }),
  c("f.butterfly", "Butterfly", "f", { kind: "butterfly", frame: "#7a2f45" }),
  c("f.halfmoon", "Reading glasses", "f", { kind: "halfmoon", frame: "#b0473f" }),
  c("f.hexsun", "Six-sided sunglasses", "f", { kind: "hexagon", frame: GOLD, lens: "#5a4636" }),
  c("f.shield", "Shield sunglasses", "f", { kind: "shield", frame: "#f0ece4", lens: "#c9552f" }),
  c("f.tinysun", "Tiny oval sunglasses", "f", { kind: "tinyoval", frame: BLACK, lens: "#25222c" }),
  c("f.bigsun", "Big square sunglasses", "f", { kind: "oversized", frame: TORT, lens: "#4b3a30" }),
  c("f.rosetint", "Rose-tinted rounds", "f", { kind: "round", frame: GOLD, lens: "#f3a5b4", tint: true }),
  c("f.pilotsun", "Pilot sunglasses", "f", { kind: "pilot", frame: SILVER, lens: "#3d5870" }),
  c("m.round", "Round", "m", { kind: "round", frame: BLACK }),
  c("m.square", "Square", "m", { kind: "square", frame: TORT }),
  c("m.rect", "Rectangle", "m", { kind: "rect", frame: BLACK }),
  c("m.halfrim", "Half-rim", "m", { kind: "halfrim", frame: BLACK }),
  c("m.thick", "Thick frames", "m", { kind: "thick", frame: BLACK }),
  c("m.aviators", "Aviators", "m", { kind: "aviators", frame: GOLD, lens: "#4a4038" }),
  c("m.wayfarers", "Sunglasses", "m", { kind: "wayfarers", frame: BLACK, lens: "#25222c" }),
  c("m.sport", "Sport shades", "m", { kind: "sport", frame: "#3a4a6a", lens: "#3f6fb0" }),
  c("m.monocle", "Monocle", "m", { kind: "monocle", frame: GOLD }),
  c("m.visor", "Glowing visor", "m", { kind: "visor", frame: "#2f2d3a", lens: "#48e4ec" }),
  c("m.browline", "Browline", "m", { kind: "browline", frame: BLACK }),
  c("m.octagon", "Eight-sided", "m", { kind: "octagon", frame: SILVER }),
  c("m.oval", "Oval", "m", { kind: "oval", frame: TORT }),
  c("m.clear", "Clear frames", "m", { kind: "wayfarers", frame: CLEAR }),
  c("m.halfmoon", "Reading glasses", "m", { kind: "halfmoon", frame: BLACK }),
  c("m.pilot", "Pilot", "m", { kind: "pilot", frame: SILVER }),
  c("m.flattop", "Flat-top sunglasses", "m", { kind: "flattop", frame: BLACK, lens: "#2b3140" }),
  c("m.hexsun", "Six-sided sunglasses", "m", { kind: "hexagon", frame: GOLD, lens: "#3f5a44" }),
  c("m.shield", "Shield sunglasses", "m", { kind: "shield", frame: "#2f2d3a", lens: "#3f7f8f" }),
  c("m.roundsun", "Small round sunglasses", "m", { kind: "round", frame: SILVER, lens: "#25222c" }),
  c("m.ambertint", "Amber-tinted aviators", "m", { kind: "aviators", frame: GOLD, lens: "#f0b04c", tint: true }),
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
  c("f.long", "Long earrings", "f", { ears: "long" }),
  c("f.stone", "Cord & stone", "f", { neck: "stone" }),
  c("f.stonelong", "Cord, stone & long earrings", "f", { neck: "stone", ears: "long" }),
  c("f.wraps", "Wrapped forearms", "f", { wrist: "wraps" }),
  c("f.huggies", "Small thick hoops", "f", { ears: "huggies" }),
  c("f.bighoops", "Big hoops", "f", { ears: "bighoops" }),
  c("f.cluster", "Pearl cluster earrings", "f", { ears: "cluster" }),
  c("f.stars", "Star earrings", "f", { ears: "stars" }),
  c("f.chandelier", "Chandelier earrings", "f", { ears: "chandelier" }),
  c("f.tassels", "Tassel earrings", "f", { ears: "tassels" }),
  c("f.cuffs", "Ear cuffs", "f", { ears: "cuffs" }),
  c("f.shells", "Shell earrings & necklace", "f", { ears: "shells", neck: "shell" }),
  c("f.layers", "Layered necklaces", "f", { neck: "layers", ears: "huggies" }),
  c("f.beads", "Long beads", "f", { neck: "beads" }),
  c("f.bib", "Statement necklace", "f", { neck: "bib" }),
  c("f.locket", "Locket", "f", { neck: "locket" }),
  c("f.lariat", "Drop necklace", "f", { neck: "lariat", ears: "studs" }),
  c("f.silkscarf", "Silk neck scarf", "f", { neck: "silkscarf" }),
  c("f.tie", "Tie", "f", { neck: "tie" }),
  c("f.neckphones", "Headphones round the neck", "f", { neck: "neckphones" }),
  c("f.camera", "Camera on a strap", "f", { neck: "camera" }),
  c("f.bangles", "Bangles & hoops", "f", { wrist: "bangles", ears: "hoops" }),
  c("f.cuff", "Gold cuff", "f", { wrist: "cuff" }),
  c("f.beadbracelets", "Bead bracelets", "f", { wrist: "beads" }),
  c("f.watch", "Watch", "f", { wrist: "watch" }),
  c("f.smartwatch", "Smartwatch", "f", { wrist: "smart" }),
  c("f.corsage", "Wrist flowers", "f", { wrist: "corsage" }),
  c("m.stud", "Stud earring", "m", { ears: "studs" }),
  c("m.hoop", "Hoop earring", "m", { ears: "hoops" }),
  c("m.chain", "Chain", "m", { neck: "chain" }),
  c("m.pendant", "Pendant", "m", { neck: "pendant" }),
  c("m.dogtags", "Dog tags", "m", { neck: "dogtags" }),
  c("m.watch", "Watch", "m", { wrist: "watch" }),
  c("m.neckerchief", "Neckerchief", "m", { neck: "neckerchief" }),
  c("m.bowtie", "Bow tie", "m", { neck: "bowtie" }),
  c("m.scarf", "Scarf", "m", { neck: "scarf" }),
  c("m.long", "Long earring", "m", { ears: "long" }),
  c("m.stone", "Cord & stone", "m", { neck: "stone" }),
  c("m.wraps", "Wrapped forearms", "m", { wrist: "wraps" }),
  c("m.huggies", "Small thick hoops", "m", { ears: "huggies" }),
  c("m.cuffs", "Ear cuffs", "m", { ears: "cuffs" }),
  c("m.curb", "Thick chain", "m", { neck: "curb" }),
  c("m.layers", "Layered chains", "m", { neck: "layers" }),
  c("m.beads", "Wooden beads", "m", { neck: "beads" }),
  c("m.shell", "Shell necklace", "m", { neck: "shell" }),
  c("m.arrowhead", "Arrowhead on a cord", "m", { neck: "arrowhead" }),
  c("m.whistle", "Whistle", "m", { neck: "whistle" }),
  c("m.camera", "Camera on a strap", "m", { neck: "camera" }),
  c("m.bolo", "Bolo tie", "m", { neck: "bolo" }),
  c("m.tie", "Tie", "m", { neck: "tie" }),
  c("m.neckphones", "Headphones round the neck", "m", { neck: "neckphones" }),
  c("m.beadbracelets", "Bead bracelets", "m", { wrist: "beads" }),
  c("m.links", "Chain bracelet", "m", { wrist: "links" }),
  c("m.strap", "Leather wrist strap", "m", { wrist: "strap" }),
  c("m.smartwatch", "Smartwatch", "m", { wrist: "smart" }),
  c("m.sweatbands", "Wrist sweatbands", "m", { wrist: "sweatbands" }),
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
  build: { label: "Build", list: BUILDS as Choice[] },
  shoulders: { label: "Shoulders", list: SHOULDERS as Choice[] },
  chest: { label: "Chest", list: CHESTS as Choice[] },
  waist: { label: "Waist & hips", list: WAISTS as Choice[] },
  arms: { label: "Arms", list: ARMS as Choice[] },
  legs: { label: "Legs", list: LEGS as Choice[] },
  pose: { label: "Pose", list: POSES as Choice[] },
  turn: { label: "Body turn", list: BODY_TURNS as Choice[] },
  angle: { label: "Head", list: ANGLES as Choice[] },
  light: { label: "Light", list: LIGHTINGS as Choice[] },
  skin: { label: "Skin", list: SKINS as Choice[] },
  eyes: { label: "Eyes", list: EYES as Choice[] },
  eyeColour: { label: "Eye colour", list: EYE_COLOURS as Choice[] },
  mouth: { label: "Mouth", list: MOUTHS as Choice[] },
  face: { label: "Face", list: FACES as Choice[] },
  hair: { label: "Hair", list: HAIRS as Choice[] },
  hairColour: { label: "Hair colour", list: HAIR_COLOURS as Choice[] },
  hairMid: { label: "Hair middle", list: HAIR_TIPS as Choice[] },
  hairBand: { label: "Hair middle style", list: HAIR_BANDS as Choice[] },
  hairTips: { label: "Hair ends", list: HAIR_TIPS as Choice[] },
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
  f: { build: "f.average", pose: "relaxed", turn: "own", angle: "right", light: "day", hairMid: "none", hairBand: "ring", hairTips: "none", skin: "fair", eyes: "f.doe", eyeColour: "brown", mouth: "f.smile", face: "f.blush", hair: "f.long", hairColour: "brown", facialHair: "none", top: "f.tee", topColour: "coral", accentColour: "white", bottom: "f.jeans", bottomColour: "denim", shoes: "f.sneakers", shoeColour: "white", hat: "none", hatColour: "red", glasses: "none", jewellery: "none" },
  m: { build: "m.average", pose: "relaxed", turn: "own", angle: "right", light: "day", hairMid: "none", hairBand: "ring", hairTips: "none", skin: "light", eyes: "m.bright", eyeColour: "brown", mouth: "m.smile", face: "m.plain", hair: "m.side", hairColour: "brown", facialHair: "none", top: "m.tee", topColour: "teal", accentColour: "white", bottom: "m.jeans", bottomColour: "denim", shoes: "m.sneakers", shoeColour: "white", hat: "none", hatColour: "navy", glasses: "none", jewellery: "none" },
};

/** The same kind of thing for the other body (a woman's T-shirt for a man's), if there is one. */
function counterpart(part: LookPart, id: string, body: Sex): string | null {
  const m = /^[fm]\.(.+)$/.exec(id);
  if (!m) return null;
  const other = `${body}.${m[1]}`;
  return BY_ID[part].has(other) ? other : null;
}

/** The build of a look with that id. */
const buildOf = (id: string) => (BUILDS.find((b) => b.id === id) ?? BUILDS[0]) as (typeof BUILDS)[number];

/** The shapes a build is made of, as ids. */
export function shapesOf(build: string): Record<ShapePart, string> {
  const b = buildOf(build);
  return Object.fromEntries(SHAPE_PARTS.map((part) => [part, `${b.for}.${b.p.parts[part]}`])) as Record<ShapePart, string>;
}

const isShape = (part: LookPart): part is ShapePart => (SHAPE_PARTS as readonly string[]).includes(part);

/** Whether a look's five shapes are just its build's (not changed one by one). */
export function isPlainBuild(look: Look): boolean {
  const own = shapesOf(look.build);
  return SHAPE_PARTS.every((part) => look[part] === own[part]);
}

/** A look with another build: its height, head and all five shapes. */
export function withBuild(look: Look, build: string): Look {
  return { ...look, build, ...shapesOf(build) };
}

/** Choices that are gone, and what someone who had them gets. */
const REPLACED: Partial<Record<LookPart, Record<string, string>>> = {
  build: { "f.full": "f.curvy" },
  top: { "f.boxytee": "f.tee", "m.boxytee": "m.tee" },
  face: { "f.rosy": "f.blush", "f.freckles": "f.plain", "f.both": "f.blush", "f.nose": "f.blush", "f.mark": "f.blush", "f.markLow": "f.blush", "m.rosy": "m.blush", "m.freckles": "m.plain", "m.nose": "m.plain", "m.mark": "m.plain" },
};

/** Keep a choice if it suits the body; otherwise the same kind for that body, or the body's usual. */
function fit(part: LookPart, was: unknown, body: Sex): string {
  if (typeof was === "string") {
    const id = REPLACED[part]?.[was] ?? was;
    const ch = BY_ID[part].get(id);
    if (ch && (!ch.for || ch.for === body)) return id;
    const twin = counterpart(part, id, body);
    if (twin) return twin;
  }
  return DEFAULT_IDS[body][part] ?? choicesFor(part, body)[0].id;
}

/** Fill in every part from something look-like; shapes it doesn't have (looks from before there were any) are its build's. */
function fitAll(r: Record<string, unknown>, body: Sex): Look {
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) if (part !== "body") out[part] = fit(part, r[part], body);
  const own = shapesOf(out.build);
  for (const part of SHAPE_PARTS) {
    const was = typeof r[part] === "string" ? BY_ID[part].get(r[part] as string) : undefined;
    if (!was || (was.for !== body && !counterpart(part, was.id, body))) out[part] = own[part];
  }
  return out;
}

/** A look for a body, with every part kept or made to suit it. */
export function withBody(look: Look, body: Sex): Look {
  const out = fitAll(look, body);
  return isPlainBuild(look) ? withBuild(out, out.build) : out;
}

/** A look from anything (saved or sent): every part a real choice for its body; looks from before (numbers) are turned into this kind. */
export function normalizeLook(raw: unknown): Look {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (r.v !== 2 && typeof r.hair === "number") return fromV1(r);
  return fitAll(r, r.body === "m" ? "m" : "f");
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
      // (the build comes before its shapes in the list)
      out[part] = isShape(part) ? shapesOf(out.build)[part] : (DEFAULT_IDS[body][part] ?? choicesFor(part, body)[0].id);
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
  ex("June", "f", { legs: "close", pose: "hip", angle: "right-tilt", skin: "fair", eyes: "lashes", eyeColour: "green", face: "blush", hair: "waves-curtain", hairColour: "auburn", top: "overalls", topColour: "cream", bottomColour: "forest", hat: "flower", hatColour: "rose", bottom: "jeans", shoes: "hightops", shoeColour: "red" }),
  ex("Theo", "m", { build: "sailor", pose: "pockets", angle: "left", skin: "light", eyeColour: "hazel", facialHair: "stubble", hair: "messy", hairColour: "chestnut", hat: "beanie", hatColour: "mustard", top: "fisherman", topColour: "navy", bottom: "jeans", bottomColour: "denim", shoes: "moctoes", shoeColour: "brown" }),
  ex("Priya", "f", { build: "hourglass", pose: "clasp", angle: "left-tilt", light: "golden", skin: "golden", eyes: "cat", eyeColour: "dark", mouth: "berry", hair: "braid", hairColour: "espresso", top: "peasant", topColour: "coral", accentColour: "mustard", bottom: "longskirt", bottomColour: "cream", shoes: "gladiators", shoeColour: "tan", jewellery: "hoops" }),
  ex("Marcus", "m", { build: "muscular", pose: "crossed", angle: "right", skin: "deep", eyeColour: "dark", mouth: "wide", facialHair: "full", hair: "fade", hairColour: "black", top: "flannel", topColour: "red", bottom: "chinos", bottomColour: "khaki", shoes: "workboots", shoeColour: "brown", accentColour: "white" }),
  ex("Sofia", "f", { build: "athletic", pose: "hips", angle: "left-up", skin: "honey", eyes: "doe", eyeColour: "brown", mouth: "wide", hair: "curls", hairColour: "espresso", top: "denim", topColour: "purple", accentColour: "white", bottom: "pleated", bottomColour: "black", shoes: "platformloafers", shoeColour: "burgundy", jewellery: "hoops" }),
  ex("Ezra", "m", { build: "slim", pose: "chin", angle: "right-down", skin: "fair", eyes: "kind", eyeColour: "blue", hair: "messy-fringe", hairColour: "honey", glasses: "round", top: "cardigan", topColour: "forest", bottom: "chinos", bottomColour: "brown", shoes: "brogues", shoeColour: "brown" }),
  ex("Mei", "f", { build: "petite", pose: "peace", angle: "right-tilt", skin: "ivory", eyes: "sparkle", eyeColour: "dark", hair: "bob-choppy", hairColour: "black", top: "softhoodie", topColour: "teal", bottom: "runshorts", bottomColour: "charcoal", shoes: "runners", shoeColour: "white", hairTips: "cyan" }),
  ex("Hank", "m", { build: "stocky", pose: "back", angle: "left-more", skin: "bronze", eyes: "kind", eyeColour: "brown", mouth: "content", facialHair: "full", hair: "balding", hairColour: "silver", hat: "captain", hatColour: "navy", top: "peacoat", topColour: "navy", bottom: "suit", bottomColour: "charcoal", shoes: "combat", shoeColour: "black" }),
  ex("Rosa", "f", { build: "rider", pose: "wave", angle: "right", skin: "beige", eyeColour: "brown", mouth: "grin", hair: "pony", hairColour: "chestnut", hat: "bandana", hatColour: "red", top: "overalls", topColour: "white", bottomColour: "denim", shoes: "moctoes", shoeColour: "tan" }),
  ex("Kai", "m", { build: "swimmer", pose: "behind", angle: "left-up", light: "sunset", skin: "tan", eyeColour: "dark", mouth: "wide", hair: "half-up", hairColour: "black", top: "hawaiian", topColour: "teal", accentColour: "cream", bottom: "boardshorts", bottomColour: "tan", shoes: "flipflops", shoeColour: "teal", jewellery: "pendant" }),
  // forty more
  ex("Lila", "f", { build: "slim", pose: "hold", angle: "right-down", skin: "porcelain", eyes: "dreamy", eyeColour: "sky", face: "blush", hair: "verylong", hairColour: "platinum", top: "sundress", topColour: "powder", accentColour: "white", shoes: "jutewedges", shoeColour: "white", hat: "ribbon", hatColour: "white" }),
  ex("Omar", "m", { build: "athletic", pose: "pockets", angle: "right-more", skin: "brown", eyeColour: "dark", facialHair: "short", hair: "side", hairColour: "black", top: "bomber", topColour: "olive", bottom: "perf", bottomColour: "charcoal", shoes: "chunky", shoeColour: "white" }),
  ex("Hana", "f", { build: "petite", pose: "peace", angle: "left-tilt", skin: "fair", eyes: "starry", eyeColour: "pink", mouth: "open", hair: "twin", hairColour: "pink", hatColour: "white", hat: "bow", top: "sailor", topColour: "white", accentColour: "navy", bottom: "pleated", bottomColour: "navy", shoes: "maryjanes", shoeColour: "black", hairTips: "lavender" }),
  ex("Felix", "m", { build: "slim", pose: "pocket", angle: "left", skin: "light", eyeColour: "green", hair: "quiff", hairColour: "ginger", top: "graphic", topColour: "mustard", bottom: "rolled", bottomColour: "denim", shoes: "hightops", shoeColour: "red" }),
  ex("Zara", "f", { build: "dancer", pose: "hip", angle: "right-up", light: "golden", skin: "deep", eyes: "cat", eyeColour: "amber", mouth: "red", hair: "afro", hairColour: "black", top: "offshoulder", topColour: "mustard", bottom: "longskirt", bottomColour: "teal", shoes: "gladiators", shoeColour: "brown", jewellery: "hoopsnecklace" }),
  ex("Leo", "m", { build: "runner", pose: "walk", angle: "right", skin: "honey", eyeColour: "hazel", mouth: "grin", hair: "curly-top", hairColour: "brown", top: "softhoodie", topColour: "red", bottom: "perf", bottomColour: "grey", shoes: "basketball", shoeColour: "red" }),
  ex("Nia", "f", { build: "curvy", legs: "full", pose: "hips", angle: "left", skin: "ebony", eyes: "sparkle", eyeColour: "dark", mouth: "wide", hair: "puff", hairColour: "black", top: "floral", topColour: "coral", accentColour: "yellow", shoes: "kittenheels", shoeColour: "cream", jewellery: "studs" }),
  ex("Ben", "m", { build: "tall", pose: "crossed", angle: "left", skin: "fair", eyes: "calm", eyeColour: "grey", facialHair: "boxed", hair: "ivy", hairColour: "brown", top: "sweater", topColour: "cream", bottom: "chinos", bottomColour: "navy", shoes: "chelsea", shoeColour: "brown" }),
  ex("Ava", "f", { build: "slim", pose: "back", angle: "right-tilt", skin: "light", eyes: "lashes", eyeColour: "hazel", hair: "waves", hairColour: "honey", top: "crop-cardigan", topColour: "lilac", accentColour: "white", bottom: "skirt", bottomColour: "cream", shoes: "espadrilles", shoeColour: "cream", hat: "bigbow", hatColour: "lilac" }),
  ex("Sam", "m", { build: "young", pose: "wave", angle: "right", skin: "peach", eyeColour: "brown", hair: "messy", hairColour: "black", top: "raglan", topColour: "white", accentColour: "navy", bottom: "shorts", bottomColour: "olive", shoes: "canvas", shoeColour: "white", hat: "backcap", hatColour: "navy" }),
  ex("Iris", "f", { build: "willowy", pose: "pocket", angle: "left-more", skin: "porcelain", eyes: "gentle", eyeColour: "violet", hair: "pixie", hairColour: "lavender", top: "linen", topColour: "white", bottom: "wide", bottomColour: "purple", shoes: "pointflats", shoeColour: "black", jewellery: "pearls", accentColour: "lilac" }),
  ex("Jonah", "m", { build: "wanderer", pose: "pockets", angle: "right-more", light: "forest", skin: "golden", eyeColour: "dark", mouth: "wide", hair: "surfer", hairColour: "darkbrown", top: "flannel", topColour: "forest", accentColour: "white", bottom: "jeans", bottomColour: "denim", shoes: "hiking", shoeColour: "brown" }),
  ex("Maya", "f", { build: "runner", pose: "hip", angle: "front", skin: "bronze", eyes: "doe", eyeColour: "brown", face: "blush", hair: "long-middle", hairColour: "espresso", top: "striped", topColour: "navy", accentColour: "white", bottom: "denimskirt", bottomColour: "red", shoes: "canvas", shoeColour: "navy" }),
  ex("Luca", "m", { build: "lanky", pose: "pocket", angle: "right-more", light: "neon", skin: "light", eyeColour: "brown", hair: "undercut-lines", hairColour: "espresso", top: "collarjacket", topColour: "mustard", accentColour: "navy", bottom: "cargo", bottomColour: "charcoal", shoes: "desert", shoeColour: "tan", jewellery: "hoop" }),
  ex("Elena", "f", { build: "curvy", pose: "hip", angle: "right-tilt", skin: "beige", eyes: "lashes", eyeColour: "green", mouth: "smirk", hair: "deep-waves", hairColour: "espresso", top: "tank", topColour: "white", bottom: "pleated", bottomColour: "teal", shoes: "cowboy", shoeColour: "tan", jewellery: "hoopsnecklace" }),
  ex("Diego", "m", { build: "stocky", pose: "hips", angle: "right", skin: "olive", eyeColour: "brown", mouth: "grin", facialHair: "moustache", hair: "wavy", hairColour: "black", top: "polo", topColour: "coral", bottom: "chinos", bottomColour: "tan", shoes: "boat", shoeColour: "navy" }),
  ex("Chloe", "f", { build: "fighter", pose: "ready", angle: "right", light: "forest", skin: "bronze", eyes: "sparkle", eyeColour: "hazel", face: "strokes", hair: "topknot", hairColour: "espresso", top: "wrapvest", topColour: "rose", accentColour: "cream", bottom: "leggings", bottomColour: "burgundy", shoes: "wraps", shoeColour: "brown", jewellery: "stone" }),
  ex("Ari", "m", { build: "slim", pose: "pocket", angle: "right-down", skin: "honey", eyes: "calm", eyeColour: "hazel", hair: "short-curls", hairColour: "black", glasses: "thick", top: "sweatervest", topColour: "sage", bottom: "chinos", bottomColour: "charcoal", shoes: "tassels", shoeColour: "brown" }),
  ex("Noor", "f", { build: "tall", pose: "hip", angle: "left-up", skin: "brown", eyes: "cat", eyeColour: "dark", mouth: "berry", face: "blush", hair: "layers-blunt", hairColour: "softblack", hairMid: "honey", hairTips: "honey", top: "wrap", topColour: "teal", accentColour: "mustard", shoes: "slingbacks", shoeColour: "mustard", jewellery: "long" }),
  ex("Finn", "m", { build: "young", pose: "walk", angle: "left", skin: "porcelain", eyeColour: "blue", hair: "shaggy", hairColour: "ginger", top: "rugby", topColour: "navy", accentColour: "white", bottom: "chinos", bottomColour: "tan", shoes: "boat", shoeColour: "brown", hat: "beanie", hatColour: "red" }),
  ex("Ruby", "f", { build: "hourglass", pose: "pockets", angle: "right-more", skin: "light", eyes: "cat", eyeColour: "brown", mouth: "red", hair: "bob-sleek", hairColour: "auburn", top: "trench", topColour: "red", bottom: "leggings", bottomColour: "black", shoes: "heeledboots", shoeColour: "black", hat: "beret", hatColour: "black" }),
  ex("Mateo", "m", { build: "warrior", pose: "power", angle: "left-more", light: "sunset", skin: "bronze", eyeColour: "dark", mouth: "wide", facialHair: "full", hair: "topknot", hairColour: "espresso", top: "shawl", topColour: "tan", accentColour: "coral", bottom: "wrapped", bottomColour: "brown", shoes: "wraps", shoeColour: "brown", jewellery: "wraps" }),
  ex("Yuki", "f", { build: "petite", pose: "clasp", angle: "left-down", light: "forest", skin: "porcelain", eyes: "sparkle", eyeColour: "dark", face: "blush", hair: "topknot", hairColour: "black", top: "robe", topColour: "rose", bottom: "wrapped", bottomColour: "cream", shoes: "wooden", shoeColour: "brown", accentColour: "burgundy" }),
  ex("Oscar", "m", { build: "big", pose: "hips", angle: "left", skin: "fair", eyes: "kind", eyeColour: "green", facialHair: "lumberjack", hair: "shoulder", hairColour: "strawberry", top: "plaid", topColour: "teal", bottom: "jeans", bottomColour: "brown", shoes: "workboots", shoeColour: "brown" }),
  ex("Amara", "f", { build: "curvy", legs: "thick", pose: "wave", angle: "right-tilt", skin: "deep", eyes: "doe", eyeColour: "brown", mouth: "wide", hair: "curls-middle", hairColour: "black", top: "dots", topColour: "mustard", accentColour: "white", shoes: "platforms", shoeColour: "coral", jewellery: "studs" }),
  ex("Jude", "m", { build: "muscular", pose: "behind", angle: "left", skin: "ebony", eyeColour: "dark", mouth: "grin", hair: "box-up", hairColour: "black", top: "racer", topColour: "charcoal", bottom: "runshorts", bottomColour: "red", shoes: "runners", shoeColour: "white", accentColour: "white" }),
  ex("Tess", "f", { build: "petite", legs: "soft", pose: "back", angle: "right", light: "golden", skin: "fair", eyes: "lashes", eyeColour: "grey", face: "blush", hair: "braids", hairColour: "honey", top: "pinafore", topColour: "rose", accentColour: "white", shoes: "kneeboots", shoeColour: "brown", hat: "straw", hatColour: "cream" }),
  ex("Rafael", "m", { build: "tall", pose: "pocket", angle: "right-up", skin: "honey", eyeColour: "brown", facialHair: "vandyke", hair: "pomp", hairColour: "brown", top: "linen", topColour: "coral", bottom: "chinos", bottomColour: "cream", shoes: "espadrilles", shoeColour: "tan", accentColour: "cream" }),
  ex("Lucy", "f", { build: "average", pose: "peace", angle: "left-tilt", skin: "light", eyes: "starry", eyeColour: "green", hair: "space-buns", hairColour: "brown", hatColour: "red", top: "tiered", topColour: "red", shoes: "blockheels", shoeColour: "black", hairTips: "copper" }),
  ex("Sven", "m", { build: "warrior", pose: "guard", angle: "right-more", light: "forest", skin: "porcelain", eyes: "calm", eyeColour: "blue", facialHair: "braided", hair: "long-tied", hairColour: "platinum", top: "furcloak", topColour: "grey", bottom: "wrapped", bottomColour: "charcoal", shoes: "snow", shoeColour: "charcoal", accentColour: "chocolate" }),
  ex("Maeve", "f", { build: "rider", pose: "relaxed", angle: "right-tilt", light: "forest", skin: "porcelain", eyes: "doe", eyeColour: "green", hair: "curls", hairColour: "ginger", top: "tunic", topColour: "forest", accentColour: "mustard", bottom: "leggings", bottomColour: "brown", shoes: "wraps", shoeColour: "brown", hat: "crown" }),
  ex("Kofi", "m", { build: "athletic", pose: "walk", angle: "left", skin: "deep", eyeColour: "dark", mouth: "wide", facialHair: "stubble", hair: "fade-curly", hairColour: "black", top: "striped", topColour: "mustard", accentColour: "navy", bottom: "cargo", bottomColour: "navy", shoes: "skate", shoeColour: "mustard" }),
  ex("Isla", "f", { build: "dancer", pose: "cast", angle: "left-up", light: "moon", skin: "fair", eyes: "dreamy", eyeColour: "blue", face: "dots", hair: "long-shaggy", hairColour: "blue", hairTips: "cyan", top: "shawl", topColour: "powder", accentColour: "navy", bottom: "leggings", bottomColour: "charcoal", shoes: "sheepskin", shoeColour: "tan", jewellery: "stonelong" }),
  ex("Tomas", "m", { build: "average", pose: "pocket", angle: "left", skin: "beige", eyes: "kind", eyeColour: "brown", hair: "curtains", hairColour: "chestnut", glasses: "square", top: "overshirt", topColour: "olive", bottom: "chinos", bottomColour: "tan", shoes: "loafers", shoeColour: "brown", accentColour: "cream" }),
  ex("Esme", "f", { build: "skater", pose: "hip", angle: "right-more", light: "neon", skin: "golden", eyes: "cat", eyeColour: "hazel", mouth: "red", face: "seams", hair: "sideshave", hairColour: "black", top: "tech", topColour: "charcoal", accentColour: "hotpink", bottom: "tech", bottomColour: "black", shoes: "platformboots", shoeColour: "black", jewellery: "studs", glasses: "visor", hairTips: "magenta" }),
  ex("Hugo", "m", { build: "lanky", pose: "strap", angle: "left-more", light: "neon", skin: "light", eyeColour: "hazel", hair: "sideshave", hairColour: "mint", top: "techcoat", topColour: "black", accentColour: "turquoise", bottom: "tech", bottomColour: "charcoal", shoes: "techboots", shoeColour: "black", jewellery: "chain", hairTips: "cyan" }),
  ex("Leila", "f", { build: "hourglass", legs: "soft", pose: "hip", angle: "left", skin: "olive", eyes: "lashes", eyeColour: "brown", face: "blush", hair: "pony-low", hairColour: "darkbrown", top: "cami", topColour: "mustard", bottom: "flares", bottomColour: "denim", shoes: "wedges", shoeColour: "tan", jewellery: "drops" }),
  ex("Wes", "m", { build: "big", pose: "pockets", angle: "right-down", light: "sunset", skin: "brown", eyeColour: "brown", mouth: "calm", facialHair: "horseshoe", hair: "receding", hairColour: "espresso", top: "trench", topColour: "tan", bottom: "suit", bottomColour: "brown", shoes: "monks", shoeColour: "black", hat: "fedora", hatColour: "olive" }),
  ex("Cora", "f", { build: "climber", legs: "powerful", pose: "overhead", angle: "right-up", skin: "honey", eyes: "sparkle", eyeColour: "green", face: "blush", hair: "short-curls", hairColour: "chestnut", top: "crop", topColour: "lilac", bottom: "perf", bottomColour: "plum", shoes: "chunky", shoeColour: "white", hat: "headband", hatColour: "mustard" }),
  ex("Arjun", "m", { build: "wanderer", pose: "relaxed", angle: "right", light: "golden", skin: "golden", eyeColour: "dark", mouth: "wide", facialHair: "goatee", hair: "long-shaggy", hairColour: "black", top: "wrapvest", topColour: "teal", accentColour: "cream", bottom: "wrapped", bottomColour: "charcoal", shoes: "sandals", shoeColour: "brown", jewellery: "stone" }),
];

/** The ten townsfolk, by the hero id an adventure may have saved (old animal ids included). */
const TOWNSFOLK: Record<HeroId, number> = { june: 0, theo: 1, priya: 2, marcus: 3, sofia: 4, ezra: 5, mei: 6, hank: 7, rosa: 8, kai: 9 };

/** The look of a townsperson chosen before there were custom looks. */
export function townsfolkLook(id: HeroId): Look {
  return EXAMPLES[TOWNSFOLK[id] ?? 0].look;
}

/** Rook, the kid from the story: a red cap and a sky-blue tee. */
export const ROOK_LOOK = lookOfIds("m", { build: "young", pose: "hips", angle: "right", skin: "light", eyeColour: "brown", mouth: "wide", hair: "messy", hairColour: "brown", hat: "cap", hatColour: "red", top: "tee", topColour: "sky", bottom: "shorts", bottomColour: "tan", shoes: "sneakers", shoeColour: "white" });

/** Gran, who sails: a silver bob, round glasses and yellow oilskins. */
export const GRAN_LOOK = lookOfIds("f", { build: "petite", pose: "hip", angle: "left", skin: "fair", eyes: "gentle", eyeColour: "blue", mouth: "smile", hair: "bob-sleek", hairColour: "silver", glasses: "round", hat: "bucket", hatColour: "mustard", top: "raincoat", topColour: "mustard", bottom: "jeans", bottomColour: "navy", shoes: "ankleboots", shoeColour: "navy" });

/** How a player looks: the look they made, or the townsperson they chose in an older adventure; null before either. */
export function lookOf(p: { look?: Look | null; hero?: string | null } | null | undefined): Look | null {
  if (!p) return null;
  if (p.look) return p.look;
  const id = personId(p.hero ?? null);
  return id ? townsfolkLook(id) : null;
}

/** What's on someone's legs: their trousers or skirt, or the legs of a top that's in one piece with them. */
export const bottomOf = (look: Look): BottomP => (choiceOf(look, "top") as unknown as { p: TopP }).p.legs ?? (choiceOf(look, "bottom") as unknown as { p: BottomP }).p;

/** A random look for a body (the creator's "Surprise me"): mostly no hat, glasses or beard, so it still looks like someone. */
export function randomLook(body: Sex, random: () => number = Math.random): Look {
  const out = { v: 2, body } as Look;
  for (const part of LOOK_PART_IDS) {
    if (part === "body") continue;
    const list = choicesFor(part, body);
    out[part] = list[Math.floor(random() * list.length)].id;
  }
  // a build that goes together, now and then with a shape or two of its own
  const own = shapesOf(out.build);
  for (const part of SHAPE_PARTS) if (random() < 0.75) out[part] = own[part];
  if (random() < 0.6) out.hat = "none";
  if (random() < 0.7) out.glasses = "none";
  if (random() < 0.6) out.facialHair = "none";
  if (random() < 0.5) out.jewellery = "none";
  if (random() < 0.8) out.hairTips = "none";
  if (random() < 0.85) out.hairMid = "none";
  if (random() < 0.7) out.light = "day";
  // (mostly as the pose has it, and never with their face hidden)
  if (random() < 0.6 || out.turn === "away") out.turn = "own";
  return out;
}

/**
 * Who "Surprise me" shows next: someone there is already (an example, or one
 * of the player's own characters), each once before anyone comes round again.
 * The player's own turn up early rather than somewhere among the fifty.
 * `seen` keeps who has been shown (their keys), and `now` is who's there.
 */
export function nextSurprise<T extends { look: Look }>(mine: readonly T[], others: readonly T[], seen: Set<string>, now: Look, random: () => number = Math.random): T {
  const here = lookKey(now);
  const left = (list: readonly T[]) => list.filter((p) => lookKey(p.look) !== here && !seen.has(lookKey(p.look)));
  seen.add(here);
  if (!left(mine).length && !left(others).length) {
    seen.clear();
    seen.add(here);
  }
  const [a, b] = [left(mine), left(others)];
  const list = a.length && (!b.length || random() < 1 / 3) ? a : b;
  const next = list[Math.floor(random() * list.length)] ?? others[0];
  seen.add(lookKey(next.look));
  return next;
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
export type Focus = "any" | "hair" | "face" | "body" | "clothes" | "extras";

export const FOCUS_PARTS: Record<Exclude<Focus, "any">, LookPart[]> = {
  hair: ["hair", "hairColour", "hairMid", "hairBand", "hairTips", "facialHair"],
  face: ["skin", "eyes", "eyeColour", "mouth", "face"],
  body: ["build", ...SHAPE_PARTS, "pose", "turn", "angle", "light"],
  clothes: ["top", "topColour", "accentColour", "bottom", "bottomColour", "shoes", "shoeColour"],
  extras: ["hat", "hatColour", "glasses", "jewellery"],
};

export const FOCUS_NAMES: Record<Focus, string> = { any: "A bit of everything", hair: "Hair", face: "Face", body: "Body shape & pose", clothes: "Clothes", extras: "Hat, glasses & jewellery" };

/** With "any", the areas take turns, round by round. */
const TURNS: Exclude<Focus, "any">[] = ["hair", "clothes", "body", "face", "extras"];

/** The area a round changes. */
export function focusOf(focus: Focus, round: number): Exclude<Focus, "any"> {
  return focus === "any" ? TURNS[(Math.max(1, round) - 1) % TURNS.length] : focus;
}

/** How likely a part outside the round's area is to change too: less each round, as the look settles. */
export function driftOf(round: number): number {
  return Math.max(0.004, 0.02 * Math.pow(0.8, Math.max(1, round) - 1));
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
    // (a new build first: it brings its shapes, and then any shape changed on its own stays changed)
    const change = order.slice(0, n).sort((a, b) => +(b === "build") - +(a === "build"));
    for (const part of change) {
      child[part] = another(part, body, child[part], random);
      if (part === "build") Object.assign(child, shapesOf(child.build));
    }
    for (const part of LOOK_PART_IDS) if (part !== "body" && !area.includes(part) && random() < drift) child[part] = another(part, body, child[part], random);
    // (without a middle colour its place can't be seen, so that's no change)
    if (child.hairMid === "none") child.hairBand = parent.hairBand;
    const look = normalizeLook(child);
    const key = lookKey(look);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(look);
    }
  }
  return out;
}

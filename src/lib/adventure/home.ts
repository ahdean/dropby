/**
 * Inside the village's buildings, a little like The Sims' build and buy mode.
 *
 * Every building stands on a *lot*: a 30 × 24 grid of tiles with the
 * building in it and a yard all round, on four levels: a basement, the
 * ground floor, and a second and third floor. Each tile of each level may
 * have a floor (the ground floor always has ground: lawn, paths, floors…;
 * the basement has earth until a floor is dug out; upper floors are open
 * air until a floor is laid, over rooms below). Walls stand on the lines
 * between tiles, so they join up into rooms, in ten styles and two dozen
 * colours (a timber a piece); the room tool lays a floor and walls all
 * round at once. Walls can have mouldings (skirting boards, chair rails,
 * picture rails, crown mouldings, wainscoting), drawn on the room side, and
 * walls and floors can have patterns the players design themselves at a
 * workbench (CustomStyle: kept for the whole village, an 8 × 8 pattern in
 * three colours). Doors, archways and windows go through walls; pictures,
 * shelves and lights hang on one side of a wall. Furniture and garden
 * things stand on tiles, rugs under them; most can be turned and come in
 * any colour. Stairs lead up a level.
 *
 * Some things only look nice (cheap); furniture makes a home comfier, and a
 * home with what a home needs (somewhere to sleep, to cook, to wash…) is
 * comfier still; comfy homes bring more XP. Exercise things train an
 * attribute once every few hours, and each kind of building has its own
 * improvements. Heroes can walk round a lot (findPath), through doors and up
 * stairs.
 *
 * A lot is only stored once someone changes it; until then it's the
 * building's starting layout (defaultLot). Stored, each level's floors,
 * walls and mouldings are run-length coded strings (see openLot).
 *
 * Adding something: add it to ITEMS (and its model in components/adventure/lot/models.ts).
 */
import type { AttributeId } from "./attributes";
import type { BuildingId, Cost, Resource } from "./town";

export const LOT_W = 30;
export const LOT_H = 24;
export const LOT_TILES = LOT_W * LOT_H;
/** The levels, bottom up: 0 the basement, 1 the ground floor, 2 and 3 upstairs. */
export const LEVELS = ["Basement", "Ground floor", "Second floor", "Third floor"] as const;
export const GROUND = 1;
/** Wall lines: across (along the top of each tile, and the bottom row's bottom) and down (along the left of each tile, and the last column's right). */
export const H_EDGES = LOT_W * (LOT_H + 1);
export const V_EDGES = (LOT_W + 1) * LOT_H;
export const EDGES = H_EDGES + V_EDGES;
/** The most things one lot can hold. */
export const MAX_ITEMS = 300;
/** What a new piece of wall costs (taking walls away gives nothing back). */
export const WALL_COST: Cost = { timber: 1 };
/** Each piece of exercise equipment can be used by each player once in this many hours. */
export const WORKOUT_HOURS = 3;
/** Extra comfort for each thing a home has that a home needs. */
export const NEED_COMFORT = 4;

// --- Colours ---------------------------------------------------------------------------

export const COLORS: readonly { name: string; hex: string }[] = [
  { name: "Cream", hex: "#f3e6c8" },
  { name: "White", hex: "#f8f6f0" },
  { name: "Sand", hex: "#e2c98e" },
  { name: "Peach", hex: "#f2b48a" },
  { name: "Pink", hex: "#f2a8c0" },
  { name: "Red", hex: "#c9453b" },
  { name: "Orange", hex: "#e8823a" },
  { name: "Yellow", hex: "#f2c94c" },
  { name: "Mint", hex: "#a8dcb8" },
  { name: "Green", hex: "#5c9a4a" },
  { name: "Teal", hex: "#3a9a8a" },
  { name: "Sky", hex: "#8cc6f2" },
  { name: "Blue", hex: "#4a78c2" },
  { name: "Lavender", hex: "#b8a8e0" },
  { name: "Purple", hex: "#7a4a9e" },
  { name: "Grey", hex: "#9a9aa2" },
  { name: "Brown", hex: "#a8743f" },
  { name: "Dark wood", hex: "#6a4428" },
  { name: "Charcoal", hex: "#3e3e48" },
  { name: "Black", hex: "#22222a" },
  { name: "Navy", hex: "#2a3a6a" },
  { name: "Olive", hex: "#8a9a4a" },
  { name: "Maroon", hex: "#7a2a2a" },
  { name: "Gold", hex: "#c9a24a" },
];
const CODES = "0123456789abcdefghijklmn";
export const colorCode = (i: number) => CODES[i] ?? "0";
export const colorIndex = (ch: string) => Math.max(0, CODES.indexOf(ch));
export const isColor = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < COLORS.length;

// --- Ground and walls ------------------------------------------------------------------

export type GroundId = "grass" | "meadow" | "gravel" | "paving" | "soil" | "sand" | "water" | "deck" | "planks" | "parquet" | "tiles" | "checks" | "carpet" | "stone" | "marble" | "terrazzo" | "custom";

/** Ground: `tint` (a colour) for those that can be any colour. */
export const GROUNDS: Record<GroundId, { name: string; code: string; outdoor: boolean; tint?: number }> = {
  grass: { name: "Lawn", code: "g", outdoor: true },
  meadow: { name: "Wildflowers", code: "m", outdoor: true },
  gravel: { name: "Gravel path", code: "v", outdoor: true },
  paving: { name: "Paving", code: "p", outdoor: true },
  soil: { name: "Soil", code: "s", outdoor: true },
  sand: { name: "Sand", code: "d", outdoor: true },
  water: { name: "Pond water", code: "w", outdoor: true },
  deck: { name: "Decking", code: "k", outdoor: true },
  planks: { name: "Floorboards", code: "P", outdoor: false, tint: 16 },
  parquet: { name: "Parquet", code: "Q", outdoor: false, tint: 16 },
  tiles: { name: "Tiles", code: "T", outdoor: false, tint: 0 },
  checks: { name: "Checks", code: "C", outdoor: false, tint: 19 },
  carpet: { name: "Carpet", code: "R", outdoor: false, tint: 12 },
  stone: { name: "Flagstones", code: "S", outdoor: false, tint: 15 },
  marble: { name: "Marble", code: "M", outdoor: false, tint: 1 },
  terrazzo: { name: "Terrazzo", code: "Z", outdoor: false, tint: 3 },
  /** One of the village's own patterns (made at a workbench): its "colour" says which. */
  custom: { name: "Your own", code: "U", outdoor: false },
};
const GROUND_BY_CODE = Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [g.code, id as GroundId]));

export type WallId = "plain" | "stripes" | "dots" | "flowers" | "panels" | "brick" | "stone" | "logs" | "fence" | "hedge" | "custom";

export const WALLS: Record<WallId, { name: string; code: string; tint?: number }> = {
  plain: { name: "Plaster", code: "a", tint: 0 },
  stripes: { name: "Stripes", code: "b", tint: 8 },
  dots: { name: "Dots", code: "c", tint: 11 },
  flowers: { name: "Flowers", code: "d", tint: 4 },
  panels: { name: "Wood panels", code: "e", tint: 16 },
  brick: { name: "Brick", code: "f", tint: 5 },
  stone: { name: "Stone", code: "g", tint: 15 },
  logs: { name: "Logs", code: "h", tint: 17 },
  fence: { name: "Picket fence", code: "i", tint: 1 },
  hedge: { name: "Hedge", code: "j" },
  /** One of the village's own patterns (made at a workbench): its "colour" says which. */
  custom: { name: "Your own", code: "X" },
};
const WALL_BY_CODE = Object.fromEntries(Object.entries(WALLS).map(([id, w]) => [w.code, id as WallId]));

export const isGroundId = (v: unknown): v is GroundId => typeof v === "string" && v in GROUNDS;
export const isWallId = (v: unknown): v is WallId => typeof v === "string" && v in WALLS;

/** Two characters per tile: the kind and the colour. */
export const groundCode = (id: GroundId, color: number) => GROUNDS[id].code + colorCode(color);
export const wallCode = (id: WallId, color: number) => WALLS[id].code + colorCode(color);
/** Is a two-character tile code a valid ground (or wall)? */
export const validGround = (code: string) => code.length === 2 && code[0] in GROUND_BY_CODE && CODES.includes(code[1]);
export const validWall = (code: string) => code.length === 2 && code[0] in WALL_BY_CODE && CODES.includes(code[1]);
/** The built-in kinds (not "Your own"), for pickers. */
export const GROUND_IDS = (Object.keys(GROUNDS) as GroundId[]).filter((id) => id !== "custom");
export const WALL_IDS = (Object.keys(WALLS) as WallId[]).filter((id) => id !== "custom");

// --- Mouldings ---------------------------------------------------------------------------

/** What a moulding style is made of, top to bottom of the wall. */
export type TrimPart = "crown" | "picture" | "chair" | "panels" | "skirting";
export type TrimId = "skirting" | "crown" | "both" | "chair" | "picture" | "full" | "wainscot";

export const TRIMS: Record<TrimId, { name: string; code: string; parts: TrimPart[] }> = {
  skirting: { name: "Skirting board", code: "a", parts: ["skirting"] },
  crown: { name: "Crown moulding", code: "b", parts: ["crown"] },
  both: { name: "Skirting & crown", code: "c", parts: ["crown", "skirting"] },
  chair: { name: "Chair rail", code: "d", parts: ["chair", "skirting"] },
  picture: { name: "Picture rail", code: "e", parts: ["crown", "picture", "skirting"] },
  full: { name: "Full trim", code: "f", parts: ["crown", "chair", "skirting"] },
  wainscot: { name: "Wainscoting", code: "g", parts: ["crown", "chair", "panels", "skirting"] },
};
const TRIM_BY_CODE = Object.fromEntries(Object.entries(TRIMS).map(([id, t]) => [t.code, id as TrimId]));
/** What a new piece of moulding costs (on a wall line; changing its style or colour is free). */
export const TRIM_COST: Cost = { timber: 1 };
export const isTrimId = (v: unknown): v is TrimId => typeof v === "string" && v in TRIMS;
export const trimCode = (id: TrimId, color: number) => TRIMS[id].code + colorCode(color);
export const validTrim = (code: string) => code.length === 2 && code[0] in TRIM_BY_CODE && CODES.includes(code[1]);
export const trimOf = (code: string): { id: TrimId; color: number } => ({ id: TRIM_BY_CODE[code[0]] ?? "skirting", color: colorIndex(code[1] ?? "0") });
/** Mouldings go on walls (not on fences or hedges). */
const takesTrim = (wall: string) => Boolean(wall) && wallOf(wall).id !== "fence" && wallOf(wall).id !== "hedge";

// --- Patterns of your own (made at a workbench) --------------------------------------------

/** A wall or floor pattern a player designed: 8 × 8 dots, each one of three colours. */
export interface CustomStyle {
  kind: "wall" | "floor";
  name: string;
  /** Three colours (indexes into COLORS). */
  colors: [number, number, number];
  /** 64 characters, row by row from the top left: "0", "1" or "2" (which colour). */
  cells: string;
}
/** The most patterns a village can keep (one for each "colour" character). */
export const MAX_STYLES = COLORS.length;
/** What making a new pattern at the workbench costs. */
export const STYLE_COST: Cost = { timber: 3, crystal: 1 };
export const STYLE_SIZE = 8;

/** A pattern made sound (null if it can't be). */
export function cleanStyle(raw: unknown): CustomStyle | null {
  const r = raw as Partial<CustomStyle> | null;
  if (!r || typeof r !== "object" || (r.kind !== "wall" && r.kind !== "floor")) return null;
  const name = typeof r.name === "string" ? r.name.replace(/\s+/g, " ").trim().slice(0, 24) : "";
  if (!name) return null;
  if (!Array.isArray(r.colors) || r.colors.length !== 3 || !r.colors.every(isColor)) return null;
  if (typeof r.cells !== "string" || !new RegExp(`^[012]{${STYLE_SIZE * STYLE_SIZE}}$`).test(r.cells)) return null;
  return { kind: r.kind, name, colors: [r.colors[0], r.colors[1], r.colors[2]], cells: r.cells };
}

/** Patterns to start from at the workbench (each row is 8 dots: 0, 1 or 2). */
export const STYLE_STARTS: { name: string; cells: string }[] = [
  { name: "Plain", cells: "0".repeat(64) },
  { name: "Stripes", cells: "00110011".repeat(8) },
  { name: "Checks", cells: ["00001111", "00001111", "00001111", "00001111", "11110000", "11110000", "11110000", "11110000"].join("") },
  { name: "Diamonds", cells: ["00011000", "00122100", "01200210", "12000021", "12000021", "01200210", "00122100", "00011000"].join("") },
  { name: "Herringbone", cells: ["11000110", "01100011", "00110001", "10011000", "11000110", "01100011", "00110001", "10011000"].join("") },
  { name: "Bricks", cells: ["22222222", "00010000", "00010000", "22222222", "00000001", "00000001", "22222222", "00010000"].join("") },
  { name: "Polka dots", cells: ["00000000", "01100000", "01100000", "00000000", "00000110", "00000110", "00000000", "00000000"].join("") },
  { name: "Zigzag", cells: ["10000001", "01000010", "00100100", "00011000", "10000001", "01000010", "00100100", "00011000"].join("") },
  { name: "Plaid", cells: ["01020010", "11121111", "01020010", "22222222", "01020010", "01020010", "11121111", "01020010"].join("") },
  { name: "Flowers", cells: ["00000000", "00100000", "01210000", "00100000", "00000100", "00001210", "00000100", "00000000"].join("") },
];

// --- Things to put in -----------------------------------------------------------------

export type Category = "build" | "living" | "kitchen" | "bath" | "bedroom" | "lights" | "decor" | "wall" | "kids" | "exercise" | "garden" | "improve";

export const CATEGORIES: { id: Category; name: string; emoji: string }[] = [
  { id: "build", name: "Doors & stairs", emoji: "🚪" },
  { id: "living", name: "Living", emoji: "🛋️" },
  { id: "kitchen", name: "Kitchen", emoji: "🍳" },
  { id: "bath", name: "Bathroom", emoji: "🛁" },
  { id: "bedroom", name: "Bedroom", emoji: "🛏️" },
  { id: "lights", name: "Lights", emoji: "💡" },
  { id: "decor", name: "Decor", emoji: "🪴" },
  { id: "wall", name: "On walls", emoji: "🖼️" },
  { id: "kids", name: "Kids", emoji: "🧸" },
  { id: "exercise", name: "Exercise", emoji: "💪" },
  { id: "garden", name: "Garden", emoji: "🌳" },
  { id: "improve", name: "Improvements", emoji: "⚙️" },
];

export type Layer = "floor" | "rug" | "wall";

/** What an improvement does for its building (each counts up to its `max`). */
export interface Effect {
  /** The storehouse keeps this much more of each resource. */
  storage?: number;
  /** The fields make this fraction more of a resource. */
  boost?: Partial<Record<Resource, number>>;
  /** This fraction more XP from everything. */
  xp?: number;
  /** This fraction more coins from everything. */
  coins?: number;
  /** Training of this attribute counts this fraction more. */
  trains?: AttributeId;
  by?: number;
}

/** Tags say what a home needs that a thing provides (see NEEDS). */
export type Tag = "bed" | "stove" | "fridge" | "counter" | "sink" | "toilet" | "basin" | "bath" | "table" | "chair" | "seat" | "fun" | "light" | "nature";

export interface ItemDef {
  name: string;
  cat: Category;
  w: number;
  h: number;
  layer: Layer;
  cost: Cost;
  /** Comfort it adds to a home (0 = it's just for looks). */
  comfort: number;
  tags?: Tag[];
  /** It comes in any colour; this is the colour it starts in. */
  tint?: number;
  /** Using it trains an attribute (points: a hundred make one). */
  workout?: { attribute: AttributeId; points: number; verb: string };
  /** An improvement for one kind of building. */
  improve?: { building: BuildingId; max: number; effect: Effect; blurb: string };
  /** A door, archway or window: it goes through the wall (both sides), and doors and archways can be walked through. */
  through?: "door" | "window";
  /** Stairs up to the next floor. */
  stairs?: boolean;
}

type Extra = Partial<Omit<ItemDef, "name" | "cat" | "w" | "h" | "cost">>;
const floor = (name: string, cat: Category, w: number, h: number, cost: Cost, extra: Extra = {}): ItemDef => ({ name, cat, w, h, layer: "floor", cost, comfort: 0, ...extra });
const rug = (name: string, cat: Category, w: number, h: number, cost: Cost, extra: Extra = {}): ItemDef => ({ name, cat, w, h, layer: "rug", cost, comfort: 0, ...extra });
const onWall = (name: string, cat: Category, w: number, cost: Cost, extra: Extra = {}): ItemDef => ({ name, cat, w, h: 1, layer: "wall", cost, comfort: 0, ...extra });
const gym = (attribute: AttributeId, points: number, verb: string) => ({ workout: { attribute, points, verb } });
const better = (building: BuildingId, max: number, effect: Effect, blurb: string) => ({ improve: { building, max, effect, blurb } });

export const ITEMS = {
  // Living
  sofa: floor("Sofa", "living", 3, 1, { timber: 8, wool: 8 }, { comfort: 4, tags: ["seat"], tint: 5 }),
  loveseat: floor("Loveseat", "living", 2, 1, { timber: 5, wool: 5 }, { comfort: 3, tags: ["seat"], tint: 12 }),
  armchair: floor("Armchair", "living", 1, 1, { timber: 3, wool: 3 }, { comfort: 2, tags: ["seat"], tint: 9 }),
  beanbag: floor("Beanbag", "living", 1, 1, { wool: 4 }, { comfort: 2, tags: ["seat"], tint: 6 }),
  coffeeTable: floor("Coffee table", "living", 2, 1, { timber: 4 }, { comfort: 1, tint: 16 }),
  sideTable: floor("Side table", "living", 1, 1, { timber: 2 }, { comfort: 1, tint: 16 }),
  tv: floor("TV", "living", 2, 1, { timber: 4, crystal: 4 }, { comfort: 3, tags: ["fun"] }),
  arcade: floor("Arcade machine", "living", 1, 1, { timber: 4, crystal: 5 }, { comfort: 3, tags: ["fun"], tint: 5 }),
  bookshelf: floor("Bookshelf", "living", 2, 1, { timber: 6 }, { comfort: 2, tags: ["fun"], tint: 17 }),
  piano: floor("Piano", "living", 2, 1, { timber: 15, crystal: 5 }, { comfort: 3, tags: ["fun"], ...gym("inventive", 30, "played the piano") }),
  recordPlayer: floor("Record player", "living", 1, 1, { timber: 3, crystal: 2 }, { comfort: 2, tags: ["fun"] }),
  fireplace: floor("Fireplace", "living", 2, 1, { timber: 6, crystal: 6 }, { comfort: 4, tint: 15 }),
  aquarium: floor("Aquarium", "living", 2, 1, { crystal: 6, honey: 2 }, { comfort: 2, tags: ["fun"] }),

  // Kitchen
  counter: floor("Counter", "kitchen", 1, 1, { timber: 3 }, { comfort: 1, tags: ["counter"], tint: 1 }),
  island: floor("Kitchen island", "kitchen", 2, 1, { timber: 6 }, { comfort: 1, tags: ["counter"], tint: 11 }),
  sink: floor("Kitchen sink", "kitchen", 1, 1, { timber: 3, crystal: 2 }, { comfort: 1, tags: ["sink"], tint: 1 }),
  stove: floor("Stove", "kitchen", 1, 1, { timber: 4, crystal: 3 }, { comfort: 2, tags: ["stove"] }),
  oven: floor("Oven", "kitchen", 1, 1, { timber: 4, crystal: 4 }, { comfort: 1, tags: ["stove"], tint: 18 }),
  fridge: floor("Icebox", "kitchen", 1, 1, { timber: 4, crystal: 3 }, { comfort: 2, tags: ["fridge"], tint: 1 }),
  dishwasher: floor("Dishwasher", "kitchen", 1, 1, { timber: 3, crystal: 3 }, { comfort: 1 }),
  coffeeMaker: floor("Coffee maker", "kitchen", 1, 1, { crystal: 2 }, { comfort: 1, tint: 5 }),
  table: floor("Dining table", "kitchen", 2, 2, { timber: 6 }, { comfort: 2, tags: ["table"], tint: 16 }),
  roundTable: floor("Round table", "kitchen", 1, 1, { timber: 3 }, { comfort: 1, tags: ["table"], tint: 1 }),
  chair: floor("Chair", "kitchen", 1, 1, { timber: 2 }, { comfort: 1, tags: ["chair"], tint: 16 }),
  stool: floor("Stool", "kitchen", 1, 1, { timber: 1 }, { comfort: 1, tags: ["chair"], tint: 5 }),
  pantry: floor("Pantry", "kitchen", 1, 1, { timber: 4 }, { comfort: 1, tint: 16 }),
  fruitBowl: floor("Fruit bowl", "kitchen", 1, 1, { honey: 1 }),

  // Bathroom
  toilet: floor("Toilet", "bath", 1, 1, { timber: 2, crystal: 3 }, { comfort: 1, tags: ["toilet"] }),
  basin: floor("Basin", "bath", 1, 1, { timber: 2, crystal: 2 }, { comfort: 1, tags: ["basin"] }),
  bath: floor("Bathtub", "bath", 2, 1, { timber: 5, crystal: 5 }, { comfort: 4, tags: ["bath"], tint: 1 }),
  shower: floor("Shower", "bath", 1, 1, { timber: 3, crystal: 4 }, { comfort: 3, tags: ["bath"] }),
  washer: floor("Washing machine", "bath", 1, 1, { timber: 3, crystal: 4 }, { comfort: 1 }),
  laundry: floor("Laundry basket", "bath", 1, 1, { wool: 1 }, { tint: 2 }),
  bathMat: rug("Bath mat", "bath", 1, 1, { wool: 1 }, { tint: 11 }),
  mirror: onWall("Mirror", "bath", 1, { crystal: 1 }),
  towels: onWall("Towel rail", "bath", 1, { wool: 1 }, { tint: 4 }),

  // Bedroom
  bed: floor("Double bed", "bedroom", 2, 3, { timber: 8, wool: 8 }, { comfort: 5, tags: ["bed"], tint: 12 }),
  singleBed: floor("Single bed", "bedroom", 1, 2, { timber: 4, wool: 4 }, { comfort: 3, tags: ["bed"], tint: 9 }),
  bunkBed: floor("Bunk bed", "bedroom", 1, 2, { timber: 8, wool: 6 }, { comfort: 4, tags: ["bed"], tint: 5 }),
  wardrobe: floor("Wardrobe", "bedroom", 2, 1, { timber: 6 }, { comfort: 2, tint: 16 }),
  dresser: floor("Dresser", "bedroom", 1, 1, { timber: 3 }, { comfort: 1, tint: 16 }),
  nightstand: floor("Nightstand", "bedroom", 1, 1, { timber: 2 }, { comfort: 1, tint: 16 }),
  desk: floor("Desk", "bedroom", 2, 1, { timber: 4 }, { comfort: 1, tint: 16 }),
  officeChair: floor("Desk chair", "bedroom", 1, 1, { timber: 2, crystal: 1 }, { comfort: 1, tags: ["chair"], tint: 18 }),
  vanity: floor("Dressing table", "bedroom", 1, 1, { timber: 3, crystal: 2 }, { comfort: 1, tint: 4 }),

  // Lights
  lamp: floor("Floor lamp", "lights", 1, 1, { honey: 2, crystal: 1 }, { comfort: 1, tags: ["light"], tint: 7 }),
  tableLamp: floor("Table lamp", "lights", 1, 1, { honey: 1, crystal: 1 }, { comfort: 1, tags: ["light"], tint: 13 }),
  candles: floor("Candles", "lights", 1, 1, { honey: 1 }, { tags: ["light"] }),
  lantern: floor("Lantern", "lights", 1, 1, { honey: 1, crystal: 1 }, { tags: ["light"] }),
  lampPost: floor("Lamp post", "lights", 1, 1, { timber: 2, crystal: 2 }, { tags: ["light"], tint: 19 }),
  sconce: onWall("Wall light", "lights", 1, { crystal: 1 }, { tags: ["light"], tint: 23 }),
  fairyLights: onWall("Fairy lights", "lights", 2, { crystal: 2 }, { tags: ["light"] }),

  // Decor: just for looks
  plant: floor("Plant", "decor", 1, 1, { honey: 1 }, { tint: 6 }),
  bigPlant: floor("Big plant", "decor", 1, 1, { honey: 2 }, { tint: 1 }),
  vase: floor("Flower vase", "decor", 1, 1, { honey: 1 }, { tint: 4 }),
  rug: rug("Rug", "decor", 3, 2, { wool: 3 }, { tint: 5 }),
  roundRug: rug("Round rug", "decor", 2, 2, { wool: 2 }, { tint: 7 }),
  runner: rug("Runner", "decor", 1, 3, { wool: 2 }, { tint: 12 }),
  cushions: floor("Floor cushions", "decor", 1, 1, { wool: 1 }, { tint: 13 }),
  globe: floor("Globe", "decor", 1, 1, { crystal: 1 }),
  statue: floor("Statue", "decor", 1, 1, { crystal: 3 }),
  petBed: floor("Pet bed with cat", "decor", 1, 1, { wool: 2 }, { tint: 5 }),
  fishBowl: floor("Fish bowl", "decor", 1, 1, { crystal: 1 }),
  coatStand: floor("Coat stand", "decor", 1, 1, { timber: 1 }, { tint: 17 }),
  chest: floor("Chest", "decor", 1, 1, { timber: 2 }, { tint: 16 }),
  bookStack: floor("Pile of books", "decor", 1, 1, { timber: 1 }, { tint: 12 }),
  umbrellaStand: floor("Umbrella stand", "decor", 1, 1, { timber: 1 }, { tint: 5 }),
  yarnBasket: floor("Basket of yarn", "decor", 1, 1, { wool: 1 }, { tint: 4 }),
  floorMirror: floor("Floor mirror", "decor", 1, 1, { crystal: 1, timber: 1 }, { tint: 23 }),

  // On walls
  window: onWall("Window", "build", 1, { timber: 1, crystal: 1 }, { tint: 1, through: "window" }),
  wideWindow: onWall("Wide window", "build", 2, { timber: 2, crystal: 2 }, { tint: 1, through: "window" }),
  curtains: onWall("Window with curtains", "build", 1, { wool: 1, crystal: 1 }, { tint: 5, through: "window" }),
  door: onWall("Door", "build", 1, { timber: 2 }, { tint: 16, through: "door" }),
  glassDoor: onWall("Glass door", "build", 1, { timber: 2, crystal: 2 }, { tint: 1, through: "door" }),
  archway: onWall("Archway", "build", 1, { timber: 1 }, { through: "door" }),
  stairs: floor("Stairs", "build", 1, 3, { timber: 6 }, { tint: 16, stairs: true }),
  spiralStairs: floor("Spiral stairs", "build", 2, 2, { timber: 6, crystal: 4 }, { tint: 18, stairs: true }),
  painting: onWall("Painting", "wall", 1, { coins: 2 }),
  poster: onWall("Poster", "wall", 1, { coins: 1 }, { tint: 7 }),
  photos: onWall("Photos", "wall", 1, { coins: 1 }),
  clock: onWall("Clock", "wall", 1, { timber: 1, coins: 1 }),
  shelf: onWall("Wall shelf", "wall", 2, { timber: 1 }, { tint: 16 }),
  hangingPlant: onWall("Hanging plant", "wall", 1, { honey: 1 }),
  tapestry: onWall("Tapestry", "wall", 1, { wool: 2 }, { tint: 14 }),

  // Kids
  toybox: floor("Toy box", "kids", 1, 1, { timber: 2, wool: 1 }, { comfort: 1, tags: ["fun"], tint: 5 }),
  rockingHorse: floor("Rocking horse", "kids", 1, 1, { timber: 3 }, { comfort: 1, tags: ["fun"], tint: 16 }),
  dollhouse: floor("Dollhouse", "kids", 1, 1, { timber: 3 }, { comfort: 1, tags: ["fun"], tint: 4 }),
  easel: floor("Easel", "kids", 1, 1, { timber: 2, honey: 1 }, { comfort: 1, tags: ["fun"] }),
  crib: floor("Cot", "kids", 1, 1, { timber: 3, wool: 2 }, { comfort: 1, tint: 1 }),
  teddy: floor("Teddy bear", "kids", 1, 1, { wool: 1 }, { tint: 16 }),
  playMat: rug("Play mat", "kids", 2, 2, { wool: 2 }, { tint: 8 }),

  // Exercise: use them to train
  dumbbells: floor("Dumbbells", "exercise", 1, 1, { timber: 2, crystal: 2 }, gym("strong", 20, "lifted dumbbells")),
  weightBench: floor("Weight bench", "exercise", 2, 1, { timber: 8, crystal: 6 }, gym("strong", 45, "pressed weights")),
  jumpRope: floor("Skipping rope", "exercise", 1, 1, { wool: 2 }, { tint: 5, ...gym("fast", 20, "skipped rope") }),
  treadmill: floor("Treadmill", "exercise", 1, 2, { timber: 6, crystal: 8 }, gym("fast", 45, "ran on the treadmill")),
  bike: floor("Exercise bike", "exercise", 1, 1, { timber: 5, crystal: 5 }, { tint: 5, ...gym("hardWorking", 35, "pedalled the exercise bike") }),
  rower: floor("Rowing machine", "exercise", 2, 1, { timber: 8, crystal: 6 }, gym("hardWorking", 45, "rowed")),
  punchingBag: floor("Punching bag", "exercise", 1, 1, { timber: 3, wool: 6 }, { tint: 5, ...gym("resilient", 40, "boxed the punching bag") }),
  yogaMat: rug("Yoga mat", "exercise", 1, 2, { wool: 2 }, { tint: 10, ...gym("resilient", 20, "did yoga") }),
  climbingWall: onWall("Climbing wall", "exercise", 2, { timber: 6, crystal: 4 }, gym("fearless", 45, "climbed the climbing wall")),
  balanceBeam: floor("Balance beam", "exercise", 3, 1, { timber: 4 }, gym("fearless", 25, "walked the balance beam")),
  trampoline: floor("Trampoline", "exercise", 2, 2, { timber: 4, wool: 6 }, { tint: 12, ...gym("fast", 30, "bounced on the trampoline") }),
  chessTable: floor("Chess table", "exercise", 1, 1, { timber: 4, crystal: 2 }, gym("clever", 35, "played chess")),
  readingChair: floor("Reading chair", "exercise", 1, 1, { timber: 4, wool: 4 }, { comfort: 2, tags: ["seat"], tint: 22, ...gym("clever", 25, "read a good book") }),
  workbench: floor("Workbench", "exercise", 2, 1, { timber: 8, crystal: 2 }, gym("inventive", 40, "tinkered at the workbench")),

  // Garden
  tree: floor("Oak tree", "garden", 2, 2, { honey: 2 }, { tags: ["nature"] }),
  pineTree: floor("Pine tree", "garden", 1, 1, { honey: 1 }, { tags: ["nature"] }),
  appleTree: floor("Apple tree", "garden", 2, 2, { honey: 3 }, { tags: ["nature"] }),
  bush: floor("Bush", "garden", 1, 1, { honey: 1 }, { tags: ["nature"] }),
  flowerBed: floor("Flower bed", "garden", 2, 1, { honey: 1 }, { tags: ["nature"], tint: 5 }),
  flowers: floor("Flowers", "garden", 1, 1, { honey: 1 }, { tags: ["nature"], tint: 7 }),
  veggies: floor("Vegetable patch", "garden", 2, 2, { honey: 2 }, { tags: ["nature"] }),
  rock: floor("Rock", "garden", 1, 1, {}),
  logPile: floor("Log pile", "garden", 1, 1, { timber: 2 }),
  bench: floor("Garden bench", "garden", 2, 1, { timber: 2 }, { comfort: 1, tags: ["seat"], tint: 16 }),
  picnicTable: floor("Picnic table", "garden", 2, 2, { timber: 4 }, { comfort: 1, tags: ["table", "chair"], tint: 16 }),
  hammock: floor("Hammock", "garden", 2, 1, { timber: 2, wool: 3 }, { comfort: 2, tags: ["seat"], tint: 6 }),
  grill: floor("Barbecue", "garden", 1, 1, { timber: 2, crystal: 2 }, { comfort: 1 }),
  swing: floor("Swing set", "garden", 2, 1, { timber: 4 }, { comfort: 1, tags: ["fun"], tint: 5 }),
  slide: floor("Slide", "garden", 1, 2, { timber: 3 }, { comfort: 1, tags: ["fun"], tint: 7 }),
  sandbox: floor("Sandpit", "garden", 2, 2, { timber: 2 }, { comfort: 1, tags: ["fun"] }),
  fountain: floor("Fountain", "garden", 2, 2, { crystal: 4 }),
  birdbath: floor("Birdbath", "garden", 1, 1, { crystal: 1 }),
  gnome: floor("Garden gnome", "garden", 1, 1, { coins: 1 }, { tint: 5 }),
  mailbox: floor("Mailbox", "garden", 1, 1, { timber: 1 }, { tint: 12 }),
  doghouse: floor("Dog house", "garden", 1, 1, { timber: 3 }, { tint: 5 }),
  scarecrow: floor("Scarecrow", "garden", 1, 1, { timber: 1, wool: 1 }),
  hive: floor("Beehive box", "garden", 1, 1, { timber: 2 }, { tint: 7 }),
  pumpkins: floor("Pumpkins", "garden", 1, 1, { honey: 1 }),
  birdhouse: floor("Bird house", "garden", 1, 1, { timber: 1 }, { tint: 9 }),

  // Improvements: one kind of building each
  shelves: floor("Tall shelves", "improve", 2, 1, { timber: 20, wool: 5 }, better("warehouse", 4, { storage: 75 }, "The storehouse keeps 75 more of everything.")),
  sawBench: floor("Saw bench", "improve", 2, 1, { coins: 5, timber: 20, crystal: 6 }, better("sawmill", 3, { boost: { timber: 0.1 } }, "Groves give a tenth more timber.")),
  spinningWheel: floor("Spinning wheel", "improve", 1, 1, { coins: 5, timber: 15, honey: 8 }, better("weaver", 3, { boost: { wool: 0.1 } }, "Pastures give a tenth more wool.")),
  hiveFrames: floor("Hive frames", "improve", 1, 1, { coins: 5, timber: 15, wool: 8 }, better("apiary", 3, { boost: { honey: 0.1 } }, "Beehives give a tenth more honey.")),
  polisher: floor("Polishing wheel", "improve", 1, 1, { coins: 8, timber: 20, honey: 10 }, better("gemcutter", 3, { boost: { crystal: 0.1 } }, "The cave gives a tenth more crystals.")),
  featherBed: floor("Feather bed", "improve", 2, 2, { coins: 5, timber: 10, wool: 25 }, better("cottage", 3, { xp: 0.02 }, "2% more XP from everything.")),
  pulley: floor("Bucket and pulley", "improve", 1, 1, { coins: 5, timber: 12, crystal: 4 }, better("well", 3, { trains: "resilient", by: 0.1 }, "Resilient trains a tenth faster.")),
  pottingBench: floor("Potting bench", "improve", 2, 1, { coins: 5, timber: 12, honey: 12 }, better("garden", 3, { trains: "compassion", by: 0.1 }, "Compassion trains a tenth faster.")),
  studyDesk: floor("Study desk", "improve", 2, 1, { coins: 8, timber: 15, crystal: 6 }, better("library", 3, { trains: "clever", by: 0.1 }, "Clever trains a tenth faster.")),
  telescope: floor("Telescope", "improve", 1, 1, { coins: 8, timber: 10, crystal: 10 }, better("library", 3, { trains: "inventive", by: 0.1 }, "Inventive trains a tenth faster.")),
  hurdles: floor("Hurdles", "improve", 2, 1, { coins: 5, timber: 15, wool: 5 }, better("yard", 3, { trains: "fast", by: 0.1 }, "Fast trains a tenth faster.")),
  dummy: floor("Training dummy", "improve", 1, 1, { coins: 5, timber: 10, wool: 10 }, better("yard", 3, { trains: "hardWorking", by: 0.1 }, "Hard-working trains a tenth faster.")),
  anvil: floor("Anvil", "improve", 1, 1, { coins: 8, timber: 10, crystal: 10 }, better("forge", 3, { trains: "strong", by: 0.1 }, "Strong trains a tenth faster.")),
  bellows: floor("Bellows", "improve", 1, 1, { coins: 5, timber: 12, wool: 8 }, better("forge", 3, { trains: "inventive", by: 0.1 }, "Inventive trains a tenth faster.")),
  spyglass: floor("Spyglass", "improve", 1, 1, { coins: 8, timber: 10, crystal: 8 }, better("tower", 3, { trains: "fearless", by: 0.1 }, "Fearless trains a tenth faster.")),
  banner: onWall("Banner", "improve", 1, { coins: 5, wool: 15 }, { tint: 12, ...better("tower", 3, { trains: "noble", by: 0.1 }, "Noble trains a tenth faster.") }),
  candleStand: floor("Candle stand", "improve", 1, 1, { coins: 5, honey: 15, crystal: 4 }, better("shrine", 3, { trains: "honesty", by: 0.1 }, "Honesty trains a tenth faster.")),
  bell: floor("Temple bell", "improve", 1, 1, { coins: 8, timber: 10, crystal: 8 }, better("shrine", 3, { trains: "selflessness", by: 0.1 }, "Selflessness trains a tenth faster.")),
  stall: floor("Market stall", "improve", 2, 1, { coins: 10, timber: 20, wool: 10 }, better("market", 3, { coins: 0.04 }, "4% more coins from everything.")),
  scales: floor("Scales", "improve", 1, 1, { coins: 8, timber: 8, crystal: 6 }, better("market", 3, { trains: "ambition", by: 0.1 }, "Ambition trains a tenth faster.")),
  breadOven: floor("Bread oven", "improve", 2, 1, { coins: 8, timber: 15, crystal: 6 }, better("bakery", 3, { xp: 0.02 }, "2% more XP from everything.")),
  schoolDesks: floor("School desks", "improve", 2, 1, { coins: 6, timber: 15, wool: 4 }, better("school", 3, { trains: "honesty", by: 0.1 }, "Honesty trains a tenth faster.")),
  hayRack: floor("Hay rack", "improve", 2, 1, { coins: 5, timber: 12, wool: 6 }, better("stables", 3, { trains: "fast", by: 0.1 }, "Fast trains a tenth faster.")),
  hotTub: floor("Hot spring tub", "improve", 2, 2, { coins: 10, timber: 10, crystal: 10 }, better("bathhouse", 3, { trains: "resilient", by: 0.1 }, "Resilient trains a tenth faster.")),
  councilTable: floor("Council table", "improve", 3, 2, { coins: 12, timber: 20, wool: 10 }, better("townhall", 3, { coins: 0.04 }, "4% more coins from everything.")),
  starGlobe: floor("Star globe", "improve", 1, 1, { coins: 10, timber: 5, crystal: 12 }, better("observatory", 3, { boost: { crystal: 0.1 } }, "The cave gives a tenth more crystals.")),
  flowerArch: floor("Flower arch", "improve", 2, 1, { coins: 4, timber: 6, honey: 10 }, better("park", 3, { xp: 0.01 }, "1% more XP from everything.")),
  coinJar: floor("Lucky coin jar", "improve", 1, 1, { coins: 6, crystal: 6 }, better("fountain", 3, { coins: 0.02 }, "2% more coins from everything.")),
  memorial: floor("Memorial stone", "improve", 1, 1, { coins: 5, crystal: 8 }, better("statue", 3, { trains: "noble", by: 0.1 }, "Noble trains a tenth faster.")),
  throne: floor("Throne", "improve", 2, 2, { coins: 20, timber: 20, wool: 10, crystal: 15 }, better("castle", 2, { xp: 0.03 }, "3% more XP from everything.")),
  lectern: floor("Lectern", "improve", 1, 1, { coins: 10, timber: 12, crystal: 8 }, better("university", 3, { trains: "clever", by: 0.1 }, "Clever trains a tenth faster.")),
  shipWheel: floor("Ship's wheel", "improve", 1, 1, { coins: 8, timber: 15, wool: 5 }, better("harbor", 3, { boost: { wool: 0.05, honey: 0.05 } }, "Pastures and beehives give a twentieth more.")),
  weaponRack: floor("Weapon rack", "improve", 2, 1, { coins: 8, timber: 15, crystal: 6 }, better("colosseum", 3, { trains: "strong", by: 0.1 }, "Strong trains a tenth faster.")),
  acornBasket: floor("Acorn basket", "improve", 1, 1, { coins: 4, wool: 4, honey: 8 }, better("oldoak", 3, { boost: { timber: 0.05 } }, "Groves give a twentieth more timber.")),
  displayCase: floor("Display case", "improve", 2, 1, { coins: 10, timber: 10, crystal: 12 }, better("museum", 3, { trains: "ambition", by: 0.1 }, "Ambition trains a tenth faster.")),
} satisfies Record<string, ItemDef>;

export type ItemId = keyof typeof ITEMS;
export const ITEM: Record<ItemId, ItemDef> = ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const isItemId = (v: unknown): v is ItemId => typeof v === "string" && Object.hasOwn(ITEMS, v);

/** Only for looks: no comfort, no training, no improvement, nothing a home needs, not a door or stairs. */
export const justForLooks = (def: ItemDef) => def.comfort === 0 && !def.workout && !def.improve && !def.tags?.length && !def.through && !def.stairs;

// --- What a home needs ---------------------------------------------------------------

export type NeedId = "sleep" | "cook" | "wash" | "eat" | "relax" | "fun" | "light" | "garden";

export const NEEDS: { id: NeedId; name: string; emoji: string; hint: string; met: (tags: Set<Tag>) => boolean }[] = [
  { id: "sleep", name: "Sleep", emoji: "🛏️", hint: "a bed", met: (t) => t.has("bed") },
  { id: "cook", name: "Cook", emoji: "🍳", hint: "a stove or oven, an icebox, and a counter or sink", met: (t) => t.has("stove") && t.has("fridge") && (t.has("counter") || t.has("sink")) },
  { id: "wash", name: "Wash", emoji: "🛁", hint: "a toilet, a basin or sink, and a bath or shower", met: (t) => t.has("toilet") && (t.has("basin") || t.has("sink")) && t.has("bath") },
  { id: "eat", name: "Eat", emoji: "🍽️", hint: "a table and a chair", met: (t) => t.has("table") && t.has("chair") },
  { id: "relax", name: "Relax", emoji: "🛋️", hint: "a sofa, armchair or other comfy seat", met: (t) => t.has("seat") },
  { id: "fun", name: "Fun", emoji: "🎲", hint: "a TV, books, music or toys", met: (t) => t.has("fun") },
  { id: "light", name: "Light", emoji: "💡", hint: "a lamp, candles or a wall light", met: (t) => t.has("light") },
  { id: "garden", name: "Garden", emoji: "🌳", hint: "a tree, bush or flowers in the yard", met: (t) => t.has("nature") },
];

// --- Lots, stored and opened -----------------------------------------------------------

export interface PlacedItem {
  /** Unique within its lot. */
  uid: string;
  item: ItemId;
  /** The level it's on (0 basement … 3). */
  lv: number;
  /** Things on the floor: the tile of its top left corner. Things on walls: where its wall line starts (see `e`). */
  x: number;
  y: number;
  /** Turned this many quarter turns (things on the floor). */
  r?: number;
  /** Its colour, for things that come in any colour. */
  c?: number;
  /** It came with the building (nothing to give back for it). */
  free?: boolean;
  /** Things on walls: on a line across ("h": the top of tile x, y and the next ones along) or down ("v": the left of tile x, y and the ones below). */
  e?: "h" | "v";
  /** Things on walls that hang on one side: 1 faces down/right (towards the tile at x, y), -1 the other way. */
  s?: 1 | -1;
}

export interface StoredLevel {
  floor: string;
  walls: string;
  /** Mouldings on the wall lines (left out when there are none). */
  trim?: string;
}

/** A lot as stored: each level's floors (a tile each) and walls (a wall line each), run-length coded. */
export interface Lot {
  v: 2;
  /** The building it belongs to: a different building on the plot starts afresh. */
  b: BuildingId;
  levels: StoredLevel[];
  items: PlacedItem[];
}

/** A lot opened up: a cell per tile (floor) and per wall line (walls), "" for none. */
export interface Grid {
  b: BuildingId;
  floor: string[][];
  walls: string[][];
  /** Mouldings on the wall lines, by level ("" for none; missing for none at all). */
  trim?: string[][];
  items: PlacedItem[];
}

/** "g0g0g0P5" → "g03P5": two characters a cell, then how many times when more than once ("" cells are ".."). */
export function rle(cells: string[]): string {
  let out = "";
  for (let i = 0; i < cells.length; ) {
    let j = i + 1;
    while (j < cells.length && cells[j] === cells[i]) j++;
    out += (cells[i] || "..") + (j - i > 1 ? String(j - i) : "");
    i = j;
  }
  return out;
}

export function unrle(s: string, n: number): string[] | null {
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const cell = s.slice(i, i + 2);
    if (cell.length < 2 || /\d/.test(cell[0])) return null;
    i += 2;
    let digits = "";
    while (i < s.length && s[i] >= "0" && s[i] <= "9") digits += s[i++];
    const count = digits ? Number(digits) : 1;
    if (out.length + count > n) return null;
    for (let k = 0; k < count; k++) out.push(cell === ".." ? "" : cell);
  }
  return out.length === n ? out : null;
}

const opened = new WeakMap<Lot, Grid>();

/** Open a stored lot (kept, so opening the same lot again is free). */
export function openLot(lot: Lot): Grid {
  let g = opened.get(lot);
  if (!g) {
    g = {
      b: lot.b,
      floor: lot.levels.map((l) => unrle(l.floor, LOT_TILES) ?? Array<string>(LOT_TILES).fill("")),
      walls: lot.levels.map((l) => unrle(l.walls, EDGES) ?? Array<string>(EDGES).fill("")),
      ...(lot.levels.some((l) => l.trim) ? { trim: lot.levels.map((l) => (l.trim ? unrle(l.trim, EDGES) : null) ?? Array<string>(EDGES).fill("")) } : {}),
      items: lot.items,
    };
    opened.set(lot, g);
  }
  return g;
}

export function closeLot(g: Grid): Lot {
  const lot: Lot = { v: 2, b: g.b, levels: g.floor.map((f, i) => ({ floor: rle(f), walls: rle(g.walls[i]), ...(g.trim?.[i]?.some(Boolean) ? { trim: rle(g.trim[i]) } : {}) })), items: g.items };
  opened.set(lot, g);
  return lot;
}

// --- Tiles and wall lines ----------------------------------------------------------------

export const tileId = (x: number, y: number) => y * LOT_W + x;
export const inLot = (x: number, y: number) => x >= 0 && y >= 0 && x < LOT_W && y < LOT_H;
/** The wall line along the top of tile (x, y) (y up to LOT_H, for the bottom row's bottom). */
export const hEdge = (x: number, y: number) => y * LOT_W + x;
/** The wall line along the left of tile (x, y) (x up to LOT_W, for the last column's right). */
export const vEdge = (x: number, y: number) => H_EDGES + y * (LOT_W + 1) + x;
export function edgeAt(id: number): { e: "h" | "v"; x: number; y: number } {
  if (id < H_EDGES) return { e: "h", x: id % LOT_W, y: Math.floor(id / LOT_W) };
  const k = id - H_EDGES;
  return { e: "v", x: k % (LOT_W + 1), y: Math.floor(k / (LOT_W + 1)) };
}
export const validEdgeAt = (e: "h" | "v", x: number, y: number) =>
  Number.isInteger(x) && Number.isInteger(y) && (e === "h" ? x >= 0 && x < LOT_W && y >= 0 && y <= LOT_H : x >= 0 && x <= LOT_W && y >= 0 && y < LOT_H);

/** The wall line between two tiles side by side (or null if they aren't). */
export function edgeBetween(x1: number, y1: number, x2: number, y2: number): number | null {
  if (y1 === y2 && Math.abs(x1 - x2) === 1) return vEdge(Math.max(x1, x2), y1);
  if (x1 === x2 && Math.abs(y1 - y2) === 1) return hEdge(x1, Math.max(y1, y2));
  return null;
}

/** The wall lines round a set of tiles (between a tile in it and one not, or the lot's edge). */
export function perimeter(tiles: number[]): number[] {
  const set = new Set(tiles);
  const out: number[] = [];
  for (const t of set) {
    const x = t % LOT_W;
    const y = Math.floor(t / LOT_W);
    if (y === 0 || !set.has(tileId(x, y - 1))) out.push(hEdge(x, y));
    if (y === LOT_H - 1 || !set.has(tileId(x, y + 1))) out.push(hEdge(x, y + 1));
    if (x === 0 || !set.has(tileId(x - 1, y))) out.push(vEdge(x, y));
    if (x === LOT_W - 1 || !set.has(tileId(x + 1, y))) out.push(vEdge(x + 1, y));
  }
  return out;
}

// --- Where things go ---------------------------------------------------------------------

/** How much room a thing takes on the floor, turned. */
export function footprint(def: ItemDef, r = 0): { w: number; h: number } {
  return def.layer !== "wall" && r % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

/** Where a tile of a thing (u across, v down, in its own unturned tiles) ends up on the lot. */
export function turnedTile(def: ItemDef, r: number, u: number, v: number): { x: number; y: number } {
  const w = def.w;
  const d = def.h;
  switch (((r % 4) + 4) % 4) {
    case 1:
      return { x: d - 1 - v, y: u };
    case 2:
      return { x: w - 1 - u, y: d - 1 - v };
    case 3:
      return { x: v, y: w - 1 - u };
    default:
      return { x: u, y: v };
  }
}

/** The tiles a thing on the floor covers. */
export function tilesOf(p: { item: ItemId; x: number; y: number; r?: number }): number[] {
  const { w, h } = footprint(ITEM[p.item], p.r);
  const out: number[] = [];
  for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) out.push(tileId(x, y));
  return out;
}

/** The wall lines a thing on a wall covers. */
export function edgesOf(p: { item: ItemId; x: number; y: number; e?: "h" | "v" }): number[] {
  const w = ITEM[p.item].w;
  return Array.from({ length: w }, (_, i) => (p.e === "v" ? vEdge(p.x, p.y + i) : hEdge(p.x + i, p.y)));
}

const validLevel = (lv: unknown): lv is number => Number.isInteger(lv) && (lv as number) >= 0 && (lv as number) < LEVELS.length;

/** The wall lines inside a thing's footprint (a wall there would cut it in two). */
function innerEdges(x: number, y: number, w: number, h: number): number[] {
  const out: number[] = [];
  for (let yy = y; yy < y + h; yy++) for (let xx = x + 1; xx < x + w; xx++) out.push(vEdge(xx, yy));
  for (let yy = y + 1; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) out.push(hEdge(xx, yy));
  return out;
}

/** The tiles left open above stairs on the floor below (a stairwell: nothing stands there). */
export function stairwell(g: Grid, lv: number): Set<number> {
  const out = new Set<number>();
  for (const p of g.items) if (p.lv === lv - 1 && ITEM[p.item].stairs) for (const t of tilesOf(p)) out.add(t);
  return out;
}

/**
 * Can a thing stand here: on the lot, on floor (the ground floor is all
 * floor), not over a stairwell, not cut by a wall, and not over something on
 * the same layer (rugs go under furniture)? Stairs can't go on the top floor.
 */
export function canPlace(g: Grid, item: ItemId, lv: number, x: number, y: number, r = 0, ignoreUid?: string): boolean {
  const def = ITEM[item];
  if (def.layer === "wall" || !validLevel(lv)) return false;
  if (def.stairs && lv >= LEVELS.length - 1) return false;
  const { w, h } = footprint(def, r);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x + w > LOT_W || y + h > LOT_H) return false;
  const mine = tilesOf({ item, x, y, r });
  if (!mine.every((i) => g.floor[lv][i])) return false;
  const well = stairwell(g, lv);
  if (mine.some((i) => well.has(i))) return false;
  if (innerEdges(x, y, w, h).some((e) => g.walls[lv][e])) return false;
  const taken = new Set(g.items.filter((p) => p.uid !== ignoreUid && p.lv === lv && ITEM[p.item].layer === def.layer).flatMap(tilesOf));
  return mine.every((i) => !taken.has(i));
}

/**
 * Can a thing go on a wall here: every line it covers has a wall, and it
 * doesn't overlap another thing there (doors and windows fill both sides,
 * pictures and the like one side)?
 */
export function canHang(g: Grid, item: ItemId, lv: number, e: "h" | "v", x: number, y: number, s: 1 | -1 = 1, ignoreUid?: string): boolean {
  const def = ITEM[item];
  if (def.layer !== "wall" || !validLevel(lv)) return false;
  for (let i = 0; i < def.w; i++) if (!validEdgeAt(e, e === "h" ? x + i : x, e === "h" ? y : y + i)) return false;
  const mine = edgesOf({ item, x, y, e });
  if (!mine.every((id) => g.walls[lv][id])) return false;
  return g.items.every((p) => {
    if (p.uid === ignoreUid || p.lv !== lv || ITEM[p.item].layer !== "wall") return true;
    if (!edgesOf(p).some((id) => mine.includes(id))) return true;
    return !(def.through || ITEM[p.item].through || (p.s ?? 1) === s);
  });
}

/** Can a placed thing be where it says? */
export function fits(g: Grid, p: Omit<PlacedItem, "uid"> & { uid?: string }, ignoreUid?: string): boolean {
  return ITEM[p.item].layer === "wall" ? Boolean(p.e) && canHang(g, p.item, p.lv, p.e!, p.x, p.y, p.s ?? 1, ignoreUid) : canPlace(g, p.item, p.lv, p.x, p.y, p.r ?? 0, ignoreUid);
}

/** Where a thing could stand first, scanning an area (or null). */
export function firstSpot(g: Grid, item: ItemId, lv: number, area?: { x0: number; y0: number; x1: number; y1: number }): { x: number; y: number } | null {
  const a = area ?? { x0: 0, y0: 0, x1: LOT_W - 1, y1: LOT_H - 1 };
  for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (canPlace(g, item, lv, x, y)) return { x, y };
  return null;
}

/** The first wall a thing could hang on, scanning the wall lines in order (or null). */
function firstWallSpot(g: Grid, item: ItemId, lv: number): { e: "h" | "v"; x: number; y: number } | null {
  for (let id = 0; id < EDGES; id++) {
    if (!g.walls[lv][id]) continue;
    const at = edgeAt(id);
    if (canHang(g, item, lv, at.e, at.x, at.y, 1)) return at;
  }
  return null;
}

export const nextUid = (items: PlacedItem[]) => String(1 + items.reduce((m, p) => Math.max(m, Number(p.uid) || 0), 0));

// --- Changing a lot ------------------------------------------------------------------------

const copyLevel = (g: Grid, lv: number, part: "floor" | "walls") => g[part].map((l, i) => (i === lv ? [...l] : l));
const copyTrim = (g: Grid, lv: number) => (g.trim ?? g.walls.map(() => Array<string>(EDGES).fill(""))).map((l, i) => (i === lv ? [...l] : l));

/** Is a tile on an upper floor held up: over a room below (indoors), or over floor upstairs? */
export function supported(g: Grid, lv: number, i: number): boolean {
  if (lv <= GROUND) return true;
  const below = g.floor[lv - 1][i];
  if (!below) return false;
  if (lv - 1 === GROUND) return !GROUNDS[groundOf(below).id].outdoor;
  return true;
}

export const groundOf = (code: string): { id: GroundId; color: number } => ({ id: GROUND_BY_CODE[code[0]] ?? "grass", color: colorIndex(code[1] ?? "0") });
export const wallOf = (code: string): { id: WallId; color: number } => ({ id: WALL_BY_CODE[code[0]] ?? "plain", color: colorIndex(code[1] ?? "0") });

/**
 * Lay floor on some tiles. On the ground floor anything goes; in the
 * basement it digs the earth out; upstairs only where it's held up from
 * below. Returns how many tiles were left alone.
 */
export function layFloor(g: Grid, lv: number, tiles: number[], code: string): { grid: Grid; skipped: number } {
  const floor = copyLevel(g, lv, "floor");
  let skipped = 0;
  for (const i of tiles) {
    if (!supported(g, lv, i)) skipped++;
    else floor[lv][i] = code;
  }
  return { grid: { ...g, floor }, skipped };
}

/** Take the floor away from tiles (not on the ground floor; not under things, or above stairs' landing). */
export function removeFloor(g: Grid, lv: number, tiles: number[]): { grid: Grid; skipped: number } {
  const floor = copyLevel(g, lv, "floor");
  const used = new Set(g.items.filter((p) => p.lv === lv && ITEM[p.item].layer !== "wall").flatMap(tilesOf));
  let skipped = 0;
  for (const i of tiles) {
    if (lv === GROUND || used.has(i)) skipped++;
    else floor[lv][i] = "";
  }
  return { grid: { ...g, floor }, skipped };
}

/** Build walls on some lines (or repaint the walls there), except through furniture. Returns how many went up. */
export function buildWalls(g: Grid, lv: number, edges: number[], code: string): { grid: Grid; added: number; skipped: number } {
  const blocked = new Set(
    g.items
      .filter((p) => p.lv === lv && ITEM[p.item].layer !== "wall")
      .flatMap((p) => {
        const { w, h } = footprint(ITEM[p.item], p.r);
        return innerEdges(p.x, p.y, w, h);
      }),
  );
  const walls = copyLevel(g, lv, "walls");
  let added = 0;
  let skipped = 0;
  for (const id of edges) {
    if (blocked.has(id)) {
      skipped++;
      continue;
    }
    if (!walls[lv][id]) added++;
    walls[lv][id] = code;
  }
  const trim = g.trim && edges.some((id) => g.trim![lv][id] && !takesTrim(walls[lv][id])) ? copyTrim(g, lv) : g.trim;
  if (trim && trim !== g.trim) for (const id of edges) if (!takesTrim(walls[lv][id])) trim[lv][id] = "";
  return { grid: { ...g, walls, ...(trim ? { trim } : {}) }, added, skipped };
}

/** Take walls down, and whatever was on them (returned, to give back). */
export function eraseWalls(g: Grid, lv: number, edges: number[]): { grid: Grid; removed: PlacedItem[] } {
  const set = new Set(edges);
  const walls = copyLevel(g, lv, "walls");
  for (const id of edges) walls[lv][id] = "";
  const removed = g.items.filter((p) => p.lv === lv && ITEM[p.item].layer === "wall" && edgesOf(p).some((id) => set.has(id)));
  const trim = g.trim ? copyTrim(g, lv) : undefined;
  if (trim) for (const id of edges) trim[lv][id] = "";
  return { grid: { ...g, walls, ...(trim ? { trim } : {}), items: g.items.filter((p) => !removed.includes(p)) }, removed };
}

/**
 * Put mouldings on walls (or restyle them), or take them off (`code` ""):
 * only where there's a wall, and not on fences or hedges. Returns how many
 * new pieces went up, and how many lines were left alone.
 */
export function setTrim(g: Grid, lv: number, edges: number[], code: string): { grid: Grid; added: number; skipped: number } {
  const trim = copyTrim(g, lv);
  let added = 0;
  let skipped = 0;
  for (const id of edges) {
    if (!takesTrim(g.walls[lv][id] ?? "")) {
      skipped++;
      continue;
    }
    if (code && !trim[lv][id]) added++;
    trim[lv][id] = code;
  }
  return { grid: { ...g, trim }, added, skipped };
}

// --- Walking about -------------------------------------------------------------------------

export type Spot = { lv: number; x: number; y: number };

/** Can someone stand on a tile: floor there, and nothing in the way (rugs are fine)? */
export function standable(g: Grid, lv: number, x: number, y: number, blocked?: Set<string>): boolean {
  if (!inLot(x, y) || !g.floor[lv]?.[tileId(x, y)]) return false;
  return !(blocked ?? blockedTiles(g)).has(`${lv}:${tileId(x, y)}`);
}

/** The tiles furniture and stairs stand on, and stairwells (nobody can walk there; stairs are climbed from their ends: `stairLinks`). */
export function blockedTiles(g: Grid): Set<string> {
  const out = new Set<string>();
  for (const p of g.items) {
    const def = ITEM[p.item];
    if (def.layer !== "floor") continue;
    for (const t of tilesOf(p)) {
      out.add(`${p.lv}:${t}`);
      if (def.stairs) out.add(`${p.lv + 1}:${t}`);
    }
  }
  return out;
}

/** Can someone step from one tile to the one beside it: no wall between, or a door or archway in it? */
export function canStep(g: Grid, lv: number, x1: number, y1: number, x2: number, y2: number): boolean {
  const e = edgeBetween(x1, y1, x2, y2);
  if (e === null) return false;
  if (!g.walls[lv][e]) return true;
  return g.items.some((p) => p.lv === lv && ITEM[p.item].through === "door" && edgesOf(p).includes(e));
}

/** Height units from one floor to the next (as drawn: components/adventure/lot/iso.ts). */
export const FLOOR_UP = 22;

/** The steps of spiral stairs, from the bottom: their middles on the thing (8 units a tile) and how high their tops are. */
export const SPIRAL = Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI * (0.75 - (i / 7) * 1.5);
  return { x: 8 + Math.cos(a) * 4.4, y: 8 + Math.sin(a) * 4.4, z: ((i + 1) * FLOOR_UP) / 8 };
});

/** A way up (and down) some stairs: from a tile beside their first step to one beside their last, a floor higher. */
export interface StairLink {
  uid: string;
  from: Spot;
  to: Spot;
}

/**
 * The tiles beside the ends of some stairs, the usual first. Straight stairs
 * climb from their front to their back; spiral ones from their front left
 * round to their back left. Either end can be stepped on and off straight
 * ahead or to the side (stairs with their back to a wall come out beside it).
 */
function stairEnds(p: PlacedItem): { foot: Spot[]; footStep: Spot; top: Spot[]; topStep: Spot } {
  const def = ITEM[p.item];
  const at = (u: number, v: number, up: number): Spot => {
    const t = turnedTile(def, p.r ?? 0, u, v);
    return { lv: p.lv + up, x: p.x + t.x, y: p.y + t.y };
  };
  const sides = def.w === 1 ? [-1, 1] : [-1];
  const last = def.h - 1;
  return {
    foot: [at(0, def.h, 0), ...sides.map((u) => at(u, last, 0))],
    footStep: at(0, last, 0),
    top: [at(0, -1, 1), ...sides.map((u) => at(u, 0, 1))],
    topStep: at(0, 0, 1),
  };
}

/** Every way up the stairs of a building: where there's floor to stand on at both ends, and no wall before it. */
export function stairLinks(g: Grid, blocked: Set<string> = blockedTiles(g)): StairLink[] {
  const out: StairLink[] = [];
  for (const p of g.items) {
    if (!ITEM[p.item].stairs) continue;
    const ends = stairEnds(p);
    const open = (list: Spot[], step: Spot) => list.filter((s) => standable(g, s.lv, s.x, s.y, blocked) && canStep(g, s.lv, step.x, step.y, s.x, s.y));
    for (const from of open(ends.foot, ends.footStep)) for (const to of open(ends.top, ends.topStep)) out.push({ uid: p.uid, from, to });
  }
  return out;
}

/** The floor missing at the top of some stairs, where it could be laid to come out on (empty if they come out somewhere already, or nothing would hold it up). */
export function missingLanding(g: Grid, p: PlacedItem): number[] {
  if (!ITEM[p.item].stairs) return [];
  const { top, topStep } = stairEnds(p);
  const blocked = blockedTiles(g);
  const open = top.filter((s) => inLot(s.x, s.y) && canStep(g, s.lv, topStep.x, topStep.y, s.x, s.y));
  if (open.some((s) => standable(g, s.lv, s.x, s.y, blocked))) return [];
  return open.filter((s) => !g.floor[s.lv][tileId(s.x, s.y)] && supported(g, s.lv, tileId(s.x, s.y))).map((s) => tileId(s.x, s.y));
}

/** Lay what's missing at the top of some stairs, in the floor upstairs (or planks). */
export function layLanding(g: Grid, p: PlacedItem): Grid {
  const tiles = missingLanding(g, p);
  if (!tiles.length) return g;
  return layFloor(g, p.lv + 1, tiles, g.floor[p.lv + 1].find((c) => c) || groundCode("planks", 16)).grid;
}

const key = (s: Spot) => `${s.lv}:${s.x}:${s.y}`;

/**
 * The shortest way from one spot to another (or to the first spot `goal`
 * accepts), stepping between tiles beside each other, through doors, and up
 * and down stairs. Null if there's no way.
 */
export function findPath(g: Grid, from: Spot, goal: Spot | ((s: Spot) => boolean), maxSteps = 4000): Spot[] | null {
  const done = typeof goal === "function" ? goal : (s: Spot) => s.lv === goal.lv && s.x === goal.x && s.y === goal.y;
  const blocked = blockedTiles(g);
  const links = stairLinks(g, blocked);
  const prev = new Map<string, Spot | null>([[key(from), null]]);
  const queue: Spot[] = [from];
  for (let head = 0; head < queue.length && head < maxSteps; head++) {
    const s = queue[head];
    if (done(s)) {
      const path: Spot[] = [];
      for (let c: Spot | null | undefined = s; c; c = prev.get(key(c))) path.unshift(c);
      return path;
    }
    const next: Spot[] = [];
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const n = { lv: s.lv, x: s.x + dx, y: s.y + dy };
      if (standable(g, n.lv, n.x, n.y, blocked) && canStep(g, s.lv, s.x, s.y, n.x, n.y)) next.push(n);
    }
    for (const l of links) {
      if (key(l.from) === key(s)) next.push(l.to);
      if (key(l.to) === key(s)) next.push(l.from);
    }
    for (const n of next) {
      if (prev.has(key(n))) continue;
      prev.set(key(n), s);
      queue.push(n);
    }
  }
  return null;
}

/** The spots beside a thing on the floor, where someone could stand to use it. */
export function spotsBeside(g: Grid, p: PlacedItem): Spot[] {
  const mine = new Set(tilesOf(p));
  const out: Spot[] = [];
  for (const t of mine) {
    const x = t % LOT_W;
    const y = Math.floor(t / LOT_W);
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inLot(nx, ny) || mine.has(tileId(nx, ny))) continue;
      if (canStep(g, p.lv, x, y, nx, ny) && standable(g, p.lv, nx, ny)) out.push({ lv: p.lv, x: nx, y: ny });
    }
  }
  return out;
}

// --- Starting layouts ------------------------------------------------------------------------

/** How each kind of building looks inside to begin with: its floor and its walls. */
const LOOKS: Partial<Record<BuildingId, { floor: [GroundId, number]; wall: [WallId, number] }>> = {
  warehouse: { floor: ["planks", 17], wall: ["logs", 17] },
  sawmill: { floor: ["planks", 16], wall: ["logs", 16] },
  weaver: { floor: ["carpet", 13], wall: ["plain", 3] },
  apiary: { floor: ["planks", 7], wall: ["panels", 23] },
  gemcutter: { floor: ["stone", 15], wall: ["stone", 18] },
  cottage: { floor: ["carpet", 9], wall: ["flowers", 0] },
  well: { floor: ["paving", 0], wall: ["stone", 15] },
  garden: { floor: ["tiles", 8], wall: ["plain", 8] },
  library: { floor: ["parquet", 17], wall: ["panels", 17] },
  yard: { floor: ["sand", 0], wall: ["fence", 1] },
  forge: { floor: ["stone", 18], wall: ["brick", 5] },
  tower: { floor: ["stone", 15], wall: ["stone", 15] },
  shrine: { floor: ["marble", 1], wall: ["plain", 1] },
  market: { floor: ["checks", 5], wall: ["stripes", 7] },
  bakery: { floor: ["tiles", 9], wall: ["brick", 9] },
  school: { floor: ["planks", 16], wall: ["panels", 2] },
  stables: { floor: ["planks", 7], wall: ["logs", 16] },
  bathhouse: { floor: ["tiles", 13], wall: ["stone", 15] },
  townhall: { floor: ["marble", 1], wall: ["panels", 17] },
  observatory: { floor: ["stone", 15], wall: ["plain", 13] },
  park: { floor: ["paving", 0], wall: ["fence", 1] },
  fountain: { floor: ["marble", 1], wall: ["stone", 15] },
  statue: { floor: ["paving", 0], wall: ["stone", 15] },
  castle: { floor: ["stone", 15], wall: ["stone", 18] },
  university: { floor: ["parquet", 17], wall: ["panels", 17] },
  harbor: { floor: ["planks", 16], wall: ["logs", 17] },
  colosseum: { floor: ["sand", 0], wall: ["stone", 15] },
  oldoak: { floor: ["paving", 0], wall: ["fence", 1] },
  museum: { floor: ["marble", 1], wall: ["plain", 1] },
};

/** A new house's rooms (and where old furniture moves to). */
export const HOUSE_ROOMS = [
  { name: "Living room", x0: 8, y0: 10, x1: 14, y1: 14, floor: groundCode("planks", 16) },
  { name: "Kitchen", x0: 15, y0: 10, x1: 21, y1: 14, floor: groundCode("tiles", 0) },
  { name: "Bedroom", x0: 8, y0: 5, x1: 13, y1: 9, floor: groundCode("carpet", 12) },
  { name: "Bathroom", x0: 14, y0: 5, x1: 17, y1: 9, floor: groundCode("checks", 11) },
  { name: "Study", x0: 18, y0: 5, x1: 21, y1: 9, floor: groundCode("parquet", 16) },
];
/** The house's outline, and other buildings'. */
const HOUSE = { x0: 8, y0: 5, x1: 21, y1: 14 };
const SHED = { x0: 10, y0: 8, x1: 19, y1: 15 };

function rectTiles(r: { x0: number; y0: number; x1: number; y1: number }): number[] {
  const out: number[] = [];
  for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) out.push(tileId(x, y));
  return out;
}

/** A level with nothing on it: the ground floor all lawn, the others empty. */
function emptyLevels(): { floor: string[][]; walls: string[][] } {
  return {
    floor: LEVELS.map((_, lv) => Array<string>(LOT_TILES).fill(lv === GROUND ? groundCode("grass", 0) : "")),
    walls: LEVELS.map(() => Array<string>(EDGES).fill("")),
  };
}

/**
 * A building's lot as it starts: the building on a lawn, a path to its front
 * door, windows round it. A new house has five rooms (living room, kitchen,
 * bedroom, bathroom and a study) with doors between them; other buildings
 * are one big room in their own style.
 */
export function defaultLot(b: BuildingId): Lot {
  const { floor, walls } = emptyLevels();
  const items: PlacedItem[] = [];
  const put = (item: ItemId, e: "h" | "v", x: number, y: number) => items.push({ uid: String(items.length + 1), item, lv: GROUND, x, y, e, s: 1, free: true });
  const G = GROUND;
  if (b === "house") {
    for (const r of HOUSE_ROOMS) for (const t of rectTiles(r)) floor[G][t] = r.floor;
    for (const id of perimeter(rectTiles(HOUSE))) walls[G][id] = wallCode("brick", 5);
    for (const r of HOUSE_ROOMS) for (const id of perimeter(rectTiles(r))) if (!walls[G][id]) walls[G][id] = wallCode("plain", 0);
    for (let y = HOUSE.y1 + 1; y < LOT_H; y++) floor[G][tileId(11, y)] = groundCode("gravel", 0);
    put("door", "h", 11, HOUSE.y1 + 1);
    put("door", "v", 15, 12);
    put("door", "h", 10, 10);
    put("door", "h", 15, 10);
    put("door", "h", 19, 10);
    for (const x of [9, 12, 16, 19]) put("window", "h", x, HOUSE.y0);
    for (const x of [9, 13, 17, 20]) put("window", "h", x, HOUSE.y1 + 1);
    for (const y of [7, 12]) {
      put("window", "v", HOUSE.x0, y);
      put("window", "v", HOUSE.x1 + 1, y);
    }
  } else {
    const look = LOOKS[b] ?? { floor: ["planks", 16] as [GroundId, number], wall: ["plain", 0] as [WallId, number] };
    for (const t of rectTiles(SHED)) floor[G][t] = groundCode(...look.floor);
    for (const id of perimeter(rectTiles(SHED))) walls[G][id] = wallCode(...look.wall);
    for (let y = SHED.y1 + 1; y < LOT_H; y++) floor[G][tileId(14, y)] = groundCode("gravel", 0);
    put(look.wall[0] === "fence" ? "archway" : "door", "h", 14, SHED.y1 + 1);
    if (look.wall[0] !== "fence") {
      for (const x of [12, 17]) put("window", "h", x, SHED.y0);
      for (const y of [11]) {
        put("window", "v", SHED.x0, y);
        put("window", "v", SHED.x1 + 1, y);
      }
    }
  }
  return closeLot({ b, floor, walls, items });
}

/**
 * What a new house has in it (each room's things: item, x, y, quarter turns:
 * 1 faces left, 2 away, 3 right). Enough for everything a home needs, plain,
 * against the walls, with every door and the way between them left clear.
 */
const STARTER: readonly (readonly [ItemId, number, number, number?])[] = [
  // Living room: a loveseat on a rug, books, a chair by the window
  ["bookshelf", 8, 10],
  ["loveseat", 12, 10],
  ["lamp", 14, 10],
  ["rug", 11, 11],
  ["coffeeTable", 12, 12],
  ["armchair", 8, 12, 3],
  ["plant", 8, 14],
  // Kitchen: everything along the back wall, a table for two
  ["counter", 16, 10],
  ["stove", 17, 10],
  ["counter", 18, 10],
  ["sink", 20, 10],
  ["fridge", 21, 10],
  ["table", 18, 12],
  ["chair", 17, 12, 3],
  ["chair", 20, 12, 1],
  // Bedroom
  ["nightstand", 9, 5],
  ["bed", 10, 5],
  ["tableLamp", 12, 5],
  ["dresser", 8, 7, 3],
  ["wardrobe", 13, 6, 1],
  // Bathroom
  ["toilet", 14, 5],
  ["bath", 16, 5],
  ["bathMat", 16, 6],
  ["basin", 14, 7, 3],
  // Study
  ["bigPlant", 18, 5],
  ["desk", 19, 5],
  ["officeChair", 19, 6, 2],
  // Outside, either side of the path
  ["flowerBed", 9, 15],
  ["flowerBed", 12, 15],
  ["bush", 8, 15],
  ["bush", 14, 15],
];

/**
 * A building's lot when it's just been built: as defaultLot has it, and a
 * house comes furnished. (Houses from before that keep what they have: one
 * nobody has changed is still defaultLot, empty.)
 */
export function newLot(b: BuildingId): Lot {
  const lot = defaultLot(b);
  if (b !== "house") return lot;
  const g = openLot(lot);
  const things = STARTER.map(([item, x, y, r], i): PlacedItem => ({ uid: String(g.items.length + 1 + i), item, lv: GROUND, x, y, ...(r ? { r } : {}), free: true }));
  return closeLot({ ...g, items: [...g.items, ...things] });
}

/** The area a building's things start in (inside it). */
export const insideOf = (b: BuildingId) => (b === "house" ? HOUSE : SHED);

// --- What lots do ------------------------------------------------------------------------

/** How comfy a home's lot is: its furniture (on every level), and NEED_COMFORT for each need met. */
export function lotComfort(lot: Lot | Grid): { items: number; needs: NeedId[]; total: number } {
  const tags = new Set<Tag>(lot.items.flatMap((p) => ITEM[p.item].tags ?? []));
  const needs = NEEDS.filter((n) => n.met(tags)).map((n) => n.id);
  const items = lot.items.reduce((sum, p) => sum + ITEM[p.item].comfort, 0);
  return { items, needs, total: items + needs.length * NEED_COMFORT };
}

/** The lots of the buildings standing (only those that have been changed are stored). */
function standing(lots: Record<string, Lot>, town: readonly (BuildingId | null)[]): [number, BuildingId, Lot][] {
  const out: [number, BuildingId, Lot][] = [];
  town.forEach((b, plot) => {
    const lot = lots[String(plot)];
    if (b && lot && lot.b === b) out.push([plot, b, lot]);
  });
  return out;
}

/** How comfy all the homes are together. */
export function homesComfort(lots: Record<string, Lot>, town: readonly (BuildingId | null)[]): number {
  return standing(lots, town)
    .filter(([, b]) => b === "house")
    .reduce((sum, [, , lot]) => sum + lotComfort(lot).total, 0);
}

export interface Improvements {
  storage: number;
  boost: Record<Resource, number>;
  xp: number;
  coins: number;
  trains: Partial<Record<AttributeId, number>>;
}

/** How many of each improvement count in a lot (up to each one's most). */
export function improvementCounts(lot: Lot | Grid, building: BuildingId): [ItemId, number][] {
  const counts = new Map<ItemId, number>();
  for (const p of lot.items) {
    const imp = ITEM[p.item].improve;
    if (imp && imp.building === building) counts.set(p.item, Math.min(imp.max, (counts.get(p.item) ?? 0) + 1));
  }
  return [...counts];
}

/** Everything the buildings' improvements add up to. */
export function improvements(lots: Record<string, Lot>, town: readonly (BuildingId | null)[]): Improvements {
  const out: Improvements = { storage: 0, boost: { timber: 0, wool: 0, honey: 0, crystal: 0 }, xp: 0, coins: 0, trains: {} };
  for (const [, b, lot] of standing(lots, town)) {
    for (const [id, n] of improvementCounts(lot, b)) {
      const e = ITEM[id].improve!.effect;
      out.storage += (e.storage ?? 0) * n;
      out.xp += (e.xp ?? 0) * n;
      out.coins += (e.coins ?? 0) * n;
      for (const [r, v] of Object.entries(e.boost ?? {}) as [Resource, number][]) out.boost[r] += v * n;
      if (e.trains) out.trains[e.trains] = (out.trains[e.trains] ?? 0) + (e.by ?? 0) * n;
    }
  }
  return out;
}

/** The key a workout is remembered by: which lot, which thing. */
export const workoutKey = (plot: number, uid: string) => `${plot}:${uid}`;

// --- Keeping stored lots in shape --------------------------------------------------------

/** A placed thing as stored, checked and tidied (or null). */
function cleanItem(raw: unknown, b: BuildingId): PlacedItem | null {
  const p = raw as Partial<PlacedItem> | null;
  if (!p || typeof p.uid !== "string" || !isItemId(p.item) || !validLevel(p.lv) || !Number.isInteger(p.x) || !Number.isInteger(p.y)) return null;
  const def = ITEM[p.item];
  if (def.improve && def.improve.building !== b) return null;
  const out: PlacedItem = { uid: p.uid, item: p.item, lv: p.lv, x: p.x!, y: p.y! };
  if (def.layer === "wall") {
    if (p.e !== "h" && p.e !== "v") return null;
    out.e = p.e;
    out.s = p.s === -1 ? -1 : 1;
  } else if (Number.isInteger(p.r) && (p.r as number) % 4 !== 0) out.r = (((p.r as number) % 4) + 4) % 4;
  if (isColor(p.c) && def.tint !== undefined) out.c = p.c;
  if (p.free) out.free = true;
  return out;
}

/**
 * Move things into a fresh lot wherever they fit (inside the building
 * first; garden things in the yard); what fits nowhere is handed back.
 */
function moveInto(lot: Lot, things: { item: ItemId; c?: number; area?: { x0: number; y0: number; x1: number; y1: number } }[]): { lot: Lot; refund: Cost[] } {
  const g = openLot(lot);
  let items = [...g.items];
  const refund: Cost[] = [];
  const inside = insideOf(lot.b);
  for (const t of things) {
    const def = ITEM[t.item];
    const now: Grid = { ...g, items };
    let placed: PlacedItem | null = null;
    if (def.layer === "wall") {
      const at = firstWallSpot(now, t.item, GROUND);
      if (at) placed = { uid: nextUid(items), item: t.item, lv: GROUND, ...at, s: 1 };
    } else {
      const spot =
        def.cat === "garden"
          ? firstSpot(now, t.item, GROUND, { x0: 0, y0: inside.y1 + 2, x1: LOT_W - 1, y1: LOT_H - 1 }) ?? firstSpot(now, t.item, GROUND)
          : (t.area && firstSpot(now, t.item, GROUND, t.area)) ?? firstSpot(now, t.item, GROUND, inside) ?? firstSpot(now, t.item, GROUND);
      if (spot) placed = { uid: nextUid(items), item: t.item, lv: GROUND, ...spot };
    }
    if (placed) {
      if (t.c !== undefined && def.tint !== undefined) placed.c = t.c;
      items = [...items, placed];
    } else refund.push(def.cost);
  }
  return { lot: closeLot({ ...g, items }), refund };
}

/**
 * A stored lot made whole, or null if it's no good or belongs to another
 * building (the starting layout is used instead). A lot from before levels
 * (one floor, walls on tiles) is rebuilt as a new lot with its things moved
 * in (see `refund` for anything that didn't fit).
 */
export function normalizeLot(raw: unknown, b: BuildingId): { lot: Lot; refund: Cost[] } | null {
  const l = raw as (Partial<Lot> & { ground?: unknown; items?: unknown }) | null;
  if (!l || typeof l !== "object" || l.b !== b) return null;
  if (l.v !== 2) {
    // Before levels: keep the things that were bought, in a new lot.
    const old = (Array.isArray(l.items) ? l.items : []) as { item?: unknown; free?: boolean; c?: number }[];
    const things = old.filter((p) => p && !p.free && isItemId(p.item)).map((p) => ({ item: p.item as ItemId, c: p.c }));
    return moveInto(defaultLot(b), things);
  }
  if (!Array.isArray(l.levels) || l.levels.length !== LEVELS.length) return null;
  const floor = l.levels.map((lev, lv) => {
    const cells = typeof lev?.floor === "string" ? unrle(lev.floor, LOT_TILES) : null;
    if (!cells || !cells.every((c) => (c === "" ? lv !== GROUND : validGround(c)))) return null;
    return cells;
  });
  const walls = l.levels.map((lev) => {
    const cells = typeof lev?.walls === "string" ? unrle(lev.walls, EDGES) : null;
    return cells && cells.every((c) => c === "" || validWall(c)) ? cells : null;
  });
  if (floor.some((f) => !f) || walls.some((w) => !w)) return null;
  const trim = l.levels.map((lev, lv) => {
    const cells = typeof lev?.trim === "string" ? unrle(lev.trim, EDGES) : null;
    return (cells ?? Array<string>(EDGES).fill("")).map((c, id) => (c && validTrim(c) && takesTrim(walls[lv]![id]) ? c : ""));
  });
  const g: Grid = { b, floor: floor as string[][], walls: walls as string[][], ...(trim.some((t) => t.some(Boolean)) ? { trim } : {}), items: [] };
  const seen = new Set<string>();
  for (const raw of Array.isArray(l.items) ? l.items : []) {
    const p = cleanItem(raw, b);
    if (!p || seen.has(p.uid) || !fits(g, p)) continue;
    seen.add(p.uid);
    g.items = [...g.items, p];
    if (g.items.length >= MAX_ITEMS) break;
  }
  return { lot: closeLot(g), refund: [] };
}

/** Old ids for floors, from the three-room houses. */
const OLD_FLOORS: Record<string, string> = { planks: groundCode("planks", 16), tiles: groundCode("tiles", 0), carpet: groundCode("carpet", 12), stone: groundCode("stone", 15) };

/**
 * A house from before lots (three rooms of furniture) moved into a new
 * house: each room's floor and furniture go into the matching room, wherever
 * they fit; whatever doesn't fit anywhere is handed back.
 */
export function houseFromRooms(rooms: unknown): { lot: Lot; refund: Cost[] } {
  const list = (Array.isArray(rooms) ? rooms : []).slice(0, 3) as ({ floor?: string; items?: { item?: string }[] } | null)[];
  const g = openLot(defaultLot("house"));
  const floor = g.floor.map((f) => [...f]);
  list.forEach((room, i) => {
    if (room?.floor && OLD_FLOORS[room.floor]) for (const t of rectTiles(HOUSE_ROOMS[i])) floor[GROUND][t] = OLD_FLOORS[room.floor];
  });
  const things = list.flatMap((room, i) =>
    (Array.isArray(room?.items) ? room.items : []).filter((p) => p && isItemId(p.item)).map((p) => ({ item: p.item as ItemId, area: HOUSE_ROOMS[i] })),
  );
  return moveInto(closeLot({ ...g, floor }), things);
}

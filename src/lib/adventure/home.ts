/**
 * Inside the village's buildings, a little like The Sims' build and buy mode.
 *
 * Every building stands on a *lot*: a grid of tiles with the building in the
 * middle and a yard all round. Each tile has ground (a floor inside, grass,
 * paths, flower meadow, water… outside) and may have a wall. Walls are drawn
 * tile by tile (a timber each) in ten styles and two dozen colours; fences
 * and hedges are walls too. Things are put on the lot: furniture and garden
 * things on the ground, rugs under them, and windows, doors and pictures on
 * walls. Most can be turned round, and many come in any colour.
 *
 * Some things only look nice (cheap); furniture makes a home comfier, and a
 * home that has what a home needs (somewhere to sleep, to cook, to wash…) is
 * comfier still; comfy homes bring more XP. Exercise things can be used once
 * every few hours to train an attribute. And each kind of building has its
 * own improvements that make it work better (more storage, more timber,
 * faster training…).
 *
 * A lot is only stored once someone changes it; until then it is the
 * building's starting layout (defaultLot).
 *
 * Adding something: add it to ITEMS (and its picture in components/adventure/lot/art.tsx).
 */
import type { AttributeId } from "./attributes";
import type { BuildingId, Cost, Resource } from "./town";

export const LOT_W = 20;
export const LOT_H = 14;
export const LOT_TILES = LOT_W * LOT_H;
/** The most things one lot can hold. */
export const MAX_ITEMS = 160;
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

export type GroundId = "grass" | "meadow" | "gravel" | "paving" | "soil" | "sand" | "water" | "deck" | "planks" | "parquet" | "tiles" | "checks" | "carpet" | "stone" | "marble" | "terrazzo";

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
};
const GROUND_BY_CODE = Object.fromEntries(Object.entries(GROUNDS).map(([id, g]) => [g.code, id as GroundId]));

export type WallId = "plain" | "stripes" | "dots" | "flowers" | "panels" | "brick" | "stone" | "logs" | "fence" | "hedge";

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
};
const WALL_BY_CODE = Object.fromEntries(Object.entries(WALLS).map(([id, w]) => [w.code, id as WallId]));

export const isGroundId = (v: unknown): v is GroundId => typeof v === "string" && v in GROUNDS;
export const isWallId = (v: unknown): v is WallId => typeof v === "string" && v in WALLS;

/** Two characters per tile: the kind and the colour. */
export const groundCode = (id: GroundId, color: number) => GROUNDS[id].code + colorCode(color);
export const wallCode = (id: WallId, color: number) => WALLS[id].code + colorCode(color);
const NO_WALL = "..";

export function groundAt(lot: Lot, i: number): { id: GroundId; color: number } {
  return { id: GROUND_BY_CODE[lot.ground[i * 2]] ?? "grass", color: colorIndex(lot.ground[i * 2 + 1]) };
}
export function wallAt(lot: Lot, i: number): { id: WallId; color: number } | null {
  const id = WALL_BY_CODE[lot.walls[i * 2]];
  return id ? { id, color: colorIndex(lot.walls[i * 2 + 1]) } : null;
}
export const hasWall = (lot: Lot, i: number) => lot.walls[i * 2] in WALL_BY_CODE;

/** Is a two-character tile code a valid ground (or wall)? */
export const validGround = (code: string) => code.length === 2 && code[0] in GROUND_BY_CODE && CODES.includes(code[1]);
export const validWall = (code: string) => code.length === 2 && code[0] in WALL_BY_CODE && CODES.includes(code[1]);

// --- Things to put in -----------------------------------------------------------------

export type Category = "living" | "kitchen" | "bath" | "bedroom" | "lights" | "decor" | "wall" | "kids" | "exercise" | "garden" | "improve";

export const CATEGORIES: { id: Category; name: string; emoji: string }[] = [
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

  // On walls
  window: onWall("Window", "wall", 1, { timber: 1, crystal: 1 }, { tint: 1 }),
  wideWindow: onWall("Wide window", "wall", 2, { timber: 2, crystal: 2 }, { tint: 1 }),
  curtains: onWall("Window with curtains", "wall", 1, { wool: 1, crystal: 1 }, { tint: 5 }),
  door: onWall("Door", "wall", 1, { timber: 2 }, { tint: 16 }),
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
} satisfies Record<string, ItemDef>;

export type ItemId = keyof typeof ITEMS;
export const ITEM: Record<ItemId, ItemDef> = ITEMS;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const isItemId = (v: unknown): v is ItemId => typeof v === "string" && Object.hasOwn(ITEMS, v);

/** Only for looks: no comfort, no training, no improvement. */
export const justForLooks = (def: ItemDef) => def.comfort === 0 && !def.workout && !def.improve && !def.tags?.length;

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

// --- Lots ------------------------------------------------------------------------------

export interface PlacedItem {
  /** Unique within its lot. */
  uid: string;
  item: ItemId;
  x: number;
  y: number;
  /** Turned this many quarter turns (floor things and rugs). */
  r?: number;
  /** Its colour, for things that come in any colour. */
  c?: number;
  /** It came with the building (nothing to give back for it). */
  free?: boolean;
}

export interface Lot {
  /** The building it belongs to: a different building on the plot starts afresh. */
  b: BuildingId;
  /** Two characters a tile, row by row: the ground and its colour. */
  ground: string;
  /** Two characters a tile: a wall and its colour, or "..". */
  walls: string;
  items: PlacedItem[];
}

/** How much room a thing takes, turned. */
export function footprint(def: ItemDef, r = 0): { w: number; h: number } {
  return def.layer !== "wall" && r % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

/** The tiles a placed thing covers. */
export function tilesOf(p: { item: ItemId; x: number; y: number; r?: number }): number[] {
  const { w, h } = footprint(ITEM[p.item], p.r);
  const out: number[] = [];
  for (let y = p.y; y < p.y + h; y++) for (let x = p.x; x < p.x + w; x++) out.push(y * LOT_W + x);
  return out;
}

/**
 * Can this go here: on the lot, on a wall for wall things (every tile of it)
 * and off the walls for everything else, and not over something on the same
 * layer (rugs go under furniture)?
 */
export function canPlace(lot: Lot, item: ItemId, x: number, y: number, r = 0, ignoreUid?: string): boolean {
  const def = ITEM[item];
  const { w, h } = footprint(def, r);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x + w > LOT_W || y + h > LOT_H) return false;
  const mine = tilesOf({ item, x, y, r });
  if (!mine.every((i) => hasWall(lot, i) === (def.layer === "wall"))) return false;
  const taken = new Set(lot.items.filter((p) => p.uid !== ignoreUid && ITEM[p.item].layer === def.layer).flatMap(tilesOf));
  return mine.every((i) => !taken.has(i));
}

/** Where a thing could go first, scanning from a corner (or null). */
export function firstSpot(lot: Lot, item: ItemId, area?: { x0: number; y0: number; x1: number; y1: number }): { x: number; y: number } | null {
  const a = area ?? { x0: 0, y0: 0, x1: LOT_W - 1, y1: LOT_H - 1 };
  for (let y = a.y0; y <= a.y1; y++) for (let x = a.x0; x <= a.x1; x++) if (canPlace(lot, item, x, y)) return { x, y };
  return null;
}

export const nextUid = (lot: Lot) => String(1 + lot.items.reduce((m, p) => Math.max(m, Number(p.uid) || 0), 0));

// --- Starting layouts -------------------------------------------------------------------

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
};

function blankLot(b: BuildingId): { b: BuildingId; ground: string[]; walls: string[]; items: PlacedItem[] } {
  return { b, ground: Array.from({ length: LOT_TILES }, () => groundCode("grass", 0)), walls: Array.from({ length: LOT_TILES }, () => NO_WALL), items: [] };
}

const at = (x: number, y: number) => y * LOT_W + x;

function rect(l: ReturnType<typeof blankLot>, x0: number, y0: number, x1: number, y1: number, code: string, layer: "ground" | "walls", border = false) {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) if (!border || x === x0 || x === x1 || y === y0 || y === y1) l[layer][at(x, y)] = code;
}

/** The rooms of a new house, for moving old furniture in: living room, kitchen, bedroom (and bathroom). */
export const HOUSE_ROOMS = [
  { name: "Living room", x0: 3, y0: 6, x1: 9, y1: 9 },
  { name: "Kitchen", x0: 11, y0: 6, x1: 16, y1: 9 },
  { name: "Bedroom", x0: 3, y0: 2, x1: 9, y1: 4 },
  { name: "Bathroom", x0: 11, y0: 2, x1: 16, y1: 4 },
];

/**
 * A building's lot as it starts: the building in the middle of a lawn, with
 * a path to its door and windows round it. A house has four rooms (living
 * room, kitchen, bedroom and bathroom) with doors between them.
 */
export function defaultLot(b: BuildingId): Lot {
  const l = blankLot(b);
  const put = (item: ItemId, x: number, y: number) => l.items.push({ uid: String(l.items.length + 1), item, x, y, free: true });
  if (b === "house") {
    const [living, kitchen, bedroom, bathroom] = HOUSE_ROOMS;
    rect(l, living.x0, living.y0, living.x1, living.y1, groundCode("planks", 16), "ground");
    rect(l, kitchen.x0, kitchen.y0, kitchen.x1, kitchen.y1, groundCode("tiles", 0), "ground");
    rect(l, bedroom.x0, bedroom.y0, bedroom.x1, bedroom.y1, groundCode("carpet", 12), "ground");
    rect(l, bathroom.x0, bathroom.y0, bathroom.x1, bathroom.y1, groundCode("checks", 11), "ground");
    rect(l, 2, 1, 17, 10, wallCode("brick", 5), "walls", true);
    rect(l, 10, 2, 10, 9, wallCode("plain", 0), "walls");
    rect(l, 3, 5, 16, 5, wallCode("plain", 0), "walls");
    for (let y = 11; y < LOT_H; y++) l.ground[at(6, y)] = groundCode("gravel", 0);
    put("door", 6, 10);
    put("door", 6, 5);
    put("door", 13, 5);
    put("door", 10, 8);
    for (const [x, y] of [
      [4, 1],
      [8, 1],
      [12, 1],
      [15, 1],
      [13, 10],
      [2, 3],
      [2, 7],
      [17, 3],
      [17, 7],
    ])
      put("window", x, y);
  } else {
    const look = LOOKS[b] ?? { floor: ["planks", 16] as [GroundId, number], wall: ["plain", 0] as [WallId, number] };
    rect(l, 6, 3, 13, 9, groundCode(...look.floor), "ground");
    rect(l, 5, 2, 14, 10, wallCode(...look.wall), "walls", true);
    for (let y = 11; y < LOT_H; y++) l.ground[at(9, y)] = groundCode("gravel", 0);
    put("door", 9, 10);
    if (look.wall[0] !== "fence") for (const [x, y] of [
        [7, 2],
        [12, 2],
        [5, 6],
        [14, 6],
      ])
        put("window", x, y);
  }
  return { b, ground: l.ground.join(""), walls: l.walls.join(""), items: l.items };
}

// --- Changing a lot ---------------------------------------------------------------------

/** Set the ground on some tiles. */
export function paintGround(lot: Lot, tiles: number[], code: string): Lot {
  const g = lot.ground.split("");
  for (const i of tiles) {
    g[i * 2] = code[0];
    g[i * 2 + 1] = code[1];
  }
  return { ...lot, ground: g.join("") };
}

/**
 * Build walls on some tiles (or repaint the walls there). Tiles with
 * furniture or a rug on them are left alone. Returns how many new pieces of
 * wall went up.
 */
export function buildWalls(lot: Lot, tiles: number[], code: string): { lot: Lot; added: number; skipped: number } {
  const occupied = new Set(lot.items.filter((p) => ITEM[p.item].layer !== "wall").flatMap(tilesOf));
  const w = lot.walls.split("");
  let added = 0;
  let skipped = 0;
  for (const i of tiles) {
    const there = hasWall(lot, i);
    if (!there && occupied.has(i)) {
      skipped++;
      continue;
    }
    if (!there) added++;
    w[i * 2] = code[0];
    w[i * 2 + 1] = code[1];
  }
  return { lot: { ...lot, walls: w.join("") }, added, skipped };
}

/** Take walls away from some tiles, and whatever hung on them (returned, to give back). */
export function eraseWalls(lot: Lot, tiles: number[]): { lot: Lot; removed: PlacedItem[] } {
  const set = new Set(tiles);
  const w = lot.walls.split("");
  for (const i of tiles) {
    w[i * 2] = ".";
    w[i * 2 + 1] = ".";
  }
  const removed = lot.items.filter((p) => ITEM[p.item].layer === "wall" && tilesOf(p).some((i) => set.has(i)));
  return { lot: { ...lot, walls: w.join(""), items: lot.items.filter((p) => !removed.includes(p)) }, removed };
}

// --- What lots do ------------------------------------------------------------------------

/** How comfy a home's lot is: its furniture, and NEED_COMFORT for each need met. */
export function lotComfort(lot: Lot): { items: number; needs: NeedId[]; total: number } {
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
export function improvementCounts(lot: Lot, building: BuildingId): [ItemId, number][] {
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

/** A stored lot made whole, or null if it's no good (the starting layout is used instead). */
export function normalizeLot(raw: unknown, b: BuildingId): Lot | null {
  const l = raw as Partial<Lot> | null;
  if (!l || typeof l !== "object" || l.b !== b) return null;
  const base = defaultLot(b);
  const ground = typeof l.ground === "string" && l.ground.length === LOT_TILES * 2 && [...Array(LOT_TILES).keys()].every((i) => validGround(l.ground!.slice(i * 2, i * 2 + 2))) ? l.ground : base.ground;
  const walls =
    typeof l.walls === "string" && l.walls.length === LOT_TILES * 2 && [...Array(LOT_TILES).keys()].every((i) => l.walls!.slice(i * 2, i * 2 + 2) === NO_WALL || validWall(l.walls!.slice(i * 2, i * 2 + 2)))
      ? l.walls
      : base.walls;
  const lot: Lot = { b, ground, walls, items: [] };
  const seen = new Set<string>();
  for (const p of Array.isArray(l.items) ? l.items : []) {
    if (!p || typeof p.uid !== "string" || seen.has(p.uid) || !isItemId(p.item)) continue;
    const def = ITEM[p.item];
    if (def.improve && def.improve.building !== b) continue;
    const r = Number.isInteger(p.r) ? ((p.r as number) % 4 + 4) % 4 : 0;
    if (!canPlace(lot, p.item, p.x, p.y, r)) continue;
    seen.add(p.uid);
    lot.items.push({ uid: p.uid, item: p.item, x: p.x, y: p.y, ...(r ? { r } : {}), ...(isColor(p.c) && def.tint !== undefined ? { c: p.c } : {}), ...(p.free ? { free: true } : {}) });
    if (lot.items.length >= MAX_ITEMS) break;
  }
  return lot;
}

/** Old ids for things, from the three-room houses. */
const OLD_FLOORS: Record<string, string> = { planks: groundCode("planks", 16), tiles: groundCode("tiles", 0), carpet: groundCode("carpet", 12), stone: groundCode("stone", 15) };

/**
 * A house from before lots (three rooms of furniture) moved into a new
 * house: each room's floor and furniture go into the matching room, wherever
 * they fit; whatever doesn't fit anywhere is handed back.
 */
export function houseFromRooms(rooms: unknown): { lot: Lot; refund: Cost[] } {
  let lot = defaultLot("house");
  const refund: Cost[] = [];
  const list = Array.isArray(rooms) ? rooms : [];
  list.slice(0, 3).forEach((room: { floor?: string; items?: { item?: string }[] } | null, i) => {
    const area = HOUSE_ROOMS[i];
    if (room?.floor && OLD_FLOORS[room.floor]) {
      const tiles: number[] = [];
      for (let y = area.y0; y <= area.y1; y++) for (let x = area.x0; x <= area.x1; x++) tiles.push(at(x, y));
      lot = paintGround(lot, tiles, OLD_FLOORS[room.floor]);
    }
    for (const p of Array.isArray(room?.items) ? room.items : []) {
      if (!p || !isItemId(p.item)) continue;
      const def = ITEM[p.item];
      const spot =
        def.layer === "wall"
          ? firstSpot(lot, p.item, { x0: area.x0, y0: area.y0 - 1, x1: area.x1, y1: area.y0 - 1 }) ?? firstSpot(lot, p.item)
          : firstSpot(lot, p.item, area) ?? firstSpot(lot, p.item, { x0: 3, y0: 2, x1: 16, y1: 9 }) ?? firstSpot(lot, p.item);
      if (spot) lot = { ...lot, items: [...lot.items, { uid: nextUid(lot), item: p.item, ...spot }] };
      else refund.push(def.cost);
    }
  });
  return { lot, refund };
}

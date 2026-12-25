/**
 * What people can do with the things in a building: sit, sleep, cook, eat,
 * read, watch TV, play video games, wash, exercise… For each thing its acts,
 * the first being what a tap or the use key does; and for each act how they
 * move (motions.ts) and where: on the thing, beside it, or on a seat that
 * faces it. How the things themselves change meanwhile (a TV that's on,
 * running water) is in components/adventure/lot/busy.ts.
 */
import { ITEM, type ItemId, type PlacedItem } from "./home";
import type { MotionId } from "./motions";

/** A place on a thing, in its model's units (8 a tile, z up), before it's turned. */
export interface Place {
  x: number;
  y: number;
  z: number;
  /** Quarter turns away from the thing's own front. */
  turn?: 0 | 1 | 2 | 3;
  /** Lying down, with the head towards the thing's back. */
  lie?: boolean;
  /** In water: only the head and shoulders show, with the chin this high. */
  chin?: number;
}

export interface Act {
  /** Told apart from the thing's other acts. */
  id: string;
  /** "Watch TV" (on the button). */
  verb: string;
  /** "watching TV" (while they do it). */
  doing: string;
  motion: MotionId;
  emote: string;
  /** How long the computer keeps at it (seconds). */
  secs: number;
  /**
   * Where: "on" one of the thing's own places; "by" it, on their feet facing
   * it; "seat", on the nearest free seat that looks at it (or standing, with
   * the `stand` motion, when there isn't one).
   */
  at: "on" | "by" | "seat";
  places?: Place[];
  stand?: MotionId;
  /** Any seat nearby will do, wherever it looks. */
  anySeat?: boolean;
  /** Down on the floor beside it, or this high up it. */
  z?: number;
  /** It also trains an attribute, if the thing does (state.ts's "use"). */
  trains?: boolean;
  /** Computers don't choose it. */
  rare?: boolean;
  /** It switches the thing on or off (a light), and is done at once. */
  flips?: boolean;
}

/** The places to sit on things, and how they're sat on. */
export const SEATS: Partial<Record<ItemId, Place[]>> = {
  sofa: [{ x: 6.8, y: 5, z: 4.6 }, { x: 17.2, y: 5, z: 4.6 }, { x: 12, y: 5, z: 4.6 }],
  loveseat: [{ x: 5.2, y: 5, z: 4.6 }, { x: 10.8, y: 5, z: 4.6 }],
  armchair: [{ x: 4, y: 4.8, z: 4.5 }],
  readingChair: [{ x: 4, y: 4.8, z: 4.5 }],
  beanbag: [{ x: 4, y: 4.6, z: 3.6 }],
  chair: [{ x: 4, y: 4.2, z: 4.7 }],
  stool: [{ x: 4, y: 4, z: 5.6 }],
  officeChair: [{ x: 4, y: 4.6, z: 5.2 }],
  bench: [{ x: 4.6, y: 4.2, z: 4.3 }, { x: 11.4, y: 4.2, z: 4.3 }],
  picnicTable: [{ x: 5, y: 13.4, z: 3.7, turn: 2 }, { x: 11, y: 13.4, z: 3.7, turn: 2 }, { x: 5, y: 2.4, z: 3.7 }, { x: 11, y: 2.4, z: 3.7 }],
  throne: [{ x: 8, y: 8, z: 8.3 }],
  schoolDesks: [{ x: 4, y: 6.6, z: 3.6, turn: 2 }, { x: 12, y: 6.6, z: 3.6, turn: 2 }],
};

const act = (id: string, verb: string, doing: string, motion: MotionId, emote: string, at: Act["at"], secs: number, extra: Partial<Act> = {}): Act => ({ id, verb, doing, motion, emote, at, secs, ...extra });

const sitDown = (verb = "Sit down"): Act => act("sit", verb, "taking it easy", "sit", "😌", "on", 14);
const readHere = act("read", "Read a book", "reading a book", "sitRead", "📖", "on", 18);
const phone = act("phone", "Look at your phone", "looking at a phone", "sitPhone", "📱", "on", 10, { rare: true });
const napOn = (places: Place[], verb = "Take a nap"): Act => act("nap", verb, "having a nap", "sleep", "💤", "on", 18, { places });
const sleepIn = (places: Place[]): Act => act("sleep", "Go to sleep", "fast asleep", "sleep", "💤", "on", 24, { places });
const lieOn = (places: Place[]): Act => act("lie", "Lie down", "having a lie-down", "lie", "😌", "on", 10, { places, rare: true });
const light = act("light", "Switch it on or off", "", "reach", "💡", "by", 1, { flips: true, rare: true });
const water = act("water", "Water it", "watering", "water", "💧", "by", 6);
const smell = act("smell", "Smell the flowers", "smelling the flowers", "look", "🌸", "by", 5);
const look = (verb = "Take a look", doing = "taking a look", emote = "👀"): Act => act("look", verb, doing, "look", emote, "by", 5);
const work = (id: string, verb: string, doing: string, motion: MotionId, emote: string, secs = 10): Act => act(id, verb, doing, motion, emote, "by", secs);
const snack = (verb: string, doing: string, emote: string) => act("snack", verb, doing, "eat", emote, "by", 7);
const chop = act("chop", "Chop vegetables", "chopping vegetables", "chop", "🔪", "by", 8);
const eatAt = act("eat", "Have a meal", "having a meal", "sitEat", "🍽️", "seat", 14, { stand: "eat" });
const mirrorAct = act("mirror", "Do your hair", "doing their hair", "hair", "✨", "by", 7);

const BED: Place[] = [{ x: 4.7, y: 9.8, z: 5, lie: true }, { x: 11.3, y: 9.8, z: 5, lie: true }];
const SINGLE: Place[] = [{ x: 4, y: 8.6, z: 5, lie: true }];

/** What can be done with each thing, the usual one first. Things that aren't here can only be looked at. */
export const ACTS: Partial<Record<ItemId, Act[]>> = {
  // Living room
  sofa: [sitDown(), readHere, napOn([{ x: 12, y: 5, z: 5, lie: true, turn: 1 }]), phone],
  loveseat: [sitDown(), readHere, phone],
  armchair: [sitDown(), readHere, phone],
  beanbag: [sitDown("Flop down"), readHere, phone],
  coffeeTable: [act("snack", "Have a snack", "having a snack", "sitSnack", "🍿", "seat", 10, { stand: "eat" })],
  tv: [
    act("tv", "Watch TV", "watching TV", "sitSnack", "📺", "seat", 20, { stand: "look" }),
    act("game", "Play video games", "playing video games", "sitPlay", "🎮", "seat", 20, { stand: "play" }),
  ],
  arcade: [act("game", "Play the arcade", "playing the arcade", "press", "🕹️", "by", 14)],
  bookshelf: [act("read", "Read a book", "reading a book", "sitRead", "📖", "seat", 18, { stand: "read", anySeat: true }), look("Look along the shelves", "choosing a book", "📚")],
  bookStack: [act("read", "Read a book", "reading a book", "sitRead", "📖", "seat", 18, { stand: "read", anySeat: true })],
  piano: [act("piano", "Play the piano", "playing the piano", "sitPiano", "🎹", "seat", 16, { stand: "press", trains: true })],
  recordPlayer: [act("dance", "Put a record on and dance", "dancing", "dance", "🎶", "by", 14)],
  fireplace: [act("warm", "Warm your hands", "warming up by the fire", "warm", "🔥", "by", 9)],
  aquarium: [act("fish", "Watch the fish", "watching the fish", "look", "🐠", "by", 9)],
  // Kitchen
  counter: [chop],
  island: [chop, snack("Have some fruit", "having some fruit", "🍎")],
  sink: [act("dishes", "Wash the dishes", "washing the dishes", "scrub", "🫧", "by", 9)],
  stove: [act("cook", "Cook a meal", "cooking", "cook", "🍳", "by", 12)],
  oven: [act("bake", "Bake something", "baking", "reach", "🥧", "by", 8)],
  fridge: [snack("Get a snack", "having a snack", "🧀"), act("drink", "Get a cold drink", "having a cold drink", "drink", "🥤", "by", 6)],
  dishwasher: [work("load", "Load the dishwasher", "loading the dishwasher", "reach", "🍽️", 6)],
  coffeeMaker: [act("coffee", "Make a coffee", "having a coffee", "drink", "☕", "by", 8)],
  table: [eatAt],
  roundTable: [eatAt],
  chair: [sitDown(), readHere, phone],
  stool: [sitDown(), phone],
  pantry: [snack("Find something to eat", "having a snack", "🍪")],
  fruitBowl: [snack("Have some fruit", "having some fruit", "🍎")],
  // Bathroom
  toilet: [act("toilet", "Use the toilet", "busy", "sitPhone", "🧻", "on", 8, { places: [{ x: 4, y: 4.6, z: 4.4 }] })],
  basin: [act("teeth", "Brush your teeth", "brushing their teeth", "brush", "🪥", "by", 8), act("wash", "Wash your hands", "washing their hands", "scrub", "🧼", "by", 5)],
  bath: [act("bath", "Have a bath", "having a bath", "sit", "🛁", "on", 18, { places: [{ x: 3.4, y: 4.4, z: 5.6, chin: 7.4, turn: 3 }] })],
  shower: [act("shower", "Have a shower", "having a shower", "shampoo", "🚿", "on", 14, { places: [{ x: 4, y: 4.2, z: 0.9 }] })],
  washer: [work("laundry", "Do the laundry", "doing the laundry", "reach", "🧺", 7)],
  laundry: [work("sort", "Sort the washing", "sorting the washing", "scrub", "🧦", 6)],
  mirror: [mirrorAct],
  // Bedroom
  bed: [sleepIn(BED), lieOn(BED)],
  singleBed: [sleepIn(SINGLE), lieOn(SINGLE)],
  bunkBed: [sleepIn([{ x: 4, y: 8.4, z: 5.2, lie: true }, { x: 4, y: 8.4, z: 14.2, lie: true }])],
  wardrobe: [work("clothes", "Choose some clothes", "choosing clothes", "reach", "👕", 6)],
  dresser: [work("clothes", "Look in the drawers", "looking in the drawers", "reach", "🧦", 5)],
  nightstand: [look("Look in the drawer", "looking in the drawer")],
  desk: [act("computer", "Use the computer", "on the computer", "sitType", "💻", "seat", 18, { stand: "press" }), act("game", "Play a computer game", "playing a computer game", "sitType", "🎮", "seat", 18, { stand: "press" })],
  officeChair: [sitDown(), phone],
  vanity: [act("mirror", "Do your hair", "doing their hair", "hair", "✨", "by", 8)],
  // Lights
  lamp: [light],
  tableLamp: [light],
  candles: [light],
  lantern: [light],
  lampPost: [light],
  candleStand: [light],
  // Decor
  plant: [water],
  bigPlant: [water],
  vase: [smell, water],
  cushions: [act("sit", "Sit on the cushions", "sitting on the cushions", "floorSit", "😌", "on", 12, { places: [{ x: 5, y: 4.8, z: 2.9 }] })],
  globe: [act("globe", "Spin the globe", "spinning the globe", "press", "🌍", "by", 6)],
  statue: [look("Admire it", "admiring the statue", "🗿")],
  petBed: [act("cat", "Stroke the cat", "stroking the cat", "floorSit", "🐱", "by", 9)],
  fishBowl: [act("fish", "Feed the fish", "feeding the fish", "reach", "🐟", "by", 5)],
  chest: [look("Look inside", "looking inside", "🗝️")],
  yarnBasket: [act("knit", "Do some knitting", "knitting", "knit", "🧶", "seat", 16, { stand: "scrub", anySeat: true })],
  floorMirror: [mirrorAct, act("dance", "Dance in front of it", "dancing", "dance", "💃", "by", 10)],
  painting: [look("Look at the painting", "looking at the painting", "🖼️")],
  photos: [look("Look at the photos", "looking at the photos", "🖼️")],
  poster: [look("Look at the poster", "looking at the poster", "🖼️")],
  window: [look("Look out of the window", "looking out of the window", "🪟")],
  wideWindow: [look("Look out of the window", "looking out of the window", "🪟")],
  curtains: [look("Look out of the window", "looking out of the window", "🪟")],
  // Kids' room
  toybox: [act("toys", "Play with the toys", "playing with toys", "floorSit", "🧸", "by", 12)],
  rockingHorse: [act("ride", "Ride it", "riding the rocking horse", "swing", "🐴", "on", 10, { places: [{ x: 3.6, y: 4, z: 6.4, turn: 3 }] })],
  dollhouse: [act("toys", "Play with it", "playing with the dollhouse", "floorSit", "🏠", "by", 12)],
  easel: [act("paint", "Paint a picture", "painting", "paint", "🎨", "by", 14)],
  crib: [work("rock", "Rock the cot", "rocking the cot", "press", "👶", 7)],
  teddy: [work("hug", "Give it a cuddle", "having a cuddle", "hug", "🧸", 6)],
  playMat: [act("toys", "Play on the mat", "playing on the mat", "floorSit", "🧩", "on", 12, { places: [{ x: 8, y: 8, z: 0.2 }] })],
  // Exercise
  dumbbells: [act("lift", "Lift the dumbbells", "lifting dumbbells", "curl", "💪", "by", 10, { trains: true })],
  weightBench: [act("press", "Press some weights", "pressing weights", "press2", "🏋️", "on", 10, { trains: true, places: [{ x: 8.2, y: 4, z: 4.8, lie: true, turn: 1 }] })],
  jumpRope: [act("skip", "Skip", "skipping", "skip", "🪢", "on", 10, { trains: true, places: [{ x: 4, y: 4, z: 0 }] })],
  treadmill: [act("run", "Go for a run", "running", "run", "🏃", "on", 12, { trains: true, places: [{ x: 4, y: 9, z: 1.8, turn: 2 }] })],
  bike: [act("ride", "Pedal", "pedalling", "pedal", "🚴", "on", 12, { trains: true, places: [{ x: 4, y: 2.2, z: 7.4 }] })],
  rower: [act("row", "Row", "rowing", "row", "🚣", "on", 12, { trains: true, places: [{ x: 8.6, y: 4, z: 2.2, turn: 1 }] })],
  punchingBag: [act("box", "Box", "boxing", "punch", "🥊", "by", 10, { trains: true })],
  yogaMat: [act("yoga", "Do some yoga", "doing yoga", "yoga", "🧘", "on", 16, { trains: true, places: [{ x: 4, y: 8, z: 0.4 }] })],
  climbingWall: [act("climb", "Climb", "climbing", "climb", "🧗", "by", 10, { trains: true, z: 4 })],
  balanceBeam: [act("balance", "Walk along it", "balancing", "balance", "🤸", "on", 10, { trains: true, places: [{ x: 12, y: 4, z: 4.6, turn: 3 }] })],
  trampoline: [act("bounce", "Bounce", "bouncing", "bounce", "🤸", "on", 10, { trains: true, places: [{ x: 8, y: 8, z: 3.7 }] })],
  chessTable: [act("chess", "Play chess", "playing chess", "sitThink", "♟️", "seat", 16, { trains: true, stand: "look" })],
  readingChair: [act("read", "Read a good book", "reading a good book", "sitRead", "📖", "on", 18, { trains: true }), sitDown()],
  workbench: [act("tinker", "Tinker", "tinkering", "hammer", "🔨", "by", 10, { trains: true })],
  // Garden
  tree: [look("Listen to the birds", "listening to the birds", "🐦")],
  pineTree: [look("Smell the pine", "smelling the pine", "🌲")],
  appleTree: [act("pick", "Pick an apple", "picking apples", "reach", "🍎", "by", 7)],
  bush: [water],
  flowerBed: [water, smell],
  flowers: [water, smell],
  veggies: [act("water", "Tend the vegetables", "tending the vegetables", "water", "🥕", "by", 9)],
  pumpkins: [water],
  rock: [act("sit", "Sit on it", "sitting on a rock", "sit", "😌", "on", 8, { places: [{ x: 4, y: 4.6, z: 3.6 }] })],
  logPile: [work("chop", "Chop some wood", "chopping wood", "hammer", "🪓", 8)],
  bench: [sitDown(), readHere, phone],
  picnicTable: [act("eat", "Have a picnic", "having a picnic", "sitEat", "🧺", "on", 14), sitDown()],
  hammock: [napOn([{ x: 8, y: 4, z: 5.2, lie: true, turn: 3 }], "Lie in it")],
  grill: [act("grill", "Fire up the barbecue", "cooking on the barbecue", "cook", "🍔", "by", 12)],
  swing: [act("swing", "Have a swing", "swinging", "swing", "🎠", "on", 12, { places: [{ x: 5.8, y: 4, z: 4.2 }, { x: 10.8, y: 4, z: 4.2 }] })],
  slide: [act("slide", "Go down the slide", "sliding down", "swing", "🛝", "on", 7, { places: [{ x: 4, y: 5, z: 10.8 }] })],
  sandbox: [act("sand", "Build a sandcastle", "building a sandcastle", "floorSit", "🏖️", "on", 12, { places: [{ x: 7, y: 7, z: 1.8 }] })],
  fountain: [act("wish", "Make a wish", "making a wish", "reach", "🪙", "by", 5)],
  birdbath: [look("Watch the birds", "watching the birds", "🐦")],
  birdhouse: [look("Watch the birds", "watching the birds", "🐦")],
  gnome: [act("wave", "Say hello", "saying hello", "wave", "👋", "by", 4)],
  scarecrow: [act("wave", "Say hello", "saying hello", "wave", "👋", "by", 4)],
  mailbox: [work("post", "Check the post", "checking the post", "reach", "✉️", 4)],
  hive: [look("Watch the bees", "watching the bees", "🐝")],
  // Improvements
  shelves: [work("tidy", "Tidy the shelves", "tidying the shelves", "reach", "📦", 8)],
  sawBench: [work("saw", "Saw some wood", "sawing", "scrub", "🪚")],
  spinningWheel: [work("spin", "Spin some wool", "spinning wool", "press", "🧶")],
  hiveFrames: [work("honey", "Gather honey", "gathering honey", "reach", "🍯")],
  polisher: [work("polish", "Polish a crystal", "polishing a crystal", "press", "💎")],
  featherBed: [sleepIn([{ x: 4.7, y: 9, z: 6.3, lie: true }, { x: 11.3, y: 9, z: 6.3, lie: true }]), lieOn([{ x: 4.7, y: 9, z: 6.3, lie: true }, { x: 11.3, y: 9, z: 6.3, lie: true }])],
  pulley: [work("water", "Draw some water", "drawing water", "hammer", "🪣")],
  pottingBench: [work("pot", "Pot some plants", "potting plants", "scrub", "🪴")],
  studyDesk: [act("study", "Study", "studying", "sitRead", "📚", "seat", 18, { stand: "read" })],
  telescope: [look("Look at the stars", "looking at the stars", "🔭")],
  spyglass: [look("Look out to sea", "looking out to sea", "🔭")],
  hurdles: [act("jump", "Practise jumping", "practising jumps", "bounce", "🏃", "by", 8)],
  dummy: [act("box", "Practise", "practising", "punch", "🥊", "by", 10)],
  anvil: [work("forge", "Hammer some iron", "hammering iron", "hammer", "⚒️")],
  bellows: [work("pump", "Pump the bellows", "pumping the bellows", "press", "💨")],
  bell: [work("ring", "Ring the bell", "ringing the bell", "reach", "🔔", 5)],
  stall: [work("shop", "Look at what's for sale", "shopping", "look", "🛍️", 7)],
  scales: [work("weigh", "Weigh something", "weighing things", "reach", "⚖️", 6)],
  breadOven: [work("bake", "Bake some bread", "baking bread", "cook", "🍞", 12)],
  schoolDesks: [act("study", "Take a seat and study", "studying", "sitRead", "📚", "on", 16), sitDown()],
  hayRack: [work("hay", "Fork some hay", "forking hay", "hammer", "🐴")],
  hotTub: [act("bath", "Have a soak", "having a soak", "sit", "♨️", "on", 18, { places: [{ x: 5, y: 6.6, z: 4, chin: 5.4 }, { x: 10.6, y: 7.6, z: 4, chin: 5.4 }] })],
  councilTable: [act("talk", "Hold a meeting", "talking it over", "talk", "🗣️", "by", 10)],
  starGlobe: [look("Find the constellations", "finding constellations", "✨")],
  flowerArch: [smell],
  coinJar: [act("wish", "Drop in a coin", "making a wish", "reach", "🪙", "by", 4)],
  memorial: [look("Read the words", "reading the memorial", "🕯️")],
  throne: [sitDown("Sit on the throne")],
  lectern: [act("read", "Read aloud", "reading aloud", "read", "📜", "by", 10)],
  shipWheel: [work("steer", "Take the wheel", "at the wheel", "press", "⚓", 8)],
  weaponRack: [act("box", "Practise", "practising", "punch", "⚔️", "by", 8)],
  acornBasket: [work("acorns", "Sort the acorns", "sorting acorns", "scrub", "🌰", 7)],
  displayCase: [look("Look at the treasures", "looking at the treasures", "🏺")],
  banner: [look("Admire it", "admiring the banner", "🚩")],
};

/** A thing's acts (none for doors, stairs, rugs and things that are only there to be seen). */
export const actsOf = (item: ItemId): readonly Act[] => ACTS[item] ?? [];

/** The places an act can be done on its thing. */
export const placesFor = (item: ItemId, a: Act): readonly Place[] => a.places ?? SEATS[item] ?? [];

type Placed = Pick<PlacedItem, "item" | "x" | "y" | "r" | "e" | "s">;

/** A place on a thing as a point of the lot (tiles). */
export function pointOn(p: Placed, ux: number, uy: number): [number, number] {
  const def = ITEM[p.item];
  const [W, D] = [def.w * 8, def.h * 8];
  switch ((((p.r ?? 0) % 4) + 4) % 4) {
    case 1:
      return [p.x + (D - uy) / 8, p.y + ux / 8];
    case 2:
      return [p.x + (W - ux) / 8, p.y + (D - uy) / 8];
    case 3:
      return [p.x + uy / 8, p.y + (W - ux) / 8];
    default:
      return [p.x + ux / 8, p.y + uy / 8];
  }
}

/** The way a thing faces on the lot (and turned `more` quarters from that). */
export function frontOf(p: Placed, more = 0): [number, number] {
  if (ITEM[p.item].layer === "wall") return p.e === "v" ? [p.s ?? 1, 0] : [0, p.s ?? 1];
  const q = ((((p.r ?? 0) + more) % 4) + 4) % 4;
  return ([[0, 1], [-1, 0], [0, -1], [1, 0]] as const)[q] as [number, number];
}

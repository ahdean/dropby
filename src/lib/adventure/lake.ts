/**
 * Lake Life: a nature training game about a lake's food chain. You're a fish
 * (a minnow, a bluegill, a bass or a pike). Things swim, drift or swoop by,
 * one at a time: eat it, flee, or ignore it. Food keeps your energy up;
 * meeting a hunter without fleeing, or biting a worm on a hook, costs a life.
 * Each answer says why, so you learn who eats whom. Survive twenty
 * encounters for a bonus.
 *
 * This file is the game without drawing (components/adventure/LakeGame).
 */

export type FishId = "minnow" | "bluegill" | "bass" | "pike";

export const FISH: Record<FishId, { name: string; plural: string; blurb: string }> = {
  minnow: { name: "minnow", plural: "minnows", blurb: "Small and quick, near the bottom of the food chain: lots of food about, and lots of hunters." },
  bluegill: { name: "bluegill", plural: "bluegills", blurb: "A round little sunfish that eats bugs, snails and tadpoles, and keeps an eye out for bigger fish." },
  bass: { name: "bass", plural: "bass", blurb: "A largemouth bass: a big-mouthed ambusher of small fish, crayfish and frogs. Only a few things hunt you." },
  pike: { name: "pike", plural: "pike", blurb: "A northern pike: the lake's top fish. Eat almost anything, but watch the sky, the otters, and the hooks." },
};

export type ThingId =
  | "plankton"
  | "waterflea"
  | "mosquito"
  | "mayfly"
  | "dragonfly"
  | "crayfish"
  | "beetle"
  | "frog"
  | "tadpole"
  | "leech"
  | "snail"
  | "minnow"
  | "bluegill"
  | "bass"
  | "pike"
  | "heron"
  | "osprey"
  | "otter"
  | "turtle"
  | "hook"
  | "leaf"
  | "boot";

export interface Thing {
  /** "a crayfish", "some plankton". */
  name: string;
  short: string;
  emoji: string;
  fact: string;
  /** Fish that eat it. */
  food: FishId[];
  /** Fish it hunts. */
  hunts: FishId[];
  hook?: boolean;
  /** Where it's seen: the surface, open water, or the bottom. */
  zone: "top" | "mid" | "bottom";
}

export const THINGS: Record<ThingId, Thing> = {
  plankton: { name: "some plankton", short: "Plankton", emoji: "🦠", zone: "mid", fact: "Plankton are tiny drifting plants and animals: the bottom of the lake's food chain.", food: ["minnow", "bluegill"], hunts: [] },
  waterflea: { name: "a water flea", short: "Water flea", emoji: "🦐", zone: "mid", fact: "Water fleas (daphnia) are tiny crustaceans that hop through the water eating algae.", food: ["minnow", "bluegill"], hunts: [] },
  mosquito: { name: "a mosquito larva", short: "Mosquito larva", emoji: "🦟", zone: "top", fact: "Mosquito larvae hang just under the surface, breathing through a little tube.", food: ["minnow", "bluegill"], hunts: [] },
  mayfly: { name: "a mayfly nymph", short: "Mayfly nymph", emoji: "🐛", zone: "bottom", fact: "Mayfly nymphs live on the lake bed for a year or more, then fly for just a day or two.", food: ["minnow", "bluegill"], hunts: [] },
  dragonfly: { name: "a dragonfly nymph", short: "Dragonfly nymph", emoji: "🦗", zone: "bottom", fact: "Dragonfly nymphs are fierce hunters that shoot out a hinged jaw to grab tadpoles and tiny fish.", food: ["bluegill", "bass"], hunts: ["minnow"] },
  crayfish: { name: "a crayfish", short: "Crayfish", emoji: "🦞", zone: "bottom", fact: "Crayfish scuttle along the bottom and grab small fish with their claws.", food: ["bass", "pike"], hunts: ["minnow"] },
  beetle: { name: "a diving beetle", short: "Diving beetle", emoji: "🪲", zone: "mid", fact: "Great diving beetles carry a bubble of air under their wings and hunt tadpoles and small fish.", food: ["bluegill"], hunts: ["minnow"] },
  frog: { name: "a frog", short: "Frog", emoji: "🐸", zone: "top", fact: "Frogs eat insects, and big fish eat frogs.", food: ["bass", "pike"], hunts: [] },
  tadpole: { name: "a tadpole", short: "Tadpole", emoji: "⚫", zone: "mid", fact: "Tadpoles are baby frogs: a favourite snack of many fish.", food: ["bluegill", "bass"], hunts: [] },
  leech: { name: "a leech", short: "Leech", emoji: "🪱", zone: "bottom", fact: "Leeches wriggle through the weeds, and plenty of fish eat them.", food: ["bluegill", "bass"], hunts: [] },
  snail: { name: "a pond snail", short: "Pond snail", emoji: "🐌", zone: "bottom", fact: "Pond snails graze on algae; sunfish crunch them up, shell and all.", food: ["bluegill"], hunts: [] },
  minnow: { name: "a minnow", short: "Minnow", emoji: "🐟", zone: "mid", fact: "Minnows are small fish that swim in schools: food for bigger fish and birds.", food: ["bass", "pike"], hunts: [] },
  bluegill: { name: "a bluegill", short: "Bluegill", emoji: "🐠", zone: "mid", fact: "Bluegills are sunfish: round and quick, and a meal for bass and pike.", food: ["bass", "pike"], hunts: [] },
  bass: { name: "a bass", short: "Bass", emoji: "🐟", zone: "mid", fact: "Largemouth bass hide in the weeds and ambush prey with a huge mouth.", food: ["pike"], hunts: ["minnow", "bluegill"] },
  pike: { name: "a pike", short: "Pike", emoji: "🐟", zone: "mid", fact: "Northern pike lie in wait among the weeds, then strike like lightning.", food: [], hunts: ["minnow", "bluegill", "bass"] },
  heron: { name: "a heron", short: "Heron", emoji: "🐦", zone: "top", fact: "Herons stand still in the shallows and spear fish with their beaks (a full-grown pike is too big for them).", food: [], hunts: ["minnow", "bluegill", "bass"] },
  osprey: { name: "an osprey", short: "Osprey", emoji: "🦅", zone: "top", fact: "Ospreys dive feet first from the sky to snatch good-sized fish near the surface; a minnow isn't worth the dive.", food: [], hunts: ["bluegill", "bass", "pike"] },
  otter: { name: "an otter", short: "Otter", emoji: "🦦", zone: "mid", fact: "Otters are fast, playful swimmers that hunt fish (and crayfish); a minnow is too small to bother with.", food: [], hunts: ["bluegill", "bass", "pike"] },
  turtle: { name: "a snapping turtle", short: "Snapping turtle", emoji: "🐢", zone: "bottom", fact: "Snapping turtles lie half-buried in the mud and snap up fish that come too close.", food: [], hunts: ["minnow", "bluegill", "bass"] },
  hook: { name: "a worm on a hook", short: "Worm… on a hook!", emoji: "🪝", zone: "mid", hook: true, fact: "That juicy worm is on a fishing hook: any fish that bites gets caught.", food: [], hunts: [] },
  leaf: { name: "a sinking leaf", short: "Leaf", emoji: "🍂", zone: "top", fact: "Fallen leaves slowly rot and feed the tiny creatures at the bottom of the food chain.", food: [], hunts: [] },
  boot: { name: "an old boot", short: "Old boot", emoji: "🥾", zone: "bottom", fact: "Someone's old boot. Rubbish in the lake is no good to anyone.", food: [], hunts: [] },
};

export type Choice = "eat" | "flee" | "ignore";

/** What a fish should do about something. */
export function rightChoice(fish: FishId, thing: ThingId): Choice {
  const t = THINGS[thing];
  if (t.hunts.includes(fish)) return "flee";
  if (!t.hook && t.food.includes(fish)) return "eat";
  return "ignore";
}

export const ENCOUNTERS = 20;
export const LAKE_LIVES = 3;
export const MAX_ENERGY = 10;

export interface Lake {
  fish: FishId;
  /** Which encounter this is (from 0), and what's here. */
  at: number;
  thing: ThingId;
  lives: number;
  energy: number;
  score: number;
  streak: number;
  /** The last choice and what came of it (shown until the next encounter). */
  last: { choice: Choice; right: boolean; lost: boolean; text: string } | null;
  over: boolean;
  survived: boolean;
}

type Random = () => number;
const pickFrom = <T,>(list: T[], random: Random) => list[Math.floor(random() * list.length)];

/** The next thing to come by: about four in ten food, three in ten danger, the rest neither (sometimes a hook). */
export function nextThing(fish: FishId, random: Random, not?: ThingId): ThingId {
  const ids = (Object.keys(THINGS) as ThingId[]).filter((id) => id !== not);
  const food = ids.filter((id) => rightChoice(fish, id) === "eat");
  const danger = ids.filter((id) => rightChoice(fish, id) === "flee");
  const other = ids.filter((id) => rightChoice(fish, id) === "ignore");
  const roll = random();
  if (roll < 0.4 && food.length) return pickFrom(food, random);
  if (roll < 0.7 && danger.length) return pickFrom(danger, random);
  if (roll < 0.8) return "hook";
  return pickFrom(other, random);
}

export function createLake(fish: FishId, random: Random): Lake {
  return { fish, at: 0, thing: nextThing(fish, random), lives: LAKE_LIVES, energy: 6, score: 0, streak: 0, last: null, over: false, survived: false };
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Eat, flee or ignore what's here. */
export function decide(lake: Lake, choice: Choice): Lake {
  if (lake.over || lake.last) return lake;
  const t = THINGS[lake.thing];
  const f = FISH[lake.fish];
  const right = rightChoice(lake.fish, lake.thing);
  let lives = lake.lives;
  let energy = lake.energy - 1;
  let text: string;
  let lost = false;
  if (choice === right) {
    if (choice === "eat") {
      energy = Math.min(MAX_ENERGY, energy + 4);
      text = `Yum! ${t.fact}`;
    } else if (choice === "flee") text = `You got away! ${t.fact}`;
    else text = t.hook ? `Smart! ${t.fact}` : `${cap(t.name)}: not food, and no danger to a ${f.name}. ${t.fact}`;
  } else if (right === "flee") {
    lost = true;
    text = `${cap(t.name)} caught you! ${t.fact}`;
  } else if (choice === "eat" && t.hook) {
    lost = true;
    text = `Caught on a hook! ${t.fact}`;
  } else if (choice === "eat") {
    energy -= 1;
    text = `${cap(t.name)} isn't food for a ${f.name}. ${t.fact}`;
  } else if (right === "eat") {
    text = `That was a meal! ${t.fact}`;
  } else {
    energy -= 1;
    text = `No need to flee: ${t.name} is no danger to a ${f.name}. ${t.fact}`;
  }
  if (lost) lives -= 1;
  // Out of energy: too hungry to go on without a rest (a life).
  if (energy <= 0) {
    lives -= 1;
    energy = 5;
    lost = true;
    text += " You're starving: eat when food comes by!";
  }
  const isRight = choice === right;
  const streak = isRight ? lake.streak + 1 : 0;
  const score = lake.score + (isRight ? 1 : 0) + (isRight && streak % 5 === 0 ? 2 : 0);
  const over = lives <= 0;
  return { ...lake, lives, energy, score, streak, last: { choice, right: isRight, lost, text }, over };
}

/** On to the next encounter (or the end, after the last). */
export function swimOn(lake: Lake, random: Random): Lake {
  if (lake.over || !lake.last) return lake;
  const at = lake.at + 1;
  if (at >= ENCOUNTERS) return { ...lake, at, last: null, over: true, survived: true, score: lake.score + 5 };
  return { ...lake, at, thing: nextThing(lake.fish, random, lake.thing), last: null };
}

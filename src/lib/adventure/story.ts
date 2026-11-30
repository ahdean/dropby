/**
 * The story: a choose-your-own-adventure for two.
 *
 * Each player has a part of their own. Whoever started the adventure plays
 * the "first" part, their friend the "second". A scene is played either by one
 * of them alone (`who: "first"` or `"second"`), whenever they like, without
 * waiting for the other; or by both (`who: "both"`), a gate: the story stops
 * there until both have answered, and what happens then depends on the two
 * answers together (agreeing, or which two different answers) and changes
 * both heroes.
 *
 * Every answer also changes the hero of whoever gave it (`effects`). Some
 * answers set a hero on a road (`road`): a playstyle the story remembers. Some
 * are only open to pairs who are strong enough together (`together`). An
 * outcome can leave a note for later chapters (`flags`, e.g. rook: "forgiven").
 *
 * Writing more story: add scenes to SCENES and point a `next` at them. In the
 * words, {animal} is the reader's hero's animal ("mara"), {friend} the other
 * player's name and {friendAnimal} their hero's animal. In an outcome, {a} and
 * {b} are the two answers.
 */
import type { AttributeChange, AttributeId, Attributes } from "./attributes";
import type { BranchId } from "./skills";

/** "first": whoever started the adventure; "second": the friend they started it with. */
export type Role = "first" | "second";

/** Where each part of the story begins. */
export const START: Record<Role, string> = { first: "camp", second: "dawn" };

/** Roads: playstyles a story answer sets a hero on. */
export type RoadId = "kind" | "proud";

export const ROADS: Record<RoadId, { name: string; emoji: string; blurb: string; branch: BranchId }> = {
  kind: {
    name: "The Kind Road",
    emoji: "🕊️",
    blurb: "Forgave Rook. Leans toward Heart: kindness, and helping your partner.",
    branch: "heart",
  },
  proud: {
    name: "The Proud Road",
    emoji: "🔥",
    blurb: "Never forgave Rook. Leans toward Might: standing your ground, and winning.",
    branch: "might",
  },
};

export function isRoadId(value: unknown): value is RoadId {
  return value === "kind" || value === "proud";
}

export interface StoryChoice {
  id: string;
  label: string;
  /** Changes the hero of whoever picks it. */
  effects?: AttributeChange;
  /** Only offered to this player. (In a scene for both, each can have answers of their own; the same id for both counts as agreeing.) */
  role?: Role;
  /** Only for pairs whose two heroes together have at least this much. */
  together?: { attribute: AttributeId; min: number };
  /** Sets whoever picks it on this road. */
  road?: RoadId;
  /** In a scene played alone: what happens, shown with the next scene. */
  result?: string;
  /** The same, told to the other player when they read this part of the story ({friend} did it). */
  told?: string;
  /** In a scene played alone: where this answer leads, if not the scene's `next`. */
  next?: string | null;
}

export interface StoryOutcome {
  /**
   * When this outcome happens: both picked this choice ("agree:<id>"), these
   * two different choices ("<id>+<id>", either way round), any agreement
   * ("agree"), any disagreement ("disagree"), or anything ("any"). The first
   * that fits is used, most specific first.
   */
  when: string;
  text: string;
  /** Changes both heroes. */
  both?: AttributeChange;
  /** XP for each hero, and coins for the village. */
  xp?: number;
  coins?: number;
  /** Notes for later chapters. */
  flags?: Record<string, string>;
  /** The next scene for both, or null when the story so far ends. */
  next: string | null;
}

export interface StoryScene {
  id: string;
  chapter: string;
  title: string;
  /** Who plays it: one player alone, or both (the story waits for both answers). */
  who: Role | "both";
  text: string;
  /** In a scene for both: different words for each player. */
  textFor?: Partial<Record<Role, string>>;
  /** In a scene played alone: its words told to the other player, who reads it as {friend}'s part ("you" is the reader). */
  told?: string;
  choices: StoryChoice[];
  /** Played alone: the next scene (unless the answer says), and the XP for it (10 unless set). */
  next?: string | null;
  xp?: number;
  /** For both: what happens for each pair of answers. */
  outcomes?: StoryOutcome[];
}

const ISLAND = "Chapter 1 · The Island";
const VALLEY = "Chapter 2 · The Lantern Valley";

export const SCENES: readonly StoryScene[] = [
  // --- The first part: left behind on the island ------------------------------
  {
    id: "camp",
    chapter: ISLAND,
    title: "Camping on the island",
    who: "first",
    text: "You were small then: a young {animal} who had never spent a night away from home. Your best friend Rook sailed the two of you out to the little island in the middle of the lake. You fished all afternoon, built a crackling fire, and cooked what you caught for dinner. The biggest fish of the day is still sizzling on its stick.",
    told: "{friend} was small then: a young {friendAnimal} who had never spent a night away from home. Their best friend Rook sailed the two of them out to the little island in the middle of the lake. They fished all afternoon, built a crackling fire, and cooked what they caught for dinner. The biggest fish of the day is still sizzling on its stick.",
    choices: [
      { id: "give", label: "Give Rook the biggest fish", effects: { selflessness: 1 }, result: "Rook grins and eats it in four bites. Later you crawl into your own tent, warm and full, and fall asleep to the lapping of the water.", told: "{friend} gives Rook the biggest fish. Rook grins and eats it in four bites, and later they crawl into their own tents and fall asleep to the lapping of the water." },
      { id: "split", label: "Split it fairly down the middle", effects: { noble: 1 }, result: "Half each, to the last flake. Then off to your separate tents, and you fall asleep to the lapping of the water.", told: "{friend} splits it fairly down the middle, half each to the last flake. Then off to their separate tents, to sleep to the lapping of the water." },
      { id: "keep", label: "Keep it: you caught it", effects: { ambition: 1 }, result: "Rook sulks a little, then laughs it off. You fall asleep in your own tent, full and pleased with yourself.", told: "{friend} keeps it: they caught it. Rook sulks a little, then laughs it off, and {friend} falls asleep full and pleased." },
    ],
    next: "alone",
  },
  {
    id: "alone",
    chapter: ISLAND,
    title: "Left behind",
    who: "first",
    text: "Early next morning, while you slept, Rook's phone rang: a little emergency at home. Rook packed up in a rush and sailed away without waking you, and halfway across the lake your phone, left in the boat, slipped over the side and sank. You wake to silence. Rook's tent is gone. The boat is gone. And your phone is nowhere to be found.",
    told: "Early next morning, while {friend} slept, Rook's phone rang: a little emergency at home. Rook packed up in a rush and sailed away without waking them, and halfway across the lake {friend}'s phone, left in the boat, slipped over the side and sank. {friend} wakes to silence. Rook's tent is gone. The boat is gone. And their phone is nowhere to be found.",
    choices: [
      { id: "search", label: "Search every inch of camp for your phone", effects: { hardWorking: 1 }, result: "You turn out your bag, your tent and every bush, twice. No phone. It just isn't here.", told: "{friend} turns out their bag, their tent and every bush, twice. No phone." },
      { id: "shout", label: "Shout for Rook until your voice gives out", effects: { fearless: 1 }, result: "Your voice bounces back off the water. Nobody answers, and your phone is nowhere.", told: "{friend} shouts for Rook until their voice gives out. Nobody answers." },
      { id: "think", label: "Sit down and think it through", effects: { clever: 1 }, result: "Rook must have left in a hurry, and your phone went too. Nobody knows you're here. You'll have to find your own way home.", told: "{friend} sits down and thinks it through: Rook left in a hurry, the phone went too, and nobody knows they're here. They'll have to find their own way home." },
    ],
    next: "explore",
  },
  {
    id: "explore",
    chapter: ISLAND,
    title: "A way home?",
    who: "first",
    text: "There has to be a way home. You set off to explore: through the pines, over the rocks, along the pebbly shore. But wherever you go, there's water on every side. It really is an island.",
    told: "There has to be a way home. {friend} sets off to explore: through the pines, over the rocks, along the pebbly shore. But wherever they go, there's water on every side. It really is an island.",
    choices: [
      { id: "climb", label: "Climb the tallest rock and look around", effects: { fearless: 1 }, result: "From the top you can see the far shore, a long, long way off. Much too far to swim.", told: "{friend} climbs the tallest rock. The far shore is a long, long way off: much too far to swim." },
      { id: "shore", label: "Walk the whole shore, all the way round", effects: { resilient: 1 }, result: "It takes all morning. No bridge, no boat, nobody. Just water, and more water.", told: "{friend} walks the whole shore, all the way round. It takes all morning. No bridge, no boat, nobody." },
      { id: "raft", label: "Drag driftwood together for a raft", effects: { inventive: 1 }, result: "You lash some logs together with vines. It sinks the moment you sit on it. Still: a good idea.", told: "{friend} lashes some driftwood together with vines. It sinks the moment they sit on it. Still: a good idea." },
    ],
    next: "sharp",
  },
  {
    id: "sharp",
    chapter: ISLAND,
    title: "Something sharp",
    who: "first",
    text: "Ouch! Something sharp, hidden in the sand, bites into your foot. It's bleeding, and it really hurts.",
    told: "Ouch! Something sharp, hidden in the sand, bites into {friend}'s foot. It's bleeding, and it really hurts.",
    choices: [
      { id: "wash", label: "Wash it in the lake and wrap it in your sock", effects: { clever: 1 }, result: "Cold water, a clean(ish) sock, a tight knot. It still stings, but you can walk.", told: "{friend} washes it in the lake and wraps it in a sock. It still stings, but they can walk." },
      { id: "grit", label: "Grit your teeth and keep going", effects: { resilient: 1 }, result: "You limp on, one step at a time. It hurts, but you don't stop.", told: "{friend} grits their teeth and limps on, one step at a time." },
      { id: "crutch", label: "Make a walking stick from a branch", effects: { inventive: 1 }, result: "A forked branch makes a fine crutch. You hobble on, rather pleased with it.", told: "{friend} makes a crutch from a forked branch and hobbles on, rather pleased with it." },
    ],
    next: "chased",
  },
  {
    id: "chased",
    chapter: ISLAND,
    title: "Chased!",
    who: "first",
    text: "You wander too close to a nest in the reeds. An enormous goose rears up, hissing, wings spread wide, and charges straight at you.",
    told: "{friend} wanders too close to a nest in the reeds. An enormous goose rears up, hissing, wings spread wide, and charges straight at them.",
    choices: [
      { id: "run", label: "Run!", effects: { fast: 1 }, result: "You run faster than you've ever run, sore foot and all. The goose gives up at the trees, honking rudely.", told: "{friend} runs faster than they've ever run, sore foot and all. The goose gives up at the trees, honking rudely." },
      { id: "stand", label: "Stand your ground and flap right back", effects: { fearless: 1 }, result: "You puff yourself up and flap your arms. The goose stops, stares, and decides you're not worth it.", told: "{friend} puffs up and flaps right back. The goose stops, stares, and decides they're not worth it." },
      { id: "back", label: "Back away slowly: it's guarding its eggs", effects: { compassion: 1 }, result: "Slowly, slowly, you back away. The goose settles down on its nest and lets you go.", told: "{friend} backs away slowly. The goose settles down on its eggs and lets them go." },
    ],
    next: "pole",
  },
  {
    id: "pole",
    chapter: ISLAND,
    title: "The broken pole",
    who: "first",
    text: "By afternoon you're starving. You limp back to camp, find your old fishing pole and cast out. Something bites, a big one, and with a loud crack the pole snaps in two. The fish is gone.",
    told: "By afternoon {friend} is starving. They limp back to camp, find their old fishing pole and cast out. Something bites, a big one, and with a loud crack the pole snaps in two. The fish is gone.",
    choices: [
      { id: "mend", label: "Mend it with fishing line and a stick", effects: { inventive: 1 }, result: "Your mended pole wobbles and bends and catches nothing but weed. At least it holds together.", told: "{friend} mends it with fishing line and a stick. It catches nothing but weed." },
      { id: "hands", label: "Wade in and try to catch one with your hands", effects: { hardWorking: 1 }, result: "An hour in the cold water. You touch a fish twice. You catch none.", told: "{friend} wades in to catch one by hand. An hour in the cold water, and not one fish." },
      { id: "berries", label: "Look for berries instead", effects: { clever: 1 }, result: "A handful of sour berries. Better than nothing. Just.", told: "{friend} finds a handful of sour berries. Better than nothing. Just." },
    ],
    next: "night",
  },
  {
    id: "night",
    chapter: ISLAND,
    title: "Alone by the fire",
    who: "first",
    text: "Night comes. The fire is down to embers, your foot throbs and your tummy rumbles. You curl up by the ashes, tired and hungry and sad, wishing more than anything that you were home.",
    told: "Night comes. The fire is down to embers, {friend}'s foot throbs and their tummy rumbles. They curl up by the ashes, tired and hungry and sad, wishing more than anything that they were home.",
    choices: [
      { id: "promise", label: "Promise yourself you'll get home, somehow", effects: { ambition: 1 }, result: "\"Tomorrow,\" you whisper. \"Tomorrow I'll find a way.\" Then you fall asleep.", told: "\"Tomorrow,\" {friend} whispers. \"Tomorrow I'll find a way.\" Then they fall asleep." },
      { id: "cry", label: "Have a good cry: it's allowed", effects: { honesty: 1 }, result: "You cry until you're all cried out, and then, at last, you sleep.", told: "{friend} cries until they're all cried out, and then, at last, sleeps." },
      { id: "stars", label: "Count the stars until you fall asleep", effects: { resilient: 1 }, result: "You get to two hundred and twelve. Then you're fast asleep.", told: "{friend} counts the stars, gets to two hundred and twelve, and falls fast asleep." },
    ],
    next: "breakfast",
  },

  // --- The second part: the boat that came in the morning ----------------------
  {
    id: "dawn",
    chapter: ISLAND,
    title: "Dawn on the lake",
    who: "second",
    text: "You were small then too: a young {animal} who loved nothing more than early mornings on the water. Today your gran has taken you out in her old sailboat before sunrise, to catch breakfast.",
    told: "Meanwhile, the next morning: {friend} was small then too, a young {friendAnimal} who loved nothing more than early mornings on the water. Today their gran has taken them out in her old sailboat before sunrise, to catch breakfast.",
    choices: [
      { id: "steer", label: "Take the tiller and sail her yourself", effects: { ambition: 1 }, result: "Gran lets you steer while she fishes. You only nearly hit one rock, and by sunrise there are three fish in the bucket.", told: "Gran lets {friend} steer while she fishes. By sunrise there are three fish in the bucket." },
      { id: "fish", label: "Fish off the back of the boat", effects: { hardWorking: 1 }, result: "Patience pays: three fat fish, flapping in the bucket.", told: "{friend} fishes off the back: three fat fish, flapping in the bucket." },
      { id: "watch", label: "Keep watch from the front", effects: { clever: 1 }, result: "You spot everything: herons, a sunken log, and a thin curl of smoke on the island. Gran fills the bucket with fish.", told: "{friend} keeps watch from the front and spots a thin curl of smoke on the island, while Gran fills the bucket with fish." },
    ],
    next: "smoke",
  },
  {
    id: "smoke",
    chapter: ISLAND,
    title: "Smoke on the island",
    who: "second",
    text: "Gran pulls the boat up on the island's beach to cook breakfast. Up among the pines, a thin trail of smoke is rising from somebody's campfire. But there's no other boat on the beach.",
    told: "Gran pulls the boat up on the island's beach to cook breakfast. Up among the pines, {friend} spots a thin trail of smoke rising from your campfire. But there's no other boat on the beach.",
    choices: [
      { id: "go", label: "Go and see who's there", effects: { fearless: 1 }, result: "You grab a fish from the bucket, just in case, and creep up the path.", told: "{friend} grabs a fish and creeps up the path." },
      { id: "tell", label: "Tell Gran first, then go", effects: { honesty: 1 }, result: "\"Go on, then,\" says Gran, \"and take them a fish.\" You head up the path.", told: "\"Go on, then,\" says Gran, \"and take them a fish.\" {friend} heads up the path." },
      { id: "fish", label: "Wrap up a fish, in case someone's hungry", effects: { selflessness: 1 }, result: "You wrap the biggest fish in a leaf and carry it up the path.", told: "{friend} wraps the biggest fish in a leaf and carries it up the path." },
    ],
    next: "camper",
  },
  {
    id: "camper",
    chapter: ISLAND,
    title: "The sleeping camper",
    who: "second",
    text: "At the top of the path is a tiny camp: one tent, a dead fire, a fishing pole snapped in two. A young {friendAnimal} is curled up asleep by the ashes, with a sock tied round one foot. It looks like they've had a terrible day.",
    told: "At the top of the path, {friend} finds a tiny camp: one tent, a dead fire, a fishing pole snapped in two. And you, curled up asleep by the ashes, with a sock tied round one foot.",
    choices: [
      { id: "fire", label: "Get the fire going and cook the fish", effects: { inventive: 1 }, result: "You blow on the embers until the flames come back, and soon the fish is sizzling.", told: "{friend} blows on the embers until the flames come back, and soon the fish is sizzling." },
      { id: "wait", label: "Sit down quietly and wait for them to wake", effects: { compassion: 1 }, result: "You sit down beside them with the fish, and wait.", told: "{friend} sits down beside you with the fish, and waits." },
      { id: "wake", label: "Wake them gently", effects: { noble: 1 }, result: "You touch their shoulder, very gently.", told: "{friend} touches your shoulder, very gently." },
    ],
    next: "breakfast",
  },

  // --- Together ----------------------------------------------------------------
  {
    id: "breakfast",
    chapter: ISLAND,
    title: "Breakfast",
    who: "both",
    text: "Two young adventurers, one fish and a campfire.",
    textFor: {
      first: "You wake to the smell of fish cooking. A young {friendAnimal} you've never seen before is crouched by your fire, holding out a fish on a stick. \"I'm {friend},\" they say. \"You look hungry.\"",
      second: "The young {friendAnimal} blinks awake and stares at you as if you'd dropped out of the sky. You hold out the fish. \"Hungry?\"",
    },
    choices: [
      { id: "thanks", label: "Take it, and say thank you", role: "first", effects: { noble: 1 } },
      { id: "story", label: "Tell them everything that happened", role: "first", effects: { honesty: 1 } },
      { id: "home", label: "Ask if they can get you home", role: "first", effects: { clever: 1 } },
      { id: "share", label: "Share your whole breakfast", role: "second", effects: { selflessness: 1 } },
      { id: "ask", label: "Ask what happened to them", role: "second", effects: { compassion: 1 } },
      { id: "invite", label: "Invite them to sail home with you", role: "second", effects: { noble: 1 } },
    ],
    outcomes: [
      {
        when: "story+ask",
        text: "You talk all through breakfast: Rook and the phone, the sharp thing in the sand, the goose. By the last bite you feel as if you've known each other for years. Then the two of you walk down to the boat that came in that morning, and sail away across the lake: friends.",
        both: { compassion: 1, honesty: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "home+invite",
        text: "\"Can you get me home?\" \"Come home with us!\" You both say it at once, and laugh. After breakfast the two of you walk down to the boat that came in that morning, and sail away across the lake: friends.",
        both: { noble: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "thanks+share",
        text: "A fish for you, and a fish for you, and another for you. Breakfast turns into a feast. Then the two of you walk down to the boat that came in that morning, and sail away across the lake: friends.",
        both: { selflessness: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "any",
        text: "You eat breakfast together by the fire: crispy fish, warm paws, and for the first time since yesterday everything feels all right. Then the two of you walk down to the boat that came in that morning, and sail away across the lake: friends.",
        both: { compassion: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
    ],
  },
  {
    id: "rook",
    chapter: ISLAND,
    title: "Running into Rook",
    who: "both",
    text: "Back home, you run into Rook.",
    textFor: {
      first:
        "Back home, the very next day, you turn a corner with your new friend {friend} and there's Rook. Rook goes a bit red. \"Oops, sorry. There was a little emergency, and I was in a rush. Oh, and I think I dropped your phone in the lake.\"",
      second:
        "Back home, the very next day, you and your new friend turn a corner and run straight into Rook: the one who left them on the island. Rook goes a bit red and mumbles, \"Oops, sorry.\"",
    },
    choices: [
      { id: "forgive", label: "Forgive Rook, and let it go", role: "first", effects: { compassion: 2, selflessness: 1, noble: 1 }, road: "kind" },
      { id: "mad", label: "Stay mad, and ditch Rook as a friend", role: "first", effects: { fearless: 2, ambition: 2, strong: 1, compassion: -1 }, road: "proud" },
      { id: "forgive", label: "Let it go: everyone makes mistakes", role: "second", effects: { compassion: 2, selflessness: 1, noble: 1 }, road: "kind" },
      { id: "mad", label: "Stand by your friend: nobody leaves a friend behind", role: "second", effects: { fearless: 2, ambition: 2, strong: 1, compassion: -1 }, road: "proud" },
    ],
    outcomes: [
      {
        when: "agree:forgive",
        text: "You both let it go. Rook can hardly believe it, and promises never, ever to leave anyone behind again. Maybe Rook is a friend worth keeping after all.",
        both: { noble: 1 },
        xp: 50,
        coins: 15,
        flags: { rook: "forgiven" },
        next: "fog",
      },
      {
        when: "agree:mad",
        text: "You both turn your backs and walk away. Rook watches you go, and something hard comes into Rook's face. You haven't seen the last of Rook.",
        both: { fearless: 1 },
        xp: 50,
        coins: 15,
        flags: { rook: "rival" },
        next: "fog",
      },
      {
        when: "disagree",
        text: "You don't agree about Rook. Rook stands there, not knowing whether to stay or go, and in the end just goes. You argue about it all the way home, and you're still friends at the end of it.",
        both: { honesty: 1 },
        xp: 50,
        coins: 15,
        flags: { rook: "unsure" },
        next: "fog",
      },
    ],
  },

  // --- Chapter 2 ---------------------------------------------------------------
  {
    id: "fog",
    chapter: VALLEY,
    who: "both",
    title: "Lanterns in the fog",
    text: "A few summers later, old enough to go adventuring on your own, the two of you wake side by side at the edge of the Lantern Valley. Every lantern in the valley has gone dark, and fog fills the fields. An old keeper, leaning on her stick, asks if you'll help light them again.",
    choices: [
      { id: "promise", label: "Promise to relight every lantern", effects: { noble: 1, ambition: 1 } },
      { id: "home", label: "Walk the keeper home first", effects: { compassion: 1 } },
      { id: "ask", label: "Ask what's in it for you", effects: { ambition: 1, honesty: 1 } },
    ],
    outcomes: [
      { when: "agree:promise", text: "Two promises in one breath. The keeper smiles and hands you her lantern key.", both: { noble: 1 }, xp: 30, next: "bridge" },
      { when: "agree:home", text: "You walk her home through the fog. She sends you off with bread and a map of the valley.", both: { compassion: 1 }, xp: 30, coins: 10, next: "bridge" },
      { when: "agree:ask", text: "The keeper laughs: \"Honest, at least!\" She offers a coin for every lantern lit.", coins: 20, xp: 20, next: "bridge" },
      { when: "disagree", text: "You see it differently ({a}, {b}) and talk it over on the road. By the time the fog lifts a little, you understand each other better.", both: { honesty: 1 }, xp: 25, next: "bridge" },
    ],
  },
  {
    id: "bridge",
    chapter: VALLEY,
    who: "both",
    title: "The broken bridge",
    text: "The path to the first lantern crosses a deep river. The rope bridge hangs in two pieces, swaying over the water.",
    choices: [
      { id: "repair", label: "Repair it properly", effects: { hardWorking: 1 } },
      { id: "jump", label: "Take a run and jump", effects: { fearless: 1 } },
      { id: "search", label: "Look for another way", effects: { clever: 1 } },
      { id: "build", label: "Rig a pulley across", effects: { inventive: 1 }, together: { attribute: "inventive", min: 12 } },
    ],
    outcomes: [
      { when: "agree:repair", text: "It takes all afternoon, but the bridge is better than new. The farmers on the far side cheer.", both: { hardWorking: 1, resilient: 1 }, xp: 35, coins: 15, next: "purse" },
      { when: "agree:jump", text: "You both leap. One of you lands, one of you lands in the river. Wet, but laughing.", both: { fearless: 1 }, xp: 30, next: "purse" },
      { when: "agree:search", text: "Half a mile upstream: stepping stones. Dry feet and a shortcut.", both: { clever: 1 }, xp: 30, next: "purse" },
      { when: "agree:build", text: "Your pulley zips you both across, and stays there for everyone after you.", both: { inventive: 1, selflessness: 1 }, xp: 40, coins: 10, next: "purse" },
      { when: "repair+jump", text: "One jumps ahead to hold the far rope while the other ties the knots. Teamwork, of a sort.", both: { selflessness: 1 }, xp: 30, next: "purse" },
      { when: "disagree", text: "You try both ways ({a}, {b}). It takes longer, but you're across, together.", both: { resilient: 1 }, xp: 25, next: "purse" },
    ],
  },
  {
    id: "purse",
    chapter: VALLEY,
    who: "both",
    title: "The merchant's purse",
    text: "On the far bank a merchant's cart rattles past, and a fat purse of coins drops into the mud behind it.",
    choices: [
      { id: "return", label: "Run after the cart and return it", effects: { honesty: 2 } },
      { id: "keep", label: "Keep it: the village needs coins", effects: { ambition: 1, honesty: -2 } },
      { id: "reward", label: "Return it, and ask for a reward", effects: { honesty: 1, ambition: 1 } },
    ],
    outcomes: [
      { when: "agree:return", text: "The merchant is so grateful she tells everyone in the valley about you.", both: { noble: 1, honesty: 1 }, xp: 35, coins: 5, next: "wolves" },
      { when: "agree:keep", text: "Forty coins for the village. Neither of you mentions it again.", both: { honesty: -1 }, coins: 40, xp: 15, next: "wolves" },
      { when: "agree:reward", text: "She pays you a fair reward, and respects you for asking.", coins: 20, xp: 25, next: "wolves" },
      { when: "return+keep", text: "An argument in the mud. In the end the purse goes back, and the one who wanted to keep it feels better than expected.", both: { honesty: 1 }, xp: 25, next: "wolves" },
      { when: "disagree", text: "You meet in the middle ({a}, {b}). The merchant gives a small reward.", coins: 10, xp: 25, next: "wolves" },
    ],
  },
  {
    id: "wolves",
    chapter: VALLEY,
    who: "both",
    title: "Wolves at the farm",
    text: "Night falls at a lonely farm. Wolves are circling the sheep pen, eyes glowing in the dark.",
    choices: [
      { id: "guard", label: "Stand guard at the gate", effects: { fearless: 1, strong: 1 } },
      { id: "fence", label: "Build a taller fence, fast", effects: { inventive: 1, hardWorking: 1 } },
      { id: "lead", label: "Lead the sheep to the barn", effects: { compassion: 1, clever: 1 } },
      { id: "talk", label: "Talk to the wolves", effects: { compassion: 2 }, together: { attribute: "compassion", min: 14 } },
    ],
    outcomes: [
      { when: "agree:guard", text: "Back to back at the gate until dawn. The wolves give up and slink away.", both: { fearless: 1, resilient: 1 }, xp: 40, next: "runes" },
      { when: "agree:talk", text: "The wolves were only hungry. You share your bread, and they leave the sheep alone, for good.", both: { compassion: 1, selflessness: 1 }, xp: 50, next: "runes" },
      { when: "guard+lead", text: "One holds the gate while the other leads the flock to safety. Not a single sheep lost.", both: { selflessness: 1 }, xp: 45, coins: 15, next: "runes" },
      { when: "fence+guard", text: "One builds while the other keeps watch. By midnight the fence is up and the wolves are gone.", both: { hardWorking: 1 }, xp: 45, coins: 10, next: "runes" },
      { when: "agree", text: "You work as one. The farmer can't stop thanking you.", both: { noble: 1 }, xp: 40, coins: 10, next: "runes" },
      { when: "disagree", text: "Two plans at once ({a}, {b}): chaos, then somehow it works.", both: { resilient: 1 }, xp: 35, next: "runes" },
    ],
  },
  {
    id: "runes",
    chapter: VALLEY,
    who: "both",
    title: "The rune door",
    text: "The first lantern stands in a tower with an old stone door. It's covered in glowing runes, and it's locked.",
    choices: [
      { id: "read", label: "Read the runes", effects: { clever: 1 }, together: { attribute: "clever", min: 14 } },
      { id: "force", label: "Force it open", effects: { strong: 1, noble: -1 } },
      { id: "wait", label: "Wait for the keeper's help", effects: { resilient: 1, honesty: 1 } },
      { id: "climb", label: "Climb to the window", effects: { fast: 1, fearless: 1 } },
    ],
    outcomes: [
      { when: "agree:read", text: "The runes are a riddle, and between you, you solve it. The door swings open by itself.", both: { clever: 1, honesty: 1 }, xp: 50, next: "lantern" },
      { when: "agree:force", text: "Crack. The door gives way, and so does a bit of the tower's history.", both: { strong: 1 }, xp: 35, next: "lantern" },
      { when: "agree:climb", text: "Up the ivy, in through the window, down the stairs to open the door from inside.", both: { fast: 1 }, xp: 40, next: "lantern" },
      { when: "agree:wait", text: "The keeper arrives at dawn with the key, impressed by your patience.", both: { resilient: 1 }, xp: 35, coins: 10, next: "lantern" },
      { when: "disagree", text: "You each try your own way ({a}, {b}); the second try works.", both: { inventive: 1 }, xp: 35, next: "lantern" },
    ],
  },
  {
    id: "lantern",
    chapter: VALLEY,
    who: "both",
    title: "The first lantern",
    text: "At the top of the tower stands the first great lantern. One spark from one of you will light it, and the whole valley will see.",
    choices: [
      { id: "friend", label: "Let your friend light it", effects: { selflessness: 2 } },
      { id: "self", label: "Light it yourself", effects: { ambition: 1, fearless: 1 } },
      { id: "together", label: "Light it together", effects: { compassion: 1, noble: 1 } },
    ],
    outcomes: [
      { when: "agree:friend", text: "\"You do it.\" \"No, you!\" In the end you both laugh so hard the lantern lights itself.", both: { selflessness: 1, compassion: 1 }, xp: 60, coins: 20, next: null },
      { when: "agree:together", text: "Two hands, one spark. The lantern blazes and the fog rolls back from the whole valley.", both: { noble: 1, compassion: 1 }, xp: 60, coins: 20, next: null },
      { when: "friend+self", text: "One steps back, one steps up. A gift given and taken: the lantern blazes.", both: { selflessness: 1 }, xp: 55, coins: 20, next: null },
      { when: "agree:self", text: "You both reach for it at once, and bump heads. The lantern lights anyway, a little crooked.", both: { ambition: 1 }, xp: 50, coins: 20, next: null },
      { when: "any", text: "The lantern blazes, and the valley sees it for miles.", xp: 50, coins: 20, next: null },
    ],
  },
];

export function scene(id: string | null | undefined): StoryScene | undefined {
  return SCENES.find((s) => s.id === id);
}

/** Does this player play this scene (it's theirs, or it's for both)? */
export function playsIn(s: StoryScene, role: Role): boolean {
  return s.who === "both" || s.who === role;
}

/** The answers this player is offered. */
export function choicesFor(s: StoryScene, role: Role): StoryChoice[] {
  return s.choices.filter((c) => !c.role || c.role === role);
}

/** The scene's words for this player. */
export function sceneText(s: StoryScene, role: Role): string {
  return s.textFor?.[role] ?? s.text;
}

/** Is this answer open to the pair (heroes' attributes added together)? */
export function choiceOpen(choice: StoryChoice, togetherAttributes: Attributes): boolean {
  return !choice.together || togetherAttributes[choice.together.attribute] >= choice.together.min;
}

/** The outcome for two answers: exact pair first, then agreement on that answer, then any agreement or disagreement, then anything. */
export function outcomeFor(s: StoryScene, first: string, second: string): StoryOutcome {
  const agree = first === second;
  const tries = agree ? [`agree:${first}`, "agree", "any"] : [`${first}+${second}`, `${second}+${first}`, "disagree", "any"];
  for (const when of tries) {
    const found = s.outcomes?.find((o) => o.when === when);
    if (found) return found;
  }
  return { when: "any", text: "You carry on together.", next: null };
}

/** An outcome's words, with the two answers ({a}, {b}) filled in. */
export function outcomeText(outcome: StoryOutcome, first: string, second: string): string {
  return outcome.text.replace("{a}", first.toLowerCase()).replace("{b}", second.toLowerCase());
}

/** Story words for one reader: {animal}, {friend} and {friendAnimal} filled in. */
export function fillIn(text: string, words: { animal: string; friend: string; friendAnimal: string }): string {
  return text.replaceAll("{animal}", words.animal).replaceAll("{friendAnimal}", words.friendAnimal).replaceAll("{friend}", words.friend);
}

/**
 * The whole story in reading order, the same for both players: the first
 * part, then the second, then on from where the two meet. (Each player
 * reads it all; they only answer in their own part and the scenes for both.)
 */
export const ORDER: readonly string[] = (() => {
  const order: string[] = [];
  const nextOf = (s: StoryScene): string | null =>
    s.who === "both" ? (s.outcomes?.[0]?.next ?? null) : s.choices[0]?.next !== undefined ? (s.choices[0].next ?? null) : (s.next ?? null);
  /** Follow the story from a scene; stop before a scene for both (returning it) when asked. */
  const walk = (from: string | null, stopAtBoth: boolean): string | null => {
    let id = from;
    while (id && !order.includes(id)) {
      const s = scene(id);
      if (!s) return null;
      if (stopAtBoth && s.who === "both") return id;
      order.push(id);
      id = nextOf(s);
    }
    return null;
  };
  const meeting = walk(START.first, true);
  walk(START.second, true);
  walk(meeting, false);
  return order;
})();

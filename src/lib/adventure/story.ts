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
    text: "You're a young {animal}, camping on a lake island with your best friend Rook. The day's biggest fish sizzles on the fire.",
    told: "{friend} is a young {friendAnimal}, camping on a lake island with their best friend Rook. The day's biggest fish sizzles on the fire.",
    choices: [
      { id: "give", label: "Give Rook the biggest fish", effects: { selflessness: 1 }, result: "Rook gobbles it, and you sleep warm and full.", told: "{friend} gives Rook the fish." },
      { id: "split", label: "Split it fairly down the middle", effects: { noble: 1 }, result: "Half each, to the last flake. Then off to sleep.", told: "{friend} splits it fairly." },
      { id: "keep", label: "Keep it: you caught it", effects: { ambition: 1 }, result: "Rook sulks, then laughs it off. You sleep full and pleased.", told: "{friend} keeps it. Rook sulks, then laughs it off." },
    ],
    next: "alone",
  },
  {
    id: "alone",
    chapter: ISLAND,
    title: "Left behind",
    who: "first",
    text: "At dawn Rook gets an urgent call and sails home without waking you, your phone still in the boat. You wake alone, stranded.",
    told: "At dawn Rook gets an urgent call and sails home without waking {friend}, their phone still in the boat. {friend} wakes alone, stranded.",
    choices: [
      { id: "search", label: "Search the camp for your phone", effects: { hardWorking: 1 }, result: "You search everything twice. No phone.", told: "{friend} searches everything twice. No phone." },
      { id: "shout", label: "Shout for Rook", effects: { fearless: 1 }, result: "Only your echo answers.", told: "{friend} shouts for Rook. Only an echo answers." },
      { id: "think", label: "Sit down and think it through", effects: { clever: 1 }, result: "Nobody knows you're here. You'll have to get home yourself.", told: "{friend} works it out: nobody knows they're here." },
    ],
    next: "explore",
  },
  {
    id: "explore",
    chapter: ISLAND,
    title: "A way home?",
    who: "first",
    text: "You explore: pines, rocks, and water on every side. It's an island.",
    told: "{friend} explores: water on every side. It's an island.",
    choices: [
      { id: "climb", label: "Climb the tallest rock", effects: { fearless: 1 }, result: "The far shore is much too far to swim.", told: "{friend} climbs the tallest rock. The shore's too far to swim." },
      { id: "shore", label: "Walk the whole shore", effects: { resilient: 1 }, result: "All morning, and no bridge, no boat, nobody.", told: "{friend} walks the whole shore. No bridge, no boat, nobody." },
      { id: "raft", label: "Build a driftwood raft", effects: { inventive: 1 }, result: "It sinks the moment you sit on it. Still: a good idea.", told: "{friend}'s driftwood raft sinks at once." },
    ],
    next: "sharp",
  },
  {
    id: "sharp",
    chapter: ISLAND,
    title: "Something sharp",
    who: "first",
    text: "Ouch! Something sharp in the sand cuts your foot.",
    told: "Ouch! Something sharp in the sand cuts {friend}'s foot.",
    choices: [
      { id: "wash", label: "Wash it and wrap it in your sock", effects: { clever: 1 }, result: "It stings, but you can walk.", told: "{friend} washes it and wraps it in a sock." },
      { id: "grit", label: "Grit your teeth and keep going", effects: { resilient: 1 }, result: "You limp on. It hurts, but you don't stop.", told: "{friend} grits their teeth and limps on." },
      { id: "crutch", label: "Make a walking stick from a branch", effects: { inventive: 1 }, result: "A forked branch makes a fine crutch.", told: "{friend} hobbles on with a branch for a crutch." },
    ],
    next: "chased",
  },
  {
    id: "chased",
    chapter: ISLAND,
    title: "Chased!",
    who: "first",
    text: "Too near a nest! A huge goose charges, hissing.",
    told: "{friend} gets too near a nest. A huge goose charges, hissing.",
    choices: [
      { id: "run", label: "Run!", effects: { fast: 1 }, result: "Sore foot and all, you outrun it.", told: "{friend} outruns the goose, sore foot and all." },
      { id: "stand", label: "Stand your ground and flap right back", effects: { fearless: 1 }, result: "The goose stops, stares, and decides you're not worth it.", told: "{friend} flaps back, and the goose gives up." },
      { id: "back", label: "Back away slowly: it's guarding its eggs", effects: { compassion: 1 }, result: "The goose settles on its nest and lets you go.", told: "{friend} backs away, and the goose lets them go." },
    ],
    next: "pole",
  },
  {
    id: "pole",
    chapter: ISLAND,
    title: "The broken pole",
    who: "first",
    text: "Starving, you cast your old pole. A big fish bites, and crack: the pole snaps.",
    told: "Starving, {friend} casts an old pole. A fish bites, and crack: it snaps.",
    choices: [
      { id: "mend", label: "Mend it with a stick", effects: { inventive: 1 }, result: "It holds, but catches only weed.", told: "{friend}'s mended pole catches only weed." },
      { id: "hands", label: "Catch one with your hands", effects: { hardWorking: 1 }, result: "An hour in cold water. No fish.", told: "{friend} wades in for an hour. No fish." },
      { id: "berries", label: "Look for berries instead", effects: { clever: 1 }, result: "Sour berries. Better than nothing. Just.", told: "{friend} finds sour berries. Better than nothing." },
    ],
    next: "night",
  },
  {
    id: "night",
    chapter: ISLAND,
    title: "Alone by the fire",
    who: "first",
    text: "Night falls. Sore and hungry, you curl up by the embers, wishing you were home.",
    told: "Night falls. Sore and hungry, {friend} curls up by the embers, wishing they were home.",
    choices: [
      { id: "promise", label: "Promise yourself you'll get home, somehow", effects: { ambition: 1 }, result: "\"Tomorrow I'll find a way,\" you whisper, and sleep.", told: "\"Tomorrow I'll find a way,\" {friend} whispers, and sleeps." },
      { id: "cry", label: "Have a good cry: it's allowed", effects: { honesty: 1 }, result: "You cry it all out, and at last you sleep.", told: "{friend} cries it all out, then sleeps." },
      { id: "stars", label: "Count the stars", effects: { resilient: 1 }, result: "You reach two hundred and twelve, then sleep.", told: "{friend} reaches two hundred and twelve stars, then sleeps." },
    ],
    next: "breakfast",
  },

  // --- The second part: the boat that came in the morning ----------------------
  {
    id: "dawn",
    chapter: ISLAND,
    title: "Dawn on the lake",
    who: "second",
    text: "You're a young {animal} too, out sailing with Gran before sunrise to catch breakfast.",
    told: "Next morning {friend}, a young {friendAnimal}, sails out with Gran to catch breakfast.",
    choices: [
      { id: "steer", label: "Steer the boat yourself", effects: { ambition: 1 }, result: "You steer; Gran lands three fish.", told: "{friend} steers while Gran lands three fish." },
      { id: "fish", label: "Fish off the back", effects: { hardWorking: 1 }, result: "Patience pays: three fat fish.", told: "{friend} catches three fat fish." },
      { id: "watch", label: "Keep watch from the front", effects: { clever: 1 }, result: "You spot smoke on the island.", told: "{friend} spots smoke on the island." },
    ],
    next: "smoke",
  },
  {
    id: "smoke",
    chapter: ISLAND,
    title: "Smoke on the island",
    who: "second",
    text: "Gran lands on the island. Smoke rises from the pines, yet there's no other boat.",
    told: "Gran lands on the island, and {friend} spots smoke from your campfire.",
    choices: [
      { id: "go", label: "Go and see who's there", effects: { fearless: 1 }, result: "You grab a fish and creep up the path.", told: "{friend} grabs a fish and creeps up the path." },
      { id: "tell", label: "Tell Gran first, then go", effects: { honesty: 1 }, result: "\"Take them a fish,\" says Gran. Up the path you go.", told: "{friend} tells Gran, then heads up." },
      { id: "fish", label: "Bring a fish, in case they're hungry", effects: { selflessness: 1 }, result: "You carry the biggest fish up the path.", told: "{friend} brings the biggest fish." },
    ],
    next: "camper",
  },
  {
    id: "camper",
    chapter: ISLAND,
    title: "The sleeping camper",
    who: "second",
    text: "Up top: a dead fire, a snapped pole, and a young {friendAnimal} asleep by the ashes, a sock round one foot.",
    told: "Up top, {friend} finds a dead fire, a snapped pole, and you, asleep.",
    choices: [
      { id: "fire", label: "Get the fire going and cook the fish", effects: { inventive: 1 }, result: "You coax the embers back to life, and the fish sizzles.", told: "{friend} gets the fire going." },
      { id: "wait", label: "Wait quietly for them to wake", effects: { compassion: 1 }, result: "You sit beside them with the fish, and wait.", told: "{friend} sits beside you with the fish, and waits." },
      { id: "wake", label: "Wake them gently", effects: { noble: 1 }, result: "You gently touch their shoulder.", told: "{friend} gently touches your shoulder." },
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
      first: "You wake to the smell of fish. A young {friendAnimal} holds one out: \"I'm {friend}. Hungry?\"",
      second: "The {friendAnimal} blinks awake. You hold out the fish: \"Hungry?\"",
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
        text: "You talk all breakfast: Rook, the phone, the goose. By the last bite you're old friends, and you sail home together.",
        both: { compassion: 1, honesty: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "home+invite",
        text: "\"Can you get me home?\" \"Come with us!\" You both laugh, and sail home together: friends.",
        both: { noble: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "thanks+share",
        text: "A fish for you, and you, and you: a feast! Then you sail home together: friends.",
        both: { selflessness: 1 },
        xp: 40,
        coins: 10,
        next: "rook",
      },
      {
        when: "any",
        text: "Crispy fish by the fire, and all is well again. Then you sail home together: friends.",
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
        "Next day you and {friend} run into Rook, who goes red: \"Oops, sorry. There was an emergency, and I lost your phone.\"",
      second:
        "Next day you meet Rook, who left your new friend on the island. Rook goes red: \"Oops, sorry.\"",
    },
    choices: [
      { id: "forgive", label: "Forgive Rook, and let it go", role: "first", effects: { compassion: 2, selflessness: 1, noble: 1 }, road: "kind" },
      { id: "mad", label: "Stay mad and ditch Rook", role: "first", effects: { fearless: 2, ambition: 2, strong: 1, compassion: -1 }, road: "proud" },
      { id: "forgive", label: "Let it go: everyone makes mistakes", role: "second", effects: { compassion: 2, selflessness: 1, noble: 1 }, road: "kind" },
      { id: "mad", label: "Stand by your friend", role: "second", effects: { fearless: 2, ambition: 2, strong: 1, compassion: -1 }, road: "proud" },
    ],
    outcomes: [
      {
        when: "agree:forgive",
        text: "You both let it go. Rook promises never to leave anyone behind again.",
        both: { noble: 1 },
        xp: 50,
        coins: 15,
        flags: { rook: "forgiven" },
        next: "fog",
      },
      {
        when: "agree:mad",
        text: "You both walk away. You haven't seen the last of Rook.",
        both: { fearless: 1 },
        xp: 50,
        coins: 15,
        flags: { rook: "rival" },
        next: "fog",
      },
      {
        when: "disagree",
        text: "You disagree about Rook, who just leaves. You argue all the way home, still friends.",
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
    text: "Years later, you reach the Lantern Valley. Its lanterns are dark; an old keeper asks you to relight them.",
    choices: [
      { id: "promise", label: "Promise to relight every lantern", effects: { noble: 1, ambition: 1 } },
      { id: "home", label: "Walk the keeper home first", effects: { compassion: 1 } },
      { id: "ask", label: "Ask what's in it for you", effects: { ambition: 1, honesty: 1 } },
    ],
    outcomes: [
      { when: "agree:promise", text: "Two promises at once. The keeper hands you her key.", both: { noble: 1 }, xp: 30, next: "bridge" },
      { when: "agree:home", text: "You walk her home. She gives you bread and a map.", both: { compassion: 1 }, xp: 30, coins: 10, next: "bridge" },
      { when: "agree:ask", text: "\"Honest, at least!\" laughs the keeper: a coin a lantern.", coins: 20, xp: 20, next: "bridge" },
      { when: "disagree", text: "You see it differently ({a}, {b}) and talk it through on the road.", both: { honesty: 1 }, xp: 25, next: "bridge" },
    ],
  },
  {
    id: "bridge",
    chapter: VALLEY,
    who: "both",
    title: "The broken bridge",
    text: "The path crosses a deep river. The rope bridge hangs in two pieces.",
    choices: [
      { id: "repair", label: "Repair it properly", effects: { hardWorking: 1 } },
      { id: "jump", label: "Take a run and jump", effects: { fearless: 1 } },
      { id: "search", label: "Look for another way", effects: { clever: 1 } },
      { id: "build", label: "Rig a pulley across", effects: { inventive: 1 }, together: { attribute: "inventive", min: 12 } },
    ],
    outcomes: [
      { when: "agree:repair", text: "All afternoon, but the bridge is better than new.", both: { hardWorking: 1, resilient: 1 }, xp: 35, coins: 15, next: "purse" },
      { when: "agree:jump", text: "You both leap. One lands; one lands in the river.", both: { fearless: 1 }, xp: 30, next: "purse" },
      { when: "agree:search", text: "Upstream: stepping stones. Dry feet.", both: { clever: 1 }, xp: 30, next: "purse" },
      { when: "agree:build", text: "Your pulley zips you across, and stays for everyone after.", both: { inventive: 1, selflessness: 1 }, xp: 40, coins: 10, next: "purse" },
      { when: "repair+jump", text: "One holds the far rope, one ties knots. Teamwork, of a sort.", both: { selflessness: 1 }, xp: 30, next: "purse" },
      { when: "disagree", text: "You try both ways ({a}, {b}). Slower, but you're across.", both: { resilient: 1 }, xp: 25, next: "purse" },
    ],
  },
  {
    id: "purse",
    chapter: VALLEY,
    who: "both",
    title: "The merchant's purse",
    text: "A merchant's cart rattles by, and a fat purse drops in the mud.",
    choices: [
      { id: "return", label: "Return it", effects: { honesty: 2 } },
      { id: "keep", label: "Keep it: the village needs coins", effects: { ambition: 1, honesty: -2 } },
      { id: "reward", label: "Return it, and ask for a reward", effects: { honesty: 1, ambition: 1 } },
    ],
    outcomes: [
      { when: "agree:return", text: "The merchant tells the whole valley about you.", both: { noble: 1, honesty: 1 }, xp: 35, coins: 5, next: "wolves" },
      { when: "agree:keep", text: "Forty coins for the village. Nobody mentions it again.", both: { honesty: -1 }, coins: 40, xp: 15, next: "wolves" },
      { when: "agree:reward", text: "She pays a fair reward, and respects you for asking.", coins: 20, xp: 25, next: "wolves" },
      { when: "return+keep", text: "An argument in the mud, but the purse goes back.", both: { honesty: 1 }, xp: 25, next: "wolves" },
      { when: "disagree", text: "You meet in the middle ({a}, {b}): a small reward.", coins: 10, xp: 25, next: "wolves" },
    ],
  },
  {
    id: "wolves",
    chapter: VALLEY,
    who: "both",
    title: "Wolves at the farm",
    text: "Night at a lonely farm. Wolves circle the sheep pen.",
    choices: [
      { id: "guard", label: "Stand guard at the gate", effects: { fearless: 1, strong: 1 } },
      { id: "fence", label: "Build a taller fence, fast", effects: { inventive: 1, hardWorking: 1 } },
      { id: "lead", label: "Lead the sheep to the barn", effects: { compassion: 1, clever: 1 } },
      { id: "talk", label: "Talk to the wolves", effects: { compassion: 2 }, together: { attribute: "compassion", min: 14 } },
    ],
    outcomes: [
      { when: "agree:guard", text: "Back to back till dawn. The wolves slink away.", both: { fearless: 1, resilient: 1 }, xp: 40, next: "runes" },
      { when: "agree:talk", text: "They were only hungry. You share your bread; they leave the sheep be.", both: { compassion: 1, selflessness: 1 }, xp: 50, next: "runes" },
      { when: "guard+lead", text: "One holds the gate, one leads the flock in. No sheep lost.", both: { selflessness: 1 }, xp: 45, coins: 15, next: "runes" },
      { when: "fence+guard", text: "One builds, one watches. By midnight the fence is up.", both: { hardWorking: 1 }, xp: 45, coins: 10, next: "runes" },
      { when: "agree", text: "You work as one. The farmer is delighted.", both: { noble: 1 }, xp: 40, coins: 10, next: "runes" },
      { when: "disagree", text: "Two plans at once ({a}, {b}): chaos, but it works.", both: { resilient: 1 }, xp: 35, next: "runes" },
    ],
  },
  {
    id: "runes",
    chapter: VALLEY,
    who: "both",
    title: "The rune door",
    text: "The first lantern's tower has a stone door, glowing with runes, and locked.",
    choices: [
      { id: "read", label: "Read the runes", effects: { clever: 1 }, together: { attribute: "clever", min: 14 } },
      { id: "force", label: "Force it open", effects: { strong: 1, noble: -1 } },
      { id: "wait", label: "Wait for the keeper's help", effects: { resilient: 1, honesty: 1 } },
      { id: "climb", label: "Climb to the window", effects: { fast: 1, fearless: 1 } },
    ],
    outcomes: [
      { when: "agree:read", text: "Together you solve the runes' riddle. The door swings open.", both: { clever: 1, honesty: 1 }, xp: 50, next: "lantern" },
      { when: "agree:force", text: "Crack. The door gives way, and a bit of history with it.", both: { strong: 1 }, xp: 35, next: "lantern" },
      { when: "agree:climb", text: "Up the ivy, through the window, and you open the door from inside.", both: { fast: 1 }, xp: 40, next: "lantern" },
      { when: "agree:wait", text: "The keeper brings the key at dawn, impressed.", both: { resilient: 1 }, xp: 35, coins: 10, next: "lantern" },
      { when: "disagree", text: "Two ways ({a}, {b}); the second works.", both: { inventive: 1 }, xp: 35, next: "lantern" },
    ],
  },
  {
    id: "lantern",
    chapter: VALLEY,
    who: "both",
    title: "The first lantern",
    text: "At the top stands the great lantern. One spark will light it for the whole valley.",
    choices: [
      { id: "friend", label: "Let your friend light it", effects: { selflessness: 2 } },
      { id: "self", label: "Light it yourself", effects: { ambition: 1, fearless: 1 } },
      { id: "together", label: "Light it together", effects: { compassion: 1, noble: 1 } },
    ],
    outcomes: [
      { when: "agree:friend", text: "\"You do it!\" \"No, you!\" You laugh so hard it lights itself.", both: { selflessness: 1, compassion: 1 }, xp: 60, coins: 20, next: null },
      { when: "agree:together", text: "Two hands, one spark. The lantern blazes and the fog rolls back.", both: { noble: 1, compassion: 1 }, xp: 60, coins: 20, next: null },
      { when: "friend+self", text: "One steps back, one steps up. The lantern blazes.", both: { selflessness: 1 }, xp: 55, coins: 20, next: null },
      { when: "agree:self", text: "You both reach at once and bump heads. It lights anyway.", both: { ambition: 1 }, xp: 50, coins: 20, next: null },
      { when: "any", text: "The lantern blazes, seen for miles.", xp: 50, coins: 20, next: null },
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

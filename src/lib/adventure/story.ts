/**
 * The story: a choose-your-own-adventure for two. Each scene asks both players
 * the same dilemma. Each answers on their own (whenever they like); once both
 * have, the outcome depends on the two answers together (agreeing, or which
 * two different answers), and changes both heroes. Each answer also changes
 * the hero of whoever gave it. Some answers are only open to pairs who are
 * strong enough together (`together`).
 *
 * Writing more story: add scenes to SCENES and point an outcome's `next` at
 * them. `{a}` and `{b}` in outcome text are the two answers' labels.
 */
import type { AttributeChange, AttributeId, Attributes } from "./attributes";

export interface StoryChoice {
  id: string;
  label: string;
  /** Changes the hero of whoever picks it. */
  effects?: AttributeChange;
  /** Only for pairs whose two heroes together have at least this much. */
  together?: { attribute: AttributeId; min: number };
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
  /** The next scene, or null when the chapter (for now, the story) ends. */
  next: string | null;
}

export interface StoryScene {
  id: string;
  chapter: string;
  title: string;
  text: string;
  choices: StoryChoice[];
  outcomes: StoryOutcome[];
}

export const FIRST_SCENE = "fog";

export const SCENES: readonly StoryScene[] = [
  {
    id: "fog",
    chapter: "Chapter 1 · The Lantern Valley",
    title: "Lanterns in the fog",
    text: "You wake side by side at the edge of the Lantern Valley. Every lantern in the valley has gone dark, and fog fills the fields. An old keeper, leaning on her stick, asks if you'll help light them again.",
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
    chapter: "Chapter 1 · The Lantern Valley",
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
    chapter: "Chapter 1 · The Lantern Valley",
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
    chapter: "Chapter 1 · The Lantern Valley",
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
    chapter: "Chapter 1 · The Lantern Valley",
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
    chapter: "Chapter 1 · The Lantern Valley",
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

/** Is this answer open to the pair (heroes' attributes added together)? */
export function choiceOpen(choice: StoryChoice, togetherAttributes: Attributes): boolean {
  return !choice.together || togetherAttributes[choice.together.attribute] >= choice.together.min;
}

/** The outcome for two answers: exact pair first, then agreement on that answer, then any agreement or disagreement, then anything. */
export function outcomeFor(s: StoryScene, first: string, second: string): StoryOutcome {
  const agree = first === second;
  const tries = agree ? [`agree:${first}`, "agree", "any"] : [`${first}+${second}`, `${second}+${first}`, "disagree", "any"];
  for (const when of tries) {
    const found = s.outcomes.find((o) => o.when === when);
    if (found) return found;
  }
  return { when: "any", text: "You carry on together.", next: null };
}

/** An outcome's words, with the two answers filled in. */
export function outcomeText(s: StoryScene, outcome: StoryOutcome, first: string, second: string): string {
  const label = (id: string) => s.choices.find((c) => c.id === id)?.label.toLowerCase() ?? id;
  return outcome.text.replace("{a}", label(first)).replace("{b}", label(second));
}

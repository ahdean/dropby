/**
 * An adventure's shared state, and the one function that changes it.
 *
 * The state is stored as one JSON object per adventure (adventures.state).
 * Every move a player makes is an Action; applyAction checks it against the
 * rules and returns the new state and a line for the log. The app saves the
 * result only if nobody else saved in between (adventures.version), and
 * otherwise applies the same action to the newer state and tries again.
 */
import { changeAttributes, describeChange, flatAttributes, type AttributeChange, type AttributeId, type Attributes } from "./attributes";
import { hero, heroAttributes, isHeroId, type HeroId } from "./heroes";
import { gainXp, train } from "./progression";
import { isSkillId, skill, whyNot, type SkillId, type SkillRanks } from "./skills";
import { FIRST_SCENE, choiceOpen, outcomeFor, outcomeText, scene } from "./story";
import { together } from "./bond";
import { PLOTS, building, coinBoost, isBuildingId, trainingBoost, xpBoost, type BuildingId } from "./town";

export interface PlayerState {
  hero: HeroId | null;
  level: number;
  xp: number;
  skillPoints: number;
  skills: SkillRanks;
  attributes: Attributes;
  /** Training progress toward the next point of each attribute (0–99). */
  training: Partial<Record<AttributeId, number>>;
  best: { snake?: number; memory?: number; arena?: number };
}

export interface StoryState {
  /** The scene both players are on, or null once the story so far is finished. */
  scene: string | null;
  /** This scene's answers so far, by player id. */
  answers: Record<string, string>;
  /** Scenes played: what each answered and what happened. */
  history: { scene: string; answers: Record<string, string>; outcome: string }[];
}

export interface AdventureState {
  v: 1;
  players: Record<string, PlayerState>;
  story: StoryState;
  /** The village: what stands on each plot. */
  town: (BuildingId | null)[];
  /** The village's coins, shared by both players. */
  coins: number;
}

export type Action =
  | { type: "choose-hero"; hero: HeroId }
  | { type: "learn-skill"; skill: SkillId }
  | { type: "story-answer"; scene: string; choice: string }
  | { type: "training"; game: "snake" | "memory"; score: number }
  | { type: "arena"; captures: number; place: number; stunnedPartner: number; helpedPartner: number }
  | { type: "build"; building: BuildingId; plot: number };

export class RuleError extends Error {}

function newPlayer(): PlayerState {
  return { hero: null, level: 1, xp: 0, skillPoints: 1, skills: {}, attributes: flatAttributes(3), training: {}, best: {} };
}

export function initialState(playerIds: [string, string]): AdventureState {
  return {
    v: 1,
    players: { [playerIds[0]]: newPlayer(), [playerIds[1]]: newPlayer() },
    story: { scene: FIRST_SCENE, answers: {}, history: [] },
    town: Array.from({ length: PLOTS }, () => null),
    // Enough for a first building.
    coins: 25,
  };
}

/** A stored state made whole: anything missing (an older or empty state) filled in. */
export function normalizeState(raw: unknown, playerIds: [string, string]): AdventureState {
  const base = initialState(playerIds);
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<AdventureState>;
  const players: Record<string, PlayerState> = {};
  for (const id of playerIds) {
    const p = (s.players?.[id] ?? {}) as Partial<PlayerState>;
    players[id] = {
      ...newPlayer(),
      ...p,
      attributes: { ...flatAttributes(3), ...(p.attributes ?? {}) },
      skills: { ...(p.skills ?? {}) },
      training: { ...(p.training ?? {}) },
      best: { ...(p.best ?? {}) },
    };
  }
  const town = Array.from({ length: PLOTS }, (_, i) => {
    const plot = Array.isArray(s.town) ? s.town[i] : null;
    return isBuildingId(plot) ? plot : null;
  });
  return {
    v: 1,
    players,
    story: {
      scene: s.story && "scene" in s.story ? (s.story.scene ?? null) : base.story.scene,
      answers: { ...(s.story?.answers ?? {}) },
      history: Array.isArray(s.story?.history) ? s.story.history : [],
    },
    town,
    coins: typeof s.coins === "number" && Number.isFinite(s.coins) ? Math.max(0, Math.floor(s.coins)) : base.coins,
  };
}

const name = (id: HeroId | null) => hero(id)?.name ?? "hero";

/** XP with the village's bonus, then any level-ups noted. */
function withXp(p: PlayerState, amount: number, town: AdventureState["town"]): { player: PlayerState; note: string } {
  const { hero: next, levelsGained } = gainXp(p, amount * xpBoost(town));
  return { player: next, note: levelsGained > 0 ? ` and reached level ${next.level}` : "" };
}

function trainWithTown(p: PlayerState, points: Partial<Record<AttributeId, number>>, town: AdventureState["town"]) {
  const boosted = Object.fromEntries(Object.entries(points).map(([id, v]) => [id, (v ?? 0) * trainingBoost(town, id as AttributeId)]));
  return train(p, boosted);
}

/**
 * Apply one player's action. Throws a RuleError (with words for the player)
 * when the rules don't allow it. `summary` uses "{me}" for the player's name.
 */
export function applyAction(state: AdventureState, me: string, partner: string, action: Action): { state: AdventureState; summary: string } {
  const s: AdventureState = structuredClone(state);
  const self = s.players[me];
  const other = s.players[partner];
  if (!self || !other) throw new RuleError("You're not in this adventure.");

  switch (action.type) {
    case "choose-hero": {
      if (!isHeroId(action.hero)) throw new RuleError("No such hero.");
      if (self.hero && (self.level > 1 || self.xp > 0)) throw new RuleError("Your hero is chosen; the adventure has begun.");
      const h = hero(action.hero)!;
      s.players[me] = { ...self, hero: h.id, attributes: heroAttributes(h) };
      return { state: s, summary: `{me} chose the ${h.name}.` };
    }

    case "learn-skill": {
      if (!self.hero) throw new RuleError("Choose your hero first.");
      if (!isSkillId(action.skill)) throw new RuleError("No such skill.");
      const sk = skill(action.skill);
      const reason = whyNot(sk, self);
      if (reason) throw new RuleError(reason);
      s.players[me] = { ...self, skillPoints: self.skillPoints - 1, skills: { ...self.skills, [sk.id]: (self.skills[sk.id] ?? 0) + 1 } };
      return { state: s, summary: `{me}'s ${name(self.hero)} learned ${sk.name}.` };
    }

    case "story-answer": {
      if (!self.hero || !other.hero) throw new RuleError("Both heroes need choosing before the story starts.");
      const current = scene(s.story.scene);
      if (!current || current.id !== action.scene) throw new RuleError("The story has moved on.");
      const choice = current.choices.find((c) => c.id === action.choice);
      if (!choice) throw new RuleError("No such answer.");
      if (!choiceOpen(choice, together(self.attributes, other.attributes))) throw new RuleError("The two of you aren't strong enough together for that yet.");
      s.story.answers = { ...s.story.answers, [me]: choice.id };
      const partnerAnswer = s.story.answers[partner];
      if (!partnerAnswer) return { state: s, summary: `{me} answered "${current.title}". Your turn!` };

      // Both have answered: what happens depends on the two answers together.
      const outcome = outcomeFor(current, choice.id, partnerAnswer);
      const words = outcomeText(current, outcome, choice.id, partnerAnswer);
      const partnerChoice = current.choices.find((c) => c.id === partnerAnswer);
      let mine = { ...self, attributes: changeAttributes(changeAttributes(self.attributes, choice.effects), outcome.both) };
      let theirs = { ...other, attributes: changeAttributes(changeAttributes(other.attributes, partnerChoice?.effects), outcome.both) };
      if (outcome.xp) {
        mine = withXp(mine, outcome.xp, s.town).player;
        theirs = withXp(theirs, outcome.xp, s.town).player;
      }
      s.players[me] = mine;
      s.players[partner] = theirs;
      s.coins += Math.round((outcome.coins ?? 0) * coinBoost(s.town));
      s.story = { scene: outcome.next, answers: {}, history: [...s.story.history, { scene: current.id, answers: { [me]: choice.id, [partner]: partnerAnswer }, outcome: words }] };
      return { state: s, summary: `"${current.title}": ${words}` };
    }

    case "training": {
      if (!self.hero) throw new RuleError("Choose your hero first.");
      const score = Math.max(0, Math.min(500, Math.floor(action.score)));
      const points: Partial<Record<AttributeId, number>> =
        action.game === "snake" ? { fast: score * 6, hardWorking: score * 3 } : { clever: score * 6, inventive: score * 3 };
      const trained = trainWithTown(self, points, s.town);
      const xp = withXp(trained.hero, 10 + score * 2, s.town);
      const best = Math.max(self.best[action.game] ?? 0, score);
      s.players[me] = { ...xp.player, best: { ...self.best, [action.game]: best } };
      s.coins += Math.round(Math.floor(score / 3) * coinBoost(s.town));
      const raised = trained.raised.length ? `: ${describeChange(Object.fromEntries(trained.raised.map((id) => [id, 1])) as AttributeChange)}` : "";
      const game = action.game === "snake" ? "Snake" : "Memory";
      return { state: s, summary: `{me} trained at ${game} (score ${score})${xp.note}${raised}.` };
    }

    case "arena": {
      if (!self.hero) throw new RuleError("Choose your hero first.");
      const captures = Math.max(0, Math.min(200, Math.floor(action.captures)));
      const place = Math.max(1, Math.min(20, Math.floor(action.place)));
      const won = place === 1;
      const gained = withXp(self, 20 + captures * 5 + (won ? 40 : place <= 3 ? 20 : 0), s.town);
      let mine: PlayerState = { ...gained.player, best: { ...self.best, arena: Math.max(self.best.arena ?? 0, captures) } };
      let theirs = other;
      const notes: string[] = [];
      if (won) {
        mine = { ...mine, attributes: changeAttributes(mine.attributes, { ambition: 1 }) };
        notes.push("+1 Ambition for winning");
      }
      // Stunning your own partner costs you a little nobility, and toughens them up.
      const stunned = Math.max(0, Math.min(20, Math.floor(action.stunnedPartner)));
      if (stunned > 0) {
        mine = { ...mine, attributes: changeAttributes(mine.attributes, { noble: -1 }) };
        theirs = trainWithTown(theirs, { resilient: stunned * 25 }, s.town).hero;
        notes.push("−1 Noble for stunning your partner, who toughened up");
      }
      // Helping your partner (Rally, Share, Inspire) trains your selflessness, and gives them XP too.
      const helped = Math.max(0, Math.min(50, Math.floor(action.helpedPartner ?? 0)));
      if (helped > 0) {
        mine = trainWithTown(mine, { selflessness: helped * 20 }, s.town).hero;
        theirs = withXp(theirs, helped * 5, s.town).player;
        notes.push(`helped your partner ${helped} time${helped === 1 ? "" : "s"}, and they gain XP too`);
      }
      s.players[me] = mine;
      s.players[partner] = theirs;
      s.coins += Math.round(captures * 2 * coinBoost(s.town));
      const extra = notes.length ? ` (${notes.join("; ")})` : "";
      return { state: s, summary: `{me}'s ${name(self.hero)} caught ${captures} critter${captures === 1 ? "" : "s"} in the arena, finishing ${ordinal(place)}${gained.note}${extra}.` };
    }

    case "build": {
      if (!isBuildingId(action.building)) throw new RuleError("No such building.");
      const b = building(action.building);
      if (s.town.includes(b.id)) throw new RuleError(`The village already has a ${b.name}.`);
      if (!Number.isInteger(action.plot) || action.plot < 0 || action.plot >= PLOTS || s.town[action.plot] !== null) throw new RuleError("That plot isn't free.");
      if (s.coins < b.cost) throw new RuleError(`A ${b.name} costs ${b.cost} coins; the village has ${s.coins}.`);
      s.coins -= b.cost;
      s.town[action.plot] = b.id;
      if (b.onBuild) {
        s.players[me] = { ...self, attributes: changeAttributes(self.attributes, b.onBuild) };
        s.players[partner] = { ...other, attributes: changeAttributes(other.attributes, b.onBuild) };
      }
      const change = b.onBuild ? ` (${describeChange(b.onBuild)} for both)` : "";
      return { state: s, summary: `{me} built a ${b.name} in the village${change}.` };
    }
  }
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

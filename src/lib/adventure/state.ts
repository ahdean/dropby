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
import { ORDER, START, choiceOpen, choicesFor, isRoadId, outcomeFor, outcomeText, playsIn, scene, type RoadId, type Role, type StoryScene } from "./story";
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
  best: { snake?: number; nback?: number; arena?: number };
  /** The road the story has set this hero on (a playstyle), once it has. */
  road: RoadId | null;
  /** The level of Dual N-Back to play next (how many steps back). */
  nback: number;
}

export interface StoryEntry {
  scene: string;
  /** Who played it: one player alone, or both. */
  players: string[];
  answers: Record<string, string>;
  /** What happened. (For a scene played alone, in that player's words: {animal} and so on.) */
  outcome: string;
}

export interface StoryState {
  /** Who started the adventure: they play the "first" part of the story, the other player the "second". */
  first: string;
  /** Where each player is in the story: a scene, or null at the end of the story so far. */
  at: Record<string, string | null>;
  /** Answers given in scenes for both, waiting for the other's: scene → player → answer. */
  waiting: Record<string, Record<string, string>>;
  history: StoryEntry[];
  /** What the story remembers for later chapters (rook: "forgiven"). */
  flags: Record<string, string>;
}

export interface AdventureState {
  v: 2;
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
  | { type: "training"; game: "snake" | "nback"; score: number; /** Dual N-Back: the level to play next time. */ level?: number }
  | { type: "arena"; captures: number; place: number; stunnedPartner: number; helpedPartner: number }
  | { type: "build"; building: BuildingId; plot: number };

export class RuleError extends Error {}

function newPlayer(): PlayerState {
  return { hero: null, level: 1, xp: 0, skillPoints: 1, skills: {}, attributes: flatAttributes(3), training: {}, best: {}, road: null, nback: 2 };
}

/** The story at its start: whoever started the adventure (playerIds[0]) plays the first part. */
function newStory(playerIds: [string, string]): StoryState {
  return { first: playerIds[0], at: { [playerIds[0]]: START.first, [playerIds[1]]: START.second }, waiting: {}, history: [], flags: {} };
}

/** Which part of the story this player plays. */
export function roleOf(state: AdventureState, player: string): Role {
  return state.story.first === player ? "first" : "second";
}

/**
 * Where a player is in the story: their scene (null at the end of the story
 * so far), whether they've answered it and are waiting for the other player,
 * and so whether it's their turn.
 */
export function storyStatus(state: AdventureState, player: string): { scene: StoryScene | null; answered: boolean; yourTurn: boolean } {
  const current = scene(state.story.at[player]) ?? null;
  const answered = Boolean(current && state.story.waiting[current.id]?.[player]);
  return { scene: current, answered, yourTurn: Boolean(current && !answered && state.players[player]?.hero) };
}

/**
 * The story as pages for one reader, in reading order: every scene played so
 * far (theirs, their friend's, and the ones for both), their friend's part
 * not played yet as one "still to come" page, and then the reader's own
 * scene (to answer, or answered and waiting), or the end of the story so far.
 * Nothing past the reader's own scene is shown yet.
 */
export type StoryPage =
  | { key: string; kind: "played"; scene: StoryScene; entry: StoryEntry; by: "me" | "friend" | "both" }
  | { key: string; kind: "current"; scene: StoryScene }
  | { key: string; kind: "pending"; count: number }
  | { key: string; kind: "end" };

export function storyPages(state: AdventureState, reader: string): StoryPage[] {
  const pages: StoryPage[] = [];
  const at = state.story.at[reader] ?? null;
  const role = roleOf(state, reader);
  // The friend's part not played yet, gathered into one page.
  const waiting: { key: string; count: number }[] = [];
  const flush = () => {
    const w = waiting.pop();
    if (w) pages.push({ kind: "pending", key: w.key, count: w.count });
  };
  for (const id of ORDER) {
    const s = scene(id)!;
    const entry = [...state.story.history].reverse().find((h) => h.scene === id);
    if (entry) {
      flush();
      pages.push({ key: id, kind: "played", scene: s, entry, by: s.who === "both" ? "both" : entry.players.includes(reader) ? "me" : "friend" });
    } else if (id === at) {
      flush();
      pages.push({ key: id, kind: "current", scene: s });
      return pages;
    } else if (s.who !== "both" && s.who !== role) {
      if (waiting.length) waiting[0].count += 1;
      else waiting.push({ key: `pending-${id}`, count: 1 });
    } else {
      break; // the reader's own part, or a meeting, not reached yet
    }
  }
  flush();
  const current = scene(at);
  if (current) pages.push({ key: current.id, kind: "current", scene: current });
  else if (at === null) pages.push({ key: "end", kind: "end" });
  return pages;
}

export function initialState(playerIds: [string, string]): AdventureState {
  return {
    v: 2,
    players: { [playerIds[0]]: newPlayer(), [playerIds[1]]: newPlayer() },
    story: newStory(playerIds),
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
      road: isRoadId(p.road) ? p.road : null,
      nback: typeof p.nback === "number" && p.nback >= 1 && p.nback <= 9 ? Math.floor(p.nback) : 2,
    };
  }
  const town = Array.from({ length: PLOTS }, (_, i) => {
    const plot = Array.isArray(s.town) ? s.town[i] : null;
    return isBuildingId(plot) ? plot : null;
  });
  // A story from before the parts (no "at"), or none: start it afresh.
  const story = s.story as Partial<StoryState> | undefined;
  const first = story?.first && playerIds.includes(story.first) ? story.first : playerIds[0];
  const roleIn = (id: string): Role => (id === first ? "first" : "second");
  return {
    v: 2,
    players,
    story:
      story && story.at && typeof story.at === "object"
        ? {
            first,
            at: Object.fromEntries(playerIds.map((id) => [id, id in story.at! ? (story.at![id] ?? null) : START[roleIn(id)]])),
            waiting: { ...(story.waiting ?? {}) },
            history: Array.isArray(story.history) ? story.history : [],
            flags: { ...(story.flags ?? {}) },
          }
        : base.story,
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
      if (!self.hero) throw new RuleError("Choose your hero first.");
      const role = roleOf(s, me);
      const current = scene(s.story.at[me]);
      if (!current || current.id !== action.scene || !playsIn(current, role)) throw new RuleError("The story has moved on.");
      const choice = choicesFor(current, role).find((c) => c.id === action.choice);
      if (!choice) throw new RuleError("No such answer.");
      if (!choiceOpen(choice, together(self.attributes, other.attributes))) throw new RuleError("The two of you aren't strong enough together for that yet.");

      // A scene played alone: it changes your hero, and you move straight on.
      if (current.who !== "both") {
        const changed: PlayerState = { ...self, attributes: changeAttributes(self.attributes, choice.effects), road: choice.road ?? self.road };
        const gained = withXp(changed, current.xp ?? 10, s.town);
        s.players[me] = gained.player;
        s.story.at = { ...s.story.at, [me]: choice.next !== undefined ? choice.next : (current.next ?? null) };
        s.story.history = [...s.story.history, { scene: current.id, players: [me], answers: { [me]: choice.id }, outcome: choice.result ?? "" }];
        return { state: s, summary: `{me} chose "${choice.label}" in "${current.title}"${gained.note}.` };
      }

      // A scene for both: the story waits here until both have answered.
      const answers = { ...(s.story.waiting[current.id] ?? {}), [me]: choice.id };
      const partnerAnswer = answers[partner];
      if (!partnerAnswer) {
        s.story.waiting = { ...s.story.waiting, [current.id]: answers };
        const there = s.story.at[partner] === current.id;
        return { state: s, summary: there ? `{me} answered "${current.title}". Your turn!` : `{me} reached "${current.title}" and is waiting for you there.` };
      }

      // Both have answered: what happens depends on the two answers together.
      const partnerChoice = choicesFor(current, roleOf(s, partner)).find((c) => c.id === partnerAnswer);
      const outcome = outcomeFor(current, choice.id, partnerAnswer);
      const words = outcomeText(outcome, choice.label, partnerChoice?.label ?? partnerAnswer);
      let mine: PlayerState = { ...self, attributes: changeAttributes(changeAttributes(self.attributes, choice.effects), outcome.both), road: choice.road ?? self.road };
      let theirs: PlayerState = {
        ...other,
        attributes: changeAttributes(changeAttributes(other.attributes, partnerChoice?.effects), outcome.both),
        road: partnerChoice?.road ?? other.road,
      };
      if (outcome.xp) {
        mine = withXp(mine, outcome.xp, s.town).player;
        theirs = withXp(theirs, outcome.xp, s.town).player;
      }
      s.players[me] = mine;
      s.players[partner] = theirs;
      s.coins += Math.round((outcome.coins ?? 0) * coinBoost(s.town));
      const waiting = { ...s.story.waiting };
      delete waiting[current.id];
      s.story = {
        ...s.story,
        at: { ...s.story.at, [me]: outcome.next, [partner]: outcome.next },
        waiting,
        history: [...s.story.history, { scene: current.id, players: [me, partner], answers: { [me]: choice.id, [partner]: partnerAnswer }, outcome: words }],
        flags: { ...s.story.flags, ...(outcome.flags ?? {}) },
      };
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
      const nback = action.game === "nback" && typeof action.level === "number" ? Math.max(1, Math.min(9, Math.floor(action.level))) : self.nback;
      s.players[me] = { ...xp.player, best: { ...self.best, [action.game]: best }, nback };
      s.coins += Math.round(Math.floor(score / 3) * coinBoost(s.town));
      const raised = trained.raised.length ? `: ${describeChange(Object.fromEntries(trained.raised.map((id) => [id, 1])) as AttributeChange)}` : "";
      const game = action.game === "snake" ? "Snake" : "Dual N-Back";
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

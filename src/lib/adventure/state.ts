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
import { MAX_CHARACTERS, normalizeCharacter, normalizeLook, type Look, type SavedCharacter } from "./looks";
import { gainXp, prestige, prestigeName, train } from "./progression";
import { ARENA_SLOTS, BRANCHES, branchPoints, cleanLoadout, isBranchId, isSkillId, skill, startOver, whyNot, type BranchId, type SkillId, type SkillRanks } from "./skills";
import { ORDER, START, choiceOpen, choicesFor, isRoadId, outcomeFor, outcomeText, playsIn, scene, type RoadId, type Role, type StoryScene } from "./story";
import { together } from "./bond";
import { ARENAS, ARENA_LADDER, type ArenaKind } from "./arena";
import { MAPS as TD_MAPS } from "./defense";
import { ANT_LEVELS } from "./ants";
import { FLOCK_LEVELS, FLOCK_QUESTS, levelName as flockLevelName } from "./flock";
import { BATTLE_LEVELS } from "./battle-data";
import { NBACK_MAX, NBACK_MIN, NBACK_PASS, NBACK_START } from "./minigames";
import { DECKS, MASTERY, ROUND, deck as wisdomDeck, isDeckId, roundScore, whyLocked, type Deck, type DeckBests, type DeckId } from "./wisdom";
import { game as trainingGame, gameResources, isGameId, type GameId } from "./games";
import { dollarText, dollars, unitsFor } from "./money";
import { PLOTS, RENAMED_BUILDINGS, building, coinBoost, isBuildingId, maxCount, scaledCost, trainingBoost, xpBoost, type BuildingId, type Cost, type Resource } from "./town";
import {
  FIELDS,
  FIELD_MAX_LEVEL,
  MAX_STAGE,
  STAGES,
  capacity,
  describeCost,
  fieldCost,
  homeBoost,
  isFieldKind,
  newVillage,
  normalizeVillage,
  pay,
  harvest,
  refund,
  wake,
  RESOURCES,
  shortfall,
  whyNotExpand,
  type FieldKind,
  type Village,
} from "./village";
import {
  EDGES,
  GROUND,
  GROUNDS,
  ITEM,
  LEVELS,
  LOT_TILES,
  MAX_ITEMS,
  MAX_STYLES,
  STYLE_COST,
  TRIM_COST,
  TRIMS,
  WALL_COST,
  WORKOUT_HOURS,
  buildWalls,
  cleanStyle,
  closeLot,
  colorIndex,
  defaultLot,
  newLot,
  eraseWalls,
  fits,
  groundOf,
  improvements,
  isColor,
  isItemId,
  layFloor,
  layLanding,
  nextUid,
  openLot,
  perimeter,
  removeFloor,
  setTrim,
  supported,
  trimOf,
  validGround,
  validTrim,
  validWall,
  workoutKey,
  type ItemId,
  type Lot,
  type PlacedItem,
} from "./home";

export interface PlayerState {
  /** A townsperson chosen before there were custom looks (their look is used until the player makes their own). */
  hero: HeroId | null;
  /** How this player looks, made in the character creator. */
  look: Look | null;
  /** Other characters this player has made and kept (newest first). */
  cast: SavedCharacter[];
  level: number;
  xp: number;
  skillPoints: number;
  skills: SkillRanks;
  /** The active skills chosen to take into the arena (up to ARENA_SLOTS; none chosen: the highest). */
  loadout: SkillId[];
  attributes: Attributes;
  /** Training progress toward the next point of each attribute (0–99). */
  training: Partial<Record<AttributeId, number>>;
  best: Partial<Record<GameId | "arena" | ArenaKind, number>>;
  /** The Jungle arena is open to this hero (by winning in the Stone Ring). */
  jungle: boolean;
  /** How far up the ladder of arenas this hero has opened (0: just the Stone Ring; winning in the highest opens the next). */
  arenas: number;
  /** How many Tower Defense maps past the first are open (winning on the highest opens the next). */
  tdMaps: number;
  /** How many Ant Hill levels past the first are open (the same way). */
  antLevels: number;
  /** How many Flock & Fangs levels past the first are open (the same way). */
  flockLevels: number;
  /** Flock & Fangs quests past the first that are open (the same way). */
  flockQuests: number;
  /** Flock & Fangs Battle levels past the first that are open (the same way). */
  battleLevels: number;
  /** Wisdom Cards: the most right in a round, by deck. */
  decks: DeckBests;
  /** The road the story has set this hero on (a playstyle), once it has. */
  road: RoadId | null;
  /** The level of Dual N-Back to play next (how many steps back). */
  nback: number;
  /** The highest Dual N-Back level open: passing it (80%) opens the next. */
  nbackOpen: number;
  /** When this player last used each piece of exercise equipment (by workoutKey). */
  workouts: Record<string, number>;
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
  /** The village's money, shared by both players (in units of DOLLARS_PER_COIN: shown in dollars). */
  coins: number;
  /** The fields around the village, its wood, stone and grain, and the insides of its houses. */
  village: Village;
  /** Real San Francisco homes the two of them have bought (sf-homes.ts). */
  homes: OwnedHome[];
}

/** A San Francisco home bought: its parcel, address, where it is on the map, the price paid, who bought it and when. */
export interface OwnedHome {
  parcel: string;
  address: string;
  x: number;
  y: number;
  price: number;
  by: string;
  at: number;
}
/** The most homes a pair can own. */
export const MAX_HOMES = 50;

export type Action =
  | { type: "choose-hero"; hero: HeroId }
  /** Make (or change) how you look. */
  | { type: "set-look"; look: Look }
  /** Keep another character (or change one kept before, by its id). */
  | { type: "save-character"; character: SavedCharacter }
  | { type: "delete-character"; id: string }
  | { type: "learn-skill"; skill: SkillId }
  | { type: "start-branch-over"; branch: BranchId }
  /** Choose the active skills to take into the arena (up to seven). */
  | { type: "loadout"; skills: SkillId[] }
  | { type: "story-answer"; scene: string; choice: string }
  | {
      type: "training";
      game: GameId;
      score: number;
      /** Dual N-Back: the level to play next time (and, with `map`, the level played and `right`, the percent scored). */
      level?: number;
      /** Wisdom Cards: the deck played, and how many of the round were right (the score comes from these). */
      deck?: DeckId;
      right?: number;
      /** Tower Defense and Ant Hill: which map or level (0 = the first), and whether it was won. */
      map?: number;
      won?: boolean;
      /** Flock & Fangs: which levels `map` is one of (Survivor if not given). */
      track?: "quest" | "battle";
    }
  | { type: "arena"; captures: number; place: number; stunnedPartner: number; helpedPartner: number; /** Which arena (the Stone Ring if not given). */ arena?: ArenaKind }
  | { type: "build"; building: BuildingId; plot: number }
  /** Make a field on an empty field plot (with `kind`), or raise one a level. */
  | { type: "field"; plot: number; kind?: FieldKind }
  /** Bring in everything the fields have ready. */
  | { type: "harvest" }
  /** Raise a building a level (the warehouse). */
  | { type: "upgrade"; building: BuildingId }
  /** Grow the village: more land, with new plots and fields, and new buildings to build. */
  | { type: "expand" }
  /** Buy a San Francisco home at its estimated price (dollars), or sell one back for what was paid. */
  | { type: "buy-home"; parcel: string; address: string; x: number; y: number; price: number }
  | { type: "sell-home"; parcel: string }
  /**
   * On one level of the lot of the building on `plot`: lay floor on tiles
   * (`style`: the two-character floor), take floor away, build or repaint
   * walls on wall lines (`style`: the wall), take walls down, make a room
   * (floor on the tiles, `wall` all round them), or put mouldings on walls
   * (`style`: the moulding) or take them off.
   */
  | { type: "paint"; plot: number; level: number; tool: "floor" | "unfloor" | "wall" | "erase" | "room" | "trim" | "untrim"; tiles?: number[]; edges?: number[]; style?: string; wall?: string }
  /** Make a wall or floor pattern at a workbench (or change the one in `slot`). */
  | { type: "style"; style: unknown; slot?: number }
  /**
   * Put something down on a level: on the floor (turned `r` quarter turns)
   * or on a wall (`e`, `s`), in colour `c`; move it (to another level too) or
   * turn it; recolour it; take it away; or use it to exercise.
   */
  | { type: "furnish"; plot: number; level: number; item: ItemId; x: number; y: number; r?: number; c?: number; e?: "h" | "v"; s?: 1 | -1 }
  | { type: "move-item"; plot: number; uid: string; level?: number; x: number; y: number; r?: number; e?: "h" | "v"; s?: 1 | -1 }
  | { type: "recolor"; plot: number; uid: string; c: number }
  | { type: "remove-item"; plot: number; uid: string }
  | { type: "use"; plot: number; uid: string };

export class RuleError extends Error {}

/** Whether a player has made their character (or chose a townsperson, in an older adventure). */
export function hasCharacter(p: PlayerState | undefined): boolean {
  return Boolean(p && (p.look || p.hero));
}

function newPlayer(): PlayerState {
  return { hero: null, look: null, cast: [], level: 1, xp: 0, skillPoints: 1, skills: {}, loadout: [], attributes: flatAttributes(3), training: {}, best: {}, jungle: false, arenas: 0, tdMaps: 0, antLevels: 0, flockLevels: 0, flockQuests: 0, battleLevels: 0, decks: {}, road: null, nback: 2, nbackOpen: 2, workouts: {} };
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
  return { scene: current, answered, yourTurn: Boolean(current && !answered && hasCharacter(state.players[player])) };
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
    village: newVillage(),
    homes: [],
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
      look: p.look ? normalizeLook(p.look) : null,
      cast: (Array.isArray(p.cast) ? p.cast : []).map(normalizeCharacter).filter((c): c is SavedCharacter => c !== null).slice(0, MAX_CHARACTERS),
      attributes: { ...flatAttributes(3), ...(p.attributes ?? {}) },
      skills: { ...(p.skills ?? {}) },
      loadout: cleanLoadout(p.loadout, p.skills ?? {}),
      training: { ...(p.training ?? {}) },
      best: { ...(p.best ?? {}) },
      jungle: p.jungle === true || (typeof p.arenas === "number" && p.arenas >= 1),
      arenas: Math.max(p.jungle === true ? 1 : 0, Math.min(ARENA_LADDER.length - 1, Math.floor(typeof p.arenas === "number" && Number.isFinite(p.arenas) ? p.arenas : 0))),
      tdMaps: Math.max(0, Math.min(TD_MAPS.length - 1, Math.floor(typeof p.tdMaps === "number" && Number.isFinite(p.tdMaps) ? p.tdMaps : 0))),
      antLevels: Math.max(0, Math.min(ANT_LEVELS.length - 1, Math.floor(typeof p.antLevels === "number" && Number.isFinite(p.antLevels) ? p.antLevels : 0))),
      flockLevels: Math.max(0, Math.min(FLOCK_LEVELS.length - 1, Math.floor(typeof p.flockLevels === "number" && Number.isFinite(p.flockLevels) ? p.flockLevels : 0))),
      flockQuests: Math.max(0, Math.min(FLOCK_QUESTS.length - 1, Math.floor(typeof p.flockQuests === "number" && Number.isFinite(p.flockQuests) ? p.flockQuests : 0))),
      battleLevels: Math.max(0, Math.min(BATTLE_LEVELS.length - 1, Math.floor(typeof p.battleLevels === "number" && Number.isFinite(p.battleLevels) ? p.battleLevels : 0))),
      decks: Object.fromEntries(Object.entries(p.decks ?? {}).filter(([id, n]) => isDeckId(id) && typeof n === "number" && n >= 0 && n <= ROUND)) as DeckBests,
      road: isRoadId(p.road) ? p.road : null,
      // Everyone starts with 1- and 2-back open; heroes from before the levels keep any higher level they'd reached.
      nbackOpen: Math.max(NBACK_START, Math.min(NBACK_MAX, Math.floor(typeof p.nbackOpen === "number" && Number.isFinite(p.nbackOpen) ? p.nbackOpen : typeof p.nback === "number" && Number.isFinite(p.nback) ? p.nback : NBACK_START))),
      nback: Math.max(1, Math.min(typeof p.nbackOpen === "number" && Number.isFinite(p.nbackOpen) ? Math.max(NBACK_START, Math.floor(p.nbackOpen)) : NBACK_MAX, typeof p.nback === "number" && p.nback >= 1 && p.nback <= 9 ? Math.floor(p.nback) : NBACK_START)),
      workouts: Object.fromEntries(Object.entries(p.workouts && typeof p.workouts === "object" ? p.workouts : {}).filter(([, t]) => typeof t === "number" && Number.isFinite(t))),
    };
  }
  const town = Array.from({ length: PLOTS }, (_, i) => {
    const raw = Array.isArray(s.town) ? s.town[i] : null;
    const plot = typeof raw === "string" && raw in RENAMED_BUILDINGS ? RENAMED_BUILDINGS[raw] : raw;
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
    village: normalizeVillage(s.village, town),
    homes: normalizeHomes(s.homes),
  };
}

function normalizeHomes(raw: unknown): OwnedHome[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: OwnedHome[] = [];
  for (const h of raw as Partial<OwnedHome>[]) {
    if (!h || typeof h.parcel !== "string" || seen.has(h.parcel) || typeof h.address !== "string") continue;
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
    seen.add(h.parcel);
    out.push({ parcel: h.parcel, address: h.address.slice(0, 120), x: num(h.x), y: num(h.y), price: Math.max(0, Math.round(num(h.price))), by: typeof h.by === "string" ? h.by : "", at: num(h.at) });
    if (out.length >= MAX_HOMES) break;
  }
  return out;
}


/** How much more XP everything brings: the buildings, their improvements, and comfy homes. */
export function xpMultiplier(s: Pick<AdventureState, "town" | "village">): number {
  return (xpBoost(s.town) + improvements(s.village.lots, s.town).xp) * homeBoost(s.village, s.town);
}

/** How much more coins everything brings: the market and its stalls. */
export function coinMultiplier(s: Pick<AdventureState, "town" | "village">): number {
  return coinBoost(s.town) + improvements(s.village.lots, s.town).coins;
}

/** How much more training of an attribute counts: the buildings for it and their improvements. */
export function trainingMultiplier(s: Pick<AdventureState, "town" | "village">, attribute: AttributeId): number {
  return trainingBoost(s.town, attribute) + (improvements(s.village.lots, s.town).trains[attribute] ?? 0);
}

/** XP with the village's bonuses, then any level-ups noted. */
function withXp(p: PlayerState, amount: number, s: AdventureState): { player: PlayerState; note: string } {
  const { hero: next, levelsGained } = gainXp(p, amount * xpMultiplier(s));
  const before = prestige(p.level);
  const now = prestige(next.level);
  const badge = now > before ? ` (${prestigeName(now)} prestige!)` : "";
  return { player: next, note: levelsGained > 0 ? ` and reached level ${next.level}${badge}` : "" };
}

/** What a hero earns, a share of it goes to their partner too. */
export const PARTNER_SHARE = 0.25;

/** Give the partner their share of XP a hero just earned (if they have a hero). Returns the words for the log. */
function partnerShare(s: AdventureState, partner: string, xp: number): string {
  const p = s.players[partner];
  const share = Math.round(xp * PARTNER_SHARE);
  if (!hasCharacter(p) || share <= 0) return "";
  s.players[partner] = withXp(p, share, s).player;
  return ` {partner} gets ${share} XP too.`;
}

/** Add resources to the village, as much as the storehouse holds. Returns the words for the log. */
function bring(s: AdventureState, got: Partial<Record<Resource, number>>): string {
  const cap = capacity(s.village, s.town);
  const words: string[] = [];
  const resources = { ...s.village.resources };
  for (const r of RESOURCES) {
    const add = Math.min(got[r.id] ?? 0, Math.max(0, cap - resources[r.id]));
    if (add > 0) {
      resources[r.id] += add;
      words.push(`${r.emoji} ${add}`);
    }
  }
  s.village = { ...s.village, resources };
  return words.length ? ` The village gets ${words.join(" · ")}.` : "";
}

function trainWithTown(p: PlayerState, points: Partial<Record<AttributeId, number>>, s: AdventureState) {
  const boosted = Object.fromEntries(Object.entries(points).map(([id, v]) => [id, (v ?? 0) * trainingMultiplier(s, id as AttributeId)]));
  return train(p, boosted);
}

/** How long until a player can use a piece of exercise equipment again (0 = now). */
export function workoutWait(player: PlayerState | undefined, plot: number, uid: string, now: number): number {
  const last = player?.workouts?.[workoutKey(plot, uid)] ?? 0;
  return Math.max(0, last + WORKOUT_HOURS * 3_600_000 - now);
}

/** "2h 10m", "35m". */
export function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
}

/** Games played in levels, each opened by winning the one before; a real win scores at least `least`. */
const LADDERS = {
  td: { key: "tdMaps", noun: "map", prep: "on", levels: TD_MAPS.map((m) => ({ name: m.name, least: Math.round(m.waves * m.worth) })) },
  ants: { key: "antLevels", noun: "level", prep: "in", levels: ANT_LEVELS.map((l) => ({ name: l.name, least: Math.round(l.goal * l.worth) })) },
  // Flock & Fangs: the flock lasting till time's up is the win (free play has no level, and opens nothing).
  flock: { key: "flockLevels", noun: "level", prep: "in", levels: FLOCK_LEVELS.map((_, i) => ({ name: flockLevelName(i), least: 3 })) },
  // Flock & Fangs quests (finished in time) and Battle levels (your side won).
  flockQuest: { key: "flockQuests", noun: "quest", prep: "in", levels: FLOCK_QUESTS.map((q) => ({ name: q.name, least: 3 })) },
  flockBattle: { key: "battleLevels", noun: "battle", prep: "in", levels: BATTLE_LEVELS.map((l) => ({ name: l.name, least: 1 })) },
} as const;

/**
 * Apply one player's action. Throws a RuleError (with words for the player)
 * when the rules don't allow it. `summary` uses "{me}" for the player's name and "{partner}" for the other's.
 */
export function applyAction(
  state: AdventureState,
  me: string,
  partner: string,
  action: Action,
  now: number = Date.now(),
): { state: AdventureState; summary: string; quiet?: boolean } {
  const s: AdventureState = structuredClone(state);
  // Fields that haven't started growing yet start now.
  s.village = wake(s.village, now);
  const self = s.players[me];
  const other = s.players[partner];
  if (!self || !other) throw new RuleError("You're not in this adventure.");

  switch (action.type) {
    case "set-look": {
      const first = !hasCharacter(self);
      s.players[me] = { ...self, look: normalizeLook(action.look) };
      return first ? { state: s, summary: "{me} made their character." } : { state: s, summary: "{me} changed their look.", quiet: true };
    }

    case "save-character": {
      const ch = normalizeCharacter(action.character);
      if (!ch) throw new RuleError("That character can't be kept.");
      const rest = self.cast.filter((c) => c.id !== ch.id);
      if (rest.length >= MAX_CHARACTERS) throw new RuleError(`You can keep up to ${MAX_CHARACTERS} characters.`);
      const known = rest.length < self.cast.length;
      s.players[me] = { ...self, cast: known ? self.cast.map((c) => (c.id === ch.id ? ch : c)) : [ch, ...self.cast] };
      return { state: s, summary: known ? `{me} changed ${ch.name}.` : `{me} made a new character, ${ch.name}.`, quiet: true };
    }

    case "delete-character": {
      const gone = self.cast.find((c) => c.id === action.id);
      if (!gone) throw new RuleError("That character isn't here.");
      s.players[me] = { ...self, cast: self.cast.filter((c) => c.id !== action.id) };
      return { state: s, summary: `{me} let ${gone.name} go.`, quiet: true };
    }

    case "choose-hero": {
      if (!isHeroId(action.hero)) throw new RuleError("No such hero.");
      if (self.hero && (self.level > 1 || self.xp > 0)) throw new RuleError("Your hero is chosen; the adventure has begun.");
      const h = hero(action.hero)!;
      s.players[me] = { ...self, hero: h.id, attributes: heroAttributes() };
      return { state: s, summary: `{me} is ${h.name}.` };
    }

    case "learn-skill": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      if (!isSkillId(action.skill)) throw new RuleError("No such skill.");
      const sk = skill(action.skill);
      const reason = whyNot(sk, self);
      if (reason) throw new RuleError(reason);
      const had = self.skills[sk.id] ?? 0;
      const now = had + 1;
      s.players[me] = { ...self, skillPoints: self.skillPoints - 1, skills: { ...self.skills, [sk.id]: now } };
      const badge = prestige(now) > prestige(had) ? ` (${prestigeName(prestige(now))} prestige!)` : "";
      const what = had === 0 ? `learned ${sk.name}` : now <= sk.maxRank ? `raised ${sk.name} to rank ${now}` : `mastered ${sk.name} further (level ${now})`;
      return { state: s, summary: `{me} ${what}${badge}.` };
    }

    case "start-branch-over": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      if (!isBranchId(action.branch)) throw new RuleError("No such branch.");
      if (branchPoints(self.skills, action.branch) === 0) throw new RuleError("Nothing learned in that branch yet.");
      const { skills, refund } = startOver(self.skills, action.branch);
      s.players[me] = { ...self, skillPoints: self.skillPoints + refund, skills, loadout: cleanLoadout(self.loadout, skills) };
      const b = BRANCHES.find((x) => x.id === action.branch)!;
      return { state: s, summary: `{me} started the ${b.name} branch over (${refund} point${refund === 1 ? "" : "s"} back).` };
    }

    case "loadout": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      if (!Array.isArray(action.skills)) throw new RuleError("Choose some skills.");
      if (new Set(action.skills).size > ARENA_SLOTS) throw new RuleError(`Take up to ${ARENA_SLOTS} skills into the arena.`);
      const loadout = cleanLoadout(action.skills, self.skills);
      if (loadout.length !== new Set(action.skills).size) throw new RuleError("Only active skills you've learned can go into the arena.");
      s.players[me] = { ...self, loadout };
      return { state: s, summary: `{me} chose ${loadout.length} skill${loadout.length === 1 ? "" : "s"} for the arena.`, quiet: true };
    }

    case "story-answer": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      const role = roleOf(s, me);
      const current = scene(s.story.at[me]);
      if (!current || current.id !== action.scene || !playsIn(current, role)) throw new RuleError("The story has moved on.");
      const choice = choicesFor(current, role).find((c) => c.id === action.choice);
      if (!choice) throw new RuleError("No such answer.");
      if (!choiceOpen(choice, together(self.attributes, other.attributes))) throw new RuleError("The two of you aren't strong enough together for that yet.");

      // A scene played alone: it changes your hero, and you move straight on.
      if (current.who !== "both") {
        const changed: PlayerState = { ...self, attributes: changeAttributes(self.attributes, choice.effects), road: choice.road ?? self.road };
        const gained = withXp(changed, current.xp ?? 10, s);
        s.players[me] = gained.player;
        partnerShare(s, partner, current.xp ?? 10);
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
        return { state: s, summary: there ? `{me} has made their choice at "${current.title}". Your turn!` : `{me} reached "${current.title}" and is waiting for you there.` };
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
        mine = withXp(mine, outcome.xp, s).player;
        theirs = withXp(theirs, outcome.xp, s).player;
      }
      s.players[me] = mine;
      s.players[partner] = theirs;
      s.coins += Math.round((outcome.coins ?? 0) * coinMultiplier(s));
      const waiting = { ...s.story.waiting };
      delete waiting[current.id];
      s.story = {
        ...s.story,
        at: { ...s.story.at, [me]: outcome.next, [partner]: outcome.next },
        waiting,
        history: [...s.story.history, { scene: current.id, players: [me, partner], answers: { [me]: choice.id, [partner]: partnerAnswer }, outcome: words }],
        flags: { ...s.story.flags, ...(outcome.flags ?? {}) },
      };
      // Both decisions, then what came of them. ({partner} is filled in with the other player's name.)
      return { state: s, summary: `"${current.title}": {me} chose "${choice.label}" and {partner} chose "${partnerChoice?.label ?? partnerAnswer}". ${words}` };
    }

    case "training": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      if (!isGameId(action.game)) throw new RuleError("No such game.");
      const g = trainingGame(action.game);
      // Wisdom Cards: a deck that's open, and the score from how many were right.
      let cards: { deck: Deck; right: number; mastered: boolean } | null = null;
      if (action.game === "cards") {
        if (!isDeckId(action.deck)) throw new RuleError("Choose a deck.");
        const d = wisdomDeck(action.deck);
        const locked = whyLocked(d, self.decks);
        if (locked) throw new RuleError(locked);
        const right = Math.max(0, Math.min(ROUND, Math.floor(action.right ?? 0)));
        cards = { deck: d, right, mastered: right >= MASTERY && (self.decks[d.id] ?? 0) < MASTERY };
      }
      // Games in levels (Tower Defense maps, Ant Hill levels): one that's open; winning the highest opens the next.
      const ladder =
        action.game === "td" || action.game === "ants"
          ? LADDERS[action.game]
          : action.game === "flock" && typeof action.map === "number"
            ? LADDERS[action.track === "quest" ? "flockQuest" : action.track === "battle" ? "flockBattle" : "flock"]
            : null;
      let td: { index: number; opens: number | null } | null = null;
      if (ladder) {
        const index = Math.floor(action.map ?? 0);
        if (!(index >= 0 && index < ladder.levels.length)) throw new RuleError(`No such ${ladder.noun}.`);
        if (index > self[ladder.key]) throw new RuleError(`Win ${ladder.prep} the ${ladder.levels[index - 1].name} to open the ${ladder.levels[index].name}.`);
        td = { index, opens: null };
      }
      const score = cards ? roundScore(cards.deck, cards.right) : Math.max(0, Math.min(500, Math.floor(action.score)));
      if (ladder && td) {
        // A real win scores at least so much (every wave held; the goal's worth of ants).
        const won = action.won === true && score >= ladder.levels[td.index].least;
        if (won && td.index === self[ladder.key] && td.index < ladder.levels.length - 1) td.opens = td.index + 1;
      }
      const points = Object.fromEntries(Object.entries(g.trains).map(([id, per]) => [id, (per ?? 0) * score])) as Partial<Record<AttributeId, number>>;
      const trained = trainWithTown(self, points, s);
      const earned = 10 + score * 2;
      const xp = withXp(trained.hero, earned, s);
      const best = Math.max(self.best[action.game] ?? 0, score);
      // Dual N-Back: the level played must be open; passing the highest open one opens the next.
      let nbackOpen = self.nbackOpen;
      let nbackNews = "";
      let nbackWhere = "";
      if (action.game === "nback" && typeof action.map === "number") {
        const played = Math.floor(action.map);
        if (!(played >= NBACK_MIN && played <= NBACK_MAX)) throw new RuleError("No such level.");
        if (played > self.nbackOpen) throw new RuleError(`Pass ${played - 1}-back to open ${played}-back.`);
        const percent = Math.max(0, Math.min(100, Math.floor(action.right ?? 0)));
        nbackWhere = ` at ${played}-back`;
        if (percent >= NBACK_PASS && played === self.nbackOpen && played < NBACK_MAX) {
          nbackOpen = played + 1;
          nbackNews = ` Passed ${played}-back with ${percent}%: ${played + 1}-back is open!`;
        }
      }
      const nback = action.game === "nback" && typeof action.level === "number" ? Math.max(1, Math.min(nbackOpen, Math.floor(action.level))) : self.nback;
      const decks = cards ? { ...self.decks, [cards.deck.id]: Math.max(self.decks[cards.deck.id] ?? 0, cards.right) } : self.decks;
      s.players[me] = {
        ...xp.player,
        best: { ...self.best, [action.game]: best },
        nback,
        nbackOpen,
        decks,
        tdMaps: self.tdMaps,
        antLevels: self.antLevels,
        flockLevels: self.flockLevels,
        flockQuests: self.flockQuests ?? 0,
        battleLevels: self.battleLevels ?? 0,
        ...(ladder && td?.opens ? { [ladder.key]: td.opens } : {}),
      };
      s.coins += Math.round(Math.floor(score / 3) * coinMultiplier(s));
      const shared = partnerShare(s, partner, earned);
      const village = bring(s, gameResources(action.game, score));
      const raised = trained.raised.length ? `: ${describeChange(Object.fromEntries(trained.raised.map((id) => [id, 1])) as AttributeChange)}` : "";
      if (cards) {
        const opened = cards.mastered ? DECKS.filter((d) => d.needs.includes(cards.deck.id) && whyLocked(d, self.decks) !== null && !whyLocked(d, decks)).map((d) => d.name) : [];
        const news = cards.mastered ? ` Mastered ${cards.deck.name}!${opened.length ? ` Opened ${opened.join(", ")}.` : ""}` : "";
        return {
          state: s,
          summary: `{me} answered ${cards.right} of ${ROUND} Wisdom Cards on ${cards.deck.name} (score ${score})${xp.note}${raised}.${news}${shared}${village}`,
        };
      }
      const where = ladder && td && td.index > 0 ? ` ${ladder.prep} the ${ladder.levels[td.index].name}` : nbackWhere;
      const opened = ladder && td?.opens ? ` The ${ladder.levels[td.opens].name} ${ladder.noun} is open!` : "";
      return { state: s, summary: `{me} trained at ${g.name}${where} (score ${score})${xp.note}${raised}.${opened}${nbackNews}${shared}${village}` };
    }

    case "arena": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      const kind: ArenaKind = action.arena && action.arena in ARENAS ? action.arena : "stone";
      const spec = ARENAS[kind];
      const opened = Math.max(self.arenas ?? 0, self.jungle ? 1 : 0);
      if (spec.tier > opened) throw new RuleError(`Win a match in the ${ARENAS[ARENA_LADDER[spec.tier - 1]].name} to open the ${spec.name}.`);
      const jungle = spec.tier > 0;
      const captures = Math.max(0, Math.min(400, Math.floor(action.captures)));
      const place = Math.max(1, Math.min(spec.runners, Math.floor(action.place)));
      const won = place === 1;
      // Higher arenas are harder, and pay more: half as much again for each step up.
      const pays = 1 + 0.5 * spec.tier;
      const earned = Math.round((20 + captures * 5 + (won ? 40 : place <= 3 ? 20 : 0)) * pays);
      const gained = withXp(self, earned, s);
      const bestKey = spec.tier === 0 ? "arena" : kind;
      let mine: PlayerState = { ...gained.player, best: { ...self.best, [bestKey]: Math.max(self.best[bestKey] ?? 0, captures) } };
      let theirs = other;
      const notes: string[] = [];
      if (won) {
        mine = { ...mine, attributes: changeAttributes(mine.attributes, { ambition: 1 }) };
        notes.push("+1 Ambition for winning");
        const next = ARENA_LADDER[spec.tier + 1];
        if (next && spec.tier === opened) {
          mine = { ...mine, arenas: spec.tier + 1, jungle: true };
          notes.push(`the ${ARENAS[next].name} arena is open`);
        }
      }
      // Stunning your own partner costs you a little nobility, and toughens them up.
      const stunned = Math.max(0, Math.min(20, Math.floor(action.stunnedPartner)));
      if (stunned > 0) {
        mine = { ...mine, attributes: changeAttributes(mine.attributes, { noble: -1 }) };
        theirs = trainWithTown(theirs, { resilient: stunned * 25 }, s).hero;
        notes.push("−1 Noble for stunning your partner, who toughened up");
      }
      // Helping your partner (Rally, Share, Inspire) trains your selflessness, and gives them XP too.
      const helped = Math.max(0, Math.min(50, Math.floor(action.helpedPartner ?? 0)));
      if (helped > 0) {
        mine = trainWithTown(mine, { selflessness: helped * 20 }, s).hero;
        theirs = withXp(theirs, helped * 5, s).player;
        notes.push(`helped your partner ${helped} time${helped === 1 ? "" : "s"}, and they gain XP too`);
      }
      s.players[me] = mine;
      s.players[partner] = theirs;
      s.coins += Math.round(captures * 2 * coinMultiplier(s) * pays);
      const shared = partnerShare(s, partner, earned);
      const village = bring(s, jungle ? { wool: Math.floor((captures * spec.tier) / 2), honey: Math.floor((captures * spec.tier) / 2), timber: Math.floor((captures * spec.tier) / 2), crystal: Math.floor((captures * spec.tier) / 6) } : { wool: Math.floor(captures / 2), honey: Math.floor(captures / 3) });
      const extra = notes.length ? ` (${notes.join("; ")})` : "";
      const where = jungle ? `in the ${spec.name}` : "in the arena";
      return { state: s, summary: `{me} caught ${captures} critter${captures === 1 ? "" : "s"} ${where}, finishing ${ordinal(place)}${gained.note}${extra}.${shared}${village}` };
    }

    case "build": {
      if (!isBuildingId(action.building)) throw new RuleError("No such building.");
      const b = building(action.building);
      const stage = s.village.stage;
      if ((b.stage ?? 0) > stage) throw new RuleError(`A ${b.name} needs a bigger place: grow into a ${STAGES[b.stage!].name.toLowerCase()} first.`);
      const count = s.town.filter((t) => t === b.id).length;
      const most = maxCount(b, stage);
      if (count >= most) throw new RuleError(most > 1 ? `The ${STAGES[stage].name.toLowerCase()} has room for ${most} ${b.name.toLowerCase()}s.` : `The ${STAGES[stage].name.toLowerCase()} already has a ${b.name}.`);
      if (!Number.isInteger(action.plot) || action.plot < 0 || action.plot >= STAGES[stage].plots || s.town[action.plot] !== null) throw new RuleError("That plot isn't free.");
      buy(s, b.cost, `a ${b.name}`);
      s.town[action.plot] = b.id;
      if (b.maxLevel) s.village.levels = { ...s.village.levels, [b.id]: 1 };
      // A fresh lot (the building's starting layout, and a house's starter furniture), whatever stood here before.
      const lots = { ...s.village.lots };
      if (b.house) lots[String(action.plot)] = newLot(b.id);
      else delete lots[String(action.plot)];
      s.village.lots = lots;
      if (b.onBuild) {
        s.players[me] = { ...self, attributes: changeAttributes(self.attributes, b.onBuild) };
        s.players[partner] = { ...other, attributes: changeAttributes(other.attributes, b.onBuild) };
      }
      const change = b.onBuild ? ` (${describeChange(b.onBuild)} for both)` : "";
      return { state: s, summary: `{me} built a ${b.name} in the village${change}.` };
    }

    case "upgrade": {
      if (!isBuildingId(action.building) || !s.town.includes(action.building)) throw new RuleError("The village hasn't got one of those.");
      const b = building(action.building);
      const level = s.village.levels[b.id] ?? 1;
      if (!b.maxLevel || level >= b.maxLevel) throw new RuleError(`The ${b.name} can't go any higher.`);
      buy(s, scaledCost(b.cost, level + 1), `${b.name} level ${level + 1}`);
      s.village.levels = { ...s.village.levels, [b.id]: level + 1 };
      return { state: s, summary: `{me} raised the ${b.name} to level ${level + 1}.` };
    }

    case "buy-home": {
      const price = Math.round(Number(action.price));
      if (typeof action.parcel !== "string" || !/^[0-9A-Z]{4,14}$/.test(action.parcel)) throw new RuleError("No such home.");
      if (typeof action.address !== "string" || !action.address.trim() || action.address.length > 120) throw new RuleError("No such home.");
      if (!Number.isFinite(price) || price < 10_000 || price > 2_000_000_000) throw new RuleError("That price doesn't look right.");
      if (s.homes.some((h) => h.parcel === action.parcel)) throw new RuleError("You own it already.");
      if (s.homes.length >= MAX_HOMES) throw new RuleError(`${MAX_HOMES} homes is plenty: sell one first.`);
      const units = unitsFor(price);
      if (s.coins < units) throw new RuleError(`${action.address} costs ${dollarText(price)}: you have ${dollars(s.coins)}.`);
      s.coins -= units;
      s.homes = [...s.homes, { parcel: action.parcel, address: action.address.trim(), x: Number(action.x) || 0, y: Number(action.y) || 0, price, by: me, at: now }];
      return { state: s, summary: `{me} bought ${action.address.trim()}, San Francisco, for ${dollarText(price)}.` };
    }

    case "sell-home": {
      const home = s.homes.find((h) => h.parcel === action.parcel);
      if (!home) throw new RuleError("You don't own that home.");
      s.coins += unitsFor(home.price);
      s.homes = s.homes.filter((h) => h !== home);
      return { state: s, summary: `{me} sold ${home.address} for ${dollarText(home.price)}.` };
    }

    case "expand": {
      const why = whyNotExpand(s.village, s.town);
      if (why) throw new RuleError(why);
      const from = STAGES[s.village.stage];
      const to = STAGES[s.village.stage + 1];
      buy(s, to.cost, `growing into a ${to.name.toLowerCase()}`);
      s.village = { ...s.village, stage: s.village.stage + 1 };
      const more = s.village.stage < MAX_STAGE ? "" : " It's as big as it gets now.";
      return {
        state: s,
        summary: `{me} grew the ${from.name.toLowerCase()} into a ${to.name.toLowerCase()}: ${to.plots - from.plots} new plots and ${to.fields - from.fields} new fields, and new buildings to build.${more}`,
      };
    }

    case "field": {
      if (!Number.isInteger(action.plot) || action.plot < 0 || action.plot >= STAGES[s.village.stage].fields) throw new RuleError("No such field.");
      const field = s.village.fields[action.plot];
      if (!field) {
        if (!isFieldKind(action.kind)) throw new RuleError("Choose what to make here.");
        const f = FIELDS[action.kind];
        buy(s, fieldCost(action.kind, 1), `a ${f.name.toLowerCase()}`);
        s.village.fields = s.village.fields.map((x, i) => (i === action.plot ? { kind: action.kind!, level: 1, since: now } : x));
        return { state: s, summary: `{me} made a ${f.name.toLowerCase()} in the fields.` };
      }
      const f = FIELDS[field.kind];
      if (!f.rate) throw new RuleError(`A ${f.name.toLowerCase()} doesn't get bigger.`);
      if (field.level >= FIELD_MAX_LEVEL) throw new RuleError("That field is as big as it gets.");
      // Bring the harvest in first, so the bigger field starts fresh.
      s.village = harvest(s.village, s.town, now).village;
      buy(s, fieldCost(field.kind, field.level + 1), `${f.name.toLowerCase()} level ${field.level + 1}`);
      s.village.fields = s.village.fields.map((x, i) => (i === action.plot && x ? { ...x, level: x.level + 1 } : x));
      return { state: s, summary: `{me} raised a ${f.name.toLowerCase()} to level ${field.level + 1}.` };
    }

    case "harvest": {
      const { village, got } = harvest(s.village, s.town, now);
      const words = RESOURCES.filter((r) => Math.floor(got[r.id]) > 0).map((r) => `${r.emoji} ${Math.floor(got[r.id])}`);
      if (words.length === 0) throw new RuleError("Nothing's ready to harvest yet (or the storehouse is full).");
      s.village = village;
      return { state: s, summary: `{me} brought in the harvest: ${words.join(" · ")}.` };
    }

    case "paint": {
      const g = openLot(lotOf(s, action.plot));
      const lv = action.level;
      if (!Number.isInteger(lv) || lv < 0 || lv >= LEVELS.length) throw new RuleError("There's no such floor.");
      const where = placeName(s, action.plot);
      const tiles = [...new Set(Array.isArray(action.tiles) ? action.tiles : [])];
      const edges = [...new Set(Array.isArray(action.edges) ? action.edges : [])];
      const tool = action.tool;
      if (tool === "floor" || tool === "unfloor" || tool === "room") {
        if (tiles.length === 0 || tiles.length > LOT_TILES || !tiles.every((i) => Number.isInteger(i) && i >= 0 && i < LOT_TILES)) throw new RuleError("Those tiles aren't on the lot.");
      } else if (edges.length === 0 || edges.length > EDGES || !edges.every((i) => Number.isInteger(i) && i >= 0 && i < EDGES)) throw new RuleError("Those walls aren't on the lot.");
      // A pattern of your own must be one the village has made, for the right thing.
      const ownPattern = (code: string | undefined, kind: "wall" | "floor") => {
        if (!code || code[0] !== (kind === "wall" ? "X" : "U")) return;
        if (s.village.styles[colorIndex(code[1])]?.kind !== kind) throw new RuleError(`No such ${kind} pattern: make one at a workbench.`);
      };
      if (tool === "floor" || tool === "room") ownPattern(action.style, "floor");
      if (tool === "wall") ownPattern(action.style, "wall");
      if (tool === "room") ownPattern(action.wall, "wall");
      if (tool === "trim" || tool === "untrim") {
        const code = tool === "untrim" ? "" : (action.style ?? "");
        if (tool === "trim" && !validTrim(code)) throw new RuleError("No such moulding.");
        const done = setTrim(g, lv, edges, code);
        if (done.skipped === edges.length) throw new RuleError("Mouldings go on walls (not fences or hedges): drag along a wall.");
        if (done.added > 0) buy(s, { timber: (TRIM_COST.timber ?? 0) * done.added }, done.added === 1 ? "a piece of moulding" : `${done.added} pieces of moulding`);
        setLot(s, action.plot, closeLot(done.grid));
        return { state: s, summary: tool === "untrim" ? `{me} took mouldings off at ${where}.` : `{me} put up ${TRIMS[trimOf(code).id].name.toLowerCase()} at ${where}.`, quiet: true };
      }
      if (tool === "floor" || tool === "room") {
        if (!action.style || !validGround(action.style)) throw new RuleError("No such floor.");
        if (lv !== GROUND && GROUNDS[groundOf(action.style).id].outdoor) throw new RuleError("That's for the yard, on the ground floor.");
        const laid = layFloor(g, lv, tiles, action.style);
        if (laid.skipped === tiles.length) throw new RuleError(lv > GROUND ? "An upper floor needs rooms (or floor) below it to stand on." : "Nothing to lay there.");
        let grid = laid.grid;
        if (tool === "room") {
          if (!action.wall || !validWall(action.wall)) throw new RuleError("No such wall.");
          const held = tiles.filter((i) => supported(g, lv, i));
          const built = buildWalls(grid, lv, perimeter(held), action.wall);
          if (built.added > 0) buy(s, { timber: (WALL_COST.timber ?? 0) * built.added }, built.added === 1 ? "a piece of wall" : `${built.added} pieces of wall`);
          grid = built.grid;
        }
        setLot(s, action.plot, closeLot(grid));
        return { state: s, summary: tool === "room" ? `{me} built a room at ${where}.` : `{me} laid floor at ${where}.`, quiet: true };
      }
      if (tool === "unfloor") {
        const removed = removeFloor(g, lv, tiles);
        if (removed.skipped === tiles.length) throw new RuleError(lv === GROUND ? "The ground floor is always there: lay lawn instead." : "Move what's standing there first.");
        setLot(s, action.plot, closeLot(removed.grid));
        return { state: s, summary: `{me} took floor away at ${where}.`, quiet: true };
      }
      if (tool === "wall") {
        if (!action.style || !validWall(action.style)) throw new RuleError("No such wall.");
        const built = buildWalls(g, lv, edges, action.style);
        if (built.skipped === edges.length) throw new RuleError("Something's in the way: move it first.");
        if (built.added > 0) buy(s, { timber: (WALL_COST.timber ?? 0) * built.added }, built.added === 1 ? "a piece of wall" : `${built.added} pieces of wall`);
        setLot(s, action.plot, closeLot(built.grid));
        return { state: s, summary: `{me} built walls at ${where}.`, quiet: true };
      }
      if (tool === "erase") {
        const erased = eraseWalls(g, lv, edges);
        setLot(s, action.plot, closeLot(erased.grid));
        for (const p of erased.removed) giveBack(s, p.item, p.free);
        return { state: s, summary: `{me} took walls down at ${where}.`, quiet: true };
      }
      throw new RuleError("No such tool.");
    }

    case "style": {
      const style = cleanStyle(action.style);
      if (!style) throw new RuleError("That pattern isn't finished: give it a name, three colours and its dots.");
      const benches = Object.values(s.village.lots).some((l) => l.items.some((p) => p.item === "workbench"));
      if (!benches) throw new RuleError("Patterns are made at a workbench: put one in any building first (Things → Exercise).");
      const styles = [...s.village.styles];
      const slot = action.slot;
      if (slot !== undefined) {
        if (!Number.isInteger(slot) || !styles[slot]) throw new RuleError("There's no such pattern to change.");
        if (styles[slot].kind !== style.kind) throw new RuleError("A wall pattern stays a wall pattern (and a floor a floor).");
        styles[slot] = style;
        s.village = { ...s.village, styles };
        return { state: s, summary: `{me} changed the ${style.kind} pattern "${style.name}" at the workbench.`, quiet: true };
      }
      if (styles.length >= MAX_STYLES) throw new RuleError(`The village keeps ${MAX_STYLES} patterns at most: change one instead.`);
      buy(s, STYLE_COST, `a new ${style.kind} pattern`);
      s.village = { ...s.village, styles: [...styles, style] };
      return { state: s, summary: `{me} made a new ${style.kind} pattern at the workbench: "${style.name}".` };
    }

    case "furnish": {
      const g = openLot(lotOf(s, action.plot));
      const b = s.town[action.plot]!;
      if (!isItemId(action.item)) throw new RuleError("No such thing to put in.");
      const def = ITEM[action.item];
      const thing = def.name.toLowerCase();
      if (def.improve && def.improve.building !== b) throw new RuleError(`The ${thing} belongs in the ${building(def.improve.building).name}.`);
      if (def.improve && g.items.filter((p) => p.item === action.item).length >= def.improve.max) throw new RuleError(`Only ${def.improve.max} of the ${thing} count here: that's plenty.`);
      if (g.items.length >= MAX_ITEMS) throw new RuleError("This lot is full.");
      const placed: PlacedItem = { uid: nextUid(g.items), item: action.item, lv: action.level, x: action.x, y: action.y };
      if (def.layer === "wall") {
        placed.e = action.e === "v" ? "v" : "h";
        placed.s = action.s === -1 ? -1 : 1;
      } else if (quarterTurns(action.r)) placed.r = quarterTurns(action.r);
      if (def.tint !== undefined && isColor(action.c)) placed.c = action.c;
      if (!fits(g, placed)) throw new RuleError(def.layer === "wall" ? "That goes on a wall." : def.stairs && action.level >= LEVELS.length - 1 ? "Stairs from the top floor would go nowhere." : "That doesn't fit there.");
      buy(s, def.cost, aName(def.name));
      setLot(s, action.plot, closeLot(layLanding({ ...g, items: [...g.items, placed] }, placed)));
      const where = placeName(s, action.plot);
      if (def.improve) return { state: s, summary: `{me} improved ${where} (${thing}): ${def.improve.blurb}` };
      if (def.workout) return { state: s, summary: `{me} put ${aName(def.name)} in ${where}, for working out.` };
      return { state: s, summary: `{me} put ${aName(def.name)} in ${where}.`, quiet: true };
    }

    case "move-item": {
      const g = openLot(lotOf(s, action.plot));
      const old = g.items.find((p) => p.uid === action.uid);
      if (!old) throw new RuleError("That's not there any more.");
      const def = ITEM[old.item];
      const moved: PlacedItem = { ...old, lv: action.level ?? old.lv, x: action.x, y: action.y };
      if (def.layer === "wall") {
        if (action.e) moved.e = action.e === "v" ? "v" : "h";
        if (action.s) moved.s = action.s === -1 ? -1 : 1;
      } else if (action.r !== undefined) {
        if (quarterTurns(action.r)) moved.r = quarterTurns(action.r);
        else delete moved.r;
      }
      if (!fits(g, moved, old.uid)) throw new RuleError("That doesn't fit there.");
      setLot(s, action.plot, closeLot(layLanding({ ...g, items: g.items.map((p) => (p.uid === old.uid ? moved : p)) }, moved)));
      return { state: s, summary: `{me} moved the ${def.name.toLowerCase()}.`, quiet: true };
    }

    case "recolor": {
      const g = openLot(lotOf(s, action.plot));
      const placed = g.items.find((p) => p.uid === action.uid);
      if (!placed) throw new RuleError("That's not there any more.");
      if (ITEM[placed.item].tint === undefined || !isColor(action.c)) throw new RuleError("That doesn't come in other colours.");
      setLot(s, action.plot, closeLot({ ...g, items: g.items.map((p) => (p.uid === placed.uid ? { ...p, c: action.c } : p)) }));
      return { state: s, summary: `{me} recoloured the ${ITEM[placed.item].name.toLowerCase()}.`, quiet: true };
    }

    case "remove-item": {
      const g = openLot(lotOf(s, action.plot));
      const placed = g.items.find((p) => p.uid === action.uid);
      if (!placed) throw new RuleError("That's not there any more.");
      setLot(s, action.plot, closeLot({ ...g, items: g.items.filter((p) => p.uid !== action.uid) }));
      // Taking something away gives back what it cost (as in a build mode), unless it came with the building.
      giveBack(s, placed.item, placed.free);
      return { state: s, summary: `{me} took the ${ITEM[placed.item].name.toLowerCase()} away.`, quiet: true };
    }

    case "use": {
      if (!hasCharacter(self)) throw new RuleError("Make your character first.");
      const placed = lotOf(s, action.plot).items.find((p) => p.uid === action.uid);
      if (!placed) throw new RuleError("That's not there any more.");
      const def = ITEM[placed.item];
      const thing = def.name.toLowerCase();
      if (!def.workout) throw new RuleError(`The ${thing} isn't for exercise.`);
      const wait = workoutWait(self, action.plot, placed.uid, now);
      if (wait > 0) throw new RuleError(`Have a rest first: the ${thing} is yours again in ${formatWait(wait)}.`);
      const trained = trainWithTown(self, { [def.workout.attribute]: def.workout.points }, s);
      const gained = withXp(trained.hero, 5, s);
      partnerShare(s, partner, 5);
      const workouts = Object.fromEntries(Object.entries(self.workouts ?? {}).filter(([, t]) => now - t < WORKOUT_HOURS * 3_600_000));
      workouts[workoutKey(action.plot, placed.uid)] = now;
      s.players[me] = { ...gained.player, workouts };
      const raised = trained.raised.length ? `: ${describeChange(Object.fromEntries(trained.raised.map((id) => [id, 1])) as AttributeChange)}` : "";
      return { state: s, summary: `{me} ${def.workout.verb}${gained.note}${raised}.` };
    }
  }
}

/** Pay for something from the village's resources and coins, or say what's missing. */
function buy(s: AdventureState, cost: Cost, what: string) {
  const missing = shortfall(cost, s.village, s.coins);
  if (missing) throw new RuleError(`Not enough for ${what} (${describeCost(cost)}): short of ${missing}.`);
  const paid = pay(cost, s.village, s.coins);
  s.village = paid.village;
  s.coins = paid.coins;
}

/** The lot of the building on a plot (its starting layout if nobody has changed it yet). */
function lotOf(s: AdventureState, plot: number): Lot {
  const b = Number.isInteger(plot) && plot >= 0 && plot < PLOTS ? s.town[plot] : null;
  if (!b) throw new RuleError("There's no building there.");
  const lot = s.village.lots[String(plot)];
  return lot && lot.b === b ? lot : defaultLot(b);
}

function setLot(s: AdventureState, plot: number, lot: Lot) {
  s.village.lots = { ...s.village.lots, [String(plot)]: lot };
}

/** Give back what a thing cost (unless it came with the building). */
function giveBack(s: AdventureState, item: ItemId, free?: boolean) {
  if (free) return;
  const back = refund(ITEM[item].cost, s.village, s.coins);
  s.village = back.village;
  s.coins = back.coins;
}

/** "a chair", "an oak tree", "some dumbbells". */
export function aName(name: string): string {
  const lower = name.toLowerCase();
  if (/[^s]s$/.test(lower) && !lower.endsWith("glass")) return `some ${lower}`;
  return `${/^[aeiou]/.test(lower) ? "an" : "a"} ${lower}`;
}

const quarterTurns = (r: unknown) => (Number.isInteger(r) ? (((r as number) % 4) + 4) % 4 : 0);

/** What to call a building's lot: "House 2", "the Storehouse". */
export function placeName(s: Pick<AdventureState, "town">, plot: number): string {
  const b = s.town[plot];
  if (b === "house") return `House ${s.town.slice(0, plot + 1).filter((t) => t === "house").length}`;
  return b ? `the ${building(b).name}` : "the village";
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

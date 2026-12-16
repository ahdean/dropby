import { HUNTER_HEROES, SIDE_MAX, teamOf, type BattleInput, type BattleMapId, type BattleOptions, type BuildId, type HeroKind, type ItemId, type Team } from "./battle";
import type { Dir } from "./flock";

/**
 * Flock & Fangs: Battle online, the rules for a room (pure; the connection
 * is components/adventure/useGameRoom.ts). Up to ten people, five a side:
 * each picks a hero (a sheep for the Flock, a wolf, bear or dragon for the
 * Fangs) and the host picks the map, how many heroes each side has (the
 * computer plays the rest) and how long it lasts.
 */

export const BATTLE_ROOM_MAX = SIDE_MAX * 2;

export interface BattleSetup {
  map: BattleMapId;
  /** Heroes on each side (people first; the computer makes up the rest). */
  flock: number;
  fangs: number;
  minutes: number;
}

export const DEFAULT_BATTLE_SETUP: BattleSetup = { map: "valley", flock: 5, fangs: 5, minutes: 15 };

/** A round, as the host starts it: everyone builds the same map from the seed. */
export interface BattleGame {
  round: number;
  seed: number;
  options: BattleOptions;
  /** Everyone's names, by id. */
  names: Record<string, string>;
}

/** What a guest's screen sends the host. */
export interface BattleRemoteInput {
  id: string;
  move: [number, number] | null;
  act: Dir | null;
  build: BuildId;
  ability: 0 | 1 | 2;
  recall: boolean;
  buy: ItemId | null;
}

/** The host keeps each guest's latest: the way they're holding, and one-off presses till the game uses them. */
export function mergeBattleInput(held: BattleInput, sent: BattleRemoteInput) {
  held.move = sent.move;
  held.build = sent.build;
  if (sent.act) held.act = sent.act;
  if (sent.ability) held.ability = sent.ability;
  if (sent.recall) held.recall = true;
  if (sent.buy) held.buy = sent.buy;
}

/**
 * A round for these people: everyone plays what they picked (five a side at
 * most: anyone past that plays for the other side), and the computer makes
 * each side up to the host's numbers with a mix of hunters.
 */
export function planBattle(people: { id: string; name: string; role: HeroKind }[], setup: BattleSetup, seed: number, round: number): BattleGame {
  const sides: Record<Team, { kind: HeroKind; pilot: string | null; name?: string }[]> = { 0: [], 1: [] };
  for (const p of people.slice(0, BATTLE_ROOM_MAX)) {
    let kind = p.role;
    let team = teamOf(kind);
    if (sides[team].length >= SIDE_MAX) {
      team = (1 - team) as Team;
      kind = team === 0 ? "sheep" : "wolf";
    }
    sides[team].push({ kind, pilot: p.id, name: p.name });
  }
  const want: Record<Team, number> = { 0: Math.min(SIDE_MAX, Math.max(1, Math.floor(setup.flock), sides[0].length)), 1: Math.min(SIDE_MAX, Math.max(1, Math.floor(setup.fangs), sides[1].length)) };
  while (sides[0].length < want[0]) sides[0].push({ kind: "sheep", pilot: null });
  // The computer's hunters: a mix, the kinds people didn't pick first.
  const picked = sides[1].map((h) => h.kind);
  const order = [...HUNTER_HEROES].sort((a, b) => picked.filter((k) => k === a).length - picked.filter((k) => k === b).length);
  for (let i = 0; sides[1].length < want[1]; i++) sides[1].push({ kind: order[i % order.length], pilot: null });
  return {
    round,
    seed,
    options: { map: setup.map, minutes: setup.minutes, heroes: [...sides[0], ...sides[1]] },
    names: Object.fromEntries(people.map((p) => [p.id, p.name])),
  };
}

/** Which side someone plays for in a round (null: they're not in it). */
export function battleSideIn(game: BattleGame, id: string): Team | null {
  const h = game.options.heroes.find((x) => x.pilot === id);
  return h ? teamOf(h.kind) : null;
}

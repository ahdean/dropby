import { HUNTER_HEROES, MOON, SIDE_MAX, SUN, type BattleInput, type BattleMapId, type BattleOptions, type BuildChoice, type HeroKind, type ItemId, type PaintId, type PowerupId, type ShopId, type SkillId, type Team } from "./battle";
import type { Dir } from "./flock";

/**
 * Flock & Fangs: Battle online, the rules for a room (pure; the connection
 * is components/adventure/useGameRoom.ts). Up to ten people, five a side:
 * each picks a side (☀️ Sun or 🌙 Moon) and a hero (a sheep, wolf, bear or
 * dragon); the host picks the map, how many heroes each side has (the
 * computer plays the rest) and how long it lasts.
 */

export const BATTLE_ROOM_MAX = SIDE_MAX * 2;

/** What someone in the room picked. */
export interface BattleRole {
  kind: HeroKind;
  team: Team;
}

export interface BattleSetup {
  map: BattleMapId;
  /** Heroes on each side (people first; the computer makes up the rest). */
  sun: number;
  moon: number;
  minutes: number;
}

export const DEFAULT_BATTLE_SETUP: BattleSetup = { map: "valley", sun: 5, moon: 5, minutes: 20 };

/** A round, as the host starts it: everyone builds the same map from the seed. */
export interface BattleGame {
  round: number;
  seed: number;
  options: BattleOptions;
  names: Record<string, string>;
}

/** What a guest's screen sends the host. */
export interface BattleRemoteInput {
  id: string;
  move: [number, number] | null;
  act: Dir | null;
  build: BuildChoice;
  ability: number;
  recall: boolean;
  buy: ShopId | null;
  use: PowerupId | null;
  learn: SkillId | null;
  sell: ItemId | null;
  tint: PaintId | null;
  tintAt: number;
  target: number;
}

/** The host keeps each guest's latest: the way they're holding, and one-off presses till the game uses them. */
export function mergeBattleInput(held: BattleInput, sent: BattleRemoteInput) {
  held.move = sent.move;
  held.build = sent.build;
  if (sent.act) held.act = sent.act;
  if (sent.ability) held.ability = sent.ability;
  if (sent.recall) held.recall = true;
  if (sent.buy) held.buy = sent.buy;
  if (sent.use) held.use = sent.use;
  if (sent.learn) held.learn = sent.learn;
  if (sent.sell) held.sell = sent.sell;
  if (sent.tint) {
    held.tint = sent.tint;
    held.tintAt = typeof sent.tintAt === "number" ? sent.tintAt : -1;
  }
  if (typeof sent.target === "number" && sent.target >= 0) held.target = sent.target;
}

/** The computer's heroes for a side: a mix, about two sheep to three hunters. */
export function computerHeroes(have: HeroKind[], want: number): HeroKind[] {
  const out: HeroKind[] = [];
  const all = [...have];
  for (let n = have.length; n < want; n++) {
    const sheep = all.filter((k) => k === "sheep").length;
    const hunters = all.length - sheep;
    let kind: HeroKind;
    if (sheep * 3 < hunters * 2 + 2) kind = "sheep";
    else {
      // The hunter kind the side has fewest of.
      kind = [...HUNTER_HEROES].sort((a, b) => all.filter((k) => k === a).length - all.filter((k) => k === b).length)[0];
    }
    out.push(kind);
    all.push(kind);
  }
  return out;
}

/**
 * A round for these people: everyone plays what they picked (five a side at
 * most: anyone past that plays for the other side), and the computer makes
 * each side up to the host's numbers with a mix of sheep and hunters.
 */
export function planBattle(people: { id: string; name: string; role: BattleRole }[], setup: BattleSetup, seed: number, round: number): BattleGame {
  const sides: Record<Team, BattleOptions["heroes"]> = { 0: [], 1: [] };
  for (const p of people.slice(0, BATTLE_ROOM_MAX)) {
    let team: Team = p.role?.team === MOON ? MOON : SUN;
    if (sides[team].length >= SIDE_MAX) team = (1 - team) as Team;
    sides[team].push({ kind: p.role?.kind ?? "sheep", team, pilot: p.id, name: p.name });
  }
  for (const team of [SUN, MOON] as Team[]) {
    const want = Math.min(SIDE_MAX, Math.max(1, Math.floor(team === SUN ? setup.sun : setup.moon), sides[team].length));
    for (const kind of computerHeroes(
      sides[team].map((h) => h.kind),
      want,
    ))
      sides[team].push({ kind, team, pilot: null });
  }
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
  return h ? h.team : null;
}

import { MAX_HUNTERS, TERRAINS, type FlockOptions, type HunterKind, type Terrain } from "./flock";

/**
 * Flock & Fangs online: the rules for a room (pure; the connection is in
 * components/adventure/useFlockRoom.ts). One person makes a game and shares
 * its code; the others join with it. Each picks what to play (a sheep, or a
 * wolf, bear or shark); the computer plays every other animal. The host's
 * screen runs the game and sends the others where everyone is a few times a
 * second; their screens send back what they're pressing.
 */

export type FlockRole = "sheep" | HunterKind;
export const FLOCK_ROLES: FlockRole[] = ["sheep", "wolf", "bear", "shark", "dragon"];

/** The most people in one game. */
export const ROOM_MAX = 6;

/** What the host has picked for the next round. */
export interface RoomSetup {
  sheep: number;
  wolves: number;
  bears: number;
  sharks: number;
  dragons?: number;
  minutes: number;
  terrain: Terrain;
}

export const DEFAULT_ROOM_SETUP: RoomSetup = { sheep: 10, wolves: 3, bears: 0, sharks: 0, dragons: 0, minutes: 3, terrain: "meadow" };

/** A round, as the host starts it: everyone builds the same map from the seed. */
export interface RoomGame {
  round: number;
  seed: number;
  /** The round's options (each screen puts in its own side). */
  options: FlockOptions;
  /** Everyone's names, by id. */
  names: Record<string, string>;
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

/** A new game's code: four letters (no I or O, to save mix-ups). */
export function newRoomCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 4; i++) code += LETTERS[Math.floor(random() * LETTERS.length)];
  return code;
}

/** A code as typed: capitals, letters only (null: not a code). */
export function cleanRoomCode(typed: string): string | null {
  const code = typed.toUpperCase().replace(/[^A-Z]/g, "");
  return code.length === 4 ? code : null;
}

/** The same run of numbers on every screen from one seed. */
export function seeded(seed: number): () => number {
  let s = Math.max(1, Math.floor(seed) % 2147483647);
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** A role that can be played on a map (no sharks without water: they play a wolf). */
export const roleOn = (role: FlockRole, terrain: Terrain): FlockRole => (role === "shark" && !TERRAINS[terrain].sea ? "wolf" : role);

/**
 * A round for these people: at least as many of each animal as people want
 * to play it, at most eight hunters in all, and who plays which animal
 * ("s0" the first sheep; hunters are counted wolves first, then bears, then sharks).
 */
export function planRound(people: { id: string; name: string; role: FlockRole }[], setup: RoomSetup, seed: number, round: number): RoomGame {
  const sea = TERRAINS[setup.terrain].sea === true;
  const by: Record<FlockRole, string[]> = { sheep: [], wolf: [], bear: [], shark: [], dragon: [] };
  for (const p of people.slice(0, ROOM_MAX)) by[roleOn(p.role, setup.terrain)].push(p.id);
  const need: Record<HunterKind, number> = { wolf: by.wolf.length, bear: by.bear.length, shark: by.shark.length, dragon: by.dragon.length };
  const counts: Record<HunterKind, number> = {
    wolf: Math.max(Math.max(0, Math.floor(setup.wolves)), need.wolf),
    bear: Math.max(Math.max(0, Math.floor(setup.bears)), need.bear),
    shark: sea ? Math.max(Math.max(0, Math.floor(setup.sharks)), need.shark) : 0,
    dragon: Math.max(Math.max(0, Math.floor(setup.dragons ?? 0)), need.dragon),
  };
  // Sharks can't reach a sheep inland: there's always a hunter that can.
  const inland = () => counts.wolf + counts.bear + counts.dragon;
  if (inland() === 0) counts.wolf = 1;
  while (inland() + counts.shark > MAX_HUNTERS) {
    const spare = (["shark", "bear", "dragon", "wolf"] as const).find((k) => counts[k] > need[k] && !(k !== "shark" && inland() <= 1));
    if (!spare) break;
    counts[spare]--;
  }
  const sheep = Math.min(16, Math.max(1, Math.floor(setup.sheep), by.sheep.length));
  const pilots: Record<string, string> = {};
  by.sheep.forEach((id, i) => (pilots[`s${i}`] = id));
  by.wolf.forEach((id, i) => (pilots[`h${i}`] = id));
  by.bear.forEach((id, i) => (pilots[`h${counts.wolf + i}`] = id));
  by.shark.forEach((id, i) => (pilots[`h${counts.wolf + counts.bear + i}`] = id));
  by.dragon.forEach((id, i) => (pilots[`h${counts.wolf + counts.bear + counts.shark + i}`] = id));
  return {
    round,
    seed,
    options: { side: "sheep", sheep, wolves: counts.wolf, bears: counts.bear, sharks: counts.shark, dragons: counts.dragon, minutes: setup.minutes, terrain: setup.terrain, level: null, pilots },
    names: Object.fromEntries(people.map((p) => [p.id, p.name])),
  };
}

/** Which side someone is on in a round (null: they're not in it). */
export function sideIn(game: RoomGame, id: string): "sheep" | "wolf" | null {
  const key = Object.entries(game.options.pilots ?? {}).find(([, who]) => who === id)?.[0];
  return key ? (key.startsWith("s") ? "sheep" : "wolf") : null;
}

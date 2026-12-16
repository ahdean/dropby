"use client";

import type { BuildId, Dir, FlockInput, FlockSnapshot } from "@/lib/adventure/flock";
import { DEFAULT_ROOM_SETUP, ROOM_MAX, planRound, type FlockRole, type RoomGame, type RoomSetup } from "@/lib/adventure/flock-room";
import { useGameRoom, type RoomConfig } from "./useGameRoom";

export type { RoomPerson } from "./useGameRoom";

/** What a guest's screen sends the host: what they're pressing. */
export interface RemoteInput {
  id: string;
  move: Dir | null;
  act: Dir | null;
  farm: BuildId;
  sprint: boolean;
}

const FLOCK_ROOM: RoomConfig<RoomSetup, FlockRole, RoomGame, FlockInput, RemoteInput> = {
  prefix: "flock",
  max: ROOM_MAX,
  defaultSetup: DEFAULT_ROOM_SETUP,
  defaultRole: "sheep",
  plan: planRound,
  blankInput: () => ({ move: null, act: null, farm: "medium", sprint: false }),
  mergeInput: (cur, p) => {
    cur.move = p.move;
    cur.farm = p.farm;
    if (p.act) cur.act = p.act;
    if (p.sprint) cur.sprint = true;
  },
};

/**
 * A Flock & Fangs chase room over Supabase Realtime (see useGameRoom): who's
 * here, the host's setup, the start of each round, then the host's
 * snapshots and the guests' key presses. Nothing is kept in the database.
 */
export function useFlockRoom(me: { id: string; name: string }, on: { start: (game: RoomGame, hosting: boolean) => void; lobby: () => void; hostGone: () => void }) {
  return useGameRoom<RoomSetup, FlockRole, RoomGame, FlockSnapshot, FlockInput, RemoteInput>(me, on, FLOCK_ROOM);
}

export type FlockRoom = ReturnType<typeof useFlockRoom>;

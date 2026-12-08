"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import type { BuildId, Dir, FlockInput, FlockSnapshot } from "@/lib/adventure/flock";
import { DEFAULT_ROOM_SETUP, ROOM_MAX, newRoomCode, planRound, type FlockRole, type RoomGame, type RoomSetup } from "@/lib/adventure/flock-room";

/** Someone in the room. */
export interface RoomPerson {
  id: string;
  name: string;
  role: FlockRole;
  host: boolean;
  since: number;
}

/** What a guest's screen sends the host: what they're pressing. */
export interface RemoteInput {
  id: string;
  move: Dir | null;
  act: Dir | null;
  farm: BuildId;
  sprint: boolean;
}

type Status = "idle" | "joining" | "in";

/**
 * A Flock & Fangs room over Supabase Realtime: who's here (presence), the
 * host's setup, the start of each round, and then, many times a second, the
 * host's snapshots and the guests' key presses (broadcast). Nothing is kept
 * in the database.
 *
 * The callbacks run when a round starts, when the host goes back to the
 * lobby, and when the host has gone (for a few seconds).
 */
export function useFlockRoom(
  me: { id: string; name: string },
  on: { start: (game: RoomGame, hosting: boolean) => void; lobby: () => void; hostGone: () => void },
) {
  const [code, setCode] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [people, setPeople] = useState<RoomPerson[]>([]);
  const [hosting, setHosting] = useState(false);
  const [setup, setSetup] = useState<RoomSetup>(DEFAULT_ROOM_SETUP);
  /** A round is on (a guest joining now waits for the next). */
  const [playing, setPlaying] = useState(false);
  const [role, setRole] = useState<FlockRole>("sheep");

  const channel = useRef<RealtimeChannel | null>(null);
  const hostingRef = useRef(false);
  const setupRef = useRef<RoomSetup>(DEFAULT_ROOM_SETUP);
  const playingRef = useRef(false);
  const roleRef = useRef<FlockRole>("sheep");
  const sinceRef = useRef(0);
  const roundRef = useRef(0);
  const seenHost = useRef(false);
  const callbacks = useRef(on);
  /** The host's latest snapshot, when it came, and a count of them. */
  const snap = useRef<{ snap: FlockSnapshot; at: number; seq: number } | null>(null);
  /** On the host: each guest's latest key presses. */
  const inputs = useRef<Record<string, FlockInput>>({});
  /** Who's here now (ids). */
  const present = useRef<Set<string>>(new Set());

  useEffect(() => {
    callbacks.current = on;
  });

  const send = useCallback((event: string, payload: unknown) => {
    void channel.current?.send({ type: "broadcast", event, payload });
  }, []);

  const sendSnap = useCallback((s: FlockSnapshot) => send("snap", s), [send]);
  const sendInput = useCallback((i: RemoteInput) => send("input", i), [send]);

  const close = useCallback(() => {
    const ch = channel.current;
    channel.current = null;
    if (ch) {
      void ch.untrack().catch(() => {});
      void getSupabase().removeChannel(ch);
    }
    hostingRef.current = false;
    playingRef.current = false;
    seenHost.current = false;
    present.current = new Set();
    inputs.current = {};
    snap.current = null;
    setHosting(false);
    setPlaying(false);
    setPeople([]);
    setCode(null);
    setStatus("idle");
  }, []);

  const open = useCallback(
    (room: string, host: boolean) => {
      close();
      setError(null);
      setCode(room);
      setStatus("joining");
      hostingRef.current = host;
      setHosting(host);
      sinceRef.current = Date.now();
      const ch = getSupabase().channel(`flock:${room}`, { config: { broadcast: { self: false }, presence: { key: me.id } } });
      channel.current = ch;
      ch.on("presence", { event: "sync" }, () => {
        const state = ch.presenceState<{ name: string; role: FlockRole; host: boolean; since: number }>();
        const list: RoomPerson[] = Object.entries(state)
          .map(([id, metas]) => ({ id, name: metas[0]?.name ?? "Someone", role: metas[0]?.role ?? "sheep", host: metas[0]?.host === true, since: metas[0]?.since ?? 0 }))
          .sort((a, b) => a.since - b.since);
        present.current = new Set(list.map((p) => p.id));
        setPeople(list);
        if (list.some((p) => p.host)) seenHost.current = true;
        // Too many: the last to come is turned away.
        if (!hostingRef.current && list.length > ROOM_MAX && list.findIndex((p) => p.id === me.id) >= ROOM_MAX) {
          close();
          setError(`That game is full (${ROOM_MAX} people).`);
          return;
        }
        // Someone new: the host tells them the setup.
        if (hostingRef.current) send("setup", { setup: setupRef.current, playing: playingRef.current });
      });
      ch.on("broadcast", { event: "setup" }, ({ payload }) => {
        setupRef.current = payload.setup;
        setSetup(payload.setup);
        playingRef.current = payload.playing === true;
        setPlaying(payload.playing === true);
      });
      ch.on("broadcast", { event: "start" }, ({ payload }) => {
        snap.current = null;
        playingRef.current = true;
        setPlaying(true);
        callbacks.current.start(payload as RoomGame, false);
      });
      ch.on("broadcast", { event: "lobby" }, () => {
        playingRef.current = false;
        setPlaying(false);
        callbacks.current.lobby();
      });
      ch.on("broadcast", { event: "snap" }, ({ payload }) => {
        snap.current = { snap: payload as FlockSnapshot, at: performance.now(), seq: (snap.current?.seq ?? 0) + 1 };
      });
      ch.on("broadcast", { event: "input" }, ({ payload }) => {
        if (!hostingRef.current) return;
        const p = payload as RemoteInput;
        const cur = (inputs.current[p.id] ??= { move: null, act: null, farm: "medium", sprint: false });
        cur.move = p.move;
        cur.farm = p.farm;
        if (p.act) cur.act = p.act;
        if (p.sprint) cur.sprint = true;
      });
      ch.subscribe((state) => {
        if (state === "SUBSCRIBED") {
          void ch.track({ name: me.name, role: roleRef.current, host, since: sinceRef.current });
          setStatus("in");
        } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
          if (channel.current !== ch) return;
          close();
          setError("Couldn't connect to the game. Check your connection and try again.");
        }
      });
    },
    [close, me.id, me.name, send],
  );

  // A guest with no host for a few seconds: the code was wrong, or the host has gone.
  const hostHere = people.some((p) => p.host);
  useEffect(() => {
    if (status !== "in" || hosting || hostHere) return;
    const timer = setTimeout(() => {
      const gone = seenHost.current;
      close();
      setError(gone ? "The host has left the game." : "No game with that code. Check it with whoever made it.");
      if (gone) callbacks.current.hostGone();
    }, 4000);
    return () => clearTimeout(timer);
  }, [status, hosting, hostHere, close]);

  // Leaving the page leaves the room.
  useEffect(() => () => close(), [close]);

  return {
    code,
    status,
    error,
    people,
    hosting,
    setup,
    playing,
    role,
    snap,
    inputs,
    present,
    /** Make a new game (you're its host). */
    create: () => open(newRoomCode(), true),
    join: (room: string) => open(room, false),
    leave: () => {
      close();
      setError(null);
    },
    pickRole: (next: FlockRole) => {
      roleRef.current = next;
      setRole(next);
      void channel.current?.track({ name: me.name, role: next, host: hostingRef.current, since: sinceRef.current });
    },
    /** The host changes the setup (everyone sees it). */
    changeSetup: (patch: Partial<RoomSetup>) => {
      const next = { ...setupRef.current, ...patch };
      setupRef.current = next;
      setSetup(next);
      send("setup", { setup: next, playing: playingRef.current });
    },
    /** The host starts a round with everyone here. */
    start: () => {
      if (!hostingRef.current) return;
      roundRef.current += 1;
      const game = planRound(people, setupRef.current, 1 + Math.floor(Math.random() * 2147483640), roundRef.current);
      inputs.current = {};
      playingRef.current = true;
      setPlaying(true);
      send("start", game);
      callbacks.current.start(game, true);
    },
    /** The host takes everyone back to the lobby. */
    toLobby: () => {
      if (!hostingRef.current) return;
      playingRef.current = false;
      setPlaying(false);
      send("lobby", {});
      send("setup", { setup: setupRef.current, playing: false });
      callbacks.current.lobby();
    },
    sendSnap,
    sendInput,
  };
}

export type FlockRoom = ReturnType<typeof useFlockRoom>;

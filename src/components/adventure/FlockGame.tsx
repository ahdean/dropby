"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { oneOf, useRemembered } from "@/lib/remember";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/data/session";
import { useMe } from "@/lib/data/profiles";
import {
  BUILDABLE,
  BUILD_IDS,
  FARMS,
  FARM_IDS,
  FLOCK_LEVELS,
  FLOCK_QUESTS,
  HUNTERS,
  HUNTER_KINDS,
  MAX_HUNTERS,
  FLOCK_ROUNDS,
  RELEASE,
  SHEEP_STEP,
  SPRINT_TIME,
  TERRAINS,
  applySnapshot,
  createFlock,
  eventGood,
  flockOdds,
  flockScore,
  hasWorkshop,
  hunterStrength,
  isUpgrade,
  levelEmoji,
  levelName,
  levelNumber,
  levelOptions,
  levelRound,
  pilotsAnimal,
  questNext,
  questOptions,
  questProgress,
  snapshotOf,
  stepFlock,
  timeLeft,
  type BuildId,
  type Dir,
  type Flock,
  type FlockInput,
  type FlockOptions,
  type HunterKind,
  type Terrain,
} from "@/lib/adventure/flock";
import { seeded, sideIn, type FlockRole, type RoomGame } from "@/lib/adventure/flock-room";
import { T, drawFlock, drawGround, placeOf, stepOf } from "./flock-draw";
import { AnimalCounts, FlockLobby, MapChoice, RoleChoice, RoundChoice, lineUp } from "./FlockSetup";
import { useFlockRoom } from "./useFlockRoom";
import { BattleGame } from "./BattleGame";

/** On a phone: the window of tiles round you. */
const NARROW_W = 20;
const NARROW_H = 15;
/** On a computer: the most tiles shown at once (bigger maps follow you). */
const DESK_W = 60;
const DESK_H = 40;

const MOVE_KEYS: Record<string, Dir> = { w: "up", a: "left", s: "down", d: "right", ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right" };
const ACT_KEYS: Record<string, Dir> = { i: "up", j: "left", k: "down", l: "right" };
const ARROW: Record<Dir, string> = { up: "▲", left: "◀", down: "▼", right: "▶" };
const PAD: (Dir | "")[] = ["", "up", "", "left", "", "right", "", "down", ""];

interface Hud {
  w: number;
  h: number;
  level: number | null;
  /** A quest: which, what to do next, and how much is done. */
  quest: number | null;
  goal: string;
  goalDone: number;
  goalAll: number;
  terrain: Terrain;
  /** Sheep in the hunters' pens. */
  penned: number;
  rescues: number;
  t: number;
  left: number;
  free: number;
  total: number;
  gold: number;
  built: number;
  /** You have a workshop standing (upgrades are open). */
  workshop: boolean;
  caught: number;
  broken: number;
  meAlive: boolean;
  /** What you play: null a sheep. */
  kind: HunterKind | null;
  /** Seconds till your next sprint (-1: you don't sprint). */
  sprint: number;
  events: { text: string; good: boolean; key: string }[];
  over: boolean;
  won: boolean | null;
  score: number;
  odds: number;
}

function hudOf(f: Flock, me: string): Hud {
  const mine = pilotsAnimal(f, me);
  const sheep = mine && "sheep" in mine ? mine.sheep : null;
  const hunter = mine && "hunter" in mine ? mine.hunter : null;
  const side = sheep ? "sheep" : hunter ? "wolf" : f.side;
  return {
    w: f.w,
    h: f.h,
    level: f.level,
    quest: f.quest?.index ?? null,
    goal: f.quest ? questNext(f.quest) : "",
    goalDone: f.quest ? questProgress(f.quest)[0] : 0,
    goalAll: f.quest ? questProgress(f.quest)[1] : 0,
    terrain: f.terrain,
    penned: f.sheep.filter((s) => !s.alive).length,
    rescues: sheep?.rescues ?? 0,
    t: f.t,
    left: timeLeft(f),
    free: f.sheep.filter((s) => s.alive).length,
    total: f.sheep.length,
    gold: sheep ? Math.floor(sheep.gold) : 0,
    built: sheep?.built ?? 0,
    workshop: sheep ? hasWorkshop(f, sheep) : false,
    caught: hunter?.caught ?? 0,
    broken: hunter?.broken ?? 0,
    meAlive: sheep ? sheep.alive : true,
    kind: side === "sheep" ? null : (hunter?.kind ?? "wolf"),
    sprint: hunter && HUNTERS[hunter.kind].sprints ? Math.max(0, Math.ceil(hunter.sprintReady - f.t)) : -1,
    events: f.events
      .filter((e) => (!e.to || e.to === me) && f.t - e.t < 4)
      .map((e, i) => ({ text: e.text, good: eventGood(e, side), key: `${i}:${e.t}:${e.text}` })),
    over: f.over,
    won: f.won,
    score: flockScore(f, me),
    odds: flockOdds(side, f.sheep.length, hunterStrength(f)),
  };
}

/** Online: an animal whose person has been gone a few seconds is the computer's from then on. */
function handOver(f: Flock, present: Set<string>, away: Record<string, number>, now: number, names: Record<string, string>, me: string, hosting: boolean) {
  for (const m of [...f.sheep, ...f.wolves]) {
    if (!m.player || !m.pilot || m.pilot === me) continue;
    if (present.has(m.pilot)) {
      delete away[m.pilot];
      continue;
    }
    away[m.pilot] ??= now;
    if (now - away[m.pilot] < 5000) continue;
    const who = names[m.pilot] ?? "Someone";
    m.player = false;
    m.pilot = null;
    if (hosting) {
      f.events.push({ t: f.t, text: `${who} left: the computer plays for them.`, good: false, tone: "bad" });
      if (f.events.length > 6) f.events.shift();
    }
  }
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const subscribeNarrow = (cb: () => void) => {
  const m = window.matchMedia("(max-width: 639px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const narrowNow = () => window.matchMedia("(max-width: 639px)").matches;
const subscribeCoarse = (cb: () => void) => {
  const m = window.matchMedia("(pointer: coarse)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const coarseNow = () => window.matchMedia("(pointer: coarse)").matches;

/** Free play's setup: what you play, and how many of everything. */
interface FreeSetup {
  role: FlockRole;
  sheep: number;
  wolves: number;
  bears: number;
  sharks: number;
  dragons: number;
  minutes: number;
  terrain: Terrain;
}

/** Keep a free-play setup playable: one of what you play, sharks only with water, eight hunters at most. */
function fitFree(o: FreeSetup): FreeSetup {
  const n = { ...o };
  const sea = TERRAINS[n.terrain].sea === true;
  if (n.role === "shark" && !sea) n.role = "wolf";
  if (n.role === "wolf") n.wolves = Math.max(1, n.wolves);
  if (n.role === "bear") n.bears = Math.max(1, n.bears);
  if (n.role === "shark") n.sharks = Math.max(1, n.sharks);
  if (n.role === "dragon") n.dragons = Math.max(1, n.dragons);
  const keep = (k: HunterKind) => (n.role === k ? 1 : 0);
  while (n.wolves + n.bears + n.dragons + (sea ? n.sharks : 0) > MAX_HUNTERS) {
    if (sea && n.sharks > keep("shark")) n.sharks--;
    else if (n.bears > keep("bear")) n.bears--;
    else if (n.dragons > keep("dragon")) n.dragons--;
    else n.wolves--;
  }
  return n;
}

const freeOptions = (o: FreeSetup): FlockOptions => ({
  side: o.role === "sheep" ? "sheep" : "wolf",
  as: o.role === "sheep" ? undefined : o.role,
  sheep: o.sheep,
  wolves: o.wolves,
  bears: o.bears,
  sharks: TERRAINS[o.terrain].sea ? o.sharks : 0,
  dragons: o.dragons,
  minutes: o.minutes,
  terrain: o.terrain,
  level: null,
});

/**
 * Flock & Fangs on screen. Pick a level (played as a sheep; winning opens
 * the next), set up free play (what you play, how many sheep, wolves, bears
 * and sharks, the map, how long), or play online with friends. A sheep walks
 * with WASD and builds with IJKL (1–7 picks the farm, 8 Upgrade; tap twice
 * at a farm to clear it); a hunter runs with WASD, bites with
 * IJKL and sprints with Space. On a phone: hold the arrows to walk and tap
 * the build (or bite) pad. F (or the ⛶ button) goes full screen.
 */
export function FlockGame({
  opened,
  quests,
  battles,
  onDone,
  onBack,
  note,
  busy,
}: {
  /** How many Survivor levels past the first are open. */
  opened: number;
  /** How many quests, and Battle levels, past the first are open. */
  quests: number;
  battles: number;
  /** The score, the level played (null: free play or online), whether the player's side won, and which levels it was one of (Survivor if not given). */
  onDone: (score: number, level: number | null, won: boolean, track?: "quest" | "battle") => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const { userId } = useSession();
  const { me: profile } = useMe();
  const myName = profile?.name?.split(" ")[0] || "Player";
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flock = useRef<Flock | null>(null);
  const ground = useRef<HTMLCanvasElement | null>(null);
  const input = useRef<FlockInput>({ move: null, act: null, farm: "medium", sprint: false });
  const held = useRef<Dir[]>([]);
  const reported = useRef(false);
  /** Online: whether this screen runs the game, and everyone's names (null: on your own). */
  const net = useRef<{ hosting: boolean; names: Record<string, string> } | null>(null);
  const narrow = useSyncExternalStore(subscribeNarrow, narrowNow, () => false);
  const coarse = useSyncExternalStore(subscribeCoarse, coarseNow, () => false);
  const [opts, setOpts] = useState<FlockOptions>({ side: "sheep", sheep: 10, wolves: 4, minutes: 3, terrain: "meadow" });
  /** Free play's own settings (kept while levels are played). */
  const [free, setFree] = useState<FreeSetup>({ role: "sheep", sheep: 10, wolves: 4, bears: 0, sharks: 0, dragons: 0, minutes: 3, terrain: "meadow" });
  const [mode, setMode] = useRemembered<"levels" | "quests" | "free" | "online" | "battle">("flock", "levels", { read: oneOf(["levels", "quests", "free", "online", "battle"]) });
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [farm, setFarm] = useState<BuildId>("medium");
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [full, setFull] = useState(false);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const [online, setOnline] = useState<{ hosting: boolean; names: Record<string, string> } | null>(null);

  const begin = (o: FlockOptions, netInfo: { hosting: boolean; names: Record<string, string> } | null = null, seed?: number) => {
    const f = createFlock(o, seed === undefined ? Math.random : seeded(seed));
    flock.current = f;
    net.current = netInfo;
    ground.current = drawGround(f);
    input.current = { move: null, act: null, farm, sprint: false };
    held.current = [];
    reported.current = false;
    setOnline(netInfo);
    setOpts(o);
    setSpeed(1);
    setPaused(false);
    setHud(hudOf(f, netInfo ? userId : "me"));
    setRound((r) => r + 1);
    // On a phone, bring the whole game (map and pads) into view.
    if (narrow && !full) requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  const leaveFull = () => {
    setFull(false);
    if (typeof document !== "undefined" && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  /** Back to the setup (or the online lobby). */
  const toSetup = () => {
    leaveFull();
    net.current = null;
    setOnline(null);
    setRound(0);
  };

  const room = useFlockRoom(
    { id: userId, name: myName },
    {
      start: (game: RoomGame, hosting: boolean) => {
        const side = sideIn(game, userId);
        if (!side) return;
        setMode("online");
        begin({ ...game.options, side }, { hosting, names: game.names }, game.seed);
      },
      lobby: () => {
        setMode("online");
        toSetup();
      },
      hostGone: () => {
        const f = flock.current;
        if (!net.current || !f || f.over) return;
        f.over = true;
        f.won = null;
        f.events.push({ t: f.t, text: "The host left: the game's over.", good: false, tone: "bad" });
      },
    },
  );
  const { inputs: roomInputs, snap: roomSnap, present: roomPresent, sendSnap, sendInput } = room;

  /** Online, as a guest: send the host what you're pressing (a press is sent once). */
  const pushInput = useCallback(() => {
    const nt = net.current;
    if (!nt || nt.hosting) return;
    const i = input.current;
    sendInput({ id: userId, move: i.move, act: i.act, farm: i.farm, sprint: Boolean(i.sprint) });
    i.act = null;
    i.sprint = false;
  }, [sendInput, userId]);

  const pickFarm = (id: BuildId) => {
    setFarm(id);
    input.current.farm = id;
    pushInput();
  };

  const toggleFull = () => {
    if (full) {
      leaveFull();
      return;
    }
    setFull(true);
    // The real thing where the browser allows it; otherwise (an iPhone) the game just fills the window.
    const el = top.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    try {
      if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // Filling the window will do.
    }
  };

  // For handlers set up once a round: the latest of what changes from one render to the next.
  const latest = useRef({ onDone, toggleFull, leaveFull, sheep: true });
  useEffect(() => {
    latest.current = { onDone, toggleFull, leaveFull, sheep: hud?.kind === null };
  });

  // Leaving the browser's full screen (Esc) leaves ours too.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Full screen: the page behind doesn't scroll, and the map fits the space it has.
  useEffect(() => {
    if (!full || !round) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = stageRef.current;
    const ro = el
      ? new ResizeObserver(([entry]) => {
          if (entry) setStage({ w: entry.contentRect.width, h: entry.contentRect.height });
        })
      : null;
    if (el) ro?.observe(el);
    return () => {
      document.body.style.overflow = before;
      ro?.disconnect();
    };
  }, [full, round]);

  // The game loop: move on (or, online as a guest, catch up with the host), draw, and now and then refresh the numbers.
  useEffect(() => {
    if (!round) return;
    let raf = 0;
    let last = -1;
    let lastHud = 0;
    let lastSnap = 0;
    let farmsAt = 0;
    let sentFarms = -1;
    let lastInput = 0;
    let lastCheck = 0;
    let seen = 0;
    let base: { t: number; at: number } | null = null;
    const away: Record<string, number> = {};
    const frame = (now: number) => {
      const f = flock.current;
      const g = ground.current;
      const ctx = canvas.current?.getContext("2d");
      if (!f || !g || !ctx) return;
      const nt = net.current;
      const meNow = nt ? userId : "me";
      const dt = last < 0 ? 0 : Math.min(0.1, (now - last) / 1000) * (nt ? 1 : speed);
      last = now;
      if (!nt) {
        if (!paused) stepFlock(f, dt, input.current, Math.random);
      } else if (nt.hosting) {
        if (!f.over) stepFlock(f, dt, { ...roomInputs.current, [userId]: input.current }, Math.random);
        if (now - lastCheck > 1000) {
          lastCheck = now;
          handOver(f, roomPresent.current, away, now, nt.names, userId, true);
        }
        if (now - lastSnap > 140 && !f.over) {
          lastSnap = now;
          const withFarms = f.farmsVersion !== sentFarms || now - farmsAt > 2000;
          if (withFarms) {
            sentFarms = f.farmsVersion;
            farmsAt = now;
          }
          sendSnap(snapshotOf(f, withFarms));
        }
      } else {
        const s = roomSnap.current;
        if (s && s.seq !== seen) {
          seen = s.seq;
          applySnapshot(f, s.snap);
          base = { t: s.snap.t, at: s.at };
        }
        if (base && !f.over) f.t = Math.min(base.t + (now - base.at) / 1000, base.t + 0.35);
        if (now - lastInput > 1000) {
          // Now and then, what's held down again (in case a message went astray).
          lastInput = now;
          sendInput({ id: userId, move: input.current.move, act: null, farm: input.current.farm, sprint: false });
        }
        if (now - lastCheck > 1000) {
          lastCheck = now;
          handOver(f, roomPresent.current, away, now, nt.names, userId, false);
        }
      }
      // The camera: the whole map if it fits, otherwise the part round you.
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      let cam = { x: 0, y: 0 };
      if (cw < f.w * T || ch < f.h * T) {
        const mine = pilotsAnimal(f, meNow);
        let [fx, fy] = [f.w / 2, f.h / 2];
        if (mine && "sheep" in mine) {
          const [x, y] = placeOf(mine.sheep, f.t, SHEEP_STEP);
          [fx, fy] = [x + 0.5, y + 0.5];
        } else if (mine) {
          const [x, y] = placeOf(mine.hunter, f.t, stepOf(mine.hunter, f.t));
          [fx, fy] = [x + 1, y + 1];
        }
        cam = { x: Math.max(0, Math.min(f.w * T - cw, fx * T - cw / 2)), y: Math.max(0, Math.min(f.h * T - ch, fy * T - ch / 2)) };
      }
      drawFlock(ctx, f, g, cam, { me: meNow, names: nt?.names ?? {}, choice: input.current.farm, keys: !coarse });
      if (now - lastHud > 150 || f.over) {
        lastHud = now;
        setHud(hudOf(f, meNow));
      }
      if (f.over) {
        if (!reported.current) {
          reported.current = true;
          if (nt?.hosting) {
            // The last word, twice in case one goes astray.
            const final = snapshotOf(f, true);
            sendSnap(final);
            setTimeout(() => sendSnap(final), 500);
          }
          latest.current.onDone(flockScore(f, meNow), nt ? null : (f.quest?.index ?? f.level), f.won === true, !nt && f.quest ? "quest" : undefined);
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round, speed, paused, coarse, userId, roomInputs, roomSnap, roomPresent, sendSnap, sendInput]);

  // Switching away pauses the game (on your own: online, the others carry on).
  useEffect(() => {
    if (!round || online) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round, online]);

  const playing = Boolean(round && hud && !hud.over);

  // Keys: WASD (or arrows) to walk, IJKL to build or bite, 1–8 for the farm or Upgrade, Space to sprint, F full screen.
  useEffect(() => {
    if (!round) return;
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (key === "f") {
        e.preventDefault();
        latest.current.toggleFull();
        return;
      }
      if (key === "Escape" && full) {
        latest.current.leaveFull();
        return;
      }
      if (!playing) return;
      const move = MOVE_KEYS[key];
      const act = ACT_KEYS[key];
      if (move) {
        e.preventDefault();
        if (held.current.at(-1) === move) return;
        held.current = [...held.current.filter((d) => d !== move), move];
        input.current.move = move;
        pushInput();
      } else if (act) {
        e.preventDefault();
        // A held key repeats: only a real press builds (two quick presses at your own farm clear it).
        if (!e.repeat) {
          input.current.act = act;
          pushInput();
        }
      } else if (key >= "1" && key <= String(BUILD_IDS.length) && latest.current.sheep) {
        e.preventDefault();
        const id = BUILD_IDS[Number(key) - 1];
        setFarm(id);
        input.current.farm = id;
        pushInput();
      } else if (key === " ") {
        e.preventDefault();
        input.current.sprint = true;
        pushInput();
      } else if (key === "p" && !net.current) {
        setPaused((p) => !p);
      }
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const move = MOVE_KEYS[key];
      if (!move) return;
      held.current = held.current.filter((d) => d !== move);
      input.current.move = held.current.at(-1) ?? null;
      pushInput();
    };
    const blur = () => {
      held.current = [];
      input.current.move = null;
      pushInput();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [round, playing, full, pushInput]);

  // Touch: hold an arrow to walk; tap the build pad.
  const holdMove = (dir: Dir) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    held.current = [...held.current.filter((d) => d !== dir), dir];
    input.current.move = dir;
    pushInput();
  };
  const letGo = (dir: Dir) => () => {
    if (!held.current.includes(dir)) return;
    held.current = held.current.filter((d) => d !== dir);
    input.current.move = held.current.at(-1) ?? null;
    pushInput();
  };
  const act = (dir: Dir) => {
    input.current.act = dir;
    pushInput();
  };
  const sprint = () => {
    input.current.sprint = true;
    pushInput();
  };

  const setFreeFit = (patch: Partial<FreeSetup>) => setFree((o) => fitFree({ ...o, ...patch }));

  // Setting up.
  if (!round || !hud) {
    const tabs = (
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="How to play">
        {(
          [
            ["levels", "🏆 Survivor"],
            ["quests", "🚩 Quests"],
            ["free", "🎲 Free play"],
            ["online", "🌐 With friends"],
            ["battle", "⚔️ Battle"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`tile px-3 py-2 ${mode === id ? "tile-locked" : "tile-dark"}`}>
            {label}
          </button>
        ))}
      </div>
    );
    // Battle: two bases and lanes, its own screen.
    if (mode === "battle") return <BattleGame tabs={tabs} opened={battles} onDone={(score, won, level) => onDone(score, level, won, level === null ? undefined : "battle")} onBack={onBack} note={note} busy={busy} />;
    const keysHelp = (role: FlockRole) => (
      <div className="text-[15px] text-ink-dim">
        {role === "sheep" ? (
          <p>
            <b className="text-ink">Keys:</b> WASD to walk · I J K L to build a farm up, left, down or right (tap twice at a farm to clear it: yours or another sheep&apos;s; half what went into it goes back to whoever built it) · 1–7 to pick the farm, 8 to ⬆ Upgrade (needs a 🔨 workshop standing: face one of your farms and press I J K L) · F for full screen.{" "}
            <b className="text-ink">Phone:</b> hold the arrows to walk; tap the build pad.
          </p>
        ) : (
          <p>
            <b className="text-ink">Keys:</b> WASD to {role === "shark" ? "swim" : role === "dragon" ? "fly" : "run"}
            {role === "dragon"
              ? " · I J K L to breathe fire (it burns farms up to two tiles off; flying into a farm burns it too)"
              : HUNTERS[role].damage > 0
                ? " · I J K L to bite (running into a farm bites it too)"
                : " · a shark snaps up any sheep right at the water's edge"}
            {HUNTERS[role].sprints ? ` · Space to sprint for ${SPRINT_TIME} seconds` : ""} · F for full screen. <b className="text-ink">Phone:</b> hold the arrows{HUNTERS[role].damage > 0 ? "; tap the bite pad" : ""}
            {HUNTERS[role].sprints ? " and Sprint" : ""}.
          </p>
        )}
      </div>
    );
    return (
      <div className="space-y-3">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <div className="slot space-y-3 p-3">
          <p className="font-display text-[12px] text-ink">🐑 Flock & Fangs 🐺</p>
          <p className="text-[16px] text-ink-dim">
            Sheep build farms to wall themselves in; wolves, bears, sharks and dragons hunt them. A sheep slips through a gap one tile wide, but a hunter is two tiles across and needs a gap of two, so leave yourself a one-tile door. Hunters break farms by biting them, and catch a sheep they run over or snap at one right beside them; a shark stays in the water and snaps up sheep at its edge. Caught sheep are dragged to the pens: walk onto one there to set it free. The hunters wake after {RELEASE} seconds; the flock wins if any sheep is still free when time runs out.
          </p>
          {tabs}
          {mode === "levels" && (
            <>
              <p className="text-[15px] text-ink-dim">
                <b className="text-ink">Survivor:</b> play as a sheep and keep the flock free till time&apos;s up. Each level is harder than the last: more hunters, worse ones, fewer sheep, or a bigger map. Survive one to open the next. Finish all nine and they come round again, harder: round 2 has a wolf more and a sheep fewer, round 3 two more hunters and two sheep fewer, and round 4 takes you to seven new worlds (the clouds, a mountain top, a rainbow, a gold mountain, crystal caves, the Moon and a dragon&apos;s lair) with dragons.
              </p>
              {FLOCK_ROUNDS.map((round) => {
                const first = FLOCK_LEVELS.findIndex((l) => l.round === round);
                const count = FLOCK_LEVELS.filter((l) => l.round === round).length;
                const shut = first > opened;
                return (
                  <section key={round} aria-label={`Round ${round}`} className="space-y-2">
                    <div className="label">
                      Round {round}
                      {round === 2 ? " · ⭐ harder" : round === 3 ? " · ⭐⭐ harder still" : round === 4 ? " · ⭐⭐⭐ new worlds, and dragons" : ""}
                    </div>
                    {shut ? (
                      <p className="slot px-3 py-2 text-[15px] text-ink-faint">
                        🔒 Win {levelName(first - 1)} to open round {round}:{" "}
                        {round === 2
                          ? "the same nine places, a wolf more and a sheep fewer in each."
                          : round === 3
                            ? "the same nine places, two more hunters and two sheep fewer in each."
                            : `${count} new worlds (${FLOCK_LEVELS.slice(first, first + count)
                                .map((l) => TERRAINS[l.terrain].emoji)
                                .join(" ")}), harder again, with dragons.`}
                      </p>
                    ) : (
                      <ul className="grid gap-2" aria-label={`Levels, round ${round}`}>
                        {FLOCK_LEVELS.slice(first, first + count).map((l, k) => {
                          const i = first + k;
                          const t = TERRAINS[l.terrain];
                          const locked = i > opened;
                          return (
                            <li key={i}>
                              <button type="button" disabled={locked} onClick={() => begin(levelOptions(i))} className={`slot flex w-full items-center gap-3 px-3 py-2 text-left ${locked ? "opacity-55" : "hover:bg-panel-3"}`}>
                                <span className="text-[28px]" aria-hidden="true">
                                  {locked ? "🔒" : levelEmoji(i)}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-ink">
                                    {levelNumber(i)}. {levelName(i).replace(/ \(round \d\)$/, "")}
                                  </span>
                                  <span className="block text-[14px] text-ink-dim">
                                    {lineUp(l)} · {l.minutes} min · {t.w} × {t.h}
                                  </span>
                                  <span className="block text-[14px] text-ink-faint">{locked ? `Win ${levelName(i - 1)} to open it.` : t.blurb}</span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                );
              })}
              {keysHelp("sheep")}
            </>
          )}
          {mode === "quests" && (
            <>
              <p className="text-[15px] text-ink-dim">
                <b className="text-ink">Quests:</b> play as a sheep with a job to do before time runs out: run to a flag, reach several (some in order, 1, 2, 3…), or find something and carry it where it goes. Hunters are about. If one catches you, you drop what you carry and wait in its pen till a friend frees you, or you slip out after a few seconds. Finish a quest to open the next.
              </p>
              <ul className="grid gap-2" aria-label="Quests">
                {FLOCK_QUESTS.map((q, i) => {
                  const locked = i > quests;
                  const t = TERRAINS[q.terrain];
                  return (
                    <li key={i}>
                      <button type="button" disabled={locked} onClick={() => begin(questOptions(i))} className={`slot flex w-full items-center gap-3 px-3 py-2 text-left ${locked ? "opacity-55" : "hover:bg-panel-3"}`}>
                        <span className="text-[28px]" aria-hidden="true">
                          {locked ? "🔒" : q.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-ink">
                            {i + 1}. {q.name}
                          </span>
                          <span className="block text-[14px] text-ink-dim">
                            {lineUp({ ...q, bears: q.bears ?? 0, sharks: q.sharks ?? 0, dragons: q.dragons ?? 0 })} · {q.minutes} min · {t.emoji} {t.name}
                          </span>
                          <span className="block text-[14px] text-ink-faint">{locked ? `Finish ${FLOCK_QUESTS[i - 1].name} to open it.` : q.blurb}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {keysHelp("sheep")}
            </>
          )}
          {mode === "free" && (
            <>
              <RoleChoice value={free.role} terrain={free.terrain} onChange={(role) => setFreeFit({ role })} />
              <MapChoice value={free.terrain} onChange={(terrain) => setFreeFit({ terrain })} />
              <AnimalCounts
                value={free}
                onChange={(patch) => setFreeFit(patch)}
                least={{ wolf: free.role === "wolf" ? 1 : 0, bear: free.role === "bear" ? 1 : 0, shark: free.role === "shark" ? 1 : 0, dragon: free.role === "dragon" ? 1 : 0 }}
              />
              <RoundChoice value={free.minutes} onChange={(minutes) => setFreeFit({ minutes })} />
              {keysHelp(free.role)}
              <Button variant="join" onClick={() => begin(freeOptions(free))}>
                Start
              </Button>
            </>
          )}
          {mode === "online" && (
            <>
              <FlockLobby room={room} myId={userId} />
              {keysHelp(room.role)}
            </>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <ul className="grid gap-1 text-[14px] text-ink-dim" aria-label="Farms">
              {BUILDABLE.map((id) => (
                <li key={id}>
                  {FARMS[id].emoji} <span className="text-ink">{FARMS[id].name}</span> · {FARMS[id].cost ? `${FARMS[id].cost} gold` : "free"}: {FARMS[id].blurb}
                </li>
              ))}
            </ul>
            <div className="space-y-2">
              <p className="text-[14px] text-ink-dim">
                <span className="text-ink">⬆ Upgrades</span> (with a 🔨 workshop standing): each farm turns into the next kind along its line.
              </p>
              <ul className="grid gap-1 text-[14px] text-ink-dim" aria-label="Upgrades">
                {FARM_IDS.filter((id) => FARMS[id].upgradeOnly).map((id) => {
                  const from = FARM_IDS.find((k) => FARMS[k].upgrade?.to === id)!;
                  return (
                    <li key={id}>
                      {FARMS[from].emoji} → {FARMS[id].emoji} <span className="text-ink">{FARMS[id].name}</span> · {FARMS[from].upgrade!.cost} gold: {FARMS[id].blurb}
                    </li>
                  );
                })}
                <li>
                  🌾 → 🧱 {FARMS.medium.upgrade!.cost} gold · 🧱 → 🪨 {FARMS.hard.upgrade!.cost} gold
                </li>
              </ul>
              <ul className="grid gap-1 text-[14px] text-ink-dim" aria-label="Hunters">
                {HUNTER_KINDS.map((id) => (
                  <li key={id}>
                    {HUNTERS[id].emoji} <span className="text-ink">{HUNTERS[id].name}</span>: {HUNTERS[id].blurb}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sheepSide = hud.kind === null;
  const kind = hud.kind ? HUNTERS[hud.kind] : null;
  const awakeIn = Math.max(0, Math.ceil(RELEASE - hud.t));
  const hosting = online?.hosting === true;
  const guest = online !== null && !hosting;
  // How much of the map shows: in full screen, what fits the space; on a phone, the bit round you; on a computer, up to 60 × 40.
  const minTile = coarse ? 22 : 15;
  const [tilesW, tilesH] =
    full && stage
      ? [Math.min(hud.w, Math.max(12, Math.floor(stage.w / minTile))), Math.min(hud.h, Math.max(9, Math.floor(stage.h / minTile)))]
      : narrow
        ? [Math.min(hud.w, NARROW_W), Math.min(hud.h, NARROW_H)]
        : [Math.min(hud.w, DESK_W), Math.min(hud.h, DESK_H)];
  const nextLevel = hud.level !== null && hud.won && hud.level + 1 < FLOCK_LEVELS.length && hud.level + 1 <= opened ? hud.level + 1 : null;
  // Finishing a quest opens the next (it's saved as the round ends).
  const nextQuest = hud.quest !== null && hud.won && hud.quest + 1 < FLOCK_QUESTS.length ? hud.quest + 1 : null;
  const touch = !hud.over && (coarse || narrow);
  const canBite = kind ? kind.damage > 0 : true;
  const canSprint = kind ? kind.sprints : false;
  const fullStyle: CSSProperties | undefined = full
    ? { padding: "max(4px, env(safe-area-inset-top)) max(4px, env(safe-area-inset-right)) max(4px, env(safe-area-inset-bottom)) max(4px, env(safe-area-inset-left))" }
    : undefined;

  const pads = touch && (
    <div className={full ? "pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-2 select-none" : "flex items-start justify-between gap-3 px-1 select-none"}>
      <div className={`grid grid-cols-3 gap-1 ${full ? "pointer-events-auto opacity-80" : ""}`} aria-label="Walk">
        {PAD.map((d, i) =>
          d ? (
            <button
              key={i}
              type="button"
              aria-label={`Walk ${d}`}
              className="tile tile-dark h-12 w-12 touch-none text-[18px]"
              onPointerDown={holdMove(d)}
              onPointerUp={letGo(d)}
              onPointerCancel={letGo(d)}
              onPointerLeave={letGo(d)}
              onContextMenu={(e) => e.preventDefault()}
            >
              {ARROW[d]}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      <div className={`flex flex-col items-center gap-1 ${full ? "pointer-events-auto opacity-80" : ""}`}>
        {!full && <span className="text-[13px] text-ink-dim">{sheepSide ? (isUpgrade(farm) ? "⬆ Upgrade" : `Build ${FARMS[farm].emoji}`) : canBite ? "Bite" : "Sprint"}</span>}
        <div className="grid grid-cols-3 gap-1" aria-label={sheepSide ? "Build" : canBite ? "Bite" : "Sprint"}>
          {PAD.map((d, i) =>
            d && canBite ? (
              <button
                key={i}
                type="button"
                aria-label={`${sheepSide ? "Build" : "Bite"} ${d}`}
                className="tile tile-locked h-11 w-11 touch-none text-[15px]"
                onPointerDown={(e) => {
                  e.preventDefault();
                  act(d);
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                {ARROW[d]}
              </button>
            ) : i === 4 && canSprint ? (
              <button
                key={i}
                type="button"
                aria-label="Sprint"
                className="tile tile-dark h-11 w-11 touch-none text-[17px]"
                onPointerDown={(e) => {
                  e.preventDefault();
                  sprint();
                }}
              >
                💨
              </button>
            ) : (
              <span key={i} className={d ? "h-11 w-11" : ""} />
            ),
          )}
        </div>
      </div>
    </div>
  );

  // What just happened: in its own row above the map (never over it), the same height whether or not there's news.
  const news = hud.events.slice(-2);
  const events = (
    <div className="flex h-7 shrink-0 items-center justify-center gap-2 overflow-hidden" role="status" aria-live="polite">
      {news.length ? (
        news.map((e, i) => (
          <span key={e.key} className={`min-w-0 truncate bg-[#16181d] px-2 py-0.5 text-[15px] ${e.good ? "text-[#bff0a8]" : "text-[#ffc2b8]"} ${i < news.length - 1 ? "hidden sm:inline" : ""}`}>
            {e.text}
          </span>
        ))
      ) : !hud.meAlive && sheepSide && !hud.over ? (
        <span className="truncate text-[14px] text-ink-dim">{online ? "In a pen: wait for a friend" : hud.quest !== null ? "In a pen: you'll slip out in a moment" : "In a pen: wait for a friend, or ⏩"}</span>
      ) : hud.goal && !hud.over ? (
        <span className="truncate bg-[#16181d] px-2 py-0.5 text-[15px] text-[#ffe14a]">🎯 {hud.goal}</span>
      ) : null}
    </div>
  );

  const endTitle =
    hud.won === null
      ? "The host left."
      : hud.quest !== null
        ? hud.won
          ? `${FLOCK_QUESTS[hud.quest].emoji} ${FLOCK_QUESTS[hud.quest].name}: done!`
          : `${FLOCK_QUESTS[hud.quest].name}: not done this time.`
      : hud.level !== null && hud.won
        ? `${levelName(hud.level)} passed!`
        : hud.won
          ? sheepSide
            ? "The flock survives!"
            : "Every sheep penned!"
          : sheepSide
            ? "The hunters penned everyone."
            : "Some sheep got away.";

  return (
    <div ref={top} className={full ? "fixed inset-0 z-[100] flex flex-col gap-1 overflow-hidden bg-panel" : "scroll-mt-24 space-y-2"} style={fullStyle}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
        {!full && (
          <Button size="sm" variant="dark" icon="left" onClick={onBack}>
            Training
          </Button>
        )}
        {hud.level !== null && (
          <span className="text-ink-dim" title={`Level ${levelNumber(hud.level)}: ${levelName(hud.level)}`}>
            {levelEmoji(hud.level)} {levelRound(hud.level) > 1 ? `${"⭐".repeat(levelRound(hud.level) - 1)} ` : ""}
            {levelNumber(hud.level)}
            <span className="hidden sm:inline">. {levelName(hud.level)}</span>
          </span>
        )}
        {hud.quest !== null && (
          <span className="text-ink-dim" title={`Quest ${hud.quest + 1}: ${FLOCK_QUESTS[hud.quest].name}`}>
            {FLOCK_QUESTS[hud.quest].emoji} {hud.quest + 1}
            <span className="hidden sm:inline">. {FLOCK_QUESTS[hud.quest].name}</span>
          </span>
        )}
        {online && <span title="Playing online">🌐</span>}
        <span>⏱ {clock(hud.left)}</span>
        {hud.quest !== null && (
          <span title="Quest done so far" className="text-[#ffe14a]">
            ✔ {hud.goalDone}/{hud.goalAll}
          </span>
        )}
        <span title="Sheep still free">
          🐑 {hud.free}/{hud.total}
        </span>
        {hud.penned > 0 && <span title="Sheep in the pens">⛓ {hud.penned}</span>}
        {sheepSide ? (
          <>
            <span title="Your gold">💰 {hud.gold}</span>
            <span title="Farms you've built">🌾 {hud.built}</span>
            {hud.workshop && <span title="You have a workshop: upgrades are open">🔨</span>}
          </>
        ) : (
          <>
            <span title="Sheep you've caught">
              {kind?.emoji} {hud.caught}
            </span>
            {hud.sprint >= 0 && <span title="Sprint (Space)">{hud.sprint > 0 ? `💨 ${hud.sprint}s` : "💨 ready"}</span>}
          </>
        )}
        {awakeIn > 0 && !hud.over && (
          <span className="text-[#c0392b]" title="Hunters wake in">
            <span className="sm:hidden">💤 {awakeIn}s</span>
            <span className="hidden sm:inline">Hunters wake in {awakeIn}s</span>
          </span>
        )}
        <span className="ml-auto flex gap-1">
          {!online && !hud.over && (!hud.meAlive || speed > 1) && (
            <Button size="sm" variant="dark" onClick={() => setSpeed((s) => (s > 1 ? 1 : 4))} aria-pressed={speed > 1}>
              {speed > 1 ? "×1" : "⏩ ×4"}
            </Button>
          )}
          {!online && !hud.over && (
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Carry on" : "Pause"}>
              {paused ? "▶" : "❚❚"}
            </Button>
          )}
          {!hud.over && !guest && (
            <Button size="sm" variant="dark" onClick={() => (hosting ? room.start() : begin(opts))} aria-label="Restart" title="Start this round again">
              ↺
            </Button>
          )}
          <Button size="sm" variant="dark" onClick={toggleFull} aria-pressed={full} aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen (F)" : "Full screen (F)"}>
            {full ? "✕" : "⛶"}
          </Button>
        </span>
      </div>

      {sheepSide && (
        <div className="flex shrink-0 gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="radiogroup" aria-label="Farm or upgrade to build">
          {BUILD_IDS.map((id, i) => {
            const up = isUpgrade(id);
            const can = up ? hud.workshop : hud.gold >= FARMS[id].cost;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={farm === id}
                onClick={() => pickFarm(id)}
                title={up ? (hud.workshop ? "Face one of your farms and press I J K L to turn it into the next kind" : "Build a 🔨 workshop first: it unlocks upgrades") : FARMS[id].blurb}
                className={`tile shrink-0 px-2 py-1 text-[14px] ${farm === id ? "tile-locked" : "tile-dark"} ${can ? "" : "opacity-50"} ${up ? "sm:ml-2" : ""}`}
              >
                <span className="hidden text-ink-faint sm:inline">{i + 1} </span>
                {up ? (
                  <>⬆ Upgrade{hud.workshop ? "" : " 🔒"}</>
                ) : (
                  <>
                    {FARMS[id].emoji} {FARMS[id].name.replace(" farm", "")} {FARMS[id].cost ? `${FARMS[id].cost}💰` : "free"}
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}

      {events}
      <div ref={stageRef} className={full ? "relative min-h-0 flex-1 bg-black" : "relative mx-auto w-full"} style={full ? undefined : { maxWidth: narrow ? 480 : 900 }}>
        <canvas
          ref={canvas}
          width={tilesW * T}
          height={tilesH * T}
          className={full ? "absolute inset-0 block h-full w-full touch-none object-contain" : "block w-full touch-none border-4 border-black bg-[#4f7a38]"}
          style={{ imageRendering: "pixelated" }}
          aria-label={`${TERRAINS[hud.terrain].name}: ${sheepSide ? "your sheep has the yellow marker" : `your ${kind?.name.toLowerCase() ?? "hunter"} has the red marker`}`}
        />
        {/* What just happened: over the top of the map (on a phone, under it, so it never hides you). */}
        {full && pads}
        {paused && !hud.over && (
          <button type="button" className="absolute inset-0 flex items-center justify-center bg-black/50 font-display text-[12px] text-white" onClick={() => setPaused(false)}>
            Paused: tap to carry on
          </button>
        )}
        {hud.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-auto bg-black/65 p-4 text-center text-white">
            <p className="font-display text-[12px]">{endTitle}</p>
            {hud.quest !== null ? (
              <p className="text-[16px]">
                {hud.goalDone} of {hud.goalAll} done · score {hud.score}
                {hud.odds !== 1 ? ` (×${hud.odds.toFixed(1)} for the odds)` : ""}
              </p>
            ) : (
            <p className="text-[16px]">
              {hud.free} of {hud.total} sheep free ·{" "}
              {sheepSide ? `${hud.meAlive ? "you made it" : "you were penned"} · ${hud.built} farms built${hud.rescues ? ` · ${hud.rescues} set free` : ""}` : `you caught ${hud.caught} · broke ${hud.broken} farms`} · score {hud.score}
              {hud.odds !== 1 ? ` (×${hud.odds.toFixed(1)} for the odds)` : ""}
            </p>
            )}
            <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {online ? (
                hosting ? (
                  <>
                    <Button variant="join" onClick={room.start}>
                      Play again
                    </Button>
                    <Button variant="dark" onClick={room.toLobby}>
                      Lobby
                    </Button>
                  </>
                ) : (
                  <>
                    {hud.won !== null && <span className="self-center text-[15px]">Waiting for the host…</span>}
                    <Button
                      variant="dark"
                      onClick={() => {
                        room.leave();
                        toSetup();
                      }}
                    >
                      Leave
                    </Button>
                  </>
                )
              ) : (
                <>
                  {nextQuest !== null && (
                    <Button variant="join" icon="right" onClick={() => begin(questOptions(nextQuest))}>
                      {FLOCK_QUESTS[nextQuest].emoji} Quest {nextQuest + 1}: {FLOCK_QUESTS[nextQuest].name}
                    </Button>
                  )}
                  {nextLevel !== null && (
                    <Button variant="join" icon="right" onClick={() => begin(levelOptions(nextLevel))}>
                      {levelEmoji(nextLevel)} {levelRound(nextLevel) !== levelRound(nextLevel - 1) ? `Round ${levelRound(nextLevel)}! ` : ""}Level {levelNumber(nextLevel)}: {levelName(nextLevel)}
                    </Button>
                  )}
                  <Button variant={nextLevel !== null || nextQuest !== null ? "dark" : "join"} onClick={() => begin(opts)}>
                    {hud.won ? "Play again" : "Try again"}
                  </Button>
                  <Button variant="dark" onClick={toSetup}>
                    {hud.quest !== null ? "Quests" : hud.level !== null ? "Survivor" : "Change setup"}
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      {sheepSide && !full && (
        <p className="hidden text-center text-[14px] text-ink-faint sm:block">
          {isUpgrade(farm)
            ? hud.workshop
              ? "⬆ Face one of your farms and press I J K L: 🌾→🧱→🪨→🏰, 🌵→⚡, 🌱→💰, 🏚️→🏯. The outline shows what it becomes."
              : "⬆ Upgrades need a 🔨 workshop: build one first (and keep the hunters off it)."
            : `${FARMS[farm].emoji} ${FARMS[farm].blurb}`}
        </p>
      )}

      {!full && pads}
      {!coarse && !narrow && !hud.over && !full && (
        <p className="text-center text-[14px] text-ink-faint">
          {sheepSide
            ? `WASD walk · IJKL build · 1–7 farm · 8 upgrade · F full screen${online ? "" : " · P pause"}`
            : `WASD ${hud.kind === "shark" ? "swim" : hud.kind === "dragon" ? "fly" : "run"}${canBite ? (hud.kind === "dragon" ? " · IJKL fire" : " · IJKL bite") : ""}${canSprint ? " · Space sprint" : ""} · F full screen${online ? "" : " · P pause"}`}
        </p>
      )}
    </div>
  );
}

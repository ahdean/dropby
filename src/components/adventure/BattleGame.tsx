"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/data/session";
import { useMe } from "@/lib/data/profiles";
import {
  ABILITIES,
  BATTLE_MAPS,
  BATTLE_MAP_IDS,
  BUILDS,
  BUILD_IDS,
  FANGS,
  FLOCK,
  HELD_MAX,
  HERO_KINDS,
  HUNTER_HEROES,
  HUNTER_MAX_LEVEL,
  ITEMS,
  ITEM_IDS,
  SIDE_EMOJI,
  SIDE_MAX,
  SIDE_NAME,
  STRUCT_NAME,
  UNITS,
  WAVE,
  applySnapshot,
  atShop,
  battleOdds,
  battleScore,
  createBattle,
  eventGoodFor,
  heroOf,
  isSheepBuilt,
  noInput,
  snapshotOf,
  stepBattle,
  teamOf,
  timeLeft,
  xpToNext,
  type Battle,
  type BattleInput,
  type BattleMapId,
  type BattleOptions,
  type BattleSnapshot,
  type BuildId,
  type HeroKind,
  type ItemId,
  type Team,
} from "@/lib/adventure/battle";
import { BATTLE_ROOM_MAX, DEFAULT_BATTLE_SETUP, battleSideIn, mergeBattleInput, planBattle, type BattleGame as RoomBattle, type BattleRemoteInput, type BattleSetup } from "@/lib/adventure/battle-room";
import { cleanRoomCode, seeded } from "@/lib/adventure/flock-room";
import type { Dir } from "@/lib/adventure/flock";
import { T, placeOf } from "./flock-draw";
import { TEAM_COLOUR, drawBattle, drawBattleGround, drawMiniGround, drawMiniMap } from "./battle-draw";
import { useGameRoom, type RoomConfig } from "./useGameRoom";

/** On a phone: the window of tiles round you. */
const NARROW_W = 20;
const NARROW_H = 15;
/** On a computer. */
const DESK_W = 40;
const DESK_H = 26;

const MOVE_KEYS: Record<string, Dir> = { w: "up", a: "left", s: "down", d: "right", ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right" };
const ACT_KEYS: Record<string, Dir> = { i: "up", j: "left", k: "down", l: "right" };
const ARROW: Record<Dir, string> = { up: "▲", left: "◀", down: "▼", right: "▶" };
/** The walking pad: eight ways. */
const PAD8: ([number, number] | null)[] = [[-1, -1], [0, -1], [1, -1], [-1, 0], null, [1, 0], [-1, 1], [0, 1], [1, 1]];
const PAD8_ARROW = ["◤", "▲", "◥", "◀", "", "▶", "◣", "▼", "◢"];
const PAD4: (Dir | "")[] = ["", "up", "", "left", "", "right", "", "down", ""];

const HERO_LABEL: Record<HeroKind, string> = { sheep: "🐑 Sheep", wolf: "🐺 Wolf", bear: "🐻 Bear", dragon: "🐉 Dragon" };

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
const subscribeWide = (cb: () => void) => {
  const m = window.matchMedia("(min-width: 1100px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const wideNow = () => window.matchMedia("(min-width: 1100px)").matches;

const BATTLE_ROOM: RoomConfig<BattleSetup, HeroKind, RoomBattle, BattleInput, BattleRemoteInput> = {
  prefix: "battle",
  max: BATTLE_ROOM_MAX,
  defaultSetup: DEFAULT_BATTLE_SETUP,
  defaultRole: "sheep",
  plan: planBattle,
  blankInput: () => noInput(),
  mergeInput: mergeBattleInput,
};

/** Your own game: what you play, the map, how many heroes a side, how long. */
interface SoloSetup {
  kind: HeroKind;
  map: BattleMapId;
  flock: number;
  fangs: number;
  minutes: number;
}

/** The heroes for a game on your own: you, then the computer's (a mix of hunters). */
function soloOptions(s: SoloSetup, name: string): BattleOptions {
  const mine = teamOf(s.kind);
  const heroes: BattleOptions["heroes"] = [{ kind: s.kind, pilot: "me", name }];
  const flock = Math.max(mine === FLOCK ? 1 : 0, s.flock);
  const fangs = Math.max(mine === FANGS ? 1 : 0, s.fangs);
  for (let i = mine === FLOCK ? 1 : 0; i < flock; i++) heroes.push({ kind: "sheep", pilot: null });
  const mix = HUNTER_HEROES.filter((k) => k !== s.kind).concat(s.kind === "sheep" ? [] : [s.kind]);
  for (let i = mine === FANGS ? 1 : 0, n = 0; i < fangs; i++, n++) heroes.push({ kind: mix[n % mix.length], pilot: null });
  return { map: s.map, minutes: s.minutes, heroes };
}

interface Hud {
  t: number;
  left: number;
  kills: [number, number];
  /** Base buildings standing, each side. */
  standing: [number, number];
  nextWave: number;
  team: Team;
  kind: HeroKind;
  hp: number;
  maxHp: number;
  gold: number;
  level: number;
  xp: number;
  xpNext: number;
  items: Partial<Record<ItemId, number>>;
  /** Seconds till each move is ready. */
  a: number;
  b: number;
  dead: boolean;
  respawn: number;
  recalling: boolean;
  home: boolean;
  kda: [number, number, number];
  heroes: { team: Team; kind: HeroKind; name: string; level: number; kills: number; deaths: number; assists: number; items: Partial<Record<ItemId, number>>; dead: boolean; you: boolean; person: boolean }[];
  events: { text: string; good: boolean | null; key: string }[];
  over: boolean;
  winner: Team | null;
  score: number;
  odds: number;
  map: BattleMapId;
}

function hudOf(b: Battle, me: string): Hud | null {
  const u = heroOf(b, me);
  if (!u) return null;
  const h = u.hero;
  const standing = [0, 0] as [number, number];
  for (const s of b.buildings.values()) if (!isSheepBuilt(s) && !s.dead) standing[s.team]++;
  return {
    t: b.t,
    left: timeLeft(b),
    kills: [b.kills[0], b.kills[1]],
    standing,
    nextWave: Math.max(0, Math.ceil(b.nextWave - b.t)),
    team: u.team,
    kind: u.kind as HeroKind,
    hp: Math.max(0, Math.round(u.hp)),
    maxHp: Math.round(u.maxHp),
    gold: Math.floor(h.gold),
    level: h.level,
    xp: Math.floor(h.xp),
    xpNext: xpToNext(h.level),
    items: { ...h.items },
    a: Math.max(0, Math.ceil(h.aReady - b.t)),
    b: Math.max(0, Math.ceil(h.bReady - b.t)),
    dead: u.dead,
    respawn: Math.max(0, Math.ceil(h.respawnAt - b.t)),
    recalling: h.recallAt > b.t,
    home: atShop(b, u),
    kda: [h.kills, h.deaths, h.assists],
    heroes: b.units
      .filter((o) => o.hero)
      .map((o) => ({ team: o.team, kind: o.kind as HeroKind, name: o.hero!.name, level: o.hero!.level, kills: o.hero!.kills, deaths: o.hero!.deaths, assists: o.hero!.assists, items: { ...o.hero!.items }, dead: o.dead, you: o === u, person: o.hero!.pilot !== null })),
    events: b.events
      .filter((e) => (!e.to || e.to === me) && b.t - e.t < 4)
      .map((e, i) => ({ text: e.text, good: e.tone === "info" ? null : eventGoodFor(e, u.team), key: `${i}:${e.t}:${e.text}` })),
    over: b.over,
    winner: b.winner,
    score: battleScore(b, me),
    odds: battleOdds(b, u.team),
    map: b.map,
  };
}

/** Online: a hero whose person has been gone a few seconds is the computer's from then on. */
function handOver(b: Battle, present: Set<string>, away: Record<string, number>, now: number, me: string, hosting: boolean) {
  for (const u of b.units) {
    const h = u.hero;
    if (!h || !h.pilot || h.pilot === me) continue;
    if (present.has(h.pilot)) {
      delete away[h.pilot];
      continue;
    }
    away[h.pilot] ??= now;
    if (now - away[h.pilot] < 5000) continue;
    h.pilot = null;
    if (hosting) {
      b.events.push({ t: b.t, text: `${h.name} left: the computer plays for them.`, tone: "info" });
      if (b.events.length > 8) b.events.shift();
    }
  }
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-28 text-ink">{label}</span>
      <Button size="sm" variant="dark" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Fewer: ${label}`}>
        −
      </Button>
      <span className="w-8 text-center text-ink" aria-live="polite">
        {value}
      </span>
      <Button size="sm" variant="dark" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`More: ${label}`}>
        +
      </Button>
    </div>
  );
}

function HeroChoice({ value, onChange, label = "Play as" }: { value: HeroKind; onChange: (k: HeroKind) => void; label?: string }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {HERO_KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={value === k} title={UNITS[k].blurb} onClick={() => onChange(k)} className={`tile px-3 py-2 ${value === k ? "tile-locked" : "tile-dark"}`}>
            {HERO_LABEL[k]} <span className="text-[13px] opacity-75">({k === "sheep" ? "the Flock" : "the Fangs"})</span>
          </button>
        ))}
      </div>
      <p className="mt-1 text-[14px] text-ink-faint">{UNITS[value].blurb}</p>
    </div>
  );
}

function MapPick({ value, onChange }: { value: BattleMapId; onChange: (m: BattleMapId) => void }) {
  const def = BATTLE_MAPS[value];
  return (
    <div>
      <div className="label">Map</div>
      <div className="flex flex-wrap gap-2">
        {BATTLE_MAP_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={value === id} title={BATTLE_MAPS[id].blurb} onClick={() => onChange(id)} className={`tile px-3 py-1 ${value === id ? "tile-locked" : "tile-dark"}`}>
            {BATTLE_MAPS[id].emoji} {BATTLE_MAPS[id].name}
          </button>
        ))}
      </div>
      <p className="mt-1 text-[14px] text-ink-faint">
        {def.w} × {def.h} · {def.lanes.length === 1 ? "one lane" : `${def.lanes.length} lanes`} · {def.blurb}
      </p>
    </div>
  );
}

function LengthPick({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <div>
      <div className="label">Longest game</div>
      <div className="flex gap-2">
        {[10, 15, 20].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)} className={`tile px-3 py-1 ${value === m ? "tile-locked" : "tile-dark"}`}>
            {m} min
          </button>
        ))}
      </div>
    </div>
  );
}

/** How it works: shown on the setup screen. */
function HowItWorks({ kind }: { kind: HeroKind }) {
  const sheep = kind === "sheep";
  return (
    <div className="space-y-2 text-[15px] text-ink-dim">
      <p>
        <b className="text-ink">Keys:</b> WASD (or arrows; two at once go slantwise) to move ·{" "}
        {sheep ? "I J K L to build that way (1–7 picks what; tap twice at your own to take it down, half back)" : "I J K L to go for whatever's that way (walking into a building bites it too)"} · Space {ABILITIES[kind][0].name.toLowerCase()}
        {ABILITIES[kind][1] ? ` · E ${ABILITIES[kind][1]!.name.toLowerCase()} (from level ${ABILITIES[kind][1]!.level})` : ""} · H home · B shop · Tab who&apos;s who · F full screen. <b className="text-ink">Phone:</b> hold the arrows to move; the buttons do the rest.
      </p>
      <p>
        <b className="text-ink">How it goes:</b> each side&apos;s pens send out a wave every half minute ({UNITS[WAVE[0].melee].emoji} rams and {UNITS[WAVE[0].ranged].emoji} slingers, against {UNITS[WAVE[1].melee].emoji} cubs and {UNITS[WAVE[1].ranged].emoji} crows; every third wave a {UNITS[WAVE[0].siege].emoji} bull or {UNITS[WAVE[1].siege].emoji} boar). They fight their way down the lanes. Each lane&apos;s outer tower falls first, then its inner one, then its pen; the core&apos;s two towers once an inner tower&apos;s down, and the core once both of those are. Buildings shrug off heroes who come without their fighters. Heroes near a fallen enemy share its gold. Fall and you&apos;re back at your fountain a little later (longer as the game goes on). Knock down the other side&apos;s core to win; if time runs out, whoever has more of their base standing wins.
      </p>
      <p>
        <b className="text-ink">The Flock:</b> sheep start weak and buy their strength at home: things to hold that attack by themselves (three at most), thicker wool, quicker hooves, and know-how for building. Fences and walls block the Fangs (your side walks through them); towers shoot. <b className="text-ink">The Fangs:</b> hunters start strong and level up (to {HUNTER_MAX_LEVEL}) as enemies fall near them; their charms make them stronger still.
      </p>
    </div>
  );
}

/**
 * Flock & Fangs: Battle on screen: setting up (on your own or online with
 * friends), then the game: the map round your hero with a little map in a
 * corner, the numbers along the top, building and moves, and the shop at
 * home.
 */
export function BattleGame({ tabs, onDone, onBack, note, busy }: { tabs: ReactNode; onDone: (score: number, won: boolean) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const { userId } = useSession();
  const { me: profile } = useMe();
  const myName = profile?.name?.split(" ")[0] || "Player";
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const battle = useRef<Battle | null>(null);
  const ground = useRef<HTMLCanvasElement | null>(null);
  const mini = useRef<HTMLCanvasElement | null>(null);
  const input = useRef<BattleInput>(noInput());
  const held = useRef<Dir[]>([]);
  const reported = useRef(false);
  const net = useRef<{ hosting: boolean; names: Record<string, string> } | null>(null);
  const narrow = useSyncExternalStore(subscribeNarrow, narrowNow, () => false);
  const coarse = useSyncExternalStore(subscribeCoarse, coarseNow, () => false);
  /** Room beside the map for the shop. */
  const wide = useSyncExternalStore(subscribeWide, wideNow, () => false);
  const [solo, setSolo] = useState<SoloSetup>({ kind: "sheep", map: "valley", flock: 5, fangs: 5, minutes: 15 });
  const [mode, setMode] = useState<"alone" | "online">("alone");
  const [opts, setOpts] = useState<BattleOptions | null>(null);
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [build, setBuild] = useState<BuildId>("slingtower");
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [full, setFull] = useState(false);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const [online, setOnline] = useState<{ hosting: boolean; names: Record<string, string> } | null>(null);
  /** The shop: null opens by itself at home; true or false once you've chosen. */
  const [shopPick, setShopPick] = useState<boolean | null>(null);
  const [scores, setScores] = useState(false);


  const begin = (o: BattleOptions, netInfo: { hosting: boolean; names: Record<string, string> } | null = null, seed?: number) => {
    const b = createBattle(o, seed === undefined ? seeded(1 + Math.floor(Math.random() * 2147483640)) : seeded(seed));
    battle.current = b;
    net.current = netInfo;
    ground.current = drawBattleGround(b);
    mini.current = drawMiniGround(b);
    input.current = noInput(build);
    held.current = [];
    reported.current = false;
    setOnline(netInfo);
    setOpts(o);
    setSpeed(1);
    setPaused(false);
    setShopPick(null);
    setScores(false);
    setHud(hudOf(b, netInfo ? userId : "me"));
    setRound((r) => r + 1);
    if (narrow && !full) requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  const leaveFull = () => {
    setFull(false);
    if (typeof document !== "undefined" && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  const toSetup = () => {
    leaveFull();
    net.current = null;
    setOnline(null);
    setRound(0);
  };

  const room = useGameRoom<BattleSetup, HeroKind, RoomBattle, BattleSnapshot, BattleInput, BattleRemoteInput>(
    { id: userId, name: myName },
    {
      start: (game, hosting) => {
        if (battleSideIn(game, userId) === null) return;
        setMode("online");
        begin(game.options, { hosting, names: game.names }, game.seed);
      },
      lobby: () => {
        setMode("online");
        toSetup();
      },
      hostGone: () => {
        const b = battle.current;
        if (!net.current || !b || b.over) return;
        b.over = true;
        b.winner = null;
        b.events.push({ t: b.t, text: "The host left: the game's over.", tone: "info" });
      },
    },
    BATTLE_ROOM,
  );
  const { inputs: roomInputs, snap: roomSnap, present: roomPresent, sendSnap, sendInput } = room;

  /** Online, as a guest: send the host what you're pressing (a press is sent once). */
  const pushInput = useCallback(() => {
    const nt = net.current;
    if (!nt || nt.hosting) return;
    const i = input.current;
    sendInput({ id: userId, move: i.move, act: i.act, build: i.build, ability: i.ability, recall: i.recall, buy: i.buy });
    i.act = null;
    i.ability = 0;
    i.recall = false;
    i.buy = null;
  }, [sendInput, userId]);

  const moveFromHeld = () => {
    const h = held.current;
    const dx = (h.includes("right") ? 1 : 0) - (h.includes("left") ? 1 : 0);
    const dy = (h.includes("down") ? 1 : 0) - (h.includes("up") ? 1 : 0);
    input.current.move = dx || dy ? [dx, dy] : null;
    pushInput();
  };

  const pickBuild = (id: BuildId) => {
    setBuild(id);
    input.current.build = id;
    pushInput();
  };
  const press = (patch: Partial<BattleInput>) => {
    Object.assign(input.current, patch);
    pushInput();
  };

  const toggleFull = () => {
    if (full) {
      leaveFull();
      return;
    }
    setFull(true);
    const el = top.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    try {
      if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // Filling the window will do.
    }
  };

  const latest = useRef({ onDone, toggleFull, leaveFull, sheep: true, shop: false });
  useEffect(() => {
    latest.current = { onDone, toggleFull, leaveFull, sheep: hud?.kind === "sheep", shop: Boolean(hud && (shopPick ?? hud.home)) };
  });

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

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

  // The game loop.
  useEffect(() => {
    if (!round) return;
    let raf = 0;
    let last = -1;
    let lastHud = 0;
    let lastSnap = 0;
    let lastSnapT = 0;
    let wallsAt = 0;
    let sentWalls = -1;
    let lastInput = 0;
    let lastCheck = 0;
    let seen = 0;
    let base: { t: number; at: number } | null = null;
    let camTarget = { x: 0, y: 0 };
    /** Which corner the little map is in (it moves out of your hero's way). */
    let corner = { right: true, bottom: false };
    const away: Record<string, number> = {};
    const frame = (now: number) => {
      const b = battle.current;
      const g = ground.current;
      const m = mini.current;
      const ctx = canvas.current?.getContext("2d");
      if (!b || !g || !m || !ctx) return;
      const nt = net.current;
      const meNow = nt ? userId : "me";
      const dt = last < 0 ? 0 : Math.min(0.1, (now - last) / 1000) * (nt ? 1 : speed);
      last = now;
      if (!nt) {
        if (!paused) stepBattle(b, dt, { me: input.current }, Math.random);
      } else if (nt.hosting) {
        if (!b.over) stepBattle(b, dt, { ...roomInputs.current, [userId]: input.current }, Math.random);
        if (now - lastCheck > 1000) {
          lastCheck = now;
          handOver(b, roomPresent.current, away, now, userId, true);
        }
        if (now - lastSnap > 150 && !b.over) {
          lastSnap = now;
          const withWalls = b.wallVersion !== sentWalls || now - wallsAt > 3000;
          if (withWalls) {
            sentWalls = b.wallVersion;
            wallsAt = now;
          }
          sendSnap(snapshotOf(b, withWalls, lastSnapT));
          lastSnapT = b.t;
        }
      } else {
        const s = roomSnap.current;
        if (s && s.seq !== seen) {
          seen = s.seq;
          applySnapshot(b, s.snap);
          base = { t: s.snap.t, at: s.at };
        }
        if (base && !b.over) b.t = Math.min(base.t + (now - base.at) / 1000, base.t + 0.35);
        if (now - lastInput > 1000) {
          lastInput = now;
          const i = input.current;
          sendInput({ id: userId, move: i.move, act: null, build: i.build, ability: 0, recall: false, buy: null });
        }
        if (now - lastCheck > 1000) {
          lastCheck = now;
          handOver(b, roomPresent.current, away, now, userId, false);
        }
      }
      // The camera: on your hero (where it fell, while it's out).
      const mine = heroOf(b, meNow);
      if (mine && !mine.dead) {
        const [x, y] = placeOf(mine, b.t, 0.16);
        camTarget = { x: x + mine.size / 2, y: y + mine.size / 2 };
      } else if (!mine) camTarget = { x: b.w / 2, y: b.h / 2 };
      else if (camTarget.x === 0 && camTarget.y === 0) camTarget = { x: b.fountains[mine.team].x, y: b.fountains[mine.team].y };
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      const cam = { x: Math.max(0, Math.min(b.w * T - cw, camTarget.x * T - cw / 2)), y: Math.max(0, Math.min(b.h * T - ch, camTarget.y * T - ch / 2)) };
      drawBattle(ctx, b, g, cam, { me: meNow, build: input.current.build, keys: !coarse });
      const scale = Math.max(1, Math.min(2, Math.floor((cw * 0.26) / b.w)));
      const mw = b.w * scale + 8;
      const mh = b.h * scale + 8;
      const hx = camTarget.x * T - cam.x;
      const hy = camTarget.y * T - cam.y;
      const under = (c: { right: boolean; bottom: boolean }) => {
        const x0 = c.right ? cw - mw : 0;
        const y0 = c.bottom ? ch - mh : 0;
        return hx > x0 - 2 * T && hx < x0 + mw + 2 * T && hy > y0 - 2 * T && hy < y0 + mh + 2 * T;
      };
      if (under(corner)) corner = { right: hx < cw / 2, bottom: hy < ch / 2 };
      drawMiniMap(ctx, b, m, cam, { x: corner.right ? cw - b.w * scale - 4 : 4, y: corner.bottom ? ch - b.h * scale - 4 : 4, scale }, meNow);
      if (now - lastHud > 150 || b.over) {
        lastHud = now;
        setHud(hudOf(b, meNow));
      }
      if (b.over) {
        if (!reported.current) {
          reported.current = true;
          if (nt?.hosting) {
            const final = snapshotOf(b, true, lastSnapT);
            sendSnap(final);
            setTimeout(() => sendSnap(final), 500);
          }
          const u = heroOf(b, meNow);
          latest.current.onDone(battleScore(b, meNow), Boolean(u && b.winner === u.team));
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [round, speed, paused, coarse, userId, roomInputs, roomSnap, roomPresent, sendSnap, sendInput]);

  // Switching away pauses (on your own).
  useEffect(() => {
    if (!round || online) return;
    const onHide = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [round, online]);

  const playing = Boolean(round && hud && !hud.over);

  // Keys.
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
      if (key === "Escape") {
        if (latest.current.shop) setShopPick(false);
        else if (full) latest.current.leaveFull();
        return;
      }
      if (!playing) return;
      const move = MOVE_KEYS[key];
      const act = ACT_KEYS[key];
      if (move) {
        e.preventDefault();
        if (!held.current.includes(move)) {
          held.current = [...held.current, move];
          moveFromHeld();
        }
      } else if (act) {
        e.preventDefault();
        if (!e.repeat) press({ act });
      } else if (key >= "1" && key <= String(BUILD_IDS.length) && latest.current.sheep) {
        e.preventDefault();
        pickBuild(BUILD_IDS[Number(key) - 1]);
      } else if (key === " ") {
        e.preventDefault();
        if (!e.repeat) press({ ability: 1 });
      } else if (key === "e") {
        e.preventDefault();
        if (!e.repeat) press({ ability: 2 });
      } else if (key === "h") {
        e.preventDefault();
        press({ recall: true });
      } else if (key === "b") {
        e.preventDefault();
        setShopPick(!latest.current.shop);
      } else if (key === "Tab") {
        e.preventDefault();
        setScores((v) => !v);
      } else if (key === "p" && !net.current) setPaused((p) => !p);
    };
    const up = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const move = MOVE_KEYS[key];
      if (!move) return;
      held.current = held.current.filter((d) => d !== move);
      moveFromHeld();
    };
    const blur = () => {
      held.current = [];
      moveFromHeld();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
    // pickBuild, press and moveFromHeld only use refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, playing, full, pushInput]);

  // Touch: hold a way on the pad to move.
  const touchMove = useRef<[number, number] | null>(null);
  const holdMove = (v: [number, number]) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    touchMove.current = v;
    input.current.move = v;
    pushInput();
  };
  const letGo = (v: [number, number]) => () => {
    if (touchMove.current !== v) return;
    touchMove.current = null;
    input.current.move = null;
    pushInput();
  };

  // --- Setting up ---------------------------------------------------------------------------------
  if (!round || !hud || !opts) {
    const fitSolo = (patch: Partial<SoloSetup>) =>
      setSolo((s) => {
        const n = { ...s, ...patch };
        if (teamOf(n.kind) === FLOCK) n.flock = Math.max(1, n.flock);
        else n.fangs = Math.max(1, n.fangs);
        return n;
      });
    return (
      <div className="space-y-3">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <div className="slot space-y-3 p-3">
          <p className="font-display text-[12px] text-ink">🐑 Flock & Fangs 🐺</p>
          {tabs}
          <p className="text-[16px] text-ink-dim">
            ⚔️ <b className="text-ink">Battle:</b> two sides, two bases. The Flock&apos;s sheep against the Fangs&apos; wolves, bears and dragons, up to {SIDE_MAX} heroes a side, with waves of fighters from each base and towers down each lane. Knock down the other side&apos;s core: the Flock&apos;s {STRUCT_NAME[0].core[1]} {STRUCT_NAME[0].core[0]} or the Fangs&apos; {STRUCT_NAME[1].core[1]} {STRUCT_NAME[1].core[0]}.
          </p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Who with">
            {(
              [
                ["alone", "🎯 On your own"],
                ["online", "🌐 With friends"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`tile px-3 py-2 ${mode === id ? "tile-locked" : "tile-dark"}`}>
                {label}
              </button>
            ))}
          </div>
          {mode === "alone" ? (
            <>
              <HeroChoice value={solo.kind} onChange={(kind) => fitSolo({ kind })} />
              <MapPick value={solo.map} onChange={(map) => fitSolo({ map })} />
              <div className="space-y-2">
                <div className="label">Heroes</div>
                <Counter label="🐑 The Flock" value={solo.flock} min={teamOf(solo.kind) === FLOCK ? 1 : 1} max={SIDE_MAX} onChange={(flock) => fitSolo({ flock })} />
                <Counter label="🐺 The Fangs" value={solo.fangs} min={1} max={SIDE_MAX} onChange={(fangs) => fitSolo({ fangs })} />
                <p className="text-[14px] text-ink-faint">The computer plays everyone else ({solo.flock + solo.fangs - 1} more heroes). With fewer heroes on your side, your score counts for more.</p>
              </div>
              <LengthPick value={solo.minutes} onChange={(minutes) => fitSolo({ minutes })} />
              <Button variant="join" onClick={() => begin(soloOptions(solo, myName))}>
                Start
              </Button>
            </>
          ) : (
            <BattleLobby room={room} myId={userId} />
          )}
          <HowItWorks kind={mode === "alone" ? solo.kind : room.role} />
          <ShopList team={mode === "alone" ? teamOf(solo.kind) : teamOf(room.role)} />
        </div>
      </div>
    );
  }

  // --- Playing ------------------------------------------------------------------------------------
  const sheep = hud.kind === "sheep";
  const hosting = online?.hosting === true;
  const guest = online !== null && !hosting;
  const shopOpen = shopPick ?? (hud.home && !hud.dead);
  const minTile = coarse ? 20 : 14;
  const [tilesW, tilesH] =
    full && stage
      ? [Math.min(BATTLE_MAPS[hud.map].w, Math.max(14, Math.floor(stage.w / minTile))), Math.min(BATTLE_MAPS[hud.map].h, Math.max(10, Math.floor(stage.h / minTile)))]
      : narrow
        ? [NARROW_W, NARROW_H]
        : [DESK_W, DESK_H];
  const touch = !hud.over && (coarse || narrow);
  const fullStyle: CSSProperties | undefined = full
    ? { padding: "max(4px, env(safe-area-inset-top)) max(4px, env(safe-area-inset-right)) max(4px, env(safe-area-inset-bottom)) max(4px, env(safe-area-inset-left))" }
    : undefined;
  const [moveA, moveB] = ABILITIES[hud.kind];
  const levelGate = sheep ? 99 : hud.level;
  const abilityButton = (which: 1 | 2) => {
    const def = which === 1 ? moveA : moveB;
    if (!def) return null;
    const wait = which === 1 ? hud.a : hud.b;
    const locked = !sheep && levelGate < def.level;
    return (
      <button
        key={which}
        type="button"
        disabled={locked || hud.dead}
        onPointerDown={(e) => {
          e.preventDefault();
          press({ ability: which });
        }}
        title={`${def.name} (${which === 1 ? "Space" : "E"}): ${def.blurb}`}
        className={`tile tile-dark relative h-11 min-w-11 touch-none px-2 text-[15px] ${locked || wait > 0 ? "opacity-55" : ""}`}
      >
        {def.emoji}
        <span className="ml-1 hidden text-[12px] sm:inline">{def.name}</span>
        {locked ? <span className="absolute -top-1 -right-1 text-[11px]">🔒{def.level}</span> : wait > 0 ? <span className="absolute -top-1 -right-1 rounded bg-black/70 px-1 text-[11px] text-white">{wait}</span> : null}
      </button>
    );
  };
  const moveButtons = (
    <div className={`flex flex-wrap items-center gap-1 ${full ? "pointer-events-auto" : ""}`}>
      {abilityButton(1)}
      {abilityButton(2)}
      <button type="button" disabled={hud.dead || hud.home} onPointerDown={(e) => (e.preventDefault(), press({ recall: true }))} title="Go home (H): 3 seconds, keep still" className={`tile tile-dark h-11 touch-none px-2 text-[15px] ${hud.recalling ? "tile-locked" : ""}`}>
        🏠<span className="ml-1 hidden text-[12px] sm:inline">{hud.recalling ? "Going…" : "Home"}</span>
      </button>
      <button type="button" onClick={() => setShopPick(!shopOpen)} aria-pressed={shopOpen} title="The shop (B): at home" className={`tile h-11 px-2 text-[15px] ${shopOpen ? "tile-locked" : "tile-dark"}`}>
        🛒<span className="ml-1 hidden text-[12px] sm:inline">Shop</span>
      </button>
      <button type="button" onClick={() => setScores((v) => !v)} aria-pressed={scores} title="Who's who (Tab)" className={`tile h-11 px-2 text-[15px] ${scores ? "tile-locked" : "tile-dark"}`}>
        👥
      </button>
    </div>
  );

  const pads = touch && (
    <div className={full ? "pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-2 select-none" : "flex items-start justify-between gap-3 px-1 select-none"}>
      <div className={`grid grid-cols-3 gap-1 ${full ? "pointer-events-auto opacity-80" : ""}`} aria-label="Move">
        {PAD8.map((v, i) =>
          v ? (
            <button
              key={i}
              type="button"
              aria-label={`Move ${PAD8_ARROW[i]}`}
              className="tile tile-dark h-11 w-11 touch-none text-[16px]"
              onPointerDown={holdMove(v)}
              onPointerUp={letGo(v)}
              onPointerCancel={letGo(v)}
              onPointerLeave={letGo(v)}
              onContextMenu={(e) => e.preventDefault()}
            >
              {PAD8_ARROW[i]}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      <div className={`flex flex-col items-center gap-1 ${full ? "pointer-events-auto opacity-80" : ""}`}>
        {!full && <span className="text-[13px] text-ink-dim">{sheep ? `Build ${BUILDS[build].emoji}` : "Go for"}</span>}
        <div className="grid grid-cols-3 gap-1" aria-label={sheep ? "Build" : "Go for"}>
          {PAD4.map((d, i) =>
            d ? (
              <button
                key={i}
                type="button"
                aria-label={`${sheep ? "Build" : "Go for"} ${d}`}
                className="tile tile-locked h-10 w-10 touch-none text-[14px]"
                onPointerDown={(e) => {
                  e.preventDefault();
                  press({ act: d });
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                {ARROW[d]}
              </button>
            ) : (
              <span key={i} className={i === 4 ? "h-10 w-10" : ""} />
            ),
          )}
        </div>
      </div>
    </div>
  );

  const news = hud.events.slice(-2);
  const events = (
    <div className="flex h-7 shrink-0 items-center justify-center gap-2 overflow-hidden" role="status" aria-live="polite">
      {news.length ? (
        news.map((e, i) => (
          <span key={e.key} className={`min-w-0 truncate bg-[#16181d] px-2 py-0.5 text-[15px] ${e.good === null ? "text-[#e8e8e8]" : e.good ? "text-[#bff0a8]" : "text-[#ffc2b8]"} ${i < news.length - 1 ? "hidden sm:inline" : ""}`}>
            {e.text}
          </span>
        ))
      ) : hud.dead && !hud.over ? (
        <span className="truncate text-[14px] text-ink-dim">Back at your fountain in {hud.respawn} s…</span>
      ) : null}
    </div>
  );

  const won = hud.winner !== null && hud.winner === hud.team;
  const endTitle = hud.winner === null ? (online && hud.t < (opts.minutes ?? 15) * 60 - 1 ? "The game's over." : "A draw!") : won ? `${SIDE_EMOJI[hud.team]} ${SIDE_NAME[hud.team][0].toUpperCase()}${SIDE_NAME[hud.team].slice(1)} win!` : `${SIDE_EMOJI[(1 - hud.team) as Team]} ${SIDE_NAME[(1 - hud.team) as Team][0].toUpperCase()}${SIDE_NAME[(1 - hud.team) as Team].slice(1)} win.`;

  return (
    <div ref={top} className={full ? "fixed inset-0 z-[100] flex flex-col gap-1 overflow-hidden bg-panel" : "scroll-mt-24 space-y-2"} style={fullStyle}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
        {!full && (
          <Button size="sm" variant="dark" icon="left" onClick={onBack}>
            Training
          </Button>
        )}
        <span className="text-ink-dim" title={BATTLE_MAPS[hud.map].name}>
          {BATTLE_MAPS[hud.map].emoji}
          <span className="hidden sm:inline"> {BATTLE_MAPS[hud.map].name}</span>
        </span>
        {online && <span title="Playing online">🌐</span>}
        <span>⏱ {clock(hud.left)}</span>
        <span title="Heroes caught: the Flock against the Fangs">
          <span style={{ color: TEAM_COLOUR[0] }}>🐑 {hud.kills[0]}</span> – <span style={{ color: TEAM_COLOUR[1] }}>{hud.kills[1]} 🐺</span>
        </span>
        <span className="hidden sm:inline" title="Base buildings standing: the Flock's, the Fangs'">
          🏰 {hud.standing[0]}/{hud.standing[1]}
        </span>
        <span title="Your gold">💰 {hud.gold}</span>
        {!sheep && (
          <span title={`Level ${hud.level}: ${hud.level < HUNTER_MAX_LEVEL ? `${hud.xp}/${hud.xpNext} to the next` : "the top"}`}>
            ⭐ {hud.level}
            {hud.level < HUNTER_MAX_LEVEL && <span className="ml-1 inline-block h-1.5 w-10 bg-[#333] align-middle"><span className="block h-full bg-[#ffd23f]" style={{ width: `${(hud.xp / hud.xpNext) * 100}%` }} /></span>}
          </span>
        )}
        <span title="Caught / fell / helped">
          ⚔️ {hud.kda[0]}/{hud.kda[1]}/{hud.kda[2]}
        </span>
        <span className="ml-auto flex gap-1">
          {!online && !hud.over && (hud.dead || speed > 1) && (
            <Button size="sm" variant="dark" onClick={() => setSpeed((s) => (s > 1 ? 1 : 3))} aria-pressed={speed > 1}>
              {speed > 1 ? "×1" : "⏩ ×3"}
            </Button>
          )}
          {!online && !hud.over && (
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Carry on" : "Pause"}>
              {paused ? "▶" : "❚❚"}
            </Button>
          )}
          {!hud.over && !guest && (
            <Button size="sm" variant="dark" onClick={() => (hosting ? room.start() : begin(opts))} aria-label="Restart" title="Start this game again">
              ↺
            </Button>
          )}
          <Button size="sm" variant="dark" onClick={toggleFull} aria-pressed={full} aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen (F)" : "Full screen (F)"}>
            {full ? "✕" : "⛶"}
          </Button>
        </span>
      </div>

      {/* Your health, and what you hold. */}
      <div className="flex flex-wrap items-center gap-2 text-[14px] text-ink">
        <span className="inline-flex items-center gap-1" title="Your health">
          ❤️
          <span className="relative inline-block h-3 w-28 border border-black bg-[#3a1414] sm:w-40">
            <span className="absolute inset-y-0 left-0 bg-[#4caf50]" style={{ width: `${(hud.hp / Math.max(1, hud.maxHp)) * 100}%` }} />
            <span className="absolute inset-0 text-center text-[10px] leading-3 text-white">
              {hud.hp}/{hud.maxHp}
            </span>
          </span>
        </span>
        <span className="text-ink-dim" title="What you hold and have bought">
          {UNITS[hud.kind].emoji}{" "}
          {ITEM_IDS.filter((i) => hud.items[i])
            .map((i) => `${ITEMS[i].emoji}${hud.items[i]! > 1 ? hud.items[i] : ""}`)
            .join(" ") || (sheep ? "nothing yet: go shopping" : "no charms yet")}
        </span>
        <span className="ml-auto hidden text-ink-faint sm:inline">Next wave {hud.nextWave}s</span>
      </div>

      {sheep && (
        <div className="flex shrink-0 gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="radiogroup" aria-label="What to build">
          {BUILD_IDS.map((id, i) => {
            const def = BUILDS[id];
            const locked = def.needs && !hud.items[def.needs];
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={build === id}
                onClick={() => pickBuild(id)}
                title={locked ? `Buy ${ITEMS[def.needs!].emoji} ${ITEMS[def.needs!].name} first` : def.blurb}
                className={`tile shrink-0 px-2 py-1 text-[14px] ${build === id ? "tile-locked" : "tile-dark"} ${locked || hud.gold < def.cost ? "opacity-50" : ""}`}
              >
                <span className="hidden text-ink-faint sm:inline">{i + 1} </span>
                {def.emoji} {def.name.replace(" tower", "").replace(" patch", "").replace(" fence", "").replace(" wall", "")} {def.cost}💰{locked ? " 🔒" : ""}
              </button>
            );
          })}
        </div>
      )}

      {events}
      <div className={full ? "contents" : "flex items-start justify-center gap-2"}>
      <div ref={stageRef} className={full ? "relative min-h-0 flex-1 bg-black" : "relative w-full min-w-0"} style={full ? undefined : { maxWidth: narrow ? 480 : 960 }}>
        <canvas
          ref={canvas}
          width={tilesW * T}
          height={tilesH * T}
          className={full ? "absolute inset-0 block h-full w-full touch-none object-contain" : "block w-full touch-none border-4 border-black bg-[#4f7a38]"}
          style={{ imageRendering: "pixelated" }}
          aria-label={`${BATTLE_MAPS[hud.map].name}: your hero has the gold marker; the little map is in the top right`}
        />
        {full && (
          <div className="pointer-events-none absolute top-2 left-2 flex flex-col gap-1">
            <div className="pointer-events-auto">{moveButtons}</div>
          </div>
        )}
        {full && pads}
        {shopOpen && !hud.over && (full || !wide) && (
          <div className={full ? "absolute top-14 left-2 z-10 max-h-[70%] w-[min(360px,90%)] overflow-auto" : "absolute top-2 left-2 z-10 max-h-[85%] w-[min(360px,85%)] overflow-auto"}>
            <Shop hud={hud} onBuy={(item) => press({ buy: item })} onClose={() => setShopPick(false)} />
          </div>
        )}
        {scores && !hud.over && (
          <div className="absolute inset-x-2 top-2 z-20 max-h-[85%] overflow-auto">
            <ScoreBoard hud={hud} onClose={() => setScores(false)} />
          </div>
        )}
        {hud.dead && !hud.over && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-display text-[12px] text-white drop-shadow">
            Caught! Back in {hud.respawn}…
          </div>
        )}
        {paused && !hud.over && (
          <button type="button" className="absolute inset-0 z-30 flex items-center justify-center bg-black/50 font-display text-[12px] text-white" onClick={() => setPaused(false)}>
            Paused: tap to carry on
          </button>
        )}
        {hud.over && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 overflow-auto bg-black/70 p-4 text-center text-white">
            <p className="font-display text-[12px]">{endTitle}</p>
            <p className="text-[16px]">
              {hud.kills[0]}–{hud.kills[1]} · you caught {hud.kda[0]}, fell {hud.kda[1]}, helped {hud.kda[2]} · score {hud.score}
              {hud.odds !== 1 ? ` (×${hud.odds.toFixed(1)} for the odds)` : ""}
            </p>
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
                    {hud.winner !== null && <span className="self-center text-[15px]">Waiting for the host…</span>}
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
                  <Button variant="join" onClick={() => begin(opts)}>
                    {won ? "Play again" : "Try again"}
                  </Button>
                  <Button variant="dark" onClick={toSetup}>
                    Change setup
                  </Button>
                </>
              )}
            </div>
            <div className="w-full max-w-xl text-left">
              <ScoreBoard hud={hud} />
            </div>
          </div>
        )}
      </div>
      {/* With room to spare, the shop sits beside the map. */}
      {shopOpen && !hud.over && !full && wide && (
        <div className="w-[340px] shrink-0">
          <Shop hud={hud} onBuy={(item) => press({ buy: item })} onClose={() => setShopPick(false)} />
        </div>
      )}
      </div>
      {!full && <div className="flex flex-wrap items-center justify-between gap-2">{moveButtons}</div>}
      {!full && pads}
      {!coarse && !narrow && !hud.over && !full && (
        <p className="text-center text-[14px] text-ink-faint">
          WASD move · {sheep ? "IJKL build · 1–7 what" : "IJKL go for"} · Space {moveA.name.toLowerCase()}
          {moveB ? ` · E ${moveB.name.toLowerCase()}` : ""} · H home · B shop · Tab who&apos;s who · F full screen{online ? "" : " · P pause"}
        </p>
      )}
    </div>
  );
}

/** The shop at home: what your side can buy, with what each level gives. */
function Shop({ hud, onBuy, onClose }: { hud: Hud; onBuy: (item: ItemId) => void; onClose: () => void }) {
  const team = hud.team;
  const groups: [string, ItemId[]][] =
    team === FLOCK
      ? [
          [`To hold (${HELD_MAX} at most): they attack by themselves`, ITEM_IDS.filter((i) => ITEMS[i].group === "held")],
          ["Stronger sheep", ITEM_IDS.filter((i) => ITEMS[i].group === "self")],
          ["Building", ITEM_IDS.filter((i) => ITEMS[i].group === "build")],
        ]
      : [["Charms", ITEM_IDS.filter((i) => ITEMS[i].group === "trophy")]];
  const heldNow = ITEM_IDS.filter((i) => ITEMS[i].group === "held" && hud.items[i]).length;
  return (
    <div className="slot space-y-2 bg-panel/95 p-2 text-[14px] shadow-lg">
      <div className="flex items-center gap-2">
        <span className="font-display text-[11px] text-ink">🛒 {team === FLOCK ? "The Barn's shop" : "The Den's charms"}</span>
        <span className="text-ink-dim">💰 {hud.gold}</span>
        <button type="button" className="ml-auto px-1 text-ink-dim" onClick={onClose} aria-label="Close the shop">
          ✕
        </button>
      </div>
      {!hud.home && <p className="text-[13px] text-[#ffb3a3]">You can only buy at home: press H (🏠) to go home.</p>}
      {groups.map(([title, ids]) => (
        <div key={title}>
          <div className="text-[12px] text-ink-faint">{title}</div>
          <ul className="grid gap-1">
            {ids.map((id) => {
              const def = ITEMS[id];
              const level = hud.items[id] ?? 0;
              const maxed = level >= def.costs.length;
              const cost = maxed ? 0 : def.costs[level];
              const full = def.group === "held" && level === 0 && heldNow >= HELD_MAX;
              const can = hud.home && !maxed && !full && hud.gold >= cost && !hud.dead;
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-[18px]" aria-hidden="true">
                    {def.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-ink">
                      {def.name}
                      {def.costs.length > 1 && <span className="text-ink-faint"> {level}/{def.costs.length}</span>}
                    </span>
                    <span className="block text-[12px] leading-snug text-ink-dim">{maxed ? "The best there is." : full ? `You hold ${HELD_MAX} things already.` : def.levels[level]}</span>
                  </span>
                  {!maxed && (
                    <Button size="sm" variant={can ? "join" : "dark"} disabled={!can} onClick={() => onBuy(id)}>
                      {cost}💰
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Who's who: every hero, by side. */
function ScoreBoard({ hud, onClose }: { hud: Hud; onClose?: () => void }) {
  return (
    <div className="slot bg-panel/95 p-2 text-[13px] text-ink shadow-lg">
      <div className="mb-1 flex items-center">
        <span className="font-display text-[11px]">👥 Who&apos;s who</span>
        {onClose && (
          <button type="button" className="ml-auto px-1 text-ink-dim" onClick={onClose} aria-label="Close">
            ✕
          </button>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {([FLOCK, FANGS] as Team[]).map((team) => (
          <div key={team}>
            <div style={{ color: TEAM_COLOUR[team] }}>
              {SIDE_EMOJI[team]} {SIDE_NAME[team][0].toUpperCase()}
              {SIDE_NAME[team].slice(1)} · {hud.kills[team]} caught · {hud.standing[team]} standing
            </div>
            <ul>
              {hud.heroes
                .filter((h) => h.team === team)
                .map((h, i) => (
                  <li key={i} className={`flex gap-2 ${h.you ? "text-[#ffd23f]" : ""} ${h.dead ? "opacity-60" : ""}`}>
                    <span>{UNITS[h.kind].emoji}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {h.name}
                      {h.you ? " (you)" : h.person ? "" : " · computer"}
                      {h.kind !== "sheep" ? ` · ⭐${h.level}` : ""}
                    </span>
                    <span className="text-ink-dim">
                      {h.kills}/{h.deaths}/{h.assists}
                    </span>
                    <span className="hidden truncate text-ink-faint sm:inline">
                      {ITEM_IDS.filter((it) => h.items[it])
                        .map((it) => ITEMS[it].emoji)
                        .join("")}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Everything in each side's shop, for the setup screen. */
function ShopList({ team }: { team: Team }) {
  return (
    <details className="text-[14px] text-ink-dim">
      <summary className="cursor-pointer text-ink">{team === FLOCK ? "🛒 The Flock's shop and buildings" : "🛒 The Fangs' charms and moves"}</summary>
      <ul className="mt-1 grid gap-1">
        {ITEM_IDS.filter((i) => ITEMS[i].team === team).map((i) => (
          <li key={i}>
            {ITEMS[i].emoji} <span className="text-ink">{ITEMS[i].name}</span> ({ITEMS[i].costs.join(" / ")} gold): {ITEMS[i].levels.join(" ")}
          </li>
        ))}
        {team === FLOCK
          ? BUILD_IDS.map((id) => (
              <li key={id}>
                {BUILDS[id].emoji} <span className="text-ink">{BUILDS[id].name}</span> ({BUILDS[id].cost} gold{BUILDS[id].needs ? `, needs ${ITEMS[BUILDS[id].needs!].emoji}` : ""}): {BUILDS[id].blurb}
              </li>
            ))
          : HUNTER_HEROES.map((k) => (
              <li key={k}>
                {UNITS[k].emoji} <span className="text-ink">{UNITS[k].name}</span>: {ABILITIES[k].filter(Boolean).map((a) => `${a!.emoji} ${a!.name} (${a!.blurb})`).join(" · ")}
              </li>
            ))}
      </ul>
    </details>
  );
}

/** Online: make a game or join one; in the room, pick your hero while the host sets it up. */
function BattleLobby({ room, myId }: { room: ReturnType<typeof useGameRoom<BattleSetup, HeroKind, RoomBattle, BattleSnapshot, BattleInput, BattleRemoteInput>>; myId: string }) {
  const [typed, setTyped] = useState("");
  const [copied, setCopied] = useState(false);
  const code = cleanRoomCode(typed);
  if (room.status !== "in") {
    return (
      <div className="space-y-3">
        <p className="text-[15px] text-ink-dim">
          Play with friends, up to {BATTLE_ROOM_MAX} of you ({SIDE_MAX} a side): one makes a game and shares its code, the rest join with it. Each picks a hero; the computer plays the rest of each side.
        </p>
        {room.error && (
          <p className="text-[15px] text-[#c0392b]" role="alert">
            {room.error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="join" onClick={room.create} busy={room.status === "joining" && room.hosting}>
            Make a game
          </Button>
          <span className="text-ink-faint">or</span>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (code) room.join(code);
            }}
          >
            <input className="field w-28 uppercase tracking-[0.2em]" value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase().slice(0, 4))} placeholder="CODE" aria-label="Game code" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
            <Button type="submit" variant="dark" disabled={!code} busy={room.status === "joining" && !room.hosting}>
              Join
            </Button>
          </form>
        </div>
      </div>
    );
  }
  const s = room.setup;
  const host = room.people.find((p) => p.host);
  const onSide = (team: Team) => room.people.filter((p) => teamOf(p.role) === team).length;
  const share = async () => {
    try {
      await navigator.clipboard.writeText(room.code ?? "");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // No clipboard: the code is on screen to read out.
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-ink-dim">Game code</span>
        <span className="font-display text-[18px] tracking-[0.25em] text-ink" aria-label={`Game code ${room.code?.split("").join(" ")}`}>
          {room.code}
        </span>
        <Button size="sm" variant="dark" onClick={() => void share()}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button size="sm" variant="dark" onClick={room.leave} className="ml-auto">
          Leave
        </Button>
      </div>
      <ul className="grid gap-1 sm:grid-cols-2" aria-label="Who's here">
        {room.people.map((p) => (
          <li key={p.id} className="slot flex items-center gap-2 px-3 py-1">
            <span className="text-[20px]" aria-hidden="true">
              {UNITS[p.role].emoji}
            </span>
            <span className="text-ink">{p.name}</span>
            <span className="text-[14px] text-ink-faint">
              {teamOf(p.role) === FLOCK ? "the Flock" : "the Fangs"}
              {p.host ? " · host" : ""}
              {p.id === myId ? " · you" : ""}
            </span>
          </li>
        ))}
      </ul>
      <HeroChoice value={room.role} onChange={room.pickRole} label="You play" />
      {(onSide(FLOCK) > SIDE_MAX || onSide(FANGS) > SIDE_MAX) && <p className="text-[14px] text-[#c0392b]">More than {SIDE_MAX} want one side: the last to pick will play for the other.</p>}
      {room.hosting ? (
        <>
          <MapPick value={s.map} onChange={(map) => room.changeSetup({ map })} />
          <div className="space-y-2">
            <div className="label">Heroes (the computer makes up the rest)</div>
            <Counter label="🐑 The Flock" value={s.flock} min={Math.max(1, Math.min(SIDE_MAX, onSide(FLOCK)))} max={SIDE_MAX} onChange={(flock) => room.changeSetup({ flock })} />
            <Counter label="🐺 The Fangs" value={s.fangs} min={Math.max(1, Math.min(SIDE_MAX, onSide(FANGS)))} max={SIDE_MAX} onChange={(fangs) => room.changeSetup({ fangs })} />
          </div>
          <LengthPick value={s.minutes} onChange={(minutes) => room.changeSetup({ minutes })} />
          <p className="text-[14px] text-ink-faint">Your screen runs the game for everyone: keep it open while you play.</p>
          <Button variant="join" onClick={room.start} disabled={room.people.length === 0}>
            Start for everyone ({room.people.length})
          </Button>
        </>
      ) : (
        <p className="text-[15px] text-ink-dim">
          {BATTLE_MAPS[s.map].emoji} {BATTLE_MAPS[s.map].name} · 🐑 {Math.max(s.flock, onSide(FLOCK))} against 🐺 {Math.max(s.fangs, onSide(FANGS))} · up to {s.minutes} min
          <br />
          {room.playing ? "A game is on: you'll be in the next one." : `Waiting for ${host?.name ?? "the host"} to start.`}
        </p>
      )}
    </div>
  );
}


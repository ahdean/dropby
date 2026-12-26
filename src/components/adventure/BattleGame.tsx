"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { oneOf, useRemembered } from "@/lib/remember";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/data/session";
import { useMe } from "@/lib/data/profiles";
import {
  APE_CHOICES,
  SWING,
  SWING_SLOT,
  TROOP,
  TROOP_KINDS,
  BATTLE_LEVELS,
  BATTLE_MAPS,
  BATTLE_MAP_IDS,
  CASTLES,
  BUILDS,
  BOSS_NEAR_TROPHIES,
  BUILD_CHOICES,
  DEFENCES,
  DEFENCE_KEY,
  HERO_KINDS,
  HUNTER_MAX_LEVEL,
  ITEMS,
  ITEM_IDS,
  ITEM_SLOTS,
  MOON,
  NEUTRAL,
  FARM_ZONES,
  FARM_ZONE_NAMES,
  PAINTS,
  PAINT_IDS,
  POUCH_MAX,
  POWERUPS,
  POWERUP_IDS,
  SCATTER,
  SIDE_EMOJI,
  SIDE_MAX,
  SIDE_NAME,
  SKILLS,
  SLOTS,
  STRUCT_NAME,
  SUN,
  TECH,
  TECH_IDS,
  TIER,
  TIER_LEVEL,
  TIER_SPENT,
  UNITS,
  WALL_MAX,
  WAVE,
  applySnapshot,
  atShop,
  battleOdds,
  battleScore,
  createBattle,
  eventGoodFor,
  farmZone,
  heroOf,
  isActive,
  isItem,
  isSheepBuilt,
  isTech,
  mineOf,
  moneyMax,
  netWorth,
  trophyWorth,
  WAVE_FIRST,
  coopedUp,
  COOPED_AFTER,
  noInput,
  paintTarget,
  towerMax,
  priceOf,
  sellValue,
  skillsFor,
  snapshotOf,
  stepBattle,
  timeLeft,
  whyNotBuy,
  whyNotLearn,
  xpToNext,
  type Battle,
  type BattleInput,
  type BattleMapId,
  type BattleOptions,
  type BattleSnapshot,
  type BuildChoice,
  type HeroKind,
  type ItemId,
  type PaintId,
  type PowerupId,
  type ShopId,
  type SkillId,
  type Team,
  type TechId,
} from "@/lib/adventure/battle";
import {
  BATTLE_ROOM_MAX,
  DEFAULT_BATTLE_SETUP,
  battleSideIn,
  cleanPicks,
  computerHeroes,
  mergeBattleInput,
  planBattle,
  type BattleGame as RoomBattle,
  type BattleRemoteInput,
  type BattleRole,
  type BattleSetup,
} from "@/lib/adventure/battle-room";
import { cleanRoomCode, seeded } from "@/lib/adventure/flock-room";
import type { Dir } from "@/lib/adventure/flock";
import { T, placeOf } from "./flock-draw";
import { TEAM_COLOUR, drawBattle, drawBattleGround, drawMiniGround, drawMiniMap } from "./battle-draw";
import { useGameRoom, type RoomConfig } from "./useGameRoom";
import { playSound, setSoundOn, soundOn } from "./battle-sound";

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

/** Right-hand letters: a hunter's skills (U O Y H N M) and a sheep's building choices (U O Y H N M , . ; /). */
const RIGHT_KEYS = ["u", "o", "y", "h", "n", "m", ",", ".", ";", "/"];
const CHOICE_KEY = (i: number) => RIGHT_KEYS[i]?.toUpperCase() ?? "";
/** A hunter's powerups on 7 8 9 0; meat on R (anyone). */
/** Meat and powerups on the number keys. */
const POWER_KEY: Record<PowerupId, string> = { meat: "1", bomb: "2", firejar: "3", stampede: "4", drum: "5" };
const NUMBER_POWER: Record<string, PowerupId> = { "1": "meat", "2": "bomb", "3": "firejar", "4": "stampede", "5": "drum" };
/** A sheep's paints on 6 7 8 9 0. */
const PAINT_KEY: Record<PaintId, string> = { red: "6", blue: "7", green: "8", gold: "9", purple: "0" };
const NUMBER_PAINT: Record<string, PaintId> = { "6": "red", "7": "blue", "8": "green", "9": "gold", "0": "purple" };
/** A sheep's defences: Z X C V. */
const DEFENCE_KEYS = DEFENCES.map((id) => DEFENCE_KEY[id]);

const HERO_LABEL: Record<HeroKind, string> = { sheep: "🐑 Sheep", wolf: "🐺 Wolf", bear: "🐻 Bear", dragon: "🐉 Dragon", cheetah: "🐆 Cheetah", orangutan: "🦧 Orangutan" };
const TIER_NAME: Record<1 | 2 | 3, string> = { 1: "I", 2: "II", 3: "III" };

/** What a sheep and a hunter can buy. */
const SHEEP_SHOP: ShopId[] = [...ITEM_IDS.filter((i) => ITEMS[i].group !== "hunter"), ...TECH_IDS, "meat"];
const HUNTER_SHOP: ShopId[] = [...ITEM_IDS.filter((i) => ITEMS[i].group === "hunter" || ITEMS[i].group === "any"), ...POWERUP_IDS];

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const otherSide = (t: Team) => (1 - t) as Team;
/** Someone's pick in the room (an old screen may send just a kind). */
const roleIn = (r: unknown): BattleRole =>
  r && typeof r === "object" && "kind" in r ? { kind: HERO_KINDS.includes((r as BattleRole).kind) ? (r as BattleRole).kind : "sheep", team: (r as BattleRole).team === MOON ? MOON : SUN } : { kind: "sheep", team: SUN };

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

const BATTLE_ROOM: RoomConfig<BattleSetup, BattleRole, RoomBattle, BattleInput, BattleRemoteInput> = {
  prefix: "battle",
  max: BATTLE_ROOM_MAX,
  defaultSetup: DEFAULT_BATTLE_SETUP,
  defaultRole: { kind: "sheep", team: SUN },
  plan: planBattle,
  blankInput: () => noInput(),
  mergeInput: mergeBattleInput,
};

/** Your own game: your side and hero, the map, how many heroes a side, how long. */
interface SoloSetup {
  team: Team;
  kind: HeroKind;
  map: BattleMapId;
  sun: number;
  moon: number;
  /** What each of the computer's heroes on a side is (null: the computer's choice). */
  sunPicks: (HeroKind | null)[];
  moonPicks: (HeroKind | null)[];
  minutes: number;
}

/** A new game's seed (on your own). */
const freshSeed = () => 1 + Math.floor(Math.random() * 2147483640);

/** A Battle level: you for Team Sun, the computer's heroes with you and against you. */
function levelOptions(i: number, kind: HeroKind, name: string): BattleOptions {
  const l = BATTLE_LEVELS[i];
  const heroes: BattleOptions["heroes"] = [{ kind, team: SUN, pilot: "me", name }];
  for (const k of computerHeroes([kind], l.friends)) heroes.push({ kind: k, team: SUN, pilot: null });
  for (const k of computerHeroes([], l.foes)) heroes.push({ kind: k, team: MOON, pilot: null });
  return { map: l.map, minutes: l.minutes, heroes };
}

/** The heroes for a game on your own: you, then the computer's (sheep and hunters on both sides). */
function soloOptions(s: SoloSetup, name: string): BattleOptions {
  const heroes: BattleOptions["heroes"] = [{ kind: s.kind, team: s.team, pilot: "me", name }];
  for (const team of [SUN, MOON] as Team[]) {
    const have = heroes.filter((h) => h.team === team).map((h) => h.kind);
    for (const kind of computerHeroes(have, Math.max(have.length, team === SUN ? s.sun : s.moon), team === SUN ? s.sunPicks : s.moonPicks)) heroes.push({ kind, team, pilot: null });
  }
  return { map: s.map, minutes: s.minutes, heroes };
}

interface Hud {
  t: number;
  left: number;
  kills: [number, number];
  /** Base buildings standing, each side. */
  standing: [number, number];
  nextWave: number;
  /** Before the first waves: shopping time. */
  shopping: boolean;
  /** Cooped up in your own base: the fighters you knock out there earn you nothing. */
  cooped: boolean;
  team: Team;
  kind: HeroKind;
  hp: number;
  maxHp: number;
  gold: number;
  trophies: number;
  level: number;
  xp: number;
  xpNext: number;
  points: number;
  items: Partial<Record<ItemId, number>>;
  tech: Partial<Record<TechId, number>>;
  pouch: Partial<Record<PowerupId, number>>;
  skills: Partial<Record<SkillId, number>>;
  /** A hunter's skills on keys 1–6, with the seconds till each is ready. */
  slots: { id: SkillId; wait: number }[];
  /** A sheep's Scatter: seconds till it's ready. */
  scatter: number;
  /** An orangutan's: its troop (how many, and where it gathers from it), its vine posts and oases. */
  ape: { monkeys: number; troop: { x: number; y: number }; vines: number; oases: number } | null;
  /** A sheep's defences it has, with their waits (seconds). */
  defences: { id: (typeof DEFENCES)[number]; wait: number }[];
  /** Hidden (ghost veil) or in its shell: seconds left. */
  hidden: number;
  /** Why each skill can't take a point (null: it can). */
  learn: Partial<Record<SkillId, string | null>>;
  /** The shop: what each thing costs next (null: no more of it) and why you can't buy it now. */
  shop: Partial<Record<ShopId, { price: { cost: number; in: "trophies" | "gold" } | null; why: string | null }>>;
  /** A sheep's buildings up, and the most money farms it may have. */
  built: { wall: number; money: number; tower: number };
  moneyMax: number;
  /** The tower of a sheep's that 🎨 would paint (one it tapped, or one near; null: none), its paint, and whether it was tapped. */
  paintable: { paint: PaintId | null; picked: boolean } | null;
  /** How many attack towers it may have. */
  towerMax: number;
  /** The money-farm zone it's standing in (0 home … 4 their base). */
  zone: number;
  /** Trophies back for selling each item. */
  sell: Partial<Record<ItemId, number>>;
  dead: boolean;
  respawn: number;
  recalling: boolean;
  home: boolean;
  kda: [number, number, number];
  heroes: { team: Team; kind: HeroKind; name: string; level: number; kills: number; deaths: number; assists: number; creeps: number; worth: number; trophyWorth: number; items: Partial<Record<ItemId, number>>; dead: boolean; you: boolean; person: boolean }[];
  events: { text: string; good: boolean | null; key: string }[];
  over: boolean;
  winner: Team | null;
  score: number;
  odds: number;
  map: BattleMapId;
}

function hudOf(b: Battle, me: string, pick = -1): Hud | null {
  const u = heroOf(b, me);
  if (!u) return null;
  const h = u.hero;
  const sheep = u.kind === "sheep";
  const standing = [0, 0] as [number, number];
  for (const s of b.buildings.values()) if (!isSheepBuilt(s) && !s.dead && s.tier !== TIER.castle && s.team !== NEUTRAL) standing[s.team as Team]++;
  const shop: Hud["shop"] = {};
  for (const id of sheep ? SHEEP_SHOP : HUNTER_SHOP) shop[id] = { price: priceOf(u, id), why: whyNotBuy(b, u, id) };
  const learn: Hud["learn"] = {};
  for (const id of skillsFor(u.kind as HeroKind)) learn[id] = whyNotLearn(u, id);
  return {
    t: b.t,
    left: timeLeft(b),
    kills: [b.kills[0], b.kills[1]],
    standing,
    nextWave: Math.max(0, Math.ceil(b.nextWave - b.t)),
    shopping: b.wave === 0,
    cooped: coopedUp(b, u),
    team: u.team as Team,
    kind: u.kind as HeroKind,
    hp: Math.max(0, Math.round(u.hp)),
    maxHp: Math.round(u.maxHp),
    gold: Math.floor(h.gold),
    trophies: Math.floor(h.trophies),
    level: h.level,
    xp: Math.floor(h.xp),
    xpNext: xpToNext(h.level),
    points: h.points,
    items: { ...h.items },
    tech: { ...h.tech },
    pouch: { ...h.pouch },
    skills: { ...h.skills },
    slots: h.slots.map((id) => ({ id, wait: Math.max(0, Math.ceil((h.ready[id] ?? 0) - b.t)) })),
    scatter: Math.max(0, Math.ceil(h.moveReady - b.t)),
    ape:
      u.kind === "orangutan"
        ? {
            monkeys: b.units.filter((m) => !m.dead && m.owner === u.id && TROOP_KINDS.includes(m.kind as (typeof TROOP_KINDS)[number])).length,
            troop: { ...h.troop },
            vines: [...b.buildings.values()].filter((s) => !s.dead && s.owner === u.id && s.kind === "vine").length,
            oases: [...b.buildings.values()].filter((s) => !s.dead && s.owner === u.id && s.kind === "oasis").length,
          }
        : null,
    defences: DEFENCES.filter((id) => h.items[id]).map((id) => ({ id, wait: Math.max(0, Math.ceil((h.itemReady[id] ?? 0) - b.t)) })),
    hidden: Math.max(0, Math.ceil(h.vanishUntil - b.t)),
    learn,
    shop,
    built: sheep ? { wall: mineOf(b, u, "wall").length, money: mineOf(b, u, "money").length, tower: mineOf(b, u, "tower").length } : { wall: 0, money: 0, tower: 0 },
    moneyMax: moneyMax(h),
    paintable: sheep ? ((pt) => (pt ? { paint: pt.paint, picked: pt.id === pick } : null))(paintTarget(b, u, pick) ?? paintTarget(b, u)) : null,
    towerMax: towerMax(h),
    zone: farmZone(b, u.team as Team, u.x, u.y),
    sell: Object.fromEntries(ITEM_IDS.filter((i) => h.items[i]).map((i) => [i, sellValue(h, i)])),
    dead: u.dead,
    respawn: Math.max(0, Math.ceil(h.respawnAt - b.t)),
    recalling: h.recallAt > b.t,
    home: atShop(b, u),
    kda: [h.kills, h.deaths, h.assists],
    heroes: b.units
      .filter((o) => o.hero)
      .map((o) => ({ team: o.team as Team, kind: o.kind as HeroKind, name: o.hero!.name, level: o.hero!.level, kills: o.hero!.kills, deaths: o.hero!.deaths, assists: o.hero!.assists, creeps: o.hero!.minions, worth: netWorth(b, o), trophyWorth: trophyWorth(o), items: { ...o.hero!.items }, dead: o.dead, you: o === u, person: o.hero!.pilot !== null })),
    events: b.events
      .filter((e) => (!e.to || e.to === me) && b.t - e.t < 4)
      .map((e, i) => ({ text: e.text, good: e.tone === "info" ? null : eventGoodFor(e, u.team as Team), key: `${i}:${e.t}:${e.text}` })),
    over: b.over,
    winner: b.winner,
    score: battleScore(b, me),
    odds: battleOdds(b, u.team as Team),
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

/** The name, picture and words for anything in the shop. */
function shopInfo(id: ShopId): { name: string; emoji: string; levels: string[] | null; blurb: string } {
  if (isItem(id)) return { name: ITEMS[id].name, emoji: ITEMS[id].emoji, levels: ITEMS[id].levels, blurb: ITEMS[id].levels[0] };
  if (isTech(id)) return { name: TECH[id].name, emoji: TECH[id].emoji, levels: TECH[id].levels, blurb: TECH[id].levels[0] };
  return { name: POWERUPS[id].name, emoji: POWERUPS[id].emoji, levels: null, blurb: POWERUPS[id].blurb };
}

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-32 text-ink">{label}</span>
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

/** What each of the computer's heroes on a side is: a pick for each (🎲: the computer's choice). */
function SidePicks({ team, count, picks, onChange }: { team: Team; count: number; picks: (HeroKind | null)[]; onChange: (picks: (HeroKind | null)[]) => void }) {
  if (count <= 0) return null;
  return (
    <div className="ml-2 flex flex-wrap items-center gap-1 text-[14px]">
      <span className="text-ink-faint">The computer&apos;s {SIDE_NAME[team]}:</span>
      {Array.from({ length: count }, (_, i) => (
        <select
          key={i}
          value={picks[i] ?? ""}
          aria-label={`${SIDE_NAME[team]}: the computer's hero ${i + 1}`}
          onChange={(e) => {
            const next = Array.from({ length: Math.max(count, picks.length) }, (_, k) => picks[k] ?? null);
            next[i] = (e.target.value || null) as HeroKind | null;
            onChange(next);
          }}
          className="border-2 border-black bg-panel px-1 py-0.5 text-[14px] text-ink"
        >
          <option value="">🎲 Any</option>
          {HERO_KINDS.map((k) => (
            <option key={k} value={k}>
              {HERO_LABEL[k]}
            </option>
          ))}
        </select>
      ))}
    </div>
  );
}

function SideChoice({ value, onChange, label = "Your side" }: { value: Team; onChange: (t: Team) => void; label?: string }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {([SUN, MOON] as Team[]).map((t) => (
          <button key={t} type="button" aria-pressed={value === t} onClick={() => onChange(t)} className={`tile px-3 py-2 ${value === t ? "tile-locked" : "tile-dark"}`}>
            <span style={{ color: TEAM_COLOUR[t] }}>{SIDE_EMOJI[t]}</span> {SIDE_NAME[t]}{" "}
            <span className="text-[13px] opacity-75">
              ({STRUCT_NAME[t].core[1]} {STRUCT_NAME[t].core[0]})
            </span>
          </button>
        ))}
      </div>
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
            {HERO_LABEL[k]} <span className="text-[13px] opacity-75">({k === "sheep" ? "builds" : k === "orangutan" ? "supports" : k === "cheetah" ? "fast, fierce" : "hunts"})</span>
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
        {def.w} × {def.h} · {def.lanes.length === 1 ? "one main lane" : `${def.lanes.length} main lanes`} and {def.sides.length} side trails · {def.blurb}
      </p>
    </div>
  );
}

function LengthPick({ value, onChange }: { value: number; onChange: (m: number) => void }) {
  return (
    <div>
      <div className="label">Longest game</div>
      <div className="flex gap-2">
        {[15, 20, 30].map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)} className={`tile px-3 py-1 ${value === m ? "tile-locked" : "tile-dark"}`}>
            {m} min
          </button>
        ))}
      </div>
    </div>
  );
}

/** How it works: shown on the setup screen. */
function HowItWorks() {
  return (
    <div className="space-y-2 text-[15px] text-ink-dim">
      <p>
        <b className="text-ink">Keys:</b> WASD (or arrows; two at once go slantwise) to move · <b className="text-ink">tap or click</b> on an enemy, a wild animal (Old Tusk too) or their building to go for it: your hero walks over and keeps at it (red corners show what you&apos;re after) · I J K L: a sheep builds that way, a hunter goes for whatever&apos;s that way · <b className="text-ink">right hand</b>: a hunter&apos;s skills on U O Y H N M (T picks them as you level up; Space is the first too); a sheep picks what to build with U O Y H N M , . ; / (⬆ upgrade is N; tap twice at your own building to take it down, half back) and paints with 6 7 8 9 0 (🟥 🟦 🟩 🟨 🟪: tap one of your towers first, or stand by one; E repeats the last colour); a sheep&apos;s defences on Z X C V (👻 vanish, 👥 copies, 🐢 shell, 🌠 blink) · <b className="text-ink">an orangutan</b>: Z X C pick what I J K L do (🐒 steer its troop of monkeys 3 tiles that way from it each tap, 🌿 drop a free vine post, 🌴 make a money oasis), Space swings · <b className="text-ink">numbers</b>: 1 meat, 2 bomb, 3 fire jar, 4 stampede, 5 thunder drum · Q home · B shop · Tab who&apos;s who · F full screen · tap an item in your item bar to sell it, anywhere. <b className="text-ink">Phone:</b> hold the arrows to move; the buttons do the rest.
      </p>
      <p>
        <b className="text-ink">How it goes:</b> both sides have sheep and hunters. Each side&apos;s folds send a wave down the main lanes every half minute ({SIDE_NAME[SUN]}: {UNITS[WAVE[0].melee].emoji} rams, {UNITS[WAVE[0].ranged].emoji} slingers, {UNITS[WAVE[0].fast].emoji} sheepdogs, {UNITS[WAVE[0].spit].emoji} spitting llamas and {UNITS[WAVE[0].siege].emoji} bulls; {SIDE_NAME[MOON]}: {UNITS[WAVE[1].melee].emoji} cubs, {UNITS[WAVE[1].ranged].emoji} crows, {UNITS[WAVE[1].fast].emoji} bats, {UNITS[WAVE[1].spit].emoji} adders and {UNITS[WAVE[1].siege].emoji} boars), with squads down the side trails, and every fifth wave is a 🌊 great wave, twice the size. Towers get tougher the nearer they are to the base: each lane&apos;s outer tower falls first, then the middle and inner ones, then its fold; then the base towers, then the core, which shoots back. Buildings shrug off heroes who come without their fighters. Knock down the other side&apos;s core to win; if time runs out, whoever has more of their base standing wins.
      </p>
      <p>
        <b className="text-ink">New in this version:</b> 🛒 {WAVE_FIRST} seconds to shop before the first waves set out. Four in five fighters reaching a base go round to the core&apos;s flanks and back instead of coming at it head on, so guard it from every side. A base&apos;s towers hit more enemies at once the nearer the core: one at the outer towers, two in the middle, three at the inner ones, four by the core and five from the core itself. 🏠 Stay {COOPED_AFTER} seconds in your own base and you&apos;re cooped up: the fighters you knock out there earn you nothing, so go out and meet them. Tap or drag on the little map to look somewhere else; moving takes you back to your hero.
      </p>
      <p>
        <b className="text-ink">The wild:</b> camps of 🦊 foxes, 🦡 badgers and 🦌 stags off the lanes, and great beasts in their lairs (🦍 Silverback, 🦏 Ironhide, 🐊 Old Snapper) back every 2½ minutes after they fall; heroes and a sheep&apos;s towers go for them by themselves like any enemy, and once hurt they only mend when they&apos;ve been left alone a while (tap one, and your towers in reach shoot it too). Every 4 minutes or so 🦣 Old Tusk, a great mammoth, wakes in the middle of the map: {BOSS_NEAR_TROPHIES} 🏆 for each hero who helps bring it down. Paths cross the wild between the lanes: the wide ones for anyone, the one-tile ones for sheep only. Knock down one of their folds and your fighters grow stronger everywhere (a gold mark on them). <b className="text-ink">Castles</b> stand out on the map, flying a white flag: knock one down (a sheep&apos;s towers can too) and it&apos;s yours: it shoots for you, and nobody can attack it or take it back for 30 seconds (a golden ring and 🔒 show how long). A 🏰 knights&apos; keep sends knights down the nearest lane, a 🎯 archery range archers, a ⚒️ giants&apos; forge stone golems that wreck buildings; hold the ⛩️ shrine and all your heroes hit harder, heal faster and earn more. <b className="text-ink">Objectives</b> (on Rainbow Road, the Dragon&apos;s Lair, Spiral Peak, the Crystal Caverns and Drawbridge Lake): a 🔮 prism, 🐲 gong, 🔥 beacon, 💎 crystal heart or ⚙️ winch, taken the same way; while your side holds one, its gates (rainbow bridges, cooled lava, stairs down the mountain, tunnels, drawbridges; faint dots till then) are ground only your side can walk. <b className="text-ink">Hills</b>: lighter ground with dark cliff edges, climbed by the striped ramps (wolves hop straight down). From high ground you shoot further; shooting up a hill misses now and then.
      </p>
      <p>
        <b className="text-ink">Two kinds of money:</b> 🏆 trophies, for knocking out fighters, wild animals, heroes and buildings, buy items: six slots each, and above the everyday ones treasures, legends and, strongest of all, mythic items (tap an item in your item bar to sell it, anywhere). Every hero heals a little by itself, hunters more each level. 💰 Gold comes in by itself, from money farms, from gold lying about the map, and from knocking down the other side&apos;s money farms (50 for a clover farm, up to 520 for a crown mine) and buildings; it buys buildings, know-how, paint and powerups.
      </p>
      <p>
        <b className="text-ink">Sheep</b> flick pebbles at anything near and build: free hay fences and 🔱 shock posts (the other side passing between two of your posts gets a shock; {WALL_MAX} fences and posts at most, the oldest goes), money farms (🌱 clover, then ⬆ 💰 gold, 💎 gem, 🔮 crystal and 👑 crown mines; the further toward their base, the more they earn: five zones, ×1 at home, ×1.5, ×2.25, ×3.25 and ×5 by their base, shown on the map while you pick a farm; 📜 land deeds make room for more), and towers anywhere but in their fountain, right up to their core (🧊 frost towers slow, 🪨 catapults batter buildings, a top-level sling tower ⬆ into a 🧙 wizard tower; your towers shoot wild animals too). Sixteen towers at most (🏰 garrison know-how makes room for 4 more a level, up to 28); building another takes your oldest down, half its gold back. <b className="text-ink">Defences</b> (🏆 in the shop, used on Z X C V or tapped): 👻 ghost veil (vanish: nothing can see or hit you), 👥 mirror flock (copies of you run every way; whoever was after you may chase one), 🐢 tortoise shell (take far less damage for a few seconds) and 🌠 blink charm (jump straight the way you&apos;re facing). <b className="text-ink">Painting:</b> tap one of your towers (or stand by one), then a colour in the paint row or the keys 6 7 8 9 0: 🟥 harder, 🟦 further, 🟩 tougher, 🟨 faster, 🟪 slows and wrecks buildings. <b className="text-ink">Hunters</b> bite sheep 2½ times as hard (their skills, though, do less to sheep), level up (to {HUNTER_MAX_LEVEL}) as enemies fall near them, and put a point a level into skills: three tiers, from levels {TIER_LEVEL[1]}, {TIER_LEVEL[2]} and {TIER_LEVEL[3]}. Powerups (💣 bombs, 🏺 fire jars, 🐗 stampedes, 🥁 thunder drums) knock down many farms at once. Nobody, on either side, walks, charges or flies through fences, farms or buildings: leave your side a way round.
      </p>
    </div>
  );
}

/**
 * Flock & Fangs: Battle on screen: setting up (on your own or online with
 * friends), then the game: the map round your hero with a little map in a
 * corner, the numbers along the top, building or skills, powerups, and the
 * shop at home.
 */
export function BattleGame({
  tabs,
  opened,
  onDone,
  onBack,
  note,
  busy,
}: {
  tabs: ReactNode;
  /** Battle levels past the first that are open. */
  opened: number;
  /** The score, whether your side won, and the level played (null: free play or online). */
  onDone: (score: number, won: boolean, level: number | null) => void;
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
  const battle = useRef<Battle | null>(null);
  const ground = useRef<HTMLCanvasElement | null>(null);
  const mini = useRef<HTMLCanvasElement | null>(null);
  /** The little map's place on the canvas (pixels), and where a tap on it is looking (tiles), till the hero moves from where it stood. */
  const miniRef = useRef<{ x: number; y: number; w: number; h: number; scale: number } | null>(null);
  const lookRef = useRef<{ x: number; y: number; fromX: number; fromY: number; dead: boolean } | null>(null);
  const input = useRef<BattleInput>(noInput());
  const held = useRef<Dir[]>([]);
  const reported = useRef(false);
  const net = useRef<{ hosting: boolean; names: Record<string, string> } | null>(null);
  const narrow = useSyncExternalStore(subscribeNarrow, narrowNow, () => false);
  const coarse = useSyncExternalStore(subscribeCoarse, coarseNow, () => false);
  /** Room beside the map for the shop. */
  const wide = useSyncExternalStore(subscribeWide, wideNow, () => false);
  const [solo, setSolo] = useState<SoloSetup>({ team: SUN, kind: "sheep", map: "valley", sun: 5, moon: 5, sunPicks: [], moonPicks: [], minutes: 20 });
  const [mode, setMode] = useRemembered<"levels" | "alone" | "online">("battle", "levels", { read: oneOf(["levels", "alone", "online"]) });
  /** The Battle level being played (null: free play or online). */
  const [level, setLevel] = useState<number | null>(null);
  const levelRef = useRef<number | null>(null);
  const [opts, setOpts] = useState<BattleOptions | null>(null);
  const [round, setRound] = useState(0);
  const [hud, setHud] = useState<Hud | null>(null);
  const [build, setBuild] = useState<BuildChoice>("hay");
  const [paint, setPaint] = useState<PaintId>("red");
  /** The tower of yours you tapped, to paint (-1: none). */
  const paintPickRef = useRef(-1);
  /** The item picked in the item bar, to sell. */
  const [sellPick, setSellPick] = useState<ItemId | null>(null);
  // Only read once a game starts (in the browser), so the first guess never shows.
  const [sound, setSound] = useState(() => typeof window === "undefined" || soundOn());
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [full, setFull] = useState(false);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const [online, setOnline] = useState<{ hosting: boolean; names: Record<string, string> } | null>(null);
  /** The shop: null opens by itself at home; true or false once you've chosen. */
  const [shopPick, setShopPick] = useState<boolean | null>(null);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [scores, setScores] = useState(false);

  const begin = (o: BattleOptions, netInfo: { hosting: boolean; names: Record<string, string> } | null = null, seed?: number, lvl: number | null = null) => {
    setLevel(lvl);
    levelRef.current = lvl;
    const b = createBattle(o, seeded(seed ?? freshSeed()));
    battle.current = b;
    net.current = netInfo;
    ground.current = drawBattleGround(b);
    mini.current = drawMiniGround(b);
    const mine = o.heroes.find((x) => x.pilot === (netInfo ? userId : "me"));
    const firstBuild = mine?.kind === "orangutan" ? "troop" : build === "troop" || build === "vine" || build === "oasis" ? "hay" : build;
    setBuild(firstBuild);
    input.current = noInput(firstBuild);
    held.current = [];
    reported.current = false;
    setOnline(netInfo);
    setOpts(o);
    setSpeed(1);
    setPaused(false);
    setShopPick(null);
    setSkillsOpen(false);
    setScores(false);
    paintPickRef.current = -1;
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

  const room = useGameRoom<BattleSetup, BattleRole, RoomBattle, BattleSnapshot, BattleInput, BattleRemoteInput>(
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
    sendInput({ id: userId, move: i.move, act: i.act, build: i.build, ability: i.ability, recall: i.recall, buy: i.buy, use: i.use, learn: i.learn, sell: i.sell, tint: i.tint, tintAt: i.tintAt, target: i.target });
    i.act = null;
    i.ability = 0;
    i.recall = false;
    i.buy = null;
    i.use = null;
    i.learn = null;
    i.sell = null;
    i.tint = null;
    i.tintAt = -1;
    i.target = -1;
  }, [sendInput, userId]);

  const moveFromHeld = () => {
    const h = held.current;
    const dx = (h.includes("right") ? 1 : 0) - (h.includes("left") ? 1 : 0);
    const dy = (h.includes("down") ? 1 : 0) - (h.includes("up") ? 1 : 0);
    input.current.move = dx || dy ? [dx, dy] : null;
    pushInput();
  };

  const pickBuild = (id: BuildChoice) => {
    setBuild(id);
    input.current.build = id;
    pushInput();
  };
  /** 🎨: paint the tower you tapped (or the nearest of yours) this colour (and remember it for E). */
  const paintNow = (p: PaintId) => {
    setPaint(p);
    press({ tint: p, tintAt: paintPickRef.current });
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

  const latest = useRef({ onDone, toggleFull, leaveFull, sheep: true, ape: false, shop: false, skills: false, paint: "red" as PaintId });
  useEffect(() => {
    latest.current = { onDone, toggleFull, leaveFull, sheep: hud?.kind === "sheep", ape: hud?.kind === "orangutan", shop: Boolean(hud && (shopPick ?? hud.home)), skills: skillsOpen, paint };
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
    /** What's been heard already (each sound once). */
    const heard = new WeakSet<object>();
    const heardEvents = new Set<string>();
    let was: { id: number; level: number; built: number; bought: number; dead: boolean } | null = null;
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
          sendInput({ id: userId, move: i.move, act: null, build: i.build, ability: 0, recall: false, buy: null, use: null, learn: null, sell: null, tint: null, tintAt: -1, target: -1 });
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
      else if (camTarget.x === 0 && camTarget.y === 0) camTarget = { x: b.fountains[mine.team as Team].x, y: b.fountains[mine.team as Team].y };
      // Looking somewhere else (a tap on the little map): till your hero moves (or falls, or comes back).
      const look = lookRef.current;
      if (look) {
        if (mine && (mine.x !== look.fromX || mine.y !== look.fromY || mine.dead !== look.dead)) lookRef.current = null;
        else camTarget = { x: look.x, y: look.y };
      }
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      const cam = { x: Math.max(0, Math.min(b.w * T - cw, camTarget.x * T - cw / 2)), y: Math.max(0, Math.min(b.h * T - ch, camTarget.y * T - ch / 2)) };
      camRef.current = cam;
      drawBattle(ctx, b, g, cam, { me: meNow, build: input.current.build, keys: !coarse, paintPick: paintPickRef.current });
      // Sounds: for what happens to you, and what happens near you.
      if (mine) {
        const h = mine.hero;
        const near = (x: number, y: number, r: number) => Math.hypot(x - mine.x, y - mine.y) <= r;
        for (const sh of b.shots) {
          if (heard.has(sh)) continue;
          heard.add(sh);
          if (sh.kind === "trophy" && sh.who === mine.id) playSound("trophy");
          else if (sh.kind === "gold" && near(sh.x0, sh.y0, 10)) playSound("coin");
          else if (sh.kind === "boom" && near(sh.x0, sh.y0, 22)) playSound("boom");
          else if (sh.kind === "shock" && near(sh.x0, sh.y0, 16)) playSound("zap");
          else if (sh.kind === "magic" && near(sh.x0, sh.y0, 12)) playSound("magic");
        }
        const bought = Object.values(h.items).reduce((n: number, v) => n + (v ?? 0), 0) + Object.values(h.tech).reduce((n: number, v) => n + (v ?? 0), 0) + Object.values(h.pouch).reduce((n: number, v) => n + (v ?? 0), 0);
        if (was && was.id === mine.id) {
          if (h.level > was.level) playSound("level");
          if (h.built > was.built) playSound("build");
          if (bought > was.bought) playSound("buy");
          if (mine.dead && !was.dead) playSound("down");
        }
        was = { id: mine.id, level: h.level, built: h.built, bought, dead: mine.dead };
        for (const e of b.events) {
          const key = `${e.t}:${e.text}`;
          if (heardEvents.has(key)) continue;
          heardEvents.add(key);
          if (e.to && e.to !== meNow) continue;
          if (/great wave/i.test(e.text)) playSound("horn");
          else if (/Old Tusk the mammoth has woken/.test(e.text)) playSound("roar");
          else if (/brought down Old Tusk| lost a /.test(e.text)) playSound("crash");
        }
      }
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
      const miniAt = { x: corner.right ? cw - b.w * scale - 4 : 4, y: corner.bottom ? ch - b.h * scale - 4 : 4, scale };
      miniRef.current = { ...miniAt, w: b.w * scale, h: b.h * scale };
      drawMiniMap(ctx, b, m, cam, miniAt, meNow, input.current.build !== "upgrade" && input.current.build !== "troop" && BUILDS[input.current.build].role === "money");
      if (lookRef.current) {
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        const text = "👁 Looking about: move to go back";
        const w = ctx.measureText(text).width + 12;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(cw / 2 - w / 2, ch - 30, w, 22);
        ctx.fillStyle = "#fff";
        ctx.fillText(text, cw / 2, ch - 14);
        ctx.textAlign = "start";
      }
      if (now - lastHud > 150 || b.over) {
        lastHud = now;
        setHud(hudOf(b, meNow, paintPickRef.current));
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
          playSound(u && b.winner === u.team ? "win" : "lose");
          latest.current.onDone(battleScore(b, meNow), Boolean(u && b.winner === u.team), nt ? null : levelRef.current);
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
        if (latest.current.skills) setSkillsOpen(false);
        else if (latest.current.shop) setShopPick(false);
        else if (full) latest.current.leaveFull();
        return;
      }
      if (!playing) return;
      const sheep = latest.current.sheep;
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
      } else if (sheep && NUMBER_PAINT[key]) {
        e.preventDefault();
        if (!e.repeat) paintNow(NUMBER_PAINT[key]);
      } else if (NUMBER_POWER[key]) {
        // Numbers: meat and powerups.
        e.preventDefault();
        if (!e.repeat) press({ use: NUMBER_POWER[key] });
      } else if (RIGHT_KEYS.includes(key)) {
        // Right-hand letters: a hunter's skills, a sheep's building choice.
        e.preventDefault();
        if (e.repeat) return;
        const n = RIGHT_KEYS.indexOf(key);
        if (sheep) {
          if (n < BUILD_CHOICES.length) pickBuild(BUILD_CHOICES[n]);
        } else if (n < SLOTS) press({ ability: n + 1 });
      } else if (latest.current.ape && ["z", "x", "c"].includes(key)) {
        // Z X C: an orangutan's choice for I J K L (steer its troop, drop a vine post, make a money oasis).
        e.preventDefault();
        if (!e.repeat) pickBuild(APE_CHOICES[["z", "x", "c"].indexOf(key)]);
      } else if (sheep && DEFENCE_KEYS.includes(key)) {
        // Z X C V: a sheep's defences (ghost veil, mirror flock, tortoise shell, blink charm).
        e.preventDefault();
        if (!e.repeat) press({ ability: 2 + DEFENCE_KEYS.indexOf(key) });
      } else if (key === " ") {
        e.preventDefault();
        if (!e.repeat) press({ ability: latest.current.ape ? SWING_SLOT : 1 });
      } else if (key === "e" && !sheep) {
        e.preventDefault();
        if (!e.repeat) press({ ability: 2 });
      } else if (key === "e" && sheep) {
        // 🎨: paint the tower beside you your last colour.
        e.preventDefault();
        if (!e.repeat) paintNow(latest.current.paint);
      } else if (key === "r") {
        e.preventDefault();
        if (!e.repeat) press({ use: "meat" });
      } else if (key === "t" && !sheep) {
        e.preventDefault();
        setSkillsOpen((v) => !v);
        setShopPick(false);
      } else if (key === "q") {
        e.preventDefault();
        press({ recall: true });
      } else if (key === "b") {
        e.preventDefault();
        setShopPick(!latest.current.shop);
        setSkillsOpen(false);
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

  /** What's under a tap or click on the map (an enemy, a wild animal or the other side's building), or -1. */
  const camRef = useRef({ x: 0, y: 0 });
  /** A tap or drag on the little map: look there. Says whether it was on it. */
  const lookAt = (clientX: number, clientY: number): boolean => {
    const b = battle.current;
    const el = canvas.current;
    const mm = miniRef.current;
    if (!b || !el || !mm) return false;
    const r = el.getBoundingClientRect();
    const scale = Math.min(r.width / el.width, r.height / el.height);
    const px = (clientX - r.left - (r.width - el.width * scale) / 2) / scale;
    const py = (clientY - r.top - (r.height - el.height * scale) / 2) / scale;
    if (px < mm.x - 2 || py < mm.y - 2 || px > mm.x + mm.w + 2 || py > mm.y + mm.h + 2) return false;
    const me = heroOf(b, net.current ? userId : "me");
    lookRef.current = { x: Math.max(0, Math.min(b.w, (px - mm.x) / mm.scale)), y: Math.max(0, Math.min(b.h, (py - mm.y) / mm.scale)), fromX: me?.x ?? 0, fromY: me?.y ?? 0, dead: me?.dead ?? false };
    return true;
  };
  const lookDrag = useRef(false);
  const targetAt = (clientX: number, clientY: number): number => {
    const b = battle.current;
    const el = canvas.current;
    if (!b || !el) return -1;
    const me = heroOf(b, net.current ? userId : "me");
    if (!me) return -1;
    const r = el.getBoundingClientRect();
    // The picture keeps its shape inside the element (full screen letterboxes it).
    const scale = Math.min(r.width / el.width, r.height / el.height);
    const ox = (r.width - el.width * scale) / 2;
    const oy = (r.height - el.height * scale) / 2;
    const wx = (camRef.current.x + (clientX - r.left - ox) / scale) / T;
    const wy = (camRef.current.y + (clientY - r.top - oy) / scale) / T;
    let best = -1;
    let bd = 1.2;
    for (const u of b.units) {
      if (u.dead || u.team === me.team) continue;
      const d = Math.hypot(wx - (u.x + u.size / 2), wy - (u.y + u.size / 2)) - u.size / 2;
      if (d < bd) {
        bd = d;
        best = u.id;
      }
    }
    if (best >= 0) return best;
    const k = Math.floor(wy) * b.w + Math.floor(wx);
    const s = b.buildings.get(b.bAt[k] ?? -1);
    // One of your own towers: picked for painting (tap it again to let go).
    if (s && !s.dead && s.owner === me.id && BUILDS[s.kind as keyof typeof BUILDS]?.role === "tower") {
      paintPickRef.current = paintPickRef.current === s.id ? -1 : s.id;
      return -1;
    }
    return s && !s.dead && s.team !== me.team ? s.id : -1;
  };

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
    const mySide = mode === "alone" ? solo.team : roleIn(room.role).team;
    const myKind = mode === "alone" ? solo.kind : roleIn(room.role).kind;
    return (
      <div className="space-y-3">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <div className="slot space-y-3 p-3">
          <p className="font-display text-[12px] text-ink">🐑 Flock & Fangs 🐺</p>
          {tabs}
          <p className="text-[16px] text-ink-dim">
            ⚔️ <b className="text-ink">Battle:</b> two bases, {SIDE_EMOJI[SUN]} {SIDE_NAME[SUN]} against {SIDE_EMOJI[MOON]} {SIDE_NAME[MOON]}, each with sheep that build and hunters (wolves, bears and dragons) that fight, up to {SIDE_MAX} heroes a side. Waves of fighters march down the lanes and side trails, past towers that get tougher near each base. Knock down the other side&apos;s core: the {STRUCT_NAME[SUN].core[1]} {STRUCT_NAME[SUN].core[0]} or the {STRUCT_NAME[MOON].core[1]} {STRUCT_NAME[MOON].core[0]}.
          </p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Who with">
            {(
              [
                ["levels", "🏆 Levels"],
                ["alone", "🎲 Free play"],
                ["online", "🌐 With friends"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => setMode(id)} className={`tile px-3 py-2 ${mode === id ? "tile-locked" : "tile-dark"}`}>
                {label}
              </button>
            ))}
          </div>
          {mode === "levels" ? (
            <>
              <p className="text-[15px] text-ink-dim">
                Play for {SIDE_EMOJI[SUN]} {SIDE_NAME[SUN]}, with the computer&apos;s heroes beside you and against you. Each level is harder than the last: more heroes against you and fewer with you, and the later ones on maps with objectives to take that change the map for your side. Win one to open the next.
              </p>
              <HeroChoice value={solo.kind} onChange={(kind) => setSolo((s) => ({ ...s, kind }))} />
              <ul className="grid gap-2" aria-label="Battle levels">
                {BATTLE_LEVELS.map((l, i) => {
                  const locked = i > opened;
                  const m = BATTLE_MAPS[l.map];
                  return (
                    <li key={i}>
                      <button type="button" disabled={locked} onClick={() => begin(levelOptions(i, solo.kind, myName), null, undefined, i)} className={`slot flex w-full items-center gap-3 px-3 py-2 text-left ${locked ? "opacity-55" : "hover:bg-panel-3"}`}>
                        <span className="text-[28px]" aria-hidden="true">
                          {locked ? "🔒" : m.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-ink">
                            {i + 1}. {l.name}
                          </span>
                          <span className="block text-[14px] text-ink-dim">
                            {SIDE_EMOJI[SUN]} {l.friends} (you and {l.friends - 1}) against {SIDE_EMOJI[MOON]} {l.foes} · {m.name}
                            {m.switches?.length ? ` · ${m.switches.map((sw) => CASTLES[sw.kind].emoji).join("")} objective` : ""} · up to {l.minutes} min
                          </span>
                          <span className="block text-[14px] text-ink-faint">{locked ? `Win ${BATTLE_LEVELS[i - 1].name} to open it.` : l.blurb}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : mode === "alone" ? (
            <>
              <SideChoice value={solo.team} onChange={(team) => setSolo((s) => ({ ...s, team }))} />
              <HeroChoice value={solo.kind} onChange={(kind) => setSolo((s) => ({ ...s, kind }))} />
              <MapPick value={solo.map} onChange={(map) => setSolo((s) => ({ ...s, map }))} />
              <div className="space-y-2">
                <div className="label">Heroes a side</div>
                <Counter label={`${SIDE_EMOJI[SUN]} ${SIDE_NAME[SUN]}`} value={solo.sun} min={1} max={SIDE_MAX} onChange={(sun) => setSolo((s) => ({ ...s, sun }))} />
                <SidePicks team={SUN} count={solo.sun - (solo.team === SUN ? 1 : 0)} picks={solo.sunPicks} onChange={(sunPicks) => setSolo((s) => ({ ...s, sunPicks }))} />
                <Counter label={`${SIDE_EMOJI[MOON]} ${SIDE_NAME[MOON]}`} value={solo.moon} min={1} max={SIDE_MAX} onChange={(moon) => setSolo((s) => ({ ...s, moon }))} />
                <SidePicks team={MOON} count={solo.moon - (solo.team === MOON ? 1 : 0)} picks={solo.moonPicks} onChange={(moonPicks) => setSolo((s) => ({ ...s, moonPicks }))} />
                <p className="text-[14px] text-ink-faint">The computer plays everyone else ({solo.sun + solo.moon - 1} more heroes): pick what each is, or leave it 🎲 to the computer (about two sheep to every three hunters). With fewer heroes on your side, your score counts for more.</p>
              </div>
              <LengthPick value={solo.minutes} onChange={(minutes) => setSolo((s) => ({ ...s, minutes }))} />
              <Button variant="join" onClick={() => begin(soloOptions(solo, myName))}>
                Start
              </Button>
            </>
          ) : (
            <BattleLobby room={room} myId={userId} />
          )}
          <HowItWorks />
          <ShopList kind={myKind} team={mySide} />
        </div>
      </div>
    );
  }

  // --- Playing ------------------------------------------------------------------------------------
  const sheep = hud.kind === "sheep";
  const hosting = online?.hosting === true;
  const guest = online !== null && !hosting;
  const shopOpen = !skillsOpen && (shopPick ?? (hud.home && !hud.dead));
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
  const openShop = (v: boolean) => {
    setShopPick(v);
    if (v) setSkillsOpen(false);
  };
  const openSkills = (v: boolean) => {
    setSkillsOpen(v);
    if (v) setShopPick(false);
  };
  const moveButton = (key: string, emoji: string, name: string, wait: number, blurb: string, ability: number, keyLabel: string) => (
    <button
      key={key}
      type="button"
      disabled={hud.dead}
      onPointerDown={(e) => {
        e.preventDefault();
        press({ ability });
      }}
      title={`${name} (${keyLabel}): ${blurb}`}
      className={`tile tile-dark relative h-11 min-w-11 touch-none px-2 text-[15px] ${wait > 0 ? "opacity-55" : ""}`}
    >
      {emoji}
      <span className="ml-1 hidden text-[12px] lg:inline">{name}</span>
      {!coarse && <span className="absolute bottom-0 left-0.5 text-[10px] text-ink-faint">{keyLabel}</span>}
      {wait > 0 && <span className="absolute -top-1 -right-1 rounded bg-black/70 px-1 text-[11px] text-white">{wait}</span>}
    </button>
  );
  const skillButtons = sheep
    ? [
        moveButton("scatter", SCATTER.emoji, SCATTER.name, hud.scatter, SCATTER.blurb, 1, "Space"),
        ...hud.defences.map((d) => moveButton(d.id, ITEMS[d.id].emoji, ITEMS[d.id].name, d.wait, ITEMS[d.id].levels[(hud.items[d.id] ?? 1) - 1], 2 + DEFENCES.indexOf(d.id), DEFENCE_KEY[d.id].toUpperCase())),
      ]
    : [
        ...(hud.ape ? [moveButton("swing", SWING.emoji, SWING.name, hud.scatter, SWING.blurb, SWING_SLOT, "Space")] : []),
        ...hud.slots.map((s, i) => moveButton(s.id, SKILLS[s.id].emoji, SKILLS[s.id].name, s.wait, SKILLS[s.id].blurb, i + 1, RIGHT_KEYS[i].toUpperCase())),
      ];
  const powerButtons = POWERUP_IDS.filter((id) => (hud.pouch[id] ?? 0) > 0 && (!sheep || !POWERUPS[id].hunters)).map((id) => (
    <button
      key={id}
      type="button"
      disabled={hud.dead}
      onPointerDown={(e) => {
        e.preventDefault();
        press({ use: id });
      }}
      title={`${POWERUPS[id].name} (${POWER_KEY[id]}): ${POWERUPS[id].blurb}`}
      className="tile tile-dark relative h-11 min-w-11 touch-none px-2 text-[15px]"
    >
      {POWERUPS[id].emoji}
      <span className="absolute -top-1 -right-1 rounded bg-black/70 px-1 text-[11px] text-white">{hud.pouch[id]}</span>
      {!coarse && <span className="absolute bottom-0 left-0.5 text-[10px] text-ink-faint">{POWER_KEY[id]}</span>}
    </button>
  ));
  const moveButtons = (
    <div className={`flex flex-wrap items-center gap-1 ${full ? "pointer-events-auto" : ""}`}>
      {skillButtons}
      {!sheep && hud.slots.length === 0 && <span className="px-1 text-[13px] text-ink-dim">No skills yet: pick one ⭐</span>}
      {powerButtons.length > 0 && <span className="mx-0.5 h-8 w-px bg-black/40" aria-hidden="true" />}
      {powerButtons}
      <button type="button" disabled={hud.dead || hud.home} onPointerDown={(e) => (e.preventDefault(), press({ recall: true }))} title="Go home (Q): 3 seconds, keep still" className={`tile tile-dark h-11 touch-none px-2 text-[15px] ${hud.recalling ? "tile-locked" : ""}`}>
        🏠<span className="ml-1 hidden text-[12px] sm:inline">{hud.recalling ? "Going…" : "Home"}</span>
      </button>
      <button type="button" onClick={() => openShop(!shopOpen)} aria-pressed={shopOpen} title="The shop (B): at home" className={`tile h-11 px-2 text-[15px] ${shopOpen ? "tile-locked" : "tile-dark"}`}>
        🛒<span className="ml-1 hidden text-[12px] sm:inline">Shop</span>
      </button>
      {!sheep && (
        <button type="button" onClick={() => openSkills(!skillsOpen)} aria-pressed={skillsOpen} title="Skills (T)" className={`tile relative h-11 px-2 text-[15px] ${skillsOpen ? "tile-locked" : "tile-dark"}`}>
          ⭐<span className="ml-1 hidden text-[12px] sm:inline">Skills</span>
          {hud.points > 0 && <span className="absolute -top-1 -right-1 rounded bg-[#e2533c] px-1 text-[11px] text-white">+{hud.points}</span>}
        </button>
      )}
      <button type="button" onClick={() => setScores((v) => !v)} aria-pressed={scores} title="Who's who (Tab)" className={`tile h-11 px-2 text-[15px] ${scores ? "tile-locked" : "tile-dark"}`}>
        👥
      </button>
    </div>
  );

  const buildLabel = build === "upgrade" ? "⬆ Upgrade" : build === "troop" ? "Steer 🐒" : `${hud.ape ? "Drop" : "Build"} ${BUILDS[build].emoji}`;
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
        {!full && <span className="text-[13px] text-ink-dim">{sheep ? buildLabel : "Go for"}</span>}
        <div className="grid grid-cols-3 gap-1" aria-label={sheep ? buildLabel : "Go for"}>
          {PAD4.map((d, i) =>
            d ? (
              <button
                key={i}
                type="button"
                aria-label={`${sheep ? buildLabel : "Go for"} ${d}`}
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

  // A hunter with a point to spend: the skills it can take, one tap each.
  const canLearn = sheep ? [] : skillsFor(hud.kind).filter((id) => hud.learn[id] === null);
  const learnStrip = canLearn.length > 0 && !skillsOpen && (
    <div className="flex shrink-0 items-center gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" aria-label="Learn a skill">
      <span className="shrink-0 text-[13px] text-[#ffd23f]">
        ⭐ {hud.points} point{hud.points === 1 ? "" : "s"}:
      </span>
      {canLearn.map((id) => (
        <button key={id} type="button" onClick={() => press({ learn: id })} title={SKILLS[id].blurb} className="tile tile-dark shrink-0 px-2 py-1 text-[14px]">
          {SKILLS[id].emoji} {SKILLS[id].name}
          {hud.skills[id] ? ` ${hud.skills[id]! + 1}` : ""} <span className="text-ink-faint">+</span>
        </button>
      ))}
    </div>
  );

  const won = hud.winner !== null && hud.winner === hud.team;
  const endTitle = hud.winner === null ? (online && hud.t < (opts.minutes ?? 20) * 60 - 1 ? "The game's over." : "A draw!") : won ? `${SIDE_EMOJI[hud.team]} ${SIDE_NAME[hud.team]} wins!` : `${SIDE_EMOJI[otherSide(hud.team)]} ${SIDE_NAME[otherSide(hud.team)]} wins.`;
  const panel = shopOpen ? (
    <Shop hud={hud} onBuy={(id) => press({ buy: id })} onSell={(id) => press({ sell: id })} onClose={() => openShop(false)} />
  ) : skillsOpen ? (
    <SkillTree hud={hud} onLearn={(id) => press({ learn: id })} onClose={() => openSkills(false)} />
  ) : null;

  return (
    <div ref={top} className={full ? "fixed inset-0 z-[100] flex flex-col gap-1 overflow-hidden bg-panel" : "scroll-mt-24 space-y-2"} style={fullStyle}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink">
        {!full && (
          <Button size="sm" variant="dark" icon="left" onClick={onBack}>
            Training
          </Button>
        )}
        <span className="text-ink-dim" title={level !== null ? `Level ${level + 1}: ${BATTLE_LEVELS[level].name}` : BATTLE_MAPS[hud.map].name}>
          {BATTLE_MAPS[hud.map].emoji}
          {level !== null && ` ${level + 1}`}
          <span className="hidden sm:inline"> {level !== null ? BATTLE_LEVELS[level].name : BATTLE_MAPS[hud.map].name}</span>
        </span>
        {online && <span title="Playing online">🌐</span>}
        <span>⏱ {clock(hud.left)}</span>
        <span title={`Heroes caught: ${SIDE_NAME[SUN]} against ${SIDE_NAME[MOON]}`}>
          <span style={{ color: TEAM_COLOUR[SUN] }}>
            {SIDE_EMOJI[SUN]} {hud.kills[0]}
          </span>{" "}
          –{" "}
          <span style={{ color: TEAM_COLOUR[MOON] }}>
            {hud.kills[1]} {SIDE_EMOJI[MOON]}
          </span>
        </span>
        <span className="hidden sm:inline" title={`Base buildings standing: ${SIDE_NAME[SUN]}'s, ${SIDE_NAME[MOON]}'s`}>
          🏰 {hud.standing[0]}/{hud.standing[1]}
        </span>
        <span title="Gold: buildings, know-how and powerups">💰 {hud.gold}</span>
        <span title="Trophies: items">🏆 {hud.trophies}</span>
        {!sheep && (
          <span title={`Level ${hud.level}: ${hud.level < HUNTER_MAX_LEVEL ? `${hud.xp}/${hud.xpNext} to the next` : "the top"}`}>
            ⭐ {hud.level}
            {hud.level < HUNTER_MAX_LEVEL && (
              <span className="ml-1 inline-block h-1.5 w-10 bg-[#333] align-middle">
                <span className="block h-full bg-[#ffd23f]" style={{ width: `${(hud.xp / hud.xpNext) * 100}%` }} />
              </span>
            )}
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
          <Button
            size="sm"
            variant="dark"
            onClick={() => {
              setSoundOn(!sound);
              setSound(!sound);
              if (!sound) playSound("trophy");
            }}
            aria-pressed={sound}
            aria-label={sound ? "Sound off" : "Sound on"}
            title={sound ? "Sound off" : "Sound on"}
          >
            {sound ? "🔊" : "🔇"}
          </Button>
          {!online && !hud.over && (
            <Button size="sm" variant="dark" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Carry on" : "Pause"}>
              {paused ? "▶" : "❚❚"}
            </Button>
          )}
          {!hud.over && !guest && (
            <Button size="sm" variant="dark" onClick={() => (hosting ? room.start() : begin(opts, null, undefined, level))} aria-label="Restart" title="Start this game again">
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
        {hud.hidden > 0 && (
          <span className="text-[#bfe6ff]" title="Ghost veil: nothing can see or hit you (and you don't attack)">
            👻 hidden {hud.hidden}s
          </span>
        )}
        <span className="inline-flex items-center gap-1 text-ink-dim" aria-label="Your items: tap one to sell it">
          <span style={{ color: TEAM_COLOUR[hud.team] }}>{SIDE_EMOJI[hud.team]}</span> {UNITS[hud.kind].emoji}
          {Array.from({ length: ITEM_SLOTS }, (_, n) => {
            const id = ITEM_IDS.filter((i) => hud.items[i])[n];
            if (!id)
              return (
                <span key={`empty${n}`} className="inline-block h-7 w-7 border border-dashed border-ink-faint/40" title="An empty item slot: buy something at home (B)" />
              );
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSellPick(sellPick === id ? null : id)}
                aria-pressed={sellPick === id}
                title={`${ITEMS[id].name} ${hud.items[id]}/${ITEMS[id].costs.length}: tap to sell it`}
                className={`relative h-7 w-7 text-[15px] leading-none ${sellPick === id ? "bg-[#7a2a1a]/40 outline outline-2 outline-[#e2533c]" : "bg-black/10"}`}
              >
                {ITEMS[id].emoji}
                {hud.items[id]! > 1 && <span className="absolute right-0 bottom-0 text-[9px] text-ink">{hud.items[id]}</span>}
              </button>
            );
          })}
          {sellPick && hud.items[sellPick] ? (
            <Button
              size="sm"
              variant="dark"
              onClick={() => {
                press({ sell: sellPick });
                setSellPick(null);
              }}
            >
              Sell {ITEMS[sellPick].emoji} for {hud.sell[sellPick] ?? 0}🏆
            </Button>
          ) : null}
        </span>
        {sheep && (
          <span className="text-ink-faint" title="Your fences, money farms and towers up (and the most you can have)">
            🌾 {hud.built.wall}/{WALL_MAX} · 🌱 {hud.built.money}/{hud.moneyMax} · 🏹 {hud.built.tower}/{hud.towerMax} ·{" "}
            <span className="text-[#c9a227]" title="Money farms earn more the further toward their base: five zones">
              zone {hud.zone + 1}/{FARM_ZONES.length} ({FARM_ZONE_NAMES[hud.zone]}) ×{FARM_ZONES[hud.zone]}
            </span>
          </span>
        )}
        <span className="ml-auto hidden text-ink-faint sm:inline">Next wave {hud.nextWave}s</span>
      </div>
      {hud.shopping && (
        <div className="shrink-0 border-2 border-black bg-[#ffd23f] px-2 py-0.5 text-center text-[15px]" style={{ color: "#1a1206" }}>
          🛒 Shopping time: the first waves set out in {hud.nextWave}s. Buy now (B) at your fountain.
        </div>
      )}
      {hud.cooped && (
        <div className="shrink-0 border-2 border-black bg-[#f0c0a0] px-2 py-0.5 text-center text-[14px]" style={{ color: "#1a1206" }} title={`After ${COOPED_AFTER} seconds in your own base, the fighters you knock out there earn you nothing`}>
          🏠 Cooped up at home: fighters you knock out here earn you nothing. Go out and meet them!
        </div>
      )}

      {hud.ape && (
        <div className="flex shrink-0 flex-wrap items-center gap-1 pb-1" role="radiogroup" aria-label="What I J K L do">
          {APE_CHOICES.map((id, i) => {
            const label =
              id === "troop" ? `🐒 Troop (${hud.ape!.monkeys}/${TROOP.cap})` : id === "vine" ? `🌿 Vine post free (${hud.ape!.vines}/${WALL_MAX})` : `🌴 Money oasis ${BUILDS.oasis.cost}💰 (${hud.ape!.oases}/2)`;
            const title = id === "troop" ? `I J K L steer your troop ${TROOP.step} tiles that way from you each tap (up to ${TROOP.max}); they fight whatever they meet and go round and round where they gather.` : BUILDS[id].blurb;
            return (
              <button key={id} type="button" role="radio" aria-checked={build === id} onClick={() => pickBuild(id)} title={title} className={`tile shrink-0 px-2 py-1 text-[14px] ${build === id ? "tile-locked" : "tile-dark"}`}>
                {!coarse && <span className="hidden text-ink-faint sm:inline">{["Z", "X", "C"][i]} </span>}
                {label}
              </button>
            );
          })}
          <span className="text-[13px] text-ink-dim">
            {build === "troop" ? `Troop ${Math.round(Math.hypot(hud.ape.troop.x, hud.ape.troop.y))} tiles off` : ""}
          </span>
        </div>
      )}
      {sheep && (
        <div className="flex shrink-0 gap-1 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0" role="radiogroup" aria-label="What to build">
          {BUILD_CHOICES.map((id, i) => {
            const keyTag = !coarse && <span className="hidden text-ink-faint sm:inline">{CHOICE_KEY(i)} </span>;
            if (id === "upgrade")
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={build === id}
                  onClick={() => pickBuild(id)}
                  title="Upgrade what's beside you: a fence into stone (with Masonry), a money farm into a deeper mine (with Mining), a tower up a level (three levels; then a top sling tower into a wizard tower, with Wizardry)"
                  className={`tile shrink-0 px-2 py-1 text-[14px] ${build === id ? "tile-locked" : "tile-dark"}`}
                >
                  {keyTag}⬆ Upgrade
                </button>
              );
            const def = BUILDS[id];
            const locked = Boolean(def.needs && !hud.tech[def.needs]);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={build === id}
                onClick={() => pickBuild(id)}
                title={locked ? `Learn ${TECH[def.needs!].emoji} ${TECH[def.needs!].name} first (in the shop)` : def.blurb}
                className={`tile shrink-0 px-2 py-1 text-[14px] ${build === id ? "tile-locked" : "tile-dark"} ${locked || hud.gold < def.cost ? "opacity-50" : ""}`}
              >
                {keyTag}
                {def.emoji} {def.name.replace(" tower", "").replace(" farm", "").replace(" fence", "").replace(" wall", "").replace(" post", "")} {def.cost ? `${def.cost}💰` : "free"}
                {locked ? " 🔒" : ""}
              </button>
            );
          })}
        </div>
      )}
      {sheep && (
        <div className="flex shrink-0 items-center gap-1 overflow-x-auto pb-1 text-[13px] sm:flex-wrap sm:pb-0" aria-label="Paint a tower">
          <span className={`shrink-0 ${hud.paintable ? "text-ink" : "text-ink-faint"}`}>
            {hud.paintable ? (hud.paintable.picked ? "🎨 Paint the tower you tapped:" : "🎨 Paint the tower by you:") : "🎨 Tap one of your towers (or stand by one), then a colour:"}
          </span>
          {PAINT_IDS.map((p) => {
            const def = PAINTS[p];
            const can = Boolean(hud.paintable) && hud.paintable!.paint !== p && hud.gold >= def.cost;
            return (
              <button
                key={p}
                type="button"
                onClick={() => paintNow(p)}
                aria-pressed={hud.paintable?.paint === p}
                title={`${def.name} (${def.cost} gold): ${def.blurb}`}
                className={`tile shrink-0 px-1.5 py-0.5 ${hud.paintable?.paint === p ? "tile-locked" : "tile-dark"} ${can ? "" : "opacity-45"}`}
              >
                {!coarse && <span className="text-ink-faint">{PAINT_KEY[p]} </span>}
                {def.emoji} <span className="hidden sm:inline">{def.blurb.replace(/\.$/, "").toLowerCase()}</span> {def.cost}💰
              </button>
            );
          })}
          {!coarse && <span className="shrink-0 text-ink-faint">(keys 6–0; E: {PAINTS[paint].name.toLowerCase()} again)</span>}
        </div>
      )}
      {learnStrip}

      {events}
      <div className={full ? "contents" : "flex items-start justify-center gap-2"}>
        <div ref={stageRef} className={full ? "relative min-h-0 flex-1 bg-black" : "relative w-full min-w-0"} style={full ? undefined : { maxWidth: narrow ? 480 : 960 }}>
          <canvas
            ref={canvas}
            width={tilesW * T}
            height={tilesH * T}
            className={full ? "absolute inset-0 block h-full w-full touch-none object-contain" : "block w-full touch-none border-4 border-black bg-[#4f7a38]"}
            style={{ imageRendering: "pixelated" }}
            onPointerDown={(e) => {
              // On the little map: look there (drag to look about); anywhere else: go for what's there.
              if (lookAt(e.clientX, e.clientY)) {
                lookDrag.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                return;
              }
              const id = targetAt(e.clientX, e.clientY);
              if (id >= 0) press({ target: id });
            }}
            onPointerMove={(e) => {
              if (lookDrag.current) lookAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              lookDrag.current = false;
            }}
            onPointerCancel={() => {
              lookDrag.current = false;
            }}
            aria-label={`${BATTLE_MAPS[hud.map].name}: your hero has the gold marker; the little map is in a corner`}
          />
          {full && (
            <div className="pointer-events-none absolute top-2 left-2 flex flex-col gap-1">
              <div className="pointer-events-auto">{moveButtons}</div>
            </div>
          )}
          {full && pads}
          {panel && !hud.over && (full || !wide) && <div className={full ? "absolute top-14 left-2 z-10 max-h-[70%] w-[min(380px,90%)] overflow-auto" : "absolute top-2 left-2 z-10 max-h-[85%] w-[min(380px,85%)] overflow-auto"}>{panel}</div>}
          {scores && !hud.over && (
            <div className="absolute inset-x-2 top-2 z-20 max-h-[85%] overflow-auto">
              <ScoreBoard hud={hud} onClose={() => setScores(false)} />
            </div>
          )}
          {hud.dead && !hud.over && <div className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-display text-[12px] text-white drop-shadow">Caught! Back in {hud.respawn}…</div>}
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
              <FinalSummary hud={hud} />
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
                    {level !== null && won && level + 1 < BATTLE_LEVELS.length && (
                      <Button variant="join" icon="right" onClick={() => begin(levelOptions(level + 1, solo.kind, myName), null, undefined, level + 1)}>
                        {BATTLE_MAPS[BATTLE_LEVELS[level + 1].map].emoji} Level {level + 1 + 1}: {BATTLE_LEVELS[level + 1].name}
                      </Button>
                    )}
                    <Button variant={level !== null && won && level + 1 < BATTLE_LEVELS.length ? "dark" : "join"} onClick={() => begin(opts, null, undefined, level)}>
                      {won ? "Play again" : "Try again"}
                    </Button>
                    <Button variant="dark" onClick={toSetup}>
                      {level !== null ? "Levels" : "Change setup"}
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
        {/* With room to spare, the shop and skills sit beside the map. */}
        {panel && !hud.over && !full && wide && <div className="w-[360px] shrink-0">{panel}</div>}
      </div>
      {!full && <div className="flex flex-wrap items-center justify-between gap-2">{moveButtons}</div>}
      {!full && pads}
      {!coarse && !narrow && !hud.over && !full && (
        <p className="text-center text-[14px] text-ink-faint">
          WASD move · {sheep ? `click to target · IJKL build · U O Y H N M , . ; / what · E paint · Space ${SCATTER.name.toLowerCase()} · 1 meat` : hud.ape ? "click to target · IJKL steer the troop or drop · Z troop · X vine post · C oasis · Space swing · U O Y H N M skills · T learn · 1 meat" : "click to target · IJKL go for · U O Y H N M (or Space) skills · T learn · 1 meat · 2 3 4 5 powerups"} · Q home · B shop · Tab who&apos;s who · F full screen{online ? "" : " · P pause"}
        </p>
      )}
    </div>
  );
}

/** The shop at home: items for trophies (six slots; sell one to make room), know-how and powerups for gold. */
function Shop({ hud, onBuy, onSell, onClose }: { hud: Hud; onBuy: (id: ShopId) => void; onSell: (id: ItemId) => void; onClose: () => void }) {
  const sheep = hud.kind === "sheep";
  const mine = ITEM_IDS.filter((i) => hud.items[i]);
  const groups: [string, ShopId[]][] = sheep
    ? [
        ["To hold: they attack by themselves · 🏆", ITEM_IDS.filter((i) => ITEMS[i].group === "held")],
        ["Defences: use them on Z X C V (or tap) · 🏆", ITEM_IDS.filter((i) => ITEMS[i].defence)],
        ["Stronger sheep · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "sheep" || ITEMS[i].group === "any") && !ITEMS[i].defence && !ITEMS[i].treasure && !ITEMS[i].legend && !ITEMS[i].mythic)],
        ["Treasures: dear, and much stronger · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "sheep" || ITEMS[i].group === "any") && ITEMS[i].treasure)],
        ["Legends: very dear, very strong · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "sheep" || ITEMS[i].group === "any") && ITEMS[i].legend)],
        ["Mythic: above even the legends · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "sheep" || ITEMS[i].group === "any") && ITEMS[i].mythic)],
        ["Know-how · 💰", TECH_IDS],
        ["Powerups (key 1) · 💰", ["meat"]],
      ]
    : [
        ["Charms · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "hunter" || ITEMS[i].group === "any") && !ITEMS[i].treasure && !ITEMS[i].legend && !ITEMS[i].mythic)],
        ["Treasures: dear, and much stronger · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "hunter" || ITEMS[i].group === "any") && ITEMS[i].treasure)],
        ["Legends: very dear, very strong · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "hunter" || ITEMS[i].group === "any") && ITEMS[i].legend)],
        ["Mythic: above even the legends · 🏆", ITEM_IDS.filter((i) => (ITEMS[i].group === "hunter" || ITEMS[i].group === "any") && ITEMS[i].mythic)],
        ["Powerups (keys 1 meat, 2 3 4 5) · 💰", POWERUP_IDS],
      ];
  return (
    <div className="slot space-y-2 bg-panel/95 p-2 text-[14px] shadow-lg">
      <div className="flex items-center gap-2">
        <span className="font-display text-[11px] text-ink">🛒 {STRUCT_NAME[hud.team].core[0]}</span>
        <span className="text-ink-dim">
          💰 {hud.gold} · 🏆 {hud.trophies}
        </span>
        <button type="button" className="ml-auto px-1 text-ink-dim" onClick={onClose} aria-label="Close the shop">
          ✕
        </button>
      </div>
      {!hud.home && <p className="text-[13px] text-[#ffb3a3]">You can only buy at home: press H (🏠) to go home.</p>}
      {/* Your six item slots; at home, sell one (half its trophies back) to make room. */}
      <div>
        <div className="text-[12px] text-ink-faint">
          Your items: {mine.length}/{ITEM_SLOTS} slots
        </div>
        <div className="grid grid-cols-6 gap-1">
          {Array.from({ length: ITEM_SLOTS }, (_, n) => {
            const id = mine[n];
            if (!id)
              return (
                <span key={n} className="flex h-11 items-center justify-center border border-dashed border-ink-faint/40 text-ink-faint">
                  ·
                </span>
              );
            return (
              <span key={id} className="relative flex h-11 flex-col items-center justify-center bg-black/10" title={`${ITEMS[id].name} ${hud.items[id]}/${ITEMS[id].costs.length}`}>
                <span className="text-[18px] leading-none">{ITEMS[id].emoji}</span>
                <span className="text-[10px] text-ink-dim">{hud.items[id]}</span>
                {!hud.dead && (
                  <button type="button" onClick={() => onSell(id)} className="absolute -top-1 -right-1 rounded bg-[#7a2a1a] px-0.5 text-[9px] leading-tight text-white" title={`Sell for ${hud.sell[id] ?? 0} trophies`} aria-label={`Sell ${ITEMS[id].name} for ${hud.sell[id] ?? 0} trophies`}>
                    ✕{hud.sell[id] ?? 0}
                  </button>
                )}
              </span>
            );
          })}
        </div>
      </div>
      {groups.map(([title, ids]) => (
        <div key={title}>
          <div className="text-[12px] text-ink-faint">{title}</div>
          <ul className="grid gap-1">
            {ids.map((id) => {
              const info = shopInfo(id);
              const entry = hud.shop[id];
              if (!entry) return null;
              const powerup = !isItem(id) && !isTech(id);
              const level = powerup ? (hud.pouch[id as PowerupId] ?? 0) : isItem(id) ? (hud.items[id] ?? 0) : (hud.tech[id as TechId] ?? 0);
              const levels = info.levels;
              const can = entry.why === null;
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-[18px]" aria-hidden="true">
                    {info.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-ink">
                      {info.name}
                      {levels && levels.length > 1 && (
                        <span className="text-ink-faint">
                          {" "}
                          {level}/{levels.length}
                        </span>
                      )}
                      {powerup && level > 0 && (
                        <span className="text-ink-faint">
                          {" "}
                          ×{level} (of {POUCH_MAX})
                        </span>
                      )}
                    </span>
                    <span className="block text-[12px] leading-snug text-ink-dim">{entry.price === null ? (powerup ? "Your pouch is full." : "The best there is.") : levels ? levels[level] : info.blurb}</span>
                  </span>
                  {entry.price && (
                    <Button size="sm" variant={can ? "join" : "dark"} disabled={!can} onClick={() => onBuy(id)} title={entry.why ?? undefined}>
                      {entry.price.cost}
                      {entry.price.in === "trophies" ? "🏆" : "💰"}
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

/** A hunter's skills: three tiers; a point a level; active ones go on keys 1–6. */
function SkillTree({ hud, onLearn, onClose }: { hud: Hud; onLearn: (id: SkillId) => void; onClose: () => void }) {
  const all = skillsFor(hud.kind);
  return (
    <div className="slot space-y-2 bg-panel/95 p-2 text-[14px] shadow-lg">
      <div className="flex items-center gap-2">
        <span className="font-display text-[11px] text-ink">⭐ Skills</span>
        <span className={hud.points > 0 ? "text-[#ffd23f]" : "text-ink-dim"}>
          {hud.points} point{hud.points === 1 ? "" : "s"} · level {hud.level}
        </span>
        <button type="button" className="ml-auto px-1 text-ink-dim" onClick={onClose} aria-label="Close skills">
          ✕
        </button>
      </div>
      <p className="text-[12px] text-ink-faint">A point every level. Skills you use go on keys 1–{SLOTS} in the order you learn them; the rest are always on.</p>
      {([1, 2, 3] as const).map((tier) => (
        <div key={tier}>
          <div className="text-[12px] text-ink-faint">
            Tier {TIER_NAME[tier]} · from level {TIER_LEVEL[tier]}
            {TIER_SPENT[tier] ? `, once ${TIER_SPENT[tier]} points are spent` : ""}
          </div>
          <ul className="grid gap-1">
            {all
              .filter((id) => SKILLS[id].tier === tier)
              .map((id) => {
                const def = SKILLS[id];
                const rank = hud.skills[id] ?? 0;
                const why = hud.learn[id];
                const slot = hud.slots.findIndex((s) => s.id === id);
                return (
                  <li key={id} className="flex items-center gap-2">
                    <span className="w-6 text-center text-[18px]" aria-hidden="true">
                      {def.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-ink">
                        {def.name}{" "}
                        <span className="text-[#ffd23f]" aria-label={`rank ${rank} of ${def.max}`}>
                          {"●".repeat(rank)}
                          <span className="text-ink-faint">{"○".repeat(def.max - rank)}</span>
                        </span>
                        <span className="text-[12px] text-ink-faint"> {isActive(id) ? (slot >= 0 ? `key ${slot + 1}` : "to use") : "always on"}</span>
                      </span>
                      <span className="block text-[12px] leading-snug text-ink-dim">{def.blurb}</span>
                    </span>
                    {rank < def.max && (
                      <Button size="sm" variant={why === null ? "join" : "dark"} disabled={why !== null} onClick={() => onLearn(id)} title={why ?? undefined} aria-label={`Learn ${def.name}`}>
                        +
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
/** Thousands as "12.3k". */
const worthText = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

/** At the end: every hero, side by side: caught, fell, helped, creeps knocked out, trophy value and net worth, with each side's totals. */
function FinalSummary({ hud }: { hud: Hud }) {
  return (
    <div className="grid w-full max-w-[760px] gap-2 text-left text-[13px] sm:grid-cols-2">
      {([SUN, MOON] as Team[]).map((team) => {
        const heroes = hud.heroes.filter((h) => h.team === team).sort((a, z) => z.worth - a.worth);
        const sum = (f: (h: Hud["heroes"][number]) => number) => heroes.reduce((n, h) => n + f(h), 0);
        return (
          <table key={team} className="w-full border-collapse bg-black/40">
            <thead>
              <tr style={{ color: TEAM_COLOUR[team] }}>
                <th className="px-1 py-0.5 text-left font-normal">
                  {SIDE_EMOJI[team]} {SIDE_NAME[team]}
                  {hud.winner === team ? " 🏆" : ""}
                </th>
                <th className="px-1 font-normal" title="Caught / fell / helped">
                  K/D/A
                </th>
                <th className="px-1 font-normal" title="Creeps knocked out: fighters and wild animals">
                  🐾
                </th>
                <th className="px-1 text-right font-normal" title="Trophy value: trophies in hand, and what the items held cost in trophies">
                  🏆
                </th>
                <th className="px-1 text-right font-normal" title="Net worth: gold, plus trophies and items at 10 gold a trophy, know-how, powerups and buildings standing">
                  💰
                </th>
              </tr>
            </thead>
            <tbody>
              {heroes.map((h, i) => (
                <tr key={i} className={h.you ? "text-[#ffd23f]" : ""}>
                  <td className="truncate px-1">
                    {UNITS[h.kind].emoji} {h.name}
                    {h.kind !== "sheep" ? ` ⭐${h.level}` : ""}
                  </td>
                  <td className="px-1 text-center">
                    {h.kills}/{h.deaths}/{h.assists}
                  </td>
                  <td className="px-1 text-center">{h.creeps}</td>
                  <td className="px-1 text-right">{worthText(h.trophyWorth)}</td>
                  <td className="px-1 text-right">{worthText(h.worth)}</td>
                </tr>
              ))}
              <tr className="border-t border-white/20 text-ink-faint">
                <td className="px-1">All</td>
                <td className="px-1 text-center">
                  {sum((h) => h.kills)}/{sum((h) => h.deaths)}/{sum((h) => h.assists)}
                </td>
                <td className="px-1 text-center">{sum((h) => h.creeps)}</td>
                <td className="px-1 text-right">{worthText(sum((h) => h.trophyWorth))}</td>
                <td className="px-1 text-right">{worthText(sum((h) => h.worth))}</td>
              </tr>
            </tbody>
          </table>
        );
      })}
    </div>
  );
}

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
        {([SUN, MOON] as Team[]).map((team) => (
          <div key={team}>
            <div style={{ color: TEAM_COLOUR[team] }}>
              {SIDE_EMOJI[team]} {SIDE_NAME[team]} · {hud.kills[team]} caught · {hud.standing[team]} standing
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
                    <span className="text-ink-faint" title="Creeps knocked out, trophy value and net worth">
                      🐾{h.creeps} 🏆{worthText(h.trophyWorth)} 💰{worthText(h.worth)}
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

/** Everything a hero can buy, build and learn, for the setup screen. */
function ShopList({ kind, team }: { kind: HeroKind; team: Team }) {
  const sheep = kind === "sheep";
  const items = ITEM_IDS.filter((i) => (sheep ? ITEMS[i].group !== "hunter" : ITEMS[i].group === "hunter" || ITEMS[i].group === "any"));
  return (
    <details className="text-[14px] text-ink-dim">
      <summary className="cursor-pointer text-ink">
        {sheep ? "🛒 A sheep's shop and buildings" : `🛒 A ${UNITS[kind].name.toLowerCase()}'s charms, powerups and skills`} ({SIDE_EMOJI[team]} {STRUCT_NAME[team].core[0]})
      </summary>
      <ul className="mt-1 grid gap-1">
        {items.map((i) => (
          <li key={i}>
            {ITEMS[i].emoji} <span className="text-ink">{ITEMS[i].name}</span> ({ITEMS[i].costs.join(" / ")} 🏆): {ITEMS[i].levels.join(" ")}
          </li>
        ))}
        {sheep &&
          TECH_IDS.map((id) => (
            <li key={id}>
              {TECH[id].emoji} <span className="text-ink">{TECH[id].name}</span> ({TECH[id].costs.join(" / ")} 💰): {TECH[id].levels.join(" ")}
            </li>
          ))}
        {POWERUP_IDS.filter((id) => !sheep || !POWERUPS[id].hunters).map((id) => (
          <li key={id}>
            {POWERUPS[id].emoji} <span className="text-ink">{POWERUPS[id].name}</span> ({POWERUPS[id].cost} 💰, key {POWER_KEY[id]}): {POWERUPS[id].blurb}
          </li>
        ))}
        {sheep
          ? Object.values(BUILDS).map((def) => (
              <li key={def.name}>
                {def.emoji} <span className="text-ink">{def.name}</span> ({def.upgradeOnly ? "⬆ only" : def.cost ? `${def.cost} 💰` : "free"}
                {def.needs ? `, needs ${TECH[def.needs].emoji}` : ""}): {def.blurb}
              </li>
            ))
          : skillsFor(kind).map((id) => (
              <li key={id}>
                {SKILLS[id].emoji} <span className="text-ink">{SKILLS[id].name}</span> (tier {TIER_NAME[SKILLS[id].tier]}, {isActive(id) ? "a key" : "always on"}): {SKILLS[id].blurb}
              </li>
            ))}
      </ul>
    </details>
  );
}

/** Online: make a game or join one; in the room, pick your side and hero while the host sets it up. */
function BattleLobby({ room, myId }: { room: ReturnType<typeof useGameRoom<BattleSetup, BattleRole, RoomBattle, BattleSnapshot, BattleInput, BattleRemoteInput>>; myId: string }) {
  const [typed, setTyped] = useState("");
  const [copied, setCopied] = useState(false);
  const code = cleanRoomCode(typed);
  if (room.status !== "in") {
    return (
      <div className="space-y-3">
        <p className="text-[15px] text-ink-dim">
          Play with friends, up to {BATTLE_ROOM_MAX} of you ({SIDE_MAX} a side): one makes a game and shares its code, the rest join with it. Each picks a side and a hero; the computer plays the rest of each side.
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
  const mine = roleIn(room.role);
  const onSide = (team: Team) => room.people.filter((p) => roleIn(p.role).team === team).length;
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
        {room.people.map((p) => {
          const r = roleIn(p.role);
          return (
            <li key={p.id} className="slot flex items-center gap-2 px-3 py-1">
              <span className="text-[20px]" aria-hidden="true">
                {UNITS[r.kind].emoji}
              </span>
              <span className="text-ink">{p.name}</span>
              <span className="text-[14px] text-ink-faint">
                <span style={{ color: TEAM_COLOUR[r.team] }}>{SIDE_EMOJI[r.team]}</span> {SIDE_NAME[r.team]}
                {p.host ? " · host" : ""}
                {p.id === myId ? " · you" : ""}
              </span>
            </li>
          );
        })}
      </ul>
      <SideChoice value={mine.team} onChange={(team) => room.pickRole({ ...mine, team })} label="Your side" />
      <HeroChoice value={mine.kind} onChange={(kind) => room.pickRole({ ...mine, kind })} label="You play" />
      {(onSide(SUN) > SIDE_MAX || onSide(MOON) > SIDE_MAX) && <p className="text-[14px] text-[#c0392b]">More than {SIDE_MAX} want one side: the last to pick will play for the other.</p>}
      {room.hosting ? (
        <>
          <MapPick value={s.map} onChange={(map) => room.changeSetup({ map })} />
          <div className="space-y-2">
            <div className="label">Heroes a side (the computer makes up the rest)</div>
            <Counter label={`${SIDE_EMOJI[SUN]} ${SIDE_NAME[SUN]}`} value={s.sun} min={Math.max(1, Math.min(SIDE_MAX, onSide(SUN)))} max={SIDE_MAX} onChange={(sun) => room.changeSetup({ sun })} />
            <SidePicks team={SUN} count={Math.max(s.sun, onSide(SUN)) - Math.min(SIDE_MAX, onSide(SUN))} picks={cleanPicks(s.sunPicks)} onChange={(sunPicks) => room.changeSetup({ sunPicks })} />
            <Counter label={`${SIDE_EMOJI[MOON]} ${SIDE_NAME[MOON]}`} value={s.moon} min={Math.max(1, Math.min(SIDE_MAX, onSide(MOON)))} max={SIDE_MAX} onChange={(moon) => room.changeSetup({ moon })} />
            <SidePicks team={MOON} count={Math.max(s.moon, onSide(MOON)) - Math.min(SIDE_MAX, onSide(MOON))} picks={cleanPicks(s.moonPicks)} onChange={(moonPicks) => room.changeSetup({ moonPicks })} />
          </div>
          <LengthPick value={s.minutes} onChange={(minutes) => room.changeSetup({ minutes })} />
          <p className="text-[14px] text-ink-faint">Your screen runs the game for everyone: keep it open while you play.</p>
          <Button variant="join" onClick={room.start} disabled={room.people.length === 0}>
            Start for everyone ({room.people.length})
          </Button>
        </>
      ) : (
        <p className="text-[15px] text-ink-dim">
          {BATTLE_MAPS[s.map].emoji} {BATTLE_MAPS[s.map].name} · {SIDE_EMOJI[SUN]} {Math.max(s.sun ?? 5, onSide(SUN))} against {SIDE_EMOJI[MOON]} {Math.max(s.moon ?? 5, onSide(MOON))} · up to {s.minutes} min
          <br />
          {room.playing ? "A game is on: you'll be in the next one." : `Waiting for ${host?.name ?? "the host"} to start.`}
        </p>
      )}
    </div>
  );
}

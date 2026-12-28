"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import {
  CLOTH_COLOURS,
  EXAMPLES,
  EYE_COLOURS,
  FOCUS_NAMES,
  HAIR_COLOURS,
  HAIR_TIPS,
  LOOK_PARTS,
  SHAPE_PARTS,
  SKINS,
  choicesFor,
  firstPicks,
  focusOf,
  isPlainBuild,
  lookKey,
  nextSurprise,
  randomLook,
  randomName,
  variations,
  withBody,
  withBuild,
  type ColourChoice,
  type Focus,
  type Look,
  type LookPart,
  type SavedCharacter,
  type Sex,
  LOOK_PART_IDS,
  normalizeLook,
} from "@/lib/adventure/looks";
import type { Facing, MotionId } from "@/lib/adventure/motions";
import { oneOf, useRemembered } from "@/lib/remember";
import { figureCrop } from "./hero-art";
import { MovesMenu } from "./MovesMenu";
import { MovingPerson } from "./MovingPerson";
import { PersonPicture } from "./PersonPicture";
import { askStill } from "./person-sprites";
import { useTouch } from "./WalkControls";

const COLOURS: Partial<Record<LookPart, ColourChoice[]>> = {
  eyeColour: EYE_COLOURS,
  hairColour: HAIR_COLOURS,
  hairMid: HAIR_TIPS,
  hairTips: HAIR_TIPS,
  topColour: CLOTH_COLOURS,
  accentColour: CLOTH_COLOURS,
  bottomColour: CLOTH_COLOURS,
  shoeColour: CLOTH_COLOURS,
  hatColour: CLOTH_COLOURS,
};

/** The creator's parts, in groups: a slider for each kind of thing, swatches for each colour. */
const GROUPS: { title: string; parts: LookPart[] }[] = [
  { title: "Body shape", parts: ["build", ...SHAPE_PARTS] },
  { title: "Pose & light", parts: ["pose", "turn", "angle", "light"] },
  { title: "Face", parts: ["skin", "eyes", "eyeColour", "mouth", "face"] },
  { title: "Hair", parts: ["hair", "hairColour", "hairMid", "hairBand", "hairTips", "facialHair"] },
  { title: "Clothes", parts: ["top", "topColour", "accentColour", "bottom", "bottomColour", "shoes", "shoeColour"] },
  { title: "Extras", parts: ["hat", "hatColour", "glasses", "jewellery"] },
];

/** The areas picking from five changes, as they're called on buttons. */
const AREAS = ["hair", "face", "body", "clothes", "extras"] as const;
const areaName = (f: (typeof AREAS)[number]) => (f === "extras" ? "Extras" : f === "body" ? "Body" : FOCUS_NAMES[f]);

/** The groups that change the whole figure. */
const BESIDE = new Set(["Body shape", "Pose & light"]);
/** The part of the full picture people stand in: the same for everyone, so tall looks tall. */
const STANDING = { x: 32, y: 0, w: 336, h: 748 };

const LABEL: Partial<Record<LookPart, string>> = { hair: "Hairstyle", angle: "Head turn", face: "Cheeks & marks", accentColour: "Trim & pattern colour" };

/** Close-fitting clothes, to see a body's shape in while changing it. */
const FITTED: Record<Sex, Partial<Look>> = {
  f: { top: "f.tank", bottom: "f.runshorts" },
  m: { top: "m.racer", bottom: "m.runshorts" },
};
const WORN = new Set<LookPart>(["top", "topColour", "accentColour", "bottom", "bottomColour"]);

/** Changes best seen close up. */
const CLOSE_UP = new Set<Focus>(["hair", "face", "extras"]);

const EXAMPLE_BY_KEY = new Map(EXAMPLES.map((e, i) => [lookKey(e.look), i]));

/** Below the app's top bar (it stays at the top of the screen as you scroll). */
const UNDER_HEADER: CSSProperties = { top: "calc(3.5rem + env(safe-area-inset-top, 0px) + 14px)" };

/** Full screen keeps clear of a phone's notch and home bar. */
const FULL_STYLE: CSSProperties = { paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)", paddingLeft: "env(safe-area-inset-left, 0px)", paddingRight: "env(safe-area-inset-right, 0px)" };

/** What's behind the person, to go with their light. */
const BACKDROP: Record<string, string> = {
  day: "from-sky-100 to-emerald-100",
  golden: "from-amber-100 to-orange-200",
  forest: "from-emerald-200 to-lime-100",
  sunset: "from-orange-200 to-fuchsia-200",
  moon: "from-indigo-900 to-slate-500",
  neon: "from-slate-900 to-fuchsia-900",
};
const backdrop = (look: Look) => `bg-gradient-to-b ${BACKDROP[look.light] ?? BACKDROP.day}`;

/** Someone in the main picture: their look and name, which kept character they are, the example last passed, and who they started from. */
interface Shown {
  look: Look;
  name: string;
  editing: string | null;
  at: number;
  /** An example's or a kept character's name; "" for the player's own look, null for someone made up. */
  from: string | null;
  /** The look they came in with, to tell whether it has been changed. */
  key: string;
}
const shownExample = (i: number): Shown => ({ look: EXAMPLES[i].look, name: EXAMPLES[i].name, editing: null, at: i, from: EXAMPLES[i].name, key: lookKey(EXAMPLES[i].look) });
/** Every choice of a part for a body, in order. */
const listOf = (part: LookPart, body: Sex): readonly { id: string; name: string }[] => COLOURS[part] ?? choicesFor(part, body);
/** Someone with one part changed (a build brings its own five shapes, each of which can then be changed). */
const withPart = (look: Look, part: LookPart, id: string): Look => (part === "build" ? withBuild(look, id) : { ...look, [part]: id });
/** Whether someone has a part to change: women have no beard, and a colour through the middle of the hair has a place only when there is one. */
const has = (look: Look, part: LookPart) => !(part === "facialHair" && look.body === "f") && !(part === "hairBand" && look.hairMid === "none");
const nameOf = (part: LookPart) => LABEL[part] ?? LOOK_PARTS[part].label;

/** How many people back the arrow remembers. */
const TRAIL = 200;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Make a character: a woman or a man, started from one of fifty people (step
 * on through them, or be surprised with one of them or of your own), or from
 * someone made up at random, then anything changed with the sliders and
 * colours (the left and right arrow keys step whatever was changed last). The
 * arrow back returns to whoever was there before. They can be watched dancing
 * too. `onSave` makes it your own look; "My characters" keeps others, with
 * names, to come back to.
 */
export function CharacterCreator({
  start,
  onSave,
  onCancel,
  busy,
  saveLabel,
  cast = [],
  onKeep,
  onLetGo,
}: {
  start: Look | null;
  onSave: (look: Look) => void;
  onCancel?: () => void;
  busy: boolean;
  saveLabel: string;
  /** Characters kept before. */
  cast?: SavedCharacter[];
  onKeep?: (character: SavedCharacter) => Promise<boolean>;
  onLetGo?: (id: string) => void;
}) {
  // (a refresh comes back to them as they were)
  const [look, setLook] = useRemembered<Look>("creator.look", () => start ?? EXAMPLES[0].look, { untilClosed: true, read: normalizeLook });
  const [at, setAt] = useRemembered("creator.at", () => (start ? (EXAMPLE_BY_KEY.get(lookKey(start)) ?? 0) : 0), { untilClosed: true, read: (n) => (typeof n === "number" && EXAMPLES[n] ? n : undefined) });
  const [name, setName] = useRemembered("creator.name", () => (start ? "" : EXAMPLES[0].name), { untilClosed: true });
  /** The kept character being changed, if any. */
  const [editing, setEditing] = useRemembered<string | null>("creator.editing", null, { untilClosed: true });
  /** Who the look started from, and as what. */
  const [from, setFrom] = useRemembered<Pick<Shown, "from" | "key">>("creator.from", () => (start ? { from: "", key: lookKey(start) } : shownExample(0)), { untilClosed: true });
  /** The people shown before this one, to go back to, and those gone back from. */
  const [trail, setTrail] = useState<Shown[]>([]);
  const [ahead, setAhead] = useState<Shown[]>([]);
  /** Who "Surprise me" has shown this time round. */
  const surprised = useRef(new Set<string>());
  /** Which picture the preview shows. */
  const [picture, setPicture] = useState<"full" | "portrait" | "moves">("full");
  const view = picture === "portrait" ? "portrait" : "full";
  /** With "Moves": what they're doing, the way they face, and whether it's on yet (their still picture shows until it is). */
  const [motion, setMotion] = useState<MotionId>("dance");
  const [facing, setFacing] = useState<Facing>(0);
  const [moving, setMoving] = useState(false);
  /** The part changed last: the arrow keys step it. */
  const [lastPart, setLastPart] = useRemembered<LookPart>("creator.part", "build", { untilClosed: true, read: oneOf(LOOK_PART_IDS) });
  /** The preview in close-fitting clothes instead of the character's own. */
  const [fitted, setFitted] = useState(false);
  /** Making the character with sliders, or by picking from five, round after round. */
  const [mode, setMode] = useState<"sliders" | "pick">("sliders");
  const [round, setRound] = useState(0);
  const [focus, setFocus] = useState<Focus>("any");
  /** Which area's turn it is with "Each in turn": the next one after every pick, and after "Five more" too. */
  const [turn, setTurn] = useState(1);
  const [picks, setPicks] = useState<Look[]>([]);
  /** Who the five shown were made from (its key), to start again when the main picture shows someone else. */
  const [pickedFrom, setPickedFrom] = useState("");
  /** Earlier rounds, to go back to: the look then, its round and turn, and the five shown. */
  const [history, setHistory] = useState<{ look: Look; round: number; turn: number; picks: Look[] }[]>([]);
  const example = EXAMPLE_BY_KEY.get(lookKey(look));
  const body = look.body as Sex;

  /** Five to pick from: like someone in one area, or (before the first pick) new people. */
  const five = (l: Look, r: number, t: number, f: Focus = focus) => (r === 0 ? firstPicks(l.body as Sex) : variations(l, r, focusOf(f, t)));
  /** Round one of picking, from the person in the main picture. */
  const pickFrom = (l: Look) => {
    setRound(1);
    setTurn(1);
    setHistory([]);
    setPicks(five(l, 1, 1));
    setPickedFrom(lookKey(l));
  };
  const now = (): Shown => ({ look, name, editing, at, ...from });
  /** Puts someone in the main picture: the five to pick from follow. */
  const put = (who: Shown) => {
    setLook(who.look);
    setName(who.name);
    setEditing(who.editing);
    setAt(who.at);
    setFrom({ from: who.from, key: who.key });
    if (mode === "pick") pickFrom(who.look);
  };
  /** Remembers who's in the main picture (with any changes made to them), before someone else is. */
  const remember = () => {
    setTrail((t) => [...t, now()].slice(-TRAIL));
    setAhead([]);
  };
  const show = (who: Shown) => {
    remember();
    put(who);
  };
  /** Back to whoever was there before, however they got there. */
  const last = trail.findLastIndex((who) => lookKey(who.look) !== lookKey(look));
  const goBack = () => {
    if (last < 0) return;
    setAhead((a) => [...a, now()]);
    setTrail(trail.slice(0, last));
    put(trail[last]);
  };
  /** On again to who was gone back from, or to the next example. */
  const goOn = () => {
    const next = ahead[ahead.length - 1];
    if (!next) return show(shownExample((at + 1) % EXAMPLES.length));
    setTrail((t) => [...t, now()].slice(-TRAIL));
    setAhead(ahead.slice(0, -1));
    put(next);
  };
  /** Someone made up, every part at random. */
  const randomPerson = () => {
    const made = coming.current?.random.body === body ? coming.current.random : randomLook(body);
    coming.current = null;
    show({ look: made, name: randomName(body), editing: null, at, from: null, key: lookKey(made) });
  };
  const shownKept = (c: SavedCharacter): Shown => ({ look: c.look, name: c.name, editing: c.id, at, from: c.name, key: lookKey(c.look) });
  /** Someone there is already: the examples and the player's own characters (and look), each once before anyone comes round again. */
  const nextOne = (seen: Set<string>) => {
    const mine = cast.map(shownKept);
    if (start) mine.push({ look: start, name: "", editing: null, at, from: "", key: lookKey(start) });
    return nextSurprise(mine, EXAMPLES.map((_e, i) => shownExample(i)), seen, look);
  };
  const surprise = () => {
    const next = coming.current?.surprise;
    coming.current = null;
    // (the one drawn ahead, unless they're here already, or have been let go)
    if (!next || next.key === lookKey(look) || (next.editing && !cast.some((c) => c.id === next.editing))) return show(nextOne(surprised.current));
    surprised.current.add(lookKey(look)).add(next.key);
    show(next);
  };
  const set = (part: LookPart, id: string) => {
    setLook((l) => withPart(l, part, id));
    setLastPart(part);
    if (WORN.has(part)) setFitted(false);
  };
  /** The choice next to the one someone has, round and round. */
  const beside = (part: LookPart, by: number) => {
    const list = listOf(part, body);
    return list[(Math.max(0, list.findIndex((c) => c.id === look[part])) + by + list.length) % list.length];
  };
  const arrows = has(look, lastPart) ? lastPart : "build";
  const stepLast = (by: number, part: LookPart = arrows) => set(part, beside(part, by).id);
  /** Five people unlike the one in the main picture, to start from someone new. */
  const newPeople = () => {
    setHistory((h) => (round === 0 ? h : [...h, { look, round, turn, picks }]));
    setRound(0);
    setTurn(0);
    setPicks(five(look, 0, 0));
  };
  /** Five more like the person in the main picture. Taking turns, they change the next area rather than the same one again. */
  const fiveMore = () => {
    if (round === 0) return setPicks(five(look, 0, 0));
    const next = focus === "any" ? turn + 1 : turn;
    setTurn(next);
    setPicks(five(look, round, next));
  };
  const choose = (picked: Look) => {
    const next = round + 1;
    setHistory((h) => [...h, { look, round, turn, picks }]);
    remember();
    setLook(picked);
    // (someone from "five new people" didn't start from who was there)
    if (round === 0) {
      setFrom({ from: null, key: lookKey(picked) });
      setName(randomName(picked.body as Sex));
    }
    setRound(next);
    setTurn(turn + 1);
    setPicks(five(picked, next, turn + 1));
    setPickedFrom(lookKey(picked));
    setEditing(null);
  };
  const back = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setLook(prev.look);
    setRound(prev.round);
    setTurn(prev.turn);
    setPicks(prev.picks);
    setPickedFrom(lookKey(prev.look));
  };
  const switchBody = (b: Sex) => {
    if (b === body) return;
    show({ ...now(), look: withBody(look, b), name: randomName(b), editing: null });
  };
  /** The picture the five are shown as, and the part of it with people in it. */
  const area = focusOf(focus, turn);
  const pickView = round === 0 ? view : CLOSE_UP.has(area) ? "portrait" : "full";
  const pickCrop = useMemo(() => (mode === "pick" && pickView === "full" ? figureCrop(picks) : undefined), [mode, pickView, picks]);
  /** The preview, and the part of it with the person in it. */
  const shown = fitted && mode === "sliders" ? ({ ...look, ...FITTED[body] } as Look) : look;
  const editingChar = cast.find((c) => c.id === editing);
  /** Who the main picture shows, in two lines. */
  const same = lookKey(look) === from.key;
  const [title, note] =
    example !== undefined
      ? [EXAMPLES[example].name, `Example ${example + 1} of ${EXAMPLES.length}`]
      : editingChar
        ? [editingChar.name, "One of your characters"]
        : from.from === null
          ? same
            ? [name || "Someone new", "A random person"]
            : ["Your own look", "Started from a random person"]
          : from.from === ""
            ? ["Your own look", same ? "How you look now" : "Started from how you look now"]
            : ["Your own look", `Started from ${from.from}`];

  // --- the arrow keys ---
  const touch = useTouch();
  const latest = useRef(stepLast);
  useEffect(() => {
    latest.current = stepLast;
  });
  useEffect(() => {
    if (mode !== "sliders") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      const slider = el instanceof HTMLInputElement && el.type === "range" ? (el.dataset.part as LookPart | undefined) : undefined;
      // (they still move about in a name being typed)
      if (el && !slider && (["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      latest.current(e.key === "ArrowLeft" ? -1 : 1, slider);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  // --- who comes next, drawn while there's time, so they're there (and sharp) at once ---
  const coming = useRef<{ random: Look; surprise: Shown } | null>(null);
  const lookNow = lookKey(look);
  useEffect(() => {
    if (mode !== "sliders" || picture === "moves") return;
    const off: (() => void)[] = [];
    const wait = setTimeout(() => {
      if (!coming.current || coming.current.random.body !== body) coming.current = { random: randomLook(body), surprise: nextOne(new Set(surprised.current)) };
      const { random, surprise: next } = coming.current;
      const wearing = (l: Look) => (fitted ? ({ ...l, ...FITTED[l.body as Sex] } as Look) : l);
      for (const l of [withPart(look, arrows, beside(arrows, 1).id), random, next.look, EXAMPLES[(at + 1) % EXAMPLES.length].look, withPart(look, arrows, beside(arrows, -1).id)]) off.push(askStill(wearing(l), view, "high", false, () => {}));
    }, 250);
    return () => {
      clearTimeout(wait);
      for (const f of off) f();
    };
    // (the look is known by its key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookNow, mode, picture, fitted, arrows]);

  // --- full screen: the person big on one side (above, on a phone), everything that changes them on the other ---
  const top = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const leaveFull = () => {
    setFull(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };
  /** Full screen closes in on the person: the same amount for everyone (so tall looks tall), unless a hat or a hand needs more. */
  const shownKey = lookKey(shown);
  const fullCrop = useMemo(() => {
    if (!full || picture === "portrait") return undefined;
    const { y } = figureCrop([shown]);
    const from = Math.min(y, 72);
    return { x: 0, y: from, w: 400, h: 748 - from };
    // the look is known by its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full, picture, shownKey]);
  const goFull = () => {
    setFull(true);
    const el = top.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    try {
      if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // Filling the window will do.
    }
  };
  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Esc leaves it, and leaving the browser's own full screen leaves ours too
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [full]);

  /** What they can be watched doing, and turning them round. */
  const movesMenu = picture === "moves" && (
    <div className={full ? "slot space-y-1.5 p-2" : "w-full space-y-1.5"}>
      <div className="flex items-stretch gap-1.5" role="group" aria-label="Turn them round">
        <Button size="sm" onClick={() => setFacing((f) => ((f + 7) % 8) as Facing)} aria-label="Spin them to the left" title="Spin them to the left">
          ◀
        </Button>
        <Button size="sm" className="flex-1" onClick={() => setFacing(0)} title="Turn them to face you">
          Face front
        </Button>
        <Button size="sm" onClick={() => setFacing((f) => ((f + 1) % 8) as Facing)} aria-label="Spin them to the right" title="Spin them to the right">
          ▶
        </Button>
      </div>
      <MovesMenu about now={motion} onPick={setMotion} className={full ? "max-h-36" : "max-h-40"} />
    </div>
  );

  return (
    <div ref={top} className={full ? "fixed inset-0 z-[100] flex flex-col overflow-hidden bg-panel" : "space-y-4"} style={full ? FULL_STYLE : undefined}>
      <div className={full ? "flex items-center gap-2 border-b-2 border-black px-3 py-2" : "flex flex-wrap items-center gap-2"}>
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Body">
        {(["f", "m"] as const).map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={body === b}
            onClick={() => switchBody(b)}
            className={`btn tile ${body === b ? "tile-join" : ""}`}
          >
            {b === "f" ? "♀ Woman" : "♂ Man"}
          </button>
        ))}
        {!full && <span className="text-[15px] text-ink-faint">Each shows its own hair, clothes and faces.</span>}
      </div>
        <Button size="sm" className="ml-auto" onClick={full ? leaveFull : goFull} aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen (Esc)" : "Full screen"}>
          {full ? "✕ Close" : "⛶ Full screen"}
        </Button>
      </div>

      <div
        className={
          full
            ? `grid min-h-0 flex-1 ${mode === "pick" ? "grid-rows-[minmax(0,34fr)_minmax(0,66fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" : "grid-rows-[minmax(0,46fr)_minmax(0,54fr)] sm:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]"} sm:grid-rows-1`
            : `grid gap-4 ${mode === "pick" ? "sm:grid-cols-[12.5rem_1fr]" : "sm:grid-cols-[18rem_1fr]"}`
        }
      >
        <div className={full ? "relative flex min-h-0 min-w-0 flex-col gap-2 border-b-2 border-black p-2 sm:border-r-2 sm:border-b-0 sm:p-3" : "flex flex-col items-center gap-2 self-start sm:sticky"} style={full ? undefined : UNDER_HEADER}>
          <div className={`slot relative flex w-full justify-center overflow-hidden pt-1 ${full ? "min-h-0 flex-1" : ""} ${backdrop(look)}`}>
            <PersonPicture look={shown} view={view} fit={full} crop={fullCrop} size={mode === "pick" ? 190 : view === "full" ? 200 : 273} title={name || "Your character"} className={picture === "moves" && moving ? "invisible" : ""} />
            {picture === "moves" && <MovingPerson look={shown} motion={motion} facing={facing} scale={full ? undefined : 1} title={`${name || "Your character"}, moving`} onReady={() => setMoving(true)} />}
            {picture === "moves" && !moving && <span className="absolute inset-x-0 top-2 text-center text-[15px] text-ink">Learning the steps…</span>}
          </div>
          {/* on a phone's full screen these sit on the picture, either side of the person */}
          <div className={full ? "absolute inset-x-3.5 bottom-3.5 flex items-end justify-between sm:static sm:flex-wrap sm:items-center sm:justify-center sm:gap-2" : "contents"}>
          <div className={`flex gap-1 ${full ? "flex-col sm:flex-row" : "w-full"}`} role="radiogroup" aria-label="Picture">
            {(["full", "portrait", "moves"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={picture === v}
                onClick={() => {
                  setPicture(v);
                  if (v !== "moves") setMoving(false);
                }}
                className={`btn btn-sm tile flex-1 whitespace-nowrap ${picture === v ? "tile-join" : ""}`}
              >
                {v === "full" ? "Body" : v === "portrait" ? "Portrait" : "💃 Dance"}
              </button>
            ))}
          </div>
          {!full && movesMenu}
          <div className={full ? "hidden text-center sm:block" : "text-center"} aria-live="polite">
            <div className="font-display text-[11px] text-ink">{title}</div>
            <div className="text-[15px] text-ink-faint">{note}</div>
            {mode === "sliders" && !touch && (
              <div className="text-[15px] text-ink-dim">
                <kbd className="border border-ink-faint px-1 text-[13px]">←</kbd> <kbd className="border border-ink-faint px-1 text-[13px]">→</kbd> {nameOf(arrows)}: {beside(arrows, 0).name}
              </div>
            )}
          </div>
          <div className={full ? "flex flex-col items-end gap-1 sm:contents" : "contents"}>
          <div className={`flex items-center ${full ? "gap-1" : "w-full gap-2"}`}>
            <Button size="sm" icon="left" aria-label="Back to the person before" title="Back to the person before" disabled={last < 0} onClick={goBack} />
            <Button size="sm" className="flex-1" aria-label="Random person" title="Someone made up, every part at random" onClick={randomPerson}>
              🎲<span className={full ? "hidden sm:inline" : ""}> Random person</span>
            </Button>
            <Button size="sm" icon="right" aria-label="Next person" title="Next person" onClick={goOn} />
          </div>
          <Button size="sm" className={full ? "" : "w-full"} title="One of the examples or your own characters" onClick={surprise}>
            ✨ Surprise<span className={full ? "hidden sm:inline" : ""}> me</span>
          </Button>
          </div>
          </div>
        </div>

        <div className={full ? "min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain p-3" : "space-y-4"}>
          {full && movesMenu}
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="How to make it">
            {(["sliders", "pick"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  if (m === "pick" && pickedFrom !== lookKey(look)) pickFrom(look);
                }}
                className={`btn btn-sm tile ${mode === m ? "tile-join" : ""}`}
              >
                {m === "sliders" ? "🎛️ Sliders" : "🧬 Pick from 5"}
              </button>
            ))}
          </div>

          {mode === "pick" && (
            <section aria-label="Pick from five" className="space-y-3">
              <p className="text-ink-dim" aria-live="polite">
                {round === 0
                  ? "Five new people. Tap your favourite, and the next five will be like them."
                  : round === 1
                    ? `The person in the main picture, with changes to their ${FOCUS_NAMES[area].toLowerCase()}. Tap your favourite.`
                    : `Round ${round}: changes to their ${FOCUS_NAMES[area].toLowerCase()}. Tap your favourite.`}
              </p>
              <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3" aria-label="Five to pick from, or five more">
                {picks.map((pick, i) => (
                  <li key={lookKey(pick)}>
                    <button
                      type="button"
                      onClick={() => choose(pick)}
                      aria-label={`Pick number ${i + 1}`}
                      className={`slot flex h-full w-full items-end justify-center p-1.5 hover:outline hover:outline-2 hover:outline-join ${backdrop(pick)}`}
                    >
                      <PersonPicture look={pick} view={pickView} size={170} fluid crop={pickCrop} />
                    </button>
                  </li>
                ))}
                {/* the sixth place */}
                <li>
                  <button
                    type="button"
                    onClick={fiveMore}
                    className="slot flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 p-2 text-ink hover:outline hover:outline-2 hover:outline-join"
                  >
                    <span className="text-[28px]" aria-hidden="true">
                      🔄
                    </span>
                    Five more
                    {round > 0 && focus === "any" && <span className="text-[14px] text-ink-faint">Next: {FOCUS_NAMES[focusOf(focus, turn + 1)].toLowerCase()}</span>}
                  </button>
                </li>
              </ul>
              {round > 0 && (
                <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="What to change next">
                  <span className="mr-1 text-[15px] text-ink-faint">Change:</span>
                  {(["any", ...AREAS] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="radio"
                      aria-checked={focus === f}
                      onClick={() => {
                        setFocus(f);
                        setPicks(five(look, round, turn, f));
                      }}
                      className={`btn btn-sm tile ${focus === f ? "tile-join" : ""}`}
                    >
                      {f === "any" ? "Each in turn" : areaName(f)}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {history.length > 0 && (
                  <Button size="sm" icon="left" onClick={back}>
                    Back
                  </Button>
                )}
                <Button size="sm" onClick={newPeople}>
                  🎲 Five new people
                </Button>
                {round > 0 && (
                  <Button size="sm" onClick={() => setMode("sliders")}>
                    🎛️ Fine-tune with sliders
                  </Button>
                )}
              </div>
            </section>
          )}

          {mode === "sliders" && GROUPS.map((g) => (
            <section key={g.title} aria-label={g.title} className={BESIDE.has(g.title) && !full ? "grid grid-cols-[1fr_7.25rem] gap-x-3 sm:block" : ""}>
              <div className="min-w-0 space-y-2.5">
              <h3 className="font-display text-[10px] text-ink">{g.title}</h3>
              {g.title === "Body shape" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" aria-pressed={fitted} onClick={() => setFitted((f) => !f)} className={`btn btn-sm tile ${fitted ? "tile-join" : ""}`}>
                    🎽 Fitted clothes
                  </button>
                  {!isPlainBuild(look) && (
                    <Button size="sm" onClick={() => setLook((l) => withBuild(l, l.build))}>
                      Reset to build
                    </Button>
                  )}
                </div>
              )}
              {g.parts
                .filter((part) => has(look, part))
                .map((part) =>
                  COLOURS[part] ? (
                    <Swatches key={part} part={part} colours={COLOURS[part]!} value={look[part]} onChange={(id) => set(part, id)} arrows={!touch && part === arrows} />
                  ) : (
                    <Slider key={`${part}-${body}`} part={part} body={body} value={look[part]} onChange={(id) => set(part, id)} arrows={!touch && part === arrows} />
                  ),
                )}
              </div>
              {/* on a phone the big picture has scrolled away by now: the whole figure, next to the sliders that change it */}
              {BESIDE.has(g.title) && !full && (
                <div className="sm:hidden">
                  <div className={`slot sticky flex justify-center overflow-hidden ${backdrop(look)}`} style={UNDER_HEADER}>
                    <PersonPicture look={shown} size={104} fluid crop={STANDING} />
                  </div>
                </div>
              )}
            </section>
          ))}

          {onKeep && (
            <section aria-label="My characters" className="slot space-y-3 px-3 py-3">
              <h3 className="font-display text-[10px] text-ink">My characters</h3>
              <p className="text-[15px] text-ink-dim">Keep other characters you make here, with a name, to come back to.</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 30))}
                  placeholder="Name"
                  aria-label="Character's name"
                  className="field min-w-0 flex-1"
                />
                <Button size="sm" onClick={() => setName(randomName(body))} aria-label="A random name">
                  🎲 Name
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {editingChar && (
                  <Button
                    size="sm"
                    variant="join"
                    icon="check"
                    busy={busy}
                    onClick={() => void onKeep({ id: editingChar.id, name: name.trim() || editingChar.name, look })}
                  >
                    Save {name.trim() || editingChar.name}
                  </Button>
                )}
                <Button
                  size="sm"
                  icon="plus"
                  busy={busy}
                  onClick={async () => {
                    const id = newId();
                    if (await onKeep({ id, name: name.trim() || randomName(body), look })) setEditing(id);
                  }}
                >
                  Keep as a new character
                </Button>
              </div>
              {cast.length > 0 && (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Kept characters">
                  {cast.map((c) => (
                    <li key={c.id} className={`relative ${editing === c.id ? "outline outline-2 outline-join" : ""}`}>
                      <button
                        type="button"
                        onClick={() => show(shownKept(c))}
                        className="slot flex w-full flex-col items-center gap-1 px-1 py-2 hover:bg-panel-3"
                        aria-label={`Change ${c.name}`}
                      >
                        <PersonPicture look={c.look} view="portrait" size={56} />
                        <span className="w-full truncate text-center text-[14px] text-ink">{c.name}</span>
                      </button>
                      {onLetGo && (
                        <button
                          type="button"
                          onClick={() => {
                            onLetGo(c.id);
                            if (editing === c.id) setEditing(null);
                          }}
                          className="absolute right-0.5 top-0.5 px-1 text-[14px] text-ink-faint hover:text-ink"
                          aria-label={`Let ${c.name} go`}
                        >
                          ✕
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      <div className={full ? "flex flex-wrap items-center justify-end gap-2 border-t-2 border-black px-3 py-2" : "sticky bottom-2 z-10 flex flex-wrap items-center justify-end gap-2 border-2 border-black bg-panel px-3 py-2 shadow-[0_3px_0_#0003]"}>
        {/* on a phone the big picture scrolls away: this one stays in sight while you change things */}
        {!full && (
          <span className="mr-auto flex items-center gap-2 sm:hidden">
            <PersonPicture look={shown} view="portrait" size={48} />
          </span>
        )}
        {onCancel && (
          <Button variant="dark" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="join" icon="check" busy={busy} onClick={() => onSave(look)}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** What a part's row is given besides its choices. */
interface RowProps {
  value: string;
  onChange: (id: string) => void;
  /** The arrow keys change this one now. */
  arrows: boolean;
}

/** A part's name, and the mark of the one the arrow keys change. */
function PartName({ children, arrows }: { children: ReactNode; arrows: boolean }) {
  return (
    <span className="text-[15px] text-ink-dim">
      {children}
      {arrows && (
        <span className="ml-1.5 border border-ink-faint px-1 text-[13px] text-ink" title="The left and right arrow keys change this">
          ← →
        </span>
      )}
    </span>
  );
}

/** One kind of thing (for the body): its name and the choice, a slider, and arrows to step. */
function Slider({ part, body, value, onChange, arrows }: { part: LookPart; body: Sex } & RowProps) {
  const list = useMemo(() => choicesFor(part, body), [part, body]);
  const label = nameOf(part);
  const n = list.length;
  const i = Math.max(0, list.findIndex((c) => c.id === value));
  // the skin slider shows the tones along its track
  const track = part === "skin" ? ({ "--track": `linear-gradient(to right, ${SKINS.map((s) => s.hex).join(", ")})` } as CSSProperties) : undefined;
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <PartName arrows={arrows}>
          {label} <span className="text-ink-faint">({n})</span>
        </PartName>
        <span className="ml-auto text-right text-[15px] text-ink">{list[i]?.name}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="look-step" aria-label={`Previous ${label.toLowerCase()}`} onClick={() => onChange(list[(i - 1 + n) % n].id)}>
          ‹
        </button>
        <input
          type="range"
          data-part={part}
          className="look-range"
          style={track}
          min={0}
          max={n - 1}
          step={1}
          value={i}
          aria-label={label}
          aria-valuetext={list[i]?.name}
          onChange={(e) => onChange(list[Number(e.target.value)].id)}
        />
        <button type="button" className="look-step" aria-label={`Next ${label.toLowerCase()}`} onClick={() => onChange(list[(i + 1) % n].id)}>
          ›
        </button>
      </div>
    </div>
  );
}

/** A row of colours to tap. */
function Swatches({ part, colours, value, onChange, arrows }: { part: LookPart; colours: ColourChoice[] } & RowProps) {
  const label = nameOf(part);
  return (
    <div>
      <div className="flex items-center gap-1.5">
        <PartName arrows={arrows}>{label}</PartName>
        <span className="ml-auto text-right text-[15px] text-ink">{colours.find((c) => c.id === value)?.name}</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {colours.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === value}
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange(c.id)}
            className={`h-7 w-7 border-2 border-black ${c.id === value ? "outline outline-2 outline-offset-1 outline-join" : ""}`}
            style={{ background: c.hex || "linear-gradient(135deg, #fff 46%, #d9484f 46% 54%, #fff 54%)" }}
          />
        ))}
      </div>
    </div>
  );
}

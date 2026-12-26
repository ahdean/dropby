"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { oneOf, useNoteOnLeaving, useRecalled, useRemembered } from "@/lib/remember";
import { useFeedback } from "@/components/ui/Feedback";
import { attribute } from "@/lib/adventure/attributes";
import { aName, formatWait, placeName, workoutWait, type Action, type AdventureState } from "@/lib/adventure/state";
import { building, type BuildingId } from "@/lib/adventure/town";
import { describeCost, homeBoost, shortfall } from "@/lib/adventure/village";
import {
  CATEGORIES,
  COLORS,
  GROUND,
  GROUNDS,
  GROUND_IDS,
  ITEM,
  ITEM_IDS,
  LEVELS,
  LOT_H,
  LOT_W,
  NEEDS,
  NEED_COMFORT,
  TRIMS,
  TRIM_COST,
  WALLS,
  WALL_COST,
  WALL_IDS,
  canHang,
  canPlace,
  defaultLot,
  edgesOf,
  footprint,
  groundCode,
  hEdge,
  inLot,
  improvementCounts,
  layLanding,
  lotComfort,
  missingLanding,
  openLot,
  perimeter,
  stairLinks,
  standable,
  tileId,
  tilesOf,
  trimCode,
  vEdge,
  wallCode,
  type Category,
  type Grid,
  type GroundId,
  type ItemDef,
  type ItemId,
  type PlacedItem,
  type Spot,
  type TrimId,
  type WallId,
} from "@/lib/adventure/home";
import { lookOf } from "@/lib/adventure/looks";
import { useNow } from "../useNow";
import { actsOf } from "@/lib/adventure/acts";
import { useFullWindow } from "../useFullWindow";
import { useTouch } from "../WalkControls";
import { calmDown, warmUp } from "../person-sprites";
import { LiveHud } from "./LiveHud";
import { LotCanvas, type LotPoint } from "./LotCanvas";
import type { Rot } from "./iso";
import { LiveGame } from "./live-game";
import type { Overlay, WallsMode } from "./render";
import { Thumb } from "./Thumb";
import { ColourPicker, OwnPatterns, Workbench } from "./Workbench";

type Mode = "build" | "live";
type Tool = "things" | "room" | "walls" | "floors";
type WallMode = "build" | "paint" | "trim" | "erase";

/** What a thing is for, in a few words. */
export function itemTag(def: ItemDef): string {
  if (def.improve) return `⚙️ ${def.improve.blurb}`;
  if (def.workout) return `💪 Trains ${attribute(def.workout.attribute).name}`;
  if (def.stairs) return "🪜 Up to the next floor";
  if (def.through === "door") return "🚪 Walk through it";
  if (def.through === "window") return "🪟 Lets the light in";
  if (def.comfort) return `🛋️ +${def.comfort} comfort`;
  if (def.tags?.includes("light")) return "💡 Lights a home";
  if (def.tags?.includes("nature")) return "🌳 A garden for a home";
  return "✨ Just for looks";
}

/** The wall lines along a straight line between two corners (across or down, whichever is longer). */
function lineEdges(a: { cx: number; cy: number }, b: { cx: number; cy: number }): number[] {
  const out: number[] = [];
  if (Math.abs(b.cx - a.cx) >= Math.abs(b.cy - a.cy)) {
    if (a.cy > LOT_H) return out;
    for (let x = Math.min(a.cx, b.cx); x < Math.max(a.cx, b.cx); x++) if (x < LOT_W) out.push(hEdge(x, a.cy));
  } else {
    if (a.cx > LOT_W) return out;
    for (let y = Math.min(a.cy, b.cy); y < Math.max(a.cy, b.cy); y++) if (y < LOT_H) out.push(vEdge(a.cx, y));
  }
  return out;
}

/** The tiles in the rectangle between two tiles (on the lot). */
function rectTiles(a: { x: number; y: number }, b: { x: number; y: number }): number[] {
  const out: number[] = [];
  for (let y = Math.max(0, Math.min(a.y, b.y)); y <= Math.min(LOT_H - 1, Math.max(a.y, b.y)); y++)
    for (let x = Math.max(0, Math.min(a.x, b.x)); x <= Math.min(LOT_W - 1, Math.max(a.x, b.x)); x++) out.push(tileId(x, y));
  return out;
}

const NO_WAY_OFF = "These stairs come out nowhere: upstairs needs floor beside the top of them, with no wall or furniture in the way. Turn them round, or move them further into the room.";

/** Where heroes come in: just outside the front door. */
export function doorstep(g: Grid): Spot {
  const door = g.items.find((p) => p.lv === GROUND && ITEM[p.item].through === "door" && p.e === "h");
  if (door) {
    for (const y of [door.y, door.y - 1]) if (standable(g, GROUND, door.x, y) && y >= door.y) return { lv: GROUND, x: door.x, y };
    if (standable(g, GROUND, door.x, door.y)) return { lv: GROUND, x: door.x, y: door.y };
  }
  for (let y = LOT_H - 1; y >= 0; y--) for (let x = 0; x < LOT_W; x++) if (standable(g, GROUND, x, y)) return { lv: GROUND, x, y };
  return { lv: GROUND, x: 0, y: 0 };
}

/**
 * Inside a building, a little like The Sims. The lot (the building and its
 * yard) is seen at an angle and can be turned, zoomed and moved about, with
 * walls cut down so rooms show. Build mode: put things in (turned, in any
 * colour), lay rooms (a floor with walls all round), draw and repaint walls,
 * lay floors and yard, on four levels (a basement, the ground floor and two
 * upstairs, joined by stairs). Live mode: your hero goes where you push the
 * movement keys (or the stick on a phone, or where you tap), through doors
 * and up stairs, and does things with what's in the rooms: sits, eats, reads,
 * watches TV, plays video games, showers, sleeps, exercises (which trains an
 * attribute)… while your friend's hero does the same by itself. Both players
 * can change everything.
 */
export function LotView({
  state,
  me,
  friend,
  plot,
  onAct,
  busy,
  onBack,
  arriving = false,
  startFull = false,
  onFull,
  onLeave,
}: {
  state: AdventureState;
  me: string;
  /** What to call your friend. */
  friend: string;
  plot: number;
  onAct: (action: Action) => Promise<string | null>;
  busy: boolean;
  onBack: () => void;
  /** Your hero has just walked in: start in live mode. */
  arriving?: boolean;
  /** Full screen from the start (walking in from a full-screen village), and hearing when that changes. */
  startFull?: boolean;
  onFull?: (full: boolean) => void;
  /** Walking out to the street. */
  onLeave: () => void;
}) {
  const { toast } = useFeedback();
  const now = useNow();
  const b = state.town[plot] as BuildingId;
  const stored = state.village.lots[String(plot)];
  const grid: Grid = useMemo(() => openLot(stored && stored.b === b ? stored : defaultLot(b)), [stored, b]);
  const isHome = b === "house";
  const hasImprovements = ITEM_IDS.some((id) => ITEM[id].improve?.building === b);
  const b0 = building(b);
  const partner = Object.keys(state.players).find((id) => id !== me) ?? me;

  // (a refresh comes back to the same floor, seen the same way, doing the same)
  const [mode, setMode] = useRemembered<Mode>("lot.mode", arriving ? "live" : "build", { untilClosed: true, read: oneOf(["build", "live"]) });
  const [tool, setTool] = useRemembered<Tool>("lot.tool", "things", { untilClosed: true, read: oneOf(["things", "room", "walls", "floors"]) });
  const [level, setLevel] = useRemembered("lot.level", GROUND, { untilClosed: true, read: (n) => (typeof n === "number" && grid.floor[n] ? n : undefined) });
  const [rot, setRot] = useRemembered<Rot>("lot.turn", 0, { untilClosed: true, read: (n) => ([0, 1, 2, 3] as const).find((x) => x === n) });
  const [walls, setWalls] = useRemembered<WallsMode>("lot.walls", "cut", { untilClosed: true, read: oneOf(["up", "cut", "down"]) });
  const [cat, setCat] = useRemembered<Category>("lot.things", isHome ? "living" : hasImprovements ? "improve" : "decor", { untilClosed: true, read: oneOf(CATEGORIES.map((c) => c.id)) });
  const [choice, setChoice] = useState<ItemId | null>(null);
  const [turn, setTurn] = useState(0);
  const [tint, setTint] = useState<number | null>(null);
  const [pickedUid, setPickedUid] = useState<string | null>(null);
  const [wallMode, setWallMode] = useState<WallMode>("build");
  const [wallStyle, setWallStyle] = useState<WallId>("plain");
  const [wallColor, setWallColor] = useState(0);
  const [floorKind, setFloorKind] = useState<GroundId>("planks");
  const [floorColor, setFloorColor] = useState(16);
  // The village's own patterns (from the workbench), when one is chosen instead.
  const [ownWall, setOwnWall] = useState<number | null>(null);
  const [ownFloor, setOwnFloor] = useState<number | null>(null);
  const [bench, setBench] = useState<{ kind: "wall" | "floor"; slot: number | null } | null>(null);
  const [trimStyle, setTrimStyle] = useState<TrimId>("both");
  const [trimColor, setTrimColor] = useState(1);
  const [untrim, setUntrim] = useState(false);
  const [unfloor, setUnfloor] = useState(false);
  const [drag, setDrag] = useState<{ start: LotPoint; cur: LotPoint } | null>(null);
  const [hover, setHover] = useState<LotPoint | null>(null);

  const picked = pickedUid ? grid.items.find((p) => p.uid === pickedUid) : undefined;
  const comfort = lotComfort(grid);
  // Rooms, and floors off the ground, are always indoor floors (the yard's surfaces are for the yard).
  const indoorOnly = tool === "room" || level !== GROUND;
  const floor = indoorOnly && GROUNDS[floorKind].outdoor ? "planks" : floorKind;
  const floorTint = floor === floorKind ? floorColor : (GROUNDS.planks.tint ?? 16);
  const own = (slot: number | null, kind: "wall" | "floor") => (slot !== null && state.village.styles[slot]?.kind === kind ? slot : null);
  const wallLook = own(ownWall, "wall") !== null ? wallCode("custom", ownWall!) : wallCode(wallStyle, wallColor);
  const floorLook = own(ownFloor, "floor") !== null ? groundCode("custom", ownFloor!) : groundCode(floor, floorTint);

  // --- Living in it -------------------------------------------------------------------------------

  const { box, full, toggle: toggleFull } = useFullWindow<HTMLDivElement>(startFull, onFull);
  const [mine, theirs] = [lookOf(state.players[me]), lookOf(state.players[partner])];
  const spot = useRecalled("lot.spot", (saved) => {
    const p = saved as Spot;
    return grid.floor[p?.lv] && standable(grid, p.lv, Math.round(p.x), Math.round(p.y)) ? { lv: p.lv, x: Math.round(p.x), y: Math.round(p.y) } : undefined;
  });
  const [game] = useState(() => {
    const start = spot ?? doorstep(grid);
    const side = standable(grid, start.lv, start.x + 1, start.y) ? { ...start, x: start.x + 1 } : start;
    return new LiveGame(grid, [{ key: "me", name: "You", look: mine, mine: true }, { key: "friend", name: friend, look: theirs, mine: false }], [start, side]);
  });
  useNoteOnLeaving("lot.spot", () => ({ lv: game.me.lv, x: game.me.x, y: game.me.y }));
  useEffect(() => {
    game.setGrid(grid);
  }, [game, grid]);
  const looks = JSON.stringify([mine, theirs]);
  useEffect(() => {
    game.setPeople([
      { key: "me", name: "You", look: mine, mine: true },
      { key: "friend", name: friend, look: theirs, mine: false },
    ]);
    // (their pictures, ahead of time)
    warmUp(mine, ["stand", "walk"]);
    warmUp(theirs, ["stand", "walk"]);
    return calmDown;
    // the looks are known by their words
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, looks, friend]);
  const live = mode === "live";
  const touch = useTouch();
  useEffect(() => {
    game.play(live);
    return () => game.play(false);
  }, [game, live]);

  /** Your hero starts on something: exercise things train you (once every few hours each). */
  const started = async (uid: string, trains: boolean) => {
    const p = grid.items.find((x) => x.uid === uid);
    const def = p && ITEM[p.item];
    if (!p || !def?.workout || !trains) return;
    const wait = workoutWait(state.players[me], plot, p.uid, Date.now());
    if (wait > 0) return toast(`Just for fun: the ${def.name.toLowerCase()} trains you again in ${formatWait(wait)}.`, "info");
    const line = await onAct({ type: "use", plot, uid: p.uid });
    if (line) toast(line, "success");
  };
  useEffect(() => {
    game.tell((use) => void started(use.uid, use.act.trains ?? false), (lv) => setLevel(lv));
  }); // (every time: what starting something does goes by how things are now)

  // --- Picking things on the lot -------------------------------------------------------------

  const floorThingAt = (lv: number, x: number, y: number): PlacedItem | undefined => {
    const t = tileId(x, y);
    const rank = (p: PlacedItem) => (ITEM[p.item].layer === "floor" ? 0 : 1);
    return [...grid.items].filter((p) => p.lv === lv && ITEM[p.item].layer !== "wall").sort((a, c) => rank(a) - rank(c)).find((p) => tilesOf(p).includes(t));
  };
  const wallThingAt = (lv: number, pt: LotPoint): PlacedItem | undefined => {
    const id = pt.edge.e === "h" ? hEdge(pt.edge.x, pt.edge.y) : vEdge(pt.edge.x, pt.edge.y);
    return grid.items.find((p) => p.lv === lv && ITEM[p.item].layer === "wall" && edgesOf(p).includes(id) && (ITEM[p.item].through || (p.s ?? 1) === pt.edge.s));
  };
  /** The thing drawn at a point, or else the one whose tile (or wall) it is. */
  const thingAt = (pt: LotPoint): PlacedItem | undefined => {
    const { seen } = pt;
    if (seen && "uid" in seen) return grid.items.find((p) => p.uid === seen.uid);
    if (!pt.inside || seen) return undefined;
    return floorThingAt(level, pt.x, pt.y) ?? wallThingAt(level, pt);
  };

  const choose = (id: ItemId | null) => {
    setChoice(id);
    setTurn(0);
    setTint(null);
    setPickedUid(null);
  };

  /** Where a thing being placed would go, from the pointer. */
  const placing = (item: ItemId, pt: LotPoint, r: number, uid?: string): { p: PlacedItem; ok: boolean } => {
    const def = ITEM[item];
    if (def.layer === "wall") {
      const p: PlacedItem = { uid: uid ?? "ghost", item, lv: level, x: pt.edge.x, y: pt.edge.y, e: pt.edge.e, s: pt.edge.s };
      return { p, ok: canHang(grid, item, level, pt.edge.e, pt.edge.x, pt.edge.y, pt.edge.s, uid) };
    }
    const { w, h } = footprint(def, r);
    const p: PlacedItem = { uid: uid ?? "ghost", item, lv: level, x: pt.x - Math.floor((w - 1) / 2), y: pt.y - Math.floor((h - 1) / 2), r };
    return { p, ok: canPlace(grid, item, level, p.x, p.y, r, uid) };
  };

  // --- Pointer handling -----------------------------------------------------------------------

  const drawing = mode === "build" && (tool !== "things" || Boolean(choice) || Boolean(picked));

  /** Your hero takes some stairs, or (when they come out nowhere) floor is laid at the top of them. */
  const stairsTo = async (uid: string, up?: boolean) => {
    if (game.leads(uid)) {
      if (!game.takeStairs(uid, up)) toast("You can't get to the stairs from here.", "error");
      return;
    }
    const p = grid.items.find((x) => x.uid === uid);
    if (!p || busy) return;
    const tiles = missingLanding(grid, p);
    if (!tiles.length) return toast(NO_WAY_OFF, "info");
    const style = grid.floor[p.lv + 1].find((c) => c) || groundCode("planks", 16);
    if (await onAct({ type: "paint", plot, level: p.lv + 1, tool: "floor", tiles, style })) toast("There's floor at the top of the stairs now: up you go.", "success");
  };

  const onTap = async (pt: LotPoint) => {
    if (mode === "live") {
      const thing = thingAt(pt);
      // (the stairs, or the open floor over them)
      const well = pt.inside && !thing && grid.items.find((p) => p.lv === level - 1 && ITEM[p.item].stairs && tilesOf(p).includes(tileId(pt.x, pt.y)));
      const flight = thing && ITEM[thing.item].stairs ? thing : well;
      if (flight) return void stairsTo(flight.uid);
      // (a tap on a wall goes to its foot)
      let to = pt.seen && "foot" in pt.seen ? pt.seen.foot : pt;
      // (and one on something tall to where it stands, not to the floor behind it)
      const tiles = thing && ITEM[thing.item].layer === "floor" ? tilesOf(thing) : [];
      if (tiles.length && !tiles.includes(tileId(to.x, to.y))) to = { x: tiles[0] % LOT_W, y: Math.floor(tiles[0] / LOT_W) };
      if (!thing && !inLot(to.x, to.y)) return;
      const act = thing && game.usual(thing);
      if (act) {
        if (!game.choose(act)) toast("You can't get there from here.", "error");
        return;
      }
      if (!standable(grid, level, to.x, to.y)) return toast(thing ? `There's nothing to do with ${aName(ITEM[thing.item].name)}.` : level === GROUND ? "Nowhere to stand there." : "There's no floor there.", "error");
      if (!game.walk({ lv: level, x: to.x, y: to.y })) toast("You can't get there from here (stairs lead between floors).", "error");
      return;
    }
    if (tool === "things") setPickedUid(thingAt(pt)?.uid ?? null);
  };

  const commit = async (start: LotPoint, end: LotPoint) => {
    if (busy) return;
    if (tool === "walls") {
      const edges = lineEdges(start, end);
      if (edges.length === 0) return;
      if (wallMode === "erase") {
        const there = edges.filter((id) => grid.walls[level][id]);
        if (there.length) await onAct({ type: "paint", plot, level, tool: "erase", edges: there });
        return;
      }
      if (wallMode === "trim") {
        const there = edges.filter((id) => grid.walls[level][id]);
        if (there.length === 0) return toast("Drag along walls to put mouldings on them.", "error");
        await onAct({ type: "paint", plot, level, tool: untrim ? "untrim" : "trim", edges: there, ...(untrim ? {} : { style: trimCode(trimStyle, trimColor) }) });
        return;
      }
      const list = wallMode === "paint" ? edges.filter((id) => grid.walls[level][id]) : edges;
      if (list.length === 0) return toast("Drag along walls to repaint them.", "error");
      await onAct({ type: "paint", plot, level, tool: "wall", edges: list, style: wallLook });
      return;
    }
    if (tool === "room" || tool === "floors") {
      if (!start.inside && !end.inside) return;
      const tiles = rectTiles(start, end);
      if (tool === "floors" && unfloor) await onAct({ type: "paint", plot, level, tool: "unfloor", tiles });
      else await onAct({ type: "paint", plot, level, tool: tool === "room" ? "room" : "floor", tiles, style: floorLook, ...(tool === "room" ? { wall: wallLook } : {}) });
      return;
    }
    // Things.
    if (choice) {
      const g = placing(choice, end, turn);
      if (!g.ok) return toast(ITEM[choice].layer === "wall" ? "That goes on a wall (with room on it)." : "That doesn't fit there.", "error");
      const def = ITEM[choice];
      if (def.stairs && !stairLinks(layLanding({ ...grid, items: [...grid.items, g.p] }, g.p)).some((l) => l.uid === g.p.uid)) toast(NO_WAY_OFF, "info");
      await onAct({ type: "furnish", plot, level, item: choice, x: g.p.x, y: g.p.y, ...(def.layer === "wall" ? { e: g.p.e, s: g.p.s } : { r: turn }), ...(tint !== null && def.tint !== undefined ? { c: tint } : {}) });
      return;
    }
    if (picked) {
      const tapped = start.x === end.x && start.y === end.y;
      const there = thingAt(end);
      if (tapped && there && there.uid !== picked.uid) return setPickedUid(there.uid);
      if (tapped && there?.uid === picked.uid) return;
      const g = placing(picked.item, end, picked.r ?? 0, picked.uid);
      if (!g.ok) return toast("It doesn't fit there.", "error");
      await onAct({ type: "move-item", plot, uid: picked.uid, level, x: g.p.x, y: g.p.y, ...(g.p.e ? { e: g.p.e, s: g.p.s } : {}) });
    }
  };

  // --- What to show over the lot ----------------------------------------------------------------

  const at = drag?.cur ?? hover;
  const overlay: Overlay = {};
  if (mode === "build") {
    if (tool === "things" && choice && at) overlay.ghost = placing(choice, at, turn);
    else if (tool === "things" && picked && drag && (drag.cur.x !== drag.start.x || drag.cur.y !== drag.start.y)) overlay.ghost = placing(picked.item, drag.cur, picked.r ?? 0, picked.uid);
    if (picked) overlay.selected = picked;
    if (tool === "walls" && drag) overlay.edges = { lv: level, ids: lineEdges(drag.start, drag.cur), color: wallMode === "erase" || (wallMode === "trim" && untrim) ? "#d6453a" : COLORS[wallMode === "trim" ? trimColor : wallColor].hex };
    if ((tool === "room" || tool === "floors") && drag) {
      const tiles = rectTiles(drag.start, drag.cur);
      overlay.tiles = { lv: level, ids: tiles, color: tool === "floors" && unfloor ? "#d6453a" : "#ffffff" };
      if (tool === "room") overlay.edges = { lv: level, ids: perimeter(tiles), color: COLORS[wallColor].hex };
    }
    if (!drag && hover?.inside && tool !== "things") overlay.hover = { lv: level, x: hover.x, y: hover.y };
  } else if (hover) {
    const thing = thingAt(hover);
    const to = hover.seen && "foot" in hover.seen ? hover.seen.foot : hover;
    if (thing && actsOf(thing.item).length) overlay.aim = thing;
    else if (inLot(to.x, to.y)) overlay.hover = { lv: level, x: to.x, y: to.y };
  }

  /** Nothing here but walls, doors and windows. */
  const bare = !grid.items.some((p) => ITEM[p.item].layer !== "wall" && actsOf(p.item).length > 0);
  const status =
    mode === "live" && bare
      ? "There's nothing to use in here yet. Add a sofa, a TV, a bed or a shower with Build, then come back and use them."
      : mode === "live"
      ? touch
        ? "Walk with the stick (all the way to run), or tap where to go or what to use."
        : "Walk with the arrow keys or WASD (Shift runs), and press E to use what's near. Or click where to go, or what to use."
      : tool === "walls"
        ? wallMode === "build"
          ? `Drag along the lines between tiles to build a wall (${describeCost(WALL_COST)} a piece). Doors and windows go on walls.`
          : wallMode === "paint"
            ? "Drag along walls to repaint them."
            : wallMode === "trim"
              ? untrim
                ? "Drag along walls to take their mouldings off."
                : `Drag along walls to put up mouldings (${describeCost(TRIM_COST)} a piece; restyling is free). They show on the room side.`
              : "Drag along walls to take them down."
        : tool === "room"
          ? "Drag over an area to make a room: a floor with walls all round."
          : tool === "floors"
            ? unfloor
              ? "Drag over floor to take it away."
              : level === 0
                ? "Drag over the earth to dig out a basement floor."
                : level > GROUND
                  ? "Drag over rooms below to lay an upper floor."
                  : "Drag over an area to cover it."
            : choice
              ? `Tap ${ITEM[choice].layer === "wall" ? "beside a wall" : "a spot"} to put down ${aName(ITEM[choice].name)} (or drag to place it).`
              : picked
                ? `The ${ITEM[picked.item].name.toLowerCase()}: drag it or tap a spot to move it.`
                : "Pick something below, or tap something on the lot to change it. Drag to look around; pinch or scroll to zoom.";

  const tabs = (
    <div className="flex flex-wrap gap-1" role="tablist" aria-label="Build tools">
      {(
        [
          ["things", "🛋️ Things"],
          ["room", "🏠 Room"],
          ["walls", "🧱 Walls"],
          ["floors", "🎨 Floors & yard"],
        ] as [Tool, string][]
      ).map(([id, text]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tool === id}
          onClick={() => {
            setTool(id);
            setChoice(null);
            setPickedUid(null);
          }}
          className={`btn btn-sm tile ${tool === id ? "tile-locked" : "tile-dark"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Village
        </Button>
        <span className="text-ink">
          {b0.emoji} {isHome ? placeName(state, plot) : b0.name}
        </span>
        <span className="ml-auto text-[16px] text-ink-dim">{isHome ? `🛋️ Comfort ${comfort.total} · homes +${Math.round((homeBoost(state.village, state.town) - 1) * 100)}% XP` : b0.blurb}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="tablist" aria-label="Mode">
          {(
            [
              ["build", "🔨 Build"],
              ["live", "🚶 Live"],
            ] as [Mode, string][]
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => {
                setMode(id);
                if (id === "live") setLevel(game.floor);
                setChoice(null);
                setPickedUid(null);
              }}
              className={`btn btn-sm tile ${mode === id ? "tile-locked" : "tile-dark"}`}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Floor">
          {LEVELS.map((name, lv) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={level === lv}
              onClick={() => {
                setLevel(lv);
                setPickedUid(null);
                // (looking at another floor: your hero stays where they are)
                game.watch(false);
              }}
              className={`btn btn-sm tile ${level === lv ? "tile-locked" : "tile-dark"}`}
              title={name}
            >
              {["⬇️ Basement", "🏠 Ground", "2️⃣ Second", "3️⃣ Third"][lv]}
            </button>
          ))}
        </div>
      </div>

      {/* The lot stays in view (under the app's header) while you look through what's below. */}
      <div
        ref={box}
        className={full ? "fixed inset-0 z-[100] flex flex-col gap-1 bg-panel p-1" : "sticky z-20 -mx-1 space-y-1 bg-panel px-1 pb-1"}
        style={full ? { paddingTop: "max(4px, env(safe-area-inset-top))", paddingBottom: "max(4px, env(safe-area-inset-bottom))" } : { top: "calc(var(--app-header-h, 58px) + env(safe-area-inset-top))" }}
      >
        <div className="flex flex-wrap items-center gap-1 text-[14px]">
          {full && (
            <button type="button" className="btn btn-sm tile tile-dark" onClick={onBack}>
              ‹ Village
            </button>
          )}
          <button type="button" className="btn btn-sm tile tile-dark" title="Turn the view left" aria-label="Turn the view left" onClick={() => setRot((r) => ((r + 3) % 4) as Rot)}>
            ↺
          </button>
          <button type="button" className="btn btn-sm tile tile-dark" title="Turn the view right" aria-label="Turn the view right" onClick={() => setRot((r) => ((r + 1) % 4) as Rot)}>
            ↻
          </button>
          <span className="ml-1 text-ink-dim">Walls:</span>
          {(
            [
              ["up", "Up"],
              ["cut", "Cutaway"],
              ["down", "Down"],
            ] as [WallsMode, string][]
          ).map(([id, text]) => (
            <button key={id} type="button" aria-pressed={walls === id} onClick={() => setWalls(id)} className={`btn btn-sm tile ${walls === id ? "tile-locked" : "tile-dark"}`}>
              {text}
            </button>
          ))}
          <button type="button" className="btn btn-sm tile tile-dark ml-auto" aria-pressed={full} aria-label={full ? "Leave full screen" : "Full screen"} title={full ? "Leave full screen (Esc)" : "Full screen"} onClick={toggleFull}>
            {full ? "✕ Close" : <>⛶<span className="hidden sm:inline"> Full screen</span></>}
          </button>
        </div>
        <div className={full ? "relative min-h-0 flex-1" : ""}>
        <LotCanvas
          grid={grid}
          level={level}
          rot={rot}
          walls={walls}
          overlay={overlay}
          game={game}
          playing={live}
          fill={full}
          drag={drawing ? "draw" : "pan"}
          label={`${isHome ? "The house" : `The ${b0.name.toLowerCase()}`} and its yard, ${LEVELS[level].toLowerCase()}`}
          onTap={(pt) => void onTap(pt)}
          onDown={(pt) => setDrag({ start: pt, cur: pt })}
          onMove={(pt) => setDrag((d) => (d && (d.cur.x !== pt.x || d.cur.y !== pt.y || d.cur.cx !== pt.cx || d.cur.cy !== pt.cy || d.cur.edge.e !== pt.edge.e || d.cur.edge.s !== pt.edge.s) ? { ...d, cur: pt } : d))}
          onUp={(pt) => {
            const d = drag;
            setDrag(null);
            if (d) void commit(d.start, pt);
          }}
          onHover={(pt) => setHover((h) => (pt && h && h.x === pt.x && h.y === pt.y && h.cx === pt.cx && h.cy === pt.cy && h.edge.e === pt.edge.e && h.edge.x === pt.edge.x && h.edge.y === pt.edge.y && JSON.stringify(h.seen) === JSON.stringify(pt.seen) ? h : pt))}
          onCancel={() => setDrag(null)}
        >
          {live && <LiveHud game={game} onStuck={() => toast("You can't get there from here.", "error")} onStairs={(uid, up) => void stairsTo(uid, up)} onLeave={onLeave} />}
        </LotCanvas>
        </div>
        <p className="min-h-[1.5em] text-center text-[15px] leading-tight text-ink-dim" role="status">
          {status}
        </p>
      </div>

      {mode === "build" && tabs}

      {mode === "build" && bench && (
        <Workbench
          key={`${bench.kind}:${bench.slot}`}
          state={state}
          kind={bench.kind}
          slot={bench.slot}
          onAct={onAct}
          busy={busy}
          onClose={() => setBench(null)}
          onSaved={(slot) => {
            if (bench.kind === "wall") setOwnWall(slot);
            else setOwnFloor(slot);
            setBench(null);
          }}
        />
      )}

      {mode === "build" && tool === "things" && (
        <>
          {picked ? (
            <PickedPanel state={state} me={me} plot={plot} grid={grid} picked={picked} now={now} busy={busy} onAct={onAct} onDone={() => setPickedUid(null)} />
          ) : choice ? (
            <ChoicePanel state={state} item={choice} turn={turn} tint={tint} onTurn={() => setTurn((r) => (r + 1) % 4)} onTint={setTint} onCancel={() => choose(null)} />
          ) : null}
          <Catalogue state={state} building={b} grid={grid} cat={cat} onCat={setCat} choice={choice} onChoose={(id) => choose(choice === id ? null : id)} />
        </>
      )}

      {mode === "build" && (tool === "walls" || tool === "room") && (
        <section className="space-y-2" aria-label="Walls">
          {tool === "walls" && (
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ["build", "🧱 Build"],
                  ["paint", "🖌️ Repaint"],
                  ["trim", "🪵 Mouldings"],
                  ["erase", "🧽 Take down"],
                ] as [WallMode, string][]
              ).map(([id, text]) => (
                <button key={id} type="button" aria-pressed={wallMode === id} onClick={() => setWallMode(id)} className={`btn btn-sm tile ${wallMode === id ? "tile-locked" : "tile-dark"}`}>
                  {text}
                </button>
              ))}
            </div>
          )}
          {tool === "walls" && wallMode === "trim" && (
            <>
              <div className="label">Moulding</div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(TRIMS) as TrimId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    title={TRIMS[id].name}
                    aria-pressed={trimStyle === id && !untrim}
                    onClick={() => {
                      setTrimStyle(id);
                      setUntrim(false);
                    }}
                    className={`flex w-[76px] flex-col items-center border-2 p-1 ${trimStyle === id && !untrim ? "border-locked" : "border-black"}`}
                  >
                    <TrimSwatch id={id} color={trimColor} />
                    <span className="text-[12px] leading-tight text-ink">{TRIMS[id].name}</span>
                  </button>
                ))}
              </div>
              <ColourPicker label="Moulding colour" value={trimColor} onPick={setTrimColor} />
              <button type="button" aria-pressed={untrim} onClick={() => setUntrim((u) => !u)} className={`btn btn-sm tile ${untrim ? "tile-locked" : "tile-dark"}`}>
                🧽 Take mouldings off
              </button>
            </>
          )}
          {(tool === "room" || wallMode === "build" || wallMode === "paint") && (
            <>
              <div className="label">{tool === "room" ? "The room's walls" : "Wall style"}</div>
              <div className="flex flex-wrap gap-1">
                {WALL_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    title={WALLS[id].name}
                    aria-pressed={wallStyle === id && ownWall === null}
                    onClick={() => {
                      setWallStyle(id);
                      setOwnWall(null);
                    }}
                    className={`flex w-[68px] flex-col items-center border-2 p-1 ${wallStyle === id && ownWall === null ? "border-locked" : "border-black"}`}
                  >
                    <WallSwatch id={id} color={WALLS[id].tint !== undefined ? wallColor : 0} />
                    <span className="text-[12px] leading-tight text-ink">{WALLS[id].name}</span>
                  </button>
                ))}
              </div>
              {ownWall === null && WALLS[wallStyle].tint !== undefined && <ColourPicker label="Wall colour" value={wallColor} onPick={setWallColor} />}
              <OwnPatterns state={state} kind="wall" chosen={own(ownWall, "wall")} onChoose={setOwnWall} onDesign={(slot) => setBench({ kind: "wall", slot })} />
            </>
          )}
          {tool === "room" && (
            <FloorPicker
              level={level}
              kind={floor}
              color={floorTint}
              onKind={(k) => {
                setFloorKind(k);
                setOwnFloor(null);
              }}
              onColor={setFloorColor}
              indoorOnly
              ownChosen={own(ownFloor, "floor") !== null}
            />
          )}
          {tool === "room" && <OwnPatterns state={state} kind="floor" chosen={own(ownFloor, "floor")} onChoose={setOwnFloor} onDesign={(slot) => setBench({ kind: "floor", slot })} />}
          {tool === "room" && <p className="text-[15px] text-ink-faint">Walls cost {describeCost(WALL_COST)} a piece; walls that are already there are repainted. Floors are free.</p>}
        </section>
      )}

      {mode === "build" && tool === "floors" && (
        <section className="space-y-2" aria-label="Floors and yard">
          <FloorPicker
            level={level}
            kind={floor}
            color={floorTint}
            onKind={(k) => {
              setFloorKind(k);
              setUnfloor(false);
              setOwnFloor(null);
            }}
            onColor={setFloorColor}
            indoorOnly={indoorOnly}
            ownChosen={own(ownFloor, "floor") !== null}
          />
          <OwnPatterns
            state={state}
            kind="floor"
            chosen={own(ownFloor, "floor")}
            onChoose={(slot) => {
              setOwnFloor(slot);
              setUnfloor(false);
            }}
            onDesign={(slot) => setBench({ kind: "floor", slot })}
          />
          {level !== GROUND && (
            <button type="button" aria-pressed={unfloor} onClick={() => setUnfloor((u) => !u)} className={`btn btn-sm tile ${unfloor ? "tile-locked" : "tile-dark"}`}>
              🧽 Take floor away
            </button>
          )}
          <p className="text-[15px] text-ink-faint">
            {level === 0 ? "The basement is earth until you dig out a floor. " : level > GROUND ? "Upper floors can go over rooms on the floor below. " : ""}Floors are free to change. Put in stairs (in Things) to walk between floors.
          </p>
        </section>
      )}

      <Workouts state={state} me={me} plot={plot} grid={grid} now={now} busy={busy} onAct={onAct} />

      {isHome ? (
        <section className="slot space-y-1 px-3 py-2" aria-label="What this home needs">
          <div className="text-ink">
            What a home needs <span className="text-[15px] text-ink-dim">(+{NEED_COMFORT} comfort each)</span>
          </div>
          <ul className="grid gap-x-3 sm:grid-cols-2">
            {NEEDS.map((n) => {
              const met = comfort.needs.includes(n.id);
              return (
                <li key={n.id} className={`text-[16px] ${met ? "text-ink" : "text-ink-faint"}`}>
                  {met ? "✅" : "⬜"} {n.emoji} {n.name}
                  {!met && <span className="text-[14px]">: {n.hint}</span>}
                </li>
              );
            })}
          </ul>
          <div className="text-[15px] text-ink-dim">
            Furniture {comfort.items} + needs {comfort.needs.length * NEED_COMFORT} = comfort {comfort.total}, on every floor. Every 10 comfort across your homes is 2% more XP (up to 30%).
          </div>
        </section>
      ) : (
        hasImprovements && (
          <section className="slot space-y-1 px-3 py-2" aria-label="Improvements here">
            <div className="text-ink">Improvements</div>
            {ITEM_IDS.filter((id) => ITEM[id].improve?.building === b).map((id) => {
              const n = improvementCounts(grid, b).find(([x]) => x === id)?.[1] ?? 0;
              const imp = ITEM[id].improve!;
              return (
                <div key={id} className={`text-[16px] ${n ? "text-ink" : "text-ink-faint"}`}>
                  {n ? "✅" : "⬜"} {ITEM[id].name} ({n} of {imp.max}): {imp.blurb}
                </div>
              );
            })}
          </section>
        )
      )}
    </div>
  );
}

function FloorPicker({ level, kind, color, onKind, onColor, indoorOnly, ownChosen = false }: { level: number; kind: GroundId; color: number; onKind: (k: GroundId) => void; onColor: (c: number) => void; indoorOnly?: boolean; ownChosen?: boolean }) {
  const groups: [string, boolean][] = indoorOnly ? [["Floors", false]] : [
    ["Floors", false],
    ["Yard", true],
  ];
  void level;
  return (
    <div className="space-y-2">
      {groups.map(([label, outdoor]) => (
        <div key={label}>
          <div className="label">{label}</div>
          <div className="flex flex-wrap gap-1">
            {GROUND_IDS.filter((id) => GROUNDS[id].outdoor === outdoor)
              .map((id) => (
                <button
                  key={id}
                  type="button"
                  title={GROUNDS[id].name}
                  aria-pressed={kind === id && !ownChosen}
                  onClick={() => {
                    onKind(id);
                    if (GROUNDS[id].tint !== undefined && kind !== id) onColor(GROUNDS[id].tint!);
                  }}
                  className={`flex w-[68px] flex-col items-center border-2 p-1 ${kind === id && !ownChosen ? "border-locked" : "border-black"}`}
                >
                  <FloorSwatch id={id} color={kind === id ? color : (GROUNDS[id].tint ?? 0)} />
                  <span className="text-[12px] leading-tight text-ink">{GROUNDS[id].name}</span>
                </button>
              ))}
          </div>
        </div>
      ))}
      {!ownChosen && GROUNDS[kind].tint !== undefined && <ColourPicker label="Floor colour" value={color} onPick={onColor} />}
    </div>
  );
}

/** A floor's look, as a little patch of tiles. */
function FloorSwatch({ id, color }: { id: GroundId; color: number }) {
  const c = COLORS[color]?.hex ?? COLORS[0].hex;
  const fixed: Partial<Record<GroundId, [string, string]>> = {
    grass: ["#7fb35a", "#689c46"],
    meadow: ["#86b85e", "#f2c94c"],
    gravel: ["#cbb88e", "#a8946a"],
    paving: ["#bdb8ae", "#9a958c"],
    soil: ["#7a5236", "#694530"],
    sand: ["#e8d49a", "#d4bc80"],
    water: ["#4f98d4", "#8cc4ef"],
    deck: ["#b08050", "#8a6038"],
  };
  const [a, d] = fixed[id] ?? [c, id === "checks" ? "#f4f0e8" : "#00000033"];
  const pattern =
    id === "checks"
      ? `conic-gradient(${a} 0 25%, ${d} 0 50%, ${a} 0 75%, ${d} 0) 0 0 / 50% 50%`
      : id === "planks" || id === "deck"
        ? `repeating-linear-gradient(0deg, ${a} 0 7px, ${d} 7px 8px)`
        : id === "tiles" || id === "paving" || id === "stone"
          ? `linear-gradient(${d} 1px, transparent 1px) 0 0 / 12px 12px, linear-gradient(90deg, ${d} 1px, ${a} 1px) 0 0 / 12px 12px`
          : id === "parquet"
            ? `repeating-linear-gradient(45deg, ${a} 0 5px, ${d} 5px 6px)`
            : `radial-gradient(${d} 1.2px, ${a} 1.5px) 0 0 / 8px 8px`;
  return <span className="block h-9 w-9 border border-black/40" style={{ background: pattern }} aria-hidden="true" />;
}

/** A moulding's look on a little piece of wall. */
function TrimSwatch({ id, color }: { id: TrimId; color: number }) {
  const c = COLORS[color]?.hex ?? COLORS[1].hex;
  const parts = TRIMS[id].parts;
  return (
    <span className="relative block h-9 w-9 border border-black/40 bg-[#c9b8a0]" aria-hidden="true">
      {parts.includes("crown") && <span className="absolute inset-x-0 top-0 h-[5px]" style={{ background: c, boxShadow: "0 1px 0 #0004" }} />}
      {parts.includes("picture") && <span className="absolute inset-x-0 top-[9px] h-[2px]" style={{ background: c }} />}
      {parts.includes("panels") && <span className="absolute inset-x-[3px] bottom-[8px] top-[21px] border-2" style={{ borderColor: c }} />}
      {parts.includes("chair") && <span className="absolute inset-x-0 top-[18px] h-[3px]" style={{ background: c }} />}
      {parts.includes("skirting") && <span className="absolute inset-x-0 bottom-0 h-[6px]" style={{ background: c, boxShadow: "0 -1px 0 #0004" }} />}
    </span>
  );
}

function WallSwatch({ id, color }: { id: WallId; color: number }) {
  const c = id === "hedge" ? "#3f7a32" : (COLORS[color]?.hex ?? COLORS[0].hex);
  const lines: Partial<Record<WallId, string>> = {
    stripes: `repeating-linear-gradient(90deg, ${c} 0 5px, #00000026 5px 9px)`,
    dots: `radial-gradient(#00000033 1.5px, ${c} 2px) 0 0 / 9px 9px`,
    flowers: `radial-gradient(#f2c94c 1px, #00000030 2px, ${c} 2.5px) 0 0 / 12px 12px`,
    panels: `repeating-linear-gradient(90deg, ${c} 0 8px, #00000030 8px 9px)`,
    brick: `linear-gradient(#ffffff55 1px, transparent 1px) 0 0 / 100% 7px, ${c}`,
    stone: `linear-gradient(#00000033 1.5px, transparent 1.5px) 0 0 / 100% 10px, ${c}`,
    logs: `repeating-linear-gradient(0deg, ${c} 0 7px, #00000033 7px 9px)`,
    fence: `repeating-linear-gradient(90deg, ${c} 0 5px, #7fb35a 5px 9px)`,
    hedge: `radial-gradient(#6bbf59 2px, ${c} 3px) 0 0 / 8px 8px`,
  };
  return <span className="block h-9 w-9 border border-black/40" style={{ background: lines[id] ?? c }} aria-hidden="true" />;
}

function Catalogue({ state, building: b, grid, cat, onCat, choice, onChoose }: { state: AdventureState; building: BuildingId; grid: Grid; cat: Category; onCat: (c: Category) => void; choice: ItemId | null; onChoose: (id: ItemId) => void }) {
  const cats = CATEGORIES.filter((c) => c.id !== "improve" || ITEM_IDS.some((id) => ITEM[id].improve?.building === b));
  const ordered = b === "house" ? cats : [...cats.filter((c) => c.id === "improve"), ...cats.filter((c) => c.id !== "improve")];
  const items = ITEM_IDS.filter((id) => ITEM[id].cat === cat && (!ITEM[id].improve || ITEM[id].improve!.building === b));
  return (
    <section className="space-y-2" aria-label="Things to put in">
      <div className="flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Kinds of things">
        {ordered.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} onClick={() => onCat(c.id)} className={`btn btn-sm tile shrink-0 ${cat === c.id ? "tile-locked" : "tile-dark"}`}>
            {c.emoji} {c.name}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {items.map((id) => {
          const def = ITEM[id];
          const missing = shortfall(def.cost, state.village, state.coins);
          const count = def.improve ? grid.items.filter((p) => p.item === id).length : 0;
          const full = def.improve ? count >= def.improve.max : false;
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onChoose(id)}
                aria-pressed={choice === id}
                title={missing ? `Short of ${missing}` : undefined}
                className={`tile flex h-full w-full items-start gap-1.5 px-1.5 py-1 text-left ${choice === id ? "tile-locked" : missing || full ? "tile-dark opacity-55" : "tile-dark"}`}
              >
                <Thumb item={id} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-tight text-ink">{def.name}</span>
                  <span className="block text-[12px] leading-tight text-ink-dim">{describeCost(def.cost)}</span>
                  <span className="block text-[12px] leading-tight text-ink-faint">
                    {itemTag(def)}
                    {def.improve ? ` (${count} of ${def.improve.max})` : ""}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ChoicePanel({ state, item, turn, tint, onTurn, onTint, onCancel }: { state: AdventureState; item: ItemId; turn: number; tint: number | null; onTurn: () => void; onTint: (i: number) => void; onCancel: () => void }) {
  const def = ITEM[item];
  const missing = shortfall(def.cost, state.village, state.coins);
  return (
    <div className="slot flex flex-wrap items-start gap-3 px-3 py-2">
      <Thumb item={item} color={tint ?? undefined} size={56} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-ink">
          {def.name} <span className="text-[15px] text-ink-dim">· {describeCost(def.cost)}</span>
        </div>
        <div className="text-[15px] text-ink-dim">{itemTag(def)}</div>
        {missing && <div className="text-[14px] text-danger">Short of {missing}</div>}
        {def.tint !== undefined && <ColourPicker label="Colour" value={tint ?? def.tint} onPick={onTint} />}
      </div>
      <div className="flex flex-wrap gap-1">
        {def.layer !== "wall" && (
          <Button size="sm" variant="dark" onClick={onTurn}>
            ↻ Turn{turn ? ` (${turn * 90}°)` : ""}
          </Button>
        )}
        <Button size="sm" variant="dark" icon="x" onClick={onCancel}>
          Stop
        </Button>
      </div>
    </div>
  );
}

function PickedPanel({ state, me, plot, grid, picked, now, busy, onAct, onDone }: { state: AdventureState; me: string; plot: number; grid: Grid; picked: PlacedItem; now: number; busy: boolean; onAct: (action: Action) => Promise<string | null>; onDone: () => void }) {
  const { toast } = useFeedback();
  const def = ITEM[picked.item];
  const r = picked.r ?? 0;
  const canTurn = def.layer !== "wall" && canPlace(grid, picked.item, picked.lv, picked.x, picked.y, (r + 1) % 4, picked.uid);
  const canFlip = def.layer === "wall" && !def.through && canHang(grid, picked.item, picked.lv, picked.e!, picked.x, picked.y, picked.s === -1 ? 1 : -1, picked.uid);
  const wait = def.workout ? workoutWait(state.players[me], plot, picked.uid, now) : 0;
  return (
    <div className="slot space-y-2 px-3 py-2">
      <div className="flex flex-wrap items-start gap-3">
        <Thumb item={picked.item} color={picked.c} size={56} />
        <div className="min-w-0 flex-1">
          <div className="text-ink">
            {def.name} <span className="text-[14px] text-ink-dim">· {LEVELS[picked.lv].toLowerCase()}</span>
          </div>
          <div className="text-[15px] text-ink-dim">{itemTag(def)}</div>
        </div>
      </div>
      {def.tint !== undefined && <ColourPicker label="Colour" value={picked.c ?? def.tint} onPick={(c) => void onAct({ type: "recolor", plot, uid: picked.uid, c })} />}
      <div className="flex flex-wrap gap-1">
        {def.workout && (
          <Button
            size="sm"
            variant="join"
            disabled={busy || wait > 0}
            onClick={async () => {
              const line = await onAct({ type: "use", plot, uid: picked.uid });
              if (line) toast(line, "success");
            }}
          >
            {wait > 0 ? `💪 Rested in ${formatWait(wait)}` : `💪 Work out (+${attribute(def.workout.attribute).name})`}
          </Button>
        )}
        {def.layer !== "wall" && (
          <Button size="sm" variant="dark" disabled={busy || !canTurn} title={canTurn ? undefined : "No room to turn it here"} onClick={() => void onAct({ type: "move-item", plot, uid: picked.uid, x: picked.x, y: picked.y, r: (r + 1) % 4 })}>
            ↻ Turn
          </Button>
        )}
        {def.layer === "wall" && !def.through && (
          <Button size="sm" variant="dark" disabled={busy || !canFlip} onClick={() => void onAct({ type: "move-item", plot, uid: picked.uid, x: picked.x, y: picked.y, e: picked.e, s: picked.s === -1 ? 1 : -1 })}>
            ⇄ Other side of the wall
          </Button>
        )}
        <Button
          size="sm"
          variant="dark"
          busy={busy}
          onClick={async () => {
            await onAct({ type: "remove-item", plot, uid: picked.uid });
            onDone();
          }}
        >
          {picked.free ? "Take it away" : `Take it away (get back ${describeCost(def.cost)})`}
        </Button>
        <Button size="sm" variant="join" icon="check" onClick={onDone}>
          Done
        </Button>
      </div>
    </div>
  );
}

/** The exercise things here, ready to use (or resting). */
function Workouts({ state, me, plot, grid, now, busy, onAct }: { state: AdventureState; me: string; plot: number; grid: Grid; now: number; busy: boolean; onAct: (action: Action) => Promise<string | null> }) {
  const { toast } = useFeedback();
  const gym = grid.items.filter((p) => ITEM[p.item].workout);
  if (gym.length === 0) return null;
  return (
    <section className="slot space-y-1 px-3 py-2" aria-label="Exercise">
      <div className="text-ink">💪 Exercise here</div>
      <p className="text-[15px] text-ink-dim">Each can be used once every few hours, by each of you (in Live mode, tap it to walk over and use it).</p>
      <ul className="space-y-1">
        {gym.map((p) => {
          const def = ITEM[p.item];
          const wait = workoutWait(state.players[me], plot, p.uid, now);
          return (
            <li key={p.uid} className="flex flex-wrap items-center gap-2">
              <Thumb item={p.item} color={p.c} size={36} />
              <span className="flex-1 text-[16px] text-ink">
                {def.name} <span className="text-ink-dim">· +{def.workout!.points} {attribute(def.workout!.attribute).name} training · {LEVELS[p.lv].toLowerCase()}</span>
              </span>
              <Button
                size="sm"
                variant={wait > 0 ? "dark" : "join"}
                disabled={busy || wait > 0}
                onClick={async () => {
                  const line = await onAct({ type: "use", plot, uid: p.uid });
                  if (line) toast(line, "success");
                }}
              >
                {wait > 0 ? `Rested in ${formatWait(wait)}` : "Work out"}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}


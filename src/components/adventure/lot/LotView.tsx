"use client";

import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { attribute } from "@/lib/adventure/attributes";
import { aName, formatWait, placeName, workoutWait, type Action, type AdventureState } from "@/lib/adventure/state";
import { building, type BuildingId } from "@/lib/adventure/town";
import { describeCost, homeBoost, shortfall } from "@/lib/adventure/village";
import {
  CATEGORIES,
  COLORS,
  GROUNDS,
  ITEM,
  ITEM_IDS,
  LOT_H,
  LOT_W,
  NEEDS,
  NEED_COMFORT,
  WALLS,
  WALL_COST,
  canPlace,
  defaultLot,
  footprint,
  groundCode,
  hasWall,
  improvementCounts,
  lotComfort,
  tilesOf,
  wallCode,
  type Category,
  type GroundId,
  type ItemDef,
  type ItemId,
  type Lot,
  type PlacedItem,
  type WallId,
} from "@/lib/adventure/home";
import { useNow } from "../useNow";
import { GroundLayer, GroundSwatch, ItemPicture, Placed, T, WallLayer, WallSwatch, sortForDrawing } from "./art";

type Tool = "things" | "walls" | "ground";
type WallMode = "build" | "paint" | "erase";
type Pt = { x: number; y: number };

/** What a thing is for, in a few words. */
export function itemTag(def: ItemDef): string {
  if (def.improve) return `⚙️ ${def.improve.blurb}`;
  if (def.workout) return `💪 Trains ${attribute(def.workout.attribute).name}`;
  if (def.comfort) return `🛋️ +${def.comfort} comfort`;
  if (def.tags?.includes("light")) return "💡 Lights a home";
  if (def.tags?.includes("nature")) return "🌳 A garden for a home";
  return "✨ Just for looks";
}

/** The tiles along a straight line from a to b (across or down, whichever is longer). */
function lineTiles(a: Pt, b: Pt): number[] {
  const out: number[] = [];
  if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push(a.y * LOT_W + x);
  else for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) out.push(y * LOT_W + a.x);
  return out;
}

/** The tiles in the rectangle from a to b. */
function rectTiles(a: Pt, b: Pt): number[] {
  const out: number[] = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push(y * LOT_W + x);
  return out;
}

/**
 * Inside a building, a little like The Sims' build and buy mode. The lot is
 * the building in the middle of its yard. Things: pick something from the
 * catalogue, turn it and choose its colour, then tap (or drag) where it goes;
 * tap something to move, turn, recolour or take it away (getting back what it
 * cost), or to work out on it. Walls: drag along a line to build walls, or
 * repaint or take them away. Floors & yard: drag over an area to lay floor,
 * lawn, paths, flowers or water. Both players can change everything.
 */
export function LotView({
  state,
  me,
  plot,
  onAct,
  busy,
  onBack,
}: {
  state: AdventureState;
  me: string;
  plot: number;
  onAct: (action: Action) => Promise<string | null>;
  busy: boolean;
  onBack: () => void;
}) {
  const { toast } = useFeedback();
  const now = useNow();
  const b = state.town[plot] as BuildingId;
  const stored = state.village.lots[String(plot)];
  const lot: Lot = useMemo(() => (stored && stored.b === b ? stored : defaultLot(b)), [stored, b]);
  const isHome = b === "house";
  const hasImprovements = ITEM_IDS.some((id) => ITEM[id].improve?.building === b);

  const [tool, setTool] = useState<Tool>("things");
  const [cat, setCat] = useState<Category>(isHome ? "living" : hasImprovements ? "improve" : "decor");
  const [choice, setChoice] = useState<ItemId | null>(null);
  const [turn, setTurn] = useState(0);
  const [tint, setTint] = useState<number | null>(null);
  const [pickedUid, setPickedUid] = useState<string | null>(null);
  const [wallMode, setWallMode] = useState<WallMode>("build");
  const [wallStyle, setWallStyle] = useState<WallId>("plain");
  const [wallColor, setWallColor] = useState(0);
  const [groundKind, setGroundKind] = useState<GroundId>("grass");
  const [groundColor, setGroundColor] = useState(16);
  const [drag, setDrag] = useState<{ start: Pt; cur: Pt; offset: Pt } | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const picked = pickedUid ? lot.items.find((p) => p.uid === pickedUid) : undefined;
  const sorted = useMemo(() => sortForDrawing(lot.items), [lot.items]);
  const comfort = lotComfort(lot);
  const b0 = building(b);

  const choose = (id: ItemId | null) => {
    setChoice(id);
    setTurn(0);
    setTint(null);
    setPickedUid(null);
  };
  const switchTool = (t: Tool) => {
    setTool(t);
    setChoice(null);
    setPickedUid(null);
  };

  /** The thing on top at a tile: furniture, then wall things, then rugs. */
  const itemAt = (t: Pt): PlacedItem | undefined => {
    const i = t.y * LOT_W + t.x;
    const rank = (p: PlacedItem) => (ITEM[p.item].layer === "floor" ? 0 : ITEM[p.item].layer === "wall" ? 1 : 2);
    return [...lot.items].sort((a, c) => rank(a) - rank(c)).find((p) => tilesOf(p).includes(i));
  };

  const tileOf = (e: ReactPointerEvent): Pt | null => {
    const box = svg.current?.getBoundingClientRect();
    if (!box) return null;
    const x = Math.floor(((e.clientX - box.left) / box.width) * LOT_W);
    const y = Math.floor(((e.clientY - box.top) / box.height) * LOT_H);
    return x >= 0 && y >= 0 && x < LOT_W && y < LOT_H ? { x, y } : null;
  };

  const choiceSize = choice ? footprint(ITEM[choice], turn) : null;
  /** Something is being placed or moved, or walls or floors drawn: drags draw rather than scroll. */
  const drawing = tool !== "things" || Boolean(choice) || Boolean(picked);

  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (busy) return;
    const t = tileOf(e);
    if (!t) return;
    if (drawing) e.currentTarget.setPointerCapture(e.pointerId);
    let offset = { x: 0, y: 0 };
    if (tool === "things" && choiceSize) offset = { x: Math.floor((choiceSize.w - 1) / 2), y: Math.floor((choiceSize.h - 1) / 2) };
    else if (tool === "things" && picked) {
      const size = footprint(ITEM[picked.item], picked.r);
      const inside = t.x >= picked.x && t.x < picked.x + size.w && t.y >= picked.y && t.y < picked.y + size.h;
      offset = inside ? { x: t.x - picked.x, y: t.y - picked.y } : { x: Math.floor((size.w - 1) / 2), y: Math.floor((size.h - 1) / 2) };
    }
    setDrag({ start: t, cur: t, offset });
  };

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const t = tileOf(e);
    if (!t) return;
    if (!hover || hover.x !== t.x || hover.y !== t.y) setHover(t);
    if (drag && (drag.cur.x !== t.x || drag.cur.y !== t.y)) setDrag({ ...drag, cur: t });
  };

  const onUp = async (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag;
    setDrag(null);
    if (!d || busy) return;
    const end = tileOf(e) ?? d.cur;
    if (tool === "walls") {
      let tiles = lineTiles(d.start, end);
      if (wallMode === "paint") {
        tiles = tiles.filter((i) => hasWall(lot, i));
        if (tiles.length === 0) return toast("Drag over walls to repaint them.", "error");
      }
      if (wallMode === "erase") {
        tiles = tiles.filter((i) => hasWall(lot, i));
        if (tiles.length === 0) return;
        await onAct({ type: "paint", plot, tool: "erase", tiles });
        return;
      }
      await onAct({ type: "paint", plot, tool: "wall", tiles, style: wallCode(wallStyle, wallColor) });
      return;
    }
    if (tool === "ground") {
      const tiles = rectTiles(d.start, end).filter((i) => !hasWall(lot, i));
      if (tiles.length) await onAct({ type: "paint", plot, tool: "ground", tiles, style: groundCode(groundKind, groundColor) });
      return;
    }
    if (choice) {
      const at = { x: end.x - d.offset.x, y: end.y - d.offset.y };
      if (!canPlace(lot, choice, at.x, at.y, turn)) return toast(ITEM[choice].layer === "wall" ? "That goes on a wall." : "That doesn't fit there.", "error");
      const def = ITEM[choice];
      await onAct({ type: "furnish", plot, item: choice, x: at.x, y: at.y, r: turn, ...(tint !== null && def.tint !== undefined ? { c: tint } : {}) });
      return;
    }
    const tapped = d.start.x === end.x && d.start.y === end.y;
    const there = itemAt(end);
    if (picked) {
      if (tapped && there && there.uid !== picked.uid) return setPickedUid(there.uid);
      const at = { x: end.x - d.offset.x, y: end.y - d.offset.y };
      if (at.x === picked.x && at.y === picked.y) return;
      if (!canPlace(lot, picked.item, at.x, at.y, picked.r ?? 0, picked.uid)) return toast("It doesn't fit there.", "error");
      await onAct({ type: "move-item", plot, uid: picked.uid, x: at.x, y: at.y });
      return;
    }
    if (tapped) setPickedUid(there ? there.uid : null);
  };

  // What to preview over the lot.
  const at = drag?.cur ?? hover;
  let ghost: { item: ItemId; x: number; y: number; r: number; c?: number; ok: boolean } | null = null;
  if (tool === "things" && choice && at) {
    const o = drag?.offset ?? (choiceSize ? { x: Math.floor((choiceSize.w - 1) / 2), y: Math.floor((choiceSize.h - 1) / 2) } : { x: 0, y: 0 });
    const g = { x: at.x - o.x, y: at.y - o.y };
    ghost = { item: choice, ...g, r: turn, c: tint ?? undefined, ok: canPlace(lot, choice, g.x, g.y, turn) };
  } else if (tool === "things" && picked && drag && (drag.cur.x !== drag.start.x || drag.cur.y !== drag.start.y)) {
    const g = { x: drag.cur.x - drag.offset.x, y: drag.cur.y - drag.offset.y };
    ghost = { item: picked.item, ...g, r: picked.r ?? 0, c: picked.c, ok: canPlace(lot, picked.item, g.x, g.y, picked.r ?? 0, picked.uid) };
  }
  const strokeTiles = drag && tool === "walls" ? lineTiles(drag.start, drag.cur) : drag && tool === "ground" ? rectTiles(drag.start, drag.cur) : tool !== "things" && hover ? [hover.y * LOT_W + hover.x] : [];
  const strokeFill = tool === "walls" ? (wallMode === "erase" ? "#d6453a" : WALLS[wallStyle].tint !== undefined ? COLORS[wallColor].hex : "#3f7a32") : GROUNDS[groundKind].tint !== undefined ? COLORS[groundColor].hex : "#ffffff";

  const status =
    tool === "walls"
      ? wallMode === "build"
        ? `Drag along a line to build a wall (${describeCost(WALL_COST)} a tile; doors and windows go on walls).`
        : wallMode === "paint"
          ? "Drag along walls to repaint them."
          : "Drag along walls to take them down."
      : tool === "ground"
        ? "Drag over an area to cover it."
        : choice
          ? `Tap ${ITEM[choice].layer === "wall" ? "a wall" : "a spot"} to put down ${aName(ITEM[choice].name)} (or drag to place it).`
          : picked
            ? `The ${ITEM[picked.item].name.toLowerCase()}: drag it or tap a spot to move it.`
            : "Pick something below and put it on the lot, or tap something to change it.";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Village
        </Button>
        <span className="text-ink">
          {b0.emoji} {isHome ? placeName(state, plot) : b0.name}
        </span>
        <span className="ml-auto text-[16px] text-ink-dim">
          {isHome ? `🛋️ Comfort ${comfort.total} · homes +${Math.round((homeBoost(state.village, state.town) - 1) * 100)}% XP` : b0.blurb}
        </span>
      </div>

      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Build tools">
        {(
          [
            ["things", "🛋️ Things"],
            ["walls", "🧱 Walls"],
            ["ground", "🎨 Floors & yard"],
          ] as [Tool, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tool === id} onClick={() => switchTool(id)} className={`btn btn-sm tile ${tool === id ? "tile-locked" : "tile-dark"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* The lot stays in view (under the app's header) while you look through the catalogue below. */}
      <div className="sticky z-20 -mx-1 bg-panel px-1 pb-1" style={{ top: "calc(var(--app-header-h, 60px) + env(safe-area-inset-top))" }}>
      <div className="mx-auto w-full max-w-[560px] border-4 border-black bg-black">
        <svg
          ref={svg}
          viewBox={`0 0 ${LOT_W * T} ${LOT_H * T}`}
          className="block w-full cursor-pointer select-none"
          style={{ touchAction: drawing ? "none" : "pan-y" }}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`The ${isHome ? "house" : b0.name.toLowerCase()} and its yard`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={(e) => void onUp(e)}
          onPointerCancel={() => setDrag(null)}
          onPointerLeave={() => setHover(null)}
        >
          <GroundLayer ground={lot.ground} walls={lot.walls} />
          {sorted
            .filter((p) => ITEM[p.item].layer === "rug")
            .map((p) => (
              <g key={p.uid} opacity={ghost && picked?.uid === p.uid ? 0.4 : 1}>
                <Placed p={p} />
              </g>
            ))}
          <WallLayer walls={lot.walls} />
          {sorted
            .filter((p) => ITEM[p.item].layer !== "rug")
            .map((p) => (
              <g key={p.uid} opacity={ghost && picked?.uid === p.uid ? 0.4 : 1}>
                <Placed p={p} />
              </g>
            ))}
          {picked && (
            <rect
              x={picked.x * T + 0.5}
              y={picked.y * T + 0.5}
              width={footprint(ITEM[picked.item], picked.r).w * T - 1}
              height={footprint(ITEM[picked.item], picked.r).h * T - 1}
              fill="none"
              stroke="#f2c94c"
              strokeWidth={1}
            />
          )}
          {strokeTiles.map((i) => (
            <rect key={`k${i}`} x={(i % LOT_W) * T} y={Math.floor(i / LOT_W) * T} width={T} height={T} fill={strokeFill} opacity={0.55} stroke="#ffffff" strokeWidth={0.4} />
          ))}
          {ghost && (
            <g opacity={0.75} pointerEvents="none">
              <Placed p={ghost} />
              <rect
                x={ghost.x * T + 0.5}
                y={ghost.y * T + 0.5}
                width={footprint(ITEM[ghost.item], ghost.r).w * T - 1}
                height={footprint(ITEM[ghost.item], ghost.r).h * T - 1}
                fill={ghost.ok ? "none" : "#d6453a55"}
                stroke={ghost.ok ? "#4caf50" : "#d6453a"}
                strokeWidth={0.8}
              />
            </g>
          )}
        </svg>
      </div>

      <p className="min-h-[1.5em] pt-1 text-center text-[15px] leading-tight text-ink-dim" role="status">
        {status}
      </p>
      </div>

      {tool === "things" &&
        (picked ? (
          <PickedPanel state={state} me={me} plot={plot} lot={lot} picked={picked} now={now} busy={busy} onAct={onAct} onDone={() => setPickedUid(null)} />
        ) : choice ? (
          <ChoicePanel state={state} item={choice} turn={turn} tint={tint} onTurn={() => setTurn((r) => (r + 1) % 4)} onTint={setTint} onCancel={() => choose(null)} />
        ) : null)}

      {tool === "things" && (
        <Catalogue state={state} building={b} lot={lot} cat={cat} onCat={setCat} choice={choice} onChoose={(id) => choose(choice === id ? null : id)} />
      )}

      {tool === "walls" && (
        <section className="space-y-2" aria-label="Walls">
          <div className="flex flex-wrap gap-1">
            {(
              [
                ["build", "🧱 Build"],
                ["paint", "🖌️ Repaint"],
                ["erase", "🧽 Take down"],
              ] as [WallMode, string][]
            ).map(([id, label]) => (
              <button key={id} type="button" aria-pressed={wallMode === id} onClick={() => setWallMode(id)} className={`btn btn-sm tile ${wallMode === id ? "tile-locked" : "tile-dark"}`}>
                {label}
              </button>
            ))}
          </div>
          {wallMode !== "erase" && (
            <>
              <div className="label">Style</div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(WALLS) as WallId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    title={WALLS[id].name}
                    aria-pressed={wallStyle === id}
                    onClick={() => setWallStyle(id)}
                    className={`flex w-[64px] flex-col items-center border-2 p-0.5 ${wallStyle === id ? "border-locked" : "border-black"}`}
                  >
                    <span className="h-9 w-9">
                      <WallSwatch id={id} color={WALLS[id].tint !== undefined ? wallColor : 0} />
                    </span>
                    <span className="text-[12px] leading-tight text-ink">{WALLS[id].name}</span>
                  </button>
                ))}
              </div>
              {WALLS[wallStyle].tint !== undefined && <ColourPicker label="Colour" value={wallColor} onPick={setWallColor} />}
            </>
          )}
        </section>
      )}

      {tool === "ground" && (
        <section className="space-y-2" aria-label="Floors and yard">
          {[
            ["Floors", false],
            ["Yard", true],
          ].map(([label, outdoor]) => (
            <div key={String(label)}>
              <div className="label">{label}</div>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(GROUNDS) as GroundId[])
                  .filter((id) => GROUNDS[id].outdoor === outdoor)
                  .map((id) => (
                    <button
                      key={id}
                      type="button"
                      title={GROUNDS[id].name}
                      aria-pressed={groundKind === id}
                      onClick={() => {
                        setGroundKind(id);
                        if (GROUNDS[id].tint !== undefined && groundKind !== id) setGroundColor(GROUNDS[id].tint!);
                      }}
                      className={`flex w-[64px] flex-col items-center border-2 p-0.5 ${groundKind === id ? "border-locked" : "border-black"}`}
                    >
                      <span className="h-9 w-9">
                        <GroundSwatch id={id} color={groundKind === id ? groundColor : (GROUNDS[id].tint ?? 0)} />
                      </span>
                      <span className="text-[12px] leading-tight text-ink">{GROUNDS[id].name}</span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {GROUNDS[groundKind].tint !== undefined && <ColourPicker label="Colour" value={groundColor} onPick={setGroundColor} />}
          <p className="text-[15px] text-ink-faint">Floors and the yard are free to change. Walls stay where they are.</p>
        </section>
      )}

      <Workouts state={state} me={me} plot={plot} lot={lot} now={now} busy={busy} onAct={onAct} />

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
            Furniture {comfort.items} + needs {comfort.needs.length * NEED_COMFORT} = comfort {comfort.total}. Every 10 comfort across your homes is 2% more XP (up to 30%).
          </div>
        </section>
      ) : (
        hasImprovements && (
          <section className="slot space-y-1 px-3 py-2" aria-label="Improvements here">
            <div className="text-ink">Improvements</div>
            {ITEM_IDS.filter((id) => ITEM[id].improve?.building === b).map((id) => {
              const n = improvementCounts(lot, b).find(([x]) => x === id)?.[1] ?? 0;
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

function ColourPicker({ label, value, onPick }: { label: string; value: number; onPick: (i: number) => void }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1">
        {COLORS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            title={c.name}
            aria-label={c.name}
            aria-pressed={value === i}
            onClick={() => onPick(i)}
            className={`h-7 w-7 border-2 ${value === i ? "border-locked outline outline-2 outline-white" : "border-black"}`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}

/** A thing's picture, fitted in a square. */
function Thumb({ item, color }: { item: ItemId; color?: number }) {
  const def = ITEM[item];
  const size = Math.max(def.w, def.h) * T;
  return (
    <svg viewBox={`${(def.w * T - size) / 2} ${(def.h * T - size) / 2} ${size} ${size}`} className="h-10 w-10" shapeRendering="crispEdges" aria-hidden="true">
      <ItemPicture item={item} color={color} />
    </svg>
  );
}

function Catalogue({
  state,
  building: b,
  lot,
  cat,
  onCat,
  choice,
  onChoose,
}: {
  state: AdventureState;
  building: BuildingId;
  lot: Lot;
  cat: Category;
  onCat: (c: Category) => void;
  choice: ItemId | null;
  onChoose: (id: ItemId) => void;
}) {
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
          const count = def.improve ? lot.items.filter((p) => p.item === id).length : 0;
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
      <Thumb item={item} color={tint ?? undefined} />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-ink">
          {def.name} <span className="text-[15px] text-ink-dim">· {describeCost(def.cost)}</span>
        </div>
        <div className="text-[15px] text-ink-dim">{itemTag(def)}</div>
        {missing && <div className="text-[14px] text-danger">Short of {missing}</div>}
        {def.tint !== undefined && <ColourPicker label="Colour" value={tint ?? def.tint} onPick={onTint} />}
      </div>
      <div className="flex flex-wrap gap-1">
        {def.layer !== "wall" && (def.w !== def.h || turn) ? (
          <Button size="sm" variant="dark" onClick={onTurn}>
            ↻ Turn
          </Button>
        ) : null}
        <Button size="sm" variant="dark" icon="x" onClick={onCancel}>
          Stop
        </Button>
      </div>
    </div>
  );
}

function PickedPanel({
  state,
  me,
  plot,
  lot,
  picked,
  now,
  busy,
  onAct,
  onDone,
}: {
  state: AdventureState;
  me: string;
  plot: number;
  lot: Lot;
  picked: PlacedItem;
  now: number;
  busy: boolean;
  onAct: (action: Action) => Promise<string | null>;
  onDone: () => void;
}) {
  const { toast } = useFeedback();
  const def = ITEM[picked.item];
  const r = picked.r ?? 0;
  const canTurn = def.layer !== "wall" && canPlace(lot, picked.item, picked.x, picked.y, (r + 1) % 4, picked.uid);
  const wait = def.workout ? workoutWait(state.players[me], plot, picked.uid, now) : 0;
  return (
    <div className="slot space-y-2 px-3 py-2">
      <div className="flex flex-wrap items-start gap-3">
        <Thumb item={picked.item} color={picked.c} />
        <div className="min-w-0 flex-1">
          <div className="text-ink">{def.name}</div>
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
            {wait > 0 ? `💪 Rested in ${formatWait(wait)}` : `💪 ${def.workout.verb.charAt(0).toUpperCase()}${def.workout.verb.slice(1)} (+${attribute(def.workout.attribute).name})`}
          </Button>
        )}
        {def.layer !== "wall" && (
          <Button size="sm" variant="dark" disabled={busy || !canTurn} title={canTurn ? undefined : "No room to turn it here"} onClick={() => void onAct({ type: "move-item", plot, uid: picked.uid, x: picked.x, y: picked.y, r: (r + 1) % 4 })}>
            ↻ Turn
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
function Workouts({ state, me, plot, lot, now, busy, onAct }: { state: AdventureState; me: string; plot: number; lot: Lot; now: number; busy: boolean; onAct: (action: Action) => Promise<string | null> }) {
  const { toast } = useFeedback();
  const gym = lot.items.filter((p) => ITEM[p.item].workout);
  if (gym.length === 0) return null;
  return (
    <section className="slot space-y-1 px-3 py-2" aria-label="Exercise">
      <div className="text-ink">💪 Exercise here</div>
      <p className="text-[15px] text-ink-dim">Each can be used once every few hours, by each of you.</p>
      <ul className="space-y-1">
        {gym.map((p) => {
          const def = ITEM[p.item];
          const wait = workoutWait(state.players[me], plot, p.uid, now);
          return (
            <li key={p.uid} className="flex flex-wrap items-center gap-2">
              <Thumb item={p.item} color={p.c} />
              <span className="flex-1 text-[16px] text-ink">
                {def.name} <span className="text-ink-dim">· +{def.workout!.points} {attribute(def.workout!.attribute).name} training</span>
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

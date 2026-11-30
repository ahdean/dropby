"use client";

import { useState, type ReactNode } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import type { Action, AdventureState } from "@/lib/adventure/state";
import {
  FLOORS,
  ITEMS,
  ROOM_H,
  ROOM_NAMES,
  ROOM_W,
  WALLS,
  canPlace,
  describeCost,
  shortfall,
  type FloorId,
  type ItemId,
  type PlacedItem,
  type Room,
  type Village,
  type WallId,
} from "@/lib/adventure/village";

/** Each tile is T × T units in the room picture. */
const T = 8;

/**
 * Inside a house, a little like The Sims' build mode: click through its
 * rooms, pick something from the catalogue and tap where it goes; tap a piece
 * to move it (tap the new spot) or take it away (you get back what it cost);
 * change the floor and wallpaper. Both players can furnish.
 */
export function HouseView({
  state,
  village,
  plot,
  onAct,
  busy,
  onBack,
}: {
  state: AdventureState;
  village: Village;
  plot: number;
  onAct: (action: Action) => Promise<string | null>;
  busy: boolean;
  onBack: () => void;
}) {
  const { toast } = useFeedback();
  const [roomIndex, setRoomIndex] = useState(0);
  const [placing, setPlacing] = useState<ItemId | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const house = village.houses[String(plot)];
  if (!house) return null;
  const room = house.rooms[roomIndex];
  const houseNumber = state.town.map((t, i) => (t === "house" ? i : -1)).filter((i) => i >= 0).indexOf(plot) + 1;
  const picked = chosen ? room.items.find((p) => p.uid === chosen) : undefined;
  const houseComfort = house.rooms.flatMap((r) => r.items).reduce((sum, p) => sum + ITEMS[p.item].comfort, 0);

  const switchRoom = (i: number) => {
    setRoomIndex((i + house.rooms.length) % house.rooms.length);
    setChosen(null);
    setHover(null);
  };

  /** The piece on top at a tile (furniture over rugs). */
  const itemAt = (x: number, y: number): PlacedItem | undefined =>
    [...room.items]
      .sort((a, b) => layerOrder(ITEMS[b.item].layer) - layerOrder(ITEMS[a.item].layer))
      .find((p) => x >= p.x && x < p.x + ITEMS[p.item].w && y >= p.y && y < p.y + ITEMS[p.item].h);

  const tapTile = async (x: number, y: number) => {
    if (busy) return;
    if (placing) {
      if (!canPlace(room, placing, x, y)) {
        toast(ITEMS[placing].layer === "wall" ? "That goes on the wall (the top row)." : "That doesn't fit there.", "error");
        return;
      }
      await onAct({ type: "furnish", plot, room: roomIndex, item: placing, x, y });
      return;
    }
    const here = itemAt(x, y);
    if (picked && (!here || here.uid === picked.uid)) {
      if (here?.uid === picked.uid && x === picked.x && y === picked.y) return;
      if (!canPlace(room, picked.item, x, y, picked.uid)) {
        toast("It doesn't fit there.", "error");
        return;
      }
      await onAct({ type: "move-item", plot, room: roomIndex, uid: picked.uid, x, y });
      return;
    }
    setChosen(here ? here.uid : null);
  };

  const ghost = placing && hover ? { item: placing, ...hover, ok: canPlace(room, placing, hover.x, hover.y) } : picked && hover && !(hover.x === picked.x && hover.y === picked.y) ? { item: picked.item, ...hover, ok: canPlace(room, picked.item, hover.x, hover.y, picked.uid) } : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Village
        </Button>
        <span className="text-ink">House {houseNumber}</span>
        <span className="ml-auto text-[16px] text-ink-dim">🏠 Comfort {houseComfort}</span>
      </div>

      <nav className="flex items-center gap-2" aria-label="Rooms">
        <IconButton icon="left" label="Previous room" onClick={() => switchRoom(roomIndex - 1)} />
        <div className="flex min-w-0 flex-1 flex-wrap justify-center gap-1" role="tablist">
          {ROOM_NAMES.map((name, i) => (
            <button key={name} type="button" role="tab" aria-selected={i === roomIndex} onClick={() => switchRoom(i)} className={`btn btn-sm tile ${i === roomIndex ? "tile-locked" : "tile-dark"}`}>
              {name}
            </button>
          ))}
        </div>
        <IconButton icon="right" label="Next room" onClick={() => switchRoom(roomIndex + 1)} />
      </nav>

      <div className="mx-auto w-full max-w-[520px] border-4 border-black">
        <svg viewBox={`0 0 ${ROOM_W * T} ${ROOM_H * T}`} className="block w-full" shapeRendering="crispEdges" role="img" aria-label={`The ${ROOM_NAMES[roomIndex].toLowerCase()}`} onMouseLeave={() => setHover(null)}>
          <RoomBackdrop room={room} />
          {[...room.items]
            .sort((a, b) => layerOrder(ITEMS[a.item].layer) - layerOrder(ITEMS[b.item].layer) || a.y - b.y)
            .map((p) => (
              <g key={p.uid} opacity={picked?.uid === p.uid && ghost ? 0.4 : 1}>
                <Furniture item={p.item} x={p.x * T} y={p.y * T} />
                {picked?.uid === p.uid && <rect x={p.x * T + 0.5} y={p.y * T + 0.5} width={ITEMS[p.item].w * T - 1} height={ITEMS[p.item].h * T - 1} fill="none" stroke="#f2c94c" strokeWidth={1} />}
              </g>
            ))}
          {ghost && (
            <g opacity={0.6}>
              <Furniture item={ghost.item} x={ghost.x * T} y={ghost.y * T} />
              <rect x={ghost.x * T + 0.5} y={ghost.y * T + 0.5} width={ITEMS[ghost.item].w * T - 1} height={ITEMS[ghost.item].h * T - 1} fill={ghost.ok ? "none" : "#d6453a55"} stroke={ghost.ok ? "#4caf50" : "#d6453a"} strokeWidth={0.8} />
            </g>
          )}
          {/* The tiles to tap. */}
          {Array.from({ length: ROOM_W * ROOM_H }, (_, i) => {
            const x = i % ROOM_W;
            const y = Math.floor(i / ROOM_W);
            return (
              <rect
                key={i}
                x={x * T}
                y={y * T}
                width={T}
                height={T}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHover({ x, y })}
                onClick={() => void tapTile(x, y)}
                aria-label={`Row ${y + 1}, column ${x + 1}`}
              />
            );
          })}
        </svg>
      </div>

      <p className="min-h-[1.5em] text-center text-[16px] text-ink-dim" role="status">
        {placing
          ? `Tap where the ${ITEMS[placing].name.toLowerCase()} goes${ITEMS[placing].layer === "wall" ? " (on the wall, the top row)" : ""}. Tap it again in the list to stop.`
          : picked
            ? `The ${ITEMS[picked.item].name.toLowerCase()}: tap a spot to move it there.`
            : "Pick something below and tap where it goes, or tap a piece to move it."}
      </p>
      {picked && (
        <div className="flex justify-center gap-2">
          <Button
            size="sm"
            variant="dark"
            busy={busy}
            onClick={async () => {
              await onAct({ type: "remove-item", plot, room: roomIndex, uid: picked.uid });
              setChosen(null);
            }}
          >
            Take it away (get back {describeCost(ITEMS[picked.item].cost)})
          </Button>
          <Button size="sm" variant="join" onClick={() => setChosen(null)}>
            Done
          </Button>
        </div>
      )}

      <section aria-label="Things to put in">
        <div className="label">Furniture</div>
        <ul className="grid grid-cols-3 gap-1 sm:grid-cols-6">
          {(Object.keys(ITEMS) as ItemId[]).map((id) => {
            const def = ITEMS[id];
            const missing = shortfall(def.cost, village, state.coins);
            const active = placing === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    setPlacing(active ? null : id);
                    setChosen(null);
                  }}
                  aria-pressed={active}
                  title={missing ? `Short of ${missing}` : `${def.name}: ${describeCost(def.cost)} · comfort +${def.comfort}`}
                  className={`tile flex w-full flex-col items-center gap-0.5 px-1 py-1 ${active ? "tile-locked" : missing ? "tile-dark opacity-50" : "tile-dark"}`}
                >
                  <svg viewBox={`0 0 ${Math.max(def.w, 2) * T} ${Math.max(def.h, 2) * T}`} className="h-8 w-full" shapeRendering="crispEdges" aria-hidden="true">
                    <Furniture item={id} x={0} y={0} />
                  </svg>
                  <span className="text-[13px] leading-tight text-ink">{def.name}</span>
                  <span className="text-[11px] leading-tight text-ink-faint">{describeCost(def.cost)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="grid gap-2 sm:grid-cols-2" aria-label="Floor and wallpaper">
        <Swatches
          label="Floor"
          options={Object.entries(FLOORS).map(([id, f]) => ({ id, name: f.name, a: f.a, b: f.b }))}
          value={room.floor}
          onPick={(floor) => void onAct({ type: "decorate", plot, room: roomIndex, floor: floor as FloorId })}
        />
        <Swatches
          label="Wallpaper"
          options={Object.entries(WALLS).map(([id, w]) => ({ id, name: w.name, a: w.a, b: w.b }))}
          value={room.wall}
          onPick={(wall) => void onAct({ type: "decorate", plot, room: roomIndex, wall: wall as WallId })}
        />
      </section>
    </div>
  );
}

const layerOrder = (layer: string) => (layer === "rug" ? 0 : layer === "wall" ? 1 : 2);

function Swatches({ label, options, value, onPick }: { label: string; options: { id: string; name: string; a: string; b: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => onPick(o.id)}
            aria-pressed={value === o.id}
            title={o.name}
            className={`h-8 w-8 border-2 ${value === o.id ? "border-locked" : "border-black"}`}
            style={{ background: `repeating-linear-gradient(90deg, ${o.a} 0 6px, ${o.b} 6px 8px)` }}
          >
            <span className="sr-only">{o.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** The room's wallpaper (the top row) and floor. */
function RoomBackdrop({ room }: { room: Room }) {
  const wall = WALLS[room.wall];
  const floor = FLOORS[room.floor];
  const tiles: ReactNode[] = [];
  for (let y = 1; y < ROOM_H; y++)
    for (let x = 0; x < ROOM_W; x++) {
      const alt = room.floor === "planks" ? y % 2 === 0 : (x + y) % 2 === 0;
      tiles.push(<rect key={`${x}-${y}`} x={x * T} y={y * T} width={T} height={T} fill={alt ? floor.b : floor.a} />);
      if (room.floor === "planks") tiles.push(<rect key={`l${x}-${y}`} x={x * T + ((y * 3) % T)} y={y * T} width={0.5} height={T} fill={floor.b} />);
    }
  const stripes: ReactNode[] = [];
  for (let x = 0; x < ROOM_W * T; x += 4) {
    if (room.wall === "brick") stripes.push(<rect key={x} x={x} y={(x / 4) % 2 === 0 ? 2 : 5} width={4} height={0.6} fill={wall.b} />);
    else if (room.wall === "flowers") stripes.push(<rect key={x} x={x + 1} y={(x / 4) % 2 === 0 ? 2 : 5} width={1.5} height={1.5} fill={wall.b} />);
    else if (room.wall === "stripes") stripes.push(<rect key={x} x={x} y={0} width={2} height={T} fill={wall.b} />);
  }
  return (
    <>
      <rect x={0} y={0} width={ROOM_W * T} height={T} fill={wall.a} />
      {stripes}
      {tiles}
      <rect x={0} y={T - 1} width={ROOM_W * T} height={1} fill="#00000033" />
    </>
  );
}

/** Each piece drawn in its own w × h tiles, seen from above (a little from the front). */
function Furniture({ item, x, y }: { item: ItemId; x: number; y: number }) {
  const k = "#2b2321";
  const r = (dx: number, dy: number, w: number, h: number, fill: string, key?: string | number) => <rect key={key} x={x + dx} y={y + dy} width={w} height={h} fill={fill} />;
  switch (item) {
    case "bed":
      return (
        <g>
          {r(0.5, 0.5, 15, 23, "#7a4a22")}
          {r(1.5, 1.5, 13, 21, "#fffaf0")}
          {r(3, 2.5, 10, 4, "#ffffff")}
          {r(3, 2.5, 10, 0.6, "#c8c8d0")}
          {r(1.5, 8, 13, 14.5, "#6f8fc9")}
          {r(1.5, 8, 13, 1.5, "#9fb6e0")}
        </g>
      );
    case "sofa":
      return (
        <g>
          {r(0.5, 0.5, 23, 7, "#8a3a3a")}
          {r(0.5, 0.5, 23, 2.5, "#6e2a2a")}
          {r(3, 3, 8.5, 4, "#b55050")}
          {r(12.5, 3, 8.5, 4, "#b55050")}
          {r(0.5, 1, 2.5, 6.5, "#6e2a2a")}
          {r(21, 1, 2.5, 6.5, "#6e2a2a")}
        </g>
      );
    case "table":
      return (
        <g>
          {r(1, 13, 14, 2, "#00000033")}
          {r(1, 1, 14, 12, "#a8743f")}
          {r(1, 1, 14, 1, "#c08a55")}
          <circle cx={x + 5} cy={y + 6} r={2} fill="#ffffff" stroke={k} strokeWidth={0.3} />
          <circle cx={x + 11} cy={y + 8} r={2} fill="#ffffff" stroke={k} strokeWidth={0.3} />
        </g>
      );
    case "chair":
      return (
        <g>
          {r(1.5, 1, 5, 2, "#7a4a22")}
          {r(1.5, 3, 5, 4, "#a8743f")}
          {r(1.5, 7, 1, 0.8, "#5a3418")}
          {r(5.5, 7, 1, 0.8, "#5a3418")}
        </g>
      );
    case "desk":
      return (
        <g>
          {r(0.5, 1, 15, 6, "#8a5a2b")}
          {r(0.5, 1, 15, 1, "#a8743f")}
          {r(9, 3, 5, 3, "#7a4a22")}
          {r(10.8, 4.2, 1.4, 0.6, "#e9b949")}
          {r(2, 2.5, 4, 3, "#ffffff")}
        </g>
      );
    case "bookshelf":
      return (
        <g>
          {r(0.5, 0.5, 15, 7, "#5a3418")}
          {["#c9453b", "#4a78c2", "#e9b949", "#4f8a4b", "#8a5a9e", "#c9453b", "#4a78c2"].map((c, i) => r(1.5 + i * 2, 1.5, 1.6, 5, c, i))}
        </g>
      );
    case "stove":
      return (
        <g>
          {r(0.5, 0.5, 7, 7, "#6a6a72")}
          {r(1, 1, 6, 6, "#8a8a92")}
          {[
            [2.5, 2.5],
            [5.5, 2.5],
            [2.5, 5.5],
            [5.5, 5.5],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={x + cx} cy={y + cy} r={1.1} fill="#2b2b33" />
          ))}
        </g>
      );
    case "fridge":
      return (
        <g>
          {r(1, 0.5, 6, 7, "#dfeaf2")}
          {r(1, 3.5, 6, 0.5, "#9fb0bd")}
          {r(5.5, 1.5, 0.8, 1.5, "#6a7a86")}
          {r(5.5, 4.5, 0.8, 1.5, "#6a7a86")}
        </g>
      );
    case "bath":
      return (
        <g>
          {r(0.5, 0.5, 15, 7, "#f4f4f8")}
          {r(2, 2, 12, 4, "#7fc3e8")}
          {r(3, 2.5, 3, 0.6, "#bfe6ff")}
          {r(13, 1, 1.5, 1, "#a7adb8")}
        </g>
      );
    case "lamp":
      return (
        <g>
          <circle cx={x + 4} cy={y + 4} r={3.6} fill="#ffe08a" opacity={0.35} />
          {r(3.5, 4, 1, 3, "#5a3a22")}
          {r(2, 6.5, 4, 1, "#3a2a1a")}
          <circle cx={x + 4} cy={y + 3} r={2.2} fill="#ffd84d" stroke={k} strokeWidth={0.3} />
        </g>
      );
    case "plant":
      return (
        <g>
          {r(2.5, 5, 3, 2.5, "#c06a3a")}
          <circle cx={x + 4} cy={y + 3.5} r={2.6} fill="#4f9a3a" />
          <circle cx={x + 2.5} cy={y + 2.5} r={1.4} fill="#6bbf59" />
          <circle cx={x + 5.5} cy={y + 3} r={1.4} fill="#6bbf59" />
        </g>
      );
    case "toybox":
      return (
        <g>
          {r(1, 2, 6, 5, "#c9453b")}
          {r(1, 2, 6, 1.5, "#e9b949")}
          <circle cx={x + 3} cy={y + 1.6} r={1} fill="#b07a4a" />
          <circle cx={x + 5} cy={y + 1.6} r={1} fill="#b07a4a" />
        </g>
      );
    case "rug":
      return (
        <g>
          {r(0.5, 0.5, 23, 15, "#a83a3a")}
          {r(2, 2, 20, 12, "#c9604a")}
          {r(4, 4, 16, 8, "#a83a3a")}
          {r(6, 6, 12, 4, "#e9b949")}
        </g>
      );
    case "fireplace":
      return (
        <g>
          {r(0.5, 0, 15, 8, "#8a8a92")}
          {r(0.5, 0, 15, 1.5, "#6a6a72")}
          {r(4, 2.5, 8, 5.5, "#2b2321")}
          {r(6, 4.5, 4, 3, "#f08a2a")}
          {r(7, 5.5, 2, 2, "#ffd84d")}
        </g>
      );
    case "window":
      return (
        <g>
          {r(1, 1, 6, 6, "#7a4a22")}
          {r(1.8, 1.8, 4.4, 4.4, "#bfe6ff")}
          {r(3.6, 1.8, 0.8, 4.4, "#7a4a22")}
          {r(1.8, 3.6, 4.4, 0.8, "#7a4a22")}
        </g>
      );
    case "painting":
      return (
        <g>
          {r(1, 1.5, 6, 5, "#c9a24a")}
          {r(1.8, 2.3, 4.4, 3.4, "#9fd4f5")}
          {r(1.8, 4.3, 4.4, 1.4, "#5c8a3a")}
          <circle cx={x + 5} cy={y + 3.2} r={0.7} fill="#ffe08a" />
        </g>
      );
    case "clock":
      return (
        <g>
          <circle cx={x + 4} cy={y + 4} r={3} fill="#a8743f" />
          <circle cx={x + 4} cy={y + 4} r={2.3} fill="#fffaf0" />
          {r(3.8, 2.3, 0.4, 1.9, k)}
          {r(3.8, 3.8, 1.5, 0.4, k)}
        </g>
      );
  }
}

/**
 * Fields, resources and homes: the land around the village (a little like
 * Travian) and the inside of its houses (a little like The Sims).
 *
 * Fields: a ring of plots around the village. Each can be a farm, a
 * woodcutter's or a quarry, making grain, wood or stone every hour, more at
 * each level. What's made piles up until the warehouse is full. Amounts are
 * brought up to date (`settle`) whenever someone does something, and shown
 * ticking up in between.
 *
 * Houses: each house has three rooms, each a grid of tiles. The top row is
 * wall (for windows, pictures, the fireplace); the rest is floor (beds,
 * tables…); rugs lie under the furniture. Furniture costs resources or coins
 * and makes a home comfier; comfy homes bring more XP. Floors and wallpaper
 * are free to change.
 *
 * Adding a field kind, a piece of furniture, a floor or a wallpaper: add it
 * to FIELDS, ITEMS, FLOORS or WALLS (and its picture in HouseView.tsx).
 */
import { PLOTS, building, resourceBoost, scaledCost, type BuildingId, type Cost, type Resource } from "./town";

export const RESOURCES: { id: Resource; name: string; emoji: string }[] = [
  { id: "wood", name: "Wood", emoji: "🪵" },
  { id: "stone", name: "Stone", emoji: "🪨" },
  { id: "grain", name: "Grain", emoji: "🌾" },
];

// --- Fields ----------------------------------------------------------------------

export type FieldKind = "farm" | "woodcutter" | "quarry";

export const FIELDS: Record<FieldKind, { name: string; emoji: string; makes: Resource; cost: Cost; blurb: string }> = {
  farm: { name: "Farm", emoji: "🌾", makes: "grain", cost: { wood: 15, stone: 10 }, blurb: "Fields of grain." },
  woodcutter: { name: "Woodcutter", emoji: "🌲", makes: "wood", cost: { stone: 15, grain: 10 }, blurb: "A woodcutter's hut by the trees." },
  quarry: { name: "Quarry", emoji: "⛏️", makes: "stone", cost: { wood: 15, grain: 10 }, blurb: "Stone dug from the hillside." },
};

export function isFieldKind(value: unknown): value is FieldKind {
  return value === "farm" || value === "woodcutter" || value === "quarry";
}

/** How many field plots ring the village. */
export const FIELD_PLOTS = 20;
export const FIELD_MAX_LEVEL = 5;
/** What a field makes each hour, by level (index 1–5). */
export const FIELD_RATE = [0, 6, 10, 16, 25, 38];

/** The cost of bringing a field to `level` (1 = planting it). */
export function fieldCost(kind: FieldKind, level: number): Cost {
  return scaledCost(FIELDS[kind].cost, level);
}

export interface Field {
  kind: FieldKind;
  level: number;
}

// --- Storage ---------------------------------------------------------------------

/** How much of each resource can be kept: 200, and 250 more for each warehouse level. */
export function capacity(levels: Village["levels"], town: readonly (BuildingId | null)[]): number {
  const level = town.includes("warehouse") ? Math.max(1, levels.warehouse ?? 1) : 0;
  return 200 + 250 * level;
}

// --- Homes -----------------------------------------------------------------------

export type ItemId =
  | "bed"
  | "table"
  | "chair"
  | "sofa"
  | "desk"
  | "bookshelf"
  | "stove"
  | "fridge"
  | "bath"
  | "lamp"
  | "plant"
  | "toybox"
  | "rug"
  | "fireplace"
  | "window"
  | "painting"
  | "clock";

export type Layer = "floor" | "wall" | "rug";

export const ITEMS: Record<ItemId, { name: string; emoji: string; w: number; h: number; layer: Layer; cost: Cost; comfort: number }> = {
  bed: { name: "Bed", emoji: "🛏️", w: 2, h: 3, layer: "floor", cost: { wood: 25, grain: 10 }, comfort: 6 },
  sofa: { name: "Sofa", emoji: "🛋️", w: 3, h: 1, layer: "floor", cost: { wood: 20, grain: 15 }, comfort: 5 },
  table: { name: "Table", emoji: "🍽️", w: 2, h: 2, layer: "floor", cost: { wood: 15 }, comfort: 2 },
  chair: { name: "Chair", emoji: "🪑", w: 1, h: 1, layer: "floor", cost: { wood: 6 }, comfort: 1 },
  desk: { name: "Desk", emoji: "✏️", w: 2, h: 1, layer: "floor", cost: { wood: 15 }, comfort: 2 },
  bookshelf: { name: "Bookshelf", emoji: "📚", w: 2, h: 1, layer: "floor", cost: { wood: 20 }, comfort: 3 },
  stove: { name: "Stove", emoji: "🍳", w: 1, h: 1, layer: "floor", cost: { stone: 20 }, comfort: 2 },
  fridge: { name: "Icebox", emoji: "🧊", w: 1, h: 1, layer: "floor", cost: { stone: 12, coins: 8 }, comfort: 2 },
  bath: { name: "Bathtub", emoji: "🛁", w: 2, h: 1, layer: "floor", cost: { stone: 25 }, comfort: 4 },
  lamp: { name: "Lamp", emoji: "💡", w: 1, h: 1, layer: "floor", cost: { stone: 6, coins: 4 }, comfort: 2 },
  plant: { name: "Plant", emoji: "🪴", w: 1, h: 1, layer: "floor", cost: { grain: 6 }, comfort: 2 },
  toybox: { name: "Toy box", emoji: "🧸", w: 1, h: 1, layer: "floor", cost: { wood: 8 }, comfort: 2 },
  rug: { name: "Rug", emoji: "🟥", w: 3, h: 2, layer: "rug", cost: { grain: 12 }, comfort: 2 },
  fireplace: { name: "Fireplace", emoji: "🔥", w: 2, h: 1, layer: "wall", cost: { stone: 30 }, comfort: 5 },
  window: { name: "Window", emoji: "🪟", w: 1, h: 1, layer: "wall", cost: { wood: 6, stone: 6 }, comfort: 1 },
  painting: { name: "Painting", emoji: "🖼️", w: 1, h: 1, layer: "wall", cost: { coins: 12 }, comfort: 2 },
  clock: { name: "Clock", emoji: "🕰️", w: 1, h: 1, layer: "wall", cost: { wood: 8, coins: 6 }, comfort: 1 },
};

export function isItemId(value: unknown): value is ItemId {
  return typeof value === "string" && value in ITEMS;
}

export type FloorId = "planks" | "tiles" | "carpet" | "stone";
export type WallId = "cream" | "stripes" | "flowers" | "brick";

export const FLOORS: Record<FloorId, { name: string; a: string; b: string }> = {
  planks: { name: "Planks", a: "#c08a55", b: "#a8743f" },
  tiles: { name: "Tiles", a: "#e8e4dc", b: "#c9c2b4" },
  carpet: { name: "Carpet", a: "#6f8fc9", b: "#6283bd" },
  stone: { name: "Stone", a: "#9a9aa2", b: "#86868e" },
};
export const WALLS: Record<WallId, { name: string; a: string; b: string }> = {
  cream: { name: "Cream", a: "#f3e6c8", b: "#eadbb8" },
  stripes: { name: "Stripes", a: "#cfe6c8", b: "#a8d0a0" },
  flowers: { name: "Flowers", a: "#f6d6e0", b: "#e89ab0" },
  brick: { name: "Brick", a: "#b8644a", b: "#9a4f3a" },
};

/** Each room is ROOM_W × ROOM_H tiles: row 0 is the wall, the rest floor. */
export const ROOM_W = 10;
export const ROOM_H = 7;
export const ROOM_NAMES = ["Living room", "Kitchen", "Bedroom"];
export const MAX_ITEMS_PER_ROOM = 40;

export interface PlacedItem {
  /** Unique within its room. */
  uid: string;
  item: ItemId;
  x: number;
  y: number;
}

export interface Room {
  floor: FloorId;
  wall: WallId;
  items: PlacedItem[];
}

export interface House {
  rooms: Room[];
}

export function newHouse(): House {
  return {
    rooms: [
      { floor: "planks", wall: "cream", items: [] },
      { floor: "tiles", wall: "stripes", items: [] },
      { floor: "carpet", wall: "flowers", items: [] },
    ],
  };
}

/** Can this item go here (inside the room, on its layer, not over another on the same layer)? */
export function canPlace(room: Room, item: ItemId, x: number, y: number, ignoreUid?: string): boolean {
  const def = ITEMS[item];
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x + def.w > ROOM_W) return false;
  if (def.layer === "wall" ? y !== 0 || def.h !== 1 : y < 1 || y + def.h > ROOM_H) return false;
  return room.items.every((p) => {
    if (p.uid === ignoreUid) return true;
    const other = ITEMS[p.item];
    if (other.layer !== def.layer) return true;
    return x + def.w <= p.x || p.x + other.w <= x || y + def.h <= p.y || p.y + other.h <= y;
  });
}

/** How comfy all the homes are together: the furniture's comfort added up. */
export function comfort(village: Village): number {
  return Object.values(village.houses)
    .flatMap((h) => h.rooms.flatMap((r) => r.items))
    .reduce((sum, p) => sum + ITEMS[p.item].comfort, 0);
}

/** More XP from comfy homes: 2% for every 10 comfort, up to 30%. */
export function homeBoost(village: Village): number {
  return 1 + Math.min(0.3, Math.floor(comfort(village) / 10) * 0.02);
}

// --- The village as a whole -------------------------------------------------------

export interface Village {
  resources: Record<Resource, number>;
  /** When the amounts were last brought up to date (milliseconds); 0 = not yet started. */
  at: number;
  fields: (Field | null)[];
  /** Levels of the buildings that have them (the warehouse). */
  levels: Partial<Record<BuildingId, number>>;
  /** Each house's rooms, by the plot it stands on. */
  houses: Record<string, House>;
}

/** A new village: a farm, a woodcutter's and a quarry to start, and a little of everything. */
export function newVillage(): Village {
  const fields: (Field | null)[] = Array.from({ length: FIELD_PLOTS }, () => null);
  fields[0] = { kind: "farm", level: 1 };
  fields[7] = { kind: "woodcutter", level: 1 };
  fields[13] = { kind: "quarry", level: 1 };
  return { resources: { wood: 150, stone: 150, grain: 150 }, at: 0, fields, levels: {}, houses: {} };
}

/** What the fields make each hour, with the buildings' boosts. */
export function rates(village: Village, town: readonly (BuildingId | null)[]): Record<Resource, number> {
  const out: Record<Resource, number> = { wood: 0, stone: 0, grain: 0 };
  for (const f of village.fields) if (f) out[FIELDS[f.kind].makes] += FIELD_RATE[f.level] ?? 0;
  for (const r of RESOURCES) out[r.id] = Math.round(out[r.id] * resourceBoost(town, r.id));
  return out;
}

/** The amounts brought up to `now`: what the fields made since, up to what the warehouse holds. */
export function settle(village: Village, town: readonly (BuildingId | null)[], now: number): Village {
  if (!village.at || now <= village.at) return { ...village, at: Math.max(village.at, now) };
  const hours = (now - village.at) / 3_600_000;
  const cap = capacity(village.levels, town);
  const per = rates(village, town);
  const resources = { ...village.resources };
  for (const r of RESOURCES) {
    const had = resources[r.id];
    resources[r.id] = had >= cap ? had : Math.min(cap, had + per[r.id] * hours);
  }
  return { ...village, resources, at: now };
}

/** What's missing to pay for something ("12 wood, 5 coins"), or null when it can be paid. */
export function shortfall(cost: Cost, village: Village, coins: number): string | null {
  const missing: string[] = [];
  for (const r of RESOURCES) {
    const need = cost[r.id] ?? 0;
    if (Math.floor(village.resources[r.id]) < need) missing.push(`${need - Math.floor(village.resources[r.id])} ${r.name.toLowerCase()}`);
  }
  if ((cost.coins ?? 0) > coins) missing.push(`${(cost.coins ?? 0) - coins} coins`);
  return missing.length ? missing.join(", ") : null;
}

/** Pay for something (call shortfall first). */
export function pay(cost: Cost, village: Village, coins: number): { village: Village; coins: number } {
  const resources = { ...village.resources };
  for (const r of RESOURCES) resources[r.id] -= cost[r.id] ?? 0;
  return { village: { ...village, resources }, coins: coins - (cost.coins ?? 0) };
}

/** A cost in words: "30 wood · 10 stone · 20 coins". */
export function describeCost(cost: Cost): string {
  const parts = RESOURCES.filter((r) => cost[r.id]).map((r) => `${r.emoji} ${cost[r.id]}`);
  if (cost.coins) parts.push(`🪙 ${cost.coins}`);
  return parts.join(" · ") || "free";
}

/** A stored village made whole: anything missing or out of shape set right. */
export function normalizeVillage(raw: unknown, town: readonly (BuildingId | null)[]): Village {
  const base = newVillage();
  const v = (raw && typeof raw === "object" ? raw : null) as Partial<Village> | null;
  if (!v) return base;
  const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback);
  const fields = Array.from({ length: FIELD_PLOTS }, (_, i) => {
    const f = Array.isArray(v.fields) ? (v.fields[i] as Partial<Field> | null) : base.fields[i];
    return f && isFieldKind(f.kind) ? { kind: f.kind, level: Math.max(1, Math.min(FIELD_MAX_LEVEL, Math.floor(num(f.level, 1)))) } : null;
  });
  const houses: Record<string, House> = {};
  for (let plot = 0; plot < PLOTS; plot++) {
    if (town[plot] !== "house") continue;
    const h = (v.houses as Record<string, House> | undefined)?.[String(plot)];
    const fresh = newHouse();
    houses[String(plot)] = {
      rooms: fresh.rooms.map((room, i) => {
        const r = h?.rooms?.[i];
        if (!r) return room;
        return {
          floor: r.floor in FLOORS ? r.floor : room.floor,
          wall: r.wall in WALLS ? r.wall : room.wall,
          items: (Array.isArray(r.items) ? r.items : []).filter((p) => p && isItemId(p.item) && typeof p.uid === "string").slice(0, MAX_ITEMS_PER_ROOM),
        };
      }),
    };
  }
  const levels: Village["levels"] = {};
  for (const [id, level] of Object.entries(v.levels ?? {})) {
    const max = building(id as BuildingId)?.maxLevel;
    if (max) levels[id as BuildingId] = Math.max(1, Math.min(max, Math.floor(num(level, 1))));
  }
  return {
    resources: { wood: num(v.resources?.wood, base.resources.wood), stone: num(v.resources?.stone, base.resources.stone), grain: num(v.resources?.grain, base.resources.grain) },
    at: num(v.at, 0),
    fields,
    levels,
    houses,
  };
}

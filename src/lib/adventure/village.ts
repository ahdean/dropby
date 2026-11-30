/**
 * The land around the village and the inside of its houses.
 *
 * Fields: a ring of plots around the village. Groves grow timber, sheep
 * pastures grow wool, beehives make honey and the crystal cave yields
 * crystals (slowly: they're rare). Each field fills up by itself over about
 * eight hours and then waits to be harvested: one Harvest brings in
 * everything ready, as much as the storehouse holds. Where things go matters:
 * a flower meadow makes the beehives beside it busier, and a pond helps the
 * groves and pastures next to it. Fields can be raised to level 3.
 *
 * Houses: each house has three rooms, each a grid of tiles. The top row is
 * wall (for windows, pictures, the fireplace); the rest is floor (beds,
 * tables…); rugs lie under the furniture. Furniture costs resources or coins
 * and makes a home comfier; comfy homes bring more XP. Floors and wallpaper
 * are free to change.
 *
 * Adding a field kind, a piece of furniture, a floor or a wallpaper: add it
 * to FIELDS, ITEMS, FLOORS or WALLS (and furniture's picture in HouseView.tsx).
 */
import { PLOTS, building, resourceBoost, scaledCost, type BuildingId, type Cost, type Resource } from "./town";

export const RESOURCES: { id: Resource; name: string; emoji: string }[] = [
  { id: "timber", name: "Timber", emoji: "🪵" },
  { id: "wool", name: "Wool", emoji: "🧶" },
  { id: "honey", name: "Honey", emoji: "🍯" },
  { id: "crystal", name: "Crystals", emoji: "💎" },
];

// --- The map ----------------------------------------------------------------------

/**
 * The map is 6 × 6 tiles: the outer ring is the fields (numbered round from
 * the top left, clockwise), the middle 4 × 4 the village's building plots.
 */
export const FIELD_CELLS: [number, number][] = (() => {
  const ring: [number, number][] = [];
  for (let c = 0; c < 6; c++) ring.push([0, c]);
  for (let r = 1; r < 5; r++) ring.push([r, 5]);
  for (let c = 5; c >= 0; c--) ring.push([5, c]);
  for (let r = 4; r >= 1; r--) ring.push([r, 0]);
  return ring;
})();

/** How many field plots ring the village. */
export const FIELD_PLOTS = FIELD_CELLS.length;

/** The fields next to a field (sharing a side on the map). */
export function neighbours(index: number): number[] {
  const [r, c] = FIELD_CELLS[index];
  return FIELD_CELLS.map(([rr, cc], i) => (Math.abs(rr - r) + Math.abs(cc - c) === 1 ? i : -1)).filter((i) => i >= 0);
}

// --- Fields -----------------------------------------------------------------------

export type FieldKind = "grove" | "pasture" | "beehive" | "cave" | "meadow" | "pond";

export interface FieldDef {
  name: string;
  emoji: string;
  blurb: string;
  cost: Cost;
  /** What it grows, and how much an hour at each level (index 1–3). */
  makes?: Resource;
  rate?: number[];
  /** Helps the fields beside it: their output, a fraction more. */
  helps?: Partial<Record<FieldKind, number>>;
}

export const FIELDS: Record<FieldKind, FieldDef> = {
  grove: { name: "Grove", emoji: "🌳", makes: "timber", rate: [0, 8, 14, 22], cost: { wool: 10, honey: 5 }, blurb: "Trees to fell for timber; they grow back." },
  pasture: { name: "Sheep pasture", emoji: "🐑", makes: "wool", rate: [0, 6, 11, 18], cost: { timber: 15, honey: 5 }, blurb: "Woolly sheep, sheared for wool." },
  beehive: { name: "Beehive", emoji: "🐝", makes: "honey", rate: [0, 5, 9, 15], cost: { timber: 12, wool: 4 }, blurb: "Bees making honey." },
  cave: { name: "Crystal cave", emoji: "💎", makes: "crystal", rate: [0, 2, 4, 7], cost: { timber: 25, wool: 10, honey: 10 }, blurb: "Glittering crystals, slow to find." },
  meadow: { name: "Flower meadow", emoji: "🌸", helps: { beehive: 0.5, pasture: 0.2 }, cost: { honey: 6 }, blurb: "Flowers: beehives beside it make half as much again, pastures a fifth more." },
  pond: { name: "Pond", emoji: "💧", helps: { grove: 0.25, pasture: 0.25 }, cost: { timber: 10, wool: 5 }, blurb: "Water: groves and pastures beside it grow a quarter more." },
};

export function isFieldKind(value: unknown): value is FieldKind {
  return typeof value === "string" && value in FIELDS;
}

export const FIELD_MAX_LEVEL = 3;
/** A field fills up in this many hours, then waits to be harvested. */
export const FILL_HOURS = 8;

/** The cost of bringing a field to `level` (1 = making it). */
export function fieldCost(kind: FieldKind, level: number): Cost {
  return scaledCost(FIELDS[kind].cost, level, 1.8);
}

export interface Field {
  kind: FieldKind;
  level: number;
  /** When it was last harvested (or made), in milliseconds; 0 = not started yet. */
  since: number;
}

/** How much more a field grows thanks to the meadows and ponds beside it (1 = no more). */
export function neighbourBoost(fields: readonly (Field | null)[], index: number): number {
  const f = fields[index];
  if (!f) return 1;
  return 1 + neighbours(index).reduce((sum, i) => sum + (fields[i] ? (FIELDS[fields[i]!.kind].helps?.[f.kind] ?? 0) : 0), 0);
}

/** What a field grows an hour, with its neighbours and the village's buildings. */
export function fieldRate(village: Village, town: readonly (BuildingId | null)[], index: number): number {
  const f = village.fields[index];
  const def = f ? FIELDS[f.kind] : undefined;
  if (!f || !def?.makes || !def.rate) return 0;
  return def.rate[f.level] * neighbourBoost(village.fields, index) * resourceBoost(town, def.makes);
}

/** What's waiting in a field to be harvested (it stops growing when full). */
export function ready(village: Village, town: readonly (BuildingId | null)[], index: number, now: number): number {
  const f = village.fields[index];
  if (!f || !f.since || now <= f.since) return 0;
  const rate = fieldRate(village, town, index);
  return Math.min(rate * FILL_HOURS, (rate * (now - f.since)) / 3_600_000);
}

/** Everything ready across the fields, by resource. */
export function readyAll(village: Village, town: readonly (BuildingId | null)[], now: number): Record<Resource, number> {
  const out: Record<Resource, number> = { timber: 0, wool: 0, honey: 0, crystal: 0 };
  village.fields.forEach((f, i) => {
    const makes = f ? FIELDS[f.kind].makes : undefined;
    if (makes) out[makes] += ready(village, town, i, now);
  });
  return out;
}

/** What the fields grow an hour, altogether. */
export function rates(village: Village, town: readonly (BuildingId | null)[]): Record<Resource, number> {
  const out: Record<Resource, number> = { timber: 0, wool: 0, honey: 0, crystal: 0 };
  village.fields.forEach((f, i) => {
    const makes = f ? FIELDS[f.kind].makes : undefined;
    if (makes) out[makes] += fieldRate(village, town, i);
  });
  return out;
}

/** Start the clock on fields that haven't started yet (a new or older village). */
export function wake(village: Village, now: number): Village {
  if (village.fields.every((f) => !f || f.since)) return village;
  return { ...village, fields: village.fields.map((f) => (f && !f.since ? { ...f, since: now } : f)) };
}

/**
 * Bring in everything ready, as much as the storehouse holds. A field whose
 * harvest doesn't all fit keeps the rest for next time.
 */
export function harvest(village: Village, town: readonly (BuildingId | null)[], now: number): { village: Village; got: Record<Resource, number> } {
  const cap = capacity(village.levels, town);
  const resources = { ...village.resources };
  const got: Record<Resource, number> = { timber: 0, wool: 0, honey: 0, crystal: 0 };
  const fields = village.fields.map((f, i) => {
    const makes = f ? FIELDS[f.kind].makes : undefined;
    if (!f || !makes) return f;
    const amount = ready(village, town, i, now);
    const take = Math.max(0, Math.min(amount, cap - resources[makes]));
    resources[makes] += take;
    got[makes] += take;
    if (amount <= 0) return f;
    // What didn't fit stays in the field: the clock goes back by that much.
    const rate = fieldRate(village, town, i);
    const left = amount - take;
    return { ...f, since: left > 0 && rate > 0 ? now - (left / rate) * 3_600_000 : now };
  });
  return { village: { ...village, resources, fields }, got };
}

// --- Storage ----------------------------------------------------------------------

/** How much of each resource can be kept: 300, and 300 more for each storehouse level. */
export function capacity(levels: Village["levels"], town: readonly (BuildingId | null)[]): number {
  const level = town.includes("warehouse") ? Math.max(1, levels.warehouse ?? 1) : 0;
  return 300 + 300 * level;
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
  bed: { name: "Bed", emoji: "🛏️", w: 2, h: 3, layer: "floor", cost: { timber: 25, wool: 15 }, comfort: 6 },
  sofa: { name: "Sofa", emoji: "🛋️", w: 3, h: 1, layer: "floor", cost: { timber: 20, wool: 20 }, comfort: 5 },
  table: { name: "Table", emoji: "🍽️", w: 2, h: 2, layer: "floor", cost: { timber: 15 }, comfort: 2 },
  chair: { name: "Chair", emoji: "🪑", w: 1, h: 1, layer: "floor", cost: { timber: 6 }, comfort: 1 },
  desk: { name: "Desk", emoji: "✏️", w: 2, h: 1, layer: "floor", cost: { timber: 15 }, comfort: 2 },
  bookshelf: { name: "Bookshelf", emoji: "📚", w: 2, h: 1, layer: "floor", cost: { timber: 20 }, comfort: 3 },
  stove: { name: "Stove", emoji: "🍳", w: 1, h: 1, layer: "floor", cost: { timber: 10, crystal: 4 }, comfort: 2 },
  fridge: { name: "Icebox", emoji: "🧊", w: 1, h: 1, layer: "floor", cost: { timber: 8, crystal: 3, coins: 6 }, comfort: 2 },
  bath: { name: "Bathtub", emoji: "🛁", w: 2, h: 1, layer: "floor", cost: { timber: 12, crystal: 5 }, comfort: 4 },
  lamp: { name: "Lamp", emoji: "💡", w: 1, h: 1, layer: "floor", cost: { honey: 6, crystal: 2 }, comfort: 2 },
  plant: { name: "Plant", emoji: "🪴", w: 1, h: 1, layer: "floor", cost: { honey: 4 }, comfort: 2 },
  toybox: { name: "Toy box", emoji: "🧸", w: 1, h: 1, layer: "floor", cost: { timber: 6, wool: 4 }, comfort: 2 },
  rug: { name: "Rug", emoji: "🟥", w: 3, h: 2, layer: "rug", cost: { wool: 14 }, comfort: 2 },
  fireplace: { name: "Fireplace", emoji: "🔥", w: 2, h: 1, layer: "wall", cost: { timber: 10, crystal: 8 }, comfort: 5 },
  window: { name: "Window", emoji: "🪟", w: 1, h: 1, layer: "wall", cost: { timber: 6, crystal: 2 }, comfort: 1 },
  painting: { name: "Painting", emoji: "🖼️", w: 1, h: 1, layer: "wall", cost: { coins: 10, honey: 4 }, comfort: 2 },
  clock: { name: "Clock", emoji: "🕰️", w: 1, h: 1, layer: "wall", cost: { timber: 8, coins: 5 }, comfort: 1 },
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
  fields: (Field | null)[];
  /** Levels of the buildings that have them (the storehouse). */
  levels: Partial<Record<BuildingId, number>>;
  /** Each house's rooms, by the plot it stands on. */
  houses: Record<string, House>;
}

/** A new village: a grove, a pasture, a beehive beside a meadow, and a crystal cave, and a little of everything. */
export function newVillage(): Village {
  const fields: (Field | null)[] = Array.from({ length: FIELD_PLOTS }, () => null);
  fields[0] = { kind: "grove", level: 1, since: 0 };
  fields[5] = { kind: "pasture", level: 1, since: 0 };
  fields[10] = { kind: "beehive", level: 1, since: 0 };
  fields[11] = { kind: "meadow", level: 1, since: 0 };
  fields[15] = { kind: "cave", level: 1, since: 0 };
  return { resources: { timber: 150, wool: 100, honey: 80, crystal: 30 }, fields, levels: {}, houses: {} };
}

/** What's missing to pay for something ("12 timber, 5 coins"), or null when it can be paid. */
export function shortfall(cost: Cost, village: Village, coins: number): string | null {
  const missing: string[] = [];
  for (const r of RESOURCES) {
    const need = cost[r.id] ?? 0;
    const have = Math.floor(village.resources[r.id]);
    if (have < need) missing.push(`${need - have} ${r.name.toLowerCase()}`);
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

/** Give back what something cost (taking furniture away). */
export function refund(cost: Cost, village: Village, coins: number): { village: Village; coins: number } {
  const resources = { ...village.resources };
  for (const r of RESOURCES) resources[r.id] += cost[r.id] ?? 0;
  return { village: { ...village, resources }, coins: coins + (cost.coins ?? 0) };
}

/** A cost in words: "🪵 30 · 🧶 10 · 🪙 20". */
export function describeCost(cost: Cost): string {
  const parts = RESOURCES.filter((r) => cost[r.id]).map((r) => `${r.emoji} ${cost[r.id]}`);
  if (cost.coins) parts.push(`🪙 ${cost.coins}`);
  return parts.join(" · ") || "free";
}

/** Fields and resources from before the four resources (farms, woodcutters, quarries; wood, stone, grain). */
const OLD_FIELDS: Record<string, FieldKind> = { farm: "pasture", woodcutter: "grove", quarry: "cave" };

/** A stored village made whole: anything missing, old or out of shape set right. */
export function normalizeVillage(raw: unknown, town: readonly (BuildingId | null)[]): Village {
  const base = newVillage();
  const v = (raw && typeof raw === "object" ? raw : null) as (Partial<Village> & { resources?: Record<string, number> }) | null;
  if (!v) return base;
  const num = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : fallback);
  const old = v.resources && !("timber" in v.resources) && ("wood" in v.resources || "stone" in v.resources);
  const resources = old
    ? { timber: num(v.resources!.wood, 150), wool: num(v.resources!.grain, 100), honey: 80, crystal: Math.round(num(v.resources!.stone, 120) / 4) }
    : {
        timber: num(v.resources?.timber, base.resources.timber),
        wool: num(v.resources?.wool, base.resources.wool),
        honey: num(v.resources?.honey, base.resources.honey),
        crystal: num(v.resources?.crystal, base.resources.crystal),
      };
  const fields = Array.from({ length: FIELD_PLOTS }, (_, i) => {
    const f = Array.isArray(v.fields) ? (v.fields[i] as (Partial<Field> & { kind?: string }) | null) : base.fields[i];
    if (!f) return null;
    const kind = isFieldKind(f.kind) ? f.kind : f.kind && OLD_FIELDS[f.kind];
    if (!kind) return null;
    const level = FIELDS[kind].rate ? Math.max(1, Math.min(FIELD_MAX_LEVEL, Math.floor(num(f.level, 1)))) : 1;
    return { kind, level, since: num(f.since, 0) };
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
  return { resources, fields, levels, houses };
}

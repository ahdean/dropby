/**
 * The land around the village, and the insides of its buildings (home.ts).
 *
 * Fields: a ring of plots around the village. Groves grow timber, sheep
 * pastures grow wool, beehives make honey and the crystal cave yields
 * crystals (slowly: they're rare). Each field fills up by itself over about
 * eight hours and then waits to be harvested: one Harvest brings in
 * everything ready, as much as the storehouse holds. Where things go matters:
 * a flower meadow makes the beehives beside it busier, and a pond helps the
 * groves and pastures next to it. Fields can be raised to level 3.
 *
 * Inside the buildings: each building stands on a lot with a yard, to build
 * walls on, furnish, garden and improve (home.ts).
 *
 * Adding a field kind: add it to FIELDS.
 */
import { PLOTS, building, resourceBoost, scaledCost, type BuildingId, type Cost, type Resource } from "./town";
import { homesComfort, houseFromRooms, improvements, normalizeLot, type Lot } from "./home";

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
  return def.rate[f.level] * neighbourBoost(village.fields, index) * (resourceBoost(town, def.makes) + improvements(village.lots, town).boost[def.makes]);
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
  const cap = capacity(village, town);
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

/** How much of each resource can be kept: 300, 300 more for each storehouse level, and more for its shelves. */
export function capacity(village: Pick<Village, "levels" | "lots">, town: readonly (BuildingId | null)[]): number {
  const level = town.includes("warehouse") ? Math.max(1, village.levels.warehouse ?? 1) : 0;
  return 300 + 300 * level + improvements(village.lots, town).storage;
}

// --- Homes -----------------------------------------------------------------------

/** How comfy all the homes are together (their furniture, and what a home needs). */
export function comfort(village: Pick<Village, "lots">, town: readonly (BuildingId | null)[]): number {
  return homesComfort(village.lots, town);
}

/** More XP from comfy homes: 2% for every 10 comfort, up to 30%. */
export function homeBoost(village: Pick<Village, "lots">, town: readonly (BuildingId | null)[]): number {
  return 1 + Math.min(0.3, Math.floor(comfort(village, town) / 10) * 0.02);
}

// --- The village as a whole -------------------------------------------------------

export interface Village {
  resources: Record<Resource, number>;
  fields: (Field | null)[];
  /** Levels of the buildings that have them (the storehouse). */
  levels: Partial<Record<BuildingId, number>>;
  /** The inside and yard of each building that has been changed, by the plot it stands on. */
  lots: Record<string, Lot>;
}

/** A new village: a grove, a pasture, a beehive beside a meadow, and a crystal cave, and a little of everything. */
export function newVillage(): Village {
  const fields: (Field | null)[] = Array.from({ length: FIELD_PLOTS }, () => null);
  fields[0] = { kind: "grove", level: 1, since: 0 };
  fields[5] = { kind: "pasture", level: 1, since: 0 };
  fields[10] = { kind: "beehive", level: 1, since: 0 };
  fields[11] = { kind: "meadow", level: 1, since: 0 };
  fields[15] = { kind: "cave", level: 1, since: 0 };
  return { resources: { timber: 150, wool: 100, honey: 80, crystal: 30 }, fields, levels: {}, lots: {} };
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

/** Give back what something cost (taking something away). */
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
  const lots: Record<string, Lot> = {};
  for (let plot = 0; plot < PLOTS; plot++) {
    const b = town[plot];
    if (!b) continue;
    const fixed = normalizeLot((v.lots as Record<string, unknown> | undefined)?.[String(plot)], b);
    // A house from before lots: its three rooms of furniture move into a new house.
    const old = (v as { houses?: Record<string, { rooms?: unknown }> }).houses?.[String(plot)];
    const moved = fixed ?? (b === "house" && old?.rooms ? houseFromRooms(old.rooms) : null);
    if (moved) {
      lots[String(plot)] = moved.lot;
      // What didn't fit in a rebuilt lot is handed back.
      for (const cost of moved.refund) for (const r of RESOURCES) resources[r.id] += cost[r.id] ?? 0;
    }
  }
  const levels: Village["levels"] = {};
  for (const [id, level] of Object.entries(v.levels ?? {})) {
    const max = building(id as BuildingId)?.maxLevel;
    if (max) levels[id as BuildingId] = Math.max(1, Math.min(max, Math.floor(num(level, 1))));
  }
  return { resources, fields, levels, lots };
}

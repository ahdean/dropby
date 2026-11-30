/**
 * The village the two players build together, in the middle of their fields
 * (village.ts). Buildings stand on the village's plots and are paid for with
 * the shared coins (from the arena, the training games and the story) and the
 * wood, stone and grain the fields make. Each building helps both heroes: some
 * make training count for more, some raise an attribute for both when built,
 * some bring more XP or coins, some make the fields produce more or the
 * warehouse hold more. Houses can be furnished inside (village.ts).
 *
 * Adding a building: add it to BUILDINGS.
 */
import type { AttributeChange, AttributeId } from "./attributes";

export type BuildingId =
  | "cottage"
  | "well"
  | "garden"
  | "library"
  | "yard"
  | "forge"
  | "tower"
  | "shrine"
  | "market"
  | "warehouse"
  | "mill"
  | "sawmill"
  | "stoneworks"
  | "house";

export type Resource = "wood" | "stone" | "grain";

/** What something costs: coins and resources. */
export type Cost = Partial<Record<Resource | "coins", number>>;

export interface Building {
  id: BuildingId;
  name: string;
  emoji: string;
  cost: Cost;
  blurb: string;
  /** How many the village can have (1 unless set). */
  max?: number;
  /** Can be raised to this level (each level costs more). */
  maxLevel?: number;
  /** Training of these attributes counts half as much again. */
  trains?: AttributeId[];
  /** Raised for both heroes when it is built. */
  onBuild?: AttributeChange;
  /** More XP from everything (0.1 = 10% more). */
  xpBonus?: number;
  /** More coins from everything. */
  coinBonus?: number;
  /** The fields make more of a resource (0.25 = a quarter more). */
  boosts?: Partial<Record<Resource, number>>;
  /** A home with rooms to furnish. */
  house?: boolean;
}

export const BUILDINGS: readonly Building[] = [
  { id: "house", name: "House", emoji: "🏠", cost: { coins: 20, wood: 60, stone: 40 }, max: 4, house: true, blurb: "A home with three rooms to furnish: comfy homes bring more XP." },
  { id: "warehouse", name: "Warehouse", emoji: "🏚️", cost: { wood: 40, stone: 30 }, maxLevel: 5, blurb: "Holds more wood, stone and grain; raise it to hold more still." },
  { id: "mill", name: "Windmill", emoji: "🌀", cost: { coins: 20, wood: 60, stone: 30 }, boosts: { grain: 0.25 }, blurb: "Grinds the grain: farms make a quarter more." },
  { id: "sawmill", name: "Sawmill", emoji: "🪚", cost: { coins: 20, wood: 30, stone: 50 }, boosts: { wood: 0.25 }, blurb: "Woodcutters make a quarter more." },
  { id: "stoneworks", name: "Stoneworks", emoji: "🧱", cost: { coins: 20, wood: 50, stone: 30 }, boosts: { stone: 0.25 }, blurb: "Quarries make a quarter more." },
  { id: "cottage", name: "Cottage", emoji: "🏡", cost: { coins: 20, wood: 30, stone: 10 }, blurb: "A place to rest: 10% more XP for both.", xpBonus: 0.1 },
  { id: "well", name: "Well", emoji: "🪣", cost: { coins: 25, stone: 30 }, blurb: "Fresh water: +1 Resilient for both; resilience trains faster.", onBuild: { resilient: 1 }, trains: ["resilient"] },
  { id: "garden", name: "Garden", emoji: "🌻", cost: { coins: 30, wood: 10, grain: 30 }, blurb: "Something to care for: +1 Compassion for both; compassion trains faster.", onBuild: { compassion: 1 }, trains: ["compassion"] },
  { id: "library", name: "Library", emoji: "📚", cost: { coins: 40, wood: 50, stone: 20 }, blurb: "Clever and Inventive train faster.", trains: ["clever", "inventive"] },
  { id: "yard", name: "Training Yard", emoji: "🎯", cost: { coins: 40, wood: 40, stone: 10 }, blurb: "Fast and Hard-working train faster.", trains: ["fast", "hardWorking"] },
  { id: "forge", name: "Forge", emoji: "⚒️", cost: { coins: 50, wood: 20, stone: 50 }, blurb: "+1 Strong for both; Strong and Inventive train faster.", onBuild: { strong: 1 }, trains: ["strong", "inventive"] },
  { id: "tower", name: "Watchtower", emoji: "🗼", cost: { coins: 50, wood: 30, stone: 60 }, blurb: "+1 Fearless and +1 Noble for both.", onBuild: { fearless: 1, noble: 1 } },
  { id: "shrine", name: "Shrine", emoji: "⛩️", cost: { coins: 50, stone: 40, grain: 20 }, blurb: "+1 Honesty and +1 Selflessness for both.", onBuild: { honesty: 1, selflessness: 1 } },
  { id: "market", name: "Market", emoji: "🏪", cost: { coins: 60, wood: 40, stone: 40, grain: 40 }, blurb: "+1 Ambition for both; 20% more coins from everything.", onBuild: { ambition: 1 }, coinBonus: 0.2 },
];

/** How many building plots the village has (in the middle of the fields). */
export const PLOTS = 16;

export function building(id: BuildingId): Building {
  return BUILDINGS.find((b) => b.id === id)!;
}

export function isBuildingId(value: unknown): value is BuildingId {
  return BUILDINGS.some((b) => b.id === value);
}

/** The buildings standing in a village. */
export function built(plots: readonly (BuildingId | null)[]): Building[] {
  return plots.filter((p): p is BuildingId => p !== null && isBuildingId(p)).map(building);
}

/** How much more training of an attribute counts, with these buildings (1 or 1.5). */
export function trainingBoost(plots: readonly (BuildingId | null)[], attribute: AttributeId): number {
  return built(plots).some((b) => b.trains?.includes(attribute)) ? 1.5 : 1;
}

export function xpBoost(plots: readonly (BuildingId | null)[]): number {
  return 1 + built(plots).reduce((sum, b) => sum + (b.xpBonus ?? 0), 0);
}

export function coinBoost(plots: readonly (BuildingId | null)[]): number {
  return 1 + built(plots).reduce((sum, b) => sum + (b.coinBonus ?? 0), 0);
}

/** How much more the fields make of a resource, with these buildings (1 = no more). */
export function resourceBoost(plots: readonly (BuildingId | null)[], resource: Resource): number {
  return 1 + built(plots).reduce((sum, b) => sum + (b.boosts?.[resource] ?? 0), 0);
}

/** A cost raised for a higher level: about 1.6 times as much for each level above 1, in fives. */
export function scaledCost(cost: Cost, level: number): Cost {
  const factor = 1.6 ** Math.max(0, level - 1);
  return Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round(((v ?? 0) * factor) / 5) * 5])) as Cost;
}

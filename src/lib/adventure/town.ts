/**
 * The village the two players build together, in the middle of their fields
 * (village.ts). Buildings stand on the village's plots and are paid for with
 * the shared coins (from the arena, the training games and the story) and the
 * timber, wool, honey and crystals the fields grow. Each building helps both
 * heroes: some make training count for more, some raise an attribute for both
 * when built, some bring more XP or coins, some make a kind of field grow more
 * or the storehouse hold more. Houses can be furnished inside (village.ts).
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
  | "sawmill"
  | "weaver"
  | "apiary"
  | "gemcutter"
  | "house";

export type Resource = "timber" | "wool" | "honey" | "crystal";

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
  { id: "house", name: "House", emoji: "🏠", cost: { coins: 20, timber: 60, wool: 20, crystal: 5 }, max: 4, house: true, blurb: "A home with three rooms to furnish: comfy homes bring more XP." },
  { id: "warehouse", name: "Storehouse", emoji: "🏚️", cost: { timber: 50, wool: 20 }, maxLevel: 3, blurb: "Keeps more of everything; raise it to keep more still." },
  { id: "sawmill", name: "Sawmill", emoji: "🪚", cost: { coins: 15, timber: 40, crystal: 5 }, boosts: { timber: 0.25 }, blurb: "Groves give a quarter more timber." },
  { id: "weaver", name: "Weaver", emoji: "🧵", cost: { coins: 15, timber: 40, honey: 15 }, boosts: { wool: 0.25 }, blurb: "Pastures give a quarter more wool." },
  { id: "apiary", name: "Apiary", emoji: "🍯", cost: { coins: 15, timber: 30, wool: 20 }, boosts: { honey: 0.25 }, blurb: "Beehives give a quarter more honey." },
  { id: "gemcutter", name: "Gem cutter", emoji: "💠", cost: { coins: 25, timber: 50, honey: 30 }, boosts: { crystal: 0.25 }, blurb: "The cave gives a quarter more crystals." },
  { id: "cottage", name: "Cottage", emoji: "🏡", cost: { coins: 20, timber: 30, wool: 10 }, blurb: "A place to rest: 10% more XP for both.", xpBonus: 0.1 },
  { id: "well", name: "Well", emoji: "🪣", cost: { coins: 25, timber: 20, crystal: 5 }, blurb: "Fresh water: +1 Resilient for both; resilience trains faster.", onBuild: { resilient: 1 }, trains: ["resilient"] },
  { id: "garden", name: "Garden", emoji: "🌻", cost: { coins: 30, timber: 10, honey: 25 }, blurb: "Something to care for: +1 Compassion for both; compassion trains faster.", onBuild: { compassion: 1 }, trains: ["compassion"] },
  { id: "library", name: "Library", emoji: "📚", cost: { coins: 40, timber: 50, crystal: 10 }, blurb: "Clever and Inventive train faster.", trains: ["clever", "inventive"] },
  { id: "yard", name: "Training Yard", emoji: "🎯", cost: { coins: 40, timber: 40, wool: 15 }, blurb: "Fast and Hard-working train faster.", trains: ["fast", "hardWorking"] },
  { id: "forge", name: "Forge", emoji: "⚒️", cost: { coins: 50, timber: 30, crystal: 15 }, blurb: "+1 Strong for both; Strong and Inventive train faster.", onBuild: { strong: 1 }, trains: ["strong", "inventive"] },
  { id: "tower", name: "Watchtower", emoji: "🗼", cost: { coins: 50, timber: 60, crystal: 10 }, blurb: "+1 Fearless and +1 Noble for both.", onBuild: { fearless: 1, noble: 1 } },
  { id: "shrine", name: "Shrine", emoji: "⛩️", cost: { coins: 50, honey: 30, crystal: 10 }, blurb: "+1 Honesty and +1 Selflessness for both.", onBuild: { honesty: 1, selflessness: 1 } },
  { id: "market", name: "Market", emoji: "🏪", cost: { coins: 60, timber: 40, wool: 30, honey: 30 }, blurb: "+1 Ambition for both; 20% more coins from everything.", onBuild: { ambition: 1 }, coinBonus: 0.2 },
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

/** Buildings from before the four resources, and what they became. */
export const RENAMED_BUILDINGS: Record<string, BuildingId> = { mill: "apiary", stoneworks: "gemcutter" };

/** How much more the fields make of a resource, with these buildings (1 = no more). */
export function resourceBoost(plots: readonly (BuildingId | null)[], resource: Resource): number {
  return 1 + built(plots).reduce((sum, b) => sum + (b.boosts?.[resource] ?? 0), 0);
}

/** A cost raised for a higher level: `step` times as much for each level above 1, in fives. */
export function scaledCost(cost: Cost, level: number, step = 1.6): Cost {
  const factor = step ** Math.max(0, level - 1);
  return Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round(((v ?? 0) * factor) / 5) * 5])) as Cost;
}

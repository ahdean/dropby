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
  | "house"
  // Once the hamlet grows into a village:
  | "bakery"
  | "school"
  | "stables"
  | "bathhouse"
  | "townhall"
  | "observatory"
  | "park"
  | "fountain"
  | "statue"
  // Once the village grows into a town:
  | "castle"
  | "university"
  | "harbor"
  | "colosseum"
  | "oldoak"
  | "museum";

export type Resource = "timber" | "wool" | "honey" | "crystal";

/** What something costs: coins and resources. */
export type Cost = Partial<Record<Resource | "coins", number>>;

export interface Building {
  id: BuildingId;
  name: string;
  emoji: string;
  cost: Cost;
  blurb: string;
  /** How many the village can have (1 unless set)… */
  max?: number;
  /** …and how many more each time it grows (village.ts STAGES). */
  perStage?: number;
  /** Can only be built once the village has grown this far (0 = from the start). */
  stage?: number;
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
  { id: "house", name: "House", emoji: "🏠", cost: { coins: 20, timber: 60, wool: 20, crystal: 5 }, max: 4, perStage: 2, house: true, blurb: "A home with rooms to furnish: comfy homes bring more XP." },
  { id: "warehouse", name: "Storehouse", emoji: "🏚️", cost: { timber: 50, wool: 20 }, maxLevel: 3, blurb: "Keeps more of everything; raise it to keep more still." },
  { id: "sawmill", name: "Sawmill", emoji: "🪚", cost: { coins: 15, timber: 40, crystal: 5 }, perStage: 1, boosts: { timber: 0.25 }, blurb: "Groves give a quarter more timber." },
  { id: "weaver", name: "Weaver", emoji: "🧵", cost: { coins: 15, timber: 40, honey: 15 }, perStage: 1, boosts: { wool: 0.25 }, blurb: "Pastures give a quarter more wool." },
  { id: "apiary", name: "Apiary", emoji: "🍯", cost: { coins: 15, timber: 30, wool: 20 }, perStage: 1, boosts: { honey: 0.25 }, blurb: "Beehives give a quarter more honey." },
  { id: "gemcutter", name: "Gem cutter", emoji: "💠", cost: { coins: 25, timber: 50, honey: 30 }, perStage: 1, boosts: { crystal: 0.25 }, blurb: "The cave gives a quarter more crystals." },
  { id: "cottage", name: "Cottage", emoji: "🏡", cost: { coins: 20, timber: 30, wool: 10 }, blurb: "A place to rest: 10% more XP for both.", xpBonus: 0.1 },
  { id: "well", name: "Well", emoji: "🪣", cost: { coins: 25, timber: 20, crystal: 5 }, blurb: "Fresh water: +1 Resilient for both; resilience trains faster.", onBuild: { resilient: 1 }, trains: ["resilient"] },
  { id: "garden", name: "Garden", emoji: "🌻", cost: { coins: 30, timber: 10, honey: 25 }, blurb: "Something to care for: +1 Compassion for both; compassion trains faster.", onBuild: { compassion: 1 }, trains: ["compassion"] },
  { id: "library", name: "Library", emoji: "📚", cost: { coins: 40, timber: 50, crystal: 10 }, blurb: "Clever and Inventive train faster.", trains: ["clever", "inventive"] },
  { id: "yard", name: "Training Yard", emoji: "🎯", cost: { coins: 40, timber: 40, wool: 15 }, blurb: "Fast and Hard-working train faster.", trains: ["fast", "hardWorking"] },
  { id: "forge", name: "Forge", emoji: "⚒️", cost: { coins: 50, timber: 30, crystal: 15 }, blurb: "+1 Strong for both; Strong and Inventive train faster.", onBuild: { strong: 1 }, trains: ["strong", "inventive"] },
  { id: "tower", name: "Watchtower", emoji: "🗼", cost: { coins: 50, timber: 60, crystal: 10 }, blurb: "+1 Fearless and +1 Noble for both.", onBuild: { fearless: 1, noble: 1 } },
  { id: "shrine", name: "Shrine", emoji: "⛩️", cost: { coins: 50, honey: 30, crystal: 10 }, blurb: "+1 Honesty and +1 Selflessness for both.", onBuild: { honesty: 1, selflessness: 1 } },
  { id: "market", name: "Market", emoji: "🏪", cost: { coins: 60, timber: 40, wool: 30, honey: 30 }, blurb: "+1 Ambition for both; 20% more coins from everything.", onBuild: { ambition: 1 }, coinBonus: 0.2 },
  // The village.
  { id: "bakery", name: "Bakery", emoji: "🥖", stage: 1, cost: { coins: 40, timber: 60, honey: 40 }, blurb: "Warm bread every morning: 5% more XP for both; Hard-working trains faster.", xpBonus: 0.05, trains: ["hardWorking"] },
  { id: "school", name: "School", emoji: "🏫", stage: 1, cost: { coins: 60, timber: 80, crystal: 20 }, blurb: "+1 Clever for both; Clever and Honesty train faster.", onBuild: { clever: 1 }, trains: ["clever", "honesty"] },
  { id: "stables", name: "Stables", emoji: "🐴", stage: 1, cost: { coins: 50, timber: 70, wool: 40 }, blurb: "+1 Fast for both; Fast trains faster.", onBuild: { fast: 1 }, trains: ["fast"] },
  { id: "bathhouse", name: "Bathhouse", emoji: "♨️", stage: 1, cost: { coins: 50, timber: 40, honey: 20, crystal: 25 }, blurb: "Hot springs: +1 Compassion and +1 Resilient for both.", onBuild: { compassion: 1, resilient: 1 } },
  { id: "townhall", name: "Town Hall", emoji: "🏛️", stage: 1, cost: { coins: 100, timber: 120, wool: 60, crystal: 40 }, blurb: "+1 Noble for both; 15% more coins from everything.", onBuild: { noble: 1 }, coinBonus: 0.15 },
  { id: "observatory", name: "Observatory", emoji: "🔭", stage: 1, cost: { coins: 80, timber: 60, crystal: 50 }, blurb: "+1 Inventive for both; the cave gives a fifth more crystals.", onBuild: { inventive: 1 }, boosts: { crystal: 0.2 } },
  { id: "park", name: "Park", emoji: "🌳", stage: 1, max: 2, perStage: 2, cost: { coins: 10, timber: 20, honey: 10 }, blurb: "Lawns, trees and a bench: 2% more XP for both.", xpBonus: 0.02 },
  { id: "fountain", name: "Fountain", emoji: "⛲", stage: 1, max: 1, perStage: 1, cost: { coins: 15, timber: 10, crystal: 15 }, blurb: "Make a wish: 2% more XP for both.", xpBonus: 0.02 },
  { id: "statue", name: "Statue", emoji: "🗿", stage: 1, max: 1, perStage: 1, cost: { coins: 20, crystal: 20 }, blurb: "A hero in stone: 2% more XP for both.", xpBonus: 0.02 },
  // The town.
  { id: "castle", name: "Castle", emoji: "🏰", stage: 2, cost: { coins: 200, timber: 250, wool: 100, crystal: 100 }, blurb: "+1 Noble, Strong and Fearless for both; 10% more XP.", onBuild: { noble: 1, strong: 1, fearless: 1 }, xpBonus: 0.1 },
  { id: "university", name: "University", emoji: "🎓", stage: 2, cost: { coins: 150, timber: 150, honey: 60, crystal: 80 }, blurb: "+1 Clever for both; 10% more XP; Inventive and Honesty train faster.", onBuild: { clever: 1 }, xpBonus: 0.1, trains: ["inventive", "honesty"] },
  { id: "harbor", name: "Harbour", emoji: "⚓", stage: 2, cost: { coins: 120, timber: 200, wool: 80 }, blurb: "Ships come and go: 15% more coins, and a tenth more wool and honey.", coinBonus: 0.15, boosts: { wool: 0.1, honey: 0.1 } },
  { id: "colosseum", name: "Colosseum", emoji: "🏟️", stage: 2, cost: { coins: 150, timber: 120, crystal: 60 }, blurb: "+1 Strong and +1 Fearless for both; both train faster.", onBuild: { strong: 1, fearless: 1 }, trains: ["strong", "fearless"] },
  { id: "oldoak", name: "Great Oak", emoji: "🌲", stage: 2, cost: { coins: 100, wool: 100, honey: 100, crystal: 40 }, blurb: "An ancient tree at the heart of town: every field gives a tenth more.", boosts: { timber: 0.1, wool: 0.1, honey: 0.1, crystal: 0.1 } },
  { id: "museum", name: "Museum", emoji: "🏺", stage: 2, cost: { coins: 120, timber: 100, crystal: 50 }, blurb: "+1 Honesty and +1 Ambition for both; 5% more XP.", onBuild: { honesty: 1, ambition: 1 }, xpBonus: 0.05 },
];

/**
 * How many building plots the village can ever have. A new village has 16;
 * growing opens more (village.ts STAGES). The town list always has room for
 * all of them; plots not open yet stay empty.
 */
export const PLOTS = 52;

/** How many of a building the village can have, as big as it is now. */
export const maxCount = (b: Building, stage: number) => (b.max ?? 1) + (b.perStage ?? 0) * stage;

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

/**
 * The twelve attributes every hero has, from 1 to 1000. They go up (and down)
 * with what the two players do: training games, the arena, the story's
 * dilemmas and the village they build.
 *
 * Every 20 points is a tier with its own colour and pattern: fill the blue
 * bar (20) and a green one starts (21 to 40), then gold, violet, crimson and
 * prismatic, and past 120 forty-four more, from Obsidian and Jade through
 * the gems, the sky and the stars to Mythic, Divine, Eternal and, at 1000,
 * Apex. Each tier takes more training per point, and in the arena points
 * past 20 count for less and less (see effective).
 */

export const ATTRIBUTES = [
  { id: "clever", name: "Clever", emoji: "🧠", blurb: "Sees the trick in things." },
  { id: "fast", name: "Fast", emoji: "💨", blurb: "Quick on their feet." },
  { id: "strong", name: "Strong", emoji: "💪", blurb: "Hard to push around." },
  { id: "noble", name: "Noble", emoji: "👑", blurb: "Does the right thing, gracefully." },
  { id: "compassion", name: "Compassion", emoji: "💗", blurb: "Feels for others." },
  { id: "fearless", name: "Fearless", emoji: "🔥", blurb: "Walks toward trouble." },
  { id: "inventive", name: "Inventive", emoji: "⚙️", blurb: "Makes something out of nothing." },
  { id: "resilient", name: "Resilient", emoji: "🛡️", blurb: "Gets back up." },
  { id: "hardWorking", name: "Hard-working", emoji: "⛏️", blurb: "Keeps at it." },
  { id: "honesty", name: "Honesty", emoji: "⚖️", blurb: "Says what's true." },
  { id: "selflessness", name: "Selflessness", emoji: "🤲", blurb: "Puts others first." },
  { id: "ambition", name: "Ambition", emoji: "⭐", blurb: "Aims high." },
] as const;

export type AttributeId = (typeof ATTRIBUTES)[number]["id"];
export type Attributes = Record<AttributeId, number>;
export type AttributeChange = Partial<Record<AttributeId, number>>;

export const ATTRIBUTE_IDS = ATTRIBUTES.map((a) => a.id) as AttributeId[];
export const ATTR_MIN = 1;
/** Points in each tier. */
export const ATTR_TIER = 20;

/** The tiers, each 20 points: a colour and a pattern for its bar. */
export type TierPattern = "plain" | "shine" | "stripes" | "checks" | "dots" | "rainbow" | "sparkle" | "waves" | "glow" | "stars" | "flame" | "galaxy";

export interface AttrTier {
  name: string;
  color: string;
  dark: string;
  pattern: TierPattern;
}

const T = (name: string, color: string, dark: string, pattern: TierPattern): AttrTier => ({ name, color, dark, pattern });

export const ATTR_TIERS: readonly AttrTier[] = [
  T("Blue", "#3f8fe0", "#2a66a8", "plain"),
  T("Green", "#3fbf62", "#2a8a45", "shine"),
  T("Gold", "#f2c230", "#c08a10", "stripes"),
  T("Violet", "#a46be0", "#7140b0", "checks"),
  T("Crimson", "#e0483c", "#a42820", "dots"),
  T("Prismatic", "#f0f0f0", "#9aa0b0", "rainbow"),
  // Past 120: stones and gems…
  T("Obsidian", "#3a3448", "#14101c", "shine"),
  T("Jade", "#4ab88a", "#2a7a58", "waves"),
  T("Sapphire", "#3a5ad8", "#1c2e90", "sparkle"),
  T("Ruby", "#d8284a", "#8a1028", "sparkle"),
  T("Emerald", "#2ac86a", "#127a3a", "sparkle"),
  T("Amethyst", "#9a5ad8", "#5a2a90", "sparkle"),
  T("Topaz", "#f0a030", "#b06a10", "sparkle"),
  T("Pearl", "#f4eee4", "#c8bcae", "glow"),
  T("Opal", "#e8f4f4", "#a8c8d8", "rainbow"),
  T("Moonstone", "#c8d4f0", "#8a98c0", "glow"),
  T("Sunstone", "#f8b060", "#d07020", "glow"),
  // …the sky…
  T("Starlight", "#f0f0ff", "#9aa0d8", "stars"),
  T("Aurora", "#5af0b0", "#7a5ae0", "waves"),
  T("Nebula", "#c05ae0", "#3a2a90", "galaxy"),
  T("Comet", "#a8e0ff", "#3a7ab0", "flame"),
  T("Eclipse", "#2a2a3a", "#f0c040", "glow"),
  T("Solar Flare", "#ffb020", "#e04010", "flame"),
  T("Lunar", "#dcdce8", "#7a7a90", "stars"),
  T("Celestial", "#8ac8ff", "#f0f0ff", "stars"),
  T("Astral", "#7a8aff", "#2a2a80", "galaxy"),
  T("Cosmic", "#5a3ad8", "#ff6ad0", "galaxy"),
  T("Galactic", "#3a2a80", "#e0c0ff", "galaxy"),
  T("Quasar", "#40e0ff", "#ffffff", "glow"),
  T("Pulsar", "#e040ff", "#40e0ff", "waves"),
  T("Supernova", "#fff0a0", "#ff4a2a", "flame"),
  // …and beyond.
  T("Void", "#0a0a12", "#5a3a90", "stars"),
  T("Ethereal", "#e8f0ff", "#b0c0ff", "glow"),
  T("Phantom", "#8a8aa8", "#3a3a58", "waves"),
  T("Spectral", "#c8f0e8", "#6ab0a0", "rainbow"),
  T("Mythic", "#e05a2a", "#5a1a8a", "flame"),
  T("Legendary", "#ff9a20", "#c84a00", "sparkle"),
  T("Fabled", "#5ad0c0", "#2a6a9a", "sparkle"),
  T("Heroic", "#e03a3a", "#f2c230", "stripes"),
  T("Titan", "#8a7a6a", "#3a3028", "checks"),
  T("Olympian", "#f8f0d8", "#d0a030", "glow"),
  T("Divine", "#fff8d0", "#f0c040", "glow"),
  T("Seraphic", "#ffffff", "#f0d8a0", "sparkle"),
  T("Radiant", "#ffe860", "#ffffff", "glow"),
  T("Transcendent", "#b0f0ff", "#e0b0ff", "rainbow"),
  T("Eternal", "#f0c040", "#2a2a3a", "stars"),
  T("Infinite", "#4a2ad8", "#40f0e0", "galaxy"),
  T("Primordial", "#3a6a2a", "#e05a1a", "flame"),
  T("Omega", "#1a1a2a", "#ffffff", "sparkle"),
  T("Apex", "#ffffff", "#ffd040", "rainbow"),
];

export const ATTR_MAX = ATTR_TIER * ATTR_TIERS.length;

/** Which tier a value is in (0: Blue, 1–20; 1: Green, 21–40; …). */
export const tierOf = (value: number) => Math.min(ATTR_TIERS.length - 1, Math.max(0, Math.floor((value - 1) / ATTR_TIER)));

/** How far into its tier a value is (1 to 20). */
export const inTier = (value: number) => value - tierOf(value) * ATTR_TIER;

/**
 * Training it takes to raise a value by one, compared with the first tier:
 * half as much again for each tier up to Prismatic, then a fifth as much
 * again for each tier past it (so 1000 is a long, long way, but not endless).
 */
export function trainingPace(value: number): number {
  const tier = tierOf(Math.min(ATTR_MAX, value + 1));
  return 1 + 0.5 * Math.min(tier, 5) + 0.2 * Math.max(0, tier - 5);
}

/** The tiers to show: every one reached among these values, and the next one up (the rest stay a surprise). */
export function tiersToShow(values: readonly number[]): readonly AttrTier[] {
  const top = Math.max(0, ...values.map(tierOf));
  return ATTR_TIERS.slice(0, Math.min(ATTR_TIERS.length, top + 2));
}

/**
 * What an attribute counts as in the arena: in full up to 20, then less for
 * each point past it (40 counts as about 23, 120 as about 27), so higher
 * tiers help without breaking the game.
 */
export const effective = (value: number) => (value <= ATTR_TIER ? value : ATTR_TIER + 10 * (1 - 1 / (1 + (value - ATTR_TIER) / 40)));

export function effectiveAttributes(attributes: Attributes): Attributes {
  return Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, effective(attributes[id])])) as Attributes;
}

export function attribute(id: AttributeId) {
  return ATTRIBUTES.find((a) => a.id === id)!;
}

/** Every attribute at the same value. */
export function flatAttributes(value: number): Attributes {
  return Object.fromEntries(ATTRIBUTE_IDS.map((id) => [id, value])) as Attributes;
}

export function clampAttribute(value: number): number {
  return Math.min(ATTR_MAX, Math.max(ATTR_MIN, Math.round(value)));
}

/** Attributes with a change applied, each kept between 1 and 1000. */
export function changeAttributes(attributes: Attributes, change: AttributeChange | undefined): Attributes {
  if (!change) return attributes;
  const next = { ...attributes };
  for (const [id, delta] of Object.entries(change) as [AttributeId, number][]) {
    if (id in next && Number.isFinite(delta)) next[id] = clampAttribute(next[id] + delta);
  }
  return next;
}

/** "+1 Clever, −1 Honesty": a change in words. */
export function describeChange(change: AttributeChange | undefined): string {
  if (!change) return "";
  return (Object.entries(change) as [AttributeId, number][])
    .filter(([, d]) => d !== 0)
    .map(([id, d]) => `${d > 0 ? "+" : "−"}${Math.abs(d)} ${attribute(id).name}`)
    .join(", ");
}

/** The highest attributes, best first (ties in the list's order). */
export function topAttributes(attributes: Attributes, count = 2): AttributeId[] {
  return [...ATTRIBUTE_IDS].sort((a, b) => attributes[b] - attributes[a]).slice(0, count);
}

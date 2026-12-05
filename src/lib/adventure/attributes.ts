/**
 * The twelve attributes every hero has, from 1 to 120. They go up (and down)
 * with what the two players do: training games, the arena, the story's
 * dilemmas and the village they build.
 *
 * Every 20 points is a tier with its own colour and pattern: fill the blue
 * bar (20) and a green one starts (21 to 40), then gold, violet, crimson and
 * prismatic. Each tier takes more training per point, and in the arena
 * points past 20 count for less and less (see effective).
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
export const ATTR_TIERS = [
  { name: "Blue", color: "#3f8fe0", dark: "#2a66a8", pattern: "plain" },
  { name: "Green", color: "#3fbf62", dark: "#2a8a45", pattern: "shine" },
  { name: "Gold", color: "#f2c230", dark: "#c08a10", pattern: "stripes" },
  { name: "Violet", color: "#a46be0", dark: "#7140b0", pattern: "checks" },
  { name: "Crimson", color: "#e0483c", dark: "#a42820", pattern: "dots" },
  { name: "Prismatic", color: "#f0f0f0", dark: "#9aa0b0", pattern: "rainbow" },
] as const;
export type AttrTier = (typeof ATTR_TIERS)[number];

export const ATTR_MAX = ATTR_TIER * ATTR_TIERS.length;

/** Which tier a value is in (0: Blue, 1–20; 1: Green, 21–40; …). */
export const tierOf = (value: number) => Math.min(ATTR_TIERS.length - 1, Math.max(0, Math.floor((value - 1) / ATTR_TIER)));

/** How far into its tier a value is (1 to 20). */
export const inTier = (value: number) => value - tierOf(value) * ATTR_TIER;

/** Training it takes to raise a value by one, compared with the first tier: half as much again for each tier up. */
export const trainingPace = (value: number) => 1 + 0.5 * tierOf(Math.min(ATTR_MAX, value + 1));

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

/** Attributes with a change applied, each kept between 1 and 120. */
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

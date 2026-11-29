/**
 * The twelve attributes every hero has, from 1 to 20. They go up (and down)
 * with what the two players do: training games, the arena, the story's
 * dilemmas and the village they build.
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
export const ATTR_MAX = 20;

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

/** Attributes with a change applied, each kept between 1 and 20. */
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

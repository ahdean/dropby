/**
 * How an event's page looks: its background, an emoji floating over it, and
 * the title's font and colour. Stored on the event as a small object
 * (`blocks.style`); anything unknown in it is ignored, so an older or newer
 * version of the app never breaks a page.
 *
 * Backgrounds come in six kinds, stored as "<kind>:<id>":
 *   color     a plain colour
 *   gradient  a soft two- or three-colour gradient
 *   pattern   a small pixel picture repeated (public/event-backgrounds)
 *   anim      a gradient with things moving over it (drawn by the page itself)
 *   scene     one of the animated pixel pictures, filling the page
 *   cover     the event's own picture, blurred
 */
import { EVENT_GIFS } from "./event-gifs";

export interface EventStyle {
  bg?: string;
  /** Any emoji, floating up the page over the background. */
  emoji?: string;
  font?: string;
  ink?: string;
}

/** Who can see an event (`blocks.visibility`). */
export type Visibility = "open" | "people" | "link";

export interface Swatch {
  id: string;
  label: string;
  /** A CSS background. */
  css: string;
  /** Dark enough that light writing reads best on it. */
  dark: boolean;
}

export const COLORS: readonly Swatch[] = [
  { id: "cream", label: "Cream", css: "#fbf3e4", dark: false },
  { id: "blush", label: "Blush", css: "#f9d9e0", dark: false },
  { id: "lilac", label: "Lilac", css: "#e3dcf7", dark: false },
  { id: "sky", label: "Sky", css: "#d6ecfb", dark: false },
  { id: "mint", label: "Mint", css: "#d7f2e4", dark: false },
  { id: "butter", label: "Butter", css: "#fcefb4", dark: false },
  { id: "peach", label: "Peach", css: "#fddcc8", dark: false },
  { id: "sage", label: "Sage", css: "#b9cdb0", dark: false },
  { id: "clay", label: "Clay", css: "#c7745a", dark: true },
  { id: "forest", label: "Forest", css: "#24453a", dark: true },
  { id: "navy", label: "Navy", css: "#1c2541", dark: true },
  { id: "ink", label: "Ink", css: "#141414", dark: true },
];

export const GRADIENTS: readonly Swatch[] = [
  { id: "dawn", label: "Dawn", css: "linear-gradient(170deg, #ffd8c2 0%, #f7b6c8 55%, #c9b6f2 100%)", dark: false },
  { id: "lagoon", label: "Lagoon", css: "linear-gradient(170deg, #c6f1ec 0%, #8fd3e8 55%, #6f9fe6 100%)", dark: false },
  { id: "meadow", label: "Meadow", css: "linear-gradient(170deg, #f4f9d2 0%, #bfe6b5 55%, #84c9a6 100%)", dark: false },
  { id: "cotton-candy", label: "Cotton candy", css: "linear-gradient(170deg, #fde2f3 0%, #e4d4fb 50%, #c9e8fb 100%)", dark: false },
  { id: "peach-fuzz", label: "Peach fuzz", css: "linear-gradient(170deg, #fff1d6 0%, #ffcfa8 60%, #ffaf9b 100%)", dark: false },
  { id: "lavender-haze", label: "Lavender haze", css: "linear-gradient(170deg, #f1ecff 0%, #cfc2f5 60%, #a99ae6 100%)", dark: false },
  { id: "sea-glass", label: "Sea glass", css: "linear-gradient(170deg, #e8f6f1 0%, #b8e2d6 60%, #8cc6c0 100%)", dark: false },
  { id: "golden-hour", label: "Golden hour", css: "linear-gradient(170deg, #ffe9a8 0%, #ffbf7a 50%, #f08a7e 100%)", dark: false },
  { id: "dusk", label: "Dusk", css: "linear-gradient(170deg, #fbb48a 0%, #b5658f 50%, #463a7a 100%)", dark: true },
  { id: "aurora", label: "Aurora", css: "linear-gradient(170deg, #1d2b53 0%, #3a6e8f 45%, #59c3a3 100%)", dark: true },
  { id: "midnight", label: "Midnight", css: "linear-gradient(170deg, #0f1130 0%, #2b2462 55%, #6b3f8f 100%)", dark: true },
  { id: "ember", label: "Ember", css: "linear-gradient(170deg, #2a0f12 0%, #7a2430 50%, #e0663a 100%)", dark: true },
];

/** Small pixel pictures, repeated across the page (made by scripts/event-backgrounds.mjs). */
export const PATTERNS: readonly (Swatch & { size: number })[] = [
  { id: "confetti", label: "Confetti", css: "#3b1d5e", size: 32, dark: true },
  { id: "sprinkles", label: "Sprinkles", css: "#fde4ec", size: 32, dark: false },
  { id: "polka", label: "Polka dots", css: "#ffd6e0", size: 16, dark: false },
  { id: "checks", label: "Checks", css: "#f4f4f4", size: 16, dark: false },
  { id: "gingham", label: "Picnic", css: "#fbe3e3", size: 16, dark: false },
  { id: "stars", label: "Stars", css: "#141a3d", size: 32, dark: true },
  { id: "hearts", label: "Hearts", css: "#ffc9d9", size: 24, dark: false },
  { id: "waves", label: "Waves", css: "#bfe6f6", size: 32, dark: false },
  { id: "zigzag", label: "Zigzag", css: "#fff0c2", size: 16, dark: false },
  { id: "flowers", label: "Flowers", css: "#dff0d0", size: 32, dark: false },
].map((p) => ({ ...p, css: `${p.css} url("/event-backgrounds/${p.id}.png") 0 0 / ${p.size * 4}px ${p.size * 4}px repeat` }));

/** Things moving over a gradient, drawn by the page (see EventBackground.tsx). */
export const ANIMS: readonly (Swatch & { effect: string })[] = [
  { id: "confetti", label: "Falling confetti", effect: "confetti", css: GRADIENTS[10].css, dark: true },
  { id: "balloons", label: "Balloons", effect: "balloons", css: "linear-gradient(180deg, #8ecdf7 0%, #e3f3ff 100%)", dark: false },
  { id: "stars", label: "Twinkling stars", effect: "stars", css: "linear-gradient(180deg, #070b24 0%, #2c2d63 100%)", dark: true },
  { id: "snow", label: "Snow", effect: "snow", css: "linear-gradient(180deg, #7fa9d6 0%, #e3f0ff 100%)", dark: false },
  { id: "bubbles", label: "Bubbles", effect: "bubbles", css: GRADIENTS[1].css, dark: false },
  { id: "hearts", label: "Floating hearts", effect: "hearts", css: "linear-gradient(180deg, #ff9ebd 0%, #ffd6e3 100%)", dark: false },
  { id: "fireflies", label: "Fireflies", effect: "fireflies", css: "linear-gradient(180deg, #0b1a17 0%, #1f3b2f 100%)", dark: true },
  { id: "clouds", label: "Drifting clouds", effect: "clouds", css: "linear-gradient(180deg, #7cc0f2 0%, #cfe9fb 100%)", dark: false },
  { id: "sparkles", label: "Sparkles", effect: "sparkles", css: GRADIENTS[8].css, dark: true },
  { id: "disco", label: "Disco lights", effect: "disco", css: "linear-gradient(180deg, #12002b 0%, #3d0a5b 100%)", dark: true },
];

/** The animated pixel pictures, filling the page. */
export const SCENES: readonly (Swatch & { src: string })[] = EVENT_GIFS.map((gif) => ({
  id: gif.id,
  label: gif.label,
  src: `/event-presets/anim/${gif.id}.gif`,
  css: `#1b1b2f url("/event-presets/anim/${gif.id}.gif") center / cover no-repeat`,
  // Mostly night scenes; the light ones are listed.
  dark: !["balloons-up", "birthday-cake", "hearts", "snowfall", "beach-sunset"].includes(gif.id),
}));

/** Fonts for the title. The families are loaded in src/components/event/fonts.ts. */
export const FONTS: readonly { id: string; label: string; family: string; size: number }[] = [
  { id: "pixel", label: "Pixel", family: "var(--font-press-start), monospace", size: 0.62 },
  { id: "classic", label: "Classic", family: "var(--font-ev-classic), Georgia, serif", size: 1 },
  { id: "fancy", label: "Fancy", family: "var(--font-ev-fancy), cursive", size: 1 },
  { id: "eclectic", label: "Eclectic", family: "var(--font-ev-eclectic), sans-serif", size: 0.85 },
  { id: "digital", label: "Digital", family: "var(--font-ev-digital), monospace", size: 0.85 },
  { id: "handwritten", label: "Handwritten", family: "var(--font-ev-hand), cursive", size: 1.15 },
  { id: "bold", label: "Bold", family: "var(--font-ev-bold), Impact, sans-serif", size: 1.05 },
  { id: "groovy", label: "Groovy", family: "var(--font-ev-groovy), sans-serif", size: 0.8 },
  { id: "terminal", label: "Terminal", family: "var(--font-vt323), monospace", size: 1.25 },
];

/** Colours for the title (always with a dark pixel shadow, so it reads on any background). */
export const INKS: readonly { id: string; label: string; color: string }[] = [
  { id: "white", label: "White", color: "#ffffff" },
  { id: "black", label: "Black", color: "#141414" },
  { id: "gold", label: "Gold", color: "#ffd23f" },
  { id: "pink", label: "Pink", color: "#ff7aa8" },
  { id: "mint", label: "Mint", color: "#7ef0c1" },
  { id: "sky", label: "Sky", color: "#8fd3ff" },
  { id: "coral", label: "Coral", color: "#ff8c69" },
  { id: "lilac", label: "Lilac", color: "#cdb4ff" },
];

const KINDS: Record<string, readonly { id: string }[] | null> = {
  color: COLORS,
  gradient: GRADIENTS,
  pattern: PATTERNS,
  anim: ANIMS,
  scene: SCENES,
  cover: null,
};

/** A background as its kind and id; null when it is not one we know. */
export function parseBackground(bg: string | null | undefined): { kind: string; id: string } | null {
  if (!bg) return null;
  if (bg === "cover") return { kind: "cover", id: "" };
  const [kind, id] = bg.split(":");
  const list = KINDS[kind];
  return list && list.some((item) => item.id === id) ? { kind, id } : null;
}

/** One emoji (or a short sequence like a flag), nothing else. */
function cleanEmoji(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  // No words or markup, just pictures.
  if (!text || text.length > 16 || /[\p{L}<>]/u.test(text)) return undefined;
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(text) ? text : undefined;
}

/** The style stored on an event, keeping only what we understand. */
export function readStyle(raw: unknown): EventStyle {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const style: EventStyle = {};
  if (typeof r.bg === "string" && parseBackground(r.bg)) style.bg = r.bg;
  const emoji = cleanEmoji(r.emoji);
  if (emoji) style.emoji = emoji;
  if (typeof r.font === "string" && FONTS.some((f) => f.id === r.font)) style.font = r.font;
  if (typeof r.ink === "string" && INKS.some((i) => i.id === r.ink)) style.ink = r.ink;
  return style;
}

/** The background to draw: what was chosen, or the event's picture blurred (or a gradient, without one). */
export function backgroundOf(style: EventStyle, hasPicture: boolean, seed = ""): { kind: string; id: string } {
  const chosen = parseBackground(style.bg);
  if (chosen && (chosen.kind !== "cover" || hasPicture)) return chosen;
  if (hasPicture) return { kind: "cover", id: "" };
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  return { kind: "gradient", id: GRADIENTS[Math.abs(hash) % GRADIENTS.length].id };
}

/** The swatch for a background (null for "cover", which is the event's own picture). */
export function swatchOf(bg: { kind: string; id: string }): Swatch | null {
  const list = KINDS[bg.kind];
  return (list?.find((item) => item.id === bg.id) as Swatch | undefined) ?? null;
}

export function fontOf(style: EventStyle) {
  return FONTS.find((f) => f.id === style.font) ?? FONTS[1];
}

export function inkOf(style: EventStyle) {
  return INKS.find((i) => i.id === style.ink) ?? INKS[0];
}

/** Who can see it, in words for the page. */
export const VISIBILITY: readonly { value: Visibility; label: string; hint: string }[] = [
  { value: "open", label: "Open to anyone", hint: "Anyone with the link sees everything, even before signing up. Your connections see it on their calendars." },
  { value: "people", label: "Your people", hint: "The connections and groups you pick." },
  { value: "link", label: "Private", hint: "Only people you send the link to. It's on no one else's calendar." },
];

export function readVisibility(raw: unknown): Visibility {
  return raw === "open" || raw === "link" ? raw : "people";
}

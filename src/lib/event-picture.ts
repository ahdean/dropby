/**
 * Event pictures: stored in the public "event-pictures" bucket, in a folder
 * named after the host (`<user id>/<file>.jpg`). An event keeps only that
 * path; the address to show is built from it.
 */
import { getPublicEnv } from "./env";
import { EVENT_PRESETS, type EventPreset } from "./event-presets";

export const EVENT_PICTURE_BUCKET = "event-pictures";

/** Pictures are shrunk to fit this many pixels on their longest side before upload. */
export const EVENT_PICTURE_MAX_SIDE = 1600;

/** The public address of a stored picture, given the Supabase project address. */
export function eventPictureUrl(supabaseUrl: string, path: string): string {
  const base = supabaseUrl.replace(/\/+$/, "");
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${EVENT_PICTURE_BUCKET}/${encoded}`;
}

/** A fresh file name in the host's folder, so a changed picture is never served stale from a cache. */
export function newEventPicturePath(userId: string, now: number = Date.now(), random: string = Math.random().toString(36).slice(2, 8)): string {
  return `${userId}/${now}-${random.replace(/[^a-z0-9]/gi, "") || "x"}.jpg`;
}


/** Where to load a stored picture from, or null if there is none (or Supabase is not set up). */
export function eventPictureSrc(path: string | null | undefined): string | null {
  const env = getPublicEnv();
  return env && path ? eventPictureUrl(env.supabaseUrl, path) : null;
}

// ---------------------------------------------------------------------------
// Preset pictures (public/event-presets): one is picked for every new event
// ---------------------------------------------------------------------------


/** The groups the presets are shown in, in order. */
export const PRESET_GROUPS: readonly string[] = [...new Set(EVENT_PRESETS.map((preset) => preset.group))];

/** Where a preset picture is served from (the small one for lists and the calendar). */
export function presetSrc(id: string, thumb = false): string {
  return `/event-presets/${thumb ? "thumbs/" : ""}${encodeURIComponent(id)}.webp`;
}

export function presetById(id: string | null | undefined): EventPreset | undefined {
  return id ? EVENT_PRESETS.find((preset) => preset.id === id) : undefined;
}

/**
 * Words in an event's title that call for a particular picture ("Pizza at
 * mine" → pizza). Checked in order; the first word found wins.
 */
const TITLE_WORDS: readonly [RegExp, string][] = [
  [/birthday|bday|b-day/, "birthday"],
  [/new year|nye\b/, "fireworks"],
  [/firework|4th of july|fourth of july/, "fireworks-night"],
  [/halloween|costume|spooky/, "halloween"],
  [/christmas|xmas|holiday|hanukkah|festive/, "holidays"],
  [/snow|ski\b|skiing|winter/, "winter"],
  [/pizza/, "pizza"],
  [/taco|burrito|mexican/, "tacos"],
  [/sushi|japanese|ramen/, "sushi"],
  [/bbq|barbecue|grill|cookout/, "barbecue"],
  [/brunch|breakfast|pancake|waffle/, "brunch"],
  [/coffee|latte|espresso/, "coffee"],
  [/\bcafe\b|café/, "cafe"],
  [/\btea\b/, "tea"],
  [/cake|dessert|bake|baking/, "cake"],
  [/cupcake/, "cupcakes"],
  [/wine|cheese/, "wine-cheese"],
  [/cocktail|drinks|happy hour|\bbar\b|margarita/, "cocktails"],
  [/champagne|toast|celebrat|engage|anniversary|graduat/, "champagne"],
  [/dinner|supper|potluck|feast|friendsgiving|thanksgiving/, "dinner"],
  [/lunch|salad/, "feast"],
  [/picnic|park\b/, "picnic"],
  [/garden/, "garden-table"],
  [/beach|surf/, "beach"],
  [/pool|swim/, "pool"],
  [/camp\b|camping|tent/, "camping"],
  [/campfire|bonfire|s'mores|smores/, "campfire"],
  [/hike|hiking|trail|walk/, "hiking"],
  [/stargaz|stars\b|meteor/, "stargazing"],
  [/road trip|drive/, "road-trip"],
  [/concert|gig|show\b|festival/, "concert"],
  [/dance|dancing|club|rave/, "dance-party"],
  [/\bdj\b|disco/, "dj"],
  [/vinyl|record/, "vinyl"],
  [/karaoke|sing/, "karaoke"],
  [/jam|guitar|music/, "guitar"],
  [/game night|board game|games\b/, "game-night"],
  [/chess/, "chess"],
  [/darts/, "darts"],
  [/bowling/, "bowling"],
  [/movie|film|cinema|watch party/, "movie-night"],
  [/basketball|hoops/, "basketball"],
  [/football|super bowl|game day|soccer|watch the game/, "game-day"],
  [/lantern/, "lanterns"],
  [/carnival|mardi gras|masquerade/, "carnival"],
  [/balloon/, "balloons"],
  [/party|celebration|bash/, "confetti"],
];

/** A cheap, stable number for a piece of text (the same text always gives the same picture). */
function hashOf(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

/**
 * The picture a new event starts with: one that suits words in its title,
 * otherwise one of the party pictures, chosen by `seed` (the event's day and
 * time), so neighbouring events don't all look the same.
 */
export function presetFor(title: string, seed: string): string {
  const words = title.trim().toLowerCase();
  if (words) {
    for (const [pattern, id] of TITLE_WORDS) if (pattern.test(words) && presetById(id)) return id;
  }
  const party = EVENT_PRESETS.filter((preset) => preset.group === "Party");
  return party[hashOf(seed) % party.length].id;
}

/** A preset picture as a file, so it can be stored with the event like one you chose yourself. */
export async function presetFile(id: string): Promise<File> {
  const response = await fetch(presetSrc(id));
  if (!response.ok) throw new Error("Could not load the picture. Please try again.");
  const blob = await response.blob();
  return new File([blob], `${id}.webp`, { type: blob.type || "image/webp" });
}

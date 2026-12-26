/**
 * Event pictures: stored in the public "event-pictures" bucket, in a folder
 * named after the host (`<user id>/<file>.jpg`). An event keeps only that
 * path; the address to show is built from it.
 */
import { getPublicEnv } from "./env";
import { EVENT_GIFS } from "./event-gifs";
import { EVENT_PRESETS } from "./event-presets";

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
export function newEventPicturePath(
  userId: string,
  now: number = Date.now(),
  random: string = Math.random().toString(36).slice(2, 8),
  extension: "jpg" | "gif" = "jpg",
): string {
  return `${userId}/${now}-${random.replace(/[^a-z0-9]/gi, "") || "x"}.${extension}`;
}


/** Where to load a stored picture from, or null if there is none (or Supabase is not set up). */
export function eventPictureSrc(path: string | null | undefined): string | null {
  if (!path) return null;
  // A preset kept by name (the animated ones): served from this site.
  const preset = presetFromPath(path);
  if (preset) return presetById(preset) ? presetSrc(preset) : null;
  const env = getPublicEnv();
  return env ? eventPictureUrl(env.supabaseUrl, path) : null;
}

/** Animated pictures are tiny pixel art: drawn with sharp pixels at any size. */
export function isPixelArtSrc(src: string | null | undefined): boolean {
  return Boolean(src && src.startsWith("/event-presets/anim/"));
}

// ---------------------------------------------------------------------------
// Presets kept by name ("preset:confetti-fall"): the animated ones, which
// would stop moving if they were copied the usual way (every upload is
// redrawn as a still JPEG). Needs the event pages database file.
// ---------------------------------------------------------------------------

const PRESET_PREFIX = "preset:";

export function presetPath(id: string): string {
  return `${PRESET_PREFIX}${id}`;
}

/** The preset's id, if this path names one. */
export function presetFromPath(path: string | null | undefined): string | null {
  return path && path.startsWith(PRESET_PREFIX) ? path.slice(PRESET_PREFIX.length) : null;
}

/** A path to a file in storage (not a preset kept by name). */
export function isStoredPicture(path: string | null | undefined): path is string {
  return Boolean(path) && !presetFromPath(path);
}

// ---------------------------------------------------------------------------
// Preset pictures (public/event-presets): one is picked for every new event
// ---------------------------------------------------------------------------


export interface PresetPicture {
  id: string;
  label: string;
  group: string;
  /** A looping pixel-art GIF (public/event-presets/anim), rather than a photo. */
  animated: boolean;
}

/** Every preset: the animated pictures first, then the photos (the artsy ones, then by kind of get-together). */
export const ALL_PRESETS: readonly PresetPicture[] = [
  ...EVENT_GIFS.map((gif) => ({ id: gif.id, label: gif.label, group: "Animated", animated: true })),
  ...EVENT_PRESETS.map((photo) => ({ id: photo.id, label: photo.label, group: photo.group, animated: false })),
];

/** The groups the presets are shown in, in order. */
export const PRESET_GROUPS: readonly string[] = [...new Set(ALL_PRESETS.map((preset) => preset.group))];

export function presetById(id: string | null | undefined): PresetPicture | undefined {
  return id ? ALL_PRESETS.find((preset) => preset.id === id) : undefined;
}

/** Where a preset picture is served from (the small one for lists and the calendar). */
export function presetSrc(id: string, thumb = false): string {
  if (presetById(id)?.animated) return `/event-presets/anim/${encodeURIComponent(id)}.gif`;
  return `/event-presets/${thumb ? "thumbs/" : ""}${encodeURIComponent(id)}.webp`;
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
  [/masquerade/, "masquerade"],
  [/gallery|museum|exhibit|art show|art walk|opening night/, "gallery"],
  [/paint|pottery|\bcraft|drawing|life drawing|\bart\b/, "paintbrushes"],
  [/jazz|\bblues\b|\bsax/, "purple-jazz"],
  [/aquarium/, "orange-jellyfish"],
  [/\bzoo\b/, "flamingo-heart"],
  [/skate(board|park)?\b|skating park/, "skate-sunset"],
  [/theme park|amusement|fairground|county fair|\bfair\b|ferris/, "big-wheel"],
  [/\b(80|90)'?s\b|retro|mixtape|throwback/, "mixtape"],
  [/\btv\b|binge|series night/, "retro-tv"],
  [/golden gate|\bfog\b/, "golden-gate-fog"],
  [/desert|joshua tree/, "desert-stars"],
  [/full moon|\bmoon\b|eclipse/, "full-moon"],
  [/planetarium|space|astronomy/, "nebula"],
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
  [/happy hour/, "happy-hour"],
  [/cocktail|drinks|\bbar\b|margarita/, "cocktails"],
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
  [/\brave\b|laser|techno/, "lasers"],
  [/dance|dancing|club/, "dance-party"],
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
  [/carnival|mardi gras/, "carnival"],
  [/balloon/, "balloons"],
  [/party|celebration|bash/, "confetti"],
];

/** What an event with nothing to go on in its title can start with. Not the ones that only suit one kind of event. */
const SUGGESTED = EVENT_PRESETS.filter((preset) => ["Artsy", "After dark", "Dreamy"].includes(preset.group) && !["happy-hour", "gallery", "masquerade"].includes(preset.id));

/** A cheap, stable number for a piece of text (the same text always gives the same picture). */
function hashOf(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(hash);
}

/**
 * The picture a new event starts with: one that suits words in its title,
 * otherwise one of the artsy ones (Artsy, After dark, Dreamy), chosen by
 * `seed` (the event's day and time), so neighbouring events don't all look
 * the same.
 */
export function presetFor(title: string, seed: string): string {
  const words = title.trim().toLowerCase();
  if (words) {
    for (const [pattern, id] of TITLE_WORDS) if (pattern.test(words) && presetById(id)) return id;
  }
  return SUGGESTED[hashOf(seed) % SUGGESTED.length].id;
}

/** A preset picture as a file, so it can be stored with the event like one you chose yourself. */
export async function presetFile(id: string): Promise<File> {
  const response = await fetch(presetSrc(id));
  if (!response.ok) throw new Error("Could not load the picture. Please try again.");
  const blob = await response.blob();
  return new File([blob], `${id}.webp`, { type: blob.type || "image/webp" });
}

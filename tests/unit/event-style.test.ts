import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isEventPagesNotSetUp } from "@/lib/data/blocks";
import { EVENT_GIFS } from "@/lib/event-gifs";
import {
  ALL_PRESETS,
  eventPictureSrc,
  isPixelArtSrc,
  isStoredPicture,
  newEventPicturePath,
  presetById,
  presetFromPath,
  presetPath,
  presetSrc,
} from "@/lib/event-picture";
import {
  ANIMS,
  COLORS,
  FONTS,
  GRADIENTS,
  INKS,
  PATTERNS,
  SCENES,
  VISIBILITY,
  backgroundOf,
  fontOf,
  inkOf,
  parseBackground,
  readStyle,
  readVisibility,
} from "@/lib/event-style";

const ROOT = join(__dirname, "..", "..");

describe("event page styles", () => {
  it("has a file on disk for every repeated picture and animated scene", () => {
    for (const p of PATTERNS) expect(existsSync(join(ROOT, "public/event-backgrounds", `${p.id}.png`)), p.id).toBe(true);
    for (const gif of EVENT_GIFS) expect(existsSync(join(ROOT, "public/event-presets/anim", `${gif.id}.gif`)), gif.id).toBe(true);
    expect(SCENES).toHaveLength(EVENT_GIFS.length);
  });

  it("offers plenty of each kind, with unique ids", () => {
    for (const [list, min] of [[COLORS, 8], [GRADIENTS, 8], [PATTERNS, 8], [ANIMS, 8], [SCENES, 12], [FONTS, 6], [INKS, 6]] as const) {
      expect(list.length).toBeGreaterThanOrEqual(min);
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    }
  });

  it("reads a background only when it is one it knows", () => {
    expect(parseBackground("gradient:dawn")).toEqual({ kind: "gradient", id: "dawn" });
    expect(parseBackground("anim:confetti")).toEqual({ kind: "anim", id: "confetti" });
    expect(parseBackground("scene:starry-night")).toEqual({ kind: "scene", id: "starry-night" });
    expect(parseBackground("cover")).toEqual({ kind: "cover", id: "" });
    expect(parseBackground("gradient:nope")).toBeNull();
    expect(parseBackground("url(evil)")).toBeNull();
    expect(parseBackground(undefined)).toBeNull();
  });

  it("keeps only what it understands from a stored style", () => {
    expect(readStyle({ bg: "color:mint", font: "fancy", ink: "gold", emoji: "🎉", extra: 1 })).toEqual({ bg: "color:mint", font: "fancy", ink: "gold", emoji: "🎉" });
    expect(readStyle({ bg: "color:nope", font: "comic-sans", ink: "#ff0000" })).toEqual({});
    expect(readStyle(null)).toEqual({});
    expect(readStyle([1, 2])).toEqual({});
    expect(readStyle("gradient:dawn")).toEqual({});
  });

  it("takes any emoji, but no words or markup, as the floating emoji", () => {
    expect(readStyle({ emoji: "🏳️‍🌈" }).emoji).toBe("🏳️‍🌈");
    expect(readStyle({ emoji: "🇫🇷" }).emoji).toBe("🇫🇷");
    expect(readStyle({ emoji: "hello" }).emoji).toBeUndefined();
    expect(readStyle({ emoji: "🎉<b>" }).emoji).toBeUndefined();
    expect(readStyle({ emoji: "🎉".repeat(10) }).emoji).toBeUndefined();
  });

  it("draws the event's picture, blurred, when no background was chosen", () => {
    expect(backgroundOf({}, true, "x")).toEqual({ kind: "cover", id: "" });
    // Without a picture: a gradient, always the same one for the same event.
    const a = backgroundOf({}, false, "event-1");
    expect(a.kind).toBe("gradient");
    expect(backgroundOf({}, false, "event-1")).toEqual(a);
    // "cover" with no picture falls back too.
    expect(backgroundOf({ bg: "cover" }, false, "event-1")).toEqual(a);
    expect(backgroundOf({ bg: "pattern:polka" }, true, "x")).toEqual({ kind: "pattern", id: "polka" });
  });

  it("has a font and a colour for every title", () => {
    expect(fontOf({}).id).toBe("classic");
    expect(fontOf({ font: "groovy" }).id).toBe("groovy");
    expect(inkOf({}).id).toBe("white");
  });

  it("reads who can see an event, defaulting to the people it's shared with", () => {
    expect(readVisibility("open")).toBe("open");
    expect(readVisibility("link")).toBe("link");
    expect(readVisibility("people")).toBe("people");
    expect(readVisibility(undefined)).toBe("people");
    expect(readVisibility("everyone")).toBe("people");
    expect(VISIBILITY.map((v) => v.value)).toEqual(["open", "people", "link"]);
  });
});

describe("animated pictures", () => {
  it("are presets of their own, served from this site", () => {
    const gif = EVENT_GIFS[0].id;
    expect(presetById(gif)?.animated).toBe(true);
    expect(presetSrc(gif)).toBe(`/event-presets/anim/${gif}.gif`);
    expect(isPixelArtSrc(presetSrc(gif))).toBe(true);
    expect(ALL_PRESETS.filter((p) => p.animated)).toHaveLength(EVENT_GIFS.length);
  });

  it("are kept on an event by name, which needs no file in storage", () => {
    const path = presetPath("confetti-fall");
    expect(path).toBe("preset:confetti-fall");
    expect(presetFromPath(path)).toBe("confetti-fall");
    expect(eventPictureSrc(path)).toBe("/event-presets/anim/confetti-fall.gif");
    expect(eventPictureSrc("preset:not-a-picture")).toBeNull();
    expect(isStoredPicture(path)).toBe(false);
    expect(isStoredPicture("user/123-abc.jpg")).toBe(true);
    expect(isStoredPicture(null)).toBe(false);
  });

  it("lets an uploaded GIF keep its name and stay animated", () => {
    expect(newEventPicturePath("u1", 5, "abc", "gif")).toBe("u1/5-abc.gif");
    expect(newEventPicturePath("u1", 5, "abc")).toBe("u1/5-abc.jpg");
  });

  it("are proper looping GIFs", () => {
    for (const gif of EVENT_GIFS) {
      const bytes = readFileSync(join(ROOT, "public/event-presets/anim", `${gif.id}.gif`));
      expect(bytes.subarray(0, 6).toString("latin1")).toBe("GIF89a");
      // The looping instruction (NETSCAPE2.0) is in the file.
      expect(bytes.includes(Buffer.from("NETSCAPE2.0"))).toBe(true);
    }
  });
});

describe("before the event pages database file is run", () => {
  it("recognises the errors that mean it hasn't been", () => {
    expect(isEventPagesNotSetUp({ code: "PGRST204", message: "Could not find the 'style' column of 'blocks' in the schema cache" })).toBe(true);
    expect(isEventPagesNotSetUp({ code: "42703", message: 'column "gallery_paths" does not exist' })).toBe(true);
    expect(isEventPagesNotSetUp({ code: "23514", message: 'new row for relation "blocks" violates check constraint "blocks_picture_path_own_folder"' })).toBe(true);
    expect(isEventPagesNotSetUp({ code: "23514", message: 'violates check constraint "blocks_time_order"' })).toBe(false);
    expect(isEventPagesNotSetUp(null)).toBe(false);
  });

  it("the database file adds the columns, the rules and the grants", () => {
    const sql = readFileSync(join(ROOT, "supabase/migrations/20261224000100_event_pages.sql"), "utf8");
    for (const part of ["add column if not exists style", "add column if not exists gallery_paths", "add column if not exists visibility", "grant update (style, gallery_paths, visibility)", "'image/gif'", "preset:[a-z0-9-]{1,40}"]) {
      expect(sql).toContain(part);
    }
  });
});

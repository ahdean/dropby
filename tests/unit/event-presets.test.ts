import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRESET_GROUPS, presetById, presetFor, presetSrc } from "@/lib/event-picture";
import { EVENT_PRESETS } from "@/lib/event-presets";
import { placeNameFrom } from "@/lib/places";

const PUBLIC = join(__dirname, "..", "..", "public");

describe("preset event pictures", () => {
  it("has a picture and a thumbnail on disk for every preset, with unique ids", () => {
    expect(EVENT_PRESETS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(EVENT_PRESETS.map((p) => p.id)).size).toBe(EVENT_PRESETS.length);
    for (const preset of EVENT_PRESETS) {
      for (const thumb of [false, true]) {
        const file = join(PUBLIC, presetSrc(preset.id, thumb));
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size).toBeGreaterThan(1000);
      }
      expect(preset.source).toMatch(/^https:\/\/pxhere\.com\/en\/photo\/\d+$/);
      expect(preset.label.trim()).not.toBe("");
    }
  });

  it("keeps the groups in order: the animated pictures, then Party", () => {
    expect(PRESET_GROUPS.slice(0, 2)).toEqual(["Animated", "Party"]);
    expect(PRESET_GROUPS).toEqual(expect.arrayContaining(["Food & drink", "Music & games", "Outdoors", "Seasons"]));
  });

  it("picks a picture that suits the title", () => {
    expect(presetFor("Pizza night at mine", "x")).toBe("pizza");
    expect(presetFor("Sam's bday!", "x")).toBe("birthday");
    expect(presetFor("Taco Tuesday", "x")).toBe("tacos");
    expect(presetFor("Board games", "x")).toBe("game-night");
    expect(presetFor("Movie night", "x")).toBe("movie-night");
    expect(presetFor("Beach day", "x")).toBe("beach");
    expect(presetFor("Halloween party", "x")).toBe("halloween");
  });

  it("otherwise picks one of the party pictures, the same one for the same seed", () => {
    const a = presetFor("", "2026-12-24:1080");
    expect(presetById(a)?.group).toBe("Party");
    expect(presetFor("   ", "2026-12-24:1080")).toBe(a);
    expect(presetFor("Hang out", "2026-12-24:1080")).toBe(a);
    // Different times don't all get the same picture.
    const picks = new Set(Array.from({ length: 20 }, (_, i) => presetFor("", `2026-12-24:${i * 30}`)));
    expect(picks.size).toBeGreaterThan(3);
  });
});

describe("saved place names", () => {
  it("takes the name from the words Google Maps fills in", () => {
    expect(placeNameFrom("Joe's Pizza, 7 Carmine St")).toBe("Joe's Pizza");
    expect(placeNameFrom("Tartine Bakery, 600 Guerrero St · https://maps.app.goo.gl/abc123")).toBe("Tartine Bakery");
    expect(placeNameFrom("12 Elm St")).toBe("12 Elm St");
  });

  it("names a bare pin, and nothing for an empty box", () => {
    expect(placeNameFrom("https://maps.app.goo.gl/abc123")).toBe("Pinned place");
    expect(placeNameFrom("   ")).toBe("");
  });

  it("fits the 40-character limit", () => {
    expect(placeNameFrom(`${"A very long place name ".repeat(4)}, Somewhere`).length).toBeLessThanOrEqual(40);
  });
});

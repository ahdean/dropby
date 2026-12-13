/**
 * Wild Life's drawn animals (components/adventure/wild-critters.ts): every
 * drawing is for a real animal or thing, and the animals that were only a
 * face (or the wrong animal) as an emoji are drawn whole.
 */
import { describe, expect, it } from "vitest";
import { CRITTERS, DRAWS, critterOf } from "@/components/adventure/wild-critters";
import { HABITATS, type HabitatId } from "@/lib/adventure/wild";

describe("Wild Life's drawn animals", () => {
  it("draws only real animals and things, each with a painter", () => {
    for (const [habitat, list] of Object.entries(DRAWS) as [HabitatId, Record<string, string>][]) {
      const h = HABITATS[habitat];
      for (const [id, name] of Object.entries(list)) {
        expect(h.animals.some((a) => a.id === id) || id in h.things, `${habitat}: ${id}`).toBe(true);
        expect(CRITTERS[name], `${habitat}: ${id} → ${name}`).toBeTypeOf("function");
      }
    }
  });

  it("draws every animal you can play in the lake, the lost world and the mythic isles, and the zebra, lion, pika, penguins and Komodo dragon", () => {
    for (const habitat of ["lake", "lostworld", "myth"] as HabitatId[]) for (const a of HABITATS[habitat].animals) expect(critterOf(habitat, a.id), `${habitat}: ${a.id}`).not.toBeNull();
    expect(critterOf("plains", "zebra")).toBe("zebra");
    expect(critterOf("plains", "lion")).toBe("lion");
    expect(critterOf("mountains", "pika")).toBe("pika");
    expect(critterOf("rivals", "penguins")).toBe("penguin");
    expect(critterOf("rivals", "komodo")).toBe("komodo");
    // Lake fish each have their own shape.
    expect(new Set(["minnow", "bluegill", "bass", "pike"].map((id) => critterOf("lake", id))).size).toBe(4);
    expect(critterOf("desert", "flood")).toBeNull();
  });

  it("draws whole animals instead of the emoji that are only faces", () => {
    const faces = new Set(["🦁", "🐹", "🦓", "🐺", "🦊", "🐻", "🐻‍❄️", "🐸", "🐗", "🐭", "🦄", "🐲", "👺"]);
    for (const h of Object.values(HABITATS)) {
      for (const a of h.animals) if (faces.has(a.emoji)) expect(critterOf(h.id, a.id), `${h.id}: ${a.id}`).not.toBeNull();
      for (const [id, t] of Object.entries(h.things)) if (faces.has(t.emoji)) expect(critterOf(h.id, id), `${h.id}: ${id}`).not.toBeNull();
    }
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetAll, note, oneOf, recall, refreshed, rememberFor } from "@/lib/remember";

/** A tab's own storage, as a browser has it (what's in it shows as its keys). */
function tab(): Storage {
  const store = {} as Record<string, string>;
  const hidden = (value: unknown) => ({ value, enumerable: false });
  Object.defineProperties(store, {
    getItem: hidden((k: string) => (Object.hasOwn(store, k) ? store[k] : null)),
    setItem: hidden((k: string, v: string) => void (store[k] = String(v))),
    removeItem: hidden((k: string) => void delete store[k]),
  });
  return store as unknown as Storage;
}

describe("a refresh comes back to the same place", () => {
  let storage: Storage;
  beforeEach(() => {
    storage = tab();
    vi.stubGlobal("window", { sessionStorage: storage });
    rememberFor("ana");
  });
  afterEach(() => vi.unstubAllGlobals());

  it("gives back what was noted, until it's taken away", () => {
    expect(recall("tab")).toBeUndefined();
    note("tab", "village");
    note("spot", { x: 3.5, y: 2, level: 1 });
    expect(recall("tab")).toBe("village");
    expect(recall("spot")).toEqual({ x: 3.5, y: 2, level: 1 });
    note("tab", null);
    expect(recall("tab")).toBeUndefined();
    expect(recall("spot")).toBeDefined();
  });

  it("keeps false, zero and an empty text, which are something", () => {
    for (const value of [false, 0, ""]) {
      note("x", value);
      expect(recall("x")).toBe(value);
    }
  });

  it("isn't shown to someone else who signs in here", () => {
    note("draft", "Surprise party for Ben");
    rememberFor("ben");
    expect(recall("draft")).toBeUndefined();
    rememberFor("ana");
    expect(recall("draft")).toBe("Surprise party for Ben");
  });

  it("forgets all of it on signing out, and nothing that isn't its own", () => {
    note("tab", "health");
    rememberFor("ben");
    note("tab", "arena");
    storage.setItem("another", "stays");
    forgetAll();
    expect(Object.keys(storage)).toEqual(["another"]);
  });

  it("starts afresh when there's nothing to keep things in, or something unreadable is there", () => {
    storage.setItem("here:ana:tab", "{not json");
    expect(recall("tab")).toBeUndefined();
    vi.stubGlobal("window", {
      get sessionStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(() => note("tab", "village")).not.toThrow();
    expect(recall("tab")).toBeUndefined();
    expect(() => forgetAll()).not.toThrow();
  });

  it("takes only what is still a choice", () => {
    const read = oneOf(["story", "village"]);
    expect(read("village")).toBe("village");
    expect(read("a tab that's gone")).toBeUndefined();
    expect(read({ tab: "village" })).toBeUndefined();
  });

  it("tells a refresh from a link", () => {
    const came = (type: string) => vi.stubGlobal("performance", { getEntriesByType: () => [{ type }] });
    came("reload");
    expect(refreshed()).toBe(true);
    came("back_forward");
    expect(refreshed()).toBe(true);
    came("navigate");
    expect(refreshed()).toBe(false);
  });
});

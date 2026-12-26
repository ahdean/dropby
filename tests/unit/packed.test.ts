import { readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchUnzipped, loadPacked } from "@/lib/packed";

const answer = (body: Uint8Array | null) => vi.stubGlobal("fetch", vi.fn(async () => (body ? new Response(body as BodyInit) : new Response("Not found", { status: 404 }))));

describe("zipped data files", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("asks for the zipped file and gives what was in it, letter for letter", async () => {
    const data = { name: "Größe – 95% CI 0.71–0.93", rows: [1, 2.5, null] };
    answer(gzipSync(JSON.stringify(data)));
    expect(await loadPacked("/health/burden.json")).toEqual(data);
    expect(fetch).toHaveBeenCalledWith("/health/burden.json.gz");
  });

  it("copes with a server that has unzipped it already", async () => {
    answer(new TextEncoder().encode('{"a":1}'));
    expect(await loadPacked("/x.json")).toEqual({ a: 1 });
  });

  it("gives null for a file that isn't there, and fails on a broken one", async () => {
    answer(null);
    expect(await fetchUnzipped("/x.json.gz")).toBeNull();
    expect(await loadPacked("/x.json")).toBeNull();
    answer(gzipSync('{"a":1}').subarray(0, 15));
    await expect(loadPacked("/x.json")).rejects.toThrow();
  });

  it("keeps every data file zipped, as Vercel stores a whole copy for each deployment", () => {
    for (const dir of ["health", "sf-city", "sf-homes"])
      for (const f of readdirSync(`public/${dir}`, { recursive: true, withFileTypes: true })) if (f.isFile()) expect(f.name).toMatch(/\.gz$/);
  });
});

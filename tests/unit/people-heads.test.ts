/**
 * The people: heads, hair and bodies turned every way, without stray specks (src/components/adventure/people).
 */
import { describe, expect, it } from "vitest";
import { lookRaster } from "@/components/adventure/hero-art";
import { personMaterials } from "@/components/adventure/people-art";
import { EXAMPLES, choicesFor as lookChoices, normalizeLook, randomLook, withBody, withBuild, type Look } from "@/lib/adventure/looks";

describe("people: heads and hair from every side", () => {
  it("draws every hairstyle with coloured ends and middles, whichever way the head turns", () => {
    for (const body of ["f", "m"] as const) {
      const base = randomLook(body, () => 0);
      const angles = lookChoices("angle", body);
      const bands = lookChoices("hairBand", body);
      const colour = (part: "hairTips" | "hairMid") => lookChoices(part, body)[2].id;
      for (const [i, hair] of lookChoices("hair", body).entries())
        for (const [j, angle] of angles.entries()) {
          const look: Look = { ...base, hair: hair.id, angle: angle.id, hairTips: colour("hairTips"), hairMid: j % 2 ? colour("hairMid") : base.hairMid, hairBand: bands[(i + j) % bands.length].id };
          expect(() => personMaterials(look, "portrait"), `${hair.id} ${angle.id}`).not.toThrow();
        }
    }
  }, 240_000);

  it("turns heads, changes bodies and lights without leaving stray specks", () => {
    const pixels = (look: Look, view: "full" | "portrait") => {
      const r = lookRaster(look, view, "low");
      let n = 0;
      for (let i = 3; i < r.data.length; i += 4) if (r.data[i]) n++;
      return { r, n };
    };
    const base = EXAMPLES[7].look;
    // a bigger build fills more of the picture than a slim one
    expect(pixels(withBuild(base, "m.big"), "full").n).toBeGreaterThan(pixels(withBuild(base, "m.slim"), "full").n * 1.12);
    // every build is a picture of its own, for women and men
    for (const body of ["f", "m"] as const) {
      const builds = lookChoices("build", body);
      const who = withBody(base, body);
      expect(new Set(builds.map((b) => Buffer.from(lookRaster(withBuild(who, b.id), "full", "low").data).toString("base64"))).size, body).toBe(builds.length);
    }
    // and no build or pose has a pinhole you can see through
    for (const body of ["f", "m"] as const) {
      const builds = lookChoices("build", body);
      for (const [i, pose] of lookChoices("pose", body).entries()) {
        const build = builds[i % builds.length].id;
        const r = lookRaster({ ...withBuild(withBody(base, body), build), pose: pose.id }, "full", "high");
        const seen = new Uint8Array(r.w * r.h);
        for (let s = 0; s < seen.length; s++) {
          if (seen[s] || r.data[s * 4 + 3]) continue;
          const gap = [s];
          seen[s] = 1;
          for (let k = 0; k < gap.length; k++) {
            const x = gap[k] % r.w;
            for (const n of [x > 0 ? gap[k] - 1 : -1, x < r.w - 1 ? gap[k] + 1 : -1, gap[k] - r.w, gap[k] + r.w])
              if (n >= 0 && n < seen.length && !seen[n] && !r.data[n * 4 + 3]) {
                seen[n] = 1;
                gap.push(n);
              }
          }
          expect(gap.length, `${build} ${pose.id} at ${s % r.w},${Math.floor(s / r.w)}`).toBeGreaterThan(24);
        }
      }
    }
    // someone saved with a build that's gone gets the nearest one
    expect(lookChoices("build", "f").some((b) => b.id === "f.full")).toBe(false);
    expect(normalizeLook({ ...EXAMPLES[0].look, build: "f.full" }).build).toBe("f.curvy");
    // every head angle is its own picture
    const angles = lookChoices("angle", "m").map((c) => Buffer.from(pixels({ ...base, angle: c.id }, "portrait").r.data).toString("base64"));
    expect(new Set(angles).size).toBe(angles.length);
    // arms raised in the full picture don't leave cut-off pieces in the portrait: everything touches
    for (const pose of lookChoices("pose", "m")) {
      const { r, n } = pixels({ ...base, pose: pose.id }, "portrait");
      const seen = new Uint8Array(r.w * r.h);
      const start = Array.from({ length: r.w * r.h }, (_, i) => i).find((i) => r.data[i * 4 + 3]) as number;
      const stack = [start];
      seen[start] = 1;
      let reached = 0;
      while (stack.length) {
        const i = stack.pop() as number;
        reached++;
        for (const dy of [-1, 0, 1])
          for (const dx of [-1, 0, 1]) {
            const x = (i % r.w) + dx;
            const y = Math.floor(i / r.w) + dy;
            const j = y * r.w + x;
            if (x < 0 || y < 0 || x >= r.w || y >= r.h || seen[j] || !r.data[j * 4 + 3]) continue;
            seen[j] = 1;
            stack.push(j);
          }
      }
      expect(reached, pose.id).toBe(n);
    }
  }, 120_000);
});

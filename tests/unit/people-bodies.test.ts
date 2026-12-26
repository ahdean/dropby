/**
 * The people: body shapes, faces, hands and shoes, and looks that were saved or sent.
 */
import { describe, expect, it } from "vitest";
import { randomFrom } from "@/lib/adventure/arena";
import { HEROES, hero, heroAttributes, isHeroId, personId } from "@/lib/adventure/heroes";
import { FINGERS, HAND_LENGTH, HAND_POSES, THUMB, handJoints } from "@/components/adventure/people/hand";
import { shoeLift } from "@/components/adventure/people/shoes";
import { figureCrop, lookRaster, rasterSize } from "@/components/adventure/hero-art";
import { EXAMPLES, HAIRS, LOOK_PARTS, SHAPE_PARTS, choiceOf, LOOK_PART_IDS, FOCUS_PARTS, SHOES, TOPS, choicesFor as lookChoices, driftOf, firstPicks, focusOf, isPlainBuild, lookKey, shapesOf, variations, lookOf, lookOfIds, nextSurprise, normalizeCharacter, normalizeLook, randomLook, townsfolkLook, withBody, withBuild, type Look, type LookPart, type ShoeP } from "@/lib/adventure/looks";
import { chestRounds } from "@/components/adventure/people/form";
import { makeRig, shoulderLine, yoke } from "@/components/adventure/people/rig";

/** How many separate pieces a picture is in. */
const pieces = (look: Look, view: "full" | "portrait" = "full") => {
  const { w, h, data } = lookRaster(look, view, "low");
  const seen = new Uint8Array(w * h);
  let n = 0;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !data[s * 4 + 3]) continue;
    n++;
    const stack = [s];
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop() as number;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const x = (i % w) + dx;
        const y = Math.floor(i / w) + dy;
        const j = y * w + x;
        if (x < 0 || y < 0 || x >= w || y >= h || seen[j] || !data[j * 4 + 3]) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
  }
  return n;
};

describe("people: bodies, faces and saved looks", () => {
  it("has ten shapes each (and more legs) of shoulders, chest, waist, arms and legs, different for women and men, that fit together in any mix", () => {
    const fitted = {
      f: { top: "f.tank", bottom: "f.runshorts", hair: "f.pixie", hat: "none", pose: "relaxed" },
      m: { top: "m.racer", bottom: "m.runshorts", hair: "m.buzz", hat: "none", pose: "relaxed" },
    };
    const print = (look: Look) => Buffer.from(lookRaster(look, "full", "low").data).toString("base64");
    for (const body of ["f", "m"] as const) {
      const base = { ...withBuild(randomLook(body, () => 0), `${body}.average`), ...fitted[body] } as Look;
      for (const part of SHAPE_PARTS) {
        const list = lookChoices(part, body);
        expect(list, `${part} ${body}`).toHaveLength(part === "legs" ? (body === "f" ? 20 : 16) : 10);
        expect(new Set(list.map((c) => c.name)).size).toBe(list.length);
        // each is a body of its own
        expect(new Set(list.map((c) => print({ ...base, [part]: c.id } as Look))).size, `${part} ${body}`).toBe(list.length);
      }
      // the i-th of one with the (3i)th, (7i)th … of the others: one whole person every time, however they stand
      const poses = lookChoices("pose", body);
      for (let i = 0; i < 17; i++) {
        const mix = { ...base, pose: poses[(i * 7) % poses.length].id } as Look;
        SHAPE_PARTS.forEach((part, k) => {
          const list = lookChoices(part, body);
          mix[part] = list[(i * [1, 3, 7, 9, 3][k] + k) % list.length].id;
        });
        expect(pieces(mix), `${body} mix ${i} ${mix.pose}`).toBe(1);
      }
    }
  });

  it("draws women's legs from very slender to very thick, some with thighs that touch", () => {
    /** How wide both thighs are together below short shorts, and the row where they part. */
    const thighs = (legs: string) => {
      const { w, data } = lookRaster(lookOfIds("f", { legs, bottom: "runshorts", top: "tank", hair: "pixie", pose: "hips", angle: "front" }), "full");
      let wide = 0;
      let parts = 0;
      for (let y = 400; y < 560; y++) {
        const on = [];
        for (let x = 60; x < 340; x++) if (data[(y * w + x) * 4 + 3]) on.push(x);
        const across = on[on.length - 1] - on[0] + 1;
        if (y > 448 && y < 520) wide = Math.max(wide, across);
        if (!parts && across > on.length + 1) parts = y;
      }
      return { wide, parts };
    };
    const [slim, natural, close, full, thickest] = ["runner", "natural", "close", "full", "thick"].map(thighs);
    // thicker and thicker
    expect(slim.wide).toBeLessThan(natural.wide);
    expect(full.wide).toBeGreaterThan(natural.wide);
    expect(thickest.wide).toBeGreaterThan(full.wide + 8);
    // (and really wide apart: the thickest legs are over a quarter as wide again as the slimmest)
    expect(thickest.wide).toBeGreaterThan(slim.wide * 1.25);
    // and these touch, further and further down, even standing with feet apart (the picture is 748 high)
    expect(close.parts).toBeGreaterThan(natural.parts + 20);
    expect(full.parts).toBeGreaterThan(close.parts);
    expect(thickest.parts).toBeGreaterThan(full.parts);
  });

  it("draws legs that differ in their own shape: full thighs on slim calves, slim thighs on full calves, straight and tapered", () => {
    const rig = (body: "f" | "m", legs: string) => {
      const look = lookOfIds(body, { legs, pose: "hips", angle: "front" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      return makeRig(body, { height: 1, head: 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle")).legs[0].skin;
    };
    /** How thick a leg is (both sides of it) at the fullest of its thigh, at the knee, the calf and the ankle. */
    const thick = (body: "f" | "m", legs: string) => {
      const skin = rig(body, legs);
      const at = (t: number) => skin.reduce((best, row) => (Math.abs(row[0] - t) < Math.abs(best[0] - t) ? row : best));
      const both = (t: number) => at(t)[1] + at(t)[2];
      return { thigh: both(0.4), knee: both(1), calf: Math.max(both(1.25), both(1.32)), ankle: both(1.88) };
    };
    for (const body of ["f", "m"] as const) {
      const natural = thick(body, "natural");
      const thighs = thick(body, "fullthighs");
      const calves = thick(body, "fullcalves");
      const straight = thick(body, "straight");
      expect(thighs.thigh).toBeGreaterThan(natural.thigh * 1.2);
      expect(thighs.calf).toBeLessThan(natural.calf);
      expect(calves.thigh).toBeLessThan(natural.thigh);
      expect(calves.calf).toBeGreaterThan(natural.calf * 1.2);
      // (nearly as wide at the ankle as real straight legs are)
      expect(straight.ankle / straight.calf).toBeGreaterThan((natural.ankle / natural.calf) * 1.2);
      // thighs are always wider than knees, calves than ankles
      for (const { id } of lookChoices("legs", body)) {
        const t = thick(body, id.slice(2));
        expect(t.thigh, id).toBeGreaterThan(t.knee);
        expect(t.calf, id).toBeGreaterThan(t.ankle);
      }
    }
    // knees that lean in are closer together than the ankles are; bowed ones the other way round
    const gap = (legs: string) => {
      const look = lookOfIds("f", { legs, pose: "hips", angle: "front" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      const R = makeRig("f", { height: 1, head: 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
      return Math.abs(R.legs[0].joints[1][0] - R.legs[1].joints[1][0]) - Math.abs(R.legs[0].joints[2][0] - R.legs[1].joints[2][0]);
    };
    expect(gap("kneesin")).toBeLessThan(gap("natural") - 5);
    expect(gap("bowed")).toBeGreaterThan(gap("natural") + 5);
  });

  it("stands women on straight legs, slim or thick: feet under the hips, knees with room between them", () => {
    const rig = (legs: string, pose: string) => {
      const look = lookOfIds("f", { legs, pose, angle: "front" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      return makeRig("f", { height: 1, head: 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
    };
    for (const { id } of lookChoices("legs", "f")) {
      for (const pose of ["hips", "relaxed", "clasp", "hip"]) {
        const R = rig(id.slice(2), pose);
        const [a, b] = R.legs.map((l) => l.joints);
        // (out from the middle of both hips)
        const mid = (a[0][0] + b[0][0]) / 2;
        const hip = R.bw(R.m.hip);
        for (const [root, knee, ankle] of [a, b]) {
          expect(Math.abs(ankle[0] - mid), `${id} ${pose}`).toBeLessThan(hip);
          // a leg leans less than seven degrees from top to bottom
          expect(Math.abs(Math.atan2(ankle[0] - root[0], ankle[1] - root[1]) * (180 / Math.PI)), `${id} ${pose}`).toBeLessThan(7);
          expect(knee[1]).toBeGreaterThan(root[1]);
        }
        // the inside of one knee never passes the other's
        const inside = (i: 0 | 1) => R.legs[i].skin.reduce((best, row) => (Math.abs(row[0] - 1) < Math.abs(best[0] - 1) ? row : best))[2];
        expect(b[1][0] - a[1][0], `${id} ${pose}`).toBeGreaterThan(inside(0) + inside(1) - 1.6);
      }
    }
  });

  it("draws every mouth differently, between the nose and the chin, big enough to read", () => {
    for (const body of ["f", "m"] as const) {
      const base = { skin: "light", hair: body === "f" ? "pixie" : "buzz", angle: "front", face: "plain" } as const;
      const plain = lookRaster(lookOfIds(body, { ...base, mouth: "calm" }), "portrait");
      const prints = new Set<string>();
      for (const { id } of lookChoices("mouth", body)) {
        const r = lookRaster(lookOfIds(body, { ...base, mouth: id.slice(2) }), "portrait");
        prints.add(Buffer.from(r.data).toString("base64"));
        if (id.endsWith(".calm")) continue;
        let [x0, x1, y0, y1] = [r.w, 0, r.h, 0];
        for (let y = 0; y < r.h; y++)
          for (let x = 0; x < r.w; x++) {
            const i = (y * r.w + x) * 4;
            if (r.data[i] === plain.data[i] && r.data[i + 1] === plain.data[i + 1] && r.data[i + 2] === plain.data[i + 2]) continue;
            [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
          }
        // only the mouth changes: within a small part of the lower face, about its middle
        expect(x1 - x0, id).toBeGreaterThan(9);
        expect(x1 - x0, id).toBeLessThan(44);
        expect(y1 - y0, id).toBeLessThan(24);
        expect(Math.abs((x0 + x1) / 2 - r.w / 2), id).toBeLessThan(6);
      }
      expect(prints.size).toBe(lookChoices("mouth", body).length);
    }
  });

  it("draws the hand-drawn cuts and every hat on them in one piece, whichever way the head turns", () => {
    const cuts = HAIRS.filter((c) => (c as unknown as { p: { style?: string } }).p.style);
    expect(cuts.length).toBeGreaterThanOrEqual(33);
    const prints = new Set<string>();
    for (const [i, cut] of cuts.entries()) {
      const body = cut.for as "f" | "m";
      const base = { ...lookOfIds(body, { top: "tee", bottom: "jeans", pose: "relaxed" }), hair: cut.id } as Look;
      prints.add(Buffer.from(lookRaster({ ...base, angle: "front" }, "portrait", "low").data).toString("base64"));
      for (const angle of ["front", "right", "left-more"]) expect(pieces({ ...base, angle } as Look, "portrait"), `${cut.id} ${angle}`).toBe(1);
      const hats = lookChoices("hat", body);
      for (let j = 0; j < 4; j++) {
        const hat = hats[(i * 4 + j) % hats.length].id;
        expect(pieces({ ...base, hat, angle: "right" } as Look, "portrait"), `${cut.id} ${hat}`).toBe(1);
      }
    }
    expect(prints.size).toBe(cuts.length);
  });

  it("draws a curvy woman with narrow shoulders and ribs behind a round chest, a high small waist and hips about as wide", () => {
    const rig = (build: string) => {
      const look = lookOfIds("f", { build, pose: "relaxed", angle: "front" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      const b = p<{ height?: number; head?: number }>("build");
      return makeRig("f", { height: b.height ?? 1, head: b.head ?? 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
    };
    const [curvy, natural] = [rig("curvy"), rig("average")];
    for (const R of [curvy, rig("hourglass"), rig("rider"), rig("skater"), natural]) {
      // the chest turns back in to the ribs in a round: widest at its height, and nothing of it left below
      const y = [-6, 0, 0.7 * R.bustR, R.bustR + 1].map((d) => R.bw(R.bustY + d));
      expect(y[1]).toBeGreaterThan(y[2]);
      expect(y[2]).toBeGreaterThan(y[3]);
      expect(R.full(R.bustY)).toBe(1);
      expect(R.full(R.bustY + R.bustR)).toBeCloseTo(0, 5);
      expect(R.m.waist).toBeGreaterThan(R.m.under);
    }
    // against the width of the shoulders, with their muscle
    const wide = curvy.shoulderX + 6;
    expect(curvy.bw(curvy.bustY) / wide).toBeCloseTo(0.85, 1);
    expect(curvy.bw(curvy.m.waist) / wide).toBeCloseTo(0.54, 1);
    expect(curvy.bw(curvy.m.hip) / wide).toBeCloseTo(0.96, 1);
    // the trunk stays behind her chest, and her shoulders are narrower than the natural build's
    expect(curvy.back(curvy.bustY)).toBeLessThan(curvy.bw(curvy.bustY) * 0.8);
    expect(curvy.shoulderX).toBeLessThan(natural.shoulderX * 0.85);
    // a slightly shorter middle and a bigger head than the natural build's
    const middle = (curvy.m.waist - curvy.m.shoulder) / (natural.m.waist - natural.m.shoulder);
    expect(middle).toBeGreaterThan(0.86);
    expect(middle).toBeLessThan(0.96);
    expect(curvy.headK).toBeGreaterThan(natural.headK * 1.08);
  });

  it("sets all five shapes with a build, lets each be changed, and gives looks from before their build's", () => {
    const look = withBuild(EXAMPLES[3].look, "m.swimmer");
    expect(isPlainBuild(look)).toBe(true);
    expect(SHAPE_PARTS.map((part) => look[part])).toEqual(Object.values(shapesOf("m.swimmer")));
    const own = { ...look, arms: lookChoices("arms", "m").find((c) => c.id !== look.arms)!.id } as Look;
    expect(isPlainBuild(own)).toBe(false);
    // kept as it is when saved
    expect(normalizeLook(own)).toEqual(own);
    // a look saved before there were shapes
    const before = Object.fromEntries(Object.entries(look).filter(([part]) => !(SHAPE_PARTS as readonly string[]).includes(part)));
    expect(normalizeLook(before)).toEqual(look);
    // the other body's own shapes, never this one's
    const her = withBody(own, "f");
    for (const part of SHAPE_PARTS) expect(her[part].startsWith("f."), part).toBe(true);
    expect(isPlainBuild(withBody(look, "f"))).toBe(true);
    // every build is made of real shapes, and the builds aren't alike
    for (const b of LOOK_PARTS.build.list) for (const [part, id] of Object.entries(shapesOf(b.id))) expect(lookChoices(part as LookPart, b.for as "f" | "m").some((c) => c.id === id), `${b.id} ${part}`).toBe(true);
    expect(new Set(LOOK_PARTS.build.list.map((b) => Object.values(shapesOf(b.id)).join())).size).toBe(LOOK_PARTS.build.list.length);
  });

  it("keeps any saved or sent look real, and turns a woman's look into a man's", () => {
    const look = normalizeLook({ v: 2, body: "m", hair: "f.bob", top: "f.tee", eyes: "nope", skin: 4, extra: 1 });
    expect(look.body).toBe("m");
    expect(look.top).toBe("m.tee");
    expect(look.hair.startsWith("m.")).toBe(true);
    expect(look.eyes.startsWith("m.")).toBe(true);
    expect(look).not.toHaveProperty("extra");
    expect(normalizeLook(null).body).toBe("f");
    expect(() => lookOfIds("m", { hair: "mohawk-deluxe" })).toThrow(/hair/);
    const him = withBody(EXAMPLES[0].look, "m");
    expect(him.body).toBe("m");
    expect(lookChoices("bottom", "m").map((c) => c.id)).toContain(him.bottom);
    for (const body of ["f", "m"] as const) {
      const r = randomLook(body, () => 0.5);
      expect(normalizeLook(r)).toEqual(r);
    }
    // a look from before (numbers) becomes one of these
    const old = normalizeLook({ skin: 1, eyes: 1, hair: 8, hairColour: 4, top: 11, topColour: 13, bottom: 2, shoes: 2 });
    expect(old).toMatchObject({ body: "f", skin: "fair", hair: "f.waves", hairColour: "auburn", top: "f.sundress", topColour: "coral" });
  });

  it("crops full-body pictures to the people in them, the same for all shown together", () => {
    const looks = [EXAMPLES[0].look, EXAMPLES[31].look, EXAMPLES[8].look];
    const crop = figureCrop(looks);
    const [w, h] = rasterSize("full", "high");
    expect(crop.w).toBeLessThan(w);
    expect(crop.h).toBeLessThan(h);
    for (const look of looks) {
      const r = lookRaster(look, "full");
      let outside = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (r.data[(y * w + x) * 4 + 3] && (x < crop.x || x >= crop.x + crop.w || y < crop.y || y >= crop.y + crop.h)) outside++;
      expect(outside).toBe(0);
    }
  });

  it("narrows down by picking from five: each round changes one area, and the rest less and less", () => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const first = firstPicks("f", 5, random);
    expect(first).toHaveLength(5);
    expect(new Set(first.map(lookKey)).size).toBe(5);
    expect(first.every((l) => l.body === "f")).toBe(true);
    // round one of anyone changes their hair and hardly anything else, so all five are still them
    const start = EXAMPLES[31].look;
    let changed = 0;
    for (const child of variations(start, 1, "any", 20, random)) for (const part of LOOK_PART_IDS) if (!FOCUS_PARTS.hair.includes(part) && child[part] !== start[part]) changed++;
    expect(changed).toBeLessThan(20);
    // the areas take turns, or stay on one
    expect([1, 2, 3, 4, 5, 6].map((r) => focusOf("any", r))).toEqual(["hair", "clothes", "body", "face", "extras", "hair"]);
    expect(focusOf("face", 3)).toBe("face");
    expect(driftOf(8)).toBeLessThan(driftOf(1));
    let parent = first[2];
    for (let round = 1; round <= 8; round++) {
      const five = variations(parent, round, "any", 5, random);
      expect(five, `round ${round}`).toHaveLength(5);
      expect(new Set(five.map(lookKey)).size).toBe(5);
      const area = FOCUS_PARTS[focusOf("any", round)];
      for (const child of five) {
        expect(lookKey(child)).not.toBe(lookKey(parent));
        expect(normalizeLook(child)).toEqual(child);
        expect(area.some((part) => child[part] !== parent[part]), `round ${round}`).toBe(true);
      }
      parent = five[0];
    }
    // late on, little outside the area changes
    let outside = 0;
    for (const child of variations(parent, 12, "hair", 5, random))
      for (const part of LOOK_PART_IDS) if (!FOCUS_PARTS.hair.includes(part) && child[part] !== parent[part]) outside++;
    expect(outside).toBeLessThan(6);
    // a woman's picks never get a beard
    expect(variations(EXAMPLES[0].look, 1, "hair", 5, random).every((l) => l.facialHair === "none")).toBe(true);
  });

  it("keeps saved characters only when they make sense", () => {
    expect(normalizeCharacter({ id: "abc123", name: "  Pip  ", look: EXAMPLES[3].look })).toMatchObject({ id: "abc123", name: "Pip" });
    expect(normalizeCharacter({ id: "has spaces", name: "x", look: {} })).toBeNull();
    expect(normalizeCharacter({ id: "ok", name: "", look: {} })?.name).toBe("Someone");
  });

  it("gives older adventures' townsfolk their look, and a made look first", () => {
    expect(lookOf({ hero: "mara-ranger", look: null })).toEqual(EXAMPLES[0].look);
    expect(lookOf({ hero: "rosa", look: null })).toEqual(townsfolkLook("rosa"));
    expect(lookOf({ hero: "rosa", look: EXAMPLES[20].look })).toEqual(EXAMPLES[20].look);
    expect(lookOf({ hero: null, look: null })).toBeNull();
    expect(EXAMPLES[8].name).toBe("Rosa");
    // everyone starts the same: 3 in everything
    expect(new Set(Object.values(heroAttributes()))).toEqual(new Set([3]));
  });

  it("turns old animal heroes into people, so adventures carry on", () => {
    expect(hero("mara-ranger")?.id).toBe("june");
    expect(hero("owl-sage")?.name).toBe("Ezra");
    expect(personId("raccoon-rogue")).toBe("theo");
    expect(personId("dragon")).toBeNull();
    expect(isHeroId("mara-ranger")).toBe(false);
    expect(HEROES).toHaveLength(10);
  });

  it("every hand has four fingers and a thumb of the same bones, however it's held", () => {
    const length = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (const [name, pose] of Object.entries(HAND_POSES)) {
      const { fingers, nails } = handJoints(pose);
      expect(fingers, name).toHaveLength(5);
      expect(nails, name).toHaveLength(5);
      for (const [i, f] of fingers.entries()) {
        const bones = i < 4 ? FINGERS[i].bones : THUMB.bones;
        bones.forEach((bone, j) => expect(length(f[j], f[j + 1]), `${name} ${i}`).toBeCloseTo(bone, 5));
      }
    }
    // the middle finger is the longest, the little one the shortest, and it's a little under half the hand
    const long = FINGERS.map((f) => f.bones.reduce((a, b) => a + b));
    expect(Math.max(...long)).toBe(long[1]);
    expect(Math.min(...long)).toBe(long[3]);
    expect(FINGERS[1].at[1] + long[1]).toBeCloseTo(1, 1);
    // about a tenth of someone's height, a man's a little longer
    for (const sex of ["f", "m"] as const) {
      const look = lookOfIds(sex, { build: "average", pose: "relaxed" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      const R = makeRig(sex, { height: 1, head: 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
      const tall = 366 - R.H(0, 0)[1];
      expect(HAND_LENGTH[sex] / tall).toBeGreaterThan(0.075);
      expect(HAND_LENGTH[sex] / tall).toBeLessThan(0.12);
    }
    expect(HAND_LENGTH.m).toBeGreaterThan(HAND_LENGTH.f);
  });

  it("has a big rack of shoes, each drawn in its own way, and stands people up on their heels", () => {
    expect(lookChoices("shoes", "f").length).toBeGreaterThanOrEqual(108);
    expect(lookChoices("shoes", "m").length).toBeGreaterThanOrEqual(76);
    expect(new Set(SHOES.map((x) => x.id)).size).toBe(SHOES.length);
    for (const body of ["f", "m"] as const) {
      const start = lookOfIds(body, { build: "average", pose: "relaxed", bottom: body === "f" ? "runshorts" : "shorts", shoeColour: "brown" });
      const seen = new Set<string>();
      let floor = 0;
      for (const shoe of lookChoices("shoes", body)) {
        const r = lookRaster({ ...start, shoes: shoe.id }, "full", "mid");
        // from the knees down, no two pairs look the same
        const from = Math.round(r.h * 0.68) * r.w * 4;
        seen.add(Buffer.from(r.data.subarray(from)).toString("base64"));
        // and all of them stand on the ground
        let low = r.h - 1;
        while (low > 0 && !Array.from({ length: r.w }, (_, x) => r.data[(low * r.w + x) * 4 + 3]).some(Boolean)) low--;
        floor ||= low;
        expect(Math.abs(low - floor), shoe.id).toBeLessThanOrEqual(4);
      }
      expect(seen.size).toBe(lookChoices("shoes", body).length);
    }
    const lift = (id: string) => shoeLift(choiceOf<{ p: ShoeP } & (typeof SHOES)[number]>(lookOfIds("f", { shoes: id }), "shoes").p);
    expect(lift("heels")).toBeGreaterThan(lift("kittenheels"));
    expect(lift("kittenheels")).toBeGreaterThan(lift("flats"));
    expect(lift("platforms")).toBeGreaterThan(lift("heels"));
  }, 120_000);

  it("draws both sides of a woman's chest alike, however her head is turned, and leaves no web under an arm held out", () => {
    const rig = (spec: Partial<Record<LookPart, string>>) => {
      const look = lookOfIds("f", spec);
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      const b = p<{ height?: number; head?: number }>("build");
      return makeRig("f", { height: b.height ?? 1, head: b.head ?? 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
    };
    for (const build of lookChoices("build", "f"))
      for (const angle of lookChoices("angle", "f")) {
        const R = rig({ build: build.id, angle: angle.id, pose: "relaxed" });
        const [l, r] = chestRounds(R, (y) => R.bw(y));
        const [middle] = R.T(0, R.bustY);
        const what = `${build.id} ${angle.id}`;
        expect(Math.abs(l.rx - r.rx), what).toBeLessThan(0.05);
        expect(Math.abs((l.x + r.x) / 2 - middle), what).toBeLessThan(0.05);
        expect(Math.abs(l.y - r.y), what).toBeLessThan(0.6);
      }
    // with an arm held out or up, there's clearly less under it than a straight line from the arm to the armpit would leave
    const area = (pts: readonly (readonly number[])[]) => Math.abs(pts.reduce((sum, [x, y], k) => sum + x * pts[(k + 1) % pts.length][1] - pts[(k + 1) % pts.length][0] * y, 0)) / 2;
    for (const pose of ["hips", "overhead", "cast"])
      for (const build of lookChoices("build", "f")) {
        const R = rig({ build: build.id, pose });
        const less = R.arms.map((arm) => {
          const top = shoulderLine(R, arm, 0, 0);
          const now = yoke(R, arm).slice(0, -2);
          const pit = [R.T(arm.side * (R.back(R.m.armpit) - 1), R.m.armpit + 1), R.T(0, R.m.armpit + 1), R.T(0, R.m.neck - 2)];
          return area([...top, now[top.length], ...pit]) - area([...now, ...pit]);
        });
        expect(Math.min(...less), `${build.id} ${pose}`).toBeGreaterThan(15);
      }
  });

  it("surprises with everyone there is once, the player's own characters early, before anyone comes round again", () => {
    const mine = [1, 2, 3].map((n) => ({ look: randomLook(n % 2 ? "f" : "m", randomFrom(n)), name: `Mine ${n}` }));
    const random = randomFrom(7);
    const seen = new Set<string>();
    let now: Look = EXAMPLES[0].look;
    const order: string[] = [];
    for (let i = 0; i < EXAMPLES.length + 2; i++) {
      const next = nextSurprise<{ look: Look; name: string }>(mine, EXAMPLES, seen, now, random);
      expect(lookKey(next.look)).not.toBe(lookKey(now));
      order.push(next.name);
      now = next.look;
    }
    // (everyone but the one who was there at the start)
    expect(new Set(order).size).toBe(EXAMPLES.length + 2);
    expect(order).not.toContain(EXAMPLES[0].name);
    expect(Math.max(...mine.map((m) => order.indexOf(m.name)))).toBeLessThan(25);
    // then round again, never the same person twice running
    const again = nextSurprise<{ look: Look; name: string }>(mine, EXAMPLES, seen, now, random);
    expect(lookKey(again.look)).not.toBe(lookKey(now));
  });

  it("gives anyone who wore the boxy tee a plain one", () => {
    for (const body of ["f", "m"] as const) {
      const old = { ...lookOfIds(body, {}), top: `${body}.boxytee`, topColour: "teal" };
      expect(normalizeLook(old)).toMatchObject({ top: `${body}.tee`, topColour: "teal" });
    }
    expect(TOPS.some((t) => /boxy/i.test(t.name))).toBe(false);
  });

  it("has no beauty marks, rosy cheeks or freckles any more, and gives anyone who had them a face without", () => {
    for (const body of ["f", "m"] as const) {
      expect(lookChoices("face", body).filter((x) => /freckle|beauty|rosy/i.test(x.name))).toEqual([]);
      for (const id of ["rosy", "freckles", "nose", "mark", ...(body === "f" ? ["both", "markLow"] : [])]) {
        const now = normalizeLook({ ...lookOfIds(body, { hair: body === "f" ? "f.bob" : "m.quiff" }), face: `${body}.${id}` });
        expect(["plain", "blush"].map((x) => `${body}.${x}`), id).toContain(now.face);
        expect(now.hair).toBe(body === "f" ? "f.bob" : "m.quiff");
      }
    }
  });
});

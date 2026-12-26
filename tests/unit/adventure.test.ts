/**
 * The adventure's rules (src/lib/adventure).
 */
import { describe, expect, it } from "vitest";
import { ATTRIBUTE_IDS, ATTR_MAX, ATTR_TIERS, changeAttributes, describeChange, effective, flatAttributes, inTier, tierOf, tiersToShow, topAttributes } from "@/lib/adventure/attributes";
import { ARENAS, ARENA_LADDER, ARENA_RADIUS, CRITTERS, MATCH_SECONDS, RUNNERS, createArena, inGrass, randomFrom, results, speedOf as speedOfRunner, step, triggerSkill, type Arena } from "@/lib/adventure/arena";
import { bondOf, together } from "@/lib/adventure/bond";
import { HEROES, hero, heroAttributes, isHeroId, personId } from "@/lib/adventure/heroes";
import { NBACK_LETTERS, NBACK_MATCHES, advance, createNBack, createSnake, nbackResult, nextTurn, press, spokenLetter, turn, SNAKE_SIZE } from "@/lib/adventure/minigames";
import { gainXp, prestige, prestigeName, train, xpToNext, type Growing } from "@/lib/adventure/progression";
import {
  ARENA_SLOTS,
  BRANCHES,
  SKILLS,
  TIER_LEVELS,
  TIER_RANKS,
  activeSkills,
  arenaSkills,
  armed,
  cleanLoadout,
  closedBy,
  cooldownOf,
  lasting,
  mastery,
  power,
  randomBuild,
  rank,
  reaching,
  skill,
  startOver,
  ultimateOf,
  whyNot,
  type SkillId,
} from "@/lib/adventure/skills";
import { RuleError, applyAction, hasCharacter, initialState, normalizeState, ordinal, storyPages, storyStatus, type AdventureState } from "@/lib/adventure/state";
import { ORDER, SCENES, START, choiceOpen, choicesFor, fillIn, outcomeFor, playsIn, scene, type Role, type StoryChoice, type StoryScene } from "@/lib/adventure/story";
import { BUILDINGS, PLOTS, coinBoost, trainingBoost, xpBoost } from "@/lib/adventure/town";
import {
  FIELDS,
  FIELD_CELLS,
  FIELD_PLOTS,
  FILL_HOURS,
  PLOT_CELLS,
  STAGES,
  capacity,
  harvest,
  neighbourBoost,
  neighbours,
  newVillage,
  normalizeVillage,
  rates,
  ready as fieldReady,
  readyAll,
  wake,
} from "@/lib/adventure/village";
import { M } from "@/components/adventure/people/body";
import { FINGERS, HAND_LENGTH, HAND_POSES, THUMB, handJoints } from "@/components/adventure/people/hand";
import { shoeLift } from "@/components/adventure/people/shoes";
import { figureCrop, lookRaster, lookSmall, rasterSize } from "@/components/adventure/hero-art";
import { SMALL, VIEWS, personMaterials, personRamps } from "@/components/adventure/people-art";
import { BOTTOMS, EXAMPLES, EYES, GLASSES, GRAN_LOOK, HAIRS, LOOK_PARTS, SHAPE_PARTS, choiceOf, LOOK_PART_IDS, FOCUS_PARTS, NAMES, ROOK_LOOK, SHOES, TOPS, choicesFor as lookChoices, driftOf, firstPicks, focusOf, isPlainBuild, lookKey, shapesOf, variations, lookOf, lookOfIds, nextSurprise, normalizeCharacter, normalizeLook, randomLook, randomName, townsfolkLook, withBody, withBuild, type Look, type LookPart, type ShoeP } from "@/lib/adventure/looks";
import { chestRounds } from "@/components/adventure/people/form";
import { makeRig, shoulderLine, yoke } from "@/components/adventure/people/rig";
import { hasStoryArt } from "@/components/adventure/StoryArt";
import { sample } from "@/components/adventure/film/engine";
import { FILMS } from "@/components/adventure/film/films";
import { BUILDING_ART, EMPTY_FIELD, EMPTY_PLOT, WILD, fieldArt } from "@/components/adventure/village-art";
import { parseModel } from "@/components/adventure/lot/models";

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

const A = "player-a";
const B = "player-b";

describe("attributes", () => {
  it("are twelve, kept between 1 and 120", () => {
    expect(ATTRIBUTE_IDS).toHaveLength(12);
    const a = changeAttributes(flatAttributes(19), { fast: 5, clever: -30 });
    expect(a.fast).toBe(24);
    expect(a.clever).toBe(1);
    expect(describeChange({ fast: 1, honesty: -2 })).toBe("+1 Fast, −2 Honesty");
    expect(topAttributes({ ...flatAttributes(3), honesty: 9, fast: 7 })).toEqual(["honesty", "fast"]);
  });
});

describe("people: looks and the character creator", () => {
  it("has fifty examples, women and men, each drawn 200 × 374 (and a portrait with as many pixels) in its own colours", () => {
    expect(EXAMPLES).toHaveLength(50);
    expect(new Set(EXAMPLES.map((e) => e.name)).size).toBe(50);
    expect(EXAMPLES.filter((e) => e.look.body === "f")).toHaveLength(25);
    // all different, and of every skin tone
    expect(new Set(EXAMPLES.map((e) => lookKey(e.look))).size).toBe(50);
    expect(new Set(EXAMPLES.map((e) => e.look.skin)).size).toBe(LOOK_PARTS.skin.list.length);
    // they don't all stand the same way, or look the same way
    for (const part of ["build", "pose", "angle", "light"] as const) expect(new Set(EXAMPLES.map((e) => e.look[part])).size, part).toBeGreaterThanOrEqual(5);
    // a person's real proportions; a portrait (chest up) is drawn finer still
    const full = lookRaster(EXAMPLES[0].look, "full");
    const portrait = lookRaster(EXAMPLES[0].look, "portrait");
    expect([full.w, full.h]).toEqual([400, 748]);
    expect([portrait.w, portrait.h]).toEqual([273, 273]);
    expect(portrait.w / VIEWS.portrait.w).toBeGreaterThan((full.w / VIEWS.full.w) * 1.3);
    // the quicker versions: half as fine, and a quarter
    expect(lookRaster(EXAMPLES[0].look, "full", "mid").w).toBe(200);
    expect(lookRaster(EXAMPLES[0].look, "full", "low").w).toBe(100);
    expect(VIEWS.portrait.h / VIEWS.full.h).toBeLessThan(0.4);
    // every pixel drawn, and none in a colour it doesn't have
    expect(full.data.length).toBe(400 * 748 * 4);
    for (const { name, look } of [...EXAMPLES, { name: "Rook", look: ROOK_LOOK }, { name: "Gran", look: GRAN_LOOK }]) {
      const ramps = personRamps(look);
      expect(personMaterials(look).used.filter((m) => ramps[m]?.length !== 6), name).toEqual([]);
      const small = lookSmall(look);
      expect([small.art.width, small.art.height], name).toEqual([SMALL.w, SMALL.h]);
      // every example wears only what's made for its body, and a woman's example name is a woman's
      for (const part of LOOK_PART_IDS) expect(lookChoices(part, look.body as "f" | "m").some((c) => c.id === look[part]), `${name} ${part}`).toBe(true);
    }
  });

  it("has about five times the choices it had, kept apart for women and men", () => {
    expect(HAIRS).toHaveLength(136);
    expect(TOPS).toHaveLength(233);
    expect(BOTTOMS).toHaveLength(97);
    expect(EYES).toHaveLength(25);
    expect(GLASSES.length).toBeGreaterThanOrEqual(19);
    for (const part of LOOK_PART_IDS) {
      for (const body of ["f", "m"] as const) {
        const other = body === "f" ? "m." : "f.";
        expect(lookChoices(part, body).some((c) => c.id.startsWith(other)), `${part} ${body}`).toBe(false);
      }
    }
    // skirts and dresses only for women; beards only for men
    expect(lookChoices("bottom", "m").some((c) => /skirt/i.test(c.name))).toBe(false);
    expect(lookChoices("bottom", "f").some((c) => /skirt/i.test(c.name))).toBe(true);
    expect(lookChoices("facialHair", "f").map((c) => c.id)).toEqual(["none"]);
    expect(NAMES.f).toContain(randomName("f", () => 0));
    expect(NAMES.m).toContain(randomName("m", () => 0.99));
  });

  it("gives people who had a choice that's gone the nearest one there is", () => {
    const was = { ...lookOfIds("f", { build: "athletic" }), legs: "f.verythick", mouth: "f.berry", top: "f.crewneck" };
    expect(normalizeLook(was)).toMatchObject({ build: "f.athletic", legs: "f.thick", mouth: "f.soft", top: "f.sweater" });
    expect(normalizeLook({ ...lookOfIds("m", {}), legs: "m.stilts", top: "m.crewneck" })).toMatchObject({ legs: "m.natural", top: "m.sweater" });
    for (const [part, name] of [["legs", /^(very )?(long|slender)$|^very thick$/i], ["mouth", /(red|berry|pink) lips/i], ["top", /oversized sweatshirt/i]] as const)
      for (const body of ["f", "m"] as const) expect(lookChoices(part, body).filter((c) => name.test(c.name))).toEqual([]);
  });

  it("has twice the clothes it had", () => {
    // (how many there were before, without "None")
    const were = { f: { top: 57, bottom: 23, shoes: 54, hat: 30, glasses: 10, jewellery: 14 }, m: { top: 54, bottom: 16, shoes: 38, hat: 29, glasses: 10, jewellery: 12 } } as const;
    for (const body of ["f", "m"] as const) for (const [part, n] of Object.entries(were[body])) expect(lookChoices(part as LookPart, body).filter((c) => c.id !== "none").length, `${body} ${part}`).toBeGreaterThanOrEqual(n * 2);
  });

  it.each((["f", "m"] as const).flatMap((body) => (["hat", "glasses", "jewellery"] as const).map((part) => [part, body] as const)))("draws every %s its own way (%s)", (part, body) => {
    const start = lookOfIds(body, { hair: body === "f" ? "bun" : "side", pose: "relaxed", angle: "front" });
    const seen = new Map<string, string>();
    for (const ch of lookChoices(part, body)) {
      const key = Buffer.from(lookRaster({ ...start, [part]: ch.id }, "full", "mid").data).toString("base64");
      expect(seen.get(key), `${ch.id} looks like another`).toBeUndefined();
      seen.set(key, ch.id);
    }
  });

  it("dresses people from neck to ankle in one piece when the top is one, whatever trousers they had", () => {
    const suit = (bottom: string) => lookRaster(lookOfIds("f", { top: "jumpsuit", bottom, bottomColour: "red" }), "full", "mid").data;
    expect(Buffer.compare(Buffer.from(suit("jeans")), Buffer.from(suit("mermaid")))).toBe(0);
    const tee = (bottom: string) => lookRaster(lookOfIds("f", { top: "tee", bottom, bottomColour: "red" }), "full", "mid").data;
    expect(Buffer.compare(Buffer.from(tee("jeans")), Buffer.from(tee("mermaid")))).not.toBe(0);
  });

  it("hides hair under a hijab or a balaclava, and ties it low under a hat", () => {
    const hairs = (look: Look) => personMaterials(look).used;
    const M_HAIR = hairs(lookOfIds("f", { hair: "long" })).filter((m) => !hairs(lookOfIds("f", { hair: "long", hat: "hijab" })).includes(m));
    expect(M_HAIR.length).toBeGreaterThan(0);
    for (const hat of ["hijab", "balaclava"]) for (const m of M_HAIR) expect(hairs(lookOfIds("f", { hair: "pony", hat })), hat).not.toContain(m);
    const under = (hair: string) => Buffer.from(lookRaster(lookOfIds("f", { hair, hat: "trucker" }), "full", "mid").data);
    expect(Buffer.compare(under("pony"), under("bun"))).not.toBe(0);
  });

  it("draws every choice of every part, for its body", () => {
    for (const body of ["f", "m"] as const) {
      const base = randomLook(body, () => 0);
      for (const part of LOOK_PART_IDS) {
        if (part === "body") continue;
        for (const [i, ch] of lookChoices(part, body).entries()) {
          const look = { ...base, [part]: ch.id } as Look;
          // colours don't change the drawing, only the colouring in (hair with a middle or ends in any colour is drawn the same)
          const colour = part.endsWith("Colour") || part === "skin" || part === "light" || ((part === "hairMid" || part === "hairTips") && i > 1);
          const { w, used } = colour ? { w: 100, used: [1] } : personMaterials(look);
          expect(w, `${part} ${ch.id}`).toBe(100);
          const ramps = personRamps(look);
          expect(used.filter((m) => ramps[m]?.length !== 6), `${part} ${ch.id}`).toEqual([]);
          expect(Object.values(ramps).flat(2).every((v) => v >= 0 && v <= 255), `${part} ${ch.id}`).toBe(true);
        }
      }
    }
    // (hundreds of pictures: slow when the machine is busy)
  }, 90_000);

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
  }, 90_000);

  it("keeps raised arms whole beside every hairstyle", () => {
    for (const body of ["f", "m"] as const) {
      const base: Look = { ...randomLook(body, () => 0), pose: lookChoices("pose", body).find((p) => p.name === "Casting")!.id };
      // what's drawn well out to the sides of the head, where only the arms are
      const sides = (hair: string) => {
        const { w, h, data } = lookRaster({ ...base, hair }, "full", "low");
        let out = "";
        for (let y = 0; y < h / 2; y++) for (let x = 0; x < w; x++) if (x < w * 0.28 || x > w * 0.72) out += data[(y * w + x) * 4 + 3] ? "#" : ".";
        return out;
      };
      const [first, ...rest] = lookChoices("hair", body).map((c) => c.id);
      const arms = sides(first);
      expect(arms.split("#").length, body).toBeGreaterThan(200);
      for (const hair of rest) expect(sides(hair) === arms, hair).toBe(true);
    }
  }, 60_000);

  it("shades both sides of a woman's top alike, in curves", () => {
    // (every build, the small ones too)
    for (const build of lookChoices("build", "f").map((b) => b.id.replace("f.", ""))) {
      const look = lookOfIds("f", { build, pose: "hips", angle: "front", light: "day", top: "tank", topColour: "white", hair: "pixie" });
      const p = <T,>(part: LookPart) => (choiceOf(look, part) as unknown as { p: T }).p;
      const b = p<{ height?: number; head?: number }>("build");
      const R = makeRig("f", { height: b.height ?? 1, head: b.head ?? 1, shoulders: p("shoulders"), chest: p("chest"), waist: p("waist"), arms: p("arms"), legs: p("legs") }, p("pose"), p("angle"));
      const { w, data } = lookRaster(look, "full", "high");
      const S = w / 200;
      const shade = (x: number, y: number) => {
        const i = (Math.round(y * S) * w + Math.round(x * S)) * 4;
        return data[i] > 130 && data[i] < 205;
      };
      // how far down the shade starts, a little way out from the middle, straight under and further out
      const [mid] = R.T(0, R.bustY);
      const half = R.bw(R.bustY);
      const starts = (side: number, k: number) => {
        const x = mid + side * half * k;
        const top = R.T(side * half * k, R.bustY)[1];
        for (let d = 0; d < R.bustR + 4; d += 0.5) if (shade(x, top + d)) return d;
        return Infinity;
      };
      for (const k of [0.12, 0.5, 0.84]) expect(Math.abs(starts(-1, k) - starts(1, k)), `${build} at ${k}`).toBeLessThan(2);
      for (const side of [-1, 1]) {
        expect(starts(side, 0.5), build).toBeGreaterThan(starts(side, 0.12) + 0.9);
        expect(starts(side, 0.5), build).toBeGreaterThan(starts(side, 0.84) + 0.9);
      }
    }
  }, 30_000);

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
  });

  it("colours the middle of the hair, round the head or lower down, as well as its ends", () => {
    const bare = (look: Look) => ({ ...look, hat: "none", hairMid: "none", hairTips: "none" });
    for (const [body, hairs] of [["f", ["f.long-blunt", "f.layers-blunt", "f.pixie", "f.pony", "f.curls"]], ["m", ["m.side", "m.long", "m.locs"]]] as const) {
      const who = bare(withBody(EXAMPLES[0].look, body));
      for (const hair of hairs) {
        expect(personMaterials({ ...who, hair }).used, hair).not.toContain(M.mid);
        const seen = lookChoices("hairBand", body).map((band) => {
          const look = { ...who, hair, hairMid: "golden", hairBand: band.id };
          expect(personMaterials(look, "portrait").used, `${hair} ${band.id}`).toContain(M.mid);
          // the hair's own colour still shows above it and below it
          expect(personMaterials(look, "portrait").used, `${hair} ${band.id}`).toContain(M.hair);
          return Buffer.from(lookRaster(look, "portrait", "low").data).toString("base64");
        });
        if (hair.includes("long") || hair.includes("layers")) expect(new Set(seen).size, hair).toBe(seen.length);
      }
    }
    // picking from five never offers a change you can't see: a place for a middle colour that isn't there
    const plain = bare(EXAMPLES[0].look);
    for (let i = 0; i < 40; i++) for (const v of variations(plain, 1, "hair")) if (v.hairMid === "none") expect(v.hairBand).toBe(plain.hairBand);
    // people saved before there was a middle don't get one
    const { hairMid, hairBand, ...before } = EXAMPLES[10].look;
    expect([hairMid, hairBand]).toEqual(["none", "ring"]);
    expect(normalizeLook(before)).toEqual(EXAMPLES[10].look);
  });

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
  });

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

describe("the skill tree", () => {
  it("has four branches of twelve, six tiers high and three wide, each forking into two sides", () => {
    expect(SKILLS).toHaveLength(48);
    expect(new Set(SKILLS.map((x) => x.id)).size).toBe(48);
    for (const b of BRANCHES) {
      const mine = SKILLS.filter((x) => x.branch === b.id);
      expect(mine, b.id).toHaveLength(12);
      // One place each in the grid of tiers and lanes.
      expect(new Set(mine.map((x) => `${x.tier}-${x.lane}`)).size, b.id).toBe(12);
      // Not tangled: each skill grows from one other, except the middle road and the ultimate (from either side of the fork).
      expect(mine.filter((x) => (x.after?.length ?? 0) >= 2).map((x) => `${x.tier}-${x.lane}`), b.id).toEqual(["3-1", "6-1"]);
      // The fork: the two tier-2 skills are each other's rivals.
      const [left, right] = mine.filter((x) => x.tier === 2);
      expect(left.rival).toBe(right.id);
      expect(right.rival).toBe(left.id);
      expect(mine.filter((x) => x.rival).length).toBe(2);
      // Each branch has a top skill at tier 6, and half its skills passive, half active.
      expect(mine.some((x) => x.tier === 6)).toBe(true);
      expect(mine.filter((x) => x.kind === "passive").length).toBe(6);
      // Each fork is one of each kind.
      expect(new Set([left.kind, right.kind]).size, b.id).toBe(2);
    }
    for (const x of SKILLS) {
      expect(x.lane).toBeGreaterThanOrEqual(0);
      expect(x.lane).toBeLessThanOrEqual(2);
      if (x.tier === 1) expect(x.after).toBeUndefined();
      else {
        expect(x.after?.length, x.id).toBeGreaterThanOrEqual(1);
        for (const id of x.after!) {
          const before = skill(id);
          expect(before.branch, x.id).toBe(x.branch);
          expect(before.tier, x.id).toBe(x.tier - 1);
          // Lines in the tree only go to a lane next to it.
          expect(Math.abs(before.lane - x.lane), x.id).toBeLessThanOrEqual(1);
        }
      }
      expect(x.level).toBe(TIER_LEVELS[x.tier]);
      if (x.kind === "active") expect(x.cooldown, x.id).toBeGreaterThan(0);
      else expect(x.cooldown, x.id).toBeUndefined();
      // Lower skills take more points than higher ones.
      expect(x.maxRank).toBe(TIER_RANKS[x.tier]);
    }
    // Ten points a skill on average; the ultimates are all active.
    expect(SKILLS.reduce((n, x) => n + x.maxRank, 0) / SKILLS.length).toBe(10);
    expect(SKILLS.filter((x) => x.tier === 6).every((x) => x.kind === "active")).toBe(true);
  });

  it("takes up to seven active skills into the arena: the ones chosen, or the highest", () => {
    const learned = { quickFeet: 5, dash: 3, blink: 1, pounce: 1, afterimage: 1, whirlwind: 1, timeSlip: 1, lure: 1, pitfall: 1, cage: 1, web: 1, lightStep: 4 };
    expect(activeSkills(learned)).toHaveLength(10);
    const highest = arenaSkills(learned).map((x) => x.id);
    expect(highest).toHaveLength(ARENA_SLOTS);
    expect(highest).toContain("timeSlip");
    expect(highest).not.toContain("lure");
    const chosen = arenaSkills(learned, ["lure", "dash", "quickFeet" as SkillId]).map((x) => x.id);
    expect(chosen).toEqual(["dash", "lure"]);
    // Into the arena: every passive, and only the active skills taken.
    const into = armed(learned, ["lure", "dash"]);
    expect(Object.keys(into).sort()).toEqual(["dash", "lightStep", "lure", "quickFeet"]);
    expect(cleanLoadout(["dash", "dash", "nope", "net", "lure", "blink", "pounce", "afterimage", "whirlwind", "timeSlip", "cage"], learned)).toEqual(["dash", "lure", "blink", "pounce", "afterimage", "whirlwind", "timeSlip"]);
  });

  it("lets skills grow past their max rank (mastery), with a prestige badge every 20 levels", () => {
    const sk = { quickFeet: 3 };
    expect(rank(sk, "quickFeet")).toBe(3);
    expect(mastery(sk, "quickFeet")).toBe(0);
    // Quick Feet (tier 1) takes 15 points, Dash (tier 2) 13; then mastery.
    const mastered = { quickFeet: 35, dash: 33 };
    expect(rank(mastered, "quickFeet")).toBe(15);
    expect(mastery(mastered, "quickFeet")).toBe(20);
    expect(power(mastered, "quickFeet")).toBeCloseTo(15 * 1.6); // 60% stronger at most
    expect(power({ quickFeet: 25 }, "quickFeet")).toBeCloseTo(15 * 1.3);
    // An active skill's ranks make it last longer, reach further and come round sooner; mastery quicker still.
    expect(cooldownOf(skill("dash"), { dash: 1 })).toBe(7);
    expect(cooldownOf(skill("dash"), { dash: 6 })).toBeCloseTo(7 * 0.85);
    expect(cooldownOf(skill("dash"), mastered)).toBeCloseTo(7 * 0.7 * 0.6); // 30% and 40% quicker at most
    expect(lasting({ dash: 1 }, "dash")).toBe(1);
    expect(lasting({ dash: 11 }, "dash")).toBeCloseTo(1.6);
    expect(reaching({ dash: 11 }, "dash")).toBeCloseTo(1.3);
    expect(prestige(19)).toBe(0);
    expect(prestige(20)).toBe(1);
    expect(prestige(45)).toBe(2);
    expect([1, 2, 5, 6].map(prestigeName)).toEqual(["Bronze", "Silver", "Diamond", "Legend 1"]);
    expect(prestigeName(0)).toBeNull();
  });

  it("gives computer rivals a sensible path up the tree", () => {
    const random = randomFrom(5);
    for (let i = 0; i < 30; i++) {
      const level = 1 + (i % 10);
      const build = randomBuild(random, level, flatAttributes(12));
      const points = Object.values(build).reduce((a, b) => a + (b ?? 0), 0);
      expect(points).toBeGreaterThanOrEqual(1);
      expect(points).toBeLessThanOrEqual(level);
      // Everything learned had something to grow from.
      for (const id of Object.keys(build) as SkillId[]) {
        const x = skill(id);
        if (x.after) expect(x.after.some((b) => (build[b] ?? 0) > 0), id).toBe(true);
        expect(x.level).toBeLessThanOrEqual(level);
      }
    }
  });

  it("says why a skill can't be learned yet", () => {
    const hero = { level: 1, skillPoints: 1, skills: {}, attributes: flatAttributes(3) };
    expect(whyNot(skill("quickFeet"), hero)).toBeNull();
    expect(whyNot(skill("dash"), hero)).toBe("Needs level 2.");
    expect(whyNot(skill("dash"), { ...hero, level: 2 })).toBe("Needs Quick Feet first.");
    expect(whyNot(skill("dash"), { ...hero, level: 2, skills: { quickFeet: 1 } })).toBe("Needs Fast 5.");
    expect(whyNot(skill("dash"), { ...hero, level: 2, skills: { quickFeet: 1 }, attributes: { ...flatAttributes(3), fast: 5 } })).toBeNull();
    expect(whyNot(skill("quickFeet"), { ...hero, skillPoints: 0 })).toMatch(/No skill points/);
    // The middle road grows from whichever side of the fork you took.
    const up = { ...hero, level: 4, attributes: flatAttributes(9) };
    expect(whyNot(skill("secondWind"), up)).toBe("Needs Dash or Light Step first.");
    expect(whyNot(skill("secondWind"), { ...up, skills: { quickFeet: 1, lightStep: 1 } })).toBeNull();
    expect(whyNot(skill("secondWind"), { ...up, skills: { quickFeet: 1, dash: 1 } })).toBeNull();
    // At its max rank, a skill keeps taking points as mastery (up to a hundred more).
    expect(whyNot(skill("quickFeet"), { ...hero, skills: { quickFeet: 15 } })).toBeNull();
    expect(whyNot(skill("quickFeet"), { ...hero, skills: { quickFeet: 115 } })).toMatch(/as high as it goes/);
    expect(activeSkills({ quickFeet: 2, dash: 1, shout: 1 }).map((s) => s.id)).toEqual(["dash", "shout"]);
  });

  it("makes choices hard: one side of each fork, one ultimate, and a point to start over", () => {
    const top = { level: 10, skillPoints: 5, attributes: flatAttributes(12) };
    // Taking Dash closes Light Step and everything above it on that side; the middle road stays open.
    const dashed = { quickFeet: 1, dash: 1 };
    expect(whyNot(skill("lightStep"), { ...top, skills: dashed })).toBe("Closed: you took Dash instead.");
    expect(closedBy(skill("sidestep"), dashed)).toBe("dash");
    expect(closedBy(skill("whirlwind"), dashed)).toBe("dash");
    expect(closedBy(skill("secondWind"), dashed)).toBeNull();
    expect(closedBy(skill("timeSlip"), dashed)).toBeNull();
    expect(whyNot(skill("slipstream"), { ...top, skills: dashed })).toBeNull();
    // One ultimate across the whole tree.
    const ultimate = { ironWill: 1, shout: 1, shield: 1, quake: 1, boulder: 1, titan: 1, quickFeet: 1, dash: 1, slipstream: 1, blink: 1, afterimage: 1 };
    expect(ultimateOf(ultimate)?.id).toBe("titan");
    expect(whyNot(skill("timeSlip"), { ...top, skills: ultimate })).toBe("You have an ultimate already (Titan): a hero gets just one.");
    // Starting a branch over: its skills go, and all its points but one come back.
    expect(startOver(ultimate, "might")).toEqual({ skills: { quickFeet: 1, dash: 1, slipstream: 1, blink: 1, afterimage: 1 }, refund: 5 });
    expect(whyNot(skill("timeSlip"), { ...top, skills: startOver(ultimate, "might").skills })).toBeNull();
    // Computer rivals keep to the rules too.
    const random = randomFrom(9);
    for (let i = 0; i < 40; i++) {
      const build = randomBuild(random, 10, flatAttributes(12));
      for (const b of BRANCHES) {
        const [l, r] = SKILLS.filter((x) => x.branch === b.id && x.tier === 2);
        expect((build[l.id] ?? 0) > 0 && (build[r.id] ?? 0) > 0).toBe(false);
      }
      expect(SKILLS.filter((x) => x.tier === 6 && (build[x.id] ?? 0) > 0).length).toBeLessThanOrEqual(1);
    }
  });
});

describe("levels and training", () => {
  const start: Growing = { level: 1, xp: 0, skillPoints: 1, attributes: flatAttributes(3), training: {} };
  it("go on past level 30, with a bonus skill point at each prestige (every 20 levels)", () => {
    let h: Growing = { ...start, level: 19, xp: 0, skillPoints: 0 };
    h = gainXp(h, xpToNext(19)).hero;
    expect(h).toMatchObject({ level: 20, skillPoints: 2 });
    h = gainXp({ ...h, level: 30, xp: 0 }, xpToNext(30) + xpToNext(31)).hero;
    expect(h.level).toBe(32);
  });

  it("level up with XP, a skill point each time", () => {
    const { hero, levelsGained } = gainXp(start, xpToNext(1) + xpToNext(2) + 10);
    expect(hero).toMatchObject({ level: 3, xp: 10, skillPoints: 3 });
    expect(levelsGained).toBe(2);
  });
  it("raise an attribute for every 100 training, past 20 into new tiers (slower each tier), up to 1000", () => {
    const { hero, raised } = train(start, { fast: 250 });
    expect(hero.attributes.fast).toBe(5);
    expect(hero.training.fast).toBe(50);
    expect(raised).toEqual(["fast", "fast"]);
    // Past 20 (the blue tier), the green tier: training counts two thirds as much.
    expect(train({ ...start, attributes: { ...flatAttributes(3), fast: 20 } }, { fast: 300 }).hero.attributes.fast).toBe(22);
    // Gold (41–60) counts half.
    expect(train({ ...start, attributes: { ...flatAttributes(3), fast: 40 } }, { fast: 400 }).hero.attributes.fast).toBe(42);
    // Past Prismatic (120) it carries on, slower still: Obsidian (121–140) takes 3.7 times the training.
    expect(train({ ...start, attributes: { ...flatAttributes(3), fast: 120 } }, { fast: 370 }).hero.attributes.fast).toBe(121);
    expect(train({ ...start, attributes: { ...flatAttributes(3), fast: 1000 } }, { fast: 9000 }).hero.attributes.fast).toBe(1000);
  });

  it("has tiers of 20 with their own colours, and past 20 counts for less in the arena", () => {
    expect(ATTR_MAX).toBe(1000);
    expect(ATTR_TIERS).toHaveLength(50);
    expect(ATTR_TIERS.slice(0, 7).map((t) => t.name)).toEqual(["Blue", "Green", "Gold", "Violet", "Crimson", "Prismatic", "Obsidian"]);
    expect(ATTR_TIERS.at(-1)!.name).toBe("Apex");
    expect(new Set(ATTR_TIERS.map((t) => t.name)).size).toBe(50);
    expect([1, 20, 21, 40, 41, 120, 121, 1000].map(tierOf)).toEqual([0, 0, 1, 1, 2, 5, 6, 49]);
    // Only the tiers reached show, and the next one up.
    expect(tiersToShow([3, 7, 12]).map((t) => t.name)).toEqual(["Blue", "Green"]);
    expect(tiersToShow([3, 130]).map((t) => t.name)).toEqual(["Blue", "Green", "Gold", "Violet", "Crimson", "Prismatic", "Obsidian", "Jade"]);
    expect(tiersToShow([1000])).toHaveLength(50);
    expect([1, 20, 21, 40, 120].map(inTier)).toEqual([1, 20, 1, 20, 20]);
    expect(effective(12)).toBe(12);
    expect(effective(20)).toBe(20);
    expect(effective(40)).toBeCloseTo(23.33, 1);
    expect(effective(120)).toBeLessThan(28);
    expect(effective(120)).toBeGreaterThan(effective(60));
    expect(changeAttributes(flatAttributes(118), { fast: 5 }).fast).toBe(123);
    expect(changeAttributes(flatAttributes(998), { fast: 5 }).fast).toBe(1000);
    expect(effective(1000)).toBeLessThan(30);
  });
});

describe("the team name", () => {
  it("comes from the two players, the same whoever started", () => {
    expect(bondOf("alex", "mika").name).toBe(bondOf("mika", "alex").name);
    expect(bondOf("alex", "mika").name).toMatch(/^The [A-Z][a-z]+ [A-Z][a-z]+$/);
    const names = new Set(Array.from({ length: 30 }, (_, i) => bondOf("alex", `friend${i}`).name));
    expect(names.size).toBeGreaterThan(20);
    expect(together(flatAttributes(3), flatAttributes(4)).clever).toBe(7);
  });
});

describe("the story", () => {
  const roles: Role[] = ["first", "second"];

  it("is all connected: every next scene exists, and each player's answers are different", () => {
    expect(scene(START.first)?.who).toBe("first");
    expect(scene(START.second)?.who).toBe("second");
    for (const s of SCENES) {
      for (const role of roles.filter((r) => playsIn(s, r))) {
        const ids = choicesFor(s, role).map((c) => c.id);
        expect(ids.length, `${s.id} for ${role}`).toBeGreaterThan(0);
        expect(new Set(ids).size).toBe(ids.length);
      }
      const nexts = s.who === "both" ? (s.outcomes ?? []).map((o) => o.next) : s.choices.map((c) => (c.next !== undefined ? c.next : (s.next ?? null)));
      if (s.who === "both") expect(s.outcomes?.length, s.id).toBeGreaterThan(0);
      for (const next of nexts) if (next !== null) expect(scene(next), `${s.id} → ${next}`).toBeDefined();
      // Only the words the screen knows how to fill in.
      const words = [s.text, ...Object.values(s.textFor ?? {}), ...s.choices.map((c) => c.result ?? "")].join(" ");
      expect(words.match(/\{\w+\}/g)?.filter((w) => !["{animal}", "{friend}", "{friendAnimal}"].includes(w)) ?? []).toEqual([]);
    }
  });

  it("takes each part, on its own, to Breakfast, then Running into Rook, then Chapter 2", () => {
    for (const role of roles) {
      let at: string | null | undefined = START[role];
      const seen: string[] = [];
      while (at && scene(at)?.who === role) {
        seen.push(at);
        const s: StoryScene = scene(at)!;
        const c: StoryChoice = choicesFor(s, role)[0];
        at = c.next !== undefined ? c.next : s.next;
      }
      expect(at, role).toBe("breakfast");
      expect(seen.length).toBeGreaterThanOrEqual(3);
    }
    expect(scene("breakfast")!.outcomes!.every((o) => o.next === "rook")).toBe(true);
    expect(scene("rook")!.outcomes!.every((o) => o.next === "fog")).toBe(true);
  });

  it("decides by both answers: an exact pair first, then agreeing or not", () => {
    const bridge = scene("bridge")!;
    expect(outcomeFor(bridge, "repair", "repair").when).toBe("agree:repair");
    expect(outcomeFor(bridge, "jump", "repair").when).toBe("repair+jump");
    expect(outcomeFor(bridge, "search", "jump").when).toBe("disagree");
    expect(outcomeFor(scene("lantern")!, "self", "together").when).toBe("any");
    expect(outcomeFor(scene("breakfast")!, "ask", "story").when).toBe("story+ask");
    expect(outcomeFor(scene("rook")!, "forgive", "mad").when).toBe("disagree");
  });

  it("keeps some answers for pairs strong enough together", () => {
    const pulley = scene("bridge")!.choices.find((c) => c.id === "build")!;
    expect(choiceOpen(pulley, flatAttributes(6))).toBe(false);
    expect(choiceOpen(pulley, { ...flatAttributes(6), inventive: 12 })).toBe(true);
  });

  it("reads as one story for both players, each part told for the friend too", () => {
    expect(ORDER.slice(0, 12)).toEqual(["camp", "alone", "explore", "sharp", "chased", "pole", "night", "dawn", "smoke", "camper", "breakfast", "rook"]);
    expect(new Set(ORDER).size).toBe(ORDER.length);
    for (const s of SCENES.filter((x) => x.who !== "both")) {
      expect(s.told, `${s.id} told`).toBeTruthy();
      for (const c of s.choices) expect(c.told, `${s.id}/${c.id} told`).toBeTruthy();
    }
    expect(scene("rook")!.textFor!.first).toContain("Oops, sorry");
    expect(scene("rook")!.textFor!.second).toContain("Oops, sorry");
  });

  it("has a film for every scene of Chapter 1, with captions that fit and a camera", () => {
    const chapterOne = SCENES.filter((s) => s.chapter.startsWith("Chapter 1"));
    expect(chapterOne.length).toBeGreaterThan(10);
    for (const s of chapterOne) expect(hasStoryArt(s.id), s.id).toBe(true);
    expect(hasStoryArt("fog")).toBe(false);
    for (const [id, make] of Object.entries(FILMS)) {
      const film = make({ first: EXAMPLES[0].look, second: null });
      expect(film.duration, id).toBeGreaterThanOrEqual(12);
      expect(film.duration, id).toBeLessThanOrEqual(35);
      expect(film.tracks.cam, id).toBeDefined();
      let last = -1;
      for (const c of film.captions) {
        expect(c.from, `${id}: ${c.text}`).toBeGreaterThanOrEqual(last);
        expect(c.to, `${id}: ${c.text}`).toBeLessThanOrEqual(film.duration);
        // One line, short enough for a phone.
        expect(c.text.length, `${id}: ${c.text}`).toBeLessThanOrEqual(28);
        expect(c.text).not.toContain("\n");
        last = c.to;
      }
      for (const [name, track] of Object.entries(film.tracks)) {
        const times = track.map((k) => k.t);
        expect(times, `${id} ${name}`).toEqual([...times].sort((a, b) => a - b));
      }
    }
  });

  it("eases the films' movements between key moments", () => {
    const track = [
      { t: 0, x: 0, fx: 1 as const },
      { t: 2, x: 10, fx: -1 as const },
      { t: 4, o: 0 },
    ];
    expect(sample(track, -1).x).toBe(0);
    expect(sample(track, 1).x).toBeCloseTo(5);
    expect(sample(track, 0.5).x).toBeLessThan(2.5); // slow to start
    expect(sample(track, 3).x).toBe(10);
    expect(sample(track, 1).fx).toBe(1);
    expect(sample(track, 2).fx).toBe(-1);
    expect(sample(track, 1).o).toBe(0); // only one opacity key: held throughout
    expect(sample(track, 3).s).toBe(1);
  });

  it("fills in the reader's words", () => {
    expect(fillIn("A young {friendAnimal}: \"I'm {friend}.\" You, a {animal}.", { animal: "mara", friend: "Mika", friendAnimal: "fox" })).toBe(
      "A young fox: \"I'm Mika.\" You, a mara.",
    );
  });
});

describe("the village", () => {
  it("helps with training, XP and coins", () => {
    const town = Array.from({ length: PLOTS }, () => null) as AdventureState["town"];
    town[0] = "library";
    town[1] = "cottage";
    town[2] = "market";
    expect(trainingBoost(town, "clever")).toBe(1.5);
    expect(trainingBoost(town, "fast")).toBe(1);
    expect(xpBoost(town)).toBeCloseTo(1.1);
    expect(coinBoost(town)).toBeCloseTo(1.2);
    expect(new Set(BUILDINGS.map((b) => b.id)).size).toBe(BUILDINGS.length);
  });
});

describe("fields, resources and homes", () => {
  const empty = () => Array.from({ length: PLOTS }, () => null) as AdventureState["town"];
  const HOUR = 3_600_000;

  it("starts with a grove, a pasture, a beehive by a meadow and a crystal cave", () => {
    const v = newVillage();
    expect(v.fields.filter(Boolean).map((f) => f!.kind).sort()).toEqual(["beehive", "cave", "grove", "meadow", "pasture"]);
    expect(neighbours(10)).toContain(11);
    expect(neighbourBoost(v.fields, 10)).toBe(1.5); // the beehive, next to the meadow
    expect(rates(v, empty())).toEqual({ timber: 8, wool: 6, honey: 7.5, crystal: 2 });
  });

  it("fills fields over time; a harvest brings in what's ready, up to what the storehouse keeps", () => {
    const town = empty();
    const v = wake(newVillage(), 1000);
    expect(readyAll(v, town, 1000 + 2 * HOUR).timber).toBeCloseTo(16);
    expect(fieldReady(v, town, 0, 1000 + 100 * HOUR)).toBeCloseTo(8 * FILL_HOURS); // full: it stops growing
    const h = harvest(v, town, 1000 + 2 * HOUR);
    expect(h.got.timber).toBeCloseTo(16);
    expect(h.village.resources.timber).toBeCloseTo(166);
    expect(fieldReady(h.village, town, 0, 1000 + 2 * HOUR)).toBe(0);
    // A nearly full storehouse: what doesn't fit stays in the field for next time.
    const crowded = { ...v, resources: { ...v.resources, timber: 295 } };
    const h2 = harvest(crowded, town, 1000 + 2 * HOUR);
    expect(h2.village.resources.timber).toBe(300);
    expect(fieldReady(h2.village, town, 0, 1000 + 2 * HOUR)).toBeCloseTo(11);
    town[3] = "warehouse";
    town[4] = "sawmill";
    expect(capacity({ levels: { warehouse: 2 }, lots: {} }, town)).toBe(900);
    expect(rates(v, town).timber).toBeCloseTo(10);
  });

  it("keeps a stored village in shape, including one from before the four resources", () => {
    const town = empty();
    town[2] = "house";
    const v = normalizeVillage({ resources: { timber: 5 }, fields: [{ kind: "grove", level: 9 }, { kind: "nonsense" }], houses: { "2": { rooms: [{ floor: "lava", items: [{ uid: "1", item: "bed", x: 0, y: 1 }, { item: "unicorn" }] }] }, "7": { rooms: [] } } }, town);
    expect(v.resources).toEqual({ timber: 5, wool: 100, honey: 80, crystal: 30 });
    expect(v.fields[0]).toEqual({ kind: "grove", level: 3, since: 0 });
    expect(v.fields[1]).toBeNull();
    // The old house's furniture moved into a house on a lot; nothing for plot 7, where there's no house.
    expect(Object.keys(v.lots)).toEqual(["2"]);
    expect(v.lots["2"].items.filter((p) => p.item === "bed")).toHaveLength(1);
    const old = normalizeVillage({ resources: { wood: 40, stone: 120, grain: 70 }, fields: [{ kind: "farm", level: 4 }, { kind: "woodcutter", level: 2 }] }, town);
    expect(old.resources).toEqual({ timber: 40, wool: 70, honey: 80, crystal: 30 });
    expect(old.fields[0]).toEqual({ kind: "pasture", level: 3, since: 0 });
    expect(old.fields[1]).toEqual({ kind: "grove", level: 2, since: 0 });
  });
});

describe("growing the village", () => {
  it("adds land to the east, then the south, keeping every plot and field where it was", () => {
    expect(STAGES.map((x) => [x.name, x.rows, x.cols, x.plots, x.fields])).toEqual([
      ["Hamlet", 6, 6, 16, 20],
      ["Village", 6, 10, 28, 32],
      ["Town", 10, 10, 52, 48],
    ]);
    expect(STAGES.map((x) => x.box)).toEqual([
      { r0: 0, c0: 0, r1: 5, c1: 5 },
      { r0: 0, c0: 0, r1: 5, c1: 9 },
      { r0: 0, c0: 0, r1: 9, c1: 9 },
    ]);
    expect(PLOT_CELLS).toHaveLength(PLOTS);
    expect(FIELD_CELLS).toHaveLength(FIELD_PLOTS);
    // The hamlet's plots and its ring of fields are where they always were.
    PLOT_CELLS.slice(0, 16).forEach(([r, c], i) => expect((r - 1) * 4 + (c - 1)).toBe(i));
    expect(FIELD_CELLS.slice(0, 8)).toEqual([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5], [2, 5]]);
    expect(FIELD_CELLS[19]).toEqual([1, 0]);
    // Every lot of the town is a plot or a field, just once.
    expect(new Set([...PLOT_CELLS, ...FIELD_CELLS].map(([r, c]) => r * 10 + c)).size).toBe(100);
    // A field on the hamlet's east side now has the village's plots beside it, not fields.
    expect(neighbours(7).sort((a, b) => a - b)).toEqual([6, 8]);
    // A stored village keeps its stage, within what there is.
    expect(normalizeVillage({ stage: 9 }, []).stage).toBe(2);
    expect(normalizeVillage({}, []).stage).toBe(0);
    expect(newVillage().fields).toHaveLength(FIELD_PLOTS);
  });

  it("has a picture for every building and field, and every picture draws", () => {
    for (const b of BUILDINGS) expect(BUILDING_ART[b.id], b.id).toBeTruthy();
    const all = [...Object.values(BUILDING_ART), ...Object.keys(FIELDS).flatMap((k) => [1, 2, 3].map((lv) => fieldArt(k as keyof typeof FIELDS, lv))), EMPTY_FIELD, EMPTY_PLOT, ...WILD];
    for (const src of all) expect(parseModel(src).length).toBeGreaterThan(2);
    // Fields look fuller as they go up a level.
    expect(fieldArt("grove", 3).length).toBeGreaterThan(fieldArt("grove", 1).length);
  });
});

describe("playing: the rules for every move", () => {
  const play = (state: AdventureState, who: string, action: Parameters<typeof applyAction>[3]) =>
    applyAction(state, who, who === A ? B : A, action).state;
  const ready = () => {
    let s = initialState([A, B]);
    s = play(s, A, { type: "choose-hero", hero: "june" });
    s = play(s, B, { type: "choose-hero", hero: "rosa" });
    return s;
  };

  it("makes a character with set-look before anything else, and changes it any time", () => {
    let s = initialState([A, B]);
    expect(hasCharacter(s.players[A])).toBe(false);
    expect(() => play(s, A, { type: "learn-skill", skill: "quickFeet" })).toThrow(/Make your character/);
    const made = applyAction(s, A, B, { type: "set-look", look: EXAMPLES[12].look });
    expect(made.summary).toBe("{me} made their character.");
    expect(made.quiet).toBeFalsy();
    s = made.state;
    expect(hasCharacter(s.players[A])).toBe(true);
    expect(s.players[A].attributes.fast).toBe(3);
    // a changed look is quiet, and anything out of range is brought back in
    const changed = applyAction(s, A, B, { type: "set-look", look: { ...EXAMPLES[12].look, hair: "m.mohawk" } });
    expect(changed.quiet).toBe(true);
    expect(changed.state.players[A].look?.hair.startsWith("f.")).toBe(true);
    // saved and read back the same
    expect(normalizeState(JSON.parse(JSON.stringify(changed.state)), [A, B]).players[A].look).toEqual(changed.state.players[A].look);
    // an older save without looks reads as none
    expect(normalizeState({ players: { [A]: { hero: "ezra" } } }, [A, B]).players[A].look).toBeNull();
  });

  it("keeps other characters, changes them and lets them go", () => {
    let s = play(initialState([A, B]), A, { type: "set-look", look: EXAMPLES[1].look });
    const pip = { id: "pip1", name: "Pip", look: EXAMPLES[30].look };
    const kept = applyAction(s, A, B, { type: "save-character", character: pip });
    expect(kept.summary).toBe("{me} made a new character, Pip.");
    s = kept.state;
    s = play(s, A, { type: "save-character", character: { ...pip, name: "Pippa" } });
    expect(s.players[A].cast.map((c) => c.name)).toEqual(["Pippa"]);
    s = play(s, A, { type: "save-character", character: { id: "bo2", name: "Bo", look: EXAMPLES[31].look } });
    expect(s.players[A].cast.map((c) => c.name)).toEqual(["Bo", "Pippa"]);
    expect(normalizeState(JSON.parse(JSON.stringify(s)), [A, B]).players[A].cast).toEqual(s.players[A].cast);
    s = play(s, A, { type: "delete-character", id: "pip1" });
    expect(s.players[A].cast.map((c) => c.id)).toEqual(["bo2"]);
    expect(() => play(s, A, { type: "delete-character", id: "pip1" })).toThrow(RuleError);
    expect(() => play(s, A, { type: "save-character", character: { id: "no way", name: "X", look: EXAMPLES[0].look } })).toThrow(RuleError);
  });

  it("starts both heroes with their attributes", () => {
    const s = ready();
    expect(s.players[A].hero).toBe("june");
    expect(s.players[A].attributes.fast).toBe(3); // everyone starts with 3 in everything
    expect(s.players[B].attributes.inventive).toBe(3);
    expect(applyAction(initialState([A, B]), A, B, { type: "choose-hero", hero: "ezra" }).summary).toBe("{me} is Ezra.");
  });

  it("keeps a hero once the adventure has begun", () => {
    let s = ready();
    s = play(s, A, { type: "training", game: "snake", score: 3 });
    expect(() => play(s, A, { type: "choose-hero", hero: "ezra" })).toThrow(RuleError);
  });

  it("spends skill points on skills the tree allows", () => {
    let s = ready();
    s = play(s, A, { type: "learn-skill", skill: "quickFeet" });
    expect(s.players[A].skills.quickFeet).toBe(1);
    expect(s.players[A].skillPoints).toBe(0);
    expect(() => play(s, A, { type: "learn-skill", skill: "quickFeet" })).toThrow(/No skill points/);
    // Starting the branch over costs a point: one point in, none back.
    s = play(s, A, { type: "start-branch-over", branch: "swift" });
    expect(s.players[A].skills.quickFeet).toBeUndefined();
    expect(s.players[A].skillPoints).toBe(0);
    expect(() => play(s, A, { type: "start-branch-over", branch: "swift" })).toThrow(/Nothing learned/);
  });

  /** Play one part of the story to the scene for both, taking each scene's first answer. */
  const playPart = (state: AdventureState, who: string) => {
    let s = state;
    for (let i = 0; i < 20; i++) {
      const at = scene(s.story.at[who]);
      if (!at || at.who === "both") break;
      s = play(s, who, { type: "story-answer", scene: at.id, choice: choicesFor(at, who === A ? "first" : "second")[0].id });
    }
    return s;
  };

  it("plays each part alone, whenever each likes, without waiting for the other", () => {
    let s = initialState([A, B]);
    s = play(s, A, { type: "choose-hero", hero: "june" });
    expect(s.story.at).toEqual({ [A]: "camp", [B]: "dawn" });
    expect(storyStatus(s, A).yourTurn).toBe(true);
    expect(storyStatus(s, B).yourTurn).toBe(false); // no hero yet
    // A plays on before B has even chosen a hero.
    const r = applyAction(s, A, B, { type: "story-answer", scene: "camp", choice: "give" });
    s = r.state;
    expect(r.summary).toBe('{me} chose "Give Rook the biggest fish" in "Camping on the island".');
    expect(s.story.at[A]).toBe("alone");
    expect(s.story.at[B]).toBe("dawn");
    expect(s.players[A].attributes.selflessness).toBe(4);
    expect(s.players[A].xp).toBe(10);
    expect(s.story.history[0]).toMatchObject({ scene: "camp", players: [A] });
    expect(() => play(s, A, { type: "story-answer", scene: "camp", choice: "give" })).toThrow(/moved on/);
    s = play(s, B, { type: "choose-hero", hero: "rosa" });
    expect(() => play(s, B, { type: "story-answer", scene: "alone", choice: "think" })).toThrow(/moved on/);
    s = play(s, B, { type: "story-answer", scene: "dawn", choice: "watch" });
    expect(s.story.at[B]).toBe("smoke");
  });

  it("waits at a scene for both until both have answered, then changes both heroes", () => {
    let s = playPart(ready(), A);
    expect(s.story.at[A]).toBe("breakfast");
    expect(() => play(s, A, { type: "story-answer", scene: "breakfast", choice: "ask" })).toThrow(/No such answer/); // the second player's answer
    const early = applyAction(s, A, B, { type: "story-answer", scene: "breakfast", choice: "story" });
    expect(early.summary).toBe('{me} reached "Breakfast" and is waiting for you there.');
    s = early.state;
    expect(storyStatus(s, A)).toMatchObject({ answered: true, yourTurn: false });
    expect(s.story.at[A]).toBe("breakfast");
    s = playPart(s, B);
    expect(s.story.at[B]).toBe("breakfast");
    const before = structuredClone(s.players);
    s = play(s, B, { type: "story-answer", scene: "breakfast", choice: "ask" });
    expect(s.story.at).toEqual({ [A]: "rook", [B]: "rook" });
    expect(s.story.waiting).toEqual({});
    expect(s.story.history.at(-1)?.outcome).toMatch(/^You talk all breakfast/);
    // A: +1 Honesty for telling, +1 Compassion and +1 Honesty from the outcome; B: +1 Compassion for asking, and the outcome's.
    expect(s.players[A].attributes.honesty - before[A].attributes.honesty).toBe(2);
    expect(s.players[B].attributes.compassion - before[B].attributes.compassion).toBe(2);
    // XP: 7 scenes × 10, a quarter of B's 3 scenes (3 each), then 40 for Breakfast: level 2, 19 over.
    // B: 3 × 10, a quarter of A's 7 (3 each), then 40.
    expect(s.players[A]).toMatchObject({ level: 2, xp: 19 });
    expect(s.players[B].xp).toBe(30 + 21 + 40);
  });

  it("sets each hero on a road by forgiving Rook or not, and remembers what happened to Rook", () => {
    let s = ready();
    s = { ...s, story: { ...s.story, at: { [A]: "rook", [B]: "rook" } } };
    const before = structuredClone(s.players);
    s = play(s, A, { type: "story-answer", scene: "rook", choice: "forgive" });
    expect(s.players[A].road).toBeNull(); // not until both have answered
    s = play(s, B, { type: "story-answer", scene: "rook", choice: "mad" });
    expect(s.players[A].road).toBe("kind");
    expect(s.players[B].road).toBe("proud");
    expect(s.story.flags.rook).toBe("unsure");
    expect(s.story.at[A]).toBe("fog");
    // Forgiving: +2 Compassion (and Honesty +1 for both from not agreeing). Staying mad: +2 Fearless, −1 Compassion.
    expect(s.players[A].attributes.compassion - before[A].attributes.compassion).toBe(2);
    expect(s.players[B].attributes.fearless - before[B].attributes.fearless).toBe(2);
    expect(s.players[B].attributes.compassion - before[B].attributes.compassion).toBe(-1);
    expect(s.players[B].attributes.honesty - before[B].attributes.honesty).toBe(1);
  });

  it("shows each reader the whole story so far as pages, the friend's part included", () => {
    let s = ready();
    // B starts: A's part hasn't been played, so it waits as one page before B's own scene.
    expect(storyPages(s, B).map((p) => p.kind)).toEqual(["pending", "current"]);
    expect(storyPages(s, B)[0]).toMatchObject({ kind: "pending", count: 7 });
    s = play(s, A, { type: "story-answer", scene: "camp", choice: "give" });
    s = play(s, A, { type: "story-answer", scene: "alone", choice: "think" });
    const forB = storyPages(s, B);
    expect(forB.map((p) => p.key)).toEqual(["camp", "alone", "pending-explore", "dawn"]);
    expect(forB[0]).toMatchObject({ kind: "played", by: "friend" });
    // A sees their own part so far and their next scene; nothing of B's yet (it comes later in the story).
    s = play(s, B, { type: "story-answer", scene: "dawn", choice: "watch" });
    expect(storyPages(s, A).map((p) => p.key)).toEqual(["camp", "alone", "explore"]);
    // Once A reaches the meeting, B's part sits before it, in order.
    s = playPart(s, A);
    expect(storyPages(s, A).map((p) => p.key)).toEqual(["camp", "alone", "explore", "sharp", "chased", "pole", "night", "dawn", "pending-smoke", "breakfast"]);
    expect(storyPages(s, A)[7]).toMatchObject({ kind: "played", by: "friend" });
  });

  it("closes the pair-only answers until the two are strong enough together", () => {
    let s = ready();
    s = { ...s, story: { ...s.story, at: { [A]: "bridge", [B]: "bridge" } } };
    expect(() => play(s, A, { type: "story-answer", scene: "bridge", choice: "build" })).toThrow(/strong enough together/);
    s = play(s, A, { type: "story-answer", scene: "bridge", choice: "repair" });
    s = play(s, B, { type: "story-answer", scene: "bridge", choice: "repair" });
    expect(s.story.at[B]).toBe("purse");
  });

  it("trains attributes, adds XP and coins, and keeps the best score", () => {
    let s = ready();
    const coins = s.coins;
    const timber = s.village.resources.timber;
    const partnerXp = s.players[B].xp;
    const r = applyAction(s, A, B, { type: "training", game: "snake", score: 20 }, Date.now());
    s = r.state;
    expect(s.players[A].attributes.fast).toBe(4); // 3 + 120 training → one point
    expect(s.players[A].best.snake).toBe(20);
    expect(s.players[A].xp).toBe(50);
    expect(s.coins).toBe(coins + 6);
    // The partner gets a quarter of the XP, and the village half a timber a point.
    expect(s.players[B].xp).toBe(partnerXp + 13);
    expect(s.village.resources.timber).toBe(timber + 10);
    expect(r.summary).toMatch(/\{partner\} gets 13 XP too\. The village gets 🪵 10\.$/);
    s = play(s, A, { type: "training", game: "snake", score: 4 });
    expect(s.players[A].best.snake).toBe(20);
    s = play(s, A, { type: "training", game: "nback", score: 24, level: 3 });
    // The level for next time can't be past the highest one open (2-back, to start).
    expect(s.players[A].nback).toBe(2);
    expect(s.players[A].best.nback).toBe(24);
    expect(s.players[A].attributes.clever).toBe(4); // 3 + 144 training → one point
    expect(play(s, A, { type: "training", game: "nback", score: 0, level: 40 }).players[A].nback).toBe(2);
  });

  it("opens tower defense maps one by one, by winning on the highest", () => {
    let s = ready();
    expect(s.players[A].tdMaps).toBe(0);
    expect(() => play(s, A, { type: "training", game: "td", score: 10, map: 1 })).toThrow(/Win on the Meadow to open the River Crossing/);
    // A loss, or a "win" that didn't hold every wave, opens nothing.
    s = play(s, A, { type: "training", game: "td", score: 12, map: 0, won: false });
    s = play(s, A, { type: "training", game: "td", score: 12, map: 0, won: true });
    expect(s.players[A].tdMaps).toBe(0);
    const r = applyAction(s, A, B, { type: "training", game: "td", score: 22, map: 0, won: true });
    expect(r.state.players[A].tdMaps).toBe(1);
    expect(r.summary).toMatch(/The River Crossing map is open!/);
    s = r.state;
    const river = applyAction(s, A, B, { type: "training", game: "td", score: 40, map: 1, won: true });
    expect(river.summary).toMatch(/Tower Defense on the River Crossing \(score 40\)/);
    expect(river.state.players[A].tdMaps).toBe(2);
    // Winning an easier map again doesn't skip ahead.
    expect(play(river.state, A, { type: "training", game: "td", score: 22, map: 0, won: true }).players[A].tdMaps).toBe(2);
    expect(() => play(s, A, { type: "training", game: "td", score: 1, map: 15 })).toThrow(/No such map/);
  });

  it("opens Ant Hill levels by ending a season with the goal's worth of ants", () => {
    let s = ready();
    expect(s.players[A].antLevels).toBe(0);
    expect(() => play(s, A, { type: "training", game: "ants", score: 10, map: 1 })).toThrow(/Win in the Back Garden to open the Wildflower Meadow/);
    s = play(s, A, { type: "training", game: "ants", score: 20, map: 0, won: true });
    expect(s.players[A].antLevels).toBe(0);
    const r = applyAction(s, A, B, { type: "training", game: "ants", score: 45, map: 0, won: true });
    expect(r.state.players[A].antLevels).toBe(1);
    expect(r.summary).toMatch(/The Wildflower Meadow level is open!/);
    // Ant Hill and Tower Defense open separately.
    expect(r.state.players[A].tdMaps).toBe(0);
    expect(() => play(s, A, { type: "training", game: "ants", score: 1, map: 7 })).toThrow(/No such level/);
  });

  it("opens Dual N-Back levels one at a time, by passing the highest open one", () => {
    let s = ready();
    // Everyone starts at 2-back (1-back is open too).
    expect(s.players[A]).toMatchObject({ nback: 2, nbackOpen: 2 });
    expect(() => play(s, A, { type: "training", game: "nback", score: 10, level: 3, map: 3, right: 90 })).toThrow(/Pass 2-back to open 3-back/);
    s = play(s, A, { type: "training", game: "nback", score: 6, level: 1, map: 1, right: 100 });
    expect(s.players[A].nbackOpen).toBe(2);
    // Under the pass mark: nothing opens.
    s = play(s, A, { type: "training", game: "nback", score: 6, level: 2, map: 2, right: 79 });
    expect(s.players[A].nbackOpen).toBe(2);
    const r = applyAction(s, A, B, { type: "training", game: "nback", score: 20, level: 3, map: 2, right: 80 });
    expect(r.state.players[A]).toMatchObject({ nbackOpen: 3, nback: 3 });
    expect(r.summary).toMatch(/Dual N-Back at 2-back \(score 20\)/);
    expect(r.summary).toMatch(/Passed 2-back with 80%: 3-back is open!/);
    s = r.state;
    // Passing an easier level again doesn't skip ahead.
    s = play(s, A, { type: "training", game: "nback", score: 12, level: 3, map: 2, right: 100 });
    expect(s.players[A].nbackOpen).toBe(3);
    expect(() => play(s, A, { type: "training", game: "nback", score: 1, map: 10, right: 100 })).toThrow(/No such level/);
    // A stored hero still at 1 is brought up to 2.
    expect(normalizeState({ players: { [A]: { hero: "ezra", nback: 1, nbackOpen: 1 } } }, [A, B]).players[A]).toMatchObject({ nback: 1, nbackOpen: 2 });
  });

  it("opens Flock & Fangs levels by keeping the flock free, and free play opens nothing", () => {
    let s = ready();
    expect(s.players[A].flockLevels).toBe(0);
    expect(() => play(s, A, { type: "training", game: "flock", score: 10, map: 1 })).toThrow(/Win in the Meadow to open the Pine Wood/);
    // Free play (no level) and a lost level open nothing.
    s = play(s, A, { type: "training", game: "flock", score: 30 });
    s = play(s, A, { type: "training", game: "flock", score: 12, map: 0, won: false });
    expect(s.players[A].flockLevels).toBe(0);
    const r = applyAction(s, A, B, { type: "training", game: "flock", score: 12, map: 0, won: true });
    expect(r.state.players[A].flockLevels).toBe(1);
    expect(r.summary).toMatch(/The Pine Wood level is open!/);
    expect(r.state.players[A].antLevels).toBe(0);
    expect(() => play(s, A, { type: "training", game: "flock", score: 1, map: 40 })).toThrow(/No such level/);
  });

  it("rewards the arena, and stunning or helping your partner changes both heroes", () => {
    let s = ready();
    const nobleBefore = s.players[A].attributes.noble;
    const r = applyAction(s, A, B, { type: "arena", captures: 10, place: 1, stunnedPartner: 2, helpedPartner: 3 });
    s = r.state;
    expect(s.players[A].attributes.ambition).toBe(4); // +1 for winning
    expect(s.players[A].attributes.noble).toBe(nobleBefore - 1);
    expect(s.players[B].training.resilient).toBe(50);
    // 15 for being helped, and a quarter of A's 110.
    expect(s.players[B].xp).toBe(15 + 28);
    expect(s.players[A].best.arena).toBe(10);
    expect(r.summary).toMatch(/caught 10 critters in the arena, finishing 1st/);
    expect(r.summary).toMatch(/\{partner\} gets 28 XP too\. The village gets 🧶 5 · 🍯 3\.$/);
  });

  it("opens the Jungle to a hero who wins in the Stone Ring, and pays more there", () => {
    let s = ready();
    expect(() => play(s, A, { type: "arena", captures: 5, place: 1, stunnedPartner: 0, helpedPartner: 0, arena: "jungle" })).toThrow(/Win a match in the Stone Ring/);
    const lost = applyAction(s, A, B, { type: "arena", captures: 5, place: 2, stunnedPartner: 0, helpedPartner: 0 });
    expect(lost.state.players[A].jungle).toBe(false);
    const won = applyAction(s, A, B, { type: "arena", captures: 8, place: 1, stunnedPartner: 0, helpedPartner: 0 });
    expect(won.summary).toMatch(/the Jungle arena is open/);
    s = won.state;
    expect(s.players[A].jungle).toBe(true);
    expect(s.players[B].jungle).toBe(false);
    const xp = s.players[A].xp + s.players[A].level * 1000;
    const j = applyAction(s, A, B, { type: "arena", captures: 10, place: 25, stunnedPartner: 0, helpedPartner: 0, arena: "jungle" });
    expect(j.summary).toMatch(/caught 10 critters in the Jungle, finishing 25th/);
    expect(j.state.players[A].best.jungle).toBe(10);
    expect(j.state.players[A].xp + j.state.players[A].level * 1000).toBeGreaterThan(xp);
    expect(j.summary).toMatch(/The village gets 🪵 5 · 🧶 5 · 🍯 5 · 💎 1\.$/);
    // Winning each arena opens the next.
    expect(() => play(j.state, A, { type: "arena", captures: 5, place: 1, stunnedPartner: 0, helpedPartner: 0, arena: "caves" })).toThrow(/Win a match in the Jungle to open the Frozen Caves/);
    const jw = applyAction(j.state, A, B, { type: "arena", captures: 12, place: 1, stunnedPartner: 0, helpedPartner: 0, arena: "jungle" });
    expect(jw.summary).toMatch(/the Frozen Caves arena is open/);
    expect(jw.state.players[A].arenas).toBe(2);
    const caves = applyAction(jw.state, A, B, { type: "arena", captures: 9, place: 1, stunnedPartner: 0, helpedPartner: 0, arena: "caves" });
    expect(caves.summary).toMatch(/in the Frozen Caves.*the Volcano arena is open/);
    expect(caves.state.players[A].best.caves).toBe(9);
  });

  it("builds in the village with shared coins, each building once, changing both heroes", () => {
    let s = ready();
    s = { ...s, coins: 100 };
    s = play(s, B, { type: "build", building: "shrine", plot: 3 });
    expect(s.town[3]).toBe("shrine");
    expect(s.coins).toBe(50);
    expect(s.players[A].attributes.honesty).toBe(4); // 3 + 1 (built by the partner)
    expect(() => play(s, A, { type: "build", building: "shrine", plot: 4 })).toThrow(/already has/);
    expect(() => play(s, A, { type: "build", building: "well", plot: 3 })).toThrow(/isn't free/);
    expect(() => play(s, A, { type: "build", building: "market", plot: 4 })).toThrow(/Not enough for a Market .*short of \$100k/);
  });

  it("makes and raises fields, harvests, builds with resources and coins, and raises the storehouse", () => {
    let s = ready();
    const T = Date.now();
    s = applyAction(s, A, B, { type: "field", plot: 1, kind: "pasture" }, T).state;
    expect(s.village.fields[1]).toEqual({ kind: "pasture", level: 1, since: T });
    expect(s.village.resources).toMatchObject({ timber: 135, honey: 75 });
    expect(() => applyAction(s, A, B, { type: "harvest" }, T)).toThrow(/Nothing's ready/);
    const later = T + 3 * 3_600_000;
    const h = applyAction(s, B, A, { type: "harvest" }, later);
    expect(h.summary).toMatch(/^\{me\} brought in the harvest: 🪵 24/);
    s = h.state;
    s = applyAction(s, A, B, { type: "field", plot: 1 }, later).state;
    expect(s.village.fields[1]!.level).toBe(2);
    expect(() => applyAction(s, A, B, { type: "field", plot: 11 }, later)).toThrow(/doesn't get bigger/); // the meadow
    expect(() => applyAction(s, A, B, { type: "field", plot: 2 }, later)).toThrow(/Choose what to make/);
    s = applyAction({ ...s, village: { ...s.village, resources: { timber: 300, wool: 300, honey: 300, crystal: 100 } } }, A, B, { type: "build", building: "warehouse", plot: 0 }, later).state;
    const up = applyAction(s, A, B, { type: "upgrade", building: "warehouse" }, later);
    expect(up.state.village.levels.warehouse).toBe(2);
    expect(up.summary).toBe("{me} raised the Storehouse to level 2.");
  });

  it("builds up to four houses, each on its own lot", () => {
    let s = ready();
    s = { ...s, coins: 500, village: { ...s.village, resources: { timber: 1000, wool: 1000, honey: 1000, crystal: 1000 } } };
    for (const plot of [5, 6, 7, 8]) s = play(s, A, { type: "build", building: "house", plot });
    expect(() => play(s, A, { type: "build", building: "house", plot: 9 })).toThrow(/room for 4 houses/);
    // Lots are only stored once changed.
    expect(s.village.lots).toEqual({});
  });

  it("grows the hamlet into a village and then a town, opening plots, fields and new buildings", () => {
    let s = ready();
    s = { ...s, coins: 5000, village: { ...s.village, resources: { timber: 5000, wool: 5000, honey: 5000, crystal: 5000 } } };
    expect(() => play(s, A, { type: "expand" })).toThrow(/Build 12 more buildings first \(0 of 12\)/);
    expect(() => play(s, A, { type: "build", building: "bakery", plot: 0 })).toThrow(/grow into a village first/);
    expect(() => play(s, A, { type: "build", building: "house", plot: 16 })).toThrow(/isn't free/);
    expect(() => play(s, A, { type: "field", plot: 20, kind: "grove" })).toThrow(/No such field/);
    const hamlet = ["house", "house", "house", "house", "warehouse", "sawmill", "weaver", "apiary", "gemcutter", "cottage", "well", "garden"] as const;
    hamlet.forEach((building, plot) => (s = play(s, A, { type: "build", building, plot })));
    expect(() => play(s, A, { type: "build", building: "house", plot: 12 })).toThrow(/hamlet has room for 4 houses/);
    const coins = s.coins;
    const r = applyAction(s, A, B, { type: "expand" });
    expect(r.summary).toBe("{me} grew the hamlet into a village: 12 new plots and 12 new fields, and new buildings to build.");
    s = r.state;
    expect(s.village.stage).toBe(1);
    expect(s.coins).toBe(coins - 150);
    // New plots and fields, new kinds of building, and room for more of some.
    s = play(s, A, { type: "build", building: "bakery", plot: 16 });
    s = play(s, A, { type: "build", building: "house", plot: 17 });
    s = play(s, A, { type: "build", building: "sawmill", plot: 18 });
    s = play(s, A, { type: "field", plot: 20, kind: "grove" });
    expect(s.village.fields[20]).toMatchObject({ kind: "grove", level: 1 });
    expect(() => play(s, A, { type: "build", building: "castle", plot: 19 })).toThrow(/grow into a town first/);
    expect(() => play(s, A, { type: "expand" })).toThrow(/Build 9 more buildings first \(15 of 24\)/);
    const village = ["library", "yard", "forge", "tower", "shrine", "market", "school", "stables", "park"] as const;
    village.forEach((building, i) => (s = play(s, A, { type: "build", building, plot: 19 + i })));
    s = play(s, B, { type: "expand" });
    expect(s.village.stage).toBe(2);
    s = play(s, A, { type: "build", building: "castle", plot: 51 });
    expect(s.town[51]).toBe("castle");
    expect(() => play(s, A, { type: "expand" })).toThrow(/as big as it gets/);
  });

  it("fills in anything missing from a stored state", () => {
    const s = normalizeState({ coins: 7, players: { [A]: { hero: "ezra", level: 3 } } }, [A, B]);
    expect(s.coins).toBe(7);
    expect(s.players[A]).toMatchObject({ hero: "ezra", level: 3, skillPoints: 1 });
    expect(s.players[B].hero).toBeNull();
    expect(s.town).toHaveLength(PLOTS);
    expect(s.story).toMatchObject({ first: A, at: { [A]: "camp", [B]: "dawn" } });
    expect(s.players[A]).toMatchObject({ road: null, nback: 2, nbackOpen: 2, workouts: {} });
    // Heroes from before the N-Back levels keep the level they'd reached.
    const before = normalizeState({ players: { [A]: { hero: "ezra", nback: 4 } } }, [A, B]);
    expect(before.players[A]).toMatchObject({ nback: 4, nbackOpen: 4 });
    // A story from before the two parts starts afresh.
    const old = normalizeState({ story: { scene: "bridge", answers: { [A]: "jump" }, history: [] } }, [A, B]);
    expect(old.story.at).toEqual({ [A]: "camp", [B]: "dawn" });
    expect(ordinal(1)).toBe("1st");
    expect(ordinal(12)).toBe("12th");
    expect(ordinal(23)).toBe("23rd");
  });
});

describe("the arena", () => {
  const me = { name: "Alex", look: EXAMPLES[0].look, attributes: heroAttributes(), skills: { quickFeet: 1, shout: 1 } };
  const partner = { name: "Mika", look: EXAMPLES[8].look, attributes: heroAttributes(), skills: { keenEye: 1 } };

  it("starts twenty on their platforms, you and your partner side by side", () => {
    const arena = createArena({ you: me, partner, seed: 7, level: 1 });
    expect(arena.runners).toHaveLength(RUNNERS);
    expect(arena.runners[0].you).toBe(true);
    expect(arena.runners[1].partner).toBe(true);
    for (const r of arena.runners) expect(Math.hypot(r.x, r.y)).toBeLessThan(ARENA_RADIUS);
    expect(arena.t).toBeLessThan(0);
  });

  it("plays out the same way for the same seed, and ends after a minute", () => {
    const run = () => {
      const arena = createArena({ you: me, partner, seed: 42, level: 3 });
      const random = randomFrom(1);
      while (!arena.over) step(arena, 1 / 20, { dir: { x: random() - 0.5, y: random() - 0.5 } });
      return results(arena);
    };
    const first = run();
    const second = run();
    expect(first).toEqual(second);
    expect(first.standings).toHaveLength(RUNNERS);
    expect(first.standings.reduce((sum, s) => sum + s.captures, 0)).toBeGreaterThan(20);
    expect(first.place).toBeGreaterThanOrEqual(1);
  });

  it("uses a skill only when ready, and a shout stuns rivals right next to you", () => {
    const arena = createArena({ you: me, partner, seed: 3, level: 1 });
    while (arena.t < 0.1) step(arena, 0.05);
    const you = arena.runners[0];
    const rival = arena.runners[5];
    rival.x = you.x + 10;
    rival.y = you.y;
    expect(triggerSkill(arena, you, "shout")).toBe(true);
    expect(rival.stunnedUntil).toBeGreaterThan(arena.t);
    expect(triggerSkill(arena, you, "shout")).toBe(false); // not ready again yet
    expect(triggerSkill(arena, you, "dash")).toBe(false); // not learned
  });

  const started = (skills: Record<string, number>, partnerSkills: Record<string, number> = { keenEye: 1 }, kind: "stone" | "jungle" = "stone") => {
    const arena = createArena({ you: { ...me, skills }, partner: { ...partner, skills: partnerSkills }, seed: 3, level: 1, kind });
    while (arena.t < 0.1) step(arena, 0.05);
    arena.critters = [];
    arena.spawnAt = 99;
    // You near the middle (critters keep away from the platforms), your partner off to one side.
    Object.assign(arena.runners[0], { x: 0, y: 40, aim: null });
    Object.assign(arena.runners[1], { x: 0, y: -70, aim: null, thinkAt: 99 });
    // Rivals stay on their platforms unless a test moves them.
    for (const r of arena.runners.slice(2)) Object.assign(r, { aim: null, thinkAt: 99 });
    return arena;
  };
  const critterAt = (arena: Arena, x: number, y: number, kind: keyof typeof CRITTERS = "blob") => {
    const c = { id: arena.nextCritterId++, kind, x, y, vx: 0, vy: 0, turnAt: 99, lureTo: null, lurePoint: null, lureUntil: 0, frozenUntil: 0, caughtBy: null, look: 0 };
    arena.critters.push(c);
    return c;
  };

  it("digs pits that catch critters for you, and baited cages that draw them in", () => {
    const arena = started({ pitfall: 1, cage: 1, trappersLuck: 3 });
    const you = arena.runners[0];
    expect(triggerSkill(arena, you, "pitfall")).toBe(true);
    expect(arena.pits[0]).toMatchObject({ left: 4, bait: false });
    you.x += 80; // walk away; a critter wanders into the pit
    const c = critterAt(arena, arena.pits[0].x + 3, arena.pits[0].y);
    step(arena, 0.05);
    expect(c.caughtBy).toBe(you.id);
    expect(you.captures).toBe(1);
    expect(arena.pits[0].left).toBe(3);
    // The cage draws critters from around it.
    expect(triggerSkill(arena, you, "cage")).toBe(true);
    const cage = arena.pits.find((p) => p.bait)!;
    const far = critterAt(arena, cage.x + 60, cage.y);
    you.y -= 70;
    for (let i = 0; i < 40 && far.caughtBy === null; i++) step(arena, 0.05);
    expect(far.caughtBy).toBe(you.id);
  });

  it("pounces, leaves an afterimage that catches, and pushes rivals with a whirlwind", () => {
    const arena = started({ pounce: 1, afterimage: 1, whirlwind: 1 });
    const you = arena.runners[0];
    expect(triggerSkill(arena, you, "pounce")).toBe(false); // nothing near: not used, not waiting
    const c = critterAt(arena, you.x + 60, you.y - 20);
    expect(triggerSkill(arena, you, "pounce")).toBe(true);
    expect(c.caughtBy).toBe(you.id);
    expect(triggerSkill(arena, you, "afterimage")).toBe(true);
    const ghostAt = { x: you.x, y: you.y };
    you.x -= 90;
    const d = critterAt(arena, ghostAt.x + 5, ghostAt.y);
    step(arena, 0.05);
    expect(d.caughtBy).toBe(you.id);
    const rival = arena.runners[6];
    rival.x = you.x + 20;
    rival.y = you.y;
    triggerSkill(arena, you, "whirlwind");
    expect(Math.hypot(rival.x - you.x, rival.y - you.y)).toBeGreaterThan(40);
  });

  it("pickpockets a catch with a stun, and a guardian stuns back whoever stuns its partner", () => {
    const arena = started({ shout: 1, pickpocket: 1 }, { guardian: 1 });
    const [you, mika] = arena.runners;
    const rival = arena.runners[7];
    rival.captures = 3;
    rival.x = you.x + 10;
    rival.y = you.y;
    triggerSkill(arena, you, "shout");
    expect(rival.captures).toBe(2);
    expect(you.captures).toBe(1);
    // A rival stuns you; Mika the guardian stuns it right back.
    const bully = arena.runners[8];
    bully.skills = { shout: 1 };
    bully.x = you.x + 5;
    bully.y = you.y + 30;
    you.y += 30;
    arena.t += 5;
    expect(triggerSkill(arena, bully, "shout")).toBe(true);
    expect(you.stunnedUntil).toBeGreaterThan(arena.t);
    expect(bully.stunnedUntil).toBeGreaterThan(arena.t);
    expect(mika.id).toBe(1);
  });

  it("lets a player choose up to seven skills for the arena, kept through a save and trimmed when a branch starts over", () => {
    let s = initialState([A, B]);
    s = applyAction(s, A, B, { type: "choose-hero", hero: "june" }).state;
    s = { ...s, players: { ...s.players, [A]: { ...s.players[A], skills: { quickFeet: 3, dash: 2, blink: 1, keenEye: 1, lure: 1, pitfall: 1, cage: 1, web: 1, kindred: 1, rally: 1, tether: 1 } } } };
    const r = applyAction(s, A, B, { type: "loadout", skills: ["dash", "lure", "rally"] });
    expect(r.quiet).toBe(true);
    s = r.state;
    expect(s.players[A].loadout).toEqual(["dash", "lure", "rally"]);
    expect(() => applyAction(s, A, B, { type: "loadout", skills: ["dash", "blink", "lure", "pitfall", "cage", "web", "rally", "tether"] })).toThrow(/up to 7/);
    expect(() => applyAction(s, A, B, { type: "loadout", skills: ["quickFeet"] })).toThrow(/Only active skills/);
    expect(normalizeState(JSON.parse(JSON.stringify(s)), [A, B]).players[A].loadout).toEqual(["dash", "lure", "rally"]);
    s = applyAction(s, A, B, { type: "start-branch-over", branch: "cunning" }).state;
    expect(s.players[A].loadout).toEqual(["dash", "rally"]);
  });

  it("blocks a stun with Shield (which then recharges), and swaps places with Tether", () => {
    const arena = started({ shield: 4, tether: 1 });
    const [you, mika] = arena.runners;
    const rival = arena.runners[9];
    rival.skills = { shout: 1 };
    rival.x = you.x + 8;
    rival.y = you.y;
    triggerSkill(arena, rival, "shout");
    expect(you.stunnedUntil).toBeLessThan(arena.t); // blocked
    expect(you.guardReadyAt).toBeCloseTo(arena.t + 12); // 16 seconds, 4 sooner for 4 points
    rival.readyAt = {};
    triggerSkill(arena, rival, "shout");
    expect(you.stunnedUntil).toBeGreaterThan(arena.t); // the shield is recharging
    you.stunnedUntil = -Infinity;
    const before = { you: [you.x, you.y], mika: [mika.x, mika.y] };
    triggerSkill(arena, you, "tether");
    expect([you.x, you.y]).toEqual(before.mika);
    expect([mika.x, mika.y]).toEqual(before.you);
    // Passive skills are never used like buttons.
    expect(triggerSkill(arena, you, "shield")).toBe(false);
  });

  it("makes catches count twice with Double Team, and slows everyone else with Time Slip", () => {
    const arena = started({ doubleTeam: 1, timeSlip: 1 });
    const [you, mika] = arena.runners;
    triggerSkill(arena, you, "doubleTeam");
    critterAt(arena, you.x + 2, you.y);
    step(arena, 0.05);
    expect(you.captures).toBe(1);
    expect(mika.captures).toBe(1);
    const rival = arena.runners[4];
    const normal = speedOfRunner(rival, arena);
    triggerSkill(arena, you, "timeSlip");
    expect(speedOfRunner(rival, arena)).toBeCloseTo(normal / 2);
    expect(speedOfRunner(mika, arena)).toBeGreaterThan(0);
  });

  it("opens a jungle: twenty-five heroes, half as wide again, with trees, mud, a stream, tall grass and creatures worth more", () => {
    const arena = createArena({ you: me, partner, seed: 11, level: 2, kind: "jungle" });
    expect(arena.runners).toHaveLength(25);
    expect(arena.radius).toBe(ARENA_RADIUS * 1.5);
    const kinds = new Set(arena.obstacles.map((o) => o.kind));
    for (const k of ["tree", "rock", "mud", "stream", "grass"]) expect(kinds.has(k as never), k).toBe(true);
    // Nobody starts inside a tree or boulder, and nobody can walk into one.
    for (const o of arena.obstacles.filter((x) => x.kind === "tree" || x.kind === "rock")) {
      for (const r of arena.runners) expect(Math.hypot(r.x - o.x, r.y - o.y)).toBeGreaterThan(o.r);
    }
    const random = randomFrom(2);
    while (!arena.over) step(arena, 1 / 20, { dir: { x: random() - 0.5, y: random() - 0.5 } });
    const seen = new Set(arena.critters.map((c) => c.kind));
    expect(seen.has("blob")).toBe(false);
    expect([...seen].filter((k) => CRITTERS[k].worth >= 2).length).toBeGreaterThanOrEqual(1);
    const r = results(arena);
    expect(r.kind).toBe("jungle");
    expect(r.standings).toHaveLength(25);
    // Tall grass hides what's in it.
    const grass = arena.obstacles.find((o) => o.kind === "grass")!;
    expect(inGrass(arena, grass)).toBe(true);
    expect(ARENAS.jungle.runners - ARENAS.stone.runners).toBe(5);
  });

  it("has a ladder of five arenas, each bigger, busier and stranger than the last", () => {
    expect(ARENA_LADDER).toEqual(["stone", "jungle", "caves", "volcano", "sky"]);
    for (let i = 1; i < ARENA_LADDER.length; i++) {
      const [a, b] = [ARENAS[ARENA_LADDER[i - 1]], ARENAS[ARENA_LADDER[i]]];
      expect(b.runners).toBe(a.runners + 5);
      expect(b.radius).toBeGreaterThan(a.radius);
      expect(b.rivalLevels).toBeGreaterThan(a.rivalLevels);
      expect(b.mix.reduce((n, [, w]) => n + w, 0)).toBe(100);
    }
    for (const kind of ["caves", "volcano", "sky"] as const) {
      const arena = createArena({ you: me, partner, seed: 21, level: 5, kind });
      expect(arena.runners).toHaveLength(ARENAS[kind].runners);
      const random = randomFrom(9);
      while (!arena.over) step(arena, 1 / 20, { dir: { x: random() - 0.5, y: random() - 0.5 } });
      const r = results(arena);
      expect(r.standings.reduce((n, x) => n + x.captures, 0), kind).toBeGreaterThan(20);
      expect(new Set(arena.critters.map((c) => c.kind)).size, kind).toBeGreaterThanOrEqual(2);
    }
  });

  it("slides you on ice, burns you in lava, blasts you with geysers and drops you through gaps", () => {
    const ice = createArena({ you: me, partner, seed: 2, level: 1, kind: "caves" });
    while (ice.t < 0.1) step(ice, 0.05);
    const you = ice.runners[0];
    const patch = ice.obstacles.find((o) => o.kind === "ice")!;
    Object.assign(you, { x: patch.x, y: patch.y, vx: 0, vy: 0 });
    step(ice, 0.05, { dir: { x: 1, y: 0 } });
    const after = { x: you.x, vx: you.vx };
    expect(after.vx).toBeGreaterThan(0);
    expect(after.vx).toBeLessThan(speedOfRunner(you, ice)); // building up speed, not at full speed at once
    step(ice, 0.05, {}); // let go: still sliding
    expect(you.x).toBeGreaterThan(after.x);

    const lava = createArena({ you: me, partner, seed: 3, level: 1, kind: "volcano" });
    while (lava.t < 0.1) step(lava, 0.05);
    const pool = lava.obstacles.find((o) => o.kind === "lava")!;
    Object.assign(lava.runners[0], { x: pool.x, y: pool.y });
    step(lava, 0.05);
    expect(lava.runners[0].stunnedUntil).toBeGreaterThan(lava.t);
    expect(Math.hypot(lava.runners[0].x - pool.x, lava.runners[0].y - pool.y)).toBeGreaterThan(pool.r);

    const sky = createArena({ you: me, partner, seed: 4, level: 1, kind: "sky" });
    while (sky.t < 0.1) step(sky, 0.05);
    const gap = sky.obstacles.find((o) => o.kind === "gap")!;
    Object.assign(sky.runners[0], { x: gap.x, y: gap.y });
    step(sky, 0.05);
    expect([sky.runners[0].x, sky.runners[0].y]).toEqual([sky.runners[0].homeX, sky.runners[0].homeY]);
    expect(sky.runners[0].stunnedUntil).toBeGreaterThan(sky.t);
  });

  it("counts it when you stun your own partner", () => {
    const arena = createArena({ you: me, partner, seed: 3, level: 1 });
    while (arena.t < 0.1) step(arena, 0.05);
    const [you, mika] = arena.runners;
    mika.x = you.x + 5;
    mika.y = you.y;
    triggerSkill(arena, you, "shout");
    expect(arena.stunnedPartner).toBe(1);
    expect(MATCH_SECONDS).toBe(60);
  });
});

describe("training games", () => {
  it("Snake: eats and grows, can't double back, crashes into walls", () => {
    let snake = createSnake(1);
    snake = { ...snake, food: { x: snake.body[0].x + 1, y: snake.body[0].y } };
    snake = advance(snake);
    expect(snake.score).toBe(1);
    expect(snake.body).toHaveLength(4);
    expect(turn(snake, "left").queue).toEqual([]); // straight back: ignored
    snake = turn(snake, "up");
    snake = advance(snake);
    expect(snake.dir).toBe("up");
    for (let i = 0; i < SNAKE_SIZE && !snake.over; i++) snake = advance(snake);
    expect(snake.over).toBe(true);
  });

  it("Dual N-Back: six matches of each kind, scored by what you catch, the level following how you do", () => {
    const game = createNBack(7, 2);
    expect(game.turns).toHaveLength(22);
    for (const kind of ["position", "letter"] as const) {
      expect(game.turns.filter((t) => t.match[kind])).toHaveLength(NBACK_MATCHES);
      game.turns.forEach((t, i) => {
        const back = game.turns[i - 2];
        const same = back ? (kind === "position" ? t.position === back.position : t.letter === back.letter) : false;
        expect(same, `turn ${i} ${kind}`).toBe(t.match[kind]);
      });
    }
    // Press every match, and nothing else.
    let perfect = game;
    for (let i = 0; i < game.turns.length; i++) {
      perfect = nextTurn(perfect);
      if (perfect.turns[i].match.position) perfect = press(press(perfect, "position"), "position");
      if (perfect.turns[i].match.letter) perfect = press(perfect, "letter");
    }
    perfect = nextTurn(perfect);
    expect(perfect.over).toBe(true);
    expect(nbackResult(perfect)).toMatchObject({ percent: 100, score: 24, next: 3, wrong: 0, passed: true });
    // Press nothing: down a level (but never below 1).
    let idle = game;
    for (let i = 0; i <= game.turns.length; i++) idle = nextTurn(idle);
    expect(nbackResult(idle)).toMatchObject({ percent: 0, score: 0, next: 1, misses: 12, passed: false });
    expect(nbackResult({ ...idle, n: 1 }).next).toBe(1);
    // Letters are said as words, never "capital C".
    for (const letter of NBACK_LETTERS) expect(spokenLetter(letter)).toMatch(/^[a-z]+$/);
    expect(spokenLetter("C")).toBe("see");
    // Wrong presses count against you.
    let wild = nextTurn(game);
    wild = press(wild, "position");
    expect(nbackResult(wild).wrong).toBe(1);
  });
});

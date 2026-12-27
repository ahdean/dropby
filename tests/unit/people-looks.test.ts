/**
 * The people: every choice of every part, drawn (src/lib/adventure/looks, src/components/adventure/people).
 */
import { describe, expect, it } from "vitest";
import { M } from "@/components/adventure/people/body";
import { lookRaster } from "@/components/adventure/hero-art";
import { VIEWS, personMaterials, personRamps } from "@/components/adventure/people-art";
import { BOTTOMS, EXAMPLES, EYES, GLASSES, GRAN_LOOK, HAIRS, LOOK_PARTS, choiceOf, LOOK_PART_IDS, NAMES, ROOK_LOOK, TOPS, choicesFor as lookChoices, lookKey, variations, lookOfIds, normalizeLook, randomLook, randomName, withBody, type Look, type LookPart } from "@/lib/adventure/looks";
import { makeRig } from "@/components/adventure/people/rig";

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
      // every example wears only what's made for its body, and a woman's example name is a woman's
      for (const part of LOOK_PART_IDS) expect(lookChoices(part, look.body as "f" | "m").some((c) => c.id === look[part]), `${name} ${part}`).toBe(true);
    }
  }, 60_000);

  it("has about five times the choices it had, kept apart for women and men", () => {
    expect(HAIRS).toHaveLength(136);
    expect(TOPS).toHaveLength(227);
    expect(BOTTOMS).toHaveLength(94);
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
    const gone = { f: { top: { "f.twotone": "f.shirt", "f.layered": "f.sweater", "f.muscle": "f.tank", "f.funnelcoat": "f.trench" }, bottom: { "f.wrapped": "f.dropcrotch", "f.bubble": "f.skirt" } }, m: { top: { "m.twotone": "m.shirt", "m.denimshirt": "m.shirt" }, bottom: { "m.wrapped": "m.linen" } } } as const;
    for (const body of ["f", "m"] as const) for (const part of ["top", "bottom"] as const) for (const [old, now] of Object.entries(gone[body][part])) {
      expect(normalizeLook({ ...lookOfIds(body, {}), [part]: old })[part], old).toBe(now);
      expect(lookChoices(part, body).some((c) => c.id === old), old).toBe(false);
      expect(lookChoices(part, body).some((c) => c.id === now), now).toBe(true);
    }
    for (const [part, name] of [["legs", /^(very )?(long|slender)$|^very thick$/i], ["mouth", /(red|berry|pink) lips/i], ["top", /oversized sweatshirt|two-?tone shirt|denim shirt|sleeveless sweatshirt|funnel|over a long shirt/i], ["bottom", /wrapped|bubble/i]] as const)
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
});

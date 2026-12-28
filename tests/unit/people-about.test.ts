/**
 * People about: how they move (motions.ts), what they can do with the things
 * in a house (acts.ts), going about in it with the keys and by themselves
 * (live.ts), and the village's streets (stroll.ts).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { busyLook } from "@/components/adventure/lot/busy";
import { personMotion, personRamps, personRaster } from "@/components/adventure/people-art";
import { M } from "@/components/adventure/people/body";
import { makeRig } from "@/components/adventure/people/rig";
import { ACTS, SEATS, actsOf, placesFor } from "@/lib/adventure/acts";
import { ITEM, LOT_H, LOT_W, blockedTiles, defaultLot, openLot, tileId, type Grid, type ItemId, type PlacedItem } from "@/lib/adventure/home";
import { around, begin, choicesFor, getOff, inUse, looksAt, makeWorld, motionOf, newActor, settle, spotOf, spotsFor, tick, walkTo, whereIs, type Actor, type World } from "@/lib/adventure/live";
import { BODY_TURNS, EXAMPLES, choiceOf, choicesFor as lookChoices, lookOfIds, normalizeLook, randomLook, withBuild, type Look } from "@/lib/adventure/looks";
import { MOTION, MOTION_IDS, MOVES, STILLS, drawnFacing, facingOf, headFor, stanceOf, stillStance, type StillId } from "@/lib/adventure/motions";
import { looseHair } from "@/lib/adventure/sway";
import { GAP, PITCH_X, PITCH_Y, corners, doorAt, doorNear, friendNear, greet, newStroller, onStreet, sendTo, settleStreets, stroll, wayTo, type Streets } from "@/lib/adventure/stroll";

/** The same "random" numbers every time. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const things: [ItemId, number, number, 0 | 1 | 2 | 3][] = [
  ["tv", 8, 11, 3], ["sofa", 12, 11, 1], ["coffeeTable", 10, 11, 1], ["bookshelf", 12, 10, 0], ["arcade", 14, 10, 0], ["readingChair", 8, 14, 2],
  ["stove", 16, 10, 0], ["counter", 17, 10, 0], ["sink", 18, 10, 0], ["fridge", 21, 10, 0], ["table", 18, 12, 0], ["chair", 17, 13, 3], ["chair", 20, 12, 1],
  ["shower", 14, 5, 0], ["toilet", 15, 5, 0], ["basin", 16, 5, 0], ["bath", 16, 8, 0], ["bed", 10, 5, 0], ["wardrobe", 12, 5, 0],
  ["desk", 18, 5, 0], ["officeChair", 18, 6, 2], ["treadmill", 21, 6, 2], ["dumbbells", 20, 8, 0], ["swing", 3, 8, 0], ["picnicTable", 3, 16, 0], ["trampoline", 24, 8, 0],
];
/** The starting house with furniture in it. */
function furnished(): Grid {
  const g = openLot(defaultLot("house"));
  const items: PlacedItem[] = things.map(([item, x, y, r], i) => ({ uid: `t${i}`, item, lv: 1, x, y, r }) as PlacedItem);
  return { ...g, items: [...g.items, ...items] };
}
const find = (w: World, item: ItemId) => w.grid.items.find((p) => p.item === item)!;
const pushFor = (w: World, a: Actor, x: number, y: number, secs: number, run = false) => {
  for (let t = 0; t < secs; t += 1 / 60) tick(w, [a], 1 / 60, { x, y, run });
};
const passTime = (w: World, list: Actor[], secs: number, random = dice(5)) => {
  for (let t = 0; t < secs; t += 1 / 30) tick(w, list, 1 / 30, null, random);
};

describe("motions", () => {
  it("has a stance for every frame of every motion, every way they face", () => {
    for (const id of MOTION_IDS) {
      const m = MOTION[id];
      expect(m.frames, id).toBeGreaterThan(0);
      expect(m.secs, id).toBeGreaterThan(0);
      for (let f = 0; f < m.frames; f++)
        for (const facing of [0, 1, 2, 3, 4] as const) {
          const s = stanceOf(id, f, facing);
          const bones = [...s.arms, ...s.legs].flatMap((l) => [...l.a, ...l.b]);
          expect([...bones, s.body, s.twist, s.headYaw, s.lean, s.drop].every(Number.isFinite), `${id} ${f} ${facing}`).toBe(true);
          // (a dance turns them further round)
          if (!m.at(f / m.frames).turn) expect(s.back, `${id} ${f} ${facing}`).toBe(facing > 2);
          expect(s.back, `${id} ${f} ${facing}`).toBe(Math.abs(s.body) > 100);
        }
    }
  });
  it("faces the way they go: towards us down the page, a mirror to the left", () => {
    expect(facingOf(0, 1)).toBe(0);
    expect(facingOf(1, 0)).toBe(2);
    expect(facingOf(0, -1)).toBe(4);
    expect(drawnFacing(facingOf(-1, 0))).toEqual({ facing: 2, mirror: true });
  });
  it("draws people moving, standing on the same ground", () => {
    for (const [i, id] of (["walk", "sit", "sitEat", "sitPlay"] as const).entries()) {
      const r = personMotion(EXAMPLES[i * 9].look, id, 1, 1);
      expect(r.w).toBeGreaterThan(10);
      expect(r.h).toBeGreaterThan(30);
      expect(r.ground).toBeGreaterThan(r.crown);
    }
  });
});

describe("turning", () => {
  const shapeOf = (look: Look) => Object.fromEntries((["shoulders", "chest", "waist", "arms", "legs"] as const).map((k) => [k, (choiceOf(look, k) as unknown as { p: never }).p])) as unknown as Omit<Parameters<typeof makeRig>[1], "height" | "head">;
  const rigFor = (stance: ReturnType<typeof stanceOf>) => {
    const look = lookOfIds("f", {});
    const hang = { up: 9, fore: 0, hand: "relaxed" } as const;
    return makeRig("f", { height: 1, head: 1, ...shapeOf(look) }, { shoulders: stance.shoulders, hips: stance.hips, leanX: stance.lean, arms: [hang, hang], legs: [{ up: 0, low: 0 }, { up: 0, low: 0 }] }, { yaw: stance.headYaw, pitch: stance.pitch, roll: stance.roll, over: stance.over } as Parameters<typeof makeRig>[3], stance);
  };
  const widest = (look: Look) => {
    const r = personRaster(look, "full", "low");
    let [x0, x1] = [r.w, 0];
    // (the trunk: between the armpits and the hips)
    for (let y = Math.round(r.h * 0.3); y < r.h * 0.5; y++) for (let x = 0; x < r.w; x++) if (r.data[(y * r.w + x) * 4 + 3]) [x0, x1] = [Math.min(x0, x), Math.max(x1, x)];
    return x1 - x0;
  };

  it("has 32 dances, half of them never straight on for long, many with the head and the shoulders in them", () => {
    const dances = MOVES.filter((m) => m.kind === "dance");
    expect(dances).toHaveLength(32);
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
    expect(new Set(MOVES.map((m) => m.name)).size).toBe(MOVES.length);
    const frames = (id: (typeof dances)[number]["id"]) => Array.from({ length: MOTION[id].frames }, (_, i) => ({ F: MOTION[id].at(i / MOTION[id].frames), W: MOTION[id].whole?.(i / MOTION[id].frames) }));
    const turned = dances.filter(({ id }) => frames(id).some(({ F, W }) => Math.abs(F.turn ?? 0) >= 25 || (W?.spin ?? 0) !== 0));
    expect(turned.length).toBeGreaterThanOrEqual(16);
    const heads = dances.filter(({ id }) => { const f = frames(id).map(({ F }) => F.head ?? {}); return ["yaw", "roll", "pitch"].some((k) => { const v = f.map((h) => (h as Record<string, number | undefined>)[k] ?? 0); return Math.max(...v) - Math.min(...v) > 0.3; }); });
    expect(heads.length).toBeGreaterThanOrEqual(12);
    const shoulders = dances.filter(({ id }) => { const f = frames(id).map(({ F }) => [F.shoulders ?? 0, F.twist ?? 0]); return [0, 1].some((k) => { const v = f.map((h) => h[k]); return Math.max(...v) - Math.min(...v) >= 4; }); });
    expect(shoulders.length).toBeGreaterThanOrEqual(12);
  });

  it("lets a head turn only as far as a neck does, and look back over a shoulder", () => {
    expect(headFor(0, 0)).toEqual({ yaw: 0, over: false });
    expect(headFor(180, 0)).toEqual({ yaw: 0, over: false });
    expect(headFor(180, 0.5).over).toBe(true);
    expect(headFor(135, 0).over).toBe(true);
    for (let body = -180; body <= 180; body += 15) for (const yaw of [-1, -0.4, 0, 0.4, 1]) expect(Math.abs(headFor(body, yaw).yaw), `${body} ${yaw}`).toBeLessThanOrEqual(1);
  });

  it("shows the face of someone with their back to us only while they look round, not for a flick", () => {
    for (const { id } of MOVES)
      for (const facing of [0, 1, 2, 3, 4] as const) {
        const n = MOTION[id].frames;
        const at = Array.from({ length: n }, (_, i) => stanceOf(id, i, facing));
        // (looking round over a shoulder is only for someone whose back's to us)
        for (const s of at) if (s.over) expect(s.back, `${id} ${facing}`).toBe(true);
        if (n > 4) at.forEach((s, i) => {
          const hidden = (k: number) => { const q = at[(k + n) % n]; return q.back && !q.over; };
          const flick = s.over && Math.abs(s.body) > 130 && hidden(i - 1) && hidden(i + 1);
          expect(flick ?? false, `${id} ${facing} ${i}`).toBe(false);
        });
      }
  });

  it("never folds a moving arm away behind itself to a stump, and leaves as much of each limb to see as a real one would", () => {
    const bent = (a: readonly number[], b: readonly number[], c: readonly number[]) => {
      const [p, q] = [Math.atan2(a[1] - b[1], a[0] - b[0]), Math.atan2(c[1] - b[1], c[0] - b[0])];
      return Math.abs(Math.atan2(Math.sin(q - p), Math.cos(q - p))) * (180 / Math.PI);
    };
    for (const { id, kind } of MOVES) {
      if (kind !== "dance") continue;
      for (const facing of [0, 1, 2, 3, 4] as const)
        for (let i = 0; i < MOTION[id].frames; i++) {
          const s = stanceOf(id, i, facing);
          for (const [k, leg] of s.legs.entries()) expect(Math.hypot(...leg.a) + Math.hypot(...leg.b), `${id} ${facing} ${i} leg ${k}`).toBeGreaterThan(0.6);
          const R = rigFor(s);
          for (const arm of R.arms) if (!arm.front && !arm.hold) expect(bent(...arm.joints), `${id} ${facing} ${i} arm ${arm.side}`).toBeGreaterThan(34);
        }
    }
  });

  it("claps palm to palm, fingers up, and holds the chin between finger and thumb to think", () => {
    const apart = (i: number) => { const [l, r] = rigFor(stanceOf("clap", i, 0)).arms; return Math.hypot(l.joints[2][0] - r.joints[2][0], l.joints[2][1] - r.joints[2][1]); };
    const all = Array.from({ length: MOTION.clap.frames }, (_, i) => apart(i));
    expect(Math.min(...all)).toBeLessThan(Math.max(...all) * 0.5);
    for (const arm of stanceOf("clap", all.indexOf(Math.min(...all)), 0).arms) {
      // (up the page is less than 0)
      expect(arm.hold!.fingers[1]).toBeLessThan(-0.4);
    }
    const p = lookOfIds("f", { pose: "chin" });
    const R = makeRig("f", { height: 1, head: 1, ...shapeOf(p) }, (choiceOf(p, "pose") as unknown as { p: Parameters<typeof makeRig>[2] }).p, (choiceOf(p, "angle") as unknown as { p: Parameters<typeof makeRig>[3] }).p);
    const chin = R.H(0, 100);
    const [up, low] = [...R.arms].sort((a, b) => a.joints[2][1] - b.joints[2][1]);
    expect(Math.hypot(up.joints[2][0] - chin[0], up.joints[2][1] - chin[1])).toBeLessThan(34);
    // (the other hand is under that elbow)
    expect(Math.abs(low.joints[2][1] - up.joints[1][1])).toBeLessThan(24);
  });

  it("draws the body turned any way, each its own picture, narrower from the side", () => {
    for (const body of ["f", "m"] as const) {
      const base = { ...randomLook(body, () => 0), top: `${body}.tee`, bottom: `${body}.jeans`, hair: `${body}.${body === "f" ? "pixie" : "buzz"}` } as Look;
      const seen = BODY_TURNS.map((c) => { const r = personRaster({ ...base, turn: c.id } as Look, "full", "low"); return Buffer.from(r.data).toString("base64"); });
      // ("as the pose has it" is one of the others, or its own)
      expect(new Set(seen).size, body).toBeGreaterThanOrEqual(BODY_TURNS.length - 1);
      expect(widest({ ...base, turn: "right-side" } as Look), body).toBeLessThan(widest({ ...base, turn: "front" } as Look) * 0.8);
    }
  });

  it("has poses in the round, some seen from the side or looking back", () => {
    const stills = lookChoices("pose", "f").map((c) => (c as unknown as { p: { still?: StillId } }).p.still).filter(Boolean) as StillId[];
    expect(stills).toHaveLength(10);
    for (const id of stills) {
      expect(STILLS[id], id).toBeTruthy();
      const s = stillStance(id, {});
      expect([...s.arms, ...s.legs].flatMap((l) => [...l.a, ...l.b]).concat(s.body, s.headYaw, s.drop).every(Number.isFinite), id).toBe(true);
    }
    expect(stills.filter((id) => Math.abs(stillStance(id, {}).body) >= 30).length).toBeGreaterThanOrEqual(6);
  });

  it("never turns someone's back to us while their face looks our way, and gives anyone who stood like that the nearest pose or turn", () => {
    for (const body of ["f", "m"] as const) {
      for (const c of lookChoices("pose", body)) {
        const p = (c as unknown as { p: { still?: StillId; body?: number } }).p;
        expect(Math.abs(p.still ? stillStance(p.still, {}).body : (p.body ?? 0)), c.id).toBeLessThanOrEqual(90);
      }
      for (const c of lookChoices("turn", body)) expect(Math.abs((c as unknown as { p: { body?: number } }).p.body ?? 0), c.id).toBeLessThanOrEqual(90);
      const now = (over: Record<string, string>) => normalizeLook({ ...lookOfIds(body, {}), ...over });
      for (const [was, is] of [["lookback", "shoulder"], ["backhips", "hips"], ["twirl", "reach"], ["stroll", "walk"]]) expect(now({ pose: was }).pose).toBe(is);
      for (const [was, is] of [["right-away", "right-side"], ["left-away", "left-side"], ["away", "own"]]) expect(now({ turn: was }).turn).toBe(is);
    }
  });

  it("forks trousers up where the legs part, with no cloth hanging down between them", () => {
    /** How far up the gap between the legs goes, as a part of their height, from just above the ankles. */
    const fork = (look: Look, id: keyof typeof MOTION, frame: number, facing: 0 | 2) => {
      const r = personMotion(look, id, frame, facing, "low");
      const tall = r.ground - r.crown;
      const from = Math.round(r.ground - 0.12 * tall);
      let above: [number, number][] = [];
      for (let y = from; y > r.crown; y--) {
        const gaps: [number, number][] = [];
        let last = -1;
        for (let x = 0; x < r.w; x++) {
          if (!r.data[(y * r.w + x) * 4 + 3]) continue;
          if (last >= 0 && x - last > 1) gaps.push([last + 1, x - 1]);
          last = x;
        }
        const on = y === from ? gaps : gaps.filter((g) => above.some((q) => q[0] <= g[1] && g[0] <= q[1]));
        if (!on.length) return (r.ground - y - 1) / tall;
        above = on;
      }
      return 1;
    };
    const wear = (body: "f" | "m", bottom: string) => lookOfIds(body, { hair: body === "f" ? "f.pixie" : "m.buzz", top: `${body}.tee`, bottom });
    const apart = [["starJump", 4, 0], ["cartwheel", 2, 0], ["lowBounce", 0, 0], ["pirouette", 0, 0], ["dance", 0, 0], ["skyPoint", 0, 0], ["tango", 0, 2], ["leap", 0, 2], ["hipStep", 0, 2], ["flamenco", 7, 0], ["strikePoses", 0, 0]] as const;
    for (const [id, frame, facing] of apart) {
      const bare = fork(wear("f", "f.leggings"), id, frame, facing);
      // (as high as the legs themselves part)
      expect(bare, id).toBeGreaterThan(0.36);
      // (wide ones have thicker legs, so they meet a little lower)
      for (const [bottom, most] of [["f.jeans", 0.06], ["f.joggers", 0.09], ["f.wide", 0.13]] as const) expect(bare - fork(wear("f", bottom), id, frame, facing), `${id} ${bottom}`).toBeLessThan(most);
      expect(fork(wear("m", "m.joggers"), id, frame, facing), `${id} m.joggers`).toBeGreaterThan(0.33);
    }
  }, 60_000);

  it("shows the leg right up to the hem of shorts, and never a chip of it between the thighs", () => {
    const wear = (bottom: string) => lookOfIds("f", { hair: "f.pixie", top: "f.crop", bottom, shoes: "f.canvas" });
    /** How many pieces someone is in: a strip of nothing between a hem and a leg makes two. */
    const parted = (r: ReturnType<typeof personMotion>) => {
      const seen = new Uint8Array(r.w * r.h);
      const on = (i: number) => r.data[i * 4 + 3] > 0;
      let n = 0;
      for (let s = 0; s < seen.length; s++) {
        if (seen[s] || !on(s)) continue;
        n++;
        const todo = [s];
        seen[s] = 1;
        for (let i = todo.pop(); i !== undefined; i = todo.pop())
          for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
            const x = (i % r.w) + u;
            const y = Math.floor(i / r.w) + v;
            const j = y * r.w + x;
            if (x < 0 || y < 0 || x >= r.w || y >= r.h || seen[j] || !on(j)) continue;
            seen[j] = 1;
            todo.push(j);
          }
      }
      return n;
    };
    for (const bottom of ["f.shorts", "f.biker", "f.tailoredshorts", "f.leggings"])
      for (const [id, frame, facing] of [["strikePoses", 6, 4], ["lowBounce", 2, 4], ["lowBounce", 6, 4], ["shuffle", 2, 2], ["shuffle", 6, 3], ["highKick", 2, 3]] as const)
        expect(parted(personMotion(wear(bottom), id, frame, facing, "mid")), `${bottom} ${id} ${frame}.${facing}`).toBe(1);
    // (between the thighs, under a lifted leg and above the hem, there's cloth or nothing)
    for (const bottom of ["f.leggings", "f.biker"])
      for (const [id, frame, facing] of [["shuffle", 2, 2], ["shuffle", 2, 3], ["shuffle", 6, 2], ["shuffle", 6, 3]] as const) {
        const r = personMotion(wear(bottom), id, frame, facing, "mid");
        const skin = new Set(personRamps(wear(bottom))[M.skin].map((c) => c.slice(0, 3).join()));
        const tall = r.ground - r.crown;
        let chips = 0;
        for (let y = Math.round(r.ground - 0.5 * tall); y < r.ground - 0.36 * tall; y++)
          for (let x = Math.round(r.x - 0.05 * tall); x < r.x + 0.05 * tall; x++) if (r.data[(y * r.w + x) * 4 + 3] && skin.has(r.data.slice((y * r.w + x) * 4, (y * r.w + x) * 4 + 3).join())) chips++;
        expect(chips, `${bottom} ${id} ${frame}.${facing}`).toBe(0);
      }
  }, 60_000);

  it("keeps skirts and dresses as long as they were cut, whatever the legs do", () => {
    const pink = { hair: "f.pixie", bottomColour: "hotpink", topColour: "hotpink" };
    for (const [look, mat] of [[lookOfIds("f", { ...pink, top: "f.tank", topColour: "white", bottom: "f.pleated" }), M.bottom], [lookOfIds("f", { ...pink, top: "f.slip" }), M.top]] as const) {
      const cloth = new Set(personRamps(look)[mat].map((c) => c.slice(0, 3).join()));
      const length = (id: keyof typeof MOTION, frame: number) => {
        const r = personMotion(look, id, frame, 0, "low");
        let [y0, y1] = [r.h, 0];
        for (let i = 0; i < r.w * r.h; i++) if (r.data[i * 4 + 3] && cloth.has(`${r.data[i * 4]},${r.data[i * 4 + 1]},${r.data[i * 4 + 2]}`)) [y0, y1] = [Math.min(y0, Math.floor(i / r.w)), Math.max(y1, Math.floor(i / r.w))];
        expect(y1, `${id} ${frame}`).toBeLessThanOrEqual(r.ground);
        return y1 - y0;
      };
      const still = length("headBop", 0);
      expect(still).toBeGreaterThan(15);
      for (const { id } of MOVES.filter((m) => m.kind === "dance")) for (const part of [0.25, 0.6]) expect(length(id, Math.floor(MOTION[id].frames * part)), id).toBeLessThanOrEqual(still * 1.12 + 2);
    }
  }, 60_000);

  it("keeps a full skirt's flare when someone's just standing there", () => {
    const pink = lookOfIds("f", { hair: "f.pixie", top: "f.sundress", topColour: "hotpink", accentColour: "white", pose: "hips" });
    const cloth = new Set(personRamps(pink)[M.top].map((c) => c.slice(0, 3).join()));
    const hem = (turn: string) => {
      const r = personRaster({ ...pink, turn } as Look, "full", "low");
      const rows = Array.from({ length: r.h }, (_, y) => { const on = Array.from({ length: r.w }, (_, x) => x).filter((x) => cloth.has([0, 1, 2].map((k) => r.data[(y * r.w + x) * 4 + k]).join())); return on.length ? on[on.length - 1] - on[0] : 0; });
      return Math.max(...rows.slice(Math.round(r.h * 0.5)));
    };
    expect(hem("front")).toBeGreaterThan(hem("right") * 0.9);
  });

  it("keeps arms up high and long steps inside the picture, however tall someone is", () => {
    for (const body of ["f", "m"] as const) for (const pose of ["reach", "groove", "salsa", "dash", "lunge", "toss"]) {
      const r = personRaster({ ...withBuild({ ...randomLook(body, () => 0), hat: "none" }, `${body}.tall`), pose } as Look, "full", "low");
      const at = (x: number, y: number) => r.data[(y * r.w + x) * 4 + 3];
      expect([r.w, r.h]).toEqual([100, 187]);
      for (let x = 0; x < r.w; x++) expect(at(x, 0) + at(x, r.h - 1), `${body} ${pose}`).toBe(0);
      for (let y = 0; y < r.h; y++) expect(at(0, y) + at(r.w - 1, y), `${body} ${pose}`).toBe(0);
    }
  });

  it("swings hair as people move: a lot in a hair flip, hardly at all standing, and round again without a jump", () => {
    const most = (id: keyof typeof MOTION) => Math.max(...looseHair(MOTION[id]).flatMap((l) => [Math.abs(l.side[1]), Math.abs(l.ahead[1]), l.out]));
    expect(most("hairFlip")).toBeGreaterThan(0.8);
    expect(most("hairFlip")).toBeLessThanOrEqual(1.81);
    expect(most("dance")).toBeGreaterThan(0.1);
    expect(most("hairFlip")).toBeGreaterThan(most("walk"));
    const flip = looseHair(MOTION.hairFlip);
    const step = flip.map((l, i) => Math.abs(flip[(i + 1) % flip.length].side[1] - l.side[1]));
    expect(step[step.length - 1]).toBeLessThanOrEqual(Math.max(...step.slice(0, -1)) * 1.6 + 0.2);
  });
});

describe("things to do", () => {
  it("only names things and motions there are, with somewhere to be on each", () => {
    for (const [item, acts] of Object.entries(ACTS) as [ItemId, NonNullable<(typeof ACTS)[ItemId]>][]) {
      expect(ITEM[item], item).toBeTruthy();
      expect(new Set(acts.map((a) => a.id)).size, item).toBe(acts.length);
      for (const a of acts) {
        expect(MOTION[a.motion], `${item} ${a.id}`).toBeTruthy();
        if (a.stand) expect(MOTION[a.stand], `${item} ${a.id}`).toBeTruthy();
        if (a.at === "on") expect(placesFor(item, a).length, `${item} ${a.id}`).toBeGreaterThan(0);
        for (const p of a.places ?? []) {
          expect(p.x, `${item} ${a.id}`).toBeGreaterThanOrEqual(-2);
          expect(p.x, `${item} ${a.id}`).toBeLessThanOrEqual(ITEM[item].w * 8 + 2);
          expect(p.y, `${item} ${a.id}`).toBeGreaterThanOrEqual(-2);
          expect(p.y, `${item} ${a.id}`).toBeLessThanOrEqual(ITEM[item].h * 8 + 2);
        }
      }
    }
    for (const item of Object.keys(SEATS) as ItemId[]) expect(ITEM[item], item).toBeTruthy();
  });
  it("has the ones asked for", () => {
    const verbs = (i: ItemId) => actsOf(i).map((a) => a.verb).join("|");
    expect(verbs("tv")).toMatch(/TV/);
    expect(verbs("tv")).toMatch(/video games/i);
    expect(verbs("bookshelf")).toMatch(/read/i);
    expect(verbs("shower")).toMatch(/shower/i);
    expect(verbs("sofa")).toMatch(/sit/i);
    expect(verbs("table")).toMatch(/meal/i);
    expect(verbs("bed")).toMatch(/sleep/i);
  });
  it("changes how things look while they're used, whatever the moment", () => {
    for (const [item, acts] of Object.entries(ACTS) as [ItemId, { id: string }[]][]) for (const a of acts) for (const t of [0, 0.7, 3.3, 41]) expect(() => busyLook(item, a.id, t, [0]), `${item} ${a.id}`).not.toThrow();
    expect(busyLook("tv", "tv", 1)).not.toBeNull();
    expect(busyLook("shower", actsOf("shower")[0].id, 1)).not.toBeNull();
  });
});

describe("walking about the house", () => {
  let w: World;
  let me: Actor;
  beforeEach(() => {
    w = makeWorld(furnished());
    me = newActor("me", { lv: 1, x: 11, y: 17 }, true);
  });

  it("goes in at the front door, and not through walls", () => {
    pushFor(w, me, 0, -1, 1.6);
    expect(me.y).toBeLessThan(15);
    expect(spotOf(me).x).toBe(11);
    const out = newActor("out", { lv: 1, x: 13, y: 17 }, true);
    pushFor(w, out, 0, -1, 3);
    expect(out.y).toBeGreaterThan(15);
  });
  it("slides along a wall they push into, and runs faster than they walk", () => {
    const a = newActor("a", { lv: 1, x: 13, y: 15 }, true);
    pushFor(w, a, 1, -1, 1);
    expect(a.x).toBeGreaterThan(14);
    expect(a.y).toBeGreaterThan(15);
    const [slow, fast] = [newActor("s", { lv: 1, x: 2, y: 20 }, true), newActor("f", { lv: 1, x: 2, y: 20 }, true)];
    pushFor(w, slow, 1, 0, 1);
    pushFor(w, fast, 1, 0, 1, true);
    expect(fast.x - 2).toBeGreaterThan((slow.x - 2) * 1.4);
  });
  it("walks to the sofa to watch TV, sits facing it, and gets up again", () => {
    const tv = find(w, "tv");
    const watch = choicesFor(w, tv).find((c) => c.act.id === "tv")!;
    expect(begin(w, me, watch, [me])).toBe(true);
    passTime(w, [me], 12);
    expect(me.use?.act.id).toBe("tv");
    expect(w.things.get(me.use!.on!.uid)!.item).toBe("sofa");
    expect(MOTION[motionOf(me, 0, () => 1).id].sits).toBe(true);
    expect(me.dir[0]).toBeLessThan(-0.7);
    expect(inUse([me]).get(tv.uid)?.act).toBe("tv");
    getOff(me);
    passTime(w, [me], 1);
    expect(me.use).toBeNull();
    expect(blockedTiles(w.grid).has(`1:${tileId(spotOf(me).x, spotOf(me).y)}`)).toBe(false);
    // (a kitchen chair with its back to it is no good for watching)
    expect(looksAt(find(w, "chair"), { x: 4, y: 4, z: 4 }, tv)).toBe(false);
  });
  it("can get to and use everything in the house that has something to do", () => {
    for (const p of w.grid.items.filter((q) => actsOf(q.item).length && things.some(([i]) => i === q.item)))
      for (const c of choicesFor(w, p)) {
        const a = newActor("a", { lv: 1, x: 11, y: 14 }, true);
        expect(begin(w, a, c, [a]), `${p.item} ${c.act.id}`).toBe(true);
        for (let t = 0; t < 40 && !a.use; t += 0.1) tick(w, [a], 0.1, null, dice(3));
        expect(a.use?.act.id, `${p.item} ${c.act.id}`).toBe(c.act.id);
        const at = whereIs(a);
        expect([at.x, at.y, at.z].every(Number.isFinite)).toBe(true);
      }
  });
  it("offers what's in reach, nearest first, and looks out of windows only from indoors", () => {
    const a = newActor("a", { lv: 1, x: 14, y: 11 }, true);
    a.dir = [0, -1];
    expect(around(w, a)[0].item).toBe("arcade");
    const windows = w.grid.items.filter((p) => p.item === "window" && p.lv === 1);
    expect(windows.length).toBeGreaterThan(0);
    for (const p of windows) for (const s of spotsFor(w, p)) expect(s.x >= 8 && s.x <= 21 && s.y >= 5 && s.y <= 14, `${s.x},${s.y}`).toBe(true);
  });
  it("two people don't take the same place", () => {
    const o = newActor("o", { lv: 1, x: 9, y: 13 }, false);
    const watch = choicesFor(w, find(w, "tv")).find((c) => c.act.id === "tv")!;
    begin(w, me, watch, [me, o]);
    begin(w, o, watch, [me, o]);
    const [a, b] = [me, o].map((x) => (x.next ?? x.use)?.on);
    expect(a && b && a.uid === b.uid && a.place === b.place).toBeFalsy();
  });
  it("lives by itself for ten minutes without anyone ending up in a wall or a cupboard", () => {
    const people = [newActor("p", { lv: 1, x: 10, y: 13 }, false), newActor("q", { lv: 1, x: 19, y: 14 }, false), newActor("r", { lv: 1, x: 12, y: 18 }, false)];
    const random = dice(11);
    const blocked = blockedTiles(w.grid);
    const did = new Set<string>();
    for (let t = 0; t < 600; t += 0.1) {
      tick(w, people, 0.1, null, random);
      for (const a of people) {
        if (a.use) did.add(`${a.use.uid} ${a.use.act.id}`);
        expect(a.x >= 0 && a.x <= LOT_W && a.y >= 0 && a.y <= LOT_H).toBe(true);
        if (!a.use && !a.hop && !a.pace) expect(blocked.has(`${a.lv}:${tileId(spotOf(a).x, spotOf(a).y)}`), `${a.x},${a.y}`).toBe(false);
      }
    }
    expect(did.size).toBeGreaterThan(12);
  });
  it("lets go of things that are taken away", () => {
    begin(w, me, choicesFor(w, find(w, "sofa"))[0], [me]);
    passTime(w, [me], 12);
    expect(me.use).not.toBeNull();
    const bare = makeWorld({ ...w.grid, items: w.grid.items.filter((p) => p.item !== "sofa") });
    settle(bare, me);
    expect(me.use).toBeNull();
    expect(walkTo(bare, me, { lv: 1, x: 11, y: 14 })).toBe(true);
  });
});

describe("the village's streets", () => {
  const doors = [
    { plot: 0, name: "House", emoji: "🏠", r: 1, c: 1 },
    { plot: 1, name: "Market", emoji: "🏪", r: 2, c: 1 },
  ];
  // four cells in a block and one more, joined by a side
  const s: Streets = { open: new Set(["1,1", "1,2", "2,1", "2,2", "3,2"]), doors };
  const go = (people: Parameters<typeof stroll>[1], secs: number, steer: Parameters<typeof stroll>[3] = null, random = dice(9)) => {
    const seen = [];
    for (let t = 0; t < secs; t += 1 / 30) seen.push(...stroll(s, people, 1 / 30, steer, random));
    return seen;
  };

  it("are the road round every lot that's open, and nothing else", () => {
    expect(onStreet(s, ...doorAt(doors[0]))).toBe(true);
    expect(onStreet(s, 1.5 * PITCH_X, 1.5 * PITCH_Y)).toBe(false); // on the lot
    expect(onStreet(s, 0.5 * PITCH_X, PITCH_Y + 1)).toBe(false); // not theirs yet
    expect(corners(s).size).toBe(20);
  });
  it("leads from any door to any other, keeping off the lots", () => {
    const from = doorAt(doors[0]);
    const way = wayTo(s, from, [2.5 * PITCH_X, 4 * PITCH_Y - 1])!;
    let at = from;
    for (const p of way) {
      for (let i = 0; i <= 50; i++) expect(onStreet(s, at[0] + ((p[0] - at[0]) * i) / 50, at[1] + ((p[1] - at[1]) * i) / 50)).toBe(true);
      at = p;
    }
    expect(wayTo(s, from, [1.5 * PITCH_X, 1.5 * PITCH_Y])).toBeNull();
  });
  it("walks where the keys push, along a lot's edge, and never onto it", () => {
    const [x, y] = doorAt(doors[0]);
    const me = newStroller("me", "You", true, x, y);
    go([me], 4, { x: 0.7, y: -0.7, run: false });
    expect(me.x).toBeGreaterThan(x + 6);
    expect(onStreet(s, me.x, me.y)).toBe(true);
    expect(me.pace).toBe(1);
  });
  it("goes to a building's door and in", () => {
    const me = newStroller("me", "You", true, 3 * PITCH_X - 1, 4 * PITCH_Y - 1);
    expect(sendTo(s, me, doorAt(doors[1]), 1)).toBe(true);
    expect(go([me], 60)).toEqual([{ type: "arrived", plot: 1 }]);
    expect(Math.hypot(me.x - doorAt(doors[1])[0], me.y - doorAt(doors[1])[1])).toBeLessThan(0.1);
  });
  it("offers the building whose front you're at before the one whose back it is", () => {
    const [x, y] = doorAt(doors[0]);
    expect(doorNear(s, x, y)?.name).toBe("House");
    expect(doorNear(s, x, y + GAP / 2)?.name).toBe("House");
    expect(doorNear(s, PITCH_X + 1, PITCH_Y * 2.5)?.name).toBe("Market");
    expect(doorNear(s, 2.5 * PITCH_X, 4 * PITCH_Y - 1)).toBeNull();
  });
  it("has people strolling about, who stay on the streets, stop, and say hello", () => {
    const people = [0, 1, 2, 3].map((i) => newStroller(`p${i}`, `P${i}`, false, PITCH_X + 1 + i * 5, PITCH_Y + 1, [i / 2 - 0.8, 0.8 - i / 2]));
    const random = dice(4);
    let hellos = 0;
    let rests = 0;
    for (let t = 0; t < 600; t += 0.1) {
      stroll(s, people, 0.1, null, random);
      for (const p of people) {
        expect(onStreet(s, p.x, p.y), `${p.x},${p.y}`).toBe(true);
        if (p.says) hellos++;
        if (p.act) rests++;
      }
    }
    expect(hellos).toBeGreaterThan(0);
    expect(rests).toBeGreaterThan(0);
    for (const p of people) expect(p.gone).toBeGreaterThan(100);
  });
  it("greets someone near, both turning to the other", () => {
    const [a, b] = [newStroller("a", "A", true, 40, 30), newStroller("b", "B", false, 41.5, 30)];
    expect(friendNear([a, b], a)).toBe(b);
    greet(a, b);
    expect(a.dir[0]).toBeCloseTo(1);
    expect(b.dir[0]).toBeCloseTo(-1);
    expect(b.act?.motion).toBe("wave");
  });
  it("puts people back on a street when the land changes", () => {
    const a = newStroller("a", "A", false, 2.5 * PITCH_X, 4 * PITCH_Y - 1);
    settleStreets({ open: new Set(["1,1"]), doors }, [a]);
    expect(onStreet({ open: new Set(["1,1"]), doors }, a.x, a.y)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { MOVING, personMotion } from "@/components/adventure/people-art";
import { defaultLot, openLot } from "@/lib/adventure/home";
import { makeWorld, motionOf, newActor, perform, tick, type Actor } from "@/lib/adventure/live";
import { EXAMPLES, lookOfIds } from "@/lib/adventure/looks";
import { MOTION, MOVES, pictureOf, seen, type Facing, type MotionId } from "@/lib/adventure/motions";
import { newStroller, perform as performOnStreet, stroll, type Streets } from "@/lib/adventure/stroll";

const cycle = (id: MotionId) => MOTION[id].secs;

describe("dances and gestures", () => {
  it("has plenty of each, every one a motion of its own", () => {
    expect(MOVES.filter((m) => m.kind === "dance").length).toBeGreaterThanOrEqual(15);
    expect(MOVES.filter((m) => m.kind === "feeling").length).toBeGreaterThanOrEqual(8);
    expect(new Set(MOVES.map((m) => m.id)).size).toBe(MOVES.length);
    expect(new Set(MOVES.map((m) => m.name)).size).toBe(MOVES.length);
    for (const m of MOVES) expect(new Set(Array.from({ length: MOTION[m.id].frames }, (_, f) => JSON.stringify(seen(m.id, f, 0)))).size, m.name).toBeGreaterThan(1);
  });

  it("fits every move on the board, whoever does it", () => {
    const [wide, tall] = [MOVING.w / 2 - 6, MOVING.h / 2 - 6];
    for (const [i, m] of MOVES.entries()) {
      const frames = [...new Set(Array.from({ length: MOTION[m.id].frames }, (_, f) => pictureOf(m.id, f)))];
      // (three moments of each are enough to tell)
      for (const f of [frames[0], frames[Math.floor(frames.length / 2)], frames[frames.length - 1]]) {
        const at = seen(m.id, f, (i % 5) as Facing);
        const r = personMotion(EXAMPLES[(i * 7) % EXAMPLES.length].look, m.id, at.frame, at.facing, "low");
        expect(r.w, m.name).toBeLessThan(wide);
        expect(r.h, m.name).toBeLessThan(tall);
        expect(r.h, m.name).toBeGreaterThan(80);
      }
    }
    // the longest arms there are, straight out
    expect(personMotion(lookOfIds("m", { build: "muscular", arms: "m.long" }), "armWave", 0, 0, "low").w).toBeLessThan(wide);
  }, 60_000);

  it("turns all the way round in a spin, and right over in a cartwheel and a flip", () => {
    for (const id of ["spinTurn", "pirouette"] as const) {
      const ways = new Set(Array.from({ length: MOTION[id].frames }, (_, f) => { const s = seen(id, f, 0); return s.mirror ? 8 - s.facing : s.facing; }));
      expect(ways.size, id).toBe(8);
    }
    for (const id of ["cartwheel", "backflip"] as const) {
      const tilts = Array.from({ length: MOTION[id].frames }, (_, f) => Math.abs(seen(id, f, 0).whole?.tilt ?? 0));
      expect(tilts.some((x) => x > 130 && x < 230), id).toBe(true);
      expect(tilts.every((x) => x <= 360), id).toBe(true);
      // (their hair flies as they go, so it takes a picture for each moment)
      expect(new Set(Array.from({ length: MOTION[id].frames }, (_, f) => pictureOf(id, f))).size, id).toBeGreaterThan(8);
    }
    // a step to the side goes the other way seen from behind
    const side = (facing: Facing) => seen("stepClap", 2, facing).whole!.aside!;
    expect(side(0)).toBeGreaterThan(10);
    expect(side(4)).toBeCloseTo(-side(0));
  });

  it("dances in the house until told to walk, with whoever's near and free joining in", () => {
    const w = makeWorld(openLot(defaultLot("house")));
    const me = newActor("me", { lv: 1, x: 12, y: 14 }, true);
    const near = newActor("near", { lv: 1, x: 13, y: 15 }, false);
    const far = newActor("far", { lv: 1, x: 2, y: 2 }, false);
    const upstairs = newActor("up", { lv: 2, x: 12, y: 14 }, false);
    const all: Actor[] = [me, near, far, upstairs];
    perform(me, all, "twist", [0, 1], () => 0.1);
    expect(motionOf(me, 0, cycle).id).toBe("twist");
    expect(near.move?.motion).toBe("twist");
    expect(near.move!.secs).toBeLessThan(30);
    expect(far.move).toBeNull();
    expect(upstairs.move).toBeNull();
    for (let i = 0; i < 400; i++) tick(w, [me], 0.1, null, () => 0.99);
    expect(motionOf(me, 0, cycle).id).toBe("twist");
    tick(w, [me], 0.05, { x: 0, y: 1, run: false });
    expect(me.move).toBeNull();
    expect(motionOf(me, 0, cycle).id).toBe("walk");
    // a gesture ends by itself, and nobody copies it
    near.move = null;
    perform(me, all, "shrug", [0, 1], () => 0.1);
    expect(near.move).toBeNull();
    for (let i = 0; i < 60; i++) tick(w, [me], 0.1, null);
    expect(me.move).toBeNull();
    expect(motionOf(me, 0, cycle).id).toBe("stand");
  });

  it("dances on the street too", () => {
    const streets: Streets = { open: new Set(["0,0"]), doors: [] };
    const me = newStroller("me", "Me", true, 1, 1);
    const near = newStroller("near", "Near", false, 1.6, 1);
    const far = newStroller("far", "Far", false, 1, 20);
    performOnStreet(me, [me, near, far], "hipStep", () => 0.1);
    expect([me.act?.motion, near.act?.motion, far.act]).toEqual(["hipStep", "hipStep", null]);
    // (facing us, on the map's slant)
    expect(me.dir[0]).toBeCloseTo(me.dir[1]);
    for (let i = 0; i < 300; i++) stroll(streets, [me], 0.1, null);
    expect(me.act?.motion).toBe("hipStep");
    stroll(streets, [me], 0.1, { x: 1, y: 0, run: false });
    expect(me.act).toBeNull();
  });
});

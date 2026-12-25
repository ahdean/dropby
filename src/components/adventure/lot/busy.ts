/**
 * How things look while someone is using them (src/lib/adventure/acts.ts):
 * a TV with a picture, water running, a pan steaming, a blanket pulled up…
 * as models in the same words as models.ts, for a moment of time. `model`
 * takes the place of the thing's own; `over` is drawn after the people on it.
 */
import type { ItemId } from "@/lib/adventure/home";
import { MODELS, RACKED } from "./models";

export interface Busy {
  model?: string;
  over?: string;
}

const n = (v: number) => String(Math.round(v * 100) / 100);
const parts = (...s: (string | string[] | false)[]) => s.flat().filter(Boolean).join("|");
const hex2 = (a: number) => Math.max(0, Math.min(255, Math.round(a * 255))).toString(16).padStart(2, "0");
const frac = (v: number) => v - Math.floor(v);
const wave = (t: number, every: number) => Math.sin((t / every) * Math.PI * 2);
/** Which of several things shows, each for `secs`. */
const turn = (t: number, secs: number, of: number) => Math.floor(t / secs) % of;

/** Puffs of steam (or smoke) rising from a place. */
const puffs = (x: number, y: number, z: number, t: number, o: { n?: number; up?: number; r?: number; c?: string; a?: number; wide?: number } = {}) =>
  Array.from({ length: o.n ?? 3 }, (_, i) => {
    const k = frac(t / 2.4 + i / (o.n ?? 3));
    return `s ${n(x + Math.sin(k * 5 + i * 2) * (o.wide ?? 0.7))} ${n(y)} ${n(z + k * (o.up ?? 7))} ${n((o.r ?? 0.9) * (0.6 + k))} ${o.c ?? "#ffffff"}${hex2((o.a ?? 0.5) * (1 - k))}`;
  });
/** Little sparks (or splashes) thrown up from a place. */
const sparks = (x: number, y: number, z: number, t: number, c: string, count = 4, every = 0.8) => {
  const k = frac(t / every);
  return k > 0.7 ? [] : Array.from({ length: count }, (_, i) => `s ${n(x + (i - (count - 1) / 2) * k * 3)} ${n(y + (i % 2 ? 1 : -0.6) * k * 1.4)} ${n(z + Math.sin(k * 4) * 2.4 + i * 0.2)} 0.3 ${c}`);
};
/** Notes of music floating up. */
const notes = (x: number, y: number, z: number, t: number) =>
  [0, 1, 2].flatMap((i) => {
    const k = frac(t / 2.6 + i / 3);
    const nx = x + Math.sin(k * 6 + i * 2) * 1.6 + (i - 1) * 1.4;
    const c = `${["#e0484a", "#3f86d8", "#2f9a5a"][i]}${hex2(1 - k)}`;
    return [`s ${n(nx)} ${n(y)} ${n(z + k * 8)} 0.7 ${c}`, `l ${n(nx + 0.6)} ${n(y)} ${n(z + k * 8)} ${n(nx + 0.6)} ${n(y)} ${n(z + k * 8 + 2)} ${c} 0.6`];
  });

/** A screen's picture, in a box standing at depth y: each part a little nearer than the last. */
function screen(x: number, y: number, z: number, w: number, h: number, list: [number, number, number, number, string][]): string[] {
  return list
    .map(([a, b, c, d, col], i) => {
      const x0 = Math.max(0, a);
      const x1 = Math.min(1, a + c);
      const y0 = Math.max(0, b);
      const y1 = Math.min(1, b + d);
      return x1 > x0 && y1 > y0 ? `f ${n(x + x0 * w)} ${(y + 0.004 * (i + 1)).toFixed(3)} ${n(z + y0 * h)} ${n((x1 - x0) * w)} ${n((y1 - y0) * h)} ${col}` : "";
    })
    .filter(Boolean);
}

/** What's on TV: a few programmes, one after another. */
function programme(t: number): [number, number, number, number, string][] {
  const k = frac(t / 5);
  switch (turn(t, 5, 4)) {
    case 0:
      // a boat at sunset
      return [[0, 0, 1, 1, "#f6a86a"], [0, 0.62, 1, 0.38, "#7a6ac0"], [0.6, 0.42, 0.16, 0.24, "#ffe08a"], [0, 0, 1, 0.42, "#2f6fae"], [k * 1.2 - 0.2, 0.36, 0.2, 0.1, "#7a4a2a"], [k * 1.2 - 0.11, 0.46, 0.09, 0.24, "#fffaf0"], [frac(k * 2) - 0.1, 0.18, 0.2, 0.04, "#8cc6f2"]];
    case 1:
      // a football match
      return [[0, 0, 1, 1, "#4a9a4a"], [0.49, 0, 0.02, 1, "#e8f4e0"], [0.02, 0.34, 0.05, 0.36, "#ffffff"], [0.93, 0.34, 0.05, 0.36, "#ffffff"], [0.2 + 0.2 * wave(t, 2.1), 0.3, 0.07, 0.26, "#d8433f"], [0.64 + 0.16 * wave(t + 0.4, 1.7), 0.44, 0.07, 0.26, "#3f6fd8"], [0.46 + 0.36 * wave(t, 1.3), 0.3 + 0.2 * Math.abs(wave(t, 0.9)), 0.05, 0.08, "#ffffff"]];
    case 2:
      // the news
      return [[0, 0, 1, 1, "#2a5a94"], [0.06, 0.5, 0.3, 0.36, "#8cc6f2"], [0.52, 0.34, 0.26, 0.26, "#4a3a5a"], [0.58, 0.56, 0.14, 0.26, "#e8b48a"], [0.57, 0.76, 0.16, 0.09, "#4a2f22"], [0.63, 0.61, 0.05, 0.02 + 0.03 * Math.abs(wave(t, 0.4)), "#a83a3a"], [0, 0.14, 1, 0.2, "#d8433f"], [1 - k * 1.8, 0.2, 0.7, 0.07, "#ffffff"]];
    default:
      // hills, a red balloon
      return [[0, 0, 1, 1, "#8ad0f4"], [0.1 + k * 0.5, 0.7, 0.24, 0.12, "#ffffff"], [0, 0, 1, 0.3, "#5aa85a"], [0.5, 0.3, 0.4, 0.14, "#4a9450"], [0.3, 0.42 + 0.14 * wave(t, 5), 0.16, 0.26, "#e0484a"], [0.35, 0.34 + 0.14 * wave(t, 5), 0.06, 0.07, "#8a5a2b"]];
  }
}
/** A game on a screen: someone small running and jumping over blocks for coins. */
function arcadeGame(t: number, sky = "#2a3a7a"): [number, number, number, number, string][] {
  const s = t * 0.42;
  const hop = frac(t / 1.4);
  const up = hop < 0.55 ? Math.sin((hop / 0.55) * Math.PI) * 0.34 : 0;
  const at = (i: number, gap: number) => frac(i * gap - s) * 1.3 - 0.15;
  return [[0, 0, 1, 1, sky], [at(1, 0.31), 0.7, 0.2, 0.08, "#5a6ac0"], [0, 0, 1, 0.2, "#4aa85a"], [0, 0.16, 1, 0.05, "#8ae07a"], [at(0, 0), 0.2, 0.1, 0.16, "#c87a3a"], [at(1, 0.55), 0.2, 0.1, 0.24, "#c87a3a"], [at(2, 0.4), 0.62, 0.06, 0.09, "#ffd84a"], [0.24, 0.21 + up, 0.09, 0.12, "#3f86d8"], [0.245, 0.33 + up, 0.08, 0.1, "#f0b48a"], [0.06, 0.86, 0.06 + 0.04 * (Math.floor(t) % 8), 0.06, "#ffffff"]];
}

const TV_BODY = MODELS.tv.split("|").filter((s) => !s.startsWith("f 2.6 4.01") && !s.startsWith("f 3 4.02") && !s.startsWith("f 9 4.02")).join("|");
const tv = (list: [number, number, number, number, string][], more: string[] = []) => ({ model: parts(TV_BODY, screen(2.6, 4.01, 6.1, 10.8, 6.4, list), more) });
const DESK_BODY = MODELS.desk.split("|").filter((s) => !s.startsWith("f 10.3 4.21")).join("|");
const desk = (list: [number, number, number, number, string][]) => ({ model: parts(DESK_BODY, screen(10.3, 4.21, 8.2, 2.8, 2.8, list), "b 9.8 5.4 7.7 3.8 1.6 0.25 #d8d4cc") });
const ARCADE_BODY = MODELS.arcade.split("|").filter((s) => !s.startsWith("f 1.9 4.02") && !s.startsWith("f 2.6 4.03") && !s.startsWith("f 4.4 4.03")).join("|");

/** The shower with someone in it: its glass steamed over up to their shoulders. */
function shower(t: number): string {
  const fog = "#e6f2f8f2";
  const clear = "#d8eef866";
  const [z0, zf, top] = [0.8, 12.6, 16.8];
  const panel = (at: (z: number, h: number, c: string) => string) => [at(z0, zf - z0, fog), at(zf, top - zf, clear)];
  return parts(
    "b 0.5 0.5 0 7 7 0.8 e",
    "p 1,1 7,1 7,7 1,7 0.82 #bfe0f4",
    "c 4 1 0.8 0.3 13 m",
    "b 3.6 1 13.6 0.8 2 0.4 m",
    "c 4 2.6 13.4 1.2 0.4 m",
    panel((z, h, c) => `b 0.6 0.6 ${z} 0.3 6.8 ${n(h)} ${c}`),
    panel((z, h, c) => `b 0.6 0.6 ${z} 6.8 0.3 ${n(h)} ${c}`),
    panel((z, h, c) => `b 7.1 0.6 ${z} 0.3 6.8 ${n(h)} ${c}`),
    panel((z, h, c) => `b 0.6 7.1 ${z} 6.8 0.3 ${n(h)} ${c}`),
    [0, 1, 2, 3].map((i) => { const k = frac(t * 1.9 + i / 4); return `l ${n(3.1 + i * 0.6)} 2.8 ${n(13.4 - k * 1.2)} ${n(3.1 + i * 0.6)} 3 ${n(12.6 - k * 1.2)} #9fd4f5 0.6`; }),
  );
}
const foam = (list: [number, number, number][], z: number, t: number) => list.map(([x, y, r], i) => `s ${n(x)} ${n(y)} ${n(z + 0.24 * wave(t + i, 2.6))} ${r} #ffffff`);

/** A blanket pulled up over whoever's in the places given (their middles). */
const blanket = (x: number, y: number, z: number, w: number, d: number, sleepers: number[], t: number) => {
  const up = 1.5 + 0.18 * wave(t, 3.4);
  return parts(`b ${x} ${y} ${z} ${w} ${d} 0.9 T`, sleepers.map((mx) => `b ${n(mx - 2.4)} ${n(y + 0.2)} ${n(z + 0.9)} 4.8 ${n(d - 3)} ${n(up)} T`), sleepers.map((mx) => `b ${n(mx - 2.6)} ${n(y)} ${n(z + 0.9)} 5.2 1.5 ${n(up + 0.12)} L`));
};

/** How a thing looks while it's used: by an act, for this long (seconds), in these of its places. */
export function busyLook(item: ItemId, act: string, t: number, places: readonly number[] = []): Busy | null {
  const own = MODELS[item] ?? "";
  const key = `${item}.${act}`;
  switch (key) {
    case "tv.tv":
      return tv(programme(t));
    case "tv.game":
      return tv(arcadeGame(t, "#6ab4f0"), ["b 10.6 4.6 4.5 3 1.4 0.8 #e8e6ee", "f 11 6.01 4.7 0.5 0.3 #4ae07a"]);
    case "desk.computer":
      return desk([[0, 0, 1, 1, "#f4f6fa"], [0, 0.86, 1, 0.14, "#3f86d8"], ...[0, 1, 2, 3].map((i): [number, number, number, number, string] => [0.1, 0.7 - i * 0.16, i === turn(t, 0.8, 4) ? 0.1 + 0.6 * frac(t / 0.8) : 0.5 + 0.2 * (i % 2), 0.07, "#7a8494"])]);
    case "desk.game":
      return desk(arcadeGame(t, "#3a2a6a"));
    case "arcade.game":
      return { model: parts(ARCADE_BODY, screen(1.9, 4.02, 8, 4.2, 5, arcadeGame(t)), `f 1.4 6.02 14.2 5.2 1.6 ${turn(t, 0.4, 2) ? "#ffd84a" : "#ff8a5a"}`) };
    case "shower.shower":
      return { model: shower(t), over: parts(puffs(4, 4, 14, t, { n: 4, up: 6, r: 1.3, a: 0.45, wide: 2 })) };
    case "bath.bath":
      return { over: parts(foam([[2.6, 6, 0.8], [4.6, 4.9, 1], [3.9, 6.1, 0.9], [5.4, 5.9, 1], [6.2, 3.2, 1], [6.4, 4.7, 1.2], [7.8, 5.6, 1], [8, 3.6, 1.1], [9.6, 4.8, 0.9], [10.2, 3.4, 0.7]], 5.6, t), "s 11.6 4.4 6.2 0.7 #f5d04c", "s 12.1 4.4 7 0.45 #f5d04c", puffs(8, 4, 8, t, { a: 0.35, wide: 2.4 })) };
    case "hotTub.bath":
      return { over: parts(foam([[3.4, 8.6, 1.1], [5, 9, 1.2], [6.6, 8.4, 1], [9.2, 9.6, 1], [10.8, 9.9, 1.2], [12.2, 9, 1], [8, 11.4, 0.9]], 4.4, t), puffs(8, 8, 7, t, { n: 5, up: 9, r: 1.5, a: 0.45, wide: 3 })) };
    case "bed.sleep":
      return { over: parts(blanket(1, 7.5, 4.6, 14, 15.5, places.map((i) => (i ? 11.3 : 4.7)), t), "b 0.5 22.5 0 15 1 5 W") };
    case "singleBed.sleep":
      return { over: parts(blanket(1, 6, 4.6, 6, 9, [4], t), "b 0.5 14.6 0 7 0.9 4.5 W") };
    case "bunkBed.sleep":
      return { over: parts(places.map((i) => blanket(1, 5.6, i ? 14.1 : 5.1, 6, 9.2, [4], t)), "b 0.5 15 15.5 7 0.5 2.5 W") };
    case "featherBed.sleep":
      return { over: parts(blanket(1, 6.5, 6, 14, 9, places.map((i) => (i ? 11.3 : 4.7)), t).replaceAll(" T", " #f2e0f0").replaceAll(" L", " #ffffff"), "c 0.9 15.1 0 0.5 9 #c9a24a", "c 15.1 15.1 0 0.5 9 #c9a24a") };
    case "sink.dishes":
    case "basin.wash":
    case "basin.teeth": {
      const [x, y, z, top] = item === "sink" ? [4, 3.4, 9.3, 11] : [4, 3, 9.1, 10.5];
      return { model: parts(own, `l ${x} ${y} ${top} ${x} ${y + 0.2} ${z} #bfe6ff 0.9`, foam([[3, 4.6, 0.7], [4.4, 5, 0.8], [5.4, 4.2, 0.6]], z + 0.2, t * 3)) };
    }
    case "stove.cook":
      return { model: parts(own, "c 5.7 5.6 9.1 1.5 0.9 #3a3a44", "e 5.7 5.6 10.05 1.2 1.2 #e8963a", `s ${n(5.4 + 0.5 * wave(t, 1.1))} 5.6 10.2 0.4 #d8433f`, "l 5.7 7 9.7 5.7 9 9.9 k 0.8", puffs(5.7, 5.6, 10.5, t)) };
    case "grill.grill":
      return { model: parts(own, "c 3.2 4 8.4 0.8 0.4 #7a4a2a", "c 5 4.4 8.4 0.8 0.4 #7a4a2a", puffs(4, 4, 9, t, { n: 4, up: 10, r: 1.2, c: "#d8d8dc" })) };
    case "oven.bake":
    case "breadOven.bake":
      return { model: parts(own, item === "oven" ? `f 1.7 7.53 1.9 4.6 3.4 ${turn(t, 0.5, 2) ? "#ffb84a" : "#ff9a3a"}` : "", puffs(4, 7, 11, t)) };
    case "fridge.snack":
    case "fridge.drink":
      return { model: parts("b 1 1 0 6 6.5 17 T", "f 1.4 7.51 0.5 5.2 10.6 #eaf6ff", "f 1.4 7.51 11.6 5.2 5 L", "f 1.4 7.52 3.6 5.2 0.3 #b8ccd8", "f 1.4 7.52 7 5.2 0.3 #b8ccd8", "f 2 7.53 3.9 1 2 #e0484a", "f 3.6 7.53 3.9 0.9 2.4 #ffffff", "f 5 7.53 3.9 1.1 1.4 #f2c94c", "f 2 7.53 7.3 1.8 1.2 #5aa85a", "f 4.4 7.53 7.3 1.6 1.6 #e8963a", "b 0.7 7.6 0.5 0.5 5 10.6 L", "* 4 8 6 6") };
    case "coffeeMaker.coffee":
      return { model: parts(own, puffs(4, 5, 9, t, { up: 6 })) };
    case "table.eat":
    case "roundTable.eat":
      return { model: parts(own, item === "table" ? [...puffs(5, 6, 8, t, { n: 2, up: 4, r: 0.6 }), ...puffs(11, 10, 8, t + 0.7, { n: 2, up: 4, r: 0.6 })] : ["s 4 4 7.8 0.7 #e8963a", ...puffs(4, 4, 8.4, t, { n: 2, up: 4, r: 0.6 })]) };
    case "counter.chop":
    case "island.chop": {
      const x = item === "island" ? 6.6 : 2.4;
      return { model: parts(own, `b ${x} 3 9.2 3.6 3 0.3 #c89a62`, `c ${x + 1} 4.4 9.5 0.5 0.6 #e8823a`, `c ${x + 2.4} 4.6 9.5 0.6 0.5 #5aa85a`, sparks(x + 1.8, 4.6, 9.8, t, "#5aa85a", 3, 0.45)) };
    }
    case "fireplace.warm":
      return { model: parts(own, `f ${n(5 + 0.3 * wave(t, 0.5))} 7.04 1.2 6 ${n(4.4 + 0.8 * wave(t, 0.37))} #f08a2a`, `f ${n(6.2 + 0.4 * wave(t, 0.41))} 7.05 1.3 3.6 ${n(2.8 + 0.6 * wave(t, 0.29))} y`) };
    case "aquarium.fish":
      return { model: parts(own.split("|").filter((s) => !s.startsWith("f 4 6.52") && !s.startsWith("f 9 6.52")).join("|"), `f ${n(6 + 4 * wave(t, 6))} 6.53 9 2 1 #f08a2a`, `f ${n(8 - 4 * wave(t, 4.4))} 6.54 10.7 1.8 1 y`, `f ${n(5 + 3 * wave(t + 1, 5))} 6.53 7.4 1.4 0.8 #e0484a`, [0, 1, 2].map((i) => `f ${n(3 + i * 4)} 6.55 ${n(7 + frac(t / 2 + i / 3) * 5)} 0.4 0.4 #ffffffaa`)) };
    case "fishBowl.fish":
      return { model: parts(own.split("|").filter((s) => !s.startsWith("b 3 4 6.6")).join("|"), `b ${n(3.2 + 0.8 * wave(t, 1.6))} 4 6.8 1.6 1 1 #f08a2a`) };
    case "recordPlayer.dance":
    case "floorMirror.dance":
      return { model: own, over: parts(notes(4, 4, 9, t)) };
    case "piano.piano":
      return { model: own, over: parts(notes(8, 4, 15, t)) };
    case "washer.laundry": {
      const a = t * 5;
      return { model: parts(own, `fe ${n(3.4 + Math.cos(a) * 0.8)} 7.53 ${n(3.1 + Math.sin(a) * 0.8)} 1.2 1.2 #e0484a`, `fe ${n(3.5 - Math.cos(a) * 0.8)} 7.54 ${n(3.2 - Math.sin(a) * 0.8)} 1 1 #f2c94c`) };
    }
    case "punchingBag.box": {
      const s = 0.9 * wave(t, 0.7);
      return { model: parts("b 0.8 0.8 0 6.4 6.4 0.8 #3a3a44", "c 1.4 1.4 0.8 0.3 18 M", "b 1.4 1.2 18 4 0.6 0.6 M", `l 4.4 4.4 18.4 ${n(4.4 + s * 0.4)} ${n(4.4 - Math.abs(s) * 0.3)} 15 M 0.6`, `c ${n(4.4 + s)} ${n(4.4 - Math.abs(s) * 0.6)} 4 2.2 11 T`, `c ${n(4.4 + s * 0.7)} ${n(4.4 - Math.abs(s) * 0.5)} 13.6 2.3 0.8 L`) };
    }
    case "dumbbells.lift":
      return { model: "" };
    case "weightBench.press": {
      // the bar over their chest, up and down (see "press2" in motions.ts)
      const z = 7.4 + 1.9 * (1 - Math.cos((t / 1.8) * Math.PI * 2)) / 2;
      return { model: own.replace(`|${RACKED}`, ""), over: `b 9.9 -0.6 ${n(z)} 0.5 9.2 0.5 m|b 9 -0.3 ${n(z - 1.2)} 2.4 0.7 2.9 #22222a|b 9 7.6 ${n(z - 1.2)} 2.4 0.7 2.9 #22222a` };
    }
    case "jumpRope.skip": {
      // round from the hands: under the feet as they leave the ground (see "skip" in motions.ts)
      const a = (t / 0.6) * Math.PI * 2 + Math.PI / 2;
      const at = (u: number): [number, number, number] => [4 + u * 2.8, 4 + Math.sin(a) * 6.6 * (1 - u ** 4), 6.8 + Math.cos(a) * 6.9 * (1 - u ** 4)];
      const line = Array.from({ length: 12 }, (_, i) => {
        const [p, q] = [at(i / 6 - 1), at((i + 1) / 6 - 1)];
        return `l ${[...p, ...q].map(n).join(" ")} T 0.5`;
      });
      return Math.sin(a) > 0 ? { model: "", over: parts(line) } : { model: parts(line) };
    }
    case "treadmill.run":
      return { model: parts(own, [0, 1, 2, 3].map((i) => `p 1.4,${n(4 + frac(t * 1.6 + i / 4) * 10.2)} 6.6,${n(4 + frac(t * 1.6 + i / 4) * 10.2)} 6.6,${n(4.4 + frac(t * 1.6 + i / 4) * 10.2)} 1.4,${n(4.4 + frac(t * 1.6 + i / 4) * 10.2)} 1.82 #4a4a58`)) };
    case "rower.row": {
      const k = (1 - Math.cos((t / 1.6) * Math.PI * 2)) / 2;
      return { model: parts(own.split("|").filter((s) => !s.startsWith("b 7 2.6")).join("|"), `b ${n(7 + k * 2.4)} 2.6 1.2 3 2.8 1 #22222a`, `l 2 4 5 ${n(3.6 + k * 5)} 4 6.4 #c8b08a 0.4`) };
    }
    case "trampoline.bounce": {
      const low = Math.max(0, -Math.sin((t / 1.1) * Math.PI * 2));
      return { model: parts(own, `e 8 8 3.72 ${n(2 + low * 2.4)} ${n(2 + low * 2.4)} #4a4a58`) };
    }
    case "swing.swing": {
      const still = [4, 9].filter((_, i) => !places.includes(i));
      const k = Math.sin((t / 1.8) * Math.PI * 2);
      return {
        model: parts(
          own.split("|").filter((s) => !/^l (4\.5|7|9\.5|12) 4 15\.6/.test(s) && !/^b (4|9) 3 3\.6/.test(s)).join("|"),
          still.map((x) => `l ${x + 0.5} 4 15.6 ${x + 0.5} 4 4 k 0.3|l ${x + 3} 4 15.6 ${x + 3} 4 4 k 0.3|b ${x} 3 3.6 3.6 2 0.6 #8a5a2b`),
          places.map((i) => { const x = i ? 9 : 4; const [y, z] = [4 + k * 3, 4 + k * k * 1.2]; return `l ${x + 0.5} 4 15.6 ${x + 0.5} ${n(y)} ${n(z)} k 0.3|l ${x + 3} 4 15.6 ${x + 3} ${n(y)} ${n(z)} k 0.3|b ${x} ${n(y - 1)} ${n(z - 0.5)} 3.6 2 0.6 #8a5a2b`; }),
        ),
      };
    }
    case "easel.paint": {
      const dabs: [number, number, string][] = [[2, 6, "H"], [4, 7.5, "r"], [2, 8.6, "b"], [4.6, 9, "y"], [3, 7.2, "#5aa85a"], [5, 6, "#8a5ac0"], [2.4, 9.6, "#e8823a"], [4, 5.8, "#3f86d8"]];
      return { model: parts("l 2 6 0 3.5 4 12 W 0.8", "l 6 6 0 4.5 4 12 W 0.8", "l 4 1.5 0 4 4 11 W 0.8", "b 1.5 4.2 5 5 0.5 6 i", "b 1.5 4 4.6 5 1.4 0.4 W", dabs.slice(0, 1 + (Math.floor(t / 1.6) % dabs.length)).map(([x, z, c], i) => `f ${x} ${(4.71 + i * 0.004).toFixed(3)} ${z} 1.5 1.3 ${c}`)) };
    }
    case "workbench.tinker":
    case "anvil.forge":
    case "logPile.chop":
      return { model: own, over: parts(sparks(item === "workbench" ? 8 : 4, 4, item === "logPile" ? 5 : item === "anvil" ? 5.6 : 9, t, item === "logPile" ? "#c89a62" : "#ffd84a")) };
    case "bell.ring":
    case "fountain.wish":
    case "coinJar.wish":
      return { model: own, over: parts(sparks(item === "fountain" ? 8 : 4, item === "fountain" ? 10 : 4, item === "fountain" ? 5 : 9, t, "#ffe08a", 3, 1.2)) };
    default:
      return null;
  }
}

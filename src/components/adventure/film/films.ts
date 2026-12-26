/**
 * The films of Chapter 1, one per scene: a few shots each, in the places of
 * places.ts, played on the stage (stage.ts). A shot says where the camera is
 * and, for any moment, where everyone is and what they're doing. The first
 * hero (`h1`) is the one left on the island; the second (`h2`) comes with
 * Gran.
 *
 * Adding one: a function from the cast to a Film, under the scene's id in FILMS.
 */
import { GRAN_LOOK, ROOK_LOOK, type Look } from "@/lib/adventure/looks";
import { type MotionId } from "@/lib/adventure/motions";
import { clamp, lerp, step, type Time } from "./paint";
import { NEST, type PlaceId } from "./places";
import { asChild, Stage, W, type Act, type Someone } from "./stage";

export interface Caption {
  from: number;
  to: number;
  text: string;
}
export interface Shot {
  /** When it starts (seconds), where, and what time of day it is. */
  from: number;
  place: PlaceId;
  time: Time;
  /** Where the camera is, across (and down): `t` is seconds into the shot. */
  cam?: (t: number) => number | readonly [number, number];
  /** Who's there and what happens. */
  play: (s: Stage, t: number) => void;
  /** How it comes in: through black, or melting out of the shot before. Otherwise it just cuts. */
  as?: "dark" | "melt";
  /** The background out of focus, for someone close to us. */
  soft?: boolean;
}
export interface Film {
  /** What it shows, for screen readers. */
  title: string;
  /** Seconds. */
  duration: number;
  shots: Shot[];
  captions: Caption[];
}
export type Cast = { first: Look | null; second: Look | null };
type People = { h1: Someone; h2: Someone; rook: Someone; gran: Someone };

// --- Moving about ---------------------------------------------------------------------------------

type Way = readonly [t: number, x: number];
/** Between points in time, straight from one to the next. */
export function go(t: number, ...pts: Way[]): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 0; i + 1 < pts.length; i++) if (t <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (t - pts[i][0]) / Math.max(0.001, pts[i + 1][0] - pts[i][0]));
  return pts[pts.length - 1][1];
}
/** The same, starting and stopping gently (a camera, a boat). */
export function glide(t: number, ...pts: Way[]): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 0; i + 1 < pts.length; i++) if (t <= pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], step(pts[i][0], pts[i + 1][0], t));
  return pts[pts.length - 1][1];
}
/** How far (in pixels) someone gets in once round of a way of walking, so their feet don't slide. */
const PACE = { walk: 106, run: 226, limp: 80, hop: 34 } as const;
/** On foot between points: where they are, and how they're going while they move. */
export function on(t: number, how: keyof typeof PACE, ...pts: Way[]): Pick<Act, "x"> & Partial<Act> {
  const x = go(t, ...pts);
  let gone = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    if (t >= a[0] && t < b[0] && a[1] !== b[1]) return { x, do: how, at: (gone + Math.abs(x - a[1])) / PACE[how], face: b[1] > a[1] ? 2 : 6 };
    gone += Math.abs(b[1] - a[1]);
  }
  return { x };
}
type Beat = readonly [from: number, what: Partial<Act>];
/** What someone does, beat by beat: each changes what it names, from then on. */
export function beats(t: number, ...list: Beat[]): Partial<Act> & { do: MotionId } {
  let out: Partial<Act> & { do: MotionId } = { do: "stand", t };
  for (const [from, what] of list) {
    if (from > t) break;
    out = { ...out, ...what, ...(what.do ? { t: t - from } : {}) };
  }
  return out;
}
const between = (t: number, a: number, b: number) => t >= a && t < b;
/** Something thrown from one place to another in an arc, `u` of the way. */
const arc = (u: number, a: readonly [number, number], b: readonly [number, number], high: number): [number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(Math.PI * clamp(u)) * high];
/** Someone sitting, turned a little towards us. */
const SEAT = 238;
const FIRE = { x: 381, y: 268 } as const;

/** The two logs to sit on (in front of the tents, behind whoever sits). */
const logs = (s: Stage) => {
  s.thing("log", 0, 262, 281, { foot: true });
  s.thing("log", 1, 500, 281, { foot: true });
};

/** Someone close to us: their head and shoulders, the place soft behind them. */
const close = (s: Stage, who: Someone, act: Partial<Act> & { do: MotionId }) => s.person(who, { x: W / 2 + s.cx, y: 672, size: 4, bare: true, face: 1, ...act });

// --- The films ----------------------------------------------------------------------------------------

/** Sailing out with Rook, fishing, a fire and dinner, night falling, off to the tents. */
function camp({ h1, rook }: People): Film {
  return {
    title: "Sailing to the island with Rook, fishing, and dinner by the fire",
    duration: 30,
    shots: [
      { from: 0, place: "harbour", time: "day", cam: (t) => glide(t, [0.4, 60], [5, 230]), play: (s, t) => {
        s.birds(44);
        const x = glide(t, [-0.6, 330], [5.6, 640]);
        s.boat("rook", x, 292, {}, (along, seat) => {
          s.person(rook, { x: along(-78), y: seat, do: "steer", face: 2, mood: "happy" });
          s.person(h1, { x: along(-6), y: seat, face: t < 3 ? 7 : 1, ...beats(t, [0, { do: "sitWave", mood: "happy" }], [3, { do: "sitTalk" }]) });
        });
      } },
      { from: 5, place: "isle", time: "day", cam: (t) => glide(t, [0, 30], [4.4, 170]), play: (s, t) => {
        s.birds(70, 4);
        s.boat("rook", glide(t, [-0.5, 60], [5, 430]), 246, { size: 0.42 }, (along, seat) => {
          s.person(rook, { x: along(-78), y: seat, do: "steer", face: 2, size: 0.42 });
          s.person(h1, { x: along(-6), y: seat, do: "sitTalk", face: 1, size: 0.42 });
        });
      } },
      { from: 9, place: "beach", time: "afternoon", cam: () => 0, as: "melt", play: (s, t) => {
        s.birds(40, 4);
        fishing(s, t, rook, { x: 446, y: 238, line: [318, 206], tip: [-74, -92], bite: 6.2, say: "Me too!" });
        fishing(s, t, h1, { x: 262, y: 280, line: [92, 268], tip: [-88, -78], bite: 3.6, say: "Got one!" });
      } },
      { from: 19.5, place: "camp", time: "sunset", cam: () => 60, as: "dark", play: (s, t) => {
        s.smoke(FIRE.x, FIRE.y - 34, { k: 0.5 });
        logs(s);
        const a = s.person(h1, { x: 262, y: SEAT, fire: [FIRE.x, 0.7], ...beats(t, [0, { do: "toast", face: 2, mood: "happy" }], [4.3, { do: "sitCheer", face: 1, mood: "laugh" }]) });
        const b = s.person(rook, { x: 500, y: SEAT, fire: [FIRE.x, 0.7], ...beats(t, [0, { do: "toast", face: 6, mood: "happy" }], [2.3, { do: "sitTalk", face: 7 }], [4.6, { do: "sitCheer", mood: "laugh" }]) });
        s.fire(FIRE.x, FIRE.y, 0.95);
        if (t < 4.3) s.stick(a, [FIRE.x - 22, FIRE.y - 42], "fish");
        if (t < 2.3) s.stick(b, [FIRE.x + 24, FIRE.y - 38], "fish");
        s.glow(FIRE.x, FIRE.y - 14, 150, 0.8);
        s.say(b, "Yum!", 2.4, 4, t);
        s.say(a, "Best day ever!", 4.4, 6.9, t);
      } },
      { from: 26.5, place: "campLit", time: "night", cam: () => 60, as: "melt", play: (s, t) => {
        s.smoke(FIRE.x, FIRE.y - 16, { k: 0.5, high: 70 });
        logs(s);
        s.fire(FIRE.x, FIRE.y, 0.22);
        s.glow(FIRE.x, FIRE.y - 10, 110, 0.6);
        s.glow(250, 206, 84, 0.7);
        s.glow(526, 208, 84, 0.7);
        if (t > 0.9) {
          s.zzz({ x: 250 - s.cx, crown: 150 });
          s.zzz({ x: 526 - s.cx, crown: 154 });
        }
      } },
    ],
    captions: [
      { from: 0, to: 9, text: "Off to the island with Rook!" },
      { from: 9.4, to: 19.3, text: "Fishing off the beach." },
      { from: 19.8, to: 26.4, text: "A fire, and fish for dinner." },
      { from: 26.8, to: 30, text: "Then bed: a tent each." },
    ],
  };
}
/** Someone fishing from the beach: a wait, a bite, a fish. */
function fishing(s: Stage, t: number, who: Someone, o: { x: number; y: number; line: readonly [number, number]; tip: readonly [number, number]; bite: number; say: string }) {
  const u = t - o.bite;
  const m = s.person(who, { x: o.x, y: o.y, face: 6, ...beats(u, [-99, { do: "fish" }], [0, { do: "haul", mood: "shock" }], [1.5, { do: "cheer", mood: "laugh", face: 7 }], [3.6, { do: "laugh", mood: "laugh" }]) });
  if (u < 1.5) s.rod(m, { tip: o.tip, line: u < 1 ? o.line : undefined, bend: between(u, 0, 1) ? 0.65 + 0.35 * Math.sin(u * 13) : 0 });
  if (u > 0 && u < 1) s.splash(o.line[0], o.line[1], (u * 1.7) % 0.85, 0.5);
  if (between(u, 1, 1.5)) s.thing("fish", 0, ...arc((u - 1) / 0.5, o.line, [o.x - 30, o.y - 100], 60), { turn: u * 9, flip: true });
  else if (u >= 1.5) s.thing("fish", 0, s.hand(m)[0], s.hand(m)[1] + 14, { turn: -1.4 + 0.24 * Math.sin(t * 9) });
  s.splash(o.line[0], o.line[1], u - 1, 0.9);
  s.say(m, o.say, o.bite + 1.6, o.bite + 3.7, t);
}

/** The phone rings, Rook rushes off, the phone goes over the side; waking up alone. */
function alone({ h1, rook }: People): Film {
  return {
    title: "Rook sails away in a rush and the phone falls in the lake",
    duration: 28,
    shots: [
      { from: 0, place: "camp", time: "morning", cam: () => 90, play: (s, t) => {
        s.smoke(FIRE.x, FIRE.y - 6, { k: 0.35, high: 60 });
        s.fire(FIRE.x, FIRE.y, 0);
        s.zzz({ x: 250 - s.cx, crown: 160 });
        const tent = { x: 526 - s.cx, crown: 170 };
        s.bang(tent, "RING!", 0.3, 1.1, t);
        s.bang(tent, "RING!", 1.3, 2.1, t);
        // (out of the tent, behind the log, and round the end of it)
        if (t >= 3.1) logs(s);
        const m = t < 2.1 ? null : s.person(rook, { ...beats(t, [2, { do: "stand", mood: "shock", face: 7 }], [3.4, { do: "talk", mood: "sad" }]), ...on(t, "walk", [2.1, 526], [3.1, 438], [3.4, 430]), y: go(t, [2.1, 244], [3.1, 250], [3.4, 290]), show: clamp((t - 2.1) * 4) });
        if (t < 3.1) logs(s);
        if (!m) return;
        if (t > 2.9) s.thing("phone", 0, m.hands[0][0] + s.cx, m.hands[0][1] - 5);
        s.say(m, "Uh-oh!", 2.9, 4.1, t);
        s.say(m, "Gotta go!", 4.3, 5.7, t);
      } },
      { from: 5.8, place: "beach", time: "morning", cam: (t) => glide(t, [0.2, 250], [2.2, 0]), play: (s, t) => {
        s.boat("rook", 84, 300, { dir: -1 });
        s.person(rook, { do: "stand", mood: "shock", ...on(t, "run", [0, 860], [2.5, 270], [3.4, 90]), y: go(t, [0, 262], [2.5, 266], [3, 278]), up: t > 2.5 ? 26 * Math.sin(Math.PI * clamp((t - 2.5) / 0.6)) : 0 });
      } },
      { from: 8.8, place: "shore", time: "morning", cam: (t) => glide(t, [0, 330], [7.4, 90]), play: (s, t) => {
        s.birds(50, 4);
        const x = glide(t, [0, 640], [7.6, 330]);
        const slid = step(3.4, 4.3, t);
        const fall = clamp((t - 4.3) / 0.5);
        s.boat("rook", x, 292, { dir: -1 }, (along, seat) => {
          s.person(rook, { x: along(-68), y: seat, do: t < 3 ? "row" : "steer", t, face: 6, mood: "shock" });
        });
        const drop = 640 - 310 * step(0, 7.6, 4.8) + 150;
        if (t < 4.8) s.thing("phone", 0, x + lerp(88, 124, slid) + (fall ? (drop - x - 124) * fall : 0), 292 - 46 + 46 * fall ** 2 - Math.sin(fall * Math.PI) * 12, { turn: fall * 5 + slid * 0.8 });
        s.splash(drop, 294, t - 4.8, 0.9);
        s.bang({ x: drop - s.cx, crown: 262 }, "PLOP!", 4.8, 6.4, t);
      } },
      { from: 16.4, place: "outbound", time: "morning", cam: (t) => glide(t, [0, 160], [3.4, 60]), play: (s, t) => {
        s.boat("rook", glide(t, [0, 470], [3.8, 330]), 238, { dir: -1, size: 0.36 }, (along, seat) => s.person(rook, { x: along(-68), y: seat, do: "steer", face: 6, size: 0.36 }));
        for (let i = 0; i < 3; i++) s.splash(590, 300, ((t * 0.9 + i * 0.5) % 1.5) + 0.3, 0.22);
      } },
      { from: 19.6, place: "campOne", time: "morning", cam: (t) => glide(t, [2, 0], [4, 50]), as: "dark", play: (s, t) => {
        if (t < 1.3 || t >= 3.3) logs(s);
        if (t < 1.3) return s.zzz({ x: 250 - s.cx, crown: 160 });
        const m = s.person(h1, { ...beats(t, [1.3, { do: "stretch", face: 1, mood: "sleepy" }], [2.5, { do: "stand", face: 1, mood: "calm" }], [3.7, { do: "stand", face: 7 }], [4.2, { do: "look", face: 1, mood: "shock" }]), ...on(t, "walk", [1.3, 250], [2.4, 250], [3.3, 330], [3.6, 332]), y: go(t, [1.3, 244], [2.4, 244], [3.3, 250], [3.6, 290]), show: clamp((t - 1.3) * 4) });
        if (t < 3.3) logs(s);
        s.say(m, "Rook...?", 3.7, 5.3, t);
      } },
      { from: 25, place: "campOne", time: "morning", cam: () => 60, soft: true, play: (s, t) => {
        s.gloom(close(s, h1, { do: "stand", mood: "sad", tears: t > 0.5, face: 1 }));
      } },
    ],
    captions: [
      { from: 0, to: 5.6, text: "Early next morning..." },
      { from: 5.9, to: 8.7, text: "Rook packs up in a rush." },
      { from: 9, to: 12.8, text: "...and sails off." },
      { from: 13.2, to: 16.3, text: "Splash! The phone sinks." },
      { from: 16.5, to: 19.4, text: "Rook doesn't notice." },
      { from: 20.4, to: 28, text: "Left behind." },
    ],
  };
}

/** Through the pines and up the rocks; from the top, water everywhere. */
function explore({ h1 }: People): Film {
  return {
    title: "Exploring the island: water on every side",
    duration: 26,
    shots: [
      { from: 0, place: "forest", time: "day", cam: (t) => go(t, [0, 60], [6.2, 700]), play: (s, t) => {
        s.person(h1, { do: "walk", ...on(t, "walk", [0, 280], [6.2, 1010]), y: 268 });
      } },
      { from: 6.2, place: "cliff", time: "day", cam: (t) => [0, glide(t, [0.6, 372], [6.2, 6])], play: (s, t) => {
        s.birds(60, 4);
        const y = go(t, [0, 650], [0.6, 640], [2.2, 520], [2.5, 520], [4.2, 340], [4.5, 340], [6.3, 180]);
        s.person(h1, { x: go(t, [0.6, 330], [2.2, 300], [4.2, 356], [6.3, 320]), y, do: "climb", t: t * 0.9, face: 4, bare: t > 0.6 });
      } },
      { from: 12.4, place: "peak", time: "day", cam: (t) => glide(t, [0, 60], [1.4, 150]), play: (s, t) => {
        s.birds(52, 5);
        const m = s.person(h1, { x: 474, y: 280, ...beats(t, [0, { do: "look", face: 1 }], [0.9, { do: "shout", face: 7, mood: "shock" }], [2.4, { do: "shout", face: 1 }]) });
        s.say(m, "Hello?", 0.9, 2.3, t);
        s.say(m, "Anybody?", 2.5, 4.1, t);
      } },
      { from: 16.6, place: "isle", time: "day", cam: (t) => glide(t, [0, 0], [6, 360]), play: (s) => {
        s.birds(40, 6);
        // a very small someone, on the very top
        s.person(h1, { x: 542 + s.cx * 0.7, y: 65, do: "wave", face: 0, size: 0.1, bare: true });
      } },
      { from: 22.8, place: "peak", time: "afternoon", cam: () => 150, as: "melt", play: (s, t) => {
        s.birds(58, 4);
        const m = s.person(h1, { x: 474, y: 268, do: "sitSad", face: 1, mood: "sad" });
        s.say(m, "How do I get home?", 0.5, 99, t);
      } },
    ],
    captions: [
      { from: 0, to: 6, text: "Through the pines..." },
      { from: 6.3, to: 12.3, text: "...and up the rocks." },
      { from: 16.8, to: 22.6, text: "Water on every side." },
      { from: 23, to: 26, text: "It really is an island." },
    ],
  };
}

/** Stepping on something sharp. */
function sharp({ h1 }: People): Film {
  return {
    title: "Stepping on something sharp in the sand",
    duration: 14,
    shots: [
      { from: 0, place: "beach", time: "day", cam: (t) => glide(t, [0, 260], [3.4, 230], [5.4, 190]), play: (s, t) => {
        s.birds(44, 5);
        s.thing("shell", 0, 494, 280, { foot: true });
        const m = s.person(h1, { ...beats(t, [3.4, { do: "startle", face: 7, mood: "shock" }], [4, { do: "hop", face: 1, mood: "sad" }]), ...on(t, "walk", [0, 880], [3.4, 498]), ...(t > 4 ? { x: go(t, [4, 498], [6, 590]) } : {}), y: go(t, [0, 268], [3.4, 280], [4, 280], [6, 292]) });
        s.bang(m, "OUCH!", 3.4, 5.5, t);
      } },
      { from: 6, place: "beach", time: "day", cam: () => 270, play: (s, t) => {
        s.birds(50, 4);
        const m = s.person(h1, { x: 598, y: 232, face: 1, sock: t > 3, ...beats(t, [0, { do: "sitFoot", mood: "sad", tears: true }], [4.2, { tears: false }]) });
        s.say(m, "Ow, ow, ow...", 0.5, 3, t);
      } },
      { from: 11, place: "beach", time: "day", cam: (t) => glide(t, [0, 260], [3, 170]), play: (s, t) => {
        s.birds(46, 4);
        const m = s.person(h1, { do: "stand", mood: "calm", sock: true, ...on(t, "limp", [-0.4, 640], [3.6, 400]), y: 284 });
        s.say(m, "That'll do.", 0.4, 2.8, t);
      } },
    ],
    captions: [
      { from: 0, to: 3.3, text: "Along the sandy shore..." },
      { from: 3.6, to: 8.8, text: "Something sharp in the sand!" },
      { from: 9, to: 14, text: "A sock makes a bandage." },
    ],
  };
}

/** Too close to the nest: chased by the goose. */
function chased({ h1 }: People): Film {
  return {
    title: "Chased by an enormous goose",
    duration: 16,
    shots: [
      { from: 0, place: "marsh", time: "day", cam: (t) => (t < 5 ? glide(t, [0, 640], [3.4, 850]) : glide(t, [5, 850], [6, 700], [9.6, 40])), play: (s, t) => {
        s.birds(40, 4);
        const run = on(t, "run", [5, 1176], [9.7, 130]);
        const m = s.person(h1, { sock: true, ...beats(t, [3.2, { do: "look", face: 1 }], [3.9, { do: "startle", face: 1, mood: "shock" }]), ...(t < 5 ? on(t, "walk", [0, 850], [3.2, 1176]) : run), y: 272 });
        s.bang(m, "Eek!", 4, 5.3, t);
        if (t < 3.6) s.thing("goose", 2, NEST.x + 4, NEST.y - 2, { foot: true });
        else if (t < 5.1) {
          s.thing("goose", 3, NEST.x - 14 - 26 * step(3.6, 5, t), NEST.y + 4 - 9 * Math.abs(Math.sin(t * 7)), { foot: true });
          s.bang({ x: NEST.x - 74 - s.cx, crown: 190 }, "HISS!", 3.7, 5.1, t);
        } else {
          const x = go(t, [5.1, 1290], [9.7, 262]);
          s.thing("goose", Math.floor(t * 8) % 2, x, NEST.y + 6 - 7 * Math.abs(Math.sin(t * 12)), { foot: true });
          s.bang({ x: x - 56 - s.cx, crown: 186 }, "HONK!", 6.6, 8.6, t);
        }
      } },
      { from: 9.7, place: "beach", time: "day", cam: () => 170, play: (s, t) => {
        s.birds(44, 4);
        const back = t > 3.2;
        const x = back ? go(t, [3.2, 660], [6.6, 880]) : go(t, [0, 900], [1.1, 660]);
        s.thing("goose", t < 1.1 ? Math.floor(t * 8) % 2 : t < 3.2 ? 3 : Math.floor(t * 4) % 2 ? 1 : 3, x, 280 - (t < 1.1 ? 7 * Math.abs(Math.sin(t * 12)) : 0), { foot: true, flip: back });
        s.bang({ x: x - 50 - s.cx, crown: 196 }, "HMPH!", 1.6, 3, t);
        const m = s.person(h1, { sock: true, ...beats(t, [1.2, { do: "puff", face: 1, mood: "shock" }], [4, { do: "stand", mood: "calm", face: 1 }]), ...on(t, "run", [0, 700], [1.2, 400]), y: 284 });
        s.say(m, "Phew!", 3.1, 5.6, t);
      } },
    ],
    captions: [
      { from: 0, to: 3.3, text: "Near the reeds..." },
      { from: 3.6, to: 11.6, text: "An enormous goose!" },
      { from: 12.4, to: 16, text: "Phew. Safe, just about." },
    ],
  };
}

/** A bite, a bend, and the pole snaps. */
function pole({ h1 }: People): Film {
  const TIP = [-88, -78] as const;
  const LINE = [92, 268] as const;
  return {
    title: "The fishing pole snaps in two",
    duration: 16,
    shots: [
      { from: 0, place: "beach", time: "afternoon", cam: (t) => glide(t, [0, 150], [4, 0]), play: (s, t) => {
        s.birds(44, 4);
        const bite = 6.4;
        const snap = 9.6;
        const m = s.person(h1, { sock: true, face: 6, ...beats(t, [0, { do: "fish", mood: "calm" }], [bite, { do: "haul", mood: "shock" }], [snap, { do: "startle", face: 7 }], [snap + 0.7, { do: "stand", mood: "sad" }]), ...on(t, "limp", [0, 560], [4.2, 266]), y: 280 });
        if (t < snap) s.rod(m, { tip: t < 4.2 ? [-60, -92] : TIP, line: t > 4.8 ? LINE : undefined, bend: t > bite ? 0.7 + 0.5 * step(bite, snap, t) + 0.25 * Math.sin(t * 12) : 0 });
        else {
          s.rod(m, { tip: TIP, snapped: true });
          const u = clamp((t - snap) / 0.9);
          const [x, y] = arc(u, [m.x - 60, 150], [70, 276], 46);
          const { ctx } = s;
          if (ctx && u < 1) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-0.8 - u * 7);
            ctx.fillStyle = "#a8683a";
            ctx.fillRect(-26, 0, 52, 2);
            ctx.restore();
          }
          s.splash(70, 278, t - snap - 0.9, 0.7);
        }
        if (between(t, bite, snap)) s.splash(LINE[0], LINE[1], ((t - bite) * 1.4) % 0.9, 0.8);
        if (between(t, snap, snap + 0.9)) s.thing("fish", 0, ...arc((t - snap) / 0.9, LINE, [34, 276], 84), { turn: (t - snap) * 4 - 0.8, size: 1.3 });
        s.splash(34, 278, t - snap - 0.9);
        s.bang(m, "TUG!", bite + 0.1, 8, t);
        s.bang(m, "CRACK!", snap, 11.6, t);
      } },
      { from: 12, place: "beach", time: "afternoon", cam: () => 60, soft: true, play: (s, t) => {
        const m = close(s, h1, { do: "stand", mood: "sad", tears: t > 0.6, face: 7 });
        s.say(m, "Not my day...", 0.8, 99, t);
      } },
    ],
    captions: [
      { from: 0, to: 4.2, text: "Starving. Time to fish." },
      { from: 6.4, to: 9.5, text: "Something bites. A big one!" },
      { from: 9.7, to: 16, text: "CRACK! The pole snaps." },
    ],
  };
}

/** Alone by the embers under the stars, thinking of home, falling asleep. */
function night({ h1 }: People): Film {
  return {
    title: "Alone by the embers at night, thinking of home",
    duration: 24,
    shots: [
      { from: 0, place: "isle", time: "night", cam: (t) => glide(t, [0, 40], [7, 200]), play: (s, t) => {
        s.shootingStar((t - 3.2) / 1.2);
        // the fire, a spark among the pines
        const x = 420 + s.cx * 0.7;
        s.glow(x, 152, 46, 1.2);
        s.smoke(x, 146, { high: 44, wide: 7, size: 0.5, k: 0.7 });
        if (s.ctx) {
          s.ctx.fillStyle = Math.sin(s.clock * 9) > 0 ? "#ffd070" : "#ff9a40";
          s.ctx.fillRect(Math.round(x - s.cx) - 1, 151, 3, 3);
        }
      } },
      { from: 7, place: "campOne", time: "night", cam: () => 40, as: "melt", play: (s, t) => {
        logs(s);
        s.fire(FIRE.x, FIRE.y, 0.16);
        s.glow(FIRE.x, FIRE.y - 8, 130, 0.9);
        const m = s.person(h1, { x: 262, y: SEAT, face: 1, sock: true, fire: [FIRE.x, 0.75], ...beats(t, [0, { do: "sitSad", mood: "sad" }], [10.2, { do: "sitSob", tears: true }]) });
        s.hum(m, "grumble...", 1.2, 3.3, t);
        if (between(t, 3.5, 5.4)) s.gloom(m);
        s.home(m, clamp(Math.min((t - 5.6) * 1.4, (10 - t) * 1.4)));
        s.say(m, "I want to go home.", 10.5, 13, t);
      } },
      { from: 20.3, place: "campOne", time: "night", cam: () => 40, as: "melt", play: (s) => {
        logs(s);
        s.fire(FIRE.x, FIRE.y, 0.08);
        s.glow(FIRE.x, FIRE.y - 8, 118, 0.75);
        s.zzz(s.sleeper(h1, { x: 262, y: 298, sock: true, fire: [FIRE.x, 0.6] }));
      } },
    ],
    captions: [
      { from: 0, to: 6.8, text: "Night on the island." },
      { from: 7.4, to: 20, text: "Sore, hungry and alone." },
      { from: 20.6, to: 24, text: "Asleep by the embers." },
    ],
  };
}

/** Out on the lake at dawn with Gran, fishing, then heading for the island. */
function dawn({ h2, gran }: People): Film {
  const sail = (s: Stage, t: number, x: number) => {
    const bite = 7.4;
    s.boat("gran", x, 296, {}, (along, seat) => {
      const g = s.person(gran, { x: along(-98), y: seat, face: 2, ...beats(t, [0, { do: "steer" }], [bite + 1.6, { do: "sitCheer", mood: "laugh" }], [bite + 3.4, { do: "steer", mood: "happy" }], [bite + 5.4, { do: "sitTalk", face: 1 }]) });
      const m = s.person(h2, { x: along(68), y: seat - 2, face: 2, ...beats(t, [0, { do: "sitFish" }], [bite, { do: "row", mood: "shock" }], [bite + 1.6, { do: "sitCheer", mood: "laugh", face: 1 }], [bite + 5.4, { do: "sitTalk", mood: "happy", face: 7 }]) });
      const line = [x + 236, 292] as const;
      const u = t - bite;
      if (u < 1.6) s.rod(m, { tip: [96, -70], line: u < 1.1 ? line : undefined, bend: between(u, 0, 1.1) ? 0.7 + 0.35 * Math.sin(u * 13) : 0 });
      if (between(u, 0, 1.1)) s.splash(line[0], line[1], (u * 1.6) % 0.9, 0.6);
      if (between(u, 1.1, 1.6)) s.thing("fish", 0, ...arc((u - 1.1) / 0.5, line, [along(84), seat - 60], 60), { turn: -u * 8 });
      else if (between(u, 1.6, 5.4)) s.thing("fish", 0, s.hand(m)[0], s.hand(m)[1] + 12, { turn: -1.4 + 0.24 * Math.sin(t * 9), size: 1.1 });
      s.splash(line[0], line[1], u - 1.1, 0.9);
      s.say(m, "Got one!", bite + 1.7, bite + 3.9, t);
      s.say(g, "Let's cook it ashore!", bite + 5.4, bite + 8, t);
    });
  };
  return {
    title: "Out fishing with Gran at dawn",
    duration: 24,
    shots: [
      { from: 0, place: "lake", time: "night", cam: (t) => glide(t, [0, 0], [16, 300]), play: (s, t) => sail(s, t, glide(t, [-1, 60], [9, 420], [16, 560])) },
      { from: 3, place: "lake", time: "dawn", cam: (t) => glide(t + 3, [0, 0], [16, 300]), as: "melt", play: (s, t) => {
        s.birds(58, 5);
        sail(s, t + 3, glide(t + 3, [-1, 60], [9, 420], [16, 560]));
      } },
      { from: 15.8, place: "shore", time: "dawn", cam: (t) => glide(t, [0, 40], [8, 260]), as: "melt", play: (s, t) => {
        s.birds(48, 6);
        s.boat("gran", glide(t, [-0.5, 90], [8.4, 560]), 256, { size: 0.62 }, (along, seat) => {
          s.person(gran, { x: along(-98), y: seat, do: "steer", face: 2, size: 0.62, mood: "happy" });
          const m = s.person(h2, { x: along(68), y: seat, face: 1, size: 0.62, ...beats(t, [0, { do: "sitTalk" }], [3.4, { do: "sitCheer", mood: "laugh" }]) });
          s.say(m, "Hooray!", 3.5, 6, t);
        });
      } },
    ],
    captions: [
      { from: 0, to: 6.8, text: "Meanwhile, out at dawn..." },
      { from: 7, to: 12.6, text: "Fishing with Gran." },
      { from: 15.8, to: 24, text: "To the island's beach." },
    ],
  };
}

/** On the beach: smoke among the pines, but no other boat. */
function smoke({ h2, gran }: People): Film {
  return {
    title: "Smoke rising from the island's pines",
    duration: 16,
    shots: [
      { from: 0, place: "eastBeach", time: "morning", cam: () => 250, play: (s, t) => {
        s.birds(44, 5);
        s.boat("gran", 866, 298, { dir: -1 });
        s.person(gran, { ...beats(t, [2.6, { do: "stand", face: 7 }]), ...on(t, "walk", [-1, 710], [2.6, 560]), y: 268 });
        const m = s.person(h2, { ...beats(t, [1.4, { do: "look", face: 7 }], [2.6, { do: "skyPoint", face: 7, mood: "shock" }]), ...on(t, "run", [-0.4, 700], [1.4, 420]), y: 286 });
        s.say(m, "Smoke!", 2.7, 4.6, t);
      } },
      { from: 4.8, place: "shore", time: "morning", cam: (t) => glide(t, [0, 210], [5, 90]), play: (s) => {
        s.birds(40, 5);
        s.smoke(470 + s.cx * 0.7, 124, { high: 116, wide: 26, size: 1.2, k: 1.2 });
      } },
      { from: 9.8, place: "eastBeach", time: "morning", cam: (t) => glide(t, [0, 170], [3, 210]), play: (s, t) => {
        s.birds(44, 4);
        s.boat("gran", 866, 298, { dir: -1 });
        s.person(h2, { x: 376, y: 284, face: 1, do: "think", mood: "calm" });
        const m = s.person(gran, { x: 520, y: 268, ...beats(t, [0, { do: "look", face: 1 }], [1.9, { do: "look", face: 7 }], [3.4, { do: "shrug", face: 7, mood: "calm" }]) });
        s.say(m, "No boat...?", 3.3, 99, t);
      } },
    ],
    captions: [
      { from: 0, to: 4.6, text: "Gran lands on the beach." },
      { from: 5, to: 9.7, text: "Smoke, up in the pines!" },
      { from: 12.8, to: 16, text: "But no other boat..." },
    ],
  };
}

/** Up the path: a tiny camp, and someone asleep by the ashes. */
function camper({ h1, h2 }: People): Film {
  return {
    title: "A sleeping camper by a dead fire",
    duration: 16,
    shots: [
      { from: 0, place: "forest", time: "morning", cam: (t) => go(t, [0, 700], [5.8, 100]), play: (s, t) => {
        const m = s.person(h2, { do: "walk", ...on(t, "walk", [0, 1040], [5.8, 400]), y: 268 });
        s.thing("fish", 0, m.hands[1][0] + s.cx, m.hands[1][1] + 13, { turn: 1.5 });
      } },
      { from: 5.8, place: "campOne", time: "morning", cam: (t) => glide(t, [0, 120], [4, 30]), play: (s, t) => {
        s.smoke(FIRE.x, FIRE.y - 6, { k: 0.5, high: 80 });
        logs(s);
        s.fire(FIRE.x, FIRE.y, 0);
        const m = s.person(h2, { ...beats(t, [1.3, { do: "startle", face: 7, mood: "shock" }], [2, { do: "stand", face: 7, mood: "calm" }], [4.6, { do: "kneel", face: 6, mood: "sad" }]), ...(t < 1.3 ? on(t, "walk", [0, 700], [1.3, 560]) : on(t, "walk", [1.3, 560], [3.2, 560], [4.6, 402])), y: go(t, [0, 268], [3.2, 272], [4.6, 304]) });
        s.zzz(s.sleeper(h1, { x: 262, y: 298, sock: true }));
        s.bang(m, "!", 1.3, 2.4, t);
        s.say(m, "Hello...?", 2.6, 4.6, t);
        s.say(m, "Poor thing...", 6, 99, t);
      } },
    ],
    captions: [
      { from: 0, to: 5.7, text: "Up to the smoke..." },
      { from: 6, to: 16, text: "Someone asleep by the ashes." },
    ],
  };
}

/** Breakfast with a new friend, down to Gran's boat, and all the way home. */
function breakfast({ h1, h2, gran }: People): Film {
  return {
    title: "Breakfast with a new friend, then sailing home together",
    duration: 32,
    shots: [
      { from: 0, place: "campOne", time: "morning", cam: () => 60, play: (s, t) => {
        s.smoke(FIRE.x, FIRE.y - 40, { k: 0.55 });
        logs(s);
        if (t >= 5.4) s.fire(FIRE.x, FIRE.y, 0.9);
        s.person(gran, { x: 590, y: 262, face: 7, ...beats(t, [0, { do: "stand", mood: "happy" }], [8.6, { do: "clap" }], [10.6, { do: "stand" }]) });
        const b = t < 5.4 ? s.person(h2, { x: 500, y: SEAT, do: "toast", face: 6, mood: "happy" })
          : s.person(h2, { ...beats(t, [5.4, { do: "offer", face: 6, mood: "happy" }], [8.4, { do: "clap", face: 7, mood: "laugh" }], [10.8, { do: "talk" }], [13.2, { do: "wave" }]), ...on(t, "walk", [5.4, 480], [6.6, 336]), y: 288 });
        if (t < 5.4) s.fire(FIRE.x, FIRE.y, 0.9);
        if (t < 5.4) s.stick(b, [FIRE.x + 22, FIRE.y - 40], "fish");
        else if (t < 7.6) s.thing("fish", 0, b.hands[0][0] + s.cx - 6, b.hands[0][1] - 2);
        if (t < 2.7) return s.zzz(s.sleeper(h1, { x: 230, y: 300, sock: true }));
        const a = s.person(h1, { x: 246, y: SEAT, face: 1, sock: true, ...beats(t, [2.7, { do: "sitThink", mood: "sleepy" }], [4.6, { do: "sitTalk", mood: "shock" }], [7.6, { do: "sitTalk", mood: "happy" }], [9.8, { do: "sitEat", mood: "happy" }], [13, { do: "sitCheer", mood: "laugh" }]) });
        if (between(t, 7.6, 9.8)) s.thing("fish", 0, a.hands[1][0] + s.cx, a.hands[1][1] - 4);
        s.say(a, "Huh...?", 3, 4.8, t);
        s.say(b, "You look hungry!", 5.6, 7.7, t);
        s.say(a, "Thank you!", 8, 10.1, t);
        s.heart(292, 130, t - 10.4);
        s.say(b, "Come sail with us!", 12.2, 15, t);
      } },
      { from: 15.2, place: "eastBeach", time: "morning", cam: (t) => glide(t, [0, 60], [4.2, 250]), play: (s, t) => {
        s.birds(44, 5);
        s.boat("gran", 872, 298, {});
        s.person(gran, { do: "walk", ...on(t, "walk", [0, 330], [4.4, 706]), y: 266, mood: "happy" });
        s.person(h1, { ...on(t, "limp", [0, 230], [4.4, 560]), do: "limp", y: 284, sock: true, mood: "happy" });
        s.person(h2, { do: "walk", ...on(t, "walk", [0, 160], [4.4, 480]), y: 272, mood: "happy" });
      } },
      { from: 19.6, place: "shore", time: "morning", cam: (t) => glide(t, [0, 250], [4.4, 330]), play: (s, t) => {
        s.birds(40, 5);
        const x = glide(t, [0, 560], [4.6, 680]);
        s.boat("gran", x, 298, {}, (along, seat) => {
          s.person(gran, { x: along(-102), y: seat, do: "steer", face: 2, mood: "happy" });
          const a = s.person(h1, { x: along(-34), y: seat, face: 1, ...beats(t, [0, { do: "sitTalk", mood: "happy" }], [2.6, { do: "sitCheer", mood: "laugh" }]) });
          const b = s.person(h2, { x: along(76), y: seat - 2, face: 7, ...beats(t, [0, { do: "sit", mood: "happy" }], [2.2, { do: "sitCheer", mood: "laugh" }]) });
          s.say(a, "Friends?", 0.6, 2.2, t);
          s.say(b, "Friends!", 2.3, 4.2, t);
          s.heart(along(22), 116, t - 2.6);
        });
      } },
      { from: 24, place: "outbound", time: "day", cam: (t) => glide(t, [0, 190], [4, 40]), play: (s, t) => {
        s.birds(44, 6);
        s.boat("gran", glide(t, [0, 620], [4.4, 330]), 244, { dir: -1, size: 0.44 }, (along, seat) => {
          s.person(gran, { x: along(-98), y: seat, do: "steer", face: 6, size: 0.44 });
          s.person(h1, { x: along(-30), y: seat, do: "sitTalk", face: 7, size: 0.44 });
          s.person(h2, { x: along(68), y: seat, do: "sitTalk", face: 1, size: 0.44 });
        });
      } },
      { from: 28, place: "harbour", time: "day", cam: (t) => glide(t, [0, 190], [2.6, 50]), play: (s, t) => {
        s.birds(40, 5);
        s.boat("gran", glide(t, [0, 660], [2.8, 424]), 296, { dir: -1 }, (along, seat) => {
          s.person(gran, { x: along(-98), y: seat, do: "steer", face: 6, mood: "happy" });
          s.person(h1, { x: along(-30), y: seat, face: 7, do: "sitCheer", mood: "laugh" });
          s.person(h2, { x: along(70), y: seat - 2, face: 7, do: "sitWave", mood: "happy" });
        });
      } },
    ],
    captions: [
      { from: 0, to: 5.2, text: "Someone's cooking..." },
      { from: 5.5, to: 14, text: "A fish from a new friend." },
      { from: 15.3, to: 19.4, text: "Down to Gran's boat..." },
      { from: 19.8, to: 23.8, text: "Off we sail!" },
      { from: 24.2, to: 32, text: "...and home, together." },
    ],
  };
}

/** Back in town, running into Rook. */
function rook({ h1, h2, rook }: People): Film {
  return {
    title: "Back home, running into Rook",
    duration: 16,
    shots: [
      { from: 0, place: "street", time: "day", cam: (t) => glide(t, [0, 30], [4.6, 380], [5.6, 440]), play: (s, t) => {
        s.birds(34, 4);
        const y = 272;
        s.person(h2, { ...beats(t, [4.8, { do: "stand", face: 1, mood: "calm" }], [9.4, { do: "look", face: 1 }], [12.6, { do: "shrug", face: 1 }]), ...on(t, "walk", [0, 180], [4.8, 640]), y: y - 6 });
        const a = s.person(h1, { ...beats(t, [4.8, { do: "startle", face: 1, mood: "shock" }], [5.6, { do: "stand", face: 2, mood: "sad" }], [12.8, { do: "think", face: 1, mood: "calm" }]), ...on(t, "walk", [0, 280], [4.8, 740]), y: y + 8 });
        if (t < 3.2) return;
        const b = s.person(rook, { ...beats(t, [5.2, { do: "startle", face: 7, mood: "shock" }], [6, { do: "stand", face: 7, mood: "sad" }], [6.8, { do: "sorry", face: 7, mood: "sad" }], [10.2, { do: "talk", face: 7 }], [13, { do: "sorry" }]), ...on(t, "run", [3.2, 1300], [5.2, 910]), y });
        s.bang(a, "!", 4.8, 6, t);
        s.say(b, "Oops, sorry.", 7, 9.8, t);
        s.say(b, "Little emergency...", 10.3, 13, t);
        s.say(a, "Hmm...", 13.2, 99, t);
      } },
    ],
    captions: [
      { from: 0, to: 4.8, text: "Back home, the next day..." },
      { from: 5.2, to: 16, text: "...it's Rook!" },
    ],
  };
}

const ALL = { camp, alone, explore, sharp, chased, pole, night, dawn, smoke, camper, breakfast, rook };
const someone = (key: string, look: Look | null): Someone => ({ key: `film/${key}`, look });
export const FILMS: Record<string, (cast: Cast) => Film> = Object.fromEntries(
  Object.entries(ALL).map(([id, make]) => [id, ({ first, second }: Cast) => make({ h1: someone("h1", first && asChild(first)), h2: someone("h2", second && asChild(second)), rook: someone("rook", ROOK_LOOK), gran: someone("gran", GRAN_LOOK) })]),
);

/** The shot that's on at a moment (its place in the film). */
export const shotAt = (f: Film, t: number) => f.shots.reduce((n, s, i) => (t >= s.from ? i : n), 0);
/** Play a moment of one shot. */
export function playShot(s: Stage, shot: Shot, t: number) {
  const u = t - shot.from;
  const at = shot.cam?.(u) ?? 0;
  const [cx, cy] = typeof at === "number" ? [at, 0] : at;
  s.enter(shot.place, shot.time, cx, cy, shot.soft);
  shot.play(s, u);
  s.leave(shot.soft);
}
/** Seconds a shot takes to come in. */
export const COME_IN = 0.7;

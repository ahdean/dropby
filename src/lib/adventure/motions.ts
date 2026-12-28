/**
 * How people move: walking, sitting, eating, reading, playing, washing and
 * the rest, as frames of a little skeleton in the round. Each bone has a way
 * it points (forwards from straight down, and outwards); `stanceOf` turns the
 * body to face any of eight ways on the lot's angled view and flattens it
 * into the picture's plane, for the drawing (components/adventure/people).
 *
 * What a motion is used for is in acts.ts.
 */
import { looseHair, swayOf, type Loose, type Sway } from "./sway";

/** Which way someone faces, in eighths of a turn as seen: 0 towards us, 1 down-right, 2 right, 3 up-right, 4 away, 5 up-left, 6 left, 7 down-left. */
export type Facing = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** A bone's way: degrees forwards from straight down (90 straight ahead, 180 straight up, below 0 backwards), and outwards from the body (below 0 across it). */
export type Way = readonly [ahead: number, out?: number];
/** How the fingers are: `flat` together, as for a clap; `chin` the first finger and the thumb out, as they lie along a jaw; `point` the first finger out; `cup` a little round something. */
export type HandShape = "relaxed" | "fist" | "open" | "flat" | "chin" | "point" | "cup";
/** A direction from the body: outwards from its middle (below 0 across it), up, and ahead. */
export type Dir = readonly [out: number, up: number, ahead: number];
/** Somewhere a hand goes, however long the arm is: up to the face, or in front of the chest. */
export type Spot = "chin" | "mouth" | "brow" | "chest" | "belly" | "elbow";

export interface Limb3 {
  /** The upper bone and the lower one. */
  a: Way;
  b: Way;
  hand?: HandShape;
  /** Which way the fingers point (along the forearm, if it's not said) and the palm faces (as it falls by itself). */
  fingers?: Dir;
  palm?: Dir;
  /** Where the hand goes (the bones follow it), and how far off from there: outwards, up and ahead (units of the picture). */
  to?: Spot;
  off?: Dir;
}

/** Something held (drawn over the hands). */
export type PropId = "book" | "pad" | "fork" | "spoon" | "mug" | "popcorn" | "ladle" | "brush" | "sponge" | "toothbrush" | "dumbbells" | "can" | "phone";

/** A moment of a motion: the arms and legs of someone's right and left side. */
export interface Frame3 {
  right: { arm: Limb3; leg: Limb3 };
  left: { arm: Limb3; leg: Limb3 };
  /** The head: down (+) or up (−), tilted (degrees), turned from where the body faces (−1 … 1). */
  head?: { pitch?: number; roll?: number; yaw?: number };
  /** Eyes shut. */
  shut?: boolean;
  /** The shoulders and hips tilt (degrees), and the trunk leans (units of the picture). */
  shoulders?: number;
  hips?: number;
  lean?: number;
  /** Off the ground (in leg lengths). */
  up?: number;
  /** Turned from the way they face, in degrees to their left (the right of the page), and the shoulders this much further than the hips. */
  turn?: number;
  twist?: number;
  /** What shows from the side: leaning forwards at the shoulders, the chest pushed out, and the hips (units of the picture, − backwards). */
  push?: readonly [lean: number, chest: number, hips: number];
}

/** The whole picture moved as it's put on the page (so a turn or a tumble needs few pictures of its own). */
export interface Whole {
  /** Turned round on the spot, in eighths (to their left). */
  spin?: number;
  /** Tipped over about the hips, in degrees clockwise on the page. */
  tilt?: number;
  /** Lifted off the ground, and moved to the right of the page (in units of the picture: someone is about 330 tall). */
  lift?: number;
  aside?: number;
}

export interface Motion {
  /** How many pictures it takes, and how long once round is (seconds). */
  frames: number;
  secs: number;
  whole?: (t: number) => Whole;
  /** It's always seen from this side, whichever way they face. */
  faces?: Facing;
  /** A moment of it, `t` from 0 to 1. */
  at: (t: number) => Frame3;
  prop?: PropId;
  /** The hips rest on something: they stay where they are, and the legs hang from them. */
  sits?: boolean;
  /** Both hands are on the same thing, this far apart (units of the picture). */
  meet?: number;
  /** The air they move through blows long hair back this far (radians). */
  breeze?: number;
  /** Their hair is thrown about this many times more than usual. */
  flick?: number;
}

const TAU = Math.PI * 2;
const sin = (t: number) => Math.sin(t * TAU);
const cos = (t: number) => Math.cos(t * TAU);
/** 0 → 1 → 0 over a turn. */
const wave = (t: number) => (1 - cos(t)) / 2;
const limb = (a: Way, b: Way, hand?: HandShape): Limb3 => ({ a, b, ...(hand ? { hand } : {}) });
const HANG = limb([2, 10], [7, 3]);
const STAND = limb([1, 3], [0, 2]);
/** Legs of someone sitting: thighs level, shins down. */
const SEAT = limb([86, 7], [2, 3]);
const both = (arm: Limb3, leg: Limb3): { arm: Limb3; leg: Limb3 } => ({ arm, leg });

/** One leg of a walk or a run: straight as it takes the weight, bent as it swings through. */
function stride(t: number, reach: number, bend: number): Limb3 {
  const thigh = reach * cos(t) + bend * 0.12;
  // (the knee bends most just after the foot leaves the ground)
  const u = ((t % 1) + 1) % 1;
  const swing = u > 0.5 ? Math.sin((u - 0.5) * TAU) : 0;
  const flex = 5 + bend * Math.max(0, swing) ** 0.9 + (u < 0.18 ? 0 : 0);
  return limb([thigh, 2], [thigh - flex, 1]);
}
function swingArm(t: number, reach: number, bend: number): Limb3 {
  const upper = -reach * cos(t);
  return limb([upper, 9], [upper + bend + reach * 0.4 * Math.max(0, -cos(t)), 2]);
}
const going = (reach: number, bend: number, arms: number, elbow: number, sway: number): ((t: number) => Frame3) => (t) => ({
  right: both(swingArm(t, arms, elbow), stride(t, reach, bend)),
  left: both(swingArm(t + 0.5, arms, elbow), stride(t + 0.5, reach, bend)),
  hips: sway * sin(t),
  shoulders: -sway * 0.6 * sin(t),
});

const sitting = (right: Limb3, left: Limb3, more: Partial<Frame3> = {}): Frame3 => ({ right: both(right, SEAT), left: both(left, SEAT), ...more });
const standing = (right: Limb3, left: Limb3, more: Partial<Frame3> = {}): Frame3 => ({ right: both(right, STAND), left: both(left, STAND), ...more });
/** Hands resting on the lap. */
const LAP = limb([24, 4], [72, -12]);
/** Both hands out in front at the height of the ribs, holding something between them. */
const HOLD = (up = 0): Limb3 => limb([26 + up * 0.4, 5], [98 + up, -20]);
/** A hand that goes from in front of the chest up to the mouth. */
const TO_MOUTH = (k: number): Limb3 => limb([34 + 26 * k, 12 - 4 * k], [96 + 58 * k, -20 - 10 * k], "fist");

// --- for dancing ---
/** An arm or a leg pointing out to the side, this far above level. */
const aside = (up: number): Way => [up > 0 ? 180 : 0, 90 - Math.abs(up)];
/** A leg with its knee bent this much (0–1), the foot under the hip or `out` to the side. */
const knee = (k: number, out = 5): Limb3 => limb([46 * k + 1, out + 4 * k], [-40 * k, out * 0.8 - 3 * k]);
/** A hand on the hip, the elbow out. */
const ON_HIP = limb([-14, 48], [26, -46], "fist");
/** Moves from one to the other in the time `t` takes to go from `a` to `b`, slowly at both ends. */
const from = (t: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const mixW = (p: Way, q: Way, k: number): Way => [p[0] + (q[0] - p[0]) * k, (p[1] ?? 0) + ((q[1] ?? 0) - (p[1] ?? 0)) * k];
/** Part of the way from one place of an arm or a leg to another. */
const blend = (p: Limb3, q: Limb3, k: number): Limb3 => {
  // (the hand turns with it: from how it's held in one to how it's held in the other)
  const [x, y] = [handDirs(p), handDirs(q)];
  return { ...limb(mixW(p.a, q.a, k), mixW(p.b, q.b, k), k < 0.5 ? p.hand : q.hand), ...(p.palm || q.palm ? { fingers: mixD(x.fingers, y.fingers, k), palm: mixD(x.palm, y.palm, k) } : {}) };
};
/** A hand held in a certain way: which way its fingers point and its palm faces. */
const held = (l: Limb3, hand: HandShape, palm: Dir, fingers?: Dir): Limb3 => ({ ...l, hand, palm, ...(fingers ? { fingers } : {}) });
/** A hand that goes to a place of the body's own. */
const touch = (to: Spot, hand: HandShape, fingers: Dir, palm: Dir, off?: Dir): Limb3 => ({ ...limb([40, 10], [120, -30], hand), to, fingers, palm, ...(off ? { off } : {}) });
/** Thinking: the first finger along the cheek and the chin on the others, and the other hand under that elbow. */
export const AT_CHIN = touch("chin", "chin", [-0.16, 0.98, -0.1], [-0.34, 0, -0.94]);
export const UNDER_ELBOW = touch("elbow", "cup", [-0.98, 0.1, 0.16], [0, 0.55, -0.83]);
/** A hand on the belly (laughing), over the eyes (crying), and beside the mouth (calling out). */
const HOLDS_BELLY = touch("belly", "cup", [-0.98, -0.1, 0.16], [0, 0.05, -1], [7, -3, 0]);
const COVERS_FACE = touch("brow", "flat", [-0.2, 0.97, -0.05], [-0.25, 0, -0.96], [-2, -13, 16]);
const CALLS = touch("mouth", "cup", [-0.16, 0.86, 0.46], [-0.86, 0.1, -0.5], [13, 0, 3]);
/**
 * Hands that clap, `k` apart (0 together, 1 as far as `wide`): one hand's
 * fingers across the other's, palm to palm, as the elbows stay down.
 */
const clapping = (k: number, wide = 15): [Limb3, Limb3] => {
  const [far, high] = [Math.max(0, wide - 15), 4 * k];
  const away: Dir = far ? [0.35, 0.72, 0.6] : [-0.2, 0.72, 0.66];
  const facing: Dir = far ? [-0.7, 0.1, 0.7] : [-0.98, 0.1, 0.2];
  return [
    touch("chest", "flat", mixD([-0.5, 0.82, 0.28], away, k), mixD([-0.62, -0.1, -0.78], facing, k), [8 + wide * k, 2 - high, 4 - far * 0.2 * k]),
    touch("chest", "flat", mixD([-0.5, 0.82, 0.28], away, k), mixD([-0.62, 0.1, 0.78], facing, k), [8 + wide * k, -1 - high, -1 - far * 0.2 * k]),
  ];
};

const M = <T extends Record<string, Motion>>(all: T) => all;

export const MOTIONS = M({
  // Getting about
  stand: { frames: 2, secs: 3.2, at: (t) => standing(limb([2 + 2 * wave(t), 10], [8, 3]), limb([2 + 2 * wave(t), 10], [8, 3]), { hips: 1.6, shoulders: -1 }) },
  walk: { frames: 8, secs: 0.72, at: going(18, 44, 15, 15, 2), breeze: 0.2 },
  run: { frames: 8, secs: 0.52, at: going(32, 80, 32, 72, 2.4), breeze: 0.8 },
  /** Saying hello. */
  wave: { frames: 4, secs: 0.7, at: (t) => standing(limb([60, 58], [168, 16 + 20 * sin(t)], "open"), HANG, { head: { roll: 2 }, shoulders: 2 }) },
  talk: { frames: 4, secs: 1.6, at: (t) => standing(limb([18 + 8 * sin(t), 12], [84 + 20 * sin(t), 6], "open"), limb([10, 12], [60 + 24 * cos(t), 4], "open"), { head: { roll: 2 * sin(t) } }) },

  // Sitting
  sit: { frames: 1, secs: 4, sits: true, at: () => sitting(LAP, LAP) },
  sitRead: { frames: 2, secs: 3.4, sits: true, prop: "book", meet: 17, at: (t) => sitting(HOLD(6), limb([30, 5], [104 + 8 * wave(t), -20]), { head: { pitch: 0.9 } }) },
  sitEat: {
    frames: 6, secs: 2, sits: true, prop: "fork",
    at: (t) => { const k = wave(t) ** 0.8; return sitting(TO_MOUTH(k), limb([28, 8], [82, -14], "fist"), { head: { pitch: 0.7 - 0.5 * k } }); },
  },
  sitSnack: {
    frames: 6, secs: 2.4, sits: true, prop: "popcorn",
    at: (t) => { const k = wave(t); return sitting(TO_MOUTH(k), limb([22, 6], [84, -18]), { head: { pitch: 0.1 } }); },
  },
  sitDrink: { frames: 4, secs: 3, sits: true, prop: "mug", at: (t) => { const k = wave(t) ** 0.6; return sitting(TO_MOUTH(k), LAP, { head: { pitch: 0.2 - 0.5 * k } }); } },
  sitPlay: { frames: 4, secs: 0.6, sits: true, prop: "pad", meet: 17, at: (t) => sitting(HOLD(3 * sin(t)), HOLD(3 * cos(t)), { head: { roll: 2 * sin(t), pitch: 0.1 }, lean: 1.4 * sin(t) }) },
  sitType: { frames: 4, secs: 0.6, sits: true, at: (t) => sitting(limb([26, 6], [86 + 8 * sin(t), -4], "open"), limb([26, 6], [86 - 8 * sin(t), -4], "open"), { head: { pitch: 0.4 } }) },
  sitPiano: { frames: 6, secs: 1.2, sits: true, at: (t) => sitting(limb([32, 10 + 8 * sin(t)], [88 + 8 * sin(t * 2), 4], "open"), limb([32, 10 - 8 * sin(t)], [88 - 8 * sin(t * 2), 4], "open"), { head: { roll: 4 * sin(t), pitch: 0.4 }, lean: 2 * sin(t) }) },
  sitThink: { frames: 2, secs: 2.4, sits: true, at: (t) => sitting(AT_CHIN, limb([26 + 6 * wave(t), 4], [84 + 10 * wave(t), -10]), { head: { pitch: 0.6, roll: 3 } }) },
  sitPhone: { frames: 2, secs: 2, sits: true, prop: "phone", at: (t) => sitting(limb([26, 6], [100 + 4 * wave(t), -16]), LAP, { head: { pitch: 0.9 } }) },
  /** Down on the floor, knees out to the sides. */
  floorSit: { frames: 2, secs: 2.4, sits: true, at: (t) => ({ right: both(limb([30, 6], [76 + 12 * wave(t), -10], "open"), limb([78, 52], [70, -62])), left: both(limb([30, 6], [76 + 12 * wave(1 - t), -10], "open"), limb([78, 52], [70, -62])), head: { pitch: 0.7 } }) },
  swing: { frames: 6, secs: 1.8, sits: true, at: (t) => { const k = sin(t); const leg = limb([82 + 14 * k, 5], [18 + 46 * k, 3]); const arm = limb([98, 14], [158, -4], "fist"); return { right: both(arm, leg), left: both(arm, leg), head: { pitch: -0.3 * k } }; } },
  /** Turning the pedals. */
  pedal: {
    frames: 8, secs: 0.8, sits: true,
    at: (t) => { const leg = (u: number) => limb([62 + 24 * sin(u), 5], [6 - 24 * cos(u) * 0.7 + 8 * sin(u), 2]); const arm = limb([50, 8], [72, 0], "fist"); return { right: both(arm, leg(t)), left: both(arm, leg(t + 0.5)), lean: 0.8 * sin(t) }; },
  },
  row: {
    frames: 8, secs: 1.6, sits: true,
    at: (t) => { const k = wave(t); const leg = limb([112 - 26 * k, 6], [10 + 66 * k, 3]); const arm = limb([78 - 74 * k, 8 + 8 * k], [88 + 6 * k, -4], "fist"); return { right: both(arm, leg), left: both(arm, leg) }; },
  },

  // Standing, busy with something
  cook: { frames: 6, secs: 1.1, prop: "ladle", at: (t) => standing(limb([30 + 6 * sin(t), 12], [86 + 6 * cos(t), -10 + 14 * sin(t)], "fist"), limb([22, 12], [72, -4], "fist"), { head: { pitch: 0.7 } }) },
  scrub: { frames: 4, secs: 0.6, prop: "sponge", at: (t) => standing(limb([26 + 8 * sin(t), 8], [78 + 6 * sin(t), -14]), limb([26 - 8 * sin(t), 8], [78 - 6 * sin(t), -14]), { head: { pitch: 0.8 } }) },
  /** Pressing buttons, knobs and keys. */
  press: { frames: 4, secs: 0.6, at: (t) => standing(limb([28, 8], [90 + 10 * sin(t), -6], "open"), limb([28, 8], [90 - 10 * sin(t), -6], "open"), { head: { pitch: 0.4 }, hips: 1.4 * sin(t), shoulders: -sin(t) }) },
  look: { frames: 2, secs: 2.6, at: (t) => standing(AT_CHIN, UNDER_ELBOW, { head: { roll: 3, pitch: 0.2 * wave(t) } }) },
  reach: { frames: 4, secs: 1.4, at: (t) => { const k = wave(t); return standing(limb([20 + 60 * k, 8], [60 + 40 * k, -4], "open"), HANG, { head: { pitch: 0.2 } }); } },
  eat: { frames: 6, secs: 1.8, prop: "spoon", at: (t) => { const k = wave(t) ** 0.8; return standing(TO_MOUTH(k), limb([24, 8], [96, -28]), { head: { pitch: 0.6 - 0.4 * k } }); } },
  drink: { frames: 4, secs: 2.6, prop: "mug", at: (t) => { const k = wave(t) ** 0.6; return standing(TO_MOUTH(k), HANG, { head: { pitch: 0.2 - 0.5 * k } }); } },
  read: { frames: 2, secs: 3.4, prop: "book", meet: 17, at: (t) => standing(HOLD(4), limb([28, 5], [102 + 8 * wave(t), -20]), { head: { pitch: 0.9 }, hips: 2 }) },
  brush: { frames: 4, secs: 0.5, prop: "toothbrush", at: (t) => standing(limb([56, 26 + 4 * sin(t)], [150, -38], "fist"), limb([22, 10], [70, -6], "fist"), { head: { pitch: -0.1, roll: 1.4 * sin(t) } }) },
  shampoo: { frames: 4, secs: 0.7, at: (t) => standing(limb([96 + 6 * sin(t), 62], [178, -52 + 8 * sin(t)], "open"), limb([96 - 6 * sin(t), 62], [178, -52 - 8 * sin(t)], "open"), { head: { roll: 3 * sin(t), pitch: -0.2 }, shut: true }) },
  paint: { frames: 6, secs: 1.8, prop: "brush", at: (t) => standing(limb([54 + 10 * sin(t), 10], [104 + 16 * cos(t), -6 + 14 * sin(t)], "fist"), limb([20, 8], [84, -20]), { head: { roll: 2 * sin(t) } }) },
  water: { frames: 2, secs: 1.6, prop: "can", at: (t) => standing(limb([30, 8], [70 + 8 * wave(t), -6], "fist"), HANG, { head: { pitch: 0.7 } }) },
  hammer: { frames: 6, secs: 0.8, at: (t) => { const k = wave(t); return standing(limb([44 + 50 * k, 12], [92 + 66 * k, -4], "fist"), limb([26, 8], [78, -8], "fist"), { head: { pitch: 0.6 } }); } },

  chop: { frames: 4, secs: 0.45, at: (t) => { const k = wave(t); return standing(limb([28 + 14 * k, 8], [84 + 20 * k, -14], "fist"), limb([26, 8], [80, -18]), { head: { pitch: 0.8 } }); } },
  /** A controller in both hands, on their feet. */
  play: { frames: 4, secs: 0.6, prop: "pad", meet: 17, at: (t) => standing(HOLD(3 * sin(t)), HOLD(3 * cos(t)), { head: { roll: 2 * sin(t), pitch: 0.2 }, hips: 1.6 * sin(t), shoulders: -sin(t) }) },
  /** Hands held out to something warm. */
  warm: { frames: 2, secs: 2.4, at: (t) => standing(limb([34 + 4 * wave(t), 8], [82 + 6 * wave(t), 2], "open"), limb([34 + 4 * wave(t), 8], [82 + 6 * wave(t), 2], "open"), { head: { pitch: 0.3 } }) },
  hair: { frames: 4, secs: 1.1, at: (t) => standing(limb([92, 58], [170 - 26 * wave(t), -44 + 10 * wave(t)], "fist"), HANG, { head: { roll: 3, pitch: 0.1 } }) },
  hug: { frames: 2, secs: 1.8, at: (t) => standing(limb([30, 14], [106, -58]), limb([26, 14], [98, -58]), { head: { roll: 5 * sin(t / 2), pitch: 0.4 }, hips: 2 * cos(t) }) },
  knit: { frames: 4, secs: 0.7, sits: true, meet: 9, at: (t) => sitting(limb([24 + 4 * sin(t), 6], [88 + 8 * sin(t), -14], "fist"), limb([24 - 4 * sin(t), 6], [88 - 8 * sin(t), -14], "fist"), { head: { pitch: 0.8 } }) },

  // Exercise
  curl: { frames: 6, secs: 1.5, prop: "dumbbells", at: (t) => standing(limb([6, 12], [18 + 122 * wave(t), 6], "fist"), limb([6, 12], [18 + 122 * wave(t + 0.5), 6], "fist"), {}) },
  skip: { frames: 6, secs: 0.6, at: (t) => { const k = Math.max(0, sin(t)); const leg = limb([22 * k, 2], [-18 * k, 1]); const arm = limb([10, 24], [40 + 14 * sin(t), 44], "fist"); return { right: both(arm, leg), left: both(arm, leg), up: 0.12 * k }; } },
  bounce: { frames: 8, secs: 1.1, at: (t) => { const k = Math.max(0, sin(t)); const low = Math.max(0, -sin(t)); const leg = limb([44 * low + 14 * k, 6 + 10 * k], [-38 * low - 20 * k, 4]); const arm = limb([60 * k + 10, 26 + 50 * k], [110 * k + 20, 30], "open"); return { right: both(arm, leg), left: both(arm, leg), up: 0.62 * k }; } },
  punch: { frames: 6, secs: 0.7, at: (t) => { const a = Math.max(0, sin(t)); const b = Math.max(0, -sin(t)); return { right: both(limb([34 + 54 * a, 10], [140 - 50 * a, -10], "fist"), limb([-10, 5], [-16, 3])), left: both(limb([34 + 54 * b, 10], [140 - 50 * b, -10], "fist"), limb([16, 5], [2, 3])), head: { pitch: 0.2 }, lean: 1.5 * (a - b) }; } },
  yoga: {
    frames: 4, secs: 8,
    // a sun salute, a warrior and a tree
    at: (t) => {
      const i = Math.min(3, Math.floor(t * 4));
      const up = limb([176, 12], [178, -14], "open");
      const aside = limb([88, 74], [90, 80], "open");
      if (i === 0) return standing(up, up, { head: { pitch: -0.5 } });
      if (i === 1) return { right: both(aside, limb([10, 24], [-6, 10])), left: both(aside, limb([-8, 34], [-10, 30])) };
      if (i === 2) return { right: both(limb([40, 6], [128, -34], "open"), STAND), left: both(limb([40, 6], [128, -34], "open"), limb([40, 58], [-28, -62])), head: { pitch: 0.2 }, shut: true };
      return { right: both(up, STAND), left: both(up, limb([40, 58], [-28, -62])) };
    },
  },
  climb: { frames: 6, secs: 1.6, at: (t) => { const k = wave(t); const arm = (u: number) => limb([120 + 40 * u, 24], [166, -6 + 10 * u], "fist"); const leg = (u: number) => limb([20 + 56 * u, 16], [-8 - 30 * u, 6]); return { right: both(arm(k), leg(1 - k)), left: both(arm(1 - k), leg(k)), head: { pitch: -0.7 } }; } },
  /** Arms out, one foot in front of the other. */
  balance: { frames: 8, secs: 1.6, at: (t) => ({ ...going(16, 34, 0, 0, 3)(t), right: both(limb([90, 78 + 6 * sin(t)], [92, 80 + 8 * sin(t)], "open"), stride(t, 16, 34)), left: both(limb([90, 78 - 6 * sin(t)], [92, 80 - 8 * sin(t)], "open"), stride(t + 0.5, 16, 34)) }) },
  // Dancing
  /** Weight from foot to foot, knees giving on every beat, arms swinging across. */
  dance: {
    frames: 8, secs: 1.2,
    at: (t) => { const s = sin(t); const b = 0.18 + 0.34 * wave(t * 2); const arm = (u: number) => limb([30 + 34 * u, 40 + 12 * u], [116 + 34 * u, -26 + 20 * u], "fist"); const leg = (u: number) => limb([34 * b, 9 + 22 * Math.max(0, u)], [-30 * b, 8 - 26 * Math.max(0, u)]); return { right: both(arm(s), leg(-s)), left: both(arm(-s), leg(s)), turn: 30 * s, twist: -22 * s, hips: 7 * s, shoulders: -7 * s, lean: 4 * s, push: [0, 1.6 * wave(t * 2), -1.2 * wave(t * 2)], head: { yaw: -0.3 * s, roll: 5 * s, pitch: 0.12 * cos(t * 2) } }; },
    whole: (t) => ({ aside: 9 * sin(t) }),
  },
  /** A step out, the other foot in, and a clap. */
  stepClap: {
    frames: 8, secs: 1.3,
    at: (t) => {
      const s = sin(t);
      const out = Math.abs(s);
      const [arm, other] = clapping(out, 74);
      return { right: both(arm, limb([12 * (1 - out), 4 + 24 * Math.max(0, -s)], [-10 * (1 - out), 2 + 22 * Math.max(0, -s)])), left: both(other, limb([12 * (1 - out), 4 + 24 * Math.max(0, s)], [-10 * (1 - out), 2 + 22 * Math.max(0, s)])), turn: 38 * s, twist: -14 * s, hips: -4 * s, shoulders: 4 * s, head: { roll: -5 * s, yaw: -0.4 * s, pitch: 0.12 * (1 - out) } };
    },
    whole: (t) => ({ aside: 22 * sin(t) }),
  },
  /** Up to the sky on one side, down across on the other. */
  skyPoint: {
    frames: 8, secs: 1.5,
    at: (t) => {
      const k = t < 0.5 ? from(t, 0, 0.18) : 1 - from(t, 0.5, 0.68);
      const s = 2 * k - 1;
      return { right: both(blend(limb([34, -30], [44, -46], "fist"), limb([180, 48], [180, 40], "open"), k), limb([4 + 20 * k, 17], [-18 * k, 12])), left: both(ON_HIP, limb([4 + 16 * (1 - k), 15], [-14 * (1 - k), 11])), turn: -34 * s, twist: 26 * s, hips: -7 * s, shoulders: -6 * s, lean: -2 * s, push: [0, 2 * k, 1.5 * (1 - k)], head: { roll: -5 * s, yaw: -0.5 * s, pitch: -0.45 * k } };
    },
  },
  /** Low on both feet, knees one way and arms the other. */
  twist: {
    frames: 8, secs: 0.9,
    at: (t) => { const s = sin(t); const low = 0.62 + 0.14 * cos(t * 2); return { right: both(limb([26, 26 - 18 * s], [92, -14 - 34 * s], "fist"), limb([44 * low, 9 + 17 * s], [-42 * low, 4 - 8 * s])), left: both(limb([26, 26 + 18 * s], [92, -14 + 34 * s], "fist"), limb([44 * low, 9 - 17 * s], [-42 * low, 4 + 8 * s])), turn: 40 * s, twist: -62 * s, hips: 4 * s, shoulders: -4 * s, lean: -2 * s, head: { roll: 4 * s, yaw: 0.3 * s, pitch: 0.1 } }; },
  },
  /** One stiff place, then the next. */
  robot: {
    frames: 8, secs: 2.6,
    at: (t) => {
      const i = Math.min(7, Math.floor(t * 8 + 0.001));
      const [flat, up, down] = [limb([4, 82], [90, 4], "open"), limb([4, 84], [180, 4], "open"), limb([4, 84], [2, 4], "open")];
      const side = limb([2, 9], [90, 2], "open");
      const [a, b] = ([[down, up], [flat, up], [up, flat], [down, up], [side, down], [side, side], [flat, flat], [down, flat]] as const)[i];
      return { right: both(a, limb([i === 4 ? 24 : 2, 5], [i === 4 ? -22 : 0, 4])), left: both(b, limb([i === 1 ? 24 : 2, 5], [i === 1 ? -22 : 0, 4])), turn: [0, 45, 45, 90, 45, 0, -45, -45][i], twist: [0, 0, 30, 0, -30, 0, 0, 30][i], head: { yaw: [0, 0.7, 0.4, -0.8, -0.7, 0, 0, -0.7][i], roll: [0, 0, 6, 6, 0, 0, -6, 0][i] } };
    },
  },
  /** A ripple from one hand through the shoulders to the other. */
  armWave: {
    frames: 12, secs: 1.5,
    at: (t) => { const e = (k: number) => 30 * sin(t - k * 0.13); return { right: both(limb(aside(e(1) + 4), aside(e(0)), "open"), knee(0.16 + 0.1 * wave(t), 9)), left: both(limb(aside(e(3) + 4), aside(e(4)), "open"), knee(0.16 + 0.1 * wave(t), 9)), shoulders: 6 * sin(t - 0.26), hips: -3 * sin(t - 0.26), lean: 2.5 * cos(t - 0.26), turn: 16 * cos(t), twist: 14 * cos(t - 0.1), push: [0, 2.4 * sin(t - 0.26), 0], head: { roll: 6 * sin(t - 0.3), yaw: 0.6 * cos(t) } }; },
  },
  /** A whole turn on one foot, out of open arms and back into them. */
  spinTurn: {
    frames: 12, secs: 1.5,
    at: (t) => {
      const k = Math.min(from(t, 0.08, 0.2), 1 - from(t, 0.86, 0.98));
      const arm = blend(limb(aside(-6), aside(10), "open"), limb([36, 14], [116, -58], "fist"), Math.round(k * 3) / 3);
      return k > 0.9 ? { right: both(arm, limb([22, 4], [-30, 3])), left: both(arm, STAND) } : { right: both(arm, knee(0.3, 13)), left: both(arm, knee(0.3, 13)) };
    },
    whole: (t) => ({ spin: Math.round(8 * Math.min(1, Math.max(0, (t - 0.17) / 0.66))) % 8 }),
  },
  /** On their toes, arms in a ring overhead, turning. */
  pirouette: {
    frames: 14, secs: 2.1,
    at: (t) => {
      const ring = limb([172, 42], [180, -40], "relaxed");
      if (t < 0.2 || t > 0.93) return { right: both(limb([40, 34], [66, -30], "relaxed"), limb([42, 34], [-34, -20])), left: both(limb(aside(-4), aside(-8), "open"), limb([42, 34], [-34, -20])), head: { roll: 3, yaw: 0.3 } };
      return { right: both(ring, limb([30, 62], [-26, -64])), left: both(ring, limb([0, 1], [0, 1])), up: 0.05, head: { pitch: -0.25 } };
    },
    whole: (t) => ({ spin: t < 0.2 ? 0 : Math.round((t - 0.2) * 14 * 0.8) % 8 }),
  },
  /** A hop and a kick, one leg and the other. */
  highKick: {
    frames: 8, secs: 1.2,
    at: (t) => {
      const u = (t * 2) % 1;
      const k = Math.max(0, sin(u * 0.5)) ** 1.4;
      const kick = u < 0.2 ? knee(0.3, 8) : u < 0.3 ? limb([64, 34], [-30, 6]) : limb(aside(-86 + 74 * k), aside(-88 + 79 * k));
      const stand = knee(0.16 * wave(u), 3);
      const first = t < 0.5;
      return { right: both(ON_HIP, first ? kick : stand), left: both(ON_HIP, first ? stand : kick), hips: (first ? 1 : -1) * 7 * k, turn: (first ? 1 : -1) * 34, twist: (first ? -1 : 1) * 20 * k, lean: (first ? 1 : -1) * 6 * k, head: { pitch: -0.15, yaw: (first ? -0.5 : 0.5), roll: (first ? 4 : -4) * k }, up: 0.035 * wave(u) };
    },
  },
  /** Quick little steps forward and back, hips leading. */
  hipStep: {
    frames: 8, secs: 1,
    at: (t) => { const s = sin(t); const c = cos(t); const arm = (u: number) => limb([10 - 16 * u, 44 + 6 * u], [86 + 30 * u, -8 + 34 * u], "open"); const leg = (step: number, low: number) => limb([14 + 24 * step + 26 * low, 8 + 14 * low], [-6 + 8 * step - 40 * low, 4 - 16 * low]); return { right: both(arm(c), leg(s, Math.max(0, c))), left: both(arm(-c), leg(-s, Math.max(0, -c))), turn: 42 * c, twist: -26 * c, push: [0, 1.6 * Math.abs(s), 2.5 * c], hips: 11 * c, shoulders: -7 * c, lean: -3 * c, head: { roll: -5 * c, yaw: 0.3 * s } }; },
    whole: (t) => ({ aside: -9 * cos(t) }),
  },
  /** Wide and low, elbows swinging over the knees. */
  lowBounce: {
    frames: 8, secs: 1.1,
    at: (t) => { const s = sin(t); const b = 0.55 + 0.3 * wave(t * 2); return { right: both(limb([44, 24 + 26 * s], [80, -36 + 44 * s], "fist"), limb([50 * b, 27], [-34 * b, 6])), left: both(limb([44, 24 - 26 * s], [80, -36 - 44 * s], "fist"), limb([50 * b, 27], [-34 * b, 6])), turn: 28 * s, twist: 24 * s, hips: -3 * s, shoulders: 8 * s, lean: 5 * s, push: [4 + 3 * wave(t * 2), 0, -4], head: { roll: 6 * s, pitch: 0.4 * wave(t * 2), yaw: 0.3 * s } }; },
  },
  /** Shoulders quick, everything else slow. */
  shimmy: {
    frames: 8, secs: 1,
    at: (t) => { const s = sin(t * 2); const k = 0.2 + 0.4 * wave(t); const arm = (u: number) => limb([14 + 10 * u, 46], [54 + 16 * u, 30], "open"); return { right: both(arm(s), knee(k, 9)), left: both(arm(-s), knee(k, 9)), turn: 34 * sin(t), twist: 20 * s, shoulders: 9 * s, hips: -2 * s, lean: 3 * sin(t), push: [-1.5, 2 * Math.abs(s), 0], head: { roll: 5 * sin(t), pitch: -0.2, yaw: -0.4 * sin(t) } }; },
  },
  /** Strumming nothing at all, very hard. */
  airGuitar: {
    frames: 8, secs: 0.9, flick: 1.5,
    at: (t) => { const s = sin(t * 2); const b = 0.4 + 0.16 * wave(t); return { right: both(limb([14, 30], [66 + 22 * s, -46 - 6 * s], "fist"), limb([44 * b, 20], [-36 * b, 9])), left: both(limb([46, 52], [118 + 5 * sin(t), 12], "fist"), limb([44 * b, 20], [-36 * b, 9])), turn: 32 + 14 * sin(t), twist: 8 * sin(t), shoulders: -7, hips: 4, lean: -3 + 2 * sin(t), push: [-3 + 7 * wave(t * 2), 0, 3], head: { pitch: 0.95 * wave(t * 2) - 0.25, roll: -6 + 8 * sin(t) } }; },
  },
  /** Out into a star and back in, off the ground between. */
  starJump: {
    frames: 8, secs: 0.8,
    at: (t) => { const k = wave(t); const arm = limb([180 * +(k > 0.5), 10 + 78 * (1 - Math.abs(2 * k - 1)) + 22 * Math.max(0, 2 * k - 1)], [180 * +(k > 0.42), 10 + 70 * (1 - Math.abs(2 * k - 1)) + 14 * Math.max(0, 2 * k - 1)], "open"); const leg = limb([14 * wave(t * 2 + 0.5), 3 + 24 * k], [-12 * wave(t * 2 + 0.5), 2 + 22 * k]); return { right: both(arm, leg), left: both(arm, leg), up: 0.1 * wave(t * 2) }; },
  },
  /** Over on the hands to one side, and back again. */
  cartwheel: {
    frames: 24, secs: 2.8, faces: 0,
    at: (t) => {
      const u = (t * 2) % 1;
      const k = Math.min(from(u, 0.02, 0.14), 1 - from(u, 0.86, 0.98));
      const at3 = Math.round(k * 2) / 2;
      const leg = limb([0, 3 + 31 * at3], [0, 2 + 31 * at3]);
      const arm = at3 === 0 ? HANG : at3 < 1 ? limb(aside(4), aside(10), "open") : limb([180, 24], [180, 16], "open");
      return { right: both(arm, leg), left: both(arm, leg) };
    },
    whole: (t) => {
      const u = (t * 2) % 1;
      const way = t < 0.5 ? 1 : -1;
      const k = Math.min(1, Math.max(0, (u - 0.12) / 0.74));
      // (upside down they stand on their hands, which reach further than their feet)
      return { tilt: way * 360 * k, lift: 35 * Math.sin(k * Math.PI) ** 0.35, aside: way * (-95 + 190 * k) };
    },
  },
  /** Down, up, over backwards, and landed. */
  backflip: {
    frames: 14, secs: 1.7, faces: 2,
    at: (t) => {
      if (t < 0.13 || t > 0.93) return standing(limb([6, 9], [14, 4]), limb([6, 9], [14, 4]));
      if (t < 0.27) return { right: both(limb([-38, 10], [-30, 6], "fist"), knee(1, 5)), left: both(limb([-38, 10], [-30, 6], "fist"), knee(1, 5)), head: { pitch: 0.2 } };
      if (t < 0.38) return { right: both(limb([170, 8], [174, 2], "open"), STAND), left: both(limb([170, 8], [174, 2], "open"), STAND), head: { pitch: -0.4 } };
      if (t < 0.74) return { right: both(limb([44, 8], [70, -6], "fist"), limb([112, 6], [-24, 3])), left: both(limb([44, 8], [70, -6], "fist"), limb([112, 6], [-24, 3])), head: { pitch: 0.3 } };
      return { right: both(limb([72, 12], [84, 4], "open"), knee(0.85, 6)), left: both(limb([72, 12], [84, 4], "open"), knee(0.85, 6)) };
    },
    whole: (t) => { const k = Math.min(1, Math.max(0, (t - 0.33) / 0.42)); return { tilt: -360 * (k * k * (3 - 2 * k)), lift: 150 * Math.sin(k * Math.PI) ** 0.9 }; },
  },

  /** Side on: a ripple from the head down through the chest and the hips to the knees, and up again. */
  bodyRoll: {
    frames: 12, secs: 1.8,
    at: (t) => {
      const e = (k: number) => sin(t - k);
      const low = 0.26 + 0.24 * wave(t - 0.42);
      const arm = (u: number) => limb([-6 + 16 * e(0.2) + u, 16], [30 + 14 * e(0.28) + u, 6], "open");
      return { right: both(arm(4), limb([46 * low + 6, 4], [-40 * low + 2, 3])), left: both(arm(-4), limb([46 * low - 5, 5], [-40 * low - 8, 3])), turn: 72 + 8 * sin(t), twist: 8 * e(0.1), push: [5 * e(0.02), 5.4 * e(0.14), 6 * e(0.32)], head: { pitch: 0.55 * sin(t + 0.06), yaw: -0.35 } };
    },
  },
  /** Head down, hair over, and thrown up and back. */
  hairFlip: {
    frames: 14, secs: 1.9, flick: 2,
    at: (t) => {
      const down = from(t, 0.02, 0.28) * (1 - from(t, 0.36, 0.48));
      const back = from(t, 0.38, 0.52) * (1 - from(t, 0.66, 0.94));
      const arm = (u: number) => blend(limb([20 + 30 * down + u, 20], [38 + 34 * down + u, -6], "open"), limb([-30 + u, 34], [-8, 18], "open"), back);
      const legs = (u: number) => limb([4 + 34 * down + u, 9], [-32 * down + u * 0.4, 6]);
      return { right: both(arm(6), legs(9)), left: both(arm(-6), legs(-9)), turn: 70 - 14 * back, twist: -10 * down - 8 * back, push: [30 * down - 9 * back, 6 * back, -9 * down + 5 * back], head: { pitch: 1.15 * down - 1.05 * back, roll: 10 * back - 4 * down, yaw: -0.35 }, shut: down > 0.4 };
    },
  },
  /** Nodding along, the chin and one shoulder leading, first to one side and then the other. */
  headBop: {
    frames: 8, secs: 1.5, flick: 1.5,
    at: (t) => {
      const s = Math.sign(sin(t + 0.001)) * Math.abs(sin(t)) ** 0.5;
      const beat = wave(t * 4);
      const arm = (u: number) => limb([16 + 14 * u * beat, 16], [74 + 22 * u * beat, -18], "fist");
      return { right: both(arm(1), knee(0.16 + 0.16 * beat, 8)), left: both(arm(-1), knee(0.16 + 0.16 * beat, 8)), turn: 40 * s, twist: 12 * s, shoulders: 5 * s * beat, push: [1 + 3 * beat, 0, -1.5], head: { pitch: 0.6 * beat - 0.14, roll: -7 * s, yaw: -0.25 * s } };
    },
  },
  /** One shoulder up and round, then the other. */
  shoulderRoll: {
    frames: 8, secs: 1.4,
    at: (t) => {
      const [s, c] = [sin(t), cos(t)];
      const arm = (u: number) => limb([-12 * u + 4, 14 + 4 * u], [10 + 14 * u, 4], "relaxed");
      return { right: both(arm(s), knee(0.14 + 0.1 * wave(t * 2), 8)), left: both(arm(-s), knee(0.14 + 0.1 * wave(t * 2), 8)), turn: 34 * c, twist: 26 * s, shoulders: 11 * s, hips: -5 * s, lean: -3 * s, push: [2 * c, 3 * Math.max(0, c), 0], head: { roll: -8 * s, yaw: -0.5 * c, pitch: -0.12 } };
    },
  },
  /** Walking forwards, going backwards: one foot flat and sliding back, the other up on its toes. */
  backslide: {
    frames: 8, secs: 1.3,
    at: (t) => {
      const foot = (u: number) => { const k = ((u % 1) + 1) % 1; return k < 0.5 ? limb([16 - 64 * k, 2], [14 - 60 * k, 1]) : limb([-16 + 90 * (k - 0.5) , 2], [-52 + 128 * (k - 0.5), 1]); };
      const arm = (u: number) => limb([14 * sin(u), 8], [34 + 16 * sin(u), 3], "relaxed");
      return { right: both(arm(t + 0.5), foot(t)), left: both(arm(t), foot(t + 0.5)), turn: 84, twist: 7 * sin(t), push: [2.4, 0, 0], head: { pitch: 0.34 + 0.18 * wave(t * 2), yaw: -0.1 }, shoulders: 2 * sin(t) };
    },
    whole: (t) => ({ aside: 6 * sin(t) }),
  },
  /** Forward and back in small steps, the hips always moving, then under their own arm and round. */
  salsa: {
    frames: 16, secs: 2.6,
    at: (t) => {
      const u = (t * 2) % 1;
      const [s, c] = [sin(u), cos(u)];
      const round = from(t, 0.54, 0.94);
      const arm = (k: number) => limb([20 - 10 * k, 24], [88 + 14 * k, -6], "open");
      // (an arm overhead goes up past the ear, not across the face)
      const up = limb([200, 30], [184, -16], "open");
      const lead = t > 0.5 ? 1 : 0;
      return { right: both(blend(arm(s), up, lead), limb([20 * s + 10 * Math.max(0, c), 5], [2 * s - 24 * Math.max(0, c), 3])), left: both(arm(-s), limb([-20 * s + 10 * Math.max(0, -c), 5], [-4 * s - 24 * Math.max(0, -c), 3])), turn: 40 + 26 * c * (1 - round) + 360 * round, twist: -24 * c, hips: 9 * c, shoulders: -6 * c, push: [0, 1.4, 2 * s], head: { yaw: -0.4 * c, roll: 4 * c } };
    },
  },
  /** Long, low steps, side on, and a snap of the head. */
  tango: {
    frames: 12, secs: 3,
    at: (t) => {
      const k = from(t, 0.04, 0.3) - from(t, 0.54, 0.8);
      const way = t < 0.5 ? 1 : -1;
      const deep = wave(t * 2) ** 0.7;
      const [ahead, behind] = [limb([12 + 34 * deep, 3], [4 - 10 * deep, 2]), limb([-8 - 26 * deep, 3], [-14 - 40 * deep, 2])];
      const [out, held] = [limb([92, 14], [96, 4], "open"), limb([54, 34], [112, -52], "open")];
      return { right: both(way > 0 ? held : out, way > 0 ? behind : ahead), left: both(way > 0 ? out : held, way > 0 ? ahead : behind), turn: 80 * (2 * k - 1), twist: 8 * way, push: [-2.4, 2.4, 0], head: { yaw: (t % 0.5 < 0.36 ? 0.5 : -1.6) * way, pitch: -0.18 }, lean: 1.5 * way };
    },
    whole: (t) => ({ aside: 13 * Math.sin(t * TAU - 0.6) }),
  },
  /** Round and round the floor, holding a partner who isn't there; up on the toes and down. */
  waltz: {
    frames: 16, secs: 3.4,
    at: (t) => {
      const rise = wave(t * 3);
      const s = sin(t * 1.5);
      return { right: both(limb([62, 40], [104, -44], "open"), limb([16 * s, 4], [8 * s - 10 * (1 - rise), 3])), left: both(limb([64, 60], [82, 40], "open"), limb([-16 * s, 4], [-14 * s - 10 * (1 - rise), 3])), turn: 360 * t, twist: 5 * s, up: 0.03 * rise, shoulders: 4 * s, push: [-3, 1.6, 0], head: { yaw: 0.6, roll: -6, pitch: -0.14 }, shut: rise > 0.8 };
    },
    whole: (t) => ({ aside: 16 * sin(t) }),
  },
  /** Fists rolling round each other, down one side and up the other. */
  discoRoll: {
    frames: 12, secs: 1.8,
    at: (t) => {
      const side = sin(t);
      const roll = (u: number) => limb([40 + 9 * cos(t * 4 + u) + 16 * side, 14], [92 + 14 * sin(t * 4 + u) + 34 * side, -42], "fist");
      return { right: both(roll(0), knee(0.24 + 0.2 * wave(t * 2), 9)), left: both(roll(0.5), knee(0.24 + 0.2 * wave(t * 2), 9)), turn: 56 * side, twist: 10 * side, hips: 8 * sin(t * 2), shoulders: -5 * side, push: [2 - 4 * side, 1, 2 * cos(t * 2)], head: { yaw: -0.4 * side, pitch: -0.2 * side, roll: 4 * side } };
    },
  },
  /** From one pose straight into the next, each from another side. */
  strikePoses: {
    frames: 10, secs: 4,
    at: (t) => {
      const i = Math.min(4, Math.floor(t * 5 + 0.001));
      // (a small give as each one lands)
      const k = (t * 5) % 1 < 0.45 ? 1 : 0;
      const frame = limb([150, 44], [178, -62], "open");
      const P: Frame3[] = [
        { right: both(ON_HIP, limb([2, 5], [0, 3])), left: both(frame, limb([26, 12], [-24, 2])), turn: 38, twist: -20, hips: 8, shoulders: -7, push: [-2, 3, 2], head: { yaw: -0.8, roll: -6, pitch: -0.1 } },
        { right: both(limb([204, 22], [190, 2], "open"), limb([-14, 4], [-18, 2])), left: both(limb([-30, 20], [-34, 10], "open"), limb([24, 4], [4, 2])), turn: 86, twist: -8, push: [-6, 5, 3], head: { pitch: -0.7, yaw: -0.1 } },
        { right: both(ON_HIP, limb([6, 14], [0, 8])), left: both(limb([10, 14], [30, 2], "relaxed"), limb([-4, 6], [-10, 4])), turn: 142, twist: -26, hips: -7, shoulders: 6, head: { yaw: -1.4, roll: 6 } },
        { right: both(limb([104, 40], [176, -70], "open"), limb([40, 22], [-34, 6])), left: both(limb(aside(2), aside(6), "open"), limb([40, 24], [-34, 6])), turn: -42, twist: 18, lean: -4, push: [4, 0, -5], head: { yaw: 0.7, roll: 8, pitch: 0.15 } },
        { right: both(limb([-20, 40], [36, -36], "fist"), limb([30, 6], [-20, 0])), left: both(limb([-20, 40], [36, -36], "fist"), limb([-8, 6], [-12, 3])), turn: -78, twist: 14, push: [-5, 5, 0], head: { yaw: 0.5, pitch: -0.25, roll: -3 } },
      ];
      const p = P[i];
      return { ...p, up: 0, ...(k ? { lean: (p.lean ?? 0) + 1.2, head: { ...p.head, roll: (p.head?.roll ?? 0) * 0.5 } } : {}) };
    },
  },
  /** A kick in front, a kick behind, the arms swinging the other way. */
  charleston: {
    frames: 8, secs: 1.1,
    at: (t) => {
      const s = sin(t);
      const kick = limb([42 * Math.max(0, s) - 34 * Math.max(0, -s), 4], [20 * Math.max(0, s) - 74 * Math.max(0, -s) - 6, 2]);
      const stand = knee(0.18 + 0.14 * wave(t * 2), 4);
      const arm = (u: number) => limb([44 * u, 14], [44 * u + 44, 4], "open");
      return { right: both(arm(-s), kick), left: both(arm(s), stand), turn: 58, twist: -20 * s, push: [-4 * s + 2, 0, 1.5 * s], shoulders: 4 * s, head: { pitch: 0.12 * s, yaw: -0.5, roll: 4 * s }, up: 0.02 * wave(t * 2) };
    },
  },
  /** Running on the spot, the feet sliding under them. */
  shuffle: {
    frames: 8, secs: 0.9,
    at: (t) => {
      const leg = (u: number) => { const k = ((u % 1) + 1) % 1; return k < 0.5 ? limb([26 - 92 * k * 0.6, 3], [16 - 82 * k * 0.7, 2]) : limb([-2 + 72 * Math.sin((k - 0.5) * TAU) , 5], [-34 * Math.sin((k - 0.5) * TAU) - 14, 2]); };
      const arm = (u: number) => limb([30 * sin(u) + 6, 12], [72 + 28 * sin(u), -8], "fist");
      return { right: both(arm(t + 0.5), leg(t)), left: both(arm(t), leg(t + 0.5)), turn: 66, twist: 14 * sin(t), push: [6, 0, -2], up: 0.03 * wave(t * 2), head: { pitch: 0.2 * wave(t * 2), yaw: -0.4 } };
    },
  },
  /** Heel out, toe back, swapping feet and sides. */
  heelToe: {
    frames: 8, secs: 1.4,
    at: (t) => {
      const u = (t * 2) % 1;
      const way = t < 0.5 ? 1 : -1;
      const out = wave(u);
      const [free, stand] = [limb([14 + 26 * out, 6 + 16 * out], [-14 + 34 * out, 4 + 14 * out]), knee(0.24 * out + 0.06, 5)];
      const arm = (k: number) => limb([20 + 24 * k, 30], [96 + 14 * k, -30], "fist");
      return { right: both(arm(way > 0 ? 0 : out), way > 0 ? free : stand), left: both(arm(way > 0 ? out : 0), way > 0 ? stand : free), turn: -46 * way * out, twist: 34 * way * out, hips: -6 * way * out, shoulders: 6 * way * out, lean: 4 * way * out, head: { yaw: 0.4 * way * out, roll: 6 * way * out, pitch: 0.2 * wave(t * 4) } };
    },
    whole: (t) => ({ aside: 7 * sin(t) }),
  },
  /** A run up, and a long leap with the legs level, one way and then back. */
  leap: {
    frames: 16, secs: 2.6,
    at: (t) => {
      const u = (t * 2) % 1;
      const way = t < 0.5 ? 1 : -1;
      const air = from(u, 0.3, 0.44) * (1 - from(u, 0.68, 0.8));
      const [front, back] = [limb([10 + 68 * air, 4], [-18 + 98 * air, 2]), limb([12 - 74 * air, 4], [-22 - 62 * air, 2])];
      const [reach, trail] = [blend(limb([10, 26], [40, 6], "open"), limb([128, 14], [118, 8], "open"), air), blend(limb([0, 30], [20, 10], "open"), limb([-54, 44], [-62, 30], "open"), air)];
      return { right: both(way > 0 ? trail : reach, way > 0 ? back : front), left: both(way > 0 ? reach : trail, way > 0 ? front : back), turn: 78 * way, push: [2 - 6 * air, 4 * air, 0], head: { pitch: -0.36 * air, yaw: -0.25 * way } };
    },
    whole: (t) => {
      const u = (t * 2) % 1;
      const way = t < 0.5 ? 1 : -1;
      const k = Math.min(1, Math.max(0, (u - 0.32) / 0.44));
      return { lift: 74 * Math.sin(k * Math.PI) ** 0.85, aside: way * (-62 + 124 * from(u, 0.18, 0.84)) };
    },
  },
  /** Tall and arched, arms curling overhead, heels drumming. */
  flamenco: {
    frames: 12, secs: 2.4,
    at: (t) => {
      const [s, c] = [sin(t), cos(t)];
      const stamp = Math.max(0, sin(t * 4)) ** 0.6;
      // (they change over quickly, so neither is long in front of the face)
      const k = Math.min(1, Math.max(0, 0.5 + s * 0.95));
      const [high, low] = [limb([200 + 6 * s, 40], [188, -34 + 14 * s], "open"), limb([-10, 40], [60, -52 - 8 * s], "open")];
      return { right: both(blend(low, high, k), limb([26 * stamp, 4], [-26 * stamp, 2])), left: both(blend(high, low, k), limb([4, 6], [-4, 3])), turn: 62 * c, twist: 26 * s, hips: 6 * s, shoulders: -6 * s, push: [-5, 4.6, 1], head: { yaw: -0.6 * c, pitch: -0.2 + 0.24 * s, roll: 5 * s } };
    },
  },
  /** Back to us, hips swinging, and a look over one shoulder and then the other. */
  overShoulder: {
    frames: 12, secs: 2.4,
    at: (t) => {
      const s = sin(t);
      const hold = Math.sign(s) * Math.abs(s) ** 0.5;
      const arm = (u: number) => blend(limb([-6, 26], [24, 6], "open"), limb([64, 66], [158, 26], "open"), Math.max(0, u));
      return { right: both(arm(-hold), limb([12 + 12 * Math.max(0, s), 8], [-16 * Math.max(0, s), 4])), left: both(arm(hold), limb([12 + 12 * Math.max(0, -s), 8], [-16 * Math.max(0, -s), 4])), turn: 180 - 34 * hold, twist: -30 * hold, hips: 10 * sin(t * 2), shoulders: -6 * hold, head: { yaw: -1.7 * hold, roll: 5 * hold, pitch: -0.08 } };
    },
  },

  // How they feel
  cheer: { frames: 6, secs: 0.8, at: (t) => { const k = wave(t); const arm = limb([176, 34 - 10 * k], [178, 6 + 14 * k], "fist"); const leg = k > 0.3 ? limb([10, 7], [-26 * k, 4]) : knee(0.4 - k, 7); return { right: both(arm, leg), left: both(arm, leg), up: 0.12 * k, head: { pitch: -0.4 } }; } },
  clap: { frames: 4, secs: 0.45, at: (t) => { const k = wave(t); return standing(...clapping(k), { head: { roll: 3 * sin(t) }, hips: 1.4 * sin(t) }); } },
  laugh: { frames: 6, secs: 0.6, at: (t) => { const k = wave(t); return { right: both(HOLDS_BELLY, knee(0.14 + 0.12 * k, 5)), left: both({ ...HOLDS_BELLY, off: [2, 7, 2] }, knee(0.14 + 0.12 * k, 5)), shoulders: 2 * sin(t), lean: 3 * sin(t), up: 0.025 * k, head: { pitch: -0.6 + 0.3 * k, roll: 7 * sin(t) }, shut: true }; } },
  shrug: { frames: 6, secs: 1.8, at: (t) => { const k = wave(t) ** 0.6; const arm = blend(HANG, held(limb([6, 22], [108, 56]), "open", [-0.1, 0.92, -0.2], [0.8, 0.1, 0.5]), k); return standing(arm, arm, { head: { roll: 9 * k, pitch: -0.1 * k }, hips: 1.6 }); } },
  flex: {
    frames: 6, secs: 1.8,
    at: (t) => { const k = 0.5 + 0.5 * Math.sign(sin(t)) * Math.abs(sin(t)) ** 0.4; const big = limb(aside(6), [178, -30], "fist"); const low = limb([20, 44], [84, -70], "fist"); return { right: both(blend(low, big, k), limb([2, 10], [0, 8])), left: both(blend(big, low, k), limb([2, 10], [0, 8])), shoulders: 5 - 10 * k, hips: 4 * k - 2, head: { yaw: 0.9 * (1 - 2 * k), roll: 4 - 8 * k } }; },
  },
  stretch: { frames: 6, secs: 3, at: (t) => { const k = wave(t); const arm = blend(limb([20, 20], [120, -50]), limb([180, 14], [180, -10], "open"), k); return { right: both(arm, limb([1, 4], [-10 * k, 3])), left: both(arm, limb([1, 4], [-10 * k, 3])), up: 0.03 * k, lean: 3 * sin(t), head: { pitch: -0.5 * k, roll: 4 * sin(t) }, shut: k > 0.4 }; } },
  think: { frames: 2, secs: 2.6, faces: 0, at: (t) => standing(AT_CHIN, UNDER_ELBOW, { head: { pitch: 0.1 - 0.4 * wave(t), roll: 5, yaw: 0.3 }, hips: 3, shoulders: -2 }) },
  kiss: { frames: 6, secs: 1.6, faces: 0, at: (t) => { const k = t < 0.4 ? 0 : from(t, 0.4, 0.75); return standing(touch("mouth", "flat", mixD([-0.5, 0.84, -0.2], [0.72, 0.3, 0.62], k), mixD([-0.1, -0.2, -0.97], [-0.36, 0.86, -0.1], k), [42 * k, -24 * k, 16 * k]), ON_HIP, { head: { pitch: -0.1 - 0.15 * k, roll: 6 - 3 * k }, hips: 5, shoulders: -3, shut: t < 0.4 }); } },
  oops: { frames: 4, secs: 2.2, faces: 0, at: (t) => { const k = wave(t); return standing(touch("brow", "flat", [-0.86, 0.5, 0], [0, 0, -1], [0, -2, 6]), HANG, { head: { pitch: 0.7, roll: 4 * sin(t), yaw: 0.25 * sin(t) }, shoulders: 1 + k, shut: true }); } },

  // For the story (components/adventure/film): fishing, getting hurt, being sad, saying sorry…
  /** Both hands on a fishing rod, watching the water. */
  fish: { frames: 4, secs: 2.8, meet: 15, at: (t) => { const k = wave(t); return { right: both(limb([32 + 2 * k, 8], [82 + 4 * k, -10], "fist"), limb([5, 4], [1, 2])), left: both(limb([14 + 2 * k, 9], [70 + 4 * k, -14], "fist"), limb([-3, 4], [-6, 2])), head: { pitch: 0.12, roll: 1.4 * sin(t) } }; } },
  /** Leaning back against a rod with something big on it. */
  haul: { frames: 6, secs: 0.62, meet: 13, breeze: 0.1, at: (t) => { const k = wave(t); return { right: both(limb([44 + 12 * k, 8], [116 + 12 * k, -10], "fist"), limb([34 - 4 * k, 5], [12 - 6 * k, 2])), left: both(limb([26 + 12 * k, 9], [104 + 12 * k, -14], "fist"), limb([2, 5], [-34 - 6 * k, 2])), push: [-9 - 4 * k, 0, 2], head: { pitch: -0.2, roll: 2 * sin(t) }, shoulders: 2 * sin(t) }; } },
  /** Walking with a sore foot: a short, stiff step on it, and a heavy one on the other. */
  limp: { frames: 8, secs: 1.15, breeze: 0.05, at: (t) => { const F = going(13, 34, 12, 20, 3)(t); const sore = Math.max(0, sin(t + 0.5)); return { ...F, left: both(limb([22, 16], [42 + 8 * sin(t), 2]), stride(t + 0.5, 8, 14)), shoulders: 4 * sin(t), hips: -3 * sin(t), push: [2 + 2.4 * sore, 0, 0], head: { pitch: 0.35 + 0.25 * sore, roll: 4 * sin(t) } }; } },
  /** Hopping on one foot, holding the other. */
  hop: { frames: 6, secs: 0.56, breeze: 0.1, at: (t) => { const k = Math.max(0, sin(t / 2 + 0.02)) ** 0.8; return { right: both(limb([44, 10], [74, -22], "fist"), knee(0.26 * (1 - k), 3)), left: both(limb([40, 8], [66, -18], "fist"), limb([88, 14], [16, -34])), up: 0.1 * k, push: [4, 0, -2], head: { pitch: -0.25, roll: 7 * sin(t) }, shoulders: 3 * sin(t), shut: true }; } },
  /** Sitting with one ankle on the other knee, seeing to the foot. */
  sitFoot: { frames: 4, secs: 1.1, sits: true, at: (t) => ({ right: both(limb([34 + 6 * sin(t), 8], [70, -20 + 10 * sin(t)], "fist"), SEAT), left: both(limb([34 - 6 * sin(t), 8], [70, -20 + 10 * cos(t)], "fist"), limb([84, 34], [66, -72])), push: [6, 0, 0], head: { pitch: 0.95, roll: 2 * sin(t) } }) },
  /** Crying into their hands. */
  sob: { frames: 4, secs: 0.9, at: (t) => { const k = Math.abs(sin(t)); return standing(COVERS_FACE, COVERS_FACE, { shoulders: 1.4 * sin(t), push: [3 + 1.6 * k, 0, 0], head: { pitch: 0.75 + 0.15 * k, roll: 3 * sin(t) }, shut: true }); } },
  sitSob: { frames: 4, secs: 0.9, sits: true, at: (t) => { const k = Math.abs(sin(t)); return sitting(COVERS_FACE, COVERS_FACE, { push: [7 + 1.6 * k, 0, 0], head: { pitch: 0.85, roll: 3 * sin(t) }, shut: true }); } },
  /** Sitting with their arms round themselves, looking down. */
  sitSad: { frames: 4, secs: 3.6, sits: true, at: (t) => { const k = wave(t); return sitting(limb([26, 16], [98, -58]), limb([22, 16], [92, -58]), { push: [5 + 1.2 * k, 0, 0], head: { pitch: 0.75 + 0.1 * k, roll: 3 } }); } },
  /** Calling out, hands round their mouth. */
  shout: { frames: 4, secs: 0.8, at: (t) => { const k = wave(t); return standing(CALLS, CALLS, { push: [2.5 + 1.8 * k, 1, 0], head: { pitch: -0.3 - 0.12 * k } }); } },
  /** Sitting with a stick held over a fire. */
  toast: { frames: 4, secs: 2.4, sits: true, at: (t) => sitting(limb([50 + 3 * sin(t), 6], [92 + 5 * sin(t), -2], "fist"), LAP, { head: { pitch: 0.3, roll: 1.6 * sin(t) }, push: [3, 0, 0] }) },
  /** Sitting in a boat with a hand on the tiller behind them. */
  steer: { frames: 4, secs: 3, sits: true, at: (t) => sitting(limb([-26 + 3 * sin(t), 26], [-6 + 4 * sin(t), 16], "fist"), LAP, { head: { pitch: -0.05, roll: 1.2 * sin(t) }, lean: sin(t) }) },
  /** Sitting with a rod out over the side. */
  sitFish: { frames: 4, secs: 2.6, sits: true, meet: 15, at: (t) => sitting(limb([32, 8], [84 + 4 * sin(t), -10], "fist"), limb([18, 9], [74 + 4 * sin(t), -14], "fist"), { head: { pitch: 0.1, roll: 1.4 * sin(t) } }) },
  /** Sitting with both arms up: hooray. */
  sitCheer: { frames: 4, secs: 0.8, sits: true, at: (t) => sitting(limb([146 + 8 * sin(t), 44], [160 + 8 * cos(t), 30], "open"), limb([146 - 8 * sin(t), 44], [160 - 8 * cos(t), 30], "open"), { head: { pitch: -0.3, roll: 4 * sin(t) } }) },
  sitWave: { frames: 4, secs: 0.7, sits: true, at: (t) => sitting(limb([60, 58], [168, 16 + 20 * sin(t)], "open"), LAP, { head: { roll: 2 }, shoulders: 2 }) },
  sitTalk: { frames: 4, secs: 1.6, sits: true, at: (t) => sitting(limb([18 + 8 * sin(t), 12], [84 + 20 * sin(t), 6], "open"), limb([26, 6], [74, -12]), { head: { roll: 2 * sin(t) } }) },
  /** Jumping out of their skin. */
  startle: { frames: 6, secs: 0.7, breeze: 0.3, at: (t) => { const k = Math.max(0, sin(t / 2)); return { right: both(limb([72 + 30 * k, 48], [150, 26], "open"), knee(0.35 * k + 0.1, 8)), left: both(limb([72 + 30 * k, 48], [150, 26], "open"), knee(0.2 * k + 0.1, 8)), up: 0.12 * k, push: [-4, 0, 0], head: { pitch: -0.3 } }; } },
  /** Rubbing the back of their neck: sorry about that. */
  sorry: { frames: 4, secs: 1.5, at: (t) => standing(limb([98, 60], [172, -52 + 5 * sin(t)], "open"), HANG, { head: { pitch: 0.55, roll: -6, yaw: 0.12 * sin(t) }, shoulders: 3 }) },
  /** Holding something out with both hands. */
  offer: { frames: 4, secs: 2.4, meet: 20, at: (t) => { const k = wave(t); return standing(held(limb([44 + 4 * k, 8], [96 + 3 * k, -8]), "cup", [-0.3, 0.92, -0.2], [-0.3, 0.1, 0.94]), held(limb([42 + 4 * k, 8], [94 + 3 * k, -8]), "cup", [-0.3, 0.92, -0.2], [-0.3, 0.1, 0.94]), { push: [2 + k, 0, 0], head: { pitch: 0.12, roll: 3 } }); } },
  /** Down on their knees beside someone. */
  kneel: { frames: 4, secs: 2.6, at: (t) => { const k = wave(t); const leg = limb([8, 7], [-84, 2]); return { right: both(limb([28 + 6 * k, 8], [58 + 8 * k, -6], "open"), leg), left: both(limb([20, 8], [62, -20]), leg), push: [6 + k, 0, 0], head: { pitch: 0.55, roll: 2 * sin(t) } }; } },
  /** Hands on their knees, out of breath. */
  puff: { frames: 4, secs: 0.9, at: (t) => { const k = wave(t); return { right: both(limb([24, 16], [30, -4]), knee(0.34, 9)), left: both(limb([24, 16], [30, -4]), knee(0.34, 9)), push: [17 - 3 * k, 1 + 2 * k, -9], head: { pitch: 0.25 - 0.3 * k }, shoulders: 1.2 * sin(t) }; } },

  /** On their back, lifting a bar over the chest. */
  press2: { frames: 6, secs: 1.8, meet: 34, at: (t) => { const k = wave(t); return standing(limb([30 + 50 * k, 50 - 34 * k], [130 - 36 * k, 10], "fist"), limb([30 + 50 * k, 50 - 34 * k], [130 - 36 * k, 10], "fist"), {}); } },
  /** Lying down asleep (turned on its side by the scene). */
  sleep: { frames: 1, secs: 4, at: () => standing(limb([4, 9], [10, 0]), limb([4, 9], [10, 0]), { shut: true }) },
  lie: { frames: 1, secs: 4, at: () => standing(limb([4, 9], [10, 0]), limb([4, 9], [10, 0]), {}) },
});

export type MotionId = keyof typeof MOTIONS;
export const MOTION: Record<MotionId, Motion> = MOTIONS;
export const MOTION_IDS = Object.keys(MOTIONS) as MotionId[];

/** What anyone can do wherever they are, with nothing but themselves. */
export interface Move {
  id: MotionId;
  name: string;
  /** "dancing the twist" (while they do it). */
  doing: string;
  emoji: string;
  kind: "dance" | "feeling";
}
const dance = (id: MotionId, name: string, emoji: string, doing = "dancing"): Move => ({ id, name, doing, emoji, kind: "dance" });
const feeling = (id: MotionId, name: string, emoji: string, doing: string): Move => ({ id, name, doing, emoji, kind: "feeling" });
export const MOVES: readonly Move[] = [
  dance("dance", "Groove", "🎶"),
  dance("stepClap", "Step & clap", "👏"),
  dance("skyPoint", "Point to the sky", "🕺"),
  dance("twist", "Twist", "🌀"),
  dance("robot", "Robot", "🤖"),
  dance("armWave", "Arm wave", "🌊"),
  dance("hipStep", "Hip steps", "💃"),
  dance("shimmy", "Shimmy", "✨"),
  dance("lowBounce", "Low bounce", "🔊"),
  dance("spinTurn", "Spin", "💫", "spinning"),
  dance("pirouette", "Pirouette", "🩰"),
  dance("highKick", "High kicks", "🦵"),
  dance("airGuitar", "Air guitar", "🎸", "rocking out"),
  dance("starJump", "Star jumps", "⭐", "jumping about"),
  dance("cartwheel", "Cartwheel", "🤸", "doing cartwheels"),
  dance("backflip", "Backflip", "🙃", "doing backflips"),
  dance("bodyRoll", "Body roll", "〰️"),
  dance("hairFlip", "Hair flip", "💇"),
  dance("headBop", "Head bop", "🎧"),
  dance("shoulderRoll", "Shoulder rolls", "🎷"),
  dance("backslide", "Backslide", "🌙"),
  dance("salsa", "Salsa", "🌶️"),
  dance("tango", "Tango", "🌹"),
  dance("waltz", "Waltz", "🎻"),
  dance("discoRoll", "Disco roll", "🪩"),
  dance("strikePoses", "Strike poses", "📸", "striking poses"),
  dance("charleston", "Charleston", "🎺"),
  dance("shuffle", "Shuffle", "👟"),
  dance("heelToe", "Heel & toe", "🤠"),
  dance("leap", "Leaps", "🦌", "leaping"),
  dance("flamenco", "Flamenco", "🔥"),
  dance("overShoulder", "Over the shoulder", "😏"),
  feeling("wave", "Wave", "👋", "waving"),
  feeling("cheer", "Cheer", "🎉", "cheering"),
  feeling("clap", "Clap", "👏", "clapping"),
  feeling("laugh", "Laugh", "😂", "laughing"),
  feeling("kiss", "Blow a kiss", "😘", "blowing kisses"),
  feeling("shrug", "Shrug", "🤷", "shrugging"),
  feeling("flex", "Flex", "💪", "showing off"),
  feeling("think", "Think", "🤔", "thinking"),
  feeling("oops", "Facepalm", "🤦", "hiding their face"),
  feeling("stretch", "Stretch", "🙆", "having a stretch"),
];
export const MOVE = Object.fromEntries(MOVES.map((m) => [m.id, m])) as Partial<Record<MotionId, Move>>;
/** How long a move goes on: a dance until they're told to stop, a gesture a few times over. */
export const longOf = (id: MotionId): number => (MOVE[id]?.kind === "dance" ? Infinity : Math.max(2.4, MOTION[id].secs * 2));

/** How loose hair moves, frame by frame. */
const LOOSE = new Map<MotionId, Loose[]>();
const looseOf = (id: MotionId): Loose[] => {
  let list = LOOSE.get(id);
  if (!list) LOOSE.set(id, (list = looseHair(MOTION[id])));
  return list;
};

/** The first frame of a motion that has the body (and its hair) just as this one does, so it's only drawn once. */
const ALIKE = new Map<MotionId, number[]>();
export function pictureOf(id: MotionId, frame: number): number {
  let list = ALIKE.get(id);
  if (!list) {
    const { frames, at } = MOTION[id];
    const first = new Map<string, number>();
    list = Array.from({ length: frames }, (_, i) => {
      const l = looseOf(id)[i];
      const key = JSON.stringify([at(i / frames), [...l.side, ...l.ahead, l.out].map((v) => Math.round(v * 8))]);
      if (!first.has(key)) first.set(key, i);
      return first.get(key)!;
    });
    ALIKE.set(id, list);
  }
  return list[frame];
}
/** A moment of a motion seen facing a way: which picture of it is shown (its frame, from which side, in a mirror or not), and how that's put on the page. */
export function seen(id: MotionId, frame: number, facing: Facing): { frame: number; facing: 0 | 1 | 2 | 3 | 4; mirror: boolean; whole: Whole | null } {
  const m = MOTION[id];
  const whole = m.whole?.(frame / m.frames) ?? null;
  const drawn = drawnFacing((((m.faces ?? facing) + (whole?.spin ?? 0)) % 8) as Facing);
  // (a step to the side is seen less of from the side, and goes the other way from behind)
  return { frame: pictureOf(id, frame), ...drawn, whole: whole?.aside ? { ...whole, aside: whole.aside * Math.cos((drawn.facing * Math.PI) / 4) } : whole };
}

// --- Turned to face a way, and flattened ------------------------------------------------------

export interface LimbStance {
  /** The two bones on the page (in their own lengths): right and down. */
  a: readonly [number, number];
  b: readonly [number, number];
  /** Which way the lower bone points: right, down, and towards us. */
  way: readonly [number, number, number];
  /** How high a foot is off the ground (of a leg's length). */
  off: number;
  /** Nearer to us than the body. */
  front: boolean;
  hand: HandShape;
  /** An arm's hand in the round: which way its fingers point and its back faces (right, down, towards us). */
  hold?: { fingers: Dir; back: Dir };
  /** Where the hand goes, and how far off from there (outwards, up, ahead). */
  to?: Spot;
  by?: Dir;
  /** Which way the foot points: 0 at us or away, 1 sideways; and to which side. */
  foot: number;
  toe: -1 | 1;
}

/** Someone's stance on the page: the left of the picture first. */
export interface Stance {
  arms: readonly [LimbStance, LimbStance];
  legs: readonly [LimbStance, LimbStance];
  /** How far the body is turned (degrees: 0 towards us, 90 to the right, −90 to the left, 180 away), and the shoulders this much further. */
  body: number;
  twist: number;
  /** How far the head is turned (0 straight on, 1 as far as it's drawn), and seen from behind. */
  headYaw: number;
  pitch: number;
  roll: number;
  back: boolean;
  /** From behind, but looking back over a shoulder, so their face is seen. */
  over?: boolean;
  shut: boolean;
  sits: boolean;
  /** Hands on the same thing: how far apart they look. */
  meet?: number;
  shoulders: number;
  hips: number;
  lean: number;
  push?: Frame3["push"];
  /** How long hair hangs just then. */
  hair?: Sway;
  /** How far the hips are below where they are standing up straight (in leg lengths; below 0 when off the ground). */
  drop: number;
}

const RAD = Math.PI / 180;
/** How much of its length something level keeps up the page: as the lot is drawn for laps and seats, less for a stride (which would look like a stair). */
const FLAT = 0.34;
const FLAT_STEP = 0.26;
/** The lengths of the thigh and the shin, of a leg's. */
const THIGH = 0.52;
const SHIN = 0.48;

const way3 = ([ahead, out = 0]: Way) => {
  const [f, o] = [ahead * RAD, out * RAD];
  return { fwd: Math.sin(f) * Math.cos(o), out: Math.sin(o), down: Math.cos(f) * Math.cos(o) };
};

const clampTo = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** An angle in degrees, from −180 to 180. */
const round360 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;
/** How far a head turned this far (degrees) looks turned: quickly at first, and never quite from the side, so there's always a face to see. */
const yawOf = (deg: number) => {
  const a = Math.abs(round360(deg));
  const k = Math.min(1, (a > 90 ? 180 - a : a) / 90);
  return Math.sign(round360(deg)) * (1 - (1 - k) ** 2.84);
};

const cross = (a: Dir, b: Dir): Dir => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Dir): Dir => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dirOf = (w: Way): Dir => { const d = way3(w); return [d.out, -d.down, d.fwd]; };
/** How far a hand is turned in by itself, from its thumb lying in the bend of the elbow (degrees). */
const TURNED_IN = 38;
/**
 * Which way someone's fingers point and their palm faces: as it's said, or as
 * a hand is on an arm like that. The thumb lies on the side the elbow bends
 * towards (ahead, when the arm hangs), and the hand's turned in a little from
 * there: more when it's open and up, so the palm shows.
 */
export function handDirs(l: Limb3): { fingers: Dir; palm: Dir } {
  const [u, d] = [dirOf(l.a), dirOf(l.b)];
  const shape = l.hand ?? "relaxed";
  // (a loose hand drops a little from a lifted wrist)
  const y = unit(l.fingers ?? (shape === "relaxed" ? [d[0], d[1] - 0.3 * Math.max(0, d[1] + 0.8), d[2]] : d));
  let p: Dir;
  if (l.palm) p = l.palm;
  else {
    const along = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    const flat = d[0] * d[0];
    const thumb: Dir = [(-u[0] + along * d[0]) * 1.6, (-u[1] + along * d[1]) * 1.6 + d[2], (-u[2] + along * d[2]) * 1.6 - d[1] + flat];
    const x = unit(cross(cross(y, thumb), y));
    const palm = cross(y, x);
    const up = Math.max(0, d[1]);
    const a = (shape === "open" ? 24 + 62 * up : TURNED_IN + 20 * up) * RAD;
    p = [palm[0] * Math.cos(a) - x[0] * Math.sin(a), palm[1] * Math.cos(a) - x[1] * Math.sin(a), palm[2] * Math.cos(a) - x[2] * Math.sin(a)];
  }
  const k = p[0] * y[0] + p[1] * y[1] + p[2] * y[2];
  return { fingers: y, palm: unit([p[0] - y[0] * k, p[1] - y[1] * k, p[2] - y[2] * k]) };
}
/**
 * A hand that would point straight away from us (or at us) is bent at its
 * wrist a little, on along the arm or up, so there's a hand to see rather
 * than the end of one.
 */
export function shown(fingers: Dir, back: Dir, arm: readonly [number, number]): { fingers: Dir; back: Dir } {
  const most = fingers[2] < 0 ? 0.62 : 0.84;
  if (Math.abs(fingers[2]) <= most) return { fingers, back };
  const [x, y] = [fingers[0] + arm[0] * 0.8, fingers[1] + arm[1] * 0.8 - 0.12];
  const l = Math.hypot(x, y) || 1;
  const r = Math.sqrt(1 - most * most);
  const to: Dir = [(x / l) * r, (y / l) * r, Math.sign(fingers[2]) * most];
  const k = back[0] * to[0] + back[1] * to[1] + back[2] * to[2];
  return { fingers: to, back: unit([back[0] - to[0] * k, back[1] - to[1] * k, back[2] - to[2] * k]) };
}
const mixD = (a: Dir, b: Dir, k: number): Dir => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** We look down on people a little. */
const FROM_ABOVE = 11 * RAD;

/** How a hand is held, on the page: turned with the chest (`by`, radians) and seen from a little above. `arm`: the way the forearm goes there. */
export function holdOf(l: Limb3, side: -1 | 1, by: number, arm: readonly [number, number]): { fingers: Dir; back: Dir } {
  const seen = (v: Dir, sign: 1 | -1): Dir => {
    const out = v[0] * side;
    const [x, down, near] = [v[2] * Math.sin(by) + out * Math.cos(by), -v[1], v[2] * Math.cos(by) - out * Math.sin(by)];
    return [sign * x, sign * (down * Math.cos(FROM_ABOVE) + near * Math.sin(FROM_ABOVE)), sign * (near * Math.cos(FROM_ABOVE) - down * Math.sin(FROM_ABOVE))];
  };
  const { fingers, palm } = handDirs(l);
  return shown(seen(fingers, 1), seen(palm, -1), arm);
}

/** A frame of a motion, facing one of the ways 0 to 4 (5 to 7 are 3 to 1 in a mirror). */
export function stanceOf(id: MotionId, frame: number, facing: 0 | 1 | 2 | 3 | 4): Stance {
  const m = MOTION[id];
  const F = m.at(frame / m.frames);
  // (a jump moves the whole of them, but their feet are off the ground all the same: about 170 to a leg)
  const lift = m.whole ? Math.max(0, m.whole(frame / m.frames).lift ?? 0) / 170 : 0;
  return stanceFrom(F, facing * 45 + (F.turn ?? 0), { sits: m.sits, meet: m.meet, lift, face: faceShows(id, facing)[frame], hair: m.frames > 2 ? swayOf(looseOf(id)[frame], facing) : undefined });
}

/** Which way someone's head faces (degrees, 0 at us): a little further round than the shoulders. */
const lookOf = (F: Frame3, body: number) => round360(body + (F.twist ?? 0) * 0.7 + (F.head?.yaw ?? 0) * 40);

const SHOWS = new Map<string, readonly boolean[]>();
/**
 * Frame by frame, whether someone's face is seen in a motion from this side.
 * Between facing us and facing away, a head stays as it was until it's
 * clearly the other way round, so a dance that swings about the side doesn't
 * flick between a face and the back of a head.
 */
function faceShows(id: MotionId, facing: 0 | 1 | 2 | 3 | 4): readonly boolean[] {
  const key = `${id}/${facing}`;
  const kept = SHOWS.get(key);
  if (kept) return kept;
  const m = MOTION[id];
  const heads = Array.from({ length: m.frames }, (_, i) => {
    const F = m.at(i / m.frames);
    const body = round360(facing * 45 + (F.turn ?? 0));
    return { body: Math.abs(body), look: Math.abs(lookOf(F, body)) };
  });
  let shows = heads.reduce((sum, h) => sum + h.look, 0) / heads.length < 104;
  const out: boolean[] = [];
  for (const round of [0, 1])
    heads.forEach(({ body, look }, i) => {
      // (a look back over a shoulder is a look at us sooner than a body coming round is)
      if (body < 88 || look < (look < body - 30 ? 104 : 92)) shows = true;
      else if (look > 134) shows = false;
      if (round) out[i] = shows;
    });
  // (nor does a face turn up for only a moment while their back's to us)
  const n = out.length;
  if (n > 4) for (let i = 0; i < n; i++) for (const run of [1, 2]) if (!out[(i + n - 1) % n] && !out[(i + run) % n] && Array.from({ length: run }, (_, k) => (i + k) % n).every((k) => out[k] && heads[k].body > 130)) for (let k = 0; k < run; k++) out[(i + k) % n] = false;
  SHOWS.set(key, out);
  return out;
}

/** The least of an upper arm, a forearm, a straight leg and a lifted thigh that's seen, of its length. */
const SEEN = { upper: 0.55, fore: 0.36, leg: 0.6, thigh: 0.62 };

/** How far a head can turn past the way the body faces (degrees). */
const NECK = 82;
/** Where the head of someone standing for their picture faces, as an angle and whether their face is seen from behind: the way they're asked to look (−1 … 1), as far as their neck lets them. */
export function headFor(body: number, yaw: number): { yaw: number; over: boolean } {
  const at = round360(body);
  const want = Math.sign(yaw) * 90 * (1 - (1 - Math.min(1, Math.abs(yaw))) ** (1 / 2.84));
  // (with their back right to us, straight on is straight ahead; asked to look to a side, they look over that shoulder)
  if (Math.abs(at) > 160) return yaw ? { yaw: yawOf(Math.sign(yaw) * 90), over: true } : { yaw: 0, over: false };
  const to = at + clampTo(round360(want - at), -NECK, NECK);
  return { yaw: yawOf(clampTo(to, -90, 90)), over: Math.abs(at) > 100 };
}

/** A moment of a body in the round, turned this far, on the page. */
export function stanceFrom(F: Frame3, turned: number, m: { sits?: boolean; meet?: number; lift?: number; hair?: Sway; face?: boolean } = {}): Stance {
  // (someone the back of whose head shows is a little past the side)
  const body = m.face === false ? Math.sign(round360(turned)) * Math.max(101, Math.abs(round360(turned))) : round360(turned);
  const twist = F.twist ?? 0;
  const [turn, chest] = [body * RAD, (body + twist) * RAD];
  // (from behind once they're past the side)
  const back = Math.abs(body) > 100;
  /** A bone of someone's right (−1) or left (1) side, on the page. */
  const flat = (w: Way, side: -1 | 1, by: number) => {
    const d = way3(w);
    const out = d.out * side;
    const near = d.fwd * Math.cos(by) - out * Math.sin(by);
    return { x: d.fwd * Math.sin(by) + out * Math.cos(by), down: d.down, y: d.down + near * (m.sits ? FLAT : FLAT_STEP), near };
  };
  type Bone = ReturnType<typeof flat>;
  /** A bone that points at us, or away, turned aside until this much of it is seen (rather than a stump). */
  const aside3 = (v: Bone, least: number, dir: number): Bone => (Math.hypot(v.x, v.down) >= least ? v : { ...v, x: dir * Math.sqrt(least * least - v.down * v.down) });
  const along = (a: Bone, b: Bone) => a.x * b.x + a.down * b.down + a.near * b.near;
  const seenArm = (a: Bone, b: Bone, side: -1 | 1, by: number): [Bone, Bone] => {
    const front = Math.sign(Math.sin(by)) || 1;
    // from the side, arms held out go one ahead and one behind, as if the chest were turned a little; from the front, outwards
    const beside = Math.abs(Math.sin(by)) > 0.5;
    // (the nearer one, with its hand up, goes behind rather than across the chest and face)
    const behind = a.x * front < 0.1 && (a.near < 0 || b.down < -0.6);
    const dir = Math.abs(a.x) > (beside ? 0.36 : 0.06) ? Math.sign(a.x) : beside ? (behind ? -front : front) : side * (Math.cos(by) < 0 ? -1 : 1);
    const up = aside3(a, SEEN.upper, dir);
    const straight = along(a, b) > 0.8;
    return [up, aside3(b, straight ? SEEN.upper : SEEN.fore, straight ? Math.sign(up.x) : Math.abs(b.x) > 0.06 ? Math.sign(b.x) : beside ? front : -dir)];
  };
  const astride = Math.min(F.right.leg.a[1] ?? 0, F.left.leg.a[1] ?? 0) > 6;
  const seenLeg = (a: Bone, b: Bone, side: -1 | 1, by: number): [Bone, Bone] => {
    if (along(a, b) < 0.8) {
      // a knee lifted away from us: the thigh goes out to its side and a little down, or there'd be only the end of it under the hips
      if (Math.cos(by) > -0.3 || a.near > 0 || Math.hypot(a.x, a.down) >= SEEN.thigh) return [a, b];
      const up = aside3(a, SEEN.thigh, Math.abs(a.x) > 0.5 ? Math.sign(a.x) : side * (Math.cos(by) < 0 ? -1 : 1));
      return [{ ...up, y: Math.max(up.y, 0.12) }, b];
    }
    const beside = Math.abs(Math.sin(by)) > 0.5;
    // (from the front or behind each goes out to its own side, so they don't cross)
    const dir = beside ? (Math.abs(a.x) > 0.4 ? Math.sign(a.x) : Math.sign(Math.sin(by))) : Math.abs(a.x) > 0.45 ? Math.sign(a.x) : side * (Math.cos(by) < 0 ? -1 : 1);
    // (one swung out to the side, seen from the side, stays ahead of them all the way down; with both out, they stand astride)
    if (beside && !astride && a.down < 0.92 && Math.abs(a.x) < 0.4 && Math.abs(a.near) > Math.abs(a.x)) [a, b] = [a, b].map((v) => ({ ...v, x: Math.abs(v.x) * dir }));
    return [aside3(a, SEEN.leg, dir), aside3(b, SEEN.leg, dir)];
  };
  // (how far down a foot is, of the leg's length)
  const tall = (l: Limb3) => way3(l.a).down * THIGH + way3(l.b).down * SHIN;
  const make = (l: Limb3, side: -1 | 1, arm: boolean): LimbStance => {
    const by = arm ? chest : turn;
    let [a, b] = [flat(l.a, side, by), flat(l.b, side, by)];
    if (!m.sits && !l.to) [a, b] = arm ? seenArm(a, b, side, by) : seenLeg(a, b, side, by);
    const root = -side * Math.sin(by) * 0.34;
    const near = arm ? root + a.near * 0.6 + b.near * 0.4 : root + a.near + b.near * 0.4;
    // (someone's right side is on the left of the picture when they face us)
    const page = (back ? -side : side) as -1 | 1;
    const straight = Math.abs(Math.sin(by)) < 0.2;
    return {
      a: [a.x, a.y],
      b: [b.x, b.y],
      way: [b.x, b.down, b.near],
      off: arm || m.sits ? 0 : Math.max(tall(F.right.leg), tall(F.left.leg)) - tall(l) + Math.max(0, F.up ?? 0) + (m.lift ?? 0),
      front: near > (arm ? (back ? 0.02 : -0.04) : 0) || (arm && !back && straight),
      hand: l.hand ?? "relaxed",
      ...(arm ? { hold: holdOf(l, side, by, [b.x, b.y]) } : {}),
      ...(l.to ? { to: l.to, ...(l.off ? { by: l.off } : {}) } : {}),
      foot: Math.max(0.2, Math.abs(Math.sin(turn))),
      toe: straight ? page : Math.sin(turn) > 0 ? 1 : -1,
    };
  };
  const pair = (arm: boolean): [LimbStance, LimbStance] => {
    const [r, l] = [make(arm ? F.right.arm : F.right.leg, -1, arm), make(arm ? F.left.arm : F.left.leg, 1, arm)];
    return back ? [l, r] : [r, l];
  };
  const legs = pair(false);
  if (legs[0].front === legs[1].front) {
    // (the nearer leg: on the left of the page when they're turned to the right)
    const nearer = Math.abs(Math.sin(turn)) > 0.1 ? (Math.sin(turn) > 0 !== back ? 0 : 1) : 0;
    legs[nearer] = { ...legs[nearer], front: true };
    legs[1 - nearer] = { ...legs[1 - nearer], front: false };
  }
  // how high the hips are, standing on the lower foot
  const drop = m.sits ? 0 : 1 - Math.max(tall(F.right.leg), tall(F.left.leg)) - (F.up ?? 0);
  const tip = Math.cos(turn);
  // (a head can look a little further round than the shoulders, and is kept on the side of us that they are)
  const look = lookOf(F, body);
  const over = back && (m.face ?? Math.abs(look) < 104);
  const headYaw = over ? yawOf(Math.sign(round360(look)) * clampTo(Math.abs(round360(look)), 24, 90)) : back ? yawOf(look) : yawOf(Math.abs(round360(look)) > 88 ? (Math.sign(round360(look)) === Math.sign(body) || !body ? Math.sign(round360(look)) : Math.sign(body)) * 90 : look);
  return {
    arms: pair(true),
    legs,
    body,
    twist,
    headYaw,
    pitch: F.head?.pitch ?? 0,
    roll: (F.head?.roll ?? 0) * (back && !over ? -1 : 1),
    back,
    ...(over ? { over } : {}),
    shut: F.shut ?? false,
    sits: m.sits ?? false,
    ...(m.meet ? { meet: m.meet * Math.max(0.4, tip ** 2) } : {}),
    shoulders: (F.shoulders ?? 0) * tip,
    hips: (F.hips ?? 0) * tip,
    lean: (F.lean ?? 0) * tip,
    ...(F.push ? { push: F.push } : {}),
    ...(m.hair ? { hair: m.hair } : {}),
    drop,
  };
}

/** The facing for a way across the view (right and towards us, of any length). */
export function facingOf(right: number, near: number): Facing {
  return ((Math.round(Math.atan2(right, near) / (Math.PI / 4)) + 8) % 8) as Facing;
}
/** Which of the drawn facings (0 to 4) shows a facing, and whether in a mirror. */
export const drawnFacing = (f: Facing): { facing: 0 | 1 | 2 | 3 | 4; mirror: boolean } => (f > 4 ? { facing: (8 - f) as 1 | 2 | 3, mirror: true } : { facing: f as 0 | 1 | 2 | 3 | 4, mirror: false });

// --- Still poses in the round -------------------------------------------------------------------

/** A pose for a picture, worked out in the round: how far the body is turned, and how loose hair is caught. */
export interface Still {
  turn: number;
  at: Frame3;
  hair?: Loose;
}
const caught = (side: number, ahead: number, out = 0): Loose => ({ side: [side * 0.6, side], ahead: [ahead * 0.6, ahead], out });
const POCKET = limb([-4, 24], [20, -14], "fist");

export const STILLS = {
  /** Mid-stride towards us at an angle, one shoulder leading, the hips swung over. */
  strut: { turn: 38, hair: caught(-0.3, -0.35), at: { right: both(limb([-20, 14], [-6, 4]), limb([20, 2], [10, 0])), left: both(limb([16, 12], [30, 2]), limb([-10, 1], [-34, 2])), twist: -26, hips: 8, shoulders: -7, push: [-1, 2.4, 2], head: { roll: -4 } } },
  /** Side on, hands in their pockets, one foot in front. */
  sideon: { turn: 84, at: { right: both(POCKET, limb([-6, 3], [-8, 2])), left: both(POCKET, limb([12, 3], [2, 2])), twist: -14, push: [-2.4, 1.5, 1.5], head: { roll: 3 } } },
  /** One shoulder towards us, chin over it. */
  shoulder: { turn: 66, at: { right: both(limb([4, 14], [16, 2]), limb([-3, 4], [-5, 2])), left: both(ON_HIP, limb([15, 8], [-8, 3])), twist: 18, hips: 5, shoulders: 8, push: [-1.4, 2, 2], head: { roll: 8, pitch: 0.12 } } },
  /** Hair thrown back. */
  toss: { turn: 62, hair: caught(0.2, -1.3, 0.12), at: { right: both(limb([-24, 34], [-6, 20], "open"), limb([5, 6], [-2, 3])), left: both(limb([-20, 36], [-2, 22], "open"), limb([12, 6], [-12, 3])), twist: -10, push: [-7, 4.6, 3], head: { pitch: -0.75, roll: -5 } } },
  /** Side on, bent at the knees, hips back: caught in a dance. */
  groove: { turn: 58, hair: caught(0.5, 0.3), at: { right: both(limb([44, 26], [118, -22], "fist"), knee(0.5, 7)), left: both(limb([-26, 22], [28, 4], "fist"), limb([30, 12], [-14, 6])), twist: -28, hips: -6, shoulders: 7, push: [6, 0, -6], head: { roll: 7 } } },
  /** Running past. */
  dash: { turn: 78, hair: caught(0, -0.9), at: { right: both(limb([-46, 9], [44, 4], "fist"), limb([50, 2], [-26, 1])), left: both(limb([34, 9], [116, -6], "fist"), limb([-16, 2], [-70, 2])), twist: 12, push: [9, 0, 0], up: 0.05, head: { roll: 2 } } },
  /** A long, low lunge, side on. */
  lunge: { turn: 74, at: { right: both(limb([-34, 14], [-20, 6], "open"), limb([-27, 3], [-46, 2])), left: both(limb([34, 16], [96, 0], "fist"), limb([56, 4], [-4, 2])), push: [2, 2, 0], hips: 2, head: {} } },
  /** A big stretch, arms up and hands together, leaning back a little. */
  reach: { turn: 48, hair: caught(0, -0.45), at: { right: both(limb([164, 18], [182, -14], "open"), STAND), left: both(limb([168, 16], [180, -12], "open"), limb([4, 6], [-10, 3])), twist: -16, hips: 5, shoulders: -4, push: [-6, 4.4, 3], up: 0.02, head: { pitch: -0.4 } } },
  /** Side on, leaning back, one hand in a pocket. */
  lean: { turn: -62, at: { right: both(POCKET, limb([12, 4], [2, 2])), left: both(limb([-14, 12], [4, 3]), limb([-2, 4], [-6, -4])), twist: 14, push: [-5, 0, 3], shoulders: -3, head: { roll: -4 } } },
  /** A dancer's step: one arm up, one out, the hips and shoulders going opposite ways. */
  salsa: { turn: -36, hair: caught(-0.8, 0.1, 0.15), at: { right: both(limb([150, 30], [174, -22], "open"), limb([20, 4], [-4, 2])), left: both(limb([26, 40], [70, 18], "open"), limb([-14, 5], [-30, 3])), twist: 40, hips: -9, shoulders: 9, push: [-1, 2, 0], head: { roll: -7 } } },
} satisfies Record<string, Still>;
export type StillId = keyof typeof STILLS;

/** A still pose on the page, turned as it is or this far instead, with the head where it's asked to look. */
export function stillStance(id: StillId, look: { yaw?: number; roll?: number; pitch?: number }, turn: { body?: number; twist?: number } = {}): Stance {
  const { at, turn: own, hair }: Still = STILLS[id];
  const body = turn.body ?? own;
  const s = stanceFrom(turn.twist === undefined ? at : { ...at, twist: turn.twist }, body, { hair: hair && swayOf(hair, body / 45) });
  const head = headFor(body, look.yaw ?? 0);
  return { ...s, headYaw: head.yaw, over: s.back && head.over, roll: s.roll + (look.roll ?? 0), pitch: clampTo(s.pitch + (look.pitch ?? 0), -1, 1) };
}

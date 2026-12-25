/**
 * How people move: walking, sitting, eating, reading, playing, washing and
 * the rest, as frames of a little skeleton in the round. Each bone has a way
 * it points (forwards from straight down, and outwards); `stanceOf` turns the
 * body to face any of eight ways on the lot's angled view and flattens it
 * into the picture's plane, for the drawing (components/adventure/people).
 *
 * What a motion is used for is in acts.ts.
 */

/** Which way someone faces, in eighths of a turn as seen: 0 towards us, 1 down-right, 2 right, 3 up-right, 4 away, 5 up-left, 6 left, 7 down-left. */
export type Facing = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** A bone's way: degrees forwards from straight down (90 straight ahead, 180 straight up, below 0 backwards), and outwards from the body (below 0 across it). */
export type Way = readonly [ahead: number, out?: number];
export type HandShape = "relaxed" | "fist" | "open";

export interface Limb3 {
  /** The upper bone and the lower one. */
  a: Way;
  b: Way;
  hand?: HandShape;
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
}

export interface Motion {
  /** How many pictures it takes, and how long once round is (seconds). */
  frames: number;
  secs: number;
  /** A moment of it, `t` from 0 to 1. */
  at: (t: number) => Frame3;
  prop?: PropId;
  /** The hips rest on something: they stay where they are, and the legs hang from them. */
  sits?: boolean;
  /** Both hands are on the same thing, this far apart (units of the picture). */
  meet?: number;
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

const M = <T extends Record<string, Motion>>(all: T) => all;

export const MOTIONS = M({
  // Getting about
  stand: { frames: 2, secs: 3.2, at: (t) => standing(limb([2 + 2 * wave(t), 10], [8, 3]), limb([2 + 2 * wave(t), 10], [8, 3]), { hips: 1.6, shoulders: -1 }) },
  walk: { frames: 8, secs: 0.72, at: going(18, 44, 15, 15, 2) },
  run: { frames: 8, secs: 0.52, at: going(32, 80, 32, 72, 2.4) },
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
  sitThink: { frames: 2, secs: 2.4, sits: true, at: (t) => sitting(limb([40, 8], [150, -26], "fist"), limb([26 + 6 * wave(t), 4], [84 + 10 * wave(t), -10]), { head: { pitch: 0.6, roll: 3 } }) },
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
  look: { frames: 2, secs: 2.6, at: (t) => standing(limb([22, 8], [124, -30], "fist"), limb([20, 4], [84, -34]), { head: { roll: 3, pitch: 0.2 * wave(t) } }) },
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
  dance: {
    frames: 8, secs: 1.3,
    at: (t) => { const s = sin(t); const k = Math.abs(sin(t)); return { right: both(limb([70 + 40 * s, 40], [140 + 20 * s, 10], "open"), limb([18 * Math.max(0, s), 6], [-26 * Math.max(0, s), 4])), left: both(limb([70 - 40 * s, 40], [140 - 20 * s, 10], "open"), limb([18 * Math.max(0, -s), 6], [-26 * Math.max(0, -s), 4])), hips: 6 * s, shoulders: -4 * s, lean: 3 * s, head: { roll: 4 * s }, up: 0.02 * k }; },
  },
  /** On their back, lifting a bar over the chest. */
  press2: { frames: 6, secs: 1.8, meet: 34, at: (t) => { const k = wave(t); return standing(limb([30 + 50 * k, 50 - 34 * k], [130 - 36 * k, 10], "fist"), limb([30 + 50 * k, 50 - 34 * k], [130 - 36 * k, 10], "fist"), {}); } },
  /** Lying down asleep (turned on its side by the scene). */
  sleep: { frames: 1, secs: 4, at: () => standing(limb([4, 9], [10, 0]), limb([4, 9], [10, 0]), { shut: true }) },
  lie: { frames: 1, secs: 4, at: () => standing(limb([4, 9], [10, 0]), limb([4, 9], [10, 0]), {}) },
});

export type MotionId = keyof typeof MOTIONS;
export const MOTION: Record<MotionId, Motion> = MOTIONS;
export const MOTION_IDS = Object.keys(MOTIONS) as MotionId[];

// --- Turned to face a way, and flattened ------------------------------------------------------

export interface LimbStance {
  /** The two bones on the page (in their own lengths): right and down. */
  a: readonly [number, number];
  b: readonly [number, number];
  /** Nearer to us than the body. */
  front: boolean;
  hand: HandShape;
  /** Which way the foot points: 0 at us or away, 1 sideways; and to which side. */
  foot: number;
  toe: -1 | 1;
}

/** Someone's stance on the page: the left of the picture first. */
export interface Stance {
  arms: readonly [LimbStance, LimbStance];
  legs: readonly [LimbStance, LimbStance];
  /** How far the body and head are turned (0 straight on, 1 three-quarters right), and seen from behind. */
  yaw: number;
  headYaw: number;
  pitch: number;
  roll: number;
  back: boolean;
  shut: boolean;
  sits: boolean;
  /** Hands on the same thing: how far apart they look. */
  meet?: number;
  shoulders: number;
  hips: number;
  lean: number;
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

/** A frame of a motion, facing one of the ways 0 to 4 (5 to 7 are 3 to 1 in a mirror). */
export function stanceOf(id: MotionId, frame: number, facing: 0 | 1 | 2 | 3 | 4): Stance {
  const m = MOTION[id];
  const F = m.at(frame / m.frames);
  const turn = facing * 45 * RAD;
  const back = facing > 2;
  // (nobody's drawn quite from the side: they turn their shoulders to us a little)
  const across = Math.min(turn, Math.PI - turn, 58 * RAD);
  const flat = (w: Way, s: -1 | 1) => {
    const d = way3(w);
    const near = d.fwd * Math.cos(turn) + d.out * s * Math.sin(across) * (back ? 1 : -1);
    return { x: d.fwd * Math.sin(turn) + d.out * s * Math.cos(across), y: d.down + near * (m.sits ? FLAT : FLAT_STEP), near };
  };
  // (someone's right side is on the left of the picture when they face us)
  const sides = back ? [F.left, F.right] : [F.right, F.left];
  const make = (l: Limb3, s: -1 | 1, arm: boolean): LimbStance => {
    const [a, b] = [flat(l.a, s), flat(l.b, s)];
    const root = s * Math.sin(across) * (back ? 1 : -1) * 0.34;
    const near = arm ? root + a.near * 0.6 + b.near * 0.4 : root + a.near + b.near * 0.4;
    return {
      a: [a.x, a.y],
      b: [b.x, b.y],
      front: near > (arm ? (back ? 0.02 : -0.04) : 0) || (arm && !back && facing === 0),
      hand: l.hand ?? "relaxed",
      foot: Math.max(0.2, Math.sin(turn)),
      toe: facing === 0 || facing === 4 ? s : 1,
    };
  };
  const pair = (arm: boolean): [LimbStance, LimbStance] => [make(arm ? sides[0].arm : sides[0].leg, -1, arm), make(arm ? sides[1].arm : sides[1].leg, 1, arm)];
  const legs = pair(false);
  if (legs[0].front === legs[1].front) {
    const nearer = Math.sin(across) > 0.1 ? (back ? 1 : 0) : 0;
    legs[nearer] = { ...legs[nearer], front: true };
    legs[1 - nearer] = { ...legs[1 - nearer], front: false };
  }
  // how high the hips are, standing on the lower foot
  const tall = (l: Limb3) => way3(l.a).down * THIGH + way3(l.b).down * SHIN;
  const drop = m.sits ? 0 : 1 - Math.max(tall(F.right.leg), tall(F.left.leg)) - (F.up ?? 0);
  const yaw = facing === 0 || facing === 4 ? 0 : facing === 2 ? 1 : 0.86;
  const mirror = back ? -1 : 1;
  return {
    arms: pair(true),
    legs,
    yaw,
    headYaw: Math.max(-1, Math.min(1, yaw + (F.head?.yaw ?? 0) * mirror)),
    pitch: F.head?.pitch ?? 0,
    roll: (F.head?.roll ?? 0) * mirror,
    back,
    shut: F.shut ?? false,
    sits: m.sits ?? false,
    ...(m.meet ? { meet: m.meet * Math.max(0.4, Math.cos(turn) ** 2) } : {}),
    shoulders: (F.shoulders ?? 0) * mirror,
    hips: (F.hips ?? 0) * mirror,
    lean: (F.lean ?? 0) * mirror,
    drop,
  };
}

/** The facing for a way across the view (right and towards us, of any length). */
export function facingOf(right: number, near: number): Facing {
  return ((Math.round(Math.atan2(right, near) / (Math.PI / 4)) + 8) % 8) as Facing;
}
/** Which of the drawn facings (0 to 4) shows a facing, and whether in a mirror. */
export const drawnFacing = (f: Facing): { facing: 0 | 1 | 2 | 3 | 4; mirror: boolean } => (f > 4 ? { facing: (8 - f) as 1 | 2 | 3, mirror: true } : { facing: f as 0 | 1 | 2 | 3 | 4, mirror: false });

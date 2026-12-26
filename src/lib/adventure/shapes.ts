/**
 * Body shapes: how someone's shoulders, chest, waist (with the hips), arms
 * and legs are made, ten or more kinds of each for women and for men, and the
 * builds, which are well-matched sets of the five. Numbers are times the
 * usual body's (1), unless they say otherwise. The skeleton in
 * components/adventure/people/rig.ts turns them into outlines, and makes
 * neighbours meet: thighs with hips, arms with shoulders, ribs with waist.
 */
export type ShapeSex = "f" | "m";
export interface ShapeChoice<P> {
  id: string;
  name: string;
  for: ShapeSex;
  p: P;
}

export interface ShouldersP {
  /** From the middle to the joint. */
  w?: number;
  /** How much lower the shoulder's end is than usual, in units (− squarer, + more sloping). */
  drop?: number;
  /** The muscle from the neck to the shoulder (0 … 1). */
  trap?: number;
  /** The round of the shoulder. */
  cap?: number;
  neck?: number;
  /** A longer neck, in units. */
  long?: number;
  /** Collar bones that show (0 … 1). */
  bone?: number;
}

export interface ChestP {
  /** The ribs at their widest. */
  w?: number;
  /** Under the arms: wider for a swimmer's back. */
  pit?: number;
  /** The bottom of the ribs. */
  ribs?: number;
  /** Lower (+) or higher (−) than usual, in units. */
  low?: number;
  bust?: number;
  /** Chest muscles that show (0 … 1). */
  pecs?: number;
  /** How far the chest stands out when turned. */
  deep?: number;
}

export interface WaistP {
  w?: number;
  hips?: number;
  /** A lower (+) or higher (−) waist, in units. */
  low?: number;
  /** A shorter middle, in units: the ribs sit this much closer to the hips. */
  short?: number;
  /** How full the sides are between the waist and the hips (0 usual, + rounder, − straighter). */
  side?: number;
  /** Stomach muscles that show (0 … 1). */
  abs?: number;
  /** A soft, round middle (0 … 1). */
  soft?: number;
  /** How full the seat is from the side, and how much higher (+) or lower (−) than usual it's fullest, in units. */
  seat?: number;
  lift?: number;
}

export interface ArmsP {
  /** Longer or shorter bones. */
  len?: number;
  upper?: number;
  /** The upper arm's muscles standing out (0 … 1). */
  bulge?: number;
  elbow?: number;
  fore?: number;
  wrist?: number;
  hand?: number;
  /** Muscles that show as shade (0 … 1). */
  cut?: number;
}

export interface LegsP {
  len?: number;
  thigh?: number;
  /** The front of the thigh's muscles standing out (0 … 1). */
  bulge?: number;
  knee?: number;
  calf?: number;
  /** A higher (+) or lower (−) calf, as a part of the shin. */
  high?: number;
  ankle?: number;
  foot?: number;
  /** Muscles that show as shade (0 … 1). */
  cut?: number;
  /** How far down the thighs touch each other, standing (0 only at the top … 1 to the knees). */
  touch?: number;
  /** How far down the thigh stays full before it narrows to the knee (0 usual, + a column, − a quick taper). */
  full?: number;
  /** More on the outside of the thigh, below the hip, and on its inside, in units. */
  outer?: number;
  inner?: number;
  /** Softness round the knee, in units. */
  pad?: number;
  /** The calf's outside and inside, apart (1 usual). */
  calfOut?: number;
  calfIn?: number;
  /** A calf gathered in a short, round muscle (+), or long and even down to the ankle (−). */
  gather?: number;
  /** Knees that lean in (+) or out (−), in degrees. */
  lean?: number;
}

export interface BuildP {
  height?: number;
  head?: number;
  /** The five shapes it's made of (ids without the body's letter). */
  parts: Record<ShapePart, string>;
}

export const SHAPE_PARTS = ["shoulders", "chest", "waist", "arms", "legs"] as const;
export type ShapePart = (typeof SHAPE_PARTS)[number];

const f = <P>(id: string, name: string, p: P): ShapeChoice<P> => ({ id: `f.${id}`, name, for: "f", p });
const m = <P>(id: string, name: string, p: P): ShapeChoice<P> => ({ id: `m.${id}`, name, for: "m", p });

export const SHOULDERS: ShapeChoice<ShouldersP>[] = [
  f<ShouldersP>("natural", "Natural", {}),
  f<ShouldersP>("narrow", "Narrow", { w: 0.91, cap: 0.97, drop: 0.6 }),
  f<ShouldersP>("delicate", "Delicate", { w: 0.92, cap: 0.92, neck: 0.92, long: -0.6, bone: 0.5 }),
  f<ShouldersP>("sloping", "Sloping", { w: 0.95, drop: 1.6, neck: 0.96, long: -3 }),
  f<ShouldersP>("dancer", "Dancer's", { w: 0.99, drop: 1.2, neck: 0.95, long: 1.8, bone: 0.5 }),
  f<ShouldersP>("square", "Square", { w: 1.05, drop: -1.4, bone: 0.3 }),
  f<ShouldersP>("rounded", "Rounded", { w: 0.82, drop: -1.6, cap: 0.92, neck: 0.92, long: -4 }),
  f<ShouldersP>("toned", "Toned", { w: 1.05, cap: 1.1, trap: 0.15, neck: 1.02 }),
  f<ShouldersP>("swimmer", "Swimmer's", { w: 1.11, cap: 1.06, trap: 0.15, neck: 1.03 }),
  f<ShouldersP>("strong", "Strong", { w: 1.13, drop: 0.4, cap: 1.2, trap: 0.35, neck: 1.09 }),
  m<ShouldersP>("natural", "Natural", { trap: 0.15 }),
  m<ShouldersP>("narrow", "Narrow", { w: 0.92, cap: 0.95, neck: 0.95 }),
  m<ShouldersP>("bony", "Bony", { w: 0.97, drop: -0.8, cap: 0.9, neck: 0.93, long: 0.6, bone: 0.7 }),
  m<ShouldersP>("sloping", "Sloping", { w: 0.98, drop: 2.6, trap: 0.25, long: 0.6 }),
  m<ShouldersP>("square", "Square", { w: 1.05, drop: -1.4, bone: 0.2 }),
  m<ShouldersP>("broad", "Broad & flat", { w: 1.1, drop: -0.6, cap: 0.97, long: 0.6, bone: 0.3 }),
  m<ShouldersP>("boxer", "Boxer's", { w: 1.07, drop: 0.8, cap: 1.2, trap: 0.55, neck: 1.14 }),
  m<ShouldersP>("swimmer", "Swimmer's", { w: 1.13, cap: 1.12, trap: 0.3, neck: 1.06 }),
  m<ShouldersP>("athletic", "Athletic", { w: 1.12, cap: 1.24, trap: 0.5, neck: 1.14 }),
  m<ShouldersP>("mountain", "Mountain", { w: 1.2, drop: 0.6, cap: 1.42, trap: 0.8, neck: 1.3, long: -0.6 }),
];

export const CHESTS: ShapeChoice<ChestP>[] = [
  f<ChestP>("natural", "Natural", { w: 1.03, pit: 0.97, ribs: 0.96, bust: 1, low: -0.3 }),
  f<ChestP>("slight", "Slight", { w: 0.94, pit: 0.94, ribs: 0.97, bust: 0.45, deep: 0.7 }),
  f<ChestP>("petite", "Petite", { w: 0.96, pit: 0.96, ribs: 0.97, bust: 0.7, low: -0.8 }),
  f<ChestP>("narrow", "Narrow ribs", { w: 0.97, pit: 0.96, ribs: 0.9 }),
  f<ChestP>("high", "High", { w: 1.04, pit: 0.94, ribs: 0.93, bust: 1.35, low: -1.4 }),
  f<ChestP>("low", "Low & soft", { w: 1.02, ribs: 1.05, bust: 1.15, low: 1.8 }),
  f<ChestP>("full", "Full", { w: 1.24, pit: 0.92, ribs: 0.9, bust: 1.65, low: -3 }),
  f<ChestP>("broad", "Broad ribs", { w: 1.06, pit: 1.05, ribs: 1.11, bust: 0.85 }),
  f<ChestP>("swimmer", "Swimmer's", { w: 1.05, pit: 1.09, bust: 0.7, pecs: 0.2 }),
  f<ChestP>("strong", "Strong", { w: 1.1, pit: 1.12, ribs: 1.08, bust: 0.85, pecs: 0.35 }),
  m<ChestP>("natural", "Natural", {}),
  m<ChestP>("slim", "Slim", { w: 0.93, pit: 0.93, ribs: 0.94, deep: 0.7 }),
  m<ChestP>("narrow", "Narrow & long", { w: 0.9, pit: 0.9, ribs: 0.95, low: 1.6, deep: 0.6 }),
  m<ChestP>("lean", "Lean & cut", { w: 0.98, pit: 1, ribs: 0.94, pecs: 0.45 }),
  m<ChestP>("flat", "Broad & flat", { w: 1.05, pit: 1.04, ribs: 1.07, deep: 0.6 }),
  m<ChestP>("vee", "V-shaped", { w: 1.08, pit: 1.12, ribs: 0.97, pecs: 0.7 }),
  m<ChestP>("athletic", "Athletic", { w: 1.09, pit: 1.09, ribs: 1, pecs: 0.75, deep: 1.1 }),
  m<ChestP>("barrel", "Barrel", { w: 1.12, pit: 1.09, ribs: 1.18, pecs: 0.3, deep: 1.4, low: 0.6 }),
  m<ChestP>("soft", "Soft", { w: 1.05, pit: 1, ribs: 1.11, low: 1.6, deep: 1.3 }),
  m<ChestP>("powerful", "Powerful", { w: 1.18, pit: 1.2, ribs: 1.08, pecs: 1, deep: 1.3 }),
];

export const WAISTS: ShapeChoice<WaistP>[] = [
  f<WaistP>("natural", "Natural", {}),
  f<WaistP>("slim", "Slim", { w: 0.95, hips: 0.93, seat: 0.9 }),
  f<WaistP>("straight", "Straight", { w: 1.12, hips: 0.94, side: -0.4, seat: 0.82, lift: -0.6 }),
  f<WaistP>("high", "High waist", { w: 0.93, hips: 1.05, low: -3, short: 6, side: 0.3, seat: 1.04, lift: 1 }),
  f<WaistP>("long", "Long waist", { w: 0.99, hips: 0.97, low: 3.4, side: -0.1, seat: 0.94 }),
  f<WaistP>("hourglass", "Hourglass", { w: 0.92, hips: 1.08, low: -1, short: 4, side: 0.3, seat: 1.1, lift: 0.8 }),
  f<WaistP>("pear", "Pear", { w: 0.96, hips: 1.02, low: -1, short: 4, side: 0.1, seat: 1.14 }),
  f<WaistP>("toned", "Toned", { w: 1.02, hips: 0.97, abs: 0.6, seat: 1.08, lift: 1.6 }),
  f<WaistP>("soft", "Soft", { w: 1.15, hips: 1.11, soft: 0.45, side: 0.5, seat: 1.08, lift: -1.2 }),
  f<WaistP>("sturdy", "Sturdy", { w: 1.15, hips: 1.04, abs: 0.35, seat: 1.12, lift: 1 }),
  m<WaistP>("natural", "Natural", {}),
  m<WaistP>("slim", "Slim", { w: 0.93, hips: 0.94 }),
  m<WaistP>("straight", "Straight", { w: 1.08, hips: 0.97, side: -0.4 }),
  m<WaistP>("taper", "Tapered", { w: 0.95, hips: 0.97, abs: 0.6 }),
  m<WaistP>("cut", "Cut", { w: 0.97, abs: 0.9, side: 0.3 }),
  m<WaistP>("long", "Long waist", { w: 0.98, hips: 0.98, low: 3.4 }),
  m<WaistP>("high", "High waist", { w: 0.99, hips: 1.02, low: -3.4, side: 0.2 }),
  m<WaistP>("solid", "Solid", { w: 1.12, hips: 1.05, abs: 0.6 }),
  m<WaistP>("soft", "Soft", { w: 1.13, hips: 1.05, soft: 0.4, side: 0.4 }),
  m<WaistP>("round", "Round", { w: 1.22, hips: 1.08, soft: 0.85, side: 0.5 }),
];

/**
 * Arms, after real ones: women's have the lengths, girths and outline of a scanned body beside its own legs, and are as different
 * from each other as the 1,986 women in ANSUR II are for their height (upper arms from 0.86 to 1.19 times the middle one's and
 * forearms from 0.90 to 1.12, from the slimmest to the fullest one in twenty; 0.80 to 1.27 and 0.86 to 1.18, one in a hundred).
 */
export const ARMS: ShapeChoice<ArmsP>[] = [
  f<ArmsP>("natural", "Natural", {}),
  f<ArmsP>("slender", "Slender", { upper: 0.85, elbow: 0.9, fore: 0.89, wrist: 0.94, hand: 0.98 }),
  f<ArmsP>("delicate", "Fine wrists", { upper: 0.94, elbow: 0.93, fore: 0.92, wrist: 0.9, hand: 0.94 }),
  f<ArmsP>("long", "Long", { len: 1.06, upper: 0.93, elbow: 0.97, fore: 0.95, hand: 1.03 }),
  f<ArmsP>("dancer", "Dancer's", { len: 1.03, upper: 0.92, bulge: 0.25, elbow: 0.95, fore: 0.94, wrist: 0.92, cut: 0.2 }),
  f<ArmsP>("short", "Short", { len: 0.95, upper: 1.04, fore: 1.03, hand: 0.97 }),
  f<ArmsP>("soft", "Soft", { upper: 1.24, elbow: 1.14, fore: 1.1, wrist: 1.03 }),
  f<ArmsP>("toned", "Toned", { upper: 1.04, bulge: 0.45, fore: 1.05, cut: 0.35 }),
  f<ArmsP>("climber", "Climber's", { len: 1.02, upper: 1.05, bulge: 0.4, elbow: 1.03, fore: 1.16, wrist: 1.06, hand: 1.06, cut: 0.4 }),
  f<ArmsP>("strong", "Strong", { upper: 1.22, bulge: 0.5, elbow: 1.1, fore: 1.17, wrist: 1.08, hand: 1.05, cut: 0.5 }),
  m<ArmsP>("natural", "Natural", {}),
  m<ArmsP>("thin", "Thin", { upper: 0.86, elbow: 0.9, fore: 0.87, wrist: 0.92, hand: 0.97 }),
  m<ArmsP>("long", "Long & lean", { len: 1.05, upper: 0.95, elbow: 0.98, fore: 0.96, hand: 1.03 }),
  m<ArmsP>("wiry", "Wiry", { upper: 0.98, bulge: 0.55, elbow: 0.95, fore: 1.06, wrist: 0.96, cut: 0.55 }),
  m<ArmsP>("short", "Short & solid", { len: 0.95, upper: 1.09, bulge: 0.1, elbow: 1.06, fore: 1.08, wrist: 1.05 }),
  m<ArmsP>("toned", "Toned", { upper: 1.14, bulge: 0.5, elbow: 1.02, fore: 1.12, wrist: 1.02, cut: 0.6 }),
  m<ArmsP>("sailor", "Sailor's", { upper: 1.1, bulge: 0.4, elbow: 1.05, fore: 1.3, wrist: 1.1, hand: 1.08, cut: 0.5 }),
  m<ArmsP>("heavy", "Heavy", { upper: 1.17, elbow: 1.12, fore: 1.11, wrist: 1.07, hand: 1.03 }),
  m<ArmsP>("strong", "Strong", { upper: 1.34, bulge: 0.75, elbow: 1.1, fore: 1.3, wrist: 1.1, hand: 1.08, cut: 0.85 }),
  m<ArmsP>("powerful", "Powerful", { upper: 1.58, bulge: 0.85, elbow: 1.2, fore: 1.45, wrist: 1.18, hand: 1.12, cut: 1 }),
];

/**
 * Legs, after real ones: sizes and mixes of thigh, knee, calf and ankle from the measurements of about 13,000 people (NHANES
 * 2003–2006, ages 18–64, and the US Army's ANSUR II). Compared with their height, the slimmest and fullest one in twenty women
 * have thighs 0.82 and 1.31 times the middle one's, and calves 0.85 and 1.24 times; the two don't always go together.
 */
export const LEGS: ShapeChoice<LegsP>[] = [
  f<LegsP>("natural", "Natural", {}),
  // (sizes, from the slimmest to the fullest)
  f<LegsP>("veryslender", "Very slender", { thigh: 0.74, knee: 0.84, calf: 0.74, ankle: 0.88, full: -0.3, gather: -0.4 }),
  f<LegsP>("slender", "Slender", { thigh: 0.87, knee: 0.92, calf: 0.86, ankle: 0.94, full: -0.1 }),
  f<LegsP>("medium", "Medium", { thigh: 1.13, knee: 1.09, calf: 1.1, ankle: 1.07, full: 0.25, touch: 0.2 }),
  f<LegsP>("soft", "Soft", { thigh: 1.2, knee: 1.16, calf: 1.12, ankle: 1.12, full: 0.45, pad: 0.7, gather: -0.5, touch: 0.4 }),
  f<LegsP>("full", "Full", { thigh: 1.32, knee: 1.2, calf: 1.2, ankle: 1.12, full: 0.5, outer: 0.6, pad: 0.6, touch: 0.5 }),
  f<LegsP>("thick", "Thick", { thigh: 1.48, knee: 1.33, calf: 1.32, ankle: 1.2, full: 0.7, pad: 0.8, foot: 1.02, touch: 0.64 }),
  f<LegsP>("verythick", "Very thick", { thigh: 1.68, knee: 1.52, calf: 1.48, ankle: 1.33, full: 1, pad: 1.2, foot: 1.04, touch: 0.8 }),
  // (shapes)
  f<LegsP>("curvy", "Curvy", { len: 1.06, thigh: 1.12, knee: 1.02, calf: 1.13, ankle: 0.98, outer: 1.4, inner: 0.4, full: 0.05, gather: 0.2, touch: 0.3 }),
  f<LegsP>("fullthighs", "Full thighs, slim calves", { thigh: 1.36, knee: 1.08, calf: 0.94, ankle: 0.92, outer: 1.6, inner: 0.6, full: 0.05, touch: 0.42 }),
  f<LegsP>("fullcalves", "Slim thighs, full calves", { thigh: 0.9, knee: 1.02, calf: 1.3, ankle: 1.06, gather: 0.2 }),
  f<LegsP>("straight", "Straight", { thigh: 0.98, knee: 1.2, calf: 1.02, ankle: 1.36, full: 0.75, gather: -1 }),
  f<LegsP>("tapered", "Tapered", { thigh: 1.12, knee: 0.93, calf: 0.88, ankle: 0.82, outer: 0.6, full: -0.35, gather: -0.2 }),
  f<LegsP>("roundcalves", "Round calves", { thigh: 1, knee: 0.96, calf: 1.22, calfOut: 1.05, high: 0.03, ankle: 0.88, gather: 1 }),
  f<LegsP>("kneesin", "Knees in", { thigh: 1.08, knee: 1.06, calf: 1.02, outer: 0.8, full: 0.15, lean: 3.4 }),
  f<LegsP>("bowed", "Bowed", { thigh: 0.96, knee: 1.02, calf: 1.06, calfOut: 1.08, lean: -4.4 }),
  f<LegsP>("close", "Close together", { thigh: 1.06, full: 0.1, touch: 0.5 }),
  // (lengths)
  f<LegsP>("verylong", "Very long", { len: 1.06, thigh: 0.9, knee: 0.94, calf: 0.88, ankle: 0.94, gather: -0.3 }),
  f<LegsP>("long", "Long", { len: 1.035, thigh: 0.97, knee: 0.98, calf: 0.97 }),
  f<LegsP>("short", "Short", { len: 0.95, thigh: 1.08, knee: 1.06, calf: 1.1, ankle: 1.06, full: 0.15, foot: 0.97 }),
  // (what they do)
  f<LegsP>("runner", "Runner's", { len: 1.015, thigh: 0.92, bulge: 0.55, knee: 0.94, calf: 1.06, high: 0.035, ankle: 0.87, gather: 0.8, cut: 0.55 }),
  f<LegsP>("dancer", "Dancer's", { len: 1.02, thigh: 1.02, bulge: 0.4, knee: 0.96, calf: 1.16, high: 0.02, ankle: 0.9, gather: 0.7, cut: 0.35 }),
  f<LegsP>("skater", "Skater's", { thigh: 1.2, bulge: 0.7, knee: 1.02, calf: 1.04, ankle: 0.96, outer: 0.5, cut: 0.4 }),
  f<LegsP>("strong", "Strong", { thigh: 1.24, bulge: 0.8, knee: 1.12, calf: 1.28, ankle: 1.06, gather: 0.5, foot: 1.03, cut: 0.6 }),
  f<LegsP>("powerful", "Thick & strong", { thigh: 1.46, bulge: 1, knee: 1.24, calf: 1.46, ankle: 1.16, gather: 0.5, foot: 1.04, cut: 0.65, touch: 0.4 }),
  m<LegsP>("natural", "Natural", {}),
  m<LegsP>("veryslim", "Very slim", { thigh: 0.75, knee: 0.84, calf: 0.74, ankle: 0.88, full: -0.2, gather: -0.4 }),
  m<LegsP>("slim", "Slim", { thigh: 0.87, knee: 0.92, calf: 0.86, ankle: 0.93, full: -0.1 }),
  m<LegsP>("solid", "Solid", { thigh: 1.12, knee: 1.1, calf: 1.12, ankle: 1.08, full: 0.25 }),
  m<LegsP>("heavy", "Heavy", { thigh: 1.24, knee: 1.22, calf: 1.2, ankle: 1.18, full: 0.45, pad: 0.6, foot: 1.03, touch: 0.2 }),
  m<LegsP>("thick", "Thick", { thigh: 1.42, knee: 1.42, calf: 1.4, ankle: 1.32, full: 0.55, pad: 0.9, foot: 1.05, touch: 0.45 }),
  m<LegsP>("fullthighs", "Full thighs, slim calves", { thigh: 1.32, knee: 1.06, calf: 0.92, ankle: 0.93, outer: 0.8, full: 0.05, touch: 0.2 }),
  m<LegsP>("fullcalves", "Slim thighs, full calves", { thigh: 0.88, knee: 1.02, calf: 1.28, ankle: 1.04, gather: 0.3 }),
  m<LegsP>("straight", "Straight", { thigh: 0.96, knee: 1.14, calf: 0.98, ankle: 1.3, full: 0.75, gather: -1 }),
  m<LegsP>("bowed", "Bowed", { thigh: 1.02, bulge: 0.3, knee: 1.02, calf: 1.1, calfOut: 1.08, gather: 0.4, cut: 0.3, lean: -5 }),
  m<LegsP>("kneesin", "Knees in", { thigh: 1.02, knee: 1.06, calf: 0.98, full: 0.15, lean: 4 }),
  m<LegsP>("long", "Long", { len: 1.035, thigh: 0.97, knee: 0.97, calf: 0.96 }),
  m<LegsP>("stilts", "Very long", { len: 1.06, thigh: 0.88, knee: 0.93, calf: 0.86, ankle: 0.94, gather: -0.3, foot: 1.02 }),
  m<LegsP>("short", "Short & solid", { len: 0.95, thigh: 1.14, knee: 1.1, calf: 1.16, ankle: 1.08, full: 0.2 }),
  m<LegsP>("runner", "Runner's", { len: 1.02, thigh: 0.9, bulge: 0.6, knee: 0.94, calf: 1.05, high: 0.04, ankle: 0.88, gather: 0.9, cut: 0.6 }),
  m<LegsP>("footballer", "Footballer's", { thigh: 1.14, bulge: 0.7, knee: 1.02, calf: 1.24, ankle: 0.98, gather: 0.7, lean: -1.5, cut: 0.55 }),
  m<LegsP>("cyclist", "Cyclist's", { thigh: 1.3, bulge: 1.1, knee: 1.03, calf: 1.12, ankle: 0.92, gather: 0.6, cut: 0.7 }),
  m<LegsP>("powerful", "Powerful", { thigh: 1.44, bulge: 1.1, knee: 1.24, calf: 1.44, ankle: 1.18, gather: 0.5, foot: 1.06, cut: 0.75 }),
];

const set = (shoulders: string, chest: string, waist: string, arms: string, legs: string): Record<ShapePart, string> => ({ shoulders, chest, waist, arms, legs });

/** The builds: a height, a head size and five shapes that go together. */
export const BUILDS: ShapeChoice<BuildP>[] = [
  f<BuildP>("average", "Natural", { parts: set("natural", "natural", "natural", "natural", "natural") }),
  f<BuildP>("slim", "Slender", { parts: set("narrow", "slight", "slim", "slender", "slender") }),
  f<BuildP>("petite", "Petite", { height: 0.93, head: 1.02, parts: set("narrow", "petite", "natural", "delicate", "short") }),
  f<BuildP>("tall", "Tall", { height: 1.035, parts: set("natural", "natural", "long", "long", "long") }),
  f<BuildP>("willowy", "Long-limbed", { height: 1.015, head: 0.99, parts: set("delicate", "petite", "natural", "long", "verylong") }),
  f<BuildP>("dancer", "Dancer", { parts: set("dancer", "petite", "natural", "dancer", "dancer") }),
  f<BuildP>("runner", "Runner", { height: 1.01, parts: set("natural", "slight", "toned", "slender", "runner") }),
  f<BuildP>("swimmer", "Swimmer", { height: 1.02, parts: set("swimmer", "swimmer", "natural", "long", "natural") }),
  f<BuildP>("athletic", "Athletic", { height: 1.01, parts: set("toned", "broad", "toned", "toned", "skater") }),
  f<BuildP>("climber", "Climber", { height: 0.98, parts: set("toned", "swimmer", "slim", "climber", "natural") }),
  f<BuildP>("skater", "Street skater", { head: 1.06, parts: set("delicate", "high", "high", "delicate", "long") }),
  f<BuildP>("rider", "Rider", { head: 1.06, parts: set("sloping", "high", "pear", "natural", "curvy") }),
  f<BuildP>("hourglass", "Hourglass", { head: 1.08, parts: set("rounded", "full", "hourglass", "delicate", "natural") }),
  f<BuildP>("curvy", "Curvy", { height: 0.985, head: 1.12, parts: set("rounded", "full", "pear", "natural", "curvy") }),
  f<BuildP>("fighter", "Fighter", { height: 1.015, parts: set("strong", "strong", "sturdy", "strong", "strong") }),
  m<BuildP>("average", "Natural", { parts: set("natural", "natural", "natural", "natural", "natural") }),
  m<BuildP>("slim", "Lean", { parts: set("narrow", "slim", "slim", "thin", "slim") }),
  m<BuildP>("young", "Young", { height: 0.93, head: 1.03, parts: set("narrow", "slim", "natural", "thin", "slim") }),
  m<BuildP>("tall", "Tall", { height: 1.035, parts: set("square", "natural", "long", "long", "long") }),
  m<BuildP>("lanky", "Long-limbed", { height: 1.015, head: 0.99, parts: set("bony", "slim", "slim", "long", "stilts") }),
  m<BuildP>("runner", "Runner", { parts: set("natural", "lean", "taper", "wiry", "runner") }),
  m<BuildP>("wiry", "Wiry", { height: 0.98, parts: set("bony", "lean", "cut", "wiry", "slim") }),
  m<BuildP>("wanderer", "Wanderer", { height: 1.01, parts: set("sloping", "natural", "natural", "natural", "long") }),
  m<BuildP>("swimmer", "Swimmer", { height: 1.02, parts: set("swimmer", "vee", "taper", "long", "natural") }),
  m<BuildP>("athletic", "Athletic", { height: 1.01, parts: set("athletic", "athletic", "cut", "toned", "footballer") }),
  m<BuildP>("sailor", "Sailor", { height: 0.99, parts: set("boxer", "flat", "natural", "sailor", "natural") }),
  m<BuildP>("warrior", "Warrior", { height: 1.02, parts: set("athletic", "vee", "taper", "strong", "cyclist") }),
  m<BuildP>("muscular", "Mountain", { height: 1.035, head: 1.01, parts: set("mountain", "powerful", "solid", "powerful", "powerful") }),
  m<BuildP>("stocky", "Stocky", { height: 0.945, head: 1.02, parts: set("boxer", "barrel", "solid", "short", "short") }),
  m<BuildP>("big", "Sturdy", { height: 1.01, head: 1.01, parts: set("boxer", "barrel", "round", "heavy", "heavy") }),
];

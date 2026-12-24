/**
 * Body shapes: how someone's shoulders, chest, waist (with the hips), arms
 * and legs are made, ten kinds of each for women and ten for men, and the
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
  /** How full the sides are between the waist and the hips (0 usual, + rounder, − straighter). */
  side?: number;
  /** Stomach muscles that show (0 … 1). */
  abs?: number;
  /** A soft, round middle (0 … 1). */
  soft?: number;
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
  f<ShouldersP>("narrow", "Narrow", { w: 0.79, cap: 0.92, drop: 1, neck: 0.94 }),
  f<ShouldersP>("delicate", "Delicate", { w: 0.89, cap: 0.72, drop: -1, neck: 0.82, long: 1, bone: 1 }),
  f<ShouldersP>("sloping", "Sloping", { w: 0.95, drop: 7.5, cap: 1, long: 1 }),
  f<ShouldersP>("dancer", "Dancer's", { w: 0.98, drop: 3, cap: 0.88, neck: 0.9, long: 4, bone: 0.8 }),
  f<ShouldersP>("square", "Square", { w: 1.1, drop: -3.8, cap: 0.9, bone: 0.6 }),
  f<ShouldersP>("rounded", "Rounded", { w: 0.97, drop: 3, cap: 1.5 }),
  f<ShouldersP>("toned", "Toned", { w: 1.1, cap: 1.34, trap: 0.45, neck: 1.05 }),
  f<ShouldersP>("swimmer", "Swimmer's", { w: 1.27, drop: -0.5, cap: 1.12, trap: 0.35, neck: 1.08 }),
  f<ShouldersP>("strong", "Strong", { w: 1.26, drop: 1.5, cap: 1.68, trap: 1, neck: 1.28, long: -1.5 }),
  m<ShouldersP>("natural", "Natural", {}),
  m<ShouldersP>("narrow", "Narrow", { w: 0.79, cap: 0.84, drop: 1, neck: 0.86 }),
  m<ShouldersP>("bony", "Bony", { w: 0.95, drop: -3, cap: 0.7, neck: 0.8, long: 1, bone: 1 }),
  m<ShouldersP>("sloping", "Sloping", { w: 0.96, drop: 9, trap: 0.45, long: 2, neck: 1.04 }),
  m<ShouldersP>("square", "Square", { w: 1.09, drop: -4.2, cap: 0.95, bone: 0.4 }),
  m<ShouldersP>("broad", "Broad & flat", { w: 1.22, drop: -2, cap: 0.86, long: 2, bone: 0.6 }),
  m<ShouldersP>("boxer", "Boxer's", { w: 1.04, drop: 4, cap: 1.42, trap: 0.9, neck: 1.2, long: -1 }),
  m<ShouldersP>("swimmer", "Swimmer's", { w: 1.25, drop: 1, cap: 1.14, trap: 0.4, neck: 1.08 }),
  m<ShouldersP>("athletic", "Athletic", { w: 1.14, cap: 1.32, trap: 0.55, neck: 1.14 }),
  m<ShouldersP>("mountain", "Mountain", { w: 1.36, drop: 3, cap: 1.68, trap: 1, neck: 1.55, long: -3 }),
];

export const CHESTS: ShapeChoice<ChestP>[] = [
  f<ChestP>("natural", "Natural", {}),
  f<ChestP>("slight", "Slight", { w: 0.85, pit: 0.86, ribs: 0.94, bust: 0.25, deep: 0.5 }),
  f<ChestP>("petite", "Petite", { w: 0.9, pit: 0.9, ribs: 0.94, bust: 0.6, low: -2 }),
  f<ChestP>("narrow", "Narrow ribs", { w: 0.94, pit: 0.9, ribs: 0.76, bust: 0.95 }),
  f<ChestP>("high", "High", { w: 0.99, ribs: 0.92, bust: 1.05, low: -5 }),
  f<ChestP>("low", "Low & soft", { w: 1.04, ribs: 1.1, bust: 1.2, low: 4.5 }),
  f<ChestP>("full", "Full", { w: 1.14, pit: 1.04, ribs: 0.98, bust: 1.5, low: 1 }),
  f<ChestP>("broad", "Broad ribs", { w: 1.13, pit: 1.12, ribs: 1.28, bust: 0.7 }),
  f<ChestP>("swimmer", "Swimmer's", { w: 1.1, pit: 1.24, ribs: 0.94, bust: 0.5, pecs: 0.4 }),
  f<ChestP>("strong", "Strong", { w: 1.24, pit: 1.3, ribs: 1.18, bust: 0.85, pecs: 0.8 }),
  m<ChestP>("natural", "Natural", {}),
  m<ChestP>("slim", "Slim", { w: 0.85, pit: 0.85, ribs: 0.9, deep: 0.6 }),
  m<ChestP>("narrow", "Narrow & long", { w: 0.78, pit: 0.76, ribs: 0.9, low: 5, deep: 0.4 }),
  m<ChestP>("lean", "Lean & cut", { w: 0.94, pit: 0.98, ribs: 0.84, pecs: 0.6 }),
  m<ChestP>("flat", "Broad & flat", { w: 1.12, pit: 1.08, ribs: 1.16, deep: 0.2 }),
  m<ChestP>("vee", "V-shaped", { w: 1.1, pit: 1.22, ribs: 0.88, pecs: 0.55, low: -2 }),
  m<ChestP>("athletic", "Athletic", { w: 1.14, pit: 1.12, ribs: 1.02, pecs: 0.8, deep: 1.3 }),
  m<ChestP>("barrel", "Barrel", { w: 1.26, pit: 1.12, ribs: 1.42, pecs: 0.1, deep: 2, low: 2 }),
  m<ChestP>("soft", "Soft", { w: 1.1, pit: 0.98, ribs: 1.2, low: 5, deep: 1.7 }),
  m<ChestP>("powerful", "Powerful", { w: 1.36, pit: 1.4, ribs: 1.2, pecs: 1, deep: 1.8 }),
];

export const WAISTS: ShapeChoice<WaistP>[] = [
  f<WaistP>("natural", "Natural", {}),
  f<WaistP>("slim", "Slim", { w: 0.86, hips: 0.82 }),
  f<WaistP>("straight", "Straight", { w: 1.22, hips: 0.86, side: -0.8 }),
  f<WaistP>("high", "High waist", { w: 0.9, hips: 1, low: -8, side: 0.4 }),
  f<WaistP>("long", "Long waist", { w: 0.94, hips: 0.93, low: 7, side: -0.3 }),
  f<WaistP>("hourglass", "Hourglass", { w: 0.8, hips: 1.16, side: 0.8, low: -1 }),
  f<WaistP>("pear", "Pear", { w: 0.98, hips: 1.28, low: -3, side: -0.2 }),
  f<WaistP>("toned", "Toned", { w: 0.98, hips: 0.95, abs: 1 }),
  f<WaistP>("soft", "Soft", { w: 1.2, hips: 1.12, soft: 0.8, side: 0.9 }),
  f<WaistP>("sturdy", "Sturdy", { w: 1.34, hips: 1.08, abs: 0.7, side: 0.1 }),
  m<WaistP>("natural", "Natural", {}),
  m<WaistP>("slim", "Slim", { w: 0.86, hips: 0.88, side: 0.2 }),
  m<WaistP>("straight", "Straight", { w: 1.18, hips: 0.92, side: -0.8 }),
  m<WaistP>("taper", "Tapered", { w: 0.84, hips: 0.8, low: 1, abs: 0.5 }),
  m<WaistP>("cut", "Cut", { w: 0.9, hips: 1.02, abs: 1, side: 0.9 }),
  m<WaistP>("long", "Long waist", { w: 0.92, hips: 0.95, low: 7 }),
  m<WaistP>("high", "High waist", { w: 0.96, hips: 1.05, low: -8, side: 0.4 }),
  m<WaistP>("solid", "Solid", { w: 1.28, hips: 1.1, abs: 0.4, side: 0.1 }),
  m<WaistP>("soft", "Soft", { w: 1.24, hips: 1.08, soft: 0.7, side: 0.8 }),
  m<WaistP>("round", "Round", { w: 1.42, hips: 1.12, soft: 1.15, side: 1 }),
];

export const ARMS: ShapeChoice<ArmsP>[] = [
  f<ArmsP>("natural", "Natural", {}),
  f<ArmsP>("slender", "Slender", { upper: 0.76, elbow: 0.84, fore: 0.8, wrist: 0.88, hand: 0.94 }),
  f<ArmsP>("delicate", "Fine wrists", { upper: 0.98, elbow: 0.82, fore: 0.86, wrist: 0.68, hand: 0.85 }),
  f<ArmsP>("long", "Long", { len: 1.12, upper: 0.9, elbow: 0.94, fore: 0.94, wrist: 0.96, hand: 1.08 }),
  f<ArmsP>("dancer", "Dancer's", { len: 1.05, upper: 0.92, bulge: 0.5, elbow: 0.8, fore: 1, wrist: 0.8, cut: 0.45 }),
  f<ArmsP>("short", "Short", { len: 0.9, upper: 1.08, fore: 1.06, hand: 0.92 }),
  f<ArmsP>("soft", "Soft", { upper: 1.44, elbow: 1.24, fore: 1.16, wrist: 1, hand: 0.98 }),
  f<ArmsP>("toned", "Toned", { upper: 1.12, bulge: 1, elbow: 0.96, fore: 1.14, cut: 0.8 }),
  f<ArmsP>("climber", "Climber's", { len: 1.04, upper: 1.12, bulge: 0.8, elbow: 1.02, fore: 1.52, wrist: 1.08, hand: 1.14, cut: 0.8 }),
  f<ArmsP>("strong", "Strong", { upper: 1.54, bulge: 1, elbow: 1.22, fore: 1.44, wrist: 1.16, hand: 1.12, cut: 1 }),
  m<ArmsP>("natural", "Natural", {}),
  m<ArmsP>("thin", "Thin", { upper: 0.68, elbow: 0.78, fore: 0.72, wrist: 0.8, hand: 0.94 }),
  m<ArmsP>("long", "Long & lean", { len: 1.12, upper: 0.84, elbow: 0.92, fore: 0.9, wrist: 0.94, hand: 1.08 }),
  m<ArmsP>("wiry", "Wiry", { len: 1.02, upper: 0.88, bulge: 1, elbow: 0.82, fore: 1.04, wrist: 0.84, cut: 1 }),
  m<ArmsP>("short", "Short & solid", { len: 0.9, upper: 1.2, bulge: 0.3, elbow: 1.12, fore: 1.18, wrist: 1.1 }),
  m<ArmsP>("toned", "Toned", { upper: 1.08, bulge: 0.7, fore: 1.08, cut: 0.7 }),
  m<ArmsP>("sailor", "Sailor's", { upper: 1.04, bulge: 0.4, elbow: 1.06, fore: 1.46, wrist: 1.16, hand: 1.14, cut: 0.6 }),
  m<ArmsP>("heavy", "Heavy", { upper: 1.34, elbow: 1.24, fore: 1.2, wrist: 1.14, hand: 1.06 }),
  m<ArmsP>("strong", "Strong", { upper: 1.32, bulge: 1, elbow: 1.14, fore: 1.28, wrist: 1.1, hand: 1.06, cut: 0.9 }),
  m<ArmsP>("powerful", "Powerful", { upper: 1.62, bulge: 1, elbow: 1.3, fore: 1.52, wrist: 1.22, hand: 1.16, cut: 1 }),
];

export const LEGS: ShapeChoice<LegsP>[] = [
  f<LegsP>("natural", "Natural", {}),
  f<LegsP>("slender", "Slender", { thigh: 0.84, knee: 0.92, calf: 0.85, ankle: 0.9, foot: 0.96 }),
  f<LegsP>("long", "Long", { len: 1.06, thigh: 0.94, knee: 0.96, calf: 0.95, ankle: 0.95, high: 0.02 }),
  f<LegsP>("verylong", "Very long", { len: 1.11, thigh: 0.84, knee: 0.92, calf: 0.86, ankle: 0.88, high: 0.03 }),
  f<LegsP>("short", "Short", { len: 0.91, thigh: 1.05, calf: 1.06, foot: 0.92 }),
  f<LegsP>("dancer", "Dancer's", { len: 1.04, thigh: 1, bulge: 0.35, knee: 0.92, calf: 1.16, high: 0.04, ankle: 0.82, foot: 0.95, cut: 0.5 }),
  f<LegsP>("runner", "Runner's", { len: 1.03, thigh: 0.96, bulge: 0.7, knee: 0.98, calf: 1.14, high: 0.03, ankle: 0.9, cut: 0.9 }),
  f<LegsP>("skater", "Skater's", { thigh: 1.22, bulge: 0.8, knee: 1, calf: 1.02, ankle: 0.92, cut: 0.6 }),
  f<LegsP>("curvy", "Curvy", { thigh: 1.24, knee: 1.08, calf: 1.14, ankle: 0.98 }),
  f<LegsP>("strong", "Strong", { thigh: 1.3, bulge: 1, knee: 1.16, calf: 1.34, ankle: 1.08, foot: 1.06, cut: 1 }),
  m<LegsP>("natural", "Natural", {}),
  m<LegsP>("slim", "Slim", { thigh: 0.8, knee: 0.86, calf: 0.8, ankle: 0.88 }),
  m<LegsP>("long", "Long", { len: 1.07, thigh: 0.92, knee: 0.94, calf: 0.94, ankle: 0.94 }),
  m<LegsP>("stilts", "Very long", { len: 1.11, thigh: 0.78, knee: 0.86, calf: 0.8, ankle: 0.88, foot: 1.06 }),
  m<LegsP>("short", "Short & solid", { len: 0.92, thigh: 1.12, knee: 1.08, calf: 1.12, ankle: 1.06 }),
  m<LegsP>("runner", "Runner's", { len: 1.04, thigh: 0.95, bulge: 0.7, knee: 0.96, calf: 1.12, high: 0.04, ankle: 0.88, cut: 0.9 }),
  m<LegsP>("footballer", "Footballer's", { thigh: 1.14, bulge: 0.6, knee: 1.02, calf: 1.36, high: 0.01, ankle: 0.96, cut: 0.8 }),
  m<LegsP>("cyclist", "Cyclist's", { thigh: 1.3, bulge: 1, knee: 1, calf: 1.1, ankle: 0.92, cut: 0.8 }),
  m<LegsP>("heavy", "Heavy", { len: 0.98, thigh: 1.26, knee: 1.2, calf: 1.22, ankle: 1.16, foot: 1.06 }),
  m<LegsP>("powerful", "Powerful", { thigh: 1.44, bulge: 1, knee: 1.24, calf: 1.46, ankle: 1.16, foot: 1.1, cut: 1 }),
];

const set = (shoulders: string, chest: string, waist: string, arms: string, legs: string): Record<ShapePart, string> => ({ shoulders, chest, waist, arms, legs });

/** The builds: a height, a head size and five shapes that go together. */
export const BUILDS: ShapeChoice<BuildP>[] = [
  f<BuildP>("average", "Natural", { parts: set("natural", "natural", "natural", "natural", "natural") }),
  f<BuildP>("slim", "Slender", { height: 1.01, parts: set("narrow", "slight", "slim", "slender", "slender") }),
  f<BuildP>("petite", "Petite", { height: 0.91, head: 1.03, parts: set("narrow", "petite", "natural", "delicate", "short") }),
  f<BuildP>("tall", "Tall", { height: 1.045, head: 0.98, parts: set("square", "natural", "long", "long", "long") }),
  f<BuildP>("willowy", "Long-limbed", { height: 1.02, head: 0.96, parts: set("sloping", "slight", "slim", "long", "verylong") }),
  f<BuildP>("dancer", "Dancer", { head: 0.97, parts: set("dancer", "petite", "toned", "dancer", "dancer") }),
  f<BuildP>("runner", "Runner", { height: 1.01, head: 0.97, parts: set("square", "slight", "toned", "toned", "runner") }),
  f<BuildP>("swimmer", "Swimmer", { height: 1.03, head: 0.96, parts: set("swimmer", "swimmer", "straight", "long", "long") }),
  f<BuildP>("athletic", "Athletic", { height: 1.01, head: 0.98, parts: set("toned", "broad", "toned", "toned", "skater") }),
  f<BuildP>("climber", "Climber", { height: 0.97, parts: set("toned", "swimmer", "slim", "climber", "slender") }),
  f<BuildP>("skater", "Street skater", { height: 1, head: 0.98, parts: set("delicate", "high", "high", "slender", "skater") }),
  f<BuildP>("rider", "Rider", { height: 1, parts: set("sloping", "petite", "pear", "natural", "curvy") }),
  f<BuildP>("hourglass", "Hourglass", { height: 1.01, parts: set("rounded", "full", "hourglass", "delicate", "dancer") }),
  f<BuildP>("curvy", "Curvy", { parts: set("rounded", "full", "soft", "soft", "curvy") }),
  f<BuildP>("fighter", "Fighter", { height: 1.03, head: 0.97, parts: set("strong", "strong", "sturdy", "strong", "strong") }),
  m<BuildP>("average", "Natural", { parts: set("natural", "natural", "natural", "natural", "natural") }),
  m<BuildP>("slim", "Lean", { parts: set("narrow", "slim", "slim", "thin", "slim") }),
  m<BuildP>("young", "Young", { height: 0.9, head: 1.05, parts: set("narrow", "slim", "natural", "thin", "slim") }),
  m<BuildP>("tall", "Tall", { height: 1.045, head: 0.98, parts: set("square", "natural", "long", "long", "long") }),
  m<BuildP>("lanky", "Long-limbed", { height: 1.02, head: 0.96, parts: set("bony", "narrow", "slim", "long", "stilts") }),
  m<BuildP>("runner", "Runner", { height: 1.01, head: 0.97, parts: set("natural", "lean", "taper", "wiry", "runner") }),
  m<BuildP>("wiry", "Wiry", { height: 0.97, parts: set("bony", "lean", "cut", "wiry", "runner") }),
  m<BuildP>("wanderer", "Wanderer", { height: 1.02, head: 0.98, parts: set("sloping", "vee", "taper", "natural", "long") }),
  m<BuildP>("swimmer", "Swimmer", { height: 1.03, head: 0.95, parts: set("swimmer", "vee", "taper", "long", "long") }),
  m<BuildP>("athletic", "Athletic", { height: 1.01, head: 0.97, parts: set("athletic", "athletic", "cut", "toned", "footballer") }),
  m<BuildP>("sailor", "Sailor", { height: 0.99, parts: set("boxer", "flat", "straight", "sailor", "natural") }),
  m<BuildP>("warrior", "Warrior", { height: 1.03, head: 0.95, parts: set("athletic", "powerful", "taper", "strong", "cyclist") }),
  m<BuildP>("muscular", "Mountain", { height: 1.045, head: 0.95, parts: set("mountain", "powerful", "solid", "powerful", "powerful") }),
  m<BuildP>("stocky", "Stocky", { height: 0.92, head: 1.01, parts: set("boxer", "barrel", "solid", "short", "short") }),
  m<BuildP>("big", "Sturdy", { height: 1.02, head: 0.99, parts: set("boxer", "barrel", "round", "heavy", "heavy") }),
];

/**
 * Clothes, cut on the skeleton: each garment has a fit (how much room it
 * leaves), a length, a neck, sleeves, a fabric (how it folds, shines and
 * what its surface is like) and the details that make it what it is: ribs,
 * seams, plackets, zips, drawcords, pockets.
 */
import { bottomOf, choiceOf, type BottomP, type Fabric, type Look, type TopP } from "@/lib/adventure/looks";
import { byRow, BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, hash, lerp, oval, smooth, smoothstep, type Art, type P, type Pt } from "./canvas";
import { button, flap, fold, fur, gloss, rib, seam, surface } from "./cloth";
import { around, armless, has, isDress, type Outfit } from "./fit";
import { CUT_PRINTS, pattern, type Place } from "./prints";
import { backStraps, blocks, cutOut, hoodFur, layerUnder, sleeveBlocks, sleeveTrims, trims } from "./trims";
import { snug, M, foldsBack, foreLine, foreOf, trunkCore, armLine, armRegion, makeHand, topPoints, trunkLine, trunkRows, trunkShoulders, touches, seenOf } from "./body";
import { CX, along, outward, armSeam, crouched, hipAt, hipLine, hipsOf, sidesOf, thighTop, drape, easeBy, folded, limbShape, limbT, on, seamAt, standing, wide, yoke, type Arm, type Profile, type HipLine, type Leg, type Rig } from "./rig";
import { overLegs } from "./overlegs";
import { chestEdge, chestRounds, shadeArm, legLight, shadeLeg, shadeTrunk, type Fold } from "./form";

const FITS = { fitted: [0.8, 0.08, 0.8], regular: [1.7, 0.3, 1.4], relaxed: [2.7, 0.56, 2.3], oversized: [4.8, 0.86, 3.9] } as const;

const isDressLen = (len: TopP["len"]) => ["dress", "midi", "maxi"].includes(len);

/** How far out the legs reach on each side at a height, with `ease` of room, for what hangs round them: straight down, or a little in, from the widest place over it. */
function legReach(R: Rig, top: number, hem: number, ease: number): (y: number, side: number) => number {
  const sides = ([-1, 1] as const).map((s) => {
    const leg = R.legs.find((l) => l.side === s)!;
    const line = hipLine(R, leg, leg.skin, 0);
    const low = Array.from({ length: 40 }, (_, i) => on(leg, 0.3 + i * 0.045, wide(leg.skin, 0.3 + i * 0.045, 1)));
    return [...line.pts.map((q) => [q[0], q[1]] as P), ...low].filter((q) => q[1] > top && q[1] < hem + 6).map((q) => [q[1], (q[0] - R.T(0, q[1])[0]) * s] as const);
  });
  return (y, side) => sides[side < 0 ? 0 : 1].reduce((w, [ry, rx]) => (ry < y + 3 ? Math.max(w, rx + ease - Math.max(0, y - ry) * 0.05) : w), 0);
}

/** Sitting: the thighs as they lie in a skirt, a dress or a coat, with its room, so none of them shows over the lap. */
const lapOf = (g: Art, R: Rig, ease: number, hem: number): Mask | null =>
  R.seat ? g.round(R.legs.map((leg) => g.mask(limbShape(leg, easeBy(leg.skin, () => ease), 0.04, 1.12))).reduce((a, b) => a.or(b)), Math.max(1, Math.round(g.px(5)))).where((_x, y) => g.dy(y) < hem - 2) : null;

/** The light on cloth over a lap that's seen from the side: bright along the top of the thigh, turning away down the side and past the knee. */
const lapLight = (R: Rig) => {
  const leg = R.legs.find((l) => l.front) ?? R.legs[0];
  const rows = Array.from({ length: 12 }, (_, i): P => { const t = 0.1 + i * 0.08; const [p, q] = [on(leg, t, wide(leg.skin, t, 1)), on(leg, t, -wide(leg.skin, t, 2))]; return p[1] < q[1] ? p : q; });
  const way = rows[11][0] > rows[0][0] ? 1 : -1;
  return (x: number, y: number) => {
    const near = rows.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a));
    return 0.9 - 0.5 * smoothstep((y - near[1] + 4) / 56) - (way > 0 ? 0.34 : -0.1) * smoothstep(((x - rows[7][0]) * way) / 26);
  };
};

/** What of a top shows from behind: no opening, buttons, pockets or collar's leaves. */
const REAR = new Set<string>(["hem", "cuffs", "belt", "panels", "colourBlock", "bracers", "tuck", "sleevesInner", "cape", "patch", "racer", "furCollar", "thumbholes",
  "racing", "vyoke", "bands", "ringer", "cricket", "cinch", "epaulettes", "braces", "peplum", "asymhem", "crossback", "lowback", "tails", "waistseam", "frills", "smock", "elbows", "gilet", "furCuffs", "sash", "wrapSash"]);
const fromBehind = (p: TopP): TopP => ({ ...p, open: undefined, neck: p.neck === "strap" ? "scoop" : ["turtle", "stand", "funnel", "halter", "oneshoulder", "collar", "polo", "camp", "peterpan", "sailor"].includes(p.neck) ? p.neck : "crew", extras: p.extras?.filter((x) => REAR.has(x)) });

export function makeOutfit(look: Look, R: Rig): Outfit {
  const worn = (choiceOf(look, "top") as unknown as { p: TopP }).p;
  const own = R.rear ? fromBehind(worn) : worn;
  const bottom = bottomOf(look);
  // a close top goes into a skirt's waistband
  const tucked = R.sex === "f" && bottom.kind === "skirt" && own.fit === "fitted" && own.len === "waist" && !own.open && !own.legs && !own.extras?.includes("hem");
  const p: TopP = tucked ? { ...own, extras: [...(own.extras ?? []), "tuck"] } : own;
  const m = R.m;
  const woman = R.sex === "f";
  const fit = p.fit ?? "regular";
  const outer = !!p.open;
  const [e0, box0, room] = FITS[fit];
  // a man's shirt hangs from the chest rather than going in at the waist
  const box = woman ? box0 : Math.max(box0, 0.34);
  const e = e0 + (outer ? 1.2 : 0) + (p.pattern === "quilted" ? 3 : 0);
  const waistband = woman ? lerp(m.waist, m.hipTop, bottom.cut === "leggings" || bottom.cut === "wide" || bottom.kind === "skirt" ? 0.35 : 0.6) : m.hipTop - 1;
  const peplum = own.extras?.includes("peplum") ?? false;
  const bibbed = (worn.extras?.includes("bib") ?? false) && !isDressLen(p.len);
  // (under overalls a shirt ends inside their waistband)
  const hem = worn.legs ? waistband + 4 : bibbed ? waistband + 0.6 : {
    crop: woman ? Math.min(R.bustY + R.bustR + 13, waistband - 5) : lerp(m.under, m.waist, 0.45),
    waist: p.extras?.includes("tuck") ? waistband + 2 : m.hipTop + (woman ? 1 : 3),
    hip: lerp(m.hipTop, m.hip, 0.72),
    tunic: m.crotch + (R.seat ? 9 : 16),
    // (over a lap, the hem lies along the knees)
    dress: m.knee - (R.seat ? 1 : 25),
    midi: m.knee + (R.seat ? 16 : 28),
    maxi: m.ankle - 9,
    coat: m.knee - (R.seat ? 3 : 32),
    longcoat: m.knee + (R.seat ? 9 : 18),
  }[p.len];
  const flared = ["dress", "midi", "maxi", "coat", "longcoat", "tunic"].includes(p.len);
  const flare = R.seat ? 0 : (p.flare ?? 0);
  const drape = woman && !(flared && flare >= 2) ? { fitted: 0, regular: 0.16, relaxed: 0.5, oversized: 0.8 }[fit] : 0;
  const legs0 = bottom.kind === "skirt" ? 1.2 : bottom.kind === "shorts" ? (woman ? 3.4 : 2.4) : CUTS[bottom.cut ?? "straight"].room[0] + 0.8;
  const over = !flared && hem > waistband + 3 ? legs0 : 0;
  const reach = R.seat && flared && hem > m.hip + 4 ? legReach(R, m.hipTop, hem, isDressLen(p.len) ? 1.2 : legs0 + 2.4) : null;
  const hips = R.hipsAside && !R.seat ? hipAt(R) : null;
  const gw = (y: number, side = 0): number => {
    const body = hips && side && y > m.hipTop - 4 && y < m.crotch + 12 ? hips(y, side) : R.bw(y, side);
    const straight = Math.max(R.bw(m.chest) * 0.97, R.bw(m.hip) * 0.93);
    let w = body;
    if (y > m.armpit) {
      const k = flared && flare >= 2 ? 0.08 : box;
      w = lerp(body, Math.max(body, straight), k * smoothstep((y - m.armpit) / 24));
    }
    // a loose top hangs from a woman's chest, rather than going in under it
    if (drape && y > R.bustY) w = Math.max(w, lerp(w, lerp(R.bw(R.bustY, side), Math.max(R.bw(m.hipTop), straight * 0.96), clamp((y - R.bustY) / (m.hipTop - R.bustY), 0, 1)), drape));
    if (p.extras?.some((x) => x === "belt" || ["sash", "wrapSash", "laces", "cinch", "peplum", "waistseam"].includes(x))) w = lerp(w, body, Math.exp(-(((y - m.waist) / 12) ** 2)));
    if (peplum && y > m.waist) w = Math.max(w, lerp(R.bw(m.waist), R.bw(m.hip) + 9, ((y - m.waist) / (hem - m.waist)) ** 0.8));
    if (flared && y > m.hipTop) {
      const t = clamp((y - m.hipTop) / (hem - m.hipTop), 0, 1.1);
      const legs = R.bw(m.hip) + 2;
      const end = [legs + 3, legs + 7, legs + 15, legs + 23][Math.min(3, Math.round(flare))] * (hem > m.knee ? 1 + (flare >= 2 ? 0.16 : 0.02) : 1);
      w = Math.max(w, lerp(R.bw(m.hipTop), end, flare >= 2 ? t ** 0.8 : t));
    }
    if (reach && y > m.hipTop) w = Math.max(w, Math.min(w + (R.seat ? 90 : 12), side ? reach(y, side) : Math.min(reach(y, -1), reach(y, 1))) - e);
    // worn over trousers it goes round them, not behind them
    if (over) w = Math.max(w, lerp(w, body + over - e, smoothstep((y - waistband + 14) / 16)));
    // (however loose it is, it lies close over the fullest place of a woman's chest)
    const close = woman ? Math.max(0, e - 2.2) * 0.85 * Math.exp(-(((y - R.bustY) / 13) ** 2)) : 0;
    // (a ribbed band draws it in a little at the bottom)
    const drawn = p.extras?.includes("hem") ? 1.3 * smoothstep((y - hem + HEM_BAND + 3) / 5) : 0;
    const all = w + e - close - drawn + R.belly(y);
    // (under overalls it's drawn in by their waistband)
    return bibbed ? lerp(all, Math.min(all, body + 1.1), smoothstep((y - m.waist + 7) / (waistband - m.waist + 5))) : all;
  };
  const fabric = p.fabric ?? (p.pattern === "denim" ? "denim" : p.pattern === "cable" || p.pattern === "rib" ? "knit" : "jersey");
  const raglan = p.pattern === "raglan";
  const gilet = p.extras?.includes("gilet") ?? false;
  // over legs that are lifted or apart, it lies on them
  const rig = flared && hem > m.hip + 4 ? overLegs(R, { gw: (y, s) => gw(y, s), hem, full: isDressLen(p.len) ? [1.3, 1.55, 1.9, 2.3][Math.min(3, Math.round(flare))] : 1.7, ease: isDressLen(p.len) ? 1.2 : bottom.kind === "trousers" ? Math.max(...CUTS[bottom.cut ?? "straight"].room.slice(0, 3)) + 2.6 : legs0 + 1.4 }) : R;
  return { p, fabric, gw, hem, outer, ...(rig === R ? {} : { over: rig }), room: gilet ? 1.4 : room + (outer ? 0.8 : 0) + (p.pattern === "quilted" ? 2.6 : 0), lift: p.pattern === "quilted" ? 2 : outer ? 1.2 : 0.6, mat: M.top, sleeveMat: raglan ? M.accent : gilet || p.extras?.includes("sleevesInner") ? M.inner : M.top, waistband, worn };
}

// --- tops ---------------------------------------------------------------------------------------------

/** One side of a top, from the neck round the shoulder and down to the hem. */
function sideOf(R: Rig, o: Outfit, side: number, hem = o.hem): Pt[] {
  const m = R.m;
  const n = R.neckW + 1.6;
  const slope = m.shoulder - m.neck;
  // the shoulders themselves are added by `shoulders`, from the line they share with the arms
  // (from the side, a thick or loose top stands out more and more from the neck down to the armpit, with no step there)
  const stands = R.aside ? Math.max(0, o.gw(m.armpit + 1, side) - R.bw(m.armpit + 1, side) - 1 - o.lift * 0.6) : 0;
  const pts: Pt[] = R.aside ? topPoints(R, 1 + o.lift * 0.6, side).map((q): Pt => [q[0] + stands * smoothstep((q[1] - m.neck) / (m.armpit - m.neck)), q[1], q[2]] as unknown as Pt) : [[n, m.neck - 4 - o.lift], [n + 1.4, m.neck], [R.shoulderX * 0.5, m.neck + slope * 0.7], [Math.min(R.shoulderX * 0.62, R.back(m.armpit) - 3), m.shoulder + 6], [o.gw(m.armpit, side) - 1, m.armpit - 2]];
  // (close enough together that a long one goes round the hips, not straight past them)
  const rows = trunkRows(R, m.armpit + 1, hem, hem > m.hip ? Math.max(7, Math.round((hem - m.armpit) / 13)) : 5);
  if (has(o, "hem") && hem === o.hem) rows.splice(0, rows.length, ...rows.filter((y) => y < hem - HEM_BAND - 5), hem - HEM_BAND - 3, hem - HEM_BAND, hem - HEM_BAND / 2, hem);
  for (const y of rows) pts.push([o.gw(y, side), y, y === hem ? 1 : 0]);
  // a woman's top follows her chest out from the armpit (or round its armhole) to the fullest place
  if (R.sex === "f" && !R.aside) {
    const from = chestFrom(R, o);
    const over = pts.filter((p) => p[1] < from - 1 && p[1] < m.shoulder + 7);
    const arc = Array.from({ length: 7 }, (_, i): Pt => { const y = lerp(from, R.bustY, i / 7); return [chestSide(R, o, side, y), y]; });
    return [...over, ...arc, ...pts.filter((p) => p[1] >= R.bustY - 0.5)];
  }
  return pts;
}

/** Where the side of a woman's chest starts: at the armpit, or up in the armhole of a sleeveless top. */
const chestFrom = (R: Rig, o: Outfit) => (armless(o) ? Math.min(R.m.shoulder + 2, R.bustY - 12) : R.bustY - 1.2 * R.bustR);
/** How far out the armhole of a sleeveless top is cut (`k` of the shoulder's width): turned, its further strap goes round to the far side with the neckline. */
function armCut(R: Rig, side: number, k: number): number {
  const cut = R.shoulderX * k;
  if (R.aside || R.rear || side * R.turn <= 0) return cut;
  const by = (R.C(0, R.m.shoulder)[0] - R.T(0, R.m.shoulder)[0]) * side;
  return Math.max(cut, Math.min(cut + Math.max(0, by), R.shoulderX * 0.97));
}
/** How wide the side of a woman's top is over the fullest place of her chest: in at the armpit (or the armhole), then out in one arc that ends upright. */
function chestSide(R: Rig, o: Outfit, side: number, y: number): number {
  const from = chestFrom(R, o);
  // (with sleeves, from the end of the shoulder's seam)
  const arm = R.arms.find((a) => a.side === side) ?? R.arms[0];
  const cut = armless(o) ? armCut(R, side, has(o, "racer") ? 0.54 : 0.7) : seamAt(R, arm, from);
  const p = clamp((y - from) / (R.bustY - from), 0, 1);
  const flat = lerp(cut, Math.max(o.gw(R.bustY, side), cut + 1), Math.sin((p * Math.PI) / 2) ** 1.6);
  // (turned, it's the line of her ribs and chest)
  const k = R.turned;
  if (!k) return flat;
  const full = Math.max(o.gw(R.bustY, side), cut);
  const start = R.bustY - 1.9 * R.bustR;
  // (on the far side it comes out from behind the shoulder in one slope that rounds off, with no ledge on top)
  const slope = side * R.turn > 0 && !armless(o) ? Math.min(o.gw(y, side) + 2, lerp(cut - 2, full, Math.sin((clamp((y - start) / (R.bustY - start), 0, 1) * Math.PI) / 2) ** 1.25)) : lerp(cut, o.gw(y, side), smoothstep((y - from) / Math.max(4, (R.bustY - from) * 0.45)));
  return lerp(flat, slope, k);
}

/** A top's shoulders: up to the sleeve's seam, or to the edge of the armhole when it has no sleeves. */
function shoulders(g: Art, R: Rig, o: Outfit): Mask {
  if (!armless(o)) return trunkShoulders(g, R, o.lift, o.room);
  const m = R.m;
  // down from the shoulder, then round under the arm
  const holeOn = (side: number) => {
    const cut = armCut(R, side, has(o, "racer") ? 0.54 : 0.74);
    const wide0 = Math.max(o.gw(m.armpit, side), cut + 1);
    return smooth([[m.neck - 10, cut + 1], [m.shoulder, cut], [m.shoulder + 9, cut - 0.6], [m.armpit - 6, lerp(cut, wide0, 0.34)], [m.armpit - 1.5, lerp(cut, wide0, 0.76)], [m.armpit + 1.5, wide0 + 0.4], [m.armpit + 5, wide0 + 5], [m.armpit + 9, wide0 + 9]], false);
  };
  const edge = (hole: readonly P[], y: number) => {
    let i = 1;
    while (i < hole.length - 1 && hole[i][0] < y) i++;
    const [y0, w0] = hole[i - 1];
    const [y1, w1] = hole[i];
    return lerp(w0, w1, clamp((y - y0) / (y1 - y0 || 1), 0, 1));
  };
  const woman = R.sex === "f";
  let all: Mask | null = null;
  for (const arm of R.arms) {
    const hole = holeOn(arm.side);
    const k = g.mask(yoke(R, arm, o.lift, 0.6)).where((x, y) => Math.abs(g.dx(x) - R.T(0, g.dy(y))[0]) < (woman ? chestSide(R, o, arm.side, g.dy(y)) : edge(hole, g.dy(y))) && g.dy(y) < m.armpit + (woman ? 0 : 2));
    all = all ? all.or(k) : k;
  }
  return all as Mask;
}
/** How far round an elbow its crook reaches. */
const CROOK = 20;
/** The part of a woman's top that's in front of an arm at her side: her chest, from the armpit down to where it ends (and all of a sleeveless top above it). `was` is the drawing before the arm: where it had nothing, the arm stays. */
function chestOver(g: Art, R: Rig, o: Outfit, arm: Arm, was: ReturnType<Art["copy"]>): { over: Mask; round: ((x: number, y: number) => boolean) | null; fore: Mask } {
  const body = g.once("top", () => bodyMask(g, R, o));
  const [elbow, wrist] = [on(arm, 1), on(arm, 2)];
  const inside = (q: P) => R.bw(R.bustY, arm.side) + 1.7 - Math.abs(q[0] - R.T(0, q[1])[0]);
  // (an arm folded up in front of it, hand at the chin, is all in front of it)
  // (a forearm that comes back across it stays in front, whole, with its sleeve and hand)
  const hand = makeHand(g, R, arm);
  let fore = g.mask(limbShape(arm, arm.skin, 0.94, 2.03));
  if (hand) fore = fore.or(hand.shape);
  if (!armless(o)) {
    const { end, prof, flat } = sleeveCut(o, arm);
    if (end > 1) fore = fore.or(g.mask(limbShape(arm, prof, 0.94, flat)));
  }
  // (beside an arm that hangs, it ends in its own round, and from there down the arm is in front)
  // (and so is one that reaches across the front of her from the shoulder)
  if ((wrist[1] < R.m.armpit && inside(elbow) > -2) || (inside(elbow) > 9 && elbow[1] < R.m.waist - 6)) return { over: body.where(() => false), round: null, fore };
  const hangs = inside(wrist) < 8;
  const [from, to] = [armless(o) ? 0 : chestFrom(R, o), R.bustY + R.bustR + (hangs ? 0 : 5)];
  const wide = o.gw(R.bustY, arm.side) + 0.6;
  const out = (x: number, y: number) => (g.dx(x) - R.T(0, g.dy(y))[0]) * arm.side;
  const round = (x: number, y: number) => {
    const t = (g.dy(y) - R.bustY) / R.bustR;
    return t < 0 || out(x, y) < wide * (0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - t * t)));
  };
  const over = body.where((x, y) => {
    const Y = g.dy(y);
    return Y > from && Y < to && out(x, y) > 0 && (!hangs || round(x, y)) && ![0, M.hair, M.tips, M.mid].includes(was.mat[y * g.w + x]) && !fore.has(x, y);
  });
  if (hangs) return { over, round, fore };
  // (down in the crook, only what's wide enough to see: no nicks)
  const open = g.round(over, Math.max(1, Math.round(2.4 * g.S)));
  const near = CROOK * R.limbK;
  return { over: over.where((x, y, i) => open.d[i] === 1 || Math.hypot(g.dx(x) - elbow[0], g.dy(y) - elbow[1]) > near), round: null, fore };
}
/** Puts a woman's chest back in front of an arm that was just drawn over it (`was`: the drawing before the arm), with its lower round in line where it lies on the arm. */
export function chestInFront(g: Art, R: Rig, o: Outfit, arm: Arm, was: ReturnType<Art["copy"]>) {
  const { over, round, fore } = chestOver(g, R, o, arm, was);
  if (over.empty) {
    // (what shows in the crook of an arm folded that tight is just a scrap: it's in shade)
    const all = g.area(() => true);
    const shade = (m: Mask, mat: number) => m.each((_x, _y, i) => { g.mat[i] = mat; g.tone[i] = SHADE; g.tex[i] = 0; });
    if (armless(o)) {
      const rest = all.where((_x, _y, i) => g.mat[i] !== o.mat);
      if (!o.p.pattern) shade(g.solid(rest, 14).minus(rest), M.skin);
    } else {
      const upper = g.mask(limbShape(arm, arm.skin, 0, Math.min(sleeveCut(o, arm).end, 1) - 0.06));
      const by = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => [dx, dy]));
      shade(upper.where((x, y, i) => g.mat[i] === M.skin && !by.some(([dx, dy]) => fore.has(x + dx, y + dy))), o.sleeveMat);
    }
    return;
  }
  const now = g.copy();
  g.restore(over, was);
  if (!round) {
    // (what's left of the arm in front has its outline where it lies on her chest, all the way to the crook)
    const mats = [M.skin, o.sleeveMat, M.accent];
    // (her side has its own line, and one is enough)
    const side = over.where((_x, _y, i) => was.tone[i] === LINE);
    const elbow = on(arm, 1);
    // (only what was drawn with the arm: her top below her chest is no part of it)
    const armed = (i: number) => now.mat[i] !== was.mat[i] || now.tone[i] !== was.tone[i];
    g.area((x, y) => y > R.bustY - R.bustR && Math.hypot(x - elbow[0], y - elbow[1]) < CROOK * R.limbK).minus(over).or(fore).each((x, y, i) => {
      if (mats.includes(g.mat[i]) && touches(over, x, y) && (fore.has(x, y) || (armed(i) && !touches(side, x, y)))) g.tone[i] = LINE;
    });
    return;
  }
  const drawn = (x: number, y: number) => { const i = y * g.w + x; return now.mat[i] !== was.mat[i] || now.tone[i] !== was.tone[i]; };
  const beside = Array.from({ length: Math.max(1, Math.round(g.lw)) }, (_, i) => [[arm.side * (i + 1), 0], [0, i + 1]]).flat();
  g.shade(over.where((x, y) => g.dy(y) > R.bustY && beside.some(([a, b]) => !round(x + a, y + b) && drawn(x + a, y + b))), o.mat, LINE, true);
}
/** All of a top but its sleeves. */
const bodyMask = (g: Art, R: Rig, o: Outfit, hem = o.hem): Mask => {
  const top = shoulders(g, R, o);
  const m = g.neat(g.mask(bodyShape(R, o, hem)).or(top));
  // (where a sleeve is sewn on, its cut edge stays sharp, so it meets the sleeve)
  return armless(o) ? m : snug(g, R, m.or(top), (arm) => sleeveMask(g, R, o, arm));
};

/** What of a strap lies on the shoulders and below: it goes over them, a little proud of the line, and out of sight. */
const onShoulders = (g: Art, R: Rig, o: Outfit, strap: Mask): Mask => {
  const body = g.once("shoulders", () => trunkShoulders(g, R, o.lift, 0).or(trunkCore(g, R)));
  const up = Math.max(1, Math.round(g.S * 0.9));
  return strap.and(body.or(body.shift(0, -up))).or(strap.where((_x, y) => g.dy(y) > R.m.shoulder));
};

/** The outline of a top below the shoulders, its hem curved round the body (or in waves, for a full skirt). */
function bodyShape(R: Rig, o: Outfit, hem = o.hem): P[] {
  // (a slanting hem: lower on their left)
  const slant = has(o, "asymhem") ? (R.rear ? -1 : 1) * (hem > R.m.hip ? 13 : 7) : 0;
  const right = sideOf(R, o, 1, hem + slant);
  const left = sideOf(R, o, -1, hem - slant);
  const pts: Pt[] = right.map(([u, y, k]) => [...R.T(u, y), k] as unknown as Pt);
  const [w, wl] = [right[right.length - 1][0], left[left.length - 1][0]];
  const flare = o.p.flare ?? 0;
  const waves = (hem > R.m.crotch && flare >= 2) || has(o, "peplum");
  const n = waves ? 12 : 6;
  for (let i = 1; i < n; i++) {
    const u = lerp(1, -1, i / n);
    const bow = (1 - u * u) * (hem > R.m.crotch ? 3.4 : 2.2);
    const wob = waves ? Math.sin(i * 2.1 + 0.6) * 1.8 : 0;
    pts.push([...R.T(lerp(w, -wl, i / n), hem + slant * u + bow + wob)] as unknown as Pt);
  }
  for (const [u, y, k] of left.reverse()) pts.push([...R.T(-u, y), k] as unknown as Pt);
  return smooth(pts);
}

/** The hole for the neck: its lower edge from left to right. */
function neckCurve(R: Rig, o: Outfit, kind: TopP["neck"]): Pt[] {
  const all = neckRing(R, o, kind);
  if (!R.aside || R.rear) return all;
  // from the side, only the nearer half of it is seen: from the back of the neck down to its front
  const k = (all.length - 1) / 2;
  const way = Math.sign(R.turn);
  // (her chest is out in front of its middle: it goes on over that, to the outline)
  const y = all[k][1];
  const edge = R.T(way * R.bw(y, way), y)[0];
  const front: P = [way * (edge - all[k][0]) > 1 ? lerp(all[k][0], edge, 0.7) : all[k][0], y];
  const out = [[front[0] + way * 3, front[1] + 0.3], [Math.max(way * edge, way * front[0]) * way + way * 8, front[1] - 1, 1]] as unknown as Pt[];
  return R.turn > 0 ? [...all.slice(0, k), [front[0], front[1]], ...out] : [...out.reverse(), [front[0], front[1]], ...all.slice(k + 1)];
}
function neckRing(R: Rig, o: Outfit, kind: TopP["neck"]): Pt[] {
  const m = R.m;
  const n = R.neckW + 1.4;
  const y0 = m.neck - 4;
  // (its ends are at the sides of the neck, and the rest lies on the front, wherever that is)
  // (turned, its nearer end is lower: that side of it goes round behind the neck)
  const near = (u: number) => (u * R.turn < 0 && !R.aside ? 2.6 * R.turned * smoothstep((Math.abs(u) / n - 0.6) / 0.4) : 0);
  const at = (u: number, y: number, k?: 1): Pt => {
    y += near(u);
    const [p, q] = [R.T(u, y), R.C(u, y)];
    const f = smoothstep((y - m.neck + 4) / 7);
    return [lerp(p[0], q[0], f), lerp(p[1], q[1], f), k] as unknown as Pt;
  };
  if (R.rear) {
    // the back of a collar is high, and runs down towards the front
    const down = R.facing(m.neck)[1] * 3.6;
    const low = kind === "scoop" ? 7 : ["turtle", "stand", "funnel"].includes(kind) ? 0 : 1.6;
    return [-1, -0.6, 0, 0.6, 1].map((u) => [...R.T(u * (n + (low > 4 ? 2.4 : 0)), m.neck - 3.4 + down * u + (1 - u * u) * low), Math.abs(u) === 1 ? 1 : 0] as unknown as Pt);
  }
  switch (kind) {
    case "v":
    case "wrap":
      return [at(-n, y0, 1), at(-n * 0.55, m.neck + 9), at(0, m.neck + (R.sex === "m" ? 17 : 22), 1), at(n * 0.55, m.neck + 9), at(n, y0, 1)];
    case "scoop":
    case "strap":
      if (R.sex === "f") return [at(-n - 3.4, y0 + 1, 1), at(-n * 1.22, m.neck + 6), at(-n * 0.72, m.neck + 13.4), at(0, m.neck + 15.6), at(n * 0.72, m.neck + 13.4), at(n * 1.22, m.neck + 6), at(n + 3.4, y0 + 1, 1)];
      return [at(-n - 3, y0 + 1, 1), at(-n * 0.98, m.neck + 9), at(0, m.neck + (R.sex === "m" ? 14 : 18)), at(n * 0.98, m.neck + 9), at(n + 3, y0 + 1, 1)];
    case "square":
      return [at(-n - 4, y0 + 1, 1), at(-n - 2, m.neck + 15, 1), at(0, m.neck + 16), at(n + 2, m.neck + 15, 1), at(n + 4, y0 + 1, 1)];
    case "boat":
      return [at(-n - 6, y0 + 2.4, 1), at(-n * 0.5, m.neck + 2.4), at(0, m.neck + 3.6), at(n * 0.5, m.neck + 2.4), at(n + 6, y0 + 2.4, 1)];
    case "camp":
      return [at(-n, y0, 1), at(-n * 0.66, m.neck + 6), at(0, m.neck + (R.sex === "m" ? 15 : 18), 1), at(n * 0.66, m.neck + 6), at(n, y0, 1)];
    case "collar":
    case "polo":
    case "sailor":
      return [at(-n, y0, 1), at(-n * 0.5, m.neck + 6), at(0, m.neck + (kind === "sailor" ? 20 : 12), 1), at(n * 0.5, m.neck + 6), at(n, y0, 1)];
    case "hood":
    case "stand":
      return [at(-n - 0.6, y0, 1), at(-n * 0.55, m.neck + 5), at(0, m.neck + 9), at(n * 0.55, m.neck + 5), at(n + 0.6, y0, 1)];
    default:
      return [at(-n, y0, 1), at(-n * 0.66, m.neck + 2.6), at(0, m.neck + 5.4), at(n * 0.66, m.neck + 2.6), at(n, y0, 1)];
  }
}
const holeOf = (R: Rig, curve: readonly Pt[]): P[] => [...smooth(curve, false), R.T(R.neckW + 9, R.m.neck - 26), R.T(-R.neckW - 9, R.m.neck - 26)];

/** What of a top lies behind the neck and head: a hood, the back of a collar, a cape. */
export function drawTopBack(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  // (from the side, all of a cape is on the nearer shoulder and down the back: `drawCape`)
  if (has(o, "cape") && !R.aside) {
    const w = R.shoulderX;
    const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 5)], [...R.T(-w * 0.9, m.shoulder - 6)], [...R.T(-w * 1.34, m.under)], [...R.T(-w * 1.5, m.hip)], [...R.T(-w * 1.62, m.knee - 16)], [...R.T(-w * 0.9, m.knee - 6)], [...R.T(-w * 0.2, m.knee - 13)], [...R.T(w * 0.6, m.knee - 4)], [...R.T(w * 1.6, m.knee - 15)], [...R.T(w * 1.5, m.hip)], [...R.T(w * 1.34, m.under)], [...R.T(w * 0.9, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 5)]] as unknown as Pt[]));
    g.paint(c, M.accent, { tone: SHADE });
    for (let i = 0; i < 6; i++) fold(g, c, M.accent, R.T(w * (-1.4 + i * 0.56), m.knee - 8), R.T(w * (-1.05 + i * 0.42), m.waist), 2, 3.4, DEEP, false);
  }
  if (o.p.neck === "hood") {
    // (from the side it's one bag of cloth down the back: `sideHood`)
    if (!R.aside) {
      const n = R.neckW;
      // how far each side of it comes out: turned, it hangs on the side of the back
      const out = (s: number) => n + 9.4 + clamp(-s * R.turn * 1.8, -4.6, 2.4);
      const low = (s: number) => Math.max(0, -s * R.turn) * 7;
      const h = g.mask(smooth([[...R.T(-out(-1) - 0.6, m.neck + 4 + low(-1))], [...R.T(-out(-1), m.neck - 6 + low(-1) * 0.5)], [...R.T(-n * 0.8, m.neck - 13)], [...R.T(n * 0.8, m.neck - 13)], [...R.T(out(1), m.neck - 6 + low(1) * 0.5)], [...R.T(out(1) + 0.6, m.neck + 4 + low(1))]] as unknown as Pt[]));
      g.paint(h, o.mat, { tone: SHADE });
      g.shade(g.mask(smooth([[...R.T(-n - 5, m.neck + 1)], [...R.T(-n * 0.7, m.neck - 10)], [...R.T(n * 0.7, m.neck - 10)], [...R.T(n + 5, m.neck + 1)]] as unknown as Pt[])).and(h), o.mat, DEEP);
    }
  } else if (["collar", "polo", "stand", "turtle", "funnel", "camp", "peterpan"].includes(o.p.neck)) {
    const n = R.neckW + 1.6;
    const h = g.mask(smooth([[...R.T(-n, m.neck - 1)], [...R.T(-n + 0.6, m.neck - 10)], [...R.T(n - 0.6, m.neck - 10)], [...R.T(n, m.neck - 1)]] as unknown as Pt[]));
    g.paint(h, o.mat, { tone: DEEP });
  }
  if (o.p.neck === "hood" && has(o, "furHood") && !R.aside) {
    const n = R.neckW;
    hoodFur(g, R, [R.T(-n - 10, m.neck + 1), R.T(-n - 9, m.neck - 7), R.T(-n * 0.7, m.neck - 13), R.T(n * 0.7, m.neck - 13), R.T(n + 9, m.neck - 7), R.T(n + 10, m.neck + 1)], 6, 5);
  }
}

/** The top edge of a top that doesn't go up to the neck: what's cut away over it, its straps, and the line along it. */
function topEdge(g: Art, R: Rig, o: Outfit): { cut: Mask; straps: Mask[]; wide: boolean; line: P[] } | null {
  const { p } = o;
  const m = R.m;
  const f = Math.sign(R.turn) || 1;
  const above = (pts: readonly Pt[]): Mask => {
    const line = smooth(pts, false);
    const [a, b] = [line[0], line[line.length - 1]];
    return g.mask([[a[0] - 60, a[1]], ...line, [b[0] + 60, b[1]], [b[0] + 60, b[1] - 90], [a[0] - 60, a[1] - 90]]);
  };
  /** Places in the order they're seen, left to right. */
  const inOrder = (pts: readonly Pt[], mirrored: boolean): Pt[] => (mirrored ? [...pts].reverse() : [...pts]);
  const pt = (q: P, k?: 1): Pt => [q[0], q[1], k] as unknown as Pt;
  if (p.neck === "oneshoulder") {
    // from the side of the neck over one shoulder, high across the chest, to under the other arm
    const s = R.rear ? 1 : -1;
    // (from the side: all covered, or bare to under the arm)
    if (R.aside && f > 0) return null;
    const y = m.armpit - 1;
    const pts: Pt[] = R.aside
      ? [pt(R.T(-f * R.bw(y, -f), y + 2)), pt(R.T(0, y + 0.6)), pt(R.T(f * R.bw(y, f) * 0.66, y - 6)), pt(R.T(f * R.bw(y, f), y - 11))]
      : [pt(R.T(s * (R.neckW + 1.4), m.neck - 6), 1), pt(R.C(s * R.neckW * 0.86, m.neck + 3.4)), pt(R.C(s * 0.6, lerp(m.neck, m.armpit, 0.36))), pt(R.C(-s * R.shoulderX * 0.4, lerp(m.neck, m.armpit, 0.58))), pt(R.T(-s * R.shoulderX * 0.74, lerp(m.neck, m.armpit, 0.84))), pt(R.T(-s * (R.shoulderX + 4), m.armpit + 1))];
    // (turned, places on the far side come close together: only those that go on across are kept, so it's one clean line)
    const on = (k: number) => pts[k][0] * -s;
    if (!R.aside) for (let k = pts.length - 2; k > 0; k--) if (on(k) < on(k - 1) + 2 || on(k) > on(pts.length - 1) - (R.turned > 0.4 && s * R.turn < 0 ? 9 : 2)) pts.splice(k, 1);
    const line = inOrder(pts, R.aside ? f < 0 : s > 0);
    if (R.aside) return { cut: above(line), straps: [], wide: false, line: smooth(line, false) };
    // (its own shoulder stays covered right up to the neck)
    const run = smooth(line, false);
    const last = pt(R.T(-s * 70, m.armpit + 1));
    const cut = g.mask([...(s > 0 ? [...run].reverse() : run), [last[0], last[1]], [last[0], m.neck - 40], R.T(s * (R.neckW + 1.4), m.neck - 40)]);
    return { cut, straps: [], wide: false, line: run };
  }
  if (p.sleeves === "offShoulder") {
    const y = m.armpit - 8;
    const side = (a: number, dy: number): Pt => { const q = R.T(f * a * o.gw(y + dy, f * a), y + dy); return pt(q); };
    const F = (a: number, z: number): Pt => { const q = R.across(a, z); return pt(R.T(o.gw(z, q) * q, z)); };
    const line = R.aside ? inOrder([side(-1, 4), side(-0.5, 4), side(0.2, 2), side(0.66, 0), side(1, 3)], f < 0) : [F(-1, y + 2), F(-0.9, y + 1.4), F(-0.45, y), F(0, y + 3.4), F(0.45, y), F(0.9, y + 1.4), F(1, y + 2)];
    return { cut: above(line), straps: [], wide: false, line: smooth(line, false) };
  }
  if (p.sleeves !== "straps") return null;
  const halter = p.neck === "halter";
  const w = p.straps ?? (halter ? 4.6 : 2);
  // where the straps start (over the fullest of the chest), how low the middle is, and where the edge goes under the arm
  const r = R.bustR;
  const y0 = R.rear ? m.armpit - (halter ? -2 : 3) : clamp(R.bustY - 1.35 * r, m.shoulder + 6, m.armpit - 5);
  const u0 = R.rear ? R.shoulderX * 0.42 : halter ? 6.6 : (R.chest?.x ?? 11) * 1.06;
  const v = p.neck === "v";
  const y1 = R.rear ? y0 + (w > 3 ? 2 : 1) : halter ? y0 - 1 : R.bustY - (v ? 0.5 : 0.84) * r;
  const y2 = m.armpit - (R.rear ? 0 : 0.6);
  const [i0, i1] = [u0 - w / 2 - 0.4, u0 + w / 2 + 0.4];
  const sweep = R.rear ? 0.5 : halter ? 0.62 : 0.66;
  // (on a woman's chest its places go by the two rounds, so turned too it dips between them and the straps start over each)
  const rounds = R.chest && !R.rear && !R.aside ? chestRounds(R, (y, s) => R.bw(y, s)) : null;
  const C = (u: number, y: number): P => {
    const q = R.C(u, y);
    if (!rounds) return q;
    const [a, b] = rounds;
    const meet = (a.x + a.rx + b.x - b.rx) / 2;
    const to = u < 0 ? a : b;
    const k = Math.abs(u) / R.chest!.x;
    const x = k < 1 ? lerp(meet, to.x, k) : to.x + (to.x - meet) * (k - 1);
    return [lerp(q[0], x, 0.85 * R.turned), q[1]];
  };
  /** One side of it, from the middle out to under the arm. */
  const half = (s: number): Pt[] => [
    // (a V is all but straight; a scoop is flat in the middle and turns up into the straps)
    ...(v ? [pt(C(s * i0 * 0.5, lerp(y1, y0, 0.44)))] : [pt(C(s * i0 * 0.5, lerp(y1, y0, 0.1))), pt(C(s * i0 * 0.88, lerp(y1, y0, 0.46)))]),
    pt(C(s * i0, y0), 1),
    pt(C(s * i1, y0), 1),
    // (cut in under the arm)
    pt(C(s * lerp(i1, R.bw(y2, s) * 0.98, 0.42), lerp(y0, y2, sweep))),
    pt(R.T(s * R.bw(y2, s), y2 + 0.4)),
  ];
  const middle = pt(C(0, y1), v ? 1 : undefined);
  let line: Pt[];
  if (R.aside) {
    // the nearer half of it, from the outline in front to under the arm, and on round the back
    // (the strap starts as wide as it is, half way from the front to the arm, and from there it's cut in under it)
    const [front, under] = [middle[0], R.T(-f * R.bw(y2, -f) * 0.1, y2 + 1.4)[0]];
    const peak = lerp(front, under, 0.38);
    const near = [pt([lerp(front, peak, 0.55), lerp(y1, y0, v ? 0.5 : 0.16)]), ...(v ? [] : [pt([peak + f * (w / 2 + 2.2), lerp(y1, y0, 0.34)])]), pt([peak + (f * w) / 2, y0], 1), pt([peak - (f * w) / 2, y0], 1), pt([lerp(peak, under, 0.45), lerp(y0, y2, 0.62)])];
    const back = [pt(R.T(-f * R.bw(y2, -f) * 0.1, y2 + 1.4)), pt(R.T(-f * R.bw(y2, -f) * 0.7, y2 + 1)), pt(R.T(-f * (R.bw(y2, -f) + 4), y2))];
    line = inOrder([pt(R.T(f * (R.bw(y1, f) + 5), y1 + (v ? 1.6 : 0))), middle, ...near.filter((q) => (middle[0] - q[0]) * f > 0.6), ...back], f > 0);
  } else line = [...half(-1).reverse(), middle, ...half(1)];
  const sides = R.aside ? [-f] : R.rear && has(o, "crossback") ? [] : sidesOf(R);
  const straps = sides.map((s) => {
    const from = R.aside ? ([lerp(middle[0], R.T(-f * R.bw(y2, -f) * 0.1, y2)[0], 0.38), y0 + 2.4] as P) : C(s * u0, y0 + 2.4);
    const top = halter ? R.T(s * (R.neckW + 0.2), m.neck - 6) : R.at(s * (R.neckW + 5.6 + w * 0.2), 0, m.neck - 3);
    // (from the side it goes on, over the shoulder and down the back)
    const over: P[] = R.aside && !halter ? [R.T(-f * R.bw(m.shoulder, -f) * 0.7, m.shoulder + 5), R.T(-f * R.bw(y2, -f) * 0.72, y2 + 2)] : [];
    const run = over.length ? smooth([pt(from), pt(R.T(f * R.bw(m.shoulder, f) * 0.98, m.shoulder + 4)), pt(R.at(s * (R.neckW + 5), 0, m.neck + 1.4)), ...over.map((q) => pt(q))], false) : [from, top];
    return onShoulders(g, R, o, g.stroke(run, halter ? [w + 1.4, 3] : w));
  });
  // (behind a neck a halter's straps meet)
  if (halter && R.rear) return { cut: above(line), straps: [g.stroke(smooth([pt(R.T(-R.neckW - 1, m.neck - 5)), pt(R.T(0, m.neck - 1)), pt(R.T(R.neckW + 1, m.neck - 5))], false), 3)], wide: true, line: smooth(line, false) };
  return { cut: above(line), straps, wide: w > 3, line: smooth(line, false) };
}

export function drawTop(g: Art, bare: Rig, o: Outfit) {
  const R = o.over ?? bare;
  const { p, mat } = o;
  const m = R.m;
  const woman = R.sex === "f";
  const F = (a: number, y: number): P => {
    const q = R.across(a, y);
    return R.T(o.gw(y, q) * q, y);
  };
  /** The same, spread over all that's seen, for folds that go round. */
  const G = (a: number, y: number): P => {
    const q = R.across(a, y, true);
    return R.T(o.gw(y, q) * q, y);
  };
  const place = (px: number, py: number): Place => {
    const [x, y] = R.un ? R.un(px, py) : [px, py];
    const mid = bare.T(0, y)[0];
    const w = o.gw(clamp(y, m.armpit, o.hem), x < mid ? -1 : 1) + 1.5;
    const u = clamp((x - mid) / w, -0.97, 0.97);
    const v = y - 3.2 * (1 - u * u);
    // (how far it's turned counts the same all the way down, so the print doesn't shear)
    const turned = R.roundAt(0, y);
    return { u: ((R.roundAt(u, y) - turned) * Math.max(w, R.sex === "f" ? 17 : 24) + turned * (R.sex === "f" ? 24 : 32)) * 0.786, v, d: v - m.neck, t: (v - m.neck) / (o.hem - m.neck) };
  };

  // what's worn under an open or sleeveless layer
  const under = p.open || has(o, "vest") || has(o, "bib") || has(o, "apron") || has(o, "laces");
  if (under && !has(o, "bib") && !has(o, "apron")) {
    const inner: Outfit = { ...o, p: { sleeves: "short", neck: p.neck === "collar" && has(o, "vest") ? "collar" : has(o, "lapels") || has(o, "vest") ? "collar" : "crew", len: "waist" }, gw: (y, s) => o.gw(y, s) - 1.4, hem: Math.min(o.hem - 1, m.hipTop + 6) };
    if (has(o, "tie") || p.open === "blazer" || has(o, "vest")) inner.p.neck = p.open === "blazer" && woman ? "scoop" : "collar";
    const nc = neckCurve(R, inner, inner.p.neck);
    const im = bodyMask(g, R, inner).minus(g.mask(holeOf(R, nc)));
    g.paint(im, M.inner);
    if (p.open !== "cardigan") g.turn(im, M.inner, 6);
    fold(g, im, M.inner, R.C(-12, m.waist + 4), R.C(3, m.waist + 6), 1.4, 1.6, SHADE, false);
    if (inner.p.neck === "collar") shirtCollar(g, R, o, M.inner);
    else g.shade(g.stroke(smooth(nc, false), 1).and(im), M.inner, DEEP);
    if (has(o, "tie")) {
      const c = R.C(0, m.neck + 8);
      const b = R.C(0, m.waist + 4);
      const t = g.mask(smooth([[c[0] - 2.6, c[1] - 2, 1], [c[0] + 2.6, c[1] - 2, 1], [c[0] + 1.6, c[1] + 4, 1], [c[0] + 4, b[1] - 7], [b[0], b[1], 1], [c[0] - 4, b[1] - 7], [c[0] - 1.6, c[1] + 4, 1]]));
      g.paint(t, M.accent);
      g.shade(g.away(t, 2.4, 0), M.accent, SHADE);
      g.shade(g.stroke([[c[0] - 1.8, c[1] + 4], [c[0] + 1.8, c[1] + 4]], 0.8), M.accent, LINE, true);
      for (let i = 0; i < 6; i++) g.shade(g.stroke([[c[0] - 4, c[1] + 10 + i * 8], [c[0] + 4, c[1] + 5 + i * 8]], 1.1).and(t), M.accent, LIGHT);
    }
  }

  const curve = neckCurve(R, o, p.neck === "cowl" ? "scoop" : p.open === "cardigan" && R.aside ? "v" : p.neck);
  let body = bodyMask(g, R, o);
  if (p.neck !== "turtle" && p.neck !== "funnel") body = body.minus(g.mask(holeOf(R, curve)));
  // a top on straps, or over one shoulder: its top edge runs across the chest
  const edged = topEdge(g, R, o);
  if (edged) body = body.minus(edged.cut);
  const gone = cutOut(g, R, o, F);
  if (gone) body = body.minus(gone);
  if (edged) for (const k of edged.straps) {
    // (a wide one is one piece with it; a thin one is sewn on, and only its shaded edge shows)
    if (edged.wide) body = body.or(k);
    else {
      g.cast(k, 0.7, 0.7, M.skin);
      g.paint(k, mat, { line: false });
      g.shade(g.away(k, 0.9, 0), mat, SHADE);
    }
  }

  // the opening down the front
  const gap = (top: number, mid: number, bottom: number, from: number, to: number): P[] => {
    if (R.aside) {
      // (from the side: what's under it shows down the front, past the nearer edge)
      const w = Math.sign(R.turn);
      const edge = (y: number, k: number): Pt => [...R.T(w * R.bw(Math.min(y, m.hip), w) * k, y)] as unknown as Pt;
      return smooth([edge(from, 0.42), edge(m.shoulder + 8, 0.76), edge(m.chest, 0.84), edge(m.waist, 0.8), edge(to + 8, 0.74), [...R.T(w * 60, to + 8), 1] as unknown as Pt, [...R.T(w * 60, from), 1] as unknown as Pt]);
    }
    return smooth([[...R.C(-top, from), 1], [...R.C(-mid, lerp(from, to, 0.5))], [...R.C(-bottom, to + 8), 1], [...R.C(bottom, to + 8), 1], [...R.C(mid, lerp(from, to, 0.5))], [...R.C(top, from), 1]] as unknown as Pt[]);
  };
  if (p.open === "jacket" || p.open === "shirt") body = body.minus(g.mask(gap(R.neckW * 0.8, 5.4, 8.6, m.neck - 4, o.hem)));
  if (p.open === "blazer" || p.open === "cardigan" || has(o, "vest")) {
    const low = p.open === "cardigan" ? lerp(m.under, m.waist, 0.1) : lerp(m.under, m.waist, has(o, "vest") ? 0 : 0.62);
    if (!R.aside || p.open !== "cardigan") body = body.minus(g.mask([...frontEdge(R, -1, low), ...frontEdge(R, 1, low).reverse()]));
    if (p.open === "blazer") body = body.minus(g.mask([R.C(0, m.waist + 8), R.C(-6.4, o.hem + 10), R.C(6.4, o.hem + 10)]));
  }
  // (a tall collar is zipped right up)
  if (p.open === "zip" && p.neck !== "funnel" && p.neck !== "turtle") body = body.minus(g.mask(smooth([[...R.C(-R.neckW * 0.62, m.neck - 6), 1], [...R.C(0, lerp(m.chest, m.under, 0.1)), 1], [...R.C(R.neckW * 0.62, m.neck - 6), 1]] as unknown as Pt[])));

  const hangs = isDress(o) || p.len === "coat" || p.len === "longcoat";
  if (R.seat && hangs) body = g.neat(body.or(lapOf(g, R, isDress(o) ? 1.6 : 4, o.hem) as Mask));
  // (no pinholes where two pieces of it only just meet)
  body = g.solid(body, 1);

  layerUnder(g, R, o);
  // the shadow a loose hem throws on what's below
  if (!o.worn.legs) g.cast(body.where((_x, y) => g.dy(y) > m.hipTop - 8), 0.8, isDress(o) ? 5 : 3);
  let whole = body;
  if (!armless(o)) for (const arm of R.arms) whole = whole.or(seenOf(g, arm, sleeveMask(g, R, o, arm)));
  const edge = trunkLine(g, R, g.solid(whole), woman && !armless(o) ? chestFrom(R, o) + 1 : undefined);
  // (in one piece with its trousers, there's no line where they meet)
  const legs = o.worn.legs ? g.where(M.bottom) : null;
  g.paint(body, mat, { line: legs ? (x, y, px, py) => edge(x, y, px, py) && !g.inside(legs, px, py) : edge });

  // form: round under the chest, and the side away from the light
  const snug = (p.fit ?? "regular") === "fitted";
  // folds: only where the cloth is pulled. One from each armpit, and the side the weight's on gathers at the waist
  const folds: Fold[] = [];
  const creases: (() => void)[] = [];
  const lead = R.turn > 0 ? -1 : 1;
  const loose = { fitted: 0, regular: 0.35, relaxed: 0.75, oversized: 1 }[p.fit ?? "regular"];
  if (p.pattern !== "quilted") {
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true) => {
      // (on the side turned away there's no room for them: they'd only be specks)
      if (Math.hypot(to[0] - from[0], to[1] - from[1]) < 9) return;
      folds.push([from, to, width * 1.6, deep * 0.74, bow]);
      if (line) creases.push(() => fold(g, body, mat, from, to, bow, width * 0.8, SHADE, false));
    };
    const low = Math.min(m.waist + 6, o.hem - 6);
    for (const s of [-1, 1]) {
      const big = s === lead;
      // from the armpit, down and in
      if (!woman) add(F(s * 1.02, m.armpit + 1), F(s * 0.42, m.under + 1), s * -2.4, big ? 2.8 : 2.2, (big ? 0.5 : 0.36) * (R.rear ? 0.4 : 1), !armless(o) && big);
      // at the waist: the side the weight's on gathers, the other is pulled straight
      if (has(o, "tuck")) add(F(s * 1.02, o.hem - 7), F(s * 0.42, o.hem - 1), s * 1.6, 1.9, 0.4);
      else if (o.hem > m.waist && big) {
        const hangs = loose > 0.5;
        // (one long one and a short one over it: soft, so the side stays one shape)
        add(F(s * 1.02, low), F(s * (hangs ? 0.44 : 0.3), low + 3.4), s * 2, snug ? 1.7 : 2.4, hangs ? 0.24 : 0.28);
        add(F(s * 1.02, low - 9), F(s * (hangs ? 0.66 : 0.58), low - 5), s * 1.4, snug ? 1.4 : 1.9, 0.2, !snug);
      } else if (o.hem > m.waist + 4) {
        add(F(s * 1.02, low + 3), F(s * 0.52, low + 6), s * 1.4, 1.8, 0.26);
      }
      // loose cloth hangs from the chest in one long, soft fold a side
      if (loose > 0.5 && o.hem > m.waist && !R.rear) add(F(s * 0.78, woman ? R.bustY + R.bustR + 4 : m.under + 2), F(s * 0.4, o.hem - 3), s * -2.6, 3.4, 0.24, false);
    }
  }
  const chest = p.pattern === "quilted" ? 0 : p.open ? 0.5 : (snug ? 1 : { fitted: 1, regular: 0.8, relaxed: 0.55, oversized: 0.4 }[p.fit ?? "regular"]) * (o.outer && woman ? 0.7 : 1);
  shadeTrunk(g, body, mat, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest, round: isDress(o) ? 0.9 : 0.62, folds, ...(R.seat && R.hipsAside && hangs ? { into: { from: m.waist + 2, to: m.waist + 10, v: lapLight(R) } } : {}) });
  for (const crease of creases) crease();
  if (p.pattern !== "quilted") pulls(g, R, o, body, F);
  if (isDress(o) || p.len === "coat" || p.len === "longcoat" || p.len === "tunic") skirtFolds(g, R, o, body, mat, G, p.flare ?? 0);
  gloss(g, body, mat, o.fabric, [
    [F(-0.7, m.shoulder + 2), F(-0.8, m.under - 4), 1.5],
    // (on a woman's top, one on each side)
    ...(woman ? [[F(0.7, m.shoulder + 2), F(0.8, m.under - 4), 1.5] as const] : []),
    [F(-0.72, m.waist - 8), F(-0.74, m.waist + 10), 1],
  ]);
  if (o.fabric === "satin") sheen(g, R, o, body, F);
  surface(g, body, mat, o.fabric);
  if (has(o, "peplum")) peplumFolds(g, R, o, body, F);
  if (p.pattern && !CUT_PRINTS.includes(p.pattern)) pattern(g, body, mat, p.pattern, place);
  blocks(g, R, o, body, F, place);
  if (p.pattern === "quilted") quilt(g, body, mat, R, (y) => F(-1, y), (y) => F(1, y), m.neck + 7, o.hem);
  if (p.pattern === "raglan" || has(o, "panels")) for (const s of [-1, 1]) {
    const line = smooth([[...R.T(s * (R.neckW + 3), m.neck - 1)], [...F(s * 0.76, m.shoulder + 6)], [...F(s * 0.95, m.armpit)]] as unknown as Pt[], false);
    // (a raglan sleeve goes all the way up to the neck, in its own colour)
    if (p.pattern === "raglan") g.recolour(g.mask([...line, F(s * 1.5, m.armpit), R.T(s * 80, m.shoulder), R.T(s * 80, m.neck - 24), R.T(s * (R.neckW + 3), m.neck - 24)]).and(body), mat, o.sleeveMat);
    g.shade(g.stroke(line, 0.8).and(body), [mat, o.sleeveMat], DEEP);
  }
  if (has(o, "colourBlock") || p.pattern === "raglan") {
    if (has(o, "colourBlock")) g.recolour(g.mask([R.T(-70, m.neck - 20), R.T(70, m.neck - 20), F(1, m.chest - 1), F(0, m.chest + 3), F(-1, m.chest - 1)]).and(body), mat, M.accent);
  }

  if (R.rear) backSeams(g, R, o, body, F);
  backStraps(g, R, o, (k) => onShoulders(g, R, o, k).minus(body));
  if (woman) shaped(g, R, o, body, F, edged?.line ?? null);

  // the neck
  const line = smooth(curve, false);
  if (edged) bindEdge(g, R, o, edged.wide ? edged.straps.reduce((all, k) => all.minus(k), body) : body, edged.line);
  else drawNeck(g, R, o, body, line, F);
  // the front: buttons, zips, pockets
  drawFront(g, R, o, body, F);
  trims(g, R, o, body, F);
  // the hem
  const hemLine = (y: number) => smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-0.99, 0.99, i / 8); const q = R.aside || R.un ? R.T(o.gw(y, a) * a, y) : F(a, y); return [q[0], q[1] + (1 - a * a) * 2.2] as Pt; }), false);
  if (has(o, "hem")) {
    const h = HEM_BAND;
    const top = hemLine(o.hem - h);
    const [l, r] = [top[0], top[top.length - 1]];
    // (it's the end of the cloth itself, so its sides are the top's own sides)
    const band = body.minus(g.mask([[l[0] - 60, l[1]], ...top, [r[0] + 60, r[1]], [r[0] + 60, r[1] - 200], [l[0] - 60, l[1] - 200]]));
    const bm = has(o, "patch") ? M.accent : mat;
    if (bm !== mat) g.recolour(band, mat, bm);
    ribbed(g, band, bm, hemLine(o.hem - h / 2), h);
    g.shade(g.stroke(top, 0.9).and(body), [mat, bm], DEEP);
    // the cloth blouses over it: a soft shadow along it, and a few gathers
    g.crease(body, mat, top.map((q): P => [q[0], q[1] - 1.4]), 1.6, 70, { from: 0.1, to: 0.1, lift: 0 });
    for (const [i, a] of [-0.72, -0.4, -0.1, 0.26, 0.52, 0.8].entries()) {
      const q = F(a, o.hem - h);
      const up = 5 + hash(i, 2) * 5;
      g.crease(body, mat, smooth([[q[0], q[1] + (1 - a * a) * 2], [q[0] + a * 0.8, q[1] - up * 0.5], [q[0] + a * 2.4, q[1] - up]], false), [1.5, 1.1, 0.4], 58, { from: 0.02, to: 0.7 });
    }
  } else if (p.len !== "crop" && !has(o, "tuck") && !has(o, "asymhem") && !o.worn.legs && g.S > 0.7 && p.pattern !== "quilted") seam(g, body, mat, hemLine(o.hem - 2.6), o.fabric === "denim", 0.6);
  if (has(o, "tuck"))
    for (const [a, up] of [[-0.3, 4], [0.06, 5.6], [0.34, 3.6]] as const) g.shade(g.stroke([F(a, o.hem + 3), F(a * 1.08, o.hem - up)], [1.2, 0.3]).and(body), mat, SHADE);
  // the seam of a sleeve that's behind the body: seen on this side of the shoulder all the same
  if (!armless(o) && !R.aside && p.pattern !== "raglan" && p.sleeves !== "offShoulder") for (const arm of R.arms) if (!arm.front && !(arm.side * R.turn > 0 && R.turned > 0.4)) g.shade(g.stroke(armSeam(R, arm), R.sex === "f" ? 0.7 : [0.6, 0.8, 1]), [mat, M.accent, M.inner], DEEP);
  drawExtras(g, R, o, body, F);
}

/** The edge of an open front, from the side of the neck down to where its two sides meet. */
const frontEdge = (R: Rig, s: number, low: number): P[] => smooth([[...R.T(s * (R.neckW + 2), R.m.neck - 8), 1], [...R.C(s * 6, lerp(R.m.neck, low, 0.55))], [...R.C(0, low), 1]] as unknown as Pt[], false);
/** How deep a ribbed band round the bottom of a top is. */
const HEM_BAND = 5.4;
const KNITS: readonly string[] = ["wool", "knit", "fleece"];
/** Ribs across a band, one after another along its middle line. */
function ribbed(g: Art, band: Mask, mat: number, line: readonly P[], w: number, every = 2) {
  let far = every / 2;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!d) continue;
    const [nx, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    for (; far <= d; far += every) {
      const [x, y] = [lerp(a[0], b[0], far / d), lerp(a[1], b[1], far / d)];
      g.texture(g.stroke([[x - nx * w * 0.6, y - ny * w * 0.6], [x + nx * w * 0.6, y + ny * w * 0.6]], 0.5).and(band), mat, () => -64);
    }
    far -= d;
  }
}

/** A leaf of a collar: on the side turned away it's seen edge on, and it's left out once it would be hardly more than lines. */
function leafSeen(g: Art, R: Rig, s: number, leaf: Mask): Mask {
  if (s * R.turn <= 0 || R.turned <= 0) return leaf;
  const core = g.sturdy(leaf, Math.max(1, Math.round(g.S * 1.2)));
  let [all, kept] = [0, 0];
  leaf.each(() => all++);
  core.each(() => kept++);
  return kept > all * 0.8 ? core : g.mask();
}

/** A shirt's collar: two leaves that fold down from the neck, open at the throat. */
function shirtCollar(g: Art, R: Rig, o: Outfit, mat: number, big = 1) {
  const m = R.m;
  const n = R.neckW + 1.6;
  const c = 0;
  const T = around(R);
  for (const s of sidesOf(R)) {
    const far = 1;
    const leaf = leafSeen(g, R, s, g.mask(
      smooth([[...T(s * (n - 1.4), m.neck - 9.4), 1], [...T(s * (n + 1), m.neck - 5)], [...T(s * (n + 6 * big) * far + c * 0.2, m.neck + 1.4)], [...T(c * 0.7 + s * 8.6 * big * far, m.neck + 12.4 * big), 1], [...T(c * 0.9 + s * 1.2, m.neck + 6.4), 1], [...T(c * 0.6 + s * n * 0.62, m.neck + 0.4)]] as unknown as Pt[]),
    ));
    g.cast(leaf, 0.8, 1.6);
    g.paint(leaf, mat);
    if (s > 0) g.shade(g.away(leaf, 2.4, 0), mat, SHADE);
  }
}

function drawNeck(g: Art, R: Rig, o: Outfit, body: Mask, line: P[], F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const n = R.neckW + 1.6;
  const c = 0;
  const T = around(R);
  const trim = has(o, "ringer") ? M.accent : mat;
  const inHole = (w: number, tone = BASE) => {
    // (a V-neck's stripes, under its edge)
    if (has(o, "cricket")) for (const [a, b] of [[13.6, 10], [8, 4.4]] as const) g.recolour(g.stroke(line, a).minus(g.stroke(line, b)).and(body), mat, M.accent);
    // a band along the edge of the neck
    const b = g.stroke(line, w * 2).and(body);
    g.paint(b, trim, { tone, lineTone: DEEP });
    return b;
  };
  if (R.rear && backCollar(g, R, o, body)) return;
  switch (p.neck) {
    case "crew":
      if (!p.open && KNITS.includes(o.fabric)) {
        ribbed(g, inHole(3.6), trim, line, 8);
      } else if (!p.open) {
        const b = inHole(has(o, "ruffle") ? 1.2 : 2.6);
        if (g.S > 1.7) g.texture(b, trim, (x) => (((x % 1.8) + 1.8) % 1.8 < 0.8 ? -60 : 0));
      } else if (p.open !== "cardigan") inHole(2.4);
      return;
    case "henley": {
      inHole(2.4);
      const top = m.neck + 6;
      const b = g.mask([T(c - 2.6, top), T(c + 2.6, top), T(c + 2.6, top + 17), T(c - 2.6, top + 17)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 3; i++) button(g, T(c, top + 2.6 + i * 5.4), 0.9, M.jewel);
      return;
    }
    case "polo": {
      const top = m.neck + 9;
      const b = g.mask([T(c - 2.8, top), T(c + 2.8, top), T(c + 2.8, top + 14), T(c - 2.8, top + 14)]).and(body);
      g.paint(b, mat, { lineTone: DEEP });
      for (let i = 0; i < 2; i++) button(g, T(c, top + 4 + i * 5.6), 0.9, M.jewel);
      shirtCollar(g, R, o, p.pattern === "stripes" ? M.accent : mat, 0.94);
      return;
    }
    case "collar":
      if (has(o, "sherpa")) {
        // a wide collar of fleece, turned out over the shoulders
        const big = R.sex === "m" ? 1.22 : 1;
        for (const s of sidesOf(R)) fur(g, g.mask(smooth([[...T(s * (n - 1.6), m.neck - 10), 1], [...T(s * (n + 4.4), m.neck - 6)], [...T(s * (n + 11.6) * big, m.neck + 4)], [...T(s * (n + 9.4) * big, m.neck + 15)], [...T(s * (n + 0.6) * big, m.neck + 22 * big)], [...T(s * 6, m.neck + 13)], [...T(s * n * 0.86, m.neck + 2)]] as unknown as Pt[])), T(s * (n + 3), m.neck + 6), M.fur, 2.6, { seed: s + 6, cast: 1.8 });
      } else if (!has(o, "lapels")) shirtCollar(g, R, o, mat, p.open ? 1.12 : 1);
      return;
    case "camp": {
      // an open collar that lies flat, with a notch
      for (const s of sidesOf(R)) {
        const leaf = leafSeen(g, R, s, g.mask(smooth([[...T(s * (n - 1.4), m.neck - 9), 1], [...T(s * (n + 3.4), m.neck - 3)], [...T(s * (n + 8.6), m.neck + 5), 1], [...T(s * (n + 4.4), m.neck + 9), 1], [...T(s * (n + 6.4), m.neck + 12.6), 1], [...T(s * 5, m.neck + 18)], [...T(s * 0.8, m.neck + (R.sex === "m" ? 17 : 20)), 1], [...T(s * n * 0.68, m.neck + 6)]] as unknown as Pt[])));
        g.cast(leaf, 0.8, 1.6);
        g.paint(leaf, mat);
        if (s > 0) g.shade(g.away(leaf, 2.6, 0), mat, SHADE);
        g.shade(g.stroke([T(s * (n + 4.4), m.neck + 9), T(s * (n * 0.72), m.neck + 6)], 0.8).and(leaf), mat, DEEP);
      }
      return;
    }
    case "peterpan": {
      // a round collar in the second colour
      for (const s of sidesOf(R)) {
        const leaf = leafSeen(g, R, s, g.mask(smooth([[...T(s * (n - 1.2), m.neck - 8)], [...T(s * (n + 7), m.neck - 0.6)], [...T(s * (n + 10.4), m.neck + 8)], [...T(s * (n + 4), m.neck + 16)], [...T(s * 5.4, m.neck + 15.6)], [...T(s * 0.7, m.neck + 6.4), 1], [...T(s * n * 0.66, m.neck + 2)]] as unknown as Pt[])));
        g.cast(leaf, 0.8, 1.8);
        g.paint(leaf, M.accent);
        if (s > 0) g.shade(g.away(leaf, 2.8, 0), M.accent, SHADE);
        g.shade(g.stroke(smooth([[...T(s * (n + 8.2), m.neck + 7.4)], [...T(s * (n + 3), m.neck + 13.4)], [...T(s * 5.6, m.neck + 13.2)]] as unknown as Pt[], false), 0.7).and(leaf), M.accent, DEEP);
      }
      return;
    }
    case "funnel": {
      // a tall, wide collar that stands round the chin
      const f = Math.sign(R.turn);
      const N = R.aside ? (u: number, y: number) => R.T(u, y) : T;
      const tube = g.mask(smooth((R.aside
        ? [N(-f * (n + 5), m.neck + 1), N(-f * (n + 2.4), m.neck - 8), [...N(-f * (n + 0.8), m.neck - 15.4), 1], N(f * 1, m.neck - 12), [...N(f * (n + 3), m.neck - 11.6), 1], N(f * (n + 4.6), m.neck - 3), N(f * (n + 7), m.neck + 7), N(0, m.neck + 6)]
        : [T(-n - 6, m.neck + 3.4), T(-n - 3.4, m.neck - 9), [...T(-n - 1.4, m.neck - 15.4), 1], T(0, m.neck - 9.6), [...T(n + 1.4, m.neck - 15.4), 1], T(n + 3.4, m.neck - 9), T(n + 6, m.neck + 3.4), T(0, m.neck + 9)]) as unknown as Pt[]));
      const tm = has(o, "vyoke") ? M.accent : mat;
      g.cast(tube, 0.6, 2, mat);
      g.paint(tube, tm);
      g.turn(tube, tm, 5);
      for (const d of p.pattern === "quilted" ? [0, 7.4] : [2]) g.crease(tube, tm, smooth((R.aside ? [N(-f * (n + 3), m.neck - 9 + d), N(0, m.neck - 5 + d), N(f * (n + 4.6), m.neck - 4 + d)] : [T(-n - 4, m.neck - 7 + d), T(0, m.neck - 1.4 + d), T(n + 4, m.neck - 7 + d)]) as unknown as Pt[], false), [1.6, 2.4, 1.6], 90, { lift: 26 });
      surface(g, tube, tm, o.fabric);
      if (!R.rear && !R.aside && (p.open === "zip" || has(o, "halfZip"))) g.paint(g.stroke([T(0, m.neck - 9), T(0, m.neck + 9)], 1.2).and(tube), M.metal, { line: false, tone: SHADE });
      return;
    }
    case "turtle": {
      const f = Math.sign(R.turn);
      const N = R.T;
      const tube = g.mask(smooth((R.aside
        ? [N(-f * (n + 0.8), m.neck - 2.6), [...N(-f * (n - 0.6), m.neck - 13), 1], N(f * 1, m.neck - 11), [...N(f * (n + 0.6), m.neck - 11), 1], N(f * (n + 2.4), m.neck + 1.4), N(0, m.neck + 2)]
        : [T(-n - 0.4, m.neck - 1.4), [...T(-n + 0.3, m.neck - 13), 1], T(0, m.neck - 10.6), [...T(n - 0.3, m.neck - 13), 1], T(n + 0.4, m.neck - 1.4), T(0, m.neck + 3.4)]) as unknown as Pt[]));
      const zipUp = p.open === "zip";
      g.cast(tube, 0.4, 1.6, mat);
      if (o.fabric === "knit") rib(g, tube, mat, (x) => x);
      else g.paint(tube, mat);
      g.turn(tube, mat, 4);
      g.shade(g.stroke(smooth((R.aside ? [N(-f * n, m.neck - 7), N(0, m.neck - 5), N(f * (n + 1.4), m.neck - 4.6)] : [T(-n + 0.2, m.neck - 6.6), T(0, m.neck - 3.4), T(n - 0.2, m.neck - 6.6)]) as unknown as Pt[], false), 1).and(tube), mat, DEEP);
      if (zipUp && !R.aside) g.paint(g.stroke([T(c * 0.5, m.neck - 10), T(c * 0.8, m.neck + 4)], 1.1), M.metal, { line: false, tone: SHADE });
      return;
    }
    case "stand": {
      // a collar that stands up round the throat, its corners falling open
      for (const s of sidesOf(R)) {
        const near = s * R.turn <= 0 ? 1 : 0.8;
        const leaf = g.mask(smooth([[...T(s * (n + 1.6), m.neck + 0.6)], [...T(s * (n + 2), m.neck - 8.4)], [...T(s * (n - 0.4), m.neck - 12.6), 1], [...T(c * 0.6 + s * 5.2 * near, m.neck - 5)], [...T(c + s * 1.4, m.neck + 6), 1], [...T(c * 0.8 + s * n * 0.7, m.neck + 5)]] as unknown as Pt[]));
        g.cast(leaf, 0.6, 1.4);
        g.paint(leaf, mat);
        g.shade(s > 0 ? g.away(leaf, 3, 0) : g.away(leaf, 1.4, 0), mat, SHADE);
        if (has(o, "glow")) g.paint(g.stroke(smooth([[...T(s * (n - 0.6), m.neck - 10.6)], [...T(c * 0.6 + s * 6 * near, m.neck - 3.6)], [...T(c + s * 2.4, m.neck + 5)]] as unknown as Pt[], false), 0.8), M.glow, { line: false });
      }
      return;
    }
    case "hood": {
      if (R.aside) {
        sideHood(g, R, o);
        return;
      }
      // the hood's rolled edges, crossing below the throat
      for (const s of R.aside ? sidesOf(R) : R.turn > 0 ? [1, -1] : [-1, 1]) {
        const roll = g.mask(smooth([[...T(s * (n + 0.2), m.neck - 11), 1], [...T(s * (n + 7), m.neck - 6)], [...T(s * (n + 9), m.neck + 1)], [...T(c * 0.6 + s * 8, m.neck + 9)], [...T(c - s * 2.6, m.neck + 13.6), 1], [...T(c * 0.7 + s * 3, m.neck + 6)], [...T(s * (n - 1), m.neck - 1)]] as unknown as Pt[]));
        g.cast(roll, 0.6, 1.8, mat);
        g.paint(roll, mat);
        g.shade(g.away(roll, 2.4, 1.6), mat, SHADE);
        fold(g, roll, mat, T(s * (n + 6), m.neck - 3), T(c * 0.6 + s * 5, m.neck + 6), s * -1, 1, SHADE, false);
        surface(g, roll, mat, o.fabric);
        if (has(o, "furHood")) hoodFur(g, R, [T(s * (n + 2), m.neck - 11), T(s * (n + 7.4), m.neck - 6), T(s * (n + 9), m.neck + 1), T(s * 9, m.neck + 9.6), T(-s * 1, m.neck + 14)], 6.4, s + 9);
      }
      if (has(o, "drawstrings")) {
        for (const s of [-1, 1]) {
          const a = T(c + s * 4.6, m.neck + 9);
          const b: P = [a[0] + s * 0.8, a[1] + (s < 0 ? 15 : 12.6)];
          g.paint(g.stroke(smooth([[a[0], a[1]], [a[0] + s * 1.4, a[1] + 6], [b[0], b[1]]], false), 1.3), M.accent, { line: false });
          button(g, a, 0.9, M.metal);
          g.paint(g.stroke([b, [b[0], b[1] + 2]], 1.5), M.metal, { line: false, tone: SHADE });
        }
      }
      return;
    }
    case "sailor": {
      for (const s of sidesOf(R)) {
        const leaf = g.mask(smooth([[...T(s * n, m.neck - 6), 1], [...T(s * R.shoulderX * 0.86, m.neck + 4)], [...F(s * 0.86, m.chest - 4), 1] as unknown as Pt, [...T(c + s * 1, m.neck + 21), 1], [...T(c * 0.6 + s * n * 0.6, m.neck + 5)]] as unknown as Pt[])).and(body);
        // (it ends at the sleeve's seam, so the arm that's drawn next meets it cleanly)
        g.cast(leaf, 0.6, 1.6, mat);
        g.paint(leaf, M.accent);
        if (s > 0) g.turn(leaf, M.accent, 4);
        g.recolour(g.stroke(smooth([[...T(s * R.shoulderX * 0.62, m.neck + 3)], [...F(s * 0.6, m.chest - 8)], [...T(c + s * 2, m.neck + 17)]] as unknown as Pt[], false), 1.1).and(leaf), M.accent, M.jewel);
      }
      return;
    }
    case "wrap": {
      // one side laid over the other, edged with a band
      const over = R.turn >= 0 ? 1 : -1;
      const end = F(-over * 0.62, m.waist - 1);
      const a = T(over * n, m.neck - 4);
      const band = has(o, "wrapSash") ? M.accent : mat;
      const y0 = T(-over * n, m.neck - 4);
      const cross = T(c, m.neck + 21);
      g.paint(g.stroke(smooth([[y0[0], y0[1]], [...T(-over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]]] as unknown as Pt[], false), 3).and(body.or(g.stroke([y0, cross], 3))), band, { lineTone: DEEP });
      const run = smooth([[a[0], a[1]], [...T(over * n * 0.6 + c * 0.4, m.neck + 8)], [cross[0], cross[1]], [end[0], end[1]]] as unknown as Pt[], false);
      const s = g.stroke(run, 3.4);
      g.cast(s, 0.6, 1.8, mat);
      g.paint(s, band, { lineTone: LINE });
      return;
    }
    case "cowl": {
      const h = g.mask(smooth([[...T(-n - 4, m.neck - 3)], [...T(-n - 2, m.neck + 8)], [...T(c, m.neck + 22)], [...T(n + 2, m.neck + 8)], [...T(n + 4, m.neck - 3)], [...T(n - 2, m.neck + 3)], [...T(c, m.neck + 9)], [...T(-n + 2, m.neck + 3)]] as unknown as Pt[]));
      g.paint(h, mat);
      for (const d of [0, 5]) fold(g, h, mat, T(-n - 1 + d, m.neck + 3 + d), T(n + 1 - d, m.neck + 4 + d), -9, 2.4);
      return;
    }
    default:
      // v, scoop, square, boat: a narrow bound edge, or a ribbed one on a knit
      if (p.open === "cardigan") return;
      if (KNITS.includes(o.fabric)) ribbed(g, inHole(3.2), trim, line, 7.4);
      else inHole(1.3, DEEP);
  }
}

/** Satin: long, soft lights where the cloth goes round, with a brighter thread in the middle of each. */
function sheen(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const m = R.m;
  const glow = (pts: P[], w: number, deep: number) => {
    const run = smooth(pts, false);
    g.crease(body, o.mat, run, [w * 0.3, w, w * 1.1, w * 0.3], -deep, { from: 0.25, to: 0.35 });
    g.crease(body, o.mat, run, [0.4, w * 0.34, w * 0.36, 0.3], -deep, { from: 0.35, to: 0.45 });
  };
  const low = o.hem;
  // down the lit side of the waist and over the hip
  if (low > m.hip) {
    glow([F(-0.62, m.waist - 5), F(-0.6, m.hipTop), F(-0.66, m.hip + 2), F(-0.62, lerp(m.hip, low, 0.42))], 6, 62);
    glow([F(0.14, m.hipTop + 6), F(0.2, m.hip + 6), F(0.2, lerp(m.hip, low, 0.55)), F(0.12, low - 8)], 4.4, 44);
  } else glow([F(-0.62, m.under + 4), F(-0.66, m.waist), F(-0.6, Math.min(low - 3, m.hipTop))], 4.6, 56);
  if (R.rear) return;
  // and on the round of the chest
  if (R.chest) for (const c of chestRounds(R, (y, s) => o.gw(y, s))) glow([[c.x - c.rx * 0.52, c.y - c.down * 0.36], [c.x - c.rx * 0.2, c.y - c.down * 0.5], [c.x + c.rx * 0.16, c.y - c.down * 0.42]], 2.6, 56);
}

/** Seams that shape a woman's top or dress, and what's gathered into them. */
function shaped(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P, edge: readonly P[] | null) {
  const { mat } = o;
  const m = R.m;
  if (has(o, "princess")) {
    // a seam down from each strap, over the fullest of the chest and in at the waist
    const xs = R.chest && !R.rear && !R.aside ? chestRounds(R, (y, s) => o.gw(y, s)).map((c) => c.x) : null;
    for (const s of R.aside ? [-Math.sign(R.turn)] : [-1, 1]) {
      const at = (y: number, u: number): P => R.C(s * u, y);
      const apex = xs ? ([xs[s < 0 ? 0 : 1], R.bustY] as const) : at(R.bustY, 11);
      const run = smooth([[...(R.rear ? at(m.armpit, 11) : [apex[0] - s * 0.4, R.bustY - R.bustR * 1.2])], [...apex], [...at(m.under + 3, 8.4)], [...at(m.waist - 2, 7)]] as unknown as Pt[], false);
      g.shade(g.stroke(run, 0.7).and(body), mat, DEEP);
    }
  }
  if (has(o, "empire")) {
    // a seam right under the chest: the bodice gathered into it from above, the skirt falling from it
    const y = (R.rear ? m.under : R.bustY + R.bustR) + 1.6;
    const run: P[] = R.rear || R.aside || !R.chest ? smooth([-1, -0.5, 0, 0.5, 1].map((a): Pt => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 1.6]; }), false) : smooth([-1, -0.5, 0, 0.5, 1].map((a): Pt => { const q = F(a, y); return [q[0], q[1] + Math.abs(a) * 1.4]; }), false);
    g.shade(g.stroke(run, 1).and(body), mat, DEEP);
    const pick = (t: number) => run[clamp(Math.round(t * (run.length - 1)), 0, run.length - 1)];
    for (const [i, t] of [0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88].entries()) {
      const q = pick(t);
      const lean = (t - 0.5) * 7;
      // (into the bodice, short; down the skirt, longer, opening as they go)
      if (t !== 0.5) g.crease(body, mat, [q, [q[0] + lean * 0.3 - Math.sign(lean) * 1.2, q[1] - 4 - hash(i, 11) * 2.4]], [1.5, 0.4], 58, { from: 0.02, to: 0.7 });
      g.crease(body, mat, smooth([[q[0], q[1]], [q[0] + lean * 0.24, q[1] + 11], [q[0] + lean * 0.7, q[1] + 22 + hash(i, 12) * 10]], false), [1.5, 2.2, 1], 62, { lean: t < 0.5 ? 1 : -1, lift: 14, from: 0.02, to: 0.6 });
    }
    // one side of the V laid over the other, down to the seam
    if (!R.rear && !R.aside && edge && o.p.neck === "v") {
      const mid = edge.reduce((a, b) => (b[1] > a[1] && Math.abs(b[0] - R.T(0, b[1])[0]) < 14 ? b : a), [0, -Infinity] as P);
      const over = pick(R.turn >= 0 ? 0.34 : 0.66);
      if (mid[1] > 0) g.crease(body, mat, smooth([[mid[0], mid[1]], [lerp(mid[0], over[0], 0.36), lerp(mid[1], over[1], 0.6)], [over[0], over[1]]], false), [1.1, 1.3, 1], 118, { lean: 1, lift: 14, from: 0.02, to: 0.02 });
    }
  }
  if (has(o, "gathers") && !(R.aside && R.turn > 0)) {
    // gathered into the shoulder, its folds fanning out over the chest
    const s = R.rear ? 1 : -1;
    const from = (k: number): P => R.T(s * lerp(R.neckW + 3, R.shoulderX * 0.66, k), m.neck + 2 + k * 5);
    const run: [number, P, number][] = [[0.1, R.C(-s * R.shoulderX * 0.28, m.armpit - 1), 3], [0.42, R.C(-s * R.shoulderX * 0.12, R.bustY + 2), 2.4], [0.72, R.C(s * R.shoulderX * 0.24, R.bustY + 1), 1.4], [0.98, R.C(s * R.shoulderX * 0.5, m.armpit + 1), 0.8]];
    for (const [k, to, bow] of run) fold(g, body, mat, from(k), to, -s * bow, 1.9, SHADE, false);
  }
}

/** What finishes the top edge of a top on straps: a line of stitching, or lace. */
function bindEdge(g: Art, R: Rig, o: Outfit, body: Mask, line: readonly P[]) {
  const { mat } = o;
  if (has(o, "lace")) {
    // a band of lace, its lower edge in small scallops, each with a hole in it
    const band = g.stroke(line, 5.4).and(body);
    let scallops = band;
    const holes: P[] = [];
    let far = 1.6;
    for (let i = 1; i < line.length; i++) {
      const [q, r] = [line[i - 1], line[i]];
      const d = Math.hypot(r[0] - q[0], r[1] - q[1]);
      for (; far <= d; far += 3.4) {
        const c: P = [lerp(q[0], r[0], far / d), lerp(q[1], r[1], far / d) + 3];
        scallops = scallops.or(g.mask(oval(c[0], c[1], 1.9, 1.9)).and(body));
        holes.push(c);
      }
      far -= d;
    }
    g.shade(scallops, mat, LIGHT);
    g.texture(g.rim(scallops), mat, () => -100);
    for (const [x, y] of holes) g.texture(g.mask(oval(x, y - 0.1, 0.55, 0.55)).and(scallops), mat, () => -84);
    return;
  }
  const w = o.fabric === "satin" ? 2.8 : 3.4;
  g.shade(g.stroke(line, w + 1.2).minus(g.stroke(line, w - 0.2)).and(body), mat, o.fabric === "satin" ? SHADE : DEEP);
}

/** A collar from behind: a shirt's folded over its band, a stand-up one all round the neck, a sailor's square flap down the back. */
function backCollar(g: Art, R: Rig, o: Outfit, body: Mask): boolean {
  const { p, mat } = o;
  const m = R.m;
  const n = R.neckW + 1.6;
  const T = R.T;
  /** A shape the same on both sides, from its places on the right: down from the neck to the middle of its lower edge. */
  const leaf = (top: number, ...right: readonly (readonly [number, number, 1?])[]) =>
    g.mask(smooth([[...T(0, top)], ...right.map(([u, y, k]) => [...T(u, y), k ?? 0]), ...[...right].reverse().filter(([u]) => u > 0).map(([u, y, k]) => [...T(-u, y), k ?? 0])] as unknown as Pt[]));
  const put = (k: Mask, to: number) => {
    g.cast(k, 0.6, 1.8, mat);
    g.paint(k, to);
    g.turn(k, to, 4);
  };
  switch (p.neck) {
    case "collar":
    case "polo":
    case "camp": {
      if (o.worn.extras?.includes("sherpa")) return false;
      const big = p.neck === "camp" || o.worn.open === "blazer" || o.worn.extras?.includes("lapels") ? 1.5 : 0;
      const to = p.neck === "polo" && p.pattern === "stripes" ? M.accent : mat;
      const k = leaf(m.neck - 3.8, [n * 0.7, m.neck - 5], [n - 0.2, m.neck - 6.4, 1], [n + 3.4, m.neck - 2.6], [n + 6.6 + big, m.neck + 3 + big, 1], [n * 0.8, m.neck + 5 + big], [0, m.neck + 5.8 + big]);
      put(k, to);
      return true;
    }
    case "peterpan": {
      const k = leaf(m.neck - 2.6, [n * 0.7, m.neck - 4], [n - 0.4, m.neck - 6, 1], [n + 6.4, m.neck], [n + 9.8, m.neck + 6], [n + 4.6, m.neck + 12], [n * 0.4, m.neck + 13], [0, m.neck + 10, 1]);
      put(k, M.accent);
      g.shade(g.stroke([T(0, m.neck - 1.6), T(0, m.neck + 10)], 0.8).and(k), M.accent, DEEP);
      return true;
    }
    case "stand": {
      const k = leaf(m.neck - 6.8, [n * 0.7, m.neck - 7.6], [n - 0.4, m.neck - 8.6, 1], [n + 1.4, m.neck - 4], [n + 2, m.neck + 0.8], [n * 0.6, m.neck + 3.6], [0, m.neck + 4.4]);
      put(k, mat);
      surface(g, k, mat, o.fabric);
      if (o.worn.extras?.includes("glow")) g.paint(g.stroke(smooth([[...T(-n + 0.8, m.neck - 7)], [...T(0, m.neck - 5.2)], [...T(n - 0.8, m.neck - 7)]] as unknown as Pt[], false), 0.8).and(k), M.glow, { line: false });
      return true;
    }
    case "sailor": {
      const [w, low] = [R.shoulderX * 0.82, m.chest + 7];
      const k = leaf(m.neck - 2.4, [n * 0.7, m.neck - 4], [n - 0.4, m.neck - 6, 1], [w * 0.7, m.neck + 0.6], [w, m.neck + 6], [w, m.chest - 6], [w * 0.96, low, 1], [0, low + 1.6]).and(body.or(g.mask([T(-n, m.neck - 9), T(n, m.neck - 9), T(n, m.neck + 4), T(-n, m.neck + 4)])));
      put(k, M.accent);
      g.recolour(g.stroke(smooth([[...T(-w * 0.8, m.neck + 3)], [...T(-w * 0.84, m.chest - 4)], [...T(-w * 0.8, low - 3.4), 1], [...T(0, low - 2)], [...T(w * 0.8, low - 3.4), 1], [...T(w * 0.84, m.chest - 4)], [...T(w * 0.8, m.neck + 3)]] as unknown as Pt[], false), 1.2).and(k), M.accent, M.jewel);
      return true;
    }
    default:
      return false;
  }
}

/** A hood that's down, from the side: soft cloth round the throat that opens at the nape and hangs down the back. */
function sideHood(g: Art, R: Rig, o: Outfit) {
  const { mat } = o;
  const m = R.m;
  const n = R.neckW;
  const w = Math.sign(R.turn);
  const N = (u: number, y: number): Pt => [...R.T(w * u, y)] as unknown as Pt;
  const h = g.mask(smooth([N(-n * 0.5, m.neck - 9), N(-n - 6, m.neck - 9), N(-n - 11.4, m.neck - 2), N(-n - 11.6, m.neck + 9), N(-n - 6, m.shoulder + 14), N(-n + 2, m.shoulder + 11), N(0, m.neck + 12), N(n + 1, m.neck + 12.4), [...N(n + 3.6, m.neck + 9.6).slice(0, 2), 1] as unknown as Pt, N(n - 0.6, m.neck + 3), N(1, m.neck - 1)]));
  g.cast(h, 0.6, 2.4, mat);
  g.paint(h, mat);
  g.turn(h, mat, 4, 3);
  // into it, behind the neck
  const open = g.mask(smooth([N(-n * 0.4, m.neck - 8), N(-n - 5.4, m.neck - 7.4), N(-n - 8, m.neck - 3), N(-n - 3, m.neck + 0.4), N(0.4, m.neck + 1.4), N(n - 0.4, m.neck + 4.6), N(1, m.neck - 1)])).and(h);
  g.shade(open, mat, DEEP);
  g.shade(g.rim(open), mat, LINE);
  // (one long soft fold from the throat round to the back)
  fold(g, h, mat, N(n - 1, m.neck + 9) as unknown as P, N(-n - 6, m.neck + 6) as unknown as P, w * -3, 2.2, SHADE, false);
  surface(g, h, mat, o.fabric);
  if (has(o, "furHood")) hoodFur(g, R, [N(n + 2, m.neck + 8), N(2, m.neck + 1.6), N(-n - 3, m.neck - 0.4), N(-n - 9, m.neck - 4)].map((q) => [q[0], q[1]] as P), 6.4, 9);
  if (has(o, "drawstrings")) {
    const a = N(n + 0.6, m.neck + 10.4);
    g.paint(g.stroke(smooth([[a[0], a[1]], [a[0] + w * 0.6, a[1] + 6], [a[0] + w * 0.2, a[1] + 13]], false), 1.3), M.accent, { line: false });
    button(g, [a[0], a[1]], 0.9, M.metal);
    g.paint(g.stroke([[a[0] + w * 0.2, a[1] + 13], [a[0] + w * 0.2, a[1] + 15]], 1.5), M.metal, { line: false, tone: SHADE });
  }
}

/** What a top has on its back: a shirt's yoke with its pleat, a tailored jacket's middle seam and vent, a coat's flap, a jumper's nothing. */
function backSeams(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { worn: p, mat } = o;
  const m = R.m;
  const denim = o.fabric === "denim";
  const T = (u: number, y: number) => R.C(u, y);
  const across = (y: number, dip: number) => smooth([[...F(-0.98, y)], [...F(0, y + dip)], [...F(0.98, y)]] as unknown as Pt[], false);
  const shirt = p.neck === "collar" && !isDress(o) && o.fabric !== "knit" && p.open !== "blazer" && p.open !== "cardigan";
  if (shirt || denim || p.pattern === "plaid") {
    seam(g, body, mat, across(lerp(m.shoulder, m.armpit, 0.62), 1.6), denim);
    if (denim) for (const s of [-1, 1]) seam(g, body, mat, [F(s * 0.42, lerp(m.shoulder, m.armpit, 0.62) + 1.4), F(s * 0.3, o.hem - 6)], true);
    else g.crease(body, mat, [T(0, lerp(m.shoulder, m.armpit, 0.62) + 2), T(0, m.waist)], [2.6, 1], 60, { from: 0.02, to: 0.7 });
  }
  if (p.open === "blazer" || p.len === "coat" || p.len === "longcoat" || p.extras?.includes("lapels")) {
    const long = p.len === "coat" || p.len === "longcoat";
    g.shade(g.stroke([T(0, m.neck + 6), T(0, o.hem + 3)], 0.7).and(body), mat, DEEP);
    // the vent: one side lies over the other
    const from = long ? lerp(m.hip, o.hem, 0.3) : lerp(m.waist, o.hem, 0.42);
    g.shade(g.stroke([T(0, from), T(0.4, o.hem + 3)], 1).and(body), mat, LINE, true);
    g.crease(body, mat, [T(1.6, from), T(2.4, o.hem + 2)], [0.8, 3], 80, { lean: 1, from: 0.3, to: 0.02 });
  }
}

function drawFront(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const c = 0;
  const denim = o.fabric === "denim";
  const T = (u: number, y: number) => R.C(u, y);
  const N = around(R);
  const down = (u: number, from: number, to: number) => smooth([[...T(u, from)], [...T(u, (from + to) / 2)], [...T(u, to)]] as unknown as Pt[], false);
  if (has(o, "buttons") && !p.open && !has(o, "vest")) {
    const top = p.neck === "collar" || p.neck === "v" ? m.neck + 12 : m.neck + 7;
    const end = o.hem - 3;
    seam(g, body, mat, down(-2.8, top - 2, end + 4), denim);
    g.shade(g.stroke(down(2.8, top, end + 5), 0.9).and(body), mat, DEEP);
    // (the first one just under the opening, however low that is)
    const covered = (y: number) => [-2.4, 1.4].every((d) => { const q = T(0, y + d); return body.has(Math.round((q[0] - g.dx(0)) * g.S), Math.round((q[1] - g.dy(0)) * g.S)); });
    let first = top + 2;
    while (first < R.bustY && !covered(first)) first += 0.5;
    const n = Math.round((end - first + 2) / 11);
    for (let i = 0; i <= n; i++) button(g, T(0, lerp(first, end - 3, i / n)), 1, p.len === "coat" ? M.metal : M.jewel);
  }
  if (p.open === "cardigan") {
    // a ribbed band all the way round the front: up one side, round the neck and down the other, one laid over the other where it's buttoned
    const low = lerp(m.under, m.waist, 0.1);
    const w = 4.6;
    // (turned, its further side goes on over the shoulder that's behind)
    const far = R.aside || R.turned < 0.3 ? null : R.arms.find((a) => !a.front && a.side * R.turn > 0);
    const open = g.mask([...frontEdge(R, -1, low), ...frontEdge(R, 1, low).reverse()]);
    if (far) {
      // (nothing but the shirt shows in it)
      g.paint(g.where(mat).and(open).minus(body), M.inner, { line: false });
      const shirt = open.minus(body).where((x, y) => g.dy(y) > m.shoulder + 4);
      g.paint(shirt.and(g.where(M.skin)), M.inner, { line: false });
      g.shade(shirt.and(g.where(M.inner)).where((x, y, i) => g.tone[i] === LINE), M.inner, BASE, true);
    }
    const cloth = far && !armless(o) ? body.or(seenOf(g, far, sleeveMask(g, R, o, far)).and(g.where(mat)).minus(open)) : body;
    const rim = g.rim(cloth);
    let bands: Mask | null = null;
    const over = R.sex === "f" ? -1 : 1;
    const strip = R.aside && R.turn * over > 0 ? null : g.mask([T(-w / 2, low - 1.6), T(w / 2, low - 1.6), T(w / 2, o.hem + 6), T(-w / 2, o.hem + 6)]).and(body);
    for (const s of R.aside ? sidesOf(R) : [-over, over]) {
      const edge = R.aside ? smooth(neckCurve(R, o, "v"), false) : frontEdge(R, s, low);
      const side = g.stroke(edge, w * 2).and(cloth).where((x, y) => R.aside || g.dy(y) < low - 12 || (g.dx(x) - T(0, g.dy(y))[0]) * s > -0.5);
      const b = s === over && strip ? side.or(strip) : side;
      bands = bands ? bands.or(b) : b;
      g.cast(b, 0, 1, mat);
      g.paint(b, mat, { lineTone: DEEP });
      ribbed(g, strip ? side.minus(strip) : side, mat, edge, w * 2);
      if (s === over && strip) ribbed(g, strip, mat, down(0, low + 1, o.hem + 3), w);
    }
    if (bands) g.shade(rim.and(bands), mat, LINE, true);
    if (has(o, "buttons")) for (let i = 0; i < 5; i++) button(g, T(0, lerp(low + 3, o.hem - 3, i / 4)), 1.15, M.jewel);
  }
  if (has(o, "vest")) {
    const low = m.under;
    for (const s of sidesOf(R)) {
      const edge = smooth([[...N(c + s * (R.neckW + 2.4), m.neck - 6)], [...N(c * 1.1 + s * 7, lerp(m.neck, low, 0.55))], [...N(c * 1.1 + s * 1.6, low + 1)], [...T(s * 1.6, o.hem)]] as unknown as Pt[], false);
      const b = g.stroke(edge, 3.4).and(body);
      g.paint(b, has(o, "vest") && !has(o, "buttons") ? mat : mat, { lineTone: DEEP });
      g.texture(b, mat, (_x, y) => (((y % 1.8) + 1.8) % 1.8 < 0.8 ? -40 : 0));
    }
    g.shade(g.stroke(down(0, low, o.hem + 3), 0.9).and(body), mat, LINE, true);
    if (has(o, "buttons")) for (let i = 0; i < 4; i++) button(g, T(1.8, lerp(low + 5, o.hem - 5, i / 3)), 1.2, M.jewel);
  }
  if (p.open === "zip" || has(o, "halfZip")) {
    const from = has(o, "halfZip") || p.neck === "funnel" || p.neck === "turtle" ? m.neck + 2 : lerp(m.chest, m.under, 0.1);
    const to = has(o, "halfZip") ? m.chest + 4 : o.hem + 2;
    g.shade(g.stroke(down(-1.5, from, to), 0.7).and(body), mat, DEEP);
    g.shade(g.stroke(down(1.6, from, to), 0.7).and(body), mat, DEEP);
    g.paint(g.stroke(down(0, from, to), 1.1).and(body), has(o, "glow") ? M.glow : M.metal, { line: false, tone: SHADE });
    const q = T(0, from + 1);
    g.paint(g.stroke([q, [q[0] + 0.4, q[1] + 3.6]], 1.6), M.metal, { line: false, tone: LIGHT });
  }
  if (p.open === "blazer" || has(o, "lapels")) {
    const low = p.open === "blazer" ? lerp(m.under, m.waist, 0.62) : has(o, "belt") || p.len === "coat" ? m.chest + 6 : m.chest;
    for (const s of sidesOf(R)) {
      const far = s * R.turn > 0 ? 1 - 0.2 * Math.abs(R.turn) : 1;
      const lapel = leafSeen(g, R, s, g.mask(smooth([[...N(s * (R.neckW + 1.4), m.neck - 6), 1], [...N(s * (R.neckW + 9) * far, m.neck + 8), 1], [...N(c * 0.6 + s * 12 * far, m.neck + 11), 1], [...N(c * 0.6 + s * 15.4 * far, m.neck + 16), 1], [...N(c + s * 8 * far, m.chest + 4)], [...N(c * 1.1 + s * 0.4, low), 1], [...N(c * 1.1 + s * 5.4, lerp(m.neck, low, 0.55))]] as unknown as Pt[])));
      g.cast(lapel, 0.8, 1.6, mat);
      g.paint(lapel, mat);
      if (s > 0) g.shade(g.away(lapel, 3.4, 0), mat, SHADE);
      g.shade(g.stroke([N(s * (R.neckW + 4) * far, m.neck + 7), N(c * 0.6 + s * 12 * far, m.neck + 11)], 0.9).and(lapel), mat, LINE, true);
      if (o.fabric === "leather") g.shade(g.stroke([N(s * (R.neckW + 5) * far, m.neck + 10), N(c + s * 7 * far, m.chest - 2)], [0.4, 1.3, 0.4]).and(lapel), mat, SHINE);
    }
    if (p.open === "blazer") {
      button(g, T(1.6, low + 3), 1.3, M.metal);
      for (const s of [-1, 1]) {
        const y = lerp(m.waist, m.hip, 0.42);
        const a = F(s * 0.44, y);
        const b = F(s * 0.86, y - 1.4);
        g.paint(g.mask([a, b, [b[0], b[1] + 3.6], [a[0], a[1] + 3.6]]), mat, { lineTone: DEEP });
      }
      seam(g, body, mat, [F(-0.62, m.chest), F(-0.46, m.waist + 8)], false);
      seam(g, body, mat, [F(0.62, m.chest), F(0.46, m.waist + 8)], false);
      const hk = F(-0.62, m.chest - 7);
      g.shade(g.stroke([hk, [hk[0] + 6, hk[1] - 1]], 1), mat, DEEP);
    }
  }
  if (has(o, "doubleButtons")) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) button(g, T(s * 7, lerp(m.under - 2, m.hipTop + 6, i / 2)), 1.6, M.metal);
  if ((has(o, "doubleButtons") || p.len === "coat") && !p.open && !R.rear) g.shade(g.stroke(down(-2.4, m.chest + 6, o.hem + 3), 0.9).and(body), mat, LINE, true);
  if (has(o, "pocket") && p.neck === "hood") {
    // one wide pocket for both hands
    const y0 = lerp(m.waist, m.hipTop, 0.5);
    const y1 = o.hem - 6;
    const k = g.mask(smooth([[...F(-0.34, y0), 1], [...F(0.34, y0), 1], [...F(0.62, y1 - 4), 1], [...F(0.62, y1), 1], [...F(0, y1 + 2.4)], [...F(-0.62, y1), 1], [...F(-0.62, y1 - 4), 1]] as unknown as Pt[]));
    g.paint(k, mat, { lineTone: DEEP });
    g.shade(g.away(k, 3.4, 0), mat, SHADE);
    surface(g, k, mat, o.fabric);
  } else if (has(o, "pocket") && !(R.aside && R.turn < 0)) patch(g, R, o, F, -0.46, m.chest - 7, 9, 10);
  if (has(o, "pockets")) {
    if (p.pattern === "denim" || p.pattern === "plaid") {
      for (const s of sidesOf(R)) if (!R.aside) flap(g, mat, F(s * 0.5, m.chest - 6), 10.4, 9.6, denim);
      if (denim && !R.aside) for (const s of [-1, 1]) seam(g, body, mat, [F(s * 0.3, m.chest + 6), F(s * 0.4, o.hem - 5)], true);
    } else
      for (const s of [-1, 1]) {
        const a = F(s * 0.44, lerp(m.waist, o.hem, 0.52));
        const b = F(s * 0.84, lerp(m.waist, o.hem, 0.52) - 5);
        g.shade(g.stroke([a, b], 1.4).and(body), mat, LINE, true);
        g.shade(g.stroke([[a[0], a[1] + 1.6], [b[0], b[1] + 1.6]], 0.8).and(body), mat, DEEP);
      }
  }
  if (denim && p.open) {
    seam(g, body, mat, [F(-0.96, m.shoulder + 8), F(-0.2, m.shoulder + 10)], true);
    seam(g, body, mat, [F(0.96, m.shoulder + 8), F(0.2, m.shoulder + 10)], true);
    if (!R.aside) for (let i = 0; i < 4; i++) button(g, T(8.4, lerp(m.neck + 18, o.hem - 8, i / 3)), 1, M.metal);
  }
}

/** A plain patch pocket. */
function patch(g: Art, R: Rig, o: Outfit, F: (a: number, y: number) => P, a: number, y: number, w: number, h: number) {
  const c = F(a, y);
  const k = g.mask(smooth([[c[0] - w / 2, c[1], 1], [c[0] + w / 2, c[1], 1], [c[0] + w / 2, c[1] + h * 0.8, 1], [c[0], c[1] + h, 1], [c[0] - w / 2, c[1] + h * 0.8, 1]])).and(g.where(o.mat).or(g.where(M.accent)));
  g.paint(k, o.mat, { lineTone: DEEP });
  g.shade(g.stroke([[c[0] - w / 2, c[1] + 1.8], [c[0] + w / 2, c[1] + 1.8]], 0.6).and(k), o.mat, SHADE);
  void R;
}

/** Puffs of a quilted jacket: each band swells between its seams. */
function quilt(g: Art, m: Mask, mat: number, R: Rig, l: (y: number) => P, r: (y: number) => P, from: number, to: number) {
  const n = Math.round((to - from) / 11);
  for (let i = 0; i <= n; i++) {
    const y = lerp(from, to, i / n);
    const a = l(y);
    const b = r(y);
    const s: P[] = smooth([[a[0], a[1]], [(a[0] * 2 + b[0]) / 3, a[1] + 1.8], [(a[0] + b[0] * 2) / 3, b[1] + 1.8], [b[0], b[1]]], false);
    // (each pocket of down is round: it turns into shade towards the seam under it, and catches the light at its top)
    g.crease(m, mat, s, [5, 7, 7, 7.4], 100, { lean: -1, from: 0.02, to: 0.02 });
    g.shade(g.stroke(s, 0.9).and(m), mat, DEEP);
    g.crease(m, mat, s.slice(1, Math.floor(s.length * 0.66)).map((q) => [q[0], q[1] + 3.2] as P), [1.4, 4, 1.4], -76);
    for (let j = 0; j < 7; j++) {
      const q = s[Math.floor(((j + 0.5) / 7) * (s.length - 1))];
      g.crease(m, mat, [q, [q[0] + (hash(i, j) - 0.5) * 2, q[1] - 3.6]], [1.8, 0.5], 80, { from: 0.02, to: 0.8 });
      g.crease(m, mat, [q, [q[0] + (hash(j, i) - 0.5) * 2, q[1] + 3.4]], [1.8, 0.5], 80, { from: 0.02, to: 0.8 });
    }
  }
  void R;
}

/** The small creases where a top is pulled: in from each side under the chest and at the waist, and down from each armpit. A fine line with a sliver of shade under it, a little different on each side. */
function pulls(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  if (g.S < 1.2) return;
  const m = R.m;
  const woman = R.sex === "f";
  const fit = o.p.fit ?? "regular";
  const thick = o.fabric === "leather" || o.fabric === "wool" || o.fabric === "fleece" || o.fabric === "knit";
  const loose = fit === "relaxed" || fit === "oversized";
  const w = thick ? 1.5 : 1.1;
  const low = Math.min(o.hem - 4, m.hipTop + 6);
  const crease = (s: number, a: number, y: number, b: number, z: number, bend: number, wide = w) => {
    const [from, to] = [F(s * a, y), F(s * b, z)];
    if (y < low && z < low && Math.hypot(to[0] - from[0], to[1] - from[1]) > 7) fold(g, body, o.mat, from, to, s * bend, wide, SHADE, !thick);
  };
  const lead = R.turn > 0 ? -1 : 1;
  const ribs = woman ? R.bustY + R.bustR + 3 : m.under + 1;
  for (const s of [-1, 1]) {
    // (a woman's are the same on both sides, as they lie right under her chest)
    const k = woman ? 0.86 : s === lead ? 1 : 0.72;
    if (loose) {
      // (loose cloth hangs in a few long folds)
      crease(s, 0.98, ribs + 2, 1 - 0.42 * k, ribs + 13, -1.8, w * 1.5);
      continue;
    }
    crease(s, 1.02, ribs, 1 - 0.4 * k, ribs + 2.6, 1.1);
    crease(s, 1.02, m.waist - 4, 1 - 0.62 * k, m.waist - 1.6, 1.4);
  }
  // down from the armpit, over the side of the chest
  if (!armless(o) || !woman) for (const s of [-1, 1]) if (s * R.turn <= 0 || R.turned < 0.4) crease(s, armless(o) ? 0.96 : 1, m.armpit - 1, woman ? 0.72 : 0.66, m.armpit + (woman ? 3.4 : 5), woman ? -1.2 : s === lead ? -1.4 : -1, w * 1.2);
}

/** The short skirt that stands out from the waist of a jacket or a top: its seam, and its folds. */
function peplumFolds(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const y = R.m.waist;
  g.shade(g.stroke(smooth([-1, -0.5, 0, 0.5, 1].map((a): Pt => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.2]; }), false), 1).and(body), o.mat, DEEP);
  for (const [i, a] of [-0.74, -0.36, 0.04, 0.42, 0.78].entries()) {
    const run = [F(a * 0.94, y + 2), F(a, lerp(y, o.hem, 0.5)), F(a * 1.04, o.hem + 3)];
    g.crease(body, o.mat, run, [0.5, 2.6, 4.2 + hash(i, 3) * 1.4], 96, { lean: a > 0 ? -1 : 1, lift: 20, from: 0.3, to: 0.02 });
  }
}

/** Folds of a skirt: long wedges of shade that open towards the hem. */
function skirtFolds(g: Art, R: Rig, o: Outfit, body: Mask, mat: number, F: (a: number, y: number) => P, flare: number) {
  const m = R.m;
  const from = has(o, "belt") || has(o, "sash") || isDress(o) ? m.waist + 2 : m.hipTop;
  const n = flare >= 3 ? 7 : flare >= 2 ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = lerp(-0.86, 0.86, (i + 0.5) / n) + (hash(i, 71) - 0.5) * 0.1;
    const start = lerp(from, o.hem, 0.08 + hash(i, 72) * 0.36);
    const w = (flare >= 2 ? 0.12 : 0.06) + hash(i, 73) * 0.05;
    const line = smooth([F(a * 0.86, start), F(a - w * 0.1, lerp(start, o.hem, 0.6)), F(a - w * 0.4, o.hem + 6)], false);
    const deep = F(a + w, o.hem + 6)[0] - F(a - w * 0.4, o.hem + 6)[0];
    // a fold that opens towards the hem: crisp down one side, fading out down the other, with soft light on the round of the next
    g.crease(body, mat, line, [0.5, deep * 0.6, deep * 1.05, deep * 1.3], 96, { lean: -1, lift: 18, from: 0.45, to: 0.02 });
    g.crease(body, mat, line, [0.4, 0.8, 1], 44, { from: 0.5, to: 0.02 });
    if (i < n / 2) g.crease(body, mat, [F(a + w * 1.7, lerp(start, o.hem, 0.45)), F(a + w * 1.9, lerp(start, o.hem, 0.75)), F(a + w * 2.1, o.hem - 1)], [0.8, 3.4, 2.4], -58, { from: 0.5, to: 0.3 });
  }
  if (o.p.pattern === "tiers") {
    for (const t of [0.3, 0.64]) {
      const y = lerp(m.waist, o.hem, t);
      const s = smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 3 + (i % 2 ? 0.8 : 0)] as Pt; }), false);
      g.crease(body, mat, s, 4.6, 90, { lean: 1, from: 0.03, to: 0.03 });
      g.shade(g.stroke(s, 0.9).and(body), mat, DEEP);
      for (let i = 2; i < s.length - 2; i += 4) g.crease(body, mat, [s[i], [s[i][0] + (hash(i) - 0.5) * 2, s[i][1] + 7 + hash(i, 3) * 7]], [2, 0.5], 92, { from: 0.02, to: 0.8 });
    }
  }
}

function drawExtras(g: Art, R: Rig, o: Outfit, body: Mask, F: (a: number, y: number) => P) {
  const { p, mat } = o;
  const m = R.m;
  const sashOn = (y: number, h: number, to: number, knot: "bow" | "buckle" | "tails", behind = false) => {
    const s = g.mask(smooth([[...F(-1, y), 1], [...F(0, y + 1.8)], [...F(1, y), 1], [...F(1, y + h), 1], [...F(0, y + h + 2)], [...F(-1, y + h), 1]] as unknown as Pt[]));
    g.cast(s, 0, 1.8, mat);
    g.paint(s, to);
    g.turn(s, to, 6);
    const q = R.C(knot === "buckle" || behind ? 0 : -5, y + h / 2 + 1.4);
    if (R.rear && !behind) {
      // (tied or buckled in front: from behind it just goes round)
      g.crease(s, to, smooth([[...F(-0.96, y + h * 0.55)], [...F(0, y + h * 0.55 + 1.8)], [...F(0.96, y + h * 0.55)]] as unknown as Pt[], false), 1.2, 40);
    } else if (knot === "buckle") {
      g.paint(g.mask([[q[0] - 3.4, q[1] - h / 2 - 0.6], [q[0] + 3.4, q[1] - h / 2 - 0.6], [q[0] + 3.4, q[1] + h / 2 + 0.8], [q[0] - 3.4, q[1] + h / 2 + 0.8]]), M.metal);
      g.paint(g.mask([[q[0] - 1.4, q[1] - h / 2 + 1.2], [q[0] + 1.4, q[1] - h / 2 + 1.2], [q[0] + 1.4, q[1] + h / 2 - 1], [q[0] - 1.4, q[1] + h / 2 - 1]]), to, { line: false, tone: SHADE });
    } else {
      for (const s2 of [-1, 1]) {
        const t = g.mask(smooth([[q[0], q[1], 1], [q[0] + s2 * 3 - 1, q[1] + 12], [q[0] + s2 * 5.4 - 2, q[1] + (s2 < 0 ? 27 : 22), 1], [q[0] + s2 * 5.4 + 3, q[1] + (s2 < 0 ? 25 : 20), 1], [q[0] + s2 * 3 + 3, q[1] + 11]]));
        g.cast(t, 0.8, 1, mat);
        g.paint(t, to);
        g.shade(g.away(t, 1.8, 0), to, SHADE);
      }
      if (knot === "bow") for (const s2 of [-1, 1]) {
        const b = g.mask(smooth([[q[0], q[1], 1], [q[0] + s2 * 5, q[1] - 4.4], [q[0] + s2 * 8.6, q[1] - 1.6], [q[0] + s2 * 7.6, q[1] + 3.6], [q[0] + s2 * 3, q[1] + 1.8]]));
        g.paint(b, to);
        g.shade(g.away(b, 1.8, 1.6), to, SHADE);
      }
      g.paint(g.mask(oval(q[0], q[1], 2.6, 2.8)), to);
    }
    return s;
  };
  if (has(o, "belt")) sashOn(m.waist - 2, 4.6, isDress(o) ? M.accent : mat, "buckle");
  if (has(o, "sash")) sashOn(m.waist - 3, 5.4, M.accent, p.neck === "wrap" ? "tails" : "bow");
  if (has(o, "wrapSash")) {
    const s = sashOn(m.waist - 5, 9, M.accent, "tails");
    for (const d of [2.6, 5.6]) g.shade(g.stroke(smooth([[...F(-0.98, m.waist - 5 + d)], [...F(0, m.waist - 3.4 + d)], [...F(0.98, m.waist - 5 + d)]] as unknown as Pt[], false), 0.9).and(s), M.accent, DEEP);
  }
  if (R.rear && o.worn.extras?.includes("apron")) {
    // (an apron from behind: the loop round the neck, and the ties in a bow at the waist)
    const loop = g.stroke(smooth([[...R.T(-R.neckW - 6.4, m.neck - 2)], [...R.T(-R.neckW * 0.5, m.neck + 1.6)], [...R.T(R.neckW * 0.5, m.neck + 1.6)], [...R.T(R.neckW + 6.4, m.neck - 2)]] as unknown as Pt[], false), 2.6).and(body);
    g.cast(loop, 0.3, 1.2, mat);
    g.paint(loop, M.accent);
    sashOn(m.waist - 1.6, 3.2, M.accent, "bow", true);
  }
  if (has(o, "bow")) {
    const q = R.C(0, p.neck === "sailor" ? m.neck + 21 : m.neck + 17);
    for (const s of [-1, 1]) {
      g.paint(g.mask(smooth([[q[0], q[1], 1], [q[0] + s * 2, q[1] + 6], [q[0] + s * 4.4, q[1] + 11, 1], [q[0] + s * 1.6, q[1] + 10, 1]])), p.neck === "sailor" ? M.petal : M.accent);
      const b = g.mask(smooth([[q[0], q[1], 1], [q[0] + s * 4.6, q[1] - 3.8], [q[0] + s * 7.4, q[1] - 0.6], [q[0] + s * 5.6, q[1] + 3.4]]));
      g.paint(b, p.neck === "sailor" ? M.petal : M.accent);
      g.shade(g.away(b, 1.6, 1.4), p.neck === "sailor" ? M.petal : M.accent, SHADE);
    }
    g.paint(g.mask(oval(q[0], q[1], 1.9, 2.1)), p.neck === "sailor" ? M.petal : M.accent);
  }
  if (has(o, "ruffle") && p.sleeves !== "offShoulder") {
    // a frill gathered at the neckline, falling in waves over the chest
    const ring = (rx: number, ry: number, wave: number): Pt[] =>
      Array.from({ length: 29 }, (_, i) => {
        const a = lerp(Math.PI * 1.06, -Math.PI * 0.06, i / 28);
        const r = 1 + wave * Math.sin(i * 1.9);
        return [...around(R)(Math.cos(a) * rx * r, m.neck - 5 + Math.sin(a) * ry * r)] as unknown as Pt;
      });
    for (const [rx, ry, wave] of R.aside ? ([[R.neckW + 9, 17, 0.03]] as const) : ([[R.neckW + 21, 31, 0.035], [R.neckW + 13, 23, 0.04]] as const)) {
      const inner = ring(R.neckW + 3.5, 12.5, 0);
      const r = g.mask([...smooth(ring(rx, ry, wave), false), ...smooth(inner, false).reverse()]).and(body);
      g.cast(r, 0.4, 1.8, mat);
      g.paint(r, mat);
      ring(rx, ry, wave).forEach((q, i) => {
        if (i % 3 !== 1) return;
        const b = inner[i];
        g.crease(r, mat, [[lerp(q[0], b[0], 0.04), lerp(q[1], b[1], 0.04)], [lerp(q[0], b[0], 0.8), lerp(q[1], b[1], 0.8)]], [2.6, 0.5], 92, { from: 0.02, to: 0.8 });
      });
      g.shade(g.away(r, 3, 0).and(r.where((x) => g.dx(x) > R.T(0, m.neck)[0] + R.neckW)), mat, SHADE);
    }
  }
  if (has(o, "ruffle") && p.sleeves === "offShoulder") {
    const y = p.sleeves === "offShoulder" ? m.armpit - 8 : m.neck + 7;
    const wide2 = p.sleeves === "offShoulder" ? (R.turned > 0.2 ? 1 : 1.02) : 0.52;
    const pts: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + (1 - Math.abs(a)) * 2);
      pts.push([q[0] + (Math.abs(a) > 1 ? Math.sign(a) * 3 : 0), q[1]]);
    }
    for (let i = 10; i >= 0; i--) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + 11 + (1 - Math.abs(a)) * 3 + (i % 2 ? 2 : 0));
      pts.push([q[0] + (Math.abs(a) > 1 ? Math.sign(a) * 3 : 0), q[1]]);
    }
    // (from the side it ends on the outline, and the arm's own band carries it on)
    const r = R.turned > 0.2 ? g.mask(smooth(pts)).and(body) : g.mask(smooth(pts));
    g.cast(r, 0.6, 2, mat);
    g.paint(r, mat);
    for (let i = 1; i < 10; i++) {
      const a = lerp(-wide2, wide2, i / 10);
      const q = F(clamp(a, -1, 1), y + (1 - Math.abs(a)) * 2);
      g.crease(r, mat, [[q[0], q[1] + 1], [q[0] + a * 1.4, q[1] + 12]], i % 2 ? [0.6, 4] : [2, 0.5], 92, i % 2 ? { from: 0.7, to: 0.02 } : { from: 0.02, to: 0.8 });
    }
  }
  if (has(o, "star") && !R.aside) {
    // a printed emblem: a sun going down into the sea
    const q = F(0, m.chest + 1);
    const d = g.mask(oval(q[0], q[1], 8.4, 8.4));
    g.recolour(d.and(body), mat, M.accent);
    for (const [y, w] of [[0.6, 1], [3.4, 1.4], [6.4, 1.8]] as const) g.recolour(g.mask([[q[0] - 10, q[1] + y], [q[0] + 10, q[1] + y], [q[0] + 10, q[1] + y + w], [q[0] - 10, q[1] + y + w]]).and(d), M.accent, mat);
  }
  if (has(o, "patch") && !R.aside && !R.rear && !(R.turned > 0.5 && R.turn < 0)) {
    const q = F(-0.46, m.chest - 1);
    g.paint(g.mask([[q[0] - 3.6, q[1] - 4], [q[0] + 0.4, q[1] - 4], [q[0] + 0.4, q[1] + 1.6], [q[0] + 4, q[1] + 1.6], [q[0] + 4, q[1] + 5], [q[0] - 3.6, q[1] + 5]]).and(body), M.accent, { lineTone: DEEP });
  }
  if (has(o, "laces")) {
    // a bodice cut to sit just under the chest, in to the waist, down to a point in front; laced up the middle
    const gw = (y: number, s: number) => o.gw(Math.max(y, m.armpit), s);
    const edge = chestEdge(R, gw, 0.6);
    const low = m.waist + 7;
    const w = g.mask([...edge, ...smooth([[...R.T(gw(low, 1) + 3, low), 1], [...F(0.5, low + 1.4)], [...F(0, low + 6), 1], [...F(-0.5, low + 1.4)], [...R.T(-gw(low, -1) - 3, low), 1]] as unknown as Pt[], false)]).and(body);
    g.paint(w, M.leather);
    shadeTrunk(g, w, M.leather, R, gw, { chest: 0 });
    // (the chest over it throws a little shade on its top edge)
    g.shade(g.stroke(edge.map((q): P => [q[0], q[1] + 1.4]), 1.6).and(w), M.leather, SHADE);
    for (const s of [-1, 1]) for (const u of [0.42, 0.74]) seam(g, w, M.leather, smooth([[...F(s * u, m.under - 8)], [...F(s * u * 0.92, m.waist)], [...F(s * u, low + 6)]] as unknown as Pt[], false), false);
    const top = Math.max(edge[7][1], edge[8][1]) + 3;
    const n = 4;
    const step = (R.T(0, low)[1] - top) / n;
    const c = R.C(0, m.waist)[0];
    const tied = edge[7][0] * 0.5 + edge[8][0] * 0.5;
    for (let i = 0; i < n; i++) {
      const y = top + i * step;
      const x = lerp(tied, c, i / n);
      for (const s of [-1, 1]) g.paint(g.stroke([[x - 3 * s, y], [x + 3 * s, y + step * 0.72]], 0.9).and(w), M.jewel, { line: false });
    }
  }
  if (has(o, "bib") || has(o, "apron")) {
    const apron = has(o, "apron");
    const bm = apron ? M.accent : isDress(o) ? mat : M.bottom;
    if (isDress(o) && !apron) {
      // a shirt under a pinafore
      const shirt = body.where((_x, y) => g.dy(y) < m.waist - 2);
      g.recolour(shirt, mat, M.accent);
    }
    const woman = R.sex === "f";
    const top = m.chest - (apron ? 9 : 10);
    const low = apron ? (isDress(o) ? o.hem - 8 : m.crotch + 26) : isDress(o) ? m.hipTop + 4 : o.waistband + 2.6;
    // (nearly as wide at the top as at the bottom of the ribs, then out to the side seams at the waist; over a full chest it's cut wider still)
    const full = woman ? smoothstep((R.bust - 0.9) / 0.6) : 0;
    const [u0, u1] = apron ? [0.54, 0.64] : woman ? [0.64, lerp(0.7, 0.84, full)] : [0.56, 0.62];
    const wideAt = woman ? ([[u1, R.bustY + 2], [lerp(u1 + 0.05, 0.94, full), R.bustY + R.bustR + 2]] as const) : ([[u1, m.chest + 6], [u1 + 0.1, m.under + 4]] as const);
    // (overalls end in the waistband they're one piece with, so there they're as wide as that)
    const joined = !apron && !isDress(o);
    const waist = (s: number): Pt[] => (joined ? [[...F(s * 0.95, m.waist - 1)], [...R.F(s, o.waistband + 0.6, 1.2), 1], [...R.F(s, low, 1.3), 1]] : [[...F(s * 0.98, m.waist + 1), 1], [...(apron ? F(s * 0.9, Math.min(low, o.hem)) : F(s, low)), 1]]) as unknown as Pt[];
    const bib = g.mask(smooth([[...F(-u0, top), 1], [...F(0, top + 1.6)], [...F(u0, top), 1], ...wideAt.map(([u, y]) => [...F(u, y)]), ...waist(1), ...(apron && low > o.hem ? [[...R.T(o.gw(o.hem) * 0.86, low), 1], [...R.T(-o.gw(o.hem) * 0.86, low), 1]] : [[...F(0, low + 2)]]), ...waist(-1).reverse(), ...wideAt.map(([u, y]) => [...F(-u, y)]).reverse()] as unknown as Pt[]));
    g.cast(bib, 0.6, 1.8, apron || isDress(o) ? [mat, M.bottom, M.accent] : [mat]);
    const sw = apron ? 2.6 : 5;
    const corner = (s: number): P => { const q = F(s * u0, top); return [q[0] - s * (sw / 2 + 0.6), q[1] + 0.6]; };
    // (from the side they're drawn after the arm: `sideStrap`)
    if (!R.aside) for (const s of sidesOf(R)) {
      const st = onShoulders(g, R, o, g.stroke([corner(s), R.at(s * (R.neckW + 7), 0, m.neck - 3)], sw));
      g.cast(st, 0.4, 1, apron || isDress(o) ? [mat, M.accent] : [mat]);
      g.paint(st, bm);
      g.shade(g.away(st, 1, 0), bm, SHADE);
    }
    const legs = g.where(M.bottom);
    g.paint(bib, bm, { line: joined ? (_x, _y, px, py) => !g.inside(legs, px, py) : true });
    const upper = joined ? bib : bib.where((_x, y) => g.dy(y) < m.waist + 2);
    if (woman || joined) shadeTrunk(g, upper, bm, R, (y, s) => o.gw(Math.max(y, m.armpit), s), { chest: woman ? lerp(0.4, 0.8, full) : 0 });
    if (!joined) g.shade(g.away(woman ? bib.where((_x, y) => g.dy(y) > m.waist) : bib, 5, 0), bm, SHADE);
    if (!isDress(o) && !apron) surface(g, bib, bm, "denim");
    if (!apron) {
      // a hem along its top, and each strap's end buttoned to its corner with a metal loop
      seam(g, bib, bm, smooth([[...F(-u0, top + 3)], [...F(0, top + 4.6)], [...F(u0, top + 3)]] as unknown as Pt[], false), !isDress(o), 0.6);
      for (const s of R.aside ? [] : [-1, 1]) {
        const [x, y] = corner(s);
        const loop = g.mask([[x - 2.7, y - 2.6], [x + 2.7, y - 2.6], [x + 2.2, y + 4], [x - 2.2, y + 4]]).and(g.where(bm).or(g.where(mat)));
        g.paint(loop, M.metal, { tone: LIGHT, lineTone: DEEP });
        g.paint(g.mask([[x - 1.3, y - 1.2], [x + 1.3, y - 1.2], [x + 1, y + 2.6], [x - 1, y + 2.6]]).and(loop), bm, { line: false });
        button(g, [x, y + 1.4], 1.1, M.metal);
      }
    }
    // a pocket on the bib, flat on it
    const py = top + (apron ? 10 : 8);
    const [k0, k1] = [F(-0.3, py), F(0.3, py)];
    if (!R.aside || R.turn < 2) {
      const mid = (k0[0] + k1[0]) / 2;
      seam(g, bib, bm, [[k0[0], k0[1]], [k0[0] + 0.3, k0[1] + 9.4], [mid, k0[1] + 11.4], [k1[0] - 0.3, k1[1] + 9.4], [k1[0], k1[1]], [k0[0], k0[1]]], joined);
    }
    // (buttoned at the sides)
    if (joined) for (const s of sidesOf(R)) button(g, R.F(s * 0.9, o.waistband + 3.4, 1.2), 1.1, M.metal);
    if (!apron) { if (!joined) seam(g, bib, bm, smooth([[...F(-0.96, m.waist + 1)], [...F(0, m.waist + 3)], [...F(0.96, m.waist + 1)]] as unknown as Pt[], false), false); }
    else for (const s of [-1, 1]) fold(g, bib, bm, F(s * 0.4, m.waist + 4), R.T(s * o.gw(m.hip) * 0.5, Math.min(low - 4, m.crotch + 10)), s, 2);
  }
  if (has(o, "strap")) {
    // webbing with a clip, across the chest
    const a = R.T(-R.shoulderX * 0.62, m.neck + 1);
    const b = F(0.96, m.waist - 4);
    const s = onShoulders(g, R, o, g.stroke([[a[0] * 1.03 - b[0] * 0.03, a[1] * 1.03 - b[1] * 0.03], b], 3.2));
    g.cast(s, 0.6, 1.4, [mat, M.inner]);
    g.paint(s, M.ink, { tone: SHADE });
    const q: P = [lerp(a[0], b[0], 0.42), lerp(a[1], b[1], 0.42)];
    g.paint(g.mask(oval(q[0], q[1], 3, 2.6, 0.8)), M.metal);
  }
  if (has(o, "glow")) {
    for (const s of [-1, 1]) g.paint(g.stroke([F(s * 0.62, m.chest - 8), F(s * 0.62, m.chest + 8), F(s * 0.8, m.waist)], 0.9).and(body), M.glow, { line: false });
  }
}

/** From the side: the strap of overalls, an apron or braces, from the shoulder down the front of the chest, over the top of the sleeve. */
export function sideStrap(g: Art, R: Rig, o: Outfit) {
  const x = o.worn.extras ?? [];
  const [apron, bib, braces] = [x.includes("apron"), x.includes("bib"), x.includes("braces")];
  if (!R.aside || R.rear || !(apron || bib || braces)) return;
  const m = R.m;
  const w = Math.sign(R.turn);
  const near = (y: number, k: number) => R.T(w * R.bw(y, w) * k, y);
  const low = braces ? o.hem + 2 : m.chest - 6;
  const run = smooth([[...R.T(w * 0.6, m.neck + 0.6)], [...near(m.shoulder + 3, 0.62)], [...near(lerp(m.shoulder, m.chest, 0.6), 0.74)], [...near(m.chest - 6, 0.78)], ...(braces ? [[...near(m.under, 0.74)], [...near(m.waist, 0.7)], [...near(low, 0.66)]] : [])] as unknown as Pt[], false);
  const mat = apron || braces ? M.accent : isDress(o) ? o.mat : M.bottom;
  // (an arm that's raised is in front of it)
  const arm = R.arms.find((a) => a.side !== w);
  const up = arm && arm.joints[1][1] < m.under - 4 ? g.mask(limbShape(arm, arm.skin, 0.1, 2.1)) : null;
  const cloth = g.where(o.mat).or(g.where(M.accent)).or(g.where(M.inner)).or(g.where(M.bottom));
  const st = g.stroke(run, apron ? 2.6 : braces ? 3.4 : 4).and(cloth);
  const k = up ? st.minus(up) : st;
  g.cast(k, 0.5, 1, [o.mat, M.accent, M.inner]);
  g.paint(k, mat, { lineTone: apron || braces ? DEEP : LINE });
  if (!apron && !up) button(g, run[run.length - 1], 1.5, M.metal);
}

/** The front of a travelling cloak, over the shoulders and arms, and its collar of fur. */
export function drawCape(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  if (has(o, "cape") && R.aside) {
    // from the side: from the clasp at the throat over the shoulder, and down the back to the hem, open in front of the arm
    const w = Math.sign(R.turn);
    const low = R.seat ? m.crotch + 4 : m.knee - 9;
    const far = (y: number, k: number): Pt => [...R.T(-w * (R.bw(Math.min(y, m.hip), -w) + k), y)] as unknown as Pt;
    const k = g.mask(smooth([[...R.T(w * R.neckW * 0.7, m.neck - 5), 1], [...R.T(w * (R.neckW * 0.9 + 1), m.neck + 8), 1], [...R.T(w * 5, m.shoulder + 10)], [...R.T(w * 1, m.under)], [...R.T(-w * 1, m.hipTop)], [...R.T(w * 2, low + 3), 1], [...R.T(-w * R.bw(m.hip, -w) * 0.6, low + 5)], far(low, 13), far(m.hip, 9), far(m.waist, 9), far(m.under, 7), far(m.chest, 5), far(m.shoulder, 2), [...R.T(-w * R.neckW, m.neck - 5)]] as unknown as Pt[]));
    g.cast(k, 0.8, 2.4);
    g.paint(k, M.accent);
    g.turn(k, M.accent, 6, 2);
    for (const [u, top, b] of [[0.1, m.chest, 1.4], [0.42, m.chest + 4, 2.4], [0.78, m.shoulder + 8, 3]] as const) {
      const at = (y: number, e: number) => R.T(-w * lerp(-1, R.bw(Math.min(y, m.hip), -w) + e, u), y);
      fold(g, k, M.accent, at(low + 2, 13), at(top, 4), w * b, 3.2, SHADE, false);
    }
    fold(g, k, M.accent, R.T(w * R.neckW * 0.6, m.neck + 6), R.T(-w * R.bw(m.chest, -w) * 0.7, m.chest + 4), w * 4, 2.4);
    button(g, R.T(w * R.neckW * 0.86, m.neck + 7), 2.4, M.metal);
  } else if (has(o, "cape")) {
    for (const s of [-1, 1]) {
      const k = g.mask(smooth([[...R.T(s * R.neckW, m.neck - 5), 1], [...R.T(s * R.shoulderX * 0.7, m.neck + 0.4)], [...R.T(s * (R.shoulderX + 9), m.shoulder - 2)], [...R.T(s * (R.shoulderX + 13), m.under)], [...R.T(s * (R.shoulderX + 5), m.under + 14), 1], [...R.T(s * R.shoulderX * 0.62, m.under + 4)], [...R.C(s * 3, m.neck + 13), 1]] as unknown as Pt[]));
      g.cast(k, 0.8, 2.4);
      g.paint(k, M.accent);
      g.turn(k, M.accent, 4, 3);
      fold(g, k, M.accent, R.C(s * 5, m.neck + 12), R.T(s * R.shoulderX, m.under), s * 3, 2.4);
      fold(g, k, M.accent, R.T(s * (R.neckW + 4), m.neck + 4), R.T(s * (R.shoulderX + 7), m.chest), s * 4, 2.2);
    }
    button(g, R.C(0, m.neck + 12), 2.4, M.metal);
  }
  if (has(o, "shawl")) {
    // one long cloth over a shoulder, across the chest to the other hip
    const s = R.turn > 0 ? -1 : 1;
    const w = R.shoulderX;
    const at = (u: number, y: number, k?: 1): Pt => [...R.T(s * u, y), k] as unknown as Pt;
    const k = g.mask(smooth([at(R.neckW * 0.9, m.neck - 5, 1), at(w * 0.72, m.neck + 1.4), at(w + 8, m.shoulder), at(w + 13, m.chest), at(w + 11, m.waist - 2), at(w * 0.66, m.hipTop, 1), at(-R.bw(m.hipTop) - 4.4, m.hipTop + 3, 1), at(-R.bw(m.waist) - 4, m.waist - 6, 1), at(-w * 0.2, m.chest + 1), at(R.neckW * 0.1, m.neck + 11)]));
    g.cast(k, 0.6, 2.6);
    g.paint(k, M.accent);
    g.shade(g.side(k, () => 5), M.accent, SHADE);
    // folds that fan out from the shoulder
    for (const [u, y, b, v, z] of [[w * 1.02, m.waist - 6, 4, w * 0.98, m.shoulder + 3], [w * 0.5, m.hipTop, 5, w * 0.84, m.chest - 4], [-w * 0.1, m.hipTop + 1, 6, w * 0.5, m.chest - 8], [-w * 0.6, m.waist + 4, 6, w * 0.22, m.chest - 6]] as const) fold(g, k, M.accent, R.T(s * u, y), R.T(s * v, z), s * b, 2.8, SHADE, false);
    // a woven border along the edge
    for (const [d, tone] of [[3.4, LIGHT], [5.4, DEEP]] as const) g.shade(g.stroke(smooth([at(-R.bw(m.waist) - 4, m.waist - 6 + d), at(-w * 0.2, m.chest + 1 + d), at(R.neckW * 0.1 + d * 0.8, m.neck + 11 + d * 0.4)], false), 0.9).and(k), M.accent, tone);
  }
  if (has(o, "furCollar")) {
    // a thick roll of fur round the neck, fuller at the shoulders
    const ring = (rx: number, ry: number, y: number, from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(from, to, i / n); return [...R.T(Math.cos(a) * rx, y + Math.sin(a) * ry)] as unknown as Pt; });
    const f = g.mask(smooth([...ring(R.neckW + 12, 14, m.neck - 3, Math.PI * 1.1, -Math.PI * 0.1, 12), ...ring(R.neckW + 1, 8, m.neck - 7, 0, Math.PI, 8)]));
    fur(g, f, R.T(0, m.neck - 10), M.fur, 4.6, { seed: 7, cast: 2.6 });
  }
}

// --- sleeves ---------------------------------------------------------------------------------------------

/** How a sleeve is cut: its widths along the arm and where it ends. */
function sleeveCut(o: Outfit, arm: Arm) {
  const { p } = o;
  const kind = p.sleeves as Exclude<TopP["sleeves"], "none" | "straps">;
  const end = { cap: 0.2, short: 0.54, flutter: 0.4, elbow: 0.98, threequarter: 1.44, bell: 1.86, balloon: 1.95, long: has(o, "thumbholes") ? 2.03 : 1.95, puff: 0.6, rolled: 0.93, offShoulder: 0.5 }[kind];
  const e = o.room;
  const gilet = has(o, "gilet");
  const cuffed = !gilet && (has(o, "cuffs") || p.neck === "hood" || o.fabric === "nylon");
  const ribbed = kind === "balloon" || cuffed && p.neck !== "collar" && p.neck !== "polo";
  const loose = (t: number): number => {
    if (kind === "puff") return e + 0.4 + 4.4 * smoothstep(t / 0.3) * (1 - 0.7 * smoothstep((t - 0.4) / 0.16));
    if (kind === "flutter") return e + 0.4 + 3.8 * clamp(t / 0.4, 0, 1.1) ** 1.5;
    // (close at the shoulder, fuller and fuller down the arm, and gathered into its cuff)
    if (kind === "balloon") return e + 7.4 * smoothstep((t - 0.2) / 1.25) * (1 - 0.72 * smoothstep((t - 1.5) / 0.38) ** 1.4);
    if (kind === "bell") return e * lerp(1, 0.7, clamp(t, 0, 1)) + 10 * clamp((t - 0.9) / 0.96, 0, 1.1) ** 1.6;
    if (kind === "threequarter") return lerp(e, e * 0.8, clamp(t - 0.6, 0, 1)) + 0.5;
    if (kind === "short" || kind === "cap" || kind === "offShoulder") return e + clamp(t / 0.54, 0, 1) * 1.1;
    if (kind === "elbow") return e + clamp(t, 0, 1) * (p.pattern === "raglan" ? 0.8 : 2.4);
    if (kind === "rolled") return e + 0.6;
    // long: narrower down the forearm, fuller just above a ribbed cuff
    return lerp(e, e * 0.66, clamp(t - 0.6, 0, 1)) + (ribbed ? 1.8 * Math.exp(-(((t - 1.68) / 0.16) ** 2)) : 0);
  };
  // (sewn in under the arm, it's as close as the arm there on the inside, and gets its width from there down)
  const prof: Profile = easeBy(arm.skin, loose).map(([t, a, b]) => [t, a, lerp(wide(arm.skin, t, 2), b, smoothstep((t - 0.26) / 0.42))] as const);
  const flat = (kind === "long" || kind === "balloon") && ribbed ? 1.86 : end;
  return { kind, end, e, ribbed, prof, flat };
}

/** A sleeve's outline: the limb below, and the shoulder up to the seam it shares with the body. */
function sleeveMask(g: Art, R: Rig, o: Outfit, arm: Arm): Mask {
  const { kind, prof, flat, e } = sleeveCut(o, arm);
  const limb = g.mask(limbShape(arm, prof, kind === "offShoulder" ? 0.14 : kind === "puff" || kind === "flutter" ? 0 : 0.2, flat, { hem: kind === "long" || kind === "balloon" ? 0.8 : kind === "bell" ? 3 : kind === "flutter" ? 1.8 : 1.6 }));
  if (kind === "offShoulder") return limb;
  const m = armRegion(g, R, arm, limb, o.lift, e, kind === "puff" || kind === "flutter");
  return kind === "cap" ? m.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) < end0) : m;
}
const end0 = 0.3;

/** Where an arm behind a turned body goes out of sight, when only slivers of it would show past the body and the legs below that. */
export function outOfSight(g: Art, R: Rig, o: Outfit, arm: Arm): number | null {
  let all = g.mask(limbShape(arm, arm.skin, 0.2, 2.3));
  if (!armless(o)) all = all.or(g.mask(limbShape(arm, sleeveCut(o, arm).prof, 0.2, Math.min(sleeveCut(o, arm).end, 1.9))));
  let cover = bodyMask(g, R, o);
  for (const leg of R.legs) cover = cover.or(g.mask(limbShape(leg, easeBy(leg.skin, () => 2), 0, 1.2)));
  const past = all.minus(cover);
  let out = past;
  for (let i = Math.max(1, Math.round(1.7 * g.S)); i > 0; i--) out = out.minus(g.rim(out));
  const size = (m: Mask) => { let n = 0; m.each(() => n++); return n; };
  if (size(out) > size(all) * 0.04) return null;
  // (from the first height where it's no more than a line past her chest or his ribs)
  const rows = new Map<number, number>();
  past.each((_x, y) => rows.set(y, (rows.get(y) ?? 0) + 1));
  const [from, to] = R.sex === "f" ? [R.m.armpit, R.bustY + 2] : [R.m.armpit + 2, R.m.under + 6];
  for (let y = 0; y < g.h; y++) if (g.dy(y) >= from && (rows.get(y) ?? 0) <= 1.1 * g.S) return g.dy(y);
  return to;
}

export function sleeve(g: Art, R: Rig, o: Outfit, arm: Arm) {
  const { p } = o;
  if (p.sleeves === "none" || p.sleeves === "straps") {
    if (has(o, "bracers")) bracer(g, arm);
    return;
  }
  const inner = has(o, "vest");
  const mat = o.sleeveMat;
  const { kind, end, ribbed, prof, flat } = sleeveCut(o, arm);
  const body = g.once("top", () => bodyMask(g, R, o));
  let m = g.seal(sleeveMask(g, R, o, arm), body);
  // (a forearm folded back up is in front of its own short sleeve)
  const fore = foldsBack(arm) ? (end < 0.98 ? foreOf(g, R, arm, 1.1) : foreOf(g, R, arm, flat, arm.skin)) : null;
  if (fore) m = m.minus(fore);
  const whole = m.or(body);
  const line = armLine(g, R, arm, whole);
  // the shadow of the sleeve on the arm, and of the arm on the body
  g.cast(m, 0.2, ["long", "balloon"].includes(kind) ? 1 : 2.4, M.skin);
  // (a woman's upper arm is behind her chest, so there only the forearm throws one)
  if (arm.front) g.cast(m.where((x, y) => limbT(arm, g.dx(x), g.dy(y)) > (R.sex === "f" ? 0.95 : 0.42)), 1.8, 1.4, [M.top, M.accent, M.inner, M.bottom]);
  // (the arm that lies on it has its own line)
  g.paint(m, mat, { line: kind === "offShoulder" ? true : fore ? (x, y, px, py) => !fore.has(px, py) && line(x, y, px, py) : line });
  const w = (t: number, k: 1 | 2) => wide(prof, t, k);
  const at = (t: number, a: number) => on(arm, t, a >= 0 ? a * w(t, 1) : a * w(t, 2));
  const long = ["long", "bell", "balloon", "threequarter"].includes(kind);
  const quilted = p.pattern === "quilted" && !has(o, "gilet");
  // folds: gathered inside the elbow, dragged from it both ways, and pushed up over the cuff
  const bends = Math.abs(Math.atan2(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]) - Math.atan2(arm.joints[2][0] - arm.joints[1][0], arm.joints[2][1] - arm.joints[1][1])) > 0.5;
  const folds: Fold[] = [];
  const creases: (() => void)[] = [];
  if (!quilted) {
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true, crisp = false) => {
      folds.push([from, to, width * 1.65, deep * 0.66, bow]);
      if (line) creases.push(() => fold(g, m, mat, from, to, bow, width * 0.85, SHADE, crisp));
    };
    const s = arm.side;
    if (kind === "short" || kind === "offShoulder" || kind === "flutter") {
      add(at(0.46, -1.02), at(0.24, 0.4), s * 1.2, 2.1, 0.46);
      add(at(0.3, 1.02), at(0.42, 0), s * -1, 1.8, 0.34, false);
    }
    if (long || kind === "rolled" || kind === "elbow") {
      add(at(0.88, -1.02), at(0.64, 0.6), s * 1.5, bends ? 2.8 : 2.1, bends ? 0.55 : 0.42, true, bends);
      add(at(0.62, -1.02), at(0.42, 0.3), s * 1.2, 2, 0.34, false);
      add(at(0.8, 1.02), at(0.98, -0.1), s * -1.2, 1.9, 0.34, false);
    }
    // (a wide sleeve falls in long folds that open at its end)
    if (kind === "bell") for (const a of [-0.5, 0.06, 0.56]) add(at(end - 0.01, a), at(1.02 + Math.abs(a) * 0.3, a * 0.6), s * 1.4, 2.6, 0.5, true, true);
    if (kind === "flutter") for (const a of [-0.6, -0.1, 0.42]) add(at(end - 0.01, a), at(0.06, a * 0.5), s * 0.8, 2.2, 0.5, true, true);
    if (long && kind !== "bell") {
      add(at(1.1, -1.02), at(1.28, 0.6), s * -1.4, bends ? 2.5 : 1.9, bends ? 0.5 : 0.4);
      add(at(1.36, 1.02), at(1.48, -0.4), s * 1, 1.8, 0.36, false);
      add(at(1.62, 1.02), at(1.72, -0.4), s, 1.7, 0.44, !ribbed);
      add(at(1.7, -1.02), at(1.78, 0.4), s * -0.8, 1.5, 0.36, false);
    }
  }
  shadeArm(g, m, mat, arm, prof, { join: kind !== "offShoulder", folds });

  // the seam round the shoulder
  // (the far one, turned away, is out of sight behind the chest)
  if (R.aside) {
    // (from the side it's the whole round of the armhole)
    if (arm.front && kind !== "offShoulder" && p.pattern !== "raglan") {
      // (of an arm that's lifted towards us or away, only the part under it)
      const [a, b] = arm.joints;
      const hangs = clamp((b[1] - a[1]) / (30 * R.limbK), 0, 1);
      const seam = g.rim(m).where((x, y) => limbT(arm, g.dx(x), g.dy(y)) < 0.4);
      g.shade(hangs > 0.7 ? seam : seam.where((_x, y) => g.dy(y) > a[1] + 2), mat, DEEP);
      if (hangs <= 0.7) g.shade(seam.where((_x, y) => g.dy(y) <= a[1] + 2), mat, SHADE);
    }
  } else if (arm.front && kind !== "offShoulder" && p.pattern !== "raglan" && !(arm.side * R.turn > 0 && R.turned > 0.4)) {
    g.shade(g.stroke(armSeam(R, arm), R.sex === "f" ? 0.7 : [0.6, 0.8, 1]), [M.top, M.accent, M.inner], DEEP);
  }
  // (a raglan sleeve's own seam ends at it: the rest of the way down, only on the body's colour)
  if (p.pattern === "raglan") g.shade(g.stroke(armSeam(R, arm), 1), M.top, DEEP);
  for (const crease of creases) crease();
  if (quilted) {
    for (let i = 0; i < 9; i++) {
      const t = 0.16 + i * 0.2;
      if (t > flat - 0.05) break;
      g.shade(g.stroke(smooth([[...at(t - 0.03, 1)], [...at(t + 0.02, 0)], [...at(t - 0.03, -1)]] as unknown as Pt[], false), 3).and(m), mat, SHADE);
      g.shade(g.stroke(smooth([[...at(t, 1)], [...at(t + 0.05, 0)], [...at(t, -1)]] as unknown as Pt[], false), 1.1).and(m), mat, LINE, true);
      g.shade(g.stroke([at(t + 0.09, arm.side < 0 ? 0.6 : -0.6), at(t + 0.1, 0)], [0.4, 1.8, 0.4]).and(m), mat, LIGHT);
    }
  }
  gloss(g, m, mat, o.fabric, [
    [at(0.05, arm.side < 0 ? 0.5 : -0.3), at(0.6, arm.side < 0 ? 0.5 : -0.3), 1.6],
    [at(1.15, arm.side < 0 ? 0.4 : -0.3), at(1.55, arm.side < 0 ? 0.4 : -0.3), 1.2],
  ]);
  if (o.fabric !== "leather" && o.fabric !== "nylon" && !KNITS.includes(o.fabric) && arm.side < 0 && !quilted) g.crease(m, mat, smooth([[...at(0, 0.4)], [...at(0.16, 0.52)], [...at(0.34, 0.5)]] as unknown as Pt[], false), [0.8, 2.4, 0.8], -52, { from: 0.3, to: 0.5 });
  surface(g, m, mat, inner ? "woven" : has(o, "gilet") ? "jersey" : o.fabric);
  const len = Math.hypot(arm.joints[1][0] - arm.joints[0][0], arm.joints[1][1] - arm.joints[0][1]);
  if (p.pattern && !inner && !has(o, "gilet") && !has(o, "sleevesInner") && !CUT_PRINTS.includes(p.pattern))
    pattern(g, m, mat, p.pattern, (x, y) => {
      // (woven along the arm: a little closer together where the arm points at you, but never so close it blurs)
      const bone = limbT(arm, x, y) < 1 ? 0 : 1;
      const [q, w] = [arm.joints[bone], arm.joints[bone + 1]];
      const d = Math.hypot(w[0] - q[0], w[1] - q[1]) || 1;
      const dx = (w[0] - q[0]) / d;
      const dy = (w[1] - q[1]) / d;
      const down = (x - q[0]) * dx + (y - q[1]) * dy;
      const v = down * clamp(40 / d, 1, 1.5) + (bone ? Math.max(len, 40) : 0) + 2;
      return { u: (x - q[0]) * dy - (y - q[1]) * dx + 40, v, d: v + 5, t: limbT(arm, x, y) / Math.max(end, 0.9) };
    });
  if (!inner) sleeveBlocks(g, R, o, arm, m, at, end);
  if (foldsBack(arm, -0.2) && end > 0.98) foreLine(g, arm, 1.16, foreOf(g, R, arm, 1.16, prof, flat), g.mask(limbShape(arm, prof, 0, 0.9)), [mat, M.accent]);
  if (has(o, "glow")) g.paint(g.stroke([at(0.1, 0.72), at(0.9, 0.72), at(1.6, 0.72)], 0.9).and(m), M.glow, { line: false });
  if (p.pattern === "raglan" && has(o, "cuffs") === false) g.shade(g.stroke(smooth([[...at(flat - 0.05, 1)], [...at(flat - 0.03, 0)], [...at(flat - 0.05, -1)]] as unknown as Pt[], false), 0.9).and(m), mat, DEEP);

  // the end of the sleeve
  if (kind === "long" || kind === "balloon") {
    const c0 = ribbed ? 1.83 : 1.8;
    const c1 = ribbed ? 1.99 : 1.97;
    const cp: Profile = [[c0 - 0.02, wide(arm.skin, 1.85, 1) + (ribbed ? 0.9 : 1.9), wide(arm.skin, 1.85, 2) + (ribbed ? 0.9 : 1.9)], [c1, wide(arm.skin, 1.95, 1) + (ribbed ? 0.7 : 2), wide(arm.skin, 1.95, 2) + (ribbed ? 0.7 : 2)]];
    const cm = has(o, "patch") || has(o, "ringer") ? M.accent : mat;
    if (kind === "balloon") for (const a of [-0.7, -0.36, 0, 0.36, 0.7]) g.crease(m, mat, [at(1.86, a * 0.6), at(1.66, a)], [2.2, 0.5], 92, { from: 0.02, to: 0.8 });
    if (ribbed || p.neck === "collar" || has(o, "cuffs")) {
      const cuff = g.mask(limbShape(arm, cp, c0, c1, { hem: 0.7 }));
      if (ribbed && o.fabric !== "nylon" && !(kind === "balloon" && ["woven", "linen"].includes(o.fabric))) {
        const d = along(arm.joints, 1.9);
        const q = along(arm.joints, 1.8);
        const nx = d[1] - q[1];
        const ny = -(d[0] - q[0]);
        const l = Math.hypot(nx, ny) || 1;
        rib(g, cuff, cm, (x, y) => (x * nx + y * ny) / l);
      } else g.paint(cuff, cm);
      g.shade(g.away(cuff, 2.4, 0), cm, SHADE);
      if (!ribbed) button(g, on(arm, 1.88, -1.4), 0.8, M.jewel);
    } else seam(g, m, mat, smooth([[...at(1.88, 1)], [...at(1.9, 0)], [...at(1.88, -1)]] as unknown as Pt[], false), o.fabric === "denim", 0.6);
  } else if (kind === "rolled") {
    const cp: Profile = [[0.76, w(0.8, 1) + 1.2, w(0.8, 2) + 1.2], [0.96, w(0.9, 1) + 1.5, w(0.9, 2) + 1.5]];
    const cuff = g.mask(limbShape(arm, cp, 0.77, 0.96, { hem: 1.2 }));
    g.cast(cuff, 0.2, 2, M.skin);
    g.paint(cuff, mat, { tone: LIGHT });
    g.shade(g.away(cuff, 3.6, 0), mat, BASE);
    g.shade(g.stroke(smooth([[...at(0.87, 1.1)], [...at(0.89, 0)], [...at(0.87, -1.1)]] as unknown as Pt[], false), 0.8).and(cuff), mat, DEEP);
    surface(g, cuff, mat, o.fabric);
  } else if (kind === "puff") {
    const cp: Profile = [[0.52, wide(arm.skin, 0.55, 1) + 1.2, wide(arm.skin, 0.55, 2) + 1.2], [0.64, wide(arm.skin, 0.6, 1) + 1, wide(arm.skin, 0.6, 2) + 1]];
    for (let i = 0; i < 5; i++) {
      const a = -0.7 + i * 0.35;
      g.crease(m, mat, [at(0.54, a * 0.7), at(0.32, a)], [2.4, 0.5], 92, { from: 0.02, to: 0.8 });
      g.shade(g.stroke([at(-0.04, a * 0.6), at(0.12, a)], [1.2, 0.3]).and(m), mat, SHADE);
    }
    const cuff = g.mask(limbShape(arm, cp, 0.52, 0.64, { hem: 1 }));
    g.cast(cuff, 0.2, 1.8, M.skin);
    g.paint(cuff, mat);
    g.shade(g.away(cuff, 2.6, 0), mat, SHADE);
  } else if (kind === "flutter") {
    // (light cloth: just a narrow rolled edge)
    g.shade(g.stroke(smooth([[...at(end - 0.02, 1)], [...at(end + 0.005, 0.4)], [...at(end - 0.01, -0.2)], [...at(end - 0.02, -1)]] as unknown as Pt[], false), 0.7).and(m), mat, SHADE);
  } else {
    // a stitched hem, or a band in the second colour
    if (has(o, "ringer")) g.recolour(g.stroke(smooth([[...at(end - 0.04, 1.1)], [...at(end - 0.015, 0)], [...at(end - 0.04, -1.1)]] as unknown as Pt[], false), 3.4).and(m), mat, M.accent);
    seam(g, m, mat, smooth([[...at(end - 0.055, 1)], [...at(end - 0.035, 0)], [...at(end - 0.055, -1)]] as unknown as Pt[], false), false, 0.6);
    if (p.pattern === "raglan") seam(g, m, mat, [at(-0.1, -0.2), at(0.3, -0.95)], false);
  }
  if (long) sleeveTrims(g, R, o, arm, m, prof);
  if (has(o, "bracers")) bracer(g, arm);
}

/** A hand in a pocket: past the pocket's edge it goes in under the cloth (as it was before the arm, `under`), all but the thumb, and the fingers show as a soft bulge. */
export function intoPocket(g: Art, R: Rig, arm: Arm, under: ReturnType<Art["copy"]>) {
  const hand = makeHand(g, R, arm);
  if (!hand) return;
  // the edge slants down towards the outside
  const edge = 0.44;
  const past = (x: number, y: number) => {
    const [a, b] = hand.along(g.dx(x), g.dy(y));
    return a - edge + b * 0.5;
  };
  const inside = hand.shape.where((x, y) => past(x, y) > 0);
  const hidden = inside.minus(hand.thumb);
  g.restore(hidden, under);
  const cloth = [M.bottom, M.top, M.accent, M.inner];
  const thumb = hand.thumb.where((x, y) => past(x, y) > 0);
  g.shade(g.rim(g.round(hand.thumb, 1), g.lw).where((x, y) => past(x, y) > 0), M.skin, LINE, true);
  // the fingers under the cloth: a soft shade down their far side
  const bulge = g.round(hidden, 2);
  for (const mat of cloth) {
    g.soften(g.away(bulge, 2.6, 1.2), mat, 22);
    g.soften(g.away(bulge, 1.3, 0.5), mat, 18);
  }
  // the thumb's shadow, then the pocket's edge
  g.cast(thumb, 0.6, 1, cloth);
  g.shade(hidden.where((x, y) => past(x, y) < g.lw / (g.S * 26)), cloth, LINE, true);
}

/** Cloth wound round the forearm, tied at the wrist. */
export function bracer(g: Art, arm: Arm) {
  const prof = easeBy(arm.skin, () => 1);
  const m = g.mask(limbShape(arm, prof, 1.22, 1.98, { hem: 0.6 }));
  g.paint(m, M.pale);
  g.shade(g.away(m, 2.6, 0), M.pale, SHADE);
  for (let i = 0; i < 6; i++) {
    const t = 1.3 + i * 0.12;
    g.shade(g.stroke([on(arm, t, wide(prof, t, 1)), on(arm, t + 0.07, -wide(prof, t, 2))], 0.9).and(m), M.pale, DEEP);
  }
}

// --- bottoms ----------------------------------------------------------------------------------------------

type Cut = NonNullable<BottomP["cut"]>;
/** Room outside the leg at the thigh, knee, calf and hem, and where it ends. */
const CUTS: Record<Cut, { room: [number, number, number, number]; end: number; fabric: Fabric }> = {
  slim: { room: [1.3, 1.2, 0.9, 1.6], end: 1.98, fabric: "twill" },
  straight: { room: [1.8, 2.4, 2, 4.2], end: 2, fabric: "denim" },
  wide: { room: [2.6, 6, 7, 10], end: 2.02, fabric: "linen" },
  flare: { room: [0.9, 1.2, 3, 8.6], end: 2.03, fabric: "denim" },
  leggings: { room: [0.4, 0.35, 0.35, 0.4], end: 1.86, fabric: "nylon" },
  jogger: { room: [2.6, 3.2, 2.4, 2.6], end: 1.84, fabric: "fleece" },
  performance: { room: [1.9, 1.7, 1.1, 1.3], end: 1.9, fabric: "heather" },
  cargo: { room: [3, 4, 3.2, 3.4], end: 1.95, fabric: "twill" },
  suit: { room: [1.8, 2.2, 1.6, 3], end: 2.01, fabric: "wool" },
  rolled: { room: [1.6, 2, 1.6, 2.4], end: 1.74, fabric: "denim" },
  ripped: { room: [1.4, 1.4, 1, 2], end: 1.98, fabric: "denim" },
  culottes: { room: [3, 7, 10, 12], end: 1.42, fabric: "linen" },
  board: { room: [3, 5, 5, 5], end: 0.86, fabric: "nylon" },
  tech: { room: [3, 3.4, 2, 2.2], end: 1.86, fabric: "nylon" },
  track: { room: [2.4, 2.6, 2, 2.8], end: 1.96, fabric: "nylon" },
  capri: { room: [0.4, 0.35, 0.35, 0.4], end: 1.4, fabric: "nylon" },
  ski: { room: [0.9, 0.8, 0.6, 0.7], end: 1.98, fabric: "nylon" },
  flareleg: { room: [0.4, 0.5, 2.6, 7.6], end: 2.03, fabric: "nylon" },
  barrel: { room: [3, 9, 8.4, 2.4], end: 1.86, fabric: "denim" },
  harem: { room: [5, 8.4, 8, 1.4], end: 1.84, fabric: "jersey" },
  palazzo: { room: [3.4, 8, 11, 15.5], end: 2.02, fabric: "woven" },
  carpenter: { room: [2.6, 4.2, 4.2, 5.4], end: 2.01, fabric: "denim" },
  insulated: { room: [3.4, 4.2, 4, 4.4], end: 2, fabric: "nylon" },
  slouchy: { room: [3.2, 5.4, 5, 6.6], end: 2.03, fabric: "wool" },
};
/** The ones that cling, with nothing at the waist but a wide band. */
const CLOSE: readonly Cut[] = ["leggings", "capri", "flareleg", "ski"];

/** How straight each cut hangs over the leg's own shape. */
const HANG: Record<Cut, number> = { leggings: 0, slim: 0.45, performance: 0.5, ripped: 0.5, jogger: 0.7, tech: 0.7, track: 0.75, rolled: 0.75, straight: 0.8, suit: 0.85, cargo: 0.85, flare: 0.5, board: 0.7, wide: 1, culottes: 1, capri: 0, ski: 0.12, flareleg: 0.1, barrel: 1, harem: 1, palazzo: 1, carpenter: 0.85, insulated: 0.85, slouchy: 1 };

/** How far under the body the seam between the legs of trousers lies, when the legs are apart: next to nothing on what fits, a little on loose ones, low on a pair cut that way. */
const DROP: Partial<Record<Cut, number>> = { leggings: 0.4, capri: 0.4, ski: 0.6, flareleg: 0.4, slim: 1, performance: 1.4, ripped: 1.2, flare: 1.2, suit: 1.6, wide: 3.4, palazzo: 3.4, slouchy: 3.4, barrel: 3.4, culottes: 3, jogger: 2.6, insulated: 3, harem: 13 };
/** How far apart two thighs point (radians). */
const spread = (R: Rig) => {
  const [a, b] = R.legs.map(({ joints: [p, q] }) => Math.atan2(q[0] - p[0], q[1] - p[1]));
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
};
/**
 * The leg of trousers on the side that faces the other leg. Cloth is no longer there than it is anywhere: with the legs apart it's drawn
 * straight from the seam between them to the inside of the hem, and lies on the leg where that's in the way. (So nothing hangs down between them.)
 */
function tented(R: Rig, leg: Leg, prof: Profile, end: number, drop: number): Profile {
  const k = smoothstep((spread(R) - 0.2) / 0.3);
  if (k <= 0 || R.seat) return prof;
  const other = R.legs.find((l) => l !== leg)!;
  const [mine, theirs] = [along(leg.joints, 0.8), along(other.joints, 0.8)];
  const [ux, uy] = outward(leg, 0.8);
  const col = (theirs[0] - mine[0]) * ux + (theirs[1] - mine[1]) * uy > 0 ? 1 : 2;
  const way = col === 1 ? 1 : -1;
  const seam0 = R.T(0, R.m.crotch + drop);
  const hem = on(leg, end, way * wide(prof, end, col));
  const [hx, hy] = [hem[0] - seam0[0], hem[1] - seam0[1]];
  return prof.map((row): readonly [number, number, number] => {
    const t = row[0];
    if (t <= 0.02 || t >= end) return row;
    const p = along(leg.joints, t);
    const o = outward(leg, t);
    const [nx, ny] = [o[0] * way, o[1] * way];
    // (how far it is from the middle of the leg to that line)
    const det = nx * hy - ny * hx;
    const far = Math.abs(det) < 1e-6 ? Infinity : ((seam0[0] - p[0]) * hy - (seam0[1] - p[1]) * hx) / det;
    const w = row[col];
    const least = Math.min(w, wide(leg.skin, t, col) + 0.8);
    const to = lerp(w, clamp(far < 0 && Math.abs(det) > 1e-6 ? least : far, least, w), k);
    return col === 1 ? [t, to, row[2]] : [t, row[1], to];
  });
}

/** Trousers from behind: the seam down the middle, the yoke and pockets, and the soft shade where the seat meets each leg. */
function behind(g: Art, R: Rig, seat: Mask, mat: number, o: { top: number; fork: P; denim: boolean; thick: boolean; pockets: boolean }) {
  const m = R.m;
  const F = (a: number, y: number) => R.F(a, y);
  const all = g.where(mat);
  const mid = smooth([R.C(0, o.top), R.C(0, lerp(o.top, m.hip, 0.55)), R.C(0, m.hip), o.fork], false);
  if (!R.hipsAside) {
    if (o.thick) seam(g, seat, mat, mid, false, 0.7);
    g.crease(seat, mat, mid.slice(Math.floor(mid.length * 0.3)), [0.4, 1.6, 2.6], 70, { from: 0.4, to: 0.2 });
  }
  for (const s of sidesOf(R)) {
    // (the round of the seat ends in a soft curve over the top of the leg)
    const low = smooth([R.C(s * 2.4, m.crotch + 1.5), F(s * 0.42, m.crotch + 5.4), F(s * 0.74, m.crotch + 3)], false);
    if (!R.hipsAside) g.crease(all, mat, low, o.thick ? [1, 2.6, 0.6] : [1.2, 3.2, 0.8], o.thick ? 46 : 58, { from: 0.2, to: 0.5 });
    if (o.denim) seam(g, seat, mat, smooth([R.C(0, m.hipTop + 6), F(s * 0.5, m.hipTop + 3.4), F(s * (R.aside ? 0.8 : 0.97), m.hipTop + 1)], false), true, 0.7);
    if (o.pockets) {
      const a = 0.46;
      const y = Math.max(o.top + 6, lerp(m.hipTop, m.hip, 0.34));
      if (!o.denim) {
        g.shade(g.stroke([F(s * (a - 0.2), y + 2.6), F(s * (a + 0.26), y + 1.6)], 1.1).and(seat), mat, DEEP);
        continue;
      }
      const h = clamp(m.crotch - y - 2, 8, 14);
      const [l, r] = [a - 0.23, a + 0.25];
      const pts = [F(s * l, y + 0.8), F(s * r, y - 0.4), F(s * (r - 0.03), y + h - 2.4), F(s * (a + 0.01), y + h), F(s * (l + 0.03), y + h - 1.6), F(s * l, y + 0.8)];
      seam(g, seat, mat, pts, true, 0.7);
      seam(g, seat, mat, [F(s * l, y + 2.6), F(s * r, y + 1.4)], true, 0.6);
    }
  }
}

/** The four pixels next to one. */
const NEXT = [[0, 1], [0, -1], [1, 0], [-1, 0]] as const;

export function drawBottom(g: Art, R: Rig, o: Outfit, p: BottomP) {
  const m = R.m;
  const mat = M.bottom;
  const woman = R.sex === "f";
  // a dress or bibs: only what shows below matters
  if (isDress(o)) return;
  if (p.kind === "skirt") return drawSkirt(g, R, o, p);
  const cut: Cut = p.cut ?? "straight";
  const spec = CUTS[cut];
  const fabric = p.fabric ?? (p.kind === "shorts" && !p.cut ? (woman ? "denim" : "nylon") : spec.fabric);
  const shorts = p.kind === "shorts";
  const close = CLOSE.includes(cut);
  const wears = (x: NonNullable<BottomP["extras"]>[number]) => p.extras?.includes(x) ?? false;
  const end = shorts ? (p.hem ?? 0.6) : spec.end;
  const [a, b, c, d] = shorts && !close ? (woman ? [3, 5, 5, 5] : [2, 3.8, 4.2, 4.2]) : spec.room;
  const room = (t: number) => (t < 1 ? lerp(a, b, clamp(t, 0, 1)) : t < 1.4 ? lerp(b, c, (t - 1) / 0.4) : lerp(c, d, clamp((t - 1.4) / 0.6, 0, 1)));
  const denim = fabric === "denim";
  const top = o.waistband;
  const drop = DROP[cut] ?? 2;
  const legs = [...R.legs].sort((x, y) => +x.front - +y.front);
  const lines = new Map<number, HipLine>();
  const profs = new Map<number, Profile>();
  // (where a stripe down the side of each leg goes, for those whose side is seen)
  const stripes = new Map<number, (t: number, q?: number) => P>();
  // (bent or lifted, the thighs leave less of the seat to be seen under them)
  const hang = clamp(Math.min(...R.legs.map((leg) => (leg.joints[1][1] - m.crotch) / (m.knee - m.crotch))) * 1.5, 0, 1);
  const bare = g.copy();
  // the seat, between the tops of the legs
  const gap = g.where(M.skin).where((x, y) => g.dy(y) > top + 2 && g.dy(y) < m.crotch + 9 - 16 * (1 - standing(R)) && Math.abs(g.dx(x) - R.T(0, m.crotch)[0]) < R.bw(m.hip) * 0.6);
  gap.each((_x, _y, i) => {
    g.mat[i] = mat;
    g.tone[i] = hang < 0.6 ? SHADE : DEEP;
  });
  // (no more of the bare legs under the cloth: a lifted thigh would show slivers of it at the edge)
  if (!R.seat || R.hipsAside) {
    const low = R.legs.reduce((v, leg) => v.or(g.mask(limbShape(leg, leg.skin, end - 0.08, 2.1))), new Mask(g.w, g.h));
    const hid = R.legs.reduce((v, leg) => v.or(g.mask(limbShape(leg, leg.skin, 0.04, Math.max(0.1, end - 0.08)))), trunkCore(g, R).or(g.once("trunk", () => trunkCore(g, R).or(trunkShoulders(g, R, 0, 0)))));
    hid.minus(low).each((_x, y, i) => { if (g.mat[i] === M.skin && g.dy(y) > top + 3) g.mat[i] = 0; });
  }
  // sitting down, the cloth goes round the hips and under them: no skin between the waistband and the thighs
  if (R.seat && !R.rear && !R.hipsAside) {
    const hips = legs.reduce((v, leg) => v.or(g.mask(limbShape(leg, leg.skin, -0.14, Math.min(0.4, end)))), trunkCore(g, R));
    hips.and(g.where(M.skin)).where((_x, y) => g.dy(y) > top - 1).each((_x, _y, i) => {
      g.mat[i] = mat;
      if (g.tone[i] !== LINE) g.tone[i] = SHADE;
    });
  }
  // from the side, the hips are one round piece with the nearer leg
  const hips = R.hipsAside ? g.neat(g.mask(hipsOf(R, top, a * 0.8 + 0.2)).or(trunkCore(g, R).where((_x, y) => g.dy(y) > top - 0.5))) : null;
  let near: Mask | null = null;
  let own: Mask | null = null;
  let far: Mask | null = null;
  let outline = new Mask(g.w, g.h);
  // (turned, the cloth of the hips runs on over the further thigh: no line there, only the leg's own edge)
  const step = Math.ceil(g.lw) + 1;
  const runsOn = (m: Mask, px: number, py: number) => !!far && [[0, 1], [1, 0], [-1, 0]].some(([dx, dy]) => !m.has(px + dx * step, py + dy * step) && [1, 2].some((k) => far!.has(px + dx * k * step, py + dy * k * step)));
  // (where the seam down the outside of a leg is seen: at its edge from the front, down its middle from the side)
  const beside = R.turn > 0 ? -1 : 1;
  const out = Math.abs(R.facing(m.crotch)[0]);
  // (what runs down the side of a leg starts at the waistband, as far across the hips as it is across the top of the leg)
  const upTo = (from: P): P[] => {
    const mid = R.T(0, m.hip)[0];
    const dir = from[0] < mid ? -1 : 1;
    const u = clamp(Math.abs(from[0] - mid) / R.bw(m.hip, dir), 0, 0.94) * dir;
    return [top + 3, m.hipTop + 2].map((y) => R.T(u * (R.bw(y, dir) + 1), y));
  };
  const across = (at: (t: number) => P) => smooth([...upTo(at(0.16)), ...[0.16, 0.24, 0.32, 0.4].map(at)].map((q) => [...q]) as unknown as Pt[], false);
  // (the seam round the thigh and down the calf of close ones: from the outside of the hip, or, when that's seen, from the waistband)
  const shaped = (at: (t: number, q: number) => P) => smooth([...(R.turned > 0.5 ? upTo(at(0.16, 0.95)) : []), at(0.16, 0.95), at(0.6, 0.42), at(1, 0.3), at(1.4, 0.5), at(end, 0.62)] as unknown as Pt[], false);
  for (const [i, leg] of legs.entries()) {
    const seen = R.turned < 0.5 || leg.side === beside;
    const Q = (q: number) => (R.turned ? lerp(q, q * out - (1 - out) * (0.84 - q), R.turned) : q);
    // tights cling; trousers hang from the thigh over the knee and calf
    const prof = tented(R, leg, drape(easeBy(leg.skin, room, (t) => room(t) * (t < 0.3 ? 0.4 : 0.9)), HANG[cut]), end, drop);
    const line = hipLine(R, leg, prof, a * 0.8 + 0.2);
    lines.set(leg.side, line);
    profs.set(leg.side, prof);
    // (a shin folded away behind its knee: the cloth goes round the knee, and there's no hem to see)
    const back = !shorts && folded(leg);
    const knee = back ? g.mask(oval(leg.joints[1][0], leg.joints[1][1] - 1, (wide(prof, 1, 1) + wide(prof, 1, 2)) / 2, 11)) : null;
    let lm0 = g.neat(g.mask(limbShape(leg, prof, hips ? 0.08 : -0.1, back ? 0.98 : end, { hem: shorts || cut === "culottes" ? 2.4 : 1.4 })).where((x, y) => line.inside(g.dx(x), g.dy(y))).or(g.mask(thighTop(leg, line, m.hipTop, Math.min(0.4, end - 0.08)))));
    if (knee) lm0 = g.neat(lm0.or(knee));
    let lm = hips && i === 1 ? g.neat(lm0.or(hips)) : lm0;
    // (between the thighs one curve runs from leg to leg, wider the further they're apart, and nothing hangs under it)
    let joined: Mask | null = null;
    if (far && i === 1 && !R.seat) {
      const all: Mask = lm.or(far);
      const apart = clamp((Math.abs(R.legs[0].joints[1][0] - R.legs[1].joints[1][0]) - 22) / 34, 0, 1);
      const soft = Math.max(1, g.px(lerp(1.6, close ? 2.4 : 3.6, apart)));
      const about = all.where((_x, y) => Math.abs(g.dy(y) - m.crotch - 8) < 56);
      const low = m.crotch + drop + 9 + 3 * apart;
      let arch = g.round(about, soft).minus(all).where((_x, y) => g.dy(y) > m.crotch - 14 && g.dy(y) < low);
      // (lower down it narrows to nothing, so where wide legs meet low it still comes to a round top, not a flat one)
      for (let r = Math.floor(soft - 1), k = 0; r >= 1; r--, k++) {
        const from = low + k * 1.5;
        if (arch.where((_x, y) => g.dy(y) > from - 1.5 && g.dy(y) < from).empty) break;
        arch = arch.or(g.round(about, r).minus(all).where((_x, y) => g.dy(y) >= from && g.dy(y) < from + 1.5));
      }
      lm = lm.or(arch);
      const kept = all.or(arch);
      // (the inside of the further leg has no line of its own where the curve starts)
      if (!arch.empty) joined = arch.or(arch.shift(2, 0)).or(arch.shift(-2, 0)).or(arch.shift(0, -2)).and(kept).minus(g.rim(kept, g.lw));
      const spare = g.where(mat).minus(kept).where((_x, y) => g.dy(y) > m.crotch - 6 && g.dy(y) < m.crotch + 30);
      // (under shorts there's the bare leg again, where it joins what shows of it below the hem; otherwise nothing)
      spare.each((_x, _y, j) => { g.mat[j] = 0; });
      const leg0 = shorts ? spare.where((_x, _y, j) => bare.mat[j] === M.skin) : g.mask();
      let at = leg0.where((x, y) => NEXT.some(([u, v]) => !spare.has(x + u, y + v) && !kept.has(x + u, y + v) && g.mat[(y + v) * g.w + x + u] === M.skin));
      const shown = g.mask().or(at);
      while (!at.empty) {
        const more = new Mask(g.w, g.h);
        at.each((x, y) => NEXT.forEach(([u, v]) => leg0.has(x + u, y + v) && !shown.has(x + u, y + v) && (shown.set(x + u, y + v), more.set(x + u, y + v))));
        at = more;
      }
      g.restore(shown, bare);
    }
    if (hips && i === 1) [near, own] = [lm, lm0];
    if (shorts || cut === "culottes") g.cast(lm, 0.4, 3, M.skin);
    if (i === 1 && hips) g.cast(lm0, 1.4, 0.6, mat);
    // (one thigh's shade on the other starts as nothing where they part, and widens on the way down)
    if (i === 1 && !hips) for (const k of [1, 2, 3, 4]) {
      const from = m.crotch + 4 + k * 4;
      g.cast(lm.where((_x, y) => g.dy(y) >= from && (k === 4 || g.dy(y) < from + 4)), 0.35 * k, k === 4 ? 0.6 : 0, mat);
    }
    if (i === 0) far = lm;
    g.paint(lm, mat, { line: (x, y, px, py) => (hips ? i === 0 || !(!lm0.has(px, py) && runsOn(lm, px, py)) : y > m.crotch - 1 || i === 0 || line.near(x, y, 2)) });
    joined?.each((_x, _y, j) => { if (g.mat[j] === mat && g.tone[j] === LINE) g.tone[j] = SHADE; });
    outline = outline.or(lm);
    const w = (t: number, k: 1 | 2) => wide(prof, t, k);
    const at = (t: number, q: number) => on(leg, t, q >= 0 ? q * w(t, 1) : q * w(t, 2));
    const s = leg.side;
    if (seen) stripes.set(s, (t, q = 0.8) => at(t, Q(q)));
    const folds: Fold[] = [];
    const creases: (() => void)[] = [];
    const add = (from: P, to: P, bow: number, width: number, deep: number, line = true, crisp = false) => {
      // (a gentle swell in the light: where shade begins it runs in and out softly, not in teeth)
      folds.push([from, to, width * 1.7, deep * 0.62, bow]);
      if (line) creases.push(() => fold(g, lm, mat, from, to, bow, width * 0.8, SHADE, crisp));
    };
    const full = shorts || back || cut === "culottes" ? 0 : 1;
    const loose = HANG[cut];
    // from the crotch, across the thigh
    if (!close && !R.rear) {
      add(at(0.1, -1), at(0.24, 0.5), s * -2.4, 2.8, 0.5);
      add(at(0.17, -1), at(0.36, 0.2), s * -1.8, 2, 0.42, g.S > 0.8);
      add(at(0.36, 1.02), at(0.5, 0), s * 1.4, 2.4, 0.3 * (0.4 + loose), false);
      if (full) add(at(0.5, -1.02), at(0.62, 0.3), s * -1.4, 2.4, 0.34 * (0.4 + loose), false);
    }
    const falls = cut === "wide" || cut === "palazzo" || cut === "slouchy";
    if (full) {
      const tight = close ? 0.6 : 1;
      // behind the knee, and the cloth over the shin
      if (!falls) add(at(0.95, -1.02), at(0.86, 0.6), s * 1.6, 2.6 * tight, 0.5 * tight);
      // (wide ones fall straight past the knee)
      if (!close && !falls) {
        add(at(1.0, -1.02), at(1.06, 0.2), s * -1.2, 2.1, 0.44);
        add(at(0.8, 1.02), at(0.9, -0.1), s * -1, 2, 0.36, false);
        add(at(1.06, 1.02), at(1.15, -0.4), s * 1.4, 2.3, 0.48);
        if (cut !== "suit") add(at(1.3, -1.02), at(1.42, 0.4), s * -1.4, 2.4, 0.32 * (0.5 + loose), false);
      }
      if (!close && !falls && !["suit", "flare"].includes(cut)) {
        // stacked at the ankle
        add(at(end - 0.32, -1.02), at(end - 0.25, 0.5), s * -1.2, 2, 0.4, false);
        add(at(end - 0.19, 1.02), at(end - 0.12, -0.6), s * 1.6, 2.2, 0.5);
        if (cut !== "slim" && cut !== "performance") add(at(end - 0.09, -1.02), at(end - 0.06, 0.4), s * -1.4, 1.8, 0.46);
      }
      if (falls || cut === "flare" || cut === "flareleg") for (const q of falls ? [-0.42, 0.06, 0.5] : [-0.3, 0.4]) add(at(end - 0.01, q), at(end - (falls ? 1.3 - Math.abs(q) * 0.5 : 0.6), q * 0.5), s, 2.8, 0.42, true, true);
      // (cut round, and gathered in at the ankle)
      if (cut === "barrel" || cut === "harem") for (const q of [-0.5, 0.5]) add(at(end - 0.02, q * 0.8), at(1.1, q), s * q * 5, 2.8, 0.5, true, true);
    } else {
      for (const q of [-0.4, 0.36]) add(at(end + 0.02, q), at(end * 0.42, q * 0.6), s * 0.8, 2.6, 0.44, q > 0 || s < 0);
    }
    shadeLeg(g, lm, mat, leg, prof, { knee: full, folds });
    for (const crease of creases) crease();
    if (fabric === "nylon") g.shade(g.stroke([at(0.3, s < 0 ? 0.45 : -0.2), at(0.78, s < 0 ? 0.4 : -0.2)], [0.5, 1.8, 0.4]).and(lm), mat, LIGHT);
    if (close) {
      g.shade(g.stroke([at(1.2, s < 0 ? 0.4 : -0.2), at(1.5, s < 0 ? 0.4 : -0.2)], [0.4, 1.4, 0.4]).and(lm), mat, LIGHT);
      // (too fine a seam to show on someone small or moving: there it would only be scraps of a line)
      if (seen && g.S > 1.2 && !wears("seams")) seam(g, lm, mat, smooth([at(0.1, Q(0.5)), at(0.6, Q(0.6)), at(1, Q(0.52)), at(1.4, Q(0.52)), at(1.8, Q(0.5))] as unknown as Pt[], false), false, 0.6);
    }
    surface(g, lm, mat, fabric === "nylon" ? "jersey" : fabric);
    if ((cut === "suit" || wears("crease")) && !hips) g.crease(lm, mat, [at(0.3, 0), at(1, 0), at(end - 0.02, 0)], [1, 2.2, 2.2], 84, { lean: -1, lift: 34, from: 0.1, to: 0.02 });
    if (denim) {
      if (seen) seam(g, lm, mat, [at(0.06, Q(0.84)), at(back ? 0.6 : 0.9, Q(0.84)), at(back ? 0.96 : end, Q(0.84))], true, 0.6);
      // worn paler on the thigh and knee
      const wc = at(0.56, s < 0 ? 0.22 : -0.12);
      const worn = g.mask(oval(wc[0], wc[1], 5.4, 25)).and(lm);
      worn.each((x, y, i2) => {
        if (g.mat[i2] !== mat || g.tone[i2] !== BASE) return;
        // thinning out unevenly towards its edge
        const u = ((g.dx(x) - wc[0]) / 5.4) ** 2 + ((g.dy(y) - wc[1]) / 25) ** 2;
        const grain = hash(x >> 1, y) * 0.5 + ((x + y) % 2) * 0.24;
        if (u + grain < 0.62) g.tex[i2] = 34;
        else if (u + grain < 1.05) g.tex[i2] = 20;
      });
    }
    if (p.pattern && !CUT_PRINTS.includes(p.pattern)) pattern(g, lm, mat, p.pattern, legPlace(R, leg, top, end));
    legTrims(g, lm, mat, { at, w, Q, shaped: () => shaped((t, q) => at(t, Q(q))), seen, end, s, denim, leg, wears, hips: !!hips });
    if (cut === "track" && seen) for (const q of [Q(0.62), Q(0.86)]) g.paint(g.stroke([at(0, q), at(0.5, q), at(1, q), at(end - 0.02, q)], 1.2).and(lm), M.accent, { line: false });
    // the ends
    const hemAt = (t: number) => smooth([[...at(t, 1)], [...at(t + 0.018, 0)], [...at(t, -1)]] as unknown as Pt[], false);
    if (back) {
      // (nothing below the knee)
    } else if (cut === "jogger" || cut === "tech" || cut === "performance" || cut === "harem") {
      const h = cut === "performance" ? 0.05 : 0.09;
      const cp: Profile = [[end - 0.02, wide(leg.skin, end, 1) + (cut === "performance" ? 1.1 : 1), wide(leg.skin, end, 2) + 1], [end + h, wide(leg.skin, end + h, 1) + 0.9, wide(leg.skin, end + h, 2) + 0.9]];
      const cuff = g.mask(limbShape(leg, cp, end - 0.02, end + h, { hem: 0.8 }));
      if (cut === "jogger") rib(g, cuff, mat, (x) => x);
      else g.paint(cuff, mat);
      g.shade(g.away(cuff, 2.6, 0), mat, SHADE);
      for (const q of [-0.6, -0.1, 0.4, 0.8]) g.crease(lm, mat, [at(end - 0.02, q * 0.8), at(end - 0.12, q)], [2, 0.5], 104, { from: 0.02, to: 0.8 });
    } else if (cut === "rolled" || wears("turnup")) {
      const cp: Profile = [[end - 0.1, w(end, 1) + 1.2, w(end, 2) + 1.2], [end + 0.02, w(end, 1) + 1.6, w(end, 2) + 1.6]];
      const cuff = g.mask(limbShape(leg, cp, end - 0.1, end + 0.02, { hem: 1.2 }));
      g.cast(cuff, 0, 2, M.skin);
      g.paint(cuff, mat, { tone: LIGHT });
      g.shade(g.away(cuff, 3.4, 0), mat, BASE);
      surface(g, cuff, mat, fabric);
    } else if (!close && !wears("rawhem")) seam(g, lm, mat, hemAt(end - 0.03), denim, 0.6);
    if ((cut === "cargo" || cut === "tech") && seen) {
      const t = shorts ? 0.5 : 0.62;
      const q = at(t, Q(0.52 + 0.3 * R.turned));
      const kw = 9.6;
      const box = g.mask([[q[0] - kw / 2, q[1] - 6], [q[0] + kw / 2, q[1] - 6], [q[0] + kw / 2, q[1] + 7], [q[0] - kw / 2, q[1] + 7]]).and(lm);
      g.cast(box, 0.6, 1.2, mat);
      g.paint(box, mat, { lineTone: DEEP });
      g.shade(g.away(box, 2.4, 0), mat, SHADE);
      const fl = g.mask([[q[0] - kw / 2 - 0.4, q[1] - 7], [q[0] + kw / 2 + 0.4, q[1] - 7], [q[0] + kw / 2 + 0.4, q[1] - 2.6], [q[0] - kw / 2 - 0.4, q[1] - 2.6]]).and(lm);
      g.paint(fl, mat, { lineTone: LINE });
      button(g, [q[0], q[1] - 4.4], 0.8, M.metal);
    }
    if (cut === "tech") {
      for (const [t, glow] of [[0.86, false], [1.16, true]] as const) {
        const st = g.stroke([at(t, 1), at(t + 0.01, 0), at(t, -1)], 2.2).and(lm);
        g.paint(st, glow ? M.glow : M.ink, { line: false, tone: glow ? BASE : SHADE });
      }
    }
    if (cut === "ripped") {
      for (const [t, h] of [[0.98, 4], [0.5, 2.6]] as const) {
        if (t < 0.6 && s > 0) continue;
        const q = at(t, 0.05);
        const hole = g.mask(smooth([[q[0] - 6, q[1], 1], [q[0] - 2, q[1] - h * 0.7], [q[0] + 3, q[1] - h * 0.5], [q[0] + 6, q[1] + 0.4, 1], [q[0] + 2, q[1] + h * 0.7], [q[0] - 3, q[1] + h * 0.6]])).and(lm);
        g.paint(hole, M.skin, { lineTone: DEEP });
        g.shade(hole.where((_x, y) => g.dy(y) < q[1] - h * 0.2), M.skin, SHADE);
        for (const y of [-1.4, 0.2, 1.8]) g.paint(g.stroke([[q[0] - 5.4, q[1] + y], [q[0] + 5.4, q[1] + y + 0.6]], 0.6).and(hole), mat, { line: false, tone: SHINE });
      }
    }
  }
  // the seat: from the waistband to the crotch, over both legs
  const ease = a + 0.2;
  const side = (s: number): Pt[] => {
    const l = lines.get(s)!;
    return [[...R.T(s * (R.bw(top) + 0.9), top), 1], ...l.pts.filter((q) => q[1] > top + 5 && q[1] < m.hip + 3).map((q) => [q[0], q[1]] as Pt)] as unknown as Pt[];
  };
  const mid0 = R.T(0, m.crotch + 2 - (1 - hang) * 7);
  // (turned, it ends where the nearer leg's inside edge is seen, not in the middle)
  const nearest = legs[1];
  const inner = Array.from({ length: 26 }, (_, i) => { const t = -0.05 + i * 0.02; return on(nearest, t, -wide(profs.get(nearest.side)!, t, 2)); }).reduce((q, v) => (Math.abs(v[1] - mid0[1] - 1) < Math.abs(q[1] - mid0[1] - 1) ? v : q));
  // (nor where the nearer leg reaches over the further one)
  const over = smoothstep(((mid0[0] - inner[0]) * nearest.side - 1.5) / 5);
  const fork: P = [lerp(mid0[0], inner[0], Math.max(clamp(R.turned * 2, 0, 1), over)), mid0[1]];
  // (the line between the two sides of the seat: from the front of the waistband down to it)
  const split = byRow((y: number) => lerp(lerp(R.T(0, y)[0], R.C(0, y)[0], R.turned), fork[0], smoothstep((y - m.hipTop) / (fork[1] - m.hipTop))));
  // (where slim legs stand apart, it curves down into the inside of each, so the gap between them is an arch)
  const room0 = Math.min(...R.legs.map((leg) => Math.abs(on(leg, 0.16, -wide(leg.skin, 0.16, 2))[0] - fork[0]))) - 1;
  const arch = clamp(room0, 0, 9) * (1 - R.turned) * smoothstep((hang - 0.5) / 0.3);
  const under = (s: number): Pt[] => (arch > 1.2 ? [[fork[0] + s * (arch + 3.4), fork[1] + 5.5], [fork[0] + s * (arch + 0.4), fork[1] + 4.6], [fork[0] + s * arch * 0.6, fork[1] + 1.2]] : [[fork[0] + s * 7, fork[1] - 1]]);
  const whole0 = hips ?? g.mask([...smooth(side(-1), false), ...smooth([[...(side(-1).at(-1) as Pt)].slice(0, 2) as unknown as Pt, ...under(-1), [fork[0], fork[1], arch > 1.2 ? 0 : 1], ...under(1).reverse(), [...(side(1).at(-1) as Pt)].slice(0, 2) as unknown as Pt], false), ...smooth(side(1), false).reverse()]);
  // (where the thighs are far apart nothing of it hangs between them: one round curve goes from the one to the other)
  let webbed: Mask | null = null;
  const seat = hips || R.seat ? whole0 : (() => {
    const cut = whole0.where((x, y) => g.dy(y) <= fork[1] - 1 || outline.has(x, y));
    if (whole0.minus(cut).empty) return whole0;
    const both = outline.or(cut).where((x, y) => Math.abs(g.dy(y) - fork[1]) < 40 && Math.abs(g.dx(x) - fork[0]) < 46);
    webbed = g.round(both, Math.max(1, g.px(7))).minus(both).where((x, y) => Math.abs(g.dy(y) - fork[1] - 3) < 16 && Math.abs(g.dx(x) - fork[0]) < arch + 18);
    return cut.or(webbed);
  })();
  const sides = near ? (_x: number, _y: number, px: number, py: number) => !g.inside(near!, px, py) && (own!.has(px, py) || !runsOn(near!, px, py)) : (x: number, y: number) => y < m.hip + 6 && (y < top + 2 || [...lines.values()].some((l) => l.near(x, y, 2.2)));
  g.paint(seat, mat, { line: sides });
  // (its shade turns into the thighs' on the way down, so they read as one form)
  // (stripes down the sides run on up to the waistband)
  const stripe = wears("sidestripe") || wears("snaps");
  // (a lifted thigh starts higher up, so the hips' own shade ends sooner on that side)
  const lifted = (leg: Leg) => { const [p0, p1] = leg.joints; return R.seat ? 0 : smoothstep((0.86 - (p1[1] - p0[1]) / (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1)) / 0.4); };
  const thighs = R.legs.map((leg) => ({ side: leg.side, up: lifted(leg) * 13, v: legLight(leg, profs.get(leg.side)!, shorts || cut === "culottes" ? 0 : 1) }));
  // (turned, with the further leg out past the nearer one, all that's seen from behind their middle is the nearer one's)
  const kneeX = (s: number) => R.legs.find((leg) => leg.side === s)!.joints[1][0];
  const crossed = R.turned > 0.3 && kneeX(-1) > kneeX(1) - 2;
  const thighAt = (x: number, y: number) => thighs.find((l) => l.side === (crossed ? nearest.side : x < split(y) ? -1 : 1)) ?? thighs[0];
  shadeTrunk(g, seat, mat, R, (y) => R.bw(y) + ease, {
    chest: 0,
    into: { sooner: (x, y) => thighAt(x, y).up, from: hips && (R.seat || crouched(R)) ? top - 2 : lerp(m.hipTop - 1, lerp(m.hipTop, m.hip, 0.4), R.turned), to: hips && (R.seat || crouched(R)) ? top + 5 : m.hip + 4, v: (x, y) => thighAt(x, y).v(x, y) },
  });
  // (where the seat lies over the edge of a leg, the one line round both of them goes on)
  if (!R.seat) {
    const whole = outline.or(seat);
    const edge = g.rim(whole, g.lw);
    const [reach, deep] = [Math.round(g.lw) + 4, Math.round(g.lw) + 6];
    // (and bits of the old one beside it go)
    whole.minus(edge).each((x, y, i) => {
      if (g.tone[i] !== LINE || g.mat[i] !== mat || g.dy(y) < top + 4 || g.dy(y) > m.crotch - 1.5) return;
      for (const d of [-1, 1]) for (let k = 1; k <= reach; k++) if (!whole.has(x + d * k, y)) {
        const j = i - d * deep;
        g.tone[i] = g.mat[j] === mat && g.tone[j] !== LINE ? g.tone[j] : BASE;
        g.tex[i] = g.mat[j] === mat ? g.tex[j] : 0;
        return;
      }
    });
    edge.each((_x, y, i) => { if (g.mat[i] === mat && g.dy(y) > top + 4 && g.dy(y) < m.crotch + 10) { g.tone[i] = LINE; g.tex[i] = 0; } });
    // (what was the edge of a thigh there is inside now)
    (webbed as Mask | null)?.each((x, y) => {
      for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) {
        const j = (y + v) * g.w + x + u;
        if (g.mat[j] === mat && g.tone[j] === LINE && !edge.has(x + u, y + v)) g.tone[j] = SHADE;
      }
    });
    // (a scrap of line between the legs that joins nothing is only where one of them started: shade)
    const seen = new Set<number>();
    whole.minus(edge).each((x, y, i) => {
      if (g.tone[i] !== LINE || g.mat[i] !== mat || seen.has(i) || Math.abs(g.dx(x) - fork[0]) > 14 || Math.abs(g.dy(y) - fork[1] - 8) > 18) return;
      const run = [i];
      let joins = false;
      seen.add(i);
      for (let k = 0; k < run.length; k++) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        const [qx, qy] = [(run[k] % g.w) + dx, Math.floor(run[k] / g.w) + dy];
        const j = qy * g.w + qx;
        if (!whole.has(qx, qy) || g.tone[j] !== LINE) continue;
        if (edge.has(qx, qy)) joins = true;
        else if (!seen.has(j)) { seen.add(j); run.push(j); }
      }
      const rows = run.map((j) => Math.floor(j / g.w));
      if (!joins && Math.max(...rows) - Math.min(...rows) < 12 * g.S) for (const j of run) g.tone[j] = SHADE;
    });
  }
  surface(g, seat, mat, fabric === "nylon" ? "jersey" : fabric);
  if (p.pattern && !CUT_PRINTS.includes(p.pattern)) {
    // (the same print as on each thigh, so it runs on down them)
    const by = R.legs.map((leg) => ({ side: leg.side, at: legPlace(R, leg, top, end) }));
    const nearer = by.find((l) => l.side === beside) ?? by[0];
    pattern(g, seat, mat, p.pattern, (x, y) => (hips ? nearer : by.find((l) => l.side === (x < split(y) ? -1 : 1)) ?? by[0]).at(x, y));
  }
  if (stripe) for (const at of stripes.values()) {
    // (as far across the hips as it is across the top of the leg, so it's one line all the way down)
    const run = across((t) => at(t));
    const edge = g.stroke(run, wears("snaps") ? 4.4 : 4).and(seat);
    g.recolour(edge, mat, M.accent);
    if (wears("sidestripe")) g.recolour(g.stroke(run, 1).and(edge), M.accent, M.jewel);
  }
  if (wears("seams") && R.turned > 0.5) for (const at of stripes.values()) {
    const line = shaped(at);
    const s = at(1, 2)[0] > at(1, 0)[0] ? 1 : -1;
    const side = R.T(s * 80, 0)[0];
    const [first, last] = [line[0], line[line.length - 1]];
    g.recolour(g.mask([...line, [side, last[1]], [side, first[1]]]).and(seat), mat, M.accent);
    g.shade(g.stroke(line, 0.7).and(seat), [mat, M.accent], DEEP);
  }
  if (cut === "track") for (const at of stripes.values()) for (const q of [0.62, 0.86]) g.paint(g.stroke(across((t) => at(t, q)), 1.2).and(seat), M.accent, { line: false });
  const Fr = (q: number, y: number) => R.F(q, y, ease);
  if (!hips) for (const s of [-1, 1]) {
    if (!close && !R.rear) fold(g, seat, mat, [fork[0] + s * 0.6, fork[1] - 1], Fr(s * 0.62, m.hip - 3), s * -1.6, 2.2, SHADE, false);
  }
  if (R.rear) behind(g, R, seat, mat, { top: top + (close ? 8 : 5), fork, denim, thick: !close, pockets: denim || cut === "suit" || cut === "slouchy" || cut === "cargo" || cut === "straight" || cut === "slim" || cut === "rolled" });
  else if (!hips) g.shade(g.stroke(Array.from({ length: 9 }, (_, i): P => { const y = lerp(top + 4, fork[1], i / 8); return [split(y), y]; }), [0.6, 0.9, 1.2]), mat, close ? SHADE : DEEP);
  // the waistband
  const bh = close ? 8 : woman && !denim ? 6 : 5;
  const bandShape = g.mask(smooth([[...R.F(-1, top - 0.6, 1.2), 1], [...R.F(0, top + 1.4, 1.2)], [...R.F(1, top - 0.6, 1.2), 1], [...R.F(1, top + bh, 1.8), 1], [...R.F(0, top + bh + 2, 1.8)], [...R.F(-1, top + bh, 1.8), 1]] as unknown as Pt[]));
  g.paint(bandShape, mat);
  g.turn(bandShape, mat, 5);
  const sporty = ["jogger", "performance", "track", "tech", "board", "harem"].includes(cut) || (shorts && !denim && !close && !["cargo", "suit"].includes(cut));
  if (sporty) {
    // elastic, gathered, with a drawcord
    for (let i = 0; i < 9; i++) {
      const q = R.F(-0.9 + i * 0.225, top + 1, 1.2);
      g.shade(g.stroke([[q[0], q[1] + 0.6], [q[0], q[1] + bh - 1]], 0.8).and(bandShape), mat, DEEP);
      g.shade(g.stroke([[q[0] + 0.4, q[1] + bh + 1], [q[0] + (hash(i) - 0.5) * 2, q[1] + bh + 5]], [1, 0.3]).and(seat), mat, SHADE);
    }
    if (!R.rear && !R.aside) for (const s of [-1, 1]) {
      const q = R.C(s * 1.4, top + 3);
      g.paint(g.stroke(smooth([[q[0], q[1]], [q[0] + s * 2, q[1] + 6], [q[0] + s * 1.4, q[1] + (s < 0 ? 13 : 10)]], false), 1.1), M.jewel, { line: false });
    }
    if (!R.rear) for (const s of sidesOf(R)) g.shade(g.stroke([Fr(s * (hips ? 0.4 : 0.66), m.hipTop + 9), Fr(s * (hips ? 0.72 : 0.93), m.hip + 5)], 1), mat, DEEP);
    // (a zip in the pocket)
    if (!R.rear && !hips && (cut === "performance" || cut === "track")) for (const s of R.turned > 0.5 ? [beside] : [1]) g.recolour(g.stroke([Fr(s * 0.68, m.hipTop + 10), Fr(s * 0.91, m.hip + 4)], 0.8).and(g.where(mat)), mat, M.metal);
  } else if (!close) {
    if (!R.rear) for (const s of sidesOf(R)) seam(g, seat, mat, smooth([[...Fr(s * (hips ? 0.36 : 0.5), top + bh + 1)], [...Fr(s * (hips ? 0.48 : 0.62), m.hipTop + 8)], [...Fr(s * (hips ? 0.78 : 0.96), m.hipTop + 11)]] as unknown as Pt[], false), denim, 0.8);
    if (denim && !R.rear && !hips) seam(g, seat, mat, smooth([[...R.C(4.4, top + bh + 1)], [...R.C(4.2, m.hipTop + 11)], [...R.C(0.6, m.hipTop + 16)]] as unknown as Pt[], false), true, 0.7);
    // (overalls have no loops, belt or button)
    const bibs = o.worn.extras?.includes("bib") ?? false;
    if (!R.rear && !R.aside && !bibs) button(g, R.C(0, top + bh / 2 + 1.2), 1.2, M.metal);
    if (!bibs) for (const q of [-0.62, 0.62]) g.shade(g.stroke([R.F(q, top, 1.2), R.F(q, top + bh, 1.6)], 1.3), mat, DEEP);
    if (!bibs && (cut === "suit" || cut === "slim") && !denim && !wears("paperbag") && !wears("sash")) {
      const belt = g.mask(smooth([[...R.F(-1, top + 0.4, 1.4), 1], [...R.F(0, top + 2.2, 1.4)], [...R.F(1, top + 0.4, 1.4), 1], [...R.F(1, top + 4.4, 1.6), 1], [...R.F(0, top + 6, 1.6)], [...R.F(-1, top + 4.4, 1.6), 1]] as unknown as Pt[]));
      g.paint(belt, M.leather);
      g.turn(belt, M.leather, 5);
      const q = R.C(0, top + 4);
      if (!R.rear && !R.aside) g.paint(g.mask([[q[0] - 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] - 2.6], [q[0] + 2.8, q[1] + 2.6], [q[0] - 2.8, q[1] + 2.6]]), M.metal);
    }
  } else seam(g, seat, mat, smooth([[...R.F(-0.98, top + bh, 0.6)], [...R.F(0, top + bh + 5, 0.6)], [...R.F(0.98, top + bh, 0.6)]] as unknown as Pt[], false), false, 0.7);
  if (!R.rear && wears("pleats")) for (const s of sidesOf(R)) for (const k of [0.3, 0.46]) {
    const run = [Fr(s * k, top + bh + 1), Fr(s * (k + 0.02), m.hip - 2), Fr(s * (k + 0.05), m.crotch + 8)];
    g.crease(g.where(mat), mat, run, [1.6, 2.6, 1], 96, { lean: s > 0 ? -1 : 1, lift: 24, from: 0.02, to: 0.7 });
  }
  if (wears("paperbag")) {
    // the cloth stands up over a tie in a ruffle
    const n = 13;
    const up = Array.from({ length: n + 1 }, (_, i): Pt => { const a = lerp(-1, 1, i / n); const q = R.F(a, top - 4.6, 2.6); return [q[0], q[1] + (1 - a * a) * 1.8 + Math.sin(i * 2.1) * 1]; });
    const low = Array.from({ length: 5 }, (_, i): Pt => { const a = lerp(1, -1, i / 4); const q = R.F(a, top + 2, 1.4); return [q[0], q[1] + (1 - a * a) * 2]; });
    const f = g.mask(smooth([...up, ...low]));
    g.paint(f, mat);
    g.turn(f, mat, 5);
    for (let i = 1; i < n; i++) g.crease(f, mat, [[up[i][0], up[i][1] + 0.6], [up[i][0], up[i][1] + 6]], [1.8, 0.8], 88, { from: 0.02, to: 0.3 });
  }
  if (wears("paperbag") || wears("sash")) {
    const b = g.mask(smooth([[...R.F(-1, top + 1.6, 1.6), 1], [...R.F(0, top + 3.6, 1.6)], [...R.F(1, top + 1.6, 1.6), 1], [...R.F(1, top + 6, 1.8), 1], [...R.F(0, top + 8, 1.8)], [...R.F(-1, top + 6, 1.8), 1]] as unknown as Pt[]));
    g.cast(b, 0, 1.6, mat);
    g.paint(b, wears("sash") ? M.accent : mat);
    g.turn(b, wears("sash") ? M.accent : mat, 5);
    if (!R.rear && !R.aside) {
      const q = R.C(-3, top + 5.6);
      for (const [dx, dy] of [[-4.6, 21], [3.4, 17]]) {
        const e = g.mask(smooth([[q[0] - 1, q[1], 1], [q[0] + dx - 1.8, q[1] + dy, 1], [q[0] + dx + 1.8, q[1] + dy - 0.8, 1], [q[0] + 1.2, q[1], 1]]));
        g.cast(e, 0.6, 1, mat);
        g.paint(e, wears("sash") ? M.accent : mat);
      }
      g.paint(g.mask(oval(q[0], q[1], 2.3, 2.6)), wears("sash") ? M.accent : mat);
    }
  }
}

/** Places on a leg of trousers, across it from its middle and down it from the hip, for its print. */
const legPlace = (R: Rig, leg: Rig["legs"][number], top: number, end: number) => {
  const [a, b, c] = leg.joints;
  const thigh = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const from = a[1] - top;
  return (x: number, y: number): Place => {
    const low = limbT(leg, x, y) >= 1;
    const [p, q] = low ? [b, c] : [a, b];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [dx, dy] = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
    const v = (x - p[0]) * dx + (y - p[1]) * dy + (low ? thigh : 0);
    return { u: (x - p[0]) * dy - (y - p[1]) * dx + 60, v: v + 60, d: v + from, t: (v + from) / (thigh * end + from) };
  };
};

/** What's sewn down the legs of trousers. */
function legTrims(g: Art, lm: Mask, mat: number, o: { at: (t: number, q: number) => P; w: (t: number, k: 1 | 2) => number; Q: (q: number) => number; shaped: () => P[]; seen: boolean; end: number; s: number; denim: boolean; leg: Rig["legs"][number]; hips: boolean; wears: (x: NonNullable<BottomP["extras"]>[number]) => boolean }) {
  const { at, Q, seen, end, s, wears } = o;
  const run = (q: number, a = 0, b = end + 0.02) => Array.from({ length: 9 }, (_, i) => at(lerp(a, b, i / 8), Q(q)));
  const over = (t: number, k = 1.05) => smooth([[...at(t, k)], [...at(t + 0.02, 0)], [...at(t, -k)]] as unknown as Pt[], false);
  if (wears("sidestripe") && seen) {
    g.recolour(g.stroke(run(0.8), 4).and(lm), mat, M.accent);
    g.recolour(g.stroke(run(0.8), 1).and(lm), M.accent, M.jewel);
  }
  if (wears("snaps") && seen) {
    g.recolour(g.stroke(run(0.78), 4.4).and(lm), mat, M.accent);
    for (let i = 1; i < 12; i++) button(g, at((end / 12) * i, Q(0.78)), 0.9, M.metal);
  }
  if (wears("seams") && seen) {
    // seams that curve round the thigh and down the calf, with a shaped panel between them
    const line = o.shaped();
    const panel = g.mask([...line, at(end, 1.2), at(1.2, 1.2), at(0.6, 1.2), at(0.1, 1.2)]).and(lm);
    g.recolour(panel, mat, M.accent);
    g.shade(g.stroke(line, 0.7).and(lm), [mat, M.accent], DEEP);
  }
  if (wears("calfmesh")) {
    const band = lm.where((x, y) => { const t = limbT(o.leg, g.dx(x), g.dy(y)); return t > 1.16 && t < 1.62; });
    g.texture(band, mat, (_x, _y, px, py) => ((px + py) % 2 ? -64 : -20));
    for (const t of [1.16, 1.62]) g.shade(g.stroke(over(t), 0.7).and(lm), mat, DEEP);
  }
  if (wears("thighpocket") && seen) g.shade(g.stroke([at(0.34, Q(0.5)), at(0.36, Q(0.96)), at(0.72, Q(0.96)), at(0.72, Q(0.5)), at(0.34, Q(0.5))], 0.8).and(lm), mat, DEEP);
  if (wears("knees")) {
    // ribbed panels over the knees
    const knee = lm.where((x, y) => { const t = limbT(o.leg, g.dx(x), g.dy(y)); return t > 0.8 && t < 1.18; });
    knee.each((_x, _y, i) => { if (g.mat[i] === mat && g.tone[i] !== LINE) g.tex[i] = clamp(g.tex[i] - 26, -120, 120); });
    for (let i = 0; i <= 7; i++) {
      const t = lerp(0.8, 1.18, i / 7);
      g.crease(lm, mat, over(t), 1.5, i % 7 ? 84 : 118, { lift: 24 });
    }
  }
  if (wears("worklegs")) {
    // a second layer over the knees, and a loop for a hammer
    const b = lm.where((x, y) => { const t = limbT(o.leg, g.dx(x), g.dy(y)); return t > 0.5 && t < 1.22; });
    b.each((_x, _y, i) => { if (g.mat[i] === mat && g.tone[i] !== LINE) g.tex[i] = clamp(g.tex[i] + 20, -120, 120); });
    for (const t of [0.5, 1.22]) seam(g, lm, mat, over(t), o.denim, 0.9);
    if (s > 0 && seen) {
      const k = g.stroke(smooth([at(0.22, Q(0.95)), at(0.42, Q(0.6)), at(0.5, Q(0.96))] as unknown as Pt[], false), 2.2).and(lm);
      g.cast(k, 0.4, 1.2, mat);
      g.paint(k, mat, { lineTone: DEEP });
    }
  }
  if (wears("ziphem") && seen) {
    g.paint(g.stroke([at(1.66, Q(0.7)), at(end + 0.02, Q(0.74))], 1.1).and(lm), M.metal, { line: false, tone: SHADE });
    const q = at(1.67, Q(0.7));
    g.paint(g.stroke([q, [q[0] + 0.4, q[1] + 3]], 1.3), M.metal, { line: false, tone: LIGHT });
  }
  if (wears("slits") && seen) g.shade(g.stroke([at(end - 0.28, 0.02), at(end + 0.05, 0.06)], [0.7, 1.8]).and(lm), mat, LINE, true);
  if (wears("rawhem")) for (let i = 0; i < 11; i++) {
    const q = at(end + 0.005, lerp(-0.94, 0.94, i / 10));
    g.paint(g.stroke([[q[0], q[1] - 1.4], [q[0] + (hash(i, 8) - 0.5) * 1.6, q[1] + 2.4 + hash(i, 6) * 1.6]], 0.8), o.denim ? M.jewel : mat, { line: false, tone: SHADE });
  }
}

function drawSkirt(g: Art, bare: Rig, o: Outfit, p: BottomP) {
  const m = bare.m;
  const mat = M.bottom;
  const top = o.waistband;
  const style = p.style ?? "aline";
  const hem = lerp(m.crotch, m.ankle, p.hem ?? 0.3);
  const legs = bare.bw(m.hip) + 2;
  const long = hem > m.knee;
  const kilt = style === "kilt";
  const wider: Partial<Record<typeof style, number>> = { pencil: 1.6, denim: 1.6, wrap: 5, slip: long ? 8 : 5, knit: 3, asym: 8, quilted: 6, buttoned: long ? 11 : 6, mermaid: 1.4, tiered: 17, tennis: 12, ruffled: 9, tulle: 21, kilt: 9 };
  const end = legs + (wider[style] ?? (long ? 14 : 11));
  // (it opens out from under its waistband, or from the hem of a top worn over it)
  const from = o.hem > top + 3 && o.hem < m.hip + 4 ? o.hem - 1 : top + 5;
  const gw = (y: number) => {
    const t = clamp((y - from) / (hem - from), 0, 1.05);
    const body = bare.bw(Math.min(y, m.hip)) + 1;
    // (close, and opening below the knee)
    if (style === "mermaid") return t > 0 ? Math.max(body, lerp(bare.bw(from) + 1, end, t ** 0.78) + 15 * clamp((t - 0.62) / 0.38, 0, 1.1) ** 1.6) : body;
    return t > 0 ? Math.max(body, lerp(bare.bw(from) + 1, end, t ** 0.78)) : body;
  };
  // sitting, it's never narrower than the legs in it: how far out they reach on each side, from the hip down to the hem
  const reach = bare.seat ? legReach(bare, top, hem, 1.4) : null;
  const gs = (y: number, s: number) => Math.max(gw(y), y < from || !reach ? 0 : Math.min(gw(y) + 90, reach(y, s)));
  // over legs that are lifted or apart, it lies on them
  const R = overLegs(bare, { gw: gs, hem, full: ({ pencil: 1.12, denim: 1.14, mermaid: 1.2, wrap: 1.3, slip: 1.35, knit: 1.4, quilted: 1.35, asym: 1.45, buttoned: 1.6, pleated: 2.2, tennis: 2, kilt: 1.8, tiered: 2, ruffled: 1.8, tulle: 2 } as Partial<Record<typeof style, number>>)[style] ?? 1.65, ease: 1.4 });
  const back = (x: number, y: number): P => (R.un ? R.un(x, y) : [x, y]);
  const F = (a: number, y: number): P => {
    const q = R.across(a, Math.min(y, m.hip), true);
    return R.T(gs(y, q) * q, y);
  };
  /** Down the middle of its front, k units aside. */
  const C = (k: number, y: number): P => {
    const v = Math.min(y, m.hip);
    const q = bare.C(k, v)[0] - bare.T(0, v)[0];
    return R.T((q / R.bw(v, q)) * gs(y, q), y);
  };
  const pleats = style === "pleated" || style === "tennis" || kilt;
  const n = style === "pleated" ? 8 : pleats ? 11 : 7;
  // (a hem that slants: lower on their left; or that's cut away in front where one side wraps over)
  const slant = (style === "asym" ? 1 : 0) * (R.rear ? -1 : 1) * clamp((hem - m.crotch) * 0.32, 7, 24);
  const low = (a: number) => hem + slant * a;
  const pts: Pt[] = [];
  // (straight down behind the waistband first)
  const rowsTo = (to: number) => [top, top + 5, ...Array.from({ length: 8 }, (_, i) => lerp(top + 5, to, (i + 1) / 8))];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const y = rowsTo(low(1))[i];
    pts.push([...R.T(gs(y, 1), y), i === 0 || i === N ? 1 : 0] as unknown as Pt);
  }
  for (let i = 1; i < n; i++) {
    const a = lerp(1, -1, i / n);
    const q = R.T(gs(hem, a) * a, low(a) + (1 - a * a) * 3.4 + (pleats ? (i % 2 ? 1.8 : -0.4) : ["aline", "tiered", "ruffled", "tulle", "mermaid"].includes(style) ? Math.sin(i * 2.3) * 1.5 : 0));
    pts.push([q[0], q[1], pleats ? 1 : 0]);
  }
  for (let i = N; i >= 0; i--) {
    const y = rowsTo(low(-1))[i];
    pts.push([...R.T(-gs(y, -1), y), i === 0 || i === N ? 1 : 0] as unknown as Pt);
  }
  const lap = lapOf(g, R, 1.8, hem);
  const body = lap ? g.neat(g.mask(smooth(pts)).or(lap)) : g.mask(smooth(pts));
  g.cast(body, 0.6, 5, [M.skin, M.shoe, M.sock]);
  g.paint(body, mat);
  g.turn(body, mat, 7);
  /** The print, laid over the shading: it goes round with the skirt. */
  const printed = () => {
    if (!p.pattern || CUT_PRINTS.includes(p.pattern)) return;
    pattern(g, body, mat, p.pattern, (px, py) => {
      const [x, y] = back(px, py);
      const mid = bare.T(0, y)[0];
      const w = gs(y, x < mid ? -1 : 1) || 1;
      const u = clamp((x - mid) / w, -1, 1);
      const wide = Math.max(gs(Math.min(y, hem), 1), 20);
      return { u: (Math.asin(u * 0.98) / 1.3) * wide * 1.1, v: y - 3.2 * (1 - u * u), d: y - top, t: (y - top) / (hem - top) };
    });
  };
  const hemSeam = (up: number, thread = false) => seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, low(a) - up); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), thread, 0.6);
  /** Pulled across the hips, as a close skirt is. */
  const pulled = () => {
    for (const s of [-1, 1]) {
      fold(g, body, mat, F(s * 1.0, m.hip - 5), F(s * 0.34, m.hip - 1), s * 1.8, 2, SHADE, false);
      fold(g, body, mat, F(s * 1.0, m.hip + 6), F(s * 0.2, m.crotch + 9), s * 1.6, 2.4, SHADE, false);
    }
    g.crease(body, mat, smooth([C(0, m.crotch + 12), C(0, lerp(m.crotch, hem, 0.6)), C(0, hem + 6)], false), [0.6, 5, 7], 58, { from: 0.4, to: 0.02 });
  };
  if (pleats) {
    for (let i = 0; i < n; i++) {
      const a = lerp(-0.96, 0.96, i / (n - 1));
      // (some pleats lie open wider than others)
      const b = a + (style === "pleated" ? 0.07 + (hash(i, 61) - 0.4) * 0.06 : 0.075);
      const line = [F(a * 0.94, top + 5), F((a * 1.94) / 2, lerp(top, hem, 0.5)), F(a, hem + 7)];
      const [t0, t1] = [F(b * 0.96, top + 5)[0] - line[0][0], F(b + 0.02, hem + 7)[0] - line[2][0]];
      // (each lies over the next: a crisp edge, and the shade under it fading out)
      g.crease(body, mat, line, [t0 * 1.1, (t0 + t1) * 0.75, t1 * 1.7], 104, { lean: -1, lift: 22, from: 0.05, to: 0.02 });
      g.crease(body, mat, line, [0.7, 0.9, 1], 56, { from: 0.05, to: 0.02 });
    }
    if (kilt) {
      printed();
      if (!R.rear) {
        // the flat front, laid over the pleats: its fringed edge and the pin
        const s = R.turn > 0 ? -1 : 1;
        const run = [F(s * 0.42, top + 5), F(s * 0.44, lerp(top, hem, 0.5)), F(s * 0.46, hem + 6)];
        g.shade(g.stroke(run, 1).and(body), [mat, M.accent], LINE, true);
        for (let i = 0; i < 14; i++) { const y = lerp(top + 8, hem, i / 13); const q = F(s * 0.45, y); g.shade(g.stroke([q, [q[0] + s * 2.4, q[1] + 0.8]], 0.7).and(body), [mat, M.accent], DEEP); }
        const q = F(s * 0.36, hem - 15);
        g.paint(g.stroke([[q[0], q[1] - 5], [q[0] - s * 0.6, q[1] + 6]], 1.4), M.metal, { line: false, tone: LIGHT });
      }
    }
    if (style === "tennis") g.recolour(g.stroke(smooth(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1, 1, i / 8); const q = F(a, hem - 4); return [q[0], q[1] + (1 - a * a) * 3.2] as Pt; }), false), 1.4).and(body), mat, M.jewel);
  } else if (style === "denim") {
    surface(g, body, mat, "denim");
    if (R.rear) {
      // (behind: a seam down the middle, a yoke and two patch pockets)
      if (!R.aside) seam(g, body, mat, [C(0, top + 5), C(0, hem + 4)], true);
      for (const s of sidesOf(R)) {
        seam(g, body, mat, smooth([C(0, m.hipTop + 7), F(s * 0.5, m.hipTop + 4.4), F(s * 0.97, m.hipTop + 2)] as unknown as Pt[], false), true);
        const [a, y, h] = [0.47, m.hipTop + 9, 13];
        const box = [F(s * (a - 0.23), y + 1), F(s * (a + 0.24), y - 0.4), F(s * (a + 0.21), y + h - 2.4), F(s * a, y + h), F(s * (a - 0.2), y + h - 1.4), F(s * (a - 0.23), y + 1)];
        seam(g, body, mat, box, true);
        seam(g, body, mat, [F(s * (a - 0.23), y + 3), F(s * (a + 0.24), y + 1.6)], true);
      }
    } else {
      g.shade(g.stroke([C(0, top + 5), C(0, hem + 4)], 1).and(body), mat, LINE, true);
      seam(g, body, mat, [C(3, top + 5), C(3, hem + 4)], true);
      for (let i = 0; i < 4; i++) button(g, C(1.4, lerp(top + 8, hem - 4, i / 3)), 1.1, M.metal);
    }
    if (!R.rear) for (const s of [-1, 1]) seam(g, body, mat, smooth([[...F(s * 0.46, top + 6)], [...F(s * 0.6, m.hipTop + 9)], [...F(s * 0.96, m.hipTop + 11)]] as unknown as Pt[], false), true);
    seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, hem - 2.6); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), true);
    for (const s of [-1, 1]) fold(g, body, mat, F(s * 0.96, m.hip), F(s * 0.3, m.hip + 5), s, 2);
  } else if (style === "wrap") {
    // one side laid over the other, held with a tie at the hip
    pulled();
    surface(g, body, mat, p.fabric ?? "woven");
    printed();
    if (!R.rear) {
      const s = R.turn > 0 ? -1 : 1;
      const run = smooth([F(s * 0.7, top + 4), F(s * 0.4, m.hip), F(s * 0.05, lerp(m.hip, hem, 0.55)), F(-s * 0.42, hem + 7)] as unknown as Pt[], false);
      g.crease(body, [mat, M.accent], run, [2, 4, 7], 92, { lean: s > 0 ? -1 : 1, from: 0.02, to: 0.02 });
      g.shade(g.stroke(run, 1).and(body), [mat, M.accent], LINE, true);
      // (the under side shows where it opens)
      for (const [a, y] of [[0.5, m.hip + 6], [0.2, m.crotch + 10]]) fold(g, body, mat, F(s * 0.66, top + 8), F(-s * a, y), s * 2.4, 2, SHADE, false);
      const q = F(s * 0.72, top + 7);
      for (const [dx, dy] of [[s * 1, 20], [s * 5.4, 15]]) {
        const e = g.mask(smooth([[q[0] - 1, q[1], 1], [q[0] + dx - 1.7, q[1] + dy, 1], [q[0] + dx + 1.7, q[1] + dy - 1, 1], [q[0] + 1.2, q[1], 1]]));
        g.cast(e, 0.6, 1, mat);
        g.paint(e, mat);
      }
      g.paint(g.mask(oval(q[0], q[1], 2.4, 2.4)), mat);
    }
    hemSeam(2.4);
  } else if (style === "slip" || style === "asym") {
    // cut on the bias: it skims the hips and swings below them, with a long soft shine
    pulled();
    printed();
    for (const [a, from, w] of [[-0.62, 0.3, 2.6], [-0.16, 0.42, 3.2], [0.3, 0.36, 3], [0.68, 0.5, 2.6]] as const) g.crease(body, mat, [F(a * 0.8, lerp(top, hem, from)), F(a, lerp(top, hem, 0.75)), F(a * 1.03, low(a) + 6)], [0.6, w, w * 1.7], 88, { lean: a < 0 ? 1 : -1, lift: 22, from: 0.4, to: 0.02 });
    if (style === "slip") for (const [a, w] of [[-0.44, 2.4], [0.06, 1.8]]) g.shade(g.stroke(smooth([F(a * 0.8, m.hipTop + 6), F(a * 0.9, lerp(m.hip, hem, 0.4)), F(a, hem - 6)] as unknown as Pt[], false), [0.3, w, 0.4]).and(body), mat, LIGHT);
    else surface(g, body, mat, p.fabric ?? "wool");
    hemSeam(1.8);
  } else if (style === "mermaid") {
    pulled();
    printed();
    const y = lerp(top, hem, 0.62);
    g.shade(g.stroke(smooth([-0.98, -0.5, 0, 0.5, 0.98].map((a): Pt => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.6]; }), false), 0.9).and(body), mat, DEEP);
    for (const [i, a] of [-0.78, -0.46, -0.12, 0.2, 0.52, 0.82].entries()) g.crease(body, mat, [F(a * 0.96, y + 2), F(a, lerp(y, hem, 0.5)), F(a * 1.04, hem + 6)], [0.5, 2.4, 5 + hash(i, 4) * 2], 98, { lean: a > 0 ? -1 : 1, lift: 20, from: 0.2, to: 0.02 });
  } else if (style === "knit") {
    // ribbed, and stretched over the hips
    pulled();
    g.texture(body, mat, (px, py) => { const [x, y] = back(px, py); const mid = bare.T(0, y)[0]; const u = clamp((x - mid) / (gs(y, x < mid ? -1 : 1) || 1), -1, 1); return ((((Math.asin(u * 0.98) * 21) % 2.6) + 2.6) % 2.6) < 0.95 ? -78 : 0; });
    for (const d of [3, 5.4]) hemSeam(d);
  } else if (style === "quilted") {
    // light padding in bands, with a zip down the front
    for (let i = 1; i < 5; i++) {
      const y = lerp(top + 3, hem, i / 5);
      const run = smooth([-1, -0.5, 0, 0.5, 1].map((a): Pt => { const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 2.8]; }), false);
      g.crease(body, mat, run, [5, 7, 7, 7.4], 100, { lean: -1, from: 0.02, to: 0.02 });
      g.shade(g.stroke(run, 0.9).and(body), mat, DEEP);
      g.crease(body, mat, run.map((q): P => [q[0], q[1] + 3]), [1.4, 4, 1.4], -70);
    }
    if (!R.rear && !R.aside) g.paint(g.stroke([C(0, top + 5), C(0, hem + 5)], 1.2).and(body), M.metal, { line: false, tone: SHADE });
  } else if (style === "buttoned") {
    // buttoned all the way down, with patch pockets
    skirtFolds(g, { ...R, m: { ...m, waist: top, hipTop: top } }, { ...o, hem, p: { ...o.p, extras: [], len: "tunic", pattern: undefined } }, body, mat, F, 1);
    surface(g, body, mat, p.fabric ?? "linen");
    printed();
    if (!R.rear) {
      for (const k of [-3, 3]) g.shade(g.stroke([C(k, top + 5), C(k, hem + 5)], 0.8).and(body), [mat, M.accent], DEEP);
      const count = Math.max(4, Math.round((hem - top) / 17));
      for (let i = 0; i < count; i++) button(g, C(0, lerp(top + 10, hem - 7, i / (count - 1))), 1.4, M.wood);
      for (const s of sidesOf(R)) {
        const c = F(s * 0.58, m.hip + 1);
        const k = g.mask(smooth([[c[0] - 6, c[1], 1], [c[0] + 6, c[1], 1], [c[0] + 6, c[1] + 11], [c[0], c[1] + 14], [c[0] - 6, c[1] + 11]])).and(body);
        g.paint(k, mat, { lineTone: DEEP });
        g.shade(g.away(k, 2, 1.6), mat, SHADE);
      }
    }
    hemSeam(2.4);
  } else if (style === "tulle") {
    // sheer layers over one another, each a little shorter
    for (const [i, t] of [0.62, 0.82].entries()) {
      const y = lerp(top, hem, t);
      const run = smooth(Array.from({ length: 13 }, (_, k): Pt => { const a = lerp(-1, 1, k / 12); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 3 + Math.sin(k * 2 + i) * 1.1]; }), false);
      g.crease(body, mat, run, 3.4, 80, { lean: 1, lift: 30, from: 0.02, to: 0.02 });
      g.shade(g.stroke(run, 0.7).and(body), mat, DEEP);
    }
    for (let i = 0; i < 15; i++) {
      const a = lerp(-0.94, 0.94, i / 14);
      g.crease(body, mat, [F(a * 0.9, top + 6), F(a, lerp(top, hem, 0.6)), F(a * 1.03, hem + 5)], [1.4, 1, 2.2], 52, { lift: 14, from: 0.02, to: 0.02 });
    }
    g.texture(body, mat, (_x, _y, px, py) => ((px + py) % 2 && (px >> 1) % 2 ? -15 : 0));
  } else if (style === "ruffled") {
    skirtFolds(g, { ...R, m: { ...m, waist: top, hipTop: top } }, { ...o, hem, p: { ...o.p, extras: [], len: "tunic", pattern: undefined } }, body, mat, F, 1);
    surface(g, body, mat, p.fabric ?? "woven");
    printed();
    // a deep frill round the hem
    const y = hem - clamp((hem - top) * 0.2, 8, 16);
    const run = smooth(Array.from({ length: 11 }, (_, k): Pt => { const a = lerp(-1, 1, k / 10); const q = F(a, y); return [q[0], q[1] + (1 - a * a) * 3 + (k % 2 ? 0.7 : 0)]; }), false);
    g.crease(body, [mat, M.accent], run, 4, 92, { lean: 1, from: 0.02, to: 0.02 });
    g.shade(g.stroke(run, 0.9).and(body), [mat, M.accent], DEEP);
    for (let i = 1; i < run.length - 1; i += 3) g.crease(body, [mat, M.accent], [run[i], [run[i][0] + (hash(i) - 0.5) * 2, hem + 5]], [0.8, 2.6], 62, { lean: i % 2 ? 1 : -1, lift: 18, from: 0.02, to: 0.02 });
  } else if (style === "pencil") {
    // cut close, with no pleats: pulled across the hips and between the thighs, darts under the waistband, and its slit
    for (const s of [-1, 1]) {
      fold(g, body, mat, F(s * 1.0, m.hip - 5), F(s * 0.34, m.hip - 1), s * 1.8, 2, SHADE, false);
      fold(g, body, mat, F(s * 1.0, m.hip + 6), F(s * 0.2, m.crotch + 9), s * 1.6, 2.4, SHADE, false);
      g.crease(body, mat, [F(s * 0.42, top + 5), F(s * 0.45, top + 13)], [1, 0.4], 70, { from: 0.02, to: 0.6 });
    }
    // over the knees, and down the hollow between them
    g.crease(body, mat, smooth([C(0, m.crotch + 12), C(0, lerp(m.crotch, hem, 0.6)), C(0, hem + 6)], false), [0.6, 5, 7], 64, { from: 0.4, to: 0.02 });
    fold(g, body, mat, F(-1.0, hem - 10), F(-0.36, hem - 7), -1.4, 2, SHADE, false);
    fold(g, body, mat, F(1.0, hem - 13), F(0.4, hem - 9), 1.4, 2, SHADE, false);
    surface(g, body, mat, p.fabric ?? "wool");
    printed();
    const slit = [F(0.52, hem - 13), F(0.55, hem + 5)];
    g.shade(g.stroke(slit, [0.7, 1]).and(body), mat, LINE, true);
    g.crease(body, mat, slit, [1, 3], 84, { lean: -1, from: 0.05, to: 0.02 });
    seam(g, body, mat, smooth(Array.from({ length: 7 }, (_, i) => { const a = lerp(-0.98, 0.98, i / 6); const q = F(a, hem - 2.4); return [q[0], q[1] + (1 - a * a) * 3] as Pt; }), false), false, 0.6);
  } else {
    const fake: Outfit = { ...o, hem, p: { ...o.p, extras: [], len: "tunic", pattern: style === "tiered" ? "tiers" : undefined } };
    const rig: Rig = { ...R, m: { ...m, waist: top, hipTop: top } };
    skirtFolds(g, rig, fake, body, mat, F, long ? 3 : 2);
    surface(g, body, mat, p.fabric ?? "jersey");
    printed();
  }
  if (pleats && !kilt) printed();
  if (!has(o, "tuck")) drawWaistband(g, R, o);
}

/** From behind, sitting: the hips in what's worn on them (the legs are on the far side). */
export function drawSeat(g: Art, R: Rig, o: Outfit, p: BottomP) {
  const m = R.m;
  const dress = isDress(o);
  const mat = dress ? o.mat : M.bottom;
  const top = dress ? m.waist : o.waistband;
  if (R.hipsAside) {
    // (in one piece with the nearer thigh)
    const under = g.where(mat);
    const seat = g.neat(g.mask(hipsOf(R, top, 1.8)).or(trunkCore(g, R).where((_x, y) => g.dy(y) > top - 0.5)));
    g.paint(seat, mat, { line: (_x, y, px, py) => !g.inside(under.or(seat), px, py) && y > top + 1 });
    const near = R.legs.find((l) => l.front) ?? R.legs[0];
    const v = legLight(near, near.skin, 1);
    shadeTrunk(g, seat, mat, R, (y) => R.bw(y) + 1.8, { chest: 0, into: { from: top - 2, to: top + 5, v } });
    return;
  }
  const w = (y: number) => R.bw(Math.min(y, m.hip)) + (p.kind === "skirt" || dress ? 3 : 1.8);
  const rows = [top, m.hipTop, m.hip, m.crotch - 1];
  const seat = g.mask(smooth([...rows.map((y) => [...R.T(w(y), y)] as unknown as Pt), ...[[0.94, 5], [0.78, 9], [0.42, 10.4], [0, 9.2], [-0.42, 10.4], [-0.78, 9], [-0.94, 5]].map(([k, d]) => [...R.T(w(m.crotch) * k, m.crotch + d)] as unknown as Pt), ...[...rows].reverse().map((y) => [...R.T(-w(y), y)] as unknown as Pt)]));
  g.paint(seat, mat);
  shadeTrunk(g, seat, mat, R, w, { chest: 0 });
  g.shade(g.away(seat, 0.4, 3), mat, SHADE);
  const line = g.stroke([R.C(0, top + 6), R.C(0, m.hip), R.C(0, m.crotch + 9)], [0.5, 0.9, 1.4]).and(seat);
  if (p.kind !== "skirt" && !dress) g.shade(line, mat, DEEP);
}

/** From behind: a cloak over the whole back. */
export function drawCloak(g: Art, R: Rig) {
  const m = R.m;
  const w = R.shoulderX;
  const low = R.seat ? m.crotch + 4 : m.knee - 10;
  const c = g.mask(smooth([[...R.T(-R.neckW, m.neck - 6)], [...R.T(-w * 0.95, m.shoulder - 6)], [...R.T(-w * 1.3, m.under)], [...R.T(-w * 1.42, m.hip)], [...R.T(-w * 1.5, low)], [...R.T(-w * 0.5, low + 6)], [...R.T(w * 0.5, low + 6)], [...R.T(w * 1.5, low)], [...R.T(w * 1.42, m.hip)], [...R.T(w * 1.3, m.under)], [...R.T(w * 0.95, m.shoulder - 6)], [...R.T(R.neckW, m.neck - 6)]] as unknown as Pt[]));
  g.paint(c, M.accent);
  g.turn(c, M.accent, 9, 2);
  for (let i = 0; i < 5; i++) fold(g, c, M.accent, R.T(w * (-1.1 + i * 0.56), low), R.T(w * (-0.7 + i * 0.36), m.chest), 2, 3, SHADE, false);
}

/** From behind: the straps of overalls, crossed. */
export function drawStraps(g: Art, R: Rig, o: Outfit) {
  const m = R.m;
  const dress = isDress(o);
  const mat = dress ? o.mat : M.bottom;
  const F = (a: number, y: number): P => {
    const q = R.across(a, y);
    // (below the waist it's as close as the trousers it joins)
    return R.T(Math.min(o.gw(y, q), dress || y < m.waist + 3 ? 999 : R.bw(y, q) + 1.6) * q, y);
  };
  const body = g.where(o.mat);
  if (dress) g.recolour(body.where((_x, y) => g.dy(y) < m.waist + 1), o.mat, M.accent);
  // the back comes up to a point where the straps cross, and goes down into the seat of the trousers or the skirt
  const top = lerp(m.under, m.waist, 0.34);
  const low = dress ? m.waist + 5 : o.waistband + 2.6;
  const side = (k: number): Pt[] => (dress ? [[...F(k, m.waist + 1), 1], [...F(k, low), 1]] : [[...F(k * 0.9, lerp(m.waist, o.waistband, 0.1))], [...R.F(k, o.waistband + 0.6, 1.2), 1], [...R.F(k, low, 1.3), 1]]) as unknown as Pt[];
  const straps = ([-1, 1] as const).map((s) => onShoulders(g, R, o, g.stroke([R.C(-s * 2.6, top + 3), R.T(s * (R.neckW + 7), m.neck - 3)], 4)));
  for (const k of straps) {
    g.cast(k, 0.5, 1.2, [o.mat, M.accent]);
    g.paint(k, mat);
  }
  const panel = g.mask(smooth([[...R.C(-6, top), 1], [...R.C(6, top), 1], [...F(0.52, lerp(top, m.waist, 0.7))], ...side(1), [...F(0, low + 2)], ...side(-1).reverse(), [...F(-0.52, lerp(top, m.waist, 0.7))]] as unknown as Pt[]));
  const under = g.where(mat);
  g.cast(panel, 0.5, 1.6, [o.mat, M.accent]);
  g.paint(panel, mat, { line: (_x, _y, px, py) => !g.inside(under, px, py) || g.dy(py) < m.waist });
  g.turn(panel, mat, 5, 1);
  if (!dress) surface(g, panel, mat, "denim");
  if (dress) seam(g, panel, mat, smooth([[...F(-0.97, m.waist + 1)], [...F(0, m.waist + 3)], [...F(0.97, m.waist + 1)]] as unknown as Pt[], false), false);
  for (const s of [-1, 1]) button(g, R.C(s * 3, top + 3.4), 1.2, M.metal);
}

/** From behind: a hood lying on the shoulders. */
export function drawHoodDown(g: Art, R: Rig, o: Outfit) {
  const n = R.neckW;
  const m = R.m;
  const h = g.mask(smooth([[...R.T(-n - 10, m.neck - 1)], [...R.T(-n - 3, m.neck - 7.4)], [...R.T(0, m.neck - 6.4)], [...R.T(n + 3, m.neck - 7.4)], [...R.T(n + 10, m.neck - 1)], [...R.T(n + 8.6, m.shoulder + 7)], [...R.T(n * 0.5, m.shoulder + 16.6)], [...R.T(-n * 0.5, m.shoulder + 16.6)], [...R.T(-n - 8.6, m.shoulder + 7)]] as unknown as Pt[]));
  g.cast(h, 0.8, 3, o.mat);
  g.paint(h, o.mat);
  g.turn(h, o.mat, 5, 3);
  // its seam down the middle, and the folds where its weight pulls from each side
  g.shade(g.stroke([R.T(0, m.neck - 5), R.T(0, m.shoulder + 15)], 0.8).and(h), o.mat, SHADE);
  for (const s of [-1, 1]) {
    fold(g, h, o.mat, R.T(s * (n + 8), m.neck + 1), R.T(s * n * 0.4, m.shoulder + 8), s * -3.4, 2.2, SHADE, false);
    fold(g, h, o.mat, R.T(s * (n + 4), m.neck - 4), R.T(s * n * 0.3, m.neck + 3), s * -2, 1.6, SHADE, false);
  }
  surface(g, h, o.mat, o.fabric);
  if (o.worn.extras?.includes("furHood")) hoodFur(g, R, [R.T(-n - 10, m.neck), R.T(-n * 0.7, m.neck - 7), R.T(n * 0.7, m.neck - 7), R.T(n + 10, m.neck)], 6.4, 4);
}

/** A skirt's waistband: over the end of a top that's tucked in. */
export function drawWaistband(g: Art, R: Rig, o: Outfit) {
  const top = o.waistband;
  const mat = M.bottom;
  const F = (a: number, y: number): P => {
    const q = R.across(a, y);
    return R.T((R.bw(y, q) + 1.2) * q, y);
  };
  const band = g.mask(smooth([[...F(-1, top - 0.8), 1], [...F(0, top + 1.2)], [...F(1, top - 0.8), 1], [...F(1, top + 4.6), 1], [...F(0, top + 6.6)], [...F(-1, top + 4.6), 1]] as unknown as Pt[]));
  // (it stands out a little: a shadow under it, and small gathers running down from it)
  const under = g.where(mat).or(band);
  g.cast(band, 0.4, 1.8, mat);
  if (g.S > 1.2)
    for (let i = 0; i < 7; i++) {
      const a = lerp(-0.84, 0.84, i / 6) + (hash(i, 31) - 0.5) * 0.16;
      const q = F(a, top + 6.2 - a * a * 1.8);
      g.crease(under, mat, [q, [q[0] + a * 1.8, q[1] + 4.4 + hash(i, 32) * 5]], [1.8, 0.5], 88, { from: 0.02, to: 0.8 });
    }
  g.paint(band, mat);
  g.turn(band, mat, 5);
  if (g.S > 1.2) {
    g.shade(g.stroke(smooth([[...F(-0.76, top + 1)], [...F(-0.52, top + 1.7)], [...F(-0.26, top + 2.2)]] as unknown as Pt[], false), [0.3, 1.1, 0.3]).and(band), mat, LIGHT);
  }
}

export { CX };
export type { Outfit } from "./fit";

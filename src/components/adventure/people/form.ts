/**
 * Light on round things: limbs are shaded as round bars and the trunk as a
 * flattened one, so shade follows the body whichever way it's bent, wide
 * where it's full and thin where it's slim. Still flat tones with hard edges,
 * with a few narrow half-tones where light turns to shade.
 */
import { BASE, LIGHT, LINE, SHADE, byRow, clamp, lerp, smooth, smoothstep, type Art, type Mask, type P } from "./canvas";
import { along, goesAcross, limbT, outward, wide, type Arm, type Leg, type Limb, type Profile, type Rig } from "./rig";

/** Towards the light: from the top left, and the front. */
const L = [-0.56, -0.4, 0.726] as const;

const bump = (v: number, at: number, r: number) => Math.exp(-(((v - at) / r) ** 2));

interface Lit {
  /** 1 facing the light … −1 facing away. */
  v: number;
  /** A place for a highlight. */
  hot?: boolean;
}

/** Tones by how much light falls on each place of a shape: shade under `at`, a half-tone just over it, light where it's hottest. */
function tones(g: Art, m: Mask, mats: number | readonly number[], lit: (x: number, y: number) => Lit | null, o: { at?: number; soft?: number; half?: number } = {}) {
  const ok = typeof mats === "number" ? (v: number) => v === mats : (v: number) => mats.includes(v);
  const at = o.at ?? 0.34;
  const soft = g.S < 0.8 ? 0 : (o.soft ?? 0.21);
  const half = o.half ?? 72;
  m.each((x, y, i) => {
    if (!ok(g.mat[i]) || g.tone[i] === LINE) return;
    const l = lit(g.dx(x), g.dy(y));
    if (!l) return;
    if (l.v < at) {
      if (g.tone[i] >= BASE) g.tone[i] = SHADE;
      // (light from behind catches the far edge, so it doesn't sink into its outline)
      if (g.S > 1.2 && l.v < at - 0.64) g.tex[i] = clamp(g.tex[i] + 30, -100, 100);
    } else if (g.tone[i] === BASE) {
      // (three steps from the shade up into the light)
      if (l.v < at + soft) g.tex[i] = clamp(g.tex[i] - Math.round((half * Math.ceil((1 - (l.v - at) / soft) * 3)) / 3), -100, 100);
      else if (l.hot) g.tone[i] = LIGHT;
    }
  });
}

/** A fold in cloth, from where it's pulled to where it dies away: how wide it is, how deep (0 … 1), and how far it bows. */
export type Fold = readonly [from: P, to: P, width: number, deep: number, bow?: number];

/**
 * What folds do to the light on cloth: the side of each that faces the light
 * is lifted, and the far side falls into shade. So where shade begins it runs
 * in and out along the folds, as on real cloth, and isn't one straight edge.
 */
export function foldLight(folds: readonly Fold[]): ((x: number, y: number) => number) | null {
  if (!folds.length) return null;
  const all = folds.map(([a, b, width, deep, bow = 0]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    // (square to it, on the side away from the light)
    const s = -uy * L[0] + ux * L[1] > 0 ? -1 : 1;
    const pad = width * 2.4 + Math.abs(bow);
    // (one that begins out in the cloth, not at a seam, comes up slowly)
    return { a, len, in: clamp(len / 70, 0.2, 0.7), ux, uy, nx: -uy * s, ny: ux * s, width, deep, bow: bow * s, box: [Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad] as const };
  });
  return (x, y) => {
    let v = 0;
    for (const f of all) {
      if (x < f.box[0] || y < f.box[1] || x > f.box[2] || y > f.box[3]) continue;
      const [dx, dy] = [x - f.a[0], y - f.a[1]];
      const q = (dx * f.ux + dy * f.uy) / f.len;
      if (q < -0.12 || q > 1.08) continue;
      // (narrower and shallower towards its far end)
      const w = f.width * lerp(1.1, 0.5, clamp(q, 0, 1));
      const d = (dx * f.nx + dy * f.ny - Math.sin(clamp(q, 0, 1) * Math.PI) * f.bow) / w;
      if (Math.abs(d) > 2.4) continue;
      v -= f.deep * 2.33 * d * Math.exp(-d * d) * smoothstep((q + 0.12) / f.in) * (1 - smoothstep((q - 0.45) / 0.63));
    }
    return v;
  };
}

/** A muscle that stands out of a limb: its middle (along the limb, and across it from −1 inside to 1 outside), its size each way, and how far it stands out. */
type Mound = readonly [t: number, s: number, rt: number, rs: number, h: number];

/** Where a place is on a limb: along it (0 … 2), across it (−1 inside … 1 outside), and the light on it. */
function onLimb(limb: Limb, prof: Profile, mounds: readonly Mound[] = []) {
  // (widths looked up from a list, as there are many pixels)
  const N = 240;
  const rows = Array.from({ length: N + 1 }, (_, i) => {
    const t = -0.24 + (i / N) * 2.4;
    return [wide(prof, t, 1), wide(prof, t, 2), ...along(limb.joints, t), ...outward(limb, t)] as const;
  });
  return (x: number, y: number) => {
    const t = limbT(limb, x, y);
    const [a, b, cx, cy, ox, oy] = rows[clamp(Math.round(((t + 0.24) / 2.4) * N), 0, N)];
    const q = (x - cx) * ox + (y - cy) * oy;
    const s = clamp(q / (q >= 0 ? a : b), -1, 1);
    const k = ox * L[0] + oy * L[1];
    let across = s;
    let front = Math.sqrt(1 - s * s);
    let down = 0;
    for (const [mt, ms, rt, rs, h] of mounds) {
      const u = (s - ms) / rs;
      const v = (t - mt) / rt;
      const d = u * u + v * v;
      if (d > 5) continue;
      // (steepest round its edge, so the shade beside it is a crescent)
      const w = h * 2.6 * d * Math.exp(-d * d);
      across += w * u;
      down += w * v;
    }
    const n = mounds.length ? Math.hypot(across, front, down) || 1 : 1;
    across /= n;
    front /= n;
    down /= n;
    const v = across * k + front * L[2] + down * (-oy * limb.side * L[0] + ox * limb.side * L[1]);
    // the angle round the limb from its brightest line
    const off = Math.acos(clamp((s * k + Math.sqrt(1 - s * s) * L[2]) / Math.hypot(k, L[2]), -1, 1));
    return { t, s, v, off };
  };
}

/** The arm's muscles: the round of the shoulder, the front and back of the upper arm, and the two of the forearm. */
const armMounds = (cut: number): Mound[] => [
  [0.15, 0.08, 0.27, 1.05, 0.05 + 0.75 * cut],
  [0.66, -0.3, 0.26, 0.8, 0.7 * cut],
  [0.62, 0.95, 0.26, 0.5, 0.45 * cut],
  [1.16, 0.42, 0.3, 0.8, 0.6 * cut],
];
/** The leg's: down the front of the thigh, the two over the knee, the kneecap, and the calf's. */
const legMounds = (cut: number, knee: number): Mound[] => [
  [0.46, 0.14, 0.36, 0.9, 0.3 * cut],
  [0.78, -0.4, 0.2, 0.8, 0.34 * cut * knee],
  [0.98, 0, 0.09, 0.62, (0.1 + 0.2 * cut) * knee],
  [1.32, -0.3, 0.22, 0.9, (0.05 + 0.34 * cut) * knee],
];

/** An arm, bare or in a sleeve. `cut`: how much its muscles show; `join`: it runs into the trunk at the shoulder. */
export function shadeArm(g: Art, m: Mask, mats: number | readonly number[], arm: Arm, prof: Profile, o: { cut?: number; join?: boolean; light?: number; at?: number; folds?: readonly Fold[] } = {}) {
  const cut = o.cut ?? 0;
  const cloth = foldLight(o.folds ?? []);
  const at = onLimb(arm, prof, cut > 0 ? armMounds(cut) : []);
  const join = o.join ?? true;
  // (the shoulder of an arm held forward is a ball, seen past the arm: its light goes round it)
  const [cx, cy] = arm.joints[0];
  const ball = goesAcross(arm) ? wide(prof, 0.15, 1) * 1.5 : 0;
  tones(
    g,
    m,
    mats,
    (x, y) => {
      const p = at(x, y);
      let v = p.v;
      // on the inside, no shade along the seam with the trunk: it starts where the arm comes away
      if (join && p.s < 0) v += 0.9 * (1 - smoothstep((p.t - 0.26) / 0.2));
      // the top of the shoulder faces up
      v += 0.34 * (1 - smoothstep((p.t - 0.02) / 0.2));
      // under the round of the shoulder, and past the forearm's muscle, it turns away a little sooner
      v -= 0.1 * bump(p.t, 0.4, 0.1) - 0.05 * bump(p.t, 0.64, 0.14);
      v -= 0.08 * bump(p.t, 0.98, 0.09) - 0.05 * bump(p.t, 1.2, 0.13) + 0.05 * bump(p.t, 1.5, 0.14);
      if (ball) {
        const [nx, ny] = [(x - cx) / ball, (y - cy) / ball];
        const d = Math.min(1, nx * nx + ny * ny);
        v = lerp(nx * L[0] + ny * L[1] + Math.sqrt(1 - d) * L[2] + 0.36, v, smoothstep((p.t - 0.2) / 0.3));
      }
      if (cloth) v += cloth(x, y);
      const hot = Math.max(bump(p.t, 0.17, 0.14), 0.8 * bump(p.t, 1.2, 0.2), cut * bump(p.t, 0.6, 0.14)) * (o.light ?? 0);
      return { v, hot: hot * 0.42 > p.off + 0.06 };
    },
    { at: o.at },
  );
}

/** Where a limb is brightest at each place along it (across it, −1 inside … 1 outside), for the light that glances off skin. */
export function brightest(limb: Limb, t: number): number {
  const [ox, oy] = outward(limb, t);
  const k = ox * L[0] + oy * L[1];
  return clamp(k / Math.hypot(k, L[2]), -0.72, 0.72);
}

/** A leg, bare or in trousers. */
export function shadeLeg(g: Art, m: Mask, mats: number | readonly number[], leg: Leg, prof: Profile, o: { cut?: number; light?: number; at?: number; knee?: number; folds?: readonly Fold[] } = {}) {
  const cut = o.cut ?? 0;
  const cloth = foldLight(o.folds ?? []);
  const knee = o.knee ?? 1;
  const at = onLimb(leg, prof, legMounds(cut, knee));
  tones(
    g,
    m,
    mats,
    (x, y) => {
      const p = at(x, y);
      let v = p.v;
      v += 0.02 * bump(p.t, 0.52, 0.2);
      v -= knee * 0.04 * bump(p.t, 0.84, 0.1);
      v += knee * 0.06 * bump(p.t, 0.97, 0.08);
      v += knee * 0.03 * bump(p.t, 1.3, 0.16);
      if (cloth) v += cloth(x, y);
      const hot = Math.max(bump(p.t, 0.5, 0.26), 0.8 * bump(p.t, 1.32, 0.2)) * (o.light ?? 0);
      return { v, hot: hot * 0.36 > p.off + 0.06 };
    },
    { at: o.at },
  );
}

/** The light on a leg at each place, to blend other shapes into it. */
export function legLight(leg: Leg, prof: Profile, knee = 1): (x: number, y: number) => number {
  const at = onLimb(leg, prof, legMounds(0, knee));
  return (x, y) => at(x, y).v;
}

/** One side of a woman's chest: a round form, longer above its fullest place than below. */
export interface Round {
  side: -1 | 1;
  x: number;
  y: number;
  rx: number;
  /** Down to its lower edge, and up to where it runs into the chest. */
  down: number;
  up: number;
}

/** Both sides of a woman's chest, on a trunk `w` wide (half): turned with the body, so the near one is wider and the far one stands out at the side. */
export function chestRounds(R: Rig, w: (y: number, side: number) => number): [Round, Round] {
  const y = R.bustY;
  const c = R.chest!;
  const [cos, sin] = R.facing(y);
  const mid0 = R.T(0, y);
  const axis = R.at(0, 0, y);
  return ([-1, 1] as const).map((side): Round => {
    // (as much bigger as what's worn over it is wider)
    const k = w(y, side) / R.bw(y, side);
    const x = mid0[0] + (axis[0] + side * c.x * cos + c.z * sin - mid0[0]) * k;
    return { side, x, y: lerp(mid0[1], R.at(side * c.x, 0, y)[1], 0.5), rx: c.r * k * 1.02, down: R.bustR, up: R.bustR * 1.75 };
  }) as [Round, Round];
}

/**
 * How far down a round of a woman's chest reaches (0 at its fullest place … 1
 * straight under), across it (`u`: −1 between the two, 1 at the side): a round,
 * softer in the middle, where the two meet at `meet` and cloth runs across.
 */
const roundAt = (u: number, meet: number) => {
  const arc = Math.sqrt(Math.max(0, 1 - u * u));
  return u < 0 ? lerp(meet, 1, lerp(arc, 0.5 + 0.5 * Math.cos(Math.PI * Math.abs(u) ** 1.25), 0.28)) : arc;
};
/** Where they meet: higher the fuller they are, and lower under a loose top (`show` under 1), which hangs across from one to the other. */
const roundMeet = (full: number, show: number) => lerp(0.44, 0.2, smoothstep((full - 0.25) / 0.5)) + 0.3 * (1 - show);
/** How full a chest is, for the shade under it (a loose top hangs from it, so less shows). */
const standOf = (R: Rig, show: number) => clamp(0.15 + 0.52 * R.bust, 0, 1) * lerp(0.5, 1, show);

/** The lower edge of a woman's chest in a top `w` wide (half), from her right to her left: for what's cut to sit just under it. */
export function chestEdge(R: Rig, w: (y: number, side: number) => number, drop: number): P[] {
  const [l, r] = chestRounds(R, w);
  const meet = roundMeet(standOf(R, 1), 1);
  const at = (b: Round, u: number): P => [b.x + b.side * b.rx * u, b.y + b.down * roundAt(u, meet) + drop];
  const us = [0.98, 0.8, 0.5, 0.2, -0.1, -0.4, -0.7, -0.92];
  return [...us.map((u) => at(l, u)), ...us.map((u) => at(r, u)).reverse()];
}

/**
 * The light on a woman's chest: a crescent of shade under each side, the two
 * alike. Each follows the round of its lower edge, is deepest straight under,
 * and tapers off both ways: up along the outline at the side, and up to where
 * the two meet in the middle; over it, a soft edge, as the form turns away
 * from the light little by little. Over them, all light.
 * `full` is how much shows (less for a small chest, or under a loose top);
 * `f`: how much this counts over the trunk's own light (less and less up
 * towards the collar bones).
 */
function onChest(rounds: readonly [Round, Round], full: number, show: number, x: number, y: number): { v: number; f: number } | null {
  const [l, r] = rounds;
  const b = x < (l.x + l.rx + r.x - r.rx) / 2 ? l : r;
  const u = clamp(((x - b.x) / b.rx) * b.side, -1, 1);
  const end = b.y + b.down * roundAt(u, roundMeet(full, show));
  if (y > end) return y < end + 0.4 * full ? { v: 0, f: 1 } : null;
  const deep = b.down * lerp(0.2, 0.38, smoothstep((full - 0.3) / 0.6)) * lerp(0.75, 1, show);
  const thin = Math.sqrt(1 - u * u);
  const from = end - deep * (u < 0 ? lerp(0.14, 1, thin) : thin);
  if (y > from) return { v: 0, f: 1 };
  // (over it, its soft edge)
  const soft = deep * 0.56 * thin;
  if (y > from - soft) return { v: lerp(0.565, 0.365, 1 - (from - y) / soft), f: 1 };
  return { v: 0.9, f: 1 - smoothstep((b.y - y) / b.up - 0.2) };
}

/** The trunk, bare or in a top `w` wide (half): a flattened bar, with the chest standing out of it. */
export function shadeTrunk(g: Art, m: Mask, mats: number | readonly number[], R: Rig, w: (y: number, side: number) => number, o: { chest?: number; at?: number; from?: number; round?: number; folds?: readonly Fold[]; into?: { from: number; to: number; v: (x: number, y: number) => number; sooner?: (x: number, y: number) => number } } = {}) {
  const k = R.m;
  const woman = R.sex === "f";
  const face = R.turn * 0.42;
  const [cosF, sinF] = [Math.cos(face), Math.sin(face)];
  // the chest: a woman's is two round forms, a man's broad and flat
  const show = o.chest ?? 1;
  const high = woman || R.rear ? 0 : show * (0.14 + 0.14 * R.pecs);
  const cy = k.chest - 1;
  const [ru, rd] = [0.47, 9.4];
  const rounds = woman && show > 0.2 && !R.rear ? chestRounds(R, w) : null;
  const stand = standOf(R, show);
  const cloth = foldLight(o.folds ?? []);
  // (thick or loose cloth hangs from the chest over the hollow under it: half-shade there, no edge)
  const veil = lerp(0.43, 0, smoothstep((show - 0.5) / 0.25));
  const ribs = 0.13;
  // what's the same all along a row
  const row = byRow((y: number) => ({
    c: R.T(0, y)[0],
    left: Math.max(4, w(y, -1)),
    right: Math.max(4, w(y, 1)),
    // flatter in front than a limb; down in a skirt it's rounder
    d: lerp(0.62, o.round ?? 0.62, smoothstep((y - k.hipTop) / 20)),
    // the ribs stand over the waist, and the hips turn out again under it; the tops of the shoulders face up
    up: ribs * bump(y, lerp(k.under, k.waist, 0.42), 9) * (woman ? 1 : 0.8) - ribs * bump(y, k.hipTop, 9) - 1.1 * (1 - smoothstep((y - k.neck) / (k.armpit - k.neck))),
    // next to the arms it stays light until under the armpit
    arm: 0.7 * (1 - smoothstep((y - (o.from ?? k.shoulder + (woman ? 6 : 1))) / (woman ? 16 : 30))),
  }));
  tones(
    g,
    m,
    mats,
    (px, py) => {
      const [x, y] = R.un ? R.un(px, py) : [px, py];
      const { c, left, right, d, up, arm } = row(y);
      const side = x >= c ? 1 : -1;
      const half = side < 0 ? left : right;
      const s = clamp((x - c) / half, -1, 1);
      let nx = s;
      let nz = Math.sqrt(1 - s * s) / d;
      let ny = 0;
      const n0 = Math.hypot(nx, nz) || 1;
      nx /= n0;
      nz /= n0;
      const lit = rounds ? onChest(rounds, stand, show, x, y) : null;
      if (lit) lit.v = Math.max(lit.v, veil);
      const fold = cloth ? cloth(px, py) : 0;
      // (folds stop at a woman's chest, and start again under it)
      if (lit && lit.f > 0.98) return { v: lit.v };
      if (high) {
        // (where this place is on his front, seen from the body)
        const round = R.roundAt(s, y);
        const a = Math.abs(round) > Math.PI / 2 ? Math.sign(round) * 2 : Math.sin(round);
        // (only the one away from the light throws real shade: the other gets a soft line, below)
        const u = (a - 0.43) / ru;
        const t = (y - cy) / (y > cy ? rd : rd * 1.6);
        // (steepest round its edge, so the shade under it is a crescent)
        const q = u * u + t * t;
        // (the half turned away is too narrow to show one)
        const h = high * 2.6 * q * Math.exp(-q * q) * (side * R.turn > 0 ? 1 - R.turned : 1);
        nx += h * u * 0.8;
        ny += h * t;
      }
      ny += up;
      const n = Math.hypot(nx, ny, nz) || 1;
      let v = (nx * L[0] + ny * L[1] + nz * L[2]) / n;
      v -= sinF * 0.12 * side * (1 - cosF * 0.2);
      v += arm * Math.abs(s);
      // (and under the chest the ribs stay light for a little, so its two sides look the same)
      if (rounds) v += 0.5 * show * (1 - smoothstep((y - (R.bustY + R.bustR - 2)) / 24));
      if (o.into) v = lerp(v, o.into.v(px, py), smoothstep((y + (o.into.sooner?.(px, py) ?? 0) - o.into.from) / (o.into.to - o.into.from)));
      v += fold;
      return { v: lit ? lerp(v, lit.v, lit.f) : v };
    },
    { at: o.at ?? 0.36 },
  );
  if (show < 0.3 || R.rear) return;
  const all = typeof mats === "number" ? [mats] : mats;
  if (rounds) {
    // where it ends, a thin line in from each side along the round, that tapers off
    const line = clamp((R.bust * show - 1.05) * 1.8, 0, 1);
    if (line > 0) {
      const meet = roundMeet(stand, show);
      for (const b of rounds) {
        // (from where the outline goes in behind it)
        const wide = w(R.bustY, b.side);
        let t = 0.3;
        while (t < 0.96 && w(R.bustY + R.bustR * t, b.side) < wide * (0.5 + 0.5 * Math.sqrt(1 - t * t)) + 0.5) t += 0.02;
        const corner = Math.sqrt(1 - t * t);
        const pts = Array.from({ length: 8 }, (_, i): P => { const u = lerp(corner, lerp(0.3, -0.2, line), i / 7); return [b.x + b.side * b.rx * u, b.y + b.down * roundAt(u, meet)]; });
        for (const mat of all) g.shade(g.stroke(pts, [0.9, 0.8, 0.6, 0.3]).and(m), mat, LINE);
      }
    }
    return;
  }
  // under a man's chest, a broad, square crescent of shade on each side, crisper the stronger he is
  const F = (a: number, y: number) => R.T(w(y, R.across(a, y)) * R.across(a, y), y);
  const b = cy + 8.6;
  const full = show * (0.7 + 2.6 * R.pecs);
  const deep = Math.max(full, 1.9);
  for (const s of [-1, 1]) {
    const edge: [number, number][] = [[0.97, b - 9.4], [0.84, b - 2.8], [0.54, b], [0.24, b - 0.8], [0.05, b - 4]];
    const pts = smooth(edge.map(([a, y]) => F(s * a, y)), false);
    // (crisp along the edge of the muscle, fading out up over it)
    g.crease(m, all, pts, [deep * 0.3, deep * 1.1, deep * 1.5, deep * 1.2, 0.4], full > 1.5 ? 92 : 30 + full * 22, { lean: s === 1 ? 1 : -1, from: 0.12, to: 0.4 });
  }
  // and the line between, on a strong man
  if (R.pecs * show > 0.3) g.crease(m, all, smooth([F(0, cy - 6), F(0, cy + 1), F(0, b - 2)], false), [0.4, 2.2, 1], 60);
}

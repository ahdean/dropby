/**
 * Light on round things: limbs are shaded as round bars and the trunk as a
 * flattened one, so shade follows the body whichever way it's bent, wide
 * where it's full and thin where it's slim. Still flat tones with hard edges,
 * with a narrow half-tone where light turns to shade.
 */
import { BASE, LIGHT, LINE, SHADE, byRow, clamp, lerp, smooth, smoothstep, type Art, type Mask, type Pt } from "./canvas";
import { along, limbT, outward, wide, type Arm, type Leg, type Limb, type Profile, type Rig } from "./rig";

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
  const soft = g.S < 0.8 ? 0 : (o.soft ?? 0.13);
  const half = o.half ?? 46;
  m.each((x, y, i) => {
    if (!ok(g.mat[i]) || g.tone[i] === LINE) return;
    const l = lit(g.dx(x), g.dy(y));
    if (!l) return;
    if (l.v < at) {
      if (g.tone[i] >= BASE) g.tone[i] = SHADE;
    } else if (g.tone[i] === BASE) {
      if (l.v < at + soft) g.tex[i] = clamp(g.tex[i] - half, -100, 100);
      else if (l.hot) g.tone[i] = LIGHT;
    }
  });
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
export function shadeArm(g: Art, m: Mask, mats: number | readonly number[], arm: Arm, prof: Profile, o: { cut?: number; join?: boolean; light?: number; at?: number } = {}) {
  const cut = o.cut ?? 0;
  const at = onLimb(arm, prof, cut > 0 ? armMounds(cut) : []);
  const join = o.join ?? true;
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
      v -= 0.05 * bump(p.t, 0.42, 0.1) - 0.03 * bump(p.t, 0.62, 0.14);
      v -= 0.04 * bump(p.t, 0.98, 0.1) - 0.03 * bump(p.t, 1.2, 0.14);
      const hot = Math.max(bump(p.t, 0.17, 0.14), 0.8 * bump(p.t, 1.2, 0.2), cut * bump(p.t, 0.6, 0.14)) * (o.light ?? 0);
      return { v, hot: hot * 0.42 > p.off + 0.06 };
    },
    { at: o.at },
  );
}

/** A leg, bare or in trousers. */
export function shadeLeg(g: Art, m: Mask, mats: number | readonly number[], leg: Leg, prof: Profile, o: { cut?: number; light?: number; at?: number; knee?: number } = {}) {
  const cut = o.cut ?? 0;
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
      const hot = Math.max(bump(p.t, 0.5, 0.26), 0.8 * bump(p.t, 1.32, 0.2)) * (o.light ?? 0);
      return { v, hot: hot * 0.36 > p.off + 0.06 };
    },
    { at: o.at },
  );
}

/** The trunk, bare or in a top `w` wide (half): a flattened bar, with the chest standing out of it. */
export function shadeTrunk(g: Art, m: Mask, mats: number | readonly number[], R: Rig, w: (y: number, side: number) => number, o: { chest?: number; at?: number; from?: number; round?: number } = {}) {
  const k = R.m;
  const woman = R.sex === "f";
  const face = R.turn * 0.42;
  const [cosF, sinF] = [Math.cos(face), Math.sin(face)];
  // the chest: two soft mounds (a woman's fuller and lower, a man's broad and flat)
  const show = o.chest ?? 1;
  const high = show * (woman ? 0.1 + 0.2 * clamp(R.bust, 0, 1.6) : 0.14 + 0.14 * R.pecs);
  const cy = woman ? k.chest + 0.5 : k.chest - 1;
  const [ru, rd] = woman ? [0.4, 9] : [0.47, 9.4];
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
    arm: 0.7 * (1 - smoothstep((y - (o.from ?? k.shoulder + 6)) / 16)),
  }));
  tones(
    g,
    m,
    mats,
    (x, y) => {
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
      // where this place is on the front, seen from the body
      const a = Math.sin(Math.asin(s) - R.turn * 0.3);
      {
        // (only the one away from the light throws real shade: the other gets a soft line, below)
        const u = (a - 0.43) / ru;
        const t = (y - cy) / (y > cy ? rd : rd * 1.6);
        // (steepest round its edge, so the shade under it is a crescent)
        const q = u * u + t * t;
        const h = high * 2.6 * q * Math.exp(-q * q);
        nx += h * u * 0.8;
        ny += h * t;
      }
      ny += up;
      const n = Math.hypot(nx, ny, nz) || 1;
      let v = (nx * L[0] + ny * L[1] + nz * L[2]) / n;
      v -= sinF * 0.12 * side * (1 - cosF * 0.2);
      v += arm * Math.abs(s);
      return { v };
    },
    { at: o.at ?? 0.36 },
  );
  if (show < 0.3) return;
  // under the chest, a crescent of shade on each side: soft and round on a woman, broad and square on a man, crisper the stronger they are
  const F = (a: number, y: number) => R.T(w(y, a) * Math.sin(Math.asin(clamp(a, -1, 1)) * (1 - 0.12 * Math.abs(R.turn)) + R.turn * 0.3), y);
  const b = cy + (woman ? 7.4 + 1.2 * R.bust : 8.6);
  const deep = show * (woman ? 1 + 1.1 * R.bust : 0.7 + 2.6 * R.pecs);
  for (const s of [-1, 1]) {
    const edge: [number, number][] = woman
      ? [[0.9, b - 7 - R.bust], [0.74, b - 1.8], [0.5, b], [0.27, b - 1.4], [0.13, b - 4.6]]
      : [[0.97, b - 9.4], [0.84, b - 2.8], [0.54, b], [0.24, b - 0.8], [0.05, b - 4]];
    const n = edge.length - 1;
    const back = edge.map(([a, y], i) => F(s * a, y - deep * Math.sin((i / n) * Math.PI) ** 0.7)).reverse();
    const shape = g.mask(smooth([...edge.map(([a, y], i): Pt => { const q = F(s * a, y); return [q[0], q[1], i === 0 || i === n ? 1 : 0]; }), ...back.slice(1, -1).map((q): Pt => q)])).and(m);
    for (const mat of typeof mats === "number" ? [mats] : mats) {
      if (deep > 1.5) g.darken(shape, mat);
      else g.soften(shape, mat, 60);
    }
  }
  // and the line between, on a strong man
  if (!woman && R.pecs * show > 0.3) for (const mat of typeof mats === "number" ? [mats] : mats) g.soften(g.stroke(smooth([F(0, cy - 5), F(0, cy + 1), F(0, b - 3)], false), [0.3, 1.4, 0.8]).and(m), mat, 70);
}
